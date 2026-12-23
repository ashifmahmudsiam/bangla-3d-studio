// B3 Gateway চালানো: npm run gateway (বা node gateway/start.js)। স্টুডিও আর gateway একসাথে খোলে। বন্ধ: Ctrl+C
// ইচ্ছা হলে: B3_PORT (ডিফল্ট 5173), B3_DATA (কোথায় জমা থাকবে), B3_MASTER_KEY, --no-open (browser নিজে খুলবে না)
'use strict';
const [a, b] = process.versions.node.split('.').map(Number);
if (a < 22 || (a === 22 && b < 13)) { console.error('Node.js 22.13 বা নতুন লাগবে, আছে ' + process.versions.node + '। https://nodejs.org থেকে নামান। / Node.js 22.13+ is required.'); process.exit(1); }
const path = require('path'), os = require('os'), { spawn } = require('child_process'), { create } = require('./server');
const port = +(process.env.B3_PORT || 5173), dir = path.resolve(process.env.B3_DATA || path.join(os.homedir(), '.bangla-3d-gateway'));
const HELP = {
  EADDRINUSE: `port ${port} এ আগে থেকেই কিছু চলছে। আগের serve.js বা gateway এর জানালা বন্ধ করে আবার চালান। / Port ${port} is in use.`,
  master_missing: `master.key পাওয়া যাচ্ছে না: ${dir}\nএটা ছাড়া জমানো API key খোলা যায় না। backup থেকে ফাইলটা ওখানে ফিরিয়ে দিন। কিছু মোছা হয়নি।`,
  master_wrong: `master.key এই database এর সাথে মেলে না: ${dir}\nঠিক ফাইলটা ফিরিয়ে দিন। কিছু মোছা হয়নি।`, master_bad: `master.key বা B3_MASTER_KEY নষ্ট বা ভুল: ${dir}\nকিছু মোছা হয়নি।`,
  db_busy: 'Gateway আগে থেকেই চলছে। আগের জানালাটাই ব্যবহার করুন, বা সেটা বন্ধ করে আবার চালান। / The gateway is already running.',
  db_newer: 'এই database নতুন version এর gateway দিয়ে বানানো। আগে git pull করে নতুন কোড নিন। কিছু বদলানো হয়নি।'
};
(async () => {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('B3_PORT ঠিক নেই'); const g = create({ dir, masterKey: process.env.B3_MASTER_KEY });
  try { await g.listen(port); } catch (e) { await g.close(); throw e; }
  const link = `http://localhost:${port}/b3/open/${g.auth.localCode()}`;
  console.log(`\nবাংলা 3D স্টুডিও + AI Gateway চলছে: http://localhost:${port}\nজমা থাকে: ${dir}\n\nএই জানালা খোলা রাখুন। বন্ধ করতে Ctrl+C\n`);
  if (process.argv.includes('--no-open')) console.log('প্রথমবার এই ঠিকানা দিয়ে খুলুন (একবার, ৩ মিনিটের মধ্যে):\n' + link + '\n');
  else { const [c, ...x] = process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', link] : process.platform === 'darwin' ? ['open', link] : ['xdg-open', link]; spawn(c, x, { stdio: 'ignore', detached: true }).on('error', () => console.log('Browser নিজে খুলল না। এই ঠিকানা খুলুন:\n' + link)).unref(); }
  let off = false; const stop = async () => { if (off) return; off = true; await g.close(); process.exit(0); }; process.on('SIGINT', stop); process.on('SIGTERM', stop);
})().catch((e) => { console.error('\nচালু হলো না। ' + (HELP[e.code] || e.message)); process.exit(1); });
