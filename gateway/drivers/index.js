/* drivers/: একেক ধরনের কথা বলার নিয়ম। নতুন ধরন = এই folder এ একটা নতুন ফাইল; আর কোথাও কিছু বদলাতে হয় না।
   ফাইলের নাম = manifest এর protocol। দেয়: {
     tasks: [...],  op: true হলে manifest এর operations লাগে,
     make({ op, vars, json }) -> { path, method, body, headers },   json: 'schema' | 'object' | 'none'
     read({ op, res, json() }) -> { text } বা { audio, mime } }
   key বা ঠিকানা driver এর হাতে যায় না। উত্তর ঠিক না হলে throw Object.assign(new Error(), { code: 'shape' }) */
'use strict';
const fs = require('fs'), path = require('path');
module.exports = Object.fromEntries(fs.readdirSync(__dirname).filter((f) => /^[a-z0-9-]+\.js$/.test(f) && f !== 'index.js').map((f) => [f.slice(0, -3), require(path.join(__dirname, f))]));
