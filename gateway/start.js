// B3 Gateway চালানো: npm run gateway (বা node gateway/start.js)। স্টুডিও আর gateway একসাথে খোলে। বন্ধ: Ctrl+C
// ইচ্ছা হলে: B3_PORT (ডিফল্ট 5173), B3_DATA (কোথায় জমা থাকবে), B3_MASTER_KEY, --no-open (browser নিজে খুলবে না)
// Backup ফেরানো: node gateway/start.js --restore <ফাইল>। Remote (deploy/README.md): B3_PUBLIC_URL, B3_TLS_CERT, B3_TLS_KEY, B3_HOST, আর একবার --set-password
'use strict';
const [a, b] = process.versions.node.split('.').map(Number);
if (a < 22 || (a === 22 && b < 13)) { console.error('Node.js 22.13 বা নতুন লাগবে, আছে ' + process.versions.node + '। https://nodejs.org থেকে নামান। / Node.js 22.13+ is required.'); process.exit(1); }
const path = require('path'), fs = require('fs'), Backup = require('./backup'), os = require('os'), { spawn } = require('child_process'), { create } = require('./server');
const port = +(process.env.B3_PORT || 5173), dir = path.resolve(process.env.B3_DATA || path.join(os.homedir(), '.bangla-3d-gateway'));
const HELP = {
  EADDRINUSE: `port ${port} এ আগে থেকেই কিছু চলছে। আগের serve.js বা gateway এর জানালা বন্ধ করে আবার চালান। / Port ${port} is in use.`,
  master_missing: `master.key পাওয়া যাচ্ছে না: ${dir}\nএটা ছাড়া জমানো API key খোলা যায় না। backup থেকে ফাইলটা ওখানে ফিরিয়ে দিন। কিছু মোছা হয়নি।`,
  master_wrong: `master.key এই database এর সাথে মেলে না: ${dir}\nঠিক ফাইলটা ফিরিয়ে দিন। কিছু মোছা হয়নি।`, master_bad: `master.key বা B3_MASTER_KEY নষ্ট বা ভুল: ${dir}\nকিছু মোছা হয়নি।`,
  db_busy: 'Gateway আগে থেকেই চলছে। আগের জানালাটাই ব্যবহার করুন, বা সেটা বন্ধ করে আবার চালান। / The gateway is already running.',
  no_password: 'Remote এ চালাতে আগে password দিন: node gateway/start.js --set-password', weak_password: 'Password কমপক্ষে ১২ অক্ষরের হতে হবে। / At least 12 characters.', bad_public: 'B3_PUBLIC_URL এমন হবে: https://studio.example.com। B3_TLS_CERT আর B3_TLS_KEY দিলে দুটোই দিতে হবে।', public_host: 'HTTPS ছাড়া বাইরের ঠিকানায় চালানো যায় না। gateway/deploy/README.md দেখুন। / Refusing to listen publicly without HTTPS.',
  no_backup: 'Backup ফাইলটা পাওয়া গেল না।', bad_backup: 'ফাইলটা gateway এর ঠিক backup নয়, বা নষ্ট। কিছু বদলানো হয়নি।',
  db_newer: 'এই database নতুন version এর gateway দিয়ে বানানো। আগে git pull করে নতুন কোড নিন। কিছু বদলানো হয়নি।'
};
// লেখার সময় পর্দায় দেখা যায় না; অন্য প্রোগ্রাম থেকে দিলে stdin এর প্রথম লাইন
const secret = (label) => new Promise((ok) => { const i = process.stdin; let s = ''; if (i.isTTY) { process.stdout.write(label); i.setRawMode(true); } i.setEncoding('utf8'); const end = () => { i.removeListener('data', on); if (i.isTTY) { i.setRawMode(false); process.stdout.write('\n'); } i.pause(); ok(s); }, on = (d) => { for (const c of d) { if (c === '\r' || c === '\n') return end(); if (c === '\u0003') process.exit(1); if (c === '\u007f' || c === '\b') s = [...s].slice(0, -1).join(''); else s += c; } }; i.on('data', on); i.once('end', end); i.resume(); });
(async () => {
  const argv = process.argv.slice(2), env = process.env, cut = argv.indexOf('--restore');
  if (cut >= 0) { const r = Backup.restore(dir, argv[cut + 1] || '', env.B3_MASTER_KEY); console.log('Backup ফেরানো হয়েছে। Free Mode এ শুরু হবে, ওয়েবসাইটগুলো আবার জোড়া দিতে হবে।' + (r.kept ? '\nআগেরটা রাখা আছে: ' + r.kept : '')); return; }
  if (argv.includes('--set-password')) { const g = create({ dir, masterKey: env.B3_MASTER_KEY }); try { const p = await secret('নতুন password (কমপক্ষে ১২ অক্ষর): '); if (process.stdin.isTTY && p !== await secret('আবার লিখুন: ')) throw new Error('দুবার এক হয়নি, কিছু বদলানো হয়নি।'); await g.password.set(p); console.log('Password রাখা হয়েছে। আগের সব login বাতিল।'); } finally { await g.close(); } return; }
  const remote = env.B3_PUBLIC_URL ? { url: env.B3_PUBLIC_URL, ...(env.B3_TLS_CERT && { cert: fs.readFileSync(env.B3_TLS_CERT) }), ...(env.B3_TLS_KEY && { key: fs.readFileSync(env.B3_TLS_KEY) }) } : undefined;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('B3_PORT ঠিক নেই'); const g = create({ dir, masterKey: env.B3_MASTER_KEY, remote });
  try { await g.listen(port, env.B3_HOST || '127.0.0.1'); } catch (e) { await g.close(); throw e; }
  try { Backup.daily(g.db, dir); } catch (e) { console.error('আজকের backup রাখা গেল না: ' + e.message); }
  let off = false; const stop = async () => { if (off) return; off = true; await g.close(); process.exit(0); }; process.on('SIGINT', stop); process.on('SIGTERM', stop); process.on('SIGHUP', stop); // SIGHUP: কালো জানালা বন্ধ করা
  if (remote) return console.log(`Gateway চলছে (remote): ${env.B3_PUBLIC_URL}`);
  const link = `http://localhost:${port}/b3/open/${g.auth.localCode()}`;
  console.log(`\nবাংলা 3D স্টুডিও + AI Gateway চলছে: http://localhost:${port}\nজমা থাকে: ${dir}\n\nএই জানালা খোলা রাখুন। বন্ধ করতে Ctrl+C\n`);
  if (process.argv.includes('--no-open')) console.log('প্রথমবার এই ঠিকানা দিয়ে খুলুন (একবার, ৩ মিনিটের মধ্যে):\n' + link + '\n');
  else { const [c, ...x] = process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', link] : process.platform === 'darwin' ? ['open', link] : ['xdg-open', link]; spawn(c, x, { stdio: 'ignore', detached: true }).on('error', () => console.log('Browser নিজে খুলল না। এই ঠিকানা খুলুন:\n' + link)).unref(); }
})().catch((e) => { console.error('\nচালু হলো না। ' + (HELP[e.code] || e.message)); process.exit(1); });
