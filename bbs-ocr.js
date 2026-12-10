// อ่านเวลาและสถานที่จากภาพหน้าจอระบบติดตามรถ (ถอดข้อความในเบราว์เซอร์ รูปไม่ถูกส่งออกจากเครื่อง)
// รองรับ 4 แบบ: ตารางหลายคัน / รายการรถ (ไม่มีเวลา) / การ์ดรถคันเดียว / หน้าจอกล้อง (เวลากล่อง + ตำแหน่ง)

const TESSERACT = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let workerReady = null;

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error('โหลดตัวอ่านรูปไม่ได้ ตรวจสอบอินเทอร์เน็ต'));
        document.head.append(script);
    });
}

async function create(languages) {
    if (!window.Tesseract) await loadScript(TESSERACT);
    return window.Tesseract.createWorker(languages);
}

function worker() {
    workerReady ||= create(['tha', 'eng']).catch((err) => { workerReady = null; throw err; });
    return workerReady;
}

// ตัวอ่านอังกฤษล้วน ใช้สำรองตอนหาเบอร์รถไม่เจอ
let latinReady = null;
function latinWorker() {
    latinReady ||= create(['eng']).catch((err) => { latinReady = null; throw err; });
    return latinReady;
}

// ขยายก่อน ตัวหนังสือหน้าจอเล็กจะอ่านแม่นขึ้น
async function enlarge(blob, times) {
    const image = await createImageBitmap(blob);
    const scale = times || (image.width < 1000 ? 3 : image.width < 2200 ? 2 : 1);
    const canvas = document.createElement('canvas');
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    const g = canvas.getContext('2d');
    g.filter = 'grayscale(1) contrast(1.2)';
    g.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
}

/** ถอดข้อความจากรูป */
export async function readImage(blob) {
    try {
        const reader = await worker();
        return (await reader.recognize(await enlarge(blob))).data.text;
    } catch (err) {
        // ตัวอ่านแจ้งเหตุเป็นข้อความเปล่า ๆ ได้ และตัวที่ล้มแล้วใช้ต่อไม่ได้ ครั้งหน้าจึงสร้างใหม่
        workerReady?.then((w) => w.terminate()).catch(() => {});
        workerReady = null;
        throw new Error(String(err?.message || err || 'ไม่ทราบสาเหตุ'));
    }
}

/**
 * อ่านรูปแล้วจับคู่รถ ตัวอ่านไทย+อังกฤษมักอ่านเบอร์รถเพี้ยน (SCC9721F เป็น 5๐097216)
 * ถ้าไม่เจอรถเลยและเป็นการ์ดรถคันเดียว (มีวันเวลาเดียว) ให้อ่านเบอร์รถซ้ำด้วยอังกฤษล้วน
 */
export async function readCars(blob, vehicles) {
    const text = await readImage(blob);
    const found = parseShot(text, vehicles);
    if (found.length || text.split('\n').filter((l) => DATE_TIME.test(l)).length !== 1) return found;
    // รอบสำรองล้มได้ ให้ถือว่าไม่เจอรถ ไม่ใช่อ่านรูปไม่ได้
    try {
        const reader = await latinWorker();
        for (const scale of [2, 1]) {
            const latin = (await reader.recognize(await enlarge(blob, scale))).data.text;
            const line = latin.split('\n').find((l) => findVehicle(l.trim(), vehicles));
            // วันเวลาและสถานที่ยังใช้จากรอบแรก เพราะมีภาษาไทย
            if (line) return parseShot(line + '\n' + text, vehicles);
        }
    } catch (err) {
        console.warn(err);
        latinReady = null;
    }
    return found;
}

/** อ่านตาราง GPS: ไอคอนสถานะหน้าเบอร์รถกวนตัวอ่าน จึงตัดคอลัมน์ซ้ายทิ้งแล้วอ่านซ้ำ */
export async function readGps(blob) {
    const reader = await worker();
    const canvas = await enlarge(blob);
    const first = (await reader.recognize(canvas)).data;
    const xs = (first.words || []).filter((w) => /^\d{2}-\d{4}$/.test(w.text)).map((w) => w.bbox.x0).sort((a, b) => a - b);
    if (!xs.length) return parseGps(first.text);
    const x = Math.max(0, xs[xs.length >> 1] - 16);
    const cut = document.createElement('canvas');
    cut.width = canvas.width - x;
    cut.height = canvas.height;
    cut.getContext('2d').drawImage(canvas, -x, 0);
    const second = parseGps((await reader.recognize(cut)).data.text);
    const more = parseGps(first.text).filter((d) => !second.some((s) => s.plate === d.plate));
    return [...second, ...more];
}

const DATE_TIME = /(\d{1,2})[/.](\d{1,2})[/.](\d{4})\s+(\d{1,2})[:.](\d{2})[:.](\d{2})/;
const two = (n) => String(n).padStart(2, '0');

// หารถในบรรทัด: ทะเบียนตรงกัน หรือเลขรถที่อยู่ในคำขึ้นต้นแบบ SCC (OCR มักอ่าน SCC เป็น 566/5CC)
function findVehicle(line, vehicles) {
    const words = line.split(/\s+/);
    const digits = words.map((w) => w.replace(/\D/g, ''));
    for (const v of vehicles) {
        const plate = String(v.plate || '').split('/')[0].replace(/\D/g, '');
        if (plate.length >= 6 && digits.some((d) => d.includes(plate))) return v;
    }
    for (const v of vehicles) {
        const no = v.scc.replace(/\D/g, '');
        const scc = new RegExp('[S5$][CcG6(][CcG6(0Oo][^\\s\\d]{0,3}0?' + no + '(?!\\d)', 'i');
        if (no && scc.test(line)) return v;
    }
    return null;
}

// ตัดไอคอนที่ OCR อ่านเป็นสัญลักษณ์หน้า/หลังชื่อสถานที่
const tidy = (text) => String(text || '')
    .replace(/^[^A-Za-z0-9ก-๙(]+/, '')
    .replace(/(\s+(\(\+\)|[®©@๐-๙|~=<>*+•_-]+|\[[^\]]*\]|Cy|\[ว))+\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

function stamp(m) {
    if (!m) return null;
    let year = Number(m[3]);
    if (year > 2400) year -= 543;
    return { date: year + '-' + two(m[2]) + '-' + two(m[1]), time: two(m[4]) + ':' + m[5] + ':' + m[6] };
}

/**
 * @param {string} text ข้อความจาก OCR
 * @param {{scc:string, plate:string}[]} vehicles เฉพาะรถที่มีงาน
 * @returns {{v:object, date:string, time:string, place:string}[]} date/time ว่าง = ในรูปไม่มี
 */
export function parseShot(text, vehicles) {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const found = lines.map((line) => ({ line, v: findVehicle(line, vehicles) }));
    const first = found.find((f) => f.v)?.v;

    // หน้าจอกล้อง: รถคันเดียว มีแค่เวลา (ไม่มีวันที่)
    const boxTime = /เวลากล่อง\D{0,12}(\d{1,2}):(\d{2}):(\d{2})/.exec(text);
    if (boxTime) {
        const place = lines.map((l) => /แหน่ง\s+(.+)$/.exec(l)?.[1]).filter(Boolean).at(-1);
        return first ? [{ v: first, date: '', time: two(boxTime[1]) + ':' + boxTime[2] + ':' + boxTime[3], place: tidy(place) }] : [];
    }

    // ตาราง: รถ + วันเวลา + สถานที่ อยู่บรรทัดเดียวกัน
    const table = found.filter((f) => f.v && DATE_TIME.test(f.line)).map((f) => {
        const m = DATE_TIME.exec(f.line);
        return { v: f.v, ...stamp(m), place: tidy(f.line.slice(m.index + m[0].length)) };
    });
    // การ์ดที่เบอร์รถกับเวลาอยู่หัวบรรทัดเดียวกัน (ไม่มีสถานที่ต่อท้าย) ให้ไปอ่านแบบการ์ด
    if (table.length > 1 || table[0]?.place) return table;

    // การ์ดรถคันเดียว: วันเวลาและที่อยู่คนละบรรทัดกับเบอร์รถ
    const at = lines.findIndex((l) => DATE_TIME.test(l));
    if (at >= 0) {
        if (!first) return [];
        const place = lines.slice(at + 1).find((l) => /[ก-๙]{3}/.test(l)) || '';
        return [{ v: first, ...stamp(DATE_TIME.exec(lines[at])), place: tidy(place) }];
    }

    // รายการรถ: สถานที่ต่อท้ายเบอร์รถ ไม่มีเวลาในรูป
    return found.filter((f) => f.v).map((f) => {
        const no = f.v.scc.replace(/\D/g, '');
        const after = f.line.slice(f.line.indexOf(no) + no.length).replace(/^[A-Za-z]{0,3}(?=\s)/, '');
        return { v: f.v, date: '', time: '', place: tidy(after) };
    });
}

// ช่อง "สถานที่" ที่ลงผลตรวจให้เลย (นอกจากนี้ไม่ลง) — ตัวอ่านรูปมักอ่าน SC เป็น 56 / 560
const GPS_PLACES = [[/^[^A-Za-z0-9ก-๙]*[S5$8][CcG6(0O ]{0,3}\s*BRP(?![A-Za-z])/i, 'BRP']];

/**
 * ตาราง Vehicle Status ของ GPS: ... หมายเลขรถ | ชื่อคนขับ | วันและเวลา | สถานที่ ...
 * @returns {{plate:string, name:string, date:string, time:string, code:string}[]} name/code ว่าง = ไม่มี
 */
export function parseGps(text) {
    return text.split('\n').flatMap((line) => {
        const car = /(?<!\d)(\d{2})\s?[-–—.]\s?(\d{4})(?!\d)/.exec(line);
        if (!car) return [];
        const rest = line.slice(car.index + car[0].length);
        const at = DATE_TIME.exec(rest);
        if (!at) return [];
        // ตัดเส้นตาราง/สัญลักษณ์ที่ OCR อ่านติดมาหัวท้ายชื่อ
        const name = rest.slice(0, at.index).replace(/^[^A-Za-zก-๙]+|[^A-Za-zก-๙.)]+$/g, '')
            .replace(/[|\[\]_]/g, ' ').replace(/\s{2,}/g, ' ');
        const place = rest.slice(at.index + at[0].length).trim();
        return [{
            plate: car[1] + '-' + car[2], ...stamp(at),
            name: /[A-Za-zก-๙]{2}/.test(name) ? name : '',
            code: GPS_PLACES.find(([re]) => re.test(place))?.[1] || ''
        }];
    });
}

/** เวลาในรูปอยู่ในกะที่เลือกไหม (เผื่อหัวท้าย 1 ชม.) — กันข้อมูลค้างจากวันก่อน */
export function inShift(item, date, shift) {
    if (!item.date) return true;
    const [y, m, d] = date.split('-').map(Number);
    const start = Date.UTC(y, m - 1, d, shift === 'night' ? 19 : 7);
    const [iy, im, id] = item.date.split('-').map(Number);
    const [hh, mm] = item.time.split(':').map(Number);
    const at = Date.UTC(iy, im - 1, id, hh, mm);
    return at >= start && at <= start + 14 * 3600000;
}
