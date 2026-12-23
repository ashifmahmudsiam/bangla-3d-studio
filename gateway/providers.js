/* providers.js: provider ও তার version। version একবার জমা হলে বদলায় না; নতুন কিছু = নতুন version, ফেরানো = পুরোনোটা আবার চালু।
   providers/*.json আগে থেকে দেওয়া; সেগুলোও শুরুতে বন্ধ। নতুন version নিজে থেকে চালু হয় না। */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { tx, audit } = require('./db'), M = require('./manifest');
const oops = (code) => Object.assign(new Error(code), { code });
const order = (v) => (Array.isArray(v) ? v.map(order) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, order(v[k])])) : v);
const sha = (m) => { const { version, ...x } = m; return crypto.createHash('sha256').update(JSON.stringify(order(x))).digest('hex'); };

module.exports = (db, { log, dir = path.join(__dirname, 'providers') }) => {
  const row = (id) => db.prepare('SELECT * FROM providers WHERE id = ?').get(id), ver = (id, v) => db.prepare('SELECT * FROM provider_versions WHERE provider_id = ? AND version = ?').get(id, v);
  const last = (id) => db.prepare('SELECT MAX(version) v FROM provider_versions WHERE provider_id = ?').get(id).v || 0;
  const put = (m, source, by) => tx(db, () => {
    const at = Date.now(); if (!row(m.id)) db.prepare('INSERT INTO providers (id, source, created_at) VALUES (?, ?, ?)').run(m.id, source, at);
    db.prepare("INSERT INTO provider_versions (provider_id, version, manifest_json, sha256, state, created_at) VALUES (?, ?, ?, ?, 'draft', ?)").run(m.id, m.version, JSON.stringify(m), sha(m), at);
    for (const x of m.models) db.prepare('INSERT INTO models (provider_id, provider_version, model_id, task, cost_class, limits_json, capabilities_json, enabled, verified_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)').run(m.id, m.version, x.id, M.task(m, x), x.cost, JSON.stringify(x.limits || {}), JSON.stringify({ languages: x.languages, json: x.json || 'none', maxChars: x.maxChars || null }), x.verifiedAt ? Date.parse(x.verifiedAt) : null);
    audit(db, by, 'provider.version', `${m.id}@${m.version}`, { source });
  });
  const P = {
    // চালুর সময়: দেওয়া ফাইলের নতুন version থাকলে খসড়া হিসেবে জমা
    sync: () => { for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) try {
      const m = M.check(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))), r = row(m.id), v = ver(m.id, m.version); if (r && r.source !== 'builtin') { log(`${f}: id already used by a custom provider`); continue; }
      if (v) { if (v.sha256 !== sha(m)) log(`${f}: changed without a new version number, ignored`); } else if (m.version > last(m.id)) put(m, 'builtin', 'system');
    } catch (e) { log(`${f}: ${e.message}`); } },
    add: (raw, by) => {
      const m = { ...M.check(raw) }, r = row(m.id); if (r && r.source === 'builtin') throw oops('builtin'); const old = r && db.prepare('SELECT version FROM provider_versions WHERE provider_id = ? AND sha256 = ?').get(m.id, sha(m)); if (old) return P.get(m.id);
      // একই নামে ঠিকানা বদলালে জমানো key অন্য জায়গায় চলে যেত; তাই নতুন ঠিকানা = নতুন id
      if (r && new URL(JSON.parse(ver(m.id, last(m.id)).manifest_json).baseUrl).origin !== new URL(m.baseUrl).origin) throw oops('new_address'); m.version = last(m.id) + 1; put(m, 'custom', by); return P.get(m.id);
    },
    activate: (id, v, by) => tx(db, () => { const x = Number.isInteger(v) && ver(id, v); if (!x) throw oops('not_found'); if (x.state === 'draft') throw oops('not_tested'); db.prepare("UPDATE provider_versions SET state = 'retired' WHERE provider_id = ? AND state = 'active'").run(id); db.prepare("UPDATE provider_versions SET state = 'active' WHERE provider_id = ? AND version = ?").run(id, v); db.prepare('UPDATE providers SET active_version = ?, enabled = 1 WHERE id = ?').run(v, id); audit(db, by, 'provider.activate', `${id}@${v}`); }),
    enable: (id, on, by) => { const r = row(id); if (!r) throw oops('not_found'); if (typeof on !== 'boolean') throw oops('bad_input'); if (on && !r.active_version) throw oops('not_tested'); tx(db, () => { db.prepare('UPDATE providers SET enabled = ? WHERE id = ?').run(+on, id); audit(db, by, on ? 'provider.on' : 'provider.off', id); }); },
    tested: (id, v) => db.prepare("UPDATE provider_versions SET state = 'tested' WHERE provider_id = ? AND version = ? AND state = 'draft'").run(id, v),
    manifest: (id, v) => { const r = row(id), x = r && ver(id, v ?? r.active_version ?? -1); return x ? { ...JSON.parse(x.manifest_json), version: x.version } : null; },
    on: (id) => { const r = row(id); return !!(r && r.enabled && r.active_version); },
    get: (id) => { const r = row(id); if (!r) throw oops('not_found'); const V = db.prepare('SELECT version, state, created_at FROM provider_versions WHERE provider_id = ? ORDER BY version').all(id); return { id, source: r.source, enabled: !!r.enabled, activeVersion: r.active_version, versions: V.map((x) => ({ version: x.version, state: x.state, createdAt: x.created_at })), manifest: P.manifest(id, r.active_version ?? V.at(-1)?.version), models: V.length ? P.models(id, r.active_version ?? V.at(-1).version) : [], newest: V.length ? { version: V.at(-1).version, state: V.at(-1).state, models: P.models(id, V.at(-1).version) } : null }; },
    models: (id, v) => { const m = P.manifest(id, v); return m.models.map((x) => ({ ...x, task: M.task(m, x) })); },
    list: () => db.prepare('SELECT id FROM providers ORDER BY source, id').all().map((r) => P.get(r.id))
  };
  P.sync(); return P;
};
