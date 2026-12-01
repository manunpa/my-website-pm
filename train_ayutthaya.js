/* =====================================================================
   อยุธยา: อาคารสถานีทรงไทย + เมืองเก่ารอบสถานี (วัดร้าง เจดีย์ ปรางค์ พระพุทธรูป)
   เป็นฉากแต่งเชิงศิลป์ให้ได้บรรยากาศกรุงเก่า ไม่ใช่ตำแหน่ง/สัดส่วนจริงของโบราณสถาน
   พิกัดในกลุ่ม: x = ตามแนวราง, y = ขึ้น, +z = หันเข้าราง (เมื่ออยู่ฝั่ง o > 0)
   ชิ้นส่วนทุกชุดถูกรวมเป็นตาข่ายเดียวต่อวัสดุ (bake) → รายละเอียดเยอะแต่วาดเร็ว
   ===================================================================== */
export function createAyutthaya(api) {
  const { THREE, mat, canvasTex, trackPoint, geo, station, cityLit, rnd, DT } = api;
  const S = station.s, R = 1500;   // รัศมีย่านเมืองเก่าตามแนวราง

  /* ---------------- วัสดุ ---------------- */
  const T = (w, h, draw, rx = 1, ry = 1) => { const t = canvasTex(w, h, draw, true); t.repeat.set(rx, ry); return t; };
  const brickDraw = (base, seed) => (g, w, h) => {
    const r = rnd(seed); g.fillStyle = "#8d7a66"; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 16, row++) for (let x = -(row % 2) * 16; x < w; x += 32) { g.fillStyle = `hsl(${base + r() * 12},${38 + r() * 24}%,${30 + r() * 20}%)`; g.fillRect(x + 1, y + 1, 30, 14); }
    for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,45,25,${0.1 + r() * 0.25})` : `rgba(225,215,195,${0.1 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 22, 3 + r() * 14, r() * 3, 0, 7); g.fill(); }
  };
  const DS = { side: THREE.DoubleSide };
  const m = (c, o) => mat(c, Object.assign({ roughness: 0.85 }, o));
  const M = {
    brick: m(0xffffff, { map: T(256, 256, brickDraw(10, 41), 3, 2) }),
    brickD: m(0xcbb8a8, { map: T(256, 256, brickDraw(6, 77), 2, 2) }),
    stucco: m(0xded5c2, { map: T(256, 256, (g, w, h) => { const r = rnd(9); g.fillStyle = "#e8e0cc"; g.fillRect(0, 0, w, h); for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(${60 + r() * 60},${55 + r() * 50},${40 + r() * 30},${r() * 0.22})`; g.fillRect(r() * w, r() * h, 2 + r() * 9, 2 + r() * 20); } }, 2, 2) }),
    white: m(0xf6f1e6, { roughness: 0.6 }), cream: m(0xf3dfa6, { roughness: 0.7 }), stone: m(0x9b968c), moss: m(0x6f7a45),
    gold: m(0xe0b23c, { metalness: 0.75, roughness: 0.3, emissive: 0x3a2a08 }), saffron: m(0xf08a16, { roughness: 0.7 }),
    red: m(0x8e1f1a, { roughness: 0.55 }), wood: m(0x6a3a1f, { roughness: 0.6 }), green: m(0x1f6a48, { roughness: 0.55 }),
    tile: m(0xffffff, { map: T(128, 128, (g, w, h) => { g.fillStyle = "#c4501f"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = "rgba(60,10,0,.4)"; g.fillRect(0, y + 12, w, 4); for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { g.fillStyle = "rgba(255,200,120,.28)"; g.fillRect(x, y, 3, 12); } } }, 0.5, 0.5), roughness: 0.55 }),
    paving: m(0xffffff, { map: T(256, 256, (g, w, h) => { const r = rnd(5); g.fillStyle = "#a9988a"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(18,${18 + r() * 18}%,${48 + r() * 14}%)`; g.fillRect(x + 1, y + 1, 30, 30); } }, 8, 4) }),
    soil: m(0x9a7a55), lawn: m(0x6f9a3c), water: m(0x3f6a62, { roughness: 0.12, metalness: 0.5 }),
    leaf: m(0x3f7a2c), leafD: m(0x2c5a24), trunk: m(0x6b5440), lotus: m(0xe86a9a), black: m(0x1c1c1e), blue: m(0x1f4fb0), gray: m(0x8f8f93), glow: m(0xffe3a0, { emissive: 0xffc860, emissiveIntensity: 0.6 })
  };
  const ground = m(0xffffff, { map: T(512, 512, (g, w, h) => { const r = rnd(61); g.fillStyle = "#71983f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { const k = r(); g.fillStyle = k < 0.5 ? `hsla(85,45%,${28 + r() * 20}%,.5)` : k < 0.82 ? `hsla(65,40%,${40 + r() * 15}%,.45)` : `hsla(30,35%,${40 + r() * 15}%,.45)`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 16, 2 + r() * 9, r() * 3, 0, 7); g.fill(); } }), vertexColors: true, roughness: 0.95 });
  // กลางคืน: ส่องไฟโบราณสถาน
  [M.brick, M.brickD, M.stucco, M.white].forEach((x) => { x.emissive = new THREE.Color(0x5a3208); x.emissiveMap = x.map || null; x.emissiveIntensity = 0; cityLit.push(x); });

  /* ---------------- ชิ้นพื้นฐาน ---------------- */
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 12), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
    cone: new THREE.ConeGeometry(1, 1, 10), ball: new THREE.SphereGeometry(1, 14, 10), ico: new THREE.IcosahedronGeometry(1, 1),
    hoop: new THREE.TorusGeometry(1, 0.12, 6, 20)
  };
  const add = (p, geom, material, x, y, z, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(geom, material); me.position.set(x, y, z); me.scale.set(sx, sy, sz); p.add(me); return me; };
  const box = (p, material, w, h, d, x, y, z) => add(p, G.box, material, x, y + h / 2, z, w, h, d);   // y = ฐานล่าง
  const cyl = (p, material, r, h, x, y, z, g = G.cyl) => add(p, g, material, x, y + h / 2, z, r, h, r);
  const cone = (p, material, r, h, x, y, z) => add(p, G.cone, material, x, y + h / 2, z, r, h, r);
  const lathe = (p, material, pts, x, y, z, seg = 24) => add(p, new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), material, x, y, z);
  const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };

  // รวมทุกชิ้นเป็นตาข่ายเดียวต่อวัสดุ
  function bake(src) {
    src.updateMatrixWorld(true);
    const by = new Map();
    src.traverse((o) => {
      if (!o.isMesh) return;
      const ge = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); ge.applyMatrix4(o.matrixWorld);
      if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(ge);
    });
    const out = new THREE.Group();
    by.forEach((list, material) => {
      const geom = new THREE.BufferGeometry();
      [["position", 3], ["normal", 3], ["uv", 2]].forEach(([name, n]) => {
        const arr = new Float32Array(list.reduce((a, g) => a + g.attributes.position.count * n, 0)); let k = 0;
        list.forEach((g) => { arr.set(g.attributes[name].array, k); k += g.attributes.position.count * n; });
        geom.setAttribute(name, new THREE.BufferAttribute(arr, n));
      });
      list.forEach((g) => g.dispose());
      const me = new THREE.Mesh(geom, material); me.castShadow = true; me.receiveShadow = true; out.add(me);
    });
    return out;
  }

  /* ---------------- โบราณสถาน ---------------- */
  // เจดีย์ทรงระฆัง (แบบลังกา): ฐานซ้อน · มาลัยเถา · องค์ระฆัง · บัลลังก์ · เสาหาน · ปล้องไฉน · ปลียอด
  function chedi(p, x, y, z, h, body = M.brick, cloth = false) {
    const g = group(p, x, y, z), u = h / 20;
    [[11, 1.2], [9.6, 1.0], [8.2, 0.9]].reduce((yy, [w, t]) => { box(g, body, w * u, t * u, w * u, 0, yy, 0); box(g, M.stucco, w * u * 1.05, 0.22 * u, w * u * 1.05, 0, yy + t * u - 0.22 * u, 0); return yy + t * u; }, 0);
    [[3.7, 3.1], [3.3, 3.9], [2.95, 4.7]].forEach(([r, yy]) => { cyl(g, body, r * u, 0.8 * u, 0, yy * u, 0); add(g, G.hoop, M.stucco, 0, (yy + 0.7) * u, 0, r * u, r * u, r * u).rotation.x = Math.PI / 2; });
    lathe(g, body, [[2.9, 0], [2.7, 0.5], [2.25, 1.4], [2.0, 2.6], [1.85, 3.6], [1.55, 4.3], [0.9, 4.7], [0.01, 4.8]].map(([r, hh]) => [r * u, hh * u]), 0, 5.5 * u, 0);
    if (cloth) cyl(g, M.saffron, 2.2 * u, 0.9 * u, 0, 6.7 * u, 0);
    box(g, body, 2.0 * u, 1.0 * u, 2.0 * u, 0, 10.2 * u, 0); box(g, M.stucco, 2.4 * u, 0.2 * u, 2.4 * u, 0, 11.2 * u, 0);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; cyl(g, M.stucco, 0.12 * u, 1.1 * u, Math.cos(a) * 0.8 * u, 11.4 * u, Math.sin(a) * 0.8 * u, G.cyl8); }
    cyl(g, body, 0.5 * u, 1.1 * u, 0, 11.4 * u, 0);
    for (let k = 0; k < 9; k++) { const r = (0.95 - k * 0.075) * u; cyl(g, k % 2 ? M.stucco : body, r, 0.55 * u, 0, (12.5 + k * 0.55) * u, 0); }
    cone(g, body, 0.28 * u, 2.2 * u, 0, 17.4 * u, 0); add(g, G.ball, cloth ? M.gold : M.stucco, 0, 19.75 * u, 0, 0.25 * u, 0.3 * u, 0.25 * u);
    // บันไดและซุ้มพระด้านหน้า
    for (let k = 0; k < 6; k++) box(g, M.stone, 1.8 * u, 0.5 * u, 0.5 * u, 0, k * 0.5 * u, (5.5 + (5 - k) * 0.5) * u);
    box(g, body, 1.8 * u, 2.4 * u, 1.0 * u, 0, 3.1 * u, 3.8 * u); cone(g, body, 1.4 * u, 1.6 * u, 0, 5.5 * u, 3.8 * u); buddha(g, 0, 3.3 * u, 4.4 * u, 0.6 * u);
    return g;
  }
  // ปรางค์ (ทรงฝักข้าวโพด): เรือนธาตุย่อมุม ซุ้มจระนำ ชั้นรัดประคดพร้อมกลีบขนุน นภศูลบนยอด
  function prang(p, x, y, z, h, body = M.brick) {
    const g = group(p, x, y, z), u = h / 24;
    const corner = (w, t, yy) => { box(g, body, w * u, t * u, w * 0.62 * u, 0, yy * u, 0); box(g, body, w * 0.62 * u, t * u, w * u, 0, yy * u, 0); box(g, body, w * 0.84 * u, t * u, w * 0.84 * u, 0, yy * u, 0); };
    corner(12, 1.4, 0); corner(10.4, 1.4, 1.4); corner(9, 1.2, 2.8); corner(6.4, 5, 4); corner(7.4, 0.5, 9);
    for (let k = 0; k < 4; k++) { const d = group(g, 0, 0, 0, k * Math.PI / 2); box(d, M.stucco, 2.4 * u, 3.2 * u, 0.8 * u, 0, 4.6 * u, 3.4 * u); box(d, M.black, 1.3 * u, 2.4 * u, 0.2 * u, 0, 4.7 * u, 3.8 * u); cone(d, body, 1.8 * u, 2.4 * u, 0, 7.8 * u, 3.5 * u); }
    let yy = 9.5;
    [5.9, 5.7, 5.35, 4.85, 4.2, 3.4, 2.4].forEach((w) => {
      corner(w, 1.0, yy); corner(w * 1.12, 0.28, yy + 1.0);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = w * 0.55 * u; cone(g, M.stucco, 0.28 * u, 0.9 * u, Math.cos(a) * r, (yy + 1.25) * u, Math.sin(a) * r); }
      yy += 1.55;
    });
    lathe(g, body, [[1.2 * u, 0], [0.9 * u, 0.9 * u], [0.3 * u, 1.5 * u], [0.01, 1.7 * u]], 0, yy * u, 0, 12);
    cyl(g, M.gold, 0.08 * u, 2.4 * u, 0, (yy + 1.6) * u, 0, G.cyl8);
    [2.2, 2.8, 3.4].forEach((a, i) => box(g, M.gold, (1.3 - i * 0.35) * u, 0.1 * u, 0.1 * u, 0, (yy + a) * u, 0));
    for (let k = 0; k < 12; k++) box(g, M.stone, 2.6 * u, 0.34 * u, 0.45 * u, 0, k * 0.33 * u, (6.1 + (11 - k) * 0.4) * u);
    return g;
  }
  // พระพุทธรูปปางมารวิชัย (scale 1 ≈ สูง 3 ม.) หันหน้าไปทาง +z
  function buddha(p, x, y, z, k, body = M.stone, sash = true) {
    const g = group(p, x, y, z); g.scale.setScalar(k);
    box(g, M.brickD, 2.6, 0.35, 1.8, 0, 0, 0);
    add(g, G.ball, body, 0, 0.62, 0.1, 1.15, 0.32, 0.75);                                     // พระเพลา
    lathe(g, body, [[0.55, 0], [0.42, 0.45], [0.55, 0.95], [0.62, 1.15], [0.2, 1.35], [0.01, 1.4]], 0, 0.7, -0.08, 14).scale.z = 0.7;
    cyl(g, body, 0.15, 0.2, 0, 2.02, -0.08, G.cyl8);
    add(g, G.ball, body, 0, 2.45, -0.06, 0.3, 0.37, 0.3); add(g, G.ball, body, 0, 2.8, -0.08, 0.15, 0.14, 0.15);
    cone(g, M.gold, 0.07, 0.45, 0, 2.9, -0.08);
    [-1, 1].forEach((d) => { const a = add(g, G.cyl8, body, d * 0.68, 1.35, 0, 0.13, 1.05, 0.13); a.rotation.z = d * 0.28; add(g, G.ball, body, d * 0.3, 2.35, -0.06, 0.05, 0.2, 0.07); });
    box(g, body, 0.2, 0.75, 0.2, 0.72, 0.35, 0.55); box(g, body, 0.9, 0.16, 0.3, 0, 0.75, 0.6);   // พระหัตถ์ขวาพาดเข่า ซ้ายวางตัก
    if (sash) { const s = add(g, G.box, M.saffron, 0.02, 1.45, 0.34, 0.28, 1.5, 0.12); s.rotation.z = -0.62; add(g, G.ball, M.saffron, -0.42, 1.82, -0.02, 0.3, 0.2, 0.42); }
    return g;
  }
  // พระนอนห่มผ้าเหลือง
  function reclining(p, x, y, z, len) {
    const g = group(p, x, y, z); g.scale.setScalar(len / 20);
    box(g, M.brick, 23, 1.1, 6, 0, 0, 0); box(g, M.stucco, 23.6, 0.25, 6.6, 0, 1.1, 0);
    add(g, G.ball, M.saffron, 2.5, 2.45, 0, 8.8, 1.35, 1.7); add(g, G.ball, M.saffron, -3.5, 2.8, 0, 4.4, 1.8, 1.8);
    add(g, G.ball, M.stucco, -8.6, 4.0, 0, 1.35, 1.65, 1.35); cone(g, M.gold, 0.4, 2.0, -9.9, 4.9, 0).rotation.z = 0.75;
    box(g, M.stucco, 2.4, 1.6, 2.2, -9.2, 1.35, 0.2);
    [0.75, -0.75].forEach((d) => box(g, M.stucco, 1.2, 2.1, 0.8, 11.6, 1.35, d * 0.7));
  }
  // วิหารร้าง: ฐานอิฐ เสาหักสูงต่ำ ผนังแหว่งมีช่องแสง พระประธานกลางแจ้ง
  function ruin(p, x, y, z, w, d, r) {
    const g = group(p, x, y, z);
    box(g, M.brickD, w + 4, 0.9, d + 4, 0, 0, 0); box(g, M.brick, w + 2, 0.7, d + 2, 0, 0.9, 0);
    for (let xx = -w / 2 + 2; xx <= w / 2 - 2; xx += 4.5) [-d * 0.22, d * 0.22].forEach((zz) => { const h = 2 + r() * 7; cyl(g, M.brick, 0.62, h, xx, 1.6, zz, G.cyl8); if (h > 6.5) cyl(g, M.stucco, 0.85, 0.5, xx, 1.6 + h, zz, G.cyl8); });
    [-1, 1].forEach((side) => { for (let xx = -w / 2 + 1; xx < w / 2; xx += 2.4) { const h = 0.8 + r() * (side < 0 ? 6 : 2.6); box(g, M.brick, 1.7, h, 0.8, xx, 1.6, side * d / 2); if (h > 3.2) box(g, M.brick, 0.8, 0.6, 0.8, xx + 1.2, 1.6 + h - 1.4, side * d / 2); } });
    const gh = 9 + r() * 3; box(g, M.brick, 1.2, gh * 0.6, d, -w / 2, 1.6, 0); box(g, M.brick, 1.2, gh * 0.25, d * 0.55, -w / 2, 1.6 + gh * 0.6, 0); box(g, M.brick, 1.2, gh * 0.15, d * 0.25, -w / 2, 1.6 + gh * 0.85, 0);
    buddha(g, -w / 2 + 4, 1.6, 0, 1.9).rotation.y = Math.PI / 2;
  }
  // กำแพงแก้วอิฐ (เว้นประตูด้านหน้า)
  function wall(p, w, d, r) {
    for (const [len, x, z, ry] of [[w, 0, -d / 2, 0], [d, -w / 2, 0, Math.PI / 2], [d, w / 2, 0, Math.PI / 2], [(w - 8) / 2, -(w + 8) / 4, d / 2, 0], [(w - 8) / 2, (w + 8) / 4, d / 2, 0]]) {
      const g = group(p, x, 0, z, ry), n = Math.ceil(len / 3);
      for (let i = 0; i < n; i++) { const h = 0.9 + r() * 0.9; box(g, M.brickD, len / n + 0.05, h, 0.7, -len / 2 + (i + 0.5) * len / n, 0, 0); if (h > 1.45) box(g, M.stucco, len / n, 0.16, 0.85, -len / 2 + (i + 0.5) * len / n, h, 0); }
    }
    [-4.4, 4.4].forEach((x) => { box(p, M.brick, 1.4, 3, 1.4, x, 0, d / 2); cone(p, M.stucco, 0.9, 1.4, x, 3, d / 2); });
  }
  // ต้นลั่นทม / ต้นไม้ใหญ่ / ต้นตาล
  function frangipani(p, x, z, r) {
    const g = group(p, x, 0, z, r() * 6);
    cyl(g, M.trunk, 0.22, 1.8, 0, 0, 0, G.cyl8);
    [-1, 0, 1].forEach((d) => { const b = add(g, G.cyl8, M.trunk, d * 0.55, 2.2, d * 0.25, 0.13, 1.5, 0.13); b.rotation.z = -d * 0.6; add(g, G.ico, M.leaf, d * 1.1, 3.1, d * 0.5, 1.1, 0.7, 1.1); for (let i = 0; i < 4; i++) add(g, G.ico, M.white, d * 1.1 + r() - 0.5, 3.6, d * 0.5 + r() - 0.5, 0.16, 0.12, 0.16); });
  }
  function sugarPalm(p, x, z, h) {
    cyl(p, M.trunk, 0.28, h, x, 0, z, G.cyl8);
    add(p, G.ico, M.leafD, x, h + 0.4, z, 1.9, 1.5, 1.9);
    for (let k = 0; k < 9; k++) { const a = k * 0.7, l = add(p, G.box, M.leaf, x + Math.cos(a) * 2, h + (k % 3) * 0.7 - 0.2, z + Math.sin(a) * 2, 2.6, 0.08, 0.9); l.rotation.set(0, -a, (k % 3 - 1) * 0.45); }
  }
  // สระบัว
  function pond(p, x, z, w, d, r) {
    box(p, M.brickD, w + 1.6, 0.35, d + 1.6, x, -0.1, z); box(p, M.water, w, 0.06, d, x, 0.26, z);
    for (let i = 0; i < w * d / 9; i++) { const px = x + (r() - 0.5) * (w - 1.5), pz = z + (r() - 0.5) * (d - 1.5); cyl(p, M.leaf, 0.35 + r() * 0.35, 0.04, px, 0.32, pz, G.cyl8); if (r() < 0.3) cone(p, M.lotus, 0.16, 0.45, px + 0.2, 0.34, pz); }
  }
  // โบสถ์/วิหารที่ยังมีพระจำพรรษา: หลังคาซ้อน ช่อฟ้า ใบระกา หางหงส์
  function thaiRoof(p, W, hr, L, y, material = M.tile) {
    const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.quadraticCurveTo(-W * 0.17, hr * 0.3, 0, hr); sh.quadraticCurveTo(W * 0.17, hr * 0.3, W / 2, 0); sh.lineTo(-W / 2, 0);
    const gm = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 8 }); gm.translate(0, 0, -L / 2); gm.rotateY(Math.PI / 2);
    add(p, gm, material, 0, y, 0);
    box(p, M.gold, L + 0.2, 0.22, 0.3, 0, y + hr - 0.1, 0);
    [-1, 1].forEach((e) => {
      const x = e * (L / 2 + 0.06);
      // หน้าบัน
      const f = new THREE.Shape(); f.moveTo(-W * 0.36, 0.15); f.quadraticCurveTo(-W * 0.13, hr * 0.3, 0, hr * 0.82); f.quadraticCurveTo(W * 0.13, hr * 0.3, W * 0.36, 0.15); f.lineTo(-W * 0.36, 0.15);
      const face = add(p, new THREE.ShapeGeometry(f, 8), M.red, x, y, 0); face.rotation.y = e * Math.PI / 2;
      for (let i = 0; i < 7; i++) { const a = i / 6 - 0.5; add(p, G.ball, M.gold, x + e * 0.05, y + hr * 0.16 + (0.5 - Math.abs(a)) * hr * 0.16, a * W * 0.4, 0.06, hr * 0.09, W * 0.025); }
      add(p, G.ball, M.gold, x + e * 0.08, y + hr * 0.46, 0, 0.1, hr * 0.17, W * 0.055); add(p, G.ball, M.gold, x + e * 0.08, y + hr * 0.66, 0, 0.08, hr * 0.07, W * 0.025);
      // ป้านลม + ใบระกา + หางหงส์ + ช่อฟ้า
      [-1, 1].forEach((d) => {
        const pt = (t) => [(1 - t) * (1 - t) * (W / 2) + 2 * (1 - t) * t * (W * 0.17), 2 * (1 - t) * t * (hr * 0.3) + t * t * hr];
        for (let i = 0; i < 10; i++) {
          const [z0, y0] = pt(i / 10), [z1, y1] = pt((i + 1) / 10), len = Math.hypot(z1 - z0, y1 - y0);
          const b = add(p, G.box, M.gold, x, y + (y0 + y1) / 2 + 0.05, d * (z0 + z1) / 2, 0.22, 0.2, len + 0.05); b.rotation.x = d * Math.atan2(y1 - y0, z0 - z1);
          cone(p, M.gold, 0.11, 0.42, x, y + y0 + 0.12, d * z0);
        }
        const hh = add(p, G.cone, M.gold, x, y + 0.45, d * (W / 2 + 0.25), 0.17, 1.2, 0.17); hh.rotation.x = d * 0.6;
      });
      const cf = add(p, G.cone, M.gold, x + e * 0.35, y + hr + 0.8, 0, 0.17, 1.9, 0.17); cf.rotation.z = -e * 0.45;
      add(p, G.ball, M.gold, x + e * 0.1, y + hr + 0.1, 0, 0.25, 0.25, 0.18);
    });
  }
  function ubosot(p, x, z) {
    const g = group(p, x, 0, z);
    box(g, M.stucco, 24, 1.2, 14, 0, 0, 0); box(g, M.white, 20, 5, 9, 0, 1.2, 0);
    for (let xx = -10.5; xx <= 10.5; xx += 3.5) [-5.8, 5.8].forEach((zz) => { box(g, M.white, 0.55, 5, 0.55, xx, 1.2, zz); box(g, M.gold, 0.85, 0.45, 0.85, xx, 5.75, zz); });
    for (let xx = -7; xx <= 7; xx += 3.5) { box(g, M.gold, 1.5, 3, 0.1, xx, 2, 4.52); box(g, M.red, 1.1, 2.5, 0.12, xx, 2.2, 4.55); }
    thaiRoof(g, 14, 4.6, 23, 6.2); thaiRoof(g, 10.5, 4.2, 17, 8.2); thaiRoof(g, 7.4, 3.4, 11, 10.2);
  }
  // ช้างพาเที่ยว มีกูบ
  function elephant(p, x, z, ry) {
    const g = group(p, x, 0, z, ry);
    add(g, G.ball, M.gray, 0, 2.0, 0, 1.7, 1.15, 0.95); add(g, G.ball, M.gray, 1.75, 2.45, 0, 0.7, 0.75, 0.62);
    [[-0.9, -0.5], [-0.9, 0.5], [0.9, -0.5], [0.9, 0.5]].forEach(([a, b]) => cyl(g, M.gray, 0.28, 1.5, a, 0, b, G.cyl8));
    [-1, 1].forEach((d) => { add(g, G.ball, M.gray, 1.55, 2.5, d * 0.7, 0.14, 0.6, 0.45); const t = add(g, G.cone, M.white, 2.4, 1.85, d * 0.28, 0.08, 0.8, 0.08); t.rotation.z = -2.1; });
    const tr = add(g, G.cyl8, M.gray, 2.45, 1.4, 0, 0.18, 1.7, 0.18); tr.rotation.z = 0.28;
    box(g, M.red, 1.7, 0.14, 2.0, -0.1, 3.05, 0); box(g, M.gold, 1.2, 0.7, 1.1, -0.1, 3.19, 0); cyl(g, M.gold, 0.05, 1.3, -0.1, 3.8, 0, G.cyl8); cone(g, M.red, 1.0, 0.55, -0.1, 5.0, 0);
  }
  // ตุ๊กตุ๊กหน้ากบ เอกลักษณ์อยุธยา
  function tuktuk(p, x, z, ry, body) {
    const g = group(p, x, 0, z, ry);
    add(g, G.ball, body, 1.25, 0.85, 0, 0.75, 0.62, 0.72); [-1, 1].forEach((d) => add(g, G.ball, M.glow, 1.8, 1.05, d * 0.34, 0.14, 0.14, 0.14));
    box(g, body, 2.2, 0.55, 1.45, -0.35, 0.45, 0); box(g, M.black, 0.9, 0.25, 1.2, -0.6, 1.0, 0);
    [[0.65, 0.68], [0.65, -0.68], [-1.4, 0.68], [-1.4, -0.68]].forEach(([a, b]) => box(g, M.gray, 0.07, 1.3, 0.07, a, 1.0, b));
    box(g, body, 2.4, 0.14, 1.55, -0.35, 2.3, 0);
    [[1.5, 0], [-1.0, 0.72], [-1.0, -0.72]].forEach(([a, b]) => { const w = add(g, G.cyl, M.black, a, 0.34, b, 0.34, 0.2, 0.34); w.rotation.x = Math.PI / 2; });
  }
  function stall(p, x, z, color) {
    box(p, M.wood, 2.4, 0.85, 1.2, x, 0, z); [-1.1, 1.1].forEach((d) => cyl(p, M.wood, 0.05, 2.3, x + d, 0, z - 0.5, G.cyl8));
    const roof = box(p, color, 2.8, 0.1, 1.9, x, 2.25, z); roof.rotation.x = 0.18;
    [-0.8, -0.25, 0.3, 0.85].forEach((d, i) => add(p, G.ball, [M.saffron, M.leaf, M.lotus, M.gold][i], x + d, 1.0, z, 0.24, 0.18, 0.4));
  }
  const jar = (p, x, z) => { lathe(p, M.brickD, [[0.3, 0], [0.62, 0.35], [0.66, 0.7], [0.45, 1.05], [0.3, 1.1], [0.36, 1.2]], x, 0, z, 14); };
  const lantern = (p, x, z) => { cyl(p, M.black, 0.07, 3.2, x, 0, z, G.cyl8); box(p, M.glow, 0.34, 0.45, 0.34, x, 3.2, z); cone(p, M.gold, 0.34, 0.4, x, 3.65, z); };
  const flag = (p, x, z) => { cyl(p, M.gray, 0.09, 11, x, 0, z, G.cyl8); [[M.red, 0.24], [M.white, 0.24], [M.blue, 0.5], [M.white, 0.24], [M.red, 0.24]].reduce((y, [c, h]) => { box(p, c, 2.2, h, 0.05, x + 1.2, y - h, z); return y - h; }, 10.9); };
  function spiritHouse(p, x, z) {
    cyl(p, M.white, 0.16, 1.4, x, 0, z, G.cyl8); box(p, M.gold, 1.2, 0.12, 1.2, x, 1.4, z); box(p, M.white, 0.65, 0.65, 0.5, x, 1.52, z);
    const g = group(p, x, 0, z); g.scale.setScalar(0.14); thaiRoof(g, 7, 4.5, 6, 15.4);
    [-0.45, -0.15, 0.15, 0.45].forEach((d, i) => cone(p, [M.saffron, M.lotus, M.gold, M.white][i], 0.07, 0.22, x + d, 1.52, z + 0.45));
  }
  // ป้ายหิน "กรุงเก่า"
  const textMat = (w, h, bg, fg, lines) => {
    const t = canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach(([text, size, y]) => { g.font = `700 ${size}px 'IBM Plex Sans Thai', system-ui`; g.fillText(text, w / 2, y); }); });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.18 });
  };
  const SIGN = textMat(1024, 224, "#5b1712", "#f1c75a", [["อยุธยา", 112, 84], ["AYUTTHAYA", 52, 174]]);
  const WELCOME = textMat(1024, 256, "#6a2a1c", "#f6dc8e", [["พระนครศรีอยุธยา", 96, 100], ["เมืองมรดกโลก · WORLD HERITAGE CITY", 44, 190]]);

  /* ---------------- อาคารสถานีทรงไทย (หันหน้าเข้าราง = +z) ---------------- */
  function stationHouse() {
    const g = new THREE.Group();
    box(g, M.brickD, 66, 0.5, 15, 0, -0.1, 0); box(g, M.stucco, 64, 0.35, 14, 0, 0.4, 0);
    box(g, M.cream, 56, 5.4, 9.6, 0, 0.75, 0);
    box(g, M.red, 56.3, 0.7, 9.9, 0, 0.75, 0); box(g, M.gold, 56.3, 0.14, 9.9, 0, 1.45, 0);
    box(g, M.white, 57, 0.4, 10.6, 0, 5.9, 0); box(g, M.gold, 57.2, 0.12, 10.8, 0, 6.3, 0);
    // ประตู/หน้าต่างซุ้มเรือนแก้ว ทั้งสองด้าน
    [1, -1].forEach((side) => {
      for (let x = -25; x <= 25; x += 5) {
        if (Math.abs(x) < 6) continue;
        const z = side * 4.82;
        box(g, M.gold, 2.3, 3.2, 0.14, x, 1.6, z); box(g, M.wood, 1.9, 2.8, 0.18, x, 1.8, z);
        box(g, M.gold, 0.08, 2.8, 0.22, x, 1.8, z); box(g, M.gold, 1.9, 0.08, 0.22, x, 3.2, z);
        const top = add(g, G.cone, M.gold, x, 5.35, z, 1.15, 1.1, 0.12); top.rotation.y = 0;
        cone(g, M.red, 0.5, 0.6, x, 4.85, z + side * 0.05).scale.z = 0.1;
      }
      // เสาลอย + บัวหัวเสา + คันทวย + ราวลูกกรง
      for (let x = -27.5; x <= 27.5; x += 5) {
        const z = side * 6.4;
        if (Math.abs(x) > 5) {
          box(g, M.white, 0.5, 4.9, 0.5, x, 0.75, z); box(g, M.red, 0.66, 0.5, 0.66, x, 0.75, z);
          box(g, M.gold, 0.8, 0.18, 0.8, x, 5.35, z); box(g, M.gold, 0.95, 0.18, 0.95, x, 5.55, z);
          const br = add(g, G.box, M.gold, x, 5.35, z - side * 0.55, 0.12, 0.14, 1.2); br.rotation.x = side * 0.6;
        }
        if (x < 27 && Math.abs(x + 2.5) > 6) { box(g, M.wood, 4.5, 0.1, 0.14, x + 2.5, 1.65, z); for (let k = 0.6; k < 4.6; k += 0.5) cyl(g, M.white, 0.08, 0.85, x + k, 0.78, z, G.cyl8); }
      }
      // ชายคาปีกนก
      const eave = box(g, M.tile, 59, 0.16, 3.2, 0, 5.85, side * 6.0); eave.rotation.x = side * 0.3;
      box(g, M.gold, 59, 0.18, 0.12, 0, 5.38, side * 7.52);
      for (let x = -29; x <= 29; x += 1.2) cone(g, M.gold, 0.14, 0.45, x, 4.95, side * 7.55).rotation.x = Math.PI;
    });
    // หลังคาจั่วซ้อน 3 ชั้น
    thaiRoof(g, 12.6, 4.2, 56, 6.4); thaiRoof(g, 9.4, 4.0, 36, 8.3); thaiRoof(g, 6.6, 3.4, 18, 10.4);
    // มุขกลางยื่นหน้า-หลัง
    [1, -1].forEach((side) => {
      const mk = group(g, 0, 0, side * 6.2, -side * Math.PI / 2);
      box(mk, M.cream, 4.4, 5.8, 9, 0, 0.75, 0); thaiRoof(mk, 10.4, 4.6, 6.4, 6.5); thaiRoof(mk, 7.6, 3.8, 5, 8.6);
      [-4.4, 4.4].forEach((z) => [-1.6, 1.8].forEach((x) => { box(mk, M.red, 0.55, 5.8, 0.55, x, 0.75, z); box(mk, M.gold, 0.85, 0.3, 0.85, x, 6.25, z); box(mk, M.gold, 0.8, 0.3, 0.8, x, 0.75, z); }));
      const door = group(g, 0, 0, side * 10.75);
      box(door, M.gold, 4.2, 3.9, 0.12, 0, 0.75, 0); [-0.95, 0.95].forEach((x) => { box(door, M.red, 1.8, 3.5, 0.18, x, 0.75, 0); for (let y = 1.2; y < 4; y += 0.7) add(door, G.ball, M.gold, x, y, side * 0.1, 0.09, 0.09, 0.05); });
      const name = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.55), SIGN); name.position.set(0, 5.6, side * 11.1); if (side < 0) name.rotation.y = Math.PI; g.add(name);
      for (let k = 0; k < 3; k++) box(g, M.stone, 8 - k * 0.6, 0.24, 0.5, 0, 0.5 - k * 0.25, side * (11 + k * 0.45));
      // นาฬิกา
      const face = add(g, G.cyl, M.white, 0, 7.4, side * 9.5, 0.75, 0.1, 0.75); face.rotation.x = Math.PI / 2; add(g, G.hoop, M.gold, 0, 7.4, side * 9.58, 0.78, 0.78, 0.78);
      box(g, M.black, 0.08, 0.5, 0.04, 0, 7.4, side * 9.6); const hand = add(g, G.box, M.black, 0.17, 7.4, side * 9.6, 0.4, 0.08, 0.04); hand.rotation.z = 0;
      [-3.4, 3.4].forEach((x) => { const yk = side * 11.4; cyl(g, M.white, 0.5, 0.6, x, 0.4, yk); cone(g, M.gold, 0.45, 1.6, x, 1.0, yk); add(g, G.ball, M.gold, x, 2.7, yk, 0.16, 0.22, 0.16); });
    });
    // เจดีย์ยอดเล็กกลางสันหลังคา
    cyl(g, M.gold, 0.7, 0.5, 0, 13.5, 0); lathe(g, M.gold, [[0.6, 0], [0.45, 0.6], [0.18, 1.1], [0.3, 1.3], [0.08, 2.2], [0.01, 3.4]], 0, 14.0, 0, 12);
    return g;
  }
  // หลังบ้านสถานี (ฝั่งถนน): ลานอิฐ ธงชาติ ศาลพระภูมิ ตุ๊กตุ๊ก ร้านค้า สระบัว ป้ายเมือง
  function forecourt() {
    const g = new THREE.Group(), r = rnd(1931);
    flag(g, 22, -16); spiritHouse(g, -27, -13);
    [-20, -16.5, -13, -9.5].forEach((x, i) => tuktuk(g, x, -22, Math.PI / 2 + (r() - 0.5) * 0.25, [M.blue, M.red, M.green, M.saffron][i]));
    [11, 14.5, 18, 21.5, 25].forEach((x, i) => stall(g, x, -27, [M.red, M.blue, M.saffron, M.green, M.tile][i]));
    [-8, 8].forEach((x) => { pond(g, x * 1.7, -35, 9, 6, r); });
    [-30, -24, 28, 33].forEach((x) => frangipani(g, x, -33, r));
    [-34, -22, -11, 11, 22, 34].forEach((x) => lantern(g, x, -14));
    [-31.5, -30, 30, 31.5].forEach((x) => jar(g, x, -9));
    box(g, M.brick, 14, 1.0, 1.2, 0, 0, -36); box(g, M.brick, 11, 3.0, 0.8, 0, 1.0, -36); box(g, M.stucco, 11.6, 0.3, 1.1, 0, 4.0, -36);
    [1, -1].forEach((d) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 2.55), WELCOME); s.position.set(0, 2.5, -36 + d * 0.42); if (d < 0) s.rotation.y = Math.PI; g.add(s); });
    [-6.4, 6.4].forEach((x) => chedi(g, x * 1.1, 0, -36, 6, M.brick));
    return g;
  }

  const at = (s) => Math.max(0, Math.min(geo.total, s));
  const sideO = (o) => (o >= 0 ? o : o - DT);   // ฝั่งขวานับจากรางที่ 2
  /* ---------------- กลุ่มวัด ---------------- */
  const yard = (g, w, d) => { box(g, M.soil, w, 0.5, d, 0, -0.42, 0); };
  const SITES = {
    // เจดีย์สามองค์เรียงแถว (บรรยากาศวัดพระศรีสรรเพชญ์)
    trio(g, r) {
      yard(g, 76, 46); wall(g, 74, 44, r); box(g, M.brickD, 58, 1.4, 22, 0, 0, -6);
      [-19, 0, 19].forEach((x) => chedi(g, x, 1.4, -6, 24, M.stucco));
      [-9.5, 9.5].forEach((x) => chedi(g, x, 1.4, -2, 9, M.brick));
      for (let x = -28; x <= 28; x += 8) cyl(g, M.brick, 0.6, 1.5 + r() * 4, x, 0.08, 12, G.cyl8);
      [-31, 31].forEach((x) => frangipani(g, x, 16, r));
    },
    // ปรางค์ประธานกับเจดีย์ราย และระเบียงคดเรียงพระ (บรรยากาศวัดไชยวัฒนาราม)
    prangs(g, r) {
      yard(g, 72, 64); box(g, M.brickD, 40, 1.6, 36, 0, 0, -6);
      prang(g, 0, 1.6, -8, 34);
      [[-15, -20], [15, -20], [-15, 6], [15, 6]].forEach(([x, z]) => prang(g, x, 1.6, z, 14));
      for (let x = -28; x <= 28; x += 5.6) { box(g, M.brick, 3.6, 1.0, 2.4, x, 0, 22); buddha(g, x, 1.0, 22, 1.1, r() < 0.5 ? M.stone : M.brickD, r() < 0.8); box(g, M.brick, 3.8, 2.2 + r() * 2.2, 0.5, x, 0, 20.4); }
      for (let z = -26; z <= 12; z += 6) [-32, 32].forEach((x) => { box(g, M.brick, 2.4, 1.0, 3.6, x, 0, z); buddha(g, x, 1.0, z, 1.0).rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; });
    },
    // เจดีย์ใหญ่ห่มผ้าเหลืองกับพระพุทธรูปรอบลาน (บรรยากาศวัดใหญ่ชัยมงคล)
    great(g, r) {
      yard(g, 68, 60); wall(g, 66, 58, r); box(g, M.brickD, 30, 3, 30, 0, 0, -8);
      chedi(g, 0, 3, -8, 36, M.stucco, true);
      [[-12, -20], [12, -20], [-12, 4], [12, 4]].forEach(([x, z]) => chedi(g, x, 3, z, 10, M.brick, true));
      for (let x = -28; x <= 28; x += 4.6) if (Math.abs(x) > 5) buddha(g, x, 0.2, 22, 1.15, M.stucco, true);
      for (let z = -24; z <= 16; z += 4.6) [-29, 29].forEach((x) => buddha(g, x, 0.2, z, 1.15, M.stucco, true).rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2);
    },
    // วิหารร้างกับเจดีย์บริวาร
    ruins(g, r) {
      yard(g, 66, 46); ruin(g, 4, 0, 6, 34, 14, r);
      chedi(g, -22, 0, -8, 18); chedi(g, -4, 0, -14, 9); chedi(g, 9, 0, -15, 11, M.stucco); prang(g, 23, 0, -9, 17, M.brickD);
      for (let i = 0; i < 26; i++) box(g, M.brickD, 0.6 + r() * 1.8, 0.3 + r() * 0.7, 0.6 + r() * 1.4, (r() - 0.5) * 60, 0, 17 + r() * 4);
      sugarPalm(g, -29, 14, 13); sugarPalm(g, 29, 16, 11);
    },
    // พระนอนกลางแจ้ง
    recline(g, r) {
      yard(g, 52, 28); reclining(g, 0, 0, -3, 34);
      for (let x = -20; x <= 20; x += 8) cyl(g, M.brick, 0.7, 1.5 + r() * 3.5, x, 0, -11, G.cyl8);
      spiritHouse(g, 14, 8); [-12, -8, 8].forEach((x) => jar(g, x, 8)); stall(g, -19, 10, M.saffron); frangipani(g, 21, 6, r); frangipani(g, -23, -6, r);
    },
    // เศียรพระในรากโพธิ์ (บรรยากาศวัดมหาธาตุ)
    bodhi(g, r) {
      yard(g, 40, 34); wall(g, 38, 32, r);
      cyl(g, M.trunk, 1.7, 7, 0, 0, -3); for (let k = 0; k < 22; k++) { const a = -1.4 + k * 0.133, root = add(g, G.cyl8, M.trunk, Math.sin(a) * 2.1, 1.5, -2.4 + Math.cos(a) * 1.4, 0.18 + r() * 0.16, 3.6, 0.18 + r() * 0.16); root.rotation.set(-0.25 - r() * 0.2, 0, Math.sin(a) * 0.5 + (r() - 0.5) * 0.4); }
      add(g, G.ball, M.stone, 0, 1.35, -0.55, 0.75, 0.9, 0.7); add(g, G.ball, M.stone, 0, 2.2, -0.65, 0.4, 0.3, 0.4);
      [-0.28, 0.28].forEach((x) => box(g, M.black, 0.28, 0.05, 0.05, x, 1.5, 0.12)); box(g, M.stone, 0.16, 0.45, 0.2, 0, 1.05, 0.14); box(g, M.brickD, 0.5, 0.07, 0.08, 0, 0.85, 0.08);
      add(g, G.hoop, M.trunk, 0, 1.3, -0.3, 1.05, 1.15, 1.05);
      for (let i = 0; i < 16; i++) add(g, G.ico, i % 2 ? M.leaf : M.leafD, (r() - 0.5) * 14, 8 + r() * 5, -3 + (r() - 0.5) * 12, 3 + r() * 2, 2 + r(), 3 + r() * 2);
      cyl(g, M.saffron, 1.85, 0.8, 0, 3.4, -3);
      chedi(g, -13, 0, -8, 12); chedi(g, 13, 0, -8, 9); for (let x = -9; x <= 9; x += 6) cyl(g, M.brick, 0.55, 1 + r() * 3, x, 0, 9, G.cyl8);
    },
    // วัดที่ยังใช้งาน
    active(g, r) {
      yard(g, 54, 40); wall(g, 52, 38, r); ubosot(g, -6, -4); chedi(g, 17, 0, -6, 17, M.white, true);
      [-22, 22].forEach((x) => frangipani(g, x, 12, r)); [-14, -2, 10].forEach((x) => lantern(g, x, 12)); sugarPalm(g, -23, -14, 12);
    },
    // ทุ่งเจดีย์รายขนาดเล็ก + สระบัว + ช้าง
    field(g, r) {
      for (let i = 0; i < 7; i++) chedi(g, -24 + i * 8 + (r() - 0.5) * 3, 0, -8 + (r() - 0.5) * 12, 6 + r() * 7, r() < 0.7 ? M.brick : M.stucco);
      pond(g, -6, 11, 30, 9, r); elephant(g, 17, 11, 0.2); elephant(g, 25, 12, -0.15);
      [-28, -18, 28].forEach((x) => sugarPalm(g, x, -17 + r() * 6, 10 + r() * 5));
    }
  };
  // [ชนิด, ระยะตามรางจากกลางสถานี, ระยะห่างราง (+ซ้าย / −ขวา), กว้าง, ลึก]
  const PLAN = [
    ["field", -1180, 75, 66, 40], ["ruins", -900, -95, 66, 46], ["active", -640, 85, 54, 40], ["prangs", -380, 150, 72, 64], ["recline", -330, -72, 52, 28],
    ["bodhi", -120, 78, 40, 34], ["trio", -40, -105, 76, 46], ["great", 200, 112, 68, 60], ["ruins", 230, -72, 66, 46], ["field", 440, 66, 66, 40],
    ["prangs", 470, -140, 72, 64], ["active", 680, -80, 54, 40], ["trio", 700, 130, 76, 46], ["recline", 940, 70, 52, 28], ["great", 960, -120, 68, 60], ["ruins", 1220, 90, 66, 46],
    ["bodhi", 1250, -62, 40, 34], ["trio", -760, 250, 76, 46], ["great", -170, -260, 68, 60], ["prangs", 380, 285, 72, 64], ["great", -1080, -230, 68, 60], ["trio", 860, -280, 76, 46]
  ];
  /* ---------------- ชุมชนรอบสถานี: ห้องแถว ร้านชำ ร้านอาหาร เรือนไม้ใต้ถุนสูง ---------------- */
  const tin = (base, rust) => m(0xffffff, { map: T(128, 128, (g, w, h) => { const r = rnd(base.length * 7 + rust * 100); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(x, 0, 3, h); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(x + 6, 0, 3, h); } for (let i = 0; i < 60 * rust; i++) { g.fillStyle = `rgba(130,60,20,${0.15 + r() * 0.35})`; g.fillRect(r() * w, r() * h, 2 + r() * 14, 3 + r() * 20); } }, 1, 1), roughness: 0.55, metalness: 0.25 });
  const C = {
    tinGray: tin("#a7adb0", 1), tinRust: tin("#96705a", 1), tinBlue: tin("#4f7f9e", 0.3), tinGreen: tin("#5d8a6c", 0.3),
    plank: m(0xffffff, { map: T(128, 128, (g, w, h) => { const r = rnd(88); for (let x = 0; x < w; x += 16) { g.fillStyle = `hsl(${22 + r() * 8},${40 + r() * 15}%,${26 + r() * 14}%)`; g.fillRect(x, 0, 15, h); g.fillStyle = "#2b170b"; g.fillRect(x + 15, 0, 1, h); } }, 2, 1) }),
    walls: [0xf0e2bd, 0xcfe3d8, 0xf2c9b4, 0xd8dcef, 0xf6f1e6, 0xe9d089].map((c) => m(c, { roughness: 0.8 })),
    shutters: [0x2f7d6b, 0x8a4a2a, 0x2c5f9e, 0x9a3b3b].map((c) => m(c, { roughness: 0.6 })),
    goods: [0xe23b32, 0xf2b01e, 0x2f8fd6, 0x39a85a, 0xf06ca0, 0xf5f0e0].map((c) => m(c, { roughness: 0.45 })),
    inside: m(0x4a3a2c), apron: m(0xb4ac9e, { roughness: 0.95 }), street: m(0x77726b, { roughness: 0.95 }), skin: m(0xc9916a), steel: m(0xbfc3c8, { metalness: 0.7, roughness: 0.35 })
  };
  const SHOPS = api.shops || [
    ["ร้านป้าแจ๋ว · ของชำ", "#0d5f3a"], ["ก๋วยเตี๋ยวเรืออยุธยา", "#8e1f1a"], ["โรตีสายไหม แม่ประนอม", "#b04a86"], ["กาแฟโบราณ · ชาเย็น", "#4a2b17"],
    ["ข้าวแกง แม่สมศรี", "#c25a10"], ["ร้านชำ ลุงหมาย", "#1f4fb0"], ["กุ้งแม่น้ำเผา เจ๊หมวย", "#a8341b"], ["ซ่อมมอเตอร์ไซค์ ช่างต้น", "#2b2f36"]
  ];
  const signAtlas = canvasTex(1024, 1024, (g) => { g.textAlign = "center"; g.textBaseline = "middle"; SHOPS.forEach(([text, bg], i) => { g.fillStyle = bg; g.fillRect(0, i * 128, 1024, 128); g.strokeStyle = "#ffe9a8"; g.lineWidth = 6; g.strokeRect(8, i * 128 + 8, 1008, 112); g.fillStyle = "#fff8e0"; g.font = "700 68px 'IBM Plex Sans Thai', system-ui"; g.fillText(text, 512, i * 128 + 66, 970); }); });
  const signMat = new THREE.MeshStandardMaterial({ map: signAtlas, roughness: 0.6, emissive: 0xffffff, emissiveMap: signAtlas, emissiveIntensity: 0.2 });
  const signGeo = SHOPS.map((_, i) => { const p = new THREE.PlaneGeometry(1, 1), uv = p.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 8); return p; });
  const pick = (list, r) => list[Math.floor(r() * list.length)];
  // หลังคาจั่ว (สันขนานแนวราง)
  const gable = (p, material, L, W, h, y, z = 0, x = 0) => {
    const a = Math.atan2(h, W / 2), len = Math.hypot(h, W / 2);
    [-1, 1].forEach((d) => { box(p, material, L, 0.12, len + 0.15, x, y + h / 2 - 0.06, z + d * W / 4).rotation.x = d * a; });
    const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(0, h); sh.lineTo(-W / 2, 0);
    const gm = new THREE.ShapeGeometry(sh);
    [-1, 1].forEach((e) => { add(p, gm, C.plank, x + e * (L / 2 - 0.35), y, z).rotation.y = e * Math.PI / 2; });
  };
  const person = (p, x, z, r) => { const k = 0.9 + r() * 0.2; [-0.12, 0.12].forEach((d) => box(p, M.black, 0.16, 0.75 * k, 0.18, x + d, 0, z)); box(p, pick(C.goods, r), 0.46, 0.66 * k, 0.28, x, 0.75 * k, z); add(p, G.ico, C.skin, x, 1.62 * k, z, 0.17, 0.2, 0.17); if (r() < 0.3) cone(p, M.cream, 0.34, 0.18, x, 1.75 * k, z); };
  const moto = (p, x, z, r) => { const g = group(p, x, 0, z, (r() - 0.5) * 0.6 + Math.PI / 2); [-0.6, 0.6].forEach((d) => { add(g, G.cyl8, M.black, d, 0.28, 0, 0.28, 0.12, 0.28).rotation.x = Math.PI / 2; }); box(g, pick(C.goods, r), 0.9, 0.3, 0.28, 0, 0.42, 0); box(g, M.black, 0.6, 0.12, 0.24, -0.22, 0.72, 0); box(g, C.steel, 0.07, 0.6, 0.07, 0.55, 0.42, 0); box(g, M.black, 0.08, 0.06, 0.62, 0.55, 1.02, 0); };
  const plants = (p, x, z, r) => { for (let i = 0; i < 3; i++) { const px = x + i * 0.55; cyl(p, M.brickD, 0.18, 0.35, px, 0, z, G.cyl8); add(p, G.ico, r() < 0.3 ? M.lotus : M.leaf, px, 0.58, z, 0.28, 0.28 + r() * 0.2, 0.28); } };
  const banana = (p, x, z, r) => { cyl(p, M.moss, 0.14, 2.2, x, 0, z, G.cyl8); for (let k = 0; k < 6; k++) { const a = k * 1.05 + r(), l = add(p, G.box, M.leaf, x + Math.cos(a) * 0.9, 2.3 + (k % 2) * 0.3, z + Math.sin(a) * 0.9, 1.9, 0.05, 0.6); l.rotation.set(0, -a, -0.35 + r() * 0.2); } };
  const tree = (p, x, z, r) => { cyl(p, M.trunk, 0.2, 2.4, x, 0, z, G.cyl8); for (let i = 0; i < 4; i++) add(p, G.ico, i % 2 ? M.leaf : M.leafD, x + (r() - 0.5) * 2.4, 3.2 + r() * 1.4, z + (r() - 0.5) * 2.4, 1.5, 1.2, 1.5); };
  const table = (p, x, z, r) => { cyl(p, C.steel, 0.55, 0.06, x, 0.72, z, G.cyl8); cyl(p, M.black, 0.05, 0.72, x, 0, z, G.cyl8); const c = pick(C.goods, r); [-0.8, 0.8].forEach((d) => cyl(p, c, 0.2, 0.45, x + d, 0, z, G.cyl8)); if (r() < 0.55) person(p, x + 0.8, z - 0.1, r); };
  const cart = (p, x, z, r) => { box(p, C.steel, 1.7, 0.7, 0.8, x, 0.35, z); box(p, M.glow, 1.2, 0.5, 0.6, x - 0.15, 1.05, z); cyl(p, C.steel, 0.28, 0.4, x + 0.6, 1.05, z, G.cyl8); [-0.65, 0.65].forEach((d) => { add(p, G.cyl8, M.black, x + d, 0.28, z + 0.42, 0.28, 0.1, 0.28).rotation.x = Math.PI / 2; }); cyl(p, C.steel, 0.04, 2.2, x, 0.9, z - 0.3, G.cyl8); cone(p, pick(C.goods, r), 1.3, 0.5, x, 3.0, z - 0.3); person(p, x, z - 0.9, r); };
  // ชั้นวางของหน้าร้านชำ
  const shelves = (p, r) => {
    [-2.2, 0, 2.2].forEach((x) => { box(p, M.wood, 1.9, 2.1, 0.35, x, 0.25, 1.9); for (let y = 0.5; y < 2.2; y += 0.55) for (let i = -0.7; i <= 0.71; i += 0.35) box(p, pick(C.goods, r), 0.26, 0.22 + r() * 0.16, 0.18, x + i, y, 2.14); });
    for (let x = -3; x <= 3; x += 0.55) box(p, pick(C.goods, r), 0.3, 0.42, 0.08, x, 2.35 + r() * 0.2, 3.25);       // ขนมถุงแขวนหน้าร้าน
    box(p, C.goods[0], 1.2, 0.85, 0.75, -2.6, 0.2, 3.25); box(p, C.steel, 1.25, 0.08, 0.8, -2.6, 1.05, 3.25);        // ตู้น้ำแข็ง
    for (let i = 0; i < 3; i++) cyl(p, C.goods[2], 0.22, 0.55, 1.6 + i * 0.5, 0.2, 3.25, G.cyl8);                    // ถังน้ำดื่ม
    box(p, C.goods[1], 0.6, 0.4, 0.45, 3.3, 0.2, 3.2); box(p, C.goods[3], 0.6, 0.4, 0.45, 3.3, 0.6, 3.2);            // ลังน้ำอัดลม
    person(p, -0.6, 3.1, r);
  };
  // ห้องแถว 2 ชั้น (หันหน้าร้าน = +z) กว้าง 7.8
  function shop(g, r) {
    const wallM = r() < 0.3 ? C.plank : pick(C.walls, r), shut = pick(C.shutters, r), sign = Math.floor(r() * SHOPS.length), H = r() < 0.25 ? 3.2 : 5.9;
    box(g, M.stucco, 7.8, 0.2, 7.6, 0, 0, 0.1);
    box(g, wallM, 7.7, H, 4.6, 0, 0.2, -1.1); box(g, C.inside, 7.1, 2.6, 0.15, 0, 0.2, 1.22);
    [-3.75, 3.75].forEach((x) => box(g, wallM, 0.2, H, 2.4, x, 0.2, 2.3));
    box(g, wallM, 7.7, H - 2.75, 2.4, 0, 2.95, 2.3);
    if (H > 4) {
      [-2.4, 0, 2.4].forEach((x) => { box(g, M.white, 1.65, 1.75, 0.08, x, 3.8, 3.5); [-0.38, 0.38].forEach((d) => box(g, shut, 0.72, 1.6, 0.12, x + d, 3.87, 3.52)); box(g, M.white, 1.8, 0.1, 0.3, x, 5.65, 3.55); });
      if (r() < 0.5) { box(g, M.stucco, 7.4, 0.14, 0.8, 0, 3.35, 3.9); for (let x = -3.5; x <= 3.5; x += 0.7) box(g, M.black, 0.06, 0.75, 0.06, x, 3.49, 4.25); box(g, M.black, 7.2, 0.07, 0.08, 0, 4.24, 4.25); for (let i = 0; i < 4; i++) box(g, pick(C.goods, r), 0.7, 0.75, 0.04, -2.4 + i * 1.5 + r() * 0.3, 3.55, 4.32); }
      if (r() < 0.5) box(g, M.white, 0.8, 0.5, 0.35, 3.0, 3.0, -3.55);
    }
    gable(g, pick([C.tinGray, C.tinRust, C.tinGray, M.tile, C.tinBlue], r), 7.9, 7.6, 1.6 + r() * 0.5, 0.2 + H, 0);
    const aw = box(g, pick([C.tinGray, C.tinRust, C.tinGreen, C.tinBlue, M.red], r), 7.6, 0.08, 2.1, 0, 2.72, 4.45); aw.rotation.x = 0.2;
    add(g, signGeo[sign], signMat, 0, 3.15, H > 4 ? 4.3 : 3.6, 6.4, 0.8, 1);   // ป้ายร้าน
    if (sign === 0 || sign === 5) shelves(g, r);
    else if (sign === 7) { [-2.2, 0.2, 2.4].forEach((x) => moto(g, x, 3.6, r)); for (let i = 0; i < 4; i++) cyl(g, M.black, 0.42, 0.18, -3.3, 0.2 + i * 0.22, 2.4, G.cyl8); person(g, 1.2, 2.5, r); }
    else {
      box(g, M.wood, 2.4, 0.95, 0.7, -2.2, 0.2, 2.4); for (let i = 0; i < 5; i++) box(g, pick(C.goods, r), 0.32, 0.24, 0.32, -3.1 + i * 0.45, 1.15, 2.4);
      cyl(g, C.steel, 0.35, 0.45, -1.4, 1.15, 2.4, G.cyl8); person(g, -2.2, 1.7, r);
      table(g, 0.9, 2.9, r); table(g, 2.7, 3.8, r);
    }
    if (r() < 0.5) moto(g, 3.0, 5.0, r);
    if (r() < 0.45) plants(g, -3.5, 4.4, r);
    if (r() < 0.25) cart(g, -1.4, 4.9, r);
  }
  // เรือนไม้ยกใต้ถุนสูง มีชาน บันได โอ่งน้ำ ราวตากผ้า
  function stiltHouse(g, r) {
    const roof = pick([C.tinRust, C.tinGray, M.tile, C.tinGreen], r);
    [-3, 0, 3].forEach((x) => [-2.2, 0.8, 2.8].forEach((z) => box(g, M.wood, 0.24, 2.3, 0.24, x, 0, z)));
    box(g, M.wood, 7, 0.18, 6, 0, 2.3, 0.3); box(g, C.plank, 6.6, 2.5, 3.8, 0, 2.48, -0.7);
    [-2, 2].forEach((x) => { box(g, M.cream, 1.3, 1.3, 0.1, x, 3.2, 1.22); box(g, pick(C.shutters, r), 1.1, 1.1, 0.14, x, 3.3, 1.22); }); box(g, C.inside, 1.1, 2.0, 0.12, 0, 2.48, 1.22);
    gable(g, roof, 7.6, 5.4, 2.6 + r() * 0.6, 4.98, -0.7);
    const eave = box(g, roof, 7.4, 0.08, 2.0, 0, 4.55, 2.1); eave.rotation.x = 0.3;
    for (let x = -3.3; x <= 3.31; x += 0.55) if (Math.abs(x - 1.9) > 0.8) box(g, M.wood, 0.07, 0.75, 0.07, x, 2.48, 3.22);
    for (let k = 0; k < 8; k++) box(g, M.wood, 1.2, 0.1, 0.34, 1.9, k * 0.31, 5.4 - k * 0.3);
    jar(g, -3.7, 3.6); if (r() < 0.6) jar(g, -3.7, 2.1);
    box(g, M.wood, 2.2, 0.12, 1.2, -1.2, 0.55, 0.6); if (r() < 0.7) person(g, -1.2, 1.5, r);           // แคร่ใต้ถุน
    if (r() < 0.6) moto(g, 0.6, -0.8, r);
    if (r() < 0.55) { box(g, M.black, 3.4, 0.03, 0.03, -1.4, 1.9, -1.8); for (let i = 0; i < 5; i++) box(g, pick(C.goods, r), 0.5, 0.65, 0.04, -2.8 + i * 0.7, 1.22, -1.8); }
    banana(g, 4.4, -1.5 + r() * 3, r); if (r() < 0.4) { box(g, M.white, 0.22, 1.4, 0.22, 4.3, 0, 3.6); box(g, M.gold, 0.9, 0.6, 0.8, 4.3, 1.4, 3.6); cone(g, M.red, 0.65, 0.7, 4.3, 2.0, 3.6); } else plants(g, -3, 4.8, r);
  }
  // บ้านปูนชั้นเดียว มีรั้วและต้นไม้หน้าบ้าน
  function house(g, r) {
    const wallM = pick(C.walls, r), w = 5.4 + r() * 1.4;
    box(g, wallM, w, 3.0, 5, 0, 0, -0.8); gable(g, pick([M.tile, C.tinBlue, C.tinGray, M.tile, C.tinGreen], r), w + 0.7, 6.2, 1.7, 3.0, -0.8);
    box(g, M.wood, 1.1, 2.2, 0.1, 0.4, 0, 1.72); [-1.8, 1.9].forEach((x) => { box(g, M.white, 1.4, 1.2, 0.08, x, 0.95, 1.72); box(g, pick(C.shutters, r), 1.2, 1.0, 0.12, x, 1.05, 1.72); });
    for (let x = -3.6; x <= 3.61; x += 0.6) if (Math.abs(x - 0.6) > 0.9) box(g, M.white, 0.09, 0.9, 0.09, x, 0, 4.3);
    if (r() < 0.6) tree(g, -2.9, 3.0, r); else banana(g, -3, 2.9, r);
    if (r() < 0.5) plants(g, 1.8, 2.2, r); if (r() < 0.4) moto(g, 2.6, 3.2, r); if (r() < 0.3) person(g, 0.5, 3.1, r);
  }
  // แถวชุมชน: [ระยะห่างราง, หันหน้าเข้าราง?, ความกว้างแปลง, ชนิด]
  const CR = 390;
  const ROWS = [[26, false, 7.9, "front"], [45, true, 7.9, "front"], [60, false, 9.4, "home"], [79, true, 7.9, "front"], [95, true, 10.5, "home"]];
  const STREETS = [35.5, 69.5];
  const overSite = (d, o, mw, md) => PLAN.some(([, ds, oo, w, dp]) => Math.abs(d - ds) < w / 2 + mw && Math.abs(o - sideO(oo)) < dp / 2 + md);
  const atStation = (d, o) => Math.abs(d) < 48 && o > -DT && o < 66;
  const laneGap = (d) => Math.abs(((d + 1000) % 104) - 52) < 4.5;      // ซอยตัดขวาง
  const LOTS = [];
  [1, -1].forEach((side) => ROWS.forEach(([off, face, w, kind], row) => {
    const r = rnd(4001 + row * 37 + (side > 0 ? 0 : 500));
    for (let d = -CR + r() * 4; d <= CR; d += w) {
      const o = sideO(side * off);
      if (laneGap(d) || atStation(d, o) || overSite(d, o, w / 2 + 2, 7) || (row === 4 && r() < 0.3)) continue;
      const k = r(), type = kind === "front" ? (k < 0.86 ? "shop" : k < 0.93 ? "house" : "stilt") : (k < 0.55 ? "stilt" : "house");
      LOTS.push({ d, off: side * off, face, type, seed: Math.floor(r() * 1e9) });
    }
  }));
  const inTown = (d, o) => Math.abs(d) < CR + 8 && Math.abs(o) > 18 && Math.abs(o) < (o > 0 ? 104 : 108) && !overSite(d, o, 6, 6);
  function community(g, s0, s1, cx, cy) {
    if (s1 < S - CR - 10 || s0 > S + CR + 10) return;
    const own = (s) => s >= s0 && s < s1;
    const town = new THREE.Group(), tm = trackPoint(at((s0 + s1) / 2));
    const spot = (d, o, flip) => { const t = trackPoint(at(S + d)); return group(town, t.x - cx - Math.sin(t.th) * o, t.z - tm.z, -(t.y - cy + Math.cos(t.th) * o), t.th + (o < 0 ? Math.PI : 0) + (flip ? Math.PI : 0)); };
    LOTS.forEach((L) => { if (!own(S + L.d)) return; const r = rnd(L.seed), one = spot(L.d, sideO(L.off), !L.face); ({ shop, stilt: stiltHouse, house })[L.type](one, r); });
    // ถนนในชุมชน เสาไฟพร้อมสายไฟ คนเดินถนน รถ
    [1, -1].forEach((side) => STREETS.forEach((off, si) => {
      const r = rnd(Math.floor(s0) + 7 + si * 3 + (side > 0 ? 0 : 11)), o = sideO(side * off);
      for (let d = -CR; d < CR; d += 8) {
        if (!own(S + d) || atStation(d, o) || overSite(d, o, 5, 3)) continue;
        const q = spot(d + 4, o, false);
        box(q, C.apron, 8.2, 0.06, 10.6, 0, -0.025, 0); box(q, C.street, 8.2, 0.08, 4.6, 0, -0.01, 0);
        if (Math.round((d + CR) / 8) % 4 === 0) { cyl(q, M.stucco, 0.16, 7.5, 0, 0, 2.5, G.cyl8); box(q, M.black, 0.1, 0.1, 1.3, 0, 7.0, 2.5); box(q, M.glow, 0.5, 0.16, 0.3, 0, 6.4, 1.7); }
        [2.0, 2.6, 3.1].forEach((z, i) => box(q, M.black, 8.1, 0.025, 0.025, 0, 6.7 + i * 0.14, z));
        const k = r();
        if (k < 0.16) person(q, (r() - 0.5) * 6, (r() - 0.5) * 3, r);
        else if (k < 0.24) moto(q, (r() - 0.5) * 6, 1.2, r);
        else if (k < 0.29) tuktuk(q, 0, -0.6, r() < 0.5 ? 0 : Math.PI, pick([M.blue, M.red, M.green, M.saffron], r));
        else if (k < 0.34) cart(q, (r() - 0.5) * 4, -1.4, r);
      }
    }));
    // ซอยตัดขวาง
    for (let d = -CR; d <= CR; d++) {
      if (((d + 1000) % 104) !== 52 || !own(S + d)) continue;
      [1, -1].forEach((side) => { for (let off = 22; off < 98; off += 6) { const o = sideO(side * off); if (atStation(d, o) || overSite(d, o, 4, 4)) continue; box(spot(d, o, false), C.street, 4.4, 0.09, 6.2, 0, -0.01, 0); } });
    }
    if (town.children.length) {
      const b = bake(town); b.position.y = tm.z - 1.0; g.add(b);
      const big = new Set([...C.walls, C.plank, C.tinGray, C.tinRust, C.tinBlue, C.tinGreen, M.tile, M.leaf, M.leafD]);
      b.children.forEach((me) => { me.castShadow = big.has(me.material); });     // ของจุกจิกไม่ต้องทอดเงา (ลดภาระการวาด)
    }
  }

  // เขตห้ามปลูกต้นไม้สุ่ม: ลานสถานี + ผังวัด + ชุมชน
  function inZone(s, o) {
    const d = s - S;
    if (Math.abs(d) < 75 && o > -DT - 16 && o < 66) return true;
    if (inTown(d, o)) return true;
    return PLAN.some(([, ds, oo, w, dp]) => Math.abs(d - ds) < w / 2 + 6 && Math.abs(o - sideO(oo)) < dp / 2 + 6);
  }
  const near = (s) => Math.abs(s - S) < R;
  const put = (g, obj, s, o, cx, cy, y) => {
    const t = trackPoint(at(s));
    obj.position.set(t.x - cx - Math.sin(t.th) * o, y === undefined ? t.z : y, -(t.y - cy + Math.cos(t.th) * o));
    obj.rotation.y = t.th + (o < 0 ? Math.PI : 0);   // หันหน้าเข้าราง
    g.add(obj);
  };
  function chunk(g, s0, s1, cx, cy) {
    if (s1 < S - R || s0 > S + R) return;
    community(g, s0, s1, cx, cy);
    const own = (s) => s >= s0 && s < s1;
    PLAN.forEach(([kind, ds, o, w], i) => {
      const s = S + ds; if (!own(s)) return;
      const site = new THREE.Group(); SITES[kind](site, rnd(i * 131 + 17));
      put(g, bake(site), s, sideO(o), cx, cy, trackPoint(at(s)).z - 0.85);
      // ป้ายชื่อ/ข้อความอยู่ในตาข่ายรวมแล้ว
    });
    // ต้นตาลและลั่นทมแซมตามแนวทาง
    const deco = new THREE.Group(), r = rnd(Math.floor(s0) + 99), tm = trackPoint(at((s0 + s1) / 2));
    for (let i = 0; i < 70; i++) {
      const s = s0 + r() * (s1 - s0), side = r() < 0.5 ? 1 : -1, o = sideO(side * (20 + Math.pow(r(), 1.3) * 260));
      if (!near(s) || inZone(s, o)) continue;
      const t = trackPoint(at(s)), x = t.x - cx - Math.sin(t.th) * o, z = -(t.y - cy + Math.cos(t.th) * o), k = r();
      const one = group(deco, x, t.z - tm.z, z);
      if (k < 0.55) sugarPalm(one, 0, 0, 8 + r() * 7); else if (k < 0.8) frangipani(one, 0, 0, r); else if (k < 0.92) chedi(one, 0, 0, 0, 4 + r() * 5, M.brickD); else for (let j = 0; j < 7; j++) box(one, M.brickD, 1 + r() * 2.4, 0.4 + r() * 1.4, 0.7, (r() - 0.5) * 9, -0.2, (r() - 0.5) * 5);
    }
    if (deco.children.length) { const b = bake(deco); b.position.y = tm.z - 1.1; g.add(b); }
  }
  // อาคารสถานี + ลานหน้าสถานี (เรียกจากตัวสร้างสถานีหลักแทนอาคารแบบทั่วไป)
  function building(g, cx, cy) {
    put(g, bake(stationHouse()), S, 19.6, cx, cy, trackPoint(S).z + 0.9);
    const fc = forecourt(), signs = fc.children.filter((o) => o.isMesh && o.material === WELCOME);
    signs.forEach((o) => fc.remove(o));
    const baked = bake(fc); signs.forEach((o) => baked.add(o));
    put(g, baked, S, 19.6, cx, cy, trackPoint(S).z + 0.9);
  }
  // ชุดชิ้นส่วนให้ฉากเมืองอื่น (ลพบุรี) ใช้ร่วม
  const kit = { M, C, G, m, add, box, cyl, cone, group, bake, buddha, chedi, prang, thaiRoof, gable, shop, stiltHouse, house, person, moto, tuktuk, cart, tree, banana, frangipani, sugarPalm, plants, stall, lantern, flag, textMat, pick, put, ground };
  return { near, inZone, chunk, building, ground, kit };
}
