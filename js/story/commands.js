/* story/commands.js: AI Story Maker এর নিরাপদ মাঝের স্তর।
   গল্পের খসড়া (plan) একটা সাধারণ JSON। হাতে লেখা (manual.js), storyboard (board.js) বা পরে কোনো AI, সবাই
   শুধু নিচের OPS এর নির্দেশ দিয়ে খসড়া বদলায়। ভুল নাম, ভুল মান বা অচেনা ঘর হলে নির্দেশটা বাদ যায় আর কারণ ফেরত আসে।
   ইঞ্জিনে বা চলতি প্রজেক্টে এই ফাইল হাত দেয় না: B3.story.build(plan) শুধু দৃশ্যের তালিকা ফেরত দেয়।

   plan  { v, title, music, cast: [{ id, name, type }], scenes: [scene], seq }
   scene { id, place, time, weather, caption, props: [জিনিস], ride: গাড়ি বা null (vehicle/story.js), cast: [কথা না বলেও যারা আছে], beats: [beat] }
   beat  { id, who, nar, say, en, do, face, move, sfx, shot }
     who: cast এর id, '' = শুধু বর্ণনাকারী। nar: লেখাটা বর্ণনাকারী বলবে, who শুধু কাজটা করবে। move: 'in' হেঁটে আসে, 'out' চলে যায় */
(function (B3) {
  'use strict';
  const S = B3.story = {}, PI = Math.PI, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), clone = B3.clone;
  S.MAX = { scenes: 60, cast: 20, inScene: 6, beats: 14, props: 3, say: 240, name: 40, title: 80 };
  // storyboard এ দেখানোর মতো কাজ। চেয়ার, রিকশা বা মেশিন ছাড়া অদ্ভুত দেখায় এমনগুলো নেই
  S.ACTS = 'talk explain wave salam namaskar handshake hug point pointSide clap cheer victory jump dance folk bhangra think chinRub scratchHead lookAround cry laugh angry scared shiver shy yes no shrug facepalm hayHay holdEars beg bow akimbo crossArms floor read sleep kneel fall eat drink phone callOut stopHand singMic drum ektara dig plant sweep cook takePhoto throwNet teaPick hammering pray salute fist yawn stretch sneeze cough wipeSweat watch sneak crouch run kick throwBall catchBall batting bowling guard punch gotHit knockout sword checkup carryHead write'.split(' ').filter((k) => B3.ACTIONS[k]);
  S.SHOTS = { auto: ['নিজে থেকে', 'Automatic'], wide: ['পুরো জায়গা', 'Wide'], full: ['সবাই', 'Everyone'], two: ['দুজন', 'Two people'], mid: ['একজন', 'One person'], close: ['মুখ', 'Close-up'] };
  S.MOVES = { '': ['দাঁড়িয়ে', 'Stays'], in: ['হেঁটে আসে', 'Walks in'], out: ['চলে যায়', 'Leaves'] };
  const NOPROP = new Set(['picture', 'model', 'text3d', 'banner', 'billboard', 'floorTile', 'wall', 'cloud']);
  S.NARRATOR = ['বর্ণনাকারী', 'Narrator'];
  // নিজের বানানো আর আপলোড করা চরিত্র: 'my:<id>' আর 'up:<ফাইলের id>'
  S.mine = () => [...(B3.myChars || []).map((c) => ({ id: 'my:' + c.id, name: c.name, p: c.p })), ...['model', 'image'].flatMap((k) => B3.assets(k).map((a) => ({ id: 'up:' + a.id, name: a.name.replace(/\.[^.]+$/, ''), p: { src: a.id, up: k } })))];
  S.typeOk = (v) => typeof v === 'string' && (B3.CHAR_PRESETS.some((c) => c.id === v) || S.mine().some((c) => c.id === v));
  S.empty = () => ({ v: 1, title: '', music: 'folk', cast: [], scenes: [], seq: 0 });

  /* ---------- যাচাই ---------- */
  const no = (bn, en) => { throw [bn, en]; };
  const text = (max) => (v) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, max) : no('লেখা দিতে হবে', 'text expected'));
  const one = (test, bn, en) => (v) => (typeof v === 'string' && test(v) ? v : no(`${bn}: "${String(v).slice(0, 30)}" নেই`, `unknown ${en}: "${String(v).slice(0, 30)}"`));
  const uniq = (a) => [...new Set(a)], list = (max, f) => (v, p) => (Array.isArray(v) ? (uniq(v).length > max ? no(`${B3.num ? B3.num(max) : max}টার বেশি নয়`, `at most ${max}`) : uniq(v).map((x) => f(x, p))) : no('তালিকা দিতে হবে', 'list expected'));
  const whoIs = (v, p) => (v === '' || p.cast.some((c) => c.id === v) ? v : no('এই চরিত্র গল্পে নেই', 'character is not in the story'));
  const inCast = (v, p) => (v === '' ? no('চরিত্র দিতে হবে', 'character expected') : whoIs(v, p));
  const F = {
    plan: { title: text(S.MAX.title), music: one((v) => v === '' || has(B3.MUSIC, v), 'গান', 'music') },
    cast: { name: (v) => text(S.MAX.name)(v) || no('নাম খালি', 'empty name'), type: one(S.typeOk, 'চরিত্র', 'character') },
    scene: { place: one((v) => B3.ENVS.some((e) => e.id === v), 'জায়গা', 'place'), time: one((v) => has(B3.TIMES, v), 'সময়', 'time'), weather: one((v) => has(B3.WEATHERS, v), 'আবহাওয়া', 'weather'), caption: text(80), ride: (v, p) => (v == null || v === '' ? null : B3.VEH.ride(v, (id) => p.cast.some((c) => c.id === id)) || no('এই গাড়ি চেনা যায়নি', 'unknown vehicle')), cast: list(S.MAX.inScene, inCast), props: list(S.MAX.props, one((v) => B3.PROPS.some((q) => q.id === v) && !NOPROP.has(v), 'জিনিস', 'prop')) },
    beat: { who: whoIs, nar: (v) => !!v, say: text(S.MAX.say), en: text(S.MAX.say), do: one((v) => v === '' || S.ACTS.includes(v), 'কাজ', 'action'), face: one((v) => v === '' || has(B3.FACES, v), 'মুখের ভাব', 'face'), move: one((v) => has(S.MOVES, v), 'চলা', 'move'), sfx: one((v) => v === '' || has(B3.SFX, v), 'শব্দ', 'sound'), shot: one((v) => has(S.SHOTS, v), 'শট', 'shot') }
  };
  const SKIP = new Set(['op', 'id', 'scene', 'at', 'beats']);
  const put = (to, kind, c, p) => { for (const k of Object.keys(c)) { if (SKIP.has(k)) continue; if (!has(F[kind], k)) no(`"${k}" নামে কোনো ঘর নেই`, `unknown field "${k}"`); to[k] = F[kind][k](c[k], p); } return to; };
  const at = (a, i) => (Number.isInteger(i) ? Math.max(0, Math.min(a.length, i)) : a.length);
  const find = (a, id, bn, en) => { const i = a.findIndex((x) => x.id === id); return i < 0 ? no(`এই ${bn} পাওয়া গেল না`, `${en} not found`) : i; };
  const people = (s) => uniq([...s.cast, ...s.beats.map((b) => b.who).filter(Boolean)]); S.people = people;
  const room = (s) => { if (people(s).length > S.MAX.inScene) no('এক দৃশ্যে ৬ জনের বেশি নয়', 'at most 6 people in a scene'); return s; };
  const nid = (p, k) => k + ++p.seq, sceneOf = (p, c) => p.scenes[find(p.scenes, c.scene, 'দৃশ্য', 'scene')];
  const newBeat = (p, c) => put({ id: nid(p, 'b'), who: '', nar: false, say: '', en: '', do: '', face: '', move: '', sfx: '', shot: 'auto' }, 'beat', c, p);
  const move = (a, i, to) => a.splice(at(a, to), 0, ...a.splice(i, 1));
  const OPS = {
    'plan.set': (p, c) => put(p, 'plan', c, p),
    'cast.add': (p, c) => { if (p.cast.length >= S.MAX.cast) no('২০ জনের বেশি চরিত্র নয়', 'at most 20 characters'); const x = put({ id: '', name: '', type: '' }, 'cast', c, p); if (!x.name || !x.type) no('নাম আর চরিত্র দুটোই লাগে', 'name and type needed'); if (c.id != null) { if (!/^[a-z][a-z0-9]{0,15}$/.test(c.id) || p.cast.some((q) => q.id === c.id)) no('চরিত্রের id ঠিক নেই', 'bad character id'); x.id = c.id; } else x.id = nid(p, 'c'); p.cast.push(x); return x.id; },
    'cast.set': (p, c) => put(p.cast[find(p.cast, c.id, 'চরিত্র', 'character')], 'cast', c, p),
    'cast.drop': (p, c) => { p.cast.splice(find(p.cast, c.id, 'চরিত্র', 'character'), 1); for (const s of p.scenes) { s.cast = s.cast.filter((x) => x !== c.id); if (s.ride) s.ride.who = s.ride.who.filter((x) => x !== c.id); s.beats = s.beats.filter((b) => b.who !== c.id || (b.nar && b.say)); s.beats.forEach((b) => { if (b.who === c.id) Object.assign(b, { who: '', do: '', face: '', move: '' }); }); } },
    'scene.add': (p, c) => { if (p.scenes.length >= S.MAX.scenes) no('৬০টার বেশি দৃশ্য নয়', 'at most 60 scenes'); if (c.beats != null && (!Array.isArray(c.beats) || c.beats.length > S.MAX.beats)) no('এক দৃশ্যে ১৪টার বেশি ধাপ নয়', 'at most 14 beats'); const s = put({ id: nid(p, 's'), place: 'village', time: 'noon', weather: 'none', caption: '', props: [], cast: [], beats: [] }, 'scene', c, p); s.beats = (c.beats || []).map((b) => newBeat(p, b)); p.scenes.splice(at(p.scenes, c.at), 0, room(s)); return s.id; },
    'scene.set': (p, c) => room(put(p.scenes[find(p.scenes, c.id, 'দৃশ্য', 'scene')], 'scene', c, p)),
    'scene.move': (p, c) => move(p.scenes, find(p.scenes, c.id, 'দৃশ্য', 'scene'), c.at),
    'scene.drop': (p, c) => p.scenes.splice(find(p.scenes, c.id, 'দৃশ্য', 'scene'), 1),
    'beat.add': (p, c) => { const s = sceneOf(p, c); if (s.beats.length >= S.MAX.beats) no('এক দৃশ্যে ১৪টার বেশি ধাপ নয়', 'at most 14 beats'); const b = newBeat(p, c); s.beats.splice(at(s.beats, c.at), 0, b); room(s); return b.id; },
    'beat.set': (p, c) => { const s = sceneOf(p, c), b = s.beats[find(s.beats, c.id, 'ধাপ', 'beat')]; if (c.who && b.who && c.who !== b.who && !s.cast.includes(b.who) && !s.beats.some((x) => x !== b && x.who === b.who)) s.cast.push(b.who); put(b, 'beat', c, p); room(s); },
    'beat.move': (p, c) => { const s = sceneOf(p, c); move(s.beats, find(s.beats, c.id, 'ধাপ', 'beat'), c.at); },
    'beat.drop': (p, c) => { const s = sceneOf(p, c), i = find(s.beats, c.id, 'ধাপ', 'beat'), w = s.beats[i].who; s.beats.splice(i, 1); if (w && !people(s).includes(w)) s.cast.push(w); }
  };
  S.OPS = Object.keys(OPS);
  // একটা ঘরের মান চলবে কি না: চললে { v }, না চললে null
  S.check = (kind, k, v, plan) => { try { return has(F[kind], k) ? { v: F[kind][k](v, plan) } : null; } catch (e) { if (!Array.isArray(e)) throw e; return null; } };
  // নির্দেশ একটা একটা করে চলে; যেটা ভুল সেটা কিছুই বদলায় না। মূল plan এ হাত পড়ে না। ids: কোন নির্দেশে কী id হলো
  S.run = (plan, cmds) => {
    let p = clone(plan || S.empty()); const errors = [], ids = [];
    (Array.isArray(cmds) ? cmds : [cmds]).slice(0, 2000).forEach((c, i) => { const q = clone(p); try { if (!c || typeof c !== 'object' || !has(OPS, c.op)) no('অচেনা নির্দেশ', 'unknown command'); const r = OPS[c.op](q, c); p = q; ids[i] = typeof r === 'string' ? r : ''; } catch (e) { if (!Array.isArray(e)) throw e; errors.push({ i, op: c && c.op, msg: e }); } });
    return { plan: p, errors, ids };
  };
  // সেভ করা খসড়া খোলা: আবার যাচাই হয়ে আসে
  S.load = (j) => {
    if (!j || !Array.isArray(j.cast) || !Array.isArray(j.scenes)) return null; const C = [{ op: 'plan.set', title: j.title || '', music: j.music || '' }], pick = (o, kind) => Object.fromEntries(Object.keys(F[kind]).filter((k) => has(o, k)).map((k) => [k, o[k]]));
    for (const c of j.cast) C.push({ op: 'cast.add', id: c.id, name: c.name, type: S.typeOk(c.type) ? c.type : 'farmer' }); for (const s of j.scenes) C.push({ op: 'scene.add', ...pick(s, 'scene'), beats: (s.beats || []).map((b) => pick(b, 'beat')) }); return S.run({ ...S.empty(), seq: 10000 + j.scenes.length }, C).plan;
  };

  /* ---------- খসড়া থেকে আসল দৃশ্য ---------- */
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('bn', { granularity: 'grapheme' }) : null, count = (s) => (seg ? [...seg.segment(s)].length : [...s].length), r2 = (x) => Math.round(x * 100) / 100;
  const latin = (s) => !/[\u0980-\u09ff]/.test(s) && /[a-z]/i.test(s);
  S.sayDur = (s) => r2(B3.clamp(count(s) * (latin(s) ? 0.065 : 0.1) + 0.5, 1.3, 20));
  const SPOTS = { 1: [[0, 0.5]], 2: [[-0.75, 0.5], [0.75, 0.5]], 3: [[-1.45, 0.6], [0, 0.35], [1.45, 0.6]], 4: [[-2.05, 0.7], [-0.7, 0.35], [0.7, 0.35], [2.05, 0.7]], 5: [[-2.4, 0.8], [-1.2, 0.35], [0, 0.2], [1.2, 0.35], [2.4, 0.8]], 6: [[-2.4, 0.9], [-1.45, 0.3], [-0.5, 0.2], [0.5, 0.2], [1.45, 0.3], [2.4, 0.9]] };
  const STAY = new Set('floor read sleep kneel fall knockout pray crossArms akimbo'.split(' ')), PAIR = new Set(['handshake', 'hug']);
  const HAND = { batting: 'bat', bowling: 'crball', sweep: 'jharu', cook: 'khunti', phone: 'phone', singMic: 'mic', drink: 'cup', takePhoto: 'cam', throwNet: 'jal', hammering: 'hammer' };
  const REACT = { sad: 'worried', cry: 'worried', angry: 'worried', shout: 'fear', fear: 'worried', surprise: 'surprise', laugh: 'happy', happy: 'happy', excited: 'happy', love: 'happy', proud: 'happy' };
  const AMB = { river: 'river', beach: 'river', city: 'city', road: 'birds', village: 'birds', field: 'birds', tea: 'birds', forest: 'birds', school: 'birds', haat: 'city' };
  const body = (c) => { const m = S.mine().find((q) => q.id === c.type), o = !m ? B3.newChar(c.type) : /^up:/.test(m.id) ? B3.newUpChar(B3.asset(m.p.src), 0, 0) : { ...B3.newChar('farmer'), type: 'my', p: { ...B3.CHAR_DEF, ...clone(m.p) } }; o.name = c.name; return o; };

  // এক দৃশ্য। made: { ধাপের id: { dur, src, vfx, tts } } আগে বানানো কণ্ঠ থাকলে সময় সেটা ধরেই বসে
  const scene = (plan, s, i, o) => {
    const ride = s.ride, on = ride && ride.how !== 'pass' ? (ride.who.length ? ride.who : people(s)) : []; if (on.length) { const no1 = { arrive: ['in'], leave: ['out'], journey: ['in', 'out'] }[ride.how]; s = { ...s, beats: s.beats.map((b) => (on.includes(b.who) && no1.includes(b.move) ? { ...b, move: '' } : b)) }; }
    const { tx, pr, shots } = B3.tplKit, uid = B3.uid, prev = plan.scenes[i - 1], E = B3.envDef(s.place), who = people(s).filter((id) => plan.cast.some((c) => c.id === id)), n = who.length, made = o.made || {}, far = { '9:16': 1.55, '4:5': 1.3, '1:1': 1.2 }[o.aspect] || 1;
    const touch = n === 2 && s.beats.some((b) => PAIR.has(b.do)), near = [[-0.36, 0.33, PI / 2], [0.36, 0.62, -PI / 2]], spots = (SPOTS[n] || []).map(([x, z]) => [x, z, n === 1 || Math.abs(x) < 0.1 ? 0 : x < 0 ? 0.5 : -0.5]);
    // যে আগে কথা বলে সে বাঁয়ে; তিনজন হলে মাঝেরজন শেষে
    const A = new Map(who.map((id, k) => { const ob = body(plan.cast.find((c) => c.id === id)), [x, z, ry] = spots[k]; ob.keys = [B3.newKey(0, [x, 0, z], [0, ry, 0])]; return [id, { o: ob, x, z, ry, k, side: x < 0 ? -1 : 1, gone: false, F: [], held: null, walk: [] }]; }));
    for (const [id, a] of A) if ((s.beats.find((b) => b.who === id) || {}).move === 'in') a.gone = 'before';
    const nar = { ...B3.newChar(o.narrator || 'madam'), name: B3.T(S.NARRATOR), hide: true }, cuts = [], audio = [];
    let t = !prev || prev.place !== s.place || s.caption ? 1 : 0.5; cuts.push([0, n > 2 || s.beats.some((b) => b.move) || !n ? 'full' : n === 2 ? 'two' : 'full', 0, n ? 0.5 : 0]);
    const cut = (at0, kind, x = 0, z = 0.5) => { const l = cuts[cuts.length - 1]; if (l[1] === kind && Math.abs(l[2] - x) < 0.3) return; if (at0 - l[0] < 0.9) { if (cuts.length > 1) Object.assign(l, [l[0], kind, x, z]); else if (at0 > 0.35) cuts.push([at0, kind, x, z]); return; } cuts.push([at0, kind, x, z]); };
    const act = (a, action, start, dur) => { if (a.held) { a.held.dur = r2(start - a.held.start); a.held = null; } const c = { id: uid(), action, start: r2(start), dur: r2(dur) }; a.o.acts.push(c); return c; };
    for (const b of s.beats) {
      const a = b.who && A.get(b.who), m = made[b.id], voice = b.say, spoken = voice ? (m ? m.dur : S.sayDur(voice)) : 0; let start = t, len = spoken;
      if (a) {
        const come = b.move === 'in' || (a.gone && b.move !== 'out'), v = b.do === 'run' ? 3.3 : 1.4;
        if (come && a.gone) { // আগে চলে গেলে বা এখনো না এলে আগে হেঁটে আসে, তারপর কথা
          const x0 = a.side * 4.2, d = Math.abs(x0 - a.x) / v, turn = -a.side * PI / 2; if (a.gone === 'before') { a.o.keys = [B3.newKey(r2(t), [x0, 0, a.z], [0, turn, 0], [1, 1, 1], 'linear')]; a.o.on = r2(t); } else a.o.keys.push(B3.newKey(r2(t), [x0, 0, a.z], [0, turn, 0], [1, 1, 1], 'linear'));
          a.o.keys.push(B3.newKey(r2(t + d), [a.x, 0, a.z], [0, turn, 0], [1, 1, 1], 'linear'), B3.newKey(r2(t + d + 0.35), [a.x, 0, a.z], [0, a.ry, 0], [1, 1, 1], 'linear')); a.gone = false; cut(t, 'full'); if (b.nar) len = Math.max(len, d + 0.4); else { start = t + d + 0.3; }
        }
        if (b.move === 'out' && !a.gone) {
          const t0 = b.nar || !voice ? t : t + spoken + 0.2, x1 = a.side * 4.4, d = Math.abs(x1 - a.x) / v, turn = a.side * PI / 2; if (a.held) { a.held.dur = r2(t0 - a.held.start); a.held = null; }
          a.o.keys.push(B3.newKey(r2(t0), [a.x, 0, a.z], [0, a.ry, 0], [1, 1, 1], 'linear'), B3.newKey(r2(t0 + 0.3), [a.x, 0, a.z], [0, turn, 0], [1, 1, 1], 'linear'), B3.newKey(r2(t0 + 0.3 + d), [x1, 0, a.z], [0, turn, 0], [1, 1, 1], 'linear')); a.gone = true; a.left = t0 + 0.3 + d; len = Math.max(len, t0 - start + 0.3 + d); if (b.nar || !voice) cut(t, 'full');
        } else a.left = 0;
        const D = b.do && b.do !== 'run' ? (B3.ACTIONS[b.do].dur || 3) : 0; if (D) {
          let k = b.do; const pair = PAIR.has(k) && touch && [...A.values()].every((q) => !q.gone); if (PAIR.has(k) && !pair) k = k === 'hug' ? 'cheer' : 'namaskar'; if (pair) start += 0.5; len = Math.max(len, voice ? 0 : D); const c = act(a, k, start, STAY.has(k) ? 99 : Math.min(Math.max(len, D * 0.7), Math.max(D * 2, 3))); if (STAY.has(k)) a.held = c;
          if (HAND[k]) a.o.p.hand = HAND[k]; if (pair) { len = Math.max(len, c.dur); for (const q of A.values()) { const [x, z, ry] = near[q.k], key = (at1, X, Z, r) => q.o.keys.push(B3.newKey(r2(at1), [X, 0, Z], [0, r, 0], [1, 1, 1], 'linear')); key(start - 0.5, q.x, q.z, q.ry); key(start, x, z, ry); key(start + len, x, z, ry); key(start + len + 0.5, q.x, q.z, q.ry); if (q !== a) act(q, k, start, c.dur); } len += 0.5; } // কাছে আসে, তারপর আবার নিজের জায়গায়
        }
        if (b.face) { a.F.push([start - 0.1, b.face, start + len + 0.9]); const re = REACT[b.face]; if (re) for (const q of A.values()) if (q !== a) q.F.push([start + 0.4, re, start + len + 0.4, 1]); }
      }
      if (voice) {
        const en = b.en || (latin(voice) ? voice : ''), c = { id: uid(), start: r2(start), dur: r2(spoken), beat: b.id, text: voice, en, src: '', vol: 1, bubble: false, tts: { who: 'auto', speed: 1.2 }, ...(m && { src: m.src, vfx: m.vfx, tts: m.tts }) }; if (!b.nar && a && !m && a.o.p.vo) B3.putStyle(c, a.o.p.vo); (b.nar || !a ? nar : a.o).says.push(c);
      }
      const sp = a && !b.nar && voice, strong = ['cry', 'surprise', 'angry', 'fear', 'love'].includes(b.face);
      if (b.shot !== 'auto') cut(t, b.shot, a && (b.shot === 'mid' || b.shot === 'close') ? a.x : a && b.shot === 'two' ? a.x * 0.5 : 0, a ? a.z : 0.5); else if (sp && !b.move) { const l = cuts[cuts.length - 1]; if (n > 1 || strong) cut(start, strong && l[1] !== 'close' && b.do !== 'floor' ? 'close' : n === 2 && l[1] === 'mid' && Math.abs(l[2] - a.x) < 0.3 ? 'two' : 'mid', n === 2 && l[1] === 'mid' && Math.abs(l[2] - a.x) < 0.3 ? 0 : a.x, a.z); else cut(start, cuts.length % 2 ? 'mid' : 'full', a.x, a.z); } else if (!b.move) cut(t, a && n > 1 && cuts[cuts.length - 1][1] !== 'mid' && !PAIR.has(b.do) && !STAY.has(b.do) ? 'mid' : n === 2 ? 'two' : 'full', a && n > 1 && cuts[cuts.length - 1][1] !== 'mid' && !PAIR.has(b.do) && !STAY.has(b.do) ? a.x : 0, 0.5);
      if (b.sfx) audio.push({ id: uid(), src: 's:' + b.sfx, start: r2(start), dur: 2, vol: 0.6 });
      t = start + Math.max(len, 0.8) + 0.3;
    }
    const dur = r2(Math.max(3, t + 0.4));
    for (const a of A.values()) {
      if (a.held) a.held.dur = r2(dur - a.held.start); if (a.gone === true && a.left) a.o.off = r2(Math.min(dur, a.left + 0.05)); a.F.sort((p, q) => p[0] - q[0]);
      const own = a.F.filter((f) => !f[3]), F2 = a.F.filter((f) => !f[3] || !own.some((g) => f[0] < g[2] && f[2] > g[0])); F2.forEach((f, k) => { const st = Math.max(0, f[0]), en = Math.min(dur, F2[k + 1] ? F2[k + 1][0] : f[2], f[2]); if (en - st > 0.3) a.o.faces.push({ id: uid(), face: f[1], start: r2(st), dur: r2(en - st) }); });
    }
    const objs = [...s.props.map((id, k) => pr(id, ...[[2.8, -1.2, -0.4], [-2.8, -1.2, 0.4], [0.9, -2.4, 0]][k])), ...[...A.values()].map((a) => a.o), ...(nar.says.length ? [nar] : [])];
    // ছোট বাচ্চার শটে ক্যামেরা নিচে আর কাছে নামে, নইলে মুখ সাবটাইটেলের নিচে পড়ে
    const L = cuts.filter((c) => c[0] < dur - 0.4), cam = shots(dur, ...L.map(([a, k, x, z]) => [r2(a), k, x, z, k === 'mid' || k === 'close' ? 1 : far * (k === 'full' && n > 4 ? 1.12 : 1)]));
    L.forEach(([, k, x, z], i) => { if (k !== 'mid' && k !== 'close') return; const a = [...A.values()].find((q) => Math.abs(q.x - x) < 0.05 && Math.abs(q.z - z) < 0.05); if (!a) return; if (n > 1 && a.x) for (const q of [cam.keys[i * 2], cam.keys[i * 2 + 1]]) { q.p[0] = r2(q.p[0] + a.side * 0.3); q.q[0] = r2(q.q[0] + a.side * 0.3); } if (a.o.p.src) return; const h = B3.clamp((a.o.p.height || 1) * B3.ageShape(a.o.p)[0], 0.45, 1.15), low = (1 - h) * 1.25; for (const q of [cam.keys[i * 2], cam.keys[i * 2 + 1]]) { q.p[1] = r2(Math.max(0.5, q.p[1] - low)); q.q[1] = r2(Math.max(0.35, q.q[1] - low)); q.p[2] = z + (q.p[2] - z) * (0.55 + 0.45 * h); } });
    const name = s.caption || B3.T(E.n), amb = s.weather === 'rain' ? 'a:rain' : s.time === 'night' && !E.inside ? 'a:night' : AMB[s.place] && !E.inside ? 'a:' + AMB[s.place] : '';
    const d = B3.newScene(s.place, dur, { name, time: s.time, weather: s.weather, amb, trans: !i ? 'circle' : prev.place === s.place && prev.time === s.time ? 'none' : 'fade', objs, audio, texts: s.caption ? [tx(0.2, Math.min(2.8, dur - 0.3), s.caption, { style: 'art', size: count(s.caption) > 14 ? 1 : 1.5 })] : [], cam }); return ride ? B3.VEH.tell(d, ride, new Map([...A].map(([id, a]) => [id, a.o])), { place: s.place, aspect: o.aspect }) : d;
  };
  // o: { aspect, made, narrator, only: একটা দৃশ্যের id }
  S.build = (plan, o = {}) => plan.scenes.map((s, i) => (o.only && o.only !== s.id ? null : scene(plan, s, i, o))).filter(Boolean);
  S.total = (plan) => S.build(plan).reduce((a, d) => a + d.dur, 0);
})(window.B3);
