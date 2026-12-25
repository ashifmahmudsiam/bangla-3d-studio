/* voicework.js: Voice Studio র হিসাবের অংশ (পর্দা studio/voice.js এ)। সব এই ব্রাউজারেই চলে, key লাগে না।
   ১. B3.EMOTIONS: আবেগ। সুর, ওঠানামা, কাঁপা আর জোর বদলায় বানানো কণ্ঠেও, নিজের রেকর্ডেও (voice.js এর ageVoice হিসাব করে)।
   ২. B3.sayAs(লেখা, কোম্পানি): বলার আগে কঠিন শব্দ ঠিক করা। পর্দার লেখা আর সাবটাইটেল বদলায় না।
   ৩. B3.cleanVoice: পেছনের শোঁ শোঁ কমানো। B3.stretchVoice: সুর না বদলে গতি। B3.levelAt: fade আর জোর ওঠানামা।
   টুকরার নতুন ঘর: pitch (−৬..৬ পর্দা), emo, clean, fi / fo (fade, সেকেন্ড), env [[শব্দের কত সেকেন্ডে, জোর ০-২]], rec { id, rate }।
   env শব্দের নিজের সময়ে লেখা, তাই ভাগ করলে বা শুরু কাটলেও ঠিক থাকে। */
(function (B3) {
  'use strict';
  B3.EMOTIONS = {
    happy: { n: ['খুশি', 'Happy'], tune: 1.09, range: 1.35, speed: 1.06 }, sad: { n: ['দুঃখী', 'Sad'], tune: 0.94, range: 0.6, speed: 0.86, air: 0.12, gain: 0.85 },
    angry: { n: ['রাগী', 'Angry'], tune: 1.05, range: 1.3, speed: 1.1, growl: 0.22, gain: 1.15 }, scared: { n: ['ভীত', 'Scared'], tune: 1.13, range: 1.1, speed: 1.1, wob: [7, 0.05], jit: 0.02, air: 0.12 },
    excited: { n: ['উত্তেজিত', 'Excited'], tune: 1.14, range: 1.5, speed: 1.14, gain: 1.08 }, calm: { n: ['শান্ত', 'Calm'], tune: 0.98, range: 0.75, speed: 0.92 },
    tired: { n: ['ক্লান্ত', 'Tired'], tune: 0.93, range: 0.55, speed: 0.82, air: 0.22, gain: 0.85 }, whisper: { n: ['ফিসফিস', 'Whisper'], hush: 1, speed: 0.95, gain: 0.9 }, regret: { n: ['আফসোস', 'Regret'], tune: 0.96, range: 0.8, speed: 0.86, air: 0.1, gain: 0.9 },
    shout: { n: ['চিৎকার', 'Shouting'], tune: 1.2, range: 1.25, speed: 1.02, growl: 0.16, gain: 1.2 },
    laugh: { n: ['হাসতে হাসতে', 'Laughing'], tune: 1.12, range: 1.45, speed: 1.05, wob: [5, 0.04] }, cry: { n: ['কাঁদতে কাঁদতে', 'Crying'], tune: 1.06, range: 0.85, speed: 0.84, wob: [5.5, 0.06], jit: 0.015, air: 0.18 },
    ask: { n: ['প্রশ্ন', 'Question'], range: 1.15, lift: 0.24 }
  };
  // indic.js এর কণ্ঠ আবেগ নিজেই বলে; তার উপর যেটুকু বাড়তি লাগে। তালিকায় দেখায় না
  Object.entries({ nAngry: { range: 1.12, press: 0.55, gain: 1.25 }, nShout: { tune: 1.08, range: 1.15, press: 0.9, gain: 1.3 }, nRegret: { tune: 0.97, range: 0.9, air: 0.06 } }).forEach(([k, value]) => Object.defineProperty(B3.EMOTIONS, k, { value }));

  /* ---------- স্টুডিওর ফ্রি কণ্ঠে (Piper) আবেগ, হাসি আর কান্না ---------- */
  // আবেগ না বাছা থাকলে কথার সময়ের মুখের ভাব থেকে। "স্বাভাবিক" বাছলে tts.plain থাকে, তখন আর নিজে বসে না
  const FEEL = { happy: 'happy', proud: 'happy', laugh: 'laugh', sad: 'sad', cry: 'cry', angry: 'angry', surprise: 'excited', excited: 'excited', fear: 'scared', nervous: 'scared', tired: 'tired', sleepy: 'tired', shout: 'shout', love: 'calm' };
  B3.feelOf = (o, c) => { const t = c.start + Math.min(1, c.dur / 2), f = (o.faces || []).filter((x) => !x.part && t >= x.start && t < x.start + x.dur).pop(); return FEEL[f ? f.face : (o.p || {}).mood] || ''; };
  // মুখের ভাব আর লেখা মিলিয়ে: "ইশ, কেন যে..." আফসোস; শেষে ? থাকলে প্রশ্ন
  const RUE = /(?<![\p{L}\p{M}])(ইশ|ইস|হায়|হায়|আফসোস|আফসুস|কেন যে|আহা রে|আহারে)(?![\p{L}\p{M}])/u;
  B3.isAsk = (t) => /\?[\s"'”’)!]*$/.test(t || '');
  B3.autoFeel = (o, c) => { const f = B3.feelOf(o, c), t = c.text || ''; return (!f || f === 'sad' || f === 'tired') && RUE.test(t) ? 'regret' : f || (B3.isAsk(t) ? 'ask' : ''); };
  // লেখার "হা হা হা" আসল হাসি হয়; হাসি বা কান্নার আবেগে কথার আগে একটু হাসি বা ফোঁপানো বসে
  const HAHA = /(?<![\p{L}\p{M}])(হা|হি|হে|হো)(?:[\s,!।-]*\1)+(?![\p{L}\p{M}])/gu;
  B3.feelParts = (text, emo) => {
    const L = [], words = (t) => { if (/[\p{L}\p{N}]/u.test(t)) L.push({ t: t.trim() }); }; let i = 0, m; HAHA.lastIndex = 0; while ((m = HAHA.exec(text))) { words(text.slice(i, m.index)); L.push({ ha: m[1], n: B3.clamp(m[0].split(m[1]).length - 1, 3, 7) }); i = m.index + m[0].length; } words(text.slice(i));
    if (emo === 'laugh' && !L.some((x) => x.ha)) L.unshift({ ha: 'হা', n: 4, add: true }); if (emo === 'cry') L.unshift({ ha: 'হু', n: 3, sob: true, add: true }); return L.length ? L : [{ t: text }];
  };
  // "হা হা হা!" থেকে প্রথম "হা" টুকু: জোর যেখানে প্রথম সবচেয়ে নামে সেখানে শেষ
  B3.firstHa = (x, sr) => { const h = Math.round(sr * 0.01), E = []; for (let i = 0; i + h * 3 <= x.length; i += h) { let e = 0; for (let j = 0; j < h * 3; j++) e += x[i + j] ** 2; E.push(Math.sqrt(e)); } const mx = Math.max(1e-6, ...E), a = Math.max(0, E.findIndex((e) => e > mx * 0.2)); let b = a + 12, m = Infinity; for (let i = a + 12; i < Math.min(E.length, a + 45); i++) if (E[i] < m) { m = E[i]; b = i; } return x.slice(a * h, Math.min(x.length, (b + 1) * h)); };
  // একই মানুষের গলার একটা "হা" থেকে: ছোট ছোট টুকরা, সুর আর জোর নামতে থাকে, মাঝে দম
  B3.laughFrom = (x, sr, n, sob) => {
    const h = Math.round(sr * 0.005), E = []; for (let i = 0; i + h <= x.length; i += h) { let e = 0; for (let j = 0; j < h; j++) e += x[i + j] ** 2; E.push(Math.sqrt(e / h)); } const mx = Math.max(1e-6, ...E), a = E.findIndex((e) => e > mx * 0.15) * h, b = (E.length - [...E].reverse().findIndex((e) => e > mx * 0.12)) * h, s = x.subarray(a, b);
    const rnd = B3.rng(n * 7 + (sob ? 3 : 1)), step = (q) => (sob ? 0.36 : 0.19 + 0.05 * q), Q = Array.from({ length: n }, (_, k) => (n > 1 ? k / (n - 1) : 0)), y = new Float32Array(Math.ceil((Q.reduce((t, q) => t + step(q), 0) + 0.12) * sr)); let t = 0.02, z = 0;
    for (const q of Q) {
      const f = (sob ? 1.28 - 0.22 * q : 1.42 - 0.4 * q) + (rnd() - 0.5) * 0.06, len = Math.min(sob ? 0.26 : 0.13 + 0.03 * q, s.length / f / sr * 0.92), N = Math.floor(len * sr), at = Math.round(t * sr), amp = (sob ? 0.7 : 1) * (1 - 0.5 * q) * (0.9 + 0.2 * rnd()); let p = 0;
      for (let i = 0; i < N && at + i < y.length; i++) { const u = i / N, k = Math.floor(p); if (k + 1 >= s.length) break; y[at + i] += (s[k] + (s[k + 1] - s[k]) * (p - k)) * amp * Math.min(1, i / (sr * 0.012)) * Math.cos(Math.PI / 2 * u) ** 0.8; p += f * (1 - 0.12 * u + (sob ? 0.04 * Math.sin(2 * Math.PI * 7 * i / sr) : 0)); }
      for (let i = N; i < step(q) * sr && at + i < y.length; i++) { z += (rnd() * 2 - 1 - z) * 0.3; y[at + i] += z * mx * amp * (sob ? 0.16 : 0.09) * Math.sin(Math.PI * (i - N) / (step(q) * sr - N)); } t += step(q);
    }
    let pk = 1e-6; for (const v of y) pk = Math.max(pk, Math.abs(v)); return y.map((v) => v / pk * (sob ? 0.5 : 0.72));
  };

  /* ---------- উচ্চারণ ---------- */
  // eSpeak (Piper কণ্ঠ) যেগুলো অক্ষর ধরে পড়ে; একটা একটা করে মিলিয়ে দেখা। শেষে 'ো' থাকলে পেছনে কার বসলে সেটা সরে: বিশ্বের -> বিশ্শের
  const HARD = Object.entries({ 'আহ্বান': 'আওভান', 'বিহ্বল': 'বিউভল', 'জিহ্বা': 'জিউভা', 'আত্মা': 'আত্তা', 'আত্মীয়': 'আত্তিয়', 'আত্ম': 'আত্তো', 'মহাত্মা': 'মহাত্তা', 'লক্ষ্মী': 'লোক্খি', 'পদ্ম': 'পদ্দো', 'বিশ্ব': 'বিশ্শো', 'বিজ্ঞান': 'বিগ্গ্যান', 'অজ্ঞান': 'অগ্গ্যান', 'ব্রাহ্মণ': 'ব্রাম্মোন', 'ব্রহ্ম': 'ব্রোম্মো', 'চিহ্ন': 'চিন্হো', 'সহ্য': 'শোজ্ঝো', 'অসহ্য': 'অশোজ্ঝো', 'বাহ্যিক': 'বাজ্ঝিক', 'তত্ত্ব': 'তত্তো', 'রশ্মি': 'রোশ্শি', 'গ্রীষ্ম': 'গ্রিশ্শো', 'যক্ষ্মা': 'জক্খা', 'সত্য': 'শোত্তো', 'মধ্য': 'মোদ্ধো', 'কন্যা': 'কোন্না', 'সন্ধ্যা': 'শোন্ধা', 'পক্ষ': 'পোক্খো', 'অধ্যাপক': 'ওদ্ধাপোক', 'ব্যক্তি': 'বেক্তি', 'দেখা': 'দ্যাখা', 'কেমন': 'ক্যামোন', 'এখন': 'অ্যাখোন' }).map(([w, s]) => ({ w, s, p: true }))
    .concat([{ w: 'এক', s: 'অ্যাক' }, { w: 'মোঃ', s: 'মোহাম্মদ' }, { w: 'মো:', s: 'মোহাম্মদ' }, { w: 'ড.', s: 'ডক্টর' }, { w: 'ডা.', s: 'ডাক্তার' }]);
  const FIRST = [['ক্ষ', 'খ'], ['দ্ব', 'দ'], ['শ্ম', 'শ'], ['স্ম(?!ার)', 'স'], ['জ্ঞা', 'গ্যা']].map(([a, b]) => [new RegExp('(?<![\\p{L}\\p{M}])' + a, 'gu'), b]);
  const L = '[\\p{L}\\p{M}\\p{N}]', nfc = (t) => String(t).normalize('NFC'), safe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const swap = (text, list) => {
    if (!list.length) return text; const m = new Map(list.map((e) => [nfc(e.w).toLowerCase(), e])), t = nfc(text);
    const re = new RegExp(`(?<!${L})(?:${[...m].sort((a, b) => b[0].length - a[0].length).map(([k, e]) => safe(k) + (e.p ? '' : `(?!${L})`)).join('|')})`, 'giu'); let hit = false;
    const out = t.replace(re, (x, at) => { hit = true; const s = m.get(x.toLowerCase()).s, next = t[at + x.length] || ''; return /[\u09be-\u09cc]/.test(next) ? s.replace(/\u09cb$/, '') : s; }); return hit ? out : text;
  };
  B3.myWords = []; // [{ w: শব্দ, s: যেমন শোনাবে, p: পেছনে কিছু জুড়লেও }]
  B3.cleanWords = (a) => { const seen = new Set(); return (Array.isArray(a) ? a : []).map((e) => e && { w: String(e.w ?? '').trim().slice(0, 60), s: String(e.s ?? '').trim().slice(0, 120), ...(e.p && { p: true }) }).filter((e) => e && e.w && e.s && !seen.has(nfc(e.w).toLowerCase()) && seen.add(nfc(e.w).toLowerCase())).slice(0, 500); };
  B3.saveWords = async (a) => { const w = B3.cleanWords(a); await B3.store.set('saywords', w); B3.myWords = w; };
  B3.sayAs = (text, provider = 'piper') => {
    const mine = B3.myWords, own = new Set(mine.map((e) => nfc(e.w).toLowerCase())); let t = swap(text, provider === 'piper' ? [...mine, ...HARD.filter((e) => !own.has(nfc(e.w)))] : mine); // বড় কোম্পানির কণ্ঠ এগুলো নিজেই জানে
    if (provider === 'piper') for (const [a, b] of FIRST) t = t.replace(a, b); return t;
  };
  // "…" এ থামা: টুকরা করে বলিয়ে মাঝে নীরবতা জোড়া
  B3.sayParts = (text, pause) => (pause > 0 ? String(text).split(/(?:…|\.{3,})+/).map((x) => x.trim()).filter((x) => /[\p{L}\p{N}]/u.test(x)) : [text]);
  B3.joinVoices = async (blobs, gap) => {
    const B = []; for (const b of blobs) B.push(await B3.actx().decodeAudioData(await b.arrayBuffer())); const sr = B[0].sampleRate, G = B.map((_, i) => (i < B.length - 1 ? Math.round((Array.isArray(gap) ? gap[i] : gap) * sr) : 0)), n = B.reduce((a, b, i) => a + b.length + G[i], 0), x = new Int16Array(n); let o = 0;
    for (const [j, b] of B.entries()) { const c = b.getChannelData(0); for (let i = 0; i < c.length; i++) x[o + i] = Math.round(B3.clamp(c[i], -1, 1) * 32767); o += b.length + G[j]; } return { blob: B3.TTS.wavBytes(x, sr), dur: n / sr };
  };

  /* ---------- fade আর জোর ওঠানামা ---------- */
  // s = টুকরা শুরুর কত সেকেন্ড পরে; ভিডিওর শব্দ, preview আর timeline এর ঢেউ তিনটাই এটা ধরে
  B3.levelAt = (c, s) => {
    let v = 1; const E = c.env; if (E && E.length) { const t = s + (c.off || 0); if (t <= E[0][0]) v = E[0][1]; else { v = E[E.length - 1][1]; for (let i = 1; i < E.length; i++) if (t < E[i][0]) { const [a, p] = E[i - 1], [b, q] = E[i]; v = p + (q - p) * (t - a) / Math.max(1e-6, b - a); break; } } }
    if (c.fi > 0) v *= B3.clamp(s / c.fi, 0, 1); if (c.fo > 0) v *= B3.clamp((c.dur - s) / c.fo, 0, 1); return v;
  };
  // gain এর দাগ: যেখানে মোড় আছে সেখানে, আর মাঝে মাঝে; from = টুকরার কত সেকেন্ড থেকে বাজছে
  B3.shapeGain = (g, c, from, st) => {
    const S = new Set([from, c.dur]); if (c.fi) S.add(c.fi); if (c.fo) S.add(c.dur - c.fo); for (const [t] of c.env || []) S.add(t - (c.off || 0)); const T = [...S].filter((s) => s >= from && s <= c.dur).sort((a, b) => a - b); g.setValueAtTime(B3.levelAt(c, from), st);
    for (let i = 1; i < T.length; i++) for (let k = 1; k <= 4; k++) { const s = T[i - 1] + (T[i] - T[i - 1]) * k / 4; g.linearRampToValueAtTime(B3.levelAt(c, s), st + s - from); }
  };

  /* ---------- noise কমানো ---------- */
  const fft = (re, im, inv) => {
    const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let l = 2; l <= n; l <<= 1) { const a = (inv ? 2 : -2) * Math.PI / l, h = l >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += l) { const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } }
    if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  };
  // সবচেয়ে চুপ মুহূর্তগুলো থেকে শোঁ শোঁ র চেহারা শেখে, তারপর সব জায়গা থেকে সেটুকু কমায়। সময় বদলায় না, তাই ঠোঁটও ঠিক থাকে
  B3.cleanVoice = (x, sr) => {
    const N = sr > 24000 ? 2048 : 1024, H = N >> 2, K = (N >> 1) + 1, w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); const F = Math.ceil((x.length + N) / H), en = [];
    const at = (f) => f * H - N + H; for (let f = 0; f < F; f++) { let e = 0; const s = at(f); if (s < 0 || s + N > x.length) { en.push(-1); continue; } for (let i = 0; i < N; i += 2) e += x[s + i] ** 2; en.push(e / N * 2); }
    const real = en.map((e, f) => [e, f]).filter(([e]) => e > 1e-10).sort((a, b) => a[0] - b[0]); if (real.length < 12) return x; const quiet = real.slice(0, Math.max(4, Math.floor(real.length * 0.1))), loud = real[Math.floor(real.length * 0.9)][0]; if (quiet[quiet.length - 1][0] > loud * 0.12) return x; // একটানা কথা: কোনটা শোঁ শোঁ বোঝা যায় না, নষ্ট করার চেয়ে ছেড়ে দেওয়া ভালো
    const noise = new Float32Array(K), re = new Float64Array(N), im = new Float64Array(N), load = (f) => { const s = at(f); for (let i = 0; i < N; i++) { re[i] = (x[s + i] || 0) * w[i]; im[i] = 0; } fft(re, im); }; for (const [, f] of quiet) { load(f); for (let k = 0; k < K; k++) noise[k] += Math.hypot(re[k], im[k]) / quiet.length; }
    const y = new Float32Array(x.length), sum = new Float32Array(x.length), g = new Float32Array(K).fill(1), q = new Float32Array(K);
    for (let f = 0; f < F; f++) {
      load(f); for (let k = 0; k < K; k++) { const m = Math.hypot(re[k], im[k]) + 1e-12; q[k] = Math.max(0.1, 1 - (2.2 * noise[k] / m) ** 2); }
      for (let k = 0; k < K; k++) { const v = (q[Math.max(0, k - 1)] + 2 * q[k] + q[Math.min(K - 1, k + 1)]) / 4; g[k] = v > g[k] ? v : g[k] * 0.6 + v * 0.4; re[k] *= g[k]; im[k] *= g[k]; if (k && k < K - 1) { re[N - k] = re[k]; im[N - k] = -im[k]; } }
      fft(re, im, true); const s = at(f); for (let i = 0; i < N; i++) { const p = s + i; if (p >= 0 && p < x.length) { y[p] += re[i] * w[i]; sum[p] += w[i] * w[i]; } }
    }
    for (let i = 0; i < y.length; i++) y[i] /= Math.max(0.1, sum[i]); return y;
  };

  /* ---------- রেকর্ডের গতি (WSOLA): সুর একই, সময় আলাদা ---------- */
  B3.stretchVoice = (x, sr, rate) => {
    const W = Math.round(sr * 0.03) & ~1, H = W >> 1, R = Math.round(sr * 0.01), n = Math.round(x.length / rate), y = new Float32Array(n); let prev = 0; if (Math.abs(rate - 1) < 0.005 || x.length < W * 3) return x;
    for (let o = 0; o < n; o += H) {
      let s = Math.round(o * rate); if (o) { const want = prev + H; let best = -1e9, bs = s; for (let d = -R; d <= R; d += 2) { const p = s + d; if (p < 0 || p + H >= x.length || want + H >= x.length) continue; let c = 0, e = 1e-9; for (let i = 0; i < H; i += 4) { c += x[p + i] * x[want + i]; e += x[p + i] ** 2; } c /= Math.sqrt(e); if (c > best) { best = c; bs = p; } } s = bs; }
      for (let i = 0; i < W && o + i < n; i++) y[o + i] += (x[s + i] || 0) * (o || i >= H ? 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W) : 1); prev = s;
    } return y;
  };

  /* ---------- Voice Profile ---------- */
  // কোন কোন সেটিং এক কথা থেকে আরেক কথায় যায়; audio নিজে যায় না
  const TTS = ['who', 'speed', 'pause', 'pv'], OWN = ['vfx', 'pitch', 'emo', 'vol'];
  B3.voiceStyle = (c) => { const v = {}; for (const k of OWN) if (c[k] != null && c[k] !== '') v[k] = c[k]; for (const k of TTS) if ((c.tts || {})[k] != null) (v.tts ||= {})[k] = B3.clone(c.tts[k]); return v; };
  B3.cleanStyle = (v) => {
    const o = {}, n = (x, a, b) => (Number.isFinite(+x) ? B3.clamp(+x, a, b) : undefined), q = (v && v.tts) || {}, t = {}; if (!v || typeof v !== 'object') return o; if (B3.VOICES[v.vfx]) o.vfx = v.vfx; if (Object.hasOwn(B3.EMOTIONS, v.emo)) o.emo = v.emo; if (v.pitch) o.pitch = n(v.pitch, -6, 6); if (v.vol != null) o.vol = n(v.vol, 0, 2);
    if (B3.TTS && B3.TTS.speakers[q.who]) t.who = q.who; if (q.speed) t.speed = n(q.speed, 0.6, 1.6); if (q.pause) t.pause = n(q.pause, 0, 3); if (q.pv && typeof q.pv === 'object') t.pv = Object.fromEntries(Object.entries(q.pv).filter(([k, x]) => /^[\w-]{1,40}$/.test(k) && typeof x === 'string').map(([k, x]) => [k, x.slice(0, 200)])); if (Object.keys(t).length) o.tts = t; return o;
  };
  // আওয়াজ আবার বানাতে হবে এমন কিছু বদলালে stale; timeline/edit.js এর voiceOld দেখে
  const made = (c) => JSON.stringify([...TTS.map((k) => (c.tts || {})[k] ?? null), (B3.EMOTIONS[c.emo] || {}).speed || 1]);
  B3.putStyle = (c, style) => { const v = B3.cleanStyle(style), was = made(c); for (const k of OWN) if (v[k] !== undefined) c[k] = v[k]; else if (k === 'pitch' || k === 'emo') delete c[k]; c.tts = c.src && !c.tts ? undefined : { ...c.tts, ...Object.fromEntries(TTS.map((k) => [k, (v.tts || {})[k]])) }; if (!c.tts) delete c.tts; else if (c.src && c.tts.text != null && made(c) !== was) c.tts.stale = true; return c; };
  B3.myVoices = []; B3.cleanVoices = (a) => (Array.isArray(a) ? a : []).filter((x) => x && x.v && String(x.name || '').trim()).map((x) => ({ id: /^[\w-]{1,60}$/.test(x.id) ? x.id : B3.uid(), name: String(x.name).trim().slice(0, 40), v: B3.cleanStyle(x.v) })).slice(0, 200);
  B3.saveVoices = async (a) => { const v = B3.cleanVoices(a); await B3.store.set('myvoices', v); B3.myVoices = v; };
  B3.loadVoiceWork = async () => { B3.myWords = B3.cleanWords(await B3.store.get('saywords')); B3.myVoices = B3.cleanVoices(await B3.store.get('myvoices')); };
})(window.B3);
