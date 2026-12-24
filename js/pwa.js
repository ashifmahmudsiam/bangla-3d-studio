/* pwa.js: sw.js চালু করা, আর "ফোনে বসান" (install) এর সুযোগ মনে রাখা। file:// এ কিছুই করে না */
(function (B3) {
  'use strict';
  const P = B3.pwa = { can: false, ask: async () => { if (!P.ev) return false; const e = P.ev; P.ev = null; P.can = false; e.prompt(); return (await e.userChoice).outcome === 'accepted'; }, on: () => { } };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); P.ev = e; P.can = true; P.on(); }); addEventListener('appinstalled', () => { P.can = false; P.on(); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('sw', e.message)));
})(window.B3);
