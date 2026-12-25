/* voices.js: অন্য কোম্পানির TTS (লেখা থেকে কণ্ঠ), ব্যবহারকারীর নিজের API key দিয়ে। speak.js এর B3.TTS এ যোগ হয়।
   key থাকে শুধু এই ব্রাউজারের localStorage এ ('b3_tts'); প্রজেক্ট, এক্সপোর্ট বা কোডে কখনো যায় না।
   Gateway দিয়ে কণ্ঠ আর এখান থেকে key সরানো: ai/voice.js।
   নতুন কোম্পানি = নিচের P তালিকায় একটা ঘর। নিয়ম: PROJECT_BRIEF.md এর "কণ্ঠের কোম্পানি" অংশ।
   ঘরের মানে: cost 'free' (বিনামূল্যের কোটা আছে) | 'paid' | 'ask' (কোম্পানির পাতায় দেখুন); bn 1 = বাংলা আছে, 0 = নেই, 2 = কাগজে নিশ্চিত নয়;
   site = key নেওয়ার পাতা; models = [id]; voices(model) = [[id, নাম, 'f'|'m'|'']]; load(s) = অ্যাকাউন্ট থেকে কণ্ঠের তালিকা; sp = গতির সীমা;
   say({ text, voice, model, speed, s }) -> { url, head, body, get(response) -> Blob } */
(function (B3) {
  'use strict';
  const V = B3.TTS, enc = encodeURIComponent;
  const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), hex = (t) => Uint8Array.from(t.match(/../g) || [], (x) => parseInt(x, 16));
  // কাঁচা PCM হলে WAV মাথা বসিয়ে, নইলে যা এসেছে তা-ই
  const sound = (u8, mime = '') => {
    const s = String.fromCharCode(...u8.slice(0, 4)); if (s === 'RIFF') return new Blob([u8], { type: 'audio/wav' }); if (s === 'OggS') return new Blob([u8], { type: 'audio/ogg' }); if (s === 'fLaC') return new Blob([u8], { type: 'audio/flac' });
    if (!/pcm|l16/i.test(mime) && (s.startsWith('ID3') || (u8[0] === 255 && (u8[1] & 224) === 224))) return new Blob([u8], { type: 'audio/mpeg' });
    if (/mpeg|mp3|mp4|aac/i.test(mime)) return new Blob([u8], { type: mime }); return V.wavBytes(u8.slice(0, u8.length & ~1), +(/rate=(\d+)/.exec(mime) || [0, 24000])[1]);
  };
  const raw = async (r) => sound(new Uint8Array(await r.arrayBuffer()), r.headers.get('content-type') || ''), J = { 'Content-Type': 'application/json' };
  const need = (x) => { if (!x) throw new Error('empty'); return x; }, bearer = (s) => ({ ...J, Authorization: 'Bearer ' + s.key }), sexOf = (g) => (/^f/i.test(g || '') || g === 2 ? 'f' : /^m/i.test(g || '') || g === 1 ? 'm' : '');
  const list = (f, m, x = '') => [...f.map((v) => [x + v, v, 'f']), ...m.map((v) => [x + v, v, 'm'])], words = (t) => t.split(' ');
  const GF = words('Kore Aoede Leda Zephyr Sulafat Gacrux Achernar Autonoe Callirrhoe Despina Erinome Laomedeia Pulcherrima Vindemiatrix'), GM = words('Puck Charon Fenrir Orus Algieba Enceladus Iapetus Umbriel Algenib Rasalgethi Alnilam Schedar Achird Zubenelgenubi Sadachbia Sadaltager');
  const isBn = (t) => /[\u0980-\u09ff]/.test(t);
  const openai = (url) => ({ text, voice, model, speed, s }) => ({ url, head: bearer(s), body: { model, input: text, voice, response_format: /gemini/.test(model) ? 'wav' : 'mp3', ...(speed !== 1 && { speed }) }, get: raw });

  const P = {
    gemini: { n: 'Google Gemini', cost: 'free', bn: 1, site: 'https://aistudio.google.com/apikey', models: ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'], voices: () => list(GF, GM),
      say: ({ text, voice, model, s }) => { const head = { ...J, 'x-goog-api-key': s.key }, base = 'https://generativelanguage.googleapis.com/v1beta/';
        if (/gemini-(2|3\.1)/.test(model)) return { url: base + `models/${enc(model)}:generateContent`, head, body: { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }, get: async (r) => { const j = await r.json(), d = need(((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.inlineData).find((x) => x && x.data)); return sound(b64(d.data), d.mimeType || 'audio/pcm'); } };
        return { url: base + 'interactions', head, body: { model, input: [{ type: 'user_input', content: [{ type: 'text', text }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice }] } }, get: async (r) => { const a = need(((await r.json()).steps || []).filter((x) => x.type === 'model_output').flatMap((x) => x.content || []).filter((x) => x.type === 'audio' && x.data).pop()); return sound(b64(a.data), a.mime_type || 'audio/pcm'); } }; } },
    google: { n: 'Google Cloud TTS', cost: 'free', bn: 1, site: 'https://console.cloud.google.com/apis/credentials', sp: [0.25, 2], models: ['Chirp3-HD', 'Wavenet', 'Standard'], voices: (m) => (m === 'Chirp3-HD' ? list(GF, GM, 'bn-IN-Chirp3-HD-') : [['A', 'f'], ['B', 'm'], ['C', 'f'], ['D', 'm']].map(([x, g]) => [`bn-IN-${m}-${x}`, `${m} ${x}`, g])),
      note: ['Google Cloud এ "Cloud Text-to-Speech API" চালু করে key নিতে হয়। key টা শুধু ওই API আর এই সাইটের জন্য সীমিত করে রাখা ভালো।', 'Enable "Cloud Text-to-Speech API" in Google Cloud first, and restrict the key to that API and this site.'],
      say: ({ text, voice, speed, s }) => ({ url: 'https://texttospeech.googleapis.com/v1/text:synthesize', head: { ...J, 'x-goog-api-key': s.key }, body: { input: { text }, voice: { languageCode: voice.split('-').slice(0, 2).join('-'), name: voice }, audioConfig: { audioEncoding: 'MP3', speakingRate: speed } }, get: async (r) => sound(b64(need((await r.json()).audioContent)), 'audio/mpeg') }) },
    azure: { n: 'Microsoft Azure Speech', cost: 'free', bn: 1, site: 'https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices', sp: [0.5, 2], models: ['neural'], region: 'southeastasia', voices: () => [['bn-BD-NabanitaNeural', 'নবনীতা (বাংলাদেশ)', 'f'], ['bn-BD-PradeepNeural', 'প্রদীপ (বাংলাদেশ)', 'm'], ['bn-IN-TanishaaNeural', 'তানিশা (ভারত)', 'f'], ['bn-IN-BashkarNeural', 'ভাস্কর (ভারত)', 'm']],
      note: ['বাংলাদেশি উচ্চারণের কণ্ঠ আছে। Azure এ Speech resource বানানোর সময় যে region বেছেছেন সেটা নিচে লিখুন।', 'Has Bangladeshi voices. Enter the region you chose for your Speech resource.'],
      say: ({ text, voice, speed, s }) => ({ url: `https://${s.region}.tts.speech.microsoft.com/cognitiveservices/v1`, head: { 'Content-Type': 'application/ssml+xml', 'Ocp-Apim-Subscription-Key': s.key, 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3' }, body: `<speak version='1.0' xml:lang='bn-BD'><voice name='${esc(voice)}'><prosody rate='${speed}'>${esc(text)}</prosody></voice></speak>`, get: raw }) },
    eleven: { n: 'ElevenLabs', cost: 'free', bn: 1, site: 'https://elevenlabs.io/app/settings/api-keys', sp: [0.7, 1.2], models: ['eleven_v3', 'eleven_v4', 'eleven_v4_turbo', 'eleven_multilingual_v2'], voices: () => [['EXAVITQu4vr4xnSDxMaL', 'Sarah', 'f'], ['JBFqnCBsd6RMkjVDRZzb', 'George', 'm']],
      note: ['বাংলার জন্য eleven_v3 বা eleven_v4 নিন; multilingual_v2 তে বাংলা নেই।', 'Use eleven_v3 or eleven_v4 for Bangla; multilingual_v2 does not have it.'],
      load: async (s) => (await ask('https://api.elevenlabs.io/v2/voices?page_size=100', { 'xi-api-key': s.key })).voices.map((v) => [v.voice_id, v.name, sexOf((v.labels || {}).gender)]),
      say: ({ text, voice, model, speed, s }) => ({ url: `https://api.elevenlabs.io/v1/text-to-speech/${enc(voice)}?output_format=mp3_44100_128`, head: { ...J, 'xi-api-key': s.key }, body: { text, model_id: model, ...(isBn(text) && !/multilingual_v2/.test(model) && { language_code: 'bn' }), ...(speed !== 1 && { voice_settings: { speed } }) }, get: raw }) },
    sarvam: { n: 'Sarvam AI (Bulbul)', cost: 'ask', bn: 1, site: 'https://dashboard.sarvam.ai', sp: [0.5, 2], models: ['bulbul:v3', 'bulbul:v4-flash'], voices: (m) => (/v4/.test(m) ? [['roopa_bn_conversational', 'Roopa', 'f'], ['arnab_bn_conversation', 'Arnab', 'm'], ['bimal_bn_suspense', 'Bimal (রহস্য)', 'm']] : list(words('ishita priya ritu neha pooja simran kavya shreya roopa tanya shruti suhani kavitha rupali'), words('shubh aditya rahul rohan amit dev ratan varun manan sumit kabir aayan ashutosh advait anand tarun sunny mani gokul vijay mohit rehan soham'))),
      say: ({ text, voice, model, speed, s }) => ({ url: 'https://api.sarvam.ai/text-to-speech', head: { ...J, 'api-subscription-key': s.key }, body: { text, language_code: isBn(text) ? 'bn-IN' : 'en-IN', speaker: voice, model, pace: speed, speech_sample_rate: 24000 }, get: async (r) => sound(b64(need(((await r.json()).audios || []).join('')))) }) },
    cartesia: { n: 'Cartesia (Sonic)', cost: 'ask', bn: 1, site: 'https://play.cartesia.ai/keys', sp: [0.6, 1.5], models: ['sonic-3.6', 'sonic-3.5', 'sonic-latest'], voices: () => [],
      load: async (s) => { const j = await ask('https://api.cartesia.ai/voices?language=bn&limit=100', { Authorization: 'Bearer ' + s.key, 'Cartesia-Version': '2026-08-14' }); return (j.data || j).map((v) => [v.id, v.name, sexOf(v.gender)]); },
      say: ({ text, voice, model, speed, s }) => ({ url: 'https://api.cartesia.ai/tts/bytes', head: { ...bearer(s), 'Cartesia-Version': '2026-08-14' }, body: { model_id: model, transcript: text, voice: { id: voice }, language: isBn(text) ? 'bn' : 'en', output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 }, ...(speed !== 1 && { generation_config: { speed } }) }, get: raw }) },
    speechify: { n: 'Speechify', cost: 'ask', bn: 1, site: 'https://platform.speechify.ai', models: ['simba-3.5'], voices: () => [['tiyasha', 'Tiyasha', 'f'], ['laboni', 'Laboni', 'f'], ['ritwik', 'Ritwik', 'm']],
      say: ({ text, voice, model, s }) => ({ url: 'https://api.speechify.ai/v1/audio/speech', head: bearer(s), body: { input: text, voice_id: voice, audio_format: 'mp3', model, language: isBn(text) ? 'bn-IN' : 'en-US' }, get: async (r) => sound(b64(need((await r.json()).audio_data)), 'audio/mpeg') }) },
    murf: { n: 'Murf (Falcon)', cost: 'ask', bn: 1, site: 'https://murf.ai/api/dashboard', models: ['falcon-2.1'], voices: () => [['Debarati', 'Debarati', 'f'], ['Anisha', 'Anisha', 'f'], ['Jaya', 'Jaya', 'f'], ['Neeta', 'Neeta', 'f'], ['Poonam', 'Poonam', 'f'], ['Rachna', 'Rachna', 'f'], ['Sourav', 'Sourav', 'm'], ['Subhankar', 'Subhankar', 'm'], ['Chirag', 'Chirag', 'm'], ['Pranav', 'Pranav', 'm']],
      say: ({ text, voice, model, s }) => ({ url: 'https://global.api.murf.ai/v1/speech/stream', head: { ...J, 'api-key': s.key }, body: { text, voiceId: voice, locale: isBn(text) ? 'bn-IN' : 'en-IN', model, format: 'MP3' }, get: raw }) },
    smallest: { n: 'Smallest AI (Lightning)', cost: 'ask', bn: 1, site: 'https://app.smallest.ai/dashboard/api-keys', sp: [0.5, 2], models: ['lightning_v3.1_pro'], voices: () => list([], words('rajib tanmoy subhro arghya indranil')),
      note: ['এদের বাংলা কণ্ঠ এখন শুধু পুরুষের, তাই নারী চরিত্রও পুরুষ কণ্ঠ পাবে।', 'Its Bangla voices are male only, so women also get a male voice.'],
      say: ({ text, voice, model, speed, s }) => ({ url: 'https://api.smallest.ai/waves/v1/tts', head: { ...bearer(s), Accept: 'audio/wav' }, body: { text, voice_id: voice, model, language: isBn(text) ? 'bn' : 'en', speed, sample_rate: 24000, output_format: 'wav' }, get: raw }) },
    inworld: { n: 'Inworld AI', cost: 'ask', bn: 1, site: 'https://platform.inworld.ai', sp: [0.5, 1.5], models: ['inworld-tts-2', 'inworld-tts-2-flash'], voices: () => [['Ashley', 'Ashley', 'f'], ['Dennis', 'Dennis', 'm'], ['Alex', 'Alex', 'm']],
      note: ['বাংলাদেশি বাংলা (bn-BD) বলে। key টা Base64 আকারে যেমন দেয় তেমনই বসান।', 'Speaks Bangladeshi Bangla (bn-BD). Paste the Base64 key exactly as given.'],
      load: async (s) => ((await ask('https://api.inworld.ai/tts/v1/voices', { Authorization: 'Basic ' + s.key })).voices || []).map((v) => [v.voiceId, v.displayName || v.voiceId, /\bfemale\b/i.test((v.tags || []).join(' ')) ? 'f' : /\bmale\b/i.test((v.tags || []).join(' ')) ? 'm' : '']),
      say: ({ text, voice, model, speed, s }) => ({ url: 'https://api.inworld.ai/tts/v1/voice', head: { ...J, Authorization: 'Basic ' + s.key }, body: { text, voiceId: voice, modelId: model, language: isBn(text) ? 'bn-BD' : 'en-US', audioConfig: { audioEncoding: 'MP3', ...(speed !== 1 && { speakingRate: speed }) } }, get: async (r) => sound(b64(need((await r.json()).audioContent)), 'audio/mpeg') }) },
    camb: { n: 'CAMB.AI (MARS)', cost: 'ask', bn: 1, site: 'https://studio.camb.ai', models: ['mars-8.1-pro', 'mars-8.1-flash', 'mars-x-instruct'], voices: () => [['147320', '147320', '']],
      note: ['বাংলাদেশি বাংলা (bn-BD) বলে।', 'Speaks Bangladeshi Bangla (bn-BD).'],
      load: async (s) => { const j = await ask('https://client.camb.ai/apis/list-voices', { 'x-api-key': s.key }); return (Array.isArray(j) ? j : j.voices || []).map((v) => [String(v.id), v.voice_name || String(v.id), sexOf(v.gender)]); },
      say: ({ text, voice, model, s }) => ({ url: 'https://client.camb.ai/apis/tts-stream', head: { ...J, 'x-api-key': s.key }, body: { text, voice_id: +voice, language: isBn(text) ? 'bn-bd' : 'en-us', speech_model: model, output_configuration: { format: 'wav' } }, get: raw }) },
    xai: { n: 'xAI Grok', cost: 'paid', bn: 1, site: 'https://console.x.ai', sp: [0.7, 1.5], models: ['grok-tts'], voices: () => [['eve', 'Eve', 'f'], ['ara', 'Ara', 'f'], ['leo', 'Leo', 'm'], ['rex', 'Rex', 'm'], ['sal', 'Sal', 'm']],
      say: ({ text, voice, speed, s }) => ({ url: 'https://api.x.ai/v1/tts', head: bearer(s), body: { text, voice_id: voice, language: isBn(text) ? 'bn' : 'en', ...(speed !== 1 && { speed }) }, get: raw }) },
    openrouter: { n: 'OpenRouter', cost: 'free', bn: 2, site: 'https://openrouter.ai/settings/keys', models: ['google/gemini-3.8-flash-lite-tts', 'google/gemini-3.8-flash-tts', 'elevenlabs/eleven-v4', 'elevenlabs/eleven-v3', 'speechify/simba-3.5', 'x-ai/grok-voice-tts-1.0', 'fish-audio/s3-pro:free'], voices: (m) => (/gemini/.test(m) ? list(GF, GM) : /eleven/.test(m) ? [['sarah', 'Sarah', 'f'], ['alice', 'Alice', 'f'], ['george', 'George', 'm'], ['adam', 'Adam', 'm']] : /simba/.test(m) ? [['tiyasha', 'Tiyasha', 'f'], ['ritwik', 'Ritwik', 'm']] : /grok/.test(m) ? P.xai.voices() : []),
      note: ['এক key দিয়ে অনেক কোম্পানির মডেল। বাংলার জন্য Gemini বা ElevenLabs এর মডেল নিন। নামের শেষে :free থাকলে সেটা বিনামূল্যের।', 'One key for many companies. For Bangla pick a Gemini or ElevenLabs model. Names ending in :free cost nothing.'], say: openai('https://openrouter.ai/api/v1/audio/speech') },
    fish: { n: 'Fish Audio', cost: 'free', bn: 2, site: 'https://fish.audio/app/api-keys', sp: [0.5, 2], models: ['s3-pro-free', 's3-pro', 's2.1-pro-free', 's2.1-pro'], voices: () => [],
      load: async (s) => ((await ask('https://api.fish.audio/model?language=bn&sort_by=score&page_size=60', { Authorization: 'Bearer ' + s.key })).items || []).map((v) => [v._id, v.title, /\bfemale\b/i.test((v.tags || []).join(' ')) ? 'f' : /\bmale\b/i.test((v.tags || []).join(' ')) ? 'm' : '']),
      note: ['কণ্ঠগুলো সাধারণ মানুষের আপলোড করা; পরিচিত কারও গলার নকল ব্যবহার করবেন না।', 'Voices are uploaded by users; do not use copies of real people.'],
      say: ({ text, voice, model, speed, s }) => ({ url: 'https://api.fish.audio/v1/tts', head: { ...bearer(s), model }, body: { text, reference_id: voice, format: 'mp3', ...(speed !== 1 && { prosody: { speed } }) }, get: raw }) },
    openai: { n: 'OpenAI', cost: 'paid', bn: 2, site: 'https://platform.openai.com/api-keys', sp: [0.25, 4], models: ['gpt-4o-mini-tts', 'tts-1-hd', 'tts-1'], voices: () => list(words('coral nova sage shimmer'), words('ash echo onyx')),
      note: ['OpenAI জানিয়েছে এই মডেলগুলো ৬ জানুয়ারি ২০২৭ এ বন্ধ হবে। কণ্ঠগুলো মূলত ইংরেজির জন্য তৈরি।', 'OpenAI says these models shut down on 6 January 2027. The voices are optimized for English.'], say: openai('https://api.openai.com/v1/audio/speech') },
    minimax: { n: 'MiniMax (Speech)', cost: 'paid', bn: 0, site: 'https://platform.minimax.io', sp: [0.5, 2], models: ['speech-2.8-hd', 'speech-2.8-turbo'], voices: () => [['English_radiant_girl', 'Radiant girl', 'f'], ['English_compelling_lady1', 'Compelling lady', 'f'], ['English_expressive_narrator', 'Narrator', 'm'], ['English_magnetic_voiced_man', 'Magnetic man', 'm']],
      say: ({ text, voice, model, speed, s }) => ({ url: 'https://api.minimax.io/v1/t2a_v2', head: bearer(s), body: { model, text, stream: false, output_format: 'hex', language_boost: 'auto', voice_setting: { voice_id: voice, speed, vol: 1, pitch: 0 }, audio_setting: { sample_rate: 32000, bitrate: 128000, format: 'mp3', channel: 1 } }, get: async (r) => { const j = await r.json(), b = j.base_resp || {}; if (b.status_code) throw fail([1004, 2049].includes(b.status_code) ? 401 : [1002, 1008].includes(b.status_code) ? 429 : 400, b.status_msg); return sound(hex(need((j.data || {}).audio)), 'audio/mpeg'); } }) },
    deepgram: { n: 'Deepgram (Aura)', cost: 'ask', bn: 0, site: 'https://console.deepgram.com', models: ['aura-2'], voices: () => [['aura-2-thalia-en', 'Thalia', 'f'], ['aura-2-apollo-en', 'Apollo', 'm']],
      say: ({ text, voice, s }) => ({ url: 'https://api.deepgram.com/v1/speak?model=' + enc(voice), head: { ...J, Authorization: 'Token ' + s.key }, body: { text }, get: raw }) },
    groq: { n: 'Groq (Orpheus)', cost: 'ask', bn: 0, site: 'https://console.groq.com/keys', models: ['canopylabs/orpheus-v1-english'], voices: () => [['hannah', 'Hannah', 'f'], ['troy', 'Troy', 'm'], ['austin', 'Austin', 'm']],
      say: ({ text, voice, model, s }) => ({ url: 'https://api.groq.com/openai/v1/audio/speech', head: bearer(s), body: { model, input: text, voice, response_format: 'wav' }, get: raw }) },
    custom: { n: ['অন্য যেকোনো (OpenAI ধাঁচের API)', 'Any other (OpenAI-style API)'], cost: 'ask', bn: 2, site: '', models: ['tts-1'], voices: () => [], url: 'http://localhost:8880/v1/audio/speech',
      note: ['তালিকায় নেই এমন সেবা, বা নিজের কম্পিউটারে চালানো TTS। ঠিকানা, মডেল আর কণ্ঠের নাম তাদের কাগজ দেখে লিখুন। key ওই ঠিকানাতেই যাবে, তাই অচেনা ঠিকানা দেবেন না।', 'For a service not listed, or a TTS on your own computer. The key is sent to this address, so only use one you trust.'], say: (o) => ({ ...openai(o.s.url)(o) }) },
  };
  V.providers = P; V.costNames = { free: ['ফ্রি কোটা আছে', 'Free quota'], paid: ['টাকা লাগে', 'Paid'], ask: ['দাম সাইটে দেখুন', 'See site for price'] };
  function esc(t) { return String(t).replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`); }

  /* ---------- সেটিং ---------- */
  const KEY = 'b3_tts'; let S = { on: 'piper', p: {} };
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.p) S = j; else { const k = localStorage.getItem('b3_gemini_key'); if (k) { S.p.gemini = { key: k, model: localStorage.getItem('b3_gemini_model') || '' }; if (localStorage.getItem('b3_gemini_enabled') === '1') S.on = 'gemini'; } } } catch (_) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); ['key', 'model', 'voice', 'enabled'].forEach((k) => localStorage.removeItem('b3_gemini_' + k)); return true; } catch (_) { return false; } }; // আগের Gemini ঘরগুলো এখানে উঠে আসে
  if (S.p.gemini && localStorage.getItem('b3_gemini_key')) save();
  V.set = (id, o) => { S.p[id] = { ...S.p[id], ...o }; return save(); };
  V.get = (id) => { const p = P[id], s = S.p[id] || {}; return { ...s, key: s.key || '', model: s.model || p.models[0], region: s.region || p.region, url: s.url || p.url }; };
  V.ready = (id) => id === 'piper' || (!!P[id] && (P[id].local ? P[id].ready() : P[id].gateway ? !!(B3.ai && B3.ai.paired) : !!V.get(id).key || (id === 'custom' && !!(S.p.custom || {}).url)));
  V.use = (id) => { S.on = id; save(); };
  V.active = () => (V.ready(S.on) ? S.on : 'piper');
  V.forget = (id) => { delete S.p[id]; if (S.on === id) S.on = 'piper'; save(); };
  // অ্যাকাউন্ট থেকে আনা কণ্ঠ থাকলে সেগুলো, নইলে জানা তালিকা; নিজে লেখা কণ্ঠের id ও থাকে
  V.voicesOf = (id) => { const s = V.get(id), a = s.list && s.list.length ? s.list : P[id].voices(s.model); return s.mine && !a.some((v) => v[0] === s.mine) ? [[s.mine, s.mine, ''], ...a] : a; };
  V.loadVoices = async (id) => { const a = await P[id].load(V.get(id)); V.set(id, { list: a.slice(0, 300) }); return a.length; };
  // চরিত্রের জন্য কণ্ঠ: সংলাপে বাছা > ভাগে বাছা নারী/পুরুষ কণ্ঠ > চরিত্র অনুযায়ী, সব দৃশ্যে একই
  V.voiceFor = (id, p, pick) => {
    const s = V.get(id), a = V.voicesOf(id); if (pick && (a.some((v) => v[0] === pick))) return pick; if (P[id].pick) return P[id].pick(p);
    const g = V.isWoman(p) ? 'f' : 'm', own = s[g] && a.some((v) => v[0] === s[g]) && s[g]; if (own) return own; if (s.mine) return s.mine;
    const same = a.filter((v) => v[2] === g), L = same.length ? same : a; return L.length ? L[Math.floor(B3.charSeed(p) * 9973) % L.length][0] : '';
  };

  /* ---------- অনুরোধ ও ভুলের খবর ---------- */
  function fail(status, msg = '') { const e = new Error(msg || 'http ' + status), m = String(msg); e.status = status; e.kind = status === 429 || status === 402 || /quota|credit|balance|insufficient/i.test(m) ? 'quota' : status === 401 || status === 403 || /api.?key|unauthori|authenticat/i.test(m) ? 'key' : 'other'; return e; }
  const call = async (url, o) => {
    let r; try { r = await fetch(url, { ...o, referrerPolicy: 'no-referrer', credentials: 'omit' }); } catch (_) { const e = new Error('network'); e.kind = 'net'; throw e; } if (r.ok) return r;
    let m = '', day = false; try { const t = await r.text(); day = /per.?day|daily/i.test(t); try { const q = JSON.parse(t), j = (Array.isArray(q) ? q[0] : q) || {}, x = j.error || j.detail || j.message || j.errorMessage || j; m = typeof x === 'string' ? x : x.message || x.msg || x.status || JSON.stringify(x); } catch (_) { m = t.replace(/<[^>]*>/g, ' '); } } catch (_) { } const e = fail(r.status, m.trim().slice(0, 200)); e.wait = +r.headers.get('retry-after') || 0; e.day = day; throw e;
  };
  V.call = call; // গল্পের AI (story/ai.js) ও একই ভুল-চেনা পথ নেয়
  async function ask(url, headers) { return (await call(url, { headers })).json(); }
  const nap = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
  V.speakWith = async (id, text, { voice, speed = 1, progress, emo } = {}) => {
    if (P[id].local) return P[id].speak(text, { voice, progress, emo }); // indic.js
    if (P[id].gateway) return V.speakGate(text, { voice, speed, progress }); // ai/voice.js
    const p = P[id], s = V.get(id); if (!voice) { const e = new Error('no voice'); e.kind = 'voice'; throw e; } progress && progress('say', 0.3);
    let q; try { q = p.say({ text: String(text), voice, model: s.model, speed: p.sp ? B3.clamp(speed, ...p.sp) : 1, s }); new URL(q.url); new Headers(q.head); } catch (_) { const e = new Error('bad settings'); e.kind = 'set'; throw e; }
    for (let i = 0; ; i++) try {
      const blob = await q.get(await call(q.url, { method: 'POST', headers: q.head, body: typeof q.body === 'string' ? q.body : JSON.stringify(q.body) })); if (!blob.size) throw new Error('empty'); progress && progress('say', 1); return { blob, dur: 3, said: [text] };
    } catch (e) { if (s.key) e.message = String(e.message).split(s.key).join('***'); if (e.status !== 429 || i > 1 || e.wait > 60 || e.day) throw e; progress && progress('wait', 0); await nap(e.wait || 8 * (i + 1)); } // মিনিটে কয়টা বলা যায় তার সীমা থাকলে একটু থেমে আবার
  };
  V.errText = (e, id) => { if (e.pair) return e.pair; const n = P[id] ? B3.T(P[id].n) : ''; const M = { key: [`${n}: key ঠিক নেই, বা এই key তে কণ্ঠ বানানোর অনুমতি নেই`, `${n}: the key is wrong or not allowed to make voices`], quota: [`${n}: ফ্রি কোটা বা টাকা শেষ, অথবা একটু অপেক্ষা করতে হবে`, `${n}: out of quota or credit, or wait a little`], net: [`${n}: যোগাযোগ করা গেল না। ইন্টারনেট দেখুন (বা ওরা ব্রাউজার থেকে ব্যবহার আটকেছে)`, `${n}: could not connect. Check the internet, or they block browser use`], voice: [`${n}: আগে "গান ও শব্দ" এ কণ্ঠের তালিকা আনুন বা কণ্ঠের id লিখুন`, `${n}: first load voices or enter a voice id in the Sound panel`], set: [`${n}: সেটিং ঠিক নেই (ঠিকানা, region বা key)`, `${n}: settings look wrong (address, region or key)`] }; return M[e.kind] || (n ? [`${n}: ${e.message}`, `${n}: ${e.message}`] : null); };
})(window.B3);
