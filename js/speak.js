/* speak.js: লেখা থেকে বাংলা কণ্ঠ। মানুষের রেকর্ড থেকে শেখা "Piper" কণ্ঠ (বাংলাদেশ ও ভারতের ১৬ জন) এই ব্রাউজারের ভেতরেই চলে।
   কোনো অ্যাকাউন্ট বা টাকা লাগে না, লেখা কোথাও পাঠানো হয় না। প্রথমবার প্রায় ১১০ MB নামে, পরে ব্রাউজারে জমা থাকে।
   ধাপ: লেখা -> উচ্চারণ (eSpeak NG) -> আওয়াজ (Piper মডেল, ONNX Runtime) -> WAV। পুরোটা আলাদা Worker এ, তাই পাতা আটকায় না। */
(function (B3) {
  'use strict';
  const V = B3.TTS = {
    ort: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/', espeak: 'https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/',
    model: 'https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e/bn/bn_BD/google/medium/bn_BD-google-medium.onnx',
    gemini: { key: localStorage.getItem('b3_gemini_key') || '', model: localStorage.getItem('b3_gemini_model') || 'gemini-2.5-flash-preview-tts', voice: localStorage.getItem('b3_gemini_voice') || 'Kore', enabled: localStorage.getItem('b3_gemini_enabled') === '1' }
  };
  V.saveGemini = (o = {}) => { Object.assign(V.gemini, o); try { localStorage.setItem('b3_gemini_key', V.gemini.key || ''); localStorage.setItem('b3_gemini_model', V.gemini.model || ''); localStorage.setItem('b3_gemini_voice', V.gemini.voice || 'Kore'); localStorage.setItem('b3_gemini_enabled', V.gemini.enabled ? '1' : ''); } catch (_) {} };
  V.geminiVoices = { Kore:['Kore (firm)','Kore'], Puck:['Puck (upbeat)','Puck'], Charon:['Charon (calm)','Charon'], Fenrir:['Fenrir (deep)','Fenrir'], Aoede:['Aoede (clear)','Aoede'], Leda:['Leda (soft)','Leda'], Zephyr:['Zephyr (bright)','Zephyr'] };
  const F = [12, 15], M = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14]; // মডেলের ভেতরের বক্তা নম্বর: নারী, পুরুষ
  V.speakers = { auto: ['চরিত্র অনুযায়ী নিজে বাছুক', 'Pick by character'] };
  F.forEach((s, i) => (V.speakers['s' + s] = [`নারী কণ্ঠ ${'১২'[i]}`, `Woman ${i + 1}`])); M.forEach((s, i) => (V.speakers['s' + s] = [`পুরুষ কণ্ঠ ${String(i + 1).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d])}`, `Man ${i + 1}`]));
  // একই চরিত্র সব দৃশ্যে একই মানুষের গলা পায়
  V.pick = (p) => { const k = B3.voiceKind(p), fem = k === 'f' || (k !== 'm' && (p.lash || ['daini', 'cat', 'pakhi', 'parrot'].includes(k))), L = fem ? F : M; return L[Math.floor(B3.charSeed(p) * 9973) % L.length]; };

  const work = () => { // এই অংশ Worker এর ভেতরে চলে
    let ready, ort, ES, EM, ses, MAP;
    const get = async (url, name, size) => {
      let c = null; try { c = await caches.open('b3-voice-1'); const h = await c.match(url); if (h) return h.arrayBuffer(); } catch (_) { }
      const r = await fetch(url); if (!r.ok) throw new Error('download ' + r.status); const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; postMessage({ load: name, k: Math.min(1, n / size) }); }
      const b = new Blob(parts); if (c) try { await c.put(url, new Response(b)); } catch (_) { } return b.arrayBuffer();
    };
    const init = (o) => ready || (ready = (async () => {
      const [mod, ew, model] = await Promise.all([import(o.espeak + 'espeak-ng.js'), get(o.espeak + 'espeak-ng.wasm', 'espeak', 18485010), get(o.model, 'model', 76782515)]);
      ES = mod.default; EM = await WebAssembly.compile(ew); importScripts(o.ort + 'ort.wasm.min.js'); ort = self.ort; ort.env.wasm.wasmPaths = o.ort; ort.env.wasm.numThreads = 1; ses = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] }); MAP = o.map;
    })().catch((e) => { ready = null; throw e; }));
    const spell = (t) => t.replace(/\u09df/g, '\u09af\u09bc').replace(/\u09af\u09bc(?=[\u09be-\u09cc])/g, '\u09df').replace(/\u09a1\u09bc/g, '\u09dc').replace(/\u09a2\u09bc/g, '\u09dd'); // ('ড়' এর চিহ্ন 'r.' ই থাকবে, মডেল ওটাই শিখেছে, 'ɽ' নয়) য়, ড়, ঢ় দুইভাবে লেখা যায়; eSpeak যেটা ঠিক পড়ে সেটা দিই
    const ipa = async (t) => { t = spell(t); const m = await ES({ arguments: ['--phonout', '/o', '-q', '-b', '1', '--ipa', '-v', 'bn', '-f', '/i'], print() { }, printErr() { }, preRun: [(M) => M.FS.writeFile('/i', t)], instantiateWasm: (im, ok) => { WebAssembly.instantiate(EM, im).then((x) => ok(x, EM)); return {}; } }); return m.FS.readFile('/o', { encoding: 'utf8' }).replace(/\([a-z-]+\)/g, '').replace(/\s+/g, ' ').trim(); };
    const say = async (d) => {
      const P = { '।': '.', '.': '.', '?': '?', '!': '!', ',': ',', ';': ',', ':': ',', '\n': '.', '—': ',', '–': ',' }, sent = [[]]; // বাক্য, আর তার ভেতরে কমায় ভাগ
      for (const m of d.text.replace(/[“”"'‘’()*_…]+/g, (q) => (q.includes('…') ? '।' : ' ')).matchAll(/([^।.?!,;:\n—–]*)([।.?!,;:\n—–]*)/g)) { if (m[1].trim()) sent[sent.length - 1].push([m[1].trim(), P[m[2][0]] || '.']); if (/[।.?!\n]/.test(m[2]) && sent[sent.length - 1].length) { if (/[?!]/.test(m[2])) sent[sent.length - 1].at(-1)[1] = /\?/.test(m[2]) ? '?' : '!'; sent.push([]); } }
      const out = [], S = sent.filter((s) => s.length), said = []; let i = 0;
      for (const s of S) {
        let ph = ''; for (const [t, p] of s) { const q = await ipa(t); if (q) ph += (ph ? ' ' : '') + q + p; } if (!ph) continue; said.push(ph);
        const ids = [1, 0], c = [...ph.normalize('NFD')]; for (let k = 0; k < c.length; k++) { const two = c[k] + (c[k + 1] || ''), id = MAP[two] !== undefined ? (k++, MAP[two]) : MAP[c[k]]; if (id !== undefined) ids.push(id, 0); } ids.push(2);
        const I = (a, sh) => new ort.Tensor('int64', BigInt64Array.from(a.map(BigInt)), sh), r = await ses.run({ input: I(ids, [1, ids.length]), input_lengths: I([ids.length], [1]), scales: new ort.Tensor('float32', Float32Array.from([0.5, 1 / d.speed, 0.333]), [3]), sid: I([d.sid], [1]) });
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
  const wavBytes = (pcm, sr, ch = 1) => { const bps = 2, block = ch * bps, v = new DataView(new ArrayBuffer(44 + pcm.byteLength)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * block, true); v.setUint16(32, block, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, pcm.byteLength, true); new Uint8Array(v.buffer, 44).set(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)); return new Blob([v.buffer], { type: 'audio/wav' }); };
  const b64bytes = (b64) => { const bin = atob(b64); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };

  V.speakGemini = async (text, { voice, model, progress } = {}) => {
    const key = (V.gemini.key || '').trim(); if (!key) throw new Error('gemini key missing');
    const m = model || V.gemini.model || 'gemini-2.5-flash-preview-tts';
    const vname = voice || V.gemini.voice || 'Kore';
    if (progress) progress('load', 0.2);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`;
    const body = {
      contents: [{ parts: [{ text: String(text || '') }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: vname } } }
      }
    };
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) { let msg = 'gemini ' + r.status; try { const e = await r.json(); msg = (e.error && (e.error.message || e.error.status)) || msg; } catch (_) {} throw new Error(msg); }
    const j = await r.json();
    const part = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const inline = part.map((p) => p.inlineData).find((d) => d && d.data);
    if (!inline) throw new Error('empty');
    if (progress) progress('say', 0.9);
    const bytes = b64bytes(inline.data);
    const mime = inline.mimeType || 'audio/L16;codec=pcm;rate=24000';
    const rateM = /rate=(\d+)/.exec(mime);
    const sr = rateM ? +rateM[1] : 24000;
    // Gemini returns raw PCM (16-bit) for audio/L16
    const pcm = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
    const blob = /wav/i.test(mime) ? new Blob([bytes], { type: 'audio/wav' }) : wavBytes(pcm, sr, 1);
    return { blob, dur: pcm.length / sr, said: [text] };
  };

  // text বলে শোনানো WAV; progress(কী হচ্ছে, ০-১)
  V.speak = (text, { sid = 0, speed = 1, progress, provider, voice } = {}) => {
    if (provider === 'gemini' || (provider !== 'piper' && V.gemini && V.gemini.key && V.gemini.enabled)) return V.speakGemini(text, { voice, progress });
    return new Promise((ok, no) => { const id = ++seq, parts = {}; onload = progress && ((k, v) => { parts[k] = v; if (k === 'say') progress('say', v); else progress('load', ((parts.model || 0) * 76.8 + (parts.espeak || 0) * 18.5) / 95.3); }); wait.set(id, [(d) => ok({ blob: wav(d.x, 22050), dur: d.x.length / 22050, said: d.said }), no]); worker().postMessage({ id, text, sid, speed, map: MAP, ort: V.ort, espeak: V.espeak, model: V.model }); });
  };
  // একটা সংলাপের (c) কণ্ঠ বানিয়ে বসানো; o = যে বলছে, d = দৃশ্য
  V.voiceClip = async (o, c, d, progress) => {
    const was = c.start + c.dur, text = c.text || c.en || '', a0 = c.tts || {}, sid = a0.who && a0.who !== 'auto' ? +a0.who.slice(1) : V.pick(o.p || {});
    const provider = a0.provider || (V.gemini.enabled && V.gemini.key ? 'gemini' : 'piper');
    const r = await V.speak(text, { sid, speed: a0.speed || 1, progress, provider, voice: a0.gvoice || V.gemini.voice });
    const a = await B3.addAsset(r.blob, B3.T(['বানানো কণ্ঠ', 'Made voice']) + ': ' + text.slice(0, 24), 'audio'); c.src = 'f:' + a.id; c.vfx = c.vfx && c.vfx !== 'none' ? c.vfx : 'auto'; c.tts = { ...a0, text, provider }; const b = await B3.loadSound(B3.voiceSrc(o, c)); c.dur = Math.round((b ? b.duration : r.dur) * 100) / 100;
    const all = d.objs.flatMap((x) => x.says || []), later = all.filter((x) => x !== c && x.start >= Math.min(was, c.start + c.dur) - 0.05), k = later.length ? c.start + c.dur + 0.15 - Math.min(...later.map((x) => x.start)) : 0; if (k > 0) later.forEach((x) => (x.start = Math.round((x.start + k) * 100) / 100)); // পরের কথাগুলো (যে-ই বলুক) পিছিয়ে যায়, চাপা পড়ে না
    const end = Math.max(...all.map((x) => x.start + x.dur)); if (end > d.dur) d.dur = Math.round((end + 0.4) * 100) / 100; return r;
  };
})(window.B3);
