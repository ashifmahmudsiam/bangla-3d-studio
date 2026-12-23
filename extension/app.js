/* app.js: তালিকা, বাছাই আর নামানোর সারি।
   Sketchfab: সরকারি Data API v3, মালিকের নিজের token; শুধু isDownloadable আর CC0 বা CC BY মডেল। টাকার বা বন্ধ রাখা মডেল তালিকাতেই আসে না।
   অন্য পাতা: পাতাটা নিজে যেসব ফাইলের লিংক দেয় শুধু সেগুলো। নির্মাতাদের নাম 3D-models/credits.txt এ। */
'use strict';
const API = 'https://api.sketchfab.com/v3/', $ = (id) => document.getElementById(id), num = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]), DIR = '3D-models/';
const LIC = { cc0: 'CC0', by: 'CC BY 4.0' }, LAB = { 'CC0 Public Domain': 'cc0', 'CC Attribution': 'by' };
let token = '', items = [], next = null, tab = '', stop = false, busy = false, seq = 0;
const el = (t, a = {}, ...k) => { const e = Object.assign(document.createElement(t), a); e.append(...k.filter((x) => x != null)); return e; }, note = (t) => ($('note').textContent = t);
const safe = (s) => (String(s).normalize('NFC').replace(/[\\/:*?"<>|~\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 80)) || 'model';
const api = async (u, auth) => { if (!u.startsWith(API)) throw new Error('bad url'); const r = await fetch(u, { headers: auth ? { Authorization: 'Token ' + token } : {}, credentials: 'omit' }); if (!r.ok) throw Object.assign(new Error('http ' + r.status), { status: r.status, after: +r.headers.get('retry-after') || 0 }); return r.json(); };
const model = (m) => { const lic = (m.license && (m.license.slug || LAB[m.license.label])) || '', im = [...((m.thumbnails && m.thumbnails.images) || [])].sort((a, b) => a.width - b.width), p = im.find((i) => i.width >= 200) || im[im.length - 1]; return m.isDownloadable && LIC[lic] && !m.isAgeRestricted ? { uid: m.uid, name: m.name, by: m.user.displayName || m.user.username, lic, page: 'https://sketchfab.com/3d-models/' + m.uid, pic: p && p.url.startsWith('https://media.sketchfab.com/') ? p.url : '' } : null; };

/* ---------- তালিকা ---------- */
const sel = () => items.filter((i) => i.box.checked && !i.done);
const counts = () => { const n = sel().length; $('count').textContent = num(items.length) + 'টা মডেল, বাছা ' + num(n) + 'টা'; $('go').disabled = busy || !n; $('bar').hidden = !items.length; const free = items.filter((i) => !i.done); $('all').checked = free.length > 0 && n === free.length; };
const add = (L) => { for (const m of L) { if (items.some((i) => (i.uid || i.url) === (m.uid || m.url))) continue; m.box = el('input', { type: 'checkbox', onchange: counts }); m.st = el('small', { className: 'st' }); m.card = el('label', { className: 'card' }, m.box, m.pic ? el('img', { src: m.pic, alt: '', loading: 'lazy' }) : el('span', { className: 'ph', textContent: m.ext ? '.' + m.ext : '📦' }), el('div', {}, m.name, el('small', { textContent: m.uid ? m.by + ' · ' + LIC[m.lic] : new URL(m.url).hostname }), m.st)); items.push(m); $('list').append(m.card); } counts(); };
const clear = () => { seq++; items = []; next = null; $('list').replaceChildren(); $('more').hidden = true; counts(); };
const show = (t) => { if (busy) return; tab = t; for (const k of ['page', 'find', 'key']) { $('t-' + k).classList.toggle('on', k === t); if ($('s-' + k)) $('s-' + k).hidden = k !== t; } clear(); note(''); if (t === 'page') page(); if (t === 'find') $('q').focus(); };

async function page() {
  const me = seq, { page: P } = await chrome.storage.session.get('page'); if (me !== seq) return;
  if (!P) return note('ওই পাতাটা দেখা গেল না। একটা ওয়েবসাইটের পাতা খুলে তারপর আইকনে চাপুন, অথবা উপরে "Sketchfab এ খুঁজুন" চাপুন।');
  add(P.files); let hid = 0, bad = 0; const q = [...P.uids];
  const work = async () => { while (q.length && me === seq) { const u = q.shift(); try { const m = model(await api(API + 'models/' + u)); if (me !== seq) return; if (m) add([m]); else hid++; } catch (e) { bad++; if (e.status === 429) q.length = 0; } note('দেখা হচ্ছে, বাকি ' + num(q.length) + 'টা...'); } };
  await Promise.all([1, 2, 3, 4].map(work)); if (me !== seq) return;
  note((items.length ? '"' + P.title.slice(0, 80) + '" পাতায় পাওয়া গেছে।' : 'এই পাতায় নামানোর মতো মডেল পাওয়া গেল না।') + (hid ? ' ' + num(hid) + 'টা বাদ: নির্মাতা ডাউনলোড বন্ধ রেখেছেন, বা লাইসেন্স CC0/CC BY নয়।' : '') + (bad ? ' কয়েকটার খবর আনা গেল না, একটু পরে আবার চেষ্টা করুন।' : '') + (P.files.length ? ' সরাসরি ফাইলের লাইসেন্স ওই ওয়েবসাইটে দেখে নিন।' : ''));
}
async function find(more) {
  if (busy) return; if (!more) clear(); const me = seq, base = () => { const s = new URLSearchParams({ type: 'models', downloadable: 'true', count: '24' }), q = $('q').value.trim(); if (q) s.set('q', q); else s.set('sort_by', '-likeCount'); if ($('rig').checked) s.set('rigged', 'true'); return s; };
  const src = more ? next : Object.fromEntries(($('cc0').checked ? ['cc0'] : ['by', 'cc0']).map((l) => { const s = base(); s.set('license', l); return [l, API + 'search?' + s]; })); note('খোঁজা হচ্ছে...'); $('more').disabled = true;
  try { const R = await Promise.all(Object.entries(src).map(async ([l, u]) => { const j = await api(u); return [l, j.results.map(model).filter(Boolean), j.next]; })); if (me !== seq) return; for (const [, L] of R) add(L); next = Object.fromEntries(R.filter((r) => r[2]).map((r) => [r[0], r[2]])); $('more').hidden = !Object.keys(next).length; note(items.length ? '' : 'কিছু পাওয়া গেল না, অন্য ইংরেজি শব্দ দিয়ে দেখুন।'); }
  catch (e) { if (me === seq) note(e.status === 429 ? 'Sketchfab এর সীমা শেষ, কিছুক্ষণ পরে চেষ্টা করুন।' : 'খোঁজা গেল না, ইন্টারনেট দেখুন।'); } $('more').disabled = false;
}

/* ---------- নামানো ---------- */
const wait = (id) => new Promise((ok, no) => { const f = (d) => { if (d.id !== id || !d.state) return; if (d.state.current === 'complete') { chrome.downloads.onChanged.removeListener(f); ok(); } else if (d.state.current === 'interrupted') { chrome.downloads.onChanged.removeListener(f); no(new Error((d.error && d.error.current) || 'interrupted')); } }; chrome.downloads.onChanged.addListener(f); chrome.downloads.search({ id }).then(([x]) => { if (x && x.state !== 'in_progress') f({ id, state: { current: x.state }, error: { current: x.error } }); }); });
const save = async (url, name, over) => wait(await chrome.downloads.download({ url, filename: DIR + name, conflictAction: over ? 'overwrite' : 'uniquify', saveAs: false }));
const credit = async (m) => { const { credits = {} } = await chrome.storage.local.get('credits'); credits[m.uid] = '"' + m.name + '" by ' + m.by + ', ' + LIC[m.lic] + ', Sketchfab: ' + m.page; await chrome.storage.local.set({ credits }); };
async function one(m) {
  const say = (t, c = '') => { m.st.textContent = t; m.card.className = 'card ' + c; }; say('নামছে...');
  try {
    if (m.uid) { const j = await api(API + 'models/' + m.uid + '/download', true), f = j.glb || j.gltf; if (!f || !/^https:/.test(f.url)) throw new Error('no file'); await save(f.url, safe(m.name + ' - ' + m.by) + (j.glb ? '.glb' : '.zip')); await credit(m); }
    else await save(m.url, safe(m.name.replace(/\.[^.]+$/, '')) + '.' + m.ext);
    m.done = true; m.box.checked = false; m.box.disabled = true; say('✓ নেমেছে', 'ok'); return true;
  } catch (e) { say(e.status === 401 || e.status === 403 ? '✗ token ঠিক নেই' : e.status === 429 ? '✗ Sketchfab এর সীমা শেষ' : '✗ নামল না', 'bad'); if (e.status === 401 || e.status === 403 || e.status === 429) { stop = true; throw e; } return false; }
}
async function go() {
  const L = sel(); if (!L.length || busy) return; if (L.some((m) => m.uid) && !token) { show('key'); return note('আগে Sketchfab token বসান, তারপর আবার মডেল বাছুন।'); }
  busy = true; stop = false; $('stop').hidden = false; counts(); let ok = 0, bad = 0, why = null; const q = [...L], all = L.length, say = () => note('নামছে: ' + num(ok + bad) + ' / ' + num(all));
  say(); for (const m of q.splice(0)) { if (stop) break; try { (await one(m)) ? ok++ : bad++; } catch (e) { bad++; why = e; } say(); } // একটার পর একটা, যেন ওয়েবসাইটে চাপ না পড়ে
  const { credits = {} } = await chrome.storage.local.get('credits'), C = Object.values(credits); if (ok && C.length && L.some((m) => m.uid && m.done)) try { await save('data:text/plain;charset=utf-8,' + encodeURIComponent('\ufeffভিডিওর বর্ণনায় এই নামগুলো দিন (CC BY মডেলে বাধ্যতামূলক):\r\n\r\n' + C.join('\r\n')), 'credits.txt', true); } catch (_) { /* মডেল নেমেছে, শুধু নামের ফাইল হয়নি */ }
  busy = false; $('stop').hidden = true; counts(); note(num(ok) + 'টা নেমেছে' + (bad ? ', ' + num(bad) + 'টা নামেনি' : '') + '।' + (ok ? ' ফাইল আছে Downloads এর 3D-models ফোল্ডারে।' : '') + (why ? (why.status === 429 ? ' Sketchfab এর আজকের সীমা শেষ, পরে বাকিগুলো নামান।' : ' Token ঠিক নেই, 🔑 Token এ গিয়ে আবার বসান।') : ''));
}

$('t-page').onclick = () => show('page'); $('t-find').onclick = () => show('find'); $('t-key').onclick = () => show('key');
$('find').onsubmit = (e) => { e.preventDefault(); find(false); }; $('more').onclick = () => find(true); $('go').onclick = go; $('stop').onclick = () => { stop = true; note('এখনকারটা শেষ হলেই থামবে...'); };
$('all').onchange = (e) => { for (const i of items) if (!i.done) i.box.checked = e.target.checked; counts(); };
$('token').onchange = async (e) => { token = e.target.value.trim(); await chrome.storage.local.set({ token }); };
$('check').onclick = async () => { if (!token) return note('আগে token বসান।'); try { await api(API + 'me', true); note('✓ Token ঠিক আছে।'); } catch (e) { note(e.status === 401 || e.status === 403 ? '✗ Token ঠিক নেই, আবার কপি করে বসান।' : 'Sketchfab এ পৌঁছানো গেল না, ইন্টারনেট দেখুন।'); } };
window.onbeforeunload = (e) => { if (busy) e.preventDefault(); };
(async () => { ({ token = '' } = await chrome.storage.local.get('token')); $('token').value = token; const { page: P } = await chrome.storage.session.get('page'); show(P && (P.uids.length || P.files.length) ? 'page' : 'find'); })();
