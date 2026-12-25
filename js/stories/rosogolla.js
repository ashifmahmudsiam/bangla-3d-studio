/* stories/rosogolla.js: নিজের লেখা ১ মিনিটের গল্প। দাদির রসগোল্লা উধাও, দোষ পড়ে টুটুলের ঘাড়ে, আসল চোর দাদু। রাগ, চিৎকার, কান্না, অনুরোধ, ফিসফিস, আফসোস, হাসি সব আছে। */
(function (B3) {
  'use strict';
  const { ch, pr, tx, shots, sc, snd, proj, L } = B3.tplKit;
  const dadi = (x, z, ry, o) => ch('bnDadi', x, z, ry, { name: 'দাদি', ...o }), dadu = (x, z, ry, o) => ch('bnDada', x, z, ry, { name: 'দাদু', ...o, p: { hand: 'none' } });
  const rafi = (x, z, ry, o) => ch('bnRafi', x, z, ry, { name: 'রাফি', ...o, p: { hand: 'none' } }), tutul = (x, z, ry, o) => ch('bnTutul', x, z, ry, { name: 'টুটুল', ...o });
  const day = { time: 'morning', amb: 'a:birds' }, hari = () => [pr('table', 0, -0.75), pr('kolsi', 0, -0.75, 0, 0.75, { color: '#f4efe2' }, { y: 0.79 })];

  const scenes = () => [
    // ১. হাঁড়ি খালি
    sc('home', 8.8, { ...day, trans: 'circle', texts: [tx(0.1, 2.2, 'রসগোল্লা কে খেল?', { style: 'box', bg: '#c4162f', size: 1.25, y: 0.13 })], objs: [
      ...hari(),
      dadi(-0.85, 0.4, 0.4, { acts: [['hayHay', 0.4, 2.4], ['akimbo', 3.4, 5.4]], faces: [['shout', 0, 4.1], ['angry', 4.1, 4.7]], says: [[0.5, 3.6, 'হায় হায়! আমার রসগোল্লা কে খেল?', 'Oh no! Who ate my roshogollas?']] }),
      dadu(0.85, 0.5, -0.4, { acts: [['lookAround', 1, 3], ['shrug', 4.3, 2], ['bellyRub', 6.5, 2.3]], faces: [['worried', 0, 4.1], ['fear', 4.1, 2.2], ['sly', 6.3, 2.5]], says: [[4.1, 1.8, 'আমি তো কিছুই জানি না!', "I don't know anything about it!"]] })
    ], audio: [snd('s:boing', 6.6, 1, 0.5)], cam: shots(8.8, [0, 'two', 0, 0.3], [2.2, 'mid', -0.85], [4.1, 'mid', 0.85], [6.3, 'close', 0.85]) }),

    // ২. দোষ পড়ে টুটুলের ঘাড়ে
    sc('home', 10, { ...day, objs: [
      rafi(-0.75, 0.5, 0.6, { acts: [['point', 0.4, 2.4], ['angry', 7.3, 2.6]], faces: [['angry', 0, 7.1], ['shout', 7.1, 2.9]], says: [[0.4, 2.6, 'টুটুল! এটা তোরই কাজ!', 'Tutul! This is your doing!'], [7.3, 2, 'একদম মিথ্যা বলবি না!', "Don't you dare lie!"]] }),
      tutul(0.75, 0.6, -0.6, { acts: [['scared', 0.6, 2.2], ['cry', 2.9, 4.2], ['scared', 7.3, 2.7]], faces: [['fear', 0, 2.9], ['cry', 2.9, 7.1]], says: [[3, 4.3, 'না ভাইয়া, আমি খাইনি!', "No brother, I didn't eat them!"]] })
    ], cam: shots(10, [0, 'two'], [1.5, 'mid', -0.75], [2.95, 'mid', 0.75, 0.6, 0.85], [7.2, 'two']) }),

    // ৩. টুটুলের অনুরোধ, দাদি থামায়
    sc('home', 8.2, { ...day, objs: [
      rafi(-1.1, 0.4, 0.6, { acts: [['crossArms', 0, 5], ['scratchHead', 5.4, 2.8]], faces: [['angry', 0, 4.8], ['worried', 4.8, 3.4]] }),
      tutul(0.2, 0.7, -0.6, { acts: [['beg', 0.1, 3.2]], faces: [['sad', 0, 8.2]], says: [[0.4, 3, 'দয়া করে আমার কথাটা শোনো!', 'Please, please listen to me!']] }),
      dadi(1.5, 0.3, -0.6, { acts: [['stopHand', 3.6, 2.4]], faces: [['worried', 0, 8.2]], says: [[3.4, 3, 'আহা, ছেলেটাকে বকছিস কেন?', 'Why are you scolding the boy?']] })
    ], cam: shots(8.2, [0, 'mid', 0.2, 0.6], [3.3, 'full', 0.2, 0.4, 0.8], [5.2, 'mid', 1.4, 0.3]) }),

    // ৪. কানে কানে আসল কথা
    sc('home', 10, { ...day, objs: [
      ...hari(),
      tutul(-1.1, 0.7, 0.8, { acts: [['point', 1, 2.4]], faces: [['sly', 0, 10]], says: [[0.4, 3.6, 'দাদি, দাদুর দাড়িতে রস লেগে আছে!', "Grandma, there is syrup in Grandpa's beard!", 'whisper']] }),
      dadi(-0.2, 0.45, -0.7, { faces: [['think', 0, 3.9], ['surprise', 3.9, 6.1]], says: [[4, 2.8, 'কী বললি? দাড়িতে রস?', 'What? Syrup in his beard?']] }),
      dadu(1.45, 0.3, -0.1, { acts: [['bellyRub', 0, 10]], faces: [['happy', 0, 10]], says: [[6.9, 2.1, 'আহা, কী মিষ্টি ছিল!', 'Ah, how sweet they were!']] })
    ], audio: [snd('s:pop', 6.7, 1, 0.5)], cam: shots(10, [0, 'two', -0.6, 0.5, 0.85], [3.9, 'mid', -0.2], [6.7, 'close', 1.45, 0.3]) }),

    // ৫. দাদু পালাতে গিয়ে ধরা
    sc('village', 10.8, { ...day, trans: 'slide', objs: [
      dadu(-0.6, 0.6, 1.57, { path: [[0, -0.9, 0.6, 1.57], [2.6, 0.9, 0.6, 1.57], [3, 0.9, 0.6, -0.5]], acts: [['sneak', 0, 2.6], ['holdEars', 3.8, 2.9], ['beg', 6.8, 4]], faces: [['sly', 0, 1.6], ['surprise', 1.6, 2.2], ['sad', 3.8, 7]], says: [[4, 2.8, 'ইশ, কেন যে লোভ করলাম!', 'Oh, why was I so greedy!'], [6.9, 2, 'এবারের মতো মাফ করে দাও!', 'Please forgive me this once!']] }),
      dadi(-1.5, 0.2, 0.7, { path: [[0, -3, 0.2, 1.57], [1.4, -0.9, 0.2, 1.57], [1.8, -0.9, 0.2, 0.6]], acts: [['point', 1.8, 1.8], ['akimbo', 3.8, 7]], faces: [['shout', 0, 3.8], ['angry', 3.8, 5], ['sly', 8.8, 2]], says: [[0.5, 3.4, 'এই বুড়ো! দাঁড়াও বলছি!', 'Hey old man! Stop right there!']] })
    ], audio: [snd('s:whoosh', 0.2, 1, 0.4)], cam: shots(10.8, [0, 'full', -0.2, 0.4, 0.85], [3.8, 'mid', 0.9, 0.6], [6.8, 'two', 0, 0.4], [8.9, 'mid', -0.9, 0.2, 0.85]) }),

    // ৬. মিলমিশ
    sc('village', 12.8, { time: 'evening', amb: 'a:birds', trans: 'fade', weather: 'confetti', texts: [tx(10.1, 2.6, 'না জেনে কাউকে দোষ দিও না', { style: 'box', bg: '#1f7a6a', size: 0.75, y: 0.16, anim: 'pop' })], objs: [
      rafi(-1.7, 0.3, 0.6, { acts: [['holdEars', 0.2, 2.8], ['laugh', 10, 2.8]], faces: [['sad', 0, 3.3], ['happy', 3.3, 6.7], ['laugh', 10, 2.8]], says: [[0.3, 3, 'টুটুল, আমার ভুল হয়ে গেছে!', 'Tutul, I was wrong!']] }),
      tutul(-0.55, 0.7, -0.4, { acts: [['yes', 2.4, 1.4], ['cheer', 7.6, 5]], faces: [['happy', 0, 10], ['laugh', 10, 2.8]], says: [[7.4, 3, 'দাদু, এবার আমিও খাব!', 'Grandpa, I am eating too this time!']] }),
      dadi(0.6, 0.45, -0.2, { acts: [['laugh', 3.3, 4], ['clap', 10, 2.8]], faces: [['happy', 0, 3.2], ['laugh', 3.2, 9.6]], says: [[3.3, 4.1, 'আরেক হাঁড়ি লুকানো আছে!', 'I have another pot hidden away!']] }),
      dadu(1.75, 0.3, -0.5, { acts: [['shy', 0, 7], ['laugh', 10, 2.8]], faces: [['worried', 0, 4], ['excited', 4, 6], ['laugh', 10, 2.8]] })
    ], audio: [snd('s:tada', 10, 2, 0.5)], cam: shots(12.8, [0, 'two', -1.1, 0.5], [3.25, 'mid', 0.6], [7.35, 'mid', -0.55, 0.7], [9.9, 'full', 0, 0.4, 0.8]) })
  ];

  B3.addStory({
    id: 'rosogolla', n: ['রসগোল্লা কে খেল?', 'Who ate the roshogollas?'], d: ['দাদি, দাদু, রাফি আর টুটুলের ১ মিনিটের গল্প: রাগ, কান্না, আফসোস আর হাসি', 'A 1-minute family story: anger, tears, regret and laughter'],
    f: () => proj(L('রসগোল্লা কে খেল?', 'Who ate the roshogollas?'), 'kids', scenes())
  });
})(window.B3);
