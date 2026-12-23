/* upchar.js: নিজের আপলোড করা 3D মডেল (GLB) বা ছবি যেন স্টুডিওর চরিত্রের মতোই হাঁটে, কথা বলে, সব কাজ করে।
   চরিত্রের p তে src (আপলোড ফাইলের id) আর up ('model' বা 'image') থাকলে B3.buildCharacter এখানে পাঠায়।
   মডেল: হাড়ের নাম দেখে (Mixamo, VRM, Blender, Unreal, Biped...) স্টুডিওর ভঙ্গি সেই হাড়ে বসায়। ঠোঁট: morph, না থাকলে চোয়ালের হাড়, না থাকলে আঁকা মুখ।
   ছবি: কাগজের পুতুলের মতো: পা আলাদা নড়ে, শরীর দোলে, কথা বললে ঠোঁট নড়ে। সবকিছু শুধু সময় t থেকে হিসাব। */
(function (B3) {
  'use strict';
  const T3 = THREE, PI = Math.PI, S = Math.sin, C = Math.cos, V = T3.Vector3, Q = T3.Quaternion, cl = B3.clamp, TALL = 1.65, TH = 0.31, SH = 0.26, HIP = 0.62;
  const qe = (x, y, z, o) => new Q().setFromEuler(new T3.Euler(x, y, z, o)), blink = (t, ph) => { const k = (t + ph * 5) % 3.9; return k < 0.16 ? Math.abs(k / 0.08 - 1) : 1; };

  /* ---------- হাড় চেনা ---------- */
  const ROLE = [['jaw', /jaw/], ['fore', /forearm|lowerarm|armlower|elbow/], ['arm', /upperarm|uparm|armupper|^arm$/], ['hand', /^hand$|wrist/], ['shin', /lowerleg|leglower|calf|shin|knee/], ['thigh', /upleg|upperleg|legupper|thigh/], ['leg', /^leg$/], ['foot', /^foot$|ankle/], ['head', /^head$/], ['neck', /^neck$/], ['spine', /spine|chest|torso|abdomen|^waist$/], ['hips', /^hips?$|pelvis/]];
  const roleOf = (name) => {
    let n = name.replace(/^.*mixamorig\d*[:_]?/i, '').replace(/^(def|org|mch)[-_]/i, '').replace(/^j_(bip|sec)_c?_?/i, '').replace(/^(bip|valvebiped|cc_base|character|rig|armature)\d*[_\-: ]+(bip\d*[_\-: ]+)?/i, ''); if (/twist|roll|_?ik$|ik_|pole|ctrl|target|_end$|nub|helper|skirt|hair/i.test(n)) return null;
    let side = ''; if (/left/i.test(n)) side = 'L'; else if (/right/i.test(n)) side = 'R'; else { const m = /(?:^|[_\-. ])([lr])(?=[_\-. \d]|$)/i.exec(n) || /[a-z\d]([LR])(?:_?\d+)?$/.exec(n); if (m) side = m[1].toUpperCase(); n = m ? n.slice(0, m.index + (m[0].length - 1 && /[a-z\d]/.test(m[0][0]) && !/^[lr]$/i.test(m[0]) ? 1 : 0)) + n.slice(m.index + m[0].length) : n; }
    n = n.replace(/left|right/i, '').replace(/[_\-. \d]/g, '').toLowerCase(); const r = ROLE.find(([, q]) => q.test(n)); return r ? [r[0], side] : null;
  };
  const findRig = B3.findRig = (o) => {
    const R = { spine: [] }; o.traverse((b) => { const r = b.name && roleOf(b.name); if (!r) return; const [k, s] = r; if (k === 'spine') { R.spine.push(b); return; } const id = ['arm', 'fore', 'hand', 'thigh', 'shin', 'leg', 'foot'].includes(k) ? (s ? k + s : '') : k; if (id && !R[id]) R[id] = b; });
    for (const s of 'LR') { if (R['leg' + s]) { if (!R['thigh' + s]) R['thigh' + s] = R['leg' + s]; else if (!R['shin' + s]) R['shin' + s] = R['leg' + s]; } } return R;
  };

  /* ---------- মুখের morph ---------- */
  const MORPH = [['open', /^(jaw_?open|mouth_?open|open|mouthopen)$/], ['A', /^(viseme_?aa|.*mth_?a|aa?|vrc\.?v_aa|ah)$/], ['O', /^(viseme_?o|.*mth_?o|oh?|vrc\.?v_oh)$/], ['U', /^(viseme_?u|.*mth_?u|ou|u|vrc\.?v_ou)$/], ['I', /^(viseme_?i|.*mth_?i|ih|i|vrc\.?v_ih)$/], ['E', /^(viseme_?e|.*mth_?e|ee|e|vrc\.?v_e)$/], ['PP', /^(viseme_?pp|mouth_?press.*|mouthclose|vrc\.?v_pp)$/], ['FF', /^(viseme_?ff|vrc\.?v_ff)$/], ['pucker', /^mouth_?(pucker|funnel)$/], ['smile', /^(mouth_?smile.*|.*mth_?(fun|joy)|smile|happy)$/], ['blink', /^(eye_?blink.*|blink.*|.*eye_?close|eyes_?closed)$/], ['brow', /^(brow_?inner_?up|.*brw_?surprised)$/]];
  const findMorph = (o) => { const M = {}; o.traverse((m) => { if (!m.isMesh || !m.morphTargetDictionary) return; for (const [n, i] of Object.entries(m.morphTargetDictionary)) { const k = MORPH.find(([, r]) => r.test(n.toLowerCase())); if (k) (M[k[0]] = M[k[0]] || []).push([m, i]); } }); return M; };

  /* ---------- আঁকা মুখ: morph বা চোয়াল না থাকলে ---------- */
  const mouthPatch = (w, skin) => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; const tex = new T3.CanvasTexture(cv); tex.colorSpace = T3.SRGBColorSpace; const m = new T3.Mesh(new T3.PlaneGeometry(w, w * 0.75), new T3.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.userData.keep = m.userData.ownMat = true; m.renderOrder = 2; let key = '';
    m.userData.draw = (op, lp, sm) => {
      m.visible = lp.on > 0.04; if (!m.visible) return; m.material.opacity = Math.min(1, lp.on * 4); const o = Math.round(op * 16) / 16, wd = Math.round(lp.w * 6) / 6, pr = lp.c > 0.5, k = [o, wd, pr, sm > 0.4].join(); if (k === key) return; key = k; const x = cv.getContext('2d'); x.clearRect(0, 0, 128, 96);
      if (skin) { const g = x.createRadialGradient(64, 48, 20, 64, 48, 62); g.addColorStop(0, skin + 'ff'); g.addColorStop(0.72, skin + 'f0'); g.addColorStop(1, skin + '00'); x.save(); x.scale(1, 0.75); x.translate(0, 16); x.fillStyle = g; x.fillRect(0, -16, 128, 128); x.restore(); }
      const W = 27 + wd * (wd > 0 ? 7 : 13), H = pr ? 0 : o * 27; x.strokeStyle = '#8c3b36'; x.lineWidth = pr ? 7 : 5; x.lineCap = 'round'; x.beginPath(); if (H < 2.5) { x.moveTo(64 - W, 46); x.quadraticCurveTo(64, 46 + (sm > 0.4 ? 8 : 3), 64 + W, 46); x.stroke(); } else { x.ellipse(64, 48, W, H, 0, 0, 7); x.fillStyle = '#5a1420'; x.fill(); x.save(); x.clip(); x.fillStyle = '#e8717c'; x.beginPath(); x.ellipse(64, 48 + H * 0.75, W * 0.7, H * 0.55, 0, 0, 7); x.fill(); if (wd > -0.5) { x.fillStyle = '#fff'; x.fillRect(64 - W, 48 - H - 2, W * 2, 3 + H * 0.4); } x.restore(); x.beginPath(); x.ellipse(64, 48, W, H, 0, 0, 7); x.stroke(); } tex.needsUpdate = true;
    }; return m;
  };
  const lipsOf = (l) => (typeof l === 'number' ? { o: l, w: 0, c: 0, f: 0, on: l > 0 ? 1 : 0 } : l), openOf = (f, lp) => (f.o * (1 - lp.on) + (lp.o * 0.95 + f.o * 0.1) * lp.on) * (1 - lp.c);

  /* ---------- 3D মডেল ---------- */
  const buildModel = (p, m) => {
    const root = new T3.Group(), outer = new T3.Group(), inner = new T3.Group(), o = T3.cloneSkinned(m.scene), tall = TALL * (p.height || 1), U = root.userData; root.add(outer); outer.add(inner); inner.add(o);
    // স্টুডিওর আলোয় মানানো: আলো-না-মানা (unlit) আর বেশি চকচকে জিনিস নরম করা
    const seen = new Map(); o.traverse((x) => { if (!x.isMesh) return; const fix = (a) => { if (!seen.has(a)) { const n = a.isMeshStandardMaterial ? a.clone() : new T3.MeshStandardMaterial({ map: a.map || null, color: a.color || '#fff', transparent: a.transparent, opacity: a.opacity, alphaTest: a.alphaTest, side: a.side, vertexColors: a.vertexColors }); n.envMapIntensity = 0.5; if (!n.roughnessMap) n.roughness = Math.max(0.6, n.roughness); if (!n.metalnessMap) n.metalness = Math.min(0.35, n.metalness); seen.set(a, n); } return seen.get(a); }; x.material = Array.isArray(x.material) ? x.material.map(fix) : fix(x.material); x.userData.keep = false; x.userData.ownMat = x.userData.sharedMap = true; });
    const R = findRig(o), own = m.clips || []; o.updateMatrixWorld(true); const pos = (b) => b.getWorldPosition(new V()); let turn = (+p.turn || 0) * PI / 180; if (R.armL && R.armR && pos(R.armL).x < pos(R.armR).x) turn += PI; // পেছন ফেরা মডেল (VRM)
    const size = new T3.Box3().setFromObject(o, true), H = size.max.y - size.min.y || 1, k = tall / H, c = size.getCenter(new V()); inner.scale.setScalar(k); inner.rotation.y = turn; const off = new V(-c.x * k, -size.min.y * k, -c.z * k).applyAxisAngle(new V(0, 1, 0), turn); inner.position.copy(off); root.updateMatrixWorld(true);
    const rigged = !!(R.thighL && R.thighR && (R.armL || R.spine.length)), studio = rigged && p.motion !== 'own', J = [], D = {}, down = new V(0, -1, 0);
    const join = (b, d, dirTo) => { if (!b) return; const g = b.getWorldQuaternion(new Q()); let A = new Q(); if (dirTo) { const v = pos(dirTo).sub(pos(b)); if (v.length() > 1e-4) A.setFromUnitVectors(v.normalize(), down); } J.push({ b, d, rest: A.multiply(g), q0: b.quaternion.clone(), n: (() => { let i = 0; for (let x = b; x; x = x.parent) i++; return i; })() }); };
    const kid = (b) => b && (b.children.find((x) => x.isBone) || b.children[0]);
    if (studio) { const n = R.spine.length; R.spine.forEach((b, i) => join(b, 'spine' + i)); join(R.neck, 'neck'); join(R.head, 'head'); for (const s of 'LR') { join(R['arm' + s], 'arm' + s, R['fore' + s] || R['hand' + s] || kid(R['arm' + s])); join(R['fore' + s], 'fore' + s, R['hand' + s] || kid(R['fore' + s])); join(R['thigh' + s], 'thigh' + s, R['shin' + s] || R['foot' + s] || kid(R['thigh' + s])); join(R['shin' + s], 'shin' + s, R['foot' + s] || kid(R['shin' + s])); join(R['foot' + s], 'foot' + s); } J.sort((a, b) => a.n - b.n); D.n = n; }
    const hipY = studio ? (pos(R.thighL).y + pos(R.thighR).y) / 2 : tall * 0.5, s = hipY / HIP, feet = studio && ['L', 'R'].map((x) => R['foot' + x]).filter(Boolean).map((b) => [b, pos(b).y]);
    const gq = (b) => { const q = new Q(); for (let x = b; x && x !== outer; x = x.parent) q.premultiply(x.quaternion); return q; };
    const M = findMorph(o), jaw = !M.open && !M.A && R.jaw, jaw0 = jaw && jaw.quaternion.clone(); let patch = null;
    if (!M.open && !M.A && !jaw && p.mouth !== 'off') { // মুখের সামনে আঁকা ঠোঁট বসানো
      const hb = R.head, y0 = hb ? pos(hb).y : tall * 0.82, y = y0 + (tall - y0) * (0.27 + (p.my || 0)), x = (hb ? pos(hb).x : 0) + (p.mx || 0) * tall * 0.1, ray = new T3.Raycaster(new V(x, y, 9), new V(0, 0, -1)); let hit; try { hit = ray.intersectObject(o, true)[0]; } catch (e) { hit = null; }
      patch = mouthPatch(tall * 0.075 * (p.mw || 1), ''); patch.position.set(x, y, (hit ? hit.point.z : tall * 0.09) + 0.006); outer.add(patch); outer.updateMatrixWorld(true); (hb || o).attach(patch);
    }
    const mx = !studio && own.length ? new T3.AnimationMixer(o) : null, pick = (r) => own.find((a) => r.test(a.name)), idle = p.clip && p.clip !== 'auto' ? own[+p.clip] : pick(/idle|stand|breath/i) || own[0], walk = pick(/walk/i), run = pick(/run|jog|sprint/i) || walk, act = {}; if (mx) for (const a of new Set([idle, walk, run])) if (a) { act[a.uuid] = mx.clipAction(a); act[a.uuid].play(); }
    const set = (n, v) => { if (M[n]) for (const [q, i] of M[n]) q.morphTargetInfluences[i] = v; };
    U.apply = (q, f, l, t, ph = 0, live = 0) => {
      const lp = lipsOf(l), op = openOf(f, lp), g = q.g || 0, br = S(t * 1.7 + ph * 6) * 0.016, sway = S(t * 0.5 + ph * 9) * 0.012 * (1 - g);
      let y = (q.y + (q.gy || 0)) * s; outer.rotation.set(q.rx, q.ry, q.rz + sway);
      if (studio) {
        const spine = qe(q.sx + br, q.sy, q.sz - sway), hd = qe(q.hx - br, q.hy, q.hz); D.arm = { L: qe(-q.lf, -q.lw, q.lo + 0.03, 'XZY'), R: qe(-q.rf, q.rw, -q.ro - 0.03, 'XZY') }; D.fore = { L: qe(-q.le, 0, 0), R: qe(-q.re, 0, 0) }; D.thigh = { L: qe(-q.Lf, q.Lt || 0, q.Lo, 'XZY'), R: qe(-q.Rf, -(q.Rt || 0), -q.Ro, 'XZY') }; D.shin = { L: qe(q.Lk, 0, 0), R: qe(q.Rk, 0, 0) }; D.foot = { L: qe(q.La || 0, 0, 0), R: qe(q.Ra || 0, 0, 0) };
        for (const j of J) {
          const d = j.d, e = d.slice(-1); let r; if (d.startsWith('spine')) r = new Q().slerp(spine, (+d.slice(5) + 1) / D.n); else if (d === 'neck') r = spine.clone().multiply(new Q().slerp(hd, 0.4)); else if (d === 'head') r = spine.clone().multiply(hd); else if (d.startsWith('arm')) r = spine.clone().multiply(D.arm[e]); else if (d.startsWith('fore')) r = spine.clone().multiply(D.arm[e]).multiply(D.fore[e]); else if (d.startsWith('thigh')) r = D.thigh[e].clone(); else if (d.startsWith('shin')) r = D.thigh[e].clone().multiply(D.shin[e]); else r = D.thigh[e].clone().multiply(D.shin[e]).multiply(D.foot[e]);
          j.b.quaternion.copy(gq(j.b.parent).invert().multiply(r).multiply(j.rest));
        }
        if (feet.length === 2 && Math.abs(q.rx) < 0.6) { // হাত-পায়ের মাপ আলাদা হলেও পা ঠিক মাটিতে
          outer.position.set(0, 0, 0); const r0 = outer.rotation.clone(); outer.rotation.set(0, 0, 0); let lo = 9; for (const [b, y0] of feet) { const v = new V(); b.updateWorldMatrix(true, false); v.setFromMatrixPosition(b.matrixWorld); outer.worldToLocal(v); lo = Math.min(lo, v.y - y0); } outer.rotation.copy(r0);
          const an = (a, b) => HIP + q.y + (q.gy || 0) - TH * C(a) - SH * C(a - b) - 0.05; y = Math.min(an(q.Lf, q.Lk), an(q.Rf, q.Rk)) * s - lo;
        }
      } else if (mx) { for (const a of Object.values(act)) a.setEffectiveWeight(0); const fast = q.fast && run, w = fast ? run : walk; const go = (a, x, tm) => { if (a && x > 0.001) { const q = act[a.uuid]; q.setEffectiveWeight(q.getEffectiveWeight() + x); q.time = ((tm % a.duration) + a.duration) % a.duration; } }; go(idle, w ? 1 - g : 1, t + ph * 3); go(w, g, (q.ph || 0) * (w ? w.duration : 1)); mx.update(0); if (!w) y += Math.abs(S((q.ph || 0) * 2 * PI)) * 0.035 * tall * g; else y = q.y * s; }
      else { y += Math.abs(S((q.ph || 0) * 2 * PI)) * 0.035 * tall * g; outer.rotation.z += S((q.ph || 0) * 2 * PI) * 0.05 * g + (q.sz || 0); outer.rotation.x += (q.sx || 0) + br; outer.rotation.y += (q.sy || 0) * 0.6 + q.hy * 0.5; }
      if (!studio && Math.abs(q.rx) < 0.6) y = Math.max(0, y); // হাড় না থাকলে বসতে গিয়ে মাটির নিচে যায় না
      outer.position.set((q.x || 0) * s, y, q.z * s);
      const on = lp.on, wd = lp.w * on, eo = cl(f.eo, 0, 1) * blink(t, ph); if (M.A) { const rd = Math.max(0, -wd), wide = Math.max(0, wd), a = op; set('A', a * (1 - rd) * (1 - 0.6 * wide)); set('O', a * rd * 1.2); set('U', rd * 0.6 * (1 - a) * on); set('I', wide * 0.55 * (1 - a) * on); set('E', wide * a * 0.8); set('open', a * 0.25); } else { set('open', op * 0.85); set('pucker', Math.max(0, -wd) * 0.8); } set('PP', lp.c); set('FF', lp.f); set('smile', cl(f.s, 0, 1) * 0.6 * (1 - 0.6 * on)); set('blink', 1 - eo); set('brow', cl(f.by || 0, 0, 1) * 0.7);
      if (jaw) jaw.quaternion.copy(jaw0).multiply(qe(op * 0.32, 0, 0)); if (patch) patch.userData.draw(op, lp, f.s);
    };
    U.info = { rig: rigged, lips: M.A || M.open ? 'morph' : jaw ? 'jaw' : patch ? 'draw' : 'none', clips: own.length }; U.headY = tall; U.size = 1; U.leg = s / (p.height || 1); U.stride = 1; return root; // leg: পায়ের মাপ অনুযায়ী পদক্ষেপ, size: গায়ের বেড়
  };

  /* ---------- ছবি: কাগজের পুতুল ---------- */
  const buildImage = (p, m) => {
    const root = new T3.Group(), U = root.userData, tall = TALL * (p.height || 1), w = tall / m.ratio, map = m.tex || null, gif = !!m.frames; let tex = map, cv, last = -1; if (gif) { cv = document.createElement('canvas'); cv.width = m.w; cv.height = m.h; tex = new T3.CanvasTexture(cv); tex.colorSpace = T3.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T3.LinearFilter; }
    const NX = 16, NY = 28, geo = new T3.PlaneGeometry(w, tall, NX, NY).translate(0, tall / 2, 0), base = Float32Array.from(geo.attributes.position.array), mat = new T3.MeshStandardMaterial({ map: tex, roughness: 0.85, side: T3.DoubleSide, transparent: true, alphaTest: 0.3, envMapIntensity: 0.5 }), mesh = new T3.Mesh(geo, mat); mesh.userData.keep = mesh.userData.ownMat = true; mesh.userData.sharedMap = !gif; mesh.castShadow = true; mesh.frustumCulled = false; const doll = new T3.Group(); doll.add(mesh); root.add(doll);
    const mxx = 0.5 + (p.mx || 0) * 0.5, myy = cl(0.2 - (p.my || 0) * 0.3, 0.01, 0.95); let patch = null; // উপর থেকে কতটা নিচে মুখ
    if (p.mouth !== 'off') { let skin = ''; try { const src = gif ? m.frames[0].bmp : map.image, x = K1.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 8, 8); const sw = src.width, sh = src.height, r = sw * 0.07; for (const s of [-1, 1]) x.drawImage(src, cl(mxx * sw + s * r * 1.6 - 2, 0, sw - 4), cl(myy * sh - 2, 0, sh - 4), 4, 4, s < 0 ? 0 : 4, 0, 4, 8); const d = x.getImageData(0, 0, 8, 8).data; let a = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; n++; } if (n > 12) skin = '#' + a.map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join(''); } catch (e) { skin = ''; } patch = mouthPatch(Math.min(w, tall * 0.6) * 0.2 * (p.mw || 1), skin); doll.add(patch); }
    const bend = (x, y, q, g, P) => { // ছবির একেকটা বিন্দু কোথায় যাবে
      const v = y / tall, hip = 0.44, leg = Math.max(0, 1 - v / hip); let X = x, Y = y; const side = B3.smooth(x / (w * 0.2) + 0.5) * 2 - 1, sw = S(P) * side; X += sw * 0.09 * tall * leg * g; Y += Math.max(0, C(P) * side) * 0.055 * tall * leg * g; const up = Math.max(0, v - hip) / (1 - hip), sit = cl(-q.y / 0.35, 0, 1); Y -= Math.min(y, hip * tall) * 0.5 * sit; X -= (q.sz * 0.55 + (q.lo - q.ro) * 0.04) * up * up * tall * 0.5; const hd = B3.smooth((v - 0.72) / 0.12), cy = 0.74 * tall; X -= (q.hz * 0.6) * Math.max(0, y - cy) * hd - q.hy * 0.03 * tall * hd; Y -= Math.max(0, q.hx + q.sx * 0.5) * 0.06 * tall * hd; Y += Math.max(0, q.rf + q.lf) * 0.012 * tall * up; X += (q.rf - q.lf) * 0.008 * tall * up; return [X, Y]; };
    U.apply = (q, f, l, t, ph = 0) => {
      const lp = lipsOf(l), g = q.g || 0, P = (q.ph || 0) * 2 * PI, A = geo.attributes.position.array, par = root.parent && root.parent.parent, yaw = par ? Math.atan2(S(par.rotation.y), C(par.rotation.y)) : 0, fl = (p.flip ? -1 : 1) * (yaw < -0.6 ? -1 : 1), br = 1 + S(t * 1.8 + ph * 6) * 0.007;
      if (gif) { const x = t % m.dur; let i = m.frames.findIndex((k) => x < k.end); if (i < 0) i = m.frames.length - 1; if (i !== last) { last = i; const c = cv.getContext('2d'); c.clearRect(0, 0, m.w, m.h); c.drawImage(m.frames[i].bmp, 0, 0); tex.needsUpdate = true; } }
      for (let i = 0; i < base.length; i += 3) { const r = bend(base[i], base[i + 1], q, g, P); A[i] = r[0]; A[i + 1] = r[1]; } geo.attributes.position.needsUpdate = true;
      doll.rotation.set(q.rx, -yaw, (q.rz + S(P) * 0.035 * g + S(t * 0.8 + ph * 7) * 0.008) * fl); doll.scale.set(fl, br * (1 + lp.o * lp.on * 0.006), 1); doll.position.set(0, Math.max(0, q.y) * tall / TALL + Math.abs(S(P)) * 0.03 * tall * g, 0); // ছবি সবসময় সামনে মুখ করে, নইলে পাশ থেকে সরু দেখাত
      if (patch) { const r = bend((mxx - 0.5) * w, (1 - myy) * tall, q, g, P); patch.position.set(r[0], r[1], 0.012); patch.rotation.z = q.hz * 0.6; patch.userData.draw(openOf(f, lp), lp, f.s); }
    };
    U.info = { rig: false, lips: patch ? 'draw' : 'none', clips: 0 }; U.headY = tall; U.leg = 1; U.size = 1; U.stride = 1; return root;
  }, K1 = Object.assign(document.createElement('canvas'), { width: 8, height: 8 });

  B3.buildUploaded = (par) => {
    const p = { ...B3.CHAR_DEF, ...par }, m = B3.media(p.src); let r;
    if (m) r = m.scene && !m.doll ? buildModel(p, m) : buildImage(p, m); else { r = new T3.Group(); const h = TALL * (p.height || 1), q = B3.K.cap(0.2 * h, h * 0.55, '#8fb3a6', 14).at(0, h / 2, 0); q.userData.wait = true; r.add(q); r.userData.apply = () => { }; r.userData.headY = h; r.userData.size = 1; r.userData.leg = 1; }
    r.userData.seed = B3.charSeed(par); r.userData.apply({ ...B3.POSE0 }, { ...B3.FACE0 }, 0, 0); return r;
  };
  const bn = (v, a, b) => ({ v, n: [a, b] });
  // "সাজ" এ কী কী বদলানো যাবে
  B3.upFields = (p) => { const m = B3.media(p.src), model = m && m.scene && !m.doll, clips = (model && m.clips) || []; return [
    { k: 'height', t: 'num', n: ['উচ্চতা', 'Height'], min: 0.12, max: 2.2, step: 0.01 }, { k: 'years', t: 'num', n: ['বয়স (গলার জন্য)', 'Age (for the voice)'], min: 2, max: 100, step: 1, d: 30 }, { k: 'lash', t: 'bool', n: ['মেয়ে বা নারীর গলা', 'Female voice'] },
    ...(model ? [{ k: 'turn', t: 'select', n: ['কোন দিকে মুখ', 'Facing'], d: '0', o: [bn('0', 'যেমন আছে', 'As it is'), bn('90', '৯০° ঘোরান', 'Turn 90°'), bn('180', 'উল্টো দিকে', 'Turn 180°'), bn('270', '২৭০° ঘোরান', 'Turn 270°')] }, clips.length && { k: 'motion', t: 'select', n: ['নড়াচড়া', 'Movement'], d: 'studio', o: [bn('studio', 'স্টুডিওর সব কাজ', 'All studio actions'), bn('own', 'ফাইলের নিজের অ্যানিমেশন', "The file's own animation")] }, clips.length > 1 && { k: 'clip', t: 'select', n: ['দাঁড়িয়ে থাকার অ্যানিমেশন', 'Idle animation'], d: 'auto', o: [bn('auto', 'নিজে বাছুক', 'Automatic'), ...clips.map((c, i) => ({ v: String(i), n: c.name || String(i + 1) }))] }].filter(Boolean) : [{ k: 'flip', t: 'bool', n: ['উল্টো দিকে ফেরান', 'Mirror'] }]),
    { g: ['ঠোঁট', 'Lips'] }, { k: 'mouth', t: 'select', n: ['কথা বলার মুখ', 'Talking mouth'], d: 'auto', o: [bn('auto', 'নিজে বসুক', 'Automatic'), bn('off', 'লাগবে না', 'Off')] }, { k: 'my', t: 'num', n: ['মুখ উপরে-নিচে', 'Mouth up-down'], min: -1, max: 0.65, step: 0.01, d: 0 }, { k: 'mx', t: 'num', n: ['মুখ ডানে-বাঁয়ে', 'Mouth left-right'], min: -0.9, max: 0.9, step: 0.01, d: 0 }, { k: 'mw', t: 'num', n: ['মুখের মাপ', 'Mouth size'], min: 0.3, max: 3, step: 0.05, d: 1 },
    { g: ['স্বভাব', 'Habit'] }, B3.CHAR_FIELDS.find((f) => f.k === 'habit')]; };
  B3.newUpChar = (a, x = 0, z = 0) => ({ ...B3.newChar('farmer', x, z), type: 'up', name: a.name.replace(/\.[^.]+$/, '').slice(0, 40), p: { ...B3.clone(B3.CHAR_DEF), habit: 'auto', src: a.id, up: a.kind, ...(B3.LIB && B3.LIB.credit(a.id) ? { credit: B3.LIB.credit(a.id) } : {}) } });
})(window.B3);
