/* human/acting.js: অভিনয় সাজানো। দৃশ্যের কথা পড়ে কার মুখে কী ভাব, কী হাতের কাজ, কে কার দিকে তাকাবে, শ্রোতা কখন মাথা নাড়বে আর ক্যামেরা কোথায়, তার প্রস্তাব।
   ফল শুধু সহকারীর হুকুমের তালিকা (js/assist.js এর CMDS), তাই যাচাই, আগে-পরে ছবি, বাছাই আর এক Undo ওখান থেকেই আসে। AI লাগে না, ইন্টারনেট লাগে না। */
(function (B3) {
  'use strict';
  const r2 = (x) => Math.round(x * 100) / 100, act = (k) => k && B3.ACTIONS[k];
  const ASK = /[?？]|(^|\s)(কেন|কি|কী|কোথায়|কখন|কীভাবে|কিভাবে|কত|কে|why|what|where|when|how|who)(\s|$|\?)/i, NO = /(^|\s)(না|নাহ|নয়|নেই|কখনো না|no|never|not)([\s,।!?]|$)/i, YES = /^(হ্যাঁ|হ্যা|হুম|জি|জ্বি|আচ্ছা|ঠিক আছে|yes|okay|ok|sure)([\s,।!?]|$)/i, THERE = /(ওই যে|ঐ যে|ওখানে|ওদিকে|ঐদিকে|ওইদিকে|over there|look at)/i;
  B3.acting = {
    // এক কথার ভাব: { act, face }
    read: (text) => { const s = String(text || ''), S = B3.story, r = S && S.moodOf && S.moodOf(s); let a = r ? r[1] : '', f = r ? r[2] : ''; if (!a) a = THERE.test(s) ? 'point' : YES.test(s) ? 'yes' : NO.test(s) ? 'no' : ''; if (!f) f = /!/.test(s) ? 'excited' : ASK.test(s) ? 'think' : 'smile'; if (!a) a = ASK.test(s) ? 'shrug' : s.length > 34 ? 'explain' : 'talk'; return { act: act(a) ? a : 'talk', face: B3.FACES[f] ? f : 'normal' }; },
    // দৃশ্য -> হুকুম
    plan: (d, o = {}) => {
      const ppl = d.objs.filter((x) => x.kind === 'char' && !x.hide), says = ppl.flatMap((x) => (x.says || []).map((c) => ({ who: x, s: c.start, d: c.dur, text: c.text || (c.tts && c.tts.text) || '' }))).filter((x) => x.s < d.dur - 0.3).sort((a, b) => a.s - b.s), out = []; const gone = (x, a, b) => (x.trips || []).some((q) => a < q.start + q.dur && b > q.start) || !!x.att;
      const free = (x, a, b) => !(x.acts || []).some((c) => c.start < b && c.start + c.dur > a) && !gone(x, a, b), busy = new Map(), far = (a, b) => { const p = B3.trs(a, 0).p, q = B3.trs(b, 0).p; return Math.hypot(p[0] - q[0], p[2] - q[2]); };
      says.forEach((L, i) => {
        const m = B3.acting.read(L.text), end = Math.min(d.dur, L.s + L.d), before = says[i - 1], to = (before && before.who !== L.who && before.who) || (says.slice(i + 1).find((x) => x.who !== L.who) || {}).who || ppl.filter((x) => x !== L.who).sort((a, b) => far(L.who, a) - far(L.who, b))[0];
        out.push({ op: 'mood', who: L.who.id, face: m.face, at: r2(L.s), dur: r2(end - L.s + 0.5) }); if (free(L.who, L.s, end)) out.push({ op: 'action', who: L.who.id, act: m.act, at: r2(L.s), dur: r2(Math.max(0.6, end - L.s)) }); if (to) out.push({ op: 'look', who: L.who.id, to: to.id, at: r2(L.s), dur: r2(end - L.s) });
        for (const x of ppl) if (x !== L.who && far(x, L.who) < 7) { out.push({ op: 'look', who: x.id, to: L.who.id, at: r2(L.s), dur: r2(end - L.s) }); const n = L.s + L.d * 0.62; if (L.d > 2.6 && free(x, n, n + 1.2) && !says.some((q) => q.who === x && q.s < n + 1.2 && q.s + q.d > n) && !(busy.get(x.id) > n)) { out.push({ op: 'action', who: x.id, act: m.act === 'no' || m.face === 'angry' ? 'idle' : 'yes', at: r2(n), dur: 1.1 }); busy.set(x.id, n + 4); } } // শ্রোতা তাকায়, মাঝে মাঝে মাথা নাড়ে
      });
      if (o.camera && !(d.cam.lock)) { let last = null; says.forEach((L, i) => { if (last === L.who.id && i) return; last = L.who.id; out.push({ op: 'shot', kind: i === 0 && ppl.length > 1 ? 'wide' : L.d > 2.2 ? 'close' : 'mid', who: L.who.id, at: r2(Math.max(0, L.s - 0.15)), dur: r2(Math.max(1, Math.min(L.d + 0.4, d.dur - L.s))) }); }); }
      return out.filter((c) => c.act !== 'idle').slice(0, 60);
    }
  };
})(window.B3);
