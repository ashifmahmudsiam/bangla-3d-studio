/* camera.js: Camera Studio র হিসাব। সব শুধু সময় t থেকে, তাই preview আর ভিডিও হুবহু এক।
   ক্যামেরার কী: { t, p কোথায়, q কোনদিকে, fov, e } আগের মতোই। নতুন ঘর (না থাকলে আগের হিসাব অক্ষরে অক্ষরে একই):
     look   চরিত্র বা জিনিসের id: ক্যামেরা তার মুখের দিকে তাকিয়ে থাকে, সে নড়লেও
     rig    { m: 'fp' তার চোখে | 'tp' পেছন থেকে | 'ots' কাঁধের উপর দিয়ে, id, to }: ক্যামেরা তার সাথে সাথে চলে
     roll   কাত (ডিগ্রি), sh কাঁপুনি ০-১.৫, dof পেছন ঝাপসা ০-১ (ফোকাস = যেদিকে তাকিয়ে)
   d.cam.curve: কী গুলোর মাঝে বাঁকা মসৃণ পথ, প্রতিটা কী তে থামে না। 'hold' মানে কাট, পথ সেখানে ভাঙে।
   CAM.make: এক চাপের শট। CAM.plan: দৃশ্য আর সংলাপ পড়ে শট প্রস্তাব। */
(function (B3) {
  'use strict';
  const T3 = THREE, C = B3.CAM = {}, r2 = (x) => Math.round(x * 100) / 100, lerp = B3.lerp, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), DEG = Math.PI / 180;
  const find = (d, id) => id && d.objs.find((o) => o.id === id), place = (S, o, t) => (B3.placeAt ? B3.placeAt(S, o, t) : B3.trs(o, t));
  const tall = (S, o) => { const it = S && S.items && S.items.get(o.id); return (it && it.body.userData.headY) || (o.kind === 'char' ? 1.6 : 1); };
  // মাথা কোথায়, কোনদিকে মুখ; হঠাৎ ঘুরলেও ক্যামেরা ঝাঁকি খায় না বলে আশপাশের সময়ের গড়
  const body = (S, o, t, soft) => {
    const q = place(S, o, t), H = tall(S, o) * Math.abs(q.s[1]); let x = 0, z = 0, y = 0, px = 0, pz = 0; const N = soft ? 3 : 0; for (let i = -N; i <= N; i++) { const a = i ? place(S, o, Math.max(0, t + i * 0.1)) : q; x += Math.sin(a.r[1]); z += Math.cos(a.r[1]); px += a.p[0]; pz += a.p[2]; } y = Math.atan2(x, z); const n = 2 * N + 1;
    return { p: soft ? [px / n, q.p[1], pz / n] : q.p, H, yaw: y, head: [q.p[0], q.p[1] + H * (o.kind === 'char' ? 0.86 : 0.55), q.p[2]] };
  };
  C.body = body;
  const rig = (S, d, r, t) => {
    if (r.m[0] === 'v' && B3.VEH) return B3.VEH.rig(S, d, r, t); // গাড়ির ৭ ক্যামেরা: vehicle/trek.js
    const o = find(d, r.id); if (!o) return null; const b = body(S, o, t, true), u = b.H / 1.6, s = Math.sin(b.yaw), c = Math.cos(b.yaw), to = find(d, r.to), T = to && to !== o ? body(S, to, t).head : null, eye = b.head;
    if (r.m === 'fp') { const g = T || [eye[0] + s * 6, eye[1] - 0.5 * u, eye[2] + c * 6], dx = g[0] - eye[0], dz = g[2] - eye[2], L = Math.hypot(dx, dz) || 1, f = 0.42 * u; return { p: [eye[0] + dx / L * f, eye[1] + 0.03 * u, eye[2] + dz / L * f], q: g }; }
    if (r.m === 'ots' && T) { const dx = T[0] - eye[0], dz = T[2] - eye[2], L = Math.hypot(dx, dz) || 1, x = dx / L, z = dz / L; return { p: [eye[0] - x * 1.7 * u - z * 0.85 * u, eye[1] + 0.3 * u, eye[2] - z * 1.7 * u + x * 0.85 * u], q: [T[0], T[1] - 0.06 * u, T[2]] }; }
    return { p: [b.p[0] - s * 3 * u, b.p[1] + b.H * 1.25, b.p[2] - c * 3 * u], q: [b.p[0] + s * 1.6 * u, b.p[1] + b.H * 0.72, b.p[2] + c * 1.6 * u] };
  };
  const extra = (k) => k.look || k.rig || k.roll || k.sh || k.dof;
  // বাঁকা পথ (Hermite): কী র মাঝখানে গতি একটানা, কাটের পাশে আর দুই মাথায় থামে
  const curve = (K, i, t, f) => {
    const a = K[i - 1], b = K[i], h = Math.max(1e-6, b.t - a.t), k = (t - a.t) / h, slope = (j) => { const p = K[j - 1], n = K[j + 1]; return j > 0 && n && K[j].e !== 'hold' && n.e !== 'hold' && p ? f(n).map((v, x) => (v - f(p)[x]) / Math.max(1e-6, n.t - p.t)) : null; }, A = f(a), B = f(b), z = A.map(() => 0), m = slope(i - 1) || z, n = slope(i) || z;
    const k2 = k * k, k3 = k2 * k; return A.map((v, x) => (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * h * m[x] + (-2 * k3 + 3 * k2) * B[x] + (k3 - k2) * h * n[x]);
  };
  // S = দৃশ্যের মঞ্চ (চরিত্রের আসল জায়গা জানতে)। ফেরত: জগতের মাপে p, q, আর fov, roll, sh, dof
  C.at = (S, d, t) => {
    const K = d.cam.keys, f = find(d, d.cam.follow); let o = [0, 0, 0]; if (f) { const a = place(S, f, t).p, b = B3.trs(f, 0).p; o = a.map((v, i) => v - b[i]); }
    if (!d.cam.curve && !K.some(extra)) { const c = B3.camAt(d.cam, t); return { p: c.p.map((v, i) => v + o[i]), q: c.q.map((v, i) => v + o[i]), fov: c.fov, roll: 0, sh: 0, dof: 0 }; }
    let i = 0; while (i < K.length && t >= K[i].t) i++; const b = K[Math.min(i, K.length - 1)], a = i >= K.length ? b : K[Math.max(0, i - 1)], k = a === b ? 0 : (B3.ease[b.e] || B3.ease.smooth)((t - a.t) / Math.max(1e-6, b.t - a.t));
    const real = (x) => { const r = x.rig && rig(S, d, x.rig, t), l = !r && find(d, x.look); return { hide: r && r.hide, p: r ? r.p : x.p.map((v, j) => v + o[j]), q: r ? r.q : l ? body(S, l, t).head : x.q.map((v, j) => v + o[j]) }; }, A = real(a), B = a === b ? A : real(b), num = (n) => lerp(a[n] || 0, b[n] || 0, k);
    let p = mix(A.p, B.p, k), q = mix(A.q, B.q, k); if (d.cam.curve && a !== b && b.e !== 'hold' && !a.rig && !b.rig) { p = curve(K, i, t, (x) => x.p).map((v, j) => v + o[j]); if (!a.look && !b.look) q = curve(K, i, t, (x) => x.q).map((v, j) => v + o[j]); }
    return { p, q, fov: lerp(a.fov, b.fov, k), roll: num('roll'), sh: num('sh'), dof: num('dof'), hide: A.hide || (k > 0.6 && B.hide) || null };
  };

  /* ---------- এক চাপের শট ---------- */
  C.SHOTS = {
    wide: ['পুরো জায়গা (Wide)', 'Wide shot'], est: ['শুরুর দৃশ্য (Establishing)', 'Establishing shot'], mid: ['মাঝামাঝি (Medium)', 'Medium shot'], close: ['মুখ (Close up)', 'Close up'], xclose: ['খুব কাছে (Extreme)', 'Extreme close up'], fp: ['তার চোখে (First person)', 'First person'], tp: ['পেছন থেকে (Third person)', 'Third person'], ots: ['কাঁধের উপর দিয়ে', 'Over the shoulder'], bird: ['পাখির চোখে', "Bird's eye view"], low: ['নিচ থেকে (Low)', 'Low angle'], top: ['উপর থেকে (High)', 'High angle'], side: ['পাশ থেকে', 'Side']
  };
  C.MOVES = { in: ['ধীরে কাছে', 'Push in'], out: ['ধীরে দূরে', 'Pull out'], zoomIn: ['জুম কাছে', 'Zoom in'], zoomOut: ['জুম দূরে', 'Zoom out'], panL: ['বাঁয়ে তাকাও (Pan)', 'Pan left'], panR: ['ডানে তাকাও (Pan)', 'Pan right'], tiltU: ['উপরে তাকাও (Tilt)', 'Tilt up'], tiltD: ['নিচে তাকাও (Tilt)', 'Tilt down'], orbit: ['ঘুরে দেখাও (Orbit)', 'Orbit'], pan: ['পাশে সরো', 'Slide'], up: ['উপরে ওঠো', 'Crane up'] };
  // ক্যামেরা আর চরিত্রের মাঝে দেয়াল বা ঘর পড়লে ক্যামেরা তার এপাশে আসে
  const ray = new T3.Raycaster(), clear = (S, q, p, min) => { if (!S || !S.env) return p; const a = new T3.Vector3(...q), v = new T3.Vector3(...p).sub(a), L = v.length(); if (L < 0.01) return p; ray.set(a, v.divideScalar(L)); ray.near = 0.3; ray.far = L + 0.3; S.env.updateMatrixWorld(true); const h = ray.intersectObject(S.env, true).find((x) => !x.object.isInstancedMesh && !x.object.isSprite && x.object.visible); return h ? v.multiplyScalar(Math.max(min, h.distance - 0.35)).add(a).toArray() : p; };
  // o = কাকে, to = কার দিকে; ফেরত { a, b } (b থাকলে নড়া শট)। জায়গা জগতের মাপে, follow থাকলে off বাদ দিয়ে লেখা
  C.make = (S, d, t, kind, { o = null, to = null, aspect = 16 / 9 } = {}) => {
    const E = B3.envDef(d.env).cam, B = o && !o.att ? body(S, o, t) : null, H = B ? B.H : 1.6, u = H < 0.8 || H > 2 ? H / 1.65 : 1, tallK = aspect < 1 ? 1.15 : 1, f = find(d, d.cam.follow); let off = [0, 0, 0]; if (f) { const a = place(S, f, t).p, b = B3.trs(f, 0).p; off = a.map((v, i) => v - b[i]); }
    const base = B ? [B.p[0], B.p[1] + H * 0.72, B.p[2]] : [...E[1]], yaw = B ? B.yaw * 0.6 : 0, look = o && !o.att ? { look: o.id } : {}, key = (p, q, fov = 36, x = {}) => ({ p: p.map((v, i) => r2(v - off[i])), q: q.map((v, i) => r2(v - off[i])), fov, ...x });
    const F = (dist, up, a = 0, q = base, fov = 36, x = {}) => { const y = yaw + a; dist *= u * tallK; return key(clear(S, q, [q[0] + Math.sin(y) * dist, Math.max(0.2 * Math.min(1, u), q[1] + up * u), q[2] + Math.cos(y) * dist], 0.8 * u), q, fov, x); }, now = C.at(S, d, t), cur = key(now.p, now.q, now.fov);
    const face = B && [B.p[0], B.p[1] + H * 0.84, B.p[2]], dir = now.q.map((v, i) => v - now.p[i]), turn = (h, v) => { const L = Math.hypot(...dir), y = Math.atan2(dir[0], dir[2]) + h, e = B3.clamp(Math.asin(B3.clamp(dir[1] / L, -1, 1)) + v, -1.3, 1.3); return key(now.p, [now.p[0] + Math.sin(y) * Math.cos(e) * L, now.p[1] + Math.sin(e) * L, now.p[2] + Math.cos(y) * Math.cos(e) * L], now.fov); };
    switch (kind) {
      case 'wide': return { a: key(E[0], E[1], 38) };
      case 'est': { const v = E[0].map((x, i) => x - E[1][i]), inside = B3.envDef(d.env).inside; return inside ? { a: key(E[0], E[1], 44), b: key(E[0].map((x, i) => x - v[i] * 0.12), E[1], 38) } : { a: key([E[1][0] - 2.5, E[0][1] + 2.6, E[1][2] + v[2] * 1.55], [E[1][0], E[1][1] + 0.9, E[1][2]], 42), b: key(E[0], E[1], 38) }; }
      case 'mid': return { a: F(3.8, 0.2, 0, base, 36, look) }; case 'close': return { a: F(1.95, 0.05, 0.12, face || base, 34, look) }; case 'xclose': return { a: F(1.15, 0.02, 0.1, face || base, 26, { ...look, dof: 0.5 }) };
      case 'fp': case 'tp': case 'ots': { if (!B) return { a: key(E[0], E[1], 38) }; const m = kind === 'ots' && !to ? 'tp' : kind, R = { m, id: o.id, ...(to && to !== o && { to: to.id }) }, z = rig(S, d, R, t); return { a: key(z.p, z.q, m === 'fp' ? 52 : m === 'tp' ? 42 : 34, { rig: R, ...(m === 'ots' && { dof: 0.35 }) }) }; }
      case 'bird': { const q = B ? [B.p[0], 0, B.p[2]] : [E[1][0], 0, E[1][2]], h = B3.envDef(d.env).inside ? 5 : 11; return { a: key([q[0], h, q[2] + 0.6], q, B3.envDef(d.env).inside ? 60 : 42) }; }
      case 'low': return { a: F(3.2, -0.95, 0, base, 38, look) }; case 'top': return { a: F(5, 3.8, 0, base, 36, look) }; case 'side': return { a: F(3.8, 0.2, Math.PI / 2.4, base, 36, look) };
      case 'in': case 'out': { const g = kind === 'in' ? 0.55 : 1.7; return { a: cur, b: key(now.q.map((v, i) => v + (now.p[i] - v) * g), now.q, now.fov) }; }
      case 'zoomIn': return { a: cur, b: { ...cur, fov: Math.max(12, r2(now.fov * 0.5)) } }; case 'zoomOut': return { a: cur, b: { ...cur, fov: Math.min(80, r2(now.fov * 1.7)) } };
      case 'panL': return { a: cur, b: turn(0.55, 0) }; case 'panR': return { a: cur, b: turn(-0.55, 0) }; case 'tiltU': return { a: cur, b: turn(0, 0.4) }; case 'tiltD': return { a: cur, b: turn(0, -0.4) };
      case 'pan': return { a: cur, b: key([now.p[0] + 2.5, now.p[1], now.p[2]], [now.q[0] + 2.5, now.q[1], now.q[2]], now.fov) }; case 'up': return { a: cur, b: key([now.p[0], now.p[1] + 3, now.p[2] + 0.5], now.q, now.fov) };
      case 'orbit': { const s = [-0.9, -0.45, 0, 0.45, 0.9].map((a) => F(4.4, 0.5, a)); return { a: s[0], mid: s.slice(1, 4), b: s[4] }; }
      default: return { a: cur };
    }
  };
  // শট বসানো; end = নড়া শট কতক্ষণে শেষ। শটের ভেতরে আগের কী থাকলে সরে
  C.put = (d, t, s, end, cut = true) => {
    const K = d.cam.keys; t = r2(t); end = r2(Math.min(d.dur, end)); if (s.b) for (let i = K.length - 1; i >= 0; i--) if (K[i].t > t + 0.03 && K[i].t < end + 0.03 && K.length > 1) K.splice(i, 1);
    const set = (at, v) => { const old = K.find((x) => Math.abs(x.t - at) < 0.04); if (old) for (const n of ['look', 'rig', 'roll', 'sh', 'dof']) delete old[n]; return B3.setKey(K, at, v); };
    if (t < 0.05 && K.length === 1) { const k = K[0]; for (const n of ['look', 'rig', 'roll', 'sh', 'dof']) delete k[n]; Object.assign(k, s.a); } else set(t, { ...s.a, e: cut ? 'hold' : 'smooth' });
    if (s.b && end > t + 0.2) { const M = [...(s.mid || []), s.b]; M.forEach((m, i) => set(r2(t + (end - t) * (i + 1) / M.length), { ...m, e: M.length > 1 ? 'linear' : 'smooth' })); } return K;
  };

  /* ---------- শট প্রস্তাব ---------- */
  C.WHY = { open: ['দৃশ্যের শুরু, আগে জায়গাটা চেনানো', 'Opening: show the place first'], first: ['কে কথা শুরু করল', 'Who starts talking'], reply: ['উত্তর দিচ্ছে, তাই অন্যজনের কাঁধের উপর দিয়ে', 'A reply, seen over the other person'], strong: ['জোরালো আবেগ, মুখ কাছে', 'Strong emotion, so close on the face'], ask: ['প্রশ্ন, মুখ দেখা দরকার', 'A question: show the face'], long: ['একই জন অনেকক্ষণ বলছে, একটু বদল', 'The same person talks for long, so change the angle'], walk: ['হাঁটছে, তাই সাথে সাথে', 'Walking, so move along'], many: ['অনেকে আছে, সবাইকে দেখানো', 'Several people, show everyone'], calm: ['শান্ত কথা', 'Calm talk'], end: ['শেষে একটু পিছিয়ে', 'Pull back at the end'], ai: ['AI এর প্রস্তাব', 'Suggested by the AI'] };
  const HOT = /!|বাঁচাও|সাবধান|পালাও|আগুন|মরে|ভয়|চোর|বাঘ|সর্বনাশ|help|fire|run|watch out/i, STRONG = ['angry', 'sad', 'cry', 'scared', 'fear', 'surprise', 'shock', 'shout', 'excited'];
  C.lines = (d) => d.objs.flatMap((o) => (o.says || []).map((c) => ({ o, c }))).filter((x) => x.c.start < d.dur - 0.2 && (x.c.text || x.c.en || x.c.src)).sort((a, b) => a.c.start - b.c.start);
  C.plan = (d) => {
    const L = C.lines(d), who = d.objs.filter((o) => o.kind === 'char' && !o.hide), out = [], add = (t, kind, why, o, to, move) => { t = r2(Math.max(0, t)); const p = out[out.length - 1]; if (p && t - p.t < 1.1) { if (out.length === 1 && t < 0.6) out.pop(); else return; } if (p && p.kind === kind && p.id === (o ? o.id : '')) return; out.push({ t, kind, why, id: o ? o.id : '', to: to ? to.id : '', ...(move && { move }) }); };
    add(0, d.dur > 7 && !B3.envDef(d.env).inside ? 'est' : 'wide', 'open'); let last = null, run = 0; const openFor = Math.min(2.2, d.dur * 0.3);
    if (!L.length) { const w = who.find((o) => o.keys.length > 1 && B3.distAt(o, d.dur) > 1.5); if (w) add(openFor, 'tp', 'walk', w); else if (who[0]) { add(openFor, 'mid', 'calm', who[0]); if (d.dur > 9) add(d.dur * 0.6, 'close', 'long', who[0], null, 'in'); } }
    L.forEach(({ o, c }, i) => {
      const t = Math.max(c.start - 0.12, i ? 0 : 1.1), same = last === o; run = same ? run + 1 : 0; const text = `${c.text || ''} ${c.en || ''}`, face = (o.faces || []).find((f) => f.start < c.start + c.dur && f.start + f.dur > c.start), hot = HOT.test(text) || STRONG.includes(c.emo) || (face && STRONG.includes(face.face)), prev = i ? L[i - 1].o : null, to = prev && prev !== o ? prev : (L[i + 1] && L[i + 1].o !== o ? L[i + 1].o : who.find((x) => x !== o)), near = to && Math.hypot(...[0, 2].map((k) => B3.trs(o, c.start).p[k] - B3.trs(to, c.start).p[k])) < 5;
      if (t > c.start + c.dur - 0.4) { last = o; return; } if (B3.speedAt(o, c.start + c.dur / 2) > 0.4) add(t, 'side', 'walk', o); else if (hot) add(t, 'close', 'strong', o, null, 'in'); else if (!same && prev && near && i % 2) add(t, 'ots', 'reply', to, o); else if (/[?？]/.test(text)) add(t, 'close', 'ask', o); else if (same && run % 2) add(t, 'side', 'long', o); else if (who.length > 3 && i % 4 === 3) add(t, 'wide', 'many'); else add(t, i ? 'mid' : 'mid', i ? 'calm' : 'first', o);
      if (c.dur > 5) add(c.start + c.dur * 0.55, 'close', 'long', o, null, 'in'); last = o;
    });
    const z = L.length ? L[L.length - 1].c.start + L[L.length - 1].c.dur : 0; if (z && d.dur - z > 1.6) add(z + 0.3, 'wide', 'end'); return out;
  };
  // প্রস্তাব থেকে পুরো দৃশ্যের কী; আগের কী বদলে যায় (ডাকে যে সে Undo রাখে)
  C.apply = (S, d, list, aspect) => {
    const L = list.filter((s) => s.t < d.dur - 0.2).sort((a, b) => a.t - b.t); if (!L.length) return false; const keys = [], old = d.cam; d.cam = { ...old, follow: '', curve: false }; d.cam.keys = [{ t: 0, p: [...B3.envDef(d.env).cam[0]], q: [...B3.envDef(d.env).cam[1]], fov: 38, e: 'smooth' }];
    L.forEach((s, i) => { const t = i ? s.t : 0, end = L[i + 1] ? L[i + 1].t - 0.05 : d.dur, m = C.make(S, d, t, C.SHOTS[s.kind] ? s.kind : 'mid', { o: find(d, s.id), to: find(d, s.to), aspect }), a = { t: r2(t), ...m.a, e: i ? 'hold' : 'smooth' }; keys.push(a); let b = m.b; if (!b && s.move === 'in' && !a.rig) { const g = 0.86; b = { ...m.a, p: a.q.map((v, k) => r2(v + (a.p[k] - v) * g)) }; } if (b && end > t + 0.4) keys.push({ t: r2(end), ...b, e: 'linear' }); else if (L[i + 1] && a.rig) keys.push({ ...B3.clone(a), t: r2(end), e: 'linear' }); });
    d.cam.keys = keys; return true;
  };

  /* ---------- পেছন ঝাপসা (Depth of Field) ---------- */
  // দৃশ্য আগে আলাদা ছবিতে আঁকে (গভীরতা সহ), তারপর ফোকাসের বাইরের অংশ ঝাপসা করে পর্দায়। রং আর tone আগের মতোই
  C.Blur = class {
    constructor(r) {
      this.r = r; this.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T3.Scene(); this.m = new T3.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, dep: { value: null }, px: { value: new T3.Vector2() }, near: { value: 0.1 }, far: { value: 260 }, focus: { value: 5 }, amt: { value: 0 } },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D map, dep; uniform vec2 px; uniform float near, far, focus, amt;
          float z(vec2 p){ float d = texture2D(dep, p).x; return near * far / (far - d * (far - near)); }
          float coc(float d){ float k = abs(d - focus) / max(d, .01); return clamp((k - .12) * 1.5, 0., 1.) * amt; }
          void main(){ float d0 = z(u), c0 = coc(d0), R = 0.; vec3 s = texture2D(map, u).rgb; float w = 1.;
            for (int i = 0; i < 40; i++){ float r = sqrt((float(i) + .5) / 40.), a = float(i) * 2.399963; vec2 p = u + vec2(cos(a), sin(a)) * r * px * 26.; float d = z(p), c = coc(d); if (d > d0) c = min(c, c0 * 1.6); float k = smoothstep(r - .12, r + .12, c); s += min(texture2D(map, p).rgb, vec3(4.)) * k; w += k; }
            gl_FragColor = vec4(s / w, 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` });
      this.scene.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), this.m)); this.size = new T3.Vector2();
    }
    draw(scene, cam, focus, amt) {
      const r = this.r, s = r.getDrawingBufferSize(this.size), w = s.x, h = s.y; if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.free(); this.rt = new T3.WebGLRenderTarget(w, h, { type: T3.HalfFloatType, samples: 4, depthTexture: new T3.DepthTexture(w, h) }); }
      r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null); const u = this.m.uniforms, k = Math.min(w, h) / 1080; u.map.value = this.rt.texture; u.dep.value = this.rt.depthTexture; u.px.value.set(k / w, k / h); u.near.value = cam.near; u.far.value = cam.far; u.focus.value = focus; u.amt.value = amt; r.render(this.scene, this.cam);
    }
    free() { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.rt = null; } }
  };
})(window.B3);
