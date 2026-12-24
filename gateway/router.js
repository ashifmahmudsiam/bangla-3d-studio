/* router.js: কোন কাজে কে আগে, কে পরে; আর এখন কে যেতে পারবে। তালিকায় না থাকলে কেউ ঢোকে না।
   সীমা গোনা হয় শেষ ১ মিনিট আর শেষ ২৪ ঘণ্টার attempts থেকে; কোম্পানির দিন যখনই শুরু হোক, এতে সীমা পার হয় না */
'use strict';
const { tx, audit } = require('./db'), policy = require('./policy'), M = require('./manifest'), TASKS = require('./tasks');
const oops = (code, more) => Object.assign(new Error(code), { code, ...more }), MIN = 60e3, DAY = 864e5;

module.exports = (db, { providers, vault, now, remote }) => {
  const active = (task) => { const r = db.prepare('SELECT version, steps_json FROM routes WHERE task = ? AND active = 1').get(task); return r ? { version: r.version, steps: JSON.parse(r.steps_json) } : { version: 0, steps: [] }; };
  const known = (task) => { if (typeof task !== 'string' || !Object.hasOwn(TASKS, task) || !TASKS[task].input) throw oops('no_task'); return TASKS[task]; };
  const model = (m, id, task) => m.models.find((x) => x.id === id && M.task(m, x) === task);
  // একটা ধাপের অবস্থা: { ready } বা { wait: মিলিসেকেন্ড } বা { why }
  const look = (s, task, need) => {
    const m = providers.manifest(s.provider, s.version); if (!m || (!s.version && !providers.on(s.provider))) return { why: 'provider_off' }; const x = model(m, s.model, task); if (!x) return { why: 'model_gone' }; if (remote && m.network === 'local') return { why: 'blocked_url' }; // server এর ভেতরের network বাইরের কেউ ছুঁতে পারবে না
    const p = policy.choose(m, x, vault.list(), s.credential, need.pay), why = p.why || policy.fit(x, need); if (why) return { why }; const t = now(), key = p.cred ? p.cred.id : '-' + m.id, c = db.prepare("SELECT MAX(until) u FROM cooldowns WHERE credential_id = ? AND model_id IN (?, '*')").get(key, x.id).u || 0; let wait = Math.max(0, c - t);
    for (const [k, span] of [['rpm', MIN], ['rpd', DAY]]) { const n = x.limits && x.limits[k]; if (!n) continue; const L = db.prepare('SELECT started_at a FROM attempts WHERE provider_id = ? AND model_id = ? AND credential_id IS ? AND started_at > ? ORDER BY started_at DESC LIMIT ?').all(m.id, x.id, p.cred ? p.cred.id : null, t - span, n); if (L.length >= n) wait = Math.max(wait, L.at(-1).a + span - t + 1); }
    return { m, x, cred: p.cred, key, ...(wait ? { wait } : { ready: true }) };
  };
  // কণ্ঠের তালিকা বিশ্রাম বা key না থাকলেও দেখানো যায়
  const voiceOf = (s, task) => { const m = providers.manifest(s.provider, s.version); return m && model(m, s.model, task); };
  return {
    known, active, look,
    rest: (key, id, ms, reason) => db.prepare('INSERT INTO cooldowns VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET until = MAX(until, excluded.until), reason = excluded.reason').run(key, id, Math.round(now() + ms), reason),
    wake: (key) => db.prepare('DELETE FROM cooldowns WHERE credential_id = ?').run(key),
    // টাকার model গুলো: ক্রমে নয়, আলাদা তালিকায়; স্টুডিও দাম দেখিয়ে বাছতে দেয়
    paid: () => providers.list().filter((p) => p.enabled && p.activeVersion).flatMap((p) => p.models.filter((x) => x.cost === 'paid').map((x) => { const q = look({ provider: p.id, model: x.id }, x.task, { lang: TASKS[x.task].lang || 'bn', size: 0, pay: true }), z = (x.images || [1, 1])[0], why = q.why && q.why !== 'image_count' ? q.why : null; return { task: x.task, provider: p.id, name: p.manifest.name, model: x.id, title: x.title || x.id, price: x.price || null, maxOutput: x.maxOutput || 0, images: x.images || [z, z], ...(x.seconds && { seconds: x.seconds }), publish: p.manifest.publish || 'unknown', ...(x.voices && { voices: x.voices }), ...(x.speed && { speed: x.speed }), state: why || (q.wait ? 'resting' : 'ready') }; })),
    list: () => Object.keys(TASKS).filter((k) => TASKS[k].input).map((task) => { const r = active(task); return { task, version: r.version, steps: r.steps.map((s) => { const q = look(s, task, { lang: TASKS[task].lang || 'bn', size: 0 }); return { ...s, name: q.m && q.m.name, cost: q.x && q.x.cost, publish: (q.m && q.m.publish) || 'unknown', ...((x) => x && { ...(x.voices && { voices: x.voices }), ...(x.speed && { speed: x.speed }) })(voiceOf(s, task)), state: q.ready ? 'ready' : q.wait ? 'resting' : q.why, ...(q.wait && { waitSeconds: Math.ceil(q.wait / 1000) }) }; }) }; }),
    // { steps: [...] } = নতুন ক্রম; { version } = পুরোনো ক্রমে ফেরা
    set: (task, q, by) => {
      known(task); let v = q.version; if (v !== undefined) { if (!Number.isInteger(v) || !db.prepare('SELECT 1 x FROM routes WHERE task = ? AND version = ?').get(task, v)) throw oops('not_found'); }
      else { if (!Array.isArray(q.steps) || q.steps.length > 10) throw oops('bad_input'); q.steps = q.steps.map((s) => { if (!s || typeof s.provider !== 'string' || typeof s.model !== 'string' || (s.credential !== undefined && (typeof s.credential !== 'string' || (vault.get(s.credential) || {}).provider !== s.provider))) throw oops('bad_input'); const m = providers.manifest(s.provider); if (!m) throw oops('not_tested'); const x = model(m, s.model, task); if (!x) throw oops('model_gone'); return { provider: s.provider, model: s.model, ...(s.credential && { credential: s.credential }) }; }); if (new Set(q.steps.map((s) => s.provider + '|' + s.model)).size !== q.steps.length) throw oops('bad_input'); }
      tx(db, () => { if (v === undefined) { v = (db.prepare('SELECT MAX(version) v FROM routes WHERE task = ?').get(task).v || 0) + 1; db.prepare('INSERT INTO routes VALUES (?, ?, 0, ?, ?)').run(task, v, JSON.stringify(q.steps), now()); } db.prepare('UPDATE routes SET active = 0 WHERE task = ?').run(task); db.prepare('UPDATE routes SET active = 1 WHERE task = ? AND version = ?').run(task, v); audit(db, by, 'route.set', `${task}@${v}`); });
    }
  };
};
