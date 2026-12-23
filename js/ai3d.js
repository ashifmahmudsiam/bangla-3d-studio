/* ai3d.js: ছবি (PNG, JPG, SVG) থেকে চারদিকে গোল আসল 3D (GLB)।
   ১. B3.AI3D.make(canvas, { engine, thing }): ছবিটা বাইরের AI এ পাঠায়, GLB ফেরত আসে। ছবি বাইরে যায়, তাই ui.js আগে মালিকের অনুমতি নেয়।
      free: Hugging Face এর TRELLIS (key ছাড়া দিনে একবারের মতো; ফ্রি key দিলে আরও কয়েকবার; key থাকলে আগে Microsoft এর TRELLIS.2 চেষ্টা করে, সেটা PRO অ্যাকাউন্টে চলে)।
      trellis2, meshy: fal.ai এর প্রিমিয়াম মডেল, মালিকের নিজের key আর টাকায়। key দুটো শুধু ব্রাউজারের localStorage এ (b3_hf, b3_fal)।
   ২. B3.rigGLB: ওই GLB তে হাড় থাকে না; সামনের ছায়া দেখে গলা, দুই পা, দুই হাত কোথায় বুঝে হাড় বসায়, তাই স্টুডিওর সব কাজ চলে। */
(function (B3) {
  'use strict';
  const T3 = THREE, V3 = T3.Vector3, sm = B3.smooth, FREE = 'https://trellis-community-trellis.hf.space', PRO = 'https://microsoft-trellis-2.hf.space', FAL = 'https://queue.fal.run/';

  const store = (n) => [() => localStorage.getItem(n) || '', (k) => { k = k.trim(); if (k) localStorage.setItem(n, k); else localStorage.removeItem(n); }], [hfKey, setHf] = store('b3_hf'), [falKey, setFal] = store('b3_fal');
  const nap = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); if (signal) signal.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('stopped', 'AbortError')); }, { once: true }); });
  // Hugging Face এর একটা space (Gradio) চালানো; ফল GLB blob
  const space = async (HOST, blob, step, signal) => {
    const API = HOST + '/gradio_api', k0 = hfKey(), auth = k0 ? { Authorization: 'Bearer ' + k0 } : {}, js = async (u, o = {}) => { const r = await fetch(u, { ...o, headers: { ...o.headers, ...auth }, signal }); if (!r.ok) throw new Error('http ' + r.status); return r.json(); };
    step('send'); const cfg = await js(HOST + '/config'), sess = 'b3' + Math.random().toString(36).slice(2, 12), form = new FormData(); form.append('files', blob, 'character.png'); // আসল ফাইলের নাম পাঠানো হয় না
    const [path] = await js(API + '/upload', { method: 'POST', body: form }), comp = new Map(cfg.components.map((c) => [c.id, c]));
    const call = async (name, data) => {
      const d = cfg.dependencies.find((x) => x.api_name === name); if (!d) throw new Error('api changed');
      await js(API + '/queue/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: data(d), fn_index: d.id, session_hash: sess, event_data: null, trigger_id: null }) });
      const r = await fetch(API + '/queue/data?session_hash=' + sess, { signal, headers: auth }), rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { done, value } = await rd.read(); if (done) throw new Error('stream ended'); buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf('\n\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 2); if (!line.startsWith('data:')) continue; const m = JSON.parse(line.slice(5)); if (m.msg === 'estimation' && m.rank > 0) step('wait', m.rank); if (m.msg === 'process_starts') step('work'); if (m.msg === 'process_completed') { rd.cancel().catch(() => {}); if (m.success) return m.output.data; const e = new Error(String((m.output && m.output.error) || 'failed')); e.quota = /quota|limit|maximum allowed/i.test(e.message + ((m.output && m.output.title) || '')); const w = /again in (\d+):(\d+)/i.exec(e.message); if (w) e.wait = [+w[1], +w[2]]; throw e; } }
      }
    };
    const file = { path, url: API + '/file=' + path, orig_name: 'character.png', meta: { _type: 'gradio.FileData' } }, GEN = ['generate_glb', 'generate_and_extract_glb'].find((n) => cfg.dependencies.some((d) => d.api_name === n));
    await call('start_session', () => []); const [clean] = await call('preprocess_image', () => [file]);
    // ভালো মান: বড় টেক্সচার; ত্রিভুজ মাঝারি, যেন ফোনেও চলে
    const want = (c) => { const n = (c.props && c.props.label) || '', v = c.props ? c.props.value : null; return /texture size/i.test(n) ? 2048 : /decimation/i.test(n) ? 100000 : v === undefined ? null : v; };
    const out = await call(GEN, (d) => { let im = 0; return d.inputs.map((id) => { const c = comp.get(id) || {}; return c.type === 'state' ? null : c.type === 'image' ? (im++ ? null : clean || file) : c.type === 'gallery' ? [] : want(c); }); });
    let url = ''; JSON.stringify(out, (_, v) => { if (v && v.path && /\.glb$/i.test(v.path)) url = API + '/file=' + v.path; return v; }); if (!url) throw new Error('no glb'); step('get'); const r = await fetch(url, { signal, headers: auth }); if (!r.ok) throw new Error('http ' + r.status); return r.blob();
  };
  const fal = async (id, body, step, signal) => {
    const go = async (u, o = {}) => { const r = await fetch(u, { ...o, headers: { Authorization: 'Key ' + falKey(), ...(o.body ? { 'content-type': 'application/json' } : {}) }, signal }), t = await r.text(); if (!r.ok) { const e = new Error('fal ' + r.status + ' ' + t.slice(0, 200)); e.money = /balance|locked|billing|payment/i.test(t) || r.status === 402; e.key = !e.money && (r.status === 401 || r.status === 403); throw e; } return JSON.parse(t); };
    step('send'); const q = await go(FAL + id, { method: 'POST', body: JSON.stringify(body) }), mine = (u) => { if (!String(u).startsWith(FAL)) throw new Error('bad url'); return u; }, st = mine(q.status_url), res = mine(q.response_url); // key শুধু fal এর ঠিকানাতেই যায়
    for (;;) { const s = await go(st); if (s.status === 'IN_QUEUE' && s.queue_position > 0) step('wait', s.queue_position); else step('work'); if (s.status === 'COMPLETED') break; await nap(3000, signal); }
    const o = await go(res), f = o.rigged_character_glb || o.model_glb; if (!f || !/^https:/.test(f.url)) throw new Error('no glb'); step('get'); const r = await fetch(f.url, { signal }); if (!r.ok) throw new Error('http ' + r.status); return r.blob();
  };
  // GLB তে ধাতুর মাপ না লেখা থাকলে পুরো ধাতু ধরা হয়, তখন কালো দেখায়; তাই ০ লিখে দেওয়া
  const dull = async (blob) => { const b = await blob.arrayBuffer(), v = new DataView(b); if (b.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) throw new Error('not a glb'); const n = v.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))); let ch = false; for (const m of J.materials || []) { const p = (m.pbrMetallicRoughness = m.pbrMetallicRoughness || {}); if (p.metallicFactor === undefined && !p.metallicRoughnessTexture) { p.metallicFactor = 0; ch = true; } } if (!ch) return blob; let t = new TextEncoder().encode(JSON.stringify(J)); const L = Math.ceil(t.length / 4) * 4, pad = new Uint8Array(L).fill(32); pad.set(t); const rest = new Uint8Array(b, 20 + n), h = new DataView(new ArrayBuffer(20)); h.setUint32(0, 0x46546c67, true); h.setUint32(4, 2, true); h.setUint32(8, 20 + L + rest.length, true); h.setUint32(12, L, true); h.setUint32(16, 0x4e4f534a, true); return new Blob([h.buffer, pad, rest], { type: 'model/gltf-binary' }); };

  B3.AI3D = {
    // usd: ২০২৬ সালের ডিসেম্বরে fal.ai এর লেখা দাম; বদলাতে পারে
    ENGINES: [
      { id: 'free', n: ['ফ্রি: TRELLIS', 'Free: TRELLIS'], d: ['বিনা টাকায়। key ছাড়া দিনে একবারের মতো, ফ্রি Hugging Face key দিলে আরও কয়েকবার।', 'No cost. About once a day without a key, more with a free Hugging Face key.'], site: 'Hugging Face' },
      { id: 'trellis2', n: ['প্রিমিয়াম: TRELLIS.2', 'Premium: TRELLIS.2'], usd: 0.3, d: ['Microsoft এর নতুন মডেল, অনেক সূক্ষ্ম। মানুষ আর জিনিস, দুটোই ভালো হয়।', 'Newest Microsoft model with much finer detail, for people and things.'], site: 'fal.ai' },
      { id: 'meshy', n: ['প্রিমিয়াম: Meshy 6', 'Premium: Meshy 6'], usd: 0.8, d: ['চরিত্রের জন্য: AI নিজেই হাত-পায়ের আসল হাড় বসিয়ে দেয়।', 'For characters: it also builds a real skeleton.'], site: 'fal.ai' }
    ],
    key: hfKey, setKey: setHf, falKey, setFal,
    async check() { const r = await fetch('https://huggingface.co/api/whoami-v2', { headers: { Authorization: 'Bearer ' + hfKey() } }); if (r.status === 401 || r.status === 403) return false; if (!r.ok) throw new Error('http ' + r.status); return true; },
    // কোনো মডেল না চালিয়ে শুধু key দেখা: নেই এমন কাজের খবর চাইলে ভুল key তে ৪০১ আসে
    async checkFal() { const r = await fetch(FAL + 'fal-ai/trellis-2/requests/00000000-0000-0000-0000-000000000000/status', { headers: { Authorization: 'Key ' + falKey() } }); if (r.status >= 500) throw new Error('http ' + r.status); return r.status !== 401 && r.status !== 403; },
    async make(canvas, { engine = 'free', thing = false, step = () => {}, signal } = {}) {
      const c = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }), k = Math.min(1, 1024 / Math.max(c.width, c.height)); c.width = Math.max(1, Math.round(c.width * k)); c.height = Math.max(1, Math.round(c.height * k)); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
      if (engine === 'free') { const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); if (hfKey()) try { return await dull(await space(PRO, blob, step, signal)); } catch (e) { if (e.name === 'AbortError') throw e; console.warn('TRELLIS.2', e.message); } return dull(await space(FREE, blob, step, signal)); }
      const url = c.toDataURL('image/png'); return dull(engine === 'meshy' ? await fal('fal-ai/meshy/v6/image-to-3d', { image_url: url, target_polycount: 30000, ...(thing ? {} : { pose_mode: 'a-pose', enable_rigging: true }) }, step, signal) : await fal('fal-ai/trellis-2', { image_url: url, resolution: 1024, decimation_target: 60000, texture_size: 2048 }, step, signal));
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
