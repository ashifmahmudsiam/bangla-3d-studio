/* http.js: ছোট সাহায্যকারী: JSON পড়া-লেখা, ভুলের বার্তা, স্টুডিওর ফাইল দেওয়া */
'use strict';
const fs = require('fs'), path = require('path');
const LIMIT = 1024 * 1024;
const MSG = {
  bad_input: [400, 'তথ্য ঠিক নেই', 'Invalid input'], bad_json: [400, 'JSON ঠিক নেই', 'Invalid JSON'], bad_secret: [400, 'API key টা ঠিক নেই', 'That API key does not look right'], no_provider: [400, 'এই provider নেই', 'Unknown provider'],
  login: [401, 'আগে gateway এর সাথে যুক্ত হোন', 'Connect to the gateway first'], bad_code: [401, 'কোডটা ভুল বা মেয়াদ শেষ', 'Wrong or expired code'],
  forbidden: [403, 'এই কাজের অনুমতি নেই', 'Not allowed'], bad_host: [403, 'এই ঠিকানা থেকে ঢোকা যাবে না', 'Host not allowed'], bad_origin: [403, 'এই ওয়েবসাইট থেকে ডাকা যাবে না', 'Origin not allowed'],
  not_found: [404, 'পাওয়া যায়নি', 'Not found'], bad_method: [405, 'এভাবে ডাকা যায় না', 'Method not allowed'], too_big: [413, 'লেখা বেশি বড়', 'Request too large'], bad_type: [415, 'শুধু JSON চলে', 'JSON only'],
  vault_locked: [500, 'জমানো key খোলা গেল না', 'A stored key could not be unlocked'], server: [500, 'ভেতরে ভুল হয়েছে', 'Internal error']
};
const oops = (code) => Object.assign(new Error(code), { code });
const json = (r, status, body) => { const b = body === undefined ? '' : JSON.stringify(body); r.writeHead(status, { ...(b && { 'content-type': 'application/json; charset=utf-8' }), 'content-length': Buffer.byteLength(b), 'cache-control': 'no-store' }); r.end(b); };
// অচেনা ভুলের আসল লেখা বাইরে যায় না
const fail = (r, e, log) => { const code = Object.hasOwn(MSG, e.code) ? e.code : 'server', [s, bn, en] = MSG[code]; if (s === 500) log(`${code}: ${String(e.stack || e).slice(0, 600)}`); if (r.headersSent) return r.destroy(); if (code === 'too_big') r.setHeader('connection', 'close'); json(r, s, { error: { code, message: [bn, en] } }); };

const read = (q) => new Promise((ok, no) => {
  if (!/^application\/json\s*(;|$)/i.test(q.headers['content-type'] || '')) return no(oops('bad_type')); if (+q.headers['content-length'] > LIMIT) return no(oops('too_big'));
  let n = 0, over = false; const b = []; q.on('data', (d) => { if (over) return; n += d.length; if (n > LIMIT) { over = true; b.length = 0; no(oops('too_big')); } else b.push(d); }); q.on('error', no); q.on('aborted', () => no(oops('bad_input')));
  q.on('end', () => { if (over) return; try { const j = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(b))); if (!j || typeof j !== 'object' || Array.isArray(j)) throw 0; ok(j); } catch (_) { no(oops('bad_json')); } });
});

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const OPEN = new Set(['index.html', 'css', 'js', 'fonts', 'lib', 'vendor', 'dev', 'glb']); // স্টুডিওর পাতা যা চায়; gateway/, .git, বাকি কিছু নয়
const files = (root) => { root = fs.realpathSync(root); return (q, r) => {
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch (_) { throw oops('bad_input'); } const parts = p.split('/').filter(Boolean); if (!parts.length) parts.push('index.html');
  if (/[\\\0:]/.test(p) || parts.some((x) => x.startsWith('.') || /[. ]$/.test(x)) || !OPEN.has(parts[0])) throw oops('not_found');
  let f; try { f = fs.realpathSync(path.join(root, ...parts)); } catch (_) { throw oops('not_found'); } if (!OPEN.has(path.relative(root, f).split(path.sep)[0]) || !fs.statSync(f).isFile()) throw oops('not_found');
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'content-length': fs.statSync(f).size, 'cache-control': 'no-store' }); if (q.method === 'HEAD') return r.end(); fs.createReadStream(f).on('error', () => r.destroy()).pipe(r);
}; };
module.exports = { json, fail, read, files, oops };
