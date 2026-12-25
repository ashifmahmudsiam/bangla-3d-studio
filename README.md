# বাংলা 3D স্টুডিও

ব্রাউজারেই বাংলাদেশি 3D কার্টুন ভিডিও বানানোর ওয়েবসাইট। চরিত্র, লোকেশন, কণ্ঠ, গান, বাংলা ও ইংরেজি সাবটাইটেল, শেষে ইউটিউব বা ফেসবুকের মাপে MP4। পুরোটা HTML, CSS আর JavaScript দিয়ে তৈরি।

**Live: https://ashifmahmudsiam.github.io/bangla-3d-studio/**

"ঠাকুরমার ঝুলি"র ১৪টা গল্পের সব চরিত্র (রাক্ষস, খোক্কস, বুদ্ধু-ভূতুম, শিয়াল পণ্ডিত, সাত ভাই চম্পা...), জায়গা আর কণ্ঠও আছে। সাথে আছে এই স্টুডিওর নিজের দল "টুংটাং ও তার পাড়া": টিনের রোবট টুংটাং আর তার বন্ধুরা।

## শুরু করুন

`index.html` ফাইলে ডাবল-ক্লিক করুন (Chrome বা Edge), অথবা:

```bash
node serve.js   # http://localhost:5173
```

AI Gateway সহ চালাতে `start-studio.bat` এ ডাবল-ক্লিক; নিয়ম [GATEWAY_GUIDE.md](GATEWAY_GUIDE.md) তে।

## ৭ ধাপে ভিডিও

1. **লোকেশন** বাছুন: গ্রাম, শহর, স্কুল, নদী...
2. **চরিত্র** যোগ করুন, ডান পাশে পোশাক ও রং বদলান।
3. **কাজ** দিন: হাঁটা, নাচ, সালাম...
4. **কথা** লিখে "লেখা থেকে কণ্ঠ বানান" চাপুন, অথবা নিজের কণ্ঠ রেকর্ড করুন। ঠোঁট নিজে মিলে যাবে।
5. **ক্যামেরা** শট বাছুন।
6. **+ নতুন দৃশ্য** দিয়ে গল্প এগিয়ে নিন।
7. **ভিডিও বানান** চাপুন।

## বাস্তব গল্পের ভিডিও

উপরের **🎥 বাস্তব গল্প** বোতাম (ফোনে ☰ মেনুতে), বা সরাসরি `real.html`। গল্প লিখুন বা নিজের কণ্ঠে বলুন, দৃশ্যে ভাগ হবে; ছবি বা ভিডিও বসিয়ে MP4 নামান। AI ছাড়াও চলে। কী কতটা হয়েছে: [AUTONOMOUS_PROGRESS.md](AUTONOMOUS_PROGRESS.md)।

## ডেভেলপারদের জন্য

কী চাওয়া হয়েছে, কতটুকু হয়েছে, কোন ফাইলে কী আছে: সব [PROJECT_BRIEF.md](PROJECT_BRIEF.md) তে। নতুন চরিত্র বা জায়গা যোগ করার আগে ওই ফাইলের "৮. আর্কিটেকচার" অংশ পড়ুন।

## ব্যবহৃত লাইব্রেরি

[three.js](https://threejs.org) (MIT), [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (MIT), [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT), Hind Siliguri ও Galada ফন্ট (SIL Open Font License)।

ইংরেজি ফ্রি কণ্ঠ দুটো (Piper `en_US-kristin-medium`, `en_US-norman-medium`) public domain, LibriVox এর রেকর্ড থেকে।

লেখা থেকে কণ্ঠের জন্য এগুলো ব্যবহারের সময় ইন্টারনেট থেকে নামে, এই repo তে নেই: [svara-TTS v1](https://huggingface.co/kenpath/svara-tts-v1) (Kenpath, Apache-2.0), [Indic-Speak](https://huggingface.co/bodhan-ai/indic-speak) এর ঈশিতা, প্রস্তুতি ও সৌরভ (Built with Indic-Speak from Bodhan AI / AI4Bharat; Indic Open Model License; নিজের কম্পিউটারে বসাতে হয়, [gateway/README.md](gateway/README.md)), [SNAC](https://github.com/hubertsiuzdak/snac) (MIT), [tiny-swara](https://huggingface.co/Xeven7/tiny-swara) এর ছেলে আর মেয়ের কণ্ঠ (Apache 2.0; ভয়েস ডেটা: [AI4Bharat Rasa](https://huggingface.co/datasets/ai4bharat/Rasa), CC BY 4.0), [Piper](https://github.com/rhasspy/piper) এর [bn_BD-google-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/bn/bn_BD/google/medium) কণ্ঠ (ভয়েস ডেটা: [OpenSLR 37](https://www.openslr.org/37/), Google, CC BY-SA 4.0), [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT), [eSpeak NG](https://github.com/espeak-ng/espeak-ng) এর [JavaScript সংস্করণ](https://github.com/ianmarmour/espeak-ng.js) (GPL-3.0)।
