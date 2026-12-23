/* pack.js: "প্যাক" মানে এক দল চরিত্র আর তাদের সবকিছু (মুখ, গলা, জিনিস, জায়গা, নমুনা গল্প) এক ফাইলে।
   নতুন দল বানাতে: js/packs/<নাম>.js ফাইলে একবার B3.addPack({...}) ডাকুন, আর index.html ও dev/gallery.html এ এক লাইন যোগ করুন।
   অন্য কোনো ফাইলে হাত দিতে হয় না; এডিটরের বোতাম, তালিকা, ছবি নিজে আসে। নমুনা: js/packs/tungtang.js

   B3.addPack({
     id: 'tungtang',                 // ছোট হাতের ইংরেজি, কখনো বদলাবেন না (সেভ করা প্রজেক্ট এটা খোঁজে)
     prefix: 'tt',                   // এই দলের সব চরিত্র, জিনিস, জায়গার id এর শুরু: tt-...
     n: ['বাংলা', 'English'],
     races, hair, heads, necks, hands,   // B3.CHAR_EXT এ যায়: { id: { n, ... } }
     voices,                         // { id: { n, hz, form, wob... } } (voice.js এর KINDS)
     props:  [[id, n, build, fields, anim]],
     places: [[id, n, cam, groundColor, build, options]],
     chars:  [[id, n, { যা আলাদা }]],
     stories:[{ id, n, d, f }]       // টেমপ্লেট, B3.tplKit দিয়ে; voice: true দিলে খোলার সাথে সাথে কণ্ঠ তৈরি হয়
   }) */
(function (B3) {
  'use strict';
  B3.PACKS = [];
  B3.addPack = (k) => {
    const X = B3.CHAR_EXT, pid = (id) => k.prefix + '-' + id, oops = (m) => { throw new Error('pack "' + k.id + '": ' + m); };
    if (!/^[a-z][a-z0-9]*$/.test(k.id || '') || !/^[a-z][a-z0-9]*$/.test(k.prefix || '')) oops('id / prefix শুধু ছোট হাতের ইংরেজি অক্ষর ও সংখ্যা');
    if (B3.PACKS.some((q) => q.id === k.id || q.prefix === k.prefix) || (B3.STORIES && B3.STORIES[k.id]) || B3.PROP_CATS[k.id]) oops('এই id বা prefix আগে থেকেই আছে');
    const named = (n, id) => { if (!Array.isArray(n) || n.length !== 2) oops(id + ': নাম [বাংলা, English] আকারে দিন'); };
    named(k.n, k.id);

    // মুখ, চুল, মাথা, গলা ও হাতের জিনিস: মূল তালিকায় আর সম্পাদনা প্যানেলে
    const ext = (kind, list, fields) => Object.entries(list || {}).forEach(([id, d]) => {
      named(d.n, id); if (X[kind][id]) oops(kind + ' "' + id + '" আগে থেকেই আছে'); X[kind][id] = d;
      fields.forEach((f) => { const q = B3.CHAR_FIELDS.find((c) => c.k === f); if (q) q.o.push({ v: id, n: d.n }); });
    });
    ext('race', k.races, ['race']); ext('hair', k.hair, ['hair']); ext('head', k.heads, ['head']); ext('neck', k.necks, ['neck']); ext('hand', k.hands, ['hand', 'hand2']);
    Object.entries(k.voices || {}).forEach(([id, d]) => { named(d.n, id); if (!/^[a-z]+$/.test(id) || B3.VOICES[id]) oops('কণ্ঠ "' + id + '" ঠিক নয় বা আগে আছে'); B3.addVoice(id, d); });

    const props = k.props || [], places = k.places || [], chars = k.chars || [], stories = k.stories || [];
    if (props.length) B3.PROP_CATS[k.id] = k.n;
    props.forEach(([id, n, build, fields = [], anim]) => { named(n, id); if (B3.propDef(pid(id))) oops('জিনিস "' + id + '" দুবার'); B3.addProp(pid(id), k.id, n, build, fields, anim); });
    places.forEach(([id, n, cam, ground, build, o = {}]) => { named(n, id); if (B3.ENVS.some((e) => e.id === pid(id))) oops('জায়গা "' + id + '" দুবার'); B3.ENVS.push({ id: pid(id), pack: k.id, n, cam, ground, b: () => [B3.polish(build(), o)], ...o }); });
    chars.forEach(([id, n, p]) => {
      named(n, id); if (B3.CHAR_PRESETS.some((c) => c.id === pid(id))) oops('চরিত্র "' + id + '" দুবার');
      Object.keys(p).forEach((f) => { if (!(f in B3.CHAR_DEF) && !B3.CHAR_FIELDS.some((q) => q.k === f) && !B3.SHAPE_FIELDS.some((q) => q.k === f) && !['years', 'vp', 'voice'].includes(f)) oops(id + ': "' + f + '" নামে কোনো ঘর নেই'); });
      B3.CHAR_PRESETS.push({ id: pid(id), n, story: k.id, p: { ...B3.CHAR_DEF, style: 'golpo', ...p } });
    });
    stories.forEach((s) => { named(s.n, s.id); named(s.d, s.id); B3.TEMPLATES.push({ ...s, id: pid(s.id), cat: k.n }); });
    B3.PACKS.push({ id: k.id, prefix: k.prefix, n: k.n, props, places, chars, stories });
  };

  /* একটা ভিডিও = js/stories/ এ একটা ফাইল। নিয়ম ও নমুনা: STORY_GUIDE.md
     B3.addStory({ id, n, d, f }): f() পুরো প্রজেক্ট ফেরত দেয়; কণ্ঠ নিজে তৈরি হয় (voice: false দিলে নয়) */
  B3.addStory = (s) => {
    const id = 'st-' + s.id, oops = (m) => { throw new Error('story "' + s.id + '": ' + m); };
    if (!/^[a-z][a-z0-9-]*$/.test(s.id || '')) oops('id শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও -'); if (B3.TEMPLATES.some((q) => q.id === id)) oops('এই id আগে থেকেই আছে');
    for (const n of [s.n, s.d]) if (!Array.isArray(n) || n.length !== 2) oops('n ও d [বাংলা, English] আকারে দিন');
    B3.TEMPLATES.push({ voice: true, cat: ['গল্প', 'Story'], ...s, id, f: () => { const p = s.f(); p.scenes.forEach((d) => d.objs.forEach((o) => (o.says || []).forEach((c) => { c.tts ??= { who: 'auto', speed: 1.2 }; }))); return p; } });
  };
})(window.B3);
