/* kit.js: ছোট ছোট সাহায্যকারী ফাংশন আর 3D আকৃতি বানানোর টুল */
window.B3 = window.B3 || {};
(function (B3) {
  'use strict';
  const T3 = THREE;

  /* ---------- ভাষা ---------- */
  B3.lang = localStorage.getItem('b3lang') || 'bn';
  // নাম সব জায়গায় ['বাংলা','English'] আকারে থাকে
  B3.T = (x) => (Array.isArray(x) ? x[B3.lang === 'bn' ? 0 : 1] : x);
  B3.num = (n) => (B3.lang === 'bn' ? String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]) : String(n));

  /* ---------- গণিত ---------- */
  B3.uid = () => Math.random().toString(36).slice(2, 9);
  B3.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  B3.lerp = (a, b, k) => a + (b - a) * k;
  B3.smooth = (k) => { k = B3.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  B3.rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  B3.clone = (o) => JSON.parse(JSON.stringify(o));
  B3.ease = {
    linear: (k) => k,
    smooth: B3.smooth,
    in: (k) => k * k * k,
    out: (k) => 1 - Math.pow(1 - k, 3),
    bounce: (k) => {
      const n = 7.5625, d = 2.75;
      if (k < 1 / d) return n * k * k;
      if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
      if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
      return n * (k -= 2.625 / d) * k + 0.984375;
    },
    hold: (k) => (k >= 1 ? 1 : 0)
  };

  /* ---------- রং ও ম্যাটেরিয়াল ---------- */
  const mats = new Map();
  const mat = (color, o = {}) => {
    const key = color + JSON.stringify(o);
    if (!mats.has(key)) {
      const m = new T3.MeshStandardMaterial({
        color, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0,
        side: o.ds ? T3.DoubleSide : T3.FrontSide,
        emissive: o.glow ? color : 0x000000, emissiveIntensity: o.glow || 0,
        transparent: o.alpha != null, opacity: o.alpha ?? 1
      });
      // শুধু রং আলাদা হলে bake করার সময় একসাথে জোড়া যায়
      m.userData.plain = !o.glow && o.alpha == null && !o.metal && o.rough == null && !o.wind; if (o.wind) K.wind(m, o.wind);
      mats.set(key, m);
    }
    return mats.get(key);
  };
  const vcMat = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const vcMatDS = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T3.DoubleSide });

  /* ---------- জ্যামিতি ---------- */
  const geos = new Map();
  const geo = (key, make) => { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); };
  const mk = (g, m) => {
    const x = new T3.Mesh(g, typeof m === 'object' ? m : mat(m));
    x.castShadow = true; x.receiveShadow = true;
    return x;
  };
  T3.Object3D.prototype.at = function (x, y, z) { this.position.set(x, y, z); return this; };
  T3.Object3D.prototype.rot = function (x, y, z) { this.rotation.set(x, y, z); return this; };
  T3.Object3D.prototype.sc = function (x, y, z) { this.scale.set(x, y ?? x, z ?? x); return this; };

  // তালিকা (array) সহ add করার সুবিধা
  const add0 = T3.Object3D.prototype.add;
  T3.Group.prototype.add = function (...a) { a = a.flat(9).filter(Boolean); return a.length ? add0.apply(this, a) : this; };

  const K = {
    mat, mk, geo,
    box: (w, h, d, c) => mk(geo(`b${w},${h},${d}`, () => new T3.BoxGeometry(w, h, d)), c),
    sph: (r, c, seg = 20) => mk(geo(`s${r},${seg}`, () => new T3.SphereGeometry(r, seg, Math.ceil(seg * 0.7))), c),
    cyl: (a, b, h, c, seg = 16, open = false) => mk(geo(`c${a},${b},${h},${seg},${open}`, () => new T3.CylinderGeometry(a, b, h, seg, 1, open)), c),
    cone: (r, h, c, seg = 16) => mk(geo(`k${r},${h},${seg}`, () => new T3.ConeGeometry(r, h, seg)), c),
    cap: (r, l, c, seg = 12) => mk(geo(`p${r},${l},${seg}`, () => new T3.CapsuleGeometry(r, l, 5, seg)), c),
    tor: (r, t, c, arc = Math.PI * 2, seg = 24) => mk(geo(`t${r},${t},${arc},${seg}`, () => new T3.TorusGeometry(r, t, 8, seg, arc)), c),
    ico: (r, c, d = 1) => mk(geo(`i${r},${d}`, () => new T3.IcosahedronGeometry(r, d)), c),
    plane: (w, h, c) => mk(geo(`q${w},${h}`, () => new T3.PlaneGeometry(w, h)), c),
    disc: (r, c, seg = 32) => mk(geo(`d${r},${seg}`, () => new T3.CircleGeometry(r, seg)), c),
    lathe: (pts, c, seg = 24) => mk(geo('l' + pts + seg, () => new T3.LatheGeometry(pts.map((p) => new T3.Vector2(p[0], p[1])), seg)), c),
    // মসৃণ বক্ররেখা ধরে নল
    tube: (pts, r, c, seg = 16, rad = 7) => mk(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map((p) => new T3.Vector3(...p))), seg, r, rad), c),
    // সমতল আকৃতি, পুরুত্বসহ
    ext: (pts, depth, c, curve) => {
      const s = new T3.Shape();
      if (curve) curve(s); else { pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); }
      const g = new T3.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
      g.translate(0, 0, -depth / 2);
      return mk(g, c);
    },
    // কাপড়ের ফিতা: pts = [x,y,z,wx,wy,wz] মাঝের বিন্দু আর চওড়ার দিক
    ribbon: (pts, c, sub = 4) => {
      const mid = new T3.CatmullRomCurve3(pts.map((p) => new T3.Vector3(p[0], p[1], p[2])));
      const wid = new T3.CatmullRomCurve3(pts.map((p) => new T3.Vector3(p[3], p[4], p[5])));
      const n = (pts.length - 1) * sub, pos = [], uv = [], idx = [];
      for (let i = 0; i <= n; i++) {
        const a = mid.getPoint(i / n), w = wid.getPoint(i / n);
        pos.push(a.x - w.x, a.y - w.y, a.z - w.z, a.x + w.x, a.y + w.y, a.z + w.z);
        uv.push(0, i / n, 1, i / n);
        if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const g = new T3.BufferGeometry();
      g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return mk(g, typeof c === 'object' ? c : mat(c, { ds: 1 }));
    },
    G: (...kids) => { const g = new T3.Group(); kids.flat(9).forEach((k) => k && g.add(k)); return g; },
    live: (g, name) => { g.userData.live = true; if (name) g.name = name; return g; }
  };

  /* বাতাসে দোলা: শেডারেই নড়ে, তাই হাজারো পাতাতেও ধীর হয় না। সময় আসে দৃশ্যের t থেকে (preview = export)।
     kind: 1 ফিতার মতো পাতা (গোড়া স্থির), 2 তালপাতার পাখা, 3 ঘাস-ফুল-ধান (মাটির কাছে স্থির), 4 আলাদা আলাদা ঘাস, 5 পাতার থোকা */
  const W = (K.windU = { uT: { value: 0 }, uW: { value: 1 } });
  K.wind = (m, kind) => {
    m.userData.wind = kind; m.customProgramCacheKey = () => 'wind' + kind;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, W); const amp = { 1: 'uv.y * uv.y * .16', 2: 'min(1., distance(uv, vec2(.5)) * 2.) * .09', 3: 'max(0., position.y) * .13', 4: 'max(0., position.y) * .5', 5: '.05' }[kind];
      s.vertexShader = 'uniform float uT, uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        #ifdef USE_INSTANCING
          vec3 wp = instanceMatrix[3].xyz;
        #else
          vec3 wp = transformed;
        #endif
        float gust = .65 + .35 * sin(uT * .45 + wp.x * .12 + wp.z * .08), a = (${amp}) * uW * gust;
        vec3 sway = a * vec3(sin(uT * 1.5 + wp.x * .7 + wp.z * .5) + .45 * sin(uT * 3.3 + wp.x * 2.1 + wp.y * 1.7) + .5, .55 * sin(uT * 2.3 + wp.x * 1.3 + wp.z * 1.9), .7 * sin(uT * 1.9 + wp.z * .9 + wp.y));
        ${kind === 5 ? 'float r = (.13 * sin(uT * 2.6 + wp.x * 3.1 + wp.z * 2.3) + .08 * sin(uT * 5.7 + wp.y * 4.7 + wp.x * 5.1)) * uW * gust; transformed.xy = mat2(cos(r), sin(r), -sin(r), cos(r)) * transformed.xy; transformed.z += transformed.x * r * 1.2;' : ''}
        #ifdef USE_INSTANCING
          mat3 im = mat3(instanceMatrix); sway = (sway * im) / max(1e-6, dot(im[0], im[0]));
        #endif
        transformed += sway;
      }`);
    }; return m;
  };

  /* একই জোড়ার সব মেশ এক করে ফেলা, যাতে সাধারণ PC তেও দ্রুত চলে */
  K.bake = (root) => {
    root.updateMatrixWorld(true);
    const lives = [root];
    root.traverse((o) => { if (o !== root && o.userData.live) lives.push(o); });
    for (const node of lives) {
      const inv = node.matrixWorld.clone().invert();
      const buckets = new Map(), gone = [];
      const walk = (o) => {
        for (const c of o.children) {
          if (c.userData.live) continue;
          if (c.isMesh && !c.userData.keep && !c.isInstancedMesh) {
            const plain = c.material.userData.plain;
            const m = plain ? (c.material.side === T3.DoubleSide ? vcMatDS : vcMat) : c.material;
            const key = m.uuid + (c.castShadow ? 1 : 0);
            let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
            for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
            const mm = inv.clone().multiply(c.matrixWorld);
            g.applyMatrix4(mm);
            if (mm.determinant() < 0) { // আয়না করা অংশের পৃষ্ঠ ঠিক করা
              for (const a of Object.values(g.attributes)) {
                const s = a.itemSize, v = a.array;
                for (let i = 0; i < a.count; i += 3) for (let k = 0; k < s; k++) {
                  const p = (i + 1) * s + k, q = (i + 2) * s + k, t = v[p]; v[p] = v[q]; v[q] = t;
                }
              }
            }
            if (plain) {
              const n = g.attributes.position.count, arr = new Float32Array(n * 3), col = c.material.color;
              for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
              g.setAttribute('color', new T3.BufferAttribute(arr, 3));
            }
            if (!buckets.has(key)) buckets.set(key, { m, cast: c.castShadow, gs: [] });
            buckets.get(key).gs.push(g);
            gone.push(c);
          }
          walk(c);
        }
      };
      walk(node);
      // সন্তান live গ্রুপ হারানো যাবে না: শুধু মেশ সরানো হয়, মেশের ভেতরের বাকি জিনিস আগের জায়গায় থাকে
      gone.forEach((c) => {
        const keepers = []; c.traverse((x) => { if (x !== c && (x.userData.live || x.userData.keep)) keepers.push(x); });
        keepers.forEach((x) => node.attach(x));
        c.parent && c.parent.remove(c);
      });
      for (const { m, cast, gs } of buckets.values()) {
        const merged = gs.length > 1 ? T3.mergeGeometries(gs) : gs[0];
        const x = new T3.Mesh(merged, m);
        x.castShadow = cast; x.receiveShadow = true; x.userData.owned = true;
        node.add(x);
      }
    }
    return root;
  };
  K.dispose = (root) => root.traverse((o) => {
    if (o.isMesh) {
      if (o.userData.owned || o.userData.keep) o.geometry.dispose();
      if (o.userData.ownMat) { o.material.map && !o.userData.sharedMap && o.material.map.dispose(); o.material.dispose(); }
    }
    if (o.isInstancedMesh) o.dispose();
  });

  /* ---------- ছবি ও লেখার টেক্সচার ---------- */
  // often: যে ছবি চলার সময় বারবার বদলায় (মুখ)। তার আঁকা CPU তে থাকে, নইলে প্রতি ফ্রেমে GPU থেকে ফেরত আনতে ~১০ ms যায়
  K.canvas = (w, h, draw, often) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d', often ? { willReadFrequently: true } : undefined), w, h);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  K.FONT = '"Hind Siliguri", sans-serif';
  // লেখা যেন বাক্সের ভেতরে আঁটে, সেইমতো ছোট হয়
  K.fitText = (x, text, cx, cy, maxW, maxH, color, weight = 700, font = K.FONT) => {
    const lines = String(text || '').split('\n');
    let s = maxH / lines.length / 1.35;
    x.font = `${weight} ${s}px ${font}`;
    const w = Math.max(1, ...lines.map((l) => x.measureText(l).width));
    if (w > maxW) { s *= maxW / w; x.font = `${weight} ${s}px ${font}`; }
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * s * 1.35 + s * 0.06));
  };
  const texMats = new Map();
  K.signMat = (text, bg, fg, w = 512, h = 128, border = true) => {
    const key = [text, bg, fg, w, h, border].join('|');
    if (!texMats.has(key)) {
      if (texMats.size > 200) texMats.clear();
      texMats.set(key, new T3.MeshStandardMaterial({
        roughness: 0.8, map: K.canvas(w, h, (x) => {
          x.fillStyle = bg; x.fillRect(0, 0, w, h);
          if (border) { x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(9, 9, w - 18, h - 18); }
          K.fitText(x, text, w / 2, h / 2, w * 0.86, h * 0.82, fg);
        })
      }));
    }
    return texMats.get(key);
  };
  K.sign = (text, w, h, bg, fg) => {
    const s = K.plane(w, h, K.signMat(text, bg, fg, 512, Math.round(512 * h / w)));
    s.castShadow = false;
    return s;
  };
  // কাপড়ের নকশা
  const cloths = new Map();
  // আরও নকশা (দুই ধাঁচের কাপড়েই): n = ঘরের মাপ, W চওড়া, H যত নিচ পর্যন্ত
  K.motif = (x, kind, W, H, bg) => {
    const n = W / 4, u = n / 64, fg = x.fillStyle; x.strokeStyle = fg; x.lineWidth = 4 * u; x.lineCap = x.lineJoin = 'round';
    if (kind === 'zigzag') { for (let j = 0; j * n / 2 < H; j++) { x.beginPath(); for (let i = 0; i <= 16; i++) x.lineTo(i * n / 4, j * n / 2 + (i % 2 ? 6 : 20) * u); x.stroke(); } return; }
    for (let j = 0; j * n < H; j++) for (let i = -1; i < 5; i++) {
      const a = i * n + (j % 2) * n / 2 + n / 2, b = j * n + n / 2; x.save(); x.translate(a, b); x.scale(u, u); x.lineWidth = 3; x.beginPath();
      if (kind === 'star') { for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 14, q = k * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(q) * r, Math.sin(q) * r); } x.fill(); }
      if (kind === 'leaf') { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(s * 22, 8, s * 15, -14); x.quadraticCurveTo(s * 2, -6, 0, 14); x.fill(); } x.beginPath(); x.moveTo(0, 24); x.lineTo(0, 8); x.stroke(); }
      if (kind === 'batik') { for (const r of [22, 14]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill(); }
      if (kind === 'kantha') { x.setLineDash([5, 5]); x.beginPath(); x.moveTo(0, 26); x.lineTo(26, 0); x.lineTo(0, -26); x.lineTo(-26, 0); x.closePath(); x.stroke(); x.setLineDash([]); for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, -10, 4.5, 8, 0, 0, 7); x.fill(); } x.fillStyle = bg; x.beginPath(); x.arc(0, 0, 3, 0, 7); x.fill(); x.fillStyle = fg; }
      x.restore();
    }
  };
  K.MOTIFS = { zigzag: ['ঢেউ', 'Zigzag'], star: ['তারা', 'Stars'], leaf: ['পাতা', 'Leaves'], batik: ['বাটিক', 'Batik'], kantha: ['নকশি কাঁথা', 'Nakshi kantha'] };
  K.cloth = (pattern, c1, c2, border = true) => {
    const key = pattern + c1 + c2 + border;
    if (!cloths.has(key)) {
      const t = K.canvas(256, 256, (x) => {
        x.fillStyle = c1; x.fillRect(0, 0, 256, 256); x.fillStyle = c2;
        if (pattern === 'check') {
          x.globalAlpha = 0.42; for (let i = 0; i < 4; i++) { x.fillRect(i * 64 + 6, 0, 20, 256); x.fillRect(0, i * 64 + 6, 256, 20); }
          x.globalAlpha = 0.8; for (let i = 0; i < 4; i++) { x.fillRect(i * 64 + 44, 0, 3, 256); x.fillRect(0, i * 64 + 44, 256, 3); }
        } else if (pattern === 'dots') {
          for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 32 + (j % 2) * 16 + 8, j * 32 + 14, 4.5, 0, 7); x.fill(); }
        } else if (pattern === 'stripe') {
          for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 11, 256);
        } else if (pattern === 'flower') {
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            const a = i * 64 + 32, b = j * 64 + 28;
            for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(a + 9 * Math.cos(k * 1.257), b + 9 * Math.sin(k * 1.257), 6, 0, 7); x.fill(); }
            x.fillStyle = c1; x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); x.fillStyle = c2;
          }
        } else if (pattern === 'jamdani') {
          for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
            const a = i * 64 + (j % 2) * 32 + 16, b = j * 48 + 22;
            x.beginPath(); x.moveTo(a, b - 15); x.lineTo(a + 9, b); x.lineTo(a, b + 15); x.lineTo(a - 9, b); x.fill();
            x.fillRect(a - 17, b - 2, 34, 4);
          }
        } else if (K.MOTIFS[pattern]) K.motif(x, pattern, 256, 256, c1);
        if (border) {
          x.globalAlpha = 1; x.fillStyle = c2; x.fillRect(0, 226, 256, 30);
          x.fillStyle = c1; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(i * 16, 250); x.lineTo(i * 16 + 8, 234); x.lineTo(i * 16 + 16, 250); x.fill(); }
        }
      });
      t.wrapS = T3.RepeatWrapping; t.repeat.set(4, 1);
      cloths.set(key, new T3.MeshStandardMaterial({ map: t, roughness: 0.85, side: T3.DoubleSide }));
    }
    return cloths.get(key);
  };

  B3.K = K;
})(window.B3);
