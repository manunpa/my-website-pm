// อ่านไฟล์แผนงานจากหน่วยงาน ดึงเฉพาะ "วันที่ + กะ" ที่เลือกบนหน้าเว็บ (อ่านในเบราว์เซอร์ ไม่อัปโหลดไปไหน)
// รองรับ 3 แบบ: 1.1 Daily Report LLK / Plan Operation (SHELL LLK) / Confirm fleet SRC
// และแบบฟอร์มการจ่ายงาน Other Brand (.ods หรือ .xlsx ชีตชื่อ วัน_เดือน)
import { splitCust } from './bbs-diff.js?v=3';
import { openBook, els, colOf, rowNum } from './bbs-xlsx.js?v=11';

const THAI_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

const SHORT_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

const colNum = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
const DRIVER = /^(นาย|นาง|น\.ส\.)/;
const SCC = /^(SCC)?\s*(\d{3,4})(\s*S)?$/i;
const SHIPMENTS = /^\d{8,}(\s*\/+\s*\d{8,})*$/;

/** เลขรถสำหรับจับคู่: "SCC7803 S" และ "7803" คือคันเดียวกัน */
// NPM ใช้ทะเบียน (60-1041) เป็นเลขรถ
const PLATE = /^\d{2}-\d{4}$/;
export const vehicleNo = (text) => {
    const s = String(text || '').trim();
    return PLATE.test(s) ? s : SCC.exec(s)?.[2] || '';
};
export const sccName = (no) => (PLATE.test(no) ? no : 'SCC' + no);

const iso = (y, m, d) => [y > 2400 ? y - 543 : y, m, d].map((n) => String(n).padStart(2, '0')).join('-');

// วันที่ที่เขียนไว้ในหัวชีต (รองรับ พ.ศ./ค.ศ. ชื่อเดือนไทย และเซลล์วันที่ของ Excel)
function headerDate(rows) {
    const texts = rows.filter((r) => r.n <= 3).flatMap((r) => [...r.cells.values()]);
    for (const text of texts) {
        let m = /(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{4})/.exec(text);
        if (m) return iso(Number(m[3]), Number(m[2]), Number(m[1]));
        m = new RegExp('(\\d{1,2})\\s*(' + THAI_MONTHS.join('|') + ')\\s*(?:พ\\.ศ\\.)?\\s*(\\d{4})').exec(text);
        if (m) return iso(Number(m[3]), THAI_MONTHS.indexOf(m[2]) + 1, Number(m[1]));
        if (/^\d{5}(\.\d+)?$/.test(text) && Number(text) > 40000 && Number(text) < 60000) {
            return new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(text)) * 86400000).toISOString().slice(0, 10);
        }
    }
    return '';
}

// ชีตของวันที่เลือก (ตั้งชื่อตามวันที่ เช่น "25", "25.", "25-11")
async function daySheet(buffer, day, date) {
    const book = await openBook(buffer);
    const workbook = await book.read('xl/workbook.xml');
    const rels = await book.read('xl/_rels/workbook.xml.rels');
    const targets = Object.fromEntries(Array.from(rels.getElementsByTagName('Relationship'))
        .map((r) => [r.getAttribute('Id'), 'xl/' + r.getAttribute('Target').replace(/^\/?(xl\/)?/, '')]));
    const visible = els(workbook, 'sheet').filter((s) => s.getAttribute('state') !== 'hidden');
    const load = async (sheet) => {
        const doc = await book.read(targets[sheet.getAttribute('r:id')]);
        return els(doc, 'row').map((row) => ({
            n: rowNum(row),
            cells: new Map(els(row, 'c')
                .map((c) => [colNum(colOf(c)), book.value(c).replace(/\s+/g, ' ').trim()])
                .filter(([, text]) => text))
        }));
    };
    // ชีตตั้งชื่อเป็นวันที่เต็ม "05-12-69" (แผน LPG BPK/BRP): ตรงทั้งวัน เดือน ปี
    const full = date && visible.find((s) => {
        const m = /^\s*(\d{1,2})\s*[.\-_]\s*(\d{1,2})\s*[.\-_]\s*(\d{2}|\d{4})(?!\d)/.exec(s.getAttribute('name'));
        return m && iso(Number(m[3].length === 2 ? '25' + m[3] : m[3]), Number(m[2]), Number(m[1])) === date;
    });
    if (full) return load(full);
    // ชีตตั้งชื่อ "5 ธ.ค.69" (แผน LPG-C3)
    const short = date && visible.find((s) => {
        const m = /^\s*(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*(\d{2})(?!\d)/.exec(s.getAttribute('name'));
        return m && iso(Number('25' + m[3]), SHORT_MONTHS.indexOf(m[2]) + 1, Number(m[1])) === date;
    });
    if (short) return load(short);
    const named = visible.find((s) => {
        const m = /^\s*0?(\d{1,2})\s*([.\-_]\s*\d{0,2})?\s*$/.exec(s.getAttribute('name'));
        return m && Number(m[1]) === day;
    });
    const byName = named ? await load(named) : null;
    // ชีตชื่อตรงแต่หัวชีตเป็นวันอื่น (เช่น ชีต "2" ของเดือน พ.ย.): ลองหาชีตที่หัวชีตตรงวันที่เลือกก่อน
    if (byName && (!date || !headerDate(byName) || headerDate(byName) === date)) return byName;
    // ชื่อชีตไม่ตรง (เช่น งานเข้าวันที่ 1 ธ.ค. อยู่ในชีต "30" ของไฟล์เดือน พ.ย.): หาชีตที่หัวชีตเขียนวันที่ตรง
    const seen = [];
    for (const sheet of visible) {
        if (sheet === named || !/^\s*\d{1,2}\s*([.\-_]\s*\d{0,2})?\s*$/.test(sheet.getAttribute('name'))) continue;
        const rows = await load(sheet);
        if (date && headerDate(rows) === date) return rows;
        seen.push(sheet.getAttribute('name') + '=' + (headerDate(rows).split('-').reverse().slice(0, 2).join('/') || '?'));
    }
    if (byName) byName.seen = seen.join(' ');
    // ไฟล์ที่ทำเฉพาะวันนั้น มีชีตเดียว ชื่ออะไรก็ได้ (เช่น Sheet1): ใช้ชีตนั้น แล้วให้หัวชีตตัดสินวันที่
    if (!byName && visible.length === 1) return load(visible[0]);
    return byName;
}

// ===== ไฟล์ .ods: อ่านชีต "วัน_เดือน" ให้ได้แถวรูปเดียวกับ daySheet =====
const ODS_TABLE = 'urn:oasis:names:tc:opendocument:xmlns:table:1.0';
const ODS_TEXT = 'urn:oasis:names:tc:opendocument:xmlns:text:1.0';

async function odsSheet(buffer, day, month) {
    const zip = await window.JSZip.loadAsync(buffer);
    const xml = await zip.file('content.xml').async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const table = Array.from(doc.getElementsByTagNameNS(ODS_TABLE, 'table')).find((t) => {
        const m = /^\s*(\d{1,2})_(\d{1,2})\s*$/.exec(t.getAttributeNS(ODS_TABLE, 'name'));
        return m && Number(m[1]) === day && Number(m[2]) === month;
    });
    if (!table) return null;
    const repeat = (node, name) => Number(node.getAttributeNS(ODS_TABLE, name) || 1);
    const rows = [];
    let n = 1;
    for (const row of Array.from(table.getElementsByTagNameNS(ODS_TABLE, 'table-row'))) {
        const cells = new Map();
        let col = 1;
        for (const cell of Array.from(row.children)) {
            const times = repeat(cell, 'number-columns-repeated');
            // เอาเฉพาะข้อความในช่อง ไม่เอาคอมเมนต์
            const text = Array.from(cell.children).filter((c) => c.namespaceURI === ODS_TEXT && c.localName === 'p')
                .map((c) => c.textContent).join(' ').replace(/\s+/g, ' ').trim();
            if (text) for (let i = 0; i < times; i++) cells.set(col + i, text);
            col += times;
        }
        const times = repeat(row, 'number-rows-repeated');
        if (cells.size) for (let i = 0; i < times; i++) rows.push({ n: n + i, cells });
        n += times;
    }
    return rows;
}

// ===== แบบฟอร์มการจ่ายงาน Other Brand: แผนทั้งวัน คันละหลายแถว (คนละงาน) =====
const isDispatch = (row) => {
    const texts = [...row.cells.values()];
    return texts.includes('เบอร์รถ') && texts.some((t) => /พขร\.?\s*1/.test(t)) && texts.includes('รายละเอียดงาน');
};
// "17.30" / 17.3 / "21:30" / 0.8958 (เวลาของ Excel) → "HH:MM"
const clock = (text) => {
    const raw = String(text || '').trim();
    const n = Number(raw);
    const two = (x) => String(x).padStart(2, '0');
    if (n > 0 && n < 1 && !/^0\.[0-5]\d$/.test(raw)) {
        const minutes = Math.round(n * 1440);
        return two(Math.floor(minutes / 60)) + ':' + two(minutes % 60);
    }
    const m = /^(\d{1,2})[.:](\d{2})/.exec(raw && !Number.isNaN(n) ? n.toFixed(2) : raw);
    return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? two(m[1]) + ':' + m[2] : '';
};
const unique = (list) => [...new Set(list.filter(Boolean))];

/** คืน { cars: Map<"SC001" | "SC001 (2)", ข้อมูล>, loose: จำนวนแถวงานที่ไม่ระบุรถ } */
function readDispatch(rows, header) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = {
        car: col(/^เบอร์รถ$/), brand: col(/^Brand$/i), driver: col(/พขร\.?\s*1/), driver2: col(/พขร\.?\s*2/),
        detail: col(/^รายละเอียดงาน/), from: col(/^สถานที่รับงาน/), planned: col(/^เวลารับงาน.*Plan/i),
        actual: col(/^เวลารับงาน.*Actual/i), to: col(/^สถานที่ลงสินค้า/)
    };
    const person = (text) => (!text || /^(แจ้งแล้ว|leader|\d+)$/i.test(text) ? '' : text);
    const crews = new Map(); // คัน -> ชุดคนขับ (คันเดียวกันคนขับคนละชุด = คนละรายการ)
    let crew = null;
    let loose = 0;
    let last = header.n;
    for (const row of rows.filter((r) => r.n > header.n)) {
        const at = (key) => row.cells.get(cols[key]) || '';
        const gap = row.n > last + 1;
        last = row.n;
        // แถวคั่น (เหลือแต่สูตรสรุปท้ายแถว) = จบงานของคันนั้น
        if (gap || !['car', 'brand', 'detail', 'from', 'to'].some(at)) crew = null;
        // .xlsx เก็บเบอร์รถเป็นตัวเลขล้วน (รูปแบบเซลล์ "SC"000)
        const no = /^(?:SC\s*)?(\d{1,3})(?![\d\-])/i.exec(at('car'))?.[1].padStart(3, '0');
        if (no) {
            const car = 'SC' + no;
            const driver = person(at('driver'));
            const driver2 = person(at('driver2'));
            const list = crews.get(car) || [];
            crews.set(car, list);
            const id = (driver + '|' + driver2).replace(/\s|นาย/g, '');
            crew = list.find((c) => c.id === id);
            if (!crew) list.push(crew = { id, driver, driver2, jobs: [], brands: [], from: [], planned: '', actual: '' });
        }
        const name = at('to') || at('detail');
        if (!crew) {
            if (name) loose++;
            continue;
        }
        crew.brands.push(at('brand'));
        crew.from.push(at('from'));
        crew.planned ||= clock(at('planned'));
        crew.actual ||= clock(at('actual'));
        if (name) crew.jobs.push({ ship: /^F\d{6,}$/i.test(at('detail')) ? at('detail') : '', custId: '', cust: name });
    }
    const cars = new Map();
    for (const [car, list] of crews) {
        list.filter((c) => c.jobs.length).forEach((c, i) => {
            const route = unique(c.jobs.map((j) => j.cust)).join(' / ');
            const remark = [unique(c.brands).join(', '), unique(c.from).length ? 'ต้นทาง ' + unique(c.from).join(', ') : '',
                c.planned ? 'รับงาน (แผน) ' + c.planned : ''].filter(Boolean).join(' · ');
            cars.set(i ? car + ' (' + (i + 1) + ')' : car, {
                driver: c.driver, driver2: c.driver2, risk: '', riskIfEmpty: '', remark, route,
                ...(c.driver2 ? { route2: route } : {}),
                ...(c.actual ? { jobTime: c.actual } : {}),
                trips: c.jobs
            });
        });
    }
    return { cars, loose };
}

// "ก / ข" + "111 / 222"  → 2 งาน ลูกค้าหลายรายแต่เลขไม่ครบคู่ ให้เลขทั้งหมดอยู่กับงานแรก
function splitTrips(ship, cust) {
    const ships = ship.split(/\/+/).map((s) => s.trim()).filter(Boolean);
    const custs = splitCust(cust);
    if (custs.length > 1) {
        const paired = ships.length === custs.length;
        return custs.map((c, i) => ({ ship: paired ? ships[i] : i ? '' : ship, cust: c }));
    }
    return ship || cust ? [{ ship, cust }] : [];
}

// ===== หน้างานใส่ผิดช่อง: ช่องตามหัวคอลัมน์ว่างหรือข้อมูลไม่เข้าพวก ให้หาจากช่องอื่นในแถว (LLK, SRC) =====
const isName = (t) => DRIVER.test(t);
/** ชื่อ นามสกุล ภาษาไทยไม่มีคำนำหน้า เช่น "ไพรฑูรย์ ชุนสา" (ไม่ใช่ชื่อลูกค้า/สถานที่) */
const bareName = (t) => /^[ก-๙]{2,}\s+[ก-๙]{2,}$/.test(t) && !CUSTOMER.test(t) && !/จก|ปั๊ม|สาขา|คลัง/.test(t);
const isText = (t) =>!!t && !isName(t) && !/^[\d\s.,\/\-:]+$/.test(t) && !/^SCC\s*\d+/i.test(t);
const CUSTOMER = /บจก|บมจ|หจก|หสน|บริษัท|สหกรณ์|ปิโตร|ออย|บริการ|เซอร์วิส|แก๊ส|พลังงาน/;

/** อ่านช่อง cols ที่ควรอยู่ก่อน ไม่ได้จึงหาช่องใกล้สุดในช่วง [lo, hi] (moved = เจอผิดที่) */
function pick(row, cols, ok, stray, [lo, hi]) {
    for (const c of cols) {
        const value = row.cells.get(c) || '';
        if (ok(value)) return { value, col: c };
    }
    const near = [...row.cells].filter(([c, t]) => c >= lo && c <= hi && stray(t))
        .sort((a, b) => Math.abs(a[0] - cols[0]) - Math.abs(b[0] - cols[0]))[0];
    return near ? { value: near[1], col: near[0], moved: true } : { value: '' };
}

// เรียนรูปแบบจากข้อมูลที่อยู่ถูกช่องในไฟล์เดียวกัน ค่าที่อยู่ผิดช่องต้องเข้ารูปแบบนั้นจึงจะหยิบมา
const columnValues = (rows, cols) => rows.flatMap((r) => cols.map((c) => r.cells.get(c) || '')).filter(Boolean);
/** เลขชนิดเดียวกัน = ยาวเท่ากันและขึ้นต้นเหมือนกัน (เช่น NOM 12xxxx) */
function sameKind(values, re) {
    const shape = (v) => v.length + ':' + v.slice(0, 2);
    const seen = new Set(values.filter((v) => re.test(v)).map(shape));
    return (t) => re.test(t) && seen.has(shape(t));
}
/** ชื่อลูกค้า: มีคำของนิติบุคคล/ปั๊ม หรือเคยอยู่ในช่องลูกค้าของไฟล์นี้ */
function likeCustomer(values) {
    const seen = new Set(values.filter(isText));
    return (t) => isText(t) && (CUSTOMER.test(t) || seen.has(t));
}

// เบอร์รถเลื่อนไปช่องข้างๆ ต้องมีคำว่า SCC นำหน้า กันหยิบตัวเลขอื่น (ระยะทาง ฯลฯ)
function carNo(row, col, moved) {
    const no = vehicleNo(row.cells.get(col));
    if (no) return no;
    const near = [col - 1, col + 1].map((c) => row.cells.get(c) || '').find((t) => /^SCC\s*\d/i.test(t) && vehicleNo(t));
    if (!near) return '';
    moved(vehicleNo(near), 'เบอร์รถ');
    return vehicleNo(near);
}

// ===== 1.1 Daily Report: ครึ่งซ้ายกะกลางวัน ครึ่งขวากะกลางคืน =====
// หัวคอลัมน์ฝั่งกลางคืนเหลื่อมกับข้อมูล จึงหาจากลักษณะของข้อความแทน
function readDaily(rows, header, shift, add) {
    const sccCols = [...header.cells].filter(([, t]) => t === 'SCC').map(([c]) => c);
    const start = sccCols[shift === 'night' ? 1 : 0];
    if (!start) return;
    const end = shift === 'night' ? Infinity : (sccCols[1] || Infinity) - 2;
    let current = '';
    for (const row of rows.filter((r) => r.n > header.n)) {
        const no = vehicleNo(row.cells.get(start));
        if (no) current = no;
        if (!current) continue;
        const part = [...row.cells].filter(([c]) => c > start && c <= end);
        const find = (re) => part.find(([, t]) => re.test(t));
        const driver = find(DRIVER)?.[1] || '';
        const ship = find(SHIPMENTS);
        const risk = find(/^[LMH]$/);
        const status = risk ? row.cells.get(risk[0] + 1) || '' : '';
        add(current, {
            driver: no ? driver : '',
            risk: no && driver && risk ? (risk[1] + ' ' + status).trim() : '',
            trips: ship ? splitTrips(ship[1], row.cells.get(ship[0] + 1) || '') : []
        });
    }
}

// ===== Plan Operation (SHELL): เวลาเข้าโหลด | พขร. | เบอร์รถ | ชื่อปั๊ม | SHIPMENT =====
function readShell(rows, header, shift, add) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = { time: col(/เวลา/), driver: col(/^พขร/), scc: col(/เบอร์รถ/), cust: col(/ชื่อป/), ship: col(/shipment/i) };
    const times = new Map(); // คัน → เวลาเข้าโหลดแถวแรก (แถวต่อใช้เวลาเดียวกัน)
    for (const row of rows.filter((r) => r.n > header.n)) {
        const no = vehicleNo(row.cells.get(cols.scc));
        if (!no) continue;
        const raw = row.cells.get(cols.time) || '';
        const m = /^(\d{1,2})[.:]\d{2}/.exec(raw);
        const hour = m ? Number(m[1]) : /^0?\.\d+$/.test(raw) ? Math.floor(Number(raw) * 24) : null;
        if (hour !== null) times.set(no, hour);
        const at = times.get(no);
        if (at !== undefined && (at >= 8 && at < 20 ? 'day' : 'night') !== shift) continue;
        const driver = row.cells.get(cols.driver) || '';
        add(no, {
            driver: DRIVER.test(driver) ? driver : '',
            risk: '',
            trips: splitTrips(row.cells.get(cols.ship) || '', row.cells.get(cols.cust) || '')
        });
    }
}

// ===== PLAN NPM: Reg.Truck | Driver Name | Trips 1-6 | Remark (ไม่แยกกะ) =====
function readNpm(rows, header, add) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = { truck: col(/^Reg/i), driver: col(/^Driver/i), remark: col(/^Remark/i) };
    const trips = [...header.cells].filter(([, t]) => /^Trips?\s*\d/i.test(t)).map(([c]) => c);
    for (const row of rows.filter((r) => r.n > header.n)) {
        const no = vehicleNo(row.cells.get(cols.truck));
        if (!no) continue;
        const driver = row.cells.get(cols.driver) || '';
        add(no, {
            replace: true,
            driver: DRIVER.test(driver) ? driver : '',
            remark: row.cells.get(cols.remark) || '',
            // เที่ยวชื่อซ้ำคือวิ่งหลายรอบจริง เก็บทุกเที่ยว
            trips: trips.map((c) => row.cells.get(c)).filter(Boolean).map((cust) => ({ ship: '', custId: '', cust }))
        });
    }
}

// ===== JC Daily Report: ครึ่งซ้ายกะกลางวัน ครึ่งขวากะกลางคืน คันละหลายแถว (คนละ Drop) =====
// แผน LLK ใช้ผังเดียวกัน (มี "วันทำงาน" เพิ่ม): สถานะเป็นกลุ่มเสี่ยง L/M/H และหัวคอลัมน์ฝั่งกลางคืนเหลื่อม
// คือไม่มีหัว "พขร." (ชื่ออยู่ใต้ "รหัส พขร.") และชื่อลูกค้าอยู่ใต้ "Shipment"
function readJourney(rows, header, shift, add, moved) {
    const nth = (re) => [...header.cells].filter(([, t]) => re.test(t)).map(([c]) => c)[shift === 'night' ? 1 : 0];
    const cols = { scc: nth(/^SCC$/), driver: nth(/^พขร/) || nth(/^รหัส\s*พขร/), cust: nth(/^ลูกค้า/), ship: nth(/^Shipment/i),
        trip: nth(/^Trip$/i), status: nth(/^สถานะ$/), rest: nth(/^สถานะวันหยุด$/) };
    const llk = [...header.cells.values()].includes('วันทำงาน');
    // หาหัวคอลัมน์ไม่เจอ (เบอร์รถ/พขร./ลูกค้า) ให้ดูแพทเทินข้อมูล: คอลัมน์ที่มีข้อมูลแบบนั้นมากสุดในครึ่งของกะนี้
    const bodyRows = rows.filter((r) => r.n > header.n);
    const maxCol = Math.max(0, ...bodyRows.flatMap((r) => [...r.cells.keys()]));
    const half = [...header.cells].filter(([, t]) => t === 'SCC').map(([c]) => c)[1] || Math.ceil(maxCol / 2) + 1;
    const span = shift === 'night' ? [half - 1, maxCol] : [1, half - 2];
    const guess = (test) => {
        const count = new Map();
        for (const r of bodyRows) for (const [c, t] of r.cells) if (c >= span[0] && c <= span[1] && test(t)) count.set(c, (count.get(c) || 0) + 1);
        return [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
    };
    cols.scc ??= guess((t) => !!vehicleNo(t) && /^(SCC\s*)?\d{3,4}$/i.test(t.trim()));
    cols.driver ??= guess(isName);
    cols.cust ??= guess((t) => CUSTOMER.test(t));
    // ช่วงคอลัมน์ของกะนี้ (ไม่ให้ไปหยิบของอีกกะหรือคอลัมน์สรุป)
    const sccCols = [...header.cells].filter(([, t]) => t === 'SCC').map(([c]) => c);
    const total = [...header.cells].find(([, t]) => /^จำนวนเที่ยว/.test(t))?.[0];
    const range = shift === 'night' ? [cols.scc - 1, (total || 999) - 1] : [1, (sccCols[1] || 999) - 2];
    const body = rows.filter((r) => r.n > header.n);
    const knownShip = sameKind(columnValues(body, [cols.ship]), SHIPMENTS);
    const knownCustomer = likeCustomer(columnValues(body, [cols.cust, cols.ship]));
    const cars = new Map();
    let current = '';
    for (const row of rows.filter((r) => r.n > header.n)) {
        if ([...row.cells.values()].some((t) => /^(รวม|สรุป)/.test(t))) break;
        const no = llk ? carNo(row, cols.scc, moved) : vehicleNo(row.cells.get(cols.scc));
        if (no) current = no;
        if (!current) continue;
        const car = cars.get(current) || { people: [], custs: [] };
        cars.set(current, car);
        let driver = row.cells.get(cols.driver) || '';
        let statusText = row.cells.get(cols.status) || '';
        let restText = row.cells.get(cols.rest) || '';
        if (llk) {
            const found = pick(row, [cols.driver], isName, isName, range);
            if (found.moved) moved(current, 'พขร.');
            driver = found.value || (isText(driver) ? driver : '');
            if (driver) {
                const risk = pick(row, [cols.status], (t) => /^[LMH]$/.test(t), (t) => /^[LMH]$/.test(t), range);
                const isRest = (t) => /^(ปกติ|หยุด|ลา|กลับจากหยุด)/.test(t);
                const rest = pick(row, [cols.rest], isRest, isRest, range);
                if (risk.moved || rest.moved) moved(current, 'กลุ่มเสี่ยง/วันหยุด');
                statusText = risk.value;
                restText = rest.value;
            }
        }
        // แผนมีแถวละ 1 งาน เขียนชื่อซ้ำได้ ชื่อเดียวกันคือคนเดียวกัน
        if (driver) {
            const same = (name) => name.replace(/\(.*?\)|^(นาย|นาง|น\.ส\.)|[\s*]/g, '');
            let person = car.people.find((p) => same(p.name) === same(driver));
            if (!person) car.people.push(person = { name: driver, status: '', rest: '' });
            person.status ||= statusText;
            person.rest ||= restText;
        }
        let ship = SHIPMENTS.test(row.cells.get(cols.ship) || '') ? row.cells.get(cols.ship) : '';
        let cust = row.cells.get(cols.cust) || '';
        if (llk) {
            const foundShip = pick(row, [cols.ship], (t) => SHIPMENTS.test(t), knownShip, range);
            ship = foundShip.value;
            // LLK: แถวไม่มีเลข Trip และไม่มี Shipment คือข้อความบอกสถานะรถ (จอดซ่อม ฯลฯ) ไม่ใช่งาน
            const trip = [cols.trip, cols.trip - 1, cols.trip + 1].some((c) => /^\d{1,2}$/.test(row.cells.get(c) || ''));
            // (แผนบางวันไม่กรอก Trip/Shipment แต่ชื่อเป็นนิติบุคคล/ปั๊ม ถือเป็นงาน)
            const named = [cols.cust, cols.ship].some((c) => CUSTOMER.test(row.cells.get(c) || ''));
            if (!trip && !ship && !named) continue;
            // ชื่อลูกค้าอยู่ใต้ "ลูกค้า" หรือ "Shipment" (ฝั่งกลางคืน) ได้ทั้งคู่
            const found = pick(row, [cols.cust, cols.ship], isText, knownCustomer, range);
            cust = found.value;
            if (found.moved) moved(current, 'ลูกค้า');
            if (foundShip.moved) moved(current, 'Shipment');
        }
        if ((cust || ship) && !/^(SPARE|ไม่มีงาน)$/i.test(cust)) car.custs.push(...splitTrips(ship, cust));
    }
    for (const [no, car] of cars) {
        // คนที่ 2 = คนโหลด (ถ้าระบุ) คนที่เหลือเป็นคนที่ 3
        const [first, ...others] = car.people;
        const second = others.find((p) => /โหลด/.test(p.name)) || others[0];
        const third = others.find((p) => p !== second);
        add(no, {
            replace: true,
            driver: first?.name || '',
            driver2: second?.name || '',
            driver3: third?.name || '',
            risk: /^[LMH]$/.test(first?.status || '') ? (first.status + ' ' + first.rest).trim() : '',
            status: first?.status || '', rest: first?.rest || '',
            status2: second?.status || '', rest2: second?.rest || '',
            status3: third?.status || '', rest3: third?.rest || '',
            trips: car.custs.map((t) => ({ ...t, custId: '' }))
        });
    }
}

// ===== Confirm fleet SRC (อ่านได้ทุกกะ): กลุ่มคอลัมน์ พขร./ลูกค้า/NOM มี 2 ชุด =====
function readConfirm(rows, header, shift, add, moved, end = Infinity) {
    const cols = (re) => [...header.cells].filter(([, t]) => re.test(t)).map(([c]) => c);
    const [scc] = cols(/เบอร์รถ/);
    const names = cols(/ชื่อพขร/);
    const custs = cols(/^ลูกค้า/);
    const noms = cols(/^NOM/i);
    const [risk] = cols(/risk/i);
    const [plate] = cols(/^ทะเบียน/);
    const codes = cols(/^รหัสพขร/);
    // แต่ละกลุ่ม = ช่วงคอลัมน์ที่เริ่มที่ รหัสพขร. (หัวตารางบางไฟล์ไม่มีคำว่า ชื่อพขร ในกลุ่มแรก และ NOM มีแค่กลุ่มที่ 2)
    const starts = codes.length ? codes : names.map((c) => c - 1);
    const groups = starts.map((start, i) => {
        const stop = (starts[i + 1] ?? Infinity) - 1;
        const within = (list) => list.find((c) => c > start && c <= stop);
        const name = within(names) ?? start + 1;
        const cust = within(custs);
        return { start, name, cust, nom: within(noms), stop: Math.min(stop, (within(noms) ?? cust ?? name) + 1) };
    });
    const body = rows.filter((r) => r.n > header.n && r.n < end);
    const nomShape = /^\d{6}(\s*[\/,]\s*\d{6})*$/;
    const knownNom = sameKind(columnValues(body, noms), nomShape);
    const knownCustomer = likeCustomer(columnValues(body, custs));
    for (const row of body) {
        const no = carNo(row, scc, moved);
        if (!no) continue;
        groups.forEach((g, gi) => {
            const range = [g.start, g.stop]; // กลุ่มคอลัมน์ พขร. ชุดนี้
            // ช่องชื่อพขร. ตามหัวคอลัมน์: รับชื่อที่ไม่มีคำนำหน้าด้วย (ชื่อ นามสกุล ภาษาไทย) ส่วนที่หาจากช่องอื่นยังต้องมีคำนำหน้า
            const name = pick(row, [g.name], (t) => isName(t) || bareName(t), isName, range);
            const driver = name.value;
            const person = isName(driver) || (!name.moved && bareName(driver));
            // NOM ผิดช่องต้องขึ้นต้นเหมือนเลข NOM อื่นในไฟล์ กันหยิบเลขในหมายเหตุ
            const number = g.nom === undefined ? { value: '' }
                : pick(row, [g.nom], (t) => nomShape.test(t), knownNom, [range[0], range[1] + 1]);
            const nom = number.value || (g.nom === undefined ? '' : row.cells.get(g.nom) || '');
            let place = g.cust === undefined ? { value: '' } : pick(row, [g.cust], isText, knownCustomer, range);
            // ชื่อกับลูกค้าใส่สลับช่องกัน: ข้อความในช่องชื่อคือลูกค้า
            if (!place.value && name.moved && name.col === g.cust && isText(row.cells.get(g.name))) place = { value: row.cells.get(g.name), moved: true };
            const places = place.value.split(/\/+/).map((s) => s.trim()).filter(Boolean);
            if (name.moved) moved(no, 'พขร.');
            if (number.moved) moved(no, 'NOM');
            if (place.moved) moved(no, 'ลูกค้า');
            if (!person && !places.length && !nom) return;
            add(no, {
                plate: (row.cells.get(plate) || '').split('/')[0].trim(),
                // กลุ่มแรก = พขร.1 กลุ่มถัดไป (เที่ยว 2) = พขร.2 ไม่เอาไปแทน พขร.1
                driver: person && !gi ? driver : '',
                ...(person && gi ? { second: driver } : {}),
                riskIfEmpty: (row.cells.get(risk) || '').charAt(0).toUpperCase(),
                // NOM มี 1 เลขต่อแถว ใส่ที่งานแรก
                trips: places.length ? places.map((cust, n) => ({ ship: n ? '' : nom, cust })) : nom ? [{ ship: nom, cust: '' }] : []
            });
        });
    }
    return '';
}

// ===== shipment_report จากระบบคลัง: แถวละ DO มีแต่ทะเบียนรถ (ไม่มีเบอร์รถ/พขร./กะ) =====
const isShipment = (row) => ['DO No.', 'Customer Name', 'Vehicle', 'Shipment'].every((t) => [...row.cells.values()].includes(t));

function readShipment(rows, header, add) {
    const col = (name) => [...header.cells].find(([, t]) => t === name)?.[0];
    const cols = { cust: col('Customer Name'), truck: col('Vehicle'), ship: col('Shipment'), want: col('Request Date') };
    const when = (r) => (r.cells.get(cols.want) || '').split(' ')[1] || '';
    let skipped = 0;
    // เรียงงานตามเวลานัดส่ง
    for (const row of rows.filter((r) => r.n > header.n).sort((a, b) => when(a).localeCompare(when(b)))) {
        const m = /^(\d{2})-?(\d{4})/.exec(row.cells.get(cols.truck) || ''); // "636228กท" → 63-6228
        const cust = row.cells.get(cols.cust) || '';
        if (!m) { if (cust) skipped++; continue; }
        const plate = m[1] + '-' + m[2];
        add(plate, { plate, driver: '', trips: [{ ship: row.cells.get(cols.ship) || '', cust }] });
    }
    return skipped;
}

// ===== แผนงานจัดส่ง LPG Atlas: แถวแรกของงานมีทะเบียน/พขร. แถวถัดไปมีแต่ลูกค้าจุดต่อไป =====
const isDelivery = (row) => {
    const texts = [...row.cells.values()];
    return texts.includes('ทะเบียนหัว') && texts.includes('ลูกค้าปลายทาง') && texts.includes('TRIP_DROP');
};
const serialDay = (text) => (Number(text) > 40000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(text)) * 86400000).toISOString().slice(0, 10) : '');
// วันเวลาของ Excel → "HH:MM"
const timeOfDay = (text) => {
    const n = Number(text);
    if (!(n > 0)) return clock(text);
    const minutes = Math.round((n % 1) * 1440) % 1440;
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
};

/** คืน Map<ทะเบียน, ข้อมูล> เฉพาะงานของวันที่เลือก */
function readDelivery(rows, header, date) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = { day: col(/^วัน\/เดือน\/ปี/), from: col(/^คลังต้นทาง/), cust: col(/^ลูกค้าปลายทาง/), due: col(/ต้องถึงลูกค้า/),
        leave: col(/ต้องออกเดินทาง/), start: col(/มาเริ่มงาน/), plate: col(/^ทะเบียนหัว/), driver: col(/^พขร\.?\s*1/) };
    const cars = new Map();
    let current = null;
    for (const row of rows.filter((r) => r.n > header.n)) {
        const at = (key) => row.cells.get(cols[key]) || '';
        const plate = /\d{2}-\d{4}/.exec(at('plate'))?.[0];
        if (plate) {
            current = null;
            if (serialDay(at('day')) && serialDay(at('day')) !== date) continue;
            const car = cars.get(plate) || { crew: [], trips: [], remarks: [] };
            cars.set(plate, car);
            const name = at('driver');
            let person = car.crew.find((c) => c.name === name);
            if (!person && name) car.crew.push(person = { name, due: '' });
            const leave = timeOfDay(at('leave'));
            const start = timeOfDay(at('start'));
            car.remarks.push([at('from') && 'โหลด ' + at('from'), start && 'เริ่มงาน ' + start, leave && 'ออกตามแผน ' + leave].filter(Boolean).join(' '));
            current = { car, person };
        } else if (at('plate') || at('driver')) current = null;
        if (!current || !at('cust')) continue;
        current.car.trips.push({ ship: '', custId: '', cust: at('cust') });
        if (current.person) current.person.due ||= timeOfDay(at('due'));
    }
    return new Map([...cars].map(([plate, car]) => {
        const [first, ...others] = car.crew;
        return [plate, {
            plate, driver: first?.name || '', risk: '', riskIfEmpty: '',
            ...(others.length ? { driver2: others.map((c) => c.name).join(' / '), due2: others[0].due } : {}),
            due: first?.due || '', remark: unique(car.remarks).join(' · '), trips: car.trips
        }];
    }));
}

// ===== แผนงานการขนส่ง LPG Atlas (ชีตรายวัน): ทะเบียน | รหัส ชื่อ สกุล | ลูกค้า | ปริมาณ | เวลาถึง | ... =====
const isTransport = (row) => {
    const texts = [...row.cells.values()];
    return ['ทะเบียนรถ', 'ชื่อพนักงานขับรถ', 'ชื่อลูกค้า', 'เวลาถึงลูกค้า'].every((t) => texts.includes(t));
};

function readTransport(rows, header) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = { plate: col(/^ทะเบียนรถ/), driver: col(/^ชื่อพนักงานขับรถ/), from: col(/^สถานที่โหลด/), cust: col(/^ชื่อลูกค้า/),
        amount: col(/^ปริมาณ/), due: col(/^เวลาถึงลูกค้า/), order: col(/^เลขออเดอร์/), trainee: col(/^พขร\.?\s*ฝึกงาน/),
        leave: col(/^เวลาออกเดินทาง/) };
    const cars = new Map();
    let car = null;
    let last = header.n;
    for (const row of rows.filter((r) => r.n > header.n)) {
        const at = (key) => row.cells.get(cols[key]) || '';
        if ([...row.cells.values()].some((t) => /^(ปริมาณโหลดรวม|เบอร์ติดต่อ)/.test(t))) break;
        if (row.n > last + 1 || !row.cells.size) car = null; // แถวว่าง = จบงานของคันนั้น
        if (row.cells.size) last = row.n;
        // ชื่อกับสกุลอยู่คนละช่อง ถัดจากช่องรหัส
        const person = (start) => [1, 2].map((i) => row.cells.get(start + i) || '').join(' ').trim();
        const plate = /\d{2}-\d{4}/.exec(at('plate'))?.[0];
        if (plate) {
            car = cars.get(plate) || { driver: '', driver2: '', due: '', remarks: [], trips: [] };
            cars.set(plate, car);
            car.driver ||= person(cols.driver);
            if (cols.trainee) car.driver2 ||= person(cols.trainee);
        }
        if (!car) continue;
        // แถว "เปลี่ยน พขร.": คนขับอีกคนรับช่วงรถคันเดิม งานตั้งแต่แถวนี้เป็นของคนใหม่
        if (!plate && /เปลี่ยน/.test(at('plate')) && person(cols.driver)) {
            car.driver2 = unique([person(cols.driver), car.driver2]).join(' / ');
            car.changed = true;
        }
        const name = at('cust');
        const job = name && (/\d/.test(at('amount')) || clock(at('due')) || at('order'));
        if (!job) { if (name) car.remarks.push(name); continue; }
        car.trips.push({ ship: '', custId: '', cust: name });
        if (car.changed) car.due2 ||= clock(at('due'));
        else car.due ||= clock(at('due'));
        const leave = clock(at('leave'));
        if (at('from') || leave) car.remarks.push([at('from') && 'โหลด ' + at('from'), leave && 'ออกตามแผน ' + leave].filter(Boolean).join(' '));
    }
    return new Map([...cars].filter(([, c]) => c.trips.length).map(([plate, c]) => [plate, {
        plate, driver: c.driver, risk: '', riskIfEmpty: '', ...(c.driver2 ? { driver2: c.driver2 } : {}),
        due: c.due, ...(c.due2 ? { due2: c.due2 } : {}), remark: unique(c.remarks).join(' · '), trips: c.trips
    }]));
}

// ===== แผนงานขนส่ง LPG นครชุม (ชีตชื่อวันที่ "5"): ทะเบียนหัว | พขร.1 | พขร.2 | ชื่อลูกค้า | ... =====
const isNorth = (row) => {
    const texts = [...row.cells.values()];
    return ['ทะเบียนหัว', 'พขร.1', 'ชื่อลูกค้า', 'เวลาถึงลูกค้า'].every((t) => texts.includes(t));
};

function readNorth(rows, header) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = { no: col(/^ลำดับ/), plate: col(/^ทะเบียนหัว/), driver: col(/^พขร\.?\s*1/), driver2: col(/^พขร\.?\s*2/),
        cust: col(/^ชื่อลูกค้า/), amount: col(/^ปริมาณ/), due: col(/^เวลาถึงลูกค้า/), order: col(/^ออเดอร์/),
        note: col(/^หมายเหตุ/), leave: col(/^เวลาออกเดินทาง/) };
    const person = (text) => text.replace(/\s*0\d{1,2}-?\d{6,7}.*$/, '').replace(/\s+/g, ' ').trim();
    const cars = new Map();
    let car = null;
    let last = header.n;
    for (const row of rows.filter((r) => r.n > header.n)) {
        const at = (key) => row.cells.get(cols[key]) || '';
        if (!row.cells.size) { car = null; continue; }
        const plate = /\d{2}-\d{4}/.exec(at('plate'))?.[0];
        // แถวว่างคั่น หรือขึ้นลำดับ/หัวข้อใหม่ที่ไม่มีทะเบียน = จบงานของคันก่อนหน้า
        if (!plate && (row.n > last + 1 || at('no') || at('plate'))) car = null;
        last = row.n;
        if (plate) {
            car = cars.get(plate) || { crew: [], due: '', remarks: [], trips: [] };
            cars.set(plate, car);
            car.crew = unique([...car.crew, person(at('driver')), person(at('driver2'))]);
        }
        if (!car) continue;
        const name = at('cust');
        const time = clock(at('due'));
        if (!name || !(/\d/.test(at('amount')) || time || at('order'))) continue;
        car.trips.push({ ship: '', custId: '', cust: name });
        car.due ||= time;
        const leave = clock(/\d{1,2}[.:]\d{2}/.exec(at('leave'))?.[0]);
        car.remarks.push([at('note'), leave && 'ออกตามแผน ' + leave].filter(Boolean).join(' '));
    }
    return new Map([...cars].filter(([, c]) => c.trips.length).map(([plate, c]) => {
        const [first = '', ...others] = c.crew;
        return [plate, {
            plate, driver: first, risk: '', riskIfEmpty: '', ...(others.length ? { driver2: others.join(' / ') } : {}),
            due: c.due, remark: unique(c.remarks).join(' · '), trips: c.trips
        }];
    }));
}

// ===== ตารางขนส่ง AMMONIA บ้านโรงโป๊ะ: ชีตเดียวมีหลายตาราง (หัวตารางซ้ำ) อ่านต่อเนื่องจนจบชีต =====
const isTanker = (row) => {
    const texts = [...row.cells.values()];
    return ['ทะเบียนรถ', 'เที่ยวที่', 'สถานที่ส่ง', 'เวลาถึงลูกค้า'].every((t) => texts.includes(t));
};
// "ประจำวันที่ ……05..... เดือน ……ธันวาคม…… พ.ศ ……2569……"
function tankerDate(rows) {
    for (const row of rows.filter((r) => r.n <= 4)) {
        for (const text of row.cells.values()) {
            const plain = text.replace(/[….]+/g, ' ');
            const m = new RegExp('ประจำวันที่\\s*(\\d{1,2})\\s*เดือน\\s*(' + THAI_MONTHS.join('|') + ')\\D*(\\d{4})').exec(plain);
            if (m) return iso(Number(m[3]), THAI_MONTHS.indexOf(m[2]) + 1, Number(m[1]));
        }
    }
    return '';
}
function readTanker(rows, header) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = { no: col(/^ลำดับ/), plate: col(/^ทะเบียนรถ/), cust: col(/^ลูกค้า/), place: col(/^สถานที่ส่ง/), weight: col(/^น้ำหนัก/),
        leave: col(/^เวลาออก/), due: col(/^เวลาถึง/), driver: col(/^ชื่อ\s*พขร\.?\s*1/), second: col(/^ชื่อ\s*พขร\.?\s*2/) };
    const person = (text) => {
        const name = text.replace(/\s*0\d{1,2}[-\s]?\d{3}.*$/, '').trim();
        return /\d|^PM\b/i.test(name) ? '' : name;
    };
    const OFF = /^(DO|AL|SL|BL)$/i; // วันหยุด/ลา: คนในแถวนั้นไม่ได้วิ่ง
    const cars = new Map();
    let car = null;
    let last = header.n;
    for (const row of rows.filter((r) => r.n > header.n)) {
        const at = (key) => row.cells.get(cols[key]) || '';
        if (!row.cells.size) continue;
        const plate = /^\s*(\d{2}-\d{4})/.exec(at('plate'))?.[1];
        const tail = at('plate').startsWith('/'); // แถว "/60-4198" = หางของคันบน
        // แถวว่างคั่น หัวข้อกลุ่ม หรือท้าย/หัวตารางถัดไป = จบงานของคันก่อนหน้า
        if (!plate && (row.n > last + 1 || at('no') || (at('plate') && !tail))) car = null;
        last = row.n;
        if (isTanker(row)) { car = null; continue; }
        if (plate) {
            car = cars.get(plate) || { crew: [], due: '', remarks: [], trips: [] };
            cars.set(plate, car);
        }
        if (!car) continue;
        const off = OFF.test(at('second'));
        const names = off ? [] : [person(at('driver')), OFF.test(at('second')) ? '' : person(at('second'))];
        const name = at('cust');
        const time = clock(at('due'));
        const leave = clock(at('leave'));
        if (!name && !at('place')) continue;
        car.crew = unique([...car.crew, ...names]);
        car.trips.push({ ship: '', custId: '', cust: [name, at('place')].filter(Boolean).join(' · ') });
        car.due ||= time;
        if (leave) car.remarks.push('ออกตามแผน ' + leave);
    }
    return new Map([...cars].filter(([, c]) => c.trips.length).map(([plate, c]) => {
        const [first = '', ...others] = c.crew;
        return [plate, {
            plate, driver: first, risk: '', riskIfEmpty: '', ...(others.length ? { driver2: others.join(' / ') } : {}),
            due: c.due, remark: unique(c.remarks).join(' · '), trips: c.trips
        }];
    }));
}

// ===== ตารางขนส่ง LPG-C3 (PTT GC I-4): ลำดับ | ทะเบียนรถหัว | หาง | เที่ยว | งาน | สถานที่ส่ง | ... | คิว | ชื่อ พขร. =====
const isC3 = (row) => {
    const texts = [...row.cells.values()];
    return ['ทะเบียนรถหัว', 'เที่ยวที่', 'สถานที่ส่ง'].every((t) => texts.includes(t));
};

function readC3(rows, header) {
    const col = (re) => [...header.cells].find(([, t]) => re.test(t))?.[0];
    const cols = { no: col(/^ลำดับ/), plate: col(/^ทะเบียนรถหัว/), place: col(/^สถานที่ส่ง/), leave: col(/^เวลาล้อหมุน/),
        depot: col(/^เวลาถึงคลัง/), queue: col(/^คิวที่(?!\s*T2)/), driver: col(/^ชื่อ\s*พขร/) };
    const cars = new Map();
    for (const row of rows.filter((r) => r.n > header.n)) {
        const at = (key) => row.cells.get(cols[key]) || '';
        // แถวงานมีเลขลำดับ แถวอื่น (สแตนบาย/หมายเหตุ/ตารางคู่คนขับ) ไม่ใช่งาน
        const m = /^\s*(\d{2})-?(\d{4})/.exec(at('plate'));
        if (!/^\d+$/.test(at('no')) || !m) continue;
        const plate = m[1] + '-' + m[2];
        const car = cars.get(plate) || { crew: [], remarks: [], trips: [] };
        cars.set(plate, car);
        car.crew = unique([...car.crew, at('driver').replace(/\s*0\d{1,2}[-\s]?\d{3}.*$/, '').trim()]);
        // ช่องรายละเอียดงานไม่มีหัวคอลัมน์ อยู่ซ้ายของ "สถานที่ส่ง"
        const job = row.cells.get(cols.place - 1) || '';
        car.trips.push({ ship: '', custId: '', cust: [job, at('place')].filter(Boolean).join(' · ') });
        const leave = clock(at('leave'));
        const depot = clock(at('depot'));
        car.remarks.push([at('queue') && 'คิว ' + at('queue'), leave && 'ล้อหมุน ' + leave, depot && 'ถึงคลัง ' + depot].filter(Boolean).join(' '));
    }
    return new Map([...cars].map(([plate, c]) => {
        const [first = '', ...others] = c.crew;
        return [plate, {
            plate, driver: first, risk: '', riskIfEmpty: '', ...(others.length ? { driver2: others.join(' / ') } : {}),
            remark: unique(c.remarks).join(' · '), trips: c.trips
        }];
    }));
}

// พขร.คนที่ 3 และสถานะของแต่ละคน (มีเฉพาะแผน JC)
export const PEOPLE_FIELDS = ['driver3', 'status', 'rest', 'status2', 'rest2', 'status3', 'rest3'];

/**
 * @param {File[]} files
 * @param {string} date 'YYYY-MM-DD'
 * @param {'day'|'night'} shift
 * @returns {Promise<{vehicles:Map<string,{driver:string,risk:string,riskIfEmpty:string,trips:object[]}>, notes:string[]}>}
 */
export async function readPlans(files, date, shift) {
    const vehicles = new Map();
    const notes = [];
    let dispatch = false; // แผน Other Brand ใช้เบอร์รถ SC001 เป็นตัวจับคู่
    const add = (no, item) => {
        const v = vehicles.get(no) || { driver: '', risk: '', riskIfEmpty: '', trips: [] };
        v.plate ||= item.plate || '';
        if (item.replace) { // แผน NPM: ไฟล์หลังคือฉบับแก้ ใช้ทับของเดิม
            v.driver = item.driver || v.driver;
            v.risk = item.risk || v.risk;
            v.remark = item.remark;
            v.driver2 = item.driver2;
            for (const k of PEOPLE_FIELDS) if (item[k] !== undefined) v[k] = item[k];
            if (item.trips.length) v.trips = item.trips;
            vehicles.set(no, v);
            return;
        }
        v.driver ||= item.driver;
        // Confirm fleet SRC: พขร. ของเที่ยว 2 (คนละคนกับ พขร.1)
        const bare = (n) => String(n || '').replace(/^(นาย|นางสาว|นาง|น\.ส\.)|\s/g, '');
        // ไม่มี พขร. ในกลุ่มแรกเลย = คันนี้มีแต่เที่ยว 2 ให้เป็น พขร.1 เหมือนเดิม
        if (item.second && !v.driver) v.driver = item.second;
        else if (item.second && bare(item.second) !== bare(v.driver)) v.driver2 ||= item.second;
        v.risk ||= item.risk || '';
        v.riskIfEmpty ||= item.riskIfEmpty || '';
        for (const t of item.trips) {
            // ไฟล์ซ้ำกัน (เช่น LLK กับ LLK-2) ไม่เพิ่มงานเดิมสองรอบ
            if (!v.trips.some((x) => x.ship === t.ship && x.cust === t.cust)) v.trips.push({ ship: t.ship, custId: '', cust: t.cust });
        }
        vehicles.set(no, v);
    };
    const want = date.split('-').reverse().join('/');
    const misplaced = new Map(); // คัน -> ข้อมูลที่เจอผิดช่อง
    const moved = (no, what) => misplaced.set(no, (misplaced.get(no) || new Set()).add(what));
    for (const file of files) {
        const say = (text) => notes.push(file.name + ': ' + text);
        try {
            const buffer = await file.arrayBuffer();
            const [day, month2] = [Number(date.slice(8)), Number(date.slice(5, 7))];
            const rows = /\.ods$/i.test(file.name) ? await odsSheet(buffer, day, month2) : await daySheet(buffer, day, date);
            if (!rows) { say('ไม่มีชีตของวันที่ ' + day + (/\.ods$/i.test(file.name) ? '/' + month2 : '')); continue; }
            const dispatchHead = rows.slice(0, 8).find(isDispatch);
            if (dispatchHead) {
                // วันที่ในหัวชีตมักค้างของเดิม ยึดชื่อชีตเป็นหลัก แล้วเตือนให้ตรวจ
                const written = headerDate(rows);
                if (written && written !== date) say('หัวชีตเขียนวันที่ ' + written.split('-').reverse().join('/') + ' ใช้ตามชื่อชีต ตรวจก่อนกดตกลง');
                const { cars, loose } = readDispatch(rows, dispatchHead);
                for (const [car, item] of cars) vehicles.set(car, item);
                if (loose) say('มีงานที่ยังไม่ระบุรถ ' + loose + ' แถว ไม่ได้ดึง');
                if (!cars.size) say('ยังไม่มีงานที่ระบุรถในวันนี้');
                dispatch = true;
                continue;
            }
            const deliveryHead = rows.slice(0, 8).find(isDelivery);
            if (deliveryHead) {
                const cars = readDelivery(rows, deliveryHead, date);
                for (const [plate, item] of cars) vehicles.set(plate, item);
                if (!cars.size) say('ไม่มีงานของวันที่ ' + date.split('-').reverse().join('/'));
                continue;
            }
            // วันที่ของแผนนี้อยู่ที่ชื่อชีต ("05-12-69") ซึ่ง daySheet เลือกให้แล้ว
            const transportHead = rows.slice(0, 8).find(isTransport);
            if (transportHead) {
                const cars = readTransport(rows, transportHead);
                for (const [plate, item] of cars) vehicles.set(plate, item);
                if (!cars.size) say('ยังไม่มีงานในชีตของวันนี้');
                continue;
            }
            const northHead = rows.slice(0, 8).find(isNorth);
            if (northHead) {
                const written = headerDate(rows);
                if (written !== date) {
                    say('หัวชีตเป็นวันที่ ' + (written ? written.split('-').reverse().join('/') : '(ไม่พบ)') + ' ไม่ใช่วันที่เลือก จึงไม่ดึง');
                    continue;
                }
                const cars = readNorth(rows, northHead);
                for (const [plate, item] of cars) vehicles.set(plate, item);
                if (!cars.size) say('ยังไม่มีงานในชีตของวันนี้');
                continue;
            }
            const c3Head = rows.slice(0, 8).find(isC3);
            if (c3Head) {
                const written = tankerDate(rows);
                if (written && written !== date) {
                    say('หัวตารางเป็นวันที่ ' + written.split('-').reverse().join('/') + ' ไม่ใช่วันที่เลือก จึงไม่ดึง');
                    continue;
                }
                const cars = readC3(rows, c3Head);
                for (const [plate, item] of cars) vehicles.set(plate, item);
                if (!cars.size) say('ยังไม่มีงานในชีตของวันนี้');
                continue;
            }
            const tankerHead = rows.slice(0, 8).find(isTanker);
            if (tankerHead) {
                const written = tankerDate(rows);
                if (written && written !== date) {
                    say('หัวตารางเป็นวันที่ ' + written.split('-').reverse().join('/') + ' ไม่ใช่วันที่เลือก จึงไม่ดึง');
                    continue;
                }
                const cars = readTanker(rows, tankerHead);
                for (const [plate, item] of cars) vehicles.set(plate, item);
                if (!cars.size) say('ยังไม่มีงานในชีตของวันนี้');
                continue;
            }
            const shipHead = rows.slice(0, 8).find(isShipment);
            if (shipHead) {
                const written = headerDate(rows);
                // วันในรายงานอาจเป็นวันสั่ง ไม่ใช่วันส่ง: ดึงเสมอ แค่เตือนให้ตรวจ
                if (written && written !== date) say('หัวรายงานเป็นวันที่ ' + written.split('-').reverse().join('/') + ' ตรวจก่อนกดตกลง');
                const skipped = readShipment(rows, shipHead, add);
                if (skipped) say('มีงานที่ไม่มีทะเบียนรถ ' + skipped + ' แถว ไม่ได้ดึง');
                continue;
            }
            const has = (row, re) => [...row.cells.values()].some((t) => re.test(t));
            const journey = rows.slice(0, 8).find((r) => has(r, /^SCC$/) && has(r, /^ใช้รถจริง$/));
            // JC Report ไม่มีวันที่ในหัวชีต: วัน = ชื่อชีต เดือน/ปี = ชื่อไฟล์ (เช่น 11_2026)
            const month = journey && /(\d{1,2})[_\-](\d{4})/.exec(file.name);
            const written = headerDate(rows);
            const found = month ? iso(Number(month[2]), Number(month[1]), Number(date.slice(8))) : written || (journey ? date : '');
            if (journey && !month && !written) say('ชื่อไฟล์ไม่บอกเดือน/ปี ตรวจสอบว่าเป็นแผนของเดือนนี้');
            if (found !== date) {
                say(found ? 'หัวชีตเป็นวันที่ ' + found.split('-').reverse().join('/') + ' ไม่ใช่ ' + want + ' จึงไม่ดึง'
                    + (rows.seen ? ' (ไม่พบชีตอื่นที่หัวชีตเป็น ' + want + ' ชีต=วันในหัวชีต: ' + rows.seen + ')' : '')
                    : 'หาวันที่ในหัวชีตไม่เจอ จึงไม่ดึง');
                continue;
            }
            const header = rows.slice(0, 8).find((r) => has(r, /^SCC$/) || has(r, /^เบอร์รถ$/) || has(r, /^Reg\.?\s*Truck$/i));
            if (!header) { say('ไม่รู้จักรูปแบบแผนงานนี้'); continue; }
            const before = vehicles.size;
            let problem = '';
            if (journey) readJourney(rows, journey, shift, add, moved);
            else if (has(header, /^Reg\.?\s*Truck$/i)) readNpm(rows, header, add);
            else if (has(header, /^SCC$/)) readDaily(rows, header, shift, add);
            else if (has(header, /ชื่อพขร/) || has(header, /^รหัสพขร/)) {
                // ชีตเดียวมี 2 ตาราง: บนสุด = กะกลางคืน, ล่างสุด = กะกลางวัน (ถ้ามีตารางเดียวใช้กับทุกกะ)
                const heads = rows.filter((r) => has(r, /^เบอร์รถ$/) && (has(r, /ชื่อพขร/) || has(r, /^รหัสพขร/)));
                // ป้ายเหนือตาราง (2 แถว) บอกกะ: "งาน เช้า" = กลางวัน, "ดึก/เย็น" = กลางคืน ("งาน เข้า" ไม่นับ)
                const label = (h) => rows.filter((r) => r.n >= h.n - 2 && r.n < h.n).flatMap((r) => [...r.cells.values()]).join(' ');
                const kind = (h) => (/เช้า|กลางวัน/.test(label(h)) ? 'day' : /ดึก|เย็น|กลางคืน/.test(label(h)) ? 'night' : '');
                const mine = heads.filter((h) => kind(h) === shift);
                const free = heads.filter((h) => !kind(h));
                // ไม่มีป้าย: ตารางบน = กลางคืน ตารางล่าง = กลางวัน (ตาม Confirm fleet)
                const byPlace = heads.length > 1 ? [heads[shift === 'night' ? 0 : 1]] : heads;
                const use = mine.length ? mine : free.length < heads.length ? free : byPlace;
                for (const h of use.length ? use : [header]) {
                    problem ||= readConfirm(rows, h, shift, add, moved, heads[heads.indexOf(h) + 1]?.n);
                }
            }
            else readShell(rows, header, shift, add);
            if (problem) say(problem);
            else if (vehicles.size === before && !journey && !has(header, /^Reg/i)) say('ไม่พบรถใหม่ของกะนี้');
        } catch (err) {
            console.error(err);
            say('อ่านไม่ได้ (' + err.message + ')');
        }
    }
    for (const [no, what] of misplaced) notes.push(sccName(no) + ': อ่าน ' + [...what].join(', ') + ' จากช่องที่ใส่ผิดที่ ตรวจก่อนกดตกลง');
    // รถจอดซ่อม/ไม่มีงาน ไม่ต้องเติมอะไร
    for (const [no, v] of vehicles) if (!v.driver && !v.trips.length) vehicles.delete(no);
    return { vehicles, notes, dispatch };
}
