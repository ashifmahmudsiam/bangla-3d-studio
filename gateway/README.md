# B3 Gateway

স্টুডিও আর AI কোম্পানিগুলোর মাঝখানের ছোট server। API key এখানে লুকানো থাকে, browser এ যায় না।
পুরো নকশা আর পরের ধাপ: [AI_GATEWAY_PLAN.md](../AI_GATEWAY_PLAN.md)

সহজ নির্দেশিকা (প্রোগ্রামিং ছাড়া): [GATEWAY_GUIDE.md](../GATEWAY_GUIDE.md)

**এখন যা আছে (Phase 9):** ঢোকার পাহারা, key লুকিয়ে রাখা, provider যোগ ও পরীক্ষা, Free Mode এ লেখা (`story.plan`) আর কণ্ঠ (`voice.line`) চালানো, আর স্টুডিওতে **AI Control Center** পর্দা (উপরের "AI" বোতাম; ফোনে ☰ মেনু)। স্টুডিওর **"গল্প"** (AI সেটিং > "Gateway") আর **কণ্ঠ** (গান ও শব্দ > কথা বলার কণ্ঠ > "Gateway") এটা দিয়ে চলে। ছবি আঁকা (`image.make`) আর ছবি থেকে 3D (`model3d.make`) ও আছে, টাকার কাজ শুধু অনুমতিতে (নিচে)। Gateway না চালালেও স্টুডিও আগের মতোই চলে।

## চালানো

Node.js 22.13 বা নতুন লাগে। কিছু install করতে হয় না।

```bash
npm run gateway        # স্টুডিও আর gateway একসাথে, http://localhost:5173
npm run test:gateway   # স্বয়ংক্রিয় পরীক্ষা
```

`node serve.js` আগে থেকে চললে সেটা বন্ধ করে নিন, দুটো একই port চায়। ইচ্ছা হলে `B3_PORT`, `B3_DATA`, `B3_MASTER_KEY` দেওয়া যায়; `--no-open` দিলে browser নিজে খোলে না।

## তথ্য কোথায়

`~/.bangla-3d-gateway/` এ, project এর বাইরে, যাতে ভুলে GitHub এ না ওঠে:

- `gateway.db`: সব তথ্য; key গুলো AES-256-GCM দিয়ে লুকানো
- `results/`: কাজের উত্তর, ২৪ ঘণ্টা পরে মোছে। আপনি যা লিখে পাঠান তা জমা হয় না
- `master.key`: ওই key খোলার চাবি। **হারালে জমানো key আর খোলা যায় না।** দুটো ফাইল একসাথে কাউকে দেবেন না

যে এই কম্পিউটারে আপনার নামে ঢুকতে পারে, সে দুটো ফাইলই পড়তে পারে। লুকানোটা কাজে লাগে শুধু database বা তার backup একা বাইরে গেলে।

## ফাইল

| ফাইল | কাজ |
|---|---|
| `start.js` | চালু করা, ভুল হলে সহজ বার্তা |
| `server.js` | কোন ঠিকানায় কী হবে (`API` তালিকা), Host ও Origin যাচাই |
| `auth.js` | কে ঢুকতে পারে: এই কম্পিউটার (`admin`), জোড়া লাগানো website (`use`) |
| `vault.js` | key লুকানো ও খোলা |
| `db.js`, `migrations/` | database ও তার বদল |
| `indic.js` | এই কম্পিউটারের কণ্ঠের মডেল চালু, বন্ধ, কথা বানানো |
| `http.js` | JSON, ভুলের বার্তা, স্টুডিওর ফাইল |
| `tasks.js` | স্টুডিও কী কী কাজ চাইতে পারে |
| `manifest.js`, `template.js` | provider এর JSON যাচাই, তাতে মান বসানো |
| `drivers/` | একেক ধরনের API র সাথে কথা বলা |
| `providers.js`, `providers/*.json` | provider ও তার version; দেওয়া আছে Gemini (লেখা ও কণ্ঠ), ElevenLabs, FreeLLMAPI, TRELLIS (ফ্রি 3D) আর Groq (কথা থেকে লেখা), fal.ai (টাকার 3D, ছবি ও ভিডিও), সবই শুরুতে বন্ধ। এগুলোর ফাইল বদলালে `version` বাড়ান |
| `policy.js` | **টাকার তালা**, এই এক জায়গায় |
| `password.js`, `deploy/` | remote এ ঢোকা, server এ বসানো (আসল server এ দেখা হয়নি) |
| `backup.js`, `update.js` | কপি রাখা ও ফেরানো, নতুন version আনা |
| `approvals.js` | টাকার অনুমতি, মাসের সীমা, খরচের হিসাব |
| `router.js` | কোন কাজে কে আগে, নিজের সীমা |
| `jobs.js` | কাজ চালানো, duplicate, কোন ভুলে কী হবে |
| `url-guard.js` | নিরাপদ ঠিকানা, আসল পাঠানো |

## এই কম্পিউটারের কণ্ঠ (Indic-Speak, ইচ্ছা হলে)
ঈশিতা, প্রস্তুতি ও সৌরভের বাংলা কণ্ঠ, পুরোটা নিজের কম্পিউটারে। প্রায় ৩ GB খালি RAM লাগে, ছোট একটা কথায় ২০-৩৫ সেকেন্ড (i5-6500T)। repo এর **পাশে** `indic-speak` folder (বা `B3_INDIC` এ দেওয়া জায়গা):
- `llama/`: [llama.cpp](https://github.com/ggml-org/llama.cpp/releases) এর Windows CPU zip খুলে (b13710 দিয়ে দেখা)
- `model/indic-speak-q5_k_m.gguf`: [adidsh/indic-speak-int8-onnx](https://huggingface.co/adidsh/indic-speak-int8-onnx) থেকে, ২.৪ GB

**svara-TTS** (Apache-2.0, ছেলে ও মেয়ে, আবেগসহ): repo এর পাশে `svara-tts/model/svara-tts-v1.Q5_K_M.gguf` ([mradermacher/svara-tts-v1-GGUF](https://huggingface.co/mradermacher/svara-tts-v1-GGUF), ২.৪ GB) বা `B3_SVARA`; চালায় উপরের একই `llama/`।

থাকলে স্টুডিওর "কথা বলার কণ্ঠ" এ নিজে দেখা যায়। দরকারে চালু হয়, ৫ মিনিট কাজ না থাকলে বন্ধ হয়। Remote এ বন্ধ: লাইসেন্সে (Indic Open Model License) অন্যদের জন্য server হিসেবে চালানো মানা। মডেল repo তে তুলবেন না। Built with Indic-Speak from Bodhan AI / AI4Bharat.

## নতুন provider যোগ (কোড ছাড়া)

AI Control Center > "নতুন Provider" এ ঘর পূরণ করুন, বা JSON দিন। পর্দা ছাড়া: `POST /b3/v1/providers` এ `{ "manifest": ... }`। তারপর key যোগ (`/credentials`), পরীক্ষা (`/providers/<id>/test`), চালু (`/activate`), আর কাজের ক্রমে বসানো (`/routes/<কাজ>`)। পরীক্ষা পাস না করলে চালু হয় না, ক্রমে না বসালে কেউ ডাকে না।

```json
{ "schema": 1, "id": "my-ai", "name": "My AI", "protocol": "openai-chat",
  "baseUrl": "https://api.example.com/v1",
  "auth": { "type": "header", "name": "Authorization", "prefix": "Bearer " },
  "models": [{ "id": "model-1", "cost": "free", "languages": ["bn", "en"], "json": "schema",
    "limits": { "rpm": 10, "rpd": 200 }, "verifiedAt": "2026-12-24" }],
  "publish": "unknown", "termsUrl": "https://example.com/terms" }
```

- `protocol`: `openai-chat` (লেখা); `gemini` (লেখা ও কণ্ঠ, তাই model এ `task` লিখতে হয়); `openai-audio`, `azure-speech` (কণ্ঠ); `http-json`, `http-audio` (যে কোনো API, গঠন `operations` এ; নমুনা `test/jobs.test.js` এ)
- ছবি ও 3D: `openai-image`, `queue-poll` (জমা দিয়ে পরে ফল আনা, fal.ai এর মতো), `gradio-trellis`; ফাইল অন্য ঠিকানা থেকে এলে `files` এ সেই host
- `cost: "paid"` হলে `price` লাগে, ডলারের ১০ লাখ ভাগের এক ভাগে: `request`, `mchars`, `minput`, `moutput`, `mpixel`। দাম না থাকলে চলে না
- `cost: "free"` আর `verifiedAt` দেবেন শুধু কোম্পানির নিজের পাতায় দেখে। আন্দাজে নয়।
- কণ্ঠের model এ `"voices": [["id", "নাম", "f"]]` (`f` নারী, `m` পুরুষ, `""` জানা নেই) আর `"testVoice"` দিন; গতি বদলানো গেলে `"speed": [0.5, 2]`।
- নিজের PC র provider হলে `"network": "local"`।

## Free Mode কখন পাঠায়

সব কটা মিললে: model `free`, যাচাইয়ের তারিখ আছে, আর key তে আপনি বলেছেন billing **নেই**। একটাও না মিললে বন্ধ। ভুল করে billing থাকা key কে "নেই" বললে gateway তা ধরতে পারে না।

## Paid Mode

শুরুতে বন্ধ, সীমা ০। AI Control Center > "খরচ ও অনুমতি" তে মাসের সীমা দিয়ে চালু করতে হয়। তারপরও টাকার কেউ নিজে থেকে চলে না: কাজের সময় বাছতে হয়, আর সর্বোচ্চ দাম দেখে অনুমতি দিতে হয়। ফ্রি কেউ না পারলে টাকার কারো কাছে যায় না। উত্তর হারালে আবার পাঠায় না, আর টাকা কাটা হয়েছে ধরে নেয়। অনুমতি দেওয়া যায় শুধু gateway চলা কম্পিউটারে।

## নিয়ম

1. প্রকাশ হওয়া migration বদলাবেন না; নতুন বদল পরের নম্বরের ফাইলে (`004.sql`)।
2. Key, token বা গল্পের লেখা log, audit বা উত্তরে দেবেন না। `vault.reveal()` শুধু provider কে ডাকার মুহূর্তে।
3. নতুন ঠিকানা `API` তালিকায় `admin()` বা `use()` দিয়ে। টাকা বা key ছোঁয় এমন সব `admin`।
4. Server শুধু `127.0.0.1` এ শোনে। বাইরের ঠিকানায় শুধু নিজের HTTPS certificate আর password থাকলে; এই শর্ত আলগা করবেন না।
5. সীমা এড়াতে এক কোম্পানির একাধিক key ঘোরানোর কোড লিখবেন না; অনেক কোম্পানির শর্তে মানা।
6. বদলের পরে `npm run test:gateway` সব পাস হতে হবে।
