/* =====================================================================
   ลพบุรี (เส้นเข้าตัวเมือง): พระปรางค์สามยอด ศาลพระกาฬ วัดพระศรีรัตนมหาธาตุ
   พระนารายณ์ราชนิเวศน์ ฝูงลิง ตึกแถว และทุ่งทานตะวัน
   ฉากแต่งเชิงศิลป์: ตำแหน่ง/สัดส่วนประมาณให้ได้บรรยากาศเมืองละโว้ ไม่ใช่ผังจริง
   พิกัดในกลุ่ม: x = ตามแนวราง, y = ขึ้น, +z = หันเข้าราง
   ชิ้นส่วนบ้าน ร้านค้า เจดีย์ ฯลฯ ใช้ชุดเดียวกับอยุธยา (api.kit)
   ===================================================================== */
export const SHOPS_LOPBURI = [
  ["ร้านชำ ป้าแดง ละโว้", "#0d5f3a"], ["ก๋วยเตี๋ยวเรือ เมืองลิง", "#8e1f1a"], ["ดินสอพอง · ของฝากลพบุรี", "#b04a86"], ["กาแฟโบราณ หน้าสถานี", "#4a2b17"],
  ["ข้าวแกง แม่ละโว้", "#c25a10"], ["ร้านชำ ลุงตะวัน", "#1f4fb0"], ["เมล็ดทานตะวัน · น้ำผึ้ง", "#a87a0a"], ["ซ่อมมอเตอร์ไซค์ ช่างเอก", "#2b2f36"]
];

export function createLopburi(api) {
  const { THREE, trackPoint, geo, station, rnd, DT, kit } = api;
  const { M, C, G, m, add, box, cyl, cone, group, bake, buddha, chedi, prang, thaiRoof, shop, stiltHouse, house, person, moto, tuktuk, cart, tree, banana, frangipani, sugarPalm, plants, stall, lantern, flag, textMat, pick } = kit;
  const S = station.s, R = 1000;
  const at = (s) => Math.max(0, Math.min(geo.total, s));
  const sideO = (o) => (o >= 0 ? o : o - DT);

  const L = {
    laterite: m(0xa07c5e, { map: M.stucco.map }), sand: m(0xcbb08c, { map: M.stucco.map }), ochre: m(0xc98a3c), palace: m(0xf1e7d2, { map: M.stucco.map }),
    fur: m(0x7d6a52, { roughness: 0.95 }), furD: m(0x55473a, { roughness: 0.95 }), face: m(0xd9a98a), dark: m(0x241a14),
    petal: m(0xffc414, { side: THREE.DoubleSide, emissive: 0x4a3300 }), seed: m(0x4a2c12, { side: THREE.DoubleSide }), stem: m(0x4f7f2a, { side: THREE.DoubleSide }),
    songBlue: m(0x1d5fc4, { roughness: 0.4 }), songRed: m(0xc22a22, { roughness: 0.4 })
  };

  /* ---------------- ลิง ---------------- */
  function monkey(p, x, y, z, r, k = 1) {
    const g = group(p, x, y, z, r() * 6.3); g.scale.setScalar(k * (1.1 + r() * 0.5));
    const fur = r() < 0.65 ? L.fur : L.furD;
    add(g, G.ico, fur, 0, 0.27, 0, 0.17, 0.24, 0.15);
    add(g, G.ico, fur, 0, 0.56, 0.05, 0.13, 0.12, 0.12); box(g, L.face, 0.13, 0.12, 0.05, 0, 0.49, 0.14);
    [-0.12, 0.12].forEach((d) => { box(g, L.face, 0.05, 0.07, 0.04, d, 0.58, 0.03); box(g, fur, 0.08, 0.09, 0.26, d, 0, 0.09); box(g, fur, 0.06, 0.28, 0.07, d * 1.35, 0.14, 0.1); });
    const t1 = box(g, fur, 0.05, 0.05, 0.36, 0, 0.08, -0.28); t1.rotation.x = 0.25;
    box(g, fur, 0.05, 0.28, 0.05, 0, 0.14, -0.46);
  }
  const troop = (p, n, x, y, z, w, d, r) => { for (let i = 0; i < n; i++) monkey(p, x + (r() - 0.5) * w, y, z + (r() - 0.5) * d, r); };

  /* ---------------- โบราณสถาน ---------------- */
  // ซุ้มหน้าต่างโค้งแหลม (สมัยสมเด็จพระนารายณ์)
  const arch = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0.5, 0.6); sh.quadraticCurveTo(0.45, 0.95, 0, 1.25); sh.quadraticCurveTo(-0.45, 0.95, -0.5, 0.6); sh.lineTo(-0.5, 0); return new THREE.ShapeGeometry(sh, 6); })();
  const niche = (p, material, w, h, x, y, z, ry = 0) => { const a = add(p, arch, material, x, y, z, w, h / 1.25, 1); a.rotation.y = ry; return a; };

  // พระปรางค์สามยอด: ปรางค์ศิลาแลง 3 องค์เรียงกัน องค์กลางสูงสุด เชื่อมด้วยมุขกระสัน
  function samYot(g, r) {
    box(g, M.soil, 52, 0.5, 40, 0, -0.35, 0);
    box(g, L.laterite, 42, 0.8, 18, 0, 0, 0); box(g, L.sand, 40, 0.7, 15, 0, 0.8, 0);
    prang(g, 0, 1.5, 0, 24, L.laterite); [-12.5, 12.5].forEach((x) => prang(g, x, 1.5, 0, 19, L.laterite));
    [-6.4, 6.4].forEach((x) => {
      box(g, L.laterite, 5.5, 3.4, 4.2, x, 1.5, 0); kit.gable(g, L.laterite, 5.8, 4.8, 1.8, 4.9, 0, x);
      [-1, 1].forEach((d) => { niche(g, L.dark, 1.1, 2.0, x, 2.2, d * 2.12, d > 0 ? 0 : Math.PI); box(g, L.sand, 5.7, 0.25, 4.5, x, 4.7, 0); });
    });
    box(g, L.laterite, 4, 3.6, 7, 0, 1.5, 7); niche(g, L.dark, 1.7, 2.8, 0, 1.7, 10.55);
    // ศิลาแลงร่วง รั้วเตี้ย
    for (let i = 0; i < 34; i++) box(g, i % 2 ? L.laterite : L.sand, 0.5 + r() * 1.4, 0.3 + r() * 0.6, 0.5 + r() * 1.1, (r() - 0.5) * 48, 0, (r() < 0.5 ? -1 : 1) * (11 + r() * 6));
    for (let x = -25; x <= 25; x += 1.4) [-19.5, 19.5].forEach((z) => { if (z < 0 || Math.abs(x) > 4) box(g, M.black, 0.08, 1.2, 0.08, x, 0, z); });
    [-19.5, 19.5].forEach((z) => (z < 0 ? [[0, 50]] : [[-14.5, 21], [14.5, 21]]).forEach(([x, w]) => box(g, M.black, w, 0.08, 0.08, x, 1.1, z)));
    // ลิงเต็มองค์
    troop(g, 46, 0, 0.1, 13, 46, 9, r); troop(g, 20, 0, 0.1, -13, 46, 8, r); troop(g, 16, 0, 1.5, 7.5, 38, 1.2, r); troop(g, 8, -6.4, 6.8, 0, 4, 0.2, r); troop(g, 8, 6.4, 6.8, 0, 4, 0.2, r);
    for (let x = -24; x <= 24; x += 5.5) monkey(g, x, 1.18, 19.5, r);
    frangipani(g, -23, 13, r); frangipani(g, 23, -12, r); sugarPalm(g, 24, 14, 11);
  }
  // ศาลพระกาฬ: ศาลาทรงไทยบนฐานปราสาทศิลาแลง ใต้ต้นไม้ใหญ่ มีผ้าแพรสามสีและลิง
  const SHRINE = textMat(1024, 224, "#7a1410", "#ffd873", [["ศาลพระกาฬ", 116, 84], ["SAN PHRA KAN", 52, 174]]);
  function phraKan(g, r) {
    box(g, M.paving, 32, 0.3, 24, 0, -0.2, 0);
    box(g, L.laterite, 20, 1.6, 14, 0, 0, -3); box(g, L.sand, 17, 1.4, 11.5, 0, 1.6, -3);
    box(g, M.cream, 11, 4.2, 7, 0, 3.0, -4); box(g, M.red, 11.2, 0.5, 7.2, 0, 3.0, -4);
    [-5, -1.8, 1.8, 5].forEach((x) => { box(g, M.red, 0.45, 4.2, 0.45, x, 3.0, 0.6); box(g, M.gold, 0.7, 0.3, 0.7, x, 6.9, 0.6); });
    const sala = group(g, 0, 0, -2.5); thaiRoof(sala, 12, 4.0, 13, 7.2); thaiRoof(sala, 8.5, 3.4, 9, 9.2);
    niche(g, M.gold, 3.4, 3.8, 0, 3.0, -0.45); niche(g, L.dark, 2.6, 3.3, 0, 3.1, -0.4); buddha(g, 0, 3.0, -0.1, 0.9, M.gold, true);
    for (let k = 0; k < 8; k++) box(g, M.stone, 6, 0.38, 0.55, 0, k * 0.37, 7.6 - k * 0.5);
    [-3.4, 3.4].forEach((x) => { cone(g, M.gold, 0.35, 1.4, x, 3.0, 2.2); jarRed(g, x * 1.5, 3.5); });
    for (let i = 0; i < 12; i++) box(g, [M.saffron, M.lotus, M.leaf, M.gold][i % 4], 0.32, 0.9 + r() * 0.5, 0.05, -4.8 + i * 0.87, 5.8, 0.95);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.4), SHRINE); s.position.set(0, 7.6, 2.7); s.userData.keep = true; g.add(s);
    cyl(g, M.trunk, 1.2, 7, -12, 0, -6); for (let i = 0; i < 20; i++) add(g, G.ico, i % 2 ? M.leaf : M.leafD, -12 + (r() - 0.5) * 11, 7 + r() * 4, -6 + (r() - 0.5) * 10, 2.4 + r() * 1.6, 1.8 + r(), 2.4 + r() * 1.6);
    cyl(g, M.saffron, 1.3, 0.7, -12, 2.2, -6);
    stall(g, 11, 7, M.red); stall(g, 13.5, 2.5, M.saffron); person(g, 5, 8, r); person(g, -3, 9, r); person(g, 8, 4, r);
    troop(g, 34, 0, 0.1, 8, 28, 6, r); troop(g, 12, 0, 3.0, 1.5, 15, 0.8, r); troop(g, 8, -12, 0.1, -2, 6, 4, r);
  }
  function jarRed(p, x, z) { cyl(p, M.red, 0.45, 0.8, x, 0, z, G.cyl8); for (let i = 0; i < 6; i++) box(p, M.gold, 0.03, 0.7, 0.03, x - 0.25 + i * 0.1, 0.8, z); }

  // วิหารก่ออิฐสูง เจาะช่องหน้าต่างโค้งแหลม ไม่มีหลังคา
  function viharn(g, x, z, len, wid, h, r) {
    const v = group(g, x, 0, z);
    box(v, L.laterite, len + 4, 1.2, wid + 4, 0, 0, 0);
    [-1, 1].forEach((d) => {
      box(v, L.palace, len, h, 0.9, 0, 1.2, d * wid / 2);
      for (let xx = -len / 2 + 3; xx <= len / 2 - 3; xx += 4.2) [0.5, -0.5].forEach((f) => niche(v, L.dark, 1.5, h * 0.55, xx, 1.2 + h * 0.2, d * wid / 2 + f * 0.95, f > 0 ? 0 : Math.PI));
      for (let xx = -len / 2 + 1; xx < len / 2; xx += 2.6) box(v, M.brick, 1.8, 0.2 + r() * 1.4, 0.9, xx, 1.2 + h, d * wid / 2);
    });
    const sh = new THREE.Shape(); sh.moveTo(-wid / 2, 0); sh.lineTo(wid / 2, 0); sh.lineTo(wid / 2, h); sh.lineTo(0, h + wid * 0.45); sh.lineTo(-wid / 2, h); sh.lineTo(-wid / 2, 0);
    const gm = new THREE.ShapeGeometry(sh);
    [-1, 1].forEach((e) => { [0, Math.PI].forEach((flip) => { add(v, gm, L.palace, e * len / 2 + (flip ? -0.02 : 0.02), 1.2, 0).rotation.y = Math.PI / 2 + flip; }); [-0.06, 0.06].forEach((f) => niche(v, L.dark, 2.4, h * 0.7, e * len / 2 + f, 1.2, 0, f > 0 ? Math.PI / 2 : -Math.PI / 2)); });
    for (let xx = -len / 2 + 5; xx < len / 2 - 4; xx += 5) [-wid * 0.2, wid * 0.2].forEach((zz) => cyl(v, M.brick, 0.6, 2 + r() * 5, xx, 1.2, zz, G.cyl8));
    buddha(v, -len / 2 + 4, 1.2, 0, 2.2).rotation.y = Math.PI / 2;
  }
  // วัดพระศรีรัตนมหาธาตุ (ตรงข้ามสถานี)
  const MAHA = textMat(1024, 256, "#5b3a12", "#f6dc8e", [["วัดพระศรีรัตนมหาธาตุ", 82, 100], ["กรมศิลปากร · โบราณสถานเมืองละโว้", 44, 190]]);
  function mahathat(g, r) {
    box(g, M.soil, 112, 0.5, 92, 0, -0.42, 0);
    box(g, L.laterite, 34, 2, 34, -4, 0, -10); box(g, L.sand, 27, 1.6, 27, -4, 2, -10);
    prang(g, -4, 3.6, -10, 38, L.sand);
    [[-30, -32], [24, -32], [-32, 8], [26, 8]].forEach(([x, z]) => { box(g, L.laterite, 10, 1, 10, x, 0, z); prang(g, x, 1, z, 15, L.laterite); });
    viharn(g, 32, -8, 30, 13, 8.5, r);
    [-46, -38, 46].forEach((x) => [-30, -12, 8].forEach((z) => chedi(g, x + (r() - 0.5) * 4, 0, z + (r() - 0.5) * 6, 7 + r() * 7, r() < 0.5 ? M.brick : M.stucco)));
    for (let x = -26; x <= 16; x += 5.6) { box(g, L.laterite, 3.4, 1, 2.4, x, 0, 18); buddha(g, x, 1, 18, 1.05, r() < 0.5 ? M.stone : L.sand, r() < 0.6); }
    // กำแพงเตี้ยรอบวัด เว้นประตูด้านหน้า
    [[0, -44, 108, 1], [0, 44, 46, 0], [-54, 0, 1, 88], [54, 0, 1, 88]].forEach(([x, z, w, d], i) => (i === 1 ? [-31, 31] : [x]).forEach((xx) => { box(g, L.laterite, w, 1.5, d || 0.9, xx, 0, z); box(g, L.sand, w + 0.2, 0.2, (d || 0.9) + 0.2, xx, 1.5, z); }));
    [-7, 7].forEach((x) => { box(g, L.sand, 1.8, 3.4, 1.8, x, 0, 44); cone(g, L.laterite, 1.2, 2, x, 3.4, 44); });
    box(g, L.laterite, 11, 0.6, 1, 17, 0, 47); box(g, M.brickD, 9.4, 2.4, 0.5, 17, 0.6, 47);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.2), MAHA); s.position.set(17, 1.8, 47.3); s.userData.keep = true; g.add(s);
    [-48, -20, 40, 50].forEach((x) => frangipani(g, x, 30 + r() * 8, r)); [-50, 50].forEach((x) => sugarPalm(g, x, -38, 12 + r() * 4));
    for (let i = 0; i < 9; i++) person(g, (r() - 0.5) * 70, 24 + r() * 14, r);
    troop(g, 10, 17, 0.1, 40, 40, 5, r);
  }
  // พระนารายณ์ราชนิเวศน์: กำแพงขาวใบเสมา ช่องตามประทีป ประตูโค้งแหลม พระที่นั่งยอดแหลม
  const PALACE = textMat(1024, 224, "#f3ead6", "#7a1f14", [["พระนารายณ์ราชนิเวศน์", 84, 84], ["KING NARAI'S PALACE", 48, 170]]);
  function palace(g, r) {
    box(g, M.soil, 132, 0.5, 104, 0, -0.42, 0);
    const run = (x, z, len, ry) => {
      const w = group(g, x, 0, z, ry);
      box(w, L.palace, len, 5, 1.4, 0, 0, 0); box(w, L.ochre, len, 0.35, 1.6, 0, 4.3, 0);
      for (let k = -len / 2 + 1; k < len / 2; k += 1.8) { const c = cone(w, L.palace, 0.65, 1.3, k, 5, 0.3); c.scale.z = 0.35; }
      for (let k = -len / 2 + 1.5; k < len / 2 - 1; k += 1.5) [1.2, 2.3].forEach((y) => niche(w, L.dark, 0.45, 0.65, k, y, 0.72));
    };
    run(0, -50, 128, Math.PI); run(-64, 0, 100, -Math.PI / 2); run(64, 0, 100, Math.PI / 2); run(-37, 50, 54, 0); run(37, 50, 54, 0);
    // ซุ้มประตูใหญ่
    box(g, L.palace, 20, 9, 5, 0, 0, 50); box(g, L.ochre, 20.4, 0.6, 5.4, 0, 8.4, 50);
    [0, Math.PI].forEach((f) => { const z = 50 + (f ? -2.53 : 2.53); niche(g, L.ochre, 6.4, 7.6, 0, 0, z, f); niche(g, L.dark, 5, 6.6, 0, 0, z + (f ? -0.02 : 0.02), f); [-7, 7].forEach((x) => niche(g, L.dark, 2, 3.8, x, 1.2, z, f)); });
    const gate = group(g, 0, 0, 50); thaiRoof(gate, 7, 3.2, 21, 9); thaiRoof(gate, 5, 2.8, 11, 10.8);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.1), PALACE); s.position.set(0, 7.55, 52.62); s.userData.keep = true; g.add(s);
    // พระที่นั่งดุสิตสวรรย์ธัญญมหาปราสาท (ยอดแหลม) + ตึกหลวงสองข้าง
    box(g, L.laterite, 40, 1.5, 22, 0, 0, -18); box(g, L.palace, 32, 7, 14, 0, 1.5, -18);
    for (let x = -13; x <= 13; x += 4.4) niche(g, L.dark, 1.7, 3.8, x, 3, -10.95);
    const hall = group(g, 0, 0, -18); thaiRoof(hall, 17, 5, 34, 8.5); thaiRoof(hall, 12, 4.4, 22, 11); thaiRoof(hall, 8, 3.8, 12, 13.5);
    [[3.2, 17], [2.5, 18.6], [1.9, 20.2], [1.3, 21.8]].forEach(([w, y]) => { box(g, M.red, w, 1.2, w, 0, y, -18); box(g, M.gold, w * 1.25, 0.3, w * 1.25, 0, y + 1.2, -18); });
    cone(g, M.gold, 0.8, 6, 0, 23.3, -18);
    [-42, 42].forEach((x) => { box(g, L.palace, 24, 6, 13, x, 0, -2); thaiRoof(group(g, x, 0, -2), 15, 4.5, 25, 6); for (let k = -8; k <= 8; k += 4) niche(g, L.dark, 1.4, 3, x + k, 1.2, 4.55); });
    for (let x = -52; x <= 52; x += 13) if (Math.abs(x) > 8) { frangipani(g, x, 36, r); plants(g, x + 3, 30, r); }
    for (let i = 0; i < 12; i++) person(g, (r() - 0.5) * 40, 20 + r() * 25, r);
    troop(g, 18, 0, 6.3, 50, 100, 0.2, r); troop(g, 10, 0, 0.1, 55, 80, 4, r);
  }
  const SITES = { samYot, phraKan, mahathat, palace };
  // [ชนิด, ระยะตามรางจากกลางสถานี (+ ทางเหนือ), ระยะห่างราง (+ฝั่งตะวันตก), กว้าง, ลึก]
  const PLAN = [["mahathat", 40, 112, 112, 92], ["palace", -250, 190, 132, 104], ["samYot", 100, 40, 52, 40], ["phraKan", 150, 36, 32, 24]];
  // ทุ่งทานตะวัน: [ระยะเริ่ม, ระยะจบ, ห่างรางเริ่ม, ห่างรางจบ, ฝั่ง]
  const FIELDS = [[-900, -740, 22, 100, 1], [-720, -540, 20, 95, -1], [-710, -560, 24, 120, 1], [660, 860, 22, 110, 1], [690, 900, 20, 90, -1]];

  /* ---------------- หน้าสถานี ---------------- */
  const WELCOME = textMat(1024, 256, "#7a2a14", "#ffd873", [["ลพบุรี · เมืองละโว้", 94, 100], ["วังนารายณ์ ศาลพระกาฬ พระปรางค์สามยอด", 42, 190]]);
  // รถสองแถว
  function songthaew(p, x, z, ry, body) {
    const g = group(p, x, 0, z, ry);
    box(g, body, 1.5, 1.3, 1.7, 1.9, 0.45, 0); box(g, M.black, 0.1, 0.6, 1.5, 2.66, 1.05, 0); box(g, M.glow, 0.08, 0.18, 1.4, 2.68, 0.65, 0);
    box(g, body, 3.0, 0.6, 1.75, -0.4, 0.45, 0); [-0.82, 0.82].forEach((d) => { box(g, M.black, 2.9, 0.12, 0.3, -0.4, 1.05, d * 0.7); box(g, C.steel, 2.9, 0.06, 0.06, -0.4, 1.55, d); [-1.8, -0.4, 1.0].forEach((a) => box(g, C.steel, 0.07, 1.2, 0.07, a, 1.05, d)); });
    box(g, body, 3.2, 0.18, 1.8, -0.4, 2.25, 0); box(g, C.steel, 2.6, 0.08, 1.5, -0.4, 2.48, 0);
    [-1.2, 1.8].forEach((a) => [-0.86, 0.86].forEach((d) => { add(g, G.cyl, M.black, a, 0.38, d, 0.38, 0.24, 0.38).rotation.x = Math.PI / 2; }));
  }
  function flower(p, x, z, k = 1) { box(p, L.stem, 0.07, 1.1 * k, 0.07, x, 0, z); add(p, G.cyl8, L.petal, x, 1.15 * k, z + 0.06, 0.32 * k, 0.05, 0.32 * k).rotation.x = Math.PI / 2; add(p, G.cyl8, L.seed, x, 1.15 * k, z + 0.1, 0.14 * k, 0.05, 0.14 * k).rotation.x = Math.PI / 2; }
  function forecourtGroup() {
    const g = new THREE.Group(), r = rnd(2310);
    // อนุสาวรีย์ลิง
    box(g, L.laterite, 4.2, 0.5, 4.2, -17, 0, -17); box(g, L.sand, 2.8, 1.6, 2.8, -17, 0.5, -17); monkey(g, -17, 2.1, -17, rnd(5), 3.2);
    // ป้ายเมือง + แปลงทานตะวัน
    box(g, L.laterite, 12.4, 0.8, 1, 6, 0, -24); box(g, M.brickD, 11, 2.9, 0.5, 6, 0.8, -24);
    [1, -1].forEach((d) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 2.6), WELCOME); s.position.set(6, 2.25, -24 + d * 0.27); if (d < 0) s.rotation.y = Math.PI; s.userData.keep = true; g.add(s); });
    for (let x = 0; x <= 12; x += 0.9) { flower(g, x, -22.8, 0.8 + r() * 0.3); flower(g, x, -25.2, 0.8 + r() * 0.3); }
    [-30, -26.5, -23].forEach((x, i) => songthaew(g, x, -23, Math.PI / 2, i % 2 ? L.songRed : L.songBlue));
    [19, 22.5, 26].forEach((x, i) => tuktuk(g, x, -22, Math.PI / 2, [M.blue, M.green, M.red][i]));
    [16, 20, 24, 28].forEach((x, i) => stall(g, x, -9, [M.red, M.saffron, M.blue, M.green][i]));
    flag(g, -8, -14); [-33, -12, 13, 33].forEach((x) => lantern(g, x, -8)); [-34, 34].forEach((x) => frangipani(g, x, -20, r));
    for (let i = 0; i < 16; i++) person(g, (r() - 0.5) * 60, -5 - r() * 20, r);
    troop(g, 22, -17, 0.1, -17, 10, 8, r); troop(g, 12, 6, 0.1, -19, 22, 5, r); for (let x = 1; x < 12; x += 2.5) monkey(g, x, 3.7, -24, r);
    return g;
  }
  // ป้ายที่เป็นข้อความต้องไม่ถูกรวมตาข่าย
  const bakeKeep = (src) => { const keep = src.children.filter((o) => o.userData.keep); keep.forEach((o) => src.remove(o)); const out = bake(src); keep.forEach((o) => out.add(o)); return out; };

  /* ---------------- ชุมชน ---------------- */
  const FROM = -480, TO = 610;
  // [ฝั่ง, ห่างราง, หันหน้าเข้าราง?, ความกว้างแปลง, เป็นตึกแถว?]
  const ROWS = [[1, 40, false, 7.9, true], [1, 66, true, 7.9, true], [1, 83, false, 9.4, false], [1, 103, true, 7.9, true],
    [-1, 24, false, 7.9, true], [-1, 43, true, 7.9, true], [-1, 58, false, 7.9, true], [-1, 77, true, 7.9, true], [-1, 94, true, 10.5, false]];
  const STREETS = [[1, 53], [1, 93], [-1, 33.5], [-1, 67.5]];
  const overSite = (d, o, mw, md) => PLAN.some(([, ds, oo, w, dp]) => Math.abs(d - ds) < w / 2 + mw && Math.abs(o - sideO(oo)) < dp / 2 + md);
  const atStation = (d, o) => Math.abs(d) < 62 && o > -DT && o < 50;
  const laneGap = (d) => Math.abs(((d + 1040) % 104) - 52) < 4.5 || Math.abs(d - 130) < 5;
  const LOTS = [];
  ROWS.forEach(([side, off, face, w, row], i) => {
    const r = rnd(7001 + i * 37);
    for (let d = FROM + r() * 4; d <= TO; d += w) {
      const o = sideO(side * off);
      if (laneGap(d) || atStation(d, o) || overSite(d, o, w / 2 + 2, 7) || (i === 8 && r() < 0.3)) continue;
      const k = r(), type = row ? (k < 0.9 ? "shop" : "house") : (k < 0.35 ? "stilt" : "house");
      LOTS.push({ d, off: side * off, face, type, seed: Math.floor(r() * 1e9) });
    }
  });
  const near = (s) => Math.abs(s - S) < R;
  function inZone(s, o) {
    const d = s - S, a = Math.abs(o);
    if (Math.abs(d) < 75 && o > -DT - 16 && o < 55) return true;
    if (overSite(d, o, 6, 6)) return true;
    if (d > FROM - 8 && d < TO + 8 && a > 17 && a < 112) return true;
    return FIELDS.some(([a0, a1, o0, o1, side]) => d > a0 - 4 && d < a1 + 4 && o * side > o0 - 5 && o * side < o1 + 8);
  }

  const flowerGeo = {
    stem: new THREE.BoxGeometry(0.08, 1.2, 0.08).translate(0, 0.6, 0), head: new THREE.CircleGeometry(0.42, 9).translate(0, 1.25, 0.05),
    seed: new THREE.CircleGeometry(0.18, 7).translate(0, 1.25, 0.08), leaf: new THREE.PlaneGeometry(0.7, 0.26).translate(0, 0.6, 0)
  };
  function sunflowers(g, s0, s1, cx, cy) {
    const spots = [];
    FIELDS.forEach(([a0, a1, o0, o1, side], i) => {
      const r = rnd(9100 + i);
      for (let d = a0; d < a1; d += 2.1) for (let o = o0; o < o1; o += 1.9) {
        const dd = d + r() * 0.8, oo = o + r() * 0.6, k = 0.8 + r() * 0.45, turn = (r() - 0.5) * 0.5;
        if (S + dd >= s0 && S + dd < s1) spots.push([dd, sideO(side * oo), k, turn]);
      }
    });
    if (!spots.length) return;
    const mats = { stem: L.stem, head: L.petal, seed: L.seed, leaf: L.stem }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const tf = spots.map(([d, o, k, turn]) => { const t = trackPoint(at(S + d)); return [t.x - cx - Math.sin(t.th) * o, t.z - 1.05, -(t.y - cy + Math.cos(t.th) * o), k, t.th + Math.PI + turn]; });   // หันดอกไปทางเดียวกันทั้งทุ่ง
    Object.keys(flowerGeo).forEach((name) => {
      const im = new THREE.InstancedMesh(flowerGeo[name], mats[name], tf.length);
      tf.forEach(([x, y, z, k, a], i) => { m4.compose(pos.set(x, y, z), q.setFromAxisAngle(up, a), sc.set(k, k, k)); im.setMatrixAt(i, m4); });
      im.castShadow = false; g.add(im);
    });
  }

  function chunk(g, s0, s1, cx, cy) {
    if (s1 < S - R || s0 > S + R) return;
    const own = (s) => s >= s0 && s < s1;
    PLAN.forEach(([kind, ds, o], i) => {
      const s = S + ds; if (!own(s)) return;
      const site = new THREE.Group(); SITES[kind](site, rnd(i * 97 + 23));
      kit.put(g, bakeKeep(site), at(s), sideO(o), cx, cy, trackPoint(at(s)).z - 0.85);
    });
    sunflowers(g, s0, s1, cx, cy);
    const town = new THREE.Group(), tm = trackPoint(at((s0 + s1) / 2));
    const spot = (d, o, flip) => { const t = trackPoint(at(S + d)); return group(town, t.x - cx - Math.sin(t.th) * o, t.z - tm.z, -(t.y - cy + Math.cos(t.th) * o), t.th + (o < 0 ? Math.PI : 0) + (flip ? Math.PI : 0)); };
    LOTS.forEach((lot) => {
      if (!own(S + lot.d)) return;
      const r = rnd(lot.seed), one = spot(lot.d, sideO(lot.off), !lot.face);
      ({ shop, stilt: stiltHouse, house })[lot.type](one, r);
      // ลิงบนกันสาดและหน้าร้าน (ชุกฝั่งตะวันตกและย่านศาลพระกาฬ)
      if (lot.type === "shop" && r() < (lot.off > 0 || (lot.d > 40 && lot.d < 350) ? 0.7 : 0.2)) { const n = 1 + Math.floor(r() * (lot.d > 60 && lot.d < 260 ? 6 : 3)); for (let i = 0; i < n; i++) monkey(one, -3.4 + r() * 6.8, 2.8, 4.1 + r() * 0.9, r); if (r() < 0.4) monkey(one, (r() - 0.5) * 6, 0.1, 5 + r(), r); }
    });
    // ถนน เสาไฟ สายไฟ คน รถ
    STREETS.forEach(([side, off], si) => {
      const r = rnd(Math.floor(s0) + 31 + si * 5), o = sideO(side * off);
      for (let d = FROM; d < TO; d += 8) {
        if (!own(S + d) || atStation(d, o) || overSite(d, o, 5, 3)) continue;
        const q = spot(d + 4, o, false);
        box(q, C.apron, 8.2, 0.06, 10.6, 0, -0.025, 0); box(q, C.street, 8.2, 0.08, 4.8, 0, -0.01, 0);
        if (Math.round((d - FROM) / 8) % 4 === 0) { cyl(q, M.stucco, 0.16, 7.5, 0, 0, 2.6, G.cyl8); box(q, M.black, 0.1, 0.1, 1.3, 0, 7.0, 2.6); box(q, M.glow, 0.5, 0.16, 0.3, 0, 6.4, 1.8); }
        [2.1, 2.7, 3.2].forEach((z, i) => box(q, M.black, 8.1, 0.025, 0.025, 0, 6.7 + i * 0.14, z));
        const monkeys = side > 0 || (d > 40 && d < 350);
        if (monkeys && r() < 0.35) for (let i = Math.floor(r() * 3); i >= 0; i--) monkey(q, (r() - 0.5) * 7, 6.72, 2.1, r);      // ลิงไต่สายไฟ
        const k = r();
        if (k < 0.16) person(q, (r() - 0.5) * 6, (r() - 0.5) * 3, r);
        else if (k < 0.23) moto(q, (r() - 0.5) * 6, 1.3, r);
        else if (k < 0.29) songthaew(q, 0, -0.9, r() < 0.5 ? 0 : Math.PI, r() < 0.6 ? L.songBlue : L.songRed);
        else if (k < 0.32) tuktuk(q, 0, -0.9, 0, pick([M.blue, M.red, M.green], r));
        else if (k < 0.36) cart(q, (r() - 0.5) * 4, -1.5, r);
        else if (k < 0.52 && monkeys) troop(q, 3, 0, 0.08, 0, 6, 4, r);
      }
    });
    // ซอยตัดขวาง
    for (let d = FROM; d <= TO; d++) {
      if ((((d + 1040) % 104) !== 52 && d !== 130) || !own(S + d)) continue;
      [1, -1].forEach((side) => { for (let off = side > 0 ? 22 : 20; off < 104; off += 6) { const o = sideO(side * off); if (atStation(d, o) || overSite(d, o, 4, 4)) continue; box(spot(d, o, false), C.street, d === 130 ? 7 : 4.4, 0.09, 6.2, 0, -0.01, 0); } });
    }
    // ต้นไม้แซม
    const r = rnd(Math.floor(s0) + 505);
    for (let i = 0; i < 26; i++) {
      const s = s0 + r() * (s1 - s0), d = s - S, o = sideO((r() < 0.5 ? 1 : -1) * (110 + r() * 160));
      if (!near(s) || inZone(s, o)) continue;
      const one = spot(d, o, false), k = r();
      if (k < 0.5) tree(one, 0, 0, r); else if (k < 0.8) sugarPalm(one, 0, 0, 8 + r() * 6); else banana(one, 0, 0, r);
    }
    if (town.children.length) {
      const b = bake(town); b.position.y = tm.z - 1.0; g.add(b);
      const big = new Set([...C.walls, C.plank, C.tinGray, C.tinRust, C.tinBlue, C.tinGreen, M.tile, M.leaf, M.leafD]);
      b.children.forEach((me) => { me.castShadow = big.has(me.material); });     // ของจุกจิกไม่ต้องทอดเงา
    }
  }
  // ลานหน้าสถานี (วางเพิ่มบนอาคารสถานีเดิม)
  function forecourt(g, cx, cy) { kit.put(g, bakeKeep(forecourtGroup()), S, 24, cx, cy, trackPoint(S).z + 0.9); }
  return { near, inZone, chunk, forecourt, ground: kit.ground };
}
