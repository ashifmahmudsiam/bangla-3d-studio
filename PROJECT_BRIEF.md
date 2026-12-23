# বাংলা 3D স্টুডিও: প্রজেক্টের সারাংশ

নতুন ডেভেলপার এই একটা ফাইল পড়লেই যেন কাজ চালিয়ে যেতে পারেন, সেজন্য লেখা।
(English summary at the bottom.)

**নতুন চরিত্র, জায়গা বা অন্য কিছু যোগ করতে চান? সোজা [৮. আর্কিটেকচার](#৮-আর্কিটেকচার-কোথায়-কী-রাখবেন-কীভাবে-সামলাবেন) অংশে যান।**
**কাজ শুরু করার আগে [৯. কাজের নিয়ম](#৯-কাজের-নিয়ম-ai-ও-ডেভেলপার-সবার-জন্য) পড়ুন।**

Live: https://ashifmahmudsiam.github.io/bangla-3d-studio/ (GitHub Pages, `main` branch)

## ০. কোন কাজে কোথায় যাবেন

পুরো ফাইল সব কাজে পড়তে হয় না। ৭ আর ৯ নম্বর অংশ সবসময় পড়ুন, তারপর নিজের কাজের সারি:

| মালিক যা চান | পড়ুন | বদলাবেন | কীভাবে বুঝবেন হয়েছে |
|---|---|---|---|
| নতুন ভিডিও বা গল্প | `STORY_GUIDE.md` | নতুন `js/stories/<id>.js`, আর তিন HTML এ এক লাইন | `dev/check.html` সবুজ, দৈর্ঘ্য ঠিক, `dev/gallery.html?show=tpl&id=st-<id>` এ ছবি ঠিক |
| একটা সাধারণ মানুষ | ৮ এর "মালিকের নিয়ম", ৮.৫ | `js/people.js` এ এক লাইন `P(...)` | `dev/gallery.html` এ দেখা, `check.html` |
| নতুন কার্টুনের দল | ৮ পুরোটা, `js/packs/tungtang.js` | নতুন `js/packs/<id>.js`, আর তিন HTML এ এক লাইন | এডিটরে নতুন ক্যাটাগরি, `check.html` |
| নতুন জায়গা বা জিনিস | ৮.২, কাছাকাছি একটা জায়গা বা জিনিসের কোড | `js/env.js` বা `js/props.js` | `dev/gallery.html?show=envs` বা `props` |
| নতুন কাজ বা স্বভাব | ৮.২, `js/actions.js` | `js/actions.js` | `dev/gallery.html?show=actions`; ছোট, বড়, টুপি পরা চরিত্রে |
| কণ্ঠ, গান, শব্দ | ৫, ৬ এর শব্দ অংশ | `js/speak.js`, `voice.js`, `audio.js` | এডিটরে বানিয়ে শোনা, আর এক্সপোর্ট |
| বোতাম, পর্দা, ফোন | ৫ এর `ui.js` সারি | `js/ui.js`, `css/style.css` | কম্পিউটারে আর ৩৬০×৬০০ মাপে |
| ভিডিও নামে না | ৫, ৯.৭ | `js/export.js` | ছোট ভিডিও বানিয়ে চালিয়ে দেখা |

বড় ফাইল (`jhuli.js`, `ui.js`, `character.js`) পুরোটা না পড়ে আগে নাম দিয়ে খুঁজুন।

## ১. মালিক কী চান

- একটা ওয়েবসাইট, যেখানে ব্রাউজারেই শুরু থেকে শেষ পর্যন্ত 3D অ্যানিমেশন ভিডিও বানানো যাবে।
- সবকিছু HTML, CSS, JavaScript দিয়ে। চরিত্রও কোড দিয়ে বানানো, বাইরের 3D মডেল ফাইল নয়।
- বাংলাদেশি পরিবেশ: গ্রাম, শহর, মানুষ, পোশাক, দিবস।
- অনেক চরিত্র ও লোকেশন, কণ্ঠ, গান, নিজের গান আনার সুবিধা, বাংলা ও ইংরেজি সাবটাইটেল।
- সবকিছু সম্পাদনা করা যাবে। শেষে ইউটিউব ও ফেসবুকের মাপে ভিডিও এক্সপোর্ট।
- ব্যবহারকারী প্রোগ্রামিং জানেন না, তাই পর্দার সবকিছু সহজ হতে হবে।
- ভিডিওর ধরন: গল্প/কার্টুন, শিক্ষামূলক, বিজ্ঞাপন, দিবস/উৎসব।
- চরিত্রের ধরন: কিউট কার্টুন (বড় মাথা, গোল চোখ)। ভাষা: বাংলা ও ইংরেজি, শুরুতে বাংলা।
- PNG, SVG, GIF ছবি আর GLB/glTF মডেল এনে নড়ানো যাবে।
- ২ বছরের শিশু থেকে ১০০ বছরের বৃদ্ধ, সব বয়সের চরিত্র আর কণ্ঠ থাকবে।
- "ঠাকুরমার ঝুলি"র ১৪টা গল্পের সব চরিত্র, জায়গা আর কণ্ঠ, গল্পের বর্ণনার সাথে মিলিয়ে। দেখতে সাধারণ কার্টুনের চেয়ে সুন্দর, পুরোনো বাংলার গল্পের মতো।
- লেখা দিলে সেটা মানুষের মতো বাংলা কণ্ঠে বলবে, ভিডিওতেও থাকবে।
- Linux ব্যবহারকারী ডেভেলপারও যেন কাজ করতে পারেন।
- ফোনেও সহজে চালানো যাবে (responsive)।
- সব ডেভেলপার যেন একই নিয়মে, একই আর্কিটেকচারে কাজ করেন (৮ নম্বর অংশ)।

## ২. যা হয়ে গেছে

| বিষয় | কী আছে |
|---|---|
| ঠাকুরমার ঝুলি | ১৪ গল্পের ২৪৪টা চরিত্র (একই চরিত্রের আলাদা বেশ সহ), ২০টা জায়গা, ৩৩টা জিনিস ও জন্তু, ২২ রকম বিশেষ কণ্ঠ (রাক্ষস, শিয়াল, পেঁচা...) |
| টুংটাং ও তার পাড়া | এই স্টুডিওর নিজের বানানো দল: টিনের রোবট টুংটাং, পুরোনো রোবট জং দাদা, ঝুমি, রাফু, ময়না, বাদল, নানু (৮টা সাজ); ৪টা জায়গা (গ্যারেজ, পাড়া, ছাদ, মাঠ), ১০টা জিনিস, ২টা রোবট-কণ্ঠ, ১টা নমুনা গল্প। টুংটাং কথার মানে আক্ষরিক বোঝে, হারানো জিনিস কুড়ায় |
| চরিত্র | সাধারণ ১০০টা রেডিমেড: ৩২টা `character.js` এ আর বাকিটা `people.js` এ, তার মধ্যে আলাদা "মাদ্রাসা" ভাগ আর অনেকে বাঙালি চেহারার (ডাক্তার, পুলিশ, জেলে, চা-শ্রমিক, ক্রিকেটার, মা, বাবা, কৃষক, গ্রামের বধূ, হুজুর, শিক্ষক, বাউল, ২ বছরের খোকা, ১০০ বছরের বুড়ি...); বয়স ২ থেকে ১০০ বছর (শরীর, মাথা, পাকা চুল, ভাঁজ, কুঁজো ভাব নিজে বদলায়), চুল, পোশাক, রং, হাতের জিনিস বদলানো যায় |
| অ্যাকশন | হাঁটা, দৌড়, নাচ, সালাম, মোনাজাত, ধান কাটা, নৌকা বাওয়াসহ ৪০টির বেশি, মসৃণভাবে মেশে |
| পেশার কাজ | ব্যাটিং, বোলিং, ঝাড়ু, রান্না, সেলাই, জাল ফেলা, ছবি তোলা, হাত মেলানোসহ ২১টি (`actions.js` এর `WORK`) |
| নিজের চরিত্র | "সাজ" এর উপরে "⭐ আমার চরিত্রে রাখুন"; পরে সব ভিডিওতে "আমার চরিত্র" তালিকায়। ওখানে নিজের GLB বা ছবি আপলোড করা যায়, আর নিজের নামে ভাগ বানিয়ে চরিত্র ভাগে রাখা যায় (`B3.myCats`, IndexedDB `mycats`; ভাগ তুললে চরিত্র মোছে না)। শুধু ওই ব্রাউজারে থাকে (IndexedDB `kv` → `mychars`)। "🎲 নতুন কেউ" মানানসই একজন মানুষ বানায় (`B3.randomPerson`)। নাম লিখে সব চরিত্র খোঁজা যায় |
| স্বভাব | মাথা চুলকানো, হাই, হাঁচি, গোঁফে তা, কান ধরে ওঠবসসহ ২৯টি। চুপচাপ দাঁড়িয়ে থাকলে চরিত্র বয়স অনুযায়ী নিজে থেকেও করে (`B3.habitClips`), "সাজ" থেকে বদলানো বা বন্ধ করা যায়। নতুন স্বভাব: `actions.js` এর `HABITS` এ এক লাইন; হাত কোথায় ছোঁবে তা `B3.SPOTS` এর নাম দিয়ে বলুন, মাপ নিজে মেলে |
| জীবন্ত ভাব | প্রতিটা চরিত্র শ্বাস নেয় (বুক, কাঁধ, মাথা ওঠানামা করে), অনিয়মিত পলক ফেলে, এদিক-ওদিক তাকায়, শরীর একটু দোলে; সব অ্যাকশনের সাথেই চলে, প্রত্যেকের তাল আলাদা, বয়স অনুযায়ী গতি (`B3.lifeAt`, `js/actions.js`)। এডিটর থেমে থাকলেও চলে (`ui.js` এর `live`), ভিডিওতে শুধু `t` থেকে |
| মুখ | ১৯টা ভাব, চোখের পলক। ঠোঁট মেলে কথার অক্ষর ধরে (`js/lips.js`): লেখা থেকে ধ্বনি, অডিও থেকে সময়; আ তে হাঁ, উ তে গোল, প-ব-ম তে বন্ধ। Piper কণ্ঠে মাপা গড় ভুল প্রায় ০.০৪ সেকেন্ড |
| হাঁটা-বসা | পা মাটিতে আটকে থাকে, পিছলায় না (`B3.gaitPose`); গতি আর বয়স অনুযায়ী পদক্ষেপ; বসা-ওঠা ঝুঁকে, এক পা এক পা করে; কথা বলার সময় নিজে থেকে হাত নাড়ে (`B3.talkClips`) |
| ভেতরে না ঢোকা | মানুষ, গাছ, গাড়ি, ঘর কেউ কারও ভেতর দিয়ে যায় না: পাশের খালি জায়গা, ঘুরে যাওয়া বা পাশ কাটানো নিজে হয় (`js/paths.js`)। মানুষের মাপ আসল শরীর আর চলতি কাজের ভঙ্গি থেকে নেওয়া (`shapeOf`), আপলোড করা মডেলেরও। কারও পথ সোজা আরেকজনের উপর দিয়ে গেলে গা ঘেঁষে যায়, দুজনে টলে আর বিরক্ত হয়ে তাকায় (`B3.bumpAt`; বন্ধ: `scene.nobump`)। রিকশা ও সিএনজির চালক নিজে বসে (`byId.x.driver`, `p.driver`: auto/yes/no)। দরকারে "জায়গা" থেকে একজনের জন্য বন্ধ করা যায় (`o.pass`) |
| আপলোড করা চরিত্র | "আমার চরিত্র" এ দেওয়া GLB বা ছবি পুরো চরিত্র হয় (`js/upchar.js`): কথা, ঠোঁট, হাঁটা, কাজ, ভাব, কণ্ঠ। হাড়সহ (rigged) GLB সব কাজ করে; হাড় ছাড়া মানুষের মডেলে বসানোর সময়ই হাড় বসে (`B3.autoRig`), ছবি ফুলে গোল হয় (`B3.puffDoll`), মানুষের গড়ন না হলে আগের মতো হাত-পা নড়ে না। হাত মাথা-গায়ে ঠিক জায়গায় ছোঁয় (`reach`), বসা-শোয়ায় শরীর মাটিতে থাকে (`settle`)। মুখের ভাব (হাসি, রাগ, কান্না, পলক) মডেলে morph না থাকলেও বসে (`js/mood.js`)। "🧊 ছবি থেকে আসল 3D" (3D ভান্ডার আর আমার চরিত্র এ): মালিক AI বাছেন (ফ্রি TRELLIS, বা নিজের fal.ai key তে TRELLIS.2 আর Meshy 6), তারপর গোল GLB হয় আর হাড় বসে; সীমা শেষ বা ভুল হলে কারণ দেখায়, চুপচাপ পাতলা করে না। পাতলা কাগজের পুতুল (`B3.imageGLB`) শুধু মালিক বাছলে। GIF ছবি হিসেবেই থাকে |
| GLB নামানো | যেকোনো চরিত্রের "সাজ" এ "⬇ GLB ফাইল নামান": হাড়, পোশাক, পলক, ঠোঁট আর ১৯টা অ্যানিমেশনসহ (`js/glb.js`)। স্টুডিওর নিজের চরিত্র কোড হিসেবেই থাকে, তাই পোশাক-রং বদলানো যায়। মালিকের কম্পিউটারের `glb/` ফোল্ডারে সবগুলো নামানো আছে, বড় বলে Git এ নেই |
| বাইরের নড়াচড়া | চরিত্রের "কাজ" এ "⭐ আমার নড়াচড়া": মালিক নিজে Mixamo থেকে FBX (বা pack এর zip, বা অ্যানিমেশনসহ GLB) নামিয়ে দেন, স্টুডিও সেটাকে নিজের ভঙ্গিতে বদলে সব চরিত্রে চালায় (`js/motion.js`)। ব্রাউজারে থাকে, "সেভ" করা প্রজেক্ট ফাইলেও যায় |
| 3D ভান্ডার | বাঁয়ের "3D ভান্ডার": ১) Quaternius এর ১৪৫৩টা CC0 মডেল ১৫ ভাগে, চাপলে নামে (`js/library.js`, তালিকা `js/lib-cc0.js`); ২) Sketchfab এ খোঁজা (শুধু CC0 আর CC BY), নামাতে ব্যবহারকারীর নিজের token (`localStorage` এর `b3_sketchfab`) বা নিজে নামানো GLB/zip। CC BY এর নির্মাতার নাম "ইউটিউব তথ্য" এ আসে |
| মডেলের নিজের নড়াচড়া | অ্যানিমেশনসহ GLB (পশু, মাছ, রোবট): থামলে দাঁড়ানোর, সরলে হাঁটার অ্যানিমেশন নিজে থেকে (`B3.clipRoles`); টাইমলাইনে `moves` এ `{action:"clip:<নম্বর>"}` (`B3.clipAt`)। সব নড়াচড়া ছবি দেখে বাছা যায়: 3D ভান্ডার, "🎬 নড়াচড়া" |
| আসল মানুষের নড়াচড়া | চরিত্রের "কাজ" এ "🎬 আসল মানুষের মতো নড়াচড়া": Quaternius Universal Animation Library (CC0) থেকে ৬৮টা, id `q_...` |
| দেশি গাছ ও মাদ্রাসা | ১৪টা দেশি গাছ (কাঁঠাল, লিচু, জাম, নিম, কদম...), সব গাছের পাতা বাতাসে নড়ে; মাদ্রাসার উঠান ও শ্রেণিকক্ষ (`js/desh.js`) |
| পেশার জায়গা ও জিনিস | ৭টা জায়গা (হাসপাতাল, রান্নাঘর, অফিস, ক্রিকেট মাঠ, খবরের স্টুডিও, পোশাক কারখানা, বাড়ি তৈরির জায়গা), ২৪টা জিনিস (সেলাই মেশিন, অ্যাম্বুলেন্স, ফুচকার গাড়ি...), `js/work.js` এ |
| লোকেশন | ১৭টা: গ্রামের উঠান, ধানক্ষেত, নদীর ঘাট, হাট, ঢাকার রাস্তা, স্কুল, শ্রেণিকক্ষ, মসজিদ, শহীদ মিনার, স্মৃতিসৌধ, চা বাগান, সৈকত, সুন্দরবন... |
| জিনিস | গাছ, ঘর, রিকশা, সিএনজি, বাস, গরু, বাঘ, 3D লেখা, ব্যানার, নিজের ছবিসহ ৭০টির বেশি |
| নিজের ফাইল | PNG, SVG, JPG, WebP, নড়াচড়া করা GIF, GLB/glTF (মডেলের নিজের অ্যানিমেশনসহ) |
| নড়াচড়া | যেকোনো জিনিস বা ছবির জন্য ২২টা: দোলা, লাফ, ভাসা, ডানা ঝাপটানো, ঘোরা, আসা, চলে যাওয়া...; আলাদা হাত-পায়ের PNG শরীরে জুড়ে পুতুল বানানো যায় |
| আলো ও ইফেক্ট | ভোর/দুপুর/গোধূলি/রাত, বৃষ্টি, কুয়াশা, পাপড়ি, আতশবাজি, রঙের ফিল্টার, ট্রানজিশন |
| ক্যামেরা | শট প্রিসেট, কী-ফ্রেম, কাট বা ভেসে যাওয়া, অনুসরণ, কাঁপুনি |
| টাইমলাইন | একাধিক দৃশ্য, ক্লিপ টানা ও ছোট-বড় করা, কী-ফ্রেম, অটো-কী, "হেঁটে যাও"; আবহ সঙ্গীত, সব চরিত্রের কণ্ঠ আর পরিবেশের শব্দ আলাদা সারিতে ঢেউসহ দেখা যায় (`bedEl`, `voiceEl`), 🔊 চেপে বন্ধ-চালু |
| শব্দ | ৯টা আবহ সঙ্গীত, ৫টা পরিবেশের শব্দ, ১৩টা ইফেক্ট (সব কোড দিয়ে তৈরি), লেখা থেকে বাংলা কণ্ঠ (১৬ জন বক্তা), কণ্ঠ রেকর্ড, রেকর্ড করা গলা চরিত্রের বয়স ও ছেলে-মেয়ে অনুযায়ী বদলানো, অডিও ফাইল আনা, কথার সময় গান নিজে আস্তে হয় |
| লেখা | ৬ রকম স্টাইল, ৬ রকম অ্যানিমেশন, সংলাপের বেলুন |
| সাবটাইটেল | বাংলা, ইংরেজি, দুটোই বা বন্ধ; আলাদা `.srt` ফাইলও নামে |
| সেভ | ব্রাউজারে অটো-সেভ, `.b3d.json` ফাইলে সেভ ও খোলা, আনডু/রিডু |
| এক্সপোর্ট | MP4 (H.264 + AAC): 16:9, 9:16, 1:1, 4:5; ৭২০p থেকে 4K; ২৪/৩০/৬০ fps; থাম্বনেইল PNG |
| টেমপ্লেট | ১১টা রেডিমেড ভিডিও ও একটা খালি প্রজেক্ট |
| লম্বা ভিডিও | ১০ মিনিট 1080p একটা কম্পিউটারে বানিয়ে দেখা হয়েছে: ঠিক ৬০০ সেকেন্ড, শব্দসহ, ৮৭৯ MB। কণ্ঠ লেগেছিল কৃত্রিম শব্দ; আসল কণ্ঠসহ দেখা হয়েছে ১ মিনিট পর্যন্ত |

## ৩. এখনো নেই / সীমাবদ্ধতা

- লেখা থেকে কণ্ঠ: প্রথমবার ইন্টারনেট থেকে প্রায় ১১০ MB নামে (jsDelivr ও Hugging Face), পরে ব্রাউজারে জমা থাকে। আবেগ (কান্না, রাগ) আলাদা করে বলতে পারে না। বক্তাদের মধ্যে নারী ২ জন, পুরুষ ১৪ জন (সুর মেপে ভাগ করা)। কিছু শব্দের উচ্চারণ ভুল হতে পারে, তখন যেমন শোনায় তেমন বানানে লিখুন। কণ্ঠ মেপে পরীক্ষা হয়েছে, মানুষের কানে যাচাই বাকি।
- আপলোড করা চরিত্র পরীক্ষা হয়েছে কোডে বানানো মডেল দিয়ে (Mixamo, Blender আর VRM এর হাড়ের নাম); মালিকের দেওয়া হাড় ছাড়া ২টা আসল মডেলে (৪ আর ১৩ লাখ ত্রিভুজ) ২১০টা কাজই দেখা হয়েছে। হাত শরীরের সাথে জোড়া লাগানো বা লম্বা পোশাকের মডেলে হাড় ঠিক না-ও বসতে পারে। অচেনা নামের হাড় হলে `upchar.js` এর `ROLE` এ নাম যোগ করুন। আঁকা ঠোঁট ঠিক জায়গায় না বসলে "সাজ" থেকে সরাতে হয়।
- ঠোঁট মেলানো ১০০% নিখুঁত নয়; গান, চিৎকার বা খুব দ্রুত কথায় ভুল বেশি হতে পারে।
- স্বয়ংক্রিয় অনুবাদ নেই; ইংরেজি সাবটাইটেল হাতে লিখতে হয়।
- ছবি থেকে গোল 3D করে Hugging Face এর `trellis-community/TRELLIS`; ছবি সেখানে যায়, তাই অনুমতি ছাড়া পাঠানো যাবে না। key ছাড়া দিনে একবারের মতো, ফ্রি key দিলে বেশি (আসল key দিয়ে পরীক্ষা হয়নি)। প্রিমিয়াম যায় `queue.fal.run` এ; সেটা নকল উত্তর দিয়ে পরীক্ষা করা, আসল key দিয়ে নয়। দাম `B3.AI3D.ENGINES` এ লেখা, বদলালে সেখানে ঠিক করুন। ওরা ঠিকানা বা নিয়ম বদলালে `ai3d.js` ঠিক করতে হবে। হাড় বসে সামনের ছায়া দেখে, তাই সোজা দাঁড়ানো, হাত-পা ছড়ানো পুরো শরীরের ছবি লাগে; লম্বা পোশাক বা গায়ে লাগা হাত ঠিকমতো আলাদা নাও নড়তে পারে।
- বানানো GLB glTF validator এ ভুল ছাড়া পাশ করেছে; Blender বা Unity তে খুলে দেখা হয়নি।
- Mixamo এর ফাইল বা তা থেকে বদলানো নড়াচড়া এই repo তে রাখা যাবে না: Adobe এর শর্তে আলাদা করে বিলি করা মানা। আঙুল আর কাঁধ তোলা আনা হয় না; হাঁটা-দৌড়ের ফাইল এক জায়গায় চলে, জায়গা বদলাতে "হেঁটে যাও"।
- 3D ভান্ডারের মডেল ফাইল এই repo তে নেই; `github.com/trebeljahr/quaternius-showcase` এর একটা নির্দিষ্ট commit থেকে jsDelivr (না হলে raw.githubusercontent) দিয়ে নামে। ওই repo উঠে গেলে মডেল নামবে না, তখন CC0 ফাইল অন্য কোথাও রেখে `LIB.urls` বদলাতে হবে। একবার নামানো মডেল ব্রাউজারে থাকে।
- CGTrader থেকে একসাথে নামানো তাদের শর্তে মানা। Sketchfab থেকে CC BY-NC, ND বা SA মডেল ভান্ডারে দেখানো হয় না; নির্মাতার নাম সরানো যাবে না।
- SVG ফাইলের ভেতরের নিজস্ব অ্যানিমেশন চলে না, স্থির ছবি হিসেবে আসে (নড়াচড়া এডিটর থেকে দিতে হয়)। Draco দিয়ে চাপা GLB, আর FBX/OBJ খোলে না। GIF নড়াতে ব্রাউজারে `ImageDecoder` লাগে; না থাকলে প্রথম ছবিটাই দেখায়।
- কণ্ঠ বদলানো পরীক্ষা হয়েছে কৃত্রিম শব্দ দিয়ে; আসল মাইকের গলায় এখনো শোনা হয়নি।
- দুই চরিত্রের একে অপরকে ধরা (কোলাকুলি, হাত মেলানো) নেই। আঙুল আলাদা নড়ে না।
- ফোনের লেআউট পরীক্ষা হয়েছে Edge এর ফোন-নকলে (৩২০×৫৬৮ থেকে ট্যাবলেট, শোয়ানো ফোন, আঙুলের চাপ আর নকল কিবোর্ড সহ); আসল ফোনে গতি, লেখা থেকে কণ্ঠ আর ভিডিও এক্সপোর্ট এখনো যাচাই হয়নি।
- Linux এর কিছু ব্রাউজারে H.264/AAC এনকোডার থাকে না। তখন নিজে থেকেই VP9/Opus দিয়ে MP4 হয়; WebCodecs না থাকলে WebM রেকর্ড হয়। এই বিকল্প পথ দুটো Linux এ এখনো পরীক্ষা করা হয়নি।

- ঠাকুরমার ঝুলি: চেহারা এই স্টুডিওর নিজের ধাঁচে, গল্পের বর্ণনা ধরে বানানো (১৯০৭ এর বই, এখন public domain)। বইয়ের আঁকা ছবি বা কোনো টিভি কার্টুন নকল করা হয়নি। গল্পে যার চেহারা লেখা নেই, তার রং ও পোশাক আন্দাজে।

**কণ্ঠের কোম্পানি (ডিসেম্বর ২০২৬, মালিকের সিদ্ধান্ত):** key ছাড়া স্টুডিওর নিজের Piper কণ্ঠ চলে। "গান ও শব্দ" এর "কথা বলার কণ্ঠ" ভাগে ১৮টা কোম্পানি আর একটা "অন্য যেকোনো" ঘর আছে; প্রতিটায় মালিক নিজের key, মডেল আর কণ্ঠ দেন, "key যাচাই করুন" চাপলে সত্যি একটা কথা বানিয়ে শোনায়।
- key থাকে শুধু ব্রাউজারের `localStorage` এ (`b3_tts`)। কোড, প্রজেক্ট ফাইল, URL, console বা commit এ key কখনো নয়।
- নতুন কোম্পানি = `js/voices.js` এর `P` তালিকায় একটা ঘর (নিয়ম ফাইলের মাথায়)। আগে ওদের কাগজে দেখুন: ব্রাউজার থেকে ডাকা যায় কি না (CORS), বাংলা আছে কি না।
- ২৩ ডিসেম্বর ২০২৬ এ CORS দেখা হয়েছে, আসল key দিয়ে কোনোটাই পরীক্ষা হয়নি। ব্রাউজার থেকে চলে না বলে বাদ: Narakeet, Replicate, Resemble, LMNT। Amazon Polly দেখা হয়নি।
- OpenAI এর TTS মডেল ৬ জানুয়ারি ২০২৭ এ বন্ধ হবে, তখন ঘরটা বাদ দিন।

পরের কাজের ধারণা: আরও চরিত্র ও লোকেশন, কণ্ঠে আবেগ, FBX আমদানি, নিজের বানানো চরিত্র সেভ করে রাখা, দুই চরিত্রের মিলিত অ্যাকশন।

## ৪. চালানো (Windows, Linux, macOS)

কোনো build ধাপ নেই, কিছু install করতে হয় না।

```bash
# সহজ উপায়: index.html ফাইলে ডাবল-ক্লিক
# ডেভেলপমেন্টের জন্য (Node.js থাকলে):
node serve.js        # তারপর http://localhost:5173
# অথবা Python থাকলে:
python3 -m http.server 5173
```

নতুন Chrome, Edge বা Chromium সবচেয়ে ভালো। মাইক রেকর্ডের জন্য `localhost` বা HTTPS থেকে খুলুন।

`http://localhost:5173/dev/gallery.html?show=chars` এ সব মডেল একসাথে দেখা যায়।
`show` এর মান: `chars`, `actions`, `faces`, `props`, `envs`, `scene` (আসল ইঞ্জিনে: `?show=scene&scenes=tj-rajsabha,tj-raja1&act=dance&cam=x,y,z,tx,ty,tz,fov`)। কিছু বদলালে আগে এখানে দেখুন। রেডিমেড ভিডিওর দৃশ্য: `?show=tpl&id=tt-ghuri&k=0.2,0.75`।

## ৫. কোন ফাইলে কী

সব স্ক্রিপ্ট সাধারণ `<script>` (ES module নয়), যেন ডাবল-ক্লিকেও চলে। সবাই `window.B3` তে যুক্ত হয়। `index.html` এর ক্রম গুরুত্বপূর্ণ।

| ফাইল | কাজ |
|---|---|
| `js/fresh.js` | ওয়েবসাইট হালনাগাদ হলে জমানো পুরোনো ফাইল ধরে নতুনটা খোলে; হাতে version লিখতে হয় না |
| `js/kit.js` | ভাষা, গণিত, আকৃতি বানানোর ফাংশন (`box`, `sph`, `lathe`...), কাপড়ের নকশা, `bake` (মেশ জোড়া) |
| `js/actions.js` | অ্যাকশন ও মুখের ভাব |
| `js/face.js` | গল্পের ধাঁচের মাথা: গড়া মুখ, আঁকা চোখ-ঠোঁট, চুলের গোছা, জরির কাপড় (`K.zari`) |
| `js/looks.js` | গোলগাল ধাঁচের (`cute`) মাথা, চুল, দাড়ি, ভ্রু, চোখ (`B3.LOOKS`)। চুল মাথার উপরিতল `headR` ধরে গড়া, তাই মাথার আকৃতি বদলালে চুলও মেলে |
| `js/character.js` | চরিত্রের শরীর, পোশাক, প্রথম ৩২টা চরিত্র |
| `js/people.js` | আরও সাধারণ মানুষ (পেশা, খেলোয়াড়, পরিবার), তাদের টুপি, গলার ও হাতের জিনিস। **নতুন সাধারণ মানুষ এখানে** |
| `js/props.js` | সব জিনিসপত্র |
| `js/env.js` | লোকেশন, দিন-রাতের আলো, আবহাওয়া |
| `js/scenery.js` | গল্পের জায়গার সাজ `B3.polish`: পাতা, মাটি, পাহাড়, কুয়াশা, দেয়ালচিত্র (`K.mural`), মেঝে (`K.floor`) |
| `js/desh.js` | দেশি গাছ, মাদ্রাসার জিনিস ও জায়গা (`madrasa`, `madrasaRoom`) |
| `js/work.js` | পেশার জিনিস (`work` বিভাগ) আর কাজের জায়গা |
| `js/jhuli.js` | ঠাকুরমার ঝুলির সব চরিত্র, নতুন মুখ (রাক্ষস, শিয়াল...), জিনিস, জায়গা |
| `js/model.js` | প্রজেক্টের গঠন, কী-ফ্রেম হিসাব, সেভ, আনডু, SRT |
| `js/media.js` | আনা ছবি, GIF, GLB পড়া; `MOVES` (রেডিমেড নড়াচড়া) |
| `extension/` | আলাদা Chrome extension: অনুমতি দেওয়া (CC0, CC BY) 3D মডেল একসাথে নামায়। শুধু Sketchfab এর সরকারি API আর পাতার নিজের লিংক; টাকার বা বন্ধ রাখা মডেল নামানোর পথ যোগ করা যাবে না। স্টুডিও এর উপর নির্ভর করে না |
| `js/mood.js` | morph ছাড়া মডেল আর ছবির মুখে ভাব: মাথার সামনের ছবি থেকে চামড়া, চোখ, ভ্রু খোঁজা (`B3.faceMap`), তার উপর আঁকা (`B3.moodPatch`) |
| `js/upchar.js` | আপলোড করা GLB বা ছবিকে চরিত্র বানায় (`B3.buildUploaded`): হাড় চেনা (`ROLE`), মুখের morph (`MORPH`), আঁকা ঠোঁট, "সাজ" এর ঘর (`B3.upFields`) |
| `js/glb.js` | চরিত্র থেকে GLB (`B3.charGLB`), ছবি থেকে পাতলা পুতুলের GLB (`B3.imageGLB`), হাড়সহ GLB লেখা (`B3.GLB.skinned`) |
| `js/ai3d.js` | ছবি থেকে গোল 3D (`B3.AI3D.make`, key `localStorage` এর `b3_hf` আর `b3_fal`), হাড় ছাড়া মডেলে হাড় বসানো (`sweep` হাত-পা আলাদা করে, `rigData` হাড় আর ওজন; জামা গায়ে জোড়া থাকলে বগল পর্যন্ত কেটে দুই পাশ বুজায়, যাতে হাত তুললে টান না খায়, `lighten` ভারী মডেল হালকা করে; `B3.rigGLB`, `B3.autoRig`), ছবি ফোলানো (`B3.puffDoll`) |
| `js/moves.js` | নিজেদের লেখা লড়াই, ব্যায়াম, নাচ, চলার অ্যাকশন (`g`: fight, gym, dance, go) |
| `js/motion.js` | FBX/GLB নড়াচড়া -> `B3.ACTIONS['mo_<id>']` (`B3.importMotions`); `vendor/fbx.bundle.js` (three.js FBXLoader + fflate) দরকার হলে তবেই নামে |
| `js/moves-cc0.js` | CC0 নড়াচড়ার তথ্য (যন্ত্রে বানানো, হাতে বদলাবেন না), `B3.addMotionPack` দিয়ে `B3.ACTIONS` এ যায় (`g`: real) |
| `js/library.js` | 3D ভান্ডার: `B3.LIB.fetch`, `B3.LIB.zipToGLB` (glTF zip -> GLB), `B3.LIB.SF` (Sketchfab), `B3.LIB.creditsOf` |
| `js/lib-cc0.js`, `lib/*.webp` | মডেলের তালিকা আর ছোট ছবি (যন্ত্রে বানানো) |
| `js/voice.js` | ২ থেকে ১০০ বছরের কণ্ঠ আর গল্পের কণ্ঠ `KINDS` (pitch, formant, গর্জন, কাঁপা, প্রতিধ্বনি) |
| `js/audio.js` | সঙ্গীত ও শব্দ তৈরি, মিক্সিং, রেকর্ড |
| `js/lips.js` | কথার লেখা আর অডিও মিলিয়ে ঠোঁটের আকার: `B3.lipsAt(says, t)` → `{ o হাঁ, w গোল/চওড়া, c বন্ধ, f দাঁত-ঠোঁট, on কথা চলছে }` |
| `js/paths.js` | কে কোথায় দাঁড়াবে বা কোন পথে হাঁটবে যাতে কিছুর ভেতরে না ঢোকে (`B3.solvePaths`, `B3.placeAt`) |
| `js/speak.js` | লেখা থেকে কণ্ঠ `B3.TTS` (eSpeak NG → Piper bn_BD মডেল → WAV), Worker এ চলে |
| `js/voices.js` | অন্য কোম্পানির TTS এর তালিকা `B3.TTS.providers` (Gemini, Google Cloud, Azure, ElevenLabs, Sarvam ইত্যাদি), key সেভ, যাচাই, ভুলের খবর |
| `js/engine.js` | 3D দৃশ্য আঁকা, লেখা, সাবটাইটেল, ট্রানজিশন |
| `js/export.js` | ভিডিও ফাইল তৈরি; ফাইল টুকরো করে জমে (`fileSink`), তাই লম্বা ভিডিওতে মেমোরি ভরে না |
| `js/templates.js` | রেডিমেড ভিডিও |
| `js/pack.js` | `B3.addPack`: এক দলের সবকিছু এক ফাইল থেকে যোগ করে, ভুল থাকলে সাথে সাথে জানায় |
| `js/packs/` | প্রতিটা দলের আলাদা ফাইল। `tungtang.js` নমুনা |
| `js/stories/` | প্রতিটা ভিডিওর আলাদা ফাইল, `B3.addStory` দিয়ে। `chhokka.js` নমুনা |
| `STORY_GUIDE.md` | ১ থেকে ১০ মিনিটের বা আরও লম্বা ভিডিও লেখার নিয়ম, নমুনা আর সব id |
| `dev/check.html` | তোলার আগের পরীক্ষা: সব চরিত্র, জিনিস, জায়গা বানিয়ে দেখে; ভিডিওতে ভুল id, সংলাপের সময়, গায়ে গায়ে দাঁড়ানো ধরে, দৈর্ঘ্য দেখায় |
| `dev/gallery.html` | চোখে দেখার পাতা |
| `js/ui.js` | এডিটরের পুরো পর্দা। ফোনে `phone` সত্য হয়, `html` এ `.phone` / `.land` ক্লাস বসে, `setPane('add'\|'say'\|'edit'\|'time'\|'')` একবারে একটা প্যানেল খোলে; লেখার সময় `.typing` বসে আর কিবোর্ডের উপরের অংশটুকুতে পর্দা মাপা হয় (`--u`)। কম লাগে এমন অপশন `fold(key, নাম, [...])` এর ভাঁজে রাখুন, সামনে শুধু রোজকার জিনিস। `lines()` = "কথা" ট্যাব (দৃশ্যের সব সংলাপ, কণ্ঠ, রেকর্ড); ফোনের সাজ `css/style.css` এর শেষে |
| `vendor/` | three.js 0.188 (OrbitControls, TransformControls, GLTFLoader, SkeletonUtils.clone → `cloneSkinned`, MeshoptDecoder, mergeGeometries সহ esbuild দিয়ে এক IIFE ফাইলে, নাম `THREE`), mp4-muxer 5.2.2 |
| `fonts/` | Hind Siliguri, Galada (SIL Open Font License) |

## ৬. প্রজেক্ট ফাইলের গঠন

```
project { name, aspect, sub{mode,size,color,box}, music{src,vol,off}, scenes[] }
scene   { name, dur, env, time, weather, trans, filter, amb, objs[], cam{keys[],follow,shake}, texts[], audio[] }
object  { kind: 'char'|'prop', type, p{সাজ}, keys[{t, p, r, s, e}], att, on, off,
          acts[{action,start,dur}], faces[{face,start,dur}], says[{start,dur,text,en,src,vfx,bubble}],
          moves[{action,start,dur,speed,amt,pv}] (শুধু prop) }
শব্দের src: 'm:folk' সঙ্গীত, 'a:birds' পরিবেশ, 's:ding' ইফেক্ট, 'f:<id>' ব্যবহারকারীর ফাইল
  vfx: 'auto' (বয়স অনুযায়ী), 'none', বা 'm9', 'f70' (লিঙ্গ + বয়স), 'rakshas40*0.95' (ধরন + বয়স * সুর)
  চরিত্রের p.src, p.up ('model'|'image'): আপলোড করা চরিত্র। o.pass: true হলে অন্য কিছুর ভেতর দিয়ে যেতে পারে; scene.noclip: true হলে পুরো দৃশ্যে
  says এর tts: { who: 'auto'|'s0'..'s15', speed, text } লেখা থেকে বানানো কণ্ঠের তথ্য
চরিত্রের p.style: 'cute' (বড় মাথা, গোল চোখ) বা 'golpo' (ঠাকুরমার ঝুলির ধাঁচ) বা 'bangali' (বাঙালি চেহারা: আসল গড়নের মুখ ও শরীর)
```

সময় সেকেন্ডে, দৃশ্যের শুরু থেকে। `keys` এ `p` অবস্থান, `r` ঘূর্ণন (রেডিয়ান), `s` মাপ, `e` গতি। চরিত্র +Z দিকে মুখ করে।

## ৭. যে নিয়মগুলো ভাঙা যাবে না

1. **প্রতিটা ফ্রেম শুধু সময় `t` থেকে হিসাব হয়।** `Math.random()` বা আগের ফ্রেমের উপর নির্ভর করবেন না; তাহলে প্রিভিউ আর ভিডিও আলাদা হয়ে যাবে। এলোমেলো দরকার হলে `B3.rng(seed)`।
2. পর্দার সব লেখা `['বাংলা', 'English']` আকারে দিন, `B3.T()` ভাষা বাছে।
3. ব্যবহারকারীর লেখা কখনো `innerHTML` এ বসাবেন না; `h()` ফাংশন ব্যবহার করুন।
4. যে অংশ নড়বে তাকে `live()` দিয়ে চিহ্নিত করুন, নইলে `bake` তাকে স্থির অংশের সাথে জুড়ে দেবে।
5. বাংলা লেখা অক্ষর ধরে ভাঙবেন না (যুক্তাক্ষর নষ্ট হয়); `Intl.Segmenter` ব্যবহার করুন।
6. চরিত্রের জায়গা লাগলে `B3.trs` নয়, `B3.placeAt(stage, o, t)` নিন; `trs` দেয় প্রজেক্টে লেখা জায়গা, `placeAt` দেয় বাধা এড়ানোর পরের আসল জায়গা। `paths.js` প্রজেক্টের `keys` কখনো বদলায় না।
7. নতুন গাছের পাতায় `mat(রং, { wind: n })` দিন (১ লম্বা পাতা, ২ তালজাতীয়, ৩ ঘাস-ফুল-ধান, ৫ পাতার গোছা), তবেই বাতাসে নড়বে। বাতাসও শুধু `t` থেকে।
8. ফাইলের পথ relative ও ছোট হাতের অক্ষরে রাখুন, Linux এ বড়-ছোট অক্ষর আলাদা।

## ৮. আর্কিটেকচার: কোথায় কী রাখবেন, কীভাবে সামলাবেন

সবাই এই নিয়মে কাজ করবেন। মূল কথা একটাই: **নতুন চরিত্রের দল = `js/packs/` এ একটা নতুন ফাইল।** ইঞ্জিন বা এডিটরের ফাইলে হাত দিতে হয় না।

### মালিকের নিয়ম: নতুন চরিত্র কোন ক্যাটাগরিতে যাবে

"চরিত্র" প্যানেলের উপরের বোতামগুলোকে ক্যাটাগরি বলা হয় (সাধারণ মানুষ, টুংটাং ও তার পাড়া, ঠাকুরমার ঝুলি)। কোডে নতুন ক্যাটাগরি মানে একটা প্যাক।

| মালিক যা বললেন | যা করবেন | কোথায় |
|---|---|---|
| "**অমুক কার্টুনের** চরিত্র যোগ করো" | ওই কার্টুনের নামে **নতুন ক্যাটাগরি** বানিয়ে তার সব চরিত্র সেখানে রাখুন। ক্যাটাগরি আগে থেকে থাকলে সেটাতেই যোগ করুন, দ্বিতীয়টা বানাবেন না | `js/packs/<কার্টুনের নাম>.js`, `n: ['কার্টুনের নাম', 'Name']` |
| "**একটা চরিত্র** যোগ করো" (কোনো কার্টুনের নাম নেই), যেমন "একজন ডাক্তার যোগ করো" | **সাধারণ মানুষ** ক্যাটাগরিতে রাখুন, নতুন ক্যাটাগরি নয় | `js/people.js` |
| "**অমুক ক্যাটাগরিতে** একটা চরিত্র যোগ করো" | যে ক্যাটাগরির নাম বলা হয়েছে সেখানেই | সেই প্যাকের ফাইল, বা `js/jhuli.js` |

- এক কার্টুনের চরিত্র কখনো সাধারণ মানুষ বা অন্য কার্টুনের ক্যাটাগরিতে মেশাবেন না।
- ক্যাটাগরিতে অনেক গল্প থাকলে গল্পের তালিকা শুধু ভেতরে ঢুকলে দেখাবে, যেমন ঠাকুরমার ঝুলি।
- **আগে দেখুন কার্টুনটা কার।** নিজের বানানো, public domain, বা মালিকের লিখিত অনুমতি থাকলে তবেই ওই নামে ও চেহারায় যোগ করুন। অন্য কোম্পানির কার্টুন হলে (যেমন Doraemon) সেটা যোগ করবেন না; মালিককে জানিয়ে নিজেদের নতুন নাম ও চেহারার দল বানান, সেই দলের নামেই ক্যাটাগরি হবে। টুংটাং এভাবেই হয়েছে।

### ৮.১ চারটা স্তর

```
৪. পর্দা        js/ui.js, css/style.css                         বোতাম, প্যানেল, ফোনের সাজ
      ↑
৩. বিষয়বস্তু    js/packs/*.js  (নতুন সব এখানে)                  চরিত্র, জায়গা, জিনিস, গল্প
                character.js, people.js, props.js, env.js, work.js, jhuli.js, templates.js   (আগের তালিকা)
      ↑
২. ইঞ্জিন       model, engine, media, voice, audio, speak, export   দৃশ্য আঁকা, শব্দ, ভিডিও
      ↑
১. ভিত্তি       vendor/three, kit.js, actions.js, face.js, looks.js   আকৃতি, রং, নড়াচড়া
```

- উপরের স্তর নিচেরটা ব্যবহার করবে, উল্টোটা নয়। যেমন `engine.js` কখনো কোনো চরিত্রের নাম জানবে না।
- এক প্যাক আরেক প্যাকের উপর নির্ভর করবে না। দুই জায়গায় লাগলে সেটা ভিত্তি বা `props.js` এ তুলুন।
- সব কিছু `window.B3` দিয়ে যুক্ত। নতুন global বানাবেন না। `import`, build, npm প্যাকেজ আনবেন না (ডাবল-ক্লিকে চলা বন্ধ হয়ে যাবে)।

### ৮.২ কোনটা কোথায় রাখবেন

| কী বানাচ্ছেন | কোথায় | কীভাবে |
|---|---|---|
| নতুন ভিডিও (আগের চরিত্র দিয়ে) | `js/stories/<নাম>.js` (নতুন ফাইল) | `B3.addStory({...})`, নিয়ম `STORY_GUIDE.md` এ |
| নতুন চরিত্রের দল | `js/packs/<নাম>.js` (নতুন ফাইল) | `B3.addPack({...})` |
| ওই দলের মুখ, চুল, টুপি, গলার ও হাতের জিনিস | একই প্যাক ফাইল | `races`, `hair`, `heads`, `necks`, `hands` |
| ওই দলের কণ্ঠ | একই প্যাক ফাইল | `voices` |
| ওই দলের জিনিস, জায়গা, নমুনা ভিডিও | একই প্যাক ফাইল | `props`, `places`, `stories` |
| সাধারণ একটা মানুষ (কোনো দলের নয়) | `js/people.js` | `P('id', ['নাম','Name'], { যা আলাদা })`, উপরের `grp` শিরোনামের নিচে |
| সাধারণ মানুষের টুপি, গলার বা হাতের জিনিস | `js/people.js` → `add('head' / 'neck' / 'hand', ...)` | নাম অন্য প্যাকের সাথে মিললে `pack.js` থামিয়ে দেয় |
| সবার কাজে লাগা জিনিস | `js/props.js` | `add('id', 'village', ['নাম','Name'], (p) => ..., [col('#ff0000')])` |
| সবার কাজে লাগা জায়গা | `js/env.js` → `ENVS` | এক লাইন |
| ঠাকুরমার ঝুলির কিছু | `js/jhuli.js` | `J('id', [নাম], 'king', { যা আলাদা })` |
| নতুন কাজ বা মুখের ভাব | `js/actions.js` | `id: { n: ['নাম','Name'], i: '🙂', dur: 3, f: (t) => ({ rf: 1, re: 0.5 }) }` |
| ছবি বা মডেলের নড়াচড়া | `js/media.js` → `MOVES` | এক লাইন |
| সঙ্গীত, পরিবেশের শব্দ, ইফেক্ট | `js/audio.js` → `MUSIC`, `AMB`, `SFX` | এক লাইন |
| নতুন বোতাম বা প্যানেল | `js/ui.js` | `h()` দিয়ে, `innerHTML` নয় |

### ৮.৩ নতুন দল যোগ করার ধাপ

১. `js/packs/amardol.js` বানান (নাম ছোট হাতের ইংরেজি):

```js
/* packs/amardol.js: দলটা কী, কার বানানো, কোথা থেকে নেওয়া (দুই লাইনে) */
(function (B3) {
  'use strict';
  const { box, sph, G } = B3.K, { P, ground, farTrees } = B3.envKit, { ch, sc, cam, proj, L } = B3.tplKit;

  B3.addPack({
    id: 'amardol', prefix: 'ad', n: ['আমার দল', 'My group'],
    hands: { ghonta: { n: ['ঘণ্টা', 'Bell'], f: (g) => { g.add(sph(0.06, '#f0b93a')); g.at(0, -0.06, 0.05); } } },
    chars: [
      ['mitu', ['মিতু', 'Mitu'], { style: 'cute', years: 9, hair: 'braids', lash: true, top: 'tshirt', topColor: '#3f9a5a', bottom: 'skirt', bottomColor: '#24406e', hand: 'ghonta' }]
    ],
    props: [['bakso', ['বাক্স', 'Box'], (p) => G(box(0.6, 0.4, 0.4, p.color).at(0, 0.2, 0)), [{ k: 'color', t: 'color', n: ['রং', 'Colour'], d: '#c9502c' }]]],
    places: [['bagan', ['বাগান', 'Garden'], [[0, 2.2, 8], [0, 1.4, 0]], '#7fae55', () => [ground('#7fae55'), P('mango', -4, -4), P('ad-bakso', 2, -1), farTrees()]]],
    stories: [{ id: 'golpo', n: ['মিতুর গল্প', "Mitu's story"], d: ['ছোট নমুনা', 'A short sample'], f: () => proj(L('মিতুর গল্প', "Mitu's story"), 'kids', [
      sc('ad-bagan', 5, { objs: [ch('ad-mitu', 0, 1, 0, { name: 'মিতু', acts: [['wave', 0.5, 3]], faces: [['happy', 0, 5]], says: [[0.6, 2.4, 'এসো, খেলি!', 'Come, let us play!']] })], cam: cam([0, [0, 1.8, 6], [0, 1.1, 0]]) })
    ]) }]
  });
})(window.B3);
```

২. তিন ফাইলে এক লাইন করে যোগ করুন, `tungtang.js` এর লাইনের নিচে: `index.html` (`js/packs/amardol.js`), `dev/gallery.html` আর `dev/check.html` (`../js/packs/amardol.js`)।
৩. `dev/gallery.html?show=scene&scenes=ad-bagan,ad-mitu` খুলে চোখে দেখুন।
৪. `dev/check.html` খুলুন; সব সবুজ হতে হবে।
৫. এই ফাইলের ২ নম্বর অংশে (যা হয়ে গেছে) এক লাইন লিখুন।

এডিটরে দলের বোতাম, জায়গার আলাদা শিরোনাম, জিনিসের বিভাগ, ছবি আর টেমপ্লেট নিজে চলে আসে। যে অংশ লাগবে না সেটা বাদ দিন (যেমন শুধু `chars` দিলেও চলে)।

### ৮.৪ নাম ও id এর নিয়ম

- `id` আর `prefix` ছোট হাতের ইংরেজি। `chars`, `props`, `places`, `stories` এ ছোট id লিখবেন, সামনে `prefix-` নিজে বসে (`mitu` → `ad-mitu`)। ব্যবহারের সময় পুরোটা লিখবেন।
- `races`, `hair`, `heads`, `necks`, `hands`, `voices` এ prefix বসে না, তাই সব দলের মধ্যে আলাদা নাম দিন। কণ্ঠের id তে শুধু অক্ষর।
- **প্রকাশ হয়ে গেলে কোনো id বদলাবেন বা মুছবেন না।** ব্যবহারকারীর সেভ করা প্রজেক্ট ওই id খোঁজে। নাম (`n`) যখন খুশি বদলানো যায়।
- চরিত্রে নতুন ঘর (field) দরকার হলে `CHAR_FIELDS` ও `CHAR_DEF` এ যোগ করুন, এমন শুরুর মান দিয়ে যাতে পুরোনো চরিত্র বদলে না যায়।

### ৮.৫ চরিত্র বানানোর নিয়ম

- চরিত্র মানে শুধু তথ্য: `CHAR_DEF` থেকে যা আলাদা, শুধু তা-ই লিখুন। নতুন আকৃতি কেবল তখনই, যখন আগেরগুলো দিয়ে হয় না।
- `years` ২ থেকে ১০০; শরীর, চুল আর কণ্ঠ সেখান থেকে আসে। `style: 'cute'` বড় মাথা, `'golpo'` গল্পের বইয়ের ধাঁচ (প্যাকে না লিখলে এটাই), `'bangali'` বাঙালি চেহারা। `'bangali'` এ আরও দুটো ঘর: `face` (`oval` `round` `long` `square`) আর `nose` (`mid` `wide` `sharp` `small`); একই ভিডিওর লোকেদের এগুলো আলাদা দিন, নইলে সবাই এক রকম দেখায়। এর মাথা `face.js` এ `golpo` র সাথে একই ছাঁচে, `bn` শর্তে আলাদা; `golpo` বদলালে ঠাকুরমার ঝুলির সবাই বদলে যাবে।
- একই চরিত্রের অন্য বেশ আলাদা এন্ট্রি: `mitu`, `mitu-biye`।
- মাপ মিটারে, পা মাটিতে (y = 0), মুখ +Z দিকে। যা নড়বে তাকে `live()`।
- নতুন জাত (`races`): `head`, `body` ছাড়াও `skull(p)` দিলে গোল মাথার বদলে নিজের মাথা, `flat` দিলে সমতল মুখ, `arm(...)` দিলে হাতের সাজ। রোবটে তিনটাই আছে।
- শ্বাস, পলক আর চাউনি নিজে থেকেই আসে, আলাদা করে কিছু লিখতে হয় না। পাথরের মূর্তির মতো চরিত্রে `still: true` দিন।
- নমুনা গল্পে (`stories`) `voice: true` দিলে টেমপ্লেট খোলার সাথে সাথে সব সংলাপের বাংলা কণ্ঠ নিজে তৈরি হয়; নইলে ব্যবহারকারীকে "সব সংলাপের কণ্ঠ একসাথে বানান" চাপতে হয়।
- একটা চরিত্র ৮০,০০০ ত্রিভুজের কম রাখুন, ফোনে যেন চলে।
- **অন্যের চরিত্র নকল নয়।** চরিত্র নিজের বানানো বা public domain হতে হবে। টিভি, সিনেমা, কমিকসের চরিত্র (যেমন Doraemon, Motu Patlu, Mickey) বা তার কাছাকাছি নকল রাখবেন না। ফাইলের মাথায় উৎস লিখুন।

### ৮.৬ একসাথে কয়েকজন কাজ করলে

- এক দল = এক ফাইল = এক জন। তাহলে একই ফাইলে দুজনের ধাক্কা লাগে না।
- `main` ব্রাঞ্চই লাইভ ওয়েবসাইট। নিজের ব্রাঞ্চে কাজ করুন (`pack/amardol`, `fix/export-sound`), তারপর pull request।
- এক pull request এ এক কাজ। দেখতে কেমন হলো তার একটা ছবি দিন।
- ভিত্তি বা ইঞ্জিনের ফাইল বদলালে আগের সব চরিত্র আর জায়গাও দেখতে হবে।

### ৮.৭ তোলার আগে তালিকা

- [ ] `dev/check.html` সব সবুজ
- [ ] `dev/gallery.html` এ চোখে দেখা
- [ ] এডিটরে যোগ করে নড়ানো, সেভ করে আবার খোলা, ছোট একটা ভিডিও এক্সপোর্ট
- [ ] ফোনের মাপে (৩৬০×৬০০) দেখা
- [ ] `index.html` ডাবল-ক্লিক করে (`file://`) খোলে
- [ ] সব লেখা বাংলা ও ইংরেজি দুটোতেই
- [ ] এই ফাইল হালনাগাদ

## ৯. কাজের নিয়ম (AI ও ডেভেলপার সবার জন্য)

এই প্রজেক্টে যে-ই কাজ করুন, মানুষ বা AI (OpenCode, Claude...), শুরু থেকে শেষ পর্যন্ত এই নিয়মে চলবেন।

### ৯.১ শুরু করার আগে

1. নতুন কোড নামান: `git checkout main`, তারপর `git pull origin main`। নিজের না-তোলা কাজ আছে কিনা `git status` দিয়ে দেখুন।
2. এই ফাইল পড়ুন, অন্তত ৭, ৮ আর ৯ নম্বর অংশ।
3. যে ফাইল বদলাবেন, আগে সেটা পড়ুন। আন্দাজে ফাংশন বা id এর নাম লিখবেন না, কোডে খুঁজে নিশ্চিত হোন।
4. মালিক সমস্যা বললে আগে নিজে সেটা ঘটিয়ে দেখুন, আসল কারণ বের করুন, তারপর ঠিক করুন।

### ৯.২ কাজের সময়

1. যা চাওয়া হয়েছে তা পুরোটা করুন, কিন্তু অন্য কিছু ভাঙবেন না বা অকারণে বদলাবেন না।
2. ছোট বদল করুন, পুরো ফাইল নতুন করে লিখবেন না। পুরোনো নিয়ম, নাম আর লেখার ধরন মেনে চলুন।
3. সবার জন্য ঠিক করুন, একটার জন্য নয়। যেমন হাত মাথায় পৌঁছানো ছোট, বড়, টুপি পরা সব চরিত্রে মিলতে হবে।
4. মালিক প্রোগ্রামিং জানেন না। ছোটখাটো সিদ্ধান্ত নিজে নিন; শুধু যেটা সত্যিই তাঁর পছন্দের ব্যাপার, সেটা সহজ ভাষায় জিজ্ঞেস করুন।
5. `.bak`, `_temp` বা পরীক্ষার ফাইল প্রজেক্টে রেখে যাবেন না।

### ৯.৩ পরীক্ষা

1. বদলানো প্রতিটা JS ফাইলে `node --check js/ফাইল.js`।
2. `dev/check.html` খুলে সব সবুজ দেখুন। একটাও লাল থাকলে তুলবেন না।
3. দেখতে কেমন হলো তা চোখে দেখুন (`dev/gallery.html` আর আসল এডিটর)। কোড ঠিক মনে হওয়া যথেষ্ট নয়।
4. যে কাজটা করেছেন সেটা এডিটরে নিজে চালিয়ে দেখুন: থেমে থাকা, চালানো, আর ভিডিও, তিন অবস্থাতেই।
5. নিজে ব্রাউজার খুলতে না পারলে মালিককে `dev/check.html` খুলে "সব সবুজ" কিনা বলতে বলুন, আর তাঁর উত্তরের জন্য অপেক্ষা করুন।
6. বাকি তালিকা ৮.৭ এ।

### ৯.৪ তোলা (push)

1. সব সবুজ হলে তবেই। `main` এ তুললে সেটাই সরাসরি ওয়েবসাইটে চলে যায়।
2. শুধু নিজের বদলানো ফাইল commit করুন, নামটা লিখে (`git add js/packs/tungtang.js`); `git add .` নয়। commit এর বার্তায় কী বদলালো তা এক লাইনে লিখুন।
3. মালিকের কথায় কাজ করা AI সরাসরি `main` এ তুলতে পারে; বাইরের ডেভেলপার আলাদা ব্রাঞ্চ আর pull request দেবেন (৮.৬)।
4. push আটকে গেলে আগে `git pull origin main`, সংঘাত থাকলে দুই পক্ষের কাজই রেখে মেলান, আবার পরীক্ষা করুন।
5. মালিকের স্পষ্ট অনুমতি ছাড়া কখনো নয়: `git push --force`, `git reset --hard`, ব্রাঞ্চ বা অন্যের ফাইল মোছা।
6. কয়েক মিনিট পর লাইভ ওয়েবসাইট খুলে দেখুন বদলটা সত্যিই এসেছে।

### ৯.৫ মালিককে জানানো

1. সহজ বাংলায়, বাংলা অক্ষরে। বোতামের নাম পর্দায় যেমন আছে তেমন লিখুন।
2. যা সত্যিই পরীক্ষা করেছেন শুধু সেটাকেই "হয়েছে" বলুন। যা যাচাই হয়নি (যেমন কানে শোনা, আসল ফোন) তা আলাদা করে বলুন।
3. ভুল হলে সোজাসুজি বলুন কী ভুল ছিল আর কীভাবে ঠিক হলো।
4. এই ফাইলের যে অংশ আর মেলে না, একই commit এ ঠিক করুন।

### ৯.৬ নিরাপত্তা

1. পাসওয়ার্ড, token, API key বা মালিকের ইমেইল কখনো কোডে, commit এ বা প্রকাশ্য ফাইলে লিখবেন না। এই repo সবাই দেখতে পায়।
2. ব্যবহারকারীর ছবি, গলা আর প্রজেক্ট তার ব্রাউজারেই থাকবে, কোনো সার্ভারে পাঠাবেন না।
3. অন্যের চরিত্র, গান বা ছবি অনুমতি ছাড়া যোগ করবেন না (৮.৫)।

### ৯.৭ আগে যে ভুলগুলো হয়েছে

| যা দেখা গেছে | আসল কারণ | তাই |
|---|---|---|
| চরিত্র থেমে থাকে, শ্বাস দেখা যায় না | এডিটর কিছু বদলালে তবেই আঁকত | থেমে থাকা অবস্থাও নিজে দেখুন (`ui.js` এর `live`) |
| নতুন ঘর যোগ করতেই ২৮৪টা চরিত্র লাল | `CHAR_DEF` এ শুরুর মান দেওয়া হয়নি | `CHAR_FIELDS` এর সাথে `CHAR_DEF` ও |
| হাতা বা টুপির ভেতরটা দেখা যায় | `lathe` এর বিন্দু উপর থেকে নিচে লেখা ছিল, তাই তল উল্টো | `lathe` এ নিচ থেকে উপরে লিখুন |
| মাটির নিচে আকাশ দেখা যায় | ক্যামেরা মাটির নিচে নামত | `B3.CAM_LOW` সরাবেন না |
| ভুল id দিলে অন্য চরিত্র আসে | `B3.newChar` না পেলে প্রথম চরিত্র নেয় | `check.html` ধরে; id কোডে খুঁজে নিন |
| ওয়েবসাইটে পুরোনোটা দেখায় | GitHub Pages ১০ মিনিট পর্যন্ত জমিয়ে রাখে | কয়েক মিনিট পর রিফ্রেশ; `fresh.js` নিজে ধরে |
| লম্বা ভিডিওতে মেমোরি ভরার ঝুঁকি | পুরো ফাইল মেমোরিতে জমত | `export.js` এর `fileSink` রাখুন |
| "হয়ে গেছে" বলা, কিন্তু অন্যরা পায় না | কাজ শুধু নিজের কম্পিউটারে বা অন্য ব্রাঞ্চে ছিল | `main` এ push হয়েছে কিনা দেখুন, তারপর লাইভ সাইট |

নতুন কোনো ভুলের আসল কারণ পেলে এখানে এক সারি যোগ করুন।

---

## English summary

**Start here:** section 0 maps each kind of request to what to read, which file to change and how to verify it. Section 9.7 lists past bugs and their real causes. Cloud voices with the user's own key live in `js/voices.js`; keys stay in localStorage only and must never enter code, projects or URLs.

A browser-only 3D cartoon video maker with a Bangladeshi setting, built for a user who does not code. Plain HTML/CSS/JS, no build step, no backend. Characters, props, locations, music and sound effects are all generated in code. Projects autosave to IndexedDB and export to MP4 through WebCodecs, rendered frame by frame.

- Run: open `index.html`, or `node serve.js` (or `python3 -m http.server 5173`) on any OS.
- Scripts are classic scripts sharing `window.B3`; load order in `index.html` matters.
- Rendering must stay a pure function of time `t`, so preview and export match.
- UI strings are `['Bangla', 'English']` pairs resolved by `B3.T()`.
- `js/media.js` imports PNG/SVG/JPG/WebP, animated GIF and GLB/glTF, and holds the motion presets (`MOVES`). `js/voice.js` changes a recorded voice to any age from 2 to 100, or to a story voice (rakshas, fox, owl...). `js/jhuli.js` holds the cast, props and places of the 14 Thakurmar Jhuli tales in a separate storybook art style (`p.style: 'golpo'`, built by `js/face.js`; places dressed by `js/scenery.js`).
- `js/lips.js` aligns the spoken text with the audio for mouth shapes; `js/paths.js` keeps people, vehicles and props out of each other (read positions through `B3.placeAt`, never rewrite keys); `js/upchar.js` turns an uploaded GLB or picture into a full character; `js/mood.js` paints expressions on models without face morphs; `js/glb.js` writes any character as a rigged GLB; `js/ai3d.js` turns a picture into a 3D model through a free Hugging Face Space or the owner's own fal.ai key (only with the owner's consent) and adds a skeleton; `js/desh.js` holds Bangladeshi trees and the madrasa. Models without a skeleton are rigged on load (`B3.autoRig`), checked with all 210 actions on two real downloads from the owner.
- `js/speak.js` is Bangla text-to-speech running fully in the browser: eSpeak NG phonemes, then the Piper `bn_BD-google-medium` model (16 speakers) on ONNX Runtime Web, in a worker. Files load at runtime from jsDelivr and Hugging Face (about 110 MB, cached). Keep `r.` as the phoneme for ড়; the model was never trained on `ɽ`.
- Phone layout: `ui.js` sets `.phone` / `.land` on `<html>` and `setPane()` shows one panel at a time (`say` is the dialogue list, `lines()`); rarely used options go inside `fold()`; `.typing` hides the bars while the keyboard is open; styles are at the end of `css/style.css`. Tested in emulation only, not on a physical phone.
- **Architecture for contributors.** Four layers, each using only the ones below it: foundation (`kit`, `actions`, `face`, `looks`), engine (`model`, `engine`, `media`, `voice`, `audio`, `speak`, `export`), content (`js/packs/*.js` plus the older built-in lists), UI (`ui.js`). A new group of characters is one new file in `js/packs/` that calls `B3.addPack({ id, prefix, n, races, hair, heads, necks, hands, voices, props, places, chars, stories })`; every key after `n` is optional. Add one `<script>` line to `index.html`, `dev/gallery.html` and `dev/check.html`; the editor picks up the rest. See `js/packs/tungtang.js` for a full example and `js/pack.js` for the format.
- **Owner's rule for where a character goes.** "Add the characters of cartoon X" means a new category (pack) named after that cartoon, or the existing one if it is already there. "Add a character" with no cartoon named goes into Everyday people (one `P(...)` line in `js/people.js`). If a category is named, use that one. This applies to cartoons that are original, public domain, or licensed in writing; for anyone else's cartoon, make an original group instead.
- **Writing a video** (any length): one file per video in `js/stories/`, registered with `B3.addStory`. Rules, a full sample and every id are in `STORY_GUIDE.md`; `shots()` frames the camera and `dev/check.html` catches wrong ids and overlapping lines.
- Every character breathes, blinks, glances around and shifts weight on its own (`B3.lifeAt` in `js/actions.js`, a pure function of time, phase and age; the chest uses a morph target built in `character.js`). Set `still: true` for statues. A pack story with `voice: true` makes the Bangla voices as soon as its template is opened.
- Ids are lower case and permanent, because saved projects refer to them. Characters must be original or public domain. `main` is the live site: work on a branch (`pack/<name>`), open `dev/check.html` and make sure everything is green, then open a pull request.
- **Working rules (section 9), for people and AI agents alike.** Pull `main` first; read a file before editing it; reproduce a bug before fixing it; make small edits; run `node --check` on changed files, get `dev/check.html` fully green and look at the result yourself. If you cannot open a browser, ask the owner to open the check page and wait for the answer. Stage files by name, never `git add .`; an agent working for the owner may push to `main`, outside contributors open a pull request. No force push, hard reset or deleting branches or other people's files without the owner's clear yes. Then check the live site, and report in simple Bangla what was and was not verified. Never commit secrets or the owner's email.
- Not done yet: emotional speech, automatic translation, FBX/OBJ and Draco import, two-character contact actions. The non-H.264 export fallbacks have not been tested on Linux.
