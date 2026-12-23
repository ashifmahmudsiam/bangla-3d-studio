/* url-guard.js: provider এর ঠিকানা যাচাই আর request পাঠানো।
   নাম থেকে IP বের করে আগে যাচাই, তারপর ঠিক সেই IP তেই সংযোগ; মাঝখানে নাম অন্য IP তে ঘুরে গেলেও লাভ হয় না। redirect মানা হয় না, কারণ তাতে key অন্য কোথাও যেতে পারে।
   network: 'public' = শুধু ইন্টারনেটের ঠিকানা, শুধু https। 'local' = শুধু নিজের PC বা ঘরের network। */
'use strict';
const http = require('http'), https = require('https'), dns = require('dns'), net = require('net');
const oops = (code, more) => Object.assign(new Error(code), { code, ...more });
const block = (list) => { const b = new net.BlockList(); for (const [a, n, v] of list) b.addSubnet(a, n, v || 'ipv4'); return b; };
const LOCAL = block([['127.0.0.0', 8], ['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16], ['100.64.0.0', 10], ['::1', 128, 'ipv6'], ['fc00::', 7, 'ipv6']]);
const NOT4 = block([['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]);
const ALL6 = block([['2000::', 3, 'ipv6']]), NOT6 = block([['2001::', 23, 'ipv6'], ['2001:db8::', 32, 'ipv6'], ['2002::', 16, 'ipv6'], ['3fff::', 20, 'ipv6']]);
const META = block([['100.100.100.200', 32], ['fd00:ec2::254', 128, 'ipv6']]); // cloud এর ভেতরের তথ্য; 169.254 এমনিতেই দুই দিকেই বন্ধ

const ipOk = (ip, network) => { const v = net.isIP(ip); if (!v || ip.includes('%') || /^::ffff:/i.test(ip)) return false; const f = 'ipv' + v; if (META.check(ip, f)) return false; return network === 'local' ? LOCAL.check(ip, f) : v === 4 ? !NOT4.check(ip, f) : ALL6.check(ip, f) && !NOT6.check(ip, f); };
const base = (s, network) => {
  let u; try { u = new URL(s); } catch (_) { throw oops('bad_url'); } if (typeof s !== 'string' || u.username || u.password || u.search || u.hash || /[?#\\]/.test(s)) throw oops('bad_url');
  if (u.protocol !== 'https:' && !(network === 'local' && u.protocol === 'http:')) throw oops('bad_url'); const ip = u.hostname.replace(/^\[|\]$/g, ''); if (net.isIP(ip) && !ipOk(ip, network)) throw oops('bad_url'); return u;
};
// base এর ভেতরেই থাকতে হবে; '..' বা '//' দিয়ে অন্য কোথাও নয়
const join = (b, path) => { const root = b.replace(/\/+$/, ''), u = new URL(root + path); if (!path.startsWith('/') || u.href !== root.replace(/^[^/]+\/\/[^/]+/, u.origin) + path || u.origin !== new URL(b).origin) throw oops('bad_url'); return u; };

const MAX = 32 * 1024 * 1024;
// উত্তর: { status, headers, body }। ভুলে e.sent বলে দেয় request টা চলে গিয়েছিল কি না
// until(লেখা) = true হলে উত্তর চলতে থাকলেও ওখানেই শেষ (Gradio র খবর এক সংযোগে আসতে থাকে)
const send = async ({ url, network, method = 'POST', headers = {}, body, signal, timeout = 120000, max = MAX, until }) => {
  const u = new URL(url), host = u.hostname.replace(/^\[|\]$/g, ''); base(u.origin, network); let list, timer;
  const gone = () => signal && signal.aborted; if (gone()) throw oops('stopped', { sent: false });
  try { list = net.isIP(host) ? [{ address: host, family: net.isIP(host) }] : await Promise.race([dns.promises.lookup(host, { all: true }), new Promise((_, no) => { timer = setTimeout(() => no(oops('offline')), 10000); })]); } catch (_) { throw oops('offline', { sent: false }); } finally { clearTimeout(timer); }
  if (!list.length || !list.every((a) => ipOk(a.address, network))) throw oops('blocked_url', { sent: false }); if (gone()) throw oops('stopped', { sent: false });
  return new Promise((ok, no) => {
    let sent = false, over = false; const data = body === undefined ? null : Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    const done = (f, v) => { if (over) return; over = true; clearTimeout(t); if (signal) signal.removeEventListener('abort', stop); f(v); if (f === no) q.destroy(); };
    const q = (u.protocol === 'https:' ? https : http).request(u, { method, agent: false, headers: { accept: '*/*', 'user-agent': 'b3-gateway', ...(data && { 'content-type': 'application/json', 'content-length': data.length }), ...headers }, lookup: (_, o, cb) => (o.all ? cb(null, list) : cb(null, list[0].address, list[0].family)) }, (r) => {
      const c = []; let n = 0; r.on('data', (d) => { n += d.length; if (n > max) return done(no, oops('too_big_answer', { sent: true })); c.push(d); if (until && until(Buffer.concat(c).toString('utf8'))) { done(ok, { status: r.statusCode, headers: r.headers, body: Buffer.concat(c) }); q.destroy(); } }); r.on('error', () => done(no, oops('dropped', { sent: true }))); r.on('aborted', () => done(no, oops('dropped', { sent: true }))); r.on('end', () => done(ok, { status: r.statusCode, headers: r.headers, body: Buffer.concat(c) }));
    });
    const stop = () => done(no, oops('stopped', { sent })), t = setTimeout(() => done(no, oops('timeout', { sent })), timeout);
    // সংযোগ হয়ে গেলেই ধরে নিই চলে গেছে; সন্দেহ হলে আবার পাঠানোর চেয়ে না পাঠানো ভালো
    q.on('socket', (s) => s.once(u.protocol === 'https:' ? 'secureConnect' : 'connect', () => { sent = true; })); q.on('error', () => done(no, oops(sent ? 'dropped' : 'offline', { sent }))); if (signal) signal.addEventListener('abort', stop, { once: true }); q.end(data);
  });
};
module.exports = { ipOk, base, join, send };
