/* =====================================================================
   ลูกเล่นหนัง Ice Age: Boiling Point (เจาะยุคน้ำแข็ง ทะลุจุดเดือด) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - เข้าฉายในไทย 4 ก.พ. 2570 (4 FEB 2027)
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (25 ม.ค. – 4 ก.พ.)
   - ข้อความนับถอยหลังเปลี่ยนตามวัน (อีก N วัน / พรุ่งนี้ / วันนี้เข้าฉาย)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=iceage ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-iceage.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพประกอบวาดเอง (น้ำแข็งแตกเป็นร่องลาวา ภูเขาไฟ ดาวตก แมมมอธ กระรอกกับลูกโอ๊ก) ไม่ใช้ภาพทางการของหนัง
     ส่วนโลโก้โรงหนัง Major / SF เป็นของจริง
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2027-01-25T00:00:00+07:00",   // ต่อจากงานครบรอบ 90 ปี กองทัพอากาศ (22–24 ม.ค.)
    end:   "2027-02-05T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 25 ม.ค. – 4 ก.พ.)
    release: "2027-02-04T00:00:00+07:00",
    title: "ICE AGE",
    title2: "BOILING POINT",
    thai:  "เจาะยุคน้ำแข็ง ทะลุจุดเดือด"
  };

  var forced = window.IA_FORCE === true || /[?&]festival=iceage\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-iceage-2570-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // นับวันถึงวันเข้าฉาย (ตามวันเวลาไทย)
  var thaiDay = Math.floor((Date.now() + 7 * 3600 * 1000) / 86400000);
  var relDay = Math.floor((Date.parse(FESTIVAL.release) + 7 * 3600 * 1000) / 86400000);
  var left = Math.max(0, relDay - thaiDay);
  if (forced && !(now >= Date.parse(FESTIVAL.start) && now < Date.parse(FESTIVAL.end))) left = 5;
  var countText = left === 0 ? "วันนี้เข้าฉายแล้ว!" : left === 1 ? "พรุ่งนี้เข้าฉาย!" : "อีก " + left + " วันเข้าฉาย";

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--ia-ice:#7cc4ff;--ia-lava:#ff7a1a;--ia-deep:#0f3d73;--ia-cold:rgba(110,185,255,.28);--ia-coldB:rgba(180,225,255,.22);--ia-hot:rgba(255,120,40,.26)}",
    ":root[data-theme='dark']{--ia-cold:rgba(80,150,240,.26);--ia-coldB:rgba(140,200,255,.16);--ia-hot:rgba(255,110,40,.24)}",
    "body.ia-on{padding-bottom:140px}",
    ".ia-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".ia-sky{position:absolute;inset:0;background:radial-gradient(1000px 560px at 50% -12%,var(--ia-cold),transparent 72%),radial-gradient(900px 420px at 20% 112%,var(--ia-coldB),transparent 70%)}",
    ".ia-hotsky{position:absolute;inset:0;opacity:0;transition:opacity 1.2s;background:radial-gradient(1000px 560px at 50% -12%,var(--ia-hot),transparent 72%),radial-gradient(900px 420px at 80% 112%,rgba(255,90,20,.32),transparent 70%)}",
    "body.ia-boil .ia-hotsky{opacity:1}",
    /* หิมะ -> ประกายไฟเมื่อถึงจุดเดือด */
    ".ia-fall{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden}",
    ".ia-flake{position:absolute;top:-10px;border-radius:50%;background:#fff;box-shadow:0 0 5px 1px rgba(110,180,255,.8);opacity:.85;animation:ia-snow linear infinite;transition:background .8s,box-shadow .8s}",
    "body.ia-boil .ia-flake{background:#ffb347;box-shadow:0 0 7px 2px rgba(255,110,20,.85)}",
    "@keyframes ia-snow{0%{transform:translate(0,-10px)}50%{transform:translate(var(--dr),50vh)}100%{transform:translate(calc(var(--dr)*-.5),105vh)}}",
    /* ดาวตกไฟลุก */
    ".ia-meteor{position:fixed;width:110px;height:4px;border-radius:4px;transform-origin:0 50%;z-index:2;pointer-events:none;opacity:0;",
    "background:linear-gradient(to right,rgba(255,120,30,0),rgba(255,140,40,.9) 70%,#fff3c4);box-shadow:0 0 10px 2px rgba(255,120,30,.6);animation:ia-meteor linear 1 forwards}",
    "@keyframes ia-meteor{0%{opacity:0;transform:rotate(28deg) translateX(0)}12%{opacity:1}85%{opacity:1}100%{opacity:0;transform:rotate(28deg) translateX(var(--mx))}}",
    /* ฉากล่าง */
    ".ia-ground{position:fixed;left:0;right:0;bottom:0;height:130px;pointer-events:none;z-index:-1;overflow:hidden}",
    ".ia-ground svg.ice{position:absolute;left:0;bottom:0;width:100%;height:58px}",
    ".ia-crack{animation:ia-glow 2.6s ease-in-out infinite alternate}",
    "@keyframes ia-glow{from{opacity:.55}to{opacity:1}}",
    ".ia-mammoth{position:absolute;left:3vw;bottom:14px;width:138px;height:98px;animation:ia-bob 2.6s ease-in-out infinite}",
    "@keyframes ia-bob{0%,100%{transform:translateY(0) rotate(-.8deg)}50%{transform:translateY(-3px) rotate(.8deg)}}",
    ".ia-mammoth svg,.ia-volcano svg,.ia-squirrel svg{width:100%;height:100%;overflow:visible;display:block}",
    ".ia-volcano{position:absolute;right:2vw;bottom:0;width:150px;height:112px}",
    ".ia-lavaglow{animation:ia-glow 1.6s ease-in-out infinite alternate}",
    ".ia-squirrel{position:absolute;left:30vw;bottom:22px;width:34px;height:30px;animation:ia-dash 16s linear infinite}",
    "@keyframes ia-dash{0%{transform:translateX(-30vw);opacity:0}6%{opacity:1}92%{opacity:1}100%{transform:translateX(52vw);opacity:0}}",
    ".ia-squirrel svg{animation:ia-hop .36s ease-in-out infinite alternate}",
    "@keyframes ia-hop{from{transform:translateY(0)}to{transform:translateY(-6px)}}",
    ".ia-ember{position:fixed;width:6px;height:6px;border-radius:50%;background:#ffb347;box-shadow:0 0 8px 2px rgba(255,110,20,.9);z-index:4;pointer-events:none;animation:ia-erupt ease-out 1 forwards}",
    "@keyframes ia-erupt{0%{transform:translate(0,0);opacity:1}45%{transform:translate(calc(var(--ex)*.6),var(--ey));opacity:1}100%{transform:translate(var(--ex),calc(var(--ey)*-.2));opacity:0}}",
    "body.ia-shake .ia-banner{animation:ia-jig .09s linear 7}",
    "@keyframes ia-jig{0%,100%{transform:translate(0,0)}25%{transform:translate(-2px,1px)}75%{transform:translate(2px,-1px)}}",
    /* แบนเนอร์ */
    ".ia-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(110,185,255,.26),transparent 50%,rgba(255,122,26,.22) 100%)}",
    ".ia-banner .ia-ico{font-size:1.6rem;line-height:1}",
    ".ia-banner .ia-txt{flex:1;min-width:180px}.ia-banner.ia-compact{margin:16px 24px 0;box-shadow:none}.ia-banner.ia-compact .ia-txt{min-width:140px}",
    ".ia-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px}",
    ".ia-tags b{display:inline-block;font-weight:900;font-size:.9rem;letter-spacing:.1em;line-height:1.5;padding:1px 9px}",
    ".ia-tags .t1{color:#0f3d73;background:linear-gradient(135deg,#e8f5ff,#a8d8ff);border:1px solid #5da9e8;box-shadow:0 0 10px rgba(110,185,255,.7)}",
    ".ia-tags .t2{color:#fff;background:linear-gradient(135deg,#ff9a2a,#e8400c);border:1px solid #b32d00;box-shadow:0 0 10px rgba(255,100,20,.6)}",
    ".ia-th{font-weight:700;font-size:.95rem;color:var(--text,#1a1a1a)}",
    ".ia-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".ia-count{font-weight:700;color:#d8470f}",
    ".ia-cin{display:flex;align-items:center;gap:8px;margin-top:6px}",
    ".ia-cin img{display:block;height:34px;width:auto;border-radius:6px}",
    ".ia-cin .ia-major{background:#fff;padding:1px 6px;border:1px solid #d9d9d4}",
    ".ia-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".ia-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".ia-btn.v{border:1px solid #b32d00;background:linear-gradient(135deg,#ff9a2a,#e8400c);color:#fff}.ia-btn.v:hover{box-shadow:0 0 14px rgba(255,100,20,.65)}",
    ".ia-btn.h{border:1px solid #2d78c4;background:#1d5ea8;color:#fff}.ia-btn.h:hover{box-shadow:0 0 14px rgba(80,160,255,.6)}",
    ".ia-btn:hover{transform:translateY(-1px)}.ia-btn:active{transform:scale(.97)}",
    ".ia-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".ia-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".ia-msg{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:5;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#1d5ea8;color:#fff;border:1px solid #2d78c4;box-shadow:0 0 16px rgba(80,160,255,.5);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".ia-msg.hot{background:#c93a0a;border-color:#8f2400;box-shadow:0 0 16px rgba(255,100,20,.55)}",
    ".ia-msg.show{opacity:1}",
    "@media(max-width:520px){.ia-banner{margin-top:-16px}.ia-mammoth{width:96px;height:68px}.ia-volcano{width:108px;height:80px}.ia-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.ia-flake,.ia-meteor,.ia-crack,.ia-mammoth,.ia-squirrel,.ia-squirrel svg,.ia-lavaglow{animation:none}.ia-squirrel{opacity:1}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "ia-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- ภาพวาด (SVG) ---------------- */
  // แมมมอธ (วาดเอง): ขนน้ำตาล งาครีม ผมโด่ง
  var MAMMOTH_SVG =
    '<svg viewBox="0 0 140 100" aria-hidden="true">' +
    '<g fill="#6b3f1f"><rect x="30" y="64" width="13" height="30" rx="5"/><rect x="50" y="66" width="13" height="28" rx="5"/><rect x="88" y="66" width="13" height="28" rx="5"/><rect x="106" y="64" width="13" height="30" rx="5"/></g>' +
    '<g fill="#3d2410"><rect x="30" y="88" width="13" height="7" rx="3"/><rect x="50" y="88" width="13" height="7" rx="3"/><rect x="88" y="88" width="13" height="7" rx="3"/><rect x="106" y="88" width="13" height="7" rx="3"/></g>' +
    '<ellipse cx="72" cy="56" rx="50" ry="30" fill="#8a5428"/>' +
    '<path d="M24 62 Q20 76 26 84 Q32 76 34 66Z M112 66 Q116 78 122 84 Q128 76 124 62Z" fill="#6b3f1f"/>' +
    '<path d="M96 30 C100 14 116 10 126 20 C134 28 134 42 128 50 L100 54Z" fill="#8a5428"/>' +
    '<path d="M104 14 C108 4 118 2 124 10 C120 8 112 10 108 18Z" fill="#5c3416"/>' +
    '<path d="M126 44 C136 50 134 70 126 80 C124 70 124 58 120 52Z" fill="#7a4a24"/>' +
    '<path d="M110 46 C104 56 108 66 118 70" fill="none" stroke="#f6e8c8" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M122 48 C132 56 134 66 126 74" fill="none" stroke="#f6e8c8" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="114" cy="32" r="3.2" fill="#2a1608"/><circle cx="115" cy="31" r="1" fill="#fff"/>' +
    '<ellipse cx="102" cy="40" rx="6" ry="9" fill="#6b3f1f"/>' +
    '</svg>';

  // ภูเขาไฟพ่นลาวา
  var VOLCANO_SVG =
    '<svg viewBox="0 0 150 112" aria-hidden="true">' +
    '<defs><linearGradient id="iaLava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#ff8a1a"/><stop offset="1" stop-color="#d93a0a"/></linearGradient></defs>' +
    '<path d="M4 112 L52 34 Q60 22 75 22 Q90 22 98 34 L146 112Z" fill="#3b4660"/>' +
    '<path d="M52 34 Q60 22 75 22 Q90 22 98 34 L92 40 Q75 30 58 40Z" fill="#6a768f"/>' +
    '<path class="ia-lavaglow" d="M64 36 Q75 44 86 36 L84 46 Q80 70 84 112 L66 112 Q72 80 66 52Z" fill="url(#iaLava)"/>' +
    '<path class="ia-lavaglow" d="M100 60 Q108 80 104 112 L116 112 Q114 84 106 60Z" fill="url(#iaLava)" opacity=".85"/>' +
    '<g class="ia-lavaglow"><circle cx="75" cy="18" r="9" fill="#ffd36a" opacity=".9"/><circle cx="64" cy="12" r="4" fill="#ff9a2a"/><circle cx="88" cy="10" r="3.4" fill="#ff7a1a"/></g>' +
    '</svg>';

  // กระรอกวิ่งไล่ลูกโอ๊ก (วาดเองแบบย่อ)
  var SQUIRREL_SVG =
    '<svg viewBox="0 0 34 30" aria-hidden="true">' +
    '<path d="M8 22 C-2 20 -2 4 8 2 C4 8 6 14 12 18Z" fill="#a8723c"/>' +
    '<ellipse cx="16" cy="20" rx="8" ry="5.5" fill="#b8814a"/><circle cx="23" cy="14" r="5.2" fill="#b8814a"/>' +
    '<path d="M21 10 L20 5 L25 9Z" fill="#8a5a2e"/><circle cx="25" cy="13" r="1.4" fill="#2a1608"/><circle cx="25.4" cy="12.6" r=".5" fill="#fff"/>' +
    '<ellipse cx="30" cy="22" rx="2.4" ry="3" fill="#7a4a1c"/><path d="M28.6 19.4 H31.4 L30 18Z" fill="#a8723c"/>' +
    '</svg>';

  function iceSvg() {
    var s = '<svg class="ice" viewBox="0 0 1000 58" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 58 V24 L70 18 L140 26 L230 16 L330 24 L430 14 L540 24 L650 16 L760 26 L860 16 L1000 22 V58Z" fill="#dff1ff" opacity=".72"/>' +
      '<path d="M0 58 V38 L120 34 L260 42 L420 32 L600 42 L780 34 L1000 40 V58Z" fill="#7cc4ff" opacity=".5"/>' +
      '<g class="ia-crack" fill="none" stroke="#ff7a1a" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M150 58 L162 44 L156 36 L176 26 L170 18" stroke-width="3"/><path d="M162 44 L186 42 L196 50" stroke-width="2"/>' +
      '<path d="M440 58 L430 46 L450 38 L440 28 L462 20" stroke-width="3"/><path d="M450 38 L476 40" stroke-width="2"/>' +
      '<path d="M720 58 L732 48 L722 38 L744 30 L738 20" stroke-width="3"/><path d="M732 48 L760 50 L772 44" stroke-width="2"/></g>' +
      '<g class="ia-crack" fill="none" stroke="#ffd36a" stroke-linecap="round" opacity=".8">' +
      '<path d="M150 58 L162 44 L156 36 L176 26 L170 18" stroke-width="1"/><path d="M440 58 L430 46 L450 38 L440 28 L462 20" stroke-width="1"/><path d="M720 58 L732 48 L722 38 L744 30 L738 20" stroke-width="1"/></g>' +
      '</svg>';
    return s;
  }

  /* ---------------- เอฟเฟกต์ ---------------- */
  var meteorCount = 0;
  function meteor() {
    if (document.hidden || meteorCount > 7) return;
    meteorCount++;
    var m = document.createElement("span");
    m.className = "ia-meteor";
    m.style.left = (Math.random() * 60 - 5) + "vw";
    m.style.top = (Math.random() * 22 - 4) + "vh";
    m.style.setProperty("--mx", (60 + Math.random() * 50) + "vw");
    var dur = 1.4 + Math.random() * 1.1;
    m.style.animationDuration = dur + "s";
    document.body.appendChild(m);
    setTimeout(function () { m.remove(); meteorCount--; }, dur * 1000 + 100);
  }

  function erupt() {
    var W = window.innerWidth, H = window.innerHeight;
    var ox = W - Math.max(W * 0.02, 12) - 75, oy = H - 100;   // ปากปล่องภูเขาไฟ
    for (var i = 0; i < 30; i++) {
      var e = document.createElement("span");
      e.className = "ia-ember";
      e.style.left = (ox + (Math.random() * 20 - 10)) + "px";
      e.style.top = oy + "px";
      e.style.setProperty("--ex", (Math.random() * -260 - 20) + "px");
      e.style.setProperty("--ey", (-(120 + Math.random() * 260)) + "px");
      e.style.width = e.style.height = (4 + Math.random() * 6) + "px";
      e.style.animationDuration = (1.4 + Math.random() * 1) + "s";
      document.body.appendChild(e);
      setTimeout(function (el) { el.remove(); }.bind(null, e), 2600);
    }
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("ia-on");

    var layer = document.createElement("div");
    layer.className = "ia-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="ia-sky"></div><div class="ia-hotsky"></div>';
    document.body.insertBefore(layer, document.body.firstChild);

    var fall = document.createElement("div");
    fall.className = "ia-fall";
    fall.setAttribute("aria-hidden", "true");
    if (!still) for (var i = 0; i < 30; i++) {
      var f = document.createElement("span");
      f.className = "ia-flake";
      var sz = 2 + Math.random() * 4;
      f.style.width = f.style.height = sz + "px";
      f.style.left = (Math.random() * 100) + "vw";
      f.style.setProperty("--dr", (Math.random() * 60 - 30) + "px");
      f.style.animationDuration = (9 + Math.random() * 9) + "s";
      f.style.animationDelay = (-Math.random() * 18) + "s";
      fall.appendChild(f);
    }
    document.body.appendChild(fall);

    var ground = document.createElement("div");
    ground.className = "ia-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = iceSvg() + '<div class="ia-volcano">' + VOLCANO_SVG + '</div>' +
      '<div class="ia-mammoth">' + MAMMOTH_SVG + '</div><div class="ia-squirrel">' + SQUIRREL_SVG + '</div>';
    document.body.appendChild(ground);

    var meteorTimer;
    if (!still) meteorTimer = setInterval(meteor, 3800);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "ia-banner" + (slot ? " ia-compact" : "");
    banner.innerHTML =
      '<span class="ia-ico" aria-hidden="true">🧊</span>' +
      '<div class="ia-txt"><div class="ia-tags"><b class="t1">' + FESTIVAL.title + '</b><b class="t2">' + FESTIVAL.title2 + '</b><span class="ia-th">' + FESTIVAL.thai + '</span></div>' +
      '<small>4 กุมภาพันธ์ 2570 ในโรงภาพยนตร์ · <span class="ia-count">' + countText + '</span></small>' +
      '<span class="ia-cin"><img class="ia-major" src="./icons/logo-major.png" alt="Major Cineplex"><img class="ia-sf" src="./icons/logo-sf.png" alt="SF Cinema"></span></div>' +
      (still ? "" : '<div class="ia-btns"><button type="button" class="ia-btn v">ภูเขาไฟระเบิด 🌋</button><button type="button" class="ia-btn h">ถึงจุดเดือด 🔥</button></div>') +
      '<button type="button" class="ia-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var volLines = ["ภูเขาไฟระเบิด! ขอให้เคสวันนี้ไม่ระเบิดตาม", "ลูกโอ๊กหลุดมือไปอีกแล้ว 🌰", "ขอให้ทุกอย่างผ่านไปแบบยุคน้ำแข็ง ค่อย ๆ ไม่รีบ", "4 กุมภาพันธ์ เจอกันในโรง"];
    var hotLines = ["น้ำแข็งละลายแล้ว! ขอให้ใจยังเย็นเหมือนเดิม", "ร้อนแค่ไหนก็ขอให้ระบบไม่ล่ม", "ถึงจุดเดือด… ขอให้ปิดเคสทันก่อนละลาย"];
    var msg = document.createElement("div");
    msg.className = "ia-msg";
    document.body.appendChild(msg);
    var msgTimer, boilTimer, shakeTimer;
    function say(list, hot) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.className = "ia-msg show" + (hot ? " hot" : "");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    }
    var bv = banner.querySelector(".ia-btn.v"), bh = banner.querySelector(".ia-btn.h");
    if (bv) bv.addEventListener("click", function () {
      erupt(); for (var k = 0; k < 6; k++) setTimeout(meteor, k * 180);
      document.body.classList.remove("ia-shake"); void document.body.offsetWidth; document.body.classList.add("ia-shake");
      clearTimeout(shakeTimer); shakeTimer = setTimeout(function () { document.body.classList.remove("ia-shake"); }, 800);
      say(volLines, true);
    });
    if (bh) bh.addEventListener("click", function () {
      document.body.classList.add("ia-boil");
      clearTimeout(boilTimer); boilTimer = setTimeout(function () { document.body.classList.remove("ia-boil"); }, 7000);
      say(hotLines, true);
    });

    banner.querySelector(".ia-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      clearInterval(meteorTimer); clearTimeout(boilTimer); clearTimeout(shakeTimer);
      [layer, fall, ground, banner, msg, style].forEach(function (el) { el.remove(); });
      document.querySelectorAll(".ia-meteor,.ia-ember").forEach(function (el) { el.remove(); });
      document.body.classList.remove("ia-on", "ia-boil", "ia-shake");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
