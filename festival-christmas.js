/* =====================================================================
   ลูกเล่นคริสต์มาส (ชั่วคราว) สำหรับหน้า Access Hub และหน้าเข้าสู่ระบบ
   - เปิดเองอัตโนมัติเฉพาะช่วงวันที่กำหนดใน FESTIVAL.start / FESTIVAL.end
   - ทดลองดูนอกช่วงวันได้ด้วยการเติม ?festival=christmas ท้าย URL
   - เลิกใช้: ลบบรรทัด <script src="./festival-christmas.js"> ใน Access-Hub.html และ index.html
   - ไม่บังเมาส์/คลิกของหน้าเดิม และเคารพการตั้งค่า "ลดการเคลื่อนไหว" ของเครื่อง
   ===================================================================== */
(function () {
  var FESTIVAL = {
    start: "2026-12-06T00:00:00+07:00",   // ต่อจากธีมวันพ่อ (4–5 ธ.ค.)
    end:   "2026-12-27T00:00:00+07:00",   // หมดเขตอัตโนมัติ (แสดง 6–26 ธ.ค. ยกเว้นช่วง SKIP) ต่อด้วยธีมปีใหม่
    title: "Merry Christmas 🎄",
    sub:   "สุขสันต์วันคริสต์มาส · ศุกร์ที่ 25 ธันวาคม 2569"
  };

  var forced = window.XM_FORCE === true || /[?&]festival=christmas\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < Date.parse(FESTIVAL.start) || now >= Date.parse(FESTIVAL.end))) return;
  // หยุดชั่วคราวช่วงที่มีธีมอื่นแทรกคิว: 13–17 ธ.ค. Avengers: Doomsday (festival-doomsday.js), 19–20 ธ.ค. งานวิ่ง Bangsaen21 (festival-bangsaen21.js)
  var SKIP = [["2026-12-13T00:00:00+07:00", "2026-12-18T00:00:00+07:00"], ["2026-12-19T00:00:00+07:00", "2026-12-21T00:00:00+07:00"]];
  if (!forced && SKIP.some(function (s) { return now >= Date.parse(s[0]) && now < Date.parse(s[1]); })) return;

  var HIDE_KEY = "festival-christmas-2569-hidden";
  try { if (!forced && sessionStorage.getItem(HIDE_KEY) === "1") return; } catch (e) {}

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css = [
    /* โหมดสว่าง: หิมะสีฟ้าอ่อน (สีขาวล้วนจะกลืนกับพื้นหลังขาว) / โหมดมืด: หิมะขาว */
    ":root{--xm-red:#d6394b;--xm-green:#1f8a54;--xm-snow:#b9d3f0;--xm-flake-glow:rgba(80,130,200,.55);--xm-ground:#dfeaf7;--xm-sky:rgba(120,170,230,.16)}",
    ":root[data-theme='dark']{--xm-snow:#ffffff;--xm-flake-glow:rgba(160,190,230,.9);--xm-ground:#e9f0f8;--xm-sky:rgba(90,140,220,.18)}",
    "body.xm-on{padding-bottom:84px}",
    ".xm-layer{position:fixed;inset:0;pointer-events:none;z-index:-1;overflow:hidden}",
    ".xm-sky{position:absolute;inset:0;background:radial-gradient(900px 500px at 15% -10%,var(--xm-sky),transparent 70%)}",
    /* หิมะ: ลอยอยู่หน้าเนื้อหาแต่ไม่บังคลิก */
    ".xm-snowfall{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden}",
    ".xm-flake{position:absolute;top:-12px;border-radius:50%;background:var(--xm-snow);opacity:.85;box-shadow:0 0 4px var(--xm-flake-glow);",
    "animation:xm-fall linear infinite}",
    "@keyframes xm-fall{0%{transform:translate(0,-12px)}50%{transform:translate(var(--drift),50vh)}100%{transform:translate(0,105vh)}}",
    /* กองหิมะด้านล่าง + ต้นคริสต์มาส */
    ".xm-ground{position:fixed;left:0;right:0;bottom:0;height:80px;pointer-events:none;z-index:3}",
    ".xm-ground svg.snow{position:absolute;left:0;bottom:0;width:100%;height:44px}",
    ".xm-tree{position:absolute;right:4vw;bottom:14px;width:86px;height:110px}",
    ".xm-tree svg{width:100%;height:100%;overflow:visible}",
    ".xm-tree .bulb{animation:xm-twinkle 1.4s ease-in-out infinite alternate}",
    ".xm-tree .star{transform-origin:43px 10px;animation:xm-star 2.4s ease-in-out infinite}",
    "@keyframes xm-twinkle{from{opacity:.35}to{opacity:1}}",
    "@keyframes xm-star{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}",
    ".xm-gift{position:absolute;bottom:14px;width:30px;height:28px}",
    /* แบนเนอร์ */
    ".xm-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-28px 0 34px;padding:12px 14px 12px 16px;",
    "border:1px solid var(--line,#e2e2de);border-radius:14px;background:var(--surface,#fff);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));position:relative;z-index:1;",
    "background-image:linear-gradient(90deg,rgba(214,57,75,.10),rgba(31,138,84,.06) 50%,transparent 75%)}",
    ".xm-banner .xm-ico{font-size:1.6rem;line-height:1}",
    ".xm-banner .xm-txt{flex:1;min-width:180px}.xm-banner.xm-compact{margin:16px 24px 0;box-shadow:none}.xm-banner.xm-compact .xm-txt{min-width:140px}",
    ".xm-banner b{display:block;font-weight:600;font-size:1rem;color:var(--xm-red)}",
    ".xm-banner small{display:block;color:var(--muted,#7a7a75);font-weight:300;font-size:.82rem}",
    ".xm-btn{font:inherit;font-size:.85rem;font-weight:500;height:36px;padding:0 14px;border-radius:999px;cursor:pointer;",
    "border:1px solid var(--xm-green);background:var(--xm-green);color:#fff;transition:transform .2s}",
    ".xm-btn:hover{transform:translateY(-1px)}.xm-btn:active{transform:scale(.97)}",
    ".xm-x{font:inherit;width:32px;height:32px;border-radius:50%;border:1px solid var(--line,#e2e2de);background:transparent;color:var(--muted,#7a7a75);cursor:pointer}",
    ".xm-x:hover{color:var(--text,#1a1a1a);border-color:var(--muted,#7a7a75)}",
    ".xm-msg{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:4;font-size:.85rem;padding:6px 14px;border-radius:999px;",
    "background:var(--surface,#fff);border:1px solid var(--line,#e2e2de);box-shadow:var(--shadow,0 8px 24px -10px rgba(0,0,0,.18));opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}",
    ".xm-msg.show{opacity:1}",
    ".xm-pop{position:fixed;z-index:4;pointer-events:none;font-size:18px;animation:xm-pop 1.4s ease-out forwards}",
    "@keyframes xm-pop{0%{transform:translate(0,0) scale(.6);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}",
    "@media(max-width:520px){.xm-banner{margin-top:-16px}.xm-tree{width:64px;height:82px}.xm-msg{white-space:normal;text-align:center;width:max-content;max-width:90vw}}",
    /* ตกแต่งหัวข้อ "Access" (หน้า Access Hub): หมวกซานต้าบนตัว A, เชือกทิงเซลร้อยผ่านตัวอักษร, ตุ๊กตาหิมะ, ต้นสนท้ายคำ
       ขนาดทั้งหมดเป็น em จึงย่อ/ขยายตามขนาดตัวหนังสือ (มือถือก็ได้สัดส่วนเดิม) */
    "#title.xm-t{position:relative;display:inline-block;isolation:isolate}",
    ".xm-hat{position:absolute;left:-.17em;top:-.4em;width:.93em;overflow:visible;z-index:2;transform-origin:50% 100%;animation:xm-hs 3.2s ease-in-out infinite alternate}",
    ".xm-hat .pom{transform-origin:46px 14px;animation:xm-bob 1.6s ease-in-out infinite alternate}",
    ".xm-pine{position:relative;z-index:2;display:inline-block;width:.62em;height:.85em;margin-left:.06em;vertical-align:baseline;overflow:visible;transform-origin:50% 100%;animation:xm-tsw 3s ease-in-out infinite alternate}",
    ".xm-pine .b{animation:xm-twinkle 1.4s ease-in-out infinite alternate}.xm-pine .st{transform-origin:20px 7px;animation:xm-star 2.4s ease-in-out infinite}",
    ".xm-gar{position:absolute;left:0;top:-.07em;width:100%;height:1em;overflow:visible;pointer-events:none;transform-origin:50% 0;animation:xm-gsw 3.4s ease-in-out infinite alternate}",
    ".xm-gar.xm-back{z-index:-1}.xm-gar.xm-front{z-index:1;filter:drop-shadow(0 2px 1.5px rgba(0,0,0,.35))}",
    ".xm-gar .lt{animation:xm-twinkle 1.2s ease-in-out infinite alternate}",
    ".xm-olaf .armR{transform-box:fill-box;transform-origin:0 100%;animation:xm-wv .45s ease-in-out infinite alternate}",
    ".xm-olaf .armL{transform-box:fill-box;transform-origin:100% 100%;animation:xm-wl .9s ease-in-out infinite alternate}",
    ".xm-olaf .body{transform-box:fill-box;transform-origin:50% 100%;animation:xm-hp 1.4s ease-in-out infinite alternate}",
    ".xm-olaf .blink{transform-box:fill-box;transform-origin:50% 50%;animation:xm-bk 3.6s infinite}",
    "@keyframes xm-hs{from{transform:rotate(-10deg)}to{transform:rotate(-5deg)}}",
    "@keyframes xm-bob{from{transform:rotate(-12deg) translateY(0)}to{transform:rotate(14deg) translateY(2px)}}",
    "@keyframes xm-tsw{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}",
    "@keyframes xm-gsw{from{transform:translateY(-1px) skewX(-1.2deg)}to{transform:translateY(2px) skewX(1.2deg)}}",
    "@keyframes xm-wv{from{transform:rotate(-22deg)}to{transform:rotate(24deg)}}",
    "@keyframes xm-wl{from{transform:rotate(10deg)}to{transform:rotate(-22deg)}}",
    "@keyframes xm-hp{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}",
    "@keyframes xm-bk{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}",
    "@media(prefers-reduced-motion:reduce){.xm-snowfall{display:none}.xm-tree .bulb,.xm-tree .star{animation:none}",
    ".xm-hat,.xm-hat *,.xm-pine,.xm-pine *,.xm-gar,.xm-gar *{animation:none!important}}"
  ].join("");

  var style = document.createElement("style");
  style.id = "xm-style";
  style.textContent = css;
  document.head.appendChild(style);

  var BULBS = [[30,40,"#ffd54a"],[52,48,"#ff6b6b"],[38,60,"#6bc3ff"],[58,70,"#ffd54a"],[26,78,"#ff6b6b"],[46,84,"#6bc3ff"],[64,88,"#ffd54a"],[34,92,"#6bc3ff"]];
  var TREE =
    '<svg viewBox="0 0 86 110" aria-hidden="true">' +
      '<rect x="37" y="92" width="12" height="14" rx="2" fill="#7a4b2a"/>' +
      '<path d="M43 14 L14 56 H28 L8 82 H24 L4 98 H82 L62 82 H78 L58 56 H72 Z" fill="var(--xm-green)"/>' +
      '<path d="M43 14 L30 34 Q43 40 56 34 Z" fill="#2aa868" opacity=".6"/>' +
      BULBS.map(function (b, i) { return '<circle class="bulb" cx="' + b[0] + '" cy="' + b[1] + '" r="3.2" fill="' + b[2] + '" style="animation-delay:' + (i * .23).toFixed(2) + 's"/>'; }).join("") +
      '<path class="star" d="M43 2 L46 9 L53 9.5 L47.5 14 L49.5 21 L43 17 L36.5 21 L38.5 14 L33 9.5 L40 9 Z" fill="#ffd54a"/>' +
    '</svg>';
  function gift(color, ribbon) {
    return '<svg viewBox="0 0 30 28" aria-hidden="true"><rect x="2" y="9" width="26" height="18" rx="2" fill="' + color + '"/>' +
      '<rect x="1" y="6" width="28" height="6" rx="2" fill="' + color + '" opacity=".85"/>' +
      '<rect x="13" y="6" width="4" height="21" fill="' + ribbon + '"/><path d="M15 6 C10 0 5 3 9 6 Z M15 6 C20 0 25 3 21 6 Z" fill="' + ribbon + '"/></svg>';
  }
  var SNOW_A = "M0 26 C120 12 240 30 360 20 S600 8 720 22 S960 34 1080 20 S1320 10 1440 22 V44 H0 Z";

  /* ---------- ตกแต่งหัวข้อ "Access" (#title ใน Access-Hub.html) ----------
     รอให้ hub.js พิมพ์คำครบและเคอร์เซอร์หายก่อน แล้ววัดตำแหน่งตัวอักษรจริงมาวาง
     เชือก: ลอดหลังตัวที่ 2,4,6 (c, e, s) / ผ่านหน้าตัวที่ 1,3,5 (A, c, s)
     คืนค่าเป็นฟังก์ชันสำหรับถอดออก (ใช้ตอนกด ✕ ซ่อนลูกเล่น) */
  var SVGNS = "http://www.w3.org/2000/svg";
  var HAT =
    '<svg class="xm-hat" viewBox="0 0 64 54" aria-hidden="true">' +
      '<path d="M8 42 C10 20 24 6 44 8 C48 18 54 30 58 42 Z" fill="url(#xm-rg)"/>' +
      '<path d="M44 8 C50 18 55 30 58 42 L48 42 C48 30 46 18 44 8Z" fill="#a82636" opacity=".35"/>' +
      '<path d="M22 40 C24 28 30 18 38 12" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<g fill="url(#xm-wg)" stroke="#d5deea" stroke-width="1"><circle cx="10" cy="43" r="6"/><circle cx="19" cy="45" r="6.5"/><circle cx="29" cy="46" r="6.5"/>' +
        '<circle cx="39" cy="45" r="6.5"/><circle cx="49" cy="44" r="6.5"/><circle cx="57" cy="42" r="5.5"/></g>' +
      '<g fill="url(#xm-wg)"><circle cx="19" cy="44" r="5.5"/><circle cx="29" cy="45" r="5.5"/><circle cx="39" cy="44" r="5.5"/><circle cx="49" cy="43" r="5.5"/></g>' +
      '<g class="pom"><circle cx="46" cy="7" r="7" fill="url(#xm-wg)" stroke="#d5deea" stroke-width="1"/></g>' +
    '</svg>';
  var PINE =
    '<svg class="xm-pine" viewBox="0 0 40 56" aria-hidden="true"><rect x="17" y="46" width="6" height="8" rx="1" fill="#7a4b2a"/>' +
      '<path d="M20 6 L8 24 H14 L5 38 H12 L2 50 H38 L28 38 H35 L26 24 H32 Z" fill="#1f8a54"/>' +
      '<path d="M20 6 L14 15 Q20 18 26 15Z" fill="#2aa868" opacity=".6"/>' +
      [[15,30,"#ffd54a"],[25,34,"#ff6b6b"],[14,42,"#6bc3ff"],[27,45,"#ffd54a"],[20,22,"#ff6b6b"]].map(function (b, i) {
        return '<circle class="b" cx="' + b[0] + '" cy="' + b[1] + '" r="2" fill="' + b[2] + '" style="animation-delay:-' + (i * .3).toFixed(1) + 's"/>';
      }).join("") +
      '<path class="st" d="M20 0 L22 4.5 L27 5 L23 8 L24.5 13 L20 10 L15.5 13 L17 8 L13 5 L18 4.5Z" fill="#ffd54a"/>' +
    '</svg>';
  var GAR_PATH = "M6 12 Q46 54 86 26 Q124 58 158 38";   // หน่วย viewBox 180 x 60 (สูง 1em)
  var SNOWMAN =
    '<g class="xm-olaf">' +
      '<rect x="-6" y="-3" width="4.4" height="5" rx="2.2" fill="#fff" stroke="#b9cbe0" stroke-width=".8"/><ellipse cx="-4.8" cy="2.4" rx="3.4" ry="1.9" fill="#7a4b2a"/>' +
      '<rect x="1.6" y="-3" width="4.4" height="5" rx="2.2" fill="#fff" stroke="#b9cbe0" stroke-width=".8"/><ellipse cx="4.8" cy="2.4" rx="3.4" ry="1.9" fill="#7a4b2a"/>' +
      '<g class="body"><ellipse cx="0" cy="-9" rx="9" ry="8" fill="#fff" stroke="#b9cbe0" stroke-width=".9"/>' +
        '<circle cx="0" cy="-11" r=".9" fill="#444"/><circle cx="0" cy="-6.5" r=".9" fill="#444"/>' +
        '<g class="armL"><path d="M-8 -11 L-17 -15 M-14 -13.6 L-15.5 -17 M-14 -13.6 L-17 -12" stroke="#6b4423" stroke-width="1.2" stroke-linecap="round" fill="none"/></g>' +
        '<g class="armR"><path d="M8 -11 L17 -17 M14 -15 L14.5 -19 M14 -15 L17.5 -14.5" stroke="#6b4423" stroke-width="1.2" stroke-linecap="round" fill="none"/></g>' +
        '<circle cx="0" cy="-23" r="7.5" fill="#fff" stroke="#b9cbe0" stroke-width=".9"/>' +
        '<path d="M-1 -30.5 L-2.5 -34 M0 -30.6 L0 -35 M1 -30.5 L2.8 -33.6" stroke="#6b4423" stroke-width="1" stroke-linecap="round"/>' +
        '<g class="blink"><circle cx="-2.8" cy="-24.5" r="1.2" fill="#222"/><circle cx="2.8" cy="-24.5" r="1.2" fill="#222"/></g>' +
        '<path d="M0 -22.6 L5.2 -21.6 L0 -20.8Z" fill="#f28a1e"/>' +
        '<path d="M-3.8 -19.4 Q0 -15.6 3.8 -19.4 Z" fill="#7a2a2a"/><path d="M-3.8 -19.4 Q0 -18.2 3.8 -19.4" stroke="#fff" stroke-width="1" fill="none"/>' +
      '</g>' +
    '</g>';

  function decorTitle() {
    var title = document.getElementById("title");
    if (!title) return function () {};
    var WORD = "Access", added = [], obs = null, onResize = null, done = false;

    function ready() { return title.textContent === WORD && !title.classList.contains("typed"); }

    function clearGarland() {
      Array.prototype.slice.call(title.querySelectorAll(".xm-gar")).forEach(function (el) { el.remove(); });
    }

    // วาดเชือก + ตุ๊กตาหิมะตามตำแหน่งตัวอักษรจริง (เรียกซ้ำตอนเปลี่ยนขนาดจอ)
    function garland() {
      clearGarland();
      var tn = title.firstChild;
      if (!tn || tn.nodeType !== 3 || tn.length < WORD.length) return;
      var r0 = title.getBoundingClientRect(), W = r0.width, fs = parseFloat(getComputedStyle(title).fontSize);
      if (!W || !fs) return;
      var xs = [];
      for (var i = 0; i < WORD.length; i++) {
        var rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 1);
        var b = rg.getBoundingClientRect(); xs.push([b.left - r0.left, b.right - r0.left]);
      }
      var sx = 180 / W, sy = 60 / fs;                 // px -> หน่วย viewBox
      var probe = document.createElement("span");    // หาเส้นฐานของตัวอักษร
      probe.style.cssText = "display:inline-block;width:0;height:0";
      title.appendChild(probe);
      var base = probe.getBoundingClientRect().bottom - r0.top;
      probe.remove();

      var lights = "";
      var cols = ["#ffd54a", "#ff6b6b", "#6bc3ff", "#fff"];
      var tmp = document.createElementNS(SVGNS, "path"); tmp.setAttribute("d", GAR_PATH);
      var probeSvg = document.createElementNS(SVGNS, "svg"); probeSvg.style.cssText = "position:absolute;width:0;height:0";
      probeSvg.appendChild(tmp); document.body.appendChild(probeSvg);
      var L = tmp.getTotalLength();
      for (var q = 1; q < 14; q++) {
        var pt = tmp.getPointAtLength(L * q / 14);
        lights += '<circle class="lt" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="1.7" fill="' + cols[q % 4] + '" style="animation-delay:-' + (q * .23).toFixed(2) + 's"/>';
      }
      probeSvg.remove();

      function layer(cls, idx, withSnowman) {
        var clip = idx.map(function (k) {
          var a = k === 0 ? -20 : xs[k][0], z = k === WORD.length - 1 ? W + 60 : xs[k][1];
          return '<rect x="' + (a * sx).toFixed(1) + '" y="-20" width="' + ((z - a) * sx).toFixed(1) + '" height="120"/>';
        }).join("");
        var id = "xm-clip-" + cls;
        var man = withSnowman
          ? SNOWMAN.replace('class="xm-olaf"', 'class="xm-olaf" transform="translate(' + (xs[3][0] * sx).toFixed(1) + ',' + (base * sy - 3.3).toFixed(1) + ')"')
          : "";
        var svg = document.createElementNS(SVGNS, "svg");
        svg.setAttribute("class", "xm-gar " + cls);
        svg.setAttribute("viewBox", "0 0 180 60");
        svg.setAttribute("preserveAspectRatio", "none");
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML =
          '<defs><clipPath id="' + id + '">' + clip + '</clipPath></defs>' +
          '<g clip-path="url(#' + id + ')"><g filter="url(#xm-fz)">' +
            '<path d="' + GAR_PATH + '" stroke="#0e5a33" stroke-width="6.5" fill="none" stroke-linecap="round"/>' +
            '<path d="' + GAR_PATH + '" stroke="#58c46a" stroke-width="6.5" fill="none" stroke-dasharray="1.2 3"/>' +
            '<path d="' + GAR_PATH + '" stroke="#b6e86a" stroke-width="7" fill="none" stroke-dasharray=".8 6"/>' +
            lights +
          '</g></g>' + man;
        title.appendChild(svg);
      }
      layer("xm-back", [1, 3, 5], false);
      layer("xm-front", [0, 2, 4], true);
    }

    function apply() {
      if (done || !ready()) return;
      done = true;
      if (obs) obs.disconnect();
      title.classList.add("xm-t");
      // ไล่สี/ฟิลเตอร์ที่ใช้ร่วมกัน
      var defs = document.createElementNS(SVGNS, "svg");
      defs.setAttribute("aria-hidden", "true");
      defs.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
      defs.innerHTML =
        '<defs><linearGradient id="xm-rg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e84a5c"/><stop offset=".6" stop-color="#d6394b"/><stop offset="1" stop-color="#a82636"/></linearGradient>' +
        '<radialGradient id="xm-wg" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e3ebf5"/></radialGradient>' +
        '<filter id="xm-fz" x="-5%" y="-30%" width="110%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>';
      document.body.appendChild(defs);
      added.push(defs);
      title.insertAdjacentHTML("beforeend", PINE + HAT);
      added.push(title.querySelector(".xm-pine"), title.querySelector(".xm-hat"));
      var go = function () { garland(); };
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
      var t;
      onResize = function () { clearTimeout(t); t = setTimeout(go, 150); };
      window.addEventListener("resize", onResize);
      // ฟอนต์ IBM Plex Sans Thai โหลดเสร็จทีหลังได้ → วัดตำแหน่งตัวอักษรใหม่
      if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", onResize);
    }

    if (ready()) apply();
    else {
      obs = new MutationObserver(apply);
      obs.observe(title, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }

    return function undo() {
      if (obs) obs.disconnect();
      if (onResize) {
        window.removeEventListener("resize", onResize);
        if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener("loadingdone", onResize);
      }
      clearGarland();
      added.forEach(function (el) { if (el) el.remove(); });
      title.classList.remove("xm-t");
    };
  }

  function build() {
    document.body.classList.add("xm-on");

    var layer = document.createElement("div");
    layer.className = "xm-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="xm-sky"></div>';
    document.body.insertBefore(layer, document.body.firstChild);

    var snowfall = document.createElement("div");
    snowfall.className = "xm-snowfall";
    snowfall.setAttribute("aria-hidden", "true");
    if (!still) {
      var flakes = "";
      var n = Math.min(60, Math.max(24, Math.round(window.innerWidth / 24)));
      for (var i = 0; i < n; i++) {
        var size = (2 + Math.random() * 4).toFixed(1);
        flakes += '<span class="xm-flake" style="left:' + (Math.random() * 100).toFixed(2) + 'vw;width:' + size + 'px;height:' + size +
          'px;--drift:' + (Math.random() * 60 - 30).toFixed(0) + 'px;animation-duration:' + (9 + Math.random() * 10).toFixed(1) +
          's;animation-delay:' + (-Math.random() * 19).toFixed(1) + 's;opacity:' + (.5 + Math.random() * .45).toFixed(2) + '"></span>';
      }
      snowfall.innerHTML = flakes;
    }
    document.body.appendChild(snowfall);

    var ground = document.createElement("div");
    ground.className = "xm-ground";
    ground.setAttribute("aria-hidden", "true");
    ground.innerHTML =
      '<svg class="snow" viewBox="0 0 1440 44" preserveAspectRatio="none"><path d="' + SNOW_A + '" fill="var(--xm-ground)" stroke="#c4d6ec" stroke-width="1.5"/></svg>' +
      '<div class="xm-tree">' + TREE + '</div>' +
      '<div class="xm-gift" style="right:calc(4vw + 84px)">' + gift("#d6394b", "#ffd54a") + '</div>' +
      '<div class="xm-gift" style="right:calc(4vw + 112px);transform:scale(.8);transform-origin:bottom">' + gift("#1f8a54", "#fff") + '</div>';
    document.body.appendChild(ground);

    var undoTitle = decorTitle();

    var slot = document.querySelector("[data-lk-banner]");
    var header = slot ? null : document.querySelector("header");
    var banner = document.createElement("div");
    banner.className = "xm-banner" + (slot ? " xm-compact" : "");
    banner.innerHTML =
      '<span class="xm-ico" aria-hidden="true">🎅</span>' +
      '<div class="xm-txt"><b>' + FESTIVAL.title + '</b><small>' + FESTIVAL.sub + '</small></div>' +
      '<button type="button" class="xm-btn">แกะของขวัญ 🎁</button>' +
      '<button type="button" class="xm-x" aria-label="ซ่อนลูกเล่นเทศกาล" title="ซ่อนลูกเล่นเทศกาล">✕</button>';
    if (slot) slot.appendChild(banner);
    else if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);

    var gifts = ["🎁 ได้รับ: วันหยุดยาวแบบไม่มีเคสด่วน", "🎁 ได้รับ: GPS ออนไลน์ครบทุกคัน", "🎁 ได้รับ: กาแฟฟรี 1 แก้ว (จากใจ)",
                 "🎁 ได้รับ: ระบบไม่ล่มตลอดเทศกาล", "🎁 ได้รับ: รถทุกคันถึงบ้านปลอดภัย", "🎁 ได้รับ: รอยยิ้มจากทีม"];
    var msg = document.createElement("div");
    msg.className = "xm-msg";
    document.body.appendChild(msg);
    var msgTimer;
    banner.querySelector(".xm-btn").addEventListener("click", function (e) {
      msg.textContent = gifts[Math.floor(Math.random() * gifts.length)];
      msg.classList.add("show");
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { msg.classList.remove("show"); }, 2800);
      if (still) return;
      var r = e.currentTarget.getBoundingClientRect();
      var items = ["✨", "⭐", "❄️", "🎉", "✨", "⭐"];
      for (var i = 0; i < 10; i++) {
        var p = document.createElement("span");
        p.className = "xm-pop";
        p.textContent = items[i % items.length];
        p.style.left = (r.left + r.width / 2 - 9) + "px";
        p.style.top = (r.top + r.height / 2 - 9) + "px";
        var ang = (Math.PI * 2 * i) / 10, dist = 50 + Math.random() * 40;
        p.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(0) + "px");
        p.style.setProperty("--dy", (Math.sin(ang) * dist).toFixed(0) + "px");
        document.body.appendChild(p);
        setTimeout(function (el) { return function () { el.remove(); }; }(p), 1500);
      }
    });

    banner.querySelector(".xm-x").addEventListener("click", function () {
      try { sessionStorage.setItem(HIDE_KEY, "1"); } catch (e) {}
      undoTitle();
      [layer, snowfall, ground, banner, msg, style].forEach(function (el) { el.remove(); });
      document.body.classList.remove("xm-on");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
