/* =====================================================================
   แลนด์มาร์กข้างสถานีดอนเมือง (อ้างอิงภาพดาวเทียม) — ฝั่งตะวันออกของทางรถไฟ (ขวามือขาขึ้น = o ติดลบ)
   ทางรถไฟ → ถนนวิภาวดีรังสิต + โทลล์เวย์ยกระดับ (อุตราภิมุข) → อาคารผู้โดยสาร → ลานจอด → รันเวย์ตะวันตก
   → สนามหญ้า/สนามกอล์ฟ → รันเวย์ตะวันออก → โรงเก็บเครื่องบิน
   พิกัดทั้งหมดอิงแนวราง: s = ระยะตามทาง, o = ระยะตั้งฉาก (ม.) · ขนาด/ระยะเป็นค่าประมาณ ไม่ใช่แบบจริง
   เครื่องบินขึ้นลงและรถบนถนนขยับตลอดเวลาเมื่อขบวนอยู่ใกล้
   ===================================================================== */
export function createAirport(k) {
  const { THREE, scene, mat, ribbon, canvasTex, trackPoint, geo, geoBox, station } = k;
  const S = station.s, S0 = S - 1900, S1 = S + 2300;      // เขตสนามบินตามแนวราง
  const RW = [-500, -880], R0 = S - 1650, R1 = S + 2000;  // ศูนย์กลางรันเวย์ และปลายรันเวย์
  const [TA, TB] = k.toll || [S0, S1];                     // ช่วงถนนวิภาวดี + โทลล์เวย์ยกระดับ
  const road = (s) => s > TA && s < TB;
  const inZone = (s, o) => (s > S0 && s < S1 && o < -14 && o > -1200) || (road(s) && o < -14 && o > -80);

  let MT = null;
  function mats() {
    if (MT) return MT;
    const m = (c, o) => mat(c, Object.assign({ roughness: 0.9, side: THREE.DoubleSide }, o));
    const glass = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = "#3d5f78"; g.fillRect(0, 0, w, h); g.fillStyle = "#dfe3e6"; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 24, w, 24); g.fillRect(0, 62, w, 7);
      for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 4, h);
    }, true);
    const sign = canvasTex(2048, 256, (g, w) => {
      g.fillStyle = "#123a6b"; g.fillRect(0, 0, w, 256); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "700 112px 'IBM Plex Sans Thai', system-ui"; g.fillText("ท่าอากาศยานดอนเมือง", w / 2, 88);
      g.font = "600 60px system-ui"; g.fillText("DON MUEANG INTERNATIONAL AIRPORT (DMK)", w / 2, 198);
    });
    MT = {
      grass: m(0x6f8f4a), green: m(0x5d9a45), sand: m(0xd9c690), water: m(0x3f6f82, { roughness: 0.2, metalness: 0.3 }),
      apron: m(0xb9b8b2), asphalt: m(0x3a3d41), road: m(0x4a4d52), white: m(0xf2f2ee), yellow: m(0xe8bd2a), median: m(0x7d9a58),
      conc: m(0xb9bab6, { roughness: 0.8 }), term: m(0xffffff, { map: glass, roughness: 0.3, metalness: 0.35 }),
      roof: m(0xd7dbde, { roughness: 0.45, metalness: 0.45 }), hangar: m(0xaeb6bd, { metalness: 0.4, roughness: 0.5 }), dark: m(0x2f3338),
      red: m(0xc62828, { roughness: 0.5 }), sign: new THREE.MeshBasicMaterial({ map: sign, side: THREE.DoubleSide })
    };
    return MT;
  }

  /* ---------------- เครื่องบินโดยสารลำตัวแคบ (ยาว ~38 ม.) หัวหันไปทาง +x ---------------- */
  const LIVERY = [[0xf4f5f6, 0xd7141a], [0xf8c51c, 0x2b2f36], [0xf4f5f6, 0x1c4fa0], [0xd7141a, 0xf4f5f6], [0xf4f5f6, 0x6a2c8f]];
  const planeCache = new Map();
  function wingGeo(rootC, tipC, span, sweep, thick) {
    const sh = new THREE.Shape();
    sh.moveTo(rootC / 2, 0); sh.lineTo(rootC / 2 - sweep, span); sh.lineTo(rootC / 2 - sweep - tipC, span); sh.lineTo(-rootC / 2, 0); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2); return g;
  }
  function plane(i) {
    if (planeCache.has(i)) return planeCache.get(i).clone();
    const [bodyC, tailC] = LIVERY[i % LIVERY.length];
    const g = new THREE.Group(), M = mats();
    const body = mat(bodyC, { roughness: 0.35, metalness: 0.25 }), tail = mat(tailC, { roughness: 0.4, metalness: 0.2 }), wingM = mat(0xc9ced3, { roughness: 0.4, metalness: 0.45 });
    const add = (geom, m2, x, y, z) => { const me = new THREE.Mesh(geom, m2); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
    const tube = (r0, r1, len, m2, x, y, z) => { const me = add(new THREE.CylinderGeometry(r1, r0, len, 20), m2, x, y, z); me.rotation.z = -Math.PI / 2; return me; };
    const Y = 3.9;
    tube(1.95, 1.95, 25, body, 0, Y, 0);
    const nose = add(new THREE.SphereGeometry(1.95, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), body, 12.5, Y, 0); nose.rotation.z = -Math.PI / 2; nose.scale.set(1, 2.1, 1);
    tube(0.5, 1.95, 8.5, body, -16.75, Y + 0.0, 0).rotation.z = Math.PI / 2;
    [1.93, -1.93].forEach((z) => add(new THREE.BoxGeometry(24, 0.42, 0.06), M.dark, 0.2, Y + 0.45, z));   // แถวหน้าต่าง
    [1.97, -1.97].forEach((z) => add(new THREE.BoxGeometry(27, 0.5, 0.05), tail, -0.5, Y - 0.35, z));
    add(new THREE.BoxGeometry(1.3, 0.7, 2.6), M.dark, 13.6, Y + 0.95, 0);                                  // กระจกห้องนักบิน
    [1, -1].forEach((d) => {
      const w = add(wingGeo(6.8, 1.8, 16, 7.2, 0.35), wingM, 0.5, Y - 0.9, d * 1.2); w.rotation.x = d * (Math.PI / 2 - 0.08);
      add(new THREE.BoxGeometry(1.4, 2.1, 0.18), tail, -7.0, Y + 1.0, d * 17.1);                           // ปลายปีกงอ
      const h = add(wingGeo(3.6, 1.2, 6.4, 3.4, 0.25), wingM, -17.2, Y + 0.7, d * 0.6); h.rotation.x = d * Math.PI / 2;
      tube(1.05, 1.15, 4.4, body, 2.2, Y - 2.2, d * 6.2); tube(0.95, 0.95, 0.1, M.dark, 4.45, Y - 2.2, d * 6.2);
      add(new THREE.BoxGeometry(0.4, 1.4, 0.4), M.dark, -0.6, 0.9, d * 3.6);
      add(new THREE.CylinderGeometry(0.62, 0.62, 0.9, 14), M.dark, -0.6, 0.62, d * 3.6).rotation.x = Math.PI / 2;
    });
    add(wingGeo(6.2, 2.2, 7.2, 5.4, 0.35), tail, -15.6, Y + 1.5, 0);                                       // แพนหางดิ่ง
    add(new THREE.BoxGeometry(0.3, 2.2, 0.3), M.dark, 9.5, 1.3, 0);
    add(new THREE.CylinderGeometry(0.45, 0.45, 0.7, 12), M.dark, 9.5, 0.45, 0).rotation.x = Math.PI / 2;
    planeCache.set(i, g); return g.clone();
  }

  /* ---------------- ฉากนิ่งของแต่ละชิ้น ---------------- */
  function roads(g, P, s0, s1, cx, cy) {
    if (s1 < TA || s0 > TB) return;
    const M = mats(), TH = 10.2, rows = P.filter((p) => p.s >= TA && p.s <= TB);
    const own = (s) => s >= s0 && s < s1 && road(s);
    const tp = (s) => { const t = trackPoint(s); return { s, x: t.x - cx, y: t.y - cy, th: t.th, gz: geo.ground(s) }; };
    const at = (p, o, h) => [p.x - Math.sin(p.th) * o, p.y + Math.cos(p.th) * o, p.gz + h];
    const up = (s) => Math.max(0, Math.min(1, (s - TA) / 260, (TB - s) / 260));   // ทางลาดขึ้น/ลงที่ปลาย
    const dk = (s) => 0.7 + (TH - 0.7) * up(s);
    const mesh = (pts, m2) => { const me = new THREE.Mesh(ribbon(pts), m2); me.receiveShadow = true; g.add(me); };
    const strip = (a, b, h, m2) => { if (rows.length > 1) mesh(rows.map((p) => [at(p, a, h), at(p, b, h)]), m2); };
    const deck = (a, b, dz, m2) => { if (rows.length > 1) mesh(rows.map((p) => [at(p, a, dk(p.s) + dz), at(p, b, dk(p.s) + dz)]), m2); };
    const put = (o3, p, o, h) => { const [x, y, z] = at(p, o, h); o3.position.set(x, z, -y); o3.rotation.y = p.th; g.add(o3); };
    const box = (m2, sx, sy, sz) => { const b = new THREE.Mesh(geoBox, m2); b.scale.set(sx, sy, sz); b.castShadow = true; b.receiveShadow = true; return b; };
    const every = (step, fn) => { for (let s = Math.ceil(s0 / step) * step; s < s1; s += step) if (own(s)) fn(s); };
    // ---- ถนนวิภาวดีรังสิต (ขาออกชิดราง ขาเข้าอีกฝั่ง) + เกาะกลางใต้โทลล์เวย์
    strip(-23, -40, 0.5, M.road); strip(-40, -52, 0.55, M.median); strip(-52, -69, 0.5, M.road); strip(-71, -78, 0.5, M.road);
    [-23.4, -39.6, -52.4, -68.6].forEach((o) => strip(o + 0.15, o - 0.15, 0.62, M.white));
    [-28.8, -34.4, -57.8, -63.4].forEach((o) => every(12, (s) => put(box(M.white, 4.5, 0.04, 0.18), tp(s), o, 0.6)));
    // ---- โทลล์เวย์ยกระดับ: พื้น ราวกันตก เสาตอม่อ
    deck(-37, -55, 0, M.asphalt); deck(-37, -55, -0.6, M.conc);
    [-37, -55].forEach((o) => { if (rows.length > 1) mesh(rows.map((p) => [at(p, o, Math.max(0.5, dk(p.s) - 1.4)).concat([p.s / 8, 0]), at(p, o, dk(p.s) + 1.0).concat([p.s / 8, 1])]), M.conc); });
    deck(-45.7, -46.3, 0.06, M.yellow);
    [-41.5, -50.5].forEach((o) => every(12, (s) => put(box(M.white, 4.5, 0.04, 0.18), tp(s), o, dk(s) + 0.07)));
    every(40, (s) => { const h = dk(s); if (h < 3.5) return; const p = tp(s); put(box(M.conc, 2.2, h - 1.4, 3.2), p, -46, (h - 1.4) / 2); put(box(M.conc, 2.4, 1.2, 15), p, -46, h - 2.0); });
  }
  function chunk(g, P, s0, s1, cx, cy) {
    roads(g, P, s0, s1, cx, cy);
    if (s1 < S0 || s0 > S1) return;
    const M = mats();
    const own = (s) => s >= s0 && s < s1 && s >= S0 && s <= S1;
    const tp = (s) => { const t = trackPoint(s); return { s, x: t.x - cx, y: t.y - cy, th: t.th, gz: geo.ground(s) }; };
    const at = (p, o, h) => [p.x - Math.sin(p.th) * o, p.y + Math.cos(p.th) * o, p.gz + h];
    const rows = P.filter((p) => p.s >= S0 && p.s <= S1);
    // แถบตามแนวราง o จาก a ถึง b (a > b) สูง h จากพื้น
    const strip = (a, b, h, m2, from = S0, to = S1) => {
      const r = rows.filter((p) => p.s >= from && p.s <= to); if (r.length < 2) return;
      const me = new THREE.Mesh(ribbon(r.map((p) => [at(p, a, h), at(p, b, h)])), m2); me.receiveShadow = true; g.add(me);
    };
    const wall = (o, h0, h1, m2, from, to, tile) => {
      const r = rows.filter((p) => p.s >= from && p.s <= to); if (r.length < 2) return;
      g.add(new THREE.Mesh(ribbon(r.map((p) => [at(p, o, h0).concat([p.s / tile, 0]), at(p, o, h1).concat([p.s / tile, 1])])), m2));
    };
    const put = (o3, p, o, h, rotY = 0) => { const [x, y, z] = at(p, o, h); o3.position.set(x, z, -y); o3.rotation.y = p.th + rotY; g.add(o3); return o3; };
    const box = (m2, sx, sy, sz) => { const b = new THREE.Mesh(geoBox, m2); b.scale.set(sx, sy, sz); b.castShadow = true; b.receiveShadow = true; return b; };
    // ---- พื้นสนามบิน
    strip(-80, -1200, 0.3, M.grass);
    // ---- รั้วสนามบิน
    wall(-84, 0.3, 2.4, M.hangar, S0, S1, 4);
    // ---- อาคารผู้โดยสาร 2 หลัง ยาวตามแนวถนน + หลังคา + ป้ายชื่อ
    [[S - 1250, S - 230], [S + 40, S + 620]].forEach(([a, b]) => {
      wall(-112, 0.3, 13, M.term, a, b, 24); wall(-182, 0.3, 13, M.term, a, b, 24);   // เตี้ยกว่าระดับสายตาบนทางยกระดับ → เห็นรันเวย์ข้ามหลังคา
      strip(-106, -188, 13.2, M.roof, a, b);
      strip(-130, -164, 15, M.roof, a + 20, b - 20); wall(-130, 13, 15, M.term, a + 20, b - 20, 12); wall(-164, 13, 15, M.term, a + 20, b - 20, 12);
      strip(-96, -112, 6.5, M.roof, a, b);
      for (let s = Math.ceil(s0 / 30) * 30; s < s1; s += 30) if (own(s) && s > a && s < b) put(box(M.conc, 0.5, 6.2, 0.5), tp(s), -98, 3.4);
      [a, b].forEach((s) => { if (own(s)) put(box(M.roof, 0.6, 12.8, 70), tp(s), -147, 6.7); });
      const mid = (a + b) / 2;
      if (own(mid)) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(90, 11.25), M.sign); put(sg, tp(mid), -105.5, 8, Math.PI); }
    });
    // ทางเดินลอยฟ้าจากสถานีรถไฟข้ามถนนเข้าอาคารผู้โดยสาร
    if (own(S - 70)) { const p = tp(S - 70); put(box(M.term, 6, 4, 90), p, -66, 14.6); put(box(M.roof, 7, 0.5, 91), p, -66, 16.9); }
    // ---- ลานจอด เทียบเครื่องบิน + สะพานเทียบ
    strip(-188, -392, 0.5, M.apron, S - 1500, S + 1500);
    for (let i = 0, s = S - 1160; s < S + 640; s += 150, i++) {
      if (!own(s)) continue;
      const p = tp(s), jet = plane(i);
      put(jet, p, -243, 0.5, -Math.PI / 2 + Math.PI);        // หัวเครื่องหันเข้าอาคาร (+o)
      put(box(M.hangar, 3, 2.8, 36), tp(s + 6), -201, 5.2); put(box(M.dark, 0.8, 4, 0.8), tp(s + 6), -214, 2.4);
      [-1, 1].forEach((d) => put(box(M.yellow, 3, 1.4, 1.8), tp(s + d * 18), -262, 1.2));
    }
    // ---- ทางขับ + รันเวย์สองเส้น
    strip(-398, -422, 0.55, M.asphalt, R0, R1); strip(-409.8, -410.2, 0.64, M.yellow, R0, R1);
    RW.forEach((c) => {
      strip(c + 30, c - 30, 0.55, M.asphalt, R0, R1);
      [c + 27, c - 27].forEach((o) => strip(o + 0.6, o - 0.6, 0.64, M.white, R0, R1));
      for (let s = Math.ceil(s0 / 60) * 60; s < s1; s += 60) if (own(s) && s > R0 + 90 && s < R1 - 90) put(box(M.white, 32, 0.06, 1), tp(s), c, 0.62);
      [R0 + 25, R1 - 25].forEach((s) => { if (own(s)) for (let o = -22; o <= 22; o += 5.5) if (Math.abs(o) > 3) put(box(M.white, 36, 0.06, 2.2), tp(s), c + o, 0.62); });
      for (let s = Math.ceil(s0 / 60) * 60; s < s1; s += 60) if (own(s) && s >= R0 && s <= R1) [c + 33, c - 33].forEach((o) => put(box(M.yellow, 0.5, 0.5, 0.5), tp(s), o, 0.8));
    });
    [R0 + 300, S - 300, S + 700, R1 - 300].forEach((s) => { if (own(s)) put(box(M.asphalt, 28, 0.08, 480), tp(s), -650, 0.58); });
    // ---- สนามกอล์ฟกลางสนามบิน: แฟร์เวย์ บ่อน้ำ บังเกอร์
    for (let i = 0; i < 22; i++) {
      const s = R0 + 180 + i * 160, o = -600 - ((i * 73) % 190); if (!own(s)) continue;
      const kind = i % 3, disc = new THREE.Mesh(new THREE.CircleGeometry(1, 24), kind === 0 ? M.water : kind === 1 ? M.sand : M.green);
      disc.rotation.x = -Math.PI / 2; disc.scale.set(kind === 1 ? 14 : 34, kind === 1 ? 9 : 22, 1);
      const [x, y, z] = at(tp(s), o, 0.5); disc.position.set(x, z, -y); g.add(disc);
    }
    // ---- โรงเก็บเครื่องบิน + หอบังคับการบิน ฝั่งตะวันออก
    for (let s = S - 1500; s < S + 1700; s += 230) {
      if (!own(s)) continue;
      const p = tp(s); put(box(M.hangar, 90, 14, 70), p, -1045, 7.3);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(36, 36, 90, 20, 1, false, -Math.PI / 2, Math.PI), M.roof); roof.rotation.order = "YXZ"; roof.rotation.set(0, 0, Math.PI / 2); roof.scale.set(0.24, 1, 1);
      const grp = new THREE.Group(); grp.add(roof); put(grp, p, -1045, 14.2);
      put(box(M.dark, 60, 11, 0.5), p, -1009.8, 5.8);
    }
    if (own(S + 380)) {
      const p = tp(S + 380), shaft = new THREE.Mesh(new THREE.CylinderGeometry(4, 5.5, 52, 16), M.conc); put(shaft, p, -960, 26);
      put(new THREE.Mesh(new THREE.CylinderGeometry(9, 7, 6, 16), M.term), p, -960, 55); put(new THREE.Mesh(new THREE.CylinderGeometry(9.8, 9.8, 1.2, 16), M.roof), p, -960, 58.6);
      put(box(M.red, 0.5, 8, 0.5), p, -960, 63);
    }
  }

  /* ---------------- ของเคลื่อนไหว: เครื่องบินขึ้นลง + รถบนถนน ---------------- */
  let live = null, clock = 0;
  function makeLive() {
    const root = new THREE.Group(); scene.add(root);
    // ลงจอดรันเวย์ตะวันตก 2 ลำ · วิ่งขึ้นรันเวย์ตะวันออก 2 ลำ สลับจังหวะกัน
    const flights = [["land", 0], ["land", 0.5], ["takeoff", 0.25], ["takeoff", 0.75]].map(([kind, phase], i) => {
      const body = plane(i + 1), pitch = new THREE.Group(), holder = new THREE.Group(); pitch.add(body); holder.add(pitch); root.add(holder);
      return { kind, phase, holder, pitch };
    });
    const N = 150, car = new THREE.InstancedMesh(geoBox, mat(0xffffff, { roughness: 0.4, metalness: 0.4 }), N), top = new THREE.InstancedMesh(geoBox, mat(0x1c2630, { roughness: 0.2, metalness: 0.6 }), N);
    car.frustumCulled = top.frustumCulled = false; car.castShadow = true; root.add(car, top);
    const col = [0xe8e8e8, 0x2b2f35, 0xb3262e, 0x2d5ea8, 0xd9d9d9, 0xe8b21c, 0x3a8a55, 0x8a8f96], c = new THREE.Color();
    const lanes = [[-26, 1, 0.5], [-31.6, 1, 0.5], [-55, -1, 0.5], [-60.6, -1, 0.5], [-41.5, 1, 10.2], [-50.5, -1, 10.2]];
    const cars = Array.from({ length: N }, (_, i) => { const [o, dir, h] = lanes[i % lanes.length]; car.setColorAt(i, c.setHex(col[(i * 5) % col.length])); return { o, dir, h, base: (i * 997) % 3600, v: h > 5 ? 26 : 14 + (i % lanes.length) * 1.6 }; });
    return { root, flights, car, top, cars };
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const ease = (t) => Math.max(0, Math.min(1, t));
  // ตำแหน่ง (s, สูง, มุมเชิด) ตามเวลาของเที่ยวบิน t = 0..1
  function path(kind, t) {
    if (kind === "land") {
      const air = 0.55;
      if (t < air) { const u = t / air; return { s: S - 2900 + 1650 * u, h: 150 * (1 - u) + 0.6 * u, pitch: u > 0.9 ? 0.07 : 0.04 }; }
      const u = (t - air) / (1 - air); return { s: S - 1250 + 2400 * (1 - (1 - u) * (1 - u)), h: 0.6, pitch: 0.07 * (1 - ease(u * 5)) };
    }
    const roll = 0.45;
    if (t < roll) { const u = t / roll; return { s: R0 + 120 + 1700 * u * u, h: 0.6, pitch: 0.2 * ease((u - 0.85) / 0.15) }; }
    const u = (t - roll) / (1 - roll); return { s: R0 + 1820 + 2300 * u, h: 0.6 + 330 * u * (0.5 + 0.5 * u), pitch: 0.2 };
  }
  function tick(dt, sNow) {
    const near = sNow > Math.min(S0 - 5000, TA - 2500) && sNow < Math.max(S1 + 5000, TB + 2500);
    if (!near) { if (live) live.root.visible = false; return; }
    if (!live) live = makeLive();
    live.root.visible = true; clock += Math.min(dt, 0.1);
    live.flights.forEach((f) => {
      const t = (clock / 48 + f.phase) % 1, p = path(f.kind, t), s = Math.max(0, Math.min(geo.total, p.s)), tr = trackPoint(s), o = f.kind === "land" ? RW[0] : RW[1];
      f.holder.position.set(tr.x - Math.sin(tr.th) * o, geo.ground(s) + p.h, -(tr.y + Math.cos(tr.th) * o)); f.holder.rotation.y = tr.th; f.pitch.rotation.z = p.pitch;
    });
    const len = 3600, from = sNow - 1800;
    live.cars.forEach((cc, i) => {
      const s = from + (((cc.base + cc.dir * cc.v * clock - from) % len) + len) % len, show = road(s) && s > 0 && s < geo.total;
      const tr = trackPoint(Math.max(0, Math.min(geo.total, s))), h = cc.h > 5 ? 0.7 + 9.5 * Math.max(0, Math.min(1, (s - TA) / 260, (TB - s) / 260)) : cc.h;
      const x = tr.x - Math.sin(tr.th) * cc.o, y = show ? geo.ground(s) + h : -500, z = -(tr.y + Math.cos(tr.th) * cc.o);
      eu.set(0, tr.th, 0); q.setFromEuler(eu);
      m4.compose(v.set(x, y + 0.75, z), q, sc.set(4.4, 0.8, 1.8)); live.car.setMatrixAt(i, m4);
      m4.compose(v.set(x, y + 1.4, z), q, sc.set(2.3, 0.6, 1.65)); live.top.setMatrixAt(i, m4);
    });
    live.car.instanceMatrix.needsUpdate = live.top.instanceMatrix.needsUpdate = true;
  }
  return { inZone, road, chunk, tick, s: S, flights: () => (live ? live.flights.map((f) => f.holder.position.toArray()) : []) };
}
