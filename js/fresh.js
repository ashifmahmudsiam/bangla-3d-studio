/* fresh.js: ওয়েবসাইট হালনাগাদ হলে ব্রাউজারের জমানো পুরোনো ফাইল ধরে নতুনটা খোলে।
   GitHub Pages ফাইল ১০ মিনিট জমিয়ে রাখতে বলে; তাই জমানো ফাইলের ETag সার্ভারের সাথে মেলানো হয়।
   হাতে কোনো version নম্বর লিখতে হয় না। কেউ কাজ শুরু করে দিলে পাতা আর নিজে থেকে খোলা হয় না। */
(function () {
  'use strict';
  if (location.protocol !== 'https:') return;
  let busy = false; const mark = () => { busy = true; };
  ['pointerdown', 'keydown'].forEach((k) => addEventListener(k, mark, { capture: true, once: true }));
  addEventListener('load', async () => {
    const page = location.href.split(/[?#]/)[0], files = [page, ...[...document.querySelectorAll('script[src^="js/"], link[rel="stylesheet"]')].map((e) => e.src || e.href)];
    const tag = async (u, cache) => { const r = await fetch(u, { cache }); await r.arrayBuffer(); return r.ok ? r.headers.get('etag') : null; };
    try {
      // আগে জমানোটা, তারপর সার্ভারেরটা; দ্বিতীয় ডাকেই জমানো ফাইল নতুন হয়ে যায়
      const changed = (await Promise.all(files.map(async (u) => { const a = await tag(u, 'force-cache'), b = await tag(u, 'no-cache'); return a && b && a.replace('W/', '') !== b.replace('W/', '') ? b : ''; }))).filter(Boolean).join();
      if (!changed || busy || sessionStorage.getItem('b3fresh') === changed) return;
      sessionStorage.setItem('b3fresh', changed); location.reload();
    } catch (e) { /* ইন্টারনেট না থাকলে যা আছে তা-ই চলুক */ }
  });
})();
