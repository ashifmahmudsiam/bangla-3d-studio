/* paths.js: কেউ যেন কিছুর ভেতরে না ঢোকে। মানুষ, গাছ, বাস, ঘর, দেয়াল: সবকিছুর মাটির কাছের ছায়া (footprint) থেকে মানচিত্র বানিয়ে
   ১) যে জায়গায় দাঁড়ানোর কথা সেটা ভরা থাকলে পাশের খালি জায়গা, ২) মাঝপথে বাধা থাকলে ঘুরে যাওয়ার রাস্তা (A*), ৩) চলন্ত কারও সামনে পড়লে পাশ কাটানো।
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
      if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return; for (let q = o; q && q !== group.parent; q = q.parent) if (!q.visible) return;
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
    const w = x1 - x0, l = z1 - z0, r = Math.min(w, l) / 2, L = Math.max(w, l), n = Math.min(9, Math.max(1, Math.ceil((L - 2 * r) / Math.max(0.15, r * 0.8)) + 1)), out = []; for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0.5, u = r + (L - 2 * r) * k; out.push(w > l ? [x0 + u, (z0 + z1) / 2, r] : [(x0 + x1) / 2, z0 + u, r]); } return out;
  };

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
    const out = new Map(), N = Math.min(6001, Math.ceil(d.dur / DT) + 2), ok = d.objs.filter((o) => !o.hide && !o.att && !o.pass && stage.items.get(o.id)), chars = ok.filter((o) => o.kind === 'char' && !o.keys.some((k) => Math.abs(k.p[1]) > 0.15)), moves = (o) => o.keys.some((k) => Math.hypot(k.p[0] - o.keys[0].p[0], k.p[2] - o.keys[0].p[2]) > 0.03);
    const things = ok.filter((o) => o.kind !== 'char' && !OPEN.has(o.type)), cars = things.filter((o) => moves(o) && !o.keys.some((k) => k.p[1] > 0.4)); if (!chars.length && !cars.length) return out;
    const eu = stage.env.userData; if (!eu.shell) { eu.shell = new Uint8Array(W * H); eu.foot = grid(stage.env, new T3.Matrix4(), eu.shell); } const g = eu.foot.slice(), hull = eu.shell.slice();
    for (const o of things) if (!moves(o)) { const h = new Uint8Array(W * H), e = grid(stage.items.get(o.id).body, matOf(B3.trs(o, 0)), h); let n = 0; for (let i = 0; i < e.length; i++) n += e[i]; if (o.keys[0].p[1] > 0.3 && n * C * C < 0.3) continue; for (let i = 0; i < e.length; i++) { if (e[i]) g[i] = 1; if (h[i]) hull[i] = 1; } }
    const dist = (stage.dist = distField(g)), dots = [], M = map(dist, dots), P = [], hollow = map(distField(hull), dots); // দোকানের ভেতরের দোকানদার, ঘরের ভেতরের মানুষ: দেয়াল না ছুঁলে সেখানেই থাকে
    const add = (o, rs, r, pts) => { // এক জনের পুরো সময়ের জায়গা
      const x = new Float32Array(N), z = new Float32Array(N), K = o.keys, way = []; for (let i = 1; i < K.length; i++) { const a = pts[i - 1], b = pts[i], q = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02 ? [a, b] : M.route(a, b, r), s = [0]; for (let k = 1; k < q.length; k++) s.push(s[k - 1] + Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1])); way.push([q, s]); }
      for (let i = 0, j = 1; i < N; i++) { const t = i * DT; if (K.length < 2 || t <= K[0].t) { [x[i], z[i]] = pts[0]; continue; } while (j < K.length && t >= K[j].t) j++; if (j >= K.length) { [x[i], z[i]] = pts[pts.length - 1]; continue; } const a = K[j - 1], b = K[j], [q, s] = way[j - 1], L = s[s.length - 1], w = (B3.ease[b.e] || B3.ease.smooth)((t - a.t) / Math.max(1e-6, b.t - a.t)) * L; let k = 1; while (k < s.length - 1 && s[k] < w) k++; const f = s[k] > s[k - 1] ? (w - s[k - 1]) / (s[k] - s[k - 1]) : 0; x[i] = q[k - 1][0] + (q[k][0] - q[k - 1][0]) * f; z[i] = q[k - 1][1] + (q[k][1] - q[k - 1][1]) * f; }
      const e = { o, r, rs, x, z, still: !moves(o), off: Uint8Array.from({ length: N }, (_, i) => (!here(o, i * DT) || (o.acts || []).some((c) => busy(c) && i * DT > c.start - 0.5 && i * DT < c.start + c.dur + 0.5) ? 1 : 0)), gone: Uint8Array.from({ length: N }, (_, i) => (here(o, i * DT) ? 0 : 1)) }; P.push(e); return e;
    };
    for (const o of cars) { const c = circles(o, stage.items.get(o.id).body); if (!c.length) continue; const r = Math.min(...c.map((q) => q[2])); if (r < 0.12) continue; add(o, c, r, o.keys.map((k) => M.free(k.p[0], k.p[2], r))); }
    const R = (o) => 0.25 * sizeOf(o, stage.items.get(o.id));
    // দাঁড়িয়ে থাকলে টেবিল বা দেয়ালের গা ঘেঁষে দাঁড়ানো চলে, দোকানদার দোকানের ভেতরেই থাকে
    const stalls = things.filter((s) => s.type === 'teastall' && !moves(s)).map((s) => matOf(B3.trs(s, 0)).invert()), inStall = (p) => stalls.some((m) => { const v = new T3.Vector3(p[0], 0, p[1]).applyMatrix4(m); return Math.abs(v.x) < 1.15 && v.z > -0.62 && v.z < -0.1; }); // টং এর ভেতরের সরু জায়গায় দোকানদার যেখানে রাখা সেখানেই
    const spotFor = (o, k, i, r, pass) => { const p = [k.p[0], k.p[2]]; if (rested(o, i) || inStall(p)) return p; if (!pass && M.at(...p) >= Math.min(r, 0.15) && !dots.some((c) => Math.hypot(p[0] - c[0], p[1] - c[1]) < r + c[2])) return p; if (!pass) { const q = hollow.free(...p, Math.min(r, 0.2)); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.45 && M.at(...q) < 0.05 && !dots.some((c) => Math.hypot(q[0] - c[0], q[1] - c[1]) < r + c[2])) return q; } return M.free(...p, r); };
    for (const pass of [0, 1]) for (const o of chars) if ((moves(o) ? 1 : 0) === pass) { const r = R(o), pts = o.keys.map((k, i) => spotFor(o, k, i, r, pass)); add(o, [[0, 0, r]], r, pts); if (!pass && !o.on && !o.off) dots.push([pts[0][0], pts[0][1], r]); }
    P.forEach((e, n) => { for (let pass = 0; pass < 4; pass++) { let hit = false; for (let k = 0; k < n; k++) hit = dodge(e, P[k], M, N) || hit; if (!hit) break; } });
    for (const e of P) { let far = 0; for (let i = 0; i < N; i++) { const q = B3.trs(e.o, i * DT).p; far = Math.max(far, Math.hypot(q[0] - e.x[i], q[2] - e.z[i])); } if (far > 0.015) out.set(e.o.id, finish(e, N, stage.items.get(e.o.id))); } return out;
  };
  // e চলন্ত বা দাঁড়ানো b কে পাশ কাটায়
  const dodge = (e, b, M, N) => {
    let any = false; const ry = (i) => B3.trs(b.o, i * DT).r[1], ball = (i) => { if (b.rs.length === 1 && !b.rs[0][0] && !b.rs[0][1]) return [[b.x[i], b.z[i], b.rs[0][2]]]; const a = ry(i), c = Math.cos(a), s = Math.sin(a); return b.rs.map((q) => [b.x[i] + q[0] * c + q[1] * s, b.z[i] - q[0] * s + q[1] * c, q[2]]); };
    const near = (i) => !e.off[i] && !b.gone[i] && Math.hypot(e.x[i] - b.x[i], e.z[i] - b.z[i]) < 9 && ball(i).some((q) => Math.hypot(e.x[i] - q[0], e.z[i] - q[1]) < e.r + q[2] - 0.015);
    for (let i = 0; i < N; i++) {
      if (!near(i)) continue; let j = i; while (j + 1 < N && (near(j + 1) || (j + 4 < N && near(j + 4)))) j++;
      let vx = 0, vz = 0, best = 1e9, dx = 0, dz = 0; for (let k = i; k <= j; k++) { if (k + 1 < N) { vx += e.x[k + 1] - e.x[k] - b.x[k + 1] + b.x[k]; vz += e.z[k + 1] - e.z[k] - b.z[k + 1] + b.z[k]; } const q = Math.hypot(e.x[k] - b.x[k], e.z[k] - b.z[k]); if (q < best) { best = q; dx = e.x[k] - b.x[k]; dz = e.z[k] - b.z[k]; } }
      const v = Math.hypot(vx, vz) / ((j - i + 1) * DT); let u; if (v < 0.15) { const q = Math.hypot(dx, dz); u = q > 0.01 ? [dx / q, dz / q] : [1, 0]; } else { const q = Math.hypot(vx, vz); u = [vz / q, -vx / q]; const side = dx * u[0] + dz * u[1]; if (side < -0.06) u = [-u[0], -u[1]]; }
      const need = (w) => { let m = 0; for (let k = i; k <= j; k++) if (!e.off[k] && !b.gone[k]) for (const q of ball(k)) { const X = e.x[k] - q[0], Z = e.z[k] - q[1], S = e.r + q[2], a = X * w[1] - Z * w[0]; if (Math.abs(a) < S) m = Math.max(m, Math.sqrt(S * S - a * a) - X * w[0] - Z * w[1]); } return m + 0.02; };
      const room = (w, m) => { let c = 9; for (let k = i; k <= j; k += 2) c = Math.min(c, M.at(e.x[k] + w[0] * m, e.z[k] + w[1] * m)); return c; }; let m = need(u); const o = [-u[0], -u[1]], n = need(o); if (room(u, m) < e.r * 0.9 && room(o, n) >= e.r * 0.9 && n < 4) { u = o; m = n; }
      const ramp = Math.ceil(Math.max(0.5, m / 0.9) / DT); for (let k = Math.max(0, i - ramp); k <= Math.min(N - 1, j + ramp); k++) { const w = k < i ? B3.smooth(1 - (i - k) / ramp) : k > j ? B3.smooth(1 - (k - j) / ramp) : 1; e.x[k] += u[0] * m * w; e.z[k] += u[1] * m * w; } any = true; i = j;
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
    const key = [d.env, d.dur, d.noclip].join() + JSON.stringify(d.objs.map((o) => [o.id, o.type, o.kind === 'char' ? [o.p.height, o.p.years, o.p.age, o.acts.filter(busy)] : o.p, o.keys, o.att, o.hide, o.on, o.off, o.pass, !!(stage.items.get(o.id).body.userData.size)])); if (key === stage.pathKey) return; stage.pathKey = key;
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
