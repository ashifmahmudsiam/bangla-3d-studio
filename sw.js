/* sw.js: ইন্টারনেট না থাকলেও স্টুডিওর পাতা খোলার জন্য। আগে সবসময় নতুনটা আনার চেষ্টা (তাই পুরোনো ফাইলে আটকে থাকে না), না পারলে জমানোটা।
   শুধু স্টুডিওর নিজের পাতা, কোড, অক্ষর। আপনার প্রজেক্ট, ছবি, কণ্ঠ এখানে যায় না (ওগুলো IndexedDB তে); Gateway (/b3/), AI বা অন্য সাইট ছোঁয় না।
   মানে offline এ লেখা, সাজানো, আর ভিডিও বানানো চলে; AI চলে না। */
'use strict';
const BOX = 'b3-app-1', HOME = new URL('./', self.location).href, PAGES = ['index.html', 'real.html'], KEEP = /\.(html|js|css|woff2|webmanifest|png)$/;
const ours = (u) => u.href.startsWith(HOME) && !u.pathname.includes('/b3/') && !/\/(gateway|dev|glb)\//.test(u.pathname) && (u.href.split(/[?#]/)[0] === HOME || KEEP.test(u.pathname) || /\/human\/[^/]+$/.test(u.pathname));
const key = (u) => { const q = u.href.split(/[?#]/)[0]; return q === HOME ? HOME + 'index.html' : q; };
const links = (t, base, re) => [...t.matchAll(re)].map((m) => new URL(m[1], base)).filter((u) => u.protocol.startsWith('http') && ours(u));
// দুই পাতায় যা যা লেখা আছে সব জমানো; একটা না পেলেও বাকিগুলো থাকে
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil((async () => {
  const c = await caches.open(BOX), all = new Map(), get = async (href) => { const r = await fetch(href, { cache: 'no-cache' }); if (r.ok) await c.put(href, r.clone()); return r.ok ? r.text() : ''; };
  for (const p of PAGES) for (const u of links(await get(HOME + p), HOME, /(?:src|href)="([^"]+)"/g)) all.set(key(u), u); all.set(HOME + 'js/soundwork.js', 1); // Worker এর ফাইল, পাতার তালিকায় থাকে না
  const L = [...all.keys()].filter((h) => !h.endsWith('.html')); for (let i = 0; i < L.length; i += 6) await Promise.all(L.slice(i, i + 6).map(async (h) => { try { const t = await get(h); if (h.endsWith('.css')) for (const u of links(t, h, /url\(([^)"']+)\)/g)) await get(u.href); } catch (_) { } }));
})().catch(() => { })); });
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('b3-app-') && k !== BOX) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || q.headers.has('range') || !ours(u)) return;
  e.respondWith((async () => { try { const r = await fetch(q); if (r.ok && r.type === 'basic' && q.cache !== 'force-cache') { const copy = r.clone(); e.waitUntil(caches.open(BOX).then((c) => c.put(key(u), copy)).catch(() => { })); } return r; } catch (err) { const r = await caches.match(key(u)); if (r) return r; throw err; } })());
});
