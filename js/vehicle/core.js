/* vehicle/core.js: যানবাহনের হিসাব: পথ, থামা-চলা, ওঠা-নামা। এখানে কোনো মডেল বা পর্দা নেই।
   সব শুধু সময় t থেকে, তাই preview আর ভিডিও হুবহু এক।

   গাড়ি (prop, যার propDef এ veh আছে):
     o.route { pts: [[x, z], ...], back: true হলে উল্টো মুখে, zones: [{ at মিটার, l, r }] (trek.js) }
     o.runs  [{ id, start, dur, from, to, acc, dec }]  টাইমলাইনের টুকরা: from নম্বর জায়গা থেকে to নম্বরে যায়। টুকরার ফাঁকে গাড়ি থেমে থাকে।
             acc, dec = কত সেকেন্ডে গতি তোলে আর কমায়। গতি = দূরত্ব / dur, তাই টুকরা ছোট করলে জোরে চলে।
   মানুষ:
     o.trips [{ id, start, dur, v গাড়ির id, seat নম্বর বা '', pose: sit look stand bear, aboard শুরুতেই ভেতরে, stay নামবে না, to: [x, z] }]
             start এ হাঁটা শুরু করে ওঠে, start + dur এ নামতে শুরু করে।
   propDef.veh { sub, ax, cars(p), slots(p), doors(p), driver }: models.js এর মাথায় লেখা। */
(function (B3) {
  'use strict';
  const V = B3.VEH = {}, PI = Math.PI, clamp = B3.clamp, smooth = B3.smooth, r2 = (x) => Math.round(x * 100) / 100, uid = B3.uid;
  V.def = (o) => { const d = o && o.kind === 'prop' && B3.propDef(o.type); return d && d.veh ? d.veh : null; };
  V.params = (o) => { const d = B3.propDef(o.type), p = {}; d.fields.forEach((f) => (p[f.k] = f.d)); return Object.assign(p, o.p); };
  V.routed = (o) => !!(o && o.route && Array.isArray(o.route.pts) && o.route.pts.length > 1);

  /* ---------- পথ: বিন্দুগুলোর ভেতর দিয়ে মসৃণ রেখা ---------- */
  const paths = new Map();
  V.path = (pts) => {
    const key = JSON.stringify(pts); let P = paths.get(key); if (P) return P; if (paths.size > 60) paths.clear();
    const Q = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.01), n = Q.length, X = [Q[0][0]], Z = [Q[0][1]], S = [0], at = [0];
    const push = (x, z) => { const i = S.length - 1, d = Math.hypot(x - X[i], z - Z[i]); if (d < 1e-6) return; X.push(x); Z.push(z); S.push(S[i] + d); };
    for (let i = 0; i < n - 1; i++) { // centripetal Catmull-Rom: মোড়ে গিঁট পড়ে না, সোজা পথ সোজাই থাকে
      const b = Q[i], c = Q[i + 1], a = Q[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], e = Q[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]], kn = (p, q) => Math.max(1e-4, Math.sqrt(Math.hypot(p[0] - q[0], p[1] - q[1]))), t1 = kn(a, b), t2 = t1 + kn(b, c), t3 = t2 + kn(c, e), L = Math.hypot(b[0] - c[0], b[1] - c[1]), N = n === 2 ? 1 : clamp(Math.ceil(L / 0.4), 4, 400);
      for (let k = 1; k <= N; k++) { const t = t1 + (t2 - t1) * k / N, f = (j) => { const m = (p, q, u, w) => (p * (w - t) + q * (t - u)) / (w - u), A = m(a[j], b[j], 0, t1), B = m(b[j], c[j], t1, t2), C = m(c[j], e[j], t2, t3); return m(m(A, B, 0, t2), m(B, C, t1, t3), t1, t2); }; push(f(0), f(1)); }
      at.push(S[S.length - 1]);
    }
    // বাদ পড়া একই জায়গার বিন্দু: আগেরটার দূরত্বই তার
    const all = []; let j = 0; pts.forEach((p, i) => { if (i && Q[j + 1] === p) j++; all.push(at[j]); });
    P = { X, Z, S, at: all, len: S[S.length - 1] || 0 }; paths.set(key, P); return P;
  };
  // পথের s মিটারে কোথায়; দুই মাথার বাইরে সোজা এগিয়ে যায়
  V.point = (P, s) => {
    const { X, Z, S } = P, n = S.length - 1; if (n < 1) return [X[0], Z[0] + s]; let i = 1; if (s >= S[n]) i = n; else if (s > 0) { let lo = 1, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m + 1; else hi = m; } i = lo; }
    const k = (s - S[i - 1]) / (S[i] - S[i - 1]); return [X[i - 1] + (X[i] - X[i - 1]) * k, Z[i - 1] + (Z[i] - Z[i - 1]) * k];
  };
  V.along = (P, s, ax = 1) => { const a = V.point(P, s + ax), b = V.point(P, s - ax); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]) }; };

  /* ---------- চলা ---------- */
  // গতি ওঠা, সমান চলা, ব্রেক: ০..১ এর মধ্যে কত দূর
  V.glide = (t, D, a = 0, b = 0) => { if (t <= 0) return 0; if (t >= D) return 1; if (a + b > D) { const k = D / (a + b); a *= k; b *= k; } const v = 1 / (D - a / 2 - b / 2); return t < a ? v * t * t / (2 * a) : t > D - b ? 1 - v * (D - t) * (D - t) / (2 * b) : v * (t - a / 2); };
  V.top = (L, r) => { const D = (r.off || 0) + r.dur + (r.tail || 0); let a = r.acc ?? 1.5, b = r.dec ?? 1.5; if (a + b > D) { const k = D / (a + b); a *= k; b *= k; } return Math.abs(L) / Math.max(0.05, D - a / 2 - b / 2); }; // সবচেয়ে বেশি গতি, মি/সে
  V.durFor = (L, v, a = 1.5, b = 1.5) => { L = Math.abs(L); const D = L / Math.max(0.05, v) + (a + b) / 2; return D >= a + b ? D : Math.sqrt(2 * L * (a + b) / v) || 0.1; };
  const order = new WeakMap(), sorted = (R) => { let s = order.get(R); const k = R.map((r) => r.start).join(); if (!s || s.k !== k || s.n !== R.length || s.L.some((x) => !R.includes(x))) order.set(R, (s = { k, n: R.length, L: [...R].sort((a, b) => a.start - b.start) })); return s.L; };
  V.dist = (o, t) => { // পথের কত মিটারে আছে
    const P = V.path(o.route.pts), R = sorted(o.runs || []), S = (i) => P.at[clamp(i | 0, 0, P.at.length - 1)]; if (!R.length) return S(o.route.at || 0);
    let s = S(R[0].from || 0), end = -1e9; for (const r of R) {
      const base = r.off ? S(r.from || 0) : s, goal = S(r.to), D = (r.off || 0) + r.dur + (r.tail || 0), a = r.acc ?? 1.5, b = r.dec ?? 1.5, at0 = Math.max(r.start, end); if (t < at0) { if (r.off && r === R[0]) s = base + (goal - base) * V.glide(r.off, D, a, b); break; }
      s = base + (goal - base) * V.glide(Math.min(t - at0, r.dur) + (r.off || 0), D, a, b); end = at0 + r.dur; if (t < end) break;
    } return s;
  };
  V.speed = (o, t) => (V.dist(o, t + 0.04) - V.dist(o, t - 0.04)) / 0.08;
  // পুরো engine B3.trs, speedAt আর distAt দিয়ে জায়গা জানে; পথ থাকলে উত্তর এখান থেকে যায়
  const trs0 = B3.trs, sp0 = B3.speedAt, di0 = B3.distAt, axOf = (o) => ((V.def(o) || {}).ax || 0.8) * Math.abs(o.keys[0].s[2] || 1);
  B3.trs = (o, t) => { if (!V.routed(o)) return trs0(o, t); const k = o.keys[0], c = V.along(V.path(o.route.pts), V.dist(o, t), axOf(o)); return { p: [c.x, k.p[1], c.z], r: [0, c.yaw + (o.route.back ? PI : 0), 0], s: [...k.s] }; };
  B3.speedAt = (o, t) => (V.routed(o) ? Math.abs(V.speed(o, t)) : sp0(o, t));
  B3.distAt = (o, t) => (V.routed(o) ? (V.dist(o, t) - V.dist(o, 0)) * (o.route.back ? -1 : 1) / Math.abs(o.keys[0].s[2] || 1) : di0(o, t));
  V.moves = (o) => (V.routed(o) ? (o.runs || []).length > 0 : o.keys.some((k) => Math.hypot(k.p[0] - o.keys[0].p[0], k.p[2] - o.keys[0].p[2]) > 0.03));
  // পর্দায় টেনে সরালে পুরো পথ সরে
  V.shift = (o, dx, dz) => { o.route.pts = o.route.pts.map(([x, z]) => [r2(x + dx), r2(z + dz)]); };

  /* ---------- গাড়ির (বা ট্রেনের একেকটা বগির) জায়গা ---------- */
  V.cars = (o) => { const v = V.def(o); return v && v.cars ? v.cars(V.params(o)) : [{ z: 0, ax: (v || {}).ax || 0.8 }]; };
  V.frame = (S, o, t, c = 0) => {
    const q = B3.trs(o, t), C = V.cars(o)[c] || { z: 0 }, s = Math.abs(q.s[0]), lift = V.lift(S, o, t) * s; if (V.routed(o)) { const b = o.route.back ? -1 : 1, a = V.along(V.path(o.route.pts), V.dist(o, t) + C.z * s * b, (C.ax || 1) * s); return { x: a.x, y: q.p[1] + lift, z: a.z, yaw: a.yaw + (o.route.back ? PI : 0), s }; }
    const y = q.r[1]; return { x: q.p[0] + Math.sin(y) * C.z * s, y: q.p[1] + lift, z: q.p[2] + Math.cos(y) * C.z * s, yaw: y, s };
  };
  V.world = (f, [x, y, z]) => { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), s = f.s; return [f.x + (x * c + z * n) * s, f.y + y * s, f.z + (-x * n + z * c) * s]; };

  /* ---------- দরজা ও পালকি নামানো ---------- */
  const inOut = (L, t, a = 0.5) => { let k = 0; for (const [x, z] of L || []) k = Math.max(k, smooth((t - x + a) / a) * (1 - smooth((t - z) / a))); return k; };
  V.open = (S, o, t, id) => { const p = o.p.door; return p === 'open' ? 1 : p === 'closed' ? 0 : inOut(((S && S.gates && S.gates.get(o.id)) || []).filter((g) => id == null || g[2] === id), t); };
  V.lift = (S, o, t) => { const v = V.def(o); if (!v) return 0; if (!v.lift) return v.bob ? v.bob * Math.min(1, B3.speedAt(o, t) / 2) * Math.sin(B3.distAt(o, t) * 1.9) : 0; const p = V.params(o); if (!+p.bearers || p.hold === 'down') return 0; if (p.hold !== 'up' && !V.moves(o)) return 0; const k = 1 - inOut(S && S.gates && S.gates.get(o.id), t, 0.7), w = Math.min(1, B3.speedAt(o, t) / 0.6), ph = B3.distAt(o, t) / v.stride; return v.lift * k + 0.022 * w * k * Math.cos(ph * 4 * PI); };

  /* ---------- যাত্রী: পুরো যাত্রা আগে ধাপে ভাগ করা হয় (sync এ একবার), পরে শুধু সময় দেখে জায়গা ---------- */
  const len = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  V.slots = (o) => { const v = V.def(o); return v && v.slots ? v.slots(V.params(o)) : []; };
  V.fits = (sl, pose) => (pose === 'stand' ? sl.k === 'stand' : pose === 'bear' ? sl.k === 'bear' : sl.k === 'sit');
  V.sync = (S, d) => {
    S.trips = new Map(); S.gates = new Map(); S.taken = new Map(); const by = new Map(d.objs.map((o) => [o.id, o])), all = [];
    for (const o of d.objs) if (o.kind === 'char' && !o.att && o.trips) for (const c of o.trips) { const v = by.get(c.v); if (v && V.def(v) && V.slots(v).length) all.push({ o, c, v }); }
    if (!all.length) return; all.sort((a, b) => a.c.start - b.c.start); const seat = new Map(), used = (v) => S.taken.get(v.id) || S.taken.set(v.id, new Set()).get(v.id);
    for (const { c, v } of all) { const L = V.slots(v), i = c.seat === '' || c.seat == null ? -1 : +c.seat; if (L[i] && V.fits(L[i], c.pose) && !used(v).has(i)) { used(v).add(i); seat.set(c, i); } }
    for (const { o, c, v } of all) if (!seat.has(c)) { const L = V.slots(v), mine = o.trips.find((x) => x !== c && x.v === c.v && seat.has(x) && V.fits(L[seat.get(x)], c.pose)); let i = mine ? seat.get(mine) : L.findIndex((s, k) => V.fits(s, c.pose) && !used(v).has(k)); if (i < 0) i = L.findIndex((s, k) => s.k !== 'bear' && !used(v).has(k)); if (i < 0) continue; used(v).add(i); seat.set(c, i); }
    const many = new Map(); for (const { o } of all) if (!S.trips.has(o.id)) { const T = o.trips.filter((c) => seat.has(c)); if (T.length) S.trips.set(o.id, steps(S, d, o, T, by, seat, many)); }
  };
  // দরজা কখন খালি: s এর পরে প্রথম ফাঁকা সময়টা নিয়ে রাখে
  const turn = (many, key, s, n) => { const L = many.get(key) || many.set(key, []).get(key); for (let hit = true; hit;) { hit = false; for (const [a, b] of L) if (s < b - 1e-6 && s + n > a + 1e-6) { s = b; hit = true; } } L.push([s, s + n]); return s; };
  const steps = (S, d, o, T, by, seat, many) => {
    const it = S.items.get(o.id), U = it.body.userData, unit = Math.max(0.3, (o.p.height || 1) * (U.size || B3.ageShape(o.p)[0]) * Math.abs(o.keys[0].s[1])), leg = unit * (U.leg || 1), F = [], gate = (v, a, b, id, from = a) => (S.gates.get(v.id) || S.gates.set(v.id, []).get(v.id)).push([a, b, id, from]); let ph = 0, here = null, free = 0;
    // walk: জগতের মাপে হাঁটা; ride: গাড়ির ভেতরের মাপে (c = কোন বগি)
    const go = (t, A, B, sp, x = {}) => { const L = len(A, B), D = Math.max(0.05, L / sp), G = B3.strideFor(L / leg, L / leg / D, U.stride); F.push({ k: 'walk', a: t, b: t + D, A, B, G, ph, yaw: Math.atan2(B[0] - A[0], B[2] - A[2]), ...x }); if (L > 0.02) ph += G.n / 2; return t + D; };
    for (const c of [...T].sort((a, b) => a.start - b.start)) {
      const v = by.get(c.v), def = V.def(v), p = V.params(v), i = seat.get(c), sl = def.slots(p)[i], ground = sl.k === 'bear', doors = (def.doors ? def.doors(p) : []).filter((x) => (x.c || 0) === (sl.c || 0)), C = sl.c || 0, end = c.start + c.dur, off = !c.stay && !c.tail && end < d.dur - 0.05, pose = ground ? 'bear' : c.pose === 'look' ? 'look' : sl.k === 'stand' ? 'stand' : 'sit', ride = { c: C, v, sl, pose, unit, i }, local = (x) => [...x];
      const pick = (P, t) => { const f = V.frame(S, v, t, C); return [...doors].sort((a, b) => len(V.world(f, a.out), P) - len(V.world(f, b.out), P))[0]; }, nth = (g, k) => { const key = v.id + g, n = many.get(key) || 0; many.set(key, n + 1); return n; };
      let t = Math.max(c.start, free), side = null; const base = here ? { p: here.p, yaw: here.yaw } : (() => { const q = B3.trs(o, t); return { p: q.p, yaw: q.r[1] }; })();
      if (c.aboard || c.off) F.push({ k: 'ride', a: c.start <= 0.02 || c.off ? -1e9 : c.start, b: end, ...ride });
      else if (ground || !doors.length) { const f = V.frame({ gates: null }, v, t, C), B = V.world({ ...f, y: 0 }, sl.p); t = go(t, base.p, B, 1.25 * unit); F.push({ k: 'ride', a: t, b: end, ...ride, soft: 0.35, from: Math.atan2(B[0] - base.p[0], B[2] - base.p[2]) }); }
      else {
        const f0 = V.frame(S, v, t, C); side = pick(base.p, t); const f = { ...f0, y: v.keys[0].p[1] }, D = V.world(f, side.out); D[1] = 0; if (here || o.keys.length < 2 || B3.speedAt(o, t) < 0.05) { const q = Math.atan2(D[0] - base.p[0], D[2] - base.p[2]); F.push({ k: 'turn', a: t, b: t + 0.3, A: base.p, y0: base.yaw, y1: q }); t += 0.3; }
        // এক দরজায় একজন একজন করে ওঠে
        const up = 0.55 + 0.35 * Math.min(1, side.p[1]), qk = v.id + 'q' + side.id, need = Math.max(0.05, len(base.p, D) / (1.3 * unit)), free0 = turn(many, qk, t + need, up + 0.35); if (t + need < free0 - 0.01) { F.push({ k: 'stay', a: t, b: free0 - need, p: base.p, yaw: Math.atan2(D[0] - base.p[0], D[2] - base.p[2]) }); t = free0 - need; } t = go(t, base.p, D, 1.3 * unit); gate(v, t - 0.1, t + up + 0.15, side.id, c.start); F.push({ k: 'step', a: t, b: t + up, c: C, v, out: side.out, p: side.p, up: 1, unit }); t += up;
        const Q = [def.aisle ?? side.p[0] * 0.2, sl.p[1], sl.p[2]], way = def.direct ? [side.p, sl.p] : [side.p, [Q[0], side.p[1], side.p[2]], Q, sl.p]; t = inside(F, t, way, ride, leg, U, () => ph, (n) => { ph = n; }); F.push({ k: 'ride', a: t, b: Math.max(end, t + 0.6), ...ride, soft: 0.6 });
      }
      free = Math.max(end, t + 0.6); here = null; if (!off || !doors.length && !ground) { if (!off) break; }
      t = free; if (ground || !doors.length) { const f = V.frame({ gates: null }, v, t, C), A = V.world({ ...f, y: 0 }, sl.p), n = nth('g'), B = c.to ? [c.to[0], 0, c.to[1]] : V.world({ ...f, y: 0 }, [sl.p[0] + (sl.p[0] < 0 ? -1 : 1) * (0.9 + 0.3 * n), 0, sl.p[2]]); t = go(t, A, B, 1.2 * unit); here = { p: B, yaw: Math.atan2(B[0] - A[0], B[2] - A[2]) }; }
      else {
        const f = { ...V.frame(S, v, t, C), y: v.keys[0].p[1] }; side = c.to ? pick([c.to[0], 0, c.to[1]], t) : side || pick(V.world(f, [0, 0, 0]).map((x, k) => x + (k === 2 ? 50 : 0)), t); // না বললে ক্যামেরার দিকের দরজা
        const Q = [def.aisle ?? side.p[0] * 0.2, sl.p[1], sl.p[2]], way = def.direct ? [sl.p, side.p] : [sl.p, Q, [Q[0], side.p[1], side.p[2]], side.p]; const way2 = way.reduce((s, q, i) => s + (i ? len(way[i - 1], q) : 0), 0) / (1.05 * unit) + 0.45, dn = 0.5 + 0.35 * Math.min(1, side.p[1]), late = turn(many, v.id + 'q' + side.id, t + way2, dn + 0.5) - t - way2; if (late > 0.01) { F.push({ k: 'ride', a: t, b: t + late, ...ride }); t += late; } F.push({ k: 'ride', a: t, b: t + 0.45, ...ride, rise: 1 }); t = inside(F, t + 0.45, way, ride, leg, U, () => ph, (n) => { ph = n; });
        gate(v, t - 0.35, t + dn + 0.15, side.id, end); F.push({ k: 'step', a: t, b: t + dn, c: C, v, out: side.out, p: side.p, up: 0, unit }); t += dn; const D = V.world(f, side.out); D[1] = 0; const n = nth('d' + (side.p[0] < 0)), sx = side.p[0] < 0 ? -1 : 1, B = c.to ? [c.to[0], 0, c.to[1]] : V.world(f, [side.out[0] + sx * (0.7 + 0.75 * (n >> 1)) / f.s, 0, side.out[2] + ((n % 2 ? -1 : 1) * 0.65 + 0.1 * n) / f.s]); B[1] = 0; t = go(t, D, B, 1.25 * unit); here = { p: B, yaw: Math.atan2(B[0] - D[0], B[2] - D[2]) };
      }
      free = t; const K = o.keys.filter((k) => k.t > t + 0.2)[0], nx = T.some((x) => x.start > c.start); // পরে হাতে বসানো চলা থাকলে সেখানে যায়
      if (K && !nx) { const D = Math.max(0.05, Math.min(K.t - t, len(here.p, K.p) / (1.3 * unit))); F.push({ k: 'stay', a: t, b: K.t - D, ...here }); go(K.t - D, here.p, K.p, len(here.p, K.p) / D); F.push({ k: 'own', a: K.t, b: 1e9 }); } else F.push({ k: 'stay', a: t, b: 1e9, ...here });
    } return F.sort((a, b) => a.a - b.a);
  };
  const inside = (F, t, way, ride, leg, U, ph, set) => { for (let i = 1; i < way.length; i++) { const A = way[i - 1], B = way[i], L = len(A, B) * 1; if (L < 0.03) continue; const D = L / (1.05 * ride.unit), G = B3.strideFor(L / leg, L / leg / D, U.stride); F.push({ k: 'aisle', a: t, b: t + D, c: ride.c, v: ride.v, A, B, G, ph: ph() }); set(ph() + G.n / 2); t += D; } return t; };
  const near = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
  // ওই সময়ে মানুষটা কোথায়। null মানে নিজের পথেই। inn: গাড়ির ভেতরে, ride: বসা, দাঁড়ানো বা বহন করার ভঙ্গি
  V.rider = (S, o, t) => {
    const F = S && S.trips && S.trips.get(o.id); if (!F) return null; let f = null; for (const x of F) { if (x.a > t) break; f = x; } if (!f || f.k === 'own') return null; const q = B3.trs(o, t), k = clamp((t - f.a) / Math.max(1e-6, f.b - f.a), 0, 1), out = { p: q.p, r: q.r, s: q.s, sp: 0, trip: true, walk: { ph: 0, L: 0.6, run: false, v: 0 } };
    const turnTo = (y) => { const i = F.indexOf(f), b = i > 0 && F[i - 1]; if (!b || b.yaw == null || t - f.a > 0.3) return y; return near(b.yaw, y, smooth((t - f.a) / 0.3)); };
    if (f.k === 'stay') { out.p = [...f.p]; out.r = [0, f.yaw, 0]; } else if (f.k === 'turn') { out.p = [...f.A]; out.r = [0, near(f.y0, f.y1, smooth(k)), 0]; }
    else if (f.k === 'walk') { out.p = f.A.map((v, i) => B3.lerp(v, f.B[i], k)); out.r = [0, turnTo(f.yaw), 0]; out.sp = len(f.A, f.B) / (f.b - f.a); out.walk = { ...f.G, ph: f.ph + f.G.n / 2 * k }; }
    else {
      const w = V.frame(S, f.v, t, f.c || 0); out.v = f.v; out.inn = f.k !== 'step' || true;
      if (f.k === 'aisle') { out.p = V.world(w, f.A.map((v, i) => B3.lerp(v, f.B[i], k))); out.r = [0, w.yaw + Math.atan2(f.B[0] - f.A[0], f.B[2] - f.A[2]), 0]; out.sp = len(f.A, f.B) * w.s / (f.b - f.a); out.walk = { ...f.G, ph: f.ph + f.G.n / 2 * k }; }
      else if (f.k === 'step') { const g = f.up ? k : 1 - k, a = [f.out[0], -w.y / w.s, f.out[2]], h = smooth(clamp(g * 1.25, 0, 1)), m = smooth(clamp(g * 1.3 - 0.3, 0, 1)); out.p = V.world(w, [B3.lerp(a[0], f.p[0], m), B3.lerp(a[1], f.p[1], h), B3.lerp(a[2], f.p[2], m)]); out.r = [0, w.yaw + Math.atan2(f.p[0] - f.out[0], f.p[2] - f.out[2]) + (f.up ? 0 : PI), 0]; out.step = { k, up: f.up }; }
      else {
        const sl = f.sl, bear = f.pose === 'bear', u = f.soft ? smooth((t - f.a) / f.soft) : f.rise ? 1 - smooth(k) : 1, y = w.yaw + (sl.ry || 0); out.p = V.world(bear ? { ...w, y: f.v.keys[0].p[1] } : w, sl.p); out.r = [0, f.from != null ? near(f.from, y, u) : y, 0]; out.ride = { pose: f.pose, w: u, side: sl.side || 0, unit: f.unit, floor: !!sl.floor }; out.inn = !bear;
        if (bear) { const v = B3.speedAt(f.v, t), Q = V.def(f.v).stride; out.sp = v; out.walk = { ph: B3.distAt(f.v, t) * w.s / (Q * f.unit), L: Q, run: false, v }; out.ride.drop = (V.def(f.v).lift - V.lift(S, f.v, t)) / V.def(f.v).lift; }
      }
    } return out;
  };
  const place0 = () => B3.placeAt; let inner = null;
  // paths.js পরে লোড হয়; engine প্রথমবার চালুর আগে একবার জোড়া লাগে
  V.hook = () => { if (inner) return; inner = place0() || ((S, o, t) => ({ ...B3.trs(o, t), sp: B3.speedAt(o, t) })); B3.placeAt = (S, o, t) => V.rider(S, o, t) || inner(S, o, t); };

  /* ---------- মঞ্চে বসানো: engine প্রতি ফ্রেমে ডাকে ---------- */
  V.apply = (S, d, o, it, t) => {
    if (o.type === 'railgate') { const p = B3.trs(o, t).p, near = (T) => Math.min(99, ...d.objs.filter((x) => (V.def(x) || {}).rail && !x.hide).flatMap((x) => V.cars(x).map((_, c) => { const f = V.frame(null, x, T, c); return Math.hypot(f.x - p[0], f.z - p[2]); }))); it.body.userData.near = smooth((15 - Math.min(near(t), near(t + 1.6), near(t + 3))) / 4); return; }
    const v = V.def(o); if (!v) return; const U = it.body.userData, p = V.params(o); U.taken = S.taken && S.taken.get(o.id); U.lift = V.lift(S, o, t); it.body.position.y = U.lift; U.open = {}; if (v.doors) for (const q of v.doors(p)) U.open[q.id] = V.open(S, o, t, q.id);
    if (!v.cars) return; if (!it.cars || it.carsOf !== it.body) { it.cars = []; it.carsOf = it.body; it.body.traverse((g) => { if (/^vcar\d/.test(g.name)) it.cars[+g.name.slice(4)] = g; }); } const q = B3.trs(o, t), y = q.r[1], s = Math.abs(q.s[0]), cs = Math.cos(y), sn = Math.sin(y); it.cars.forEach((g, i) => { const f = V.frame(S, o, t, i), x = (f.x - q.p[0]) / s, z = (f.z - q.p[2]) / s; g.position.set(x * cs - z * sn, 0, x * sn + z * cs); g.rotation.y = f.yaw - y; });
  };

  /* ---------- ভঙ্গি ---------- */
  const SIT = { y: -0.3, Lf: 1.5, Rf: 1.5, Lk: 1.45, Rk: 1.45, Lo: 0.08, Ro: 0.08, La: 0, Ra: 0 }, FLOOR = { y: -0.5, Lf: 1.35, Rf: 1.35, Lk: 2.1, Rk: 2.1, Lo: 0.75, Ro: 0.75, La: 0, Ra: 0 };
  // busy: হাত দিয়ে অন্য কাজ (হাত নাড়া, কথা) চলছে, তখন শুধু পা আর কোমর বসা থাকে
  V.pose = (pose, q, t, seed = 0, busy) => {
    const set = (T, w) => { for (const k in T) pose[k] += (T[k] - pose[k]) * w; };
    if (q.step) { const h = (a, b) => { const x = clamp((q.step.k - a) / (b - a), 0, 1); return Math.sin(x * PI); }, a = h(0, 0.6), b = h(0.4, 1); set({ Rf: 1.05 * a, Rk: 1.25 * a, Lf: 0.95 * b, Lk: 1.15 * b, sx: q.step.up ? 0.16 : 0.05, rf: q.step.up ? 0.9 * a : 0.3, re: 0.6 }, 1); return; }
    const R = q.ride; if (!R) return; const w = R.w, S = Math.sin;
    if (R.pose === 'bear') { const d = 0.16 * (R.drop || 0); if (!busy) set(R.side > 0 ? { rf: 2.45, re: 0.95, ro: 0.1 } : { lf: 2.45, le: 0.95, lo: 0.1 }, w); pose.y -= d; pose.Lf += d * 3.2; pose.Rf += d * 3.2; pose.Lk += d * 6.2; pose.Rk += d * 6.2; pose.La += d * 3; pose.Ra += d * 3; return; }
    if (R.pose === 'stand') { if (!busy) set(R.side < 0 ? { rf: 2.75, re: 0.25, ro: 0.12 } : { lf: 2.75, le: 0.25, lo: 0.12 }, w); pose.sz += 0.03 * S(t * 1.7 + seed * 9) * w; pose.hy += 0.35 * S(t * 0.4 + seed * 7) * w; return; }
    set(R.floor ? FLOOR : SIT, w); if (!busy) set({ rf: 0.62, lf: 0.62, re: 0.75, le: 0.75, rw: 0.1, lw: 0.1 }, w); const out = R.pose === 'look' ? 1 : 0, s = R.side || 1;
    if (out) { pose.hy += s * (0.6 + 0.1 * S(t * 0.7 + seed * 6)) * w; pose.sy += s * 0.26 * w; pose.hx += (0.04 + 0.03 * S(t * 0.53)) * w; } else pose.hy += (0.14 * S(t * 0.5 + seed * 8)) * w; pose.sz += 0.012 * S(t * 2.3 + seed * 5) * w;
  };

  /* ---------- তৈরি পথ: UI আর গল্প দুটোই এখান থেকে নেয় ---------- */
  V.PLANS = { stop: ['আসবে, থামবে, আবার যাবে', 'Arrive, stop, leave'], arrive: ['এসে থামবে', 'Arrive and stop'], depart: ['দাঁড়িয়ে আছে, তারপর ছাড়বে', 'Wait, then leave'], pass: ['না থেমে চলে যাবে', 'Pass by'], journey: ['লম্বা যাত্রা (বাইরের দৃশ্যসহ)', 'Long journey with moving scenery'] };
  V.PACE = { train: 7, bus: 5, palki: 1.25, rickshaw: 2.4, cng: 4, car: 5, boat: 1.2 }; const FAST = { train: 14, bus: 9, palki: 1.6, rickshaw: 3.2, cng: 7, car: 10, boat: 1.6 };
  V.run = (o, from, to, start, v, acc = 1.6, dec = 1.8) => { const P = V.path(o.route.pts), L = P.at[to] - P.at[from]; return { id: uid(), start: r2(start), dur: r2(Math.max(0.3, V.durFor(L, v, acc, dec))), from, to, acc, dec }; };
  // z: পথ কোথায়; dir 1 = বাঁ থেকে ডানে। wait = কতক্ষণ থামবে। ফেরত: কখন থামল আর কখন ছাড়ল
  V.plan = (o, kind, { z = -2.4, dir = 1, dur = 8, wait = 3, x = 0, start = 0.2, zones, v } = {}) => {
    const L = V.length(o), slow = (V.PACE[o.type] || 3) < 2.5, far = (slow ? 8.5 : 13) + L / 2, a = [r2(-dir * far), z], m = [x, z], b = [r2(dir * far), z], pace = v || V.PACE[o.type] || 3; delete o.at; o.keys = [{ ...o.keys[0], t: 0 }]; let R;
    if (kind === 'journey') { const w = v || FAST[o.type] || 4, D = Math.max(3, dur), T = r2(w * D); o.route = { pts: [[0, 0], [T, 0]], zones: zones || [{ at: 0, l: 'gram', r: 'field' }] }; o.runs = [{ id: uid(), start: 0, dur: D, from: 0, to: 1, acc: 0, dec: 0 }]; return { in: 0, out: D }; }
    if (kind === 'pass') { o.route = { pts: [a, b] }; R = [V.run(o, 0, 1, start, pace, 0, 0)]; } else if (kind === 'arrive') { o.route = { pts: [a, m] }; R = [V.run(o, 0, 1, start, pace, 0, 2.2)]; } else if (kind === 'depart') { o.route = { pts: [m, b] }; R = [V.run(o, 0, 1, start, pace, 2.2, 0)]; } else { o.route = { pts: [a, m, b] }; const r = V.run(o, 0, 1, start, pace, 0, 2.2); R = [r, V.run(o, 1, 2, r.start + r.dur + wait, pace, 2.2, 0)]; }
    o.runs = R; return { in: kind === 'depart' ? 0 : r2(R[0].start + R[0].dur), out: kind === 'arrive' ? 1e9 : R[R.length - 1].start };
  };
  V.length = (o) => { const v = V.def(o); return v ? (typeof v.len === 'function' ? v.len(V.params(o)) : v.len || 2) * Math.abs(o.keys[0].s[2]) : 2; };
  // থামার সময়গুলো: [{ i বিন্দু, a এলো, b ছাড়ল }]
  V.stops = (o, dur) => { if (!V.routed(o)) return [{ i: 0, a: 0, b: dur }]; const R = sorted(o.runs || []), L = []; if (!R.length) return [{ i: o.route.at || 0, a: 0, b: dur }]; if (R[0].start > 0.4) L.push({ i: R[0].from || 0, a: 0, b: R[0].start }); R.forEach((r, k) => { const b = R[k + 1] ? R[k + 1].start : dur, a = r.start + r.dur; if (b - a > 0.2 && a < dur) L.push({ i: r.to, a: r2(a), b: r2(b) }); }); return L; };
  // ওঠা শেষ না হলে গাড়ি অপেক্ষা করে: পরের চলাগুলো পিছিয়ে যায়। ফেরত: কত সেকেন্ড পেছাল
  V.settle = (S, d, v) => {
    let moved = 0; for (let n = 0; n < 6; n++) { V.sync(S, d); const G = S.gates.get(v.id) || [], R = sorted(v.runs || []); const r = R.find((x) => G.some(([, b, , a]) => a < x.start + 0.05 && b > x.start - 0.25 && b < x.start + 30)), g = r && Math.max(...G.filter((x) => x[3] < r.start + 0.05).map((x) => x[1])); if (!r || g <= r.start - 0.25) break; const k = r2(g + 0.4 - r.start); for (const x of R) if (x.start >= r.start) x.start = r2(x.start + k); for (const o of d.objs) for (const c of o.trips || []) if (c.v === v.id && c.start > r.start - k) c.start = r2(c.start + k); moved += k; }
    return moved;
  };
  // পথের সময়: কখন ছাড়ে, কত জোরে, কোন বিন্দুতে কত সেকেন্ড থামে। retime এগুলো থেকে runs আবার বানায়
  V.timing = (o) => { const R = sorted(o.runs || []), P = V.path(o.route.pts), n = P.at.length - 1; if (!R.length) return { start: 0.2, v: V.PACE[o.type] || 3, from: 0, to: n, waits: {}, acc: 2, dec: 2 }; const waits = {}; R.forEach((r, i) => { if (R[i + 1]) waits[r.to] = r2(Math.max(0, R[i + 1].start - r.start - r.dur)); }); return { start: R[0].start, v: r2(Math.max(0.2, ...R.map((r) => V.top(P.at[r.to] - P.at[r.from], r)))), from: R[0].from, to: R[R.length - 1].to, waits, acc: R[0].acc ?? 1.5, dec: R[R.length - 1].dec ?? 1.5 }; };
  V.retime = (o, T) => { const up = T.to >= T.from, I = Object.keys(T.waits).map(Number).filter((i) => T.waits[i] > 0 && (up ? i > T.from && i < T.to : i < T.from && i > T.to)).sort((a, b) => (up ? a - b : b - a)), L = [T.from, ...I, T.to]; let s = T.start; o.runs = []; for (let i = 1; i < L.length; i++) { const r = V.run(o, L[i - 1], L[i], s, T.v, i === 1 ? T.acc : 2.2, i === L.length - 1 ? T.dec : 2.2); o.runs.push(r); s = r2(r.start + r.dur + (T.waits[L[i]] || 0)); } };
  // পথ বা সময় বদলের একটাই দরজা: যাত্রীদের ওঠা-নামা যে থামার সাথে বাঁধা ছিল তার সাথেই সরে, তারপর গাড়ি সবার ওঠা পর্যন্ত অপেক্ষা করে
  V.change = (S, d, v, fn) => {
    const A = V.stops(v, d.dur), rides = d.objs.flatMap((o) => (o.trips || []).filter((c) => c.v === v.id)).map((c) => { const at = (t) => A.find((s) => t >= s.a - 0.4 && t <= s.b + 0.4), z = c.start + c.dur; return { c, z, on: c.aboard ? null : at(c.start), off: c.stay ? null : at(z) }; }); fn();
    const B = V.stops(v, 1e6), to = (s, t) => { const n = s && B.find((x) => x.i === s.i); return n ? r2(Math.max(0, n.a + t - s.a)) : t; }; for (const r of rides) { r.c.start = to(r.on, r.c.start); r.c.dur = r2(Math.max(0.5, to(r.off, r.z) - r.c.start)); }
    V.rail(d, v); if (S) V.settle(S, d, v); const end = Math.max(0, ...(v.runs || []).map((r) => r.start + r.dur)); if (end > d.dur) d.dur = Math.min(600, r2(end)); return d;
  };
  V.addPoint = (o, i, p) => { const T = V.timing(o), up = (k) => (k >= i ? k + 1 : k), last = i > T.to && T.to === o.route.pts.length - 1; o.route.pts.splice(i, 0, p.map(r2)); T.from = i === 0 ? 0 : up(T.from); T.to = last ? i : up(T.to); T.waits = Object.fromEntries(Object.entries(T.waits).map(([k, w]) => [up(+k), w])); V.retime(o, T); };
  V.dropPoint = (o, i) => { if (o.route.pts.length < 3) return false; const T = V.timing(o), n = o.route.pts.length - 2, dn = (k) => clamp(k > i ? k - 1 : k, 0, n); o.route.pts.splice(i, 1); T.from = dn(T.from); T.to = dn(T.to); delete T.waits[i]; T.waits = Object.fromEntries(Object.entries(T.waits).map(([k, w]) => [dn(+k), w])); if (T.from === T.to) { T.from = 0; T.to = n; } V.retime(o, T); return true; };
  V.flip = (o) => { const T = V.timing(o), n = o.route.pts.length - 1, a = T.from, b = T.to; o.route.pts.reverse(); T.from = n - b; T.to = n - a; const { acc, dec } = T; T.acc = dec; T.dec = acc; T.waits = Object.fromEntries(Object.entries(T.waits).map(([k, w]) => [n - k, w])); V.retime(o, T); };
  // রেললাইন ছাড়া জায়গায় ট্রেন চললে তার নিচে পথ ধরে লাইন বসে, পথ বদলালে সাথে বদলায়
  V.rail = (d, o) => { if (!(V.def(o) || {}).rail) return; const e = B3.envDef(d.env), old = d.objs.find((x) => x.type === 'rail' && x.p.of === o.id); if (e.rail || e.trek) { if (old) d.objs.splice(d.objs.indexOf(old), 1); return; } const q = B3.trs(o, 0), L = V.length(o) / 2 + 2, s = Math.sin(q.r[1]), c = Math.cos(q.r[1]), pts = V.routed(o) ? B3.clone(o.route.pts) : [[r2(q.p[0] - s * L), r2(q.p[2] - c * L)], [r2(q.p[0] + s * L), r2(q.p[2] + c * L)]]; if (old) old.p.pts = pts; else { const r = B3.newProp('rail', 0, 0, 0, 1, { pts, of: o.id }); d.objs.splice(d.objs.indexOf(o), 0, r); } };
  // মানুষ o কে গাড়ি v তে তোলা। at: কত নম্বর থামায় উঠবে (-1 = শুরু থেকেই ভেতরে), off: কত নম্বর থামায় নামবে (-1 = নামবে না)
  V.board = (d, o, v, { at = -1, off = -1, pose = 'look', seat = '', to } = {}) => {
    const L = V.stops(v, d.dur), a = L[at], z = L[off], n = d.objs.reduce((k, x) => k + (x === o ? 0 : (x.trips || []).filter((c) => a && !c.aboard && c.v === v.id && c.start >= a.a - 0.1 && c.start <= a.b).length), 0), start = a ? r2(a.a + 0.2 + 0.5 * n) : 0, stay = !z || z.a <= start; delete o.att;
    const c = { id: uid(), start, dur: r2(Math.max(0.5, stay ? d.dur - start : z.a + 0.3 - start)), v: v.id, seat, pose, ...(a ? {} : { aboard: true }), ...(stay ? { stay: true } : {}), ...(to ? { to } : {}) }; o.trips = (o.trips || []).filter((x) => x.start + x.dur < start - 0.5).concat(c).sort((x, y) => x.start - y.start); return c;
  };
  // দৃশ্য গোছানো: গাড়ি মুছে গেলে তার যাত্রা, বিন্দু কমলে ভুল নম্বর
  V.tidy = (d) => { const ids = new Set(d.objs.map((o) => o.id)); d.objs = d.objs.filter((o) => !(o.type === 'rail' && o.p.of && !ids.has(o.p.of))); for (const o of d.objs) { if (o.trips) { o.trips = o.trips.filter((c) => c && ids.has(c.v)); if (!o.trips.length) delete o.trips; } if (V.routed(o)) { const n = o.route.pts.length - 1; for (const r of o.runs || []) { r.to = clamp(Math.round(+r.to || 0), 0, n); r.from = clamp(Math.round(+r.from || 0), 0, n); } } else { delete o.route; delete o.runs; } } return d; };
})(window.B3);
