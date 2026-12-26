/* engine.js: দৃশ্যকে 3D তে সাজানো, যেকোনো সময়ের ফ্রেম আঁকা আর তার উপর লেখা/সাবটাইটেল বসানো */
(function (B3) {
  'use strict';
  const T3 = THREE, K = B3.K, PI = Math.PI;
  B3.ASPECTS = { '16:9': [16, 9, ['ইউটিউব / ফেসবুক (চওড়া)', 'YouTube / Facebook (wide)']], '9:16': [9, 16, ['রিলস / শর্টস (লম্বা)', 'Reels / Shorts (tall)']], '1:1': [1, 1, ['ফেসবুক পোস্ট (বর্গ)', 'Facebook post (square)']], '4:5': [4, 5, ['ফেসবুক ফিড (৪:৫)', 'Facebook feed (4:5)']] };
  B3.FILTERS = { none: [['স্বাভাবিক', 'None'], 'none'], warm: [['উষ্ণ', 'Warm'], 'sepia(.22) saturate(1.25)'], vivid: [['উজ্জ্বল', 'Vivid'], 'saturate(1.45) contrast(1.06)'], old: [['পুরোনো ছবি', 'Old film'], 'sepia(.75) contrast(.95) brightness(.98)'], bw: [['সাদাকালো', 'Black and white'], 'grayscale(1) contrast(1.12)'], cool: [['শীতল', 'Cool'], 'hue-rotate(12deg) saturate(.85) brightness(.97)'], dream: [['স্বপ্ন', 'Dream'], 'brightness(1.1) saturate(1.2) contrast(.9)'] };
  B3.TRANS = { none: ['সরাসরি', 'Cut'], fade: ['কালো হয়ে', 'Fade black'], white: ['সাদা হয়ে', 'Fade white'], circle: ['গোল', 'Circle'], slide: ['পর্দা সরা', 'Slide'], blinds: ['ডোরা', 'Blinds'] };

  B3.CAM_LOW = 0.18; // এর নিচে নামলে ক্যামেরার সামনের কিনারা মাটি কেটে ফেলে
  const skyCache = new Map();
  function sky(time) {
    if (!skyCache.has(time)) {
      const d = B3.TIMES[time], t = K.canvas(2048, 1024, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h * 0.53); g.addColorStop(0, d.top); g.addColorStop(1, d.bot); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = d.fog; x.fillRect(0, h * 0.53, w, h);
        const r = B3.rng(17);
        if (d.stars) { for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.75})`; x.beginPath(); x.arc(r() * w, r() * h * 0.48, 0.5 + r() * 1.3, 0, 7); x.fill(); } x.fillStyle = '#fff6d8'; x.shadowColor = '#fff6d8'; x.shadowBlur = 40; x.beginPath(); x.arc(w * 0.68, h * 0.36, 20, 0, 7); x.fill(); x.shadowBlur = 0; }
        else for (let i = 0; i < 30; i++) { const cx = r() * w, cy = h * (0.2 + r() * 0.24), s = 22 + r() * 42; for (let k = 0; k < 7; k++) { const a = cx + (k - 3) * s * 0.62, b = cy + (r() - 0.5) * s * 0.35, q = s * (0.45 + r() * 0.5) * (1 - Math.abs(k - 3) * 0.13), gg = x.createRadialGradient(a, b, 0, a, b, q); gg.addColorStop(0, time === 'evening' ? 'rgba(255,214,190,.5)' : 'rgba(255,255,255,.62)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.fillRect(a - q, b - q, q * 2, q * 2); } }
        if (time === 'evening' || time === 'morning') { const a = w * 0.77, b = h * 0.465, gg = x.createRadialGradient(a, b, 8, a, b, 190); gg.addColorStop(0, '#fff3c8'); gg.addColorStop(0.13, time === 'evening' ? '#ff7a3a' : '#ffe0a0'); gg.addColorStop(0.16, 'rgba(255,190,120,.5)'); gg.addColorStop(1, 'rgba(255,190,120,0)'); x.fillStyle = gg; x.fillRect(a - 190, b - 190, 380, 250); }
      });
      t.mapping = T3.EquirectangularReflectionMapping; skyCache.set(time, t);
    }
    return skyCache.get(time);
  }

  // ধাতু ও গয়নায় চারপাশের ঝিলিক
  const studioSky = () => K.geo('roomsky', () => { const t = K.canvas(512, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#fff1d8'); g.addColorStop(0.45, '#c9a880'); g.addColorStop(1, '#4a3428'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fffdf4'; for (const a of [60, 200, 330, 460]) x.fillRect(a, 50, 34, 60); }); t.mapping = T3.EquirectangularReflectionMapping; return t; });

  B3.studioSky = studioSky;
  /* একটা দৃশ্যের 3D রূপ */
  class Stage {
    constructor() { this.scene = new T3.Scene(); this.items = new Map(); this.env = null; this.envKey = ''; this.wKey = ''; this.hemi = new T3.HemisphereLight(); const s = this.sun = new T3.DirectionalLight(); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 }); s.shadow.normalBias = 0.035; s.shadow.bias = -0.0004; s.shadow.radius = 4; this.rim = new T3.DirectionalLight(); this.scene.add(this.hemi, s, s.target, this.rim, this.rim.target); }
    sync(d) {
      const E = B3.envDef(d.env), ek = d.env + d.envColor;
      if (ek !== this.envKey) { if (this.env) { this.scene.remove(this.env); K.dispose(this.env); } this.env = B3.buildEnv(d.env, { color: d.envColor }); this.flags = []; this.env.traverse((o) => { if (o.userData.flag) this.flags.push(o); }); this.scene.add(this.env); this.envKey = ek; }
      const L = B3.TIMES[d.time] || B3.TIMES.noon, inside = E.inside, mul = d.light ?? 1;
      this.scene.background = E.studio ? new T3.Color(d.envColor || E.ground) : inside ? new T3.Color(E.bg || '#c9b48c') : sky(d.time);
      this.scene.backgroundIntensity = E.studio || inside ? 1 : Math.min(1.2, 0.6 + 0.4 * mul);
      const fog = d.weather === 'fog'; this.scene.fog = E.studio && !fog ? null : inside ? null : new T3.Fog(L.fog, fog ? 4 : 28, fog ? 34 : 95); if (fog) this.scene.background = new T3.Color(L.fog);
      this.hemi.color.set(L.hs); this.hemi.groundColor.set(L.hg); this.hemi.intensity = L.hi * mul * (inside ? 1.45 : 1); this.sun.color.set(L.sun); this.sun.intensity = L.si * mul * (d.weather === 'rain' ? 0.45 : inside ? 0.75 : 1);
      const sp = inside ? [3, 9, 8] : L.pos; const u = new T3.Vector3(...sp).normalize().multiplyScalar(26); this.sun.target.position.set(0, 0, -2); this.sun.position.copy(u).add(this.sun.target.position);
      this.scene.environment = inside || E.studio ? studioSky() : sky(d.time); this.scene.environmentIntensity = 0.42 * mul; this.hemi.intensity *= 0.82; // পিছন থেকে কিনারার আলো
      this.rim.color.set(L.stars ? '#8fb0ff' : d.time === 'evening' ? '#ffb27a' : '#fff0d0'); this.rim.intensity = (inside ? 0 : 0.7) * mul; this.rim.position.set(-u.x * 0.8 - 4, 7, -14); this.rim.target.position.set(0, 1, 0);
      const wk = d.weather + d.wAmt; if (wk !== this.wKey) { if (this.w) { this.scene.remove(this.w); K.dispose(this.w); } this.w = B3.buildWeather(d.weather, d.wAmt); if (this.w) this.scene.add(this.w); this.wKey = wk; }
      const seen = new Set();
      for (const o of d.objs) {
        seen.add(o.id); const key = o.kind + o.type + JSON.stringify(o.p) + (o.p.src ? !!B3.media(o.p.src) : o.p.look === 'real' && B3.Human ? B3.Human.ready({ ...B3.CHAR_DEF, ...o.p }) : ''); let it = this.items.get(o.id);
        if (!it || it.key !== key) { const root = new T3.Group(); root.userData.id = o.id; const body = o.kind === 'char' ? B3.buildCharacter(o.p) : B3.buildProp(o.type, o.p); const wrap = new T3.Group(); wrap.add(body); root.add(wrap); if (it) { [...it.wrap.children].filter((c) => c.userData.id).forEach((c) => wrap.add(c)); it.root.removeFromParent(); K.dispose(it.body); } it = { root, wrap, body, key }; this.items.set(o.id, it); }
        const par = o.att && this.items.get(o.att) && d.objs.some((x) => x.id === o.att && !x.att) ? this.items.get(o.att).wrap : this.scene; it.want = o.att; if (it.root.parent !== par) par.add(it.root);
      }
      for (const o of d.objs) if (o.att) { const a = this.items.get(o.att), b = this.items.get(o.id); if (a && a !== b && b.root.parent !== a.wrap && d.objs.some((x) => x.id === o.att && !x.att)) a.wrap.add(b.root); }
      for (const [id, it] of this.items) if (!seen.has(id)) { it.root.removeFromParent(); K.dispose(it.body); this.items.delete(id); }
      for (const o of d.objs) if (o.kind === 'prop') B3.showDriver(o, d, this.items.get(o.id).body);
      if (B3.VEH) { B3.VEH.hook(); B3.VEH.sync(this, d); B3.VEH.trek(this, d); }
      if (B3.solvePaths) B3.solvePaths(this, d);
    }
    crowded(id) { const a = this.items.get(id).root.position; for (const [k, i] of this.items) if (k !== id && i.root.visible && i.body.userData.headY && Math.hypot(i.root.position.x - a.x, i.root.position.z - a.z) < 1.2) return true; return false; } // থেমে থাকা এডিটরে পাশে লোক থাকলে হাত ছড়ানো স্বভাব নয়
    apply(d, t, skip, live, paused) {
      K.windU.uT.value = t; K.windU.uW.value = B3.envDef(d.env).inside ? 0.25 : { rain: 1.9, storm: 2.4 }[d.weather] || 1; // ঝড়-বৃষ্টিতে জোরে দোলে
      for (const o of d.objs) {
        const it = this.items.get(o.id); if (!it) continue;
        const q = o.id === skip || !B3.placeAt ? { ...B3.trs(o, t), sp: B3.speedAt(o, t) } : B3.placeAt(this, o, t); if (o.id !== skip) { it.root.position.set(...q.p); it.root.rotation.set(...q.r); it.root.scale.set(...q.s.map((v) => Math.abs(v) < 0.001 ? 0.001 : v)); }
        it.root.visible = !o.hide && t >= (o.on || 0) - 1e-6 && (!o.off || t < o.off);
        const sp = q.sp, mv = B3.clamp(sp / 0.45, 0, 1);
        if (o.kind === 'char') {
          const U = it.body.userData, unit = Math.max(0.05, (o.p.height || 1) * (U.size || B3.ageShape(o.p)[0]) * (U.leg || 1) * Math.abs(q.s[1])); let walk = q.walk || B3.gaitAt(o, t, unit, U.stride), go = o.noWalk || o.att ? 0 : B3.clamp(sp / unit / 0.32, 0, 1);
          if (go < 0.3 && !o.noWalk && !o.att && o.keys.length > 1) { const w = Math.abs(B3.trs(o, t + 0.05).r[1] - B3.trs(o, t - 0.05).r[1]) / 0.1, k = B3.clamp((w - 0.35) / 0.8, 0, 1); if (k > go) { go = k; walk = { ph: q.r[1] / 1.1, L: 0.04, v: 0.3 }; } } // এক জায়গায় ঘুরলে ছোট ছোট পা ফেলে
          const pose = B3.poseAt(B3.ownActs(o, go).concat((paused && this.crowded(o.id) ? [] : B3.habitClips(o, d, t, live || 0, paused)), B3.talkClips(o, t)), t, go, sp / unit, walk), f = B3.bumpAt(this, o, t, q, pose, B3.faceAt(B3.ownFaces(o), t, U.seed)); pose.ph = walk ? walk.ph : 0; pose.fast = walk && walk.run; if (q.ride || q.step) B3.VEH.pose(pose, q, t, B3.charSeed(o.id), o.acts.some((c) => t > c.start && t < c.start + c.dur)); U.apply(pose, f, B3.lipsAt(o.says, t), t, (it.ph ??= B3.charSeed(o.id)), live);
        }
        else { it.body.userData.dist = B3.distAt(o, t); if (B3.VEH) B3.VEH.apply(this, d, o, it, t); it.body.userData.play = B3.clipAt ? B3.clipAt(o, t) : null; it.body.userData.apply(t, mv); B3.applyMove(it, B3.moveAt(o.moves, t)); }
      }
      if (B3.contact) B3.contact(this, d, t);
      if (this.trek) B3.VEH.trekAt(this, d, t);
      if (this.w) this.w.userData.apply(t); (this.flags || []).forEach((f) => B3.waveFlag(f, t));
    }
    camera(cam, d, t, aspect) {
      const c = B3.CAM.at(this, d, t), sh = ((d.cam.shake || 0) + c.sh) * 0.06; // camera.js
      cam.position.set(c.p[0] + Math.sin(t * 23) * sh, Math.max(B3.CAM_LOW, c.p[1] + Math.sin(t * 31 + 1) * sh), c.p[2]); cam.lookAt(c.q[0] + Math.sin(t * 19) * sh, c.q[1] + Math.sin(t * 27) * sh, c.q[2]); if (c.roll) cam.rotateZ(-c.roll * PI / 180);
      if (c.hide) B3.VEH.hide(this, c.hide, c.p);
      cam.userData.q = c.q; cam.userData.dof = c.dof; cam.userData.focus = Math.hypot(...c.q.map((v, i) => v - c.p[i]));
      cam.fov = B3.fovFor(c.fov, aspect); cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    dispose() { if (this.trek) this.trek.dispose(); if (this.env) K.dispose(this.env); if (this.w) K.dispose(this.w); for (const it of this.items.values()) K.dispose(it.body); this.items.clear(); this.sun.shadow.map && this.sun.shadow.map.dispose(); }
  }
  // লম্বা ভিডিওতে যেন চরিত্র কেটে না যায়
  B3.fovFor = (fov, a) => { const m = a >= 1.6 ? 1 : B3.lerp(1.5, 1, B3.clamp((a - 0.5625) / (1.6 - 0.5625), 0, 1)); return 2 * Math.atan(Math.tan(fov * PI / 360) * m) * 180 / PI; };

  B3.Engine = class {
    // q = এডিটরের মান (perf.js); ভিডিও বানানোর সময় দেওয়া হয় না, তাই সেখানে পুরো মান
    constructor(canvas, q) {
      this.q = q || null;
      this.r = new T3.WebGLRenderer({ canvas, antialias: !q || q.aa, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      this.r.shadowMap.enabled = true; this.r.shadowMap.type = T3.PCFShadowMap; this.r.toneMapping = T3.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05;
      this.maxTex = this.r.capabilities.maxTextureSize; if (q) this.r.capabilities.maxTextureSize = Math.min(this.maxTex, q.tex); this.cam = new T3.PerspectiveCamera(38, 16 / 9, 0.1, 260); this.stages = new Map();
      this.r.debug.checkShaderErrors = false; // প্রতিটা shader এর ভুল খোঁজা মানে ছবির কার্ডের জন্য থেমে থাকা
    }
    // একবার তৈরি shader রেখে দেওয়া: নইলে দৃশ্য বা ছোট ছবি মুছলেই ফেলে দেয়, পরেরটায় আবার বানায় (দুর্বল যন্ত্রে সবচেয়ে বড় ঝাঁকি এটাই)
    pin() { const L = this.r.info.programs; if (!L || (L === this.pl && L.length === this.pn)) return; for (const p of L) if (!p.b3 && L.length < 160) { p.b3 = true; p.usedTimes++; } this.pl = L; this.pn = L.length; }
    // পরের দৃশ্য আগেভাগে, টুকরো টুকরো করে: আগে জায়গা, তারপর এক এক করে চরিত্র, শেষে সব। ok() false হলে থামে; আধা তৈরি থাকলেও ক্ষতি নেই, sync বাকিটা করে
    async ahead(d, ok = () => true) {
      if (this.stages.has(d.id)) return false; const rest = () => new Promise((r) => setTimeout(r, 60)), C = d.objs.filter((o) => o.kind === 'char' && !o.att), s = this.stage(d);
      for (let i = 0; i <= C.length + 1; i++) { if (!ok() || this.stages.get(d.id) !== s || this.active === s) return false; s.sync(i > C.length ? d : { ...d, objs: C.slice(0, i) }); await rest(); }
      if (!ok() || this.stages.get(d.id) !== s || this.active === s) return false; if (this.q) B3.PERF.tune(s, this.q); await this.r.compileAsync(s.scene, this.cam); this.pin(); const T = new Set(); s.scene.traverse((m) => { for (const x of [m.material].flat()) for (const k in x || {}) if (x[k] && x[k].isTexture && x[k].image) T.add(x[k]); });
      for (const x of T) { if (!ok() || this.stages.get(d.id) !== s) return false; this.r.initTexture(x); await new Promise((r) => setTimeout(r, 12)); } return true;
    }
    stage(d) { let s = this.stages.get(d.id); if (!s) { s = new Stage(); if (this.stages.size > 3) { const [k, o] = this.stages.entries().next().value; if (o !== this.active) { o.dispose(); this.stages.delete(k); } } } else this.stages.delete(d.id); this.stages.set(d.id, s); return s; }
    size(w, h, pr = 1) { this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.w = w; this.h = h; }
    setQuality(q) { this.stages.forEach((s) => s.scene.traverse((m) => { for (const x of [m.material].flat()) for (const k in x || {}) if (x[k] && x[k].isTexture) x[k].dispose(); })); this.clear(); this.q = q; this.r.capabilities.maxTextureSize = Math.min(this.maxTex, q.tex); }
    sync(d) { const s = this.stage(d); s.sync(d); if (this.q) B3.PERF.tune(s, this.q); this.active = s; return s; }
    draw(d, t, { free, skip, extra, live = 0, paused } = {}) { const s = this.stage(d), sm = this.r.shadowMap; if (this.q && this.q.half) { sm.autoUpdate = false; sm.needsUpdate = paused || this.last !== s || (this.odd = !this.odd); } else sm.autoUpdate = true; this.last = s; this.active = s; s.apply(d, t, skip, live, paused); if (!free) s.camera(this.cam, d, t, this.w / this.h); const c = free || this.cam, dof = c.userData.dof || 0; if (dof > 0.01) (this.blur ||= new B3.CAM.Blur(this.r)).draw(s.scene, c, c.userData.focus, dof); else this.r.render(s.scene, c); this.pin(); if (extra) extra(s); return s; }
    clear() { if (this.blur) this.blur.free(); this.stages.forEach((s) => s.dispose()); this.stages.clear(); }
  };

  /* ---------- পর্দার লেখা, সাবটাইটেল, সংলাপের বেলুন, দৃশ্য বদল ---------- */
  B3.TEXT_STYLES = { title: ['বড় শিরোনাম', 'Big title'], art: ['শৈল্পিক', 'Artistic'], lower: ['নাম-পরিচয় পট্টি', 'Lower third'], box: ['রঙিন বাক্স', 'Colour box'], outline: ['মোটা বর্ডার', 'Bold outline'], plain: ['সাধারণ', 'Plain'] };
  B3.TEXT_ANIMS = { fade: ['ধীরে আসা', 'Fade'], up: ['নিচ থেকে', 'Rise'], pop: ['লাফিয়ে', 'Pop'], type: ['টাইপ হওয়া', 'Typewriter'], slide: ['পাশ থেকে', 'Slide in'], none: ['সরাসরি', 'None'] };
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('bn', { granularity: 'grapheme' }) : null; // যুক্তাক্ষর না ভেঙে ভাগ
  const graphemes = (s) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]);
  const wrap = (x, text, max) => { const out = []; for (const para of String(text).split('\n')) { let l = ''; for (const w of para.split(' ')) { const n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > max) { out.push(l); l = w; } else l = n; } out.push(l); } return out; };
  B3.graphemes = graphemes; B3.wrapText = wrap; // সাবটাইটেল subs.js এ
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, Math.min(r, h / 2, w / 2)); };

  function drawText(x, c, t, w, h) {
    const k = t - c.start + (c.off || 0), len = (c.off || 0) + c.dur + (c.tail || 0); if (t < c.start || t >= c.start + c.dur) return; const m = Math.min(w, h), size = m * 0.09 * (c.size || 1), font = c.style === 'art' ? 'Galada, "Hind Siliguri"' : K.FONT;
    const a = B3.smooth(k / 0.45), z = B3.smooth((len - k) / 0.35); let al = Math.min(a, z), dx = 0, dy = 0, sc = 1, text = String(c.text || '');
    if (c.anim === 'none') al = 1; else if (c.anim === 'up') dy = (1 - a) * size; else if (c.anim === 'slide') dx = (1 - a) * -w * 0.25; else if (c.anim === 'pop') { const q = Math.min(1, k / 0.5); sc = q < 1 ? 1 + Math.pow(2, -9 * q) * Math.sin((q * 9 - 0.75) * 2.1) * -1 : 1; sc = Math.max(0.01, k < 0.02 ? 0.01 : sc); al = z; } else if (c.anim === 'type') { const g = graphemes(text), n = Math.ceil(Math.min(1, k / Math.min(len * 0.6, g.length * 0.07 + 0.1)) * g.length); text = g.slice(0, n).join(''); al = z; }
    x.save(); x.globalAlpha = al; x.translate(w * (c.x ?? 0.5) + dx, h * (c.y ?? 0.2) + dy); x.scale(sc, sc); x.font = `${c.style === 'art' ? 400 : 700} ${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (B3.isRTL(text)) { x.direction = 'rtl'; x.font = `600 ${size}px "Noto Naskh Arabic", ${font}`; }
    const L = wrap(x, text, w * 0.88), lh = size * 1.35, W = Math.max(...L.map((l) => x.measureText(l).width)), H = L.length * lh, col = c.color || '#ffffff', bg = c.bg || '#c4162f';
    if (c.style === 'box') { x.fillStyle = bg; rr(x, -W / 2 - size * 0.5, -H / 2 - size * 0.14, W + size, H + size * 0.28, size * 0.3); x.fill(); }
    if (c.style === 'lower') { x.fillStyle = 'rgba(12,24,20,.82)'; x.fillRect(-W / 2 - size * 0.6, -H / 2 - size * 0.1, W + size * 1.2, H + size * 0.2); x.fillStyle = bg; x.fillRect(-W / 2 - size * 0.78, -H / 2 - size * 0.1, size * 0.18, H + size * 0.2); }
    L.forEach((l, i) => { const y = (i - (L.length - 1) / 2) * lh + size * 0.06; if (['title', 'art', 'outline'].includes(c.style)) { x.lineJoin = 'round'; x.strokeStyle = c.style === 'outline' ? bg : 'rgba(10,20,16,.6)'; x.lineWidth = size * (c.style === 'outline' ? 0.24 : 0.12); x.strokeText(l, 0, y); } else if (c.style === 'plain') { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = size * 0.14; } x.fillStyle = col; x.fillText(l, 0, y); });
    x.restore();
  }
  function drawBubbles(x, d, t, w, h, cam, stage, mode) {
    for (const o of d.objs) for (const c of o.says || []) {
      if (!c.bubble || t < c.start || t >= c.start + c.dur) continue; const text = (mode === 'en' && c.en) || (mode === 'ar' && c.ar) || c.text; if (!text) continue; const it = stage.items.get(o.id); if (!it || !it.root.visible) continue;
      const v = new T3.Vector3(0, (it.body.userData.headY || 1.7) + 0.08, 0).applyMatrix4(it.root.matrixWorld).project(cam); if (v.z > 1) continue;
      const px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h, f = Math.min(w, h * 1.2) * 0.042, k = B3.smooth((t - c.start) / 0.2) * B3.smooth((c.start + c.dur - t) / 0.15);
      x.save(); x.font = `600 ${f}px ${K.FONT}`; const L = wrap(x, text, Math.min(w * 0.42, f * 14)), W = Math.max(...L.map((l) => x.measureText(l).width)) + f * 1.5, H = L.length * f * 1.35 + f * 0.8, bx = B3.clamp(px, W / 2 + 8, w - W / 2 - 8), by = B3.clamp(py - f * 0.9, H + 8, h - 8); x.translate(bx, by); x.scale(k, k);
      x.fillStyle = '#fffdf6'; x.strokeStyle = '#1c2a24'; x.lineWidth = f * 0.1; const tx = B3.clamp(px - bx, -W / 2 + f, W / 2 - f), r = Math.min(f * 0.8, H / 2), X = -W / 2, Y = -H; x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, 0, r); x.arcTo(X + W, 0, X, 0, r); x.lineTo(tx + f * 0.4, 0); x.lineTo(tx + (px - bx - tx) * 0.5, f * 0.75); x.lineTo(tx - f * 0.4, 0); x.arcTo(X, 0, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#17231d'; if (B3.isRTL(text)) x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((l, i) => x.fillText(l, 0, -H + f * 0.4 + (i + 0.5) * f * 1.35 + f * 0.05)); x.restore();
    }
  }
  function drawTrans(x, kind, k, w, h) { // k: 0 = ঢাকা, 1 = খোলা
    if (kind === 'none' || k >= 1) return; x.save(); const e = B3.smooth(k);
    if (kind === 'fade' || kind === 'white') { x.globalAlpha = 1 - e; x.fillStyle = kind === 'fade' ? '#000' : '#fff'; x.fillRect(0, 0, w, h); }
    else if (kind === 'circle') { x.fillStyle = '#0c1713'; x.beginPath(); x.rect(0, 0, w, h); x.arc(w / 2, h / 2, Math.hypot(w, h) / 2 * e, 0, 7, true); x.fill('evenodd'); }
    else if (kind === 'slide') { x.fillStyle = '#c4162f'; x.fillRect(w * e, 0, w, h); x.fillStyle = '#0a6a4a'; x.fillRect(w * Math.min(1, e * 1.25) , 0, w, h); }
    else if (kind === 'blinds') { x.fillStyle = '#0c1713'; for (let i = 0; i < 10; i++) x.fillRect(i * w / 10 + w / 10 * e, 0, w / 10 * (1 - e) + 1, h); }
    x.restore();
  }
  const TR = 0.45;
  B3.drawOverlay = (x, w, h, p, i, t, cam, stage) => {
    const d = p.scenes[i]; if (cam && stage) drawBubbles(x, d, t, w, h, cam, stage, p.sub.mode);
    d.texts.forEach((c) => drawText(x, c, t, w, h)); B3.drawSubs(x, d, t, w, h, p.sub);
    if (d.cine) { const b = h * 0.085; x.fillStyle = '#000'; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); }
    if (t < TR) drawTrans(x, d.trans, t / TR, w, h); const n = p.scenes[i + 1]; if (t > d.dur - TR) drawTrans(x, n ? n.trans : d.trans === 'none' ? 'none' : 'fade', (d.dur - t) / TR, w, h);
  };
  B3.filterCSS = (d) => (B3.FILTERS[d.filter] || B3.FILTERS.none)[1];
})(window.B3);
