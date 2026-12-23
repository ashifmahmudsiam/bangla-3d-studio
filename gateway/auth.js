/* auth.js: কে ঢুকছে, কী করতে পারে।
   ১. এই কম্পিউটার: start.js একবারের একটা ঠিকানা (/b3/open/<কোড>) browser এ খোলে, তাতে HttpOnly cookie বসে। পুরো অধিকার।
   ২. অন্য ঠিকানার স্টুডিও (যেমন github.io): ভেতর থেকে কোড বানিয়ে সেখানে বসালে token পায়। শুধু কাজ করানোর অধিকার; key বা খরচ ছুঁতে পারে না।
   ৩. Remote: password দিয়ে (password.js), HTTPS এ। পুরো অধিকার, ৭ দিন।
   database এ token বা কোড থাকে না, শুধু hash। */
'use strict';
const crypto = require('crypto'), { audit, tx, setting } = require('./db');
const oops = (code) => Object.assign(new Error(code), { code }), hash = (t) => crypto.createHash('sha256').update(t).digest('hex'), mint = () => crypto.randomBytes(32).toString('base64url');
const DAY = 864e5, CODE_MS = 3 * 60e3, MAX_CODES = 20;

module.exports = (db, now = Date.now) => {
  const codes = new Map(); // hash -> { kind, origin, until }; শুধু স্মৃতিতে, বন্ধ করলে শেষ
  const code = (kind, origin = null) => { for (const [k, c] of codes) if (c.until <= now()) codes.delete(k); if (codes.size >= MAX_CODES) codes.delete(codes.keys().next().value); const c = crypto.randomBytes(16).toString('hex'); codes.set(hash(c), { kind, origin, until: now() + CODE_MS }); return c; };
  const use = (c, kind, origin = null) => { const k = hash(String(c)), q = codes.get(k); if (!q || q.kind !== kind) throw oops('bad_code'); codes.delete(k); if (q.until <= now() || q.origin !== origin) throw oops('bad_code'); };
  const add = (name, origin, scopes, days) => { const token = mint(), id = crypto.randomUUID(); tx(db, () => { db.prepare('INSERT INTO clients (id, name, token_hash, origin, scopes_json, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, name, hash(token), origin, JSON.stringify(scopes), now() + days * DAY, now()); audit(db, id, 'client.add', id, { origin, scopes }); }); return { token, id, maxAge: days * 86400 }; };
  // 'https://a.b' ধরনের পূর্ণ ঠিকানা; স্থানীয় ছাড়া http নয়
  const origin = (o) => { let u; try { u = new URL(String(o)); } catch (_) { throw oops('bad_input'); } if (u.protocol !== 'https:' && !(u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))) throw oops('bad_input'); return u.origin; };
  return {
    localCode: () => code('local'),
    openLocal: (c) => { use(c, 'local'); return add('এই কম্পিউটার', null, ['admin', 'use'], 30); },
    openRemote: () => add('Remote login', null, ['admin', 'use'], 7),
    pairCode: (o, by) => { const q = origin(o), all = setting(db, 'origins') || []; if (!all.includes(q)) { if (all.length >= 20) throw oops('bad_input'); setting(db, 'origins', [...all, q]); } audit(db, by, 'pair.code', q); return { code: code('pair', q), origin: q, expiresIn: CODE_MS / 1000 }; },
    pair: (c, o, name) => { if (!o) throw oops('bad_code'); use(c, 'pair', o); return add(String(name || o).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 60) || o, o, ['use'], 90); },
    allowed: (o) => !!o && (setting(db, 'origins') || []).includes(o),
    // cookie (o = null) আর token (o = পাতার ঠিকানা) এক জিনিস নয়: একটার বদলে আরেকটা চলে না
    who: (token, o) => { if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return null; const r = db.prepare('SELECT * FROM clients WHERE token_hash = ?').get(hash(token)); return r && !r.revoked_at && r.expires_at > now() && r.origin === o ? { id: r.id, name: r.name, scopes: JSON.parse(r.scopes_json), expiresAt: r.expires_at } : null; },
    list: () => db.prepare('SELECT id, name, origin, scopes_json, expires_at, created_at FROM clients WHERE revoked_at IS NULL AND expires_at > ? ORDER BY created_at').all(now()).map((r) => ({ id: r.id, name: r.name, origin: r.origin, scopes: JSON.parse(r.scopes_json), expiresAt: r.expires_at, createdAt: r.created_at })),
    revoke: (i, by) => { if (!db.prepare('UPDATE clients SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(now(), i).changes) throw oops('not_found'); audit(db, by, 'client.revoke', i); }
  };
};
