/* =====================================================================
   ลูกเล่นหนัง Spider-Man: Brand New Day (ชั่วคราว) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - เข้าฉายในไทย 7 ม.ค. 2570 (7 JAN 2027)
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (4–7 ม.ค.)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=spiderman ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-spiderman.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพประกอบวาดเอง (ใยแมงมุมมุมจอ ฮีโร่ห้อยใย ฮีโร่นั่งบนคานเหล็ก เมืองยามเย็น) ไม่ใช้โลโก้หรือภาพทางการของหนัง
     ส่วนโลโก้โรงหนัง Major / SF เป็นของจริง
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2027-01-04T00:00:00+07:00",   // ต่อจากธีมปีใหม่ (หมด 3 ม.ค.)
    end:   "2027-01-08T00:00:00+07:00",   // แสดง 4–7 ม.ค. (วันเข้าฉาย 7 ม.ค.)
    title: "SPIDER-MAN",
    title2: "BRAND NEW DAY",
    sub:   "7 มกราคม 2570 ในโรงภาพยนตร์ · สไปเดอร์-แมน แบรนด์ นิว เดย์"
  };

  var forced = window.SP_FORCE === true || /[?&]festival=spiderman\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-spiderman-2570-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--sp-red:#d5202a;--sp-blue:#1b3f9a;--sp-yellow:#f5c518;--sp-web:rgba(80,86,120,.55);--sp-skyR:rgba(213,32,42,.16);--sp-skyB:rgba(27,63,154,.18)}",
    ":root[data-theme='dark']{--sp-web:rgba(255,255,255,.5);--sp-skyR:rgba(230,50,60,.22);--sp-skyB:rgba(60,100,220,.24)}",
    "body.sp-on{padding-bottom:130px}",
    ".sp-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".sp-sky{position:absolute;inset:0;background:radial-gradient(800px 520px at 0% 0%,var(--sp-skyR),transparent 70%),radial-gradient(800px 520px at 100% 100%,var(--sp-skyB),transparent 70%)}",
    ".sp-web{position:absolute;width:230px;height:230px;stroke:var(--sp-web);fill:none;stroke-width:1}",
    ".sp-web.tl{left:0;top:0}.sp-web.tr{right:0;top:0;transform:scaleX(-1)}",
    ".sp-web path{animation:sp-shim 5s ease-in-out infinite alternate}",
    "@keyframes sp-shim{from{opacity:.55}to{opacity:1}}",
    /* ฮีโร่ห้อยใยแกว่งไปมา */
    ".sp-swing{position:fixed;left:7vw;top:0;width:60px;height:150px;pointer-events:none;z-index:2;transform-origin:50% 0;animation:sp-pend 3.6s ease-in-out infinite alternate}",
    "@keyframes sp-pend{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}",
    ".sp-swing svg{width:100%;height:100%;overflow:visible}",
    /* ฉากล่าง: เมืองโปร่งแสง + คานเหล็ก + ฮีโร่นั่ง */
    ".sp-ground{position:fixed;left:0;right:0;bottom:0;height:130px;pointer-events:none;z-index:3}",
    ".sp-ground svg.city{position:absolute;left:0;bottom:0;width:100%;height:100%}",
    ".sp-beam{position:absolute;right:0;bottom:6px;width:180px;height:84px}",
    ".sp-beam svg{width:100%;height:100%;overflow:visible}",
    ".sp-shin{transform-origin:22px 56px;animation:sp-kick 1.8s ease-in-out infinite alternate}",
    "@keyframes sp-kick{from{transform:rotate(-8deg)}to{transform:rotate(14deg)}}",
    ".sp-shots{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}",
    ".sp-shots .strand{stroke:#e9ecf5;stroke-width:2;fill:none;stroke-linecap:round;filter:drop-shadow(0 0 2px rgba(60,70,120,.7))}",
    ".sp-shots .splat{stroke:#e9ecf5;stroke-width:1.2;fill:none;filter:drop-shadow(0 0 2px rgba(60,70,120,.7))}",
    ".sp-sense-fx{position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(213,32,42,.38) 100%)}",
    "body.sp-sense .sp-sense-fx{animation:sp-pulse .45s ease-out 3}",
    "@keyframes sp-pulse{0%{opacity:0}30%{opacity:1}100%{opacity:0}}",
    "body.sp-sense .sp-banner{animation:sp-jig .12s linear 8}",
    "@keyframes sp-jig{0%,100%{transform:translate(0,0)}25%{transform:translate(-2px,1px)}75%{transform:translate(2px,-1px)}}",
    /* แบนเนอร์ */
    ".sp-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(213,32,42,.18),transparent 48%,rgba(27,63,154,.2) 100%)}",
    ".sp-banner .sp-ico{font-size:1.6rem;line-height:1}",
    ".sp-banner .sp-txt{flex:1;min-width:180px}.sp-banner.sp-compact{margin:16px 24px 0;box-shadow:none}.sp-banner.sp-compact .sp-txt{min-width:140px}",
    ".sp-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:5px}",
    ".sp-tags b{display:inline-block;font-weight:900;font-size:.92rem;letter-spacing:.1em;line-height:1.5;padding:1px 9px;transform:skewX(-8deg)}",
    ".sp-tags .t1{color:#fff;background:var(--sp-red);border:1px solid #8f1219;box-shadow:2px 2px 0 var(--sp-blue)}",
    ".sp-tags .t2{color:#1a2150;background:var(--sp-yellow);border:1px solid #b58f00;box-shadow:2px 2px 0 var(--sp-blue)}",
    ".sp-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".sp-cin{display:flex;align-items:center;gap:8px;margin-top:6px}",
    ".sp-cin img{display:block;height:34px;width:auto;border-radius:6px}",
    ".sp-cin .sp-major{background:#fff;padding:1px 6px;border:1px solid #d9d9d4}",
    ".sp-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".sp-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".sp-btn.w{border:1px solid #8f1219;background:var(--sp-red);color:#fff}.sp-btn.w:hover{box-shadow:0 0 14px rgba(213,32,42,.55)}",
    ".sp-btn.s{border:1px solid #0f2a73;background:var(--sp-blue);color:#fff}.sp-btn.s:hover{box-shadow:0 0 14px rgba(27,63,154,.6)}",
    ".sp-btn:hover{transform:translateY(-1px)}.sp-btn:active{transform:scale(.97)}",
    ".sp-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".sp-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".sp-msg{position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:var(--sp-blue);color:#fff;border:1px solid #0f2a73;box-shadow:0 0 16px rgba(27,63,154,.5);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".sp-msg.show{opacity:1}",
    "@media(max-width:520px){.sp-banner{margin-top:-16px}.sp-web{width:140px;height:140px}.sp-swing{width:44px;height:120px}.sp-beam{width:130px;height:62px}",
    ".sp-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.sp-swing,.sp-shin,.sp-web path,.sp-sense-fx{animation:none}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "sp-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- ภาพวาด (SVG) ---------------- */
  // ใยแมงมุมมุมจอ: เส้นรัศมี + โค้งหย่อน
  function cornerWeb() {
    var R = 215, angs = [0, 15, 30, 45, 60, 75, 90], d = '', i, k;
    for (i = 0; i < angs.length; i++) {
      var a = angs[i] * Math.PI / 180;
      d += 'M0 0 L' + (R * Math.cos(a)).toFixed(1) + ' ' + (R * Math.sin(a)).toFixed(1) + ' ';
    }
    for (k = 1; k <= 5; k++) {
      var r = k * 40;
      for (i = 0; i < angs.length - 1; i++) {
        var a1 = angs[i] * Math.PI / 180, a2 = angs[i + 1] * Math.PI / 180, am = (a1 + a2) / 2;
        d += 'M' + (r * Math.cos(a1)).toFixed(1) + ' ' + (r * Math.sin(a1)).toFixed(1) +
             ' Q' + (r * 0.86 * Math.cos(am)).toFixed(1) + ' ' + (r * 0.86 * Math.sin(am)).toFixed(1) +
             ' ' + (r * Math.cos(a2)).toFixed(1) + ' ' + (r * Math.sin(a2)).toFixed(1) + ' ';
      }
    }
    return '<svg class="WEBCLS" viewBox="0 0 230 230" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  var EYES = '<path d="M-6.2 -1.2 L-1 0.4 L-1.6 3.4 L-6.4 1.8Z" fill="#fff"/><path d="M6.2 -1.2 L1 0.4 L1.6 3.4 L6.4 1.8Z" fill="#fff"/>';

  // ฮีโร่ห้อยใย (ตัวย่อ)
  var SWING_SVG =
    '<svg viewBox="0 0 60 150" aria-hidden="true">' +
    '<line x1="30" y1="0" x2="30" y2="92" stroke="#aeb3c7" stroke-width="1.4"/>' +
    '<path d="M30 92 L30 100" stroke="#d5202a" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="30" cy="112" r="9" fill="#d5202a"/><g transform="translate(30 112)">' + EYES + '</g>' +
    '<path d="M22 122 L38 122 L36 138 L24 138Z" fill="#d5202a"/>' +
    '<path d="M24 138 L30 150 L22 150Z M36 138 L38 150 L30 150Z" fill="#1b3f9a"/>' +
    '</svg>';

  // คานเหล็ก + ฮีโร่นั่งเตะขา (ได้แรงบันดาลใจจากท่านั่งบนคานในโปสเตอร์ วาดเอง)
  var BEAM_SVG =
    '<svg viewBox="0 0 180 84" aria-hidden="true">' +
    '<rect x="0" y="66" width="180" height="11" fill="#4e5663"/><rect x="0" y="66" width="180" height="2.4" fill="#7b8494"/>' +
    '<g fill="#2f3541"><circle cx="30" cy="72" r="1.8"/><circle cx="62" cy="72" r="1.8"/><circle cx="96" cy="72" r="1.8"/><circle cx="130" cy="72" r="1.8"/><circle cx="162" cy="72" r="1.8"/></g>' +
    '<g transform="translate(40 4)">' +
    '<path d="M44 62 L46 36 Q52 30 62 36 L64 62Z" fill="#d5202a"/>' +
    '<path d="M50 38 L58 38 M50 46 L58 46 M54 36 V60" stroke="#8f1219" stroke-width="1"/>' +
    '<circle cx="54" cy="24" r="10" fill="#d5202a"/><g transform="translate(51 25)">' + EYES + '</g>' +
    '<rect x="20" y="52" width="30" height="9" rx="3" fill="#1b3f9a"/>' +
    '<g class="sp-shin"><rect x="16" y="56" width="9" height="24" rx="3" fill="#1b3f9a"/><rect x="14" y="74" width="13" height="7" rx="2.5" fill="#d5202a"/></g>' +
    '<path d="M48 40 L34 52" stroke="#d5202a" stroke-width="6" stroke-linecap="round"/>' +
    '</g></svg>';

  // เมืองยามเย็นแบบโปร่งแสง (ไม่ทึบ)
  function citySvg() {
    function row(fill, op, hMin, hMax, wMin, wMax) {
      var s = '', x = -10;
      while (x < 1010) {
        var w = wMin + Math.round(Math.random() * (wMax - wMin)), h = hMin + Math.round(Math.random() * (hMax - hMin));
        s += '<rect x="' + x + '" y="' + (130 - h) + '" width="' + w + '" height="' + h + '" fill="' + fill + '" opacity="' + op + '"/>';
        x += w + 2;
      }
      return s;
    }
    return '<svg class="city" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true">' +
      row("#d5202a", 0.13, 30, 84, 30, 58) + row("#1b3f9a", 0.2, 18, 62, 26, 50) + '</svg>';
  }

  /* ---------------- ยิงใยแมงมุม ---------------- */
  var NS = "http://www.w3.org/2000/svg", shots;
  function shoot() {
    if (!shots) return;
    var W = window.innerWidth, H = window.innerHeight;
    var ox = W - 62, oy = H - 92;                         // มือของฮีโร่บนคาน
    var tx = W * (0.12 + Math.random() * 0.76), ty = H * (0.1 + Math.random() * 0.32);
    var line = document.createElementNS(NS, "path");
    line.setAttribute("class", "strand");
    line.setAttribute("d", "M" + ox + " " + oy + " Q" + ((ox + tx) / 2) + " " + (Math.min(oy, ty) - 40) + " " + tx + " " + ty);
    shots.appendChild(line);
    var len = line.getTotalLength();
    line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
    void line.getBoundingClientRect();
    line.style.transition = "stroke-dashoffset .35s ease-out";
    line.style.strokeDashoffset = 0;
    setTimeout(function () {                              // ใยแปะเป็นใยเล็ก ๆ ที่ปลายทาง
      var g = document.createElementNS(NS, "path"), d = "", r = 26, i, k;
      for (i = 0; i < 8; i++) { var a = i * Math.PI / 4; d += "M" + tx + " " + ty + " L" + (tx + r * Math.cos(a)).toFixed(1) + " " + (ty + r * Math.sin(a)).toFixed(1) + " "; }
      for (k = 1; k <= 2; k++) for (i = 0; i < 8; i++) {
        var a1 = i * Math.PI / 4, a2 = (i + 1) * Math.PI / 4, rr = k * 11;
        d += "M" + (tx + rr * Math.cos(a1)).toFixed(1) + " " + (ty + rr * Math.sin(a1)).toFixed(1) + " L" + (tx + rr * Math.cos(a2)).toFixed(1) + " " + (ty + rr * Math.sin(a2)).toFixed(1) + " ";
      }
      g.setAttribute("class", "splat"); g.setAttribute("d", d);
      g.style.opacity = 0; g.style.transition = "opacity .2s"; shots.appendChild(g);
      requestAnimationFrame(function () { g.style.opacity = 1; });
      setTimeout(function () {
        g.style.transition = line.style.transition = "opacity 1s"; g.style.opacity = 0; line.style.opacity = 0;
        setTimeout(function () { g.remove(); line.remove(); }, 1100);
      }, 1600);
    }, 330);
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("sp-on");

    var layer = document.createElement("div");
    layer.className = "sp-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="sp-sky"></div>' + cornerWeb().replace("WEBCLS", "sp-web tl") + cornerWeb().replace("WEBCLS", "sp-web tr");
    document.body.insertBefore(layer, document.body.firstChild);

    var swing = document.createElement("div");
    swing.className = "sp-swing";
    swing.setAttribute("aria-hidden", "true");
    swing.innerHTML = SWING_SVG;
    document.body.appendChild(swing);

    shots = document.createElementNS(NS, "svg");
    shots.setAttribute("class", "sp-shots");
    shots.setAttribute("aria-hidden", "true");
    document.body.appendChild(shots);

    var senseFx = document.createElement("div");
    senseFx.className = "sp-sense-fx";
    senseFx.setAttribute("aria-hidden", "true");
    document.body.appendChild(senseFx);

    var ground = document.createElement("div");
    ground.className = "sp-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = citySvg() + '<div class="sp-beam">' + BEAM_SVG + '</div>';
    document.body.appendChild(ground);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "sp-banner" + (slot ? " sp-compact" : "");
    banner.innerHTML =
      '<span class="sp-ico" aria-hidden="true">🕷️</span>' +
      '<div class="sp-txt"><div class="sp-tags"><b class="t1">' + FESTIVAL.title + '</b><b class="t2">' + FESTIVAL.title2 + '</b></div>' +
      '<small>' + FESTIVAL.sub + '</small>' +
      '<span class="sp-cin"><img class="sp-major" src="./icons/logo-major.png" alt="Major Cineplex"><img class="sp-sf" src="./icons/logo-sf.png" alt="SF Cinema"></span></div>' +
      (still ? "" : '<div class="sp-btns"><button type="button" class="sp-btn w">ยิงใยแมงมุม 🕸️</button><button type="button" class="sp-btn s">สไปเดอร์เซนส์ ⚡</button></div>') +
      '<button type="button" class="sp-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var webLines = ["ใยพุ่งออกไปแล้ว ขอให้ปิดเคสได้ในครั้งเดียว", "เพื่อนบ้านที่แสนดี… และไม่ลืมเช็กสถานะรถ", "พลังยิ่งใหญ่มาพร้อมเคสที่ต้องปิด",
                    "ขอให้วันนี้ไม่มีเคสค้าง", "7 มกราคม เจอกันในโรง"];
    var senseLines = ["รู้สึกเสียวสันหลัง… มีเคสด่วนเข้ามาแน่ ๆ", "สไปเดอร์เซนส์เตือนแล้ว เช็กระบบอีกรอบ", "ขอให้เซนส์ผิดพลาด วันนี้ไม่มีอะไรเกิดขึ้น"];
    var msg = document.createElement("div");
    msg.className = "sp-msg";
    document.body.appendChild(msg);
    var msgTimer, fxTimer;
    function say(list) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.classList.add("show");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    }
    var bw = banner.querySelector(".sp-btn.w"), bs = banner.querySelector(".sp-btn.s");
    if (bw) bw.addEventListener("click", function () {
      shoot(); setTimeout(shoot, 220); setTimeout(shoot, 440);
      say(webLines);
    });
    if (bs) bs.addEventListener("click", function () {
      document.body.classList.remove("sp-sense"); void document.body.offsetWidth; document.body.classList.add("sp-sense");
      clearTimeout(fxTimer); fxTimer = setTimeout(function () { document.body.classList.remove("sp-sense"); }, 1500);
      say(senseLines);
    });

    banner.querySelector(".sp-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      [layer, swing, shots, senseFx, ground, banner, msg, style].forEach(function (el) { if (el) el.remove(); });
      document.body.classList.remove("sp-on", "sp-sense");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
