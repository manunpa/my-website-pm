/* =====================================================================
   ลูกเล่นหนัง Narnia: The Magician's Nephew (กำเนิดนาร์เนีย) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - เข้าฉายในไทย 10 ก.พ. 2570 (10 FEB 2027)
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (5 – 10 ก.พ.)
   - ข้อความนับถอยหลังเปลี่ยนตามวัน (อีก N วัน / พรุ่งนี้ / วันนี้เข้าฉาย)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=narnia ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-narnia.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพประกอบวาดเอง (ป่ากลางหว่างโลก บ่อน้ำ เสาโคมไฟ ม้ามีปีก แหวนวิเศษ ดวงดาว) ไม่ใช้ภาพทางการของหนัง
     ส่วนโลโก้โรงหนัง Major / SF เป็นของจริง
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2027-02-05T00:00:00+07:00",   // ต่อจาก Ice Age (25 ม.ค. – 4 ก.พ.)
    end:   "2027-02-11T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 5 – 10 ก.พ.)
    release: "2027-02-10T00:00:00+07:00",
    title: "NARNIA",
    title2: "THE MAGICIAN'S NEPHEW",
    thai:  "กำเนิดนาร์เนีย"
  };

  var forced = window.NR_FORCE === true || /[?&]festival=narnia\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-narnia-2570-hidden";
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
    ":root{--nr-gold:#f2c14e;--nr-violet:rgba(120,90,200,.26);--nr-glow:rgba(242,193,78,.24)}",
    ":root[data-theme='dark']{--nr-violet:rgba(130,100,220,.3);--nr-glow:rgba(242,193,78,.2)}",
    "body.nr-on{padding-bottom:140px}",
    ".nr-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".nr-sky{position:absolute;inset:0;background:radial-gradient(1000px 560px at 50% -12%,var(--nr-violet),transparent 72%),radial-gradient(800px 420px at 85% 112%,var(--nr-glow),transparent 70%)}",
    ".nr-star{position:absolute;border-radius:50%;background:#f2c14e;box-shadow:0 0 6px 1px rgba(242,193,78,.8);opacity:.25;animation:nr-tw ease-in-out infinite alternate}",
    "@keyframes nr-tw{from{opacity:.12;transform:scale(.7)}to{opacity:.95;transform:scale(1.15)}}",
    "body.nr-song .nr-star{animation-duration:.5s!important;opacity:1}",
    /* ม้ามีปีกบินผ่าน */
    ".nr-fly{position:absolute;top:10vh;left:0;width:96px;height:64px;opacity:0;animation:nr-flight 26s linear infinite;animation-delay:3s}",
    ".nr-fly svg{width:100%;height:100%;overflow:visible;display:block;animation:nr-flap .5s ease-in-out infinite alternate}",
    "@keyframes nr-flight{0%{transform:translate(-14vw,6vh);opacity:0}5%{opacity:.9}50%{transform:translate(50vw,-3vh)}92%{opacity:.9}100%{transform:translate(108vw,8vh);opacity:0}}",
    "@keyframes nr-flap{from{transform:translateY(0) rotate(-1.5deg)}to{transform:translateY(-4px) rotate(1.5deg)}}",
    /* ฉากล่าง */
    ".nr-ground{position:fixed;left:0;right:0;bottom:0;height:130px;pointer-events:none;z-index:-1;overflow:hidden}",
    ".nr-ground svg.wood{position:absolute;left:0;bottom:0;width:100%;height:96px}",
    ".nr-pool{position:absolute;bottom:6px;height:16px;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,rgba(150,225,255,.85),rgba(70,140,210,.6) 70%);box-shadow:0 0 14px rgba(120,200,255,.55)}",
    ".nr-pool::after{content:'';position:absolute;inset:0;border-radius:50%;border:1px solid rgba(255,255,255,.7);animation:nr-rip 3.4s ease-out infinite}",
    "@keyframes nr-rip{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.35);opacity:0}}",
    ".nr-lamp{position:absolute;right:5vw;bottom:0;width:44px;height:118px}",
    ".nr-lamp svg{width:100%;height:100%;overflow:visible;display:block}",
    ".nr-lampglow{animation:nr-lg 2.4s ease-in-out infinite alternate}",
    "@keyframes nr-lg{from{opacity:.65}to{opacity:1}}",
    ".nr-ring{position:absolute;bottom:20px;width:20px;height:20px}",
    ".nr-ring svg{width:100%;height:100%;display:block;animation:nr-spin 6s linear infinite}",
    "@keyframes nr-spin{to{transform:rotate(360deg)}}",
    /* ประกายแหวน / โน้ตเพลง */
    ".nr-spark{position:fixed;width:7px;height:7px;border-radius:50%;z-index:4;pointer-events:none;animation:nr-burst ease-out 1 forwards}",
    "@keyframes nr-burst{0%{transform:translate(0,0) scale(.6);opacity:1}100%{transform:translate(var(--ex),var(--ey)) scale(1.1);opacity:0}}",
    ".nr-note{position:fixed;bottom:60px;z-index:4;pointer-events:none;color:#f2c14e;text-shadow:0 0 8px rgba(242,193,78,.9);animation:nr-up ease-out 1 forwards}",
    "@keyframes nr-up{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-70vh) rotate(var(--r));opacity:0}}",
    "body.nr-warp .nr-banner{animation:nr-warp .8s ease-in-out 1}",
    "@keyframes nr-warp{0%,100%{filter:none}40%{filter:hue-rotate(80deg) brightness(1.2)}}",
    /* แบนเนอร์ */
    ".nr-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(120,90,200,.24),transparent 52%,rgba(242,193,78,.26) 100%)}",
    ".nr-banner .nr-ico{font-size:1.6rem;line-height:1}",
    ".nr-banner .nr-txt{flex:1;min-width:180px}.nr-banner.nr-compact{margin:16px 24px 0;box-shadow:none}.nr-banner.nr-compact .nr-txt{min-width:140px}",
    ".nr-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px}",
    ".nr-tags b{display:inline-block;font-weight:900;font-size:.9rem;letter-spacing:.1em;line-height:1.5;padding:1px 9px}",
    ".nr-tags .t1{color:#2b1a5c;background:linear-gradient(135deg,#fff3c9,#f2c14e);border:1px solid #b98a1c;box-shadow:0 0 10px rgba(242,193,78,.7)}",
    ".nr-tags .t2{color:#fff;font-size:.78rem;background:linear-gradient(135deg,#6a4bc4,#2f1d6e);border:1px solid #1d1048;box-shadow:0 0 10px rgba(120,90,200,.6)}",
    ".nr-th{font-weight:700;font-size:.95rem;color:var(--text,#1a1a1a)}",
    ".nr-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".nr-count{font-weight:700;color:#8a5cd0}",
    ".nr-cin{display:flex;align-items:center;gap:8px;margin-top:6px}",
    ".nr-cin img{display:block;height:34px;width:auto;border-radius:6px}",
    ".nr-cin .nr-major{background:#fff;padding:1px 6px;border:1px solid #d9d9d4}",
    ".nr-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".nr-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".nr-btn.v{border:1px solid #b98a1c;background:linear-gradient(135deg,#f9d778,#d9a21f);color:#2b1a5c}.nr-btn.v:hover{box-shadow:0 0 14px rgba(242,193,78,.8)}",
    ".nr-btn.h{border:1px solid #1d1048;background:#3d2a8a;color:#fff}.nr-btn.h:hover{box-shadow:0 0 14px rgba(130,100,220,.7)}",
    ".nr-btn:hover{transform:translateY(-1px)}.nr-btn:active{transform:scale(.97)}",
    ".nr-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".nr-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".nr-msg{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:5;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#3d2a8a;color:#fff;border:1px solid #1d1048;box-shadow:0 0 16px rgba(130,100,220,.5);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".nr-msg.gold{background:#a87a12;border-color:#6f4e08;box-shadow:0 0 16px rgba(242,193,78,.6)}",
    ".nr-msg.show{opacity:1}",
    "@media(max-width:520px){.nr-banner{margin-top:-16px}.nr-lamp{width:32px;height:86px}.nr-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.nr-star,.nr-fly,.nr-fly svg,.nr-pool::after,.nr-lampglow,.nr-ring svg{animation:none}.nr-star{opacity:.6}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "nr-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- ภาพวาด (SVG) ---------------- */
  // ม้ามีปีก (วาดเอง แบบเงาทอง)
  var HORSE_SVG =
    '<svg viewBox="0 0 96 64" aria-hidden="true">' +
    '<g fill="#e9b93e">' +
    '<path d="M18 36 C20 26 40 24 56 28 C66 30 70 26 74 20 L84 8 L86 16 C88 22 84 30 78 34 C72 40 62 44 48 44 C34 46 22 44 18 36Z"/>' +
    '<path d="M74 20 L84 8 L90 12 L88 18 L82 22Z"/>' +
    '<path d="M30 42 L26 58 L31 58 L36 44Z M44 44 L44 58 L49 58 L50 44Z M58 42 L64 56 L69 54 L64 40Z"/></g>' +
    '<path d="M18 36 C8 38 4 46 6 54 C12 48 16 44 20 42Z" fill="#c8961f"/>' +
    '<path d="M44 28 C36 8 14 2 2 6 C14 10 24 16 30 30Z" fill="#fff0b8" stroke="#e9b93e" stroke-width="1.5"/>' +
    '<path d="M50 28 C48 10 34 0 22 0 C30 6 36 14 38 28Z" fill="#fff7d6" stroke="#e9b93e" stroke-width="1.5"/>' +
    '<circle cx="82" cy="14" r="1.6" fill="#2b1a5c"/></svg>';

  // เสาโคมไฟ (กำเนิดนาร์เนีย: เสาโคมไฟงอกจากแท่งเหล็ก)
  var LAMP_SVG =
    '<svg viewBox="0 0 44 118" aria-hidden="true">' +
    '<defs><radialGradient id="nrLg"><stop offset="0" stop-color="#fff4c2"/><stop offset=".5" stop-color="#f2c14e" stop-opacity=".7"/><stop offset="1" stop-color="#f2c14e" stop-opacity="0"/></radialGradient></defs>' +
    '<circle class="nr-lampglow" cx="22" cy="22" r="22" fill="url(#nrLg)"/>' +
    '<rect x="20" y="30" width="4" height="88" fill="#2b2a3d"/><rect x="15" y="108" width="14" height="10" rx="2" fill="#2b2a3d"/>' +
    '<path d="M14 14 L30 14 L28 32 L16 32Z" fill="#fff0a8" stroke="#2b2a3d" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M12 14 L22 6 L32 14Z" fill="#2b2a3d"/></svg>';

  // แหวนวิเศษ (เหลือง/เขียว)
  function ringSvg(c) {
    return '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="' + c + '" stroke-width="3"/>' +
      '<circle cx="10" cy="3" r="2.2" fill="' + c + '"/></svg>';
  }

  // ป่ากลางหว่างโลก (เงาต้นไม้ซ้อนสองชั้น)
  function woodSvg() {
    return '<svg class="wood" viewBox="0 0 1000 96" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 96 V60 Q20 20 40 58 Q60 6 84 56 Q108 26 130 62 Q160 10 190 58 Q220 24 250 64 Q284 14 314 60 Q344 28 372 64 Q404 8 436 60 Q466 26 496 64 Q530 12 560 60 Q590 30 620 64 Q652 10 684 58 Q714 28 744 64 Q776 14 806 60 Q836 26 866 64 Q900 8 930 58 Q960 24 1000 62 V96Z" fill="#3f6e5c" opacity=".5"/>' +
      '<path d="M0 96 V76 Q30 46 60 74 Q96 40 130 76 Q170 44 210 78 Q250 50 290 78 Q336 42 380 78 Q420 48 464 78 Q510 40 556 78 Q600 50 644 78 Q690 42 736 78 Q780 48 826 78 Q870 44 916 78 Q960 54 1000 76 V96Z" fill="#244a43" opacity=".62"/>' +
      '</svg>';
  }

  /* ---------------- เอฟเฟกต์ ---------------- */
  var COLORS = ["#f2c14e", "#7dd87d", "#fff3c9", "#a78bfa"];

  function sparks(ox, oy, n, spread) {
    for (var i = 0; i < n; i++) {
      var e = document.createElement("span");
      e.className = "nr-spark";
      var c = COLORS[Math.floor(Math.random() * COLORS.length)];
      e.style.background = c;
      e.style.boxShadow = "0 0 8px 2px " + c;
      e.style.left = ox + "px";
      e.style.top = oy + "px";
      var a = Math.random() * Math.PI * 2, d = spread * (0.35 + Math.random() * 0.65);
      e.style.setProperty("--ex", Math.cos(a) * d + "px");
      e.style.setProperty("--ey", Math.sin(a) * d + "px");
      e.style.animationDuration = (0.9 + Math.random() * 0.9) + "s";
      document.body.appendChild(e);
      setTimeout(function (el) { el.remove(); }.bind(null, e), 2000);
    }
  }

  function notes() {
    var W = window.innerWidth, glyphs = ["♪", "♫", "♬", "✦"];
    for (var i = 0; i < 18; i++) {
      var n = document.createElement("span");
      n.className = "nr-note";
      n.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      n.style.left = (Math.random() * W) + "px";
      n.style.fontSize = (16 + Math.random() * 18) + "px";
      n.style.setProperty("--r", (Math.random() * 60 - 30) + "deg");
      n.style.animationDuration = (2.4 + Math.random() * 1.6) + "s";
      n.style.animationDelay = (Math.random() * 0.8) + "s";
      document.body.appendChild(n);
      setTimeout(function (el) { el.remove(); }.bind(null, n), 4800);
    }
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("nr-on");

    var layer = document.createElement("div");
    layer.className = "nr-layer";
    layer.setAttribute("aria-hidden", "true");
    var starsHtml = "";
    for (var i = 0; i < 34; i++) {
      var sz = 2 + Math.random() * 3;
      starsHtml += '<span class="nr-star" style="left:' + (Math.random() * 100).toFixed(1) + 'vw;top:' + (Math.random() * 62).toFixed(1) + 'vh;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;animation-duration:' + (1.6 + Math.random() * 2.6).toFixed(1) + 's;animation-delay:' + (-Math.random() * 3).toFixed(1) + 's"></span>';
    }
    layer.innerHTML = '<div class="nr-sky"></div>' + starsHtml + (still ? "" : '<div class="nr-fly">' + HORSE_SVG + '</div>');
    document.body.insertBefore(layer, document.body.firstChild);

    var ground = document.createElement("div");
    ground.className = "nr-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = woodSvg() +
      '<span class="nr-pool" style="left:8vw;width:92px"></span><span class="nr-pool" style="left:34vw;width:64px"></span><span class="nr-pool" style="left:62vw;width:80px"></span>' +
      '<span class="nr-ring" style="left:calc(8vw + 36px)">' + ringSvg("#f2c14e") + '</span><span class="nr-ring" style="left:calc(62vw + 30px)">' + ringSvg("#5fd08a") + '</span>' +
      '<div class="nr-lamp">' + LAMP_SVG + '</div>';
    document.body.appendChild(ground);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "nr-banner" + (slot ? " nr-compact" : "");
    banner.innerHTML =
      '<span class="nr-ico" aria-hidden="true">💍</span>' +
      '<div class="nr-txt"><div class="nr-tags"><b class="t1">' + FESTIVAL.title + '</b><b class="t2">' + FESTIVAL.title2 + '</b><span class="nr-th">' + FESTIVAL.thai + '</span></div>' +
      '<small>10 กุมภาพันธ์ 2570 ในโรงภาพยนตร์ · <span class="nr-count">' + countText + '</span></small>' +
      '<span class="nr-cin"><img class="nr-major" src="./icons/logo-major.png" alt="Major Cineplex"><img class="nr-sf" src="./icons/logo-sf.png" alt="SF Cinema"></span></div>' +
      (still ? "" : '<div class="nr-btns"><button type="button" class="nr-btn v">สวมแหวนวิเศษ 💍</button><button type="button" class="nr-btn h">เพลงสร้างโลก 🎶</button></div>') +
      '<button type="button" class="nr-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var ringLines = ["ฟุ้บ! ข้ามไปอีกโลกแล้ว…", "แหวนเหลืองพาไป แหวนเขียวพากลับ", "ห้ามแตะกระดิ่งนะ! 🔔", "ป่ากลางหว่างโลก เงียบจนได้ยินใจตัวเอง"];
    var songLines = ["เสียงร้องเพลงทำให้ดวงดาวเกิดขึ้น ✨", "โลกใหม่เริ่มต้นจากเสียงเพลงเสียงเดียว", "ขอให้วันนี้เริ่มต้นดีเหมือนวันแรกของนาร์เนีย"];
    var msg = document.createElement("div");
    msg.className = "nr-msg";
    document.body.appendChild(msg);
    var msgTimer, songTimer, warpTimer;
    function say(list, gold) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.className = "nr-msg show" + (gold ? " gold" : "");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    }
    var bv = banner.querySelector(".nr-btn.v"), bh = banner.querySelector(".nr-btn.h");
    if (bv) bv.addEventListener("click", function () {
      var r = bv.getBoundingClientRect();
      sparks(r.left + r.width / 2, r.top + r.height / 2, 36, 220);
      document.body.classList.remove("nr-warp"); void document.body.offsetWidth; document.body.classList.add("nr-warp");
      clearTimeout(warpTimer); warpTimer = setTimeout(function () { document.body.classList.remove("nr-warp"); }, 900);
      say(ringLines, true);
    });
    if (bh) bh.addEventListener("click", function () {
      document.body.classList.add("nr-song");
      notes();
      clearTimeout(songTimer); songTimer = setTimeout(function () { document.body.classList.remove("nr-song"); }, 6000);
      say(songLines, false);
    });

    banner.querySelector(".nr-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      clearTimeout(songTimer); clearTimeout(warpTimer);
      [layer, ground, banner, msg, style].forEach(function (el) { el.remove(); });
      document.querySelectorAll(".nr-spark,.nr-note").forEach(function (el) { el.remove(); });
      document.body.classList.remove("nr-on", "nr-song", "nr-warp");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
