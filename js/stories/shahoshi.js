/* stories/shahoshi.js: নিজের লেখা ৩০ সেকেন্ডের মজার গল্প। টুটুল বলে সে ভূতকে ভয় পায় না, তারপর ঝোপ নড়ে ওঠে... */
(function (B3) {
  'use strict';
  const { ch, pr, tx, shots, sc, snd, proj, L } = B3.tplKit, PI = Math.PI;
  const tutul = (x, z, ry, o) => ch('bnTutul', x, z, ry, { name: 'টুটুল', ...o }), mitu = (x, z, ry, o) => ch('bnMitu', x, z, ry, { name: 'মিতু', ...o });
  const night = { time: 'night', weather: 'fireflies', amb: 'a:night', light: 1.9 }, bush = () => pr('bush', 1.9, -0.1, 0, 1.2), lamp = () => pr('hariken', -1.7, 0.6, 0, 1.2);

  const scenes = () => [
    sc('village', 9, { ...night, trans: 'circle', texts: [tx(0.2, 2.2, 'সাহসী টুটুল', { style: 'art', size: 1.5 })], objs: [
      bush(), lamp(),
      tutul(0.55, 0.5, -0.4, { acts: [['akimbo', 0.4, 4.2]], faces: [['proud', 0, 5.4], ['fear', 5.8, 3.2]], says: [[1.2, 3, 'আমি ভূতকে একদম ভয় পাই না!', 'I am not scared of ghosts at all!']] }),
      mitu(-0.75, 0.5, 0.5, { acts: [['point', 5, 3]], faces: [['sly', 0, 4.6], ['surprise', 4.8, 4.2]], says: [[5, 3, 'তাহলে ঝোপে ওটা কী নড়ে?', "Then what's moving in that bush?"]] })
    ], audio: [snd('s:whoosh', 4.5, 1, 0.5)], cam: shots(9, [0, 'two'], [4.7, 'full', 0.5]) }),

    sc('village', 10, { ...night, objs: [
      pr('bush', 1.9, -0.1, 0, 1.2, {}, { path: [[0, 1.9, -0.1, 0], [0.4, 1.85, -0.1, 0.1], [0.7, 1.96, -0.1, -0.1], [1, 1.85, -0.1, 0.1], [1.3, 1.95, -0.1, -0.1], [1.6, 1.9, -0.1, 0]] }), lamp(),
      pr('cat', 2.9, -0.4, 0, 1.1, { color: '#e8a04c' }, { path: [[0, 2.9, -0.5, 0], [4, 2.9, -0.5, 0], [4.8, 2.5, 0.8, -0.6], [5.8, 1.25, 1.1, -1.1], [6.1, 1.25, 1.1, -0.5]] }),
      tutul(0.4, 0.5, 0.6, { acts: [['shiver', 0.4, 4.4], ['shy', 6.6, 3]], faces: [['fear', 0, 5.4], ['surprise', 5.4, 1.2], ['worried', 6.6, 3.4]], says: [[1.2, 2.6, 'কে? কে ওখানে?', "Who? Who's there?"]] }),
      mitu(-0.85, 0.5, 0.5, { acts: [['laugh', 6, 3.6]], faces: [['fear', 0, 5.2], ['laugh', 5.8, 4.2]], says: [[6.2, 2.8, 'হা হা! এটা তো বিড়াল!', "Ha ha! It's just a cat!"]] })
    ], audio: [snd('s:drumroll', 2.6, 1.8, 0.4), snd('s:boing', 5, 1, 0.6)], cam: shots(10, [0, 'mid', 0.5], [3.9, 'full', 0.7], [6, 'two', 0.2]) }),

    sc('village', 11, { ...night, texts: [tx(8.2, 2.6, 'সাহসী টুটুল!', { style: 'box', bg: '#1f7a6a', size: 0.85, y: 0.16, anim: 'pop' })], objs: [
      bush(), lamp(),
      ch('bnDada', -0.1, -0.7, 0, { name: 'দাদাজান', acts: [['laugh', 7, 3.8]], faces: [['normal', 0, 6], ['laugh', 6.6, 4.4]], says: [[0.8, 2.4, 'এত রাতে বাইরে কে রে?', 'Who is out so late?'], [6.8, 3, 'ভূত নয় রে, আমি তোর দাদু!', "Not a ghost, I'm your grandpa!"]] }),
      tutul(0.75, 0.7, 0, { path: [[0, 0.75, 0.7, 0], [2.4, 0.75, 0.7, 0], [3, 0.75, 0.7, -2.4], [4.2, 0.75, 0.7, -2.4], [4.5, 0.75, 0.8, PI / 2], [6.4, 6.6, 1, PI / 2]], acts: [['jump', 3.1, 1]], faces: [['fear', 0.8, 10]], says: [[3.4, 2.4, 'ওরে বাবা! ভূত!', 'Oh no! A ghost!']] }),
      mitu(-1, 0.6, 0.2, { acts: [['facepalm', 7.2, 2.6]], faces: [['surprise', 0.8, 5], ['laugh', 6, 5]] })
    ], audio: [snd('s:thunder', 0.5, 1.4, 0.35), snd('s:whoosh', 4.4, 1, 0.7), snd('s:tada', 8.2, 2, 0.5)], cam: shots(11, [0, 'full', 0, 0], [3.1, 'mid', 0.6], [4.3, 'full'], [6.6, 'two', -0.5, 0]) })
  ];

  B3.addStory({
    id: 'shahoshi', n: ['সাহসী টুটুল', 'Brave Tutul'], d: ['ভূতের ভয় নিয়ে ৩০ সেকেন্ডের মজার গল্প', 'A funny 30-second ghost scare'],
    f: () => proj(L('সাহসী টুটুল', 'Brave Tutul'), 'suspense', scenes())
  });
})(window.B3);
