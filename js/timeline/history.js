/* timeline/history.js: Undo / Redo এর নির্দেশ-খাতা (Command History)।
   প্রতিটা কাজ একটা ঘর: { label নাম, snap কাজের পরের অবস্থা, v0/v1 কাজের আগে ও পরে কোন দৃশ্য, সময় আর বাছাই ছিল }।
   snap এ দৃশ্যগুলো আলাদা লেখা হিসেবে থাকে; যে দৃশ্য বদলায়নি তার লেখা আগের ঘরের সাথে ভাগ করা, তাই লম্বা ভিডিওতেও মেমোরি কম লাগে।
   পুরো অবস্থা রাখা হয় বলে উল্টো হিসাব ভুল হওয়ার সুযোগ নেই: Undo মানে হুবহু আগের প্রজেক্ট */
(function (B3) {
  'use strict';
  const LIMIT = 200, BYTES = 40e6;
  B3.History = class {
    constructor() { this.a = []; this.i = -1; }
    snap(p, old) {
      const { scenes, ...rest } = p, head = JSON.stringify(rest), was = old ? old.sc : [];
      const sc = scenes.map((s, i) => { const x = JSON.stringify(s); for (const j of [i, i - 1, i + 1]) if (was[j] === x) return was[j]; return was.find((y) => y === x) || x; });
      return { head: old && old.head === head ? old.head : head, sc };
    }
    static same(a, b) { return a.head === b.head && a.sc.length === b.sc.length && a.sc.every((x, i) => x === b.sc[i]); }
    static open(s) { return { ...JSON.parse(s.head), scenes: s.sc.map((x) => JSON.parse(x)) }; }
    reset(p) { this.a = [{ label: ['শুরু', 'Start'], snap: this.snap(p), v0: null, v1: null }]; this.i = 0; }
    // কিছু না বদলালে false। merge: পরপর একই ছোট কাজ (যেমন তীর চেপে সরানো) এক ঘরেই জমে
    push(p, label, v0, v1, merge) {
      const top = this.a[this.i], s = this.snap(p, top && top.snap), now = Date.now(); if (top && B3.History.same(s, top.snap)) return false; this.a.splice(this.i + 1);
      if (merge && top && top.merge === merge && now - top.at < 900 && this.i > 0) { Object.assign(top, { snap: s, v1, at: now }); return true; }
      this.a.push({ label: label || ['বদল', 'Change'], snap: s, v0, v1, merge, at: now }); while (this.a.length > LIMIT || (this.a.length > 12 && this.bytes() > BYTES)) this.a.shift(); this.i = this.a.length - 1; return true;
    }
    bytes() { const seen = new Set(); let n = 0; for (const e of this.a) for (const x of [e.snap.head, ...e.snap.sc]) if (!seen.has(x)) { seen.add(x); n += x.length; } return n; }
    now() { return B3.History.open(this.a[this.i].snap); }
    can(d) { const e = this.a[d < 0 ? this.i : this.i + 1]; return (d < 0 ? this.i > 0 : !!e) ? e.label : null; }
    go(d) { return this.jump(this.i + Math.sign(d)); }
    jump(j) { if (j < 0 || j >= this.a.length || j === this.i) return null; const back = j < this.i, e = this.a[back ? j + 1 : j]; this.i = j; return { p: this.now(), view: back ? e.v0 : e.v1, label: e.label }; }
  };
})(window.B3);
