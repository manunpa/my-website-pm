/**
 * API ข้อมูลแจ้งเตือน Telegram (ชีต BACKUP) สำหรับหน้า tg-wall.html
 * ส่งข้อมูลให้เฉพาะคนที่ล็อกอินเว็บแล้วเท่านั้น (ตรวจ Firebase token)
 *
 * อ่านเฉพาะ "N แถวท้ายสุด" ของแต่ละแท็บ (ไม่โหลดทั้งชีต) — คืนเรียงใหม่สุดก่อน
 * เว็บเรียก POST { idToken, limit?: 30 }  → { status, data: { "OB": [ {หัวคอลัมน์: ค่า}, ... ], ... } }
 * ไม่แก้ไขชีต อ่านอย่างเดียว
 *
 * วิธีติดตั้ง: เปิดชีต BACKUP → ส่วนขยาย → Apps Script → วางโค้ดนี้ทับทั้งไฟล์ → บันทึก
 * → เรียกใช้ authorize (ครั้งแรก) → การทำให้ใช้งานได้ → รายการใหม่ → เว็บแอป (เรียกใช้ในฐานะ: ฉัน / ผู้มีสิทธิ์: ทุกคน)
 */

// ===== ตั้งค่า =====
const SHEET_ID = '1HKVwU0ODJo_jyxe-3uCcJsRn5UMOYItjdzGFnow6hmA'; // ใช้เมื่อสคริปต์ไม่ได้ผูกกับชีต

// แท็บที่ส่งให้หน้าเว็บ (ต้องตรงกับชื่อแท็บในชีต)
const TAB_NAMES = ['OB', 'TOYOTA', 'NGV', 'SCA-MI-Demo', 'BSRC', 'SCC-Evidence',
                   'SOS-DTC', 'SCC-Notifications', 'SCA-Songdee-Demo'];
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;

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
  const limit = Math.max(1, Math.min(MAX_LIMIT, parseInt(body.limit, 10) || DEFAULT_LIMIT));
  return getData_(limit);
}

function doGet() {
  return json_({ status: 'error', error: 'unauthorized', message: 'ต้องเข้าสู่ระบบผ่านเว็บก่อน' });
}

// ===== อ่าน N แถวท้ายของแต่ละแท็บ =====
function getData_(limit) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SHEET_ID);
    const data = {};
    const missing = [];

    TAB_NAMES.forEach(function (name) {
      const sheet = ss.getSheetByName(name);
      if (!sheet) { missing.push(name); return; }
      const lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
      if (lastRow < 2 || lastCol < 1) { data[name] = []; return; }

      const headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
        .map(function (h) { return String(h).trim(); });
      const first = Math.max(2, lastRow - limit + 1);
      const rows = sheet.getRange(first, 1, lastRow - first + 1, lastCol).getDisplayValues();

      data[name] = rows.reverse()                       // ใหม่สุดก่อน
        .filter(function (r) { return r.some(function (c) { return c !== ''; }); })
        .map(function (r) {
          const o = {};
          headers.forEach(function (h, i) { if (h) o[h] = r[i]; });
          return o;
        });
    });

    return json_({ status: 'success', data: data, missing: missing });
  } catch (err) {
    return json_({ status: 'error', message: String(err) });
  }
}

// ทดสอบในหน้า Apps Script: เลือก testData → เรียกใช้ → ดูบันทึกการดำเนินการ
function testData() {
  const out = JSON.parse(getData_(3).getContent());
  if (out.status !== 'success') { Logger.log('ผิดพลาด: ' + out.message); return; }
  Object.keys(out.data).forEach(function (k) {
    const r = out.data[k];
    Logger.log(k + ': ' + r.length + ' แถว' + (r[0] ? ' | ล่าสุด ' + JSON.stringify(r[0]).slice(0, 150) : ''));
  });
  if (out.missing.length) Logger.log('ไม่พบแท็บ: ' + out.missing.join(', '));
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

  // ให้ Firebase (โปรเจกต์ที่ออก token นี้) ยืนยันลายเซ็นและสถานะบัญชีจริง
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

// ครั้งแรกหลังวางโค้ด: เลือกฟังก์ชันนี้แล้วกด "เรียกใช้" → ตรวจสอบสิทธิ์ → อนุญาต
// (ให้สคริปต์ติดต่อ Firebase ได้ — ถ้าไม่ทำ เว็บจะโหลดข้อมูลไม่ได้แม้ล็อกอินแล้ว)
function authorize() {
  UrlFetchApp.fetch('https://www.google.com');
}
