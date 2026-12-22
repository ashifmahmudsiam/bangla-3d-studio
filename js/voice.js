/* voice.js: ২ থেকে ১০০ বছর বয়সের কণ্ঠ। রেকর্ড করা গলার সুর (pitch) আর গলার গড়ন (formant) আলাদা করে বদলানো হয়,
   তাই একজনের গলা থেকেই বাচ্চা, বড়, বুড়ো সবার কণ্ঠ হয়। সময় একই থাকে, ঠোঁট মেলানোও ঠিক থাকে।
   শব্দের src এর শেষে '|m9' বা '|f70' লেখা থাকলে audio.js এখানে পাঠায় (m = পুরুষ, f = নারী, তারপর বয়স)। */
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
  B3.voiceOf = (p) => (p.voice || (p.lash ? 'f' : 'm')) + B3.yearsOf(p);
  B3.voiceSrc = (o, c) => (!c.src || c.src[0] !== 'f' || !c.vfx || c.vfx === 'none' ? c.src : c.src + '|' + (c.vfx === 'auto' ? B3.voiceOf(o.p) : c.vfx));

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

  // TD-PSOLA: গলার প্রতিটা কম্পন আলাদা করে নতুন দূরত্বে আর নতুন মাপে বসানো
  B3.ageVoice = (x, sr, tag) => {
    const sex = tag[0] === 'f' ? 'f' : 'm', age = B3.clamp(+tag.slice(1) || 30, 2, 100), f0 = track(x, sr), all = [...f0].filter(Boolean).sort((a, b) => a - b); if (!all.length) return x;
    const med = all[all.length >> 1], [target, form] = interp(TABLE[sex], age), pr = B3.clamp(target / med, 0.45, 3.4), fm = B3.clamp(form / interp(SPEAKER, med)[0], 0.68, 1.5), aged = B3.smooth((age - 58) / 42), n = x.length, at = (i) => f0[Math.min(f0.length - 1, Math.floor(i / sr * 100))];
    let hi = 0, lo = 0; for (let i = 0; i < n; i++) { hi = Math.max(hi, x[i]); lo = Math.max(lo, -x[i]); } const sg = hi >= lo ? 1 : -1, peak = Math.max(hi, lo);
    const M = []; for (let pos = 0; pos < n;) {
      const f = at(pos), P = f ? sr / f : sr * 0.008; let m = Math.round(pos);
      if (f) { const w = Math.round(P * 0.22), from = Math.max(0, m - w); let bv = -9; for (let i = from; i <= Math.min(n - 1, m + w); i++) if (x[i] * sg > bv) { bv = x[i] * sg; m = i; } }
      M.push([m, P, f > 0]); pos = Math.max(pos + P * 0.5, m + P);
    }
    const y = new Float32Array(n), ws = new Float32Array(n), rnd = B3.rng(31); let j = 0;
    for (let to = 0; to < n;) {
      while (j < M.length - 1 && Math.abs(M[j + 1][0] - to) <= Math.abs(M[j][0] - to)) j++; const [m, P, v] = M[j], H = Math.ceil(P), c = Math.round(to);
      for (let i = -H; i <= H; i++) { const o = c + i; if (o < 0 || o >= n) continue; const w = 0.5 + 0.5 * Math.cos(Math.PI * i / H), q = m + i * fm, k = Math.floor(q); ws[o] += w; if (k < 0 || k + 1 >= n) continue; y[o] += w * (x[k] + (x[k + 1] - x[k]) * (q - k)); }
      const s = to / sr, wob = 1 + aged * (0.045 * Math.sin(TAU * 5.3 * s) + 0.02 * Math.sin(TAU * 7.9 * s + 1)); to += Math.max(8, v ? P / (pr * wob) : P);
    }
    let mx = 1e-6, env = 0, hp = 0; for (let i = 0; i < n; i++) { // বুড়ো গলায় একটু কাঁপা আর হাওয়া
      let v = y[i] / Math.max(1, ws[i]); env += (Math.abs(v) - env) * 0.004; if (aged) { const z = rnd() * 2 - 1; v = v * (1 - aged * 0.16 * (0.5 + 0.5 * Math.sin(TAU * 5.3 * i / sr))) + (z - hp) * env * aged * 0.28; hp = z; } y[i] = v; mx = Math.max(mx, Math.abs(v));
    }
    const g = Math.min(4, peak / mx); for (let i = 0; i < n; i++) y[i] *= g; return y;
  };
})(window.B3);
