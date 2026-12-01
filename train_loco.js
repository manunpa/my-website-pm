/* =====================================================================
   หัวรถจักรของการรถไฟฯ ตามรูปถ่ายจริง (ตัวเลือกเพิ่มของขบวน "รถจักรดีเซล + ตู้โดยสาร")
   ทุกรุ่นมีห้องขับสองหัว · ตัวถังสร้างจาก "ชั้นความสูง" (y, ระยะหุบหัว-ท้าย, ครึ่งความกว้าง)
   แล้ววาดลายด้านข้าง / หน้ารถ / กันชนด้วย canvas (หน่วยเป็นเมตร)
   เปลี่ยนเฉพาะหน้าตา — ฟิสิกส์ใช้ค่าชุดเดียวกับรถจักรเดิม
   ===================================================================== */
export const LOCO_MODELS = {
  std: { name: "ดั้งเดิม", note: "รถจักรส้ม–น้ำเงินแบบเดิมของเกม" },
  ge40: { name: "GE 4045", note: "เหลือง คาดแดง–เงิน ตะแกรงดำยาว หน้ามน 3 บาน" },
  als: { name: "Alsthom", note: "ส้ม–เลือดหมู เส้นขาวรูปตัว V กรอบกระจกดำ" },
  hid: { name: "Hitachi 4517", note: "เหลือง–น้ำเงิน คาดแดง ตัวอักษร SIM" },
  cm22: { name: "GE 4551", note: "หน้าส้ม ข้างน้ำตาลแดง โคมกลมคู่ แตรบนหลังคา" },
  sda3: { name: "CSR 5114", note: "น้ำเงินเข้ม หน้าเหลือง แถบขาว" },
  qsy: { name: "CRRC 5213", note: "เทา–แดง ตัวอักษร SIM ใหญ่ ลายพลิ้ว" },
  mine: { name: "MINE แบตเตอรี่", note: "รถจักรไฟฟ้าแบตเตอรี่ ขาว–เขียว" }
};

export const COACH_MODELS = {
  std: { name: "ดั้งเดิม", note: "ตู้ครีม คาดน้ำเงิน–แดง แบบเดิมของเกม" },
  steel: { name: "สเตนเลส", note: "สีเงิน คาดแดง 2 เส้น หน้าต่างมุมมน" },
  third: { name: "ชั้น 3 แดง", note: "บานเย็น แถบหน้าต่างขาว เส้นเหลือง" },
  second: { name: "ปรับอากาศ ชั้น 2", note: "ขาว–เลือดหมู เส้นเหลือง มีป้ายชั้น" },
  sleeper: { name: "ตู้นอนม่วง", note: "ม่วง คาดม่วงอ่อน ท้องสเตนเลสลอนลูกฟูก" },
  crrc: { name: "รุ่นใหม่ เงิน–แดง", note: "เงิน แผงแดงเฉียงหัวท้าย แอร์บนหลังคา ตู้กลางเป็นตู้เสบียง" }
};

export function createLocoBuilder(k) {
  const { THREE, mat, box, rod, lamp, lampW, lampR, trainMats, litMats, bogie, frameM, wheelM, envMap } = k;
  const PX = 80, Y0 = 1.38;
  const FONT = "'IBM Plex Sans Thai', system-ui, sans-serif";

  /* ---- เครื่องมือวาด: พิกัดเป็นเมตร แกน x กลางภาพ = 0, y = ความสูงจากราง ---- */
  function paint(width, ya, yb, draw) {
    const c = document.createElement("canvas"); c.width = Math.round(width * PX); c.height = Math.round((yb - ya) * PX);
    const g = c.getContext("2d"), X = (x) => (x + width / 2) * PX, Y = (y) => (yb - y) * PX;
    const P = {
      g, X, Y, w: width,
      fill(col) { g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); },
      rect(x0, x1, y0, y1, col) { g.fillStyle = col; g.fillRect(X(x0), Y(y1), (x1 - x0) * PX, (y1 - y0) * PX); },
      band(y0, y1, col) { P.rect(-width / 2, width / 2, y0, y1, col); },
      poly(pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill(); },
      line(pts, col, w) { g.strokeStyle = col; g.lineWidth = w * PX; g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); },
      round(x0, x1, y0, y1, r, col) { g.fillStyle = col; g.beginPath(); g.roundRect(X(x0), Y(y1), (x1 - x0) * PX, (y1 - y0) * PX, r * PX); g.fill(); },
      glass(x0, x1, y0, y1, r = 0.08, frame = "#15171a") {
        P.round(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, r + 0.04, frame);
        const gr = g.createLinearGradient(X(x0), Y(y1), X(x1), Y(y0)); gr.addColorStop(0, "#8ea4b6"); gr.addColorStop(0.4, "#26333f"); gr.addColorStop(1, "#0d141b");
        P.round(x0, x1, y0, y1, r, gr);
      },
      louvre(x0, x1, y0, y1, base = "rgba(0,0,0,.35)", slat = "rgba(0,0,0,.6)", vertical = false) {
        P.rect(x0, x1, y0, y1, base); g.fillStyle = slat;
        if (vertical) for (let x = x0 + 0.04; x < x1 - 0.03; x += 0.09) g.fillRect(X(x), Y(y1) + 3, 0.04 * PX, (y1 - y0) * PX - 6);
        else for (let y = y0 + 0.05; y < y1 - 0.03; y += 0.09) g.fillRect(X(x0) + 3, Y(y + 0.04), (x1 - x0) * PX - 6, 0.04 * PX);
        g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 2; g.strokeRect(X(x0), Y(y1), (x1 - x0) * PX, (y1 - y0) * PX);
      },
      text(t, x, y, h, col, o = {}) {
        g.save(); g.fillStyle = col; g.textAlign = o.align || "center"; g.textBaseline = "middle"; g.translate(X(x), Y(y));
        if (o.skew) g.transform(1, 0, -o.skew, 1, 0, 0);
        g.font = `${o.weight || 700} ${Math.round(h * PX)}px ${FONT}`; g.fillText(t, 0, 0, o.max ? o.max * PX : undefined); g.restore();
      },
      disc(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(X(x), Y(y), r * PX, 0, 7); g.fill(); },
      emblem(x, y, r, fg, bg) {   // ตราของเกมเอง: รางคู่ในวงกลม
        P.disc(x, y, r, fg); P.disc(x, y, r * 0.8, bg);
        [-1, 1].forEach((d) => P.line([[x + d * r * 0.5, y - r * 0.55], [x + d * r * 0.14, y + r * 0.55]], fg, r * 0.13));
        [[-0.35, 0.46], [0, 0.36], [0.33, 0.27]].forEach(([dy, w]) => P.line([[x - r * w, y + r * dy], [x + r * w, y + r * dy]], fg, r * 0.11));
      },
      seam(x, y0, y1) { g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 2; g.beginPath(); g.moveTo(X(x), Y(y0)); g.lineTo(X(x), Y(y1)); g.stroke(); },
      dirt(a = 0.22) { const gr = g.createLinearGradient(0, c.height * 0.55, 0, c.height); gr.addColorStop(0, "rgba(60,40,25,0)"); gr.addColorStop(1, `rgba(60,40,25,${a})`); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); }
    };
    draw(P);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function skin(map, o = {}) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.36, metalness: 0.28, envMap: envMap(), envMapIntensity: 0.8 }, o));
    trainMats.push(m); return m;
  }
  const solid = (col, o) => { const m = mat(col, Object.assign({ roughness: 0.5, metalness: 0.3 }, o)); return m; };

  /* ---- เรขาคณิต: สามเหลี่ยมทุกหน้าหันออกจากแกนตัวรถ (มองจากในห้องคนขับจึงทะลุได้เหมือนเดิม) ---- */
  function mesh(gp, tris, m) {
    const pos = [], uv = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3();
    tris.forEach((t) => {
      a.fromArray(t[0].p); b.fromArray(t[1].p); c.fromArray(t[2].p);
      n.subVectors(b, a).cross(q.subVectors(c, a)); if (n.lengthSq() < 1e-8) return;
      q.copy(a).add(b).add(c).divideScalar(3); q.x -= Math.max(-6, Math.min(6, q.x)); q.y -= 2.6;
      const order = n.dot(q) >= 0 ? [0, 1, 2] : [0, 2, 1];
      order.forEach((i) => { pos.push(...t[i].p); uv.push(...t[i].uv); });
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; gp.add(me); return me;
  }
  const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];

  /* levels = [[y, inset, halfWidth], …] จากล่างขึ้นบน */
  function shell(gp, half, levels, fold, mats) {
    const top = levels[levels.length - 1][0], H = top - Y0, v = (y) => (y - Y0) / H, hwMax = Math.max(...levels.map((l) => l[2]));
    const side = [], front = [], rear = [], roof = [];
    for (let i = 0; i < levels.length - 1; i++) {
      const [y0, in0, w0] = levels[i], [y1, in1, w1] = levels[i + 1], x0 = half - in0, x1 = half - in1;
      [1, -1].forEach((sz) => {
        const u = (x) => 0.5 + sz * x / (half * 2), p = (x, y, w) => ({ p: [x, y, sz * w], uv: [u(x), v(y)] });
        side.push(...quad(p(-(x0 - fold), y0, w0), p(x0 - fold, y0, w0), p(x1 - fold, y1, w1), p(-(x1 - fold), y1, w1)));
      });
      [1, -1].forEach((d) => {
        const p = (x, y, z) => ({ p: [d * x, y, z], uv: [0.5 - d * z / (hwMax * 2), v(y)] }), out = d > 0 ? front : rear;
        out.push(...quad(p(x0 - fold, y0, w0), p(x0, y0, 0), p(x1, y1, 0), p(x1 - fold, y1, w1)));
        out.push(...quad(p(x0, y0, 0), p(x0 - fold, y0, -w0), p(x1 - fold, y1, -w1), p(x1, y1, 0)));
      });
    }
    const [yt, it, wt] = levels[levels.length - 1], xt = half - it, r = (x, z) => ({ p: [x, yt + (z === 0 ? 0.07 : 0), z], uv: [0, 0] });
    [1, -1].forEach((sz) => {
      roof.push(...quad(r(-(xt - fold), sz * wt), r(xt - fold, sz * wt), r(xt, 0), r(-xt, 0)));
    });
    mesh(gp, side, mats.side); mesh(gp, front, mats.front); mesh(gp, rear, mats.front); mesh(gp, roof, mats.roof);
  }

  /* ---- ช่วงล่าง: โบกี้ 3 เพลา ถังน้ำมัน/แบตเตอรี่ ---- */
  const wheelG = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), hubG = new THREE.CylinderGeometry(0.18, 0.18, 0.18, 12);
  function bogie3(gp, x) {
    const b = new THREE.Group(); b.position.set(x, 0, 0); b.userData.axle = 1.45; gp.add(b);
    const spring = solid(0x3b3e43), axle = solid(0x55585d, { metalness: 0.7 });
    [-0.8, 0.8].forEach((z) => {
      box(b, frameM, 4.1, 0.3, 0.14, 0, 0.66, z);
      [-1.45, 0, 1.45].forEach((dx) => { box(b, spring, 0.42, 0.3, 0.22, dx, 0.47, z * 1.07); });
      [-0.72, 0.72].forEach((dx) => { for (let i = 0; i < 4; i++) box(b, spring, 0.3, 0.05, 0.26, dx, 0.74 + i * 0.09, z * 1.03); });
    });
    box(b, frameM, 0.6, 0.3, 1.5, -0.72, 0.8, 0); box(b, frameM, 0.6, 0.3, 1.5, 0.72, 0.8, 0);
    [-1.45, 0, 1.45].forEach((dx) => {
      [-0.52, 0.52].forEach((z) => { const w = new THREE.Mesh(wheelG, wheelM); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.46, z); w.castShadow = true; b.add(w); const h = new THREE.Mesh(hubG, axle); h.rotation.x = Math.PI / 2; h.position.set(dx, 0.46, z * 1.28); b.add(h); });
      rod(b, frameM, new THREE.Vector3(dx, 0.46, -0.6), new THREE.Vector3(dx, 0.46, 0.6), 0.07);
    });
  }

  /* ---- ปลายรถ: คานกันชน ขอพ่วง ท่อลม ตะแกรงกันสิ่งกีดขวาง ราวจับ ---- */
  function ends(gp, half, S) {
    const beamTex = paint(2.86, 0.42, Y0 - 0.12, (P) => {
      P.fill(S.beam);
      if (S.hazard === "chevron") { for (let x = -1.8; x < 1.8; x += 0.36) P.poly([[x, 0.42], [x + 0.18, 0.42], [x + 0.42, 0.68], [x + 0.24, 0.68]], "#f2c313"); P.rect(-1.43, 1.43, 0.68, 0.7, S.beam); }
      if (S.hazard === "chevron") { P.g.globalCompositeOperation = "destination-over"; P.rect(-1.43, 1.43, 0.42, 0.68, "#151515"); P.g.globalCompositeOperation = "source-over"; }
      if (S.hazard === "slots") for (let x = -1.25; x < 1.2; x += 0.2) P.round(x, x + 0.08, 0.5, 0.78, 0.04, "#140807");
      if (S.hazard === "corners") [-1, 1].forEach((d) => { for (let y = 0.4; y < 1.3; y += 0.24) P.poly([[d * 1.43, y], [d * 1.12, y + 0.18], [d * 1.12, y + 0.3], [d * 1.43, y + 0.12]], "#f09a1c"); });
      P.dirt(0.35);
    });
    const beamM = skin(beamTex, { roughness: 0.55 }), plain = solid(S.beamHex), hose = solid(0x101010, { roughness: 0.8, metalness: 0.1 }), cock = solid(0xc81d1d), steel = solid(0xb9bec3, { metalness: 0.8, roughness: 0.3 });
    [1, -1].forEach((d) => {
      const x = d * (half - 0.06);
      const b = new THREE.Mesh(k.geoBox, [d > 0 ? beamM : plain, d < 0 ? beamM : plain, plain, plain, plain, plain]); b.scale.set(0.2, Y0 - 0.12 - 0.42, 2.86); b.position.set(x, (Y0 - 0.12 + 0.42) / 2, 0); b.castShadow = true; gp.add(b);
      box(gp, frameM, 0.46, 0.34, 0.44, d * (half + 0.2), 0.98, 0); box(gp, frameM, 0.2, 0.46, 0.2, d * (half + 0.42), 0.98, 0);
      [-1.0, -0.66, 0.66, 1.0].forEach((z) => {
        box(gp, cock, 0.1, 0.1, 0.1, d * (half + 0.08), 1.14, z);
        rod(gp, hose, new THREE.Vector3(d * (half + 0.1), 1.12, z), new THREE.Vector3(d * (half + 0.28), 0.74, z * 0.97), 0.04);
        rod(gp, hose, new THREE.Vector3(d * (half + 0.28), 0.74, z * 0.97), new THREE.Vector3(d * (half + 0.2), 0.6, z * 0.9), 0.04);
      });
      // ราวจับข้างประตูห้องขับ + บันไดขึ้น
      [1, -1].forEach((sz) => {
        const rx = d * (half - 1.65);
        [0, 0.72].forEach((o) => rod(gp, S.rail ? solid(S.rail) : steel, new THREE.Vector3(rx - d * o, Y0, sz * 1.5), new THREE.Vector3(rx - d * o, 2.75, sz * 1.5), 0.022));
        [0.55, 0.85, 1.15].forEach((y) => box(gp, frameM, 0.55, 0.05, 0.22, d * (half - 2.0), y, sz * 1.44));
      });
      // ที่ปัดน้ำฝน
      [-0.55, 0.55].forEach((z) => rod(gp, hose, new THREE.Vector3(d * (half - S.wipeIn + 0.03), S.wipeY, z - 0.35), new THREE.Vector3(d * (half - S.wipeIn - 0.02), S.wipeY + 0.14, z + 0.1), 0.014));
    });
  }

  function horns(gp, x, y, z, d) {
    const m = solid(0xb9bec3, { metalness: 0.8, roughness: 0.3 });
    [-0.18, 0.18].forEach((dz, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.04, 0.45 + i * 0.1, 14), m); c.rotation.z = -d * Math.PI / 2; c.position.set(x + d * 0.1, y + 0.14, z + dz); gp.add(c); rod(gp, m, new THREE.Vector3(x, y, z + dz), new THREE.Vector3(x, y + 0.14, z + dz), 0.03); });
  }
  function roofGear(gp, half, S, top) {
    const hatch = solid(S.hatch, { roughness: 0.6 }), dark = solid(0x1d2024), rim = solid(0x8e949b, { metalness: 0.7 });
    S.humps.forEach(([x, len, h, w]) => box(gp, hatch, len, h, w, x, top + h / 2, 0, true));
    S.fans.forEach((x) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), dark); f.position.set(x, top + 0.1, 0); gp.add(f); const r = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 24), rim); r.rotation.x = Math.PI / 2; r.position.set(x, top + 0.17, 0); gp.add(r); });
    if (S.exhaust !== undefined) box(gp, dark, 0.7, 0.28, 0.6, S.exhaust, top + 0.14, 0, true);
  }

  /* ---- ลายของแต่ละรุ่น ----
     side(P, h): วาดด้านข้าง h = ครึ่งความยาวตัวถัง · front(P, hw): วาดหน้ารถ · levels: รูปทรง */
  const flat = (ys, yt, inShoulder, inTop, rw = 1.18, hw = 1.45) => [[Y0, 0, hw], [ys[0], 0, hw], [ys[1], inShoulder, hw], [ys[2], inTop, hw - 0.1], [yt, inTop + 0.22, rw]];
  const num = (P, n, x, y, h, col) => P.text(n, x, y, h, col, { weight: 700 });
  const cabSide = (P, h, o) => {   // หน้าต่าง + ประตูห้องขับทั้งสองหัว
    [1, -1].forEach((d) => {
      const win = (a, b, y0, y1) => P.glass(d > 0 ? a : -b, d > 0 ? b : -a, y0, y1);
      win(h - 1.45, h - 0.85, o.wy0, o.wy1);
      const a = d > 0 ? h - 2.3 : -(h - 1.68), b = d > 0 ? h - 1.68 : -(h - 2.3);
      P.rect(a, b, Y0, o.wy1 + 0.05, o.door); P.seam(a, Y0, o.wy1 + 0.05); P.seam(b, Y0, o.wy1 + 0.05);
      P.glass(a + 0.12, b - 0.12, o.wy0 + 0.1, o.wy1 - 0.08, 0.1);
    });
  };

  const STYLES = {
    ge40: {
      half: 9.1, top: 4.02, fold: 0.06, levels: flat([2.7, 3.35, 3.8], 4.02, 0.06, 0.22, 0.95), roof: 0xc9ccce, hatch: 0xd8dadc,
      beam: "#c8161d", beamHex: 0xc8161d, hazard: "slots", wipeIn: 0.04, wipeY: 2.95, humps: [[0, 11, 0.12, 1.4]], fans: [-3, 2.4], horn: true, lampY: 4.12, lampX: 0.5, tail: [1.85, 1.05],
      side(P, h) {
        P.fill("#f7b214"); P.band(3.78, 4.02, "#c9ccce");
        P.band(1.9, 2.45, "#b9bdc2"); for (let y = 1.95; y < 2.45; y += 0.09) P.band(y, y + 0.025, "#e8eaec");
        P.band(2.45, 2.74, "#d8232a"); P.band(1.78, 1.9, "#b9bdc2"); P.band(1.7, 1.74, "#b9bdc2");
        P.rect(-h + 2.55, h - 2.55, 2.95, 3.68, "#17191b"); for (let x = -h + 2.7; x < h - 2.7; x += 0.62) P.louvre(x, x + 0.54, 2.99, 3.64, "#22252a", "#0c0d0f", true);
        [-2.6, -1.9, 3.4, 4.1].forEach((x) => P.glass(x, x + 0.55, 1.95, 2.85, 0.06));
        cabSide(P, h, { wy0: 2.85, wy1: 3.65, door: "#f7b214" });
        P.emblem(h - 2.75, 3.3, 0.19, "#d8232a", "#fff");
        [h - 3.6, -h + 3.6].forEach((x) => { P.text("SIM", x, 2.34, 0.16, "#111"); num(P, "4045", x, 2.07, 0.34, "#111"); });
        P.dirt(0.15);
      },
      front(P, hw) {
        P.fill("#f7b214"); P.band(3.78, 4.1, "#c9ccce");
        P.band(1.9, 2.3, "#b9bdc2"); P.band(2.3, 2.46, "#d8232a"); P.band(1.7, 1.76, "#b9bdc2");
        P.round(-hw + 0.1, hw - 0.1, 2.76, 3.78, 0.18, "#121315");
        P.glass(-hw + 0.2, -0.52, 2.86, 3.68, 0.14); P.glass(-0.42, 0.42, 2.9, 3.72, 0.12); P.glass(0.52, hw - 0.2, 2.86, 3.68, 0.14);
        P.round(-0.42, 0.42, 2.48, 2.78, 0.05, "#121315"); P.text("SIM", 0, 2.63, 0.27, "#fff", { skew: 0.2 });
        P.louvre(-0.16, 0.16, 2.0, 2.28, "#f7b214", "#6a4a05");
        P.emblem(0, 1.6, 0.13, "#d8232a", "#fff"); num(P, "4045", -0.98, 1.56, 0.18, "#111"); num(P, "4045", 0.98, 1.56, 0.18, "#111");
        P.dirt(0.15);
      }
    },
    als: {
      half: 9.2, top: 4.0, fold: 0.1, levels: flat([2.62, 3.72, 3.86], 4.0, 0.34, 0.42, 1.12), roof: 0x1c1b1c, hatch: 0x9ea2a6,
      beam: "#c9141b", beamHex: 0xc9141b, hazard: "corners", wipeIn: 0.2, wipeY: 2.9, humps: [[7.2, 1.6, 0.34, 2.2], [-7.2, 1.6, 0.34, 2.2], [0, 6, 0.14, 1.6]], fans: [-3.6, 3.6], exhaust: 1.2, horn: false, lampY: 4.08, lampX: 0.62, tail: [2.2, 0.95],
      side(P, h) {
        P.fill("#e4451a"); P.band(3.8, 4.0, "#1c1b1c"); P.band(1.38, 1.62, "#6b1020");
        P.rect(-h + 2.4, h - 2.4, 2.35, 3.3, "#6b1020");
        P.line([[-h, 2.18], [-h + 1.7, 2.18], [-h + 2.8, 3.34], [h - 2.8, 3.34], [h - 1.7, 2.18], [h, 2.18]], "#f2ece4", 0.07);
        for (let x = -h + 3.1; x < -1.4; x += 0.7) { P.glass(x, x + 0.42, 2.78, 3.22, 0.04); P.glass(x, x + 0.42, 2.2, 2.66, 0.04); }
        P.louvre(1.4, 3.7, 2.0, 3.28, "#3c0c15", "#16060a", true);
        for (let x = 4.0; x < h - 3.0; x += 0.75) P.louvre(x, x + 0.55, 2.55, 3.2, "#8d1c1c", "#2a0808");
        P.emblem(0, 2.85, 0.25, "#e39b2d", "#7a1a1a");
        cabSide(P, h, { wy0: 2.75, wy1: 3.6, door: "#e4451a" });
        [h - 3.2, -h + 3.2].forEach((x) => num(P, "4xxx", x, 1.95, 0.28, "#fff"));
        P.text("SIM", h - 2.75, 2.45, 0.28, "#fff", { skew: 0.15, max: 0.7 });
        for (let x = -h + 1; x < h; x += 1.35) P.seam(x, 1.62, 2.1); P.dirt(0.18);
      },
      front(P, hw) {
        P.fill("#e4451a"); P.rect(-hw, hw, 2.55, 4.1, "#17161a");
        P.band(3.6, 3.82, "#e4451a"); P.band(3.82, 4.1, "#17161a");
        P.glass(-hw + 0.14, -0.08, 2.74, 3.56, 0.1); P.glass(0.08, hw - 0.14, 2.74, 3.56, 0.1);
        P.poly([[-hw, 2.78], [0, 2.36], [hw, 2.78], [hw, 2.56], [0, 2.14], [-hw, 2.56]], "#f2ece4");
        P.poly([[-hw, 2.56], [0, 2.14], [hw, 2.56], [hw, 1.9], [-hw, 1.9]], "#e4451a");
        P.round(-0.9, 0.9, 1.45, 1.98, 0.08, "#f08a1e"); P.text("SIM", 0, 1.71, 0.38, "#14100d", { skew: 0.2 });
        [-1, 1].forEach((d) => { [0.98, 1.24].forEach((x) => { P.disc(d * x, 1.72, 0.12, "#2a2a2c"); P.disc(d * x, 1.72, 0.08, "#e9eef0"); }); num(P, "4xxx", d * 1.02, 2.06, 0.2, "#fff"); });
        P.dirt(0.15);
      }
    },
    hid: {
      half: 9.0, top: 4.05, fold: 0.12, levels: flat([2.75, 3.6, 3.86], 4.05, 0.16, 0.3, 0.98), roof: 0x2c4f9e, hatch: 0x31343a,
      beam: "#b3101c", beamHex: 0xb3101c, hazard: "slots", wipeIn: 0.1, wipeY: 2.9, humps: [[0, 9, 0.14, 1.5]], fans: [-2.6, 0.6, 3.2], horn: false, lampY: 3.95, lampX: 0.42, tail: [2.2, 0.92],
      side(P, h) {
        P.fill("#2646a8"); P.band(3.84, 4.05, "#2646a8");
        [1, -1].forEach((d) => { P.poly([[d * h, 1.38], [d * (h - 2.4), 1.38], [d * (h - 2.4), 4.05], [d * h, 4.05]], "#f6c915"); P.poly([[d * (h - 2.4), 2.55], [d * (h - 3.7), 3.55], [d * (h - 4.1), 3.55], [d * (h - 2.9), 2.55]], "#fff"); P.poly([[d * (h - 2.9), 2.55], [d * (h - 4.1), 3.55], [d * (h - 5.0), 3.55], [d * (h - 3.8), 2.55]], "#c3131f"); });
        P.band(2.28, 2.52, "#f6c915"); P.band(1.86, 2.28, "#c3131f"); P.band(1.78, 1.86, "#fff"); P.band(1.38, 1.78, "#2646a8");
        for (let x = -3.9; x < 3.4; x += 1.15) P.louvre(x, x + 0.95, 2.65, 3.6, "#1d3580", "#0e1a45", true);
        cabSide(P, h, { wy0: 2.82, wy1: 3.62, door: "#f6c915" });
        P.text("SIM", 0, 2.06, 0.32, "#fff", { skew: 0.2 }); [h - 3.1, -h + 3.1].forEach((x) => num(P, "4517", x, 2.06, 0.3, "#fff"));
        P.dirt(0.2);
      },
      front(P, hw) {
        P.fill("#f6c915");
        P.round(-hw + 0.12, hw - 0.12, 2.72, 3.74, 0.2, "#6e1420");
        P.glass(-hw + 0.24, -0.07, 2.86, 3.6, 0.14); P.glass(0.07, hw - 0.24, 2.86, 3.6, 0.14);
        P.band(1.86, 2.5, "#c3131f"); P.band(1.78, 1.84, "#fff"); P.band(2.5, 2.56, "#fff");
        P.text("SIM", 0, 2.18, 0.38, "#fff", { weight: 700 });
        [-1, 1].forEach((d) => { P.round(d * 1.18 - 0.24, d * 1.18 + 0.24, 2.0, 2.36, 0.16, "#d7dade"); P.disc(d * 1.09, 2.18, 0.12, "#f4f8fa"); P.disc(d * 1.31, 2.18, 0.08, "#a3121c"); num(P, "4517", d * 0.98, 1.58, 0.18, "#111"); });
        P.dirt(0.18);
      }
    },
    cm22: {
      half: 9.3, top: 4.02, fold: 0.16, levels: flat([2.5, 3.68, 3.82], 4.02, 0.36, 0.46, 0.8), roof: 0x3b3032, hatch: 0x3b3032,
      beam: "#6f2229", beamHex: 0x6f2229, hazard: "corners", wipeIn: 0.18, wipeY: 3.0, humps: [[0, 12, 0.1, 1.3]], fans: [-3.2, 2.8], exhaust: 0.4, horn: true, lampY: 4.0, lampX: 0.5, tail: [2.28, 1.16],
      side(P, h) {
        P.fill("#6e2b31"); P.band(3.8, 4.02, "#3b3032"); P.band(1.38, 1.5, "#d9d2c4");
        [1, -1].forEach((d) => {
          P.poly([[d * h, 1.62], [d * (h - 1.6), 1.62], [d * (h - 2.6), 2.4], [d * (h - 2.6), 3.72], [d * h, 3.72]], "#8a3a30");
          P.poly([[d * h, 1.62], [d * (h - 1.1), 1.62], [d * (h - 1.9), 2.5], [d * (h - 1.9), 3.7], [d * h, 3.7]], "#e8821f");
          P.line([[d * h, 1.78], [d * (h - 1.3), 1.78], [d * (h - 3.4), 2.95], [d * (h - 6.2), 2.95]], "#23242a", 0.07);
          P.line([[d * h, 1.62], [d * (h - 1.4), 1.62], [d * (h - 3.5), 2.8], [d * (h - 6.2), 2.8]], "#e5ddcb", 0.045);
        });
        [-5.6, -5.0, 4.6, 5.2].forEach((x) => P.louvre(x, x + 0.5, 2.1, 3.55));
        [-1.9, -1.3, -0.55, 0.9, 1.6, 2.4].forEach((x) => P.louvre(x, x + 0.45, 1.65, 3.4, "#1b1416", "#070505"));
        [-3.5, -2.6, 3.4, 3.9].forEach((x) => P.glass(x, x + 0.28, 3.05, 3.55, 0.1));
        P.g.globalAlpha = 0.35; P.emblem(-3.1, 2.6, 0.42, "#e8e0d0", "#6e2b31"); P.g.globalAlpha = 1;
        cabSide(P, h, { wy0: 2.82, wy1: 3.6, door: "#6e2b31" });
        num(P, "4551", h - 3.1, 1.95, 0.26, "#e8e0d0"); num(P, "4551", -h + 3.1, 1.95, 0.26, "#e8e0d0");
        for (let x = -h + 1; x < h; x += 1.2) P.seam(x, 1.5, 3.8); P.dirt(0.4);
      },
      front(P, hw) {
        P.fill("#e8821f"); P.poly([[-hw, 4.1], [hw, 4.1], [hw, 3.74], [hw - 0.08, 2.72], [0, 2.28], [-hw + 0.08, 2.72], [-hw, 3.74]], "#3a2f30");
        P.glass(-hw + 0.16, -0.14, 2.74, 3.62, 0.12, "#d9d2c4"); P.glass(0.14, hw - 0.16, 2.74, 3.62, 0.12, "#d9d2c4");
        P.line([[-hw, 2.72], [0, 2.2], [hw, 2.72]], "#e8e0d0", 0.07);
        [-1, 1].forEach((d) => {
          P.round(d * 0.98 - 0.42, d * 0.98 + 0.42, 2.06, 2.5, 0.06, "#c96f18");
          P.disc(d * 0.82, 2.28, 0.19, "#17181a"); P.disc(d * 0.82, 2.28, 0.13, "#e6ecef");
          P.disc(d * 1.2, 2.28, 0.14, "#17181a"); P.disc(d * 1.2, 2.28, 0.09, "#8d1418");
          P.louvre(d * 0.32 - 0.24, d * 0.32 + 0.24, 2.06, 2.34, "#d57819", "#6d3a08");
          num(P, "4551", d * 0.94, 1.7, 0.17, "#141414");
        });
        P.text("SIM", 0, 1.88, 0.27, "#141414", { weight: 700 });
        P.poly([[-hw, 1.66], [0, 1.44], [hw, 1.66], [hw, 1.54], [0, 1.34], [-hw, 1.54]], "#1d1b1e"); P.line([[-hw, 1.5], [0, 1.38], [hw, 1.5]], "#8d1418", 0.07);
        P.round(-0.18, 0.18, 1.4, 1.72, 0.03, "#4b2a12"); P.emblem(0, 1.56, 0.13, "#c9841f", "#4b2a12");
        P.dirt(0.35);
      }
    },
    sda3: {
      half: 9.4, top: 4.04, fold: 0.1, levels: flat([2.45, 3.74, 3.88], 4.04, 0.44, 0.55, 1.15), roof: 0x1f3f8c, hatch: 0x1b2c58,
      beam: "#b9141c", beamHex: 0xb9141c, hazard: "chevron", wipeIn: 0.24, wipeY: 2.75, humps: [[3.4, 2.4, 0.2, 2.1], [-3.4, 2.4, 0.2, 2.1], [0, 3, 0.12, 1.8]], fans: [-5.4, 5.4], exhaust: 0, horn: false, lampY: 3.9, lampX: 0, tail: [2.08, 1.16],
      side(P, h) {
        P.fill("#17398f"); P.band(1.38, 1.5, "#f4c912"); P.band(1.5, 1.56, "#e9eaec");
        [1, -1].forEach((d) => { P.poly([[d * h, 1.5], [d * (h - 4.4), 1.5], [d * (h - 2.3), 2.5], [d * (h - 2.3), 2.9], [d * (h - 1.45), 3.95], [d * h, 3.95]], "#f4c912"); P.poly([[d * h, 2.4], [d * (h - 2.35), 2.4], [d * (h - 2.35), 3.95], [d * (h - 0.4), 3.95]], "#17398f"); });
        [-3.1, -1.5, 0.1].forEach((x) => { P.louvre(x, x + 1.4, 2.05, 3.5, "#15213f", "#080d1c", true); P.seam(x + 0.7, 2.05, 3.5); P.rect(x, x + 1.4, 2.76, 2.8, "#17398f"); });
        P.glass(-4.6, -3.7, 2.95, 3.55); P.glass(3.4, 3.95, 2.9, 3.5); P.glass(5.4, 5.9, 2.9, 3.5);
        P.louvre(-6.0, -5.1, 1.9, 2.9, "#17398f", "#0c1d4a");
        cabSide(P, h, { wy0: 2.8, wy1: 3.62, door: "#17398f" });
        num(P, "5114", 2.6, 2.2, 0.55, "#fff"); P.dirt(0.15);
      },
      front(P, hw) {
        P.fill("#f4c912"); P.poly([[-hw, 4.1], [hw, 4.1], [hw, 3.86], [hw - 0.24, 2.62], [-hw + 0.24, 2.62], [-hw, 3.86]], "#111316");
        P.glass(-hw + 0.3, -0.04, 2.72, 3.56, 0.1); P.glass(0.04, hw - 0.3, 2.72, 3.56, 0.1);
        P.round(-0.28, 0.28, 3.66, 3.98, 0.15, "#c6ccd1"); P.disc(-0.11, 3.82, 0.09, "#fff"); P.disc(0.11, 3.82, 0.09, "#fff");
        [-1, 1].forEach((d) => { P.louvre(d * 0.85 - 0.2, d * 0.85 + 0.2, 3.7, 3.96, "#17191d", "#000"); });
        P.poly([[-hw, 2.14], [hw, 2.14], [hw, 2.02], [0.8, 1.94], [-0.8, 1.94], [-hw, 2.02]], "#e9eaec"); P.poly([[-0.9, 2.28], [0.9, 2.28], [1.25, 2.1], [-1.25, 2.1]], "#e9eaec");
        [-1, 1].forEach((d) => { [1.06, 1.27].forEach((x) => { P.disc(d * x, 2.08, 0.11, "#33363b"); P.disc(d * x, 2.08, 0.075, "#f4f8fa"); }); num(P, "5114", d * 1.0, 1.62, 0.19, "#111"); });
        P.dirt(0.15);
      }
    },
    qsy: {
      half: 9.45, top: 4.08, fold: 0.12, levels: flat([2.3, 3.7, 3.9], 4.08, 0.42, 0.55, 1.12), roof: 0x8f1a22, hatch: 0x8f1a22,
      beam: "#dc1f1c", beamHex: 0xdc1f1c, hazard: "chevron", wipeIn: 0.25, wipeY: 2.72, humps: [[0, 13, 0.14, 1.9]], fans: [-4.2, 4.2], horn: false, lampY: 3.9, lampX: 0, tail: [2.18, 1.1], rail: 0xd9dde1,
      side(P, h) {
        P.fill("#a9adb3"); P.band(3.74, 4.08, "#a51d25"); P.band(1.38, 1.72, "#52565c");
        P.poly([[-h, 1.72], [h, 1.72], [h, 2.1], [h - 2.2, 2.2], [h - 3.2, 2.45], [-h + 3.6, 2.35], [-h + 2.6, 2.2], [-h, 2.0]], "#b81f26");
        P.line([[-h, 2.05], [-h + 2.4, 2.25], [-h + 3.7, 2.42], [h - 3.3, 2.5], [h - 2.5, 2.75], [h - 1.9, 3.35], [h - 1.2, 3.72]], "#f4f5f6", 0.1);
        [1, -1].forEach((d) => P.poly([[d * h, 3.74], [d * (h - 1.0), 3.74], [d * (h - 2.35), 2.55], [d * (h - 2.35), 2.2], [d * (h - 1.5), 2.2], [d * (h - 1.5), 2.9], [d * h, 3.2]], "#b81f26"));
        [1.2, 1.95, 2.7, 3.45].forEach((x) => { P.louvre(x, x + 0.7, 1.98, 2.7, "#8f1a1f", "#4d0b0f", true); P.louvre(x, x + 0.7, 2.76, 3.55, "#8c9096", "#4f5358", true); });
        for (let x = -4.9; x < -1.6; x += 0.82) { P.seam(x, 1.75, 3.7); P.seam(x + 0.04, 1.75, 3.7); }
        P.glass(-0.2, 0.28, 2.85, 3.5, 0.08); P.emblem(0.62, 3.1, 0.2, "#b81f26", "#fff");
        P.text("SIM", -3.25, 2.82, 1.15, "#c4161f", { skew: 0.22, weight: 700, max: 2.5 });
        [[-5.4, -4.75, 3.05], [-5.2, -4.7, 2.7], [-1.75, -1.1, 3.0], [-1.85, -1.35, 2.6]].forEach(([a, b, y]) => P.poly([[a, y], [b, y + 0.09], [b - 0.1, y]], "#c4161f"));
        cabSide(P, h, { wy0: 2.8, wy1: 3.65, door: "#a9adb3" });
        [h - 2.7, -h + 2.7].forEach((x) => num(P, "5213", x, 1.54, 0.2, "#fff")); P.dirt(0.1);
      },
      front(P, hw) {
        P.fill("#c3c7cc"); P.poly([[-hw, 4.15], [hw, 4.15], [hw, 3.7], [hw - 0.2, 2.62], [hw - 0.28, 3.7], [-hw + 0.28, 3.7], [-hw + 0.2, 2.62], [-hw, 3.7]], "#d3151c");
        P.band(3.72, 4.15, "#d3151c");
        P.glass(-hw + 0.26, -0.04, 2.7, 3.66, 0.07); P.glass(0.04, hw - 0.26, 2.7, 3.66, 0.07);
        P.round(-0.3, 0.3, 3.8, 4.02, 0.08, "#23262a"); P.disc(-0.13, 3.91, 0.085, "#fff"); P.disc(0.13, 3.91, 0.085, "#fff");
        [-1, 1].forEach((d) => {
          [0.74, 0.8].forEach((x, i) => P.disc(d * x, 3.9, i ? 0.07 : 0.09, "#4d0b0f"));
          P.poly([[d * 1.34, 2.52], [d * 1.02, 2.42], [d * 0.86, 2.02], [d * 1.28, 1.92], [d * 1.36, 2.0]], "#eef1f3"); P.disc(d * 1.12, 2.14, 0.11, "#7d8894"); P.disc(d * 1.2, 2.38, 0.07, "#fff");
          P.poly([[d * hw, 1.46], [d * 0.52, 1.46], [d * 0.72, 1.82], [d * hw, 1.82]], "#c4161f"); num(P, "5213", d * 1.08, 1.64, 0.2, "#fff");
        });
        P.emblem(0, 2.3, 0.24, "#c4161f", "#fff");
        P.text("SIM", 0, 1.64, 0.36, "#c4161f", { skew: 0.25 });
        P.band(1.38, 1.44, "#52565c"); P.dirt(0.1);
      }
    },
    mine: {
      half: 9.35, top: 4.06, fold: 0.08, levels: flat([2.3, 3.66, 3.88], 4.06, 0.36, 0.5, 1.15), roof: 0xb9d4e4, hatch: 0xcfd4d8,
      beam: "#17181a", beamHex: 0x17181a, hazard: "chevron", wipeIn: 0.22, wipeY: 2.75, humps: [[1.5, 2, 0.14, 1.9], [-1.5, 2, 0.14, 1.9], [4.4, 1.6, 0.1, 2], [-4.4, 1.6, 0.1, 2]], fans: [], horn: true, lampY: 3.88, lampX: 0, tail: [1.9, 0.82],
      side(P, h) {
        P.fill("#c9cdd1"); P.band(1.38, 1.8, "#1a1c1f");
        P.poly([[-h, 1.8], [-h + 2.2, 1.8], [-h + 3.4, 4.06], [-h, 4.06]], "#16a64a"); P.poly([[-h + 2.2, 1.8], [-h + 2.9, 1.8], [-h + 4.2, 4.06], [-h + 3.4, 4.06]], "#2c6fb7");
        P.poly([[h, 3.78], [h - 3.0, 3.78], [h - 2.6, 4.06], [h, 4.06]], "#16a64a");
        P.band(2.12, 2.2, "#f4f5f6");
        P.rect(-5.4, 5.8, 2.52, 2.58, "#1d6b3c"); P.rect(-4.6, 1.5, 2.72, 2.78, "#7ed321"); P.rect(0.4, 5.2, 2.36, 2.4, "#7ed321"); P.rect(-2.4, 3.2, 2.9, 2.93, "#1d6b3c");
        [[2.6, 3.3], [2.6, 1.95], [-4.4, 3.3]].forEach(([x, y]) => P.louvre(x, x + 0.8, y, y + 0.42, "#aeb3b8", "#4c5258", true));
        P.text("SIM", -0.35, 3.34, 0.62, "#fff", { weight: 600 }); P.round(-1.75, -1.2, 3.0, 3.6, 0.06, "#16a64a"); P.emblem(-1.48, 3.3, 0.23, "#fff", "#16a64a");
        P.glass(-2.6, -2.15, 3.1, 3.5);
        cabSide(P, h, { wy0: 2.78, wy1: 3.6, door: "#c9cdd1" });
        for (let x = -h + 3; x < h - 2.4; x += 1.5) P.seam(x, 1.8, 3.75); P.dirt(0.08);
      },
      front(P, hw) {
        P.fill("#d3d7da"); P.poly([[-hw, 4.15], [hw, 4.15], [hw, 3.82], [0.95, 3.72], [-0.95, 3.72], [-hw, 3.82]], "#16a64a");
        P.round(-0.34, 0.34, 3.8, 4.0, 0.04, "#eef3f6");
        P.glass(-hw + 0.28, hw - 0.28, 2.72, 3.64, 0.14);
        P.poly([[-0.34, 2.68], [0.34, 2.68], [0.1, 1.82], [-0.1, 1.82]], "#16a64a"); P.line([[-0.46, 2.68], [-0.18, 1.82]], "#fff", 0.07); P.line([[0.46, 2.68], [0.18, 1.82]], "#fff", 0.07);
        P.text("SIM", 0, 2.5, 0.24, "#fff"); P.round(-0.3, 0.3, 2.14, 2.34, 0.1, "#17181a"); P.rect(-0.18, 0.18, 2.22, 2.26, "#7ed321");
        [-1, 1].forEach((d) => { P.round(d * 0.95 - 0.14, d * 0.95 + 0.14, 1.72, 2.14, 0.04, "#2b2f34"); P.disc(d * 0.95, 2.02, 0.08, "#f4f8fa"); P.disc(d * 0.95, 1.84, 0.07, "#cfd6dc"); P.rect(d > 0 ? 0.55 : -hw, d > 0 ? hw : -0.55, 2.1, 2.14, "#16a64a"); });
        P.band(1.38, 1.72, "#1a1c1f");
      }
    }
  };

  const cache = new Map();
  function parts(key) {
    if (cache.has(key)) return cache.get(key);
    const S = STYLES[key], top = S.levels[S.levels.length - 1][0] + 0.1, hw = Math.max(...S.levels.map((l) => l[2]));
    const sideT = paint(S.half * 2, Y0, S.levels[S.levels.length - 1][0], (P) => S.side(P, S.half));
    const frontT = paint(hw * 2, Y0, S.levels[S.levels.length - 1][0], (P) => S.front(P, hw));
    const r = { S, top, mats: { side: skin(sideT), front: skin(frontT), roof: skin(null, { color: new THREE.Color(S.roof), roughness: 0.55 }) } };
    cache.set(key, r); return r;
  }

  function build(gp, len, key) {
    if (!STYLES[key]) return false;
    const { S, mats } = parts(key), half = Math.min(S.half, len / 2 - 0.55), top = S.levels[S.levels.length - 1][0];
    shell(gp, half, S.levels, S.fold, mats);
    // โครงประธาน + แถบข้างทางเดิน
    box(gp, solid(0x1d1f23, { roughness: 0.65 }), half * 2 - 0.05, 0.28, 2.96, 0, Y0 - 0.14, 0, true);
    box(gp, frameM, 5.2, 0.62, 2.5, 0, 0.82, 0, true);   // ถังน้ำมัน/กล่องแบตเตอรี่
    [-1.7, -0.6, 0.5, 1.6].forEach((x) => [1.28, -1.28].forEach((z) => box(gp, solid(0x33363b), 0.9, 0.42, 0.06, x, 0.82, z)));
    [1.0, -1.0].forEach((z) => rod(gp, solid(0x2c2f34, { metalness: 0.5 }), new THREE.Vector3(-2.2, 0.55, z), new THREE.Vector3(2.2, 0.55, z), 0.2));
    bogie3(gp, half - 3.3); bogie3(gp, -(half - 3.3));
    ends(gp, half, S);
    roofGear(gp, half, S, top);
    // โคมไฟจริง (หน้าสว่างขาว ท้ายแดง) วางตรงกับโคมในลาย
    const inset = (y) => { const L = S.levels; for (let i = 0; i < L.length - 1; i++) if (y <= L[i + 1][0]) return L[i][1] + (L[i + 1][1] - L[i][1]) * (y - L[i][0]) / (L[i + 1][0] - L[i][0]); return L[L.length - 1][1]; };
    const [ly, lz] = S.tail;
    [1, -1].forEach((d) => {
      const m = d > 0 ? lampW : lampR, xl = d * (half - inset(ly) - S.fold * lz / 1.45 + 0.03);
      lamp(gp, m, xl, ly, lz, 0.1); lamp(gp, m, xl, ly, -lz, 0.1);
      const hx = d * (half - inset(Math.min(S.lampY, top)) + 0.02), hz = S.lampX ? 0.17 : 0.13;
      if (S.lampX) { box(gp, solid(0x17181a), 0.28, 0.24, 0.66, hx - d * 0.06, S.lampY, 0); }
      lamp(gp, m, hx + (S.lampX ? d * 0.1 : 0), S.lampY, hz, 0.09); lamp(gp, m, hx + (S.lampX ? d * 0.1 : 0), S.lampY, -hz, 0.09);
      if (S.horn) horns(gp, d * (half - inset(top) - 0.9), top + 0.05, 0, d);
    });
    return true;
  }

  /* =====================================================================
     ตู้โดยสารตามรูปถ่ายจริง · หน้าตัดหลังคาโค้ง ยาว 20.5 ม. กว้าง 2.9 ม.
     ประตูอยู่หัว–ท้ายตรงตำแหน่งเดียวกับตู้เดิม (บานเลื่อนในเกมจึงตรงกับลาย)
     ===================================================================== */
  const CY0 = 1.15, CYS = 3.55, HW = 1.45;
  // หน้าต่าง: วาดทั้งลายสีและหน้ากากแสงไฟตอนกลางคืน
  function win(P, lit, x0, x1, y0, y1, o = {}) {
    P.glass(x0, x1, y0, y1, o.r === undefined ? 0.1 : o.r, o.frame || "#3a3d42");
    if (o.sash) P.rect(x0, x1, y1 - 0.3, y1 - 0.25, "#e8e6e0");
    if (o.mid) P.rect((x0 + x1) / 2 - 0.02, (x0 + x1) / 2 + 0.02, y0, y1, "#c9ccd0");
    lit.push([x0, x1, y0, y1]);
  }
  const corrugate = (P, y0, y1, light, dark) => { for (let y = y0; y < y1 - 0.02; y += 0.09) { P.band(y, y + 0.025, light); P.band(y + 0.025, y + 0.045, dark); } };
  const endDoors = (P, h, col) => [[-h + 0.75, -h + 1.75], [h - 1.75, h - 0.75]].forEach(([a, b]) => { P.rect(a - 0.05, b + 0.05, 1.25, 3.5, "#17181a"); P.rect(a, b, 1.3, 3.45, col); P.glass(a + 0.28, b - 0.28, 2.5, 3.2, 0.1); });

  const COACHES = {
    steel: {
      door: 0xb9bdc1, roof: 0xaeb3b8, end: "#b9bdc1", ac: 2, metal: 0.55,
      side(P, h, lit) {
        P.fill("#c3c6c9"); corrugate(P, 3.2, 3.55, "#dfe1e3", "#a4a8ac"); corrugate(P, 1.15, 1.55, "#dfe1e3", "#a4a8ac");
        P.band(2.02, 2.15, "#8f1d28"); P.band(1.68, 1.84, "#e2656c");
        for (let i = 0; i < 4; i++) win(P, lit, -h + 2.35 + i * 2.2, -h + 3.85 + i * 2.2, 2.42, 3.12, { r: 0.16, frame: "#e4e6e8" });
        for (let i = 0; i < 6; i++) win(P, lit, 0.75 + i * 1.15, 1.55 + i * 1.15, 2.45, 3.08, { r: 0.14, frame: "#e4e6e8" });
        endDoors(P, h, "#b9bdc1"); P.dirt(0.14);
      }
    },
    third: {
      door: 0xb0155c, roof: 0xb4b7ba, end: "#b0155c", ac: 1,
      side(P, h, lit) {
        P.fill("#b0155c"); P.band(2.2, 3.32, "#efede8");
        P.band(2.04, 2.15, "#f2b315"); P.band(3.38, 3.47, "#f2b315");
        for (let i = 0; i < 12; i++) { const x = -h + 2.1 + i * 1.36; win(P, lit, x, x + 1.02, 2.36, 3.16, { sash: true, r: 0.08 }); }
        P.text("3", -h + 6.01, 2.76, 0.34, "#222", { max: 0.28 });   // เลขชั้นบนเสาระหว่างหน้าต่าง
        P.round(1.4, 2.5, 1.9, 2.04, 0.02, "#e9e6df");
        endDoors(P, h, "#b0155c"); P.dirt(0.16);
      }
    },
    second: {
      door: 0x7c1530, roof: 0xa9adb2, end: "#efede8", ac: 4,
      side(P, h, lit) {
        P.fill("#efede8"); P.band(3.28, 3.55, "#7c1530"); P.band(1.15, 1.58, "#7c1530");
        P.band(2.12, 2.2, "#7c1530"); P.band(2.0, 2.07, "#f2b315"); P.band(1.92, 2.0, "#7c1530"); P.band(1.72, 1.78, "#7c1530");
        P.band(3.36, 3.43, "#f2b315");
        for (let i = 0; i < 12; i++) { const x = -h + 2.15 + i * 1.35; win(P, lit, x, x + 1.0, 2.34, 3.18, { sash: true, r: 0.06 }); }
        P.rect(-2.9, 2.9, 3.3, 3.52, "#7c1530"); P.text("รถนั่งปรับอากาศชั้น 2", 0, 3.41, 0.2, "#fff", { max: 5.4 });
        endDoors(P, h, "#7c1530"); P.dirt(0.15);
      }
    },
    sleeper: {
      door: 0x4b2a78, roof: 0x9fa3a8, end: "#4b2a78", ac: 2, endEdge: "#e8a21a",
      side(P, h, lit) {
        P.fill("#4b2a78"); P.band(3.2, 3.34, "#b57ad6"); corrugate(P, 3.38, 3.55, "#d8dadd", "#9a9ea3");
        P.band(1.98, 2.16, "#b57ad6"); P.band(1.15, 1.94, "#c0c3c7"); corrugate(P, 1.18, 1.9, "#e0e2e4", "#9fa3a8");
        P.louvre(-h + 2.0, -h + 2.55, 2.9, 3.14, "#35205a", "#150b2a");
        win(P, lit, -h + 3.0, -h + 4.5, 2.36, 3.06, { r: 0.06, frame: "#b9bdc1" });
        for (let x = -h + 3.2; x < -h + 4.5; x += 0.16) P.rect(x, x + 0.025, 2.36, 3.06, "#8d9196");
        for (let i = 0; i < 8; i++) { const x = -0.9 + i * 1.18; win(P, lit, x, x + 0.9, 2.4, 3.0, { r: 0.14, frame: "#d8dadd", mid: false }); }
        P.emblem(-3.1, 2.82, 0.2, "#e8e6ee", "#4b2a78");
        P.text("SIM", -3.1, 2.42, 0.3, "#fff", { skew: 0.15 });
        endDoors(P, h, "#4b2a78"); P.dirt(0.2);
      }
    },
    crrc: {
      door: 0xa3141f, roof: 0xd5d8db, end: "#c4c8cc", ac: 3, metal: 0.45, bellows: true,
      side(P, h, lit, variant) {
        P.fill("#d3d6d9"); corrugate(P, 3.22, 3.55, "#e9ebed", "#c0c4c8");
        [1, -1].forEach((d) => P.poly([[d * h, 1.95], [d * (h - 5.0), 1.95], [d * (h - 3.7), 3.45], [d * h, 3.45]], "#a3141f"));
        P.band(1.88, 1.96, "#e9ebed"); P.band(1.7, 1.86, "#ee7b78"); P.band(1.6, 1.68, "#e9ebed"); P.band(1.15, 1.58, "#a7acb1");
        win(P, lit, -h + 2.15, -h + 3.05, 2.3, 3.2, { r: 0.14, frame: "#f4f5f6" });
        win(P, lit, -h + 3.35, -h + 3.95, 2.3, 3.1, { r: 0.04, frame: "#f4f5f6" });
        for (let i = 0; i < 7; i++) { const x = -h + 5.3 + i * 1.62; win(P, lit, x, x + 1.18, 2.38, 3.14, { r: 0.13, frame: "#f4f5f6" }); }
        endDoors(P, h, "#a3141f");
        if (variant === "dining") {   // สัญลักษณ์ช้อนส้อม
          const x = h - 2.5; [-0.13, 0.13].forEach((dx) => P.rect(x + dx - 0.03, x + dx + 0.03, 2.55, 3.05, "#fff"));
          [-0.2, -0.13, -0.06].forEach((dx) => P.rect(x + dx - 0.014, x + dx + 0.014, 2.9, 3.12, "#fff")); P.round(x + 0.08, x + 0.2, 2.86, 3.12, 0.05, "#fff");
        } else P.text("♿", h - 2.45, 2.8, 0.42, "#fff");
        P.text("2", -h + 4.5, 2.7, 0.4, "#fff"); P.text("บกข.ป.1101", h - 3.0, 1.38, 0.17, "#fff");
        P.dirt(0.08);
      }
    }
  };

  const coachCache = new Map();
  function coachParts(key, len, variant) {
    const id = key + len + (variant || ""); if (coachCache.has(id)) return coachCache.get(id);
    const S = COACHES[key], h = len / 2, lit = [];
    const sideT = paint(len, CY0, CYS, (P) => S.side(P, h, lit, variant));
    const maskT = paint(len, CY0, CYS, (P) => { P.fill("#000"); lit.forEach(([a, b, c, d]) => P.rect(a, b, c, d, "#fff")); });
    const endT = paint(HW * 2, CY0, 4.0, (P) => {
      P.fill(S.end); if (S.endEdge) [-1, 1].forEach((d) => P.rect(d > 0 ? HW - 0.14 : -HW, d > 0 ? HW : -HW + 0.14, CY0, 3.6, S.endEdge));
      P.round(-0.66, 0.66, 1.3, 3.5, 0.12, "#17181a"); P.rect(-0.52, -0.02, 1.38, 3.36, "#d9dcde"); P.rect(0.02, 0.52, 1.38, 3.36, "#d9dcde");
      [-0.4, 0.14].forEach((x) => P.glass(x, x + 0.26, 2.45, 3.15, 0.05));
      [-1, 1].forEach((d) => { P.round(d * 1.05 - 0.16, d * 1.05 + 0.16, 2.35, 2.75, 0.04, "#9aa0a6"); P.disc(d * 1.05, 2.12, 0.08, "#b3121a"); });
      P.dirt(0.2);
    });
    const metal = S.metal || 0.25;
    const side = skin(sideT, { metalness: metal, emissiveMap: maskT, emissive: 0xffd99a, emissiveIntensity: 0 }); litMats.push(side);
    const r = { S, side, end: skin(endT, { metalness: metal }), roof: skin(null, { color: new THREE.Color(S.roof), roughness: 0.45, metalness: 0.45 }) };
    coachCache.set(id, r); return r;
  }
  function buildCoach(gp, len, key, variant) {
    const S = COACHES[key]; if (!S) return false;
    const { side, end, roof } = coachParts(key, len, variant), h = len / 2;
    const arc = [[HW, CYS], [1.36, 3.76], [1.1, 3.9], [0.65, 3.98], [0, 4.01]], full = arc.concat(arc.slice(0, -1).reverse().map(([z, y]) => [-z, y]));
    const sides = [], tops = [], caps = [];
    [1, -1].forEach((sz) => {
      const p = (x, y) => ({ p: [x, y, sz * HW], uv: [0.5 + sz * x / len, (y - CY0) / (CYS - CY0)] });
      sides.push(...quad(p(-h, CY0), p(h, CY0), p(h, CYS), p(-h, CYS)));
    });
    for (let i = 0; i < full.length - 1; i++) {
      const [z0, y0] = full[i], [z1, y1] = full[i + 1], p = (x, z, y) => ({ p: [x, y, z], uv: [0, 0] });
      tops.push(...quad(p(-h, z0, y0), p(h, z0, y0), p(h, z1, y1), p(-h, z1, y1)));
    }
    [1, -1].forEach((d) => {
      const p = (z, y) => ({ p: [d * h, y, z], uv: [0.5 - d * z / (HW * 2), (y - CY0) / (4.0 - CY0)] });
      const ring = [[HW, CY0]].concat(full, [[-HW, CY0]]);
      for (let i = 0; i < ring.length - 1; i++) caps.push([p(0, 2.4), p(ring[i][0], ring[i][1]), p(ring[i + 1][0], ring[i + 1][1])]);
      caps.push([p(0, 2.4), p(-HW, CY0), p(HW, CY0)]);
    });
    mesh(gp, sides, side); mesh(gp, tops, roof); mesh(gp, caps, end);
    box(gp, solid(0x26282c, { roughness: 0.7 }), len - 0.1, 0.12, 2.86, 0, CY0 - 0.05, 0, true);
    // สันหลังคา + เครื่องปรับอากาศ
    [0.75, -0.75].forEach((z) => box(gp, solid(0x8d9297), len - 1.2, 0.03, 0.05, 0, 3.98, z));
    const acM = solid(0xc3c7cb, { metalness: 0.5, roughness: 0.45 }), grill = solid(0x555a60);
    const units = S.ac === 3 ? [[-h + 2.4, 3.4], [h - 2.4, 3.4]] : S.ac === 4 ? [[-5.5, 1.3], [-1.8, 1.3], [1.8, 1.3], [5.5, 1.3]] : S.ac === 2 ? [[-4.5, 2.4], [4.5, 2.4]] : [[h - 2.6, 2.2]];
    units.forEach(([x, l]) => { box(gp, acM, l, S.ac === 3 ? 0.42 : 0.24, 1.8, x, S.ac === 3 ? 4.14 : 4.06, 0, true); for (let a = -l / 2 + 0.25; a < l / 2 - 0.1; a += 0.3) [0.91, -0.91].forEach((z) => box(gp, grill, 0.14, 0.14, 0.02, x + a, S.ac === 3 ? 4.14 : 4.06, z)); });
    // อุปกรณ์ใต้ท้อง
    [[-3.4, 1.8], [-0.9, 2.4], [2.2, 1.4], [4.1, 1.2]].forEach(([x, l]) => box(gp, solid(0x2f3237, { metalness: 0.4 }), l, 0.48, 2.3, x, 0.82, 0, true));
    bogie(gp, h - 2.7); bogie(gp, -h + 2.7);
    [1, -1].forEach((d) => {
      box(gp, solid(0x141517, { roughness: 0.95 }), 0.42, 2.45, 1.7, d * (h + 0.2), 2.45, 0);
      if (S.bellows) for (let y = 1.35; y < 3.65; y += 0.2) box(gp, solid(0x26282b), 0.36, 0.07, 1.8, d * (h + 0.2), y, 0);
      [1.0, -1.0].forEach((z) => box(gp, solid(0x9aa0a6, { metalness: 0.7 }), 0.4, 0.06, 0.5, d * (h - 1.25), 0.95, z * 1.28));   // บันไดใต้ประตู
    });
    return true;
  }
  build.coach = buildCoach;
  return build;
}
