/* creator/vrm.js: VRM (0.x আর 1.0) চরিত্র। VRM আসলে GLB, সাথে লেখা থাকে কোন হাড় কোনটা আর কোন ভাবে মুখের কোন অংশ নড়ে।
   B3.readVRM(gltf): সেই তালিকা ধরে হাড়ের নাম ঠিক করে (upchar.js তখন সব কাজ চালায়) আর মুখের ভাব mesh.userData.vrm এ রাখে।
   ফেরত: { ver, title, by, license, credit, bones, faces } বা null (VRM নয়)। চুল-কাপড়ের দোল (spring bone) এখনো চলে না। */
(function (B3) {
  'use strict';
  const FACE = { aa: 'A', a: 'A', ih: 'I', i: 'I', ou: 'U', u: 'U', ee: 'E', e: 'E', oh: 'O', o: 'O', blink: 'blink', happy: 'smile', joy: 'smile', angry: 'angry', sad: 'sad', sorrow: 'sad', surprised: 'brow' };
  const one = (v, n = 120) => String(v ?? '').replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, n);
  B3.readVRM = async (g) => {
    const j = g.parser && g.parser.json, X = (j && j.extensions) || {}, V1 = X.VRMC_vrm, V0 = X.VRM; if (!V1 && !V0) return null;
    const node = (i) => (Number.isInteger(i) ? g.parser.getDependency('node', i) : null), hb = V1 ? Object.entries((V1.humanoid || {}).humanBones || {}).map(([k, v]) => [k, v && v.node]) : ((V0.humanoid || {}).humanBones || []).map((b) => [b.bone, b.node]);
    /* হাড় */
    const mine = new Map(); for (const [k, i] of hb) { const o = await node(i); if (o && /^[a-zA-Z]{2,30}$/.test(k)) mine.set(o, k); } const was = new Map();
    (g.scene || g.scenes[0]).traverse((o) => { if (o.isMesh) return; const k = mine.get(o), n = k || (o.name ? 'x_' + o.name + '_ctrl' : ''); if (n && n !== o.name) { if (o.name) was.set(o.name, n); o.name = n; } }); // অন্য হাড়ের নাম যেন হাত-পা বলে ভুল না হয়
    for (const a of g.animations || []) for (const t of a.tracks) { const m = /^([^.]+)(\..+)$/.exec(t.name); if (m && was.has(m[1])) t.name = was.get(m[1]) + m[2]; }
    /* মুখ */
    let faces = 0; const put = (o, k, i, w) => { if (!o || !(w > 0)) return; o.traverse((m) => { if (!m.isMesh || !m.morphTargetInfluences || !(i < m.morphTargetInfluences.length)) return; const q = (m.userData.vrm = m.userData.vrm || {}); (q[k] = q[k] || []).push([i, Math.min(1, w)]); faces++; }); };
    if (V1) for (const [n, e] of Object.entries((V1.expressions || {}).preset || {})) { const k = FACE[n.toLowerCase()]; if (k) for (const b of (e && e.morphTargetBinds) || []) put(await node(b.node), k, b.index, b.weight ?? 1); }
    else { const holds = (mi) => (j.nodes || []).map((n, i) => (n.mesh === mi ? i : -1)).filter((i) => i >= 0); for (const e of (V0.blendShapeMaster || {}).blendShapeGroups || []) { const k = FACE[String(e.presetName || e.name || '').toLowerCase()]; if (k) for (const b of e.binds || []) for (const i of holds(b.mesh)) put(await node(i), k, b.index, (b.weight ?? 100) / 100); } }
    const m = (V1 || V0).meta || {}, title = one(m.name || m.title), by = one((m.authors || [m.author]).filter(Boolean).join(', ')), license = one(m.licenseUrl || m.otherLicenseUrl || m.licenseName, 200), only = /onlyauthor/i.test(m.avatarPermission || m.allowedUserName || ''), biz = V1 ? !/personalNonProfit/.test(m.commercialUsage || 'personalNonProfit') : m.commercialUssageName === 'Allow';
    return { ver: V1 ? 1 : 0, title, by, license, only, biz, bones: mine.size, faces, credit: ['VRM: ' + (title || '?'), by && 'by ' + by, license].filter(Boolean).join(' · ') };
  };
})(window.B3);
