/* ข้อมูลแบบอ่านอย่างเดียว: ถามสำเนาใน MySQL บนเครื่อง 24 ชม. (SQL) และ Apps Script (Google Sheet) พร้อมกัน
 * แล้วใช้ฝั่งที่ตอบก่อน (ปกติคือ SQL) อีกฝั่งยกเลิกทิ้ง — ถ้า SQL ใช้ไม่ได้ ก็ได้จาก Sheet ตามเดิม
 *
 * - เครื่อง 24 ชม. ออกเน็ตผ่าน Cloudflare tunnel ลิงก์เปลี่ยนทุกครั้งที่รีเครื่อง (08:00 / 20:00)
 *   เครื่องเขียนลิงก์ล่าสุดไว้ใน Firestore ของโปรเจค my-web-p3 (apiEndpoints/lap) เอกสารนี้เปิดให้อ่านได้
 *   เพราะมีแค่ลิงก์ ตัว API ยังตรวจ Firebase token ของคนที่ล็อกอินเว็บนี้ทุกครั้ง
 * - สำเนาใน SQL อัปเดตจาก Sheet ทุก 5 นาที (โค้ดฝั่งเครื่อง: tg_api/sheet_mirror.py, api_server.py)
 * - ใช้กับการอ่านเท่านั้น การบันทึก (BBS, ตารางงาน, โควตาแผนที่ ฯลฯ) ยังไปที่ Apps Script ตรง
 */
import { fetchProtectedText } from './firebase-guard.js?v=20261208-cutoff';

const LINK_DOC = 'https://firestore.googleapis.com/v1/projects/my-web-p3/databases/(default)/documents/apiEndpoints/lap'
  + '?key=AIzaSyA5OM2om_4CnwTuFAixQGwxhtyUUmDjv7Y'; // Web API key ของ my-web-p3 (ค่าสาธารณะ)
const URL_RE = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/;
let base = null; // { url, at }

async function apiBase(fresh = false) {
  if (!fresh && base && Date.now() - base.at < 5 * 60 * 1000) return base.url;
  const res = await fetch(LINK_DOC, { cache: 'no-store' });
  if (!res.ok) throw new Error('อ่านลิงก์ SQL ไม่ได้ (HTTP ' + res.status + ')');
  const url = String((await res.json())?.fields?.url?.stringValue || '');
  if (!URL_RE.test(url)) throw new Error('ยังไม่มีลิงก์ SQL (เครื่องอาจกำลังรีสตาร์ต)');
  base = { url, at: Date.now() };
  return url;
}

/** เรียก API บนเครื่อง 24 ชม. ตรงๆ เช่น fetchSqlApi('/wall', { limit: 30 })
 *  ถ้าเรียกไม่ได้ ลิงก์อาจเปลี่ยนแล้ว (เครื่องรีสตาร์ต) → อ่านลิงก์ใหม่แล้วลองอีกครั้งเดียว */
export async function fetchSqlApi(path, extra = {}, { signal } = {}) {
  try {
    return await fetchProtectedText((await apiBase()) + path, extra, { signal });
  } catch (e) {
    if (signal && signal.aborted) throw e;
    return await fetchProtectedText((await apiBase(true)) + path, extra, { signal });
  }
}

const fetchSql = (name, signal) => fetchSqlApi('/sheet/' + name, {}, { signal });

// คำตอบผิดพลาดเป็น object สั้นๆ เสมอ ({error} หรือ {status:'error'}) — ไม่ต้อง parse ข้อมูลก้อนใหญ่
function errorOf(text) {
  if (!text) return 'ไม่มีข้อมูล';
  if (text.length > 2000 || text.charAt(0) !== '{') return '';
  try {
    const j = JSON.parse(text);
    return j && (j.error || j.status === 'error') ? String(j.message || j.error || 'error') : '';
  } catch { return ''; }
}

/** แหล่งล่าสุดของแต่ละชุด: name -> { via: 'SQL' | 'Google Sheet', note } */
export const lastSource = new Map();

/**
 * @param {string} name  ชื่อชุดใน SQL (leo | geofence | stations | behavior-pm)
 * @param {string} sheetUrl  ลิงก์ Apps Script เดิม
 * @returns {Promise<{ text: string, via: string, note: string }>}  text = JSON แบบเดียวกับที่ Apps Script ตอบ
 */
export async function fetchSqlOrSheet(name, sheetUrl, extra = {}) {
  const sql = new AbortController();
  const sheet = new AbortController();
  const errs = {};
  const run = (via, p) => p.then((text) => {
    const err = errorOf(text);
    if (err) throw new Error(err);
    const note = via === 'SQL' ? '' : errs.SQL ? 'SQL ใช้ไม่ได้: ' + errs.SQL : 'Google Sheet ตอบเร็วกว่า SQL';
    return { text, via, note };
  }).catch((e) => {
    if (via !== 'SQL' || !sql.signal.aborted) errs[via] = e.message;
    throw new Error(via + ': ' + e.message);
  });
  try {
    const win = await Promise.any([
      run('SQL', fetchSql(name, sql.signal)),
      run('Google Sheet', fetchProtectedText(sheetUrl, extra, { signal: sheet.signal })),
    ]);
    (win.via === 'SQL' ? sheet : sql).abort();
    lastSource.set(name, { via: win.via, note: win.note });
    return win;
  } catch (e) {
    throw new Error((e.errors || [e]).map((x) => x.message).join(' / '));
  }
}

/** ข้อความสั้นสำหรับแถบสถานะ เช่น "อ่านจาก SQL" / "อ่านจาก Google Sheet (SQL ไม่ตอบ)" */
export function sourceText(name) {
  const s = lastSource.get(name);
  if (!s) return '';
  if (s.via === 'SQL') return 'อ่านจาก SQL';
  return 'อ่านจาก Google Sheet' + (s.note.startsWith('SQL ใช้ไม่ได้') ? ' (SQL ไม่ตอบ)' : '');
}

/** คำอธิบายเต็ม (ใส่ใน title ให้ชี้เมาส์ดู) */
export function sourceTitle(name) {
  const s = lastSource.get(name);
  if (!s) return '';
  return s.via === 'SQL' ? 'สำเนาใน MySQL บนเครื่อง 24 ชม. (อัปเดตจาก Sheet ทุก 5 นาที)' : s.note;
}
