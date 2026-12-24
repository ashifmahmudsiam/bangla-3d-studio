/* export.js: ভিডিও ফাইল বানানো (পর্দা js/studio/export.js)।
   ১) WebCodecs থাকলে প্রতিটা ফ্রেম আলাদা এঁকে MP4: PC ধীর হলেও ভিডিও আটকায় না। এক codec মাঝপথে ভাঙলে পরেরটা দিয়ে আবার।
   ২) না থাকলে (পুরোনো ব্রাউজার), বা WebM চাইলে MediaRecorder, চলতে চলতে রেকর্ড।
   ফাইল যায় মেমোরির Blob এ, অথবা (handle দিলে) সোজা ডিস্কে, তাই লম্বা ভিডিওতে মেমোরি ভরে না। */
(function (B3) {
  'use strict';
  const S = (w, h, n) => [w, h, n];
  // প্রথমটা আগে থেকে বাছা থাকে, তাই নতুন মাপ শেষে যোগ করুন
  B3.EXPORTS = [
    { id: 'yt', a: '16:9', n: ['ইউটিউব / ফেসবুক ভিডিও (16:9)', 'YouTube / Facebook video (16:9)'], s: [S(1920, 1080, 'Full HD 1080p'), S(1280, 720, 'HD 720p'), S(854, 480, '480p'), S(2560, 1440, '2K 1440p'), S(3840, 2160, '4K 2160p')] },
    { id: 'reel', a: '9:16', n: ['ফেসবুক রিলস / ইউটিউব শর্টস / টিকটক (9:16)', 'Reels / Shorts / TikTok (9:16)'], s: [S(1080, 1920, '1080p, 1080 × 1920'), S(720, 1280, '720p, 720 × 1280'), S(480, 854, '480p, 480 × 854'), S(2160, 3840, '4K, 2160 × 3840')] },
    { id: 'post', a: '1:1', n: ['ফেসবুক পোস্ট, বর্গ (1:1)', 'Facebook post, square (1:1)'], s: [S(1080, 1080, '1080p, 1080 × 1080'), S(720, 720, '720p, 720 × 720'), S(480, 480, '480p, 480 × 480'), S(2160, 2160, '4K, 2160 × 2160')] },
    { id: 'feed', a: '4:5', n: ['ফেসবুক ফিড (4:5)', 'Facebook feed (4:5)'], s: [S(1080, 1350, '1080p, 1080 × 1350'), S(720, 900, '720p, 720 × 900'), S(480, 600, '480p, 480 × 600'), S(2160, 2700, '4K, 2160 × 2700')] }
  ];
  B3.QUALITY = { 0.6: ['কম (ছোট ফাইল)', 'Low (smaller file)'], 1: ['মাঝারি (ভালো)', 'Medium (good)'], 1.6: ['বেশি (সেরা)', 'High (best)'] };
  const bitsOf = (w, h, fps, q) => Math.round(w * h * fps * 0.19 * q);
  // আন্দাজ: ভিডিওর bitrate যতটা চাওয়া হয় encoder সাধারণত তার কমেই পারে, তাই এটা মোটামুটি উপরের সীমা
  B3.exportSize = ({ w, h, fps, quality = 1, dur, format = 'mp4' }) => format === 'wav' ? 44 + Math.ceil(dur * 48000) * 4 : format === 'm4a' ? Math.round(dur * 24000) : Math.round((bitsOf(w, h, fps, quality) + 192000) * dur / 8);
  const CODECS = [['avc1.640033', 'avc'], ['avc1.640034', 'avc'], ['avc1.640028', 'avc'], ['avc1.4d0028', 'avc'], ['avc1.42001f', 'avc'], ['vp09.00.40.08', 'vp9'], ['vp09.00.51.08', 'vp9'], ['av01.0.09M.08', 'av1'], ['av01.0.13M.08', 'av1']];
  // এই যন্ত্রে এই মাপে যা যা চলে, পছন্দের ক্রমে
  async function videoCodecs(w, h, fps, bitrate, most = 3) {
    const out = []; if (!window.VideoEncoder || !VideoEncoder.isConfigSupported) return out;
    for (const [codec, mux] of CODECS) for (const hardwareAcceleration of ['no-preference', 'prefer-software']) {
      if (out.length >= most) return out; const c = { codec, width: w, height: h, bitrate, framerate: fps, hardwareAcceleration, ...(mux === 'avc' ? { avc: { format: 'avc' } } : {}) };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) out.push({ c, mux }); } catch (_) { }
    } return out;
  }
  async function pickAudio(only) {
    if (!window.AudioEncoder) return null;
    for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']].filter((x) => !only || x[1] === only)) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) return { c, mux }; } catch (_) { } }
    return null;
  }
  const recMime = (webm) => window.MediaRecorder && [...(webm ? [] : ['video/mp4;codecs=avc1.640028,mp4a.40.2']), 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  let maxTex = 0; const texSize = () => { if (!maxTex) { const g = document.createElement('canvas').getContext('webgl2'); if (g) { maxTex = g.getParameter(g.MAX_TEXTURE_SIZE); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } else maxTex = 4096; } return maxTex; };
  // এই ব্রাউজারে কী কী হবে: { mp4: codec বা '', webm, m4a, pick (নিজে জায়গা বাছা যায় কি) }
  B3.exportCan = async (w, h, fps, q = 1) => { const big = Math.max(w, h) > texSize(), v = big ? [] : await videoCodecs(w, h, fps, bitsOf(w, h, fps, q), 1); return { mp4: v[0] ? v[0].c.codec : '', webm: !big && !!recMime(true) && !!HTMLCanvasElement.prototype.captureStream, m4a: !!(await pickAudio('aac')), pick: !!window.showSaveFilePicker }; };

  // লম্বা ভিডিও (১০ মিনিটে প্রায় ১ GB) যেন মেমোরি না ভরে: শুরুর অংশ (যেখানে শেষে সূচি বসে) হাতে থাকে, বাকিটা টুকরো টুকরো Blob, ব্রাউজার তা ডিস্কে রাখতে পারে
  function fileSink(samples, type = 'video/mp4') {
    const chunkSize = 16777216 * Math.ceil((samples + 1) * 64 / 16777216), head = new Uint8Array(chunkSize), parts = []; let end = chunkSize, used = 0;
    const onData = (d, pos) => { if (pos < chunkSize) { head.set(d, pos); used = Math.max(used, pos + d.length); return; } if (pos !== end) throw new Error('file out of order'); parts.push(new Blob([d])); end += d.length; };
    return { target: new Mp4Muxer.StreamTarget({ onData, chunked: true, chunkSize }), ready: async () => { }, done: async () => new Blob([head.subarray(0, used), ...parts], { type }), drop: async () => { } };
  }
  // ব্যবহারকারীর বাছা ফাইলে সোজা লেখা; থামালে বা ভুল হলে আগের ফাইল যেমন ছিল তেমনই থাকে
  async function diskSink(handle) {
    const st = await handle.createWritable(); let wait = 0, chain = Promise.resolve(), bad = null;
    const onData = (d, position) => { const data = d.slice(); wait++; chain = chain.then(() => (bad ? 0 : st.write({ type: 'write', position, data }))).catch((e) => { bad = e; }).then(() => { wait--; }); };
    return { target: new Mp4Muxer.StreamTarget({ onData, chunked: true, chunkSize: 4194304 }), ready: async () => { if (wait > 3) await chain; if (bad) throw bad; }, done: async () => { await chain; if (bad) throw bad; await st.close(); return handle.getFile(); }, drop: async () => { await chain; await st.abort().catch(() => { }); } };
  }
  // শব্দ: ছোট ভিডিওতে একবারে, লম্বায় এক মিনিট করে (আগের ১ সেকেন্ড সহ, জোড়া যেন শোনা না যায়)
  function mixer(p, only, from, dur, ev = B3.soundEvents(p, only)) {
    const PART = 60, long = dur > 180, has = ev.length > 0, N = Math.ceil(dur * 48000); let at = -1, buf = null, skip = 0;
    const load = async (i) => { if (i === at) return; const a = long ? i * PART : 0, len = long ? Math.min(PART, dur - a) : dur, pre = long && i ? 1 : 0; buf = null; buf = await B3.renderMix(p, only, len + pre, from + a - pre, ev); skip = pre * 48000; at = i; };
    return { has, N, whole: () => B3.renderMix(p, only, dur, from, ev), read: async (s, n) => { const i = long ? Math.floor(s / 48000 / PART) : 0, k = long ? s - i * PART * 48000 : s; await load(i); n = Math.min(n, long ? PART * 48000 - k : n, N - s); const d = new Float32Array(n * 2); for (let c = 0; c < 2; c++) d.set(buf.getChannelData(c).subarray(skip + k, skip + k + n), n * c); return { d, n }; } };
  }
  // ফ্রেম আঁকার আলাদা ক্যানভাস, এডিটরের প্রিভিউ যেন নষ্ট না হয়
  function painter(p, w, h) {
    const eng = new B3.Engine(document.createElement('canvas')); eng.size(w, h, 1);
    const out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d', { alpha: false }); let last = -1;
    return { out, paint(i, t) { const d = p.scenes[i]; if (last !== i) { eng.sync(d); last = i; } const st = eng.draw(d, t); x.filter = B3.filterCSS(d); x.drawImage(eng.r.domElement, 0, 0); x.filter = 'none'; B3.drawOverlay(x, w, h, p, i, t, eng.cam, st); }, free() { eng.clear(); eng.r.dispose(); eng.r.forceContextLoss(); } };
  }
  B3.painter = painter;
  B3.snapshot = async (p, i, t, w, h, type = 'image/png') => { await B3.loadAllMedia(p); const P = painter(p, w, h); P.paint(i, t); await new Promise((r) => setTimeout(r, 350)); P.paint(i, t); const b = await new Promise((r) => P.out.toBlob(r, type, 0.92)); P.free(); return b; };

  // অন্য ট্যাবে গেলেও যেন না থামে: setTimeout সেখানে ধীর, MessageChannel নয়
  const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  const drain = (e, most) => new Promise((ok) => { if (e.encodeQueueSize <= most || e.state !== 'configured') return ok(); const t = setInterval(() => go(), 200), go = () => { if (e.encodeQueueSize > most && e.state === 'configured') return; clearInterval(t); e.removeEventListener('dequeue', go); ok(); }; e.addEventListener('dequeue', go); });
  const close = (e) => { try { if (e && e.state !== 'closed') e.close(); } catch (_) { } };
  const encodeSound = async (ae, M, st, till) => { const Q = 4800; while (st.i < M.N && st.i < till) { const { d, n } = await M.read(st.i, Q), a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(st.i / 48000 * 1e6), data: d }); ae.encode(a); a.close(); st.i += n; if (ae.encodeQueueSize > 40) await drain(ae, 20); } };

  // WebM গাঁথা (webm.js): ফাইলের শুরুর অংশ হাতে থাকে, শেষে সূচিসহ ঠিক করে বসে
  async function webmSink(handle) {
    const st = handle && await handle.createWritable(), parts = []; let hold = [], n = 0, chain = Promise.resolve(), bad = null, wait = 0;
    return { write: (d, pos) => { if (st) { wait++; chain = chain.then(() => (bad ? 0 : st.write({ type: 'write', position: pos, data: d }))).catch((e) => { bad = e; }).then(() => { wait--; }); return; } if (pos === 0) { parts[0] = d; return; } hold.push(d); n += d.length; if (n > 4194304) { parts.push(new Blob(hold)); hold = []; n = 0; } }, ready: async () => { if (wait > 3) await chain; if (bad) throw bad; }, done: async () => { if (!st) return new Blob([...parts, ...hold], { type: 'video/webm' }); await chain; if (bad) throw bad; await st.close(); return handle.getFile(); }, drop: async () => { if (st) { await chain; await st.abort().catch(() => { }); } } };
  }
  const WEBM = [['vp09.00.40.08', 'V_VP9'], ['vp09.00.51.08', 'V_VP9'], ['vp8', 'V_VP8']];
  async function webmCodecs(w, h, fps, bitrate) { const out = []; if (!window.VideoEncoder || !B3.WebM) return out; for (const [codec, mux] of WEBM) { const c = { codec, width: w, height: h, bitrate, framerate: fps }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) out.push({ c, mux, webm: true }); } catch (_) { } } return out; }

  // source: কার্টুন ছাড়া অন্য কিছু থেকে ভিডিও (real/play.js এর R.source): { out, dur, events, load(), paint(t), realtime(), free() }
  // from, to: কোন সেকেন্ড থেকে কোন সেকেন্ড; format: mp4 | webm; handle: showSaveFilePicker এর ফাইল
  B3.exportVideo = async ({ project, w, h, fps, only = -1, quality = 1, from = 0, to = Infinity, format = 'mp4', handle = null, source = null, onProgress = () => { }, signal }) => {
    const p = source ? null : B3.clone(project), all = source ? source.dur : only < 0 ? B3.totalDur(p) : p.scenes[only].dur; from = B3.clamp(from, 0, Math.max(0, all - 0.1)); const dur = Math.max(0.1, Math.min(all, to) - from), N = Math.max(1, Math.round(dur * fps));
    const at = (T) => (source ? [from + T] : only < 0 ? B3.locate(p, from + T) : [only, from + T]), bitrate = bitsOf(w, h, fps, quality), stop = () => { if (signal && signal.aborted) throw new DOMException('cancelled', 'AbortError'); }, note = (e, stage) => { if (e && !e.stage) try { e.stage = stage; } catch (_) { } return e; };
    onProgress(0, 'audio'); await (source ? source.load() : B3.loadAllMedia(p)); const M = source ? mixer(null, -1, from, dur, source.events) : mixer(p, only, from, dur); if (M.has) await M.read(0, 480).catch((e) => { throw note(e, 'audio'); }); stop();
    const V = format !== 'webm' ? await videoCodecs(w, h, fps, bitrate) : source ? await webmCodecs(w, h, fps, bitrate) : [], P = source || painter(p, w, h), tried = [];
    try {
      await P.paint(...at(0)); await new Promise((r) => setTimeout(r, 200)); // প্রথম ফ্রেমের শেডার তৈরি হওয়ার সময়
      if (!V.length && source) source.realtime(); if (!V.length) return await recordRealtime(P, M.has ? await M.whole() : null, dur, fps, bitrate, at, onProgress, signal, format === 'webm', handle);
      const A = M.has && await pickAudio(format === 'webm' ? 'opus' : undefined); if (M.has && !A) console.warn('no audio encoder in this browser');
      for (const v of V) {
        const nA = A ? Math.ceil(M.N / 960) + 100 : 0, sink = v.webm ? await webmSink(handle) : handle ? await diskSink(handle) : fileSink(N + nA); let ve = null, ae = null, err = null, ok = false;
        try {
          const W = v.webm && B3.WebM({ w, h, fps, codec: v.mux, audio: !!A, dur, write: sink.write }), mux = W ? { addVideoChunk: W.video, addAudioChunk: W.sound, finalize: W.end } : new Mp4Muxer.Muxer({ target: sink.target, fastStart: { expectedVideoChunks: N, ...(A ? { expectedAudioChunks: nA } : {}) }, video: { codec: v.mux, width: w, height: h, frameRate: fps }, ...(A ? { audio: { codec: A.mux, sampleRate: 48000, numberOfChannels: 2 } } : {}) });
          ve = new VideoEncoder({ output: (c, m) => { try { mux.addVideoChunk(c, m); } catch (e) { err ||= note(e, 'file'); } }, error: (e) => { err ||= note(e, 'encode'); } }); ve.configure(v.c);
          const snd = { i: 0 }; if (A) { ae = new AudioEncoder({ output: (c, m) => { try { mux.addAudioChunk(c, m); } catch (e) { err ||= note(e, 'file'); } }, error: (e) => { err ||= note(e, 'sound'); } }); ae.configure(A.c); } // শব্দ ছবির পাশাপাশি বসে, তাই লম্বা ভিডিও ফোনেও আটকায় না
          let seen = performance.now(); for (let f = 0; f < N; f++) {
            stop(); if (err) throw err; await P.paint(...at(f / fps)); const fr = new VideoFrame(P.out, { timestamp: Math.round(f * 1e6 / fps), duration: Math.round(1e6 / fps) }); try { ve.encode(fr, { keyFrame: f % (fps * 2) === 0 }); } finally { fr.close(); } if (A) await encodeSound(ae, M, snd, f / fps * 48000);
            if (ve.encodeQueueSize > 6) await drain(ve, 4); await sink.ready(); const now = performance.now(); if (f % 3 === 0 || now - seen > 40) { onProgress(f / N * 0.96, 'video', { frame: f, frames: N }); await breathe(); seen = performance.now(); }
          }
          await ve.flush(); if (err) throw err; if (A) { onProgress(0.97, 'audio'); await encodeSound(ae, M, snd, Infinity); await ae.flush(); if (err) throw err; }
          onProgress(0.99, 'file'); mux.finalize(); const blob = await sink.done(); ok = true; onProgress(1, 'done'); return { blob, ext: v.webm ? 'webm' : 'mp4', codec: v.c.codec, audio: A ? A.mux : M.has ? 'missing' : 'none', disk: !!handle, tried };
        } catch (e0) { const e = err || e0; stop(); tried.push(v.c.codec + ' ' + v.c.hardwareAcceleration + ': ' + (e.message || e)); e.tried = tried; if (!['encode', undefined].includes(e.stage) || v === V[V.length - 1]) throw e; console.warn('next codec', tried); } finally { close(ve); close(ae); if (!ok) await sink.drop(); }
      }
    } finally { P.free(); }
  };
  // শুধু শব্দ: WAV (সব ব্রাউজারে) বা M4A
  B3.exportAudio = async ({ project, only = -1, from = 0, to = Infinity, format = 'wav', onProgress = () => { }, signal }) => {
    const p = B3.clone(project), all = only < 0 ? B3.totalDur(p) : p.scenes[only].dur; from = B3.clamp(from, 0, Math.max(0, all - 0.1)); const dur = Math.max(0.1, Math.min(all, to) - from), M = mixer(p, only, from, dur), stop = () => { if (signal && signal.aborted) throw new DOMException('cancelled', 'AbortError'); }; if (!M.has) throw Object.assign(new Error('no sound'), { kind: 'silent' }); onProgress(0, 'audio');
    if (format === 'm4a') {
      const A = await pickAudio('aac'); if (!A) throw new Error('unsupported'); const nA = Math.ceil(M.N / 960) + 100, sink = fileSink(nA, 'audio/mp4'), mux = new Mp4Muxer.Muxer({ target: sink.target, fastStart: { expectedAudioChunks: nA }, audio: { codec: 'aac', sampleRate: 48000, numberOfChannels: 2 } }); let err = null; const ae = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: (e) => { err = e; } });
      try { ae.configure(A.c); const st = { i: 0 }; for (let s = 0; s < M.N; s += 48000) { stop(); if (err) throw err; await encodeSound(ae, M, st, s + 48000); onProgress(s / M.N, 'audio'); await breathe(); } await ae.flush(); if (err) throw err; mux.finalize(); onProgress(1, 'done'); return { blob: await sink.done(), ext: 'm4a', codec: 'mp4a.40.2', audio: 'aac' }; } finally { close(ae); }
    }
    const parts = [], H = new DataView(new ArrayBuffer(44)), str = (o, s) => [...s].forEach((c, i) => H.setUint8(o + i, c.charCodeAt(0))), size = M.N * 4; str(0, 'RIFF'); H.setUint32(4, 36 + size, true); str(8, 'WAVEfmt '); H.setUint32(16, 16, true); H.setUint16(20, 1, true); H.setUint16(22, 2, true); H.setUint32(24, 48000, true); H.setUint32(28, 192000, true); H.setUint16(32, 4, true); H.setUint16(34, 16, true); str(36, 'data'); H.setUint32(40, size, true); parts.push(H.buffer);
    for (let s = 0; s < M.N;) { stop(); const { d, n } = await M.read(s, 480000), o = new Int16Array(n * 2); for (let i = 0; i < n; i++) { o[i * 2] = Math.round(B3.clamp(d[i], -1, 1) * 32767); o[i * 2 + 1] = Math.round(B3.clamp(d[n + i], -1, 1) * 32767); } parts.push(new Blob([o])); s += n; onProgress(s / M.N, 'audio'); await breathe(); }
    onProgress(1, 'done'); return { blob: new Blob(parts, { type: 'audio/wav' }), ext: 'wav', codec: 'pcm', audio: 'pcm' };
  };
  async function recordRealtime(P, mix, dur, fps, bitrate, at, onProgress, signal, webm, handle) {
    if (!window.MediaRecorder || !P.out.captureStream) throw new Error('unsupported');
    const st = P.out.captureStream(fps), ac = B3.actx(); await ac.resume(); let src;
    if (mix) { const d = ac.createMediaStreamDestination(); src = ac.createBufferSource(); src.buffer = mix; src.connect(d); d.stream.getAudioTracks().forEach((t) => st.addTrack(t)); }
    const mime = recMime(webm), rec = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: bitrate }), parts = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data); const fin = new Promise((r) => (rec.onstop = r)); rec.start(500); if (src) src.start(); const t0 = performance.now();
    await new Promise((ok, no) => { const f = () => { const T = (performance.now() - t0) / 1000; if (signal && signal.aborted) { rec.stop(); if (src) src.stop(); return no(new DOMException('cancelled', 'AbortError')); } if (T >= dur) return ok(); P.paint(...at(T)); onProgress(T / dur, 'record'); requestAnimationFrame(f); }; f(); });
    rec.stop(); await fin; st.getTracks().forEach((t) => t.stop()); const mp4 = mime.includes('mp4'); let blob = new Blob(parts, { type: mp4 ? 'video/mp4' : 'video/webm' }); if (handle) { const o = await handle.createWritable(); await o.write(blob); await o.close(); blob = await handle.getFile(); } return { blob, ext: mp4 ? 'mp4' : 'webm', codec: mime, audio: mix ? 'recorded' : 'none', disk: !!handle, tried: [] };
  }

  /* ---------- আগে যা বানানো হয়েছে: শুধু তথ্য, ভিডিও নিজে নয় ---------- */
  B3.exportLog = async () => { try { const L = await B3.store.get('exports'); return Array.isArray(L) ? L : []; } catch (_) { return []; } };
  B3.exportLogAdd = async (x) => { try { await B3.store.set('exports', [x, ...await B3.exportLog()].slice(0, 30)); } catch (e) { console.warn(e); } };
  // ভুল হলে সাহায্যকারীকে দেওয়ার মতো বিবরণ: যন্ত্র, মাপ, কোথায় আটকাল। প্রজেক্টের লেখা, নাম বা key থাকে না
  B3.exportReport = (e, o) => ['Bangla 3D Studio export report', 'time: ' + new Date().toISOString(), 'browser: ' + navigator.userAgent, `cores: ${navigator.hardwareConcurrency || '?'}, memory: ${navigator.deviceMemory || '?'} GB, max texture: ${texSize()}`, `webcodecs: ${!!window.VideoEncoder}, recorder: ${!!window.MediaRecorder}, isolated: ${!!window.crossOriginIsolated}`, `asked: ${o.format} ${o.w}x${o.h} ${o.fps}fps quality ${o.quality} seconds ${Math.round(o.dur * 10) / 10}${o.handle ? ' to disk' : ''}`, 'stage: ' + (e.stage || '?'), 'error: ' + (e.name || '') + ' ' + (e.message || e), ...(e.tried || []).map((x) => 'tried: ' + x)].join('\n');
  B3.download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
})(window.B3);
