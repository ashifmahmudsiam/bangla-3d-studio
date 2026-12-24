/* lips.js: কথার সাথে ঠোঁট মেলানো। শুধু আওয়াজ জোরে-আস্তে নয়, কোন অক্ষর কখন বলা হচ্ছে সেটা ধরে।
   ১) speech(text): বাংলা বা ইংরেজি লেখা -> ধ্বনির সারি (আ = বড় হাঁ, উ/ও = গোল, ই = চওড়া, প/ব/ম = ঠোঁট বন্ধ, ফ/ভ = দাঁতে ঠোঁট)
   ২) listen(buffer): আওয়াজ -> সেকেন্ডে ১০০ বার জোর, শিস, মুখের খোলা ভাব (F1), সামনে-পিছনে (F2)
   ৩) align: ধ্বনির সারিকে আওয়াজের উপর সবচেয়ে মানানসই ভাবে বসানো (dynamic programming)
   ফল B3.lipsAt(says, t) -> { o: হাঁ ০-১, w: -১ গোল .. ১ চওড়া, c: ঠোঁট চাপা ০-১, f: দাঁতে ঠোঁট ০-১, on: কথা চলছে ০-১, tg: জিভ তোলা, fn: ঠোঁট সামনে }। শুধু সময় t থেকে হিসাব। */
(function (B3) {
  'use strict';
  const cl = B3.clamp, HZ = 100;
  // ধ্বনি: [হাঁ, চওড়া(+)/গোল(-), চাপা, দাঁত, স্বাভাবিক দৈর্ঘ্য (১/১০০ সে.), দল]; চওড়া null = পাশের স্বরের মতো
  const U = {
    A: [0.95, 0.1, 0, 0, 11, 'v', 0.95, 0.45], O: [0.55, -0.45, 0, 0, 8, 'v', 0.6, 0.15], o: [0.38, -0.8, 0, 0, 9, 'v', 0.35, 0.1], u: [0.24, -1, 0, 0, 8, 'v', 0.1, 0.1], i: [0.27, 0.85, 0, 0, 8, 'v', 0.05, 0.95], e: [0.45, 0.6, 0, 0, 9, 'v', 0.4, 0.8], E: [0.75, 0.45, 0, 0, 10, 'v', 0.8, 0.7],
    P: [0, null, 1, 0, 8, 'p'], M: [0, null, 1, 0, 8, 'm'], F: [0.07, 0.1, 0, 1, 8, 'f'], W: [0.12, -1, 0, 0, 6, 'l'], S: [0.13, 0.35, 0, 0, 10, 's'], C: [0.16, 0.1, 0, 0, 9, 'c'], T: [0.2, null, 0, 0, 7, 'p'], N: [0.17, null, 0, 0, 7, 'm'], L: [0.26, null, 0, 0, 6, 'l'], K: [0.27, null, 0, 0, 7, 'p'], H: [0.35, null, 0, 0, 5, 'h'], _: [0, 0, 0, 0, 4, '_']
  };

  /* ---------- ১. লেখা থেকে ধ্বনি ---------- */
  const CON = {}, set = (s, k) => [...s].forEach((c) => (CON[c] = k)); set('পব', 'P'); set('ম', 'M'); set('ফভ', 'F'); set('সশষ', 'S'); set('চছজঝয', 'C'); set('তথদধটঠডঢৎ', 'T'); set('নণঞ', 'N'); set('লরড়ঢ়', 'L'); set('কখগঘঙং', 'K'); set('হঃ', 'H'); CON['\u09dc'] = CON['\u09dd'] = 'L'; CON['\u09df'] = 'Y'; delete CON['\u09bc'];
  const VOW = { অ: 'O', আ: 'A', ই: 'i', ঈ: 'i', উ: 'u', ঊ: 'u', এ: 'e', ঐ: 'oi', ও: 'o', ঔ: 'ou', ঋ: 'Li', 'া': 'A', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou', 'ৃ': 'Li' }, SIGN = /[\u09be-\u09cc]/, HOS = '\u09cd';
  const NUM = 'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয়'.split(' ');
  const bangla = (w) => {
    w = w.normalize('NFC').replace(/\u09a1\u09bc/g, '\u09dc').replace(/\u09a2\u09bc/g, '\u09dd').replace(/\u09af\u09bc/g, '\u09df').replace(/[\u0981\u200c\u200d]/g, ''); let out = ''; const a = [...w];
    for (let i = 0; i < a.length; i++) {
      const c = a[i], n = a[i + 1]; if (VOW[c]) { out += c === 'এ' && i === 0 && /^এ(ক$|কটা|খন|ত|মন)/.test(w) ? 'E' : VOW[c]; continue; } if (!CON[c]) continue;
      const afterH = a[i - 1] === HOS; let k = CON[c]; if (afterH) { if (c === 'য' || (c === 'ব' && a[i - 2] !== 'ম')) k = ''; if (c === 'ম' && 'শষসদত'.includes(a[i - 2])) k = ''; } // য-ফলা, ব-ফলা আলাদা শোনা যায় না
      if (k === 'Y') k = a[i - 1] === 'ও' || a[i - 1] === 'ো' ? 'W' : ''; out += k; if (afterH && c === 'য' && n === 'া') { out += 'E'; i++; continue; }
      if (n === HOS || (n && SIGN.test(n)) || 'ংঃৎ'.includes(c)) continue;
      const spoke = /[AOouieE]/.test(out), last = i === a.length - 1, nn = a[i + 2]; if (last && spoke && !afterH) continue; // শেষের অ উহ্য: "কলম"
      if (spoke && !afterH && CON[n] && nn && SIGN.test(nn) && /[AOouieE][A-Z]$/.test(out) && !last) continue; // "আমরা", "করছি"
      if (c === '\u09df' && !last) { out += VOW[n] ? '' : 'O'; continue; } out += last ? 'o' : 'O';
    } return out;
  };
  const EN = [[/^(tion|sion)/, 'SON'], [/^(sh|ch|tch)/, 'S'], [/^th/, 'T'], [/^ph/, 'F'], [/^(ee|ea|ie)/, 'i'], [/^(oo|ew|ue)/, 'u'], [/^(ou|ow)/, 'Au'], [/^(ai|ay|ei|ey)/, 'ei'], [/^(oa|oe)/, 'ou'], [/^(oi|oy)/, 'Oi'], [/^igh/, 'Ai'], [/^(au|aw)/, 'O'], [/^ck/, 'K'], [/^ng/, 'N'], [/^wh/, 'W'], [/^qu/, 'KW'], [/^[bp]+/, 'P'], [/^m+/, 'M'], [/^[fv]+/, 'F'], [/^w/, 'W'], [/^[szx]+/, 'S'], [/^j/, 'C'], [/^[td]+/, 'T'], [/^n+/, 'N'], [/^[lr]+/, 'L'], [/^[ckgq]+/, 'K'], [/^h/, 'H'], [/^a/, 'E'], [/^e$/, ''], [/^e/, 'e'], [/^[iy]/, 'i'], [/^o/, 'O'], [/^u/, 'O']];
  const english = (w) => { let s = w.toLowerCase(), o = ''; if (/^(i|my|by|hi)$/.test(s)) return { i: 'Ai', my: 'MAi', by: 'PAi', hi: 'HAi' }[s]; while (s) { const r = EN.find(([q]) => q.test(s)); if (!r) { s = s.slice(1); continue; } o += r[1]; s = s.slice(s.match(r[0])[0].length); } return o || 'e'; };
  // [{ k: ধ্বনি }] ; '_' = থামার জায়গা (শব্দের ফাঁক hard: 0, দাঁড়ি-কমা hard: 1)
  B3.speech = (text) => {
    const L = [{ k: '_', hard: 1 }]; for (const m of String(text || '').matchAll(/([\u0980-\u09ff]+)|([0-9])|([A-Za-z']+)|([।.?!,;:\n—–…]+)/g)) {
      if (m[4]) { L[L.length - 1].k === '_' ? (L[L.length - 1].hard = 1) : L.push({ k: '_', hard: 1 }); continue; }
      const w = m[1] ? m[1].split(/([০-৯])/).filter(Boolean).map((x) => (/[০-৯]/.test(x) ? bangla(NUM[x.charCodeAt(0) - 0x9e6]) : bangla(x))).join('') : m[2] ? bangla(NUM[+m[2]]) : english(m[3]); if (!w) continue;
      for (const c of w) { const p = L[L.length - 1]; if (p.k === c && U[c][5] !== 'v') { p.x = 1.5; continue; } L.push({ k: c }); } L.push({ k: '_', hard: 0 });
    } L[L.length - 1].hard = 1; return L;
  };

  /* ---------- ২. আওয়াজ থেকে মাপ ---------- */
  const N = 512, SRX = 16000, win = Float32Array.from({ length: 400 }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / 399)), cs = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sn = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
  const fft = (re, im) => { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, q = N / s; for (let i = 0; i < N; i += s) for (let k = 0; k < h; k++) { const a = i + k, b = a + h, c = cs[k * q], d = -sn[k * q], x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } } };
  const norm = (a, on, lo, hi) => { const s = Array.from(a).filter((_, i) => on[i]).sort((x, y) => x - y); if (s.length < 5) return a.map(() => 0.5); const A = s[Math.floor(s.length * lo)], B = s[Math.floor(s.length * hi)]; return a.map((v) => cl((v - A) / Math.max(1e-6, B - A), 0, 1)); };
  const soft = (a, r) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const j = i + k; if (j >= 0 && j < a.length) { const w = 1 - Math.abs(k) / (r + 1); s += a[j] * w; n += w; } } o[i] = s / n; } return o; };
  B3.listenTo = (b) => {
    if (b.heard) return b.heard; const c = b.getChannelData(0), st = b.sampleRate / SRX, n = Math.max(1, Math.ceil(b.duration * HZ)), E = new Float32Array(n), hi = new Float32Array(n), f1 = new Float32Array(n), f2 = new Float32Array(n), re = new Float32Array(N), im = new Float32Array(N), box = Math.max(1, Math.round(st));
    for (let i = 0; i < n; i++) {
      re.fill(0); im.fill(0); const s0 = Math.round(i / HZ * b.sampleRate) - Math.round(200 * st); let e = 0;
      for (let k = 0; k < 400; k++) { const p = s0 + Math.floor(k * st); let v = 0; for (let q = 0; q < box; q++) v += c[p + q] || 0; v /= box; e += v * v; re[k] = v * win[k]; } // box গড় = ১৬ kHz এ নামানো
      E[i] = Math.log10(e / 400 + 1e-9); fft(re, im); const band = (lo, up) => { let s = 0, m = 0; for (let k = Math.round(lo * N / SRX); k < up * N / SRX; k++) { const w = Math.sqrt(re[k] * re[k] + im[k] * im[k]); s += w; m += w * k * SRX / N; } return [s, s ? m / s : 0]; };
      const all = band(80, 7500), h = band(3200, 7500); hi[i] = h[0] / (all[0] || 1); f1[i] = band(230, 1050)[1]; f2[i] = band(1000, 2900)[1];
    }
    const s = Array.from(E).sort((x, y) => x - y), top = s[Math.floor(n * 0.95)], floor = Math.max(s[Math.floor(n * 0.03)], top - 4.2), e = E.map((v) => cl((v - floor) / Math.max(0.8, top - floor), 0, 1)), on = Array.from(e, (v) => v > 0.45);
    return (b.heard = { n, e: soft(e, 1), hi: soft(norm(hi, on, 0.1, 0.97), 1), f1: soft(norm(f1, on, 0.1, 0.92), 2), f2: soft(norm(f2, on, 0.1, 0.92), 2) });
  };

  /* ---------- ৩. ধ্বনি কোন সময়ে ---------- */
  const cost = (u, h, i) => {
    const e = h.e[i], s = h.hi[i]; switch (u[5]) {
      case '_': return e * 2.6; case 'v': return (1 - e) * 1.7 + s * 0.9 + Math.abs(h.f1[i] - u[6]) * 0.75 + Math.abs(h.f2[i] - u[7]) * 0.65; case 's': return (1 - s) * 1.5 + (e < 0.35 ? 0.5 : 0); case 'c': return (1 - s) * 0.8 + Math.abs(e - 0.6) * 0.6;
      case 'p': return Math.max(0, e - 0.5) * 2.2 + s * 0.25; case 'f': return Math.max(0, e - 0.65) * 1.2 + (1 - s) * 0.35; case 'm': return Math.abs(e - 0.72) * 1.1 + s * 0.9 + h.f1[i] * 0.45; case 'h': return Math.abs(e - 0.6) * 0.7 + 0.15; default: return Math.abs(e - 0.78) * 0.9 + s * 0.8 + 0.1;
    }
  };
  const align = (L, h) => {
    const n = h.n, m = L.length, want = L.map((x) => (x.k === '_' ? 0 : U[x.k][4] * (x.x || 1))), sum = want.reduce((a, b) => a + b, 0); let loud = 0; for (let i = 0; i < n; i++) if (h.e[i] > 0.3) loud++;
    const rate = cl(loud / Math.max(1, sum), 0.35, 3), INF = 1e9, W = n + 1, D = new Float32Array(W).fill(INF), back = []; let cur = D; cur[0] = 0; let acc = 0;
    for (let j = 0; j < m; j++) {
      const u = U[L[j].k], nx = new Float32Array(W).fill(INF), bk = new Int32Array(W).fill(-1), C = new Float32Array(W); acc += want[j];
      const mid = acc / Math.max(1, sum) * n, band = Math.max(150, n * 0.3), lo = Math.max(0, Math.floor(mid - band)), up = Math.min(n, Math.ceil(mid + band)); for (let i = Math.max(0, lo - 130); i < up; i++) C[i + 1] = C[i] + cost(u, h, i); // সরু ফিতার ভেতরে খোঁজা, লম্বা কথাতেও দ্রুত
      if (u[5] === '_') { let best = INF, from = -1; for (let t = Math.max(0, lo - 130); t <= up; t++) { const q = cur[t]; if (t > 0) best += h.e[t - 1] * 2.6 + (L[j].hard ? 0 : 0.012); if (q < best) { best = q; from = t; } if (t >= lo) { nx[t] = best + (L[j].hard ? (t - from < 3 ? 0.5 : 0) : t - from > 0 ? 0.6 : 0); bk[t] = from; } } }
      else { const ex = Math.max(2.5, want[j] * rate), dm = Math.min(120, Math.max(8, Math.ceil(ex * 3.2))); const pen = new Float32Array(dm + 1); for (let d = 2; d <= dm; d++) pen[d] = 1.5 * Math.log(d / ex) ** 2;
        for (let t = lo; t <= up; t++) { let best = INF, from = -1; for (let d = 2; d <= dm && d <= t; d++) { const q = cur[t - d]; if (q >= INF) continue; const v = q + C[t] - C[t - d] + pen[d]; if (v < best) { best = v; from = t - d; } } nx[t] = best; bk[t] = from; } }
      back.push(bk); cur = nx;
    }
    if (cur[n] >= INF) return null; const out = []; let t = n; for (let j = m - 1; j >= 0; j--) { const s = back[j][t]; if (s < 0) return null; out.push([s, t]); t = s; } return out.reverse();
  };
  // আওয়াজ না থাকলে: লেখার দৈর্ঘ্য অনুযায়ী সমান ভাগে
  const spread = (L, n) => { const w = L.map((x) => (x.k === '_' ? (x.hard ? 12 : 1) : U[x.k][4] * (x.x || 1))), s = w.reduce((a, b) => a + b, 0); let t = 0; return w.map((v) => { const a = t; t += v / s * n; return [Math.round(a), Math.round(t)]; }); };

  /* ---------- মুখের আকারের রেখা ---------- */
  const TG = { T: 1, N: 1, L: 0.95, S: 0.55, C: 0.7, i: 0.35, e: 0.2, K: 0.3 }, FN = { C: 0.45, S: 0.3, W: 0.5, u: 0.3, o: 0.2 }; // জিভ তোলা (ত ন ল), ঠোঁট সামনে (চ শ উ)
  const shape = (L, seg, n, h) => {
    const o = new Float32Array(n), w = new Float32Array(n), c = new Float32Array(n), f = new Float32Array(n), on = new Float32Array(n), tg = new Float32Array(n), fn = new Float32Array(n), W = L.map((x) => (x.k === '_' ? 0 : U[x.k][1]));
    for (let j = 0; j < L.length; j++) if (W[j] === null) { const p = W[j - 1] ?? 0; let q = null; for (let k = j + 1; k < L.length && k < j + 3; k++) if (L[k].k !== '_' && U[L[k].k][1] !== null) { q = U[L[k].k][1]; break; } W[j] = q === null ? p * 0.6 : p * 0.35 + q * 0.65; } // সামনের স্বরের জন্য ঠোঁট আগেই তৈরি হয়
    L.forEach((x, j) => { const u = U[x.k], [a, b] = seg[j], quiet = x.k === '_' && b - a > 14; for (let i = a; i < b && i < n; i++) { const e = h ? h.e[i] : 0.85; o[i] = x.k === '_' ? (quiet ? 0 : -1) : u[0] * (u[5] === 'v' ? 0.62 + 0.45 * e : 1); w[i] = W[j]; on[i] = quiet ? 0 : 1; tg[i] = TG[x.k] || 0; fn[i] = FN[x.k] || 0; } });
    for (let i = 0, last = 0; i < n; i++) { if (o[i] < 0) o[i] = last * 0.5; else last = o[i]; } // শব্দের ছোট ফাঁকে মুখ পুরো বন্ধ হয় না
    const O = soft(o, 5), S = { n, o: O, w: soft(w, 7), c, f, on: soft(on, 9), tg: soft(tg, 3), fn: soft(fn, 5) };
    L.forEach((x, j) => { const u = U[x.k], [a, b] = seg[j]; if (!u[2] && !u[3]) return; const mid = (a + b) / 2, r = Math.max(2.4, (b - a) / 2), rp = cl((b - a) * 0.7, 4.5, 12); for (let i = Math.max(0, Math.floor(mid - r - rp - 1)); i < Math.min(n, mid + r + rp + 1); i++) { const k = B3.smooth((r + rp - 0.5 - Math.abs(i + 0.5 - mid)) / rp); if (u[2]) { c[i] = Math.max(c[i], k); O[i] *= 1 - k; } else { f[i] = Math.max(f[i], k); O[i] = O[i] * (1 - k) + 0.07 * k; } } }); // প ব ম: ঠোঁট সত্যিই ছোঁয়
    return S;
  };
  // লেখা ছাড়া (গান, রেকর্ড): শুধু আওয়াজ থেকে আন্দাজ
  const byEar = (h) => { const n = h.n, o = new Float32Array(n), w = new Float32Array(n), on = new Float32Array(n); for (let i = 0; i < n; i++) { const v = cl((h.e[i] - 0.42) / 0.5, 0, 1); on[i] = v > 0.05 ? 1 : 0; o[i] = v * (0.25 + 0.7 * h.f1[i]) * (1 - 0.6 * h.hi[i]); w[i] = (h.f2[i] - 0.45) * 1.7 * v; } return { n, o: soft(o, 3), w: soft(w, 6), c: new Float32Array(n), f: new Float32Array(n), on: soft(on, 9) }; };
  B3.lipTrack = (b, text, dur) => {
    const key = text || ''; if (b) { b.tracks = b.tracks || new Map(); if (b.tracks.has(key)) return b.tracks.get(key); }
    let L = key ? B3.speech(key) : [], S; if (L.length < 3) L = []; if (b) { const h = B3.listenTo(b), seg = L.length && align(L, h); S = seg ? shape(L, seg, h.n, h) : byEar(h); S.seg = seg; S.L = L; b.tracks.set(key, S); return S; }
    const n = Math.max(1, Math.round(dur * HZ)); return L.length ? shape(L, spread(L, n), n, null) : null;
  };
  const made = new Map(), REST = { o: 0, w: 0, c: 0, f: 0, on: 0, tg: 0, fn: 0 }, LEAD = 0.035; // চোখে মিলতে ঠোঁট আওয়াজের একটু আগে নড়ে
  B3.lipsAt = (says, t) => {
    for (const c of says || []) {
      if (t < c.start - LEAD || t >= c.start + c.dur) continue; const b = c.src && B3.soundNow(c.src); if (c.src && !b) continue; // আওয়াজ এখনো খোলেনি
      const text = c.src && c.said ? c.said : c.tts && c.src ? c.tts.text || c.text : c.text; // said: ভাগ করা রেকর্ডের পুরো কথা
      let S; if (b) S = B3.lipTrack(b, text); else { const k = text + '|' + c.dur; S = made.get(k); if (S === undefined) { if (made.size > 300) made.clear(); made.set(k, (S = B3.lipTrack(null, text, c.dur))); } } if (!S) continue;
      const x = (t - c.start + (c.src ? c.off || 0 : 0) + LEAD) * HZ, i = Math.floor(x), k = x - i, g = (a) => (!a || i < 0 || i >= S.n ? 0 : a[i] + ((a[i + 1] || 0) - a[i]) * k); return { o: g(S.o), w: g(S.w), c: g(S.c), f: g(S.f), on: g(S.on), tg: g(S.tg), fn: g(S.fn) };
    } return REST;
  };
  B3.mouthAt = (says, t) => B3.lipsAt(says, t).o;
})(window.B3);
