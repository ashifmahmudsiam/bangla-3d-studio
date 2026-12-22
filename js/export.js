/* export.js: ভিডিও ফাইল বানানো।
   ১) WebCodecs থাকলে প্রতিটা ফ্রেম আলাদা এঁকে MP4: PC ধীর হলেও ভিডিও আটকায় না।
   ২) না থাকলে (পুরোনো ব্রাউজার) MediaRecorder দিয়ে WebM, চলতে চলতে রেকর্ড। */
(function (B3) {
  'use strict';
  B3.EXPORTS = [
    { id: 'yt', a: '16:9', n: ['ইউটিউব / ফেসবুক ভিডিও', 'YouTube / Facebook video'], s: [[1920, 1080, 'Full HD 1080p'], [1280, 720, 'HD 720p'], [2560, 1440, '2K 1440p'], [3840, 2160, '4K 2160p']] },
    { id: 'reel', a: '9:16', n: ['ফেসবুক রিলস / ইউটিউব শর্টস / টিকটক', 'Reels / Shorts / TikTok'], s: [[1080, 1920, '1080 × 1920'], [720, 1280, '720 × 1280']] },
    { id: 'post', a: '1:1', n: ['ফেসবুক পোস্ট (বর্গ)', 'Facebook post (square)'], s: [[1080, 1080, '1080 × 1080'], [720, 720, '720 × 720']] },
    { id: 'feed', a: '4:5', n: ['ফেসবুক ফিড (৪:৫)', 'Facebook feed (4:5)'], s: [[1080, 1350, '1080 × 1350'], [720, 900, '720 × 900']] }
  ];
  async function pickVideo(w, h, fps, bitrate) {
    if (!window.VideoEncoder) return null;
    for (const [codec, mux] of [['avc1.640033', 'avc'], ['avc1.640028', 'avc'], ['avc1.4d0028', 'avc'], ['avc1.42001f', 'avc'], ['vp09.00.40.08', 'vp9'], ['vp09.00.51.08', 'vp9'], ['av01.0.09M.08', 'av1']])
      for (const hardwareAcceleration of ['no-preference', 'prefer-software']) {
        const c = { codec, width: w, height: h, bitrate, framerate: fps, hardwareAcceleration, ...(mux === 'avc' ? { avc: { format: 'avc' } } : {}) };
        try { if ((await VideoEncoder.isConfigSupported(c)).supported) return { c, mux }; } catch (_) { }
      }
    return null;
  }
  async function pickAudio() {
    if (!window.AudioEncoder) return null;
    for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) return { c, mux }; } catch (_) { } }
    return null;
  }
  // লম্বা ভিডিও (১০ মিনিটে প্রায় ১ GB) যেন মেমোরি না ভরে: শুরুর অংশ (যেখানে শেষে সূচি বসে) হাতে থাকে, বাকিটা টুকরো টুকরো Blob, ব্রাউজার তা ডিস্কে রাখতে পারে
  function fileSink(samples) {
    const chunkSize = 16777216 * Math.ceil((samples + 1) * 64 / 16777216), head = new Uint8Array(chunkSize), parts = []; let end = chunkSize, used = 0;
    const onData = (d, pos) => { if (pos < chunkSize) { head.set(d, pos); used = Math.max(used, pos + d.length); return; } if (pos !== end) throw new Error('file out of order'); parts.push(new Blob([d])); end += d.length; };
    return { target: new Mp4Muxer.StreamTarget({ onData, chunked: true, chunkSize }), blob: () => new Blob([head.subarray(0, used), ...parts], { type: 'video/mp4' }) };
  }
  // ফ্রেম আঁকার আলাদা ক্যানভাস, এডিটরের প্রিভিউ যেন নষ্ট না হয়
  function painter(p, w, h) {
    const eng = new B3.Engine(document.createElement('canvas')); eng.size(w, h, 1);
    const out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d', { alpha: false }); let last = -1;
    return { out, paint(i, t) { const d = p.scenes[i]; if (last !== i) { eng.sync(d); last = i; } const st = eng.draw(d, t); x.filter = B3.filterCSS(d); x.drawImage(eng.r.domElement, 0, 0); x.filter = 'none'; B3.drawOverlay(x, w, h, p, i, t, eng.cam, st); }, free() { eng.clear(); eng.r.dispose(); eng.r.forceContextLoss(); } };
  }
  B3.snapshot = async (p, i, t, w, h) => { await B3.loadAllMedia(p); const P = painter(p, w, h); P.paint(i, t); await new Promise((r) => setTimeout(r, 350)); P.paint(i, t); const b = await new Promise((r) => P.out.toBlob(r, 'image/png')); P.free(); return b; };

  B3.exportVideo = async ({ project, w, h, fps, only = -1, quality = 1, onProgress, signal }) => {
    const p = B3.clone(project), dur = only < 0 ? B3.totalDur(p) : p.scenes[only].dur, N = Math.max(1, Math.round(dur * fps));
    const at = (T) => (only < 0 ? B3.locate(p, T) : [only, T]); const bitrate = Math.round(w * h * fps * 0.19 * quality), stop = () => { if (signal && signal.aborted) throw new DOMException('cancelled', 'AbortError'); };
    onProgress(0, 'audio'); await B3.loadAllMedia(p); const mix = await B3.renderMix(p, only, dur); stop();
    const V = await pickVideo(w, h, fps, bitrate), P = painter(p, w, h);
    try {
      P.paint(...at(0)); await new Promise((r) => setTimeout(r, 200)); // প্রথম ফ্রেমের শেডার তৈরি হওয়ার সময়
      if (!V) return await recordRealtime(P, mix, dur, fps, bitrate, at, onProgress, signal);
      const A = mix && await pickAudio(); if (mix && !A) console.warn('no audio encoder in this browser');
      const nA = A ? Math.ceil(mix.length / 960) + 100 : 0, sink = fileSink(N + nA), mux = new Mp4Muxer.Muxer({ target: sink.target, fastStart: { expectedVideoChunks: N, ...(A ? { expectedAudioChunks: nA } : {}) }, video: { codec: V.mux, width: w, height: h, frameRate: fps }, ...(A ? { audio: { codec: A.mux, sampleRate: 48000, numberOfChannels: 2 } } : {}) });
      let err = null; const ve = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: (e) => { err = e; } }); ve.configure(V.c);
      // শব্দ ছবির পাশাপাশি বসে, তাই লম্বা ভিডিও ফোনেও আটকায় না
      let ae = null, ai = 0; if (A) { ae = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: (e) => { err = e; } }); ae.configure(A.c); }
      const sound = (T) => { const L = mix.getChannelData(0), R = mix.getChannelData(1), S = 4800; for (; ai < L.length && ai < T * 48000; ai += S) { const n = Math.min(S, L.length - ai), d = new Float32Array(n * 2); d.set(L.subarray(ai, ai + n), 0); d.set(R.subarray(ai, ai + n), n); const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(ai / 48000 * 1e6), data: d }); ae.encode(a); a.close(); } };
      for (let f = 0; f < N; f++) {
        stop(); if (err) throw err; P.paint(...at(f / fps)); const fr = new VideoFrame(P.out, { timestamp: Math.round(f * 1e6 / fps), duration: Math.round(1e6 / fps) }); ve.encode(fr, { keyFrame: f % (fps * 2) === 0 }); fr.close(); if (A) sound(f / fps);
        while (ve.encodeQueueSize > 6) { await new Promise((r) => setTimeout(r, 2)); stop(); if (err) throw err; } if (f % 3 === 0) { onProgress(f / N * 0.96, 'video'); await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }
      }
      await ve.flush(); ve.close(); if (err) throw err;
      if (A) { onProgress(0.97, 'audio'); sound(dur + 1); await ae.flush(); ae.close(); if (err) throw err; }
      mux.finalize(); onProgress(1, 'done'); return { blob: sink.blob(), ext: 'mp4', codec: V.c.codec, audio: A ? A.mux : mix ? 'missing' : 'none' };
    } finally { P.free(); }
  };
  async function recordRealtime(P, mix, dur, fps, bitrate, at, onProgress, signal) {
    if (!window.MediaRecorder || !P.out.captureStream) throw new Error('unsupported');
    const st = P.out.captureStream(fps), ac = B3.actx(); await ac.resume(); let src;
    if (mix) { const d = ac.createMediaStreamDestination(); src = ac.createBufferSource(); src.buffer = mix; src.connect(d); d.stream.getAudioTracks().forEach((t) => st.addTrack(t)); }
    const mime = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)), rec = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: bitrate }), parts = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data); const fin = new Promise((r) => (rec.onstop = r)); rec.start(500); if (src) src.start(); const t0 = performance.now();
    await new Promise((ok, no) => { const f = () => { const T = (performance.now() - t0) / 1000; if (signal && signal.aborted) { rec.stop(); return no(new DOMException('cancelled', 'AbortError')); } if (T >= dur) return ok(); P.paint(...at(T)); onProgress(T / dur, 'record'); requestAnimationFrame(f); }; f(); });
    rec.stop(); await fin; const mp4 = mime.includes('mp4'); return { blob: new Blob(parts, { type: mp4 ? 'video/mp4' : 'video/webm' }), ext: mp4 ? 'mp4' : 'webm', codec: mime, audio: mix ? 'recorded' : 'none' };
  }
  B3.download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
})(window.B3);
