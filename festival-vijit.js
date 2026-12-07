/* =====================================================================
   ลูกเล่นงาน "วิจิตรเจ้าพระยา 2569" (Vijit Chao Phraya 2026) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - ธีมค่ำคืนริมแม่น้ำเจ้าพระยา: พระปรางค์วัดอรุณฯ สะพานพระพุทธยอดฟ้า (สะพานพุทธ) โดรนแปรขบวน พลุ
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (18–19 ธ.ค. หลังงานจริงปิดแล้ว จึงเป็นข้อความย้อนรอย)
     ช่วงนี้ธีมคริสต์มาสจะหยุดแสดงชั่วคราว (ดู SKIP ใน festival-christmas.js)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=vijit ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-vijit.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพทั้งหมดวาดเอง (ลายเส้นแบบย่อ) ไม่ใช้โลโก้หรือภาพทางการของงาน
   - ข้อมูลงาน: 13 พ.ย.–13 ธ.ค. 2569 ฟรี · โดรน 800 ลำ วัดอรุณฯ 19.50 น. (9, 11 ธ.ค.) · พลุสะพานพระพุทธยอดฟ้า 20.45 น. (5, 6, 12, 13 ธ.ค.)
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2026-12-18T00:00:00+07:00",   // ต่อจากธีม Doomsday × Dune (13–17 ธ.ค.)
    end:   "2026-12-20T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 18–19 ธ.ค.) ต่อด้วยธีม Bangsaen21 (20 ธ.ค.)
    title: "VIJIT CHAO PHRAYA 2026",
    thai:  "วิจิตรเจ้าพระยา",
    sub:   "ย้อนรอยแสงแห่งจินตนาการ · งานจัด 13 พ.ย.–13 ธ.ค. 2569 ริมแม่น้ำเจ้าพระยา"
  };

  var forced = window.VJ_FORCE === true || /[?&]festival=vijit\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-vijit-2569-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--vj-gold:#f2c35b;--vj-pink:#ff7ac8;--vj-night:#0c1236;--vj-glow:rgba(242,195,91,.6);--vj-sky:rgba(40,55,140,.20);--vj-warm:rgba(255,180,90,.20)}",
    ":root[data-theme='dark']{--vj-sky:rgba(70,90,200,.26);--vj-warm:rgba(255,170,80,.16)}",
    "body.vj-on{padding-bottom:150px}",
    ".vj-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".vj-sky{position:absolute;inset:0;background:radial-gradient(1100px 600px at 50% -15%,var(--vj-sky),transparent 72%),radial-gradient(900px 420px at 50% 112%,var(--vj-warm),transparent 70%)}",
    ".vj-fx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}",
    /* ฉากล่าง: แม่น้ำ + สะพาน + พระปรางค์ */
    ".vj-ground{position:fixed;left:0;right:0;bottom:0;height:150px;pointer-events:none;z-index:3;overflow:hidden}",
    ".vj-ground svg.river{position:absolute;left:0;bottom:0;width:100%;height:78px}",
    ".vj-arun{position:absolute;left:4vw;bottom:24px;width:104px;height:130px}",
    ".vj-arun svg{width:100%;height:100%;overflow:visible}",
    ".vj-lit{animation:vj-tw 2.4s ease-in-out infinite alternate}",
    ".vj-lit:nth-child(2n){animation-delay:-.8s}.vj-lit:nth-child(3n){animation-delay:-1.5s}",
    "@keyframes vj-tw{from{opacity:.35}to{opacity:1}}",
    ".vj-shimmer{animation:vj-sh 3.6s ease-in-out infinite alternate}",
    ".vj-shimmer:nth-child(2n){animation-delay:-1.4s}",
    "@keyframes vj-sh{from{transform:translateX(-14px);opacity:.25}to{transform:translateX(14px);opacity:.8}}",
    /* แบนเนอร์ */
    ".vj-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(40,55,140,.16),transparent 50%,rgba(242,195,91,.22) 100%)}",
    ".vj-banner .vj-ico{font-size:1.6rem;line-height:1}",
    ".vj-banner .vj-txt{flex:1;min-width:180px}.vj-banner.vj-compact{margin:16px 24px 0;box-shadow:none}.vj-banner.vj-compact .vj-txt{min-width:140px}",
    ".vj-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:5px}",
    ".vj-tags b{display:inline-block;font-weight:800;font-size:.88rem;letter-spacing:.12em;line-height:1.5;padding:1px 9px;color:#ffe7a8;",
    "background:linear-gradient(135deg,#0c1236,#2a2f7a);border:1px solid var(--vj-gold);box-shadow:0 0 12px var(--vj-glow)}",
    ".vj-tags .th{font-weight:700;color:var(--text,#1a1a1a);font-size:.95rem}",
    ".vj-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".vj-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}",
    ".vj-chips i{font-style:normal;font-size:.72rem;line-height:1;padding:4px 9px;border-radius:999px;color:#ffe7a8;background:#141a4a;border:1px solid rgba(242,195,91,.55)}",
    ".vj-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".vj-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s;",
    "border:1px solid var(--vj-gold);background:#0c1236;color:#ffe7a8}",
    ".vj-btn:hover{transform:translateY(-1px);box-shadow:0 0 14px var(--vj-glow)}.vj-btn:active{transform:scale(.97)}",
    ".vj-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".vj-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".vj-msg{position:fixed;left:50%;bottom:156px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#0c1236;color:#ffe7a8;border:1px solid var(--vj-gold);box-shadow:0 0 16px var(--vj-glow);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".vj-msg.show{opacity:1}",
    "@media(max-width:520px){.vj-banner{margin-top:-16px}.vj-arun{width:78px;height:98px}.vj-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.vj-fx{display:none}.vj-lit,.vj-shimmer{animation:none}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "vj-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- ภาพวาด (SVG) ---------------- */
  // พระปรางค์วัดอรุณฯ แบบย่อ: ปรางค์ประธาน + ปรางค์บริวาร + ฐาน
  var ARUN_SVG =
    '<svg viewBox="0 0 120 150" aria-hidden="true">' +
    '<g fill="#0c1236" opacity=".92">' +
    '<path d="M44 78 L50 42 L56 20 L60 0 L64 20 L70 42 L76 78Z"/>' +
    '<path d="M32 100 L40 78 L80 78 L88 100Z"/>' +
    '<path d="M20 128 L28 100 L92 100 L100 128Z"/>' +
    '<rect x="8" y="126" width="104" height="10" rx="2"/>' +
    '<path d="M6 126 L10 100 L14 84 L18 100 L22 126Z"/>' +
    '<path d="M98 126 L102 100 L106 84 L110 100 L114 126Z"/>' +
    '<path d="M24 126 L27 108 L30 98 L33 108 L36 126Z"/>' +
    '<path d="M84 126 L87 108 L90 98 L93 108 L96 126Z"/>' +
    '</g>' +
    '<g stroke="#f2c35b" stroke-width="1.1" opacity=".75" fill="none">' +
    '<path d="M46 66 H74 M48 54 H72 M51 42 H69 M54 30 H66 M36 90 H84 M26 114 H94"/>' +
    '</g>' +
    '<g fill="#f2c35b">' +
    '<circle class="vj-lit" cx="60" cy="6" r="1.8"/><circle class="vj-lit" cx="55" cy="30" r="1.4"/><circle class="vj-lit" cx="65" cy="30" r="1.4"/>' +
    '<circle class="vj-lit" cx="50" cy="54" r="1.4"/><circle class="vj-lit" cx="70" cy="54" r="1.4"/><circle class="vj-lit" cx="44" cy="72" r="1.4"/><circle class="vj-lit" cx="76" cy="72" r="1.4"/>' +
    '<circle class="vj-lit" cx="38" cy="90" r="1.4"/><circle class="vj-lit" cx="82" cy="90" r="1.4"/><circle class="vj-lit" cx="14" cy="90" r="1.2"/><circle class="vj-lit" cx="106" cy="90" r="1.2"/>' +
    '<circle class="vj-lit" cx="30" cy="112" r="1.4"/><circle class="vj-lit" cx="90" cy="112" r="1.4"/>' +
    '</g></svg>';

  // แม่น้ำ + สะพานโค้งสองช่วง (สะพานพุทธ แบบย่อ) + แสงไฟส่องน้ำ
  function riverSvg() {
    var s = '<svg class="river" viewBox="0 0 1000 78" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="vjRiver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2260"/><stop offset="1" stop-color="#0a0f30"/></linearGradient></defs>' +
      '<path d="M0 78 V50 C150 44 300 54 450 48 C600 42 800 54 1000 46 V78Z" fill="url(#vjRiver)" opacity=".92"/>';
    // สะพาน: พื้นสะพาน + โค้ง + เสาแขวน
    s += '<g stroke="#0c1236" fill="none" stroke-width="3" opacity=".95">' +
      '<path d="M520 46 H1000"/>' +
      '<path d="M540 46 Q650 -2 760 46"/><path d="M760 46 Q870 -2 980 46"/>' +
      '</g><g stroke="#f2c35b" stroke-width="1" opacity=".6">';
    [[540, 760], [760, 980]].forEach(function (sp) {
      for (var x = sp[0] + 16; x < sp[1]; x += 16) {
        var t = (x - sp[0]) / (sp[1] - sp[0]);
        var y = 46 - 4 * 46 * t * (1 - t) * 0.5 * 1.04;       // ความสูงโค้ง ~ จุดสูงสุดที่ y≈23
        s += '<line x1="' + x + '" y1="' + (46 - (46 - y)) + '" x2="' + x + '" y2="46"/>';
      }
    });
    s += '</g><g fill="#0c1236" opacity=".95"><rect x="598" y="46" width="6" height="24"/><rect x="760" y="46" width="7" height="28"/><rect x="916" y="46" width="6" height="24"/></g>';
    // แสงไฟบนสะพานสะท้อนผิวน้ำ
    s += '<g fill="#f2c35b">';
    for (var i = 0; i < 20; i++) s += '<circle class="vj-lit" cx="' + (545 + i * 22) + '" cy="44" r="1.6"/>';
    s += '</g><g stroke="#f2c35b" stroke-width="2" stroke-linecap="round" opacity=".5">';
    for (var k = 0; k < 9; k++) s += '<line class="vj-shimmer" x1="' + (560 + k * 48) + '" y1="' + (58 + (k % 3) * 6) + '" x2="' + (584 + k * 48) + '" y2="' + (58 + (k % 3) * 6) + '"/>';
    s += '</g></svg>';
    return s;
  }

  /* ---------------- แคนวาส: โดรนแปรขบวน + พลุ ---------------- */
  var cv, ctx, W, H, dpr = 1, raf = 0, parts = [], drones = [], form = 0, formTimer = 0, burstTimer = 0, lastT = 0;
  var COLORS = ["#f2c35b", "#ff7ac8", "#6fd0ff", "#ff9a4d", "#b58cff", "#7dffb0"];

  function lineSample(pts, n) {
    var seg = [], tot = 0, i;
    for (i = 0; i < pts.length - 1; i++) { var l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); tot += l; }
    var out = [];
    for (var k = 0; k < n; k++) {
      var d = (k / n) * tot, j = 0;
      while (j < seg.length - 1 && d > seg[j]) { d -= seg[j]; j++; }
      var t = seg[j] ? d / seg[j] : 0;
      out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]);
    }
    return out;
  }

  var FORMS = [
    function (n) {   // พระปรางค์
      var half = [[0, -1], [0.22, -0.3], [0.15, -0.3], [0.38, 0.4], [0.28, 0.4], [0.6, 1], [-0.6, 1], [-0.28, 0.4], [-0.38, 0.4], [-0.15, -0.3], [-0.22, -0.3], [0, -1]];
      return lineSample(half, n);
    },
    function (n) {   // หัวใจ
      var o = [];
      for (var i = 0; i < n; i++) {
        var t = (i / n) * Math.PI * 2;
        o.push([16 * Math.pow(Math.sin(t), 3) / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]);
      }
      return o;
    },
    function (n) {   // คลื่นน้ำสองเส้น
      var o = [];
      for (var i = 0; i < n; i++) {
        var u = (i % (n / 2)) / (n / 2) * 2 - 1, row = i < n / 2 ? -0.35 : 0.35;
        o.push([u, row + 0.28 * Math.sin(u * 5 + (row > 0 ? 1.6 : 0))]);
      }
      return o;
    },
    function (n) {   // ดาว 5 แฉก
      var pts = [];
      for (var i = 0; i <= 5; i++) { var a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; pts.push([Math.cos(a), Math.sin(a)]); }
      return lineSample(pts, n);
    }
  ];

  function setForm(k) {
    form = k % FORMS.length;
    var n = drones.length, pts = FORMS[form](n);
    var cx = W * 0.5, cy = Math.max(120, H * 0.27), rw = Math.min(W * 0.2, 250), rh = Math.min(H * 0.16, 125);
    for (var i = 0; i < n; i++) { drones[i].tx = cx + pts[i][0] * rw; drones[i].ty = cy + pts[i][1] * rh; }
  }

  function burst(x, y, big) {
    var c = COLORS[Math.floor(Math.random() * COLORS.length)], c2 = COLORS[Math.floor(Math.random() * COLORS.length)];
    var n = big ? 90 : 56, p = big ? 6.2 : 4.6;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.2, v = p * (0.45 + Math.random() * 0.55);
      parts.push({ x: x, y: y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 60 + Math.random() * 30, c: i % 3 ? c : c2 });
    }
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(2, (t - lastT) / 16.7 || 1); lastT = t;
    ctx.clearRect(0, 0, W, H);
    var i, p;
    // พลุ
    for (i = parts.length - 1; i >= 0; i--) {
      p = parts[i];
      p.px = p.x; p.py = p.y;
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.07 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life += dt;
      if (p.life > p.max) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - p.life / p.max;
      ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // โดรน
    var tw = t / 400;
    for (i = 0; i < drones.length; i++) {
      var d = drones[i];
      d.x += (d.tx - d.x) * 0.04 * dt; d.y += (d.ty - d.y) * 0.04 * dt;
      ctx.fillStyle = "rgba(10,16,54,.55)";
      ctx.beginPath(); ctx.arc(d.x, d.y, 4.2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "#ffe7a8"; ctx.shadowColor = "#f2c35b"; ctx.shadowBlur = 10;
      ctx.globalAlpha = 0.72 + 0.28 * Math.sin(tw + d.ph);
      ctx.beginPath(); ctx.arc(d.x, d.y, 2.3, 0, 6.2832); ctx.fill();
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (drones.length) setForm(form);
  }

  function startFx() {
    cv = document.createElement("canvas");
    cv.className = "vj-fx";
    cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    ctx = cv.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
    var n = W < 520 ? 34 : 54;
    for (var i = 0; i < n; i++) drones.push({ x: W * 0.5 + (Math.random() - 0.5) * W * 0.3, y: H + Math.random() * 60, tx: 0, ty: 0, ph: Math.random() * 6.28 });
    setForm(0);
    formTimer = setInterval(function () { setForm(form + 1); }, 5200);
    burstTimer = setInterval(function () { if (!document.hidden) burst(W * (0.12 + Math.random() * 0.76), H * (0.1 + Math.random() * 0.3), false); }, 2600);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
    });
    raf = requestAnimationFrame(frame);
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("vj-on");

    var layer = document.createElement("div");
    layer.className = "vj-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="vj-sky"></div>';
    document.body.insertBefore(layer, document.body.firstChild);

    var ground = document.createElement("div");
    ground.className = "vj-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = riverSvg() + '<div class="vj-arun">' + ARUN_SVG + '</div>';
    document.body.appendChild(ground);

    if (!still) startFx();

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "vj-banner" + (slot ? " vj-compact" : "");
    banner.innerHTML =
      '<span class="vj-ico" aria-hidden="true">🎆</span>' +
      '<div class="vj-txt"><div class="vj-tags"><b>' + FESTIVAL.title + '</b><span class="th">' + FESTIVAL.thai + '</span></div>' +
      '<small>' + FESTIVAL.sub + '</small>' +
      '<span class="vj-chips"><i>🛸 โดรน 800 ลำ วัดอรุณฯ</i><i>🎇 พลุ สะพานพระพุทธยอดฟ้า</i></span></div>' +
      (still ? "" : '<div class="vj-btns"><button type="button" class="vj-btn f">ยิงพลุ 🎆</button><button type="button" class="vj-btn d">แปรขบวนโดรน 🛸</button></div>') +
      '<button type="button" class="vj-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var fireLines = ["ขอให้เคสวันนี้พุ่งขึ้นฟ้าแล้วปิดสวย", "พลุขึ้นแล้ว… ขอให้ระบบไม่ล่มสักวัน", "ขอให้วันนี้ไม่มีเคสค้าง", "สวยจนลืมงานไปแป๊บนึง"];
    var droneLines = ["โดรน 800 ลำยังเรียงได้ ขอให้รถทุกคันถึงปลายทางตรงเวลา", "ขอให้ข้อมูลเรียงสวยเหมือนโดรนบนฟ้า", "แสงแห่งจินตนาการ… และ Dashboard ที่ไม่ค้าง"];
    var msg = document.createElement("div");
    msg.className = "vj-msg";
    document.body.appendChild(msg);
    var msgTimer;
    function say(list) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.classList.add("show");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    }
    var bf = banner.querySelector(".vj-btn.f"), bd = banner.querySelector(".vj-btn.d");
    if (bf) bf.addEventListener("click", function () {
      burst(W * 0.5, H * 0.22, true);
      setTimeout(function () { burst(W * 0.25, H * 0.18, true); }, 260);
      setTimeout(function () { burst(W * 0.75, H * 0.2, true); }, 520);
      say(fireLines);
    });
    if (bd) bd.addEventListener("click", function () { setForm(form + 1); say(droneLines); });

    banner.querySelector(".vj-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      clearInterval(formTimer); clearInterval(burstTimer); cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      [layer, ground, cv, banner, msg, style].forEach(function (el) { if (el) el.remove(); });
      document.body.classList.remove("vj-on");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
