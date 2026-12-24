/* manifest.js: provider এর JSON ঠিক আছে কি না। অচেনা ঘর থাকলে ফিরিয়ে দেয়, যাতে কেউ না ভাবে সেটা মানা হচ্ছে।
   key কখনো manifest এ নয়; সেটা vault এ */
'use strict';
const G = require('./url-guard'), T = require('./template'), DRIVERS = require('./drivers'), TASKS = require('./tasks');
const oops = (where) => Object.assign(new Error('bad manifest: ' + where), { code: 'bad_manifest', where });
const HEADER = /^[A-Za-z0-9-]{1,60}$/, RESERVED = /^(host|content-length|content-type|transfer-encoding|connection|upgrade|te|trailer|expect|cookie|proxy-.*)$/i, SECRET = /auth|key|token|secret|password/i, PRINT = /^[\x20-\x7e]*$/;
const same = (o, keys, where) => { if (!o || typeof o !== 'object' || Array.isArray(o)) throw oops(where); const x = Object.keys(o).find((k) => !keys.includes(k)); if (x) throw oops(where + '.' + x); };
const str = (v, max, where) => { if (typeof v !== 'string' || !v.trim() || v.length > max || /[\u0000-\u001f\u007f]/.test(v)) throw oops(where); return v; };
const one = (v, list, where) => { if (!list.includes(v)) throw oops(where); return v; };
const vars = (v, where) => { const x = T.used(v).find((k) => !T.VARS.includes(k)); if (x !== undefined) throw oops(`${where} {{${x}}}`); };

const operation = (k, o, w, m) => {
  same(o, ['method', 'path', 'body', 'result'], w); one(o.method, ['POST', 'GET'], w + '.method'); str(o.path, 300, w + '.path'); if (!/^\/[^?#\\\s]*$/.test(o.path)) throw oops(w + '.path'); vars(o.path, w + '.path'); vars(o.body, w + '.body'); if (o.body !== undefined && (typeof o.body !== 'object' || o.body === null)) throw oops(w + '.body');
    same(o.result, ['type', 'path', 'mime'], w + '.result'); if (o.result.type === 'url' && o.result.mime !== undefined) throw oops(w + '.result.mime'); one(o.result.type, k === 'voice.line' ? ['binary', 'base64'] : TASKS[k].media ? ['url'] : ['text'], w + '.result.type'); if (o.result.type !== 'binary') str(o.result.path, 200, w + '.result.path'); if (o.result.type === 'url' && !m.files) throw oops('files'); if (o.result.type !== 'url' && (o.result.mime !== undefined || o.result.type === 'base64')) one(o.result.mime, TASKS.AUDIO, w + '.result.mime');
};
// দাম মাইক্রো-ডলারে: request = প্রতিবার, mchars = ১০ লাখ অক্ষরে, minput ও moutput = ১০ লাখ token এ, mpixel = ছবির প্রতি মেগাপিক্সেলে (উপরের দিকে পূর্ণ), second = ভিডিওর প্রতি সেকেন্ডে
const price = (x, w) => { same(x.price, ['request', 'mchars', 'minput', 'moutput', 'mpixel', 'second'], w + '.price'); const v = Object.values(x.price); if (!v.length || !v.every((n) => Number.isInteger(n) && n >= 0 && n <= 1e9) || !v.some((n) => n > 0)) throw oops(w + '.price'); if (x.price.moutput && !x.maxOutput) throw oops(w + '.maxOutput'); };

const check = (m) => {
  if (JSON.stringify(m || null).length > 100000) throw oops('size'); same(m, ['schema', 'id', 'version', 'name', 'protocol', 'network', 'baseUrl', 'auth', 'headers', 'operations', 'models', 'publish', 'termsUrl', 'keyUrl', 'notes', 'files'], 'manifest');
  if (m.schema !== 1) throw oops('schema'); if (typeof m.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(m.id)) throw oops('id'); str(m.name, 60, 'name'); if (!Object.hasOwn(DRIVERS, m.protocol)) throw oops('protocol'); const d = DRIVERS[m.protocol];
  if (m.network !== undefined) one(m.network, ['public', 'local'], 'network'); try { G.base(m.baseUrl, m.network || 'public'); } catch (_) { throw oops('baseUrl'); }
  same(m.auth, ['type', 'name', 'prefix', 'optional'], 'auth'); if (m.auth.optional !== undefined && typeof m.auth.optional !== 'boolean') throw oops('auth.optional'); one(m.auth.type, ['none', 'header'], 'auth.type'); if (m.auth.type === 'header') { if (!HEADER.test(m.auth.name || '') || RESERVED.test(m.auth.name)) throw oops('auth.name'); if (m.auth.prefix !== undefined && !(typeof m.auth.prefix === 'string' && m.auth.prefix.length < 30 && PRINT.test(m.auth.prefix))) throw oops('auth.prefix'); }
  if (m.headers !== undefined) { same(m.headers, Object.keys(m.headers || {}), 'headers'); for (const [k, v] of Object.entries(m.headers)) if (!HEADER.test(k) || RESERVED.test(k) || SECRET.test(k) || typeof v !== 'string' || v.length > 200 || !PRINT.test(v)) throw oops('headers.' + k); }
  // files: ফলের ফাইল যেসব ঠিকানা থেকে নামানো যাবে; '.example.com' মানে তার সব ভাগ। ওখানে key যায় না
  if (m.files !== undefined && !(Array.isArray(m.files) && m.files.length && m.files.length <= 10 && m.files.every((f) => typeof f === 'string' && /^\.?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?$/.test(f)))) throw oops('files');
  if (!!d.op !== (m.operations !== undefined)) throw oops('operations');
  if (d.op) { same(m.operations, d.tasks, 'operations'); if (!Object.keys(m.operations).length) throw oops('operations'); for (const [k, o] of Object.entries(m.operations)) operation(k, o, 'operations.' + k, m); }
  if (!Array.isArray(m.models) || !m.models.length || m.models.length > 200) throw oops('models'); const seen = new Set(), can = d.op ? Object.keys(m.operations) : d.tasks;
  m.models.forEach((x, i) => {
    const w = `models[${i}]`; same(x, ['id', 'task', 'cost', 'languages', 'limits', 'verifiedAt', 'json', 'maxChars', 'timeoutMs', 'testVoice', 'voices', 'speed', 'price', 'maxOutput', 'images', 'seconds', 'title', 'operation'], w); str(x.id, 200, w + '.id'); if (x.task !== undefined) one(x.task, can, w + '.task'); else if (can.length > 1) throw oops(w + '.task'); const id = x.id + '|' + (x.task || can[0]); if (seen.has(id)) throw oops(w + '.id'); seen.add(id);
    one(x.cost, ['free', 'paid', 'unknown'], w + '.cost'); if (!Array.isArray(x.languages) || !x.languages.length || !x.languages.every((l) => typeof l === 'string' && /^([a-z]{2,3}|\*)$/.test(l))) throw oops(w + '.languages');
    if (x.limits !== undefined) { same(x.limits, ['rpm', 'rpd'], w + '.limits'); for (const v of Object.values(x.limits)) if (!Number.isInteger(v) || v < 1) throw oops(w + '.limits'); }
    if (x.verifiedAt !== undefined && !(typeof x.verifiedAt === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.verifiedAt) && Date.parse(x.verifiedAt) < Date.now() + 864e5)) throw oops(w + '.verifiedAt'); if (x.json !== undefined) one(x.json, ['schema', 'object', 'none'], w + '.json');
    if (x.maxChars !== undefined && !(Number.isInteger(x.maxChars) && x.maxChars > 0)) throw oops(w + '.maxChars'); if (x.timeoutMs !== undefined && !(Number.isInteger(x.timeoutMs) && x.timeoutMs >= 1000 && x.timeoutMs <= 300000)) throw oops(w + '.timeoutMs'); if (x.testVoice !== undefined) str(x.testVoice, 200, w + '.testVoice');
    if (x.price !== undefined) price(x, w); if (x.maxOutput !== undefined && !(Number.isInteger(x.maxOutput) && x.maxOutput > 0 && x.maxOutput <= 200000)) throw oops(w + '.maxOutput'); if (x.title !== undefined) str(x.title, 60, w + '.title');
    if (x.images !== undefined && !(Array.isArray(x.images) && x.images.length === 2 && x.images.every((n) => Number.isInteger(n) && n >= 0 && n <= 4) && x.images[0] <= x.images[1])) throw oops(w + '.images'); if (x.seconds !== undefined && !(Array.isArray(x.seconds) && x.seconds.length && x.seconds.length <= 20 && x.seconds.every((n) => Number.isInteger(n) && n >= 1 && n <= 60))) throw oops(w + '.seconds'); if (x.price && x.price.second && !x.seconds) throw oops(w + '.seconds'); if (x.operation !== undefined) { if (!d.op) throw oops(w + '.operation'); operation(x.task || can[0], x.operation, w + '.operation', m); }
    // voices: [[id, নাম, 'f' | 'm' | '']], speed: [সবচেয়ে ধীর, সবচেয়ে দ্রুত]; speed না থাকলে গতি পাঠানো হয় না
    if (x.voices !== undefined) { if (!Array.isArray(x.voices) || x.voices.length > 300) throw oops(w + '.voices'); for (const v of x.voices) { if (!Array.isArray(v) || v.length !== 3 || !['f', 'm', ''].includes(v[2])) throw oops(w + '.voices'); str(v[0], 200, w + '.voices'); str(v[1], 100, w + '.voices'); } }
    if (x.speed !== undefined && !(Array.isArray(x.speed) && x.speed.length === 2 && x.speed.every((n) => typeof n === 'number' && n >= 0.25 && n <= 4) && x.speed[0] <= x.speed[1])) throw oops(w + '.speed');
  });
  if (m.publish !== undefined) one(m.publish, ['yes', 'no', 'unknown'], 'publish'); for (const k of ['termsUrl', 'keyUrl']) if (m[k] !== undefined && !(typeof m[k] === 'string' && /^https:\/\/[^\s"'<>]+$/.test(m[k]))) throw oops(k); if (m.notes !== undefined && !(Array.isArray(m.notes) && m.notes.length === 2 && m.notes.every((n) => typeof n === 'string' && n.length < 600))) throw oops('notes');
  return m;
};
const task = (m, x) => x.task || (m.operations ? Object.keys(m.operations) : DRIVERS[m.protocol].tasks)[0];
module.exports = { check, task };
