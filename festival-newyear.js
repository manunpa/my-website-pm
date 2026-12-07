/* =====================================================================
   ลูกเล่นส่งท้ายปีเก่า ต้อนรับปีใหม่ 2570 (ชั่วคราว) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end
   - ก่อนเที่ยงคืน 31 ธ.ค.: นับถอยหลังสู่ปี 2570 / หลังเที่ยงคืน: "สวัสดีปีใหม่ 2570"
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=newyear ท้าย URL
     (เติม &ny=after เพื่อดูแบบหลังเที่ยงคืน)
   - เลิกใช้: ลบบรรทัด <script src="./festival-newyear.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start:    "2026-12-27T00:00:00+07:00",   // ต่อจากธีมคริสต์มาส
    end:      "2027-01-04T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดงถึง 3 ม.ค.)
    midnight: "2027-01-01T00:00:00+07:00",   // เวลาเปลี่ยนปี (เวลาไทย)
    year:     "2570"
  };

  var forced = window.NY_FORCE === true || /[?&]festival=newyear\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-newyear-2570-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var previewAfter = forced && /[?&]ny=after\b/.test(location.search);
  var midnight = Date.parse(FESTIVAL.midnight);
  function isNewYear() { return previewAfter || Date.now() >= midnight; }

  var css = [
    ":root{--ny-gold:#e0a526;--ny-sky:rgba(40,60,140,.14)}",
    ":root[data-theme='dark']{--ny-sky:rgba(60,80,180,.22)}",
    ".ny-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".ny-sky{position:absolute;inset:0;background:radial-gradient(1200px 600px at 50% -15%,var(--ny-sky),transparent 70%)}",
    ".ny-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}",
    ".ny-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(90deg,rgba(224,165,38,.14),transparent 60%)}",
    ".ny-banner .ny-ico{font-size:1.6rem;line-height:1}",
    ".ny-banner .ny-txt{flex:1;min-width:180px}.ny-banner.ny-compact{margin:16px 24px 0;box-shadow:none}.ny-banner.ny-compact .ny-txt{min-width:140px}",
    ".ny-banner b{display:block;font-weight:600;font-size:1rem;color:var(--ny-gold)}",
    ".ny-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem;font-variant-numeric:tabular-nums}",
    ".ny-count{display:flex;gap:6px;margin-top:6px}",
    ".ny-count span{min-width:44px;padding:4px 6px;border-radius:8px;text-align:center;background:rgba(224,165,38,.12);font-variant-numeric:tabular-nums;line-height:1.1}",
    ".ny-count span i{display:block;font-style:normal;font-weight:700;font-size:1rem;color:var(--text,#1a1a1a)}",
    ".ny-count span em{display:block;font-style:normal;font-size:.68rem;color:var(--muted,#7a7a75)}",
    ".ny-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;",
    "border:1px solid var(--ny-gold);background:var(--ny-gold);color:#fff;transition:transform .2s}",
    ".ny-btn:hover{transform:translateY(-1px)}.ny-btn:active{transform:scale(.97)}",
    ".ny-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".ny-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    /* ฉากล่าง: ทุ่งหญ้าโปร่งแสง + แพะน้อยปีมะแม + กระดาษสีร่วงช้า ๆ */
    "body.ny-on{padding-bottom:130px}",
    ".ny-ground{position:fixed;left:0;right:0;bottom:0;height:130px;pointer-events:none;z-index:3}",
    ".ny-ground svg.hills{position:absolute;left:0;bottom:0;width:100%;height:100%}",
    ".ny-flower{animation:ny-tw 2.6s ease-in-out infinite alternate}",
    ".ny-flower:nth-child(3n){animation-delay:-1.1s}.ny-flower:nth-child(4n){animation-delay:-1.9s}",
    "@keyframes ny-tw{from{opacity:.35}to{opacity:1}}",
    ".ny-goat{position:absolute;bottom:20px;width:104px;height:104px;transform-origin:50% 100%;animation:ny-bob 2.4s ease-in-out infinite}",
    ".ny-goat svg{width:100%;height:100%;overflow:visible}",
    ".ny-goat.big{right:5vw}.ny-goat.kid{right:calc(5vw + 98px);width:62px;height:62px;bottom:16px;animation-delay:-1.1s}",
    ".ny-goat.kid svg{transform:scaleX(-1)}",
    "@keyframes ny-bob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-4px) rotate(1.5deg)}}",
    "body.ny-hop .ny-goat{animation:ny-hop .7s ease-out 2}",
    "@keyframes ny-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-34px) rotate(-6deg)}}",
    ".ny-tail{transform-origin:12px 66px;animation:ny-wag .7s ease-in-out infinite alternate}",
    "@keyframes ny-wag{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}",
    ".ny-confetti{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden}",
    ".ny-conf{position:absolute;top:-16px;width:7px;height:12px;opacity:.85;animation:ny-fall linear infinite}",
    "@keyframes ny-fall{0%{transform:translate(0,-16px) rotate(0)}100%{transform:translate(var(--cx),108vh) rotate(var(--cr))}}",
    "@media(max-width:520px){.ny-goat{width:76px;height:76px}.ny-goat.kid{width:46px;height:46px;right:calc(5vw + 70px)}}",
    "@media(prefers-reduced-motion:reduce){.ny-flower,.ny-goat,.ny-tail{animation:none}.ny-confetti{display:none}}",
    ".ny-msg{position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:var(--surface,#fff);border:1px solid var(--line,#e2e2de);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".ny-msg.show{opacity:1}",
    "@media(max-width:520px){.ny-banner{margin-top:-16px}.ny-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "ny-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- พลุ (canvas) ---------------- */
  var canvas, ctx, parts = [], rafId = null, autoTimer = null, W = 0, H = 0, dpr = 1;
  var COLORS = ["#ffd54a", "#ff6b6b", "#6bc3ff", "#b07cff", "#5ee0a0", "#ffffff", "#ff9f43"];
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(x, y, big) {
    var color = COLORS[Math.floor(Math.random() * COLORS.length)];
    var n = big ? 70 : 46, speed = big ? 4.2 : 3.2;
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n + Math.random() * .1, v = speed * (.55 + Math.random() * .45);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: .012 + Math.random() * .01,
                   color: Math.random() < .2 ? "#ffffff" : color, r: 1.4 + Math.random() * 1.2 });
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  }
  function tick() {
    ctx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vx *= .985; p.vy = p.vy * .985 + .045; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life) * .9;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    rafId = parts.length ? requestAnimationFrame(tick) : null;
  }
  // จุดพลุบนท้องฟ้าส่วนบน (สูงกว่าเนื้อหาหลัก) เป็นระยะ ๆ
  function randomBurst(big) { burst(W * (.1 + Math.random() * .8), H * (.08 + Math.random() * .3), big); }
  function scheduleAuto() {
    autoTimer = setTimeout(function () {
      if (!document.hidden) randomBurst(false);
      scheduleAuto();
    }, (isNewYear() ? 1600 : 3200) + Math.random() * 2400);
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  // ปีมะแม (ปีแพะ) 2570: แพะน้อยวาดเอง ขนครีม เขาทอง ผ้าพันคอแดง-ทอง หางกระดิก
  var GOAT_SVG =
    '<svg viewBox="0 0 110 110" aria-hidden="true">' +
    '<g stroke="#8a5a2b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M30 100 V82 M44 100 V82 M74 100 V82 M88 100 V82" fill="none" stroke-width="5"/>' +
    '<g fill="#6b4220" stroke="none"><rect x="27" y="96" width="7" height="5" rx="1.5"/><rect x="41" y="96" width="7" height="5" rx="1.5"/><rect x="71" y="96" width="7" height="5" rx="1.5"/><rect x="85" y="96" width="7" height="5" rx="1.5"/></g>' +
    '<path class="ny-tail" d="M14 68 C6 62 6 54 12 52 C14 58 18 62 22 64Z" fill="#fff6e3"/>' +
    '<ellipse cx="54" cy="70" rx="38" ry="22" fill="#fff6e3"/>' +
    '<path d="M70 62 C78 50 84 40 90 30 C94 28 100 30 102 36 C104 44 98 50 94 56 C90 66 84 74 76 80Z" fill="#fff6e3"/>' +
    '<circle cx="94" cy="36" r="14" fill="#fff6e3"/>' +
    '<path d="M86 24 C80 12 84 4 92 2 C90 8 92 14 96 18" fill="none" stroke="#e0a526" stroke-width="3.2"/>' +
    '<path d="M98 22 C102 10 110 8 112 14 C106 14 104 18 102 24" fill="none" stroke="#e0a526" stroke-width="3.2"/>' +
    '<path d="M104 40 C112 38 114 44 108 48 C106 46 105 43 104 40Z" fill="#fff6e3"/>' +
    '<path d="M96 48 C98 56 96 62 94 66 C92 60 92 54 92 50Z" fill="#f4e2bd"/>' +
    '<path d="M66 60 C72 56 80 54 86 56 L88 64 C80 66 72 68 66 70Z" fill="#d93a3a"/>' +
    '<path d="M66 60 C72 56 80 54 86 56 M68 66 C74 64 80 62 88 62" fill="none" stroke="#e0a526" stroke-width="2"/>' +
    '</g>' +
    '<circle cx="97" cy="33" r="2.2" fill="#3a2410"/><circle cx="97.8" cy="32.2" r=".7" fill="#fff"/>' +
    '<circle cx="104" cy="41" r="1.2" fill="#8a5a2b"/>' +
    '<ellipse cx="92" cy="40" rx="3.4" ry="2" fill="#ffb3a7" opacity=".7"/>' +
    '<path d="M40 64 q6 -6 12 0 M54 60 q6 -6 12 0 M30 72 q6 -6 12 0" fill="none" stroke="#e8d3a8" stroke-width="2"/>' +
    '</svg>';

  // ทุ่งหญ้า/เนินเขาโปร่งแสง + ดอกไม้ทองระยิบ (ไม่ทึบ ให้เห็นเนื้อหาด้านหลัง)
  function hillsSvg() {
    var s = '<svg class="hills" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 130 V78 C120 52 240 56 360 72 C480 88 600 56 720 54 C840 52 920 66 1000 60 V130Z" fill="#7fd6a8" opacity=".22"/>' +
      '<path d="M0 130 V100 C140 80 260 96 400 92 C540 88 660 70 800 84 C880 92 950 90 1000 86 V130Z" fill="#e0a526" opacity=".18"/>' +
      '<path d="M0 130 V116 C150 104 300 118 460 112 C620 106 780 100 1000 112 V130Z" fill="#5fbf8f" opacity=".26"/><g>';
    var cols = ["#ffd54a", "#ff8fa3", "#ffffff", "#ffb347"];
    for (var i = 0; i < 34; i++) {
      s += '<circle class="ny-flower" cx="' + (10 + Math.random() * 980).toFixed(0) + '" cy="' + (108 + Math.random() * 18).toFixed(0) +
           '" r="' + (1.6 + Math.random() * 1.4).toFixed(1) + '" fill="' + cols[i % cols.length] + '"/>';
    }
    return s + '</g></svg>';
  }

  function build() {
    document.body.classList.add("ny-on");
    var layer = document.createElement("div");
    layer.className = "ny-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="ny-sky"></div>';
    document.body.insertBefore(layer, document.body.firstChild);

    var ground = document.createElement("div");
    ground.className = "ny-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = hillsSvg() + '<div class="ny-goat kid">' + GOAT_SVG + '</div><div class="ny-goat big">' + GOAT_SVG + '</div>';
    document.body.appendChild(ground);

    var confetti = document.createElement("div");
    confetti.className = "ny-confetti";
    confetti.setAttribute("aria-hidden", "true");
    if (!still) {
      var cc = ["#ffd54a", "#ff6b6b", "#6bc3ff", "#b07cff", "#5ee0a0", "#ff9f43"];
      for (var ci = 0; ci < 26; ci++) {
        var c = document.createElement("span");
        c.className = "ny-conf";
        c.style.left = (Math.random() * 100) + "vw";
        c.style.background = cc[ci % cc.length];
        c.style.setProperty("--cx", (Math.random() * 120 - 60) + "px");
        c.style.setProperty("--cr", (360 + Math.random() * 540) + "deg");
        c.style.animationDuration = (9 + Math.random() * 9) + "s";
        c.style.animationDelay = (-Math.random() * 18) + "s";
        confetti.appendChild(c);
      }
    }
    document.body.appendChild(confetti);

    if (!still) {
      canvas = document.createElement("canvas");
      canvas.className = "ny-canvas";
      canvas.setAttribute("aria-hidden", "true");
      ctx = canvas.getContext("2d");
      document.body.appendChild(canvas);
      resize();
      window.addEventListener("resize", resize);
      setTimeout(function () { randomBurst(true); }, 600);
      scheduleAuto();
    }

    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "ny-banner" + (slot ? " ny-compact" : "");
    banner.innerHTML =
      '<span class="ny-ico" aria-hidden="true">🎆</span>' +
      '<div class="ny-txt"><b class="ny-title"></b><small class="ny-sub"></small><div class="ny-count"></div></div>' +
      (still ? "" : '<button type="button" class="ny-btn">จุดพลุ 🎇</button>') +
      '<button type="button" class="ny-x" aria-label="ซ่อนลูกเล่นเทศกาล" title="ซ่อนลูกเล่นเทศกาล">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var titleEl = banner.querySelector(".ny-title"), subEl = banner.querySelector(".ny-sub"), countEl = banner.querySelector(".ny-count");
    var wasNewYear = null, clockTimer;
    function render() {
      var ny = isNewYear();
      if (ny !== wasNewYear) {
        var crossedMidnight = wasNewYear === false && ny;   // เปิดหน้าค้างไว้จนถึงเที่ยงคืนพอดี
        wasNewYear = ny;
        if (ny) {
          titleEl.textContent = "สวัสดีปีมะแม " + FESTIVAL.year + " 🐐🎉";
          subEl.textContent = "Happy New Year 2027 · ปีมะแม (ปีแพะ) ขอให้ปีนี้งานราบรื่นนุ่มนวล สุขภาพแข็งแรง";
          countEl.style.display = "none";
          if (!still && crossedMidnight && canvas) { for (var k = 0; k < 6; k++) setTimeout(function () { randomBurst(true); }, k * 350); }
        } else {
          titleEl.textContent = "ส่งท้ายปีเก่า ต้อนรับปีมะแม " + FESTIVAL.year + " 🐐";
          subEl.textContent = "นับถอยหลังสู่เที่ยงคืน 31 ธันวาคม (เวลาไทย) · ปีมะแม = ปีแพะ";
          countEl.style.display = "";
        }
      }
      if (!ny) {
        var ms = Math.max(0, midnight - Date.now()), s = Math.floor(ms / 1000);
        var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
        countEl.innerHTML = '<span><i>' + d + '</i><em>วัน</em></span><span><i>' + pad(h) + '</i><em>ชม.</em></span>' +
                            '<span><i>' + pad(m) + '</i><em>นาที</em></span><span><i>' + pad(sec) + '</i><em>วินาที</em></span>';
      }
    }
    render();
    clockTimer = setInterval(render, 1000);

    var wishes = ["ขอให้ปีใหม่ไม่มีเคสค้าง", "ขอให้ GPS ออนไลน์ครบทุกคันตลอดปี", "ขอให้ทุกเที่ยววิ่งถึงปลายทางปลอดภัย",
                  "ขอให้ระบบเสถียรตลอดปี", "ขอให้สุขภาพแข็งแรงทั้งทีม", "ขอให้โบนัสมาเต็ม ๆ",
                  "ปีมะแมนี้ ขอให้ทุกอย่างนุ่มนวลเหมือนขนแกะ 🐐", "ขอให้ก้าวกระโดดได้สูงเหมือนแพะน้อย 🐐", "ขอให้ปีมะแมเป็นปีที่ราบรื่นของทุกคน 🐐"];
    var msg = document.createElement("div");
    msg.className = "ny-msg";
    document.body.appendChild(msg);
    var msgTimer;
    var btn = banner.querySelector(".ny-btn");
    if (btn) btn.addEventListener("click", function () {
      for (var k = 0; k < 3; k++) setTimeout(function () { randomBurst(true); }, k * 250);
      document.body.classList.remove("ny-hop"); void document.body.offsetWidth; document.body.classList.add("ny-hop");
      setTimeout(function () { document.body.classList.remove("ny-hop"); }, 1500);
      msg.textContent = "🎆 " + wishes[Math.floor(Math.random() * wishes.length)];
      msg.classList.add("show");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
    });

    banner.querySelector(".ny-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      clearInterval(clockTimer); clearTimeout(autoTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      [layer, ground, confetti, canvas, banner, msg, style].forEach(function (el) { if (el) el.remove(); });
      document.body.classList.remove("ny-on", "ny-hop");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
