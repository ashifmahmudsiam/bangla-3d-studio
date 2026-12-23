/* story/board.js: "গল্প" ট্যাব আর storyboard। সব বদল S.run (commands.js) দিয়ে যায়; অনুমোদনের আগে প্রজেক্টে কিছু বসে না।
   ui.js থেকে kit আসে: h, fill, T, dlg, toast, pic, objPic, scenePic, addScenes, ttsErr */
(function (B3) {
  'use strict';
  const S = B3.story, KEY = 'storydraft';
  let text = '', plan = null, edited = false, loaded = false, saveT;
  const SAMPLE = [`মিতুর ফুলগাছ

দৃশ্য ১: গ্রামের উঠান, সকাল
মিতু (কেঁদে): দাদু, আমার গাছটা মরে যাচ্ছে!
দাদু: শেষ কবে পানি দিয়েছ?
মিতু: পানি? কোন পানি?
দাদু (হেসে): গাছেরও তো তেষ্টা পায়!

দৃশ্য ২: গ্রামের উঠান, সন্ধ্যা
কয়েক দিন পর গাছে নতুন ফুল ফুটল।
মিতু (খুশি): দেখো দাদু, ফুল ফুটেছে!
দাদু: এই তো আমার মিতু!`, `The Lost Goat

One morning a farmer named Karim was walking in the village. He was very sad.
"My goat is lost!" said Karim.
Mina came running. "Don't worry, I will help you," she said.

They went to the forest. Suddenly Mina laughed and shouted, "Look! There it is!"
Karim was happy. "Thank you, Mina!" he said.`];
  const keep = () => { clearTimeout(saveT); saveT = setTimeout(() => B3.store.set(KEY, JSON.stringify({ text, plan })).catch((e) => console.warn(e)), 400); };
  const secs = (T, n) => { const m = Math.floor(n / 60), s = Math.round(n % 60); return m ? T([`${B3.num(m)} মিনিট ${B3.num(s)} সেকেন্ড`, `${m} min ${s} s`]) : T([`${B3.num(s)} সেকেন্ড`, `${s} s`]); };

  /* ---------- বাঁয়ের ট্যাব ---------- */
  S.panel = (kit) => {
    const { h, T, toast } = kit; if (!loaded) { loaded = true; B3.store.get(KEY).then((j) => { if (!j || text || plan) return; j = JSON.parse(j); text = String(j.text || ''); plan = S.load(j.plan); if (plan && !plan.scenes.length) plan = null; kit.redraw(); }).catch((e) => console.warn(e)); }
    const box = h('textarea.story', { rows: 14, value: text, maxLength: 40000, placeholder: T(['এখানে গল্প লিখুন...', 'Write your story here...']), 'aria-label': T(['গল্প', 'Story']), oninput: (e) => { text = e.target.value; keep(); } });
    const make = () => {
      if (!text.trim()) return toast(['আগে একটা গল্প লিখুন, বা "নমুনা গল্প" চাপুন', 'Write a story first, or press "Sample story"']); if (plan && edited && !confirm(T(['আগের storyboard এ আপনার করা বদল মুছে নতুন করে বানাবে। ঠিক আছে?', 'This replaces the storyboard you edited. Continue?']))) return;
      let r; try { r = S.write(text); } catch (e) { console.error(e); return toast(['গল্পটা পড়া গেল না', 'Could not read this story'], 5000); } if (!r.plan.scenes.length) return toast(['এখান থেকে কোনো দৃশ্য বানানো গেল না', 'No scenes found in this text'], 5000); if (r.errors.length) console.warn('story', r.errors); plan = r.plan; edited = false; keep(); board(kit); kit.redraw();
    };
    return [h('h2', {}, T(['গল্প থেকে ভিডিও', 'Story to video'])), h('p.note', {}, T(['গল্প লিখুন। স্টুডিও নিজে দৃশ্য, চরিত্র, কাজ আর ক্যামেরা সাজাবে। দেখে, বদলে, তারপর ভিডিওতে বসাবেন।', 'Write a story. The studio sets up scenes, characters, actions and camera. You check and change it before it goes into the video.'])), box,
      h('button.red', { style: { width: '100%', marginTop: '8px' }, onclick: make }, T(['🎬 দৃশ্য বানান', '🎬 Make scenes'])), plan && h('button', { style: { width: '100%', marginTop: '6px' }, onclick: () => board(kit) }, T([`আগের storyboard খুলুন (${B3.num(plan.scenes.length)}টা দৃশ্য)`, `Open the storyboard (${plan.scenes.length} scenes)`])),
      h('button.ghost', { style: { width: '100%', marginTop: '6px' }, onclick: () => { if (text.trim() && !confirm(T(['এখানকার লেখা মুছে নমুনা বসবে। ঠিক আছে?', 'This replaces the text here. Continue?']))) return; text = SAMPLE[B3.lang === 'en' ? 1 : 0]; keep(); kit.redraw(); } }, T(['নমুনা গল্প বসান', 'Sample story'])),
      h('details.fold', {}, h('summary', {}, T(['কীভাবে লিখলে সবচেয়ে ভালো হয়', 'How to write it'])), h('div', {}, [['কথা: "মিতু: দাদু, দেখো!"', 'Lines: "Mitu: Grandpa, look!"'], ['ভাব: "মিতু (কেঁদে): ..." বা (হেসে), (রেগে), (ভয়ে)', 'Mood: "Mitu (crying): ..." or (laughing), (angry)'], ['নতুন দৃশ্য: "দৃশ্য ২: নদীর ঘাট, সন্ধ্যা"', 'New scene: "Scene 2: River, evening"'], ['সাধারণ গল্পও চলে: রহিম হেসে বলল, "..."', 'Plain stories work too: Karim said, "..."'], ['এখানে কোনো AI নেই, তাই কিছু ভুল বুঝতে পারে। storyboard এ ঠিক করে নিন।', 'No AI is used here, so it can misread things. Fix them in the storyboard.']].map((x) => h('p.note', {}, '• ' + T(x)))))];
  };

  /* ---------- storyboard ---------- */
  function board(kit) {
    const { h, fill, T, toast } = kit, past = [], frame = new Map(), made = new Map(); let voice = true, busy = false, closed = false;
    const opt = (L, v) => L.map(([k, n]) => h('option', { value: k, selected: k === v }, n)), pick = (label, L, v, set, o = {}) => h('select', { 'aria-label': T(label), title: T(label), onchange: (e) => set(e.target.value), ...o }, opt(L, v));
    const names = (o) => Object.entries(o).map(([k, v]) => [k, T(v.n || v)]), btn = (icon, label, on, o = {}) => h('button.ghost', { title: T(label), 'aria-label': T(label), onclick: on, ...o }, icon);
    const PLACES = B3.ENVS.map((e) => [e.id, T(e.n)]), TIMES = names(B3.TIMES), SKIES = names(B3.WEATHERS), ACTS = [['', T(['কাজ: কিছু না', 'Action: none'])], ...S.ACTS.map((k) => [k, T(B3.ACTIONS[k].n)])], FACES = [['', T(['ভাব: স্বাভাবিক', 'Mood: plain'])], ...Object.entries(B3.FACES).map(([k, f]) => [k, f.i + ' ' + T(f.n)])];
    // সব বদল এই পথে: ভুল হলে কিছু বদলায় না, কারণ দেখায়
    const run = (cmds, draw = 'all') => { const r = S.run(plan, cmds); if (r.errors.length) toast(r.errors[0].msg, 4000); if (r.errors.length === [].concat(cmds).length) { if (draw) all(); return r; } past.push(plan); if (past.length > 60) past.shift(); plan = r.plan; edited = true; keep(); if (draw === 'all') all(); else if (draw) one(draw); else foot(); return r; };
    const char = (id) => plan.cast.find((c) => c.id === id), aspect = () => kit.P.aspect, size = () => { const [a, b] = B3.ASPECTS[aspect()] || [16, 9]; return a >= b ? [320, Math.round(320 * b / a)] : [Math.round(300 * a / b), 300]; };
    const typeSel = (v, set) => { const G = [[['⭐ আমার চরিত্র', '⭐ My characters'], S.mine().map((c) => [c.id, c.name])], [['সাধারণ মানুষ', 'Everyday people'], B3.CHAR_PRESETS.filter((c) => !c.story)], ...B3.PACKS.map((k) => [k.n, B3.CHAR_PRESETS.filter((c) => c.story === k.id)]), [['ঠাকুরমার ঝুলি', 'Thakurmar Jhuli'], B3.CHAR_PRESETS.filter((c) => c.story && !B3.PACKS.some((k) => k.id === c.story))]]; return h('select', { 'aria-label': T(['কোন চরিত্র', 'Which character']), onchange: (e) => set(e.target.value) }, G.filter((g) => g[1].length).map(([n, L]) => h('optgroup', { label: T(n) }, opt(L.map((c) => (Array.isArray(c) ? c : [c.id, T(c.n)])), v)))); };
    // আপলোড করা মডেল তৈরি না থাকলে আগে আনা, তারপর ছবি; নইলে খালি পুতুলের ছবিটাই জমে থাকে
    const wait = new Set(), ready = (type) => { if (!/^up:/.test(type)) return 1; const id = type.slice(3); if (B3.media(id)) return 1; if (!wait.has(id)) { wait.add(id); B3.loadMedia(id).then((m) => m && !closed && !busy && all()); } return 0; };
    const face = (type) => kit.pic('sbc-' + type + ready(type), () => { const m = S.mine().find((c) => c.id === type), c = B3.CHAR_PRESETS.find((q) => q.id === type); return kit.objPic(m && m.p.src ? B3.buildUploaded(m.p) : B3.buildCharacter({ ...B3.CHAR_DEF, ...(m || c).p }), true); });
    const castBox = h('div.sb-cast'), list = h('div.sb-list'), bar = h('div.sb-foot'), rows = new Map();

    const drawCast = () => fill(castBox, plan.cast.map((c) => h('div.sb-who', {}, face(c.type), h('div', {}, h('input', { value: c.name, maxLength: S.MAX.name, 'aria-label': T(['নাম', 'Name']), onchange: (e) => run({ op: 'cast.set', id: c.id, name: e.target.value }) }), typeSel(c.type, (v) => run({ op: 'cast.set', id: c.id, type: v }))), btn('✕', ['গল্প থেকে বাদ দিন', 'Remove from story'], () => { if (confirm(T([`"${c.name}" আর তার সব কথা বাদ যাবে। ঠিক আছে?`, `Remove "${c.name}" and all their lines?`]))) run({ op: 'cast.drop', id: c.id }); }))), h('button', { onclick: () => run({ op: 'cast.add', name: T(['নতুন জন', 'New person']), type: 'boy' }) }, T(['+ চরিত্র', '+ Character'])));

    const beatRow = (s, b, i) => {
      const set = (o, draw = s.id) => run({ op: 'beat.set', scene: s.id, id: b.id, ...o }, draw), nar = b.nar || !b.who, cast = plan.cast.map((c) => [c.id, c.name]);
      return h('div.sb-beat', {}, h('div.sb-line', {}, pick(['কে বলবে', 'Who speaks'], [['', '📖 ' + T(S.NARRATOR)], ...cast], nar ? '' : b.who, (v) => set(v ? { who: v, nar: false } : { nar: true })), btn('↑', ['উপরে', 'Up'], () => run({ op: 'beat.move', scene: s.id, id: b.id, at: i - 1 }, s.id), { disabled: !i }), btn('↓', ['নিচে', 'Down'], () => run({ op: 'beat.move', scene: s.id, id: b.id, at: i + 1 }, s.id), { disabled: i === s.beats.length - 1 }), btn('✕', ['এই ধাপ মুছুন', 'Delete this step'], () => run({ op: 'beat.drop', scene: s.id, id: b.id }, s.id))),
        h('textarea', { rows: 2, value: b.say, maxLength: S.MAX.say, placeholder: T(['কী বলবে (খালি থাকলে শুধু কাজ করবে)', 'What they say (empty = action only)']), 'aria-label': T(['কথা', 'Line']), onchange: (e) => { set({ say: e.target.value }, ''); shot(s.id); } }),
        h('div.sb-line', {}, nar && pick(['এই সময় কে কাজ করবে', 'Who acts'], [['', T(['কেউ না', 'Nobody'])], ...cast], b.who, (v) => set({ who: v, nar: true })), pick(['কাজ', 'Action'], ACTS, b.do, (v) => set({ do: v }), { disabled: !b.who }), pick(['মুখের ভাব', 'Mood'], FACES, b.face, (v) => set({ face: v }), { disabled: !b.who })),
        h('details.fold', { open: !!frame.get('o' + b.id), ontoggle: (e) => frame.set('o' + b.id, e.target.open) }, h('summary', {}, T(['আরও', 'More'])), h('div', {}, h('input', { value: b.en, maxLength: S.MAX.say, placeholder: T(['ইংরেজি সাবটাইটেল', 'English subtitle']), 'aria-label': T(['ইংরেজি সাবটাইটেল', 'English subtitle']), onchange: (e) => set({ en: e.target.value }, '') }), h('div.sb-line', {}, pick(['আসা-যাওয়া', 'Moves'], names(S.MOVES), b.move, (v) => set({ move: v }), { disabled: !b.who }), pick(['ক্যামেরা', 'Camera'], Object.entries(S.SHOTS).map(([k, n]) => [k, '🎥 ' + T(n)]), b.shot, (v) => set({ shot: v })), pick(['শব্দ', 'Sound'], [['', T(['শব্দ নেই', 'No sound'])], ...names(B3.SFX)], b.sfx, (v) => set({ sfx: v }))))));
    };
    // ছবি: চাপলে ওই দৃশ্যের পরের মুহূর্ত
    const picture = (s) => {
      const d = S.build(plan, { only: s.id, aspect: aspect() })[0], n = Math.max(1, Math.min(6, s.beats.length)), k = (frame.get(s.id) || 0) % n, tm = Math.min(d.dur - 0.05, d.dur * (k + 0.55) / n), [w, hh] = size(), key = 'sb-' + [w, hh, tm.toFixed(2), JSON.stringify([s, plan.cast, plan.cast.map((c) => ready(c.type)), plan.scenes.indexOf(s) ? 1 : 0])].join('|');
      return h('button.sb-pic', { title: T(['চাপলে পরের মুহূর্ত', 'Click for the next moment']), 'aria-label': T(['পরের মুহূর্ত দেখুন', 'Show the next moment']), onclick: () => { frame.set(s.id, k + 1); shot(s.id); } }, kit.pic(key, () => { const p = B3.normalize({ ...B3.newProject(), scenes: [d] }); return kit.scenePic(p.scenes[0], tm, w, hh); }), h('span', {}, `${B3.num(k + 1)}/${B3.num(n)} · ${secs(T, d.dur)}`));
    };
    const shot = (id) => { const s = plan.scenes.find((x) => x.id === id), r = rows.get(id); if (s && r) r.querySelector('.sb-pic').replaceWith(picture(s)); };
    const sceneRow = (s) => {
      const i = plan.scenes.indexOf(s), set = (o) => run({ op: 'scene.set', id: s.id, ...o }, s.id), talk = new Set(s.beats.map((b) => b.who)), last = s.beats.filter((b) => b.who && !b.nar).pop();
      return h('section.sb-scene', {}, h('div.sb-left', {}, h('div.sb-line', {}, h('b', {}, T([`দৃশ্য ${B3.num(i + 1)}`, `Scene ${i + 1}`])), btn('↑', ['আগে নিন', 'Move earlier'], () => run({ op: 'scene.move', id: s.id, at: i - 1 }), { disabled: !i }), btn('↓', ['পরে নিন', 'Move later'], () => run({ op: 'scene.move', id: s.id, at: i + 1 }), { disabled: i === plan.scenes.length - 1 }), btn('✕', ['দৃশ্য মুছুন', 'Delete scene'], () => run({ op: 'scene.drop', id: s.id }))), picture(s), pick(['জায়গা', 'Place'], PLACES, s.place, (v) => set({ place: v })), h('div.sb-line', {}, pick(['সময়', 'Time of day'], TIMES, s.time, (v) => set({ time: v })), pick(['আবহাওয়া', 'Weather'], SKIES, s.weather, (v) => set({ weather: v }))),
        h('input', { value: s.caption, maxLength: 80, placeholder: T(['পর্দায় বড় লেখা (না দিলেও চলে)', 'Big title on screen (optional)']), 'aria-label': T(['পর্দায় বড় লেখা', 'Title on screen']), onchange: (e) => { run({ op: 'scene.set', id: s.id, caption: e.target.value }, ''); shot(s.id); } })),
        h('div.sb-right', {}, h('div.chips', {}, plan.cast.map((c) => { const on = S.people(s).includes(c.id); return h('button' + (on ? '.on' : ''), { 'aria-pressed': String(on), title: talk.has(c.id) ? T(['এই দৃশ্যে তার কথা বা কাজ আছে', 'Has a line or action here']) : '', disabled: talk.has(c.id), onclick: () => set({ cast: on ? s.cast.filter((x) => x !== c.id) : [...s.cast, c.id] }) }, (on ? '✓ ' : '') + c.name); }), s.props.map((id) => h('button.on', { title: T(['জিনিসটা সরান', 'Remove this prop']), onclick: () => set({ props: s.props.filter((x) => x !== id) }) }, T(B3.propDef(id).n) + ' ✕'))),
          s.beats.map((b, k) => beatRow(s, b, k)), h('div.sb-line', {}, h('button', { onclick: () => { const P = S.people(s), who = P.find((x) => last && x !== last.who) || P[0] || (plan.cast[0] || {}).id || ''; run({ op: 'beat.add', scene: s.id, who, do: who ? 'talk' : '' }, s.id); } }, T(['+ কথা বা কাজ', '+ Line or action'])))));
    };
    const one = (id) => { const s = plan.scenes.find((x) => x.id === id), r = rows.get(id); if (!s || !r) return all(); const n = sceneRow(s); r.replaceWith(n); rows.set(id, n); foot(); };
    const drawList = () => { const y = d.scrollTop; rows.clear(); fill(list, plan.scenes.map((s) => { const r = sceneRow(s); rows.set(s.id, r); return r; }), h('button', { onclick: () => { const l = plan.scenes[plan.scenes.length - 1]; run({ op: 'scene.add', place: l ? l.place : 'village', time: l ? l.time : 'noon', cast: l ? S.people(l).slice(0, 3) : plan.cast.slice(0, 2).map((c) => c.id) }); } }, T(['+ নতুন দৃশ্য', '+ New scene']))); d.scrollTop = y; };
    const foot = () => { if (busy) return; const n = plan.scenes.length; fill(bar, h('span', {}, T([`${B3.num(n)}টা দৃশ্য, মোট প্রায় ${secs(T, n ? S.total(plan) : 0)}`, `${n} scenes, about ${secs(T, n ? S.total(plan) : 0)}`])), h('label', {}, h('input', { type: 'checkbox', checked: voice, onchange: (e) => { voice = e.target.checked; } }), T(['কণ্ঠও বানাও', 'Make voices too'])), h('div.sp'), btn('↶', ['আগের অবস্থা', 'Undo'], () => { plan = past.pop(); keep(); all(); }, { disabled: !past.length }), h('button', { onclick: () => d.close() }, T(['বন্ধ করুন', 'Close'])), h('button', { disabled: !n, onclick: () => apply(true) }, T(['নতুন ভিডিও হিসেবে', 'As a new video'])), h('button.red', { disabled: !n, onclick: () => apply(false) }, T(['✓ এই ভিডিওর শেষে বসান', '✓ Add to this video']))); };
    const all = () => { drawCast(); drawList(); foot(); };

    // আগে কণ্ঠ, তারপর আসল কণ্ঠের সময় ধরে দৃশ্য; মাঝপথে থামলে যা তৈরি হয়েছে তা মনে থাকে
    async function apply(fresh) {
      if (fresh && !confirm(T(['এখনকার ভিডিওর দৃশ্যগুলোর জায়গায় এগুলো বসবে (Undo দিলে ফিরবে)। ঠিক আছে?', 'This replaces the scenes in the current video (Undo brings them back). Continue?']))) return;
      const p = plan, ready = {}; if (voice) {
        busy = true; d.classList.add('busy'); const msg = h('span'), show = (s) => { msg.textContent = s; }; let stop = false; fill(bar, msg, h('div.sp'), h('button', { onclick: () => { stop = true; } }, T(['থামান', 'Stop']))); const L = S.build(p, { aspect: aspect() }).flatMap((q) => q.objs.flatMap((o) => (o.says || []).map((c) => [q, o, c])));
        try {
          for (let i = 0; i < L.length; i++) { const [q, o, c] = L[i], key = [c.beat, c.text, o.type].join('|'), at = `${B3.num(i + 1)}/${B3.num(L.length)}`; if (!made.has(key)) { show(T([`কণ্ঠ তৈরি হচ্ছে ${at}`, `Making voice ${at}`])); await B3.TTS.voiceClip(o, c, q, (k, v) => show(k === 'load' ? T([`প্রথমবার কণ্ঠ নামছে ${B3.num(Math.round(v * 100))}%`, `Downloading the voice ${Math.round(v * 100)}%`]) : T([`কণ্ঠ তৈরি হচ্ছে ${at}`, `Making voice ${at}`]))); made.set(key, { dur: c.dur, src: c.src, vfx: c.vfx, tts: c.tts }); } if (stop || closed) break; ready[c.beat] = made.get(key); }
        } catch (e) { console.error(e); kit.ttsErr(e); stop = true; } busy = false; d.classList.remove('busy'); if (closed) return; if (stop) return foot();
      }
      const scenes = S.build(p, { aspect: aspect(), made: ready }); scenes.forEach((q) => q.objs.forEach((o) => (o.says || []).forEach((c) => { delete c.beat; }))); kit.addScenes(scenes, { fresh, name: p.title, music: p.music ? 'm:' + p.music : '' }); d.close(); toast(fresh ? ['গল্পের ভিডিও তৈরি। প্লে চাপুন!', 'Your story is ready. Press play!'] : [`${B3.num(scenes.length)}টা দৃশ্য ভিডিওর শেষে বসেছে। প্লে চাপুন!`, `${scenes.length} scenes added at the end. Press play!`], 5000);
    }
    const d = kit.dlg(h('div.sb-top', {}, h('h2', {}, 'Storyboard'), h('input', { value: plan.title, maxLength: S.MAX.title, 'aria-label': T(['গল্পের নাম', 'Story title']), onchange: (e) => run({ op: 'plan.set', title: e.target.value }, '') }), pick(['আবহ সঙ্গীত', 'Background music'], [['', T(['গান নেই', 'No music'])], ...names(B3.MUSIC).map(([k, n]) => [k, '🎵 ' + n])], plan.music, (v) => run({ op: 'plan.set', music: v }, ''))), castBox, list, bar);
    d.classList.add('board'); d.addEventListener('close', () => { closed = true; kit.redraw(); }); all();
  }
})(window.B3);
