/* vehicle/story.js: গল্পে যানবাহন। খসড়ার দৃশ্যে scene.ride থাকলে story/commands.js এর বানানো দৃশ্যটা V.tell সাজিয়ে দেয়।
   ride { v: 'train', how: 'arrive leave journey pass', who: [কারা চড়ে; খালি = দৃশ্যের সবাই], see: [জানালার বাইরে পরপর কী কী] }
   V.guess: বাংলা বা ইংরেজি বাক্য থেকে ride আন্দাজ করে (AI ছাড়া, story/manual.js ডাকে)। */
(function (B3) {
  'use strict';
  const V = B3.VEH, uid = B3.uid, r2 = (x) => Math.round(x * 100) / 100, HP = Math.PI / 2, clamp = B3.clamp;
  V.RIDES = { palki: ['পালকি', 'Palki'], train: ['ট্রেন', 'Train'], bus: ['বাস', 'Bus'], rickshaw: ['রিকশা', 'Rickshaw'], cng: ['সিএনজি', 'CNG auto'] };
  V.HOWS = { journey: ['ভেতরে বসে যাচ্ছে', 'Riding inside'], arrive: ['এসে থামে, নামে', 'Arrives, they get off'], leave: ['উঠে চলে যায়', 'They get on and leave'], pass: ['পাশ দিয়ে চলে যায়', 'Passes by'] };
  // ভুল ঘর বাদ দিয়ে ঠিক ride, নইলে null
  V.ride = (r, okWho) => { if (!r || typeof r !== 'object' || !Object.hasOwn(V.RIDES, r.v)) return null; const L = (x) => (Array.isArray(x) ? [...new Set(x)] : []); return { v: r.v, how: Object.hasOwn(V.HOWS, r.how) ? r.how : 'pass', who: L(r.who).filter((x) => typeof x === 'string' && okWho(x)).slice(0, 6), see: L(r.see).filter((x) => typeof x === 'string' && Object.hasOwn(V.LANDS, x)).slice(0, 6) }; };

  /* ---------- দৃশ্য সাজানো ---------- */
  const SEE = { city: ['city', 'bazar'], haat: ['bazar', 'gram'], river: ['river', 'gram'], field: ['field', 'gram'], station: ['station', 'field', 'river', 'gram'], forest: ['nature', 'gram'] }, OTHER = { gram: 'field', field: 'gram', nature: 'pond', river: 'river', pond: 'nature', bazar: 'gram', station: 'bazar', city: 'city' };
  const NEW = { palki: {}, train: { riders: 8 }, bus: { riders: 5 }, rickshaw: {}, cng: {} }, HORN = { train: 'trainhorn', bus: 'bushorn', cng: 'bushorn', rickshaw: 'rickbell' }, HUM = { train: 'train', bus: 'engine', cng: 'engine' };
  const slide = (d, k) => { const f = (x) => { x.start = r2(x.start + k); }; for (const o of d.objs) { ['acts', 'faces', 'says', 'moves'].forEach((q) => (o[q] || []).forEach(f)); o.keys.forEach((q) => { q.t = r2(q.t + k); }); if (o.on) o.on = r2(o.on + k); if (o.off) o.off = r2(o.off + k); } d.texts.forEach((x) => { if (x.start > 1) f(x); }); d.audio.forEach(f); d.cam.keys.forEach((q) => { q.t = r2(q.t + k); }); d.dur = r2(d.dur + k); };
  const fake = (d) => ({ items: new Map(d.objs.map((o) => [o.id, { body: { userData: {} } }])) }); // মডেল ছাড়াই ওঠা-নামার সময় হিসাব
  V.tell = (d, ride, by, { place = d.env, aspect = '16:9' } = {}) => {
    const E = B3.envDef(d.env), wed = d.objs.some((o) => /^(bride|bou)/.test(o.type)), far = { '9:16': 1.5, '4:5': 1.25, '1:1': 1.15 }[aspect] || 1, P = { ...NEW[ride.v] }; if (ride.v === 'palki' && wed) Object.assign(P, { style: 'deco', roof: '#e8443a', trim: '#f2b632' });
    const v = B3.newProp(ride.v, 0, 0, HP, 1, P), seats = V.slots(v).filter((s) => s.k === 'sit').length, all = ride.how === 'pass' ? [] : (ride.who.length ? ride.who : [...by.keys()]).map((id) => by.get(id)).filter(Boolean), who = all.slice(0, seats), train = ride.v === 'train', slow = V.PACE[ride.v] < 2.5, S = fake(d);
    const noise = (src, start, vol = 0.5, dur = 2.5) => { if (src && start < d.dur) d.audio.push({ id: uid(), src: 's:' + src, start: r2(Math.max(0, start)), dur, vol }); }, trip = (o, c) => { o.trips = [{ id: uid(), v: v.id, seat: '', pose: 'look', ...c }]; };
    if (ride.how === 'journey') {
      d.env = 'journey'; d.objs = [v, ...d.objs.filter((o) => o.kind === 'char')]; d.dur = Math.max(9, d.dur); if (!['rain'].includes(d.weather)) d.amb = HUM[ride.v] ? 'a:' + HUM[ride.v] : 'a:birds';
      const see = ride.see.length ? ride.see : SEE[place] || ['gram', 'field', 'river', 'gram'], n = Math.max(see.length, Math.ceil(d.dur / 14)), w = { train: 14, bus: 9, palki: 1.6, rickshaw: 3.2, cng: 7 }[ride.v], zones = Array.from({ length: n }, (_, i) => ({ at: r2(w * d.dur * i / n), l: see[i % see.length], r: OTHER[see[i % see.length]] }));
      V.plan(v, 'journey', { dur: d.dur, zones }); for (const o of d.objs) if (o.kind === 'char') { o.keys = [{ ...o.keys[0], t: 0 }]; delete o.on; delete o.off; if (who.includes(o)) { o.acts = o.acts.filter((a) => /^(talk|explain|wave|point|laugh|cry|think|yes|no|salam|clap)/.test(a.action)); trip(o, { start: 0, dur: d.dur, aboard: true, stay: true }); } else o.hide = true; }
      // ক্যামেরা: যে কথা বলে তার মুখ আর জানালা একসাথে; ফাঁকে জানালার বাইরে আর গাড়ির পাশ থেকে
      const main = who[0], cuts = [[0, 'vcine', main]], says = who.flatMap((o) => o.says.map((c) => [c.start, o])).sort((a, b) => a[0] - b[0]), turn = main ? ['vwin', 'vside', 'vfollow', 'vseat', 'vcine'] : ['vfollow', 'vfront', 'vcine']; let k = 0; for (const [s, o] of [...says, [d.dur, null]]) { let l = cuts[cuts.length - 1][0]; while (s - l > 4.4) { l = r2(l + (l ? 3.6 : 2.4)); cuts.push([l, turn[k++ % turn.length], main]); } if (o && s - l > 1.2 && !(cuts[cuts.length - 1][1] === 'vside' && cuts[cuts.length - 1][2] === o)) cuts.push([r2(s - 0.1), 'vside', o]); }
      d.cam = { keys: cuts.map(([t, m, o]) => ({ t, p: [0, 2, 8], q: [0, 1, 0], fov: V.CAMFOV[m], e: 'hold', rig: { m, id: v.id, ...(o && /^v(seat|win|side)$/.test(m) ? { who: o.id } : {}) } })), follow: '', shake: 0 }; noise(HORN[ride.v], 0.4, 0.35); return d;
    }
    if (train && !E.rail) { d.env = 'station'; d.objs = d.objs.filter((o) => o.kind === 'char' || !['station', 'rail', 'platshed'].includes(o.type)); } else if (!train && !V.ROADS[d.env]) d.env = V.ROADS.def; const rail = B3.envDef(d.env).rail, z = train ? rail.z : V.ROADS[d.env], dir = ride.v === 'bus' ? -1 : 1, x = train ? 8.5 : 0; if (d.name === B3.T(E.n)) d.name = B3.T(B3.envDef(d.env).n);
    d.objs = d.objs.filter((o) => o.kind === 'char' || Math.abs(o.keys[0].p[2] - z) > 1.7); d.objs.unshift(v); if (train) v.keys[0].p[1] = rail.y; const wide = (t, k = 1) => ({ t: r2(t), p: [0, 2.2, r2((slow ? 7.6 : 9.4) * far * k)], q: [0, 1.25, -1], fov: 40, e: 'smooth' });
    if (ride.how === 'pass' || !who.length) { V.plan(v, 'pass', { z, dir, start: 0.4 }); d.dur = Math.max(5, d.dur); noise(HORN[ride.v], 0.6); return d; }
    if (ride.how === 'arrive') {
      const q = V.plan(v, 'stop', { z, dir, x, start: 0, wait: 2 }); who.forEach((o) => { trip(o, { start: 0, dur: r2(q.in + 0.3), aboard: true }); o.keys = [{ ...o.keys[0], t: 0 }, ...o.keys.slice(1)]; }); const spots = who.map((o) => o.keys); who.forEach((o) => { o.trips[0].to = [o.keys[0].p[0], o.keys[0].p[2]]; o.keys = [o.keys[0]]; }); const D0 = d.dur; d.dur = 300; V.settle(S, d, v); V.sync(S, d); d.dur = D0;
      const down = Math.max(...who.map((o) => { const F = S.trips.get(o.id); return F ? F[F.length - 1].a : q.in; })), T0 = r2(down + 0.6); who.forEach((o, i) => { o.keys = spots[i]; }); slide(d, T0); who.forEach((o) => { const k0 = o.keys[0]; o.keys.unshift({ ...B3.clone(k0), t: 0 }); if (o.on) delete o.on; }); for (const o of d.objs) if (o.kind === 'char' && !who.includes(o) && o.keys[0].t > 0 && !o.on) o.keys[0].t = 0; d.cam.keys = [wide(0, 1.06), { ...wide(T0 - 0.1), e: 'smooth' }, ...d.cam.keys.map((k, i) => (i ? k : { ...k, e: 'hold' }))]; noise(HORN[ride.v], 0.5); return d;
    }
    const end = d.dur, q0 = V.plan(v, 'stop', { z, dir, x, start: 0, wait: 2 }), s0 = Math.max(0, r2(end - 0.8 - q0.in)), q = V.plan(v, 'stop', { z, dir, x, start: s0, wait: 2 }); who.forEach((o, i) => { delete o.off; o.acts = o.acts.filter((a) => a.start < q.in).map((a) => ({ ...a, dur: r2(Math.min(a.dur, q.in + 0.2 - a.start)) })); trip(o, { start: r2(q.in + 0.3 + 0.5 * i), dur: 60, stay: true }); });
    d.dur = 300; V.settle(S, d, v); const go = v.runs[1]; d.dur = r2(go.start + Math.min(4.2, go.dur)); who.forEach((o) => { o.trips[0].dur = r2(d.dur - o.trips[0].start); }); d.cam.keys = [...d.cam.keys.filter((k) => k.t < q.in - 0.4), { ...wide(Math.max(0, q.in - 0.4)), e: 'hold' }, wide(d.dur, 1.06)]; noise(HORN[ride.v], go.start - 0.6); return d;
  };
  // কোন জায়গায় গাড়ি মানুষের পেছনে কোন z রেখা ধরে চলে; বাকি জায়গায় def এ গিয়ে দৃশ্য হয়
  V.ROADS = { def: 'road', road: -1.7, city: -1.6, village: -1.7, field: -1.7, haat: -1.6 };

  /* ---------- বাক্য থেকে আন্দাজ ---------- */
  const nfc = (s) => s.normalize('NFC'), A = '(?<![\\p{L}\\p{M}])', Z = '(?![\\p{L}\\p{M}])', rx = (s) => new RegExp(nfc(s), 'iu');
  const NAMES = [['palki', rx(`${A}(পালকি|palki|palanquin)`)], ['train', rx(`${A}(ট্রেন|রেলগাড়ি|রেলে${Z}|trains?${Z})`)], ['bus', rx(`${A}(বাসে${Z}|বাসটা|বাসটি|বাসের|বাস${Z}(?!\\s*কর)|bus(es)?${Z})`)], ['rickshaw', rx(`${A}(রিকশা|রিক্সা|rickshaw)`)], ['cng', rx(`${A}(সিএনজি|cng${Z})`)]];
  const LEAVE = rx(`(উঠে (চলে|রওনা)|${A}(উঠল|উঠলো|উঠলেন|ওঠে|ওঠেন|রওনা|চড়ল|চড়ে বসল)|ছেড়ে দিল|ছেড়ে গেল|got on|gets? on|board(s|ed)?${Z}|left by|leaves? by|departs?)`), ARR = rx(`(${A}(নামল|নামলো|নামলেন|নামে${Z}|নেমে|নামেন|থামল|থামলো|থামে${Z}|পৌঁছাল|পৌঁছল)|এসে থাম|got off|gets? off|arrive[sd]?|stopped|stops)`), RIDE = rx(`(জানালা|${A}(চড়ে|চড়ে|বসে|যাচ্ছ|যাচ্ছে|যাচ্ছেন|যাত্রা|ভ্রমণ|ভেতরে|যায়|যাবে)|window|riding|rides?${Z}|travel|journey|inside|going)`), PASS = rx('(পাশ দিয়ে|চলে গেল|দিয়ে গেল|passes|passed by|goes by)'), LONG = rx(`(${A}(দূরে|দূরের|লম্বা|দীর্ঘ) ?(যাত্রা|সফর|ভ্রমণ|পথ)|${A}(ভ্রমণে|সফরে) (যায়|গেল|যাচ্ছে|বের)|long (trip|journey))`), WED = rx(`${A}(নতুন বউ|বউ|বধূ|কনে|বরযাত্রী|bride)`), TRIP = rx(`${A}(শহরে|গ্রামে|বাড়ি|ঢাকা|ঢাকায়) (যাত্রা|রওনা)`);
  const LAND = [['field', '(ধানক্ষেত|ধানখেত|ক্ষেত|মাঠ|paddy|fields?)'], ['river', '(নদী|river|সেতু|ব্রিজ|bridge)'], ['pond', '(পুকুর|pond)'], ['nature', '(গাছপালা|বন|জঙ্গল|trees|forest)'], ['bazar', '(বাজার|হাট|দোকান|market|shops?)'], ['station', '(স্টেশন|station)'], ['city', '(শহর|রাস্তাঘাট|city|streets?)'], ['gram', '(গ্রাম|ঘরবাড়ি|village|houses)']].map(([k, s]) => [k, rx(A + s)]);
  V.lands = (s) => LAND.map(([k, r]) => [nfc(s).search(r), k]).filter((x) => x[0] >= 0).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  V.guess = (s, place = '') => {
    s = nfc(s); const n = NAMES.find(([, r]) => r.test(s)), long = LONG.test(s) || TRIP.test(s); if (!n && !long) return null; if (/(না|নেই|নাই)[।!?.]*$/u.test(s.trim())) return null;
    const v = n ? n[0] : LONG.test(s) ? 'train' : place === 'city' ? 'bus' : WED.test(s) ? 'palki' : 'bus', small = v === 'rickshaw' || v === 'cng', how = ARR.test(s) && !/জানালা|window/iu.test(s) ? 'arrive' : LEAVE.test(s) ? 'leave' : PASS.test(s) ? 'pass' : RIDE.test(s) || !n ? 'journey' : small ? '' : 'pass'; if (!how) return null;
    const see = how === 'journey' ? V.lands(s) : []; return { v, how, who: [], see };
  };
})(window.B3);
