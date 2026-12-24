// ছোট লোকাল সার্ভার: node serve.js দিয়ে চালান, তারপর http://localhost:5173 খুলুন
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  let f;
  try { f = path.normalize(path.join(__dirname, decodeURIComponent(q.url.split('?')[0]))); } catch { r.writeHead(400); return r.end(); }
  if (f !== __dirname && !f.startsWith(__dirname + path.sep)) { r.writeHead(403); return r.end(); }
  if (f.endsWith(path.sep) || f === __dirname) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d);
  });
}).listen(5173, '127.0.0.1', () => console.log('http://localhost:5173'));
