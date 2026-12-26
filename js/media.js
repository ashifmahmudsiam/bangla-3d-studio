/* media.js: ব্যবহারকারীর আনা ছবি (PNG, SVG, JPG, WebP), নড়াচড়া করা GIF, 3D মডেল (GLB/glTF)
   আর জিনিস নড়ানোর রেডিমেড অ্যানিমেশন (MOVES)। সবকিছু শুধু সময় t থেকে হিসাব হয়। */
(function (B3) {
  'use strict';
  const T3 = THREE, PI = Math.PI, TAU = PI * 2;

  /* ---------- ফাইল পড়া ---------- */
  const extOf = (n) => (/\.([a-z0-9]+)$/i.exec(n || '') || [, ''])[1].toLowerCase();
  B3.MEDIA_ACCEPT = 'image/*,.png,.svg,.gif,.webp,.jpg,.jpeg,.glb,.gltf,.vrm';
  B3.mediaKind = (f) => (['glb', 'gltf', 'vrm'].includes(extOf(f.name)) ? 'model' : f.type.startsWith('image/') || ['png', 'svg', 'gif', 'webp', 'jpg', 'jpeg', 'avif', 'apng', 'bmp'].includes(extOf(f.name)) ? 'image' : null);
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('bad image')); i.src = src; });
  const shrink = (w, h, max) => { const k = Math.min(1, max / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };

  // অনেক SVG তে মাপ লেখা থাকে না; মাপ বসিয়ে বড় করে আঁকলে ঝাপসা হয় না
  async function svgImage(blob) {
    const doc = new DOMParser().parseFromString(await blob.text(), 'image/svg+xml'), s = doc.documentElement;
    if (s.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) throw new Error('bad svg');
    const px = (v) => (v && !/%/.test(v) ? parseFloat(v) : 0), vb = (s.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), hasVB = vb.length === 4 && vb[2] > 0 && vb[3] > 0;
    const w = px(s.getAttribute('width')) || (hasVB ? vb[2] : 512), h = px(s.getAttribute('height')) || (hasVB ? vb[3] : 512), k = 1536 / Math.max(w, h);
    if (!hasVB) s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    s.setAttribute('width', Math.max(1, Math.round(w * k))); s.setAttribute('height', Math.max(1, Math.round(h * k)));
    return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(doc)));
  }

  // GIF (আর নড়াচড়া করা WebP/PNG) এর সব ফ্রেম আলাদা করা; মেমোরি বাঁচাতে দরকারে ছোট করা হয়
  async function animFrames(blob, type) {
    if (!window.ImageDecoder || !(await ImageDecoder.isTypeSupported(type))) return null;
    const dec = new ImageDecoder({ data: await blob.arrayBuffer(), type });
    try {
      await dec.tracks.ready; await dec.completed; const n = dec.tracks.selectedTrack.frameCount; if (n < 2) return null;
      const step = Math.ceil(n / 600), list = []; let end = 0, size = null, ratio = 1;
      for (let i = 0; i < n; i++) {
        const { image } = await dec.decode({ frameIndex: i }), d = (image.duration || 0) / 1e6;
        if (!size) { const w = image.displayWidth, h = image.displayHeight, m = Math.ceil(n / step); ratio = h / w; size = shrink(w, h, Math.min(1024, Math.max(w, h) * Math.sqrt(40e6 / (m * w * h)))); }
        end += d > 0.015 ? d : 0.1; // ব্রাউজারের মতোই: সময় না থাকলে ০.১ সেকেন্ড
        if (i % step === 0) list.push({ bmp: await createImageBitmap(image, { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'medium' }), end }); else list[list.length - 1].end = end;
        image.close();
      }
      return { frames: list, dur: end, w: size[0], h: size[1], ratio };
    } finally { dec.close(); }
  }
  async function readImage(a) {
    const e = extOf(a.name), type = a.blob.type || { svg: 'image/svg+xml', gif: 'image/gif', webp: 'image/webp', png: 'image/png', apng: 'image/png', avif: 'image/avif' }[e] || '', svg = type === 'image/svg+xml' || e === 'svg';
    if (!svg && /gif|webp|png|avif/.test(type)) { try { const f = await animFrames(a.blob, type === 'image/apng' ? 'image/png' : type); if (f) return f; } catch (x) { console.warn('animation not readable, using a still image', x); } }
    const im = svg ? await svgImage(a.blob) : await loadImg(a.url), [w, h] = shrink(im.naturalWidth, im.naturalHeight, 2048);
    return { tex: B3.K.canvas(w, h, (x) => x.drawImage(im, 0, 0, w, h)), ratio: h / w };
  }
  // কিছু মডেলে কয়েকটা বিন্দুর হাড়ের ওজন নষ্ট (NaN) থাকে, তখন পুরো মডেল উধাও হয়ে যায়; সেগুলো প্রথম হাড়ে বাঁধা হয়
  B3.fixSkin = (o) => o.traverse((m) => { const w = m.isSkinnedMesh && m.geometry.attributes.skinWeight; if (!w || w.b3ok) return; w.b3ok = true; for (let i = 0; i < w.count; i++) { const v = [w.getX(i), w.getY(i), w.getZ(i), w.getW(i)].map((x) => (x > 0 ? x : 0)), s = v[0] + v[1] + v[2] + v[3]; if (!(s > 1e-6) || !isFinite(s)) w.setXYZW(i, 1, 0, 0, 0); else if (Math.abs(s - 1) > 0.02) w.setXYZW(i, ...v.map((x) => x / s)); } w.needsUpdate = true; });
  async function readModel(a) {
    // মডেল ফাইল যেন ইন্টারনেট থেকে কিছু নামাতে না পারে: শুধু ফাইলের ভেতরের তথ্য
    const man = new T3.LoadingManager(); man.setURLModifier((u) => (/^(data|blob):/.test(u) ? u : 'data:,'));
    const L = new T3.GLTFLoader(man); L.setMeshoptDecoder(T3.MeshoptDecoder);
    const g = await L.parseAsync(await a.blob.arrayBuffer(), ''), scene = g.scene || g.scenes[0], drop = []; let meshes = 0; B3.fixSkin(scene);
    scene.traverse((o) => { o.userData = {}; if (o.isLight || o.isCamera) drop.push(o); if (o.isMesh) { meshes++; o.userData.keep = true; o.castShadow = o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
    if (!meshes) throw new Error('empty model'); drop.forEach((o) => o.removeFromParent());
    const vrm = B3.readVRM ? await B3.readVRM(g).catch((e) => { console.warn('vrm', e); return null; }) : null; scene.updateMatrixWorld(true); const box = new T3.Box3().setFromObject(scene, true), size = box.getSize(new T3.Vector3()), c = box.getCenter(new T3.Vector3());
    const out = { scene, clips: g.animations || [], max: Math.max(size.x, size.y, size.z) || 1, off: [-c.x, -box.min.y, -c.z], ...(vrm && { vrm }) };
    if (g.asset && g.asset.extras && g.asset.extras.b3doll) { let im = null; scene.traverse((o) => { if (o.isMesh && o.material.map) im = o.material.map.image; }); if (im) { out.doll = true; out.ratio = im.height / im.width; out.tex = B3.K.canvas(im.width, im.height, (x) => x.drawImage(im, 0, 0)); } } // ছবি থেকে বানানো GLB (glb.js)
    return out;
  }

  const cache = new Map();
  B3.loadMedia = (id) => {
    let e = cache.get(id); if (e) return e.promise; const a = B3.asset(id); if (!a) return Promise.resolve(null);
    e = { ready: null }; cache.set(id, e);
    e.promise = (a.kind === 'model' ? readModel(a) : readImage(a)).then((r) => { e.ready = r; B3.requestSync && B3.requestSync(); return r; }, (x) => { e.error = x; console.warn('cannot read', a.name, x); return null; });
    return e.promise;
  };
  B3.media = (id) => { if (!id) return null; const e = cache.get(id); if (e) return e.ready; B3.loadMedia(id); return null; };
  B3.mediaError = (id) => { const e = cache.get(id); return e && e.error; };
  B3.forgetMedia = (id) => cache.delete(id);
  B3.mediaCount = () => [...cache.values()].filter((e) => e.ready).length;
  // মেমোরি খালি: এই ভিডিওতে নেই এমন খোলা মডেল-ছবি ভুলে যাওয়া। জমা ফাইল থাকে, লাগলে B3.media আবার খোলে
  B3.trimMedia = (p) => { const s = JSON.stringify(p); let n = 0; for (const [id, e] of cache) { const a = B3.asset(id); if (!e.ready || s.includes(id) || (a && a.temp)) continue; const r = e.ready; cache.delete(id); n++; for (const f of r.frames || []) if (f.bmp && f.bmp.close) f.bmp.close(); if (r.tex) r.tex.dispose(); if (r.scene) r.scene.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); for (const x of [m.material].flat()) for (const k in x) if (x[k] && x[k].isTexture) x[k].dispose(); }); } return n; };
  // ভিডিও বানানোর আগে সব ফাইল তৈরি থাকতে হবে
  B3.loadAllMedia = (p) => Promise.all([...new Set(p.scenes.flatMap((s) => s.objs.map((o) => o.p && o.p.src)))].filter(Boolean).map(B3.loadMedia).concat(B3.Human ? p.scenes.flatMap((s) => s.objs.filter((o) => o.kind === 'char' && B3.Human.on({ ...B3.CHAR_DEF, ...o.p })).map((o) => B3.Human.load({ ...B3.CHAR_DEF, ...o.p }))) : []));

  /* ---------- দৃশ্যে বসানো ---------- */
  const holder = (...kids) => { const g = new T3.Group(); g.name = '__media'; g.add(...kids); return g; };
  B3.buildPicture = (p) => {
    const m = B3.media(p.src), h = p.w * (m ? m.ratio : 1), gif = m && m.frames; let map = m && m.tex, last = -1, cv;
    if (gif) { cv = document.createElement('canvas'); cv.width = m.w; cv.height = m.h; map = new T3.CanvasTexture(cv); map.colorSpace = T3.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T3.LinearFilter; }
    const mat = new T3.MeshStandardMaterial({ color: m ? '#ffffff' : '#c7d2cd', map: map || null, roughness: 0.8, side: T3.DoubleSide, transparent: true, alphaTest: 0.02 });
    if (map && p.glow > 0) { mat.emissive.set('#ffffff'); mat.emissiveMap = map; mat.emissiveIntensity = p.glow; }
    const q = new T3.Mesh(new T3.PlaneGeometry(p.w, h), mat); q.userData.keep = q.userData.ownMat = true; q.castShadow = true; q.position.y = h / 2; if (p.flip) q.scale.x = -1;
    const g = holder(q); g.userData.fade = (v) => { mat.opacity = v; q.castShadow = v > 0.5; };
    g.userData.tick = (t, par) => {
      if (!gif) return; const x = Math.max(0, t * (par.speed ?? 1)) % m.dur; let i = m.frames.findIndex((f) => x < f.end); if (i < 0) i = m.frames.length - 1; if (i === last) return;
      last = i; const c = cv.getContext('2d'); c.clearRect(0, 0, m.w, m.h); c.drawImage(m.frames[i].bmp, 0, 0); map.needsUpdate = true;
    };
    return g;
  };
  B3.buildModel = (p) => {
    const m = B3.media(p.src);
    if (!m) { const q = new T3.Mesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshStandardMaterial({ color: '#8fb3a6', roughness: 0.8 })); q.userData.keep = q.userData.ownMat = true; q.castShadow = true; q.scale.setScalar(p.size * 0.6); q.position.y = p.size * 0.3; return holder(q); }
    const R = m.clips.length ? null : B3.findRig && B3.findRig(m.scene);
    if (R && R.thighL && R.thighR && R.armL && R.armR && !p.stiff) { const c = B3.relaxed({ src: p.src, up: 'model' }), z = new T3.Box3().setFromObject(m.scene, true), inner = new T3.Group(); c.traverse((x) => { if (x.isMesh) x.userData.keep = true; }); inner.add(c); inner.scale.setScalar(((z.max.y - z.min.y) / m.max) * p.size / 1.65); return holder(inner); } // হাত ছড়ানো (T) মানুষ জিনিস হিসেবে বসালেও স্বাভাবিক দাঁড়ায়
    const o = T3.cloneSkinned(m.scene), k = p.size / m.max, inner = new T3.Group(); inner.add(o); inner.position.set(...m.off.map((v) => v * k)); inner.scale.setScalar(k); const g = holder(inner);
    if (!m.clips.length) return g;
    // auto: থেমে থাকলে দাঁড়ানোর অ্যানিমেশন, সরলে হাঁটার; মাঝে টাইমলাইনের "clip:<নম্বর>" বসলে সেটা (play)
    const mx = new T3.AnimationMixer(o), A = new Map(), act = (i) => { if (!A.has(i)) { const a = mx.clipAction(m.clips[i]); a.play(); A.set(i, a); } return A.get(i); }, C = B3.clipRoles(m.clips), fixed = p.clip === 'none' ? -1 : p.clip != null && p.clip !== 'auto' && m.clips[+p.clip] ? +p.clip : null;
    g.userData.tick = (t, par, mv = 0, play) => {
      const W = new Map(), put = (i, w, x, once) => { if (i < 0 || w <= 0.001 || !m.clips[i]) return; const L = m.clips[i].duration || 1e-3; W.set(i, [(W.get(i) || [0])[0] + w, Math.min(once ? x : x % L, L - 1e-4)]); }, x = Math.max(0, t * (par.speed ?? 1));
      const k = play ? B3.smooth(Math.min(1, Math.min(play.s, play.hold ? 9 : play.dur - play.s) / Math.min(0.25, play.dur / 3))) : 0, rest = 1 - k; if (play) put(play.i, k, play.s * (play.speed || 1), play.hold);
      if (fixed != null) put(fixed, rest, x, par.once); else { put(C.walk, rest * mv, x); put(C.idle, rest * (1 - mv), x); }
      for (const [i] of W) act(i); let sum = 0; for (const [, [w]] of W) sum += w; for (const [i, a] of A) { const w = W.get(i); a.enabled = true; a.setEffectiveWeight(w ? w[0] / sum : 0); if (w) a.time = w[1]; } mx.update(0);
    };
    return g;
  };
  B3.relaxed = (p, act) => { const g = B3.buildCharacter({ ...B3.CHAR_DEF, ...p }), a = act && B3.ACTIONS[act], t = a ? a.dur * 0.42 : 1; g.userData.apply({ ...B3.POSE0, ...(a ? a.f(t) : {}) }, { ...B3.FACE0 }, 0, t); return g; };
  // কোনটা দাঁড়ানো, কোনটা হাঁটার অ্যানিমেশন, নাম দেখে; -1 = নেই
  B3.clipRoles = (L) => { const f = (...R) => { for (const r of R) { const i = L.findIndex((c) => r.test(c.name)); if (i >= 0) return i; } return -1; }; const drive = f(/forward/i), idle = drive >= 0 ? -1 : f(/idle(_neutral)?(\.\d+)?$/i, /idle(?!.*(hit|gun|sword|shoot|point))/i, /stand|breath/i, /swim.*normal/i, /swim|flying|fly|hover/i, /./); const walk = f(/walk(ing)?(\.\d+)?$/i, /walk/i, /swim.*fast/i, /forward/i, /run|gallop/i); return { idle, walk: walk < 0 ? idle : walk }; };
  const CLIPN = [[/idle.*hit.*left/i, 'বাঁয়ে আঘাত পাওয়া'], [/idle.*hit.*right/i, 'ডানে আঘাত পাওয়া'], [/headlow/i, 'মাথা নিচু করে থাকা'], [/gallop_jump/i, 'দৌড়ে লাফ'], [/gallop/i, 'জোরে দৌড়'], [/headbutt/i, 'ঢুঁ মারা'], [/attack_kick|kick/i, 'লাথি মারা'], [/jump.*idle|jump_land/i, 'লাফিয়ে নামা'], [/jump/i, 'লাফ'], [/death/i, 'লুটিয়ে পড়া'], [/eat/i, 'খাওয়া'], [/bite/i, 'কামড়'], [/swim.*fast/i, 'জোরে সাঁতার'], [/swim.*impulse/i, 'ঝটকা সাঁতার'], [/swim/i, 'সাঁতার'], [/out_of_water/i, 'ডাঙায় ছটফট'], [/fly/i, 'ওড়া'], [/hit|recieve|react/i, 'আঘাত পাওয়া'], [/walk/i, 'হাঁটা'], [/run/i, 'দৌড়'], [/dance/i, 'নাচ'], [/hello|wave/i, 'হাত নাড়া'], [/yes/i, 'হ্যাঁ বলা'], [/(^|[|_])no$/i, 'না বলা'], [/pickup/i, 'তোলা'], [/punch/i, 'ঘুষি'], [/shoot/i, 'গুলি করা'], [/slash|sword/i, 'তলোয়ার চালানো'], [/roll/i, 'গড়ানি'], [/duck/i, 'নিচু হওয়া'], [/backward/i, 'পেছনে যাওয়া'], [/forward/i, 'সামনে যাওয়া'], [/turn.*left/i, 'বাঁয়ে ঘোরা'], [/turn.*right/i, 'ডানে ঘোরা'], [/bounce/i, 'লাফানো'], [/attack/i, 'আক্রমণ'], [/idle|stand/i, 'দাঁড়িয়ে থাকা']];
  // মডেলের নিজের অ্যানিমেশন, একই নাম একবার: [{ i, n:[বাংলা, English], dur }]
  B3.clipList = (id) => { const m = B3.media(id), seen = new Set(), cnt = {}; return (m ? m.clips : []).map((c, i) => ({ c, i })).filter(({ c }) => { const k = c.name.split('|').pop(); if (!c.duration || seen.has(k)) return false; seen.add(k); return true; }).map(({ c, i }) => { const en = c.name.split('|').pop().replace(/_/g, ' ') || String(i + 1), q = CLIPN.find(([r]) => r.test(c.name)), b = q ? q[1] : en; cnt[b] = (cnt[b] || 0) + 1; return { i, n: [cnt[b] > 1 ? b + ' ' + B3.num(cnt[b]) : b, en], dur: c.duration, once: /death|attack|jump|hit|punch|kick|shoot|slash|pickup|bite|roll/i.test(c.name), hold: /death/i.test(c.name) }; }); };
  // এই মুহূর্তে টাইমলাইনে মডেলের কোন অ্যানিমেশন
  B3.clipAt = (o, t) => { if (o.type !== 'model' || !o.moves) return null; const c = o.moves.find((x) => /^clip:\d+$/.test(x.action) && t >= x.start && t < x.start + x.dur); return c ? { i: +c.action.slice(5), s: t - c.start + (c.off || 0), dur: (c.off || 0) + c.dur + (c.tail || 0), speed: c.speed, hold: c.hold } : null; };
  B3.modelClips = (p) => [{ v: 'auto', n: ['নিজে থেকে (থামলে দাঁড়ায়, সরলে হাঁটে)', 'Automatic (idle, walks when moving)'] }, ...B3.clipList(p.src).map((c) => ({ v: String(c.i), n: c.n })), { v: 'none', n: ['স্থির', 'Still'] }];

  /* ---------- রেডিমেড নড়াচড়া ----------
     k: ০-১ (ক্লিপের কতটা গেছে), u: গতি মেলানো সেকেন্ড, a: পরিমাণ। ফেরত: সরণ x,y,z; ঘূর্ণন rx,ry,rz; মাপ sx,sy; স্বচ্ছতা o।
     pv: কোন বিন্দু স্থির থাকবে। kind: loop (চলতে থাকে), in (আসে), out (চলে যায়)। */
  const S = Math.sin, back = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, out = (k) => 1 - (1 - k) ** 3, inn = (k) => k ** 3;
  const mv = (n, i, kind, dur, pv, f) => ({ n, i, kind, dur, pv, f });
  B3.MOVES = {
    swing: mv(['দোলা (উপর থেকে)', 'Swing'], '🔔', 'loop', 3, 'top', (k, u, a) => ({ rz: S(u * 3.2) * 0.4 * a })),
    sway: mv(['দোলা (নিচ থেকে)', 'Sway'], '🌾', 'loop', 3, 'bottom', (k, u, a) => ({ rz: S(u * 2.4) * 0.16 * a })),
    walk: mv(['হাঁটার মতো', 'Walk bob'], '🚶', 'loop', 3, 'bottom', (k, u, a) => ({ y: Math.abs(S(u * 6)) * 0.09 * a, rz: S(u * 6) * 0.09 * a })),
    jump: mv(['লাফানো', 'Jump'], '🏀', 'loop', 2, 'bottom', (k, u, a) => { const q = Math.abs(S(u * 4)), g = Math.max(0, 1 - q * 4) * 0.16 * Math.min(a, 2); return { y: q * 0.6 * a, sx: 1 + g, sy: 1 - g }; }),
    float: mv(['ভাসা', 'Float'], '🎈', 'loop', 4, 'center', (k, u, a) => ({ y: S(u * 1.8) * 0.18 * a, x: S(u * 1.1) * 0.12 * a, rz: S(u * 1.4) * 0.05 * a })),
    dance: mv(['নাচ', 'Dance'], '💃', 'loop', 3, 'bottom', (k, u, a) => { const q = S(u * 9) * 0.09 * Math.min(a, 3); return { sx: 1 - q, sy: 1 + q, rz: S(u * 4.5) * 0.16 * a, x: S(u * 4.5) * 0.12 * a }; }),
    pulse: mv(['বড়-ছোট হওয়া', 'Pulse'], '💓', 'loop', 2, 'center', (k, u, a) => { const q = 1 + S(u * 5) * 0.1 * Math.min(a, 3); return { sx: q, sy: q }; }),
    shake: mv(['কাঁপা', 'Shake'], '📳', 'loop', 1, 'center', (k, u, a) => ({ x: S(u * 47) * 0.05 * a, rz: S(u * 39) * 0.04 * a })),
    flap: mv(['ডানা ঝাপটানো', 'Flap'], '🦋', 'loop', 3, 'left', (k, u, a) => ({ ry: S(u * 9) * 0.9 * Math.min(a, 1.6) })),
    spin: mv(['ঘোরা', 'Spin'], '🌀', 'turn', 2, 'center', (k, n) => ({ ry: k * TAU * n })),
    wheel: mv(['চাকার মতো ঘোরা', 'Roll'], '🎡', 'turn', 2, 'center', (k, n) => ({ rz: -k * TAU * n })),
    popIn: mv(['ফুটে ওঠা', 'Pop in'], '💥', 'in', 0.6, 'bottom', (k) => ({ sx: Math.max(0.001, back(k)), sy: Math.max(0.001, back(k)) })),
    dropIn: mv(['উপর থেকে পড়া', 'Drop in'], '⬇️', 'in', 1, 'bottom', (k, u, a) => ({ y: (1 - B3.ease.bounce(k)) * 5 * a })),
    riseIn: mv(['নিচ থেকে ওঠা', 'Rise up'], '⬆️', 'in', 0.8, 'bottom', (k) => ({ sy: Math.max(0.001, out(k)) })),
    leftIn: mv(['বাঁ দিক থেকে আসা', 'In from left'], '➡️', 'in', 1, 'bottom', (k, u, a) => ({ x: -(1 - out(k)) * 9 * a })),
    rightIn: mv(['ডান দিক থেকে আসা', 'In from right'], '⬅️', 'in', 1, 'bottom', (k, u, a) => ({ x: (1 - out(k)) * 9 * a })),
    fadeIn: mv(['ধীরে দেখা দেওয়া', 'Fade in'], '✨', 'in', 0.8, 'center', (k) => ({ o: k })),
    popOut: mv(['ছোট হয়ে মিলানো', 'Shrink away'], '💨', 'out', 0.5, 'center', (k) => ({ sx: Math.max(0.001, 1 - inn(k)), sy: Math.max(0.001, 1 - inn(k)) })),
    flyOut: mv(['উপরে উড়ে যাওয়া', 'Fly away'], '🚀', 'out', 1, 'center', (k, u, a) => ({ y: inn(k) * 7 * a })),
    leftOut: mv(['বাঁ দিকে চলে যাওয়া', 'Out to left'], '⏪', 'out', 1, 'bottom', (k, u, a) => ({ x: -inn(k) * 9 * a })),
    rightOut: mv(['ডান দিকে চলে যাওয়া', 'Out to right'], '⏩', 'out', 1, 'bottom', (k, u, a) => ({ x: inn(k) * 9 * a })),
    fadeOut: mv(['ধীরে মিলানো', 'Fade out'], '🌫️', 'out', 0.8, 'center', (k) => ({ o: 1 - k }))
  };
  B3.PIVOTS = { top: ['উপর', 'Top'], center: ['মাঝখান', 'Centre'], bottom: ['নিচ', 'Bottom'], left: ['বাঁ পাশ', 'Left edge'], right: ['ডান পাশ', 'Right edge'] };
  // এই মুহূর্তের নড়াচড়া; null = স্বাভাবিক, { hide } = এখনো আসেনি বা চলে গেছে
  B3.moveAt = (list, t) => {
    if (!list || !list.length) return null; const L = list.filter((c) => B3.MOVES[c.action]).sort((a, b) => a.start - b.start), c = L.find((x) => t >= x.start && t < x.start + x.dur);
    if (c) {
      const m = B3.MOVES[c.action], s = t - c.start + (c.off || 0), len = (c.off || 0) + c.dur + (c.tail || 0), a = c.amt ?? 1, sp = c.speed || 1, k = B3.clamp(s / len, 0, 1), base = { x: 0, y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, o: 1, pv: c.pv || m.pv };
      if (m.kind === 'turn') return { ...base, ...m.f(k, Math.max(1, Math.round(len * sp * 0.5))) };
      const r = { ...base, ...m.f(k, s * sp, a) }; if (m.kind === 'loop') { const e = B3.smooth(Math.min(s, len - s) / 0.25); for (const q of ['x', 'y', 'rx', 'ry', 'rz']) r[q] *= e; r.sx = 1 + (r.sx - 1) * e; r.sy = 1 + (r.sy - 1) * e; } return r;
    }
    const io = L.filter((x) => ['in', 'out'].includes(B3.MOVES[x.action].kind)), past = io.filter((x) => x.start + x.dur <= t).pop();
    return (past ? B3.MOVES[past.action].kind === 'out' : io.length && B3.MOVES[io[0].action].kind === 'in' && t < io[0].start) ? { hide: true } : null;
  };
  const pvt = new T3.Vector3(), v = new T3.Vector3();
  B3.applyMove = (it, m) => { // it.wrap = root আর body এর মাঝের স্তর, তাই জোড়া জিনিসও একসাথে নড়ে
    const w = it.wrap, fade = it.body.userData.fade; w.visible = !(m && m.hide); if (fade) fade(m && !m.hide ? m.o : 1); else if (m && m.o < 0.5) w.visible = false;
    if (!m || m.hide) { w.position.set(0, 0, 0); w.rotation.set(0, 0, 0); w.scale.set(1, 1, 1); return; }
    if (!it.box) { it.body.removeFromParent(); it.box = new T3.Box3().setFromObject(it.body); w.add(it.body); }
    const b = it.box; b.getCenter(pvt); if (m.pv === 'top') pvt.y = b.max.y; else if (m.pv === 'bottom') pvt.y = b.min.y; else if (m.pv === 'left') pvt.x = b.min.x; else if (m.pv === 'right') pvt.x = b.max.x;
    w.rotation.set(m.rx, m.ry, m.rz); w.scale.set(m.sx, m.sy, m.sx); v.copy(pvt).multiply(w.scale).applyEuler(w.rotation); w.position.set(pvt.x + m.x - v.x, pvt.y + m.y - v.y, pvt.z - v.z);
  };
})(window.B3);
