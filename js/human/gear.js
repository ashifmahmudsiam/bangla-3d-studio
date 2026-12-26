/* human/gear.js: আসল মানুষের চশমা, কানের দুল, চুড়ি, ঘড়ি, মাস্ক আর হাতের জিনিস। হাড়ের সাথে বাঁধা, তাই নড়াচড়ার সাথে যায়। মাপ মিটারে (body.js এর দেহের মাপ)।
   H.lacks(p): যে সাজ আসল মানুষে এখনও নেই তার নাম; পর্দায় সোজাসুজি বলে দেওয়া হয়। */
(function (B3) {
  'use strict';
  const T3 = THREE, H = B3.Human, K = B3.K, V = T3.Vector3, Q = T3.Quaternion, PI = Math.PI, down = new V(0, -1, 0), has = (v) => v && v !== 'none' && v !== 'auto';
  H.gear = (root, scene, p, spots) => {
    const B = {}; scene.traverse((b) => { if (b.isBone) B[b.name] = b; }); const U = root.userData, up = [], tick = U.apply, size = spots.size;
    const put = (bone, g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = true; }); bone.add(g); return g; };
    if (has(p.glasses) && B.eye_l) {
      const L = B.eye_l.position, R = B.eye_r.position, ex = (L.x - R.x) / 2, y = (L.y + R.y) / 2 - 0.002 * size, z = L.z + 0.026 * size, r = Math.min(0.0245 * size, ex * 0.84), dk = /^sun/.test(p.glasses), c = p.glassColor || (dk ? '#101014' : '#2b2320'), g = K.G(), bk = K.mat('#0c0c10', { rough: 0.12 }), side = spots.ear.x + 0.002, back = spots.ear.z;
      for (const s of [1, -1]) { const rm = /sq|cat/.test(p.glasses) ? B3.lens(p.glasses, r, s) : null, x = s * ex * 1.04; g.add((rm ? K.tube(rm, 0.0017, c, 44, 7) : K.tor(r, 0.0016, c)).at(x, y, z).rot(0, s * 0.12, 0), dk ? (rm ? K.ext(rm, 0.002, bk) : K.sph(r * 0.98, bk, 20).sc(1, 1, 0.12)).at(x, y, z - 0.001).rot(0, s * 0.12, 0) : null, K.tube([[x + s * r * 1.02, y + r * 0.3, z - 0.002], [s * side, y + r * 0.34, z - 0.035 * size], [s * side, y + r * 0.2, back]], 0.0016, c, 20, 6)); }
      g.add(K.tube([[-ex * 1.04 + r * 0.95, y + r * 0.2, z], [0, y + r * 0.42, z + 0.004], [ex * 1.04 - r * 0.95, y + r * 0.2, z]], 0.0017, c, 14, 6)); put(B.head, g);
    }
    if (has(p.ear) && !['hijab', 'ghomta'].includes(p.head) && p.top !== 'borka') for (const s of [1, -1]) { const e = B3.earring(p.ear, p.earColor || '#e8b93c'); e.scale.setScalar(0.24 * size); e.position.set(s * spots.lobe.x, spots.lobe.y, spots.lobe.z); put(B.head, e); }
    for (const [x, s] of [['l', 1], ['r', -1]]) {
      const hand = B['hand_' + x], fore = B['lowerarm_' + x], q = new Q().setFromUnitVectors(down, hand.position.clone().normalize()), wr = spots.wrist * 1.04; // hand.position = কনুই থেকে কবজি
      const cuff = K.G(); cuff.quaternion.copy(q); cuff.position.copy(hand.position).multiplyScalar(0.93);
      if (p.wrist === 'watch' && s > 0) cuff.add(K.tor(wr, 0.0032, p.wristColor || '#2a1d14').rot(PI / 2, 0, 0).sc(1, 1, 2.2), K.cyl(0.015, 0.015, 0.007, K.mat('#d9dde2', { metal: 0.6, rough: 0.3 }), 24).at(wr, 0, 0).rot(0, 0, PI / 2), K.cyl(0.0125, 0.0125, 0.008, '#f7f7f2', 24).at(wr, 0, 0).rot(0, 0, PI / 2));
      if (p.wrist === 'churi') for (let i = 0; i < 8; i++) cuff.add(K.tor(wr * 1.08, 0.0016, i % 3 === 1 ? '#f0c24a' : p.wristColor || '#b3202a').at(0, 0.02 - i * 0.0045, 0).rot(PI / 2, 0, 0)); if (p.wrist === 'band') cuff.add(K.cyl(wr * 1.02, wr * 1.02, 0.022, p.wristColor || '#b3202a', 24)); if (cuff.children.length) put(fore, cuff);
      const id = s > 0 ? p.hand2 : p.hand; if (!has(id) || !B3.handItem) continue; const it = B3.handItem(id); if (!it.children.length) continue;
      const g = K.G(), fin = B['middle_01_' + x], dir = fin.position.clone().normalize(), k = 1 / (1.65 / 1.7); g.quaternion.setFromUnitVectors(down, dir); g.position.copy(fin.position).multiplyScalar(0.55); g.scale.setScalar(k * 0.92); g.add(it); put(hand, g); if (it.userData.upright) up.push([it, it.quaternion.clone()]);
    }
    const hold = [has(p.hand2), has(p.hand)]; if (!hold[0] && !hold[1]) return root;
    U.apply = (P, F, lip, t, ...more) => { // মুঠো করে ধরা, আর যা সোজা থাকার কথা সেটা সোজা
      const q = { ...P }; if (hold[0]) { q.lc = Math.max(0.72, q.lc || 0); q.lp = 0; } if (hold[1]) { q.rc = Math.max(0.72, q.rc || 0); q.rp = 0; } const r = tick(q, F, lip, t, ...more);
      for (const [it, q0] of up) { it.parent.updateWorldMatrix(true, false); const w = it.parent.getWorldQuaternion(new Q()), a = it.userData.upright === 'up' ? B3.smooth((new V(0, -1, 0).applyQuaternion(w).y + 0.55) / 0.7) : 1, z = w.invert().multiply(root.getWorldQuaternion(new Q())); if (a < 1) it.quaternion.copy(q0).slerp(z, a); else it.quaternion.copy(z); if (it.userData.face) it.quaternion.multiply(q0); }
      return r;
    }; return root;
  };
  const OK = { head: ['none', 'hijab', 'ghomta', 'tupi', 'pagri', 'gamcha', 'flag', 'cap'], neck: ['none', 'gamcha', 'orna'], top: ['none', 'panjabi', 'fatua', 'kameez', 'frock', 'blouse', 'genji', 'bare', 'borka', 'coat', 'shirt', 'tshirt', 'sweater', 'hoodie', 'fullshirt'], bottom: ['none', 'pant', 'jeans', 'pajama', 'salwar', 'kuchi', 'half', 'lungi', 'dhuti', 'skirt', 'ghagra', 'saree'] };
  H.lacks = (p) => { const L = []; for (const k in OK) if (p[k] && !OK[k].includes(p[k]) && !(k === 'neck' && p[k] === 'tie' && p.top === 'coat')) { const f = B3.CHAR_FIELDS.find((x) => x.k === k), o = f && f.o.find((x) => x.v === p[k]); L.push(o ? o.n : [p[k], p[k]]); } if (p.dhol) L.push(['ঢোল', 'Drum']); if (p.sindur) L.push(['সিঁদুর', 'Sindoor']); return L; };
})(window.B3);
