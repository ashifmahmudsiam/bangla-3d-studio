# বাংলা 3D স্টুডিও: প্রজেক্টের সারাংশ

নতুন ডেভেলপার এই একটা ফাইল পড়লেই যেন কাজ চালিয়ে যেতে পারেন, সেজন্য লেখা।
(English summary at the bottom.)

Live: https://ashifmahmudsiam.github.io/bangla-3d-studio/ (GitHub Pages, `main` branch)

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

## ২. যা হয়ে গেছে

| বিষয় | কী আছে |
|---|---|
| ঠাকুরমার ঝুলি | ১৪ গল্পের ২৪৪টা চরিত্র (একই চরিত্রের আলাদা বেশ সহ), ২০টা জায়গা, ৩৩টা জিনিস ও জন্তু, ২২ রকম বিশেষ কণ্ঠ (রাক্ষস, শিয়াল, পেঁচা...) |
| চরিত্র | সাধারণ ৩২টা রেডিমেড (কৃষক, গ্রামের বধূ, হুজুর, শিক্ষক, বাউল, ২ বছরের খোকা, ১০০ বছরের বুড়ি...); বয়স ২ থেকে ১০০ বছর (শরীর, মাথা, পাকা চুল, ভাঁজ, কুঁজো ভাব নিজে বদলায়), চুল, পোশাক, রং, হাতের জিনিস বদলানো যায় |
| অ্যাকশন | হাঁটা, দৌড়, নাচ, সালাম, মোনাজাত, ধান কাটা, নৌকা বাওয়াসহ ৪০টির বেশি, মসৃণভাবে মেশে |
| মুখ | ১১টা ভাব, চোখের পলক, কণ্ঠের সাথে ঠোঁট মেলানো |
| লোকেশন | ১৭টা: গ্রামের উঠান, ধানক্ষেত, নদীর ঘাট, হাট, ঢাকার রাস্তা, স্কুল, শ্রেণিকক্ষ, মসজিদ, শহীদ মিনার, স্মৃতিসৌধ, চা বাগান, সৈকত, সুন্দরবন... |
| জিনিস | গাছ, ঘর, রিকশা, সিএনজি, বাস, গরু, বাঘ, 3D লেখা, ব্যানার, নিজের ছবিসহ ৭০টির বেশি |
| নিজের ফাইল | PNG, SVG, JPG, WebP, নড়াচড়া করা GIF, GLB/glTF (মডেলের নিজের অ্যানিমেশনসহ) |
| নড়াচড়া | যেকোনো জিনিস বা ছবির জন্য ২২টা: দোলা, লাফ, ভাসা, ডানা ঝাপটানো, ঘোরা, আসা, চলে যাওয়া...; আলাদা হাত-পায়ের PNG শরীরে জুড়ে পুতুল বানানো যায় |
| আলো ও ইফেক্ট | ভোর/দুপুর/গোধূলি/রাত, বৃষ্টি, কুয়াশা, পাপড়ি, আতশবাজি, রঙের ফিল্টার, ট্রানজিশন |
| ক্যামেরা | শট প্রিসেট, কী-ফ্রেম, কাট বা ভেসে যাওয়া, অনুসরণ, কাঁপুনি |
| টাইমলাইন | একাধিক দৃশ্য, ক্লিপ টানা ও ছোট-বড় করা, কী-ফ্রেম, অটো-কী, "হেঁটে যাও" |
| শব্দ | ৯টা আবহ সঙ্গীত, ৫টা পরিবেশের শব্দ, ১৩টা ইফেক্ট (সব কোড দিয়ে তৈরি), লেখা থেকে বাংলা কণ্ঠ (১৬ জন বক্তা), কণ্ঠ রেকর্ড, রেকর্ড করা গলা চরিত্রের বয়স ও ছেলে-মেয়ে অনুযায়ী বদলানো, অডিও ফাইল আনা, কথার সময় গান নিজে আস্তে হয় |
| লেখা | ৬ রকম স্টাইল, ৬ রকম অ্যানিমেশন, সংলাপের বেলুন |
| সাবটাইটেল | বাংলা, ইংরেজি, দুটোই বা বন্ধ; আলাদা `.srt` ফাইলও নামে |
| সেভ | ব্রাউজারে অটো-সেভ, `.b3d.json` ফাইলে সেভ ও খোলা, আনডু/রিডু |
| এক্সপোর্ট | MP4 (H.264 + AAC): 16:9, 9:16, 1:1, 4:5; ৭২০p থেকে 4K; ২৪/৩০/৬০ fps; থাম্বনেইল PNG |
| টেমপ্লেট | ১০টা রেডিমেড ভিডিও ও একটা খালি প্রজেক্ট |

## ৩. এখনো নেই / সীমাবদ্ধতা

- লেখা থেকে কণ্ঠ: প্রথমবার ইন্টারনেট থেকে প্রায় ১১০ MB নামে (jsDelivr ও Hugging Face), পরে ব্রাউজারে জমা থাকে। আবেগ (কান্না, রাগ) আলাদা করে বলতে পারে না। বক্তাদের মধ্যে নারী ২ জন, পুরুষ ১৪ জন (সুর মেপে ভাগ করা)। কিছু শব্দের উচ্চারণ ভুল হতে পারে, তখন যেমন শোনায় তেমন বানানে লিখুন। কণ্ঠ মেপে পরীক্ষা হয়েছে, মানুষের কানে যাচাই বাকি।
- স্বয়ংক্রিয় অনুবাদ নেই; ইংরেজি সাবটাইটেল হাতে লিখতে হয়।
- SVG ফাইলের ভেতরের নিজস্ব অ্যানিমেশন চলে না, স্থির ছবি হিসেবে আসে (নড়াচড়া এডিটর থেকে দিতে হয়)। Draco দিয়ে চাপা GLB, আর FBX/OBJ খোলে না। GIF নড়াতে ব্রাউজারে `ImageDecoder` লাগে; না থাকলে প্রথম ছবিটাই দেখায়।
- কণ্ঠ বদলানো পরীক্ষা হয়েছে কৃত্রিম শব্দ দিয়ে; আসল মাইকের গলায় এখনো শোনা হয়নি।
- দুই চরিত্রের একে অপরকে ধরা (কোলাকুলি, হাত মেলানো) নেই। আঙুল আলাদা নড়ে না।
- ফোনের লেআউট পরীক্ষা হয়েছে Edge এর ফোন-নকলে (৩৬০×৬০০ থেকে ট্যাবলেট, আঙুলের চাপ সহ); আসল ফোনে গতি, লেখা থেকে কণ্ঠ আর ভিডিও এক্সপোর্ট এখনো যাচাই হয়নি।
- Linux এর কিছু ব্রাউজারে H.264/AAC এনকোডার থাকে না। তখন নিজে থেকেই VP9/Opus দিয়ে MP4 হয়; WebCodecs না থাকলে WebM রেকর্ড হয়। এই বিকল্প পথ দুটো Linux এ এখনো পরীক্ষা করা হয়নি।

- ঠাকুরমার ঝুলি: চেহারা এই স্টুডিওর নিজের ধাঁচে, গল্পের বর্ণনা ধরে বানানো (১৯০৭ এর বই, এখন public domain)। বইয়ের আঁকা ছবি বা কোনো টিভি কার্টুন নকল করা হয়নি। গল্পে যার চেহারা লেখা নেই, তার রং ও পোশাক আন্দাজে।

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
`show` এর মান: `chars`, `actions`, `faces`, `props`, `envs`, `scene` (আসল ইঞ্জিনে: `?show=scene&scenes=tj-rajsabha,tj-raja1&act=dance&cam=x,y,z,tx,ty,tz,fov`)। কিছু বদলালে আগে এখানে দেখুন।

## ৫. কোন ফাইলে কী

সব স্ক্রিপ্ট সাধারণ `<script>` (ES module নয়), যেন ডাবল-ক্লিকেও চলে। সবাই `window.B3` তে যুক্ত হয়। `index.html` এর ক্রম গুরুত্বপূর্ণ।

| ফাইল | কাজ |
|---|---|
| `js/kit.js` | ভাষা, গণিত, আকৃতি বানানোর ফাংশন (`box`, `sph`, `lathe`...), কাপড়ের নকশা, `bake` (মেশ জোড়া) |
| `js/actions.js` | অ্যাকশন ও মুখের ভাব |
| `js/face.js` | গল্পের ধাঁচের মাথা: গড়া মুখ, আঁকা চোখ-ঠোঁট, চুলের গোছা, জরির কাপড় (`K.zari`) |
| `js/character.js` | চরিত্রের শরীর, পোশাক, রেডিমেড চরিত্রের তালিকা |
| `js/props.js` | সব জিনিসপত্র |
| `js/env.js` | লোকেশন, দিন-রাতের আলো, আবহাওয়া |
| `js/scenery.js` | গল্পের জায়গার সাজ `B3.polish`: পাতা, মাটি, পাহাড়, কুয়াশা, দেয়ালচিত্র (`K.mural`), মেঝে (`K.floor`) |
| `js/jhuli.js` | ঠাকুরমার ঝুলির সব চরিত্র, নতুন মুখ (রাক্ষস, শিয়াল...), জিনিস, জায়গা |
| `js/model.js` | প্রজেক্টের গঠন, কী-ফ্রেম হিসাব, সেভ, আনডু, SRT |
| `js/media.js` | আনা ছবি, GIF, GLB পড়া; `MOVES` (রেডিমেড নড়াচড়া) |
| `js/voice.js` | ২ থেকে ১০০ বছরের কণ্ঠ আর গল্পের কণ্ঠ `KINDS` (pitch, formant, গর্জন, কাঁপা, প্রতিধ্বনি) |
| `js/audio.js` | সঙ্গীত ও শব্দ তৈরি, মিক্সিং, ঠোঁট মেলানো, রেকর্ড |
| `js/speak.js` | লেখা থেকে কণ্ঠ `B3.TTS` (eSpeak NG → Piper bn_BD মডেল → WAV), Worker এ চলে |
| `js/engine.js` | 3D দৃশ্য আঁকা, লেখা, সাবটাইটেল, ট্রানজিশন |
| `js/export.js` | ভিডিও ফাইল তৈরি |
| `js/templates.js` | রেডিমেড ভিডিও |
| `js/ui.js` | এডিটরের পুরো পর্দা। ফোনে `phone` সত্য হয়, `html` এ `.phone` / `.land` ক্লাস বসে, `setPane('add'\|'edit'\|'time'\|'')` একবারে একটা প্যানেল খোলে; ফোনের সাজ `css/style.css` এর শেষে |
| `vendor/` | three.js 0.188 (OrbitControls, TransformControls, GLTFLoader, SkeletonUtils.clone → `cloneSkinned`, MeshoptDecoder, mergeGeometries সহ esbuild দিয়ে এক IIFE ফাইলে, নাম `THREE`), mp4-muxer 5.2.2 |
| `fonts/` | Hind Siliguri, Galada (SIL Open Font License) |

## ৬. প্রজেক্ট ফাইলের গঠন

```
project { name, aspect, sub{mode,size,color,box}, music{src,vol}, scenes[] }
scene   { name, dur, env, time, weather, trans, filter, amb, objs[], cam{keys[],follow,shake}, texts[], audio[] }
object  { kind: 'char'|'prop', type, p{সাজ}, keys[{t, p, r, s, e}], att, on, off,
          acts[{action,start,dur}], faces[{face,start,dur}], says[{start,dur,text,en,src,vfx,bubble}],
          moves[{action,start,dur,speed,amt,pv}] (শুধু prop) }
শব্দের src: 'm:folk' সঙ্গীত, 'a:birds' পরিবেশ, 's:ding' ইফেক্ট, 'f:<id>' ব্যবহারকারীর ফাইল
  vfx: 'auto' (বয়স অনুযায়ী), 'none', বা 'm9', 'f70' (লিঙ্গ + বয়স), 'rakshas40*0.95' (ধরন + বয়স * সুর)
  says এর tts: { who: 'auto'|'s0'..'s15', speed, text } লেখা থেকে বানানো কণ্ঠের তথ্য
চরিত্রের p.style: 'cute' (বড় মাথা, গোল চোখ) বা 'golpo' (ঠাকুরমার ঝুলির ধাঁচ)
```

সময় সেকেন্ডে, দৃশ্যের শুরু থেকে। `keys` এ `p` অবস্থান, `r` ঘূর্ণন (রেডিয়ান), `s` মাপ, `e` গতি। চরিত্র +Z দিকে মুখ করে।

## ৭. যে নিয়মগুলো ভাঙা যাবে না

1. **প্রতিটা ফ্রেম শুধু সময় `t` থেকে হিসাব হয়।** `Math.random()` বা আগের ফ্রেমের উপর নির্ভর করবেন না; তাহলে প্রিভিউ আর ভিডিও আলাদা হয়ে যাবে। এলোমেলো দরকার হলে `B3.rng(seed)`।
2. পর্দার সব লেখা `['বাংলা', 'English']` আকারে দিন, `B3.T()` ভাষা বাছে।
3. ব্যবহারকারীর লেখা কখনো `innerHTML` এ বসাবেন না; `h()` ফাংশন ব্যবহার করুন।
4. যে অংশ নড়বে তাকে `live()` দিয়ে চিহ্নিত করুন, নইলে `bake` তাকে স্থির অংশের সাথে জুড়ে দেবে।
5. বাংলা লেখা অক্ষর ধরে ভাঙবেন না (যুক্তাক্ষর নষ্ট হয়); `Intl.Segmenter` ব্যবহার করুন।
6. ফাইলের পথ relative ও ছোট হাতের অক্ষরে রাখুন, Linux এ বড়-ছোট অক্ষর আলাদা।

## ৮. নতুন কিছু যোগ করা

- **অ্যাকশন:** `js/actions.js` এর `ACTIONS` এ এক লাইন: `id: { n: ['নাম','Name'], i: '🙂', dur: 3, f: (t) => ({ rf: 1, re: 0.5 }) }`
- **নড়াচড়া:** `js/media.js` এর `MOVES` এ এক লাইন
- **চরিত্র:** `js/character.js` এর `CHAR_PRESETS` এ `P('id', ['নাম','Name'], { ...যা আলাদা })`
- **জিনিস:** `js/props.js` এ `add('id', 'village', ['নাম','Name'], (p) => ..., [col('#ff0000')])`
- **নতুন জাতের মুখ, চুল, মুকুট, হাতের জিনিস:** `B3.CHAR_EXT` (`js/jhuli.js` এর শুরু দেখুন)। গল্পের চরিত্র: `J('id', [নাম], 'king', { ...যা আলাদা })`
- **লোকেশন:** `js/env.js` এর `ENVS` তালিকায়
- **টেমপ্লেট:** `js/templates.js` এর `TEMPLATES` তালিকায়

যোগ করলেই এডিটরে ছবি ও বোতাম নিজে চলে আসে।

---

## English summary

A browser-only 3D cartoon video maker with a Bangladeshi setting, built for a user who does not code. Plain HTML/CSS/JS, no build step, no backend. Characters, props, locations, music and sound effects are all generated in code. Projects autosave to IndexedDB and export to MP4 through WebCodecs, rendered frame by frame.

- Run: open `index.html`, or `node serve.js` (or `python3 -m http.server 5173`) on any OS.
- Scripts are classic scripts sharing `window.B3`; load order in `index.html` matters.
- Rendering must stay a pure function of time `t`, so preview and export match.
- UI strings are `['Bangla', 'English']` pairs resolved by `B3.T()`.
- `js/media.js` imports PNG/SVG/JPG/WebP, animated GIF and GLB/glTF, and holds the motion presets (`MOVES`). `js/voice.js` changes a recorded voice to any age from 2 to 100, or to a story voice (rakshas, fox, owl...). `js/jhuli.js` holds the cast, props and places of the 14 Thakurmar Jhuli tales in a separate storybook art style (`p.style: 'golpo'`, built by `js/face.js`; places dressed by `js/scenery.js`).
- `js/speak.js` is Bangla text-to-speech running fully in the browser: eSpeak NG phonemes, then the Piper `bn_BD-google-medium` model (16 speakers) on ONNX Runtime Web, in a worker. Files load at runtime from jsDelivr and Hugging Face (about 110 MB, cached). Keep `r.` as the phoneme for ড়; the model was never trained on `ɽ`.
- Phone layout: `ui.js` sets `.phone` / `.land` on `<html>` and `setPane()` shows one panel at a time; styles are at the end of `css/style.css`. Tested in emulation only, not on a physical phone.
- Not done yet: emotional speech, automatic translation, FBX/OBJ and Draco import, two-character contact actions. The non-H.264 export fallbacks have not been tested on Linux.
