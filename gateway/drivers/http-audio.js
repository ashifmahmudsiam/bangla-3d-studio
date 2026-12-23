// যে কোনো API যা কণ্ঠ ফেরত দেয়: সরাসরি শব্দের ফাইল (binary), বা JSON এর ভেতরে base64
'use strict';
const T = require('../template'), J = require('./http-json');
module.exports = {
  tasks: ['voice.line'], op: true, make: J.make,
  read: ({ op, res, json }) => {
    if (op.result.type === 'binary') return { audio: res.body, mime: op.result.mime || String(res.headers['content-type'] || '').split(';')[0].trim() };
    const v = T.pick(json(), op.result.path); if (typeof v !== 'string' || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(v.replace(/\s+/g, ''))) throw Object.assign(new Error('shape'), { code: 'shape' }); return { audio: Buffer.from(v, 'base64'), mime: op.result.mime };
  }
};
