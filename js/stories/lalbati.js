/* stories/lalbati.js: নিজের লেখা ১ মিনিটের থ্রিলার। রাত বারোটায় নিজের নম্বর থেকেই ফোন আসে; সেই সাবধানবাণীতে রাফি ট্রেন থেকে বাঁচে। শেষে সে বোঝে, ফোনটা তাকেই করতে হবে। */
(function (B3) {
  'use strict';
  const { ch, pr, tx, shots, sc, snd, proj, L } = B3.tplKit, PI = Math.PI;
  const rafi = (x, z, ry, o) => ch('nakshaBoy', x, z, ry, { name: 'রাফি', ...o, p: { hand: 'phone', ...(o.p || {}) } });
  const lokta = (x, z, ry, o) => ch('bnDada', x, z, ry, { name: 'অচেনা লোক', ...o });
  // নায়ক খাটো: তার কাছের শটে (mid, close) ক্যামেরা নিচে নামে; বুড়োর শট (x -0.8) আগের মতো
  const low = (...a) => { const c = shots(...a); for (const k of c.keys) if (k.p[2] - k.q[2] < 3.4 && k.q[0] !== -0.8) { k.p[1] -= 0.3; k.q[1] -= 0.27; } return c; };
  const night = { time: 'night', amb: 'a:night', light: 1.7, filter: 'cool' };

  const pass = (d) => B3.VEH.tell(d, { v: 'train', how: 'pass', who: [], see: [] }, new Map()); // পেছনের লাইনে ট্রেন ছুটে যায়

  const scenes = () => [
    // ১. নিজের নম্বর থেকে ফোন
    sc('home', 10, { ...night, light: 0.75, trans: 'fade', texts: [tx(0.2, 2.2, 'রাত বারোটার ফোন', { style: 'art', size: 1.4 })], objs: [
      rafi(0, 0.6, 0.2, { acts: [['phone', 2.6, 7.2]], faces: [['sleepy', 0, 2.4], ['think', 2.4, 3.4], ['fear', 5.9, 4.1]], says: [[2.8, 2.4, 'হ্যালো, কে বলছেন?', 'Hello, who is this?'], [5.9, 3.6, 'এ কী! এটা তো আমার নিজের নম্বর!', "What? This is my own number!"]] })
    ], audio: [snd('s:ding', 1, 1, 0.7), snd('s:ding', 1.9, 1, 0.7), snd('s:drumroll', 5.2, 1.4, 0.3)], cam: low(10, [0, 'full'], [2.6, 'mid', 0], [5.8, 'close', 0, 0.6]) }),

    // ২. সাবধানবাণী
    sc('home', 10, { ...night, light: 0.75, objs: [
      rafi(0, 0.6, -0.2, { acts: [['phone', 0, 6.4], ['shiver', 6.6, 3.2]], faces: [['fear', 0, 10]], says: [[0.5, 3.6, 'কী বললেন? লাল বাতি দেখলে থামব?', 'What? Stop when I see a red light?'], [5.6, 3.4, 'হ্যালো? হ্যালো! লাইন কেটে গেল।', 'Hello? Hello! The line is dead.']] })
    ], audio: [snd('s:thunder', 4.4, 1.6, 0.5)], cam: low(10, [0, 'close', 0, 0.6], [4.3, 'full'], [5.6, 'mid', 0]) }),

    // ৩. কুয়াশার পথে পায়ের শব্দ
    sc('road', 10, { ...night, weather: 'fog', trans: 'fade', objs: [
      rafi(-2.4, 0.6, PI / 2, { path: [[0, -2.4, 0.6, PI / 2], [2.4, 0.2, 0.6, PI / 2], [2.9, 0.2, 0.6, 0.3]], acts: [['lookAround', 3.2, 3]], faces: [['worried', 0, 3], ['fear', 3, 7]], says: [[3.4, 2.8, 'পেছনে কার পায়ের শব্দ?', 'Whose footsteps are behind me?'], [6.8, 2.4, 'কে? কে ওখানে?', "Who? Who's there?"]] })
    ], audio: [snd('s:steps', 0.2, 2.4, 0.4), snd('s:steps', 3, 2.2, 0.8), snd('s:drumroll', 6, 1.6, 0.35)], cam: low(10, [0, 'wide'], [3, 'mid', 0.2], [6.6, 'close', 0.2, 0.6]) }),

    // ৪. হারিকেন হাতে অচেনা লোক
    sc('road', 11, { ...night, weather: 'fog', objs: [
      pr('hariken', -1.6, 0.7, 0, 1.2), pr('railsignal', 2.3, -1.6, 0, 1, { light: 'red' }),
      lokta(-0.8, 0.5, 0.5, { acts: [['stopHand', 0.6, 3.4]], faces: [['angry', 0, 4.6], ['worried', 4.6, 6.4]], says: [[0.7, 2.8, 'দাঁড়াও! আর এক পা নয়!', 'Stop! Not one more step!'], [7, 3.5, 'সামনে রেললাইন, লাল বাতি জ্বলছে!', 'Railway ahead, the red light is on!']] }),
      rafi(0.75, 0.5, -0.5, { acts: [['scared', 0.4, 3.2]], faces: [['fear', 0, 4], ['surprise', 4, 7]], says: [[3.9, 3, 'লাল বাতি? কোথায় লাল বাতি?', 'Red light? Where is it?']] })
    ], audio: [snd('s:thunder', 0, 1.6, 0.6)], cam: low(11, [0, 'two'], [3.9, 'mid', 0.75], [7, 'mid', -0.8]) }),

    // ৫. ট্রেন ছুটে যায় (যানবাহনের ইঞ্জিন বসায়)
    pass(sc('station', 8, { ...night, weather: 'fog', objs: [
      pr('railsignal', 2.4, -1.2, 0, 1, { light: 'red' }),
      rafi(-0.6, 0.8, 0.3, { acts: [['scared', 0.6, 3.4]], faces: [['fear', 0, 8]], says: [[4.6, 2.8, 'আর এক পা দিলেই শেষ!', 'One more step and I was gone!']] })
    ], audio: [snd('s:whoosh', 1.2, 2, 0.8)], cam: low(8, [0, 'wide'], [4.4, 'mid', -0.6, 0.8]) })),

    // ৬. চমক: ফোনটা তাকেই করতে হবে
    sc('road', 11, { ...night, weather: 'fog', trans: 'fade', texts: [tx(8.6, 2.2, 'রাত বারোটা', { style: 'title', size: 1.1, y: 0.16, anim: 'type' })], objs: [
      rafi(0, 0.6, 0.2, { acts: [['lookAround', 0.3, 2.6], ['phone', 5.8, 5.2]], faces: [['surprise', 0, 5.4], ['fear', 5.4, 5.6]], says: [[0.5, 2.8, 'লোকটা কোথায় মিলিয়ে গেল?', 'Where did that man vanish?'], [6, 4.1, 'হ্যালো রাফি? লাল বাতি দেখলে থামবে।', 'Hello Rafi? Stop when you see a red light.']] })
    ], audio: [snd('s:ding', 4.2, 1, 0.8), snd('s:drumroll', 8.8, 1.8, 0.4)], cam: low(11, [0, 'full'], [3.8, 'mid', 0], [6, 'close', 0, 0.6]) })
  ];

  B3.addStory({
    id: 'lalbati', n: ['রাত বারোটার ফোন', 'The midnight call'], d: ['নিজের নম্বর থেকে আসা ফোন নিয়ে ১ মিনিটের থ্রিলার', 'A one-minute thriller about a call from your own number'],
    f: () => proj(L('রাত বারোটার ফোন', 'The midnight call'), 'suspense', scenes())
  });
})(window.B3);
