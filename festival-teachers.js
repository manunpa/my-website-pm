/* =====================================================================
   ลูกเล่นวันครู 16 ม.ค. (ชั่วคราว) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - แนวคิด: "ครูทุกคนในชีวิตเรา" ไม่ใช่แค่ครูในห้องเรียน — พ่อแม่ พี่ที่สอนงาน หัวหน้า เพื่อนร่วมทีม รุ่นพี่ และประสบการณ์
   - ภาพหลัก: ดอกพิกุล (ดอกไม้วันครู) โปรยลงมา + แถวเทียนที่จุดส่งต่อไฟจากต้นถึงปลาย (ครูคือผู้จุดไฟให้เรา แล้วเราจุดต่อให้คนอื่น)
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end (14–16 ม.ค.)
   - ข้อความเปลี่ยนตามวัน: 14 (อีก 2 วัน) / 15 (พรุ่งนี้) / 16 (วันนี้ วันครู)
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=teachers ท้าย URL (เติม &tcday=14|15|16 เพื่อดูแต่ละวัน)
   - เลิกใช้: ลบบรรทัด <script src="./festival-teachers.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   - ภาพทั้งหมดวาดเอง ไม่ใช้โลโก้หรือภาพทางการ
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2027-01-14T00:00:00+07:00",
    end:   "2027-01-17T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 14–16 ม.ค.)
    title: "สุขสันต์วันครู",
    days: {
      14: "อีก 2 วันถึงวันครู · ลองนึกถึงคนที่เคยสอนเรา ไม่ว่าจะที่ไหนก็ตาม",
      15: "พรุ่งนี้วันครู · ขอบคุณทุกคนที่เคยสอนเรา ทั้งในห้องเรียนและนอกห้องเรียน",
      16: "วันนี้วันครู · ขอบคุณครูทุกคนในชีวิต ทั้งที่เรียกว่าครู และที่ไม่เคยถูกเรียกว่าครู"
    },
    roles: ["ครูที่โรงเรียน", "พ่อแม่ ครูคนแรก", "พี่ที่สอนงานวันแรก", "หัวหน้าที่ให้โอกาส", "เพื่อนร่วมทีมที่ช่วยกัน", "รุ่นพี่ที่สอนทางลัด", "ความผิดพลาดที่สอนเรา", "ใครสักคนที่เราไม่เคยบอกว่าขอบคุณ"]
  };

  var forced = window.TC_FORCE === true || /[?&]festival=teachers\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;

  var HIDE_KEY = "festival-teachers-2570-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var dm = location.search.match(/[?&]tcday=(14|15|16)\b/);
  var day = forced && dm ? Number(dm[1]) : new Date(Date.now() + 7 * 3600 * 1000).getUTCDate();
  if (!FESTIVAL.days[day]) day = 16;

  /* ---------------- CSS ---------------- */
  var css = [
    ":root{--tc-amber:#e8a33d;--tc-deep:#8a5418;--tc-warm:rgba(255,184,80,.20);--tc-peach:rgba(255,160,120,.14)}",
    ":root[data-theme='dark']{--tc-warm:rgba(255,170,70,.18);--tc-peach:rgba(255,140,100,.12)}",
    "body.tc-on{padding-bottom:96px}",
    ".tc-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".tc-sky{position:absolute;inset:0;background:radial-gradient(1000px 560px at 50% 112%,var(--tc-warm),transparent 70%),radial-gradient(800px 420px at 90% -10%,var(--tc-peach),transparent 70%)}",
    /* ดอกพิกุลโปรย */
    ".tc-fall{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden}",
    ".tc-flower{position:absolute;top:-24px;line-height:1;text-shadow:0 0 6px rgba(255,200,100,.7);animation:tc-drop linear infinite}",
    "@keyframes tc-drop{0%{transform:translate(0,-24px) rotate(0)}50%{transform:translate(var(--sw),52vh) rotate(180deg)}100%{transform:translate(calc(var(--sw)*-.6),108vh) rotate(380deg)}}",
    /* แถวเทียน จุดส่งต่อไฟ */
    ".tc-row{position:fixed;left:0;right:0;bottom:0;height:90px;pointer-events:none;z-index:3;",
    "background:linear-gradient(to top,rgba(255,176,70,.22),transparent)}",
    ".tc-candle{position:absolute;bottom:10px;width:14px;border-radius:3px 3px 2px 2px;background:linear-gradient(90deg,#fff8e6,#f3dca8);box-shadow:inset -3px 0 0 rgba(0,0,0,.07),0 2px 3px rgba(120,70,10,.18)}",
    ".tc-flame{position:absolute;left:50%;top:-17px;width:10px;height:18px;margin-left:-5px;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;transform-origin:50% 100%;",
    "background:radial-gradient(circle at 50% 72%,#fff6c4 0 28%,#ffb23e 60%,#ff7a1a 100%);box-shadow:0 0 14px 5px rgba(255,170,60,.6);opacity:0;",
    "animation:tc-lit 14s ease-in-out infinite;animation-delay:calc(var(--i) * .7s)}",
    "@keyframes tc-lit{0%,3%{opacity:0;transform:scale(.3)}9%{opacity:1;transform:scale(1.15)}13%{transform:scale(.94) skewX(-4deg)}20%{transform:scale(1.04) skewX(3deg)}30%{transform:scale(.97) skewX(-3deg)}45%{transform:scale(1.03) skewX(3deg)}60%{transform:scale(.97) skewX(-2deg)}75%,88%{opacity:1;transform:scale(1) skewX(2deg)}100%{opacity:0;transform:scale(.3)}}",
    "body.tc-relay .tc-flame{animation:tc-lit 6s ease-in-out 1;animation-delay:calc(var(--i) * .12s)}",
    /* แบนเนอร์ */
    ".tc-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(105deg,rgba(255,184,80,.24),transparent 62%)}",
    ".tc-banner .tc-ico{font-size:1.6rem;line-height:1}",
    ".tc-banner .tc-txt{flex:1;min-width:180px}.tc-banner.tc-compact{margin:16px 24px 0;box-shadow:none}.tc-banner.tc-compact .tc-txt{min-width:140px}",
    ".tc-banner b{display:block;font-weight:700;font-size:1.02rem;color:var(--tc-deep)}",
    ":root[data-theme='dark'] .tc-banner b{color:#ffcf85}",
    ".tc-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".tc-who{margin-top:6px;font-size:.88rem;color:var(--text,#1a1a1a)}",
    ".tc-who i{font-style:normal;font-weight:600;color:var(--tc-deep);border-bottom:2px solid var(--tc-amber);padding-bottom:1px;transition:opacity .35s}",
    ":root[data-theme='dark'] .tc-who i{color:#ffcf85}",
    ".tc-who i.out{opacity:0}",
    ".tc-btns{display:flex;gap:8px;flex-wrap:wrap}",
    ".tc-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;transition:transform .2s,box-shadow .2s}",
    ".tc-btn.a{border:1px solid #b87618;background:var(--tc-amber);color:#3a2205}.tc-btn.a:hover{box-shadow:0 0 14px rgba(232,163,61,.7)}",
    ".tc-btn.b{border:1px solid #6b3f0c;background:#4a2c08;color:#ffe0a8}.tc-btn.b:hover{box-shadow:0 0 14px rgba(255,170,60,.5)}",
    ".tc-btn:hover{transform:translateY(-1px)}.tc-btn:active{transform:scale(.97)}",
    ".tc-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".tc-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".tc-msg{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:#4a2c08;color:#ffe0a8;border:1px solid #b87618;box-shadow:0 0 16px rgba(232,163,61,.45);opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".tc-msg.show{opacity:1}",
    "@media(max-width:520px){.tc-banner{margin-top:-16px}.tc-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    "@media(prefers-reduced-motion:reduce){.tc-flower{display:none}.tc-flame{animation:none;opacity:1;transform:none}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "tc-style";
  style.textContent = css;
  document.head.appendChild(style);

  var FLOWERS = ["#f2b84b", "#f08a4b", "#e8c27a", "#ffd98a", "#d99a3a"];
  function dropFlower(parent, delayMax) {
    var f = document.createElement("span");
    f.className = "tc-flower";
    f.textContent = "✿";
    f.style.left = (Math.random() * 100) + "vw";
    f.style.fontSize = (12 + Math.random() * 12) + "px";
    f.style.color = FLOWERS[Math.floor(Math.random() * FLOWERS.length)];
    f.style.setProperty("--sw", (Math.random() * 90 - 45) + "px");
    f.style.animationDuration = (11 + Math.random() * 9) + "s";
    f.style.animationDelay = (-Math.random() * delayMax) + "s";
    parent.appendChild(f);
    return f;
  }

  /* ---------------- สร้างฉาก ---------------- */
  function build() {
    document.body.classList.add("tc-on");

    var layer = document.createElement("div");
    layer.className = "tc-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="tc-sky"></div>';
    document.body.insertBefore(layer, document.body.firstChild);

    var fall = document.createElement("div");
    fall.className = "tc-fall";
    fall.setAttribute("aria-hidden", "true");
    if (!still) for (var i = 0; i < 22; i++) dropFlower(fall, 20);
    document.body.appendChild(fall);

    var row = document.createElement("div");
    row.className = "tc-row";
    row.setAttribute("aria-hidden", "true");
    var n = Math.max(9, Math.min(22, Math.round(window.innerWidth / 62)));
    var html = "";
    for (var c = 0; c < n; c++) {
      var left = ((c + 0.5) / n) * 100;
      html += '<span class="tc-candle" style="left:' + left.toFixed(2) + 'vw;height:' + (28 + Math.round(Math.random() * 14)) + 'px;--i:' + c + '"><span class="tc-flame"></span></span>';
    }
    row.innerHTML = html;
    document.body.appendChild(row);

    // แบนเนอร์: ถ้าหน้าไหนมี <div data-lk-banner> จะวางตรงนั้น ไม่งั้นวางใต้ <header>
    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "tc-banner" + (slot ? " tc-compact" : "");
    banner.innerHTML =
      '<span class="tc-ico" aria-hidden="true">🌼</span>' +
      '<div class="tc-txt"><b>' + FESTIVAL.title + ' · ครูทุกคนในชีวิตเรา</b><small>' + FESTIVAL.days[day] + '</small>' +
      '<div class="tc-who">ครูของฉันคือ <i></i></div></div>' +
      (still ? "" : '<div class="tc-btns"><button type="button" class="tc-btn a">ขอบคุณครู 🌼</button><button type="button" class="tc-btn b">จุดเทียนส่งต่อ 🕯️</button></div>') +
      '<button type="button" class="tc-x" aria-label="ซ่อนลูกเล่นวันนี้" title="ซ่อนลูกเล่นวันนี้">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    // หมุนข้อความ "ครูของฉันคือ …" ให้เห็นว่าครูมีได้ทุกที่
    var who = banner.querySelector(".tc-who i"), ri = Math.floor(Math.random() * FESTIVAL.roles.length), whoTimer;
    who.textContent = FESTIVAL.roles[ri];
    if (!still) whoTimer = setInterval(function () {
      who.classList.add("out");
      setTimeout(function () { ri = (ri + 1) % FESTIVAL.roles.length; who.textContent = FESTIVAL.roles[ri]; who.classList.remove("out"); }, 360);
    }, 3200);

    var thanks = ["ขอบคุณครูที่สอนให้เราอ่านออกเขียนได้", "ขอบคุณพ่อแม่ ครูคนแรกของเรา", "ขอบคุณพี่ที่สอนงานตั้งแต่วันแรก",
                  "ขอบคุณหัวหน้าที่ให้โอกาสเรียนรู้", "ขอบคุณเพื่อนร่วมทีมที่ช่วยกันเสมอ", "ขอบคุณรุ่นพี่ที่สอนทางลัด",
                  "ขอบคุณทุกความผิดพลาดที่สอนเรา", "ขอบคุณทุกคนที่เป็นครูโดยไม่รู้ตัว"];
    var relay = ["ครูจุดไฟให้เรา เราจุดไฟต่อให้คนอื่น 🕯️", "ความรู้ดีขึ้นเมื่อส่งต่อ", "ไฟดวงเล็ก ๆ ส่งต่อกันได้ไม่รู้จบ"];
    var msg = document.createElement("div");
    msg.className = "tc-msg";
    document.body.appendChild(msg);
    var msgTimer, relayTimer;
    function say(list) {
      msg.textContent = list[Math.floor(Math.random() * list.length)];
      msg.classList.add("show");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 3000);
    }
    var ba = banner.querySelector(".tc-btn.a"), bb = banner.querySelector(".tc-btn.b");
    if (ba) ba.addEventListener("click", function () {
      for (var k = 0; k < 18; k++) {
        (function (el) { setTimeout(function () { el.remove(); }, 21000); })(dropFlower(fall, 0));
      }
      say(thanks);
    });
    if (bb) bb.addEventListener("click", function () {
      document.body.classList.remove("tc-relay"); void document.body.offsetWidth; document.body.classList.add("tc-relay");
      clearTimeout(relayTimer); relayTimer = setTimeout(function () { document.body.classList.remove("tc-relay"); }, 6500);
      say(relay);
    });

    banner.querySelector(".tc-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      clearInterval(whoTimer); clearTimeout(relayTimer);
      [layer, fall, row, banner, msg, style].forEach(function (el) { el.remove(); });
      document.body.classList.remove("tc-on", "tc-relay");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
