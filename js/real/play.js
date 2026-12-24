/* real/play.js: ছবি আর ভিডিওর ফ্রেম জোগাড়, প্রিভিউ চালানো, আর ফাইল বানানোর উৎস।
   ভিডিওর শব্দ <video> থেকে নয়, Web Audio থেকে বাজে (B3.schedule), তাই প্রিভিউ আর ফাইলের শব্দ এক।
   ফাইল বানানোর সময় প্রতিটা ফ্রেমের জন্য ভিডিওকে ঠিক সেই মুহূর্তে নেওয়া হয়; ধীর, কিন্তু ফ্রেম বাদ পড়ে না */
(function (B3) {
  'use strict';
  const R = B3.real, D = R.draw, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const once = (el, ok, ms) => new Promise((res, no) => { const t = setTimeout(() => { off(); no(new Error('timeout')); }, ms), off = () => { clearTimeout(t); el.removeEventListener(ok, a); el.removeEventListener('error', b); }, a = () => { off(); res(); }, b = () => { off(); no(new Error('media ' + ((el.error || {}).code || ''))); }; el.addEventListener(ok, a); el.addEventListener('error', b); });

  /* ---------- ফাইল চেনা ---------- */
  // কত সেকেন্ড, কত বড়। browser খুলতে না পারলে ভুল জানায়
  R.probe = async (blob) => {
    if (/^image\//.test(blob.type)) { const b = await createImageBitmap(blob), o = { w: b.width, h: b.height, len: 0 }; b.close(); return o; } const v = document.createElement(/^audio\//.test(blob.type) ? 'audio' : 'video'), url = URL.createObjectURL(blob); v.preload = 'metadata'; v.muted = true;
    try { v.src = url; await once(v, 'loadedmetadata', 15000); if (v.duration === Infinity) { const o = once(v, 'durationchange', 15000); v.currentTime = 1e7; await o.catch(() => { }); } // MediaRecorder এর WebM এ দৈর্ঘ্য লেখা থাকে না
      return { len: Number.isFinite(v.duration) ? v.duration : 0, w: v.videoWidth || 0, h: v.videoHeight || 0 }; } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
  };
  R.measure = async (p) => { for (const c of new Set([...p.tl.clips.filter((c) => c.kind === 'video' || c.kind === 'audio').map((c) => c.src), ...p.scenes.map((s) => s.media), p.voice.src])) { const a = c && !R.lens.has(c) && B3.asset(c); if (a && a.kind !== 'rimage') try { const r = await R.probe(a.blob); if (r.len) R.lens.set(c, r.len); } catch (e) { console.warn('cannot read', a.name, e); } } };
  const EXT = { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mkv: 'video/x-matroska', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp' };
  // ফাইল নেওয়া: { asset, len, w, h }। খুলতে না পারলে জমা হয় না
  R.take = async (file, name = file.name || 'file') => {
    const type = R.safeType(file.type) || EXT[(name.split('.').pop() || '').toLowerCase()] || ''; if (!type) throw R.oops('type'); const kind = type.startsWith('image/') ? 'rimage' : type.startsWith('audio/') ? 'raudio' : 'rvideo', blob = file.type === type ? file : new Blob([file], { type }); let r; try { r = await R.probe(blob); } catch (_) { throw R.oops('codec'); }
    if (kind === 'rvideo' && !r.w && r.len) { const b = new Blob([file], { type: type.replace('video/', 'audio/') }); const a = await keep(b, name, 'raudio'); R.lens.set(a.id, r.len); return { asset: a, ...r }; } if (kind === 'rvideo' && !r.w) throw R.oops('codec');
    const a = await keep(blob, name, kind); if (r.len) R.lens.set(a.id, r.len); return { asset: a, ...r };
  };
  // জায়গা না থাকলে জানায়, চুপচাপ হারায় না
  const keep = async (blob, name, kind) => { const id = R.uid(); try { await B3.putAsset({ id, name: String(name).slice(0, 200), kind, blob }); } catch (e) { throw Object.assign(R.oops('space'), { cause: e }); } await B3.loadAssets(); return B3.asset(id); }; R.keepFile = keep;

  /* ---------- ফ্রেমের ভান্ডার ---------- */
  R.Media = class {
    // side = ছবির সবচেয়ে বড় দিক (প্রিভিউতে ছোট, মেমোরি বাঁচে)
    constructor(side = 4096) { this.side = side; this.im = new Map(); this.v = new Map(); }
    async image(id) {
      let m = this.im.get(id); if (m) { this.im.delete(id); this.im.set(id, m); return m.p || m; } const a = B3.asset(id); if (!a) return null; const box = {}; this.im.set(id, box);
      box.p = (async () => { let b = await createImageBitmap(a.blob).catch(async () => { const i = new Image(); i.src = a.url; await i.decode(); return createImageBitmap(i); }); const k = this.side / Math.max(b.width, b.height); if (k < 1) { const s = await createImageBitmap(b, { resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }); b.close(); b = s; } return { el: b, w: b.width, h: b.height }; })().catch((e) => { console.warn('image', a.name, e); return null; });
      const r = await box.p; box.r = r; box.p = null; Object.assign(box, r || { bad: true }); while (this.im.size > 14) { const [k, o] = this.im.entries().next().value; if (o === box || o.p) break; this.im.delete(k); if (o.el) o.el.close(); } return r;
    }
    video(c) { let q = this.v.get(c.id); const a = B3.asset(c.src); if (q && q.src !== c.src) { this.drop(c.id); q = null; } if (q || !a) return q || null; const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = a.url; q = { el, src: c.src, ready: once(el, 'loadeddata', 20000).then(() => { q.ok = true; q.w = el.videoWidth; q.h = el.videoHeight; }, (e) => { q.bad = true; console.warn('video', a.name, e.message); }) }; this.v.set(c.id, q); return q; }
    drop(id) { const q = this.v.get(id); if (!q) return; this.v.delete(id); q.el.pause(); q.el.removeAttribute('src'); q.el.load(); }
    // এই মুহূর্তের সব ছবি তৈরি করা; ঠিক ওই সময়ের ফ্রেম
    async seek(need) { const keepIds = new Set(need.map(([c]) => c.id)); if (this.v.size > 5) for (const id of [...this.v.keys()]) if (!keepIds.has(id)) this.drop(id); await Promise.all(need.map(([c, s]) => (c.kind === 'image' ? this.image(c.src) : this.to(c, s)))); }
    async to(c, s) { const q = this.video(c); if (!q) return; await q.ready; if (q.bad) return; const v = q.el; if (!v.paused) v.pause(); s = Math.min(s, Math.max(0, (v.duration || Infinity) - 0.04)); if (Math.abs(v.currentTime - s) < 0.002 && q.at !== undefined) return; for (let i = 0; i < 2; i++) try { const e = once(v, 'seeked', 8000); v.currentTime = s + 0.0005; await e; q.at = s; return; } catch (e) { if (i) { console.warn('seek', e.message); q.slow = true; } } }
    // চলতি প্রিভিউ: ভিডিও নিজে চলে, বেশি সরে গেলে তবেই ঠিক করা হয়
    live(need, soon) { const on = new Set(); for (const [c, s] of need) if (c.kind === 'image') this.image(c.src); else { on.add(c.id); const q = this.video(c); if (!q || !q.ok) continue; const v = q.el, end = s >= (v.duration || Infinity) - 0.05; if (v.playbackRate !== (c.speed || 1)) v.playbackRate = c.speed || 1; if (end) { v.pause(); continue; } if (Math.abs(v.currentTime - s) > (v.paused ? 0.05 : 0.22)) v.currentTime = s; if (v.paused) v.play().catch(() => { }); q.at = undefined; } for (const [id, q] of this.v) if (!on.has(id) && !q.el.paused) q.el.pause(); for (const c of soon || []) if (c.kind === 'image') this.image(c.src); else if (this.v.size < 5) this.video(c); }
    get = (c) => { if (c.kind === 'image') { const m = this.im.get(c.src); return m && m.el ? m : null; } const q = this.v.get(c.id); return q && q.ok && q.el.readyState >= 2 ? q : null; };
    stop() { for (const q of this.v.values()) q.el.pause(); }
    free() { for (const id of [...this.v.keys()]) this.drop(id); for (const m of this.im.values()) if (m.el) m.el.close(); this.im.clear(); }
  };

  /* ---------- প্রিভিউ ---------- */
  R.Player = class {
    constructor(canvas, get, on) { this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.p = get; this.on = on; this.t = 0; this.m = new R.Media(1600); this.n = 0; }
    size(px = 960) { const [a, b] = R.ASPECTS[this.p().aspect], k = Math.min(1, px / Math.max(a, b)), w = Math.round(a * k / 2) * 2, h = Math.round(b * k / 2) * 2; if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } }
    paint() { D.frame(this.x, this.c.width, this.c.height, this.p(), this.t, this.m.get); }
    // থেমে থাকা অবস্থায় ঠিক এই মুহূর্ত দেখানো; পরপর ডাকলে শেষেরটাই থাকে
    async show(t = this.t) { this.t = Math.max(0, t); this.on(this.t); if (this.playing) return; const n = ++this.n; if (this.busy) return; this.busy = true; try { let k; do { k = this.n; await this.m.seek(D.need(this.p(), this.t)); } while (k !== this.n); if (!this.playing) this.paint(); } finally { this.busy = false; } }
    async play() {
      const p = this.p(), end = R.dur(p); if (this.playing || !end) return; if (this.t >= end - 0.05) this.t = 0; this.playing = true; this.on(this.t); const ac = B3.actx(), me = this.run = {}; await ac.resume(); await D.fonts(p); await this.m.seek(D.need(p, this.t)); const from = this.t, ev = R.events(p); const s = await B3.schedule(ac, ac.destination, ev, from); if (this.run !== me) { s.stop(); return; } this.snd = s;
      const tick = () => { if (this.run !== me) return; const t = from + ac.currentTime - s.t0; if (t >= end) { this.pause(); this.t = end; this.on(end); return; } this.t = Math.max(from, t); const q = this.p(); this.m.live(D.need(q, this.t), q.tl.clips.filter((c) => ['image', 'video'].includes(c.kind) && c.start > this.t && c.start < this.t + 3)); this.paint(); this.on(this.t); requestAnimationFrame(tick); }; tick();
    }
    pause() { if (!this.playing) return; this.playing = false; this.run = null; if (this.snd) this.snd.stop(); this.snd = null; this.m.stop(); this.on(this.t); }
    toggle() { return this.playing ? this.pause() : this.play(); }
    free() { this.pause(); this.m.free(); }
  };

  /* ---------- ফাইল বানানোর উৎস (B3.exportVideo র source) ---------- */
  R.source = (p, w, h) => {
    const out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d', { alpha: false }), m = new R.Media(Math.max(w, h) * 1.6); let live = false;
    return { out, dur: R.dur(p), events: R.events(p), load: () => D.fonts(p), realtime: () => { live = true; }, paint: async (t) => { const need = D.need(p, t); if (live) m.live(need, p.tl.clips.filter((c) => c.kind === 'image' && c.start > t && c.start < t + 3)); else await m.seek(need); D.frame(x, w, h, p, t, m.get); }, slow: () => [...m.v.values()].some((q) => q.slow || q.bad), free: () => m.free() };
  };
  R.thumb = async (p, t = 0, w = 320) => { const [a, b] = R.ASPECTS[p.aspect], s = R.source(p, w, Math.round(w * b / a)); try { await s.load(); await s.paint(t); return s.out.toDataURL('image/jpeg', 0.7); } finally { s.free(); } };
  // ক্লিপের ছোট ছবি (timeline আর তালিকায়)
  const tiny = new Map(); R.tiny = (id, at = 0) => { const k = id + '@' + Math.round(at); if (!tiny.has(k)) tiny.set(k, (async () => { const a = B3.asset(id); if (!a || a.kind === 'raudio') return ''; const M = new R.Media(320), c = { id: 'x', src: id, kind: a.kind === 'rvideo' ? 'video' : 'image' }; try { await M.seek([[c, at]]); const m = M.get(c); if (!m) return ''; const q = document.createElement('canvas'), z = 200 / Math.max(m.w, m.h); q.width = Math.round(m.w * z); q.height = Math.round(m.h * z); q.getContext('2d').drawImage(m.el, 0, 0, q.width, q.height); return q.toDataURL('image/jpeg', 0.7); } catch (_) { return ''; } finally { M.free(); } })()); return tiny.get(k); };
  // শব্দের ঢেউ: সেকেন্ডে ২০টা মান
  const waves = new Map(); R.wave = (src) => { if (!waves.has(src)) waves.set(src, (async () => { const b = await B3.loadSound(/^[msa]:/.test(src) ? src : 'f:' + src); if (!b) return null; const c = b.getChannelData(0), n = Math.round(b.sampleRate / 20), o = new Float32Array(Math.ceil(c.length / n)); let mx = 0.02; for (let i = 0; i < o.length; i++) { let v = 0; for (let j = i * n; j < Math.min(c.length, (i + 1) * n); j += 4) v = Math.max(v, Math.abs(c[j])); o[i] = v; mx = Math.max(mx, v); } for (let i = 0; i < o.length; i++) o[i] /= mx; return { v: o, len: b.duration }; })()); return waves.get(src); };
  R.wait = wait;
})(window.B3);
