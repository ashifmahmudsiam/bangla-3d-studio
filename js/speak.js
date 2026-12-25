/* speak.js: লেখা থেকে বাংলা কণ্ঠ, এই ব্রাউজারের ভেতরেই চলে। দুই রকম, দুটোই মানুষের রেকর্ড থেকে শেখা:
   tiny-swara (একজন ছেলে, একজন মেয়ে; না বাছলে এটাই) আর "Piper" (বাংলাদেশ ও ভারতের ১৬ জন)।
   কোনো অ্যাকাউন্ট বা টাকা লাগে না, লেখা কোথাও পাঠানো হয় না। প্রথমবার প্রায় ৫০ MB নামে (Piper বাছলে আরও ৭৭ MB), পরে ব্রাউজারে জমা থাকে।
   ইংরেজি কথা বলে আলাদা দুটো কণ্ঠ (kristin নারী, norman পুরুষ; public domain), লাগলে তবেই নামে, প্রতিটা প্রায় ৬৩ MB।
   ধাপ: লেখা -> উচ্চারণ (eSpeak NG) -> আওয়াজ (Piper মডেল, ONNX Runtime) -> WAV। পুরোটা আলাদা Worker এ, তাই পাতা আটকায় না। */
(function (B3) {
  'use strict';
  const V = B3.TTS = {
    ort: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/', espeak: 'https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/',
    model: 'https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e/bn/bn_BD/google/medium/bn_BD-google-medium.onnx'
  };
  // key ছাড়া যে মডেলগুলো চলে: ঠিকানা, মাপ (বাইট), eSpeak এর ভাষা; multi = এক মডেলে অনেক বক্তা
  const EN = 'https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e/en/en_US/', MODELS = { sw: { url: 'https://huggingface.co/Xeven7/tiny-swara/resolve/9432a340c46249c8acae4ff4b062d46b9cbd1991/onnx/tiny-swara.onnx', size: 21387142, v: 'bn', sw: true }, bn: { url: V.model, size: 76782515, v: 'bn', multi: true }, enf: { url: EN + 'kristin/medium/en_US-kristin-medium.onnx', size: 63.5e6, v: 'en' }, enm: { url: EN + 'norman/medium/en_US-norman-medium.onnx', size: 63.5e6, v: 'en' } };
  V.isEnglish = (t) => !/[\u0980-\u09ff]/.test(t) && /[a-z]/i.test(t);
  const F = [12, 15], M = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14]; // মডেলের ভেতরের বক্তা নম্বর: নারী, পুরুষ
  // tiny-swara: বক্তা ১০০ মেয়ে, ১০১ ছেলে; hz = তাদের নিজের গলার সুর। সুর মডেলের ভেতরেই বদলায়, তাই বয়স মেলাতে গলা বিকৃত করতে হয় না
  const NEW = { 100: { v: 0, hz: 299 }, 101: { v: 1, hz: 161 } };
  V.speakers = { auto: ['চরিত্র অনুযায়ী নিজে বাছুক', 'Pick by character'], s101: ['ছেলের কণ্ঠ (নতুন)', 'Male voice (new)'], s100: ['মেয়ের কণ্ঠ (নতুন)', 'Female voice (new)'] };
  F.forEach((s, i) => (V.speakers['s' + s] = [`নারী কণ্ঠ ${'১২'[i]}`, `Woman ${i + 1}`])); M.forEach((s, i) => (V.speakers['s' + s] = [`পুরুষ কণ্ঠ ${String(i + 1).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d])}`, `Man ${i + 1}`]));
  // একই চরিত্র সব দৃশ্যে একই মানুষের গলা পায়
  V.isWoman = (p) => { const k = B3.voiceKind(p); return k === 'f' || (k !== 'm' && !!(p.lash || ['daini', 'cat', 'pakhi', 'parrot'].includes(k))); };
  V.pick = (p) => (V.isWoman(p) ? 100 : 101);
  // চরিত্রের বয়সের সুরে নতুন কণ্ঠ: { v, ps, slow, fit }; fit = গলা মিলে গেছে, voice.js আর বদলাবে না। বাচ্চা ছেলে বলে মেয়ের গলা থেকে, ওটা কাছাকাছি
  V.tune = (p, sid, auto) => {
    const k = B3.voiceKind(p), y = B3.yearsOf(p); if (k !== 'm' && k !== 'f') return { v: NEW[sid].v, ps: 0, slow: 1, fit: false };
    const hz = B3.ageHz(k, y), n = NEW[auto && hz > 175 ? 100 : sid], far = Math.log(hz / n.hz); // অর্ধেক পথ যায়: পুরোটা টানলে গলার স্বাভাবিক ভাব কমে
    return { v: n.v, ps: B3.clamp(far / 2 + Math.log((p.vp || 1) * (0.95 + 0.1 * B3.charSeed(p))), -0.4, 0.5), slow: y > 60 ? 0.9 : 1, fit: Math.abs(far) < 0.6 };
  };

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
    const ipa = async (t, voice, sep) => { if (voice === 'bn') t = spell(t); const m = await ES({ arguments: ['--phonout', '/o', '-q', '-b', '1', '--ipa', ...(sep ? ['--sep=_'] : []), '-v', voice, '-f', '/i'], print() { }, printErr() { }, preRun: [(M) => M.FS.writeFile('/i', t)], instantiateWasm: (im, ok) => { WebAssembly.instantiate(EM, im).then((x) => ok(x, EM)); return {}; } }); return m.FS.readFile('/o', { encoding: 'utf8' }).replace(sep ? /\([a-z-]+\)_?/g : /\([a-z-]+\)/g, '').replace(/\s+/g, ' ').trim(); };
    // tiny-swara: উচ্চারণ -> মডেলের নম্বর; '_' দিয়ে আলাদা করা একেকটা ধ্বনি, জোর আলাদা ঘরে
    const swIds = (S, clauses) => {
      const ID = new Map(S.ph.map((q, i) => [q, i + 17])), VO = new Set(S.ph.slice(44)), FB = new Map(S.fb.split(',').map((q) => { const a = q.split(' '); return [a[0], a.slice(1)]; })), PU = { ',': 5, '.': 6, '?': 7, '!': 8, ';': 9 };
      const near = (q) => { if (ID.has(q)) return [q]; if (FB.has(q)) return FB.get(q); const b = q.normalize('NFD').replace(/\p{M}/gu, ''); for (const c of [b, b.replace('ː', ''), b + 'ː']) { if (ID.has(c)) return [c]; if (FB.has(c)) return FB.get(c); } return null; };
      const ids = [1], st = [0], put = (i, s) => { ids.push(i); st.push(s); };
      for (const [ph, p] of clauses) {
        for (const w of ph.split(' ')) { const U = w.split('_').map((q) => [q.replace(/[ˈˌ()\u200b-\u200f\u2060]/g, ''), q.includes('ˈ') ? 1 : q.includes('ˌ') ? 2 : 0]).filter((q) => q[0]); if (!U.length) continue; if (ids[ids.length - 1] >= 17) put(3, 0); for (const [q, s] of U) { const L = near(q); if (!L) continue; const c = Math.max(0, L.findIndex((x) => VO.has(x))); L.forEach((x, i) => put(ID.get(x), i === c ? s : 0)); } }
        put(PU[p] || 6, 0);
      }
      put(2, 0); return { ids, st };
    };
    const say = async (d) => {
      const ses = await open(d.model), sr = d.model.sw ? 24000 : 22050;
      const P = { '।': '.', '.': '.', '?': '?', '!': '!', ',': ',', ';': ',', ':': ',', '\n': '.', '—': ',', '–': ',' }, sent = [[]]; // বাক্য, আর তার ভেতরে কমায় ভাগ
      for (const m of d.text.replace(/[“”"'‘’()*_…]+/g, (q) => (q.includes('…') ? '।' : ' ')).matchAll(/([^।.?!,;:\n—–]*)([।.?!,;:\n—–]*)/g)) { if (m[1].trim()) sent[sent.length - 1].push([m[1].trim(), P[m[2][0]] || '.']); if (/[।.?!\n]/.test(m[2]) && sent[sent.length - 1].length) { if (/[?!]/.test(m[2])) sent[sent.length - 1].at(-1)[1] = /\?/.test(m[2]) ? '?' : '!'; sent.push([]); } }
      const out = [], S = sent.filter((s) => s.length), said = []; let i = 0;
      for (const s of S) {
        if (d.model.sw) {
          const L = []; for (const [t, p] of s) { const q = await ipa(t, 'bn', true); if (q) L.push([q, p]); } if (!L.length) continue; said.push(L.map((q) => q[0].replace(/_/g, '') + q[1]).join(' '));
          const { ids, st } = swIds(d.sw, L), I = (a, sh) => new ort.Tensor('int64', BigInt64Array.from(a.map(BigInt)), sh), N = (v) => new ort.Tensor('float32', Float32Array.of(v), [1]); if (ids.length > 512) throw new Error('long');
          const r = await ses.run({ tokens: I(ids, [1, ids.length]), stress: I(st, [1, ids.length]), voice: I([d.v], [1]), speed: N(d.speed), pitch_shift: N(d.ps), pitch_range: N(d.life ? 1.2 : 1) }); out.push(Float32Array.from(r.audio.data)); postMessage({ load: 'say', k: ++i / S.length }); continue;
        }
        let ph = ''; for (const [t, p] of s) { const q = await ipa(t, d.model.v); if (q) ph += (ph ? ' ' : '') + q + p; } if (!ph) continue; said.push(ph);
        const ids = [1, 0], c = [...ph.normalize('NFD')]; for (let k = 0; k < c.length; k++) { const two = c[k] + (c[k + 1] || ''), id = MAP[two] !== undefined ? (k++, MAP[two]) : MAP[c[k]]; if (id !== undefined) ids.push(id, 0); } ids.push(2);
        const I = (a, sh) => new ort.Tensor('int64', BigInt64Array.from(a.map(BigInt)), sh), r = await ses.run({ input: I(ids, [1, ids.length]), input_lengths: I([ids.length], [1]), scales: new ort.Tensor('float32', Float32Array.from([d.life ? 0.667 : 0.5, 1 / d.speed, d.life ? 0.6 : 0.333]), [3]), ...(d.model.multi && { sid: I([d.sid], [1]) }) });
        out.push(Float32Array.from(r[ses.outputNames[0]].data)); postMessage({ load: 'say', k: ++i / S.length });
      }
      if (!out.length) throw new Error('empty'); const gap = Math.round(sr * (d.model.sw ? 0.2 : 0.28) / d.speed), n = out.reduce((a, b) => a + b.length + gap, 0), x = new Float32Array(n); let o = 0; for (const a of out) { x.set(a, o); o += a.length + gap; } return { x, said, sr };
    };
    // SNAC এর নম্বর (gateway/indic.js) থেকে আওয়াজ; প্রতি ৭টায় এক টুকরা সময়
    const unsnac = async (d) => {
      const ses = await open(d.model), I = (a) => new ort.Tensor('int64', BigInt64Array.from(a.map(BigInt)), [1, a.length]), out = [];
      for (const c of d.codes) { const A = [], B = [], C = []; for (let i = 0; i + 6 < c.length; i += 7) { A.push(c[i]); B.push(c[i + 1], c[i + 4]); C.push(c[i + 2], c[i + 3], c[i + 5], c[i + 6]); } const r = await ses.run({ 'audio_codes.0': I(A), 'audio_codes.1': I(B), 'audio_codes.2': I(C) }); out.push(Float32Array.from(r[ses.outputNames[0]].data)); }
      const gap = 24000 * 0.12, x = new Float32Array(out.reduce((n, a) => n + a.length, gap * (out.length - 1))); let o = 0; for (const a of out) { x.set(a, o); o += a.length + gap; } return { x, said: [], sr: 24000 };
    };
    let q = Promise.resolve(); onmessage = (e) => { q = q.then(async () => { try { await init(e.data); const { x, said, sr } = await (e.data.codes ? unsnac : say)(e.data); postMessage({ id: e.data.id, x, said, sr }, [x.buffer]); } catch (err) { postMessage({ id: e.data.id, err: String(err && err.message || err) }); } }); };
  };
  // উচ্চারণ চিহ্ন -> মডেলের নম্বর (bn_BD-google-medium.onnx.json থেকে)
  const MAP = {"0":130,"1":131,"2":132,"3":133,"4":134,"5":135,"6":136,"7":137,"8":138,"9":139,"_":0,"^":1,"$":2," ":3,"!":4,"'":5,"(":6,")":7,",":8,"-":9,".":10,":":11,";":12,"?":13,"a":14,"b":15,"c":16,"d":17,"e":18,"f":19,"h":20,"i":21,"j":22,"k":23,"l":24,"m":25,"n":26,"o":27,"p":28,"q":29,"r":30,"s":31,"t":32,"u":33,"v":34,"w":35,"x":36,"y":37,"z":38,"æ":39,"ç":40,"ð":41,"ø":42,"ħ":43,"ŋ":44,"œ":45,"ǀ":46,"ǁ":47,"ǂ":48,"ǃ":49,"ɐ":50,"ɑ":51,"ɒ":52,"ɓ":53,"ɔ":54,"ɕ":55,"ɖ":56,"ɗ":57,"ɘ":58,"ə":59,"ɚ":60,"ɛ":61,"ɜ":62,"ɞ":63,"ɟ":64,"ɠ":65,"ɡ":66,"ɢ":67,"ɣ":68,"ɤ":69,"ɥ":70,"ɦ":71,"ɧ":72,"ɨ":73,"ɪ":74,"ɫ":75,"ɬ":76,"ɭ":77,"ɮ":78,"ɯ":79,"ɰ":80,"ɱ":81,"ɲ":82,"ɳ":83,"ɴ":84,"ɵ":85,"ɶ":86,"ɸ":87,"ɹ":88,"ɺ":89,"ɻ":90,"ɽ":91,"ɾ":92,"ʀ":93,"ʁ":94,"ʂ":95,"ʃ":96,"ʄ":97,"ʈ":98,"ʉ":99,"ʊ":100,"ʋ":101,"ʌ":102,"ʍ":103,"ʎ":104,"ʏ":105,"ʐ":106,"ʑ":107,"ʒ":108,"ʔ":109,"ʕ":110,"ʘ":111,"ʙ":112,"ʛ":113,"ʜ":114,"ʝ":115,"ʟ":116,"ʡ":117,"ʢ":118,"ʲ":119,"ˈ":120,"ˌ":121,"ː":122,"ˑ":123,"˞":124,"β":125,"θ":126,"χ":127,"ᵻ":128,"ⱱ":129,"̧":140,"̃":141,"̪":142,"̯":143,"̩":144,"ʰ":145,"ˤ":146,"ε":147,"↓":148,"#":149,"\"":150,"↑":151,"̺":152,"̻":153,"g":154,"ʦ":155,"X":156,"̝":157,"̊":158,"ɝ":159,"ʷ":160,"aɪ":161,"aʊ":162,"ɔɪ":163,"eɪ":164,"oʊ":165};

  // tiny-swara এর ধ্বনি (নম্বর ১৭ থেকে; ৪৫ তমটা থেকে স্বর) আর তালিকায় নেই এমন ধ্বনির কাছেরটা (মডেলের config.json, inventory.json থেকে)
  const SW = { ph: 'ɾ n ʃ k t b m l p d h ʈ ɟ ɡ kʰ j tʃʰ tʃ ŋ dʒ bʰ tʰ dʰ r. ɖ s f r ʈʰ ɡʰ w ɟʰ dʰː ɖʰ tː ɟː dʒː kʰː tʰː ɡː cʰ bː dː c ɔ a e i o u æ oː ã aː õ ũ ɔ̃ ə ɔː iː'.split(' '), fb: 'ʈʈ ʈ,kː k,ĩ i,ẽ e,pː p,ɡʰː ɡː,p̃ p,l̩ l,ʈʰʈʰ ʈ,ɖɖ ɖ,æ a,ɑ a,ɛ e,ɪ i,ᵻ i,ʊ u,ʌ ɔ,ə ɔ,ɐ ɔ,ɜ ɔ,ɚ ɔ ɾ,ɝ ɔ ɾ,ɔː ɔ,ɔːɹ ɔ ɾ,ɹ ɾ,θ tʰ,ð d,v b,f p,z dʒ,ʒ ʃ,w o,aɪ a i,aʊ a u,eɪ e i,oʊ o u,ɔɪ ɔ i' };

  let W = null, seq = 0; const wait = new Map(); let onload = null;
  const worker = () => { if (W) return W; W = new Worker(URL.createObjectURL(new Blob(['(' + work + ')()'], { type: 'text/javascript' }))); W.onmessage = ({ data: d }) => { if (d.load) return onload && onload(d.load, d.k); const w = wait.get(d.id); wait.delete(d.id); if (w) d.err ? w[1](new Error(d.err)) : w[0](d); }; W.onerror = (e) => { wait.forEach((w) => w[1](new Error(e.message || 'worker'))); wait.clear(); W = null; }; return W; };
  const wav = (x, sr) => { const v = new DataView(new ArrayBuffer(44 + x.length * 2)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, x.length * 2, true); let p = 0.01; for (const a of x) p = Math.max(p, Math.abs(a)); for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.round(x[i] / p * 0.85 * 32767), true); return new Blob([v.buffer], { type: 'audio/wav' }); };
  V.wavBytes = (pcm, sr, ch = 1) => { const bps = 2, block = ch * bps, v = new DataView(new ArrayBuffer(44 + pcm.byteLength)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * block, true); v.setUint16(32, block, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, pcm.byteLength, true); new Uint8Array(v.buffer, 44).set(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)); return new Blob([v.buffer], { type: 'audio/wav' }); };
  // text বলে শোনানো WAV; progress(কী হচ্ছে, ০-১)
  V.speak = (text, { sid = 0, speed = 1, life = false, progress, provider, voice, woman = F.includes(sid) || sid === 100, tune, emo } = {}) => {
    if (provider && provider !== 'piper') return V.speakWith(provider, text, { voice, speed, progress, emo }); // voices.js
    const model = V.isEnglish(text) ? MODELS[woman ? 'enf' : 'enm'] : NEW[sid] ? MODELS.sw : MODELS.bn, all = model.size + 18485010;
    return new Promise((ok, no) => { const id = ++seq, parts = {}; onload = progress && ((k, v) => { parts[k] = v; if (k === 'say') progress('say', v); else progress('load', ((parts.model || 0) * model.size + (parts.espeak ?? (parts.model ? 1 : 0)) * 18485010) / all); }); wait.set(id, [(d) => ok({ blob: wav(d.x, d.sr), dur: d.x.length / d.sr, said: d.said }), no]); worker().postMessage({ id, text, sid, life, map: MAP, ...(model.sw ? { sw: SW, v: tune ? tune.v : NEW[sid].v, ps: tune ? tune.ps : 0, speed: speed / 1.2 * (tune ? tune.slow : 1) } : { speed }), ort: V.ort, espeak: V.espeak, model }); });
  };
  const SNAC = { url: 'https://huggingface.co/onnx-community/snac_24khz-ONNX/resolve/f317cdff7efb7b2a63148c9e68bbb0320fe629a1/onnx/decoder_model.onnx', size: 52600822 };
  V.snac = (codes, progress) => new Promise((ok, no) => { const id = ++seq; onload = progress && ((k, v) => { if (k !== 'say') progress('load', v); }); wait.set(id, [(d) => ok({ blob: wav(d.x, d.sr), dur: d.x.length / d.sr }), no]); worker().postMessage({ id, codes, map: MAP, ort: V.ort, espeak: V.espeak, model: SNAC }); });
  // c লম্বা হলে পরের কথাগুলো (যে-ই বলুক) পিছিয়ে যায়, চাপা পড়ে না; দরকারে দৃশ্যও লম্বা হয়। was = আগে কোথায় শেষ হতো
  V.makeRoom = (d, c, was) => {
    const all = d.objs.flatMap((x) => x.says || []), later = all.filter((x) => x !== c && x.start >= Math.min(was, c.start + c.dur) - 0.05), k = later.length ? c.start + c.dur + 0.15 - Math.min(...later.map((x) => x.start)) : 0; if (k > 0) later.forEach((x) => (x.start = Math.round((x.start + k) * 100) / 100));
    const end = Math.max(...all.map((x) => x.start + x.dur)); if (end > d.dur) d.dur = Math.round((end + 0.4) * 100) / 100;
  };
  // একটা সংলাপের (c) কণ্ঠ বানিয়ে বসানো; o = যে বলছে, d = দৃশ্য
  // এই কম্পিউটারের কণ্ঠে হাসি বা ফোঁপানোর একটা "হা": একজনেরটা একবারই বানানো হয়
  const HA = new Map(), nearHa = async (provider, voice, p, progress) => {
    const k = voice + p.ha; if (!HA.has(k)) { const q = await V.speak(Array(4).fill(p.ha).join(' ') + '!', { provider, voice, progress, emo: p.sob ? 'sad' : 'happy' }), v = new Int16Array((await q.blob.arrayBuffer()).slice(44)); HA.set(k, B3.firstHa(Float32Array.from(v, (s) => s / 32768), 24000)); } return [HA.get(k), 24000];
  };
  V.voiceClip = async (o, c, d, progress) => {
    const was = c.start + c.dur, text = c.text || c.en || '', a0 = c.tts || {}, own = a0.who && a0.who !== 'auto', sid = own ? +a0.who.slice(1) : V.pick(o.p || {});
    const provider = V.active ? V.active() : 'piper', gate = provider === 'gateway' && await V.gate(), voice = provider === 'piper' ? '' : V.voiceFor(provider, o.p || {}, V.pvOf(provider, a0));
    const free = provider === 'piper' && !V.isEnglish(text), tune = free && NEW[sid] ? V.tune(o.p || {}, sid, !own) : undefined; if (free && !c.emo && !a0.plain) { const f = B3.autoFeel(o, c); if (f) c.emo = f; }
    const near = provider !== 'piper' && V.providers[provider].local, felt = near ? c.emo || (a0.plain ? '' : B3.autoFeel(o, c)) : '', feel = near ? V.providers[provider].feel(felt, text) : null, tag = near ? V.providers[provider].tag(o.p || {}, voice) : null; // এই কম্পিউটারের মডেল আবেগ নিজেই বলে, বয়সের সুর সামান্য
    // কঠিন শব্দ ঠিক করা, আবেগের গতি, আর "…" এ থামা (voicework.js)
    const F = free ? B3.feelParts(text, c.emo) : near ? B3.feelParts(text, felt) : [{ t: text }], parts = F.flatMap((q) => { if (q.ha) return [q]; const s = B3.sayParts(B3.sayAs(q.t, provider), a0.pause); return (s.length ? s : [q.t]).map((t, i, A) => ({ t, gap: i < A.length - 1 ? a0.pause : 0.05 })); }), speed = B3.clamp((a0.speed || 1) * ((B3.EMOTIONS[c.emo] || {}).speed || 1), 0.5, 2), R = []; const life = ['happy', 'excited', 'angry', 'shout', 'laugh', 'cry', 'scared'].includes(c.emo);
    for (const p of parts) if (p.ha && near) { const y = B3.laughFrom(...await nearHa(provider, voice, p, progress), p.n, p.sob); R.push({ blob: V.wavBytes(Int16Array.from(y, (v) => Math.round(v * 32767)), 24000), dur: y.length / 24000, said: [] }); } else if (p.ha) { const q = await V.speak(p.ha, { sid, speed: 0.9, progress, tune }), b = await B3.actx().decodeAudioData(await q.blob.arrayBuffer()), y = B3.laughFrom(b.getChannelData(0), b.sampleRate, p.n, p.sob); R.push({ blob: V.wavBytes(Int16Array.from(y, (v) => Math.round(v * 32767)), b.sampleRate), dur: y.length / b.sampleRate, said: [] }); } else R.push(await V.speak(p.t, { sid, speed, life, progress, provider, voice, tune, emo: felt }));
    if (near && feel.rate !== 1) for (const q of R) { const b = await B3.actx().decodeAudioData(await q.blob.arrayBuffer()), y = B3.stretchVoice(b.getChannelData(0), b.sampleRate, feel.rate); q.blob = V.wavBytes(Int16Array.from(y, (v) => Math.round(B3.clamp(v, -1, 1) * 32767)), b.sampleRate); q.dur = y.length / b.sampleRate; }
     const r = R.length > 1 ? { ...(await B3.joinVoices(R.map((x) => x.blob), parts.map((p) => p.gap ?? 0.1))), said: R.flatMap((x) => x.said || []) } : R[0];
    const a = await B3.addAsset(r.blob, B3.T(['বানানো কণ্ঠ', 'Made voice']) + ': ' + text.slice(0, 24), 'audio'); c.src = 'f:' + a.id; B3.edit.newVoice(c); const add = F[0].add && F[0]; if (add) c.said = Array(add.n).fill(add.ha).join(' ') + '। ' + text; c.vfx = c.vfx && c.vfx !== 'none' ? c.vfx : 'auto'; c.tts = { ...a0, part: undefined, stale: undefined, fit: (tune && tune.fit) || tag !== null ? c.src + '|' + B3.voiceOf(o.p || {}) : undefined, tag: tag || undefined, felt: near && c.emo && feel.own ? c.src + '|' + c.emo : undefined, fx: near && feel.fx ? c.src + '|' + feel.fx : undefined, text, provider, ...(voice && { voice }), ...(gate && gate.step && { by: gate.step.provider }) }; const b = await B3.loadSound(B3.voiceSrc(o, c)); c.dur = Math.round((b ? b.duration : r.dur) * 100) / 100;
    V.makeRoom(d, c, was); return r;
  };
})(window.B3);
