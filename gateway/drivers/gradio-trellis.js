// Hugging Face এর TRELLIS space (Gradio): ছবি থেকে GLB। js/ai3d.js এর ফ্রি পথের মতোই, শুধু ডাকটা এখান থেকে যায়
'use strict';
const crypto = require('crypto'), bad = (code) => Object.assign(new Error(code), { code });
const events = (t) => t.split('\n\n').filter((l) => l.startsWith('data:')).map((l) => { try { return JSON.parse(l.slice(5)); } catch (_) { return {}; } });
module.exports = {
  tasks: ['model3d.make'],
  run: async ({ vars, send }) => {
    const pics = vars.pics, sess = 'b3' + crypto.randomBytes(6).toString('hex'), cfg = (await send({ path: '/config', method: 'GET', timeout: 60000 })).json(); if (!Array.isArray(cfg.components) || !Array.isArray(cfg.dependencies)) throw bad('shape');
    const comp = new Map(cfg.components.map((c) => [c.id, c])), edge = 'b3' + crypto.randomBytes(12).toString('hex'), parts = pics.flatMap((p, i) => [Buffer.from(`--${edge}\r\ncontent-disposition: form-data; name="files"; filename="view${i}.png"\r\ncontent-type: ${p.mime}\r\n\r\n`), Buffer.from(p.data, 'base64'), Buffer.from('\r\n')]);
    const paths = (await send({ path: '/gradio_api/upload', method: 'POST', headers: { 'content-type': 'multipart/form-data; boundary=' + edge }, body: Buffer.concat([...parts, Buffer.from(`--${edge}--\r\n`)]) })).json(); if (!Array.isArray(paths) || paths.length !== pics.length) throw bad('shape');
    const call = async (name, data) => {
      const d = cfg.dependencies.find((x) => x.api_name === name); if (!d) throw bad('model_gone'); await send({ path: '/gradio_api/queue/join', method: 'POST', body: { data: data(d), fn_index: d.id, session_hash: sess, event_data: null, trigger_id: null } });
      const r = await send({ path: '/gradio_api/queue/data', query: 'session_hash=' + sess, method: 'GET', timeout: 900000, until: (t) => t.includes('process_completed') && events(t).some((m) => m.msg === 'process_completed') }), m = events(r.body.toString('utf8')).find((x) => x.msg === 'process_completed'); if (!m) throw bad('dropped');
      if (!m.success) throw bad(/quota|limit|maximum allowed/i.test(JSON.stringify(m.output || '')) ? 'limit' : 'bad_request'); return m.output.data;
    };
    const files = paths.map((path, i) => ({ path, orig_name: `view${i}.png`, meta: { _type: 'gradio.FileData' } })), many = files.length > 1, GEN = ['generate_glb', 'generate_and_extract_glb'].find((n) => cfg.dependencies.some((d) => d.api_name === n)); if (!GEN) throw bad('model_gone');
    await call('start_session', () => []); let clean = null, set = [];
    if (many) { const g = cfg.dependencies.find((d) => d.api_name === GEN), st = g.inputs.find((i) => (comp.get(i) || {}).type === 'state'), tabs = cfg.dependencies.filter((d) => d.outputs[0] === st && !d.inputs.length && d.api_name); if (tabs.length < 2) throw bad('model_gone'); await call(tabs[1].api_name, () => []); set = ((await call('preprocess_images', () => [files.map((image) => ({ image, caption: null }))]))[0] || []).map((x) => ({ image: x.image, caption: null })); } else [clean] = await call('preprocess_image', () => files);
    const want = (c) => { const n = (c.props && c.props.label) || '', v = c.props ? c.props.value : null; return /texture size/i.test(n) ? 2048 : /decimation/i.test(n) ? 100000 : v === undefined ? null : v; };
    const out = await call(GEN, (d) => { let im = 0; return d.inputs.map((id) => { const c = comp.get(id) || {}; return c.type === 'state' ? null : c.type === 'image' ? (im++ || many ? null : clean || files[0]) : c.type === 'gallery' ? set : want(c); }); });
    let p = ''; JSON.stringify(out, (_, v) => { if (v && typeof v.path === 'string' && /\.glb$/i.test(v.path)) p = v.path; return v; }); if (!p || /[?#\\]|\.\./.test(p)) throw bad('shape'); return { file: (await send({ path: '/gradio_api/file=' + p, method: 'GET', timeout: 300000, big: true })).body };
  }
};
