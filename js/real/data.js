/* real/data.js: "বাস্তব গল্পের ভিডিও" (real.html) র তথ্য, যাচাই, সেভ আর ফেরানো। কার্টুনের প্রজেক্ট থেকে পুরো আলাদা।
   ভান্ডার (B3.store): 'r:<id>' পুরো প্রজেক্ট (লেখা), 'rm:<id>' পরিচয়, 'rs:<id>:<সময়>' আগের অবস্থা, 'rcurrent' কোনটা খোলা, 'rlib' নিজের চরিত্র ও জায়গা।
   ফাইলের kind আলাদা (rimage, rvideo, raudio), তাই কার্টুনের লাইব্রেরি বা "অব্যবহৃত" তালিকায় মেশে না।
   প্রজেক্ট: { v, name, aspect, kind, story, voice, cast, places, scenes (storyboard), tl: { tracks, clips, marks }, sub, look, music, log } */
(function (B3) {
  'use strict';
  const R = B3.real = {}, S = B3.store, uid = () => 'q' + B3.uid() + B3.uid().slice(0, 3), ID = /^[\w-]{1,60}$/, RESCUE = 'b3_real_rescue', AUTO = 8, HAND = 12, EVERY = 600000;
  const oops = (kind, m) => Object.assign(new Error(m || kind), { kind }); R.oops = oops; R.uid = uid; R.V = 1; R.ASSETS = ['rimage', 'rvideo', 'raudio'];

  /* ---------- তালিকা ---------- */
  R.KINDS = { doc: ['তথ্যচিত্র', 'Documentary'], history: ['ইতিহাস', 'History'], edu: ['শিক্ষামূলক', 'Educational'], inspire: ['অনুপ্রেরণার গল্প', 'Inspirational'], fiction: ['কল্পিত বাস্তবধর্মী গল্প', 'Realistic fiction'], cinema: ['সিনেমার মতো', 'Cinematic'] };
  R.ASPECTS = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350] };
  // en = ছবির AI কে যা বলা হয়
  R.SHOTS = { est: { n: ['জায়গা চেনানো (দূর থেকে)', 'Establishing'], en: 'establishing shot of the whole location, people small in the frame' }, wide: { n: ['ওয়াইড', 'Wide'], en: 'wide shot, full body and surroundings visible' }, med: { n: ['মাঝারি', 'Medium'], en: 'medium shot from the waist up' }, close: { n: ['ক্লোজ-আপ', 'Close-up'], en: 'close-up of the face, shallow depth of field' }, xclose: { n: ['খুব কাছে', 'Extreme close-up'], en: 'extreme close-up of a small detail, macro depth of field' }, over: { n: ['কাঁধের উপর দিয়ে', 'Over the shoulder'], en: 'over-the-shoulder shot' }, top: { n: ['উপর থেকে', 'From above'], en: 'high aerial view looking down' }, low: { n: ['নিচ থেকে', 'Low angle'], en: 'low angle looking up' } };
  R.MOVES = { still: { n: ['স্থির', 'Still'], en: 'static camera' }, in: { n: ['ধীরে কাছে', 'Push in'], en: 'slow push in' }, out: { n: ['ধীরে দূরে', 'Pull out'], en: 'slow pull out' }, panl: { n: ['বাঁয়ে ঘোরা', 'Pan left'], en: 'slow pan to the left' }, panr: { n: ['ডানে ঘোরা', 'Pan right'], en: 'slow pan to the right' }, up: { n: ['উপরে ওঠা', 'Tilt up'], en: 'slow tilt up' }, down: { n: ['নিচে নামা', 'Tilt down'], en: 'slow tilt down' }, track: { n: ['পাশ দিয়ে সাথে চলা', 'Tracking'], en: 'tracking shot following the subject' }, hand: { n: ['হাতে ধরা ক্যামেরা', 'Handheld'], en: 'subtle handheld camera' } };
  R.TRANS = { cut: ['সরাসরি', 'Cut'], cross: ['মিশে যাওয়া', 'Cross fade'], black: ['কালো হয়ে', 'Through black'], white: ['সাদা হয়ে', 'Through white'], wipe: ['মুছে আসা', 'Wipe'], slide: ['পাশ থেকে', 'Slide'], zoom: ['জুম', 'Zoom'], blur: ['ঝাপসা হয়ে', 'Blur'] };
  R.TIMES = { dawn: { n: ['ভোর', 'Dawn'], en: 'early morning, soft dawn light' }, day: { n: ['দিন', 'Day'], en: 'daytime, natural sunlight' }, golden: { n: ['বিকেলের সোনালি আলো', 'Golden hour'], en: 'golden hour, warm low sun' }, dusk: { n: ['সন্ধ্যা', 'Dusk'], en: 'dusk, blue hour' }, night: { n: ['রাত', 'Night'], en: 'night, practical lamps and moonlight' } };
  R.WEATHERS = { clear: { n: ['পরিষ্কার', 'Clear'], en: '' }, rain: { n: ['বৃষ্টি', 'Rain'], en: 'falling rain, wet ground with reflections' }, fog: { n: ['কুয়াশা', 'Fog'], en: 'thick fog' }, storm: { n: ['ঝড়', 'Storm'], en: 'storm clouds and strong wind' } };
  // কথাটা কোথা থেকে এসেছে। 'true' শুধু মানুষ বসাতে পারে, AI কখনো নয়
  R.FACTS = { said: { n: ['আপনার লেখায় আছে', 'From your text'], c: '#7fb2d9' }, recon: { n: ['কল্পিত পুনর্নির্মাণ', 'Reconstruction'], c: '#e7b04b' }, fiction: { n: ['কল্পকাহিনি', 'Fiction'], c: '#b59be0' }, check: { n: ['যাচাই করতে হবে', 'Needs checking'], c: '#ef7d6b' }, true: { n: ['আমি যাচাই করেছি', 'I have verified it'], c: '#63c295' } };
  R.LOOKS = {
    none: { n: ['যেমন আছে', 'As it is'], g: {} }, natural: { n: ['স্বাভাবিক', 'Natural'], g: { con: 1.05, sat: 1.05 } }, warm: { n: ['উষ্ণ', 'Warm'], g: { con: 1.05, sat: 1.1, tint: '#ff9a3c', ta: 0.14 } }, cold: { n: ['শীতল', 'Cool'], g: { con: 1.05, sat: 0.9, tint: '#2f7fd6', ta: 0.16 } },
    film: { n: ['সিনেমা', 'Film'], g: { con: 1.14, sat: 0.92, tint: '#0f6f78', ta: 0.13, vig: 0.45, grain: 0.25 } }, old: { n: ['পুরোনো দিনের', 'Old photo'], g: { con: 0.95, sat: 0.35, sep: 0.55, vig: 0.5, grain: 0.6 } }, bw: { n: ['সাদা-কালো', 'Black and white'], g: { con: 1.15, sat: 0, grain: 0.35, vig: 0.35 } }, moon: { n: ['চাঁদনি রাত', 'Moonlit'], g: { exp: 0.82, con: 1.08, sat: 0.7, tint: '#1b3f8f', ta: 0.28, vig: 0.5 } }, dream: { n: ['স্বপ্ন', 'Dream'], g: { exp: 1.08, con: 0.9, sat: 1.1, tint: '#ffd9ef', ta: 0.18 } }
  };
  R.GRADE = { exp: [0.4, 1.8, 1], con: [0.5, 1.8, 1], sat: [0, 2, 1], sep: [0, 1, 0], hue: [-60, 60, 0], ta: [0, 0.6, 0], vig: [0, 1, 0], grain: [0, 1, 0] };
  // ছবির ধরন; own = নিজের ভাষায় (p.style.own)
  R.STYLES = { photo: { n: ['আসল ছবির মতো', 'Photorealistic'], en: 'photorealistic, natural skin texture, 35mm photography, realistic lighting' }, film: { n: ['সিনেমার ফ্রেম', 'Film still'], en: 'cinematic film still, anamorphic lens, rich natural lighting, realistic' }, docu: { n: ['তথ্যচিত্র', 'Documentary'], en: 'documentary photograph, available light, candid, realistic' }, old: { n: ['পুরোনো দিনের ছবি', 'Archive photo look'], en: 'looks like a faded archive photograph, film grain' }, paint: { n: ['হাতে আঁকা', 'Painted'], en: 'detailed oil painting, realistic proportions' }, water: { n: ['জলরং', 'Watercolour'], en: 'soft watercolour illustration' }, book: { n: ['বইয়ের ছবি', 'Book illustration'], en: 'clean modern book illustration' }, own: { n: ['নিজের মতো লিখব', 'My own words'], en: '' } };
  // তৈরি জায়গা: এক চাপে বসে, পরে বদলানো যায়
  R.ENVS = [['gram', 'গ্রামের উঠান', 'Village yard', 'a rural Bangladeshi village yard, tin-roofed mud houses, banana and coconut trees, earthen ground'], ['dhankhet', 'ধানখেত', 'Rice fields', 'wide green rice paddies of rural Bangladesh with a narrow earthen path, distant tree line'], ['nodi', 'নদীর ঘাট', 'River ghat', 'a river ghat in Bangladesh, wooden country boats, brown river water, far green bank'], ['shohor', 'শহরের রাস্তা', 'City street', 'a busy Dhaka street with rickshaws, buses, hanging electric wires and old apartment buildings'], ['goli', 'পুরান ঢাকার গলি', 'Old Dhaka lane', 'a narrow lane in Old Dhaka, aged brick walls, balconies and small shops'], ['ghor', 'গ্রামের ঘরের ভেতর', 'Village room', 'inside a modest Bangladeshi village home, wooden bed, tin walls, light through a small window'], ['flat', 'শহরের বাসা', 'City flat', 'inside a middle-class Dhaka apartment living room, simple furniture, curtains, ceiling fan'], ['class', 'শ্রেণিকক্ষ', 'Classroom', 'a Bangladeshi school classroom, wooden benches, blackboard, open windows'], ['bazar', 'কাঁচাবাজার', 'Market', 'a Bangladeshi open vegetable market, colourful stalls, crowd, tarpaulin shade'], ['cha', 'চায়ের দোকান', 'Tea stall', 'a small roadside tea stall in Bangladesh, kettle on a stove, wooden bench, glass jars'], ['station', 'রেলস্টেশন', 'Railway station', 'a Bangladeshi railway station platform, waiting passengers, an old train'], ['hospital', 'হাসপাতাল', 'Hospital', 'a Bangladeshi public hospital corridor, benches, tiled walls'], ['office', 'অফিস', 'Office', 'a modest office room in Dhaka, desks, files, computer, ceiling fan'], ['pahar', 'পাহাড় ও বন', 'Hills and forest', 'green hills of the Chittagong Hill Tracts, morning mist, dense forest'], ['shagor', 'সমুদ্রতীর', 'Sea beach', 'the long sandy sea beach of Cox\'s Bazar, waves, wide sky'], ['itihas', 'ঐতিহাসিক গ্রাম-বাংলা', 'Historical Bengal', 'rural Bengal several decades ago, period clothing, thatched houses, bullock carts, no modern objects']];
  R.TITLES = { title: ['বড় শিরোনাম', 'Main title'], lower: ['নাম-পরিচয় পট্টি', 'Lower third'], quote: ['উদ্ধৃতি', 'Quote'], date: ['স্থান ও সময়', 'Place and date'], credit: ['শেষের নামগুলো', 'Credits'] };
  // দৃশ্যের শব্দ: স্টুডিওর তৈরি শব্দ থেকে
  R.sound = (id) => (typeof id === 'string' && ((id[0] === 's' && B3.SFX && B3.SFX[id.slice(2)]) || (id[0] === 'a' && B3.AMB && B3.AMB[id.slice(2)]) || (id[0] === 'm' && B3.MUSIC && B3.MUSIC[id.slice(2)])) ? id : '');

  /* ---------- নতুন ও যাচাই ---------- */
  const arr = (a) => (Array.isArray(a) ? a : []), str = (v, n = 4000) => String(v ?? '').slice(0, n), num = (v, a, b, d) => (Number.isFinite(+v) && v !== null && v !== '' ? B3.clamp(+v, a, b) : d), r3 = (x) => Math.round(x * 1000) / 1000, has = (o, k, d) => (Object.hasOwn(o, k) ? k : d), HEX = /^#[0-9a-f]{6}$/i, ref = (v) => (ID.test(v || '') ? v : ''), idOf = (v) => (ID.test(v || '') ? v : uid());
  R.r3 = r3;
  R.grade = (g) => { const o = {}; g = g || {}; for (const [k, [a, b, d]] of Object.entries(R.GRADE)) { const v = num(g[k], a, b, d); if (v !== d) o[k] = r3(v); } if (HEX.test(g.tint || '')) o.tint = g.tint; return o; };
  R.newCast = (o = {}) => ({ id: idOf(o.id), name: str(o.name, 80), role: str(o.role, 200), age: str(o.age, 40), desc: str(o.desc, 1500), traits: str(o.traits, 600), en: str(o.en, 1500), refs: arr(o.refs).filter((x) => ID.test(x)).slice(0, 8), outfits: arr(o.outfits).filter((x) => x && str(x.n).trim()).slice(0, 12).map((x) => ({ id: idOf(x.id), n: str(x.n, 80), en: str(x.en, 400) })), voice: str(o.voice, 60) });
  R.newPlace = (o = {}) => ({ id: idOf(o.id), name: str(o.name, 80), desc: str(o.desc, 1500), en: str(o.en, 1500), refs: arr(o.refs).filter((x) => ID.test(x)).slice(0, 8) });
  R.newLine = (o = {}) => ({ id: idOf(o.id), who: ref(o.who), text: str(o.text, 1500), en: str(o.en, 1500), src: ref(o.src), dur: num(o.dur, 0, 3600, 0) });
  R.newScene = (o = {}) => ({
    id: idOf(o.id), title: str(o.title, 160), about: str(o.about, 3000), en: str(o.en, 3000), dur: r3(num(o.dur, 0.5, 600, 5)), place: ref(o.place), time: has(R.TIMES, o.time, 'day'), weather: has(R.WEATHERS, o.weather, 'clear'), light: str(o.light, 300), mood: str(o.mood, 300),
    cast: arr(o.cast).filter((x) => x && ID.test(x.id)).slice(0, 8).map((x) => ({ id: x.id, outfit: ref(x.outfit), act: str(x.act, 300), emo: str(x.emo, 200) })), lines: arr(o.lines).filter(Boolean).slice(0, 60).map(R.newLine),
    shot: has(R.SHOTS, o.shot, 'wide'), move: has(R.MOVES, o.move, 'in'), trans: has(R.TRANS, o.trans, 'cross'), sfx: arr(o.sfx).map(R.sound).filter(Boolean).slice(0, 4), music: str(o.music, 200), fact: has(R.FACTS, o.fact, 'said'), note: str(o.note, 1000), media: ref(o.media), tries: arr(o.tries).filter((x) => ID.test(x)).slice(-24), prompt: str(o.prompt, 4000), look: R.grade(o.look),
    ...(o.vo && num(o.vo.b, 0, 1e5, 0) > num(o.vo.a, 0, 1e5, 0) && { vo: { a: r3(+o.vo.a), b: r3(+o.vo.b) } })
  });
  const TYPES = ['video', 'text', 'sub', 'audio'], KIND = { video: ['image', 'video', 'color'], text: ['text'], sub: ['sub'], audio: ['audio'] };
  R.TRACKS = () => [{ id: 'v1', type: 'video', n: ['ভিডিও ১', 'Video 1'] }, { id: 'v2', type: 'video', n: ['ভিডিও ২ (উপরে)', 'Video 2 (on top)'] }, { id: 't1', type: 'text', n: ['লেখা', 'Text'] }, { id: 's1', type: 'sub', n: ['সাবটাইটেল', 'Subtitles'] }, { id: 'a1', type: 'audio', n: ['কণ্ঠ', 'Voice'] }, { id: 'a2', type: 'audio', n: ['গান', 'Music'] }, { id: 'a3', type: 'audio', n: ['শব্দ', 'Sounds'] }].map((t) => ({ ...t, n: B3.T(t.n), off: false, vol: 1 }));
  R.newClip = (o) => {
    const c = { id: idOf(o.id), trk: str(o.trk, 60), kind: o.kind, start: r3(num(o.start, 0, 36000, 0)), dur: r3(num(o.dur, 0.05, 36000, 3)), ...(ref(o.scene) && { scene: o.scene }) };
    if (['image', 'video', 'audio'].includes(c.kind)) { c.src = c.kind === 'audio' && R.sound(o.src) ? o.src : ref(o.src); c.name = str(o.name, 120); }
    if (['video', 'audio'].includes(c.kind)) { c.off = r3(num(o.off, 0, 36000, 0)); c.vol = r3(num(o.vol, 0, 3, 1)); c.fi = r3(num(o.fi, 0, 20, 0)); c.fo = r3(num(o.fo, 0, 20, 0)); if (c.kind === 'audio') { c.loop = !!o.loop; c.duck = !!o.duck; } else c.speed = r3(num(o.speed, 0.25, 4, 1)); }
    if (['image', 'video', 'color'].includes(c.kind)) { c.fit = ['cover', 'contain', 'blur'].includes(o.fit) ? o.fit : 'cover'; c.move = has(R.MOVES, o.move, 'still'); c.amt = r3(num(o.amt, 0, 1, 0.4)); c.z = r3(num(o.z, 0.2, 5, 1)); c.x = r3(num(o.x, -1, 1, 0)); c.y = r3(num(o.y, -1, 1, 0)); c.op = r3(num(o.op, 0, 1, 1)); c.trans = has(R.TRANS, o.trans, 'cut'); c.td = r3(num(o.td, 0.1, 4, 0.7)); c.look = R.grade(o.look); if (c.kind === 'color') c.color = HEX.test(o.color || '') ? o.color : '#101418'; }
    if (c.kind === 'text') { c.text = str(o.text, 2000); c.st = has(R.TITLES, o.st, 'title'); c.size = r3(num(o.size, 0.3, 4, 1)); c.color = HEX.test(o.color || '') ? o.color : '#ffffff'; c.y = o.y === null || o.y === undefined ? null : r3(num(o.y, 0.03, 0.97, 0.5)); c.font = B3.SUB_FONTS && Object.hasOwn(B3.SUB_FONTS, o.font) ? o.font : 'serif'; }
    if (c.kind === 'sub') { c.text = str(o.text, 1500); c.en = str(o.en, 1500); } return c;
  };
  R.newProject = (o = {}) => R.normalize({ v: R.V, name: B3.T(['আমার বাস্তব গল্প', 'My real story']), ...o });
  // শুরুর শিরোনাম আর শেষের নাম: { on, text, st, dur }
  const end = (o, d) => { o = o || {}; return { on: !!o.on, text: str(o.text, 2000), st: has(R.TITLES, o.st, d === 4 ? 'title' : 'credit'), dur: r3(num(o.dur, 1, 60, d)) }; };
  // storyboard এর ছাপ: timeline সাজানোর পরে কিছু বদলেছে কি না বোঝা যায়
  R.print = (p) => { let h = 5381; const s = JSON.stringify([p.scenes.map(({ tries, prompt, note, ...x }) => x), p.intro, p.outro, p.label, p.voice.segs]); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  // বাইরের, পুরোনো বা ভাঙা ফাইল: চেনা ঘর ছাড়া কিছু থাকে না
  R.normalize = (p) => {
    if (!p || typeof p !== 'object') throw oops('bad'); if (p.v > R.V) throw oops('newer'); const st = p.story || {}, vo = p.voice || {}, tl = p.tl || {}, mu = p.music || {};
    const uniq = (L) => { const seen = new Set(); for (const x of L) { if (seen.has(x.id)) x.id = uid(); seen.add(x.id); } return L; };
    const q = {
      v: R.V, type: 'real', name: str(p.name, 120).trim() || B3.T(['আমার বাস্তব গল্প', 'My real story']), aspect: has(R.ASPECTS, p.aspect, '16:9'), kind: has(R.KINDS, p.kind, 'doc'), style: { id: has(R.STYLES, (p.style || {}).id, 'photo'), own: str((p.style || {}).own, 600) },
      story: { text: str(st.text, 200000), sum: str(st.sum, 3000), check: arr(st.check).map((x) => str(x, 400)).filter(Boolean).slice(0, 60), by: str(st.by, 200) },
      voice: { src: ref(vo.src), dur: num(vo.dur, 0, 36000, 0), segs: arr(vo.segs).filter((s) => s && +s.b > +s.a).slice(0, 2000).map((s) => ({ id: idOf(s.id), a: r3(num(s.a, 0, 36000, 0)), b: r3(num(s.b, 0, 36000, 0)), text: str(s.text, 1500) })) },
      cast: uniq(arr(p.cast).filter(Boolean).slice(0, 60).map(R.newCast)), places: uniq(arr(p.places).filter(Boolean).slice(0, 60).map(R.newPlace)), scenes: uniq(arr(p.scenes).filter(Boolean).slice(0, 400).map(R.newScene)),
      sub: B3.subStyle ? { ...B3.subStyle(p.sub || { mode: 'bn' }), tracks: [] } : { mode: 'bn', ...p.sub }, look: { id: has(R.LOOKS, (p.look || {}).id, 'none'), g: R.grade((p.look || {}).g), bars: !!(p.look || {}).bars }, music: { src: R.sound(mu.src) || ref(mu.src), vol: num(mu.vol, 0, 1, 0.3) },
      label: p.label === undefined ? ['doc', 'history'].includes(p.kind || 'doc') : !!p.label, intro: end(p.intro, 4), outro: end(p.outro, 6), laid: str(p.laid, 20),
      log: arr(p.log).filter((x) => x && x.at).slice(-200).map((x) => ({ at: +x.at || 0, task: str(x.task, 30), by: str(x.by, 120), prompt: str(x.prompt, 2000), asset: ref(x.asset), scene: ref(x.scene), err: str(x.err, 300) }))
    };
    let tracks = uniq(arr(tl.tracks).filter((t) => t && TYPES.includes(t.type) && ID.test(t.id)).slice(0, 24).map((t) => ({ id: t.id, type: t.type, n: str(t.n, 60), off: !!t.off, vol: num(t.vol, 0, 2, 1) }))); if (!tracks.length) tracks = R.TRACKS(); const T = new Map(tracks.map((t) => [t.id, t]));
    q.tl = { tracks, clips: uniq(arr(tl.clips).filter((c) => c && T.has(c.trk) && KIND[T.get(c.trk).type].includes(c.kind)).slice(0, 5000).map(R.newClip)).sort((a, b) => a.start - b.start), marks: arr(tl.marks).filter((m) => m && Number.isFinite(+m.t)).slice(0, 300).map((m) => ({ id: idOf(m.id), t: r3(num(m.t, 0, 36000, 0)), n: str(m.n, 80) })).sort((a, b) => a.t - b.t) };
    const ids = new Set(q.cast.map((c) => c.id)), pl = new Set(q.places.map((c) => c.id)); for (const s of q.scenes) { s.cast = s.cast.filter((c) => ids.has(c.id)); if (!pl.has(s.place)) s.place = ''; for (const l of s.lines) if (!ids.has(l.who)) l.who = ''; } return q;
  };
  R.dur = (p) => p.tl.clips.reduce((m, c) => Math.max(m, c.start + c.dur), 0);
  R.used = (p) => { const s = JSON.stringify(p); return R.ASSETS.flatMap((k) => B3.assets(k)).filter((a) => s.includes('"' + a.id + '"')); };
  R.missing = (p) => { const L = new Set(); const see = (id) => { if (id && !/^[msa]:/.test(id) && !B3.asset(id)) L.add(id); }; p.tl.clips.forEach((c) => see(c.src)); p.scenes.forEach((s) => see(s.media)); see(p.voice.src); see(p.music.src); return [...L]; };

  /* ---------- রাখা ও খোলা ---------- */
  const meta = (id, p, json, old = {}) => ({ made: Date.now(), ...old, id, name: p.name, at: Date.now(), dur: R.dur(p), scenes: p.scenes.length, aspect: p.aspect, kind: p.kind, size: json.length });
  R.list = async () => (await S.all('rm:')).map(([, m]) => m).filter((m) => m && ID.test(m.id)).sort((a, b) => b.at - a.at);
  R.info = (id) => S.get('rm:' + id);
  R.read = async (id) => { const j = await S.get('r:' + id); if (!j) throw oops('gone'); return R.normalize(JSON.parse(j)); };
  const prune = async (id) => { const L = (await S.all(`rs:${id}:`)).sort((a, b) => (a[0] < b[0] ? 1 : -1)), n = { auto: 0, hand: 0 }, drop = []; for (const [k, v] of L) { const w = v.why === 'auto' ? 'auto' : 'hand'; if (++n[w] > (w === 'auto' ? AUTO : HAND)) drop.push(k); } if (drop.length) await S.del(drop); };
  R.save = async (id, p, extra = {}) => { const json = JSON.stringify(p), old = await S.get('rm:' + id), prev = old && await S.get('r:' + id), m = { ...meta(id, p, json, old || {}), ...extra }, put = { ['r:' + id]: json, ['rm:' + id]: m, rcurrent: id }; if (prev && prev !== json && Date.now() - (m.snapAt || m.made) > EVERY) { m.snapAt = Date.now(); put[`rs:${id}:${Date.now()}`] = { at: old.at, why: 'auto', json: prev }; } if (prev === json) m.at = old.at; await S.setAll(put); if (m.snapAt !== (old || {}).snapAt) await prune(id); return m; };
  R.mark = async (id, p, why = 'hand') => { await S.set(`rs:${id}:${Date.now()}`, { at: Date.now(), why, json: JSON.stringify(p) }); await prune(id); };
  R.versions = async (id) => (await S.all(`rs:${id}:`)).map(([key, v]) => ({ key, at: v.at, why: v.why })).sort((a, b) => b.at - a.at);
  R.version = async (key) => { const v = await S.get(key); if (!v) throw oops('gone'); return R.normalize(JSON.parse(v.json)); };
  R.copy = async (id, name) => { const m = await R.info(id), p = await R.read(id), n = uid(); p.name = name; const json = JSON.stringify(p); await S.setAll({ ['r:' + n]: json, ['rm:' + n]: { ...meta(n, p, json), thumb: m && m.thumb } }); return n; };
  R.trash = async (id, gone = Date.now()) => { const m = await R.info(id); if (m) { if (gone) m.gone = gone; else delete m.gone; await S.set('rm:' + id, m); } };
  R.purge = async (id) => { const v = await S.all(`rs:${id}:`); await S.del(['r:' + id, 'rm:' + id, ...v.map((x) => x[0])]); };
  // পাতা বন্ধের মুহূর্তে localStorage সাথে সাথে লেখে, IndexedDB শেষ নাও হতে পারে
  R.rescue = (id, p) => { try { localStorage.setItem(RESCUE, JSON.stringify({ id, at: Date.now(), p })); } catch (_) { } };
  R.clearRescue = () => { try { localStorage.removeItem(RESCUE); } catch (_) { } };
  R.boot = async () => {
    let id = await S.get('rcurrent'), p = null, m = null, back = false; if (id) { m = await R.info(id); if (m && !m.gone) try { p = await R.read(id); } catch (e) { console.warn('real project unreadable', e); if (e.kind !== 'gone') await S.set('r-bad:' + Date.now(), await S.get('r:' + id)); } }
    try { const r = JSON.parse(localStorage.getItem(RESCUE)); if (r && ID.test(r.id)) { const q = R.normalize(r.p), w = await R.info(r.id); if (!w || (r.at > w.at && JSON.stringify(q) !== await S.get('r:' + r.id))) { if (w && p && r.id === id) await R.mark(id, p, 'auto'); id = r.id; p = q; back = true; } } } catch (_) { } R.clearRescue(); return p ? { id, p, back } : null;
  };
  // এই ফাইল কোন কোন বাস্তব গল্পে লাগানো
  R.usedIn = async (id) => { const N = new Map((await R.list()).map((m) => [m.id, m.name])); return (await S.all('r:')).filter(([, j]) => String(j).includes('"' + id + '"')).map(([k]) => N.get(k.slice(2)) || '?'); };
  R.unused = async (now) => { const all = [await S.all('r:'), await S.all('rs:')].flat().map(([, v]) => (typeof v === 'string' ? v : (v && v.json) || '')); all.push(JSON.stringify([now, await S.get('rlib')])); return R.ASSETS.flatMap((k) => B3.assets(k)).filter((a) => !all.some((s) => s.includes('"' + a.id + '"'))); };

  /* ---------- নিজের চরিত্র আর জায়গা, সব গল্পে কাজে লাগে ---------- */
  R.lib = async () => { const l = (await S.get('rlib')) || {}; return { cast: arr(l.cast).filter(Boolean).map(R.newCast), places: arr(l.places).filter(Boolean).map(R.newPlace) }; };
  R.keep = async (kind, o) => { const l = await R.lib(), i = l[kind].findIndex((x) => x.id === o.id); if (i < 0) l[kind].unshift(B3.clone(o)); else l[kind][i] = B3.clone(o); await S.set('rlib', l); };
  R.unkeep = async (kind, id) => { const l = await R.lib(); l[kind] = l[kind].filter((x) => x.id !== id); await S.set('rlib', l); };

  /* ---------- এক ফাইলে নেওয়া-আনা (.b3real): 'B3REAL1\n' + তালিকার মাপ + তালিকা + ফাইলগুলো ---------- */
  const MAGIC = 'B3REAL1\n';
  R.pack = (p) => { const files = R.used(p), j = new TextEncoder().encode(JSON.stringify({ project: p, assets: files.map((a) => ({ id: a.id, name: a.name, kind: a.kind, type: a.blob.type, size: a.blob.size })) })), n = new DataView(new ArrayBuffer(4)); n.setUint32(0, j.length, true); return new Blob([MAGIC, n.buffer, j, ...files.map((a) => a.blob)], { type: 'application/octet-stream' }); };
  R.unpack = async (f) => {
    const at = MAGIC.length; if (await f.slice(0, at).text() !== MAGIC || f.size < at + 4) throw oops('notreal'); const n = new DataView(await f.slice(at, at + 4).arrayBuffer()).getUint32(0, true); let j, pos = at + 4 + n; if (pos > f.size) throw oops('cut'); try { j = JSON.parse(await f.slice(at + 4, pos).text()); } catch (_) { throw oops('cut'); }
    const p = R.normalize(j.project), L = []; for (const a of arr(j.assets)) { if (!a || !Number.isInteger(a.size) || a.size < 0 || pos + a.size > f.size) throw oops('cut'); if (ID.test(a.id) && R.ASSETS.includes(a.kind)) L.push({ id: a.id, name: str(a.name, 200), kind: a.kind, blob: f.slice(pos, pos + a.size, R.safeType(a.type)) }); pos += a.size; }
    const put = []; try { for (const a of L) if (!B3.asset(a.id)) { await B3.putAsset({ ...a, blob: new Blob([await a.blob.arrayBuffer()], { type: a.blob.type }) }); put.push(a.id); } } catch (e) { for (const id of put) await B3.dropAsset(id); throw e; } await B3.loadAssets(); return p;
  };
  R.safeType = (t) => (/^(image\/(png|jpeg|webp|gif|avif|bmp)|(audio|video)\/[\w.+-]+(;[\w=. ",-]+)*)$/.test(t || '') ? t : ''); // SVG বা HTML নয়: ওতে script থাকতে পারে
  // "সব নামাও" এ (backup.js): সব বাস্তব গল্প আর লাইব্রেরি
  R.out = async () => { const M = await R.list(), J = new Map(await S.all('r:')); return { projects: M.filter((m) => J.has('r:' + m.id)).map((m) => ({ ...m, json: J.get('r:' + m.id) })), lib: await R.lib() }; };
  // শুধু যোগ করে; একই id তে আলাদা কাজ থাকলে পাশে "(আনা)" নামে বসে
  R.in = async (o) => {
    let n = 0; for (const x of arr(o && o.projects)) { if (!x || !ID.test(x.id) || typeof x.json !== 'string') continue; const p = R.normalize(JSON.parse(x.json)); let json = JSON.stringify(p), id = x.id; const had = await S.get('r:' + id); if (had === json || had === x.json) continue; if (had) { id = uid(); p.name = (p.name + ' (আনা)').slice(0, 120); json = JSON.stringify(p); if ((await S.all('r:')).some(([, j]) => j === json)) continue; } const m = { ...meta(id, p, json), made: +x.made || Date.now(), at: +x.at || Date.now() }; if (x.gone) m.gone = +x.gone; if (/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x.thumb || '')) m.thumb = x.thumb; await S.setAll({ ['r:' + id]: json, ['rm:' + id]: m }); n++; }
    const l = await R.lib(); let more = false; for (const k of ['cast', 'places']) for (const x of arr(o && o.lib && o.lib[k])) if (x && !l[k].some((y) => y.id === x.id)) { l[k].push(k === 'cast' ? R.newCast(x) : R.newPlace(x)); more = true; } if (more) await S.set('rlib', l); return n;
  };

  /* ---------- storyboard -> timeline ---------- */
  const pad = 0.35;
  R.lineDur = (l) => (l.src && l.dur ? l.dur : l.text ? Math.max(1.2, l.text.trim().split(/\s+/).length / 2.3 + 0.4) : 0);
  R.sceneDur = (s) => r3(Math.max(s.dur, s.vo ? s.vo.b - s.vo.a : 0, s.lines.reduce((a, l) => a + (R.lineDur(l) ? R.lineDur(l) + pad : 0), 0)));
  // storyboard থেকে আসা ক্লিপ (scene ঘর আছে) নতুন করে বসে; হাতে যোগ করা ক্লিপ ছোঁয় না
  R.layout = (p) => {
    const trk = (type, i = 0) => { const L = p.tl.tracks.filter((t) => t.type === type); return (L[Math.min(i, L.length - 1)] || {}).id; }, C = p.tl.clips.filter((c) => !c.scene), V = trk('video'), S1 = trk('sub'), A1 = trk('audio'), A3 = trk('audio', 2), add = (o) => { if (o.trk) C.push(R.newClip(o)); }, X = trk('text'), t0 = p.intro.on && p.intro.text.trim() ? p.intro.dur : 0; let T = t0;
    if (t0) { add({ trk: V, kind: 'color', color: '#000000', start: 0, dur: t0, scene: 'intro' }); add({ trk: X, kind: 'text', text: p.intro.text, st: p.intro.st, start: 0.2, dur: t0 - 0.3, scene: 'intro' }); }
    p.scenes.forEach((s, i) => {
      const d = R.sceneDur(s), a = s.media && B3.asset(s.media), kind = a ? (a.kind === 'rvideo' ? 'video' : 'image') : 'color'; add({ trk: V, kind, src: s.media, name: s.title, start: T, dur: d, scene: s.id, move: kind === 'video' ? 'still' : s.move, trans: i || t0 ? s.trans : 'cut', look: s.look, vol: s.vo || s.lines.some((l) => l.src) ? 0.25 : 1 });
      let t = T + (s.lines.length ? 0.2 : 0);
      if (s.vo) { add({ trk: A1, kind: 'audio', src: p.voice.src, name: s.title, off: s.vo.a, start: T, dur: s.vo.b - s.vo.a, scene: s.id }); for (const g of p.voice.segs) if (g.text && g.b > s.vo.a && g.a < s.vo.b) add({ trk: S1, kind: 'sub', text: g.text, en: ((s.lines.find((l) => l.text === g.text)) || {}).en, start: T + Math.max(0, g.a - s.vo.a), dur: Math.min(g.b, s.vo.b) - Math.max(g.a, s.vo.a), scene: s.id }); }
      else for (const l of s.lines) { const n = R.lineDur(l); if (!n) continue; if (l.src) add({ trk: A1, kind: 'audio', src: l.src, name: l.text.slice(0, 40), start: t, dur: n, scene: s.id }); if (l.text) add({ trk: S1, kind: 'sub', text: l.text, en: l.en, start: t, dur: n, scene: s.id }); t += n + pad; }
      if (p.label && s.fact === 'recon') add({ trk: X, kind: 'text', text: B3.T(R.FACTS.recon.n), st: 'date', size: 0.75, start: T + 0.1, dur: Math.min(d - 0.1, 5), scene: s.id });
      for (const x of s.sfx) add({ trk: A3, kind: 'audio', src: x, name: '', start: T, dur: x[0] === 'a' ? d : Math.min(d, 2.5), loop: x[0] === 'a', vol: 0.4, fo: 0.3, fi: 0.1, scene: s.id }); T = r3(T + d);
    });
    if (p.outro.on && p.outro.text.trim()) { add({ trk: V, kind: 'color', color: '#000000', start: T, dur: p.outro.dur, trans: 'cross', scene: 'outro' }); add({ trk: X, kind: 'text', text: p.outro.text, st: p.outro.st, start: T + 0.2, dur: p.outro.dur - 0.3, scene: 'outro' }); }
    p.laid = R.print(p); p.tl.clips = C.filter((c) => !(c.kind === 'audio' && !c.src)).sort((a, b) => a.start - b.start); p.tl.marks = [...p.tl.marks.filter((m) => !m.id.startsWith('sc-')), ...p.scenes.map((s, i) => ({ id: 'sc-' + s.id, t: r3(t0 + p.scenes.slice(0, i).reduce((a, x) => a + R.sceneDur(x), 0)), n: s.title }))].sort((a, b) => a.t - b.t); return p;
  };
  // সব শব্দ একসাথে; B3.schedule (audio.js) এটাই বাজায় আর ফাইলে লেখে
  R.events = (p) => {
    const E = [], on = new Map(p.tl.tracks.map((t) => [t.id, t])), total = R.dur(p); for (const c of p.tl.clips) { const t = on.get(c.trk); if (!t || t.off || !['audio', 'video'].includes(c.kind) || !c.vol || (c.kind === 'video' && c.speed !== 1)) continue; const a = !/^[msa]:/.test(c.src) && B3.asset(c.src); if (/^[msa]:/.test(c.src) || a) E.push({ src: a ? 'f:' + c.src : c.src, at: c.start, dur: c.dur, off: c.off || 0, vol: c.vol * t.vol, loop: !!c.loop, ...(c.fi && { fi: c.fi }), ...(c.fo && { fo: c.fo }), ...(c.duck && { music: true }) }); }
    if (p.music.src && total) E.push({ src: /^[msa]:/.test(p.music.src) ? p.music.src : 'f:' + p.music.src, at: 0, dur: total, vol: p.music.vol, loop: true, fade: 1.5, music: true }); return E;
  };

  /* ---------- timeline এর কাজ: সব শুধু p বদলায়, undo ডাকে যে সে ---------- */
  R.clip = (p, id) => p.tl.clips.find((c) => c.id === id);
  const sort = (p) => p.tl.clips.sort((a, b) => a.start - b.start);
  R.split = (p, id, t) => { const c = R.clip(p, id), k = r3(t - c.start); if (!c || k < 0.05 || k > c.dur - 0.05) return null; const n = R.newClip({ ...c, id: '', start: c.start + k, dur: c.dur - k, trans: 'cut', fi: 0, ...(c.off !== undefined && !c.loop && { off: c.off + k * (c.speed || 1) }), ...(c.kind === 'sub' && { text: c.text }) }); if (c.scene) n.scene = c.scene; c.dur = k; if (c.fo) c.fo = 0; p.tl.clips.push(n); sort(p); return n; };
  R.remove = (p, id, ripple) => { const c = R.clip(p, id); if (!c) return; p.tl.clips = p.tl.clips.filter((x) => x !== c); if (ripple) for (const x of p.tl.clips) if (x.trk === c.trk && x.start >= c.start + c.dur - 0.01) x.start = r3(Math.max(0, x.start - c.dur)); sort(p); };
  R.lens = new Map(); R.srcLen = (c) => R.lens.get(c.src) || Infinity; // lens: ফাইল কত সেকেন্ডের (play.js মাপে)
  // শুরু (l) বা শেষ (r) টেনে ছোট-বড়; আসল ফাইলের বাইরে যায় না
  R.trim = (p, id, side, t) => {
    const c = R.clip(p, id), sp = c.speed || 1, len = c.loop ? Infinity : R.srcLen(c); t = Math.max(0, t); if (side === 'r') { c.dur = r3(B3.clamp(t - c.start, 0.1, c.off !== undefined ? Math.max(0.1, (len - c.off) / sp) : Infinity)); return; }
    const end = c.start + c.dur; let s = Math.min(t, end - 0.1); if (c.off !== undefined && !c.loop) { s = Math.max(s, c.start - c.off / sp); c.off = r3(Math.max(0, c.off + (s - c.start) * sp)); } c.start = r3(Math.max(0, s)); c.dur = r3(end - c.start); sort(p);
  };
  R.move = (p, id, t, trk) => { const c = R.clip(p, id), a = p.tl.tracks.find((x) => x.id === c.trk), b = trk && p.tl.tracks.find((x) => x.id === trk); c.start = r3(Math.max(0, t)); if (a && b && a.type === b.type) c.trk = b.id; sort(p); };
  // এক ট্র্যাকের ক্লিপগুলো নতুন ক্রমে গায়ে গায়ে
  R.reorder = (p, id, to) => { const c = R.clip(p, id), L = p.tl.clips.filter((x) => x.trk === c.trk).sort((a, b) => a.start - b.start), from = L.indexOf(c), t0 = L[0].start; L.splice(from, 1); L.splice(B3.clamp(to, 0, L.length), 0, c); let t = t0; for (const x of L) { x.start = r3(t); t += x.dur; } sort(p); };
  R.snaps = (p, skip) => { const S2 = new Set([0]); for (const c of p.tl.clips) if (c.id !== skip) { S2.add(c.start); S2.add(r3(c.start + c.dur)); } for (const m of p.tl.marks) S2.add(m.t); return [...S2]; };
})(window.B3);
