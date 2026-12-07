/* =====================================================================
   ลูกเล่นหนัง Avengers: Doomsday (ชั่วคราว) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (13–17 ธ.ค.)
   ช่วงนี้ธีมคริสต์มาสจะหยุดแสดงชั่วคราว (ดู SKIP ใน festival-christmas.js)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=doomsday ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-doomsday.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพทั้งหมดวาดเอง (หมอกเขียว ประกายพลัง ร่างเงาสวมฮู้ด) ไม่ใช้โลโก้หรือภาพทางการ
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2026-12-13T00:00:00+07:00",
    end:   "2026-12-18T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 13–17 ธ.ค.) แล้วคริสต์มาสกลับมาแสดงต่อ
    title: "AVENGERS: DOOMSDAY",
    sub:   "17 ธันวาคม ในโรงภาพยนตร์ · อเวนเจอร์ส: ดูมส์เดย์"
  };

  var forced = window.DD_FORCE === true || /[?&]festival=doomsday\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-doomsday-2569-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--dd-g1:#1f9d4d;--dd-g2:#4dff88;--dd-ink:#0b1a12;--dd-glow:rgba(60,255,130,.55);--dd-mist:rgba(40,150,80,.20);--dd-mist2:rgba(20,90,50,.16)}",
    ":root[data-theme='dark']{--dd-mist:rgba(60,190,110,.20);--dd-mist2:rgba(30,120,70,.22)}",
    "body.dd-on{padding-bottom:150px}",
    ".dd-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".dd-sky{position:absolute;inset:0;background:radial-gradient(1000px 520px at 50% 110%,var(--dd-mist),transparent 70%),radial-gradient(700px 400px at 90% -10%,var(--dd-mist2),transparent 70%)}",
    /* หมอกเขียวลอยช้า ๆ */
    ".dd-fog{position:absolute;bottom:-10vh;width:70vw;height:50vh;border-radius:50%;filter:blur(46px);opacity:.9;",
    "background:radial-gradient(closest-side,var(--dd-mist),transparent);animation:dd-drift ease-in-out infinite alternate}",
    "@keyframes dd-drift{from{transform:translateX(-12vw)}to{transform:translateX(18vw)}}",
    /* ประกายพลังสีเขียวลอยขึ้น */
    ".dd-ember{position:absolute;bottom:-20px;width:5px;height:5px;border-radius:50%;background:var(--dd-g2);opacity:0;",
    "box-shadow:0 0 8px 2px var(--dd-glow);animation:dd-rise linear infinite}",
    "@keyframes dd-rise{0%{transform:translate(0,0);opacity:0}10%{opacity:.9}60%{transform:translate(var(--sway),-60vh)}100%{transform:translate(calc(var(--sway)*-1),-108vh);opacity:0}}",
    /* ฟ้าแลบเขียวแวบ ๆ */
    ".dd-flash{position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(700px 500px at 75% 70%,rgba(80,255,140,.30),transparent 70%);opacity:0;animation:dd-bolt 9s infinite}",
    "@keyframes dd-bolt{0%,88%,92%,100%{opacity:0}89%{opacity:.9}90%{opacity:.15}91%{opacity:.7}}",
    "body.dd-surge .dd-flash{animation:dd-surge 1.2s ease-out 1}",
    "@keyframes dd-surge{0%{opacity:1}100%{opacity:0}}",
    /* ร่างเงาสวมฮู้ดด้านล่างขวา */
    ".dd-ground{position:fixed;left:0;right:0;bottom:0;height:140px;pointer-events:none;z-index:3;overflow:hidden}",
    ".dd-ground svg.mist{position:absolute;left:0;bottom:0;width:100%;height:60px}",
    ".dd-doom{position:absolute;right:3vw;bottom:0;width:112px;height:140px}",
    ".dd-doom svg{width:100%;height:100%;overflow:visible}",
    ".dd-doom .eye{animation:dd-eye 3.2s ease-in-out infinite}",
    ".dd-doom .orb{animation:dd-orb 1.8s ease-in-out infinite alternate;transform-origin:20px 94px}",
    "@keyframes dd-eye{0%,100%{opacity:.85}50%{opacity:1}}",
    "@keyframes dd-orb{from{transform:scale(.8);opacity:.7}to{transform:scale(1.25);opacity:1}}",
    "body.dd-surge .dd-doom .orb{transform:scale(2.2);opacity:1}",
    /* แบนเนอร์ */
    ".dd-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(90deg,rgba(31,157,77,.16),transparent 65%)}",
    ".dd-banner .dd-ico{font-size:1.6rem;line-height:1}",
    ".dd-banner .dd-txt{flex:1;min-width:180px}.dd-banner.dd-compact{margin:16px 24px 0;box-shadow:none}.dd-banner.dd-compact .dd-txt{min-width:140px}",
    ".dd-banner b{display:inline-block;font-weight:800;font-size:1rem;letter-spacing:.14em;line-height:1.5;color:#d7ffe5;background:linear-gradient(135deg,#0d2a1a,#1f6b3c);",
    "padding:1px 10px;margin-bottom:5px;border:1px solid #38d37a;box-shadow:0 0 12px rgba(60,255,130,.45)}",
    ".dd-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    /* ป้ายโรงภาพยนตร์ตัวเล็ก (ตัวอักษรวาดเอง ไม่ใช่โลโก้ทางการ) */
    ".dd-cin{display:flex;align-items:center;gap:8px;margin-top:6px}",
    ".dd-cin img{display:block;height:34px;width:auto;border-radius:6px}",
    ".dd-cin .dd-major{background:#fff;padding:1px 6px;border:1px solid #d9d9d4}",
    ".dd-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;",
    "border:1px solid #38d37a;background:#0d2a1a;color:#b6ffd0;transition:transform .2s,box-shadow .2s}",
    ".dd-btn:hover{transform:translateY(-1px);box-shadow:0 0 14px rgba(60,255,130,.55)}.dd-btn:active{transform:scale(.97)}",
    ".dd-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".dd-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".dd-msg{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#0d2a1a;color:#b6ffd0;border:1px solid #38d37a;box-shadow:0 0 16px rgba(60,255,130,.4);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".dd-msg.show{opacity:1}",
    "@media(max-width:520px){.dd-banner{margin-top:-16px}.dd-doom{width:84px;height:105px}.dd-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.dd-ember,.dd-flash{display:none}.dd-fog,.dd-doom .eye,.dd-doom .orb{animation:none}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "dd-style";
  style.textContent = css;
  document.head.appendChild(style);

  // ร่างเงาสวมฮู้ด + หน้ากากโลหะ + ตาเรืองเขียว + พลังในมือ (วาดเอง)
  var DOOM_SVG =
    '<svg viewBox="0 0 112 140" aria-hidden="true">' +
    '<defs><radialGradient id="ddOrb"><stop offset="0" stop-color="#eafff1"/><stop offset=".4" stop-color="#4dff88"/><stop offset="1" stop-color="#1f9d4d" stop-opacity="0"/></radialGradient></defs>' +
    '<path d="M56 6 C36 6 28 26 28 44 C28 54 30 60 32 64 L8 140 L104 140 L80 64 C82 60 84 54 84 44 C84 26 76 6 56 6Z" fill="#0f2a1b"/>' +      // ผ้าคลุม+ฮู้ด
    '<path d="M56 6 C42 8 36 22 36 40 L56 46 L76 40 C76 22 70 8 56 6Z" fill="#14402a"/>' +                                                     // ขอบฮู้ด
    '<path d="M44 30 C44 24 68 24 68 30 L67 52 C66 58 46 58 45 52Z" fill="#8fa598"/>' +                                                        // หน้ากากโลหะ
    '<path d="M47 40 H65 M56 40 V56" stroke="#4d6556" stroke-width="1.4"/>' +
    '<g class="eye"><rect x="47" y="35" width="7" height="2.6" rx="1" fill="#4dff88"/><rect x="58" y="35" width="7" height="2.6" rx="1" fill="#4dff88"/></g>' +
    '<path d="M32 64 L56 58 L80 64 L88 140 L24 140Z" fill="#0b1f14"/>' +                                                                        // ลำตัว
    '<path d="M38 74 H74 M40 84 H72 M42 94 H70" stroke="#2c6b45" stroke-width="2" opacity=".7"/>' +                                             // ลายเกราะ
    '<circle class="orb" cx="20" cy="94" r="14" fill="url(#ddOrb)"/>' +                                                                         // พลังในมือ
    '<path d="M24 78 L22 96" stroke="#14402a" stroke-width="6" stroke-linecap="round"/>' +
    '</svg>';

  function mistSvg() {
    var d = "M0 60 V34", x = 0;
    while (x < 1440) {
      var w = 120 + Math.round(Math.random() * 100), h = 14 + Math.round(Math.random() * 22);
      d += " Q" + (x + w / 2) + " " + (34 - h) + " " + (x + w) + " 34";
      x += w;
    }
    d += " V60 Z";
    return '<svg class="mist" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '" fill="#0d2a1a" opacity=".78"/></svg>';
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("dd-on");

    var layer = document.createElement("div");
    layer.className = "dd-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="dd-sky"></div>';
    document.body.insertBefore(layer, document.body.firstChild);

    [[-10, 14], [30, 19], [55, 16]].forEach(function (f, i) {
      var fog = document.createElement("span");
      fog.className = "dd-fog";
      fog.style.left = f[0] + "vw";
      fog.style.animationDuration = f[1] + "s";
      fog.style.animationDelay = (-i * 5) + "s";
      layer.appendChild(fog);
    });

    if (!still) {
      for (var i = 0; i < 18; i++) {
        var e = document.createElement("span");
        e.className = "dd-ember";
        e.style.left = (4 + Math.random() * 92) + "vw";
        e.style.width = e.style.height = (3 + Math.random() * 4) + "px";
        e.style.setProperty("--sway", (Math.random() * 80 - 40) + "px");
        e.style.animationDuration = (10 + Math.random() * 12) + "s";
        e.style.animationDelay = (-Math.random() * 20) + "s";
        layer.appendChild(e);
      }
    }

    var flash = document.createElement("div");
    flash.className = "dd-flash";
    flash.setAttribute("aria-hidden", "true");
    document.body.appendChild(flash);

    var ground = document.createElement("div");
    ground.className = "dd-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = mistSvg() + '<div class="dd-doom">' + DOOM_SVG + '</div>';
    document.body.appendChild(ground);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "dd-banner" + (slot ? " dd-compact" : "");
    banner.innerHTML =
      '<span class="dd-ico" aria-hidden="true">⚡</span>' +
      '<div class="dd-txt"><b>' + FESTIVAL.title + '</b><small>' + FESTIVAL.sub + '</small>' +
      '<span class="dd-cin"><img class="dd-major" src="./icons/logo-major.png" alt="Major Cineplex"><img class="dd-sf" src="./icons/logo-sf.png" alt="SF Cinema"></span></div>' +
      (still ? "" : '<button type="button" class="dd-btn">ปลดปล่อยพลัง ⚡</button>') +
      '<button type="button" class="dd-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var lines = ["จงคารวะต่อ... ระบบที่ไม่เคยล่ม", "ดูมส์เดย์ มาถึงแล้ว แต่เคสวันนี้ต้องปิดให้ได้", "ข้าคือดูมส์... และข้าจะตรวจสถานะรถให้เอง",
                 "ขอให้วันนี้ไม่มีเคสค้าง", "17 ธันวาคม เจอกันในโรง", "พลังทั้งมวลอยู่ในมือข้า (และปุ่มรีเฟรช)"];
    var msg = document.createElement("div");
    msg.className = "dd-msg";
    document.body.appendChild(msg);
    var msgTimer, surgeTimer;
    var btn = banner.querySelector(".dd-btn");
    if (btn) btn.addEventListener("click", function () {
      document.body.classList.remove("dd-surge");
      void document.body.offsetWidth;
      document.body.classList.add("dd-surge");
      clearTimeout(surgeTimer);
      surgeTimer = setTimeout(function () { document.body.classList.remove("dd-surge"); }, 1300);
      msg.textContent = lines[Math.floor(Math.random() * lines.length)];
      msg.classList.add("show");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    });

    banner.querySelector(".dd-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      [layer, flash, ground, banner, msg, style].forEach(function (el) { el.remove(); });
      document.body.classList.remove("dd-on", "dd-surge");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
