/* password.js: remote এ ঢোকার password আর login এর চাপ সামলানো। database এ শুধু scrypt এর ছাপ থাকে, password নয় */
'use strict';
const crypto = require('crypto'), { setting, audit, tx } = require('./db');
const oops = (code, more) => Object.assign(new Error(code), { code, ...more }), KEY = 'admin_password', N = 32768, MIN = 12, FAILS = 5, REST = 15 * 60e3, LINE = 4, MAP = 5000;
const print = (text, salt) => new Promise((ok, no) => crypto.scrypt(text.normalize('NFC'), salt, 32, { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));

module.exports = (db, now = Date.now) => {
  const bad = new Map(); let busy = 0; // ঠিকানা -> { n, until }; শুধু স্মৃতিতে
  // IPv6 এ একজনের হাতে পুরো /64 থাকে, তাই ওটাকে একজন ধরা হয়
  const who = (ip) => { const s = String(ip || '?').replace(/^::ffff:/i, ''); if (!s.includes(':')) return s; const [a, b] = s.split('::'), L = a.split(':').filter(Boolean), R = (b || '').split(':').filter(Boolean); return (b === undefined ? L : [...L, ...Array(Math.max(0, 8 - L.length - R.length)).fill('0'), ...R]).slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':'); };
  return {
    has: () => !!setting(db, KEY),
    // বদলালে আগের সব ঢোকা বাতিল
    set: async (text) => { if (typeof text !== 'string' || text.length < MIN || text.length > 200) throw oops('weak_password'); const salt = crypto.randomBytes(16), k = await print(text, salt); tx(db, () => { setting(db, KEY, { salt: salt.toString('hex'), hash: k.toString('hex') }); db.prepare('UPDATE clients SET revoked_at = ? WHERE origin IS NULL AND revoked_at IS NULL').run(now()); audit(db, 'system', 'password.set', null); }); },
    check: async (text, ip) => {
      const me = who(ip), t = now(), was = bad.get(me); if (was && was.until <= t) bad.delete(me); if (was && was.until > t && was.n >= FAILS) throw oops('slow_down');
      const p = setting(db, KEY); if (!p || typeof text !== 'string' || !text || text.length > 200) throw oops('bad_password'); if (busy >= LINE) throw oops('busy');
      // আগে গুনে রাখি, যাতে একসাথে অনেক চেষ্টা পাঠিয়ে সীমা এড়ানো না যায়
      const q = bad.get(me) || { n: 0 }; q.n++; q.until = t + REST; bad.delete(me); bad.set(me, q); if (bad.size > MAP) bad.delete(bad.keys().next().value);
      busy++; let k; try { k = await print(text, Buffer.from(p.salt, 'hex')); } finally { busy--; } if (!crypto.timingSafeEqual(k, Buffer.from(p.hash, 'hex'))) { audit(db, 'remote', 'login.bad', null); throw oops('bad_password'); } bad.delete(me);
    }
  };
};
