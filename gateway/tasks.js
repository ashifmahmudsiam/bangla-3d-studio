/* tasks.js: স্টুডিও যে কাজগুলো চাইতে পারে। input যাচাই, উত্তর যাচাই, আর কোনটায় অন্য provider এ যাওয়া চলে।
   swap: false = মাঝপথে অন্য কেউ নয় (চরিত্রের গলা বদলে যাবে)। media: true = পাঠানোর পরে উত্তর না এলে আবার পাঠানো নয় */
'use strict';
const oops = (code) => Object.assign(new Error(code), { code }), AUDIO = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/ogg', 'audio/webm', 'audio/flac', 'audio/aac', 'audio/mp4'];
const text = (v, max, need) => { if (v === undefined && !need) return ''; if (typeof v !== 'string' || (need && !v.trim())) throw oops('bad_input'); if (v.length > max) throw oops('too_big'); return v; };
const PIC = ['image/png', 'image/jpeg', 'image/webp'], is = (b, mime) => (mime === 'image/png' ? b.subarray(0, 8).toString('latin1') === '\x89PNG\r\n\x1a\n' : mime === 'image/jpeg' ? b[0] === 0xff && b[1] === 0xd8 : b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'), kind = (b) => PIC.find((m) => is(b, m));
const only = (o, keys) => { if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).some((k) => !keys.includes(k))) throw oops('bad_input'); };
const lang = (v) => { if (v === undefined) return 'bn'; if (typeof v !== 'string' || !/^[a-z]{2,3}$/.test(v)) throw oops('bad_input'); return v; };

// JSON ছাঁচের যেটুকু স্টুডিও ব্যবহার করে। বাইরের ঘরগুলো থাকতেই হয়, ভেতরের ছোট ঘর বাদ পড়লে চলে। গল্পের আসল যাচাই স্টুডিওর S.fromAI তে
const fits = (v, s, deep = 0) => {
  if (!s || typeof s !== 'object' || deep > 20 || (deep && v === null)) return true; if (Array.isArray(s.enum) && !s.enum.includes(v)) return false;
  if (s.type === 'object') return !!v && typeof v === 'object' && !Array.isArray(v) && (Array.isArray(s.required) ? s.required : []).every((k) => deep > 0 || Object.hasOwn(v, k)) && Object.entries(s.properties || {}).every(([k, q]) => !Object.hasOwn(v, k) || fits(v[k], q, deep + 1));
  if (s.type === 'array') return Array.isArray(v) && v.every((x) => fits(x, s.items, deep + 1)); return !['string', 'number', 'boolean'].includes(s.type) || typeof v === s.type;
};
// ছোট model আগে-পরে কথা জুড়ে দেয়, তাই প্রথম { থেকে শেষ } পর্যন্ত
const parse = (t) => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); try { return JSON.parse(t.slice(a, b + 1)); } catch (_) { throw oops('shape'); } };

module.exports = {
  'story.plan': {
    swap: true, media: false, timeout: 150000, total: 300000,
    input: (i) => { only(i, ['text', 'system', 'schema', 'lang']); if (i.schema !== undefined && (!i.schema || i.schema.type !== 'object')) throw oops('bad_input'); return { text: text(i.text, 200000, true), system: text(i.system, 200000), schema: i.schema, lang: lang(i.lang) }; },
    size: (i) => i.text.length + i.system.length + (i.schema ? JSON.stringify(i.schema).length : 0),
    output: (r, i) => { if (typeof r.text !== 'string') throw oops('shape'); if (!i.schema) return { text: r.text }; const j = parse(r.text); if (!fits(j, i.schema)) throw oops('shape'); return { text: JSON.stringify(j) }; },
    sample: () => ({ text: 'Return {"ok":"yes"}', system: 'Answer with JSON only.', schema: { type: 'object', properties: { ok: { type: 'string' } }, required: ['ok'] }, lang: 'bn' })
  },
  'voice.line': {
    swap: false, media: true, timeout: 60000, total: 120000,
    input: (i) => { only(i, ['text', 'voice', 'lang', 'speed']); if (i.speed !== undefined && !(typeof i.speed === 'number' && i.speed >= 0.25 && i.speed <= 4)) throw oops('bad_input'); return { text: text(i.text, 5000, true), voice: text(i.voice, 200, true), lang: lang(i.lang), speed: i.speed }; },
    size: (i) => i.text.length,
    output: (r) => { const mime = String(r.mime || '').toLowerCase(); if (!Buffer.isBuffer(r.audio) || r.audio.length < 16 || !AUDIO.includes(mime)) throw oops('shape'); return { audio: r.audio, mime }; },
    sample: (voice) => ({ text: 'নমস্কার', voice, lang: 'bn', speed: undefined })
  },
  // ছবি বানানো
  'image.make': {
    swap: false, media: true, lang: 'en', timeout: 120000, total: 300000, // lang: তালিকায় প্রস্তুত দেখানোর ভাষা; ছবির বেশির ভাগ AI শুধু ইংরেজি বোঝে
    input: (i) => { only(i, ['text', 'width', 'height', 'lang']); const side = (v) => { if (v === undefined) return 1024; if (!Number.isInteger(v) || v < 256 || v > 2048) throw oops('bad_input'); return v; }; return { text: text(i.text, 4000, true), width: side(i.width), height: side(i.height), lang: lang(i.lang) }; },
    size: (i) => i.text.length, output: (r) => { const mime = Buffer.isBuffer(r.file) && kind(r.file); if (!mime) throw oops('shape'); return { file: r.file, mime }; }, sample: () => ({ text: 'a small red kite on a white background', width: 512, height: 512, lang: 'en' })
  },
  // ছবি থেকে 3D: images = PNG/JPG/WebP এর base64, সামনে থেকে শুরু করে ১-৪ দিক; person = হাড়ও চাই
  'model3d.make': {
    swap: false, media: true, lang: 'en', timeout: 120000, total: 1500000, long: true,
    input: (i) => { only(i, ['images', 'person']); if (!Array.isArray(i.images) || !i.images.length || i.images.length > 4) throw oops('bad_input'); const L = i.images.map((s) => { if (typeof s !== 'string' || s.length > 6e6 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) throw oops('bad_input'); const mime = kind(Buffer.from(s.slice(0, 64), 'base64')); if (!mime) throw oops('bad_input'); return { mime, data: s }; }); return { pics: L, person: !!i.person, lang: 'en' }; },
    size: () => 0, count: (i) => i.pics.length, output: (r) => { if (!Buffer.isBuffer(r.file) || r.file.length < 20 || r.file.subarray(0, 4).toString('latin1') !== 'glTF' || r.file.readUInt32LE(8) > r.file.length) throw oops('shape'); return { file: r.file, mime: 'model/gltf-binary' }; }, sample: () => ({ images: [require('./sample-pic')], person: false })
  }
};
for (const [k, v] of Object.entries({ AUDIO, PIC })) Object.defineProperty(module.exports, k, { value: v, enumerable: false });
