/* projects.js: অনেকগুলো ভিডিও (প্রজেক্ট) রাখা, আগের অবস্থা, পুরোনো গঠন থেকে নতুনে আনা, জায়গার হিসাব। পর্দা js/studio/projects.js।
   ভান্ডার (IndexedDB এর kv): 'p:<id>' পুরো প্রজেক্ট (লেখা), 'pm:<id>' তার পরিচয়, 'ps:<id>:<সময়>' আগের অবস্থা, 'current' কোনটা খোলা।
   'project' আগের মতোই এখনকার কাজ; পুরোনো স্টুডিওর একমাত্র প্রজেক্টও সেখানেই ছিল, প্রথমবার তার হুবহু কপি 'project-old' এ থাকে।
   মোছা মানে আগে "মোছা ভিডিও" তে যাওয়া; একেবারে মোছে শুধু মালিক আলাদা করে চাপলে। */
(function (B3) {
  'use strict';
  const P = B3.projects = {}, S = B3.store, ID = /^[\w-]{1,60}$/, AUTO = 8, HAND = 12, EVERY = 600000, EMERG = 'b3_rescue';
  const oops = (kind) => Object.assign(new Error(kind), { kind });

  /* ---------- গঠনের সংস্করণ ---------- */
  // নতুন ধাপ লাগলে VERSION বাড়িয়ে MIGRATE এ একটা কাজ যোগ করুন; কাজটা শুধু যোগ বা শুধরায়, কিছু ফেলে না
  B3.PROJECT_V = 2;
  const MIGRATE = {
    1: (p) => { const ids = new Set(); for (const s of p.scenes) { if (!s.id || ids.has(s.id)) s.id = B3.uid(); ids.add(s.id); const seen = new Set(); for (const o of s.objs || []) { if (!o) continue; if (!o.id || seen.has(o.id)) o.id = B3.uid(); seen.add(o.id); } } return p; } // একই id দুবার থাকলে টাইমলাইন আর ছবি গুলিয়ে যেত
  };
  const norm = B3.normalize;
  B3.normalize = (p) => { let v = p && Number.isInteger(p.v) && p.v > 0 ? p.v : 1; if (v > B3.PROJECT_V) throw oops('newer'); p = norm(p); for (; v < B3.PROJECT_V; v++) p = MIGRATE[v](p); p.v = B3.PROJECT_V; return p; };
  { const fresh = B3.newProject; B3.newProject = () => ({ ...fresh(), v: B3.PROJECT_V }); }

  /* ---------- রাখা ও খোলা ---------- */
  const meta = (id, p, json, old = {}) => ({ made: Date.now(), ...old, id, name: String(p.name || '').slice(0, 120), at: Date.now(), dur: B3.totalDur(p), scenes: p.scenes.length, aspect: p.aspect, size: json.length });
  P.list = async () => (await S.all('pm:')).map(([, m]) => m).filter((m) => m && ID.test(m.id)).sort((a, b) => b.at - a.at);
  P.info = (id) => S.get('pm:' + id);
  P.read = async (id) => { const j = await S.get('p:' + id); if (!j) throw oops('gone'); return B3.normalize(JSON.parse(j)); };
  // extra: { thumb }। এক দফায় সব লেখে, তাই মাঝপথে থামলে আধখানা থাকে না
  P.save = async (id, p, extra = {}) => { const json = JSON.stringify(p), old = await S.get('pm:' + id), prev = old && await S.get('p:' + id); const m = { ...meta(id, p, json, old || {}), ...extra }, put = { ['p:' + id]: json, ['pm:' + id]: m }; if (prev && prev !== json && Date.now() - (m.snapAt || m.made) > EVERY) { m.snapAt = Date.now(); put[`ps:${id}:${Date.now()}`] = { at: old.at, why: 'auto', json: prev }; } if (prev === json) m.at = old.at; await S.setAll(put); if (m.snapAt !== (old || {}).snapAt) await prune(id); return m; };
  const prune = async (id) => { const L = (await S.all(`ps:${id}:`)).sort((a, b) => (a[0] < b[0] ? 1 : -1)), n = { auto: 0, hand: 0 }, drop = []; for (const [k, v] of L) { const w = v.why === 'auto' ? 'auto' : 'hand'; if (++n[w] > (w === 'auto' ? AUTO : HAND)) drop.push(k); } if (drop.length) await S.del(drop); };
  P.versions = async (id) => (await S.all(`ps:${id}:`)).map(([key, v]) => ({ key, at: v.at, why: v.why, size: v.json.length })).sort((a, b) => b.at - a.at);
  P.version = async (key) => { const v = await S.get(key); if (!v) throw oops('gone'); return B3.normalize(JSON.parse(v.json)); };
  P.mark = async (id, p, why = 'hand') => { await S.set(`ps:${id}:${Date.now()}`, { at: Date.now(), why, json: JSON.stringify(p) }); await prune(id); };
  P.rename = async (id, name) => { name = String(name).trim().slice(0, 120); const m = await P.info(id); if (!m || !name) return; const p = JSON.parse(await S.get('p:' + id)); p.name = name; await S.setAll({ ['p:' + id]: JSON.stringify(p), ['pm:' + id]: { ...m, name } }); };
  P.copy = async (id, name) => { const m = await P.info(id), p = JSON.parse(await S.get('p:' + id)), n = B3.uid(); p.name = name; const json = JSON.stringify(p); await S.setAll({ ['p:' + n]: json, ['pm:' + n]: { ...meta(n, p, json), thumb: m.thumb } }); return n; };
  P.trash = async (id, gone = Date.now()) => { const m = await P.info(id); if (m) { if (gone) m.gone = gone; else delete m.gone; await S.set('pm:' + id, m); } };
  P.purge = async (id) => { const v = await S.all(`ps:${id}:`); await S.del(['p:' + id, 'pm:' + id, ...v.map((x) => x[0])]); };

  /* ---------- হঠাৎ বন্ধ হলে ---------- */
  // পাতা বন্ধ হওয়ার মুহূর্তে IndexedDB শেষ নাও হতে পারে, localStorage সাথে সাথে লেখে
  P.rescue = (id, p, kept = true) => { try { localStorage.setItem(EMERG, JSON.stringify({ id, kept, at: Date.now(), p })); return true; } catch (_) { return false; } };
  P.rescued = () => { try { const r = JSON.parse(localStorage.getItem(EMERG)); return r && r.p ? { ...r, p: B3.normalize(r.p) } : null; } catch (_) { return null; } };
  P.clearRescue = () => { try { localStorage.removeItem(EMERG); } catch (_) { } };

  // প্রথমবার: পুরোনো একমাত্র প্রজেক্টের হুবহু কপি রেখে তাকে তালিকায় তোলা। ফেরত: { id, p, kept, rescued } বা null
  P.boot = async () => {
    const raw = await S.get('project'); let cur = await S.get('current'), p = null; if (raw) try { p = B3.normalize(JSON.parse(raw)); } catch (e) { console.warn('project unreadable', e); await S.set('project-bad:' + Date.now(), raw); }
    if (!cur) { if (raw && !(await S.get('project-old'))) await S.set('project-old', raw); cur = { id: B3.uid(), kept: !!p }; if (p) await P.save(cur.id, p); await S.set('current', cur); }
    const r = P.rescued(); let rescued = false, m = await P.info(cur.id);
    if (r && ID.test(r.id) && r.id !== cur.id) { const q = await P.info(r.id); if (!q || r.at > q.at) { cur = { id: r.id, kept: r.kept !== false }; m = q; p = null; rescued = true; await S.setAll({ project: JSON.stringify(r.p), current: cur }); } } // নতুন ভিডিও খোলার মুহূর্তেই পাতা বন্ধ হয়েছিল
    if (r && r.id === cur.id && r.at > ((m && m.at) || 0) && (!p || JSON.stringify(r.p) !== JSON.stringify(p))) { if (p) await P.mark(cur.id, p, 'auto').catch(() => { }); p = r.p; rescued = true; } P.clearRescue();
    if (!p && cur.kept) try { p = await P.read(cur.id); } catch (_) { } return p ? { ...cur, p, rescued } : null;
  };

  /* ---------- জায়গা ---------- */
  P.space = async () => {
    const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => ({})) : {}, L = await P.list(), V = await S.all('ps:'), kinds = {}; for (const k of ['model', 'image', 'audio', 'motion']) kinds[k] = B3.assets(k).reduce((s, a) => s + a.blob.size, 0); const real = ['rimage', 'rvideo', 'raudio'].flatMap((k) => B3.assets(k)).reduce((s, a) => s + a.blob.size, 0); if (real) kinds.real = real;
    return { used: est.usage || 0, quota: est.quota || 0, safe: navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false, projects: L.reduce((s, m) => s + m.size, 0), versions: V.reduce((s, [, v]) => s + v.json.length, 0), kinds, files: Object.values(kinds).reduce((a, b) => a + b, 0) };
  };
  P.keep = async () => (navigator.storage && navigator.storage.persist ? navigator.storage.persist().catch(() => false) : false);
  // এই ফাইল কোন কোন জমা ভিডিওতে লাগানো (নাম)
  P.usedIn = async (id) => { const N = new Map((await P.list()).map((m) => [m.id, m.name])); return (await S.all('p:')).filter(([, j]) => String(j).includes(id)).map(([key]) => N.get(key.slice(2)) || '?'); };
  /* ---------- সব নামাও / সব তোলো তে ---------- */
  P.out = async () => { const M = await P.list(), J = new Map(await S.all('p:')); return M.filter((m) => J.has('p:' + m.id)).map((m) => ({ id: m.id, made: m.made, at: m.at, gone: m.gone, thumb: m.thumb, json: J.get('p:' + m.id) })); };
  // শুধু যোগ করে: একই ভিডিও থাকলে বাদ, একই id তে আলাদা কাজ থাকলে নতুনটা "(আনা)" নামে পাশে বসে। ফেরত: পুরোনো id -> নতুন id
  P.in = async (L) => { const map = {}; let n = 0; for (const x of L) { const had = await S.get('p:' + x.id); if (had === x.json) { map[x.id] = x.id; continue; } const p = B3.normalize(JSON.parse(x.json)); let id = x.id; if (had) { if (had === JSON.stringify(p)) { map[x.id] = id; continue; } id = B3.uid(); p.name = (p.name + ' (আনা)').slice(0, 120); } const json = JSON.stringify(p), twin = had && (await S.all('p:')).find(([, j]) => j === json); if (twin) { map[x.id] = twin[0].slice(2); continue; } const m = { ...meta(id, p, json), made: +x.made || Date.now(), at: +x.at || Date.now() }; if (x.gone) m.gone = +x.gone || Date.now(); if (/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x.thumb || '')) m.thumb = x.thumb; await S.setAll({ ['p:' + id]: json, ['pm:' + id]: m }); map[x.id] = id; n++; } return { map, n }; };
  // কোনো ভিডিও (মোছা আর আগের অবস্থাসহ), নিজের চরিত্র, খসড়া বা কণ্ঠে নেই এমন ফাইল। শুধু তালিকা; মোছে না
  P.unused = async (now) => { const all = [await S.all('p:'), await S.all('ps:'), await S.all('project')].flat().map(([, v]) => (typeof v === 'string' ? v : v && v.json) || ''), more = JSON.stringify([now, B3.myChars, B3.myCats, B3.myVoices, B3.myScenes, await S.get('storydraft')]); all.push(more); return ['model', 'image', 'audio', 'motion'].flatMap((k) => B3.assets(k)).filter((a) => a.kind !== 'motion' && !all.some((s) => s.includes(a.id))); };
})(window.B3);
