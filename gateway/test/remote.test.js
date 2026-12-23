// Remote আর backup এর পরীক্ষা, সব এই কম্পিউটারেই: "proxy" এখানে শুধু তার বসানো header, আর certificate নিজের বানানো
'use strict';
const { test } = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https'), { spawn, spawnSync } = require('child_process');
const D = require('../db'), Password = require('../password'), Backup = require('../backup'), { create } = require('../server'), HOST = 'studio.example.com', OWN = 'https://' + HOST, PW = 'একটা লম্বা password 12', KEY = 'sk-fake-' + 'q7Zx'.repeat(8);
const code = (c) => (e) => e.code === c, tmp = (t, first = () => {}) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'b3rm-')); t.after(async () => { await first(); fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); }); return d; };
const ready = async (dir, pw = PW) => { const g = create({ dir }); await g.password.set(pw); await g.close(); };
const boot = async (t, o = {}) => {
  let shut = () => {}; const dir = tmp(t, () => shut()); await ready(dir); const clock = { t: Date.now() }, root = path.join(dir, 'site'); for (const x of ['glb', 'js']) fs.mkdirSync(path.join(root, x), { recursive: true }); fs.writeFileSync(path.join(root, 'index.html'), 'hi'); fs.writeFileSync(path.join(root, 'glb/a.glb'), 'mine'); fs.writeFileSync(path.join(root, 'js/a.js'), '1');
  const g = create({ dir, root, now: () => clock.t, log: () => {}, remote: { url: OWN, ...o } }), port = await g.listen(0); shut = () => g.close();
  const ask = (method, p, { body, h = {}, ip = '203.0.113.9' } = {}) => new Promise((ok, no) => { const b = body === undefined ? null : JSON.stringify(body), q = (o.cert ? https : http).request({ host: '127.0.0.1', port, method, path: p, rejectUnauthorized: false, servername: HOST, headers: { host: HOST, ...(!o.cert && { 'x-forwarded-proto': 'https', 'x-forwarded-for': ip }), ...(b && { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) }), ...h } }, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => { const text = Buffer.concat(c).toString(); let j = null; try { j = JSON.parse(text); } catch (_) { } ok({ s: r.statusCode, h: r.headers, text, j, code: j && j.error && j.error.code }); }); }); q.on('error', no); q.end(b); });
  const login = (password, x = {}) => ask('POST', '/b3/v1/login', { ...x, body: { password }, h: { origin: OWN, ...x.h } }); return { g, dir, port, clock, ask, login, enter: async () => { const r = await login(PW); return { cookie: r.h['set-cookie'][0].split(';')[0], origin: OWN }; } };
};

test('HTTPS বা password ছাড়া remote চালু হয় না', async (t) => {
  let g; const d = tmp(t, () => g && g.close()); A.throws(() => create({ dir: d, remote: { url: OWN } }), code('no_password')); for (const url of ['http://studio.example.com', 'ftp://x', 'x', 'https://a:b@c.com', 'https://a.com/x']) A.throws(() => create({ dir: d, remote: { url } }), code('bad_public')); A.throws(() => create({ dir: d, remote: { url: OWN, cert: 'x' } }), code('bad_public'));
  await ready(d); g = create({ dir: d, remote: { url: OWN } }); for (const h of ['0.0.0.0', '::', '192.168.0.5']) await A.rejects(g.listen(0, h), code('public_host')); await g.close(); g = create({ dir: d }); await A.rejects(g.listen(0, '0.0.0.0'), code('public_host'));
});

test('Host, HTTP, Origin আর চুরি করা cookie', async (t) => {
  const x = await boot(t), me = await x.enter(); let r = await x.login(PW); A.equal(r.s, 200); A.match(r.h['set-cookie'][0], /^__Host-b3_gateway=[\w-]{43}; HttpOnly; SameSite=Strict; Path=\/; Secure; Max-Age=604800$/); A.match(r.h['strict-transport-security'], /max-age/); A.ok(!r.text.includes('token'));
  r = await x.ask('GET', '/b3/v1/status', { h: me }); A.equal(r.s, 200); A.deepEqual(r.j.me.scopes, ['admin', 'use']); A.equal((await x.ask('GET', '/b3/v1/status')).code, 'login');
  for (const host of ['evil.com', 'localhost:' + x.port, '127.0.0.1:' + x.port, HOST + ':81', HOST + '.evil.com']) A.equal((await x.ask('GET', '/b3/v1/status', { h: { ...me, host } })).code, 'bad_host', host);
  for (const v of ['http', 'https, http', '']) A.equal((await x.ask('GET', '/b3/v1/status', { h: { ...me, 'x-forwarded-proto': v } })).code, 'need_https');
  for (const origin of ['https://evil.com', 'http://' + HOST, 'null', 'http://localhost:' + x.port]) A.equal((await x.ask('POST', '/b3/v1/backups', { h: { ...me, origin }, body: {} })).code, 'bad_origin', origin);
  A.equal((await x.ask('POST', '/b3/v1/backups', { h: { cookie: me.cookie }, body: {} })).code, 'bad_origin'); A.equal((await x.ask('GET', '/b3/v1/status', { h: { cookie: me.cookie, 'sec-fetch-site': 'same-site' } })).code, 'bad_origin');
  A.equal((await x.ask('GET', '/b3/open/' + x.g.auth.localCode())).code, 'not_found'); const tok = me.cookie.split('=')[1]; A.equal((await x.ask('GET', '/b3/v1/status', { h: { authorization: 'Bearer ' + tok } })).code, 'login'); A.equal((await x.ask('GET', '/b3/v1/status', { h: { cookie: 'b3_gateway=' + tok } })).code, 'login');
  const c = (await x.ask('POST', '/b3/v1/pair-codes', { h: me, body: { origin: 'https://ok.example' } })).j.code, p = (await x.ask('POST', '/b3/v1/pair', { h: { origin: 'https://ok.example' }, body: { code: c } })).j.token; A.equal((await x.ask('GET', '/b3/v1/money', { h: { origin: 'https://ok.example', authorization: 'Bearer ' + p } })).code, 'forbidden'); A.equal((await x.ask('GET', '/b3/v1/status', { h: { cookie: '__Host-b3_gateway=' + p } })).code, 'login');
  x.clock.t += 8 * 864e5; A.equal((await x.ask('GET', '/b3/v1/status', { h: me })).code, 'login');
});

test('Login এর চাপ: পাঁচবার ভুলে থামে, একসাথে পাঠালেও, বানানো ঠিকানা দিয়েও', async (t) => {
  const x = await boot(t); for (const h of [{ origin: 'https://evil.com' }, { origin: '' }]) A.equal((await x.login(PW, { h })).code, 'bad_origin'); A.equal((await x.ask('GET', '/b3/v1/login')).code, 'bad_method');
  const L = await Promise.all(Array.from({ length: 12 }, (_, i) => x.login('ভুল password ' + i, { ip: `10.0.0.${i}, 203.0.113.9` }))), n = (c) => L.filter((r) => r.code === c).length; A.equal(n('bad_password') + n('slow_down') + n('busy'), 12); A.ok(n('bad_password') <= 5);
  for (let i = 0; i < 6; i++) await x.login('আবার ভুল'); A.equal((await x.login(PW)).code, 'slow_down'); A.equal((await x.login(PW, { ip: '203.0.113.10' })).s, 200); x.clock.t += 16 * 60e3; A.equal((await x.login(PW)).s, 200);
  A.equal((await x.login('x'.repeat(5000))).code, 'too_big');
  const db = D.open(path.join(tmp(t, () => db.close()), 'g.db')), p = Password(db); await p.set(PW); for (let i = 0; i < 5; i++) await A.rejects(p.check('না', `2001:db8:1:2::${i + 1}`), code('bad_password')); await A.rejects(p.check(PW, '2001:db8:1:2:ffff::9'), code('slow_down')); await p.check(PW, '2001:db8:1:3::1'); await A.rejects(p.set('ছোট'), code('weak_password')); A.ok(!JSON.stringify(D.setting(db, 'admin_password')).includes('password 12'));
});

test('নিজের মডেল শুধু ঢোকার পরে; ভেতরের network বন্ধ; password বদলালে সবাই বের', async (t) => {
  const x = await boot(t), me = await x.enter(); let r = await x.ask('GET', '/'); A.equal(r.s, 200); A.match(r.h['set-cookie'][0], /^b3_home=1; Secure/); A.equal((await x.ask('GET', '/js/a.js')).s, 200);
  for (const p of ['/glb/a.glb', '/%67lb/a.glb', '//glb/a.glb', '/js/../glb/a.glb', '/GLB/a.glb', '/glb//a.glb']) A.notEqual((await x.ask('GET', p)).s, 200, p); A.equal((await x.ask('GET', '/glb/a.glb', { h: { cookie: me.cookie } })).text, 'mine');
  let hits = 0; const s = http.createServer((q, z) => { hits++; z.end('{}'); }); await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); t.after(() => { s.closeAllConnections(); s.close(); });
  const manifest = { schema: 1, id: 'in', name: 'In', protocol: 'openai-chat', network: 'local', baseUrl: `http://127.0.0.1:${s.address().port}/v1`, auth: { type: 'none' }, models: [{ id: 'm', cost: 'free', languages: ['*'], json: 'schema', limits: {}, verifiedAt: '2026-12-24' }], publish: 'unknown', termsUrl: 'https://example.com/t' }; A.equal((await x.ask('POST', '/b3/v1/providers', { h: me, body: { manifest } })).s, 200); r = await x.ask('POST', '/b3/v1/providers/in/test', { h: me, body: { version: 1 } }); A.equal(r.code, 'no_route'); A.equal(r.j.error.reasons[0].why, 'blocked_url'); A.equal(hits, 0);
  await x.g.password.set('নতুন লম্বা password'); A.equal((await x.ask('GET', '/b3/v1/status', { h: me })).code, 'login'); A.equal((await x.login(PW)).code, 'bad_password');
});

test('নিজের HTTPS: বাইরের ঠিকানায় শোনে, proxy র বানানো header মানে না', async (t) => {
  const d = tmp(t), k = path.join(d, 'k.pem'), c = path.join(d, 'c.pem'), r = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '2', '-subj', '/CN=' + HOST], { env: { ...process.env, MSYS_NO_PATHCONV: '1' } }); if (r.status !== 0) return t.skip('openssl নেই');
  const x = await boot(t, { cert: fs.readFileSync(c), key: fs.readFileSync(k) }), me = await x.enter(); A.equal((await x.ask('GET', '/b3/v1/status', { h: me })).s, 200); for (let i = 0; i < 5; i++) await x.login('ভুল', { h: { 'x-forwarded-for': '198.51.100.' + i } }); A.equal((await x.login(PW, { h: { 'x-forwarded-for': '198.51.100.99' } })).code, 'slow_down');
  await A.rejects(new Promise((ok, no) => http.get({ host: '127.0.0.1', port: x.port, headers: { host: HOST } }, ok).on('error', no)));
  const g = create({ dir: path.dirname(k) + '/x', remote: undefined }); await g.password.set(PW); await g.close(); const y = create({ dir: path.dirname(k) + '/x', remote: { url: OWN, cert: fs.readFileSync(c), key: fs.readFileSync(k) } }); A.ok(await y.listen(0, '0.0.0.0')); await y.close();
});

test('Backup: রাখা, দশটার বেশি নয়, ফেরানো, ভুল ফাইল বা ভুল চাবিতে কিছু বদলায় না', async (t) => {
  let g; const d = tmp(t, () => g && g.close().catch(() => {})); g = create({ dir: d }); const c = g.vault.add({ provider: 'gemini', secret: KEY }, 'me'), tok = g.auth.openLocal(g.auth.localCode()).token; g.approvals.set({ mode: 'paid', cap: 5e6 }, 'me'); const b = Backup.make(g.db, d), f = path.join(d, 'backups', b.name); A.ok(!fs.readFileSync(f, 'latin1').includes(KEY)); A.equal(Backup.daily(g.db, d), null);
  fs.writeFileSync(path.join(d, 'backups', 'amar.db'), 'x'); fs.copyFileSync(f, path.join(d, 'keep.db')); for (let i = 0; i < 12; i++) { Backup.make(g.db, d); await new Promise((r) => setTimeout(r, 3)); } A.equal(Backup.list(d).length, 10); A.ok(fs.existsSync(path.join(d, 'backups', 'amar.db')));
  const keep = path.join(d, 'keep.db'); A.throws(() => Backup.restore(d, keep), code('db_busy')); g.vault.drop(c.id, 'me'); await g.close(); g = null; const now = () => fs.readFileSync(path.join(d, 'gateway.db')), was = now(), same = () => A.ok(now().equals(was));
  A.throws(() => Backup.restore(d, path.join(d, 'nai.db')), code('no_backup')); A.throws(() => Backup.restore(d, path.join(d, 'backups', 'amar.db')), code('bad_backup')); A.throws(() => Backup.restore(d, keep, 'ab'.repeat(32)), code('master_wrong')); same(); A.ok(!fs.readdirSync(d).some((x) => x.startsWith('restore-')));
  const r = Backup.restore(d, keep); A.ok(fs.existsSync(r.kept)); g = create({ dir: d }); A.equal(g.vault.reveal(c.id), KEY); A.equal(g.auth.who(tok, null), null); A.equal(g.approvals.state().mode, 'free');
});

test('start.js: password দেওয়া, remote চালু, না দিলে থামে, backup ফেরানো', async (t) => {
  const d = tmp(t), dir = path.join(d, 'x'), run = (args, env = {}, input) => { const c = spawn(process.execPath, [path.join(__dirname, '../start.js'), '--no-open', ...args], { env: { ...process.env, B3_DATA: dir, B3_MASTER_KEY: '', B3_PORT: '5391', ...env } }); let s = ''; c.stdout.on('data', (b) => (s += b)); c.stderr.on('data', (b) => (s += b)); c.stdin.end(input || ''); return { c, out: () => s, end: new Promise((r) => c.on('exit', r)) }; }, far = { B3_PUBLIC_URL: OWN };
  let r = run([], far); A.equal(await r.end, 1); A.match(r.out(), /--set-password/); r = run(['--set-password'], {}, 'short\n'); A.equal(await r.end, 1); A.match(r.out(), /১২ অক্ষর/); r = run(['--set-password'], {}, PW + '\n'); A.equal(await r.end, 0, r.out()); A.ok(!r.out().includes(PW));
  r = run([], { ...far, B3_HOST: '0.0.0.0' }); A.equal(await r.end, 1); A.match(r.out(), /HTTPS ছাড়া/); r = run([], far); for (let i = 0; i < 80 && !/remote/.test(r.out()); i++) await new Promise((k) => setTimeout(k, 100)); A.match(r.out(), /\(remote\)/); A.ok(!/b3\/open/.test(r.out())); r.c.kill(); await r.end;
  const [b] = Backup.list(dir); A.ok(b); r = run(['--restore', path.join(dir, 'backups', b.name)]); A.equal(await r.end, 0, r.out()); A.match(r.out(), /ফেরানো হয়েছে/);
});
