/* =====================================================================
   ลูกเล่นงานวิ่ง 2 งานรวมกัน (ชั่วคราว) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
     • Bangkok Marathon 2027 (กรุงเทพมาราธอน) 9–10 ม.ค. 2570 · ฟูลปล่อยตัว 00:30 น. วันที่ 10 ม.ค. จุดรวมตัวถนนสนามไชย
       ระยะ 5 / 10 / 21.1 / 42.195 กม. · สโลแกน "Run the LEGACY of Bangkok" · bkkmarathon.com
     • Bangkok Bank Friend Run 2027 วันที่ 9 ม.ค. 2570 ระยะ 3 / 5 / 10 กม. · race.thai.run
   - แบ่งจอครึ่งเฉียง: ซ้าย = ราตรีพระนคร (Marathon ปล่อยตัวเที่ยงคืน) / ขวา = ฟ้าสดใส สีน้ำเงิน (Friend Run)
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (8–10 ม.ค.)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=run ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-run2027.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพทั้งหมดวาดเอง ไม่ใช้โลโก้หรือภาพทางการของงาน
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2027-01-08T00:00:00+07:00",   // ต่อจากธีม Spider-Man (4–7 ม.ค.)
    end:   "2027-01-11T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 8–10 ม.ค.)
    title: "BANGKOK MARATHON",
    title2: "BBL FRIEND RUN 2027",
    sub:   "9–10 ม.ค. 2570 · กรุงเทพมาราธอน ปล่อยตัวฟูล 00:30 น. วันที่ 10 ม.ค. (ถนนสนามไชย) × Bangkok Bank Friend Run วันที่ 9 ม.ค."
  };

  var forced = window.RN_FORCE === true || /[?&]festival=run\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-run2027-2570-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--rn-gold:#e6b84a;--rn-navy:#14204f;--rn-blue:#0a5cff;--rn-nsky:rgba(40,55,150,.20);--rn-bsky:rgba(20,110,255,.20)}",
    ":root[data-theme='dark']{--rn-nsky:rgba(70,90,210,.28);--rn-bsky:rgba(40,130,255,.24)}",
    "body.rn-on{padding-bottom:150px}",
    ".rn-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    /* ซ้าย = กลางคืน / ขวา = ฟ้าสดใส ตัดเฉียง */
    ".rn-night{position:absolute;inset:0;clip-path:polygon(0 0,60% 0,40% 100%,0 100%);",
    "background:radial-gradient(900px 560px at 15% 105%,rgba(230,184,74,.22),transparent 70%),radial-gradient(800px 480px at 10% -10%,var(--rn-nsky),transparent 72%)}",
    ".rn-day{position:absolute;inset:0;clip-path:polygon(60% 0,100% 0,100% 100%,40% 100%);",
    "background:radial-gradient(800px 520px at 90% -10%,var(--rn-bsky),transparent 70%),linear-gradient(to bottom,transparent 55%,rgba(10,92,255,.10))}",
    ".rn-split{position:absolute;inset:0;width:100%;height:100%}",
    ".rn-star{position:absolute;width:3px;height:3px;border-radius:50%;background:var(--rn-gold);box-shadow:0 0 6px 1px rgba(230,184,74,.7);animation:rn-tw 2.8s ease-in-out infinite alternate}",
    "@keyframes rn-tw{from{opacity:.25}to{opacity:1}}",
    ".rn-cloud{position:absolute;height:34px;border-radius:40px;background:rgba(255,255,255,.75);filter:blur(1px);animation:rn-drift linear infinite}",
    ".rn-cloud::before,.rn-cloud::after{content:'';position:absolute;background:inherit;border-radius:50%}",
    ".rn-cloud::before{width:42px;height:42px;left:18px;top:-18px}.rn-cloud::after{width:30px;height:30px;left:52px;top:-10px}",
    ":root[data-theme='dark'] .rn-cloud{background:rgba(180,210,255,.22)}",
    "@keyframes rn-drift{from{transform:translateX(-18vw)}to{transform:translateX(70vw)}}",
    /* ไฟส่องสว่างจากพระบรมมหาราชวัง (เปิดเมื่อกดปุ่ม) */
    ".rn-beam{position:absolute;bottom:0;left:9vw;width:16vw;min-width:120px;height:80vh;opacity:0;transform-origin:50% 100%;",
    "background:linear-gradient(to top,rgba(230,184,74,.45),transparent);clip-path:polygon(44% 100%,56% 100%,100% 0,0 0);transition:opacity .6s}",
    "body.rn-lit .rn-beam{opacity:1;animation:rn-sweep 3.2s ease-in-out infinite alternate}",
    ".rn-beam.b2{left:14vw;animation-delay:-1.4s}",
    "@keyframes rn-sweep{from{transform:rotate(-18deg)}to{transform:rotate(18deg)}}",
    /* ฉากล่าง */
    ".rn-ground{position:fixed;left:0;right:0;bottom:0;height:140px;pointer-events:none;z-index:3;overflow:hidden}",
    ".rn-ground svg.road{position:absolute;left:0;bottom:0;width:100%;height:46px;-webkit-mask-image:linear-gradient(to right,transparent 34%,#000 62%);mask-image:linear-gradient(to right,transparent 34%,#000 62%)}",
    ".rn-palace{position:absolute;left:3vw;bottom:0;width:190px;height:134px}",
    ".rn-palace svg{width:100%;height:100%;overflow:visible}",
    ".rn-lamp{animation:rn-tw 2.4s ease-in-out infinite alternate}",
    ".rn-lamp:nth-child(2n){animation-delay:-.9s}.rn-lamp:nth-child(3n){animation-delay:-1.6s}",
    "body.rn-lit .rn-palace svg{filter:drop-shadow(0 0 14px rgba(230,184,74,.95))}",
    ".rn-arch{position:absolute;right:7vw;bottom:10px;width:150px;height:86px}",
    ".rn-arch svg{width:100%;height:100%;overflow:visible}",
    ".rn-runner{position:absolute;left:44vw;bottom:8px;width:24px;height:36px;opacity:0;animation:rn-run 12s linear infinite}",
    "@keyframes rn-run{0%{transform:translateX(0);opacity:0}6%{opacity:1}92%{opacity:1}100%{transform:translateX(56vw);opacity:0}}",
    "body.rn-go .rn-runner{animation-duration:3.6s}",
    ".rn-runner svg{width:100%;height:100%;overflow:visible}",
    ".rn-leg1,.rn-arm2{transform-origin:15px 24px;animation:rn-sw .42s ease-in-out infinite alternate}",
    ".rn-leg2,.rn-arm1{transform-origin:15px 24px;animation:rn-sw .42s ease-in-out infinite alternate-reverse}",
    ".rn-arm1,.rn-arm2{transform-origin:15px 12px}",
    "@keyframes rn-sw{from{transform:rotate(-38deg)}to{transform:rotate(38deg)}}",
    ".rn-conf{position:fixed;top:-16px;width:8px;height:12px;z-index:2;pointer-events:none;animation:rn-fall linear 1 forwards}",
    "@keyframes rn-fall{0%{transform:translate(0,-16px) rotate(0)}100%{transform:translate(var(--cx),108vh) rotate(var(--cr))}}",
    /* แบนเนอร์ */
    ".rn-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(230,184,74,.22),transparent 45%,rgba(10,92,255,.18) 100%)}",
    ".rn-banner .rn-ico{font-size:1.6rem;line-height:1}",
    ".rn-banner .rn-txt{flex:1;min-width:180px}.rn-banner.rn-compact{margin:16px 24px 0;box-shadow:none}.rn-banner.rn-compact .rn-txt{min-width:140px}",
    ".rn-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:5px}",
    ".rn-tags b{display:inline-block;font-weight:800;font-size:.86rem;letter-spacing:.1em;line-height:1.5;padding:1px 9px}",
    ".rn-tags .t1{color:#ffe7a8;background:linear-gradient(135deg,#0d1640,#26307a);border:1px solid var(--rn-gold);box-shadow:0 0 12px rgba(230,184,74,.5)}",
    ".rn-tags .t2{color:#fff;background:linear-gradient(135deg,#0a5cff,#3b8bff);border:1px solid #0846c2;box-shadow:0 0 12px rgba(10,92,255,.45)}",
    ".rn-tags .x{font-weight:300;color:var(--muted,#7a7a75)}",
    ".rn-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".rn-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}",
    ".rn-chips i{font-style:normal;font-size:.72rem;line-height:1;padding:4px 9px;border-radius:999px;border:1px solid}",
    ".rn-chips .c1{color:#ffe7a8;background:#141a4a;border-color:rgba(230,184,74,.6)}.rn-chips .c2{color:#fff;background:#0a5cff;border-color:#0846c2}",
    ".rn-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".rn-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".rn-btn.g{border:1px solid #0846c2;background:#0a5cff;color:#fff}.rn-btn.g:hover{box-shadow:0 0 14px rgba(10,92,255,.6)}",
    ".rn-btn.l{border:1px solid var(--rn-gold);background:#0d1640;color:#ffe7a8}.rn-btn.l:hover{box-shadow:0 0 14px rgba(230,184,74,.6)}",
    ".rn-btn:hover{transform:translateY(-1px)}.rn-btn:active{transform:scale(.97)}",
    ".rn-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".rn-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".rn-msg{position:fixed;left:50%;bottom:156px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#0a5cff;color:#fff;border:1px solid #0846c2;box-shadow:0 0 16px rgba(10,92,255,.45);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".rn-msg.gold{background:#0d1640;color:#ffe7a8;border-color:var(--rn-gold);box-shadow:0 0 16px rgba(230,184,74,.45)}",
    ".rn-msg.show{opacity:1}",
    "@media(max-width:520px){.rn-banner{margin-top:-16px}.rn-palace{width:126px;height:90px}.rn-arch{width:100px;height:58px}.rn-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.rn-star,.rn-cloud,.rn-lamp,.rn-runner,.rn-leg1,.rn-leg2,.rn-arm1,.rn-arm2{animation:none}.rn-runner{opacity:1}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "rn-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- ภาพวาด (SVG) ---------------- */
  // ย่านพระบรมมหาราชวัง/สนามไชย แบบย่อ: หลังคาทรงไทย พระเจดีย์ทอง พระปรางค์
  function palaceSvg() {
    var s = '<svg viewBox="0 0 190 134" aria-hidden="true">' +
      '<g fill="#14204f"><rect x="0" y="112" width="190" height="22"/>' +
      '<path d="M4 112 L18 94 L68 94 L82 112Z"/><path d="M16 94 L30 78 L56 78 L70 94Z"/><path d="M28 78 L36 66 L50 66 L58 78Z"/>' +
      '<path d="M43 66 L43 52 M43 52 L43 46" stroke="#14204f" stroke-width="2"/>' +
      '<path d="M152 112 L156 90 L160 70 L166 50 L172 70 L176 90 L182 112Z"/></g>' +
      '<path d="M96 112 C96 96 100 84 106 76 L108 58 L114 34 L119 12 L124 34 L130 58 L132 76 C138 84 142 96 142 112Z" fill="#c99a2e"/>' +
      '<path d="M108 58 H130 M106 76 H132 M101 94 H137" stroke="#8a6410" stroke-width="1.4" fill="none"/>' +
      '<g stroke="#e6b84a" stroke-width="1.2" fill="none" opacity=".85"><path d="M6 112 L18 95 H68 L80 112 M18 95 L30 79 H56 L68 95 M30 79 L36 67 H50 L56 79"/>' +
      '<path d="M154 88 H178 M160 70 H172 M164 54 H168"/></g><g fill="#ffd54a">';
    var pts = [[36, 60], [43, 44], [119, 8], [114, 36], [124, 36], [108, 66], [130, 66], [22, 88], [62, 88], [10, 106], [76, 106], [166, 46], [158, 76], [176, 76]];
    pts.forEach(function (p) { s += '<circle class="rn-lamp" cx="' + p[0] + '" cy="' + p[1] + '" r="1.7"/>'; });
    return s + '</g></svg>';
  }

  // โค้งสตาร์ท (วาดเอง) พร้อมคำว่า START
  var ARCH_SVG =
    '<svg viewBox="0 0 150 86" aria-hidden="true">' +
    '<rect x="6" y="20" width="9" height="66" rx="3" fill="#0a5cff"/><rect x="135" y="20" width="9" height="66" rx="3" fill="#0a5cff"/>' +
    '<path d="M6 30 Q75 -14 144 30 V46 Q75 4 6 46Z" fill="#0a5cff"/><path d="M6 30 Q75 -14 144 30" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>' +
    '<text x="75" y="22" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="12" letter-spacing="3" fill="#fff">START</text>' +
    '</svg>';

  // นักวิ่ง: หัว ลำตัว แขน/ขาแกว่งสลับกัน
  function runnerSvg(col, bib) {
    return '<svg viewBox="0 0 30 44" aria-hidden="true"><g stroke="' + col + '" stroke-width="3.4" stroke-linecap="round" fill="none">' +
      '<g class="rn-leg1"><path d="M15 24 L15 40"/></g><g class="rn-leg2"><path d="M15 24 L15 40"/></g>' +
      '<path d="M15 10 L15 25"/>' +
      '<g class="rn-arm1"><path d="M15 12 L15 22" stroke-width="2.8"/></g><g class="rn-arm2"><path d="M15 12 L15 22" stroke-width="2.8"/></g></g>' +
      '<circle cx="15" cy="6" r="4.4" fill="' + col + '"/><rect x="11.5" y="12" width="7" height="6" rx="1" fill="' + bib + '"/></svg>';
  }

  function roadSvg() {
    var s = '<svg class="road" viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="0" y="12" width="1000" height="34" fill="#1d3f9e" opacity=".82"/><rect x="0" y="12" width="1000" height="3" fill="#ffffff" opacity=".7"/>';
    for (var x = 0; x < 1000; x += 54) s += '<rect x="' + x + '" y="30" width="28" height="3" fill="#fff" opacity=".8"/>';
    return s + '</svg>';
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("rn-on");

    var layer = document.createElement("div");
    layer.className = "rn-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="rn-night"></div><div class="rn-day"></div>' +
      '<svg class="rn-split" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="rnLine" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#e6b84a" stop-opacity="0"/><stop offset=".5" stop-color="#8fb4ff" stop-opacity=".9"/><stop offset="1" stop-color="#0a5cff" stop-opacity="0"/></linearGradient></defs>' +
      '<line x1="60" y1="0" x2="40" y2="100" stroke="url(#rnLine)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="rn-beam"></div><div class="rn-beam b2"></div>';
    document.body.insertBefore(layer, document.body.firstChild);

    var i;
    for (i = 0; i < 18; i++) {                                    // ดาว: ฝั่งซ้าย (กลางคืน)
      var st = document.createElement("span");
      st.className = "rn-star";
      st.style.left = (2 + Math.random() * 40) + "vw";
      st.style.top = (3 + Math.random() * 55) + "vh";
      st.style.animationDelay = (-Math.random() * 3) + "s";
      layer.appendChild(st);
    }
    [[52, 14, 70], [64, 38, 90], [76, 24, 60]].forEach(function (c, k) {   // เมฆ: ฝั่งขวา
      var cl = document.createElement("span");
      cl.className = "rn-cloud";
      cl.style.left = c[0] + "vw"; cl.style.top = c[1] + "vh"; cl.style.width = c[2] + "px";
      cl.style.animationDuration = (60 + k * 22) + "s"; cl.style.animationDelay = (-k * 18) + "s";
      layer.appendChild(cl);
    });

    var ground = document.createElement("div");
    ground.className = "rn-ground";
    ground.setAttribute("aria-hidden", "true");
    var runners = "", cols = [["#0a5cff", "#fff"], ["#ffffff", "#0a5cff"], ["#14204f", "#e6b84a"], ["#3b8bff", "#fff"], ["#e6b84a", "#14204f"], ["#0a5cff", "#e6b84a"]];
    if (!still) for (i = 0; i < 6; i++) {
      runners += '<div class="rn-runner" style="animation-delay:' + (-i * 2) + 's;bottom:' + (6 + (i % 3) * 5) + 'px;opacity:0">' + runnerSvg(cols[i][0], cols[i][1]) + '</div>';
    } else runners = '<div class="rn-runner" style="left:62vw">' + runnerSvg("#0a5cff", "#fff") + '</div><div class="rn-runner" style="left:70vw">' + runnerSvg("#14204f", "#e6b84a") + '</div>';
    ground.innerHTML = roadSvg() + '<div class="rn-palace">' + palaceSvg() + '</div><div class="rn-arch">' + ARCH_SVG + '</div>' + runners;
    document.body.appendChild(ground);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "rn-banner" + (slot ? " rn-compact" : "");
    banner.innerHTML =
      '<span class="rn-ico" aria-hidden="true">🏃</span>' +
      '<div class="rn-txt"><div class="rn-tags"><b class="t1">' + FESTIVAL.title + '</b><span class="x">×</span><b class="t2">' + FESTIVAL.title2 + '</b></div>' +
      '<small>' + FESTIVAL.sub + '</small>' +
      '<span class="rn-chips"><i class="c1">Marathon 5 · 10 · 21.1 · 42.195 กม.</i><i class="c2">Friend Run 3 · 5 · 10 กม.</i></span></div>' +
      (still ? "" : '<div class="rn-btns"><button type="button" class="rn-btn g">ปล่อยตัว 🏃</button><button type="button" class="rn-btn l">เปิดไฟพระนคร ✨</button></div>') +
      '<button type="button" class="rn-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var goLines = ["ปล่อยตัว! ขอให้ทุกคนเข้าเส้นชัยปลอดภัย 🏁", "วิ่งไปกับตำนานของกรุงเทพฯ", "ขอให้เคสวันนี้ผ่านฉลุยเหมือนวิ่ง 5 โล", "เพซนิ่ง ๆ ใจเย็น ๆ แล้วถึงเส้นชัยแน่นอน"];
    var litLines = ["พระนครยามค่ำคืน… สวยจนอยากวิ่งผ่าน", "ขอให้ไฟเขียวตลอดเส้นทางทั้งคืนนี้", "Run the LEGACY of Bangkok ✨"];
    var msg = document.createElement("div");
    msg.className = "rn-msg";
    document.body.appendChild(msg);
    var msgTimer, goTimer;
    function say(list, gold) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.className = "rn-msg show" + (gold ? " gold" : "");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    }
    function confetti() {
      var cc = ["#0a5cff", "#e6b84a", "#ffffff", "#3b8bff"];
      for (var k = 0; k < 36; k++) {
        var c = document.createElement("span");
        c.className = "rn-conf";
        c.style.left = (Math.random() * 100) + "vw";
        c.style.background = cc[k % cc.length];
        c.style.boxShadow = "0 0 0 1px rgba(0,0,0,.12)";
        c.style.setProperty("--cx", (Math.random() * 120 - 60) + "px");
        c.style.setProperty("--cr", (360 + Math.random() * 540) + "deg");
        c.style.animationDuration = (2.2 + Math.random() * 1.6) + "s";
        c.style.animationDelay = (Math.random() * .4) + "s";
        document.body.appendChild(c);
        setTimeout(function (el) { el.remove(); }.bind(null, c), 4500);
      }
    }
    var bg = banner.querySelector(".rn-btn.g"), bl = banner.querySelector(".rn-btn.l");
    if (bg) bg.addEventListener("click", function () {
      document.body.classList.add("rn-go");
      clearTimeout(goTimer); goTimer = setTimeout(function () { document.body.classList.remove("rn-go"); }, 3600);
      confetti(); say(goLines, false);
    });
    if (bl) bl.addEventListener("click", function () {
      document.body.classList.toggle("rn-lit");
      say(litLines, true);
    });

    banner.querySelector(".rn-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      [layer, ground, banner, msg, style].forEach(function (el) { el.remove(); });
      document.querySelectorAll(".rn-conf").forEach(function (el) { el.remove(); });
      document.body.classList.remove("rn-on", "rn-go", "rn-lit");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
