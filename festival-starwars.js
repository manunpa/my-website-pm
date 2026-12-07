/* =====================================================================
   ลูกเล่นหนัง Star Wars: A New Hope (สตาร์ วอร์ส ความหวังใหม่) ฉลองครบรอบ 50 ปี
   สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - ฉายซ้ำในโรงภาพยนตร์ไทย 18 ก.พ. 2570 (18 FEB 2027)
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (11 – 18 ก.พ.)
   - ข้อความนับถอยหลังและคำทักทายประจำวันเปลี่ยนตามวัน
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=starwars ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-starwars.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพประกอบวาดเองทั้งหมด (ดาวมรณะ ยานรบ ดาวสองดวงของทาทูอีน หุ่นยนต์ ไลต์เซเบอร์)
     ไม่ใช้ภาพ/โลโก้ทางการของหนัง ส่วนโลโก้โรงหนัง Major / SF เป็นของจริง
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2027-02-11T00:00:00+07:00",   // ต่อจาก Narnia (5 – 10 ก.พ.)
    end:   "2027-02-19T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 11 – 18 ก.พ.)
    release: "2027-02-18T00:00:00+07:00",
    title: "STAR WARS",
    title2: "A NEW HOPE",
    thai:  "สตาร์ วอร์ส ความหวังใหม่"
  };

  var forced = window.SW_FORCE === true || /[?&]festival=starwars\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-starwars-2570-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // นับวันถึงวันเข้าฉาย (ตามวันเวลาไทย)
  var thaiDay = Math.floor((Date.now() + 7 * 3600 * 1000) / 86400000);
  var relDay = Math.floor((Date.parse(FESTIVAL.release) + 7 * 3600 * 1000) / 86400000);
  var left = Math.max(0, relDay - thaiDay);
  if (forced && !(now >= Date.parse(FESTIVAL.start) && now < Date.parse(FESTIVAL.end))) left = 5;
  var countText = left === 0 ? "วันนี้เข้าฉายแล้ว!" : left === 1 ? "พรุ่งนี้เข้าฉาย!" : "อีก " + left + " วันเข้าฉาย";

  // คำทักทายประจำวัน (ตามจำนวนวันที่เหลือ)
  var DAILY = {
    7: "เหลืออีกหนึ่งสัปดาห์ ชาร์จพลังฟอร์ซให้เต็มไว้ก่อน",
    6: "เริ่มนับถอยหลัง ฮัมเพลงธีมหลักในใจได้เลย",
    5: "ซ้อมสะบัดไลต์เซเบอร์ในใจไว้ก่อนนะ",
    4: "ใกล้แล้ว ถึงเวลาจองที่นั่งรอบแรก",
    3: "อีกสามวัน ฟอร์ซเริ่มแรงขึ้นทุกที",
    2: "อีกแค่สองวัน ยานพร้อมออกจากท่าแล้ว",
    1: "พรุ่งนี้แล้ว! เตรียมตั๋วกับชุดคอสเพลย์ให้พร้อม",
    0: "วันนี้เลย! ขอให้ฟอร์ซสถิตอยู่กับทุกคน"
  };
  var dailyText = DAILY[left] || DAILY[7];

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--sw-sky:rgba(40,70,170,.22);--sw-sun:rgba(255,150,60,.3)}",
    ":root[data-theme='dark']{--sw-sky:rgba(70,110,230,.3);--sw-sun:rgba(255,140,50,.26)}",
    "body.sw-on{padding-bottom:140px}",
    ".sw-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".sw-sky{position:absolute;inset:0;background:radial-gradient(1000px 560px at 50% -12%,var(--sw-sky),transparent 72%),radial-gradient(900px 420px at 12% 112%,var(--sw-sun),transparent 70%)}",
    ".sw-star{position:absolute;border-radius:50%;background:#9dbaff;box-shadow:0 0 6px 1px rgba(70,110,255,.8);opacity:.3;animation:sw-tw ease-in-out infinite alternate}",
    "@keyframes sw-tw{from{opacity:.12;transform:scale(.7)}to{opacity:.95;transform:scale(1.15)}}",
    /* ดาวมรณะ */
    ".sw-ds{position:absolute;top:5vh;right:4vw;width:150px;height:150px;opacity:.6;animation:sw-drift 14s ease-in-out infinite alternate}",
    "@keyframes sw-drift{from{transform:translate(0,0)}to{transform:translate(-10px,8px)}}",
    ".sw-ds svg{width:100%;height:100%;display:block;overflow:visible}",
    ".sw-dish{animation:sw-glow 2.2s ease-in-out infinite alternate}",
    "@keyframes sw-glow{from{opacity:.5}to{opacity:1}}",
    "body.sw-charge .sw-dish{animation:sw-charge .18s linear infinite alternate}",
    "@keyframes sw-charge{from{opacity:.4}to{opacity:1;filter:drop-shadow(0 0 6px #6dff6d)}}",
    /* มิลเลนเนียม ฟอลคอน */
    ".sw-falcon{position:absolute;top:26vh;left:0;width:78px;height:52px;opacity:0;animation:sw-falcon 46s linear infinite;animation-delay:6s}",
    ".sw-falcon svg{width:100%;height:100%;display:block;overflow:visible}",
    "@keyframes sw-falcon{0%{transform:translate(-12vw,8vh) rotate(6deg);opacity:0}5%{opacity:.85}50%{transform:translate(48vw,-6vh) rotate(-4deg)}92%{opacity:.85}100%{transform:translate(108vw,6vh) rotate(5deg);opacity:0}}",
    /* ฉากล่าง: ทาทูอีน */
    ".sw-ground{position:fixed;left:0;right:0;bottom:0;height:130px;pointer-events:none;z-index:-1;overflow:hidden}",
    ".sw-ground svg.dunes{position:absolute;left:0;bottom:0;width:100%;height:78px}",
    ".sw-sun1,.sw-sun2{position:absolute;border-radius:50%;background:radial-gradient(circle,#fffbe0 0%,#ffd36a 38%,#ff9a3a 62%,rgba(255,140,40,0) 74%);animation:sw-pulse 5s ease-in-out infinite alternate}",
    ".sw-sun1{left:9vw;bottom:38px;width:64px;height:64px}",
    ".sw-sun2{left:calc(9vw + 58px);bottom:44px;width:40px;height:40px;animation-delay:-2s}",
    "@keyframes sw-pulse{from{opacity:.75;transform:scale(.96)}to{opacity:1;transform:scale(1.06)}}",
    ".sw-hut{position:absolute;left:44vw;bottom:14px;width:84px;height:46px}",
    ".sw-hut svg{width:100%;height:100%;display:block;overflow:visible}",
    ".sw-droids{position:absolute;left:0;bottom:12px;display:flex;align-items:flex-end;gap:6px;animation:sw-walk 52s linear infinite}",
    "@keyframes sw-walk{0%{transform:translateX(-14vw)}100%{transform:translateX(108vw)}}",
    ".sw-c3{width:24px;height:54px;animation:sw-bob .7s ease-in-out infinite alternate}",
    ".sw-r2{width:26px;height:34px;animation:sw-bob .5s ease-in-out infinite alternate}",
    ".sw-droids svg{width:100%;height:100%;display:block;overflow:visible}",
    "@keyframes sw-bob{from{transform:translateY(0) rotate(-1.5deg)}to{transform:translateY(-2px) rotate(1.5deg)}}",
    /* เครื่องบินรบผ่านจอ */
    ".sw-flyby{position:fixed;left:0;width:300px;height:60px;z-index:2;pointer-events:none;animation:sw-fly linear 1 forwards}",
    "@keyframes sw-fly{from{transform:translateX(-340px)}to{transform:translateX(calc(100vw + 40px))}}",
    ".sw-tie{position:absolute;left:0;top:12px;width:30px;height:34px}",
    ".sw-xw{position:absolute;left:226px;top:8px;width:64px;height:40px;animation:sw-roll 1.2s ease-in-out infinite alternate}",
    "@keyframes sw-roll{from{transform:rotate(-5deg)}to{transform:rotate(6deg)}}",
    ".sw-tie svg,.sw-xw svg{width:100%;height:100%;display:block;overflow:visible}",
    ".sw-bolt{position:absolute;left:34px;top:28px;width:20px;height:3px;border-radius:3px;background:#b8ffb8;box-shadow:0 0 6px 2px #43e843;opacity:0;animation:sw-bolt .85s linear infinite}",
    "@keyframes sw-bolt{0%{opacity:1;transform:translateX(0)}85%{opacity:.9}100%{opacity:0;transform:translateX(176px)}}",
    /* ไลต์เซเบอร์ */
    ".sw-saber{position:fixed;left:3vw;bottom:150px;width:16px;display:flex;flex-direction:column-reverse;align-items:center;z-index:4;pointer-events:none;transform-origin:50% 100%;animation:sw-swing 4.8s ease-in-out 1 forwards}",
    ".sw-hilt{width:12px;height:50px;border-radius:3px;background:linear-gradient(90deg,#8a8f9c,#e5e8ee,#6c7280)}",
    ".sw-hilt::before{content:'';display:block;height:8px;margin-top:10px;background:repeating-linear-gradient(#2b2f3a 0 2px,transparent 2px 4px)}",
    ".sw-blade{width:8px;height:38vh;border-radius:4px 4px 0 0;background:#fff;box-shadow:0 0 6px 2px var(--sc),0 0 20px 8px var(--sc),0 0 40px 14px var(--sg);transform-origin:50% 100%;animation:sw-ignite 4.8s ease-in-out 1 forwards}",
    "@keyframes sw-ignite{0%{transform:scaleY(0)}10%{transform:scaleY(1)}90%{transform:scaleY(1)}100%{transform:scaleY(0)}}",
    "@keyframes sw-swing{0%,10%{transform:rotate(0)}22%{transform:rotate(-16deg)}38%{transform:rotate(12deg)}54%{transform:rotate(-9deg)}70%{transform:rotate(5deg)}88%,100%{transform:rotate(0)}}",
    /* ไฮเปอร์สเปซ */
    ".sw-warp{position:fixed;inset:0;z-index:3;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(10,16,52,.15),rgba(6,10,40,.82) 85%);animation:sw-vig 1.9s ease-in-out 1 forwards}",
    "@keyframes sw-vig{0%{opacity:0}25%{opacity:1}75%{opacity:1}100%{opacity:0}}",
    ".sw-streak{position:fixed;left:50%;top:50%;height:2px;width:140px;border-radius:2px;z-index:4;pointer-events:none;transform-origin:0 50%;",
    "background:linear-gradient(to right,rgba(120,160,255,0),rgba(190,215,255,.95) 60%,#fff);box-shadow:0 0 6px 1px rgba(120,160,255,.8);opacity:0;animation:sw-streak ease-in 1 forwards}",
    "@keyframes sw-streak{0%{opacity:0;transform:rotate(var(--a)) translateX(24px) scaleX(.1)}20%{opacity:1}100%{opacity:1;transform:rotate(var(--a)) translateX(95vmax) scaleX(3.2)}}",
    ".sw-flash{position:fixed;inset:0;z-index:5;pointer-events:none;background:#fff;opacity:0;animation:sw-flash .5s ease-out 1 forwards}",
    "@keyframes sw-flash{0%{opacity:.85}100%{opacity:0}}",
    /* ซูเปอร์เลเซอร์ */
    ".sw-beam{position:fixed;height:10px;margin-top:-5px;border-radius:5px;z-index:4;pointer-events:none;transform-origin:0 50%;",
    "background:linear-gradient(to bottom,rgba(60,255,60,0),#d6ffd0 40%,#d6ffd0 60%,rgba(60,255,60,0));box-shadow:0 0 14px 4px rgba(60,255,60,.75);opacity:0;animation:sw-beam .95s ease-out 1 forwards}",
    "@keyframes sw-beam{0%{opacity:1;transform:rotate(var(--a)) scaleX(0)}28%{opacity:1;transform:rotate(var(--a)) scaleX(1)}80%{opacity:1;transform:rotate(var(--a)) scaleX(1)}100%{opacity:0;transform:rotate(var(--a)) scaleX(1)}}",
    ".sw-boom{position:fixed;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;z-index:4;pointer-events:none;background:radial-gradient(circle,#fff,#ffd36a 40%,rgba(255,110,30,.7) 62%,rgba(255,60,0,0) 75%);animation:sw-boom 1.1s ease-out 1 forwards}",
    "@keyframes sw-boom{0%{transform:scale(.2);opacity:1}60%{opacity:1}100%{transform:scale(7);opacity:0}}",
    ".sw-debris{position:fixed;width:5px;height:5px;border-radius:50%;z-index:4;pointer-events:none;background:#ffb347;box-shadow:0 0 6px 2px rgba(255,120,30,.9);animation:sw-deb ease-out 1 forwards}",
    "@keyframes sw-deb{0%{transform:translate(0,0);opacity:1}100%{transform:translate(var(--ex),var(--ey));opacity:0}}",
    "body.sw-shake .sw-banner{animation:sw-jig .09s linear 8}",
    "@keyframes sw-jig{0%,100%{transform:translate(0,0)}25%{transform:translate(-2px,1px)}75%{transform:translate(2px,-1px)}}",
    /* ข้อความเปิดเรื่อง */
    ".sw-crawl{position:fixed;inset:0;z-index:20;background:#000;overflow:hidden;cursor:pointer;animation:sw-fadein .6s ease-out 1 both}",
    "@keyframes sw-fadein{from{opacity:0}to{opacity:1}}",
    ".sw-crawl .bg{position:absolute;inset:0;background-image:radial-gradient(1.5px 1.5px at 12% 20%,#fff,transparent),radial-gradient(1px 1px at 38% 66%,#fff,transparent),radial-gradient(1.5px 1.5px at 64% 30%,#fff,transparent),radial-gradient(1px 1px at 82% 78%,#fff,transparent),radial-gradient(1px 1px at 24% 88%,#fff,transparent),radial-gradient(1.5px 1.5px at 92% 14%,#fff,transparent);background-size:340px 300px}",
    ".sw-crawl .intro{position:absolute;left:0;right:0;top:42%;text-align:center;color:#4aa3ff;font-size:clamp(1rem,2.6vw,1.5rem);padding:0 24px;animation:sw-intro 3.6s ease-in-out 1 forwards}",
    "@keyframes sw-intro{0%{opacity:0}18%,70%{opacity:1}100%{opacity:0}}",
    ".sw-crawl .stage{position:absolute;inset:0;perspective:380px;perspective-origin:50% 40%;opacity:0;animation:sw-fadein .1s linear 3.4s 1 forwards}",
    ".sw-crawl .scroll{position:absolute;left:50%;bottom:-10%;width:min(640px,86vw);margin-left:calc(min(640px,86vw) / -2);text-align:justify;color:#ffd84a;font-weight:700;font-size:clamp(1.15rem,3.2vw,1.9rem);line-height:1.6;transform-origin:50% 100%;transform:rotateX(26deg);animation:sw-roll-up 26s linear 3.4s 1 forwards}",
    ".sw-crawl .scroll h2{text-align:center;font-size:1.9em;letter-spacing:.12em;margin:0 0 .2em}.sw-crawl .scroll h3{text-align:center;margin:0 0 1.2em;font-size:1.05em}.sw-crawl .scroll p{margin:0 0 1em}",
    "@keyframes sw-roll-up{from{transform:rotateX(26deg) translateY(0)}to{transform:rotateX(26deg) translateY(-210vh)}}",
    ".sw-crawl .hint{position:absolute;right:16px;bottom:12px;font-size:.8rem;color:#8a8fa0}",
    /* แบนเนอร์ */
    ".sw-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(255,214,70,.28),transparent 50%,rgba(60,110,255,.24) 100%)}",
    ".sw-banner .sw-ico{font-size:1.6rem;line-height:1}",
    ".sw-banner .sw-txt{flex:1;min-width:200px}.sw-banner.sw-compact{margin:16px 24px 0;box-shadow:none}.sw-banner.sw-compact .sw-txt{min-width:140px}",
    ".sw-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px}",
    ".sw-tags b{display:inline-block;font-weight:900;font-size:.9rem;letter-spacing:.1em;line-height:1.5;padding:1px 9px}",
    ".sw-tags .t1{color:#ffd84a;background:#0b0f24;border:1px solid #ffd84a;box-shadow:0 0 10px rgba(255,216,74,.55)}",
    ".sw-tags .t2{color:#fff;background:linear-gradient(135deg,#2c5fd8,#142a78);border:1px solid #0b1a55;box-shadow:0 0 10px rgba(60,110,255,.55)}",
    ".sw-tags .t3{color:#2a1c00;background:linear-gradient(135deg,#ffe58a,#e0a91c);border:1px solid #a87500;border-radius:999px;font-size:.78rem;letter-spacing:.04em}",
    ".sw-th{font-weight:700;font-size:.95rem;color:var(--text,#1a1a1a)}",
    ".sw-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".sw-count{font-weight:700;color:#2f5fd0}",
    ".sw-day{margin-top:2px;font-style:italic}",
    ".sw-cin{display:flex;align-items:center;gap:8px;margin-top:6px}",
    ".sw-cin img{display:block;height:34px;width:auto;border-radius:6px}",
    ".sw-cin .sw-major{background:#fff;padding:1px 6px;border:1px solid #d9d9d4}",
    ".sw-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".sw-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".sw-btn.a{border:1px solid #1b4fc0;background:linear-gradient(135deg,#4a8dff,#1b4fc0);color:#fff}.sw-btn.a:hover{box-shadow:0 0 14px rgba(70,130,255,.75)}",
    ".sw-btn.b{border:1px solid #3b2a8a;background:linear-gradient(135deg,#7b5cff,#3b2a8a);color:#fff}.sw-btn.b:hover{box-shadow:0 0 14px rgba(130,100,255,.75)}",
    ".sw-btn.c{border:1px solid #1d7a1d;background:linear-gradient(135deg,#59d85a,#1d7a1d);color:#06240a}.sw-btn.c:hover{box-shadow:0 0 14px rgba(70,230,70,.7)}",
    ".sw-btn.d{border:1px solid #a87500;background:linear-gradient(135deg,#ffe58a,#e0a91c);color:#2a1c00}.sw-btn.d:hover{box-shadow:0 0 14px rgba(255,216,74,.8)}",
    ".sw-btn:hover{transform:translateY(-1px)}.sw-btn:active{transform:scale(.97)}",
    ".sw-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".sw-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".sw-msg{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:6;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#142a78;color:#fff;border:1px solid #0b1a55;box-shadow:0 0 16px rgba(60,110,255,.55);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".sw-msg.gold{background:#a87500;border-color:#6f4e00;box-shadow:0 0 16px rgba(255,216,74,.6)}",
    ".sw-msg.green{background:#1d7a1d;border-color:#0f4a0f;box-shadow:0 0 16px rgba(70,230,70,.55)}",
    ".sw-msg.show{opacity:1}",
    "@media(max-width:520px){.sw-banner{margin-top:-16px}.sw-ds{width:96px;height:96px}.sw-hut{display:none}.sw-sun1{width:46px;height:46px}.sw-sun2{left:calc(9vw + 42px);width:30px;height:30px}.sw-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.sw-star,.sw-ds,.sw-dish,.sw-falcon,.sw-sun1,.sw-sun2,.sw-droids,.sw-c3,.sw-r2{animation:none}.sw-droids{transform:translateX(30vw)}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "sw-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- ภาพวาด (SVG) ---------------- */
  // ดาวมรณะ: ร่องเส้นศูนย์สูตร + จานเลเซอร์
  var DEATHSTAR_SVG =
    '<svg viewBox="0 0 160 160" aria-hidden="true">' +
    '<defs><radialGradient id="swDs" cx=".34" cy=".3" r=".85"><stop offset="0" stop-color="#c3cadb"/><stop offset=".55" stop-color="#7a859e"/><stop offset="1" stop-color="#303a52"/></radialGradient></defs>' +
    '<circle cx="80" cy="80" r="76" fill="url(#swDs)"/>' +
    '<g fill="none" stroke="#1f2638" stroke-opacity=".5" stroke-linecap="round">' +
    '<path d="M6 79 Q80 95 154 79" stroke-width="3.2"/><path d="M8 86 Q80 102 152 86" stroke-width="1"/>' +
    '<path d="M18 52 Q80 66 142 52" stroke-width="1"/><path d="M20 112 Q80 126 140 112" stroke-width="1"/>' +
    '<path d="M44 12 Q52 80 40 148 M80 4 Q92 80 80 156 M118 14 Q108 80 120 146" stroke-width=".7"/></g>' +
    '<g fill="#1f2638" fill-opacity=".35"><rect x="30" y="68" width="6" height="3"/><rect x="52" y="72" width="8" height="3"/><rect x="92" y="74" width="7" height="3"/><rect x="124" y="70" width="6" height="3"/></g>' +
    '<circle cx="112" cy="50" r="19" fill="#4b546c"/><circle cx="112" cy="50" r="13" fill="#2c3448"/><circle cx="112" cy="50" r="8" fill="#3c465e"/>' +
    '<circle class="sw-dish" cx="112" cy="50" r="4.4" fill="#c8ffc0"/></svg>';

  // X-wing (มองจากด้านบน)
  var XWING_SVG =
    '<svg viewBox="0 0 80 50" aria-hidden="true">' +
    '<g fill="#d9deea" stroke="#7d879d" stroke-width="1" stroke-linejoin="round">' +
    '<path d="M30 23 L6 5 L10 3 L38 21Z"/><path d="M30 27 L6 45 L10 47 L38 29Z"/>' +
    '<path d="M40 22 L18 8 L22 6 L46 21Z" opacity=".9"/><path d="M40 28 L18 42 L22 44 L46 29Z" opacity=".9"/>' +
    '<path d="M4 25 L48 21 L78 25 L48 29Z"/></g>' +
    '<g fill="#e84a3a"><rect x="3" y="3" width="10" height="3" rx="1.5"/><rect x="3" y="44" width="10" height="3" rx="1.5"/><rect x="16" y="6" width="9" height="3" rx="1.5"/><rect x="16" y="41" width="9" height="3" rx="1.5"/></g>' +
    '<circle cx="2" cy="24.5" r="2.2" fill="#ff9a5a"/><path d="M52 23 L62 24.2 L52 26.4Z" fill="#37506e"/></svg>';

  // TIE fighter (มองจากด้านหน้า)
  var TIE_SVG =
    '<svg viewBox="0 0 40 44" aria-hidden="true">' +
    '<g fill="#2e3547" stroke="#8c97b0" stroke-width="1"><path d="M2 3 L9 1 L9 43 L2 41Z"/><path d="M38 3 L31 1 L31 43 L38 41Z"/></g>' +
    '<g stroke="#8c97b0" stroke-width=".7"><path d="M5.5 2 V42 M2 22 H9 M38 22 H31 M34.5 2 V42"/></g>' +
    '<rect x="9" y="20" width="22" height="4" fill="#5a647d"/>' +
    '<circle cx="20" cy="22" r="8" fill="#3b4459" stroke="#9aa5bf" stroke-width="1"/><circle cx="20" cy="22" r="4" fill="#161b29" stroke="#6d7893" stroke-width=".8"/></svg>';

  // มิลเลนเนียม ฟอลคอน (มองจากด้านบน)
  var FALCON_SVG =
    '<svg viewBox="0 0 90 60" aria-hidden="true">' +
    '<path d="M54 18 L88 22 L88 28 L60 30Z" fill="#aab2c2" stroke="#6b7488" stroke-width="1"/>' +
    '<path d="M54 42 L88 38 L88 32 L60 30Z" fill="#aab2c2" stroke="#6b7488" stroke-width="1"/>' +
    '<ellipse cx="40" cy="30" rx="34" ry="28" fill="#c9cfdb" stroke="#6b7488" stroke-width="1.2"/>' +
    '<g fill="none" stroke="#7a8398" stroke-width=".9"><circle cx="38" cy="30" r="14"/><path d="M12 30 H66 M24 12 L30 24 M24 48 L30 36 M52 12 L48 24 M52 48 L48 36"/></g>' +
    '<circle cx="38" cy="30" r="5" fill="#9aa3b7"/><circle cx="64" cy="48" r="4.2" fill="#8d96ab" stroke="#6b7488" stroke-width=".9"/><circle cx="64" cy="48" r="2" fill="#37506e"/>' +
    '<rect x="2" y="20" width="5" height="20" rx="2" fill="#7fb8ff"/></svg>';

  // กระท่อมโดมของชาวไร่น้ำ + เครื่องดักความชื้น
  var HUT_SVG =
    '<svg viewBox="0 0 90 50" aria-hidden="true">' +
    '<path d="M4 48 Q4 12 45 12 Q86 12 86 48Z" fill="#dcbf92" stroke="#8a6a3c" stroke-width="1.4"/>' +
    '<path d="M38 48 V37 Q45 28 52 37 V48Z" fill="#5a4326"/>' +
    '<path d="M16 34 Q22 22 32 18" fill="none" stroke="#b79562" stroke-width="1.2"/>' +
    '<path d="M72 14 V2 M68 4 L76 4 M69 8 L75 8" stroke="#6b7488" stroke-width="1.6" stroke-linecap="round"/></svg>';

  // R2-D2
  var R2_SVG =
    '<svg viewBox="0 0 40 52" aria-hidden="true">' +
    '<rect x="5" y="24" width="6" height="24" rx="2" fill="#e8eef8" stroke="#8a97ad" stroke-width="1"/><rect x="29" y="24" width="6" height="24" rx="2" fill="#e8eef8" stroke="#8a97ad" stroke-width="1"/>' +
    '<rect x="3" y="45" width="10" height="6" rx="2" fill="#e8eef8" stroke="#8a97ad" stroke-width="1"/><rect x="27" y="45" width="10" height="6" rx="2" fill="#e8eef8" stroke="#8a97ad" stroke-width="1"/>' +
    '<rect x="9" y="18" width="22" height="26" rx="3" fill="#eef3fb" stroke="#8a97ad" stroke-width="1.2"/>' +
    '<rect x="12" y="24" width="7" height="6" fill="#2f6fd0"/><rect x="22" y="30" width="7" height="8" fill="#2f6fd0"/><rect x="12" y="34" width="7" height="3" fill="#9aa8c0"/>' +
    '<path d="M9 19 A11 11 0 0 1 31 19Z" fill="#eef3fb" stroke="#8a97ad" stroke-width="1.2"/><path d="M12 14 A8 8 0 0 1 20 9 V17 H12Z" fill="#2f6fd0"/>' +
    '<circle cx="23" cy="13" r="3" fill="#222a3a" stroke="#8a97ad" stroke-width=".8"/><circle cx="23" cy="13" r="1.2" fill="#e84a3a"/></svg>';

  // C-3PO
  var C3_SVG =
    '<svg viewBox="0 0 40 90" aria-hidden="true">' +
    '<defs><linearGradient id="swGold" x1="0" x2="1"><stop offset="0" stop-color="#b98a1c"/><stop offset=".5" stop-color="#ffd86a"/><stop offset="1" stop-color="#a87a14"/></linearGradient></defs>' +
    '<rect x="4" y="22" width="6" height="30" rx="3" fill="url(#swGold)"/><rect x="30" y="22" width="6" height="30" rx="3" fill="url(#swGold)"/>' +
    '<rect x="11" y="20" width="18" height="28" rx="6" fill="url(#swGold)"/><rect x="14" y="30" width="12" height="3" fill="#8a640c"/>' +
    '<rect x="12" y="48" width="7" height="34" rx="3" fill="url(#swGold)"/><rect x="21" y="48" width="7" height="34" rx="3" fill="url(#swGold)"/>' +
    '<rect x="10" y="82" width="10" height="6" rx="2" fill="#a87a14"/><rect x="20" y="82" width="10" height="6" rx="2" fill="#a87a14"/>' +
    '<circle cx="20" cy="11" r="9" fill="url(#swGold)"/><circle cx="16.4" cy="10" r="2.4" fill="#222a3a"/><circle cx="23.6" cy="10" r="2.4" fill="#222a3a"/><circle cx="16.4" cy="10" r="1" fill="#ffe08a"/><circle cx="23.6" cy="10" r="1" fill="#ffe08a"/>' +
    '<path d="M16 16 H24" stroke="#8a640c" stroke-width="1.2"/></svg>';

  // เนินทรายสองชั้น
  function dunesSvg() {
    return '<svg class="dunes" viewBox="0 0 1000 78" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 78 V44 Q90 18 200 40 Q320 62 430 36 Q560 8 690 38 Q820 64 920 34 Q970 22 1000 30 V78Z" fill="#e0a14e" opacity=".5"/>' +
      '<path d="M0 78 V58 Q110 38 240 58 Q380 78 520 54 Q660 30 790 56 Q900 76 1000 52 V78Z" fill="#b8742c" opacity=".62"/>' +
      '</svg>';
  }

  /* ---------------- เอฟเฟกต์ ---------------- */
  var flyCount = 0;
  function flyby() {
    if (document.hidden || flyCount >= 2) return;
    flyCount++;
    var f = document.createElement("div");
    f.className = "sw-flyby";
    f.style.top = (8 + Math.random() * 38) + "vh";
    var dur = 4.6 + Math.random() * 1.6;
    f.style.animationDuration = dur + "s";
    f.innerHTML = '<div class="sw-tie">' + TIE_SVG + '</div>' +
      '<span class="sw-bolt"></span><span class="sw-bolt" style="animation-delay:-.42s"></span>' +
      '<div class="sw-xw">' + XWING_SVG + '</div>';
    document.body.appendChild(f);
    setTimeout(function () { f.remove(); flyCount--; }, dur * 1000 + 100);
  }

  var colorIdx = 0;
  var SABERS = [["#3f8cff", "rgba(63,140,255,.55)"], ["#43e843", "rgba(67,232,67,.5)"], ["#ff3b3b", "rgba(255,59,59,.5)"], ["#b66bff", "rgba(182,107,255,.5)"]];
  var saberEl = null, saberTimer;
  function saber() {
    if (saberEl) { saberEl.remove(); clearTimeout(saberTimer); }
    var c = SABERS[colorIdx++ % SABERS.length];
    saberEl = document.createElement("div");
    saberEl.className = "sw-saber";
    saberEl.style.setProperty("--sc", c[0]);
    saberEl.style.setProperty("--sg", c[1]);
    saberEl.innerHTML = '<div class="sw-hilt"></div><div class="sw-blade"></div>';
    document.body.appendChild(saberEl);
    saberTimer = setTimeout(function () { if (saberEl) { saberEl.remove(); saberEl = null; } }, 5000);
  }

  var jumpTimer;
  function hyperspace() {
    var items = [];
    var w = document.createElement("div");
    w.className = "sw-warp";
    items.push(w);
    for (var i = 0; i < 80; i++) {
      var s = document.createElement("span");
      s.className = "sw-streak";
      s.style.setProperty("--a", (Math.random() * 360) + "deg");
      s.style.animationDuration = (0.9 + Math.random() * 0.7) + "s";
      s.style.animationDelay = (Math.random() * 0.5) + "s";
      items.push(s);
    }
    var fl = document.createElement("div");
    fl.className = "sw-flash";
    fl.style.animationDelay = "1.5s";
    fl.style.opacity = "0";
    items.push(fl);
    items.forEach(function (el) { document.body.appendChild(el); });
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(function () { items.forEach(function (el) { el.remove(); }); }, 2300);
  }

  var fireTimer;
  function superlaser(dsEl) {
    if (!dsEl) return;
    document.body.classList.add("sw-charge");
    clearTimeout(fireTimer);
    fireTimer = setTimeout(function () {
      document.body.classList.remove("sw-charge");
      var r = dsEl.getBoundingClientRect();
      var ox = r.left + r.width * (112 / 160), oy = r.top + r.height * (50 / 160);
      var W = window.innerWidth, H = window.innerHeight;
      var tx = W * 0.2, ty = H - 70;
      var dx = tx - ox, dy = ty - oy, dist = Math.sqrt(dx * dx + dy * dy);
      var beam = document.createElement("div");
      beam.className = "sw-beam";
      beam.style.left = ox + "px";
      beam.style.top = oy + "px";
      beam.style.width = dist + "px";
      beam.style.setProperty("--a", Math.atan2(dy, dx) + "rad");
      document.body.appendChild(beam);
      setTimeout(function () {
        var boom = document.createElement("div");
        boom.className = "sw-boom";
        boom.style.left = tx + "px";
        boom.style.top = ty + "px";
        document.body.appendChild(boom);
        for (var i = 0; i < 26; i++) {
          var d = document.createElement("span");
          d.className = "sw-debris";
          d.style.left = tx + "px";
          d.style.top = ty + "px";
          d.style.setProperty("--ex", (Math.random() * 360 - 180) + "px");
          d.style.setProperty("--ey", (-(Math.random() * 220) + 30) + "px");
          d.style.animationDuration = (0.8 + Math.random() * 0.9) + "s";
          document.body.appendChild(d);
          setTimeout(function (el) { el.remove(); }.bind(null, d), 1900);
        }
        document.body.classList.remove("sw-shake"); void document.body.offsetWidth; document.body.classList.add("sw-shake");
        setTimeout(function () { document.body.classList.remove("sw-shake"); boom.remove(); }, 1200);
      }, 260);
      setTimeout(function () { beam.remove(); }, 1000);
    }, 800);
  }

  var crawlEl = null, crawlTimer;
  function closeCrawl() {
    clearTimeout(crawlTimer);
    if (crawlEl) { crawlEl.remove(); crawlEl = null; }
  }
  function crawl() {
    closeCrawl();
    crawlEl = document.createElement("div");
    crawlEl.className = "sw-crawl";
    crawlEl.innerHTML = '<div class="bg"></div>' +
      '<div class="intro">กาลครั้งหนึ่งนานมาแล้ว ในกาแล็กซีที่ไกลแสนไกล…</div>' +
      '<div class="stage"><div class="scroll">' +
      '<h2>STAR WARS</h2><h3>ตอนที่ ๔ · ความหวังใหม่</h3>' +
      '<p>ครบรอบห้าสิบปีแล้ว นับจากวันที่กลุ่มกบฏเล็ก ๆ ลอบขโมยแปลนอาวุธทำลายล้างขนาดเท่าดวงจันทร์ มาได้สำเร็จ และส่งต่อความหวังสุดท้ายไปยังหุ่นยนต์ตัวน้อยสองตัว</p>' +
      '<p>ท่ามกลางทะเลทรายใต้แสงตะวันสองดวง เด็กหนุ่มชาวไร่คนหนึ่งได้พบกับข้อความลับ อัศวินเฒ่าผู้ลึกลับ นักบินสุดกวน และเพื่อนขนยาวตัวโต ก่อนที่การผจญภัยจะพาพวกเขาไปไกลเกินกว่าจะหันหลังกลับ</p>' +
      '<p>วันที่ ๑๘ กุมภาพันธ์ ๒๕๗๐ ภาพยนตร์ที่เปลี่ยนโลกกลับมาฉายบนจอใหญ่ในโรงภาพยนตร์อีกครั้ง</p>' +
      '<p>ระหว่างรอ ขอให้งานทุกชิ้นของเราผ่านฉลุย ราวกับยิงเข้าท่อไอเสียเล็ก ๆ ได้พอดี และขอให้ฟอร์ซสถิตอยู่กับทุกคน…</p>' +
      '</div></div><div class="hint">แตะที่ใดก็ได้เพื่อปิด</div>';
    crawlEl.addEventListener("click", closeCrawl);
    document.body.appendChild(crawlEl);
    crawlTimer = setTimeout(closeCrawl, 31000);
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCrawl(); });

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("sw-on");

    var layer = document.createElement("div");
    layer.className = "sw-layer";
    layer.setAttribute("aria-hidden", "true");
    var starsHtml = "";
    for (var i = 0; i < 40; i++) {
      var sz = 1.6 + Math.random() * 2.8;
      starsHtml += '<span class="sw-star" style="left:' + (Math.random() * 100).toFixed(1) + 'vw;top:' + (Math.random() * 66).toFixed(1) + 'vh;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;animation-duration:' + (1.6 + Math.random() * 2.8).toFixed(1) + 's;animation-delay:' + (-Math.random() * 3).toFixed(1) + 's"></span>';
    }
    layer.innerHTML = '<div class="sw-sky"></div>' + starsHtml +
      '<div class="sw-ds">' + DEATHSTAR_SVG + '</div>' +
      (still ? "" : '<div class="sw-falcon">' + FALCON_SVG + '</div>');
    document.body.insertBefore(layer, document.body.firstChild);
    var dsEl = layer.querySelector(".sw-ds");

    var ground = document.createElement("div");
    ground.className = "sw-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML = '<span class="sw-sun1"></span><span class="sw-sun2"></span>' + dunesSvg() +
      '<div class="sw-hut">' + HUT_SVG + '</div>' +
      '<div class="sw-droids"><div class="sw-c3">' + C3_SVG + '</div><div class="sw-r2">' + R2_SVG + '</div></div>';
    document.body.appendChild(ground);

    var flyTimer;
    if (!still) { setTimeout(flyby, 1800); flyTimer = setInterval(flyby, 9000); }

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "sw-banner" + (slot ? " sw-compact" : "");
    banner.innerHTML =
      '<span class="sw-ico" aria-hidden="true">⚔️</span>' +
      '<div class="sw-txt"><div class="sw-tags"><b class="t1">' + FESTIVAL.title + '</b><b class="t2">' + FESTIVAL.title2 + '</b><b class="t3">ครบรอบ 50 ปี</b></div>' +
      '<span class="sw-th">' + FESTIVAL.thai + '</span>' +
      '<small>18 กุมภาพันธ์ 2570 ในโรงภาพยนตร์ · <span class="sw-count">' + countText + '</span></small>' +
      '<small class="sw-day">' + dailyText + '</small>' +
      '<span class="sw-cin"><img class="sw-major" src="./icons/logo-major.png" alt="Major Cineplex"><img class="sw-sf" src="./icons/logo-sf.png" alt="SF Cinema"></span></div>' +
      (still ? "" : '<div class="sw-btns"><button type="button" class="sw-btn a">ชักไลต์เซเบอร์ ⚔️</button><button type="button" class="sw-btn b">ไฮเปอร์สเปซ 🚀</button><button type="button" class="sw-btn c">ซูเปอร์เลเซอร์ 💥</button><button type="button" class="sw-btn d">ข้อความเปิดเรื่อง 📜</button></div>') +
      '<button type="button" class="sw-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var msg = document.createElement("div");
    msg.className = "sw-msg";
    document.body.appendChild(msg);
    var msgTimer;
    function say(list, kind) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.className = "sw-msg show" + (kind ? " " + kind : "");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2900);
    }
    var sabLines = ["วึ้งงง… อาวุธของอัศวิน ไม่ซ่าและไม่มั่วเหมือนปืนเลเซอร์", "ขอให้ฟอร์ซสถิตอยู่กับคุณ", "ใจเย็นไว้ แล้วเชื่อสัญชาตญาณ"];
    var jumpLines = ["เตรียมกระโดดไฮเปอร์สเปซ! คาดเข็มขัดด้วย", "เร็วกว่าที่คิด… คำนวณเส้นทางเสร็จแล้ว", "ถึงจุดหมายแล้ว งานที่ค้างอยู่ก็เหมือนกัน"];
    var laserLines = ["ยิง! ขอให้ปิดเคสได้แม่นแบบนี้ทุกครั้ง", "พลังทำลายล้างเต็มกำลัง… แต่ใช้กับงานดี ๆ นะ", "ท่อไอเสียเล็ก ๆ ก็ยังเป็นจุดอ่อนได้"];
    var q = function (c) { return banner.querySelector(".sw-btn." + c); };
    if (q("a")) q("a").addEventListener("click", function () { saber(); say(sabLines, ""); });
    if (q("b")) q("b").addEventListener("click", function () { hyperspace(); say(jumpLines, ""); });
    if (q("c")) q("c").addEventListener("click", function () { superlaser(dsEl); say(laserLines, "green"); });
    if (q("d")) q("d").addEventListener("click", function () { crawl(); });

    banner.querySelector(".sw-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      clearInterval(flyTimer); clearTimeout(msgTimer); clearTimeout(jumpTimer); clearTimeout(fireTimer); clearTimeout(saberTimer);
      closeCrawl();
      [layer, ground, banner, msg, style].forEach(function (el) { el.remove(); });
      document.querySelectorAll(".sw-flyby,.sw-saber,.sw-warp,.sw-streak,.sw-flash,.sw-beam,.sw-boom,.sw-debris").forEach(function (el) { el.remove(); });
      document.body.classList.remove("sw-on", "sw-charge", "sw-shake");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
