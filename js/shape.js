/* shape.js: মুখ আর শরীরের সূক্ষ্ম মাপ (Character Studio)। মাথা বা শরীর পুরো বানানোর পরে তার জাল বাঁকানো হয়, তাই চুল, দাড়ি, টুপি, চশমা, গয়না সব একসাথে মেলে; তিন ধাঁচেই চলে।
   নিয়ম: প্রতিটা মাপ ০ মানে "আগের মতো"। ঘরটা p তে না থাকলে চরিত্র হুবহু আগের মতো থাকে।
   নতুন মাপ যোগ করতে: B3.SHAPE_FIELDS এ এক লাইন, তারপর headWarp / bodyWarp বা যেখানে আঁকা হয় সেখানে k('নাম')। */
(function (B3) {
  'use strict';
  const T3 = THREE, S = B3.smooth, cl = B3.clamp, X = (v) => Math.exp(-v * v), PS = [-1, 1];
  const n = (k, bn, en, more) => ({ k, t: 'num', n: [bn, en], min: -1, max: 1, step: 0.05, d: 0, ...more }), c = (k, bn, en, sw, base) => ({ k, t: 'color', n: [bn, en], sw, base });
  const EYE = ['#1d120c', '#5a3218', '#8a5a2a', '#3f6b4a', '#3c6fa0', '#7a7f86'], LIP = ['#8f3a34', '#b23a48', '#c01f3c', '#d9707a', '#7a2f5f', '#a5583a'];
  B3.SHAPE_FIELDS = [
    { g: ['মুখের গড়ন', 'Face shape'], id: 'face' }, n('faceW', 'মুখ চওড়া', 'Face width'), n('faceL', 'মুখ লম্বা', 'Face length'), n('brow0', 'কপাল', 'Forehead'), n('hairline', 'চুলের রেখা উঁচু-নিচু', 'Hairline height'), n('cheek', 'গাল', 'Cheeks'), n('jaw', 'চোয়াল', 'Jaw'), n('chin', 'থুতনি', 'Chin'), n('vary', 'নিজস্ব তফাত (বাঁয়ে = একদম সমান মুখ)', 'Natural variation (left = even face)'),
    { g: ['চোখ', 'Eyes'], id: 'eye' }, n('eyeS', 'চোখের মাপ', 'Eye size'), n('eyeW', 'টানা চোখ', 'Eye width'), n('eyeGap', 'দুই চোখের ফাঁক', 'Eye spacing'), n('eyeY', 'উপরে-নিচে', 'Eye height'), n('eyeO', 'আধবোজা ← → বড় করে খোলা', 'Sleepy / wide open'), n('eyeTilt', 'কোনা উঁচু-নিচু', 'Eye tilt'), c('eyeColor', 'মণির রং', 'Eye colour', EYE, '#5a3218'),
    { g: ['ভ্রু', 'Eyebrows'], id: 'brow' }, n('browT', 'মোটা-চিকন', 'Thickness'), n('browL', 'লম্বা', 'Length'), n('browY', 'উপরে-নিচে', 'Height'), n('browA', 'বাঁকা', 'Angle'), c('browColor', 'ভ্রুর রং', 'Brow colour', ['#17120f', '#3a2416', '#6b4a2c', '#8d8d8d', '#ececec'], '#17120f'),
    { g: ['নাক', 'Nose'], id: 'nose' }, n('noseS', 'নাকের মাপ', 'Nose size'), n('noseW', 'চওড়া', 'Width'), n('noseL', 'লম্বা', 'Length'), n('noseZ', 'খাড়া', 'Height from face'),
    { g: ['কান', 'Ears'], id: 'ear' }, n('earS', 'কানের মাপ', 'Ear size'), n('earO', 'কান বাইরে', 'Stick out'), n('earY', 'উপরে-নিচে', 'Ear height'),
    { g: ['মুখ ও ঠোঁট', 'Mouth'], id: 'mouth' }, n('mouthW', 'ঠোঁট চওড়া', 'Mouth width'), n('mouthY', 'উপরে-নিচে', 'Mouth height'), n('lipT', 'ঠোঁট মোটা', 'Lip fullness'), n('lipR', 'উপর মোটা ← → নিচ মোটা', 'Upper / lower lip'), n('bowD', 'উপরের ঠোঁটের বাঁক', 'Cupid’s bow'), n('lipE', 'ঠোঁটের কোণ উঁচু-নিচু', 'Lip corners'), c('lipColor', 'ঠোঁটের রং', 'Lip colour', LIP, '#8f3a34'),
    { g: ['শরীরের গড়ন', 'Body proportions'], id: 'body' }, n('headS', 'মাথার মাপ', 'Head size'), n('neckL', 'গলা লম্বা', 'Neck length'), n('shoulder', 'কাঁধ চওড়া', 'Shoulders'), n('waist', 'কোমর', 'Waist'), n('belly', 'পেট', 'Belly'), n('armL', 'হাত লম্বা', 'Arm length'), n('legL', 'পা লম্বা', 'Leg length'), n('footS', 'পায়ের পাতার মাপ', 'Foot size'), n('jhul', 'জামার ঝুল', 'Length of the top')
  ];
  const NUM = B3.SHAPE_FIELDS.filter((f) => f.t === 'num').map((f) => f.k);
  // এই ঘরগুলো বদলালে চরিত্রের "বীজ" (শ্বাসের তাল, চুলের গোছা, নিজে বাছা কণ্ঠ) বদলায় না
  B3.SEED_SKIP = new Set([...B3.SHAPE_FIELDS.map((f) => f.k).filter(Boolean), 'shoeColor', 'botPat', 'botAccent', 'glassColor', 'ear', 'earColor', 'wrist', 'wristColor', 'mask', 'maskColor', 'who', 'look', 'lips', 'work', 'workColor', 'cid', 'mood', 'idle', 'vo']);
  const val = (p, k) => cl(+p[k] || 0, -1, 1);
  B3.shapeOf = (p) => (k) => val(p, k);
  const any = (p, L) => L.some((k) => val(p, k) !== 0);

  /* মাথা: R = কানের দূরত্ব, নাকের আর থুতনির জায়গা; দুই ধাঁচের মাথার মাপ আলাদা */
  const headWarp = (p, SC) => {
    const k = B3.shapeOf(p), M = SC ? { ear: 0.278, ny: -0.075, nz: 0.32, chin: -0.29, ck: [0.15, -0.1, 0.17], top: 0.1 } : { ear: 0.335, ny: -0.055, nz: 0.335, chin: -0.3, ck: [0.19, -0.11, 0.2], top: 0.13 };
    const fw = 1 + k('faceW') * 0.16, fl = k('faceL'), fo = k('brow0'), ch = k('cheek'), jw = k('jaw'), cn = k('chin'), nS = k('noseS'), nW = k('noseW'), nL = k('noseL'), nZ = k('noseZ'), eS = k('earS'), eO = k('earO'), eY = k('earY'), nose = nS || nW || nL || nZ, ear = eS || eO || eY;
    return (v) => {
      let { x, y, z } = v; const low = 1 - S((-0.42 - y) / 0.25), front = S((z + 0.12) / 0.2); // low: মাথার নিচে ঝোলা চুলে প্রভাব কমে আসে
      if (nose) {
        const w = X(x / 0.055) * X((y - M.ny) / 0.062) * S((z - M.nz + 0.13) / 0.1), br = X(x / 0.045) * X((y - M.ny - 0.045) / 0.06) * S((z - M.nz + 0.13) / 0.1);
        x *= 1 + w * (nS * 0.45 + nW * 0.6); y += w * (nS * (y - M.ny) * 0.5 - nL * 0.034); z += w * (nS * 0.016 + nZ * 0.034) + br * nZ * 0.012;
      }
      if (ear) for (const s of PS) { const w = X((x - s * M.ear) / 0.062) * X((y + 0.025) / 0.1) * X((z + 0.005) / 0.09); if (w > 0.001) { x += w * (s * (eO * 0.045 + eS * 0.012) + (x - s * M.ear) * eS * 0.55); y += w * ((y + 0.02) * eS * 0.6 + eY * 0.07); z += w * (z + 0.01) * eS * 0.5 + w * eO * 0.012; } }
      const cw = ch ? X((Math.abs(x) - M.ck[0]) / 0.085) * X((y - M.ck[1]) / 0.1) * front : 0, jq = S((-0.0 - y) / 0.26) * low * front, cq = X(x / 0.13) * S((-0.19 - y) / 0.13) * low * front, fq = S((y + 0.03) / 0.3);
      if (ch) { x += Math.sign(x) * cw * ch * 0.034; z += cw * ch * 0.026; }
      x *= 1 + (fw - 1) * (0.25 + 0.75 * low) + jq * jw * 0.2 + fq * fo * 0.1; if (cn) { y -= cq * cn * (cn > 0 ? 0.055 : 0.032); z += cq * cn * 0.022; }
      if (fo) y += fq * fo * 0.03;
      if (fl) y += fl * (y < 0 ? Math.max(y, -0.45) * 0.17 : y * 0.07);
      v.set(x, y, z); return v;
    };
  };
  const bodyWarp = (p) => {
    const k = B3.shapeOf(p), sh = k('shoulder'), wa = k('waist'), be = k('belly'), nk = k('neckL');
    return (v) => {
      let { x, y, z } = v; const up = S((y - 0.16) / 0.14) * (1 - S((y - 0.385) / 0.05)), w = X((y - 0.14) / 0.075) * S((y - 0.035) / 0.05), b = X((y - 0.135) / 0.085) * S((y - 0.035) / 0.05) * S((z + 0.02) / 0.1) * Math.max(0, 1 - (x / 0.24) ** 2);
      x *= 1 + up * sh * 0.17 + w * wa * 0.2; z = z * (1 + w * wa * 0.14) + b * be * (be > 0 ? 0.085 : 0.035); if (nk) y += nk * 0.055 * S((y - 0.425) / 0.09); v.set(x, y, z); return v;
    };
  };

  // জাল বাঁকানো; normal ও সেই মতো ঘোরে, তাই আলো-ছায়া মসৃণ থাকে
  const a0 = new T3.Vector3(), a1 = new T3.Vector3(), a2 = new T3.Vector3(), nn = new T3.Vector3(), t1 = new T3.Vector3(), t2 = new T3.Vector3();
  const bend = (g, m, f) => {
    const P = g.attributes.position, N = g.attributes.normal, back = m.clone().invert(), nm = new T3.Matrix3().getNormalMatrix(m), nb = new T3.Matrix3().getNormalMatrix(back), h = 0.002;
    for (let i = 0; i < P.count; i++) {
      a0.fromBufferAttribute(P, i).applyMatrix4(m);
      if (N) { nn.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); t1.set(Math.abs(nn.x) < 0.8 ? 1 : 0, Math.abs(nn.x) < 0.8 ? 0 : 1, 0).cross(nn).normalize(); t2.crossVectors(nn, t1); a1.copy(a0).addScaledVector(t1, h); a2.copy(a0).addScaledVector(t2, h); }
      f(a0); if (N) { f(a1).sub(a0); f(a2).sub(a0); nn.crossVectors(a1, a2).applyMatrix3(nb).normalize(); if (Number.isFinite(nn.x)) N.setXYZ(i, nn.x, nn.y, nn.z); }
      a0.applyMatrix4(back); P.setXYZ(i, a0.x, a0.y, a0.z);
    }
    P.needsUpdate = true; if (N) N.needsUpdate = true; g.computeBoundingSphere(); g.boundingBox = null;
  };
  const warp = (node, f, skip) => {
    node.updateWorldMatrix(true, true); const inv = node.matrixWorld.clone().invert();
    const go = (o) => { for (const q of o.children) {
      if (q.userData.live) { if (!skip) { a0.copy(q.position); if (o !== node) continue; q.position.copy(f(a0)); } continue; } // চোখ-ভ্রু: শুধু জায়গা বদলায়
      if (q.isMesh) { if (!q.userData.owned) q.geometry = q.geometry.clone(); bend(q.geometry, inv.clone().multiply(q.matrixWorld), f); } go(q);
    } }; go(node);
  };
  const HEAD = ['faceW', 'faceL', 'brow0', 'cheek', 'jaw', 'chin', 'noseS', 'noseW', 'noseL', 'noseZ', 'earS', 'earO', 'earY'], BODY = ['shoulder', 'waist', 'belly', 'neckL'];
  B3.headWarp = (p) => (any(p, HEAD) ? headWarp(p, true) : null);
  B3.bendCharacter = (p, head, spine, SC) => { if (any(p, HEAD)) warp(head, headWarp(p, SC)); if (any(p, BODY)) warp(spine, bodyWarp(p), true); };

  /* ---------- সাজের ছোট জিনিস ---------- */
  const K = B3.K, PI = Math.PI;
  // চশমার কাচের ধার (s: কোন চোখ)
  B3.lens = (kind, r, s) => { const L = [], cat = kind === 'cat'; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2, q = 0.5, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), q) * r * 1.06, y = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), q) * r * 0.78, o = x * s / r; L.push([x * (cat && y > 0 ? 1.06 : 1), y + (cat ? Math.max(0, o) * Math.max(0, y / r) * r * 0.55 - (y < 0 ? 0.04 * r : 0) : 0), 0]); } L.push([...L[0]]); return L; };
  B3.earring = (kind, col) => { const m = K.mat(col, { metal: 0.75, rough: 0.3 }), g = K.G(K.sph(0.017, m, 10)); if (kind === 'ring') g.add(K.tor(0.036, 0.0055, m, PI * 2, 26).at(0, -0.042, 0).rot(0, PI / 2 - 0.5, 0)); if (kind === 'jhumka') g.add(K.lathe([[0.005, -0.016], [0.024, -0.032], [0.036, -0.062], [0.039, -0.07]], K.mat(col, { metal: 0.75, rough: 0.3, ds: 1 }), 18), [0, 1, 2, 3, 4, 5].map((i) => K.sph(0.0075, i % 2 ? '#fff8ea' : '#d3202f', 7).at(Math.cos(i * PI / 3) * 0.034, -0.08, Math.sin(i * PI / 3) * 0.034))); return g; };
  B3.faceMask = (SC, col) => { // মুখের গড়ন ধরে বসানো কাপড়
    const R0 = (x, y, z) => { if (!SC) return B3.LOOKS.headR(x, y, z); let r = 0.36; const q = Math.hypot(x / 0.275, y / 0.335, z / 0.315); return Math.min(r, 1 / q); }, top = SC ? -0.06 : -0.075, bot = SC ? -0.285 : -0.27, m = K.mat(col, { ds: 1 });
    const g = B3.LOOKS.grid(22, 10, (u, v) => { const a = (u - 0.5) * 1.75, e = Math.abs(u - 0.5) * 2, y = B3.lerp(top - e * e * 0.012 + (1 - S(e / 0.32)) * (SC ? 0.024 : 0.04), bot + e * e * 0.075, v), z = Math.cos(a), x = Math.sin(a), h = Math.max(0.05, 1 - (y / 0.36) ** 2), d = new T3.Vector3(x * Math.sqrt(h), y / 0.33, z * Math.sqrt(h)).normalize(), r = R0(d.x, d.y, d.z) + 0.014 + (1 - e) * 0.02 + X(e / 0.34) * (SC ? 0.048 - 0.016 * v : 0.03 * (1 - v)) + Math.sin(v * PI * 6) * 0.0025; return [d.x * r, d.y * r, d.z * r]; }); g.computeVertexNormals();
    const loop = PS.map((s) => { const r = SC ? 0.27 : 0.33; return [K.tube([[s * r * 0.8, top + 0.0, SC ? 0.18 : 0.2], [s * r * 0.97, top + 0.03, 0.09], [s * r * 1.04, 0.0, 0.0]], 0.005, '#ffffff', 12, 5), K.tube([[s * r * 0.72, bot + 0.075, SC ? 0.17 : 0.19], [s * r * 0.95, -0.12, 0.08], [s * r * 1.04, -0.05, -0.01]], 0.005, '#ffffff', 12, 5)]; });
    return K.G(K.mk(g, m), loop);
  };
  // প্যান্টের পায়ে নকশা যেন লম্বা হয়ে না যায়
  const legs = new Map(); K.legCloth = (pat, a, b) => { const k = pat + a + b; if (!legs.has(k)) { const m = K.cloth(pat, a, b, false).clone(); m.map = m.map.clone(); m.map.wrapT = T3.RepeatWrapping; m.map.repeat.set(3, 2); m.map.needsUpdate = true; legs.set(k, m); } return legs.get(k); };
  // পায়ের কাপড়ে নকশা উচ্চতা ধরে সমান দূরে বসে (গড়া নলের নিজের uv গোড়ালির কাছে জমে যায়)
  K.evenCloth = (g, m) => g.traverse((o) => { if (!o.isMesh || o.material !== m) return; const q = (o.geometry = o.geometry.clone()), P = q.attributes.position, U = q.attributes.uv; if (!U) return; for (let i = 0; i < P.count; i++) U.setY(i, (o.position.y + P.getY(i) * o.scale.y) / 0.4); });
  const denims = new Map(); K.denim = (col) => { if (!denims.has(col)) { const t = K.canvas(128, 128, (x) => { x.fillStyle = col; x.fillRect(0, 0, 128, 128); const r = B3.rng(9); for (let i = 0; i < 900; i++) { x.globalAlpha = 0.05 + r() * 0.12; x.strokeStyle = r() < 0.6 ? '#ffffff' : '#000814'; const a = r() * 128, b = r() * 128; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 5, b + 7); x.stroke(); } x.globalAlpha = 0.9; x.strokeStyle = '#d99a3c'; x.setLineDash([5, 3]); for (const a of [2, 66]) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, 128); x.stroke(); } }); t.wrapS = t.wrapT = T3.RepeatWrapping; denims.set(col, new T3.MeshStandardMaterial({ map: t, roughness: 0.9, side: T3.DoubleSide })); } return denims.get(col); };
  B3.shaped = (p) => any(p, NUM);
})(window.B3);
