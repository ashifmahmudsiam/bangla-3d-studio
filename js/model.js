/* model.js: প্রজেক্টের তথ্য, সেভ, আনডু আর কী-ফ্রেমের হিসাব।
   পুরো প্রজেক্ট একটা সাধারণ JSON; গঠন PROJECT_BRIEF.md তে লেখা আছে। */
(function (B3) {
  'use strict';
  const uid = B3.uid, lerp = B3.lerp;

  /* ---------- তৈরি করা ---------- */
  B3.newKey = (t, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], e = 'smooth') => ({ t, p, r, s, e });
  B3.newChar = (preset, x = 0, z = 0, ry = 0, extra = {}) => {
    const d = B3.CHAR_PRESETS.find((c) => c.id === preset) || B3.CHAR_PRESETS[0];
    return { id: uid(), kind: 'char', type: d.id, name: B3.T(d.n), p: B3.clone(d.p), keys: [B3.newKey(0, [x, 0, z], [0, ry, 0])], acts: [], faces: [], says: [], ...extra };
  };
  B3.newProp = (type, x = 0, z = 0, ry = 0, s = 1, p = {}, extra = {}) => ({ id: uid(), kind: 'prop', type, name: B3.T(B3.propDef(type).n), p, keys: [B3.newKey(0, [x, extra.y || 0, z], [0, ry, 0], [s, s, s])], ...extra });
  B3.newScene = (env = 'village', dur = 6, o = {}) => {
    const c = B3.envDef(env).cam, time = B3.envDef(env).time || 'noon';
    return { id: uid(), name: B3.T(B3.envDef(env).n), dur, env, envColor: '', time, light: B3.envDef(env).light || 1, weather: 'none', wAmt: 1, amb: '', trans: 'fade', filter: 'none', objs: [], cam: { keys: [{ t: 0, p: [...c[0]], q: [...c[1]], fov: 38, e: 'smooth' }], follow: '', shake: 0 }, texts: [], audio: [], ...o };
  };
  B3.newProject = () => ({ v: 1, name: B3.lang === 'bn' ? 'আমার অ্যানিমেশন' : 'My animation', aspect: '16:9', sub: { mode: 'bn', size: 1, color: '#ffffff', box: true }, music: { src: '', vol: 0.35 }, meta: { title: '', description: '', tags: '', hashtags: '' }, scenes: [B3.newScene('village')] });
  // বাইরের বা পুরোনো ফাইল খুললে যা নেই তা বসিয়ে নেওয়া
  B3.normalize = (p) => {
    if (!p || !Array.isArray(p.scenes) || !p.scenes.length) throw new Error('not a project');
    const d = B3.newProject(); p = { ...d, ...p, sub: { ...d.sub, ...p.sub }, music: { ...d.music, ...p.music }, meta: { ...d.meta, ...(p.meta || {}) } };
    p.scenes = p.scenes.map((s) => { const n = B3.newScene(s.env || 'village'); s = { ...n, ...s, cam: { ...n.cam, ...s.cam } }; s.dur = B3.clamp(+s.dur || 6, 0.5, 600); if (!s.cam.keys || !s.cam.keys.length) s.cam.keys = n.cam.keys; s.objs = (s.objs || []).filter((o) => o && o.keys && o.keys.length && (o.kind === 'char' || B3.propDef(o.type))).map((o) => (o.kind === 'char' ? { acts: [], faces: [], says: [], ...o } : o)); for (const o of s.objs) for (const c of o.faces || []) { if (c.f) c.f = B3.cleanFace(c.f); if (c.part && !B3.FACE_PARTS[c.part]) delete c.part; } return s; });
    return p;
  };

  /* ---------- কী-ফ্রেম ---------- */
  const seg = (keys, t) => {
    if (keys.length === 1 || t <= keys[0].t) return [keys[0], keys[0], 0];
    for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return [a, b, (B3.ease[b.e] || B3.ease.smooth)((t - a.t) / Math.max(1e-6, b.t - a.t))]; }
    const l = keys[keys.length - 1]; return [l, l, 0];
  };
  const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  B3.trs = (o, t) => { const [a, b, k] = seg(o.keys, t); return { p: mix3(a.p, b.p, k), r: mix3(a.r, b.r, k), s: mix3(a.s, b.s, k) }; };
  B3.camAt = (c, t) => { const [a, b, k] = seg(c.keys, t); return { p: mix3(a.p, b.p, k), q: mix3(a.q, b.q, k), fov: lerp(a.fov, b.fov, k) }; };
  B3.speedAt = (o, t) => { if (o.keys.length < 2) return 0; const d = 0.05, a = B3.trs(o, t - d).p, b = B3.trs(o, t + d).p; return Math.hypot(b[0] - a[0], b[2] - a[2]) / (2 * d); };
  B3.distAt = (o, t) => { let d = 0; for (let i = 1; i < o.keys.length; i++) { const a = o.keys[i - 1], b = o.keys[i], L = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]); if (t >= b.t) d += L; else { if (t > a.t) d += L * (B3.ease[b.e] || B3.ease.smooth)((t - a.t) / (b.t - a.t)); break; } } return d; };
  // সময়ে কী বসানো বা আগেরটা বদলানো
  B3.setKey = (keys, t, val) => {
    t = Math.round(t * 100) / 100; let k = keys.find((x) => Math.abs(x.t - t) < 0.04);
    if (!k) { k = { t, e: 'smooth' }; keys.push(k); keys.sort((a, b) => a.t - b.t); }
    Object.assign(k, val); return k;
  };
  B3.sceneStart = (p, i) => p.scenes.slice(0, i).reduce((s, x) => s + x.dur, 0);
  B3.totalDur = (p) => p.scenes.reduce((s, x) => s + x.dur, 0);
  B3.locate = (p, T) => { let i = 0; while (i < p.scenes.length - 1 && T >= p.scenes[i].dur) { T -= p.scenes[i].dur; i++; } return [i, Math.min(T, p.scenes[i].dur)]; };

  /* ---------- ফাইল (ছবি, গান, কণ্ঠ) ও অটো-সেভ: IndexedDB ---------- */
  const mem = new Map(); let dbp;
  const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('b3studio', 1); r.onupgradeneeded = () => { r.result.createObjectStore('assets'); r.result.createObjectStore('kv'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const tx = async (store, mode, fn) => { const d = await db(); return new Promise((ok, no) => { const x = d.transaction(store, mode), q = fn(x.objectStore(store)); x.oncomplete = () => ok(q && q.result); x.onerror = x.onabort = () => no(x.error); }); };
  B3.store = { get: (k) => tx('kv', 'readonly', (s) => s.get(k)), set: (k, v) => tx('kv', 'readwrite', (s) => s.put(v, k)),
    setAll: (o) => tx('kv', 'readwrite', (s) => { for (const k in o) s.put(o[k], k); }), del: (L) => tx('kv', 'readwrite', (s) => { for (const k of [L].flat()) s.delete(k); }),
    // একই শুরুর সব ঘর: [[নাম, মান], ...]
    all: async (pre) => { const R = IDBKeyRange.bound(pre, pre + '\uffff'), d = await db(); return new Promise((ok, no) => { const x = d.transaction('kv', 'readonly'), s = x.objectStore('kv'), a = s.getAllKeys(R), b = s.getAll(R); x.oncomplete = () => ok(a.result.map((k, i) => [k, b.result[i]])); x.onerror = x.onabort = () => no(x.error); }); } };
  B3.addAsset = async (blob, name, kind, id = uid()) => { if (!blob.type && /\.svg$/i.test(name)) blob = new Blob([blob], { type: 'image/svg+xml' }); const a = { id, name, kind, blob, url: URL.createObjectURL(blob) }; mem.set(id, a); try { await tx('assets', 'readwrite', (s) => s.put({ id, name, kind, blob }, id)); } catch (e) { console.warn('asset not saved', e); } return a; };
  B3.putAsset = ({ id, name, kind, blob }) => tx('assets', 'readwrite', (s) => s.put({ id, name, kind, blob }, id)); // জায়গা না হলে ভুল জানায়; পরে loadAssets
  B3.dropAsset = async (id) => { mem.delete(id); try { await tx('assets', 'readwrite', (s) => s.delete(id)); } catch (e) { console.warn(e); } };
  B3.tempAsset = (blob, name, kind) => { const a = { id: uid(), name, kind, blob, url: URL.createObjectURL(blob), temp: true }; mem.set(a.id, a); return a; }; // শুধু এখনকার জন্য (মডেল দেখা), জমা হয় না
  B3.dropTemp = (id) => { const a = mem.get(id); if (a && a.temp) { mem.delete(id); B3.forgetMedia(id); URL.revokeObjectURL(a.url); } };
  B3.asset = (id) => mem.get(id);
  B3.assetURL = (id) => mem.get(id) && mem.get(id).url;
  B3.assets = (kind) => [...mem.values()].filter((a) => a.kind === kind && !a.temp);
  B3.loadAssets = async () => { const all = await tx('assets', 'readonly', (s) => s.getAll()); for (const a of all) if (!mem.has(a.id)) mem.set(a.id, { ...a, url: URL.createObjectURL(a.blob) }); };
  B3.usedAssets = (p) => { const s = JSON.stringify(p); return [...mem.values()].filter((a) => s.includes(a.id)); };
  const toB64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  B3.packProject = async (p) => { const assets = []; for (const a of B3.usedAssets(p)) assets.push({ id: a.id, name: a.name, kind: a.kind, data: await toB64(a.blob) }); return JSON.stringify({ app: 'bangla-3d-studio', project: p, assets }); };
  B3.unpackProject = async (text) => {
    const j = JSON.parse(text), p = B3.normalize(j.project || j);
    for (const a of j.assets || []) if (typeof a.data === 'string' && a.data.startsWith('data:')) { const [h, b] = a.data.split(','), bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)); await B3.addAsset(new Blob([bin], { type: h.slice(5).split(';')[0] }), String(a.name), a.kind, String(a.id)); }
    return p;
  };

  /* ---------- নিজের বানানো চরিত্র: এই ব্রাউজারেই থাকে (kv: 'mychars') ---------- */
  B3.myChars = []; // [{ id, name, p }]
  B3.loadMyChars = async () => { const a = await B3.store.get('mychars'); B3.myChars = Array.isArray(a) ? a.filter((c) => c && c.id && c.p) : []; const g = await B3.store.get('mycats'); B3.myCats = g && Array.isArray(g.cats) ? { cats: g.cats, of: g.of || {} } : { cats: [], of: {} }; };
  // মালিকের নিজের ভাগ: of এ 'c:চরিত্র' বা 'a:আপলোড ফাইল' -> কোন ভাগে
  B3.myCats = { cats: [], of: {} }; const saveCats = () => B3.store.set('mycats', B3.myCats);
  B3.addMyCat = async (name) => { const old = B3.myCats.cats.find((c) => c.name === name); if (old) return old.id; const c = { id: uid(), name }; B3.myCats.cats.push(c); await saveCats(); return c.id; };
  B3.renameMyCat = async (id, name) => { const c = B3.myCats.cats.find((x) => x.id === id); if (c) { c.name = name; await saveCats(); } };
  B3.dropMyCat = async (id) => { const m = B3.myCats; m.cats = m.cats.filter((c) => c.id !== id); for (const k in m.of) if (m.of[k] === id) delete m.of[k]; await saveCats(); }; // চরিত্র মোছে না
  B3.setMyCat = async (key, id) => { if (id) B3.myCats.of[key] = id; else delete B3.myCats.of[key]; await saveCats(); };
  // একই নামে আবার রাখলে আগেরটার জায়গায় বসে
  B3.keepMyChar = async (name, p) => { const c = { id: uid(), name, p: B3.clone(p) }, i = B3.myChars.findIndex((x) => x.name === name); if (i < 0) B3.myChars.unshift(c); else { const k = 'c:' + B3.myChars[i].id, g = B3.myCats.of[k]; B3.myChars[i] = c; if (g) { delete B3.myCats.of[k]; await B3.setMyCat('c:' + c.id, g); } } await B3.store.set('mychars', B3.myChars); return i >= 0; };
  B3.dropMyChar = async (id) => { B3.myChars = B3.myChars.filter((c) => c.id !== id); if (B3.myCats.of['c:' + id]) await B3.setMyCat('c:' + id, ''); await B3.store.set('mychars', B3.myChars); };

  /* ---------- সাবটাইটেল ফাইল ---------- */
  B3.makeSRT = (p, lang) => {
    const f = (t) => { const ms = Math.round(t * 1000), z = (n, l = 2) => String(n).padStart(l, '0'); return `${z(Math.floor(ms / 3600000))}:${z(Math.floor(ms / 60000) % 60)}:${z(Math.floor(ms / 1000) % 60)},${z(ms % 1000, 3)}`; };
    const L = []; let T = 0;
    for (const s of p.scenes) { for (const o of s.objs) for (const c of o.says || []) { const x = lang === 'en' ? c.en : c.text; if (x && c.start < s.dur) L.push([T + c.start, T + Math.min(s.dur, c.start + c.dur), x]); } T += s.dur; }
    return L.sort((a, b) => a[0] - b[0]).map((l, i) => `${i + 1}\n${f(l[0])} --> ${f(l[1])}\n${l[2]}\n`).join('\n');
  };
})(window.B3);
