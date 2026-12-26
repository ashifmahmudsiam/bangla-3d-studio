/* glb.js: স্টুডিওর যেকোনো চরিত্রকে একটা .glb ফাইল বানায় (B3.charGLB), যেন Blender, Unity, Godot বা অন্য যেকোনো 3D প্রোগ্রামে চলে।
   ফাইলের ভেতরে: একটাই শরীর, হাড় (Hips, LeftArm...), নড়াচড়া (CLIPS), ঠোঁট আর পলকের morph (jawOpen, viseme_aa, eyeBlinkLeft...), রং আর ছবি। বাইরে আলাদা কোনো ছবি লাগে না।
   শুধু buildCharacter এর তৈরি জিনিস পড়ে, তাই নতুন চরিত্র বা পোশাক যোগ করলে এখানে কিছু বদলাতে হয় না। */
(function (B3) {
  'use strict';
  const T3 = THREE, V3 = T3.Vector3, M4 = T3.Matrix4, FPS = 20, CALM = { b: 0, lx: 0, ly: 0, lid: 1, sway: 0, turn: 0, tilt: 0, shift: 0 }, OPEN = { o: 1, w: 0, c: 0, f: 0, on: 1 };
  const NAMES = { hips: 'Hips', spine: 'Spine', head: 'Head', handL: 'LeftHand', handR: 'RightHand', itemL: 'PropL', itemR: 'PropR' };
  const RIG = { aL: 'LeftArm', aR: 'RightArm', eL: 'LeftForeArm', eR: 'RightForeArm', lL: 'LeftUpLeg', lR: 'RightUpLeg', kL: 'LeftLeg', kR: 'RightLeg', fL: 'LeftFoot', fR: 'RightFoot', tail: 'Tail', wingL: 'WingL', wingR: 'WingR' };
  // ফাইলে কোন কোন নড়াচড়া থাকবে: [নাম, অ্যাকশন, কত সেকেন্ড]। walk আর run আলাদা, কারণ ওগুলো পায়ের হিসাব থেকে আসে
  const CLIPS = [['Idle', '', 6], ['Walk', 'walk'], ['Run', 'run'], ['Talk', 'talk', 4], ['Wave', 'wave', 3], ['Salam', 'salam', 3], ['Namaskar', 'namaskar', 3], ['Point', 'point', 3], ['Clap', 'clap', 2], ['Cheer', 'cheer', 2], ['Jump', 'jump', 2], ['Dance', 'dance', 4], ['Sit', 'sit', 3], ['Think', 'think', 3], ['Laugh', 'laugh', 3], ['Cry', 'cry', 3], ['Angry', 'angry', 3], ['Yes', 'yes', 2], ['No', 'no', 2]];
  // মুখের morph: [নাম, হাঁ কতটা, চওড়া কতটা]
  const LIPM = new T3.MeshStandardMaterial({ roughness: 0.5, side: T3.DoubleSide });
  const LIDS = ['eyeBlinkLeft', 'eyeBlinkRight'], MOUTH = [['jawOpen', 1, 1], ['viseme_aa', 1, 1], ['viseme_O', 0.75, 0.62], ['viseme_U', 0.4, 0.48], ['viseme_E', 0.5, 1.12], ['viseme_I', 0.28, 1.15]], BASE = { E: LIDS, M: MOUTH.map((m) => m[0]) };
  /* "সিনেমা" রূপে বাড়তি মুখের ভাব, ARKit এর নামে: [নাম, কোন ঘরের মান, পাশ (১ বাঁ, -১ ডান, ০ দুটোই), দল]। অন্য অ্যাপ আর js/human/real.js এই নামেই চেনে */
  const pair = (n, f, g) => [[n + 'Left', f, 1, g], [n + 'Right', f, -1, g]], MORE = [...pair('eyeWide', { eo: 1.25 }, 'E'), ...pair('browDown', { ba: 1 }, 'E'), ['browInnerUp', { ba: -1 }, 0, 'E'], ...pair('browOuterUp', { by: 1 }, 'E'), ...pair('mouthSmile', { s: 1 }, 'M'), ...pair('mouthFrown', { s: -1 }, 'M'), ...pair('mouthUpperUp', { ul: 1 }, 'M'), ...pair('mouthLowerDown', { ll: 1 }, 'M'), ...pair('mouthPress', { pr: 1 }, 'M'), ['mouthPucker', { mw: -1 }, 0, 'M'], ['mouthFunnel', { fn: 1 }, 0, 'M'], ...pair('mouthStretch', { mw: 1 }, 'M'), ['viseme_PP', null, 0, 'M', { o: 0, w: 0, c: 1, f: 0, on: 1 }], ['viseme_FF', null, 0, 'M', { o: 0.1, w: 0, c: 0, f: 1, on: 1 }]];
  // নড়াচড়ার সাথে মুখের ভাব: ফাইলে হাসলে মুখও হাসে
  const SHOW = { Laugh: { mouthSmileLeft: 1, mouthSmileRight: 1, jawOpen: 0.35 }, Cry: { mouthFrownLeft: 1, mouthFrownRight: 1, browInnerUp: 1 }, Angry: { browDownLeft: 1, browDownRight: 1, mouthPressLeft: 0.5, mouthPressRight: 0.5 }, Cheer: { mouthSmileLeft: 1, mouthSmileRight: 1 }, Dance: { mouthSmileLeft: 0.8, mouthSmileRight: 0.8 } };

  /* ---------- জ্যামিতি জমানো: এক রকম ম্যাটেরিয়াল এক জায়গায় ---------- */
  class Prim { // morph: 'E' চোখ, 'M' মুখ, বা ''
    constructor(morph, GROUPS = BASE) { this.p = []; this.n = []; this.u = []; this.j = []; this.w = []; this.i = []; this.m = morph ? GROUPS[morph].map(() => []) : null; this.map = new Map(); }
    add(p, n, u, j, w, d, id) { // id: morph সহ বিন্দুও একই হলে একবারই
      const r = (v, k) => Math.round(v * k), key = [r(p.x, 2e4), r(p.y, 2e4), r(p.z, 2e4), r(n.x, 60), r(n.y, 60), r(n.z, 60), r(u[0], 4096), r(u[1], 4096), j, id].join(); let i = d && id === undefined ? undefined : this.map.get(key);
      if (i === undefined) { i = this.p.length / 3; this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u[0], u[1]); this.j.push(...j); this.w.push(...w); if (this.m) this.m.forEach((a, k) => { const q = d && d[k]; a.push(q ? q.x : 0, q ? q.y : 0, q ? q.z : 0); }); if (!d || id !== undefined) this.map.set(key, i); } return i;
    }
  }

  /* ---------- ত্বকের ওজন: লুঙ্গি-শাড়ির প্রতিটা বিন্দু কোন হাড়ের সাথে কতটা নড়ে, কয়েকটা ভঙ্গি দেখে মাপা ---------- */
  const fitWeights = (A, b, n) => { // A[k][bone] = হাড় ধরে নড়লে কোথায়, b[k] = আসলে কোথায়; ওজন ধনাত্মক, যোগফল ১
    const H = Array.from({ length: n }, () => new Float64Array(n)), g = new Float64Array(n); for (let k = 0; k < b.length; k++) for (let i = 0; i < n; i++) { g[i] += A[k][i].dot(b[k]); for (let j = 0; j < n; j++) H[i][j] += A[k][i].dot(A[k][j]); }
    const w = new Float64Array(n).fill(1 / n), grad = (i) => { let s = -g[i]; for (let j = 0; j < n; j++) s += H[i][j] * w[j]; return s; };
    for (let it = 0; it < 40; it++) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const c = H[i][i] + H[j][j] - 2 * H[i][j]; if (c < 1e-9) continue; const s = B3.clamp((grad(j) - grad(i)) / c, -w[i], w[j]); w[i] += s; w[j] -= s; }
    return w;
  };
  const top4 = (w, ids) => { // glTF এ এক বিন্দুতে সর্বোচ্চ ৪টা হাড়, ওজন ০-২৫৫
    const L = [...w].map((v, i) => [v, ids[i]]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = L.reduce((x, q) => x + q[0], 0) || 1, W = L.map((q) => Math.round(q[0] / s * 255)); W[0] += 255 - W.reduce((a, b) => a + b, 0); while (W.length < 4) { W.push(0); L.push([0, 0]); } return [L.map((q, i) => (W[i] ? q[1] : 0)), W];
  };

  /* ---------- মুখ: আঁকা ছবিকে নড়ার মতো জ্যামিতি বানানো ----------
     ছবিটা হাঁ-করা মুখ আর খোলা চোখ নিয়ে আঁকা হয়। clip() ধরে জানা যায় হাঁ আর চোখের ফাঁক ঠিক কোথায়;
     ঠোঁট বন্ধ মানে ফাঁকটা চেপে এক রেখা, পলক মানে চোখের ফাঁকটা নিচে চেপে এক রেখা। */
  const paintFace = (body, cv) => {
    const x = cv.getContext('2d'), clip = x.clip, holes = [], W = cv.width, H = cv.height;
    x.clip = function (...a) { if (!a.length) { const h = { t: new Float32Array(W).fill(-1), b: new Float32Array(W).fill(-1), x0: W, x1: 0, y0: H, y1: 0 }; const box = (y, i) => { if (h.t[i] < 0) h.t[i] = y; h.b[i] = y + 1; h.x0 = Math.min(h.x0, i); h.x1 = Math.max(h.x1, i + 1); h.y0 = Math.min(h.y0, y); h.y1 = Math.max(h.y1, y + 1); }; for (let i = 0; i < W; i++) for (let y = 0; y < H; y++) if (x.isPointInPath(i + 0.5, y + 0.5)) box(y, i); if (h.x1 > h.x0) { const t = h.t.slice(), q = h.b.slice(); for (let i = h.x0; i < h.x1; i++) for (let k = Math.max(h.x0, i - 3); k <= Math.min(h.x1 - 1, i + 3); k++) if (t[k] >= 0) { h.t[i] = Math.min(h.t[i] < 0 ? H : h.t[i], t[k]); h.b[i] = Math.max(h.b[i], q[k]); } holes.push(h); } } return clip.apply(this, a); };
    try { body.userData.apply({ ...B3.POSE0 }, { ...B3.FACE0, s: 0.3 }, 0, 0); body.userData.apply({ ...B3.POSE0 }, { ...B3.FACE0 }, OPEN, 0); } finally { delete x.clip; }
    return holes;
  };
  // ছবির (u, v) বিন্দু মুখের গায়ে ঠিক কোথায়
  const surface = (mesh, M) => {
    const g = mesh.geometry, P = g.attributes.position, U = g.attributes.uv, I = g.index ? g.index.array : [...Array(P.count).keys()], N = 40, bins = new Map(), T = [];
    for (let k = 0; k < I.length; k += 3) { const q = [I[k], I[k + 1], I[k + 2]], u = q.map((i) => [U.getX(i), U.getY(i)]), p = q.map((i) => new V3().fromBufferAttribute(P, i).applyMatrix4(M)), d = (u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1]); if (Math.abs(d) < 1e-10) continue; const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(), t = T.push({ u, p, d, n }) - 1; const lo = (a) => Math.floor(Math.min(u[0][a], u[1][a], u[2][a]) * N), hi = (a) => Math.floor(Math.max(u[0][a], u[1][a], u[2][a]) * N); for (let a = lo(0); a <= hi(0); a++) for (let b = lo(1); b <= hi(1); b++) { const key = a * 1000 + b; if (!bins.has(key)) bins.set(key, []); bins.get(key).push(t); } }
    return (u, v) => { let best = null; for (const t of bins.get(Math.floor(u * N) * 1000 + Math.floor(v * N)) || []) { const { u: q, p, d, n } = T[t], a = ((u - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (v - q[0][1])) / d, b = ((q[1][0] - q[0][0]) * (v - q[0][1]) - (u - q[0][0]) * (q[1][1] - q[0][1])) / d; if (a < -1e-3 || b < -1e-3 || a + b > 1.001) continue; const s = p[0].clone().multiplyScalar(1 - a - b).addScaledVector(p[1], a).addScaledVector(p[2], b); if (!best || s.z > best.p.z) best = { p: s, n }; } return best; };
  };

  /* ---------- বাইট জোড়া ---------- */
  const png = (cv) => new Promise((ok, no) => cv.toBlob((b) => (b ? b.arrayBuffer().then((a) => ok(new Uint8Array(a)), no) : no(new Error('png'))), 'image/png'));
  const copy = (img, fn) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); if (fn) fn(x); return c; };
  class Pack {
    constructor() { this.parts = []; this.len = 0; this.views = []; this.acc = []; }
    raw(bytes, target) { const pad = (4 - this.len % 4) % 4; if (pad) { this.parts.push(new Uint8Array(pad)); this.len += pad; } const v = { buffer: 0, byteOffset: this.len, byteLength: bytes.byteLength }; if (target) v.target = target; this.parts.push(bytes); this.len += bytes.byteLength; return this.views.push(v) - 1; }
    data(arr, type, o = {}) { const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type], c = { Float32Array: 5126, Uint32Array: 5125, Uint16Array: 5123, Uint8Array: 5121 }[arr.constructor.name], a = { bufferView: this.raw(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), o.target), componentType: c, count: arr.length / n, type }; if (o.norm) a.normalized = true; if (o.range) { a.min = Array(n).fill(Infinity); a.max = Array(n).fill(-Infinity); for (let i = 0; i < arr.length; i++) { const k = i % n; if (arr[i] < a.min[k]) a.min[k] = arr[i]; if (arr[i] > a.max[k]) a.max[k] = arr[i]; } } return this.acc.push(a) - 1; }
    glb(json) {
      json.buffers = [{ byteLength: this.len }]; json.bufferViews = this.views; json.accessors = this.acc; let j = new TextEncoder().encode(JSON.stringify(json)); const jp = (4 - j.length % 4) % 4, bp = (4 - this.len % 4) % 4, head = new DataView(new ArrayBuffer(20)), h2 = new DataView(new ArrayBuffer(8)); json.buffers[0].byteLength = this.len;
      head.setUint32(0, 0x46546c67, true); head.setUint32(4, 2, true); head.setUint32(8, 28 + j.length + jp + this.len + bp, true); head.setUint32(12, j.length + jp, true); head.setUint32(16, 0x4e4f534a, true); h2.setUint32(0, this.len + bp, true); h2.setUint32(4, 0x004e4942, true);
      return new Blob([head.buffer, j, new Uint8Array(jp).fill(32), h2.buffer, ...this.parts, new Uint8Array(bp)], { type: 'model/gltf-binary' });
    }
  }

  /* ---------- পুরো কাজ ---------- */
  B3.charGLB = async (p, name = 'Character') => {
    { const q = { ...B3.CHAR_DEF, ...p }; if (B3.Human && B3.Human.glb && B3.Human.on(q)) return B3.Human.glb(q, name); } // আসল মানুষ: js/human/out.js
    const life = B3.lifeAt, root = B3.buildCharacter(p), U = root.userData; let job;
    try { B3.lifeAt = () => CALM; job = read(root, U, p, name, (f) => { B3.lifeAt = f ? (...a) => ({ ...life(...a), lid: 1, lx: 0, ly: 0 }) : () => CALM; }); } finally { B3.lifeAt = life; }
    try { return await job(); } finally { B3.K.dispose(root); }
  };

  function read(root, U, p, name, setLife) { // এক দমে চলে (await নেই), কারণ lifeAt সাময়িক বদলানো থাকে
    const rest = () => { U.apply({ ...B3.POSE0 }, { ...B3.FACE0 }, 0, 0); root.updateMatrixWorld(true); }; rest();
    const GROUPS = U.film ? { E: BASE.E.concat(MORE.filter((m) => m[3] === 'E').map((m) => m[0])), M: BASE.M.concat(MORE.filter((m) => m[3] === 'M').map((m) => m[0])) } : BASE;
    /* হাড় */
    const byObj = new Map(), bones = []; for (const [k, n] of Object.entries(RIG)) if (U.rig[k] && U.rig[k].isObject3D) byObj.set(U.rig[k], n);
    root.traverse((o) => { const n = byObj.get(o) || (o.userData.live && NAMES[o.name]) || (o === root ? 'Root' : ''); if (n && !bones.some((b) => b.n === n)) bones.push({ n, o, i: bones.length }); });
    const boneOf = new Map(bones.map((b) => [b.o, b])), above = (o) => { for (let x = o; x; x = x.parent) if (boneOf.has(x)) return boneOf.get(x); return bones[0]; };
    for (const b of bones) { b.up = b.o === root ? null : above(b.o.parent); b.at = new V3().setFromMatrixPosition(b.o.matrixWorld); b.inv = b.o.matrixWorld.clone().invert(); b.T = new M4().makeTranslation(b.at.x, b.at.y, b.at.z); b.fix = b.inv.clone().multiply(b.T); }
    const move = (b) => b.o.matrixWorld.clone().multiply(b.inv); // বিশ্রামের জায়গা থেকে এখন কোথায়
    /* মুখের ছবি */
    const head = bones.find((b) => b.n === 'Head').o; let face = null; root.traverse((o) => { if (o.isMesh && o.visible && o.userData.ownMat && o.material.polygonOffset && o.material.map && above(o).o === head) face = o; });
    const holes = face ? paintFace(root, face.material.map.image) : []; const mouthHole = holes.pop(), eyeHoles = holes.slice(-2).filter((h) => h.y1 < (mouthHole ? mouthHole.y0 : 0)); const faceImg = face && copy(face.material.map.image);
    // ভুরু ঠিক কোথায়: ভুরু উঁচু করে আবার আঁকলে যে কালো বিন্দু সরে যায়। পলক পড়লে ভুরু যেন চোখের পাতায় টেনে না আসে
    const browAt = (() => { if (!eyeHoles.length) return () => 0; const W = faceImg.width, H = faceImg.height, get = (c) => c.getContext('2d').getImageData(0, 0, W, H).data, a = get(faceImg); U.apply({ ...B3.POSE0 }, { ...B3.FACE0, by: 3 }, 0, 0); const b = get(face.material.map.image), lum = (d, i) => 765 - (765 - d[i] - d[i + 1] - d[i + 2]) * d[i + 3] / 255; rest(); return (x, y0, y1) => { for (let y = Math.floor(y1); y >= y0; y--) { const i = (y * W + x) * 4; if (lum(b, i) - lum(a, i) > 9) return y + 1; } return 0; }; })();
    /* গোলগাল ধাঁচের চোখ আলাদা জিনিস: কোনগুলো পলকে চ্যাপ্টা হয় */
    root.updateMatrixWorld(true); const eyes = head.children.filter((o) => o.userData.live && !boneOf.has(o) && o.visible), was = eyes.map((o) => o.scale.y); U.apply({ ...B3.POSE0 }, { ...B3.FACE0, eo: 0.5 }, 0, 0); const lids = eyes.filter((o, i) => Math.abs(o.scale.y - was[i]) > 0.2);
    U.apply({ ...B3.POSE0 }, { ...B3.FACE0, eo: 0.05 }, 0, 0); const shuts = new Map(head.children.filter((o) => o.userData.live && !boneOf.has(o) && o.visible && !eyes.includes(o)).map((o) => [o, o.scale.y])); lids.shut = shuts.size > 0; rest(); for (const [o, y] of shuts) { o.visible = true; o.scale.y = y; lids.push(o); } // বন্ধ চোখের দাগ: এমনিতে মাথার ভেতরে লুকানো
    const lidOf = (o) => { for (let x = o; x; x = x.parent) if (lids.includes(x)) return x; return null; };

    /* ম্যাটেরিয়াল: এক রঙের সবকিছু ছোট একটা রঙের পাতা থেকে রং নেয় */
    const prims = new Map(), swatch = new Map(), hex = new T3.Color(), sw = (c) => { const k = c.getHexString(); if (!swatch.has(k)) swatch.set(k, swatch.size); return swatch.get(k); };
    const prim = (m, morph) => { const solid = !m.map && !m.transparent && !(m.emissiveIntensity > 0 && m.emissive.getHex()), key = morph + (solid ? [Math.round(m.roughness * 10), Math.round(m.metalness * 10), m.side === T3.DoubleSide].join() : m.uuid); if (!prims.has(key)) prims.set(key, Object.assign(new Prim(morph, GROUPS), { mat: m, solid, morph })); return prims.get(key); };
    /* "সিনেমা" রূপ: চোখের পাতা, ঠোঁট আর চোয়াল আসল জালে নড়ে; প্রতিটা ভাব বসিয়ে মাপা, তারপর morph */
    const vert = (m, i, o) => { const P = m.geometry.attributes.position; o.fromBufferAttribute(P, i); const I = m.morphTargetInfluences, A = m.geometry.morphAttributes.position; if (I && A) I.forEach((w, k) => { if (w && A[k]) { o.x += A[k].getX(i) * w; o.y += A[k].getY(i) * w; o.z += A[k].getZ(i) * w; } }); return o; };
    const film = new Map(); if (U.film) {
      const ms = []; head.traverse((o) => { if (o.isMesh && o !== face && above(o).o === head) ms.push(o); }); root.updateMatrixWorld(true); const H0 = head.matrixWorld.clone(), q = new V3(), snap = () => { root.updateMatrixWorld(true); const back = H0.clone().multiply(head.matrixWorld.clone().invert()); return ms.map((m) => { const M = back.clone().multiply(m.matrixWorld), n = m.geometry.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) vert(m, i, q).applyMatrix4(M).toArray(a, i * 3); return a; }); }, at = (f, l) => { U.apply({ ...B3.POSE0 }, { ...B3.FACE0, ...f }, l || 0, 0); return snap(); };
      const base = at({}), S = { E: [at({ wl: 1 }), at({ wk: 1 })], M: MOUTH.map(([, o, k]) => at({}, { o, w: B3.clamp(k < 1 ? (k - 1) / 0.42 : (k - 1) / 0.16, -1, 1), c: 0, f: 0, on: 1 })) }, more = { E: [], M: [] }; for (const [, f, side, g, l] of MORE) more[g].push([at(f || {}, l), side]); const inv = H0.clone().invert(), hw = ms.map((m, j) => { const n = base[j].length / 3, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = q.fromArray(base[j], i * 3).applyMatrix4(inv).x; return x; }); rest();
      ms.forEach((m, j) => { const far = Object.fromEntries(['E', 'M'].map((g) => [g, [...S[g], ...more[g].map((s) => s[0])].reduce((a, s) => s[j].reduce((b, x, i) => Math.max(b, Math.abs(x - base[j][i])), a), 0)])); // যে দলে বেশি নড়ে (কথার সময় ভ্রুও একটু ওঠে, তবু সে চোখের দলে)
        for (const g of far.E > far.M ? 'E' : 'M') if (far[g] > 2e-4) { film.set(m, { g, d: [...S[g].map((s) => s[j].map((x, i) => x - base[j][i])), ...more[g].map(([s, side]) => s[j].map((x, i) => (x - base[j][i]) * (side ? B3.smooth(0.5 + side * hw[j][Math.floor(i / 3)] / 0.06) : 1)))] }); break; } });
    }
    const v = new V3(), nn = new V3(), pushMesh = (m) => {
      if (m === face || m.material.isMeshBasicMaterial) return; const FL = film.get(m), LP = m.userData.lips; if (LP) m.userData.paint(); const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, C = LP ? g.attributes.flat : m.material.vertexColors && g.attributes.color, B = above(m), lid = lidOf(m); let M = m.matrixWorld; const out = prim(LP ? LIPM : m.material, lid ? 'E' : FL ? FL.g : ''), NM = new T3.Matrix3().getNormalMatrix(M), flip = M.determinant() < 0, map = LP ? null : m.material.map; if (map) map.updateMatrix();
      const J = [B.i, 0, 0, 0], W1 = [255, 0, 0, 0]; let fit = null; if (m.userData.deform) fit = skirtFit(m, B);
      let L = null; if (lid) { const sh = shuts.has(lid), o = lid.scale.y, z = lid.position.z; lid.scale.y = sh ? o : lids.shut ? 0.02 : 0.06; if (!sh && lids.shut) lid.position.z -= 0.05; root.updateMatrixWorld(true); L = m.matrixWorld.clone(); if (sh) { lid.scale.y = 0.02; lid.position.z = z - 0.05; root.updateMatrixWorld(true); M = m.matrixWorld.clone(); } lid.scale.y = o; lid.position.z = z; root.updateMatrixWorld(true); }
      const slot = lid ? (new V3().setFromMatrixPosition(lid.matrixWorld).x > 0 ? 0 : 1) : 0, idx = g.index ? g.index.array : null, n = idx ? idx.length : P.count, ids = new Array(3), s2 = new T3.Vector2();
      for (let k = 0; k < n; k += 3) { for (let c = 0; c < 3; c++) {
        const i = idx ? idx[k + c] : k + c, c0 = idx ? idx[k] : k; vert(m, i, v).applyMatrix4(M); nn.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); let u = [0, 0];
        if (out.solid) { hex.copy(m.material.color); if (C) { hex.r *= C.getX(c0); hex.g *= C.getY(c0); hex.b *= C.getZ(c0); if (U.film) { const z = (x) => Math.round(Math.min(1, x) * 48) / 48; hex.setRGB(z(hex.r), z(hex.g), z(hex.b)); } } u = [sw(hex), -1]; } else if (map && UV) { s2.set(UV.getX(i), UV.getY(i)).applyMatrix3(map.matrix); u = [s2.x, 1 - s2.y]; }
        let d = null; if (lid) { d = []; d[slot] = new V3().fromBufferAttribute(P, i).applyMatrix4(L).sub(v); }
        if (FL) d = FL.d.map((a) => new V3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]));
        ids[c] = out.add(v, nn, u, fit ? fit[i][0] : J, fit ? fit[i][1] : W1, d, FL ? m.id + ':' + i : undefined);
      } if (flip) ids.reverse(); if (ids[0] !== ids[1] && ids[1] !== ids[2] && ids[0] !== ids[2]) out.i.push(...ids); }
    };
    function skirtFit(m, B) {
      const S = ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'].map((n) => bones.find((b) => b.n === n)), P = m.geometry.attributes.position, at = () => Array.from({ length: P.count }, (_, i) => new V3().fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)), R = at(), A = R.map(() => []), T = R.map(() => []);
      for (const q of [{ Lf: 0.5, Rf: -0.4, Rk: 0.3 }, { Lf: -0.4, Rf: 0.5, Lk: 0.3 }, { Lf: 0.6, Rf: 0.1, Lk: 0.9 }, { Lf: 0.1, Rf: 0.6, Rk: 0.9 }, { Lo: 0.3, Ro: 0.3 }, { Lf: 1.4, Rf: 1.4, Lk: 1.35, Rk: 1.35 }]) { U.apply({ ...B3.POSE0, ...q }, { ...B3.FACE0 }, 0, 0); root.updateMatrixWorld(true); const Mx = S.map(move); at().forEach((x, i) => { T[i].push(x); A[i].push(Mx.map((k) => R[i].clone().applyMatrix4(k))); }); }
      rest(); return R.map((_, i) => top4(fitWeights(A[i], T[i], 5), S.map((b) => b.i)));
    }
    root.traverse((o) => { if (o.userData.inner) for (const x of o.userData.inner) x.visible = true; }); const list = []; root.traverse((o) => { let on = o.isMesh; for (let x = o; on && x; x = x.parent) if (!x.visible) on = false; if (on) list.push(o); }); list.forEach(pushMesh);
    /* মুখ: পেছনের ছবি (মুখ-চোখের ঘর ফাঁকা) + নড়ার মতো টুকরো */
    if (face) {
      const cv = face.material.map.image, W = cv.width, H = cv.height, F = surface(face, face.matrixWorld), S = head.getWorldScale(new V3()).x, J = [above(face).i, 0, 0, 0], W1 = [255, 0, 0, 0], unit = H / 100, rects = [], pt = (x, y, lift) => { const s = F(B3.clamp(x / W, 0.001, 0.999), B3.clamp(1 - y / H, 0.001, 0.999)); return s && { p: s.p.clone().addScaledVector(s.n, lift * S), n: s.n }; };
      const piece = (h, eye, slot) => {
        const lash0 = unit * (eye ? 3.2 : 4), lip = unit * (eye ? 1.2 : 4), padX = (h.x1 - h.x0) * (eye ? 0.32 : 0.2), X0 = Math.max(1, h.x0 - padX), X1 = Math.min(W - 1, h.x1 + padX), Y0 = Math.max(1, h.y0 - lash0 - unit * (eye ? 0.6 : 2)), Y1 = Math.min(H - 1, h.y1 + lip + unit * (eye ? 2 : 3)), nx = 26, cx = (h.x0 + h.x1) / 2, hw = (h.x1 - h.x0) / 2; rects.push([X0, Y0, X1, Y1]);
        const out = prim(face.material, eye ? 'E' : 'M'), grid = [], xs = [X0, (X0 + h.x0) / 2]; for (let i = 0; i <= nx; i++) xs.push(h.x0 + (h.x1 - h.x0) * i / nx); xs.push((X1 + h.x1) / 2, X1);
        const cm = Math.round(cx), mid0 = h.t[cm] + (h.b[cm] - h.t[cm]) * 0.24, side = mid0 - unit * 3.6; // ঠোঁট বন্ধ থাকলে যে রেখা
        const wide = (x, k) => { const a = (x - cx) / hw, e = Math.abs(a), E = (X1 - cx) / hw; return cx + Math.sign(a) * hw * (e <= 1 ? e * k : k + (e - 1) / Math.max(0.01, E - 1) * (E - k)); };
        for (const x of xs) { const c = B3.clamp(Math.round(x), h.x0, h.x1 - 1), has = x > h.x0 && x < h.x1 && h.t[c] >= 0, near = x <= h.x0 ? h.x0 : h.x1 - 1, t = has || !eye ? h.t[c] : (h.t[near] + h.b[near]) / 2, b = has || !eye ? h.b[c] : t, bow = Math.max(0, 1 - ((x - cx) / hw) ** 2), shut = eye ? b - (b - t) * 0.06 : side + (mid0 - side) * bow, br = eye ? browAt(c, Y0 - unit, t - lash0 * 0.35) : 0, lash = br ? Math.max(lash0 * 0.3, Math.min(lash0, t - br - unit * 0.7)) : lash0, YB = br ? Math.max(Y0, Math.min(br + unit * 0.3, t - lash - 0.5)) : Y0;
          const rows = [Y0, YB > Y0 ? YB : (Y0 + t - lash) / 2, t - lash, t - lash / 2, t, t + (b - t) / 3, t + (b - t) * 2 / 3, b, b + lip / 2, b + lip, (b + lip + Y1) / 2, Y1], go = (y, o) => { const t2 = shut + (t - shut) * o, b2 = shut + (b - shut) * o; if (y <= YB) return y; if (y <= t - lash) return YB + (y - YB) * (t2 - lash - YB) / Math.max(0.5, t - lash - YB); if (y <= t) return y + t2 - t; if (y <= b) return t2 + (b > t ? (y - t) / (b - t) : 0) * (b2 - t2); if (y <= b + lip) return y + b2 - b; return Y1 - (Y1 - y) * (Y1 - b2 - lip) / Math.max(1, Y1 - b - lip); };
          grid.push(rows.map((y) => { const a = pt(x, go(y, eye ? 1 : 0), 0.0045); if (!a) return -1; const d = []; if (eye) { const q = pt(x, go(y, 0), 0.006); if (q) d[slot] = q.p.sub(a.p); } else MOUTH.forEach(([, o, k], i) => { const q = pt(wide(x, k), go(y, o), 0.0045); if (q) d[i] = q.p.sub(a.p); }); return out.add(a.p, a.n, [x / W, y / H], J, W1, d); })); }
        for (let i = 0; i + 1 < grid.length; i++) for (let j = 0; j < 11; j++) { const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j], d = grid[i + 1][j + 1]; if (a < 0 || b < 0 || c < 0 || d < 0) continue; out.i.push(a, b, c, c, b, d); }
      };
      const mid = (h) => { const s = F((h.x0 + h.x1) / 2 / W, 1 - (h.y0 + h.y1) / 2 / H); return s && s.p.x > 0 ? 0 : 1; }; for (const h of eyeHoles) piece(h, true, mid(h)); if (mouthHole) piece(mouthHole, false);
      const back = new Prim(''), g = face.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, NM = new T3.Matrix3().getNormalMatrix(face.matrixWorld), idx = g.index ? g.index.array : [...Array(P.count).keys()]; for (const i of idx) { nn.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); v.fromBufferAttribute(P, i).applyMatrix4(face.matrixWorld).addScaledVector(nn, 0.0018 * S); back.i.push(back.add(v, nn, [UV.getX(i), 1 - UV.getY(i)], J, W1)); }
      const cut = copy(faceImg, (x) => rects.forEach(([a, b, c, d]) => x.clearRect(a + 2, b + 2, c - a - 4, d - b - 4))); prims.set('face', Object.assign(back, { mat: face.material, img: cut, morph: '' }));
      for (const k of 'EM') { const M = prims.get(k + face.material.uuid); if (M) M.img = faceImg; }
    }

    /* নড়াচড়া: প্রতিটা ভঙ্গি বসিয়ে হাড়ের জায়গা লিখে রাখা */
    root.traverse((o) => { if (o.userData.deform) o.userData.deform = () => {}; }); const clips = [], tmp = new M4(), seedT = 3;
    const shot = () => { root.updateMatrixWorld(true); for (const b of bones) b.now = b.o.matrixWorld.clone().multiply(b.fix); return bones.map((b) => { const q = [new V3(), new T3.Quaternion(), new V3()]; (b.up ? tmp.copy(b.up.now).invert().multiply(b.now) : tmp.copy(b.now)).decompose(...q); return q; }); };
    const base = bones.map((b) => [b.up ? b.at.clone().sub(b.up.at) : b.at.clone(), new T3.Quaternion(), new V3(1, 1, 1)]), still = !!p.still;
    for (const [n, act, len] of CLIPS) {
      const gait = act === 'walk' || act === 'run'; if (still && n !== 'Idle') continue; if (act && !gait && !B3.ACTIONS[act]) continue; setLife(!gait); let D = len, G = null;
      if (gait) { const sp = act === 'run' ? 3.2 : 1.25; G = B3.strideFor(100, sp, U.stride || 1); D = G.L / sp; }
      const N = Math.max(8, Math.round(D * FPS)), dt = D / N, X = gait ? 0 : Math.max(2, Math.round(0.4 / dt)), frame = (i) => { const t = seedT + i * dt, q = gait ? B3.poseAt([], t, 1, G.v, { ...G, ph: i / N }) : B3.poseAt(act ? [{ action: act, start: 0, dur: 999 }] : [], t, 0, 0); q.M = []; U.apply(q, { ...B3.FACE0 }, 0, t); return shot(); };
      const L = []; for (let i = 0; i <= N; i++) L.push(frame(i)); if (X) for (let i = 0; i <= X; i++) { const a = frame(i - X), k = B3.smooth(i / X); L[N - X + i].forEach((q, j) => { q[0].lerp(a[j][0], k); q[1].slerp(a[j][1], k); q[2].lerp(a[j][2], k); }); } // শেষটা শুরুর সাথে মেলে, তাই বারবার চালালে ঝাঁকি লাগে না
      for (let i = 1; i <= N; i++) L[i].forEach((q, j) => { if (q[1].dot(L[i - 1][j][1]) < 0) q[1].set(-q[1].x, -q[1].y, -q[1].z, -q[1].w); });
      const time = Float32Array.from({ length: N + 1 }, (_, i) => i * dt), tracks = []; bones.forEach((b, j) => { for (const [k, path, eps] of [[0, 'translation', 2e-4], [1, 'rotation', 4e-4], [2, 'scale', 1e-3]]) { const A = L.map((f) => f[j][k].toArray()), B = base[j][k].toArray(), far = (x, y) => x.some((q, i) => Math.abs(q - y[i]) > eps); if (A.some((x) => far(x, A[0]))) tracks.push([b.i, path, Float32Array.from(A.flat())]); else if (far(A[0], B)) tracks.push([b.i, path, Float32Array.from([...A[0], ...A[N]]), true]); } });
      const nE = GROUPS.E.length, nM = GROUPS.M.length, wt = { E: new Float32Array((N + 1) * nE), M: new Float32Array((N + 1) * nM) }, blink = n === 'Idle' ? [1.4, 4.1] : D >= 3 ? [1.2] : []; for (let i = 0; i <= N; i++) { const t = i * dt; for (const b of blink) { const k = Math.max(0, 1 - Math.abs(t - b) / 0.11); wt.E[i * nE] = wt.E[i * nE + 1] = Math.max(k, wt.E[i * nE]); } if (n === 'Talk') { const e = Math.min(1, t / 0.2, (D - t) / 0.2), s = Math.floor(t / 0.18), r = [1, 4, 2, 1, 5, 3, 4, 1, 2, 5][s % 10]; wt.M[i * nM + r] = Math.max(0, e) * Math.sin((t / 0.18 - s) * Math.PI) * (s % 5 === 4 ? 0.2 : 0.75); } if (SHOW[n]) for (const g of 'EM') GROUPS[g].forEach((k, j) => { if (SHOW[n][k] && (U.film || k === 'jawOpen')) wt[g][i * GROUPS[g].length + j] = SHOW[n][k] * (k === 'jawOpen' && n === 'Laugh' ? 0.6 + 0.4 * Math.sin(t * 14) : 1); }); }
      clips.push({ n, time, tracks, wt });
    }

    return async () => {
      const K = new Pack(), J = { asset: { version: '2.0', generator: 'Bangla 3D Studio' }, scene: 0, scenes: [{ name, nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }, { magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }], skins: [], animations: [] };
      bones.forEach((b) => { const o = { name: b.n, translation: base[b.i][0].toArray() }, c = bones.filter((x) => x.up === b).map((x) => x.i); if (c.length) o.children = c; J.nodes.push(o); }); const ibm = new Float32Array(bones.length * 16); bones.forEach((b, i) => ibm.set(b.T.clone().invert().elements, i * 16)); J.skins.push({ name: 'Armature', joints: bones.map((b) => b.i), skeleton: 0, inverseBindMatrices: K.data(ibm, 'MAT4') });
      const texs = new Map(), tex = async (img, s = 0) => { if (!texs.has(img)) { J.images.push({ bufferView: K.raw(await png(img)), mimeType: 'image/png' }); J.textures.push({ sampler: s, source: J.images.length - 1 }); texs.set(img, J.textures.length - 1); } return { index: texs.get(img) }; };
      const cols = 16, rows = Math.max(1, Math.ceil(swatch.size / cols)), pal = document.createElement('canvas'); pal.width = cols * 4; pal.height = rows * 4; const px = pal.getContext('2d'); [...swatch].forEach(([c, i]) => { px.fillStyle = '#' + c; px.fillRect((i % cols) * 4, Math.floor(i / cols) * 4, 4, 4); });
      const body = { name: 'Body', primitives: [] }, parts = Object.fromEntries(Object.entries(GROUPS).map(([k, L]) => [k, { name: k === 'E' ? 'Eyes' : 'Mouth', primitives: [], weights: L.map(() => 0), extras: { targetNames: L } }])), at = {};
      const order = [...prims.values()].filter((q) => q.i.length).sort((a, b) => (a.mat.transparent ? 1 : 0) - (b.mat.transparent ? 1 : 0));
      for (const q of order) {
        const m = q.mat, pbr = { roughnessFactor: +m.roughness.toFixed(3), metallicFactor: +m.metalness.toFixed(3) }, M = { name: q.solid ? 'Colors' : q.img ? 'Face' : 'Cloth', pbrMetallicRoughness: pbr };
        if (q.solid) { for (let i = 0; i < q.u.length; i += 2) { const s = q.u[i]; q.u[i] = ((s % cols) + 0.5) / cols; q.u[i + 1] = (Math.floor(s / cols) + 0.5) / rows; } pbr.baseColorTexture = await tex(pal, 1); } else { pbr.baseColorFactor = [m.color.r, m.color.g, m.color.b, m.transparent ? m.opacity : 1]; if (m.map) pbr.baseColorTexture = await tex(q.img || m.map.image); if (m.metalnessMap) pbr.metallicRoughnessTexture = await tex(m.metalnessMap.image); if (m.emissive.getHex()) M.emissiveFactor = m.emissive.toArray().map((x) => Math.min(1, x * m.emissiveIntensity)); }
        if (m.transparent) M.alphaMode = 'BLEND'; else if (m.alphaTest) { M.alphaMode = 'MASK'; M.alphaCutoff = m.alphaTest; } if (m.side === T3.DoubleSide) M.doubleSided = true; J.materials.push(M);
        const A = { POSITION: K.data(Float32Array.from(q.p), 'VEC3', { target: 34962, range: true }), NORMAL: K.data(Float32Array.from(q.n), 'VEC3', { target: 34962 }), TEXCOORD_0: K.data(Float32Array.from(q.u), 'VEC2', { target: 34962 }), JOINTS_0: K.data(Uint8Array.from(q.j), 'VEC4', { target: 34962 }), WEIGHTS_0: K.data(Uint8Array.from(q.w), 'VEC4', { target: 34962, norm: true }) }, r = { attributes: A, indices: K.data(q.p.length / 3 > 65535 ? Uint32Array.from(q.i) : Uint16Array.from(q.i), 'SCALAR', { target: 34963 }), material: J.materials.length - 1 };
        if (q.m) r.targets = q.m.map((a) => ({ POSITION: a.every((x) => Math.abs(x) < 2e-5) ? K.acc.push({ componentType: 5126, count: a.length / 3, type: 'VEC3', min: [0, 0, 0], max: [0, 0, 0] }) - 1 : K.data(Float32Array.from(a), 'VEC3', { target: 34962, range: true }) })); (q.morph ? parts[q.morph] : body).primitives.push(r);
      }
      J.nodes.push({ name, children: [0] }); const top = J.nodes.length - 1; J.scenes[0].nodes = [top]; for (const [k, m] of [['', body], ...Object.entries(parts)]) if (m.primitives.length) { J.meshes.push(m); J.nodes.push({ name: m.name, mesh: J.meshes.length - 1, skin: 0 }); if (k) at[k] = J.nodes.length - 1; J.nodes[top].children.push(J.nodes.length - 1); }
      for (const c of clips) { const a = { name: c.n, samplers: [], channels: [] }, ti = K.data(c.time, 'SCALAR', { range: true }), e = c.tracks.some((x) => x[3]) ? K.data(Float32Array.from([0, c.time[c.time.length - 1]]), 'SCALAR', { range: true }) : 0; for (const [node, path, data, flat] of c.tracks) { a.samplers.push({ input: flat ? e : ti, interpolation: 'LINEAR', output: K.data(data, path === 'rotation' ? 'VEC4' : 'VEC3') }); a.channels.push({ sampler: a.samplers.length - 1, target: { node, path } }); } for (const k in at) if (c.wt[k].some((x) => x)) { a.samplers.push({ input: ti, interpolation: 'LINEAR', output: K.data(c.wt[k], 'SCALAR') }); a.channels.push({ sampler: a.samplers.length - 1, target: { node: at[k], path: 'weights' } }); } if (a.channels.length) J.animations.push(a); }
      for (const k of ['textures', 'images', 'animations', 'materials']) if (!J[k].length) delete J[k]; return K.glb(J);
    };
  }

  /* ---------- একটা জ্যামিতি + হাড় + ছবি থেকে GLB ----------
     joints: [নাম, মা-হাড়, x, y, z]; clips: { নাম: [সেকেন্ড, (০..২π) => ({ হাড়: [ঘোরা x, y, z] })] } */
  const skinned = async (name, joints, G, cv, clips, mat = {}, extras) => {
    const K = new Pack(), F32 = (a) => Float32Array.from(a), TAU = Math.PI * 2, J = joints.map(([a, b, x, y, z = 0]) => [a, b, x, y, z]), ibm = new Float32Array(J.length * 16); J.forEach(([, , x, y, z], i) => ibm.set(new M4().makeTranslation(-x, -y, -z).elements, i * 16));
    const nodes = J.map(([nm, up, x, y, z], i) => { const q = up < 0 ? [0, 0, 0, 0, 0] : J[up], o = { name: nm, translation: [x - q[2], y - q[3], z - q[4]] }, c = J.map((r, k) => (r[1] === i ? k : -1)).filter((r) => r >= 0); if (c.length) o.children = c; return o; }); nodes.push({ name: 'Body', mesh: 0, skin: 0 }, { name, children: [0, J.length] });
    const animations = Object.entries(clips).map(([nm, [D, f]]) => { const N = 16, ti = K.data(F32(Array.from({ length: N + 1 }, (_, i) => i / N * D)), 'SCALAR', { range: true }), a = { name: nm, samplers: [], channels: [] }; for (const b of Object.keys(f(0))) { a.samplers.push({ input: ti, interpolation: 'LINEAR', output: K.data(F32(Array.from({ length: N + 1 }, (_, i) => new T3.Quaternion().setFromEuler(new T3.Euler(...f(i / N * TAU)[b])).toArray()).flat()), 'VEC4') }); a.channels.push({ sampler: a.samplers.length - 1, target: { node: +b, path: 'rotation' } }); } return a; });
    const asset = { version: '2.0', generator: 'Bangla 3D Studio' }, big = G.p.length / 3 > 65535; if (extras) asset.extras = extras;
    return K.glb({ asset, scene: 0, scenes: [{ name, nodes: [J.length + 1] }], nodes, animations, skins: [{ joints: J.map((_, i) => i), skeleton: 0, inverseBindMatrices: K.data(ibm, 'MAT4') }],
      images: [{ bufferView: K.raw(await png(cv)), mimeType: 'image/png' }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], textures: [{ sampler: 0, source: 0 }], materials: [{ name: 'Skin', ...mat, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.85 } }],
      meshes: [{ name: 'Body', primitives: [{ material: 0, indices: K.data((big ? Uint32Array : Uint16Array).from(G.idx), 'SCALAR', { target: 34963 }), attributes: { POSITION: K.data(F32(G.p), 'VEC3', { target: 34962, range: true }), NORMAL: K.data(F32(G.n), 'VEC3', { target: 34962 }), TEXCOORD_0: K.data(F32(G.u), 'VEC2', { target: 34962 }), JOINTS_0: K.data(Uint8Array.from(G.j), 'VEC4', { target: 34962 }), WEIGHTS_0: K.data(Uint8Array.from(G.w), 'VEC4', { target: 34962, norm: true }) } }] }] });
  };
  B3.GLB = { skinned, top4 };
  // GLB -> .gltf: একই জিনিস লেখা আকারে, ছবি আর তথ্য ভেতরেই; কিছু বাদ যায় না
  B3.glbToGltf = async (blob) => {
    const buf = await blob.arrayBuffer(), dv = new DataView(buf); if (buf.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a glb'); const n = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), at = 20 + n;
    if (at + 8 <= buf.byteLength) { const bin = new Blob([new Uint8Array(buf, at + 8, dv.getUint32(at, true))], { type: 'application/octet-stream' }); J.buffers[0].uri = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(bin); }); }
    return new Blob([JSON.stringify(J)], { type: 'model/gltf+json' });
  };

  /* ---------- আপলোড করা ছবি (PNG, JPG, SVG) থেকে GLB: হাড়সহ কাগজের পুতুল ----------
     ছবিতে শুধু সামনের দিক থাকে, তাই পাতলা। asset.extras.b3doll দেখে স্টুডিও (media.js) একে চেনে আর আগের মতোই হাঁটায়, কথা বলায় */
  B3.imageGLB = async (img, name = 'Picture') => {
    const k = Math.min(1, 1400 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const H = 1.65, W = H * cv.width / cv.height, NX = 16, NY = 28, HIP = 0.44 * H, NECK = 0.74 * H, sm = B3.smooth, joints = [['Root', -1, 0, 0], ['Hips', 0, 0, HIP], ['Spine', 1, 0, HIP], ['Head', 2, 0, NECK], ['LeftUpLeg', 1, W * 0.12, HIP], ['RightUpLeg', 1, -W * 0.12, HIP]];
    const p = [], n = [], u = [], j = [], w = [], idx = []; for (let b = 0; b <= NY; b++) for (let a = 0; a <= NX; a++) { const x = (a / NX - 0.5) * W, y = (1 - b / NY) * H, leg = sm((HIP - y) / (0.1 * H) + 0.5), L = sm(x / (W * 0.2) + 0.5), hd = sm((y - NECK) / (0.08 * H) + 0.5), q = top4([0, 0, (1 - leg) * (1 - hd), (1 - leg) * hd, leg * L, leg * (1 - L)], [0, 1, 2, 3, 4, 5]); p.push(x, y, 0); n.push(0, 0, 1); u.push(a / NX, b / NY); j.push(...q[0]); w.push(...q[1]); if (a < NX && b < NY) { const i = b * (NX + 1) + a; idx.push(i, i + NX + 1, i + 1, i + 1, i + NX + 1, i + NX + 2); } }
    const S = Math.sin; return skinned(name, joints, { p, n, u, j, w, idx }, cv, { Idle: [4, (s) => ({ 2: [0, 0, S(s) * 0.02], 3: [S(s) * 0.02, 0, S(s + 1) * 0.03] })], Walk: [1, (s) => ({ 1: [0, 0, S(s) * 0.04], 4: [S(s) * 0.5, 0, 0], 5: [-S(s) * 0.5, 0, 0] })], Talk: [2, (s) => ({ 2: [0, 0, S(s) * 0.04], 3: [S(s * 3) * 0.05, 0, S(s * 2) * 0.05] })] }, { name: 'Picture', doubleSided: true, alphaMode: 'MASK', alphaCutoff: 0.3 }, { b3doll: true });
  };
})(window.B3);
