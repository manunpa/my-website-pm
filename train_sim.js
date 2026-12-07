/* =====================================================================
   ตัวจำลองขับรถไฟสายเหนือ กรุงเทพ–เชียงใหม่ (ข้อมูลทางจริงจาก OpenStreetMap + ความสูง SRTM)
   ฟิสิกส์:  ไม่มีการจำกัดความเร็ว — ความเร็วเกิดจากสมดุลแรงล้วน ๆ
     m·k·a = F_ฉุด − F_เบรก − F_ต้าน(Davis) − F_โค้ง(Röckl) − m·g·ความชัน
     · F_ฉุด  = min(แรงฉุดสูงสุด·n/8, กำลัง·n/8 / v) แล้วลดลงเมื่อเกินความเร็วออกแบบของมอเตอร์ (back-EMF)
     · จำกัดด้วยแรงยึดเกาะล้อ-ราง μ(v) (Curtius–Kniffler) × น้ำหนักบนล้อขับ — ฝนตก μ ลดลง → ล้อฟรี/ล้อล็อก
     · เบรกลมมีเวลาหน่วง (ลมต้องวิ่งไปตลอดขบวน), เบรกไฟฟ้า/คืนพลังงานสำหรับรถไฟฟ้า
     · โค้ง: แรงเหวี่ยงที่ไม่ถูกชดเชย a = v²/R − g·(ยกโค้ง) ถ้าเกินขีดพลิกคว่ำ g·(G/2)/h_cg นานพอ → ตกราง
   ===================================================================== */
import { requireLogin } from "./firebase-guard.js?v=20261208-cutoff";
// เลือกสายจาก ?line= : north = สายเหนือ กรุงเทพ–เชียงใหม่ · arl = สายสนามบิน กรุงเทพ–อุรุพงษ์–ทางยกระดับ–สุวรรณภูมิ
const QS = new URLSearchParams(location.search);
const LINE_ID = QS.get("line") === "arl" ? "arl" : "north";
const LINES = {
  north: { name: "สายเหนือ กรุงเทพ–เชียงใหม่", data: "./train_line_north.js?v=20261130-6", bld: "./bkk_bld_north.js?v=20261127-1", train: "loco" },
  arl: { name: "สายสนามบิน กรุงเทพ–อุรุพงษ์–สุวรรณภูมิ", data: "./train_line_arl.js?v=20261130-2", bld: "./bkk_bld_arl.js?v=20261127-1", train: "emu" }
};
const { makeTraffic } = await import("./train_traffic.js?v=20261201-2");
const TTN = LINE_ID === "north" ? (await import("./train_tt_north.js?v=20261201-1")).TT : null;
const { LINE } = await import(LINES[LINE_ID].data);
const LOP = LINE_ID === "north" ? (await import("./train_lop.js?v=20261201-1")).LOP : null;   // ทางคู่ยกระดับเลี่ยงเมืองลพบุรี (เลือกได้)

const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const G = 9.81, KMH = 3.6;

/* ---------------- ถอดข้อมูลเส้นทาง ---------------- */
const STEP = LINE.step;
let N = LINE.n;   // N / TOTAL / อาร์เรย์แนวทาง เปลี่ยนได้เมื่อสลับเส้นทางลพบุรี
let LAT = new Float64Array(N), LON = new Float64Array(N), Z = new Float32Array(N), GZ = new Float32Array(N);
{ let a = 0, b = 0, c = 0; for (let i = 0; i < N; i++) { a += LINE.lat[i]; b += LINE.lon[i]; c += LINE.z[i]; LAT[i] = a / (LINE.q || 1e5); LON[i] = b / (LINE.q || 1e5); Z[i] = c / 10; } }
{ let g = 0; for (let i = 0; i < N; i++) { if (LINE.g) { g += LINE.g[i]; GZ[i] = g / 10; } else GZ[i] = Z[i]; } }   // ระดับพื้นดิน (ต่างจากราง = ทางยกระดับ/ใต้ดิน)
let TOTAL = (N - 1) * STEP;
/* ---------------- ทางยกระดับสายเหนือ: สามเสน → กรุงเทพอภิวัฒน์ (ชั้น 2) → ก่อนรังสิต ----------------
   เริ่มไต่ขึ้นหลังพ้นชานชาลาสามเสน สูง 12 ม. จากพื้น (ชันสุด ~0.9%) และลงถึงพื้นก่อนชานชาลารังสิต
   Z = ระดับราง (บวกความสูง) · GZ = พื้นดินเดิม · ธง 4 = ทางยกระดับ (ล้างธงสะพาน/อุโมงค์เดิมในช่วงนี้) */
const VIA_H = 12;
let VIA = null;
if (LINE_ID === "north") {
  const at = (n) => LINE.st.find((st) => st.n === n);
  const a = at("สามเสน").s + 150, d = at("รังสิต").s - 310;
  VIA = { up0: a, up1: a + 2000, dn0: d - 1600, dn1: d };
  const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  for (let i = Math.ceil(VIA.up0 / STEP); i * STEP < VIA.dn1; i++) {
    const s = i * STEP, h = VIA_H * sm((s - VIA.up0) / (VIA.up1 - VIA.up0)) * (1 - sm((s - VIA.dn0) / (VIA.dn1 - VIA.dn0)));
    Z[i] += h; LINE.f[i] = h >= 4.5 ? 4 : 0;
  }
  const old = at("ชุมทางบางซื่อ"); if (old) old.gone = true;   // สถานีเดิมปิดแล้ว ขบวนขึ้นทางยกระดับเข้าอภิวัฒน์
}
// หัวลำโพง: ข้อมูล OSM ติดป้าย "อุโมงค์" ตรงช่วงหลังคาสถานีปลายราง (ไม่ใช่อุโมงค์จริง) → เคยทำให้ท้ายขบวนยาวจมดิน/อยู่ในท่ออุโมงค์ตอนเริ่มเกม
if (LINE.st[0] && LINE.st[0].n === "กรุงเทพ") for (let i = 0; i * STEP < 300 && (LINE.f[i] & 1); i++) LINE.f[i] &= ~1;
// สายสนามบิน ทางลาดอุรุพงษ์ → พญาไท (แนวสมมติ): ทางลาดตรงกับทางยกระดับขนานกันแต่ห่างกัน ~11.5 ม.
// ข้อมูลเดิมหักเบี่ยงทั้งหมดภายใน 50 ม. ก่อนเข้าพญาไท (โค้งกลับ R ~210 ม. ดูอันตราย)
// → กระจายการเบี่ยงไปตลอดทางลาด กม. 2.75–3.55 ด้วยโค้งตัว S เรียบ (smootherstep) รัศมีเล็กสุด ~8 กม. · สถานี/ระดับรางไม่เปลี่ยน
if (LINE.id === "arl") easeJog(2750, 3550);
function easeJog(sA, sB) {
  const ia = Math.round(sA / STEP), ib = Math.round(sB / STEP), n = ib - ia;
  // เส้นตรงก่อนช่วง (ต่อออกไปข้างหน้า) และเส้นตรงหลังช่วง (ต่อย้อนกลับ) — ระยะต่อจุดเท่ากับข้อมูลจริง
  const uLat = (LAT[ia] - LAT[ia - 4]) / 4, uLon = (LON[ia] - LON[ia - 4]) / 4;
  const vLat = (LAT[ib + 8] - LAT[ib]) / 8, vLon = (LON[ib + 8] - LON[ib]) / 8;
  const aLat = LAT[ia], aLon = LON[ia], bLat = LAT[ib], bLon = LON[ib];
  for (let k = 1; k < n; k++) {
    const t = k / n, w = t * t * t * (t * (t * 6 - 15) + 10);   // smootherstep: ความโค้งเริ่ม/จบที่ 0 ต่อกับทางตรงเนียน
    LAT[ia + k] = (aLat + uLat * k) * (1 - w) + (bLat - vLat * (n - k)) * w;
    LON[ia + k] = (aLon + uLon * k) * (1 - w) + (bLon - vLon * (n - k)) * w;
  }
  for (let i = ia - 1; i <= ib + 1; i++) LINE.r[i] = 0;   // ช่วงนี้กลายเป็นเกือบตรง (R > 4 กม.) → ฟิสิกส์คิดเป็นทางตรง
}
let K, CA;   // ความโค้ง + ยกโค้ง (คำนวณใน buildCurves)
const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
const geo = {
  total: TOTAL,
  stations: LINE.st.map((st) => Object.assign({}, st, { s: Math.min(st.s, TOTAL - 120) })),   // ปลายทางเชียงใหม่อยู่ที่ปลายราง
  at(s) {   // Catmull-Rom → ทางโค้งเรียบไม่หักเป็นเหลี่ยม
    s = clamp(s, 0, TOTAL); const x = s / STEP; const i = Math.min(N - 2, Math.floor(x)), t = x - i;
    const i0 = Math.max(0, i - 1), i3 = Math.min(N - 1, i + 2);
    return { lat: cr(LAT[i0], LAT[i], LAT[i + 1], LAT[i3], t), lon: cr(LON[i0], LON[i], LON[i + 1], LON[i3], t), z: cr(Z[i0], Z[i], Z[i + 1], Z[i3], t) };
  },
  z(s) { s = clamp(s, 0, TOTAL); const x = s / STEP, i = Math.min(N - 2, Math.floor(x)), t = x - i; return Z[i] + (Z[i + 1] - Z[i]) * t + geo.lift(s); },
  // สะพานแยกขึ้นชั้น 3 ของสถานีกลางกรุงเทพอภิวัฒน์ (สูงกว่าชั้น 2 อีก 10.6 ม.): แยกออกจากทางยกระดับเดิม ใช้เฉพาะรถความเร็วสูง
  // fly(s): h = สูงกว่าทางชั้น 2 · w = เบี่ยงออกด้านข้าง (กลับเข้าแนวเมื่อถึงตัวอาคาร) · lift(s) = ระดับที่ขบวนเราบวกเพิ่ม (at() ยังเป็นชั้น 2)
  fly(s) {
    if (geo.aphS === undefined) return { h: 0, w: 0 };
    const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, d = s - geo.aphS, x = d < 0 ? d + 2012 : 1790 - d;
    if (x <= 0) return { h: 0, w: 0 };
    return { h: 10.6 * sm(x / (d < 0 ? 1482 : 1260)), w: 16 * sm(x / 450) * sm((Math.abs(d) - 298) / 260) };
  },
  hsrUp: false, aphS: LINE_ID === "north" ? (LINE.st.find((st) => st.n === "กรุงเทพอภิวัฒน์") || {}).s : undefined,
  lift(s) { return geo.hsrUp ? geo.fly(s).h : 0; },
  ground(s) { s = clamp(s, 0, TOTAL); const x = s / STEP, i = Math.min(N - 2, Math.floor(x)), t = x - i; return GZ[i] + (GZ[i + 1] - GZ[i]) * t; },
  flag(s) { return LINE.f[clamp(Math.round(s / STEP), 0, N - 1)]; },
  // ความโค้ง (1/R) แบบต่อเนื่อง: ประมาณค่าเชิงเส้นระหว่างจุด แล้วเฉลี่ยช่วง ±30 ม. → ไม่กระตุกเป็นขั้นทุก 50 ม.
  curv(s) { const x = clamp(s, 0, TOTAL) / STEP, i = Math.min(N - 2, Math.floor(x)), t = x - i, Ka = geo.hsrUp && HK ? HK.cur.K : K; return Ka[i] + (Ka[i + 1] - Ka[i]) * t; },
  curvS(s) { return (geo.curv(s - 30) + 2 * geo.curv(s - 15) + 3 * geo.curv(s) + 2 * geo.curv(s + 15) + geo.curv(s + 30)) / 9; },
  radius(s) { const k = geo.curvS(s); return Math.abs(k) < 1 / (geo.hsrUp ? 12000 : 4000) ? 0 : Math.round(Math.sign(k) * Math.max(150, 1 / Math.abs(k))); },
  // ยกโค้งที่จุด s (ม./วินาที², มีเครื่องหมายตามทิศโค้ง: + = โค้งซ้าย ยกรางขวา) — ใช้ทั้งฟิสิกส์ รางในฉาก 3 มิติ และการเอียงตัวรถ
  cant(s) { const x = clamp(s, 0, TOTAL) / STEP, i = Math.min(N - 2, Math.floor(x)), t = x - i, Ca = geo.hsrUp && HK ? HK.cur.CA : CA; return Ca[i] + (Ca[i + 1] - Ca[i]) * t; },
  // แนวทางความเร็วสูงแยก (เฉพาะรถความเร็วสูงเมื่อเปิดตัวเลือก): ตำแหน่ง lat/lon ที่ระยะ s (ระยะวัดตามแนวทางเดิม) · d = ห่างจากทางเดิม (ม.)
  hsrLL(s) {
    if (!(geo.hsrUp && HK && HK.cur === HK.al)) return null;
    s = clamp(s, 0, TOTAL); const x = s / STEP, i = Math.min(N - 2, Math.floor(x)), t = x - i, A = HK.al, i0 = Math.max(0, i - 1), i3 = Math.min(N - 1, i + 2);
    return { lat: cr(A.lat[i0], A.lat[i], A.lat[i + 1], A.lat[i3], t), lon: cr(A.lon[i0], A.lon[i], A.lon[i + 1], A.lon[i3], t), d: A.off[i] + (A.off[i + 1] - A.off[i]) * t };
  },
  // มุมเอียงหน้าตัดราง (เรเดียน): + = รางขวาสูงกว่ารางซ้าย (มองตามทิศ s เพิ่ม)
  bank(s) { return Math.asin(clamp(geo.cant(s) / G, -0.2, 0.2)); }
};
const COMFORT = 0.65;  // ม./วินาที² แรงเหวี่ยงเหลือที่ผู้โดยสารยังสบาย
/* ---------------- ยกโค้ง (cant / superelevation) ทุกโค้งในแผนที่ ----------------
   ออกแบบแบบทางรถไฟจริง: ยกรางนอกโค้งให้ "รับตัวรถ" ที่ความเร็วของสาย (สายเหนือ 120 / สนามบิน 160 กม./ชม.)
   · ยกโค้งสมดุล = v²/R แต่ไม่เกินค่าสูงสุดของราง: ทางเมตร ~100 มม. บนราง 1.067 ม. · ทางมาตรฐาน ~150 มม. บนราง 1.5 ม.
   · โค้งแคบที่วิ่งความเร็วสายไม่ได้: คิดจากความเร็วที่โค้งนั้นรับได้ แล้วใช้ยกโค้งสูงสุด
   · ช่วงเปลี่ยน (transition): ค่อย ๆ ยกขึ้นก่อนเข้าโค้ง/ลดลงหลังออกโค้ง ราว 120–150 ม. ไม่ยกพรวดเดียว */
const V_LINE = (LINE.id === "arl" ? 160 : 120) / KMH;
const CANT_MAX = LINE.id === "arl" ? G * 0.15 / 1.5 : G * 0.10 / 1.067;   // ม./วินาที² ≈ g × ยกราง / ระยะห่างราง
const CANT_RAMP = 60;   // ม. ครึ่งความยาวช่วงเปลี่ยน
function cantArr(Kx, vLine, cantMax, comfort) {
  const out = new Float32Array(N), raw = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const k = Math.abs(Kx[i]); if (!k) continue;
    const v = Math.min(vLine, Math.sqrt((cantMax + comfort) / k));
    raw[i] = Math.sign(Kx[i]) * Math.min(cantMax, v * v * k);
  }
  const w = Math.max(1, Math.round(CANT_RAMP / STEP)), pre = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) pre[i + 1] = pre[i] + raw[i];
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - w), b = Math.min(N - 1, i + w); out[i] = (pre[b + 1] - pre[a]) / (b - a + 1); }
  return out;
}
function buildCurves() {
  K = new Float32Array(N); for (let i = 0; i < N; i++) { const r = LINE.r[i]; K[i] = r ? Math.sign(r) / Math.max(150, Math.abs(r)) : 0; }
  CA = cantArr(K, V_LINE, CANT_MAX, COMFORT);
  HK = null;   // รถความเร็วสูง: คำนวณใหม่เมื่อใช้ (buildHsr)
}
/* ---------------- รถไฟความเร็วสูง: เกณฑ์โค้งของตัวเอง + เอียงตัวรถ + แนวทางแยก ----------------
   1) ยกโค้งแบบรางมาตรฐาน 180 มม./1.435 ม. + ยอมให้แรงเหวี่ยงค้างได้ 0.85 ม./วินาที² (รถทั่วไป 0.65)
   2) ระบบเอียงตัวรถ (เลือกได้): ผู้โดยสารไม่รู้สึกแรงเหวี่ยงเพิ่มอีก 0.45 ม./วินาที² — ขีดพลิกคว่ำเท่าเดิม
   3) แนวทางความเร็วสูงแยก (เลือกได้): ทอดแนวใหม่ให้ตรงขึ้นด้วยการเกลี่ยตำแหน่งแนวเดิม (เฉพาะช่วงที่ไม่ผ่านสถานีหลัก/เมือง/อยุธยา/ลพบุรี)
      ไม่เกิน 500 ม. จากทางเดิม · ระยะ s ยังวัดตามทางเดิม (แนวใหม่สั้นกว่าเล็กน้อย) */
const CANT_MAX_H = G * 0.18 / 1.5, COMFORT_H = 0.85, TILT_ADD = 0.45, V_LINE_H = 300 / KMH;
let hsrAlign = true, hsrTilt = false, HK = null;
function buildHsr() {
  HK = null;
  if (LINE_ID !== "north") return;
  const std = { K, CA: cantArr(K, V_LINE_H, CANT_MAX_H, COMFORT_H) };
  HK = { std, al: null, cur: std };
  const rs = geo.stations.find((st) => st.n === "รังสิต"), ay = geo.stations.find((st) => st.n === "อยุธยา");
  const mains = geo.stations.filter((st) => st.m && !st.skip);
  const lopA = LOP ? LOP.iA - 60 : -1, lopB = LOP ? LOP.iA + (lopOn ? LOP.lat.length - 1 : LOP.iB - LOP.iA) + 60 : -1;
  const ok = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const s = i * STEP;
    ok[i] = (!rs || s > rs.s + 400) && !(ay && Math.abs(s - ay.s) < 1700) && !(i >= lopA && i <= lopB) && !mains.some((st) => Math.abs(st.s - s) < 900) ? 1 : 0;
  }
  const kx = Math.cos(16 * Math.PI / 180) * 111320, la0 = LAT[0], lo0 = LON[0];
  const X = new Float64Array(N), Y = new Float64Array(N);
  for (let i = 0; i < N; i++) { X[i] = (LON[i] - lo0) * kx; Y[i] = (LAT[i] - la0) * 110574; }
  const PX = Float64Array.from(X), PY = Float64Array.from(Y), OFF = new Float32Array(N), inRun = new Uint8Array(N);
  const SIG = 40, TAPER = 3000, MAXO = 500, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const kern = []; for (let j = -3 * SIG; j <= 3 * SIG; j++) kern.push([j, Math.exp(-j * j / (2 * SIG * SIG))]);
  for (let a = -1, i = 0; i <= N; i++) {
    if (i < N && ok[i]) { if (a < 0) a = i; continue; }
    if (a < 0) continue;
    const b = i - 1; const lo = a; a = -1;
    if ((b - lo) * STEP < 2400) continue;
    for (let q = lo; q <= b; q++) {
      let sx = 0, sy = 0, w = 0;
      for (const [j, kw] of kern) {
        const m = q + j;
        if (m >= lo && m <= b) { sx += X[m] * kw; sy += Y[m] * kw; w += kw; }
        else { const e = m < lo ? lo : b, mm = 2 * e - m; if (mm < lo || mm > b) continue; sx += (2 * X[e] - X[mm]) * kw; sy += (2 * Y[e] - Y[mm]) * kw; w += kw; }   // สะท้อนผ่านจุดปลาย → ปลายอยู่กับที่
      }
      const t = smooth((q - lo) * STEP / TAPER) * smooth((b - q) * STEP / TAPER);
      let dx = (sx / w - X[q]) * t, dy = (sy / w - Y[q]) * t; const d = Math.hypot(dx, dy);
      if (d > MAXO) { dx *= MAXO / d; dy *= MAXO / d; }
      PX[q] = X[q] + dx; PY[q] = Y[q] + dy; OFF[q] = Math.hypot(dx, dy); inRun[q] = 1;
    }
  }
  const curvOf = (px, py, i) => {
    if (i < 1 || i > N - 2) return 0;
    const h1 = Math.atan2(py[i] - py[i - 1], px[i] - px[i - 1]); let d = Math.atan2(py[i + 1] - py[i], px[i + 1] - px[i]) - h1;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    return d / ((Math.hypot(px[i + 1] - px[i], py[i + 1] - py[i]) + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1])) / 2);
  };
  // ความโค้งใหม่ = ความโค้งเดิม + (ความโค้งเชิงเรขาคณิตของแนวใหม่ − ของแนวเดิม) → ตัดสัญญาณรบกวนจากการสุ่มทุก 50 ม.
  const Kn = new Float32Array(N);
  for (let i = 0; i < N; i++) Kn[i] = inRun[i] ? K[i] + curvOf(PX, PY, i) - curvOf(X, Y, i) : K[i];
  const Kh = new Float32Array(N);
  for (let i = 0; i < N; i++) { const k = inRun[i] ? (Kn[Math.max(0, i - 1)] + 2 * Kn[i] + Kn[Math.min(N - 1, i + 1)]) / 4 : Kn[i]; Kh[i] = Math.sign(k) * Math.min(Math.abs(k), 1 / 150); }
  const lat = new Float64Array(N), lon = new Float64Array(N);
  for (let i = 0; i < N; i++) { lat[i] = la0 + PY[i] / 110574; lon[i] = lo0 + PX[i] / kx; }
  HK.al = { K: Kh, CA: cantArr(Kh, V_LINE_H, CANT_MAX_H, COMFORT_H), lat, lon, off: OFF };
  HK.cur = hsrAlign ? HK.al : HK.std;
}
function selectHsr() { if (!HK) buildHsr(); if (HK) HK.cur = hsrAlign && HK.al ? HK.al : HK.std; }
const comfortNow = () => (S.tr && S.tr.kind === "hsr" ? COMFORT_H + (hsrTilt ? TILT_ADD : 0) : COMFORT);
buildCurves();
// ยกโค้งที่ช่วยรถในโค้งรัศมี R ณ จุด s (ไม่ติดลบ: ช่วงต่อโค้งกลับทิศไม่นับเป็นตัวช่วย)
const cantFor = (R, s) => (R ? Math.max(0, geo.cant(s) * Math.sign(R)) : 0);

/* ---------------- ลพบุรี: เส้นเดิมเข้าตัวเมือง ↔ ทางคู่ยกระดับเลี่ยงเมือง ----------------
   สองเส้นแยกกันหลังชุมทางบ้านกลับ และบรรจบกันหลังชุมทางโคกกะเทียม · เส้นเลี่ยงเมืองยาวกว่า → กม. หลังจุดบรรจบเลื่อนไป
   เส้นเลี่ยงเมือง: ไม่ผ่านบ้านป่าหวาย/ท่าแค และใช้สถานีลพบุรี 2 แทนสถานีลพบุรีเดิม (ลำดับสถานีคงเดิม ตารางเดินรถจึงใช้ต่อได้)
   ระดับรางช่วงยกระดับเป็นค่าประมาณ (สูง 12 ม. จากพื้น) */
const BASE = { LAT, LON, Z, GZ, f: Uint8Array.from(LINE.f), r: Int32Array.from(LINE.r), st: geo.stations.map((st) => ({ s: st.s, n: st.n, e: st.e, gone: st.gone })) };
let lopOn = false;
const lopEnd = (on) => (LOP.iA + (on ? LOP.lat.length - 1 : LOP.iB - LOP.iA)) * STEP;   // จุดบรรจบปลายด้านเหนือของเส้นที่เลือก
function setLopData(on) {
  const m = LOP.lat.length, { iA, iB } = LOP;
  const splice = (base, mid) => { if (!on) return base; const out = new base.constructor(iA + m + (base.length - 1 - iB)); out.set(base.subarray(0, iA)); out.set(mid, iA); out.set(base.subarray(iB + 1), iA + m); return out; };
  const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const h = Array.from({ length: m }, (_, k) => 12 * sm((k - LOP.b0 + 30) / 30) * (1 - sm((k - LOP.b1) / 30)));
  const gnd = h.map((_, k) => BASE.GZ[iA] + (BASE.GZ[iB] - BASE.GZ[iA]) * k / (m - 1));
  LAT = splice(BASE.LAT, LOP.lat.map((v) => v / 1e6)); LON = splice(BASE.LON, LOP.lon.map((v) => v / 1e6));
  GZ = splice(BASE.GZ, gnd); Z = splice(BASE.Z, gnd.map((g, k) => g + h[k]));
  LINE.f = splice(BASE.f, h.map((v) => (v >= 4.5 ? 4 : 0))); LINE.r = splice(BASE.r, LOP.r);
  N = LAT.length; TOTAL = (N - 1) * STEP; geo.total = TOTAL; geo.shift = on ? lopEnd(true) - lopEnd(false) : 0;
  buildCurves();
  const lop = BASE.st.findIndex((st) => st.n === "ลพบุรี"), sLop = (iA + LOP.lop) * STEP, sKK = (iA + LOP.kk) * STEP;
  geo.stations.forEach((st, i) => {
    const b = BASE.st[i];
    Object.assign(st, { s: b.s, n: b.n, e: b.e, gone: b.gone, skip: false, rural: false });
    if (!on || b.s <= iA * STEP) return;
    if (b.s >= iB * STEP) { st.s = b.s + geo.shift; return; }
    if (i === lop) Object.assign(st, { s: sLop, n: "ลพบุรี 2", e: "Lop Buri 2", rural: true });
    else if (b.n === "ชุมทางโคกกะเทียม") st.s = sKK;
    else {   // สถานีที่เส้นเลี่ยงเมืองไม่ผ่าน: เก็บไว้ในรายการ (เรียงตามระยะ) แต่ไม่แสดง ไม่จอด
      const sL = BASE.st[lop].s, [a0, a1, c0, c1] = b.s < sL ? [iA * STEP, sL, iA * STEP, sLop] : [sL, iB * STEP, sLop, sKK];
      Object.assign(st, { s: c0 + (c1 - c0) * (b.s - a0) / (a1 - a0), gone: true, skip: true });
    }
  });
  lopOn = on;
}

/* ---------------- ชนิดรถไฟ (ค่าประมาณตามประเภท) ---------------- */
function consist(list) { let acc = 0; return list.map((c) => { const o = Object.assign({}, c, { off: acc + c.len / 2 }); acc += c.len + 0.8; return o; }); }
// ปรับจำนวนตู้ได้: มวล แรงต้าน กำลัง (สำหรับรถที่มีมอเตอร์กระจายทุกคัน) คำนวณใหม่ตามจำนวนตู้
const CARS = { loco: 12, lux: 7, dmu: 3, emu: 6, emuModern: 6, hsr: 10, hsr350: 8 };
// ลายรถไฟความเร็วสูง: "classic" = ลายเดิม (ค่าเริ่มต้น) · ลายใหม่เป็นตัวเลือกเพิ่ม ไม่ได้แทนของเดิม
const HSR_STYLES = {
  classic: { name: "ดั้งเดิม", note: "ขาว แถบเขียว–ทอง จมูก 11 ม." },
  gold: { name: "ราชพฤกษ์", note: "ขาวงาช้าง แถบเหลืองทองตัดน้ำเงิน จมูกยาว 13 ม. เรียวแหลม" },
  night: { name: "ราตรี", note: "กรมท่าเข้ม เส้นทองบาง ๆ โค้งรอบกระจก จมูกสั้น 10 ม. ทรงดุดัน" },
  sea: { name: "อันดามัน", note: "ขาว คลื่นฟ้าครามไล่สีพาดตลอดขบวน จมูก 12 ม." },
  swan: { name: "หงส์ทอง", note: "ขาวมุก หลังคาทองแชมเปญ ปีกทองบนจมูก เส้นแดงชาด จมูกปากเป็ดยาว 15 ม. แบนต่ำ" },
  emerald: { name: "มรกต", note: "เขียวมรกตเมทัลลิก ท้องเงิน หัวลูกศรเงิน จมูกลิ่มสั้น 9 ม. ทรงดุดัน" }
};
let hsrStyle = "classic";
let locoStyle = "std";   // หัวรถจักรของขบวนรถจักร ("std" = แบบเดิม)
const { createAirport } = await import("./train_airport.js?v=20261201-2");
const { createSuvarnabhumi } = await import("./train_suvarnabhumi.js?v=20261202-5");
const { createAyutthaya } = await import("./train_ayutthaya.js?v=20261202-2");
const { createLopburi, SHOPS_LOPBURI } = await import("./train_lopburi.js?v=20261202-1");
let coachStyle = "std";   // ตู้โดยสารที่หัวรถจักรลาก
const { LOCO_MODELS, COACH_MODELS, createLocoBuilder } = await import("./train_loco.js?v=20261201-4");
const CAR_RANGE = { loco: [1, 20, "ตู้โดยสาร"], lux: [2, 14, "ตู้"], dmu: [2, 6, "คัน"], emu: [3, 16, "คัน"], emuModern: [3, 16, "คัน"], hsr: [4, 16, "คัน"], hsr350: [4, 16, "คัน"] };
const fmtN = (x) => Math.round(x).toLocaleString("en-US");
function makeTrain(k, n) {
  let t, list;
  if (k === "loco") {
    list = [{ type: "loco", len: 20, style: locoStyle === "std" ? undefined : locoStyle }].concat(Array.from({ length: n }, (_, i) => ({ type: "coach", len: 20.5, style: coachStyle === "std" ? undefined : coachStyle, variant: coachStyle === "crrc" && n > 2 && i === Math.floor(n / 2) ? "dining" : undefined })));
    const mt = 90 + 44.25 * n;
    t = { name: `รถจักรดีเซล + ตู้โดยสาร ${n} คัน`, sub: `ขบวนรถเร็ว/ด่วน · ${fmtN(mt)} ตัน · 2,400 kW`, kind: "diesel",
      mass: mt * 1e3, power: 2000e3, fmax: 380e3, adhMass: 88e3, vDesign: 120 / KMH, rot: 1.06, hcg: 1.8,
      A: mt * 12, B: mt * 0.35, bServ: 0.85, bEmer: 1.25, airLag: 1.6 + n * 0.13, dyn: 0, regen: false, tracLag: 2.5,
      stopMin: 1, dwell: 60, eye: 3.7, dial: 160 };
  } else if (k === "lux") {
    // ขบวนหรู: หัวจักรดีเซลทรงลู่ลม + ตู้นอน ตู้เสบียงกลางขบวน ตู้ชมวิวระเบียงเปิดท้ายขบวน (ตู้หนักกว่าปกติ ที่นั่งน้อย ห้องกว้าง)
    const mid = Math.floor(n / 2);
    list = [{ type: "locoLux", len: 21 }].concat(Array.from({ length: n }, (_, i) => ({ type: "coachLux", len: 22, variant: i === n - 1 ? "obs" : i === mid && n > 2 ? "dining" : "sleeper" })));
    const mt = 96 + 52 * n;
    t = { name: `ขบวนหรู "ไหมไทย" ${n} ตู้`, sub: `หัวจักรหรู + ตู้นอน · ตู้เสบียง · ตู้ชมวิว · ${fmtN(mt)} ตัน · 2,600 kW`, kind: "diesel",
      mass: mt * 1e3, power: 2200e3, fmax: 400e3, adhMass: 96e3, vDesign: 130 / KMH, rot: 1.06, hcg: 1.85,
      A: mt * 11.5, B: mt * 0.33, bServ: 0.85, bEmer: 1.25, airLag: 1.6 + n * 0.14, dyn: 0, regen: false, tracLag: 2.2,
      stopMin: 2, dwell: 120, eye: 3.6, dial: 160 };
  } else if (k === "dmu") {
    list = Array.from({ length: n }, (_, i) => ({ type: "dmu", len: 20.5, cab: i === 0 ? 1 : 0, cabRear: i === n - 1 ? 1 : 0 }));
    const mt = 45 * n;
    t = { name: `รถดีเซลราง ${n} คัน`, sub: `ขบวนท้องถิ่น/ชานเมือง · ${fmtN(mt)} ตัน · ${fmtN(330 * n)} kW`, kind: "dmu",
      mass: mt * 1e3, power: 267e3 * n, fmax: 36.7e3 * n, adhMass: mt * 1e3 * 0.52, vDesign: 120 / KMH, rot: 1.07, hcg: 1.7,
      A: mt * 13, B: mt * 0.4, bServ: 1.0, bEmer: 1.35, airLag: 1.1 + n * 0.1, dyn: 0, regen: false, tracLag: 1.8,
      stopMin: 0, dwell: 30, eye: 3.1, dial: 160 };
  } else if (k === "emu" || k === "emuModern") {
    const modern = k === "emuModern";
    list = Array.from({ length: n }, (_, i) => ({ type: modern ? "emuModern" : "emu", len: 20, cab: i === 0 ? 1 : 0, cabRear: i === n - 1 ? 1 : 0, panto: i % 3 === 1 ? 1 : 0 }));
    const mt = 45 * n;
    t = { name: modern ? `รถไฟฟ้า EMU Modern ${n} คัน` : `รถไฟฟ้า ${n} คัน (EMU)`, sub: `ขบวนด่วนพิเศษไฟฟ้า · ${fmtN(mt)} ตัน · ${fmtN(600 * n)} kW · เบรกคืนพลังงาน`, kind: "emu",
      mass: mt * 1e3, power: 600e3 * n, fmax: 43.3e3 * n, adhMass: mt * 1e3 * 0.67, vDesign: 160 / KMH, rot: 1.08, hcg: 1.6,
      A: mt * 11, B: mt * 0.3, bServ: 1.0, bEmer: 1.35, airLag: 0.8 + n * 0.035, dyn: 500e3 * n, regen: true, tracLag: 0.4,
      stopMin: 1, dwell: 40, eye: 3.1, dial: 200, electric: true };
  } else if (k === "hsr350") {
    // รถไฟความเร็วสูงรุ่นแรงสูง (ลายเงิน–ปีกแดง): กำลัง 1,250 kW/คัน มอเตอร์ออกแบบที่ 350 กม./ชม. จมูกลู่ลมกว่า
    list = [{ type: "hsrNose", len: 27, style: "silverwing" }].concat(Array.from({ length: n - 2 }, (_, i) => ({ type: "hsr", len: 25, panto: i % 3 === 2 ? 1 : 0, style: "silverwing" }))).concat([{ type: "hsrNose", len: 27, flip: 1, style: "silverwing" }]);
    const mt = 52 * n;
    t = { name: `รถไฟความเร็วสูง 350 ปีกแดง ${n} คัน`, sub: `เร็วสูงสุด 300+ กม./ชม. · ${fmtN(mt)} ตัน · ${fmtN(1250 * n)} kW`, kind: "hsr",
      mass: mt * 1e3, power: 1250e3 * n, fmax: 40e3 * n, adhMass: mt * 1e3 * 0.5, vDesign: 350 / KMH, rot: 1.05, hcg: 1.45,
      A: mt * 8, B: mt * 0.18, bServ: 0.95, bEmer: 1.35, airLag: 0.6 + n * 0.03, dyn: 1100e3 * n, regen: true, tracLag: 0.35,
      stopMin: 2, dwell: 60, eye: 3.2, dial: 400, electric: true, aero: [1.6, 0.0085] };
  } else {
    list = [{ type: "hsrNose", len: 27, style: hsrStyle }].concat(Array.from({ length: n - 2 }, (_, i) => ({ type: "hsr", len: 25, panto: i % 3 === 2 ? 1 : 0, style: hsrStyle }))).concat([{ type: "hsrNose", len: 27, flip: 1, style: hsrStyle }]);
    const mt = 49 * n;
    t = { name: `รถไฟความเร็วสูง ${n} คัน`, sub: `จอดสถานีหลัก 12 แห่ง · ${fmtN(mt)} ตัน · ${fmtN(960 * n)} kW`, kind: "hsr",
      mass: mt * 1e3, power: 960e3 * n, fmax: 30e3 * n, adhMass: mt * 1e3 * 0.53, vDesign: 250 / KMH, rot: 1.05, hcg: 1.5,
      A: mt * 9, B: mt * 0.2, bServ: 0.9, bEmer: 1.3, airLag: 0.6 + n * 0.03, dyn: 800e3 * n, regen: true, tracLag: 0.4,
      stopMin: 2, dwell: 60, eye: 3.2, dial: 320, electric: true };
  }
  t.cars = consist(list); t.n = n;
  const last = t.cars[t.cars.length - 1]; t.length = last.off + last.len / 2;
  // แรงต้านอากาศ C = ½ρ(Cd·A หน้า + แรงเสียดผิวตามความยาว)
  const front = { diesel: 6.0, dmu: 3.0, emu: 3.5, hsr: 2.4 }[t.kind], skin = { diesel: 0.0095, dmu: 0.0095, emu: 0.0105, hsr: 0.012 }[t.kind];
  t.C = front + skin * t.length * 1.0;
  if (t.aero) t.C = t.aero[0] + t.aero[1] * t.length;   // จมูกยาวลู่ลมกว่า → แรงต้านอากาศต่ำกว่า
  return t;
}
const TRAINS = {};
Object.keys(CARS).forEach((k) => { TRAINS[k] = makeTrain(k, CARS[k]); });

/* ---------------- สถานะ ---------------- */
const S = {
  type: LINES[LINE_ID].train, tr: null, s: 0, v: 0, a: 0, lever: 0, emer: false, trac: 0, brk: 0, fT: 0, fB: 0, fR: 0, fG: 0, fC: 0,
  slip: 0, slide: 0, sand: false, sandT: 0, slipT: 0, au: 0, auT: 0, derailed: null, t: 0, energy: 0, regenE: 0, fuel: 0,
  from: 0, to: 0, stops: [], stopIdx: 0, dwell: 0, atStation: null, results: [], warp: 1, ato: false, done: false,
  plat: 0, klPlat: 0, stopMode: "type", wx: "clear", tod: "day", todAuto: false, sound: true, maxV: 0, clock0: 0,
  dir: 1   // ทิศที่วิ่ง: +1 = ออกจากกรุงเทพ (กม. เพิ่ม) · −1 = ขากลับเข้ากรุงเทพ (กม. ลด) — ตัดสินจากต้นทาง/ปลายทางที่เลือก
};
// S.s = ตำแหน่งหัวขบวนบนแนวทาง (กม. จริง) · ขากลับรถวิ่งไปทาง s น้อย ตัวรถอยู่ฝั่ง s มาก
const ahead = (s) => S.dir * (s - S.s);          // ระยะจากหัวขบวนไปถึงจุด s ตามทิศที่วิ่ง (ติดลบ = อยู่ข้างหลังแล้ว)
const sAhead = (d) => S.s + S.dir * d;           // จุดที่อยู่ข้างหน้า d เมตร
const sBounds = (tr = TRAINS[S.type]) => (S.dir > 0 ? [tr.length, TOTAL] : [0, TOTAL - tr.length]);   // ทั้งขบวนต้องอยู่บนราง
/* ---------------- นาฬิกาในเกม + ขบวนสวนตามตารางเดินรถ ----------------
   เวลาในเกม = เวลาเริ่ม + เวลาที่ขับมา (รวมเร่งเวลา) · ขบวนสวนวิ่งบนรางที่ 2 เท่านั้น ไม่มีรถบนรางที่เราวิ่ง */
// ขบวนสวนทั้งสองทิศ: เราวิ่งขาออก (+1) → ขบวนสวนเป็นขาเข้า (−1) และกลับกัน · เลือกใช้ตามทิศที่เราวิ่งตอนเริ่มเกม
const TRAFFIC = { [-1]: makeTraffic(LINE_ID, geo, TTN, -1), [1]: makeTraffic(LINE_ID, geo, TTN, 1) };
let traffic = TRAFFIC[-1], updClockUI = () => {};
let clockSet = "now", aiNow = [];
const nowSec = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); };
const clockNow = () => S.clock0 + S.t;
const fmtClock = (c) => { c = ((Math.floor(c) % 86400) + 86400) % 86400; return String(Math.floor(c / 3600)).padStart(2, "0") + ":" + String(Math.floor(c / 60) % 60).padStart(2, "0") + ":" + String(c % 60).padStart(2, "0"); };
// โหมดแสงตามเวลาจริง: เลือกช่วงแสงจากนาฬิกาเครื่อง (เวลาพระอาทิตย์ขึ้น–ตกโดยประมาณของไทย)
const todAt = (sec) => { const h = sec / 3600; return h >= 5.75 && h < 7.5 ? "dawn" : h >= 7.5 && h < 17 ? "day" : h >= 17 && h < 18.75 ? "dusk" : "night"; };
function syncTod() { if (!S.todAuto) return; const t = todAt(nowSec()); if (t === S.tod) return; S.tod = t; world && world.setEnv({ tod: t }); }
function setClockStart() { S.clock0 = clockSet === "now" ? nowSec() : (() => { const [h, m] = clockSet.split(":").map(Number); return h * 3600 + m * 60; })(); }
const trainKey = () => S.type + TRAINS[S.type].n + (TRAINS[S.type].electric ? "e" : "") + (S.type === "hsr" ? hsrStyle : S.type === "loco" ? locoStyle + coachStyle : "");

/* ---------------- ฟิสิกส์ ---------------- */
// สัมประสิทธิ์ยึดเกาะ Curtius–Kniffler (v เป็น กม./ชม.) × สภาพราง
const mu = (v) => (0.161 + 7.5 / (Math.abs(v) * KMH + 44)) * (S.wx === "rain" ? 0.62 : S.wx === "fog" ? 0.85 : 1);
// ความชันเฉลี่ยตลอดขบวน ตามทิศที่วิ่ง (บวก = ขึ้นเนิน): หัวอยู่ที่ s ท้ายอยู่ข้างหลัง L เมตร
function gradeAvg(s, L) { return (geo.z(s) - geo.z(s - S.dir * L)) / L; }
function curveRes(s, L, m) {   // Röckl: 400/(R−20) ‰ ของน้ำหนัก เฉลี่ยตลอดขบวน
  let sum = 0; const n = 6;
  for (let i = 0; i < n; i++) { const R = Math.abs(geo.radius(s - S.dir * L * i / (n - 1))); if (R) sum += 400 / Math.max(60, R - 20) / 1000; }
  return m * G * sum / n;
}
function tractionAvail(v, tr, n) {   // แรงฉุดที่ระบบขับเคลื่อนให้ได้ที่ความเร็ว v (ยังไม่รวมแรงยึดเกาะ)
  if (n <= 0) return 0;
  const f = n / 8, va = Math.max(Math.abs(v), 0.5);
  let F = Math.min(tr.fmax * f, tr.power * f / va);
  if (va > tr.vDesign) F *= Math.pow(tr.vDesign / va, 2.2);   // เกินความเร็วออกแบบ: มอเตอร์ถูกแรงเคลื่อนย้อนกลับกด
  return F;
}
function stepPhysics(dt) {
  const tr = TRAINS[S.type], m = tr.mass, v = S.v;
  if (S.derailed) {
    S.derailed.t += dt; S.v = Math.max(0, v - 4.5 * dt); S.s = clamp(S.s + S.dir * S.v * dt, ...sBounds(tr)); S.a = -4.5; return;
  }
  // คันบังคับ → คำสั่งกำลัง/เบรก (ค่อย ๆ ตอบสนอง)
  const n = S.emer ? -9 : S.lever;
  const tracCmd = n > 0 && S.doorT === 0 && !S.doorOpen ? n : 0, brkCmd = S.emer ? tr.bEmer / tr.bServ : n < 0 ? -n / 8 : 0;
  S.trac += (tracCmd - S.trac) * Math.min(1, dt / tr.tracLag);
  if (tracCmd < S.trac && tr.kind !== "diesel") S.trac = tracCmd;   // ตัดกำลังไฟฟ้าได้ทันที
  S.brk += (brkCmd - S.brk) * Math.min(1, dt / (brkCmd > S.brk ? tr.airLag : tr.airLag * 1.6));
  // แรงยึดเกาะ
  const grade = gradeAvg(S.s, tr.length);
  const cosg = 1 / Math.sqrt(1 + grade * grade), muv = mu(v);
  const adh0 = muv * tr.adhMass * G * cosg, adhB = muv * m * G * cosg;
  // แรงฉุด
  let FT = tractionAvail(v, tr, S.trac);
  // โรยทรายอัตโนมัติ (รถจักรลากตู้): ล้อฟรีค้าง 0.6 วิ → ทิ้งทรายลงรางหน้าล้อ และโรยต่ออีก 3 วิ หลังไม่เสี่ยงลื่นแล้ว
  const needSand = tr.kind === "diesel" && S.trac > 0 && FT > adh0;
  S.slipT = needSand ? S.slipT + dt : 0;
  if (needSand && (S.slipT >= 0.6 || S.sandT > 0)) S.sandT = 3; else S.sandT = Math.max(0, S.sandT - dt);
  S.sand = S.sandT > 0;
  const adhT = adh0 * (S.sand ? (S.wx === "rain" ? 1.5 : 1.35) : 1);   // ทรายช่วยมากเป็นพิเศษตอนรางเปียก
  S.slip = 0;
  if (FT > adhT) { S.slip = FT / adhT; FT = adhT * (S.sand ? 0.92 : 0.78); }   // ล้อฟรี: แรงตกลงเป็นแรงเสียดทานไถล
  // แรงเบรก: เบรกไฟฟ้า (คืนพลังงาน) ก่อน ที่เหลือเป็นเบรกลม
  let FB = S.brk * tr.bServ * m;
  let Fdyn = 0;
  if (tr.dyn && FB > 0 && Math.abs(v) > 1) { Fdyn = Math.min(FB, tr.dyn / Math.abs(v), tr.fmax * 1.1); }
  S.slide = 0;
  if (FB > adhB) { S.slide = FB / adhB; FB = adhB * 0.8; }    // ล้อล็อก/ไถล
  // แรงต้าน
  const FR = tr.A + tr.B * Math.abs(v) + tr.C * v * v;
  const FG = m * G * grade * cosg;
  const FC = curveRes(S.s, tr.length, m);
  const meff = m * tr.rot;
  // สมการการเคลื่อนที่ (แรงเบรก/ต้านตรงข้ามทิศการเคลื่อนที่)
  const drive = FT - FG;
  const resist = FB + FR + FC;
  if (Math.abs(v) < 0.02 && Math.abs(drive) <= resist) { S.v = 0; S.a = 0; }
  else {
    const dir = Math.abs(v) < 0.02 ? Math.sign(drive) : Math.sign(v);
    const a = (drive - dir * resist) / meff;
    let nv = v + a * dt;
    if (dir !== 0 && Math.sign(nv) !== dir && Math.abs(v) > 0) nv = 0;   // เบรกจนหยุด ไม่ย้อนกลับในขั้นเดียว
    S.a = (nv - v) / dt; S.v = nv;
  }
  const [sLo, sHi] = sBounds(tr);
  S.s = clamp(S.s + S.dir * S.v * dt, sLo, sHi);
  if (S.v > 0 && (S.dir > 0 ? S.s >= sHi : S.s <= sLo)) { S.v = 0; }   // ชนปลายราง
  // พลังงาน
  const pT = FT * Math.abs(S.v), pR = Fdyn * Math.abs(S.v);
  S.energy += pT * dt / 3.6e6;
  if (tr.regen) S.regenE += pR * 0.8 * dt / 3.6e6;
  if (!tr.electric) S.fuel += (pT / 0.36 + 60e3 * (tr.kind === "diesel" ? 1 : 0.5)) * dt / 3.6e6 / 10.0;   // ลิตร (ดีเซล ~10 kWh/ลิตร, ประสิทธิภาพ 36%)
  Object.assign(S, { fT: FT, fB: FB, fDyn: Fdyn, fR: FR, fG: FG, fC: FC, grade, adhT, muv });
  // แรงเหวี่ยงในโค้ง (คิดที่รถคันหน้าซึ่งเข้าโค้งก่อน)
  const R = geo.radius(sAhead(-10));
  S.R = R;
  S.cant = cantFor(R, sAhead(-10));
  S.au = R ? S.v * S.v / Math.abs(R) - S.cant : 0;
  const lim = G * 0.535 / tr.hcg * 0.75;   // ขีดพลิกคว่ำ (รวมค่าเผื่อแรงกระแทกแบบพลวัต 25%)
  S.auLim = lim;
  // ขากลับ: โค้งซ้าย/ขวาสลับกันเมื่อมองจากห้องคนขับ → ด้านที่รถล้มสลับด้วย
  if (S.au > lim) { S.auT += dt; if (S.auT > 0.5) derail((Math.sign(R) || 1) * S.dir); } else S.auT = Math.max(0, S.auT - dt);
  S.t += dt; S.maxV = Math.max(S.maxV, S.v);
}
function derail(side) {
  S.derailed = { side: -side, t: 0 };
  S.lever = -8; S.emer = true; S.ato = false; updAtoBtn();
  big("ตกราง!<br><small style='font-size:1.1rem'>เข้าโค้งเร็วเกินไป — แรงเหวี่ยงชนะน้ำหนักรถ</small>", 6000);
  flash(`ตกรางที่ กม. ${(S.s / 1000).toFixed(1)} · ${Math.round(S.v * KMH)} กม./ชม. ในโค้งรัศมี ${Math.abs(S.R)} ม. (ปลอดภัยไม่เกิน ${Math.round(safeV(S.R) * KMH)})`, "", 9000);
  sfx.crash();
}
// ความเร็วสบาย/พลิกคว่ำในโค้งรัศมี R ที่จุด s (รวมยกโค้งจริงของจุดนั้น) · ไม่ส่ง s = โค้งที่รถอยู่ตอนนี้
const safeV = (R, s = sAhead(-10)) => (R ? Math.sqrt((comfortNow() + cantFor(R, s)) * Math.abs(R)) : Infinity);
const flipV = (R, tr, s = sAhead(-10)) => (R ? Math.sqrt((G * 0.535 / tr.hcg * 0.75 + cantFor(R, s)) * Math.abs(R)) : Infinity);
// ระยะหยุดจากความเร็ว v ด้วยเบรกเต็มที่ (รวมเวลาหน่วงเบรกลม) บนความชันปัจจุบัน
function stopDist(v, b) { const tr = TRAINS[S.type]; const d = Math.max(0.15, b + G * (S.grade || 0)); return v * tr.airLag * 0.5 + v * v / (2 * d); }

/* ---------------- สถานีจอด ---------------- */
function stopsFor() {
  const tr = TRAINS[S.type], a = geo.stations[S.from], b = geo.stations[S.to];
  const lo = Math.min(a.s, b.s), hi = Math.max(a.s, b.s);
  return geo.stations.filter((st, i) => {
    if (st === a || st.s < lo || st.s > hi) return false;
    if (st === b) return true;
    if (st.gone) return false;
    if (S.stopMode === "none") return false;
    if (S.stopMode === "all") return true;
    if (tr.stopMin === 0) return true;
    return !st.h && st.m >= tr.stopMin;
  }).sort((x, y) => S.dir * (x.s - y.s));   // เรียงตามลำดับที่จะผ่าน (ขากลับ = กม. มาก → น้อย)
}
// จุดจอดหัวขบวน: เลยกึ่งกลางสถานีไปครึ่งขบวน (ไม่เกิน 105 ม.) ให้ตัวรถอยู่กลางชานชาลา · สถานีปลายรางเผื่อระยะก่อนกันชน
const stopMark = (st) => {
  const k = Math.min(TRAINS[S.type].length / 2, 105);
  return S.dir > 0 ? Math.min(TOTAL - 30, st.s + k) : Math.max(30, st.s - k);
};
function nextStation() {
  if (S.dir > 0) return geo.stations.find((st) => !st.skip && st.s > S.s + 5);
  for (let i = geo.stations.length - 1; i >= 0; i--) if (!geo.stations[i].skip && geo.stations[i].s < S.s - 5) return geo.stations[i];
  return undefined;
}
/* ---------------- ประตู ----------------
   เปิดได้เฉพาะตอนรถหยุดนิ่งที่ชานชาลา · ประตูยังไม่ปิดสนิท = ตัดกำลังขับเคลื่อน (interlock แบบรถจริง)
   นับเวลาจอดเมื่อประตูเปิดสุด · ครบเวลาแล้วปิดประตูจึงออกได้ · โหมด ATO เปิด/ปิดให้เอง */
const DOOR_TIME = 2.5;
function doorTick(dt) {
  const tgt = S.doorOpen ? 1 : 0;
  if (S.doorT !== tgt) S.doorT = clamp(S.doorT + Math.sign(tgt - S.doorT) * dt / DOOR_TIME, 0, 1);
}
function setDoors(open, auto) {
  if (open === S.doorOpen) return;
  if (open) {
    if (Math.abs(S.v) > 0.05) { flash("เปิดประตูไม่ได้ขณะรถเคลื่อนที่", "", 1800); return; }
    if (!S.atStation) { flash("ยังไม่ได้จอดที่ชานชาลา — เปิดประตูไม่ได้", "", 2000); return; }
    S.doorOpen = true; S.doorUsed = true; sfx.chime(true);
    flash((auto ? "ATO: " : "") + "เปิดประตู" + (S.dwell > 0 ? ` — จอดรับส่งผู้โดยสาร ${Math.ceil(S.dwell)} วินาที` : ""), "ok", 2200);
  } else { S.doorOpen = false; sfx.chime(false); flash((auto ? "ATO: " : "") + "ปิดประตู — ระวังประตูปิด", "info", 1800); }
  updDoorBtn();
}
function updDoorBtn() { const b = $("doorTop"); if (b) { b.setAttribute("aria-pressed", String(S.doorOpen)); b.querySelector(".lbl").textContent = S.doorOpen ? "ปิดประตู" : "เปิดประตู"; } }
function checkStops(dt) {
  doorTick(dt);
  const st = S.stops[S.stopIdx];
  if (S.dwell > 0 || S.dwellDone) {
    // ATO: จอดนิ่งแล้ว 1.5 วินาที → เปิดประตูเอง
    if (S.ato && !S.doorOpen && !S.dwellDone && S.v === 0) { S.autoT += dt; if (S.autoT > 1.5) { S.autoT = 0; setDoors(true, true); } }
    if (S.doorT >= 1 && S.dwell > 0) {
      S.dwell -= dt;
      if (S.dwell <= 0) { S.dwell = 0; S.dwellDone = true; sfx.bell(); if (S.ato) setDoors(false, true); else flash("ครบเวลาจอด — ปิดประตู (D) แล้วออกได้", "info", 3500); }
    }
    // ประตูปิดสนิทหลังรับส่งผู้โดยสาร → ไปสถานีถัดไป
    if (S.doorUsed && !S.doorOpen && S.doorT === 0) { S.dwell = 0; S.dwellDone = false; S.doorUsed = false; S.stopIdx++; const px = world && world.pax ? world.pax() : null; flash("ประตูปิดสนิท — ออกได้" + (px ? ` · ผู้โดยสารลง ${px.off} ขึ้น ${px.on} คน` : ""), "ok", 2600); }
    // ออกจากสถานีโดยไม่เปิดประตู
    else if (S.atStation && Math.abs(stopMark(S.atStation) - S.s) > 30) {
      flash(`ออกจาก${S.atStation.n}โดยไม่ได้เปิดประตู — ผู้โดยสารไม่ได้ขึ้นลง!`, "", 3500);
      const r = S.results[S.results.length - 1]; if (r) r.noDoor = true;
      S.dwell = 0; S.dwellDone = false; S.doorUsed = false; S.stopIdx++; S.atStation = null;
    }
    return;
  }
  if (!st) return;
  const d = ahead(stopMark(st));
  if (S.v === 0 && Math.abs(d) <= 25 && !S.atStation) {
    const err = -d, grade = Math.abs(err) <= 1 ? "แม่นยำมาก" : Math.abs(err) <= 5 ? "ดี" : Math.abs(err) <= 12 ? "พอใช้" : "เกือบเลย";
    S.results.push({ n: st.n, err, ok: true });
    S.atStation = st;
    const last = st === geo.stations[S.to];
    flash(`จอด${st.n} ${err >= 0 ? "เลย" : "ก่อน"}จุดจอด ${Math.abs(err).toFixed(1)} ม. · ${grade}`, Math.abs(err) <= 5 ? "ok" : "info", 4000);
    if (last) { S.done = true; S.ato = false; updAtoBtn(); big(`ถึงสถานี${st.n}<br><small style="font-size:1.1rem">${fmtTime(S.t)} · จอดตรงจุด ${S.results.filter((r) => r.ok && Math.abs(r.err) <= 5).length}/${S.results.length} สถานี</small>`, 7000); }
    else { S.dwell = dwellTime(); S.autoT = 0; if (!S.ato) flash(`จอด${st.n}แล้ว — กด D เปิดประตู`, "info", 3000); }
  }
  if (S.atStation && Math.abs(stopMark(S.atStation) - S.s) > 30) S.atStation = null;
  if (d < -25 && S.atStation !== st) {
    S.results.push({ n: st.n, err: -d, ok: false });
    flash(`เลยสถานี${st.n} ไม่ได้จอด!`, "", 3500); S.stopIdx++;
  }
}

/* ---------------- ระบบขับอัตโนมัติ (ATO) ---------------- */
// หาความเร็วที่ยอมได้ ณ ตอนนี้ จากข้อจำกัดข้างหน้าทั้งหมด (โค้ง + จุดจอด) ด้วยเส้นโค้งเบรก v² = vc² + 2·b·d
function atoTarget() {
  const tr = TRAINS[S.type], b = tr.bServ * 0.55;
  let vAllow = tr.vDesign * 0.97, why = "ความเร็วออกแบบ";
  const look = Math.max(1500, stopDist(S.v, b) * 1.4 + 300);
  for (let d = -tr.length; d <= look; d += 25) {
    const R = geo.radius(sAhead(d)); if (!R) continue;
    const vc = safeV(R, sAhead(d)) * 0.96;
    const v = d <= 0 ? vc : Math.sqrt(vc * vc + 2 * b * Math.max(0, d - S.v * tr.airLag));
    if (v < vAllow) { vAllow = v; why = `โค้ง R${Math.abs(R)} ข้างหน้า ${Math.max(0, Math.round(d))} ม.`; }
  }
  const st = S.stops[S.stopIdx];
  if (st && S.dwell === 0) {
    const d = ahead(stopMark(st));
    if (d > -20) { const bs = Math.max(0.2, b - G * Math.max(0, -gradeAvg(sAhead(Math.max(0, d) / 2), tr.length))), v = Math.sqrt(2 * bs * Math.max(0, d - 1.5 - S.v * tr.airLag * 0.6)); if (v < vAllow) { vAllow = v; why = `จอด${st.n} อีก ${Math.max(0, Math.round(d))} ม.`; } }
  }
  return { v: vAllow, why };
}
function runAto() {
  const tr = TRAINS[S.type];
  if (S.done) { S.lever = -4; if (S.v === 0 && !S.doorUsed) setDoors(true, true); return; }
  if (S.dwell > 0 || S.dwellDone || S.doorOpen || S.doorT > 0) { S.lever = -4; return; }
  const T = atoTarget(); S.atoV = T.v; S.atoWhy = T.why;
  const st = S.stops[S.stopIdx], d = st ? ahead(stopMark(st)) : 1e9;
  // ช่วงเข้าจอด: เบรกตามความหน่วงที่ต้องการ a = v²/2d
  if (d < 400 && d > -20) {
    if (S.v < 0.05 && Math.abs(d) < 25) { S.lever = -6; return; }
    const need = S.v * S.v / (2 * Math.max(0.5, d - 0.8));
    if (d < 3 && S.v < 1.2) { S.lever = -7; return; }
    if (need > tr.bServ * 0.35) { S.lever = -clamp(Math.ceil((need + G * Math.max(0, -S.grade)) / tr.bServ * 8), 1, 8); return; }
    if (S.v < 3 && d > 6) { S.lever = 2; return; }
  }
  const err = T.v - S.v;
  if (err > 1.5) S.lever = clamp(Math.round(err * 1.5), 1, 8);
  else if (err > 0.3) S.lever = clamp(Math.round(S.grade * 200 + 2), 0, 4);
  else if (err > -0.8) S.lever = S.grade < -0.004 ? -1 : 0;
  else S.lever = -clamp(Math.ceil(-err * 1.6), 1, 8);
}

/* ---------------- เสียง ---------------- */
const sfx = (() => {
  let ctx = null, master, eng, engG, whine, whineG, wind, windG, hiss, hissG, lastJoint = 0;
  function noiseBuf(c) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      const nb = noiseBuf(ctx);
      eng = ctx.createOscillator(); eng.type = "sawtooth"; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 260; engG = ctx.createGain(); engG.gain.value = 0; eng.connect(lp); lp.connect(engG); engG.connect(master); eng.start();
      whine = ctx.createOscillator(); whine.type = "triangle"; whineG = ctx.createGain(); whineG.gain.value = 0; whine.connect(whineG); whineG.connect(master); whine.start();
      wind = ctx.createBufferSource(); wind.buffer = nb; wind.loop = true; const bp = ctx.createBiquadFilter(); bp.type = "lowpass"; bp.frequency.value = 700; windG = ctx.createGain(); windG.gain.value = 0; wind.connect(bp); bp.connect(windG); windG.connect(master); wind.start();
      hiss = ctx.createBufferSource(); hiss.buffer = nb; hiss.loop = true; const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500; hissG = ctx.createGain(); hissG.gain.value = 0; hiss.connect(hp); hp.connect(hissG); hissG.connect(master); hiss.start();
      sfx.nb = nb;
    } catch (e) { ctx = null; }
  }
  const set = (p, v) => { if (Number.isFinite(v)) p.setTargetAtTime(v, ctx.currentTime, 0.12); };
  function burst(f, dur, vol, type = "noise") {
    if (!ctx) return;
    try {
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur); g.connect(master);
      if (type === "noise") { const s = ctx.createBufferSource(); s.buffer = sfx.nb; const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 1.2; s.connect(bp); bp.connect(g); s.start(); s.stop(ctx.currentTime + dur); }
      else { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g); o.start(); o.stop(ctx.currentTime + dur); }
    } catch (e) { /* ignore */ }
  }
  return {
    init,
    update(dt) {
      if (!ctx) return;
      if (!S.sound) { set(master.gain, 0); return; } set(master.gain, 0.5);
      try {
        const tr = TRAINS[S.type], v = Math.abs(S.v), k = tr.kind;
        const diesel = k === "diesel" || k === "dmu";
        set(eng.frequency, diesel ? 32 + S.trac * 7 + (k === "dmu" ? 14 : 0) : 30);
        set(engG.gain, diesel ? 0.05 + S.trac * 0.02 : 0);
        set(whine.frequency, 180 + v * 22); set(whineG.gain, !diesel && S.trac + (S.fDyn > 0 ? 3 : 0) > 0 ? 0.015 + Math.min(0.03, v * 0.0008) : 0);
        set(windG.gain, Math.min(0.5, v * v * 0.00009 + v * 0.002));
        set(hissG.gain, S.brk > 0.02 ? Math.min(0.06, S.brk * 0.05) : 0);
        // เสียงล้อกระทบรอยต่อราง ทุก ~25 ม. (สองโบกี้)
        if (v > 0.5 && k !== "hsr" && Math.floor(S.s / 25) !== lastJoint) {
          lastJoint = Math.floor(S.s / 25); burst(320, 0.07, 0.14); setTimeout(() => burst(300, 0.07, 0.12), Math.min(400, 2600 / v));
        }
      } catch (e) { /* ignore */ }
    },
    horn() { init(); if (!ctx || !S.sound) return; const hi = S.type === "hsr" || S.type === "hsr350" || S.type === "emu" || S.type === "emuModern"; [hi ? 466 : 311, hi ? 587 : 370].forEach((f) => burst(f, 1.3, 0.12, "sawtooth")); },
    chime(open) { if (!ctx || !S.sound) return; (open ? [988, 1319] : [1319, 988, 1319, 988]).forEach((f, i) => setTimeout(() => burst(f, 0.28, 0.07, "sine"), i * (open ? 260 : 330))); setTimeout(() => burst(240, 0.5, 0.05), open ? 500 : 1500); },
    bell() { if (!ctx || !S.sound) return; [0, 0.35, 0.7].forEach((t) => setTimeout(() => burst(1320, 0.4, 0.08, "sine"), t * 1000)); },
    beep() { if (!ctx || !S.sound) return; burst(880, 0.15, 0.08, "square"); },
    crash() { if (!ctx || !S.sound) return; burst(120, 2.5, 0.6); burst(600, 1.5, 0.3); }
  };
})();

/* ---------------- HUD ---------------- */
let msgT = 0, bigT = 0;
function flash(t, cls = "", ms = 2500) { const m = $("msg"); m.textContent = t; m.className = "show " + cls; clearTimeout(msgT); msgT = setTimeout(() => (m.className = ""), ms); }
function big(html, ms = 3000) { const b = $("bigText"); b.innerHTML = html; b.className = "show"; clearTimeout(bigT); bigT = setTimeout(() => (b.className = ""), ms); }
const fmtTime = (t) => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ":" : "") + String(m).padStart(h ? 2 : 1, "0") + ":" + String(s).padStart(2, "0"); };
const fmtD = (m) => (Math.abs(m) >= 1000 ? (m / 1000).toFixed(m >= 10000 ? 1 : 2) + " กม." : Math.round(m) + " ม.");

function drawSpeedo() {
  const c = $("speedo"), g = c.getContext("2d"), W = c.width, cx = W / 2, cy = W / 2, R = W * 0.44, tr = TRAINS[S.type];
  const max = tr.dial, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = (v) => a0 + (a1 - a0) * clamp(v / max, 0, 1.04);
  g.clearRect(0, 0, W, W);
  g.lineCap = "round";
  g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 22; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke();
  // แถบความเร็วปลอดภัยในโค้งข้างหน้า / เป้า ATO
  const vs = safeV(S.R) * KMH, vf = flipV(S.R, tr) * KMH;
  if (Number.isFinite(vs)) { g.strokeStyle = "rgba(255,176,32,.5)"; g.beginPath(); g.arc(cx, cy, R, ang(vs), ang(Math.min(vf, max))); g.stroke(); g.strokeStyle = "rgba(255,77,79,.7)"; g.beginPath(); g.arc(cx, cy, R, ang(Math.min(vf, max)), a1); g.stroke(); }
  g.strokeStyle = S.au > comfortNow() ? "#ff4d4f" : "#f5b301"; g.lineWidth = 22; g.beginPath(); g.arc(cx, cy, R, a0, ang(Math.abs(S.v) * KMH)); g.stroke();
  g.fillStyle = "#9aa6b8"; g.font = "600 22px system-ui"; g.textAlign = "center"; g.textBaseline = "middle";
  const stepT = max > 200 ? 40 : 20;
  for (let v = 0; v <= max; v += stepT) { const a = ang(v); g.fillText(v, cx + Math.cos(a) * (R - 40), cy + Math.sin(a) * (R - 40)); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14)); g.lineTo(cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4)); g.stroke(); }
  if (S.ato && S.atoV !== undefined) { const a = ang(S.atoV * KMH); g.strokeStyle = "#30d158"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16)); g.lineTo(cx + Math.cos(a) * (R + 18), cy + Math.sin(a) * (R + 18)); g.stroke(); }
  const a = ang(Math.abs(S.v) * KMH); g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)); g.stroke();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill();
  g.font = "700 76px system-ui"; g.fillText(Math.round(Math.abs(S.v) * KMH), cx, cy + 82);
  g.font = "500 22px system-ui"; g.fillStyle = "#9aa6b8"; g.fillText("กม./ชม.", cx, cy + 128);
  // แถบความเร่ง
  const acc = clamp(S.a / 1.5, -1, 1); g.fillStyle = acc >= 0 ? "#30d158" : "#ffb020"; g.fillRect(cx, cy + 156, acc * 120, 10); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(cx - 1, cy + 150, 2, 22);
}
function leverHTML() {
  let h = '<div class="lever">'; const cur = S.emer ? -9 : S.lever;
  for (let n = -9; n <= 8; n++) {
    const lab = n === -9 ? "E" : n < 0 ? "B" + -n : n === 0 ? "N" : "P" + n;
    const on = n === cur || (n < 0 && cur < 0 && n > cur && n !== -9) || (n > 0 && cur > 0 && n < cur);
    h += `<i class="${n === -9 ? "e" : n < 0 ? "b" : n === 0 ? "n" : "p"}${on ? " on" : ""}">${lab}</i>`;
  }
  return h + "</div>";
}
function drawReadouts() {
  const tr = TRAINS[S.type], kN = (f) => (f / 1000).toFixed(0) + " kN";
  const R = S.R;
  const rows = [
    ["ตำแหน่ง", "กม. " + (S.s / 1000).toFixed(2)],
    ["ระดับสูง", geo.z(S.s).toFixed(0) + " ม. รทก.", 1],
    ["ความชัน", ((S.grade || 0) * 1000).toFixed(1) + " ‰ " + ((S.grade || 0) > 0.0015 ? "ขึ้น" : (S.grade || 0) < -0.0015 ? "ลง" : "ราบ")],
    ["โค้ง", R ? `R ${Math.abs(R)} ม. ${R * S.dir > 0 ? "ซ้าย" : "ขวา"} · ยกโค้ง ${Math.round((S.cant || 0) / G * (LINE.id === "arl" ? 1500 : 1067))} มม.` : "ทางตรง"],
    ["แรงเหวี่ยงเหลือ", R ? S.au.toFixed(2) + " ม./วิ²" : "–", 1],
    ["ความเร่ง", (S.a || 0).toFixed(2) + " ม./วิ²", 1],
    ["แรงฉุด", kN(S.fT || 0) + (S.slip ? " ⚠ล้อฟรี" : "")],
    ...(tr.kind === "diesel" ? [["โรยทราย", S.sand ? `<span style="color:var(--warn)">● กำลังโรย</span>` : "○ พร้อม (อัตโนมัติ)"]] : []),
    ["แรงเบรก", kN(S.fB || 0) + (S.slide ? " ⚠ล้อไถล" : "") + (S.fDyn ? ` (ไฟฟ้า ${kN(S.fDyn)})` : "")],
    ["กำลังที่ล้อ", ((S.fT || 0) * Math.abs(S.v) / 1000).toFixed(0) + " kW", 1],
    ["ประตู", S.doorT === 0 ? "ปิดสนิท" : S.doorT === 1 ? "เปิด" : S.doorOpen ? "กำลังเปิด…" : "กำลังปิด…", 0, 1],
    ["เวลา", fmtTime(S.t) + (S.warp > 1 ? ` (×${S.warp})` : ""), 0, S.warp <= 1],
    ["นาฬิกา", fmtClock(clockNow())],
    ["ขบวนสวน", oncoming()],
    [tr.electric ? "พลังงานไฟฟ้า" : "น้ำมัน", tr.electric ? `${S.energy.toFixed(0)} kWh${tr.regen ? ` (คืน ${S.regenE.toFixed(0)})` : ""}` : `${S.fuel.toFixed(0)} ลิตร`, 1]
  ];
  $("readouts").innerHTML = rows.map(([k, v, x, mh]) => { const c = x ? ' class="x"' : mh ? ' class="mh"' : ""; return `<span${c}>${k}</span><b${c}>${v}</b>`; }).join("") + leverHTML();
}
function drawNext() {
  const st = S.stops[S.stopIdx], nx = nextStation();
  let h = "";
  if (S.done) h = `<div class="k">ถึงปลายทางแล้ว</div><div class="nm">${geo.stations[S.to].n}</div><div class="row"><span>ใช้เวลา</span><b>${fmtTime(S.t)}</b></div><div class="row"><span>เร็วสุด</span><b>${Math.round(S.maxV * KMH)} กม./ชม.</b></div>`;
  else if (S.dwell > 0 || S.dwellDone) h = `<div class="k">จอดอยู่ที่</div><div class="nm">${S.atStation ? S.atStation.n : ""}</div><div class="row"><span>${S.dwellDone ? "ครบเวลาจอด" : S.doorT < 1 ? "เปิดประตู (D) เพื่อรับส่งผู้โดยสาร" : "รับส่งผู้โดยสาร อีก"}</span><b>${S.dwellDone ? (S.doorT > 0 ? "ปิดประตู (D)" : "ออกได้") : S.doorT < 1 ? "" : Math.ceil(S.dwell) + " วิ"}</b></div>`;
  else if (st) {
    const d = ahead(stopMark(st)), sd = stopDist(Math.abs(S.v), TRAINS[S.type].bServ);
    h = `<div class="k">สถานีจอดถัดไป</div><div class="nm">${st.n}</div><div class="en">${st.e || ""} · กม. ${(st.s / 1000).toFixed(1)}</div>
      <div class="row"><span>ถึงจุดจอด</span><b>${fmtD(d)}</b></div>
      <div class="row"><span>ระยะเบรกปกติตอนนี้</span><b style="color:${sd > d ? "var(--bad)" : "inherit"}">${fmtD(sd)}</b></div>`;
    if (nx && nx !== st) h += `<div class="row x"><span>สถานีที่ผ่าน: ${nx.n}</span><span class="stop pass">${fmtD(ahead(nx.s))}</span></div>`;
  }
  const last = S.results[S.results.length - 1];
  if (last) h += `<div class="row"><span>จอดล่าสุด ${last.n}</span><span style="color:${!last.ok ? "var(--bad)" : Math.abs(last.err) <= 5 ? "var(--ok)" : "var(--warn)"}">${last.ok ? (last.err >= 0 ? "+" : "") + last.err.toFixed(1) + " ม." : "ไม่ได้จอด"}</span></div>`;
  if (S.ato) h += `<div class="row"><span style="color:var(--ok)">ATO: ${S.atoWhy || ""}</span><b>${Math.round((S.atoV || 0) * KMH)}</b></div>`;
  const to = S.dwell > 0 || S.dwellDone ? S.atStation : st;
  if (!S.done && to && to.n === "กรุงเทพอภิวัฒน์") h += `<div class="row"><span>ชานชาลา</span><b>${(S.plat || (S.dir > 0 ? 8 : 7)) + aphBase()}</b></div>`;
  $("next").innerHTML = h;
}
function drawPhys() {
  const tr = TRAINS[S.type], v = Math.abs(S.v);
  const rows = [
    ["มวลขบวน", (tr.mass / 1000).toFixed(0) + " ตัน · ยาว " + tr.length.toFixed(0) + " ม."],
    ["กำลัง / แรงฉุดสูงสุด", (tr.power / 1000).toFixed(0) + " kW / " + (tr.fmax / 1000).toFixed(0) + " kN"],
    ["μ ล้อ-ราง ตอนนี้", (S.muv || 0).toFixed(3) + (S.wx === "rain" ? " (รางเปียก)" : "")],
    ["แรงยึดเกาะล้อขับ", ((S.adhT || 0) / 1000).toFixed(0) + " kN"],
    ["แรงต้านลม+ล้อ", ((S.fR || 0) / 1000).toFixed(1) + " kN"],
    ["แรงจากทางลาด", ((S.fG || 0) / 1000).toFixed(1) + " kN"],
    ["แรงต้านโค้ง", ((S.fC || 0) / 1000).toFixed(1) + " kN"],
    ["ความเร็วสูงสุดทางราบ (คำนวณ)", Math.round(vMaxFlat(tr) * KMH) + " กม./ชม."],
    ["โค้งนี้: สบาย / พลิกคว่ำ", S.R ? `${Math.round(safeV(S.R) * KMH)} / ${Math.round(flipV(S.R, tr) * KMH)} กม./ชม.` : "ทางตรง"],
    ["ระยะเบรกปกติ / ฉุกเฉิน", `${fmtD(stopDist(v, tr.bServ))} / ${fmtD(stopDist(v, tr.bEmer))}`]
  ];
  $("phys").innerHTML = rows.map(([k, x]) => `<tr><td>${k}</td><td>${x}</td></tr>`).join("");
}
const vMaxCache = {};
function vMaxFlat(tr) {   // หาจุดที่แรงฉุดเต็มที่ = แรงต้าน (ไม่จำกัดความเร็ว แต่ฟิสิกส์จำกัดเอง)
  if (vMaxCache[tr.name + S.wx]) return vMaxCache[tr.name + S.wx];
  let v = 1; for (; v < 140; v += 0.25) { const F = tractionAvail(v, tr, 8); if (F < tr.A + tr.B * v + tr.C * v * v) break; }
  return (vMaxCache[tr.name + S.wx] = v);
}
function drawAhead() {
  const c = $("aheadCv"); if (!c.clientWidth) return;
  const cw = Math.round(c.clientWidth * 2), chh = Math.round(c.clientHeight * 2);
  if (c.width !== cw || c.height !== chh) { c.width = cw; c.height = chh; }   // ความละเอียดตามขนาดจริง ตัวหนังสือไม่บีบ
  const g = c.getContext("2d"), W = c.width, H = c.height, L = 6000, tr = TRAINS[S.type];
  g.clearRect(0, 0, W, H);
  const zs = []; let zmin = 1e9, zmax = -1e9;
  for (let i = 0; i <= 120; i++) { const z = geo.z(sAhead(i * L / 120)); zs.push(z); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
  const span = Math.max(30, zmax - zmin), y = (z) => H - 30 - (z - zmin) / span * (H - 80);
  // โค้ง: แถบสีส้ม เข้มตามความแรงโค้ง + ตัวเลขความเร็วปลอดภัย
  let lastLabel = -1e9;
  for (let d = 0; d < L; d += 25) {
    const R = geo.radius(sAhead(d)); if (!R) continue;
    const x = d / L * W, k = clamp(400 / Math.abs(R), 0.15, 1);
    g.fillStyle = `rgba(255,140,30,${k * 0.7})`; g.fillRect(x, 0, W * 25 / L + 0.5, 16);
    if (d - lastLabel > 600 && Math.abs(R) < 900) { lastLabel = d; g.fillStyle = "#ffb020"; g.font = "600 20px system-ui"; g.textAlign = "left"; g.fillText(Math.round(safeV(R, sAhead(d)) * KMH), x + 2, 36); }
  }
  // อุโมงค์ / สะพาน
  for (let d = 0; d < L; d += 25) { const f = geo.flag(sAhead(d)); if (!f) continue; g.fillStyle = f & 1 ? "rgba(150,150,170,.5)" : "rgba(80,160,255,.45)"; g.fillRect(d / L * W, H - 24, W * 25 / L + 0.5, 10); }
  // โปรไฟล์ความสูง
  g.beginPath(); zs.forEach((z, i) => { const x = i / 120 * W; i ? g.lineTo(x, y(z)) : g.moveTo(x, y(z)); });
  g.lineTo(W, H - 30); g.lineTo(0, H - 30); g.closePath(); g.fillStyle = "rgba(255,255,255,.07)"; g.fill();
  g.beginPath(); zs.forEach((z, i) => { const x = i / 120 * W; i ? g.lineTo(x, y(z)) : g.moveTo(x, y(z)); }); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke();
  // สถานี
  geo.stations.forEach((st) => {
    const d = ahead(st.s); if (st.skip || d < 0 || d > L) return;
    const x = d / L * W, isStop = S.stops.slice(S.stopIdx).includes(st);
    g.strokeStyle = isStop ? "#30d158" : "rgba(255,255,255,.4)"; g.lineWidth = isStop ? 3 : 1.5; g.beginPath(); g.moveTo(x, 44); g.lineTo(x, H - 30); g.stroke();
    g.fillStyle = isStop ? "#30d158" : "#9aa6b8"; g.font = "600 20px 'IBM Plex Sans Thai', system-ui"; g.textAlign = "center"; g.fillText(st.n, clamp(x, 50, W - 50), 62);
  });
  // ระยะหยุดตอนนี้
  const sd = stopDist(Math.abs(S.v), tr.bServ); if (sd < L) { const x = sd / L * W; g.strokeStyle = "#ff4d4f"; g.setLineDash([8, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 20); g.lineTo(x, H - 30); g.stroke(); g.setLineDash([]); g.fillStyle = "#ff4d4f"; g.font = "500 18px system-ui"; g.textAlign = "left"; g.fillText("หยุดได้ที่นี่", x + 4, H - 36); }
  g.fillStyle = "#9aa6b8"; g.font = "500 18px system-ui"; g.textAlign = "left";
  for (let k = 0; k <= 6; k++) { g.fillText(k + " กม.", k / 6 * W + (k === 6 ? -50 : 4), H - 2); }
  $("aheadKm").textContent = `ระดับ ${Math.round(zmin)}–${Math.round(zmax)} ม.`;
}

/* ---------------- แผนที่ + โปรไฟล์ทั้งสาย ---------------- */
let map = null, trainMk = null, routeLayer = null;
// เส้นทาง + จุดสถานี (วาดใหม่เมื่อสลับเส้นลพบุรี) · เส้นลพบุรีที่ไม่ได้เลือกแสดงเป็นเส้นประ
function drawRoute() {
  if (!routeLayer) return;
  routeLayer.clearLayers();
  const pts = []; for (let i = 0; i < N; i += 6) pts.push([LAT[i], LON[i]]); pts.push([LAT[N - 1], LON[N - 1]]);
  L.polyline(pts, { color: "#f5b301", weight: 3, opacity: 0.9 }).addTo(routeLayer);
  if (LOP) {
    const alt = lopOn ? Array.from(BASE.LAT.subarray(LOP.iA, LOP.iB + 1), (v, k) => [v, BASE.LON[LOP.iA + k]]) : LOP.lat.map((v, i) => [v / 1e6, LOP.lon[i] / 1e6]);
    L.polyline(alt, { color: "#9aa6b8", weight: 3, opacity: 0.85, dashArray: "6 5" }).bindTooltip(lopOn ? "เส้นเดิมเข้าเมืองลพบุรี" : "ทางยกระดับเลี่ยงเมืองลพบุรี").addTo(routeLayer);
  }
  geo.stations.forEach((st) => {
    if (st.skip) return;
    const p = geo.at(st.s);
    L.circleMarker([p.lat, p.lon], { radius: st.m === 2 ? 5 : st.m ? 4 : 2.5, color: "#fff", weight: 1, fillColor: st.m === 2 ? "#30d158" : st.m ? "#f5b301" : "#9aa6b8", fillOpacity: 1 })
      .bindTooltip(`${st.n} · กม. ${(st.s / 1000).toFixed(1)}`).addTo(routeLayer);
  });
}
function initMap() {
  if (!window.L) return;
  map = L.map("map", { zoomControl: false, attributionControl: true }).setView([LAT[0], LON[0]], 9);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, className: "darktiles", attribution: "© OpenStreetMap" }).addTo(map);
  routeLayer = L.layerGroup().addTo(map); drawRoute();
  if (LINE.xb) L.polyline(LINE.xb.lat.map((v, i) => [v / 1e6, LINE.xb.lon[i] / 1e6]), { color: "#9aa6b8", weight: 3, opacity: 0.85, dashArray: "6 5" }).bindTooltip("ทางแยก: " + LINE.xb.n).addTo(map);
  trainMk = L.circleMarker([LAT[0], LON[0]], { radius: 7, color: "#fff", weight: 2, fillColor: "#ff4d4f", fillOpacity: 1 }).addTo(map);
}
const aiMk = new Map();
function updAiMap() {
  if (!map) return;
  const seen = new Set();
  aiNow.forEach((a) => {
    seen.add(a.id); const p = geo.at(a.s);
    let m = aiMk.get(a.id);
    if (!m) { m = L.circleMarker([p.lat, p.lon], { radius: 5, color: "#fff", weight: 1.5, fillColor: "#36a3ff", fillOpacity: 1 }).bindTooltip("", { direction: "top" }).addTo(map); aiMk.set(a.id, m); }
    m.setLatLng([p.lat, p.lon]);
    m.setTooltipContent(`ขบวน ${a.P.no} ${a.P.label} · ${a.P.from} → ${a.P.to}${a.v > 0.5 ? ` · ${Math.round(a.v * KMH)} กม./ชม.` : a.st >= 0 ? ` · จอด${geo.stations[a.st].n}` : ""}`);
  });
  aiMk.forEach((m, id) => { if (!seen.has(id)) { m.remove(); aiMk.delete(id); } });
}
// ขบวนสวนที่ใกล้ที่สุดข้างหน้า
function oncoming() {
  let best = null; aiNow.forEach((a) => { if (ahead(a.s) > -50 && (!best || ahead(a.s) < ahead(best.s))) best = a; });
  if (!best) return "—";
  return `${best.P.no} ${best.P.label} · ${(ahead(best.s) / 1000).toFixed(1)} กม.`;
}
function updMap() { if (!map) return; updAiMap(); const p = geo.at(S.s); trainMk.setLatLng([p.lat, p.lon]); if (!$("mapWrap").classList.contains("big") || !updMap.done) { map.panTo([p.lat, p.lon], { animate: false }); updMap.done = true; } }
let profBase = null;
function drawProfile() {
  const c = $("profile"), r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
  if (!W || !H) return;
  if (c.width !== W || c.height !== H || !profBase) {
    c.width = W; c.height = H;
    const b = document.createElement("canvas"); b.width = W; b.height = H; const g = b.getContext("2d");
    g.fillStyle = "#121722"; g.fillRect(0, 0, W, H);
    let zmax = 0; for (let i = 0; i < N; i++) zmax = Math.max(zmax, Z[i]);
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x < W; x++) { const z = geo.z(x / W * TOTAL); g.lineTo(x, H - 6 - z / (zmax + 50) * (H - 22)); }
    g.lineTo(W, H); g.closePath(); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#5a7d4a"); gr.addColorStop(1, "#22301c"); g.fillStyle = gr; g.fill();
    geo.stations.forEach((st) => { if (!st.m) return; const x = st.s / TOTAL * W; g.fillStyle = st.m === 2 ? "#30d158" : "rgba(255,255,255,.5)"; g.fillRect(x, H - 6, 1.5 * dpr, 6); });
    g.fillStyle = "#9aa6b8"; g.font = `${10 * dpr}px system-ui`; g.fillText(`ระดับสูง ${Math.round(zmax)} ม. · คลิกเพื่อย้ายรถ`, 6 * dpr, 13 * dpr);
    profBase = b;
  }
  const g = c.getContext("2d"); g.drawImage(profBase, 0, 0);
  const x = S.s / TOTAL * W; g.fillStyle = "#ff4d4f"; g.fillRect(x - dpr, 0, 2 * dpr, H);
}

/* ---------------- แผงควบคุม ---------------- */
function pressed(groupId, attr, val) { document.querySelectorAll(`#${groupId} button`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === String(val)))); }
// ชานชาลาอภิวัฒน์: รถความเร็วสูงใช้ชั้น 3 (13–24) · รถอื่นใช้ชั้น 2 (1–12) · ค่าใน S.plat เป็นตำแหน่งราง 1–12 เหมือนกันทั้งสองชั้น
function updHsrOpt() {
  $("hsrOptSec").hidden = !(LINE_ID === "north" && S.tr && S.tr.kind === "hsr");
  pressed("hsrOpt", "o", ""); $("hsrOpt").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.o === "align" ? hsrAlign : hsrTilt)));
}
const aphBase = () => (geo.hsrUp ? 12 : 0);
function updAphUI() {
  const sel = $("aphPlat"), b = aphBase();
  sel.innerHTML = `<option value="0">ตามทางหลัก (ขาออก ${8 + b} · ขาเข้า ${7 + b})</option>` + Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">ชานชาลา ${i + 1 + b}${b ? " (ชั้น 3)" : ""}</option>`).join("");
  sel.value = String(S.plat || 0);
}
function buildPanel() {
  renderTrains();
  $("trains").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.type = b.dataset.k; pressed("trains", "k", S.type); fillRoute(); restart(); updCarUI(); updStyleUI(); updDwellUI(); });
  $("locoStyle").innerHTML = Object.entries(LOCO_MODELS).map(([k, v]) => `<button data-l="${k}" aria-pressed="${k === locoStyle}">${v.name}</button>`).join("");
  $("locoStyle").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    locoStyle = b.dataset.l; TRAINS.loco = makeTrain("loco", CARS.loco); updStyleUI();   // เปลี่ยนแค่หน้าตา ฟิสิกส์เหมือนเดิม
    flash("หัวรถจักร: " + LOCO_MODELS[locoStyle].name, "info", 1800);
  });
  $("coachStyle").innerHTML = Object.entries(COACH_MODELS).map(([k, v]) => `<button data-o="${k}" aria-pressed="${k === coachStyle}">${v.name}</button>`).join("");
  $("coachStyle").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    coachStyle = b.dataset.o; TRAINS.loco = makeTrain("loco", CARS.loco); updStyleUI();
    flash("ตู้โดยสาร: " + COACH_MODELS[coachStyle].name, "info", 1800);
  });
  $("hsrStyle").innerHTML = Object.entries(HSR_STYLES).map(([k, v]) => `<button data-s="${k}" aria-pressed="${k === hsrStyle}">${v.name}</button>`).join("");
  $("hsrStyle").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    hsrStyle = b.dataset.s; TRAINS.hsr = makeTrain("hsr", CARS.hsr); updStyleUI();   // เปลี่ยนแค่ลาย ฟิสิกส์เหมือนเดิม — โลก 3D สร้างขบวนใหม่เอง
    flash("ลายรถไฟความเร็วสูง: " + HSR_STYLES[hsrStyle].name, "info", 1800);
  });
  updStyleUI();
  const setCars = (n) => {
    const [lo, hi] = CAR_RANGE[S.type]; n = clamp(Math.round(n), lo, hi);
    if (n === CARS[S.type]) { updCarUI(); return; }
    CARS[S.type] = n; TRAINS[S.type] = makeTrain(S.type, n); renderTrains(); restart(); updCarUI();
    flash(`ปรับเป็น ${TRAINS[S.type].name} — เริ่มใหม่ที่สถานี${geo.stations[S.from].n}`, "info", 3000);
  };
  $("carMinus").addEventListener("click", () => setCars(CARS[S.type] - 1));
  $("carPlus").addEventListener("click", () => setCars(CARS[S.type] + 1));
  $("carRange").addEventListener("input", () => updCarUI(+$("carRange").value));
  $("carRange").addEventListener("change", () => setCars(+$("carRange").value));
  updCarUI();
  fillRoute();
  // เลือกต้นทาง/ปลายทางได้ทุกคู่ — ปลายทาง กม. น้อยกว่าต้นทาง = ขากลับ (วิ่งเข้ากรุงเทพ)
  // เลือกให้ซ้ำสถานีเดียวกัน → ปลายทางเด้งไปปลายสายฝั่งตรงข้าม
  const lastI = geo.stations.length - 1;
  $("from").addEventListener("change", () => { S.from = +$("from").value; if (S.to === S.from) { S.to = S.from === lastI ? 0 : lastI; $("to").value = S.to; } restart(); });
  $("to").addEventListener("change", () => { S.to = +$("to").value; if (S.to === S.from) { S.from = S.to === 0 ? lastI : 0; $("from").value = S.from; } restart(); });
  $("stopMode").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.stopMode = b.dataset.m; pressed("stopMode", "m", S.stopMode); S.stops = stopsFor().filter((st) => ahead(stopMark(st)) > -25); S.stopIdx = 0; flash("ปรับรูปแบบการจอดแล้ว", "info"); });
  $("aphSec").hidden = LINE_ID !== "north";
  // หัวลำโพง: ชานชาลา 1–10 (0 = ชานชาลาเดิม 7) · มีผลตอนออกจากกรุงเทพ
  $("hsrOpt").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.o === "align") { hsrAlign = !hsrAlign; flash(hsrAlign ? "เปิดแนวทางความเร็วสูงแยก (โค้งกว้างขึ้น) — เริ่มใหม่ที่ต้นทาง" : "ใช้แนวทางเดิม — เริ่มใหม่ที่ต้นทาง", "info", 2600); restart(); }
    else { hsrTilt = !hsrTilt; flash(hsrTilt ? "เปิดระบบเอียงตัวรถ: เข้าโค้งเร็วขึ้นได้อีก (ขีดพลิกคว่ำเท่าเดิม)" : "ปิดระบบเอียงตัวรถ", "info", 2600); }
    updHsrOpt();
  });
  $("klPlat").innerHTML = `<option value="0">ตามปกติ (ชานชาลา 7)</option>` + Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">ชานชาลา ${i + 1}</option>`).join("");
  $("klPlat").addEventListener("change", () => {
    S.klPlat = +$("klPlat").value;
    // ยังไม่ออกจากสถานี → ย้ายไปชานชาลาใหม่ทันที · วิ่งไปแล้วไม่รีเซ็ตเที่ยว
    if (S.from === 0 && S.dir > 0 && S.v < 0.05 && S.s <= S.tr.length + 30) { restart(); flash(`ออกจากหัวลำโพง ชานชาลา ${S.klPlat || 7}`, "info"); }
    else flash(`ชานชาลา ${S.klPlat || 7} จะมีผลเมื่อกด "ออกเดินทาง (เริ่มใหม่)" จากกรุงเทพ`, "info", 3500);
  });
  $("lopSec").hidden = !LOP;
  $("lopSel").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { setLop(b.dataset.r === "1"); b.blur(); } });
  updAphUI();
  $("aphPlat").addEventListener("change", () => {
    const a = geo.stations.find((st) => st.n === "กรุงเทพอภิวัฒน์");
    // เปลี่ยนได้ก่อนเข้าคอทางสับราง หรือตอนรถหยุดและประตูปิดสนิท (กันรถกระโดดข้ามรางกลางทาง)
    if (S.doorOpen || S.doorT > 0 || (S.v > 0.05 && Math.abs(S.s - a.s) < 540 + S.tr.length)) { $("aphPlat").value = S.plat; flash("เปลี่ยนชานชาลาได้ก่อนเข้าเขตสถานีเท่านั้น", "", 2500); return; }
    S.plat = +$("aphPlat").value;
    if (world) { world.setPlatform(S.plat); world.warm(S.s); }
    flash(S.plat ? `จะเข้ากรุงเทพอภิวัฒน์ ชานชาลา ${S.plat + aphBase()}` : "เข้ากรุงเทพอภิวัฒน์ตามทางหลัก", "info");
  });
  $("doorTop").addEventListener("click", () => { setDoors(!S.doorOpen); $("doorTop").blur(); });
  $("lightTop").addEventListener("click", () => { toggleLight(); $("lightTop").blur(); });
  $("btnStart").addEventListener("click", () => { restart(); showPanel(false); });
  $("camBtn").addEventListener("click", () => { const i = CAMS.indexOf(world ? world.mode : "cab"); setCam(CAMS[(i + 1) % CAMS.length]); $("camBtn").blur(); });
  $("cams").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; setCam(b.dataset.c); });
  $("dwellSel").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; dwellSet = +b.dataset.d; $("dwellCustom").value = ""; if (S.dwell > 0) S.dwell = dwellTime(); updDwellUI(); });
  $("dwellCustom").addEventListener("change", () => {
    const v = Math.round(+$("dwellCustom").value);
    if (!(v > 0)) { dwellSet = 0; $("dwellCustom").value = ""; updDwellUI(); return; }
    dwellSet = clamp(v, 5, 1800); $("dwellCustom").value = dwellSet; updDwellUI();
    if (S.dwell > 0) S.dwell = dwellSet;   // กำลังจอดอยู่: ใช้เวลาใหม่กับสถานีนี้ด้วย
    flash(`ตั้งเวลาจอดสถานีละ ${fmtDwell(dwellSet)}`, "info", 2000);
  });
  updDwellUI();
  $("warp").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.warp = +b.dataset.w; pressed("warp", "w", S.warp); });
  $("btnAuto").addEventListener("click", toggleAto);
  updClockUI = () => {
    pressed("clockSel", "c", clockSet);
    const n = traffic.trains.length;
    $("trafficNote").textContent = LINE_ID === "arl"
      ? (S.dir > 0 ? `แอร์พอร์ตเรล ลิงก์ สุวรรณภูมิ → พญาไท ${n} เที่ยว/วัน (05:30–24:00 ทุก 10–13 นาที) วิ่งรางฝั่งขวา` : `แอร์พอร์ตเรล ลิงก์ พญาไท → สุวรรณภูมิ ${n} เที่ยว/วัน (05:30–24:00 ทุก 10–13 นาที) วิ่งรางฝั่งขวา`)
      : (S.dir > 0 ? `ขบวนขาล่องตามตารางการรถไฟฯ ${n} ขบวน/วัน วิ่งรางที่ 2 ฝั่งขวา · ดูตำแหน่งได้ในแผนที่ (จุดสีฟ้า)` : `ขบวนขาขึ้นตามตารางการรถไฟฯ ${n} ขบวน/วัน (เวลาจริงที่สถานีหลัก รวมรถสายอีสานถึงบ้านภาชี) วิ่งรางฝั่งขวา · ดูตำแหน่งได้ในแผนที่ (จุดสีฟ้า)`);
  };
  $("clockSel").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; clockSet = b.dataset.c; $("clockCustom").value = ""; S.clock0 = (clockSet === "now" ? nowSec() : (+clockSet.slice(0, 2)) * 3600 + (+clockSet.slice(3)) * 60) - S.t; updClockUI(); });
  $("clockCustom").addEventListener("change", () => { const v = $("clockCustom").value; if (!/^\d\d:\d\d/.test(v)) return; clockSet = v.slice(0, 5); S.clock0 = (+v.slice(0, 2)) * 3600 + (+v.slice(3, 5)) * 60 - S.t; updClockUI(); });
  updClockUI();
  $("tod").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const t = b.dataset.t; S.todAuto = t === "auto"; pressed("tod", "t", t); if (S.todAuto) { syncTod(); const n = { dawn: "เช้า", day: "กลางวัน", dusk: "เย็น", night: "กลางคืน" }[S.tod]; flash(`แสงตามเวลาจริง ${fmtClock(nowSec()).slice(0, 5)} น. — ${n}`, "info", 3000); } else { S.tod = t; world && world.setEnv({ tod: t }); } });
  $("wx").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.wx = b.dataset.x; pressed("wx", "x", S.wx); world && world.setEnv({ wx: S.wx }); if (S.wx === "rain") flash("ฝนตก: รางเปียก แรงยึดเกาะลดลง ~40% — ระวังล้อฟรีตอนออกตัวและล้อไถลตอนเบรก", "info", 5000); });
  $("btnSound").addEventListener("click", () => { S.sound = !S.sound; sfx.init(); $("btnSound").setAttribute("aria-pressed", String(S.sound)); $("btnSound").textContent = "เสียง " + (S.sound ? "เปิด" : "ปิด"); });
  $("mapBtn").addEventListener("click", toggleMap);
  $("mapTop").addEventListener("click", () => showMap($("mapWrap").hidden));
  $("panelTop").addEventListener("click", () => showPanel($("panel").classList.contains("closed")));
  $("panelClose").addEventListener("click", () => showPanel(false));
  $("atoTop").addEventListener("click", () => { toggleAto(); $("atoTop").blur(); });
  if (innerWidth < 1000 || innerHeight < 640) showMap(false);
  $("profile").addEventListener("click", (e) => {
    const r = $("profile").getBoundingClientRect(), s = clamp((e.clientX - r.left) / r.width * TOTAL, TRAINS[S.type].length, TOTAL - 50);
    jumpTo(s); flash(`ย้ายรถไปที่ กม. ${(s / 1000).toFixed(1)}`, "info");
  });
}
// เวลาจอดที่สถานี: 0 = ตามชนิดรถ · ตั้งเองได้ 5 วินาที – 30 นาที (ใช้ทั้งโหมดขับเองและ ATO)
let dwellSet = 0;
const dwellTime = () => dwellSet || TRAINS[S.type].dwell;
const fmtDwell = (s) => (s >= 60 ? (s % 60 ? `${Math.floor(s / 60)} นาที ${s % 60} วิ` : `${s / 60} นาที`) : `${s} วิ`);
function updDwellUI() {
  const b = document.querySelector('#dwellSel [data-d="0"]'); if (b) b.textContent = `ตามชนิดรถ (${fmtDwell(TRAINS[S.type].dwell)})`;
  pressed("dwellSel", "d", [0, 15, 30, 60, 120, 300].includes(dwellSet) ? dwellSet : -1);
  $("dwellNote").textContent = `จอดสถานีละ ${fmtDwell(dwellTime())} — นับตอนประตูเปิดสุด · ATO ปิดประตูและออกรถเองเมื่อครบเวลา`;
}
function updStyleUI() { updHsrOpt(); $("coachSec").hidden = S.type !== "loco"; pressed("coachStyle", "o", coachStyle); $("coachNote").textContent = COACH_MODELS[coachStyle].note; $("locoSec").hidden = S.type !== "loco"; pressed("locoStyle", "l", locoStyle); $("locoNote").textContent = LOCO_MODELS[locoStyle].note; $("hsrStyleSec").hidden = S.type !== "hsr"; pressed("hsrStyle", "s", hsrStyle); $("hsrStyleNote").textContent = HSR_STYLES[hsrStyle].note; }
function renderTrains() { $("trains").innerHTML = Object.entries(TRAINS).map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === S.type}"><strong>${t.name}</strong><span>${t.sub}</span></button>`).join(""); }
// แสดงจำนวนตู้ + ผลทางฟิสิกส์ของการเพิ่ม/ลดตู้ (ยังไม่กดยืนยัน = แสดงค่าที่จะได้)
function updCarUI(preview) {
  const [lo, hi, unit] = CAR_RANGE[S.type], n = preview || CARS[S.type], tr = preview ? makeTrain(S.type, n) : TRAINS[S.type];
  const r = $("carRange"); r.min = lo; r.max = hi; if (!preview) r.value = n;
  $("carN").textContent = `${n} ${unit}`;
  $("carMinus").disabled = n <= lo; $("carPlus").disabled = n >= hi;
  const kwt = tr.power / tr.mass, need = tr.mass * G * 0.026 + tr.A + tr.mass * G * 0.0015, adh = mu(8) * tr.adhMass * G;
  const climb = Math.min(tr.fmax, adh) > need;
  $("carInfo").innerHTML = `ยาว ${Math.round(tr.length)} ม. · หนัก ${fmtN(tr.mass / 1000)} ตัน · ${(kwt).toFixed(1)} kW/ตัน<br>
    ความเร็วสูงสุดทางราบ ~${Math.round(vMaxFlat(tr) * KMH)} กม./ชม. · ระยะเบรกจาก 100 กม./ชม. ~${Math.round(tr.airLag * 27.8 * 0.5 + 27.8 * 27.8 / (2 * tr.bServ))} ม.<br>
    ${climb ? `ขึ้นทางชันสุด 2.6% (ดอยขุนตาน) ได้ — แรงที่ใช้ ${fmtN(need / 1000)} kN / แรงฉุดได้ ${fmtN(Math.min(tr.fmax, adh) / 1000)} kN` : `<b style="color:var(--bad)">หนักเกิน! ขึ้นทางชัน 2.6% ไม่ไหว — ต้องใช้ ${fmtN(need / 1000)} kN แต่ล้อยึดเกาะได้แค่ ${fmtN(Math.min(tr.fmax, adh) / 1000)} kN (ล้อจะฟรี)</b>`}
    ${tr.length > 230 ? "<br>ขบวนยาวกว่าชานชาลาสถานีหลัก (~220 ม.) ท้ายขบวนจะเลยชานชาลา" : ""}`;
}
function fillRoute() {
  const tr = TRAINS[S.type];
  const opt = geo.stations.map((st, i) => (st.skip || (st.h && tr.stopMin > 0) ? "" : `<option value="${i}">${st.n} · กม. ${(st.s / 1000).toFixed(1)}${st.m === 2 ? " ★" : ""}</option>`)).join("");
  $("from").innerHTML = opt; $("to").innerHTML = opt;
  const ok = (i) => !geo.stations[i].skip && !(geo.stations[i].h && tr.stopMin > 0);
  if (!ok(S.from)) S.from = 0;
  if (!ok(S.to) || S.to === S.from) S.to = S.from === geo.stations.length - 1 ? 0 : geo.stations.length - 1;   // ปลายทาง 0 (กรุงเทพ) ใช้ได้ = ขากลับ
  $("from").value = S.from; $("to").value = S.to;
}
function showMap(on) { $("mapWrap").hidden = !on; $("mapTop").setAttribute("aria-pressed", String(on)); if (on) setTimeout(() => { map && map.invalidateSize(); profBase = null; }, 50); }
function showPanel(on) { $("panel").classList.toggle("closed", !on); $("panelTop").setAttribute("aria-pressed", String(on)); }
function toggleMap() { const w = $("mapWrap"); w.classList.toggle("big"); $("mapBtn").textContent = w.classList.contains("big") ? "ย่อ" : "ขยาย"; setTimeout(() => { map && map.invalidateSize(); profBase = null; }, 280); }
function updAtoBtn() { $("atoTop").setAttribute("aria-pressed", String(S.ato)); $("btnAuto").setAttribute("aria-pressed", String(S.ato)); $("btnAuto").textContent = "ระบบขับอัตโนมัติ (ATO) — " + (S.ato ? "เปิด" : "ปิด"); }
// ไฟในตัวรถ: เริ่มต้นตามเวลาของวัน พอกดแล้วคงตามที่เลือกทั้งกลางวันกลางคืน
function updLightBtn() { const on = String(!!(world && world.cabinLit())); if ($("lightTop").getAttribute("aria-pressed") !== on) $("lightTop").setAttribute("aria-pressed", on); }
function toggleLight() {
  if (!world) return;
  const on = !world.cabinLit();
  world.setCabinLight(on); updLightBtn(); flash(on ? "เปิดไฟในตัวรถ" : "ปิดไฟในตัวรถ", "info", 1500);
}
function toggleAto() { if (S.derailed) return; S.ato = !S.ato; S.emer = false; updAtoBtn(); flash(S.ato ? "ATO เปิด: ระบบขับตามความเร็วปลอดภัยของโค้งและจอดตรงจุดให้" : "ATO ปิด: ขับเองด้วยคันบังคับ", "info"); }
const CAMS = ["cab", "chase", "side", "drone", "track"];
const CAM_NAME = { cab: "ห้องคนขับ", chase: "ไล่หลัง", side: "ข้างขบวน", drone: "โดรน", track: "ข้างราง" };
function setCam(c) { pressed("cams", "c", c); world && world.setCam(c); $("camBtn").querySelector(".lbl").textContent = CAM_NAME[c]; }
function resetRun(sStart) {
  Object.assign(S, { v: 0, a: 0, lever: -8, emer: false, trac: 0, brk: 1, slip: 0, slide: 0, sand: false, sandT: 0, slipT: 0, au: 0, auT: 0, derailed: null, t: 0, energy: 0, regenE: 0, fuel: 0, dwell: 0, atStation: null, results: [], done: false, maxV: 0, doorOpen: false, doorT: 0, doorUsed: false, dwellDone: false, autoT: 0 });
  updDoorBtn();
  S.s = clamp(sStart, ...sBounds());
}
function restart() {
  S.tr = TRAINS[S.type]; setClockStart();
  geo.hsrUp = LINE_ID === "north" && S.tr.kind === "hsr"; if (geo.hsrUp) selectHsr(); profBase = null; updAphUI(); updHsrOpt();
  const a = geo.stations[S.from], b = geo.stations[S.to];
  S.dir = b.s >= a.s ? 1 : -1;
  traffic = TRAFFIC[-S.dir];   // ขบวนสวนวิ่งทิศตรงข้ามเราเสมอ (บนอีกราง)
  updClockUI();
  // ตำแหน่งเริ่ม: จุดจอดของสถานีต้นทาง · ต้นสาย (หัวลำโพง) ให้ท้ายขบวนพ้นปลายรางพอดี · ขากลับจากปลายสาย ให้ท้ายขบวนไม่เลยปลายราง
  resetRun(S.dir > 0 ? (a.s === 0 ? S.tr.length + 5 : stopMark(a)) : Math.min(stopMark(a), TOTAL - S.tr.length - 5));
  S.stops = stopsFor(); S.stopIdx = 0; S.atStation = a;
  world && world.setDir(S.dir);
  $("klSec").hidden = !(S.from === 0 && S.dir > 0 && a.n === "กรุงเทพ");
  world && world.setStartPlatform($("klSec").hidden ? 0 : S.klPlat);
  world && world.recenterAt(S.s);
  world && world.warm(S.s);
  big(`${S.tr.name}<br><small style="font-size:1.1rem">${a.n} → ${b.n}${S.dir < 0 ? " (ขากลับ)" : ""} · จอด ${S.stops.length} สถานี · ${(Math.abs(b.s - a.s) / 1000).toFixed(0)} กม.</small>`, 3500);
}
function jumpTo(s) {
  resetRun(s); S.atStation = null;
  S.stops = stopsFor().filter((st) => ahead(stopMark(st)) > 30); S.stopIdx = 0;
  world && world.recenterAt(S.s); world && world.warm(S.s);
}

/* ---------------- สลับเส้นทางลพบุรีระหว่างเล่น ----------------
   เปลี่ยนได้เมื่อทั้งขบวนยังอยู่นอกช่วงที่สองเส้นต่างกัน (ก่อนถึงจุดแยก) */
function lopSpan() {
  const len = TRAINS[S.type].length, lo = S.dir > 0 ? S.s - len : S.s;
  return { lo, hi: lo + len, sA: LOP.iA * STEP, sB: lopEnd(lopOn) };
}
function setLop(on) {
  if (!LOP || on === lopOn) return;
  const { lo, hi, sA, sB } = lopSpan();
  if (!(hi < sA - 100 || lo > sB + 100)) { flash("เปลี่ยนเส้นทางไม่ได้ — ขบวนผ่านจุดแยกลพบุรีเข้ามาแล้ว", "", 2800); return; }
  if (on && [S.from, S.to].some((i) => ["บ้านป่าหวาย", "ท่าแค"].includes(geo.stations[i].n))) { flash("ต้นทาง/ปลายทางอยู่บนเส้นเดิม — เปลี่ยนสถานีก่อน", "", 2800); return; }
  const done = new Set(S.stops.slice(0, S.stopIdx)), beyond = lo > sB;
  setLopData(on); if (geo.hsrUp) selectHsr();
  if (beyond) S.s += lopEnd(on) - sB;
  S.stops = stopsFor().filter((st) => !done.has(st) && ahead(stopMark(st)) > -25); S.stopIdx = 0;
  Object.assign(TRAFFIC, { [-1]: makeTraffic(LINE_ID, geo, TTN, -1), [1]: makeTraffic(LINE_ID, geo, TTN, 1) });
  traffic = TRAFFIC[-S.dir]; aiNow = traffic.at(clockNow());
  fillRoute(); drawRoute(); profBase = null; updLopUI();
  if (world) { world.reroute(); world.recenterAt(S.s); world.warm(S.s); }
  flash(on ? "เลือกทางยกระดับเลี่ยงเมืองลพบุรี (จอดลพบุรี 2)" : "เลือกเส้นเดิมเข้าตัวเมืองลพบุรี", "ok", 3000);
}
function updLopUI() { pressed("lopSel", "r", lopOn ? 1 : 0); }
// เตือนก่อนถึงจุดแยก 3 กม. ให้เลือกเส้นทาง
let lopWarned = false;
function lopHint() {
  if (!LOP) return;
  const { lo, hi, sA, sB } = lopSpan(), d = S.dir > 0 ? sA - hi : lo - sB;
  if (d > 3000 || d < 100) { lopWarned = false; return; }
  if (lopWarned) return;
  lopWarned = true;
  flash(`อีก ${(d / 1000).toFixed(1)} กม. ถึงแยกลพบุรี — ตอนนี้ไป${lopOn ? "ทางยกระดับเลี่ยงเมือง" : "เส้นเดิมเข้าเมือง"} (กด J เพื่อเปลี่ยน)`, "info", 6000);
}

/* ---------------- คีย์บอร์ด + จอยเกม ---------------- */
let held = { up: 0, dn: 0 }, repeatT = 0;
// ใช้ตำแหน่งปุ่มจริง (e.code) — คีย์บอร์ดภาษาไทยกด C ได้ "แ" ปุ่มลัดจะไม่ทำงานถ้าใช้ e.key
const keyOf = (e) => (e.code && e.code.startsWith("Key") ? e.code.slice(3).toLowerCase() : e.code && e.code.startsWith("Digit") ? e.code.slice(5) : e.code === "Space" ? " " : e.key.toLowerCase());
function moveLever(d) {
  if (S.derailed) return;
  if (S.ato) { S.ato = false; updAtoBtn(); flash("คนขับรับช่วงต่อ — ATO ปิด", "info"); }
  if (S.emer && d > 0) { S.emer = false; S.lever = -8; return; }
  S.lever = clamp(S.lever + d, -8, 8);
}
window.addEventListener("keydown", (e) => {
  if (e.target && e.target.closest && e.target.closest("select, input")) return;
  sfx.init();
  const k = keyOf(e);
  if (k === "arrowup" || k === "w") { if (!held.up) moveLever(1); held.up = 1; repeatT = 0.35; e.preventDefault(); }
  else if (k === "arrowdown" || k === "s") { if (!held.dn) moveLever(-1); held.dn = 1; repeatT = 0.35; e.preventDefault(); }
  else if (k === " ") { S.emer = true; S.ato = false; updAtoBtn(); flash("เบรกฉุกเฉิน!", "", 1500); e.preventDefault(); }
  else if (k === "0") { if (!S.derailed) { S.lever = 0; S.emer = false; } }
  else if (k === "h") sfx.horn();
  else if (k === "c") { const i = CAMS.indexOf(world ? world.mode : "cab"); setCam(CAMS[(i + 1) % CAMS.length]); }
  else if (k === "a") toggleAto();
  else if (k === "l") toggleLight();
  else if (k === "d") setDoors(!S.doorOpen);
  else if (k === "j") setLop(!lopOn);
  else if (k === "m") showMap($("mapWrap").hidden);
  else if (k === "tab") { showPanel($("panel").classList.contains("closed")); e.preventDefault(); }
});
window.addEventListener("keyup", (e) => { const k = keyOf(e); if (k === "arrowup" || k === "w") held.up = 0; if (k === "arrowdown" || k === "s") held.dn = 0; });
window.addEventListener("pointerdown", () => sfx.init(), { once: true });
let padPrev = [];
function pollPad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && [...pads].find(Boolean); if (!p) return;
  const b = (i) => p.buttons[i] && p.buttons[i].pressed, edge = (i) => b(i) && !padPrev[i];
  const rt = p.buttons[7] ? p.buttons[7].value : 0, lt = p.buttons[6] ? p.buttons[6].value : 0;
  if (rt > 0.1 || lt > 0.1) { if (S.ato) { S.ato = false; updAtoBtn(); } S.emer = false; S.lever = rt > lt ? Math.round(rt * 8) : -Math.round(lt * 8); }
  if (edge(0)) sfx.horn();
  if (edge(1)) { S.emer = true; S.ato = false; updAtoBtn(); }
  if (edge(3)) { const i = CAMS.indexOf(world.mode); setCam(CAMS[(i + 1) % CAMS.length]); }
  if (edge(2)) toggleAto();
  if (edge(4)) setDoors(!S.doorOpen);
  if (edge(12)) moveLever(1); if (edge(13)) moveLever(-1);
  padPrev = p.buttons.map((x) => x.pressed);
}

/* ---------------- วงรอบหลัก ---------------- */
let world = null, last = 0, hudT = 0, slowT = 0, warnT = 0;
// มุมเอียงเป้าหมายของตัวรถ: เอียงเข้าตามยกโค้ง + เอนออกตามแรงเหวี่ยงที่เหลือ (คิดจากความโค้งต่อเนื่อง)
// ขากลับ: ตัวรถหันกลับด้าน → ซ้าย/ขวาของรถสลับกับซ้าย/ขวาของแนวทาง จึงคูณทิศ
// ตัวรถเอียงตามหน้าตัดราง (geo.bank) ตรงกับรางในฉากพอดี + เอนออกนอกโค้งเล็กน้อยตามแรงเหวี่ยงที่ยกโค้งชดเชยไม่หมด (สปริงช่วงล่าง)
const rollFor = (s) => {
  const k = geo.curvS(s), c = geo.cant(s), sg = Math.sign(k) || Math.sign(c) || 1;
  const au = sg * (S.v * S.v * k - c);   // แรงเหวี่ยงเหลือ (+ = ออกนอกโค้ง)
  const tilt = hsrTilt && S.tr && S.tr.kind === "hsr" ? -sg * clamp((au - 0.3) / G, 0, 0.05) : 0;   // เอียงตัวรถเข้าโค้งเพิ่ม (สูงสุด ~2.9°)
  return S.dir * (-geo.bank(s) + sg * clamp(au, -2, 3) / G * 0.12 + tilt);
};
function frame(now) {
  requestAnimationFrame(frame);
  const dtR = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (!(dtR > 0)) return;
  // คันบังคับค้างปุ่ม
  if (held.up || held.dn) { repeatT -= dtR; if (repeatT <= 0) { moveLever(held.up ? 1 : -1); repeatT = 0.16; } }
  pollPad(dtR);
  // จำลองแบบละเอียด (ขั้นละไม่เกิน 0.05 วินาที) × เร่งเวลา
  let rem = dtR * S.warp;
  while (rem > 1e-6) { const h = Math.min(0.05, rem); if (S.ato) runAto(); stepPhysics(h); checkStops(h); rem -= h; }
  // คำเตือนแรงเหวี่ยง/ล้อฟรี
  warnT -= dtR;
  if (warnT <= 0 && !S.derailed) {
    if (S.au > S.auLim * 0.8) { flash(`อันตราย! แรงเหวี่ยง ${S.au.toFixed(2)} ม./วิ² ใกล้ขีดพลิกคว่ำ ${S.auLim.toFixed(2)} — ลดความเร็วด่วน`, "", 1200); sfx.beep(); warnT = 0.6; }
    else if (S.au > comfortNow()) { flash(`แรงเหวี่ยงเกินระดับสบาย (${S.au.toFixed(2)} > ${comfortNow().toFixed(2)}) — ผู้โดยสารเซ`, "info", 1200); warnT = 1.5; }
    else if (S.sand) { flash(S.slip ? "ล้อฟรี – กำลังโรยทราย (ยังลื่นอยู่ ลดคันเร่ง)" : "ล้อฟรี – กำลังโรยทราย ล้อจับรางแล้ว", "info", 1200); warnT = 0.4; }
    else if (S.slip) { flash("ล้อฟรี! ลดกำลังลง (แรงฉุดเกินแรงยึดเกาะ)", "info", 1200); warnT = TRAINS[S.type].kind === "diesel" ? 0.4 : 1.5; }
    else if (S.lever > 0 && (S.doorOpen || S.doorT > 0)) { flash("ประตูยังไม่ปิด — ระบบตัดกำลังขับเคลื่อน", "", 1200); warnT = 1.5; }
    else if (S.slide) { flash("ล้อไถล! เบรกแรงเกินแรงยึดเกาะ ระยะเบรกจะยาวขึ้น", "info", 1200); warnT = 1.5; }
  }
  sfx.update(dtR);
  aiNow = traffic.at(clockNow());
  if (world) world.update(dtR, { s: S.s, dir: S.dir, v: S.v, trainKey: trainKey(), train: TRAINS[S.type], rollFor, derailed: S.derailed, door: S.doorT, sand: S.sand, ai: aiNow, warp: S.warp, term: S.atStation === geo.stations[S.to] });
  drawSpeedo();
  hudT -= dtR; slowT -= dtR;
  if (hudT <= 0) { hudT = 0.12; drawReadouts(); drawNext(); updLightBtn(); }
  if (slowT <= 0) { slowT = 0.5; syncTod(); drawPhys(); drawAhead(); updMap(); drawProfile(); lopHint(); }
}
// ตึกจริงตามแนวทาง (OpenStreetMap) — เรียงตามระยะทาง s เพื่อดึงเฉพาะช่วงที่กำลังสร้างฉาก
async function loadBuildings() {
  try {
    const { BLD } = await import(LINES[LINE_ID].bld);
    const n = BLD.h.length, s = new Float64Array(n), x = new Float64Array(n), y = new Float64Array(n), o = new Int32Array(n + 1);
    let a = 0, b = 0, c = 0;
    for (let i = 0; i < n; i++) { a += BLD.s[i]; b += BLD.x[i]; c += BLD.y[i]; s[i] = a; x[i] = b / 10; y[i] = c / 10; o[i + 1] = o[i] + BLD.n[i]; }
    return { n, s, x, y, o, h: BLD.h.map((v) => v / 10), p: BLD.p, k: BLD.k, lat0: BLD.lat0, lon0: BLD.lon0, kx: Math.cos(BLD.lat0 * Math.PI / 180) * 111320 };
  } catch (e) { console.warn("buildings", e); return null; }
}
function lowerBound(arr, v) { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } return lo; }
function countBld(b, s0, s1) { return b ? lowerBound(b.s, s1) - lowerBound(b.s, s0) : 0; }
// ถนนจริงรอบทางแยกต่างระดับ (ใส่ไว้ในข้อมูลสาย) → ผูกแต่ละเส้นกับระยะ s ที่ใกล้ที่สุด เพื่อสร้างพร้อมชิ้นฉากนั้น
function roadsFor() {
  if (!LINE.rd) return [];
  return LINE.rd.map((r) => {
    const pts = r.lat.map((la, i) => [la / 1e6, r.lon[i] / 1e6]), m = pts[Math.floor(pts.length / 2)];
    let best = 0, bd = Infinity;
    for (let i = 0; i < N; i++) { const d = (LAT[i] - m[0]) ** 2 + ((LON[i] - m[1]) * 0.97) ** 2; if (d < bd) { bd = d; best = i; } }
    const s = best * STEP;
    return { pts, h: r.h, w: r.w, m: r.m, s, ci: Math.floor(s / 400) };
  });
}
// ทางแยกที่อุรุพงษ์: ทางรถไฟสายตะวันออก (ระดับดิน) แยกออกไปข้างทางลาดขึ้นทางยกระดับ
function branchFor() {
  if (LINE_ID !== "arl") return null;
  const u = geo.stations.find((st) => st.n === "อุรุพงษ์");
  return u ? { s0: u.s + 10, s1: u.s + 2600, div: 220, off: 9, side: 1 } : null;
}
async function start() {
  document.querySelector("h1 .t").textContent = "จำลองขับรถไฟ" + LINES[LINE_ID].name;
  document.title = "จำลองขับรถไฟ" + LINES[LINE_ID].name;
  $("line").innerHTML = Object.entries(LINES).map(([k, l]) => `<option value="${k}"${k === LINE_ID ? " selected" : ""}>${l.name}</option>`).join("");
  $("line").addEventListener("change", () => { QS.set("line", $("line").value); location.search = QS.toString(); });
  pressed("trains", "k", S.type);
  buildPanel(); initMap(); updAtoBtn();
  try {
    const mod = await import("./train_sim_3d.js?v=20261202-11");
    const bld = await loadBuildings();
    const branch = branchFor();
    // สายสนามบินอยู่ในเขตกรุงเทพฯ ทั้งสาย → ฉากเมืองตลอด (ช่วงที่ OSM มีตึกน้อยจะเติมตึกให้) · สายเหนือตัดสินจากจำนวนตึก
    // สถานีสุวรรณภูมิ (ใต้ดิน): โถงใหญ่ ชานชาลายาวตั้งแต่ปลายทางลาด (31,720) ถึงปลายราง
    const grand = LINE_ID === "arl" ? { name: "สุวรรณภูมิ", s0: 31720, s1: TOTAL - 6 } : null;
    const xb = LINE.xb ? { n: LINE.xb.n, e: LINE.xb.e, side: LINE.xb.side, dbl: LINE.xb.dbl, s: LINE.xb.s, lat: LINE.xb.lat.map((v) => v / 1e6), lon: LINE.xb.lon.map((v) => v / 1e6) } : null;   // ชุมทางยมราช: อีกสายที่แยกออกไป
    const term = geo.stations[0] && geo.stations[0].n === "กรุงเทพ" ? { name: "กรุงเทพ" } : null;   // สถานีหัวลำโพง (จุดเริ่ม)
    world = mod.createWorld($("view"), { geo, bld, branch, grand, xb, term, loco: createLocoBuilder, airport: LINE_ID === "north" ? createAirport : null, suvarnabhumi: LINE_ID === "arl" ? createSuvarnabhumi : null, ayutthaya: LINE_ID === "north" ? createAyutthaya : null, lopburi: LINE_ID === "north" ? createLopburi : null, lopShops: SHOPS_LOPBURI, towns: LINE_ID === "north", via: VIA, roads: roadsFor(), urban: (a, b) => LINE_ID === "arl" || countBld(bld, a, b) > 25, electric: () => !!TRAINS[S.type].electric });
    window.addEventListener("resize", () => world.resize());
    world.setEnv({ tod: S.tod, wx: S.wx });
  } catch (e) { console.error(e); flash("โหลดกราฟิก 3 มิติไม่สำเร็จ — ยังขับได้จากหน้าปัดและแผนที่", "", 6000); }
  restart();
  $("loading").hidden = true;
  if (new URLSearchParams(location.search).get("debug") === "1") window.__train = { S, geo, TRAINS, jumpTo, restart, traffic, aiNow: () => aiNow, world: () => world, sim(sec) { for (let t = 0; t < sec; t += 0.05) { if (S.ato) runAto(); stepPhysics(0.05); checkStops(0.05); } } };
  requestAnimationFrame(frame);
}
requireLogin(() => start());
