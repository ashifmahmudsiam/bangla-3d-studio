/* template.js: manifest এর {{নাম}} এ মান বসানো আর উত্তর থেকে ঘর তোলা। এখানে কোনো কোড চলে না। */
'use strict';
const VARS = ['text', 'system', 'model', 'voice', 'lang', 'speed', 'schema', 'image', 'images', 'width', 'height', 'maxOutput', 'person', 'seconds', 'secs', 'frames', 'aspect'], ONE = /^\{\{(\w+)\}\}$/, ALL = /\{\{(\w+)\}\}/g;
// "{{x}}" একা থাকলে আসল মান (সংখ্যা, তালিকা) বসে, মান না থাকলে ঘরটাই বাদ; লেখার মাঝে থাকলে লেখা হয়ে বসে
const fill = (v, vars) => {
  if (typeof v === 'string') { const m = ONE.exec(v); return m ? vars[m[1]] : v.replace(ALL, (_, k) => String(vars[k] ?? '')); }
  if (Array.isArray(v)) return v.map((x) => fill(x, vars)).filter((x) => x !== undefined);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, vars)]).filter(([, x]) => x !== undefined)); return v;
};
// manifest এ '|' দিয়ে কয়েকটা পথ দেওয়া যায়; প্রথম যেটায় মান আছে সেটাই
const fillPath = (p, vars) => p.replace(ALL, (_, k) => (k === 'model' ? String(vars[k] ?? '').split('/').map(encodeURIComponent).join('/') : encodeURIComponent(String(vars[k] ?? ''))));
const used = (v) => (typeof v === 'string' ? [...v.matchAll(/\{\{([^}]*)\}\}/g)].map((m) => m[1]) : v && typeof v === 'object' ? Object.values(v).flatMap(used) : []);
const pick = (o, path) => path.split('.').reduce((a, k) => (a !== null && typeof a === 'object' && Object.hasOwn(a, k) ? a[k] : undefined), o);
module.exports = { VARS, fill, fillPath, used, pick };
