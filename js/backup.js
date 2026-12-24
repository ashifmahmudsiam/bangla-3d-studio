/* backup.js: "সব নামাও / সব তোলো"। এই browser এ থাকা সব কাজ (সব ভিডিওসহ) এক ফাইলে (.b3all), যাতে অন্য ঠিকানা বা কম্পিউটারের স্টুডিওতে নেওয়া যায়
   (browser প্রতি ঠিকানার ভান্ডার আলাদা রাখে: লাইভ সাইট আর localhost একে অন্যেরটা দেখে না)।
   ফাইল = 'B3ALL1\n' + তালিকার মাপ (৪ byte) + তালিকা (JSON) + ছবি, মডেল, শব্দ একটার পর একটা; বড় ফাইলেও তাই মেমোরি ভরে না।
   API key, পাস বা সেটিং এতে কখনো যায় না। আনলে শুধু যোগ হয়: আগের চরিত্র বা ফাইল মোছে না, বদলায় না। */
(function (B3) {
  'use strict';
  const MAGIC = 'B3ALL1\n', KINDS = ['model', 'image', 'audio', 'motion', 'rimage', 'rvideo', 'raudio'], ID = /^[\w-]{1,60}$/, arr = (a) => (Array.isArray(a) ? a : []), str = (v, n) => String(v ?? '').slice(0, n);
  const oops = (kind) => Object.assign(new Error(kind), { kind }), D = () => B3.studio;
  B3.backup = {
    pack: async (project) => {
      const cur = B3.ui && B3.ui.cur && B3.ui.cur.kept ? B3.ui.cur.id : '', projects = await B3.projects.out(); for (const x of projects) if (x.id === cur) x.json = JSON.stringify(project); // খোলা ভিডিওর একদম শেষ অবস্থা
      const files = KINDS.flatMap((k) => B3.assets(k)), list = { app: 'bangla-3d-studio', type: 'all', v: 1, at: new Date().toISOString(), project, projects, cur, draft: await B3.story.draft.get(), chars: B3.myChars, cats: B3.myCats, faces: B3.myFaces, words: B3.myWords, voices: B3.myVoices, scenes: B3.myScenes, assetmeta: B3.ASSETS.meta(), real: B3.real ? await B3.real.out() : null };
      return B3.backup.build(list, files);
    },
    // একই ধরনের ফাইল, ভেতরে যা দেওয়া হয় শুধু তাই (Asset Manager ও এটা দিয়ে বানায়)
    build: (list, files) => {
      list = { app: 'bangla-3d-studio', type: 'all', v: 1, at: new Date().toISOString(), ...list, assets: files.map((a) => ({ id: a.id, name: a.name, kind: a.kind, type: a.blob.type, size: a.blob.size })) }; const j = new TextEncoder().encode(JSON.stringify(list)), n = new DataView(new ArrayBuffer(4)); n.setUint32(0, j.length, true); return new Blob([MAGIC, n.buffer, j, ...files.map((a) => a.blob)], { type: 'application/octet-stream' });
    },
    is: async (f) => (await f.slice(0, MAGIC.length).text()) === MAGIC,
    // শুধু পড়ে আর যাচাই করে, কিছু জমা করে না
    read: async (f) => {
      if (!(await B3.backup.is(f))) throw oops('notall'); const at = MAGIC.length, n = f.size >= at + 4 ? new DataView(await f.slice(at, at + 4).arrayBuffer()).getUint32(0, true) : 0; if (!n || at + 4 + n > f.size) throw oops('cut');
      let j, project = null; try { j = JSON.parse(await f.slice(at + 4, at + 4 + n).text()); } catch (_) { throw oops('cut'); } if (!j || j.type !== 'all') throw oops('notall'); if (!(j.v <= 1)) throw oops('newer'); let pos = at + 4 + n; const assets = [];
      for (const a of arr(j.assets)) { if (!a || !Number.isInteger(a.size) || a.size < 0 || pos + a.size > f.size) throw oops('cut'); const from = pos; pos += a.size; if (ID.test(a.id) && KINDS.includes(a.kind)) assets.push({ id: a.id, name: str(a.name, 200) || a.kind, kind: a.kind, blob: f.slice(from, pos, /^(image|audio|video|model)\/[\w.+-]+(;[\w=. "-]+)*$|^application\/(json|octet-stream)$/.test(a.type) ? a.type : '') }); }
      if (pos !== f.size) throw oops('cut'); if (j.project) try { project = B3.normalize(j.project); } catch (_) { throw oops('cut'); }
      const projects = []; for (const x of arr(j.projects)) { if (!x || !ID.test(x.id) || typeof x.json !== 'string') continue; try { B3.normalize(JSON.parse(x.json)); projects.push(x); } catch (e) { if (e.kind === 'newer') throw e; throw oops('cut'); } }
      return { project, projects, cur: str(j.cur, 60), draft: j.draft && typeof j.draft === 'object' ? j.draft : null, chars: arr(j.chars).filter((c) => c && ID.test(c.id) && c.p), cats: { cats: arr(j.cats && j.cats.cats), of: (j.cats && j.cats.of) || {} }, faces: arr(j.faces).filter((x) => x && x.f), words: B3.cleanWords(j.words), voices: B3.cleanVoices(j.voices), scenes: B3.cleanScenes(j.scenes), assetmeta: j.assetmeta, real: j.real && typeof j.real === 'object' ? j.real : null, assets };
    },
    // চরিত্র, ভাব, ছবি, মডেল, শব্দ যোগ করে। প্রজেক্ট আর খসড়া কে বসাবে তা ডাকে যে সে ঠিক করে। ফেরত: কয়টা যোগ হলো, bad: যাদের আনা গেল না
    add: async (r) => {
      const put = [], bad = [], n = { files: 0, chars: 0, faces: 0, videos: 0, map: {} };
      try { for (const a of r.assets) if (!B3.asset(a.id)) { await B3.putAsset({ ...a, blob: new Blob([await a.blob.arrayBuffer()], { type: a.blob.type }) }); put.push(a.id); } } catch (e) { for (const id of put) await B3.dropAsset(id); throw e; } // জায়গা না হলে আধখানা কিছু থাকে না
      await B3.loadAssets(); n.files = put.length; { const v = await B3.projects.in(r.projects || []); n.videos = v.n; n.map = v.map; } n.real = r.real && B3.real ? await B3.real.in(r.real) : 0;
      const L = [...B3.myChars], same = (a, b) => JSON.stringify(a) === JSON.stringify(b), fresh = [];
      for (const c of r.chars) { if (L.some((x) => x.id === c.id)) continue; const p = D().cleanChar(c.p, []); if (!p || (p.src && !B3.asset(p.src))) { bad.push(str(c.name, 60)); continue; } const name = D().cleanName(c.name); if (L.some((x) => x.name === name && same(x.p, p))) continue; fresh.push({ id: c.id, name, p }); }
      for (const c of fresh) { c.name = D().freeName(c.name); B3.myChars = [...B3.myChars, c]; } if (fresh.length) await B3.store.set('mychars', B3.myChars); n.chars = fresh.length;
      const mine = new Set([...fresh.map((c) => 'c:' + c.id), ...put.map((id) => 'a:' + id)]); for (const c of r.cats.cats) { const name = str(c && c.name, 40); if (!name) continue; const id = await B3.addMyCat(name); for (const [k, v] of Object.entries(r.cats.of)) if (v === c.id && mine.has(k)) await B3.setMyCat(k, id); }
      for (const x of r.faces) if (!B3.myFaces.some((y) => y.name === str(x.name, 40) && same(y.f, B3.cleanFace(x.f)))) { await D().keepFace(x.name, x.i, x.f); n.faces++; }
      const have = new Set(B3.myWords.map((e) => e.w)), W = r.words.filter((e) => !have.has(e.w)), VO = r.voices.filter((v) => !B3.myVoices.some((x) => x.id === v.id || (x.name === v.name && same(x.v, v.v)))); if (W.length) await B3.saveWords([...B3.myWords, ...W]); if (VO.length) await B3.saveVoices([...B3.myVoices, ...VO]); const SC = (r.scenes || []).filter((x) => !B3.myScenes.some((y) => y.id === x.id)); if (SC.length) await B3.saveMyScenes([...B3.myScenes, ...SC]); if (r.assetmeta) await B3.ASSETS.merge(r.assetmeta); return { ...n, bad };
    }
  };
})(window.B3);
