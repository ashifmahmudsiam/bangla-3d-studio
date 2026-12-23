# AI Gateway ও AI Control Center: অডিট, নকশা ও রোডম্যাপ

অবস্থা: **Phase 0 শেষ (২৪ ডিসেম্বর ২০২৬), Phase 1 থেকে 5 শেষ (২৪ ডিসেম্বর ২০২৬), Phase 6 ও 7 লেখা হয়েছে, নকল provider এ পরীক্ষিত (২৪ ডিসেম্বর ২০২৬); আসল টাকায় বা আসল 3D সেবায় চালানো হয়নি। Phase 9 শেষ। Phase 8 এর remote অংশ শুধু নকল পরিবেশে পরীক্ষিত, তাই "Complete" নয়।**
তারিখ: ২৪ ডিসেম্বর ২০২৬। স্টুডিও commit `d2b83b2`, FreeLLMAPI commit `db63fad` (২৩ ডিসেম্বর ২০২৬) পড়ে লেখা।

> **একটা জিনিস বাকি:** অনুরোধে "উপরের ১৪টি Feature Category" লেখা ছিল, কিন্তু তালিকাটা আসেনি। এই পরিকল্পনা "প্রধান Architecture" আর "Critical Requirements" ধরে বানানো। তালিকা পেলে ১১ নম্বর অংশে প্রতিটা category কোন Phase এ পড়ে তা বসবে।

> **কী দিয়ে জানা:** কোড ও কাগজ পড়ে, আর Phase 0 তে নকল provider দিয়ে চালিয়ে। আসল provider বা আসল key দিয়ে কিছু পরীক্ষা হয়নি। ফল ৮.১ এ।

---

## ১. সংক্ষেপে সিদ্ধান্ত

1. FreeLLMAPI কে **বদলানো বা repo তে কপি করা হবে না**। সেটা আলাদা প্রোগ্রাম হিসেবে নির্দিষ্ট version এ চলবে।
2. তার সামনে বসবে আমাদের নিজের ছোট server, নাম **B3 Gateway** (`gateway/`)। টাকা, অনুমতি, fallback, duplicate আর version এর নিয়ম সেখানে।
3. স্টুডিও শুধু B3 Gateway এর সাথে কথা বলবে। Provider এর key কখনো browser এ আসবে না।
4. Gateway না চললেও স্টুডিওর বাকি সব চলবে: 3D, Timeline, AI ছাড়া গল্প, Piper কণ্ঠ, export।

কেন মাঝখানে নিজের server লাগে, তা ৩.৩ এ।

---

## ২. অডিট: বর্তমান স্টুডিও

| বিষয় | যা পাওয়া গেছে |
|---|---|
| গঠন | HTML/CSS/JS, build নেই, GitHub Pages এ চলে। **কোনো backend বা database server নেই** |
| `serve.js` | শুধু ফাইল দেয়, port 5173, শুধু `127.0.0.1` এ |
| FreeLLMAPI সংযোগ | **নেই।** কোডে নামটাই নেই। তাই পরীক্ষা করার মতো পুরোনো integration পাওয়া যায়নি |
| গল্পের AI | `js/story/ai.js`: শুধু Google Gemini। উত্তর ঘর ধরে যাচাই হয়, তারপর storyboard এ বসে |
| কণ্ঠের AI | `js/voices.js`: ১৮টা কোম্পানি, সাথে key ছাড়া Piper (`js/speak.js`) |
| ছবি থেকে 3D | `js/ai3d.js`: Hugging Face TRELLIS আর fal.ai |
| Key কোথায় | Browser এর `localStorage`: `b3_tts`, `b3_hf`, `b3_fal` ইত্যাদি। Browser সরাসরি কোম্পানিকে ডাকে |
| Key ফাঁস | git এর পুরো ইতিহাসে Google, OpenAI, Hugging Face, Groq ধরনের key খোঁজা হয়েছে, **পাওয়া যায়নি** |
| প্রজেক্ট ও চরিত্র | Browser এর IndexedDB (`b3studio`) তে। ঠিকানা বদলালে (github.io আর localhost) আলাদা ভান্ডার |

### ২.১ আপনার শর্তের সাথে যেখানে মেলে না

| শর্ত | এখন |
|---|---|
| Key frontend এ নয় | ❌ সব key browser এ |
| Free Mode এ paid request বন্ধ | ❌ `cost: 'paid'` শুধু লেখা হিসেবে দেখায়, আটকায় না |
| Paid এর আগে অনুমতি | ⚠️ শুধু প্রিমিয়াম 3D তে দাম দেখানো হয়; কণ্ঠে নেই |
| কোড না বদলে নতুন provider | ❌ `S.AI` বা `P` তালিকায় কোড লিখতে হয় |
| Fallback | ❌ নেই |
| Retry সীমা | ⚠️ আছে, তবে তিন ফাইলে আলাদা নিয়ম |
| Versioned config | ❌ নেই |

### ২.২ যা নতুন করে বানাতে হবে না

- `S.AI` তালিকা: `call({ key, model, system, text, schema, signal })`। এখানে `gateway` নামে একটা ঘর বসালেই গল্প Gateway দিয়ে চলে।
- `S.fromAI`: AI এর উত্তর যাচাই। যে model ই উত্তর দিক, এটাই শেষ পাহারা।
- `voices.js` এর `P` তালিকা: একইভাবে একটা `gateway` ঘর। Lip sync তৈরি হওয়া শব্দ থেকেই কাজ করে, তাই ওটা বদলাবে না।
- `B3.normalize`, History আর Undo: যেমন আছে তেমন।

---

## ৩. অডিট: FreeLLMAPI

উৎস: `github.com/tashfeenahmed/freellmapi`, MIT লাইসেন্স, বর্তমান ধারা 0.16.x। TypeScript, Express, SQLite, React dashboard।

### ৩.১ যা ওতে আগে থেকেই আছে (আবার বানাব না)

- এক ঠিকানায় চ্যাট, ছবি, ভিডিও, কণ্ঠ, লেখা চেনা: `/v1/...`
- Key AES-256-GCM দিয়ে encrypt করে রাখা, key এর স্বাস্থ্য পরীক্ষা
- প্রতি key তে RPM/RPD/TPM/TPD গোনা, 429 এ বিরতি, অন্য model এ যাওয়া
- নিজের বানানো chain: `auto:<নাম>`, খালি থেকে শুরু করা যায়
- OpenAI ধরনের যেকোনো নতুন ঠিকানা dashboard থেকে যোগ
- Analytics, encrypted backup, বাংলা dashboard, বিপজ্জনক ঠিকানা আটকানো (`url-guard.ts`)
- Windows এ Microsoft Store অ্যাপ

### ৩.২ সীমাবদ্ধতা, নিজেদের কাগজেই লেখা

- "Personal experimentation and learning, **not production**"
- একজনের জন্য; ইন্টারনেটে খুলে দিতে মানা করা আছে
- একজন মানুষ দেখাশোনা করেন, সেবার নিশ্চয়তা নেই
- দিনের শেষে ভালো model এর কোটা ফুরালে মান কমে

### ৩.৩ আপনার শর্তের সাথে ফাঁক

| শর্ত | FreeLLMAPI তে | তাই B3 Gateway করবে |
|---|---|---|
| Free Mode এ paid শূন্য | Free ধরা হয় catalog দেখে; আলাদা "paid বন্ধ" তালা কোডে পাইনি | অনুমোদিত তালিকার বাইরে কিছুই যাবে না |
| Paid এর অনুমতি | পাইনি | অনুমতি, টাকার সীমা, মেয়াদ |
| চলতি duplicate request | কাগজে স্পষ্ট: চলতি request **মেলানো হয় না** | একই কাজ দুবার এলে একটাই চলে |
| কণ্ঠ ও ছবির idempotency | নেই, শুধু non-streaming chat এ | সব কাজে |
| কোড ছাড়া নতুন provider | শুধু OpenAI ধরনের; অন্য protocol এ তাদের কোড বদলাতে হয় | JSON manifest |
| Versioned config | Manifest এর version নেই | প্রতিটা version জমা, ফেরানো যায় |
| Retry সীমা | এক request এ ডিফল্ট **২০ বার** পর্যন্ত | মোট সীমা ৩ |
| Client এর সীমিত অধিকার | আলাদা token হয়, কিন্তু model বা খরচের সীমা token এ বাঁধা নেই | প্রতি token এ অধিকার |
| বাংলা কণ্ঠ | কোড ও কাগজে বাংলার আলাদা ব্যবস্থা পাইনি | আমাদের যাচাই করা বাংলা provider রাখা |

### ৩.৪ একটা কঠিন সত্য: "Free" কে নিশ্চিত করে?

একই key আর একই model, যেমন Gemini, account এ **billing চালু থাকলে টাকা কাটতে পারে**, না থাকলে ফ্রি। বাইরে থেকে কোনো software সব সময় এটা জানতে পারে না।

তাই Free Mode এর তিনটা তালা:
1. Model এর দাম শূন্য বা ফ্রি কোটা হিসেবে যাচাই করা, তারিখসহ।
2. Key যোগ করার সময় আপনি বলবেন: "এই account এ কার্ড বা billing **নেই**"। না জানলে `unknown`, আর **`unknown` মানে Free Mode এ বন্ধ**।
3. Billing আছে এমন key কখনো FreeLLMAPI তে যাবে না।

এতে gateway এর দিক থেকে paid request শূন্য। কিন্তু আপনি ভুল করে billing থাকা key কে "নেই" বললে software তা ধরতে পারবে না। সবচেয়ে নিরাপদ উপায়: ফ্রি কাজের জন্য কার্ড ছাড়া আলাদা account।

### ৩.৫ ভিডিও প্রকাশের শর্ত

আপনার ভিডিও YouTube ও Facebook এ যাবে, তাই "ফ্রি" যথেষ্ট নয়, **প্রকাশের অনুমতিও** লাগে। FreeLLMAPI এর নিজের পর্যালোচনায়:

- Typecast ও Cartesia এর ফ্রি কণ্ঠ: ব্যবসায়িক ব্যবহার নয়
- NVIDIA NIM: শুধু যাচাইয়ের জন্য
- Cohere: ব্যক্তিগত ব্যবহারে মানা, "Avoid"
- Google Gemini ও Z.ai: সাবধানে

তাই manifest এ `publish: yes | no | unknown` ঘর থাকবে, আর `yes` না হলে আগে সতর্ক করবে। এটা আইনি পরামর্শ নয়; চালুর আগে প্রতিটা কোম্পানির শর্ত নতুন করে পড়তে হবে।

---

## ৪. প্রস্তাবিত Architecture

```
 Browser: Bangla 3D Studio
 ├─ গল্প (story/ai.js) ─┐
 ├─ কণ্ঠ (voices.js) ───┤  js/ai/client.js   (শুধু session, কোনো provider key নয়)
 ├─ ছবি→3D (ai3d.js) ──┤
 └─ AI Control Center ──┘
            │
 B3 Gateway (gateway/, Node)
 ├─ auth        কে ডাকছে, কী অধিকার
 ├─ policy      Free/Paid, অনুমতি, খরচের সীমা, প্রকাশের শর্ত
 ├─ jobs        duplicate আটকানো, মোট চেষ্টা, বাতিল
 ├─ router      অনুমোদিত ও সমান ক্ষমতার route
 ├─ adapters    manifest + protocol driver
 └─ gateway.db  SQLite
            │
   ┌────────┴─────────────────┐
 FreeLLMAPI (আলাদা প্রোগ্রাম)    সরাসরি provider
 ফ্রি চ্যাট, ছবি...             বাংলা কণ্ঠ, paid, 3D, custom
```

### ৪.১ প্রধান নিয়ম

- **একটা key এক জায়গায়।** ফ্রি চ্যাটের key FreeLLMAPI তে; বাংলা কণ্ঠ, paid আর custom key B3 Gateway এ।
- **FreeLLMAPI কে সাধারণ `auto` দিয়ে ডাকা হবে না** (Phase 0 তে দেখা গেছে: নতুন custom provider যোগ করলেই `auto` তাকে নিয়ে নেয়), শুধু আমাদের বানানো `auto:b3-story` ধরনের chain দিয়ে। Catalog এ নতুন model এলেও নিজে থেকে ঢুকবে না।
- **Retry এক জায়গায় হিসাব হয়।** স্টুডিওর নিজের retry gateway পথে বন্ধ, FreeLLMAPI এর সীমা ২০ থেকে কমানো।
- **স্টুডিও কাজের নাম পাঠায়, provider এর নাম নয়:** `story.plan`, `voice.line`, `image.make`, `model3d.make`।
- Gateway লেখা হবে Node এর নিজের জিনিস দিয়ে (`node:http`, `node:sqlite`, `node:crypto`), বাইরের package ছাড়া। আপনার PC তে Node 26 আর `node:sqlite` কাজ করছে, দেখা হয়েছে।

### ৪.২ কোথায় চলবে

| পরিবেশ | কীভাবে | মন্তব্য |
|---|---|---|
| **A. নিজের PC (প্রথমে এটা)** | Gateway স্টুডিওর পাতাও দেয়: `http://127.0.0.1:5173` | CORS লাগে না, সবচেয়ে নিরাপদ |
| **B. github.io + নিজের PC** | একবার কোড মিলিয়ে pair | Edge 159 এ অনুমতি ছাড়া আটকায়, অনুমতি দিলে চলে। তাই A আগে |
| **C. ফোন থেকে** | Tailscale এর মতো private network | PC চালু থাকতে হবে |
| **D. VPS** | HTTPS + login; FreeLLMAPI শুধু ভেতরে | সবার শেষে। মাসিক খরচ আছে |

**সতর্কতা:** github.io তে বানানো প্রজেক্ট `127.0.0.1` এ দেখা যাবে না, কারণ browser প্রতি ঠিকানার ভান্ডার আলাদা রাখে। কিছু মোছে না। Phase 4 এ "সব নামাও / সব তোলো" দেওয়া হবে।

### ৪.৩ একটা request এর পথ

1. স্টুডিও `POST /b3/v1/jobs` এ পাঠায়: কাজ, লেখা, `idempotencyKey`।
2. একই key এর কাজ চললে সেটার সাথেই যুক্ত হয়; শেষ হয়ে থাকলে জমা উত্তর ফেরে; লেখা আলাদা হলে `409`।
3. Policy route থেকে নিষিদ্ধ ধাপ বাদ দেয়। কিছু না থাকলে **বন্ধ**, চুপচাপ অন্য কোথাও যায় না।
4. Paid হলে অনুমতি খোঁজে। না থাকলে `needs_approval`: provider, model, আনুমানিক দাম।
5. কোটা আগে থেকে আটকে রাখে, তারপর পাঠায়।
6. উত্তর ছাঁচে মেলে কি না দেখে, খরচ লেখে, ফেরত দেয়।

### ৪.৪ Retry ও Fallback

| ঘটনা | কী হবে |
|---|---|
| 429, অল্প অপেক্ষা | `Retry-After` মেনে একবার |
| 429, দিনের কোটা শেষ | ওই key বিরতিতে, পরের অনুমোদিত ধাপ |
| 401/403 | Retry নয়; key চিহ্নিত, পরের ধাপ |
| 402 | Retry নয়; provider বন্ধ, আপনাকে জানানো |
| 400 | আমাদের gateway তে fallback নয়: ভুলটা আমাদের request এ। (FreeLLMAPI নিজে 400 পেলেও chain এর পরের model এ যায়; ফ্রি chain এর ভেতরে সেটা মেনে নেওয়া হবে) |
| 5xx, উত্তর শুরুর আগে | পরের ধাপ |
| **Paid বা media, পাঠানোর পরে timeout** | **নিজে থেকে আবার নয়।** `unknown`, কারণ টাকা কাটা হয়ে থাকতে পারে |
| উত্তরের ছাঁচ ভুল | একবার, মোট সীমার ভেতরে |

- এক job এ মোট চেষ্টা সর্বোচ্চ **৩**, মোট সময় সীমা আলাদা।
- **সমান ক্ষমতা** মানে: একই কাজ, দরকারি ভাষা, output এর ধরন, context, JSON, আর একই বা কম cost শ্রেণি।
- **Free থেকে paid এ fallback কখনো নয়**, অনুমতি থাকলেও না। Paid শুধু আলাদা করে বাছলে।
- কণ্ঠে fallback ডিফল্টে বন্ধ: মাঝপথে চরিত্রের গলা বদলে যাবে। একটা চরিত্রের কণ্ঠ একটাতেই বাঁধা থাকবে।

### ৪.৫ Custom Adapter System

নতুন provider = একটা JSON manifest। উদাহরণ:

```json
{
  "schema": 1, "id": "example-voice", "version": 3, "name": "Example Voice",
  "protocol": "http-audio", "baseUrl": "https://api.example.com",
  "auth": { "type": "header", "name": "Authorization", "prefix": "Bearer " },
  "operations": { "voice.line": {
    "method": "POST", "path": "/v1/speech",
    "body": { "text": "{{text}}", "voice": "{{voice}}", "model": "{{model}}" },
    "result": { "type": "base64", "path": "audio.data", "mime": "audio/mpeg" } } },
  "models": [{ "id": "v1", "cost": "free", "languages": ["bn", "en"],
    "limits": { "rpm": 10, "rpd": 200 }, "verifiedAt": "2026-12-24" }],
  "publish": "unknown", "termsUrl": "https://example.com/terms"
}
```

Protocol driver: `openai-chat`, `openai-responses`, `anthropic`, `gemini`, `openai-audio`, `openai-image`, `http-json`, `http-audio`, `queue-poll` (fal.ai এর মতো লাইনে রাখা কাজ), `gradio` (Hugging Face), `freellmapi`।

- `{{…}}` এ শুধু মান বসে, **কোনো কোড চলে না**।
- চেনা protocol এর নতুন provider: মূল কোডে **শূন্য বদল**।
- একদম নতুন ধরনের protocol: `gateway/drivers/` এ একটা নতুন ফাইল। মূল কোড একই থাকে, কিন্তু ওই driver টুকু কাউকে লিখতে হবে। এটা পুরো এড়ানো যায় না।

---

## ৫. Database Design

ফাইল: `gateway/data/gateway.db` (SQLite, git এ যাবে না)। FreeLLMAPI এর database আলাদা; সেখানে আমরা সরাসরি কিছু লিখব না, শুধু তার API দিয়ে।

```sql
CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at INTEGER NOT NULL);
-- mode = 'free' ডিফল্ট; monthly_cap_microusd = 0 ডিফল্ট

-- Provider ও তার সব version
CREATE TABLE providers (
  id TEXT PRIMARY KEY, source TEXT NOT NULL CHECK (source IN ('builtin','custom')),
  active_version INTEGER, enabled INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE provider_versions (
  provider_id TEXT NOT NULL REFERENCES providers(id), version INTEGER NOT NULL,
  manifest_json TEXT NOT NULL, sha256 TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('draft','tested','active','retired')),
  note TEXT, created_at INTEGER NOT NULL, PRIMARY KEY (provider_id, version));
-- version একবার লেখা হলে বদলায় না; ফেরানো = active_version বদলানো

CREATE TABLE credentials (
  id TEXT PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id), label TEXT NOT NULL,
  ciphertext BLOB NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, key_version INTEGER NOT NULL,
  last4 TEXT NOT NULL,
  billing TEXT NOT NULL DEFAULT 'unknown' CHECK (billing IN ('none','enabled','unknown')),
  status TEXT NOT NULL DEFAULT 'unchecked', enabled INTEGER NOT NULL DEFAULT 1,
  checked_at INTEGER, created_at INTEGER NOT NULL);

CREATE TABLE models (
  provider_id TEXT NOT NULL, provider_version INTEGER NOT NULL, model_id TEXT NOT NULL, task TEXT NOT NULL,
  cost_class TEXT NOT NULL DEFAULT 'unknown' CHECK (cost_class IN ('free','paid','unknown')),
  price_json TEXT, limits_json TEXT, capabilities_json TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0, verified_at INTEGER,
  PRIMARY KEY (provider_id, provider_version, model_id, task),
  FOREIGN KEY (provider_id, provider_version) REFERENCES provider_versions(provider_id, version));

-- কোন কাজে কোন ক্রমে
CREATE TABLE routes (
  task TEXT NOT NULL, version INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 0,
  steps_json TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (task, version));
CREATE UNIQUE INDEX one_active_route ON routes(task) WHERE active = 1;

-- Paid অনুমতি (টাকা micro-USD পূর্ণসংখ্যায়)
CREATE TABLE approvals (
  id TEXT PRIMARY KEY, scope TEXT NOT NULL CHECK (scope IN ('once','session','month')),
  provider_id TEXT NOT NULL, model_id TEXT NOT NULL, task TEXT NOT NULL,
  max_microusd INTEGER NOT NULL, reserved_microusd INTEGER NOT NULL DEFAULT 0,
  spent_microusd INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL, revoked_at INTEGER, created_at INTEGER NOT NULL);

CREATE TABLE clients (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, origin TEXT,
  scopes_json TEXT NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER, created_at INTEGER NOT NULL);

CREATE TABLE jobs (
  id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id), task TEXT NOT NULL,
  idempotency_key TEXT NOT NULL, fingerprint TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('queued','needs_approval','running','done','failed','cancelled','unknown')),
  approval_id TEXT REFERENCES approvals(id), result_path TEXT, error_code TEXT,
  created_at INTEGER NOT NULL, finished_at INTEGER, expires_at INTEGER,
  UNIQUE (client_id, idempotency_key));
CREATE TABLE attempts (
  job_id TEXT NOT NULL REFERENCES jobs(id), n INTEGER NOT NULL,
  provider_id TEXT NOT NULL, provider_version INTEGER NOT NULL, model_id TEXT NOT NULL, credential_id TEXT,
  outcome TEXT NOT NULL, http_status INTEGER, duration_ms INTEGER, units_json TEXT,
  cost_microusd INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, PRIMARY KEY (job_id, n));

CREATE TABLE usage_windows (
  credential_id TEXT NOT NULL, model_id TEXT NOT NULL, metric TEXT NOT NULL,
  window_start INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, resets_at INTEGER NOT NULL,
  PRIMARY KEY (credential_id, model_id, metric, window_start));
CREATE TABLE cooldowns (
  credential_id TEXT NOT NULL, model_id TEXT NOT NULL, until INTEGER NOT NULL, reason TEXT NOT NULL,
  PRIMARY KEY (credential_id, model_id));
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY, at INTEGER NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL,
  target TEXT, detail_json TEXT);
```

- Master key database এ নয়, আলাদা ফাইলে বা environment এ।
- গল্পের লেখা বা prompt log এ যাবে না। Job এর ফল অল্প সময় থাকে, তারপর মোছে।
- স্টুডিওর IndexedDB এর গঠন বদলাবে না।

---

## ৬. Security

| ঝুঁকি | ব্যবস্থা | Local | Remote |
|---|---|---|---|
| Key browser এ যাওয়া | কোনো API key ফেরত দেয় না, শুধু শেষ ৪ অক্ষর | ✔ | ✔ |
| অন্য website আপনার gateway ডাকা | Host ও Origin তালিকা, session, CSRF পাহারা | ✔ | ✔ |
| DNS rebinding | Host header যাচাই, ডিফল্টে চালু | ✔ | ✔ |
| Custom ঠিকানা দিয়ে ভেতরের network এ ঢোকা | Metadata ঠিকানা সব সময় বন্ধ, redirect বন্ধ, IP যাচাই করে সেই IP তেই সংযোগ | Local model আলাদা অনুমতিতে | Private ঠিকানা বন্ধ |
| Log এ key | সব জায়গায় redaction, পরীক্ষায় নকল key খোঁজা | ✔ | ✔ |
| Pairing চুরি | একবারের কোড, মেয়াদ, বাতিল; key দেখা বা খরচ অনুমোদনের অধিকার নেই | ✔ | ✔ |
| Password ধরা পড়া | — | দরকার নেই | HTTPS বাধ্যতামূলক, login সীমা |
| AI এর উত্তরে ক্ষতিকর কিছু | `S.fromAI` যাচাই, `innerHTML` নয় | ✔ | ✔ |
| ভুল করে public repo তে | `.gitignore` এ `gateway/data/`, `.env`; test key খোঁজে | ✔ | ✔ |

Gateway ডিফল্টে শুধু `127.0.0.1` এ শোনে। Login আর HTTPS ঠিক না থাকলে বাইরের ঠিকানায় **চালুই হবে না**।

---

## ৭. AI Control Center

স্টুডিওর ভেতরের একটা পর্দা, FreeLLMAPI এর dashboard এর নকল নয়।

| পাতা | কাজ |
|---|---|
| অবস্থা | Gateway ও FreeLLMAPI চলছে কি না, আজকের ব্যবহার, **FREE / PAID** বড় করে |
| Provider | চালু-বন্ধ, key যোগ ও যাচাই, "billing আছে?" |
| Model | কাজ, বাংলা, ফ্রি/paid, প্রকাশের অনুমতি, শেষ যাচাই |
| ক্রম | কোন কাজে আগে কে, পরে কে |
| খরচ ও অনুমতি | মাসের সীমা, দেওয়া অনুমতি, বাতিল |
| নতুন provider | JSON বা form, পরীক্ষা, চালু, আগের version |
| ইতিহাস | কোন কাজে কে উত্তর দিল, ভুলের সহজ বাংলা কারণ |

FreeLLMAPI এর গভীর সেটিং তার নিজের dashboard এই থাকবে, এখান থেকে link।

---

## ৮. Phase ও File Modification Plan

প্রতিটা Phase আলাদা অনুমোদন, আলাদা commit। Phase শেষ মানে পরীক্ষা সবুজ, আর পুরোনো regression ও `dev/check.html` সবুজ।

### Phase 0: চালিয়ে যাচাই (repo তে কোনো বদল নেই)
- **কাজ:** FreeLLMAPI আলাদা folder এ নির্দিষ্ট version এ চালানো, নকল provider দিয়ে।
- **জানতে হবে:** Windows ও Node 26 এ চলে কি; `auto:<chain>` কি কখনো chain এর বাইরে যায় না; চেষ্টার সীমা মানে কি; বাংলা লেখা ঠিক যায় কি; github.io থেকে browser কী অনুমতি চায়।
- **পাশ না করলে:** নকশা বদলাবে, কোড লেখার আগেই।

### Phase 1: Gateway এর ভিত্তি
- **নতুন:** `gateway/server.js`, `db.js`, `migrations/001.sql`, `vault.js`, `auth.js`, `http.js`, `start.js`, `test/*.test.js`
- **বদল:** `package.json` (শুধু script), `.gitignore`, `PROJECT_BRIEF.md`
- **ছোঁব না:** `js/` এর কিছুই; `serve.js` আগের মতো
- **পরীক্ষা:** encrypt ও ভুল master key, Host/Origin আটকানো, migration, key কোনো উত্তরে নেই

### Phase 2: Adapter, Policy ও Free Mode
- **নতুন:** `gateway/manifest.js`, `drivers/*.js`, `policy.js`, `router.js`, `jobs.js`, `limits.js`, `url-guard.js`, `providers/*.json`
- **পরীক্ষা:** Free Mode এ নকল paid server এ **শূন্য** request; ৫০টা একই request এ upstream এ ১টা; 429/402/5xx/timeout; মোট চেষ্টা ৩ এর বেশি নয়; server মাঝপথে বন্ধ হলে কী হয়; শুধু JSON দিয়ে নতুন provider

### Phase 3: AI Control Center
- **নতুন:** `js/ai/client.js`, `js/ai/center.js`
- **বদল:** `index.html` (script), `js/ui.js` (একটা বোতাম), `css/style.css`, `dev/check.html`
- **পরীক্ষা:** কম্পিউটার ও ৩৬০×৭৪০; gateway বন্ধ থাকলে স্টুডিও আগের মতো; browser ভান্ডারে কোনো provider key নেই

### Phase 4: গল্প থেকে ভিডিও
- **বদল:** `js/story/ai.js` (একটা `gateway` ঘর ও retry নিয়ম), `js/story/board.js` (কে উত্তর দিল), `js/model.js` ও `js/ui.js` (সব নামাও/তোলো)
- **পরীক্ষা:** ৩ রকম model এর উত্তর, ভাঙা JSON, বাতিল, একই গল্প দুবার চাপা, storyboard ও Undo

### Phase 5: কণ্ঠ ও পুরোনো key সরানো
- **নতুন:** `gateway/providers/` এ বাংলা কণ্ঠের manifest
- **বদল:** `js/voices.js`, `js/ui.js`
- **Key সরানো:** gateway এ রাখা → পরীক্ষা → আপনার অনুমতি → তবেই browser থেকে মোছা
- **পরীক্ষা:** শব্দ ও ঠোঁট মেলে, export এর শব্দ, পুরোনো প্রজেক্টের কণ্ঠ অক্ষত। আসল বাংলা কণ্ঠ শোনা আপনার key দিয়ে

### Phase 6: Paid Mode
- **নতুন:** `gateway/approvals.js`; **বদল:** `policy.js`, `jobs.js`, `js/ai/center.js`
- **পরীক্ষা:** অনুমতি ছাড়া শূন্য request; একসাথে অনেক request এও সীমা পেরোয় না; মেয়াদ ও বাতিল; `unknown` এ আবার পাঠায় না। **সব নকল server এ**, আসল টাকা খরচ শুধু আপনার আলাদা অনুমতিতে

### Phase 7: ছবি, 3D ও লম্বা কাজ
- **বদল:** `js/ai3d.js`, `gateway/drivers/queue-poll.js`, `gradio.js`
- **পরীক্ষা:** page refresh এর পরেও কাজ ফেরত, বড় ফাইল, বাতিল

### Phase 8: Remote ও Security পরীক্ষা
- **নতুন:** `gateway/deploy/`, security test
- **পরীক্ষা:** Local ও remote আলাদা করে ৬ নম্বর তালিকার সব; token চুরি, CSRF, SSRF, rebinding, login চাপ
- **সীমা:** VPS আপনার সিদ্ধান্ত ও খরচ। না থাকলে remote শুধু নকল পরিবেশে পরীক্ষিত লেখা হবে, "Complete" নয়

### Phase 9: সহজ চালানো ও নির্দেশিকা
- এক চাপে চালু, backup ও ফেরানো, version হালনাগাদ, বাংলা নির্দেশিকা, `PROJECT_BRIEF.md`

**প্রথম কাজের জিনিস হাতে আসবে Phase 4 শেষে:** অনেক ফ্রি model দিয়ে গল্প। Phase 7 ও 8 দরকার না হলে বাদ বা পরে করা যায়।

---

### ৮.১ Phase 0 এর ফল

পরিবেশ: Windows 10, Node 26.15.1, Edge 159, FreeLLMAPI `db63fad`। নকল provider, নকল key। বাইরের সব ডাক ধরার ফাঁদ ছিল; ফাঁদে কিছু পড়েনি (catalog হালনাগাদ ও update check বন্ধ রাখা ছিল)।

| প্রশ্ন | ফল |
|---|---|
| Windows ও Node 26 এ চলে? | ✅ চলে, ৩-৪ সেকেন্ডে চালু; Docker লাগে না |
| `auto:<chain>` chain এর বাইরে যায়? | ✅ যায় না। সব নষ্ট হলে 502, বাইরের model ডাকা হয়নি |
| ঠিক একটা model চাইলে অন্যটায় যায়? | ✅ যায়নি (redirect ও কণ্ঠ দুই পরীক্ষাতেই) |
| ভুল chain নাম | ✅ 400, কোনো ডাক নয় |
| চেষ্টার সীমা | ✅ ডিফল্টে ৮টা নষ্ট provider এর ৮টাতেই যায়; ৩ করলে ৩ |
| 400, 401, 402, 403, 429, 500 | একবার করে, তারপর পরেরটা; নষ্টটা বিশ্রামে যায় |
| 429 এ `Retry-After: 2` | ২.৩ সেকেন্ড পরেও প্রথমটা ফেরেনি, অর্থাৎ বিশ্রাম আরও লম্বা |
| Timeout | ⚠️ নিজে থেকে পরের provider এ যায়। ফ্রি তে ঠিক, **paid এ নয়**: তাই paid কখনো FreeLLMAPI দিয়ে যাবে না |
| JSON চেয়ে সাধারণ লেখা পেলে | পরের model এ যায় |
| একসাথে ১০টা একই request | ❌ ১০টাই provider এ যায় |
| শেষ হওয়ার পরে একই request | ✅ জমা উত্তর; লেখা আলাদা হলে 409 |
| কণ্ঠে duplicate | ❌ একসাথে বা পরে, কখনোই আটকায় না |
| বাংলা লেখা ও JSON ছাঁচ | ✅ হুবহু যায় (AI এর নিজের বাংলা কেমন, তা এতে বোঝা যায় না) |
| বাংলা কণ্ঠ | ❌ `language` ও `speed` provider এ পৌঁছায় না; তাই কণ্ঠ B3 Gateway দিয়ে সরাসরি |
| Key | ✅ database, log বা তালিকায় খোলা অবস্থায় নেই |
| ভেতরের network ও redirect | ✅ metadata ঠিকানা ও `file:` 400; redirect বন্ধ |
| Host যাচাই | ⚠️ ডিফল্টে বন্ধ; `ALLOWED_HOSTS=localhost` দিলে অচেনা Host 403 |
| স্টুডিওর আসল গল্পের কোড | ✅ browser এ শুধু একটা অস্থায়ী ঘর বসিয়ে গল্প → দৃশ্য হয়েছে, localhost ও লাইভ সাইট দুটোতেই |
| গল্পের request কত বড় | প্রায় ১৪ হাজার অক্ষর; ছোট context এর model chain এ রাখা যাবে না |

**রায়:** ৪ নম্বরের নকশা টেকে। দরকারি সেটিং: `HOST=127.0.0.1`, `ALLOWED_HOSTS=localhost`, `fallbackMaxAttempts=3`, নিজের `ENCRYPTION_KEY`, শুধু খালি থেকে বানানো chain।

**এখনো অজানা:** আসল ফ্রি model বাংলা গল্প কতটা ভালো লেখে ও কোটা কত; Chrome ও ফোনের browser; Microsoft Store অ্যাপ; লম্বা সময় চালু রাখা। প্রথমটা Phase 4 এ আপনার নিজের বসানো key দিয়ে।

### ৮.২ Phase 1 এর ফল

বানানো: `gateway/` (চালানোর নিয়ম `gateway/README.md` এ)। বাইরের কোনো package নেই।

| পরীক্ষা | ফল |
|---|---|
| স্বয়ংক্রিয় ১২টা পরীক্ষা (Windows, Node 26) | ✅ সব পাস |
| Key database, log, audit বা উত্তরে খোলা থাকে? | ✅ থাকে না; মোছার পরেও ফাইলে পাওয়া যায় না |
| `master.key` হারানো বা বদলানো | ✅ চালু হয় না, বুঝিয়ে বলে, কিছু মোছে না |
| অন্য website, ভুল Host, ভুল Origin, CSRF | ✅ আটকায়। পরীক্ষায় একটা ফাঁক ধরা পড়েছিল (একসাথে দুটো Host), ঠিক করা হয়েছে |
| Edge এ localhost থেকে | ✅ ঢোকা, key যোগ, মোছা, বের হওয়া |
| Edge এ লাইভ সাইট থেকে | ✅ browser অনুমতি দিলে জোড়া লাগে; key এর ঠিকানায় 403 |
| Gateway দিয়ে `dev/check.html` | ✅ সব সবুজ |

**পরীক্ষা হয়নি:** Linux, macOS, Node 22, Chrome ও ফোনের browser।

**জানা সীমা:** (১) cookie port আলাদা করে না, তাই একই কম্পিউটারের `localhost` এ চলা অন্য প্রোগ্রাম সেটা দেখতে পারে; অচেনা প্রোগ্রাম চালাবেন না। (২) Windows এ `master.key` এর পাহারা শুধু আপনার user folder এর অনুমতি।

### ৮.৩ Phase 2 এর ফল

| পরীক্ষা (নকল provider) | ফল |
|---|---|
| Paid, দাম অজানা, যাচাই ছাড়া, billing চালু বা অজানা | ✅ **শূন্য** request; ফ্রি টা নষ্ট হলেও, mode হাতে বদলালেও |
| একই কাজ একসাথে ৫০ বার | ✅ provider এ ১ বার |
| 400, 401, 402, 403, 404, 429, 500, redirect, timeout, কাটা সংযোগ, ভুল JSON | ✅ ৪.৪ এর নিয়মে |
| মোট চেষ্টা | ✅ কখনো ৩ এর বেশি নয় |
| কণ্ঠ | ✅ অন্য গলায় যায় না; উত্তর হারালে `unknown`, আবার পাঠায় না |
| মাঝপথে বা হঠাৎ বন্ধ | ✅ আবার চালালে কিছু নিজে থেকে চলে না |
| শুধু JSON দিয়ে নতুন লেখা ও কণ্ঠের provider | ✅ কোডে বদল ছাড়াই |
| আসল FreeLLMAPI (ভেতরে নকল model) | ✅ দেওয়া `freellmapi.json` দিয়ে শুরু থেকে শেষ |
| পাহারা ইচ্ছা করে ভাঙা (৯টা) | ✅ পরীক্ষা ৯টাই ধরে (একটা প্রথমে ধরেনি, পরীক্ষা যোগ করা হয়েছে) |

**পরীক্ষা হয়নি:** আসল key দিয়ে কোনো কোম্পানি। Gemini র গঠন তাদের কাগজ মিলিয়ে লেখা, আসল উত্তর দিয়ে নয়।

**নকশা থেকে যা বদলেছে:**
- `limits.js` আলাদা হয়নি, `router.js` এ আছে। `usage_windows` ঘর বাদ: সীমা শেষ ১ মিনিট ও ২৪ ঘণ্টার আসল চেষ্টা থেকে গোনা হয়।
- সীমা শুধু `rpm` ও `rpd`। token বা অক্ষরের সীমা এখনো গোনা হয় না, manifest এ দিলে ফিরিয়ে দেয়।
- এক কোম্পানির একাধিক key ঘোরানো হয় না। Google এর কাগজেও সীমা project প্রতি, key প্রতি নয়।
- `anthropic` এর আলাদা driver লাগে না, `http-json` এ লেখা যায়। `openai-responses`, `openai-image`, `queue-poll`, `gradio` Phase 7 এ।
- এক database এ একবারে একটাই gateway চলে।

### ৮.৪ Phase 3 এর ফল

নতুন `js/ai/client.js`, `js/ai/center.js`; `js/ui.js` এ শুধু একটা বোতাম। Gateway তে যোগ হয়েছে `GET /usage` আর সহজ বার্তা।

| পরীক্ষা (Edge, নকল provider) | ফল |
|---|---|
| কম্পিউটার (১৩০০×৯০০) ও ফোনের মাপ (৩৬০×৭৪০): provider যোগ, key, পরীক্ষা, চালু, ক্রম, ইতিহাস, মোছা | ✅ ৩২টা ও ৩৩টা যাচাই |
| Billing "জানি না" হলে | ✅ পরীক্ষার বোতামেও শূন্য request |
| Browser এর ভান্ডার বা পাতায় provider এর key | ✅ নেই |
| Gateway বন্ধ | ✅ কী করতে হবে বলে; স্টুডিও আগের মতো চলে |

**নকশা থেকে যা বদলেছে:** "Model" এর আলাদা পাতা নেই, provider এর ভেতরেই। "খরচ ও অনুমতি" পাতা Phase 6 এ, কারণ এখন টাকার কাজই নেই।

### ৮.৫ Phase 4 এর ফল

"গল্প" ট্যাবের AI সেটিং এ দুই পথ: সরাসরি Gemini (আগের মতো, না বদলালে এটাই) বা Gateway। "সব নামাও / সব তোলো" আছে ☰ মেনুতে।

| পরীক্ষা (Edge, ৩টা নকল provider, কম্পিউটার ও ৩৬০×৭৪০) | ফল |
|---|---|
| সীমা শেষ, ভাঙা JSON, কথা মেশানো JSON | ✅ পরেরজন লেখে, কে লিখল দেখায় |
| তিনজনই নষ্ট | ✅ মোট চেষ্টা ৩ এর বেশি নয়, আগের storyboard থাকে |
| পরপর তিন চাপ | ✅ একটাই request |
| থামানো | ✅ gateway এর কাজও বাতিল, পরেরজনে যায় না |
| ৫ মিনিটের গল্প (৩০ দৃশ্য, ৩ ভাগ), storyboard ও ভিডিওর Undo | ✅ |
| সব নামিয়ে খালি ভান্ডারে তোলা, নষ্ট ফাইল, দুবার তোলা, তোলার Undo | ✅ শব্দ byte ধরে এক; নষ্ট ফাইল নেয় না |
| সরাসরি Gemini র পুরোনো পরীক্ষা | ✅ আগের মতোই |

**নকশা থেকে যা বদলেছে:** সব নামাও/তোলোর জন্য আলাদা `js/backup.js`; বড় ফাইলেও চলতে JSON নয়, নিজের `.b3all` গঠন। ছোট model ভেতরের ঘর বাদ দেয়, তাই `gateway/tasks.js` শুধু বাইরের ঘর বাধ্যতামূলক রাখে; বাকিটা স্টুডিও যাচাই করে।

**এখনো দেখা হয়নি:** আসল key দিয়ে বাংলা গল্পের মান, আসল ফোন, Chrome।

### ৮.৬ Phase 5 এর ফল

নতুন `js/ai/voice.js`, `gateway/drivers/azure-speech.js`, `gateway/providers/elevenlabs.json`; `gemini.json` এর version 2 তে কণ্ঠের দুটো model। Manifest এ নতুন ঘর `voices` আর `speed`।

| পরীক্ষা (Edge, নকল provider, কম্পিউটার ও ৩৬০×৭৪০) | ফল |
|---|---|
| কণ্ঠ বানানো, ঠোঁট নড়া, ভিডিওর মেশানো শব্দে কণ্ঠ | ✅ |
| একই চরিত্রের গলা সরাসরি আর gateway দুই পথে | ✅ ৪০টা চরিত্রে এক |
| আগে বানানো কণ্ঠ | ✅ অক্ষত |
| Key সরানো: billing অজানা, নষ্ট key | ✅ browser এরটা থাকে, gateway তে পড়ে থাকে না |
| Key মোছা | ✅ পাসের পরে, দুই চাপে; তারপর browser এ নেই |
| মিনিটের সীমা | ✅ থেমে আবার |
| উত্তর হারানো | ✅ একবারই পাঠায়, জানিয়ে দেয় |
| Gateway বন্ধ | ✅ জানায়, চুপচাপ অন্য গলা বসায় না |

**সীমা:** ফ্রি কোটা কোম্পানির পাতায় দেখে নিশ্চিত করা হয়েছে শুধু Gemini, Azure (F0) আর ElevenLabs এর; বাকিদের key সরানো Phase 6 এর পরে। ElevenLabs এর ফ্রি প্ল্যানে বাণিজ্যিক লাইসেন্স নেই।

**এখনো দেখা হয়নি:** আসল key দিয়ে কণ্ঠ, আসল ফোন, Chrome।

### ৮.৭ Phase 6 ও 7 এর ফল

নতুন `gateway/approvals.js`, `migrations/003.sql`, `drivers/queue-poll.js`, `openai-image.js`, `gradio-trellis.js`, `providers/fal.json`, `trellis.json`, `js/ai/make.js`; কাজ `image.make`, `model3d.make`; পর্দায় "খরচ ও অনুমতি"।

টাকার নিয়ম: ডিফল্ট Free Mode আর সীমা ০। টাকার model কখনো ক্রম থেকে নিজে চলে না; মালিক কাজের সময় বাছেন, তারপর অনুমতি দেন (একবার, ১২ ঘণ্টা বা এই মাস, সীমাসহ)। টাকার কাজ একবারই পাঠানো হয়। Free Mode এ ফিরলে সব অনুমতি বাতিল।

| পরীক্ষা (নকল provider) | ফল |
|---|---|
| অনুমতি ছাড়া, "না" বললে, Free Mode এ | ✅ শূন্য request |
| একসাথে অনেক কাজ | ✅ অনুমতি বা মাসের সীমা পেরোয় না |
| উত্তর হারানো | ✅ আবার পাঠায় না, খরচ ধরে রাখে |
| 3D চলার মাঝে পাতা refresh, gateway restart | ✅ একই কাজ থেকে ফল আসে, দ্বিতীয়বার টাকা নয় |
| বাতিল | ✅ কোম্পানির কাছেও পৌঁছায় |
| ছবি আঁকা, ছবি থেকে 3D, দৃশ্যে বসা (Edge, কম্পিউটার ও ৩৬০×৭৪০) | ✅ |

**সীমা:** দাম ২৪ ডিসেম্বর ২০২৬ এ fal.ai এর পাতায় দেখা, বদলালে `providers/fal.json` এ বদলাতে হবে। খরচ gateway এর নিজের হিসাব, আসল বিল কোম্পানির পাতায়। ফাইল আসার ঠিকানা `*.fal.media` ওদের নমুনা দেখে ধরা।

**এখনো দেখা হয়নি:** আসল fal.ai key বা টাকা, আসল TRELLIS সেবা gateway দিয়ে, আসল ফোন।

### ৮.৮ Phase 8 এর ফল

নতুন `gateway/password.js`, `gateway/deploy/`, `test/remote.test.js`। Remote চালু হয় শুধু HTTPS ঠিকানা আর password থাকলে।

| পরীক্ষা | Local | Remote (নকল পরিবেশ) |
|---|---|---|
| ভুল Host, DNS rebinding | ✅ | ✅ |
| অন্য website থেকে ডাকা, CSRF | ✅ | ✅ |
| চুরি করা token অন্য জায়গায়, মেয়াদ, বাতিল | ✅ | ✅ |
| জোড়া লাগানো website এর key বা টাকা ছোঁয়া | ✅ পারে না | ✅ পারে না |
| SSRF: ভেতরের ঠিকানা, metadata, redirect | ✅ | ✅ local provider পুরো বন্ধ |
| HTTP দিয়ে আসা | দরকার নেই | ✅ ফেরত |
| Login এর চাপ, একসাথে অনেক চেষ্টা, বানানো IP | দরকার নেই | ✅ ৫ বার ভুলে ১৫ মিনিট |
| মালিকের `glb/` মডেল | এই কম্পিউটারেই | ✅ না ঢুকলে দেখা যায় না |
| Login পর্দা (Edge, নিজের বানানো certificate, কম্পিউটার ও ৩৬০×৭৪০) | দরকার নেই | ✅ |

**এখনো দেখা হয়নি:** আসল VPS, আসল domain ও certificate, Caddy ও systemd ফাইল। তাই remote **"Complete" নয়**।

### ৮.৯ Phase 9 এর ফল

`start-studio.bat`, `start-studio.sh`, `update-studio.bat`, `gateway/backup.js`, `gateway/update.js`, [GATEWAY_GUIDE.md](GATEWAY_GUIDE.md)। Backup দিনে একবার, শেষ ১০টা; ফেরানোর আগে কপিটা যাচাই, এখনকারটা রেখে দেওয়া, তারপর Free Mode। Windows এর `.bat` আর Git Bash এ `.sh` চালিয়ে দেখা হয়েছে; আসল Linux বা Mac এ নয়।

## ৯. ঝুঁকি

| ঝুঁকি | করণীয় |
|---|---|
| FreeLLMAPI বদলে যায় বা বন্ধ হয় | নির্দিষ্ট version, শুধু একটা driver দিয়ে যুক্ত; বাদ দিলেও gateway চলে |
| ফ্রি কোটা হঠাৎ কমে | কয়েকটা অনুমোদিত ধাপ, স্পষ্ট বার্তা, AI ছাড়া গল্প |
| Provider এর শর্ত ভাঙা | প্রতি কোম্পানিতে এক account, `publish` ঘর, অন্যকে ভাগ না করা |
| PC চালু রাখতে হয় | স্টুডিওর বাকি সব gateway ছাড়াই চলে |
| OpenCode আর আমি একই ফাইলে | `gateway/` আলাদা folder; বড় ফাইলে ছোট বদল |
| পুরোনো কাজ হারানো | IndexedDB এর গঠন বদলাবে না; key মোছা শুধু অনুমতিতে |

**ফেরানো:** প্রতি Phase এক commit। Gateway বন্ধ করলেই স্টুডিও আগের পথে।

---

## ১০. আপনার সিদ্ধান্ত

| প্রশ্ন | পরামর্শ |
|---|---|
| FreeLLMAPI সরাসরি, না সামনে নিজের gateway? | নিজের gateway; নইলে Free/Paid এর শর্ত নিশ্চিত হয় না |
| কোথায় চলবে? | আগে নিজের PC, ফোন ও VPS পরে |
| Browser এ থাকা পুরোনো key? | Phase 5 পর্যন্ত চলুক, তারপর সরিয়ে browser পথ বন্ধ |
| Paid Mode এর মাসিক সীমা? | শুরুতে **০**, মানে বন্ধ |

---

## ১১. ১৪টি Feature Category এর মিল

তালিকা পাওয়ার পর: category → কোথায় আছে (স্টুডিও / FreeLLMAPI / নতুন) → Phase → কীভাবে পরীক্ষা।
