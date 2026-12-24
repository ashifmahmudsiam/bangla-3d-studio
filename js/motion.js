/* motion.js: বাইরের নড়াচড়া (Mixamo এর FBX, FBX ভরা zip, বা GLB) পড়ে স্টুডিওর নিজের ভঙ্গিতে বদলায়।
   ফল: একটা সাধারণ অ্যাকশন (B3.ACTIONS['mo_<ফাইলের id>']), তাই সব চরিত্র, পোশাক, ভিডিও আর GLB তে একইভাবে চলে।
   ফাইল মালিক নিজে নামিয়ে আনেন। Mixamo এর ফাইল বা তার থেকে বানানো তথ্য এই repo তে রাখা যাবে না (আলাদা করে বিলি করা মানা)।
   জমা থাকে শুধু ব্রাউজারে: asset kind 'motion', ভেতরে JSON { n, fps, len, loop, k: [ঘরের নাম], d: [[মান...]] } */
(function (B3) {
  'use strict';
  const T3 = THREE, V = T3.Vector3, Q = T3.Quaternion, PI = Math.PI, TAU = PI * 2, HIP = 0.62, TH = 0.31, SH = 0.26, FPS = 30, MAX = 60, Y = new V(0, 1, 0), Z = new V(0, 0, 1);
  const near = (a, b) => a - TAU * Math.round((a - b) / TAU), sm = B3.smooth, wrap = (a) => a - TAU * Math.round(a / TAU), cl = B3.clamp;

  /* ---------- FBX পড়ার যন্ত্র: দরকার হলে তবেই নামে ---------- */
  let lib; const loadLib = B3.fbxLib = () => lib || (lib = new Promise((ok, no) => { if (window.B3FBX) return ok(window.B3FBX); const s = document.createElement('script'); s.src = 'vendor/fbx.bundle.js'; s.onload = () => ok(window.B3FBX); s.onerror = () => { lib = null; s.remove(); no(new Error('fbx reader not loaded')); }; document.head.append(s); }));

  /* ---------- কঙ্কাল + ক্লিপ -> স্টুডিওর ভঙ্গি ---------- */
  const convert = (root, clip, name) => {
    const R = B3.findRig(root), need = ['armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'head']; if (need.some((k) => !R[k]) || !R.hips) { const e = new Error('no human skeleton'); e.rig = true; throw e; }
    const chest = R.spine[R.spine.length - 1] || R.hips, toe = (b) => b.children.find((x) => /toe/i.test(x.name)), bones = [...need.map((k) => R[k]), R.hips, chest, toe(R.footL), toe(R.footR)].filter(Boolean), wp = (b) => b.getWorldPosition(new V()), wq = (b) => b.getWorldQuaternion(new Q());
    // শুরুর ভঙ্গি (দুই হাত ছড়ানো T): চামড়া থাকলে তার হিসাব থেকে, নইলে ফাইলের হাড় থেকে
    const rest = new Map(), take = () => { root.updateMatrixWorld(true); for (const b of bones) rest.set(b, { p: wp(b), q: wq(b) }); }; root.updateMatrixWorld(true); root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.pose(); }); take();
    const P0 = (b) => rest.get(b).p, up = P0(R.head).y - P0(R.hips).y, armOK = ['L', 'R'].every((s) => { const d = P0(R['hand' + s]).clone().sub(P0(R['arm' + s])).normalize(); return Math.abs(d.x) > 0.6 && Math.abs(d.z) < 0.5; }), ok = up > 0 && armOK && P0(R.footL).y < P0(R.hips).y && P0(R.armL).x > P0(R.armR).x;
    if (!ok) { const e = new Error('unknown rest pose'); e.rig = true; throw e; }
    const mid0 = P0(R.thighL).clone().add(P0(R.thighR)).multiplyScalar(0.5), ground = Math.min(...['footL', 'footR'].map((k) => P0(R[k]).y)) , k = (HIP - 0.05) / (mid0.y - ground); // উরু থেকে গোড়ালি
    const mx = new T3.AnimationMixer(root); mx.clipAction(clip).play(); const len = Math.min(MAX, clip.duration), N = Math.max(2, Math.round(len * FPS)), F = [], prev = {};
    const D = (b) => wq(b).multiply(rest.get(b).q.clone().invert()), dir = (a, b, inv) => wp(b).sub(wp(a)).normalize().applyQuaternion(inv);
    // তিন ঘোরার মান আগের ফ্রেমের কাছাকাছি রাখা, নইলে হাত হঠাৎ পাক খায়
    const euler = (key, q, order = 'XYZ') => { const e = new T3.Euler().setFromQuaternion(q, order), o = prev[key] || [0, 0, 0], m = order === 'XYZ' ? 1 : 2, A = [e.x, e.y, e.z], B = [0, 1, 2].map((i) => (i === m ? PI - A[i] : A[i] + PI)), fit = (a) => a.map((v, i) => near(v, o[i])), a = fit(A), b = fit(B), d = (v) => v.reduce((s, x, i) => s + Math.abs(x - o[i]), 0); return (prev[key] = d(b) < d(a) - 1e-6 ? b : a); };
    const frame = (yAxis, zHint) => { const z = zHint.clone().addScaledVector(yAxis, -zHint.dot(yAxis)).normalize(), x = new V().crossVectors(yAxis, z); return new Q().setFromRotationMatrix(new T3.Matrix4().makeBasis(x, yAxis, z)); };
    for (let i = 0; i <= N; i++) {
      mx.setTime(Math.min(len * i / N, clip.duration - 1e-4)); root.updateMatrixWorld(true); const f = {}, qh = D(R.hips), qc = D(chest), ih = qh.clone().invert(), ic = qc.clone().invert();
      const [rx, ry, rz] = euler('h', qh), [sx, sy, sz] = euler('s', ih.clone().multiply(qc)), [hx, hy, hz] = euler('n', ic.clone().multiply(D(R.head))); Object.assign(f, { rx, ry, rz, sx, sy, sz, hx, hy, hz });
      for (const s of ['L', 'R']) {
        const l = s === 'L', sg = l ? 1 : -1, u = dir(R['arm' + s], R['fore' + s], ic), w = dir(R['fore' + s], R['hand' + s], ic), e = Math.acos(cl(u.dot(w), -1, 1)), own = Z.clone().applyQuaternion(D(R['arm' + s])).applyQuaternion(ic), bend = w.clone().addScaledVector(u, -u.dot(w)), kb = sm((Math.sin(e) - 0.12) / 0.25); // কনুই ভাঁজ থাকলে ভাঁজের দিক, সোজা থাকলে হাড়ের নিজের মোচড়
        if (own.lengthSq() < 0.1) own.copy(Z); own.addScaledVector(u, -own.dot(u)).normalize(); const zA = own.multiplyScalar(1 - kb).addScaledVector(bend.normalize(), kb), a = euler('a' + s, frame(u.clone().negate(), zA), 'XZY'); const c = l ? 'l' : 'r'; f[c + 'f'] = -a[0]; f[c + 'w'] = -sg * a[1]; f[c + 'o'] = sg * a[2]; f[c + 'e'] = e;
        const d = dir(R['thigh' + s], R['shin' + s], ih), n = dir(R['shin' + s], R['foot' + s], ih), g = Math.acos(cl(d.dot(n), -1, 1)), zo = Z.clone().applyQuaternion(D(R['thigh' + s])).applyQuaternion(ih), back = n.clone().addScaledVector(d, -d.dot(n)).negate(), kk = sm((Math.sin(g) - 0.12) / 0.25); zo.addScaledVector(d, -zo.dot(d)).normalize(); const zL = zo.multiplyScalar(1 - kk).addScaledVector(back.normalize(), kk), qt = frame(d.clone().negate(), zL), b = euler('l' + s, qt, 'XZY'); f[s + 'f'] = -b[0]; f[s + 't'] = sg * b[1]; f[s + 'o'] = sg * b[2]; f[s + 'k'] = g;
        const sh = qh.clone().multiply(qt).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), g)).invert(), ft = Z.clone().applyQuaternion(D(R['foot' + s])).applyQuaternion(sh); f[s + 'a'] = cl(Math.atan2(-ft.y, ft.z), -1.1, 1.3);
      }
      // কোমর কোথায়, আর পা যেন মাটিতে ঠিক থাকে
      const m = wp(R.thighL).add(wp(R.thighR)).multiplyScalar(0.5), h = new V((m.x - mid0.x) * k, (m.y - ground) * k + 0.05, (m.z - mid0.z) * k); let src = 9, st = 9;
      for (const s of ['L', 'R']) { const t = toe(R['foot' + s]); src = Math.min(src, (wp(R['foot' + s]).y - P0(R['foot' + s]).y) * k, t ? (wp(t).y - P0(t).y) * k : 9); const sg = s === 'L' ? 1 : -1, q1 = qh.clone().multiply(new Q().setFromEuler(new T3.Euler(-f[s + 'f'], sg * f[s + 't'], sg * f[s + 'o'], 'XZY'))), q2 = q1.clone().multiply(new Q().setFromAxisAngle(new V(1, 0, 0), f[s + 'k'])), an = h.clone().add(new V(0, -TH, 0).applyQuaternion(q1)).add(new V(0, -SH, 0).applyQuaternion(q2)), q3 = q2.multiply(new Q().setFromAxisAngle(new V(1, 0, 0), f[s + 'a'])), te = an.clone().add(new V(0, -0.04, 0.1).applyQuaternion(q3)); st = Math.min(st, an.y - 0.05, te.y - 0.01); }
      const w = sm((h.y / HIP - 0.3) / 0.25); h.y += (src - st) * w; if (w > 0.99) h.y = Math.max(h.y, h.y - src - 0.02); const o = Y.clone().multiplyScalar(HIP).applyQuaternion(qh); f.x = h.x - o.x; f.y = h.y - o.y; f.z = h.z - o.z; F.push(f);
    }
    mx.stopAllAction(); const K = Object.keys(F[0]), A = F[0], B = F[N], diff = K.filter((q) => !'xz'.includes(q)).reduce((s, q) => s + Math.abs(q === 'y' ? (A[q] - B[q]) * 3 : wrap(A[q] - B[q])), 0), cyc = diff < 1.6, loop = cyc || (Math.abs(A.y - B.y) < 0.1 && Math.abs(wrap(A.rx - B.rx)) + Math.abs(wrap(A.rz - B.rz)) < 0.7), dx = B.x - A.x, dz = B.z - A.z, far = Math.hypot(dx, dz);
    if ((cyc && far > 0.12) || far > 1.6) F.forEach((f, i) => { f.x -= dx * i / N; f.z -= dz * i / N; }); // হাঁটা-দৌড়: এক জায়গায় থাকে, জায়গা বদলায় স্টুডিওর "হেঁটে যাও"
    const x0 = A.x, z0 = A.z; F.forEach((f) => { f.x -= x0; f.z -= z0; });
    return { n: name, fps: N / len, len: Math.round(len * 100) / 100, loop, k: K, d: K.map((q) => F.map((f) => Math.round(f[q] * 1000) / 1000)) };
  };

  /* ---------- জমা রাখা মান -> অ্যাকশন ---------- */
  const ANG = (k) => !'xyz'.includes(k), toAction = (m) => { const N = m.d[0].length - 1; return { n: [m.n, m.n], i: '⭐', dur: Math.max(0.4, m.len), g: 'mine', f: (t) => { const u = m.loop ? ((t % m.len) + m.len) % m.len : cl(t, 0, m.len), x = Math.min(N, u * m.fps), i = Math.min(N - 1, Math.floor(x)), r = x - i, o = { gr: 1 }, z = m.loop ? sm((u - m.len + 0.3) / 0.3) : 0; m.k.forEach((k, j) => { const a = m.d[j][i], v = a + (m.d[j][i + 1] - a) * r, d = m.d[j][0] - v; o[k] = ANG(k) ? wrap(v + z * wrap(d)) : v + z * d; }); if (m.fk) { const y = u * 10, a = Math.min(m.fk.length - 1, Math.floor(y)), A = m.fk[a], Bf = m.fk[Math.min(m.fk.length - 1, a + 1)]; o.m = {}; for (const q in A) o.m[q] = A[q] + (Bf[q] - A[q]) * (y - a); } return o; } }; };
  const valid = (m) => m && typeof m.n === 'string' && m.len > 0 && m.fps > 0 && Array.isArray(m.k) && Array.isArray(m.d) && m.k.length === m.d.length && m.k.every((k) => k in B3.POSE0) && m.d.every((a) => Array.isArray(a) && a.length > 1 && a.length === m.d[0].length && a.every(Number.isFinite)) && (!m.fk || (Array.isArray(m.fk) && m.fk.every((f) => f && Object.entries(f).every(([q, v]) => q in B3.FACE0 && Number.isFinite(v))))), idOf = (a) => 'mo_' + a.id;
  const register = async (a) => { if (a.kind !== 'motion' || B3.ACTIONS[idOf(a)]) return; try { const m = JSON.parse(await a.blob.text()); if (valid(m)) B3.ACTIONS[idOf(a)] = toAction(m); } catch (e) { console.warn('motion', e); } };
  // স্টুডিওর সাথে আসা তৈরি নড়াচড়া (moves-cc0.js): মান base64 এর ভেতরে Int16, হাজার গুণ করা
  B3.addMotionPack = (P, g) => { for (const [id, n, i, len, loop, N, b64] of P.clips) { const m = { len, loop: !!loop, fps: N / len, k: P.k }; let D = null; const get = () => { if (!D) { const s = atob(b64), u = new Uint8Array(s.length); for (let q = 0; q < s.length; q++) u[q] = s.charCodeAt(q); const a = new Int16Array(u.buffer); D = toAction({ ...m, n: '', d: P.k.map((_, j) => Array.from(a.subarray(j * (N + 1), (j + 1) * (N + 1)), (v) => v / 1000)) }).f; } return D; }; B3.ACTIONS[id] = { n, i, dur: Math.max(0.4, len), g, f: (t) => get()(t) }; } };
  const add0 = B3.addAsset, load0 = B3.loadAssets, drop0 = B3.dropAsset;
  B3.addAsset = async (...x) => { const a = await add0(...x); await register(a); return a; }; B3.loadAssets = async () => { await load0(); await Promise.all(B3.assets('motion').map(register)); }; B3.dropAsset = async (id) => { delete B3.ACTIONS['mo_' + id]; return drop0(id); };

  /* ---------- ফাইল আনা ---------- */
  const isFBX = (n) => /\.fbx$/i.test(n), isGLB = (n) => /\.(glb|gltf)$/i.test(n), base = (n) => n.split(/[\\/]/).pop().replace(/\.[^.]+$/, '').replace(/^.*@/, '').replace(/[_]+/g, ' ').trim() || 'Motion';
  const read = async (buf, name) => {
    let root, clips; if (isFBX(name)) { const L = await loadLib(), man = new T3.LoadingManager(); man.setURLModifier(() => 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='); root = new L.FBXLoader(man).parse(buf, ''); clips = root.animations; } else { const g = await new T3.GLTFLoader().parseAsync(buf, ''); root = g.scene; clips = g.animations; }
    clips = (clips || []).filter((c) => c.duration > 0.1 && c.tracks.length > 3); if (!clips.length) { const e = new Error('no motion'); e.empty = true; throw e; }
    return clips.map((c) => convert(root, c, clips.length > 1 ? base(c.name || name) : base(name)));
  };
  // files -> { added: [অ্যাকশনের id], bad: [[ফাইলের নাম, কারণ 'rig' | 'empty' | 'read']] }
  B3.importMotions = async (files, step = () => {}) => {
    const added = [], bad = [], one = async (buf, name) => { try { for (const m of await read(buf, name)) { if (!valid(m)) throw new Error('bad numbers'); const same = B3.assets('motion').find((a) => a.name === m.n); const a = await B3.addAsset(new Blob([JSON.stringify(m)], { type: 'application/json' }), m.n, 'motion'); if (same && !B3.inUse(same.id) && !(await B3.projects.usedIn(same.id)).length) await B3.dropAsset(same.id); added.push(idOf(a)); } } catch (e) { console.warn(name, e); bad.push([name, e.rig ? 'rig' : e.empty ? 'empty' : 'read']); } };
    const list = [...files]; for (let i = 0; i < list.length; i++) { const f = list[i]; step(i + 1, list.length, f.name); await new Promise((r) => setTimeout(r, 0)); if (/\.zip$/i.test(f.name)) { try { const z = (await loadLib()).unzipSync(new Uint8Array(await f.arrayBuffer()), { filter: (q) => (isFBX(q.name) || isGLB(q.name)) && !/^__MACOSX/.test(q.name) }), E = Object.entries(z); if (!E.length) bad.push([f.name, 'empty']); for (let j = 0; j < E.length; j++) { step(j + 1, E.length, base(E[j][0])); await new Promise((r) => setTimeout(r, 0)); await one(E[j][1].slice().buffer, E[j][0]); } } catch (e) { console.warn(e); bad.push([f.name, 'read']); } } else if (isFBX(f.name) || isGLB(f.name)) await one(await f.arrayBuffer(), f.name); else bad.push([f.name, 'read']); }
    return { added, bad };
  };
  B3.inUse = (id) => !!(B3.ui && B3.ui.P && JSON.stringify(B3.ui.P).includes(id));
})(window.B3);
