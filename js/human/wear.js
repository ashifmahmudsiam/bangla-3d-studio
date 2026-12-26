/* human/wear.js: আসল মানুষের চুল, দাড়ি, ভ্রু, পোশাক, জুতা।
   H.wear(p) বলে দেয় কোন কোন ফাইল লাগবে আর কোনটা কোন রঙে; দেশি পোশাক (পাঞ্জাবি, শাড়ি, লুঙ্গি, হিজাব...) ফাইল থেকে নয়, শরীরের মাপ থেকে এখানেই সেলাই হয় (sew.js)। */
(function (B3) {
  'use strict';
  const T3 = THREE, H = B3.Human, C = (c) => new T3.Color(c);
  const HAIR = { short: 'h_short', side: 'h_slick', spiky: 'h_crop', curly: 'h_afro', long: 'h_straight', wavy: 'h_long', bob: 'h_braid', pony: 'h_pony', bun: 'h_bun', braids: 'h_two' };
  const age = (p) => B3.yearsOf(p), grey = (p) => { const y = age(p), c = C(p.hairColor || '#17120f'); return p.dye ? c : c.lerp(C('#d9d6d0'), B3.smooth((y - 44) / 30)); };
  // চুলের মতো পাতলা জিনিস: ধারের আধা-স্বচ্ছ অংশ কেটে, পেছন দিকও দেখা যায়
  const strand = (id, col, o = {}) => (p) => { const tx = H.file(id + '.webp'); return new T3.MeshPhysicalMaterial({ map: tx, color: C(col(p)).multiplyScalar(2.1).addScalar(0.012), alphaTest: 0.2, alphaToCoverage: true, side: T3.DoubleSide, roughness: 0.52, sheen: 0.4, sheenRoughness: 0.35, sheenColor: C(col(p)).lerp(C('#ffffff'), 0.25), specularIntensity: 0.45, ...o }); };
  H.dyed = (id, col, o = {}) => () => new T3.MeshStandardMaterial({ map: H.file(id + '.webp'), bumpMap: H.file(id + '.webp'), bumpScale: 0.8, color: H.tint(id + '_', col).multiplyScalar(o.k || 1.5), roughness: o.rough || 0.85, side: T3.DoubleSide });
  const plain = (id, o = {}) => () => new T3.MeshStandardMaterial({ map: H.file(id + '.webp'), roughness: 0.75, side: T3.DoubleSide, alphaTest: 0.4, ...o });
  const trim = (Q) => { let t = -9; for (let i = 1; i < Q.length; i += 3) t = Math.max(t, Q[i]); for (let i = 1; i < Q.length; i += 3) { const d = t - Q[i]; if (d > 0.26) Q[i] = t - 0.26 - (d - 0.26) * 0.07; } }; // লম্বা গোঁফ ছেঁটে ছোট
  H.wear = (p) => {
    const L = [], f = H.fem(p), y = age(p), cover = ['hijab', 'pagri'].includes(p.head) || p.top === 'borka', add = (id, look, o = {}) => L.push({ id, look, ...o });
    const seed = B3.charSeed(p), brow = f ? (seed > 0.5 ? 'w_f' : 'w_f2') : seed > 0.5 ? 'w_m' : 'w_m2'; add(brow, strand(brow, (q) => (q.browColor && q.browColor !== '#17120f' ? q.browColor : grey(q)), { alphaTest: 0, alphaToCoverage: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { face: 1 });
    const hid = HAIR[p.hair] || (/^h_/.test(p.hair) && p.hair); if (!cover && hid) { let id = hid; if (!f && p.hair === 'short') id = ['h_short', 'h_soft', 'h_crop'][Math.floor(seed * 3)]; add(id, strand(id, grey), { hide: false }); }
    if (!f && y > 14) { const b = { mustache: ['b_must'], short: ['b_full'], full: ['b_full'], goatee: ['b_full'], long: ['b_full'] }[p.beard] || []; for (const id of b) add(id, strand(id, grey), { face: 1, hide: false, ...(id === 'b_must' && { shape: trim }) }); }
    const sew = H.sewn ? H.sewn(p, add, plain) : null;
    return { things: L, lift: sew && sew.lift, files: [...new Set(L.flatMap((t) => [t.id + '.bin', (t.tex || t.id) + '.webp']))], sew };
  };
})(window.B3);
