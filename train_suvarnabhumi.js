/* =====================================================================
   อาคารผู้โดยสารท่าอากาศยานสุวรรณภูมิ (สายสนามบิน) — ขบวนวิ่งลงจากทางยกระดับ ลอดเข้าใต้ตัวอาคารไปยังสถานีใต้ดิน
   อ้างอิงลักษณะจริง: อาคารยาวขวางแนวราง หน้ากระจกเต็มบาน หลังคาโค้งเหล็กเรียงตามความยาวพร้อมช่องแสงกลางหลังคา
   ถนนขาออกยกระดับหน้าอาคาร เสาค้ำเรียวชายคายื่น และหอบังคับการบินสูง ~132 ม. ข้างอาคาร
   เป็นฉากแต่งเชิงศิลป์ ขนาดและตำแหน่งเป็นค่าประมาณ ไม่ใช่แบบจริง
   พิกัดภายใน: x = ตามแนวราง (0 = หน้าอาคาร) · z = ขวางแนวราง (+z = ขวามือของทิศขาออก) · y = ขึ้น
   ===================================================================== */
export function createSuvarnabhumi(api) {
  const { THREE, scene, mat, canvasTex, trackPoint, geo, rnd, cityLit } = api;
  const FX = 31330, D = 330, HZ = 330;            // s ของหน้าอาคาร · ความลึกตามราง · ครึ่งความยาวขวางราง
  const FRONT = 26, OPEN = 16;                    // ความสูงผนังกระจก · ครึ่งความกว้างช่องทางรถไฟลอดใต้อาคาร
  const rect = { a0: -1650, a1: D + 420, l: 1000 };   // เขตสนามบิน: กันตึกอื่น/ต้นไม้ (ตามราง / ขวางราง)

  /* ---------------- วัสดุ ---------------- */
  const m = (c, o) => mat(c, Object.assign({ roughness: 0.7, side: THREE.DoubleSide }, o));
  const T = (w, h, draw, rx, ry) => { const t = canvasTex(w, h, draw, true); if (rx) t.repeat.set(rx, ry); return t; };
  const glassMap = T(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#7fa3bd"); gr.addColorStop(1, "#3c5a72"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.5, 0); g.lineTo(w * 0.72, 0); g.lineTo(w * 0.22, h); g.fill();
    g.fillStyle = "#e9ecee"; g.fillRect(0, 0, 5, h); g.fillRect(0, 0, w, 7); g.fillRect(0, h * 0.5 - 3, w, 5);
  });
  const MM = {
    glass: m(0xffffff, { map: glassMap, roughness: 0.15, metalness: 0.45, emissive: 0x000000 }),
    concrete: m(0xcfcac0, { roughness: 0.85 }), white: m(0xf3f4f2, { roughness: 0.5 }), steel: m(0xb9bec3, { metalness: 0.7, roughness: 0.35 }),
    roof: m(0xe7ebee, { metalness: 0.55, roughness: 0.35 }), sky: m(0x6fa8c8, { roughness: 0.1, metalness: 0.5, emissive: 0x16384e }),
    dark: m(0x1d2227, { roughness: 0.8 }), asphalt: m(0x3a3c40, { roughness: 0.95 }), apron: m(0xbdb8ac, { roughness: 0.95 }), line: m(0xf2f2f2),
    yellow: m(0xe8b82a), trunk: m(0x6b5440), leaf: m(0x3f7a2c), glow: m(0xfff2c8, { emissive: 0xfff2c8, emissiveIntensity: 1.4 }),
    cars: [0xe6e6e6, 0x1f2a3a, 0x9aa1a8, 0xb3261e, 0x2e5fb3, 0xf1c40f, 0x222222].map((c) => m(c, { roughness: 0.4 })),
    tower: m(0xe8eaec, { roughness: 0.5 }), band: m(0x2c3e50, { metalness: 0.5, roughness: 0.2, emissive: 0x0a1620 })
  };
  cityLit.push(MM.glass); MM.glass.emissiveMap = glassMap; MM.glass.emissive = new THREE.Color(0xffd89a); MM.glass.emissiveIntensity = 0;
  const signT = canvasTex(2048, 256, (g, w) => {
    g.fillStyle = "#12315c"; g.fillRect(0, 0, w, 256); g.strokeStyle = "#f1c75a"; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, 236);
    g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "700 128px 'IBM Plex Sans Thai', system-ui"; g.fillText("ท่าอากาศยานสุวรรณภูมิ", w / 2, 96); g.font = "700 62px system-ui"; g.fillText("SUVARNABHUMI AIRPORT", w / 2, 200);
  });
  const SIGN = new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide });
  const SIGN2 = new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide });

  /* ---------------- ชิ้นพื้นฐาน ---------------- */
  const GB = new THREE.BoxGeometry(1, 1, 1), GC = new THREE.CylinderGeometry(1, 1, 1, 14), GI = new THREE.IcosahedronGeometry(1, 1);
  const box = (p, material, w, h, d, x, y, z) => { const me = new THREE.Mesh(GB, material); me.scale.set(w, h, d); me.position.set(x, y + h / 2, z); p.add(me); return me; };
  const cyl = (p, material, r0, r1, h, x, y, z) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 14), material); me.position.set(x, y + h / 2, z); p.add(me); return me; };
  // แผ่นระนาบ: ซ้ำลายตามขนาดจริง (tx × ty ช่อง) · ry = ทิศหน้า
  const panel = (p, material, w, h, tx, ty, x, y, z, ry) => {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tx, uv.getY(i) * ty);
    const me = new THREE.Mesh(g, material); me.position.set(x, y + h / 2, z); me.rotation.y = ry; p.add(me); return me;
  };
  function bake(src) {
    src.updateMatrixWorld(true); const by = new Map();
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

  /* ---------------- ตัวอาคาร ---------------- */
  function building() {
    const g = new THREE.Group(), r = rnd(3331);
    // ลานคอนกรีตใต้อาคาร + ลานหน้าอาคาร
    // เว้นแนวทางรถไฟ/ร่องทางลงใต้ดินตรงกลางไว้ (ไม่ปูทับ)
    [-1, 1].forEach((d) => box(g, MM.apron, D + 150, 0.2, HZ + 60 - OPEN, (D - 150) / 2, -0.15, d * (OPEN + (HZ + 60 - OPEN) / 2)));
    // ผนังหน้า (ฝั่งขบวนวิ่งเข้า): กระจกเต็มบาน เว้นช่องกลางให้ทางรถไฟลอดใต้อาคาร
    const wall = (z0, z1) => { const w = z1 - z0; panel(g, MM.glass, w, FRONT, w / 6, FRONT / 6, 0, 0, (z0 + z1) / 2, -Math.PI / 2); };
    wall(-HZ, -OPEN); wall(OPEN, HZ);
    box(g, MM.white, 3, 12, 2 * OPEN, 0, FRONT - 12, 0);                                // คานเหนือช่องลอด (ปากอุโมงค์ใต้อาคาร)
    box(g, MM.dark, 2.4, 3, 2 * OPEN + 6, 0.2, FRONT - 15, 0);
    box(g, MM.concrete, D * 0.5, 2.2, 2 * OPEN + 4, D * 0.25, FRONT - 14.2, 0);          // พื้นอาคารคร่อมเหนือทางลงใต้ดิน
    [-OPEN - 1.5, OPEN + 1.5].forEach((z) => box(g, MM.concrete, D * 0.5, FRONT - 2, 2.4, D * 0.25, 0, z));   // ผนังข้างช่องลอด
    // ผนังหัว-ท้าย + ผนังหลัง
    [-HZ, HZ].forEach((z) => panel(g, MM.glass, D, FRONT, D / 6, FRONT / 6, D / 2, 0, z, 0));
    panel(g, MM.glass, 2 * HZ, FRONT, 2 * HZ / 6, FRONT / 6, D, 0, 0, Math.PI / 2);
    // เสาเหล็กเรียวรับชายคาด้านหน้า (V) + ชายคาที่ยื่นออก
    for (let z = -HZ + 15; z <= HZ - 14; z += 30) {
      if (Math.abs(z) < OPEN + 8) continue;
      [-1, 1].forEach((d) => { const c = cyl(g, MM.white, 0.7, 0.5, 24, -17, 0, z + d * 1.6); c.rotation.z = -0.62; c.position.x = -9; c.position.y = 12; });
    }
    [-1, 1].forEach((d) => box(g, MM.roof, 36, 1.6, HZ - OPEN, -14, FRONT + 0.8, d * (OPEN + (HZ - OPEN) / 2)));   // ชายคายื่น (เว้นช่องรถไฟ)
    // หลังคาโค้งเหล็ก 3 ช่วง ตามความยาวอาคาร + ช่องแสงกลางหลังคา
    const W = D / 3, rise = 15, N = 16;
    for (let i = 0; i < 3; i++) {
      const sh = new THREE.Shape(), top = (t) => rise * Math.pow(Math.sin(Math.PI * t), 0.8);
      sh.moveTo(0, 0); for (let k = 0; k <= N; k++) { const t = k / N; sh.lineTo(W * t, top(t) + 1.2); }
      for (let k = N; k >= 0; k--) { const t = k / N; sh.lineTo(W * t, top(t) - 0.4); }
      const gm = new THREE.ExtrudeGeometry(sh, { depth: 2 * HZ, bevelEnabled: false, curveSegments: 4 }); gm.translate(0, 0, -HZ);
      const v = new THREE.Mesh(gm, MM.roof); v.position.set(i * W, FRONT, 0); g.add(v);
      box(g, MM.sky, 15, 0.7, 2 * HZ - 14, i * W + W / 2, FRONT + rise + 1.0, 0);                          // ช่องแสง
      for (let z = -HZ; z <= HZ; z += 22) box(g, MM.steel, W + 1, 0.5, 0.7, i * W + W / 2, FRONT + rise * 0.6, z);   // โครงเหล็กถักขวาง
    }
    for (let i = 0; i <= 3; i++) box(g, MM.white, 2.4, 3, 2 * HZ, i * W, FRONT - 3, 0);                      // คานรับหลังคา
    // ป้ายชื่อใหญ่ เหนือช่องลอด
    panel(g, SIGN, 100, 12.5, 1, 1, -0.4, FRONT + 4, 0, -Math.PI / 2);
    panel(g, SIGN2, 70, 8.7, 1, 1, D / 2, FRONT + 21, -HZ - 0.4, Math.PI);
    // ---- ถนนขาออกยกระดับหน้าอาคาร + เสาค้ำ + ราว
    const RX0 = -50, RX1 = -6, RY = 11;
    box(g, MM.concrete, RX1 - RX0, 1.4, 2 * HZ, (RX0 + RX1) / 2, RY - 1.4, 0);
    box(g, MM.asphalt, RX1 - RX0 - 2, 0.05, 2 * HZ, (RX0 + RX1) / 2, RY, 0);
    [RX0 + 1, RX1 - 1].forEach((x) => box(g, MM.white, 0.6, 1.1, 2 * HZ, x, RY, 0));
    for (let i = 1; i <= 2; i++) box(g, MM.line, 0.25, 0.04, 2 * HZ - 40, RX0 + i * (RX1 - RX0) / 3, RY + 0.05, 0);
    for (let z = -HZ + 12; z <= HZ - 12; z += 24) { if (Math.abs(z) < OPEN + 6) continue; [RX0 + 8, RX1 - 8].forEach((x) => box(g, MM.concrete, 2.2, RY - 1.4, 2.2, x, 0, z)); }
    // ทางลาดปลายถนน
    [-1, 1].forEach((d) => { const ramp = box(g, MM.concrete, RX1 - RX0, 1.4, 90, (RX0 + RX1) / 2, 0, d * (HZ + 44)); ramp.rotation.x = -d * 0.123; ramp.position.y = RY / 2 - 0.2; });
    // รถบนถนนยกระดับ (รถยนต์ รถบัส)
    for (let i = 0; i < 90; i++) {
      const z = (r() * 2 - 1) * (HZ - 20); if (Math.abs(z) < 4) continue; const lane = Math.floor(r() * 3), x = RX0 + 6 + lane * 12 + (r() - 0.5) * 3, c = MM.cars[Math.floor(r() * MM.cars.length)], bus = r() < 0.06;
      if (bus) { box(g, MM.white, 2.5, 3, 11, x, RY, z); box(g, MM.band, 2.52, 1, 9.5, x, RY + 1.2, z); continue; }
      box(g, c, 1.8, 1.0, 4.4, x, RY + 0.25, z); box(g, MM.band, 1.6, 0.8, 2.2, x, RY + 1.2, z - 0.2);
    }
    // ลานจอดรถหน้าอาคาร (เว้นแนวรางรถไฟ) + รถจอด
    [-1, 1].forEach((d) => box(g, MM.asphalt, 230, 0.1, HZ + 40 - OPEN - 6, -170, -0.1, d * (OPEN + 6 + (HZ + 40 - OPEN - 6) / 2)));
    for (let x = -280; x <= -70; x += 6.5) for (let z = -HZ - 30; z <= HZ + 30; z += 3.2) {
      if (Math.abs(z) < OPEN + 12 || r() < 0.62) continue; const c = MM.cars[Math.floor(r() * MM.cars.length)];
      box(g, c, 4.4, 1.1, 1.8, x, 0.2, z); if (r() < 0.8) box(g, MM.band, 2.2, 0.8, 1.6, x - 0.2, 1.2, z);
    }
        // ต้นปาล์มตามขอบถนน
    for (let z = -HZ + 10; z <= HZ - 10; z += 28) { if (Math.abs(z) < OPEN + 10) continue; [-58, 14].forEach((x) => { const h = 7 + r() * 3; cyl(g, MM.trunk, 0.35, 0.28, h, x, 0, z); const l = new THREE.Mesh(GI, MM.leaf); l.scale.set(2.6, 1.3, 2.6); l.position.set(x, h + 0.6, z); g.add(l); }); }
    // ---- หอบังคับการบิน (สูง ~132 ม.) ข้างอาคาร
    const tx = D * 0.62, tz = HZ + 120;
    cyl(g, MM.tower, 6.6, 3.6, 92, tx, 0, tz); cyl(g, MM.concrete, 7.6, 7.6, 3, tx, 0, tz);
    cyl(g, MM.white, 3.6, 9.5, 8, tx, 92, tz); cyl(g, MM.band, 10.2, 10.2, 7, tx, 99.5, tz); cyl(g, MM.white, 10.8, 8.0, 5, tx, 106.5, tz);
    cyl(g, MM.dark, 7.6, 7.6, 1.2, tx, 111.5, tz); cyl(g, MM.steel, 0.5, 0.18, 19, tx, 112.5, tz);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; box(g, MM.white, 0.5, 90, 0.5, tx + Math.cos(a) * 5, 2, tz + Math.sin(a) * 5).scale.y = 0.001; }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3030 })); beacon.position.set(tx, 132, tz); g.add(beacon);
    return g;
  }

  /* ---------------- รันเวย์ ทางขับ ลานจอด และเครื่องบิน ----------------
     รันเวย์ 2 เส้นขนานแนวราง ขนาบอาคารผู้โดยสาร (A ลงจอด · B วิ่งขึ้น) ทางขับ ลานจอด เครื่องบินใหญ่/กลาง/เล็กจอดและบินขึ้นลง */
  const RWY = [{ o: -720, kind: "land" }, { o: 720, kind: "takeoff" }], RX0 = -1500, RX1 = 735, TAXI = 625, APRON = [345, 600];
  const AM = {
    rw: m(0x2f3236, { roughness: 0.95 }), taxi: m(0x45484d, { roughness: 0.95 }), white: MM.line, yellow: MM.yellow,
    apron: m(0xb9b8b2, { roughness: 0.95 }), hangar: m(0xaeb6bd, { metalness: 0.4, roughness: 0.5 })
  };
  const LIV = [[0xf4f5f6, 0xd7141a], [0xf8c51c, 0x2b2f36], [0xf4f5f6, 0x1c4fa0], [0xd7141a, 0xf4f5f6], [0xf4f5f6, 0x6a2c8f], [0xf4f5f6, 0x0b6e4f], [0xf4f5f6, 0xc8102e]];
  const planeCache = new Map();
  function wingGeo(rootC, tipC, span, sweep, thick) {
    const sh = new THREE.Shape(); sh.moveTo(rootC / 2, 0); sh.lineTo(rootC / 2 - sweep, span); sh.lineTo(rootC / 2 - sweep - tipC, span); sh.lineTo(-rootC / 2, 0); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2); return g;
  }
  // เครื่องบินโดยสาร หัวหันไป +x · wide = ลำตัวกว้าง 4 เครื่องยนต์ (ใหญ่) · narrow = ลำตัวแคบ · small = ภูมิภาค (เล็ก)
  // แผ่นปีก/หางแบบแบนในระนาบ x–z (รายการจุด [x, z] ฝั่ง z>0) หนา th ที่ความสูง y
  function flat(pts, th, y, mirror) {
    const ring = mirror ? pts.map(([x, z]) => [x, -z]).reverse() : pts;
    const sh = new THREE.Shape(); ring.forEach(([x, z], k) => (k ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y - th / 2, 0); return g;
  }
  function plane(i, size) {
    const key = i + size; if (planeCache.has(key)) return planeCache.get(key).clone();
    const [bodyC, tailC] = LIV[i % LIV.length], g = new THREE.Group(), wide = size === "wide";
    const hex = (c) => "#" + c.toString(16).padStart(6, "0");
    // ผิวลำตัว: ขาวด้านบน ท้องเทา แถบสีสายการบิน แถวหน้าต่างผู้โดยสาร ประตู กระจกห้องนักบิน (u รอบลำ · v ตามยาว −19..19 ม.)
    const skin = canvasTex(512, 1024, (c, w, h) => {
      const X = (x) => (1 - (x + 19) / 38) * h, side = [0.959, 0.541];
      c.fillStyle = hex(bodyC); c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(90,96,104,.55)"; c.fillRect(w * 0.12, 0, w * 0.26, h);              // ท้องเครื่อง (เงา)
      c.fillStyle = hex(tailC); side.forEach((u) => c.fillRect(0, X(11.5), w, 0)); 
      [0.929, 0.511].forEach((u) => { c.fillStyle = hex(tailC); c.fillRect(u * w, X(10.5), 0.022 * w, X(-12) - X(10.5)); });   // แถบสีข้างลำตัว
      side.forEach((u) => {
        for (let x = -8; x < 11.2; x += 0.78) { c.fillStyle = "#1c2a38"; c.beginPath(); c.roundRect(u * w - 3, X(x) - 5, 7, 9, 2); c.fill(); }
        c.strokeStyle = "rgba(40,40,40,.65)"; c.lineWidth = 1.4;
        [[-5.5, 2.2], [8.8, 2.2]].forEach(([x, wd]) => { c.beginPath(); c.roundRect((u - 0.012) * w, X(x + wd / 2), 0.05 * w, X(x - wd / 2) - X(x + wd / 2), 3); c.stroke(); });
        c.fillStyle = "#111b26"; [14.2, 14.9].forEach((x) => c.fillRect((u - 0.012) * w, X(x) - 4, 0.045 * w, 8));   // กระจกห้องนักบิน
      });
      c.fillStyle = "#111b26"; c.beginPath(); c.moveTo(0.69 * w, X(14.6)); c.lineTo(0.81 * w, X(14.6)); c.lineTo(0.79 * w, X(15.8)); c.lineTo(0.71 * w, X(15.8)); c.fill();
    });
    skin.wrapS = THREE.RepeatWrapping;
    const body = mat(0xffffff, { map: skin, roughness: 0.3, metalness: 0.2 }), tail = mat(tailC, { roughness: 0.4, metalness: 0.15 }), wingM = mat(0xcfd3d7, { roughness: 0.4, metalness: 0.4 }), engM = mat(0xb4b9be, { roughness: 0.35, metalness: 0.6 });
    const add = (geom, m2, x, y, z) => { const me = new THREE.Mesh(geom, m2); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
    const Y = 3.3, R = 1.95;
    // ลำตัว: หัวมนเรียว กลางตรง ท้ายเรียวเชิดขึ้น (กลึงรอบแกน x)
    const prof = []; for (let k = 0; k <= 40; k++) {
      const x = -19 + 38 * k / 40; let r = R;
      if (x > 11.5) r = R * Math.sqrt(Math.max(0.02, 1 - Math.pow((x - 11.5) / 7.5, 2)));
      else if (x < -8) r = R * Math.max(0.16, 1 - 0.84 * Math.pow((-8 - x) / 11, 1.4));
      prof.push(new THREE.Vector2(r, x));
    }
    const lg = new THREE.LatheGeometry(prof, 32); lg.rotateZ(-Math.PI / 2);
    add(lg, body, 0, Y, 0);
    // แถบสีตัวเครื่อง + แถวหน้าต่าง + กระจกห้องนักบิน
    [1, -1].forEach((d) => {
      add(new THREE.BoxGeometry(31, 0.12, 0.05), tail, -1.5, Y - 0.62, d * (R + 0.005));   // เส้นสีสายการบิน
    });
    // ปีกกวาดหลัง ติดกับลำตัวส่วนล่าง + ปลายปีกงอ
    const wing = [[3.6, 1.0], [-5.0, 17.2], [-6.9, 17.2], [-3.4, 1.0]];
    [false, true].forEach((m2) => {
      add(flat(wing, 0.32, Y - 1.05, m2), wingM, 0, 0, 0);
      { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.5, 0); sh.lineTo(0.2, 1.9); sh.lineTo(-0.3, 1.9); sh.closePath(); const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }); wg.translate(0, 0, -0.05);
        const wl = add(wg, tail, -6.9, Y - 0.9, m2 ? -17.1 : 17.1); wl.rotation.x = m2 ? -0.35 : 0.35; }
      add(new THREE.BoxGeometry(5.5, 0.06, 0.3), MM.line, -3.8, Y - 0.88, m2 ? -9 : 9);   // ขอบปีกหลัง (แผ่นปีกยก)
    });
    // เครื่องยนต์ใต้ปีก
    [1, -1].forEach((d) => (wide ? [6.0, 11.4] : [5.6]).forEach((zz) => {
      const e = add(new THREE.CylinderGeometry(1.0, 0.86, 3.8, 18), engM, 1.7 - zz * 0.33, Y - 2.1, d * zz); e.rotation.z = Math.PI / 2;
      const lip = add(new THREE.CylinderGeometry(0.9, 0.9, 0.25, 18), MM.dark, 3.7 - zz * 0.33, Y - 2.1, d * zz); lip.rotation.z = Math.PI / 2;
      add(new THREE.BoxGeometry(2.6, 0.9, 0.22), wingM, 0.6 - zz * 0.3, Y - 1.35, d * zz);
    }));
    // หางดิ่ง + หางระดับ
    const fin = new THREE.Shape(); fin.moveTo(-10.5, 0); fin.lineTo(-17.2, 7.6); fin.lineTo(-19.0, 7.6); fin.lineTo(-18.2, 0); fin.closePath();
    const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.34, bevelEnabled: false }); fg.translate(0, Y + 1.1, -0.17); add(fg, tail, 0, 0, 0);
    const stab = [[-13.2, 0.9], [-18.0, 7.0], [-19.4, 7.0], [-18.3, 0.9]];
    [false, true].forEach((m2) => add(flat(stab, 0.22, Y + 0.45, m2), wingM, 0, 0, 0));
    // ล้อลงจอด: ล้อหน้า + ล้อหลักข้างละคู่
    [[11.0, 0, 0.9], [-0.6, 3.5, 1.5], [-0.6, -3.5, 1.5]].forEach(([x, z, len]) => {
      add(new THREE.BoxGeometry(0.22, len + 0.9, 0.22), MM.dark, x, 0.55 + (len + 0.9) / 2 - 0.3, z);
      [-0.32, 0.32].forEach((o) => { const w = add(new THREE.CylinderGeometry(0.55, 0.55, 0.28, 14), MM.dark, x, 0.55, z + o); w.rotation.x = Math.PI / 2; });
    });
    planeCache.set(key, g); return g.clone();
  }
  const SZ = { small: [0.62, 0.62, 0.62], narrow: [1, 1, 1], wide: [1.8, 1.9, 1.9] };
  const base = () => { const b = trackPoint(FX); return { x: b.x, y: b.y, c: Math.cos(b.th), s: Math.sin(b.th), th: b.th }; };
  const loc = (b, cx, cy, X, o) => [b.x + X * b.c - o * b.s - cx, -(b.y + X * b.s + o * b.c - cy)];
  // วางแผ่น/เครื่องบินในชิ้นฉาก: ตัดให้อยู่ในช่วงของชิ้น (X ตามราง จากหน้าอาคาร) · o = ศูนย์กลางขวางราง
  function airfield(g, s0, s1, cx, cy) {
    const xa0 = s0 - FX, xb0 = s1 - FX;
    if (xb0 < RX0 - 60 || xa0 > RX1 + 60) return;
    const b = base(), y0 = geo.ground(FX), grp = new THREE.Group(), r = rnd(Math.floor(s0) + 7001);
    const put = (o3, X, o, y, ry = 0) => { const [x, z] = loc(b, cx, cy, X, o); o3.position.set(x, y0 + y, z); o3.rotation.y = b.th + ry; grp.add(o3); return o3; };
    const slab = (mt, o, w, Xa, Xb, y, h) => { const a = Math.max(Xa, xa0), e = Math.min(Xb, xb0); if (e - a < 0.5) return; const mm = new THREE.Mesh(GB, mt); mm.scale.set(e - a, h, w); put(mm, (a + e) / 2, o, y + h / 2); };
    RWY.forEach((rw) => {
      slab(AM.rw, rw.o, 60, RX0, RX1, 0.05, 0.2);
      [rw.o + 28.5, rw.o - 28.5].forEach((o) => slab(AM.white, o, 0.7, RX0, RX1, 0.25, 0.04));
      for (let X = Math.ceil(Math.max(RX0, xa0) / 60) * 60; X < Math.min(RX1, xb0); X += 60) slab(AM.white, rw.o, 1.1, X, X + 30, 0.25, 0.04);
      [RX0 + 14, RX1 - 40].forEach((X) => { for (let o = -22; o <= 22; o += 5.5) if (Math.abs(o) > 3) slab(AM.white, rw.o + o, 2.2, X, X + 34, 0.25, 0.04); });
    });
    // ทางขับขนานรันเวย์ + ลานจอดหลังอาคาร + ทางขับเชื่อม
    [1, -1].forEach((d) => {
      slab(AM.taxi, d * TAXI, 24, RX0 + 40, RX1, 0.05, 0.14); slab(AM.yellow, d * TAXI, 0.5, RX0 + 40, RX1, 0.22, 0.04);
      slab(AM.apron, d * (APRON[0] + APRON[1]) / 2, APRON[1] - APRON[0], 330, RX1, 0.04, 0.16);
      [-1100, -520, 80].forEach((X) => slab(AM.taxi, d * 672, 60, X, X + 24, 0.06, 0.14));
      slab(AM.hangar, d * 880, 30, -1200, -1080, 0, 14);
    });
    // เครื่องบินจอดที่ลานจอด (ใหญ่/กลาง/เล็ก) หัวหันเข้าหาอาคาร
    [[380, 1, "wide", 0], [470, 1, "narrow", 1], [545, 1, "narrow", 2], [620, 1, "small", 3], [690, 1, "narrow", 5], [400, -1, "narrow", 6], [490, -1, "wide", 4], [585, -1, "small", 1], [660, -1, "narrow", 3]].forEach(([X, d, size, li]) => {
      if (X < xa0 || X >= xb0) return; const p = plane(li, size), k = SZ[size]; p.scale.set(k[0], k[1], k[2]); put(p, X, d * 470, 0.2, d > 0 ? Math.PI / 2 : -Math.PI / 2);
    });
    for (let i = 0; i < 16; i++) { const X = 340 + r() * 390, d = r() < 0.5 ? 1 : -1, o = d * (400 + r() * 150), a = r() * 6; if (X < xa0 || X >= xb0) continue; const bx = new THREE.Mesh(GB, MM.yellow); bx.scale.set(3.4, 1.6, 2); put(bx, X, o, 0.9, a); }
    if (grp.children.length) g.add(bake(grp));
  }

  // ---- เครื่องบินขึ้นลงตลอดเวลา
  let live = null, clock = 0;
  function makeLive() {
    const root = new THREE.Group(); scene.add(root);
    const defs = [["land", 0.0, "wide", 4], ["land", 0.33, "narrow", 2], ["land", 0.66, "small", 5], ["takeoff", 0.12, "narrow", 6], ["takeoff", 0.45, "wide", 0], ["takeoff", 0.78, "small", 1]];
    const flights = defs.map(([kind, phase, size, li]) => {
      const body = plane(li, size), k = SZ[size]; body.scale.set(k[0], k[1], k[2]);
      const pitch = new THREE.Group(), holder = new THREE.Group(); pitch.add(body); holder.add(pitch); root.add(holder);
      return { kind, phase, holder, pitch, size };
    });
    return { root, flights };
  }
  const ez = (t) => Math.max(0, Math.min(1, t));
  // X = ระยะตามรางจากหน้าอาคาร (บวก = ทางท้ายสาย) · ทุกลำวิ่งหัน −X
  function path(kind, t) {
    if (kind === "land") {
      if (t < 0.5) { const X = 3300 - 2740 * (t / 0.5); return { X, h: (X - 560) * 0.0524 + 0.4, pitch: 0.05, show: true }; }
      if (t < 0.92) { const u = (t - 0.5) / 0.42; return { X: 560 - 1210 * (1 - (1 - u) * (1 - u)), h: 0.4, pitch: 0.05 * (1 - ez(u * 6)), show: true }; }
      return { X: -650, h: 0.4, pitch: 0, show: false };
    }
    if (t < 0.5) { const u = t / 0.5; return { X: 700 - 1600 * u * u, h: 0.4, pitch: 0.22 * ez((u - 0.85) / 0.15), show: true }; }
    if (t < 0.97) { const u = (t - 0.5) / 0.47; return { X: -900 - 3200 * u, h: 0.4 + 320 * u * (0.4 + 0.6 * u), pitch: 0.2, show: true }; }
    return { X: 700, h: 0.4, pitch: 0, show: false };
  }
  function tick(dt, sNow) {
    const near = sNow > FX - 6000 && sNow < FX + 2500;
    if (!near) { if (live) live.root.visible = false; return; }
    if (!live) live = makeLive();
    live.root.visible = true; clock += Math.min(dt, 0.1);
    const b = base(), y0 = geo.ground(FX);
    live.flights.forEach((f) => {
      const t = (clock / 62 + f.phase) % 1, p = path(f.kind, t), o = f.kind === "land" ? RWY[0].o : RWY[1].o;
      f.holder.visible = p.show;
      f.holder.position.set(b.x + p.X * b.c - o * b.s, y0 + p.h, -(b.y + p.X * b.s + o * b.c)); f.holder.rotation.y = b.th + Math.PI; f.pitch.rotation.z = -p.pitch;
    });
  }

  /* ---------------- ใช้ในฉาก ---------------- */
  const inZone = (s, o) => s > FX + rect.a0 && s < FX + rect.a1 && Math.abs(o) < rect.l;
  // ผังตึกอื่น (พิกัดชิ้นฉาก) ทับเขตอาคารผู้โดยสารไหม
  function blocks(pts, cx, cy) {
    const t = trackPoint(FX), c = Math.cos(t.th), sn = Math.sin(t.th);
    return pts.some(([px, py]) => { const dx = px + cx - t.x, dy = py + cy - t.y, a = dx * c + dy * sn, l = -dx * sn + dy * c; return a > rect.a0 && a < rect.a1 && Math.abs(l) < rect.l; });
  }
  let built = false;
  function chunk(g, s0, s1, cx, cy) {
    airfield(g, s0, s1, cx, cy);
    if (FX < s0 || FX >= s1 || geo.total < FX + 100) return;
    const t = trackPoint(FX), grp = bake(building());
    grp.position.set(t.x - cx, geo.ground(FX) + 0.02, -(t.y - cy)); grp.rotation.y = t.th; g.add(grp);
    built = true;
  }
  return { inZone, blocks, chunk, tick, s: FX };
}
