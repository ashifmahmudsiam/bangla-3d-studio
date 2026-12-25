/* indic.js: এই কম্পিউটারে রাখা দুটো মডেল: svara-TTS v1 (Apache-2.0, folder svara-tts বা B3_SVARA) আর নিচেরটা। একবারে একটাই RAM এ থাকে।
   এই কম্পিউটারে রাখা Indic-Speak মডেল (ঈশিতা, প্রস্তুতি ও সৌরভের কণ্ঠ)। দরকার হলে llama-server চালু হয়, কাজ না থাকলে ৫ মিনিট পরে নিজে বন্ধ হয়।
   ফেরত দেয় শব্দের নম্বর (SNAC); সেগুলো থেকে আওয়াজ বানায় স্টুডিওর পাতা (js/speak.js)।
   ফাইল থাকে repo এর বাইরে: পাশের folder indic-speak, বা B3_INDIC এ দেওয়া জায়গায়। কীভাবে বসাবেন: README.md
   Built with Indic-Speak from Bodhan AI / AI4Bharat. শর্তে অন্যদের জন্য server হিসেবে চালানো মানা, তাই remote এ এটা বন্ধ। */
'use strict';
const fs = require('fs'), path = require('path'), net = require('net'), crypto = require('crypto'), { spawn } = require('child_process'), { oops } = require('./http');
const VOICES = ['Ishita', 'Prastuti', 'Sourav'], SVARA = { 'svara-f': 'Bengali (Female)', 'svara-m': 'Bengali (Male)' }, STYLES = ['', 'happy', 'sad', 'anger', 'fear', 'surprise', 'disgust', "children's stories"], FIRST = 128266, LAST = 156937, IDLE = 5 * 60e3, MAX = 300;
const freePort = () => new Promise((ok, no) => { const s = net.createServer().once('error', no).listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

module.exports = ({ home = process.env.B3_INDIC || path.join(__dirname, '..', '..', 'indic-speak'), svara = process.env.B3_SVARA || path.join(home, '..', 'svara-tts'), off = false, idle = IDLE, start = spawn } = {}) => {
  const exe = path.join(home, 'llama', process.platform === 'win32' ? 'llama-server.exe' : 'llama-server'), FILE = { indic: path.join(home, 'model', 'indic-speak-q5_k_m.gguf'), svara: path.join(svara, 'model', 'svara-tts-v1.Q5_K_M.gguf') }, kind = (v) => (Object.hasOwn(SVARA, v) ? 'svara' : 'indic');
  const have = (k) => !off && fs.existsSync(exe) && fs.existsSync(FILE[k]); let run = null, sleep = null, line = Promise.resolve(), waiting = 0, closed = false;
  const stop = () => { clearTimeout(sleep); const r = run; run = null; if (r && r.child.exitCode === null) r.child.kill(); };
  const call = async (r, p, body, signal) => { let a; try { a = await fetch(r.url + p, { method: body ? 'POST' : 'GET', signal, headers: { authorization: 'Bearer ' + r.key, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) }); } catch (e) { throw signal && signal.aborted ? oops('cancelled') : oops('voice_start'); } if (!a.ok) { await a.body?.cancel(); throw oops('voice_start'); } return a; };
  // চালু করা (sleep-idle: gateway হঠাৎ মরে গেলেও মডেল নিজে RAM ছাড়ে); মডেল RAM এ ওঠা পর্যন্ত অপেক্ষা। চাবি প্রতিবার নতুন, যাতে অন্য কোনো পাতা সরাসরি ডাকতে না পারে
  const boot = async (k, signal) => {
    if (run && run.child.exitCode === null) { if (run.k === k) return run; const old = run.child, gone = new Promise((ok) => old.once('exit', ok)); stop(); await gone; } const port = await freePort(), key = crypto.randomBytes(24).toString('hex');
    const child = start(exe, ['-m', FILE[k], '--host', '127.0.0.1', '--port', String(port), '-c', '2048', '-np', '1', '--no-webui', '--sleep-idle-seconds', '420'], { cwd: path.dirname(exe), stdio: 'ignore', windowsHide: true, env: { ...process.env, LLAMA_API_KEY: key } }), r = { k, child, key, url: 'http://127.0.0.1:' + port }; let dead = false; child.on('error', () => (dead = true)); child.on('exit', () => { dead = true; if (run === r) run = null; }); run = r;
    for (let i = 0; i < 360; i++) { if (dead || closed) throw oops('voice_start'); if (signal.aborted) { stop(); throw oops('cancelled'); } try { const a = await fetch(r.url + '/health'); await a.body?.cancel(); if (a.ok) return r; } catch (_) { } await new Promise((ok) => setTimeout(ok, 500)); }
    stop(); throw oops('voice_start');
  };
  const once = async (r, prompt, n, seed, signal) => { const sv = r.k === 'svara';
    const cut = new AbortController(), codes = []; let buf = '', end = false; const a = await call(r, '/completion', { prompt, n_predict: n, temperature: 0.6, top_p: 0.9, top_k: sv ? 40 : 50, min_p: 0, repeat_penalty: sv ? 1.1 : 1.2, repeat_last_n: 64, seed, stream: true, return_tokens: true }, AbortSignal.any([signal, cut.signal])), D = new TextDecoder();
    try { for await (const part of a.body) { buf += D.decode(part, { stream: true }); for (let i; !end && (i = buf.indexOf('\n')) >= 0;) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l.startsWith('data:') || l.includes('[DONE]')) continue; for (const t of JSON.parse(l.slice(5)).tokens || []) { if (t < FIRST || t > LAST) { end = true; break; } codes.push(t); } } if (end) break; } } catch (e) { if (!end) throw signal.aborted ? oops('cancelled') : oops('voice_start'); } finally { cut.abort(); }
    return { codes, end };
  };
  const make = async ({ text, voice, style }, signal) => {
    if (signal.aborted) throw oops('cancelled'); const k = kind(voice), r = await boot(k, signal), ids = async (t) => (await (await call(r, '/tokenize', { content: t, add_special: false, parse_special: false }, signal)).json()).tokens, nl = await ids('\n');
    const prompt = k === 'svara' ? [128259, 128000, ...await ids(`${SVARA[voice]}: ${text}${style ? ` <${style}>` : ''}`), 128009, 128260, 128261, 128257] : [128259, 128000, 156938, ...await ids(voice), 156939, ...nl, ...(style ? [156940, ...await ids(style), 156941, ...nl] : []), ...await ids(text), 128009, 128260, 128261, 128257], n = Math.min(1500, 250 + text.length * (k === 'svara' ? 18 : 14), 2040 - prompt.length); if (n < 100) throw oops('bad_input');
    // শেষ চিহ্ন না এলে মডেল এলোমেলো বকেছে; অন্য seed এ আরেকবার
    for (const seed of [1234, 77]) { const q = await once(r, prompt, n, seed, signal), whole = q.codes.length - q.codes.length % 7; if (q.end && whole >= 21) return { codes: q.codes.slice(0, whole).map((t, i) => { const c = t - FIRST - (i % 7) * 4096; if (c < 0 || c > 4095) throw oops('shape'); return c; }) }; }
    throw oops('shape');
  };
  return {
    status: () => ({ have: have('indic'), svara: have('svara'), running: !!run, voices: VOICES }),
    // একটার পর একটা; একসাথে দুটো চালালে দুটোই ধীর হয়
    say: (b, signal = new AbortController().signal) => {
      const text = typeof b.text === 'string' ? b.text.replace(/\s+/g, ' ').trim() : ''; if (!text || text.length > MAX || !(VOICES.includes(b.voice) || (typeof b.voice === 'string' && Object.hasOwn(SVARA, b.voice))) || !STYLES.includes(b.style || '')) throw oops('bad_input'); if (!have(kind(b.voice))) throw oops('voice_none'); if (waiting >= 4) throw oops('busy');
      waiting++; clearTimeout(sleep); const job = line.then(() => { if (closed) throw oops('cancelled'); return make({ text, voice: b.voice, style: b.style || '' }, signal); }).finally(() => { if (!--waiting && !closed) { sleep = setTimeout(stop, idle); sleep.unref(); } }); line = job.catch(() => { }); return job;
    },
    close: () => { closed = true; stop(); }
  };
};
