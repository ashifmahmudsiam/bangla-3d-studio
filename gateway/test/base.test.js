// চালানো: npm run test:gateway। ইন্টারনেট, আসল key বা আপনার জমানো তথ্য লাগে না; সব অস্থায়ী folder এ
'use strict';
const { test } = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), net = require('net'), { spawn } = require('child_process');
const D = require('../db'), Vault = require('../vault'), { create } = require('../server'), KEY = 'sk-fake-' + 'q7Zx'.repeat(8), GH = 'https://studio.example';
const tmp = (t, first = () => {}) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'b3gw-')); t.after(async () => { await first(); fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); }); return d; };
const code = (c) => (e) => e.code === c;
const provider = (db, id) => db.prepare("INSERT INTO providers (id, source, created_at) VALUES (?, 'custom', 0)").run(id);
const boot = async (t, o = {}) => {
  let close = () => {}; const dir = tmp(t, () => close()), logs = [], g = create({ dir, log: (m) => logs.push(m), ...o }), port = await g.listen(0); let open = true; close = async () => { if (open) { open = false; await g.close(); } }; const own = 'http://localhost:' + port;
  const ask = (method, p, { body, raw, h = {} } = {}) => new Promise((ok, no) => { const b = raw ?? (body === undefined ? null : JSON.stringify(body)), q = http.request({ host: '127.0.0.1', port, method, path: p, headers: { host: 'localhost:' + port, ...(b !== null && { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) }), ...h } }, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => { const text = Buffer.concat(c).toString(); let j = null; try { j = JSON.parse(text); } catch (_) { } ok({ s: r.statusCode, h: r.headers, text, j, code: j && j.error && j.error.code }); }); }); q.on('error', no); q.end(b); });
  const login = async () => { const r = await ask('GET', '/b3/open/' + g.auth.localCode()); return { cookie: r.h['set-cookie'][0].split(';')[0], origin: own }; };
  return { g, dir, logs, port, own, ask, login, close: () => close() };
};
const pair = async (x, me, origin = GH) => { const c = (await x.ask('POST', '/b3/v1/pair-codes', { h: me, body: { origin } })).j.code; return (await x.ask('POST', '/b3/v1/pair', { h: { origin }, body: { code: c, name: 'ফোন' } })).j.token; };

test('database: শুরু, আবার খোলা, backup, আটকে গেলে আগের অবস্থা', (t) => {
  const d = tmp(t), f = path.join(d, 'g.db'), dir = path.join(d, 'm'); fs.mkdirSync(dir); fs.copyFileSync(path.join(__dirname, '../migrations/001.sql'), path.join(dir, '001.sql'));
  let db = D.open(f, { dir }); A.equal(D.version(db), 1); A.equal(D.setting(db, 'mode'), 'free'); A.equal(D.setting(db, 'monthly_cap_microusd'), 0); provider(db, 'p'); db.close();
  db = D.open(f, { dir }); A.equal(D.version(db), 1); db.close(); A.equal(fs.readdirSync(d).filter((x) => x.endsWith('.bak')).length, 0);
  fs.writeFileSync(path.join(dir, '002.sql'), 'CREATE TABLE extra (a); INSERT INTO nowhere VALUES (1);'); A.throws(() => D.open(f, { dir }));
  fs.writeFileSync(path.join(dir, '002.sql'), 'CREATE TABLE extra (a);'); db = D.open(f, { dir }); A.equal(D.version(db), 2); A.equal(db.prepare('SELECT count(*) n FROM providers').get().n, 1); db.close();
  const bak = fs.readdirSync(d).filter((x) => x.endsWith('.bak')); A.ok(bak.length >= 1); db = D.open(path.join(d, bak[0]), { dir: path.join(__dirname, '../migrations') }); A.equal(db.prepare('SELECT count(*) n FROM providers').get().n, 1); db.close();
  fs.rmSync(path.join(dir, '002.sql')); A.throws(() => D.open(f, { dir }), code('db_newer'));
  db = D.open(path.join(d, 'z.db')); A.throws(() => D.open(path.join(d, 'z.db')), code('db_busy')); db.close(); D.open(path.join(d, 'z.db')).close();
});

test('provider এর পুরোনো version বদলানো যায় না; কাজ দুবার লেখা যায় না', (t) => {
  const db = D.open(path.join(tmp(t), 'g.db')); provider(db, 'p'); db.exec("INSERT INTO provider_versions VALUES ('p',1,'{}','x','draft',NULL,0)");
  A.throws(() => db.exec("UPDATE provider_versions SET manifest_json = '{\"a\":1}'"), /cannot change/); db.exec("UPDATE provider_versions SET state = 'active'");
  A.throws(() => db.exec("INSERT INTO credentials VALUES ('c','nai','l',x'00',x'00',x'00',1,'','none','x',1,0,0)"), /FOREIGN/);
  db.exec("INSERT INTO clients VALUES ('c','n','h',NULL,'[]',0,NULL,0)"); const j = "INSERT INTO jobs (id, client_id, task, idempotency_key, fingerprint, state, created_at) VALUES "; db.exec(j + "('1','c','story','k','f','queued',0)"); A.throws(() => db.exec(j + "('2','c','story','k','f','queued',0)"), /UNIQUE/); db.close();
});

test('key লুকানো: খোলা যায়, ফাইলে দেখা যায় না, নষ্ট বা অদলবদল করলে খোলে না', (t) => {
  const d = tmp(t), f = path.join(d, 'g.db'), db = D.open(f), v = Vault.open(d, db); provider(db, 'p'); provider(db, 'q');
  const a = v.add({ provider: 'p', label: 'আমার key', secret: KEY }, 'me'), b = v.add({ provider: 'p', secret: KEY + 'B' }, 'me'); A.equal(v.reveal(a.id), KEY); A.equal(a.last4, KEY.slice(-4)); A.equal(a.billing, 'unknown'); A.ok(!JSON.stringify(v.list()).includes(KEY));
  A.equal(v.add({ provider: 'p', secret: 'short-key' }, 'me').last4, ''); for (const s of ['', 'x', 'has space in it', 'বাংলা-key-১২৩৪', 5, null, 'line\nbreak-123']) A.throws(() => v.add({ provider: 'p', secret: s }, 'me'), code('bad_secret')); A.throws(() => v.add({ provider: 'nai', secret: KEY }, 'me'), code('no_provider'));
  const all = () => fs.readdirSync(d).map((x) => fs.readFileSync(path.join(d, x), 'latin1')).join(''); A.ok(!all().includes(KEY));
  const row = db.prepare('SELECT ciphertext c, iv, tag FROM credentials WHERE id = ?').get(b.id), was = db.prepare('SELECT ciphertext c, iv, tag FROM credentials WHERE id = ?').get(a.id), put = (r) => db.prepare('UPDATE credentials SET ciphertext = ?, iv = ?, tag = ? WHERE id = ?').run(r.c, r.iv, r.tag, a.id);
  put(row); A.throws(() => v.reveal(a.id), code('vault_locked')); const bad = { ...was, c: Buffer.from(was.c) }; bad.c[0] ^= 1; put(bad); A.throws(() => v.reveal(a.id), code('vault_locked')); put(was); A.equal(v.reveal(a.id), KEY);
  db.prepare("UPDATE credentials SET provider_id = 'q' WHERE id = ?").run(a.id); A.throws(() => v.reveal(a.id), code('vault_locked')); v.drop(a.id, 'me'); A.equal(v.get(a.id), undefined); db.close();
});

test('master.key: হারালে বা বদলালে থামে, নতুন বানিয়ে পুরোনো key নষ্ট করে না', (t) => {
  const d = tmp(t), f = path.join(d, 'g.db'), mk = path.join(d, 'master.key'); let db = D.open(f); Vault.open(d, db); const k = fs.readFileSync(mk);
  fs.renameSync(mk, mk + '.x'); A.throws(() => Vault.open(d, db), code('master_missing')); A.ok(!fs.existsSync(mk)); fs.writeFileSync(mk, 'ab'.repeat(32)); A.throws(() => Vault.open(d, db), code('master_wrong')); fs.writeFileSync(mk, 'zz'); A.throws(() => Vault.open(d, db), code('master_bad')); A.throws(() => Vault.open(d, db, 'short'), code('master_bad')); fs.writeFileSync(mk, k); Vault.open(d, db); db.close();
  const e = tmp(t); db = D.open(path.join(e, 'g.db')); Vault.open(e, db, 'cd'.repeat(32)); A.ok(!fs.existsSync(path.join(e, 'master.key'))); db.close();
});

test('ঢোকা: একবারের কোড, cookie, মেয়াদ, বের হওয়া', async (t) => {
  let now = Date.now(); const x = await boot(t, { now: () => now }), c = x.g.auth.localCode();
  A.equal((await x.ask('GET', '/b3/v1/status')).code, 'login'); A.equal((await x.ask('GET', '/b3/open/' + c, { h: { 'sec-fetch-site': 'cross-site' } })).code, 'bad_origin');
  const r = await x.ask('GET', '/b3/open/' + c), k = r.h['set-cookie'][0]; A.equal(r.s, 302); A.match(k, /HttpOnly; SameSite=Strict; Path=\/b3/); A.equal((await x.ask('GET', '/b3/open/' + c)).code, 'bad_code');
  const late = x.g.auth.localCode(); now += 3 * 60e3 + 1; A.equal((await x.ask('GET', '/b3/open/' + late)).code, 'bad_code');
  const me = { cookie: k.split(';')[0], origin: x.own }, s = await x.ask('GET', '/b3/v1/status', { h: me }); A.equal(s.s, 200); A.equal(s.j.mode, 'free'); A.deepEqual(s.j.me.scopes, ['admin', 'use']);
  const tok = me.cookie.split('=')[1]; A.ok(!JSON.stringify(x.g.db.prepare('SELECT * FROM clients').all()).includes(tok)); A.equal((await x.ask('GET', '/b3/v1/status', { h: { cookie: me.cookie + '; ' + me.cookie } })).code, 'login');
  now += 31 * 864e5; A.equal((await x.ask('GET', '/b3/v1/status', { h: me })).code, 'login'); const me2 = await x.login(); A.equal((await x.ask('POST', '/b3/v1/logout', { h: me2 })).s, 200); A.equal((await x.ask('GET', '/b3/v1/status', { h: me2 })).code, 'login');
});

test('অন্য website আটকানো: Host, Origin, CSRF, cookie আর token আলাদা', async (t) => {
  const x = await boot(t), me = await x.login();
  for (const h of ['evil.example', 'evil.example:' + x.port, 'localhost', 'localhost:1', 'localhost.evil.example:' + x.port]) for (const p of ['/', '/b3/v1/health']) A.equal((await x.ask('GET', p, { h: { host: h } })).code, 'bad_host', h + p);
  // Node এর client ফাঁকা Host এ নিজে ঠিকটা বসায়, তাই এখানে সরাসরি socket
  for (const l of ['Host:\r\n', '', `Host: localhost:${x.port}\r\nHost: evil.example\r\n`]) { const got = await new Promise((ok, no) => { let b = ''; const c = net.connect(x.port, '127.0.0.1', () => c.write('GET / HTTP/1.1\r\n' + l + 'Connection: close\r\n\r\n')); c.on('data', (d) => (b += d)); c.on('close', () => ok(b)); c.on('error', no); }); A.match(got, /^HTTP\/1\.1 40[03]/, JSON.stringify(l)); }
  for (const o of ['https://evil.example', 'null', 'http://localhost:1', 'http://127.0.0.1:' + x.port]) { const r = await x.ask('GET', '/b3/v1/status', { h: { ...me, origin: o } }); A.equal(r.code, 'bad_origin', o); A.equal(r.h['access-control-allow-origin'], undefined); }
  A.equal((await x.ask('POST', '/b3/v1/logout', { h: { cookie: me.cookie } })).code, 'bad_origin'); A.equal((await x.ask('GET', '/b3/v1/status', { h: { cookie: me.cookie, 'sec-fetch-site': 'same-site' } })).code, 'bad_origin');
  A.equal((await x.ask('OPTIONS', '/b3/v1/status', { h: { origin: GH } })).code, 'bad_origin'); const tok = await pair(x, me); A.match(tok, /^[\w-]{43}$/);
  const pre = await x.ask('OPTIONS', '/b3/v1/status', { h: { origin: GH, 'access-control-request-method': 'GET' } }); A.equal(pre.s, 204); A.equal(pre.h['access-control-allow-origin'], GH); A.equal(pre.h['access-control-allow-credentials'], undefined);
  A.equal((await x.ask('GET', '/b3/v1/status', { h: { origin: GH, cookie: me.cookie } })).code, 'login'); A.equal((await x.ask('GET', '/b3/v1/status', { h: { authorization: 'Bearer ' + tok } })).code, 'login'); A.equal((await x.ask('GET', '/b3/v1/status', { h: { cookie: 'b3_gateway=' + tok, origin: x.own } })).code, 'login');
});

test('জোড়া লাগানো website শুধু কাজ করাতে পারে, key ছুঁতে পারে না', async (t) => {
  const x = await boot(t), me = await x.login(), tok = await pair(x, me), h = { origin: GH, authorization: 'Bearer ' + tok };
  const s = await x.ask('GET', '/b3/v1/status', { h }); A.equal(s.s, 200); A.deepEqual(s.j.me.scopes, ['use']); A.equal(s.j.credentials, undefined);
  for (const [m, p] of [['GET', '/credentials'], ['POST', '/credentials'], ['PATCH', '/credentials/a'], ['DELETE', '/credentials/a'], ['GET', '/clients'], ['DELETE', '/clients/a'], ['POST', '/pair-codes']]) A.equal((await x.ask(m, '/b3/v1' + p, { h, ...(m !== 'GET' && { body: {} }) })).code, 'forbidden', m + p);
  const mk = async (o) => (await x.ask('POST', '/b3/v1/pair-codes', { h: me, body: { origin: o } })), c = (await mk(GH)).j.code; await mk('https://other.example'); A.equal((await x.ask('POST', '/b3/v1/pair', { h: { origin: 'https://other.example' }, body: { code: c } })).code, 'bad_code'); A.equal((await x.ask('POST', '/b3/v1/pair', { h: { origin: GH }, body: { code: c } })).code, 'bad_code'); A.equal((await x.ask('POST', '/b3/v1/pair', { h: { origin: GH }, body: { code: x.g.auth.localCode() } })).code, 'bad_code');
  for (const o of ['http://studio.example', '*', 'null', '', null, 'file:///c:/x']) A.equal((await mk(o)).code, 'bad_input', String(o)); A.equal((await mk('https://a.example/path?q=1')).j.origin, 'https://a.example');
  const list = (await x.ask('GET', '/b3/v1/clients', { h: me })).j.clients, it = list.find((q) => q.origin === GH); A.equal(it.name, 'ফোন'); A.equal((await x.ask('DELETE', '/b3/v1/clients/' + it.id, { h: me })).s, 200); A.equal((await x.ask('GET', '/b3/v1/status', { h })).code, 'login');
});

test('key এর API: যোগ, বদল, মোছা; পুরো key কোথাও ফেরে না', async (t) => {
  const x = await boot(t), me = await x.login(), P = '/b3/v1/credentials'; let seen = ''; const go = async (...a) => { const r = await x.ask(...a); seen += r.text; return r; };
  A.equal((await go('POST', P, { h: me, body: { provider: 'nobody-here', secret: KEY } })).code, 'no_provider'); provider(x.g.db, 'nobody-here'); const c = (await go('POST', P, { h: me, body: { provider: 'nobody-here', label: 'ক\u0000খ', secret: KEY } })).j.credential; A.equal(c.last4, KEY.slice(-4)); A.equal(c.label, 'ক খ');
  A.equal((await go('PATCH', P + '/' + c.id, { h: me, body: { billing: 'none', enabled: false } })).j.credential.enabled, false); for (const b of [{ billing: 'free' }, { enabled: 1 }]) A.equal((await go('PATCH', P + '/' + c.id, { h: me, body: b })).code, 'bad_input'); for (const b of [{ provider: {}, secret: KEY }, { provider: 'groq', secret: [KEY] }, {}]) A.ok(['no_provider', 'bad_secret'].includes((await go('POST', P, { h: me, body: b })).code));
  await go('GET', P, { h: me }); await go('GET', '/b3/v1/status', { h: me }); A.equal((await go('DELETE', P + '/' + c.id, { h: me })).s, 200); A.equal((await go('DELETE', P + '/' + c.id, { h: me })).code, 'not_found');
  const audit = JSON.stringify(x.g.db.prepare('SELECT * FROM audit_log').all()); A.match(audit, /credential\.add/); A.match(audit, /credential\.delete/); for (const s of [seen, audit, x.logs.join()]) A.ok(!s.includes(KEY)); await x.close(); A.ok(!fs.readdirSync(x.dir, { withFileTypes: true }).some((f) => f.isFile() && fs.readFileSync(path.join(x.dir, f.name), 'latin1').includes(KEY)));
});

test('ভুল request: JSON, মাপ, ধরন, ঠিকানা; তারপরও server চলে', async (t) => {
  const x = await boot(t), me = await x.login(), P = '/b3/v1/credentials', e = async (m, p, o) => (await x.ask(m, p, { ...o, h: { ...me, ...(o && o.h) } })).code;
  A.equal(await e('POST', P, { raw: '{bad' }), 'bad_json'); A.equal(await e('POST', P, { raw: '[]' }), 'bad_json'); A.equal(await e('POST', P, { raw: 'null' }), 'bad_json'); A.equal(await e('POST', P, { raw: Buffer.from([0x22, 0xff, 0x22]) }), 'bad_json'); A.equal(await e('POST', P, { raw: 'a=1', h: { 'content-type': 'text/plain' } }), 'bad_type');
  A.equal(await e('POST', P, { raw: ' '.repeat(1024 * 1024 + 1) }), 'too_big'); A.equal(await e('GET', '/b3/v1/nai'), 'not_found'); A.equal(await e('PUT', P), 'bad_method'); A.equal(await e('GET', '/b3/v1/constructor'), 'not_found'); A.equal(await e('GET', '/b3/zzz'), 'not_found'); A.equal((await x.ask('GET', '/b3/v1/health')).s, 200); A.deepEqual(x.logs, []);
});

test('ফাইল: স্টুডিও খোলে; gateway, .git, বাইরের ফাইল নয়', async (t) => {
  const x = await boot(t); for (const p of ['/', '/index.html?a=1', '/js/fresh.js', '/dev/check.html']) A.equal((await x.ask('GET', p)).s, 200, p); A.match((await x.ask('GET', '/js/fresh.js')).h['content-type'], /javascript/); A.equal((await x.ask('HEAD', '/')).text, '');
  for (const p of ['/gateway/server.js', '/.git/config', '/js/../gateway/server.js', '/js/%2e%2e/gateway/server.js', '/js/..%2fgateway/server.js', '/js/..%5cgateway/server.js', '/GATEWAY/server.js', '/package.json', '/serve.js', '/js', '/js/fresh.js::$DATA', '/js/fresh.js.', '/js/%00', '//gateway/server.js', '/glb/../../x']) { const r = await x.ask('GET', p); A.equal(r.code, 'not_found', p); } A.equal((await x.ask('GET', '/%zz')).code, 'bad_input'); A.equal((await x.ask('POST', '/', { body: {} })).code, 'bad_method');
});

test('বন্ধ করে আবার চালালে সব থাকে; বাইরের network এ শোনে না', async (t) => {
  const d = tmp(t); let g = create({ dir: d }); await A.rejects(g.listen(0, '0.0.0.0'), code('public_host')); provider(g.db, 'p'); const id = g.vault.add({ provider: 'p', secret: KEY }, 'me').id, tok = g.auth.openLocal(g.auth.localCode()).token; await g.listen(0); A.equal(g.server.address().address, '127.0.0.1'); await g.close();
  g = create({ dir: d }); A.equal(g.vault.reveal(id), KEY); A.ok(g.auth.who(tok, null)); A.equal(g.auth.who(tok, GH), null); g.db.close();
});

test('start.js: চালু হয়, port ব্যস্ত থাকলে বুঝিয়ে থামে', async (t) => {
  const d = tmp(t), busy = http.createServer(); await new Promise((r) => busy.listen(0, '127.0.0.1', r)); t.after(() => busy.close()); const port = busy.address().port;
  const run = (p) => { const c = spawn(process.execPath, [path.join(__dirname, '../start.js'), '--no-open'], { env: { ...process.env, B3_PORT: String(p), B3_DATA: path.join(d, 'x'), B3_MASTER_KEY: '' } }); let s = ''; c.stdout.on('data', (b) => (s += b)); c.stderr.on('data', (b) => (s += b)); return { c, out: () => s, end: new Promise((r) => c.on('exit', r)) }; };
  const a = run(port); A.equal(await a.end, 1); A.match(a.out(), /আগে থেকেই কিছু চলছে/); await new Promise((r) => busy.close(r)); const b = run(port); for (let i = 0; i < 80 && !/open\/\w+/.test(b.out()); i++) await new Promise((r) => setTimeout(r, 100)); const link = (b.out().match(/http:\/\/\S+\/b3\/open\/\w+/) || [])[0]; A.ok(link, b.out()); const r = await fetch(link, { redirect: 'manual' }); A.equal(r.status, 302); b.c.kill(); await b.end;
});
