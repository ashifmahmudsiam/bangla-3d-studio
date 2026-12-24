/* kaaj.js: কাপড়ে সুতার কাজ (নকশা): পাঞ্জাবির গলা-বুক-হাতা-ঝুলের পাড়, নকশা করা উঁচু টুপি, কুঁচি পায়জামা।
   নকশা আঁকা হয় ছবিতে (canvas), আর সেটা জামার জালেই বসে; তাই ভাঁজ, নড়াচড়া আর GLB সবখানে ঠিক থাকে। নকশা শুধু লতা-পাতা, কোনো লেখা নয়। */
(function (B3) {
  'use strict';
  const T3 = THREE, K = B3.K, PI = Math.PI, { G, sph, cone, tor, lathe, mat, mk } = K, X = B3.CHAR_EXT, L = B3.lerp, S = B3.smooth, E = (v) => Math.exp(-v * v), Z = (B3.KAAJ = {});
  const mix = (a, b, k) => '#' + new T3.Color(a).lerp(new T3.Color(b), k).getHexString(), store = new Map(), once = (k, f) => { if (!store.has(k)) { if (store.size > 60) store.clear(); store.set(k, f()); } return store.get(k); };
  const thread = (c) => mix(c, '#a3aaa8', 0.78); // রুপালি-ধূসর সুতা, পাড়ের রঙের আভা সহ
  const clothMat = (t, rep) => { t.wrapS = T3.RepeatWrapping; if (rep) t.repeat.set(rep, 1); t.anisotropy = 8; return new T3.MeshStandardMaterial({ map: t, roughness: 0.74, side: T3.DoubleSide }); };

  /* ---------- তুলির কাজ ---------- */
  const leaf = (x, u, v, a, l, w) => { x.save(); x.translate(u, v); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w, -l * 0.45, 0, -l); x.quadraticCurveTo(-w, -l * 0.45, 0, 0); x.fill(); x.restore(); };
  // লতার পাড়: (0..W) x (y..y+h)
  const vine = (x, W, y, h, n, c) => { const st = W / n, m = y + h / 2; x.strokeStyle = x.fillStyle = c; x.lineWidth = Math.max(1.2, h * 0.055); x.beginPath(); for (let i = 0; i <= n * 12; i++) { const k = i / 12; x.lineTo(k * st, m + Math.sin(k * PI * 2) * h * 0.2); } x.stroke(); for (let i = 0; i < n; i++) { for (const [d, q] of [[0.25, 1], [0.75, -1]]) { const u = (i + d) * st, v = m - q * h * 0.12; for (let j = -2; j <= 2; j++) leaf(x, u, v, (q > 0 ? PI : 0) + j * 0.62, h * (0.4 - Math.abs(j) * 0.045), h * 0.12); x.beginPath(); x.arc(u, v - q * h * -0.02, h * 0.06, 0, 7); x.fill(); } x.beginPath(); x.arc(i * st, m, h * 0.075, 0, 7); x.fill(); } };
  const border = (x, W, y, h, n, g, s) => { x.fillStyle = g; x.fillRect(0, y, W, h * 0.09); x.fillRect(0, y + h * 0.91, W, h * 0.09); x.fillStyle = s; x.fillRect(0, y + h * 0.13, W, h * 0.035); x.fillRect(0, y + h * 0.835, W, h * 0.035); vine(x, W, y + h * 0.19, h * 0.62, n, s); };
  // ফোঁটার মতো বুটি: জালি কিনারা, ভেতরে সবুজ পাতার কুঁড়ি
  const drop = (x, u, v, w, h, g, s) => {
    const P = (k, a) => { const c = Math.cos(a), q = Math.sin(a), n = Math.pow(Math.abs(q), 1.35); return [u + q * w * k * (0.62 + 0.38 * n) * (c > 0 ? 1 : 1), v - c * h * k]; }, N = 26; x.strokeStyle = x.fillStyle = s; x.lineWidth = w * 0.05;
    for (const k of [1, 0.8]) { x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(...P(k * 0.5, i / 60 * PI * 2)); x.stroke(); } for (let i = 0; i < N; i++) { const a = i / N * PI * 2, [px, py] = P(0.5, a), [qx, qy] = P(0.45, a); x.beginPath(); x.arc(px, py, w * 0.052, 0, 7); x.fill(); x.beginPath(); x.arc(qx, qy, w * 0.03, 0, 7); x.fill(); }
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) leaf(x, u + q * w * 0.05, v - h * (0.02 + i * 0.075), q * (0.95 - i * 0.16), w * (0.3 - i * 0.045), w * 0.1);
    x.fillStyle = x.strokeStyle = g; leaf(x, u, v + h * 0.13, 0, h * 0.34, w * 0.17); x.lineWidth = w * 0.065; x.lineCap = 'round'; for (const q of [-1, 1]) { x.beginPath(); x.moveTo(u, v + h * 0.2); x.bezierCurveTo(u + q * w * 0.34, v + h * 0.19, u + q * w * 0.32, v + h * 0.02, u + q * w * 0.17, v - h * 0.04); x.stroke(); }
  };

  /* ---------- জামার বুক ---------- */
  Z.torso = (c, g, kid, fem) => once(['t', c, g, kid, fem].join(), () => {
    const s = thread(g), A = 1024, art = document.createElement('canvas'); art.width = art.height = A; const x = art.getContext('2d'), U = (v) => (v + 0.25) * A * 2, V = (y) => (0.45 - y) * A * 2, u = A * 2; x.fillStyle = c; x.fillRect(0, 0, A, A);
    { // গলা থেকে নামা পট্টি, নিচে চোখা
      const w = 0.031, y0 = 0.45, y1 = 0.125, tip = 0.082, plate = (k, a) => { x.beginPath(); x.moveTo(U(-w * k), V(y0)); x.lineTo(U(-w * k), V(y1 + a)); x.lineTo(U(0), V(tip + a)); x.lineTo(U(w * k), V(y1 + a)); x.lineTo(U(w * k), V(y0)); };
      x.fillStyle = mix(c, s, 0.16); plate(1, 0); x.fill(); x.lineJoin = 'round'; x.strokeStyle = s; x.lineWidth = u * 0.0024; plate(1.02, 0); x.stroke(); plate(0.72, 0.012); x.stroke(); x.fillStyle = s; const per = []; for (let y = y0; y > y1; y -= 0.0105) for (const q of [-1, 1]) per.push([q * w, y, q]); for (let i = 1; i < 5; i++) for (const q of [-1, 1]) per.push([q * w * (1 - i / 5), L(y1, tip, i / 5), q * 0.5]); per.push([0, tip, 0]);
      for (const [a, b, q] of per) { x.beginPath(); x.arc(U(a + q * 0.0035), V(b - (Math.abs(q) < 1 ? 0.0035 : 0)), u * 0.0034, 0, 7); x.fill(); leaf(x, U(a + q * 0.006), V(b - (Math.abs(q) < 1 ? 0.007 : 0)), q ? q * (Math.abs(q) < 1 ? 2.6 : PI / 2) : PI, u * 0.0085, u * 0.0028); }
      for (let y = 0.435; y > 0.13; y -= 0.0165) for (const q of [-1, 1]) leaf(x, U(q * w * 0.79), V(y), q * 0.35, u * 0.0135, u * 0.0036);
      x.strokeStyle = g; x.lineWidth = u * 0.0042; plate(0.52, 0.022); x.stroke(); x.fillStyle = mix(c, '#ffffff', 0.4); plate(0.44, 0.03); x.fill(); x.fillStyle = s; for (let y = 0.42; y > 0.16; y -= 0.05) for (let j = 0; j < 6; j++) leaf(x, U(0), V(y - 0.025), j * PI / 3, u * 0.0105, u * 0.003);
      x.fillStyle = s; for (const [y, k] of [[0.071, 0.0042], [0.0625, 0.0034], [0.0555, 0.0026]]) { x.beginPath(); x.arc(U(0), V(y), u * k, 0, 7); x.fill(); } // নিচে তিন ফোঁটা
    }
    drop(x, U(0.099), V(0.222), u * 0.058, u * 0.142, g, s);
    // (x, y) মাপে আঁকা নকশাটা জামার জালের ঘরে বসানো
    const src = x.getImageData(0, 0, A, A).data, cv = B3.FILM.prof(fem, kid), t = K.canvas(1536, 1024, (o, W, H) => { o.fillStyle = c; o.fillRect(0, 0, W, H); const im = o.getImageData(0, 0, W, H), d = im.data; for (let j = 0; j < H; j++) { const [r, y] = cv(j / (H - 1)), py = Math.round(V(y)); if (py < 0 || py >= A) continue; for (let i = W * 0.26 | 0; i < W * 0.74; i++) { const a = (i / W * 2 - 1) * PI, px = Math.round(U(Math.sin(a) * r)); if (px < 0 || px >= A) continue; const q = (py * A + px) * 4, z = (j * W + i) * 4; d[z] = src[q]; d[z + 1] = src[q + 1]; d[z + 2] = src[q + 2]; } } o.putImageData(im, 0, 0); });
    return clothMat(t);
  });
  /* ---------- ঝুল, হাতা, গলার পাড় ---------- */
  Z.skirt = (c, g) => once(['s', c, g].join(), () => clothMat(K.canvas(2048, 1024, (x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); border(x, W, H * 0.905, H * 0.082, 30, g, thread(g)); })));
  Z.band = (c, g, n) => once(['b', c, g, n].join(), () => clothMat(K.canvas(1024, 128, (x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); border(x, W, 8, 112, n, g, thread(g)); })));
  Z.collar = (p, fem) => { const m = Z.band(p.topColor, p.workColor || '#3f8f6a', 9), q = [[0.086, 0.4], [0.0845, 0.425], [0.079, 0.472], [0.0765, 0.479], [0.072, 0.472], [0.072, 0.43]]; return lathe(q, m, 36).sc(fem ? 0.95 : 1.02, 1, fem ? 0.95 : 1); };
  Z.cuff = (p, r) => lathe([[r * 0.98, -0.2], [r * 1.04, -0.198], [r * 0.985, -0.152], [r * 0.95, -0.15]], Z.band(p.topColor, p.workColor || '#3f8f6a', 10), 30);

  /* ---------- কুঁচি পায়জামা: উপরে ঢিলা, গোড়ালিতে জমা ভাঁজ ---------- */
  Z.kuchi = (r0, len, m, seed, k = 1) => mk(K.geo(['kuchi', r0.toFixed(3), len.toFixed(3), Math.round(seed * 5), k.toFixed(2)].join(), () => B3.FILM.rings(64, 40, (v, a) => {
    const h = a + seed * 4, low = S((v - 0.42) / 0.22), end = S((v - 0.93) / 0.05); let r = L(r0, 0.094 * k, S(v / 0.4)); r = L(r, 0.06 * k, S((v - 0.5) / 0.45)); r = L(r, 0.047 * k, end);
    const w = v * 5.6 + 0.75 * Math.sin(h + 0.6) + 0.3 * Math.sin(h * 2 + 2), f = Math.pow(Math.abs(Math.sin(w * PI)), 0.7) - 0.45; r += k * (0.0125 * low * (1 - end) * f + 0.004 * (1 - low) * Math.sin(h * 4 + v * 5) * S(v / 0.2)); return [Math.sin(a) * r, -len * v - 0.012 * low * Math.cos(h) * (1 - end), Math.cos(a) * r];
  })), m);

  /* ---------- নকশা করা উঁচু টুপি ---------- */
  Z.cap = (g, p) => {
    const c = p.headColor, a = p.workColor || '#3f8f6a', side = once(['c', c, a].join(), () => clothMat(K.canvas(2048, 512, (x, W, H) => {
      const s = thread(a), lt = mix(c, s, 0.5), ring = (y, h, q) => { x.fillStyle = q; x.fillRect(0, H * y, W, H * h); }; ring(0, 1, c); for (const [y, h] of [[0.09, 0.035], [0.15, 0.012], [0.215, 0.03], [0.665, 0.03], [0.72, 0.012], [0.775, 0.055]]) ring(y, h, lt); ring(0.955, 0.03, a);
      { const y0 = H * 0.25, h = H * 0.41, n = 26, w = W / n; ring(0.25, 0.41, mix(c, s, 0.3)); x.save(); x.beginPath(); x.rect(0, y0, W, h); x.clip(); for (let i = -1; i <= n; i++) for (let j = 0; j < 3; j++) { const u = (i + (j % 2) * 0.5) * w, v = y0 + j * h / 2; x.strokeStyle = s; for (const [k, l] of [[1, 5], [0.72, 2.5], [0.44, 2.5]]) { x.lineWidth = l; x.beginPath(); x.moveTo(u, v - h * 0.5 * k); x.lineTo(u + w * 0.5 * k, v); x.lineTo(u, v + h * 0.5 * k); x.lineTo(u - w * 0.5 * k, v); x.closePath(); x.stroke(); } x.fillStyle = mix(c, '#ffffff', 0.5); for (let k = 0; k < 4; k++) leaf(x, u, v, k * PI / 2, h * 0.17, h * 0.06); } x.restore(); vine(x, W, H * 0.845, H * 0.09, 44, lt); }
      { const u = W / 2, v = H * 0.5, D = (k, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(u + 6 * k, v - 205 * k); x.bezierCurveTo(u + 18 * k, v - 95 * k, u + 84 * k, v - 40 * k, u + 66 * k, v + 58 * k); x.bezierCurveTo(u + 48 * k, v + 128 * k, u - 48 * k, v + 128 * k, u - 66 * k, v + 58 * k); x.bezierCurveTo(u - 82 * k, v - 30 * k, u - 12 * k, v - 85 * k, u + 6 * k, v - 205 * k); x.fill(); }; x.translate(u, v); x.scale(0.86, 0.86); x.translate(-u, -v); D(1.12, c); D(1, a); x.save(); x.translate(0, 10); D(0.76, mix(c, '#ffffff', 0.4)); x.restore(); x.fillStyle = a; leaf(x, u, v + 78, 0, 128, 34); leaf(x, u, v + 78, -0.85, 74, 24); leaf(x, u, v + 78, 0.85, 74, 24); x.setTransform(1, 0, 0, 1, 0, 0); } // সামনের বুটি: ফোঁটার ভেতরে তিন পাতা
    }))), top = mat(mix(c, '#ffffff', 0.2), { ds: 1 }), H = 0.262, q = G();
    const wall = lathe([[0.326, 0], [0.333, 0.03], [0.337, 0.12], [0.333, 0.215], [0.324, H]], side, 64); wall.rotation.y = PI; // ছবির মাঝখানটা সামনে
    q.add(wall, lathe([[0.324, H], [0.316, H + 0.013], [0.27, H + 0.026], [0.12, H + 0.036], [0, H + 0.038]], top, 48), lathe([[0.3, 0.004], [0.324, -0.006], [0.331, 0.004]], mat(c, { ds: 1 }), 48), tor(0.322, 0.0065, mix(c, thread(a), 0.35), PI * 2, 48).at(0, H + 0.004, 0).rot(PI / 2, 0, 0), sph(0.032, c, 16).at(0, H + 0.046, 0).sc(1, 0.7, 1), sph(0.02, thread(a), 14).at(0, H + 0.08, 0), cone(0.011, 0.05, c, 10).at(0, H + 0.115, 0));
    g.add(q.at(0, 0.158, -0.03).sc(1.16, 0.98, 1.12).rot(-0.1, 0, 0));
  };
  X.head.naksha = { n: ['নকশা করা টুপি', 'Embroidered cap'], f: Z.cap }; B3.CHAR_FIELDS.find((f) => f.k === 'head').o.splice(2, 0, { v: 'naksha', n: X.head.naksha.n });
})(window.B3);
