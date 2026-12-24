/* face.js: "গল্প" ধাঁচের চরিত্রের মুখ, চুল, দাড়ি আর জরির কাপড়।
   মাথাটা গণিত দিয়ে খোদাই করা (নাক, গাল, ঠোঁট, থুতনি), তার উপর চোখ-ভুরু-ঠোঁট ক্যানভাসে আঁকা, তাই পলক, তাকানো, কথা বলা সব চলে।
   মাপ মাথার নিজের এককে: নাকের ডগা z প্রায় 0.34, চিবুক y প্রায় -0.37 */
(function (B3) {
  'use strict';
  const T3 = THREE, K = B3.K, PI = Math.PI, { G, live, mat, sph, cyl, tor, lathe, tube, mk } = K, PS = [-1, 1];
  const L = B3.lerp, C = B3.clamp, SM = B3.smooth;
  const mix = (a, b, k) => '#' + new T3.Color(a).lerp(new T3.Color(b), k).getHexString();
  const gold = () => mat('#f0b93a', { metal: 0.85, rough: 0.28 });

  /* ---------- মাথা খোদাই ---------- */
  //            y,     পাশে,  সামনে, পিছনে
  const TAB = [[0.335, 0, 0, 0], [0.325, 0.09, 0.09, 0.1], [0.285, 0.17, 0.175, 0.19], [0.2, 0.238, 0.25, 0.27], [0.09, 0.268, 0.285, 0.315], [-0.03, 0.266, 0.287, 0.31], [-0.13, 0.247, 0.281, 0.27], [-0.215, 0.208, 0.27, 0.2], [-0.285, 0.157, 0.252, 0.12], [-0.335, 0.1, 0.208, 0.06], [-0.362, 0.048, 0.11, 0.02], [-0.368, 0, 0, 0]];
  const JAW = { f: [0, 0, 0, 0], m: [0.012, 0.024, 0.032, 0.03], kid: [0.018, 0.028, 0.02, 0.008], rak: [0.035, 0.065, 0.085, 0.075] };
  const spline = (a, u) => { const n = a.length - 1, i = Math.min(n - 1, Math.floor(u)), t = u - i, p = (k) => a[C(k, 0, n)], [b, c, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return 0.5 * (2 * c + (d - b) * t + (2 * b - 5 * c + 4 * d - e) * t * t + (3 * c - b - 3 * d + e) * t * t * t); };
  // বাঙালি চেহারা: মুখের গড়ন [পাশে, চোয়াল, থুতনি নামা, গাল] আর নাক [পাশে, সামনে, ডগা]
  const FACE = { oval: [1, 0.004, 0, 1], round: [1.05, 0.022, 0.012, 1.7], long: [0.95, 0.002, -0.02, 0.7], square: [1.02, 0.034, -0.004, 0.8] }, NOSE = { mid: [1.18, 0.9, 1], wide: [1.5, 0.86, 1.25], sharp: [0.95, 1.12, 0.6], small: [1.1, 0.68, 0.9] };
  const sculpt = (kind, old, bn = '') => K.geo('sculpt' + kind + old + bn, () => {
    const [fc, ns] = bn ? [FACE[bn.split('-')[0]] || FACE.oval, NOSE[bn.split('-')[1]] || NOSE.mid] : [[1, 0, 0, 1], [1, 1, 0]];
    const T = TAB.map((r) => [...r]); JAW[kind].forEach((v, i) => { T[6 + i][1] += v * (bn && kind === 'kid' ? 0.2 : 1); }); if (kind === 'kid') for (let i = 8; i < 12; i++) T[i][0] += 0.028; if (old) { T[6][1] -= 0.014; T[7][1] -= 0.006; }
    if (bn) { for (const r of T) r[1] *= fc[0]; [0.4, 0.8, 1, 0.9].forEach((k, i) => { T[6 + i][1] += fc[1] * k * (kind === 'kid' ? 0.25 : 1); }); for (let i = 8; i < 12; i++) T[i][0] += fc[2]; }
    const col = (k) => T.map((r) => r[k]), Y = col(0), A = col(1), F = col(2), B = col(3), rows = [], N = 78, nose = { f: 0.86, m: 1.1, kid: 0.66, rak: 1.5 }[kind] * ns[1];
    const at = (y) => { let a = 0, b = Y.length - 1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (spline(Y, m) > y) a = m; else b = m; } return (a + b) / 2; };
    for (let i = 0; i < 9; i++) rows.push(at(0.335) + (at(0.1) - at(0.335)) * Math.pow(i / 9, 0.8)); for (let i = 0; i < 46; i++) rows.push(at(0.1 - i / 45 * 0.36)); const e0 = rows[rows.length - 1]; for (let i = 1; i <= 9; i++) rows.push(e0 + (Y.length - 1 - e0) * i / 9);
    const g = (x, y, x0, y0, sx, sy) => Math.exp(-(((Math.abs(x) - x0) / sx) ** 2) - (((y - y0) / sy) ** 2));
    const pos = [], idx = [];
    for (const u of rows) for (let j = 0; j <= N; j++) {
      const q = j / N * 2 - 1, f = PI * Math.sign(q) * Math.pow(Math.abs(q), 1.45), y = spline(Y, u), s = Math.max(0, spline(A, u)), c = Math.cos(f), d = Math.max(0, spline(c > 0 ? F : B, u));
      const x = s * Math.sign(Math.sin(f)) * Math.pow(Math.abs(Math.sin(f)), 0.9); let z = d * c, yy = y;
      if (c > 0) {
        const t = C((0.055 - y) / 0.14, 0, 1), fall = y < -0.085 ? Math.exp(-(((y + 0.085) / 0.017) ** 2)) : 1, w = (0.016 + 0.012 * t) * (bn ? L(1.25, ns[0], t) : 1), up = y > 0.055 ? Math.exp(-(((y - 0.055) / 0.03) ** 2)) : 1;
        z += c * nose * ((0.01 + 0.052 * Math.pow(t, 1.25)) * fall * up * Math.exp(-((x / w) ** 2)) + 0.02 * g(x, y, 0.026 * (kind === 'rak' ? 1.4 : ns[0]), -0.09, 0.014 * (bn ? 1.15 : 1), 0.013 * (bn ? 1.25 : 1)) + 0.013 * ns[2] * g(x, y, 0, -0.068, 0.024 * ns[0], 0.02));
        z += c * (-0.023 * g(x, y, 0.108, 0.02, 0.062, 0.042) + 0.014 * g(x, y, 0.112, 0.014, 0.046, 0.03) + 0.009 * g(x, y, 0.1, 0.09, 0.08, 0.026) + (old ? 0.004 : 0.012) * fc[3] * g(x, y, 0.15, -0.09, 0.062, 0.055) + 0.015 * g(x, y, 0, -0.29, 0.062, 0.04) - 0.009 * g(x, y, 0, -0.238, 0.05, 0.015));
        z += c * 0.013 * Math.exp(-((x / 0.05) ** 2)) * (Math.exp(-(((y + 0.18) / 0.013) ** 2)) + 1.15 * Math.exp(-(((y + 0.208) / 0.015) ** 2)));
        if (old) z -= c * 0.01 * g(x, y, 0.12, -0.15, 0.03, 0.05);
      }
      pos.push(x, yy, z);
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals();
    const nn = o.attributes.normal; for (let i = 0; i < rows.length; i++) { const a = i * (N + 1), b = a + N, v = new T3.Vector3(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, v.x, v.y, v.z); nn.setXYZ(b, v.x, v.y, v.z); } // পিছনের জোড়া মসৃণ
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push((pos[i] + 0.3) / 0.6, (pos[i + 1] + 0.4) / 0.75); o.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); o.userData = { rows: rows.length, N }; return o;
  });
  // খোদাই করা মাথার একটা অংশ (সামনের মুখ বা দাড়ির জায়গা), দরকারে একটু ফুলিয়ে
  const part = (o, keep, push) => { const p = o.attributes.position, n = o.attributes.normal, id = o.index.array, idx = [], ok = []; for (let i = 0; i < p.count; i++) ok.push(keep(p.getX(i), p.getY(i), p.getZ(i))); for (let i = 0; i < id.length; i += 3) if (ok[id[i]] && ok[id[i + 1]] && ok[id[i + 2]]) idx.push(id[i], id[i + 1], id[i + 2]); const g = o.clone(); g.setIndex(idx); if (push) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = push(p.getX(i), p.getY(i), p.getZ(i)); q.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } g.computeVertexNormals(); } return g; };

  /* ---------- মুখ আঁকা ---------- */
  const S = 1100, W = 660, H = 825;
  function painter(p, o) {
    const tex = K.canvas(W, H, () => { }, true); tex.anisotropy = 8; const x = tex.image.getContext('2d'); let last = '';
    const sh = B3.shapeOf(p), EG = 0.026 * sh('eyeGap'), EU = 0.032 * sh('eyeY'), EK = 1 + 0.3 * sh('eyeS'), EW = 1 + 0.2 * sh('eyeW'), MW = 1 + 0.36 * sh('mouthW'), LT = 1 + 0.55 * sh('lipT'); const { kind, old, race } = o, fem = p.lash, bn = p.style === 'bangali', skin = p.skin, rak = race === 'rakshas' || race === 'khokkos', X = (v) => (v + 0.3) * S, Y = (v) => (0.35 - v) * S;
    const dark = mix(skin, '#2a0c06', 0.62), shade = mix(skin, '#5a1a10', 0.45), hw = { f: 0.064, m: bn ? 0.059 : 0.056, kid: bn ? 0.066 : 0.061, rak: 0.066 }[kind] * EK * EW, hh = { f: 0.041, m: bn ? 0.037 : 0.032, kid: bn ? 0.052 : 0.047, rak: 0.05 }[kind] * EK;
    const lip = p.lipColor || (bn ? mix(fem ? '#b23a48' : '#8f3a34', skin, fem ? (old ? 0.6 : kind === 'kid' ? 0.55 : 0.3) : 0.5) : fem ? mix('#c01f3c', skin, old ? 0.6 : kind === 'kid' ? 0.45 : 0.12) : mix(skin, '#9a2a2a', 0.36)), browC = p.browColor || mix(p.hairColor, '#140c08', old ? 0 : 0.35), rd = o.rd || {}, iris = p.eyeColor || rd.iris || (rak ? '#d4180f' : bn ? '#43200e' : '#5a2c12'), white = rd.white || '#fffaf2';
    const loc = (cx, cy, s, f) => { x.save(); x.translate(X(s * cx), Y(cy)); x.scale(s * S, -S); f(); x.restore(); };
    const soft = (cx, cy, r, c, a) => { const q = x.createRadialGradient(X(cx), Y(cy), 1, X(cx), Y(cy), r * S), k = new T3.Color(c), v = [k.r, k.g, k.b].map((n) => Math.round(T3.MathUtils.clamp(n <= 0.0031308 ? n * 12.92 : 1.055 * Math.pow(n, 1 / 2.4) - 0.055, 0, 1) * 255)).join(','); q.addColorStop(0, `rgba(${v},${a})`); q.addColorStop(1, `rgba(${v},0)`); x.fillStyle = q; x.fillRect(X(cx) - r * S, Y(cy) - r * S, r * 2 * S, r * 2 * S); };
    const dot = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X(a), Y(b), r * S, 0, 7); x.fill(); };
    const line = (pts, w, c, a = 1) => { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w * S; x.lineCap = 'round'; x.beginPath(); x.moveTo(X(pts[0]), Y(pts[1])); if (pts.length === 4) x.lineTo(X(pts[2]), Y(pts[3])); else x.quadraticCurveTo(X(pts[2]), Y(pts[3]), X(pts[4]), Y(pts[5])); x.stroke(); x.globalAlpha = 1; };
    const eye = (s, f, shut) => loc(0.109 + EG, 0.014 + EU, s, () => { x.rotate(0.3 * sh('eyeTilt'));
      const arc = bn && !shut && f.sm > 0.6 && f.eo < 0.3, eo = shut || arc ? 0 : C(f.eo, 0, 1.25), tilt = rak ? 0.024 : fem ? 0.014 : 0.008, up = (k) => L(arc && k < 0.5 ? hh * 0.6 : -hh * 0.78, hh * (fem ? 1.42 : 1.32), k), lo = -hh * 0.98;
      const upper = (k, d = 0) => x.bezierCurveTo(-hw * 0.5, up(k) + d, hw * 0.55, up(k) * 1.04 + d, hw, tilt + d * 0.4), path = (k) => { x.beginPath(); x.moveTo(-hw, -0.009); upper(k); x.bezierCurveTo(hw * 0.5, lo, -hw * 0.45, lo, -hw, -0.009); x.closePath(); };
      path(1.05); x.fillStyle = mix(skin, fem ? '#7a2a3a' : '#5a1a10', fem ? 0.34 : 0.22); x.fill();
      if (eo > 0.07) {
        path(eo); x.save(); x.clip(); x.fillStyle = white; x.fillRect(-0.1, -0.1, 0.2, 0.2);
        const ix = C(f.lx, -1.2, 1.2) * s * 0.02, iy = C(f.ly, -1.2, 1.2) * 0.014 + 0.003, R = hh * (rak ? 0.62 : 0.9), g = x.createRadialGradient(ix, iy - R * 0.45, R * 0.1, ix, iy, R); g.addColorStop(0, mix(iris, '#ffb45a', 0.5)); g.addColorStop(0.6, iris); g.addColorStop(1, mix(iris, '#100502', 0.72));
        x.fillStyle = g; x.beginPath(); x.arc(ix, iy, R, 0, 7); x.fill(); x.fillStyle = '#0a0504'; x.beginPath(); if (rak) x.ellipse(ix, iy, R * 0.2, R * 0.72, 0, 0, 7); else x.arc(ix, iy, R * 0.52, 0, 7); x.fill();
        const h = x.createLinearGradient(0, up(eo) * 0.85, 0, up(eo) * 0.85 - hh * 0.95); h.addColorStop(0, 'rgba(60,15,20,.55)'); h.addColorStop(1, 'rgba(60,15,20,0)'); x.fillStyle = h; x.fillRect(-0.1, -0.1, 0.2, 0.2);
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ix + R * 0.34 * s, iy + R * 0.38, R * 0.25, 0, 7); x.fill(); x.globalAlpha = 0.75; x.beginPath(); x.arc(ix - R * 0.36 * s, iy - R * 0.4, R * 0.13, 0, 7); x.fill(); x.globalAlpha = 1; x.restore();
      }
      const ink = rak ? '#0c0508' : fem ? '#0d0708' : mix(skin, '#120806', 0.86); x.strokeStyle = x.fillStyle = ink; x.lineCap = x.lineJoin = 'round'; // কাজল
      x.lineWidth = 0.0042; x.beginPath(); x.moveTo(-hw, -0.009); x.bezierCurveTo(-hw * 0.45, lo, hw * 0.5, lo, hw, tilt); x.globalAlpha = arc ? 0 : fem || rak ? 1 : 0.55; x.stroke(); x.globalAlpha = 1;
      const th = fem ? (bn ? 0.0095 : 0.0125) : rak ? 0.014 : 0.008, wx = hw + (fem ? (bn ? 0.014 : 0.03) : rak ? 0.036 : 0.008), wy = tilt + (fem ? (bn ? 0.007 : 0.017) : rak ? 0.026 : 0.002);
      x.beginPath(); x.moveTo(-hw - 0.004, -0.012); x.bezierCurveTo(-hw * 0.5, up(eo), hw * 0.55, up(eo) * 1.04, hw, tilt); x.lineTo(wx, wy); x.bezierCurveTo(hw * 0.7, up(eo) * 1.02 + th * 1.5, -hw * 0.5, up(eo) + th * 1.1, -hw - 0.004, -0.012); x.closePath(); x.fill(); x.lineWidth = 0.0025; x.stroke();
      if (fem && !old) { x.lineWidth = 0.0032; for (let i = 0; i < 4; i++) { const a = hw * (0.42 + i * 0.17), b = L(up(eo) * 0.72, tilt, 0.15 + i * 0.27) + th * 0.7; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 0.012, b + 0.004, a + 0.018 + i * 0.002, b + 0.016 - i * 0.002); x.stroke(); } }
      if (eo > 0.5) { x.globalAlpha = 0.4; x.strokeStyle = dark; x.lineWidth = 0.0032; x.beginPath(); x.moveTo(-hw * 0.8, 0.012); upper(eo, 0.021); x.stroke(); x.globalAlpha = 1; }
    });
    const brow = (s, f) => loc(0.108 + EG, (kind === 'kid' ? 0.092 : 0.086) + f.by * 0.026 + EU + 0.03 * sh('browY') + (EK - 1) * 0.05, s, () => { x.rotate(f.ba * 0.42 + (rak ? 0.34 : bn ? -0.13 : 0) + 0.4 * sh('browA')); x.scale(1 + 0.25 * sh('browL'), 1); const t = (fem ? (bn ? 0.0085 : 0.0065) : rak ? 0.017 : bn ? 0.0125 : 0.0105) * (1 + 0.7 * sh('browT')), a = fem ? 0.024 : 0.013; x.fillStyle = browC; x.globalAlpha = 0.94; x.beginPath(); x.moveTo(-0.062, -0.006 - t * 0.6); x.quadraticCurveTo(-0.06, t, -0.05, t * 0.95); x.quadraticCurveTo(0.02, a + t * 2.1, 0.078, -0.012); x.quadraticCurveTo(0.02, a - t * 0.4, -0.062, -0.006 - t * 0.6); x.fill(); x.globalAlpha = 1; });
    const mouth = (sm, op, wd = 0, pr = 0, tth = 0) => loc(0, -0.194 + (sh('mouthY') > 0 ? 0.013 : 0.024) * sh('mouthY'), 1, () => { x.scale(MW, 1); // wd: -১ গোল (উ, ও) .. ১ চওড়া (ই); pr: ঠোঁট চাপা (প ব ম); tth: নিচের ঠোঁটে দাঁত (ফ ভ)
      const rn = Math.max(0, -wd), pf = (1 + 0.38 * rn) * (1 - 0.3 * pr), w = 0.049 + Math.max(0, sm) * 0.014 * (1 - 0.8 * rn) - op * 0.011 + (rak ? 0.028 : 0) + (wd > 0 ? 0.011 * wd : 0.021 * wd) + 0.002 * pr, k = sm * (bn ? 0.023 : 0.015) * (1 - 0.7 * rn), tu = (fem ? 0.0165 : 0.012) * pf * LT, bl = (fem ? 0.021 : 0.016) * pf * LT * (1 - 0.35 * tth), go = op * 0.05, iu = -k * 0.5 + go * 0.5, il = -k * 0.75 - go * 1.6;
      if (op > 0.04) { x.beginPath(); x.moveTo(-w, k); x.quadraticCurveTo(0, iu, w, k); x.quadraticCurveTo(w * 0.7, il, 0, il); x.quadraticCurveTo(-w * 0.7, il, -w, k); x.fillStyle = '#4a0c18'; x.fill(); x.save(); x.clip(); x.fillStyle = '#dc5f6e'; x.beginPath(); x.ellipse(0, il + go * 0.12, w * 0.6, go * 0.55, 0, 0, 7); x.fill(); x.fillStyle = rak ? '#fff3c0' : '#fffdf8'; x.beginPath(); x.roundRect(-w * 0.8, iu * 0.6 - 0.0045 - go * 0.3, w * 1.6, 0.02 + go * 0.4, 0.004); x.fill(); x.restore(); }
      const lg = x.createLinearGradient(0, tu + go, 0, il - bl); lg.addColorStop(0, mix(lip, '#3a0410', 0.22)); lg.addColorStop(0.55, lip); lg.addColorStop(0.8, mix(lip, '#ffd0c8', 0.28)); lg.addColorStop(1, lip); x.fillStyle = lg;
      x.beginPath(); x.moveTo(-w - 0.002, k); x.quadraticCurveTo(-w * 0.45, tu * 0.95 + go * 0.35 + k * 0.1, -0.012, tu + go * 0.4); x.quadraticCurveTo(0, tu - 0.006 + go * 0.4, 0.012, tu + go * 0.4); x.quadraticCurveTo(w * 0.45, tu * 0.95 + go * 0.35 + k * 0.1, w + 0.002, k); x.quadraticCurveTo(0, iu, -w - 0.002, k); x.fill();
      x.beginPath(); x.moveTo(-w, k); if (op > 0.04) x.quadraticCurveTo(-w * 0.7, il, 0, il), x.quadraticCurveTo(w * 0.7, il, w, k); else x.quadraticCurveTo(0, iu, w, k); x.bezierCurveTo(w * 0.62, il - bl * 1.35, -w * 0.62, il - bl * 1.35, -w, k); x.fill();
      x.strokeStyle = mix(lip, '#1c0206', 0.66); x.lineWidth = 0.0032; x.lineCap = 'round'; x.beginPath(); x.moveTo(-w - 0.005, k + sm * 0.003); x.quadraticCurveTo(0, iu, w + 0.005, k + sm * 0.003); if (op <= 0.04) x.stroke(); if (tth) { x.fillStyle = '#fffdf8'; x.beginPath(); x.roundRect(-w * 0.55, il - 0.004, w * 1.1, 0.011, 0.003); x.fill(); }
      if (fem) { x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(0, il - bl * 0.48, w * 0.3, 0.0032, 0, 0, 7); x.fill(); }
    });
    const royal = fem && ['mukut', 'tikli', 'champa'].includes(p.head) && !rak;
    const still = () => { // যা নড়ে না
      soft(0, -0.1, 0.05, shade, 0.2); for (const s of PS) { soft(s * 0.03, -0.045, 0.034, shade, 0.17); soft(s * 0.05, 0.045, 0.04, shade, 0.14); x.fillStyle = mix(skin, '#1a0604', 0.75); x.globalAlpha = 0.7; x.beginPath(); x.ellipse(X(s * 0.0165), Y(-0.103), 0.0068 * S, 0.0042 * S, -s * 0.4, 0, 7); x.fill(); x.globalAlpha = 1; line([s * 0.03, -0.074, s * 0.041, -0.09, s * 0.031, -0.103], 0.003, dark, 0.35); }
      soft(0, -0.236, 0.045, shade, 0.2);
      if (old) { const c = dark, a = 0.28 + 0.3 * old; for (const s of PS) { line([s * 0.05, -0.105, s * 0.098, -0.14, s * 0.09, -0.215], 0.0042, c, a); line([s * 0.055, -0.045, s * 0.11, -0.068, s * 0.165, -0.035], 0.0034, c, a * 0.8); for (const d of [-0.014, 0.004, 0.02]) line([s * 0.186, 0.01 + d * 0.6, s * 0.216, 0.012 + d * 1.9], 0.003, c, a * 0.8); line([s * 0.14, -0.13, s * 0.165, -0.17, s * 0.15, -0.215], 0.003, c, a * 0.7); } for (const y of [0.152, 0.178, 0.203]) line([-0.1, y, 0, y + 0.012, 0.1, y], 0.0034, c, a * 0.8); line([-0.012, 0.075, -0.016, 0.1], 0.003, c, a); line([0.012, 0.075, 0.016, 0.1], 0.003, c, a); }
      if (royal) { for (const s of PS) for (let i = 0; i < 9; i++) { const k = i / 8, a = 0.03 + k * 0.155, b = 0.128 + Math.sin(k * 2.7) * 0.026 - k * 0.022; dot(s * a, b, i % 2 ? 0.0032 : 0.0046, '#fff6e2'); if (i % 2 === 0 && i < 8) dot(s * a, b + 0.0135, 0.0025, '#e0283c'); } for (let i = 0; i < 8; i++) dot(Math.cos(i * PI / 4) * 0.0235, 0.119 + Math.sin(i * PI / 4) * 0.0235, 0.0027, '#fff6e2'); } // চন্দনের ফোঁটা
      if (p.tip) { dot(0, 0.119, royal ? 0.0155 : 0.0125, '#c9102c'); dot(-0.003, 0.122, 0.004, 'rgba(255,190,190,.55)'); }
      if (['poita', 'namaboli'].includes(p.neck)) { line([-0.013, 0.165, 0, 0.055, 0.013, 0.165], 0.0065, '#f8e9c4'); line([0, 0.16, 0, 0.11], 0.007, '#c9102c'); }
      if (p.hair === 'jata') for (const y of [0.112, 0.13, 0.148]) line([-0.07, y, 0, y + 0.006, 0.07, y], 0.0075, '#efe6d6', 0.9);
      if (p.hair === 'jata') dot(0, 0.132, 0.011, '#c9102c');
      if (rak) { line([0, 0.2, 0, 0.1], 0.016, '#c9102c'); for (const s of PS) { line([s * 0.13, -0.075, s * 0.18, -0.09, s * 0.215, -0.07], 0.007, mix(skin, '#1a0a14', 0.6), 0.75); line([s * 0.125, -0.1, s * 0.17, -0.118, s * 0.2, -0.1], 0.006, mix(skin, '#1a0a14', 0.6), 0.75); soft(s * 0.109, 0.014, 0.1, '#1a0410', 0.5); } line([-0.03, 0.06, 0, 0.05, 0.03, 0.06], 0.004, dark, 0.7); }
    };
    return { tex, draw(f, m, t, lp) {
      const Q = (v, n) => Math.round(v * n) / n, tr = f.tr > 0.3 ? (t * 0.7) % 1 : -1, q = { eo: Q(f.eo, 16), lx: Q(f.lx, 14), ly: Q(f.ly, 14), by: Q(f.by, 14), ba: Q(f.ba, 14), sm: Q(f.s, 6) }, wk = Q(f.wk || 0, 8), wl = Q(f.wl || 0, 8), s = Q(rak ? f.s - 0.35 * (f.s === 0) : f.s + (bn ? 0.95 : 0.66) * (1 - Math.min(1, Math.abs(f.s) * 2)), 14), op = Q(m, 22), wd = lp ? Q(lp.w * lp.on, 8) : 0, pr = lp ? Q(lp.c, 3) : 0, tth = lp && lp.f > 0.5 ? 1 : 0, bl = Q(f.bl, 8), key = [wk, wl, q.sm, q.eo, q.lx, q.ly, q.by, q.ba, s, op, wd, pr, tth, bl, Q(tr, 24)].join(); if (key === last) return; last = key;
      x.clearRect(0, 0, W, H); for (const a of PS) soft(a * 0.152, -0.088, 0.085, fem ? '#e0304a' : '#d04030', (rak ? 0.1 : bn ? 0.05 : fem ? 0.17 : 0.09) + (bn ? 0.26 : 0.4) * bl);
      still(); for (const a of PS) { const wq = a < 0 ? wk : wl; eye(a, wq ? { ...q, eo: q.eo * (1 - wq) } : q, p.blind || (p.oneEye && a > 0)); brow(a, q); } mouth(s, op, wd, pr, tth);
      if (tr >= 0) for (const a of PS) { const k = (tr + (a > 0 ? 0.5 : 0)) % 1, y = -0.035 - k * 0.2; x.fillStyle = 'rgba(190,232,255,.4)'; x.fillRect(X(a * (0.125 + EG)) - 3, Y(-0.03), 6, (-0.03 - y) * S); dot(a * (0.125 + EG), y, 0.011, 'rgba(200,238,255,.92)'); dot(a * (0.125 + EG) - 0.003, y + 0.003, 0.0035, '#ffffff'); }
      tex.needsUpdate = true;
    } };
  }

  /* ---------- চুল ---------- */
  const hairs = new Map();
  const hairMat = (c) => { if (!hairs.has(c)) { const t = K.canvas(512, 64, (x) => { const r = B3.rng(8); x.fillStyle = c; x.fillRect(0, 0, 512, 64); for (let i = 0; i < 420; i++) { x.globalAlpha = 0.08 + r() * 0.2; x.fillStyle = r() < 0.6 ? mix(c, '#000000', 0.7) : mix(c, '#b98a6a', 0.22); x.fillRect(r() * 512, 0, 1 + r() * 3, 64); } }); t.wrapS = t.wrapT = T3.RepeatWrapping; const m = new T3.MeshStandardMaterial({ map: t, roughness: 0.5, envMapIntensity: 0.7, side: T3.DoubleSide }); hairs.set(c, m); } return hairs.get(c); };
  // চুলের গোছা: গোড়ায় মোটা, আগায় সরু
  const lock = (pts, r, m, flat = 0.55, seg = 16, tip = 0.06) => {
    const c = new T3.CatmullRomCurve3(pts.map((p) => new T3.Vector3(...p))), fr = c.computeFrenetFrames(seg), R = 8, pos = [], uv = [], idx = [], v = new T3.Vector3(), up = new T3.Vector3(), sd = new T3.Vector3();
    for (let i = 0; i <= seg; i++) { const k = i / seg, a = c.getPoint(k), tg = fr.tangents[i], w = r * L(0.55, 1, SM(k / 0.25)) * L(1, tip, Math.pow(C((k - 0.45) / 0.55, 0, 1), 1.4)); up.set(a.x, 0.02, a.z).addScaledVector(tg, -up.dot(tg)).normalize(); sd.crossVectors(tg, up).normalize(); up.crossVectors(sd, tg); for (let j = 0; j <= R; j++) { const q = j / R * PI * 2; v.copy(a).addScaledVector(sd, Math.cos(q) * w).addScaledVector(up, Math.sin(q) * w * flat); pos.push(v.x, v.y, v.z); uv.push(j / R * 0.35, k); if (i < seg && j < R) { const b = i * (R + 1) + j; idx.push(b, b + 1, b + R + 1, b + 1, b + R + 2, b + R + 1); } } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return mk(g, m);
  };
  // মাথা ঢাকা চুল: খোদাই করা মাথারই ফোলানো অংশ, কপালে সিঁথির রেখা
  const cap0 = (o, m, line, puff) => { const g = part(o, (x, y, z) => y > line(x, z), (x, y, z) => 0.012 + puff(x, y, z)); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(Math.atan2(p.getX(i), p.getY(i) + 0.12)) * 1.1 + (p.getX(i) > 0 ? 0.5 : 0), p.getZ(i)); return mk(g, m); };
  // মসৃণ কিনারার চুল (বাঙালি চেহারা): রেখার নিচে চুল চামড়ার ভেতরে ডুবে যায়, তাই কাটা-কাটা দেখায় না
  // film: রেখা থেকে আসল দূরত্ব ধরে চুলের কিনারা, তাই কানের পাশে কাটা-কাটা হয় না
  const capS = (o, m, line, th) => { const film = o.userData.film, dist = (x, y, z) => { const h = 0.004, v = line(x, z), a = (line(x + h, z) - line(x - h, z)) / (2 * h), b = (line(x, z + h) - line(x, z - h)) / (2 * h); return (y - v) / Math.sqrt(1 + a * a + b * b); }, g = film ? part(o, (x, y, z) => dist(x, y, z) > -0.03, (x, y, z) => { const d = dist(x, y, z); return L(-0.012, th(x, y, z), SM((d + 0.006) / 0.034)); }) : part(o, (x, y, z) => y > line(x, z) - 0.06, (x, y, z) => L(-0.014, th(x, y, z), SM((y - line(x, z)) / 0.04))), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(Math.atan2(p.getX(i), p.getY(i) + 0.12)) * 1.1 + (p.getX(i) > 0 ? 0.5 : 0), p.getZ(i)); return mk(g, m); };
  const MLINE = (x, z) => { let v = 0.205 - Math.pow(Math.abs(x) / 0.27, 3) * 0.13; v = L(v, -0.045, SM((0.14 - z) / 0.05)); v = L(v, 0.06, SM((0.055 - z) / 0.03)); return L(v, -0.2, SM((-0.06 - z) / 0.05)); }; // কপাল, জুলফি, কানের উপর, ঘাড়
  const FLINE = (x, z) => L(0.232 - Math.pow(Math.abs(x) / 0.27, 2) * 0.17, -0.24, SM((0.1 - z) / 0.13));
  function hairBn(p, o, geo, own) {
    const g = G(), h = p.hair, m = hairMat(p.hairColor), r = B3.rng(o.seed), fem = p.lash; if (h === 'none' || p.head === 'hijab') return g;
    const cover = ['tupi', 'pagri', 'cap', 'helmet', 'police', 'chef', 'nurse', 'monkey', 'mathal', 'crown', 'beret', 'ghomta'].includes(p.head), top = cover ? 0.3 : 1, up = (y) => SM((y - 0.05) / 0.2);
    if (h === 'bald') { g.add(capS(geo, m, (x, z) => Math.max(MLINE(x, z), L(-1, 0.5, SM((z - 0.0) / 0.03))), (x, y, z) => L(0.013, -0.014, SM((y - 0.1 - Math.max(0, -z) * 0.25) / 0.05)))); return g; }
    if (h === 'tiki' || !['short', 'side', 'curly', 'spiky', 'long', 'bun', 'braids'].includes(h)) return hair({ ...p, style: 'golpo' }, o, geo, own);
    if (!fem) {
      const long = h === 'long', line = long ? (x, z) => Math.min(MLINE(x, z), L(0.2, -0.26, SM((0.09 - z) / 0.06))) : MLINE;
      const th = { short: (x, y, z) => 0.016 + top * 0.036 * up(y) + top * 0.02 * SM((z - 0.02) / 0.15) * up(y), side: (x, y, z) => 0.016 + top * up(y) * (0.036 + 0.034 * SM((x + 0.1) / 0.05) * SM((z + 0.05) / 0.2) - 0.02 * Math.exp(-(((x + 0.105) / 0.014) ** 2)) * SM((z + 0.05) / 0.1)), curly: (x, y, z) => 0.024 + (0.012 + top * 0.04 * up(y)) + 0.011 * top * (Math.sin(x * 62 + z * 21) * Math.sin(y * 58) + Math.sin(z * 64 + 2) * Math.sin(x * 40 + y * 30)), spiky: (x, y) => 0.016 + top * 0.034 * up(y), long: (x, y) => 0.024 + top * 0.034 * up(y) }[h] || ((x, y) => 0.02 + 0.03 * up(y));
      g.add(capS(geo, m, line, th));
      if (h === 'spiky' && !cover && geo.userData.film) for (let i = 0; i < 34; i++) { const a = i * 2.4 + r() * 0.3, q = 0.03 + 0.031 * Math.sqrt(i), x = Math.sin(a) * q, z = Math.cos(a) * q + 0.02, l = 0.75 + r() * 0.5, y = 0.325 - q * q * 3.1; g.add(lock([[x, y - 0.02, z], [x * 1.18 + 0.006, y + 0.032 * l, z * 1.12 + 0.012], [x * 1.42 + 0.022, y + 0.066 * l, z * 1.3 + 0.034]], 0.046, m, 0.7, 7, 0.06)); }
      else if (h === 'spiky' && !cover) for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.035 + 0.036 * Math.sqrt(i), x = Math.sin(a) * q, z = Math.cos(a) * q + 0.03; g.add(lock([[x, 0.31 - q * q * 3, z], [x * 1.25, 0.385 - q * q * 3, z * 1.2], [x * 1.55 + 0.02, 0.455 - q * q * 3.2, z * 1.45 + 0.025]], 0.06, m, 0.8, 8, 0.05)); }
      if (long) for (let i = 0; i < 9; i++) { const k = i / 8 * 2 - 1, a = PI + k * 1.3, x = Math.sin(a), z = Math.cos(a); g.add(lock([[x * 0.24, 0.1, z * 0.27], [x * 0.29, -0.12, z * 0.29 - 0.01], [x * 0.27, -0.42 - r() * 0.05, Math.min(-0.1, z * 0.27)]], 0.075, m, 0.6, 14, 0.2)); }
      return g;
    }
    const kid = o.kind === 'kid', th = (x, y, z) => 0.02 + (cover ? 0.3 : 1) * (0.03 * up(y) + 0.016 * Math.exp(-(((Math.abs(x) - 0.12) / 0.07) ** 2)) * SM((z - 0.02) / 0.12) * up(y) - 0.016 * Math.exp(-((x / 0.012) ** 2)) * SM((y - 0.2) / 0.05)) + (z < 0 ? 0.014 : 0) + (h === 'curly' ? 0.012 * (Math.sin(x * 60 + z * 20) * Math.sin(y * 56) + 0.6) : 0), line = h === 'short' || h === 'curly' || h === 'spiky' ? (x, z) => L(FLINE(x, z), -0.2, SM((0.06 - z) / 0.1)) : ['bun', 'braids'].includes(h) ? (x, z) => { let v = L(0.232 - Math.pow(Math.abs(x) / 0.27, 2) * 0.17, 0.02, SM((0.15 - z) / 0.06)); v = L(v, 0.05, SM((0.05 - z) / 0.03)); return L(v, -0.2, SM((-0.06 - z) / 0.05)); } : FLINE;
    g.add(capS(geo, m, line, th));
    if (h === 'long') { for (let i = 0; i < 13; i++) { const k = i / 12 * 2 - 1, a = PI + k * 1.42, x = Math.sin(a), z = Math.cos(a), l = (kid ? 0.62 : 0.98) * (1 - 0.12 * Math.abs(k)) + r() * 0.05, f = r() * 6; g.add(lock([[x * 0.24, 0.1, z * 0.27], [x * 0.292, -0.1, z * 0.29 - 0.005], [x * 0.3, -0.3, Math.min(-0.06, z * 0.29) - 0.01], [x * 0.28 + Math.sin(f) * 0.012, -0.3 - l * 0.5, Math.min(-0.1, z * 0.27) - 0.04], [x * 0.24, -0.2 - l, Math.min(-0.12, z * 0.25) - 0.02]], 0.082, m, 0.55, 20, 0.22)); } }
    if (h === 'bun' && !(geo.userData.film && p.head === 'ghomta')) { g.add(sph(0.15, m, 24).at(0, -0.03, -0.375).sc(1.12, 1, 0.8), tor(0.092, 0.042, m).at(0, -0.03, -0.45)); if (p.head === 'flower') for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2; g.add(sph(0.032, i % 3 ? '#fffaf0' : '#f7b52e', 8).at(Math.cos(a) * 0.165, -0.03 + Math.sin(a) * 0.15, -0.38)); } }
    if (h === 'braids') for (const s of PS) { const hg = live(G()).at(s * 0.272, -0.1, 0), bg = G().at(-s * 0.272, 0.1, 0); hg.userData.hang = s; hg.add(bg); g.add(hg); for (let i = 0; i < 8; i++) for (const q of PS) bg.add(sph(0.047 - i * 0.0022, m, 12).at(s * 0.272 + q * 0.017, -0.13 - i * 0.066 - (q > 0 ? 0.033 : 0), 0.0 + i * 0.008).sc(0.95, 1.05, 0.9).rot(0, 0, q * 0.5)); bg.add(PS.map((q) => sph(0.052, '#d9202f', 12).at(s * 0.272 + q * 0.055, -0.68, 0.065).sc(1.2, 0.8, 0.5)), sph(0.026, '#d9202f', 10).at(s * 0.272, -0.68, 0.075), lock([[s * 0.272, -0.67, 0.06], [s * 0.275, -0.74, 0.06], [s * 0.27, -0.81, 0.065]], 0.04, m)); }
    if (p.sindur) g.add(tube([[0, 0.262, 0.262], [0, 0.325, 0.21], [0, 0.372, 0.09]], 0.0085, '#d9102c', 12, 6));
    return g;
  }
  function beardBn(p, geo) {
    const g = G(), m = hairMat(p.hairColor), z0 = 0.297, in0 = (x, y, z) => Math.min(z + 0.03, -0.01 - y, Math.max(-0.226 - y, Math.abs(x) - 0.135 - Math.max(0, y + 0.2) * 0.62)), lng = p.beard === 'long';
    if (p.beard !== 'mustache') { const o = part(geo, (x, y, z) => in0(x, y, z) > -0.04, (x, y, z) => L(-0.014, L(0.006, 0.017, SM((-0.08 - y) / 0.13)), SM((in0(x, y, z) + 0.006) / 0.045))); if (lng) { const q = o.attributes.position; for (let i = 0; i < q.count; i++) { const k = SM((-0.2 - q.getY(i)) / 0.17) * SM((q.getZ(i) + 0.02) / 0.12), c = Math.max(0, 1 - (q.getX(i) / 0.25) ** 2); q.setY(i, q.getY(i) - k * c * 0.27); q.setX(i, q.getX(i) * (1 - 0.12 * k)); if (geo.userData.film) q.setZ(i, q.getZ(i) + 0.034 * SM((-0.2 - (q.getY(i) + k * c * 0.27)) / 0.05) * c * SM(q.getZ(i) / 0.1)); } o.computeVertexNormals(); } g.add(mk(o, m)); }
    if (B3.yearsOf(p) > 17) for (const s of PS) g.add(lock([[s * 0.002, -0.14, z0 + 0.012], [s * 0.032, -0.147, z0 + 0.01], [s * 0.062, -0.158, z0 - 0.004], [s * 0.086, -0.168, z0 - 0.022]], 0.0175, m, 0.7, 16, 0.2));
    return g;
  }
  function hair(p, o, geo, own) {
    if (p.style === 'bangali') return hairBn(p, o, geo, own);
    const g = G(), h = p.hair, m = hairMat(p.hairColor), r = B3.rng(o.seed), fem = p.lash; if (h === 'none' || p.head === 'hijab') return g;
    const front = (x, z) => (z > 0 ? (fem ? 0.225 - Math.pow(Math.abs(x) / 0.27, 2.2) * 0.2 : 0.2 - Math.pow(Math.abs(x) / 0.27, 4) * 0.15) - SM((0.12 - z) / 0.12) * 0.12 : -0.1 - SM(-z / 0.2) * 0.17), puff = (x, y, z) => 0.028 * SM((y + 0.1) / 0.35) + (z < 0 ? 0.02 : 0) + (fem ? 0.012 * Math.exp(-(((Math.abs(x) - 0.1) / 0.07) ** 2)) * SM((y - 0.1) / 0.1) : 0) + 0.006 * Math.sin(x * 60);
    if (['bald', 'tiki'].includes(h)) { if (h === 'bald') g.add(cap0(geo, m, (x, z) => (Math.abs(x) > 0.18 || z < -0.2 ? -0.17 : 1), (x, y) => (y > 0.13 ? -0.03 : 0.012))); else own(g, () => { }); return g; }
    if (h === 'wild') { g.add(cap0(geo, m, front, puff)); for (let i = 0; i < 92; i++) { const y = 0.31 - (i / 92) * 0.52, a = 0.8 + r() * (PI * 2 - 1.6), q = Math.sqrt(Math.max(0.05, 0.1 - y * y * 0.8)), l = 0.2 + r() * 0.2, sx = Math.sin(a), cz = Math.cos(a), dn = -0.12 - r() * 0.3 - (0.3 - y) * 0.35; g.add(lock([[sx * q * 0.8, y, cz * q * 0.9 - 0.02], [sx * (q + l * 0.5), y + 0.1, cz * (q + l * 0.45) - 0.03], [sx * (q + l * 0.85), y + dn * 0.4, cz * (q + l * 0.75) - 0.05], [sx * (q + l * 0.95), y + dn, cz * (q + l * 0.8) - 0.04]], 0.062 + r() * 0.03, m, 0.6, 9, 0.03)); } return g; }
    if (!['short', 'side', 'curly', 'spiky', 'long', 'bun', 'braids', 'jata'].includes(h)) { own(g, () => g.add(cap0(geo, m, front, puff))); return g; }
    g.add(cap0(geo, m, front, puff));
    const back = (n, len, w, wave, spread = 1.25) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) * 2 - 1 : 0, a = PI + k * spread, x = Math.sin(a), z = Math.cos(a), l = len * (0.86 + r() * 0.2), f = r() * 6; const pts = [[x * 0.2, 0.14, z * 0.24], [x * 0.285, -0.08, z * 0.3]]; for (let j = 1; j <= 5; j++) { const q = j / 5; pts.push([x * (0.285 - q * 0.04) + Math.sin(f + q * 6) * wave * q, -0.08 - q * l, Math.min(-0.1, z * 0.29 - 0.03 - 0.05 * Math.sin(q * 3)) + Math.cos(f + q * 5) * wave * q * 0.6]); } g.add(lock(pts, w, m, 0.6, 22)); } };
    if (h === 'long' || h === 'jata') { if (fem) { back(13, 1.35, 0.07, 0.05); for (const s of PS) for (const d of [0, 1]) g.add(lock([[s * 0.02, 0.3, 0.17], [s * 0.17, 0.225, 0.2], [s * 0.262, 0.05, 0.105 - d * 0.06], [s * 0.285, -0.14, 0.06 - d * 0.07], [s * (0.27 + d * 0.02), -0.34, 0.09 - d * 0.1], [s * (0.31 + d * 0.02), -0.52 - d * 0.14, 0.12 - d * 0.1]], 0.04, m, 0.55, 22)); } else { back(11, 0.62, 0.07, 0.03); for (const s of PS) g.add(lock([[s * 0.1, 0.27, 0.12], [s * 0.25, 0.12, 0.08], [s * 0.292, -0.12, 0], [s * 0.3, -0.36, 0.02]], 0.05, m)); } if (h === 'jata') { for (let i = 0; i < 5; i++) g.add(tor(0.13 - i * 0.02, 0.05, m).at(0, 0.36 + i * 0.065, -0.05).rot(PI / 2 + 0.15, 0, i)); g.add(sph(0.06, m).at(0, 0.67, -0.03), tor(0.13, 0.02, '#7a4a24').at(0, 0.36, -0.05).rot(PI / 2 + 0.15, 0, 0)); } }
    if (h === 'bun') { g.add(sph(0.165, m).at(0, -0.06, -0.36).sc(1.1, 1, 0.82), tor(0.1, 0.045, m).at(0, -0.06, -0.45), tor(0.055, 0.035, m).at(0, -0.06, -0.49)); if (!old100(p)) for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2; g.add(sph(0.034, i % 3 ? '#fffaf0' : '#f7b52e', 8).at(Math.cos(a) * 0.17, -0.06 + Math.sin(a) * 0.16, -0.37).sc(1, 1, 0.8)); } for (const s of PS) g.add(lock([[s * 0.21, 0.13, 0.16], [s * 0.268, -0.02, 0.1], [s * 0.272, -0.15, 0.1], [s * 0.255, -0.24, 0.13]], 0.016, m)); }
    if (h === 'braids') for (const s of PS) { for (let i = 0; i < 9; i++) g.add(sph(0.058 - i * 0.003, m, 12).at(s * (0.285 + Math.sin(i) * 0.012) + (i % 2 ? 0.014 : -0.014), -0.1 - i * 0.062, 0.03 + Math.sin(i * 0.3) * 0.03).sc(1, 0.85, 0.9)); const c = '#d9202f'; g.add(sph(0.03, c, 10).at(s * 0.29, -0.66, 0.05), PS.map((q) => sph(0.05, c, 10).at(s * 0.29 + q * 0.055, -0.65, 0.05).sc(1.2, 0.8, 0.5)), lock([[s * 0.29, -0.66, 0.05], [s * 0.295, -0.74, 0.05], [s * 0.285, -0.82, 0.06]], 0.035, m)); }
    if (['curly', 'short', 'side', 'spiky'].includes(h)) { const babri = h === 'curly', n = babri ? 30 : 16; for (let i = 0; i < n; i++) { const a = babri ? 1.05 + i / (n - 1) * (PI * 2 - 2.1) : 1.35 + i / (n - 1) * (PI * 2 - 2.7), x = Math.sin(a), z = Math.cos(a), l = babri ? 0.4 + r() * 0.12 : 0.2, c = babri ? 0.045 : 0.01; g.add(lock([[x * 0.22, 0.17, z * 0.25], [x * 0.295, 0.02, z * 0.315], [x * 0.3 + c * Math.cos(i * 2), -l * 0.6, z * 0.31], [x * (0.33 + (babri ? 0.03 : -0.05)), -l, z * (0.32 + (babri ? 0.03 : -0.03))]], babri ? 0.045 : 0.04, m, 0.6, 14)); } const sw = h === 'side' || babri ? 1 : 0.4; if (!['mukut', 'crown', 'pagri', 'tupi'].includes(p.head)) for (let i = 0; i < 9; i++) { const k = i / 8 - 0.5; g.add(lock([[-0.03 + k * 0.1, 0.35, -0.05], [k * 0.3 + sw * 0.03, 0.335 - k * k * 0.12, 0.13], [k * 0.42 + sw * 0.06, 0.245 - k * k * 0.26, 0.262 - k * k * 0.3], [k * 0.5 + sw * 0.1, 0.19 - k * k * 0.3, 0.25 - k * k * 0.42]], 0.045, m, 0.5, 14)); } if (h === 'spiky') for (let i = 0; i < 9; i++) g.add(lock([[(r() - 0.5) * 0.2, 0.3, (r() - 0.5) * 0.2], [(r() - 0.5) * 0.26, 0.42, (r() - 0.5) * 0.2 + 0.05], [(r() - 0.5) * 0.4, 0.47, 0.1]], 0.04, m, 0.6, 8)); }
    if (fem && ['long', 'bun'].includes(h) && p.sindur) g.add(tube([[0, 0.24, 0.265], [0, 0.31, 0.2], [0, 0.355, 0.08]], 0.0085, '#d9102c', 12, 6)); // সিঁথির সিঁদুর
    return g;
  }
  const old100 = (p) => B3.yearsOf(p) > 60;
  function beard(p, geo, kind) {
    if (p.style === 'bangali') return beardBn(p, geo);
    const g = G(), m = hairMat(p.hairColor), r = B3.rng(3), z0 = 0.297;
    const curl = p.head === 'mukut' || p.head === 'pagri' || kind === 'rak' ? 1 : 0; for (const s of PS) g.add(lock(curl ? [[s * 0.004, -0.142, z0 + 0.012], [s * 0.05, -0.158, z0 + 0.008], [s * 0.105, -0.165, z0 - 0.025], [s * 0.148, -0.135, z0 - 0.05], [s * 0.156, -0.095, z0 - 0.05]] : [[s * 0.004, -0.144, z0 + 0.012], [s * 0.04, -0.158, z0 + 0.006], [s * 0.078, -0.185, z0 - 0.012]], curl ? 0.02 : 0.017, m, 0.75, 18, 0.12));
    if (p.beard === 'mustache') return g; const lng = p.beard === 'long';
    g.add(mk(part(geo, (x, y, z) => z > -0.06 && (y < -0.215 - 0.012 * Math.cos(x * 30) || (Math.abs(x) > 0.085 + Math.max(0, y + 0.2) * 0.62 && y < 0.0 && Math.abs(x) + y * 0.12 > 0.1)), (x, y) => 0.012 + 0.016 * SM((-0.1 - y) / 0.2)), m));
    if (lng) for (let i = 0; i < 26; i++) { const k = i / 25 * 2 - 1, a = k * 1.25, l = (0.5 - Math.abs(k) * 0.24) * (0.85 + r() * 0.25), j = i % 2; g.add(lock([[Math.sin(a) * 0.17, -0.2 - (1 - Math.abs(k)) * 0.09, Math.cos(a) * 0.2 + 0.03 + j * 0.012], [Math.sin(a) * 0.19, -0.3 - (1 - Math.abs(k)) * 0.06, Math.cos(a) * 0.2 + 0.05 + j * 0.02], [Math.sin(a) * 0.13 + Math.sin(i) * 0.02, -0.33 - l * 0.6, 0.23 + j * 0.02], [Math.sin(a) * 0.05 + Math.sin(i * 2) * 0.02, -0.36 - l, 0.2]], 0.036, m, 0.6, 14)); }
    return g;
  }

  /* ---------- পুরো মাথা ---------- */
  B3.storyHead = (p, rd, hairOwn, years) => {
    const g = G(), race = p.race, kind = race === 'rakshas' || race === 'khokkos' ? 'rak' : years < 13 ? 'kid' : p.lash ? 'f' : 'm', old = SM((years - 50) / 30), geo = sculpt(kind, old > 0.4 ? 1 : 0, p.style === 'bangali' ? (p.face || 'oval') + '-' + (p.nose || 'mid') : ''), skinM = mat(p.skin, { rough: 0.62 }), fem = p.lash;
    g.add(mk(geo, skinM)); const pt = painter(p, { kind, old, race, rd });
    const dg = part(geo, (x, y, z) => z > 0.03), dm = new T3.MeshStandardMaterial({ map: pt.tex, transparent: true, depthWrite: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), d = new T3.Mesh(dg, dm); d.receiveShadow = true; d.userData.keep = d.userData.ownMat = true; d.renderOrder = 2; g.add(d);
    if (p.head !== 'hijab' && (!rd || rd.ears || rd.nose)) for (const s of PS) if (kind !== 'rak') { g.add(sph(0.056, skinM, 14).at(s * 0.272, -0.02, -0.01).sc(0.42, 1.2, 0.8).rot(0, s * 0.35, 0), tor(0.036, 0.011, skinM).at(s * 0.283, -0.012, 0).sc(0.7, 1.25, 1).rot(0, PI / 2 - s * 0.3, 0));
      if ((!p.ear || p.ear === 'auto') && (fem || ['mukut', 'pagri'].includes(p.head))) { const e = gold(); g.add(sph(0.017, e, 10).at(s * 0.29, -0.082, 0.012)); if (fem && !(p.style === 'bangali' && kind === 'kid')) g.add(lathe([[0.006, 0], [0.026, -0.018], [0.036, -0.05], [0.038, -0.056]], mat('#f0b93a', { metal: 0.85, rough: 0.28, ds: 1 }), 16).at(s * 0.292, -0.1, 0.012), [0, 1, 2, 3, 4, 5].map((i) => sph(0.007, '#fff8ea', 6).at(s * 0.292 + Math.cos(i) * 0.032, -0.164, 0.012 + Math.sin(i) * 0.032))); } }
    g.add(hair(p, { kind, seed: Math.round(B3.charSeed(p) * 997) }, geo, hairOwn)); if (p.beard !== 'none') g.add(beard(p, geo, kind));
    if (fem && kind === 'f' && ['mukut', 'tikli', 'crown'].includes(p.head) && !rd) g.add(tor(0.034, 0.0042, gold(), PI * 2, 24).at(-0.047, -0.112, 0.302).rot(0, -0.35, 0), sph(0.0075, '#d3202f', 8).at(-0.058, -0.143, 0.305), sph(0.0065, '#fff8ea', 8).at(-0.044, -0.147, 0.309));
    if (p.style === 'bangali' && fem && kind === 'f' && years > 17) g.add(sph(0.0075, mat('#ffe08a', { metal: 0.9, rough: 0.2, glow: 0.15 }), 10).at(-0.036 * (NOSE[p.nose] || NOSE.mid)[0], -0.084, 0.305)); // নাকফুল
    if (p.glasses !== 'none') glassesOn(g, p);
    return { g, draw: pt.draw };
  };
  const glassesOn = (g, p, ex = 0.11, ey = 0.008) => { const dk = /^sun/.test(p.glasses), c = p.glassColor || (dk ? '#101014' : '#5a3a1a'), gx = ex + B3.shapeOf(p)('eyeGap') * 0.026, gy = ey + B3.shapeOf(p)('eyeY') * 0.032, bk = mat('#101014', { rough: 0.15 }); g.add(PS.map((s) => { const rm = /sq|cat/.test(p.glasses) && B3.lens(p.glasses, 0.073, s); return [(rm ? tube(rm, 0.0068, c, 44, 7) : tor(0.076, 0.0065, c)).at(s * gx, gy, 0.312).rot(0, s * 0.25, 0), cyl(0.0055, 0.0055, 0.3, c, 6).at(s * 0.236, gy + 0.012, 0.15).rot(PI / 2, 0, s * 0.34), dk ? (rm ? K.ext(rm, 0.01, bk) : sph(0.074, bk, 18).sc(1, 1, 0.2)).at(s * gx, gy, 0.305).rot(0, rm ? s * 0.25 : 0, 0) : null]; }), cyl(0.0055, 0.0055, 0.06, c, 6).at(0, gy + 0.014, 0.335).rot(0, 0, PI / 2)); };
  B3.hairLock = lock; B3.hairMat = hairMat; B3.FACEKIT = { hair, beard, part, lock, hairMat, glasses: glassesOn }; // film/head.js এগুলোই ব্যবহার করে

  /* ---------- জরির কাপড় ---------- */
  const zari = new Map();
  K.zari = (pattern, c, a, border = true, rich = true) => {
    const key = [pattern, c, a, border, rich].join(); if (zari.has(key)) return zari.get(key);
    const paint = (x, bg, fg, mask) => { // একই নকশা দুবার: একবার রং, একবার কোথায় ধাতু
      x.fillStyle = bg; x.fillRect(0, 0, 512, 512); const r = B3.rng(4); if (!mask) for (let i = 0; i < 900; i++) { x.globalAlpha = 0.02 + r() * 0.035; x.fillStyle = r() < 0.5 ? '#000' : '#fff'; if (i % 2) x.fillRect(0, r() * 512, 512, 1); else x.fillRect(r() * 512, 0, 1, 512); } x.globalAlpha = 1; x.fillStyle = x.strokeStyle = fg; const T = border ? 384 : 512;
      const kalka = (u, v, s, d = 1) => { x.save(); x.translate(u, v); x.scale(s * d, s); x.beginPath(); x.moveTo(0, 14); x.bezierCurveTo(-13, 12, -13, -5, -2, -10); x.bezierCurveTo(5, -13, 11, -9, 9, -4); x.bezierCurveTo(7, -7, 3, -6, 4, -2); x.bezierCurveTo(9, 4, 9, 12, 0, 14); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(-2, 4, 3.2, 0, 7); x.fill(); x.restore(); x.fillStyle = fg; };
      if (pattern === 'jamdani' || pattern === 'flower') { const st = pattern === 'flower' ? 64 : 85.33; for (let i = 0; i < 512 / st; i++) for (let j = 0; j * 58 < T - 30; j++) kalka(i * st + (j % 2) * st / 2 + 20, j * 58 + 30, pattern === 'flower' ? 1 : 1.25, j % 2 ? 1 : -1); }
      else if (pattern === 'dots') for (let i = 0; i < 12; i++) for (let j = 0; j * 40 < T - 10; j++) { x.beginPath(); x.arc(i * 42.6 + (j % 2) * 21, j * 40 + 20, 5, 0, 7); x.fill(); } else if (pattern === 'check') { x.globalAlpha = 0.4; for (let i = 0; i < 8; i++) { x.fillRect(i * 64 + 6, 0, 22, 512); x.fillRect(0, i * 64 + 6, 512, 22); } x.globalAlpha = 1; } else if (pattern === 'stripe') for (let i = 0; i < 16; i++) x.fillRect(i * 32, 0, 10, 512);
      if (K.MOTIFS[pattern]) K.motif(x, pattern, 512, T - 20, bg); x.fillStyle = x.strokeStyle = fg; x.lineWidth = 1;
      if (border && rich) { x.fillRect(0, 392, 512, 7); x.fillRect(0, 404, 512, 100); x.fillStyle = mask ? bg : mix(c, '#2a0410', 0.35); x.fillRect(0, 414, 512, 74); x.fillStyle = fg; for (let i = 0; i < 8; i++) { kalka(i * 64 + 20, 448, 1.7, i % 2 ? 1 : -1); x.beginPath(); x.arc(i * 64 + 48, 430, 6, 0, 7); x.arc(i * 64 + 48, 472, 6, 0, 7); x.fill(); } for (let i = 0; i < 32; i++) { x.beginPath(); x.moveTo(i * 16, 392); x.lineTo(i * 16 + 8, 376); x.lineTo(i * 16 + 16, 392); x.fill(); } } else if (border) { x.fillRect(0, 440, 512, 44); x.fillRect(0, 426, 512, 6); }
    };
    const t = K.canvas(512, 512, (x) => paint(x, c, a)), shiny = rich && new T3.Color(a).getHSL({}).s > 0.35, o = { map: t, roughness: 0.72, side: T3.DoubleSide }; t.wrapS = T3.RepeatWrapping; t.repeat.set(3, 1); t.anisotropy = 8;
    if (shiny) { const k = K.canvas(512, 512, (x) => paint(x, 'rgb(0,215,0)', 'rgb(0,95,200)', true)); k.colorSpace = T3.NoColorSpace; k.wrapS = T3.RepeatWrapping; k.repeat.set(3, 1); Object.assign(o, { metalnessMap: k, roughnessMap: k, metalness: 1, roughness: 1 }); }
    zari.set(key, new T3.MeshStandardMaterial(o)); return zari.get(key);
  };
})(window.B3);
