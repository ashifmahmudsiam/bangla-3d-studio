/* jobs.js: একটা কাজ শুরু থেকে শেষ। একই idempotencyKey = একই কাজ, যতবারই আসুক provider এ একবার।
   এক কাজে মোট চেষ্টা সর্বোচ্চ ৩, এক ধাপে সর্বোচ্চ ২। কোন ভুলে কী হবে তা after() এ, নকশা AI_GATEWAY_PLAN.md ৪.৪।
   কাজের লেখা (prompt) কোথাও জমা হয় না; উত্তর results/ এ ২৪ ঘণ্টা থাকে, তারপর মোছে। */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { tx } = require('./db'), G = require('./url-guard'), M = require('./manifest'), DRIVERS = require('./drivers');
const oops = (code, more) => Object.assign(new Error(code), { code, ...more }), MAX = 3, PER_STEP = 2, AT_ONCE = 3, QUEUE = 50, KEEP = 864e5, HISTORY = 30 * 864e5;
const order = (v) => (Array.isArray(v) ? v.map(order) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, order(v[k])])) : v);

// 429 এর পরে কতক্ষণ থামতে হবে: header, Google এর retryDelay, নইলে ১ মিনিট; দিনের কোটা শেষ হলে অন্তত ১ ঘণ্টা
const restFor = (r, now) => { const h = r.headers['retry-after'], b = r.body.subarray(0, 20000).toString('utf8'), d = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(b); let s = h && /^\d+(\.\d+)?$/.test(h) ? +h : h && Date.parse(h) ? (Date.parse(h) - now) / 1000 : d ? +d[1] : 60; if (/per.?day|daily/i.test(b)) s = Math.max(s, 3600); return Math.min(Math.max(s, 1), 86400) * 1000; };

module.exports = (db, { dir, router, providers, vault, now, log, waits = {} }) => {
  const W = { max: 20000, server: 10000, ...waits }, out = path.join(dir, 'results'), live = new Map(), queue = []; let running = 0, closing = false; fs.mkdirSync(out, { recursive: true, mode: 0o700 });
  const file = (id, x) => path.join(out, id + x), wipe = (id) => { for (const x of ['.json', '.bin']) fs.rmSync(file(id, x), { force: true }); };
  const end = (id, state, code = null, result = null) => db.prepare('UPDATE jobs SET state = ?, error_code = ?, result_path = ?, finished_at = ?, expires_at = ? WHERE id = ?').run(state, code, result, now(), now() + KEEP, id);

  // আগেরবার মাঝপথে বন্ধ হয়ে থাকলে: কণ্ঠ পাঠানো হয়ে গিয়ে থাকলে "জানা নেই", বাকি সব "থেমে গেছে"। নিজে থেকে কিছুই আবার চলে না
  for (const j of db.prepare("SELECT id, task FROM jobs WHERE state IN ('queued','running')").all()) { const sent = db.prepare("SELECT 1 x FROM attempts WHERE job_id = ? AND outcome = 'sent'").get(j.id), odd = sent && router.known(j.task).media; tx(db, () => { db.prepare("UPDATE attempts SET outcome = 'interrupted' WHERE job_id = ? AND outcome = 'sent'").run(j.id); end(j.id, odd ? 'unknown' : 'failed', 'interrupted'); }); wipe(j.id); }
  const sweep = () => {
    for (const j of db.prepare('SELECT id FROM jobs WHERE result_path IS NOT NULL AND expires_at <= ?').all(now())) { wipe(j.id); db.prepare('UPDATE jobs SET result_path = NULL WHERE id = ?').run(j.id); }
    tx(db, () => { const t = now() - HISTORY; db.prepare('DELETE FROM attempts WHERE job_id IN (SELECT id FROM jobs WHERE created_at < ? AND finished_at IS NOT NULL)').run(t); db.prepare('DELETE FROM jobs WHERE created_at < ? AND finished_at IS NOT NULL').run(t); db.prepare('DELETE FROM cooldowns WHERE until < ?').run(now()); });
  };
  for (const f of fs.readdirSync(out)) { const m = /^([0-9a-f-]{36})\.(json|bin)$/.exec(f); if (m && !db.prepare('SELECT 1 x FROM jobs WHERE id = ? AND result_path IS NOT NULL').get(m[1])) wipe(m[1]); } sweep(); const timer = setInterval(sweep, 3600e3); timer.unref();

  const row = (id) => db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  const view = (j) => {
    const v = { id: j.id, task: j.task, state: j.state, createdAt: j.created_at, finishedAt: j.finished_at, attempts: db.prepare('SELECT provider_id provider, model_id model, outcome, http_status httpStatus, duration_ms ms FROM attempts WHERE job_id = ? ORDER BY n').all(j.id), ...(j.error_code && { errorCode: j.error_code }) };
    if (j.state === 'done') { if (!j.result_path) v.expired = true; else try { v.result = JSON.parse(fs.readFileSync(file(j.id, '.json'), 'utf8')); } catch (_) { v.expired = true; } } return v;
  };
  const mine = (id, client) => { const j = row(id); if (!j || j.client_id !== client) throw oops('not_found'); return j; };
  const nap = (ms, signal) => new Promise((ok) => { const done = () => { clearTimeout(t); signal.removeEventListener('abort', done); ok(); }, t = setTimeout(done, ms); if (signal.aborted) done(); else signal.addEventListener('abort', done, { once: true }); });

  // একবার পাঠানো; ফেরত { ok } বা { why, status }
  const shoot = async (s, q, L) => {
    const { m, x, cred } = q, d = DRIVERS[m.protocol], op = m.operations && m.operations[L.task], vars = { ...L.input, model: x.id, system: L.input.system || undefined }; let r;
    try {
      const req = d.make({ op, vars, json: x.json || 'none' }), headers = { ...m.headers, ...req.headers }; if (cred) headers[m.auth.name] = (m.auth.prefix || '') + vault.reveal(cred.id);
      r = await G.send({ url: G.join(m.baseUrl, req.path).href, network: m.network || 'public', method: req.method || 'POST', body: req.body, headers, signal: L.stop.signal, timeout: Math.min(x.timeoutMs || L.T.timeout, Math.max(1000, L.until - Date.now())) });
    } catch (e) { return { why: e.code || 'server', sent: !!e.sent, e }; }
    const st = r.status; if (st < 200 || st > 299) return { why: st === 429 ? 'limit' : st === 401 || st === 403 ? 'bad_key' : st === 402 ? 'payment' : st === 404 ? 'model_gone' : st >= 500 || st === 408 ? 'provider_down' : st >= 300 && st < 400 ? 'redirect' : 'bad_request', status: st, r, sent: true };
    try { return { ok: L.T.output(d.read({ op, res: r, json: () => { try { return JSON.parse(r.body.toString('utf8')) || {}; } catch (_) { throw oops('shape'); } } }), L.input), status: st }; } catch (e) { return { why: 'shape', status: st, sent: true }; }
  };
  // ভুলের পরে: 'end' = এখানেই শেষ, 'drop' = এই ধাপ বাদ, 'again' = আবার চলতে পারে
  const after = (a, q, L) => {
    const media = L.T.media, k = q.key, id = q.x.id; switch (a.why) {
      case 'limit': router.rest(k, id, restFor(a.r, now()), 'limit'); return 'again';
      case 'bad_key': case 'payment': if (q.cred) vault.mark(q.cred.id, a.why); else router.rest(k, '*', 3600e3, a.why); return 'drop';
      case 'model_gone': router.rest(k, id, 3600e3, 'model_gone'); return 'drop';
      case 'provider_down': router.rest(k, id, W.server, 'provider_down'); return media ? 'end' : 'again';
      case 'timeout': if (!media) router.rest(k, id, 60e3, 'timeout'); return media ? 'end' : 'drop';
      case 'shape': return media || L.shape++ ? 'end' : 'again';
      case 'dropped': return media ? 'end' : 'drop'; case 'bad_request': case 'bad_url': return 'end';
      case 'server': log('job: ' + String(a.e && a.e.stack).slice(0, 400)); return 'end'; default: return 'drop'; // offline, blocked_url, redirect, vault_locked, too_big_answer
    }
  };
  const work = async (id, L) => {
    let n = 0, lastWhy = null; const S = L.steps.map((s) => ({ s, tries: 0, out: false })), over = () => L.stop.signal.aborted;
    while (n < MAX && Date.now() < L.until && !over()) {
      const open = S.filter((x) => !x.out && x.tries < PER_STEP).sort((a, b) => a.tries - b.tries); let hit = null, wait = Infinity, why = null;
      // যাচাই আর ঘর ধরা একসাথে, তাই দুই কাজ মিলে সীমা পার করতে পারে না
      tx(db, () => { for (const x of open) { const q = router.look(x.s, L.task, L.need); if (q.ready) { hit = { x, q }; break; } if (q.wait) wait = Math.min(wait, q.wait); else { x.out = true; why = why || q.why; } } if (hit) { n++; hit.x.tries++; db.prepare("INSERT INTO attempts (job_id, n, provider_id, provider_version, model_id, credential_id, outcome, started_at) VALUES (?, ?, ?, ?, ?, ?, 'sent', ?)").run(id, n, hit.q.m.id, hit.q.m.version, hit.q.x.id, hit.q.cred ? hit.q.cred.id : null, now()); } });
      if (!hit) { if (wait <= W.max && Date.now() + wait < L.until) { await nap(wait, L.stop.signal); continue; } return end(id, 'failed', wait < Infinity ? 'limit' : lastWhy || why || 'no_route'); }
      const t = Date.now(), { q } = hit, a = await shoot(hit.x.s, q, L), note = (o) => db.prepare('UPDATE attempts SET outcome = ?, http_status = ?, duration_ms = ? WHERE job_id = ? AND n = ?').run(o, a.status ?? null, Date.now() - t, id, n);
      if (a.ok) {
        const by = { provider: q.m.id, providerName: q.m.name, model: q.x.id, publish: q.m.publish || 'unknown' }, res = a.ok.audio ? { audio: true, mime: a.ok.mime, bytes: a.ok.audio.length, by } : { text: a.ok.text, by }; if (a.ok.audio) fs.writeFileSync(file(id, '.bin'), a.ok.audio, { mode: 0o600 }); fs.writeFileSync(file(id, '.json'), JSON.stringify(res), { mode: 0o600 });
        note('ok'); end(id, 'done', null, id); if (q.cred && q.cred.status !== 'ok') vault.mark(q.cred.id, 'ok'); if (L.test) providers.tested(q.m.id, q.m.version); return;
      }
      if (over()) { note(a.sent ? 'stopped' : 'not_sent'); break; } note(a.why); lastWhy = a.why; const next = after(a, q, L); if (next === 'drop') hit.x.out = true;
      if (next === 'end') return end(id, L.T.media && a.sent && ['timeout', 'dropped'].includes(a.why) ? 'unknown' : 'failed', a.why);
    }
    if (over()) { const sent = db.prepare("SELECT 1 x FROM attempts WHERE job_id = ? AND outcome = 'stopped'").get(id); return closing ? end(id, sent && L.T.media ? 'unknown' : 'failed', 'interrupted') : end(id, 'cancelled'); }
    end(id, 'failed', lastWhy || 'timeout');
  };
  const pump = () => { while (running < AT_ONCE && queue.length && !closing) { const id = queue.shift(), L = live.get(id); if (!L) continue; running++; L.on = true; L.until = Date.now() + L.T.total; db.prepare("UPDATE jobs SET state = 'running' WHERE id = ?").run(id); work(id, L).catch((e) => { log('job: ' + String(e.stack || e).slice(0, 600)); wipe(id); end(id, 'failed', 'server'); }).finally(() => { running--; live.delete(id); L.done(); pump(); }); } };

  const J = {
    // { task, input, idempotencyKey, pick: { provider, model } }; test শুধু server এর ভেতর থেকে
    start: (client, q, test) => {
      if (closing) throw oops('busy'); const T = router.known(q.task); if (typeof q.idempotencyKey !== 'string' || !/^[\w.:-]{8,100}$/.test(q.idempotencyKey)) throw oops('bad_input'); const p = q.pick; if (p !== undefined && (!p || typeof p.provider !== 'string' || typeof p.model !== 'string')) throw oops('bad_input');
      const input = T.input(q.input), print = crypto.createHash('sha256').update(JSON.stringify(order({ task: q.task, input, pick: p ? [p.provider, p.model] : null, test: test || null }))).digest('hex');
      const old = db.prepare('SELECT * FROM jobs WHERE client_id = ? AND idempotency_key = ?').get(client, q.idempotencyKey); if (old) { if (old.fingerprint !== print) throw oops('key_reused'); return { ...view(old), replay: true }; }
      let steps = test ? [test] : router.active(q.task).steps.filter((s) => !p || (s.provider === p.provider && s.model === p.model)); if (!T.swap) steps = steps.slice(0, 1); const need = { lang: input.lang, size: T.size(input) };
      const looks = steps.map((s) => router.look(s, q.task, need)); if (!looks.some((l) => l.ready || l.wait)) throw oops('no_route', { reasons: steps.map((s, i) => ({ provider: s.provider, model: s.model, why: looks[i].why })) });
      if (live.size >= QUEUE) throw oops('busy'); const id = crypto.randomUUID(); db.prepare("INSERT INTO jobs (id, client_id, task, idempotency_key, fingerprint, state, created_at) VALUES (?, ?, ?, ?, ?, 'queued', ?)").run(id, client, q.task, q.idempotencyKey, print, now());
      const L = { T, task: q.task, input, steps, need, test, stop: new AbortController(), shape: 0 }; L.end = new Promise((r) => (L.done = r)); live.set(id, L); queue.push(id); pump(); return view(row(id));
    },
    get: async (id, client, wait = 0) => { mine(id, client); const L = live.get(id); if (L && wait > 0) { let t; await Promise.race([L.end, new Promise((r) => { t = setTimeout(r, Math.min(wait, 25) * 1000); })]); clearTimeout(t); } return view(mine(id, client)); },
    cancel: async (id, client) => { mine(id, client); const L = live.get(id); if (L) { L.stop.abort(); if (!L.on) { live.delete(id); queue.splice(queue.indexOf(id), 1); end(id, 'cancelled'); L.done(); } await L.end; } return view(mine(id, client)); },
    audio: (id, client) => { const v = view(mine(id, client)); if (!v.result || !v.result.audio) throw oops(v.expired ? 'expired' : 'not_found'); return { type: v.result.mime, data: fs.readFileSync(file(id, '.bin')) }; },
    list: (client) => db.prepare('SELECT * FROM jobs WHERE client_id = ? OR ? IS NULL ORDER BY created_at DESC LIMIT 50').all(client, client).map((j) => { const { result, ...v } = view(j); return result ? { ...v, by: result.by } : v; }),
    // শেষ ২৪ ঘণ্টায় কাকে কতবার ডাকা হয়েছে
    usage: () => db.prepare("SELECT provider_id provider, model_id model, COUNT(*) total, SUM(outcome = 'ok') ok FROM attempts WHERE started_at > ? GROUP BY provider_id, model_id ORDER BY total DESC").all(now() - 864e5).map((r) => ({ ...r })),
    test: (client, id, q) => { const m = providers.manifest(id, q.version); if (!m) throw oops('not_found'); const x = m.models.find((k) => q.model === undefined || k.id === q.model); if (!x) throw oops('model_gone'); const task = M.task(m, x), voice = q.voice || x.testVoice; if (router.known(task).media && !voice) throw oops('bad_input'); return J.start(client, { task, input: router.known(task).sample(voice), idempotencyKey: 'test:' + crypto.randomUUID() }, { provider: id, version: m.version, model: x.id, ...(typeof q.credential === 'string' && { credential: q.credential }) }); },
    close: async () => { closing = true; clearInterval(timer); for (const id of queue.splice(0)) { const L = live.get(id); live.delete(id); end(id, 'failed', 'interrupted'); L.done(); } const L = [...live.values()]; L.forEach((x) => x.stop.abort()); await Promise.all(L.map((x) => x.end)); }
  };
  return J;
};
