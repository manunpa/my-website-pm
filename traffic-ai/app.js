// Traffic AI Vision (web) - runs entirely in the browser. No server, no cost.
const $ = id => document.getElementById(id);
const vid = $('v'), cv = $('c'), ctx = cv.getContext('2d');

const VEH = { car: 'รถยนต์', motorcycle: 'มอเตอร์ไซค์', bus: 'รถบัส', truck: 'รถบรรทุก' };
// other COCO classes we can use
const OTHER = {
  person: { k: 'person', th: 'คน', c: '#f97316' },
  bicycle: { k: 'bicycle', th: 'จักรยาน', c: '#0d9488' },
  'traffic light': { k: 'light', th: 'ไฟจราจร', c: '#ca8a04' },
  'cell phone': { k: 'phone', th: 'มือถือ', c: '#9333ea' },
};
// all other COCO-SSD classes, grouped (each group is one toggle button)
const GROUPS = {
  g_animal: { th: 'สัตว์', c: '#b45309', cls: { bird: 'นก', cat: 'แมว', dog: 'หมา', horse: 'ม้า', sheep: 'แกะ', cow: 'วัว', elephant: 'ช้าง', bear: 'หมี', zebra: 'ม้าลาย', giraffe: 'ยีราฟ' } },
  g_vehicle2: { th: 'ยานพาหนะอื่น', c: '#0369a1', cls: { airplane: 'เครื่องบิน', train: 'รถไฟ', boat: 'เรือ' } },
  g_road: { th: 'ป้าย/ของริมถนน', c: '#be123c', cls: { 'stop sign': 'ป้ายหยุด', 'fire hydrant': 'หัวจ่ายน้ำดับเพลิง', 'parking meter': 'เครื่องเก็บค่าจอด', bench: 'ม้านั่ง' } },
  g_carry: { th: 'ของพกพา', c: '#7c3aed', cls: { backpack: 'เป้', umbrella: 'ร่ม', handbag: 'กระเป๋าถือ', tie: 'เนคไท', suitcase: 'กระเป๋าเดินทาง' } },
  g_sport: { th: 'กีฬา', c: '#15803d', cls: { frisbee: 'จานร่อน', skis: 'สกี', snowboard: 'สโนว์บอร์ด', 'sports ball': 'ลูกบอล', kite: 'ว่าว', 'baseball bat': 'ไม้เบสบอล', 'baseball glove': 'ถุงมือเบสบอล', skateboard: 'สเกตบอร์ด', surfboard: 'กระดานโต้คลื่น', 'tennis racket': 'ไม้เทนนิส' } },
  g_kitchen: { th: 'ของใช้ในครัว', c: '#0f766e', cls: { bottle: 'ขวด', 'wine glass': 'แก้วไวน์', cup: 'ถ้วย/แก้ว', fork: 'ส้อม', knife: 'มีด', spoon: 'ช้อน', bowl: 'ชาม' } },
  g_food: { th: 'อาหาร', c: '#c2410c', cls: { banana: 'กล้วย', apple: 'แอปเปิล', sandwich: 'แซนด์วิช', orange: 'ส้ม', broccoli: 'บรอกโคลี', carrot: 'แครอท', 'hot dog': 'ฮอตดอก', pizza: 'พิซซ่า', donut: 'โดนัท', cake: 'เค้ก' } },
  g_furn: { th: 'เฟอร์นิเจอร์', c: '#a16207', cls: { chair: 'เก้าอี้', couch: 'โซฟา', 'potted plant': 'ต้นไม้กระถาง', bed: 'เตียง', 'dining table': 'โต๊ะ', toilet: 'โถส้วม' } },
  g_elec: { th: 'อิเล็กทรอนิกส์', c: '#4338ca', cls: { tv: 'ทีวี', laptop: 'แล็ปท็อป', mouse: 'เมาส์', remote: 'รีโมต', keyboard: 'คีย์บอร์ด', microwave: 'ไมโครเวฟ', oven: 'เตาอบ', toaster: 'เครื่องปิ้งขนมปัง', refrigerator: 'ตู้เย็น' } },
  g_misc: { th: 'ของใช้อื่นๆ', c: '#64748b', cls: { book: 'หนังสือ', clock: 'นาฬิกา', vase: 'แจกัน', scissors: 'กรรไกร', 'teddy bear': 'ตุ๊กตาหมี', 'hair drier': 'ไดร์เป่าผม', toothbrush: 'แปรงสีฟัน' } },
};
const GKEYS = Object.keys(GROUPS);
// เลือกชนิดที่จะสแนปภาพ (เปิด Full = สแนปทุกอย่าง)
const SNAPK = [['vehicle', 'รถ'], ['person', 'คน'], ['bicycle', 'จักรยาน'], ['light', 'ไฟจราจร'], ['phone', 'มือถือ'], ['face', 'ใบหน้า'], ['event', 'เหตุการณ์ผิดปกติ'], ...GKEYS.map(k => [k, GROUPS[k].th])];
let snapSel = { vehicle: 1, face: 1, event: 1 };
try { const j = JSON.parse(localStorage.getItem('argus-snapsel') || 'null'); if (j) snapSel = j; } catch (e) {}
const snapAllow = k => !!snapSel[k];
function paintSnapSel() { document.querySelectorAll('#snapChips .chip').forEach(b => b.classList.toggle('on', !!snapSel[b.dataset.sk])); try { localStorage.setItem('argus-snapsel', JSON.stringify(snapSel)); } catch (e) {} }
function setSnapAll(v) { snapSel = {}; if (v) SNAPK.forEach(([k]) => snapSel[k] = 1); paintSnapSel(); }
for (const k in GROUPS) for (const c in GROUPS[k].cls) OTHER[c] = { k, th: GROUPS[k].cls[c], c: GROUPS[k].c };
const FEATS = ['vehicle', 'person', 'bicycle', 'light', 'face', 'drowsy', 'yawn', 'lookaway', 'phone', 'scene', ...GKEYS];
const on = { vehicle: true }; // enabled detections
const faceNeeded = () => on.face || on.drowsy || on.yawn || on.lookaway;
const driverNeeded = () => on.drowsy || on.yawn || on.lookaway;

let facing = 'environment', isScreen = false;
let model = null, running = false, isFile = false, stream = null;
let tracks = [], nextId = 1, heat = null, heatOn = false;
let stats, records = [];
let others = [], cur = { person: 0, bicycle: 0, light: 0, phone: 0 };
let faces = [], faceAssign = [], ftracks = [], fnext = 1, pIn = 0, pOut = 0;
let zone = null, drawZone = false, zoneHit = false;
let peopleLog = [], lastCount = -1, snaps = [], lastSnap = 0, lastBeep = 0;
let events = [], evCount = { drowsy: 0, yawn: 0, away: 0, phone: 0, park: 0, animal: 0, zone: 0 }, lastPhoneEv = -99, lastLm = 0;
let sessionStart = Date.now(), maxFaces = 0;
let lastT = 0, frames = 0, fpsT = performance.now();
let hours = {}, lanes = [], laneSeq = 1, drawMode = null, drawTmp = null;
let lastSig = '', lastLaneHtml = '', lastChartT = 0;
let LN = { A: { x1: 0, y1: 0.4, x2: 1, y2: 0.4 }, B: { x1: 0, y1: 0.7, x2: 1, y2: 0.7 } }, cvReady = false, SRC = vid, calTmp = null, gain = 1, lastGainT = 0;
let objNow = {}, animalLast = {}, lastObjHtml = '', nz = [], nzSeq = 1, lastSrc = null, mobilenetM = null, sceneBusy = false, lastScene = 0, sceneRes = null;
let mvPrev = null, mvScore = 0, idleSince = 0, lastHeavy = 0, idleMode = false;
let shPc = null, shDc = null, shTimer = null, shRole = '';
let clips = [], recs = [null, null], lastClipT = -99999, lastCross = performance.now(), idleFired = false, ruleFired = {}, dragLine = null;
const LANE_COL = ['#06b6d4', '#84cc16', '#f43f5e', '#a855f7', '#eab308', '#14b8a6'];
function hourKey(d) { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:00`; }
function hb() { const k = hourKey(new Date()); return hours[k] || (hours[k] = { count: 0, types: {}, sN: 0, sSum: 0, sMax: 0, over: 0, pin: 0, pout: 0, maxFaces: 0, ev: 0, lane: {} }); }

function resetStats(keepHours) {
  stats = { count: 0, over: 0, speeds: [], types: {} };
  records = []; $('log').innerHTML = ''; $('events').innerHTML = ''; events = [];
  evCount = { drowsy: 0, yawn: 0, away: 0, phone: 0, park: 0, animal: 0, zone: 0 };
  tracks = []; nextId = 1; heat = null; sessionStart = Date.now(); maxFaces = 0;
  ftracks = []; pIn = pOut = 0; peopleLog = []; lastCount = -1;
  if (!keepHours) hours = {}; lanes.forEach(l => { l.in = 0; l.out = 0; }); lastSig = '';
  render();
}
resetStats();
try { const h = JSON.parse(localStorage.getItem('argus-hours') || 'null'); if (h && typeof h === 'object') hours = h; } catch (e) {}

let msgT = null;
const msg = t => { $('msg').textContent = t || ''; clearTimeout(msgT); if (t && !t.includes('กำลัง')) msgT = setTimeout(() => $('msg').textContent = '', 7000); };
const setSt = (t, live) => { $('st').textContent = t; $('st').classList.toggle('live', !!live); };
const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

// ---------------- models ----------------
async function loadModel() {
  if (model) return;
  $('mdl').textContent = 'กำลังโหลดโมเดล...';
  await tf.ready();
  model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
  $('mdl').textContent = 'โมเดลพร้อม (COCO-SSD)';
}
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
let vision = null, faceDet = null, landmarker = null;
async function loadVision() {
  if (vision) return vision;
  const m = await import(MP + '/vision_bundle.mjs');
  vision = { m, fs: await m.FilesetResolver.forVisionTasks(MP + '/wasm') };
  return vision;
}
async function ensureFace() {
  if (faceDet) return;
  await loadVision();
  faceDet = await vision.m.FaceDetector.createFromOptions(vision.fs, {
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' },
    runningMode: 'IMAGE', minDetectionConfidence: 0.35 });
}
async function ensureLandmarker() {
  if (landmarker) return;
  await loadVision();
  landmarker = await vision.m.FaceLandmarker.createFromOptions(vision.fs, {
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task' },
    runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.3, minFacePresenceConfidence: 0.3 });
}

// ---------------- feature toggles ----------------
function paintFeat(k) { const b = document.querySelector(`[data-feat="${k}"]`); if (b) b.classList.toggle('on', !!on[k]); }
async function setFeat(k, val) {
  if (val) {
    try {
      if (k === 'face' || k === 'drowsy' || k === 'yawn' || k === 'lookaway') { msg('กำลังโหลดโมเดลใบหน้า...'); await ensureFace(); }
      if (k === 'drowsy' || k === 'yawn' || k === 'lookaway') await ensureLandmarker();
      if (k === 'scene') { msg('กำลังโหลดโมเดลภาพรวม (MobileNet)...'); await ensureScene(); }
      msg('');
    } catch (e) { msg('โหลดโมเดลไม่ได้: ' + e.message); return false; }
  }
  on[k] = val; paintFeat(k); render();
  return true;
}
document.querySelectorAll('[data-feat]').forEach(b => b.onclick = () => setFeat(b.dataset.feat, !on[b.dataset.feat]));
$('bAll').onclick = async () => {
  setSnapAll(true);
  let ok = true;
  for (const k of FEATS) ok = (await setFeat(k, true)) && ok;
  if (ok) msg('เปิดทุกฟังก์ชันแล้ว (อาจช้าลงเล็กน้อย)');
};
$('bNone').onclick = () => { FEATS.forEach(k => { on[k] = false; paintFeat(k); }); faces = []; others = []; render(); };

// ---------------- sources ----------------
// มือถือ: เปิดกล้องแล้วแสดงเต็มจอแบบแอปกล้อง (กด "ย่อ" เพื่อกลับไปหน้าตั้งค่า)
const isMobile = () => window.matchMedia('(max-width:700px)').matches;
function camFull(on) { $('stage').classList.toggle('camfull', on); document.body.classList.toggle('camon', on); }
$('cbShrink').onclick = () => camFull(false);
$('cbStop').onclick = () => $('bStop').click();
$('cbSwitch').onclick = () => $('bSwitch').click();
function stopAll() {
  camFull(false);
  running = false; keepAwake(false);
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  vid.pause(); vid.removeAttribute('src'); vid.srcObject = null;
  setSt('หยุด', false);
}

async function start(fromFile, screen) {
  try {
    stopAll(); msg('');
    isFile = fromFile; isScreen = !!screen; lastSrc = { fromFile, screen: !!screen };
    if (screen) {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
      stream.getVideoTracks()[0].addEventListener('ended', stopAll);
      vid.srcObject = stream;
    } else if (!fromFile) {
      // ขอความละเอียดสูงสุดเท่าที่กล้องให้ได้ (เดิมขอแค่ 1280 เลยดูไม่คมเท่าแอปกล้อง)
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 3840 }, height: { ideal: 2160 }, frameRate: { ideal: 30 } }, audio: false });
      try { const tr = stream.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {}; if (cap.focusMode && cap.focusMode.includes('continuous')) await tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}
      vid.srcObject = stream;
    }
    if (fromFile) { msg('กำลังโหลดโมเดล...'); await loadModel(); msg(''); }
    await vid.play();
    if (!fromFile) { msg('กำลังโหลดโมเดล...'); await loadModel(); msg(''); }
    cv.width = vid.videoWidth; cv.height = vid.videoHeight; cvReady = true; fixFractions();
    heat = new Float32Array(Math.ceil(cv.width / 16) * Math.ceil(cv.height / 16));
    tracks = []; otracks = []; running = true; setSt('กำลังตรวจจับ', true); keepAwake(true); lastCross = performance.now(); idleFired = false;
    loop(); viewLoop();
    if (!fromFile && !screen && isMobile()) camFull(true);
  } catch (e) {
    msg('เริ่มไม่ได้: ' + e.message + (location.protocol === 'http:' && location.hostname !== 'localhost' ? ' (กล้องต้องใช้ HTTPS)' : ''));
    setSt('ผิดพลาด', false);
  }
}

// ---------------- A/B lines (can be diagonal) ----------------
const lpx = id => { const L = LN[id], W = cv.width, H = cv.height; return { x1: L.x1 * W, y1: L.y1 * H, x2: L.x2 * W, y2: L.y2 * H }; };
const sideOf = (l, x, y) => (l.x2 - l.x1) * (y - l.y1) - (l.y2 - l.y1) * (x - l.x1);
function crosses(l, x0, y0, x1, y1) {
  const s0 = sideOf(l, x0, y0), s1 = sideOf(l, x1, y1);
  if (!(s0 * s1 < 0)) return false;
  const u = s0 / (s0 - s1), px = x0 + u * (x1 - x0), py = y0 + u * (y1 - y0), dx = l.x2 - l.x1, dy = l.y2 - l.y1;
  const t = ((px - l.x1) * dx + (py - l.y1) * dy) / (dx * dx + dy * dy);
  return t >= -0.02 && t <= 1.02;
}
function syncSlider(id) { const L = LN[id]; $(id === 'A' ? 'ya' : 'yb').value = Math.max(5, Math.min(95, Math.round((L.y1 + L.y2) / 2 * 100))); }
function setMid(id) {
  const L = LN[id], d = $(id === 'A' ? 'ya' : 'yb').value / 100 - (L.y1 + L.y2) / 2;
  L.y1 = Math.max(0, Math.min(1, L.y1 + d)); L.y2 = Math.max(0, Math.min(1, L.y2 + d));
}
$('ya').addEventListener('input', () => setMid('A')); $('yb').addEventListener('input', () => setMid('B'));
function fixFractions() {
  const f = o => { if (o && o.fr) { o.x *= cv.width; o.w *= cv.width; o.y *= cv.height; o.h *= cv.height; delete o.fr; } };
  lanes.forEach(f); nz.forEach(f); f(zone);
}

// ---------------- night mode (enhanced source for detection + display) ----------------
const enh = document.createElement('canvas'), enhCtx = enh.getContext('2d');
const smCv = document.createElement('canvas'); smCv.width = 32; smCv.height = 24; const smCtx = smCv.getContext('2d', { willReadFrequently: true });
function autoGain() {
  const t = performance.now();
  if (t - lastGainT > 1000) {
    lastGainT = t; smCtx.drawImage(vid, 0, 0, 32, 24); const d = smCtx.getImageData(0, 0, 32, 24).data; let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    const mean = sum / (d.length / 4) || 1, target = Math.max(1, Math.min(3.5, 115 / mean));
    gain += (target - gain) * 0.4; $('nInfo').textContent = `ความสว่างเดิม ${mean.toFixed(0)}/255 → ปรับอัตโนมัติ ×${gain.toFixed(1)}`;
  }
  return gain;
}
function prepSrc() {
  if (!$('night').checked || !cv.width) { SRC = vid; return; }
  if (enh.width !== cv.width || enh.height !== cv.height) { enh.width = cv.width; enh.height = cv.height; }
  const br = $('nAuto').checked ? autoGain() : $('nBright').value / 100;
  enhCtx.filter = `brightness(${br}) contrast(${$('nContrast').value / 100})`;
  enhCtx.drawImage(vid, 0, 0, enh.width, enh.height); SRC = enh;
}

// ---------------- face blur (privacy) ----------------
const pxCv = document.createElement('canvas');
function pixelate(c2d, x, y, w, h) {
  const W = c2d.canvas.width, H = c2d.canvas.height, x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y)), x1 = Math.min(W, Math.ceil(x + w)), y1 = Math.min(H, Math.ceil(y + h));
  const ww = x1 - x0, hh = y1 - y0; if (ww < 4 || hh < 4) return;
  const sw = Math.max(2, Math.round(ww / 10)), sh = Math.max(2, Math.round(hh / 10));
  pxCv.width = sw; pxCv.height = sh; pxCv.getContext('2d').drawImage(c2d.canvas, x0, y0, ww, hh, 0, 0, sw, sh);
  const old = c2d.imageSmoothingEnabled; c2d.imageSmoothingEnabled = false; c2d.drawImage(pxCv, 0, 0, sw, sh, x0, y0, ww, hh); c2d.imageSmoothingEnabled = old;
}

// ---------------- vehicle tracking + speed ----------------
const iou = (a, b) => {
  const x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]);
  const x2 = Math.min(a[0] + a[2], b[0] + b[2]), y2 = Math.min(a[1] + a[3], b[1] + b[3]);
  const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return i / (a[2] * a[3] + b[2] * b[3] - i || 1);
};

function track(dets, now) {
  const used = new Set();
  for (const t of tracks) {
    let best = null, bi = 0.2;
    // fast cars: also match against the box predicted from last velocity, plus nearest-centre fallback
    const vx = t.vx || 0, vy = t.vy || 0, pr = [t.box[0] + vx * (t.miss + 1), t.box[1] + vy * (t.miss + 1), t.box[2], t.box[3]];
    dets.forEach((d, i) => { if (used.has(i)) return; const s = Math.max(iou(t.box, d.bbox), iou(pr, d.bbox)); if (s > bi) { bi = s; best = i; } });
    if (best === null && t.seen >= 2) {
      let bd = t.box[2] * 1.6;
      dets.forEach((d, i) => { if (used.has(i) || d.class !== t.cls) return; const dx = d.bbox[0] + d.bbox[2] / 2 - (pr[0] + pr[2] / 2), dy = d.bbox[1] + d.bbox[3] / 2 - (pr[1] + pr[3] / 2), dd = Math.hypot(dx, dy); if (dd < bd) { bd = dd; best = i; } });
    }
    if (best !== null) {
      used.add(best); const d = dets[best];
      t.vx = d.bbox[0] - t.box[0]; t.vy = d.bbox[1] - t.box[1]; t.vx /= (t.miss + 1); t.vy /= (t.miss + 1);
      t.prevCy = t.cy; t.prevCx = t.cx; t.box = d.bbox; t.cy = d.bbox[1] + d.bbox[3]; t.cx = d.bbox[0] + d.bbox[2] / 2; // bottom edge = road contact
      t.cls = d.class; t.miss = 0; t.seen++;
    } else t.miss++;
  }
  dets.forEach((d, i) => {
    if (used.has(i)) return;
    const cy = d.bbox[1] + d.bbox[3];
    const cx = d.bbox[0] + d.bbox[2] / 2;
    tracks.push({ id: nextId++, box: d.bbox, cy, prevCy: cy, cx, prevCx: cx, cls: d.class, miss: 0, seen: 1, tA: null, tB: null, speed: null, counted: false });
  });
  tracks = tracks.filter(t => t.miss < 8);

  const lA = lpx('A'), lB = lpx('B'), rs = +$('ruleStop').value;
  const dist = +$('dist').value, lim = +$('lim').value;
  for (const t of tracks) {
    if (t.miss) continue;
    if (!t.snapped && t.seen >= 3 && snapAllow('vehicle') && $('snapCar').value === 'all') { // seen a vehicle -> snapshot (speed added when measured)
      t.snapped = true; const [bx, by, bw, bh] = t.box;
      saveFaceCrop({ originX: bx, originY: by, width: bw, height: bh }, 'car_seen', `พบ${VEH[t.cls] || t.cls} #${t.id}`, 'ยานพาหนะ/' + (VEH[t.cls] || t.cls));
    }
    const cross = l => crosses(l, t.prevCx, t.prevCy, t.cx, t.cy);
    const still = (rs > 0 || nz.length) ? stillUpdate(t, now) : false;
    if (rs > 0 && still) parkCheck(t, now, rs);
    if (cross(lA) && t.tA === null) {
      t.tA = now;
      if (!t.counted) { t.counted = true; lastCross = performance.now(); idleFired = false; stats.count++; stats.types[t.cls] = (stats.types[t.cls] || 0) + 1; const b = hb(); b.count++; b.types[t.cls] = (b.types[t.cls] || 0) + 1; }
    }
    if (cross(lB) && t.tB === null) t.tB = now;
    if (t.tA !== null && t.tB !== null && t.speed === null) {
      const dt = Math.abs(t.tB - t.tA);
      if (dt > 0.05) {
        t.speed = dist / dt * 3.6;
        const over = t.speed > lim;
        if (over) clipEvent('over', 'ขับเร็วเกินกำหนด ' + t.speed.toFixed(0) + ' กม./ชม.');
        { const sm = $('snapCar').value;
          if (snapAllow('vehicle') && (sm === 'all' || (sm === 'over' && over))) { const [bx, by, bw, bh] = t.box; saveFaceCrop({ originX: bx, originY: by, width: bw, height: bh }, over ? 'car_over' : 'car', `${VEH[t.cls] || t.cls} #${t.id} ${t.speed.toFixed(0)} กม./ชม.${over ? ' (เกิน)' : ''}`, 'ยานพาหนะ/' + (VEH[t.cls] || t.cls)); } }
        stats.speeds.push(t.speed); if (over) stats.over++;
        { const b = hb(); b.sN++; b.sSum += t.speed; b.sMax = Math.max(b.sMax, t.speed); if (over) b.over++; }
        records.push({ time: new Date().toLocaleTimeString('th-TH'), id: t.id, type: t.cls, speed: t.speed.toFixed(1), over });
        const row = document.createElement('div'); if (over) row.className = 'bad';
        row.innerHTML = `<span>#${t.id} ${VEH[t.cls] || t.cls}</span><span>${t.speed.toFixed(1)} กม./ชม.</span>`;
        $('log').prepend(row);
      }
    }
  }
}

function animalLogic(list, now) {
  for (const d of list) {
    if (!GROUPS.g_animal.cls[d.class] || now - (animalLast[d.class] ?? -99) < 10) continue;
    animalLast[d.class] = now;
    addEvent('animal', '(' + GROUPS.g_animal.cls[d.class] + ')', { originX: d.bbox[0], originY: d.bbox[1], width: d.bbox[2], height: d.bbox[3] });
  }
}
function stillUpdate(t, now) {
  const mx = t.box[0] + t.box[2] / 2, my = t.box[1] + t.box[3] / 2;
  if (!t.ref || Math.hypot(mx - t.ref.x, my - t.ref.y) > cv.width * 0.02) { t.ref = { x: mx, y: my }; t.still = now; return false; }
  return true;
}
function parkCheck(t, now, rs) {
  const mx = t.box[0] + t.box[2] / 2, my = t.box[1] + t.box[3] / 2;
  if (t.parked || t.seen < 5 || now - t.still < rs) return;
  if (zone && $('stopZone').checked && !(mx > zone.x && mx < zone.x + zone.w && my > zone.y && my < zone.y + zone.h)) return;
  t.parked = true;
  addEvent('park', `(#${t.id} ${VEH[t.cls] || t.cls} จอดนิ่ง ${rs} วินาที)`, { originX: t.box[0], originY: t.box[1], width: t.box[2], height: t.box[3] });
}

// ---------------- restricted zones (no parking / no entry, with schedule) ----------------
const hhmm = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
function nzActive(z) { const d = new Date(), n = d.getHours() * 60 + d.getMinutes(), a = hhmm(z.from), b = hhmm(z.to); return a <= b ? n >= a && n <= b : n >= a || n <= b; }
function nzLogic(now) {
  for (const z of nz) {
    z.hit = false; if (!nzActive(z)) continue;
    const inside = (x, y) => x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;
    const fire = (txt, bb) => addEvent('zone', `(${z.name}: ${txt})`, { originX: bb[0], originY: bb[1], width: bb[2], height: bb[3] });
    for (const t of tracks) {
      if (t.miss || !inside(t.box[0] + t.box[2] / 2, t.box[1] + t.box[3])) continue;
      z.hit = true; t.nz = t.nz || {}; if (t.nz[z.id]) continue;
      if (z.mode === 'enter') { t.nz[z.id] = 1; fire(`${VEH[t.cls] || t.cls} #${t.id} เข้าโซน`, t.box); }
      else if (t.seen >= 5 && t.still != null && now - t.still >= z.sec) { t.nz[z.id] = 1; fire(`${VEH[t.cls] || t.cls} #${t.id} จอดเกิน ${z.sec} วินาที`, t.box); }
    }
    if (z.mode === 'enter') for (const d of others) if (d.class === 'person' && inside(d.bbox[0] + d.bbox[2] / 2, d.bbox[1] + d.bbox[3])) {
      z.hit = true; if (now - (z.lastP ?? -99) > 10) { z.lastP = now; fire('มีคนเข้าโซน', d.bbox); }
    }
  }
}
function renderNz() {
  $('nzList').innerHTML = nz.map(z => `<div style="border:1px solid var(--line);border-radius:8px;padding:6px;margin:6px 0;font-size:13px;display:flex;flex-wrap:wrap;gap:6px;align-items:center"><b>${z.name}</b>
    <select data-nz="${z.id}" data-f="mode"><option value="park"${z.mode === 'park' ? ' selected' : ''}>ห้ามจอด</option><option value="enter"${z.mode === 'enter' ? ' selected' : ''}>ห้ามเข้า</option></select>
    <input type="time" data-nz="${z.id}" data-f="from" value="${z.from}"> – <input type="time" data-nz="${z.id}" data-f="to" value="${z.to}">
    ${z.mode === 'park' ? `จอดเกิน <input type="number" data-nz="${z.id}" data-f="sec" value="${z.sec}" min="5" style="width:64px"> วินาที` : ''}
    <button data-nzdel="${z.id}">ลบ</button></div>`).join('');
}
$('nzList').addEventListener('change', e => { const z = nz.find(q => q.id == e.target.dataset.nz), f = e.target.dataset.f; if (!z || !f) return; z[f] = f === 'sec' ? Math.max(5, +e.target.value || 60) : e.target.value; if (f === 'mode') renderNz(); });
$('nzList').addEventListener('click', e => { const id = e.target.dataset.nzdel; if (id) { nz = nz.filter(q => q.id != id); renderNz(); } });

// ---------------- motion gate (low-power idle) ----------------
const mvCv = document.createElement('canvas'); mvCv.width = 64; mvCv.height = 48; const mvCtx = mvCv.getContext('2d', { willReadFrequently: true });
function motionStep() {
  mvCtx.drawImage(vid, 0, 0, 64, 48); const d = mvCtx.getImageData(0, 0, 64, 48).data, g = new Uint8Array(3072);
  for (let i = 0; i < 3072; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  let ch = 0; if (mvPrev) for (let i = 0; i < 3072; i++) if (Math.abs(g[i] - mvPrev[i]) > 25) ch++;
  mvPrev = g; return ch / 3072 * 100;
}
function gateSkip() {
  const gate = $('motionGate').checked && !isFile && !(+$('ruleStop').value > 0) && !nz.some(z => z.mode === 'park');
  if (!gate) { idleMode = false; idleSince = 0; mvPrev = null; if ($('motionInfo').textContent) $('motionInfo').textContent = ''; return false; }
  const t = performance.now(); mvScore = motionStep();
  if (mvScore >= +$('motionSens').value) idleSince = 0; else if (!idleSince) idleSince = t;
  idleMode = !!idleSince && t - idleSince > 3000;
  $('motionInfo').textContent = idleMode ? `ภาพนิ่ง (ขยับ ${mvScore.toFixed(2)}%) พักตรวจจับ ตรวจเช็คทุก 0.8 วินาที` : `มีการเคลื่อนไหว ${mvScore.toFixed(2)}% ตรวจจับเต็มที่`;
  if (idleMode && t - lastHeavy < 800) return true;
  lastHeavy = t; return false;
}

// ---------------- scene classification (MobileNet) ----------------
async function ensureScene() {
  if (mobilenetM) return;
  if (typeof mobilenet === 'undefined') await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js');
  mobilenetM = await mobilenet.load({ version: 2, alpha: 0.5 });
}
function sceneStep() {
  const t = performance.now(); if (!on.scene || !mobilenetM || sceneBusy || t - lastScene < 2000) return;
  sceneBusy = true; lastScene = t;
  mobilenetM.classify(SRC, 3).then(r => { sceneRes = r; }).catch(() => {}).finally(() => { sceneBusy = false; });
}

// ---------------- optional Python (YOLO) engine on this PC ----------------
const pyCv = document.createElement('canvas'), pyCtx = pyCv.getContext('2d');
let pyBusyFail = 0, pyLastMsg = '', pyDownUntil = 0;
function pySay(t, bad) { const e = $('pyStat'); if (e && t !== pyLastMsg) { e.textContent = t; e.style.color = bad ? '#dc2626' : '#16a34a'; pyLastMsg = t; } }
function engSay(mode) { // header pill: which detector is really in use right now
  const e = $('eng'); if (!e) return;
  const m = { py: ['ตัวตรวจ: Python YOLO', '#16a34a'], fb: ['ตัวตรวจ: เบราว์เซอร์ (สำรอง · Python ไม่ตอบ)', '#dc2626'], br: ['ตัวตรวจ: เบราว์เซอร์ (COCO-SSD)', ''] }[mode];
  e.textContent = m[0]; e.style.color = m[1]; e.style.borderColor = m[1] || '';
}
const pyBase = () => ($('pyUrl').value.trim() || 'http://localhost:8080').replace(/\/+$/, '');
async function pyDetect() {
  if (performance.now() < pyDownUntil) { engSay('fb'); return null; } // Python was down: use browser model, retry every few seconds
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), pyBusyFail ? 1500 : 4000);
  try {
    const mw = Math.min(+$('pyRes').value || 1280, SRC.width), k = SRC.width > mw ? mw / SRC.width : 1;
    pyCv.width = Math.round(SRC.width * k); pyCv.height = Math.round(SRC.height * k);
    pyCtx.drawImage(SRC, 0, 0, pyCv.width, pyCv.height);
    const blob = await new Promise(r => pyCv.toBlob(r, 'image/jpeg', 0.75));
    const t0 = performance.now();
    const r = await fetch(`${pyBase()}/detect?tiles=${$('tiles').value}`, { method: 'POST', body: blob, signal: ac.signal });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || 'HTTP ' + r.status);
    if (pyBusyFail) msg('Python กลับมาแล้ว — ใช้ YOLO ต่อ');
    pyBusyFail = 0; pyDownUntil = 0; pySay('ต่อ Python แล้ว · ' + Math.round(performance.now() - t0) + ' ms/เฟรม', false); engSay('py');
    for (const d of j) d.bbox = d.bbox.map(v => v / k);
    return j;
  } catch (e) {
    if (!pyBusyFail) msg('Python ไม่ตอบ — สลับไปใช้ตัวตรวจในเบราว์เซอร์อัตโนมัติ');
    pyBusyFail++; pyDownUntil = performance.now() + 4000;
    pySay('ต่อ Python ไม่ได้ (' + (e.name === 'AbortError' ? 'ไม่ตอบ' : e.message) + ') ใช้ตัวตรวจในเบราว์เซอร์แทน และจะลองต่อใหม่ทุก 4 วินาที', true); engSay('fb');
    return null;
  } finally { clearTimeout(to); }
}
$('pyOn').onchange = () => { pyBusyFail = 0; pyDownUntil = 0; engSay($('pyOn').checked ? 'fb' : 'br'); if ($('pyOn').checked) $('pyTest').click(); };
$('pyTest').onclick = async () => {
  try { const j = await (await fetch(pyBase() + '/ping')).json(); pySay(j.ok ? 'ต่อ Python ได้ ✓ (พร้อมใช้งาน)' : 'ต่อได้ แต่ Python ยังโหลดโมเดลอยู่ รอสักครู่', !j.ok); if (j.ok) { engSay('py'); pyDownUntil = 0; pyBusyFail = 0; } }
  catch (e) { pySay('ต่อไม่ได้ — เปิดโปรแกรม Python (start-engine.bat) แล้วหรือยัง เว็บจะใช้ตัวตรวจในเบราว์เซอร์แทน', true); engSay($('pyOn').checked ? 'fb' : 'br'); }
};
const dsCv = document.createElement('canvas'), dsCtx = dsCv.getContext('2d');
const tdCv = document.createElement('canvas'), tdCtx = tdCv.getContext('2d');
// ---------------- main loop ----------------
async function loop() {
  if (!running) return;
  if (vid.ended) { setSt('วิดีโอจบแล้ว', false); running = false; return; }
  const now = isFile ? vid.currentTime : performance.now() / 1000;
  if (now !== lastT || !isFile) {
    lastT = now; prepSrc();
    if (gateSkip()) { draw(); frames++; if (performance.now() - fpsT > 1000) { $('fps').textContent = frames + ' FPS'; frames = 0; fpsT = performance.now(); } render(); requestAnimationFrame(loop); return; }
    const needCoco = on.vehicle || on.person || on.bicycle || on.light || on.phone || GKEYS.some(k => on[k]);
    let all = [];
    let pyDets = null;
    if (needCoco && $('pyOn').checked) pyDets = await pyDetect();
    if (pyDets) all = pyDets;
    else if (needCoco && model) {
      const mw = +$('detRes').value, k = mw && SRC.width > mw ? mw / SRC.width : 1;
      if (k < 1) {
        dsCv.width = Math.round(SRC.width * k); dsCv.height = Math.round(SRC.height * k);
        dsCtx.drawImage(SRC, 0, 0, dsCv.width, dsCv.height);
        all = await model.detect(dsCv, 40, 0.4);
        for (const d of all) d.bbox = d.bbox.map(v => v / k);
      } else all = await model.detect(SRC, 40, 0.4);
      const g = +$('tiles').value; // small/far objects (high-angle shots): zoomed overlapping tiles
      if (g > 1) {
        const W = SRC.width, H = SRC.height, tw = W / g * 1.25, th = H / g * 1.25, tk = Math.min(1, 640 / tw);
        tdCv.width = Math.round(tw * tk); tdCv.height = Math.round(th * tk);
        for (let r = 0; r < g; r++) for (let c = 0; c < g; c++) {
          const x0 = Math.min(Math.max(0, (c + 0.5) * W / g - tw / 2), W - tw), y0 = Math.min(Math.max(0, (r + 0.5) * H / g - th / 2), H - th);
          tdCtx.drawImage(SRC, x0, y0, tw, th, 0, 0, tdCv.width, tdCv.height);
          for (const d of await model.detect(tdCv, 40, 0.35)) all.push({ class: d.class, score: d.score, bbox: [d.bbox[0] / tk + x0, d.bbox[1] / tk + y0, d.bbox[2] / tk, d.bbox[3] / tk] });
        }
        all.sort((a, b) => b.score - a.score);
        all = all.filter((d, i) => { for (let j = 0; j < i; j++) if (all[j] && all[j].class === d.class && iou(all[j].bbox, d.bbox) > 0.45) return false; return true; });
      }
    }
    track(on.vehicle ? all.filter(d => VEH[d.class]) : [], now);
    if (lanes.length) laneLogic();
    others = all.filter(d => OTHER[d.class] && on[OTHER[d.class].k]);
    cur = { person: 0, bicycle: 0, light: 0, phone: 0 };
    objNow = {}; for (const d of others) { const k = OTHER[d.class].k; cur[k] = (cur[k] || 0) + 1; objNow[d.class] = (objNow[d.class] || 0) + 1; }
    snapOthers(others);
    if (on.g_animal) animalLogic(others, now);
    if (on.phone) phoneLogic(all, now);
    if (nz.length) nzLogic(now);
    sceneStep();

    faces = faceNeeded() && faceDet ? detectFaces(SRC, cv.width, cv.height) : [];
    if (faceNeeded()) peopleLogic(now); else { faceAssign = []; zoneHit = false; }
    if (driverNeeded() && landmarker) driverLogic(now);

    for (const t of tracks) if (!t.miss) {
      const gx = Math.floor((t.box[0] + t.box[2] / 2) / 16), gy = Math.floor((t.box[1] + t.box[3]) / 16);
      const W = Math.ceil(cv.width / 16); if (heat[gy * W + gx] !== undefined) heat[gy * W + gx] += 1;
    }
    draw();
    frames++;
    if (performance.now() - fpsT > 1000) { $('fps').textContent = frames + ' FPS'; frames = 0; fpsT = performance.now(); }
    render();
  }
  requestAnimationFrame(loop);
}

// ---------------- lanes: per-lane in/out counting ----------------
function laneLogic() {
  for (const t of tracks) {
    if (t.miss) continue;
    const px = t.box[0] + t.box[2] / 2, py = t.box[1] + t.box[3];
    t.lane = t.lane || {};
    for (const L of lanes) {
      if (!(px > L.x && px < L.x + L.w && py > L.y && py < L.y + L.h)) continue;
      const st = t.lane[L.id] || (t.lane[L.id] = { x: px, y: py, done: false });
      if (st.done) continue;
      const vert = L.h >= L.w, d = vert ? py - st.y : px - st.x;
      if (Math.abs(d) >= (vert ? L.h : L.w) * 0.2) {
        st.done = true; const dir = d > 0 ? 'in' : 'out'; L[dir]++;
        const b = hb(), lb = b.lane[L.name] || (b.lane[L.name] = { in: 0, out: 0 }); lb[dir]++;
      }
    }
  }
}

// ---------------- drawing ----------------
function label(text, x, y, color, fs) {
  const w = ctx.measureText(text).width + 8;
  ctx.fillStyle = color; ctx.fillRect(x, y - fs - 4, w, fs + 4);
  ctx.fillStyle = '#fff'; ctx.fillText(text, x + 4, y - 5);
}
let lastDrawT = 0;
function viewLoop() { // smooth display: redraw live video between (slow) detection ticks
  if (!running) return;
  if (performance.now() - lastDrawT > 30 && SRC && !(isFile && vid.paused)) { try { draw(); } catch (e) {} }
  requestAnimationFrame(viewLoop);
}
function draw() {
  lastDrawT = performance.now();
  ctx.drawImage(SRC, 0, 0, cv.width, cv.height);
  if ($('blurFace').checked) for (const f of faces) { const b = f.boundingBox, pd = b.width * 0.2; pixelate(ctx, b.originX - pd, b.originY - pd, b.width + 2 * pd, b.height + 2 * pd); }
  if (heatOn && heat && on.vehicle) {
    const W = Math.ceil(cv.width / 16); let mx = 1; for (const v of heat) if (v > mx) mx = v;
    for (let i = 0; i < heat.length; i++) if (heat[i] > 0) {
      const k = heat[i] / mx; ctx.fillStyle = `hsla(${(1 - k) * 240},100%,50%,${0.15 + k * 0.4})`;
      ctx.fillRect((i % W) * 16, Math.floor(i / W) * 16, 16, 16);
    }
  }
  const lim = +$('lim').value, lw = Math.max(2, cv.width / 400), fs = Math.max(12, cv.width / 60);
  ctx.lineWidth = lw; ctx.font = `600 ${fs}px sans-serif`;
  if (on.vehicle || faceNeeded()) [['A', '#22c55e'], ['B', '#f59e0b']].forEach(([n, c]) => {
    if (n === 'B' && !on.vehicle) return;
    const l = lpx(n); ctx.strokeStyle = c; ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke(); ctx.fillText(n, l.x1 + 10, l.y1 - 8);
    [[l.x1, l.y1], [l.x2, l.y2]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, lw * 2.2, 0, 7); ctx.fill(); });
  });
  if (calTmp) { ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = lw * 1.5; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(calTmp.x1, calTmp.y1); ctx.lineTo(calTmp.x2, calTmp.y2); ctx.stroke(); ctx.restore(); }
  if (zone) {
    ctx.save(); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = zoneHit ? '#ef4444' : '#e879f9'; ctx.setLineDash([10, 6]);
    ctx.fillStyle = zoneHit ? 'rgba(239,68,68,.25)' : 'rgba(232,121,249,.10)';
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h); ctx.strokeRect(zone.x, zone.y, zone.w, zone.h); ctx.restore();
  }
  nz.forEach(z => {
    const act = nzActive(z); ctx.save(); ctx.lineWidth = lw * 1.5; ctx.setLineDash([12, 6]); ctx.strokeStyle = act ? '#dc2626' : '#9ca3af';
    ctx.fillStyle = z.hit ? 'rgba(220,38,38,.35)' : act ? 'rgba(220,38,38,.12)' : 'rgba(156,163,175,.10)';
    ctx.fillRect(z.x, z.y, z.w, z.h); ctx.strokeRect(z.x, z.y, z.w, z.h); ctx.restore();
    label(`${z.name} ${z.mode === 'park' ? 'ห้ามจอด' : 'ห้ามเข้า'}${act ? '' : ' (นอกเวลา)'}`, z.x, z.y + fs + 4, act ? '#dc2626' : '#6b7280', fs);
  });
  lanes.forEach(L => {
    ctx.save(); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = L.c; ctx.fillStyle = L.c + '22';
    ctx.fillRect(L.x, L.y, L.w, L.h); ctx.strokeRect(L.x, L.y, L.w, L.h); ctx.restore();
    label(`${L.name}  เข้า ${L.in}  ออก ${L.out}`, L.x, L.y + fs + 4, L.c, fs);
  });
  if (drawTmp) { ctx.save(); ctx.strokeStyle = '#fff'; ctx.setLineDash([8, 6]); ctx.strokeRect(drawTmp.x, drawTmp.y, drawTmp.w, drawTmp.h); ctx.restore(); }
  for (const d of others) {
    const o = OTHER[d.class]; ctx.strokeStyle = o.c; ctx.strokeRect(...d.bbox); label(o.th, d.bbox[0], d.bbox[1], o.c, fs);
  }
  for (const t of tracks) {
    if (t.miss) continue;
    const over = t.speed !== null && t.speed > lim;
    const c = over ? '#dc2626' : t.speed !== null ? '#16a34a' : '#0284c7';
    ctx.strokeStyle = c; ctx.strokeRect(...t.box);
    label(`#${t.id} ${VEH[t.cls] || t.cls}` + (t.speed !== null ? ` ${t.speed.toFixed(0)} กม./ชม.` : ''), t.box[0], t.box[1], c, fs);
  }
  faces.forEach((f, i) => {
    const b = f.boundingBox, t = faceAssign[i], warn = t && t.warn;
    ctx.strokeStyle = warn ? '#dc2626' : '#c026d3'; ctx.lineWidth = warn ? lw * 1.8 : lw;
    ctx.strokeRect(b.originX, b.originY, b.width, b.height);
    if (warn) label(warn, b.originX, b.originY + b.height + fs + 4, '#dc2626', fs);
  });
  if ($('clipOn').checked) label(new Date().toLocaleString('th-TH'), 8, cv.height - 8, 'rgba(0,0,0,.65)', fs);
}

// ---------------- faces: tiled detection ----------------
// Small faces (CCTV / screen capture) are missed on the full frame, so we also scan zoomed overlapping tiles.
const tileCv = document.createElement('canvas'), tileCtx = tileCv.getContext('2d');
const iouB = (a, b) => {
  const x1 = Math.max(a.originX, b.originX), y1 = Math.max(a.originY, b.originY);
  const x2 = Math.min(a.originX + a.width, b.originX + b.width), y2 = Math.min(a.originY + a.height, b.originY + b.height);
  const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return i / (a.width * a.height + b.width * b.height - i || 1);
};
function detectFaces(src, W, H) {
  const g = +$('faceGrid').value, out = [];
  if (g <= 1) return faceDet.detect(src).detections;
  const tw = W / g * 1.3, th = H / g * 1.3;
  tileCv.width = Math.round(tw); tileCv.height = Math.round(th);
  for (let r = 0; r < g; r++) for (let c = 0; c < g; c++) {
    const x0 = Math.min(Math.max(0, (c + 0.5) * W / g - tw / 2), W - tw), y0 = Math.min(Math.max(0, (r + 0.5) * H / g - th / 2), H - th);
    tileCtx.drawImage(src, x0, y0, tw, th, 0, 0, tileCv.width, tileCv.height);
    for (const d of faceDet.detect(tileCv).detections) {
      const b = d.boundingBox; out.push({ score: d.categories[0].score, boundingBox: { originX: b.originX + x0, originY: b.originY + y0, width: b.width, height: b.height } });
    }
  }
  out.sort((a, b) => b.score - a.score);
  const keep = [];
  for (const d of out) if (!keep.some(k => iouB(k.boundingBox, d.boundingBox) > 0.3)) keep.push(d);
  return keep;
}

// ---------------- sound / events / snapshots ----------------
function beep() {
  if (!$('zoneSound').checked) return;
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain();
    o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start(); o.stop(a.currentTime + 0.25); } catch (e) {}
}
const EV = { drowsy: 'ง่วง/ตาปิดนาน', yawn: 'หาว', away: 'หันหน้าออก/ก้มหน้า', phone: 'ถือมือถือ', park: 'รถจอดนาน', animal: 'พบสัตว์', zone: 'ละเมิดโซนห้าม' };
function addEvent(type, text, snapBox) {
  evCount[type]++; hb().ev++;
  events.push({ time: new Date().toLocaleString('th-TH'), type: EV[type], text });
  const row = document.createElement('div'); row.className = 'bad';
  row.innerHTML = `<span>${EV[type]}${text ? ' ' + text : ''}</span><span>${new Date().toLocaleTimeString('th-TH')}</span>`;
  $('events').prepend(row);
  beep();
  clipEvent(type, EV[type] + (text ? ' ' + text : ''));
  if (snapBox && snapAllow('event')) saveFaceCrop(snapBox, 'event_' + type, EV[type] + (text ? ' ' + text : ''), 'เหตุการณ์ผิดปกติ/' + EV[type]);
}
function saveFaceCrop(bb, prefix, status, cat) {
  if ($('noSnap').checked) return; // report-only mode: never keep pictures
  const crop = document.createElement('canvas'), cx = crop.getContext('2d');
  const m = Math.max(bb.width, bb.height) * 0.35;
  const x = Math.max(0, bb.originX - m), y = Math.max(0, bb.originY - m);
  const w = Math.min(cv.width - x, bb.width + 2 * m), h = Math.min(cv.height - y, bb.height + 2 * m);
  if (w < 2 || h < 2) return;
  // scale small crops up so the stamp stays readable, then add a caption band (date/time + status)
  const stampOn = $('stampOn').checked;
  const sc = Math.max(1, 240 / w), cw = Math.round(w * sc), ch = Math.round(h * sc);
  const fs = Math.max(13, Math.round(cw / 16)), bh = stampOn ? fs * 2 + 14 : 0;
  crop.width = cw; crop.height = ch + bh;
  cx.drawImage(SRC, x, y, w, h, 0, 0, cw, ch);
  if ($('blurFace').checked) for (const f of faces) { const b = f.boundingBox, pd = b.width * 0.2; pixelate(cx, (b.originX - pd - x) * sc, (b.originY - pd - y) * sc, (b.width + 2 * pd) * sc, (b.height + 2 * pd) * sc); }
  if (stampOn) {
  cx.fillStyle = '#000'; cx.fillRect(0, ch, cw, bh);
  cx.fillStyle = '#fff'; cx.textBaseline = 'top'; cx.font = `600 ${fs}px "IBM Plex Sans Thai", sans-serif`;
  const d = new Date();
  cx.fillText(d.toLocaleDateString('th-TH') + ' ' + d.toLocaleTimeString('th-TH'), 6, ch + 5, cw - 12);
  cx.fillStyle = '#ffd24a';
  cx.fillText(status || ('พบใบหน้า ' + faces.length + ' คน'), 6, ch + 9 + fs, cw - 12);
  }
  snaps.unshift({ url: crop.toDataURL('image/jpeg', 0.85), name: `${prefix}_${stamp()}_${snaps.length}.jpg`, cat: cat || 'อื่นๆ' });
  snaps = snaps.slice(0, +$('snapMax').value);
  $('bSnapZip').textContent = 'รูปทั้งหมด (ZIP) · ' + snaps.length;
  renderSnaps();
}
// แกลเลอรีแยกตามประเภท (กรองได้)
function renderSnaps() {
  const sel = $('snapFilter'), cnt = {}; snaps.forEach(s => { const c = s.cat.split('/')[0]; cnt[c] = (cnt[c] || 0) + 1; });
  const cur0 = sel.value; sel.innerHTML = `<option value="">ทุกประเภท (${snaps.length})</option>` + Object.keys(cnt).map(c => `<option value="${c}">${c} (${cnt[c]})</option>`).join(''); sel.value = cnt[cur0] ? cur0 : '';
  const list = sel.value ? snaps.filter(s => s.cat.split('/')[0] === sel.value) : snaps;
  $('snapCount').textContent = '(เก็บไว้ ' + snaps.length + ' รูป · แสดง 24 รูปล่าสุด' + (sel.value ? ' ของ' + sel.value : '') + ')';
  $('snaps').innerHTML = list.slice(0, 24).map(s => `<a href="${s.url}" download="${s.name}" title="${s.cat}"><img src="${s.url}"></a>`).join('');
}
// สแนปวัตถุที่ไม่ใช่รถ (คน จักรยาน สัตว์ ฯลฯ) ครั้งเดียวต่อวัตถุ แล้วแยกประเภท
let otracks = [];
function snapOthers(list) {
  if ($('noSnap').checked) return;
  for (const t of otracks) t.hit = false;
  for (const d of list) {
    let best = null, bi = 0.25;
    for (const t of otracks) { if (t.hit || t.cls !== d.class) continue; const s = Math.max(iou(t.box, d.bbox), 0); if (s > bi) { bi = s; best = t; } }
    if (!best) for (const t of otracks) { if (t.hit || t.cls !== d.class) continue; if (Math.hypot(t.box[0] + t.box[2] / 2 - d.bbox[0] - d.bbox[2] / 2, t.box[1] + t.box[3] / 2 - d.bbox[1] - d.bbox[3] / 2) < Math.max(t.box[2], 30) * 1.2) { best = t; break; } }
    if (best) { best.hit = true; best.box = d.bbox; best.miss = 0; best.seen++; }
    else { best = { cls: d.class, box: d.bbox, miss: 0, seen: 1, hit: true, snapped: false }; otracks.push(best); }
    if (!best.snapped && best.seen >= 3) {
      const o = OTHER[d.class], grp = Object.keys(GROUPS).find(k => GROUPS[k].cls[d.class]);
      if (!snapAllow(grp || o.k)) continue;
      best.snapped = true;
      const cat = grp ? GROUPS[grp].th + '/' + o.th : o.th;
      saveFaceCrop({ originX: d.bbox[0], originY: d.bbox[1], width: d.bbox[2], height: d.bbox[3] }, 'obj', 'พบ' + o.th, cat);
    }
  }
  for (const t of otracks) if (!t.hit) t.miss++;
  otracks = otracks.filter(t => t.miss < 10);
}

// ---------------- people logic: tracks, in/out, zone, snapshots, count log ----------------
function peopleLogic(now) {
  const lA = lpx('A'), maxD = cv.width * 0.12;
  const pts = faces.map(f => { const b = f.boundingBox; return { x: b.originX + b.width / 2, y: b.originY + b.height / 2 }; });
  const used = new Set(); faceAssign = new Array(faces.length).fill(null);
  for (const t of ftracks) {
    let bi = -1, bd = maxD;
    pts.forEach((p, i) => { if (used.has(i)) return; const d = Math.hypot(p.x - t.x, p.y - t.y); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) {
      used.add(bi); const p = pts[bi]; faceAssign[bi] = t;
      if (crosses(lA, t.x, t.y, p.x, p.y)) { if (sideOf(lA, p.x, p.y) > 0) { pIn++; hb().pin++; } else { pOut++; hb().pout++; } }
      t.x = p.x; t.y = p.y; t.miss = 0;
    } else t.miss++;
  }
  pts.forEach((p, i) => { if (!used.has(i)) { const t = { id: fnext++, x: p.x, y: p.y, miss: 0, since: {}, last: {}, warn: '' }; ftracks.push(t); faceAssign[i] = t; } });
  ftracks = ftracks.filter(t => t.miss < 10);

  zoneHit = !!zone && pts.some(p => p.x > zone.x && p.x < zone.x + zone.w && p.y > zone.y && p.y < zone.y + zone.h);
  const tn = performance.now();
  if (zoneHit && tn - lastBeep > 1500) { lastBeep = tn; beep(); }

  if (faces.length > maxFaces) maxFaces = faces.length;
  { const b = hb(); if (faces.length > b.maxFaces) b.maxFaces = faces.length; }
  if (faces.length !== lastCount) {
    lastCount = faces.length;
    peopleLog.push({ time: new Date().toLocaleString('th-TH'), count: faces.length, zone: zoneHit });
  }
  if (on.face && snapAllow('face') && faces.length && tn - lastSnap > 5000) {
    lastSnap = tn;
    for (const f of faces.slice(0, 6)) saveFaceCrop(f.boundingBox, 'face', null, 'ใบหน้า');
  }
}

// ---------------- driver behaviour (eyes, yawn, head pose) ----------------
const lmCv = document.createElement('canvas'); lmCv.width = lmCv.height = 256;
const lmCtx = lmCv.getContext('2d');
const THR = { closed: 1.5, yawn: 1.0, away: 2.0, down: 2.0 }; // seconds before it counts as an event
function analyzeFace(bb) {
  const cx = bb.originX + bb.width / 2, cy = bb.originY + bb.height / 2, s = Math.max(bb.width, bb.height) * 1.9;
  const x0 = Math.min(Math.max(0, cx - s / 2), Math.max(0, cv.width - s)), y0 = Math.min(Math.max(0, cy - s / 2), Math.max(0, cv.height - s));
  const sw = Math.min(s, cv.width), sh = Math.min(s, cv.height);
  lmCtx.clearRect(0, 0, 256, 256); lmCtx.drawImage(SRC, x0, y0, sw, sh, 0, 0, 256, 256);
  const r = landmarker.detect(lmCv);
  if (!r.faceLandmarks || !r.faceLandmarks.length) return null;
  const lm = r.faceLandmarks[0], cats = r.faceBlendshapes && r.faceBlendshapes[0] ? r.faceBlendshapes[0].categories : [];
  const bs = n => { const c = cats.find(c => c.categoryName === n); return c ? c.score : 0; };
  const yawR = (lm[1].x - lm[234].x) / ((lm[454].x - lm[234].x) || 1);
  const pitchR = (lm[1].y - lm[10].y) / ((lm[152].y - lm[10].y) || 1);
  return {
    closed: (bs('eyeBlinkLeft') + bs('eyeBlinkRight')) / 2 > 0.5,
    yawn: bs('jawOpen') > 0.55,
    away: Math.abs(yawR - 0.5) > 0.2,
    down: pitchR > 0.7,
    raw: { blink: (bs('eyeBlinkLeft') + bs('eyeBlinkRight')) / 2, jaw: bs('jawOpen'), yawR, pitchR },
  };
}
function driverLogic(now) {
  const tn = performance.now();
  if (tn - lastLm < 200) return; lastLm = tn;
  const idx = faces.map((f, i) => i).sort((a, b) => faces[b].boundingBox.width - faces[a].boundingBox.width).slice(0, 4);
  for (const i of idx) {
    const t = faceAssign[i]; if (!t) continue;
    const bb = faces[i].boundingBox, a = analyzeFace(bb);
    if (!a) { t.warn = ''; continue; }
    t.raw = a.raw;
    const flags = { closed: on.drowsy && a.closed, yawn: on.yawn && a.yawn, away: on.lookaway && a.away, down: on.lookaway && a.down };
    const warns = [];
    for (const k of Object.keys(flags)) {
      if (flags[k]) {
        if (t.since[k] == null) t.since[k] = now;
        const dur = now - t.since[k];
        if (dur >= THR[k]) {
          warns.push({ closed: 'ตาปิด', yawn: 'หาว', away: 'หันหน้าออก', down: 'ก้มหน้า' }[k]);
          if (now - (t.last[k] ?? -99) > 6) {
            t.last[k] = now;
            addEvent(k === 'closed' ? 'drowsy' : k === 'yawn' ? 'yawn' : 'away', `(คน #${t.id}${k === 'down' ? ' ก้ม' : ''})`, bb);
          }
        }
      } else t.since[k] = null;
    }
    t.warn = warns.join('/');
  }
}
function phoneLogic(all, now) {
  const persons = all.filter(d => d.class === 'person');
  for (const p of all.filter(d => d.class === 'cell phone')) {
    const px = p.bbox[0] + p.bbox[2] / 2, py = p.bbox[1] + p.bbox[3] / 2;
    const near = persons.some(q => px > q.bbox[0] && px < q.bbox[0] + q.bbox[2] && py > q.bbox[1] && py < q.bbox[1] + q.bbox[3]);
    if ((near || !persons.length) && now - lastPhoneEv > 8) {
      lastPhoneEv = now;
      addEvent('phone', '', { originX: p.bbox[0], originY: p.bbox[1], width: p.bbox[2], height: p.bbox[3] });
    }
  }
}

// ---------------- export ----------------
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); }
const csvBlob = rows => new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
const rowsSpeed = () => ['เวลา,รหัส,ประเภท,ความเร็ว(กม./ชม.),เกินกำหนด', ...records.map(r => [r.time, r.id, VEH[r.type] || r.type, r.speed, r.over ? 'ใช่' : 'ไม่'].join(','))];
const rowsPeople = () => ['เวลา,จำนวนใบหน้า,อยู่ในโซนเตือน', ...peopleLog.map(r => [r.time, r.count, r.zone ? 'ใช่' : 'ไม่'].join(',')), '', `เข้า,${pIn}`, `ออก,${pOut}`];
const rowsEvents = () => ['เวลา,เหตุการณ์,รายละเอียด', ...events.map(e => [e.time, e.type, e.text].join(','))];
function rowsHourly() {
  const keys = Object.keys(hours).sort(), laneNames = [];
  keys.forEach(k => Object.keys(hours[k].lane).forEach(n => { if (!laneNames.includes(n)) laneNames.push(n); }));
  const head = ['ชั่วโมง', 'รถข้ามเส้น A', ...Object.keys(VEH).map(k => VEH[k]), 'ความเร็วเฉลี่ย', 'ความเร็วสูงสุด', 'เกินกำหนด', 'คนเข้า', 'คนออก', 'ใบหน้าสูงสุด', 'เหตุการณ์ผิดปกติ'];
  laneNames.forEach(n => head.push(n + ' เข้า', n + ' ออก'));
  return [head.join(','), ...keys.map(k => { const b = hours[k];
    const r = [k, b.count, ...Object.keys(VEH).map(t => b.types[t] || 0), b.sN ? (b.sSum / b.sN).toFixed(1) : '', b.sN ? b.sMax.toFixed(1) : '', b.over, b.pin, b.pout, b.maxFaces, b.ev];
    laneNames.forEach(n => { const l = b.lane[n] || { in: 0, out: 0 }; r.push(l.in, l.out); });
    return r.join(','); })];
}
function rowsSummary() {
  const sp = stats.speeds, dur = Math.round((Date.now() - sessionStart) / 1000);
  const hms = `${Math.floor(dur / 3600)} ชม. ${Math.floor(dur % 3600 / 60)} นาที ${dur % 60} วินาที`;
  return [
    'หัวข้อ,ค่า',
    'สร้างรายงานเมื่อ,' + new Date().toLocaleString('th-TH'),
    'ระยะเวลาที่เก็บข้อมูล,' + hms,
    '',
    'รถข้ามเส้น A (คัน),' + stats.count,
    ...Object.keys(VEH).map(k => '  ' + VEH[k] + ',' + (stats.types[k] || 0)),
    'วัดความเร็วได้ (คัน),' + sp.length,
    'ความเร็วเฉลี่ย (กม./ชม.),' + (sp.length ? (sp.reduce((x, y) => x + y, 0) / sp.length).toFixed(1) : '-'),
    'ความเร็วสูงสุด (กม./ชม.),' + (sp.length ? Math.max(...sp).toFixed(1) : '-'),
    'เกินกำหนด (คัน),' + stats.over,
    '',
    ...lanes.map(l => l.name + ' เข้า/ออก,' + l.in + ' / ' + l.out),
    ...(lanes.length ? [''] : []),
    'ใบหน้าสูงสุดพร้อมกัน,' + maxFaces,
    'คนเข้า,' + pIn, 'คนออก,' + pOut,
    '',
    'เหตุการณ์ง่วง/ตาปิด,' + evCount.drowsy, 'เหตุการณ์หาว,' + evCount.yawn,
    'เหตุการณ์หันหน้าออก/ก้มหน้า,' + evCount.away, 'เหตุการณ์ถือมือถือ,' + evCount.phone, 'เหตุการณ์รถจอดนาน,' + evCount.park, 'เหตุการณ์พบสัตว์,' + evCount.animal, 'เหตุการณ์ละเมิดโซนห้าม,' + evCount.zone,
    '',
    'โหมดเก็บรูป,' + ($('noSnap').checked ? 'ไม่เก็บรูป (รายงานอย่างเดียว)' : 'เก็บรูป ' + snaps.length + ' รูป'),
  ];
}
function exportCsv() {
  if (!records.length) return msg('ยังไม่มีข้อมูลความเร็ว');
  download(csvBlob(rowsSpeed()), 'traffic_speed_' + stamp() + '.csv');
}
function exportPeople() {
  if (!peopleLog.length) return msg('ยังไม่มีข้อมูลคน (เปิด "ใบหน้า" ก่อน)');
  download(csvBlob(rowsPeople()), 'people_' + stamp() + '.csv');
}
function exportSummary() { download(csvBlob(rowsSummary()), 'summary_' + stamp() + '.csv'); msg('ดาวน์โหลดรายงานสรุปแล้ว'); }
function exportHourly() {
  if (!Object.keys(hours).length) return msg('ยังไม่มีข้อมูลรายชั่วโมง');
  download(csvBlob(rowsHourly()), 'hourly_' + stamp() + '.csv');
}
function exportEvents() {
  if (!events.length) return msg('ยังไม่มีเหตุการณ์ผิดปกติ');
  download(csvBlob(rowsEvents()), 'events_' + stamp() + '.csv');
}
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); }); }
async function ensureZip() {
  if (typeof JSZip !== 'undefined') return;
  msg('กำลังโหลดตัวบีบไฟล์ ZIP...');
  try { await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'); }
  catch (e) { await loadScript('https://unpkg.com/jszip@3.10.1/dist/jszip.min.js'); }
}
function addSnapsTo(zip, folder) {
  const used = new Set();
  for (const sn of snaps) {
    let n = sn.name; for (let i = 2; used.has(n); i++) n = sn.name.replace('.jpg', '_' + i + '.jpg'); used.add(n);
    zip.file(folder + sn.cat + '/' + n, sn.url.slice(sn.url.indexOf(',') + 1), { base64: true });
  }
}
async function exportSnaps() {
  if (!snaps.length) return msg('ยังไม่มีรูปที่จับได้ (เปิดกล้องและเปิดฟังก์ชันตรวจจับ แล้วรอให้เจอวัตถุก่อน)');
  try {
    await ensureZip();
    msg('กำลังสร้าง ZIP ' + snaps.length + ' รูป...');
    await new Promise(r => setTimeout(r, 30)); // let the message paint
    const zip = new JSZip(); addSnapsTo(zip, '');
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' }); // jpeg is already compressed
    download(blob, 'faces_' + stamp() + '.zip');
    msg('ดาวน์โหลด ZIP แล้ว ' + snaps.length + ' รูป (' + (blob.size / 1048576).toFixed(1) + ' MB) ดูที่โฟลเดอร์ Downloads');
  } catch (e) {
    // fallback: save pictures one by one
    msg('สร้าง ZIP ไม่ได้ (' + e.message + ') กำลังโหลดทีละรูป ถ้าเบราว์เซอร์ถามให้กดอนุญาตดาวน์โหลดหลายไฟล์');
    for (const sn of snaps) { const a = document.createElement('a'); a.href = sn.url; a.download = sn.name; a.click(); await new Promise(r => setTimeout(r, 250)); }
  }
}

// ---------------- auto-save report ----------------
let dirHandle = null, lastAuto = Date.now(), lastDay = new Date().toDateString(), wl = null;
const idbOpen = () => new Promise((ok, no) => { const r = indexedDB.open('argus', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idbGet = async k => { try { const d = await idbOpen(); return await new Promise(ok => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch (e) { return null; } };
const idbSet = async (k, v) => { try { const d = await idbOpen(); await new Promise(ok => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = ok; }); } catch (e) {} };
const hasData = () => Object.keys(hours).length || clips.length || records.length || events.length || snaps.length || peopleLog.length;
const dataSig = () => [stats.count, stats.over, records.length, events.length, snaps.length, pIn, pOut, peopleLog.length, Object.keys(hours).length, lanes.reduce((a, l) => a + l.in + l.out, 0)].join('|');
const setInfo = t => { $('autoInfo').textContent = t; };
async function saveReport(manual) {
  if (!hasData()) { if (manual) msg('ยังไม่มีข้อมูลให้บันทึก'); return; }
  const sig = dataSig(); if (!manual && sig === lastSig) return; // nothing new since last save
  const tag = stamp(), files = [
    { name: `argus_${tag}_summary.csv`, blob: csvBlob(rowsSummary()) },
    { name: `argus_${tag}_hourly.csv`, blob: csvBlob(rowsHourly()) },
  ];
  { const day = hourKey(new Date()).slice(0, 10); if (Object.keys(hours).some(k => k.startsWith(day))) files.push({ name: `argus_${tag}_daily.html`, blob: new Blob([buildDaily(day)], { type: 'text/html' }) }); }
  if (records.length) files.push({ name: `argus_${tag}_speed.csv`, blob: csvBlob(rowsSpeed()) });
  if (peopleLog.length) files.push({ name: `argus_${tag}_people.csv`, blob: csvBlob(rowsPeople()) });
  if (events.length) files.push({ name: `argus_${tag}_events.csv`, blob: csvBlob(rowsEvents()) });
  let zipImgs = null, where = '', clipZip = null;
  try {
    if (snaps.length && !$('noSnap').checked) { await ensureZip(); msg(''); zipImgs = new JSZip(); addSnapsTo(zipImgs, ''); }
    if (clips.length && !$('noSnap').checked) { await ensureZip(); clipZip = new JSZip(); addClipsTo(clipZip, ''); }
    let ok = false;
    if (dirHandle) {
      try {
        let perm = await dirHandle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted' && manual) perm = await dirHandle.requestPermission({ mode: 'readwrite' });
        if (perm === 'granted') {
          if (zipImgs) files.push({ name: `argus_${tag}_images.zip`, blob: await zipImgs.generateAsync({ type: 'blob', compression: 'STORE' }) });
          if (clipZip) files.push({ name: `argus_${tag}_clips.zip`, blob: await clipZip.generateAsync({ type: 'blob', compression: 'STORE' }) });
          for (const f of files) { const h = await dirHandle.getFileHandle(f.name, { create: true }), w = await h.createWritable(); await w.write(f.blob); await w.close(); }
          ok = true; where = 'โฟลเดอร์ ' + dirHandle.name;
        } else setInfo('ต้องอนุญาตโฟลเดอร์อีกครั้ง: กด "บันทึกตอนนี้" แล้วเลือกอนุญาต (รอบนี้ดาวน์โหลดเป็น ZIP แทน)');
      } catch (e) { setInfo('เขียนลงโฟลเดอร์ไม่ได้ (' + e.message + ') ดาวน์โหลดเป็น ZIP แทน'); }
    }
    if (!ok) {
      await ensureZip(); msg('');
      const z = new JSZip(); files.forEach(f => z.file(f.name, f.blob)); if (zipImgs) addSnapsTo(z, 'images/'); if (clipZip) addClipsTo(z, 'clips/');
      download(await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `argus_report_${tag}.zip`); where = 'Downloads (ZIP)';
    }
    lastSig = sig; lastAuto = Date.now();
    const t = new Date().toLocaleString('th-TH');
    $('autoInfo').dataset.last = `บันทึกล่าสุด ${t} → ${where}`; setInfo($('autoInfo').dataset.last);
    if (manual) msg('บันทึกรายงานแล้ว → ' + where);
    if ($('autoReset').checked) resetStats(true);
  } catch (e) { msg('บันทึกรายงานไม่ได้: ' + e.message); }
}
function autoTick() {
  const m = $('autoEvery').value; if (m === '0') return;
  if (m === 'day') { const d = new Date().toDateString(); if (d !== lastDay) { lastDay = d; saveReport(false); } }
  else if (Date.now() - lastAuto >= +m * 60000) saveReport(false);
}
setInterval(autoTick, 20000);
$('autoEvery').onchange = () => { lastAuto = Date.now(); lastDay = new Date().toDateString(); try { localStorage.setItem('argus-auto', $('autoEvery').value); } catch (e) {}
  setInfo($('autoEvery').value === '0' ? 'ปิดบันทึกอัตโนมัติ' : 'เปิดบันทึกอัตโนมัติ ต้องเปิดหน้านี้ทิ้งไว้'); };
try { const v = localStorage.getItem('argus-auto'); if (v) $('autoEvery').value = v; } catch (e) {}
$('bSaveNow').onclick = () => saveReport(true);
$('bFolder').onclick = async () => {
  if (!window.showDirectoryPicker) return msg('เบราว์เซอร์นี้เลือกโฟลเดอร์ไม่ได้ (ใช้ Chrome/Edge บนคอม) จะดาวน์โหลดเป็น ZIP แทน');
  try { dirHandle = await showDirectoryPicker({ mode: 'readwrite' }); await idbSet('dir', dirHandle); $('bFolder').textContent = 'โฟลเดอร์: ' + dirHandle.name; setInfo('จะบันทึกลงโฟลเดอร์ ' + dirHandle.name); }
  catch (e) { if (e.name !== 'AbortError') msg('เลือกโฟลเดอร์ไม่ได้: ' + e.message); }
};
idbGet('dir').then(h => { if (h) { dirHandle = h; $('bFolder').textContent = 'โฟลเดอร์: ' + h.name; setInfo('จำโฟลเดอร์ ' + h.name + ' ไว้แล้ว (หลังเปิดหน้าใหม่ ให้กด "บันทึกตอนนี้" หนึ่งครั้งเพื่ออนุญาต)'); } });
async function keepAwake(on) {
  try { if (on && navigator.wakeLock && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } else if (!on && wl) { wl.release(); wl = null; } } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && running) keepAwake(true); });

// ---------------- persist hourly history ----------------
function persistHours() {
  try {
    const ks = Object.keys(hours).sort(); if (ks.length > 336) ks.slice(0, ks.length - 336).forEach(k => delete hours[k]); // keep 14 days
    localStorage.setItem('argus-hours', JSON.stringify(hours));
  } catch (e) {}
}
setInterval(persistHours, 30000);
addEventListener('pagehide', persistHours);

// ---------------- threshold alert rules ----------------
function ruleAlert(text) {
  events.push({ time: new Date().toLocaleString('th-TH'), type: 'เกณฑ์เตือน', text });
  const row = document.createElement('div'); row.className = 'bad';
  row.innerHTML = `<span>เกณฑ์เตือน: ${text}</span><span>${new Date().toLocaleTimeString('th-TH')}</span>`;
  $('events').prepend(row); hb().ev++; beep(); msg('เกณฑ์เตือน: ' + text);
}
function ruleTick() {
  if (!running) return;
  const k = hourKey(new Date()), b = hours[k] || { count: 0, over: 0 };
  const rh = +$('ruleHour').value, ro = +$('ruleOver').value, ri = +$('ruleIdle').value;
  if (rh > 0 && b.count >= rh && !ruleFired[k + 'h']) { ruleFired[k + 'h'] = 1; ruleAlert(`รถข้ามเส้น A ถึง ${b.count} คันในชั่วโมงนี้ (เกณฑ์ ${rh})`); }
  if (ro > 0 && b.over >= ro && !ruleFired[k + 'o']) { ruleFired[k + 'o'] = 1; ruleAlert(`รถเกินกำหนดความเร็ว ${b.over} คันในชั่วโมงนี้ (เกณฑ์ ${ro})`); }
  if (ri > 0 && on.vehicle && !idleFired && (performance.now() - lastCross) / 60000 >= ri) { idleFired = true; ruleAlert(`ไม่มีรถข้ามเส้น A มานาน ${ri} นาที`); }
}
setInterval(ruleTick, 5000);
['ruleHour', 'ruleOver', 'ruleIdle'].forEach(id => { $(id).onchange = () => { try { localStorage.setItem('argus-rules', JSON.stringify(['ruleHour', 'ruleOver', 'ruleIdle'].map(i => $(i).value))); } catch (e) {} }; });
try { const r = JSON.parse(localStorage.getItem('argus-rules') || 'null'); if (r) ['ruleHour', 'ruleOver', 'ruleIdle'].forEach((id, i) => { $(id).value = r[i]; }); } catch (e) {}

// ---------------- event video clips (rolling recorder, ~8 s before + 6 s after) ----------------
const CLIP_LEN = 14000, CLIP_POST = 6000;
const clipMime = () => window.MediaRecorder ? ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) : null;
function startRec(i) {
  const mt = clipMime(); if (!mt) return;
  try {
    const mr = new MediaRecorder(cv.captureStream(15), { mimeType: mt, videoBitsPerSecond: 1500000 });
    const r = { mr, chunks: [], start: performance.now(), hold: false, mt };
    mr.ondataavailable = e => { if (e.data.size) r.chunks.push(e.data); };
    mr.start(1000); recs[i] = r;
  } catch (e) { recs[i] = null; }
}
function stopRecs() { recs.forEach((r, i) => { if (r && !r.hold) { try { r.mr.stop(); } catch (e) {} recs[i] = null; } }); }
function recTick() {
  if (!running || !$('clipOn').checked || $('noSnap').checked) { stopRecs(); return; }
  const now = performance.now();
  for (let i = 0; i < 2; i++) {
    const r = recs[i];
    if (!r) { if (i === 0 || (recs[0] && now - recs[0].start > CLIP_LEN / 2)) startRec(i); }
    else if (!r.hold && now - r.start >= CLIP_LEN) { try { r.mr.stop(); } catch (e) {} recs[i] = null; }
  }
}
setInterval(recTick, 1000);
function clipEvent(key, th) {
  if (!$('clipOn').checked || $('noSnap').checked || !running) return;
  const now = performance.now(); if (now - lastClipT < 10000) return;
  let best = null, bi = -1;
  recs.forEach((r, i) => { if (r && !r.hold && now - r.start >= 3000 && (!best || r.start < best.start)) { best = r; bi = i; } });
  if (!best) return;
  lastClipT = now; best.hold = true; const tag = stamp(), d = new Date();
  setTimeout(() => {
    best.mr.onstop = () => {
      recs[bi] = null;
      if (!best.chunks.length) return;
      addClip(new Blob(best.chunks, { type: best.mt.split(';')[0] }), `clip_${key}_${tag}.${best.mt.includes('mp4') ? 'mp4' : 'webm'}`, th, d);
    };
    try { best.mr.stop(); } catch (e) { recs[bi] = null; }
  }, CLIP_POST);
}
function addClip(blob, name, th, d) {
  clips.unshift({ blob, name, th, time: d.toLocaleString('th-TH'), url: URL.createObjectURL(blob) });
  while (clips.length > 30) URL.revokeObjectURL(clips.pop().url);
  $('bClipZip').textContent = 'คลิปทั้งหมด (ZIP) · ' + clips.length;
  $('clipCount').textContent = '(เก็บไว้ ' + clips.length + ' คลิป สูงสุด 30)';
  $('clips').innerHTML = clips.map(c => `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid var(--line)"><span>${c.th}<br><small style="color:var(--mut)">${c.time}</small></span><span><a href="${c.url}" target="_blank">เปิดดู</a> · <a href="${c.url}" download="${c.name}">โหลด</a></span></div>`).join('');
}
function addClipsTo(zip, folder) { clips.forEach(c => zip.file(folder + c.name, c.blob)); }
$('bClipZip').onclick = async () => {
  if (!clips.length) return msg('ยังไม่มีคลิป (ติ๊ก "บันทึกคลิปวิดีโอสั้นรอบเหตุการณ์" ในกลุ่ม 4 แล้วรอให้เกิดเหตุการณ์)');
  try { await ensureZip(); const z = new JSZip(); addClipsTo(z, ''); download(await z.generateAsync({ type: 'blob', compression: 'STORE' }), 'clips_' + stamp() + '.zip'); msg('ดาวน์โหลดคลิป ' + clips.length + ' ไฟล์แล้ว'); }
  catch (e) { msg('สร้าง ZIP ไม่ได้: ' + e.message); }
};
$('clipOn').onchange = () => { try { localStorage.setItem('argus-clip', $('clipOn').checked ? '1' : '0'); } catch (e) {} if (!$('clipOn').checked) stopRecs(); else if (!clipMime()) { $('clipOn').checked = false; msg('เบราว์เซอร์นี้บันทึกคลิปไม่ได้ (ใช้ Chrome/Edge)'); } };
try { if (localStorage.getItem('argus-clip') === '1' && clipMime()) $('clipOn').checked = true; } catch (e) {}

// ---------------- report viewer (from saved hourly CSVs) ----------------
let repData = {};
function parseHourly(text) {
  const out = {};
  text.replace(/^﻿/, '').split(/\r?\n/).slice(1).forEach(ln => {
    const c = ln.split(',');
    if (/^\d{4}-\d\d-\d\d \d\d:00$/.test(c[0])) out[c[0]] = { count: +c[1] || 0, avg: +c[6] || 0, over: +c[8] || 0, pin: +c[9] || 0, pout: +c[10] || 0, ev: +c[12] || 0 };
  });
  return out;
}
function openReport() { $('rep').style.display = 'flex'; renderReport(); }
function renderReport() {
  const days = [...new Set(Object.keys(repData).map(k => k.slice(0, 10)))].sort(), cur = $('rDay').value;
  $('rDay').innerHTML = '<option value="">ทุกวัน (สรุปรายวัน)</option>' + days.map(d => `<option value="${d}"${d === cur ? ' selected' : ''}>${d}</option>`).join('');
  const day = $('rDay').value, m = $('rMetric').value;
  const agg = list => { // list of hourly buckets -> metric value
    if (m === 'avg') { const n = list.reduce((a, b) => a + b.count, 0); return n ? list.reduce((a, b) => a + b.avg * b.count, 0) / n : 0; }
    return list.reduce((a, b) => a + b[m], 0);
  };
  let labels, vals;
  if (day) { labels = [...Array(24).keys()].map(h => String(h).padStart(2, '0')); vals = labels.map(h => agg(repData[`${day} ${h}:00`] ? [repData[`${day} ${h}:00`]] : [])); }
  else { labels = days.map(d => d.slice(5)); vals = days.map(d => agg(Object.keys(repData).filter(k => k.startsWith(d)).map(k => repData[k]))); }
  drawBars($('rChart'), labels, vals, { color: m === 'over' || m === 'ev' ? '#dc2626' : '#0284c7', int: m !== 'avg', empty: 'ยังไม่มีข้อมูล เปิดไฟล์ CSV รายชั่วโมงก่อน' });
  if (!days.length) { $('rSum').textContent = 'เปิดไฟล์ CSV รายชั่วโมง (ชื่อ ..._hourly.csv จากการบันทึกอัตโนมัติ) แล้วกราฟจะแสดงที่นี่'; return; }
  const all = Object.keys(repData).filter(k => !day || k.startsWith(day)).map(k => repData[k]), pk = vals.indexOf(Math.max(...vals));
  $('rSum').textContent = `${days.length} วัน · ${Object.keys(repData).length} ชั่วโมง · ` + (m === 'avg' ? `เฉลี่ย ${agg(all).toFixed(1)} กม./ชม.` : `รวม ${agg(all)}`) + ` · สูงสุดที่ ${labels[pk]} (${m === 'avg' ? vals[pk].toFixed(0) : vals[pk]})`;
}
$('bReport').onclick = openReport;
$('rClose').onclick = () => { $('rep').style.display = 'none'; };
$('rOpen').onclick = () => $('repFile').click();
$('rMetric').onchange = $('rDay').onchange = renderReport;
$('repFile').onchange = async e => {
  const fs = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name)); // later files override earlier ones for the same hour
  for (const f of fs) Object.assign(repData, parseHourly(await f.text()));
  e.target.value = ''; renderReport();
};
$('rLocal').onclick = () => {
  Object.keys(hours).forEach(k => { const b = hours[k]; repData[k] = { count: b.count, avg: b.sN ? b.sSum / b.sN : 0, over: b.over, pin: b.pin, pout: b.pout, ev: b.ev }; });
  renderReport();
};

// ---------------- alert zone + lane drawing + line dragging + calibration ----------------
(function () {
  const st = $('stage'); let p0 = null;
  const pos = e => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / cv.width, r.height / cv.height);
    return { x: (e.clientX - r.left - (r.width - cv.width * k) / 2) / k, y: (e.clientY - r.top - (r.height - cv.height * k) / 2) / k }; };
  const kk = () => { const r = cv.getBoundingClientRect(); return Math.min(r.width / cv.width, r.height / cv.height) || 1; };
  const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) });
  const segDist = (p, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; let t = ((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy || 1); t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - (x1 + t * dx), p.y - (y1 + t * dy)); };
  const lineAt = p => {
    const tol = 16 / kk(); let best = null, bs = tol;
    for (const [id, vis] of [['A', on.vehicle || faceNeeded()], ['B', on.vehicle]]) {
      if (!vis) continue; const l = lpx(id), bias = 8 / kk();
      const c = [['p1', Math.hypot(p.x - l.x1, p.y - l.y1) - bias], ['p2', Math.hypot(p.x - l.x2, p.y - l.y2) - bias], ['mid', segDist(p, l.x1, l.y1, l.x2, l.y2)]];
      for (const [part, d] of c) if (d < bs) { bs = d; best = { id, part }; }
    }
    return best;
  };
  st.addEventListener('pointerdown', e => {
    if (!drawMode) { const h = lineAt(pos(e)); if (h) { dragLine = { ...h, sp: pos(e), orig: { ...LN[h.id] } }; st.setPointerCapture(e.pointerId); } return; }
    p0 = pos(e);
    if (drawMode === 'calib') calTmp = { x1: p0.x, y1: p0.y, x2: p0.x, y2: p0.y };
    else { const r = { x: p0.x, y: p0.y, w: 1, h: 1 }; if (drawMode === 'zone') zone = r; else drawTmp = r; }
    st.setPointerCapture(e.pointerId);
  });
  st.addEventListener('pointermove', e => {
    if (dragLine) {
      const p = pos(e), L = LN[dragLine.id], o = dragLine.orig, cl = v => Math.max(0, Math.min(1, v));
      if (dragLine.part === 'p1') { L.x1 = cl(p.x / cv.width); L.y1 = cl(p.y / cv.height); }
      else if (dragLine.part === 'p2') { L.x2 = cl(p.x / cv.width); L.y2 = cl(p.y / cv.height); }
      else { const dy = (p.y - dragLine.sp.y) / cv.height; L.y1 = cl(o.y1 + dy); L.y2 = cl(o.y2 + dy); }
      syncSlider(dragLine.id); return;
    }
    if (!drawMode) { const h = lineAt(pos(e)); st.style.cursor = h ? (h.part === 'mid' ? 'ns-resize' : 'move') : ''; return; }
    if (!p0) return; const p = pos(e);
    if (drawMode === 'calib') { calTmp.x2 = p.x; calTmp.y2 = p.y; return; }
    const r = rectOf(p0, p); if (drawMode === 'zone') zone = r; else drawTmp = r;
  });
  st.addEventListener('pointerup', () => {
    if (dragLine) { dragLine = null; return; }
    if (!drawMode || !p0) return; p0 = null; const mode = drawMode; drawMode = null;
    $('bZone').classList.remove('on'); $('bLane').classList.remove('on'); $('bCalib').classList.remove('on'); $('bNz').classList.remove('on'); msg('');
    if (mode === 'calib') {
      const c = calTmp; calTmp = null; const len = c ? Math.hypot(c.x2 - c.x1, c.y2 - c.y1) : 0;
      if (len < 20) return msg('เส้นอ้างอิงสั้นเกินไป ลองลากใหม่');
      const m = parseFloat(prompt('เส้นที่ลากยาวกี่เมตรในความเป็นจริง?', '5')); if (!(m > 0)) return;
      const a = lpx('A'), b = lpx('B'), dx = a.x2 - a.x1, dy = a.y2 - a.y1, dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
      const gap = Math.abs(((b.x1 + b.x2) / 2 - (a.x1 + a.x2) / 2) * nx + ((b.y1 + b.y2) / 2 - (a.y1 + a.y2) / 2) * ny), d = gap * (m / len);
      $('dist').value = d.toFixed(1);
      return msg(`ตั้งระยะ A–B เป็น ${d.toFixed(1)} เมตรแล้ว (แม่นที่สุดเมื่อเส้นอ้างอิงอยู่ระหว่างเส้น A กับ B และขนานทิศทางรถ)`);
    }
    if (mode === 'zone') {
      $('bZone').textContent = 'ล้างโซนเตือน';
      if (zone && (zone.w < 10 || zone.h < 10)) { zone = null; $('bZone').textContent = 'วาดโซนเตือน'; }
    } else if (mode === 'nz') {
      if (drawTmp && drawTmp.w >= 20 && drawTmp.h >= 20) { const id = nzSeq++; nz.push({ id, name: 'โซนห้าม ' + id, ...drawTmp, mode: 'park', from: '00:00', to: '23:59', sec: 60 }); renderNz(); }
      drawTmp = null;
    } else {
      if (drawTmp && drawTmp.w >= 20 && drawTmp.h >= 20) { const id = laneSeq++; lanes.push({ id, name: 'ช่อง ' + id, c: LANE_COL[(id - 1) % LANE_COL.length], ...drawTmp, in: 0, out: 0 }); }
      drawTmp = null;
    }
  });
  $('bZone').onclick = e => {
    if (zone) { zone = null; zoneHit = false; e.currentTarget.textContent = 'วาดโซนเตือน'; return; }
    drawMode = 'zone'; e.currentTarget.classList.add('on'); msg('ลากเมาส์/นิ้วบนภาพเพื่อวาดโซน (ต้องเปิด "ใบหน้า" ถึงจะเตือน)');
  };
  $('bNz').onclick = e => { drawMode = 'nz'; e.currentTarget.classList.add('on'); msg('ลากกรอบครอบพื้นที่ห้ามจอด/ห้ามเข้า แล้วตั้งชนิดและเวลาในรายการด้านล่างปุ่ม'); };
  $('bLane').onclick = e => { drawMode = 'lane'; e.currentTarget.classList.add('on'); msg('ลากกรอบครอบช่องจราจรหนึ่งช่อง (ทำซ้ำเพื่อเพิ่มช่องถัดไป)'); };
  $('bLaneClear').onclick = () => { lanes = []; laneSeq = 1; tracks.forEach(t => t.lane = {}); render(); };
  $('bCalib').onclick = e => { drawMode = 'calib'; e.currentTarget.classList.add('on'); msg('ลากเส้นตามทิศทางรถ ระหว่างเส้น A กับ B ตรงช่วงที่รู้ระยะจริง เช่น ช่วงเส้นประบนถนน'); };
  $('bLineReset').onclick = () => { LN = { A: { x1: 0, y1: 0.4, x2: 1, y2: 0.4 }, B: { x1: 0, y1: 0.7, x2: 1, y2: 0.7 } }; $('ya').value = 40; $('yb').value = 70; };
})();

// ---------------- other COCO objects panel ----------------
function renderObjs() {
  $('scene').innerHTML = !on.scene ? 'ยังไม่ได้เปิด (กลุ่ม 2 > ภาพรวม)' : sceneRes ? sceneRes.map(x => `${x.className.split(',')[0]} <b>${(x.probability * 100).toFixed(0)}%</b>`).join('<br>') : 'กำลังวิเคราะห์...';
  const act = GKEYS.filter(k => on[k]);
  const h = !act.length ? '<span style="color:var(--mut)">ยังไม่ได้เปิดกลุ่มวัตถุ (กลุ่ม 2)</span>' :
    '<div class="grid">' + act.map(k => `<div class="k"><small>${GROUPS[k].th}</small><b>${cur[k] || 0}</b></div>`).join('') + '</div>' +
    '<div style="margin-top:6px;font-size:13px">ที่เห็นตอนนี้: ' + (Object.keys(objNow).length ? Object.keys(objNow).filter(c => on[OTHER[c].k]).map(c => `${OTHER[c].th} ×${objNow[c]}`).join(', ') : '-') + '</div>';
  if (h !== lastObjHtml) { lastObjHtml = h; $('objs').innerHTML = h; }
}

// ---------------- lane table + hourly chart ----------------
function renderExtras() {
  const lh = lanes.length ? `<table style="width:100%;font-size:13px;border-collapse:collapse"><tr style="color:var(--mut);text-align:left"><th>ช่อง</th><th>เข้า</th><th>ออก</th><th>รวม</th></tr>` +
    lanes.map(l => `<tr><td><span style="display:inline-block;width:10px;height:10px;background:${l.c};border-radius:2px;margin-right:6px"></span>${l.name}</td><td>${l.in}</td><td>${l.out}</td><td><b>${l.in + l.out}</b></td></tr>`).join('') + '</table>'
    : 'ยังไม่มีช่องจราจร (กลุ่ม 5)';
  if (lh !== lastLaneHtml) { lastLaneHtml = lh; $('lanes').innerHTML = lh; }
  if (performance.now() - lastChartT < 1000) return; lastChartT = performance.now();
  const m = $('hMetric').value, cmp = +$('hCompare').value;
  const valOf = b => !b ? 0 : m === 'avg' ? (b.sN ? b.sSum / b.sN : 0) : m === 'pin' ? b.pin : b[m];
  const col = m === 'over' || m === 'ev' ? '#dc2626' : '#0284c7';
  if (cmp) {
    const t = hourKey(new Date()).slice(0, 10), y = hourKey(new Date(Date.now() - cmp * 864e5)).slice(0, 10), hs = [...Array(24).keys()].map(h => String(h).padStart(2, '0'));
    drawBars($('hChart'), hs, hs.map(h => valOf(hours[`${t} ${h}:00`])), { color: col, ref: hs.map(h => valOf(hours[`${y} ${h}:00`])), int: m !== 'avg', refLabel: 'เส้น = ' + (cmp === 1 ? 'เมื่อวาน' : 'สัปดาห์ก่อน') });
  } else {
    const keys = Object.keys(hours).sort().slice(-24);
    drawBars($('hChart'), keys.map(k => k.slice(11, 13)), keys.map(k => valOf(hours[k])), { color: col, int: m !== 'avg', empty: 'ยังไม่มีข้อมูล (เริ่มตรวจจับแล้วจะสะสมเป็นรายชั่วโมง)' });
  }
}
function drawBars(c, labels, vals, o) {
  const g = c.getContext('2d'), W = c.width, H = c.height;
  const css = getComputedStyle(document.documentElement), mut = o.mut || css.getPropertyValue('--mut').trim() || '#888', tx = o.tx || css.getPropertyValue('--tx').trim() || '#000';
  g.clearRect(0, 0, W, H); if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); } g.font = `${Math.round(W / 45)}px "IBM Plex Sans Thai", sans-serif`; g.textAlign = 'center';
  if (!vals.length) { g.fillStyle = mut; g.fillText(o.empty || 'ไม่มีข้อมูล', W / 2, H / 2); return; }
  const ref = o.ref || [], mx = Math.max(1, ...vals, ...ref), n = vals.length, bw = (W - 20) / n, base = H - 22, top = 18, fmt = v => o.int ? Math.round(v) : v.toFixed(0);
  vals.forEach((v, i) => {
    const h = v / mx * (base - top), x = 10 + i * bw;
    g.fillStyle = o.color; g.fillRect(x + bw * 0.15, base - h, bw * 0.7, h);
    if (v > 0 && n <= 31) { g.fillStyle = tx; g.fillText(fmt(v), x + bw / 2, base - h - 4); }
    if (n <= 24 || i % 2 === 0) { g.fillStyle = mut; g.fillText(labels[i], x + bw / 2, H - 6); }
  });
  if (ref.length) {
    g.strokeStyle = '#f59e0b'; g.lineWidth = 2; g.fillStyle = '#f59e0b'; g.beginPath();
    ref.forEach((v, i) => { const x = 10 + i * bw + bw / 2, y = base - v / mx * (base - top); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
    ref.forEach((v, i) => { const x = 10 + i * bw + bw / 2, y = base - v / mx * (base - top); g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); });
    if (o.refLabel) { g.fillStyle = mut; g.textAlign = 'right'; g.fillText(o.refLabel, W - 8, 12); g.textAlign = 'center'; }
  }
}
$('hMetric').onchange = $('hCompare').onchange = () => { lastChartT = 0; renderExtras(); };

// ---------------- UI ----------------
function render() {
  const faceOn = faceNeeded();
  $('kIn').textContent = faceOn ? pIn : '–'; $('kOut').textContent = faceOn ? pOut : '–';
  $('kFaces').textContent = faceOn ? faces.length : '–';
  $('kNow').textContent = on.vehicle ? tracks.filter(t => !t.miss).length : '–';
  $('kCnt').textContent = stats.count; $('kOver').textContent = stats.over;
  const s = stats.speeds; $('kAvg').textContent = s.length ? (s.reduce((a, b) => a + b, 0) / s.length).toFixed(1) : '–';
  $('kPerson').textContent = on.person ? cur.person : '–'; $('kBike').textContent = on.bicycle ? cur.bicycle : '–';
  $('kLight').textContent = on.light ? cur.light : '–'; $('kPhone').textContent = on.phone ? cur.phone : '–';
  $('eDrowsy').textContent = evCount.drowsy; $('eYawn').textContent = evCount.yawn; $('eAway').textContent = evCount.away; $('ePhone').textContent = evCount.phone; $('ePark').textContent = evCount.park; $('eAnimal').textContent = evCount.animal; $('eZone').textContent = evCount.zone;
  renderExtras(); renderObjs();
  $('types').innerHTML = Object.keys(VEH).map(k => `<div class="k"><small>${VEH[k]}</small><b>${stats.types[k] || 0}</b></div>`).join('');
}

$('bCam').onclick = () => start(false);
$('bScreen').onclick = () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) return msg('เบราว์เซอร์นี้ไม่รองรับการจับหน้าจอ (ใช้ได้บนคอม Chrome/Edge)');
  start(false, true);
};
$('bFile').onclick = () => $('file').click();
$('file').onchange = e => { const f = e.target.files[0]; if (!f) return; stopAll(); vid.src = URL.createObjectURL(f); vid.loop = false; start(true); };
$('bStop').onclick = stopAll;
$('bHeat').onclick = e => { heatOn = !heatOn; e.currentTarget.classList.toggle('on', heatOn); };
$('bReset').onclick = () => { if (confirm('รีเซ็ตสถิติทั้งหมด รวมสถิติรายชั่วโมงที่สะสมไว้ด้วย ใช่ไหม?')) { resetStats(false); persistHours(); } };
$('bSwitch').onclick = () => {
  facing = facing === 'environment' ? 'user' : 'environment';
  $('bSwitch').textContent = 'สลับกล้อง (ตอนนี้: ' + (facing === 'environment' ? 'หลัง' : 'หน้า') + ')';
  if (running && !isFile && !isScreen) start(false);
};
$('bFull').onclick = () => { const s = $('stage'); (s.requestFullscreen || s.webkitRequestFullscreen || (() => msg('เบราว์เซอร์นี้ไม่รองรับเต็มจอ'))).call(s); };
$('bPeopleCsv').onclick = exportPeople;
$('bEvCsv').onclick = exportEvents;
$('bSummary').onclick = exportSummary;
$('stampOn').onchange = () => { try { localStorage.setItem('argus-stamp', $('stampOn').checked ? '1' : '0'); } catch (e) {} };
try { if (localStorage.getItem('argus-stamp') === '0') $('stampOn').checked = false; } catch (e) {}
$('noSnap').onchange = () => { $('snapCount').textContent = $('noSnap').checked ? '(ปิดการเก็บรูป: เก็บรายงานอย่างเดียว)' : ''; try { localStorage.setItem('argus-nosnap', $('noSnap').checked ? '1' : '0'); } catch (e) {} };
try { if (localStorage.getItem('argus-nosnap') === '1') { $('noSnap').checked = true; $('noSnap').onchange(); } } catch (e) {}
$('bSnapZip').onclick = exportSnaps;
$('snapFilter').onchange = renderSnaps;
$('snapChips').innerHTML = SNAPK.map(([k, t]) => `<button class="chip" data-sk="${k}">${t}</button>`).join('');
$('snapChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const k = b.dataset.sk; if (snapSel[k]) delete snapSel[k]; else snapSel[k] = 1; paintSnapSel(); });
$('snapAllOn').onclick = () => setSnapAll(true); $('snapAllOff').onclick = () => setSnapAll(false); paintSnapSel();
$('bCsv').onclick = exportCsv;
$('bHourCsv').onclick = exportHourly;

// ---------------- daily summary page ----------------
function buildDaily(day) {
  const ks = Object.keys(hours).filter(k => k.startsWith(day)).sort();
  const sum = (f) => ks.reduce((a, k) => a + f(hours[k]), 0);
  const total = sum(b => b.count), over = sum(b => b.over), sN = sum(b => b.sN), sSum = sum(b => b.sSum), sMax = Math.max(0, ...ks.map(k => hours[k].sMax));
  const pin = sum(b => b.pin), pout = sum(b => b.pout), ev = sum(b => b.ev), mf = Math.max(0, ...ks.map(k => hours[k].maxFaces));
  const types = Object.keys(VEH).map(t => [VEH[t], sum(b => b.types[t] || 0)]);
  const laneTot = {}; ks.forEach(k => Object.entries(hours[k].lane).forEach(([n, v]) => { const l = laneTot[n] || (laneTot[n] = { in: 0, out: 0 }); l.in += v.in; l.out += v.out; }));
  let pk = ks.length ? ks.reduce((a, k) => hours[k].count > hours[a].count ? k : a, ks[0]) : null;
  const prev = hourKey(new Date(new Date(day + 'T12:00:00').getTime() - 864e5)).slice(0, 10), pt = Object.keys(hours).filter(k => k.startsWith(prev)).reduce((a, k) => a + hours[k].count, 0);
  const cmp = pt ? `${total >= pt ? 'มากกว่า' : 'น้อยกว่า'}วันก่อนหน้า ${Math.abs(Math.round((total - pt) / pt * 100))}% (${pt} คัน)` : 'ไม่มีข้อมูลวันก่อนหน้าเทียบ';
  const hs = [...Array(24).keys()].map(h => String(h).padStart(2, '0')), c = document.createElement('canvas'); c.width = 900; c.height = 260;
  drawBars(c, hs, hs.map(h => (hours[`${day} ${h}:00`] || { count: 0 }).count), { color: '#0284c7', int: true, bg: '#ffffff', tx: '#1a1a1a', mut: '#666666' });
  const row = (a, b) => `<tr><td>${a}</td><td style="text-align:right"><b>${b}</b></td></tr>`;
  return `<!doctype html><meta charset="utf-8"><title>สรุปรายวัน ${day}</title><style>body{font-family:'IBM Plex Sans Thai',Tahoma,sans-serif;color:#1a1a1a;margin:24px;max-width:820px}h1{margin:0 0 4px}h2{margin:18px 0 6px;font-size:16px;border-bottom:1px solid #ccc;padding-bottom:3px}table{width:100%;border-collapse:collapse}td{padding:4px 6px;border-bottom:1px solid #eee}.sm{color:#666;font-size:12px}img{width:100%}</style>
<h1>Argus สรุปรายวัน</h1><div class="sm">วันที่ ${day} · สร้างเมื่อ ${new Date().toLocaleString('th-TH')}</div>
<h2>จราจร</h2><table>${row('รถข้ามเส้น A ทั้งหมด (คัน)', total)}${types.map(t => row('&nbsp;&nbsp;' + t[0], t[1])).join('')}${row('ความเร็วเฉลี่ย (กม./ชม.)', sN ? (sSum / sN).toFixed(1) : '-')}${row('ความเร็วสูงสุด (กม./ชม.)', sN ? sMax.toFixed(1) : '-')}${row('เกินกำหนดความเร็ว (คัน)', over)}${row('ชั่วโมงที่รถมากสุด', pk ? pk.slice(11) + ' (' + hours[pk].count + ' คัน)' : '-')}${row('เทียบวันก่อนหน้า', cmp)}</table>
<h2>จำนวนรถรายชั่วโมง</h2><img src="${c.toDataURL('image/png')}">
${Object.keys(laneTot).length ? '<h2>ช่องจราจร</h2><table><tr class="sm"><td>ช่อง</td><td style="text-align:right">เข้า / ออก</td></tr>' + Object.entries(laneTot).map(([n, v]) => row(n, v.in + ' / ' + v.out)).join('') + '</table>' : ''}
<h2>คนและเหตุการณ์</h2><table>${row('คนเข้า / ออก', pin + ' / ' + pout)}${row('ใบหน้าสูงสุดพร้อมกัน', mf)}${row('เหตุการณ์ผิดปกติ (ครั้ง)', ev)}</table>
<p class="sm">ข้อมูลมาจากสถิติรายชั่วโมงที่สะสมในเบราว์เซอร์ ตัวเลขเป็นผลการตรวจจับอัตโนมัติ อาจคลาดเคลื่อน</p>`;
}
function openDaily() {
  const days = [...new Set(Object.keys(hours).map(k => k.slice(0, 10)))].sort().reverse();
  if (!days.length) return msg('ยังไม่มีข้อมูลรายชั่วโมง เริ่มตรวจจับก่อน');
  $('dDay').innerHTML = days.map(d => `<option>${d}</option>`).join(''); $('daily').style.display = 'flex'; $('dFrame').srcdoc = buildDaily(days[0]);
}
$('bDaily').onclick = openDaily;
$('dDay').onchange = () => { $('dFrame').srcdoc = buildDaily($('dDay').value); };
$('dClose').onclick = () => { $('daily').style.display = 'none'; };
$('dPrint').onclick = () => { try { $('dFrame').contentWindow.focus(); $('dFrame').contentWindow.print(); } catch (e) { msg('พิมพ์ไม่ได้: ' + e.message); } };

// ---------------- live share (WebRTC, copy/paste codes, no server) ----------------
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const u8b64 = u => { let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t); };
async function packCode(o) {
  const j = JSON.stringify(o);
  if (window.CompressionStream) return 'G' + u8b64(new Uint8Array(await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()));
  return 'R' + btoa(unescape(encodeURIComponent(j)));
}
async function unpackCode(t) {
  t = t.replace(/\s+/g, '');
  if (t[0] === 'G') return JSON.parse(await new Response(new Blob([Uint8Array.from(atob(t.slice(1)), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  return JSON.parse(decodeURIComponent(escape(atob(t.slice(1)))));
}
const waitIce = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const f = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', f); ok(); } }; pc.addEventListener('icegatheringstatechange', f); setTimeout(ok, 4000); });
const statsPayload = () => ({ now: tracks.filter(t => !t.miss).length, cnt: stats.count, over: stats.over, avg: stats.speeds.length ? stats.speeds.reduce((a, b) => a + b, 0) / stats.speeds.length : 0, faces: faces.length, pin: pIn, pout: pOut, ev: Object.values(evCount).reduce((a, b) => a + b, 0), t: new Date().toLocaleTimeString('th-TH') });
function showStats(o) { $('shStats').innerHTML = `อัปเดต ${o.t} · รถในภาพ <b>${o.now}</b> · ข้ามเส้น A <b>${o.cnt}</b> · เฉลี่ย <b>${o.avg.toFixed(1)}</b> กม./ชม. · เกินกำหนด <b>${o.over}</b> · ใบหน้า <b>${o.faces}</b> · คนเข้า/ออก <b>${o.pin}/${o.pout}</b> · เหตุการณ์ <b>${o.ev}</b>`; }
function shClose() { clearInterval(shTimer); shTimer = null; if (shPc) { try { shPc.close(); } catch (e) {} shPc = null; } shDc = null; $('shVideo').style.display = 'none'; $('shVideo').srcObject = null; }
function shWatch(pc) { pc.onconnectionstatechange = () => { $('shInfo').textContent = 'สถานะ: ' + pc.connectionState; }; }
$('bShare').onclick = () => { $('share').style.display = 'flex'; };
$('shClose').onclick = () => { $('share').style.display = 'none'; };
$('shStop').onclick = () => { shClose(); $('shInfo').textContent = 'ตัดการเชื่อมต่อแล้ว'; };
$('shCopy').onclick = async () => { try { await navigator.clipboard.writeText($('shMine').value); msg('คัดลอกรหัสแล้ว'); } catch (e) { $('shMine').select(); document.execCommand('copy'); } };
$('shHost').onclick = async () => {
  if (!cv.width || !running) return msg('เริ่มตรวจจับก่อน (เปิดกล้อง/วิดีโอ/จับจอ) แล้วค่อยสร้างรหัสแชร์');
  shClose(); shRole = 'host'; const pc = shPc = new RTCPeerConnection(ICE); shWatch(pc);
  const cs = cv.captureStream(15); cs.getTracks().forEach(t => pc.addTrack(t, cs));
  const dc = shDc = pc.createDataChannel('stats'); dc.onopen = () => { shTimer = setInterval(() => { try { dc.send(JSON.stringify(statsPayload())); } catch (e) {} }, 2000); };
  await pc.setLocalDescription(await pc.createOffer()); await waitIce(pc);
  $('shMine').value = await packCode(pc.localDescription); $('shInfo').textContent = 'ส่งรหัสนี้ให้ผู้ชม แล้ววางรหัสตอบกลับด้านล่าง กด "เชื่อมต่อ"';
};
$('shView').onclick = () => { shClose(); shRole = 'view'; $('shMine').value = ''; $('shInfo').textContent = 'วางรหัสต้นทางด้านล่าง แล้วกด "เชื่อมต่อ" จะได้รหัสตอบกลับให้ส่งไปให้ต้นทาง'; };
$('shGo').onclick = async () => {
  try {
    const d = await unpackCode($('shTheirs').value);
    if (shRole === 'host') { if (!shPc) return; await shPc.setRemoteDescription(d); $('shInfo').textContent = 'กำลังเชื่อมต่อ...'; return; }
    if (shRole !== 'view') return msg('เลือก "ต้นทาง" หรือ "ผู้ชม" ก่อน');
    shClose(); const pc = shPc = new RTCPeerConnection(ICE); shWatch(pc);
    pc.ontrack = e => { const v = $('shVideo'); v.srcObject = e.streams[0]; v.style.display = 'block'; v.play().catch(() => {}); };
    pc.ondatachannel = e => { e.channel.onmessage = m => { try { showStats(JSON.parse(m.data)); } catch (x) {} }; };
    await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); await waitIce(pc);
    $('shMine').value = await packCode(pc.localDescription); $('shInfo').textContent = 'คัดลอกรหัสของฉันส่งกลับให้ต้นทาง';
  } catch (e) { msg('รหัสไม่ถูกต้อง: ' + e.message); }
};

// ---------------- hotkeys ----------------
function snapshotPng() { if (!cv.width) return msg('ยังไม่มีภาพ'); cv.toBlob(b => { download(b, 'argus_frame_' + stamp() + '.png'); msg('เซฟภาพหน้าจอแล้ว'); }); }
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
    if (running) stopAll(); else if (lastSrc && !lastSrc.fromFile) start(false, lastSrc.screen); else msg('ยังไม่มีแหล่งภาพให้เริ่มใหม่'); }
  else if (k === 's') saveReport(true);
  else if (k === 'p') snapshotPng();
  else if (k === 'f') $('bFull').click();
  else if (k === 'h') $('bHeat').click();
  else if (k === 't') $('bTheme').click();
  else if (k === '?') msg('ปุ่มลัด: เว้นวรรค หยุด/เริ่มใหม่ · S บันทึกรายงาน · P เซฟภาพ · F เต็มจอ · H heatmap · T สลับสว่าง/มืด');
});

// ---------------- profiles ----------------
const PROF_VALS = ['ya', 'yb', 'dist', 'lim', 'faceGrid', 'snapMax', 'ruleHour', 'ruleOver', 'ruleIdle', 'ruleStop', 'nBright', 'nContrast', 'autoEvery', 'motionSens'];
const PROF_CHK = ['noSnap', 'stampOn', 'clipOn', 'zoneSound', 'autoReset', 'night', 'nAuto', 'blurFace', 'stopZone', 'motionGate'];
const getProfs = () => { try { return JSON.parse(localStorage.getItem('argus-profiles') || '{}'); } catch (e) { return {}; } };
const frac = o => o ? (o.fr ? { x: o.x, y: o.y, w: o.w, h: o.h } : { x: o.x / cv.width, y: o.y / cv.height, w: o.w / cv.width, h: o.h / cv.height }) : null;
function collectProfile() {
  return { v: 1, vals: Object.fromEntries(PROF_VALS.map(i => [i, $(i).value])), chk: Object.fromEntries(PROF_CHK.map(i => [i, $(i).checked])),
    on: { ...on }, ln: JSON.parse(JSON.stringify(LN)), nz: nz.map(z => ({ ...frac(z), id: z.id, name: z.name, mode: z.mode, from: z.from, to: z.to, sec: z.sec })), lanes: lanes.map(l => ({ ...frac(l), name: l.name, c: l.c })), zone: frac(zone) };
}
async function applyProfile(p) {
  PROF_VALS.forEach(i => { if (p.vals && p.vals[i] !== undefined) $(i).value = p.vals[i]; });
  PROF_CHK.forEach(i => { if (p.chk && p.chk[i] !== undefined) $(i).checked = p.chk[i]; });
  ['noSnap', 'clipOn', 'autoEvery', 'ruleHour'].forEach(i => $(i).onchange && $(i).onchange());
  if (p.ln) { LN = p.ln; syncSlider('A'); syncSlider('B'); }
  lanes = (p.lanes || []).map((l, i) => ({ ...l, id: i + 1, in: 0, out: 0, fr: true })); laneSeq = lanes.length + 1;
  nz = (p.nz || []).map(z => ({ ...z, fr: true })); nzSeq = nz.reduce((m, z) => Math.max(m, z.id), 0) + 1; renderNz();
  zone = p.zone ? { ...p.zone, fr: true } : null; zoneHit = false; $('bZone').textContent = zone ? 'ล้างโซนเตือน' : 'วาดโซนเตือน';
  if (cvReady) fixFractions();
  for (const k of FEATS) if (p.on && p.on[k] !== undefined) await setFeat(k, !!p.on[k]);
  render();
}
function refreshProfs(sel) {
  const names = Object.keys(getProfs()); $('profSel').innerHTML = names.length ? names.map(n => `<option>${n.replace(/</g, '&lt;')}</option>`).join('') : '<option value="">(ยังไม่มี)</option>';
  if (sel && names.includes(sel)) $('profSel').value = sel;
}
$('bProfSave').onclick = () => {
  const name = (prompt('ตั้งชื่อโปรไฟล์ (เช่น กล้องหน้าบ้าน)', $('profSel').value || '') || '').trim(); if (!name) return;
  const all = getProfs(); all[name] = collectProfile();
  try { localStorage.setItem('argus-profiles', JSON.stringify(all)); localStorage.setItem('argus-prof-last', name); } catch (e) { return msg('บันทึกไม่ได้: ' + e.message); }
  refreshProfs(name); msg('บันทึกโปรไฟล์ "' + name + '" แล้ว');
};
$('bProfLoad').onclick = async () => {
  const n = $('profSel').value, p = getProfs()[n]; if (!p) return msg('ยังไม่มีโปรไฟล์ให้ใช้');
  await applyProfile(p); try { localStorage.setItem('argus-prof-last', n); } catch (e) {} msg('ใช้โปรไฟล์ "' + n + '" แล้ว');
};
$('bProfDel').onclick = () => {
  const n = $('profSel').value; if (!n || !confirm('ลบโปรไฟล์ "' + n + '" ใช่ไหม?')) return;
  const all = getProfs(); delete all[n]; try { localStorage.setItem('argus-profiles', JSON.stringify(all)); } catch (e) {} refreshProfs();
};
$('profAuto').onchange = () => { try { localStorage.setItem('argus-prof-auto', $('profAuto').checked ? '1' : '0'); } catch (e) {} };
try { if (localStorage.getItem('argus-prof-auto') === '0') $('profAuto').checked = false; } catch (e) {}
refreshProfs(localStorage.getItem('argus-prof-last'));
if ($('profAuto').checked) { const n = localStorage.getItem('argus-prof-last'), p = n && getProfs()[n]; if (p) applyProfile(p).then(() => msg('ใช้โปรไฟล์ล่าสุด "' + n + '" อัตโนมัติ')); }

// ---------------- install as app (PWA) ----------------
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; $('bInstall').style.display = ''; });
$('bInstall').onclick = async () => { if (!installEv) return; installEv.prompt(); await installEv.userChoice; installEv = null; $('bInstall').style.display = 'none'; };
addEventListener('appinstalled', () => { $('bInstall').style.display = 'none'; msg('ติดตั้งแล้ว เปิดได้จากไอคอนบนเดสก์ท็อป/เมนู Start'); });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});

// light / dark theme: same setting as the Hub (localStorage "hub-theme"; light = no attribute)
$('bTheme').onclick = () => {
  const root = document.documentElement, dark = root.getAttribute('data-theme') !== 'dark';
  if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
  try { localStorage.setItem('hub-theme', dark ? 'dark' : 'light'); } catch (e) {}
};
