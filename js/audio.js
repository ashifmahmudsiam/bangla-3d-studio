/* audio.js: বিল্ট-ইন মিউজিক ও সাউন্ড (সব কোড দিয়ে তৈরি, কপিরাইট নেই), কণ্ঠ রেকর্ড, ঠোঁট মেলানো আর মিক্সিং */
(function (B3) {
  'use strict';
  const SR = 44100, TAU = Math.PI * 2;
  const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
  const hz = (n) => 220 * Math.pow(2, n / 12);

  /* ---------- বাদ্যযন্ত্র ---------- */
  const I = {
    pluck(o, at, f, v = 0.4, d = 1.2, br = 0.5) { // দোতারা
      const N = Math.round(SR / f), r = B3.rng(Math.round(f * 7 + at * 100)), b = new Float32Array(N); let p = 0;
      for (let i = 0; i < N; i++) { p = br * (r() * 2 - 1) + (1 - br) * p; b[i] = p; }
      const s = Math.round(at * SR), n = Math.min(o.length - s, d * SR); let j = 0;
      for (let i = 0; i < n; i++) { const x = b[j], k = (j + 1) % N; b[j] = 0.4975 * (x + b[k]); j = k; o[s + i] += x * v * Math.min(1, (n - i) / 900); }
    },
    flute(o, at, f, v = 0.2, d = 0.6) { // বাঁশি
      const s = Math.round(at * SR), n = Math.min(o.length - s, d * SR), r = B3.rng(3); let ph = 0, ns = 0;
      for (let i = 0; i < n; i++) { const t = i / SR, e = Math.min(1, t / 0.07) * Math.min(1, (n - i) / (0.09 * SR)); ph += TAU * f * (1 + 0.006 * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 3)) / SR; ns = ns * 0.93 + (r() * 2 - 1) * 0.07; o[s + i] += v * e * (Math.sin(ph) + 0.28 * Math.sin(2 * ph) + 0.09 * Math.sin(3 * ph) + ns * 0.5); }
    },
    dha(o, at, v = 0.7) { const s = Math.round(at * SR), n = Math.min(o.length - s, 0.42 * SR); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * (72 + 95 * Math.exp(-t * 26)) / SR; o[s + i] += v * Math.sin(ph) * Math.exp(-t * 9); } },
    tin(o, at, v = 0.3, f = 420) { const s = Math.round(at * SR), n = Math.min(o.length - s, 0.16 * SR), r = B3.rng(9); for (let i = 0; i < n; i++) { const t = i / SR; o[s + i] += v * (Math.sin(TAU * f * t) * 0.6 + Math.sin(TAU * f * 1.52 * t) * 0.3 + (r() * 2 - 1) * 0.5 * Math.exp(-t * 130)) * Math.exp(-t * 26); } },
    shk(o, at, v = 0.1, d = 0.07) { const s = Math.round(at * SR), n = Math.min(o.length - s, d * SR), r = B3.rng(Math.round(at * 99)); let q = 0; for (let i = 0; i < n; i++) { const x = r() * 2 - 1; o[s + i] += v * (x - q) * Math.exp(-i / SR * 45); q = x; } },
    bell(o, at, f, v = 0.2, d = 1.4) { const s = Math.round(at * SR), n = Math.min(o.length - s, d * SR); for (let i = 0; i < n; i++) { const t = i / SR; o[s + i] += v * (Math.sin(TAU * f * t) * Math.exp(-t * 3) + 0.4 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 6) + 0.2 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 10)) * Math.min(1, (n - i) / 400); } },
    pad(o, at, fs, v = 0.06, d = 4) { const s = Math.round(at * SR), n = Math.min(o.length - s, d * SR); for (const f of fs) for (const q of [0.997, 1.003]) for (let i = 0; i < n; i++) { const t = i / SR, e = Math.min(1, t / 0.9) * Math.min(1, (d - t) / 0.9); o[s + i] += v * e * (Math.sin(TAU * f * q * t) + 0.35 * Math.sin(TAU * 2 * f * q * t) + 0.12 * Math.sin(TAU * 3 * f * q * t)); } },
    bass(o, at, f, v = 0.3, d = 0.4) { const s = Math.round(at * SR), n = Math.min(o.length - s, d * SR); for (let i = 0; i < n; i++) { const t = i / SR; o[s + i] += v * (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t)) * Math.min(1, t * 90) * Math.exp(-t * 4) * Math.min(1, (n - i) / 400); } },
    snare(o, at, v = 0.25) { const s = Math.round(at * SR), n = Math.min(o.length - s, 0.16 * SR), r = B3.rng(5); for (let i = 0; i < n; i++) { const t = i / SR; o[s + i] += v * ((r() * 2 - 1) * Math.exp(-t * 28) + Math.sin(TAU * 190 * t) * Math.exp(-t * 34)); } }
  };

  /* সুর: এখানে নিয়ম মেনে নতুন সুর তৈরি হয়; কোনো পরিচিত গানের নকল নয় */
  const melody = (seed, scale, bars, density) => {
    const r = B3.rng(seed), ph = () => { let d = 2 + Math.floor(r() * 3); const p = []; for (let i = 0; i < 16; i++) { if (i % 4 === 0 || r() < density) { d = B3.clamp(d + Math.floor(r() * 5) - 2, 0, scale.length + 3); p.push([i, d]); } } return p; };
    const A = ph(), B = ph(), C = ph(), order = [A, B, A, C], out = [];
    for (let b = 0; b < bars; b++) { const p = order[b % 4]; p.forEach(([i, d], k) => { let q = d; if (b === bars - 1 && k === p.length - 1) q = 0; out.push([b * 16 + i, scale[q % scale.length] + 12 * Math.floor(q / scale.length), ((p[k + 1] || [16])[0] - i)]); }); }
    return out;
  };
  const MAJ5 = [0, 2, 4, 7, 9], KHAM = [0, 2, 4, 5, 7, 9, 10], BHAI = [0, 1, 4, 5, 7, 8, 11], MIN5 = [0, 3, 5, 7, 10];
  const song = (bpm, bars, fn) => () => { const st = 60 / bpm / 4, o = buf(bars * 16 * st + 0.001); fn(o, st, bars); return o; };
  const echo = (o, d, g) => { const n = Math.round(d * SR), L = o.length; const c = Float32Array.from(o); for (let k = 1; k < 4; k++) { const v = Math.pow(g, k); for (let i = 0; i < L; i++) o[(i + n * k) % L] += c[i] * v; } };

  B3.MUSIC = {
    folk: { n: ['লোকগান: দোতারা ও ঢোল', 'Folk: dotara and dhol'], f: song(104, 8, (o, s, B) => { melody(12, KHAM, B, 0.55).forEach(([i, n, l]) => I.pluck(o, i * s, hz(n + 2), 0.42, Math.min(1.4, l * s + 0.5))); for (let b = 0; b < B; b++) { for (const i of [0, 6, 8, 14]) I.dha(o, (b * 16 + i) * s, 0.5); for (const i of [3, 4, 10, 11, 12]) I.tin(o, (b * 16 + i) * s, 0.2); for (let i = 0; i < 16; i += 2) I.shk(o, (b * 16 + i) * s, 0.05); I.bass(o, b * 16 * s, hz(-10), 0.2, 0.8); } }) },
    river: { n: ['নদীর সুর: বাঁশি', 'River: flute'], f: song(66, 6, (o, s, B) => { melody(31, KHAM, B, 0.22).forEach(([i, n, l]) => I.flute(o, i * s, hz(n + 14), 0.17, l * s * 0.96)); for (let b = 0; b < B; b++) I.pad(o, b * 16 * s, [hz(-10), hz(-3), hz(2)], 0.03, 16 * s); echo(o, 0.36, 0.33); }) },
    utshob: { n: ['উৎসবের ঢোল', 'Festival drums'], f: song(132, 8, (o, s, B) => { for (let b = 0; b < B; b++) { for (const i of [0, 3, 6, 8, 11, 14]) I.dha(o, (b * 16 + i) * s, 0.6); for (const i of [2, 4, 5, 7, 10, 12, 13, 15]) I.tin(o, (b * 16 + i) * s, 0.24, i % 2 ? 520 : 400); for (let i = 0; i < 16; i += 4) I.bell(o, (b * 16 + i) * s, 2100, 0.05, 0.25); } melody(44, MAJ5, B, 0.6).forEach(([i, n, l]) => { I.flute(o, i * s, hz(n + 14), 0.13, l * s * 0.9); I.pluck(o, i * s, hz(n + 2), 0.22, 0.4); }); }) },
    kids: { n: ['ছোটদের মজার সুর', 'Playful kids'], f: song(116, 8, (o, s, B) => { melody(7, MAJ5, B, 0.5).forEach(([i, n]) => I.bell(o, i * s, hz(n + 15), 0.2, 0.6)); for (let b = 0; b < B; b++) { const c = [0, 5, 7, 0][b % 4]; for (const i of [0, 8]) I.bass(o, (b * 16 + i) * s, hz(c - 9), 0.3); for (const i of [4, 12]) { I.pluck(o, (b * 16 + i) * s, hz(c + 7), 0.16, 0.3); I.pluck(o, (b * 16 + i) * s, hz(c + 10), 0.16, 0.3); I.shk(o, (b * 16 + i) * s, 0.12); } } }) },
    sad: { n: ['দুঃখের সুর', 'Sad'], f: song(58, 6, (o, s, B) => { melody(23, MIN5, B, 0.16).forEach(([i, n, l]) => I.flute(o, i * s, hz(n + 9), 0.17, l * s)); for (let b = 0; b < B; b++) { const c = [0, -4, -2, 0][b % 4]; I.pad(o, b * 16 * s, [hz(c - 3), hz(c), hz(c + 4)], 0.03, 16 * s); } echo(o, 0.42, 0.36); }) },
    desh: { n: ['দেশের জন্য (কুচকাওয়াজ)', 'Patriotic march'], f: song(108, 8, (o, s, B) => { melody(58, [0, 2, 4, 5, 7, 9, 11], B, 0.32).forEach(([i, n, l]) => { I.flute(o, i * s, hz(n + 3), 0.16, l * s * 0.92); I.flute(o, i * s, hz(n + 15), 0.07, l * s * 0.92); }); for (let b = 0; b < B; b++) { const c = [0, 5, 7, 0][b % 4]; for (const i of [0, 8]) { I.dha(o, (b * 16 + i) * s, 0.5); I.bass(o, (b * 16 + i) * s, hz(c - 9), 0.25, 0.6); } for (const i of [4, 10, 11, 12, 14, 15]) I.snare(o, (b * 16 + i) * s, 0.12); I.pad(o, b * 16 * s, [hz(c + 3), hz(c + 7), hz(c + 10)], 0.02, 16 * s); } }) },
    ad: { n: ['বিজ্ঞাপনের সুর', 'Upbeat promo'], f: song(120, 8, (o, s, B) => { for (let b = 0; b < B; b++) { const c = [0, 7, 9, 5][b % 4]; for (const i of [0, 4, 8, 12]) I.dha(o, (b * 16 + i) * s, 0.45); for (const i of [4, 12]) I.snare(o, (b * 16 + i) * s, 0.2); for (let i = 2; i < 16; i += 4) I.shk(o, (b * 16 + i) * s, 0.12); for (const i of [0, 3, 6, 8, 11, 14]) { I.bass(o, (b * 16 + i) * s, hz(c - 21), 0.28, 0.25); for (const q of [0, 4, 7]) I.pluck(o, (b * 16 + i) * s, hz(c + q + 3), 0.1, 0.3, 0.7); } } melody(91, MAJ5, B, 0.35).forEach(([i, n]) => I.bell(o, i * s, hz(n + 15), 0.11, 0.5)); }) },
    calm: { n: ['শান্ত আবহ', 'Calm ambience'], f: song(60, 6, (o, s, B) => { for (let b = 0; b < B; b++) { const c = [0, 5, -3, 0][b % 4]; I.pad(o, b * 16 * s, [hz(c - 9), hz(c - 2), hz(c + 3), hz(c + 7)], 0.032, 16 * s); } }) },
    suspense: { n: ['রহস্য / ভয়', 'Suspense'], f: song(76, 6, (o, s, B) => { for (let b = 0; b < B; b++) { I.pad(o, b * 16 * s, [hz(-21), hz(-20 + (b % 2) * 5), hz(-15)], 0.04, 16 * s); for (const i of [0, 3]) I.dha(o, (b * 16 + i) * s, 0.4); } melody(66, BHAI, B, 0.1).forEach(([i, n]) => I.bell(o, i * s, hz(n + 12), 0.08, 2)); echo(o, 0.31, 0.4); }) }
  };

  const noise = (sec, lp, v, seed = 1) => { const o = buf(sec), r = B3.rng(seed); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { a += (r() * 2 - 1 - a) * lp; b += (a - b) * lp; o[i] = b * v; } const n = Math.min(4000, o.length >> 2); for (let i = 0; i < n; i++) { const k = i / n; o[i] = o[i] * k + o[o.length - n + i] * (1 - k); } return o.subarray(0, o.length - n); };
  const chirp = (o, at, f0, f1, d, v) => { const s = Math.round(at * SR), n = Math.min(o.length - s, d * SR); let p = 0; for (let i = 0; i < n; i++) { const k = i / n; p += TAU * (f0 + (f1 - f0) * k) / SR; o[s + i] += v * Math.sin(p) * Math.sin(Math.PI * k); } };
  const env = (o, f) => { for (let i = 0; i < o.length; i++) o[i] *= f(i / SR); return o; };
  B3.AMB = {
    birds: { n: ['পাখির ডাক', 'Birds'], f: () => { const o = noise(9, 0.03, 0.12, 2), r = B3.rng(8); for (let i = 0; i < 26; i++) { const t = r() * 8, f = 2300 + r() * 1900; for (let k = 0; k < 2 + r() * 3; k++) chirp(o, t + k * 0.12, f, f * (r() > 0.5 ? 1.25 : 0.8), 0.09, 0.07); } return o; } },
    night: { n: ['ঝিঁঝি পোকা', 'Crickets'], f: () => { const o = noise(6, 0.02, 0.1, 3); for (let i = 0; i < o.length; i++) { const t = i / SR, g = Math.max(0, Math.sin(TAU * 16 * t)) * (Math.sin(TAU * 0.5 * t) > -0.4 ? 1 : 0); o[i] += 0.045 * Math.sin(TAU * 4300 * t) * g; } return o; } },
    rain: { n: ['বৃষ্টির শব্দ', 'Rain'], f: () => { const o = noise(6, 0.55, 0.35, 4), r = B3.rng(5); for (let i = 0; i < 260; i++) chirp(o, r() * 5.7, 900 + r() * 1600, 500, 0.02, 0.05 * r()); return o; } },
    river: { n: ['নদী / সমুদ্রের ঢেউ', 'River and waves'], f: () => { const o = noise(8.1, 0.09, 1.9, 6), L = o.length / SR; return env(o, (t) => 0.4 + 0.35 * Math.sin(TAU * t * 2 / L)); } },
    city: { n: ['শহরের রাস্তা', 'City street'], f: () => { const o = noise(9, 0.025, 2.4, 7); for (const [t, f] of [[1.2, 410], [1.5, 410], [4.1, 330], [6.6, 520], [6.85, 520]]) { const s = Math.round(t * SR), n = 0.2 * SR; for (let i = 0; i < n; i++) o[s + i] += 0.05 * Math.sign(Math.sin(TAU * f * i / SR)) * Math.sin(Math.PI * i / n); } return o; } },
    train: { n: ['চলন্ত ট্রেন', 'Moving train'], f: () => { const o = noise(8.4, 0.06, 1.4, 21), r = B3.rng(9); for (let i = 0; i < 12; i++) for (const k of [0, 0.13]) { const s = Math.round((i * 0.7 + k) * SR); for (let j = 0; j < 0.09 * SR && s + j < o.length; j++) o[s + j] += (r() - 0.5) * 0.34 * Math.exp(-j / (0.018 * SR)) + 0.12 * Math.sin(TAU * 92 * j / SR) * Math.exp(-j / (0.03 * SR)); } return o; } },
    engine: { n: ['চলন্ত গাড়ি', 'Moving vehicle'], f: () => { const o = noise(8, 0.03, 1.2, 23); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += (0.07 * Math.sin(TAU * 46 * t) + 0.045 * Math.sin(TAU * 92 * t + 1) + 0.02 * Math.sin(TAU * 138 * t)) * (0.85 + 0.15 * Math.sin(TAU * 0.25 * t)); } return o; } }
  };
  B3.SFX = {
    ding: { n: ['টিং', 'Ding'], f: () => { const o = buf(1.4); I.bell(o, 0, 1180, 0.45); return o; } },
    schoolbell: { n: ['স্কুলের ঘণ্টা', 'School bell'], f: () => { const o = buf(3); for (let i = 0; i < 5; i++) I.bell(o, i * 0.45, 760, 0.45, 1.1); return o; } },
    trainhorn: { n: ['ট্রেনের হুইসেল', 'Train horn'], f: () => { const o = buf(2.3); for (const [a, d] of [[0, 0.7], [0.95, 1.2]]) for (let i = 0; i < d * SR; i++) { const t = i / SR, g = Math.min(1, t * 18, (d - t) * 7); for (const f of [311, 370, 466]) o[Math.round(a * SR) + i] += 0.12 * g * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2 * t) + 0.15 * Math.sin(TAU * f * 3 * t)); } return o; } },
    bushorn: { n: ['বাসের হর্ন', 'Bus horn'], f: () => { const o = buf(1.1); for (const [a, d] of [[0, 0.22], [0.36, 0.55]]) for (let i = 0; i < d * SR; i++) { const t = i / SR, g = Math.min(1, t * 60, (d - t) * 30); for (const f of [392, 494]) o[Math.round(a * SR) + i] += 0.1 * g * (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2 * t) + 0.3 * Math.sin(TAU * f * 3 * t)); } return o; } },
    rickbell: { n: ['রিকশার বেল', 'Rickshaw bell'], f: () => { const o = buf(1); for (let i = 0; i < 9; i++) I.bell(o, i * 0.07, 2450, 0.16, 0.3); return o; } },
    boing: { n: ['লাফের শব্দ', 'Boing'], f: () => { const o = buf(0.6); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += TAU * (170 + 260 * t + 45 * Math.sin(TAU * 17 * t)) / SR; o[i] = 0.45 * Math.sin(p) * Math.exp(-t * 5); } return o; } },
    whoosh: { n: ['হুশ', 'Whoosh'], f: () => env(noise(0.75, 0.25, 2.2, 9), (t) => Math.pow(Math.sin(Math.PI * B3.clamp(t / 0.65, 0, 1)), 2)) },
    pop: { n: ['পপ', 'Pop'], f: () => { const o = buf(0.12); chirp(o, 0, 320, 1100, 0.09, 0.7); return o; } },
    clap: { n: ['হাততালি', 'Applause'], f: () => { const o = buf(3.2), r = B3.rng(4); for (let i = 0; i < 340; i++) { const t = r() * 3, s = Math.round(t * SR), v = 0.16 * r() * Math.min(1, t * 3, (3.1 - t) * 1.6); let q = 0; for (let k = 0; k < 700 && s + k < o.length; k++) { const x = r() * 2 - 1; o[s + k] += v * (x + q) * Math.exp(-k / 130); q = x * 0.5; } } return o; } },
    thunder: { n: ['বজ্রপাত', 'Thunder'], f: () => env(noise(4, 0.05, 6, 12), (t) => Math.min(1, t * 20) * Math.exp(-t * 1.1) * (0.7 + 0.3 * Math.sin(t * 19))) },
    steps: { n: ['পায়ের শব্দ', 'Footsteps'], f: () => { const o = buf(2.9); for (let i = 0; i < 6; i++) { I.dha(o, i * 0.476, 0.16); I.shk(o, i * 0.476, 0.1, 0.09); } return o; } },
    knock: { n: ['দরজায় টোকা', 'Door knock'], f: () => { const o = buf(1); for (let i = 0; i < 3; i++) I.tin(o, i * 0.22, 0.6, 190); return o; } },
    drumroll: { n: ['ঢোলের তেহাই', 'Dhol roll'], f: () => { const o = buf(1.9); for (let i = 0; i < 15; i++) (i % 3 ? I.tin(o, i * 0.095, 0.3, 430) : I.dha(o, i * 0.095, 0.5)); I.dha(o, 1.45, 0.85); return o; } },
    tada: { n: ['জয়ের সুর', 'Ta-da'], f: () => { const o = buf(2); [[0, [3, 7, 10]], [0.17, [3, 7, 10]], [0.34, [8, 12, 15]]].forEach(([t, c], i) => c.forEach((n) => I.flute(o, t, hz(n), 0.13, i === 2 ? 1.3 : 0.14))); return o; } },
    rooster: { n: ['মোরগের ডাক', 'Rooster'], f: () => { const o = buf(1.9); [[0, 520, 700, 0.16], [0.2, 700, 900, 0.18], [0.42, 900, 1050, 0.4], [0.82, 1050, 560, 0.75]].forEach(([t, a, b, d]) => { chirp(o, t, a, b, d, 0.3); chirp(o, t, a * 2, b * 2, d, 0.16); chirp(o, t, a * 3, b * 3, d, 0.08); }); return o; } }
  };

  /* ---------- শব্দ খুঁজে আনা: 'm:folk', 'a:birds', 's:ding', 'f:<asset id>' ---------- */
  let ctx; const cache = new Map();
  /* গান আর কণ্ঠের ভারী হিসাব দ্বিতীয় core এ (soundwork.js)। না খুললে বা ভুল হলে null, তখন এখানেই হয়; ফল একই */
  const HOME = typeof document === 'undefined' ? '' : (document.currentScript || {}).src || ''; let W = null, nth = 0; const wait = new Map(), dead = () => { if (W) W.terminate(); W = false; wait.forEach((f) => f(null)); wait.clear(); };
  B3.offload = (job) => {
    if (W === null) try { W = new Worker(new URL('soundwork.js', HOME)); W.onerror = (e) => { e.preventDefault(); console.warn('soundwork', e.message); dead(); }; W.onmessage = ({ data: d }) => { if (d.up) return; if (!d.id) return dead(); const f = wait.get(d.id); wait.delete(d.id); if (d.err) console.warn('soundwork', d.err); if (f) f(d.o || null); }; W.postMessage({ rng: String(B3.rng), smooth: String(B3.smooth) }); } catch (e) { console.warn('soundwork', e); W = false; }
    if (!W) return Promise.resolve(null); return new Promise((ok) => { const id = ++nth; wait.set(id, ok); try { W.postMessage({ ...job, id }); } catch (e) { wait.delete(id); ok(null); } });
  };
  B3.actx = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 }));
  B3.soundName = (src) => { if (!src) return B3.T(['নেই', 'None']); const [k, id] = [src[0], src.slice(2).split('|')[0]]; const d = { m: B3.MUSIC, a: B3.AMB, s: B3.SFX }[k]; if (d) return d[id] ? B3.T(d[id].n) : '?'; return B3.asset(id) ? B3.asset(id).name : B3.T(['ফাইল পাওয়া যায়নি', 'Missing file']); };
  B3.loadSound = (src) => {
    if (!src) return Promise.resolve(null);
    if (!cache.has(src)) cache.set(src, (async () => {
      const k = src[0], [id, tag, fx] = src.slice(2).split('|'); let b;
      if (tag || fx) { const a = await B3.loadSound(k + ':' + id); if (!a) return null; const c = a.getChannelData(0), x = new Float32Array(c); for (let j = 1; j < a.numberOfChannels; j++) { const e = a.getChannelData(j); for (let i = 0; i < x.length; i++) x[i] += e[i]; } const kd = tag && B3.voiceDef(tag.match(/^[a-z]*/)[0]); let o = await B3.offload({ x, sr: a.sampleRate, tag, clean: fx === 'n', ...(kd && { kind: kd }) }); if (!o) { const q = fx === 'n' ? B3.cleanVoice(x, a.sampleRate) : x; o = tag ? B3.ageVoice(q, a.sampleRate, tag) : q; } b = new AudioBuffer({ length: o.length, sampleRate: a.sampleRate, numberOfChannels: 1 }); b.copyToChannel(o, 0); b.lip = a.lip; b.ready = true; done.set(src, b); return b; } // বয়স অনুযায়ী কণ্ঠ
      if (k === 'f') { const a = B3.asset(id); if (!a) return null; b = await B3.actx().decodeAudioData(await a.blob.arrayBuffer()); }
      else {
        const d = { m: B3.MUSIC, a: B3.AMB, s: B3.SFX }[k]; if (!d || !d[id]) return null; await new Promise((r) => setTimeout(r)); const o = await B3.offload({ snd: k + ':' + id }) || d[id].f();
        let pk = 0; for (let i = 0; i < o.length; i++) pk = Math.max(pk, Math.abs(o[i])); if (pk > 0.89) for (let i = 0; i < o.length; i++) o[i] *= 0.89 / pk;
        b = new AudioBuffer({ length: o.length, sampleRate: SR, numberOfChannels: 1 }); b.copyToChannel(o, 0);
      }
      // ঠোঁট মেলানোর জন্য শব্দের জোর, সেকেন্ডে ৩০ বার
      if (k === 'f') { const c = b.getChannelData(0), w = Math.round(b.sampleRate / 30), e = new Float32Array(Math.ceil(c.length / w)); let mx = 0.02; for (let i = 0; i < e.length; i++) { let s = 0; for (let j = i * w; j < Math.min(c.length, (i + 1) * w); j++) s += c[j] * c[j]; e[i] = Math.sqrt(s / w); mx = Math.max(mx, e[i]); } for (let i = 0; i < e.length; i++) e[i] = Math.min(1, e[i] / mx * 1.35); b.lip = e; }
      b.ready = true; done.set(src, b); return b;
    })().catch((e) => { console.warn('sound failed', src, e); cache.delete(src); return null; }));
    return cache.get(src);
  };
  const done = new Map();
  B3.soundNow = (src) => done.get(src);
  // এই মুহূর্তে মুখ কতটা খোলা
  B3.mouthAt = (says, t) => {
    for (const c of says) {
      if (t < c.start || t >= c.start + c.dur) continue; const k = t - c.start, b = c.src && done.get(c.src);
      if (c.src && b && b.lip) { const v = b.lip[Math.floor(k * 30)] || 0; return v < 0.09 ? 0 : v; }
      if (!c.text) continue; if (k > c.dur - 0.15) return 0;
      return Math.max(0, 0.42 + 0.4 * Math.sin(k * 17) * Math.sin(k * 5.3 + 1) + 0.2 * Math.sin(k * 29));
    }
    return 0;
  };

  /* ---------- পুরো ভিডিওর সব শব্দের তালিকা; প্রিভিউ আর এক্সপোর্ট দুটোই এটা ব্যবহার করে ---------- */
  // ভাগ করা টুকরা গায়ে গায়ে থাকলে একটানা বাজে: জোড়ায় শব্দ কমে না, পেছনের গানও ওঠানামা করে না
  const seam = (E, e) => { const p = e.off && E.find((x) => x.src === e.src && x.vol === e.vol && !!x.loop === !!e.loop && !x.fade && !e.fi && !x.fo && JSON.stringify(x.env || 0) === JSON.stringify(e.env || 0) && Math.abs(x.at + x.dur - e.at) < 0.015 && Math.abs(x.off + x.dur - e.off) < 0.015); if (p) { p.dur = e.at + e.dur - p.at; if (e.fo) p.fo = e.fo; } else E.push(e); };
  // fade আর জোর ওঠানামা থাকলে (voicework.js); fade out এর পরে লেজ থাকে না
  const shaped = (c) => ({ ...(c.fi > 0 && { fi: c.fi }), ...(c.fo > 0 && { fo: c.fo }), ...(c.env && c.env.length && { env: c.env }) });
  B3.voiceEvent = (o, c, at = 0, room = Infinity) => ({ src: B3.voiceSrc(o, c), at, dur: Math.min(c.dur + (c.tail || c.fo > 0 ? 0 : 0.25), room), off: c.off || 0, vol: c.vol ?? 1, ...shaped(c) });
  B3.soundEvents = (p, only = -1) => {
    const E = [], mute = (p.tl || {}).mute || {}, off = (c, s) => ({ music: p.music.off, amb: s.ambOff }[B3.edit.trackOf({ type: 'audio', c })] ?? mute.fx); let T = 0; const total = only < 0 ? B3.totalDur(p) : p.scenes[only].dur;
    p.scenes.forEach((s, i) => {
      if (only >= 0 && i !== only) return;
      if (s.amb && !s.ambOff) E.push({ src: s.amb, at: T, dur: s.dur, vol: 0.5, loop: true, fade: 0.35 });
      if (!mute.voice) for (const o of s.objs) for (const c of [...(o.says || [])].sort((a, b) => a.start - b.start)) if (c.src && c.start < s.dur) seam(E, B3.voiceEvent(o, c, T + c.start, s.dur - c.start));
      for (const c of [...s.audio].sort((a, b) => a.start - b.start)) if (c.start < s.dur && !off(c, s)) seam(E, { src: c.src, at: T + c.start, dur: Math.min(c.dur, s.dur - c.start), off: c.off || 0, vol: c.vol ?? 1, loop: !!c.loop, ...shaped(c) });
      T += s.dur;
    });
    if (p.music.src && !p.music.off) E.push({ src: p.music.src, at: 0, dur: total, vol: p.music.vol, loop: true, fade: 1.2, music: true });
    return E;
  };
  B3.schedule = async (ac, dest, ev, from = 0) => {
    const bufs = await Promise.all(ev.map((e) => B3.loadSound(e.src))), t0 = ac.currentTime + (ac.startRendering ? 0 : 0.06), nodes = [];
    const voices = ev.filter((e, i) => bufs[i] && e.src[0] === 'f' && !e.music);
    ev.forEach((e, i) => {
      const b = bufs[i]; if (!b || e.at + e.dur <= from) return;
      const n = ac.createBufferSource(), g = ac.createGain(), off = Math.max(0, from - e.at), st = t0 + Math.max(0, e.at - from), end = t0 + e.at + e.dur - from;
      n.buffer = b; n.loop = !!e.loop; n.connect(g).connect(dest);
      const f = Math.min(e.fade || 0.02, e.dur / 3); g.gain.setValueAtTime(e.vol, t0);
      if (e.music) for (const v of voices) { const a = t0 + v.at - from, z = a + v.dur; if (a > t0 && a < end) { g.gain.setValueAtTime(e.vol, a); g.gain.linearRampToValueAtTime(e.vol * 0.45, a + 0.15); g.gain.setValueAtTime(e.vol * 0.45, z); g.gain.linearRampToValueAtTime(e.vol, z + 0.3); } else if (a < t0 && z > t0) { g.gain.setValueAtTime(e.vol * 0.45, t0); g.gain.setValueAtTime(e.vol * 0.45, z); g.gain.linearRampToValueAtTime(e.vol, z + 0.3); } } // কথার সময় গান একটু আস্তে
      const fd = ac.createGain(); g.disconnect(); g.connect(fd).connect(dest); fd.gain.setValueAtTime(1, Math.max(t0, end - f)); fd.gain.linearRampToValueAtTime(0, Math.max(t0 + 0.001, end));
      if (e.fi || e.fo || e.env) { const sh = ac.createGain(); fd.disconnect(); fd.connect(sh).connect(dest); B3.shapeGain(sh.gain, e, off, st); }
      const o = n.loop ? (off + (e.off || 0)) % b.duration : off + (e.off || 0); if (!n.loop && o >= b.duration) return;
      n.start(st, o); n.stop(end); nodes.push(n);
    });
    return { t0, stop: () => nodes.forEach((n) => { try { n.stop(); } catch (_) { } }) };
  };
  // সবচেয়ে জোরের মাথাগুলো নরম করে নামানো (চিৎকার + গান + শব্দ একসাথে), নইলে ভিডিওতে ফেটে শোনায়; ০.৮ এর নিচে কিছু বদলায় না
  B3.softTop = (b) => { for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > 0.8) x[i] = Math.sign(x[i]) * (0.8 + 0.15 * Math.tanh((a - 0.8) / 0.15)); } } return b; };
  B3.renderMix = async (p, only, dur, from = 0, ev = B3.soundEvents(p, only)) => {
    if (!ev.length) return null;
    const oc = new OfflineAudioContext(2, Math.ceil(dur * 48000), 48000), lim = oc.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; lim.connect(oc.destination);
    await B3.schedule(oc, lim, ev, from); return B3.softTop(await oc.startRendering());
  };

  /* ---------- মাইকে কণ্ঠ রেকর্ড ---------- */
  B3.recorder = async () => {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }), r = new MediaRecorder(st), parts = [];
    r.ondataavailable = (e) => parts.push(e.data); r.start();
    return { stop: () => new Promise((ok) => { r.onstop = () => { st.getTracks().forEach((t) => t.stop()); ok(new Blob(parts, { type: r.mimeType })); }; r.stop(); }) };
  };
})(window.B3);
