/* policy.js: একটা ধাপ যেতে পারবে কি না। টাকার তালা এই এক জায়গায়, আর প্রতিটা request পাঠানোর ঠিক আগে দেখা হয়।
   নিশ্চিত না হলে উত্তর "না"। Paid Mode এখনো নেই (Phase 6), তাই mode যা-ই লেখা থাক paid কিছু যায় না। */
'use strict';
const BAD = ['bad_key', 'payment'];
// null = যেতে পারে, নইলে কারণ
const money = (model, cred) => { if (model.cost === 'paid') return 'paid_off'; if (model.cost !== 'free') return 'cost_unknown'; if (!model.verifiedAt) return 'not_verified'; if (cred && cred.billing === 'enabled') return 'billing_on'; if (cred && cred.billing !== 'none') return 'billing_unknown'; return null; };
const fit = (model, { lang, size }) => { if (!model.languages.includes('*') && !model.languages.includes(lang)) return 'language'; if (model.maxChars && size > model.maxChars) return 'too_long'; return null; };
// এক provider এর অনেক key থাকলে যেটা প্রথমে যোগ্য শুধু সেটাই। সীমা শেষ হলে অন্য key তে ঘোরানো হয় না: তাতে কোম্পানির শর্ত ভাঙতে পারে
const choose = (manifest, model, creds, pinned) => {
  if (manifest.auth.type === 'none') return { cred: null, why: money(model, null) }; const c = creds.filter((x) => x.provider === manifest.id && (!pinned || x.id === pinned)); if (!c.length) return { why: money(model, null) || 'no_key' }; let first = null;
  for (const x of c) { const why = !x.enabled ? 'key_off' : BAD.includes(x.status) ? x.status : money(model, x); if (!why) return { cred: x, why: null }; first = first || why; } return { why: first };
};
module.exports = { money, fit, choose };
