/* ai3d.js: ছবি (PNG, JPG, SVG) থেকে চারদিকে গোল 3D চরিত্র।
   ১. B3.AI3D.make: ছবিটা Hugging Face এর ফ্রি TRELLIS এ পাঠায়, GLB ফেরত আসে (key ছাড়া দিনে একবারের মতো; মালিকের ফ্রি Hugging Face key দিলে আরও কয়েকবার। key থাকে শুধু ব্রাউজারের localStorage b3_hf এ)। ছবি বাইরে যায়, তাই ui.js আগে মালিকের অনুমতি নেয়।
   ২. B3.rigGLB: ওই GLB তে হাড় থাকে না; সামনের ছায়া দেখে গলা, দুই পা, দুই হাত কোথায় বুঝে হাড় বসায়, তাই স্টুডিওর সব কাজ চলে। */
(function (B3) {
  'use strict';
  const T3 = THREE, V3 = T3.Vector3, sm = B3.smooth, HOST = 'https://trellis-community-trellis.hf.space', API = HOST + '/gradio_api';

  B3.AI3D = {
    host: HOST,
    key: () => localStorage.getItem('b3_hf') || '',
    setKey: (k) => { k = k.trim(); if (k) localStorage.setItem('b3_hf', k); else localStorage.removeItem('b3_hf'); },
    async check() { const r = await fetch('https://huggingface.co/api/whoami-v2', { headers: { Authorization: 'Bearer ' + B3.AI3D.key() } }); if (r.status === 401 || r.status === 403) return false; if (!r.ok) throw new Error('http ' + r.status); return true; },
    async make(canvas, step = () => {}, signal) {
      const k0 = B3.AI3D.key(), auth = k0 ? { Authorization: 'Bearer ' + k0 } : {}, js = async (u, o = {}) => { const r = await fetch(u, { ...o, headers: { ...o.headers, ...auth }, signal }); if (!r.ok) throw new Error('http ' + r.status); return r.json(); };
      step('send'); const [cfg, info] = await Promise.all([js(HOST + '/config'), js(API + '/info')]), sess = 'b3' + Math.random().toString(36).slice(2, 12);
      const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png')), form = new FormData(); form.append('files', blob, 'character.png'); // আসল ফাইলের নাম পাঠানো হয় না
      const [path] = await js(API + '/upload', { method: 'POST', body: form });
      const call = async (name, data) => {
        const d = cfg.dependencies.find((x) => x.api_name === name); if (!d) throw new Error('api changed');
        await js(API + '/queue/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: data(d), fn_index: d.id, session_hash: sess, event_data: null, trigger_id: null }) });
        const r = await fetch(API + '/queue/data?session_hash=' + sess, { signal, headers: auth }), rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
        for (;;) {
          const { done, value } = await rd.read(); if (done) throw new Error('stream ended'); buf += dec.decode(value, { stream: true }); let i;
          while ((i = buf.indexOf('\n\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 2); if (!line.startsWith('data:')) continue; const m = JSON.parse(line.slice(5)); if (m.msg === 'estimation' && m.rank > 0) step('wait', m.rank); if (m.msg === 'process_starts') step('work'); if (m.msg === 'process_completed') { rd.cancel().catch(() => {}); if (m.success) return m.output.data; const e = new Error(String((m.output && m.output.error) || 'failed')); e.quota = /quota|limit/i.test(e.message + ((m.output && m.output.title) || '')); throw e; } }
        }
      };
      const file = { path, url: API + '/file=' + path, orig_name: 'character.png', meta: { _type: 'gradio.FileData' } }, comp = new Map(cfg.components.map((c) => [c.id, c])), GEN = 'generate_and_extract_glb';
      await call('start_session', () => []); const [clean] = await call('preprocess_image', () => [file]), ps = info.named_endpoints['/' + GEN].parameters; let k = 0;
      const out = await call(GEN, (d) => d.inputs.map((id) => { if ((comp.get(id) || {}).type === 'state') return null; const p = ps[k++]; return p.parameter_name === 'image' ? clean || file : p.parameter_default; }));
      let url = ''; JSON.stringify(out, (_, v) => { if (v && v.path && /\.glb$/i.test(v.path)) url = API + '/file=' + v.path; return v; }); if (!url) throw new Error('no glb'); step('get'); const r = await fetch(url, { signal, headers: auth }); if (!r.ok) throw new Error('http ' + r.status); return r.blob();
    }
  };

  /* ---------- হাড় বসানো ---------- */
  // সামনে থেকে ছায়া: প্রতি সারিতে কোথায় কোথায় শরীর আছে
  const shadow = (P, I, H) => {
    const N = 160, x0 = -0.8 * H, W = 1.6 * H, C = 256, g = Array.from({ length: N }, () => new Uint8Array(C)), cx = (x) => (x - x0) / W * C, cy = (y) => y / H * N;
    for (let k = 0; k < I.length; k += 3) { const a = [0, 1, 2].map((c) => [cx(P[I[k + c] * 3]), cy(P[I[k + c] * 3 + 1])]), lo = Math.max(0, Math.floor(Math.min(a[0][1], a[1][1], a[2][1]))), hi = Math.min(N - 1, Math.floor(Math.max(a[0][1], a[1][1], a[2][1]))); for (let r = lo; r <= hi; r++) { let l = 1e9, h = -1e9; for (let c = 0; c < 3; c++) { const [p, q] = [a[c], a[(c + 1) % 3]], y0 = B3.clamp(p[1], r, r + 1), y1 = B3.clamp(q[1], r, r + 1); if (Math.max(p[1], q[1]) < r || Math.min(p[1], q[1]) > r + 1) continue; for (const y of [y0, y1]) { const x = Math.abs(q[1] - p[1]) < 1e-9 ? null : p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]); for (const v of x === null ? [p[0], q[0]] : [x]) { l = Math.min(l, v); h = Math.max(h, v); } } } for (let c = Math.max(0, Math.floor(l)); c <= Math.min(C - 1, Math.floor(h)); c++) g[r][c] = 1; } }
    return { N, runs: g.map((row) => { const R = []; let s = -1; for (let c = 0; c <= C; c++) { if (c < C && row[c]) { if (s < 0) s = c; } else if (s >= 0) { if (c - s > 1) { const q = [x0 + s / C * W, x0 + c / C * W], last = R[R.length - 1]; if (last && q[0] - last[1] < 0.008 * H) last[1] = q[1]; else R.push(q); } s = -1; } } return R; }) };
  };
  const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

  B3.rigGLB = async (blob, name = 'Character') => {
    const g = await new T3.GLTFLoader().parseAsync(await blob.arrayBuffer(), ''); g.scene.updateMatrixWorld(true); const P = [], U = [], I = []; let map = null; const v = new V3();
    g.scene.traverse((o) => { if (!o.isMesh) return; const G = o.geometry, a = G.attributes.position, u = G.attributes.uv, b = P.length / 3; map = map || o.material.map; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); } const x = G.index ? G.index.array : [...Array(a.count).keys()]; for (const i of x) I.push(b + i); });
    const nv = P.length / 3; if (!nv || !map) throw new Error('empty model'); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    const H = 1.65, k = H / (hi[1] - lo[1]), mz = (lo[2] + hi[2]) / 2; let mx = (lo[0] + hi[0]) / 2; for (let i = 0; i < nv; i++) { P[i * 3] = (P[i * 3] - mx) * k; P[i * 3 + 1] = (P[i * 3 + 1] - lo[1]) * k; P[i * 3 + 2] = (P[i * 3 + 2] - mz) * k; }
    // মাথার মাঝখানই শরীরের মাঝখান (হাতে ধরা জিনিসে মাপ একদিকে সরে যেতে পারে)
    { const S = shadow(P, I, H), q = []; for (let r = Math.floor(S.N * 0.8); r < S.N * 0.95; r++) { const R = S.runs[r]; if (R.length) q.push((R[0][0] + R[R.length - 1][1]) / 2); } mx = q.length ? median(q) : 0; for (let i = 0; i < nv; i++) P[i * 3] -= mx; }
    const S = shadow(P, I, H), row = (y) => B3.clamp(Math.floor(y / H * S.N), 0, S.N - 1), yOf = (r) => (r + 0.5) / S.N * H, mid = (r) => { const R = S.runs[r]; let b = null, d = 1e9; for (const q of R) { const e = q[0] <= 0 && q[1] >= 0 ? 0 : Math.min(Math.abs(q[0]), Math.abs(q[1])); if (e < d) { d = e; b = q; } } return b; };
    // দুই পা আলাদা যেখানে: নিচ থেকে শেষ সারি যেখানে মাঝখানে ফাঁক
    let crotch = 0, gap = 0; for (let r = row(0.06 * H); r < row(0.55 * H); r++) { const R = S.runs[r], L = R.filter((q) => q[1] < 0.03 * H && q[1] > -0.12 * H).pop(), Q = R.find((q) => q[0] > -0.03 * H && q[0] < 0.12 * H); if (L && Q && L !== Q) { crotch = yOf(r); gap = (L[1] + Q[0]) / 2; } } const legs = crotch > 0.1 * H; if (!legs) { crotch = 0.36 * H; gap = 0; }
    // গলা: পায়ের উপরে সবচেয়ে সরু সারি, যার উপরে আবার চওড়া মাথা
    let neck = 0, best = 1e9; for (let r = row(crotch + 0.14 * H); r < row(0.92 * H); r++) { const q = mid(r); if (!q) continue; const w = q[1] - q[0]; let up = 0; for (let i = r; i < S.N; i++) { const z = mid(i); if (z) up = Math.max(up, z[1] - z[0]); } if (up > w * 1.25 && w < best) { best = w; neck = yOf(r); } } if (!neck) neck = 0.78 * H;
    const T = []; for (let r = row(crotch + 0.02 * H); r < row(neck - 0.05 * H); r++) { const q = mid(r); if (q) T.push(q); } const edge = { L: T.length ? median(T.map((q) => q[1])) : 0.12 * H, R: T.length ? -median(T.map((q) => q[0])) : 0.12 * H };
    // হাত: শরীর থেকে আলাদা অংশ, বা কাঁধ বরাবর ছড়ানো অংশ (T ভঙ্গি)
    const arm = {}; for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, E = edge[s]; let pit = 0; for (let r = row(crotch - 0.05 * H); r < row(neck); r++) { const m = mid(r); if (S.runs[r].some((q) => q !== m && (q[0] + q[1]) / 2 * sg > E * 1.1)) pit = yOf(r); } if (!pit) for (let r = row(crotch + 0.1 * H); r < row(neck) && !pit; r++) { const m = mid(r); if (m && (sg > 0 ? m[1] : -m[0]) > E * 1.35 + 0.02 * H) pit = yOf(r); } if (pit) arm[s] = { sg, E, pit, S: new V3(sg * E * 0.92, Math.max(pit, neck - 0.07 * H), 0) }; }
    const armW = (x, y) => { for (const s in arm) { const a = arm[s]; if (x * a.sg <= 0 || y > neck + 0.02 * H || y < 0.12 * H) continue; const m = mid(row(y)), q = S.runs[row(y)].find((z) => x >= z[0] - 0.01 * H && x <= z[1] + 0.01 * H); if (y < a.pit && q && q !== m && (q[0] + q[1]) / 2 * a.sg > a.E * 1.1) return [s, 1]; if (y >= a.pit - 0.02 * H) { const w = sm((x * a.sg - a.E) / (0.07 * H) + 0.5) * sm((y - a.pit + 0.02 * H) / (0.03 * H)); if (w > 0) return [s, w]; } } return ['', 0]; };
    for (const s in arm) { const a = arm[s]; let far = 0, n = 0, z = 0; a.tip = a.S.clone().add(new V3(a.sg * 0.1 * H, -0.2 * H, 0)); const D = []; for (let i = 0; i < nv; i++) { const x = P[i * 3], y = P[i * 3 + 1], w = armW(x, y); if (w[0] === s && w[1] > 0.9) { D.push([Math.hypot(x - a.S.x, y - a.S.y), i]); z += P[i * 3 + 2]; n++; } } if (n) { a.S.z = z / n * 0.5; D.sort((p, q) => p[0] - q[0]); far = D[Math.floor((n - 1) * 0.93)][1]; a.tip.set(P[far * 3], P[far * 3 + 1], P[far * 3 + 2]); } if (n < 12 || a.tip.distanceTo(a.S) < 0.1 * H) delete arm[s]; }
    const foot = 0.05 * H, thigh = crotch + 0.015 * H, knee = (thigh + foot) / 2, lx = (sg) => { const q = legs && S.runs[row(crotch * 0.6)].find((z) => (sg > 0 ? z[0] >= gap - 0.03 * H && z[0] < gap + 0.14 * H : z[1] <= gap + 0.03 * H && z[1] > gap - 0.14 * H)); return q ? (q[0] + q[1]) / 2 : gap + sg * (edge.L + edge.R) * 0.22; }, xL = lx(1), xR = lx(-1);
    const J = [['Root', -1, 0, 0, 0], ['Hips', 0, 0, thigh, 0], ['Spine', 1, 0, thigh + 0.03 * H, 0], ['Head', 2, 0, neck, 0], ['LeftUpLeg', 1, xL, thigh, 0], ['LeftLeg', 4, xL, knee, 0], ['LeftFoot', 5, xL, foot, 0], ['RightUpLeg', 1, xR, thigh, 0], ['RightLeg', 7, xR, knee, 0], ['RightFoot', 8, xR, foot, 0]], id = {};
    for (const s in arm) { const a = arm[s], n = s === 'L' ? 'Left' : 'Right', at = (t) => { const q = a.S.clone().lerp(a.tip, t); return [q.x, q.y, q.z]; }; id[s] = J.length; J.push([n + 'Arm', 2, ...at(0)], [n + 'ForeArm', J.length, ...at(0.5)], [n + 'Hand', J.length + 1, ...at(0.88)]); }
    const j = [], w = [], all = J.map((_, i) => i), blend = legs ? 0.035 * H : 0.16 * H;
    for (let i = 0; i < nv; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], W = new Array(J.length).fill(0), [s, aw] = armW(x, y), hd = sm((y - neck) / (0.04 * H) + 0.5), A = arm[s] ? aw * (1 - hd) : 0, rest = 1 - A, leg = sm((thigh - y) / (0.07 * H) + 0.5) * rest * (1 - hd), L = sm((x - gap) / blend + 0.5), kn = sm((knee - y) / (0.07 * H) + 0.5), ft = sm((foot - y) / (0.03 * H) + 0.5);
      for (const [b, q] of [[4, L], [7, 1 - L]]) { W[b] += leg * q * (1 - kn); W[b + 1] += leg * q * kn * (1 - ft); W[b + 2] += leg * q * kn * ft; } W[3] += hd * rest; const body = Math.max(0, rest - leg - hd * rest), sp = sm((y - thigh) / (0.12 * H)); W[1] += body * (1 - sp); W[2] += body * sp;
      if (A) { const a = arm[s], d = a.tip.clone().sub(a.S), u = v.set(x, y, z).sub(a.S).dot(d) / d.lengthSq(), e = sm((u - 0.5) / 0.16 + 0.5), h = sm((u - 0.88) / 0.08 + 0.5); W[id[s]] += A * (1 - e); W[id[s] + 1] += A * e * (1 - h); W[id[s] + 2] += A * e * h; }
      const q = B3.GLB.top4(W, all); j.push(...q[0]); w.push(...q[1]);
    }
    // মসৃণ আলো: একই জায়গার সব বিন্দুর অভিমুখ এক
    const key = (i) => [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 5000)).join(), M = new Map(), a = new V3(), b = new V3(), c = new V3(); for (let q = 0; q < I.length; q += 3) { a.fromArray(P, I[q] * 3); b.fromArray(P, I[q + 1] * 3).sub(a); c.fromArray(P, I[q + 2] * 3).sub(a); b.cross(c); for (let e = 0; e < 3; e++) { const y = key(I[q + e]); if (!M.has(y)) M.set(y, new V3()); M.get(y).add(b); } } const n = []; for (let i = 0; i < nv; i++) { const q = (M.get(key(i)) || new V3(0, 0, 1)).clone().normalize(); n.push(q.x, q.y, q.z || (q.lengthSq() ? 0 : 1)); }
    const si = Math.sin, armUp = (s, t) => (id[s] ? { [id[s]]: [t, 0, 0] } : {}), cv = document.createElement('canvas'), im = map.image; cv.width = im.width; cv.height = im.height; cv.getContext('2d').drawImage(im, 0, 0);
    return B3.GLB.skinned(name, J, { p: P, n, u: U, j, w, idx: I }, cv, { Idle: [4, (t) => ({ 2: [si(t) * 0.02, 0, si(t) * 0.015], 3: [-si(t) * 0.02, si(t + 1) * 0.06, 0] })], Walk: [1, (t) => ({ 4: [-si(t) * 0.5, 0, 0], 5: [Math.max(0, si(t + 1.9)) * 0.7, 0, 0], 7: [si(t) * 0.5, 0, 0], 8: [Math.max(0, -si(t + 1.9)) * 0.7, 0, 0], ...armUp('L', si(t) * 0.45), ...armUp('R', -si(t) * 0.45) })], Talk: [2, (t) => ({ 2: [0, si(t) * 0.05, 0], 3: [si(t * 3) * 0.05, si(t) * 0.08, 0], ...armUp('R', -0.5 + si(t * 2) * 0.2) })] });
  };
})(window.B3);
