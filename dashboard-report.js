/* รายงานแดชบอร์ด: อ่านข้อมูลทุกแท็บจากสเปรดชีต (Apps Script dashboard-sheets.gs) แล้วสรุปเป็นกราฟ/ตาราง
 * รู้จักรูปแบบชีตจากหัวคอลัมน์:
 *   - มี "งานสนับสนุน"                     → งานสนับสนุน (คำร้องขอ)
 *   - มี "ชนิดรายงาน" + "ผลการตรวจสอบ"      → แจ้งเตือนความเหนื่อยล้า
 *   - อื่นๆ                                → สรุปอัตโนมัติ (นับค่าในแต่ละคอลัมน์)
 * ไฟล์นี้ไม่เรียกเน็ตเอง: หน้า HTML ส่งฟังก์ชันโหลดข้อมูล (ที่แนบ token) เข้ามาใน mount()
 */

const TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const TH_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const EN_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s) => String(s ?? '').replace(/[\t\r\n ]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
const num = (s) => { const n = parseFloat(String(s).replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
const fmt = (n, d = 0) => Number(n).toLocaleString('th-TH', { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (a, b) => (b ? fmt((a / b) * 100, 1) + '%' : '–');
const empty = (s) => !s || s === '-' || s === '–';

/* ---------- วันที่ ---------- */
const fixYear = (y) => (y > 2400 ? y - 543 : y < 100 ? y + 2000 : y);
// "วันอังคาร, มกราคม 06, 2026" | "1/10/2025" | "2026-01-06" → Date (เที่ยงวันท้องถิ่น) หรือ null
function parseDate(raw) {
  const s = clean(raw);
  if (!s) return null;
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], 12);
  m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) return new Date(fixYear(+m[3]), +m[2] - 1, +m[1], 12);
  const mi = TH_MONTHS.findIndex((t) => s.includes(t));
  if (mi >= 0) {
    const rest = s.slice(s.indexOf(TH_MONTHS[mi]) + TH_MONTHS[mi].length);
    // "มกราคม 06, 2026" หรือ "6 มกราคม 2569"
    m = rest.match(/^\s*(\d{1,2})\D+(\d{4})/);
    if (m) return new Date(fixYear(+m[2]), mi, +m[1], 12);
    const before = s.slice(0, s.indexOf(TH_MONTHS[mi])).match(/(\d{1,2})\s*$/);
    const y = rest.match(/(\d{4})/);
    if (before && y) return new Date(fixYear(+y[1]), mi, +before[1], 12);
  }
  return null;
}
const monthKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
const monthLabel = (k) => { const [y, mo] = k.split('-').map(Number); return TH_SHORT[mo - 1] + ' ' + String((y + 543) % 100).padStart(2, '0'); };
const dayLabel = (d) => d ? d.getDate() + ' ' + TH_SHORT[d.getMonth()] + ' ' + String((d.getFullYear() + 543) % 100).padStart(2, '0') : '';

/* ---------- นับ ---------- */
function countBy(rows, f) {
  const m = new Map();
  for (const r of rows) {
    const k = f(r);
    if (k == null || k === '') continue;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m].sort((a, b) => b[1] - a[1]);
}
function sumBy(rows, f, v) {
  const m = new Map();
  for (const r of rows) { const k = f(r); if (k) m.set(k, (m.get(k) || 0) + v(r)); }
  return [...m].sort((a, b) => b[1] - a[1]);
}
const topN = (list, n) => list.length <= n ? list : [...list.slice(0, n - 1), ['อื่นๆ (' + (list.length - n + 1) + ')', list.slice(n - 1).reduce((s, x) => s + x[1], 0)]];

/* ---------- ชิ้นส่วนหน้าจอ ---------- */
const kpi = (label, value, sub = '') => `<div class="kpi"><span class="kl">${esc(label)}</span><b class="kv">${value}</b>${sub ? `<span class="ks">${sub}</span>` : ''}</div>`;

function card(title, body, { wide = false, note = '' } = {}) {
  return `<section class="card${wide ? ' wide' : ''}"><h3>${esc(title)}</h3>${note ? `<p class="note">${note}</p>` : ''}${body}</section>`;
}

// แท่งแนวนอน (ค่ามาก→น้อย) — ชื่ออยู่ซ้าย ค่าอยู่ท้ายแท่ง
function hbars(list, { unit = 'รายการ', total = null, suffix = '', tips = null } = {}) {
  if (!list.length) return '<p class="none">ไม่มีข้อมูล</p>';
  const max = Math.max(...list.map((x) => x[1]));
  const sum = total ?? list.reduce((s, x) => s + x[1], 0);
  return `<div class="hb">${list.map(([k, v]) => `
    <div class="hr" data-tip="${esc(k)}&#10;${tips ? esc(tips.get(k)) : fmt(v) + ' ' + esc(unit) + ' · ' + pct(v, sum)}">
      <span class="hk">${esc(k)}</span>
      <span class="ht"><i style="width:${Math.max(1.5, (v / max) * 100)}%"></i><em>${fmt(v, suffix ? 1 : 0)}${suffix}</em></span>
    </div>`).join('')}</div>`;
}

// แท่งแนวตั้ง (ลำดับเวลา) — series: [{key,label,color}] ซ้อนกัน; points: [{label, values:{key:n}}]
function columns(points, series, { unit = 'รายการ', labelEvery = 1 } = {}) {
  if (!points.length) return '<p class="none">ไม่มีข้อมูล</p>';
  const tot = (p) => series.reduce((s, x) => s + (p.values[x.key] || 0), 0);
  const max = Math.max(1, ...points.map(tot));
  const legend = series.length > 1
    ? `<div class="lg">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('')}</div>` : '';
  return legend + `<div class="cols" style="--n:${points.length}">${points.map((p, i) => {
    const t = tot(p);
    const tip = p.label + '&#10;' + (series.length > 1
      ? series.map((s) => esc(s.label) + ': ' + fmt(p.values[s.key] || 0)).join('&#10;') + '&#10;รวม ' + fmt(t) + ' ' + esc(unit)
      : fmt(t) + ' ' + esc(unit));
    return `<div class="col" data-tip="${tip}">
      <span class="cv">${t ? fmt(t) : ''}</span>
      <span class="cb" style="height:${(t / max) * 100}%">${series.map((s) => {
        const v = p.values[s.key] || 0;
        return v ? `<i style="flex:${v};background:${s.color}"></i>` : '';
      }).join('')}</span>
      <span class="cl">${i % labelEvery === 0 ? esc(p.label) : ''}</span>
    </div>`;
  }).join('')}</div>`;
}

// ตารางข้อมูลดิบ: ค้นหา + แสดงทีละ 50 แถว
function table(id, head = []) {
  return `<div class="tbl" id="${id}">
    <div class="tbar"><input type="search" placeholder="ค้นหาในตาราง…" aria-label="ค้นหาในตาราง"><span class="tc"></span></div>
    <div class="tw"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <button type="button" class="more" hidden>แสดงเพิ่ม</button>
  </div>`;
}
function bindTable(root, id, rows /* [{cells:[html], text}] */) {
  const box = root.querySelector('#' + id);
  if (!box) return;
  const q = box.querySelector('input'), tb = box.querySelector('tbody'), more = box.querySelector('.more'), tc = box.querySelector('.tc');
  let shown = 50, list = rows;
  const draw = () => {
    tb.innerHTML = list.slice(0, shown).map((r) => `<tr>${r.cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')
      || `<tr><td colspan="99" class="none">ไม่พบข้อมูล</td></tr>`;
    tc.textContent = fmt(list.length) + ' แถว';
    more.hidden = list.length <= shown;
  };
  q.addEventListener('input', () => {
    const s = q.value.trim().toLowerCase();
    list = s ? rows.filter((r) => r.text.includes(s)) : rows;
    shown = 50; draw();
  });
  more.addEventListener('click', () => { shown += 100; draw(); });
  draw();
}

// ชิปเลือกเดือน
function monthChips(keys, sel) {
  return `<div class="chips" role="toolbar" aria-label="เลือกเดือน">
    <button type="button" data-m="" class="${sel ? '' : 'on'}">ทุกเดือน</button>
    ${keys.map((k) => `<button type="button" data-m="${k}" class="${sel === k ? 'on' : ''}">${monthLabel(k)}</button>`).join('')}
  </div>`;
}

const C1 = '#257de0', C2 = '#f47230', C_GRAY = '#c3c8cf';

/* ---------- 1) งานสนับสนุน ---------- */
function prepSupport(rows) {
  return rows.map((r) => {
    const d = parseDate(r['วันที่']);
    let mk = d ? monthKey(d) : '';
    if (!mk) { const i = EN_MONTHS.indexOf(String(r['เดือน'] || '').trim().slice(0, 3).toLowerCase()); if (i >= 0) mk = new Date().getFullYear() + '-' + String(i + 1).padStart(2, '0'); }
    return {
      d, mk,
      who: clean(r['ชื่อผู้แจ้ง']), dept: clean(r['หน่วยงาน']), req: clean(r['ข้อมูลคำร้องขอ']),
      done: parseDate(r['วันที่ดำเนินการ']), type: clean(r['งานสนับสนุน']), qty: num(r['จำนวน']) || 0,
      by: clean(r['ผู้ดำเนินการ']), days: r['ระยะเวลา'] === '' ? null : num(r['ระยะเวลา']), note: clean(r['หมายเหตุ'])
    };
  });
}
function viewSupport(all, sel) {
  const rows = sel ? all.filter((r) => r.mk === sel) : all;
  const months = [...new Set(all.map((r) => r.mk).filter(Boolean))].sort();
  const withDays = rows.filter((r) => r.days != null);
  const avg = withDays.length ? withDays.reduce((s, r) => s + r.days, 0) / withDays.length : 0;
  const same = withDays.filter((r) => r.days === 0).length;
  const qty = rows.reduce((s, r) => s + r.qty, 0);
  const byMonth = countBy(all, (r) => r.mk).sort((a, b) => a[0].localeCompare(b[0]));
  return {
    months,
    html: `<div class="kpis">
        ${kpi('คำร้องขอ', fmt(rows.length), 'รายการ')}
        ${kpi('จำนวนที่ดำเนินการ', fmt(qty), 'คัน/ฉบับ/รายการ')}
        ${kpi('หน่วยงานที่ขอ', fmt(new Set(rows.map((r) => r.dept).filter(Boolean)).size), 'หน่วยงาน')}
        ${kpi('ระยะเวลาเฉลี่ย', fmt(avg, 1), 'วัน ต่อคำร้อง')}
        ${kpi('เสร็จภายในวันเดียว', pct(same, withDays.length), fmt(same) + ' จาก ' + fmt(withDays.length) + ' รายการ')}
      </div>
      <div class="grid">
        ${card('คำร้องขอรายเดือน', columns(byMonth.map(([k, v]) => ({ label: monthLabel(k), key: k, values: { n: v } })), [{ key: 'n', label: 'คำร้อง', color: C1 }], { unit: 'รายการ' }), { wide: true, note: 'ทุกเดือน (ไม่ขึ้นกับตัวกรอง)' })}
        ${card('ประเภทงานสนับสนุน', hbars(countBy(rows, (r) => r.type)))}
        ${card('หน่วยงานที่ขอ', hbars(topN(countBy(rows, (r) => r.dept), 10)))}
        ${card('ผู้ดำเนินการ', hbars(topN(countBy(rows, (r) => r.by), 10)))}
        ${card('ระยะเวลาดำเนินการ', hbars(countBy(withDays, (r) => r.days === 0 ? 'ภายในวันเดียว' : r.days + ' วัน').sort((a, b) => (parseInt(a[0]) || 0) - (parseInt(b[0]) || 0))))}
        ${card('จำนวนที่ดำเนินการ แยกประเภทงาน', hbars(sumBy(rows, (r) => r.type, (r) => r.qty), { unit: 'คัน/ฉบับ' }))}
        ${card('ผู้แจ้งบ่อยที่สุด', hbars(topN(countBy(rows, (r) => r.who), 10)))}
      </div>
      ${card('รายการคำร้องขอทั้งหมด', table('t-support'), { wide: true })}`,
    bind(root) {
      const list = [...rows].sort((a, b) => (b.d || 0) - (a.d || 0));
      bindTable(root, 't-support', list.map((r) => ({
        cells: [esc(dayLabel(r.d)), esc(r.who), esc(r.dept), esc(r.type), `<span class="long">${esc(r.req)}</span>`, fmt(r.qty), esc(r.by), r.days == null ? '' : fmt(r.days)],
        text: [r.who, r.dept, r.type, r.req, r.by, dayLabel(r.d)].join(' ').toLowerCase()
      })));
    },
    head: ['วันที่', 'ผู้แจ้ง', 'หน่วยงาน', 'งานสนับสนุน', 'คำร้องขอ', 'จำนวน', 'ผู้ดำเนินการ', 'วัน']
  };
}

/* ---------- 2) แจ้งเตือนความเหนื่อยล้า ---------- */
const RESULT = { TRUE: { label: 'ยืนยันว่าเหนื่อยล้าจริง', color: C1 }, FALSE: { label: 'ไม่ใช่ (แจ้งเตือนคลาดเคลื่อน)', color: C2 }, '-': { label: 'ไม่ได้ระบุผล', color: C_GRAY } };
const resultOf = (v) => { const s = String(v || '').trim().toUpperCase(); return s === 'TRUE' ? 'TRUE' : s === 'FALSE' ? 'FALSE' : '-'; };
function prepFatigue(rows) {
  return rows.map((r) => {
    const d = parseDate(r['วันที่บันทึก']);
    const hr = parseInt(String(r['เวลา'] || '').split(':')[0], 10);
    return {
      d, mk: d ? monthKey(d) : '', time: clean(r['เวลา']), hour: Number.isFinite(hr) ? hr : null,
      plate: clean(r['ทะเบียนรถ']), type: clean(r['ชนิดรายงาน']).replace('จอนนอน', 'จอดนอน'), driver: clean(r['ชื่อผู้ใช้รถ']),
      res: resultOf(r['ผลการตรวจสอบ']), detail: clean(r['รายละเอียด']), act: clean(r['การจัดการ']),
      dType: clean(r['ประเภท Driver']), cType: clean(r['ประเภท Controller']), by: clean(r['ผู้ตรวจสอบ']),
      map: /^https:\/\//.test(r['Link แผนที่'] || '') ? r['Link แผนที่'] : ''
    };
  });
}
function viewFatigue(all, sel) {
  const rows = sel ? all.filter((r) => r.mk === sel) : all;
  const months = [...new Set(all.map((r) => r.mk).filter(Boolean))].sort();
  const n = { TRUE: 0, FALSE: 0, '-': 0 };
  rows.forEach((r) => n[r.res]++);
  const checked = n.TRUE + n.FALSE;
  const resSeries = ['TRUE', 'FALSE', '-'].map((k) => ({ key: k, label: RESULT[k].label, color: RESULT[k].color }));
  const byMonth = months.map((k) => {
    const v = { TRUE: 0, FALSE: 0, '-': 0 };
    all.filter((r) => r.mk === k).forEach((r) => v[r.res]++);
    return { label: monthLabel(k), values: v };
  });
  const byHour = Array.from({ length: 24 }, (_, h) => {
    const v = { TRUE: 0, FALSE: 0, '-': 0 };
    rows.filter((r) => r.hour === h).forEach((r) => v[r.res]++);
    return { label: String(h).padStart(2, '0'), values: v };
  });
  const realRate = (key) => {
    const m = new Map();
    rows.forEach((r) => { const k = r[key]; if (!k || r.res === '-') return; const o = m.get(k) || { t: 0, a: 0 }; o.a++; if (r.res === 'TRUE') o.t++; m.set(k, o); });
    const ok = [...m].filter(([, o]) => o.a >= 3);
    const tips = new Map(ok.map(([k, o]) => [k, 'ยืนยันจริง ' + fmt(o.t) + ' จากที่ตรวจแล้ว ' + fmt(o.a) + ' ครั้ง']));
    return { list: ok.map(([k, o]) => [k, (o.t / o.a) * 100]).sort((a, b) => b[1] - a[1]), tips };
  };
  return {
    months,
    html: `<div class="kpis">
        ${kpi('แจ้งเตือนทั้งหมด', fmt(rows.length), 'ครั้ง')}
        ${kpi('ยืนยันว่าเหนื่อยล้าจริง', fmt(n.TRUE), pct(n.TRUE, checked) + ' ของที่ตรวจแล้ว')}
        ${kpi('แจ้งเตือนคลาดเคลื่อน', fmt(n.FALSE), pct(n.FALSE, checked) + ' ของที่ตรวจแล้ว')}
        ${kpi('ไม่ได้ระบุผล', fmt(n['-']), 'ครั้ง')}
        ${kpi('รถที่ถูกแจ้งเตือน', fmt(new Set(rows.map((r) => r.plate).filter(Boolean)).size), 'คัน')}
        ${kpi('ผู้ขับที่ถูกแจ้งเตือน', fmt(new Set(rows.map((r) => r.driver).filter((x) => !empty(x))).size), 'คน')}
      </div>
      <div class="grid">
        ${card('แจ้งเตือนรายเดือน แยกผลการตรวจสอบ', columns(byMonth, resSeries, { unit: 'ครั้ง' }), { wide: true, note: 'ทุกเดือน (ไม่ขึ้นกับตัวกรอง)' })}
        ${card('ช่วงเวลาที่เกิดแจ้งเตือน (ชั่วโมง)', columns(byHour, resSeries, { unit: 'ครั้ง', labelEvery: 2 }), { wide: true })}
        ${card('ชนิดรายงาน', hbars(countBy(rows, (r) => r.type), { unit: 'ครั้ง' }))}
        ${card('รายละเอียดที่พบ', hbars(topN(countBy(rows, (r) => r.detail), 12), { unit: 'ครั้ง' }))}
        ${card('รถที่ถูกแจ้งเตือนมากที่สุด', hbars(topN(countBy(rows, (r) => r.plate), 12), { unit: 'ครั้ง' }))}
        ${card('ผู้ขับที่ถูกแจ้งเตือนมากที่สุด', hbars(topN(countBy(rows, (r) => empty(r.driver) ? '' : r.driver), 12), { unit: 'ครั้ง' }))}
        ${card('ผู้ขับที่ยืนยันว่าเหนื่อยล้าจริงบ่อย', hbars(countBy(rows.filter((r) => r.res === 'TRUE'), (r) => empty(r.driver) ? '' : r.driver).slice(0, 12), { unit: 'ครั้ง' }))}
        ${card('สัดส่วนยืนยันจริง แยกชนิดรายงาน', (({ list, tips }) => hbars(list, { suffix: '%', tips }))(realRate('type')), { note: 'คิดจากรายการที่ตรวจแล้วเท่านั้น (ไม่นับที่ไม่ได้ระบุผล)' })}
        ${card('การจัดการ', hbars([...countBy(rows, (r) => r.act), ...countBy(rows, (r) => empty(r.dType) ? '' : 'ผู้ขับ: ' + r.dType), ...countBy(rows, (r) => empty(r.cType) ? '' : 'เจ้าหน้าที่: ' + r.cType)], { unit: 'ครั้ง', total: rows.length }))}
        ${card('ผู้ตรวจสอบ', hbars(countBy(rows, (r) => r.by), { unit: 'ครั้ง' }))}
      </div>
      ${card('รายการแจ้งเตือนทั้งหมด', table('t-fatigue'), { wide: true })}`,
    bind(root) {
      const list = [...rows].sort((a, b) => (b.d || 0) - (a.d || 0) || b.time.localeCompare(a.time, undefined, { numeric: true }));
      bindTable(root, 't-fatigue', list.map((r) => ({
        cells: [esc(dayLabel(r.d)) + ' <small>' + esc(r.time) + '</small>', esc(r.plate), esc(r.type), esc(empty(r.driver) ? '' : r.driver),
          `<span class="res r-${r.res === '-' ? 'na' : r.res.toLowerCase()}">${esc(r.res === 'TRUE' ? 'จริง' : r.res === 'FALSE' ? 'ไม่ใช่' : '–')}</span>`,
          esc(r.detail), esc(r.by), r.map ? `<a href="${esc(r.map)}" target="_blank" rel="noopener">แผนที่</a>` : ''],
        text: [r.plate, r.type, r.driver, r.detail, r.by, dayLabel(r.d), RESULT[r.res].label].join(' ').toLowerCase()
      })));
    },
    head: ['วันที่ เวลา', 'ทะเบียนรถ', 'ชนิดรายงาน', 'ผู้ขับ', 'ผล', 'รายละเอียด', 'ผู้ตรวจสอบ', '']
  };
}

/* ---------- 3) สรุปอัตโนมัติ (ชีตที่ยังไม่รู้จักรูปแบบ) ---------- */
function viewGeneric(sheets, sel) {
  const parts = [];
  const binds = [];
  let months = new Set();
  Object.entries(sheets).forEach(([name, raw], si) => {
    if (!raw.length) { parts.push(card(name, '<p class="none">แท็บนี้ไม่มีข้อมูล</p>', { wide: true })); return; }
    const cols = Object.keys(raw[0]);
    const dateCol = cols.find((c) => /วันที่|date/i.test(c) && raw.slice(0, 30).some((r) => parseDate(r[c])));
    raw.forEach((r) => { const d = dateCol && parseDate(r[dateCol]); r.__mk = d ? monthKey(d) : ''; if (r.__mk) months.add(r.__mk); });
    const rows = sel && dateCol ? raw.filter((r) => r.__mk === sel) : raw;
    const charts = [];
    if (dateCol) {
      const bm = countBy(raw, (r) => r.__mk).sort((a, b) => a[0].localeCompare(b[0]));
      charts.push(card('จำนวนรายการรายเดือน (' + dateCol + ')', columns(bm.map(([k, v]) => ({ label: monthLabel(k), values: { n: v } })), [{ key: 'n', label: 'รายการ', color: C1 }]), { wide: true }));
    }
    cols.filter((c) => c !== dateCol && !/^ลำดับ$|^no\.?$|link|ละติจูด|ลองจิจูด|lat|lng|lon/i.test(c)).forEach((c) => {
      const cnt = countBy(rows, (r) => { const v = clean(r[c]); return empty(v) ? '' : v; });
      const filled = cnt.reduce((s, x) => s + x[1], 0);
      if (cnt.length < 2 || cnt.length > 40 || filled < rows.length * 0.3 || cnt.length > filled * 0.6) return;
      charts.push(card(c, hbars(topN(cnt, 10))));
    });
    const tid = 't-gen-' + si;
    parts.push(`<h2 class="sheet">${esc(name)} <small>${fmt(rows.length)} แถว · ${cols.length} คอลัมน์</small></h2>
      <div class="grid">${charts.slice(0, 9).join('') || '<p class="none">ไม่มีคอลัมน์ที่สรุปเป็นกราฟได้</p>'}</div>
      ${card('ข้อมูลทั้งหมดในแท็บ ' + name, table(tid), { wide: true })}`);
    binds.push({ tid, cols, rows });
  });
  return {
    months: [...months].sort(),
    html: parts.join(''),
    bind(root) {
      binds.forEach(({ tid, cols, rows }) => {
        const box = root.querySelector('#' + tid + ' thead tr');
        if (box) box.innerHTML = cols.map((c) => `<th>${esc(c)}</th>`).join('');
        bindTable(root, tid, rows.map((r) => ({
          cells: cols.map((c) => { const v = clean(r[c]); return /^https?:\/\//.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener">ลิงก์</a>` : esc(v); }),
          text: cols.map((c) => r[c]).join(' ').toLowerCase()
        })));
      });
    }
  };
}

/* ---------- ประกอบหน้า ---------- */
function kindOf(sheets) {
  const first = Object.values(sheets).find((r) => r.length) || [];
  const cols = first.length ? Object.keys(first[0]) : [];
  if (cols.includes('งานสนับสนุน')) return 'support';
  if (cols.includes('ชนิดรายงาน') && cols.includes('ผลการตรวจสอบ')) return 'fatigue';
  return 'generic';
}
const NAMES = { support: 'งานสนับสนุน (คำร้องขอ)', fatigue: 'แจ้งเตือนความเหนื่อยล้า', generic: '' };

/**
 * @param {HTMLElement} root
 * @param {{ id: string, name: string, load: () => Promise<any> }[]} sources
 */
export function mount(root, sources) {
  const tabs = root.querySelector('.tabs');
  const panel = root.querySelector('.panel-body');
  const state = sources.map((s) => ({ ...s, status: 'loading', data: null, err: '', sel: '' }));
  let active = 0;

  const tip = document.createElement('div');
  tip.className = 'tip';
  document.body.appendChild(tip);
  root.addEventListener('pointermove', (e) => {
    const t = e.target.closest('[data-tip]');
    if (!t) { tip.style.display = 'none'; return; }
    tip.textContent = t.getAttribute('data-tip');
    tip.style.display = 'block';
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 8, e.clientX + 14) + 'px';
    tip.style.top = (e.clientY - h - 12 < 8 ? e.clientY + 18 : e.clientY - h - 12) + 'px';
  });
  root.addEventListener('pointerleave', () => { tip.style.display = 'none'; });

  function drawTabs() {
    tabs.innerHTML = state.map((s, i) => `<button type="button" role="tab" aria-selected="${i === active}" data-i="${i}">
      <span>${esc(s.title || s.name)}</span>${s.status === 'loading' ? '<i class="spin"></i>' : s.status === 'error' ? '<i class="bad">!</i>' : `<small>${fmt(s.count)}</small>`}</button>`).join('');
  }
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    active = +b.dataset.i;
    drawTabs(); draw();
  });

  function draw() {
    const s = state[active];
    if (s.status === 'loading') { panel.innerHTML = '<p class="msg">กำลังโหลดข้อมูล…</p>'; return; }
    if (s.status === 'error') {
      panel.innerHTML = `<p class="msg err">โหลดข้อมูลไม่ได้: ${esc(s.err)}</p><p class="msg">ถ้าขึ้นว่าไม่มีสิทธิ์/เข้าสู่ระบบ: สคริปต์ของชีตนี้ยังไม่ได้อัปเดตเป็นโค้ด dashboard-sheets.gs หรือยังไม่ได้ตั้ง "ทุกคน" ตอนทำให้ใช้งานได้</p>
        <button type="button" class="retry">ลองใหม่</button>`;
      panel.querySelector('.retry').onclick = () => load(active);
      return;
    }
    const v = s.kind === 'support' ? viewSupport(s.data, s.sel) : s.kind === 'fatigue' ? viewFatigue(s.data, s.sel) : viewGeneric(s.data, s.sel);
    panel.innerHTML = `<div class="bar">${v.months.length > 1 ? monthChips(v.months, s.sel) : '<span></span>'}
        <span class="upd">ข้อมูล ณ ${esc(s.updated)} <button type="button" class="reload" title="โหลดข้อมูลใหม่">↻</button></span></div>` + v.html;
    if (v.head) panel.querySelectorAll('.tbl thead tr').forEach((tr) => { tr.innerHTML = v.head.map((h) => `<th>${esc(h)}</th>`).join(''); });
    v.bind(panel);
    panel.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => { s.sel = b.dataset.m; draw(); }));
    panel.querySelector('.reload').onclick = () => load(active);
  }

  async function load(i) {
    const s = state[i];
    s.status = 'loading'; drawTabs(); if (i === active) draw();
    try {
      const j = await s.load();
      if (!j || !j.sheets) throw new Error(j && (j.message || j.error) || 'รูปแบบข้อมูลไม่ถูกต้อง');
      const kind = kindOf(j.sheets);
      const rows = Object.values(j.sheets).flat();
      s.kind = kind;
      s.title = NAMES[kind] || j.title || s.name;
      s.count = rows.length;
      s.data = kind === 'support' ? prepSupport(rows) : kind === 'fatigue' ? prepFatigue(rows) : j.sheets;
      const u = j.updated ? new Date(j.updated) : new Date();
      s.updated = dayLabel(u) + ' ' + u.toTimeString().slice(0, 5) + ' น.';
      s.status = 'ok';
    } catch (e) {
      s.status = 'error'; s.err = e.message || String(e);
    }
    drawTabs(); if (i === active) draw();
  }

  drawTabs(); draw();
  state.forEach((_, i) => load(i));
}
