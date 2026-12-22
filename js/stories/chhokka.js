/* stories/chhokka.js: নিজের লেখা গল্প। পাড়ার ক্রিকেটে গোলুকে কেউ নিতে চায় না, তারপর...
   পেশার মানুষ আর তাদের কাজ (batting, bowling, callOut, drink, stopHand, takePhoto, handshake) কীভাবে লিখতে হয় তার নমুনাও। */
(function (B3) {
  'use strict';
  const { ch, pr, tx, shots, sc, snd, proj, L } = B3.tplKit, PI = Math.PI;
  const golu = (x, z, ry, o) => ch('chubbyBoy', x, z, ry, { name: 'গোলু', ...o }), rumi = (x, z, ry, o) => ch('girlCricketer', x, z, ry, { name: 'রুমি', ...o, p: { years: 13, ...o.p } });
  const kaka = (x, z, ry, o) => ch('teaBoy', x, z, ry, { name: 'চা কাকা', ...o }), bat = { hand: 'bat' }, free = { hand: 'none' };
  const ball = (path) => pr('ball', 0, 0, 0, 0.11, { color: '#b3202a' }, { path });

  const scenes = () => [
    sc('tt-math', 10, { time: 'morning', amb: 'a:birds', trans: 'circle', texts: [tx(0.2, 2.2, 'ছক্কা!', { style: 'art', size: 1.7 })], objs: [
      rumi(0.8, 0.5, -0.5, { acts: [['akimbo', 5.6, 4]], faces: [['think', 2.6, 3], ['sly', 5.6, 4.4]], says: [[5.8, 3.4, 'তুমি দৌড়াতে পারবে তো?', 'But can you run?']], p: free }),
      golu(-3.4, 0.5, PI / 2, { path: [[0, -3.4, 0.5, PI / 2], [2, -0.8, 0.5, PI / 2], [2.3, -0.8, 0.5, 0.5]], acts: [['explain', 2.6, 2.8], ['shy', 6.4, 3]], faces: [['happy', 0, 5.6], ['sad', 6, 4]], says: [[2.5, 3, 'আমাকেও খেলায় নাও না!', 'Please let me play too!']] })
    ], cam: shots(10, [0, 'full'], [2.4, 'mid', -0.7], [5.6, 'two']) }),
    sc('tt-math', 10, { time: 'morning', amb: 'a:birds', objs: [
      pr('teastall', 4.2, -1.6, -0.5),
      kaka(1.5, 0.2, -0.5, { acts: [['drink', 0.2, 2.8], ['talk', 3.4, 3]], faces: [['happy', 3.2, 6.8]], says: [[3.3, 3, 'একটা সুযোগ দাও ওকে!', 'Give the boy a chance!']] }),
      golu(-1.4, 0.5, 0.4, { acts: [['holdEars', 0.4, 2.6], ['cheer', 7, 2.6]], faces: [['sad', 0, 3.4], ['surprise', 3.6, 2.6], ['happy', 6.4, 3.6]] }),
      rumi(0.05, 0.6, 0, { acts: [['chinRub', 3.6, 2.4], ['point', 6.8, 2]], faces: [['think', 3.4, 3], ['happy', 6.6, 3.4]], says: [[6.8, 2.6, 'আচ্ছা, ব্যাট ধরো!', 'All right, take the bat!']], p: free })
    ], cam: shots(10, [0, 'full'], [3.2, 'mid', 1.4, 0.2], [6.7, 'two', -0.6]) }),
    sc('tt-math', 9, { time: 'morning', amb: 'a:birds', texts: [tx(4.2, 2.6, 'ছক্কা!', { style: 'art', size: 2 })], objs: [
      golu(1.7, 0.6, -PI / 2 + 0.4, { p: bat, acts: [['batting', 2.05, 2.4], ['cheer', 5, 3.8]], faces: [['think', 0, 3], ['surprise', 3.2, 1.4], ['laugh', 4.7, 4.3]] }),
      rumi(-2.4, 0.6, PI / 2, { p: free, acts: [['bowling', 1.6, 1.9], ['clap', 5.4, 3]], faces: [['sly', 0, 3], ['surprise', 3.2, 2], ['happy', 5.2, 3.8]] }),
      kaka(0.1, -1.6, 0.1, { p: free, acts: [['callOut', 4.4, 2.8]], faces: [['surprise', 3.2, 1.2]], says: [[4.5, 2.6, 'ছক্কা! ছক্কা!', 'Six! Six!']] }),
      ball([[0, -2.35, 0.75, 0, -9], [2.38, -2.35, 0.75, 0, -9], [2.4, -1.9, 0.75, 0, 1.2], [3.2, 1.15, 0.8, 0, 0.35], [3.7, -0.6, 0, 0, 3.2], [4.4, -4, -2, 0, 5.4], [5.2, -8, -5, 0, 7]])
    ], audio: [snd('s:drumroll', 0.4, 1.8, 0.4), snd('s:pop', 3.2, 1, 0.9), snd('s:whoosh', 3.3, 1, 0.7), snd('s:clap', 4.8, 2.5, 0.6)], cam: shots(9, [0, 'full'], [4.4, 'mid', 0.1, -1.5], [6.8, 'full']) }),
    sc('city', 11, { time: 'noon', amb: 'a:city', trans: 'slide', objs: [
      ch('police', 0.9, 0.5, -0.45, { name: 'পুলিশ কাকু', p: { hand: 'crball' }, acts: [['stopHand', 0.3, 0.1], ['lookAround', 0.4, 2], ['laugh', 7.8, 2.2]], faces: [['angry', 0, 4], ['think', 4, 3.4], ['laugh', 7.4, 3.6]], says: [[0.6, 2.6, 'এই বল কার?', 'Whose ball is this?'], [7.6, 2.8, 'দারুণ মেরেছ তো!', 'What a great shot!']] }),
      golu(-0.75, 0.6, 0.5, { acts: [['holdEars', 3.6, 3.4], ['jump', 9.2, 1.6]], faces: [['fear', 0, 7.2], ['happy', 7.8, 3.2]], says: [[3.7, 3.2, 'মাফ করবেন কাকু, আমার!', 'Sorry sir, it is mine!']] }),
      rumi(-1.9, 0.2, 0.5, { p: free, acts: [['nailBite', 1, 4]], faces: [['fear', 0, 7], ['happy', 7.8, 3.2]] })
    ], audio: [snd('s:boing', 0.3, 1, 0.5)], cam: shots(11, [0, 'mid', 0.9], [3.5, 'two', -1], [7.4, 'full']) }),
    sc('tt-math', 11, { time: 'evening', amb: 'a:birds', weather: 'confetti', texts: [tx(6.6, 4, 'সবাইকে খেলতে দিন', { style: 'box', bg: '#1f7a6a', size: 0.85, y: 0.16, anim: 'up' })], objs: [
      rumi(-0.36, 0.33, PI / 2, { p: free, path: [[0, -0.36, 0.33, PI / 2], [5.2, -0.36, 0.33, PI / 2], [6, -0.65, 0.4, 0.3]], acts: [['handshake', 0.6, 4]], faces: [['happy', 0, 11]], says: [[0.7, 3, 'তুমি আমাদের দলে, গোলু!', 'You are on our team, Golu!']] }),
      golu(0.36, 0.62, -PI / 2, { path: [[0, 0.36, 0.62, -PI / 2], [5.2, 0.36, 0.62, -PI / 2], [6, 0.65, 0.6, -0.3]], acts: [['handshake', 0.6, 4], ['cheer', 6.4, 4]], faces: [['happy', 0, 6], ['laugh', 6, 5]], says: [[4, 2.2, 'কাল আবার খেলব!', 'Let us play again tomorrow!']] }),
      ch('journalist', 2.5, 1.1, -1.1, { name: 'সাংবাদিক', acts: [['takePhoto', 5, 5]], faces: [['happy', 0, 11]] }),
      kaka(-1.8, 0, 0.5, { acts: [['drink', 1.6, 3], ['wave', 6.4, 3]], faces: [['happy', 0, 11]] })
    ], audio: [snd('s:tada', 6.4, 2, 0.6)], cam: shots(11, [0, 'two'], [3.8, 'mid', 0.3], [6.2, 'full']) })
  ];

  B3.addStory({
    id: 'chhokka', n: ['ছক্কা!', 'Six!'], d: ['পাড়ার ক্রিকেট, নতুন মানুষদের নিয়ে', 'Neighbourhood cricket with the new people'],
    f: () => proj(L('ছক্কা!', 'Six!'), 'kids', scenes())
  });
})(window.B3);
