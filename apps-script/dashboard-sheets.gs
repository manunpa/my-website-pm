/**
 * API ข้อมูลทุกแท็บในสเปรดชีต สำหรับหน้า dashboard-report.html (รายงานแดชบอร์ด)
 * ส่งข้อมูลให้เฉพาะคนที่ล็อกอินเว็บแล้วเท่านั้น (ตรวจ Firebase token) — ใช้โค้ดเดียวกันได้ทั้ง 3 ชีต
 *
 * วิธีติดตั้ง (ทำทีละชีต):
 * 1. เปิดสเปรดชีต → ส่วนขยาย → Apps Script → วางโค้ดนี้ทับทั้งไฟล์ → บันทึก
 * 2. เลือกฟังก์ชัน authorize แล้วกด "เรียกใช้" → ตรวจสอบสิทธิ์ → อนุญาต
 * 3. การทำให้ใช้งานได้ → จัดการการทำให้ใช้งานได้ → ✏️ แก้ไข → เวอร์ชัน: "เวอร์ชันใหม่"
 *    ผู้ที่มีสิทธิ์เข้าถึง: "ทุกคน" → ทำให้ใช้งานได้ (ลิงก์ /exec เดิมไม่เปลี่ยน)
 *
 * คำตอบ: { ok: true, updated, sheets: { ชื่อแท็บ: [ {หัวคอลัมน์: ค่า}, ... ] } }
 */

// Firebase โปรเจกต์ที่ยอมรับ: projectId → Web API key (ค่าจาก firebaseConfig ใน firebase-guard.js ไม่ใช่ความลับ — แยกเป็น 2 ท่อนเพื่อไม่ให้ถูกซ่อนเป็น ••• ตอนคัดลอก)
const FIREBASE_PROJECTS = {
  'my-login-project-26857': ['AIzaSyD7HPOh', 'loICyxEyDTfR8yRiH2rT--q4fVo'].join('') // my-website-pm
};

// ===== เว็บเรียกผ่าน POST พร้อม token เท่านั้น =====
function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  if (!verifyFirebaseToken_(body.idToken)) {
    return json_({ status: 'error', error: 'unauthorized', reason: FAIL_REASON_, message: 'เซสชันหมดอายุหรือไม่มีสิทธิ์ กรุณาล็อกอินใหม่' });
  }
  return json_(readAll_(body.sheet));
}

// เปิด URL ตรงๆ ในเบราว์เซอร์ → ไม่ให้ข้อมูล
function doGet() {
  return json_({ status: 'error', error: 'unauthorized', message: 'ต้องเข้าสู่ระบบผ่านเว็บก่อน' });
}

// ===== อ่านทุกแท็บ (หรือแท็บเดียวถ้าระบุชื่อ) ข้ามแถวว่าง =====
function readAll_(only) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheets = {};
    ss.getSheets().forEach(function (sh) {
      const name = sh.getName();
      if (only && only !== name) return;
      const values = sh.getDataRange().getDisplayValues();
      if (!values.length || !values[0].length) { sheets[name] = []; return; }
      const head = values.shift().map(function (h, i) { return String(h).trim() || ('col' + (i + 1)); });
      sheets[name] = values
        .filter(function (row) { return row.some(function (c) { return c !== ''; }); })
        .map(function (row) {
          const o = {};
          head.forEach(function (h, i) { o[h] = row[i]; });
          return o;
        });
    });
    return { ok: true, updated: new Date().toISOString(), title: ss.getName(), sheets: sheets };
  } catch (err) {
    return { status: 'error', message: String(err) };
  }
}

// ทดสอบในหน้า Apps Script: เลือกฟังก์ชันนี้แล้วกด "เรียกใช้" → ดูจำนวนแถวที่ "บันทึกการดำเนินการ"
function testData() {
  const out = readAll_();
  if (!out.ok) { Logger.log('ผิดพลาด: ' + out.message); return; }
  Object.keys(out.sheets).forEach(function (n) { Logger.log(n + ': ' + out.sheets[n].length + ' แถว'); });
}

// ===== ตรวจ Firebase ID token — ใช้ได้คืน {uid, email} ไม่ได้คืน null (จำผลไว้ไม่เกิน 5 นาที) =====
let FAIL_REASON_ = '';
function verifyFirebaseToken_(idToken) {
  FAIL_REASON_ = 'no-token';
  if (typeof idToken !== 'string' || idToken.length < 100 || idToken.length > 4096) return null;
  FAIL_REASON_ = 'claims';

  const claims = decodeJwtPayload_(idToken);
  const now = Math.floor(Date.now() / 1000);
  const apiKey = claims && Object.prototype.hasOwnProperty.call(FIREBASE_PROJECTS, claims.aud)
    ? FIREBASE_PROJECTS[claims.aud] : null;
  if (!apiKey || claims.iss !== 'https://securetoken.google.com/' + claims.aud ||
      !(claims.exp > now)) return null;

  const cache = CacheService.getScriptCache();
  const key = 'fbtok_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, idToken));
  const hit = cache.get(key);
  if (hit) return JSON.parse(hit);

  const res = UrlFetchApp.fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + apiKey, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ idToken: idToken }),
      muteHttpExceptions: true
    });
  if (res.getResponseCode() !== 200) {
    let msg = '';
    try { msg = JSON.parse(res.getContentText()).error.message; } catch (err) {}
    FAIL_REASON_ = 'lookup:' + String(msg || res.getResponseCode()).slice(0, 80);
    return null;
  }
  FAIL_REASON_ = 'account';
  const u = (JSON.parse(res.getContentText()).users || [])[0];
  if (!u || u.disabled || u.localId !== claims.sub) return null;

  const user = { project: claims.aud, uid: u.localId, email: String(u.email || '').toLowerCase() };
  const ttl = Math.min(300, claims.exp - now);
  if (ttl > 0) cache.put(key, JSON.stringify(user), ttl);
  return user;
}

function decodeJwtPayload_(jwt) {
  try {
    const part = jwt.split('.')[1];
    const pad = part + '==='.slice((part.length + 3) % 4);
    return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(pad)).getDataAsString());
  } catch (err) {
    return null;
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ครั้งแรกหลังวางโค้ด: เลือกฟังก์ชันนี้แล้วกด "เรียกใช้" → อนุญาต (ให้สคริปต์ติดต่อ Firebase ได้)
function authorize() {
  UrlFetchApp.fetch('https://www.google.com');
}
