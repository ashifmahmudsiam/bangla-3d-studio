/* backup.js: gateway এর database এর কপি রাখা ও ফেরানো। কপিতে key গুলো তালা দেওয়াই থাকে; master.key কপিতে যায় না, আলাদা জায়গায় রাখতে হয় */
'use strict';
const fs = require('fs'), path = require('path'), { DatabaseSync } = require('node:sqlite'), D = require('./db'), Vault = require('./vault'), Approvals = require('./approvals');
const KEEP = 10, NAME = /^gateway-\d{8}-\d{9}\.db$/, oops = (code) => Object.assign(new Error(code), { code }), at = (dir) => path.join(dir, 'backups');
const list = (dir) => { try { return fs.readdirSync(at(dir)).filter((f) => NAME.test(f)).sort().reverse().map((f) => { const s = fs.statSync(path.join(at(dir), f)); return { name: f, size: s.size, at: Math.round(s.mtimeMs) }; }); } catch (_) { return []; } };
const stamp = () => new Date().toISOString().replace(/[-:.Z]/g, '').replace('T', '-');
const lock = (f) => { if (process.platform !== 'win32') fs.chmodSync(f, 0o600); };
const make = (db, dir) => { fs.mkdirSync(at(dir), { recursive: true, mode: 0o700 }); const name = `gateway-${stamp()}.db`, f = path.join(at(dir), name); db.prepare('VACUUM INTO ?').run(f); lock(f); for (const x of list(dir).slice(KEEP)) fs.rmSync(path.join(at(dir), x.name)); return list(dir).find((x) => x.name === name); };
const daily = (db, dir) => { const [x] = list(dir); return !x || Date.now() - x.at > 864e5 ? make(db, dir) : null; };

// Gateway বন্ধ থাকতে হবে। আগে কপিটা পরীক্ষা, তারপর এখনকারটা সরিয়ে রাখা, তারপর বসানো। পুরোনো ঢোকা ও টাকার অনুমতি ফেরে না, Free Mode এ শুরু
const restore = (dir, from, masterKey) => {
  const file = path.join(dir, 'gateway.db'), src = path.resolve(from), tmp = path.join(dir, `restore-${process.pid}.tmp`); if (!fs.existsSync(src) || !fs.statSync(src).isFile()) throw oops('no_backup'); let db, kept = null;
  if (!masterKey && !fs.existsSync(path.join(dir, 'master.key'))) throw oops('master_missing'); fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); if (fs.existsSync(file)) D.open(file).close(); // চালু থাকলে এখানেই db_busy
  try {
    fs.copyFileSync(src, tmp); lock(tmp); let good = false; try { db = new DatabaseSync(tmp); good = db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok' && D.version(db) > 0 && !!D.setting(db, 'vault_check'); } catch (_) { } finally { if (db) db.close(); } if (!good) throw oops('bad_backup');
    db = D.open(tmp); try { Vault.open(dir, db, masterKey); Approvals(db, Date.now).set({ mode: 'free' }, 'system'); db.prepare('UPDATE clients SET revoked_at = ? WHERE revoked_at IS NULL').run(Date.now()); D.audit(db, 'system', 'backup.restore', path.basename(src)); db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } finally { db.close(); }
    if (fs.existsSync(file)) { fs.mkdirSync(at(dir), { recursive: true, mode: 0o700 }); kept = path.join(at(dir), `before-restore-${stamp()}.db`); fs.renameSync(file, kept); for (const x of ['-wal', '-shm']) fs.rmSync(file + x, { force: true }); }
    try { fs.renameSync(tmp, file); } catch (e) { if (kept) fs.renameSync(kept, file); throw e; } return { kept };
  } finally { for (const f of fs.readdirSync(dir)) if (f.startsWith(path.basename(tmp))) fs.rmSync(path.join(dir, f), { force: true }); }
};
module.exports = { list, make, daily, restore };
