/* ai/client.js: B3 Gateway এর সাথে কথা বলা (gateway/README.md)। gateway না চললে স্টুডিওর বাকি সব আগের মতোই চলে।
   কোম্পানির API key এখানে বা browser এর ভান্ডারে কখনো থাকে না। localhost এ ঢোকা হয় cookie দিয়ে (JavaScript সেটা দেখে না);
   অন্য ঠিকানায় (লাইভ সাইট) শুধু gateway এর একটা সীমিত পাস থাকে, যা দিয়ে key দেখা বা বদলানো যায় না।
   পাতা খুললেই নিজে থেকে কিছু ডাকে না: লাইভ সাইটে তাতে browser অনুমতি চেয়ে বসত। */
(function (B3) {
  'use strict';
  const STORE = 'b3_gateway', LOCAL = ['localhost', '127.0.0.1', '[::1]'], home = location.protocol === 'http:' && LOCAL.includes(location.hostname);
  let set = { url: 'http://localhost:5173', token: '' }; if (!home) try { const o = JSON.parse(localStorage.getItem(STORE)); if (o && typeof o.token === 'string' && typeof o.url === 'string') set = { url: o.url, token: o.token }; } catch (_) { }
  const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(set)); } catch (_) { } };
  const oops = (code, message, more) => Object.assign(new Error(code), { code, message2: message, ...more });
  const OFF = ['Gateway চলছে না, বা তার সাথে সংযোগ হচ্ছে না', 'The gateway is not running, or cannot be reached'];
  const clean = (u) => { let x; try { x = new URL(/^\w+:\/\//.test(u) ? u : 'http://' + u); } catch (_) { x = null; } if (!x || x.protocol !== 'http:' || !LOCAL.includes(x.hostname)) throw oops('bad_input', ['ঠিকানা এমন হবে: http://localhost:5173', 'The address looks like http://localhost:5173']); return x.origin; };

  const send = async (method, path, body, { signal, raw } = {}) => {
    let r, j = null; try { r = await fetch((home ? '' : set.url) + '/b3/v1' + path, { method, signal, credentials: home ? 'same-origin' : 'omit', cache: 'no-store', headers: { ...(body && { 'Content-Type': 'application/json' }), ...(!home && set.token && { Authorization: 'Bearer ' + set.token }) }, body: body && JSON.stringify(body) }); } catch (e) { if (e.name === 'AbortError') throw oops('stop', ['থামানো হয়েছে', 'Stopped']); throw oops('off', OFF); }
    if (raw && r.ok) return r.blob(); try { j = await r.json(); } catch (_) { } if (!j) throw oops('off', OFF); // serve.js এ চললে এখানে 404 এর সাদা লেখা আসে
    if (r.ok) return j; const e = j.error || {}; if (e.code === 'login' && set.token) { set.token = ''; keep(); } throw oops(e.code || 'off', Array.isArray(e.message) ? e.message : OFF, { where: e.where, reasons: e.reasons });
  };
  B3.ai = {
    home, send, get url() { return home ? location.origin : set.url; }, get paired() { return home || !!set.token; },
    // 'on' (চলছে, ঢোকা আছে), 'login' (চলছে, ঢোকা নেই), 'off'
    look: async () => { try { const s = await send('GET', '/status'); return { at: 'on', ...s, admin: s.me.scopes.includes('admin') }; } catch (e) { return { at: ['login', 'bad_origin'].includes(e.code) ? 'login' : 'off' }; } },
    pair: async (url, code) => { set = { url: clean(url), token: '' }; const r = await send('POST', '/pair', { code: String(code).trim(), name: location.host }); set.token = r.token; keep(); },
    forget: async () => { try { await send('POST', '/logout'); } catch (_) { } set.token = ''; try { localStorage.removeItem(STORE); } catch (_) { } },
    // কাজ শেষ হওয়া পর্যন্ত অপেক্ষা
    wait: async (id, signal) => { for (;;) { const { job } = await send('GET', `/jobs/${id}?wait=20`, null, { signal }); if (job.finishedAt) return job; } }
  };
})(window.B3);
