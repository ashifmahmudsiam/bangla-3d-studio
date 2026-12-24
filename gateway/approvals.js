/* approvals.js: টাকার অনুমতি আর হিসাব। টাকা মাইক্রো-ডলারে (১ ডলার = ১০,০০,০০০), সব পূর্ণসংখ্যা।
   নিয়ম: পাঠানোর আগে পুরো আনুমানিক দাম আটকে রাখা (hold), উত্তর এলে আসলটা বসানো (settle)। সন্দেহ হলে পুরোটাই খরচ ধরা হয়, কম নয়।
   মাসের খরচ = এই মাসের attempts এর cost_microusd এর যোগফল; আটকে রাখা টাকাও তাতে আগে থেকেই ধরা, তাই একসাথে অনেক কাজ এলেও সীমা পেরোয় না।
   অনুমতি দেয় শুধু এই কম্পিউটারের মালিক (admin); জোড়া লাগানো website পারে না। */
'use strict';
const crypto = require('crypto'), { tx, audit, setting } = require('./db'), oops = (code) => Object.assign(new Error(code), { code });
const HOUR = 3600e3, MOST = 1e9; // এক অনুমতি বা মাসের সীমা ১০০০ ডলারের বেশি নয়

// কাজটার সবচেয়ে বেশি কত লাগতে পারে। লেখার token অক্ষরের byte এর চেয়ে বেশি হয় না, তাই byte ধরে হিসাব
const estimate = (x, { bytes = 0, chars = 0, pixels = 0, seconds = 0 } = {}) => { const p = x.price; if (!p) return null; return Math.ceil((p.request || 0) + Math.ceil(pixels / 1e6) * (p.mpixel || 0) + seconds * (p.second || 0) + (chars * (p.mchars || 0) + bytes * (p.minput || 0) + (x.maxOutput || 0) * (p.moutput || 0)) / 1e6); };
// provider token এর হিসাব দিলে আসল দাম, নইলে আনুমানিকটাই
const actual = (x, est, use) => { const p = x.price; if (!use || !(p.minput || p.moutput) || ![use.input, use.output].every((n) => Number.isInteger(n) && n >= 0)) return est; return Math.ceil((p.request || 0) + (use.input * (p.minput || 0) + use.output * (p.moutput || 0)) / 1e6); };

module.exports = (db, now) => {
  const month = () => { const d = new Date(now()); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); }, next = () => { const d = new Date(now()); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };
  const cap = () => { const n = setting(db, 'monthly_cap_microusd'); return Number.isInteger(n) && n > 0 ? n : 0; }, mode = () => (setting(db, 'mode') === 'paid' ? 'paid' : 'free');
  const spent = () => db.prepare('SELECT COALESCE(SUM(cost_microusd), 0) s FROM attempts WHERE started_at >= ?').get(month()).s;
  const money = (v) => { if (!Number.isInteger(v) || v < 1 || v > MOST) throw oops('bad_input'); return v; };
  const row = (id) => db.prepare('SELECT * FROM approvals WHERE id = ?').get(id), live = (a) => !!a && !a.revoked_at && a.expires_at > now();
  const view = (a) => ({ id: a.id, scope: a.scope, provider: a.provider_id, model: a.model_id, task: a.task, max: a.max_microusd, held: a.reserved_microusd, spent: a.spent_microusd, expiresAt: a.expires_at, createdAt: a.created_at });
  // আগেরবার মাঝপথে বন্ধ হয়ে থাকলে আটকে রাখা টাকা খরচ ধরা হয়; "এইবারের জন্য" অনুমতি শেষ
  db.prepare("UPDATE approvals SET revoked_at = ? WHERE scope = 'session' AND revoked_at IS NULL").run(now());
  const A = {
    estimate, actual, mode, cap, spent, live: (id) => live(row(id)),
    // এই কাজের জন্য খোলা অনুমতি। "একবার" এর অনুমতি শুধু তার নিজের কাজে লাগে
    find: (q, est) => db.prepare("SELECT * FROM approvals WHERE provider_id = ? AND model_id = ? AND task = ? AND scope != 'once' AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at").all(q.provider, q.model, q.task, now()).find((a) => a.max_microusd - a.reserved_microusd - a.spent_microusd >= est) || null,
    // tx এর ভেতরে ডাকতে হবে। null = ধরা হলো, নইলে কারণ
    hold: (id, q, est) => { if (mode() !== 'paid') return 'paid_off'; const a = row(id); if (!live(a) || a.provider_id !== q.provider || a.model_id !== q.model || a.task !== q.task) return 'approval_gone'; if (a.max_microusd - a.reserved_microusd - a.spent_microusd < est) return 'approval_small'; if (spent() + est > cap()) return 'month_cap'; db.prepare('UPDATE approvals SET reserved_microusd = reserved_microusd + ? WHERE id = ?').run(est, id); return null; },
    settle: (jobId, n, cost) => tx(db, () => { const t = db.prepare('SELECT a.cost_microusd est, j.approval_id id FROM attempts a JOIN jobs j ON j.id = a.job_id WHERE a.job_id = ? AND a.n = ?').get(jobId, n); if (!t || !t.id) return; db.prepare('UPDATE attempts SET cost_microusd = ? WHERE job_id = ? AND n = ?').run(cost, jobId, n); db.prepare('UPDATE approvals SET reserved_microusd = MAX(0, reserved_microusd - ?), spent_microusd = spent_microusd + ? WHERE id = ?').run(t.est, cost, t.id); }),
    // { scope: 'once' | 'session' | 'month', max }
    add: (q, by) => { const max = money(q.max), scope = q.scope; if (!['once', 'session', 'month'].includes(scope)) throw oops('bad_input'); if (mode() !== 'paid') throw oops('paid_off'); if (max > cap()) throw oops('month_cap'); const id = crypto.randomUUID(); db.prepare('INSERT INTO approvals (id, scope, provider_id, model_id, task, max_microusd, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, scope, q.provider, q.model, q.task, max, scope === 'once' ? now() + HOUR : scope === 'session' ? now() + 12 * HOUR : next(), now()); audit(db, by, 'approval.add', id, { scope, provider: q.provider, model: q.model, task: q.task, max }); return id; },
    drop: (id, by) => { if (!db.prepare('UPDATE approvals SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(now(), id).changes) throw oops('not_found'); audit(db, by, 'approval.revoke', id); },
    // সীমা কমালে বা Free Mode এ ফিরলে সাথে সাথে কাজ করে, কারণ hold() প্রতিবার নতুন করে দেখে
    set: (q, by) => tx(db, () => { if (q.cap !== undefined) { if (!Number.isInteger(q.cap) || q.cap < 0 || q.cap > MOST) throw oops('bad_input'); setting(db, 'monthly_cap_microusd', q.cap); audit(db, by, 'money.cap', String(q.cap)); } if (q.mode !== undefined) { if (!['free', 'paid'].includes(q.mode)) throw oops('bad_input'); setting(db, 'mode', q.mode); if (q.mode === 'free') db.prepare('UPDATE approvals SET revoked_at = ? WHERE revoked_at IS NULL').run(now()); audit(db, by, 'money.mode', q.mode); } }),
    list: () => db.prepare('SELECT * FROM approvals WHERE revoked_at IS NULL AND expires_at > ? ORDER BY created_at DESC').all(now()).filter((a) => a.scope !== 'once' || a.reserved_microusd > 0).map(view),
    state: () => ({ mode: mode(), cap: cap(), spent: spent(), month: month(), resetsAt: next(), approvals: A.list() })
  };
  return A;
};
module.exports.estimate = estimate;
