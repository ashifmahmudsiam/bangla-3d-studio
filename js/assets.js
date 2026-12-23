/* assets.js: Asset Manager এর তালিকা। নতুন ভান্ডার নয়: আগে থেকে যেখানে যা আছে (CHAR_PRESETS, PROPS, LIB, MUSIC, ACTIONS, SCENES, আপলোড করা ফাইল) সেখান থেকেই পড়ে।
   একটা ঘর: { key, cat, n: [বাংলা, English], own, kind, id, a (আপলোড হলে) }। key যেমন 'prop:cow', 'lib:q_...', 'file:<id>'।
   মালিকের পছন্দ, নিজের দেওয়া ভাগ ও লাইসেন্স: kv 'assetmeta' { fav: {key: 1}, cat: {key: ভাগ}, lic: {key: লেখা} }। পর্দা js/studio/assets.js */
(function (B3) {
  'use strict';
  const A = B3.ASSETS = {}, KINDS = ['model', 'image', 'audio', 'motion'];
  A.CATS = { char: ['🧍', ['চরিত্র', 'Characters']], model: ['📦', ['3D মডেল', '3D models']], prop: ['🪑', ['জিনিসপত্র', 'Props']], tree: ['🌳', ['গাছ ও প্রকৃতি', 'Trees']], house: ['🏠', ['বাড়ি ও স্থাপনা', 'Buildings']], animal: ['🐄', ['পশুপাখি', 'Animals']], audio: ['🔔', ['শব্দ', 'Sounds']], music: ['🎵', ['আবহ সঙ্গীত', 'Music']], image: ['🖼', ['ছবি', 'Images']], tex: ['🧵', ['টেক্সচার', 'Textures']], anim: ['🏃', ['নড়াচড়া', 'Animations']], scene: ['🎞', ['দৃশ্যের টেমপ্লেট', 'Scene templates']] };
  const HOUSE = new Set(['hut', 'tinHouse', 'building', 'teastall', 'bridge', 'mondir', 'rajprasad', 'tt-tanki', 'scaffold']), BEAST = new Set(['ghora', 'gadha', 'horin', 'hati', 'ajogor', 'idur', 'boalmachh', 'sonarmachh', 'poka']), TREE = new Set(['shimul', 'ashwattha', 'champagachh', 'dalimgachh', 'hiragachh', 'ruparGachh', 'padmaful']);
  const propCat = (p) => (p.cat === 'nature' || TREE.has(p.id) ? 'tree' : p.cat === 'place' || HOUSE.has(p.id) ? 'house' : p.cat === 'animal' || BEAST.has(p.id) ? 'animal' : 'prop'), LIBCAT = { people: 'char', animal: 'animal', fish: 'animal', dino: 'animal', nature: 'tree', crop: 'tree', house: 'house', castle: 'house' };
  let M = { fav: {}, cat: {}, lic: {} }; const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  A.clean = (m) => { const out = { fav: {}, cat: {}, lic: {} }; for (const k of Object.keys(obj(obj(m).fav)).slice(0, 5000)) out.fav[k.slice(0, 120)] = 1; for (const [k, v] of Object.entries(obj(obj(m).cat))) if (A.CATS[v]) out.cat[k.slice(0, 120)] = v; for (const [k, v] of Object.entries(obj(obj(m).lic))) if (typeof v === 'string' && v) out.lic[k.slice(0, 120)] = v.slice(0, 300); return out; };
  A.load = async () => { M = A.clean(await B3.store.get('assetmeta')); }; A.meta = () => M; const save = () => B3.store.set('assetmeta', M);
  A.merge = async (m) => { const n = A.clean(m); M = { fav: { ...n.fav, ...M.fav }, cat: { ...n.cat, ...M.cat }, lic: { ...n.lic, ...M.lic } }; await save(); };
  A.fav = async (key) => { if (M.fav[key]) delete M.fav[key]; else M.fav[key] = 1; await save(); return !!M.fav[key]; };
  A.setCat = async (key, c) => { if (A.CATS[c]) M.cat[key] = c; else delete M.cat[key]; await save(); };
  A.setLic = async (key, s) => { s = String(s || '').trim().slice(0, 300); if (s) M.lic[key] = s; else delete M.lic[key]; await save(); };

  A.list = () => {
    const L = [], add = (key, cat, n, kind, id, x = {}) => L.push({ key, cat: M.cat[key] || cat, n, kind, id, ...x }), one = (s) => [String(s), String(s)];
    for (const c of B3.myChars) add('my:' + c.id, 'char', one(c.name), 'my', c.id, { own: true, c });
    for (const x of B3.myScenes) add('mysc:' + x.id, 'scene', one(x.name), 'scene', x.id, { own: true, x });
    for (const k of KINDS) for (const a of B3.assets(k)) { const lib = /^q_/.test(a.id) && B3.LIB.items().find((q) => q.id === a.id); if (lib) continue; add('file:' + a.id, { model: 'model', image: 'image', audio: 'audio', motion: 'anim' }[k], one(a.name.replace(/\.(glb|gltf|png|jpe?g|webp|gif|svg|mp3|wav|ogg|m4a)$/i, '')), 'file', a.id, { own: true, a }); }
    for (const c of B3.CHAR_PRESETS) add('char:' + c.id, 'char', c.n, 'char', c.id, { c }); for (const p of B3.PROPS) if (!['model', 'picture'].includes(p.id)) add('prop:' + p.id, propCat(p), p.n, 'prop', p.id);
    for (const [k, x] of Object.entries(B3.MUSIC)) add('m:' + k, 'music', x.n, 'sound', 'm:' + k); for (const [k, x] of Object.entries(B3.AMB)) add('a:' + k, 'audio', x.n, 'sound', 'a:' + k); for (const [k, x] of Object.entries(B3.SFX)) add('s:' + k, 'audio', x.n, 'sound', 's:' + k);
    for (const [k, x] of Object.entries(B3.ACTIONS)) if (x.g !== 'mine') add('act:' + k, 'anim', x.n, 'act', k); for (const x of B3.SCENES) add('sc:' + x.id, 'scene', x.n, 'scene', x.id, { x });
    for (const q of B3.LIB.items()) add('lib:' + q.id, LIBCAT[q.cat] || 'model', q.n, 'lib', q.id, { q }); return L;
  };
  A.find = (L, { cat = '', q = '', only = '' } = {}) => { const W = q.normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean); return L.filter((x) => { if (only === 'fav' && !M.fav[x.key]) return false; if (only === 'own' && !x.own) return false; if (!W.length) return !cat || x.cat === cat; const s = (x.n.join(' ') + ' ' + x.id + ' ' + A.CATS[x.cat][1].join(' ')).toLowerCase(); return (!cat || x.cat === cat) && W.every((w) => s.includes(w)); }); };

  /* ---------- তথ্য ---------- */
  A.licence = (x) => {
    const T = B3.T; if (x.kind === 'lib') return T(['CC0, Quaternius: যেকোনো ভিডিওতে ফ্রি, নাম দেওয়া লাগে না', 'CC0 by Quaternius: free in any video, no credit needed']); if (x.kind === 'act' && /^q_/.test(x.id)) return T(['CC0, Quaternius Universal Animation Library', 'CC0, Quaternius Universal Animation Library']);
    if (x.kind === 'file') { const c = B3.LIB.credit(x.id); return M.lic[x.key] || (c ? T(['নির্মাতার নাম দিতে হবে: ', 'Credit required: ']) + c : ''); } return x.own ? M.lic[x.key] || T(['আপনার নিজের বানানো', 'Made by you']) : T(['স্টুডিওর নিজের, কোড দিয়ে বানানো: আপনার ভিডিওতে ফ্রি', 'Made in code for this studio: free in your videos']);
  };
  A.info = async (x) => {
    const R = [], T = B3.T, num = B3.num, put = (n, v) => v !== '' && v != null && R.push([n, String(v)]), size = (n) => (n >= 1048576 ? num((n / 1048576).toFixed(1)) + ' MB' : num(Math.max(1, Math.round(n / 1024))) + ' KB'); put(['ভাগ', 'Category'], T(A.CATS[x.cat][1]));
    if (x.a) { const b = x.a.blob; put(['মাপ', 'File size'], size(b.size)); put(['ধরন', 'Type'], b.type || x.a.kind); if (x.a.kind === 'image') { const im = await createImageBitmap(b).catch(() => null); if (im) { put(['ছবির মাপ', 'Pixels'], num(im.width) + ' × ' + num(im.height)); im.close(); } }
      if (x.a.kind === 'audio') { const s = await B3.loadSound(x.a.id).catch(() => null); if (s) put(['কতক্ষণ', 'Length'], num(s.duration.toFixed(1)) + T([' সেকেন্ড', ' s'])); }
      if (x.a.kind === 'model') { await B3.loadMedia(x.a.id); const m = B3.media(x.a.id); if (m && m.scene) { let t = 0, bones = 0; m.scene.traverse((o) => { if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; if (o.isBone) bones++; }); put(['ত্রিভুজ', 'Triangles'], num(Math.round(t))); put(['হাড়', 'Bones'], bones ? num(bones) : T(['নেই', 'none'])); put(['নিজের নড়াচড়া', 'Own animations'], num(m.clips.length)); } } }
    if (x.kind === 'act') put(['কতক্ষণ', 'Length'], num(B3.ACTIONS[x.id].dur) + T([' সেকেন্ড', ' s'])); if (x.kind === 'lib') put(['নামানো আছে', 'Downloaded'], B3.asset(x.id) ? T(['হ্যাঁ', 'yes']) : T(['না, প্রথমবার ইন্টারনেট লাগবে', 'no, the first use needs the internet'])); return R;
  };
  // হুবহু একই ফাইল (নাম আলাদা হলেও): আগে মাপ, তারপর SHA-256
  A.twins = async () => { const G = new Map(), out = []; for (const k of KINDS) for (const a of B3.assets(k)) { const s = k + a.blob.size; if (!G.has(s)) G.set(s, []); G.get(s).push(a); } for (const L of G.values()) { if (L.length < 2) continue; const H = new Map(); for (const a of L) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await a.blob.arrayBuffer())), h = [...d].map((b) => b.toString(16).padStart(2, '0')).join(''); if (!H.has(h)) H.set(h, []); H.get(h).push(a); } for (const X of H.values()) if (X.length > 1) out.push(X.map((a) => a.id)); } return out; };
  A.rename = async (x, name) => { name = String(name).trim().slice(0, 80); if (!name || !x.a) return; const ext = (x.a.name.match(/\.\w{2,4}$/) || [''])[0]; x.a.name = name + ext; await B3.putAsset(x.a); };

  /* ---------- আনা, নেওয়া: backup এর ফাইলের ধরনই, শুধু বাছা জিনিস ---------- */
  A.pack = async (L) => { const files = new Map(), chars = [], scenes = [], need = (o) => { const s = JSON.stringify(o); for (const k of KINDS) for (const a of B3.assets(k)) if (s.includes(a.id)) files.set(a.id, a); }; for (const x of L) { if (x.a) files.set(x.a.id, x.a); if (x.kind === 'my') { chars.push(x.c); need(x.c); } if (x.kind === 'scene' && x.own) { scenes.push(x.x); need(x.x); } } const keys = new Set(L.map((x) => x.key)), pick = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.has(k))); return B3.backup.build({ project: null, projects: [], chars, scenes, assetmeta: { fav: pick(M.fav), cat: pick(M.cat), lic: pick(M.lic) } }, [...files.values()]); };
  A.unpack = async (f) => { const r = await B3.backup.read(f); r.project = null; r.projects = []; return B3.backup.add(r); };
})(window.B3);
