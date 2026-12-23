/* db.js: SQLite খোলা আর migration। বাইরের package লাগে না, Node এর নিজের node:sqlite।
   নতুন বদল = migrations/ এ পরের নম্বরের .sql ফাইল। পুরোনো database বদলানোর আগে নিজে থেকে একটা কপি রাখা হয়। */
'use strict';
const fs = require('fs'), path = require('path'), { DatabaseSync } = require('node:sqlite');
const DIR = path.join(__dirname, 'migrations');

// একসাথে সব, নইলে কিছুই না
const tx = (db, f) => { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };

const list = (dir) => fs.readdirSync(dir).filter((f) => /^\d{3}\.sql$/.test(f)).sort().map((f) => ({ v: +f.slice(0, 3), file: path.join(dir, f) }));
const version = (db) => (db.prepare("SELECT 1 x FROM sqlite_master WHERE name = 'schema_migrations'").get() ? db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v || 0 : 0);

const open = (file, { dir = DIR } = {}) => {
  const db = new DatabaseSync(file);
  try {
    // EXCLUSIVE: এক database এ একবারে একটাই gateway, নইলে একটা আরেকটার চলতি কাজ নষ্ট করত। হঠাৎ বন্ধ হলে তালা নিজে খোলে
    db.exec('PRAGMA busy_timeout = 1000; PRAGMA locking_mode = EXCLUSIVE; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;');
    const M = list(dir), now = version(db), top = M.length ? M[M.length - 1].v : 0;
    if (now > top) throw Object.assign(new Error(`database version ${now} is newer than this program (${top})`), { code: 'db_newer' });
    const todo = M.filter((m) => m.v > now);
    if (now && todo.length) { const b = `${file}.v${now}-${Date.now()}.bak`; db.prepare('VACUUM INTO ?').run(b); if (process.platform !== 'win32') fs.chmodSync(b, 0o600); }
    for (const m of todo) tx(db, () => { db.exec(fs.readFileSync(m.file, 'utf8')); db.prepare('INSERT INTO schema_migrations VALUES (?, ?)').run(m.v, Date.now()); });
    return db;
  } catch (e) { db.close(); throw e.errcode === 5 ? Object.assign(new Error('another gateway is using this database'), { code: 'db_busy' }) : e; }
};

const setting = (db, key, value) => {
  if (value === undefined) { const r = db.prepare('SELECT value_json j FROM settings WHERE key = ?').get(key); return r ? JSON.parse(r.j) : undefined; }
  db.prepare('INSERT INTO settings VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at').run(key, JSON.stringify(value), Date.now());
};
// কে কী করল। এখানে key, token বা গল্পের লেখা দেবেন না
const audit = (db, actor, action, target, detail) => db.prepare('INSERT INTO audit_log (at, actor, action, target, detail_json) VALUES (?, ?, ?, ?, ?)').run(Date.now(), actor, action, target ?? null, detail ? JSON.stringify(detail) : null);

module.exports = { open, tx, version, setting, audit };
