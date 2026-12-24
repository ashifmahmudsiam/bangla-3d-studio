/* paths.js: কেউ যেন কিছুর ভেতরে না ঢোকে। মানুষ, গাছ, বাস, ঘর, দেয়াল: সবকিছুর মাটির কাছের ছায়া (footprint) থেকে মানচিত্র বানিয়ে
   ১) যে জায়গায় দাঁড়ানোর কথা সেটা ভরা থাকলে পাশের খালি জায়গা, ২) মাঝপথে বাধা থাকলে ঘুরে যাওয়ার রাস্তা (A*), ৩) চলন্ত কারও সামনে পড়লে পাশ কাটানো।
   মানুষের মাপ আন্দাজে নয়: আসল শরীর আর যে কাজ করছে তার ভঙ্গি মেপে (shapeOf), তাই হাত ছড়ানো, নাচ, মেঝেতে বসা বা মোটা আপলোড করা মডেলও ঠিক থাকে।
   ভিডিওর তথ্য (keys) বদলায় না, শুধু আঁকার জায়গা বদলায়; একই দৃশ্যে সবসময় একই ফল, তাই দেখা আর export মেলে।
   বাদ: জোড়া লাগানো (att), মাটি থেকে উপরে (y), চেয়ারে বসা বা পেশার কাজের সময়, আর যার o.pass = true। */
(function (B3) {
  'use strict';
  const T3 = THREE, C = 0.1, X0 = -18, Z0 = -18, W = 360, H = 330, LOW = 0.32, TOP = 1.7, DT = 0.1, FAR = 9;
  const USE = new Set('sit sitTalk typing sew ride row sleep write kick fly handshake hug'.split(' ')), OPEN = new Set(['picture', 'cloud', 'moon', 'kite', 'bunting', 'bird', 'butterfly', 'floorTile', 'mat', 'arrow', 'star']);
  const busy = (a) => USE.has(a.action) || (B3.ACTIONS[a.action] || {}).g === 'work';

  /* ---------- জিনিসের ছায়া ---------- */
  // group এর ত্রিভুজগুলোর LOW..TOP উচ্চতার অংশ hit(x, z) দিয়ে জানায়
  const raster = (group, M, hit) => {
    group.updateWorldMatrix(true, true); const inv = group.matrixWorld.clone().invert(), m = new T3.Matrix4(), v = [0, 1, 2].map(() => new T3.Vector3());
    group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return; for (let q = o; q && q !== group.parent; q = q.parent) if (!q.visible || q.userData.rider) return;
      const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count; m.multiplyMatrices(inv, o.matrixWorld).premultiply(M);
      for (let i = 0; i + 2 < n; i += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m); const [a, b, c] = v;
        if (Math.max(a.y, b.y, c.y) < LOW || Math.min(a.y, b.y, c.y) > TOP) continue; if (Math.min(a.x, b.x, c.x) > 60 || Math.max(a.x, b.x, c.x) < -60) continue;
        const e = Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)), s = Math.min(400, Math.max(1, Math.ceil(e / (C * 0.7))));
        for (let p = 0; p <= s; p++) for (let q = 0; q <= s - p; q++) { const f = p / s, g = q / s, h = 1 - f - g, y = a.y * h + b.y * f + c.y * g; if (y >= LOW && y <= TOP) hit(a.x * h + b.x * f + c.x * g, a.z * h + b.z * f + c.z * g); }
      }
    });
  };
  // চারপাশ ঘেরা ফাঁপা জিনিসের (ঘর, বাস) ভেতরটাও ভরাট; তবে বড় ঘেরা উঠান খোলা থাকে
  const fill = (g) => {
    const seen = new Uint8Array(W * H), st = new Int32Array(W * H), run = (s) => { let n = 0, k = 0; st[n++] = s; seen[s] = 1; while (k < n) { const c = st[k++], x = c % W; for (const q of [x ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (q >= 0 && q < W * H && !seen[q] && !g[q]) { seen[q] = 1; st[n++] = q; } } return n; };
    for (let x = 0; x < W; x++) for (const c of [x, (H - 1) * W + x]) if (!seen[c] && !g[c]) run(c); for (let z = 0; z < H; z++) for (const c of [z * W, z * W + W - 1]) if (!seen[c] && !g[c]) run(c);
    for (let c = 0; c < W * H; c++) if (!seen[c] && !g[c]) { const n = run(c); if (n * C * C < 45) for (let i = 0; i < n; i++) g[st[i]] = 1; } return g;
  };
  const grid = (group, M, shell) => { const g = new Uint8Array(W * H); raster(group, M, (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); if (i >= 0 && j >= 0 && i < W && j < H) g[j * W + i] = 1; }); if (shell) for (let i = 0; i < g.length; i++) if (g[i]) shell[i] = 1; return fill(g); }; // shell: ভরাট করার আগের শুধু দেয়ালটুকু
  const distField = (g) => { // প্রতিটা ঘর থেকে সবচেয়ে কাছের বাধা কত মিটার
    const d = new Float32Array(W * H).fill(FAR), a = C, b = C * 1.4142; for (let i = 0; i < W * H; i++) if (g[i]) d[i] = 0;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const c = z * W + x; let v = d[c]; if (x) v = Math.min(v, d[c - 1] + a); if (z) { v = Math.min(v, d[c - W] + a); if (x) v = Math.min(v, d[c - W - 1] + b); if (x < W - 1) v = Math.min(v, d[c - W + 1] + b); } d[c] = v; }
    for (let z = H - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) { const c = z * W + x; let v = d[c]; if (x < W - 1) v = Math.min(v, d[c + 1] + a); if (z < H - 1) { v = Math.min(v, d[c + W] + a); if (x < W - 1) v = Math.min(v, d[c + W + 1] + b); if (x) v = Math.min(v, d[c + W - 1] + b); } d[c] = v; } return d;
  };
  const matOf = (q) => new T3.Matrix4().compose(new T3.Vector3(...q.p), new T3.Quaternion().setFromEuler(new T3.Euler(...q.r)), new T3.Vector3(...q.s));
  // চলন্ত জিনিসের ছায়া = লম্বালম্বি কয়েকটা গোল
  const circles = (o, body) => {
    const q = B3.trs(o, 0); let x0 = 9e9, x1 = -9e9, z0 = 9e9, z1 = -9e9; raster(body, matOf({ p: [0, q.p[1], 0], r: [0, 0, 0], s: q.s }), (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); if (x1 < x0) return [];
    const w = x1 - x0, l = z1 - z0, r = Math.min(w, l) / 2, L = Math.max(w, l), n = Math.min(Math.max(9, Math.ceil(L * 1.1)), Math.max(1, Math.ceil((L - 2 * r) / Math.max(0.15, r * 0.8)) + 1)), out = []; for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0.5, u = r + (L - 2 * r) * k; out.push(w > l ? [x0 + u, (z0 + z1) / 2, r] : [(x0 + x1) / 2, z0 + u, r]); } return out;
  };

  /* ---------- শরীরের আসল মাপ ---------- */
  // আকার (shape): উচ্চতার NB ধাপের প্রতিটায় ND দিকে শরীর কত দূর যায় (মিটার)। NO = ওই উচ্চতায় কিছু নেই
  const NB = 9, BH = 0.25, ND = 24, NO = -99, PAD = 0.1, TAU = Math.PI * 2, SN = Array.from({ length: ND }, (_, k) => Math.sin(k / ND * TAU)), CS = SN.map((_, k) => Math.cos(k / ND * TAU));
  const blank = () => { const a = new Float32Array(NB * ND).fill(NO); a.rad = 0; return a; }, radius = (a) => { let m = 0; for (const v of a) if (v > m) m = v; a.rad = m; return a; }, union = (L) => { const a = blank(); for (const b of L) for (let i = 0; i < a.length; i++) if (b[i] > a[i]) a[i] = b[i]; return radius(a); };
  const dotsOf = new WeakMap(), points = (body) => { // মাপার জন্য শরীরের ৭০০র মতো বিন্দু; E = কিনারা, লাঠি-তলোয়ারের মতো লম্বা জিনিসের মাঝখানের জন্য
    let L = dotsOf.get(body); if (L) return L; L = []; const M = []; let all = 0; body.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.keep || !o.geometry.attributes.position) return; M.push(o); all += o.geometry.attributes.position.count; });
    for (const o of M) { const n = o.geometry.attributes.position.count, w = Math.min(n, Math.max(8, Math.round(700 * n / all))), I = []; for (let i = 0; i < w; i++) I.push(Math.floor((i + 0.5) * n / w)); const X = o.geometry.index, m = X ? X.count : n, E = []; if (n < 260) for (let q = 0, st = Math.max(3, Math.floor(m / 90) * 3); q + 2 < m; q += st) E.push([X ? X.getX(q) : q, X ? X.getX(q + 1) : q + 1], [X ? X.getX(q + 1) : q + 1, X ? X.getX(q + 2) : q + 2]); L.push([o, I, E]); } dotsOf.set(body, L); return L;
  };
  const shapeMap = new WeakMap(), shapeOf = (it, o, a) => { // a: কাজের নাম, 'idle' বা 'gait' (হাঁটা)
    const s = o.keys[0].s.map(Math.abs), key = a + s; let C = shapeMap.get(it.body); if (!C) shapeMap.set(it.body, (C = new Map())); if (C.has(key)) return C.get(key);
    const U = it.body.userData, A = B3.ACTIONS[a], S = blank(), v = new T3.Vector3(), w = new T3.Vector3(), inv = new T3.Matrix4(), n = A ? Math.min(30, Math.max(6, Math.ceil(A.dur / 0.13))) : 4;
    for (let i = 0; i < n; i++) {
      const t = A ? A.dur * (i + 0.5) / n : i * 2.3, q = a === 'gait' ? B3.poseAt([], t, 1, 1, { ph: i / n, L: 0.95 }) : B3.poseAt(A ? [{ action: a, start: 0, dur: 1e3 }] : [], t, 0, 0, null); q.ph = 0; U.apply(q, B3.faceAt([], t, U.seed), B3.lipsAt([], t), t, 0, 0);
      it.root.updateWorldMatrix(true, false); it.root.updateMatrixWorld(true); inv.copy(it.root.matrixWorld).invert();
      for (const [m, I, E] of points(it.body)) { let on = true; for (let z = m; z && z !== it.root; z = z.parent) if (!z.visible) { on = false; break; } if (!on) continue;
        const put = (v) => { const y = v.y * s[1], x = v.x * s[0], z = v.z * s[2]; if (!(Math.hypot(x, z) < 4)) return; const b = Math.min(NB - 1, Math.max(0, Math.floor(y / BH))) * ND; for (let d = 0; d < ND; d++) { const h = x * SN[d] + z * CS[d]; if (h > S[b + d]) S[b + d] = h; } }, get = (k, v) => m.getVertexPosition(k, v).applyMatrix4(m.matrixWorld).applyMatrix4(inv); for (const k of I) put(get(k, v)); for (const [a, b] of E) { get(a, v); get(b, w); if (Math.abs(v.y - w.y) * s[1] > BH) for (let f = 1; f < 8; f++) put(v.clone().lerp(w, f / 8)); } }
    }
    if (a === 'gait') { const q = S.slice(); for (let b = 0; b < NB * ND; b += ND) for (let d = 0; d < ND; d++) for (const e of [-2, -1, 1, 2]) S[b + d] = Math.max(S[b + d], q[b + (d + e + ND) % ND]); } // পাশ কাটানোর সময় শরীর একটু ঘোরে
    C.set(key, radius(S)); return S;
  };
  const lift = (S, y) => { const n = Math.round(y / BH); if (!n) return S; const a = blank(); for (let b = 0; b < NB; b++) if (b - n >= 0 && b - n < NB) for (let d = 0; d < ND; d++) a[b * ND + d] = S[(b - n) * ND + d]; return radius(a); };
  const discs = (rs) => { const a = blank(); for (let b = 0; b < NB; b++) for (let d = 0; d < ND; d++) for (const q of rs) a[b * ND + d] = Math.max(a[b * ND + d], q[0] * SN[d] + q[1] * CS[d] + q[2]); return radius(a); };
  // কোন সময়ে কার আকার কী: কাজ, কথার হাত নাড়া, স্বভাব আর হাঁটা মিলিয়ে
  const track = (o, it, d, N) => {
    const sh = [], C = new Map(), moving = (i) => B3.speedAt(o, i * DT) > 0.05; for (let i = 0; i < N; i++) {
      const t = i * DT, L = new Set(), on = (o.acts || []).filter((c) => B3.ACTIONS[c.action] && t > c.start - 0.15 && t < c.start + c.dur + 0.5), go = moving(i) || moving(Math.max(0, i - 3)) || moving(i + 3); on.forEach((c) => L.add(c.action));
      if (go) L.add('gait'); if (!on.some((c) => (t > c.start + 0.5 || c.start <= 0) && t < c.start + c.dur)) L.add('idle'); if (!on.length) { for (const c of B3.talkClips(o, t)) L.add(c.action); if (!go) for (const c of B3.habitClips(o, d, t, 0, false)) L.add(c.action); }
      const y = Math.round(B3.trs(o, t).p[1] / BH), key = [...L].sort().join() + y; if (!C.has(key)) C.set(key, lift(union([...L].map((a) => shapeOf(it, o, a))), y * BH)); sh.push(C.get(key));
    } return sh;
  };
  const side = (S, b, f) => { let k = f / TAU * ND % ND; if (k < 0) k += ND; const i = Math.floor(k) % ND, g = k - Math.floor(k), p = S[b + i]; return p + (S[b + (i + 1) % ND] - p) * g; };
  // A (জায়গা b থেকে X,Z দূরে) কে u দিকে কত সরালে আর B তে ঠেকে না; ০ = এখনই ঠেকছে না। u না দিলে শুধু ঠেকছে কি না (১/০)
  const push = (A, ya, B, yb, X, Z, ux, uz, k = 1) => {
    if (Math.hypot(X, Z) > (A.rad + B.rad) * k + PAD) return 0; let out = 0; for (let b = 0; b < NB * ND; b += ND) { if (A[b] === NO || B[b] === NO) continue; let m = 1e9, apart = false; for (let d = 0; d < ND; d++) { const f = d / ND * TAU, S = (side(B, b, f - yb) + side(A, b, f + Math.PI - ya)) * k + PAD, g = S - X * SN[d] - Z * CS[d]; if (g <= 0) { apart = true; break; } if (ux !== undefined) { const c = SN[d] * ux + CS[d] * uz; if (c > 0.05) m = Math.min(m, g / c); } } if (apart) continue; if (ux === undefined) return 1; out = Math.max(out, m); } return out;
  };
  const TOUCH = new Set(['handshake', 'hug', 'holdHands', 'giveThing']), close = (a, b) => ([a, b].some((e) => (e.o.acts || []).some((c) => TOUCH.has(c.action))) ? 0.5 : 1); // হাত মেলানো আর কোলাকুলিতে কাছে আসতেই হয়

  /* ---------- রাস্তা ---------- */
  const map = (dist, dots) => {
    const at = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); let v = i < 0 || j < 0 || i >= W || j >= H ? FAR : dist[j * W + i]; for (const c of dots) v = Math.min(v, Math.hypot(x - c[0], z - c[1]) - c[2]); return v; };
    const free = (x, z, r) => { if (at(x, z) >= r) return [x, z]; for (let q = 0.05; q < 5; q += 0.05) { const n = Math.max(12, Math.round(q * 40)); for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / n * 2 * Math.PI, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (at(X, Z) >= r + 0.02) return [X, Z]; } } return [x, z]; };
    const clear = (a, b, r) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.08); for (let i = 1; i < n; i++) if (at(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < r) return false; return true; };
    const route = (a, b, r) => {
      if (clear(a, b, r - 0.03)) return [a, b]; const S = 0.2, pad = 7, x0 = Math.min(a[0], b[0]) - pad, z0 = Math.min(a[1], b[1]) - pad, w = Math.ceil((Math.abs(a[0] - b[0]) + pad * 2) / S), h = Math.ceil((Math.abs(a[1] - b[1]) + pad * 2) / S); if (w * h > 160000) return [a, b];
      const N = w * h, G = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), cost = new Float32Array(N).fill(-1), cell = (p) => Math.round((p[1] - z0) / S) * w + Math.round((p[0] - x0) / S), s = cell(a), e = cell(b), ex = e % w, ez = Math.floor(e / w), heap = [[0, s]]; G[s] = 0;
      const up = (v) => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return t; };
      while (heap.length) { const [, c] = pop(); if (done[c]) continue; done[c] = 1; if (c === e) break; const cx = c % w, cz = Math.floor(c / w);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const x = cx + dx, z = cz + dz; if ((!dx && !dz) || x < 0 || z < 0 || x >= w || z >= h) continue; const q = z * w + x; if (done[q]) continue; if (cost[q] < 0) { const v = at(x0 + x * S, z0 + z * S); cost[q] = v < r + 0.08 ? 45 : v < r + 0.25 ? 1.5 : 1; } const g = G[c] + Math.hypot(dx, dz) * S * cost[q]; if (g < G[q]) { G[q] = g; from[q] = c; up([g + Math.hypot(x - ex, z - ez) * S, q]); } } }
      if (!done[e]) return [a, b]; const P = [b]; for (let c = from[e]; c >= 0 && c !== s; c = from[c]) P.push([x0 + (c % w) * S, z0 + Math.floor(c / w) * S]); P.push(a); P.reverse();
      let L = [P[0]], i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !clear(P[i], P[j], r + 0.04)) j--; L.push(P[j]); i = j; } // সোজা টানা যায় এমন অংশ সোজা
      const D = [L[0]]; for (let k = 1; k < L.length; k++) { const p = L[k - 1], q = L[k], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.12)); for (let m = 1; m <= n; m++) D.push([p[0] + (q[0] - p[0]) * m / n, p[1] + (q[1] - p[1]) * m / n]); }
      for (let k = 0; k < 24; k++) for (let m = 1; m < D.length - 1; m++) { const x = (D[m - 1][0] + D[m][0] * 2 + D[m + 1][0]) / 4, z = (D[m - 1][1] + D[m][1] * 2 + D[m + 1][1]) / 4; if (at(x, z) >= Math.min(r, at(D[m][0], D[m][1]))) D[m] = [x, z]; } return D; // মোড় গোল
    };
    return { at, free, route };
  };

  /* ---------- পুরো দৃশ্যের হিসাব ---------- */
  const sizeOf = (o, it) => (o.p.height || 1) * (it.body.userData.size || B3.ageShape(o.p)[0]) * Math.abs(o.keys[0].s[0]);
  const rested = (o, i) => { // ওই জায়গায় থাকার সময় বসা বা পেশার কাজ আছে কি না
    const K = o.keys, same = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) < 0.02; let a = i, b = i; while (a > 0 && same(K[a - 1], K[i])) a--; while (b < K.length - 1 && same(K[b + 1], K[i])) b++; const s = a ? K[a].t : -1, e = b < K.length - 1 ? K[b].t : 1e9; return (o.acts || []).some((c) => busy(c) && c.start < e + 0.3 && c.start + c.dur > s - 0.3);
  };
  const here = (o, t) => t >= (o.on || 0) - 1e-6 && (!o.off || t < o.off);
  const solve = (stage, d) => {
    const out = new Map(), VE = B3.VEH; if (B3.envDef(d.env).trek) return out; const N = Math.min(6001, Math.ceil(d.dur / DT) + 2), ok = d.objs.filter((o) => !o.hide && !o.att && !o.pass && stage.items.get(o.id)), people = ok.filter((o) => o.kind === 'char'), high = (o) => o.keys.some((k) => Math.abs(k.p[1]) > 0.15), trip = (o) => !!(stage.trips && stage.trips.has(o.id)), chars = people.filter((o) => !high(o) && !trip(o)), moves = (o) => (VE && VE.routed(o) ? VE.moves(o) : o.keys.some((k) => Math.hypot(k.p[0] - o.keys[0].p[0], k.p[2] - o.keys[0].p[2]) > 0.03));
    const things = ok.filter((o) => o.kind !== 'char' && !OPEN.has(o.type)), cars = things.filter((o) => moves(o) && !o.keys.some((k) => k.p[1] > 0.4)); if (!chars.length && !cars.length) return out;
    const eu = stage.env.userData; if (!eu.shell) { eu.shell = new Uint8Array(W * H); eu.foot = grid(stage.env, new T3.Matrix4(), eu.shell); } const g = eu.foot.slice(), hull = eu.shell.slice();
    for (const o of things) if (!moves(o)) { const h = new Uint8Array(W * H), e = grid(stage.items.get(o.id).body, matOf(B3.trs(o, 0)), h); let n = 0; for (let i = 0; i < e.length; i++) n += e[i]; if (o.keys[0].p[1] > 0.3 && n * C * C < 0.3) continue; for (let i = 0; i < e.length; i++) { if (e[i]) g[i] = 1; if (h[i]) hull[i] = 1; } }
    const dist = (stage.dist = distField(g)), dots = [], M = map(dist, dots), E = map(dist, []), P = [], hollow = map(distField(hull), []); // দোকানের ভেতরের দোকানদার, ঘরের ভেতরের মানুষ: দেয়াল না ছুঁলে সেখানেই থাকে
    const ready = (o, sh) => ({ o, sh, ry: Float32Array.from({ length: N }, (_, i) => B3.trs(o, i * DT).r[1]), mv: Uint8Array.from({ length: N }, (_, i) => (B3.speedAt(o, i * DT) > 0.03 ? 1 : 0)) });
    const add = (o, sh, r, pts, pre) => { // এক জনের পুরো সময়ের জায়গা
      const x = new Float32Array(N), z = new Float32Array(N), K = o.keys, way = []; for (let i = 1; i < K.length; i++) { const a = pts[i - 1], b = pts[i], q = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02 ? [a, b] : M.route(a, b, r), s = [0]; for (let k = 1; k < q.length; k++) s.push(s[k - 1] + Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1])); way.push([q, s]); }
      for (let i = 0, j = 1; i < N; i++) { const t = i * DT; if (K.length < 2 || t <= K[0].t) { [x[i], z[i]] = pts[0]; continue; } while (j < K.length && t >= K[j].t) j++; if (j >= K.length) { [x[i], z[i]] = pts[pts.length - 1]; continue; } const a = K[j - 1], b = K[j], [q, s] = way[j - 1], L = s[s.length - 1], w = (B3.ease[b.e] || B3.ease.smooth)((t - a.t) / Math.max(1e-6, b.t - a.t)) * L; let k = 1; while (k < s.length - 1 && s[k] < w) k++; const f = s[k] > s[k - 1] ? (w - s[k - 1]) / (s[k] - s[k - 1]) : 0; x[i] = q[k - 1][0] + (q[k][0] - q[k - 1][0]) * f; z[i] = q[k - 1][1] + (q[k][1] - q[k - 1][1]) * f; }
      const e = { ...(pre || ready(o, sh)), r, x, z, still: !moves(o), off: Uint8Array.from({ length: N }, (_, i) => (!here(o, i * DT) || (o.acts || []).some((c) => busy(c) && (TOUCH.has(c.action) || E.at(x[i], z[i]) < 0.5) && i * DT > c.start - 0.5 && i * DT < c.start + c.dur + 0.5) ? 1 : 0)), gone: Uint8Array.from({ length: N }, (_, i) => (here(o, i * DT) ? 0 : 1)) }; P.push(e); return e;
    };
    for (const o of cars) { const c = circles(o, stage.items.get(o.id).body); if (!c.length) continue; const r = Math.min(...c.map((q) => q[2])); if (r < 0.12) continue; const s = discs(c), on = VE && VE.routed(o), e = add(o, Array(N).fill(s), r, o.keys.map((k) => (on ? [k.p[0], k.p[2]] : M.free(k.p[0], k.p[2], r)))); if (on) { e.fixed = true; for (let i = 0; i < N; i++) { const p = B3.trs(o, i * DT).p; e.x[i] = p[0]; e.z[i] = p[2]; } } } // পথে বাঁধা গাড়ি সরে না, অন্যরা সরে
    const R = (o) => 0.25 * sizeOf(o, stage.items.get(o.id)), T = new Map(people.map((o) => [o.id, track(o, stage.items.get(o.id), d, N)]));
    for (const o of people) if (trip(o)) { const e = add(o, T.get(o.id), 0.2, o.keys.map((k) => [k.p[0], k.p[2]])); e.fixed = e.trip = true; e.still = false; for (let i = 0; i < N; i++) { const q = VE.rider(stage, o, i * DT); if (!q) continue; e.x[i] = q.p[0]; e.z[i] = q.p[2]; e.ry[i] = q.r[1]; if (q.inn) e.gone[i] = 1; } } // গাড়িতে ওঠা-নামার পথ vehicle/core.js ঠিক করে
    for (const o of people) if (high(o) && !trip(o)) add(o, T.get(o.id), 0.2, o.keys.map((k) => [k.p[0], k.p[2]])).fixed = true; // ছাদে, গাড়িতে বা শূন্যে: নিজে সরে না, অন্যরা সরে
    // দাঁড়িয়ে থাকা মানুষ: পুরো সময়ে কারও গায়ে না লাগে এমন সবচেয়ে কাছের জায়গা, যেন মাঝখানে পিছলে সরতে না হয়
    const stand = (e, p, r) => {
      const V = []; for (const b of P) if (b.o.kind === 'char' && b.still) { const seen = new Map(), k = close(e, b); for (let i = 0; i < N; i++) if (!b.gone[i] && here(e.o, i * DT)) { const m = seen.get(e.sh[i]) || seen.set(e.sh[i], new Set()).get(e.sh[i]); if (!m.has(b.sh[i])) { m.add(b.sh[i]); V.push([e.sh[i], b.sh[i], b, k]); } } }
      const bad = (x, z) => V.some(([a, s, b, k]) => push(a, e.ry[0], s, b.ry[0], x - b.x[0], z - b.z[0], undefined, 0, k)), min = Math.min(r, E.at(...p)); if (!bad(...p)) return p;
      for (let q = 0.05; q < 4; q += 0.07) { const n = Math.max(12, Math.round(q * 22)); for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / n * TAU, x = p[0] + Math.cos(a) * q, z = p[1] + Math.sin(a) * q; if (E.at(x, z) >= min && !bad(x, z)) return [x, z]; } } return p;
    };
    // দাঁড়িয়ে থাকলে টেবিল বা দেয়ালের গা ঘেঁষে দাঁড়ানো চলে, দোকানদার দোকানের ভেতরেই থাকে
    const stalls = things.filter((s) => s.type === 'teastall' && !moves(s)).map((s) => matOf(B3.trs(s, 0)).invert()), inStall = (p) => stalls.some((m) => { const v = new T3.Vector3(p[0], 0, p[1]).applyMatrix4(m); return Math.abs(v.x) < 1.15 && v.z > -0.62 && v.z < -0.1; }); // টং এর ভেতরের সরু জায়গায় দোকানদার যেখানে রাখা সেখানেই
    const seated = (o, i) => rested(o, i) && ((o.acts || []).some((c) => TOUCH.has(c.action)) || E.at(o.keys[i].p[0], o.keys[i].p[2]) < 0.5); // চেয়ারে বা যন্ত্রের পাশে: জায়গা ছাড়ে না
    const spotFor = (o, k, i, r, pass) => { const p = [k.p[0], k.p[2]]; if (seated(o, i) || inStall(p)) return p; if (!pass && M.at(...p) >= Math.min(r, 0.15) && !dots.some((c) => Math.hypot(p[0] - c[0], p[1] - c[1]) < r + c[2])) return p; if (!pass) { const q = hollow.free(...p, Math.min(r, 0.2)); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.45 && M.at(...q) < 0.05 && !dots.some((c) => Math.hypot(q[0] - c[0], q[1] - c[1]) < r + c[2])) return q; } return M.free(...p, r); };
    const rank = (o) => (moves(o) ? 2 : 0) + (seated(o, 0) || (moves(o) && (o.acts || []).some(busy)) ? 0 : 1);
    for (const o of [...chars].sort((a, b) => rank(a) - rank(b))) {
      const r = R(o), pass = moves(o) ? 1 : 0, e = ready(o, T.get(o.id)); let pts = o.keys.map((k, i) => spotFor(o, k, i, r, pass)); if (!pass && !seated(o, 0) && !inStall(pts[0])) { const p = stand(e, pts[0], r); pts = pts.map(() => p); }
      add(o, null, r, pts, e); if (!pass && !o.on && !o.off) dots.push([pts[0][0], pts[0][1], Math.min(0.6, Math.max(r, shapeOf(stage.items.get(o.id), o, 'idle').rad * 0.8))]);
    }
    P.forEach((e, n) => { if (!d.nobump && e.o.kind === 'char' && !e.still && !e.trip) e.hits = new Set(P.slice(0, n).filter((b) => b.o.kind === 'char' && !b.trip && collide(e, b, N))); if (!e.fixed) for (let pass = 0; pass < 10; pass++) { let hit = false; for (let k = 0; k < n; k++) hit = dodge(e, P[k], E, N, P, n) || hit; if (!hit) break; } });
    for (const e of P) for (const b of e.hits || []) impact(stage, e, b, N, P);
    for (const e of P) { if (e.fixed && !(e.o.kind === 'char' && !e.trip)) continue; let far = 0; for (let i = 0; i < N; i++) { const q = B3.trs(e.o, i * DT).p; far = Math.max(far, Math.hypot(q[0] - e.x[i], q[2] - e.z[i])); } if (far > 0.015) out.set(e.o.id, finish(e, N, stage.items.get(e.o.id))); } return out;
  };
  /* ---------- ধাক্কা ---------- */
  // যার পথ সোজা আরেকজনের শরীরের উপর দিয়ে ছিল, সে পাশ দিয়ে যাওয়ার সময় গায়ে লাগে: দুজনেই টলে, যার গায়ে লাগল সে বিরক্ত হয়ে তাকায়
  const DOWN = new Set('sleep floor fall knockout situp q_death q_laytoidle q_roll q_swim_idle q_swim_fwd backflip cartwheel'.split(' ')), down = (o, t) => (o.acts || []).some((c) => (DOWN.has(c.action) || TOUCH.has(c.action)) && t > c.start - 1 && t < c.start + c.dur + 1);
  const collide = (e, b, N) => { // শুধু শরীরের মাঝ বরাবর গেলে, আর একে অন্যের তুলনায় সত্যিই চললে
    e.at = e.at || new Map(); let hit = -1, best = 0.4; const q = (i) => B3.trs(e.o, i * DT).p; for (let i = 1; i < N - 1; i++) { if (e.off[i] || b.off[i] || b.gone[i]) continue; const p = q(i), m = Math.hypot(p[0] - b.x[i], p[2] - b.z[i]); if (m >= best) continue; const a = q(i - 1), c = q(i + 1), v = Math.hypot(c[0] - a[0] - b.x[i + 1] + b.x[i - 1], c[2] - a[2] - b.z[i + 1] + b.z[i - 1]) / (2 * DT); if (v < 0.5 || down(e.o, i * DT) || down(b.o, i * DT)) continue; best = m; hit = i; } if (hit < 0) return false; e.at.set(b, hit); return true;
  };
  const impact = (stage, e, b, N, P) => {
    const h = e.at.get(b); let i = h, m = 9; for (let k = Math.max(0, h - 12); k <= Math.min(N - 1, h + 12); k++) { const q = Math.hypot(e.x[k] - b.x[k], e.z[k] - b.z[k]); if (q < m) { m = q; i = k; } } if (m > 1.5) return; const tight = P.some((c) => c !== e && c !== b && !c.off[i] && Math.min(Math.hypot(c.x[i] - e.x[i], c.z[i] - e.z[i]), Math.hypot(c.x[i] - b.x[i], c.z[i] - b.z[i])) < 1.5); // ভিড়ে টললে তৃতীয় জনের গায়ে পড়ে, তাই শুধু মুখে বিরক্তি
    const t = i * DT, put = (me, by, hurt) => { const L = stage.bumps.get(me.o.id) || stage.bumps.set(me.o.id, []).get(me.o.id); if (!L.some((x) => Math.abs(x.t - t) < 2.5)) L.push({ t, by: by.o, hurt, tight }); }; put(e, b, B3.speedAt(b.o, t) > 0.3); put(b, e, true);
  };
  // ধাক্কার সময়কার ভঙ্গি আর মুখ। q: placeAt এর ফল। ফল: নতুন মুখের ভাব; pose জায়গাতেই বদলায়
  B3.bumpAt = (stage, o, t, q, pose, f) => {
    const L = stage.bumps && stage.bumps.get(o.id); if (!L) return f; const e = L.find((x) => t > x.t - 0.15 && t < x.t + 3); if (!e) return f;
    const turn = (T, y) => { const a = B3.placeAt(stage, o, T).p, b = B3.placeAt(stage, e.by, T).p, k = Math.atan2(b[0] - a[0], b[2] - a[2]) - y; return Math.atan2(Math.sin(k), Math.cos(k)); }, u = t - e.t, s = B3.smooth, c = B3.clamp;
    const at = turn(e.t, B3.placeAt(stage, o, e.t).r[1]), J = s(c((u + 0.12) / 0.14, 0, 1)) * Math.exp(-Math.max(0, u) * 3) * Math.cos(Math.max(0, u) * 6.5) * (e.tight ? 0 : e.hurt ? 1 : 0.6), w = Math.sin(at), l = Math.cos(at);
    pose.sz += 0.3 * w * J; pose.sx -= 0.24 * l * J; pose.sy -= 0.22 * w * J; pose.hz -= 0.2 * w * J; pose.lo += 0.3 * Math.abs(J); pose.ro += 0.3 * Math.abs(J); pose.le += 0.3 * Math.abs(J); pose.re += 0.3 * Math.abs(J);
    const end = e.hurt ? 2.2 : 0.9, A = s(c((u - 0.12) / 0.3, 0, 1)) * (1 - s(c((u - end) / 0.6, 0, 1))) * (e.hurt ? 1 : 0.55); if (A <= 0) return f; const now = c(turn(t, q.r[1]), -1.5, 1.5);
    pose.hy += (c(now * 0.75, -1, 1) - pose.hy) * A; pose.sy += now * 0.22 * A; pose.hx += 0.06 * A; const g = { ...f }, V = e.hurt ? { s: -0.6, ba: 0.8, by: -0.35, eo: 0.66, bl: 0.5, lx: Math.sign(now) * 0.6, ly: 0 } : { s: -0.1, by: 0.6, ba: -0.4, eo: 1.05 }; for (const k in V) g[k] += (V[k] - g[k]) * Math.min(1, A * 1.2); return g;
  };
  // e চলন্ত বা দাঁড়ানো b কে পাশ কাটায়
  const dodge = (e, b, M, N, P, n) => {
    let any = false; const K = close(e, b), at = (q, i, dx, dz, ux, uz, k) => push(e.sh[i], e.ry[i], q.sh[i], q.ry[i], e.x[i] + dx - q.x[i], e.z[i] + dz - q.z[i], ux, uz, k), near = (i) => !e.off[i] && !b.gone[i] && at(b, i, 0, 0, undefined, 0, K) > 0;
    for (let i = 0; i < N; i++) {
      if (!near(i)) continue; let j = i, i0 = i; while (j + 1 < N && (near(j + 1) || (j + 4 < N && near(j + 4)))) j++; const last = j;
      while (i0 > 0 && !e.mv[i0] && !e.mv[i0 - 1] && !e.off[i0 - 1]) i0--; while (j + 1 < N && !e.mv[j] && !e.mv[j + 1] && !e.off[j + 1]) j++; // দাঁড়ানো অবস্থায় পিছলে সরা নয়: দাঁড়ানোর পুরো সময়টাই একপাশে
      let vx = 0, vz = 0; for (let k = i; k <= last && k + 1 < N; k++) { vx += e.x[k + 1] - e.x[k] - b.x[k + 1] + b.x[k]; vz += e.z[k + 1] - e.z[k] - b.z[k + 1] + b.z[k]; } const L = Math.hypot(vx, vz), v = L / ((last - i + 1) * DT);
      let win = null; const st = Math.max(1, Math.floor((j - i0) / 12)); for (let q = 0; q < ND; q++) {
        const u = [SN[q], CS[q]]; let m = 0; for (let k = i; k <= last; k++) if (!e.off[k] && !b.gone[k]) m = Math.max(m, at(b, k, 0, 0, u[0], u[1], K)); m += 0.02; if (m > 4) continue;
        let c = m * (v > 0.15 ? 1 + 1.5 * Math.abs(u[0] * vx + u[1] * vz) / L : 1), wall = false; for (let k = i0; k <= j; k += st) if (M.at(e.x[k] + u[0] * m, e.z[k] + u[1] * m) < Math.min(e.r * 0.9, M.at(e.x[k], e.z[k]))) wall = true; if (wall) c += 6; if (win && c >= win.c) continue;
        for (let w = 0; w < n; w++) if (P[w] !== b) { const kk = close(e, P[w]); for (let k = i0; k <= j; k += st) if (!e.off[k] && !P[w].gone[k] && at(P[w], k, u[0] * m, u[1] * m, undefined, 0, kk)) { c += 1.5; break; } } if (!win || c < win.c) win = { c, u, m };
      }
      if (!win) { i = j; continue; } const { u, m } = win, ramp = Math.ceil(Math.max(0.5, m / 0.9) / DT); for (let k = Math.max(0, i0 - ramp); k <= Math.min(N - 1, j + ramp); k++) { const w = k < i0 ? B3.smooth(1 - (i0 - k) / ramp) : k > j ? B3.smooth(1 - (k - j) / ramp) : 1; e.x[k] += u[0] * m * w; e.z[k] += u[1] * m * w; } any = true; i = j;
    } return any;
  };
  // বদলানো রাস্তা থেকে মুখ ফেরানো, গতি আর পায়ের ধাপ
  const finish = (e, N, it) => {
    const { o, x, z } = e, sp = new Float32Array(N), yaw = new Float32Array(N), U = it.body.userData, vel = (i, X, Z) => { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), k = 1 / ((b - a) * DT); return [(X[b] - X[a]) * k, (Z[b] - Z[a]) * k]; }, bx = new Float32Array(N), bz = new Float32Array(N); for (let i = 0; i < N; i++) { const q = B3.trs(o, i * DT).p; bx[i] = q[0]; bz[i] = q[2]; }
    for (let i = 0; i < N; i++) { const v = vel(i, x, z), b = vel(i, bx, bz), s = (sp[i] = Math.hypot(...v)), q = Math.hypot(...b); if (s > 0.12 && q > 0.12) { const a = Math.atan2(v[0], v[1]) - Math.atan2(b[0], b[1]); yaw[i] = Math.atan2(Math.sin(a), Math.cos(a)); } }
    for (let k = 0; k < 4; k++) for (let i = 1, p = yaw[0]; i < N - 1; i++) { const c = yaw[i]; yaw[i] = (p + 2 * c + yaw[i + 1]) / 4; p = c; }
    const F = { x, z, sp, yaw, N, ph: new Float32Array(N), run: [] }; if (o.kind === 'char') {
      const unit = Math.max(0.05, sizeOf(o, it) * (U.leg || 1)); let ph = 0; for (let i = 0; i < N; i++) { F.ph[i] = ph; if (sp[i] < 0.05) continue; let j = i, L = 0; const cum = [0]; while (j + 1 < N && sp[j + 1] >= 0.05) { L += Math.hypot(x[j + 1] - x[j], z[j + 1] - z[j]) / unit; cum.push(L); j++; } if (j > i) { const m = (i + j) >> 1, w = vel(m, x, z), y = B3.trs(o, m * DT).r[1] + yaw[m], back = (w[0] * Math.sin(y) + w[1] * Math.cos(y)) / Math.max(1e-6, Math.hypot(...w)) < -0.35 ? -1 : 1, G = B3.strideFor(L, L / ((j - i) * DT), U.stride); for (let k = i; k <= j; k++) F.ph[k] = ph + (L ? back * G.n / 2 * cum[k - i] / L : 0); ph = F.ph[j]; F.run.push([i, j, G]); } i = j; }
    } return F;
  };
  const LAST = { L: 0.6, run: false, v: 0 }, lerp = (a, t, N) => { const q = B3.clamp(t / DT, 0, N - 1), i = Math.min(N - 2, Math.floor(q)); return a[i] + (a[i + 1] - a[i]) * (q - i); };
  /* Stage.sync এর শেষে ডাকে। কিছু না বদলালে আগের হিসাবই থাকে */
  B3.solvePaths = (stage, d) => {
    const key = [d.env, d.dur, d.noclip, d.nobump].join() + JSON.stringify(d.objs.map((o) => [o.id, o.type, o.kind === 'char' ? [o.p.height, o.p.years, o.p.age, o.p.habit, o.p.src, o.acts, (o.says || []).map((c) => [c.start, c.dur])] : o.p, o.keys, o.route, o.runs, o.trips, o.att, o.hide, o.on, o.off, o.pass, stage.items.get(o.id).body.uuid])); if (key === stage.pathKey) return; stage.pathKey = key; stage.bumps = new Map(); // body.uuid: আপলোড করা মডেল দেরিতে এলে শরীর বদলায়, তখন আবার হিসাব
    try { stage.fix = d.noclip ? new Map() : solve(stage, d); } catch (e) { console.warn('paths failed', e); stage.fix = new Map(); }
  };
  // আসল জায়গা: { p, r, s, sp (গতি), walk } ; walk শুধু বদলানো রাস্তায়
  B3.placeAt = (stage, o, t) => {
    const q = B3.trs(o, t), F = stage && stage.fix && stage.fix.get(o.id); if (!F) { q.sp = B3.speedAt(o, t); return q; }
    q.p = [lerp(F.x, t, F.N), q.p[1], lerp(F.z, t, F.N)]; q.r = [q.r[0], q.r[1] + lerp(F.yaw, t, F.N), q.r[2]]; q.sp = lerp(F.sp, t, F.N); const i = t / DT, R = F.run.find((r) => i <= r[1] + 3) || F.run[F.run.length - 1]; q.walk = { ...(R ? R[2] : LAST), ph: lerp(F.ph, t, F.N) }; return q;
  };
  // নতুন জিনিস বসানোর সময় খালি জায়গা; না লাগলে null
  B3.roomFor = (stage, o) => {
    const it = stage.items.get(o.id); if (!it || !stage.env || o.kind === 'char' || OPEN.has(o.type) || o.keys[0].p[1] > 0.1) return null; const c = circles(o, it.body); if (!c.length) return null; const R = Math.max(...c.map((q) => Math.hypot(q[0], q[1]) + q[2])); if (R > 2.6) return null;
    const g = (stage.env.userData.foot = stage.env.userData.foot || grid(stage.env, new T3.Matrix4())).slice(), dots = []; for (const [id, x] of stage.items) { if (id === o.id || x.want || !x.root.visible) continue; const p = x.root.position; if (x.body.userData.headY) dots.push([p.x, p.z, 0.25]); else { const e = grid(x.body, new T3.Matrix4().compose(p, x.root.quaternion, x.root.scale)); for (let i = 0; i < e.length; i++) if (e[i]) g[i] = 1; } }
    const k = o.keys[0].p, f = map(distField(g), dots).free(k[0], k[2], R); return f[0] === k[0] && f[1] === k[2] ? null : f.map((v) => Math.round(v * 100) / 100);
  };
})(window.B3);
