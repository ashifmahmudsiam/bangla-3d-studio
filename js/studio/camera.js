/* studio/camera.js: Camera Studio র পর্দা: শট, নড়াচড়া, ফোকাস, কী র সেটিং, শট প্রস্তাব। হিসাব camera.js এ।
   ui.js থেকে B3.cameraPanel(k); k = { h, T, toast, fld, fold, commit, redo, jump, eng, P, D, obj, t, locked, aspect }। */
(function (B3) {
  'use strict';
  const C = B3.CAM, r2 = (x) => Math.round(x * 100) / 100;
  B3.cameraPanel = (k) => {
    const { h, T, toast, fld, fold, commit } = k, S = {}, chars = () => k.D.objs.filter((o) => o.kind === 'char' && !o.att && !o.hide); let who = '', to = '', cut = true, len = 3, plan = null, by = '', busy = null;
    const target = () => { const d = k.D, o = d.objs.find((x) => x.id === who && !x.att) || (k.obj && !k.obj.att ? k.obj : null) || null, b = d.objs.find((x) => x.id === to && x !== o) || chars().find((x) => x !== o); return { o, to: b || null, aspect: k.aspect }; };
    S.shot = (kind) => {
      if (k.locked) return toast(['ক্যামেরার ট্র্যাকে তালা দেওয়া', 'The camera track is locked']); const d = k.D, q = target(), st = k.eng.sync(d); if (!q.o && ['close', 'xclose', 'fp', 'tp', 'ots'].includes(kind)) q.o = chars()[0] || null; if (!q.o && ['fp', 'tp', 'ots', 'xclose'].includes(kind)) return toast(['আগে একজন চরিত্র আনুন', 'Add a character first']); if (q.to === q.o) q.to = chars().find((x) => x !== q.o) || null; if (kind === 'fp' && !to) q.to = null;
      if (kind === 'ots' && !q.to) toast(['এই দৃশ্যে আর কেউ নেই, তাই পেছন থেকে দেখাচ্ছি', 'Nobody else is here, so this is a third person shot']); const s = C.make(st, d, k.t, kind, q); C.put(d, k.t, s, k.t + len, cut); commit(true, ['ক্যামেরা: ' + (C.SHOTS[kind] || C.MOVES[kind])[0], 'Camera: ' + (C.SHOTS[kind] || C.MOVES[kind])[1]]);
    };
    const chips = (L) => h('div.chips', {}, Object.entries(L).map(([v, n]) => h('button', { onclick: () => S.shot(v) }, T(n))));
    const people = (none) => [{ v: '', n: none }, ...k.D.objs.filter((o) => !o.att).map((o) => ({ v: o.id, n: [o.name, o.name] }))];
    const pick = (n, none, cur, set) => h('div.row', {}, h('label', {}, T(n)), h('select', { 'aria-label': T(n), onchange: (e) => set(e.target.value) }, people(none).map((o) => h('option', { value: o.v, selected: o.v === cur }, T(o.n)))));
    S.shots = () => { if (who && !k.D.objs.some((o) => o.id === who)) who = ''; if (to && !k.D.objs.some((o) => o.id === to)) to = ''; return h('div', { style: { marginBottom: '9px' } }, pick(['কাকে দেখাবে', 'Who to show'], ['বাছাই করা জন, নইলে জায়গা', 'Selected one, or the place'], who, (v) => { who = v; }), pick(['কার দিকে তাকিয়ে', 'Looking at'], ['নিজে থেকে', 'Automatic'], to, (v) => { to = v; }), chips(C.SHOTS),
      h('div.chips', { style: { marginTop: '6px' } }, [[true, ['হঠাৎ কাট', 'Cut']], [false, ['ভেসে যাও', 'Glide']]].map(([v, n]) => h('button' + (cut === v ? '.on' : ''), { onclick: () => { cut = v; k.redo(); } }, T(n)))), h('h3', {}, T(['ক্যামেরা নড়বে', 'Camera moves'])), chips(C.MOVES), k.cars && k.cars(cut, len), h('div.row', {}, h('label', {}, T(['কত সেকেন্ড ধরে', 'Over how many seconds'])), h('input', { type: 'number', min: 0.3, max: 60, step: 0.5, value: len, 'aria-label': T(['কত সেকেন্ড ধরে', 'Over how many seconds']), onchange: (e) => { len = B3.clamp(parseFloat(e.target.value) || 3, 0.3, 60); } }))); };
    // একটা কী র নিজের সেটিং
    S.key = (c) => {
      const put = (n, v, zero = 0) => { if (v === zero || v === '') delete c[n]; else c[n] = v; }, R = c.rig && { fp: C.SHOTS.fp, tp: C.SHOTS.tp, ots: C.SHOTS.ots, ...(B3.VEH && B3.VEH.CAMS) }[c.rig.m], o = c.rig && k.D.objs.find((x) => x.id === c.rig.id);
      return [R ? h('p.note', {}, T([`${R[0]}: ${o ? o.name : '?'} এর সাথে চলে। `, `${R[1]}: moves with ${o ? o.name : '?'}. `]), h('button', { onclick: () => { const q = C.at(k.eng.sync(k.D), k.D, c.t); delete c.rig; c.p = q.p.map(r2); c.q = q.q.map(r2); commit(); } }, T(['ছাড়িয়ে নিন', 'Detach'])), c.rig.m[0] === 'v' && h('button', { onclick: () => { if (c.rig.flip) delete c.rig.flip; else c.rig.flip = true; commit(); } }, T(['⇄ অন্য পাশ', '⇄ Other side']))) : fld({ t: 'select', n: ['ফোকাস কার উপর', 'Focus target'], o: people(['জায়গায় স্থির', 'Fixed spot']) }, c.look || '', (v) => put('look', v)),
        fld({ t: 'num', n: ['পেছন ঝাপসা', 'Background blur'], min: 0, max: 1, step: 0.05 }, c.dof || 0, (v) => put('dof', v)), fld({ t: 'num', n: ['কাত', 'Tilt sideways'], min: -30, max: 30, step: 1 }, c.roll || 0, (v) => put('roll', v)), fld({ t: 'num', n: ['কাঁপুনি', 'Shake'], min: 0, max: 1.5, step: 0.05 }, c.sh || 0, (v) => put('sh', v))];
    };
    S.path = () => fld({ t: 'bool', n: ['বাঁকা মসৃণ পথে চলুক', 'Follow a smooth curved path'] }, !!k.D.cam.curve, (v) => { if (v) k.D.cam.curve = true; else delete k.D.cam.curve; });

    /* ---------- শট প্রস্তাব ---------- */
    const SYS = 'You are a film director for a short Bangla 3D cartoon. For each spoken line choose one camera shot that fits what is said and felt. Vary the shots, do not cut on every line without reason. Answer with JSON only.';
    const askAI = async () => {
      const d = k.D, L = C.lines(d); if (!L.length) return toast(['এই দৃশ্যে কোনো কথা নেই', 'This scene has no lines']); const c = new AbortController(); busy = c; k.redo(); try {
        const list = L.map(({ o, c: x }, i) => `${i + 1}. [${r2(x.start)}s] ${o.name}: ${x.text || x.en}`).join('\n'), kinds = Object.keys(C.SHOTS), schema = { type: 'object', properties: { shots: { type: 'array', items: { type: 'object', properties: { line: { type: 'integer' }, shot: { type: 'string', enum: kinds }, slow_push_in: { type: 'boolean' } }, required: ['line', 'shot', 'slow_push_in'] } } }, required: ['shots'] };
        const r = await B3.story.ask({ system: SYS, text: `SHOTS: ${kinds.map((x) => x + ' = ' + C.SHOTS[x][1]).join('; ')}\nPLACE: ${B3.envDef(d.env).n[1]}\nLINES:\n${list}`, schema, signal: c.signal }); if (d !== k.D) { busy = null; return; } const out = [{ t: 0, kind: 'wide', why: 'open', id: '', to: '' }], seen = new Set();
        for (const s of Array.isArray(r.j && r.j.shots) ? r.j.shots : []) { const q = L[s.line - 1]; if (!q || !Object.hasOwn(C.SHOTS, s.shot) || seen.has(s.line)) continue; seen.add(s.line); const n = L.find((x) => x.o !== q.o), t = r2(Math.max(0, q.c.start - 0.12)), ots = s.shot === 'ots' && n; if (t < 1) out.length = 0; out.push({ t: out.length ? t : 0, kind: s.shot, why: 'ai', id: (ots ? n.o : q.o).id, to: ots ? q.o.id : n ? n.o.id : '', ...(s.slow_push_in === true && { move: 'in' }) }); }
        if (!seen.size) throw Object.assign(new Error('shape'), { kind: 'shape' }); plan = { id: d.id, L: out.sort((a, b) => a.t - b.t) }; by = r.by;
      } catch (e) { if (!c.signal.aborted) toast(B3.story.aiError(e), 6000); } busy = null; k.redo();
    };
    S.director = () => {
      const d = k.D; if (plan && plan.id !== d.id) plan = null; const make = () => { plan = { id: d.id, L: C.plan(d) }; by = ''; k.redo(); }, ai = B3.story && B3.story.ai && B3.story.ai.ready && B3.story.ai.ready();
      return fold('camai', ['🎬 শট নিজে সাজিয়ে দাও', '🎬 Suggest shots'], [h('p.note', {}, T(['দৃশ্য, কে কথা বলছে আর কী বলছে দেখে শট প্রস্তাব করে। আপনি বদলে নিয়ে তবেই বসাবেন।', 'Suggests shots from the scene and who says what. Change them first, then apply.'])),
        h('div.chips', {}, h('button' + (plan ? '' : '.red'), { onclick: make }, T(plan ? ['আবার প্রস্তাব', 'Suggest again'] : ['শট প্রস্তাব করো', 'Suggest shots'])), ai && h('button', { onclick: () => (busy ? busy.abort() : askAI()) }, T(busy ? ['ভাবছে... থামান', 'Thinking... stop'] : ['✨ AI কে জিজ্ঞেস করো', '✨ Ask the AI']))),
        plan && [by && h('p.note', {}, T(['লিখেছে: ', 'By: ']) + by), plan.L.map((s, i) => h('div.vshot', {}, h('button.ghost', { title: T(['এই শট দেখুন', 'See this shot']), 'aria-label': T(['এই শট দেখুন', 'See this shot']), onclick: () => S.peek(s) }, '👁 ' + B3.num(s.t.toFixed(1))), h('select', { 'aria-label': T(['শট', 'Shot']), onchange: (e) => { s.kind = e.target.value; } }, Object.entries(C.SHOTS).map(([v, n]) => h('option', { value: v, selected: v === s.kind }, T(n)))), h('select', { 'aria-label': T(['কাকে', 'Who']), onchange: (e) => { s.id = e.target.value; } }, people(['জায়গা', 'The place']).map((o) => h('option', { value: o.v, selected: o.v === s.id }, T(o.n)))), plan.L.length > 1 && h('button.ghost.bad', { 'aria-label': T(['এই শট বাদ', 'Remove shot']), onclick: () => { plan.L.splice(i, 1); k.redo(); } }, '✕'), h('small', {}, T(C.WHY[s.why] || C.WHY.calm)))),
          h('button.red', { style: { width: '100%' }, onclick: () => { if (k.locked) return toast(['ক্যামেরার ট্র্যাকে তালা দেওয়া', 'The camera track is locked']); if (C.apply(k.eng.sync(d), d, plan.L, k.aspect)) { plan = null; commit(true, ['শট সাজানো', 'Arrange shots']); toast(['শট বসল। পছন্দ না হলে ↶ চাপুন', 'Shots applied. Press ↶ to undo'], 4000); } } }, T(['এগুলো বসাও (আগের ক্যামেরা বদলাবে)', 'Apply (replaces the camera of this scene)']))]]);
    };
    // না বসিয়ে শুধু দেখা: কপি দৃশ্যে শট বানিয়ে ছোট ছবি
    S.peek = async (s) => { const d = B3.clone(k.D), L = [{ ...s, t: 0 }], st = k.eng.sync(k.D); const m = C.make(st, k.D, s.t, s.kind, { o: k.D.objs.find((o) => o.id === s.id), to: k.D.objs.find((o) => o.id === s.to), aspect: k.aspect }); d.id = 'peek'; d.cam = { keys: [{ t: 0, e: 'smooth', ...m.a }], follow: '', shake: 0 }; k.show(d, s.t, T(C.SHOTS[s.kind]), L); };
    return S;
  };
})(window.B3);
