/* human/real.js: আসল মানুষের মতো বানানো আনা মডেলের (GLB, glTF, VRM) সূক্ষ্ম মুখ আর আঙুল।
   B3.realFace(o): ফাইলে ARKit এর মতো মুখের নড়া (eyeBlinkLeft, jawOpen, mouthSmileLeft...) থাকলে চালক দেয়, না থাকলে null।
     স্টুডিওর মুখের ঘর (B3.FACE0) আর ঠোঁটের আকার (js/lips.js: o হাঁ, w গোল-চওড়া, c বন্ধ, f দাঁতে ঠোঁট) থেকে প্রতিটার ওজন; viseme_* থাকলে কথা ওগুলো দিয়ে।
   B3.realHands(R, rest): আঙুলের হাড় থাকলে মুঠো, খোলা, আঙুল তোলা। কোন দিকে ভাঁজ হবে তা হাড়ের জায়গা থেকে মাপা, নাম বা অক্ষ থেকে আন্দাজ নয়।
   উপরে upchar.js, নিচে কিছু নেই; সব শুধু মান থেকে হিসাব, তাই দেখা আর ভিডিও একই। */
(function (B3) {
  'use strict';
  const T3 = THREE, V = T3.Vector3, Q = T3.Quaternion, cl = B3.clamp;

  /* ---------- মুখ ---------- */
  const ARKIT = 'eyeBlink* eyeLookDown* eyeLookIn* eyeLookOut* eyeLookUp* eyeSquint* eyeWide* jawForward jawLeft jawRight jawOpen mouthClose mouthFunnel mouthPucker mouthLeft mouthRight mouthSmile* mouthFrown* mouthDimple* mouthStretch* mouthRollLower mouthRollUpper mouthShrugLower mouthShrugUpper mouthPress* mouthLowerDown* mouthUpperUp* browDown* browInnerUp browOuterUp* cheekPuff cheekSquint* noseSneer* tongueOut'.split(' ').flatMap((n) => (n.endsWith('*') ? [n.slice(0, -1) + 'Left', n.slice(0, -1) + 'Right'] : [n]));
  const VIS = 'sil PP FF TH DD kk CH SS nn RR aa E I O U'.split(' '), flat = (s) => s.toLowerCase().replace(/[^a-z]/g, ''), KEY = new Map(ARKIT.map((n) => [flat(n), n])); for (const n of ARKIT) { const m = /^(.*)(Left|Right)$/.exec(n); if (m && !/^(jaw|mouth)$/.test(m[1])) { KEY.set(flat(m[1] + m[2][0]), n); KEY.set(flat(m[2] + m[1]), n); } }
  const VK = new Map(VIS.map((v) => ['viseme' + v.toLowerCase(), 'viseme_' + v]));
  B3.ARKIT = ARKIT;
  // ফাইলের নাম -> [ARKit নাম]; পাশ না লেখা থাকলে (mouthSmile) দুই পাশই
  const keyOf = (name) => { const s = flat(name.replace(/^.*(blendshape\d*|bs|head|face)[._:]/i, '')); if (KEY.has(s)) return [KEY.get(s)]; if (VK.has(s)) return [VK.get(s)]; const both = [s + 'left', s + 'right']; return both.every((b) => KEY.has(b)) ? [s === 'jaw' || s === 'mouth' ? '' : KEY.get(both[0]), KEY.get(both[1])].filter(Boolean) : []; };
  B3.realFace = (o) => {
    const M = new Map(); o.traverse((m) => { if (!m.isMesh || !m.morphTargetDictionary || !m.morphTargetInfluences) return; for (const [n, i] of Object.entries(m.morphTargetDictionary)) { const L = keyOf(n); for (const k of L) { if (!M.has(k)) M.set(k, []); M.get(k).push([m, i, L.length > 1 ? 0.5 : 1]); } } });
    const has = (n) => M.has(n), ark = ARKIT.filter(has).length; if (ark < 12 || !has('jawOpen')) return null;
    const speak = ['aa', 'O', 'U', 'E', 'I'].every((v) => has('viseme_' + v)), W = {}, zero = [...M.keys()];
    const api = { n: ark, speak, look: has('eyeLookOutLeft'), W, has };
    // f: মুখের ভাব, lid: পলক, lp: কথার আকার, op: এখন কতটা হাঁ
    api.set = (f, lid, lp, op) => {
      for (const k of zero) W[k] = 0; const on = lp.on || 0, a = (k, v) => { if (k in W) W[k] += v; }, two = (k, v) => { a(k + 'Left', v); a(k + 'Right', v); }, pos = (x) => cl(x || 0, 0, 1);
      const smile = pos((f.s - 0.2) / 0.8), sad = pos(-f.s), up = pos(f.by), low = pos(-f.by), mad = pos(f.ba), grief = pos(-f.ba), ma = cl(f.ma || 0, -1, 1), hush = 1 - 0.5 * on;
      a('eyeBlinkLeft', 1 - pos(f.eo) * lid * (1 - pos(f.wl))); a('eyeBlinkRight', 1 - pos(f.eo) * lid * (1 - pos(f.wk))); two('eyeWide', pos((f.eo - 1) / 0.25) * lid); two('eyeSquint', 0.45 * smile + 0.35 * mad);
      const x = cl(f.lx, -1, 1), y = cl(f.ly, -1, 1); a('eyeLookOutLeft', pos(x)); a('eyeLookInRight', pos(x)); a('eyeLookInLeft', pos(-x)); a('eyeLookOutRight', pos(-x)); two('eyeLookUp', pos(y)); two('eyeLookDown', pos(-y));
      a('browInnerUp', 0.65 * up + 0.8 * grief); two('browOuterUp', 0.75 * up); two('browDown', 0.9 * mad + 0.5 * low); two('noseSneer', 0.35 * mad + 0.35 * pos(f.ul) * hush); two('cheekSquint', 0.5 * smile);
      two('mouthSmile', 0.8 * smile * hush); two('mouthFrown', 0.85 * sad * hush); a(ma > 0 ? 'mouthLeft' : 'mouthRight', 0.6 * Math.abs(ma) * hush); a(ma > 0 ? 'mouthSmileLeft' : 'mouthSmileRight', 0.35 * Math.abs(ma) * hush);
      two('mouthUpperUp', 0.7 * pos(f.ul) * hush); two('mouthLowerDown', 0.7 * pos(f.ll) * hush); two('mouthPress', 0.7 * pos(f.pr) * hush); a('mouthFunnel', 0.7 * pos(f.fn) * hush); a('mouthPucker', 0.7 * pos(-f.mw) * hush); two('mouthStretch', 0.6 * pos(f.mw) * hush);
      const w = (lp.w || 0) * on, round = pos(-w), wide = pos(w), shut = pos(lp.c) * on, bite = pos(lp.f) * on;
      if (speak && on) { a('jawOpen', op * (1 - on) * 0.7); a('viseme_aa', op * (1 - round) * (1 - 0.6 * wide) * on); a('viseme_O', op * round * on); a('viseme_U', round * 0.75 * (1 - op) * on); a('viseme_I', wide * 0.6 * (1 - op) * on); a('viseme_E', wide * op * 0.8 * on); a('viseme_PP', shut); a('viseme_FF', bite); }
      else { a('jawOpen', op * 0.7); a('mouthPucker', 0.6 * round); a('mouthFunnel', 0.55 * round * op); two('mouthStretch', 0.35 * wide); two('mouthSmile', 0.18 * wide); two('mouthPress', 0.45 * shut); a('mouthRollLower', 0.3 * shut + 0.6 * bite); a('mouthRollUpper', 0.3 * shut); two('mouthUpperUp', 0.25 * bite); }
      for (const [k, L] of M) { const v = cl(W[k], 0, 1); W[k] = v; for (const q of L) q[0].morphTargetInfluences[q[1]] = 0; } for (const [k, L] of M) for (const q of L) q[0].morphTargetInfluences[q[1]] += W[k] * q[2]; // এক নাম দুই পাশের হলে গড়
      return W;
    };
    return api;
  };

  /* চোখের হাড়: চোখ সত্যিই ঘোরে। rest(b) = বসানোর সময় হাড়টা শরীরের ঘরে কোন দিকে ঘোরা */
  B3.realEyes = (o, rest) => {
    const E = []; o.traverse((b) => { if (!b.isBone || !/eye/i.test(b.name) || /lid|brow|lash|target|ctrl|_end|look/i.test(b.name) || E.length > 1) return; const p = b.parent ? rest(b.parent) : new Q(); E.push([b, b.quaternion.clone(), p, p.clone().invert()]); }); if (E.length !== 2) return null;
    const d = new Q(), e = new T3.Euler(); return (x, y) => { d.setFromEuler(e.set(-cl(y, -1, 1) * 0.3, cl(x, -1, 1) * 0.42, 0, 'YXZ')); for (const [b, q0, p, pi] of E) b.quaternion.copy(pi).multiply(d).multiply(p).multiply(q0); };
  };

  /* ---------- আঙুল ---------- */
  const FING = [['thumb', /thumb/i], ['index', /index|point/i], ['middle', /middle|mid(?![a-z])/i], ['ring', /ring/i], ['pinky', /pinky|little|small/i]];
  B3.realHands = (R, rest) => {
    const out = {}; for (const x of 'LR') {
      const hand = R['hand' + x]; if (!hand) continue; const G = {}, num = {}; hand.traverse((b) => { if (b === hand || !b.isBone || /metacarp|_end$|nub|twist/i.test(b.name)) return; const n = FING.find(([, r]) => r.test(b.name)); if (n) { (G[n[0]] = G[n[0]] || []).push(b); return; } const m = /fing(?:er)?[_ .-]?(\d)/i.exec(b.name); if (m) (num[m[1]] = num[m[1]] || []).push(b); });
      const ns = Object.keys(num).sort(); if (!G.index && ns.length === 5) ns.forEach((k, i) => { G[FING[i][0]] = num[k]; }); // finger0..4 বা finger1..5: প্রথমটা বুড়ো আঙুল
      const at = (b) => b.getWorldPosition(new V()), four = ['index', 'middle', 'ring', 'pinky'].filter((k) => G[k] && G[k].length > 1); if (four.length < 2) continue;
      const root = rest.frame.clone().invert(), P = (b) => at(b).applyMatrix4(root), d = new V(); for (const k of four) d.add(P(G[k][G[k].length - 1]).sub(P(G[k][0])).normalize()); d.normalize(); const across = P(G[four[four.length - 1]][0]).sub(P(G[four[0]][0])); across.addScaledVector(d, -across.dot(d)).normalize();
      const palm = d.clone().cross(across).multiplyScalar(x === 'L' ? -1 : 1), axis = d.clone().cross(palm).normalize(), J = [], put = (k, ax, amt) => G[k].slice(0, 3).forEach((b, i) => { const p = rest(b.parent); J.push({ b, q0: b.quaternion.clone(), p, pi: p.clone().invert(), ax, a: amt[i], k }); });
      for (const k of four) put(k, axis, [1.2, 1.55, 1]); if (G.thumb && G.thumb.length > 1) { const t = P(G.thumb[G.thumb.length - 1]).sub(P(G.thumb[0])).normalize(), to = across.clone().multiplyScalar(0.75).addScaledVector(palm, 0.6).normalize(); put('thumb', t.cross(to).normalize(), [0.45, 0.6, 0.7]); }
      const q = new Q(), ORD = { index: 0, middle: 0.04, ring: 0.09, pinky: 0.13, thumb: 0 };
      out[x] = { palm, J, set: (c, p) => { const f = c < 0 ? 0.16 + 0.16 * Math.max(-1, c) : 0.16 + 0.84 * Math.min(1, c); for (const j of J) { const u = j.k === 'index' ? f + (0.02 - f) * p : j.k === 'thumb' ? f + (0.7 - f) * p * 0.8 : f + (0.95 - f) * p; j.b.quaternion.copy(j.pi).multiply(q.setFromAxisAngle(j.ax, j.a * cl(u + ORD[j.k] * Math.min(1, u * 3), 0, 1.05))).multiply(j.p).multiply(j.q0); } } };
    }
    return out.L || out.R ? out : null;
  };
})(window.B3);
