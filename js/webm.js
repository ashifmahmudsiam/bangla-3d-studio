/* webm.js: WebM ফাইল গাঁথা (VP8/VP9/AV1 ছবি + Opus শব্দ), বাইরের কোনো লাইব্রেরি ছাড়া।
   B3.WebM({ w, h, fps, codec: 'V_VP9', audio, dur, write(data, position) }) -> { video(chunk, meta), sound(chunk, meta), end() }
   প্রতিটা key frame এ নতুন cluster; শেষে সূচি (Cues) বসে, তাই ভিডিও টেনে আগে-পরে নেওয়া যায় */
(function (B3) {
  'use strict';
  const te = new TextEncoder(), join = (L) => { const o = new Uint8Array(L.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of L) { o.set(x, i); i += x.length; } return o; };
  const idb = (id) => { const b = []; for (let n = id; n > 0; n = Math.floor(n / 256)) b.unshift(n % 256); return b; }, size = (n) => { const b = new Uint8Array(8); for (let i = 7; i > 0; i--) { b[i] = n % 256; n = Math.floor(n / 256); } b[0] = 1; return b; };
  const el = (id, ...kids) => { const d = join(kids); return join([Uint8Array.from(idb(id)), size(d.length), d]); };
  const uint = (id, n, len) => { const b = []; do { b.unshift(n % 256); n = Math.floor(n / 256); } while (n > 0 || b.length < (len || 1)); return el(id, Uint8Array.from(b)); }, str = (id, s) => el(id, te.encode(s)), flt = (id, v) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, v); return el(id, new Uint8Array(d.buffer)); };
  const bytes = (c) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); return b; };
  B3.WebM = ({ w, h, fps, codec, audio, dur, write }) => {
    const V = [], A = [], cues = []; let pos = 0, open = false, desc = null, segAt = 0, last = 0; const put = (d) => { write(d, pos); pos += d.length; };
    const head = (cue, total) => { // মাপ সবসময় সমান থাকে, তাই শেষে একই জায়গায় আবার লেখা যায়
      const seek = el(0x114D9B74, el(0x4DBB, el(0x53AB, Uint8Array.from(idb(0x1C53BB6B))), uint(0x53AC, cue, 8))), info = el(0x1549A966, uint(0x2AD7B1, 1000000), str(0x4D80, 'Bangla 3D Studio'), str(0x5741, 'Bangla 3D Studio'), flt(0x4489, Math.max(last, dur) * 1000)), tv = el(0xAE, uint(0xD7, 1), uint(0x73C5, 1), uint(0x83, 1), uint(0x9C, 0), str(0x86, codec), uint(0x23E383, Math.round(1e9 / fps)), el(0xE0, uint(0xB0, w), uint(0xBA, h)));
      const ta = audio ? [el(0xAE, uint(0xD7, 2), uint(0x73C5, 2), uint(0x83, 2), str(0x86, 'A_OPUS'), el(0x63A2, desc), uint(0x56AA, Math.round((desc[10] | desc[11] << 8) / 48000 * 1e9)), uint(0x56BB, 80000000), el(0xE1, flt(0xB5, 48000), uint(0x9F, 2)))] : [];
      return [join([el(0x1A45DFA3, uint(0x4286, 1), uint(0x42F7, 1), uint(0x42F2, 4), uint(0x42F3, 8), str(0x4282, 'webm'), uint(0x4287, 4), uint(0x4285, 2)), Uint8Array.from(idb(0x18538067)), size(total)]), join([seek, info, el(0x1654AE6B, tv, ...ta)])];
    };
    const start = () => { if (open || (audio && !desc)) return open; const [a, b] = head(0, 0); segAt = a.length; put(join([a, b])); open = true; return true; };
    // till = পরের key frame এর সময় (µs); তার আগের সব এক cluster এ
    const cluster = (till) => { const L = []; while (V.length && V[0].t < till) L.push(V.shift()); while (A.length && A[0].t < till) L.push(A.shift()); if (!L.length) return; L.sort((a, b) => a.t - b.t || a.k - b.k); const t0 = Math.round(L[0].t / 1000); if (L.some((x) => x.k === 1 && x.key)) cues.push([t0, pos - segAt]); put(el(0x1F43B675, uint(0xE7, t0), ...L.map((x) => { const r = Math.round(x.t / 1000) - t0; return el(0xA3, Uint8Array.from([0x80 | x.k, (r >> 8) & 255, r & 255, x.key ? 0x80 : 0]), x.d); }))); };
    const flow = () => { if (!start()) return; for (;;) { const k = V.findIndex((x, i) => i > 0 && x.key); if (k < 0) return; const t = V[k].t; if (audio && !(A.length && A[A.length - 1].t >= t)) return; cluster(t); } };
    return {
      video: (c) => { V.push({ k: 1, t: c.timestamp, key: c.type === 'key', d: bytes(c) }); last = Math.max(last, (c.timestamp + (c.duration || 0)) / 1e6); flow(); },
      sound: (c, m) => { if (!desc) { const d = m && m.decoderConfig && m.decoderConfig.description; desc = d ? new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)) : Uint8Array.from([...te.encode('OpusHead'), 1, 2, 0x38, 1, 0x80, 0xBB, 0, 0, 0, 0, 0]); } A.push({ k: 2, t: Math.max(0, c.timestamp), key: true, d: bytes(c) }); flow(); },
      end: () => { if (audio && !desc) audio = false; start(); while (V.length || A.length) { const k = V.findIndex((x, i) => i > 0 && x.key); cluster(k < 0 ? Infinity : V[k].t); } const at = pos - segAt; put(el(0x1C53BB6B, ...cues.map(([t, p]) => el(0xBB, uint(0xB3, t), el(0xB7, uint(0xF7, 1), uint(0xF1, p)))))); const total = pos - segAt, [a, b] = head(at, total); write(join([a, b]), 0); }
    };
  };
})(window.B3);
