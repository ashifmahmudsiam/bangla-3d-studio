/* stories/sontrash.js: নিজের লেখা গল্প। মাস্তানের দলের আক্রমণে এক গ্রামের পরিবার,
   তারপর গ্রামের মানুষের একতা আর ন্যায়ের লড়াই। ৫ মিনিট, ৩০ দৃশ্য, ৩ ভাগ। */
(function (B3) {
  'use strict';
  const { ch, pr, tx, shots, sc, snd, proj, L } = B3.tplKit, PI = Math.PI;
  const mita = (x, z, ry, o) => ch('studentGirl', x, z, ry, { name: 'মিতা', ...o });
  const sabir = (x, z, ry, o) => ch('studentBoy', x, z, ry, { name: 'সাব্বির', ...o });
  const dadu = (x, z, ry, o) => ch('grandpa', x, z, ry, { name: 'দাদু', ...o });
  const ma = (x, z, ry, o) => ch('villageWife', x, z, ry, { name: 'মা', ...o });
  const sal = (x, z, ry, o) => ch('rickshaw', x, z, ry, { name: 'সালাম', ...o });
  const hasan = (x, z, ry, o) => ch('teenBoy', x, z, ry, { name: 'হাসান', ...o });
  const madam = (x, z, ry, o) => ch('madam', x, z, ry, { name: 'ম্যাডাম', ...o });
  const sir = (x, z, ry, o) => ch('teacher', x, z, ry, { name: 'স্যার', ...o });
  const dalal = (x, z, ry, o) => ch('shop', x, z, ry, { name: 'দোকানদার', ...o });
  const pol = (x, z, ry, o) => ch('police', x, z, ry, { name: 'পুলিশ', ...o });
  const gon = (x, z, ry, o) => ch('farmer', x, z, ry, { name: 'গ্রামবাসী', ...o });
  const nari = (x, z, ry, o) => ch('villageWife', x, z, ry, { name: 'রেহানা', ...o });
  // মাস্তানের দল: কালো পোশাক, হাতে লাঠি
  const musa = (x, z, ry, o = {}) => { const { p, ...r } = o; return ch('uncle', x, z, ry, { name: 'মাস্তান', ...r, p: { hand: 'stick', topColor: '#2b2b2b', bottomColor: '#232323', ...p } }); };
  const musa2 = (x, z, ry, o = {}) => { const { p, ...r } = o; return ch('teenBoy', x, z, ry, { name: 'মাস্তান', ...r, p: { hand: 'stick', topColor: '#3a3030', bottomColor: '#262626', ...p } }); };

  const part1 = () => [
    sc('village', 9, { time: 'morning', amb: 'a:birds', trans: 'circle', texts: [tx(0.2, 2.6, L('আওয়ামীলীগ সন্ত্রাস', 'Awami League terror'), { style: 'art', size: 1.5 })], objs: [
      pr('rickshaw', -6, 1.5, PI / 2, 1, {}, { path: [[0, -5.9, 1.5, PI / 2], [9, 4, 1.5, PI / 2]] }),
      mita(-0.7, 0.6, 0.5, { acts: [['wave', 0.3, 2.2], ['lookAround', 6.2, 2.6]], faces: [['happy', 0, 6.2], ['surprise', 6.2, 2.8]], says: [[0.4, 2.4, 'দাদু, হাটে যাব?', 'Grandpa, shall we go to the market?']] }),
      dadu(0.9, 0.6, -0.5, { acts: [['yes', 0.4, 2], ['lookAround', 6.4, 2.4]], faces: [['happy', 0, 8]], says: [[2.8, 2.6, 'যাব, রিকশা ডাকো।', 'Yes, call a rickshaw.']] })
    ], audio: [snd('s:steps', 6.4, 2, 0.5)], cam: shots(9, [0, 'two'], [3, 'mid', -0.7], [6.4, 'wide']) }),
    sc('haat', 9, { time: 'morning', amb: 'a:birds', objs: [
      dalal(0, 0.5, 0, { acts: [['scared', 0.4, 3], ['holdEars', 4, 4]], faces: [['fear', 0, 9]], says: [[3, 2.6, 'কেন? কী হয়েছে?', 'Why? What happened?']] }),
      musa(-1.2, 0.6, 0.5, { path: [[0, -4.6, 0.6, PI / 2], [2.6, -1.2, 0.6, 0.5]], acts: [['march', 0, 2.6], ['angry', 2.8, 6]], faces: [['angry', 0, 9]], says: [[0.4, 2.4, 'দোকান সব বন্ধ কর!', 'Close all the shops!']] }),
      musa2(1.2, 0.5, -0.5, { acts: [['akimbo', 0.4, 3]], faces: [['sly', 0, 9]] })
    ], cam: shots(9, [0, 'wide'], [3, 'two', -0.6, 0.6], [5.8, 'mid', 0]) }),
    sc('road', 10, { time: 'morning', amb: 'a:birds', objs: [
      pr('rickshaw', -3.2, -0.4, 1.2, 1),
      sal(-1.2, 0.6, 0.5, { acts: [['explain', 0.3, 2.2], ['point', 5.6, 2.4]], faces: [['sad', 0, 3], ['fear', 3, 2.8], ['angry', 5.6, 4]], says: [[0.3, 2.6, 'আমার রিকশা কেন ভাঙছো?', 'Why are you breaking my rickshaw?'], [5.8, 2.6, 'এটা তো সবার রাস্তা!', 'This road belongs to everyone!']] }),
      musa(0.2, 0.6, -0.5, { acts: [['kick', 3.2, 1.6]], faces: [['angry', 0, 10]], says: [[3.2, 2.4, 'দাঁড়াতে মানা!', 'No stopping!']] }),
      musa2(1.3, 0.5, -0.5, { acts: [['fist', 2.6, 2]], faces: [['angry', 0, 10]] })
    ], audio: [snd('s:pop', 3.4, 1, 0.8)], cam: shots(10, [0, 'two', -0.6], [3.4, 'mid', 0.4], [6, 'two', -1]) }),
    sc('road', 9, { time: 'morning', amb: 'a:birds', objs: [
      sal(-0.7, 0.7, 0.4, { acts: [['fall', 0.3, 1.6], ['floor', 2, 7]], faces: [['sad', 0, 4], ['cry', 4, 5]], says: [[6, 2.4, 'ওরা... লাঠি... দল...', 'They... sticks... the mob...']] }),
      mita(4.5, 0.8, PI / 2, { path: [[0, 4.5, 0.8, PI / 2], [1.6, 0.4, 0.8, 0.4]], acts: [['point', 0.4, 2]], faces: [['fear', 0, 9]], says: [[0.6, 2.4, 'সালাম ভাই পড়ে গেছে!', 'Salam brother has fallen!']] }),
      sabir(3.5, 0.6, PI / 2, { path: [[0, 3.5, 0.6, PI / 2], [1.8, -0.1, 0.6, 0.5]], acts: [['explain', 3.2, 2.4]], faces: [['fear', 0, 3.4], ['angry', 3.4, 5.6]], says: [[3.4, 2.4, 'কে মারল, দেখেছো?', 'Who hit you, did you see?']] })
    ], cam: shots(9, [0, 'wide'], [2.2, 'two', 0.3], [5.8, 'mid', -0.7]) }),
    sc('road', 10, { time: 'morning', amb: 'a:birds', objs: [
      sabir(-1, 0.6, 0.5, { acts: [['fist', 0.3, 2.2], ['fall', 3.2, 1.4], ['floor', 4.8, 4.2]], faces: [['angry', 0, 3.2], ['fear', 3.2, 6.8]], says: [[0.3, 2.4, 'লাঠি নামাও!', 'Put down your sticks!']] }),
      musa(0.2, 0.6, -0.5, { acts: [['kick', 2.8, 1.4]], faces: [['angry', 0, 10]], says: [[3, 2.4, 'চলে যা, ছোকরা!', 'Get lost, kid!']] }),
      musa2(1.3, 0.5, -0.5, { acts: [['fist', 1.4, 2]], faces: [['sly', 0, 10]] }),
      gon(-3.6, 0.7, PI / 2, { path: [[0, -3.6, 0.7, PI / 2], [3, -1.8, 0.7, PI / 2]], acts: [['point', 5.6, 2.6]], faces: [['fear', 0, 3], ['angry', 3, 7]], says: [[5.6, 3, 'মানুষ মারা বন্ধ কর!', 'Stop beating people!']] })
    ], audio: [snd('s:pop', 3.2, 1, 0.7)], cam: shots(10, [0, 'two', -0.4], [3.2, 'mid', 0.3], [6, 'full']) }),
    sc('school', 10, { time: 'morning', amb: 'a:birds', objs: [
      madam(-0.9, 0.5, 0.4, { acts: [['point', 0, 2.8]], faces: [['fear', 0, 3.4], ['happy', 3.6, 6.4]], says: [[0.3, 2.8, 'ভেতরে এসো, দরজা লাগাও!', 'Come inside, bolt the door!']] }),
      ch('kid6', 0.4, 0.5, -0.4, { acts: [['holdEars', 0.4, 3.6]], faces: [['fear', 0, 10]], says: [[3.4, 2.4, 'ভয় লাগছে!', 'I am scared!']] }),
      mita(1.4, 0.7, -0.3, { acts: [['shiver', 0.5, 4]], faces: [['fear', 0, 8], ['sad', 4, 6]] }),
      sir(0.1, 1, 0, { acts: [['explain', 5.4, 2.6]], faces: [['fear', 0, 5.4], ['happy', 5.4, 4.6]], says: [[5.6, 3, 'শান্ত হও, আমি আছি।', 'Stay calm, I am here.']] })
    ], audio: [snd('s:knock', 2.2, 1.2, 0.5)], cam: shots(10, [0, 'full'], [3.2, 'two', -0.9], [6.2, 'mid', 0]) }),
    sc('road', 10, { time: 'noon', amb: 'a:city', objs: [
      pr('bus', 0, -2.4, 0, 1),
      ch('driver', -1.2, 0.5, 0.4, { name: 'বাসচালক', acts: [['point', 0.2, 2.6]], faces: [['angry', 0, 3.2], ['fear', 3.2, 6.8]], says: [[0.4, 2.6, 'পথ আটকাচ্ছে কেন?', 'Why are you blocking the road?']] }),
      musa(0.2, 0.5, -0.5, { acts: [['march', 0, 2.8], ['angry', 2.8, 7.2]], faces: [['angry', 0, 10]], says: [[3.2, 2.6, 'বাস চলবে না!', 'The bus will not move!']] }),
      ch('aunt', 1.2, 0.8, 0.2, { name: 'যাত্রী', acts: [['cry', 5.6, 3.4]], faces: [['fear', 0, 5.6], ['cry', 5.6, 4.4]], says: [[5.8, 3, 'আমার বাচ্চা অসুস্থ!', 'My child is sick!']] })
    ], cam: shots(10, [0, 'full'], [3.2, 'mid', -1.2], [6, 'two', 0.8]) }),
    sc('home', 9, { time: 'evening', objs: [
      sabir(-0.6, 0.6, 0.4, { faces: [['sad', 0, 9]], says: [[3.4, 2.8, 'পরে দেখব, সালাম ভাই?', 'Later, what about Salam brother?']] }),
      ma(0.8, 0.6, -0.5, { acts: [['checkup', 0.3, 2.6]], faces: [['sad', 0, 3.4], ['think', 3.4, 5.6]], says: [[0.4, 2.8, 'হাতটা দেখি, ব্যথা করে?', 'Let me see your hand, does it hurt?']] }),
      dadu(0.2, 1, -0.1, { acts: [['handsFold', 6, 3]], faces: [['sad', 0, 9]], says: [[6.2, 2.6, 'শান্ত থাকো, দাদুভাই।', 'Stay calm, my child.']] })
    ], cam: shots(9, [0, 'two', -0.6], [3.4, 'mid', -0.6], [6.2, 'two', 0.3]) }),
    sc('village', 10, { time: 'night', amb: 'a:night', filter: 'cool', objs: [
      pr('chair', 0.5, -0.9, 0.3),
      pr('flowers', -2.2, -0.5, 0.4, 0.8),
      pr('lamp', -2.6, -0.9, 0),
      ma(-1.2, 0.6, 0.5, { acts: [['cry', 0.6, 4]], faces: [['cry', 0, 10]], says: [[0.6, 3, 'সালাম ভাই আর নেই...', 'Salam brother is gone...']] }),
      dadu(-0.1, 0.7, -0.3, { acts: [['handsFold', 3.8, 3]], faces: [['sad', 0, 10]], says: [[4.4, 3, 'এমন সন্ত্রাস সহ্য করা যায় না।', 'Such violence cannot be tolerated.']] }),
      mita(1, 0.6, -0.4, { acts: [['cry', 0.5, 4.5]], faces: [['sad', 0, 10]] }),
      nari(1.7, 0.9, -0.4, { acts: [['hold', 0.4, 3]], faces: [['sad', 0, 10]], says: [[7.4, 2.6, 'আমরা ন্যায় চাই।', 'We want justice.']] })
    ], cam: shots(10, [0, 'full'], [3.6, 'two', -0.2], [6.6, 'mid', 1]) }),
    sc('village', 10, { time: 'night', amb: 'a:night', trans: 'fade', objs: [
      sir(-1, 0.6, 0.5, { acts: [['phone', 0.4, 3.4]], faces: [['think', 0, 4.2], ['happy', 4.2, 5.8]], says: [[0.4, 3, 'প্রমাণ রাখি, পুলিশ ডাকি!', 'Let us keep proof and call the police!']] }),
      sabir(0.1, 0.6, -0.5, { acts: [['fist', 6.8, 3]], faces: [['sad', 0, 7.4], ['happy', 7.4, 1.6]], says: [[7.4, 2.4, 'আর ভয় পাব না!', 'I will not be afraid anymore!']] }),
      gon(1.1, 0.5, -0.4, { acts: [['fist', 4, 3]], faces: [['angry', 0, 4], ['happy', 4, 6]], says: [[4.2, 2.8, 'আমরা সবাই একসাথে আছি!', 'We all stand together!']] })
    ], cam: shots(10, [0, 'two', 0], [4, 'mid', 1.1], [7, 'full']) })
  ];

  const part2 = () => [
    sc('road', 10, { time: 'morning', amb: 'a:birds', objs: [
      dalal(-1.1, 0.6, 0.5, { acts: [['scared', 0.4, 3], ['holdEars', 4, 3]], faces: [['fear', 0, 10]], says: [[0.4, 2.8, 'আবার ওরা এসেছে!', 'They are back again!']] }),
      musa(0.2, 0.6, -0.5, { acts: [['march', 0, 3], ['angry', 3, 7]], faces: [['angry', 0, 10]], says: [[3.4, 2.8, 'সব বন্ধ, কেউ বের হবে না!', 'All closed, nobody comes out!']] }),
      musa2(1.3, 0.5, -0.5, { acts: [['akimbo', 0.4, 4]], faces: [['sly', 0, 10]] })
    ], cam: shots(10, [0, 'two', -1], [3.4, 'mid', 0.2], [6.8, 'two', 0.8]) }),
    sc('school', 10, { time: 'morning', amb: 'a:birds', objs: [
      madam(-0.9, 0.5, 0.4, { acts: [['explain', 3.4, 2.8]], faces: [['fear', 0, 3.4], ['happy', 3.4, 6.6]], says: [[3.6, 3, 'চুপচাপ থাকো, কিছু হবে না।', 'Stay quiet, nothing will happen.']] }),
      mita(0.2, 0.6, -0.4, { acts: [['point', 0.2, 2.4]], faces: [['fear', 0, 10]], says: [[0.4, 2.8, 'ম্যাডাম, বাইরে কী হচ্ছে?', 'Madam, what is happening outside?']] }),
      ch('kid6', 1.2, 0.7, -0.3, { acts: [['bellyRub', 6.8, 2.6]], faces: [['sad', 0, 10]] })
    ], audio: [snd('s:knock', 1.8, 1.4, 0.5), snd('s:thunder', 6.2, 2, 0.4)], cam: shots(10, [0, 'full'], [3.5, 'two', -0.9], [7, 'mid', 1.2]) }),
    sc('road', 10, { time: 'morning', amb: 'a:birds', objs: [
      nari(-0.9, 0.6, 0.5, { acts: [['akimbo', 0, 4], ['crossArms', 4.2, 5]], faces: [['angry', 0, 10]], says: [[0.4, 3, 'মানুষ মেরে কী পাবেন?', 'What do you gain by beating people?'], [6.8, 3, 'আমি ভয় পাই না।', 'I am not afraid.']] }),
      musa(0.3, 0.6, -0.5, { acts: [['angry', 0, 10]], faces: [['angry', 0, 10]], says: [[3.8, 2.6, 'সর, নইলে ভাগ্য খারাপ!', 'Move, or you will regret it!']] }),
      musa2(1.4, 0.5, -0.5, { acts: [['fist', 0.6, 2]], faces: [['angry', 0, 10]] })
    ], cam: shots(10, [0, 'two', -0.6], [3.6, 'mid', -0.9], [6.8, 'two', -0.2]) }),
    sc('home', 10, { time: 'noon', objs: [
      sabir(-0.8, 0.6, 0.5, { acts: [['fist', 0.2, 2.6]], faces: [['angry', 0, 3.6], ['sad', 3.6, 6.4]], says: [[0.4, 3, 'আমি যাব, বন্ধুরা একা!', 'I will go, my friends are alone!']] }),
      dadu(0.8, 0.6, -0.5, { acts: [['stopHand', 3.8, 3]], faces: [['think', 0, 10]], says: [[4, 3, 'এখনই না, শোনো আমার কথা।', 'Not now, listen to me.']] })
    ], cam: shots(10, [0, 'two'], [4, 'mid', 0.8], [7.6, 'two', -0.8]) }),
    sc('haat', 10, { time: 'noon', amb: 'a:city', objs: [
      pr('teastall', -3, -0.9, 0.4),
      dalal(-1, 0.6, 0.5, { acts: [['holdEars', 0.4, 4]], faces: [['cry', 0, 10]], says: [[0.4, 3, 'এটা আমার সম্বল!', 'This is all I have!']] }),
      musa(0.2, 0.6, -0.5, { acts: [['kick', 3.4, 1.6]], faces: [['angry', 0, 10]], says: [[3.8, 2.6, 'তাহলে বন্ধ কর!', 'Then close it!']] }),
      musa2(1.3, 0.5, -0.5, { acts: [['fist', 2, 2]], faces: [['sly', 0, 10]] })
    ], audio: [snd('s:pop', 3.3, 1, 0.8)], cam: shots(10, [0, 'two', -0.8], [3.5, 'mid', 0.4], [7, 'full']) }),
    sc('school', 10, { time: 'noon', amb: 'a:birds', objs: [
      pol(0, 0.5, 0, { acts: [['explain', 0.3, 3]], faces: [['think', 0, 3.6], ['happy', 3.6, 6.4]], says: [[0.4, 3, 'অভিযোগ দিন, ব্যবস্থা নেব।', 'File a complaint, I will take action.']] }),
      dadu(-1.2, 0.6, 0.5, { acts: [['point', 3.9, 2.6]], faces: [['sad', 0, 10]], says: [[4, 2.8, 'আগে মানুষ বাঁচান।', 'First save the people.']] }),
      madam(1.2, 0.6, -0.5, { acts: [['phone', 6.8, 2.8]], faces: [['sad', 0, 6.8], ['happy', 6.8, 3.2]], says: [[7, 2.8, 'আমরা প্রমাণ রেখেছি।', 'We have kept the evidence.']] })
    ], cam: shots(10, [0, 'two', 0], [3.8, 'mid', -1.2], [6.8, 'mid', 1.2]) }),
    sc('road', 10, { time: 'noon', amb: 'a:city', objs: [
      pr('bus', 0, -2.6, 0.2, 1),
      sir(-1.1, 0.6, 0.5, { acts: [['point', 0.3, 2.6]], faces: [['fear', 0, 3.4], ['happy', 3.4, 6.6]], says: [[0.4, 2.8, 'সবাই স্কুলে চলো!', 'Everyone to the school!']] }),
      ch('aunt', 0.1, 0.6, -0.5, { acts: [['cry', 3.4, 3]], faces: [['cry', 0, 10]], says: [[3.6, 3, 'আমার মেয়ে এখনও বাইরে!', 'My daughter is still outside!']] }),
      mita(1.2, 0.7, -0.4, { acts: [['hold', 6.8, 2.6]], faces: [['sad', 0, 7], ['happy', 7, 3]] })
    ], cam: shots(10, [0, 'two', -1.1], [3.8, 'mid', 0.1], [7, 'two', 0.6]) }),
    sc('school', 10, { time: 'night', amb: 'a:night', trans: 'fade', objs: [
      pr('mat', 0, -0.8, 0),
      ma(-1, 0.6, 0.5, { acts: [['hold', 0.3, 3.4]], faces: [['normal', 0, 10]], says: [[0.4, 2.8, 'সবাই একটু খাও।', 'Everyone, eat a little.'], [6.8, 2.8, 'আগে বাচ্চারা।', 'Children first.']] }),
      mita(0.2, 0.6, -0.4, { acts: [['handsFold', 3.4, 2.8]], faces: [['think', 0, 3.4], ['sad', 3.4, 6.6]], says: [[3.6, 2.8, 'আপনি খেলেন না?', 'Are you not eating?']] }),
      ch('kid6', 1.2, 0.5, -0.3, { acts: [['eat', 0.4, 4]], faces: [['sleepy', 0, 10]] })
    ], cam: shots(10, [0, 'full'], [3.6, 'two', -1], [7, 'mid', 0.2]) }),
    sc('village', 10, { time: 'night', amb: 'a:night', objs: [
      pr('fence', 0, -1.2, 0, 1.1),
      ch('uncle', -0.8, 0.6, 0.5, { name: 'মাস্তান নেতা', p: { hand: 'stick', head: 'cap', headColor: '#8a1119', topColor: '#7a0f1e', bottomColor: '#2a2a2a' }, acts: [['fist', 0.3, 2.6]], faces: [['angry', 0, 10]], says: [[0.4, 3, 'মুখ বন্ধ রাখ, বুড়ো!', 'Keep your mouth shut, old man!']] }),
      dadu(0.9, 0.6, -0.5, { acts: [['crossArms', 0, 5]], faces: [['sad', 0, 4], ['angry', 4, 6]], says: [[4, 3, 'সত্য বললে মুখ বন্ধ হয় না।', 'Truth cannot be silenced.']] })
    ], audio: [snd('s:thunder', 3.6, 2, 0.4)], cam: shots(10, [0, 'two'], [4, 'mid', 0.9], [7, 'two', -0.8]) }),
    sc('road', 10, { time: 'night', amb: 'a:rain', weather: 'rain', objs: [
      mita(-1, 0.6, 0.5, { acts: [['point', 0.4, 2.6], ['lookAround', 3.6, 4]], faces: [['fear', 0, 10]], says: [[0.6, 2.8, 'হাসান কোথায় গেল?', 'Where did Hasan go?'], [6.8, 2.6, 'দাদুকে জানাও!', 'Tell Grandpa!']] }),
      sabir(0.1, 0.6, -0.5, { acts: [['scared', 0, 3.4], ['fist', 3.8, 2.8]], faces: [['fear', 0, 10]], says: [[3.8, 2.8, 'এখনই খুঁজতে হবে!', 'We must search now!']] }),
      hasan(1.2, 0.5, -0.4, { path: [[0, 1.2, 0.5, -0.4], [4, 5, 0.5, -0.4]], acts: [['run', 0.4, 3.6]], faces: [['fear', 0, 4]] })
    ], cam: shots(10, [0, 'wide'], [3.6, 'two', 0.1], [6.8, 'mid', -1]) })
  ];

  const part3 = () => [
    sc('field', 10, { time: 'morning', amb: 'a:birds', objs: [
      pr('haystack', 2, -0.9, 0.4, 1.1),
      pr('books', -0.2, -0.4, 0.3, 0.7),
      sabir(-1, 0.6, 0.5, { acts: [['callOut', 0.3, 2.6], ['point', 3.4, 2.6]], faces: [['fear', 0, 3.4], ['surprise', 3.4, 6.6]], says: [[0.4, 2.8, 'হাসান! হাসান কোথায়?', 'Hasan! Where is Hasan?']] }),
      gon(0.2, 0.6, -0.5, { acts: [['point', 3.4, 3]], faces: [['fear', 0, 10]], says: [[3.6, 2.8, 'ওখানে কেউ পড়ে আছে!', 'Someone is lying there!']] }),
      mita(1.2, 0.7, -0.4, { acts: [['lookAround', 0.6, 4]], faces: [['fear', 0, 10]] })
    ], cam: shots(10, [0, 'two', -1], [3.6, 'full'], [6.6, 'mid', 0.2]) }),
    sc('field', 10, { time: 'morning', amb: 'a:birds', objs: [
      pr('haystack', 2, -0.9, 0.4, 1.1),
      hasan(-0.2, 0.5, 0.4, { acts: [['floor', 0, 10], ['cry', 0.4, 4]], faces: [['fear', 0, 4.2], ['cry', 4.2, 5.8]], says: [[0.4, 3.2, 'ওরা আমাকে ধাওয়া করল!', 'They chased me!']] }),
      sabir(-1.1, 0.6, 0.5, { acts: [['explain', 4.2, 2.8]], faces: [['sad', 0, 4.2], ['happy', 4.2, 5.8]] }),
      mita(1, 0.6, -0.5, { acts: [['hold', 0.3, 2.6]], faces: [['sad', 0, 4.2], ['happy', 4.2, 5.8]], says: [[4.2, 3, 'আর ভয় নেই, আমরা আছি।', 'No more fear, we are here.']] })
    ], cam: shots(10, [0, 'two', -0.6], [4, 'mid', -0.2], [7.4, 'two', 0.4]) }),
    sc('village', 10, { time: 'noon', amb: 'a:birds', objs: [
      pol(-1, 0.6, 0.5, { acts: [['write', 0.3, 3]], faces: [['think', 0, 10]], says: [[0.4, 3, 'দলটা কে চালায়, বলুন।', 'Who runs this mob, tell me.']] }),
      dalal(0.1, 0.6, -0.5, { acts: [['point', 3.8, 2.6]], faces: [['angry', 0, 10]], says: [[4, 3, 'নেতাটা কালও আসবে!', 'Their leader will come again tomorrow!']] }),
      dadu(1.1, 0.7, -0.4, { acts: [['chinRub', 0.5, 3]], faces: [['sly', 0, 10]], says: [[7.4, 2.4, 'তাহলে ফাঁদ পাতি।', 'Then let us set a trap.']] })
    ], cam: shots(10, [0, 'two', -1], [4, 'mid', 0.1], [7.4, 'two', 0.8]) }),
    sc('road', 10, { time: 'noon', amb: 'a:city', objs: [
      musa(-1.2, 0.6, 0.5, { acts: [['march', 0, 3], ['angry', 3, 7]], faces: [['angry', 0, 10]], says: [[0.4, 2.8, 'সর, নইলে লাঠি!', 'Move, or the stick!']] }),
      musa2(-0.1, 0.5, 0.5, { acts: [['akimbo', 0.4, 3]], faces: [['sly', 0, 10]] }),
      dadu(0.9, 0.6, -0.5, { acts: [['crossArms', 0, 10]], faces: [['angry', 0, 10]], says: [[3.6, 2.8, 'আমরা সরব না।', 'We will not move.']] }),
      gon(1.4, 1, -0.4, { acts: [['fist', 6.4, 3.2]], faces: [['angry', 0, 10]], says: [[6.6, 2.8, 'আর কোনো ভয় নেই!', 'No more fear!']] })
    ], cam: shots(10, [0, 'two', -0.1], [3.6, 'mid', -1.2], [6.6, 'full']) }),
    sc('road', 10, { time: 'noon', amb: 'a:city', objs: [
      pol(-1.2, 0.6, 0.5, { acts: [['stopHand', 0.3, 2.6], ['point', 3, 2.4]], faces: [['angry', 0, 10]], says: [[0.4, 2.6, 'লাঠি ফেলে দাও!', 'Drop your sticks!']] }),
      musa(0, 0.5, -0.5, { acts: [['holdEars', 3, 3], ['shiver', 6, 3]], faces: [['fear', 0, 10]], says: [[3.2, 2.8, 'আমি... কিছু করিনি!', 'I... did nothing!']] }),
      musa2(1.1, 0.5, -0.5, { acts: [['holdEars', 3.2, 3]], faces: [['fear', 0, 10]] }),
      dadu(0.6, 1, -0.2, { acts: [['point', 6.2, 2.6]], faces: [['angry', 0, 10]] })
    ], audio: [snd('s:ding', 0.2, 1.2, 0.5), snd('s:clap', 7, 2, 0.5)], cam: shots(10, [0, 'full'], [3.4, 'mid', 0], [6.4, 'two', -1]) }),
    sc('classroom', 10, { time: 'noon', objs: [
      pr('table', 0, -0.8, 0),
      pr('chair', -0.6, -1, 0.3),
      pol(-0.6, 0.6, 0.4, { acts: [['read', 0.3, 3.4]], faces: [['think', 0, 10]], says: [[0.4, 3.2, 'আদালত দোষী প্রমাণিত করেছে।', 'The court has found them guilty.']] }),
      ma(0.6, 0.7, -0.4, { acts: [['handsFold', 0.4, 3.4], ['cheer', 4, 3]], faces: [['sad', 0, 4], ['happy', 4, 6]], says: [[4.2, 2.8, 'ন্যায় পাওয়া গেল!', 'We got justice!']] }),
      dadu(1.3, 1, -0.4, { acts: [['clap', 7, 3]], faces: [['happy', 0, 10]], says: [[7.4, 2.4, 'সন্ত্রাস হারল।', 'Terror lost.']] })
    ], cam: shots(10, [0, 'two', -0.6], [4, 'mid', 0.6], [7.2, 'full']) }),
    sc('village', 10, { time: 'evening', amb: 'a:birds', filter: 'warm', objs: [
      pr('chair', 0.6, -0.8, 0.3),
      pr('lamp', -2.2, -0.9, 0),
      ma(-0.9, 0.6, 0.5, { acts: [['handsFold', 0.4, 3.4]], faces: [['sad', 0, 10]], says: [[0.6, 3, 'তোমার কথা ভুলব না।', 'We will not forget you.']] }),
      mita(0.2, 0.6, -0.4, { p: { hand: 'flower' }, acts: [['hold', 0, 10]], faces: [['sad', 0, 4.4], ['happy', 4.4, 5.6]], says: [[4.4, 3, 'আমরা তোমার হয়ে লড়ব।', 'We will fight for you.']] })
    ], cam: shots(10, [0, 'two', -0.9], [4.4, 'mid', 0.2], [7.4, 'full']) }),
    sc('haat', 10, { time: 'morning', amb: 'a:birds', objs: [
      pr('teastall', -2.8, -0.8, 0.4),
      pr('rickshaw', 2.4, 0.2, 0.9),
      dalal(-1, 0.6, 0.5, { acts: [['cheer', 0.3, 2.6]], faces: [['happy', 0, 10]], says: [[0.4, 2.8, 'আবার হাট জমেছে!', 'The market is lively again!']] }),
      ch('rickshaw', 0.2, 0.6, -0.5, { name: 'করিম', acts: [['wave', 6.6, 3]], faces: [['happy', 0, 10]] }),
      mita(1.2, 0.7, -0.4, { acts: [['wave', 3.4, 2.8]], faces: [['happy', 0, 10]], says: [[3.6, 2.8, 'দাদু, রিকশা আসছে!', 'Grandpa, a rickshaw is coming!']] })
    ], audio: [snd('s:rickbell', 0.3, 1.2, 0.6)], cam: shots(10, [0, 'full'], [3.6, 'two', -1], [7, 'mid', 0.2]) }),
    sc('field', 10, { time: 'evening', amb: 'a:birds', weather: 'petals', objs: [
      pol(-1, 0.6, 0.5, { acts: [['namaskar', 0.3, 2.8]], faces: [['happy', 0, 10]], says: [[0.4, 3, 'সাহস দেখলেন, সবাইকে ধন্যবাদ।', 'You showed courage, thank you all.']] }),
      gon(0.1, 0.6, -0.5, { acts: [['fist', 4, 3]], faces: [['happy', 0, 10]], says: [[4.2, 2.8, 'একতাই আমাদের শক্তি!', 'Unity is our strength!']] }),
      ma(1.1, 0.7, -0.4, { acts: [['clap', 7, 2.8]], faces: [['happy', 0, 10]] })
    ], cam: shots(10, [0, 'two', -1], [4, 'mid', 0.1], [7, 'full']) }),
    sc('village', 11, { time: 'evening', weather: 'confetti', trans: 'fade', texts: [tx(6.6, 4.2, L('একতাই আসল শক্তি', 'Unity is the real strength'), { style: 'box', bg: '#1f7a6a', size: 0.8, y: 0.16, anim: 'up' })], objs: [
      dadu(-1.3, 0.6, 0.4, { acts: [['clap', 0.4, 4]], faces: [['happy', 0, 11]], says: [[4.2, 3, 'একতাই আসল শক্তি।', 'Unity is the real strength.']] }),
      mita(0, 0.6, 0, { acts: [['cheer', 0.4, 3]], faces: [['happy', 0, 11]], says: [[0.6, 2.8, 'আমরা একসাথে আছি।', 'We are together.']] }),
      sabir(1.2, 0.6, -0.3, { acts: [['dance', 4.4, 6.6]], faces: [['laugh', 0, 11]] }),
      ma(-0.6, 0.95, -0.1, { acts: [['clap', 2, 4]], faces: [['happy', 0, 11]] })
    ], cam: shots(11, [0, 'full'], [4, 'two', -1], [7.4, 'wide']) })
  ];

  B3.addStory({
    id: 'sontrash', n: ['আওয়ামীলীগ সন্ত্রাস', 'Awami League terror'], d: ['সন্ত্রাসের বিরুদ্ধে গ্রামের সাহসের গল্প', 'A village stands against mob violence'],
    f: () => proj(L('আওয়ামীলীগ সন্ত্রাস', 'Awami League terror'), 'desh', [...part1(), ...part2(), ...part3()])
  });
})(window.B3);
