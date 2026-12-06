// Traffic AI Vision (web) - runs entirely in the browser. No server, no cost.
const $ = id => document.getElementById(id);
const vid = $('v'), cv = $('c'), ctx = cv.getContext('2d');
const CLASSES = { car: 'รถยนต์', motorcycle: 'มอเตอร์ไซค์', bus: 'รถบัส', truck: 'รถบรรทุก' };

let faceDet = null, faceOn = false, faces = [];
let model = null, running = false, isFile = false, stream = null;
let tracks = [], nextId = 1, heat = null, heatOn = true;
let stats, records = [];
let lastT = 0, frames = 0, fpsT = performance.now();

function resetStats() {
  stats = { count: 0, over: 0, speeds: [], types: {} };
  records = []; $('log').innerHTML = '';
  tracks = []; nextId = 1; heat = null;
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

async function start(fromFile) {
  try {
    stopAll(); msg(''); await loadModel();
    isFile = fromFile;
    if (!fromFile) {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      vid.srcObject = stream;
    }
    await vid.play();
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
    faces = faceOn && faceDet ? faceDet.detect(vid).detections : [];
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
        runningMode: 'IMAGE', minDetectionConfidence: 0.5 });
      msg('');
    }
    faceOn = true; btn.classList.add('on');
  } catch (e) { msg('โหลดโมเดลใบหน้าไม่ได้: ' + e.message); }
}

function render() {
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
$('bFile').onclick = () => $('file').click();
$('file').onchange = e => { const f = e.target.files[0]; if (!f) return; stopAll(); vid.src = URL.createObjectURL(f); vid.loop = false; start(true); };
$('bStop').onclick = stopAll;
$('bHeat').onclick = e => { heatOn = !heatOn; e.target.classList.toggle('on', heatOn); };
$('bReset').onclick = resetStats;
$('bFace').onclick = e => toggleFaces(e.currentTarget);
$('bCsv').onclick = exportCsv;
