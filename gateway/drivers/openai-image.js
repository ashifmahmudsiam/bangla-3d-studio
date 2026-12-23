// OpenAI ধরনের /images/generations, উত্তর base64 এ
'use strict';
module.exports = {
  tasks: ['image.make'],
  make: ({ vars: v }) => ({ path: '/images/generations', body: { model: v.model, prompt: v.text, n: 1, size: `${v.width}x${v.height}`, response_format: 'b64_json' } }),
  read: ({ json }) => { const d = (json().data || [])[0]; if (!d || typeof d.b64_json !== 'string') throw Object.assign(new Error('shape'), { code: 'shape' }); return { file: Buffer.from(d.b64_json, 'base64') }; }
};
