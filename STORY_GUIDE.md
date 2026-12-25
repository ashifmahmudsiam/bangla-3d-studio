# ভিডিও লেখার গাইড (AI ও ডেভেলপারের জন্য)

একটা ভিডিও = `js/stories/` এ একটা ফাইল। ১ মিনিট থেকে ১০ মিনিট বা তার বেশি, গল্প, শিক্ষামূলক, বিজ্ঞাপন, দিবস, সব একই নিয়মে। কণ্ঠ, ঠোঁট মেলানো, সাবটাইটেল, শ্বাস আর পলক নিজে থেকেই হয়।

## ১. কত লম্বা হলে কত দৃশ্য

| ভিডিও | দৃশ্য (গড়ে ১০ সেকেন্ড) | সংলাপ | ফাইলে কত ভাগ |
|---|---|---|---|
| ১ মিনিট | ৬ | ১২ থেকে ১৫ | ১ |
| ৩ মিনিট | ১৮ | ৩৬ থেকে ৪৫ | ২ |
| ৫ মিনিট | ৩০ | ৬০ থেকে ৭৫ | ৩ |
| ১০ মিনিট | ৬০ | ১২০ থেকে ১৫০ | ৫ বা ৬ |

মোট সময় = সব দৃশ্যের `dur` এর যোগফল। চাওয়া সময়ের ৫% এর মধ্যে রাখুন। `dev/check.html` শেষে প্রতিটা ভিডিওর আসল দৈর্ঘ্য দেখায়।

## ২. আগে গল্প, পরে কোড

- **প্রথম ১০ সেকেন্ডে** মজার বা কৌতূহলের কিছু ঘটুক। লম্বা পরিচয় দিয়ে শুরু নয়।
- প্রতি দৃশ্যে একটাই ঘটনা, আর সেটা গল্পকে এগিয়ে নেয়। একই কথা দুবার নয়।
- প্রতি মিনিটে নতুন কিছু: নতুন জায়গা, নতুন মানুষ, বাধা, বা চমক।
- ৩ মিনিটের বেশি হলে ভাগ করুন: শুরু (১৫%), সমস্যা বাড়ে (৩৫%), সবচেয়ে কঠিন সময় (২৫%), সমাধান (১৫%), শেষ কথা (১০%)।
- একই চরিত্রের স্বভাব ও কথার ধরন পুরো ভিডিওতে এক রাখুন। প্রধান চরিত্র ২ থেকে ৪ জন।
- **শিক্ষামূলক:** প্রশ্ন → দেখানো → উদাহরণ → আবার মনে করানো। তথ্য নিশ্চিত না হলে লিখবেন না।
- **বিজ্ঞাপন:** সমস্যা → পণ্য → সুবিধা (সর্বোচ্চ ৩টা) → কোথায় পাবেন। মালিক যা দেননি (দাম, ফোন নম্বর, দাবি) বানিয়ে লিখবেন না।
- **ছোটদের:** ভয়ংকর কিছু নয়, ভুল করলে শেখা যায় এমন শেষ।

## ৩. ফাইল বানানো

১. `js/stories/<id>.js` বানান। `id` ছোট হাতের ইংরেজি, অন্য ভিডিওর সাথে মিলবে না।
২. তিন ফাইলে এক লাইন করে, `packs/tungtang.js` এর লাইনের নিচে:
   - `index.html`: `<script src="js/stories/<id>.js"></script>`
   - `dev/check.html` আর `dev/gallery.html`: `<script src="../js/stories/<id>.js"></script>`
৩. লম্বা ভিডিও ভাগে ভাগে লিখুন (`part1`, `part2`...)। একটা ভাগ লিখে `node --check` চালিয়ে তবে পরেরটা।

আসল একটা ভিডিও: `js/stories/chhokka.js`। ছোট নমুনা, এটা নকল করে শুরু করুন:

```js
/* stories/phulgachh.js: নিজের লেখা গল্প। মিতু ফুলগাছের যত্ন নিতে শেখে। */
(function (B3) {
  'use strict';
  const { ch, pr, tx, shots, sc, snd, proj, L } = B3.tplKit, PI = Math.PI;
  // চরিত্র একবার লিখুন, সব দৃশ্যে ব্যবহার করুন: (x, z, কোন দিকে মুখ, কী করবে)
  const mitu = (x, z, ry, o) => ch('girl', x, z, ry, { name: 'মিতু', ...o }), dadu = (x, z, ry, o) => ch('grandpa', x, z, ry, { name: 'দাদু', ...o });

  const part1 = () => [
    sc('village', 10, { time: 'morning', amb: 'a:birds', trans: 'circle', texts: [tx(0.3, 2.4, 'মিতুর ফুলগাছ', { style: 'art', size: 1.5 })], objs: [
      pr('flowers', 0, 0.9, 0, 0.8),
      mitu(-0.8, 0.5, 0.5, { acts: [['cry', 2.8, 3]], faces: [['sad', 0, 10]], says: [[3, 3, 'দাদু, আমার গাছটা মরে যাচ্ছে!', 'Grandpa, my plant is dying!']] }),
      dadu(0.8, 0.4, -0.5, { acts: [['chinRub', 3, 3], ['explain', 6.4, 3]], faces: [['think', 3, 3.2], ['happy', 6.3, 3.7]], says: [[6.5, 3.1, 'শেষ কবে পানি দিয়েছ?', 'When did you last water it?']] })
    ], cam: shots(10, [0, 'wide'], [2.8, 'two'], [6.4, 'mid', 0.6, 0.5]) }),
    sc('village', 9, { objs: [
      mitu(-0.7, 0.5, 0.5, { acts: [['scratchHead', 0.6, 2.6], ['facepalm', 5.8, 2.6]], faces: [['think', 0, 3], ['surprise', 5.6, 3.4]], says: [[0.6, 2.8, 'পানি? কোন পানি?', 'Water? What water?'], [6, 2.6, 'ইশ! একদম ভুলে গেছি!', 'Oh no! I forgot completely!']] }),
      dadu(0.7, 0.5, -0.5, { acts: [['laugh', 3.6, 2.2]], faces: [['laugh', 3.4, 5.6]], says: [[3.6, 2.2, 'গাছেরও তো তেষ্টা পায়!', 'Plants get thirsty too!']] })
    ], audio: [snd('s:boing', 5.8, 1, 0.6)], cam: shots(9, [0, 'mid', -0.5], [3.5, 'two'], [5.8, 'close', -0.7]) })
  ];

  const part2 = () => [
    sc('village', 11, { time: 'evening', amb: 'a:birds', weather: 'petals', texts: [tx(7.6, 3.2, 'যত্ন নিলে সব কিছু বাঁচে', { style: 'box', bg: '#1f7a6a', size: 0.75, y: 0.16, anim: 'up' })], objs: [
      pr('flowers', 0, 1, 0, 1.3),
      mitu(-3.5, 0.6, PI / 2, { path: [[0, -3.5, 0.6, PI / 2], [2, -0.9, 0.6, PI / 2], [2.4, -0.9, 0.6, 0.5]], acts: [['cheer', 2.8, 3], ['dance', 7, 4]], faces: [['happy', 0, 11]], says: [[2.8, 2.8, 'দেখো দাদু, ফুল ফুটেছে!', 'Look Grandpa, it is blooming!']] }),
      dadu(0.9, 0.5, -0.5, { acts: [['clap', 3, 2.6]], faces: [['happy', 0, 11]], says: [[6, 2.4, 'এই তো আমার মিতু!', "That's my Mitu!"]] })
    ], audio: [snd('s:tada', 7.2, 2, 0.6)], cam: shots(11, [0, 'full'], [2.7, 'two'], [5.9, 'mid', 0.6], [7.4, 'full']) })
  ];

  B3.addStory({
    id: 'phulgachh', n: ['মিতুর ফুলগাছ', "Mitu's plant"], d: ['যত্ন নেওয়ার ছোট গল্প', 'A short story about care'],
    f: () => proj(L('মিতুর ফুলগাছ', "Mitu's plant"), 'kids', [...part1(), ...part2()])
  });
})(window.B3);
```

## ৪. লেখার ভাষা

| লেখা | মানে |
|---|---|
| `sc('জায়গা', dur, { time, weather, amb, trans, filter, texts, objs, audio, cam })` | একটা দৃশ্য। সব সময় সেকেন্ডে, দৃশ্যের শুরু থেকে |
| `ch('চরিত্র', x, z, ry, { name, p, acts, faces, says, path })` | একজন চরিত্র |
| `acts: [['wave', শুরু, লম্বা]]` / `faces: [['happy', শুরু, লম্বা]]` | কাজ / মুখের ভাব |
| `says: [[শুরু, লম্বা, 'বাংলা', 'English']]` | সংলাপ। ইংরেজিটা সাবটাইটেলের জন্য, বাদ দেবেন না। ফিসফিস লাগলে শেষে পঞ্চম ঘরে `'whisper'` (নমুনা `rosogolla.js`) |
| `path: [[সময়, x, z, ry], ...]` | হাঁটা। পা নিজে নড়ে, `walk` লিখতে হয় না। সেকেন্ডে ১.৩ মিটার হাঁটা, ৩ এর বেশি হলে দৌড় |
| `p: { hand: 'stick', topColor: '#c4162f' }` | ওই চরিত্রের সাজ বদলানো (`js/character.js` এর `CHAR_FIELDS`) |
| `pr('জিনিস', x, z, ry, মাপ, { সাজ }, { y, path })` | জিনিস। গাড়ি চালাতে `path: [[সময়, x, z, ry, y], ...]` |
| `tx(শুরু, লম্বা, 'লেখা', { style, anim, size, x, y, bg, color })` | পর্দার লেখা। `y: 0.16` উপরে; নিচে সাবটাইটেল থাকে, তাই নিচে দেবেন না |
| `snd('s:ding', শুরু, লম্বা, জোর)` | শব্দ |
| `shots(dur, [শুরু, 'শট', x, z, দূরত্বের গুণ], ...)` | ক্যামেরা। প্রতিটা শট কাট হয়ে আসে। প্রথমটা ০ থেকে, `dur` দৃশ্যেরটাই |
| `proj('নাম', 'সঙ্গীত', [দৃশ্য], { aspect: '9:16' })` | পুরো ভিডিও। `aspect` না দিলে ইউটিউবের 16:9; রিলসে `'9:16'` |

**দিক:** চরিত্র ক্যামেরার দিকে (+z) মুখ করে। `x` বাঁয়ে কম, ডানে বেশি। `ry: 0.5` মানে একটু ডানে তাকানো, `-0.5` বাঁয়ে। বাঁয়ের জন `0.5` আর ডানের জন `-0.5` দিলে দুজন মুখোমুখি কথা বলে। ডানে হাঁটতে `PI / 2`, বাঁয়ে `-PI / 2`।

**শট:** `wide` পুরো জায়গা, `full` ৩ থেকে ৫ জন, `two` দুজন, `mid` একজন কোমর পর্যন্ত, `close` মুখ। `x`, `z` হলো যাকে ধরবেন তার জায়গা (না দিলে 0, 0.5)। 9:16 ভিডিওতে দুজনের শটে দূরত্বের গুণ `1.5` দিন।

## ৫. নিখুঁত হওয়ার নিয়ম

1. **দাঁড়ানোর জায়গা:** x −১.৫ থেকে ১.৫, z ০.৩ থেকে ১। দুজনের মাঝে ১.২ থেকে ১.৬ মিটার। কেউ কারও গায়ে নয়।
2. **সংলাপ ৩ থেকে ৭ শব্দ।** সময়: অক্ষরের সংখ্যা × ০.১ + ০.৩ সেকেন্ড, সাধারণত ৩ থেকে ৪। এক জনের কথা শেষ হলে তবেই আরেকজন।
3. দৃশ্যে ২ থেকে ৩টা সংলাপ। শেষ সংলাপের পর অন্তত ০.৫ সেকেন্ড ফাঁকা রাখুন।
4. যে কথা বলে ক্যামেরা তার দিকে। প্রতি ৩ থেকে ৪ সেকেন্ডে শট বদলান, একই শট পরপর দুবার নয়।
5. প্রতিটা সংলাপের সাথে মানানসই কাজ আর মুখের ভাব দিন। যে শোনে তারও মুখের ভাব দিন।
6. কঠিন যুক্তাক্ষর, ইংরেজি শব্দ, সংখ্যা (৫০০) আর সংক্ষেপ কণ্ঠে ভুল শোনাতে পারে। সংখ্যা কথায় লিখুন: "পাঁচশ"।
7. পরপর ৪টার বেশি দৃশ্য একই জায়গায় নয়। বদলালে `time`, `weather`, `trans` দিয়ে সময় পার হওয়া বোঝান।
8. এক দৃশ্যে ৬ জনের বেশি চরিত্র নয়, ফোনে ধীর হয়।
9. শব্দ (`snd`) কম দিন, শুধু মজার বা চমকের মুহূর্তে।
10. **হাত মেলানো** (`handshake`): দুজন মুখোমুখি, বাঁয়ের জন `(-0.36, 0.33, PI / 2)`, ডানের জন `(0.36, 0.62, -PI / 2)`; পরে `path` দিয়ে সরে যেতে দিন। নমুনা `js/stories/chhokka.js` এর শেষ দৃশ্য। **যা হয় না:** এক জনের হাত থেকে আরেক জনের হাতে জিনিস দেওয়া। এটা লাগলে অন্যভাবে দেখান। **বলার ধরন** নিজে বসে: মুখ `laugh` হলে কথার আগে হাসি, `cry` ফোঁপানো, `angry` রাগ; কথার শেষে `?` দিলে প্রশ্নের সুর; "ইশ", "হায়", "কেন যে" আফসোস; "হা হা হা" আসল হাসি। ফিসফিস স্টুডিওতে ওই কথার "আবেগ" এ বাছতে হয়।
11. ব্যাটে বল লাগানো: `batting` শুরুর ১.১৫ সেকেন্ড পরে ব্যাট বলে লাগে, `bowling` এ ০.৮ সেকেন্ডে বল ছোটে। বলের `path` সেই সময় ধরে লিখুন (নমুনা `chhokka.js`)।
12. **কেউ কিছুর ভেতরে ঢোকে না:** `path` এর মাঝে গাছ, গাড়ি বা মানুষ পড়লে চরিত্র নিজে ঘুরে যায়, তাই একটু সময় হাতে রাখুন। তবু জায়গা বাছুন খালি দেখে; নির্ভর করবেন না। কথা বলার সময় হালকা হাত নাড়াও নিজে হয়, আলাদা `talk` না দিলেও চলে।
13. অন্যের কার্টুন চরিত্র, গান বা গল্প নয়।

## ৬. কী কী আছে

নিচের id হুবহু লিখুন। তালিকায় না পেলে কোডে খুঁজুন, আন্দাজে লিখবেন না।

**সাধারণ মানুষ:** `farmer` কৃষক, `villageWife` গ্রামের বধূ, `boy` গ্রামের ছেলে, `girl` ছোট মেয়ে, `studentBoy` স্কুলছাত্র, `studentGirl` স্কুলছাত্রী, `hujur` হুজুর, `madrasaBoy` মাদ্রাসার ছাত্র, `hijabGirl` হিজাবি মেয়ে, `borka` বোরকা পরা নারী, `teacher` শিক্ষক, `madam` শিক্ষিকা, `grandpa` দাদু, `grandma` দাদি, `baul` বাউল, `fighter` মুক্তিযোদ্ধা, `boatman` মাঝি, `rickshaw` রিকশাচালক, `officer` অফিসার, `shop` দোকানদার, `bride` বউ, `groom` বর, `dholi` ঢুলি, `boishakhi` বৈশাখী মেয়ে, `toddlerBoy` ২ বছরের খোকা, `toddlerGirl` ৩ বছরের খুকি, `kid6` ৬ বছরের ছেলে, `teenBoy` কিশোর, `uncle` চাচা, `aunt` চাচি, `old100m` ১০০ বছরের বুড়ো, `old100f` ১০০ বছরের বুড়ি

**বাঙালি চেহারা** (আসল মানুষের গড়নের মুখ; বাস্তব ধাঁচের গল্পে এদের নিন): `bnRahim` রহিম চাচা (কৃষক), `bnAmena` আমেনা খালা, `bnKamal` কামাল সাহেব, `bnShirin` শিরিন আপা (শিক্ষিকা), `bnRafi` রাফি (তরুণ), `bnNusrat` নুসরাত (কলেজছাত্রী), `bnFatema` ফাতেমা (হিজাব), `bnSojib` সজীব (রিকশাচালক), `bnHuzur` হুজুর, `bnDada` দাদাজান, `bnDadi` দাদিজান, `bnTutul` টুটুল, `bnMitu` মিতু, `bnBou` নতুন বউ, `bnBor` বর, `bnMajhi` মাঝি ভাই, `bnAbba` আব্বু, `bnAmmu` আম্মু, `bnDoctor` ডাক্তার সেলিনা, `bnPolice` দারোগা বাবু, `bnBaul` বাউল সাধু, `bnMukti` মুক্তিযোদ্ধা দাদু, `bnGarments` রোকেয়া (পোশাককর্মী), `bnModi` মুদি দোকানদার। অন্য যেকোনো চরিত্রকেও এই চেহারা দেওয়া যায়: `{ p: { style: 'bangali', face: 'round', nose: 'wide' } }`। এক ভিডিওতে গোলগাল আর বাঙালি চেহারা না মেশানোই ভালো। তৈরি ভিডিওর সবাইকে একবারে বদলাতে: যেকোনো চরিত্র বাছুন, "সাজ" এ "এই ভিডিওর সবাইকে বাঙালি চেহারা" (কোডে `B3.setLook`)।

**পেশা, খেলোয়াড় ও পরিবার** (`js/people.js`): `doctor` ডাক্তার, `ladyDoctor` মহিলা ডাক্তার, `nurse` নার্স, `police` পুলিশ, `ladyPolice` মহিলা পুলিশ, `soldier` সৈনিক, `fireman` দমকলকর্মী, `engineer` প্রকৌশলী, `mason` রাজমিস্ত্রি, `journalist` সাংবাদিক, `ladyReporter` সংবাদ উপস্থাপিকা, `scientist` বিজ্ঞানী, `businessman` ব্যবসায়ী, `techBoy` প্রোগ্রামার, `artist` আঁকিয়ে, `singer` গায়িকা, `fisherman` জেলে, `teaWorker` চা-শ্রমিক, `garmentGirl` পোশাককর্মী, `chef` বাবুর্চি, `teaBoy` চা-ওয়ালা, `driver` সিএনজি চালক, `hawker` খবরের কাগজওয়ালা, `cleaner` পরিচ্ছন্নতাকর্মী, `cricketer` ক্রিকেটার, `girlCricketer` নারী ক্রিকেটার, `footballer` ফুটবলার, `father` বাবা, `mother` মা, `elderSister` বড় আপু, `elderBrother` বড় ভাই, `winterBoy` শীতের খোকা, `winterGrandpa` মাফলার পরা দাদু, `chubbyBoy` গোলগাল ছেলে, `smartGirl` চশমা পরা মেয়ে

**মাদ্রাসা:** `boroHujur` বড় হুজুর, `torunHujur` তরুণ হুজুর, `moyallima` মুয়াল্লিমা, `madrasaChhatro` ছাত্র, `khudeHafez` খুদে হাফেজ, `madrasaChhatri` ছাত্রী, `madrasaChhatriBoro` বড় ছাত্রী, `bnMadrasaBoy` / `bnMadrasaGirl` বাঙালি চেহারার ছাত্র / ছাত্রী

**টুংটাং ও তার পাড়া:** `tt-tungtang` রোবট টুংটাং, `tt-tungtang-jhola` ঝোলা কাঁধে, `tt-jong` জং দাদা, `tt-jhumi` ঝুমি, `tt-rafu` রাফু, `tt-moyna` ময়না, `tt-badol` বাদল, `tt-nanu` নানু

**ঠাকুরমার ঝুলি:** ২৪৪টা চরিত্র ও ২০টা জায়গা, `js/jhuli.js` এ। ব্যবহারের সময় সামনে `tj-` বসে: `tj-shiyal` শিয়াল পণ্ডিত, `tj-kumir` কুমির, `tj-raja1` রাজা, `tj-buddhu` বুদ্ধু, `tj-rakkhosh` রাক্ষস, `tj-thakurma` ঠাকুরমা

**জায়গা:** `village` উঠান, `field` ধানক্ষেত, `river` নদীর ঘাট, `road` মেঠো পথ, `haat` হাট, `city` ঢাকার রাস্তা, `school` স্কুলের মাঠ, `classroom` শ্রেণিকক্ষ, `home` ঘর, `mosque` মসজিদ, `minar` শহীদ মিনার, `soudho` স্মৃতিসৌধ, `tea` চা বাগান, `beach` সৈকত, `forest` সুন্দরবন, `studio` এক রঙের স্টুডিও (`envColor` দিয়ে রং), `empty` খালি মাঠ, `tt-garage` গ্যারেজ, `tt-para` পাড়া, `tt-chhad` ছাদ, `tt-math` খেলার মাঠ, `tj-rajsabha` রাজসভা, `tj-rajpuri` রাজপুরী, `tj-gohinbon` গহিন বন, `tj-pathshala` পাঠশালা, `tj-tepantor` তেপান্তর, `hospital` হাসপাতাল, `kitchen` রান্নাঘর, `office` অফিস, `cricket` ক্রিকেট মাঠ, `newsroom` খবরের স্টুডিও, `garments` পোশাক কারখানা, `nirman` বাড়ি তৈরির জায়গা, `madrasa` মাদ্রাসার উঠান, `madrasaRoom` মাদ্রাসার শ্রেণিকক্ষ

**যাত্রা আর গাড়ি** (`js/vehicle/`): জানালার বাইরে দৃশ্য পেরোনো লাগলে জায়গা `journey`। সবচেয়ে সহজ পথ হলো খসড়া দিয়ে লেখা, যেমন `js/stories/jatra.js`: দৃশ্যে `ride: { v: 'train', how: 'journey', who: [], see: ['gram', 'river'] }`। `v`: `palki` `train` `bus` `rickshaw` `cng`; `how`: `journey` ভেতরে বসে যাচ্ছে, `arrive` এসে থামে ও নামে, `leave` উঠে চলে যায়, `pass` পাশ দিয়ে যায়; `see`: `gram` `field` `nature` `river` `pond` `bazar` `station` `city`; `who` খালি মানে সবাই।

**কাজের জায়গায় কোথায় দাঁড়াবে / বসবে** `(x, z, ry)`: `newsroom` ডেস্কের পেছনে `(0, -0.75, 0)`; `garments` মেশিনে `sew` `(-1.35, -3.12, 0)` বা `(1.35, -3.12, 0)`; `office` টেবিলে `typing` `(-3.4, -2.6, 0)` বা `(3.2, -2.6, 0)`, সোফায় `sit` `(0, -3.7, 0)`; `kitchen` চুলায় `cook` `(0.3, -2.75, PI * 0.86)`; `hospital` খাটে শোয়া `(-3.2, -2.5, PI / 2, { y: 0.5, acts: [['sleep', 0, dur]] })`, পাশে ডাক্তার `(-2.6, -1.5, PI + 0.5)`; `cricket` ব্যাটসম্যান `(3.2, 0.3)`, বোলার `(-2.6, 0.3)`। এদের ধরতে `shots` এ ওই `x`, `z` দিন।

**জিনিস:** `mango` `banyan` `coconut` `banana` `bamboo` `krishnachura` `bush` `flowers` `rock` `pond` | `hut` `tinHouse` `haystack` `boat` `tubewell` `fence` `kolsi` `hariken` `khat` `chula` | `rickshaw` `cng` `bus` `car` `building` `teastall` `lamp` `bridge` | `cow` `goat` `dog` `cat` `tiger` `chicken` `duck` `bird` `butterfly` `snake` `fish` | `blackboard` `bench` `table` `chair` `books` `globe` `mat` `tv` | `dhol` `ektara` `mask` `kite` `bunting` `moon` `gift` `pitha` | `text3d` `banner` `billboard` `product` `podium` `arrow` `star` | `ball` `football` `cube`

**দেশি গাছ ও মাদ্রাসার জিনিস** (`js/desh.js`): `kathal` কাঁঠাল, `litchu` লিচু, `peyara` পেয়ারা, `jam` জাম, `neem` নিম, `tetul` তেঁতুল, `kadam` কদম, `jarul` জারুল, `sonalu` সোনালু, `shimulGachh` শিমুল, `debdaru` দেবদারু, `sajna` সজনে, `supari` সুপারি, `khejur` খেজুর | `madrasa` মাদ্রাসা ভবন, `ojukhana` ওজুখানা, `kitabTak` কিতাবের তাক

**পেশার জিনিস** (`js/work.js`): `stumps` ক্রিকেট স্টাম্প, `scoreboard` স্কোরবোর্ড, `pcdesk` কম্পিউটার টেবিল, `sewing` সেলাই মেশিন, `hospbed` হাসপাতালের খাট, `saline` স্যালাইন, `medshelf` ওষুধের তাক, `cooker` গ্যাসের চুলা ও কড়াই, `fridge` ফ্রিজ, `sofa` সোফা, `newsdesk` খবরের ডেস্ক, `tripod` ভিডিও ক্যামেরা, `micstand` মাইক স্ট্যান্ড, `easel` ছবি আঁকার ইজেল, `bricks` ইটের স্তূপ, `scaffold` ভারা (মাচা), `mixer` সিমেন্ট মেশানোর মেশিন, `barrier` রাস্তার ব্যারিকেড, `trafficcone` রাস্তার কোন, `trafficlight` ট্রাফিক বাতি, `fuchka` ফুচকার গাড়ি, `policecar` পুলিশের গাড়ি, `ambulance` অ্যাম্বুলেন্স, `firetruck` দমকলের গাড়ি

**কাজ:** `talk` `explain` `wave` `salam` `namaskar` `pray` `salute` `point` `pointSide` `clap` `cheer` `fist` `jump` `dance` `folk` `floor` (মাটিতে বসা) `sit` (চেয়ারে) `read` `hold` `write` `think` `cry` `laugh` `angry` `scared` `yes` `no` `shrug` `phone` `dig` `plant` `row` `drum` `kick` `eat` `handsFold` `sleep` `fall` `fly`

**পেশার কাজ:** `batting` ব্যাট করা, `bowling` বল করা, `sweep` ঝাড়ু দেওয়া, `cook` রান্না করা (খুন্তি নাড়া), `typing` বসে কম্পিউটারে কাজ, `sew` বসে সেলাই মেশিন চালানো, `hammering` হাতুড়ি পেটানো, `paintWall` রং করা, `teaPick` চা-পাতা তোলা, `throwNet` জাল ফেলা, `takePhoto` ছবি তোলা, `drink` চুমুক দেওয়া (চা/পানি), `singMic` মাইকে গান গাওয়া, `callOut` হাঁক দেওয়া, `stopHand` হাত তুলে থামানো, `checkup` রোগী দেখা, `carryHead` মাথায় বোঝা ধরা, `pushCart` ঠেলা দেওয়া, `pullRope` দড়ি টানা, `handshake` হাত মেলানো, `hug` জড়িয়ে ধরা

কাজের সাথে মানানসই জিনিস হাতে দিন, যেমন `batting` এ `p: { hand: 'bat' }`। জিনিস লাগবে না এমন দৃশ্যে `hand: 'none'`। হাতের জিনিস: `bat` ব্যাট, `crball` ক্রিকেট বল, `fball` ফুটবল, `briefcase` অফিসের ব্যাগ, `medbag` ডাক্তারি ব্যাগ, `jharu` ঝাড়ু, `ilish` ইলিশ, `khunti` খুন্তি, `cup` চায়ের কাপ, `laptop` ল্যাপটপ (`hand2`), `hammer` হাতুড়ি, `brush` তুলি, `khobor` খবরের কাগজ, `cam` ক্যামেরা, `jal` জাল, `book` বই, `mic` মাইক, `phone` ফোন, `stick` লাঠি, `umbrella` ছাতা, `flower` ফুল, `balloon` বেলুন

**লড়াই:** `guard` লড়াইয়ের ভঙ্গি, `punch` ঘুষি, `uppercut` নিচ থেকে ঘুষি, `kickFront` সামনে লাথি, `kickRound` ঘুরিয়ে লাথি, `block` মার ঠেকানো, `dodge` পাশ কাটানো, `gotHit` মার খাওয়া, `knockout` চিত হয়ে পড়া, `sword` তলোয়ার চালানো, `archer` তীর ছোড়া, `surrender` হাত তুলে আত্মসমর্পণ, `victory` জয়ের উল্লাস।

**খেলা আর ব্যায়াম:** `backflip` পেছনে ডিগবাজি, `cartwheel` চাকার মতো ডিগবাজি, `pushup` বুকডন, `situp` উঠবস (পেটের ব্যায়াম), `squat` বৈঠক, `jacks` হাত-পা ছড়িয়ে লাফ, `highKnees` হাঁটু তুলে দৌড়, `stretchSide` পাশে ঝুঁকে ব্যায়াম, `throwBall` ছুড়ে মারা, `catchBall` ধরা (ক্যাচ), `swim` সাঁতার, `climb` বেয়ে ওঠা।

**আরও নাচ:** `twist` টুইস্ট নাচ, `hiphop` হিপহপ, `robot` রোবট নাচ, `moonwalk` মুনওয়াক, `bhangra` ভাংড়া, `disco` ডিস্কো, `armWave` হাতে ঢেউ তোলা, `twirl` পাক খেয়ে নাচ।

**চলা আর ভঙ্গি:** `sneak` পা টিপে চলা, `crouch` নিচু হয়ে লুকানো, `crawl` হামাগুড়ি, `kneel` হাঁটু গেড়ে বসা, `limp` খুঁড়িয়ে হাঁটা, `stagger` টলতে টলতে চলা, `zombie` ভূতের মতো চলা, `skip` নেচে নেচে চলা, `bow` ঝুঁকে সম্মান, `blowKiss` উড়ন্ত চুমু, `flex` পেশি দেখানো, `beg` হাতজোড় করে মিনতি।

**আসল মানুষের মতো:** `q_walk` হাঁটা (আসল), `q_walk_formal` ভদ্র হাঁটা, `q_walk_carry` দুই হাতে বোঝা নিয়ে হাঁটা, `q_jog_fwd` জগিং, `q_sprint` জোরে দৌড়, `q_crouch_fwd` নিচু হয়ে হাঁটা, `q_crouch_idle` নিচু হয়ে থাকা, `q_idle` স্বাভাবিক দাঁড়ানো, `q_idle_foldarms` হাত ভাঁজ করে দাঁড়ানো, `q_idle_no` না বলা, `q_yes` হ্যাঁ বলা, `q_idle_talking` দাঁড়িয়ে কথা বলা, `q_idle_talkingphone` ফোনে কথা বলা, `q_idle_torch` মশাল হাতে, `q_idle_lantern` হারিকেন হাতে, `q_idle_rail` রেলিংয়ে ভর দেওয়া, `q_idle_rail_call` রেলিং থেকে ডাকা, `q_dance` নাচ (আসল), `q_sitting_enter` চেয়ারে বসে পড়া, `q_sitting_idle` চেয়ারে বসে থাকা, `q_sitting_talking` বসে গল্প করা, `q_sitting_exit` চেয়ার থেকে ওঠা, `q_driving` গাড়ি চালানো, `q_laytoidle` শোয়া থেকে ওঠা, `q_jump_start` লাফ দেওয়া, `q_jump` শূন্যে থাকা, `q_jump_land` লাফ দিয়ে নামা, `q_ninjajump_start` উঁচু লাফ, `q_ninjajump_land` উঁচু থেকে নামা, `q_climbup_1m` উঁচুতে উঠে পড়া, `q_roll` মাটিতে গড়ানি, `q_slide_start` পিছলে বসা, `q_slide` পিছলে যাওয়া, `q_slide_exit` পিছলে ওঠা, `q_swim_fwd` সাঁতার (আসল), `q_swim_idle` পানিতে ভেসে থাকা, `q_push` ভারী কিছু ঠেলা, `q_pickup_table` টেবিল থেকে তোলা, `q_interact` হাত বাড়িয়ে ধরা, `q_fixing_kneeling` বসে মেরামত করা, `q_chest_open` সিন্দুক খোলা, `q_consume` খাওয়া বা পান করা, `q_farm_harvest` ফসল তোলা, `q_farm_plantseed` বীজ বোনা, `q_farm_watering` গাছে পানি দেওয়া, `q_treechopping` গাছ কাটা, `q_hit_chest` বুকে আঘাত পাওয়া, `q_hit_head` মাথায় আঘাত পাওয়া, `q_hit_knockback` ধাক্কা খেয়ে পেছানো, `q_death` লুটিয়ে পড়া, `q_punch_jab` সোজা ঘুষি, `q_punch_cross` জোর ঘুষি, `q_melee_hook` পাশ থেকে ঘুষি, `q_overhandthrow` উপর থেকে ছোড়া, `q_sword_idle` তলোয়ার হাতে দাঁড়ানো, `q_sword_attack` তলোয়ারের কোপ, `q_sword_block` তলোয়ারে ঠেকানো, `q_sword_dash` তলোয়ার নিয়ে ছুটে যাওয়া, `q_sword_regular_combo` তলোয়ারের কয়েক কোপ, `q_sword_heavy_combo` ভারী তলোয়ারের কোপ, `q_idle_shield` ঢাল ধরে থাকা, `q_shield_oneshot` ঢাল দিয়ে মারা, `q_shield_dash` ঢাল নিয়ে ধাক্কা, `q_spell_simple_idle` জাদু করা, `q_spell_simple_shoot` জাদু ছোড়া, `q_zombie_idle` ভূতের দাঁড়ানো, `q_zombie_walk_fwd` ভূতের হাঁটা, `q_zombie_scratch` ভূতের আঁচড়।

**স্বভাব:** `scratchHead` মাথা চুলকানো, `chinRub` থুতনিতে হাত, `mustache` গোঁফে তা, `wipeSweat` ঘাম মোছা, `rubEyes` চোখ কচলানো, `yawn` হাই, `stretch` আড়মোড়া, `sneeze` হাঁচি, `cough` কাশি, `nailBite` নখ কামড়ানো, `facepalm` কপালে হাত, `hayHay` হায় হায়, `holdEars` কান ধরা, `earSquat` কান ধরে ওঠবস, `akimbo` কোমরে হাত, `crossArms` বুকে হাত, `bellyRub` পেটে হাত, `shy` লজ্জা, `shiver` শীতে কাঁপা, `lookAround` এদিক-ওদিক তাকানো, `watch` ঘড়ি দেখা, `doze` ঝিমানো

**মুখের ভাব:** `normal` `happy` `laugh` `sad` `cry` `angry` `surprise` `fear` `sleepy` `think` `sly` `excited` উত্তেজিত, `love` মায়া, `wink` চোখ টেপা, `proud` গর্ব, `worried` দুশ্চিন্তা, `disgust` বিরক্ত, `tired` ক্লান্ত, `shout` চিৎকার

**সঙ্গীত** (`proj` এর দ্বিতীয় ঘর): `folk` লোকগান, `river` বাঁশি, `utshob` উৎসব, `kids` ছোটদের, `sad` দুঃখ, `desh` দেশ, `ad` বিজ্ঞাপন, `calm` শান্ত, `suspense` রহস্য

**পরিবেশের শব্দ:** `a:birds` `a:night` `a:rain` `a:river` `a:city` | **ইফেক্ট:** `s:ding` `s:schoolbell` `s:rickbell` `s:boing` `s:whoosh` `s:pop` `s:clap` `s:thunder` `s:steps` `s:knock` `s:drumroll` `s:tada` `s:rooster`

**time:** `morning` `noon` `evening` `night` | **weather:** `none` `rain` `fog` `petals` `leaves` `confetti` `fireflies` `fireworks` `dust` | **trans:** `none` `fade` `white` `circle` `slide` `blinds` | **filter:** `none` `warm` `vivid` `old` `bw` `cool` `dream` | **লেখার style:** `title` `art` `lower` `box` `outline` `plain` | **anim:** `fade` `up` `pop` `type` `slide` `none`

## ৭. পরীক্ষা

1. `node --check js/stories/<id>.js`
2. `dev/check.html`: সব সবুজ। ভুল নাম, সময়ের বাইরে যাওয়া বা একটার উপর আরেকটা সংলাপ, গায়ে গায়ে দাঁড়ানো চরিত্র, সব এখানে ধরা পড়ে, কোন দৃশ্যে সেটাও লেখা থাকে। নিচে ভিডিওর আসল দৈর্ঘ্য।
3. `dev/gallery.html?show=tpl&id=st-<id>&k=0.2,0.75`: প্রতিটা দৃশ্যের দুটো ছবি। কেউ কাটা পড়েছে বা ঢাকা পড়েছে কিনা দেখুন।

এখানকার কোড আর তালিকায় অমিল পেলে কোডটাই ঠিক; তালিকাটা একই commit এ ঠিক করে দিন।
