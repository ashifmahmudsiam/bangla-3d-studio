/* timeline/edit.js: Timeline এর সব সম্পাদনার হিসাব। এখানে পর্দার কোনো কাজ নেই, শুধু প্রজেক্টের তথ্য বদলায়; তাই একা একাই পরীক্ষা করা যায়।
   "টুকরা" (item) = { type, o চরিত্র বা জিনিস, id, c আসল তথ্য, list যে তালিকায় আছে }। "ঠিকানা" (ref) = { type, o: o এর id, id }।
     সময়জোড়া টুকরা (start, dur): acts faces says moves texts audio। এক মুহূর্তের টুকরা (t): cam keys marks। cam আর keys এর id মানে তালিকায় কত নম্বর।
   ভাগ করা টুকরায়: off = আসলটার কত সেকেন্ড পর থেকে শুরু, tail = শেষে কত সেকেন্ড বাদ।
   lock = টুকরার তালা, grp = একই গ্রুপ। ট্র্যাকের তালা: P.tl.lock[ট্র্যাক], চরিত্র বা জিনিসের সারি হলে o.tlock */
(function (B3) {
  'use strict';
  const E = B3.edit = {}, uid = B3.uid, r2 = (x) => Math.round(x * 100) / 100, OBJ = ['acts', 'faces', 'says', 'moves', 'runs', 'trips'], MIN = 0.1, MAXDUR = 600;
  E.r2 = r2; E.isKey = (type) => type === 'cam' || type === 'keys' || type === 'marks'; E.start = (it) => (E.isKey(it.type) ? it.c.t : it.c.start); E.end = (it) => (E.isKey(it.type) ? it.c.t : it.c.start + it.c.dur);
  E.items = (d) => {
    const L = [], add = (type, o, list, byIndex) => (list || []).forEach((c, i) => L.push({ type, o, id: byIndex ? i : c.id, c, list }));
    add('cam', null, d.cam.keys, true); for (const o of d.objs) { for (const k of OBJ) add(k, o, o[k]); add('keys', o, o.keys, true); } add('texts', null, d.texts); add('subs', null, d.subs); add('audio', null, d.audio); add('marks', null, d.marks); return L;
  };
  E.ref = (it) => ({ type: it.type, o: it.o ? it.o.id : '', id: E.isKey(it.type) && it.type !== 'marks' ? it.list.indexOf(it.c) : it.id }); E.key = (r) => r.type + '|' + (r.o || '') + '|' + r.id;
  E.find = (d, refs) => { const want = new Set(refs.map(E.key)); return E.items(d).filter((it) => want.has(E.key(E.ref(it)))); };
  // কোন সারির জিনিস
  E.trackOf = (it) => (it.type === 'says' ? 'voice' : it.o ? 'o:' + it.o.id : it.type === 'audio' ? it.c.trk || { m: 'music', a: 'amb' }[String(it.c.src)[0]] || 'fx' : { cam: 'cam', texts: 'text', subs: 'sub', marks: 'marks' }[it.type]);
  E.trackLocked = (P, d, key) => { if (key.startsWith('o:')) { const o = d.objs.find((x) => x.id === key.slice(2)); return !!(o && o.tlock); } return !!((P.tl || {}).lock || {})[key]; };
  E.locked = (P, d, it) => !!it.c.lock || E.trackLocked(P, d, E.trackOf(it)) || !!(it.o && it.o.tlock);
  E.open = (P, d, its) => its.filter((it) => !E.locked(P, d, it));
  E.withGroups = (d, its) => { const g = new Set(its.map((i) => i.c.grp).filter(Boolean)); if (!g.size) return its; return E.items(d).filter((x) => g.has(x.c.grp) || its.some((i) => i.c === x.c)); };
  const sortKeys = (d) => { const f = (a, b) => a.t - b.t; d.cam.keys.sort(f); d.objs.forEach((o) => o.keys.sort(f)); (d.marks || []).sort(f); };
  const grow = (d) => { const z = Math.max(0, ...E.items(d).map(E.end)); if (z > d.dur) d.dur = Math.min(MAXDUR, r2(z)); };

  /* ---------- সরানো, লম্বা-ছোট করা ---------- */
  E.fitShift = (d, its, dt) => { const lo = -Math.min(...its.map(E.start)), hi = Math.min(...its.map((i) => (E.isKey(i.type) ? d.dur : d.dur - MIN) - E.start(i))); return Math.max(lo, Math.min(Math.max(hi, 0), dt)); };
  E.shift = (its, dt) => { for (const i of its) { const k = E.isKey(i.type) ? 't' : 'start'; i.c[k] = Math.max(0, r2(i.c[k] + dt)); } };
  E.move = (d, its, dt) => { E.shift(its, E.fitShift(d, its, dt)); sortKeys(d); };
  // শব্দের শুরু কাটলে শব্দও ভেতর থেকে শুরু হয়, যেমন ভিডিও এডিটরে
  E.trim = (d, it, side, dt) => {
    const c = it.c, z = c.start + c.dur, heard = it.type === 'audio' || (it.type === 'says' && c.src), off = c.off || 0; if (E.isKey(it.type)) return;
    if (side === 'r') { const n = Math.max(MIN, r2(c.dur + dt)); if (c.tail) c.tail = Math.max(0, r2(c.tail - (n - c.dur))) || undefined; c.dur = n; if (!c.tail) delete c.tail; return; }
    let s = Math.max(0, Math.min(z - MIN, c.start + dt)); if ((heard && !c.loop) || (!heard && off)) s = Math.max(s, c.start - off); s = r2(s); if (heard || off) { const n = r2(off + s - c.start); if (n > 0) c.off = n; else delete c.off; } c.dur = r2(z - s); c.start = s;
  };

  /* ---------- ভাগ করা ---------- */
  const halves = (s, k) => { const w = String(s || '').trim().split(/\s+/); if (w.length < 2) return [s, s]; const n = Math.max(1, Math.min(w.length - 1, Math.round(w.length * k))); return [w.slice(0, n).join(' '), w.slice(n).join(' ')]; };
  E.canSplit = (it, t) => !E.isKey(it.type) && t > it.c.start + MIN - 1e-6 && t < it.c.start + it.c.dur - MIN + 1e-6;
  E.split = (its, t) => {
    const out = [], grp = new Map(); t = r2(t);
    for (const it of its) {
      if (!E.canSplit(it, t)) continue; const a = it.c, b = B3.clone(a), n = r2(t - a.start), rest = r2(a.dur - n); b.id = uid(); b.start = t; b.dur = rest; a.dur = n; delete a.fo; delete b.fi;
      if (it.type === 'subs') [a.text, b.text] = halves(a.text, n / (n + rest)); else if (it.type !== 'says' || a.src) { b.off = r2((a.off || 0) + n); if (it.type !== 'audio' || !a.loop) a.tail = r2(rest + (a.tail || 0)); }
      if (it.type === 'says') { if (a.src && !a.tts) a.said = b.said = a.said || a.text; const k = n / (n + rest), [x, y] = halves(a.text, k), [u, v] = halves(a.en, k); a.text = x; b.text = y; a.en = u; b.en = v; if (a.ar) [a.ar, b.ar] = halves(a.ar, k); delete a.subZ; delete b.subA; if (a.tts && a.src) { a.tts = { ...a.tts, part: x }; b.tts = { ...b.tts, part: y }; } }
      if (a.grp) { if (!grp.has(a.grp)) grp.set(a.grp, uid()); b.grp = grp.get(a.grp); } it.list.splice(it.list.indexOf(a) + 1, 0, b); out.push({ ...it, id: b.id, c: b });
    } return out;
  };
  // লেখা বদলেছে, তাই কণ্ঠ আবার বানানো দরকার কি না। ভাগ করা কথায় লেখার অংশটুকু মিললেই হয়
  E.voiceOld = (c) => !!(c.src && c.tts && c.tts.text != null && c.tts.text !== c.text && c.tts.part !== c.text) || !!(c.src && c.tts && c.tts.stale);
  E.newVoice = (c) => { delete c.off; delete c.tail; delete c.said; delete c.env; delete c.clean; delete c.rec; if (c.tts) delete c.tts.part; };

  /* ---------- মোছা ---------- */
  // প্রতিটা ক্যামেরা আর জিনিসে অন্তত একটা কী থাকতেই হয়; কয়টা রয়ে গেল kept
  E.remove = (its) => { let n = 0, kept = 0; for (const it of its) { if ((it.type === 'cam' || it.type === 'keys') && it.list.length < 2) { kept++; continue; } const i = it.list.indexOf(it.c); if (i >= 0) { it.list.splice(i, 1); n++; } } return { n, kept }; };
  // মুছে ফাঁকটুকু বন্ধ করা: পরেরগুলো এগিয়ে আসে, কিন্তু কিছুর উপর চড়ে না। all = সব ট্র্যাক, নইলে যেগুলো থেকে মোছা হলো শুধু সেগুলো
  E.ripple = (P, d, its, all) => {
    const spans = its.filter((i) => !E.isKey(i.type)).map((i) => ({ a: E.start(i), z: E.end(i), tr: lane(i) })), gone = new Set(its.map((i) => i.c)), res = E.remove(its); if (!spans.length) return { ...res, shift: 0 };
    const join = (L) => { const o = []; for (const s of [...L].sort((x, y) => x.a - y.a)) { const l = o[o.length - 1]; if (l && s.a <= l.z + 0.01) l.z = Math.max(l.z, s.z); else o.push({ ...s }); } return o.reverse(); };
    const close = (L, hit) => { let sum = 0; for (const { a, z } of join(L)) { const left = E.items(d).filter((i) => !gone.has(i.c) && hit(i)), go = E.open(P, d, left.filter((i) => E.start(i) >= z - 0.01)), stay = left.filter((i) => !go.includes(i)); let k = z - a; for (const g of go) for (const s of stay) if (lane(s) === lane(g) && E.start(s) < E.start(g)) k = Math.min(k, E.start(g) - E.end(s) - (E.isKey(g.type) ? 0.05 : 0)); k = r2(Math.max(0, k)); if (k > 0) { E.shift(go, -k); sum += k; } } return sum; };
    let shift = 0; if (all) { shift = close(spans, () => true); d.dur = r2(Math.max(0.5, d.dur - shift, ...E.items(d).map(E.end))); } else for (const tr of new Set(spans.map((s) => s.tr))) shift = Math.max(shift, close(spans.filter((s) => s.tr === tr), (i) => lane(i) === tr)); sortKeys(d); return { ...res, shift: r2(shift) };
  };
  const lane = (i) => (i.type === 'says' ? 'voice' : i.o ? i.o.id + i.type : E.trackOf(i));

  /* ---------- কপি, পেস্ট ---------- */
  const FIT = (type, o) => (type === 'runs' ? !!(B3.VEH && B3.VEH.routed(o)) : type === 'moves' ? o.kind !== 'char' : type === 'keys' || o.kind === 'char');
  E.copy = (its) => { const t0 = Math.min(...its.map(E.start)); return { kind: 'clips', items: its.map((i) => ({ type: i.type, o: i.o ? i.o.id : '', name: i.o ? i.o.name : '', at: r2(E.start(i) - t0), c: B3.clone(i.c) })) }; };
  E.paste = (P, d, clip, t, target) => {
    const own = new Set(clip.items.map((i) => i.o).filter(Boolean)), to = target && d.objs.find((o) => o.id === target), grp = new Map(), made = []; let miss = 0; t = r2(t);
    const base = {}; for (const i of clip.items) if (i.type === 'keys' && !(i.o in base)) base[i.o] = i.c;
    for (const i of clip.items) {
      let o = null, list; if (i.o) { o = (own.size === 1 && to && FIT(i.type, to) && to) || d.objs.find((x) => x.id === i.o) || d.objs.find((x) => x.name === i.name && FIT(i.type, x)); if (!o || !FIT(i.type, o)) { miss++; continue; } list = o[i.type] || (o[i.type] = []); } else list = i.type === 'cam' ? d.cam.keys : d[i.type] || (d[i.type] = []);
      const c = B3.clone(i.c), at = r2(t + i.at); delete c.lock; if (c.grp) { if (!grp.has(c.grp)) grp.set(c.grp, uid()); c.grp = grp.get(c.grp); } const it = { type: i.type, o, c, list }; if (E.trackLocked(P, d, E.trackOf(it)) || (o && o.tlock)) { miss++; continue; }
      if (at > MAXDUR - MIN) { miss++; continue; }
      if (E.isKey(i.type)) {
        if (i.type === 'keys' && o.id !== i.o) { const n = base[i.o], m = (base[i.o + '>'] ||= B3.trs(o, t)); c.p = c.p.map((v, k) => r2(v - n.p[k] + m.p[k])); c.r = c.r.map((v, k) => v - n.r[k] + m.r[k]); c.s = c.s.map((v, k) => r2(v / (n.s[k] || 1) * m.s[k])); } // অন্য কারও কী: জায়গা তার নিজের, শুধু চলার ধরন নকল
        c.t = at; if (i.type === 'marks') c.id = uid(); else { const j = list.findIndex((k) => Math.abs(k.t - at) < 0.04); if (j >= 0) list.splice(j, 1); } list.push(c);
      } else { c.id = uid(); c.start = at; if (!i.o || o.id !== i.o) { if (i.type === 'acts') delete c.with; } list.push(c); }
      made.push(it);
    } sortKeys(d); grow(d); return { made: made.filter((m) => m.list.includes(m.c)).map((m) => ({ ...m, id: m.c.id })), miss };
  };
  E.cloneScene = (s0) => {
    const s = B3.clone(s0), map = {}, g = new Map(); s.id = uid(); s.objs.forEach((o) => { map[o.id] = uid(); o.id = map[o.id]; }); s.objs.forEach((o) => { if (o.att) { if (map[o.att]) o.att = map[o.att]; else delete o.att; } (o.trips || []).forEach((c) => { c.v = map[c.v] || c.v; }); }); s.cam.follow = map[s.cam.follow] || ''; s.cam.keys.forEach((k) => { if (k.look) { if (map[k.look]) k.look = map[k.look]; else delete k.look; } if (k.rig) k.rig = { ...k.rig, id: map[k.rig.id] || k.rig.id, ...(k.rig.to && { to: map[k.rig.to] || k.rig.to }), ...(k.rig.who && { who: map[k.rig.who] || k.rig.who }) }; });
    for (const it of E.items(s)) { if (it.c.id) it.c.id = uid(); if (it.c.grp) { if (!g.has(it.c.grp)) g.set(it.c.grp, uid()); it.c.grp = g.get(it.c.grp); } } return s;
  };

  /* ---------- গ্রুপ, তালা, ট্র্যাক বদল, মার্কার ---------- */
  E.group = (its) => { const g = uid(); its.forEach((i) => (i.c.grp = g)); }; E.ungroup = (d, its) => { const g = new Set(its.map((i) => i.c.grp).filter(Boolean)); E.items(d).forEach((i) => g.has(i.c.grp) && delete i.c.grp); return g.size; };
  E.lock = (its, on) => its.forEach((i) => { if (on) i.c.lock = true; else delete i.c.lock; });
  E.lockTrack = (P, d, key, on) => { if (key.startsWith('o:')) { const o = d.objs.find((x) => x.id === key.slice(2)); if (o) { if (on) o.tlock = true; else delete o.tlock; } return; } P.tl = { ...P.tl, lock: { ...(P.tl || {}).lock, [key]: !!on } }; };
  E.canGo = (it, key, d) => { if (it.type === 'audio') return ['music', 'amb', 'fx'].includes(key); if (!['acts', 'faces', 'says', 'moves', 'trips'].includes(it.type) || !key.startsWith('o:')) return false; const o = d.objs.find((x) => x.id === key.slice(2)); return !!o && FIT(it.type, o); };
  E.transfer = (d, its, key) => { for (const it of its) { if (it.type === 'audio') { it.c.trk = key; continue; } const o = d.objs.find((x) => x.id === key.slice(2)); if (o === it.o) continue; it.list.splice(it.list.indexOf(it.c), 1); it.list = o[it.type] || (o[it.type] = []); it.list.push(it.c); it.o = o; } };
  E.addMark = (d, t, name = '') => { const m = { id: uid(), t: r2(t), name, color: '#f4b942' }; (d.marks || (d.marks = [])).push(m); sortKeys(d); return m; };

  /* ---------- snap ---------- */
  E.snapTimes = (d, skip, extra = []) => { const S = new Set([0, d.dur, ...extra]), no = new Set(skip.map((i) => i.c)); for (const i of E.items(d)) if (!no.has(i.c)) { S.add(E.start(i)); if (!E.isKey(i.type)) S.add(r2(E.end(i))); } return [...S].sort((a, b) => a - b); };
  // pts: যে কিনারাগুলো মিলতে পারে; সবচেয়ে কাছের মিলটা { dt, at }
  E.snap = (pts, times, tol) => { let best = null; for (const p of pts) { let lo = 0, hi = times.length; while (lo < hi) { const m = (lo + hi) >> 1; if (times[m] < p) lo = m + 1; else hi = m; } for (const at of [times[lo - 1], times[lo]]) if (at != null && Math.abs(at - p) <= tol && (!best || Math.abs(at - p) < Math.abs(best.dt))) best = { dt: at - p, at }; } return best; };

  /* ---------- অবস্থা ঠিক আছে কি না ---------- */
  // যা নিরাপদে গোছানো যায় গোছায়; কাজের পরে প্রতিবার চলে
  E.tidy = (P) => {
    for (const d of P.scenes) {
      sortKeys(d); const ids = new Set(d.objs.map((o) => o.id)); for (const o of d.objs) if (o.att && !ids.has(o.att)) delete o.att; if (d.cam.follow && !ids.has(d.cam.follow)) d.cam.follow = ''; if (B3.VEH) B3.VEH.tidy(d);
      const n = {}; for (const i of E.items(d)) if (i.c.grp) n[i.c.grp] = (n[i.c.grp] || 0) + 1; for (const i of E.items(d)) { if (n[i.c.grp] === 1) delete i.c.grp; if (!E.isKey(i.type)) { if (i.c.start < 0) i.c.start = 0; if (i.c.dur < MIN) i.c.dur = MIN; } else if (i.c.t < 0) i.c.t = 0; }
    } return P;
  };
  E.problems = (P) => {
    const bad = [], num = Number.isFinite; if (!P || !Array.isArray(P.scenes) || !P.scenes.length) return ['no scenes']; const S = new Set();
    P.scenes.forEach((d, n) => {
      const at = 'scene ' + (n + 1) + ': '; if (S.has(d.id)) bad.push(at + 'same id'); S.add(d.id); if (!num(d.dur) || d.dur < 0.5 || d.dur > MAXDUR) bad.push(at + 'length'); if (!d.cam.keys.length || d.objs.some((o) => !o.keys.length)) bad.push(at + 'no key'); if (new Set(d.objs.map((o) => o.id)).size !== d.objs.length) bad.push(at + 'same object id');
      const seen = new Set(); for (const i of E.items(d)) { if (E.isKey(i.type) ? !num(i.c.t) || i.c.t < 0 : !num(i.c.start) || !num(i.c.dur) || i.c.start < 0 || i.c.dur < MIN - 1e-6) bad.push(at + i.type + ' time'); if (i.c.id) { if (seen.has(i.c.id)) bad.push(at + i.type + ' same id'); seen.add(i.c.id); } if ((i.type === 'keys' && ![...i.c.p, ...i.c.r, ...i.c.s].every(num)) || (i.type === 'cam' && ![...i.c.p, ...i.c.q, i.c.fov].every(num))) bad.push(at + i.type + ' value'); }
    }); return bad;
  };
})(window.B3);
