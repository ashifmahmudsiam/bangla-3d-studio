/* voice.js: ২ থেকে ১০০ বছর বয়সের কণ্ঠ। রেকর্ড করা গলার সুর (pitch) আর গলার গড়ন (formant) আলাদা করে বদলানো হয়,
   তাই একজনের গলা থেকেই বাচ্চা, বড়, বুড়ো সবার কণ্ঠ হয়। সময় একই থাকে, ঠোঁট মেলানোও ঠিক থাকে।
   শব্দের src এর শেষে '|m9' বা '|f70' লেখা থাকলে audio.js এখানে পাঠায় (m = পুরুষ, f = নারী, তারপর বয়স)।
   পুরো চেহারা: '|ধরনবয়স*সুর@আবেগ|n'; raw = গলা যেমন আছে, n = noise কমানো (voicework.js)। */
(function (B3) {
  'use strict';
  const TAU = Math.PI * 2;
  const interp = (T, x) => { if (x <= T[0][0]) return T[0].slice(1); for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i], k = (x - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k); } return T[T.length - 1].slice(1); };
  // বয়স, স্বাভাবিক সুর (Hz), গলার গড়ন (বড় পুরুষ = ১; ছোট শরীরে বেশি)
  const TABLE = {
    m: [[2, 360, 1.42], [5, 300, 1.34], [9, 260, 1.26], [13, 210, 1.14], [16, 138, 1.04], [25, 120, 1], [50, 112, 0.98], [70, 126, 0.99], [100, 150, 1]],
    f: [[2, 370, 1.43], [5, 312, 1.36], [9, 272, 1.28], [13, 242, 1.22], [17, 220, 1.17], [25, 208, 1.16], [50, 188, 1.14], [70, 174, 1.12], [100, 186, 1.12]]
  };
  const SPEAKER = [[110, 1], [205, 1.15], [280, 1.29], [360, 1.42]]; // যিনি রেকর্ড করেছেন তার সুর থেকে গড়নের আন্দাজ
  B3.VOICES = { auto: ['চরিত্রের বয়স অনুযায়ী', "Match the character's age"], none: ['যেমন রেকর্ড, তেমন', 'As recorded'], m3: ['ছোট্ট ছেলে (৩)', 'Toddler boy (3)'], f3: ['ছোট্ট মেয়ে (৩)', 'Toddler girl (3)'], m9: ['ছেলে (৯)', 'Boy (9)'], f9: ['মেয়ে (৯)', 'Girl (9)'], m15: ['কিশোর (১৫)', 'Teen boy (15)'], f15: ['কিশোরী (১৫)', 'Teen girl (15)'], m30: ['পুরুষ (৩০)', 'Man (30)'], f30: ['নারী (৩০)', 'Woman (30)'], m50: ['মাঝবয়সী পুরুষ (৫০)', 'Man (50)'], f50: ['মাঝবয়সী নারী (৫০)', 'Woman (50)'], m75: ['বৃদ্ধ (৭৫)', 'Old man (75)'], f75: ['বৃদ্ধা (৭৫)', 'Old woman (75)'], m100: ['অতিবৃদ্ধ (১০০)', 'Very old man (100)'], f100: ['অতিবৃদ্ধা (১০০)', 'Very old woman (100)'] };
  // গল্পের কণ্ঠ: hz সুর, form গলার গড়ন (কম = বিরাট শরীর), growl গর্জন, wob সুর কাঁপা [গতি, পরিমাণ], air হাওয়া, echo প্রতিধ্বনি, jit কর্কশ ভাঙা
  const KINDS = {
    rakshas: { n: ['রাক্ষস (ভারী গর্জন)', 'Rakshas (deep growl)'], hz: 76, form: 0.72, growl: 0.75, echo: 0.3, jit: 0.05 },
    rakshasi: { n: ['রাক্ষসী', 'Rakshasi (ogress)'], hz: 138, form: 0.86, growl: 0.6, echo: 0.25, jit: 0.06, wob: [6, 0.05] },
    rakburi: { n: ['বুড়ি রাক্ষসী', 'Old ogress'], hz: 168, form: 0.9, growl: 0.5, echo: 0.2, jit: 0.08, wob: [5.2, 0.09], air: 0.3 },
    khokkos: { n: ['খোক্কস (খসখসে)', 'Khokkos (raspy)'], hz: 118, form: 0.82, growl: 0.7, jit: 0.05, air: 0.25 },
    daini: { n: ['ডাইনি / কুটিল নারী', 'Witch / schemer'], hz: 292, form: 1.13, growl: 0.12, jit: 0.03, wob: [6.5, 0.07] },
    khude: { n: ['দেড় আঙুলে (খুব চিকন)', 'Tiny person (very thin)'], hz: 420, form: 1.62 },
    pakhi: { n: ['ব্যাঙ্গমা পাখি', 'Byangoma bird'], hz: 262, form: 1.2, wob: [9, 0.06], echo: 0.15 },
    parrot: { n: ['টিয়া / শুকপাখি', 'Parrot'], hz: 345, form: 1.42, growl: 0.35, jit: 0.07, wob: [13, 0.05] },
    owl: { n: ['পেঁচা', 'Owl'], hz: 182, form: 0.98, wob: [3.2, 0.13], air: 0.2, echo: 0.12 },
    monkey: { n: ['বানর', 'Monkey'], hz: 300, form: 1.3, wob: [10, 0.1], jit: 0.04 },
    fox: { n: ['শিয়াল (চতুর)', 'Fox (sly)'], hz: 178, form: 1.17, growl: 0.12, wob: [2.4, 0.1] },
    croc: { n: ['কুমির', 'Crocodile'], hz: 88, form: 0.78, growl: 0.45, jit: 0.03 },
    frog: { n: ['ব্যাঙ', 'Frog'], hz: 128, form: 0.95, growl: 0.8, jit: 0.02 },
    cat: { n: ['বিড়াল', 'Cat'], hz: 310, form: 1.32, wob: [2.8, 0.13] },
    turtle: { n: ['কচ্ছপ', 'Tortoise'], hz: 104, form: 0.88, wob: [3, 0.04], air: 0.25 },
    cow: { n: ['গাই', 'Cow'], hz: 128, form: 0.84, wob: [2.2, 0.07], growl: 0.15 },
    horse: { n: ['ঘোড়া', 'Horse'], hz: 145, form: 0.86, wob: [8, 0.07], jit: 0.03 },
    snake: { n: ['সাপ (হিসহিসে)', 'Snake (hissing)'], hz: 190, form: 1.05, air: 0.85, wob: [1.6, 0.06] },
    fish: { n: ['মাছ', 'Fish'], hz: 330, form: 1.38, wob: [7, 0.09], echo: 0.15 },
    gachh: { n: ['গাছ (ধীর, ফাঁপা)', 'Tree (slow, hollow)'], hz: 92, form: 0.8, air: 0.35, echo: 0.35, growl: 0.2 },
    bug: { n: ['ফড়িং / পোকা', 'Insect'], hz: 400, form: 1.5, growl: 0.4, wob: [22, 0.05] },
    batas: { n: ['বাতাস (ফিসফিসে)', 'Wind (breathy)'], hz: 150, form: 0.95, air: 1.1, echo: 0.35, wob: [0.8, 0.08] }
  };
  B3.addVoice = (k, d) => { KINDS[k] = d; B3.VOICES[k] = d.n; const f = B3.CHAR_FIELDS && B3.CHAR_FIELDS.find((x) => x.k === 'voice'); if (f) f.o.push({ v: k, n: d.n }); }; // packs/ থেকেও ডাকা হয়
  Object.entries(KINDS).forEach(([k, d]) => B3.addVoice(k, d));
  B3.voiceDef = (k) => (KINDS[k] ? [k, KINDS[k]] : null); // soundwork.js কে জানাতে: দলের (packs) কণ্ঠ সেখানে থাকে না
  B3.voiceOf = (p) => B3.voiceKind(p) + B3.yearsOf(p) + (p.vp && p.vp !== 1 ? '*' + p.vp : ''); // যেমন m9, rakshas40*0.95
  B3.ageHz = (k, y) => interp(TABLE[k], y)[0];
  // tts.fit: কণ্ঠটা এই বয়সের সুরেই বানানো (speak.js), তাই আর বদলানো লাগে না; বয়স পাল্টালে আবার বদলায়। tts.tag = তার বদলে যেটুকু সুর; tts.felt = আবেগটা কণ্ঠেই আছে (indic.js), tts.fx = তার উপর বাড়তি যেটুকু
  B3.voiceSrc = (o, c) => {
    if (!c.src || c.src[0] !== 'f') return c.src; const own = c.tts && c.tts.fx && (!c.emo || c.tts.felt === c.src + '|' + c.emo) && c.tts.fx.startsWith(c.src + '|') ? c.tts.fx.slice(c.src.length + 1) : '', base = !c.vfx || c.vfx === 'none' ? '' : c.vfx === 'auto' ? (c.tts && c.tts.fit === c.src + '|' + B3.voiceOf(o.p) ? c.tts.tag || '' : B3.voiceOf(o.p)) : c.vfx, e = c.emo && Object.hasOwn(B3.EMOTIONS, c.emo) && !(c.tts && c.tts.felt === c.src + '|' + c.emo) ? c.emo : own, k = Math.pow(2, (c.pitch || 0) / 12); let tag = base;
    if (e || k !== 1) { const [n, vp] = (base || 'raw').split('*'); tag = n + (k !== 1 || vp ? '*' + +((+vp || 1) * k).toFixed(4) : '') + (e && '@' + e); } return c.src + (tag || c.clean ? '|' + tag : '') + (c.clean ? '|n' : '');
  };

  // প্রতি ১০ মিলিসেকেন্ডে গলার সুর মাপা; ০ মানে সুর নেই (স, শ, চুপ)
  function track(x, sr) {
    const D = Math.max(1, Math.round(sr / 8000)), r = sr / D, n = Math.floor(x.length / D), y = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < D; j++) s += x[i * D + j]; y[i] = s / D; }
    const hop = r / 100, W = Math.round(r * 0.03), a = Math.floor(r / 520), b = Math.ceil(r / 70), N = Math.ceil(x.length / (sr / 100)), f = new Float32Array(N), E = new Float32Array(N); let mx = 0;
    for (let k = 0; k < N; k++) { const s = Math.round(k * hop); let e = 0; for (let i = s; i < s + W && i < n; i++) e += y[i] * y[i]; E[k] = Math.sqrt(e / W); mx = Math.max(mx, E[k]); }
    const c = new Float32Array(b + 2);
    for (let k = 0; k < N; k++) {
      const s = Math.round(k * hop - W / 2); if (E[k] < mx * 0.05 || s < 0 || s + W + b + 1 >= n) continue; let best = 0, e0 = 1e-9; for (let i = 0; i < W; i++) e0 += y[s + i] ** 2;
      for (let l = a - 1; l <= b + 1; l++) { let q = 0, e1 = 1e-9; for (let i = 0; i < W; i++) { const v = y[s + i + l]; q += y[s + i] * v; e1 += v * v; } c[l] = q / Math.sqrt(e0 * e1); if (l >= a && l <= b) best = Math.max(best, c[l]); }
      if (best < 0.6) continue; for (let l = a; l <= b; l++) if (c[l] >= best * 0.9 && c[l] >= c[l - 1] && c[l] >= c[l + 1]) { const d = c[l - 1] - 2 * c[l] + c[l + 1]; f[k] = r / (l + (d ? 0.5 * (c[l - 1] - c[l + 1]) / d : 0)); break; }
    }
    return f.map((v, i) => { if (!v) return 0; const w = []; for (let j = Math.max(0, i - 2); j <= Math.min(N - 1, i + 2); j++) if (f[j]) w.push(f[j]); w.sort((p, q) => p - q); return w[w.length >> 1]; });
  }
  B3.pitchOf = (x, sr) => { const v = [...track(x, sr)].filter(Boolean).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 0; };

  // আসল ফিসফিস: মুখের গড়ন (LPC) রেখে গলার কম্পনের জায়গায় শুধু হাওয়া। তাই সুর থাকে না, কথা বোঝা যায়
  B3.hushVoice = (x, sr) => {
    const n = x.length, p = Math.min(28, 2 + Math.round(sr / 1000)), W = Math.round(sr * 0.028), hop = W >> 2, e = new Float32Array(n), y = new Float32Array(n + W), rnd = B3.rng(17); for (let i = 0; i < n; i++) e[i] = x[i] - 0.95 * (i ? x[i - 1] : 0);
    const win = Float32Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * i / W)), f = new Float32Array(W), R = new Float64Array(p + 1), A = new Float64Array(p + 1), T = new Float64Array(p + 1), o = new Float64Array(W);
    for (let s = -W + hop; s < n; s += hop) {
      for (let i = 0; i < W; i++) f[i] = (e[s + i] || 0) * win[i]; for (let l = 0; l <= p; l++) { let q = 0; for (let i = l; i < W; i++) q += f[i] * f[i - l]; R[l] = q; } if (R[0] < 1e-7) continue; R[0] *= 1.0005;
      A.fill(0); A[0] = 1; let E = R[0]; for (let i = 1; i <= p; i++) { let k = R[i]; for (let j = 1; j < i; j++) k += A[j] * R[i - j]; k = -k / E; T.set(A); for (let j = 1; j < i; j++) A[j] = T[j] + k * T[i - j]; A[i] = k; E *= 1 - k * k; }
      const g = Math.sqrt(Math.max(0, E) / W / 0.375 * 3) * 0.6; for (let i = 0; i < W; i++) { let v = (rnd() * 2 - 1) * g; for (let j = 1; j <= p && j <= i; j++) v -= A[j] * o[i - j]; o[i] = v; if (s + i >= 0) y[s + i] += v * win[i]; }
    }
    let q = 0; const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = q = y[i] + 0.62 * q; return out; // আসল ফিসফিসে নিচু সুর কম, তাই পুরো ফেরানো হয় না
  };

  // TD-PSOLA: গলার প্রতিটা কম্পন আলাদা করে নতুন দূরত্বে আর নতুন মাপে বসানো
  B3.ageVoice = (x, sr, tag) => {
    const [, kind, yr, vp, em] = /^([a-z]+)(\d*)(?:\*([\d.]+))?(?:@(\w+))?$/.exec(tag) || [0, 'm', '30'], S = KINDS[kind], X = (em && B3.EMOTIONS[em]) || null, raw = kind === 'raw', age = B3.clamp(+yr || 30, 2, 100), young = S && kind !== 'khude' && kind !== 'bug' ? 1 - B3.smooth((age - 4) / 14) : 0, tune = (+vp || 1) * ((X && X.tune) || 1), f0 = track(x, sr), all = [...f0].filter(Boolean).sort((a, b) => a - b); if (!all.length) return x;
    const med = all[all.length >> 1], [target, form] = S ? [Math.min(430, S.hz * (1 + young * 0.8)), Math.min(1.62, S.form * (1 + young * 0.35))] : interp(TABLE[kind === 'f' ? 'f' : 'm'], age), pr = raw ? B3.clamp(tune, 0.45, 3.4) : B3.clamp(target * tune / med, S ? 0.28 : 0.45, S ? 4 : 3.4), fm = raw ? 1 : B3.clamp(form * Math.pow(tune, 0.3) / interp(SPEAKER, med)[0], S ? 0.55 : 0.68, S ? 1.7 : 1.5), aged = S || raw ? 0 : B3.smooth((age - 58) / 42), W = (S && S.wob) || [0, 0], W2 = (X && X.wob) || [0, 0], range = (X && X.range) || 1, jit = ((S && S.jit) || 0) + ((X && X.jit) || 0), n = x.length, at = (i) => f0[Math.min(f0.length - 1, Math.floor(i / sr * 100))];
    let hi = 0, lo = 0; for (let i = 0; i < n; i++) { hi = Math.max(hi, x[i]); lo = Math.max(lo, -x[i]); } const sg = hi >= lo ? 1 : -1, peak = Math.max(hi, lo);
    const M = []; for (let pos = 0; pos < n;) {
      const f = at(pos), P = f ? sr / f : sr * 0.008; let m = Math.round(pos);
      if (f) { const w = Math.round(P * 0.22), from = Math.max(0, m - w); let bv = -9; for (let i = from; i <= Math.min(n - 1, m + w); i++) if (x[i] * sg > bv) { bv = x[i] * sg; m = i; } }
      M.push([m, P, f > 0]); pos = Math.max(pos + P * 0.5, m + P);
    }
    const y = new Float32Array(n), ws = new Float32Array(n), rnd = B3.rng(31), lift = (X && X.lift) || 0, end = (f0.length - [...f0].reverse().findIndex(Boolean)) / 100 * sr, up = Math.max(0, end - 0.5 * sr); let j = 0; // lift: প্রশ্নে শেষ শব্দে সুর উঠে নামে
    for (let to = 0; to < n;) {
      while (j < M.length - 1 && Math.abs(M[j + 1][0] - to) <= Math.abs(M[j][0] - to)) j++; const [m, P, v] = M[j], H = Math.ceil(P), c = Math.round(to);
      for (let i = -H; i <= H; i++) { const o = c + i; if (o < 0 || o >= n) continue; const w = 0.5 + 0.5 * Math.cos(Math.PI * i / H), q = m + i * fm, k = Math.floor(q); ws[o] += w; if (k < 0 || k + 1 >= n) continue; y[o] += w * (x[k] + (x[k + 1] - x[k]) * (q - k)); }
      const s = to / sr, wob = (v && range !== 1 ? B3.clamp(Math.pow(sr / P / med, range - 1), 0.6, 1.7) : 1) * (1 + W2[1] * Math.sin(TAU * W2[0] * s)) * (1 + (to > up ? lift * Math.sin(Math.PI * Math.min(1, (to - up) / (end - up)) ** 1.3) : 0)) + W[1] * Math.sin(TAU * W[0] * s) + jit * (rnd() * 2 - 1) + aged * (0.045 * Math.sin(TAU * 5.3 * s) + 0.02 * Math.sin(TAU * 7.9 * s + 1)); to += Math.max(8, v ? P / (pr * wob) : P);
    }
    let mx = 1e-6, env = 0, hp = 0; for (let i = 0; i < n; i++) { // বুড়ো গলায় একটু কাঁপা আর হাওয়া
      let v = y[i] / Math.max(1, ws[i]); env += (Math.abs(v) - env) * 0.004; if (aged) { const z = rnd() * 2 - 1; v = v * (1 - aged * 0.16 * (0.5 + 0.5 * Math.sin(TAU * 5.3 * i / sr))) + (z - hp) * env * aged * 0.28; hp = z; } y[i] = v; mx = Math.max(mx, Math.abs(v));
    }
    if (S || X) { // গর্জন, হাওয়া, প্রতিধ্বনি
      let e2 = 0, q = 0, nx = 1e-6; const gr = Math.min(0.95, ((S && S.growl) || 0) + ((X && X.growl) || 0)), air = ((S && S.air) || 0) + ((X && X.air) || 0), press = (X && X.press) || 0, echo = (S && S.echo) || 0, dl = Math.round(sr * 0.085);
      for (let i = 0; i < n; i++) { let v = y[i] / mx; e2 += (Math.abs(v) - e2) * 0.003; if (gr) { const a = 1 - gr * 0.42 * (0.5 + 0.5 * Math.sin(TAU * 27 * i / sr + 2 * Math.sin(TAU * 4.1 * i / sr))); v = v * a * (1 - gr) + Math.tanh(v * (1 + gr * 3)) * a * gr; } if (press) v = Math.tanh(v * (1 + press * 2.2)) / Math.tanh(1 + press * 2.2); if (air) { const z = rnd() * 2 - 1; q += (z - q) * 0.35; v = v * (1 - Math.min(0.6, air * 0.5)) + q * e2 * air * 1.6; } y[i] = v; }
      if (echo) for (let i = dl; i < n; i++) y[i] += y[i - dl] * echo;
      for (let i = 0; i < n; i++) nx = Math.max(nx, Math.abs(y[i])); mx = nx;
    }
    if (X && X.hush) { y.set(B3.hushVoice(y, sr)); mx = 1e-6; for (const v of y) mx = Math.max(mx, Math.abs(v)); }
    const g = Math.min(Math.max(peak, 0.98) / mx, (X && X.hush ? peak / mx : Math.min(4, peak / mx)) * ((X && X.gain) || 1)); /* জোর বাড়লেও আওয়াজ ফাটে না */ for (let i = 0; i < n; i++) y[i] *= g; return y;
  };
})(window.B3);
