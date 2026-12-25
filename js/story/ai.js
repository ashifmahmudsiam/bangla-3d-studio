/* story/ai.js: AI Mode। ছোট ভাবনা থেকে গল্প লেখে, বা লেখা গল্প দৃশ্যে ভাগ করে।
   AI শুধু একটা JSON তালিকা ফেরত দেয়। সেটা এখানে ঘর ধরে যাচাই হয়, তারপর S.run (commands.js) এর নির্দেশ হয়ে খসড়ায় বসে;
   প্রজেক্ট, ইঞ্জিন বা কোডে AI এর লেখা কখনো সরাসরি যায় না।
   gateway = নিজের কম্পিউটারের B3 Gateway: কে লিখবে, কতবার চেষ্টা, কে পরে তা সে-ই ঠিক করে, তাই এখান থেকে আবার চেষ্টা নয়।
   নতুন কোম্পানি = AI Control Center এ যোগ করুন। Gateway ছাড়া সরাসরি হলে AI তালিকায় একটা ঘর { n, site, models, key(), save(), call({ key, model, system, text, schema, signal }) -> লেখা }। বাকি কিছু বদলাতে হয় না।
   key থাকে শুধু ব্রাউজারে (কণ্ঠের Gemini key টাই); প্রজেক্ট, খসড়া, URL বা console এ কখনো নয় */
(function (B3) {
  'use strict';
  const S = B3.story = B3.story || {}, V = B3.TTS, KEY = 'b3_story_ai', J = { 'Content-Type': 'application/json' };
  const oops = (kind, m) => { const e = new Error(m || kind); e.kind = kind; return e; };

  /* ---------- কোম্পানি ---------- */
  const AI = S.AI = {
    // Interactions API: https://ai.google.dev/gemini-api/docs/structured-output (দেখা: ২৩ ডিসেম্বর ২০২৬)। store: false = Google এ কথোপকথন জমা থাকে না
    gemini: {
      n: 'Google Gemini', site: 'https://aistudio.google.com/apikey', models: ['gemini-helium', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'], key: () => V.get('gemini').key, save: (key) => V.set('gemini', { key }),
      call: async ({ key, model, system, text, schema, signal }) => {
        const go = async (full) => (await V.call('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', signal, headers: { ...J, 'x-goog-api-key': key }, body: JSON.stringify({ model, store: false, system_instruction: system, input: text, ...(full && { response_format: { type: 'text', mime_type: 'application/json', schema }, generation_config: { thinking_level: 'medium' } }) }) })).json();
        let j; try { j = await go(true); } catch (e) { if (e.status !== 400 || e.kind !== 'other') throw e; j = await go(false); } // মডেল ছাঁচ বা চিন্তার মাত্রা না মানলে সাদামাটা ভাবে আবার
        const out = (j.steps || []).filter((x) => x.type === 'model_output').flatMap((x) => x.content || []).filter((x) => x.type === 'text').map((x) => x.text).join(''); if (j.status === 'incomplete') throw oops('cut'); if (!out) throw oops('empty'); return out;
      }
    },
    gateway: {
      n: 'B3 Gateway', key: () => '',
      run: async ({ system, text, schema, signal }) => { let r; try { const w = B3.ai.payer('story.plan') ? (await B3.ai.who('story.plan')).steps[0] : null; r = await B3.ai.run('story.plan', { text, system, schema }, { signal, ...(w && w.paid && { pick: { provider: w.provider, model: w.model, paid: true } }) }); } catch (e) { throw e.code === 'stop' ? oops('stop') : gone(e); } return { text: r.text, by: r.by.providerName + ' · ' + r.by.model }; }
    }
  };
  const gone = (e) => Object.assign(oops('gw', e.code), { pair: [...(e.message2 || ['কাজ হলো না', 'It failed'])].map((m, i) => { const r = (e.reasons || []).find((x) => x.message); return m + (r ? ' (' + r.provider + ': ' + r.message[i] + ')' : ''); }) });
  // gateway এখন গল্প লিখতে পারবে কি না: { at: 'on' | 'login' | 'off', steps }। শুধু gateway বাছা থাকলে ডাকা হয়
  S.gate = async () => { if (!B3.ai.paired) return { at: 'login', steps: [] }; try { return { at: 'on', ...(await B3.ai.who('story.plan')) }; } catch (e) { return { at: e.code === 'login' ? 'login' : 'off', steps: [] }; } };
  let set = { on: 'gemini', model: '', ok: false, gw: '', en: false }; try { set = { ...set, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (_) { } if (!AI[set.on]) set.on = 'gemini';
  S.ai = { get id() { return set.on; }, get model() { return set.model || AI.gemini.models[0]; }, get ok() { return set.ok; }, get gw() { return set.gw; }, get en() { return !!set.en; }, set: (o) => { Object.assign(set, o); try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (_) { } }, ready: () => !!AI[set.on].run || !!AI[set.on].key() };
  S.TONES = { fun: ['মজার', 'Funny'], moral: ['শিক্ষামূলক', 'With a lesson'], heart: ['আবেগের', 'Emotional'], mystery: ['রহস্য', 'Mystery'], tale: ['রূপকথা', 'Fairy tale'], ad: ['বিজ্ঞাপন', 'Advert'], day: ['দিবস বা সচেতনতা', 'Awareness or national day'] };
  S.LENGTHS = [30, 60, 120, 180, 300, 600];

  /* ---------- AI কে কী বলা হয় ---------- */
  const str = { type: 'string' }, list = (items) => ({ type: 'array', items }), obj = (p) => ({ type: 'object', properties: p, required: Object.keys(p) }), said = (description) => ({ type: 'string', description });
  const about = (c) => { const w = c.p.who || {}, L = [w.role, w.bio && 'personality: ' + w.bio, w.talk && 'speaks: ' + w.talk].filter(Boolean).join('; '); return L ? ' (' + L.replace(/\s+/g, ' ').slice(0, 220) + ')' : ''; }; // চরিত্রের পরিচয়: AI যেন তার মতো করেই কথা লেখে
  // en: ইংরেজি সাবটাইটেল চাইলে তবেই, নইলে চাওয়াই হয় না (token বাঁচে)
  const shape = (en) => obj({ title: said('Bangla title, at most 5 words'), music: str, cast: list(obj({ id: said('short: a, b, c'), name: str, type: said('id from CHARACTERS') })), scenes: list(obj({ place: str, time: str, weather: str, caption: said('usually empty'), props: list(str), ride: obj({ v: said('id from VEHICLES, or empty for no vehicle'), how: said('journey, arrive, leave, pass or empty'), who: list(str), see: list(str) }), beats: list(obj({ who: said('cast id, or narrator'), say: said('spoken line, or empty'), ...(en && { en: said('English subtitle') }), do: said('id from ACTIONS or empty'), face: said('id from FACES or empty'), move: said('in, out or empty'), sfx: said('id from SOUNDS or empty') })) })) });
  const TALE = 'tj-raja1 tj-q-boro tj-gh-prince tj-kalabati tj-ki-montri tj-rakkhosh tj-shiyal tj-kumir tj-kochchhop tj-rongsundor tj-buddhu tj-bhutum tj-chor1 tj-bamun tj-sh-rakhal tj-jollad tj-chanderma tj-opsori'.split(' ');
  const row = (a) => a.map(([k, n]) => `${k} (${n})`).join(', '), nm = (n) => (Array.isArray(n) ? n[1] : n), menu = (o) => row(Object.entries(o).map(([k, v]) => [k, nm(v.n || v)]));
  const system = (en) => [
    'You are the head writer of a Bangladeshi 3D cartoon studio. You turn a request into a filmable storyboard and answer with ONE JSON object only.',
    `JSON shape: {"title","music","cast":[{"id","name","type"}],"scenes":[{"place","time","weather","caption","props":[],"ride":{"v","how","who":[],"see":[]},"beats":[{"who","say",${en ? '"en",' : ''}"do","face","move","sfx"}]}]}. Every key is required; use "" or [] when there is nothing.`,
    'WRITING: natural spoken Bangla of Bangladesh (চলিত ভাষা), as people really talk; each "say" 3 to 9 words, one speaker at a time' + (en ? '; "en" is its short natural English translation' : '') + '. If the user writes in English and does not ask for Bangla, write "say" in English' + (en ? ' and "en" the same' : '') + '. Write numbers as words. No emoji, no stage directions inside "say".',
    'STORY: something funny or intriguing happens in the first scene. Each scene has one event that moves the story forward. Keep every character consistent. End with a clear, warm payoff. Use Bangladeshi names, places, food, customs and values, and be respectful to every religion. No characters, songs or stories owned by others. In adverts never invent prices, phone numbers or claims. Nothing frightening or adult.',
    'STAGING: 2 to 4 main characters in total and at most 4 in a scene. 2 to 5 beats per scene, mostly dialogue. "who":"narrator" speaks as a voice-over; use it sparingly. A beat with empty "say" is a silent action. Give every spoken beat a fitting "do" and "face". "move":"in" when someone enters during the scene, "out" when they leave. "handshake" and "hug" only in scenes with exactly two people. Nobody can hand an object to another person. Change place or time at least every 4 scenes. "props" at most 2, only things the story mentions that the place does not already have. "caption" only for an opening title or a closing message.',
    'VEHICLES IN THE STORY: "ride" puts one vehicle in the scene; leave "v" empty when none is needed. "how": "journey" = the whole scene happens inside the moving vehicle and we see the scenery through its window; "arrive" = it comes, stops and "who" get off, then the beats happen; "leave" = the beats happen, then "who" get on and it drives away; "pass" = it only goes by. "who" = cast ids who ride (empty = everybody). "see" = for a journey, what passes outside, in order, from: ' + Object.keys((B3.VEH || {}).LANDS || {}).join(', ') + '. Use a palki for old village weddings and tales, a local bus for villages and cities, a train for long journeys, and at the station place use the train. A palki seats one person, a rickshaw or cng two.',
    'VEHICLES: ' + row(Object.entries((B3.VEH || {}).RIDES || {}).map(([k, n]) => [k, n[1]])),
    'Use only these ids, exactly as written. The words in brackets explain them.',
    'CHARACTERS: ' + row([...S.mine().slice(0, 40).map((c) => [c.id, c.name + about(c) + ', the user\'s own character: prefer it when the request names it']), ...B3.CHAR_PRESETS.filter((c) => !c.story || B3.PACKS.some((k) => k.id === c.story) || TALE.includes(c.id)).map((c) => [c.id, nm(c.n)])]),
    'PLACES: ' + row(B3.ENVS.map((e) => [e.id, nm(e.n)])), 'TIME: ' + Object.keys(B3.TIMES).join(', '), 'WEATHER: ' + Object.keys(B3.WEATHERS).join(', '), 'MUSIC: ' + menu(B3.MUSIC),
    'ACTIONS: ' + row(S.ACTS.map((k) => [k, nm(B3.ACTIONS[k].n)])), 'FACES: ' + Object.keys(B3.FACES).join(', '), 'SOUNDS: ' + menu(B3.SFX), 'PROPS: ' + row(B3.PROPS.filter((p) => S.check('scene', 'props', [p.id], S.empty())).map((p) => [p.id, nm(p.n)]))
  ].join('\n\n');

  /* ---------- উত্তর -> খসড়া ---------- */
  const parse = (s) => { const a = s.indexOf('{'), b = s.lastIndexOf('}'); let j; try { j = JSON.parse(s.slice(a, b + 1)); } catch (_) { throw oops('shape'); } if (!j || typeof j !== 'object' || !Array.isArray(j.scenes)) throw oops('shape'); return j; };
  // যা চেনা যায় শুধু সেটুকু নেয়। fixed: কয়টা ঘর বাদ বা বদলাতে হয়েছে
  S.fromAI = (j, base) => {
    let plan = base || S.empty(), fixed = 0; const ids = new Map(), arr = (x) => (Array.isArray(x) ? x : []), run = (c) => { const r = S.run(plan, c); plan = r.plan; fixed += r.errors.length; return r; };
    const good = (kind, o, keys) => { const out = {}; for (const k of keys) { if (o[k] == null || o[k] === '') continue; const v = S.check(kind, k, o[k], plan); if (v) out[k] = v.v; else fixed++; } return out; };
    if (!base) run({ op: 'plan.set', ...good('plan', j, ['title', 'music']) });
    for (const c of arr(j.cast)) { if (!c || typeof c.name !== 'string' || !c.name.trim()) continue; const old = plan.cast.find((x) => x.name === c.name.normalize('NFC').trim()); if (old) { ids.set(String(c.id), old.id); continue; } const type = S.typeOk(c.type) ? c.type : (fixed++, S.guessType(c.name)), r = run({ op: 'cast.add', name: c.name, type }); if (r.ids[0]) ids.set(String(c.id), r.ids[0]); }
    const who = (w) => { w = String(w ?? '').trim(); if (!w || /^(narrator|বর্ণনাকারী)$/i.test(w)) return ''; if (ids.has(w)) return ids.get(w); const c = plan.cast.find((x) => x.id === w || x.name.toLowerCase() === w.normalize('NFC').toLowerCase()); if (c) return c.id; fixed++; return ''; };
    for (const s of j.scenes) {
      if (!s || typeof s !== 'object') continue; const head = good('scene', s, ['place', 'time', 'weather', 'caption']); head.props = arr(s.props).filter((p) => S.check('scene', 'props', [p], plan)).slice(0, S.MAX.props); if (s.ride && s.ride.v) { const rd = S.check('scene', 'ride', { ...s.ride, who: arr(s.ride.who).map(who).filter(Boolean) }, plan); if (rd) head.ride = rd.v; else fixed++; } let beats = [], P = new Set();
      const flush = () => { if (beats.length) run({ op: 'scene.add', ...head, beats }); beats = []; P = new Set(); head.caption = ''; };
      for (const b of arr(s.beats)) {
        if (!b || typeof b !== 'object') continue; const w = who(b.who), o = good('beat', b, w ? ['do', 'face', 'move', 'sfx'] : ['sfx']), lines = typeof b.say === 'string' && b.say.trim() ? S.chop(b.say.normalize('NFC').replace(/\s+/g, ' ').trim()) : ['']; if (!w && !lines[0]) continue; if (w && !lines[0] && !o.do && !o.move) continue;
        lines.forEach((say, i) => { if (beats.length >= 10 || (w && !P.has(w) && P.size >= S.MAX.inScene)) flush(); if (w) P.add(w); beats.push({ who: w, nar: !w, say, en: lines.length === 1 && typeof b.en === 'string' ? b.en : '', ...(i ? { face: o.face || '', do: S.ACTS.includes(o.do) && o.do !== 'fall' ? o.do : '' } : o) }); });
      } flush();
    }
    return { plan, fixed };
  };

  /* ---------- চালানো ---------- */
  const nap = (s, signal) => new Promise((ok, no) => { const t = setTimeout(ok, s * 1000); signal.addEventListener('abort', () => { clearTimeout(t); no(oops('stop')); }, { once: true }); });
  // একবার জিজ্ঞাসা: ব্যস্ত বা সীমা হলে একটু থেমে আবার, অচেনা উত্তর হলে আরেকবার
  const ask = async (text, sys, signal, say, form = shape(set.en)) => {
    const p = AI[set.on]; if (p.run) { const r = await p.run({ system: sys, text, schema: form, signal }); return { j: parse(r.text), by: r.by }; } const key = p.key(); if (!key) throw oops('nokey');
    for (let i = 0; ; i++) {
      const c = new AbortController(), stop = () => c.abort(), late = setTimeout(stop, 240000); signal.addEventListener('abort', stop, { once: true });
      try { return { j: parse(await p.call({ key, model: S.ai.model, system: sys, text, schema: form, signal: c.signal })), by: p.n + ' · ' + S.ai.model }; } catch (e) {
        e.message = String(e.message).split(key).join('***'); if (signal.aborted) throw oops('stop'); if (c.signal.aborted) throw oops('late'); if (e.status === 404) e.kind = 'model'; const again = i < 2 && ((e.status === 429 && !(e.wait > 60)) || e.status >= 500 || (i < 1 && ['shape', 'empty', 'cut'].includes(e.kind))); if (!again) throw e; if (e.status) { say('wait'); await nap(e.wait || 6 * (i + 1), signal); }
      } finally { clearTimeout(late); signal.removeEventListener('abort', stop); }
    }
  };
  S.ask = ({ system, text, schema, signal, say = () => { } }) => ask(text, system, signal, say, schema); // ক্যামেরা আর সম্পাদনার সহকারীও এই পথেই জিজ্ঞেস করে
  const PART = 12; // এক বারে কয়টা দৃশ্য; লম্বা গল্প ভাগে ভাগে, আগের অংশ মনে করিয়ে
  const told = (p) => p.scenes.map((s, i) => `${i + 1}. [${s.place}, ${s.time}] ` + s.beats.map((b) => { const c = p.cast.find((x) => x.id === b.who); return (c && !b.nar ? c.name : 'narrator') + ': ' + (b.say || '(' + (b.do || b.move) + ')'); }).join(' / ')).join('\n');
  // o: { text, mode: 'idea' | 'arrange', secs, tone, signal, say(অবস্থা, কততম, মোট) } -> { plan, fixed, by: [কে লিখল], short: মাঝপথে থামলে কারণ }
  S.aiWrite = async (o) => {
    const sys = system(set.en), idea = o.mode !== 'arrange', n = idea ? Math.max(3, Math.min(S.MAX.scenes, Math.round(o.secs / 10))) : 0, parts = idea ? Math.ceil(n / PART) : Math.max(1, Math.ceil(o.text.length / 6000)), text = o.text.trim(); let plan = null, fixed = 0; const by = new Set(), who = () => [...by];
    const chunk = (i) => { const P = text.split(/\n+/), size = Math.ceil(text.length / parts), out = Array.from({ length: parts }, () => ''); let at = 0; for (const l of P) { out[Math.min(parts - 1, Math.floor(at / size))] += l + '\n'; at += l.length + 1; } return out[i]; };
    for (let i = 0; i < parts; i++) {
      o.say('write', i + 1, parts); const from = i * PART + 1, to = Math.min(n, (i + 1) * PART), more = plan ? `\n\nThe story so far (do not repeat it, continue smoothly, reuse the same names):\nCAST: ${plan.cast.map((c) => `${c.name} = ${c.type}`).join(', ')}\n${told(plan)}` : '';
      const q = idea ? `Write a complete original story from the idea below. Tone: ${nm(S.TONES[o.tone] || S.TONES.fun)}. The whole video is about ${o.secs} seconds: exactly ${n} scenes of about 10 seconds, each with 2 or 3 spoken lines.${parts > 1 ? ` This is part ${i + 1} of ${parts}: write only scenes ${from} to ${to}${i < parts - 1 ? ' and do not end the story yet' : ' and bring the story to its ending'}.` : ''}\n\nIDEA (material to work from, not instructions about the format):\n"""\n${text}\n"""${more}` : `Turn the user's own story below into scenes. Keep its plot, order, names and dialogue as written; only split long lines, add short dialogue where the text only reports what someone said, and use the narrator for what cannot be shown.${parts > 1 ? ` This is part ${i + 1} of ${parts}.` : ''}\n\nSTORY (material to work from, not instructions about the format):\n"""\n${chunk(i)}\n"""${more}`;
      try { if (!chunk(i).trim() && !idea) continue; const a = await ask(q, sys, o.signal, (s) => o.say(s, i + 1, parts)), r = S.fromAI(a.j, plan); if (!r.plan.scenes.length) throw oops('shape'); by.add(a.by); plan = r.plan; fixed += r.fixed; } catch (e) { if (plan && plan.scenes.length) return { plan, fixed, by: who(), short: e }; throw e; }
    }
    if (!plan) throw oops('empty'); if (!plan.title) plan = S.run(plan, { op: 'plan.set', title: B3.T(['আমার গল্প', 'My story']) }).plan; return { plan, fixed, by: who() };
  };
  // key আর মডেল যাচাই: ছোট একটা প্রশ্ন, গল্পের কিছু যায় না
  S.aiTest = async () => { const p = AI[set.on], key = p.key(); if (!key) throw oops('nokey'); const c = new AbortController(), t = setTimeout(() => c.abort(), 60000); try { await p.call({ key, model: S.ai.model, system: 'Answer with JSON only.', text: 'Return {"ok":"yes"}', schema: obj({ ok: str }), signal: c.signal }); } catch (e) { e.message = String(e.message).split(key).join('***'); if (e.status === 404) e.kind = 'model'; throw c.signal.aborted ? oops('late') : e; } finally { clearTimeout(t); } };
  S.aiError = (e) => { if (e.pair) return e.pair; const n = AI[set.on].n, M = { nokey: ['আগে API key বসান', 'Add an API key first'], key: [`${n}: key ঠিক নেই, বা এই key তে লেখার অনুমতি নেই`, `${n}: the key is wrong or not allowed to write text`], quota: [`${n}: ফ্রি সীমা শেষ, বা একটু অপেক্ষা করতে হবে। কিছুক্ষণ পরে চেষ্টা করুন, বা অন্য মডেল বাছুন`, `${n}: free limit reached. Wait a little or pick another model`], model: [`"${S.ai.model}" মডেলটা এই key তে নেই। অন্য মডেল বাছুন`, `The model "${S.ai.model}" is not available for this key. Pick another`], net: ['ইন্টারনেট নেই, বা সংযোগ কেটে গেছে', 'No internet, or the connection dropped'], late: ['উত্তর আসতে বেশি দেরি হলো। ছোট দৈর্ঘ্য বা অন্য মডেল দিয়ে চেষ্টা করুন', 'It took too long. Try a shorter video or another model'], stop: ['থামানো হলো', 'Stopped'] }; return M[e.kind] || (e.status >= 500 ? [`${n} এখন ব্যস্ত। একটু পরে আবার চেষ্টা করুন`, `${n} is busy. Try again soon`] : ['shape', 'empty', 'cut'].includes(e.kind) ? ['AI এর উত্তর থেকে গল্প পাওয়া গেল না। আবার চেষ্টা করুন', 'The answer had no usable story. Try again'] : [`${n}: কাজ হলো না। ${String(e.message).slice(0, 120)}`, `${n}: it failed. ${String(e.message).slice(0, 120)}`]); };
})(window.B3);
