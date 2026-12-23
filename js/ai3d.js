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

  // সব টুকরো এক জায়গায়: { P, U, I, cv }। একাধিক রং বা ছবি থাকলে একটা বড় ছবিতে (atlas) সাজানো
  const gather = (scene, turn = 0) => {
    scene.updateMatrixWorld(true); const P = [], U = [], I = [], v = new V3(), M = [], parts = [], rot = new T3.Matrix4().makeRotationY(turn);
    scene.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position) return; const G = o.geometry, n = G.index ? G.index.count : G.attributes.position.count, add = (m, s, c) => { let k = M.indexOf(m); if (k < 0) k = M.push(m) - 1; parts.push([o, k, s, c]); }; if (Array.isArray(o.material)) for (const g of G.groups) add(o.material[g.materialIndex], g.start, Math.min(g.count, n - g.start)); else add(o.material, 0, n); });
    if (!M.length) throw new Error('empty model'); const single = M.length === 1 && M[0].map && M[0].map.image, n = Math.ceil(Math.sqrt(M.length)), S = single ? 0 : n > 4 ? 128 : 512, cv = document.createElement('canvas'), x = cv.getContext('2d'), im0 = single && M[0].map.image; cv.width = single ? im0.width : n * S; cv.height = single ? im0.height : n * S;
    M.forEach((m, k) => { const ox = single ? 0 : k % n * S, oy = single ? 0 : Math.floor(k / n) * S, w = single ? cv.width : S, h = single ? cv.height : S, col = m.color ? '#' + m.color.getHexString() : '#ffffff'; if (m.map && m.map.image) { x.drawImage(m.map.image, ox, oy, w, h); if (col !== '#ffffff' && !single) { x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(ox, oy, w, h); x.globalCompositeOperation = 'source-over'; } } else { x.fillStyle = col; x.fillRect(ox, oy, w, h); } });
    for (const [o, k, s, c] of parts) { const G = o.geometry, A = G.attributes.position, uv = G.attributes.uv, ix = G.index, t = M[k].map, seen = new Map(), fr = (q) => (q >= 0 && q <= 1 ? q : q - Math.floor(q)); for (let f = s; f < s + c; f++) { const i = ix ? ix.getX(f) : f; let q = seen.get(i); if (q === undefined) { q = P.length / 3; seen.set(i, q); if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(A, i); v.applyMatrix4(o.matrixWorld).applyMatrix4(rot); P.push(v.x, v.y, v.z); let a = uv ? uv.getX(i) : 0.5, b = uv ? uv.getY(i) : 0.5; if (t && t.flipY) b = 1 - b; if (!single) { a = (k % n + 0.02 + fr(a) * 0.96) / n; b = (Math.floor(k / n) + 0.02 + fr(b) * 0.96) / n; } U.push(a, b); } I.push(q); } }
    const m0 = M[0]; return { P, U, I, cv, extra: single ? { normalMap: m0.normalMap, roughnessMap: m0.roughnessMap } : null, mask: single && (m0.alphaTest > 0 || m0.transparent) };
  };

  /* খুব ভারী মডেল (২ লাখের বেশি ত্রিভুজ) হালকা করা, নইলে সাধারণ কম্পিউটার আর ফোনে আটকে যায়। কাছাকাছি বিন্দু এক হয়; ছবির জোড়া (uv) আলাদা থাকে বলে রং ঠিক থাকে */
  const lighten = (d, most = 2e5) => {
    const { P, U, I } = d; if (I.length / 3 < most) return d; let lo = 1e9, hi = -1e9; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
    const c = (hi - lo) / 270, cell = new Map(), key = new Map(), sum = [], cid = [], to = new Int32Array(P.length / 3), U2 = []; for (let i = 0; i < to.length; i++) { const x = Math.floor(P[i * 3] / c) + 1000, y = Math.floor(P[i * 3 + 1] / c) + 1000, z = Math.floor(P[i * 3 + 2] / c) + 1000, k = (x * 4096 + y) * 4096 + z; let q = cell.get(k); if (q === undefined) { q = sum.length; cell.set(k, q); sum.push([0, 0, 0, 0]); } const s = sum[q]; s[0] += P[i * 3]; s[1] += P[i * 3 + 1]; s[2] += P[i * 3 + 2]; s[3]++; const k2 = q * 16384 + Math.floor(U[i * 2] * 96) % 128 * 128 + Math.floor(U[i * 2 + 1] * 96) % 128; let n = key.get(k2); if (n === undefined) { n = cid.length; key.set(k2, n); cid.push(q); U2.push(U[i * 2], U[i * 2 + 1]); } to[i] = n; }
    const P2 = [], I2 = []; for (const q of cid) { const s = sum[q]; P2.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]); } for (let k = 0; k < I.length; k += 3) { const a = to[I[k]], b = to[I[k + 1]], e = to[I[k + 2]]; if (cid[a] !== cid[b] && cid[b] !== cid[e] && cid[a] !== cid[e]) I2.push(a, b, e); } return { ...d, P: P2, U: U2, I: I2 };
  };

  /* নিচ থেকে উপরে উঠতে উঠতে দেখা কোন অংশ কোথায় গিয়ে শরীরে জোড়ে: দুই পা জোড়ে কোমরে, ঝোলানো হাত জোড়ে বগলে।
     ছায়া দেখে বোঝা যায় না এমন মডেলেও (হাত গা ঘেঁষে) হাত-পা একদম ঠিক আলাদা হয়। একটানা চামড়ার মডেল লাগে, না হলে ফল খালি */
  const sweep = (P, I, H) => {
    const nv = P.length / 3, N = 200, W = new Map(), id = new Int32Array(nv), px = [], row = []; for (let i = 0; i < nv; i++) { const k = (Math.round(P[i * 3] / H * 6000) + 60000) * 1e10 + (Math.round(P[i * 3 + 1] / H * 6000) + 1000) * 1e5 + Math.round(P[i * 3 + 2] / H * 6000) + 50000; let q = W.get(k); if (q === undefined) { q = px.length; W.set(k, q); px.push(P[i * 3]); row.push(B3.clamp(Math.floor(P[i * 3 + 1] / H * N), 0, N - 1)); } id[i] = q; }
    const n = px.length, up = Int32Array.from({ length: n }, (_, i) => i), low = Float32Array.from(row), sx = Float64Array.from(px), ct = new Int32Array(n).fill(1), find = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }, E = Array.from({ length: N }, () => []); for (let k = 0; k < I.length; k += 3) for (let c = 0; c < 3; c++) { const a = id[I[k + c]], b = id[I[k + (c + 1) % 3]]; if (a < b) E[Math.max(row[a], row[b])].push(a, b); }
    const out = { arm: {}, leg: null, crotch: 0 }, tag = new Int8Array(n), mark = (root, v) => { for (let i = 0; i < n; i++) if (find(i) === root) tag[i] = v; }; // ১/২: পা, ৩/৪: হাত (বাঁ/ডান)
    for (let r0 = 0; r0 < N * 0.85; r0++) for (let k = 0; k < E[r0].length; k += 2) {
      const a = find(E[r0][k]), b = find(E[r0][k + 1]); if (a === b) continue;
      if (r0 - low[a] > N * 0.1 && r0 - low[b] > N * 0.1 && ct[a] > n * 0.004 && ct[b] > n * 0.004) {
        const xa = sx[a] / ct[a], xb = sx[b] / ct[b], fa = low[a] < N * 0.12, fb = low[b] < N * 0.12;
        if (fa && fb && !out.crotch && xa * xb < 0 && r0 < N * 0.6) { out.crotch = r0 / N * H; mark(a, xa > 0 ? 1 : 2); mark(b, xb > 0 ? 1 : 2); }
        else if (fa !== fb) { const h = fa ? b : a, x = fa ? xb : xa, s = x > 0 ? 'L' : 'R'; if (Math.abs(x) > 0.07 * H && !out.arm[s] && r0 > N * 0.42) { out.arm[s] = { pit: r0 / N * H }; mark(h, x > 0 ? 3 : 4); } }
      }
      const [c, d] = ct[a] > ct[b] ? [a, b] : [b, a]; up[d] = c; low[c] = Math.min(low[c], low[d]); sx[c] += sx[d]; ct[c] += ct[d];
    }
    out.tag = new Int8Array(nv); for (let i = 0; i < nv; i++) out.tag[i] = tag[id[i]]; return out;
  };

  // হাড় বসানো মাপ: { J, P (১.৬৫ লম্বা), n, U, j, w, I, cv, legs, arms, fit }। legs = দুই পা আলাদা, arms = কয়টা হাত পাওয়া গেছে, fit = দাঁড়ানো মানুষের মতো মাপ
  const rigData = ({ P, U, I, cv, mask, extra }) => {
    const nv = P.length / 3; if (!nv) throw new Error('empty model'); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    const H = 1.65, k = H / (hi[1] - lo[1]), mz = (lo[2] + hi[2]) / 2; let mx = (lo[0] + hi[0]) / 2; for (let i = 0; i < nv; i++) { P[i * 3] = (P[i * 3] - mx) * k; P[i * 3 + 1] = (P[i * 3 + 1] - lo[1]) * k; P[i * 3 + 2] = (P[i * 3 + 2] - mz) * k; }
    // মাথার মাঝখানই শরীরের মাঝখান (হাতে ধরা জিনিসে মাপ একদিকে সরে যেতে পারে)
    { const S = shadow(P, I, H), q = []; for (let r = Math.floor(S.N * 0.8); r < S.N * 0.95; r++) { const R = S.runs[r]; if (R.length) q.push((R[0][0] + R[R.length - 1][1]) / 2); } mx = q.length ? median(q) : 0; for (let i = 0; i < nv; i++) P[i * 3] -= mx; }
    const S = shadow(P, I, H), row = (y) => B3.clamp(Math.floor(y / H * S.N), 0, S.N - 1), yOf = (r) => (r + 0.5) / S.N * H, mid = (r) => { const R = S.runs[r]; let b = null, d = 1e9; for (const q of R) { const e = q[0] <= 0 && q[1] >= 0 ? 0 : Math.min(Math.abs(q[0]), Math.abs(q[1])); if (e < d) { d = e; b = q; } } return b; };
    // দুই পা আলাদা যেখানে: নিচ থেকে শেষ সারি যেখানে মাঝখানে ফাঁক
    const K = sweep(P, I, H), tag = K.tag; let crotch = 0, gap = 0; for (let r = row(0.06 * H); r < row(0.55 * H); r++) { const R = S.runs[r], L = R.filter((q) => q[1] < 0.03 * H && q[1] > -0.12 * H).pop(), Q = R.find((q) => q[0] > -0.03 * H && q[0] < 0.12 * H); if (L && Q && R.indexOf(Q) === R.indexOf(L) + 1) { crotch = yOf(r); gap = (L[1] + Q[0]) / 2; } } if (K.crotch) { crotch = K.crotch; let a = 1e9, b = -1e9; for (let i = 0; i < nv; i++) if (P[i * 3 + 1] > crotch - 0.06 * H) { if (tag[i] === 1) a = Math.min(a, P[i * 3]); if (tag[i] === 2) b = Math.max(b, P[i * 3]); } if (a < 1e8 && b > -1e8) gap = (a + b) / 2; } const legs = crotch > 0.1 * H; if (!legs) { crotch = 0.36 * H; gap = 0; }
    // গলা: পায়ের উপরে সবচেয়ে সরু সারি, যার উপরে আবার চওড়া মাথা
    let neck = 0, best = 1e9; const over = Math.max(crotch + 0.14 * H, ...Object.values(K.arm).map((a) => a.pit + 0.08 * H)); for (let r = row(over); r < row(0.92 * H); r++) { const q = mid(r); if (!q) continue; const w = q[1] - q[0]; let up = 0; for (let i = r; i < S.N; i++) { const z = mid(i); if (z) up = Math.max(up, z[1] - z[0]); } if (up > w * 1.25 && w < best) { best = w; neck = yOf(r); } } if (!neck) neck = 0.78 * H;
    const T = []; for (let r = row(crotch + 0.02 * H); r < row(neck - 0.05 * H); r++) { const q = mid(r); if (q) T.push(q); } const edge = { L: T.length ? median(T.map((q) => q[1])) : 0.12 * H, R: T.length ? -median(T.map((q) => q[0])) : 0.12 * H };
    // হাত: শরীর থেকে আলাদা অংশ, বা কাঁধ বরাবর ছড়ানো অংশ (T ভঙ্গি)
    const arm = {}; for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, E = edge[s]; let pit = 0; for (let r = row(crotch - 0.05 * H); r < row(neck); r++) { const m = mid(r); if (S.runs[r].some((q) => q !== m && (q[0] + q[1]) / 2 * sg > E * 1.1)) pit = yOf(r); } if (!pit) for (let r = row(crotch + 0.1 * H); r < row(neck) && !pit; r++) { const m = mid(r); if (m && (sg > 0 ? m[1] : -m[0]) > E * 1.35 + 0.02 * H) pit = yOf(r); } if (pit) arm[s] = { sg, E, pit, S: new V3(sg * E * 0.92, Math.max(pit, neck - 0.07 * H), 0) }; }
    const armW = (x, y) => { for (const s in arm) { const a = arm[s]; if (x * a.sg <= 0 || y > neck + 0.02 * H || y < 0.12 * H) continue; const m = mid(row(y)), q = S.runs[row(y)].find((z) => x >= z[0] - 0.01 * H && x <= z[1] + 0.01 * H); if (y < a.pit && q && q !== m && (q[0] + q[1]) / 2 * a.sg > a.E * 1.1) return [s, 1]; if (y >= a.pit - 0.02 * H) { const w = sm((x * a.sg - a.E) / (0.07 * H) + 0.5) * sm((y - a.pit + 0.02 * H) / (0.03 * H)); if (w > 0) return [s, w]; } } return ['', 0]; };
    for (const s in arm) { const a = arm[s]; let far = 0, n = 0, z = 0; a.tip = a.S.clone().add(new V3(a.sg * 0.1 * H, -0.2 * H, 0)); const D = []; for (let i = 0; i < nv; i++) { const x = P[i * 3], y = P[i * 3 + 1], w = armW(x, y); if (w[0] === s && w[1] > 0.9) { D.push([Math.hypot(x - a.S.x, y - a.S.y), i]); z += P[i * 3 + 2]; n++; } } if (n) { a.S.z = z / n * 0.5; D.sort((p, q) => p[0] - q[0]); far = D[Math.floor((n - 1) * 0.93)][1]; a.tip.set(P[far * 3], P[far * 3 + 1], P[far * 3 + 2]); } if (n < 12 || a.tip.distanceTo(a.S) < 0.1 * H) delete arm[s]; }
    // ঝোলানো হাত (sweep): কাঁধ, কনুই, কব্জি হাতের ঠিক মাঝখান ধরে
    const band = (t, y0, y1) => { let x = 0, y = 0, z = 0, n = 0; for (let i = 0; i < nv; i++) if (tag[i] === t && P[i * 3 + 1] >= y0 && P[i * 3 + 1] < y1) { x += P[i * 3]; y += P[i * 3 + 1]; z += P[i * 3 + 2]; n++; } return n > 3 ? new V3(x / n, y / n, z / n) : null; };
    for (const s in K.arm) {
      const t = s === 'L' ? 3 : 4, sg = s === 'L' ? 1 : -1, { pit } = K.arm[s]; let inn = 1e9, out = 0, bot = 1e9; for (let i = 0; i < nv; i++) if (tag[i] === t) { const x = P[i * 3] * sg, y = P[i * 3 + 1]; bot = Math.min(bot, y); if (y > pit - 0.03 * H) { inn = Math.min(inn, x); out = Math.max(out, x); } } if (inn > 1e8) continue;
      const c = band(t, pit - 0.05 * H, pit), S0 = new V3(sg * (inn + (out - inn) * 0.35), pit + (neck - pit) * 0.7, c ? c.z : 0), tip = band(t, bot, bot + 0.02 * H) || new V3(sg * out, bot, 0), len = tip.distanceTo(S0), at = (u) => { const g = S0.clone().lerp(tip, u), q = band(t, g.y - 0.012 * H, g.y + 0.012 * H); return q || g; };
      if (len < 0.15 * H) continue; arm[s] = { sg, t, pit, inn, S: S0, tip, elbow: at(0.42), wrist: at(0.75), top: Math.max(S0.x * sg * 0.8, inn * 0.9), rad: (out - inn) / 2 };
    }
    const exact = (s) => arm[s] && arm[s].t; // sweep দিয়ে পাওয়া হাত
    const line = (a, x, y) => { const k = B3.clamp((y - a.pit) / Math.max(0.02, neck - a.pit), 0, 1.3), e = a.inn + (a.top - a.inn) * k; return sm((x * a.sg - e) / ((0.025 + 0.06 * Math.min(1, k * 1.6)) * H) + 0.5); };
    const wide = (x, y, i) => { for (const s in arm) { const a = arm[s]; if (!a.t) continue; if (tag[i] === a.t) return [s, y < a.pit - 0.04 * H ? 1 : B3.lerp(line(a, x, y), 1, sm((a.pit - y) / (0.04 * H)))]; if (x * a.sg > 0 && y > a.pit - 0.04 * H && y < neck + 0.06 * H) { const w = line(a, x, y) * (1 - sm((a.pit - y) / (0.04 * H))); if (w > 0) return [s, w]; } } const o = armW(x, y); return o[0] && exact(o[0]) ? ['', 0] : o; };
    const foot = 0.05 * H, thigh = crotch + (K.crotch ? 0.045 : 0.015) * H, knee = (thigh + foot) / 2, lx = (sg) => { const q = legs && S.runs[row(crotch * 0.6)].find((z) => (sg > 0 ? z[0] >= gap - 0.03 * H && z[0] < gap + 0.14 * H : z[1] <= gap + 0.03 * H && z[1] > gap - 0.14 * H)); return q ? (q[0] + q[1]) / 2 : gap + sg * (edge.L + edge.R) * 0.22; }, spot = (sg, y) => { const q = K.crotch ? band(sg > 0 ? 1 : 2, Math.min(y, crotch - 0.03 * H) - 0.015 * H, Math.min(y, crotch - 0.03 * H) + 0.015 * H) : null; return q ? [q.x, y, q.z] : [lx(sg), y, 0]; };
    const J = [['Root', -1, 0, 0, 0], ['Hips', 0, 0, thigh, 0], ['Spine', 1, 0, thigh + 0.03 * H, 0], ['Head', 2, 0, neck, 0], ['LeftUpLeg', 1, ...spot(1, thigh)], ['LeftLeg', 4, ...spot(1, knee)], ['LeftFoot', 5, ...spot(1, foot)], ['RightUpLeg', 1, ...spot(-1, thigh)], ['RightLeg', 7, ...spot(-1, knee)], ['RightFoot', 8, ...spot(-1, foot)]], id = {};
    for (const s in arm) { const a = arm[s], n = s === 'L' ? 'Left' : 'Right', at = (t) => { const q = a.S.clone().lerp(a.tip, t); return [q.x, q.y, q.z]; }; id[s] = J.length; J.push([n + 'Arm', 2, ...at(0)], [n + 'ForeArm', J.length, ...(a.t ? a.elbow.toArray() : at(0.5))], [n + 'Hand', J.length + 1, ...(a.t ? a.wrist.toArray() : at(0.88))]); }
    const j = [], w = [], all = J.map((_, i) => i), blend = legs ? 0.035 * H : 0.16 * H, slope = K.crotch ? 0.3 : 0;
    for (let i = 0; i < nv; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], W = new Array(J.length).fill(0), [s, aw] = wide(x, y, i), hd = sm((y - neck + slope * B3.clamp(z, -0.1 * H, 0.1 * H)) / (0.04 * H) + 0.5), A = arm[s] ? aw * (1 - hd) : 0, rest = 1 - A, leg = sm((thigh - y) / ((K.crotch ? 0.1 : 0.07) * H) + 0.5) * rest * (1 - hd), L0 = sm((x - gap) / blend + 0.5), L = tag[i] === 1 || tag[i] === 2 ? B3.lerp(L0, tag[i] === 1 ? 1 : 0, sm((crotch - y) / (0.03 * H))) : L0, kn = sm((knee - y) / (0.07 * H) + 0.5), ft = sm((foot - y) / (0.03 * H) + 0.5);
      for (const [b, q] of [[4, L], [7, 1 - L]]) { W[b] += leg * q * (1 - kn); W[b + 1] += leg * q * kn * (1 - ft); W[b + 2] += leg * q * kn * ft; } W[3] += hd * rest; const body = Math.max(0, rest - leg - hd * rest), sp = sm((y - thigh) / (0.12 * H)); W[1] += body * (1 - sp); W[2] += body * sp;
      if (A) { const a = arm[s], d = a.tip.clone().sub(a.S), u = new V3(x, y, z).sub(a.S).dot(d) / d.lengthSq(), e = sm((u - (a.t ? 0.42 : 0.5)) / 0.16 + 0.5), h = sm((u - (a.t ? 0.75 : 0.88)) / 0.08 + 0.5); W[id[s]] += A * (1 - e); W[id[s] + 1] += A * e * (1 - h); W[id[s] + 2] += A * e * h; }
      const q = B3.GLB.top4(W, all); j.push(...q[0]); w.push(...q[1]);
    }
    // মসৃণ আলো: একই জায়গার সব বিন্দুর অভিমুখ এক
    const key = (i) => [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 5000)).join(), M = new Map(), a = new V3(), b = new V3(), c = new V3(); for (let q = 0; q < I.length; q += 3) { a.fromArray(P, I[q] * 3); b.fromArray(P, I[q + 1] * 3).sub(a); c.fromArray(P, I[q + 2] * 3).sub(a); b.cross(c); for (let e = 0; e < 3; e++) { const y = key(I[q + e]); if (!M.has(y)) M.set(y, new V3()); M.get(y).add(b); } } const n = []; for (let i = 0; i < nv; i++) { const q = (M.get(key(i)) || new V3(0, 0, 1)).clone().normalize(); n.push(q.x, q.y, q.z || (q.lengthSq() ? 0 : 1)); }
    const D3 = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]; return { J, id, P, n, U, j, w, I, cv, mask, extra, legs, arms: Object.keys(arm).length, fit: D3[2] < D3[1] * 0.75 && D3[0] < D3[1] * 1.3 };
  };

  B3.rigGLB = async (blob, name = 'Character') => {
    const g = await new T3.GLTFLoader().parseAsync(await blob.arrayBuffer(), ''), { J, id, P, n, U, j, w, I, cv } = rigData(gather(g.scene)), si = Math.sin, armUp = (s, t) => (id[s] ? { [id[s]]: [t, 0, 0] } : {});
    return B3.GLB.skinned(name, J, { p: P, n, u: U, j, w, idx: I }, cv, { Idle: [4, (t) => ({ 2: [si(t) * 0.02, 0, si(t) * 0.015], 3: [-si(t) * 0.02, si(t + 1) * 0.06, 0] })], Walk: [1, (t) => ({ 4: [-si(t) * 0.5, 0, 0], 5: [Math.max(0, si(t + 1.9)) * 0.7, 0, 0], 7: [si(t) * 0.5, 0, 0], 8: [Math.max(0, -si(t + 1.9)) * 0.7, 0, 0], ...armUp('L', si(t) * 0.45), ...armUp('R', -si(t) * 0.45) })], Talk: [2, (t) => ({ 2: [0, si(t) * 0.05, 0], 3: [si(t * 3) * 0.05, si(t) * 0.08, 0], ...armUp('R', -0.5 + si(t * 2) * 0.2) })] });
  };

  /* ---------- সাথে সাথে হাড় (ফাইল না বদলে): হাড় ছাড়া মডেল আর ছবির পুতুলও যেন সব কাজ করে ---------- */
  const toScene = (d) => {
    const bones = d.J.map(([name]) => Object.assign(new T3.Bone(), { name })), g = new T3.Group(); d.J.forEach(([, p, x, y, z], i) => { const q = p < 0 ? [0, 0, 0] : d.J[p].slice(2); bones[i].position.set(x - q[0], y - q[1], z - q[2]); if (p < 0) g.add(bones[i]); else bones[p].add(bones[i]); });
    const G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(d.P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(d.n, 3)); G.setAttribute('uv', new T3.Float32BufferAttribute(d.U, 2)); G.setAttribute('skinIndex', new T3.Uint16BufferAttribute(d.j, 4)); G.setAttribute('skinWeight', new T3.Float32BufferAttribute(d.w.map((v) => v / 255), 4)); G.setIndex(d.I);
    const t = new T3.CanvasTexture(d.cv); t.flipY = false; t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; const m = new T3.SkinnedMesh(G, new T3.MeshStandardMaterial({ map: t, ...(d.extra && d.extra.normalMap ? { normalMap: d.extra.normalMap } : {}), roughness: 0.85, side: T3.DoubleSide, alphaTest: d.mask ? 0.4 : 0 })); m.name = 'Body'; g.add(m); g.updateMatrixWorld(true); m.bind(new T3.Skeleton(bones)); m.frustumCulled = false; m.castShadow = true; return g;
  };
  const once = (m, key, f) => { m.auto = m.auto || new Map(); if (!m.auto.has(key)) { let r = null; try { r = f(); } catch (e) { console.warn('no auto skeleton', e.message); } m.auto.set(key, r); } return m.auto.get(key); };
  B3.autoRig = (m, turn = 0) => once(m, 'rig' + turn, () => { const d = rigData(lighten(gather(m.scene, turn))); return d.fit && d.legs && d.arms ? toScene(d) : null; });

  const copyOf = (c) => { const k = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); k.getContext('2d').drawImage(c, 0, 0); return k; };
  /* ছবি ফুলিয়ে গোল করা: ছবির ছায়া থেকে সামনে-পিছনে দুই পাতা, মাঝখানটা মোটা, কিনারা সরু; মাথার পেছনে মুখের বদলে চুলের রং। কোনো AI লাগে না।
     পেছনটা স্বচ্ছ নয় বা মানুষের গড়ন নয়, এমন ছবিতে null (তখন আগের পাতলা পুতুল) */
  B3.puffDoll = (m, img, flip) => once(m, 'puff' + !!flip, () => {
    const ch = Math.min(1024, img.height), cw = Math.max(1, Math.round(img.width * ch / img.height)), cv = Object.assign(document.createElement('canvas'), { width: cw * 2, height: ch }), x = cv.getContext('2d', { willReadFrequently: true }); if (flip) { x.save(); x.translate(cw, 0); x.scale(-1, 1); x.drawImage(img, 0, 0, cw, ch); x.restore(); } else x.drawImage(img, 0, 0, cw, ch);
    const px = x.getImageData(0, 0, cw, ch), d = px.data, R = 170, C = Math.max(8, Math.round(R * cw / ch)), a = new Uint8Array((R + 1) * (C + 1)); let y0 = R, y1 = 0, full = 0; for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) { const X = Math.min(cw - 1, Math.round(c / C * cw)), Y = Math.min(ch - 1, Math.round(r / R * ch)), on = d[(Y * cw + X) * 4 + 3] > 110; if (on) { a[r * (C + 1) + c] = 1; full++; y0 = Math.min(y0, r); y1 = Math.max(y1, r); } }
    if (full < 200 || full > a.length * 0.85) return null; // পেছনটা স্বচ্ছ নয়
    const W = C + 1, D = new Float32Array(a.length), big = 1e6; for (let i = 0; i < a.length; i++) { const c = i % W, r = (i / W) | 0; D[i] = a[i] && r > 0 && c > 0 && r < R && c < C ? big : 0; } const S2 = Math.SQRT2; for (let r = 1; r < R; r++) for (let c = 1; c < C; c++) { const i = r * W + c; D[i] = Math.min(D[i], D[i - 1] + 1, D[i - W] + 1, D[i - W - 1] + S2, D[i - W + 1] + S2); } for (let r = R - 1; r > 0; r--) for (let c = C - 1; c > 0; c--) { const i = r * W + c; D[i] = Math.min(D[i], D[i + 1] + 1, D[i + W] + 1, D[i + W + 1] + S2, D[i + W - 1] + S2); }
    // মোটা হওয়া: ছায়ার ভেতরে যত বড় গোলা আঁটে, সব গোলার বাইরের গা (তাই মাথা বল, হাত-পা নল)
    const H = y1 - y0 || 1, B = new Float32Array(a.length).fill(-1); let Z = new Float32Array(a.length); for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) { let m = -1; for (let k = 0; k <= C; k++) { const v = D[r * W + k]; if (v > 0) m = Math.max(m, v * v - (k - c) * (k - c)); } B[r * W + c] = m; } for (let c = 0; c <= C; c++) for (let r = 0; r <= R; r++) { const i = r * W + c; if (!a[i]) continue; let m = 0; for (let k = 0; k <= R; k++) { const v = B[k * W + c]; if (v > 0) m = Math.max(m, v - (k - r) * (k - r)); } Z[i] = 0.8 * Math.sqrt(m) / H; }
    for (let k = 0; k < 4; k++) { const n = Z.slice(); for (let r = 1; r < R; r++) for (let c = 1; c < C; c++) { const i = r * W + c; if (a[i]) n[i] = (Z[i] * 2 + Z[i - 1] + Z[i + 1] + Z[i - W] + Z[i + W]) / 6; } Z = n; }
    // পেছনের ছবি: একই ছায়া, মাথায় চুলের রং
    const wide = (r) => { let n = 0; for (let c = 0; c <= C; c++) n += a[r * W + c]; return n; }; let nk = 0, bw = 1e9, up = 0; for (let r = y0; r < y0 + H * 0.62; r++) { const w = wide(r); up = Math.max(up, w); if (r > y0 + H * 0.12 && w < up * 0.8 && w < bw) { bw = w; nk = r; } else if (nk && w > bw * 1.25) break; } if (!nk) nk = y0 + H * 0.25;
    const hc = [0, 0, 0]; let hn = 0; for (let Y = Math.round(y0 / R * ch); Y < (y0 + (nk - y0) * 0.16) / R * ch; Y++) for (let X = 0; X < cw; X++) { const i = (Y * cw + X) * 4; if (d[i + 3] > 200) { hc[0] += d[i]; hc[1] += d[i + 1]; hc[2] += d[i + 2]; hn++; } } if (hn) { const ny = nk / R * ch; for (let Y = 0; Y < ny; Y++) { const k = Math.min(1, (ny - Y) / (ch * 0.03)); for (let X = 0; X < cw; X++) { const i = (Y * cw + X) * 4; for (let q = 0; q < 3; q++) d[i + q] += (hc[q] / hn - d[i + q]) * k; } } } // পিঠে বোতাম-টাই নয়: এক রঙের কাপড়ে আলাদা রঙের ছোট দাগ মুছে যায়
    const A0 = d.slice(), alpha = (X, Y) => (X < 0 || Y < 0 || X >= cw || Y >= ch ? 0 : A0[(Math.round(Y) * cw + Math.round(X)) * 4 + 3]); for (let Y = Math.round(nk / R * ch); Y < ch; Y++) for (let X = 0; X < cw; X++) { if (alpha(X, Y) < 200) continue; let e = X; while (e < cw && alpha(e, Y) >= 200) e++; const n = e - X, m = [0, 1, 2].map((q) => { const v = []; for (let k = X; k < e; k += 2) v.push(d[(Y * cw + k) * 4 + q]); return median(v); }), off = (k) => [0, 1, 2].reduce((t, q) => t + Math.abs(d[(Y * cw + k) * 4 + q] - m[q]), 0) > 60; let bad = 0; for (let k = X; k < e; k++) bad += off(k); if (n > cw * 0.04 && bad < n * 0.5) for (let k = X; k < e; k++) if (off(k)) for (let q = 0; q < 3; q++) d[(Y * cw + k) * 4 + q] = m[q]; X = e; }
    x.putImageData(px, cw, 0);
    { const c2 = copyOf(cv); x.globalCompositeOperation = 'destination-over'; for (let s = 0; s < 2; s++) { x.save(); x.beginPath(); x.rect(s * cw, 0, cw, ch); x.clip(); for (const g of [2, 5]) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(c2, u * g, v * g); x.restore(); } x.globalCompositeOperation = 'source-over'; } // কিনারায় কালো দাগ না পড়ে
    // কিনারার বিন্দু ঠিক ছবির ধারে বসে, দুই পাতা সেখানে জোড়া
    const edge = (i) => { const c = i % W, r = (i / W) | 0; let u = 0, v = 0; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (r + q >= 0 && r + q <= R && c + p >= 0 && c + p <= C && a[(r + q) * W + c + p]) { u = p; v = q; break; } let t = 1; for (let k = 0; k <= 10; k++) if (alpha((c + u * k / 10) / C * cw, (r + v * k / 10) / R * ch) > 110) { t = Math.min(1, k / 10 + 0.05); break; } return [c + u * t, r + v * t]; };
    const P = [], U = [], I = [], id = [new Int32Array(a.length).fill(-1), new Int32Array(a.length).fill(-1)], at = (s, i) => { if (id[s][i] < 0) { const [c, r] = a[i] ? [i % W, (i / W) | 0] : edge(i); id[s][i] = P.length / 3; P.push((c - C / 2) / H, (y1 - r) / H, (s ? -1 : 1) * (a[i] ? Z[i] : 0)); U.push((c / C * 0.998 + 0.001 + s) / 2, r / R); } return id[s][i]; };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * W + c, q = [i, i + W, i + W + 1, i + 1]; if (!q.some((k) => a[k])) continue; const f = q.map((k) => at(0, k)), b = q.map((k) => at(1, k)); I.push(f[0], f[1], f[2], f[0], f[2], f[3], b[0], b[2], b[1], b[0], b[3], b[2]); }
    const e = rigData({ P, U, I, cv }); return e.fit && (e.legs ? e.arms : e.arms > 1) ? toScene(e) : null;
  });
})(window.B3);
