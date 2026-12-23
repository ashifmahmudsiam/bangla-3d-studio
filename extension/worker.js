/* worker.js: আইকনে চাপলে খোলা পাতাটা একবার দেখে 3D মডেলের তালিকা নেয়, তারপর app.html খোলে।
   পাতা দেখা হয় শুধু চাপ দিলে (activeTab), আর কোনো পাতায় নিজে থেকে কিছু চলে না। */
function scan() {
  const uids = new Map(), files = new Map(), EXT = /\.(glb|gltf|fbx|obj|stl|dae|ply|3mf|usdz|blend|zip)$/i;
  const add = (u) => { let x; try { x = new URL(u, location.href); } catch (_) { return null; } return /^https?:$/.test(x.protocol) ? x : null; };
  for (const a of [location, ...document.querySelectorAll('a[href]')]) {
    const x = add(a.href); if (!x) continue;
    if (/(^|\.)sketchfab\.com$/.test(x.hostname)) { const m = /\/(?:3d-models|models)\/(?:.*-)?([0-9a-f]{32})(?:\/|$)/.exec(x.pathname); if (m) uids.set(m[1], 1); continue; }
    if (x.hostname === 'github.com') x.pathname = x.pathname.replace(/^(\/[^/]+\/[^/]+)\/blob\//, '$1/raw/');
    const e = EXT.exec(x.pathname); if (!e || a === location || (x.hostname === 'github.com' && !x.pathname.includes('/raw/') && !x.pathname.includes('/releases/'))) continue;
    x.hash = ''; let n = x.pathname.split('/').pop(); try { n = decodeURIComponent(n); } catch (_) { /* নামটা যেমন আছে */ } files.set(x.href, { url: x.href, name: n, ext: e[1].toLowerCase() });
  }
  return { title: document.title, host: location.hostname, uids: [...uids.keys()].slice(0, 500), files: [...files.values()].slice(0, 1000) };
}

chrome.action.onClicked.addListener(async (tab) => {
  let page = null; try { const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scan }); page = r && r.result; } catch (_) { /* Chrome এর নিজের পাতা দেখা যায় না */ }
  await chrome.storage.session.set({ page }); await chrome.tabs.create({ url: 'app.html', index: tab.index + 1 });
});
