/* real/draw.js: timeline এর একটা মুহূর্তের ছবি আঁকা। প্রিভিউ আর ফাইল বানানো দুটোই এটাই ডাকে, তাই যা দেখা যায় তা-ই বেরোয়।
   ছবি শুধু সময় (t) থেকে হিসাব হয়, তাই একই মুহূর্ত সবসময় একই রকম।
   get(clip, srcT) দেয় { el, w, h } বা null (এখনো তৈরি নয় বা ফাইল নেই) */
(function (B3) {
  'use strict';
  const R = B3.real, C = B3.clamp, S = B3.smooth, D = R.draw = {};
  const canFilter = (() => { try { return 'filter' in document.createElement('canvas').getContext('2d'); } catch (_) { return false; } })(); D.canFilter = canFilter;
  const css = (g) => [g.exp && `brightness(${g.exp})`, g.con && `contrast(${g.con})`, g.sat !== undefined && `saturate(${g.sat})`, g.sep && `sepia(${g.sep})`, g.hue && `hue-rotate(${g.hue}deg)`].filter(Boolean).join(' ') || 'none';
  // দুই সাজ একসাথে: গুণ, আর যেটা নেই সেটা অন্যটার
  D.mix = (a, b) => { const o = { ...a, ...b }; for (const k of ['exp', 'con', 'sat']) if (a[k] !== undefined && b[k] !== undefined) o[k] = a[k] * b[k]; for (const k of ['vig', 'grain', 'sep']) if (a[k] && b[k]) o[k] = Math.max(a[k], b[k]); return o; };
  D.gradeOf = (p) => D.mix((R.LOOKS[p.look.id] || R.LOOKS.none).g, p.look.g);

  // দানা: আগে থেকে বানানো ৪টা টালি, সময় ধরে বদলায়
  let noise = null; const grains = () => { if (noise) return noise; const r = B3.rng(77); noise = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'), d = x.createImageData(192, 192); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; }); return noise; };
  const over = (x, w, h, g, t) => {
    if (g.tint && g.ta) { x.save(); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = Math.min(1, g.ta * 2); x.fillStyle = g.tint; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = g.ta * 0.35; x.fillRect(0, 0, w, h); x.restore(); }
    if (g.vig) { const q = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, `rgba(0,0,0,${g.vig * 0.85})`); x.fillStyle = q; x.fillRect(0, 0, w, h); }
    if (g.grain) { const n = Math.floor(t * 14), c = grains()[n % 4], k = Math.max(1, h / 720), ox = (n * 53) % 192, oy = (n * 97) % 192; x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = g.grain * 0.32; x.scale(k, k); x.fillStyle = x.createPattern(c, 'repeat'); x.translate(-ox, -oy); x.fillRect(0, 0, w / k + 192, h / k + 192); x.restore(); }
  };

  // ক্যামেরার চলা: k ০ থেকে ১; ফেরত বড় করা আর সরানো (ফ্রেমের ভাগে)
  D.cam = (move, amt, k, t) => {
    const a = amt * 0.42, e = k; switch (move) {
      case 'in': return [1 + a * e, 0, 0]; case 'out': return [1 + a * (1 - e), 0, 0]; case 'panl': return [1 + a, (0.5 - e) * -a, 0]; case 'panr': return [1 + a, (0.5 - e) * a, 0]; case 'up': return [1 + a, 0, (0.5 - e) * -a]; case 'down': return [1 + a, 0, (0.5 - e) * a];
      case 'track': return [1 + a * 0.9 + a * 0.2 * e, (0.5 - e) * a * 0.9, 0]; case 'hand': { const b = a * 0.12; return [1 + a * 0.3, b * (Math.sin(t * 1.7) + 0.6 * Math.sin(t * 3.1 + 1)), b * (Math.sin(t * 1.3 + 2) + 0.5 * Math.sin(t * 2.7))]; }
    } return [1, 0, 0];
  };
  // একটা ছবি বা ভিডিওর ফ্রেম জায়গামতো
  const pic = (x, w, h, c, t, m, g) => {
    if (c.kind === 'color' || !m) { x.fillStyle = c.kind === 'color' && (!c.scene || /^(in|out)tro$/.test(c.scene)) ? c.color : '#14181d'; x.fillRect(0, 0, w, h); return; }
    const k = C((t - c.start) / c.dur, 0, 1), [s, dx, dy] = D.cam(c.move, c.amt, k, t), cover = Math.max(w / m.w, h / m.h), fit = c.fit === 'cover' ? cover : Math.min(w / m.w, h / m.h), z = fit * c.z * s, W = m.w * z, H = m.h * z;
    // ক্যামেরা চলতে গিয়ে কিনারা যেন বেরিয়ে না পড়ে
    let cx = w / 2 + (c.x + dx) * w, cy = h / 2 + (c.y + dy) * h; if (c.fit === 'cover' && c.z >= 1) { cx = C(cx, w - W / 2, W / 2); cy = C(cy, h - H / 2, H / 2); }
    x.save(); if (canFilter) x.filter = css(g); if (c.fit === 'blur') { const b = cover * 1.12; x.save(); if (canFilter) x.filter = (css(g) === 'none' ? '' : css(g) + ' ') + `blur(${Math.round(h / 28)}px) brightness(0.6)`; x.drawImage(m.el, w / 2 - m.w * b / 2, h / 2 - m.h * b / 2, m.w * b, m.h * b); x.restore(); }
    x.imageSmoothingQuality = 'high'; x.drawImage(m.el, cx - W / 2, cy - H / 2, W, H); x.restore();
  };
  let tmp = null; const layer = (w, h) => { if (!tmp) tmp = document.createElement('canvas'); if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; } const x = tmp.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h); return x; };

  /* ---------- দৃশ্য বদল: আগের ছবির (prev) উপর নতুনটা, k ০ থেকে ১ ---------- */
  const trans = (x, w, h, kind, k, A, B) => {
    const e = S(k); switch (kind) {
      case 'cross': A(x); x.save(); x.globalAlpha *= e; B(x); x.restore(); return;
      case 'black': case 'white': k < 0.5 ? A(x) : B(x); x.save(); x.globalAlpha *= 1 - Math.abs(k * 2 - 1); x.fillStyle = kind === 'black' ? '#000' : '#fff'; x.fillRect(0, 0, w, h); x.restore(); return;
      case 'wipe': A(x); x.save(); x.beginPath(); x.rect(0, 0, w * e, h); x.clip(); B(x); x.restore(); return;
      case 'slide': x.save(); x.translate(-w * e, 0); A(x); x.restore(); x.save(); x.translate(w * (1 - e), 0); B(x); x.restore(); return;
      case 'zoom': x.save(); x.translate(w / 2, h / 2); x.scale(1 + e * 0.5, 1 + e * 0.5); x.translate(-w / 2, -h / 2); A(x); x.restore(); x.save(); x.globalAlpha *= e; B(x); x.restore(); return;
      case 'blur': { const b = Math.sin(k * Math.PI) * h / 30; (k < 0.5 ? A : B)(x); if (canFilter && b > 0.5) { const l = layer(w, h); l.drawImage(x.canvas, 0, 0); x.save(); x.filter = `blur(${b}px)`; x.drawImage(tmp, 0, 0); x.restore(); } return; }
    } B(x);
  };

  /* ---------- লেখা ---------- */
  const text = (x, w, h, c, t) => {
    if (!c.text.trim()) return; const k = t - c.start, a = Math.min(S(k / 0.6), S((c.start + c.dur - t) / 0.5)), u = Math.min(w, h * 1.3), F = B3.SUB_FONTS[c.font] || B3.SUB_FONTS.serif, big = { title: 0.085, lower: 0.042, quote: 0.056, date: 0.036, credit: 0.044 }[c.st], f = u * big * c.size * (h > w ? 1.15 : 1);
    x.save(); x.font = `${F.w} ${f}px "${F.f}", "Hind Siliguri", sans-serif`; x.textBaseline = 'middle'; x.fillStyle = c.color; x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = f * 0.35; const L = B3.wrapText(x, c.text, w * (c.st === 'lower' ? 0.62 : 0.8)), lh = f * 1.42, H = L.length * lh; x.globalAlpha = a;
    if (c.st === 'lower') { const y = (c.y ?? 0.8) * h, W = Math.max(...L.map((l) => x.measureText(l).width)), px = w * 0.06; x.textAlign = 'left'; x.shadowColor = 'transparent'; x.fillStyle = 'rgba(8,12,16,.72)'; x.fillRect(px, y - H / 2 - f * 0.35, (W + f * 1.6) * S(k / 0.5), H + f * 0.7); x.fillStyle = '#e7b04b'; x.fillRect(px, y - H / 2 - f * 0.35, f * 0.16, H + f * 0.7); x.fillStyle = c.color; L.forEach((l, i) => x.fillText(l, px + f * 0.8, y - H / 2 + lh * (i + 0.5))); }
    else if (c.st === 'date') { const y = (c.y ?? 0.12) * h; x.textAlign = 'left'; const n = Math.ceil(k * 16); let at = 0; L.forEach((l, i) => { const G = B3.graphemes(l), s = G.slice(0, Math.max(0, n - at)).join(''); at += G.length; x.fillText(s, w * 0.06, y + lh * i); }); }
    else if (c.st === 'credit') { x.textAlign = 'center'; const q = C(k / c.dur, 0, 1), y = h + f - (H + h + f * 2) * q; x.globalAlpha = 1; L.forEach((l, i) => x.fillText(l, w / 2, y + lh * (i + 0.5))); }
    else { const y = (c.y ?? (c.st === 'quote' ? 0.5 : 0.46)) * h + (1 - S(k / 0.9)) * f * 0.4; x.textAlign = 'center'; if (c.st === 'quote') { x.fillStyle = 'rgba(0,0,0,.35)'; x.shadowColor = 'transparent'; x.fillRect(0, y - H / 2 - f, w, H + f * 2); x.fillStyle = c.color; } L.forEach((l, i) => x.fillText(l, w / 2, y - H / 2 + lh * (i + 0.5))); } x.restore();
  };

  const at = (L, t) => { let c = null; for (const q of L) if (t >= q.start && t < q.start + q.dur) c = q; return c; };
  // কোন কোন ক্লিপের ছবি লাগবে এই মুহূর্তে: [[ক্লিপ, ফাইলের কত সেকেন্ডে]]
  D.srcT = (c, t) => Math.max(0, (c.off || 0) + C(t - c.start, 0, c.dur) * (c.speed || 1));
  D.need = (p, t) => { const out = []; for (const k of p.tl.tracks) { if (k.type !== 'video' || k.off) continue; const L = p.tl.clips.filter((c) => c.trk === k.id), c = at(L, t); if (!c) continue; out.push([c, D.srcT(c, t)]); const a = D.prev(L, c, t); if (a) out.push([a, D.srcT(a, t)]); } return out.filter(([c]) => c.kind !== 'color' && c.src); };
  D.prev = (L, c, t) => (c.trans !== 'cut' && t - c.start < c.td ? L.filter((q) => q !== c && q.start < c.start && c.start - (q.start + q.dur) < 0.06).pop() || null : null);

  D.frame = (x, w, h, p, t, get) => {
    const g = D.gradeOf(p); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.filter = 'none'; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (const k of p.tl.tracks) {
      if (k.type !== 'video' || k.off) continue; const L = p.tl.clips.filter((c) => c.trk === k.id), c = at(L, t); if (!c) continue; const one = (q) => (y) => { const m = q.kind === 'color' ? null : get(q, D.srcT(q, t)), gg = D.mix(g, q.look), r = y.globalAlpha; y.globalAlpha = r * q.op; pic(y, w, h, q, t, m, gg); if (q.look.tint || q.look.vig || q.look.grain) over(y, w, h, { ...q.look }, t); y.globalAlpha = r; };
      const a = D.prev(L, c, t), kk = C((t - c.start) / c.td, 0, 1); if (c.trans !== 'cut' && kk < 1) trans(x, w, h, c.trans, kk, a ? one(a) : (y) => { if (L[0] === c || k !== p.tl.tracks[0]) return; y.fillStyle = '#000'; y.fillRect(0, 0, w, h); }, one(c)); else one(c)(x);
    }
    over(x, w, h, g, t); if (p.look.bars && w > h) { const b = Math.max(0, (h - w / 2.39) / 2); x.fillStyle = '#000'; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); }
    const cues = []; for (const k of p.tl.tracks) { if (k.off) continue; if (k.type === 'text') { for (const c of p.tl.clips) if (c.trk === k.id && t >= c.start && t < c.start + c.dur) text(x, w, h, c, t); } else if (k.type === 'sub') for (const c of p.tl.clips) if (c.trk === k.id && t >= c.start && t < c.start + c.dur) cues.push({ start: c.start, dur: c.dur, text: c.text, en: c.en }); }
    if (cues.length) B3.drawSubs(x, { dur: 1e6, cine: p.look.bars, objs: [{ says: cues }] }, t, w, h, p.sub); x.restore();
  };
  D.fonts = async (p) => { const need = new Set([B3.SUB_FONTS.hind, B3.SUB_FONTS[B3.subStyle(p.sub).font], ...p.tl.clips.filter((c) => c.kind === 'text').map((c) => B3.SUB_FONTS[c.font] || B3.SUB_FONTS.serif)]); await Promise.all([...need].flatMap((f) => ['বাংলা', 'abc'].map((s) => document.fonts.load(`${f.w} 20px "${f.f}"`, s)))).catch(() => { }); };
  // SRT ও VTT: subs.js এর গঠনে সাজিয়ে দেওয়া
  D.subProject = (p) => ({ aspect: p.aspect, sub: p.sub, scenes: [{ dur: Math.max(0.1, R.dur(p)), objs: [{ name: '', says: p.tl.clips.filter((c) => c.kind === 'sub').map((c) => ({ start: c.start, dur: c.dur, text: c.text, en: c.en })) }] }] });
})(window.B3);
