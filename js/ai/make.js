/* ai/make.js: ছবি থেকে 3D আর লেখা থেকে ছবি, B3 Gateway দিয়ে। ফ্রি হলে ক্রমের প্রথমজন, টাকার হলে মালিক নিজে বাছলে তবেই।
   লম্বা কাজের নম্বর মনে রাখা হয় (b3_gw_wait), তাই পাতা বন্ধ বা refresh হলেও ফল হারায় না: B3.aiMake.resume() */
(function (B3) {
  'use strict';
  const KEY = 'b3_gw_wait', M = B3.aiMake = {}, FREE = 'gw|free', read = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter((x) => x && typeof x.id === 'string' && Date.now() - x.at < 864e5) : []; } catch (_) { return []; } }, save = (a) => { try { if (a.length) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); } catch (_) { } };
  M.is = (id) => typeof id === 'string' && id.startsWith('gw|'); M.waiting = read; M.forget = (id) => save(read().filter((x) => x.id !== id));
  // যারা এখন কাজটা পারে; gateway না থাকলে খালি তালিকা
  M.options = async (task, px = 0, secs = 0) => {
    if (!B3.ai || !B3.ai.paired || location.protocol === 'file:') return []; let r, p; try { [r, p] = await Promise.all([B3.ai.send('GET', '/routes'), B3.ai.send('GET', '/paid')]); } catch (_) { return []; }
    const s = ((r.routes || []).find((x) => x.task === task) || { steps: [] }).steps[0], out = []; if (s && ['ready', 'resting'].includes(s.state)) out.push({ id: FREE, n: ['Gateway: ' + (s.name || s.provider), 'Gateway: ' + (s.name || s.provider)], d: ['ফ্রি, আপনার নিজের gateway হয়ে।', 'Free, through your own gateway.'], site: s.name || s.provider, gate: true });
    for (const x of p.mode === 'paid' ? p.paid : []) if (x.task === task && ['ready', 'resting'].includes(x.state)) out.push({ id: `gw|${x.provider}|${x.model}`, n: [`Gateway: ${x.name} · ${x.title}`, `Gateway: ${x.name} · ${x.title}`], usd: ((x.price.request || 0) + Math.ceil(px / 1e6) * (x.price.mpixel || 0) + secs * (x.price.second || 0)) / 1e6, persec: (x.price.second || 0) / 1e6, seconds: x.seconds, d: ['টাকা লাগে। পাঠানোর আগে আপনার অনুমতি চাইবে।', 'Paid. It asks for your approval first.'], site: x.name, gate: true, images: x.images }); return out;
  };
  const pickOf = (id) => { if (id === FREE) return undefined; const [, provider, ...m] = id.split('|'); return { provider, model: m.join('|'), paid: true }; };
  const go = (task, input, { opt, name = '', thing = false, signal, step } = {}) => { let mine = null; return B3.ai.run(task, input, { pick: pickOf(opt), signal, step, began: (id) => { mine = id; save([...read(), { id, task, name, thing, at: Date.now() }]); } }).then((r) => { M.forget(mine); return r.blob; }, (e) => { if (!['off'].includes(e.code)) M.forget(mine); throw e; }); };
  const b64 = (c) => c.toDataURL('image/png').split(',')[1];
  M.model3d = (pics, o) => go('model3d.make', { images: pics.map(b64), person: !o.thing }, o);
  M.image = (text, o) => go('image.make', { text, width: o.width, height: o.height, lang: /[\u0980-\u09ff]/.test(text) ? 'bn' : 'en' }, o);
  // নমুনা ছবি ধরে নতুন ছবি, আর ভিডিও (লেখা থেকে বা একটা ছবি থেকে)। pics = canvas এর তালিকা
  const say = (t) => (/[\u0980-\u09ff]/.test(t) ? 'bn' : 'en');
  M.edit = (text, pics, o) => go('image.edit', { text, images: pics.map(b64), width: o.width, height: o.height, lang: say(text) }, o);
  M.video = (text, pics, o) => go('video.make', { text, ...(pics.length && { images: pics.map(b64) }), seconds: o.seconds, aspect: o.aspect, lang: say(text) }, o);
  // আগেরবারের কাজ: শেষ হয়ে থাকলে ফলটা দেয়, চলতে থাকলে 'চলছে', নইলে তালিকা থেকে বাদ
  M.resume = async () => { const out = []; for (const x of read()) try { const { job } = await B3.ai.send('GET', '/jobs/' + x.id); if (!job.finishedAt) out.push({ ...x, state: job.state }); else if (job.state === 'done' && job.result) out.push({ ...x, state: 'done', get: async () => { const b = await B3.ai.send('GET', `/jobs/${x.id}/file`, null, { raw: true }); return b; } }); else M.forget(x.id); } catch (e) { if (e.code === 'not_found') M.forget(x.id); else return out; } return out; };
})(window.B3);
