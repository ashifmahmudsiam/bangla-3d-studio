/* indic.js: এই কম্পিউটারে চলা কণ্ঠ। svara: মালিক শুনে বেছেছেন (25 Dec 2026), তাই থাকলে এটাই আগে। indic: ঈশিতা, প্রস্তুতি ও সৌরভের কণ্ঠ (Indic-Speak), মডেলটা এই কম্পিউটারেই চলে: gateway/indic.js। key, টাকা বা সীমা নেই, তবে ধীর।
   শুধু gateway দিয়ে খোলা স্টুডিওতে (localhost) আর মডেলের ফাইল থাকলে দেখা যায়; লাইভ সাইট বা ফোনে নেই।
   Built with Indic-Speak from Bodhan AI / AI4Bharat. */
(function (B3) {
  'use strict';
  const V = B3.TTS, WHO = [['Ishita', 'ঈশিতা', 'f'], ['Prastuti', 'প্রস্তুতি', 'f'], ['Sourav', 'সৌরভ', 'm']], STYLE = { happy: 'happy', laugh: 'happy', excited: 'surprise', sad: 'sad', cry: 'sad', angry: 'anger', shout: 'anger', scared: 'fear', regret: 'sad', tired: 'sad' }, FX = { angry: 'nAngry', shout: 'nShout', regret: 'nRegret' }, SLOW = { regret: 0.9, tired: 0.9 }; let have = null, haveSv = null; const here = () => !!(B3.ai && B3.ai.home && !B3.ai.remote);
  const age = (p) => { const k = B3.voiceKind(p); return k === 'm' || k === 'f' ? { k, y: B3.yearsOf(p) } : null; };
  // লম্বা কথা বাক্যে ভাগ করে; এক টুকরা ১৪০ অক্ষরের মধ্যে
  const cut = (t) => { const L = []; for (const s of String(t).match(/[^।.?!\n]+[।.?!\n]*/g) || []) for (let q = s.trim(); q;) { let n = q.length; if (n > 140) { const i = Math.max(q.lastIndexOf(',', 140), q.lastIndexOf(' ', 140)); n = i > 20 ? i + 1 : 140; } const a = q.slice(0, n).trim(), z = L.length - 1; q = q.slice(n).trim(); if (!/[\p{L}\p{N}]/u.test(a)) continue; if (z >= 0 && (L[z] + a).length < 90) L[z] += ' ' + a; else L.push(a); } return L; };
  V.providers.indic = {
    n: ['ঈশিতা, প্রস্তুতি ও সৌরভ (এই কম্পিউটারে)', 'Ishita, Prastuti and Sourav (on this computer)'], cost: 'free', bn: 1, local: true, site: '', models: ['indic-speak'], voices: () => WHO,
    ready: () => here() && !!have,
    // ঈশিতার গলা অল্পবয়সী: বাচ্চা (ছেলেও) আর কিশোরী। বড় মেয়ে প্রস্তুতি (অসমিয়া কণ্ঠ, ভরাট; মালিক শুনে বেছেছেন)
    pick: (p) => { const a = age(p); return V.isWoman(p) ? (a && a.y <= 16 ? 'Ishita' : 'Prastuti') : a && a.k === 'm' && a.y <= 12 ? 'Ishita' : 'Sourav'; },
    // বয়সের জন্য সামান্য সুর বদল, বেশি নয়; null = মানুষের গলা নয়, আগের নিয়মে বদলাবে (voice.js)
    tag: (p, who) => { const a = age(p); if (!a || who !== V.providers.indic.pick(p)) return null; const y = a.y, k = (y <= 5 ? 1.14 : y <= 12 ? 1.07 : y <= 16 ? (a.k === 'm' ? 1.12 : 1.03) : y > 60 ? (a.k === 'm' ? 0.94 : 0.9) : 1) * (p.vp || 1); return Math.abs(k - 1) < 0.02 ? '' : 'raw*' + +k.toFixed(3); },
    // মডেল আবেগটা নিজে বলে কি না, তার উপর কী বসবে, আর কতটা ধীরে
    feel: (emo, text) => ({ own: !!STYLE[emo] || emo === 'ask', fx: FX[emo] || (B3.isAsk(text) && emo !== 'whisper' ? 'ask' : ''), rate: SLOW[emo] || 1 }),
    speak: async (text, { voice = 'Ishita', emo, progress } = {}) => {
      const L = cut(text), all = L.reduce((n, t) => n + t.length, 0), out = []; if (!L.length) throw new Error('empty'); let done = 0;
      for (const t of L) {
        const t0 = performance.now(), show = () => progress && progress('say', Math.min(0.98, (done + t.length * (1 - Math.exp(-(performance.now() - t0) / 1000 / (t.length * 0.9 + 6)))) / all)), tick = setInterval(show, 500); show();
        try { out.push((await B3.ai.send('POST', '/local-voice', { text: t, voice, style: STYLE[emo] || '' })).codes); } catch (e) { throw Object.assign(new Error(e.code || 'local'), { kind: 'gw', code: e.code, pair: Array.isArray(e.message2) ? e.message2 : null }); } finally { clearInterval(tick); } done += t.length;
      }
      const r = await V.snac(out, progress); if (progress) progress('say', 1); return { ...r, said: [text] };
    }
  };
  // svara র আওয়াজ আস্তে আসে; সব কথা সমান জোরে আনা, না ফাটিয়ে
  const level = async (r) => { const v = new Int16Array((await r.blob.arrayBuffer()).slice(44)); let e = 0, m = 1; for (const s of v) { e += s * s; m = Math.max(m, Math.abs(s)); } const g = Math.min(31500 / m, 3600 / Math.sqrt(e / v.length + 1)); return { ...r, blob: V.wavBytes(v.map((s) => s * g), 24000) }; };
  V.providers.svara = {
    ...V.providers.indic, n: ['svara: ছেলে ও মেয়ে (এই কম্পিউটারে)', 'svara: man and woman (on this computer)'], models: ['svara-tts-v1'], voices: () => [['svara-f', 'svara মেয়ে', 'f'], ['svara-m', 'svara ছেলে', 'm']], ready: () => here() && !!haveSv,
    pick: (p) => { const a = age(p); return V.isWoman(p) || (a && a.k === 'm' && a.y <= 12) ? 'svara-f' : 'svara-m'; },
    tag: (p, who) => { const a = age(p); if (!a || who !== V.providers.svara.pick(p)) return null; const y = a.y, k = (y <= 5 ? 1.1 : y <= 12 ? 1 : y <= 16 ? (a.k === 'm' ? 1.15 : 1) : y > 60 ? (a.k === 'm' ? 0.93 : 0.86) : 1) * (p.vp || 1); return Math.abs(k - 1) < 0.02 ? '' : 'raw*' + +k.toFixed(3); },
    feel: (emo) => ({ own: !!STYLE[emo] || emo === 'ask', fx: emo === 'shout' ? 'nShout' : '', rate: 1 }), // প্রশ্ন, রাগ, আফসোস মডেল যেমন বলে তেমনই
    speak: async (text, o = {}) => level(await V.providers.indic.speak(text, { voice: 'svara-f', ...o }))
  };
  V.indicLook = async () => {
    if (!(B3.ai && B3.ai.home) || B3.ai.remote) return false; try { const q = await B3.ai.send('GET', '/local-voice'); have = q.have; haveSv = q.svara; } catch (_) { have = haveSv = false; }
    if (have && !localStorage.getItem('b3_indic')) { try { localStorage.setItem('b3_indic', '1'); } catch (_) { } if (V.active() === 'piper') V.use('indic'); }
    if (haveSv && !localStorage.getItem('b3_svara')) { try { localStorage.setItem('b3_svara', '1'); } catch (_) { } if (['piper', 'indic'].includes(V.active())) V.use('svara'); } return have || haveSv; // প্রথমবার পাওয়া গেলে ফ্রি কণ্ঠের জায়গায় এটাই চালু; পরে মালিক যা বাছেন
  };
  V.indicLook();
})(window.B3);
