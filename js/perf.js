/* perf.js: যন্ত্রের শক্তি বুঝে এডিটরের ছবির মান ঠিক রাখা। শুধু এডিটরের পর্দায় লাগে; বানানো ভিডিওতে (export.js) কখনো নয়, সেখানে সবসময় পুরো মান।
   B3.PERF.q = এখনকার মান: pr পিক্সেল, shadow ছায়ার মাপ, still স্থির জিনিসের ছায়া, tex ছবির সবচেয়ে বড় মাপ, leaf ঘাস-পাতার ভাগ, lod ভারী মডেলের ত্রিভুজের ভাগ, fps, idle থেমে থাকলে কত ms পরপর, aa মসৃণ কিনারা, half চলার সময় ছায়া এক ছবি বাদে বাদে, rest এত ms কেউ কিছু না ছুঁলে থেমে থাকা পর্দা আর আঁকে না।
   মান বসায় Engine (engine.js) -> PERF.tune(stage)। পর্দা js/studio/perf.js। */
(function (B3) {
  'use strict';
  const T3 = THREE, KEY = 'b3_perf';
  const L = {
    low: { pr: 0.8, shadow: 512, still: false, tex: 512, leaf: 0.4, lod: 0.2, fps: 24, idle: 160, aa: false, half: true, rest: 8000 },
    medium: { pr: 1.25, shadow: 1024, still: true, tex: 1024, leaf: 0.7, lod: 0.5, fps: 30, idle: 60, aa: true },
    high: { pr: 1.5, shadow: 2048, still: true, tex: 4096, leaf: 1, lod: 1, fps: 60, idle: 33, aa: true }
  };
  const P = B3.PERF = { LEVELS: L, scale: 1 };
  P.NAMES = { auto: ['নিজে থেকে', 'Automatic'], low: ['কম', 'Low'], medium: ['মাঝারি', 'Medium'], high: ['বেশি', 'High'], custom: ['নিজের মতো', 'Custom'] };
  const cl = B3.clamp, num = (v, a, b, d) => (Number.isFinite(+v) ? cl(+v, a, b) : d);
  const clean = (c) => { const d = L.medium; c = c || {}; return { pr: num(c.pr, 0.5, 2, d.pr), shadow: [0, 512, 1024, 2048].includes(+c.shadow) ? +c.shadow : d.shadow, still: c.still !== false, tex: [256, 512, 1024, 2048, 4096].includes(+c.tex) ? +c.tex : d.tex, leaf: num(c.leaf, 0.2, 1, d.leaf), lod: num(c.lod, 0.1, 1, d.lod), fps: [15, 24, 30, 60].includes(+c.fps) ? +c.fps : d.fps, idle: num(c.idle, 33, 1000, d.idle), aa: c.aa !== false }; };
  let S; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { S = {}; } S = { mode: P.NAMES[S.mode] ? S.mode : 'auto', custom: clean(S.custom), adapt: S.adapt !== false, drop: Math.min(2, Math.max(0, S.drop | 0)) };

  /* ---------- যন্ত্র চেনা ---------- */
  let dev; P.device = () => {
    if (dev) return dev; let gpu = '', max = 0; try { const g = document.createElement('canvas').getContext('webgl2'); if (g) { const x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''); max = g.getParameter(g.MAX_TEXTURE_SIZE); const y = g.getExtension('WEBGL_lose_context'); if (y) y.loseContext(); } } catch (_) { }
    return (dev = { gpu, max, mem: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0, touch: matchMedia('(pointer: coarse)').matches });
  };
  P.suggest = (d = P.device()) => {
    if (/swiftshader|llvmpipe|softpipe|basic render|mali-[4t]|mali-g3|mali-g5[0-2]|adreno \(tm\) ([1-5]\d|6[01])\d|powervr/i.test(d.gpu) || (d.mem && d.mem <= 2) || (d.cores && d.cores <= 2)) return 'low';
    return d.touch || (d.mem && d.mem <= 4) || (d.cores && d.cores <= 4) || /intel.*(hd|uhd) graphics|intel.*gma/i.test(d.gpu) ? 'medium' : 'high';
  };
  // drop: নিজে থেকে মোডে চালাতে গিয়ে আটকালে কত ধাপ নামানো হয়েছে (নাম দেখে সব দুর্বল যন্ত্র চেনা যায় না, যেমন ২ core এর যন্ত্র নিজেকে ৪ বলে)
  const STEP = ['high', 'medium', 'low']; P.level = () => (S.mode === 'auto' ? STEP[Math.min(2, STEP.indexOf(P.suggest()) + S.drop)] : S.mode);
  P.down = () => { if (S.mode !== 'auto' || !S.adapt || P.level() === 'low') return false; P.set({ drop: S.drop + 1 }); return true; };
  const now = () => (P.q = P.level() === 'custom' ? { ...S.custom } : { ...L[P.level()] }); now();
  P.get = () => ({ ...S, custom: { ...S.custom } });
  P.set = (o) => { S = { ...S, ...(o.mode && { drop: 0 }), ...o }; if (o.custom) S.custom = clean({ ...S.custom, ...o.custom }); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { } P.scale = 1; now(); if (P.changed) P.changed(P.q); };
  // এই যন্ত্রে 4K বা 60fps ভিডিও বানানোর পরামর্শ দেওয়া যায় কি
  P.weak = () => P.suggest() === 'low';

  /* ---------- একটা দৃশ্যে মান বসানো ---------- */
  const done = new WeakMap(), slim = new WeakMap();
  P.tune = (s, q) => {
    const sh = s.sun.shadow; s.sun.castShadow = q.shadow > 0; if (q.shadow && sh.mapSize.x !== q.shadow) { sh.mapSize.set(q.shadow, q.shadow); if (sh.map) { sh.map.dispose(); sh.map = null; } }
    if (s.env && !done.has(s.env)) { done.set(s.env, 1); s.env.traverse((m) => { if (!m.isMesh) return; if (!q.still) m.castShadow = false; if (m.isInstancedMesh && q.leaf < 1 && m.count > 400) thin(m, q.leaf); }); }
    // বোতাম, চোখের মতো ছোট অংশের ছায়া চোখে পড়ে না, কিন্তু আঁকতে সময় লাগে
    if (!q.still) for (const it of s.items.values()) if (!done.has(it.wrap)) { done.set(it.wrap, 1); it.body.traverse((m) => { if (!m.isMesh || !m.castShadow || m.isSkinnedMesh) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius < 0.09) m.castShadow = false; }); }
    if (q.lod < 1) for (const it of s.items.values()) if (done.get(it.body) !== q.lod) { done.set(it.body, q.lod); light(it.body, q.lod); }
  };
  // ঘাস-পাতা কমানো: এলোমেলো করে সাজিয়ে প্রথম কয়টা আঁকা, তাই কোনো গাছ একেবারে খালি হয় না; যেগুলো থাকে সেগুলো একটু বড়
  function thin(m, k) {
    const n = m.count, a = m.instanceMatrix.array, c = m.instanceColor && m.instanceColor.array, r = B3.rng(9), keep = Math.ceil(n * k), g = Math.min(1.5, Math.pow(1 / k, 0.42)), t = new Float32Array(16);
    for (let i = 0; i < keep; i++) { const j = i + Math.floor(r() * (n - i)); t.set(a.subarray(i * 16, i * 16 + 16)); a.copyWithin(i * 16, j * 16, j * 16 + 16); a.set(t, j * 16); if (c) for (let q = 0; q < 3; q++) { const v = c[i * 3 + q]; c[i * 3 + q] = c[j * 3 + q]; c[j * 3 + q] = v; } for (let q = 0; q < 12; q++) if (q % 4 < 3) a[i * 16 + q] *= g; }
    m.count = keep; m.instanceMatrix.needsUpdate = true; if (c) m.instanceColor.needsUpdate = true;
  }
  // ভারী মডেলের হালকা রূপ: একই বিন্দু, কম ত্রিভুজ। আসল মডেলে হাত পড়ে না, তাই ভিডিওতে পুরোটাই যায়
  let chain = Promise.resolve();
  function light(root, k) {
    root.traverse((m) => {
      const g = m.isMesh && !m.isInstancedMesh && m.geometry, n = g && g.index ? g.index.count / 3 : 0; if (n < 12000 || g.groups.length > 1 || g.userData.b3lod) return;
      let e = slim.get(g); if (!e) slim.set(g, (e = {})); if (e[k]) { m.geometry = e[k]; return; }
      chain = chain.then(async () => {
        if (!e[k]) { const X = await B3.GLBE.simplifier(), p = g.attributes.position, v = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v[i * 3] = p.getX(i); v[i * 3 + 1] = p.getY(i); v[i * 3 + 2] = p.getZ(i); } const want = Math.max(4000, Math.floor(n * k)) * 3, [ix] = X.simplify(Uint32Array.from(g.index.array), v, 3, want, 0.03, []); const q = new T3.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.morphAttributes = g.morphAttributes; q.morphTargetsRelative = g.morphTargetsRelative; q.setIndex(new T3.BufferAttribute(ix, 1)); q.boundingBox = g.boundingBox; q.boundingSphere = g.boundingSphere; q.userData.b3lod = true; e[k] = ix.length ? q : g; await new Promise((ok) => setTimeout(ok, 8)); }
        if (m.geometry === g) { m.geometry = e[k]; B3.requestRender && B3.requestRender(); }
      }).catch((x) => console.warn('lod', x));
    });
  }
  P.idle = () => chain;

  /* ---------- চলার সময় ধীর হলে ছবির মাপ কমানো ---------- */
  // প্রতি আঁকায় কত ms লাগল; ফেরত true = মাপ বদলেছে, পর্দা আবার বসাতে হবে
  let bag = [], smooth = 0; P.slow = false;
  P.meter = (ms) => {
    if (!S.adapt || ms > 400) { bag = []; return false; } bag.push(ms); if (bag.length < 16) return false; const A = bag.slice().sort((a, b) => a - b)[8]; bag = []; const want = 1000 / P.q.fps;
    P.fps = 1000 / A; if (A > want * 1.4) { smooth = 0; if (P.scale > 0.46) { P.scale = Math.max(0.45, P.scale * 0.82); return true; } P.slow = true; } else if (A < want * 1.12) { P.slow = false; if (P.scale < 1 && ++smooth > 24) { smooth = 0; P.scale = Math.min(1, P.scale / 0.9); return true; } } return false;
  };
  P.fresh = () => { bag = []; };

  /* ---------- দৃশ্য কতটা ভারী ---------- */
  P.weigh = (eng, d) => {
    const s = eng.stage(d), tri = (m) => { const g = m.geometry; return Math.round((g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3 * (m.isInstancedMesh ? m.count : 1)); }, tex = new Map();
    const of = (root) => { let n = 0; root.traverse((m) => { if (!m.isMesh) return; n += tri(m); for (const x of [m.material].flat()) for (const k in x) { const t = x[k]; if (t && t.isTexture && t.image && t.image.width) { const f = Math.min(1, P.q.tex / Math.max(t.image.width, t.image.height)); tex.set(t, t.image.width * t.image.height * f * f * 4 * 1.33); } } }); return n; };
    const env = s.env ? of(s.env) : 0, things = d.objs.map((o) => ({ id: o.id, name: o.name, src: o.p.src, tris: s.items.get(o.id) ? of(s.items.get(o.id).body) : 0 })).sort((a, b) => b.tris - a.tris), total = env + things.reduce((a, x) => a + x.tris, 0), mem = performance.memory;
    return { env, things, total, gpu: [...tex.values()].reduce((a, b) => a + b, 0) + (P.q.shadow ** 2) * 4, textures: tex.size, heap: mem ? mem.usedJSHeapSize : 0, heapMax: mem ? mem.jsHeapSizeLimit : 0, media: B3.mediaCount ? B3.mediaCount() : 0, level: total > 900000 || d.objs.length > 40 ? 2 : total > 350000 || d.objs.length > 22 ? 1 : 0 };
  };
  // সত্যিকারের মাপ: n টা ছবি এঁকে গড় ms
  P.bench = (eng, d, n = 24) => { const gl = eng.r.getContext(), px = new Uint8Array(4), run = (m) => { const t0 = performance.now(); for (let i = 0; i < m; i++) eng.draw(d, Math.min(d.dur, i / 24)); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / m; }; run(4); return Math.min(run(n), run(n)); }; // একসাথে n টা এঁকে তবে অপেক্ষা, নইলে অপেক্ষার সময়টাই মাপা হয়
})(window.B3);
