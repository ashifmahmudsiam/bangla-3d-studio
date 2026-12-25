/* soundwork.js: দ্বিতীয় core এ (Web Worker) চলে, পাতার script তালিকায় নেই; audio.js এর B3.offload এটা খোলে।
   গান তৈরি আর বয়স-আবেগের কণ্ঠের হিসাব এখানে হয়, তাই ততক্ষণ পর্দা আটকায় না। হিসাবের কোড আলাদা নয়: একই audio.js, voice.js, voicework.js।
   ওই তিন ফাইলের শুরুতে (কাজ ডাকার আগে) document বা THREE ছোঁয়া যাবে না, নইলে এটা খুলবে না আর আগের মতো মূল core এই হবে। */
'use strict';
self.window = self;
self.B3 = { lang: 'bn', T: (x) => (Array.isArray(x) ? x[0] : x), clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, k) => a + (b - a) * k };
onmessage = ({ data: d }) => {
  try {
    if (d.rng) { B3.rng = (0, eval)('(' + d.rng + ')'); B3.smooth = (0, eval)('(' + d.smooth + ')'); importScripts('audio.js', 'voice.js', 'voicework.js'); return postMessage({ up: true }); } // rng আর smooth kit.js এরটাই
    let o; if (d.snd) o = { m: B3.MUSIC, a: B3.AMB, s: B3.SFX }[d.snd[0]][d.snd.slice(2)].f();
    else { if (d.kind) B3.addVoice(d.kind[0], d.kind[1]); o = d.clean ? B3.cleanVoice(d.x, d.sr) : d.x; if (d.tag) o = B3.ageVoice(o, d.sr, d.tag); }
    o = o.length === o.buffer.byteLength / 4 ? o : o.slice(); postMessage({ id: d.id, o }, [o.buffer]);
  } catch (e) { postMessage({ id: d.id, err: String(e && e.message || e) }); }
};
