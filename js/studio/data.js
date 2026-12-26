/* studio/data.js: Character Studio র তথ্যের দিক, পর্দার কোনো কাজ নেই। নিজের চরিত্রের লাইব্রেরি, নিজের বানানো ভাব, ফাইলে নামানো আর তোলা, এক চাপে পোশাক।
   চরিত্র = { id, name, p }। পরিচয় থাকে p.who = { role, bio, line } এ, তাই নকল, প্রজেক্ট, ফাইল সবখানে সাথে যায়। */
(function (B3) {
  'use strict';
  const D = B3.studio = {}, uid = B3.uid, HEX = /^#[0-9a-f]{6}$/i, str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
  D.MAXFILE = 200e6; const ID = /^[\w-]{3,40}$/;
  D.WHO = [['role', 60], ['desc', 600], ['bio', 400], ['talk', 120], ['line', 120]]; // কে সে, বর্ণনা, স্বভাব, কথা বলার ধরন, মুখের বুলি

  /* ---------- নড়াচড়ার ফাইল (.b3anim.json): কাজের সারি, মুখের ভাব, স্বাভাবিক মুখ, দাঁড়ানোর ভঙ্গি, কণ্ঠের ধরন ---------- */
  D.packAnim = (x) => new Blob([JSON.stringify({ app: 'bangla-3d-studio', kind: 'anim', v: 1, ...x }, null, 1)], { type: 'application/json' });
  // অচেনা কাজ বা ভাব বাদ, সংখ্যা সীমার ভেতরে; bad = কয়টা বাদ গেল
  D.readAnim = (text) => {
    let j; try { j = JSON.parse(text); } catch (_) { return null; } if (!j || j.app !== 'bangla-3d-studio' || j.kind !== 'anim') return null; const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), n = (v, d, lo, hi) => (Number.isFinite(+v) && v !== null ? B3.clamp(+v, lo, hi) : d), L = Array.isArray(j.seq) ? j.seq.slice(0, 12) : [], seq = L.filter((c) => c && own(B3.ACTIONS, c.a)).map((c) => ({ a: c.a, dur: n(c.dur, 3, 0.5, 12), speed: n(c.speed, 1, 0.3, 3) })), out = { seq, bad: L.length - seq.length, fade: n(j.fade, 0.3, 0.05, 1.5), loop: j.loop !== false };
    if (j.face && typeof j.face === 'object') out.face = B3.cleanFace(j.face); if (own(B3.FACES, j.mood)) out.mood = j.mood; if (own(B3.ACTIONS, j.idle)) out.idle = j.idle; if (j.vo) { const s = B3.cleanStyle(j.vo); if (Object.keys(s).length) out.vo = s; } if (typeof j.line === 'string') out.line = str(j.line, 600); return out;
  };

  /* ---------- যাচাই ---------- */
  // বাইরের ফাইল থেকে আসা চরিত্র: অজানা মান বাদ, সংখ্যা সীমার ভেতরে। যা বাদ গেল তার তালিকা bad এ
  const FIELDS = () => [...B3.CHAR_FIELDS, ...B3.SHAPE_FIELDS].filter((f) => f.k);
  D.cleanChar = (raw, bad = []) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null; const F = new Map(FIELDS().map((f) => [f.k, f])), p = {};
    for (const [k, v] of Object.entries(raw)) {
      const f = F.get(k); if (k === '__proto__' || k === 'constructor' || v === undefined || v === null) continue;
      if (k === 'who') { const w = {}; for (const [q, n] of D.WHO) if (typeof v[q] === 'string' && str(v[q], n)) w[q] = str(v[q], n); if (Object.keys(w).length) p.who = w; continue; }
      if (k === 'vo') { const s = B3.cleanStyle(v); if (Object.keys(s).length) p.vo = s; continue; }
      if (k === 'cid') { if (typeof v === 'string' && ID.test(v)) p.cid = v; continue; }
      if (k === 'src') { if (typeof v === 'string') p.src = v.slice(0, 80); continue; }
      if (k === 'credit') { if (typeof v === 'string') p.credit = str(v, 300); else if (typeof v === 'object') { p.credit = {}; for (const [q, w] of Object.entries(v).slice(0, 12)) if (typeof w === 'string') p.credit[str(q, 30)] = str(w, 300); } continue; }
      if (!f) { if (/^[a-zA-Z][\w]{0,24}$/.test(k) && (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length < 60))) p[k] = v; else bad.push(k); continue; }
      if (f.t === 'select') { if (f.o.some((o) => o.v === v)) p[k] = v; else bad.push(k); } else if (f.t === 'num') { if (Number.isFinite(+v)) p[k] = B3.clamp(+v, f.min, f.max); else bad.push(k); } else if (f.t === 'color') { if (HEX.test(v)) p[k] = v; else bad.push(k); } else p[k] = !!v;
    }
    for (const f of B3.SHAPE_FIELDS) if (f.t === 'num' && p[f.k] === 0) delete p[f.k]; // ০ মানে নেই
    if (p.src && !['model', 'image'].includes(p.up)) p.up = 'model'; return { ...B3.CHAR_DEF, ...p };
  };
  D.cleanName = (n) => str(n, 60) || B3.T(['আমার চরিত্র', 'My character']);
  D.freeName = (n, not) => { const has = (x) => B3.myChars.some((c) => c.name === x && c.id !== not); n = D.cleanName(n); if (!has(n)) return n; const base = n.replace(/ \([\d০-৯]+\)$/, ''); let i = 2; while (has(base + ' (' + B3.num(i) + ')')) i++; return base + ' (' + B3.num(i) + ')'; };

  /* ---------- লাইব্রেরি ---------- */
  // একই id থাকলে সেটাই বদলায়, নইলে নতুন। একই নামের অন্য কাউকে কখনো মুছে দেয় না। id স্থায়ী: গল্প, দৃশ্য আর ফাইল এটা ধরেই মানুষটাকে চেনে (p.cid ও একই)।
  // r = কতবারের বদল, শুধু ছবি নতুন করে আঁকার জন্য। want = ফাইল থেকে আসা পুরোনো পরিচয়, খালি থাকলে সেটাই থাকে
  D.save = async ({ id, name, p, want }) => {
    const i = B3.myChars.findIndex((c) => c.id === id), me = i >= 0 ? id : ID.test(want || '') && !B3.myChars.some((c) => c.id === want) ? want : uid(), c = { id: me, r: uid().slice(0, 6), name: D.freeName(name, id), p: { ...B3.clone(p), cid: me } }, L = [...B3.myChars]; if (i < 0) L.unshift(c); else L[i] = c;
    await B3.store.set('mychars', L); B3.myChars = L; return c;
  };
  D.copy = async (c) => { const n = await D.save({ name: c.name, p: c.p }), g = B3.myCats.of['c:' + c.id]; if (g) await B3.setMyCat('c:' + n.id, g); return n; };

  /* ---------- নিজের বানানো ভাব: { id, name, i, f } ---------- */
  B3.myFaces = []; D.loadFaces = async () => { const a = await B3.store.get('myfaces'); B3.myFaces = Array.isArray(a) ? a.filter((x) => x && x.id && x.f).map((x) => ({ id: String(x.id), name: str(x.name, 40), i: str(x.i, 8) || '🎭', f: B3.cleanFace(x.f) })) : []; };
  D.keepFace = async (name, i, f) => { const L = [{ id: uid(), name: str(name, 40) || B3.T(['নিজের ভাব', 'Own face']), i: str(i, 8) || '🎭', f: B3.cleanFace(f) }, ...B3.myFaces]; await B3.store.set('myfaces', L); B3.myFaces = L; return L[0]; };
  D.dropFace = async (id) => { const L = B3.myFaces.filter((x) => x.id !== id); await B3.store.set('myfaces', L); B3.myFaces = L; };
  // টাইমলাইনের টুকরা: part ফাঁকা = পুরো মুখ
  D.faceClip = (f, part, name, base) => { const c = { face: base && B3.FACES[base] ? base : 'normal', f: B3.cleanFace(f) }; if (part) { c.part = part; const keep = new Set(B3.FACE_PARTS[part].f.map((q) => q[0])); for (const k in c.f) if (!keep.has(k)) delete c.f[k]; } if (name) c.n = str(name, 40); return c; };

  /* ---------- ফাইল ---------- */
  const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  // chars: [{ name, p }]; আপলোড করা মডেল বা ছবি সাথেই যায়, তাই অন্য কম্পিউটারেও চলে
  D.pack = async (chars, faces = []) => {
    const ids = new Set(chars.map((c) => c.p.src).filter(Boolean)), assets = []; for (const id of ids) { const a = B3.asset(id); if (a) assets.push({ id, name: a.name, kind: a.kind, data: await b64(a.blob) }); }
    return JSON.stringify({ app: 'bangla-3d-studio', type: 'characters', v: 1, chars: chars.map((c) => { const cat = B3.myCats.cats.find((x) => x.id === B3.myCats.of['c:' + c.id]); return { name: c.name, p: c.p, ...(cat && { cat: cat.name }) }; }), ...(faces.length && { faces: faces.map(({ name, i, f }) => ({ name, i, f })) }), ...(assets.length && { assets }) });
  };
  // ফাইল পড়া; লাইব্রেরিতে শুধু যোগ হয়, আগের কিছু বদলায় বা মোছে না। { chars, faces, bad }
  D.unpack = async (text) => {
    let j; try { j = JSON.parse(text); } catch (_) { throw new Error('notjson'); } if (!j || typeof j !== 'object') throw new Error('notchar');
    const raw = Array.isArray(j.chars) ? j.chars : j.p && typeof j.p === 'object' ? [j] : j.project ? [] : null; if (!raw || (!raw.length && !(j.faces || []).length)) throw new Error('notchar');
    const map = {}, bad = [], out = [], used = new Set(raw.map((c) => c && c.p && c.p.src)); // শুধু যেগুলো কোনো চরিত্রের লাগে
    for (const a of Array.isArray(j.assets) ? j.assets : []) {
      if (!a || typeof a.data !== 'string' || !used.has(a.id) || !/^data:[\w.+/-]*(;[\w=.-]+)*;base64,/.test(a.data) || !['model', 'image'].includes(a.kind)) continue; const [hd, b] = a.data.split(','); let bin; try { bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)); } catch (_) { continue; }
      const same = B3.asset(a.id); if (same && same.blob.size === bin.length) { map[a.id] = a.id; continue; } // আগে থেকেই আছে
      const n = await B3.addAsset(new Blob([bin], { type: hd.slice(5).split(';')[0] }), str(a.name, 80) || 'model.glb', a.kind); if (await B3.loadMedia(n.id)) map[a.id] = n.id; else { B3.forgetMedia(n.id); await B3.dropAsset(n.id); }
    }
    for (const c of raw.slice(0, 500)) { const miss = [], p = c && D.cleanChar(c.p, miss); if (!p) { bad.push('?'); continue; } if (p.src) { if (!map[p.src] && !B3.asset(p.src)) { bad.push(D.cleanName(c.name)); continue; } p.src = map[p.src] || p.src; } const s = await D.save({ name: c.name, p, want: p.cid }); if (c.cat && str(c.cat, 40)) await B3.setMyCat('c:' + s.id, await B3.addMyCat(str(c.cat, 40))); out.push(s); if (miss.length) bad.push(s.name + ': ' + miss.slice(0, 4).join(', ')); }
    const faces = []; for (const f of (Array.isArray(j.faces) ? j.faces : []).slice(0, 300)) if (f && f.f && !B3.myFaces.some((x) => x.name === str(f.name, 40) && JSON.stringify(x.f) === JSON.stringify(B3.cleanFace(f.f)))) faces.push(await D.keepFace(f.name, f.i, f.f));
    return { chars: out, faces, bad };
  };

  /* ---------- এক চাপে পোশাক: শুধু পোশাকের ঘর বদলায়, মুখ-চুল-শরীর নয় ---------- */
  const base = { pattern: 'plain', botPat: '', head: 'none', neck: 'none', shoe: 'sandal' };
  D.OUTFITS = [
    ['panjabi', ['পাঞ্জাবি-পায়জামা', 'Panjabi and pajama'], { top: 'panjabi', topColor: '#f3efe2', bottom: 'pajama', bottomColor: '#ffffff', accent: '#c9a24a', head: 'tupi', headColor: '#ffffff' }], ['eid', ['ঈদের পাঞ্জাবি', 'Festive panjabi'], { top: 'panjabi', topColor: '#7a1f3a', bottom: 'pajama', bottomColor: '#f3efe2', accent: '#f2c14e', pattern: 'kantha', botPat: 'plain', shoe: 'nagra' }],
    ['saree', ['জামদানি শাড়ি', 'Jamdani saree'], { top: 'blouse', topColor: '#7a1f3a', bottom: 'saree', bottomColor: '#0a6a4a', accent: '#f2c14e', pattern: 'jamdani' }, 1], ['boishakh', ['বৈশাখী শাড়ি', 'Boishakh saree'], { top: 'blouse', topColor: '#c8202c', bottom: 'saree', bottomColor: '#ffffff', accent: '#c8202c', head: 'flower', headColor: '#f28c28' }, 1],
    ['salwar', ['সালোয়ার কামিজ', 'Salwar kameez'], { top: 'kameez', topColor: '#2f8f8a', bottom: 'salwar', bottomColor: '#f3efe2', accent: '#f2c14e', pattern: 'leaf', botPat: 'plain', neck: 'orna', neckColor: '#e98a24' }, 1], ['hijab', ['কামিজ ও হিজাব', 'Kameez with hijab'], { top: 'kameez', topColor: '#5b4a8a', bottom: 'pajama', bottomColor: '#2b2b3a', accent: '#d9c7ff', head: 'hijab', headColor: '#d9c7ff', shoe: 'shoe' }, 1],
    ['lungi', ['লুঙ্গি-গেঞ্জি', 'Lungi and vest'], { top: 'genji', topColor: '#f3efe2', bottom: 'lungi', bottomColor: '#2f6d8c', accent: '#e8e2cf', pattern: 'check', neck: 'gamcha', neckColor: '#c8202c' }], ['fatua', ['ফতুয়া-জিন্স', 'Fatua and jeans'], { top: 'fatua', topColor: '#e07b39', bottom: 'jeans', bottomColor: '#35507a', accent: '#6b2d1c', pattern: 'batik' }],
    ['shirt', ['শার্ট-প্যান্ট', 'Shirt and trousers'], { top: 'fullshirt', topColor: '#dfe9f2', bottom: 'pant', bottomColor: '#2b3342', shoe: 'shoe', shoeColor: '#2a2422' }], ['suit', ['কোট-টাই', 'Suit and tie'], { top: 'coat', topColor: '#23304a', bottom: 'pant', bottomColor: '#23304a', neckColor: '#b3202a', shoe: 'shoe', shoeColor: '#2a1d14' }],
    ['hoodie', ['হুডি-জিন্স', 'Hoodie and jeans'], { top: 'hoodie', topColor: '#c8452c', bottom: 'jeans', bottomColor: '#2c4468', shoe: 'keds', shoeColor: '#ffffff' }], ['winter', ['শীতের সোয়েটার', 'Winter sweater'], { top: 'sweater', topColor: '#0a6a4a', bottom: 'pant', bottomColor: '#4a3a2c', accent: '#f2c14e', neck: 'muffler', neckColor: '#b3202a', shoe: 'boot', shoeColor: '#3a2416' }],
    ['schoolb', ['স্কুল (ছেলে)', 'School boy'], { top: 'shirt', topColor: '#ffffff', bottom: 'pant', bottomColor: '#24406e', neck: 'bag', neckColor: '#c8202c', shoe: 'keds', shoeColor: '#ffffff' }], ['schoolg', ['স্কুল (মেয়ে)', 'School girl'], { top: 'kameez', topColor: '#2f6d8c', bottom: 'salwar', bottomColor: '#ffffff', accent: '#ffffff', neck: 'orna', neckColor: '#ffffff', shoe: 'keds', shoeColor: '#ffffff' }, 1],
    ['frock', ['ফ্রক', 'Frock'], { top: 'frock', topColor: '#e86a92', bottom: 'half', bottomColor: '#ffffff', accent: '#ffffff', pattern: 'flower', botPat: 'plain', shoe: 'shoe', shoeColor: '#b3202a' }, 1], ['ghagra', ['ঘাগরা', 'Ghagra'], { top: 'blouse', topColor: '#e0a020', bottom: 'ghagra', bottomColor: '#8a1f4a', accent: '#f2c14e', pattern: 'star', neck: 'orna', neckColor: '#e0a020', shoe: 'nagra' }, 1],
    ['jersey', ['খেলার জার্সি', 'Sports jersey'], { top: 'tshirt', topColor: '#0a6a4a', bottom: 'half', bottomColor: '#ffffff', accent: '#c8202c', pattern: 'stripe', botPat: 'plain', shoe: 'keds', shoeColor: '#c8202c' }], ['borka', ['বোরকা', 'Borka'], { top: 'borka', topColor: '#1d1d26', bottom: 'pajama', bottomColor: '#1d1d26', head: 'hijab', headColor: '#1d1d26', shoe: 'shoe' }, 1]
  ];
  D.dress = (p, id) => { const o = D.OUTFITS.find((x) => x[0] === id); if (!o) return p; const q = { ...p, ...base, ...o[2] }; for (const k of ['botPat', 'botAccent', 'shoeColor']) if (!o[2][k]) delete q[k]; return q; };
  // অল্প অল্প এলোমেলো মুখ-শরীর, যাতে মানুষের মতোই থাকে
  D.shuffle = (p, rnd = Math.random) => { const q = { ...p }; for (const f of B3.SHAPE_FIELDS) if (f.t === 'num') { const v = Math.round((rnd() + rnd() + rnd() - 1.5) * 0.75 * 20) / 20; if (v) q[f.k] = v; else delete q[f.k]; } return q; };
  D.AGES = [[5, ['শিশু', 'Child']], [12, ['কিশোর', 'Pre-teen']], [17, ['তরুণ', 'Teen']], [28, ['যুবক', 'Young adult']], [45, ['মধ্যবয়সী', 'Middle-aged']], [62, ['প্রৌঢ়', 'Older']], [80, ['বৃদ্ধ', 'Elderly']]];
})(window.B3);
