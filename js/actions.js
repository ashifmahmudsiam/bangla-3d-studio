/* actions.js: চরিত্রের সব নড়াচড়া (অ্যাকশন) আর মুখের ভাব।
   নতুন অ্যাকশন যোগ করতে ACTIONS এ একটা লাইন লিখলেই হয়।
   মান রেডিয়ানে: f = সামনে, o = বাইরে, w = ভেতরে মোচড়, e = কনুই, k = হাঁটু */
(function (B3) {
  'use strict';
  const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2;
  const up = (x) => Math.max(0, x);

  B3.POSE0 = {
    y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 0, sy: 0, sz: 0, hx: 0, hy: 0, hz: 0,
    lf: 0, lo: 0.16, lw: 0.2, le: 0.22, rf: 0, ro: 0.16, rw: 0.2, re: 0.22,
    Lf: 0, Lo: 0.03, Lk: 0, Rf: 0, Ro: 0.03, Rk: 0
  };
  const breathe = () => ({}); // শ্বাস আর ছোট নড়াচড়া নিচের lifeAt থেকে আসে, সব অ্যাকশনের সাথেই চলে

  function gait(t, f, leg, arm, bob, lean, elbow) {
    const p = t * f * TAU, s = S(p);
    return {
      Lf: s * leg, Rf: -s * leg, Lk: up(-C(p + 0.5)) * 0 + up(C(p)) * leg * 1.35, Rk: up(-C(p)) * leg * 1.35,
      lf: -s * arm, rf: s * arm, le: elbow, re: elbow, lo: 0.14, ro: 0.14,
      y: Math.abs(C(p)) * bob - bob, sx: lean, sy: s * 0.1, hy: -s * 0.06, rz: s * 0.025
    };
  }
  const SIT = { y: -0.3, Lf: 1.5, Rf: 1.5, Lk: 1.45, Rk: 1.45, Lo: 0.08, Ro: 0.08 };
  const FLOOR = { y: -0.5, Lf: 1.35, Rf: 1.35, Lk: 2.1, Rk: 2.1, Lo: 0.75, Ro: 0.75 };

  // dur = টাইমলাইনে বসালে শুরুতে কত সেকেন্ড লম্বা হবে
  B3.ACTIONS = {
    idle: { n: ['দাঁড়ানো', 'Stand'], i: '🧍', dur: 3, f: breathe },
    walk: { n: ['হাঁটা', 'Walk'], i: '🚶', dur: 3, f: (t) => gait(t, 1.05, 0.55, 0.5, 0.025, 0.04, 0.35) },
    run: { n: ['দৌড়', 'Run'], i: '🏃', dur: 2, f: (t) => gait(t, 1.7, 0.95, 0.95, 0.07, 0.24, 1.5) },
    march: { n: ['কুচকাওয়াজ', 'March'], i: '🥾', dur: 4, f: (t) => ({ ...gait(t, 0.95, 0.75, 0.8, 0.02, -0.03, 0.12), hy: 0 }) },
    talk: { n: ['কথা বলার ভঙ্গি', 'Talk gesture'], i: '🗣️', dur: 3, f: (t) => ({ rf: 0.75 + 0.22 * S(t * 3.1), re: 1.25 + 0.3 * S(t * 4.3), rw: 0.1 + 0.3 * S(t * 2.3), lf: 0.35 + 0.2 * S(t * 2.2 + 1), le: 0.9 + 0.25 * S(t * 2.9), hx: 0.05 * S(t * 3.7), hy: 0.1 * S(t * 1.3), sy: 0.05 * S(t * 1.6) }) },
    explain: { n: ['দুই হাতে বোঝানো', 'Explain'], i: '👐', dur: 3, f: (t) => ({ rf: 0.8, lf: 0.8, ro: 0.35 + 0.2 * S(t * 2.6), lo: 0.35 + 0.2 * S(t * 2.6), re: 1.05, le: 1.05, rw: -0.15, lw: -0.15, hx: 0.06 * S(t * 2.6), hy: 0.08 * S(t) }) },
    wave: { n: ['হাত নাড়া', 'Wave'], i: '👋', dur: 2, f: (t) => ({ ro: 2.45, re: 0.5, rw: 1.5, rf: 0, rz: 0.03 * S(t * 4), hz: -0.08, ...{ ro: 2.4 + 0.28 * S(t * 9) } }) },
    salam: { n: ['সালাম', 'Salam'], i: '🤚', dur: 2, f: (t) => ({ rf: 1.0, ro: 0.75, rw: 0.95, re: 2.15, hx: 0.12, sx: 0.06, hy: 0.02 * S(t) }) },
    namaskar: { n: ['নমস্কার', 'Namaskar'], i: '🙏', dur: 2, f: () => ({ rf: 0.75, lf: 0.75, ro: 0.05, lo: 0.05, rw: 0.75, lw: 0.75, re: 1.65, le: 1.65, hx: 0.2, sx: 0.1 }) },
    pray: { n: ['মোনাজাত', 'Pray (munajat)'], i: '🤲', dur: 4, f: (t) => ({ rf: 0.95, lf: 0.95, ro: 0.08, lo: 0.08, rw: 0.42, lw: 0.42, re: 1.45, le: 1.45, hx: 0.22 + 0.02 * S(t * 1.5) }) },
    salute: { n: ['স্যালুট', 'Salute'], i: '💂', dur: 3, f: () => ({ ro: 1.55, rf: 0.35, rw: 1.35, re: 2.2, lo: 0.08, le: 0.05, sx: -0.05, hx: -0.04 }) },
    point: { n: ['সামনে দেখানো', 'Point forward'], i: '👉', dur: 2, f: (t) => ({ rf: 1.5 + 0.04 * S(t * 5), ro: 0.1, re: 0.05, hy: 0, sx: 0.05, sy: 0.12 }) },
    pointSide: { n: ['পাশে দেখানো', 'Point aside'], i: '👈', dur: 3, f: (t) => ({ ro: 1.5 + 0.05 * S(t * 4), rf: 0.25, re: 0.1, hy: -0.4 + 0.3 * S(t * 1.4), lf: 0.3, le: 0.7 }) },
    clap: { n: ['হাততালি', 'Clap'], i: '👏', dur: 2, f: (t) => { const k = 0.32 + 0.38 * (0.5 + 0.5 * S(t * 13)); return { rf: 1.05, lf: 1.05, ro: 0.05, lo: 0.05, rw: k, lw: k, re: 1.2, le: 1.2, y: 0.008 * S(t * 13), hx: -0.05 }; } },
    cheer: { n: ['জয়ধ্বনি', 'Cheer'], i: '🙌', dur: 2, f: (t) => { const j = Math.abs(S(t * 6)); return { y: 0.12 * j, ro: 2.65 + 0.15 * S(t * 12), lo: 2.65 - 0.15 * S(t * 12), re: 0.3, le: 0.3, Lk: 0.35 * (1 - j), Rk: 0.35 * (1 - j), Lf: 0.17 * (1 - j), Rf: 0.17 * (1 - j), hx: -0.15 }; } },
    fist: { n: ['স্লোগান', 'Slogan fist'], i: '✊', dur: 3, f: (t) => { const k = 0.5 + 0.5 * S(t * 7); return { rf: 2.2 + 0.75 * k, ro: 0.2, re: 1.1 - 0.95 * k, hx: -0.1, y: 0.02 * k, sx: 0.04 * k }; } },
    jump: { n: ['লাফ', 'Jump'], i: '🦘', dur: 1, f: (t) => { const p = (t % 1), a = up(S((p - 0.2) / 0.6 * PI)) * (p > 0.2 && p < 0.8 ? 1 : 0), c = p < 0.2 ? S(p / 0.2 * PI) : p > 0.8 ? S((p - 0.8) / 0.2 * PI) : 0; return { y: 0.55 * a - 0.1 * c, Lk: 0.9 * c + 0.5 * a, Rk: 0.9 * c + 0.5 * a, Lf: 0.45 * c + 0.2 * a, Rf: 0.45 * c + 0.2 * a, sx: 0.25 * c, ro: 0.2 + 1.7 * a, lo: 0.2 + 1.7 * a, rf: -0.6 * c, lf: -0.6 * c }; } },
    dance: { n: ['নাচ', 'Dance'], i: '💃', dur: 4, f: (t) => { const b = t * 5, s = S(b), h = S(b / 2); return { y: -0.03 + 0.03 * Math.abs(s), rz: 0.07 * s, ry: 0.35 * h, sz: -0.12 * s, hz: 0.13 * s, ro: 1.5 + 0.9 * h, re: 1.0 - 0.6 * h, rw: -0.6, rf: 0.3, lo: 1.5 - 0.9 * h, le: 1.0 + 0.6 * h, lw: -0.6, lf: 0.3, Lf: up(s) * 0.6, Lk: up(s) * 1.1, Rf: up(-s) * 0.6, Rk: up(-s) * 1.1 }; } },
    folk: { n: ['লোকনৃত্য (ঘোরা)', 'Folk spin dance'], i: '🌀', dur: 4, f: (t) => { const s = S(t * 6); return { ry: t * 2.4, y: 0.03 * Math.abs(s), ro: 2.3 + 0.2 * s, lo: 1.35, re: 0.7, le: 0.9, rw: -0.4, lw: -0.4, sz: 0.1, hz: -0.1, Lf: up(s) * 0.4, Lk: up(s) * 0.8, Rf: up(-s) * 0.4, Rk: up(-s) * 0.8 }; } },
    sit: { n: ['চেয়ারে বসা', 'Sit on chair'], i: '🪑', dur: 4, f: (t) => ({ ...breathe(t), ...SIT, rf: 0.62, lf: 0.62, re: 0.75, le: 0.75, rw: 0.1, lw: 0.1 }) },
    sitTalk: { n: ['বসে কথা বলা', 'Sit and talk'], i: '💺', dur: 4, f: (t) => ({ ...SIT, rf: 0.85 + 0.2 * S(t * 3), re: 1.3 + 0.3 * S(t * 4), lf: 0.62, le: 0.75, hy: 0.1 * S(t * 1.3), hx: 0.05 * S(t * 3.3) }) },
    floor: { n: ['মাটিতে বসা', 'Sit on ground'], i: '🧘', dur: 4, f: (t) => ({ ...breathe(t), ...FLOOR, sx: 0.06, rf: 0.55, lf: 0.55, re: 0.6, le: 0.6, ro: 0.3, lo: 0.3, y: FLOOR.y }) },
    read: { n: ['বসে পড়া', 'Sit and read'], i: '📖', dur: 5, f: (t) => ({ ...FLOOR, sx: 0.12, hx: 0.3 + 0.03 * S(t * 2), hy: 0.12 * S(t * 1.6), rf: 0.85, lf: 0.85, re: 1.05, le: 1.05, rw: 0.35, lw: 0.35 }) },
    hold: { n: ['দাঁড়িয়ে ধরে থাকা', 'Hold in hands'], i: '🤲', dur: 4, f: (t) => ({ ...breathe(t), rf: 0.7, lf: 0.7, re: 1.0, le: 1.0, rw: 0.4, lw: 0.4, hx: 0.12 }) },
    write: { n: ['বোর্ডে লেখা', 'Write on board'], i: '✍️', dur: 4, f: (t) => ({ rf: 1.85 + 0.1 * S(t * 7), ro: 0.2 + 0.18 * S(t * 1.7), re: 0.55 + 0.15 * S(t * 9), hx: -0.1, sy: 0.08 * S(t * 1.7) }) },
    think: { n: ['ভাবা', 'Think'], i: '🤔', dur: 3, f: (t) => ({ rf: 0.85, rw: 0.62, re: 2.25, ro: 0.05, lf: 0.5, lw: 1.1, le: 1.5, hx: -0.06 + 0.03 * S(t), hz: 0.12, hy: 0.12 }) },
    cry: { n: ['কান্না', 'Cry'], i: '😭', dur: 3, f: (t) => ({ rf: 1.25, lf: 1.25, rw: 0.5, lw: 0.5, re: 2.0, le: 2.0, hx: 0.32, sx: 0.18 + 0.03 * S(t * 11), y: 0.006 * S(t * 11) }) },
    laugh: { n: ['হো হো হাসি', 'Belly laugh'], i: '😂', dur: 2, f: (t) => ({ sx: -0.1 + 0.06 * S(t * 15), hx: -0.2 + 0.05 * S(t * 15), rf: 0.45, rw: 1.1, re: 1.5, lf: 0.45, lw: 1.1, le: 1.5, y: 0.01 * S(t * 15) }) },
    angry: { n: ['রাগ দেখানো', 'Angry'], i: '😠', dur: 2, f: (t) => ({ ro: 0.75, lo: 0.75, re: 1.5, le: 1.5, rw: 1.3, lw: 1.3, rf: -0.15, lf: -0.15, sx: 0.12, hx: 0.05, hy: 0.06 * S(t * 9), Rf: 0.25 * up(S(t * 6)), Rk: 0.5 * up(S(t * 6)) }) },
    scared: { n: ['ভয় পাওয়া', 'Scared'], i: '😨', dur: 2, f: (t) => ({ rf: 1.1, lf: 1.1, re: 2.0, le: 2.0, rw: 0.35, lw: 0.35, sx: -0.14, rz: 0.012 * S(t * 38), Lk: 0.3, Rk: 0.3, Lf: 0.15, Rf: 0.15, y: -0.02 }) },
    yes: { n: ['হ্যাঁ (মাথা নাড়া)', 'Nod yes'], i: '✅', dur: 1.5, f: (t) => ({ hx: 0.08 + 0.2 * S(t * 8) }) },
    no: { n: ['না (মাথা নাড়া)', 'Shake no'], i: '❌', dur: 1.5, f: (t) => ({ hy: 0.42 * S(t * 8) }) },
    shrug: { n: ['জানি না', 'Shrug'], i: '🤷', dur: 2, f: () => ({ rf: 0.4, lf: 0.4, ro: 0.55, lo: 0.55, re: 1.5, le: 1.5, rw: -0.8, lw: -0.8, hz: 0.18 }) },
    phone: { n: ['ফোনে কথা', 'Phone call'], i: '📞', dur: 4, f: (t) => ({ rf: 0.8, ro: 0.55, rw: 0.55, re: 2.35, hz: -0.08, hy: 0.08 * S(t), lf: 0.3 + 0.15 * S(t * 2), le: 0.8 }) },
    dig: { n: ['কোদাল চালানো', 'Dig (farming)'], i: '⛏️', dur: 4, f: (t) => { const k = 0.5 + 0.5 * S(t * 4); return { rf: 0.7 + 1.5 * k, lf: 0.7 + 1.5 * k, re: 0.45, le: 0.45, rw: 0.35, lw: 0.35, sx: 0.55 - 0.45 * k, Lf: 0.35, Lk: 0.4, Rf: -0.1, Rk: 0.25, y: -0.03 }; } },
    plant: { n: ['ধান রোপণ / কাটা', 'Plant / harvest'], i: '🌾', dur: 4, f: (t) => ({ sx: 1.05, hx: -0.35, rf: 1.15 + 0.35 * S(t * 4), re: 0.35, lf: 1.0, le: 0.5, Lk: 0.35, Rk: 0.35, Lf: 0.55, Rf: 0.5, y: -0.05 }) },
    row: { n: ['নৌকা বাওয়া', 'Row boat'], i: '🚣', dur: 5, f: (t) => { const s = S(t * 2.4); return { sx: 0.18 + 0.2 * s, rf: 1.1 + 0.35 * s, lf: 1.0 + 0.35 * s, re: 0.9 - 0.5 * s, le: 0.9 - 0.5 * s, rw: 0.4, lw: 0.4, Lf: 0.25, Rf: -0.2, Lk: 0.2, Rk: 0.15 }; } },
    drum: { n: ['ঢোল বাজানো', 'Play dhol'], i: '🥁', dur: 4, f: (t) => ({ rf: 0.55, lf: 0.55, ro: 0.45 + 0.16 * S(t * 14), lo: 0.45 - 0.16 * S(t * 14), re: 1.25, le: 1.25, rw: 0.5, lw: 0.5, hz: 0.09 * S(t * 7), y: 0.015 * Math.abs(S(t * 7)), rz: 0.03 * S(t * 7) }) },
    ektara: { n: ['একতারা / বাউল', 'Play ektara'], i: '🪕', dur: 5, f: (t) => ({ ro: 0.55, rf: 0.9, re: 2.0 + 0.14 * S(t * 12), rw: 0.2, lo: 2.3, le: 0.25, ry: 0.25 * S(t * 1.6), hx: -0.12, hz: 0.1 * S(t * 3.2), sz: 0.05 * S(t * 3.2) }) },
    ride: { n: ['রিকশা চালানো', 'Pedal rickshaw'], i: '🚲', dur: 4, f: (t) => { const p = t * 6; return { y: -0.02, sx: 0.32, hx: -0.22, rf: 0.95, lf: 0.95, re: 0.25, le: 0.25, ro: 0.2, lo: 0.2, Lf: 0.85 + 0.4 * S(p), Lk: 1.0 + 0.45 * S(p + 1), Rf: 0.85 - 0.4 * S(p), Rk: 1.0 - 0.45 * S(p + 1) }; } },
    kick: { n: ['বল লাথি', 'Kick ball'], i: '⚽', dur: 1.2, f: (t) => { const p = t % 1.2, k = p < 0.4 ? -S(p / 0.4 * PI / 2) * 0.7 : p < 0.7 ? -0.7 + (p - 0.4) / 0.3 * 2 : 1.3 * (1.2 - p) / 0.5; return { Rf: k, Rk: up(-k) * 1.3, sx: -0.1 * k, lf: k * 0.6, rf: -k * 0.5, lo: 0.5, ro: 0.5 }; } },
    eat: { n: ['খাওয়া', 'Eat'], i: '🍛', dur: 4, f: (t) => { const k = 0.5 + 0.5 * S(t * 3); return { ...FLOOR, sx: 0.12, rf: 0.6 + 0.45 * k, re: 0.9 + 1.4 * k, rw: 0.55, lf: 0.5, le: 0.6, hx: 0.12 }; } },
    sujud: { n: ['সিজদা', 'Prostrate'], i: '🕌', dur: 3, f: () => ({ y: -0.42, rx: 0.5, sx: 1.2, hx: -0.2, Lf: 1.55, Rf: 1.55, Lk: 2.45, Rk: 2.45, rf: 2.1, lf: 2.1, ro: 0.3, lo: 0.3, re: 0.9, le: 0.9 }) },
    handsFold: { n: ['হাত বেঁধে দাঁড়ানো', 'Hands folded'], i: '🧎', dur: 4, f: (t) => ({ ...breathe(t), rf: 0.55, lf: 0.55, re: 1.35, le: 1.35, rw: 1.05, lw: 1.05, hx: 0.24, hy: 0 }) },
    sleep: { n: ['শুয়ে ঘুমানো', 'Sleep'], i: '😴', dur: 5, f: (t) => ({ rx: -PI / 2, y: 0.17 + 0.006 * S(t * 1.6), z: 0.8, ro: 0.25, lo: 0.25, sx: 0.02 * S(t * 1.6) }) },
    fall: { n: ['পড়ে যাওয়া', 'Fall down'], i: '💫', dur: 3, f: (t) => { const k = Math.min(1, t / 0.6), e = k * k; return { rx: -PI / 2 * e, y: 0.17 * e, z: 0.5 * e, ro: 0.2 + 1.2 * e, lo: 0.2 + 1.2 * e, Lf: 0.4 * S(k * PI), Rf: 0.2 * S(k * PI) }; } },
    fly: { n: ['উড়া', 'Fly'], i: '🦸', dur: 4, f: (t) => ({ rx: 1.15, y: 0.7 + 0.08 * S(t * 2), z: -0.6, hx: -0.75, rf: 2.9, re: 0.05, lf: 0.1, le: 0.1, Lf: -0.1 + 0.07 * S(t * 5), Rf: -0.1 - 0.07 * S(t * 5) }) }
  };

  /* ---------- স্বভাব: মাথা চুলকানো, হাই তোলা, গোঁফে তা দেওয়া... ----------
     r: [ছোঁয়া] মানে হাত শরীরের কোন জায়গায় যাবে (B3.SPOTS)। মাথা ছোট-বড়, টুপি-দাড়ি যা-ই হোক, character.js মেপে ঠিক জায়গায় হাত নেয়।
     T(জায়গা, [x,y,z] ছোট নড়াচড়া) = খালি হাত দিয়ে; T2 = দুই হাত। m: মুখের ভাব। */
  // [মাথা h নাকি শরীর s, দিক x (হাতের দিকে +), y, z, শরীরে উচ্চতা, কনুই কোন দিকে]
  B3.SPOTS = {
    crown: ['h', 0.62, 0.8, 0.12], temple: ['h', 0.95, 0.4, 0.25], ear: ['h', 1, -0.05, 0.02], nape: ['h', 0.55, -0.12, -0.9], brow: ['h', 0.1, 0.42, 1], eye: ['h', 0.38, 0.05, 1],
    nose: ['h', 0.04, -0.22, 1], lip: ['h', 0.16, -0.38, 1], mouth: ['h', 0.03, -0.46, 1], chin: ['h', 0.05, -0.85, 0.8],
    hip: ['s', 1, 0, 0.1, 0.03, [1, 0, -0.25]], back: ['s', 0.15, 0, -1, 0.06, [1, 0, -0.9]], belly: ['s', 0.1, 0, 1, 0.12, [1, -0.5, 0]], cross: ['s', -0.75, 0, 0.8, 0.2, [0.8, -0.7, 0.2]], front: ['s', 0.12, 0, 1, 0.16, [1, -0.6, -0.1]], lap: ['s', 0.1, 0, 1, 0.02, [1, -0.3, -0.2]]
  };
  const T = (at, m = [0, 0, 0], k = 1) => [{ at, m, k, s: -1, any: true }], T2 = (at, f = () => [0, 0, 0], k = 1) => [{ at, m: f(-1), k, s: -1 }, { at, m: f(1), k, s: 1 }];
  const sm = (a, b, t) => B3.smooth((t - a) / (b - a)), burst = (t, f) => S(t * f) * B3.smooth((S(t * 2.3) + 0.75) / 0.3);
  const HABITS = {
    scratchHead: { n: ['মাথা চুলকানো', 'Scratch head'], i: '🤔', dur: 2.6, f: (t) => ({ r: T('crown', [0.03 * burst(t, 17), 0.012 * burst(t, 17), 0.02 * S(t * 3)]), hz: 0.14 + 0.015 * burst(t, 17), hx: 0.07, hy: -0.08, m: { lx: 0.5, ly: 0.6, by: 0.4, s: 0 } }) },
    scratchNape: { n: ['ঘাড় চুলকানো', 'Scratch neck'], i: '😅', dur: 2.6, f: (t) => ({ r: T('nape', [0.02 * S(t * 3), 0.03 * burst(t, 15), 0]), hz: -0.08, hx: 0.16, hy: 0.12, m: { s: 0.7, lx: -0.6, ly: -0.3, by: 0.3 } }) },
    scratchEar: { n: ['কান চুলকানো', 'Scratch ear'], i: '👂', dur: 2.2, f: (t) => ({ r: T('ear', [0, 0.022 * burst(t, 18), 0.018 * burst(t, 18)]), hz: 0.2, m: { eo: 0.45, s: 0.2 } }) },
    chinRub: { n: ['থুতনি-দাড়িতে হাত বোলানো', 'Stroke chin / beard'], i: '🧔', dur: 3, f: (t) => ({ r: T('chin', [0, -0.03 + 0.03 * S(t * 4), 0.01]), hx: -0.05, hy: 0.12, hz: 0.06, m: { lx: 0.5, ly: 0.5, ba: 0.3, eo: 0.8, s: 0 } }) },
    mustache: { n: ['গোঁফে তা দেওয়া', 'Twirl moustache'], i: '🥸', dur: 3, f: (t) => ({ r: T('lip', [0.035 + 0.018 * C(t * 7), 0.018 * S(t * 7), 0]), hx: -0.1, hy: -0.1, sx: -0.05, m: { s: 1, ba: 0.6, eo: 0.7, lx: -0.4 } }) },
    fixHair: { n: ['চুল ঠিক করা', 'Fix hair'], i: '💇', dur: 2.4, f: (t) => ({ r: T('temple', [0, 0.05 * S(t * 4), -0.05 * S(t * 4)]), hz: 0.1, hy: 0.15, m: { s: 0.8, by: 0.3 } }) },
    wipeSweat: { n: ['ঘাম মোছা', 'Wipe sweat'], i: '😓', dur: 2.2, f: (t) => ({ r: T('brow', [0.13 * S(t * 3.4), 0, 0.012]), hx: -0.08, hy: 0.06 * S(t * 3.4), sx: 0.05, m: { eo: 0.45, o: 0.25, s: -0.1, by: 0.3 } }) },
    rubEyes: { n: ['চোখ কচলানো', 'Rub eyes'], i: '🥱', dur: 2.4, f: (t) => ({ r: T2('eye', (s) => [0.016 * C(t * 9), 0.016 * S(t * 9 + s), 0]), hx: 0.12, m: { eo: 0.05, s: -0.1 } }) },
    yawn: { n: ['হাই তোলা', 'Yawn'], i: '🥱', dur: 3.2, f: (t) => { const k = sm(0.2, 1.1, t) * (1 - sm(2.2, 3, t)); return { r: T('mouth', [0, 0, 0.05], sm(0.3, 0.9, t)), hx: -0.22 * k, sx: -0.07 * k, lo: 0.16 + 0.3 * k, m: { o: k, eo: 1 - 0.93 * k, by: 0.7 * k, s: 0 } }; } },
    stretch: { n: ['আড়মোড়া ভাঙা', 'Stretch'], i: '🙆', dur: 2.8, f: (t) => { const k = sm(0, 0.9, t) * (1 - sm(2.1, 2.8, t)); return { ro: 0.16 + 2.65 * k, lo: 0.16 + 2.65 * k, re: 0.22 + 0.5 * k, le: 0.22 + 0.3 * k, sx: -0.14 * k, hx: -0.2 * k, sz: 0.12 * k * S(t * 2.2), m: { eo: 1 - 0.9 * k, o: 0.35 * k, by: 0.4 * k } }; } },
    sneeze: { n: ['হাঁচি দেওয়া', 'Sneeze'], i: '🤧', dur: 2, f: (t) => { const a = sm(0, 0.85, t) * (1 - sm(0.9, 1, t)), b = sm(0.9, 1.02, t) * (1 - sm(1.25, 1.8, t)); return { r: T('nose', [0, -0.02, 0.03], sm(0.75, 1, t)), hx: -0.28 * a + 0.32 * b, sx: -0.1 * a + 0.32 * b, y: -0.02 * b, Lf: 0.12 * b, Rf: 0.12 * b, Lk: 0.24 * b, Rk: 0.24 * b, m: { o: 0.45 * a + 0.6 * b, eo: 1 - 0.6 * a - 0.95 * b, by: 0.8 * a, ba: -0.4 * a, s: -0.2 } }; } },
    cough: { n: ['কাশি দেওয়া', 'Cough'], i: '😷', dur: 2.2, f: (t) => { const b = up(S(t * 11)) * (S(t * 2.6) > -0.1 ? 1 : 0.15); return { r: T('mouth', [0, 0, 0.03]), sx: 0.1 + 0.09 * b, hx: 0.12 + 0.1 * b, m: { o: 0.55 * b, eo: 0.35, ba: -0.4, s: -0.3 } }; } },
    pickNose: { n: ['নাক খোঁটা', 'Pick nose'], i: '👃', dur: 2.6, f: (t) => ({ r: T('nose', [0.008 * S(t * 7), -0.012 + 0.008 * C(t * 7), 0]), hx: -0.05, hz: 0.05, m: { ly: 0.5, lx: 0.4, s: 0.1, eo: 0.85 } }) },
    nailBite: { n: ['নখ কামড়ানো', 'Bite nails'], i: '😬', dur: 2.6, f: (t) => ({ r: T('mouth', [0.01 * S(t * 5), 0.008 * S(t * 15), 0]), hx: 0.1, hy: 0.1 * S(t * 1.7), sx: 0.04, m: { lx: S(t * 2.4), ba: -0.7, by: 0.4, s: -0.3 } }) },
    facepalm: { n: ['কপালে হাত', 'Facepalm'], i: '🤦', dur: 2.6, f: (t) => ({ r: T('brow', [0, -0.05, 0]), hx: 0.26, hy: 0.07 * S(t * 3), sx: 0.06, m: { eo: 0.08, s: -0.4, ba: -0.3 } }) },
    hayHay: { n: ['কপাল চাপড়ানো (হায় হায়)', 'Slap forehead'], i: '😩', dur: 2.4, f: (t) => ({ r: T('brow', [0, 0.02, 0.13 * up(S(t * 8))]), hx: 0.1 - 0.08 * up(S(t * 8)), sx: 0.05, hy: 0.06 * S(t * 2), m: { ba: -1, by: 0.6, s: -0.8, o: 0.35, eo: 0.7 } }) },
    holdEars: { n: ['কান ধরা (মাফ চাওয়া)', 'Hold ears (sorry)'], i: '🙉', dur: 3, f: (t) => ({ r: T2('ear'), hx: 0.16, hz: 0.05 * S(t * 2), m: { ba: -0.8, s: -0.4, ly: 0.4, by: 0.4 } }) },
    earSquat: { n: ['কান ধরে ওঠবস', 'Ear-hold squats'], i: '🏋️', dur: 4, f: (t) => { const k = 0.5 - 0.5 * C(t * 3.4); return { r: T2('ear'), y: -0.3 * (1 - C(0.98 * k)), z: -0.27 * S(0.98 * k), Lf: 0.98 * k, Rf: 0.98 * k, Lk: 1.02 * k, Rk: 1.02 * k, sx: 0.3 * k, m: { ba: -0.7, s: -0.4, by: 0.3 } }; } },
    akimbo: { n: ['কোমরে হাত', 'Hands on hips'], i: '🧍‍♀️', dur: 4, f: (t) => ({ r: T2('hip'), sx: -0.03, hy: 0.08 * S(t * 1.1), Ro: 0.09, Lo: 0.09 }) },
    crossArms: { n: ['বুকে হাত ভাঁজ', 'Cross arms'], i: '🙅', dur: 4, f: (t) => ({ r: T2('cross', (s) => [0, s * 0.03, 0.012 + s * 0.012]), sx: -0.03, hy: 0.08 * S(t), hx: -0.03 }) },
    handsBack: { n: ['পেছনে হাত রাখা', 'Hands behind back'], i: '🚶‍♂️', dur: 4, f: (t) => ({ r: T2('back', (s) => [0, s * 0.02, 0]), sx: -0.04, hy: 0.1 * S(t * 0.9) }) },
    rubHands: { n: ['হাত কচলানো', 'Rub hands'], i: '🫱', dur: 3, f: (t) => ({ r: T2('front', (s) => [0, 0.03 * s * S(t * 9), 0.05]), sx: 0.08, hx: 0.06, hz: 0.06 * S(t * 2), m: { s: 0.9, ba: 0.4, eo: 0.8 } }) },
    bellyRub: { n: ['পেটে হাত বোলানো', 'Rub belly'], i: '😋', dur: 3, f: (t) => ({ r: T('belly', [0.05 * C(t * 4), 0.045 * S(t * 4), 0]), sx: -0.06, hx: 0.12, m: { s: 1, eo: 0.6 } }) },
    shy: { n: ['লজ্জা পাওয়া', 'Shy'], i: '☺️', dur: 3, f: (t) => ({ r: T2('lap', (s) => [0, 0.01 * s * S(t * 5), 0.02]), hx: 0.24, hy: 0.28, hz: 0.12, sy: 0.16 * S(t * 2.2), Ro: -0.02, Lo: 0, m: { s: 0.9, bl: 1.2, ly: -0.6, lx: 0.5, eo: 0.7 } }) },
    shiver: { n: ['শীতে কাঁপা', 'Shiver'], i: '🥶', dur: 3, f: (t) => ({ r: T2('cross', (s) => [0, s * 0.03 + 0.025 * S(t * 6), 0.012 + s * 0.012]), rz: 0.012 * S(t * 40), hx: 0.12 + 0.012 * S(t * 43), sx: 0.12, Lk: 0.2, Rk: 0.2, Lf: 0.1, Rf: 0.1, y: -0.008, m: { o: 0.2 + 0.12 * S(t * 30), ba: -0.6, eo: 0.7, s: -0.4, bl: 0 } }) },
    lookAround: { n: ['এদিক-ওদিক তাকানো', 'Look around'], i: '👀', dur: 3.2, f: (t) => { const k = Math.tanh(2.2 * S(t * 1.96)); return { hy: 0.55 * k, sy: 0.1 * k, hx: -0.03, m: { lx: 0.7 * k, by: 0.25 } }; } },
    footTap: { n: ['পা ঠোকা (অপেক্ষা)', 'Tap foot'], i: '👟', dur: 3, f: (t) => { const k = up(S(t * 10)); return { Rf: 0.12 + 0.13 * k, Rk: 0.02 + 0.05 * k, Ro: 0.1, sz: 0.03, hz: -0.05, m: { ly: 0.5, lx: 0.6, s: 0 } }; } },
    watch: { n: ['হাতঘড়ি দেখা', 'Check watch'], i: '⌚', dur: 2.2, f: () => ({ lf: 0.95, lw: 0.75, le: 1.55, hx: 0.24, hy: 0.16, m: { ly: -0.7, by: 0.2, s: 0 } }) },
    doze: { n: ['ঝিমানো', 'Doze off'], i: '😪', dur: 5.2, f: (t) => { const u = (t % 2.6) / 2.6, k = B3.smooth(u / 0.8) * (1 - B3.smooth((u - 0.86) / 0.06)); return { hx: 0.02 + 0.42 * k, sx: 0.07 * k, hz: 0.1 * k, m: { eo: 0.85 - 0.81 * B3.smooth(k / 0.35), s: 0, by: u > 0.86 ? 0.8 : 0 } }; } }
  };
  for (const k in HABITS) B3.ACTIONS[k] = { ...HABITS[k], g: 'habit' };


  /* ---------- পেশা আর রোজকার কাজ (হাতে মানানসই জিনিস থাকলে সবচেয়ে ভালো দেখায়) ---------- */
  // H('mouth', [..]) = ডান হাতই যাবে, হাতে জিনিস থাকলেও
  const H = (at, m = [0, 0, 0], k = 1, s = -1) => [{ at, m, k, s }], wrapPi = (a) => a - TAU * Math.round(a / TAU);
  const WORK = {
    batting: { n: ['ব্যাট করা', 'Bat (cricket)'], i: '🏏', dur: 2.4, f: (t) => { const p = t % 2.4, b = sm(0.5, 0.95, p) * (1 - sm(1.05, 1.25, p)), h = sm(1.08, 1.32, p) * (1 - sm(1.8, 2.3, p)), tap = p < 0.5 ? 0.05 * S(p * 25) : 0; return { ry: -0.55, sx: 0.3 - 0.12 * h, sy: -0.45 * b + 0.55 * h, hy: 0.45, hx: -0.1, rf: 0.55 + tap - 0.75 * b + 1.5 * h, lf: 0.6 + tap - 0.55 * b + 1.45 * h, rw: 0.4, lw: 0.45, re: 0.35 + 0.9 * b, le: 0.35 + 0.7 * b, Lf: 0.3 + 0.3 * h, Rf: 0.05 - 0.2 * h, Lk: 0.35, Rk: 0.35, Lo: 0.12, Ro: 0.16, y: -0.03 }; } },
    bowling: { n: ['বল করা', 'Bowl (cricket)'], i: '🎳', dur: 2, f: (t) => { const p = t % 2, k = sm(0.35, 1.05, p), e = 1 - sm(1.5, 2, p), a = sm(0, 0.35, p); return { rf: wrapPi((-0.6 * a - 4.9 * k) * (p > 1.5 ? 1 : 1)) * (p > 1.2 ? e : 1), re: 0.1, ro: 0.1, lf: 2.4 * a * (1 - k), le: 0.3, sx: -0.12 * a * (1 - k) + 0.4 * k * e, y: 0.1 * S(PI * sm(0.3, 0.8, p)), Lf: 0.8 * a * (1 - k) + 0.35 * k * e, Lk: 0.6 * a * (1 - k) + 0.2 * k * e, Rf: -0.35 * k * e, Rk: 0.45 * k * e, m: { by: 0.2, s: 0 } }; } },
    sweep: { n: ['ঝাড়ু দেওয়া', 'Sweep'], i: '🧹', dur: 4, f: (t) => { const s = S(t * 4.2); return { sx: 0.62, hx: -0.12, sy: 0.16 * s, rf: 0.75, ro: 0.25 + 0.4 * s, re: 0.25, lf: -0.25, le: 1.1, lo: 0.3, Lf: 0.4, Rf: 0.3, Lk: 0.3, Rk: 0.3, y: -0.03 }; } },
    cook: { n: ['রান্না করা (খুন্তি নাড়া)', 'Cook (stir)'], i: '🍳', dur: 4, f: (t) => ({ sx: 0.16, hx: 0.24, rf: 0.8 + 0.14 * S(t * 5), ro: 0.12 + 0.16 * C(t * 5), re: 0.85 + 0.12 * C(t * 5), rw: 0.2, lf: 0.55, le: 0.95, lw: 0.3, hy: 0.05 * S(t * 1.3), m: { s: 0.6 } }) },
    typing: { n: ['বসে কম্পিউটারে কাজ', 'Sit and type'], i: '⌨️', dur: 4, f: (t) => ({ ...SIT, sx: 0.1, hx: 0.14, hy: 0.06 * S(t * 0.9), rf: 0.72 + 0.035 * S(t * 19), lf: 0.72 + 0.035 * S(t * 23 + 1), re: 1.02 + 0.05 * S(t * 21), le: 1.02 + 0.05 * S(t * 17 + 2), rw: 0.3, lw: 0.3, m: { ly: -0.4, s: 0.2 } }) },
    sew: { n: ['বসে সেলাই মেশিন চালানো', 'Sew on a machine'], i: '🧵', dur: 4, f: (t) => ({ ...SIT, sx: 0.2, hx: 0.24, rf: 0.8 + 0.08 * S(t * 2.6), lf: 0.8 + 0.08 * S(t * 2.6), re: 0.85 - 0.12 * S(t * 2.6), le: 0.85 - 0.12 * S(t * 2.6), rw: 0.3, lw: 0.3, Rk: 1.45 + 0.08 * S(t * 9), Lk: 1.45 - 0.08 * S(t * 9), m: { ly: -0.5, s: 0.15 } }) },
    hammering: { n: ['হাতুড়ি পেটানো', 'Hammer'], i: '🔨', dur: 3, f: (t) => { const u = (t * 1.7) % 1, k = u < 0.65 ? B3.smooth(u / 0.65) : 1 - B3.smooth((u - 0.65) / 0.16); return { sx: 0.28 - 0.1 * k, hx: 0.12, rf: 0.6 + 1.05 * k, re: 0.45 + 0.85 * k, rw: 0.15, lf: 0.75, le: 0.7, lw: 0.4, Lf: 0.3, Lk: 0.3, Rk: 0.2, y: -0.02, m: { ba: 0.4, s: 0 } }; } },
    paintWall: { n: ['রং করা', 'Paint'], i: '🎨', dur: 4, f: (t) => ({ rf: 1.45 + 0.4 * S(t * 2.6), ro: 0.15 + 0.1 * S(t * 0.9), re: 0.5 - 0.2 * S(t * 2.6), hx: -0.12 * S(t * 2.6), lf: 0.45, le: 1.2, sy: 0.08 * S(t * 0.9), m: { s: 0.5 } }) },
    teaPick: { n: ['চা-পাতা তোলা', 'Pick tea leaves'], i: '🍃', dur: 4, f: (t) => { const a = up(S(t * 4)), b = up(-S(t * 4)); return { sx: 0.24, hx: 0.24, hy: 0.12 * S(t * 2), rf: 0.7 + 0.35 * a, lf: 0.7 + 0.35 * b, re: 0.75 - 0.35 * a, le: 0.75 - 0.35 * b, ro: 0.22, lo: 0.22, rw: 0.2, lw: 0.2, m: { ly: -0.5, s: 0.5 } }; } },
    throwNet: { n: ['জাল ফেলা', 'Cast a net'], i: '🎣', dur: 3, f: (t) => { const p = t % 3, b = sm(0, 0.8, p) * (1 - sm(0.95, 1.2, p)), h = sm(0.95, 1.25, p) * (1 - sm(2.1, 2.9, p)); return { sy: -0.65 * b + 0.45 * h, sx: 0.08 + 0.22 * h, rf: 0.5 - 0.4 * b + 1.15 * h, lf: 0.5 + 0.2 * b + 1.1 * h, ro: 0.2 + 0.5 * b + 0.3 * h, lo: 0.1 + 0.3 * h, re: 0.8 - 0.65 * h, le: 0.8 - 0.6 * h, rw: 0.2, lw: 0.4 * (1 - h), Lf: 0.25 + 0.2 * h, Lk: 0.25, Rf: -0.15 * h, Rk: 0.2, y: -0.02 }; } },
    takePhoto: { n: ['ছবি তোলা', 'Take a photo'], i: '📸', dur: 2.6, f: (t) => ({ r: T2('eye', (s) => [s * 0.05 - 0.03, 0, 0.1]), hx: 0.04, sx: 0.06 + 0.02 * S(t * 2), Lf: 0.15, Rf: -0.1, m: { eo: 0.7, s: 0.3 } }) },
    drink: { n: ['চুমুক দেওয়া (চা/পানি)', 'Sip a drink'], i: '☕', dur: 3.2, f: (t) => { const k = sm(0.2, 0.9, t % 3.2) * (1 - sm(2.1, 2.8, t % 3.2)); return { rf: 0.6, re: 1.35, rw: 0.35, r: H('mouth', [-0.02, -0.02, 0.1], k), hx: -0.12 * k, m: { o: 0.12 * k, eo: 1 - 0.5 * k, s: 0.4 } }; } },
    singMic: { n: ['মাইকে গান গাওয়া', 'Sing with a mic'], i: '🎤', dur: 4, f: (t) => ({ r: H('mouth', [-0.03, -0.07, 0.1]), lo: 0.7 + 0.45 * S(t * 1.5), lf: 0.6 + 0.25 * S(t * 1.5 + 1), le: 0.75, lw: -0.3, sz: 0.06 * S(t * 2.2), hz: 0.09 * S(t * 2.2 + 0.5), hx: -0.06, rz: 0.02 * S(t * 2.2), m: { by: 0.3 + 0.3 * S(t * 1.5), eo: 0.75 } }) },
    callOut: { n: ['হাঁক দেওয়া', 'Call out loud'], i: '📣', dur: 2.6, f: (t) => { const k = up(S(t * 4.8)); return { r: T2('mouth', (s) => [s * 0.11, 0.01, 0.03]), hx: -0.12 - 0.05 * k, sx: -0.06 + 0.05 * k, m: { o: 0.35 + 0.55 * k, by: 0.4, eo: 0.8 } }; } },
    stopHand: { n: ['হাত তুলে থামানো', 'Stop signal'], i: '✋', dur: 2.5, f: (t) => ({ rf: 1.5, re: 0.12 + 0.03 * S(t * 3), ro: 0.08, hx: -0.04, sx: -0.03, lo: 0.2, m: { ba: 0.5, s: -0.2 } }) },
    checkup: { n: ['রোগী দেখা', 'Examine a patient'], i: '🩺', dur: 4, f: (t) => ({ sx: 0.24, hx: 0.16, hz: 0.08, rf: 1.05 + 0.08 * S(t * 1.6), re: 0.35, ro: 0.05 + 0.12 * S(t * 0.8), lf: 0.5, le: 1.1, lw: 0.35, m: { s: 0.5, ly: -0.4 } }) },
    carryHead: { n: ['মাথায় বোঝা ধরা', 'Hold a load on the head'], i: '🧺', dur: 4, f: (t) => ({ r: T2('crown', (s) => [s * 0.06, 0.05, -0.02]), sx: -0.03, hy: 0.04 * S(t), m: { s: 0.2 } }) },
    pushCart: { n: ['ঠেলা দেওয়া', 'Push'], i: '🛒', dur: 4, f: (t) => { const g = gait(t, 0.8, 0.42, 0, 0.015, 0.34, 0.4); return { ...g, rf: 1.2, lf: 1.2, re: 0.45, le: 0.45, hx: -0.2, hy: 0, sy: 0.04 * S(t * 5), m: { ba: 0.3, s: 0 } }; } },
    pullRope: { n: ['দড়ি টানা', 'Pull a rope'], i: '🪢', dur: 3, f: (t) => { const k = 0.5 + 0.5 * S(t * 3.4); return { rx: -0.14 * k, sx: 0.1 - 0.2 * k, rf: 1.25 - 0.25 * k, lf: 1.35 - 0.25 * k, re: 0.35 + 0.8 * k, le: 0.25 + 0.8 * k, rw: 0.35, lw: 0.35, Lf: 0.45, Lk: 0.35, Rf: 0.1, Rk: 0.35, y: -0.05, m: { ba: 0.6, s: -0.3, eo: 0.7 } }; } },
    handshake: { n: ['হাত মেলানো', 'Shake hands'], i: '🤝', dur: 2.2, f: (t) => ({ rf: 1.12 + 0.09 * S(t * 11), re: 0.26 - 0.08 * S(t * 11), rw: 0.12, ro: 0.05, sx: 0.09, hx: 0.05, m: { s: 1, by: 0.3 } }) },
    hug: { n: ['জড়িয়ে ধরা', 'Hug'], i: '🤗', dur: 3, f: (t) => { const k = sm(0, 0.7, t); return { rf: 1.3, lf: 1.3, ro: 0.6 - 0.45 * k, lo: 0.6 - 0.45 * k, rw: 0.2 + 0.35 * k, lw: 0.2 + 0.35 * k, re: 0.35 + 0.65 * k, le: 0.35 + 0.65 * k, sx: 0.1, hz: 0.14 * k, rz: 0.02 * S(t * 2), m: { s: 1, eo: 1 - 0.7 * k, bl: 0.8 } }; } }
  };
  for (const k in WORK) B3.ACTIONS[k] = { ...WORK[k], g: 'work' };

  // এগুলো শুধু হাত-মাথার কাজ, তাই হাঁটতে হাঁটতেও করা যায়
  const UPPER = new Set('talk explain wave salam namaskar salute point pointSide clap fist think yes no shrug phone hold ektara drum pray write laugh cry scared handsFold'.split(' ').concat(Object.keys(HABITS).filter((k) => !['earSquat', 'footTap'].includes(k)), 'takePhoto drink singMic callOut stopHand carryHead handshake'.split(' ')));
  const LEGS = new Set(['y', 'Lf', 'Lo', 'Lk', 'Rf', 'Ro', 'Rk', 'rz', 'z']);

  /* ক্লিপগুলো মিলিয়ে মসৃণ ভঙ্গি */
  B3.poseAt = (clips, t, moving, speed) => {
    const out = { ...B3.POSE0, R: [], M: [] };
    const mix = (p, w, keepLegs) => { for (const k in B3.POSE0) if (!(keepLegs && LEGS.has(k))) out[k] += ((p[k] ?? B3.POSE0[k]) - out[k]) * w; };
    mix(breathe(t), 1);
    if (moving > 0) {
      const run = speed > 2.7;
      // চলার গতির সাথে পায়ের গতি মেলানো, পা যেন না পিছলায়
      mix((run ? B3.ACTIONS.run : B3.ACTIONS.walk).f(t * B3.clamp(speed / (run ? 3.6 : 1.35), 0.6, 1.8)), moving);
    }
    for (const c of [...clips].sort((a, b) => a.start - b.start)) {
      const a = B3.ACTIONS[c.action], FADE = a && a.g === 'habit' ? 0.45 : 0.28; // স্বভাব ধীরে শুরু, ধীরে শেষ
      if (!a || t < c.start || t > c.start + c.dur + FADE) continue;
      const w = B3.smooth((t - c.start) / FADE + (c.start <= 0 && !c.auto ? 1 : 0)) * (1 - B3.smooth((t - c.start - c.dur) / FADE)), v = a.f((t - c.start) * (c.speed || 1));
      mix(v, w, moving > 0.2 && UPPER.has(c.action));
      out.R.forEach((r) => (r.w *= 1 - w)); if (v.r) for (const r of v.r) out.R.push({ ...r, w: w * r.k }); if (v.m) out.M.push([v.m, w]); // হাতের ছোঁয়া আর মুখের ভাব
    }
    return out;
  };

  /* ---------- মুখের ভাব ---------- */
  // wk=ডান চোখ টেপা, by=ভ্রু উঁচু, ba=ভ্রু বাঁকা, eo=চোখ খোলা, s=হাসি, o=মুখ খোলা, lx/ly=তাকানো, tr=অশ্রু, bl=গাল লাল
  B3.FACE0 = { by: 0, ba: 0, eo: 1, s: 0.35, o: 0, lx: 0, ly: 0, tr: 0, bl: 0.35, wk: 0 };
  B3.FACES = {
    normal: { n: ['স্বাভাবিক', 'Normal'], i: '🙂', f: {} },
    happy: { n: ['খুশি', 'Happy'], i: '😊', f: { s: 1, by: 0.35, bl: 0.8 } },
    laugh: { n: ['হাসি', 'Laughing'], i: '😆', f: { s: 1, o: 0.75, eo: 0.22, by: 0.5, bl: 0.9 } },
    sad: { n: ['মন খারাপ', 'Sad'], i: '😔', f: { s: -0.7, ba: -0.8, eo: 0.72, ly: -0.5, bl: 0.1 } },
    cry: { n: ['কান্না', 'Crying'], i: '😢', f: { s: -1, o: 0.35, ba: -1, eo: 0.45, tr: 1 } },
    angry: { n: ['রাগ', 'Angry'], i: '😡', f: { s: -0.6, ba: 1, by: -0.4, eo: 0.8, bl: 0.7 } },
    surprise: { n: ['অবাক', 'Surprised'], i: '😮', f: { s: 0, o: 0.85, by: 1, eo: 1.2 } },
    fear: { n: ['ভয়', 'Afraid'], i: '😱', f: { s: -0.5, o: 0.5, by: 0.9, ba: -0.8, eo: 1.2, bl: 0 } },
    sleepy: { n: ['ঘুম', 'Sleeping'], i: '😴', f: { eo: 0.04, s: 0.1, by: 0.1 } },
    think: { n: ['চিন্তা', 'Thinking'], i: '🤨', f: { lx: 0.7, ly: 0.7, s: -0.1, ba: 0.3, by: 0.3 } },
    sly: { n: ['দুষ্টু', 'Mischievous'], i: '😏', f: { ba: 0.7, s: 0.9, eo: 0.6, lx: 0.6 } },
    excited: { n: ['উত্তেজিত', 'Excited'], i: '🤩', f: { s: 1, o: 0.6, by: 0.9, eo: 1.18, bl: 0.9 } },
    love: { n: ['মায়া', 'Loving'], i: '🥰', f: { s: 1, eo: 0.12, by: 0.45, ba: -0.25, bl: 1.2 } },
    wink: { n: ['চোখ টেপা', 'Wink'], i: '😉', f: { s: 1, wk: 0.95, by: 0.3, bl: 0.6 } },
    proud: { n: ['গর্ব', 'Proud'], i: '😌', f: { s: 0.9, eo: 0.1, by: 0.5, ba: 0.15, bl: 0.5 } },
    worried: { n: ['দুশ্চিন্তা', 'Worried'], i: '😟', f: { s: -0.45, ba: -0.9, by: 0.35, eo: 1.02, ly: 0.2, bl: 0.1 } },
    disgust: { n: ['বিরক্ত', 'Annoyed'], i: '😒', f: { s: -0.5, ba: 0.45, by: -0.2, eo: 0.5, lx: -0.8 } },
    tired: { n: ['ক্লান্ত', 'Tired'], i: '😩', f: { s: -0.35, o: 0.18, ba: -0.6, eo: 0.4, ly: -0.4, bl: 0.2 } },
    shout: { n: ['চিৎকার', 'Shouting'], i: '🗯️', f: { s: 0.1, o: 1, ba: 0.6, by: 0.2, eo: 0.9, bl: 0.8 } }
  };
  B3.faceAt = (clips, t, seed) => {
    const out = { ...B3.FACE0 };
    for (const c of clips) {
      const f = B3.FACES[c.face];
      if (!f || t < c.start || t > c.start + c.dur + 0.2) continue;
      const w = B3.smooth((t - c.start) / 0.2 + (c.start <= 0 ? 1 : 0)) * (1 - B3.smooth((t - c.start - c.dur) / 0.2));
      for (const k in out) out[k] += ((f.f[k] ?? B3.FACE0[k]) - out[k]) * w;
    }
    return out;
  };

  /* ---------- জীবন্ত ভাব: শ্বাস, পলক, চাউনি, শরীরের দোলা ---------- */
  // শুধু সময় t, চরিত্রের সংখ্যা ph আর বয়স থেকে হিসাব, তাই প্রিভিউ আর ভিডিও একই হয়। ph আলাদা বলে সবাই এক তালে নড়ে না
  const rnd = (n) => { const x = S(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  B3.lifeAt = (t, ph, years) => {
    const T = t + ph * 37 + 50, per = (years < 13 ? 2.4 : years < 60 ? 3.3 : 3.9) * (0.94 + 0.12 * rnd(ph * 91)), u = (T / per) % 1;
    const b = u < 0.4 ? B3.smooth(u / 0.4) : 1 - B3.smooth((u - 0.4) / 0.48); // টেনে নেওয়া, ছাড়া, একটু থামা
    // চাউনি: একটু পরপর চট করে চোখ সরে
    const look = (k, q) => (rnd(k + q) < 0.4 ? 0 : (rnd(k * 1.7 + q + 9) - 0.5) * 0.8), g = Math.floor(T / 1.7), e = B3.smooth((T - g * 1.7 - rnd(g + 3) * 0.8) / 0.1), gaze = (q) => look(g - 1, q) + (look(g, q) - look(g - 1, q)) * e;
    // পলক: অনিয়মিত, মাঝে মাঝে পরপর দুবার
    const i = Math.floor(T / 3), at = T - i * 3 - 0.2 - rnd(i) * 2.2, lid = (d) => (d > 0 && d < 0.17 ? Math.abs(d - 0.085) / 0.085 * 0.94 + 0.06 : 1);
    return { b, lx: gaze(0.31), ly: gaze(0.77) * 0.5, lid: lid(at) * (rnd(i + 0.4) > 0.78 ? lid(at - 0.27) : 1), sway: S(T * 0.62) * 0.7 + S(T * 0.27 + 1) * 0.5, turn: S(T * 0.43) * 0.6 + S(T * 0.71 + 2) * 0.4, tilt: S(T * 0.36 + 4) };
  };
  /* ---------- নিজে থেকে স্বভাব: চুপচাপ দাঁড়িয়ে থাকলে মাঝে মাঝে মাথা চুলকায়, হাই তোলে... ---------- */
  // কথা, কাজ বা হাঁটার সময় করে না। শুধু o আর t থেকে হিসাব, তাই ভিডিও প্রতিবার একই। এডিটর থেমে থাকলে live ঘড়ি ধরে চলে
  const AUTO = {
    kid: 'scratchHead scratchHead lookAround footTap scratchEar pickNose yawn bellyRub rubEyes',
    man: 'scratchHead lookAround akimbo crossArms handsBack scratchNape wipeSweat yawn footTap',
    woman: 'scratchHead lookAround fixHair crossArms wipeSweat yawn scratchEar',
    old: 'scratchHead cough handsBack lookAround doze scratchNape rubEyes yawn'
  }, SAFE = new Set('scratchHead lookAround akimbo crossArms handsBack fixHair scratchEar'.split(' '));
  const WOMEN = new Set(['frock', 'saree', 'blouse', 'kameez', 'borka']);
  B3.habitClips = (o, d, t, live, paused) => {
    const p = o.p, h = p.habit || 'auto'; if (h === 'none' || p.still || o.att) return [];
    const T = paused ? live : t, ph = o._hs ?? B3.charSeed(o.id), P = 10, k = Math.floor((T + ph * P) / P);
    let a = h; const s = k * P - ph * P + 1 + rnd(k * 3.7 + ph * 57) * 4.5;
    if (h === 'auto' || !B3.ACTIONS[h]) {
      const y = B3.yearsOf(p), L = AUTO[y < 14 ? 'kid' : y >= 60 ? 'old' : WOMEN.has(p.top) || p.lash ? 'woman' : 'man'].split(' ');
      if (y >= 14 && p.beard && p.beard !== 'none') L.push('chinRub', 'chinRub'); if (y >= 14 && /mustache|gonf/.test(p.beard || '')) L.push('mustache', 'mustache');
      a = L[Math.floor(rnd(k * 1.3 + ph * 91) * L.length)];
    }
    const A = B3.ACTIONS[a], e = s + A.dur; if (T < s || T > e + 0.45) return [];
    const x = paused ? t : s, z = paused ? t : e, hit = (c) => c.start < z + 0.4 && c.start + c.dur > x - 0.4;
    if (!paused && (s < 0 || e > d.dur) || o.acts.some(hit) || o.says.some(hit)) return [];
    if (!SAFE.has(a) && o.faces.some(hit)) return [];
    if (o.keys.length > 1) for (let i = 0; i <= 4; i++) if (B3.speedAt(o, x + (z - x) * i / 4) > 0.05) return [];
    const full = (v) => v && v !== 'none', r = A.f(0.5).r; if (r && (p.dhol || (r.length > 1 ? full(p.hand) || full(p.hand2) : full(p.hand) && full(p.hand2)))) return [];
    return [{ action: a, start: t - (T - s), dur: A.dur, auto: true }];
  };
})(window.B3);
