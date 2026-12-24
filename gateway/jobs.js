/* jobs.js: একটা কাজ শুরু থেকে শেষ। একই idempotencyKey = একই কাজ, যতবারই আসুক provider এ একবার।
   টাকার কাজ (pick.paid): আগে অনুমতি (needs_approval), তারপর ঠিক একবার পাঠানো; কোনো ভুলেই নিজে আবার নয়, অন্য কারো কাছেও নয়।
   এক কাজে মোট চেষ্টা সর্বোচ্চ ৩, এক ধাপে সর্বোচ্চ ২। কোন ভুলে কী হবে তা after() এ, নকশা AI_GATEWAY_PLAN.md ৪.৪।
   কাজের লেখা (prompt) কোথাও জমা হয় না; উত্তর results/ এ ২৪ ঘণ্টা থাকে, তারপর মোছে। */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { tx } = require('./db'), G = require('./url-guard'), M = require('./manifest'), DRIVERS = require('./drivers');
const oops = (code, more) => Object.assign(new Error(code), { code, ...more }), MAX = 3, PER_STEP = 2, AT_ONCE = 3, QUEUE = 50, KEEP = 864e5, HISTORY = 40 * 864e5, ASK = 15 * 60e3, HUGE = 200 * 1024 * 1024; // HISTORY এক মাসের বেশি, নইলে মাসের খরচের হিসাব কমে যেত
const codeOf = (st) => (st === 429 ? 'limit' : st === 401 || st === 403 ? 'bad_key' : st === 402 ? 'payment' : st === 404 ? 'model_gone' : st >= 500 || st === 408 ? 'provider_down' : st >= 300 && st < 400 ? 'redirect' : 'bad_request'), good = (st) => st > 199 && st < 300;
const order = (v) => (Array.isArray(v) ? v.map(order) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, order(v[k])])) : v);

// 429 এর পরে কতক্ষণ থামতে হবে: header, Google এর retryDelay, নইলে ১ মিনিট; দিনের কোটা শেষ হলে অন্তত ১ ঘণ্টা
const restFor = (r, now) => { if (!r) return 3600e3; const h = r.headers['retry-after'], b = r.body.subarray(0, 20000).toString('utf8'), d = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(b); let s = h && /^\d+(\.\d+)?$/.test(h) ? +h : h && Date.parse(h) ? (Date.parse(h) - now) / 1000 : d ? +d[1] : 60; if (/per.?day|daily/i.test(b)) s = Math.max(s, 3600); return Math.min(Math.max(s, 1), 86400) * 1000; };

module.exports = (db, { dir, router, providers, vault, approvals, now, log, waits = {} }) => {
  const W = { max: 20000, server: 10000, poll: 3000, ...waits }, out = path.join(dir, 'results'), live = new Map(), queue = []; let running = 0, closing = false; fs.mkdirSync(out, { recursive: true, mode: 0o700 });
  const file = (id, x) => path.join(out, id + x), wipe = (id) => { for (const x of ['.json', '.bin']) fs.rmSync(file(id, x), { force: true }); };
  const end = (id, state, code = null, result = null) => db.prepare('UPDATE jobs SET state = ?, error_code = ?, result_path = ?, finished_at = ?, expires_at = ? WHERE id = ?').run(state, code, result, now(), now() + KEEP, id);

  // আগেরবার মাঝপথে বন্ধ হয়ে থাকলে: কণ্ঠ পাঠানো হয়ে গিয়ে থাকলে "জানা নেই", বাকি সব "থেমে গেছে"। নিজে থেকে কিছুই আবার চলে না
  // রসিদ থাকা লম্বা কাজ আলাদা: সেটার শুধু ফল আনা হয় (নিচে resume)
  const back = []; for (const j of db.prepare("SELECT * FROM jobs WHERE state IN ('queued','running','needs_approval')").all()) { const k = db.prepare("SELECT * FROM attempts WHERE job_id = ? AND outcome = 'sent' AND ticket_json IS NOT NULL").get(j.id); if (k) { back.push([j, k]); continue; } for (const a of db.prepare("SELECT n, cost_microusd c FROM attempts WHERE job_id = ? AND outcome = 'sent'").all(j.id)) approvals.settle(j.id, a.n, a.c); const sent = db.prepare("SELECT 1 x FROM attempts WHERE job_id = ? AND outcome = 'sent'").get(j.id), odd = sent && (router.known(j.task).media || j.approval_id); tx(db, () => { db.prepare("UPDATE attempts SET outcome = 'interrupted' WHERE job_id = ? AND outcome = 'sent'").run(j.id); end(j.id, odd ? 'unknown' : 'failed', 'interrupted'); }); wipe(j.id); }
  const sweep = () => {
    for (const j of db.prepare('SELECT id FROM jobs WHERE result_path IS NOT NULL AND expires_at <= ?').all(now())) { wipe(j.id); db.prepare('UPDATE jobs SET result_path = NULL WHERE id = ?').run(j.id); }
    tx(db, () => { const t = now() - HISTORY; db.prepare('DELETE FROM attempts WHERE job_id IN (SELECT id FROM jobs WHERE created_at < ? AND finished_at IS NOT NULL)').run(t); db.prepare('DELETE FROM jobs WHERE created_at < ? AND finished_at IS NOT NULL').run(t); db.prepare('DELETE FROM cooldowns WHERE until < ?').run(now()); });
  };
  for (const f of fs.readdirSync(out)) { const m = /^([0-9a-f-]{36})\.(json|bin)$/.exec(f); if (m && !db.prepare('SELECT 1 x FROM jobs WHERE id = ? AND result_path IS NOT NULL').get(m[1])) wipe(m[1]); } sweep(); const timer = setInterval(sweep, 3600e3); timer.unref();

  const row = (id) => db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  const view = (j) => {
    const v = { id: j.id, task: j.task, state: j.state, createdAt: j.created_at, finishedAt: j.finished_at, attempts: db.prepare('SELECT provider_id provider, model_id model, outcome, http_status httpStatus, duration_ms ms FROM attempts WHERE job_id = ? ORDER BY n').all(j.id), ...(j.error_code && { errorCode: j.error_code }) }, cost = db.prepare('SELECT SUM(cost_microusd) c FROM attempts WHERE job_id = ?').get(j.id).c; if (cost) v.cost = cost; if (j.state === 'needs_approval') { const L = live.get(j.id); if (L) v.ask = { ...L.pay.ref, name: L.pay.name, title: L.pay.title, max: L.pay.est }; }
    if (j.state === 'done') { if (!j.result_path) v.expired = true; else try { v.result = JSON.parse(fs.readFileSync(file(j.id, '.json'), 'utf8')); } catch (_) { v.expired = true; } } return v;
  };
  const mine = (id, client) => { const j = row(id); if (!j || j.client_id !== client) throw oops('not_found'); return j; };
  const nap = (ms, signal) => new Promise((ok) => { const done = () => { clearTimeout(t); signal.removeEventListener('abort', done); ok(); }, t = setTimeout(done, ms); if (signal.aborted) done(); else signal.addEventListener('abort', done, { once: true }); });

  // লম্বা কাজ: driver নিজে কয়েকবার কথা বলে। key যায় শুধু provider এর নিজের ঠিকানায়, ফলের ফাইল নামে শুধু manifest এ লেখা ঠিকানা থেকে
  const long = async (d, { m, x, op, vars, headed }, L) => {
    const net = m.network || 'public', home = new URL(m.baseUrl).origin; let sent = !!L.ticket, status = null; const left = () => Math.max(1000, L.until - Date.now());
    const send = async ({ path, url, query, method, headers, body, timeout = 120000, until, big, late }) => {
      let u; if (url) { u = new URL(url); if (u.origin !== home || u.username) throw oops('blocked_url'); } else { u = G.join(m.baseUrl, path); if (query) u.search = query; } if (method === 'POST' && !L.ticket) sent = true;
      let r; try { r = await G.send({ url: u.href, network: net, method, headers: headed(headers), body, until, signal: late ? undefined : L.stop.signal, timeout: Math.min(timeout, late ? timeout : left()), ...(big && { max: HUGE }) }); } catch (e) { if (method === 'POST' && !L.ticket && e.sent === false) sent = false; throw e; }
      status = r.status; if (!good(r.status)) throw oops(codeOf(r.status), { status: r.status, r, free: method === 'POST' && r.status < 500 && r.status !== 408 }); r.json = () => { try { return JSON.parse(r.body.toString('utf8')) || {}; } catch (_) { throw oops('shape'); } }; return r;
    };
    const file = async (url) => { let u; try { u = new URL(url); } catch (_) { throw oops('shape'); } if (!(m.files || []).some((f) => (f[0] === '.' ? u.host.endsWith(f) : u.host === f)) || u.username) throw oops('blocked_url'); for (let i = 0; ; i++) try { const r = await G.send({ url, network: net, method: 'GET', signal: L.stop.signal, timeout: Math.min(300000, left()), max: HUGE }); if (!good(r.status)) throw oops(codeOf(r.status), { status: r.status }); return r.body; } catch (e) { if (i > 2 || L.stop.signal.aborted || !['offline', 'dropped', 'timeout', 'provider_down'].includes(e.code)) throw e; await nap(1000 * (i + 1), L.stop.signal); } };
    const t = setTimeout(() => L.stop.abort('late'), left()); try { return { ok: L.T.output(await d.run({ op, vars, ticket: L.ticket, save: (k) => { L.ticket = k; db.prepare("UPDATE attempts SET ticket_json = ? WHERE job_id = ? AND outcome = 'sent'").run(JSON.stringify(k), L.id); }, send, file, signal: L.stop.signal, pause: W.poll }), L.input), status }; }
    catch (e) { const code = L.stop.signal.reason === 'late' ? 'timeout' : e.code || 'server'; return { why: code, status: e.status ?? status, sent, free: !!e.free && !L.ticket || (code === 'stopped' && !!e.free), r: e.r, e }; } finally { clearTimeout(t); }
  };

  // একবার পাঠানো; ফেরত { ok } বা { why, status }। free = provider নেয়নি, তাই টাকা লাগেনি
  const shoot = async (s, q, L) => {
    const { m, x, cred } = q, d = DRIVERS[m.protocol], op = x.operation || (m.operations && m.operations[L.task]), data = L.input.pics && L.input.pics.length && L.input.pics.map((p) => `data:${p.mime};base64,${p.data}`), vars = { ...L.input, model: x.id, system: L.input.system || undefined, maxOutput: x.maxOutput, ...(data && { image: data[0], images: data }) }; let r;
    const headed = (h) => { const o = { ...m.headers, ...h }; if (cred) o[m.auth.name] = (m.auth.prefix || '') + vault.reveal(cred.id); return o; };
    if (d.run) return long(d, { m, x, op, vars, headed }, L);
    try {
      const req = d.make({ op, vars, json: x.json || 'none' }), headers = headed(req.headers);
      r = await G.send({ url: G.join(m.baseUrl, req.path).href, network: m.network || 'public', method: req.method || 'POST', body: req.body, headers, signal: L.stop.signal, timeout: Math.min(x.timeoutMs || L.T.timeout, Math.max(1000, L.until - Date.now())) });
    } catch (e) { return { why: e.code || 'server', sent: !!e.sent, e }; }
    const st = r.status; if (!good(st)) return { why: codeOf(st), status: st, r, sent: true, free: st < 500 && st !== 408 };
    let use; try { const got = d.read({ op, res: r, json: () => { try { return JSON.parse(r.body.toString('utf8')) || {}; } catch (_) { throw oops('shape'); } } }); use = got.use; return { ok: L.T.output(got, L.input), status: st, use }; } catch (e) { return { why: 'shape', status: st, sent: true }; }
  };
  // ভুলের পরে: 'end' = এখানেই শেষ, 'drop' = এই ধাপ বাদ, 'again' = আবার চলতে পারে
  const after = (a, q, L) => {
    const media = L.T.media || !!L.pay, k = q.key, id = q.x.id; switch (a.why) {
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
    let n = 0, lastWhy = null; const S = L.steps.map((s) => ({ s, tries: 0, out: false })), over = () => L.stop.signal.aborted, most = L.pay ? 1 : MAX;
    while (n < most && Date.now() < L.until && !over()) {
      const open = S.filter((x) => !x.out && x.tries < PER_STEP).sort((a, b) => a.tries - b.tries); let hit = null, wait = Infinity, why = null;
      // যাচাই আর ঘর ধরা একসাথে, তাই দুই কাজ মিলে সীমা পার করতে পারে না
      tx(db, () => { for (const x of open) { const q = router.look(x.s, L.task, L.need); if (q.ready) { const no = L.pay && approvals.hold(row(id).approval_id, L.pay.ref, L.pay.est); if (no) { x.out = true; why = why || no; continue; } hit = { x, q }; break; } if (q.wait) wait = Math.min(wait, q.wait); else { x.out = true; why = why || q.why; } } if (hit) { n++; hit.x.tries++; db.prepare("INSERT INTO attempts (job_id, n, provider_id, provider_version, model_id, credential_id, outcome, cost_microusd, started_at) VALUES (?, ?, ?, ?, ?, ?, 'sent', ?, ?)").run(id, n, hit.q.m.id, hit.q.m.version, hit.q.x.id, hit.q.cred ? hit.q.cred.id : null, L.pay ? L.pay.est : 0, now()); } });
      if (!hit) { if (wait <= W.max && Date.now() + wait < L.until) { await nap(wait, L.stop.signal); continue; } return end(id, 'failed', wait < Infinity ? 'limit' : lastWhy || why || 'no_route'); }
      const r = await one(id, L, hit.x.s, hit.q, n); if (r.done) return; lastWhy = r.why; if (r.stop) break; if (r.next === 'drop') hit.x.out = true;
    }
    if (over()) { const sent = db.prepare("SELECT 1 x FROM attempts WHERE job_id = ? AND outcome = 'stopped'").get(id); return closing ? end(id, sent && (L.T.media || L.pay) ? 'unknown' : 'failed', 'interrupted') : end(id, 'cancelled'); }
    end(id, 'failed', lastWhy || 'timeout');
  };
  // একটা চেষ্টা শুরু থেকে হিসাব পর্যন্ত
  const one = async (id, L, s, q, n) => {
      const t = Date.now(), a = await shoot(s, q, L); if (closing && L.ticket && !a.ok) return { done: true }; // রসিদ আছে, পরেরবার চালু হলে ফল আনা হবে
      if (L.pay) approvals.settle(id, n, a.ok ? approvals.actual(q.x, L.pay.est, a.use) : a.sent && !a.free ? L.pay.est : 0);
      const note = (o) => db.prepare('UPDATE attempts SET outcome = ?, http_status = ?, duration_ms = ? WHERE job_id = ? AND n = ?').run(o, a.status ?? null, Date.now() - t, id, n);
      if (a.ok) {
        const by = { provider: q.m.id, providerName: q.m.name, model: q.x.id, publish: q.m.publish || 'unknown' }, bin = a.ok.audio || a.ok.file, res = bin ? { [a.ok.audio ? 'audio' : 'file']: true, mime: a.ok.mime, bytes: bin.length, by } : { text: a.ok.text, by }; if (bin) fs.writeFileSync(file(id, '.bin'), bin, { mode: 0o600 }); fs.writeFileSync(file(id, '.json'), JSON.stringify(res), { mode: 0o600 });
        note('ok'); end(id, 'done', null, id); if (q.cred && q.cred.status !== 'ok') vault.mark(q.cred.id, 'ok'); if (L.test) providers.tested(q.m.id, q.m.version); return { done: true };
      }
      if (L.stop.signal.aborted && a.why !== 'timeout') { note(a.sent ? 'stopped' : 'not_sent'); return { stop: true, why: a.why }; } note(a.why); const next = after(a, q, L);
      if (next === 'end' || L.pay) { end(id, (L.T.media || L.pay) && a.sent && !a.free && ['timeout', 'dropped'].includes(a.why) ? 'unknown' : 'failed', a.why); return { done: true }; } return { next, why: a.why };
  };
  const pump = () => { while (running < AT_ONCE && queue.length && !closing) { const id = queue.shift(), L = live.get(id); if (!L) continue; running++; L.on = true; L.until = Date.now() + L.T.total; db.prepare("UPDATE jobs SET state = 'running' WHERE id = ?").run(id); (L.back ? L.back() : work(id, L)).catch((e) => { log('job: ' + String(e.stack || e).slice(0, 600)); wipe(id); end(id, 'failed', 'server'); }).finally(() => { running--; live.delete(id); L.done(); pump(); }); } };

  const fresh = (o) => { const L = { stop: new AbortController(), shape: 0, ...o }; L.end = new Promise((r) => (L.done = r)); return L; };
  // অনুমতি পাওয়া কাজ লাইনে তোলা
  const go = (id, approval) => { clearTimeout(live.get(id).ask); db.prepare("UPDATE jobs SET approval_id = ?, state = 'queued' WHERE id = ?").run(approval, id); queue.push(id); };
  const drop = (id, state, code) => { const L = live.get(id); clearTimeout(L.ask); live.delete(id); const i = queue.indexOf(id); if (i >= 0) queue.splice(i, 1); end(id, state, code); L.done(); };
  // আগেরবার রসিদ পাওয়া কাজ: নতুন করে কিছু পাঠায় না, শুধু ফল আনে
  for (const [j, k] of back) {
    const T = router.known(j.task), m = providers.manifest(k.provider_id, k.provider_version), x = m && m.models.find((y) => y.id === k.model_id && M.task(m, y) === j.task), cred = k.credential_id ? vault.get(k.credential_id) : null, L = fresh({ id: j.id, T, task: j.task, input: {}, ticket: JSON.parse(k.ticket_json), ...(j.approval_id && { pay: { est: k.cost_microusd, ref: {} } }) });
    if (!x || (k.credential_id && !cred)) { if (j.approval_id) approvals.settle(j.id, k.n, k.cost_microusd); end(j.id, 'unknown', 'interrupted'); continue; }
    L.back = async () => { const r = await one(j.id, L, null, { m, x, cred, key: cred ? cred.id : '-' + m.id }, k.n); if (!r.done) end(j.id, r.stop ? 'cancelled' : 'failed', r.stop ? null : r.why); }; live.set(j.id, L); queue.push(j.id);
  }
  setImmediate(() => pump());

  const J = {
    // { task, input, idempotencyKey, pick: { provider, model } }; test শুধু server এর ভেতর থেকে
    start: (client, q, test) => {
      if (closing) throw oops('busy'); const T = router.known(q.task); if (typeof q.idempotencyKey !== 'string' || !/^[\w.:-]{8,100}$/.test(q.idempotencyKey)) throw oops('bad_input'); const p = q.pick; if (p !== undefined && (!p || typeof p.provider !== 'string' || typeof p.model !== 'string' || (p.paid !== undefined && p.paid !== true))) throw oops('bad_input'); const paid = !!(p && p.paid) || !!(test && test.paid);
      const input = T.input(q.input), print = crypto.createHash('sha256').update(JSON.stringify(order({ task: q.task, input, pick: p ? [p.provider, p.model, ...(p.paid ? ['paid'] : [])] : null, test: test || null }))).digest('hex');
      const old = db.prepare('SELECT * FROM jobs WHERE client_id = ? AND idempotency_key = ?').get(client, q.idempotencyKey); if (old) { if (old.fingerprint !== print) throw oops('key_reused'); return { ...view(old), replay: true }; }
      let steps = test ? [test] : paid ? [{ provider: p.provider, model: p.model }] : router.active(q.task).steps.filter((s) => !p || (s.provider === p.provider && s.model === p.model)); if (!T.swap) steps = steps.slice(0, 1); const need = { lang: input.lang, size: T.size(input), pay: paid && approvals.mode() === 'paid', ...(T.count && { images: T.count(input) }), ...(input.seconds && { seconds: input.seconds }) };
      const looks = steps.map((s) => router.look(s, q.task, need)); if (!looks.some((l) => l.ready || l.wait)) throw oops('no_route', { reasons: steps.map((s, i) => ({ provider: s.provider, model: s.model, why: looks[i].why })) });
      if (live.size >= QUEUE) throw oops('busy'); const id = crypto.randomUUID(); let pay = null, ok = null; if (paid) { const { m, x } = looks[0], ref = { provider: m.id, model: x.id, task: q.task }, all = [input.text, input.system, input.schema && JSON.stringify(input.schema)].filter(Boolean).join(''); if (x.cost !== 'paid') throw oops('bad_input'); pay = { ref, name: m.name, title: x.title || x.id, est: approvals.estimate(x, { bytes: Buffer.byteLength(all) + 2000, chars: all.length, pixels: (input.width || 0) * (input.height || 0), seconds: input.seconds }) }; if (approvals.spent() + pay.est > approvals.cap()) throw oops('month_cap'); ok = approvals.find(ref, pay.est); }
      db.prepare("INSERT INTO jobs (id, client_id, task, idempotency_key, fingerprint, state, created_at) VALUES (?, ?, ?, ?, ?, 'queued', ?)").run(id, client, q.task, q.idempotencyKey, print, now());
      const L = fresh({ id, T, task: q.task, input, steps, need, test, pay }); live.set(id, L); if (!pay) queue.push(id); else if (ok) go(id, ok.id); else { db.prepare("UPDATE jobs SET state = 'needs_approval' WHERE id = ?").run(id); L.ask = setTimeout(() => drop(id, 'failed', 'approval_wait'), W.ask || ASK); L.ask.unref(); } pump(); return view(row(id));
    },
    // মালিকের হ্যাঁ বা না। হ্যাঁ: { scope, max }; "একবার" হলে সীমা ঠিক ওই কাজের দাম
    approve: (id, q, by) => { const L = live.get(id), j = row(id); if (!j) throw oops('not_found'); if (!L || j.state !== 'needs_approval') throw oops('approval_gone'); const once = q.scope === 'once', max = once ? L.pay.est : q.max; if (!Number.isInteger(max) || max < L.pay.est) throw oops('approval_small'); const a = tx(db, () => { const a = approvals.add({ ...L.pay.ref, scope: q.scope, max }, by); go(id, a); return a; }); if (!once) for (const [k, W2] of live) if (W2.pay && row(k).state === 'needs_approval') { const f = approvals.find(W2.pay.ref, W2.pay.est); if (f) go(k, f.id); } pump(); return view(row(id)); },
    deny: (id) => { const j = row(id); if (!j || j.state !== 'needs_approval' || !live.get(id)) throw oops('not_found'); drop(id, 'cancelled', null); return view(row(id)); },
    get: async (id, client, wait = 0) => { mine(id, client); const L = live.get(id); if (L && wait > 0) { let t; await Promise.race([L.end, new Promise((r) => { t = setTimeout(r, Math.min(wait, 25) * 1000); })]); clearTimeout(t); } return view(mine(id, client)); },
    cancel: async (id, client) => { mine(id, client); const L = live.get(id); if (L) { L.stop.abort(); if (!L.on && !L.back) drop(id, 'cancelled', null); await L.end; } return view(mine(id, client)); },
    audio: (id, client) => { const v = view(mine(id, client)); if (!v.result || !(v.result.audio || v.result.file)) throw oops(v.expired ? 'expired' : 'not_found'); return { type: v.result.mime, data: fs.readFileSync(file(id, '.bin')) }; },
    waiting: () => db.prepare("SELECT * FROM jobs WHERE state = 'needs_approval' ORDER BY created_at").all().map(view),
    list: (client) => db.prepare('SELECT * FROM jobs WHERE client_id = ? OR ? IS NULL ORDER BY created_at DESC LIMIT 50').all(client, client).map((j) => { const { result, ...v } = view(j); return result ? { ...v, by: result.by } : v; }),
    // শেষ ২৪ ঘণ্টায় কাকে কতবার ডাকা হয়েছে
    usage: () => db.prepare("SELECT provider_id provider, model_id model, COUNT(*) total, SUM(outcome = 'ok') ok FROM attempts WHERE started_at > ? GROUP BY provider_id, model_id ORDER BY total DESC").all(now() - 864e5).map((r) => ({ ...r })),
    test: (client, id, q) => { const m = providers.manifest(id, q.version); if (!m) throw oops('not_found'); const x = m.models.find((k) => q.model === undefined || k.id === q.model); if (!x) throw oops('model_gone'); const task = M.task(m, x), voice = q.voice || x.testVoice; if (task === 'voice.line' && !voice) throw oops('bad_input'); return J.start(client, { task, input: router.known(task).sample(voice, x), idempotencyKey: 'test:' + crypto.randomUUID() }, { provider: id, version: m.version, model: x.id, ...(x.cost === 'paid' && { paid: true }), ...(typeof q.credential === 'string' && { credential: q.credential }) }); },
    close: async () => { closing = true; clearInterval(timer); for (const [id, L] of [...live]) if (!L.on) { if (L.back) { live.delete(id); L.done(); } else drop(id, 'failed', 'interrupted'); } const L = [...live.values()]; L.forEach((x) => x.stop.abort('closing')); await Promise.all(L.map((x) => x.end)); }
  };
  return J;
};
