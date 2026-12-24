// Google Gemini, Interactions API। দেখা: ২৪ ডিসেম্বর ২০২৬, https://aistudio.google.com/api-reference/interactions-api
// store: false = Google এ কথোপকথন জমা থাকে না (ফ্রি account এর লেখা Google তবু নিজের পণ্যের উন্নতিতে ব্যবহার করতে পারে)
'use strict';
const bad = () => Object.assign(new Error('shape'), { code: 'shape' });
// সাধারণত পুরো WAV আসে; কাঁচা PCM (audio/l16) এলে সামনে WAV এর মাথা বসাতে হয়, নইলে browser চেনে না
const sound = (b, mime = '') => {
  if (b.subarray(0, 4).toString('latin1') === 'RIFF') return { audio: b, mime: 'audio/wav' }; if (mime && !/pcm|l16/i.test(mime)) return { audio: b, mime: mime.split(';')[0].trim() }; if (b.length < 16) throw bad();
  const r = +(/rate=(\d+)/.exec(mime) || [0, 24000])[1], h = Buffer.alloc(44), d = b.subarray(0, b.length & ~1); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(r, 24); h.writeUInt32LE(r * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); return { audio: Buffer.concat([h, d]), mime: 'audio/wav' };
};
module.exports = {
  tasks: ['story.plan', 'voice.line', 'speech.text'],
  make: ({ vars: v, json }) => (v.audio ? { path: '/interactions', body: { model: v.model, store: false, input: [{ type: 'text', text: v.text }, { type: 'audio', data: v.audio.data, mime_type: v.audio.mime }], ...(json === 'schema' && { response_format: { type: 'text', mime_type: 'application/json', schema: v.schema } }) } } : v.voice !== undefined ? { path: '/interactions', body: { model: v.model, store: false, input: [{ type: 'user_input', content: [{ type: 'text', text: v.text }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: v.voice }] } } } : { path: '/interactions', body: { model: v.model, store: false, ...(v.maxOutput && { generation_config: { max_output_tokens: v.maxOutput } }), ...(v.system && { system_instruction: v.system }), input: v.text, ...(v.schema && json === 'schema' && { response_format: { type: 'text', mime_type: 'application/json', schema: v.schema } }) } }),
  read: ({ json }) => {
    const j = json(), all = (Array.isArray(j.steps) ? j.steps : []).filter((s) => s && s.type === 'model_output').flatMap((s) => s.content || []), a = all.filter((c) => c && c.type === 'audio' && typeof c.data === 'string' && c.data).pop();
    if (a && !(j.status && j.status !== 'completed')) return sound(Buffer.from(a.data, 'base64'), a.mime_type);
    const text = all.filter((c) => c && c.type === 'text').map((c) => c.text).join(''); if ((j.status && j.status !== 'completed') || !text) throw bad(); return { text };
  }
};
