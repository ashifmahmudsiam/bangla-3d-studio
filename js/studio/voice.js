/* studio/voice.js: Voice Studio র পর্দা: আবেগ, সুর, থামা, কণ্ঠ-প্রোফাইল, fade, জোরের দাগ, noise, উচ্চারণের খাতা, সংলাপের সময়।
   হিসাব voicework.js এ। ui.js থেকে B3.voicePanel(k); k = { h, T, toast, fld, fold, commit, touch, stop, redo, P, D, TL }। */
(function (B3) {
  'use strict';
  const r2 = (x) => Math.round(x * 100) / 100, HARD_KEYS = ['fi', 'fo'];
  B3.voicePanel = (k) => {
    const { h, T, toast, fld, fold, commit } = k, S = {}, num = (n) => B3.num(n);
    /* ---------- শোনা ---------- */
    let on = null; S.quiet = () => { if (on) { on.stop(); clearTimeout(on.t); on = null; } };
    // ভিডিওতে যেমন শোনাবে ঠিক তেমন: জোর, fade, সুর সহ। আবার চাপলে থামে
    S.play = async (ev, id) => { const same = on && on.id === id; S.quiet(); if (same || !ev.length) return; k.stop(); const me = on = { id, stop() { } }; try { const ac = B3.actx(); await ac.resume(); const s = await B3.schedule(ac, ac.destination, ev, 0); if (on !== me) return s.stop(); me.stop = s.stop; me.t = setTimeout(() => { if (on === me) on = null; }, (Math.max(...ev.map((e) => e.at + e.dur)) + 0.3) * 1000); } catch (e) { console.warn(e); if (on === me) on = null; toast(['শব্দটা চালানো গেল না', 'Could not play this sound']); } };
    S.hear = (o, c) => S.play([B3.voiceEvent(o, c)], c.id);
    S.hearScene = () => { const L = k.D.objs.flatMap((o) => (o.says || []).filter((c) => c.src).map((c) => [o, c])); if (!L.length) return toast(['আগে কণ্ঠ বানান বা রেকর্ড করুন', 'Make or record a voice first']); const t0 = Math.min(...L.map(([, c]) => c.start)); return S.play(L.map(([o, c]) => B3.voiceEvent(o, c, c.start - t0)), 'scene'); };

    /* ---------- কীভাবে বলবে ---------- */
    const old = (c) => { if (c.src && c.tts && c.tts.text != null) c.tts.stale = true; };
    S.style = (o, c) => [
      fld({ t: 'select', n: ['আবেগ', 'Emotion'], o: [{ v: '', n: ['স্বাভাবিক', 'Normal'] }, ...Object.entries(B3.EMOTIONS).map(([v, e]) => ({ v, n: e.n }))] }, c.emo || '', (v) => { const sp = (x) => (B3.EMOTIONS[x] || {}).speed || 1; if (sp(v) !== sp(c.emo)) old(c); if (v) c.emo = v; else delete c.emo; if (c.tts || !c.src) { c.tts = { ...c.tts, plain: v ? undefined : true }; if (v) delete c.tts.plain; } }),
      fld({ t: 'num', n: ['সুর (নিচু - উঁচু)', 'Pitch (low - high)'], min: -6, max: 6, step: 0.5 }, c.pitch || 0, (v) => { if (v) c.pitch = v; else delete c.pitch; })];
    S.pause = (c, box) => [fld({ t: 'num', n: ['"…" এ থামবে (সে.)', 'Pause at "…" (s)'], min: 0, max: 2, step: 0.1 }, (c.tts || {}).pause || 0, (v) => { const t = c.tts; c.tts = { ...t }; if (v) c.tts.pause = v; else delete c.tts.pause; if (/…|\.{3}/.test(c.text || '')) old(c); }),
      h('button', { onclick: () => { const e = box(), i = e ? e.selectionStart : (c.text || '').length, t = c.text || ''; c.text = (t.slice(0, i).trimEnd() + ' … ' + t.slice(i).trimStart()).trim(); if (!c.tts || !c.tts.pause) c.tts = { ...c.tts, pause: 0.6 }; commit(); } }, T(['+ এখানে একটু থামা', '+ Pause here']))];

    /* ---------- কণ্ঠ-প্রোফাইল ---------- */
    const twins = (o) => k.P.scenes.flatMap((d) => d.objs.filter((x) => x.kind === 'char' && x.name === o.name).map((x) => [d, x]));
    const give = (o, v) => { let n = 0, redo = 0; for (const [d, x] of twins(o)) { x.vo = B3.cleanStyle(v); for (const c of x.says || []) { if (B3.edit.locked(k.P, d, { type: 'says', o: x, c })) continue; const was = B3.edit.voiceOld(c); B3.putStyle(c, v); n++; if (!was && B3.edit.voiceOld(c)) redo++; } } return [n, redo]; };
    S.fresh = (o, c) => { const v = o.vo || (o.p || {}).vo; return v ? B3.putStyle(c, v) : c; }; // নতুন কথা চরিত্রের প্রোফাইল পায়
    const told = ([n, redo]) => toast(redo ? [`${num(n)}টা কথায় বসল। ${num(redo)}টার কণ্ঠ আবার বানাতে হবে`, `Set on ${n} lines; ${redo} need a new voice`] : [`${num(n)}টা কথায় বসল`, `Set on ${n} lines`], 5000);
    S.profile = (o, c) => {
      const name = h('input', { maxLength: 40, placeholder: T(['যেমন: রাগী দাদু', 'e.g. Angry grandpa']), 'aria-label': T(['প্রোফাইলের নাম', 'Profile name']) }), save = async () => { const n = name.value.trim(); if (!n) return name.focus(); try { await B3.saveVoices([{ id: B3.uid(), name: n, v: B3.voiceStyle(c) }, ...B3.myVoices.filter((x) => x.name !== n)]); } catch (_) { return toast(['সেভ হলো না', 'Could not save']); } toast(['প্রোফাইল সেভ হলো', 'Profile saved']); k.redo(); };
      return fold('vprof', ['কণ্ঠ-প্রোফাইল', 'Voice profile'], [h('p.note', {}, T(['এই কথার গলা, সুর, আবেগ, গতি আর জোর একসাথে সেভ করে রাখুন, পরে যেকোনো চরিত্রে বসান।', 'Save this voice, pitch, emotion, speed and volume together, then use it on any character.'])),
        h('button', { style: { width: '100%' }, onclick: () => { const v = B3.voiceStyle(c); told(give(o, v)); commit(); } }, T([`${o.name} এর সব কথায় এই কণ্ঠ`, `Use this voice for all of ${o.name}'s lines`])),
        B3.myVoices.map((x) => { let sure = false; return h('div.vrow', {}, h('b', {}, x.name), h('button', { onclick: () => { told(give(o, x.v)); commit(); } }, T(['বসান', 'Use'])), h('button.ghost.bad', { 'aria-label': T(['প্রোফাইল মুছুন', 'Delete profile']), onclick: async (e) => { if (!sure) { sure = true; e.target.textContent = T(['মুছবেন?', 'Delete?']); return; } await B3.saveVoices(B3.myVoices.filter((y) => y.id !== x.id)); k.redo(); } }, '✕')); }),
        h('div.sb-line', {}, name, h('button', { onclick: save }, T(['সেভ', 'Save'])))]);
    };

    /* ---------- শব্দ কাটাছেঁড়া ---------- */
    // c.env র দাগ আঙুল বা mouse দিয়ে টানা; আওয়াজের ঢেউ পেছনে
    const curve = (c, src) => {
      const cv = h('canvas.vcurve', { width: 600, height: 150, role: 'img', 'aria-label': T(['জোরের দাগ', 'Volume line']) }), g = cv.getContext('2d'); let peaks = null, hit = -1, moved = false, v0 = null; const X = (t) => (t - (c.off || 0)) / c.dur * 600, Y = (v) => 140 - v / 2 * 130;
      const draw = () => { g.clearRect(0, 0, 600, 150); g.fillStyle = 'rgba(140,190,165,.55)'; if (peaks) for (let x = 0; x < 600; x += 3) { const s = x / 600 * c.dur, v = (peaks(s + (c.off || 0)) || 0) * B3.levelAt(c, s); g.fillRect(x, 75 - v * 60, 2, Math.max(1, v * 120)); } g.strokeStyle = 'rgba(255,255,255,.25)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(0, Y(1)); g.lineTo(600, Y(1)); g.stroke(); g.setLineDash([]); g.strokeStyle = g.fillStyle = '#f4b942'; g.lineWidth = 3; g.beginPath(); const q = { env: c.env, off: c.off, dur: c.dur }; for (let x = 0; x <= 600; x += 4) g.lineTo(x, Y(B3.levelAt(q, x / 600 * c.dur))); g.stroke(); for (const [t, v] of c.env || []) { g.beginPath(); g.arc(X(t), Y(v), 9, 0, 7); g.fill(); } };
      B3.loadSound(src).then((b) => { if (!b) return; const d = b.getChannelData(0), n = Math.ceil(b.duration * 40), w = new Float32Array(n), q = d.length / n; let mx = 0.01; for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.floor(i * q); j < (i + 1) * q && j < d.length; j += 3) m = Math.max(m, Math.abs(d[j])); w[i] = m; mx = Math.max(mx, m); } peaks = (s) => (c.loop || s < b.duration ? w[Math.floor((s % b.duration) * 40)] / mx : 0); draw(); });
      const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 600, (e.clientY - r.top) / r.height * 150, r.width]; }, put = (e) => { const [x, y] = at(e), E = c.env, lo = hit ? E[hit - 1][0] + 0.02 : (c.off || 0), hi = hit < E.length - 1 ? E[hit + 1][0] - 0.02 : (c.off || 0) + c.dur; E[hit] = [r2(B3.clamp((c.off || 0) + B3.clamp(x, 0, 600) / 600 * c.dur, lo, Math.max(lo, hi))), r2(B3.clamp((140 - y) / 130 * 2, 0, 2))]; draw(); };
      cv.onpointerdown = (e) => { if (cv.closest('fieldset[disabled]')) return; e.preventDefault(); const [x, y, w] = at(e), near = 22 * 600 / w; v0 = JSON.stringify(c.env || null); c.env = (c.env || []).map((p) => [...p]); hit = c.env.findIndex(([t, v]) => Math.abs(X(t) - x) < near && Math.abs(Y(v) - y) < 40); moved = hit < 0; if (hit < 0) { if (c.env.length >= 40) return; const t = r2((c.off || 0) + x / 600 * c.dur); hit = c.env.findIndex((p) => p[0] > t); if (hit < 0) hit = c.env.length; c.env.splice(hit, 0, [t, 1]); put(e); } cv._from = [x, y]; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (hit < 0) return; const [x, y] = at(e); if (!moved && Math.hypot(x - cv._from[0], y - cv._from[1]) < 8) return; moved = true; put(e); };
      cv.onpointerup = () => { if (hit < 0) return; if (!moved) c.env.splice(hit, 1); hit = -1; if (!c.env.length) delete c.env; draw(); if (JSON.stringify(c.env || null) !== v0) commit(false, ['জোরের দাগ', 'Volume line']); }; cv.onpointercancel = () => { if (hit < 0) return; hit = -1; const p = JSON.parse(v0); if (p) c.env = p; else delete c.env; draw(); }; draw(); return Object.assign(cv, { redraw: draw });
    };
    S.sound = (c, o) => {
      const src = o ? B3.voiceSrc(o, c) : c.src, cv = curve(c, src), top = Math.min(5, r2(c.dur / 2)), fade = (f, n) => fld({ t: 'num', n, min: 0, max: Math.max(0.1, top), step: 0.05 }, c[f] || 0, (v) => { if (v) c[f] = v; else delete c[f]; cv.redraw(); });
      return fold('vsound', ['✂️ আওয়াজ সাজান', '✂️ Shape the sound'], [cv, h('p.note', {}, T(['দাগে চাপলে বিন্দু বসে, টানলে জোর কমে-বাড়ে, বিন্দুতে আবার চাপলে মোছে।', 'Press the line to add a point, drag it to change the volume, press a point again to remove it.'])), fade('fi', ['আস্তে শুরু (সে.)', 'Fade in (s)']), fade('fo', ['আস্তে শেষ (সে.)', 'Fade out (s)']),
        o && c.src[0] === 'f' && fld({ t: 'bool', n: ['পেছনের শোঁ শোঁ কমান', 'Reduce background noise'] }, !!c.clean, (v) => { if (v) c.clean = true; else delete c.clean; }), o && !c.tts && speed(c),
        h('div.chips', {}, h('button', { onclick: () => { const a = k.t, s = c.start; if (a <= s + 0.1 || a >= s + c.dur - 0.1) return toast(['লাল দাগটা আগে এই টুকরার মাঝে নিন', 'Move the red line inside this clip first']); k.split(); } }, T(['✂ লাল দাগে ভাগ', '✂ Split at the red line'])), HARD_KEYS.concat('env').some((x) => c[x]) && h('button.ghost', { onclick: () => { for (const x of ['fi', 'fo', 'env']) delete c[x]; commit(); } }, T(['আগের মতো করুন', 'Reset'])))]);
    };
    // নিজের রেকর্ডের গতি: সব সময় আসলটা থেকে নতুন ফাইল হয়, তাই বারবার বদলালেও মান কমে না; ঠোঁট নতুন ফাইল শুনেই মেলে
    let busy = false; const speed = (c) => fld({ t: 'select', n: ['রেকর্ডের গতি', 'Recording speed'], o: [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5].map((v) => ({ v: String(v), n: [num(v) + 'x', v + 'x'] })) }, String((c.rec || {}).rate || 1), (v) => { S.setSpeed(c, +v); });
    S.setSpeed = async (c, rate) => {
      if (busy) return; busy = true; const id = (c.rec || {}).id || c.src.slice(2), was = (c.rec || {}).rate || 1, d = k.D, end = c.start + c.dur; try {
        let to = id; if (rate !== 1) { const b = await B3.loadSound('f:' + id), x = B3.stretchVoice(b.getChannelData(0), b.sampleRate, rate), p = Int16Array.from(x, (v) => Math.round(B3.clamp(v, -1, 1) * 32767)); to = (await B3.addAsset(B3.TTS.wavBytes(p, b.sampleRate), (B3.asset(id) || {}).name + ' ' + rate + 'x', 'audio')).id; }
        const q = was / rate; c.src = 'f:' + to; if (rate === 1) delete c.rec; else c.rec = { id, rate }; for (const f of ['off', 'tail', 'fi', 'fo']) if (c[f]) c[f] = r2(c[f] * q); if (c.env) c.env = c.env.map(([t, v]) => [r2(t * q), v]); c.dur = Math.max(0.1, r2(c.dur * q)); await B3.loadSound(c.src); B3.TTS.makeRoom(d, c, end);
      } catch (e) { console.warn(e); toast(['গতি বদলানো গেল না', 'Could not change the speed']); } busy = false; commit(true, ['রেকর্ডের গতি', 'Recording speed']);
    };

    /* ---------- উচ্চারণের খাতা ---------- */
    S.words = () => {
      const w = h('input', { maxLength: 60, placeholder: T(['শব্দ, যেমন: ধানমন্ডি', 'Word']) , 'aria-label': T(['শব্দ', 'Word']) }), s = h('input', { maxLength: 120, placeholder: T(['যেমন শোনাবে: ধান মন্ডি', 'How it should sound']), 'aria-label': T(['যেমন শোনাবে', 'How it should sound']) }), p = h('input', { type: 'checkbox', checked: true });
      const add = async () => { if (!w.value.trim() || !s.value.trim()) return (w.value.trim() ? s : w).focus(); await B3.saveWords([{ w: w.value, s: s.value, p: p.checked }, ...B3.myWords.filter((e) => e.w !== w.value.trim())]); toast(['শেখা হলো। যে কথায় শব্দটা আছে তার কণ্ঠ আবার বানান', 'Learned. Remake the voice of lines that use it'], 5000); k.redo(); };
      return h('details.ttsbox', { open: S.wordsOpen, ontoggle: (e) => { S.wordsOpen = e.target.open; } }, h('summary', {}, T(['📖 উচ্চারণের খাতা', '📖 Pronunciation book'])), h('p.note', {}, T(['কণ্ঠ কোনো শব্দ ভুল বললে এখানে লিখে দিন কেমন শোনাবে। পর্দার লেখা আর সাবটাইটেল বদলায় না। জিহ্বা, আত্মা, ব্রাহ্মণের মতো কঠিন শব্দ ফ্রি কণ্ঠে আগে থেকেই ঠিক করা।', 'If a voice says a word wrong, write how it should sound. On-screen text and subtitles stay the same.'])),
        w, s, h('label.vchk', {}, p, T(['শব্দের পেছনে কিছু জুড়লেও (ধানমন্ডির, ধানমন্ডিতে)', 'Also with endings added'])), h('button.red', { style: { width: '100%' }, onclick: add }, T(['যোগ করুন', 'Add'])), B3.myWords.map((e) => h('div.vrow', {}, h('span', {}, e.w + ' → ' + e.s), h('button.ghost.bad', { 'aria-label': T(['শব্দ মুছুন', 'Delete word']), onclick: async () => { await B3.saveWords(B3.myWords.filter((x) => x.w !== e.w)); k.redo(); } }, '✕'))));
    };

    /* ---------- সংলাপের সময় ---------- */
    let gap = 0.3; S.timing = () => h('div.vtime', {}, h('button', { onclick: S.hearScene }, T(['▶ শুধু কথাগুলো শুনুন', '▶ Hear the dialogue'])), h('label', {}, T(['মাঝে ফাঁক (সে.)', 'Gap (s)']), h('input', { type: 'number', min: 0, max: 5, step: 0.1, value: gap, onchange: (e) => { gap = B3.clamp(parseFloat(e.target.value) || 0, 0, 5); } })), h('button', { onclick: () => {
      const d = k.D, L = d.objs.flatMap((o) => (o.says || []).map((c) => ({ type: 'says', o, c }))).sort((a, b) => a.c.start - b.c.start); if (L.some((i) => B3.edit.locked(k.P, d, i))) return toast(['কোনো কথায় তালা দেওয়া আছে, আগে খুলুন', 'A line is locked. Unlock it first']); let t = L[0].c.start; for (const { c } of L) { c.start = r2(t); t += c.dur + gap; } const z = L[L.length - 1].c; if (z.start + z.dur > d.dur) d.dur = r2(z.start + z.dur + 0.4); commit(true, ['কথা পরপর সাজানো', 'Space out lines']); toast(['কথাগুলো পরপর বসল', 'Lines spaced out']);
    } }, T(['পরপর সাজান', 'Space out'])));
    return S;
  };
})(window.B3);
