// এই কম্পিউটারের কণ্ঠের মডেল: আসল মডেলের বদলে ছোট একটা নকল server; ইন্টারনেট বা বড় ফাইল লাগে না
'use strict';
const { test } = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), Indic = require('../indic'), { create } = require('../server');
const code = (c) => (e) => e.code === c, B = 128266, nap = (n) => new Promise((ok) => setTimeout(ok, n));
const FAKE = `const h=require('http'),a=process.argv,K='Bearer '+process.env.LLAMA_API_KEY,B=${B};h.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{if(q.url==='/health')return r.end('{}');if(q.headers.authorization!==K){r.statusCode=401;return r.end()}const j=JSON.parse(b);if(q.url==='/tokenize')return r.end(JSON.stringify({tokens:[...j.content].map(c=>c.charCodeAt(0))}));
const s=String.fromCharCode(...j.prompt.filter(x=>x<65536)),send=(t)=>r.write('data: '+JSON.stringify({tokens:t})+'\\n\\n'),one=[0,1,2,3,4,5,6].map(i=>B+i*4096+5);if(s.includes('SLOW'))return void setInterval(()=>send(one),50);for(let i=0;i<4;i++)send(one);if(s.includes('LOOP')&&j.seed===1234)return r.end();send([128258]);r.end('data: [DONE]\\n\\n')})}).listen(+a[a.indexOf('--port')+1],'127.0.0.1')`;
const home = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'b3in-')); fs.mkdirSync(path.join(d, 'llama')); fs.mkdirSync(path.join(d, 'model')); fs.writeFileSync(path.join(d, 'llama', process.platform === 'win32' ? 'llama-server.exe' : 'llama-server'), ''); fs.writeFileSync(path.join(d, 'model', 'indic-speak-q5_k_m.gguf'), ''); fs.mkdirSync(path.join(d, 'sv', 'model'), { recursive: true }); fs.writeFileSync(path.join(d, 'sv', 'model', 'svara-tts-v1.Q5_K_M.gguf'), ''); fs.writeFileSync(path.join(d, 'fake.js'), FAKE); t.after(() => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 })); return d; };
const make = (t, o = {}) => { const d = home(t), kids = [], x = Indic({ home: d, svara: path.join(d, 'sv'), start: (e, a, s) => { const c = spawn(process.execPath, [path.join(d, 'fake.js'), ...a], { ...s, cwd: os.tmpdir() }); kids.push(c); return c; }, ...o }); t.after(() => x.close()); return { x, kids }; };

test('কণ্ঠ: নম্বর ঠিক আসে, একবারই চালু হয়, কাজ না থাকলে বন্ধ হয়', async (t) => {
  const { x, kids } = make(t, { idle: 300 }); A.deepEqual(x.status(), { have: true, svara: true, running: false, voices: ['Ishita', 'Prastuti', 'Sourav'] });
  const [a, b] = await Promise.all([x.say({ text: 'কেমন আছো?', voice: 'Ishita' }), x.say({ text: 'ভালো', voice: 'Sourav', style: 'happy' })]); A.equal(a.codes.length, 28); A.ok(b.codes.every((c) => c === 5)); A.equal(kids.length, 1); A.equal(x.status().running, true);
  A.equal((await x.say({ text: 'LOOP', voice: 'Ishita' })).codes.length, 28); await nap(900); A.equal(x.status().running, false); A.notEqual(kids[0].exitCode ?? kids[0].signalCode, null);
});
test('কণ্ঠ: svara আর Indic-Speak বদলালে একবারে একটাই চলে', async (t) => {
  const { x, kids } = make(t); for (const v of ['svara-f', 'svara-m', 'Sourav', 'svara-m']) A.equal((await x.say({ text: 'কেমন আছো?', voice: v, style: 'sad' })).codes.length, 28);
  A.equal(kids.length, 3); A.deepEqual(kids.map((k) => k.exitCode ?? k.signalCode).map((q) => q === null), [false, false, true]); A.throws(() => x.say({ text: 'ক', voice: 'toString' }), code('bad_input'));
});
test('কণ্ঠ: ভুল তথ্য, থামানো, মডেল না থাকা', async (t) => {
  const { x } = make(t); for (const b of [{}, { text: 'ক', voice: 'x' }, { text: 'ক', voice: 'Ishita', style: 'x' }, { text: 'ক'.repeat(301), voice: 'Ishita' }]) A.throws(() => x.say(b), code('bad_input'));
  const c = new AbortController(), p = x.say({ text: 'SLOW', voice: 'Ishita' }, c.signal); setTimeout(() => c.abort(), 900); await A.rejects(p, code('cancelled')); A.equal((await x.say({ text: 'আবার', voice: 'Ishita' })).codes.length, 28);
  A.throws(() => Indic({ home: path.join(os.tmpdir(), 'b3-nai') }).say({ text: 'ক', voice: 'Ishita' }), code('voice_none')); A.equal(Indic({ home: home(t), off: true }).status().have, false);
});
test('কণ্ঠ: না ঢুকে ডাকা যায় না', async (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'b3gw-')), g = create({ dir: d, indic: path.join(d, 'nai'), log: () => { } }), port = await g.listen(0); t.after(async () => { await g.close(); fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); });
  const own = 'http://localhost:' + port; A.equal((await fetch(own + '/b3/v1/local-voice')).status, 401); const o = await fetch(own + '/b3/open/' + g.auth.localCode(), { redirect: 'manual' }), h = { cookie: o.headers.get('set-cookie').split(';')[0], origin: own, 'content-type': 'application/json' };
  A.equal((await (await fetch(own + '/b3/v1/local-voice', { headers: h })).json()).have, false); const r = await fetch(own + '/b3/v1/local-voice', { method: 'POST', headers: h, body: JSON.stringify({ text: 'ক', voice: 'Ishita' }) }); A.equal(r.status, 409); A.equal((await r.json()).error.code, 'voice_none');
});
