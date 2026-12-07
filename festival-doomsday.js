/* =====================================================================
   ลูกเล่นหนัง Avengers: Doomsday × Dune: Part Three (ชั่วคราว) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - แบ่งจอครึ่งเฉียง: ซ้าย = หมอกเขียวของ Doomsday / ขวา = ทะเลทรายสีทองของ Dune
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (13–17 ธ.ค.)
     ช่วงนี้ธีมคริสต์มาสจะหยุดแสดงชั่วคราว (ดู SKIP ใน festival-christmas.js)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=doomsday ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-doomsday.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพประกอบวาดเอง (หมอก ประกายพลัง เนินทราย พระอาทิตย์ ร่างสวมผ้าคลุม) ส่วนโลโก้โรงหนังเป็นของจริง
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2026-12-13T00:00:00+07:00",
    end:   "2026-12-18T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 13–17 ธ.ค.) แล้วคริสต์มาสกลับมาแสดงต่อ
    title: "DOOMSDAY",
    title2: "DUNE: PART THREE",
    sub:   "17 ธันวาคม ในโรงภาพยนตร์ · อเวนเจอร์ส: ดูมส์เดย์ × ดูน ภาคสาม"
  };

  var forced = window.DD_FORCE === true || /[?&]festival=doomsday\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-doomsday-2569-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--dd-g2:#4dff88;--dd-glow:rgba(60,255,130,.55);--dd-mist:rgba(40,150,80,.22);--dd-mist2:rgba(20,90,50,.16);",
    "--du-gold:#f0a63a;--du-sun:#ffd98a;--du-sand:rgba(255,185,80,.34);--du-sand2:rgba(255,215,140,.22)}",
    ":root[data-theme='dark']{--dd-mist:rgba(60,190,110,.22);--dd-mist2:rgba(30,120,70,.22);--du-sand:rgba(235,150,50,.30);--du-sand2:rgba(255,190,100,.16)}",
    "body.dd-on{padding-bottom:150px}",
    ".dd-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    /* ซ้าย = เขียว / ขวา = ทอง ตัดเฉียง */
    ".dd-sky{position:absolute;inset:0;clip-path:polygon(0 0,60% 0,40% 100%,0 100%);",
    "background:radial-gradient(900px 520px at 20% 110%,var(--dd-mist),transparent 70%),radial-gradient(600px 380px at 5% -10%,var(--dd-mist2),transparent 70%)}",
    ".dd-sand{position:absolute;inset:0;clip-path:polygon(60% 0,100% 0,100% 100%,40% 100%);",
    "background:radial-gradient(520px 520px at 82% 100%,var(--du-sand),transparent 70%),linear-gradient(to bottom,transparent 40%,var(--du-sand2))}",
    ".dd-split{position:absolute;inset:0;width:100%;height:100%}",
    /* หมอกเขียว (ซ้าย) */
    ".dd-fog{position:absolute;bottom:-10vh;left:-10vw;width:55vw;height:50vh;border-radius:50%;filter:blur(46px);opacity:.9;",
    "background:radial-gradient(closest-side,var(--dd-mist),transparent);animation:dd-drift ease-in-out infinite alternate}",
    "@keyframes dd-drift{from{transform:translateX(-6vw)}to{transform:translateX(14vw)}}",
    ".dd-ember{position:absolute;bottom:-20px;width:5px;height:5px;border-radius:50%;background:var(--dd-g2);opacity:0;",
    "box-shadow:0 0 8px 2px var(--dd-glow);animation:dd-rise linear infinite}",
    "@keyframes dd-rise{0%{transform:translate(0,0);opacity:0}10%{opacity:.9}60%{transform:translate(var(--sway),-60vh)}100%{transform:translate(calc(var(--sway)*-1),-108vh);opacity:0}}",
    /* เม็ดทรายพัด (ขวา) */
    ".dd-grain{position:absolute;width:3px;height:3px;border-radius:50%;background:var(--du-gold);opacity:0;animation:dd-blow linear infinite}",
    "@keyframes dd-blow{0%{transform:translate(-8vw,0);opacity:0}15%{opacity:.8}85%{opacity:.6}100%{transform:translate(34vw,var(--dy));opacity:0}}",
    /* ฟ้าแลบเขียวฝั่งซ้าย */
    ".dd-flash{position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(600px 500px at 22% 70%,rgba(80,255,140,.30),transparent 70%);opacity:0;animation:dd-bolt 9s infinite}",
    "@keyframes dd-bolt{0%,88%,92%,100%{opacity:0}89%{opacity:.9}90%{opacity:.15}91%{opacity:.7}}",
    "body.dd-surge .dd-flash{animation:dd-surge 1.2s ease-out 1}",
    "@keyframes dd-surge{0%{opacity:1}100%{opacity:0}}",
    /* พายุทรายพัดผ่านจอ */
    ".dd-storm{position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;",
    "background:repeating-linear-gradient(100deg,rgba(240,166,58,0) 0 40px,rgba(240,166,58,.22) 60px,rgba(255,217,138,.3) 90px,rgba(240,166,58,0) 130px)}",
    "body.dd-sandstorm .dd-storm{animation:dd-sweep 2.2s ease-in-out 1}",
    "@keyframes dd-sweep{0%{opacity:0;transform:translateX(-30vw)}25%{opacity:1}75%{opacity:1}100%{opacity:0;transform:translateX(30vw)}}",
    /* ฉากล่าง */
    ".dd-ground{position:fixed;left:0;right:0;bottom:0;height:150px;pointer-events:none;z-index:3;overflow:hidden}",
    ".dd-ground svg.mist,.dd-ground svg.dunes{position:absolute;bottom:0;height:64px}",
    /* สองชั้นเต็มความกว้าง แล้วไล่เฟดซ้อนกันกลางจอ ให้หมอกเขียวค่อย ๆ กลายเป็นเนินทราย */
    ".dd-ground svg.mist{left:0;width:100%;-webkit-mask-image:linear-gradient(to right,#000 28%,transparent 64%);mask-image:linear-gradient(to right,#000 28%,transparent 64%)}",
    ".dd-ground svg.dunes{left:0;width:100%;-webkit-mask-image:linear-gradient(to right,transparent 32%,#000 68%);mask-image:linear-gradient(to right,transparent 32%,#000 68%)}",
    ".dd-sun{position:absolute;right:15vw;bottom:-46px;width:116px;height:116px;border-radius:50%;",
    "background:radial-gradient(circle,#fff6d6 0 45%,var(--du-sun) 70%,rgba(255,200,100,0) 100%);box-shadow:0 0 50px 18px rgba(255,190,90,.45);animation:du-pulse 5s ease-in-out infinite alternate}",
    "@keyframes du-pulse{from{transform:scale(.96)}to{transform:scale(1.06)}}",
    ".dd-doom{position:absolute;left:3vw;bottom:0;width:112px;height:140px}",
    ".dd-doom svg{width:100%;height:100%;overflow:visible}",
    ".dd-doom .eye{animation:dd-eye 3.2s ease-in-out infinite}",
    ".dd-doom .orb{animation:dd-orb 1.8s ease-in-out infinite alternate;transform-origin:92px 94px}",
    "@keyframes dd-eye{0%,100%{opacity:.85}50%{opacity:1}}",
    "@keyframes dd-orb{from{transform:scale(.8);opacity:.7}to{transform:scale(1.25);opacity:1}}",
    "body.dd-surge .dd-doom .orb{transform:scale(2.2);opacity:1}",
    ".dd-walker{position:absolute;right:5vw;bottom:8px;width:70px;height:116px}",
    ".dd-walker svg{width:100%;height:100%;overflow:visible}",
    ".dd-walker .scarf{transform-origin:46px 36px;animation:du-flutter 1.6s ease-in-out infinite alternate}",
    "@keyframes du-flutter{from{transform:skewY(-4deg) scaleX(.94)}to{transform:skewY(5deg) scaleX(1.08)}}",
    "body.dd-sandstorm .dd-walker .scarf{animation-duration:.35s}",
    /* แบนเนอร์ */
    ".dd-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(31,157,77,.18),transparent 45%,rgba(240,166,58,.2) 100%)}",
    ".dd-banner .dd-ico{font-size:1.6rem;line-height:1}",
    ".dd-banner .dd-txt{flex:1;min-width:180px}.dd-banner.dd-compact{margin:16px 24px 0;box-shadow:none}.dd-banner.dd-compact .dd-txt{min-width:140px}",
    ".dd-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:5px}",
    ".dd-tags b{display:inline-block;font-weight:800;font-size:.9rem;letter-spacing:.12em;line-height:1.5;padding:1px 9px}",
    ".dd-tags .t1{color:#d7ffe5;background:linear-gradient(135deg,#0d2a1a,#1f6b3c);border:1px solid #38d37a;box-shadow:0 0 12px rgba(60,255,130,.45)}",
    ".dd-tags .t2{color:#3a1f05;background:linear-gradient(135deg,#ffd98a,#f0a63a);border:1px solid #c47a14;box-shadow:0 0 12px rgba(240,166,58,.5)}",
    ".dd-tags .x{font-weight:300;color:var(--muted,#7a7a75)}",
    ".dd-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".dd-cin{display:flex;align-items:center;gap:8px;margin-top:6px}",
    ".dd-cin img{display:block;height:34px;width:auto;border-radius:6px}",
    ".dd-cin .dd-major{background:#fff;padding:1px 6px;border:1px solid #d9d9d4}",
    ".dd-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".dd-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".dd-btn.g{border:1px solid #38d37a;background:#0d2a1a;color:#b6ffd0}.dd-btn.g:hover{box-shadow:0 0 14px rgba(60,255,130,.55)}",
    ".dd-btn.s{border:1px solid #c47a14;background:#3a2410;color:#ffe3ad}.dd-btn.s:hover{box-shadow:0 0 14px rgba(240,166,58,.6)}",
    ".dd-btn:hover{transform:translateY(-1px)}.dd-btn:active{transform:scale(.97)}",
    ".dd-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".dd-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".dd-msg{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#0d2a1a;color:#b6ffd0;border:1px solid #38d37a;box-shadow:0 0 16px rgba(60,255,130,.4);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".dd-msg.sand{background:#3a2410;color:#ffe3ad;border-color:#c47a14;box-shadow:0 0 16px rgba(240,166,58,.45)}",
    ".dd-msg.show{opacity:1}",
    "@media(max-width:520px){.dd-banner{margin-top:-16px}.dd-doom{width:84px;height:105px}.dd-walker{width:52px;height:86px}.dd-sun{width:84px;height:84px}",
    ".dd-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.dd-ember,.dd-grain,.dd-flash,.dd-storm{display:none}.dd-fog,.dd-sun,.dd-doom .eye,.dd-doom .orb,.dd-walker .scarf{animation:none}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "dd-style";
  style.textContent = css;
  document.head.appendChild(style);

  // ร่างสวมฮู้ด + หน้ากากโลหะ + ตาเรืองเขียว + พลังในมือ (วาดเอง) — ฝั่ง Doomsday
  var DOOM_SVG =
    '<svg viewBox="0 0 112 140" aria-hidden="true">' +
    '<defs><radialGradient id="ddOrb"><stop offset="0" stop-color="#eafff1"/><stop offset=".4" stop-color="#4dff88"/><stop offset="1" stop-color="#1f9d4d" stop-opacity="0"/></radialGradient></defs>' +
    '<path d="M56 6 C36 6 28 26 28 44 C28 54 30 60 32 64 L8 140 L104 140 L80 64 C82 60 84 54 84 44 C84 26 76 6 56 6Z" fill="#0f2a1b"/>' +
    '<path d="M56 6 C42 8 36 22 36 40 L56 46 L76 40 C76 22 70 8 56 6Z" fill="#14402a"/>' +
    '<path d="M44 30 C44 24 68 24 68 30 L67 52 C66 58 46 58 45 52Z" fill="#8fa598"/>' +
    '<path d="M47 40 H65 M56 40 V56" stroke="#4d6556" stroke-width="1.4"/>' +
    '<g class="eye"><rect x="47" y="35" width="7" height="2.6" rx="1" fill="#4dff88"/><rect x="58" y="35" width="7" height="2.6" rx="1" fill="#4dff88"/></g>' +
    '<path d="M32 64 L56 58 L80 64 L88 140 L24 140Z" fill="#0b1f14"/>' +
    '<path d="M38 74 H74 M40 84 H72 M42 94 H70" stroke="#2c6b45" stroke-width="2" opacity=".7"/>' +
    '<circle class="orb" cx="92" cy="94" r="14" fill="url(#ddOrb)"/>' +
    '<path d="M88 78 L90 96" stroke="#14402a" stroke-width="6" stroke-linecap="round"/>' +
    '</svg>';

  // ร่างสวมผ้าคลุมทะเลทราย ผ้าพันคอปลิว — ฝั่ง Dune
  var WALKER_SVG =
    '<svg viewBox="0 0 70 116" aria-hidden="true">' +
    '<path class="scarf" d="M44 34 C54 30 62 36 69 32 C64 42 56 42 46 42Z" fill="#2f6f9a"/>' +
    '<path d="M36 6 C30 6 27 12 27 18 C27 24 30 27 32 29 L20 114 L52 114 L42 29 C44 27 47 24 47 18 C47 12 43 6 36 6Z" fill="#3a2410"/>' +
    '<path d="M30 14 C30 9 42 9 42 14 L42 24 C42 28 30 28 30 24Z" fill="#c99a5a"/>' +
    '<path d="M24 60 L34 52 L46 60 L48 114 L22 114Z" fill="#2a190a" opacity=".8"/>' +
    '</svg>';

  function mistSvg() {
    var d = "M0 64 V36", x = 0;
    while (x < 1000) {
      var w = 100 + Math.round(Math.random() * 90), h = 14 + Math.round(Math.random() * 22);
      d += " Q" + (x + w / 2) + " " + (36 - h) + " " + (x + w) + " 36";
      x += w;
    }
    d += " V64 Z";
    return '<svg class="mist" viewBox="0 0 1000 64" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '" fill="#0d2a1a" opacity=".78"/></svg>';
  }

  // เนินทรายโค้งเป็นคลื่น
  function dunesSvg() {
    return '<svg class="dunes" viewBox="0 0 1000 64" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 64 V40 C120 6 220 14 330 36 C430 56 520 22 640 18 C760 14 880 40 1000 26 V64Z" fill="#c98b3a" opacity=".85"/>' +
      '<path d="M0 64 V50 C140 30 260 52 400 46 C540 40 660 28 780 44 C880 56 950 46 1000 42 V64Z" fill="#8f5a1e"/>' +
      '</svg>';
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("dd-on");

    var layer = document.createElement("div");
    layer.className = "dd-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="dd-sky"></div><div class="dd-sand"></div>' +
      '<svg class="dd-split" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="ddLine" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#4dff88" stop-opacity=".0"/><stop offset=".5" stop-color="#e8d27a" stop-opacity=".9"/><stop offset="1" stop-color="#f0a63a" stop-opacity=".0"/></linearGradient></defs>' +
      '<line x1="60" y1="0" x2="40" y2="100" stroke="url(#ddLine)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
    document.body.insertBefore(layer, document.body.firstChild);

    [[-10, 14], [10, 19]].forEach(function (f, i) {
      var fog = document.createElement("span");
      fog.className = "dd-fog";
      fog.style.left = f[0] + "vw";
      fog.style.animationDuration = f[1] + "s";
      fog.style.animationDelay = (-i * 5) + "s";
      layer.appendChild(fog);
    });

    if (!still) {
      for (var i = 0; i < 12; i++) {           // ประกายเขียว: ฝั่งซ้าย
        var e = document.createElement("span");
        e.className = "dd-ember";
        e.style.left = (3 + Math.random() * 40) + "vw";
        e.style.width = e.style.height = (3 + Math.random() * 4) + "px";
        e.style.setProperty("--sway", (Math.random() * 60 - 30) + "px");
        e.style.animationDuration = (10 + Math.random() * 12) + "s";
        e.style.animationDelay = (-Math.random() * 20) + "s";
        layer.appendChild(e);
      }
      for (var j = 0; j < 16; j++) {           // เม็ดทรายพัด: ฝั่งขวา
        var g = document.createElement("span");
        g.className = "dd-grain";
        g.style.left = (46 + Math.random() * 36) + "vw";
        g.style.top = (40 + Math.random() * 55) + "vh";
        g.style.setProperty("--dy", (Math.random() * 40 - 20) + "px");
        g.style.animationDuration = (4 + Math.random() * 5) + "s";
        g.style.animationDelay = (-Math.random() * 9) + "s";
        layer.appendChild(g);
      }
    }

    var flash = document.createElement("div");
    flash.className = "dd-flash";
    flash.setAttribute("aria-hidden", "true");
    document.body.appendChild(flash);

    var storm = document.createElement("div");
    storm.className = "dd-storm";
    storm.setAttribute("aria-hidden", "true");
    document.body.appendChild(storm);

    var ground = document.createElement("div");
    ground.className = "dd-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = '<div class="dd-sun"></div>' + mistSvg() + dunesSvg() +
      '<div class="dd-doom">' + DOOM_SVG + '</div><div class="dd-walker">' + WALKER_SVG + '</div>';
    document.body.appendChild(ground);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "dd-banner" + (slot ? " dd-compact" : "");
    banner.innerHTML =
      '<span class="dd-ico" aria-hidden="true">⚡</span>' +
      '<div class="dd-txt"><div class="dd-tags"><b class="t1">' + FESTIVAL.title + '</b><span class="x">×</span><b class="t2">' + FESTIVAL.title2 + '</b></div>' +
      '<small>' + FESTIVAL.sub + '</small>' +
      '<span class="dd-cin"><img class="dd-major" src="./icons/logo-major.png" alt="Major Cineplex"><img class="dd-sf" src="./icons/logo-sf.png" alt="SF Cinema"></span></div>' +
      (still ? "" : '<div class="dd-btns"><button type="button" class="dd-btn g">ปลดปล่อยพลัง ⚡</button><button type="button" class="dd-btn s">พายุทราย 🏜️</button></div>') +
      '<button type="button" class="dd-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var doomLines = ["จงคารวะต่อ... ระบบที่ไม่เคยล่ม", "ข้าคือดูมส์... และข้าจะตรวจสถานะรถให้เอง", "ขอให้วันนี้ไม่มีเคสค้าง",
                     "พลังทั้งมวลอยู่ในมือข้า (และปุ่มรีเฟรช)", "17 ธันวาคม เจอกันในโรง"];
    var duneLines = ["ความกลัวคือสิ่งที่ฆ่าความคิด", "ขอให้น้ำ (และเน็ต) ไม่ขาดตลอดวัน", "เดินให้เงียบ อย่าให้หนอนทรายรู้ตัว",
                     "ขอให้เคสวันนี้ผ่านไปเหมือนพายุทราย", "17 ธันวาคม เจอกันในโรง"];
    var msg = document.createElement("div");
    msg.className = "dd-msg";
    document.body.appendChild(msg);
    var msgTimer, fxTimer;
    function say(list, isSand) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.className = "dd-msg show" + (isSand ? " sand" : "");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    }
    function fx(cls) {
      document.body.classList.remove("dd-surge", "dd-sandstorm");
      void document.body.offsetWidth;
      document.body.classList.add(cls);
      clearTimeout(fxTimer);
      fxTimer = setTimeout(function () { document.body.classList.remove(cls); }, 2300);
    }
    var bg = banner.querySelector(".dd-btn.g"), bs = banner.querySelector(".dd-btn.s");
    if (bg) bg.addEventListener("click", function () { fx("dd-surge"); say(doomLines, false); });
    if (bs) bs.addEventListener("click", function () { fx("dd-sandstorm"); say(duneLines, true); });

    banner.querySelector(".dd-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      [layer, flash, storm, ground, banner, msg, style].forEach(function (el) { el.remove(); });
      document.body.classList.remove("dd-on", "dd-surge", "dd-sandstorm");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
