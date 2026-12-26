// edge.js: পর্দা ছাড়া Edge/Chrome চালিয়ে canvas দিয়ে ছবি ছোট করা (textures.js এর জন্য)
const { spawn } = require('child_process'), path = require('path'), os = require('os'), fs = require('fs');
module.exports = async (fn, tmp) => {
  const exe = [process.env.BROWSER_EXE, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((f) => f && fs.existsSync(f)); if (!exe) throw new Error('no browser; set BROWSER_EXE');
  const port = 9900 + (process.pid % 90), p = spawn(exe, ['--headless=new', '--no-first-run', '--remote-debugging-port=' + port, '--user-data-dir=' + path.join(tmp || os.tmpdir(), 'b3tex' + process.pid), 'about:blank'], { stdio: 'ignore' }), nap = (m) => new Promise((r) => setTimeout(r, m));
  try {
    let t; for (let i = 0; i < 40 && !t; i++) { await nap(300); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { } }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const cb = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) cb[d.id](d.result || d); };
    await fn((e) => new Promise((ok, no) => { cb[++id] = (r) => (r.exceptionDetails ? no(new Error(r.exceptionDetails.exception.description)) : ok(r.result && r.result.value)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true } })); }));
  } finally { p.kill(); }
};
