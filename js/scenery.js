/* scenery.js: গল্পের জায়গার সাজ। সাধারণ আকৃতিকে সুন্দর করে: গাছে আসল পাতা, মাটি-খড়-দেয়ালের গঠন, এবড়োখেবড়ো পাহাড়, কুয়াশা, আলোর রেখা।
   jhuli.js এর জায়গাগুলো B3.polish() দিয়ে যায়। নতুন জায়গায় লাগাতে: b: () => B3.polish([...জিনিস], { mist: true }) */
(function (B3) {
  'use strict';
  const T3 = THREE, K = B3.K, PI = Math.PI, { G, mat } = K;
  const shade = (c, k) => '#' + new T3.Color(c).multiplyScalar(k).getHexString();
  const hex = (m) => '#' + m.color.getHexString();

  /* ---------- হাতে আঁকা টেক্সচার (কোনো ছবি ফাইল নেই) ---------- */
  const rep = (t, a = 1, b = 1) => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 8; return t; };
  // জোড়া লাগলে দাগ না পড়ে এমন ছোপ
  const blots = (x, n, r0, r1, cols, a, seed) => { const r = B3.rng(seed), S = x.canvas.width; for (let i = 0; i < n; i++) { const u = r() * S, v = r() * S, q = r0 + r() * (r1 - r0), c = cols[Math.floor(r() * cols.length)]; for (const du of [-S, 0, S]) for (const dv of [-S, 0, S]) { if (u + du + q < 0 || u + du - q > S || v + dv + q < 0 || v + dv - q > S) continue; const g = x.createRadialGradient(u + du, v + dv, 0, u + du, v + dv, q); g.addColorStop(0, c + a); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(u + du - q, v + dv - q, q * 2, q * 2); } } };
  const TEX = {
    earth: () => K.canvas(512, 512, (x) => { x.fillStyle = '#dcdcdc'; x.fillRect(0, 0, 512, 512); blots(x, 120, 30, 110, ['#ffffff', '#a8a890', '#c9c4a0', '#e8ead0'], '55', 3); const r = B3.rng(5); for (let i = 0; i < 5200; i++) { x.globalAlpha = 0.12 + r() * 0.25; x.fillStyle = r() < 0.55 ? '#7a7a60' : '#ffffff'; x.fillRect(r() * 512, r() * 512, 1 + r() * 2.4, 1 + r() * 2.4); } }),
    wall: () => K.canvas(512, 512, (x) => { x.fillStyle = '#ececec'; x.fillRect(0, 0, 512, 512); blots(x, 60, 40, 130, ['#ffffff', '#c4bcae', '#d8d0c4'], '50', 7); const r = B3.rng(9); for (let i = 0; i < 2200; i++) { x.globalAlpha = 0.07 + r() * 0.12; x.fillStyle = r() < 0.5 ? '#6a5a4a' : '#ffffff'; x.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 2); } }),
    straw: () => K.canvas(512, 256, (x) => { x.fillStyle = '#c9c4b0'; x.fillRect(0, 0, 512, 256); const r = B3.rng(11); for (let i = 0; i < 3400; i++) { x.globalAlpha = 0.25 + r() * 0.4; x.fillStyle = ['#ffffff', '#8a8060', '#e8dcae', '#6b6044'][Math.floor(r() * 4)]; x.fillRect(r() * 512, r() * 256, 1 + r() * 2, 16 + r() * 44); } x.globalAlpha = 0.3; x.fillStyle = '#3a3420'; for (let i = 1; i < 5; i++) x.fillRect(0, i * 51, 512, 5); }),
    rock: () => K.canvas(512, 512, (x) => { x.fillStyle = '#d0d0d0'; x.fillRect(0, 0, 512, 512); blots(x, 90, 20, 90, ['#ffffff', '#8a8a92', '#b0a8a0'], '66', 13); const r = B3.rng(15); for (let i = 0; i < 260; i++) { x.globalAlpha = 0.1 + r() * 0.25; x.strokeStyle = r() < 0.6 ? '#4a4a54' : '#ffffff'; x.lineWidth = 1 + r() * 2.5; let u = r() * 512, v = r() * 512; x.beginPath(); x.moveTo(u, v); for (let k = 0; k < 5; k++) { u += (r() - 0.5) * 40; v += 14 + r() * 26; x.lineTo(u, v); } x.stroke(); } }),
    wave: () => K.canvas(512, 512, (x) => { x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); const r = B3.rng(17); for (let i = 0; i < 620; i++) { const u = r() * 512, v = r() * 512, w = 24 + r() * 70; x.globalAlpha = 0.18 + r() * 0.25; x.strokeStyle = r() < 0.5 ? '#ffffff' : '#000000'; x.lineWidth = 1.5 + r() * 3; for (const d of [-512, 0, 512]) { x.beginPath(); x.moveTo(u + d, v); x.quadraticCurveTo(u + d + w / 2, v + (r() - 0.5) * 3 + 6, u + d + w, v); x.stroke(); } } }),
    leaf: () => K.canvas(256, 256, (x) => { const r = B3.rng(19); for (let i = 0; i < 30; i++) { const a = i * 2.4, d = 100 * Math.sqrt(i / 30), c = 150 + Math.floor(r() * 105); x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(a + (r() - 0.5) * 1.2); x.fillStyle = `rgb(${c},${c},${Math.round(c * 0.86)})`; x.beginPath(); x.moveTo(-26, 0); x.quadraticCurveTo(-4, -17, 27, 0); x.quadraticCurveTo(-4, 17, -26, 0); x.fill(); x.strokeStyle = 'rgba(70,80,50,.55)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-24, 0); x.lineTo(24, 0); x.stroke(); x.restore(); } }),
    mist: () => K.canvas(512, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 128); x.globalCompositeOperation = 'destination-out'; blots(x, 26, 30, 90, ['#000000'], '55', 23); }),
    ray: () => K.canvas(64, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); x.globalCompositeOperation = 'destination-in'; const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, 64, 256); })
  };
  const tex = (k) => K.geo('tex-' + k, () => rep(TEX[k]()));
  const mats = new Map(), M = (kind, c, o = {}) => { const key = kind + c + JSON.stringify(o); if (!mats.has(key)) { const t = tex(kind); mats.set(key, new T3.MeshStandardMaterial({ map: t, color: c, bumpMap: t, bumpScale: o.bump ?? 1.2, roughness: o.rough ?? 0.92, side: o.ds ? T3.DoubleSide : T3.FrontSide, envMapIntensity: 0.6 })); } return mats.get(key); };
  const waterM = (c) => { const k = 'water' + c; if (!mats.has(k)) mats.set(k, new T3.MeshStandardMaterial({ color: c, roughness: 0.14, metalness: 0.2, bumpMap: tex('wave'), bumpScale: 1.4, envMapIntensity: 1.5 })); return mats.get(k); };

  /* ---------- দেয়ালচিত্র আর মেঝে ---------- */
  // খিলান, পদ্ম আর লতার নকশা; kind: 'terra' = পোড়ামাটির ফলক, 'royal' = রাজমহলের দেয়াল
  K.mural = (c, c2, kind = 'royal') => {
    const key = 'mural' + c + c2 + kind; if (mats.has(key)) return mats.get(key);
    const terra = kind === 'terra', S = 512, dk = shade(c, 0.62), lt = '#' + new T3.Color(c).lerp(new T3.Color('#fff4dc'), 0.35).getHexString();
    const lotus = (x, u, v, s, a, b) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { x.save(); x.translate(u, v); x.rotate(i * PI / 6 + k * PI / 12); x.fillStyle = k ? b : a; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-s * 0.2, -s * (k ? 0.4 : 0.62), 0, -s * (k ? 0.66 : 1)); x.quadraticCurveTo(s * 0.2, -s * (k ? 0.4 : 0.62), 0, 0); x.fill(); x.restore(); } x.fillStyle = a; x.beginPath(); x.arc(u, v, s * 0.17, 0, 7); x.fill(); };
    const t = K.canvas(S, S, (x) => {
      x.fillStyle = c; x.fillRect(0, 0, S, S); const line = terra ? dk : c2, hi = terra ? lt : c2; blots(x, 40, 40, 120, ['#ffffff', '#000000'], '10', 29);
      if (terra) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const u = i * 128, v = j * 128; x.fillStyle = dk; x.fillRect(u + 5, v + 5, 118, 118); x.fillStyle = shade(c, 0.9); x.fillRect(u + 12, v + 12, 104, 104); if ((i + j) % 2) lotus(x, u + 64, v + 64, 48, lt, dk); else { x.strokeStyle = lt; x.lineWidth = 7; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(u + 64, v + 108); x.bezierCurveTo(u + 64 + s * 52, v + 92, u + 64 + s * 46, v + 34, u + 64 + s * 14, v + 40); x.bezierCurveTo(u + 64 + s * 2, v + 46, u + 64 + s * 12, v + 66, u + 64 + s * 24, v + 58); x.stroke(); } x.fillStyle = lt; x.beginPath(); x.arc(u + 64, v + 26, 8, 0, 7); x.fill(); } } }
      else {
        x.strokeStyle = line; x.lineWidth = 6; x.fillStyle = shade(c, 0.82); const arch = (w, y0, y1) => { x.beginPath(); x.moveTo(256 - w, y1); x.lineTo(256 - w, y0 + 90); x.bezierCurveTo(256 - w, y0 + 40, 256 - w * 0.62, y0 + 46, 256 - w * 0.52, y0 + 22); x.bezierCurveTo(256 - w * 0.3, y0 + 26, 256 - w * 0.12, y0 + 12, 256, y0 - 12); x.bezierCurveTo(256 + w * 0.12, y0 + 12, 256 + w * 0.3, y0 + 26, 256 + w * 0.52, y0 + 22); x.bezierCurveTo(256 + w * 0.62, y0 + 46, 256 + w, y0 + 40, 256 + w, y0 + 90); x.lineTo(256 + w, y1); x.closePath(); };
        arch(196, 104, 432); x.fill(); x.stroke(); x.lineWidth = 2.5; arch(180, 124, 420); x.stroke(); lotus(x, 256, 240, 62, line, lt); x.lineWidth = 4;
        for (const s of [-1, 1]) { x.beginPath(); x.moveTo(256, 404); x.bezierCurveTo(256 + s * 130, 390, 256 + s * 150, 300, 256 + s * 112, 268); x.bezierCurveTo(256 + s * 86, 252, 256 + s * 78, 296, 256 + s * 104, 300); x.stroke(); for (let i = 0; i < 6; i++) { const a = i / 5, u = 256 + s * (34 + a * 104 - a * a * 14), v = 398 - a * 118; x.fillStyle = line; x.beginPath(); x.ellipse(u, v, 13, 6, s * (-0.9 + i % 2 * 1.6), 0, 7); x.fill(); } }
        x.fillStyle = shade(c, 0.7); x.fillRect(0, 14, S, 56); x.fillRect(0, 446, S, 56); x.fillStyle = line; for (const y of [10, 72, 442, 502]) x.fillRect(0, y, S, 5); for (let i = 0; i < 8; i++) { lotus(x, i * 64 + 32, 42, 23, line, lt); lotus(x, i * 64 + 32, 474, 23, line, lt); }
      }
    });
    rep(t); const m = new T3.MeshStandardMaterial({ map: t, roughness: terra ? 0.95 : 0.7, bumpMap: t, bumpScale: terra ? 2.5 : 0.8, envMapIntensity: 0.5 }); mats.set(key, m); return m;
  };
  K.floor = (c, c2) => { // চকচকে মার্বেল আর আলপনা
    const key = 'floor' + c + c2; if (mats.has(key)) return mats.get(key);
    const t = rep(K.canvas(512, 512, (x) => { const r = B3.rng(31); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? c2 : c; x.fillRect(i * 256, j * 256, 256, 256); } for (let i = 0; i < 46; i++) { x.globalAlpha = 0.09 + r() * 0.12; x.strokeStyle = r() < 0.5 ? '#ffffff' : '#7a6a5a'; x.lineWidth = 1 + r() * 2; let u = r() * 512, v = r() * 512; x.beginPath(); x.moveTo(u, v); for (let k = 0; k < 6; k++) { u += (r() - 0.4) * 60; v += (r() - 0.4) * 60; x.lineTo(u, v); } x.stroke(); } x.globalAlpha = 0.35; x.strokeStyle = '#6a5040'; x.lineWidth = 3; for (const q of [0, 256]) { x.strokeRect(q, 0, 256, 256); x.strokeRect(q, 256, 256, 256); } }));
    const m = new T3.MeshStandardMaterial({ map: t, roughness: 0.22, metalness: 0.05, envMapIntensity: 1.1 }); mats.set(key, m); return m;
  };
  // বাক্সের গায়ে নকশা যেন টেনে লম্বা না হয়: sx, sy = এক ঘর নকশার মাপ
  K.boxT = (w, h, d, m, sx = 2, sy = sx) => { const g = new T3.BoxGeometry(w, h, d), u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) u.setXY(f * 4 + i, u.getX(f * 4 + i) * Math.max(1, Math.round(D[f][0] / sx)), u.getY(f * 4 + i) * (sy === 0 ? 1 : Math.max(1, Math.round(D[f][1] / sy)))); return K.mk(g, m); };

  /* ---------- পাতাওয়ালা গাছ ---------- */
  const leafGeo = () => K.geo('leafquad', () => { const g = new T3.PlaneGeometry(1, 1, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -0.35 * (p.getX(i) ** 2 + p.getY(i) ** 2)); g.computeVertexNormals(); return g; });
  function foliage(blobs) { // প্রতিটা থোকা অনেকগুলো আলাদা পাতার গুচ্ছ, বাতাসে নড়ে
    let want = 0; const need = blobs.map((b) => { const n = 18 + 34 * Math.pow(b.r, 1.35) * (b.p.z < -14 ? 0.95 : 1); want += n; return n; }), k = Math.min(1, 6800 / want), n = need.reduce((s, q) => s + Math.ceil(q * k), 0);
    const m = new T3.InstancedMesh(leafGeo(), K.wind(new T3.MeshStandardMaterial({ map: tex('leaf'), alphaTest: 0.45, side: T3.DoubleSide, roughness: 0.72, envMapIntensity: 0.5 }), 5), n), o = new T3.Object3D(), c = new T3.Color(), v = new T3.Vector3(), r = B3.rng(41); let i = 0;
    blobs.forEach((b, j) => { const q = Math.ceil(need[j] * k), far = b.p.z < -14; for (let a = 0; a < q; a++, i++) { const y = 1 - 2 * (a + 0.5) / q, h = Math.sqrt(1 - y * y), t = a * 2.4 + j; v.set(Math.cos(t) * h, y, Math.sin(t) * h); o.position.copy(b.p).add(v.clone().multiply(b.s).multiplyScalar(b.r * (0.9 + r() * 0.16))); o.lookAt(o.position.x + v.x + (r() - 0.5) * 0.9, o.position.y + v.y + 0.35 + (r() - 0.5) * 0.7, o.position.z + v.z + 0.25 + (r() - 0.5) * 0.9); o.rotateZ(r() * 6.28); o.scale.setScalar(Math.pow(b.r, 0.55) * (0.62 + r() * 0.4) * (far ? 1.12 : 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(b.c).multiplyScalar((0.92 + y * 0.42) * (0.85 + r() * 0.4) * 1.5).lerp(new T3.Color('#ffe08a'), Math.max(0, y) * 0.14 * r())); } });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.ownMat = true; m.material.map = tex('leaf'); m.userData.sharedMap = true; return m;
  }

  // যেসব ico এ userData.leaf আছে সেগুলো পাতার থোকা; বাকি জিনিস যেমন ছিল তেমন
  K.leafy = (g) => {
    const blobs = [], inv = new T3.Matrix4(), m4 = new T3.Matrix4(); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
    g.traverse((m) => { if (!m.isMesh || !m.userData.leaf) return; const p = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(); m4.multiplyMatrices(inv, m.matrixWorld).decompose(p, q, s); blobs.push({ p, s, r: m.geometry.parameters.radius, c: m.material.color.clone() }); m.material = mat(shade(hex(m.material), 0.45)); m.scale.multiplyScalar(0.86); m.userData.leaf = false; });
    if (blobs.length) g.add(foliage(blobs)); return g;
  };

  /* ---------- পাহাড় ---------- */
  const noise = (x, y, z) => Math.sin(x * 1.7 + z * 0.9) * 0.5 + Math.sin(x * 3.9 - y * 2.3 + z * 2.7) * 0.28 + Math.sin(y * 5.1 + z * 6.3 + x * 5.7) * 0.15;
  const mountain = (r, h, seed) => { const g = new T3.ConeGeometry(r, h, 56, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (0.5 - y / h), a = Math.atan2(z, x), q = 1 + 0.2 * noise(Math.cos(a) * 2.2 + seed, y / h * 5, Math.sin(a) * 2.2) + 0.09 * Math.sin(a * 9 + seed + y * 0.6); p.setXYZ(i, x * q, y + k * 0.35 * noise(x * 0.8, seed, z * 0.8) * h * 0.12, z * q); } const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 4, u.getY(i) * 2.4); g.computeVertexNormals(); return g; };

  B3.polish = (list, o = {}) => {
    const g = G(list), blobs = [], hsl = {}, w = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(); g.updateMatrixWorld(true);
    g.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || !m.geometry.parameters) return; const P = m.geometry.parameters, T = m.geometry.type, plain = m.material.userData.plain; if (m.material.map) return; m.material.color.getHSL(hsl); const rug = hsl.s > 0.45 && (hsl.h < 0.03 || hsl.h > 0.88); m.matrixWorld.decompose(w, q, s);
      if (T === 'IcosahedronGeometry' && plain && (m.userData.leaf || (hsl.h > 0.17 && hsl.h < 0.47 && hsl.s > 0.12))) { m.userData.leaf = false; blobs.push({ p: w.clone(), s: s.clone(), r: P.radius, c: m.material.color.clone() }); m.material = mat(shade(hex(m.material), 0.42)); m.scale.multiplyScalar(0.86); }
      else if (T === 'IcosahedronGeometry' && plain) m.material = M('rock', hex(m.material));
      else if (T === 'PlaneGeometry' && P.width * P.height > 9 && !m.userData.keep) { const wtr = m.material.roughness < 0.2; if (!wtr && !plain) return; m.geometry = new T3.PlaneGeometry(P.width, P.height); const u = m.geometry.attributes.uv, k = wtr ? 9 : 4.5; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * P.width / k, u.getY(i) * P.height / k); m.userData.owned = true; m.material = wtr ? waterM(hex(m.material)) : M(rug ? 'wall' : 'earth', shade(hex(m.material), 1.16), { bump: rug ? 0.4 : 2 }); }
      else if (T === 'CircleGeometry' && plain && P.radius > 1.5) { const u = (m.geometry = m.geometry.clone()).attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * P.radius / 2.2, u.getY(i) * P.radius / 2.2); m.material = M('earth', shade(hex(m.material), 1.16), { bump: 2 }); }
      else if (T === 'ConeGeometry' && plain && P.radius >= 3 && P.radialSegments >= 6) { m.geometry = mountain(P.radius, P.height, w.x); m.material = M('rock', shade(hex(m.material), 1.12), { bump: 5 }); }
      else if (T === 'ConeGeometry' && plain && P.radius > 1.2) { const u = (m.geometry = m.geometry.clone()).attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 5); m.material = M('straw', shade(hex(m.material), 1.3), { bump: 4 }); }
      else if (T === 'BoxGeometry' && plain && Math.max(P.width, P.height, P.depth) > 1.4) { const n = K.boxT(P.width, P.height, P.depth, M('wall', shade(hex(m.material), 1.08)), 2.4); m.geometry = n.geometry; m.material = n.material; }
      else if ((T === 'TubeGeometry' || T === 'CylinderGeometry') && plain && hsl.h > 0.03 && hsl.h < 0.13 && hsl.l < 0.4 && hsl.s < 0.62 && (P.radius > 0.08 || P.radiusBottom > 0.12)) m.material = M('rock', shade(hex(m.material), 1.35), { bump: 4 }); // গাছের গুঁড়ি
    });
    if (blobs.length) g.add(foliage(blobs));
    if (o.mist !== false && !o.inside) [[-9, 3.2, 0.2], [-15, 5, 0.42], [-22, 8, 0.6]].forEach(([z, h, a]) => { const k = 'mist' + a; if (!mats.has(k)) mats.set(k, new T3.MeshStandardMaterial({ map: tex('mist'), transparent: true, opacity: a * 0.4, depthWrite: false, roughness: 1, envMapIntensity: 0, color: '#eef4ff' })); const m = K.plane(110, h, mats.get(k)).at(0, h * 0.42, z); m.castShadow = m.receiveShadow = false; m.renderOrder = 1; g.add(m); });
    if (o.rays) { if (!mats.has('ray' + o.rays)) mats.set('ray' + o.rays, new T3.MeshBasicMaterial({ map: tex('ray'), color: o.rays, transparent: true, opacity: 0.2, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide, fog: false })); for (let i = 0; i < 5; i++) { const m = K.plane(1.1 + (i % 3) * 0.5, 9, mats.get('ray' + o.rays)).at(-4.6 + i * 2.5, 3.6, -2.6 - (i % 2) * 1.4).rot(0, 0, 0.42); m.castShadow = m.receiveShadow = false; m.renderOrder = 3; g.add(m); } }
    return g;
  };
})(window.B3);
