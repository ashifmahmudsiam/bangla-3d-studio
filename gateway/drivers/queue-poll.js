// লাইনে রাখা লম্বা কাজ (fal.ai এর নিয়ম): জমা -> রসিদ -> খবর নেওয়া -> ফলের ফাইল নামানো। দেখা: ২৪ ডিসেম্বর ২০২৬, https://fal.ai/docs/model-apis/model-endpoints/queue
// রসিদ (ticket) database এ থাকে, তাই gateway বন্ধ হয়ে খুললেও একই কাজের ফল আসে, নতুন করে টাকা লাগে না
'use strict';
const T = require('../template'), bad = (code, more) => Object.assign(new Error(code), { code, ...more }), nap = (ms, signal) => new Promise((ok) => { const f = () => { clearTimeout(t); signal.removeEventListener('abort', f); ok(); }, t = setTimeout(f, ms); if (signal.aborted) f(); else signal.addEventListener('abort', f, { once: true }); });
module.exports = {
  tasks: ['image.make', 'image.edit', 'video.make', 'model3d.make'], op: true,
  run: async ({ op, vars, ticket, save, send, file, signal, pause = 3000 }) => {
    let k = ticket; if (!k) { const j = (await send({ path: T.fillPath(op.path, vars), method: op.method, body: T.fill(op.body || {}, vars) })).json(); if (typeof j.status_url !== 'string' || typeof j.response_url !== 'string') throw bad('shape'); k = { status: j.status_url, result: j.response_url, cancel: typeof j.cancel_url === 'string' ? j.cancel_url : null }; save(k); }
    // খবর নেওয়া বারবার করা যায়, তাতে নতুন কাজ হয় না; তাই ছোট সমস্যায় হাল ছাড়ে না
    const ask = async (url) => { for (let i = 0; ; i++) try { return (await send({ url, method: 'GET', timeout: 30000 })).json(); } catch (e) { if (signal.aborted) return {}; if (i >= 5 || !['offline', 'dropped', 'timeout', 'provider_down', 'limit'].includes(e.code)) throw e; await nap(pause * (i + 1), signal); } };
    for (;;) {
      if (signal.aborted) { let free = false; if (k.cancel && signal.reason !== 'closing') try { free = (await send({ url: k.cancel, method: 'PUT', timeout: 5000, late: true })).status === 200; } catch (_) { } throw bad('stopped', { free }); }
      const s = await ask(k.status); if (signal.aborted) continue; if (s.status === 'COMPLETED') { if (s.error) throw bad('bad_request'); break; } if (!['IN_QUEUE', 'IN_PROGRESS'].includes(s.status)) throw bad('shape'); await nap(pause, signal);
    }
    const r = await ask(k.result); if (signal.aborted) throw bad('stopped'); const url = op.result.path.split('|').map((p) => T.pick(r, p)).find((u) => typeof u === 'string' && u); if (!url) throw bad('shape'); return { file: await file(url) };
  }
};
