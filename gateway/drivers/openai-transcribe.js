// OpenAI ধরনের /audio/transcriptions (multipart): Groq সহ অনেকে। দেখা: ২৪ ডিসেম্বর ২০২৬, https://console.groq.com/docs/speech-to-text
'use strict';
const crypto = require('crypto');
module.exports = {
  tasks: ['speech.text'],
  make: ({ vars: v }) => {
    const b = '----b3' + crypto.randomBytes(12).toString('hex'), field = (n, x) => `--${b}\r\nContent-Disposition: form-data; name="${n}"\r\n\r\n${x}\r\n`;
    return { path: '/audio/transcriptions', headers: { 'Content-Type': 'multipart/form-data; boundary=' + b }, body: Buffer.concat([Buffer.from(field('model', v.model) + field('language', v.lang) + field('response_format', 'verbose_json') + field('timestamp_granularities[]', 'segment') + `--${b}\r\nContent-Disposition: form-data; name="file"; filename="speech.wav"\r\nContent-Type: audio/wav\r\n\r\n`), Buffer.from(v.audio.data, 'base64'), Buffer.from(`\r\n--${b}--\r\n`)]) };
  },
  read: ({ json }) => { const j = json(); if (typeof j.text !== 'string') throw Object.assign(new Error('shape'), { code: 'shape' }); return { heard: { text: j.text, parts: (Array.isArray(j.segments) ? j.segments : []).map((s) => s && { start: s.start, end: s.end, text: s.text }) } }; }
};
