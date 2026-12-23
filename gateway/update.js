// নতুন version আনা: npm run update। আপনার নিজের বদল থাকলে git নিজে থামে, কিছু মোছে না। database এর বদলের আগে gateway নিজে কপি রাখে
'use strict';
const { spawnSync } = require('child_process'), path = require('path'), root = path.join(__dirname, '..'), git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });
const v = git('--version'); if (v.error) { console.error('git লাগবে: https://git-scm.com / git is required.'); process.exit(1); }
const b = git('rev-parse', '--abbrev-ref', 'HEAD').stdout.trim(); if (b !== 'main') { console.error(`এখন "${b}" branch এ আছেন, main এ নয়। তাই কিছু বদলানো হয়নি।`); process.exit(1); }
const was = git('rev-parse', 'HEAD').stdout.trim(), r = git('pull', '--ff-only', 'origin', 'main'), is = git('rev-parse', 'HEAD').stdout.trim();
if (r.status) { console.error('নতুন version আনা গেল না, আগেরটাই আছে। কারণ:\n' + (r.stderr || r.stdout).trim()); process.exit(1); }
console.log(was === is ? 'আগে থেকেই সবচেয়ে নতুন version আছে।' : 'নতুন version এসেছে। Gateway চললে সেটা বন্ধ করে আবার চালান।');
