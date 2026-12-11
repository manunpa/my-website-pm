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
function hbars(list, { unit = 'รายการ', total = null, suffix = '', tips = null, prof = '' } = {}) {
  if (!list.length) return '<p class="none">ไม่มีข้อมูล</p>';
  const max = Math.max(...list.map((x) => x[1]));
  const sum = total ?? list.reduce((s, x) => s + x[1], 0);
  return `<div class="hb">${list.map(([k, v]) => `
    <div class="hr${prof && !/^อื่นๆ \(/.test(k) ? ' click" data-pk="' + esc(prof) + '" data-pv="' + esc(k) : ''}" data-tip="${esc(k)}&#10;${tips ? esc(tips.get(k)) : fmt(v) + ' ' + esc(unit) + ' · ' + pct(v, sum)}${prof && !/^อื่นๆ \(/.test(k) ? '&#10;คลิกเพื่อดูประวัติ' : ''}">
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
    <div class="tbar"><input type="search" placeholder="ค้นหาในตาราง…" aria-label="ค้นหาในตาราง"><span class="tc"></span><button type="button" class="csv" title="ดาวน์โหลดแถวที่แสดง (ตามคำค้น) เป็นไฟล์เปิดด้วย Excel">⬇ Excel (CSV)</button></div>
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
  box.querySelector('.csv').addEventListener('click', () => {
    const tmp = document.createElement('div');
    const txt = (h) => { tmp.innerHTML = h; return tmp.textContent.replace(/\s+/g, ' ').trim(); };
    const q2 = (v) => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    const head = [...box.querySelectorAll('thead th')].map((th) => th.textContent.trim() || 'ลิงก์');
    const lines = [head, ...list.map((r) => r.csv || r.cells.map(txt))].map((row) => row.map((v) => q2(String(v ?? ''))).join(','));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = (document.querySelector('.tabs [aria-selected="true"] span')?.textContent || 'dashboard').trim() + '-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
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

/* ---------- ชิ้นส่วนเพิ่ม: ตารางสี (heatmap), ตารางเล็ก, สรุปเทียบเดือน ---------- */
const CAT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const SEQ = ['#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced', '#257de0', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e'];
const DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

// rows/cols: [{key,label}] · get(rk,ck) → number · ช่อง 0 = ว่าง
function heat(rows, cols, get, { unit = 'รายการ', corner = '', total = true } = {}) {
  if (!rows.length || !cols.length) return '<p class="none">ไม่มีข้อมูล</p>';
  const vals = rows.map((r) => cols.map((c) => get(r.key, c.key) || 0));
  const max = Math.max(1, ...vals.flat());
  const cell = (v, r, c) => {
    if (!v) return `<td class="h0" data-tip="${esc(r.label)} · ${esc(c.label)}&#10;0 ${esc(unit)}"></td>`;
    const i = Math.min(SEQ.length - 1, Math.round((v / max) * (SEQ.length - 1)));
    return `<td style="background:${SEQ[i]};color:${i >= 7 ? '#fff' : '#111a2c'}" data-tip="${esc(r.label)} · ${esc(c.label)}&#10;${fmt(v)} ${esc(unit)}">${fmt(v)}</td>`;
  };
  return `<div class="tw"><table class="heat"><thead><tr><th>${esc(corner)}</th>${cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}${total ? '<th>รวม</th>' : ''}</tr></thead>
    <tbody>${rows.map((r, ri) => `<tr><th>${esc(r.label)}</th>${cols.map((c, ci) => cell(vals[ri][ci], r, c)).join('')}${total ? `<td class="ht0">${fmt(vals[ri].reduce((a, b) => a + b, 0))}</td>` : ''}</tr>`).join('')}</tbody></table></div>
    <div class="scale"><span>น้อย</span>${SEQ.filter((_, i) => i % 2 === 0).map((c) => `<i style="background:${c}"></i>`).join('')}<span>มาก</span></div>`;
}

function mini(head, rows, { num: numCols = [] } = {}) {
  if (!rows.length) return '<p class="none">ไม่มีข้อมูล</p>';
  return `<div class="tw"><table class="mini"><thead><tr>${head.map((h, i) => `<th${numCols.includes(i) ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${numCols.includes(i) ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// items: [{label, a (เดือนนี้), b (เดือนก่อน), unit, good: 'up'|'down'|'', pct: bool}]
function compare(curKey, prevKey, items, partial = '') {
  const arrow = (it) => {
    if (prevKey == null || it.b == null) return '';
    const d = it.a - it.b;
    if (Math.abs(d) < 1e-9) return '<span class="dl">เท่าเดิม</span>';
    const good = it.good === 'up' ? d > 0 : it.good === 'down' ? d < 0 : null;
    const dec = it.dec ?? (it.pct ? 1 : 0);
    const txt = (d > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(d), dec) + (it.pct ? ' จุด' : '');
    return `<span class="dl ${good == null ? '' : good ? 'good' : 'bad'}">${txt}</span>`;
  };
  return `<div class="cmp-h">เดือน <b>${monthLabel(curKey)}</b>${prevKey ? ' เทียบกับ ' + monthLabel(prevKey) : ''}${partial ? ` <span class="warn">${esc(partial)}</span>` : ''}</div>
    <div class="cmp">${items.map((it) => `<div><span class="kl">${esc(it.label)}</span><b>${it.pct ? fmt(it.a, 1) + '%' : fmt(it.a, it.dec || 0)}</b>
      <span class="ks">${prevKey && it.b != null ? 'เดือนก่อน ' + (it.pct ? fmt(it.b, 1) + '%' : fmt(it.b, it.dec || 0)) : ''} ${arrow(it)}</span></div>`).join('')}</div>`;
}
const pickMonths = (months, sel) => { const cur = sel || months[months.length - 1]; const i = months.indexOf(cur); return [cur, i > 0 ? months[i - 1] : null]; };
const isPartialMonth = (rows, key) => {
  const last = rows.reduce((m, r) => (r.mk === key && r.d && r.d > m ? r.d : m), null);
  if (!last) return '';
  const end = new Date(last.getFullYear(), last.getMonth() + 1, 0).getDate();
  return last.getDate() < end - 2 ? 'ข้อมูลถึงวันที่ ' + dayLabel(last) + ' ยังไม่ครบเดือน' : '';
};

/* ---------- 1) งานสนับสนุน ---------- */
const SLA_DAYS = 1; // เป้า: ดำเนินการเสร็จภายในกี่วัน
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
function supportStats(rows) {
  const wd = rows.filter((r) => r.days != null);
  return {
    n: rows.length, qty: rows.reduce((s, r) => s + r.qty, 0), wd: wd.length,
    avg: wd.length ? wd.reduce((s, r) => s + r.days, 0) / wd.length : 0,
    same: wd.filter((r) => r.days === 0).length, sla: wd.filter((r) => r.days <= SLA_DAYS).length,
    late: rows.filter((r) => r.days != null && r.days > SLA_DAYS)
  };
}
function viewSupport(all, sel, rawRows = []) {
  const rows = sel ? all.filter((r) => r.mk === sel) : all;
  const months = [...new Set(all.map((r) => r.mk).filter(Boolean))].sort();
  const st = supportStats(rows);
  const byMonth = countBy(all, (r) => r.mk).sort((a, b) => a[0].localeCompare(b[0]));
  const types = countBy(all, (r) => r.type).map(([k]) => k);
  const typeSeries = types.slice(0, 7).map((k, i) => ({ key: k, label: k, color: CAT[i] }));
  if (types.length > 7) typeSeries.push({ key: '__other', label: 'อื่นๆ', color: C_GRAY });
  const typeOf = (t) => (types.indexOf(t) < 7 ? t : '__other');
  const typeByMonth = months.map((k) => {
    const v = {};
    all.filter((r) => r.mk === k).forEach((r) => { const t = typeOf(r.type); v[t] = (v[t] || 0) + 1; });
    return { label: monthLabel(k), values: v };
  });
  // ภาระงานต่อคน × เดือน (ทุกเดือน)
  const people = countBy(all, (r) => r.by).slice(0, 12).map(([k]) => ({ key: k, label: k }));
  const pm = new Map();
  all.forEach((r) => { const k = r.by + '|' + r.mk; pm.set(k, (pm.get(k) || 0) + 1); });
  // หน่วยงาน × ประเภทงาน (ตามตัวกรอง)
  const depts = countBy(rows, (r) => r.dept).slice(0, 12).map(([k]) => ({ key: k, label: k }));
  const dtypes = countBy(rows, (r) => r.type).map(([k]) => ({ key: k, label: k }));
  const dm = new Map();
  rows.forEach((r) => { const k = r.dept + '|' + r.type; dm.set(k, (dm.get(k) || 0) + 1); });
  // สรุปเทียบเดือน
  const [cur, prev] = pickMonths(months, sel);
  const a = supportStats(all.filter((r) => r.mk === cur));
  const b = prev ? supportStats(all.filter((r) => r.mk === prev)) : null;
  const topType = countBy(all.filter((r) => r.mk === cur), (r) => r.type)[0];
  const topDept = countBy(all.filter((r) => r.mk === cur), (r) => r.dept)[0];
  const summary = compare(cur, prev, [
    { label: 'คำร้องขอ', a: a.n, b: b && b.n },
    { label: 'จำนวนที่ดำเนินการ', a: a.qty, b: b && b.qty },
    { label: `เสร็จภายใน ${SLA_DAYS} วัน`, a: a.wd ? (a.sla / a.wd) * 100 : 0, b: b && b.wd ? (b.sla / b.wd) * 100 : null, pct: true, good: 'up' },
    { label: 'ระยะเวลาเฉลี่ย (วัน)', a: Math.round(a.avg * 10) / 10, b: b && Math.round(b.avg * 10) / 10, good: 'down', dec: 1 }
  ], isPartialMonth(all, cur)) + `<p class="say">งานที่ขอมากที่สุด: <b>${esc(topType ? topType[0] : '–')}</b> (${fmt(topType ? topType[1] : 0)}) · หน่วยงานที่ขอมากที่สุด: <b>${esc(topDept ? topDept[0] : '–')}</b> (${fmt(topDept ? topDept[1] : 0)}) · งานเกินเป้า ${SLA_DAYS} วัน: <b>${fmt(a.late.length)}</b> รายการ</p>`;
  return {
    months,
    html: `<div class="kpis">
        ${kpi('คำร้องขอ', fmt(st.n), 'รายการ')}
        ${kpi('จำนวนที่ดำเนินการ', fmt(st.qty), 'คัน/ฉบับ/รายการ')}
        ${kpi('หน่วยงานที่ขอ', fmt(new Set(rows.map((r) => r.dept).filter(Boolean)).size), 'หน่วยงาน')}
        ${kpi('ระยะเวลาเฉลี่ย', fmt(st.avg, 1), 'วัน ต่อคำร้อง')}
        ${kpi('เสร็จภายในวันเดียว', pct(st.same, st.wd), fmt(st.same) + ' จาก ' + fmt(st.wd) + ' รายการ')}
        ${kpi(`ตามเป้า (≤ ${SLA_DAYS} วัน)`, pct(st.sla, st.wd), 'เกินเป้า ' + fmt(st.late.length) + ' รายการ')}
      </div>
      <div class="grid">
        ${card('สรุปรายเดือน', summary, { wide: true, note: 'เลือกเดือนด้านบนเพื่อเปลี่ยนเดือนที่สรุป (ค่าเริ่มต้น = เดือนล่าสุด)' })}
        ${card('คำร้องขอรายเดือน แยกประเภทงาน', columns(typeByMonth, typeSeries, { unit: 'รายการ' }), { wide: true, note: 'ทุกเดือน (ไม่ขึ้นกับตัวกรอง)' })}
        ${card('ภาระงานต่อคน รายเดือน', heat(people, months.map((k) => ({ key: k, label: monthLabel(k) })), (p, m) => pm.get(p + '|' + m), { corner: 'ผู้ดำเนินการ' }), { wide: true, note: 'จำนวนคำร้องที่แต่ละคนรับ · ทุกเดือน' })}
        ${card('หน่วยงาน × ประเภทงาน', heat(depts, dtypes, (d, t) => dm.get(d + '|' + t), { corner: 'หน่วยงาน' }), { wide: true, note: 'หน่วยงานไหนขออะไรบ่อย (ตามตัวกรองเดือน)' })}
        ${card('ประเภทงานสนับสนุน', hbars(countBy(rows, (r) => r.type), { prof: 'type' }))}
        ${card('หน่วยงานที่ขอ', hbars(topN(countBy(rows, (r) => r.dept), 10), { prof: 'dept' }))}
        ${card('ผู้ดำเนินการ', hbars(topN(countBy(rows, (r) => r.by), 10), { prof: 'by' }))}
        ${card('ระยะเวลาดำเนินการ', hbars(countBy(rows.filter((r) => r.days != null), (r) => r.days === 0 ? 'ภายในวันเดียว' : r.days + ' วัน').sort((x, y) => (parseInt(x[0]) || 0) - (parseInt(y[0]) || 0))))}
        ${card('จำนวนที่ดำเนินการ แยกประเภทงาน', hbars(sumBy(rows, (r) => r.type, (r) => r.qty), { unit: 'คัน/ฉบับ' }))}
        ${card('ผู้แจ้งบ่อยที่สุด', hbars(topN(countBy(rows, (r) => r.who), 10), { prof: 'who' }))}
        ${card(`งานที่ใช้เวลาเกินเป้า (> ${SLA_DAYS} วัน)`, mini(['วันที่ขอ', 'หน่วยงาน', 'งาน', 'ผู้ดำเนินการ', 'วัน'],
          [...st.late].sort((x, y) => y.days - x.days).map((r) => [esc(dayLabel(r.d)), esc(r.dept), esc(r.type), esc(r.by), `<b>${fmt(r.days)}</b>`]), { num: [4] }), { wide: true })}
      </div>
      ${supportMore(all, rows, rawRows)}
      ${card('รายการคำร้องขอทั้งหมด', table('t-support'), { wide: true })}`,
    bind(root) {
      const list = [...rows].sort((x, y) => (y.d || 0) - (x.d || 0));
      bindTable(root, 't-support', list.map((r) => ({
        cells: [esc(dayLabel(r.d)), pbtn('who', r.who), pbtn('dept', r.dept), esc(r.type), `<span class="long">${esc(r.req)}</span>`, fmt(r.qty), esc(r.by),
          r.days == null ? '' : r.days > SLA_DAYS ? `<b class="late">${fmt(r.days)}</b>` : fmt(r.days)],
        text: [r.who, r.dept, r.type, r.req, r.by, dayLabel(r.d)].join(' ').toLowerCase()
      })));
    },
    head: ['วันที่', 'ผู้แจ้ง', 'หน่วยงาน', 'งานสนับสนุน', 'คำร้องขอ', 'จำนวน', 'ผู้ดำเนินการ', 'วัน']
  };
}

/* ---------- 2) แจ้งเตือนความเหนื่อยล้า ---------- */
const RESULT = { TRUE: { label: 'ยืนยันว่าเหนื่อยล้าจริง', color: C1 }, FALSE: { label: 'ไม่ใช่ (แจ้งเตือนคลาดเคลื่อน)', color: C2 }, '-': { label: 'ไม่ได้ระบุผล', color: C_GRAY } };
const resultOf = (v) => { const s = String(v || '').trim().toUpperCase(); return s === 'TRUE' ? 'TRUE' : s === 'FALSE' ? 'FALSE' : '-'; };
const PARK_CALL = 'จอดนอนโทรแจ้ง', PARK_NOCALL = 'จอดนอนแล้วไม่โทรแจ้ง';
function prepFatigue(rows) {
  return rows.map((r) => {
    const d = parseDate(r['วันที่บันทึก']);
    const hr = parseInt(String(r['เวลา'] || '').split(':')[0], 10);
    const lat = parseFloat(r['ละติจูด']), lng = parseFloat(r['ลองจิจูด']);
    return {
      d, mk: d ? monthKey(d) : '', dow: d ? d.getDay() : null, time: clean(r['เวลา']), hour: Number.isFinite(hr) ? hr : null,
      lat: Number.isFinite(lat) && Math.abs(lat) > 1 ? lat : null, lng: Number.isFinite(lng) && Math.abs(lng) > 1 ? lng : null,
      plate: clean(r['ทะเบียนรถ']), type: clean(r['ชนิดรายงาน']).replace('จอนนอน', 'จอดนอน'), driver: clean(r['ชื่อผู้ใช้รถ']),
      res: resultOf(r['ผลการตรวจสอบ']), detail: clean(r['รายละเอียด']), act: clean(r['การจัดการ']),
      dType: clean(r['ประเภท Driver']), cType: clean(r['ประเภท Controller']), by: clean(r['ผู้ตรวจสอบ']),
      map: /^https:\/\//.test(r['Link แผนที่'] || '') ? r['Link แผนที่'] : ''
    };
  });
}
const drv = (r) => (empty(r.driver) ? '' : r.driver);
function fatigueStats(rows) {
  const n = { TRUE: 0, FALSE: 0, '-': 0 };
  rows.forEach((r) => n[r.res]++);
  const checked = n.TRUE + n.FALSE;
  return { all: rows.length, ...n, checked, falseRate: checked ? (n.FALSE / checked) * 100 : 0, trueRate: checked ? (n.TRUE / checked) * 100 : 0 };
}
const modeOf = (arr) => { const c = countBy(arr.map((x) => ({ x })), (o) => o.x); return c.length ? c[0][0] : null; };

function viewFatigue(all, sel, rawRows = []) {
  const rows = sel ? all.filter((r) => r.mk === sel) : all;
  const months = [...new Set(all.map((r) => r.mk).filter(Boolean))].sort();
  const st = fatigueStats(rows);
  const last = all.reduce((m, r) => (r.d && r.d > m ? r.d : m), new Date(0));
  const resSeries = ['TRUE', 'FALSE', '-'].map((k) => ({ key: k, label: RESULT[k].label, color: RESULT[k].color }));
  const stackBy = (list, keyOf, keys, label) => keys.map((k) => {
    const v = { TRUE: 0, FALSE: 0, '-': 0 };
    list.filter((r) => keyOf(r) === k).forEach((r) => v[r.res]++);
    return { label: label(k), values: v };
  });
  const byMonth = stackBy(all, (r) => r.mk, months, monthLabel);
  const byHour = stackBy(rows, (r) => r.hour, Array.from({ length: 24 }, (_, h) => h), (h) => String(h).padStart(2, '0'));

  // วัน × ชั่วโมง
  const dh = new Map();
  rows.forEach((r) => { if (r.dow != null && r.hour != null) { const k = r.dow + '|' + r.hour; dh.set(k, (dh.get(k) || 0) + 1); } });
  const dows = [1, 2, 3, 4, 5, 6, 0].map((i) => ({ key: i, label: DOW[i] }));
  const hours = Array.from({ length: 24 }, (_, h) => ({ key: h, label: String(h).padStart(2, '0') }));

  // ผู้ขับเสี่ยง: เรียงตามครั้งที่ยืนยันจริง
  const byDriver = new Map();
  rows.forEach((r) => { const k = drv(r); if (!k) return; (byDriver.get(k) || byDriver.set(k, []).get(k)).push(r); });
  const risk = [...byDriver].map(([k, list]) => {
    const s = fatigueStats(list);
    const t = list.filter((r) => r.res === 'TRUE');
    const h = modeOf(t.map((r) => r.hour).filter((x) => x != null));
    return { k, s, h, plates: [...new Set(list.map((r) => r.plate))].slice(0, 3).join(', ') };
  }).filter((x) => x.s.TRUE > 0).sort((x, y) => y.s.TRUE - x.s.TRUE || y.s.trueRate - x.s.trueRate).slice(0, 15);

  // คุณภาพอุปกรณ์รายคัน: % แจ้งคลาดเคลื่อน (ตรวจแล้วอย่างน้อย 5 ครั้ง)
  const byPlate = new Map();
  rows.forEach((r) => { if (!r.plate || r.res === '-') return; const o = byPlate.get(r.plate) || { t: 0, f: 0 }; r.res === 'TRUE' ? o.t++ : o.f++; byPlate.set(r.plate, o); });
  const dev = [...byPlate].filter(([, o]) => o.t + o.f >= 5).map(([k, o]) => [k, (o.f / (o.t + o.f)) * 100]).sort((x, y) => y[1] - x[1]).slice(0, 15);
  const devTips = new Map([...byPlate].map(([k, o]) => [k, 'คลาดเคลื่อน ' + fmt(o.f) + ' จากที่ตรวจแล้ว ' + fmt(o.t + o.f) + ' ครั้ง']));

  // สัดส่วนยืนยันจริงแยกชนิด
  const byType = new Map();
  rows.forEach((r) => { if (!r.type || r.res === '-') return; const o = byType.get(r.type) || { t: 0, a: 0 }; o.a++; if (r.res === 'TRUE') o.t++; byType.set(r.type, o); });
  const typeRate = [...byType].filter(([, o]) => o.a >= 3).map(([k, o]) => [k, (o.t / o.a) * 100]).sort((x, y) => y[1] - x[1]);
  const typeTips = new Map([...byType].map(([k, o]) => [k, 'ยืนยันจริง ' + fmt(o.t) + ' จากที่ตรวจแล้ว ' + fmt(o.a) + ' ครั้ง']));

  // การปฏิบัติตามกฎจอดนอน
  const park = new Map();
  rows.forEach((r) => { if (r.type !== PARK_CALL && r.type !== PARK_NOCALL) return; const k = drv(r) || r.plate; const o = park.get(k) || { c: 0, n: 0 }; r.type === PARK_CALL ? o.c++ : o.n++; park.set(k, o); });
  const parkRows = [...park].sort((x, y) => y[1].n - x[1].n || (x[1].c / (x[1].c + x[1].n)) - (y[1].c / (y[1].c + y[1].n))).slice(0, 15);
  const pc = rows.filter((r) => r.type === PARK_CALL).length, pn = rows.filter((r) => r.type === PARK_NOCALL).length;

  // ผู้ตรวจสอบ
  const byInsp = new Map();
  rows.forEach((r) => { if (!r.by) return; (byInsp.get(r.by) || byInsp.set(r.by, []).get(r.by)).push(r); });
  const insp = [...byInsp].map(([k, list]) => [k, fatigueStats(list)]).sort((x, y) => y[1].all - x[1].all);

  // สรุปเทียบเดือน
  const [cur, prev] = pickMonths(months, sel);
  const A = fatigueStats(all.filter((r) => r.mk === cur));
  const B = prev ? fatigueStats(all.filter((r) => r.mk === prev)) : null;
  const curRows = all.filter((r) => r.mk === cur);
  const topCar = countBy(curRows, (r) => r.plate)[0];
  const topDrv = countBy(curRows.filter((r) => r.res === 'TRUE'), drv)[0];
  const summary = compare(cur, prev, [
    { label: 'แจ้งเตือนทั้งหมด', a: A.all, b: B && B.all, good: 'down' },
    { label: 'ยืนยันว่าเหนื่อยล้าจริง', a: A.TRUE, b: B && B.TRUE, good: 'down' },
    { label: '% แจ้งเตือนคลาดเคลื่อน', a: A.falseRate, b: B && B.falseRate, pct: true, good: 'down' },
    { label: 'ไม่ได้ระบุผล', a: A['-'], b: B && B['-'], good: 'down' }
  ], isPartialMonth(all, cur)) + `<p class="say">รถที่ถูกแจ้งเตือนมากที่สุด: <b>${esc(topCar ? topCar[0] : '–')}</b> (${fmt(topCar ? topCar[1] : 0)} ครั้ง) · ผู้ขับที่ยืนยันจริงมากที่สุด: <b>${esc(topDrv ? topDrv[0] : '–')}</b> (${fmt(topDrv ? topDrv[1] : 0)} ครั้ง)</p>`;

  const geo = rows.filter((r) => r.lat != null && r.lng != null);
  return {
    months,
    html: `<div class="kpis">
        ${kpi('แจ้งเตือนทั้งหมด', fmt(st.all), 'ครั้ง')}
        ${kpi('ยืนยันว่าเหนื่อยล้าจริง', fmt(st.TRUE), pct(st.TRUE, st.checked) + ' ของที่ตรวจแล้ว')}
        ${kpi('แจ้งเตือนคลาดเคลื่อน', fmt(st.FALSE), pct(st.FALSE, st.checked) + ' ของที่ตรวจแล้ว')}
        ${kpi('ไม่ได้ระบุผล', fmt(st['-']), pct(st['-'], st.all) + ' ของทั้งหมด')}
        ${kpi('รถ / ผู้ขับ', fmt(new Set(rows.map((r) => r.plate).filter(Boolean)).size) + ' / ' + fmt(new Set(rows.map(drv).filter(Boolean)).size), 'คัน / คน')}
        ${kpi('ข้อมูลล่าสุด', esc(dayLabel(last)), 'วันที่บันทึกล่าสุดในชีต')}
      </div>
      <div class="grid">
        ${card('สรุปรายเดือน', summary, { wide: true, note: 'เลือกเดือนด้านบนเพื่อเปลี่ยนเดือนที่สรุป (ค่าเริ่มต้น = เดือนล่าสุด)' })}
        ${card('แจ้งเตือนรายเดือน แยกผลการตรวจสอบ', columns(byMonth, resSeries, { unit: 'ครั้ง' }), { wide: true, note: 'ทุกเดือน (ไม่ขึ้นกับตัวกรอง)' })}
        ${card('ช่วงเวลาที่เกิดแจ้งเตือน (ชั่วโมง)', columns(byHour, resSeries, { unit: 'ครั้ง', labelEvery: 2 }), { wide: true })}
        ${card('วันในสัปดาห์ × ชั่วโมง', heat(dows, hours, (d, h) => dh.get(d + '|' + h), { unit: 'ครั้ง', corner: 'วัน' }), { wide: true, note: 'สีเข้ม = แจ้งเตือนบ่อย · ดูช่วงอันตรายของแต่ละวัน' })}
        ${card('แผนที่จุดเกิดแจ้งเตือน', `<div class="lg">${resSeries.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('')}<span>· ${fmt(geo.length)} จุด</span></div><div id="fmap" class="map"></div>`, { wide: true, note: 'คลิกจุดเพื่อดูรายละเอียด · ซูมดูเส้นทางที่เกิดซ้ำ' })}
        ${card('ผู้ขับเสี่ยง (เรียงตามครั้งที่ยืนยันว่าเหนื่อยล้าจริง)', mini(['ผู้ขับ', 'แจ้งเตือน', 'ยืนยันจริง', '% จริง', 'ช่วงที่จริงบ่อย', 'รถ'],
          risk.map((x) => [pbtn('driver', x.k), fmt(x.s.all), `<b>${fmt(x.s.TRUE)}</b>`, fmt(x.s.trueRate, 0) + '%', x.h == null ? '' : String(x.h).padStart(2, '0') + ':00–' + String((x.h + 1) % 24).padStart(2, '0') + ':00', `<small>${esc(x.plates)}</small>`]), { num: [1, 2, 3] }),
          { wide: true, note: '% จริง คิดจากที่ตรวจแล้ว · ใช้เลือกคนเข้าโค้ช/ปรับกะ' })}
        ${card('คุณภาพอุปกรณ์รายคัน (% แจ้งคลาดเคลื่อน)', hbars(dev, { suffix: '%', tips: devTips }), { note: 'เฉพาะรถที่ตรวจแล้วอย่างน้อย 5 ครั้ง · สูงผิดปกติ = ควรเช็กกล้อง/ตั้งค่า' })}
        ${card('สัดส่วนยืนยันจริง แยกชนิดรายงาน', hbars(typeRate, { suffix: '%', tips: typeTips }), { note: 'คิดจากรายการที่ตรวจแล้วเท่านั้น' })}
        ${card('ชนิดรายงาน', hbars(countBy(rows, (r) => r.type), { unit: 'ครั้ง' }))}
        ${card('รายละเอียดที่พบ', hbars(topN(countBy(rows, (r) => r.detail), 12), { unit: 'ครั้ง' }))}
        ${card('รถที่ถูกแจ้งเตือนมากที่สุด', hbars(topN(countBy(rows, (r) => r.plate), 12), { unit: 'ครั้ง', prof: 'plate' }))}
        ${card('ผู้ขับที่ถูกแจ้งเตือนมากที่สุด', hbars(topN(countBy(rows, drv), 12), { unit: 'ครั้ง', prof: 'driver' }))}
        ${card('การจอดนอน: โทรแจ้ง / ไม่โทรแจ้ง', `<p class="say">โทรแจ้ง <b>${fmt(pc)}</b> · ไม่โทรแจ้ง <b class="late">${fmt(pn)}</b> · ทำตามกฎ ${pct(pc, pc + pn)}</p>` +
          mini(['ผู้ขับ', 'โทรแจ้ง', 'ไม่โทรแจ้ง', '% โทรแจ้ง'], parkRows.map(([k, o]) => [pbtn('driver', k), fmt(o.c), o.n ? `<b class="late">${fmt(o.n)}</b>` : '0', pct(o.c, o.c + o.n)]), { num: [1, 2, 3] }), { wide: true })}
        ${card('ผู้ตรวจสอบ', mini(['ผู้ตรวจสอบ', 'ทั้งหมด', 'จริง', 'คลาดเคลื่อน', '% จริง', 'ไม่ระบุผล', '% ไม่ระบุผล'],
          insp.map(([k, s]) => [esc(k), fmt(s.all), fmt(s.TRUE), fmt(s.FALSE), fmt(s.trueRate, 0) + '%', s['-'] ? `<b class="late">${fmt(s['-'])}</b>` : '0', pct(s['-'], s.all)]), { num: [1, 2, 3, 4, 5, 6] }), { wide: true, note: 'ไม่ระบุผล = ยังไม่ได้ลงว่าจริงหรือไม่ ควรติดตามให้ครบ' })}
        ${card('การจัดการ', hbars([...countBy(rows, (r) => r.act), ...countBy(rows, (r) => empty(r.dType) ? '' : 'ผู้ขับ: ' + r.dType), ...countBy(rows, (r) => empty(r.cType) ? '' : 'เจ้าหน้าที่: ' + r.cType)], { unit: 'ครั้ง', total: rows.length }))}
      </div>
      ${fatigueMore(all, rows, rawRows)}
      ${card('รายการแจ้งเตือนทั้งหมด', table('t-fatigue'), { wide: true })}`,
    bind(root) {
      const list = [...rows].sort((x, y) => (y.d || 0) - (x.d || 0) || y.time.localeCompare(x.time, undefined, { numeric: true }));
      bindTable(root, 't-fatigue', list.map((r) => ({
        cells: [esc(dayLabel(r.d)) + ' <small>' + esc(r.time) + '</small>', pbtn('plate', r.plate), esc(r.type), pbtn('driver', drv(r)),
          `<span class="res r-${r.res === '-' ? 'na' : r.res.toLowerCase()}">${esc(r.res === 'TRUE' ? 'จริง' : r.res === 'FALSE' ? 'ไม่ใช่' : '–')}</span>`,
          esc(r.detail), esc(r.by), r.map ? `<a href="${esc(r.map)}" target="_blank" rel="noopener">แผนที่</a>` : ''],
        text: [r.plate, r.type, r.driver, r.detail, r.by, dayLabel(r.d), RESULT[r.res].label].join(' ').toLowerCase()
      })));
      drawMap(root.querySelector('#fmap'), geo);
    },
    head: ['วันที่ เวลา', 'ทะเบียนรถ', 'ชนิดรายงาน', 'ผู้ขับ', 'ผล', 'รายละเอียด', 'ผู้ตรวจสอบ', '']
  };
}

// แผนที่ Leaflet + OpenStreetMap (ฟรี) — โหลดไลบรารีเมื่อใช้ครั้งแรก
let leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  return leafletP ||= new Promise((ok, bad) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload = () => ok(window.L); js.onerror = () => { leafletP = null; bad(new Error('โหลดแผนที่ไม่ได้')); };
    document.head.appendChild(js);
  });
}
async function drawMap(el, pts) {
  if (!el) return;
  if (!pts.length) { el.outerHTML = '<p class="none">ไม่มีพิกัด</p>'; return; }
  let L;
  try { L = await loadLeaflet(); } catch (e) { el.innerHTML = `<p class="none">${esc(e.message)}</p>`; return; }
  if (!el.isConnected) return;
  const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25 });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
  // จุดที่ "จริง" วาดทีหลังให้อยู่บนสุด
  const order = { '-': 0, FALSE: 1, TRUE: 2 };
  [...pts].sort((a, b) => order[a.res] - order[b.res]).forEach((r) => {
    L.circleMarker([r.lat, r.lng], { radius: 6, color: '#fff', weight: 2, fillColor: RESULT[r.res].color, fillOpacity: 0.9 })
      .bindPopup(`<b>${esc(r.plate)}</b> · ${esc(dayLabel(r.d))} ${esc(r.time)}<br>${esc(r.type)}<br>${esc(drv(r))}<br>ผล: ${esc(RESULT[r.res].label)}${r.detail ? ' · ' + esc(r.detail) : ''}${r.map ? `<br><a href="${esc(r.map)}" target="_blank" rel="noopener">Google Maps</a>` : ''}`)
      .addTo(map);
  });
  map.fitBounds(L.latLngBounds(pts.map((r) => [r.lat, r.lng])), { padding: [20, 20] });
}

/* ---------- วิเคราะห์เพิ่ม: แนวโน้มรายสัปดาห์, เหตุการณ์, จุดเกิดซ้ำ, โปรไฟล์, คุณภาพข้อมูล ---------- */
const pbtn = (kind, v, label = v) => (v ? `<button type="button" class="pl" data-pk="${esc(kind)}" data-pv="${esc(v)}">${esc(label)}</button>` : '');
const weekStart = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7), 12); return x; };
const weekKey = (d) => { const w = weekStart(d); return w.getFullYear() + '-' + String(w.getMonth() + 1).padStart(2, '0') + '-' + String(w.getDate()).padStart(2, '0'); };
const weekLabel = (k) => { const [y, m, d] = k.split('-').map(Number); return d + ' ' + TH_SHORT[m - 1]; };
// ทุกสัปดาห์ตั้งแต่สัปดาห์แรกถึงสัปดาห์สุดท้าย (สัปดาห์ที่ไม่มีข้อมูล = 0)
function weekRange(rows) {
  const ds = rows.map((r) => r.d).filter(Boolean).sort((a, b) => a - b);
  if (!ds.length) return [];
  const out = [];
  for (let w = weekStart(ds[0]); w <= ds[ds.length - 1]; w = new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7, 12)) out.push(weekKey(w));
  return out;
}
const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
const issue = (list, no, field, msg) => list.push({ no, field, msg });
const raw = (v) => String(v ?? '');
const messy = (v) => /[\t\r\n]|\s{2,}|^\s|\s$/.test(raw(v)) && raw(v).trim() !== '';

function qualityCard(issues, total) {
  const by = countBy(issues, (x) => x.msg);
  const rowsHit = new Set(issues.map((x) => x.no)).size;
  return card('ตรวจคุณภาพข้อมูลในชีต', !issues.length ? '<p class="say">ไม่พบปัญหา ✓</p>' :
    `<p class="say">พบ <b class="late">${fmt(issues.length)}</b> จุด ใน <b>${fmt(rowsHit)}</b> แถว (จาก ${fmt(total)} แถว) · แดชบอร์ดคำนวณเลี่ยงให้แล้ว แต่ควรแก้ในชีตให้ตรงกัน</p>
    ${hbars(by, { unit: 'จุด' })}
    <details class="qd"><summary>ดูรายการทั้งหมด</summary>${mini(['ลำดับ (ในชีต)', 'คอลัมน์', 'ปัญหา'], issues.slice(0, 400).map((x) => [esc(x.no), esc(x.field), esc(x.msg)]))}${issues.length > 400 ? '<p class="note">แสดง 400 จุดแรก</p>' : ''}</details>`,
    { wide: true, note: 'ช่องว่าง/Tab เกิน (ทำให้ชื่อเดียวกันถูกนับแยก), เดือนไม่ตรงวันที่, พิมพ์ผิด, ข้อมูลขาด' });
}

/* ----- งานสนับสนุน: เพิ่มเติม ----- */
const PLATE_RE = /(?:SC\d{3}[_\s-]*)?\d{1,2}-\d{4}|SC\d{3}/gi;
function supportQuality(rawRows) {
  const out = [];
  rawRows.forEach((r, i) => {
    const no = r['ลำดับ'] || String(i + 2);
    ['ชื่อผู้แจ้ง', 'หน่วยงาน', 'ผู้ดำเนินการ', 'งานสนับสนุน'].forEach((f) => { if (messy(r[f])) issue(out, no, f, 'มีช่องว่าง/Tab เกิน'); });
    const d = parseDate(r['วันที่']);
    if (!d) issue(out, no, 'วันที่', 'อ่านวันที่ไม่ได้');
    const mi = EN_MONTHS.indexOf(raw(r['เดือน']).trim().slice(0, 3).toLowerCase());
    if (raw(r['เดือน']).trim() && mi < 0) issue(out, no, 'เดือน', 'ชื่อเดือนพิมพ์ผิด (' + raw(r['เดือน']).trim() + ')');
    else if (d && mi >= 0 && mi !== d.getMonth()) issue(out, no, 'เดือน', 'เดือนไม่ตรงกับวันที่');
    const done = parseDate(r['วันที่ดำเนินการ']);
    if (d && done && done < d) issue(out, no, 'วันที่ดำเนินการ', 'ดำเนินการก่อนวันที่ขอ');
    if (raw(r['ระยะเวลา']).trim() === '') issue(out, no, 'ระยะเวลา', 'ไม่ได้ลงระยะเวลา');
    if (!clean(r['ผู้ดำเนินการ'])) issue(out, no, 'ผู้ดำเนินการ', 'ไม่ได้ลงผู้ดำเนินการ');
  });
  return out;
}
function supportMore(all, rows, rawRows) {
  const weeks = weekRange(all);
  const wc = new Map(); all.forEach((r) => { if (r.d) { const k = weekKey(r.d); wc.set(k, (wc.get(k) || 0) + 1); } });
  const avgW = weeks.length ? all.filter((r) => r.d).length / weeks.length : 0;
  const recent = weeks.slice(-4).reduce((s, k) => s + (wc.get(k) || 0), 0) / Math.max(1, Math.min(4, weeks.length));
  // เวลาทำงานต่อประเภท / ต่อคน
  const timeTable = (keyOf) => {
    const m = new Map();
    rows.forEach((r) => { if (r.days == null) return; const k = keyOf(r); if (!k) return; (m.get(k) || m.set(k, []).get(k)).push(r.days); });
    return [...m].map(([k, ds]) => [k, ds.length, ds.reduce((a, b) => a + b, 0) / ds.length, ds.filter((x) => x <= SLA_DAYS).length / ds.length * 100, Math.max(...ds)])
      .sort((a, b) => b[2] - a[2] || b[1] - a[1]);
  };
  const tRow = (kind) => (x) => [pbtn(kind, x[0]), fmt(x[1]), fmt(x[2], 1), fmt(x[3], 0) + '%', x[4] > SLA_DAYS ? `<b class="late">${fmt(x[4])}</b>` : fmt(x[4])];
  // คำขอซ้ำ: หน่วยงาน+ประเภทงาน ที่ขอหลายเดือน
  const rep = new Map();
  all.forEach((r) => { if (!r.dept || !r.type) return; const k = r.dept + '\u0001' + r.type; const o = rep.get(k) || { months: new Set(), n: 0, qty: 0 }; o.months.add(r.mk); o.n++; o.qty += r.qty; rep.set(k, o); });
  const repRows = [...rep].filter(([, o]) => o.months.size >= 3).sort((a, b) => b[1].months.size - a[1].months.size || b[1].n - a[1].n);
  // ผู้ขอซ้ำ
  const whoRep = countBy(all, (r) => r.who).filter(([, n]) => n >= 3);
  // ทะเบียนรถในข้อความคำร้อง
  const plates = new Map();
  rows.forEach((r) => { const seen = new Set((r.req.match(PLATE_RE) || []).map((p) => p.toUpperCase().replace(/\s+/g, ''))); seen.forEach((p) => plates.set(p, (plates.get(p) || 0) + 1)); });
  const plateList = [...plates].sort((a, b) => b[1] - a[1]);
  return `
    ${card('แนวโน้มรายสัปดาห์', columns(weeks.map((k) => ({ label: weekLabel(k), values: { n: wc.get(k) || 0 } })), [{ key: 'n', label: 'คำร้อง', color: C1 }], { unit: 'คำร้อง', labelEvery: Math.ceil(weeks.length / 14) }) +
      `<p class="say">เฉลี่ย <b>${fmt(avgW, 1)}</b> คำร้อง/สัปดาห์ · 4 สัปดาห์ล่าสุดเฉลี่ย <b>${fmt(recent, 1)}</b> ${recent > avgW * 1.15 ? '<span class="dl bad">▲ สูงกว่าค่าเฉลี่ย</span>' : recent < avgW * 0.85 ? '<span class="dl good">▼ ต่ำกว่าค่าเฉลี่ย</span>' : '<span class="dl">ใกล้ค่าเฉลี่ย</span>'}</p>`,
      { wide: true, note: 'ทุกสัปดาห์ (เริ่มวันจันทร์) · ไม่ขึ้นกับตัวกรอง' })}
    <div class="grid">
      ${card('วันในสัปดาห์ที่มีคำขอเข้ามา', hbars(DOW_ORDER.map((i) => ['วัน' + DOW[i], rows.filter((r) => r.d && r.d.getDay() === i).length])))}
      ${card('ทะเบียนรถที่ถูกขอบ่อย (จากข้อความคำร้อง)', plateList.length ? hbars(topN(plateList, 12), { unit: 'คำร้อง' }) : '<p class="none">ไม่พบเลขทะเบียนในข้อความ</p>', { note: `พบ ${fmt(plateList.length)} ทะเบียน · นับครั้งละ 1 ต่อคำร้อง` })}
      ${card('ผู้ขอซ้ำ (ตั้งแต่ 3 ครั้ง)', hbars(whoRep, { prof: 'who' }), { note: 'ทุกเดือน · คลิกชื่อเพื่อดูประวัติ' })}
    </div>
    <div class="grid g2">
      ${card('เวลาทำงาน แยกประเภทงาน', mini(['ประเภทงาน', 'รายการ', 'เฉลี่ย (วัน)', `ตามเป้า ≤${SLA_DAYS}`, 'นานสุด'], timeTable((r) => r.type).map(tRow('type')), { num: [1, 2, 3, 4] }))}
      ${card('เวลาทำงาน แยกผู้ดำเนินการ', mini(['ผู้ดำเนินการ', 'รายการ', 'เฉลี่ย (วัน)', `ตามเป้า ≤${SLA_DAYS}`, 'นานสุด'], timeTable((r) => r.by).map(tRow('by')), { num: [1, 2, 3, 4] }))}
    </div>
    ${card('คำขอที่ซ้ำทุกเดือน (ควรทำเป็นรายงานประจำ)', mini(['หน่วยงาน', 'ประเภทงาน', 'จำนวนเดือนที่ขอ', 'ครั้งรวม', 'จำนวนรวม'],
      repRows.map(([k, o]) => { const [d, t] = k.split('\u0001'); return [pbtn('dept', d), esc(t), `<b>${fmt(o.months.size)}</b>`, fmt(o.n), fmt(o.qty)]; }), { num: [2, 3, 4] }),
      { wide: true, note: 'หน่วยงานเดียวกันของานประเภทเดียวกันอย่างน้อย 3 เดือน · ทุกเดือน' })}
    ${qualityCard(supportQuality(rawRows), rawRows.length)}`;
}
const SUP_KIND = { dept: ['หน่วยงาน', (r) => r.dept], by: ['ผู้ดำเนินการ', (r) => r.by], who: ['ผู้แจ้ง', (r) => r.who], type: ['ประเภทงาน', (r) => r.type] };
function supportProfile(all, kind, val) {
  const [label, get] = SUP_KIND[kind] || SUP_KIND.dept;
  const rows = all.filter((r) => get(r) === val);
  const st = supportStats(rows);
  const months = [...new Set(all.map((r) => r.mk).filter(Boolean))].sort();
  return `<p class="note">${esc(label)}</p><h2>${esc(val)}</h2>
    <div class="kpis">${kpi('คำร้องขอ', fmt(st.n))}${kpi('จำนวนที่ดำเนินการ', fmt(st.qty))}${kpi('ระยะเวลาเฉลี่ย', fmt(st.avg, 1), 'วัน')}${kpi(`ตามเป้า ≤${SLA_DAYS} วัน`, pct(st.sla, st.wd))}</div>
    ${card('รายเดือน', columns(months.map((k) => ({ label: monthLabel(k), values: { n: rows.filter((r) => r.mk === k).length } })), [{ key: 'n', label: 'คำร้อง', color: C1 }]), { wide: true })}
    <div class="grid">
      ${kind !== 'type' ? card('ประเภทงาน', hbars(countBy(rows, (r) => r.type))) : ''}
      ${kind !== 'dept' ? card('หน่วยงาน', hbars(topN(countBy(rows, (r) => r.dept), 10))) : ''}
      ${kind !== 'by' ? card('ผู้ดำเนินการ', hbars(topN(countBy(rows, (r) => r.by), 10))) : ''}
    </div>
    ${card('รายการทั้งหมด', mini(['วันที่', 'ผู้แจ้ง', 'หน่วยงาน', 'งาน', 'คำร้องขอ', 'จำนวน', 'ผู้ดำเนินการ', 'วัน'],
      [...rows].sort((a, b) => (b.d || 0) - (a.d || 0)).map((r) => [esc(dayLabel(r.d)), esc(r.who), esc(r.dept), esc(r.type), `<span class="long">${esc(r.req)}</span>`, fmt(r.qty), esc(r.by), r.days == null ? '' : fmt(r.days)])), { wide: true })}`;
}

/* ----- ความเหนื่อยล้า: เพิ่มเติม ----- */
const tsOf = (r) => { if (!r.d) return null; const [h, m, s] = r.time.split(':').map((x) => parseInt(x, 10) || 0); return new Date(r.d.getFullYear(), r.d.getMonth(), r.d.getDate(), h, m, s).getTime(); };
const EP_GAP = 2 * 3600 * 1000; // แจ้งเตือนห่างกันไม่เกิน 2 ชม. = เหตุการณ์เดียวกัน
function episodes(rows) {
  const byPlate = new Map();
  rows.forEach((r) => { const t = tsOf(r); if (t == null || !r.plate) return; (byPlate.get(r.plate) || byPlate.set(r.plate, []).get(r.plate)).push({ r, t }); });
  const eps = [];
  byPlate.forEach((list, plate) => {
    list.sort((a, b) => a.t - b.t);
    let cur = null;
    list.forEach((x) => {
      if (cur && x.t - cur.end <= EP_GAP) { cur.items.push(x.r); cur.end = x.t; }
      else { cur = { plate, start: x.t, end: x.t, items: [x.r] }; eps.push(cur); }
    });
  });
  return eps;
}
function fatigueQuality(rawRows) {
  const out = [];
  rawRows.forEach((r, i) => {
    const no = r['ลำดับ'] || String(i + 2);
    ['ชื่อผู้ใช้รถ', 'ทะเบียนรถ', 'ผู้ตรวจสอบ', 'รายละเอียด'].forEach((f) => { if (messy(r[f])) issue(out, no, f, 'มีช่องว่าง/Tab เกิน'); });
    if (/จอนนอน/.test(raw(r['ชนิดรายงาน']))) issue(out, no, 'ชนิดรายงาน', 'พิมพ์ผิด "จอนนอน" (ควรเป็น จอดนอน)');
    const d = parseDate(r['วันที่บันทึก']);
    if (!d) issue(out, no, 'วันที่บันทึก', 'อ่านวันที่ไม่ได้');
    const mt = raw(r['เดือน']).trim(), mi = EN_MONTHS.indexOf(mt.slice(0, 3).toLowerCase());
    if (mt && mi < 0) issue(out, no, 'เดือน', 'ชื่อเดือนพิมพ์ผิด (' + mt + ')');
    else if (d && mi >= 0 && mi !== d.getMonth()) issue(out, no, 'เดือน', 'เดือนไม่ตรงกับวันที่');
    if (resultOf(r['ผลการตรวจสอบ']) === '-' && /หาว|หลับตา/.test(raw(r['ชนิดรายงาน']))) issue(out, no, 'ผลการตรวจสอบ', 'ไม่ได้ลงผลการตรวจสอบ');
    if (!(parseFloat(r['ละติจูด']) > 1 && parseFloat(r['ลองจิจูด']) > 1)) issue(out, no, 'ละติจูด/ลองจิจูด', 'ไม่มีพิกัด');
    if (empty(clean(r['ชื่อผู้ใช้รถ']))) issue(out, no, 'ชื่อผู้ใช้รถ', 'ไม่มีชื่อผู้ขับ');
    if (!clean(r['ผู้ตรวจสอบ'])) issue(out, no, 'ผู้ตรวจสอบ', 'ไม่มีชื่อผู้ตรวจสอบ');
  });
  return out;
}
function fatigueMore(all, rows, rawRows) {
  // แนวโน้มรายสัปดาห์
  const weeks = weekRange(all);
  const wk = weeks.map((k) => { const v = { TRUE: 0, FALSE: 0, '-': 0 }; all.forEach((r) => { if (r.d && weekKey(r.d) === k) v[r.res]++; }); return { label: weekLabel(k), values: v }; });
  const resSeries = ['TRUE', 'FALSE', '-'].map((k) => ({ key: k, label: RESULT[k].label, color: RESULT[k].color }));
  // เหตุการณ์
  const eps = episodes(rows);
  const multi = eps.filter((e) => e.items.length >= 3).sort((a, b) => b.items.length - a.items.length || b.start - a.start);
  const epDist = countBy(eps, (e) => (e.items.length >= 5 ? '5 ครั้งขึ้นไป' : e.items.length + ' ครั้ง')).sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
  const hhmm = (t) => { const d = new Date(t); return dayLabel(d) + ' ' + d.toTimeString().slice(0, 5); };
  // จุดเกิดซ้ำ (~1 กม.)
  const spots = new Map();
  rows.forEach((r) => { if (r.lat == null) return; const k = (Math.round(r.lat * 100) / 100).toFixed(2) + ',' + (Math.round(r.lng * 100) / 100).toFixed(2); const o = spots.get(k) || { n: 0, t: 0, plates: new Set(), la: 0, ln: 0 }; o.n++; if (r.res === 'TRUE') o.t++; o.plates.add(r.plate); o.la += r.lat; o.ln += r.lng; spots.set(k, o); });
  const spotRows = [...spots].filter(([, o]) => o.n >= 3).sort((a, b) => b[1].n - a[1].n).slice(0, 15);
  // กลางวัน / กลางคืน
  const night = (r) => r.hour != null && (r.hour >= 18 || r.hour < 6);
  const dn = [['กลางคืน 18–06 น.', rows.filter(night)], ['กลางวัน 06–18 น.', rows.filter((r) => r.hour != null && !night(r))]].map(([k, l]) => [k, fatigueStats(l)]);
  // สาเหตุที่แจ้งผิด แยกรายคัน
  const falses = rows.filter((r) => r.res === 'FALSE');
  const fPlates = countBy(falses, (r) => r.plate).slice(0, 12).map(([k]) => ({ key: k, label: k }));
  const fDetails = countBy(falses, (r) => r.detail).slice(0, 8).map(([k]) => ({ key: k, label: k }));
  const fm = new Map(); falses.forEach((r) => { const k = r.plate + '|' + r.detail; fm.set(k, (fm.get(k) || 0) + 1); });
  // ผู้ตรวจตัดสินต่างกันไหม (เฉพาะแจ้งเตือนหาวนอน/หลับตา)
  const judged = rows.filter((r) => /หาว|หลับตา/.test(r.type));
  const inspJ = new Map(); judged.forEach((r) => { if (!r.by) return; (inspJ.get(r.by) || inspJ.set(r.by, []).get(r.by)).push(r); });
  const inspRows = [...inspJ].map(([k, l]) => [k, fatigueStats(l)]).filter(([, s]) => s.checked >= 5).sort((a, b) => b[1].trueRate - a[1].trueRate);
  const rates = inspRows.map(([, s]) => s.trueRate);
  const spread = rates.length > 1 ? Math.max(...rates) - Math.min(...rates) : 0;
  // ผู้ขับคู่กับรถ
  const pairs = new Map();
  rows.forEach((r) => { const k = drv(r); if (!k || !r.plate) return; const m = pairs.get(k) || new Map(); const l = m.get(r.plate) || []; l.push(r); m.set(r.plate, l); pairs.set(k, m); });
  const pairRows = [...pairs].filter(([, m]) => m.size >= 2).map(([k, m]) => {
    const per = [...m].map(([p, l]) => [p, fatigueStats(l)]).sort((a, b) => b[1].all - a[1].all);
    const withTrue = per.filter(([, s]) => s.TRUE > 0).length;
    return { k, per, total: per.reduce((s, x) => s + x[1].all, 0), verdict: withTrue >= 2 ? 'จริงหลายคัน → น่าจะที่ตัวคน' : withTrue === 1 ? 'จริงคันเดียว' : 'ไม่มีที่ยืนยันจริง' };
  }).sort((a, b) => b.total - a.total).slice(0, 15);

  return `
    ${card('แนวโน้มรายสัปดาห์ แยกผลการตรวจสอบ', columns(wk, resSeries, { unit: 'ครั้ง', labelEvery: Math.ceil(weeks.length / 14) }), { wide: true, note: 'ทุกสัปดาห์ (เริ่มวันจันทร์) · ไม่ขึ้นกับตัวกรอง' })}
    <div class="grid">
      ${card('กลางวัน / กลางคืน', mini(['ช่วง', 'แจ้งเตือน', 'จริง', '% จริง', '% ผิด'], dn.map(([k, s]) => [esc(k), fmt(s.all), fmt(s.TRUE), fmt(s.trueRate, 1) + '%', fmt(s.falseRate, 1) + '%']), { num: [1, 2, 3, 4] }), { note: '% คิดจากที่ตรวจแล้ว · % ผิด = แจ้งเตือนคลาดเคลื่อน' })}
      ${card('จำนวนแจ้งเตือนต่อเหตุการณ์', hbars(epDist, { unit: 'เหตุการณ์' }), { note: `รวมแจ้งเตือนของรถคันเดียวกันที่ห่างกันไม่เกิน 2 ชม. เป็น 1 เหตุการณ์ · ทั้งหมด ${fmt(eps.length)} เหตุการณ์` })}
      ${card('ผู้ตรวจแต่ละคนตัดสินต่างกันไหม', hbars(inspRows.map(([k, s]) => [k, s.trueRate]), { suffix: '%', tips: new Map(inspRows.map(([k, s]) => [k, 'ให้ "จริง" ' + fmt(s.TRUE) + ' จาก ' + fmt(s.checked) + ' ครั้ง'])) }) +
        `<p class="say">ห่างกันสูงสุด <b class="${spread >= 30 ? 'late' : ''}">${fmt(spread, 0)} จุด</b>${spread >= 30 ? ' · มาตรฐานการตัดสินอาจไม่เท่ากัน' : ''}</p>`, { note: '% ที่ให้ผล "จริง" เฉพาะแจ้งเตือนหาวนอน/หลับตา · ตรวจแล้วอย่างน้อย 5 ครั้ง' })}
    </div>
    ${card('เหตุการณ์ที่โดนแจ้งเตือนหนัก (3 ครั้งขึ้นไปใน 1 เหตุการณ์)', mini(['เริ่ม', 'ถึง', 'รถ', 'ผู้ขับ', 'แจ้งเตือน', 'จริง', 'ชนิด'],
      multi.slice(0, 20).map((e) => { const s = fatigueStats(e.items); return [esc(hhmm(e.start)), esc(new Date(e.end).toTimeString().slice(0, 5)), pbtn('plate', e.plate), [...new Set(e.items.map(drv).filter(Boolean))].map((d) => pbtn('driver', d)).join(' '), `<b>${fmt(s.all)}</b>`, s.TRUE ? `<b class="late">${fmt(s.TRUE)}</b>` : '0', `<small>${esc(countBy(e.items, (r) => r.type).map(([k, n]) => k + ' ' + n).join(', '))}</small>`]; }), { num: [4, 5] }),
      { wide: true, note: `${fmt(multi.length)} เหตุการณ์ · แสดง 20 อันดับแรก · กรณีแบบนี้ควรสั่งจอดพัก ไม่ใช่แค่ติดตาม` })}
    ${card('จุดเกิดซ้ำ (รัศมีประมาณ 1 กม.)', mini(['พิกัด', 'แจ้งเตือน', 'จริง', 'จำนวนรถ', ''],
      spotRows.map(([, o]) => { const la = (o.la / o.n).toFixed(5), ln = (o.ln / o.n).toFixed(5); return [esc(la + ', ' + ln), `<b>${fmt(o.n)}</b>`, fmt(o.t), fmt(o.plates.size), `<a href="https://www.google.com/maps/search/?api=1&query=${la},${ln}" target="_blank" rel="noopener">แผนที่</a>`]; }), { num: [1, 2, 3] }),
      { wide: true, note: 'เฉพาะจุดที่เกิดอย่างน้อย 3 ครั้ง · หลายคันเกิดที่เดียวกัน = อาจเป็นช่วงถนน/จุดพักที่ควรเฝ้าระวัง' })}
    ${card('สาเหตุที่แจ้งคลาดเคลื่อน แยกรายคัน', heat(fPlates, fDetails, (p, d) => fm.get(p + '|' + d), { unit: 'ครั้ง', corner: 'รถ' }), { wide: true, note: 'เช่น คันที่ "มองต่ำ" เยอะ = ควรปรับมุมกล้อง · 12 คันที่แจ้งผิดมากสุด' })}
    ${card('ผู้ขับที่ขับหลายคัน: ปัญหาอยู่ที่คนหรืออุปกรณ์', mini(['ผู้ขับ', 'รถแต่ละคัน (แจ้งเตือน / จริง)', 'ข้อสังเกต'],
      pairRows.map((x) => [pbtn('driver', x.k), x.per.map(([p, s]) => `${pbtn('plate', p)} <small>${fmt(s.all)} / ${s.TRUE ? `<b class="late">${fmt(s.TRUE)}</b>` : 0}</small>`).join(' · '), esc(x.verdict)])),
      { wide: true, note: 'ยืนยันจริงในหลายคัน = น่าจะที่ตัวผู้ขับ · แจ้งเยอะแต่ไม่จริงเลย = น่าจะที่อุปกรณ์' })}
    ${qualityCard(fatigueQuality(rawRows), rawRows.length)}`;
}
function fatigueProfile(all, kind, val) {
  const rows = all.filter((r) => (kind === 'plate' ? r.plate : drv(r)) === val);
  const st = fatigueStats(rows);
  const months = [...new Set(all.map((r) => r.mk).filter(Boolean))].sort();
  const resSeries = ['TRUE', 'FALSE', '-'].map((k) => ({ key: k, label: RESULT[k].label, color: RESULT[k].color }));
  const stack = (keys, keyOf, label) => keys.map((k) => { const v = { TRUE: 0, FALSE: 0, '-': 0 }; rows.filter((r) => keyOf(r) === k).forEach((r) => v[r.res]++); return { label: label(k), values: v }; });
  const eps = episodes(rows);
  return `<p class="note">${kind === 'plate' ? 'รถ' : 'ผู้ขับ'}</p><h2>${esc(val)}</h2>
    <div class="kpis">${kpi('แจ้งเตือน', fmt(st.all))}${kpi('ยืนยันจริง', fmt(st.TRUE), pct(st.TRUE, st.checked) + ' ของที่ตรวจแล้ว')}${kpi('คลาดเคลื่อน', fmt(st.FALSE), pct(st.FALSE, st.checked))}${kpi('เหตุการณ์', fmt(eps.length), 'ช่วงห่างไม่เกิน 2 ชม.')}</div>
    ${card('รายเดือน', columns(stack(months, (r) => r.mk, monthLabel), resSeries, { unit: 'ครั้ง' }), { wide: true })}
    ${card('ช่วงเวลา (ชั่วโมง)', columns(stack(Array.from({ length: 24 }, (_, h) => h), (r) => r.hour, (h) => String(h).padStart(2, '0')), resSeries, { unit: 'ครั้ง', labelEvery: 2 }), { wide: true })}
    <div class="grid">
      ${card(kind === 'plate' ? 'ผู้ขับ' : 'รถ', hbars(countBy(rows, (r) => (kind === 'plate' ? drv(r) : r.plate)), { unit: 'ครั้ง', prof: kind === 'plate' ? 'driver' : 'plate' }))}
      ${card('รายละเอียดที่พบ', hbars(countBy(rows, (r) => r.detail), { unit: 'ครั้ง' }))}
      ${card('ชนิดรายงาน', hbars(countBy(rows, (r) => r.type), { unit: 'ครั้ง' }))}
    </div>
    ${card('รายการทั้งหมด', mini(['วันที่ เวลา', 'รถ', 'ผู้ขับ', 'ชนิด', 'ผล', 'รายละเอียด', 'ผู้ตรวจ', ''],
      [...rows].sort((a, b) => (tsOf(b) || 0) - (tsOf(a) || 0)).map((r) => [esc(dayLabel(r.d)) + ' <small>' + esc(r.time) + '</small>', esc(r.plate), esc(drv(r)), esc(r.type),
        `<span class="res r-${r.res === '-' ? 'na' : r.res.toLowerCase()}">${r.res === 'TRUE' ? 'จริง' : r.res === 'FALSE' ? 'ไม่ใช่' : '–'}</span>`, esc(r.detail), esc(r.by), r.map ? `<a href="${esc(r.map)}" target="_blank" rel="noopener">แผนที่</a>` : ''])), { wide: true })}`;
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
  const onMove = (e) => {
    const t = e.target.closest('[data-tip]');
    if (!t) { tip.style.display = 'none'; return; }
    tip.textContent = t.getAttribute('data-tip');
    tip.style.display = 'block';
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 8, e.clientX + 14) + 'px';
    tip.style.top = (e.clientY - h - 12 < 8 ? e.clientY + 18 : e.clientY - h - 12) + 'px';
  };
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerleave', () => { tip.style.display = 'none'; });

  // โปรไฟล์: คลิกชื่อคน/รถ/หน่วยงาน → หน้าต่างประวัติทั้งหมด
  const dlg = document.createElement('dialog');
  dlg.className = 'prof';
  dlg.innerHTML = '<button type="button" class="x" aria-label="ปิด">✕</button><div class="pb"></div>';
  document.body.appendChild(dlg);
  dlg.querySelector('.x').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  const openProfile = (kind, val) => {
    const s = state[active];
    if (s.status !== 'ok') return;
    const html = s.kind === 'support' ? supportProfile(s.data, kind, val) : s.kind === 'fatigue' ? fatigueProfile(s.data, kind, val) : '';
    if (!html) return;
    dlg.querySelector('.pb').innerHTML = html;
    if (!dlg.open) { dlg.showModal(); dlg.appendChild(tip); } // ทูลทิปต้องอยู่ในหน้าต่าง (หน้าต่างอยู่ชั้นบนสุด)
    dlg.scrollTop = 0;
  };
  const onProf = (e) => {
    const t = e.target.closest('[data-pk]');
    if (!t) return;
    e.preventDefault();
    tip.style.display = 'none';
    openProfile(t.dataset.pk, t.dataset.pv);
  };
  root.addEventListener('click', onProf);
  dlg.addEventListener('click', onProf);
  dlg.addEventListener('pointermove', onMove);
  dlg.addEventListener('close', () => { tip.style.display = 'none'; document.body.appendChild(tip); });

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
    const v = s.kind === 'support' ? viewSupport(s.data, s.sel, s.raw) : s.kind === 'fatigue' ? viewFatigue(s.data, s.sel, s.raw) : viewGeneric(s.data, s.sel);
    panel.innerHTML = `<div class="bar">${v.months.length > 1 ? monthChips(v.months, s.sel) : '<span></span>'}
        <span class="upd">ข้อมูล ณ ${esc(s.updated)} <button type="button" class="reload" title="โหลดข้อมูลใหม่">↻</button><button type="button" class="print" title="พิมพ์ หรือบันทึกเป็น PDF">🖨 พิมพ์ / PDF</button></span></div>
      <h2 class="ptitle">${esc(s.title)}${s.sel ? ' · ' + monthLabel(s.sel) : ' · ทุกเดือน'}</h2>` + v.html;
    if (v.head) panel.querySelectorAll('.tbl thead tr').forEach((tr) => { tr.innerHTML = v.head.map((h) => `<th>${esc(h)}</th>`).join(''); });
    v.bind(panel);
    panel.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => { s.sel = b.dataset.m; draw(); }));
    panel.querySelector('.reload').onclick = () => load(active);
    panel.querySelector('.print').onclick = () => window.print();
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
      s.title = clean(j.title) || NAMES[kind] || s.name; // ชื่อไฟล์สเปรดชีต
      s.count = rows.length;
      s.raw = rows;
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
