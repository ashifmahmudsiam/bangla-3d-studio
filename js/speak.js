/* speak.js: লেখা থেকে বাংলা কণ্ঠ। মানুষের রেকর্ড থেকে শেখা "Piper" কণ্ঠ (বাংলাদেশ ও ভারতের ১৬ জন) এই ব্রাউজারের ভেতরেই চলে।
   কোনো অ্যাকাউন্ট বা টাকা লাগে না, লেখা কোথাও পাঠানো হয় না। প্রথমবার প্রায় ১১০ MB নামে, পরে ব্রাউজারে জমা থাকে।
   ইংরেজি কথা বলে আলাদা দুটো কণ্ঠ (kristin নারী, norman পুরুষ; public domain), লাগলে তবেই নামে, প্রতিটা প্রায় ৬৩ MB।
   ধাপ: লেখা -> উচ্চারণ (eSpeak NG) -> আওয়াজ (Piper মডেল, ONNX Runtime) -> WAV। পুরোটা আলাদা Worker এ, তাই পাতা আটকায় না। */
(function (B3) {
  'use strict';
  const V = B3.TTS = {
    ort: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/', espeak: 'https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/',
    model: 'https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e/bn/bn_BD/google/medium/bn_BD-google-medium.onnx'
  };
  // key ছাড়া যে মডেলগুলো চলে: ঠিকানা, মাপ (বাইট), eSpeak এর ভাষা; multi = এক মডেলে অনেক বক্তা
  const EN = 'https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e/en/en_US/', MODELS = { bn: { url: V.model, size: 76782515, v: 'bn', multi: true }, enf: { url: EN + 'kristin/medium/en_US-kristin-medium.onnx', size: 63.5e6, v: 'en' }, enm: { url: EN + 'norman/medium/en_US-norman-medium.onnx', size: 63.5e6, v: 'en' } };
  V.isEnglish = (t) => !/[\u0980-\u09ff]/.test(t) && /[a-z]/i.test(t);
  const F = [12, 15], M = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14]; // মডেলের ভেতরের বক্তা নম্বর: নারী, পুরুষ
  V.speakers = { auto: ['চরিত্র অনুযায়ী নিজে বাছুক', 'Pick by character'] };
  F.forEach((s, i) => (V.speakers['s' + s] = [`নারী কণ্ঠ ${'১২'[i]}`, `Woman ${i + 1}`])); M.forEach((s, i) => (V.speakers['s' + s] = [`পুরুষ কণ্ঠ ${String(i + 1).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d])}`, `Man ${i + 1}`]));
  // একই চরিত্র সব দৃশ্যে একই মানুষের গলা পায়
  V.isWoman = (p) => { const k = B3.voiceKind(p); return k === 'f' || (k !== 'm' && !!(p.lash || ['daini', 'cat', 'pakhi', 'parrot'].includes(k))); };
  V.pick = (p) => { const L = V.isWoman(p) ? F : M; return L[Math.floor(B3.charSeed(p) * 9973) % L.length]; };

  const work = () => { // এই অংশ Worker এর ভেতরে চলে
    let ready, ort, ES, EM, MAP; const SES = {};
    const get = async (url, name, size) => {
      let c = null; try { c = await caches.open('b3-voice-1'); const h = await c.match(url); if (h) return h.arrayBuffer(); } catch (_) { }
      const r = await fetch(url); if (!r.ok) throw new Error('download ' + r.status); const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; postMessage({ load: name, k: Math.min(1, n / size) }); }
      const b = new Blob(parts); if (c) try { await c.put(url, new Response(b)); } catch (_) { } return b.arrayBuffer();
    };
    const init = (o) => ready || (ready = (async () => {
      const [mod, ew] = await Promise.all([import(o.espeak + 'espeak-ng.js'), get(o.espeak + 'espeak-ng.wasm', 'espeak', 18485010)]);
      ES = mod.default; EM = await WebAssembly.compile(ew); importScripts(o.ort + 'ort.wasm.min.js'); ort = self.ort; ort.env.wasm.wasmPaths = o.ort; ort.env.wasm.numThreads = 1; MAP = o.map;
    })().catch((e) => { ready = null; throw e; }));
    const open = (m) => (SES[m.url] ||= get(m.url, 'model', m.size).then((b) => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: ['wasm'] })).catch((e) => { delete SES[m.url]; throw e; }));
    const spell = (t) => t.replace(/\u09df/g, '\u09af\u09bc').replace(/\u09af\u09bc(?=[\u09be-\u09cc])/g, '\u09df').replace(/\u09a1\u09bc/g, '\u09dc').replace(/\u09a2\u09bc/g, '\u09dd'); // ('ড়' এর চিহ্ন 'r.' ই থাকবে, মডেল ওটাই শিখেছে, 'ɽ' নয়) য়, ড়, ঢ় দুইভাবে লেখা যায়; eSpeak যেটা ঠিক পড়ে সেটা দিই
    const ipa = async (t, voice) => { if (voice === 'bn') t = spell(t); const m = await ES({ arguments: ['--phonout', '/o', '-q', '-b', '1', '--ipa', '-v', voice, '-f', '/i'], print() { }, printErr() { }, preRun: [(M) => M.FS.writeFile('/i', t)], instantiateWasm: (im, ok) => { WebAssembly.instantiate(EM, im).then((x) => ok(x, EM)); return {}; } }); return m.FS.readFile('/o', { encoding: 'utf8' }).replace(/\([a-z-]+\)/g, '').replace(/\s+/g, ' ').trim(); };
    const say = async (d) => {
      const ses = await open(d.model);
      const P = { '।': '.', '.': '.', '?': '?', '!': '!', ',': ',', ';': ',', ':': ',', '\n': '.', '—': ',', '–': ',' }, sent = [[]]; // বাক্য, আর তার ভেতরে কমায় ভাগ
      for (const m of d.text.replace(/[“”"'‘’()*_…]+/g, (q) => (q.includes('…') ? '।' : ' ')).matchAll(/([^।.?!,;:\n—–]*)([।.?!,;:\n—–]*)/g)) { if (m[1].trim()) sent[sent.length - 1].push([m[1].trim(), P[m[2][0]] || '.']); if (/[।.?!\n]/.test(m[2]) && sent[sent.length - 1].length) { if (/[?!]/.test(m[2])) sent[sent.length - 1].at(-1)[1] = /\?/.test(m[2]) ? '?' : '!'; sent.push([]); } }
      const out = [], S = sent.filter((s) => s.length), said = []; let i = 0;
      for (const s of S) {
        let ph = ''; for (const [t, p] of s) { const q = await ipa(t, d.model.v); if (q) ph += (ph ? ' ' : '') + q + p; } if (!ph) continue; said.push(ph);
        const ids = [1, 0], c = [...ph.normalize('NFD')]; for (let k = 0; k < c.length; k++) { const two = c[k] + (c[k + 1] || ''), id = MAP[two] !== undefined ? (k++, MAP[two]) : MAP[c[k]]; if (id !== undefined) ids.push(id, 0); } ids.push(2);
        const I = (a, sh) => new ort.Tensor('int64', BigInt64Array.from(a.map(BigInt)), sh), r = await ses.run({ input: I(ids, [1, ids.length]), input_lengths: I([ids.length], [1]), scales: new ort.Tensor('float32', Float32Array.from([d.life ? 0.667 : 0.5, 1 / d.speed, d.life ? 0.6 : 0.333]), [3]), ...(d.model.multi && { sid: I([d.sid], [1]) }) });
        out.push(Float32Array.from(r[ses.outputNames[0]].data)); postMessage({ load: 'say', k: ++i / S.length });
      }
      if (!out.length) throw new Error('empty'); const gap = Math.round(22050 * 0.28 / d.speed), n = out.reduce((a, b) => a + b.length + gap, 0), x = new Float32Array(n); let o = 0; for (const a of out) { x.set(a, o); o += a.length + gap; } return { x, said };
    };
    let q = Promise.resolve(); onmessage = (e) => { q = q.then(async () => { try { await init(e.data); const { x, said } = await say(e.data); postMessage({ id: e.data.id, x, said }, [x.buffer]); } catch (err) { postMessage({ id: e.data.id, err: String(err && err.message || err) }); } }); };
  };
  // উচ্চারণ চিহ্ন -> মডেলের নম্বর (bn_BD-google-medium.onnx.json থেকে)
  const MAP = {"0":130,"1":131,"2":132,"3":133,"4":134,"5":135,"6":136,"7":137,"8":138,"9":139,"_":0,"^":1,"$":2," ":3,"!":4,"'":5,"(":6,")":7,",":8,"-":9,".":10,":":11,";":12,"?":13,"a":14,"b":15,"c":16,"d":17,"e":18,"f":19,"h":20,"i":21,"j":22,"k":23,"l":24,"m":25,"n":26,"o":27,"p":28,"q":29,"r":30,"s":31,"t":32,"u":33,"v":34,"w":35,"x":36,"y":37,"z":38,"æ":39,"ç":40,"ð":41,"ø":42,"ħ":43,"ŋ":44,"œ":45,"ǀ":46,"ǁ":47,"ǂ":48,"ǃ":49,"ɐ":50,"ɑ":51,"ɒ":52,"ɓ":53,"ɔ":54,"ɕ":55,"ɖ":56,"ɗ":57,"ɘ":58,"ə":59,"ɚ":60,"ɛ":61,"ɜ":62,"ɞ":63,"ɟ":64,"ɠ":65,"ɡ":66,"ɢ":67,"ɣ":68,"ɤ":69,"ɥ":70,"ɦ":71,"ɧ":72,"ɨ":73,"ɪ":74,"ɫ":75,"ɬ":76,"ɭ":77,"ɮ":78,"ɯ":79,"ɰ":80,"ɱ":81,"ɲ":82,"ɳ":83,"ɴ":84,"ɵ":85,"ɶ":86,"ɸ":87,"ɹ":88,"ɺ":89,"ɻ":90,"ɽ":91,"ɾ":92,"ʀ":93,"ʁ":94,"ʂ":95,"ʃ":96,"ʄ":97,"ʈ":98,"ʉ":99,"ʊ":100,"ʋ":101,"ʌ":102,"ʍ":103,"ʎ":104,"ʏ":105,"ʐ":106,"ʑ":107,"ʒ":108,"ʔ":109,"ʕ":110,"ʘ":111,"ʙ":112,"ʛ":113,"ʜ":114,"ʝ":115,"ʟ":116,"ʡ":117,"ʢ":118,"ʲ":119,"ˈ":120,"ˌ":121,"ː":122,"ˑ":123,"˞":124,"β":125,"θ":126,"χ":127,"ᵻ":128,"ⱱ":129,"̧":140,"̃":141,"̪":142,"̯":143,"̩":144,"ʰ":145,"ˤ":146,"ε":147,"↓":148,"#":149,"\"":150,"↑":151,"̺":152,"̻":153,"g":154,"ʦ":155,"X":156,"̝":157,"̊":158,"ɝ":159,"ʷ":160,"aɪ":161,"aʊ":162,"ɔɪ":163,"eɪ":164,"oʊ":165};

  let W = null, seq = 0; const wait = new Map(); let onload = null;
  const worker = () => { if (W) return W; W = new Worker(URL.createObjectURL(new Blob(['(' + work + ')()'], { type: 'text/javascript' }))); W.onmessage = ({ data: d }) => { if (d.load) return onload && onload(d.load, d.k); const w = wait.get(d.id); wait.delete(d.id); if (w) d.err ? w[1](new Error(d.err)) : w[0](d); }; W.onerror = (e) => { wait.forEach((w) => w[1](new Error(e.message || 'worker'))); wait.clear(); W = null; }; return W; };
  const wav = (x, sr) => { const v = new DataView(new ArrayBuffer(44 + x.length * 2)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, x.length * 2, true); let p = 0.01; for (const a of x) p = Math.max(p, Math.abs(a)); for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.round(x[i] / p * 0.85 * 32767), true); return new Blob([v.buffer], { type: 'audio/wav' }); };
  V.wavBytes = (pcm, sr, ch = 1) => { const bps = 2, block = ch * bps, v = new DataView(new ArrayBuffer(44 + pcm.byteLength)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * block, true); v.setUint16(32, block, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, pcm.byteLength, true); new Uint8Array(v.buffer, 44).set(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)); return new Blob([v.buffer], { type: 'audio/wav' }); };
  // text বলে শোনানো WAV; progress(কী হচ্ছে, ০-১)
  V.speak = (text, { sid = 0, speed = 1, life = false, progress, provider, voice, woman = F.includes(sid) } = {}) => {
    if (provider && provider !== 'piper') return V.speakWith(provider, text, { voice, speed, progress }); // voices.js
    const model = V.isEnglish(text) ? MODELS[woman ? 'enf' : 'enm'] : MODELS.bn, all = model.size + 18485010;
    return new Promise((ok, no) => { const id = ++seq, parts = {}; onload = progress && ((k, v) => { parts[k] = v; if (k === 'say') progress('say', v); else progress('load', ((parts.model || 0) * model.size + (parts.espeak ?? (parts.model ? 1 : 0)) * 18485010) / all); }); wait.set(id, [(d) => ok({ blob: wav(d.x, 22050), dur: d.x.length / 22050, said: d.said }), no]); worker().postMessage({ id, text, sid, speed, life, map: MAP, ort: V.ort, espeak: V.espeak, model }); });
  };
  // c লম্বা হলে পরের কথাগুলো (যে-ই বলুক) পিছিয়ে যায়, চাপা পড়ে না; দরকারে দৃশ্যও লম্বা হয়। was = আগে কোথায় শেষ হতো
  V.makeRoom = (d, c, was) => {
    const all = d.objs.flatMap((x) => x.says || []), later = all.filter((x) => x !== c && x.start >= Math.min(was, c.start + c.dur) - 0.05), k = later.length ? c.start + c.dur + 0.15 - Math.min(...later.map((x) => x.start)) : 0; if (k > 0) later.forEach((x) => (x.start = Math.round((x.start + k) * 100) / 100));
    const end = Math.max(...all.map((x) => x.start + x.dur)); if (end > d.dur) d.dur = Math.round((end + 0.4) * 100) / 100;
  };
  // একটা সংলাপের (c) কণ্ঠ বানিয়ে বসানো; o = যে বলছে, d = দৃশ্য
  V.voiceClip = async (o, c, d, progress) => {
    const was = c.start + c.dur, text = c.text || c.en || '', a0 = c.tts || {}, sid = a0.who && a0.who !== 'auto' ? +a0.who.slice(1) : V.pick(o.p || {});
    const provider = V.active ? V.active() : 'piper', gate = provider === 'gateway' && await V.gate(), voice = provider === 'piper' ? '' : V.voiceFor(provider, o.p || {}, V.pvOf(provider, a0));
    const free = provider === 'piper' && !V.isEnglish(text); if (free && !c.emo && !a0.plain) { const f = B3.feelOf(o, c); if (f) c.emo = f; }
    // কঠিন শব্দ ঠিক করা, আবেগের গতি, আর "…" এ থামা (voicework.js)
    const F = free ? B3.feelParts(text, c.emo) : [{ t: text }], parts = F.flatMap((q) => { if (q.ha) return [q]; const s = B3.sayParts(B3.sayAs(q.t, provider), a0.pause); return (s.length ? s : [q.t]).map((t, i, A) => ({ t, gap: i < A.length - 1 ? a0.pause : 0.05 })); }), speed = B3.clamp((a0.speed || 1) * ((B3.EMOTIONS[c.emo] || {}).speed || 1), 0.5, 2), R = []; const life = ['happy', 'excited', 'angry', 'shout', 'laugh', 'cry', 'scared'].includes(c.emo);
    for (const p of parts) if (p.ha) { const q = await V.speak(p.ha, { sid, speed: 0.9, progress }), b = await B3.actx().decodeAudioData(await q.blob.arrayBuffer()), y = B3.laughFrom(b.getChannelData(0), b.sampleRate, p.n, p.sob); R.push({ blob: V.wavBytes(Int16Array.from(y, (v) => Math.round(v * 32767)), b.sampleRate), dur: y.length / b.sampleRate, said: [] }); } else R.push(await V.speak(p.t, { sid, speed, life, progress, provider, voice }));
     const r = R.length > 1 ? { ...(await B3.joinVoices(R.map((x) => x.blob), parts.map((p) => p.gap ?? 0.1))), said: R.flatMap((x) => x.said || []) } : R[0];
    const a = await B3.addAsset(r.blob, B3.T(['বানানো কণ্ঠ', 'Made voice']) + ': ' + text.slice(0, 24), 'audio'); c.src = 'f:' + a.id; B3.edit.newVoice(c); const add = F[0].add && F[0]; if (add) c.said = Array(add.n).fill(add.ha).join(' ') + '। ' + text; c.vfx = c.vfx && c.vfx !== 'none' ? c.vfx : 'auto'; c.tts = { ...a0, part: undefined, stale: undefined, text, provider, ...(voice && { voice }), ...(gate && gate.step && { by: gate.step.provider }) }; const b = await B3.loadSound(B3.voiceSrc(o, c)); c.dur = Math.round((b ? b.duration : r.dur) * 100) / 100;
    V.makeRoom(d, c, was); return r;
  };
})(window.B3);
