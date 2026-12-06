// Traffic AI Vision (web) - runs entirely in the browser. No server, no cost.
const $ = id => document.getElementById(id);
const vid = $('v'), cv = $('c'), ctx = cv.getContext('2d');
const CLASSES = { car: 'รถยนต์', motorcycle: 'มอเตอร์ไซค์', bus: 'รถบัส', truck: 'รถบรรทุก' };

let faceDet = null, faceOn = false, faces = [];
let facing = 'environment', isScreen = false;
let ftracks = [], fnext = 1, pIn = 0, pOut = 0, zone = null, drawZone = false, zoneHit = false;
let peopleLog = [], lastCount = -1, snaps = [], lastSnap = 0, lastBeep = 0;
let model = null, running = false, isFile = false, stream = null;
let tracks = [], nextId = 1, heat = null, heatOn = true;
let stats, records = [];
let lastT = 0, frames = 0, fpsT = performance.now();

function resetStats() {
  stats = { count: 0, over: 0, speeds: [], types: {} };
  records = []; $('log').innerHTML = '';
  tracks = []; nextId = 1; heat = null;
  ftracks = []; pIn = pOut = 0; peopleLog = []; lastCount = -1;
  render();
}
resetStats();

const msg = t => $('msg').textContent = t || '';
const setSt = (t, live) => { $('st').textContent = t; $('st').classList.toggle('live', !!live); };

async function loadModel() {
  if (model) return;
  $('mdl').textContent = 'กำลังโหลดโมเดล...';
  await tf.ready();
  model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
  $('mdl').textContent = 'โมเดลพร้อม (COCO-SSD)';
}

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
        row.innerHTML = `<span>#${t.id} ${CLASSES[t.cls] || t.cls}</span><span>${t.speed.toFixed(1)} กม./ชม.</span>`;
        $('log').prepend(row);
      }
    }
  }
}

async function loop() {
  if (!running) return;
  if (vid.ended) { setSt('วิดีโอจบแล้ว', false); running = false; return; }
  const now = isFile ? vid.currentTime : performance.now() / 1000;
  if (now !== lastT || !isFile) {
    lastT = now;
    const all = await model.detect(vid, 20, 0.45);
    const dets = all.filter(d => CLASSES[d.class]);
    track(dets, now);
    faces = faceOn && faceDet ? detectFaces(vid, cv.width, cv.height) : [];
    if (faceOn) peopleLogic(now);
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

function draw() {
  ctx.drawImage(vid, 0, 0, cv.width, cv.height);
  if (heatOn && heat) {
    const W = Math.ceil(cv.width / 16); let mx = 1; for (const v of heat) if (v > mx) mx = v;
    for (let i = 0; i < heat.length; i++) if (heat[i] > 0) {
      const k = heat[i] / mx; ctx.fillStyle = `hsla(${(1 - k) * 240},100%,50%,${0.15 + k * 0.4})`;
      ctx.fillRect((i % W) * 16, Math.floor(i / W) * 16, 16, 16);
    }
  }
  const lim = +$('lim').value, lw = Math.max(2, cv.width / 400), fs = Math.max(12, cv.width / 60);
  ctx.lineWidth = lw; ctx.font = `600 ${fs}px sans-serif`;
  [['A', $('ya').value, '#22c55e'], ['B', $('yb').value, '#f59e0b']].forEach(([n, p, c]) => {
    const y = p / 100 * cv.height; ctx.strokeStyle = c; ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); ctx.fillText(n, 8, y - 6);
  });
  ctx.strokeStyle = '#e879f9';
  for (const f of faces) { const b = f.boundingBox; ctx.strokeRect(b.originX, b.originY, b.width, b.height); }
  if (zone) {
    ctx.save(); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = zoneHit ? '#ef4444' : '#e879f9'; ctx.setLineDash([10, 6]);
    ctx.fillStyle = zoneHit ? 'rgba(239,68,68,.25)' : 'rgba(232,121,249,.10)';
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h); ctx.strokeRect(zone.x, zone.y, zone.w, zone.h); ctx.restore();
  }
  for (const t of tracks) {
    if (t.miss) continue;
    const over = t.speed !== null && t.speed > lim;
    const c = over ? '#ef4444' : t.speed !== null ? '#22c55e' : '#38bdf8';
    ctx.strokeStyle = c; ctx.strokeRect(...t.box);
    const label = `#${t.id} ${CLASSES[t.cls] || t.cls}` + (t.speed !== null ? ` ${t.speed.toFixed(0)} กม./ชม.` : '');
    const w = ctx.measureText(label).width + 8;
    ctx.fillStyle = c; ctx.fillRect(t.box[0], t.box[1] - fs - 4, w, fs + 4);
    ctx.fillStyle = '#04141e'; ctx.fillText(label, t.box[0] + 4, t.box[1] - 5);
  }
}

// Face detection (boxes + count only, no identification) - MediaPipe, free
// Tiled detection: small faces (CCTV / screen capture) are missed by the short-range model on the full frame,
// so we also scan zoomed-in overlapping tiles and merge duplicates.
const tileCv = document.createElement('canvas'), tileCtx = tileCv.getContext('2d', { willReadFrequently: false });
function detectFaces(src, W, H) {
  const g = +$('faceGrid').value, out = [];
  if (g <= 1) return faceDet.detect(src).detections;
  const tw = W / g * 1.3, th = H / g * 1.3; // 30% overlap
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
const iouB = (a, b) => {
  const x1 = Math.max(a.originX, b.originX), y1 = Math.max(a.originY, b.originY);
  const x2 = Math.min(a.originX + a.width, b.originX + b.width), y2 = Math.min(a.originY + a.height, b.originY + b.height);
  const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return i / (a.width * a.height + b.width * b.height - i || 1);
};
async function toggleFaces(btn) {
  if (faceOn) { faceOn = false; btn.classList.remove('on'); return; }
  try {
    if (!faceDet) {
      msg('กำลังโหลดโมเดลใบหน้า...');
      const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const m = await import(V + '/vision_bundle.mjs');
      const fs = await m.FilesetResolver.forVisionTasks(V + '/wasm');
      faceDet = await m.FaceDetector.createFromOptions(fs, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' },
        runningMode: 'IMAGE', minDetectionConfidence: 0.35 });
      msg('');
    }
    faceOn = true; btn.classList.add('on');
  } catch (e) { msg('โหลดโมเดลใบหน้าไม่ได้: ' + e.message); }
}

// ---- people logic: in/out counting, zone alert, snapshots, count log ----
function beep() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain();
    o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start(); o.stop(a.currentTime + 0.25); } catch (e) {}
}
function peopleLogic(now) {
  const yA = $('ya').value / 100 * cv.height, maxD = cv.width * 0.12;
  const pts = faces.map(f => { const b = f.boundingBox; return { x: b.originX + b.width / 2, y: b.originY + b.height / 2 }; });
  const used = new Set();
  for (const t of ftracks) {
    let bi = -1, bd = maxD;
    pts.forEach((p, i) => { if (used.has(i)) return; const d = Math.hypot(p.x - t.x, p.y - t.y); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) {
      used.add(bi); const p = pts[bi];
      if ((t.y - yA) * (p.y - yA) < 0) { p.y > t.y ? pIn++ : pOut++; }
      t.x = p.x; t.y = p.y; t.miss = 0;
    } else t.miss++;
  }
  pts.forEach((p, i) => { if (!used.has(i)) ftracks.push({ id: fnext++, x: p.x, y: p.y, miss: 0 }); });
  ftracks = ftracks.filter(t => t.miss < 10);

  zoneHit = !!zone && pts.some(p => p.x > zone.x && p.x < zone.x + zone.w && p.y > zone.y && p.y < zone.y + zone.h);
  const t = performance.now();
  if (zoneHit && $('zoneSound').checked && t - lastBeep > 1500) { lastBeep = t; beep(); }

  if (faces.length !== lastCount) {
    lastCount = faces.length;
    peopleLog.push({ time: new Date().toLocaleString('th-TH'), count: faces.length, zone: zoneHit });
  }
  if (faces.length && t - lastSnap > 5000) {
    lastSnap = t;
    // save each face as its own cropped picture (with a margin), cropped from the clean video frame
    const crop = document.createElement('canvas'), cx = crop.getContext('2d');
    for (const f of faces.slice(0, 6)) {
      const bb = f.boundingBox, m = Math.max(bb.width, bb.height) * 0.35;
      const x = Math.max(0, bb.originX - m), y = Math.max(0, bb.originY - m);
      const w = Math.min(cv.width - x, bb.width + 2 * m), h = Math.min(cv.height - y, bb.height + 2 * m);
      crop.width = Math.round(w); crop.height = Math.round(h);
      cx.drawImage(vid, x, y, w, h, 0, 0, crop.width, crop.height);
      snaps.unshift({ url: crop.toDataURL('image/jpeg', 0.85), name: 'face_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '_' + snaps.length + '.jpg' });
    }
    snaps = snaps.slice(0, +$('snapMax').value);
    $('snapCount').textContent = '(เก็บไว้ ' + snaps.length + ' รูป · แสดง 24 รูปล่าสุด)';
    $('snaps').innerHTML = snaps.slice(0, 24).map(s => `<a href="${s.url}" download="${s.name}"><img src="${s.url}"></a>`).join('');
  }
}
async function exportSnaps() {
  if (!snaps.length) return msg('ยังไม่มีรูปที่จับได้');
  if (typeof JSZip === 'undefined') return msg('โหลดตัวบีบไฟล์ ZIP ไม่ได้ (ต้องต่ออินเทอร์เน็ต)');
  const zip = new JSZip();
  for (const sn of snaps) zip.file(sn.name, await (await fetch(sn.url)).blob());
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
  a.download = 'faces_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.zip'; a.click();
  msg('ดาวน์โหลดแล้ว ' + snaps.length + ' รูป (ไฟล์ ZIP)');
}
function exportPeople() {
  if (!peopleLog.length) return msg('ยังไม่มีข้อมูลคน (เปิด "ตรวจใบหน้า" ก่อน)');
  const rows = ['เวลา,จำนวนใบหน้า,อยู่ในโซนเตือน', ...peopleLog.map(r => [r.time, r.count, r.zone ? 'ใช่' : 'ไม่'].join(','))];
  rows.push('', `เข้า,${pIn}`, `ออก,${pOut}`);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'people_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.csv'; a.click();
}
// draw alert zone by dragging on the video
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
    drawZone = true; e.currentTarget.classList.add('on'); msg('ลากเมาส์/นิ้วบนภาพเพื่อวาดโซน');
  };
})();

function render() {
  $('kIn').textContent = faceOn ? pIn : '–'; $('kOut').textContent = faceOn ? pOut : '–';
  $('kFaces').textContent = faceOn ? faces.length : '–';
  $('kNow').textContent = tracks.filter(t => !t.miss).length;
  $('kCnt').textContent = stats.count;
  $('kOver').textContent = stats.over;
  const s = stats.speeds; $('kAvg').textContent = s.length ? (s.reduce((a, b) => a + b, 0) / s.length).toFixed(1) : '–';
  $('types').innerHTML = Object.keys(CLASSES).map(k => `<div class="k"><small>${CLASSES[k]}</small><b>${stats.types[k] || 0}</b></div>`).join('');
}

function exportCsv() {
  if (!records.length) return msg('ยังไม่มีข้อมูลความเร็ว');
  const rows = ['เวลา,รหัส,ประเภท,ความเร็ว(กม./ชม.),เกินกำหนด', ...records.map(r => [r.time, r.id, CLASSES[r.type] || r.type, r.speed, r.over ? 'ใช่' : 'ไม่'].join(','))];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'traffic_speed_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.csv'; a.click();
}

$('bCam').onclick = () => start(false);
$('bScreen').onclick = () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) return msg('เบราว์เซอร์นี้ไม่รองรับการจับหน้าจอ (ใช้ได้บนคอม Chrome/Edge)');
  start(false, true);
};
$('bFile').onclick = () => $('file').click();
$('file').onchange = e => { const f = e.target.files[0]; if (!f) return; stopAll(); vid.src = URL.createObjectURL(f); vid.loop = false; start(true); };
$('bStop').onclick = stopAll;
$('bHeat').onclick = e => { heatOn = !heatOn; e.target.classList.toggle('on', heatOn); };
$('bReset').onclick = resetStats;
$('bSwitch').onclick = () => { facing = facing === 'environment' ? 'user' : 'environment'; $('bSwitch').textContent = facing === 'environment' ? 'สลับกล้อง (ตอนนี้: หลัง)' : 'สลับกล้อง (ตอนนี้: หน้า)'; if (running && !isFile && !isScreen) start(false); };
$('bPeopleCsv').onclick = exportPeople;
$('bSnapZip').onclick = exportSnaps;
$('bFace').onclick = e => toggleFaces(e.currentTarget);
$('bCsv').onclick = exportCsv;
