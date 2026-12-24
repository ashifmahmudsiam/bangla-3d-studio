/* film/body.js: "সিনেমা" ধাঁচের শরীর: বুক-কাঁধ-পিঠ, পেশির মতো হাত-পা, কাপড়ের ভাঁজ, আসল পাঁচ আঙুল, পায়ের পাতা।
   শুধু আকৃতি বানায়; হাড়ের নাম, জোড়ার জায়গা আর ভঙ্গি character.js এ আগের মতোই, তাই সব নড়াচড়া চলে।
   আঙুল: hand().userData.pose(মুঠো -1 খোলা .. 0 ঢিলা .. 1 মুঠো, আঙুল তোলা 0..1) */
(function (B3) {
  'use strict';
  const T3 = THREE, K = B3.K, PI = Math.PI, { mk } = K, L = B3.lerp, C = B3.clamp, S = B3.smooth, X = (v) => Math.exp(-v * v), PS = [-1, 1], sin = Math.sin, cos = Math.cos;
  const F = (B3.FILM = {});

  // উপর থেকে নিচে সারি সারি বৃত্ত; at(k, a) → [x, y, z]; জোড়ার দাগ পেছনে আর মসৃণ
  const rings = (rows, seg, at) => {
    const pos = [], uv = [], idx = [], W = seg + 1; for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const a = (j / seg * 2 - 1) * PI; pos.push(...at(i / rows, a)); uv.push(j / seg, 1 - i / rows); if (i < rows && j < seg) { const q = i * W + j; idx.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal, v = new T3.Vector3(); for (let i = 0; i <= rows; i++) { const a = i * W, b = a + seg; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g;
  };
  // [[r, y], ...] নিচ থেকে উপরে দেওয়া রেখা মসৃণ করে পড়া
  const curve = (pts) => { const P = [...pts].reverse(), n = P.length - 1; return (k) => { const u = C(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), t = u - i, p = (q) => P[C(q, 0, n)], f = (d) => { const a = p(i - 1)[d], b = p(i)[d], c = p(i + 1)[d], e = p(i + 2)[d]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); }; return [Math.max(0, f(0)), f(1)]; }; };
  const R2 = (v) => Math.round(v * 50) / 50;

  /* ---------- ধড় ---------- */
  F.torso = (m, o) => { // o: fem, years, bare, seed
    const kid = o.years < 13, girl = o.fem && !kid, old = S((o.years - 50) / 28), sd = Math.round(o.seed * 5), key = ['filmTorso', o.fem, kid, o.bare, R2(old), sd].join();
    const prof = o.fem ? [[0, -0.06], [0.15, -0.05], [0.17, -0.01], [0.153, 0.06], [kid ? 0.138 : 0.124, 0.145], [kid ? 0.138 : 0.131, 0.2], [0.147, 0.27], [0.149, 0.325], [0.128, 0.378], [0.082, 0.417], [0.05, 0.436], [0, 0.438]] : [[0, -0.05], [0.142, -0.04], [0.15, 0.02], [0.147, 0.11], [kid ? 0.158 : 0.17, 0.21], [kid ? 0.166 : 0.186, 0.3], [kid ? 0.152 : 0.172, 0.365], [0.118, 0.41], [0.06, 0.44], [0, 0.443]];
    return mk(K.geo(key, () => { const cv = curve(prof); return rings(40, 44, (k, a) => {
      let [r, y] = cv(k); const s = sin(a), c = cos(a), fr = Math.max(0, c), bk = Math.max(0, -c); let x = s * r, z = c * r;
      if (!o.fem && !kid) z += fr * (o.bare ? 1.5 : 0.75) * (0.011 * X((Math.abs(x) - 0.072) / 0.055) * X((y - 0.292) / 0.05) - 0.007 * X(x / 0.014) * X((y - 0.29) / 0.06)) * (1 - 0.5 * old); // বুক
      if (girl && o.years > 14) z += fr * 0.03 * X((Math.abs(x) - 0.05) / 0.05) * X((y - 0.268) / 0.055) + fr * 0.012 * X(x / 0.05) * X((y - 0.27) / 0.05);
      z -= bk * (0.012 * X(x / 0.02) * S((0.36 - y) / 0.1) * S((y - 0.05) / 0.1) - 0.014 * X((Math.abs(x) - 0.085) / 0.05) * X((y - 0.29) / 0.055)); // মেরুদণ্ড, পিঠের হাড়
      z -= 0.012 * X((y - 0.12) / 0.09) * bk + 0.016 * old * bk * -X((y - 0.33) / 0.08); y += 0.012 * X((Math.abs(x) - 0.1) / 0.045) * S((y - 0.36) / 0.03); // কোমরের বাঁক, ঘাড়ের পেশি
      if (kid) z += fr * 0.012 * X(x / 0.09) * X((y - 0.11) / 0.07); if (old) z += fr * old * 0.016 * X(x / 0.1) * X((y - 0.1) / 0.07);
      if (o.bare) z += fr * (0.005 * X((y - 0.392 - Math.abs(x) * 0.12) / 0.008) * S((Math.abs(x) - 0.015) / 0.03) - 0.004 * X(x / 0.01) * S((0.26 - y) / 0.03) * S((y - 0.06) / 0.05) - (0.004 + 0.004 * old) * X((Math.abs(x) - 0.075) / 0.05) * S(sin(y * 170) * 0.5 + 0.2) * X((y - 0.2) / 0.05)); // কণ্ঠার হাড়, পেট, পাঁজর
      else { const w = X((y - 0.055) / 0.075), side = 0.35 + 0.65 * Math.abs(s), f = 0.0052 * w * side * sin(y * 118 + 1.7 * sin(a * 2 + sd) + sd) + 0.0045 * X((y - 0.27) / 0.06) * S((Math.abs(s) - 0.45) / 0.3) * sin(y * 85 + Math.abs(a) * 7 + sd) + 0.0025 * X((y - 0.17) / 0.06) * sin(a * 7 + y * 55 + sd); x += s * f; z += c * f; } // কাপড়ের ভাঁজ
      return [x, y, z]; }); }), m);
  };

  /* ---------- বাহু, হাতের নিচের ভাগ, উরু, পায়ের নিচের ভাগ ----------
     r0 উপরের, r1 নিচের ব্যাসার্ধ; bulge [কোথায়, কত, কোন দিকে]; fold: কাপড়ের ভাঁজ কত */
  F.limb = (r0, r1, len, m, o = {}) => { const { bulge = [], fold = 0, flat = 1, seed = 0, capB = true } = o; return mk(K.geo(['filmLimb', r0.toFixed(4), r1.toFixed(4), len.toFixed(3), JSON.stringify(bulge), fold, flat, Math.round(seed * 5), capB].join(), () => rings(18, 18, (k, a) => {
    const t0 = 0.14, t1 = 0.88; let y, r, v; if (k < t0) { const q = k / t0 * PI / 2; y = r0 * cos(q); r = r0 * sin(q); v = 0; } else if (k > t1 && capB) { const q = (k - t1) / (1 - t1) * PI / 2; y = -len - r1 * sin(q); r = r1 * cos(q); v = 1; } else { v = (k - t0) / ((capB ? t1 : 1) - t0); y = -len * v; r = L(r0, r1, v); }
    const s = sin(a), c = cos(a); let x = s * r, z = c * r * L(1, flat, S((v - 0.5) / 0.5)); for (const [at, w, amt, dir] of bulge) { const d = X((v - at) / w) * amt * (dir == null ? 1 : Math.max(0, cos(a - dir))); x += s * d; z += c * d; }
    if (fold && v > 0 && v < 1) { const h = a + seed * 9, f = fold * ((X((v - 0.9) / 0.17) + 0.25) * sin(v * len * 120 + 2.6 * sin(h) + seed * 20) * (0.35 + 0.65 * S(0.5 + 0.8 * sin(h + v * 5))) + 0.45 * sin(h * 3 + v * 7) * (0.4 + v)); x += s * f; z += c * f; } return [x, y, z];
  })), m); };

  /* ---------- হাত: তালু আর পাঁচ আঙুল এক জালে; মুঠো, খোলা, আঙুল তোলা = morph ---------- */
  const NR = 11, NS = 10, FG = [[0.0285, 0.056, 0.0112], [0.0095, 0.063, 0.0116], [-0.0095, 0.058, 0.0112], [-0.0275, 0.045, 0.01]]; // z, লম্বা, মোটা
  const fingers = (s, curls, spread, thumb, fat) => { // s: কোন হাত; তালু -s*x দিকে
    const pos = [], put = (p) => pos.push(p.x, p.y, p.z), v = new T3.Vector3(), u = new T3.Vector3(), w = new T3.Vector3(), d = new T3.Vector3();
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 16; j++) { const k = i / 12, a = j / 16 * PI * 2, y = L(0.028, -0.066, k), end = k > 0.86 ? Math.sqrt(Math.max(0, 1 - ((k - 0.86) / 0.14) ** 2)) : 1, wd = L(0.0265, 0.0415, S(k / 0.62)) * (0.25 + 0.75 * end), th = L(0.0225, 0.0165, S(k / 0.8)) * end, c = cos(a), q = sin(a), pad = Math.max(0, -s * c) * (0.007 * X((k - 0.42) / 0.2) * (0.6 + 0.6 * Math.max(0, q))) * (1 + fat); put(v.set(c * th - s * pad - s * curls[1] * 0.004 * S(k), y, Math.sign(q) * Math.pow(Math.abs(q), 0.8) * wd)); }
    const tube = (base, ang, len, r, bends, side) => { // base থেকে হাড় ধরে; bends: তিন গাঁটের ভাঁজ
      const P = [], n = 9; let x = base.x, y = base.y, z = base.z, th = ang; const seg = [0.44, 0.32, 0.24]; for (let i = 0; i <= n; i++) { P.push([x, y, z, th]); const q = (i + 0.5) / n; let b = ang, acc = 0; for (let e = 0; e < 3; e++) { b += bends[e] * S((q - acc + 0.09) / 0.18); acc += seg[e]; } th = b; const st = len / n; d.set(-s * sin(b), -cos(b), side(q)).normalize(); x += d.x * st; y += d.y * st; z += d.z * st; }
      for (let i = 0; i < NR; i++) { const q = Math.min(n, i), p = P[q], nx = P[Math.min(n, q + 1)], pv = P[Math.max(0, q - 1)]; d.set(nx[0] - pv[0], nx[1] - pv[1], nx[2] - pv[2]).normalize(); u.set(0, 0, 1).addScaledVector(d, -d.z).normalize(); w.crossVectors(d, u); const k = i / (NR - 1), rr = i === NR - 1 ? 0 : r * (1 - 0.2 * k) * (i === NR - 2 ? 0.74 : 1) * (1 + 0.1 * X((k - 0.42) / 0.07) + 0.07 * X((k - 0.72) / 0.06)), ex = i === NR - 1 ? r * 0.55 : i === NR - 2 ? r * 0.1 : 0; for (let j = 0; j <= NS; j++) { const a = j / NS * PI * 2; v.set(p[0], p[1], p[2]).addScaledVector(d, ex).addScaledVector(u, cos(a) * rr).addScaledVector(w, sin(a) * rr * 0.94); put(v); } }
    };
    FG.forEach(([z, l, r], i) => { const c = curls[i]; tube(v.clone().set(-s * curls[i] * 0.003, -0.054 + (i === 3 ? 0.006 : 0), z).clone(), 0.04, l * (1 + 0.0 * fat), r * (1 + 0.2 * fat), [c * 1.42, c * 1.62, c * 0.95], () => (1.5 - i) * spread); });
    const [tb, tw, tz] = thumb; tube(new T3.Vector3(-s * 0.008, -0.004, 0.026), tb, 0.062, 0.0132 * (1 + 0.2 * fat), [tw * 0.5, tw * 0.9, tw * 0.6], (q) => tz * (1 - 0.6 * q)); return pos;
  };
  const RELAX = [[0.2, 0.25, 0.3, 0.34], 0.05, [0.35, 0.25, 0.85]], FIST = [[1, 1, 1, 1], 0, [1.05, 0.95, 0.42]], OPEN = [[-0.04, -0.05, -0.04, -0.02], 0.2, [0.12, 0.0, 1.25]], POINT = [[-0.02, 1, 1, 1], 0, [1.05, 0.95, 0.42]];
  const handGeo = (s, fat) => K.geo('filmHand' + s + fat, () => {
    const idx = [], base = fingers(s, ...RELAX, fat); let o = 0; const net = (r, n) => { for (let i = 0; i < r; i++) for (let j = 0; j < n; j++) { const q = o + i * (n + 1) + j; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } o += (r + 1) * (n + 1); }; net(12, 16); const palm = o; for (let i = 0; i < 5; i++) net(NR - 1, NS);
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(base, 3)); g.setIndex(idx); g.computeVertexNormals();
    // ঘোরার দিক: বাইরের দিকে মুখ থাকা চাই
    const flip = (from, to) => { for (let i = from; i < to; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }, P = g.attributes.position, A = new T3.Vector3(), B = new T3.Vector3(), Q = new T3.Vector3(), vol = (from, to) => { let v = 0; for (let i = from; i < to; i += 3) { A.fromBufferAttribute(P, idx[i]); B.fromBufferAttribute(P, idx[i + 1]); Q.fromBufferAttribute(P, idx[i + 2]); v += A.dot(B.cross(Q)); } return v; }, pi = 12 * 16 * 6, fi = (NR - 1) * NS * 6; if (vol(0, pi) < 0) flip(0, pi); for (let i = 0; i < 5; i++) if (vol(pi + i * fi, pi + (i + 1) * fi) < 0) flip(pi + i * fi, pi + (i + 1) * fi); g.setIndex(idx);
    const seam = (n) => { const fix = (st, rows, m) => { for (let i = 0; i <= rows; i++) { const a = st + i * (m + 1), b = a + m; A.fromBufferAttribute(n, a); B.fromBufferAttribute(n, b); A.add(B).normalize(); n.setXYZ(a, A.x, A.y, A.z); n.setXYZ(b, A.x, A.y, A.z); } }; fix(0, 12, 16); for (let i = 0; i < 5; i++) fix(palm + i * NR * (NS + 1), NR - 1, NS); };
    g.computeVertexNormals(); seam(g.attributes.normal); const N0 = g.attributes.normal, mp = [], mn = []; for (const T of [FIST, OPEN, POINT]) { const q = fingers(s, ...T, fat), t = new T3.BufferGeometry(); t.setAttribute('position', new T3.Float32BufferAttribute(q, 3)); t.setIndex(idx); t.computeVertexNormals(); seam(t.attributes.normal); mp.push(new T3.Float32BufferAttribute(q.map((v, i) => v - base[i]), 3)); mn.push(new T3.Float32BufferAttribute(Array.from(t.attributes.normal.array, (v, i) => v - N0.array[i]), 3)); t.dispose(); }
    g.morphAttributes.position = mp; g.morphAttributes.normal = mn; g.morphTargetsRelative = true;
    const col = []; for (let i = 0; i < P.count; i++) { let c = 1; const f = i - palm; if (f < 0) c = 1 + 0.1 * S(-s * P.getX(i) / 0.015); else { const r = Math.floor((f % (NR * (NS + 1))) / (NS + 1)), a = (f % (NS + 1)) / NS * PI * 2; if (r >= NR - 3) c = 1.12; else if (r === 4 || r === 7) c = 0.93; } col.push(c, c, c); } g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); return g;
  });
  const hm = new Map(), handMat = (c) => { if (!hm.has(c)) hm.set(c, new T3.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.68 })); return hm.get(c); };
  F.hand = (s, skin, o) => { const m = mk(handGeo(s, o.years < 13 ? 1 : o.fem ? 0 : 0.5), handMat(skin)); m.updateMorphTargets(); m.userData.keep = true; m.castShadow = true; const k = o.fem ? 0.92 : o.years < 13 ? 1 : 1.08; m.scale.set(k, k, k); m.userData.pose = (c, p) => { const I = m.morphTargetInfluences, f = C(c, 0, 1.05); I[0] = f * (1 - p); I[1] = C(-c, 0, 1); I[2] = p; }; return m; };

  /* ---------- পায়ের পাতা ও জুতা ---------- */
  F.foot = (m, shoe) => { const g = K.G(mk(K.geo('filmFoot' + shoe, () => rings(18, 18, (k, a) => { // গোড়ালি থেকে আঙুল; নিচটা চ্যাপ্টা
    const z = L(-0.052, shoe ? 0.142 : 0.122, k), e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k * 2 - 1), 3.4))), w = (0.034 + 0.017 * S((k - 0.15) / 0.55) + (shoe ? 0.004 : 0)) * e, hi = (0.044 * (1 - S((k - 0.18) / 0.62)) + 0.014 + (shoe ? 0.011 : 0) + 0.004 * X((k - 0.86) / 0.1)) * e, c = cos(a), s = sin(a); return [s * w, c > 0 ? -0.022 + c * hi : -0.022 + c * 0.026 * e, z]; }), m), m)); if (!shoe) for (let i = 0; i < 5; i++) g.add(K.sph(i ? 0.0115 - i * 0.0007 : 0.0165, m, 10).at(-0.03 + i * 0.0165 - (i ? -0.004 : 0), -0.031, 0.121 - i * i * 0.0026).sc(1, 0.85, 1.25)); return g; };
  // পশুপাখির মাথা: গোল বল নয়; কপাল সরু, ভ্রুর হাড়, চোখের কোটর, গাল, লম্বা পেছন; থুতনির হালকা রং জালেই মেশানো
  const HB = { fox: [0.1, 0.16, 0.1], cat: [0.04, 0.05, 0.02], croc: [0.12, 0.02, 0.2], frog: [-0.1, -0.05, -0.02], parrot: [0.08, 0.1, 0.04], owl: [-0.05, 0.04, 0], horse: [0.16, 0.12, 0.16], cow: [0.1, 0.1, 0.12], monkey: [0.08, 0.02, 0.06], snake: [0.1, 0.12, 0.12], turtle: [0.05, 0.04, 0.12], fish: [0.12, 0.1, 0.16], bug: [-0.04, 0.16, 0.02] };
  F.beastHead = (race, skin, light, up) => { const [top, low, back] = HB[race] || [0.06, 0.06, 0.06], R = 0.34, key = ['filmBeast', race, skin, light, up].join(); const m = mk(K.geo(key, () => { const g = rings(44, 52, (k, a) => { const f = k * PI, y = cos(f), r = sin(f); let x = sin(a) * r, z = cos(a) * r; const u = S((y - 0.1) / 0.8), d = S((-0.25 - y) / 0.7), fr = Math.max(0, z), ex = X((Math.abs(x) * R - 0.122) / 0.055) * X((y * R * 0.96 - 0.018 - up) / 0.055) * S(z * 3), br = X((Math.abs(x) * R - 0.12) / 0.075) * X((y * R - 0.115 - up) / 0.028) * S(z * 3), ck = X((Math.abs(x) - 0.62) / 0.2) * X((y + 0.28) / 0.24) * S(z * 3); x *= 1 - top * u - low * d + 0.06 * ck; z *= (z < 0 ? 1 + back : 1) * (1 + 0.05 * br - 0.055 * ex + 0.03 * ck); return [x * R, y * R * 0.96, z * R * 0.96 + 0 * fr]; }), P = g.attributes.position, c = [], A = new T3.Color(skin), B = new T3.Color(light), q = new T3.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = S((1.08 - Math.hypot(x / 0.2, (y + 0.2) / 0.125)) / 0.22) * S((z + 0.02) / 0.1); q.copy(A).lerp(B, w).multiplyScalar(1 - 0.12 * X((Math.abs(x) - 0.122) / 0.05) * X((y - 0.018 - up) / 0.05) * S(z * 8)); c.push(q.r, q.g, q.b); } g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return g; }), new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })); m.userData.keep = m.userData.ownMat = true; return m; };
  F.neck = (m, fem, kid, old) => mk(K.geo(['filmNeck', fem, kid, R2(old)].join(), () => { const cv = curve([[0.098, -0.035], [0.068, -0.008], [0.052, 0.03], [0.049, 0.08], [0.052, 0.13], [0.03, 0.155], [0, 0.157]]); return rings(20, 24, (k, a) => { let [r, y] = cv(k); r *= fem ? 0.94 : kid ? 0.95 : 1.17; const f = Math.max(0, cos(a)); r += 0.004 * (1 + old) * X((Math.abs(a) - 0.75 + (y - 0.05) * 3) / 0.2) * S((0.1 - y) / 0.05); if (!fem && !kid) r += 0.009 * f * X(a / 0.22) * X((y - 0.075) / 0.018); return [sin(a) * r, y, cos(a) * r - 0.0]; }); }), m);
})(window.B3);
