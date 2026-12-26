/* human/body.js: আসল মানুষের মতো শরীর (রূপ: look = 'real')। তথ্য MakeHuman এর (CC0), human/*.bin আর *.webp; বানায় dev/human/convert.js, textures.js।
   B3.Human.ids(p): চরিত্রের কোন ফাইল লাগবে; ready(p): সব নেমেছে কি না; load(p): নামায়; make(p): { scene, k } যা upchar.js এর চালক হাঁটায়, কথা বলায়।
   ধাপ: ভিত্তির বিন্দু + বয়স/ওজন/গড়নের তফাত -> হাড়ের জায়গা -> গায়ের জিনিস (চোখ, চুল, কাপড়) শরীরের মাপে বসানো -> চামড়ার জাল, হাড়ের ওজন, মুখের ভাবের morph।
   পোশাক আর সাজ js/human/wear.js এ। একই মাপের মানুষ দুবার গড়া হয় না (cache)। */
(function (B3) {
  'use strict';
  const T3 = THREE, V3 = T3.Vector3, cl = B3.clamp, H = (B3.Human = { N: 19158, BODY: 13380 }), U = 0.1; // ১ ঘর = ১০ সেমি
  const HOME = new URL('../../human/', document.currentScript.src).href; // যে পাতা থেকেই খোলা হোক
  const TA = { Float32Array, Int16Array, Uint16Array, Uint8Array }, files = new Map();

  /* ---------- ফাইল আনা ---------- */
  const readBin = async (r) => { let b = await r.arrayBuffer(); const u = new Uint8Array(b, 0, 2); if (u[0] === 31 && u[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const n = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = { ...h }; for (const [k, [t, at, len]] of Object.entries(h.a)) o[k] = new TA[t](b, 4 + n + at, len); return o; };
  const readTex = async (r) => { const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' }), t = new T3.Texture(im); t.flipY = false; t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const get = (id) => { let e = files.get(id); if (e) return e; e = { ready: null }; files.set(id, e); e.promise = fetch(HOME + id).then((r) => { if (!r.ok) throw new Error('human/' + id + ' ' + r.status); return id.endsWith('.bin') ? readBin(r) : id.endsWith('.json') ? r.json() : readTex(r); }).then((v) => { if (id === 'body.bin') prepare(v); e.ready = v; return v; }, (x) => { files.delete(id); e.error = x; throw x; }); return e; };
  H.file = (id) => { const e = files.get(id); return e && e.ready; };
  const inner = () => ['body.bin', 'tex.json', 'eyes.bin', 'teeth.bin', 'tongue.bin', 'lashes.bin', 'eye.webp', 'teeth.webp', 'tongue.webp', 'lashes.webp'];
  H.ids = (p) => [...new Set([...inner(), ...H.wear(p).files, H.skinOf(p) + '.webp'])];
  H.ready = (p) => H.ids(p).every((id) => H.file(id));
  H.load = (p) => Promise.all(H.ids(p).map((id) => get(id).promise));
  const asked = new Set(); H.want = (p) => { const k = H.ids(p).join(); if (asked.has(k)) return; asked.add(k); const tell = (er) => document.dispatchEvent(new CustomEvent('b3human', { detail: { error: er || null } })), w = H.load(p).then(() => { if (B3.requestSync) B3.requestSync(); tell(); }, (e) => { asked.delete(k); console.warn('human', e); H.error = e; tell(e); }).finally(() => going.delete(w)); going.add(w); };
  const going = new Set(); H.miss = 0; H.idle = () => Promise.all([...going]); // miss: ফাইল না থাকায় কতবার কার্টুন শরীর দিতে হয়েছে (ছবি আবার তোলার জন্য)
  // নতুন চরিত্রের রূপ: শেষবার যা বেছেছেন, নইলে আসল মানুষ
  H.taste = (v) => { try { if (v) localStorage.setItem('b3look', v); return localStorage.getItem('b3look') === 'film' ? 'film' : 'real'; } catch (_) { return v || 'real'; } };

  /* ---------- একবারের প্রস্তুতি ---------- */
  const prepare = (B) => { // জমানো তফাত খোলা
    const N = B.n, D = B.dn; for (let k = 0; k < D.length; k += N) for (let i = 1; i < N; i++) D[k + i] += D[k + i - 1];
    B.byName = new Map(B.names.map((n, i) => [n, i])); B.shapes = new Map(B.shape.map((s) => [s[0], s])); const X = (B.sv = new Uint16Array(B.six.length)); for (const L of [B.shape, B.face]) for (const [, at, n] of L) { let v = 0; for (let i = 0; i < n; i++) X[at + i] = v += B.six[at + i]; }
    // মাথার অংশ: মুখের ভাবে যেটুকু নড়ে, সাথে ঘাড় পর্যন্ত
    const M = (B.moves = new Uint8Array(N)); for (const [, at, n, s] of B.face) for (let i = 0; i < n; i++) if (Math.abs(B.sd[at * 3 + i]) + Math.abs(B.sd[at * 3 + n + i]) + Math.abs(B.sd[at * 3 + 2 * n + i]) > 0.002 / s) M[X[at + i]] = 1;
  };
  const addSparse = (B, P, s, w) => { const [, at, n, q] = s, k = q * w, o = at * 3; for (let i = 0; i < n; i++) { const v = B.sv[at + i] * 3; P[v] += B.sd[o + i] * k; P[v + 1] += B.sd[o + n + i] * k; P[v + 2] += B.sd[o + 2 * n + i] * k; } };

  /* ---------- মাপ ---------- */
  H.fem = (p) => !!p.lash || (p.voice || '') === 'f' && p.lash !== false;
  H.skinOf = (p) => 'skin_' + (H.fem(p) ? 'f' : 'm') + (B3.yearsOf(p) < 38 ? 1 : B3.yearsOf(p) < 58 ? 2 : 3);
  const rnd = (seed) => { const r = B3.rng(Math.floor((seed || 0) * 1e6) + 7); r(); return r; };
  // শরীরের বিন্দু; ঘরগুলো শূন্য হলেও প্রতি মানুষের চেহারায় একটু নিজস্ব তফাত থাকে (বীজ থেকে)
  H.verts = (p) => {
    const B = H.file('body.bin'), N = B.n, P = Float32Array.from(B.pos), y = B3.yearsOf(p), g = H.fem(p) ? 'f' : 'm', S = B3.shapeOf(p), r = rnd(B3.charSeed(p)), A = [[1, 'b'], [12, 'c'], [24, 'y'], [88, 'o']], w = { b: 0, c: 0, y: 0, o: 0 };
    let i = 0; while (i < 2 && y > A[i + 1][0]) i++; let k = cl((y - A[i][0]) / (A[i + 1][0] - A[i][0]), 0, 1); if (i === 0) k = Math.pow(k, 0.8); if (i === 2) k = Math.pow(k, 1.35); w[A[i][1]] = 1 - k; w[A[i + 1][1]] = k;
    const fat = cl(((p.build || 1) - 1) / (p.build > 1 ? 0.6 : 0.25), -1, 1) - 0.25, f0 = Math.max(0, -fat), f2 = Math.max(0, fat), dn = B.dn, add = (name, x) => { if (Math.abs(x) < 1e-4) return; const q = B.byName.get(name), s = B.ds[q] * x, o = q * 3 * N; for (let v = 0, j = 0; v < N; v++) { P[j++] += dn[o + v] * s; P[j++] += dn[o + N + v] * s; P[j++] += dn[o + 2 * N + v] * s; } };
    for (const a in w) if (w[a] > 0) { add(g + a + 0, w[a] * f0); add(g + a + 1, w[a] * (1 - f0 - f2)); add(g + a + 2, w[a] * f2); add(g + a + '-', w[a] * 0.12); }
    const vary = 0.5 + 0.5 * S('vary'), rv = () => (r() * 2 - 1) * vary, L = {}; const put = (n, x) => { L[n] = (L[n] || 0) + x; };
    for (const f of B3.SHAPE_FIELDS) if (f.t === 'num' && f.k !== 'vary') put(f.k, S(f.k) * 0.9); // টানার ঘর
    put(p.face === 'round' ? 'round' : p.face === 'long' ? 'long' : p.face === 'square' ? 'square' : 'oval', p.face ? 0.6 : 0.3); put('noseW', { wide: 0.55, sharp: -0.35, small: -0.25 }[p.nose] || 0.12); put('noseZ', { sharp: 0.45, small: -0.3 }[p.nose] || 0); put('noseS', { small: -0.5 }[p.nose] || 0); put('noseL', { sharp: 0.2, small: -0.3 }[p.nose] || 0);
    put('lipT', { thin: -0.6, full: 0.7, heart: 0.35 }[p.lips] ?? 0.18); put('bowD', { heart: 0.7 }[p.lips] || 0); put('mouthW', { wide: 0.5 }[p.lips] || 0); put('lipR', { lower: 0.6, upper: -0.6 }[p.lips] || 0);
    for (const [n, a] of [['faceW', 0.35], ['faceL', 0.3], ['cheek', 0.45], ['jaw', 0.35], ['chin', 0.35], ['brow0', 0.35], ['eyeS', 0.3], ['eyeGap', 0.3], ['eyeTilt', 0.35], ['eyeO', 0.25], ['browY', 0.35], ['noseW', 0.35], ['noseL', 0.35], ['noseH', 0.6], ['noseC', 0.5], ['noseP', 0.45], ['mouthW', 0.35], ['lipT', 0.3], ['earS', 0.3], ['earO', 0.3], ['headFat', 0.3], ['asym', 0.5], ['tri', 0.2]]) put(n, rv() * a);
    put('eyeS', 0.2); put('browY', 0.2); put('browA', 0.35); put('headFat', fat * 0.4); if (y > 45) { put('headAge', cl((y - 45) / 40, 0, 1) * 0.5); put('bag', cl((y - 45) / 40, 0, 1) * 0.6); put('laugh', cl((y - 40) / 40, 0, 1) * 0.5); }
    for (const n in L) { const x = L[n], s = B.shapes.get(n + (x < 0 ? '-' : '+')); if (s && Math.abs(x) > 0.004) addSparse(B, P, s, Math.abs(x)); }
    return P;
  };
  H.normals = (P, ix, map, n) => { const O = new Float32Array(n * 3); for (let i = 0; i < ix.length; i += 3) { const a = (map ? map[ix[i]] : ix[i]) * 3, b = (map ? map[ix[i + 1]] : ix[i + 1]) * 3, c = (map ? map[ix[i + 2]] : ix[i + 2]) * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { O[k] += x; O[k + 1] += y; O[k + 2] += z; } } for (let i = 0; i < O.length; i += 3) { const l = Math.hypot(O[i], O[i + 1], O[i + 2]) || 1; O[i] /= l; O[i + 1] /= l; O[i + 2] /= l; } return O; };
  // পরানো জিনিস শরীরের মাপে: প্রতিটা বিন্দু শরীরের তিন বিন্দুর সাথে বাঁধা
  H.fit = (T, P) => { const O = new Float32Array(T.n * 3), sc = [0, 1, 2].map((c) => { const s = T.sc[c]; return s ? Math.abs(P[s[0] * 3 + c] - P[s[1] * 3 + c]) / s[2] : 1; }); for (let i = 0; i < T.n; i++) for (let c = 0; c < 3; c++) { let x = T.off[i * 3 + c] / 6000 * sc[c]; for (let k = 0; k < 3; k++) x += P[T.ref[i * 3 + k] * 3 + c] * T.w[i * 3 + k] / 8000; O[i * 3 + c] = x; } return O; };
  const fitDelta = (T, D) => { const O = new Float32Array(T.n * 3); let any = 0; for (let i = 0; i < T.n; i++) for (let c = 0; c < 3; c++) { let x = 0; for (let k = 0; k < 3; k++) x += D[T.ref[i * 3 + k] * 3 + c] * T.w[i * 3 + k] / 8000; O[i * 3 + c] = x; any = Math.max(any, Math.abs(x)); } return any > 0.0015 ? O : null; };
  const fitSkin = (T, B) => { const I = new Uint8Array(T.n * 4), W = new Uint8Array(T.n * 4), m = new Map(); for (let i = 0; i < T.n; i++) { m.clear(); for (let k = 0; k < 3; k++) { const v = T.ref[i * 3 + k] * 4, w = Math.max(0, T.w[i * 3 + k]); if (w) for (let q = 0; q < 4; q++) { const s = B.sw[v + q]; if (s) m.set(B.si[v + q], (m.get(B.si[v + q]) || 0) + s * w); } } const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((a, x) => a + x[1], 0) || 1; let left = 255; L.forEach(([b, w], k) => { const q = k ? Math.round(w / s * 255) : 0; I[i * 4 + k] = b; W[i * 4 + k] = q; left -= q; }); W[i * 4] = left; } return [I, W]; };
  H.fitSkin = fitSkin;

  /* ---------- জাল ---------- */
  // P: আসল বিন্দু (ঘর), map: আঁকার বিন্দু -> আসল; morphs: [[নাম, তফাত]]
  H.geo = ({ P, Nn, map, uv, ix, si, sw, y0, morphs, normalsOf, base }) => {
    const used = new Int32Array(map.length).fill(-1), list = []; const I = new Uint32Array(ix.length); for (let i = 0; i < ix.length; i++) { const v = ix[i]; if (used[v] < 0) { used[v] = list.length; list.push(v); } I[i] = used[v]; }
    const n = list.length, g = new T3.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), u = new Float32Array(n * 2), a = new Uint8Array(n * 4), b = new Uint8Array(n * 4); list.forEach((v, i) => { const s = map[v]; for (let c = 0; c < 3; c++) { pos[i * 3 + c] = (P[s * 3 + c] - (c === 1 ? y0 : 0)) * U; nor[i * 3 + c] = Nn[s * 3 + c]; } if (uv) { u[i * 2] = uv[v * 2] / 65535; u[i * 2 + 1] = uv[v * 2 + 1] / 65535; } for (let c = 0; c < 4; c++) { a[i * 4 + c] = si[s * 4 + c]; b[i * 4 + c] = sw[s * 4 + c]; } });
    g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.BufferAttribute(nor, 3)); g.setAttribute('uv', new T3.BufferAttribute(u, 2)); g.setAttribute('skinIndex', new T3.BufferAttribute(a, 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(b, 4, true)); g.setIndex(new T3.BufferAttribute(n < 65536 ? Uint16Array.from(I) : I, 1));
    if (morphs && morphs.length) { g.morphTargetsRelative = true; g.morphAttributes.position = []; g.morphAttributes.normal = []; const Q = new Float32Array(P.length); for (const [name, d] of morphs) { const x = new Float32Array(n * 3), z = new Float32Array(n * 3); for (let i = 0; i < P.length; i++) Q[i] = P[i] + d[i]; const N2 = normalsOf ? normalsOf(Q) : null; list.forEach((v, i) => { const s = map[v]; for (let c = 0; c < 3; c++) { x[i * 3 + c] = d[s * 3 + c] * U; if (N2) z[i * 3 + c] = N2[s * 3 + c] - base[s * 3 + c]; } }); const q = new T3.BufferAttribute(x, 3); q.name = name; g.morphAttributes.position.push(q); g.morphAttributes.normal.push(new T3.BufferAttribute(z, 3)); } }
    return g;
  };

  /* ---------- পুরো মানুষ ---------- */
  const cache = new Map(), KEEP = 14;
  const SKIP = new Set(['skin', 'hairColor', 'cid', 'who', 'mood', 'idle', 'vo', 'vp', 'voice', 'habit', 'still', 'eyeColor', 'lipColor', 'browColor', 'topColor', 'bottomColor', 'shoeColor', 'accent', 'headColor', 'neckColor', 'height', 'hand', 'hand2']);
  H.make = (p) => {
    const key = JSON.stringify(Object.entries({ ...p, sd: B3.charSeed(p) }).filter(([k]) => !SKIP.has(k)).sort()); let G = cache.get(key); if (G) { cache.delete(key); cache.set(key, G); } else { G = shape(p); cache.set(key, G); if (cache.size > KEEP) cache.delete(cache.keys().next().value); }
    return dress(p, G);
  };
  const at0 = (B, P) => { const b = B.bones.find((q) => q.n === 'spine_01').h; return b.reduce((a, v) => a + P[v * 3 + 1], 0) / b.length + 0.25; }; // কোমর
  const shape = (p) => {
    const B = H.file('body.bin'), P = H.verts(p), W = H.wear(p), body = B.groups.body, y = B3.yearsOf(p); let y0 = 1e9, y1 = -1e9; for (let i = body[0]; i <= body[1]; i++) { const v = P[i * 3 + 1]; if (v < y0) y0 = v; if (v > y1) y1 = v; } y0 -= W.lift || 0; // জুতার তলা
    const mid = (L, out) => { out.set(0, 0, 0); for (const v of L) out.add(new V3(P[v * 3], P[v * 3 + 1] - y0, P[v * 3 + 2])); return out.multiplyScalar(U / L.length); }, at = B.bones.map((b) => (b.h ? mid(b.h, new V3()) : new V3()));
    const lids = {}; for (const e of ['l', 'r']) { const [a, b] = B.groups[`helper-${e}-eye`], L = []; for (let i = a; i <= b; i++) L.push(i); lids[e] = mid(L, new V3()); }
    const Nn = H.normals(P, B.ix, B.map, B.n), parts = [], base = { P, Nn, y0 }, D = new Float32Array(B.n * 3), faces = B.face.map((s) => { D.fill(0); addSparse(B, D, s, 1); return [s[0], D.slice()]; });
    // শরীর: কাপড়ের নিচের অংশ বাদ, মাথা আর বাকি আলাদা জাল
    const hide = new Uint8Array(B.n), things = W.things.map((t) => ({ ...t, T: H.file(t.id + '.bin') })); for (const t of things) if (t.T.hide && t.hide !== false) for (let i = 0; i < t.T.hide.length; i++) if (t.T.hide[i] && (!t.half || (P[i * 3 + 1] - at0(B, P)) * t.half > 0)) hide[i] = 1;
    const made = W.sew ? W.sew(P, Nn, B, hide, y0) : [], head = [], rest = [], M = B.moves; for (let i = 0; i < B.ix.length; i += 3) { const a = B.map[B.ix[i]], b = B.map[B.ix[i + 1]], c = B.map[B.ix[i + 2]]; if (hide[a] && hide[b] && hide[c]) continue; (M[a] || M[b] || M[c] ? head : rest).push(B.ix[i], B.ix[i + 1], B.ix[i + 2]); }
    parts.push({ mat: 'skin', name: 'Face', g: H.geo({ ...base, map: B.map, uv: B.uv, ix: head, si: B.si, sw: B.sw, morphs: faces, normalsOf: (Q) => H.normals(Q, head, B.map, B.n), base: H.normals(P, head, B.map, B.n) }) }); if (rest.length) parts.push({ mat: 'skin', name: 'Body', g: H.geo({ ...base, map: B.map, uv: B.uv, ix: rest, si: B.si, sw: B.sw }) });
    const ei = B.bones.length; // চোখ নিজের হাড়ে, তাই সত্যিই ঘোরে
    for (const t of [{ id: 'eyes', mat: 'eye' }, { id: 'teeth', mat: 'teeth', face: 1 }, { id: 'tongue', mat: 'tongue', face: 1 }, { id: 'lashes', mat: 'lash', face: 1 }, ...things]) {
      const T = t.T || H.file(t.id + '.bin'), Q = H.fit(T, P), n3 = H.normals(Q, T.ix, T.map, T.n); let [si, sw] = fitSkin(T, B); if (t.mat === 'eye') { si = new Uint8Array(T.n * 4); sw = new Uint8Array(T.n * 4); for (let i = 0; i < T.n; i++) { si[i * 4] = ei + (Q[i * 3] > 0 ? 0 : 1); sw[i * 4] = 255; } }
      if (t.shape) t.shape(Q, n3, T, P, y0); const mo = t.face ? faces.map(([n, d]) => [n, fitDelta(T, d)]).filter((x) => x[1]) : []; if (t.id === 'tongue') { for (let i = 0; i < T.n; i++) { Q[i * 3 + 1] -= 0.09; Q[i * 3 + 2] -= 0.16; } for (const [, d] of mo) for (let i = 0; i < T.n; i++) { const o = i * 3 + 1; if (d[o] < 0) d[o] *= 1.3; } } parts.push({ mat: t.mat, t, name: t.id, g: H.geo({ P: Q, Nn: n3, y0, map: T.map, uv: T.uv, ix: t.half ? halfOf(T, Q, at0(B, P), t.half) : T.ix, si, sw, morphs: mo }) });
    }
    let spots; parts.push(...made); { const q = parts.find((x) => x.name === 'teeth'), g0 = new T3.SphereGeometry(1, 20, 14), b = new T3.Box3().setFromBufferAttribute(q.g.attributes.position), c = b.getCenter(new V3()), n = g0.attributes.position.count, hd = B.bones.findIndex((x) => x.n === 'head'); g0.scale((b.max.x - b.min.x) * 0.56, (b.max.y - b.min.y) * 0.62, (b.max.z - b.min.z) * 0.5); g0.translate(c.x, c.y, c.z); const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = hd; sw[i * 4] = 255; } g0.setAttribute('skinIndex', new T3.BufferAttribute(si, 4)); g0.setAttribute('skinWeight', new T3.BufferAttribute(sw, 4, true)); parts.push({ name: 'mouthInside', mat: () => new T3.MeshBasicMaterial({ color: '#260b0a', side: T3.BackSide }), g: g0 }); } // মুখের ভেতরের অন্ধকার
    { const hb = B.bones.findIndex((b) => b.n === 'head'), fa = B.bones.findIndex((b) => b.n === 'lowerarm_l'), hd = at[hb], ha = at[B.bones.findIndex((b) => b.n === 'hand_l')], el = at[fa], X = []; let w = 0, wr = 0, n = 0; for (let i = 0; i < H.BODY; i++) { const v = new V3(P[i * 3] * U, (P[i * 3 + 1] - y0) * U, P[i * 3 + 2] * U); if (B.si[i * 4] === hb && B.sw[i * 4] > 200 && v.x > 0) { X.push(v); w = Math.max(w, v.x); } const d = ha.clone().sub(el), t = v.clone().sub(el).dot(d) / d.lengthSq(); if (v.x > 0 && t > 0.88 && t < 0.98) { const r = v.clone().sub(el).addScaledVector(d, -t).length(); if (r < 0.06) { wr += r; n++; } } } const ear = X.filter((v) => v.x > w * 0.93), lo = ear.reduce((a, v) => (v.y < a.y ? v : a), ear[0]), c = ear.reduce((a, v) => a.add(v), new V3()).multiplyScalar(1 / ear.length); spots = { ear: { x: w * 0.85, z: c.z - hd.z }, lobe: { x: lo.x, y: lo.y - hd.y, z: lo.z - hd.z }, wrist: n ? wr / n : 0.027, size: Math.max(0.6, (lids.l.x - lids.r.x) / 0.062) }; }
    return { parts, at, lids, tall: (y1 - y0) * U, y, P, y0, spots };
  };
  // এক ফাইলে শার্ট আর প্যান্ট দুটোই থাকলে জোড়া-না-লাগা টুকরো ধরে শুধু উপর (১) বা নিচ (-১)
  const halfOf = (T, Q, wy, side) => { if (!T.comp) { const f = Int32Array.from({ length: T.n }, (_, i) => i), root = (i) => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }; for (let i = 0; i < T.ix.length; i += 3) { const a = root(T.map[T.ix[i]]); for (const k of [1, 2]) { const b = root(T.map[T.ix[i + k]]); if (a !== b) f[b] = a; } } T.comp = f.map((_, i) => root(i)); } const s = new Map(); for (let i = 0; i < T.n; i++) { const e = s.get(T.comp[i]) || [0, 0]; e[0] += Q[i * 3 + 1]; e[1]++; s.set(T.comp[i], e); } const O = []; for (let i = 0; i < T.ix.length; i += 3) { const e = s.get(T.comp[T.map[T.ix[i]]]); if ((e[0] / e[1] - wy) * side > 0) O.push(T.ix[i], T.ix[i + 1], T.ix[i + 2]); } return O; };
  const hex = (c) => new T3.Color(c), tint = (id, col, most = 3) => { const m = (H.file('tex.json') || {})[id] || [0.5, 0.5, 0.5], c = hex(col); return new T3.Color(cl(c.r / m[0], 0, most), cl(c.g / m[1], 0, most), cl(c.b / m[2], 0, most)); };
  H.tint = tint;
  const dress = (p, G) => {
    const B = H.file('body.bin'), scene = new T3.Group(), bones = [], add = (n, par, v) => { const b = new T3.Bone(); b.name = n; bones.push(b); const o = par < 0 ? new V3() : bones[par].userData.at; b.userData.at = v; b.position.copy(v).sub(o); if (par < 0) scene.add(b); else bones[par].add(b); };
    B.bones.forEach((b, i) => add(b.n, b.p, G.at[i])); const hd = B.bones.findIndex((b) => b.n === 'head'); add('eye_l', hd, G.lids.l); add('eye_r', hd, G.lids.r); scene.updateMatrixWorld(true); const sk = new T3.Skeleton(bones), made = {}, sid = H.skinOf(p), stex = H.file(sid + '.webp');
    const M = (k) => made[k] || (made[k] = k === 'skin' ? new T3.MeshPhysicalMaterial({ map: stex, bumpMap: stex, bumpScale: 0.6, color: tint(sid, p.skin).multiplyScalar(1.12), roughness: 0.56, sheen: 0.35, sheenRoughness: 0.5, sheenColor: hex(p.skin).lerp(hex('#c0503a'), 0.5), specularIntensity: 0.55 }) : k === 'eye' ? new T3.MeshPhysicalMaterial({ map: H.file('eye.webp'), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, color: '#f1ece8', alphaTest: 0.5 }) : k === 'teeth' ? new T3.MeshStandardMaterial({ map: H.file('teeth.webp'), roughness: 0.3, color: '#d3cabb' }) : k === 'tongue' ? new T3.MeshStandardMaterial({ map: H.file('tongue.webp'), roughness: 0.55, color: '#8f4f4a' }) : new T3.MeshStandardMaterial({ map: H.file('lashes.webp'), color: '#120d0b', alphaTest: 0.2, alphaToCoverage: true, side: T3.DoubleSide, roughness: 0.8 }));
    for (const q of G.parts) { const mat = typeof q.mat === 'function' ? q.mat(p) : q.t && q.t.look ? q.t.look(p) : M(q.mat), m = new T3.SkinnedMesh(q.g, mat); m.name = q.name; mat.userData.keepLook = true; if (q.g.morphAttributes.position) { m.morphTargetDictionary = {}; m.morphTargetInfluences = q.g.morphAttributes.position.map((a, i) => { m.morphTargetDictionary[a.name] = i; return 0; }); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = true; m.bind(sk, new T3.Matrix4()); scene.add(m); }
    for (const b of bones) delete b.userData.at; return { scene, clips: [], faces: new Map(), human: true, k: 1.65 / 1.7, tall: G.tall, spots: G.spots };
  };
  // আসল মানুষের রূপ কার চলে: শুধু মানুষ (রাক্ষস, পাখি, রোবট নয়)
  H.on = (p) => p.look === 'real' && !p.src && (!p.race || p.race === 'human');
  H.build = (par, p) => { if (!H.ready(p)) { H.miss++; H.want(p); return null; } const m = H.make(p), r = B3.driveModel(p, m); if (H.gear) H.gear(r, m.scene, p, m.spots); r.userData.seed = B3.charSeed(par); r.userData.apply({ ...B3.POSE0 }, { ...B3.FACE0 }, 0, 0); return r; };
  H.wear = H.wear || (() => ({ files: [], things: [] }));
})(window.B3);
