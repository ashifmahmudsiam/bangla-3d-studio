/* ai/voice.js: কণ্ঠ B3 Gateway দিয়ে, আর browser এর পুরোনো key gateway তে সরানো।
   কোন কোম্পানি বলবে তা ঠিক হয় AI Control Center এর ক্রমে; সেখানে প্রথমজনই বলে, কখনো অন্যজনে যায় না, যাতে মাঝপথে চরিত্রের গলা না বদলায়।
   কণ্ঠের তালিকা আসে provider এর manifest থেকে, তাই নতুন কোম্পানির জন্য এখানে কিছু বদলাতে হয় না। */
(function (B3) {
  'use strict';
  const V = B3.TTS, P = V.providers, A = B3.aiVoice = {}, call = (...a) => B3.ai.send(...a), nap = (s) => new Promise((ok) => setTimeout(ok, s * 1000)), isBn = (t) => /[\u0980-\u09ff]/.test(t);
  P.gateway = { n: ['Gateway (আপনার AI)', 'Gateway (your AIs)'], cost: 'free', bn: 2, gateway: true, site: '', models: [''], voices: () => [] };
  const bad = (pair, code) => Object.assign(new Error(code || 'gateway'), { kind: 'gw', pair, code });
  const old = (id) => (/^azure-/.test(id) ? 'azure' : id); // gateway এর নাম -> voices.js এর নাম

  // এখন কে বলবে: { at: 'on' | 'login' | 'off', step }। তালিকা মনে রাখা হয়, যাতে পর্দায় কণ্ঠ বাছা যায়
  let last = null; V.gate = async () => {
    if (!B3.ai.paired) return (last = { at: 'login' }); let r; try { r = await B3.ai.who('voice.line'); } catch (e) { return (last = { at: e.code === 'login' ? 'login' : 'off' }); }
    const s = r && r.steps[0], g = V.get('gateway'); if (s) { const list = (g.extra || {})[s.provider] || s.voices || []; if (g.pid !== s.provider || g.model !== s.model || JSON.stringify(g.list) !== JSON.stringify(list)) V.set('gateway', { pid: s.provider, model: s.model, list }); } return (last = { at: 'on', step: s, paid: r.paid });
  };
  // সংলাপে আগে সরাসরি পথে কণ্ঠ বাছা থাকলে সেটাই
  V.pvOf = (id, t) => { const pv = t.pv || {}; return id === 'gateway' ? pv.gateway || pv[old(V.get('gateway').pid || '')] : pv[id]; };
  const WHY = { off: ['Gateway চলছে না। উপরের "AI" বোতামে দেখুন কীভাবে চালাবেন', 'The gateway is not running. Press "AI" at the top to see how'], login: ['আগে "AI" বোতামে গিয়ে gateway এর সাথে জোড়া দিন', 'Connect to the gateway first, from the "AI" button'], none: ['কণ্ঠের জন্য কাউকে চালু করা নেই। "AI" বোতামে গিয়ে একজনকে চালু করুন', 'No voice AI is switched on. Turn one on from the "AI" button'] };
  V.speakGate = async (text, { voice, speed = 1, progress } = {}) => {
    text = String(text); for (let i = 0; ; i++) {
      const { at, step: s } = await V.gate(); if (at !== 'on') throw bad(WHY[at], at); if (!s) throw bad(WHY.none, 'no_route'); const n = s.name || s.provider;
      // মিনিটের সীমা হলে অপেক্ষা করে আবার; তখনো কিছু পাঠানো হয়নি, তাই দুবার খরচ হয় না
      if (s.state === 'resting') { if (i > 4 || s.waitSeconds > 90) throw bad(s.waitSeconds > 90 ? [`${n}: ফ্রি সীমা শেষ, প্রায় ${B3.num(Math.ceil(s.waitSeconds / 60))} মিনিট পরে আবার চেষ্টা করুন`, `${n}: free limit reached, try again in about ${Math.ceil(s.waitSeconds / 60)} min`] : [`${n}: ফ্রি সীমা শেষ, একটু পরে চেষ্টা করুন`, `${n}: free limit reached, try again shortly`], 'limit'); progress && progress('wait', 0); await nap(s.waitSeconds || 1); continue; }
      if (s.state !== 'ready') throw bad((s.message || [s.state, s.state]).map((m) => n + ': ' + m), s.state); if (!voice) throw bad([`${n}: কণ্ঠের নাম দেওয়া নেই। "গান ও শব্দ" এ Gateway খুলে কণ্ঠের id লিখুন`, `${n}: no voice name. Open Gateway in the Audio tab and enter a voice id`], 'voice'); progress && progress('say', 0.3);
      try { const sp = s.speed && speed !== 1 ? B3.clamp(speed, ...s.speed) : 1, r = await B3.ai.run('voice.line', { text, voice, lang: isBn(text) ? 'bn' : 'en', ...(sp !== 1 && { speed: sp }) }, { pick: { provider: s.provider, model: s.model, ...(s.paid && { paid: true }) } }); if (!r.blob || !r.blob.size) throw bad(['কণ্ঠ আসেনি', 'No sound came back'], 'shape'); progress && progress('say', 1); return { blob: r.blob, dur: 3, said: [text] }; }
      catch (e) { if (e.code === 'limit' && i < 4) { await nap(1); continue; } if (e.pair) throw e; if (e.lost) throw bad([`${n}: উত্তরটা মাঝপথে হারিয়ে গেছে, কোটা খরচ হয়ে থাকতে পারে। তাই নিজে আবার পাঠাইনি; চাইলে আবার চাপুন`, `${n}: the answer was lost and may have used quota, so it was not sent again. Press again if you want to`], e.code); const m = e.message2 || [e.message, e.message]; throw bad(e.code === 'off' ? WHY.off : [n + ': ' + m[0], n + ': ' + m[1]], e.code); }
    }
  };

  /* ---------- browser এর key -> gateway ---------- */
  // Free Mode এ চলে এমন তিনটা; বাকিদের দাম নিশ্চিত নয়, তাই তারা Phase 6 পর্যন্ত আগের মতোই
  const CAN = { gemini: () => 'gemini', eleven: () => 'eleven', azure: (s) => 'azure-' + s.region }, moved = {}; let busy = null, note = null;
  A.keys = () => Object.keys(CAN).filter((id) => V.get(id).key);
  // রাখা -> পরীক্ষা -> চালু -> ক্রমে বসানো। কোথাও আটকালে gateway থেকে নতুন key টা মুছে দেয়, browser এরটা যেমন ছিল তেমন
  A.move = async (id, billing) => {
    const s = V.get(id), key = s.key.trim(), pid = CAN[id](s), was = V.active() === id, get = async () => (await call('GET', '/providers')).providers.find((x) => x.id === pid); if (billing !== 'none') throw bad(['Billing বা কার্ড থাকলে, বা জানা না থাকলে, Free Mode এ চলবে না। তাই key সরানো হয়নি', 'With billing on or unknown it cannot run in Free Mode, so the key was not moved'], 'billing');
    if (id === 'azure' && !/^[a-z0-9]{2,30}$/.test(s.region)) throw bad(['Azure এর region ঠিক নেই', 'The Azure region is not valid'], 'region'); let p = await get(); if (!p && id === 'azure') { await call('POST', '/providers', { manifest: B3.aiCenter.azure(s.region, new Date().toISOString().slice(0, 10)) }); p = await get(); } if (!p) throw bad(['এই gateway পুরোনো। বন্ধ করে নতুন করে চালান', 'This gateway is old. Close it and start it again'], 'old');
    const keys = (await call('GET', '/credentials')).credentials, have = key.length >= 16 && keys.find((c) => c.provider === pid && c.last4 === key.slice(-4)); let made = null, cred = have;
    if (have) { if (have.billing !== billing || !have.enabled || ['bad_key', 'payment'].includes(have.status)) await call('PATCH', '/credentials/' + have.id, { billing, enabled: true }); } else cred = made = (await call('POST', '/credentials', { provider: pid, label: p.manifest.name, secret: key, billing })).credential;
    try {
      const v = p.newest.version, L = p.newest.models.filter((m) => m.task === 'voice.line'), m = L.find((x) => x.id === s.model) || L[0]; if (!m) throw bad(['এই provider এ কণ্ঠ নেই', 'This provider has no voice'], 'model');
      const { job } = await call('POST', `/providers/${pid}/test`, { version: v, model: m.id, credential: cred.id }), r = await B3.ai.wait(job.id); if (r.state !== 'done') throw bad(r.message || ['পরীক্ষায় পাস করেনি', 'The test failed'], r.errorCode);
      if (p.activeVersion !== v || !p.enabled) await call('POST', `/providers/${pid}/activate`, { version: v }); const { routes } = await call('GET', '/routes'), of = (t) => routes.find((x) => x.task === t).steps.map((x) => ({ provider: x.provider, model: x.model, ...(x.credential && { credential: x.credential }) })), voice = of('voice.line'), rest = voice.filter((x) => x.provider !== pid || x.model !== m.id), me = { provider: pid, model: m.id }, first = was || !voice.length;
      await call('POST', '/routes/voice.line', { steps: (first ? [me, ...rest] : [...rest, me]).slice(0, 10) }); const write = p.newest.models.find((x) => x.task === 'story.plan'); if (write && !of('story.plan').length) await call('POST', '/routes/story.plan', { steps: [{ provider: pid, model: write.id }] });
      // একই চরিত্র যেন একই গলা পায়: বাছা কণ্ঠ আর অ্যাকাউন্টের তালিকাও সাথে যায় (এগুলো গোপন নয়)
      const g = V.get('gateway'); V.set('gateway', { ...(s.list && s.list.length && { extra: { ...g.extra, [pid]: s.list } }), ...(first && { f: s.f, m: s.m, mine: s.mine }) }); if (was) V.use('gateway'); moved[id] = true; await V.gate(); return first;
    } catch (e) { if (made) await call('DELETE', '/credentials/' + made.id).catch(() => { }); throw e; }
  };
  // মালিক হ্যাঁ বললে তবেই ডাকা হয়। সরাসরি Gemini দিয়ে গল্প চললে সেটাও gateway তে যায়, নইলে গল্প থেমে যেত
  A.wipe = async (id) => { if (!moved[id]) return false; if (V.active() === id) V.use('gateway'); V.set(id, { key: '' }); const S = B3.story && B3.story.ai; if (id === 'gemini' && S && S.id === 'gemini') S.set({ on: 'gateway' }); delete moved[id]; return !V.get(id).key; };

  /* ---------- "গান ও শব্দ" এর ঘর ---------- */
  let open = false, look = false;
  A.box = (k) => {
    const { h, T, redo } = k, on = V.active() === 'gateway', g = V.get('gateway'), s = last && last.step, ok = s && ['ready', 'resting'].includes(s.state), see = () => { if (look) return; look = true; V.gate().then(async (r) => { if (r.at === 'on') r.admin = (await B3.ai.look()).admin; }).catch(() => { }).finally(() => { look = false; redo(); }); }; if ((open || on) && !last) see();
    const list = V.voicesOf('gateway'), pick = (x, n) => list.some((v) => v[2] === x || !v[2]) && k.fld({ t: 'select', n, o: [{ v: '', n: ['চরিত্র অনুযায়ী আলাদা', 'Different per character'] }, ...list.filter((v) => v[2] === x || !v[2]).map((v) => ({ v: v[0], n: [v[1], v[1]] }))] }, g[x] || '', (v) => V.set('gateway', { [x]: v }));
    const st = !last ? ['দেখা হচ্ছে...', 'Checking...'] : last.at !== 'on' ? WHY[last.at] : !s ? WHY.none : [`${s.name || s.provider} · ${s.model}: ${(s.message || [s.state])[0]}`, `${s.name || s.provider} · ${s.model}: ${(s.message || [0, s.state])[1]}`];
    return h('details.tts.gate' + (on ? '.on' : ''), { open: open || on, ontoggle: (e) => { if (e.target.open === (open || on)) return; open = e.target.open; if (open && !last) { see(); redo(); } } }, h('summary', {}, T(P.gateway.n), h('small', {}, on ? T(['চালু', 'On']) : T(['key browser এ থাকে না', 'keys stay out of the browser']))),
      h('p', { role: 'status' }, T(st)), last && B3.aiCenter.payer('voice.line', last.paid, () => { last = null; open = true; redo(); }), s && s.publish !== 'yes' && h('p.note', {}, T(s.publish === 'no' ? ['⚠️ এর ফ্রি শর্তে ভিডিও প্রকাশ বা ব্যবসায় ব্যবহারের অনুমতি নেই।', '⚠️ Its free terms do not allow publishing or commercial use.'] : ['⚠️ ভিডিও প্রকাশের অনুমতি নিশ্চিত নয়, শর্ত পড়ে নিন।', '⚠️ Permission to publish is not confirmed; read its terms.'])), h('p.note', {}, T(['সংলাপের লেখা ওই কোম্পানির কাছে যায়। সব চরিত্র একই কোম্পানির কণ্ঠে বলে।', 'The line text is sent to that company. All characters use the same company.'])),
      s && [pick('f', ['নারী চরিত্রের কণ্ঠ', 'Voice for women']), pick('m', ['পুরুষ চরিত্রের কণ্ঠ', 'Voice for men']), h('label', {}, T(['নিজের কণ্ঠের id (থাকলে)', 'Your own voice id (optional)'])), h('input', { value: g.mine || '', autocomplete: 'off', spellcheck: 'false', onchange: (e) => { V.set('gateway', { mine: e.target.value.trim() }); redo(); } })],
      h('div.chips', { style: { marginTop: '8px' } }, ok && !on && h('button.red', { onclick: () => { V.use('gateway'); redo(); } }, T(['এই কণ্ঠ চালু করুন', 'Use this voice'])), ok && h('button', { onclick: k.hear }, T(['🔊 শুনে দেখুন', '🔊 Hear it'])), h('button', { onclick: () => { last = null; open = true; redo(); } }, T(['আবার দেখুন', 'Check again'])), h('button', { onclick: k.openAI }, 'AI Control Center')), k.result && h('p.ttsres' + (k.result.ok === 1 ? '.good' : k.result.ok === 0 ? '.bad' : ''), { role: 'status' }, T(k.result.n)),
      last && last.admin && mover(k));
  };
  const mover = (k) => {
    const { h, T, redo } = k, L = A.keys(); if (!L.length && !note) return null;
    return h('div.gate-move', {}, h('h4', {}, T(['Browser এর key gateway তে সরান', 'Move browser keys to the gateway'])), note && h('p.ttsres' + (note.ok ? '.good' : '.bad'), { role: 'status' }, T(note.n)), L.length > 0 && h('p.note', {}, T(['Key টা gateway তে তালা দিয়ে রাখা হবে, একটা ছোট কথা বলিয়ে পরীক্ষা হবে, চললে ক্রমে বসবে। Browser থেকে মোছা হবে শুধু আপনি আলাদা করে বললে।', 'The key is locked in the gateway, tested with one short line, then put in the order. It is deleted from the browser only when you say so.'])),
      L.map((id) => {
        if (moved[id]) { let armed = false; return h('div', {}, h('b', {}, T(P[id].n)), h('p.note', {}, T(['Gateway তে আছে আর কাজ করছে। এখন browser থেকে মুছে ফেলাই নিরাপদ। মুছলে সরাসরি পথে এটা আর চলবে না, gateway চালু রাখতে হবে।', 'It is in the gateway and works. Deleting the browser copy is safer. After that the direct way stops working and the gateway must be running.'])), h('button', { onclick: async (e) => { if (!armed) { armed = true; e.target.textContent = T(['সত্যিই মুছবেন? আবার চাপুন', 'Really delete? Press again']); e.target.classList.add('red'); return; } const done = await A.wipe(id); note = done ? { ok: 1, n: [`${T(P[id].n)}: browser থেকে মোছা হয়েছে, key এখন শুধু gateway তে`, `${T(P[id].n)}: deleted from the browser; the key is only in the gateway`] } : { n: ['মোছা গেল না', 'Could not delete it'] }; redo(); } }, T(['Browser থেকে key মুছুন', 'Delete the key from the browser']))); }
        const bill = h('select', { 'aria-label': T(['ওই account এ billing আছে?', 'Is billing on for that account?']) }, [['unknown', ['Billing: জানি না', 'Billing: not sure']], ['none', ['Billing বা কার্ড নেই', 'No billing or card']], ['enabled', ['Billing আছে', 'Billing is on']]].map(([v, n]) => h('option', { value: v }, T(n))));
        return h('div', {}, h('b', {}, T(P[id].n)), id === 'azure' && h('p.note', {}, T(['শুধু Free (F0) resource হলে "নেই" বাছুন; S0 হলে টাকা কাটে।', 'Choose "No" only for a Free (F0) resource; S0 is charged.'])), h('div.sb-line', {}, bill, h('button', { disabled: !!busy, onclick: async () => { if (busy) return; const b = bill.value; busy = id; note = { ok: 1, n: ['সরানো ও পরীক্ষা চলছে...', 'Moving and testing...'] }; redo(); try { const first = await A.move(id, b); note = { ok: 1, n: first ? [`${T(P[id].n)}: পরীক্ষায় পাস, gateway তে চালু`, `${T(P[id].n)}: passed and switched on in the gateway`] : [`${T(P[id].n)}: পরীক্ষায় পাস। ক্রমে অন্য কেউ আগে আছে, তাই এখনো সে-ই বলবে`, `${T(P[id].n)}: passed. Another company is first in the order, so it still speaks`] }; } catch (e) { console.warn('key move', e.code || e.message); const m = e.pair || e.message2 || ['সরানো গেল না', 'Could not move it']; note = { n: ['✗ ' + m[0] + '। Browser এর key যেমন ছিল তেমনই আছে', '✗ ' + m[1] + '. The browser key is unchanged'] }; } const a = last && last.admin; busy = null; if (last) last.admin = a !== undefined ? a : true; redo(); } }, T(busy === id ? ['চলছে...', 'Working...'] : ['সরান ও পরীক্ষা করুন', 'Move and test']))));
      }));
  };
})(window.B3);
