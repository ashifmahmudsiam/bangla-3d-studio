/* vault.js: provider এর API key AES-256-GCM দিয়ে লুকানো। বাইরে যায় শুধু শেষ ৪ অক্ষর; reveal() শুধু server এর ভেতরে, provider কে ডাকার সময়।
   মূল চাবি থাকে database এর বাইরে, master.key ফাইলে (বা B3_MASTER_KEY তে)। ওটা হারালে জমানো key আর খোলা যায় না, আবার বসাতে হয়। */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { setting, audit, tx } = require('./db');
const oops = (code, m) => Object.assign(new Error(m || code), { code }), id = () => crypto.randomUUID(), CHECK = 'b3-vault-ok';

const master = (dir, db, env) => {
  if (env) { if (!/^[0-9a-f]{64}$/i.test(env)) throw oops('master_bad', 'B3_MASTER_KEY must be 64 hex characters'); return Buffer.from(env, 'hex'); }
  const f = path.join(dir, 'master.key');
  if (fs.existsSync(f)) { const k = Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex'); if (k.length !== 32) throw oops('master_bad', 'master.key is damaged'); return k; }
  // আগে থেকে লুকানো কিছু থাকলে নতুন চাবি বানানো মানে পুরোনো key চুপচাপ হারানো
  if (setting(db, 'vault_check')) throw oops('master_missing', 'master.key is missing');
  const k = crypto.randomBytes(32); fs.writeFileSync(f, k.toString('hex') + '\n', { mode: 0o600, flag: 'wx' }); return k;
};

const open = (dir, db, env) => {
  const key = master(dir, db, env);
  // tie: কোন ঘরের জন্য লুকানো; এক ঘরের লেখা আরেক ঘরে বসালে খোলে না
  const seal = (text, tie) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); c.setAAD(Buffer.from(tie)); const ciphertext = Buffer.concat([c.update(text, 'utf8'), c.final()]); return { ciphertext, iv, tag: c.getAuthTag() }; };
  const unseal = (r, tie) => { try { const d = crypto.createDecipheriv('aes-256-gcm', key, r.iv, { authTagLength: 16 }); d.setAAD(Buffer.from(tie)); d.setAuthTag(r.tag); return Buffer.concat([d.update(r.ciphertext), d.final()]).toString('utf8'); } catch (_) { throw oops('vault_locked', 'could not unlock a stored key'); } };
  const hex = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Buffer.from(v).toString('hex')])), old = setting(db, 'vault_check');
  if (!old) setting(db, 'vault_check', hex(seal(CHECK, 'check')));
  else { let good = false; try { good = unseal(Object.fromEntries(Object.entries(old).map(([k, v]) => [k, Buffer.from(v, 'hex')])), 'check') === CHECK; } catch (_) { } if (!good) throw oops('master_wrong', 'the master key does not match this database'); }

  const COLS = 'id, provider_id, label, last4, billing, status, enabled, checked_at, created_at', tie = (r) => r.id + '|' + r.provider_id;
  const show = (r) => r && { id: r.id, provider: r.provider_id, label: r.label, last4: r.last4, billing: r.billing, status: r.status, enabled: !!r.enabled, checkedAt: r.checked_at, createdAt: r.created_at };
  const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
  const V = {
    list: () => db.prepare(`SELECT ${COLS} FROM credentials ORDER BY created_at, id`).all().map(show),
    get: (i) => show(db.prepare(`SELECT ${COLS} FROM credentials WHERE id = ?`).get(i)),
    add: ({ provider, label, secret, billing = 'unknown' }, by) => {
      if (typeof secret !== 'string' || !/^[\x21-\x7e]{8,4096}$/.test(secret.trim())) throw oops('bad_secret'); if (!['none', 'enabled', 'unknown'].includes(billing)) throw oops('bad_input');
      if (typeof provider !== 'string' || !db.prepare('SELECT 1 x FROM providers WHERE id = ?').get(provider)) throw oops('no_provider');
      const s = secret.trim(), r = { id: id(), provider_id: provider }, e = seal(s, tie(r)); // ছোট key তে শেষ ৪ অক্ষরও বেশি বলে দেয়
      tx(db, () => { db.prepare('INSERT INTO credentials (id, provider_id, label, ciphertext, iv, tag, key_version, last4, billing, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)').run(r.id, provider, text(label, 60) || provider, e.ciphertext, e.iv, e.tag, s.length >= 16 ? s.slice(-4) : '', billing, Date.now()); audit(db, by, 'credential.add', r.id, { provider, billing }); });
      return V.get(r.id);
    },
    edit: (i, q, by) => {
      const was = V.get(i); if (!was) throw oops('not_found'); const n = { label: 'label' in q ? text(q.label, 60) || was.label : was.label, billing: 'billing' in q ? q.billing : was.billing, enabled: 'enabled' in q ? q.enabled : was.enabled };
      if (!['none', 'enabled', 'unknown'].includes(n.billing) || typeof n.enabled !== 'boolean') throw oops('bad_input');
      tx(db, () => { db.prepare('UPDATE credentials SET label = ?, billing = ?, enabled = ? WHERE id = ?').run(n.label, n.billing, +n.enabled, i); if (q.enabled === true) db.prepare("UPDATE credentials SET status = 'unchecked' WHERE id = ?").run(i); /* আবার চালু করা = আবার চেষ্টা করতে দেওয়া */ audit(db, by, 'credential.edit', i, { billing: n.billing, enabled: n.enabled }); }); return V.get(i);
    },
    // provider কী বলল: ok, bad_key (401/403), payment (402)। শেষ দুটো হলে আর পাঠানো হয় না, যতক্ষণ না আপনি আবার চালু করেন
    mark: (i, status) => db.prepare('UPDATE credentials SET status = ?, checked_at = ? WHERE id = ?').run(status, Date.now(), i),
    drop: (i, by) => { if (!V.get(i)) throw oops('not_found'); tx(db, () => { db.prepare('DELETE FROM credentials WHERE id = ?').run(i); audit(db, by, 'credential.delete', i); }); db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); },
    reveal: (i) => { const r = db.prepare('SELECT * FROM credentials WHERE id = ?').get(i); if (!r) throw oops('not_found'); return unseal(r, tie(r)); }
  };
  return V;
};
module.exports = { open };
