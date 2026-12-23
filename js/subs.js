/* subs.js: সাবটাইটেল ও ক্যাপশনের হিসাব আর আঁকা (পর্দা studio/subs.js)। প্রিভিউ আর ভিডিও দুটোই এখানকার একই drawSubs দিয়ে আঁকে।
   দুই রকম: ১. সংলাপ থেকে নিজে নিজে: টুকরার text / en / ar; subA, subZ = কত সেকেন্ড আগে শুরু, পরে শেষ; noSub = দেখাবে না।
            ২. নিজের ক্যাপশন: দৃশ্যের subs [{ id, start, dur, text, trk }], ট্র্যাক P.sub.tracks [{ id, name, lang, on, st }]; st = শুধু যে সাজ আলাদা।
   সাজ (P.sub): mode bn en both ar off, ar (নিচে আরবিও), size, color, c2 (দ্বিতীয় ভাষা), font, arFont, box, bc, ba, oc, ow, sh, y (null = নিচে), al, anim, hc, split।
   যা নেই তা SUB0 থেকে; পুরোনো ভিডিও আগের মতোই দেখায়। বাংলা কখনো অক্ষর ধরে ভাঙে না (B3.graphemes), আরবি ডান থেকে বাঁয়ে।
   আরবি বা ধর্মীয় লেখা কোডে নিজে থেকে বসাবেন না, মালিক যা লেখেন শুধু তাই। */
(function (B3) {
  'use strict';
  const r2 = (x) => Math.round(x * 100) / 100, RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, LTR = /[A-Za-z\u00c0-\u024f\u0980-\u09ff]/;
  B3.isRTL = (s) => { for (const c of String(s)) { if (RTL.test(c)) return true; if (LTR.test(c)) return false; } return false; };
  B3.SUB_FONTS = { hind: { n: ['হিন্দ শিলিগুড়ি (সাধারণ)', 'Hind Siliguri (plain)'], f: 'Hind Siliguri', w: 600 }, baloo: { n: ['বালু (গোল, ছোটদের)', 'Baloo Da (rounded)'], f: 'Baloo Da 2', w: 600 }, serif: { n: ['নোটো সেরিফ (বইয়ের মতো)', 'Noto Serif (book)'], f: 'Noto Serif Bengali', w: 600 }, atma: { n: ['আত্মা (হাতের লেখা ধাঁচ)', 'Atma (casual)'], f: 'Atma', w: 600 }, galada: { n: ['গালাদা (তুলির টান)', 'Galada (brush)'], f: 'Galada', w: 400 } };
  B3.AR_FONTS = { naskh: { n: ['নাসখ (পরিষ্কার)', 'Naskh (clear)'], f: 'Noto Naskh Arabic', w: 600 }, amiri: { n: ['আমিরি (কিতাবের মতো)', 'Amiri (book)'], f: 'Amiri', w: 700 } };
  B3.SUB_ANIMS = { none: ['সরাসরি', 'None'], fade: ['ধীরে আসা', 'Fade'], up: ['নিচ থেকে', 'Rise'], pop: ['লাফিয়ে', 'Pop'], type: ['টাইপ হওয়া', 'Typewriter'], word: ['শব্দ ধরে রং (কারাওকে)', 'Word highlight (karaoke)'] };
  B3.SUB_LANGS = { bn: ['বাংলা', 'Bangla'], en: ['ইংরেজি', 'English'], ar: ['আরবি', 'Arabic'], xx: ['অন্য', 'Other'] };
  const SUB0 = B3.SUB0 = { mode: 'bn', ar: false, size: 1, color: '#ffffff', c2: '#ffe9a8', font: 'hind', arFont: 'naskh', box: true, bc: '#08100d', ba: 0.66, oc: '#000000', ow: 1, sh: 0, y: null, al: 'center', anim: 'none', hc: '#ffd23f', split: false };
  // তৈরি সাজ
  const P0 = { color: '#ffffff', c2: '#ffe9a8', font: 'hind', box: true, bc: '#08100d', ba: 0.66, oc: '#000000', ow: 1, sh: 0, y: null, al: 'center', anim: 'none', split: false, size: 1 };
  B3.SUB_LOOKS = { clean: { n: ['সাধারণ', 'Plain'], v: P0 }, film: { n: ['সিনেমা', 'Film'], v: { ...P0, box: false, color: '#ffe680', c2: '#ffffff', ow: 0.8, sh: 0.6, font: 'serif', anim: 'fade' } }, reel: { n: ['Reels (মোটা, মাঝে)', 'Reels (bold, middle)'], v: { ...P0, box: false, ow: 1.8, size: 1.35, y: 0.66, anim: 'word', split: true, font: 'baloo' } }, kids: { n: ['ছোটদের', 'Kids'], v: { ...P0, bc: '#e8541e', ba: 0.92, font: 'baloo', anim: 'pop', size: 1.1 } }, story: { n: ['গল্পের বই', 'Storybook'], v: { ...P0, bc: '#fff6df', ba: 0.94, color: '#3b2412', c2: '#7a4a1e', font: 'atma', anim: 'fade' } }, news: { n: ['খবর', 'News'], v: { ...P0, bc: '#0b3f8a', ba: 0.95, al: 'left', anim: 'up' } } };
  // যাচাই: বাইরের ফাইলে যা খুশি থাকতে পারে
  const HEX = /^#[0-9a-f]{6}$/i, num = (v, a, b, d) => (Number.isFinite(v) ? B3.clamp(v, a, b) : d);
  const style = (s) => { const q = { ...SUB0, ...s }; for (const k of ['color', 'c2', 'bc', 'oc', 'hc']) if (!HEX.test(q[k])) q[k] = SUB0[k]; q.size = num(q.size, 0.3, 4, 1); q.ow = num(q.ow, 0, 4, 1); q.ba = num(q.ba, 0, 1, 0.66); q.sh = num(q.sh, 0, 1, 0); q.y = q.y === null ? null : num(q.y, 0.03, 0.98, null); if (!B3.SUB_FONTS[q.font]) q.font = 'hind'; if (!B3.AR_FONTS[q.arFont]) q.arFont = 'naskh'; if (!B3.SUB_ANIMS[q.anim]) q.anim = 'none'; if (!['left', 'center', 'right'].includes(q.al)) q.al = 'center'; return q; };
  B3.subStyle = style; B3.subTracks = (p) => (Array.isArray(p.sub.tracks) ? p.sub.tracks : []);

  /* ---------- অক্ষরের ছাঁদ ---------- */
  B3.loadSubFonts = async (p) => {
    const need = new Set(), S = [style(p.sub), ...B3.subTracks(p).map((t) => style({ ...p.sub, ...t.st }))], ar = RTL.test(JSON.stringify(p.scenes.map((d) => [d.texts, d.subs, d.objs.map((o) => o.says)]))); for (const s of S) { need.add(B3.SUB_FONTS[s.font]); if (ar) need.add(B3.AR_FONTS[s.arFont]); } if (ar) need.add(B3.AR_FONTS.naskh);
    await Promise.all([...need].flatMap((f) => ['বাংলা', 'abc', 'عربي'].map((x) => document.fonts.load(`${f.w} 20px "${f.f}"`, x)))).catch((e) => console.warn(e));
  };
  { const media = B3.loadAllMedia; B3.loadAllMedia = async (p) => { await B3.loadSubFonts(p); return media(p); }; }

  /* ---------- কোন মুহূর্তে কী লেখা ---------- */
  // লম্বা কথা ছোট ছোট ভাগে: থামার চিহ্ন দেখলে আগে সেখানে। সময় ভাগ হয় লেখার দৈর্ঘ্য অনুযায়ী
  B3.subChunks = (text, start, dur, max = 34) => {
    const W = String(text).trim().split(/\s+/), len = (s) => B3.graphemes(s).length; if (!W[0] || len(W.join(' ')) <= max) return [{ text: String(text), start, dur }]; const out = []; let l = '';
    for (const w of W) { const n = l ? l + ' ' + w : w; if (l && (len(n) > max || (/[।?!.,;؟،]$/.test(l) && len(l) > max * 0.45))) { out.push(l); l = w; } else l = n; } if (l) { if (out.length && len(l) < max * 0.25 && len(out[out.length - 1] + l) < max * 1.3) out[out.length - 1] += ' ' + l; else out.push(l); }
    const all = out.reduce((s, x) => s + len(x), 0); let at = start; return out.map((x) => { const d = dur * len(x) / all, r = { text: x, start: at, dur: d }; at += d; return r; });
  };
  const langs = (s) => [...(s.mode === 'bn' || s.mode === 'both' ? ['text'] : []), ...(s.mode === 'en' || s.mode === 'both' ? ['en'] : []), ...(s.mode === 'ar' || s.ar ? ['ar'] : [])];
  B3.subSpan = (c, dur) => { const a = Math.max(0, c.start - (+c.subA || 0)), z = Math.min(dur, c.start + c.dur + (+c.subZ || 0)); return [a, Math.max(a + 0.05, z)]; };
  const cut = (list, on, portrait) => (on ? list.flatMap((c) => B3.subChunks(c.text, c.start, c.dur, portrait ? 26 : 40).map((x) => ({ ...c, ...x }))) : list);
  // একটা দৃশ্যের সব লেখা এক ভাষায় বা এক ট্র্যাকে: which = bn, en, ar বা ট্র্যাকের id
  B3.sceneCues = (p, d, which, bubbles = true) => {
    const s = style(p.sub), L = [], key = { bn: 'text', en: 'en', ar: 'ar' }[which];
    if (key) { for (const o of d.objs) for (const c of o.says || []) if (c[key] && !c.noSub && (bubbles || !c.bubble) && c.start < d.dur) { const [a, z] = B3.subSpan(c, d.dur); L.push({ start: a, dur: z - a, text: c[key], who: o.name }); } }
    else { for (const c of d.subs || []) if (c.trk === which && c.text && c.start < d.dur) L.push({ start: c.start, dur: Math.min(c.dur, d.dur - c.start), text: c.text }); }
    const tr = key ? null : B3.subTracks(p).find((t) => t.id === which); return cut(L.sort((a, b) => a.start - b.start), (tr ? style({ ...p.sub, ...tr.st }) : s).split, ['9:16', '4:5'].includes(p.aspect));
  };
  B3.subCues = (p, which) => { const L = []; let T = 0; for (const d of p.scenes) { for (const c of B3.sceneCues(p, d, which)) L.push({ ...c, start: T + c.start }); T += d.dur; } return L; };

  /* ---------- আঁকা ---------- */
  const fontOf = (s, text, px) => { const ar = RTL.test(text), a = B3.SUB_FONTS[s.font], b = B3.AR_FONTS[s.arFont]; return ar && B3.isRTL(text) ? `${b.w} ${px * 1.12}px "${b.f}", "Hind Siliguri", sans-serif` : `${a.w} ${px}px "${a.f}", "Hind Siliguri", "${b.f}", sans-serif`; };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const block = (x, s, cues, w, h) => { // cues: [{ text, start, dur, k, second }]
    const m = Math.min(w, h * 1.2), base = m * (h > w ? 0.062 : 0.047) * s.size, rows = [];
    for (const c of cues) { const f = base * c.k; x.font = fontOf(s, c.text, f); const L = B3.wrapText(x, c.text, w * 0.86), n = L.reduce((a, l) => a + B3.graphemes(l).length, 0); let at = 0; for (const l of L) { const g = B3.graphemes(l).length; rows.push({ l, c, f, w: x.measureText(l).width, H: f * 1.45, at, g, n, font: x.font }); at += g; } }
    return { s, rows, H: rows.reduce((a, r) => a + r.H, 0) };
  };
  const paint = (x, b, y, t, w) => {
    const { s } = b, edge = w * 0.07; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const r of b.rows) {
      const { c, f } = r, k = t - c.start, left = c.start + c.dur - t, q = Math.min(1, c.dur / 0.8), a = B3.smooth(k / (0.28 * q)), z = B3.smooth(left / (0.2 * q)), rtl = B3.isRTL(r.l), pad = f * 0.45, cx = s.al === 'left' ? edge + pad + r.w / 2 : s.al === 'right' ? w - edge - pad - r.w / 2 : w / 2; let al = 1, dy = 0, sc = 1, show = r.l;
      if (s.anim !== 'none' && s.anim !== 'word') al = s.anim === 'type' ? z : Math.min(a, z); if (s.anim === 'up') dy = (1 - a) * f; if (s.anim === 'pop') { const u = Math.min(1, k / (0.35 * q)); sc = 0.6 + 0.4 * (1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2)); al = Math.min(1, u * 4) * z; }
      const run = B3.clamp(k / Math.max(0.2, Math.min(c.dur * 0.65, r.n * 0.06 + 0.2)), 0, 1) * r.n; if (s.anim === 'type') { const g = B3.graphemes(r.l); show = g.slice(0, Math.max(0, Math.ceil(run - r.at))).join(''); }
      const ty = r.H / 2 + f * 0.05; x.save(); x.globalAlpha = al; x.translate(cx, y + dy + r.H / 2); x.scale(sc, sc); x.translate(0, -r.H / 2); x.font = r.font; x.direction = rtl ? 'rtl' : 'ltr';
      if (s.box) { x.fillStyle = rgba(s.bc, s.ba); x.beginPath(); x.roundRect(-r.w / 2 - pad, 0, r.w + pad * 2, r.H + 1, Math.min(f * 0.22, r.H / 2)); x.fill(); }
      // টাইপ হওয়ার সময় লেখা যেন মাঝখান থেকে না সরে: শুরুর কিনারা ধরে আঁকা
      let px = 0; if (s.anim === 'type') { x.textAlign = rtl ? 'right' : 'left'; px = rtl ? r.w / 2 : -r.w / 2; }
      if (show) {
        if (s.sh > 0) { x.shadowColor = `rgba(0,0,0,${0.4 + s.sh * 0.55})`; x.shadowBlur = f * 0.3 * s.sh; x.shadowOffsetY = f * 0.09 * s.sh; }
        if (!s.box && s.ow > 0) { x.strokeStyle = rgba(s.oc, 0.85); x.lineWidth = f * 0.2 * s.ow; x.strokeText(show, px, ty); x.shadowColor = 'transparent'; }
        x.fillStyle = c.second ? s.c2 : s.color; x.fillText(show, px, ty); x.shadowColor = 'transparent';
        if (s.anim === 'word') { const now = B3.clamp(k / c.dur, 0, 0.9999) * r.n - r.at; if (now >= 0 && now < r.g) { // যে শব্দ বলা হচ্ছে; লেখা না ভেঙে শুধু সেটুকু জায়গায় রং
          const W = r.l.split(' '); let i = 0, n = 0; while (i < W.length - 1 && n + B3.graphemes(W[i]).length + 1 <= now) n += B3.graphemes(W[i++]).length + 1;
          const a0 = i ? x.measureText(W.slice(0, i).join(' ') + ' ').width : 0, a1 = x.measureText(W.slice(0, i + 1).join(' ')).width, g = f * 0.06, L = rtl ? r.w / 2 - a1 : -r.w / 2 + a0; x.save(); x.beginPath(); x.rect(L - g, -r.H, a1 - a0 + g * 2, r.H * 3); x.clip(); x.fillStyle = s.hc; x.fillText(r.l, 0, ty); x.restore(); } }
      }
      x.restore(); y += r.H;
    } x.restore();
  };
  B3.drawSubs = (x, d, t, w, h, sub) => {
    if (sub.mode === 'off') return; const s = style(sub), por = h > w, B = [], hit = (L) => L.filter((c) => t >= c.start && t < c.start + c.dur), main = [];
    const K = langs(s); for (const o of d.objs) for (const c of o.says || []) { if (c.bubble || c.noSub) continue; const [a, z] = B3.subSpan(c, d.dur); if (t < a || t >= z) continue; K.forEach((k, i) => { if (c[k]) main.push(...hit(cut([{ text: c[k], start: a, dur: z - a, k: i && c[K[0]] ? 0.78 : 1, second: i > 0 && !!c[K[0]] }], s.split, por))); }); }
    if (main.length) B.push(block(x, s, main, w, h));
    for (const tr of Array.isArray(sub.tracks) ? sub.tracks : []) { if (!tr.on) continue; const q = style({ ...sub, y: 0.1, ...tr.st }), L = hit(cut((d.subs || []).filter((c) => c.trk === tr.id && c.text).map((c) => ({ text: c.text, start: c.start, dur: c.dur, k: 1 })), q.split, por)); if (L.length) B.push(block(x, q, L, w, h)); }
    // একই জায়গার লেখা একটার গায়ে আরেকটা না পড়ে পরপর বসে
    const G = new Map(); for (const b of B) { const y = b.s.y ?? (por ? 0.8 : d.cine ? 0.905 : 0.945); if (!G.has(y)) G.set(y, []); G.get(y).push(b); }
    for (const [y, L] of G) { const H = L.reduce((a, b) => a + b.H, 0) + (L.length - 1) * h * 0.012; let at = y <= 0.35 ? y * h : y >= 0.75 ? y * h - H : y * h - H / 2; at = Math.max(h * 0.02, Math.min(h * 0.98 - H, at)); for (const b of L) { paint(x, b, at, t, w); at += b.H + h * 0.012; } }
  };

  /* ---------- ফাইল: SRT, VTT ---------- */
  const stamp = (t, dot) => { const ms = Math.max(0, Math.round(t * 1000)), z = (n, l = 2) => String(n).padStart(l, '0'); return `${z(Math.floor(ms / 3600000))}:${z(Math.floor(ms / 60000) % 60)}:${z(Math.floor(ms / 1000) % 60)}${dot}${z(ms % 1000, 3)}`; }, tidy = (s) => String(s).replace(/\r/g, '').replace(/\n{2,}/g, '\n').trim();
  B3.makeSRT = (p, which) => B3.subCues(p, which).map((c, i) => `${i + 1}\n${stamp(c.start, ',')} --> ${stamp(c.start + c.dur, ',')}\n${tidy(c.text)}\n`).join('\n');
  B3.makeVTT = (p, which) => { const L = B3.subCues(p, which); return L.length ? 'WEBVTT\n\n' + L.map((c, i) => `${i + 1}\n${stamp(c.start, '.')} --> ${stamp(c.start + c.dur, '.')}\n${tidy(c.text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}\n`).join('\n') : ''; };
  B3.parseSubs = (text) => { // SRT আর VTT দুটোই; রং বা জায়গার চিহ্ন বাদ
    const sec = (s) => { const a = s.replace(',', '.').split(':').map(Number); return a.reduce((x, y) => x * 60 + y, 0); }, out = [];
    for (const b of String(text).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/)) { const L = b.split('\n'), i = L.findIndex((l) => l.includes('-->')); if (i < 0) continue; const m = L[i].match(/((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})/); if (!m) continue; const a = sec(m[1]), z = sec(m[2]), s = L.slice(i + 1).join('\n').replace(/<[^>\n]*>|\{\\[^}]*\}/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim().normalize('NFC').slice(0, 500); if (s && z > a) out.push({ start: a, dur: z - a, text: s }); } return out.slice(0, 5000);
  };
  // পুরো ভিডিওর সময়ে লেখা ক্যাপশন দৃশ্যে দৃশ্যে বসানো; দুই দৃশ্যে পড়লে দুই ভাগ। ফেরত: [বসল, ভিডিওর বাইরে পড়ল]
  B3.putCues = (p, cues, trk) => { let n = 0, lost = 0; const T = B3.totalDur(p); for (const c of cues) { if (c.start >= T) { lost++; continue; } let at = 0; for (const d of p.scenes) { const a = Math.max(c.start, at), z = Math.min(c.start + c.dur, at + d.dur); if (z - a > 0.08 || (z > a && c.dur <= 0.08)) (d.subs ||= []).push({ id: B3.uid(), start: r2(a - at), dur: Math.max(0.1, r2(z - a)), text: c.text, trk }); at += d.dur; } n++; } for (const d of p.scenes) if (d.subs) d.subs.sort((a, b) => a.start - b.start); return [n, lost]; };
  B3.newTrack = (p, lang = 'bn', name) => { const n = B3.subTracks(p).length, t = { id: 'k' + B3.uid(), name: name || B3.T(['ক্যাপশন ', 'Captions ']) + B3.num(n + 1), lang, on: true, st: { y: 0.1 } }; p.sub.tracks = [...B3.subTracks(p), t]; return t; };
  // পড়তে অসুবিধা হবে এমন জায়গা: [{ si, at, kind }]; kind: fast (খুব তাড়াতাড়ি), lap (একই ট্র্যাকে দুটো একসাথে), none (অনুবাদ নেই)
  B3.subCheck = (p) => {
    const out = [], K = langs(style(p.sub)); if (p.sub.mode === 'off') return out;
    p.scenes.forEach((d, si) => { for (const o of d.objs) for (const c of o.says || []) if (!c.noSub && c.text) for (const k of K) if (!c[k]) out.push({ si, at: c.start, kind: 'none', text: c.text, k }); const W = [...(K.length ? [{ text: 'bn', en: 'en', ar: 'ar' }[K[0]]] : []), ...B3.subTracks(p).filter((t) => t.on).map((t) => t.id)]; for (const w of W) { const L = B3.sceneCues(p, d, w, false); L.forEach((c, i) => { if (B3.graphemes(c.text.replace(/\s/g, '')).length / c.dur > 18) out.push({ si, at: c.start, kind: 'fast', text: c.text }); if (!/^(bn|en|ar)$/.test(w) && i && L[i - 1].start + L[i - 1].dur > c.start + 0.02) out.push({ si, at: c.start, kind: 'lap', text: c.text }); }); } }); return out;
  };
})(window.B3);
