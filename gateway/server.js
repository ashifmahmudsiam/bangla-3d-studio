/* server.js: B3 Gateway। স্টুডিওর পাতা আর /b3/v1/ একই ঠিকানা থেকে দেয়, তাই আলাদা অনুমতি (CORS) লাগে না।
   এখানে শুধু কে কোন ঠিকানা ডাকতে পারে; কাজ চালানো jobs.js এ। নকশা: AI_GATEWAY_PLAN.md */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), D = require('./db'), Vault = require('./vault'), Auth = require('./auth'), Providers = require('./providers'), Router = require('./router'), Jobs = require('./jobs'), Approvals = require('./approvals'), { BIG, say, json, fail, read, files, oops } = require('./http');
const LOCAL = ['localhost', '127.0.0.1', '[::1]'], COOKIE = 'b3_gateway', VERSION = 1;

const create = ({ dir, root = path.join(__dirname, '..'), masterKey, log = (m) => console.error('[gateway] ' + m), now = Date.now, waits, providersDir } = {}) => {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = D.open(path.join(dir, 'gateway.db')); let vault; try { vault = Vault.open(dir, db, masterKey); } catch (e) { db.close(); throw e; } if (process.platform !== 'win32') fs.chmodSync(path.join(dir, 'gateway.db'), 0o600);
  const providers = Providers(db, { log, dir: providersDir }), router = Router(db, { providers, vault, now }), approvals = Approvals(db, now), jobs = Jobs(db, { dir, router, providers, vault, approvals, now, log, waits });
  const routes = () => router.list().map((r) => ({ ...r, steps: r.steps.map((s) => ({ ...s, message: say(s.state) })) }));
  const job = (v) => ({ job: v.errorCode ? { ...v, message: say(v.errorCode) } : v });
  const auth = Auth(db, now), page = files(root), started = Date.now(), admin = (f) => ({ need: 'admin', f }), use = (f) => ({ need: 'use', f });

  const API = {
    'GET /status': use((q, me) => ({ ok: true, version: VERSION, schema: D.version(db), mode: D.setting(db, 'mode'), upSeconds: Math.round((Date.now() - started) / 1000), me: { name: me.name, scopes: me.scopes, expiresAt: me.expiresAt }, ...(me.scopes.includes('admin') && { credentials: vault.list().length, clients: auth.list().length }) })),
    'GET /credentials': admin(() => ({ credentials: vault.list() })),
    'POST /credentials': admin((q, me, b) => ({ credential: vault.add(b, me.id) })),
    'PATCH /credentials/:id': admin((q, me, b, i) => { const c = vault.edit(i, b, me.id); if (b.enabled === true) router.wake(i); return { credential: c }; }),
    // provider: জমা -> পরীক্ষা -> চালু
    'GET /providers': admin(() => ({ providers: providers.list() })),
    'POST /providers': admin((q, me, b) => ({ provider: providers.add(b.manifest, me.id) })),
    'PATCH /providers/:id': admin((q, me, b, i) => { providers.enable(i, b.enabled, me.id); return { provider: providers.get(i) }; }),
    'POST /providers/:id/test': admin((q, me, b, i) => job(jobs.test(me.id, i, b))),
    'POST /providers/:id/activate': admin((q, me, b, i) => { providers.activate(i, b.version, me.id); return { provider: providers.get(i) }; }),
    'GET /routes': use(() => ({ routes: routes() })),
    // টাকা: কোন টাকার model আছে তা সবাই দেখে; চালু করা, সীমা আর অনুমতি শুধু admin
    'GET /paid': use(() => ({ mode: approvals.mode(), paid: router.paid().map((x) => ({ ...x, message: say(x.state) })) })),
    'GET /money': admin(() => ({ money: approvals.state(), waiting: jobs.waiting().map((v) => job(v).job) })),
    'PATCH /money': admin((q, me, b) => { approvals.set({ mode: b.mode, cap: b.cap }, me.id); return { money: approvals.state() }; }),
    'DELETE /approvals/:id': admin((q, me, b, i) => { approvals.drop(i, me.id); return { ok: true }; }),
    'POST /jobs/:id/approve': admin((q, me, b, i) => job(jobs.approve(i, b, me.id))),
    'POST /jobs/:id/deny': admin((q, me, b, i) => job(jobs.deny(i))),
    'GET /usage': admin(() => ({ usage: jobs.usage() })),
    'POST /routes/:id': admin((q, me, b, i) => { router.set(i, b, me.id); return { routes: routes() }; }),
    // স্টুডিওর কাজ; প্রত্যেকে শুধু নিজেরটা দেখে
    'POST /jobs': use((q, me, b) => job(jobs.start(me.id, b))),
    'GET /jobs': use((q, me) => ({ jobs: jobs.list(me.scopes.includes('admin') ? null : me.id).map((v) => job(v).job) })),
    'GET /jobs/:id': use(async (q, me, b, i) => job(await jobs.get(i, me.id, +new URL(q.url, 'http://x').searchParams.get('wait') || 0))),
    'GET /jobs/:id/audio': use((q, me, b, i) => ({ bytes: jobs.audio(i, me.id) })),
    'GET /jobs/:id/file': use((q, me, b, i) => ({ bytes: jobs.audio(i, me.id) })),
    'DELETE /jobs/:id': use(async (q, me, b, i) => job(await jobs.cancel(i, me.id))),
    'DELETE /credentials/:id': admin((q, me, b, i) => { vault.drop(i, me.id); return { ok: true }; }),
    'GET /clients': admin((q, me) => ({ clients: auth.list().map((c) => ({ ...c, me: c.id === me.id })) })),
    'DELETE /clients/:id': admin((q, me, b, i) => { auth.revoke(i, me.id); return { ok: true }; }),
    'POST /pair-codes': admin((q, me, b) => auth.pairCode(b.origin, me.id)),
    'POST /logout': use((q, me) => { auth.revoke(me.id, me.id); return { ok: true }; })
  };
  const find = (m, p) => { const x = p.split('/').filter(Boolean), k = x.length === 2 ? `/${x[0]}/:id` : x.length === 3 ? `/${x[0]}/:id/${x[2]}` : '/' + x.join('/'), hit = API[`${m} ${k}`]; if (hit) return [hit, x[1]]; throw oops(Object.keys(API).some((a) => a.split(' ')[1] === k) ? 'bad_method' : 'not_found'); };
  const cookie = (q) => { const c = (q.headers.cookie || '').split(';').map((x) => x.trim()).filter((x) => x.startsWith(COOKIE + '=')); return c.length === 1 ? c[0].slice(COOKIE.length + 1) : null; };

  const serve = async (q, r) => {
    r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'no-referrer'); r.setHeader('x-frame-options', 'SAMEORIGIN'); r.setHeader('content-security-policy', "frame-ancestors 'self'");
    // অন্য নামের website নিজের নাম 127.0.0.1 এ ঘুরিয়ে ঢুকতে পারে (DNS rebinding); তাই নাম আর port হুবহু মেলা চাই
    const host = String(q.headers.host || '').toLowerCase(), port = q.socket.localPort; if ((q.headersDistinct.host || []).length !== 1 || !LOCAL.some((h) => host === `${h}:${port}` || (port === 80 && host === h))) throw oops('bad_host');
    const url = q.url.split('?')[0]; if (!url.startsWith('/b3/')) { if (!['GET', 'HEAD'].includes(q.method)) throw oops('bad_method'); return page(q, r); }
    const own = 'http://' + host, from = q.headers.origin, away = from && from !== own ? from : null, site = q.headers['sec-fetch-site'];

    if (url.startsWith('/b3/open/')) { // start.js এর একবারের ঠিকানা
      if (q.method !== 'GET') throw oops('bad_method'); if (site && site !== 'none') throw oops('bad_origin');
      const s = auth.openLocal(url.slice(9)); r.writeHead(302, { location: '/', 'cache-control': 'no-store', 'set-cookie': `${COOKIE}=${s.token}; HttpOnly; SameSite=Strict; Path=/b3; Max-Age=${s.maxAge}` }); return r.end();
    }
    if (!url.startsWith('/b3/v1/')) throw oops('not_found'); const p = url.slice(6);
    if (away) { r.setHeader('vary', 'Origin'); if (!auth.allowed(away)) throw oops('bad_origin'); r.setHeader('access-control-allow-origin', away); }
    if (q.method === 'OPTIONS') { if (!away) throw oops('bad_method'); r.writeHead(204, { 'access-control-allow-methods': 'GET, POST, PATCH, DELETE', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '600' }); return r.end(); }
    if (p === '/health') { if (q.method !== 'GET') throw oops('bad_method'); return json(r, 200, { ok: true, app: 'b3-gateway', version: VERSION }); }
    if (p === '/pair') { if (q.method !== 'POST') throw oops('bad_method'); if (!away) throw oops('bad_origin'); const b = await read(q), s = auth.pair(b.code, away, b.name); return json(r, 200, { token: s.token, expiresIn: s.maxAge }); }

    // একই পাতা = cookie; অন্য ঠিকানা = token। অন্য port এর পাতাও cookie পাঠাতে পারে, তাই cookie শুধু হুবহু একই ঠিকানায়
    let me = null; const bearer = /^Bearer (\S+)$/i.exec(q.headers.authorization || '');
    if (away) me = bearer && auth.who(bearer[1], away); else { if (site && site !== 'same-origin') throw oops('bad_origin'); if (q.method !== 'GET' && !from) throw oops('bad_origin'); me = auth.who(cookie(q), null); }
    if (!me) throw oops('login'); const [api, i] = find(q.method, p); if (!me.scopes.includes(api.need)) throw oops('forbidden');
    const a = await api.f(q, me, ['POST', 'PATCH'].includes(q.method) && p !== '/logout' ? await read(q, q.method === 'POST' && p === '/jobs' ? BIG : undefined) : null, i); if (!a.bytes) return json(r, 200, a);
    r.writeHead(200, { 'content-type': a.bytes.type, 'content-length': a.bytes.data.length, 'cache-control': 'no-store', 'content-disposition': 'attachment' }); r.end(a.bytes.data);
  };
  const server = http.createServer({ maxHeaderSize: 16384, requestTimeout: 30000, headersTimeout: 10000 }, (q, r) => serve(q, r).catch((e) => fail(r, e, log)));
  return {
    db, vault, auth, providers, router, approvals, jobs, server,
    // এখনো login পর্দা আর HTTPS নেই, তাই শুধু এই কম্পিউটার থেকেই শোনে
    listen: (port = 5173, host = '127.0.0.1') => new Promise((ok, no) => { if (!['127.0.0.1', '::1'].includes(host)) return no(oops('public_host')); server.once('error', no); server.listen(port, host, () => { server.removeListener('error', no); ok(server.address().port); }); }),
    close: async () => { const shut = new Promise((ok) => server.close(ok)); server.closeAllConnections(); await jobs.close(); await shut; db.close(); }
  };
};
module.exports = { create };
