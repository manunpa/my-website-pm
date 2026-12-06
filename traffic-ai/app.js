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
const FEATS = ['vehicle', 'person', 'bicycle', 'light', 'face', 'drowsy', 'yawn', 'lookaway', 'phone'];
const on = { vehicle: true }; // enabled detections
const faceNeeded = () => on.face || on.drowsy || on.yawn || on.lookaway;
const driverNeeded = () => on.drowsy || on.yawn || on.lookaway;

let facing = 'environment', isScreen = false;
let model = null, running = false, isFile = false, stream = null;
let tracks = [], nextId = 1, heat = null, heatOn = true;
let stats, records = [];
let others = [], cur = { person: 0, bicycle: 0, light: 0, phone: 0 };
let faces = [], faceAssign = [], ftracks = [], fnext = 1, pIn = 0, pOut = 0;
let zone = null, drawZone = false, zoneHit = false;
let peopleLog = [], lastCount = -1, snaps = [], lastSnap = 0, lastBeep = 0;
let events = [], evCount = { drowsy: 0, yawn: 0, away: 0, phone: 0 }, lastPhoneEv = -99, lastLm = 0;
let sessionStart = Date.now(), maxFaces = 0;
let lastT = 0, frames = 0, fpsT = performance.now();

function resetStats() {
  stats = { count: 0, over: 0, speeds: [], types: {} };
  records = []; $('log').innerHTML = ''; $('events').innerHTML = ''; events = [];
  evCount = { drowsy: 0, yawn: 0, away: 0, phone: 0 };
  tracks = []; nextId = 1; heat = null; sessionStart = Date.now(); maxFaces = 0;
  ftracks = []; pIn = pOut = 0; peopleLog = []; lastCount = -1;
  render();
}
resetStats();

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
      msg('');
    } catch (e) { msg('โหลดโมเดลไม่ได้: ' + e.message); return false; }
  }
  on[k] = val; paintFeat(k); render();
  return true;
}
document.querySelectorAll('[data-feat]').forEach(b => b.onclick = () => setFeat(b.dataset.feat, !on[b.dataset.feat]));
$('bAll').onclick = async () => {
  let ok = true;
  for (const k of FEATS) ok = (await setFeat(k, true)) && ok;
  if (ok) msg('เปิดทุกฟังก์ชันแล้ว (อาจช้าลงเล็กน้อย)');
};
$('bNone').onclick = () => { FEATS.forEach(k => { on[k] = false; paintFeat(k); }); faces = []; others = []; render(); };

// ---------------- sources ----------------
function stopAll() {
  running = false;
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  vid.pause(); vid.removeAttribute('src'); vid.srcObject = null;
  setSt('หยุด', false);
}

async function start(fromFile, screen) {
  try {
    stopAll(); msg('');
    isFile = fromFile; isScreen = !!screen;
    if (screen) {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
      stream.getVideoTracks()[0].addEventListener('ended', stopAll);
      vid.srcObject = stream;
    } else if (!fromFile) {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 } }, audio: false });
      vid.srcObject = stream;
    }
    if (fromFile) { msg('กำลังโหลดโมเดล...'); await loadModel(); msg(''); }
    await vid.play();
    if (!fromFile) { msg('กำลังโหลดโมเดล...'); await loadModel(); msg(''); }
    cv.width = vid.videoWidth; cv.height = vid.videoHeight;
    heat = new Float32Array(Math.ceil(cv.width / 16) * Math.ceil(cv.height / 16));
    tracks = []; running = true; setSt('กำลังตรวจจับ', true);
    loop();
  } catch (e) {
    msg('เริ่มไม่ได้: ' + e.message + (location.protocol === 'http:' && location.hostname !== 'localhost' ? ' (กล้องต้องใช้ HTTPS)' : ''));
    setSt('ผิดพลาด', false);
  }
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
    dets.forEach((d, i) => { if (used.has(i)) return; const s = iou(t.box, d.bbox); if (s > bi) { bi = s; best = i; } });
    if (best !== null) {
      used.add(best); const d = dets[best];
      t.prevCy = t.cy; t.box = d.bbox; t.cy = d.bbox[1] + d.bbox[3]; // bottom edge = road contact
      t.cls = d.class; t.miss = 0; t.seen++;
    } else t.miss++;
  }
  dets.forEach((d, i) => {
    if (used.has(i)) return;
    const cy = d.bbox[1] + d.bbox[3];
    tracks.push({ id: nextId++, box: d.bbox, cy, prevCy: cy, cls: d.class, miss: 0, seen: 1, tA: null, tB: null, speed: null, counted: false });
  });
  tracks = tracks.filter(t => t.miss < 8);

  const yA = $('ya').value / 100 * cv.height, yB = $('yb').value / 100 * cv.height;
  const dist = +$('dist').value, lim = +$('lim').value;
  for (const t of tracks) {
    if (t.miss) continue;
    const cross = y => (t.prevCy - y) * (t.cy - y) < 0;
    if (cross(yA) && t.tA === null) {
      t.tA = now;
      if (!t.counted) { t.counted = true; stats.count++; stats.types[t.cls] = (stats.types[t.cls] || 0) + 1; }
    }
    if (cross(yB) && t.tB === null) t.tB = now;
    if (t.tA !== null && t.tB !== null && t.speed === null) {
      const dt = Math.abs(t.tB - t.tA);
      if (dt > 0.05) {
        t.speed = dist / dt * 3.6;
        const over = t.speed > lim;
        stats.speeds.push(t.speed); if (over) stats.over++;
        records.push({ time: new Date().toLocaleTimeString('th-TH'), id: t.id, type: t.cls, speed: t.speed.toFixed(1), over });
        const row = document.createElement('div'); if (over) row.className = 'bad';
        row.innerHTML = `<span>#${t.id} ${VEH[t.cls] || t.cls}</span><span>${t.speed.toFixed(1)} กม./ชม.</span>`;
        $('log').prepend(row);
      }
    }
  }
}

// ---------------- main loop ----------------
async function loop() {
  if (!running) return;
  if (vid.ended) { setSt('วิดีโอจบแล้ว', false); running = false; return; }
  const now = isFile ? vid.currentTime : performance.now() / 1000;
  if (now !== lastT || !isFile) {
    lastT = now;
    const needCoco = on.vehicle || on.person || on.bicycle || on.light || on.phone;
    let all = [];
    if (needCoco && model) all = await model.detect(vid, 25, 0.4);
    track(on.vehicle ? all.filter(d => VEH[d.class]) : [], now);
    others = all.filter(d => OTHER[d.class] && on[OTHER[d.class].k]);
    cur = { person: 0, bicycle: 0, light: 0, phone: 0 };
    for (const d of others) cur[OTHER[d.class].k]++;
    if (on.phone) phoneLogic(all, now);

    faces = faceNeeded() && faceDet ? detectFaces(vid, cv.width, cv.height) : [];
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

// ---------------- drawing ----------------
function label(text, x, y, color, fs) {
  const w = ctx.measureText(text).width + 8;
  ctx.fillStyle = color; ctx.fillRect(x, y - fs - 4, w, fs + 4);
  ctx.fillStyle = '#fff'; ctx.fillText(text, x + 4, y - 5);
}
function draw() {
  ctx.drawImage(vid, 0, 0, cv.width, cv.height);
  if (heatOn && heat && on.vehicle) {
    const W = Math.ceil(cv.width / 16); let mx = 1; for (const v of heat) if (v > mx) mx = v;
    for (let i = 0; i < heat.length; i++) if (heat[i] > 0) {
      const k = heat[i] / mx; ctx.fillStyle = `hsla(${(1 - k) * 240},100%,50%,${0.15 + k * 0.4})`;
      ctx.fillRect((i % W) * 16, Math.floor(i / W) * 16, 16, 16);
    }
  }
  const lim = +$('lim').value, lw = Math.max(2, cv.width / 400), fs = Math.max(12, cv.width / 60);
  ctx.lineWidth = lw; ctx.font = `600 ${fs}px sans-serif`;
  if (on.vehicle || faceNeeded()) [['A', $('ya').value, '#22c55e'], ['B', $('yb').value, '#f59e0b']].forEach(([n, p, c]) => {
    if (n === 'B' && !on.vehicle) return;
    const y = p / 100 * cv.height; ctx.strokeStyle = c; ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); ctx.fillText(n, 8, y - 6);
  });
  if (zone) {
    ctx.save(); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = zoneHit ? '#ef4444' : '#e879f9'; ctx.setLineDash([10, 6]);
    ctx.fillStyle = zoneHit ? 'rgba(239,68,68,.25)' : 'rgba(232,121,249,.10)';
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h); ctx.strokeRect(zone.x, zone.y, zone.w, zone.h); ctx.restore();
  }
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
const EV = { drowsy: 'ง่วง/ตาปิดนาน', yawn: 'หาว', away: 'หันหน้าออก/ก้มหน้า', phone: 'ถือมือถือ' };
function addEvent(type, text, snapBox) {
  evCount[type]++;
  events.push({ time: new Date().toLocaleString('th-TH'), type: EV[type], text });
  const row = document.createElement('div'); row.className = 'bad';
  row.innerHTML = `<span>${EV[type]}${text ? ' ' + text : ''}</span><span>${new Date().toLocaleTimeString('th-TH')}</span>`;
  $('events').prepend(row);
  beep();
  if (snapBox) saveFaceCrop(snapBox, 'event_' + type, EV[type] + (text ? ' ' + text : ''));
}
function saveFaceCrop(bb, prefix, status) {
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
  cx.drawImage(vid, x, y, w, h, 0, 0, cw, ch);
  if (stampOn) {
  cx.fillStyle = '#000'; cx.fillRect(0, ch, cw, bh);
  cx.fillStyle = '#fff'; cx.textBaseline = 'top'; cx.font = `600 ${fs}px "IBM Plex Sans Thai", sans-serif`;
  const d = new Date();
  cx.fillText(d.toLocaleDateString('th-TH') + ' ' + d.toLocaleTimeString('th-TH'), 6, ch + 5, cw - 12);
  cx.fillStyle = '#ffd24a';
  cx.fillText(status || ('พบใบหน้า ' + faces.length + ' คน'), 6, ch + 9 + fs, cw - 12);
  }
  snaps.unshift({ url: crop.toDataURL('image/jpeg', 0.85), name: `${prefix}_${stamp()}_${snaps.length}.jpg` });
  snaps = snaps.slice(0, +$('snapMax').value);
  $('bSnapZip').textContent = 'รูปทั้งหมด (ZIP) · ' + snaps.length;
  $('snapCount').textContent = '(เก็บไว้ ' + snaps.length + ' รูป · แสดง 24 รูปล่าสุด)';
  $('snaps').innerHTML = snaps.slice(0, 24).map(s => `<a href="${s.url}" download="${s.name}"><img src="${s.url}"></a>`).join('');
}

// ---------------- people logic: tracks, in/out, zone, snapshots, count log ----------------
function peopleLogic(now) {
  const yA = $('ya').value / 100 * cv.height, maxD = cv.width * 0.12;
  const pts = faces.map(f => { const b = f.boundingBox; return { x: b.originX + b.width / 2, y: b.originY + b.height / 2 }; });
  const used = new Set(); faceAssign = new Array(faces.length).fill(null);
  for (const t of ftracks) {
    let bi = -1, bd = maxD;
    pts.forEach((p, i) => { if (used.has(i)) return; const d = Math.hypot(p.x - t.x, p.y - t.y); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) {
      used.add(bi); const p = pts[bi]; faceAssign[bi] = t;
      if ((t.y - yA) * (p.y - yA) < 0) { p.y > t.y ? pIn++ : pOut++; }
      t.x = p.x; t.y = p.y; t.miss = 0;
    } else t.miss++;
  }
  pts.forEach((p, i) => { if (!used.has(i)) { const t = { id: fnext++, x: p.x, y: p.y, miss: 0, since: {}, last: {}, warn: '' }; ftracks.push(t); faceAssign[i] = t; } });
  ftracks = ftracks.filter(t => t.miss < 10);

  zoneHit = !!zone && pts.some(p => p.x > zone.x && p.x < zone.x + zone.w && p.y > zone.y && p.y < zone.y + zone.h);
  const tn = performance.now();
  if (zoneHit && tn - lastBeep > 1500) { lastBeep = tn; beep(); }

  if (faces.length > maxFaces) maxFaces = faces.length;
  if (faces.length !== lastCount) {
    lastCount = faces.length;
    peopleLog.push({ time: new Date().toLocaleString('th-TH'), count: faces.length, zone: zoneHit });
  }
  if (on.face && faces.length && tn - lastSnap > 5000) {
    lastSnap = tn;
    for (const f of faces.slice(0, 6)) saveFaceCrop(f.boundingBox, 'face');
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
  lmCtx.clearRect(0, 0, 256, 256); lmCtx.drawImage(vid, x0, y0, sw, sh, 0, 0, 256, 256);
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
function exportCsv() {
  if (!records.length) return msg('ยังไม่มีข้อมูลความเร็ว');
  download(csvBlob(['เวลา,รหัส,ประเภท,ความเร็ว(กม./ชม.),เกินกำหนด', ...records.map(r => [r.time, r.id, VEH[r.type] || r.type, r.speed, r.over ? 'ใช่' : 'ไม่'].join(','))]), 'traffic_speed_' + stamp() + '.csv');
}
function exportPeople() {
  if (!peopleLog.length) return msg('ยังไม่มีข้อมูลคน (เปิด "ใบหน้า" ก่อน)');
  download(csvBlob(['เวลา,จำนวนใบหน้า,อยู่ในโซนเตือน', ...peopleLog.map(r => [r.time, r.count, r.zone ? 'ใช่' : 'ไม่'].join(',')), '', `เข้า,${pIn}`, `ออก,${pOut}`]), 'people_' + stamp() + '.csv');
}
function exportSummary() {
  const sp = stats.speeds, dur = Math.round((Date.now() - sessionStart) / 1000);
  const hms = `${Math.floor(dur / 3600)} ชม. ${Math.floor(dur % 3600 / 60)} นาที ${dur % 60} วินาที`;
  const rows = [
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
    'ใบหน้าสูงสุดพร้อมกัน,' + maxFaces,
    'คนเข้า,' + pIn, 'คนออก,' + pOut,
    '',
    'เหตุการณ์ง่วง/ตาปิด,' + evCount.drowsy, 'เหตุการณ์หาว,' + evCount.yawn,
    'เหตุการณ์หันหน้าออก/ก้มหน้า,' + evCount.away, 'เหตุการณ์ถือมือถือ,' + evCount.phone,
    '',
    'โหมดเก็บรูป,' + ($('noSnap').checked ? 'ไม่เก็บรูป (รายงานอย่างเดียว)' : 'เก็บรูป ' + snaps.length + ' รูป'),
  ];
  download(csvBlob(rows), 'summary_' + stamp() + '.csv');
  msg('ดาวน์โหลดรายงานสรุปแล้ว');
}
function exportEvents() {
  if (!events.length) return msg('ยังไม่มีเหตุการณ์ผิดปกติ');
  download(csvBlob(['เวลา,เหตุการณ์,รายละเอียด', ...events.map(e => [e.time, e.type, e.text].join(','))]), 'events_' + stamp() + '.csv');
}
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); }); }
async function exportSnaps() {
  if (!snaps.length) return msg('ยังไม่มีรูปที่จับได้ (เปิด "ใบหน้า" แล้วรอให้ตรวจเจอใบหน้าก่อน)');
  try {
    if (typeof JSZip === 'undefined') {
      msg('กำลังโหลดตัวบีบไฟล์ ZIP...');
      try { await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'); }
      catch (e) { await loadScript('https://unpkg.com/jszip@3.10.1/dist/jszip.min.js'); }
    }
    msg('กำลังสร้าง ZIP ' + snaps.length + ' รูป...');
    await new Promise(r => setTimeout(r, 30)); // let the message paint
    const zip = new JSZip(), used = new Set();
    for (const sn of snaps) {
      let n = sn.name; for (let i = 2; used.has(n); i++) n = sn.name.replace('.jpg', '_' + i + '.jpg'); used.add(n);
      zip.file(n, sn.url.slice(sn.url.indexOf(',') + 1), { base64: true });
    }
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' }); // jpeg is already compressed
    download(blob, 'faces_' + stamp() + '.zip');
    msg('ดาวน์โหลด ZIP แล้ว ' + snaps.length + ' รูป (' + (blob.size / 1048576).toFixed(1) + ' MB) ดูที่โฟลเดอร์ Downloads');
  } catch (e) {
    // fallback: save pictures one by one
    msg('สร้าง ZIP ไม่ได้ (' + e.message + ') กำลังโหลดทีละรูป ถ้าเบราว์เซอร์ถามให้กดอนุญาตดาวน์โหลดหลายไฟล์');
    for (const sn of snaps) { const a = document.createElement('a'); a.href = sn.url; a.download = sn.name; a.click(); await new Promise(r => setTimeout(r, 250)); }
  }
}

// ---------------- alert zone drawing ----------------
(function () {
  const st = $('stage'); let p0 = null;
  const pos = e => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / cv.width, r.height / cv.height);
    return { x: (e.clientX - r.left - (r.width - cv.width * k) / 2) / k, y: (e.clientY - r.top - (r.height - cv.height * k) / 2) / k }; };
  st.addEventListener('pointerdown', e => { if (!drawZone) return; p0 = pos(e); zone = { x: p0.x, y: p0.y, w: 1, h: 1 }; st.setPointerCapture(e.pointerId); });
  st.addEventListener('pointermove', e => { if (!drawZone || !p0) return; const p = pos(e);
    zone = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }; });
  st.addEventListener('pointerup', () => { if (!drawZone) return; p0 = null; drawZone = false; $('bZone').classList.remove('on'); $('bZone').textContent = 'ล้างโซนเตือน';
    if (zone && (zone.w < 10 || zone.h < 10)) { zone = null; $('bZone').textContent = 'วาดโซนเตือน'; } msg(''); });
  $('bZone').onclick = e => {
    if (zone) { zone = null; zoneHit = false; e.currentTarget.textContent = 'วาดโซนเตือน'; return; }
    drawZone = true; e.currentTarget.classList.add('on'); msg('ลากเมาส์/นิ้วบนภาพเพื่อวาดโซน (ต้องเปิด "ใบหน้า" ถึงจะเตือน)');
  };
})();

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
  $('eDrowsy').textContent = evCount.drowsy; $('eYawn').textContent = evCount.yawn; $('eAway').textContent = evCount.away; $('ePhone').textContent = evCount.phone;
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
$('bReset').onclick = resetStats;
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
$('bCsv').onclick = exportCsv;

// light / dark theme: same setting as the Hub (localStorage "hub-theme"; light = no attribute)
$('bTheme').onclick = () => {
  const root = document.documentElement, dark = root.getAttribute('data-theme') !== 'dark';
  if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
  try { localStorage.setItem('hub-theme', dark ? 'dark' : 'light'); } catch (e) {}
};
