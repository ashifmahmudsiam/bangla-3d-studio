/* looks.js: গোলগাল ধাঁচের (style: 'cute') মাথা, চুল, দাড়ি, ভ্রু, চোখ। character.js এগুলো ব্যবহার করে।
   সব চুল আর দাড়ি মাথার আসল উপরিতল (headR) ধরে গড়া, তাই কোথাও ফাঁক বা ভাঙা কিনারা থাকে না। */
(function (B3) {
  'use strict';
  const T3 = THREE, K = B3.K, PI = Math.PI, HR = 0.34, { sph, tor, G, mat, live } = K, sm = B3.smooth, cl = B3.clamp;
  const V = B3.LOOKS = { HR };

  /* ---------- মাথা: খুলি আর থুতনি মিশিয়ে একটাই মসৃণ আকৃতি ---------- */
  const hit = (d, c, s) => { // মাথার মাঝখান থেকে d দিকে উপবৃত্তের দূরের দেয়াল
    const o = [-c[0] / s[0], -c[1] / s[1], -c[2] / s[2]], q = [d[0] / s[0], d[1] / s[1], d[2] / s[2]], a = q[0] * q[0] + q[1] * q[1] + q[2] * q[2], h = o[0] * q[0] + o[1] * q[1] + o[2] * q[2], D = h * h - a * (o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - 1);
    return D > 0 ? (-h + Math.sqrt(D)) / a : -1;
  };
  const smax = (a, b, k) => { const h = cl(0.5 + 0.5 * (b - a) / k, 0, 1); return a + (b - a) * h + k * h * (1 - h); };
  const headR = V.headR = (x, y, z) => {
    let r = hit([x, y, z], [0, 0, 0], [HR, HR * 0.965, HR * 0.96]); r = smax(r, hit([x, y, z], [0, -0.16, 0.06], [0.23, 0.17, 0.2]), 0.035);
    for (const s of [-1, 1]) r = smax(r, hit([x, y, z], [s * 0.13, -0.09, 0.12], [0.14, 0.13, 0.16]), 0.05); return r; // গাল
  };
  V.head = (c) => K.mk(K.geo('cuteHead', () => {
    const g = new T3.SphereGeometry(1, 48, 36), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = headR(x, y, z); a.setXYZ(i, x * r, y * r, z * r); }
    g.computeVertexNormals(); seam(g, 48, 36); return g;
  }), c);
  // গোল জালের শুরু আর শেষ কলাম একই জায়গায়, তাই দুটোর normal মিলিয়ে দিলে জোড়ার দাগ দেখা যায় না
  function seam(g, w, h) { const n = g.attributes.normal; for (let i = 0; i <= h; i++) { const a = i * (w + 1), b = a + w, v = new T3.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }

  // জাল: f(u, v) => [x, y, z]; u বরাবর w ভাগ, v বরাবর h ভাগ
  const grid = V.grid = (w, h, f, closed) => {
    const pos = [], uv = [], idx = []; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { pos.push(...f(i / w, j / h)); uv.push(i / w, 1 - j / h); if (i < w && j < h) { const p = j * (w + 1) + i; idx.push(p, p + w + 1, p + 1, p + 1, p + w + 1, p + w + 2); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (closed) seam(g, w, h); return g;
  };
  // মাথার উপর একটা বিন্দু: a সামনে থেকে কোণ (+ = চরিত্রের বাঁ দিক), th চূড়া থেকে নিচে, k মাথার গা থেকে কত উঁচু
  const on = (a, th, k) => { const s = Math.sin(th), x = Math.sin(a) * s, y = Math.cos(th), z = Math.cos(a) * s, r = headR(x, y, z) + k; return [x * r, y * r, z * r]; };
  // মোটা থেকে সরু হওয়া নল: ভ্রু, গোঁফ, চুলের গোছা
  const lock = V.lock = (pts, rad, c, flat = 1, seg = 12, rd = 8) => {
    const C = new T3.CatmullRomCurve3(pts.map((p) => new T3.Vector3(...p))), g = new T3.TubeGeometry(C, seg, 1, rd), a = g.attributes.position, v = new T3.Vector3();
    for (let i = 0; i <= seg; i++) { const o = C.getPointAt(i / seg), r = Math.max(0.0006, rad(i / seg)); for (let j = 0; j <= rd; j++) { const q = i * (rd + 1) + j; v.fromBufferAttribute(a, q).sub(o).multiplyScalar(r); a.setXYZ(q, o.x + v.x, o.y + v.y * flat, o.z + v.z); } }
    g.computeVertexNormals(); return K.mk(g, c);
  };

  /* ---------- চুল ---------- */
  const near = (a, b, w) => Math.exp(-(((a - b) / w) ** 2)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // চুলের রেখা: কপালে front, কানের কাছে side, ঘাড়ে back (চূড়া থেকে কোণ)
  const line = (front, side, back) => (a) => { const x = Math.abs(wrap(a)); return x < 1.25 ? B3.lerp(front, side, sm((x - 0.55) / 0.7)) : B3.lerp(side, back, sm((x - 1.25) / 0.75)); };
  const cap = (c, L, thick, o = {}) => K.mk(grid(72, 26, (u, v) => {
    const a = o.gap ? PI + (u - 0.5) * 2 * (PI - o.gap) : (u - 0.5) * PI * 2, lo = o.from ? o.from(a) : 0, th = lo + (L(a) - lo) * v, edge = Math.sqrt(Math.max(0, 1 - v ** 6)) * (o.from ? sm(v / 0.16) : 1) * (o.gap ? sm(Math.min(u, 1 - u) / 0.05) : 1), k = typeof thick === 'function' ? thick(a, v) : thick;
    return on(a, th, -0.012 + (k + 0.012) * edge + (o.comb ? o.comb(a, v) * edge * sm(v / 0.35) : 0));
  }, !o.gap), c);
  const HATS = V.HATS = ['tupi', 'mathal', 'gamcha', 'flag', 'pagri', 'cap', 'ghomta', 'crown'];
  const strands = (n, h, tw = 0) => (a, v) => h * Math.pow(Math.abs(Math.sin(a * n / 2 + v * tw)), 0.6); // চিরুনির দাগ

  V.hair = (p) => {
    const c = p.hairColor, g = G(), hat = HATS.includes(p.head), T = hat ? 0.026 : 0.05, kind = { wavy: p.lash ? 'long' : 'curly', bob: p.lash ? 'long' : 'side', pony: p.lash ? 'long' : 'side' }[p.hair] || p.hair;
    if (kind === 'none' || p.head === 'hijab') return g;
    if (kind === 'bald') { g.add(cap(c, line(1.5, 1.5, 2.25), 0.036, { gap: 1.2, from: (a) => B3.lerp(1.49, 1.16, sm((Math.abs(wrap(a)) - 1.2) / 0.7)), comb: strands(26, 0.006) })); return g; }
    if (kind === 'short') g.add(cap(c, (a) => line(0.93, 1.42, 2.2)(a) + (hat ? 0 : 0.075 * Math.abs(Math.sin(a * 4.5)) * near(a, 0, 0.8)), (a, v) => T + (hat ? 0 : 0.03 * near(v, 0.35, 0.45) + 0.02 * near(a, 0, 0.8) * v), { comb: strands(18, 0.012, 1.2) }));
    else if (kind === 'side') { // সিঁথি একপাশে, চুল আঁচড়ানো অন্যপাশে
      const S = 0.62; g.add(cap(c, (a) => line(0.93, 1.42, 2.2)(a) - 0.1 * near(a, S, 0.24) + 0.13 * near(a, -0.3, 0.55), (a, v) => T + (hat ? 0 : 0.055 * near(wrap(a + 0.35), 0, 0.85) * near(v, 0.62, 0.42) + 0.02 * near(v, 0.3, 0.4)) - 0.03 * near(a, S, 0.07) * sm((v - 0.15) / 0.3), { comb: strands(16, 0.012, 2.6) }));
    } else if (kind === 'spiky') {
      g.add(cap(c, (a) => line(0.95, 1.42, 2.15)(a) + 0.08 * Math.abs(Math.sin(a * 5)) * near(a, 0, 0.8), T, { comb: strands(16, 0.012) }));
      if (!hat) for (const [n, th, len, r] of [[1, 0.02, 0.15, 0.085], [6, 0.38, 0.15, 0.08], [9, 0.74, 0.12, 0.072]]) for (let i = 0; i < n; i++) { // মোটা নরম গোছা, উপরে আর একটু সামনে ওঠে
        const a = (i + (n === 9 ? 0.5 : 0)) / n * PI * 2, b = on(a, th, -0.01), m = on(a, th * 0.96, len * 0.55), e = on(a + 0.16, th * 0.86, len * (1 + 0.14 * Math.sin(i * 2.4))); g.add(lock([b, m, e], (k) => r * Math.pow(1 - k, 0.75), c, 1, 7, 8));
      }
    } else if (kind === 'curly') {
      g.add(cap(c, line(0.92, 1.4, 2.15), T)); if (!hat) for (let i = 0; i < 46; i++) { const y = 1 - i / 46 * 1.25, th = Math.acos(cl(y, -1, 1)), a = wrap(i * 2.4); if (th > line(0.95, 1.3, 2.1)(a)) continue; g.add(sph(0.075 + 0.012 * Math.sin(i * 5.1), c, 12).at(...on(a, th, 0.03))); }
    } else { // long, bun, braids: মাঝখানে সিঁথি, দুই পাশে আঁচড়ানো
      const L = (a) => line(0.8, 1.45, kind === 'long' ? 2.3 : 2.15)(a) + 0.2 * sm(Math.abs(a) / 0.75) * near(a, 0, 1.1);
      g.add(cap(c, L, (a, v) => T + 0.012 + (hat ? 0 : 0.034 * near(Math.abs(wrap(a)), 0.62, 0.5) * near(v, 0.7, 0.4)) - 0.036 * near(a, 0, 0.055) * sm((v - 0.12) / 0.25), { comb: strands(20, 0.01, 1.4) }));
      if (kind === 'long') { // পিঠ বেয়ে নামা চুল, নিচে একটু ঢেউ
        g.add(K.mk(grid(40, 18, (u, v) => { const a = (u - 0.5) * 3.5, y = 0.08 - v * 0.54, w = 0.33 + 0.03 * Math.sin(v * 6) - 0.05 * v * v, k = 1 + 0.045 * Math.pow(Math.abs(Math.sin(a * 6 + v * 1.5)), 0.6); return [Math.sin(a) * w * k, y - 0.03 * Math.cos(a) * v, -Math.cos(a) * (w * 0.92 - 0.02 * v) * k - 0.03]; }), mat(c, { ds: 1 })));
        for (const s of [-1, 1]) for (const [z, l, r] of [[0.03, 0, 0.056], [-0.045, 0.05, 0.062]]) g.add(lock([[s * 0.318, 0.09, z], [s * 0.342, -0.1, z + 0.02], [s * 0.315, -0.29 - l, z + 0.045], [s * 0.3, -0.4 - l, z + 0.06]], (k) => r * Math.pow(1 - k ** 3, 0.6), c));
      }
      if (kind === 'bun') { g.add(sph(0.145, c, 22).at(0, 0.03, -0.42).sc(1.08, 1, 0.86)); for (let i = 0; i < 3; i++) g.add(tor(0.062 + i * 0.034, 0.024, c, PI * 2, 20).at(0, 0.03, -0.535 + i * i * 0.017)); if (p.tip) for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; g.add(sph(0.026, i % 2 ? '#fffaf0' : '#fff1c9', 8).at(Math.cos(a) * 0.15, 0.03 + Math.sin(a) * 0.14, -0.405)); } }
      if (kind === 'braids') for (const s of [-1, 1]) { // পাকানো বেণী আর ফিতা
        for (let i = 0; i < 6; i++) for (const q of [-1, 1]) g.add(sph(0.052 - i * 0.0035, c, 10).at(s * (0.325 + i * 0.006) + q * 0.021, -0.06 - i * 0.062 - (q > 0 ? 0.03 : 0), -0.02).sc(0.9, 1.05, 0.95).rot(0, 0, q * 0.55));
        const r = p.accent === '#ffffff' ? '#e8443a' : p.accent, y = -0.455, x = s * 0.362; g.add(sph(0.03, r, 10).at(x, y, 0), lock([[x, y - 0.01, -0.02], [x + s * 0.005, y - 0.06, -0.02], [x, y - 0.12, -0.02]], (k) => 0.036 * (1 - k * 0.8), c)); for (const q of [-1, 1]) g.add(sph(0.05, r, 14).at(x + q * 0.055, y + 0.012, 0).sc(1, 0.72, 0.42).rot(0, 0, q * 0.35));
      }
    }
    return g;
  };

  /* ---------- দাড়ি-গোঁফ ---------- */
  V.beard = (p, years) => {
    const c = p.hairColor, g = G(); if (p.beard === 'none') return g;
    if (p.beard !== 'short' || years >= 25) for (const s of [-1, 1]) { const at = (x, y, k) => { const q = Math.hypot(x, y, 0.3), r = headR(x / q, y / q, 0.3 / q) + k; return [x / q * r, y / q * r, 0.3 / q * r]; }; g.add(lock([at(s * 0.004, -0.088, 0.008), at(s * 0.05, -0.094, 0.013), at(s * 0.095, -0.108, 0.008), at(s * 0.118, -0.092, 0.002)], (k) => 0.0255 * Math.pow(Math.sin(PI * (0.3 + 0.7 * k)), 0.7), c, 0.85)); }
    if (p.beard === 'mustache') return g;
    const long = p.beard === 'long', W = p.beard === 'goatee' ? 0.5 : 1.38, len = long ? 0.2 : p.beard === 'full' ? 0.06 : 0.02, Tk = long ? 0.03 : 0.017;
    g.add(K.mk(grid(44, 22, (u, v) => { // কান থেকে কান, ঠোঁটের নিচ দিয়ে; v ১ পর্যন্ত সামনের দিক, তারপর ভেতরের দিক
      const a = (u * 2 - 1) * W, e = 1 - (a / W) ** 2, back = v > 0.7, t = back ? 1 : v / 0.7, b = back ? (v - 0.7) / 0.3 : 0, top = 2.16 - 0.75 * sm((Math.abs(a) - 0.3) / 1.0) + 0.02 * Math.sin(a * 16), th = B3.lerp(top, 2.55, t) + b * 0.2;
      const q = on(a, th, (Tk * Math.sqrt(sm(t / 0.22)) * Math.min(1, e * 4) - 0.006 + 0.007 * Math.abs(Math.sin(a * 13)) * t) * (1 - b) - 0.03 * b), f = len * Math.pow(Math.max(0, e), 1.4) * sm((t - 0.25) / 0.75) * (1 - b);
      return [q[0] * (1 - (long ? 0.5 * sm((t - 0.35) / 0.65) * (1 - b) : 0)), q[1] - f, q[2] + (long ? 0.035 * sm(t) * e * (1 - b) : 0)];
    }), c));
    return g;
  };

  /* ---------- হাত-পায়ের টুকরো ---------- */
  // r0 (উপরে) থেকে r1 (নিচে) সরু হওয়া গোল মাথার নল; উপরের গোলের কেন্দ্র ০, নিচেরটা -len। জোড়ায় দুই টুকরোর গোল এক জায়গায় পড়ে, তাই ভাঁজে খাঁজ দেখা যায় না
  V.limb = (r0, r1, len, c) => { const p = []; for (let i = 0; i <= 6; i++) { const a = -PI / 2 + i * PI / 12; p.push([Math.cos(a) * r1, -len + Math.sin(a) * r1]); } for (let i = 0; i <= 6; i++) { const a = i * PI / 12; p.push([Math.max(0, Math.cos(a) * r0), Math.sin(a) * r0]); } p[0][0] = p[13][0] = 0; return K.lathe(p, c, 18); };

  /* ---------- চোখ ও ভ্রু ---------- */
  // বন্ধ চোখ: বাঁকা দাগ (হাসিতে উপরে বাঁকা, ঘুমে নিচে)
  V.shut = (c = '#1a100c') => lock([[-0.062, -0.012, 0.012], [-0.034, 0.012, 0.024], [0, 0.02, 0.028], [0.034, 0.012, 0.024], [0.062, -0.012, 0.012]], (k) => 0.0085 * Math.pow(Math.sin(PI * (0.12 + 0.76 * k)), 0.5), c, 1, 14, 6);
  V.brow = (s, c, fem, old) => lock([[-0.05, -0.006, 0.004], [-0.015, 0.012, 0.008], [0.025, 0.012, 0.006], [0.056, -0.008, -0.006]].map(([x, y, z]) => [s * x, y, z]), (k) => (fem ? 0.0095 : old ? 0.0165 : 0.0145) * Math.pow(Math.sin(PI * (0.16 + 0.8 * k)), 0.6), c, 0.9);
  // e: চোখের দল (পলকে চ্যাপ্টা হয়), ফেরত দেয় মণি
  V.eye = (e, s, p, rd) => {
    e.add(sph(0.07, mat((rd && rd.white) || '#ffffff', { rough: 0.3 }), 24).sc(0.88, 1.12, 0.42)); const d = p.eyeColor || (rd && rd.iris) || '#5a3218', iris = live(G());
    iris.add(sph(0.05, mat('#1d0f08', { rough: 0.25 }), 20).at(0, 0, 0.014).sc(1, 1.1, 0.42), sph(0.043, mat(d, { rough: 0.2, glow: 0.12 }), 20).at(0, -0.002, 0.0185).sc(1, 1.1, 0.42), sph(0.028, mat('#0a0706', { rough: 0.15 }), 14).at(0, 0, 0.0285).sc(1, 1.12, 0.4), sph(0.0145, mat('#ffffff', { glow: 0.7 }), 10).at(0.015, 0.022, 0.0365).sc(1, 1, 0.45), sph(0.007, mat('#ffffff', { glow: 0.6 }), 8).at(-0.014, -0.02, 0.0375).sc(1, 1, 0.45));
    iris.traverse((o) => { o.castShadow = false; }); e.add(iris);
    if (!rd || rd.lid) { const L = (k) => { const a = PI * (0.93 - 0.86 * k); return [Math.cos(a) * 0.063, Math.sin(a) * 0.079, 0.012 + 0.012 * Math.sin(PI * k)]; }; e.add(lock([0, 0.2, 0.4, 0.6, 0.8, 1].map(L), (k) => (p.lash ? 0.0068 : 0.0045) * Math.pow(Math.sin(PI * (0.08 + 0.84 * k)), 0.5), '#1a100c', 1, 14, 6)); }
    if (p.lash) for (let i = 0; i < 3; i++) { const a = 0.32 + i * 0.36, x = s * Math.cos(a), y = Math.sin(a); e.add(lock([[x * 0.06, y * 0.074, 0.012], [x * 0.076, y * 0.09, 0.016], [x * (0.094 - i * 0.004), y * 0.1 + 0.012, 0.014]], (k) => 0.0062 * (1 - k * 0.85), '#1a100c', 1, 5, 5)); }
    return iris;
  };
})(window.B3);
