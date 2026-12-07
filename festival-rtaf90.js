/* =====================================================================
   ลูกเล่นงานครบรอบ 90 ปี กองทัพอากาศ (RTAF 90th Anniversary) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - งาน 22–24 ม.ค. 2570 (22–24 JAN 2027) ที่กองบิน 6 กองทัพอากาศ ถนนพหลโยธิน · rtafanniversary.com
   - สโลแกนงาน: "Strengthening Air Sovereignty, Towards Unbeatable Collaboration"
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (22–24 ม.ค.)
   - ข้อความเปลี่ยนตามวัน (ตามตารางการแสดงที่ประกาศ): 22 / 23 / 24 ม.ค.
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=rtaf ท้าย URL (เติม &afday=22|23|24 เพื่อดูแต่ละวัน)
   - เลิกใช้: ลบบรรทัด <script src="./festival-rtaf90.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพทั้งหมดวาดเอง (ฝูงบินสีควันแดง-ขาว-น้ำเงิน เลข 90 กลางฟ้า สนามบินยามเย็น) ไม่ใช้โลโก้หรือภาพทางการของงาน
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2027-01-22T00:00:00+07:00",
    end:   "2027-01-25T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 22–24 ม.ค.)
    title: "RTAF 90th ANNIVERSARY",
    thai:  "ครบรอบ 90 ปี กองทัพอากาศ",
    days: {
      22: { show: "วันนี้ 09:00 ขบวนบิน 90th Anniversary Air Parade · F-16 Solo · Fly By No.90", end: "16:00" },
      23: { show: "วันนี้ 09:30 ขบวนบิน 90th Anniversary Air Parade · F-16 Solo · Fly By No.90", end: "16:00" },
      24: { show: "วันนี้ 09:00 SARANG (IAF) · JAS-39 Solo Display", end: "14:00" }
    },
    place: "กองบิน 6 ถนนพหลโยธิน",
    note:  "⚠️ ถนนพหลโยธินช่วงใกล้กองบิน 6 อาจมีรถหนาแน่น รถที่วิ่งแถวดอนเมืองควรเผื่อเวลา"
  };

  var forced = window.AF_FORCE === true || /[?&]festival=rtaf\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-rtaf90-2570-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var dm = location.search.match(/[?&]afday=(22|23|24)\b/);
  var day = forced && dm ? Number(dm[1]) : new Date(Date.now() + 7 * 3600 * 1000).getUTCDate();
  if (!FESTIVAL.days[day]) day = 22;

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--af-navy:#0d2a6b;--af-gold:#f2c230;--af-red:#e23a46;--af-jet:#1b2f6b;--af-sky:rgba(30,80,200,.20);--af-sun:rgba(255,190,70,.26)}",
    ":root[data-theme='dark']{--af-jet:#aebfff;--af-sky:rgba(60,120,255,.26);--af-sun:rgba(255,170,60,.20)}",
    "body.af-on{padding-bottom:150px}",
    ".af-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".af-sky{position:absolute;inset:0;background:radial-gradient(1200px 560px at 50% -15%,var(--af-sky),transparent 72%),radial-gradient(900px 400px at 50% 112%,var(--af-sun),transparent 70%)}",
    ".af-cloud{position:absolute;height:30px;border-radius:40px;background:rgba(255,255,255,.7);filter:blur(1px);animation:af-drift linear infinite}",
    ".af-cloud::before,.af-cloud::after{content:'';position:absolute;background:inherit;border-radius:50%}",
    ".af-cloud::before{width:38px;height:38px;left:16px;top:-16px}.af-cloud::after{width:28px;height:28px;left:48px;top:-9px}",
    ":root[data-theme='dark'] .af-cloud{background:rgba(180,205,255,.18)}",
    "@keyframes af-drift{from{transform:translateX(-20vw)}to{transform:translateX(125vw)}}",
    /* ฝูงบิน 5 ลำ ทิ้งควันแดง-ขาว-น้ำเงิน */
    ".af-flight{position:fixed;left:0;width:0;height:0;z-index:2;pointer-events:none;animation:af-fly 17s linear infinite}",
    "@keyframes af-fly{from{transform:translateX(-30vw)}to{transform:translateX(125vw)}}",
    "body.af-boom .af-flight{animation-duration:4.2s}",
    ".af-jet{position:absolute;width:54px;height:43px;margin:-21px 0 0 -54px}",
    ".af-jet svg{width:100%;height:100%;display:block}",
    ".af-jet svg path,.af-jet svg ellipse{fill:var(--af-jet)}",
    ".af-trail{position:absolute;right:48px;top:50%;width:46vw;height:3px;margin-top:-1.5px;border-radius:3px;filter:blur(.8px);opacity:.8}",
    ".af-trail.w{background:linear-gradient(to left,rgba(255,255,255,.95),rgba(255,255,255,0))}",
    ".af-trail.r{background:linear-gradient(to left,rgba(226,58,70,.95),rgba(226,58,70,0))}",
    ".af-trail.b{background:linear-gradient(to left,rgba(40,90,230,.95),rgba(40,90,230,0))}",
    ":root:not([data-theme='dark']) .af-trail.w{background:linear-gradient(to left,rgba(120,135,170,.9),rgba(120,135,170,0))}",
    /* เลข 90 เขียนด้วยควันบนฟ้า */
    /* เลข 90 อยู่หลังเนื้อหา มุมซ้ายบน ไม่ทับการ์ด/ข้อความ */
    ".af-90{position:fixed;left:3vw;top:8vh;width:min(28vw,220px);height:calc(min(28vw,220px) * .59);z-index:-1;pointer-events:none;opacity:0;overflow:visible}",
    ".af-90 text{font-family:system-ui,'Noto Sans Thai',sans-serif;font-weight:900;fill:rgba(255,255,255,.9);stroke:var(--af-gold);stroke-width:2.6;paint-order:stroke}",
    ":root:not([data-theme='dark']) .af-90 text{fill:rgba(255,255,255,.96);stroke:#c8920a}",
    ".af-90.go{animation:af-write 6.4s ease-in-out 1 forwards}",
    "@keyframes af-write{0%{opacity:0;clip-path:inset(0 100% 0 0)}8%{opacity:1}38%{clip-path:inset(0 0 0 0)}80%{opacity:1;clip-path:inset(0 0 0 0)}100%{opacity:0;clip-path:inset(0 0 0 0)}}",
    /* ฉากล่าง: สนามบินยามเย็น */
    ".af-ground{position:fixed;left:0;right:0;bottom:0;height:140px;pointer-events:none;z-index:3;overflow:hidden}",
    ".af-ground svg.apron{position:absolute;left:0;bottom:0;width:100%;height:60px}",
    ".af-parked{position:absolute;bottom:20px;width:96px;height:36px}",
    ".af-parked svg{width:100%;height:100%;display:block}",
    ".af-parked path{fill:var(--af-jet);opacity:.92}",
    ".af-hangar{position:absolute;left:1.5vw;bottom:14px;width:150px;height:64px}",
    ".af-hangar svg{width:100%;height:100%}",
    ".af-lamp{animation:af-tw 2.2s ease-in-out infinite alternate}",
    ".af-lamp:nth-child(2n){animation-delay:-.8s}.af-lamp:nth-child(3n){animation-delay:-1.5s}",
    "@keyframes af-tw{from{opacity:.3}to{opacity:1}}",
    /* แบนเนอร์ */
    ".af-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(13,42,107,.2),transparent 50%,rgba(242,194,48,.22) 100%)}",
    ".af-banner .af-ico{font-size:1.6rem;line-height:1}",
    ".af-banner .af-txt{flex:1;min-width:180px}.af-banner.af-compact{margin:16px 24px 0;box-shadow:none}.af-banner.af-compact .af-txt{min-width:140px}",
    ".af-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:5px}",
    ".af-tags b{display:inline-block;font-weight:800;font-size:.86rem;letter-spacing:.1em;line-height:1.5;padding:1px 9px;color:#ffe9a3;",
    "background:linear-gradient(135deg,#071a47,#13398f);border:1px solid var(--af-gold);box-shadow:0 0 12px rgba(242,194,48,.45)}",
    ".af-tags .th{font-weight:700;font-size:.95rem;color:var(--text,#1a1a1a)}",
    ".af-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".af-warn{margin-top:4px}",
    ".af-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}",
    ".af-chips i{font-style:normal;font-size:.72rem;line-height:1;padding:4px 9px;border-radius:999px;color:#ffe9a3;background:#0d2a6b;border:1px solid rgba(242,194,48,.6)}",
    ".af-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".af-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".af-btn.f{border:1px solid var(--af-gold);background:#0d2a6b;color:#ffe9a3}.af-btn.f:hover{box-shadow:0 0 14px rgba(242,194,48,.6)}",
    ".af-btn.n{border:1px solid #9a1b27;background:var(--af-red);color:#fff}.af-btn.n:hover{box-shadow:0 0 14px rgba(226,58,70,.55)}",
    ".af-btn:hover{transform:translateY(-1px)}.af-btn:active{transform:scale(.97)}",
    ".af-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".af-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".af-msg{position:fixed;left:50%;bottom:156px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#0d2a6b;color:#ffe9a3;border:1px solid var(--af-gold);box-shadow:0 0 16px rgba(242,194,48,.45);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".af-msg.show{opacity:1}",
    "@media(max-width:520px){.af-banner{margin-top:-16px}.af-parked{width:70px;height:26px}.af-hangar{width:100px;height:44px}.af-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.af-flight,.af-cloud,.af-lamp{animation:none}.af-flight{display:none}.af-90{display:none}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "af-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- ภาพวาด (SVG) ---------------- */
  // เครื่องบินขับไล่มองจากด้านบน (หัวชี้ไปทางขวา) ปีกสามเหลี่ยม
  var JET_TOP =
    '<svg viewBox="0 0 54 43" aria-hidden="true">' +
    '<path d="M2 21.5 Q12 19.4 34 18.8 L50 20.6 L52 21.5 L50 22.4 L34 24.2 Q12 23.6 2 21.5Z"/>' +
    '<path d="M36 19.6 L14 2.6 L11 3.2 L18 19.6Z"/><path d="M36 23.4 L14 40.4 L11 39.8 L18 23.4Z"/>' +
    '<path d="M14 19.6 L5 12.4 L3.6 13 L8 19.6Z"/><path d="M14 23.4 L5 30.6 L3.6 30 L8 23.4Z"/>' +
    '<ellipse cx="38" cy="21.5" rx="4.2" ry="1.4" style="opacity:.55"/>' +
    '</svg>';

  // เครื่องบินจอดมองด้านข้าง
  var JET_SIDE =
    '<svg viewBox="0 0 64 24" aria-hidden="true">' +
    '<path d="M2 14.4 L18 11.4 L42 10.4 L56 12.6 L62 14.2 L56 15.8 L40 16.8 L18 16.8Z"/>' +
    '<path d="M9 13 L5.5 1.8 L13.5 1.8 L23 11.2Z"/><path d="M40 10.4 Q46 6.2 50 11.6Z"/><path d="M24 14.6 L35 14.6 L30 20.4 L21 20.4Z"/>' +
    '<path d="M34 16.8 L46 16.8 L45 21.6 L36 21.6Z"/></svg>';

  var HANGAR_SVG =
    '<svg viewBox="0 0 150 64" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M2 64 V30 Q75 -18 148 30 V64Z" fill="#0d2a6b" opacity=".9"/>' +
    '<path d="M2 30 Q75 -18 148 30" fill="none" stroke="#f2c230" stroke-width="1.6" opacity=".8"/>' +
    '<rect x="62" y="30" width="26" height="34" fill="#071a47"/><g fill="#ffd54a">' +
    '<circle class="af-lamp" cx="20" cy="46" r="1.6"/><circle class="af-lamp" cx="36" cy="40" r="1.6"/><circle class="af-lamp" cx="112" cy="40" r="1.6"/><circle class="af-lamp" cx="128" cy="46" r="1.6"/><circle class="af-lamp" cx="75" cy="22" r="1.8"/></g></svg>';

  function apronSvg() {
    var s = '<svg class="apron" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="0" y="34" width="1000" height="26" fill="#0d2a6b" opacity=".72"/><rect x="0" y="34" width="1000" height="2.4" fill="#f2c230" opacity=".7"/>';
    for (var x = 20; x < 1000; x += 64) s += '<rect x="' + x + '" y="47" width="32" height="2.6" fill="#fff" opacity=".75"/>';
    s += '<g fill="#ffd54a">';
    for (var k = 0; k < 24; k++) s += '<circle class="af-lamp" cx="' + (20 + k * 42) + '" cy="38" r="1.3"/>';
    return s + '</g></svg>';
  }

  function flightHtml(topVh, scale, delay) {
    var pos = [[0, 0, "w"], [-30, -20, "r"], [-30, 20, "r"], [-60, -40, "b"], [-60, 40, "b"]], h = "";
    pos.forEach(function (p) {
      h += '<div class="af-jet" style="left:' + p[0] + 'px;top:' + p[1] + 'px">' + '<span class="af-trail ' + p[2] + '"></span>' + JET_TOP + '</div>';
    });
    return '<div class="af-flight" style="top:' + topVh + 'vh;animation-delay:' + delay + 's;transform-origin:0 0"><div style="transform:scale(' + scale + ');transform-origin:0 0">' + h + '</div></div>';
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("af-on");

    var layer = document.createElement("div");
    layer.className = "af-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="af-sky"></div>';
    document.body.insertBefore(layer, document.body.firstChild);
    [[8, 16, 80, 70], [28, 40, 100, 95], [18, 62, 70, 120]].forEach(function (c, k) {
      var cl = document.createElement("span");
      cl.className = "af-cloud";
      cl.style.top = c[0] + "vh"; cl.style.left = c[1] + "vw"; cl.style.width = c[2] + "px";
      cl.style.animationDuration = c[3] + "s"; cl.style.animationDelay = (-k * 24) + "s";
      layer.appendChild(cl);
    });

    var fx = document.createElement("div");
    fx.setAttribute("aria-hidden", "true");
    fx.innerHTML = (still ? "" : flightHtml(14, 0.9, -3) + flightHtml(30, 0.62, -11)) +
      '<svg class="af-90" viewBox="0 0 220 130" aria-hidden="true"><text x="110" y="112" text-anchor="middle" font-size="130">90</text></svg>';
    while (fx.firstChild) document.body.appendChild(fx.firstChild);
    var sky90 = document.querySelector(".af-90");
    function write90() {
      if (!sky90) return;
      sky90.classList.remove("go"); void sky90.getBoundingClientRect(); sky90.classList.add("go");
    }

    var ground = document.createElement("div");
    ground.className = "af-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = apronSvg() + '<div class="af-hangar">' + HANGAR_SVG + '</div>' +
      '<div class="af-parked" style="left:21vw">' + JET_SIDE + '</div>' +
      '<div class="af-parked" style="left:36vw;bottom:24px;transform:scale(.88)">' + JET_SIDE + '</div>' +
      '<div class="af-parked" style="right:12vw">' + JET_SIDE + '</div>';
    document.body.appendChild(ground);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var d = FESTIVAL.days[day];
    var banner = document.createElement("div");
    banner.className = "af-banner" + (slot ? " af-compact" : "");
    banner.innerHTML =
      '<span class="af-ico" aria-hidden="true">✈️</span>' +
      '<div class="af-txt"><div class="af-tags"><b>' + FESTIVAL.title + '</b><span class="th">' + FESTIVAL.thai + '</span></div>' +
      '<small>' + d.show + '</small>' +
      '<span class="af-chips"><i>📍 ' + FESTIVAL.place + '</i><i>ประตูเปิด 07:00 น.</i><i>เลิกงาน ' + d.end + ' น.</i></span>' +
      '<small class="af-warn">' + FESTIVAL.note + '</small></div>' +
      (still ? "" : '<div class="af-btns"><button type="button" class="af-btn f">บินผ่าน ✈️</button><button type="button" class="af-btn n">Fly By No.90 ✨</button></div>') +
      '<button type="button" class="af-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var passLines = ["ขอให้ทุกเที่ยวบินและทุกเที่ยววิ่งปลอดภัย", "ขอให้เคสวันนี้ลงจอดนิ่ม ๆ", "Strengthening Air Sovereignty ✈️", "ขอให้ระบบบินสูงตลอดวัน"];
    var nineLines = ["90 ปีกองทัพอากาศ… ขอบคุณที่ปกป้องน่านฟ้า", "Towards Unbeatable Collaboration", "สุขสันต์วันครบรอบ 90 ปี กองทัพอากาศ"];
    var msg = document.createElement("div");
    msg.className = "af-msg";
    document.body.appendChild(msg);
    var msgTimer, boomTimer;
    function say(list) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.classList.add("show");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    }
    var bf = banner.querySelector(".af-btn.f"), bn = banner.querySelector(".af-btn.n");
    if (bf) bf.addEventListener("click", function () {
      document.body.classList.add("af-boom");
      clearTimeout(boomTimer); boomTimer = setTimeout(function () { document.body.classList.remove("af-boom"); }, 4400);
      say(passLines);
    });
    if (bn) bn.addEventListener("click", function () { write90(); say(nineLines); });
    if (!still) setTimeout(write90, 1200);

    banner.querySelector(".af-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      clearTimeout(boomTimer);
      [layer, ground, banner, msg, style, sky90].forEach(function (el) { if (el) el.remove(); });
      document.querySelectorAll(".af-flight").forEach(function (el) { el.remove(); });
      document.body.classList.remove("af-on", "af-boom");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
