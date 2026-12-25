/* stories/phonekoi.js: নিজের লেখা ৩০ সেকেন্ডের হাসির গল্প। আব্বু ফোনে কথা বলতে বলতেই ফোন খোঁজে; তারপর দাদু চশমা চোখে দিয়েই চশমা খোঁজে, ধরিয়ে দেয় নাতি টুটুল। */
(function (B3) {
  'use strict';
  const { ch, tx, shots, sc, snd, proj, L } = B3.tplKit;
  const abbu = (x, z, ry, o) => ch('bnAbba', x, z, ry, { name: 'আব্বু', ...o, p: { hand: 'phone' } });
  const ammu = (x, z, ry, o) => ch('bnAmmu', x, z, ry, { name: 'আম্মু', ...o, p: { hand: 'none' } });
  const dadu = (x, z, ry, o) => ch('bnDada', x, z, ry, { name: 'দাদু', ...o, p: { glasses: 'round' } }), tutul = (x, z, ry, o) => ch('bnTutul', x, z, ry, { name: 'টুটুল', ...o });
  const day = { time: 'morning', amb: 'a:birds' };

  const scenes = () => [
    // ১. ফোনে কথা বলতে বলতে ফোন খোঁজা
    sc('home', 8, { ...day, trans: 'circle', texts: [tx(0.2, 2.2, 'ফোন কই?', { style: 'art', size: 1.5 })], objs: [
      abbu(0, 0.6, 0.2, { acts: [['q_idle_talkingphone', 0, 8]], faces: [['happy', 0, 4], ['worried', 4, 4]], says: [[0.7, 2.8, 'হ্যালো ভাই, একটু পরে কথা বলি।', 'Hello brother, let us talk later.'], [4.3, 2.6, 'আমার ফোনটা খুঁজে পাচ্ছি না!', "I can't find my phone!"]] })
    ], audio: [snd('s:boing', 6.5, 1, 0.5)], cam: shots(8, [0, 'full'], [2, 'mid', 0], [5.6, 'close', 0, 0.6]) }),

    // ২. আম্মু ধরে ফেলে
    sc('home', 10, { ...day, objs: [
      ammu(-0.75, 0.5, 0.5, { acts: [['akimbo', 0.2, 3], ['point', 6.2, 3]], faces: [['think', 0, 3.4], ['sly', 5.9, 4.1]], says: [[0.4, 2.4, 'সকাল থেকে কী খুঁজছ তুমি?', 'What have you been looking for since morning?'], [6.4, 2.4, 'তাহলে তোমার কানে ওটা কী?', 'Then what is that at your ear?']] }),
      abbu(0.75, 0.5, -0.5, { acts: [['q_idle_talkingphone', 0, 10]], faces: [['worried', 0, 6.4], ['surprise', 7.6, 2.4]], says: [[3.1, 2.8, 'আমার ফোন! সারা ঘরে কোথাও নেই।', "My phone! It's nowhere in the house."]] })
    ], cam: shots(10, [0, 'two'], [3, 'mid', 0.45], [6.1, 'mid', -0.75], [8.3, 'two']) }),

    // ৩. এবার দাদুর পালা; টুটুল ধরিয়ে দেয়
    sc('home', 12, { ...day, texts: [tx(9.4, 2.5, 'ঘরের সবাই সমান!', { style: 'box', bg: '#1f7a6a', size: 0.85, y: 0.16, anim: 'pop' })], objs: [
      abbu(-1.75, 0.2, 0.5, { acts: [['laugh', 9.4, 2.5]], faces: [['surprise', 0, 3.2], ['laugh', 8, 4]], says: [[0.2, 2.2, 'আরে! এটাই তো আমার ফোন!', 'Oh! This is my phone!']] }),
      ammu(1.75, 0.2, -0.5, { acts: [['laugh', 0.4, 2.2], ['clap', 9.4, 2.5]], faces: [['laugh', 0, 12]] }),
      dadu(-0.6, 0.6, 0.4, { acts: [['lookAround', 3.2, 2.8], ['facepalm', 9.2, 2.7]], faces: [['worried', 0, 7.4], ['surprise', 7.4, 4.6]], says: [[3.4, 2.8, 'আমার চশমাটা কোথায় গেল রে?', 'Now where did my glasses go?']] }),
      tutul(0.65, 0.7, -0.5, { acts: [['point', 6.8, 2.2], ['cheer', 9.4, 2.5]], faces: [['happy', 0, 6.6], ['laugh', 6.6, 5.4]], says: [[6.8, 2.5, 'দাদু, চশমা তো তোমার চোখেই!', 'Grandpa, they are on your face!']] })
    ], audio: [snd('s:tada', 9.5, 2, 0.5)], cam: shots(12, [0, 'mid', -1.75, 0.2], [2.9, 'mid', -0.6], [6.5, 'mid', 0.65, 0.7], [9.2, 'full', 0, 0.5, 0.72]) })
  ];

  B3.addStory({
    id: 'phonekoi', n: ['ফোন কই?', 'Where is my phone?'], d: ['আব্বু, আম্মু, দাদু আর টুটুলের ৩০ সেকেন্ডের হাসির গল্প', 'A 30-second family comedy'],
    f: () => proj(L('ফোন কই?', 'Where is my phone?'), 'kids', scenes())
  });
})(window.B3);
