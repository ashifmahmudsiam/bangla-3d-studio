/* http.js: ছোট সাহায্যকারী: JSON পড়া-লেখা, ভুলের বার্তা, স্টুডিওর ফাইল দেওয়া */
'use strict';
const fs = require('fs'), path = require('path');
const SMALL = 1024 * 1024, BIG = 26 * 1024 * 1024; // BIG শুধু ছবিসহ কাজের জন্য
const MSG = {
  bad_input: [400, 'তথ্য ঠিক নেই', 'Invalid input'], bad_json: [400, 'JSON ঠিক নেই', 'Invalid JSON'], bad_secret: [400, 'API key টা ঠিক নেই', 'That API key does not look right'], no_provider: [400, 'এই provider নেই', 'Unknown provider'],
  login: [401, 'আগে gateway এর সাথে যুক্ত হোন', 'Connect to the gateway first'], bad_code: [401, 'কোডটা ভুল বা মেয়াদ শেষ', 'Wrong or expired code'],
  bad_password: [401, 'Password মিলছে না', 'Wrong password'], slow_down: [429, 'অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন', 'Too many wrong tries. Try again in 15 minutes'], need_https: [403, 'শুধু HTTPS দিয়ে ঢোকা যায়', 'HTTPS only'],
  forbidden: [403, 'এই কাজের অনুমতি নেই', 'Not allowed'], bad_host: [403, 'এই ঠিকানা থেকে ঢোকা যাবে না', 'Host not allowed'], bad_origin: [403, 'এই ওয়েবসাইট থেকে ডাকা যাবে না', 'Origin not allowed'],
  not_found: [404, 'পাওয়া যায়নি', 'Not found'], bad_method: [405, 'এভাবে ডাকা যায় না', 'Method not allowed'], too_big: [413, 'লেখা বেশি বড়', 'Request too large'], bad_type: [415, 'শুধু JSON চলে', 'JSON only'],
  bad_manifest: [400, 'Provider এর JSON ঠিক নেই', 'The provider JSON is not valid'], bad_url: [400, 'Provider এর ঠিকানা ঠিক নেই', 'The provider address is not valid'], no_task: [400, 'এই কাজ চেনা নয়', 'Unknown task'], builtin: [409, 'এই নামটা আগে থেকে দেওয়া provider এর; অন্য id দিন', 'That id belongs to a built-in provider'], new_address: [409, 'ঠিকানা বদলালে নতুন id দিন, নইলে পুরোনো key অন্য জায়গায় চলে যাবে', 'A new address needs a new id'],
  not_tested: [409, 'আগে পরীক্ষা করে নিন', 'Test it first'], no_route: [409, 'এই কাজের জন্য অনুমোদিত কেউ নেই', 'No approved provider can do this'], key_reused: [409, 'একই নম্বরে অন্য কাজ আগে পাঠানো হয়েছে', 'That idempotency key was used for something else'], expired: [410, 'উত্তরের মেয়াদ শেষ', 'The result has expired'], busy: [503, 'এখন অনেক কাজ চলছে, একটু পরে', 'Too busy, try again shortly'],
  // কাজ শেষে errorCode হিসেবে আসে
  limit: [429, 'ফ্রি সীমা শেষ, একটু পরে চেষ্টা করুন', 'Free limit reached, try later'], bad_key: [502, 'API key কাজ করছে না', 'The API key was refused'], payment: [502, 'Provider টাকা চাইছে, তাই থামানো হয়েছে', 'The provider asked for payment, so it was stopped'], provider_down: [502, 'Provider এর server এ সমস্যা', 'The provider has a problem'], timeout: [504, 'উত্তর আসতে বেশি দেরি হলো', 'The answer took too long'], shape: [502, 'উত্তরটা ঠিকমতো আসেনি', 'The answer was not usable'],
  bad_request: [502, 'Provider এই request নেয়নি', 'The provider rejected the request'], model_gone: [409, 'এই model আর নেই', 'That model is not available'], offline: [502, 'Provider এর সাথে সংযোগ হচ্ছে না', 'Could not reach the provider'], dropped: [502, 'মাঝপথে সংযোগ কেটে গেছে', 'The connection dropped'], redirect: [502, 'Provider অন্য ঠিকানায় পাঠাতে চাইল, তাই থামানো হয়েছে', 'The provider redirected, so it was stopped'], blocked_url: [502, 'ঠিকানাটা নিরাপদ নয়, তাই থামানো হয়েছে', 'Unsafe address, stopped'], interrupted: [502, 'Gateway মাঝপথে বন্ধ হয়েছিল', 'The gateway was closed midway'], too_big_answer: [502, 'উত্তর বেশি বড়', 'The answer was too large'],
  provider_off: [409, 'Provider বন্ধ', 'Provider is off'], paid_off: [409, 'টাকা লাগে, তাই Free Mode এ বন্ধ; Paid Mode এও নিজে থেকে যায় না', 'Paid: blocked in Free Mode, and never used automatically'], cost_unknown: [409, 'ফ্রি কি না জানা নেই, তাই বন্ধ', 'Cost unknown, so blocked'], not_verified: [409, 'ফ্রি কি না যাচাই হয়নি, তাই বন্ধ', 'Not verified as free, so blocked'], billing_on: [409, 'এই key তে billing চালু, তাই Free Mode এ বন্ধ', 'Billing is on for this key, blocked in Free Mode'], billing_unknown: [409, 'এই key তে billing আছে কি না বলা হয়নি, তাই বন্ধ', 'Billing not confirmed as off, so blocked'], no_key: [409, 'API key বসানো হয়নি', 'No API key added'], key_off: [409, 'API key বন্ধ করা আছে', 'The API key is switched off'], language: [409, 'এই ভাষা পারে না', 'Does not support this language'], too_long: [409, 'লেখা এই model এর জন্য বেশি বড়', 'Too long for this model'],
  no_price: [409, 'দাম লেখা নেই, তাই বন্ধ', 'No price given, so blocked'], approval_gone: [409, 'অনুমতির মেয়াদ শেষ বা বাতিল', 'The approval has ended or was revoked'], approval_small: [409, 'অনুমতির টাকা শেষ', 'The approval has no money left'], month_cap: [409, 'মাসের খরচের সীমা পার হয়ে যেত, তাই থামানো হয়েছে', 'This would pass the monthly limit, so it was stopped'], approval_wait: [409, 'সময়মতো অনুমতি আসেনি, তাই বাতিল', 'No approval in time, so it was cancelled'], image_count: [409, 'এতগুলো ছবি এই model নেয় না', 'This model does not take that many pictures'],
  ready: [200, 'প্রস্তুত', 'Ready'], resting: [200, 'বিশ্রামে, একটু পরে আবার', 'Resting, back shortly'],
  vault_locked: [500, 'জমানো key খোলা গেল না', 'A stored key could not be unlocked'], server: [500, 'ভেতরে ভুল হয়েছে', 'Internal error']
};
const say = (code) => (Object.hasOwn(MSG, code) ? MSG[code].slice(1) : undefined);
const oops = (code) => Object.assign(new Error(code), { code });
const json = (r, status, body) => { const b = body === undefined ? '' : JSON.stringify(body); r.writeHead(status, { ...(b && { 'content-type': 'application/json; charset=utf-8' }), 'content-length': Buffer.byteLength(b), 'cache-control': 'no-store' }); r.end(b); };
// অচেনা ভুলের আসল লেখা বাইরে যায় না
const fail = (r, e, log) => { const code = Object.hasOwn(MSG, e.code) ? e.code : 'server', [s, bn, en] = MSG[code]; if (s === 500) log(`${code}: ${String(e.stack || e).slice(0, 600)}`); if (r.headersSent) return r.destroy(); if (code === 'too_big') r.setHeader('connection', 'close'); json(r, s, { error: { code, message: [bn, en], ...(e.where && { where: String(e.where).slice(0, 200) }), ...(e.reasons && { reasons: e.reasons.map((x) => ({ ...x, message: say(x.why) })) }) } }); };

const read = (q, LIMIT = SMALL) => new Promise((ok, no) => {
  if (!/^application\/json\s*(;|$)/i.test(q.headers['content-type'] || '')) return no(oops('bad_type')); if (+q.headers['content-length'] > LIMIT) return no(oops('too_big'));
  let n = 0, over = false; const b = []; q.on('data', (d) => { if (over) return; n += d.length; if (n > LIMIT) { over = true; b.length = 0; no(oops('too_big')); } else b.push(d); }); q.on('error', no); q.on('aborted', () => no(oops('bad_input')));
  q.on('end', () => { if (over) return; try { const j = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(b))); if (!j || typeof j !== 'object' || Array.isArray(j)) throw 0; ok(j); } catch (_) { no(oops('bad_json')); } });
});

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const OPEN = new Set(['index.html', 'css', 'js', 'fonts', 'lib', 'vendor', 'dev', 'glb']); // স্টুডিওর পাতা যা চায়; gateway/, .git, বাকি কিছু নয়
const files = (root) => { root = fs.realpathSync(root); return (q, r) => {
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch (_) { throw oops('bad_input'); } const parts = p.split('/').filter(Boolean); if (!parts.length) parts.push('index.html');
  if (/[\\\0:]/.test(p) || parts.some((x) => x.startsWith('.') || /[. ]$/.test(x)) || !OPEN.has(parts[0])) throw oops('not_found');
  let f; try { f = fs.realpathSync(path.join(root, ...parts)); } catch (_) { throw oops('not_found'); } if (!OPEN.has(path.relative(root, f).split(path.sep)[0]) || !fs.statSync(f).isFile()) throw oops('not_found');
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'content-length': fs.statSync(f).size, 'cache-control': 'no-store' }); if (q.method === 'HEAD') return r.end(); fs.createReadStream(f).on('error', () => r.destroy()).pipe(r);
}; };
module.exports = { BIG, say, json, fail, read, files, oops };
