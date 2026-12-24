/* real/gen.js: ছবি আর ভিডিও বানানো, আপনার B3 Gateway দিয়ে (js/ai/make.js)। কে কী পারে তা gateway ই বলে; না পারলে দেখানোই হয় না।
   কাউকে পাওয়া না গেলে "নমুনা" ছবি বানানো যায় (R.demo): তার গায়ে বড় করে "নমুনা" লেখা থাকে, আসল AI ছবি বলে চালানো হয় না।
   সব চেষ্টা p.log এ থাকে: কে, কবে, কী বলে, কী পেল */
(function (B3) {
  'use strict';
  const R = B3.real, W = { '16:9': [1344, 768], '9:16': [768, 1344], '1:1': [1024, 1024], '4:5': [896, 1120] };
  R.genSize = (p) => W[p.aspect]; R.vidAspect = (p) => (p.aspect === '4:5' ? '9:16' : p.aspect);
  // { image, edit, video }: এখন কারা পারে
  R.makers = async () => { const [a, b] = [1344, 768], px = a * b, [image, edit, video] = await Promise.all(['image.make', 'image.edit', 'video.make'].map((t) => B3.aiMake.options(t, px))); return { image, edit, video }; };
  R.note = (p, o) => { p.log.push({ at: Date.now(), task: '', by: '', prompt: '', asset: '', scene: '', err: '', ...o }); if (p.log.length > 200) p.log.splice(0, p.log.length - 200); };
  // জমা রাখা ছবি -> canvas (সবচেয়ে বড় দিক side), PNG হয়ে যায় বলে আসল ফাইলের লুকানো তথ্য (জায়গা, ফোন) বাইরে যায় না
  R.canvas = async (id, side = 1024) => { const a = B3.asset(id); if (!a) return null; const m = new R.Media(side), c = { id: 'c', src: id, kind: a.kind === 'rvideo' ? 'video' : 'image' }; try { await m.seek([[c, 0]]); const g = m.get(c); if (!g) return null; const o = document.createElement('canvas'), k = Math.min(1, side / Math.max(g.w, g.h)); o.width = Math.round(g.w * k); o.height = Math.round(g.h * k); o.getContext('2d').drawImage(g.el, 0, 0, o.width, o.height); return o; } finally { m.free(); } };
  // দৃশ্যের জন্য কোন কোন নমুনা ছবি যাবে: আগে মানুষ, পরে জায়গা; সর্বোচ্চ n
  R.refs = (p, s, n = 4) => { const L = []; for (const c of s.cast) { const q = p.cast.find((x) => x.id === c.id); if (q && q.refs[0]) L.push(q.refs[0]); } const pl = p.places.find((x) => x.id === s.place); if (pl && pl.refs[0]) L.push(pl.refs[0]); for (const c of s.cast) { const q = p.cast.find((x) => x.id === c.id); if (q) L.push(...q.refs.slice(1)); } return [...new Set(L)].filter((id) => B3.asset(id)).slice(0, n); };
  const tag = (pid, sid) => `real:${pid}:${sid}`; R.jobOf = (x) => { const m = /^real:([\w-]+):([\w-]+)$/.exec(String(x.thing)); return m && { pid: m[1], scene: m[2] }; };
  const ext = (t) => (t.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('quicktime', 'mov');
  R.put = async (p, s, blob, info) => { const vid = /^video\//.test(blob.type), a = await R.keepFile(blob, `${R.short(s.title || 'scene', 40)}.${ext(blob.type)}`, vid ? 'rvideo' : 'rimage'); if (vid) try { const r = await R.probe(blob); if (r.len) R.lens.set(a.id, r.len); } catch (_) { throw R.oops('codec'); } return a; };
  // ছবি: refs থাকলে আর maker নমুনা নিতে পারলে নমুনা ধরে। o: { pid, opt, kind: 'image' | 'edit', refs, signal, step }
  R.makeImage = async (p, s, o) => { const text = R.prompt(p, s).slice(0, 3900), [width, height] = W[p.aspect], base = { opt: o.opt, name: s.title, thing: tag(o.pid, s.id), signal: o.signal, step: o.step, width, height }; let b; if (o.kind === 'edit') { const pics = (await Promise.all(o.refs.map((id) => R.canvas(id)))).filter(Boolean); if (!pics.length) throw R.oops('empty'); b = await B3.aiMake.edit(o.fix || 'Use the reference pictures for the same people and place. ' + text, pics, base); } else b = await B3.aiMake.image(text, base); return { blob: b, prompt: o.fix || text }; };
  R.makeVideo = async (p, s, o) => { const text = R.videoPrompt(p, s).slice(0, 1900), pics = o.from ? [await R.canvas(o.from, 1280)].filter(Boolean) : []; if (o.from && !pics.length) throw R.oops('empty'); return { blob: await B3.aiMake.video(text, pics, { opt: o.opt, seconds: o.seconds, aspect: R.vidAspect(p), name: s.title, thing: tag(o.pid, s.id), signal: o.signal, step: o.step }), prompt: text }; };

  /* ---------- নমুনা ছবি: এই যন্ত্রেই আঁকা, স্পষ্ট লেখা থাকে যে এটা আসল নয় ---------- */
  const SKY = { dawn: ['#f3b98a', '#8fa6c4'], day: ['#8fc0e8', '#dcecf5'], golden: ['#f2a65a', '#f7dba7'], dusk: ['#2f3f6b', '#c77d6b'], night: ['#0b1430', '#26345c'] };
  R.demo = async (p, s) => {
    const [w, h] = R.ASPECTS[p.aspect], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; let seed = 7; for (const q of s.id) seed = (seed * 31 + q.charCodeAt(0)) >>> 0; const r = B3.rng(seed), sky = SKY[s.time], g = x.createLinearGradient(0, 0, 0, h * 0.75); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); const dark = s.time === 'night' || s.time === 'dusk';
    x.fillStyle = dark ? '#e9e6d0' : '#fff3c9'; x.beginPath(); x.arc(w * (0.2 + r() * 0.6), h * (0.16 + r() * 0.14), Math.min(w, h) * 0.05, 0, 7); x.fill(); for (let i = 0; i < 4; i++) { const y = h * (0.52 + i * 0.1), k = i / 4; x.fillStyle = `hsl(${dark ? 215 : 120},${dark ? 22 : 30}%,${dark ? 22 - i * 4 : 52 - i * 9}%)`; x.beginPath(); x.moveTo(0, h); x.lineTo(0, y); const a = r() * 6, b = 0.03 - k * 0.012; for (let q = 0; q <= 40; q++) x.lineTo(w * q / 40, y + Math.sin(a + q * 0.35) * h * b + Math.sin(a * 2 + q * 0.13) * h * b); x.lineTo(w, h); x.fill(); }
    const n = Math.min(4, s.cast.length), big = { est: 0.14, top: 0.14, wide: 0.3, low: 0.4, med: 0.55, over: 0.6, close: 0.95, xclose: 1.3 }[s.shot] * h; x.fillStyle = dark ? '#0a0f1a' : '#25302b'; for (let i = 0; i < n; i++) { const cx = w * (i + 1) / (n + 1), y = h * 0.93, H = big; x.beginPath(); x.arc(cx, y - H * 0.85, H * 0.11, 0, 7); x.fill(); x.beginPath(); x.roundRect(cx - H * 0.15, y - H * 0.72, H * 0.3, H * 0.9, H * 0.12); x.fill(); }
    await document.fonts.load('700 20px "Hind Siliguri"', 'নমুনা').catch(() => { }); const f = Math.min(w, h) * 0.075; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(w / 2, h * 0.4); x.rotate(-0.12); x.font = `700 ${f * 1.6}px "Hind Siliguri"`; x.fillStyle = 'rgba(255,255,255,.88)'; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = f * 0.1; x.strokeText('নমুনা · DEMO', 0, 0); x.fillText('নমুনা · DEMO', 0, 0); x.restore();
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
  };
  // আগেরবার পাতা বন্ধ হলেও যে কাজের ফল এসেছে
  R.resume = async () => { if (!B3.aiMake || !B3.ai.paired || !B3.aiMake.waiting().some(R.jobOf)) return []; return (await B3.aiMake.resume()).filter(R.jobOf); };
})(window.B3);
