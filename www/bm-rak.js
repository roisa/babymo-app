/* Rak Buku Cerita — the bookshelf (home icon "Buku Cerita").
   Every babymo.id picture book, grouped by series, read in the app's book reader
   (bm-book.js → BMBook.openWeb). The books are exported from babymo-web by
   tools/rak/build-rak.sh into www/rak/: shelf.json (series + books + cover
   thumbnails) and one <slug>.json per book, fetched when the child opens it.
   Per-child state (bm_rak_v1): {read:{slug:1}, recent:[slug…]}.
   Exposes window.BMRak = {open, close, lines}. */
(function () {
  "use strict";
  var W = window, D = document, KEY = "bm_rak_v1";
  if (W.BMRak) return;
  function en() { try { return (localStorage.getItem("bm_lang") || "id") === "en"; } catch (e) { return false; } }
  function L(a, b) { return en() ? b : a; }
  function T(o) { return o ? (en() ? o.en || o.id : o.id) : ""; }
  function load() { var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {} s = s && typeof s === "object" ? s : {}; s.read = s.read || {}; s.fav = s.fav || {}; s.recent = s.recent || []; return s; }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function sfx(n) { try { W.BabyMo && BabyMo.sfx && BabyMo.sfx(n); } catch (e) {} }
  function age() { try { return (W.BMProfiles && BMProfiles.age && BMProfiles.age()) || ""; } catch (e) { return ""; } }
  var GREET = ["Pilih buku, yuk! Mo bacakan ceritanya untukmu.", "Pick a book! Mo will read the story to you."];
  /* calm night-time books: Dreamtime's "Cerita malam ini" and the evening row on the shelf */
  var BEDTIME = ["selamat-tidur-sayang", "siapa-yang-tidur-duluan", "kasur-baru-baby-mo", "ke-mana-kita-saat-tidur", "ais-dan-kamar-yang-gelap",
    "saat-lampu-padam-bintang-menyala", "satu-selimut-untuk-berdua", "bintang-bintang-rasa-syukur", "lagu-paus-untuk-bayinya", "permintaan-pada-bintang-jatuh",
    "gigi-mo-dan-kuman-nakal", "jingga-ikan-badut-mencari-rumah", "kemah-di-halaman-belakang", "apakah-allah-melihatku", "monster-gigi-takut-sikat"];
  var BED = { key: "_bed", title: { id: "Cerita Sebelum Tidur", en: "Bedtime Stories" }, age: "" };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function evening() { var h = new Date().getHours(); return h >= 17 || h < 5; }
  /* tonight's bedtime book: a new one each night (before 05:00 counts as last night), every book once per round */
  function tonight() {
    var d = new Date(); if (d.getHours() < 5) d.setDate(d.getDate() - 1);
    var day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), n = BEDTIME.length, round = Math.floor(day / n);
    var o = BEDTIME.map(function (_, i) { return i; }), h = (round * 2654435761) >>> 0;
    for (var i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; var j = (h >>> 8) % (i + 1), t = o[i]; o[i] = o[j]; o[j] = t; }
    return BEDTIME[o[day % n]];
  }
  var OTHER = { key: "", title: { id: "Cerita Lainnya", en: "More Stories" }, age: "" };
  var COL = ["#FF8A3D", "#10A765", "#7B61FF", "#16A3E0", "#FF6FA3", "#E8A200"];
  var shelf = null, root = null, io = null, busy = false;

  function css() {
    if (D.getElementById("bm-rak-css")) return;
    var st = D.createElement("style"); st.id = "bm-rak-css";
    st.textContent = [
      ".rk{position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;background:linear-gradient(180deg,#FFF3E0,#FFE6CC);color:#3A2410;font-family:'Nunito',system-ui,sans-serif;opacity:0;transform:translateY(18px);transition:opacity .25s,transform .3s cubic-bezier(.2,.9,.3,1)}",
      ".rk.open{opacity:1;transform:none}",
      ".rk-top{display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top) + 10px) 16px 10px}",
      ".rk-x{width:46px;height:46px;flex:0 0 auto;border-radius:50%;border:none;display:grid;place-items:center;background:#fff;color:#C2410C;cursor:pointer;box-shadow:0 6px 16px -8px rgba(120,60,0,.5)}.rk-x svg{width:24px;height:24px}",
      ".rk-h{flex:1;min-width:0}.rk-h b{display:block;font:700 26px/1.1 'Fredoka','Nunito',sans-serif}.rk-h small{font-weight:800;font-size:13.5px;color:#8A5A3A}",
      ".rk-mo{width:58px;height:58px;object-fit:contain;flex:0 0 auto;animation:rkBob 3s ease-in-out infinite}@keyframes rkBob{50%{transform:translateY(-4px)}}",
      ".rk-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 0 calc(env(safe-area-inset-bottom) + 28px)}",
      ".rk-hero{display:flex;align-items:center;gap:12px;margin:4px 16px 6px;padding:12px 14px;border:none;width:calc(100% - 32px);border-radius:24px;text-align:left;cursor:pointer;color:#fff;font:inherit;background:linear-gradient(120deg,#FF8A3D,#E8590C);box-shadow:0 14px 28px -16px rgba(160,60,0,.9)}",
      ".rk-hero .th{width:66px;height:66px;flex:0 0 auto;border-radius:18px;overflow:hidden;background:#FFF6E6}.rk-hero .th svg{width:100%;height:100%;display:block}",
      ".rk-hero .tx{flex:1;min-width:0}.rk-hero small{display:block;font-weight:900;font-size:12px;letter-spacing:.1em;text-transform:uppercase;opacity:.9}.rk-hero b{display:block;font-weight:900;font-size:18px;line-height:1.2}.rk-hero span{font-weight:700;font-size:13.5px;opacity:.92}",
      ".rk-hero .go{font-size:26px;font-weight:900}",
      ".rk-sec{margin-top:16px}.rk-st{display:flex;align-items:baseline;gap:8px;padding:0 16px 8px;font-weight:900;font-size:18px}.rk-st i{width:10px;height:10px;border-radius:50%;flex:0 0 auto;align-self:center}",
      ".rk-st .ag{flex:0 0 auto;white-space:nowrap;font-weight:800;font-size:12.5px;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.75);color:#8A5A3A}.rk-st .ct{flex:0 0 auto;margin-left:auto;font-weight:800;font-size:13px;color:#8A5A3A}",
      ".rk-row{display:flex;gap:12px;overflow-x:auto;padding:2px 16px 8px;scroll-snap-type:x proximity;scrollbar-width:none}.rk-row::-webkit-scrollbar{display:none}",
      ".rk-b{flex:0 0 auto;width:124px;border:none;background:none;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit;scroll-snap-align:start}",
      ".rk-cv{position:relative;width:124px;height:155px;border-radius:18px;overflow:hidden;background:linear-gradient(160deg,#FFE0B8,#FFC891);box-shadow:0 10px 20px -12px rgba(120,60,0,.6),inset 0 0 0 1px rgba(0,0,0,.04)}",
      ".rk-cv svg{width:100%;height:100%;display:block}.rk-cv::before{content:'';position:absolute;left:0;top:0;bottom:0;width:7px;background:linear-gradient(90deg,rgba(0,0,0,.18),transparent);z-index:1}",
      ".rk-cv .ok{position:absolute;right:6px;top:6px;z-index:2;width:28px;height:28px;border-radius:50%;background:#10A765;color:#fff;display:grid;place-items:center;box-shadow:0 0 0 2.5px #fff}.rk-cv .ok svg{width:16px;height:16px}",
      ".rk-cv .lk{position:absolute;right:6px;bottom:6px;z-index:2;width:30px;height:30px;border-radius:50%;background:rgba(58,36,16,.78);color:#FFD34D;display:grid;place-items:center;box-shadow:0 0 0 2px rgba(255,255,255,.85)}.rk-cv .lk svg{width:17px;height:17px}.rk-cv.sm .lk{width:22px;height:22px;right:3px;bottom:3px}.rk-cv.sm .lk svg{width:13px;height:13px}",
      ".rk-cv .ld{position:absolute;inset:0;z-index:3;display:grid;place-items:center;background:rgba(255,246,230,.7)}.rk-cv .ld i{width:34px;height:34px;border-radius:50%;border:4px solid #FFD9B0;border-top-color:#E8590C;animation:rkSpin .8s linear infinite}@keyframes rkSpin{to{transform:rotate(1turn)}}",
      ".rk-b b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:7px;font-weight:800;font-size:13.5px;line-height:1.25}",
      ".rk-b:active .rk-cv{transform:scale(.95)}",
      ".rk-q{display:flex;align-items:center;gap:8px;padding:0 16px 8px}.rk-qb{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:48px;padding:0 14px;border-radius:999px;background:#fff;color:#C2410C;box-shadow:0 6px 16px -10px rgba(120,60,0,.55),inset 0 0 0 2px rgba(232,89,12,.12)}",
      ".rk-qb:focus-within{box-shadow:0 6px 16px -10px rgba(120,60,0,.55),inset 0 0 0 2.5px #E8590C}.rk-qb svg{width:22px;height:22px;flex:0 0 auto}",
      ".rk-qb input{flex:1;min-width:0;border:none;outline:none;background:none;font:800 16px 'Nunito',sans-serif;color:#3A2410;-webkit-appearance:none;appearance:none}.rk-qb input::placeholder{color:#B08A6A;font-weight:700}.rk-qb input::-webkit-search-cancel-button{display:none}",
      ".rk-qx{width:44px;height:44px;flex:0 0 auto;border-radius:50%;border:none;display:grid;place-items:center;background:#fff;color:#8A5A3A;cursor:pointer;box-shadow:0 6px 16px -10px rgba(120,60,0,.55)}.rk-qx[hidden]{display:none}.rk-qx svg{width:20px;height:20px}",
      ".rk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:16px 12px;padding:2px 16px 8px;justify-items:center}",
      ".rk-none{display:flex;flex-direction:column;align-items:center;gap:6px;margin:16px;padding:20px 16px;border-radius:24px;background:rgba(255,255,255,.75);text-align:center}.rk-none img{width:110px;height:110px;object-fit:contain}.rk-none b{font-size:17px}.rk-none span{font-weight:700;color:#8A5A3A}",
      "html[data-theme='dark'] .rk-qb,html[data-theme='dark'] .rk-qx{background:#2E2442;color:#FFB938}html[data-theme='dark'] .rk-qb input{color:#FFF1E2}html[data-theme='dark'] .rk-qb input::placeholder{color:#A898B8}",
      "html[data-theme='dark'] .rk-chip{background:#2E2442}html[data-theme='dark'] .rk-chip.on{background:var(--c);color:#fff}html[data-theme='dark'] .rk-prog{background:#2E2442}html[data-theme='dark'] .rk-ptx span{color:#D8C8B8}html[data-theme='dark'] .rk-pbar{background:#3E3058}",
      "html[data-theme='dark'] .rk-ftdots i{background:rgba(255,255,255,.25)}html[data-theme='dark'] .rk-ftdots i.c{background:#FFB938}html[data-theme='dark'] .rk-sec.tint{background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1.5px var(--tint)}",
      "html[data-theme='dark'] .rk-shelf::after{background:linear-gradient(180deg,#8A6A9A,#5E4672 60%,#45325A)}html[data-theme='dark'] .rk-ft{box-shadow:0 16px 30px -18px rgba(0,0,0,.9)}",
      "html[data-theme='dark'] .rk-none{background:rgba(46,36,66,.8)}html[data-theme='dark'] .rk-none span{color:#D8C8B8}",
      ".rk-ftrow{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 16px 4px;scrollbar-width:none}.rk-ftrow::-webkit-scrollbar{display:none}",
      ".rk-ft{position:relative;overflow:hidden;flex:0 0 calc(100% - 44px);max-width:560px;scroll-snap-align:center;display:flex;align-items:center;gap:14px;padding:16px;border:none;border-radius:28px;text-align:left;cursor:pointer;font:inherit;color:#fff;background:linear-gradient(135deg,var(--c),var(--c2));box-shadow:0 16px 30px -18px rgba(80,40,0,.75)}",
      ".rk-ft .bub{position:absolute;border-radius:50%;background:rgba(255,255,255,.16);pointer-events:none}.rk-ft .bub.a{width:170px;height:170px;right:-50px;top:-60px}.rk-ft .bub.b{width:90px;height:90px;right:70px;bottom:-50px;background:rgba(255,255,255,.1)}",
      ".rk-ft .cv{position:relative;flex:0 0 auto;width:118px;height:148px;border-radius:18px;overflow:hidden;background:#FFF6E6;transform:rotate(-4deg);box-shadow:0 12px 22px -10px rgba(0,0,0,.55),0 0 0 4px rgba(255,255,255,.9)}.rk-ft .cv svg{width:100%;height:100%;display:block}",
      ".rk-ft .cv .ok{position:absolute;right:6px;top:6px;width:26px;height:26px;border-radius:50%;background:#10A765;color:#fff;display:grid;place-items:center;box-shadow:0 0 0 2.5px #fff}.rk-ft .cv .ok svg{width:15px;height:15px}",
      ".rk-ft .tx{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}.rk-ft small{font-weight:900;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;opacity:.92;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
      ".rk-ft b{font:700 21px/1.15 'Fredoka','Nunito',sans-serif;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 2px 6px rgba(0,0,0,.18)}",
      ".rk-ft .go{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;margin-top:4px;padding:8px 13px;border-radius:999px;background:#fff;color:var(--c);font-weight:900;font-size:13.5px;white-space:nowrap;box-shadow:0 6px 14px -8px rgba(0,0,0,.5)}.rk-ft .go svg{width:18px;height:18px}",
      ".rk-ft:active{transform:scale(.98)}",
      ".rk-ftdots{display:flex;justify-content:center;gap:6px;margin-top:8px}.rk-ftdots i{width:8px;height:8px;border-radius:50%;background:rgba(138,90,58,.3);transition:width .2s}.rk-ftdots i.c{width:20px;border-radius:4px;background:#E8590C}",
      ".rk-cv .hf{position:absolute;left:12px;top:7px;z-index:2;width:26px;height:26px;border-radius:50%;background:#fff;color:#F43F5E;display:grid;place-items:center;box-shadow:0 2px 6px rgba(0,0,0,.2)}.rk-cv .hf svg{width:16px;height:16px}",
      ".rk-crow{display:flex;gap:10px;overflow-x:auto;padding:2px 16px 4px;scrollbar-width:none}.rk-crow::-webkit-scrollbar{display:none}",
      ".rk-cb{flex:0 0 auto;width:min(300px,82vw);display:flex;align-items:center;gap:11px;padding:9px 12px 9px 9px;border:none;border-radius:20px;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:0 8px 18px -14px rgba(120,60,0,.6)}",
      ".rk-cv.sm{width:58px!important;height:72px!important;flex:0 0 auto;border-radius:12px}.rk-cb .tx{flex:1;min-width:0}.rk-cb b{display:block;font-weight:900;font-size:14.5px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rk-cb small{display:block;font-weight:700;font-size:12.5px;color:#8A5A3A;margin-top:2px}",
      ".rk-cb .bar{display:block;height:7px;border-radius:4px;background:#FFE6CC;margin-top:6px;overflow:hidden}.rk-cb .bar i{display:block;height:100%;background:linear-gradient(90deg,#34D399,#10A765)}",
      ".rk-cb .go{width:40px;height:40px;flex:0 0 auto;border-radius:50%;display:grid;place-items:center;background:#10A765;color:#fff}.rk-cb .go svg{width:20px;height:20px}",
      "html[data-theme='dark'] .rk-cb{background:#2E2442}html[data-theme='dark'] .rk-cb small{color:#D8C8B8}html[data-theme='dark'] .rk-cb .bar{background:#3E3058}",
      ".rk-chips{display:flex;gap:8px;overflow-x:auto;padding:14px 16px 4px;scrollbar-width:none}.rk-chips::-webkit-scrollbar{display:none}",
      ".rk-chip{flex:0 0 auto;border:none;cursor:pointer;min-height:40px;padding:8px 15px;border-radius:999px;font:800 14px 'Nunito',sans-serif;color:var(--c);background:#fff;box-shadow:inset 0 0 0 2px var(--c),0 4px 10px -8px rgba(0,0,0,.4);white-space:nowrap}.rk-chip.on{background:var(--c);color:#fff}",
      ".rk-prog{display:flex;align-items:center;gap:12px;margin:12px 16px 0;padding:12px 14px;border-radius:22px;background:#fff;box-shadow:0 8px 18px -14px rgba(120,60,0,.6)}",
      ".rk-pstar{position:relative;width:52px;height:52px;flex:0 0 auto}.rk-pstar svg{width:100%;height:100%;animation:rkTw 3s ease-in-out infinite}.rk-pstar b{position:absolute;inset:0;display:grid;place-items:center;padding-top:4px;font-weight:900;font-size:15px;color:#7A4A00}",
      "@keyframes rkTw{50%{transform:rotate(8deg) scale(1.06)}}",
      ".rk-ptx{flex:1;min-width:0}.rk-ptx b{display:block;font-weight:900;font-size:15px}.rk-ptx span{display:block;font-weight:700;font-size:13px;color:#8A5A3A;margin-top:1px}",
      ".rk-pbar{height:9px;border-radius:5px;background:#FFE6CC;margin-top:7px;overflow:hidden}.rk-pbar i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#FFB938,#E8590C)}",
      ".rk-sec.tint{margin:16px 10px 0;padding:12px 0 4px;border-radius:26px;background:var(--tint)}.rk-sec.tint .rk-st{padding:0 14px 8px}.rk-sec.tint .rk-row{padding-left:14px;padding-right:14px}",
      ".rk-st button.ct{border:none;background:none;font:inherit;font-weight:800;font-size:13px;color:var(--c,#8A5A3A);cursor:pointer;padding:4px 0 4px 8px}",
      ".rk-shelf{position:relative;--cvh:155px}.rk-shelf::after{content:'';position:absolute;left:6px;right:6px;top:calc(var(--cvh) - 5px);height:14px;border-radius:4px 4px 8px 8px;background:linear-gradient(180deg,#F2C48D,#D69457 60%,#B8763F);box-shadow:0 8px 12px -8px rgba(90,45,0,.7);z-index:0;pointer-events:none}",
      ".rk-shelf .rk-row{position:relative;z-index:1}.rk-shelf .rk-b b{margin-top:16px}",
      ".rk-sec.big .rk-shelf{--cvh:198px}.rk-sec.big .rk-b,.rk-sec.big .rk-cv{width:158px}.rk-sec.big .rk-cv{height:198px}",
      ".rk-off{margin:10px 16px;padding:12px 14px;border-radius:18px;background:#fff;font-weight:800;font-size:15px;text-align:center}",
      "html[data-theme='dark'] .rk{background:linear-gradient(180deg,#1E1830,#2A1F3A);color:#FFF1E2}",
      "html[data-theme='dark'] .rk-x{background:#2E2442;color:#FFB938}html[data-theme='dark'] .rk-h small,html[data-theme='dark'] .rk-st .ct{color:#D8C8B8}",
      "html[data-theme='dark'] .rk-st .ag{background:rgba(255,255,255,.1);color:#E8D8C8}html[data-theme='dark'] .rk-off{background:#2E2442}",
      "html[data-theme='dark'] .rk-cv{box-shadow:0 10px 20px -12px rgba(0,0,0,.8)}",
      "@media (max-width:359px){.rk-ft{gap:11px;padding:13px}.rk-ft .cv{width:92px;height:116px}.rk-ft b{font-size:17px}.rk-ft .go{padding:7px 11px;font-size:12.5px}}",
      "@media (min-width:700px){.rk-b,.rk-cv{width:150px}.rk-cv{height:188px}.rk-shelf{--cvh:188px}.rk-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.rk-sec.big .rk-shelf{--cvh:238px}.rk-sec.big .rk-b,.rk-sec.big .rk-cv{width:190px}.rk-sec.big .rk-cv{height:238px}.rk-ft{flex-basis:calc(50% - 22px)}.rk-ft .cv{width:150px;height:188px}.rk-ft b{font-size:25px}}",
      "@media (prefers-reduced-motion:reduce){.rk,.rk-mo,.rk-pstar svg,.rk-cv .ld i{animation:none!important;transition:none!important}}"
    ].join("\n");
    D.head.appendChild(st);
  }
  var IC = {
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="currentColor"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.6 6.9 4.6c2 0 3.6 1.2 5.1 3 1.5-1.8 3.1-3 5.1-3 3.5 0 5.5 3.4 4.2 6.7-1.8 4.6-9.3 9.2-9.3 9.2z" fill="currentColor"/></svg>',
    read: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="#FFC531" stroke="#E8A200" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    find: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };

  function getShelf(cb) {
    if (shelf) return cb(shelf);
    fetch("rak/shelf.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { shelf = j; cb(j); }, function () { cb(null); });
  }
  /* series that fit the child's age go first (profile age is optional) */
  function fits(band, a) {
    var m = /(\d+)\D+(\d+)/.exec(band || ""), n = { "2-3": 3, "4-5": 4.5, "6-8": 7 }[a];
    return m && n ? n >= +m[1] - 0.5 && n <= +m[2] + 0.5 : false;
  }
  function sections(sh) {
    var by = {}, a = age();
    sh.books.forEach(function (b) { (by[b.series] = by[b.series] || []).push(b); });
    var out = sh.series.filter(function (s) { return by[s.key]; }).map(function (s, i) { return { s: s, books: by[s.key], c: COL[i % COL.length], i: i }; });
    if (a) out.sort(function (x, y) { return (fits(y.s.age, a) - fits(x.s.age, a)) || x.i - y.i; });
    if (evening()) {
      var bs = {}; sh.books.forEach(function (b) { bs[b.slug] = b; });
      var t = tonight(), bed = BEDTIME.filter(function (s) { return bs[s]; }).sort(function (x, y) { return (y === t) - (x === t); }).map(function (s) { return bs[s]; });
      if (bed.length) out.unshift({ s: BED, books: bed, c: "#7B61FF" });
    }
    if (by[""]) out.push({ s: OTHER, books: by[""], c: "#8A5A3A" });
    return out;
  }
  function bookBtn(b, st) {
    return '<button class="rk-b" data-slug="' + esc(b.slug) + '"><div class="rk-cv" data-th="' + esc(b.slug) + '">' + lockOf(b.slug) + (st.read[b.slug] ? '<span class="ok">' + IC.ok + "</span>" : "") + (st.fav && st.fav[b.slug] ? '<span class="hf">' + IC.heart + "</span>" : "") + "</div><b>" + esc(T(b.title)) + "</b></button>";
  }
  /* ── front page (20 Dec 2026): Mo's picks carousel, series chips, progress, shelves with planks ── */
  var cat = "";
  function colorOf(key) { if (key === "_other" || key === "") return "#C2410C"; var i = 0; shelf.series.forEach(function (x, k) { if (x.key === key) i = k; }); return key === BED.key ? "#7B61FF" : COL[i % COL.length]; }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
  function dayNo() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seriesOf(key) { var r = null; shelf.series.forEach(function (x) { if (x.key === key) r = x; }); return r; }
  /* three picks a day: unread first, books that fit the child's age first, different series */
  function picks(st) {
    var a = age(), d = dayNo(), used = {}, out = [];
    var list = shelf.books.slice().sort(function (x, y) {
      var sx = seriesOf(x.series), sy = seriesOf(y.series);
      return (!!st.read[x.slug] - !!st.read[y.slug]) || ((a ? fits(sy && sy.age, a) : 0) - (a ? fits(sx && sx.age, a) : 0)) || (hash(x.slug + d) - hash(y.slug + d));
    });
    list.forEach(function (b) { if (out.length < 3 && !used[b.series] && bookFree(b.slug)) { used[b.series] = 1; out.push(b); } });   // Mo only picks books the child can open
    return out;
  }
  function greet() {
    var h = new Date().getHours();
    if (h < 11) return L("Selamat pagi! Ini pilihan Mo hari ini", "Good morning! Here are Mo's picks today");
    if (h < 15) return L("Halo! Ini pilihan Mo hari ini", "Hi there! Here are Mo's picks today");
    if (h < 18) return L("Selamat sore! Ini pilihan Mo hari ini", "Good afternoon! Here are Mo's picks today");
    return L("Selamat malam! Ini pilihan Mo malam ini", "Good evening! Here are Mo's picks tonight");
  }
  function featured(st) {
    var ps = picks(st); if (!ps.length) return "";
    var h = '<div class="rk-sec rk-fts"><div class="rk-st"><i style="background:#FFB938"></i>' + greet() + '</div><div class="rk-ftrow">';
    ps.forEach(function (b, k) {
      var c = colorOf(b.series), se = seriesOf(b.series);
      h += '<button class="rk-ft" data-slug="' + esc(b.slug) + '" style="--c:' + c + ";--c2:" + rgba(c, .78) + '">' +
        '<span class="bub a"></span><span class="bub b"></span><span class="cv">' + (b.thumb || "") + (st.read[b.slug] ? '<span class="ok">' + IC.ok + "</span>" : "") + "</span>" +
        '<span class="tx"><small>' + esc(se ? T(se.title) : L("Pilihan Mo", "Mo's pick")) + "</small><b>" + esc(T(b.title)) + "</b>" +
        '<span class="go">' + IC.read + L("Baca sekarang", "Read now") + "</span></span></button>";
    });
    return h + '</div><div class="rk-ftdots">' + ps.map(function (_, k) { return '<i class="' + (k ? "" : "c") + '"></i>'; }).join("") + "</div></div>";
  }
  function chips() {
    var h = '<div class="rk-chips" role="tablist"><button class="rk-chip' + (cat ? "" : " on") + '" data-cat="" style="--c:#E8590C">' + L("Semua", "All") + "</button>";
    shelf.series.forEach(function (x) { if (shelf.books.some(function (b) { return b.series === x.key; })) h += '<button class="rk-chip' + (cat === x.key ? " on" : "") + '" data-cat="' + esc(x.key) + '" style="--c:' + colorOf(x.key) + '">' + esc(T(x.title)) + "</button>"; });
    if (shelf.books.some(function (b) { return !b.series; })) h += '<button class="rk-chip' + (cat === "_other" ? " on" : "") + '" data-cat="_other" style="--c:#C2410C">' + esc(T(OTHER.title)) + "</button>";
    return h + "</div>";
  }
  function progress(st) {
    var n = shelf.books.length, r = shelf.books.filter(function (b) { return st.read[b.slug]; }).length;
    var goals = [1, 5, 10, 25, 50, 100, n], g = n; for (var k = 0; k < goals.length; k++) if (goals[k] > r) { g = goals[k]; break; }
    var pct = Math.round(r / n * 100), left = g - r;
    var msg = r >= n ? L("MasyaAllah, semua buku sudah dibaca!", "MasyaAllah, every book has been read!")
      : r === 0 ? L("Baca buku pertamamu dan dapatkan bintang!", "Read your first book and earn a star!")
      : L("Tinggal " + left + " buku lagi menuju " + g + " buku!", left + " more " + (left === 1 ? "book" : "books") + " to reach " + g + "!");
    return '<div class="rk-prog"><div class="rk-pstar">' + IC.star + "<b>" + r + '</b></div><div class="rk-ptx"><b>' + L("Sudah dibaca: " + r + " dari " + n + " buku", r + " of " + n + " books read") + "</b><span>" + msg + '</span><div class="rk-pbar"><i style="width:' + Math.max(r ? 3 : 0, pct) + '%"></i></div></div></div>';
  }
  /* "Lanjutkan membaca": shelf books left part-way (any day), with how far along they are */
  function continueRow() {
    var ip = []; try { ip = W.BMBook && BMBook.inProgress ? BMBook.inProgress() : []; } catch (e) {}
    var byS = {}; shelf.books.forEach(function (b) { byS[b.slug] = b; });
    ip = ip.filter(function (x) { return byS[x.slug]; }).slice(0, 6); if (!ip.length) return "";
    return '<div class="rk-sec rk-cont">' + secHead("#10A765", L("Lanjutkan membaca", "Continue reading")) + '<div class="rk-crow">' + ip.map(function (x) {
      var b = byS[x.slug], pct = Math.round(x.page / Math.max(1, x.n - 1) * 100);
      return '<button class="rk-cb" data-slug="' + esc(b.slug) + '"><span class="rk-cv sm" data-th="' + esc(b.slug) + '"></span><span class="tx"><b>' + esc(T(b.title)) + "</b><small>" + L("Halaman " + x.page + " dari " + (x.n - 1), "Page " + x.page + " of " + (x.n - 1)) + '</small><span class="bar"><i style="width:' + pct + '%"></i></span></span><span class="go">' + IC.read + "</span></button>";
    }).join("") + "</div></div>";
  }
  function shelfRow(books, st) { return '<div class="rk-shelf"><div class="rk-row">' + books.map(function (b) { return bookBtn(b, st); }).join("") + "</div></div>"; }
  function secHead(dot, title, extra) { return '<div class="rk-st"><i style="background:' + dot + '"></i>' + title + (extra || "") + "</div>"; }
  function paint() {
    if (!root) return;
    var body = root.querySelector(".rk-body"), st = load();
    if (!shelf) { body.innerHTML = '<div class="rk-off">' + L("Rak buku belum bisa dibuka. Coba lagi sebentar, ya.", "The bookshelf couldn't open. Please try again in a moment.") + "</div>"; return; }
    if (fold(query).trim()) return paintFound(body, st);
    if (cat) return paintCat(body, st);
    var keep = body.scrollTop, h = continueRow() + featured(st) + chips(), story = null;
    try { story = W.BMStory && BMStory.status ? BMStory.status() : null; } catch (e) {}
    if (story) h += '<button class="rk-hero"><span class="th">' + story.thumb + '</span><span class="tx"><small>' + L("Cerita Mo · Bab ", "Mo's Story · Chapter ") + story.n + "/7</small><b>" + esc(story.title) + "</b><span>" + esc(story.sub) + '</span></span><span class="go" aria-hidden="true">›</span></button>';
    h += progress(st);
    var byS = {}; shelf.books.forEach(function (b) { byS[b.slug] = b; });
    var rec = st.recent.map(function (s) { return byS[s]; }).filter(Boolean).slice(0, 10);
    var favs = Object.keys(st.fav).sort(function (x, y) { return st.fav[y] - st.fav[x]; }).map(function (s) { return byS[s]; }).filter(Boolean);
    if (favs.length) h += '<div class="rk-sec rk-favs">' + secHead("#F43F5E", L("Favoritku", "My favourites"), '<span class="ag">' + favs.length + "</span>") + shelfRow(favs, st) + "</div>";
    if (rec.length) h += '<div class="rk-sec">' + secHead("#E8590C", L("Baru dibaca", "Read recently")) + shelfRow(rec, st) + "</div>";
    var secs = sections(shelf), picked = {}; picks(st).forEach(function (b) { picked[b.slug] = 1; });
    var fresh = shelf.books.filter(function (b) { return !st.read[b.slug] && !picked[b.slug]; }).sort(function (x, y) { return hash(x.slug + "n" + dayNo()) - hash(y.slug + "n" + dayNo()); }).slice(0, 10);
    secs.forEach(function (x, k) {
      var done = x.books.filter(function (b) { return st.read[b.slug]; }).length, big = k % 4 === 1;
      h += '<div class="rk-sec tint' + (big ? " big" : "") + '" style="--c:' + x.c + ";--tint:" + rgba(x.c, .13) + '">' + secHead(x.c, esc(T(x.s.title)), (x.s.age ? '<span class="ag">' + esc(x.s.age) + L(" th", " yrs") + "</span>" : "") + (x.s !== BED ? '<button class="ct" data-cat="' + esc(x.s.key || "_other") + '">' + done + "/" + x.books.length + " ›</button>" : '<span class="ct">' + done + "/" + x.books.length + "</span>")) + shelfRow(x.books, st) + "</div>";
      if (k === 1 && fresh.length > 3) h += '<div class="rk-sec rk-new">' + secHead("#10A765", L("Belum pernah kamu baca", "New for you"), '<span class="ag">' + L("acak setiap hari", "shuffled daily") + "</span>") + shelfRow(fresh, st) + "</div>";
    });
    body.innerHTML = h;
    body.scrollTop = keep;
    wireBody(body);
  }
  function paintCat(body, st) {
    var x = cat === "_other" ? OTHER : seriesOf(cat), books = shelf.books.filter(function (b) { return cat === "_other" ? !b.series : b.series === cat; }), c = colorOf(cat);
    var done = books.filter(function (b) { return st.read[b.slug]; }).length;
    body.innerHTML = chips() + '<div class="rk-sec tint" style="--c:' + c + ";--tint:" + rgba(c, .13) + '">' + secHead(c, esc(x ? T(x.title) : ""), (x && x.age ? '<span class="ag">' + esc(x.age) + L(" th", " yrs") + "</span>" : "") + '<span class="ct">' + done + "/" + books.length + "</span>") +
      '<div class="rk-grid">' + books.map(function (b) { return bookBtn(b, st); }).join("") + "</div></div>";
    body.scrollTop = 0;
    wireBody(body);
  }
  function wireBody(body) {
    var hero = body.querySelector(".rk-hero");
    if (hero) hero.onclick = function () { sfx("tap"); try { BMStory.open(); } catch (e) {} };
    body.querySelectorAll(".rk-b,.rk-ft,.rk-cb").forEach(function (el) { el.onclick = function () { openBook(el.getAttribute("data-slug"), el); }; });
    body.querySelectorAll("[data-cat]").forEach(function (el) { el.onclick = function () { sfx("tap"); cat = el.getAttribute("data-cat"); paint(); if (!cat) body.scrollTop = 0; var on = body.querySelector(".rk-chip.on"); if (on && on.scrollIntoView) try { on.scrollIntoView({ inline: "center", block: "nearest" }); } catch (e) {} }; });
    var fr = body.querySelector(".rk-ftrow"), dots = body.querySelectorAll(".rk-ftdots i");
    if (fr) fr.addEventListener("scroll", function () { var k = Math.round(fr.scrollLeft / Math.max(1, fr.firstChild.offsetWidth + 12)); dots.forEach(function (d, j) { d.classList.toggle("c", j === k); }); }, { passive: true });
    lazyThumbs(body);
  }
  function lazyThumbs(body) {
    var byS = {}; shelf.books.forEach(function (b) { byS[b.slug] = b; });
    var fill = function (el) { if (el.getAttribute("data-done")) return; el.setAttribute("data-done", "1"); var b = byS[el.getAttribute("data-th")]; if (b && b.thumb) el.insertAdjacentHTML("afterbegin", b.thumb); };
    var cvs = body.querySelectorAll(".rk-cv");
    if (io) io.disconnect();
    if (!W.IntersectionObserver) { cvs.forEach(fill); return; }
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { fill(e.target); io.unobserve(e.target); } }); }, { root: null, rootMargin: "200px 300px" });
    cvs.forEach(function (c) { io.observe(c); });
  }
  function kickOf(slug) {
    var b = null; shelf.books.forEach(function (x) { if (x.slug === slug) b = x; });
    var s = null; shelf.series.forEach(function (x) { if (b && x.key === b.series) s = x; });
    return { b: b, kick: s ? T(s.title) : L("Buku Cerita", "Storybooks") };
  }
  function lockOf(slug) { return bookFree(slug) ? "" : '<span class="lk">' + IC.lock + "</span>"; }
  /* free version: the 15 bedtime books, the first 2 books of every series and the first 5 other books (shelf order) */
  function bookFree(slug) {
    if (!W.BMUnlock || BMUnlock.owned() || BEDTIME.indexOf(slug) >= 0 || !shelf) return true;
    var n = {}, ok = false;
    shelf.books.some(function (b) { var k = b.series || "_other"; n[k] = (n[k] || 0) + 1; if (b.slug === slug) { ok = n[k] <= (b.series ? 2 : 5); return true; } return false; });
    return ok;
  }
  function openBook(slug, el, opt) {
    if (!bookFree(slug)) { BMUnlock.allow("buku", 1, { title: [kickOf(slug).b ? kickOf(slug).b.title.id : "Buku ini", kickOf(slug).b ? kickOf(slug).b.title.en : "This book"], heading: ["Buku ini ada di Baby Mo Lengkap", "This book is in the full Baby Mo"], onDone: function () { paint(); openBook(slug, el, opt); } }); return; }
    if (busy || !W.BMBook || !BMBook.openWeb) return; busy = true; sfx("tap");
    var cv = el && el.querySelector(".rk-cv,.cv"), ld = null;
    if (cv) { ld = D.createElement("span"); ld.className = "ld"; ld.innerHTML = "<i></i>"; cv.appendChild(ld); }
    fetch("rak/" + encodeURIComponent(slug) + ".json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (w) {
      busy = false; if (ld) ld.remove();
      var k = kickOf(slug), st = load();
      st.recent = [slug].concat(st.recent.filter(function (s) { return s !== slug; })).slice(0, 12); save(st);
      w.kick = (opt && opt.kick) || k.kick; w.thumb = k.b && k.b.thumb;
      w.tap = shelf && shelf.tap;   // names said when a child taps a thing in the picture
      if (opt) { w.dark = opt.dark; w.doneLabel = opt.doneLabel; }
      w.fav = { is: function () { return !!load().fav[slug]; }, toggle: function () { var s = load(); if (s.fav[slug]) delete s.fav[slug]; else s.fav[slug] = Date.now(); save(s); return !!s.fav[slug]; } };
      w.onDone = function () {
        var s = load(); s.read[slug] = 1;
        // reading log for the grown-ups' "This week" card (this device only)
        var d = new Date(), ds = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
        s.log = (s.log || []).concat([{ d: ds, s: slug, t: [k.b ? k.b.title.id : slug, k.b ? k.b.title.en : slug] }]).slice(-120); save(s);
        try { W.dispatchEvent(new Event("bm:read")); } catch (e) {}
        try { W.BabyMo && BabyMo.sfx && BabyMo.sfx("win"); } catch (e) {}
        try { return !!(W.BabyMo && BabyMo.daily && BabyMo.daily.reward("rak", "read", 1)); } catch (e) { return false; }
      };
      w.onClose = function () { paint(); if (opt && opt.onClose) opt.onClose(); };
      BMBook.openWeb(w);
    }, function () {
      busy = false; if (ld) ld.remove();
      if (opt && opt.onFail) return opt.onFail();
      if (!root) return;
      var off = D.createElement("div"); off.className = "rk-off"; off.textContent = L("Buku ini belum bisa dibuka. Coba lagi, ya.", "This book couldn't open. Please try again.");
      root.querySelector(".rk-body").prepend(off); setTimeout(function () { off.remove(); }, 3000);
    });
  }

  /* search: titles (both languages) and series names; accents, case and punctuation ignored */
  var query = "";
  function fold(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’‘`]/g, "").replace(/[^a-z0-9\u0600-\u06ff]+/g, " "); }
  var SYN = { tidur: "sleep bed", sleep: "tidur bed", malam: "night tidur", night: "malam tidur",
    sholat: "salat shalat prayer pray", prayer: "sholat salat shalat", doa: "dua du a pray", dua: "doa", gigi: "teeth tooth sikat brush", teeth: "gigi sikat",
    ikan: "fish laut sea", fish: "ikan laut", laut: "sea ocean ikan", sea: "laut ikan", hewan: "animal", animal: "hewan binatang", tenis: "tennis", tennis: "tenis",
    ramadan: "ramadhan puasa fasting", puasa: "fasting ramadan ramadhan", allah: "iman faith", ibu: "umi mum mom", ayah: "abi dad", mom: "umi ibu", dad: "abi ayah" };
  function hay(b, sMap) {
    if (b._h) return b._h;
    var se = sMap[b.series];
    return (b._h = " " + fold([b.title && b.title.id, b.title && b.title.en, se && se.title && se.title.id, se && se.title && se.title.en, b.slug.replace(/-/g, " ")].join(" ")) + " ");
  }
  function search(q) {
    var sMap = {}; shelf.series.forEach(function (x) { sMap[x.key] = x; });
    var words = fold(q).trim().split(/\s+/).filter(Boolean);
    var scored = [];
    shelf.books.forEach(function (b) {
      var h = hay(b, sMap), score = 0, ok = words.every(function (w) {
        var alts = [w].concat((SYN[w] || "").split(" ").filter(Boolean));
        var hit = 0; alts.forEach(function (a, k) { if (h.indexOf(" " + a) >= 0) hit = Math.max(hit, k ? 1 : 3); else if (!k && w.length > 2 && h.indexOf(a) >= 0) hit = Math.max(hit, 2); });
        score += hit; return hit > 0;
      });
      if (ok) { if (fold(T(b.title)).indexOf(fold(q).trim()) === 0) score += 5; scored.push({ b: b, s: score }); }
    });
    scored.sort(function (x, y) { return y.s - x.s; });
    return scored.map(function (x) { return x.b; });
  }
  function paintFound(body, st) {
    var res = search(query);
    var h = '<div class="rk-sec"><div class="rk-st"><i style="background:#E8590C"></i>' + (res.length ? L(res.length + " buku ditemukan", res.length + (res.length === 1 ? " book found" : " books found")) : L("Belum ketemu", "Nothing found yet")) + "</div>";
    if (res.length) h += '<div class="rk-grid">' + res.map(function (b) { return bookBtn(b, st); }).join("") + "</div>";
    else h += '<div class="rk-none"><img src="book/fig/mo-idea.webp" alt=""><b>' + L("Mo belum menemukan buku itu.", "Mo couldn't find that book.") + "</b><span>" + L("Coba kata lain, misalnya “tidur”, “Ais”, atau “sholat”.", "Try another word, like “sleep”, “Ais” or “prayer”.") + "</span></div>";
    body.innerHTML = h + "</div>";
    body.scrollTop = 0;
    wireBody(body);
  }
  function open() {
    if (root) return;
    query = ""; cat = "";
    css();
    if (!D.getElementById("bm-rak-art")) { var l = D.createElement("link"); l.id = "bm-rak-art"; l.rel = "stylesheet"; l.href = "rak/story-art.css"; D.head.appendChild(l); }
    root = D.createElement("div"); root.className = "rk"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", L("Buku Cerita", "Storybooks"));
    root.innerHTML = '<div class="rk-top"><button class="rk-x" aria-label="' + L("Kembali", "Back") + '">' + IC.back + '</button><div class="rk-h"><b>' + L("Buku Cerita", "Storybooks") + '</b><small class="rk-n">&nbsp;</small></div>' +
      '<img class="rk-mo" src="book/fig/mo-wave.webp" alt=""></div>' +
      '<div class="rk-q"><label class="rk-qb">' + IC.find + '<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + L("Cari buku… (misal: tidur, Umi, ikan)", "Search books… (e.g. sleep, Umi, fish)") + '" aria-label="' + L("Cari buku", "Search books") + '"></label>' +
      '<button class="rk-qx" hidden aria-label="' + L("Hapus pencarian", "Clear search") + '">' + IC.x + '</button></div><div class="rk-body"></div>';
    D.body.appendChild(root);
    root.querySelector(".rk-x").onclick = close;
    var qi = root.querySelector(".rk-q input"), qx = root.querySelector(".rk-qx"), qt = 0;
    qi.oninput = function () { qx.hidden = !qi.value; clearTimeout(qt); qt = setTimeout(function () { query = qi.value; paint(); }, 120); };
    qi.onkeydown = function (e) { if (e.key === "Enter") qi.blur(); };
    qx.onclick = function () { qi.value = ""; qx.hidden = true; query = ""; paint(); qi.focus(); };
    D.addEventListener("keydown", onKey);
    D.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { root && root.classList.add("open"); });
    try { if (location.hash !== "#rak") history.pushState({ rak: 1 }, "", "#rak"); } catch (e) {}
    getShelf(function (sh) {
      if (!root) return;
      if (sh) root.querySelector(".rk-n").textContent = L(sh.books.length + " buku bergambar · ketuk untuk membaca", sh.books.length + " picture books · tap to read");
      paint();
    });
    try { W.BMGuide && BMGuide.say(L(GREET[0], GREET[1])); } catch (e) {}
  }
  function onKey(e) { if (e.key === "Escape" && root && !D.querySelector(".bk")) close(); }
  function close(fromPop) {
    if (!root) return;
    var r = root; root = null; if (io) { io.disconnect(); io = null; }
    r.classList.remove("open"); D.removeEventListener("keydown", onKey); D.documentElement.style.overflow = "";
    setTimeout(function () { r.remove(); }, 300);
    try { if (fromPop !== true && location.hash === "#rak") history.back(); } catch (e) {}
  }
  W.addEventListener("popstate", function () { if (root && location.hash !== "#rak" && !D.querySelector(".bk")) close(true); });
  D.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-rak]"); if (a) { e.preventDefault(); open(); } });
  if (location.hash === "#rak") { if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", open); else setTimeout(open, 0); }

  /* open one book without the shelf (Dreamtime). opt: {kick, dark, doneLabel, onClose, onFail} */
  function openSlug(slug, opt) {
    getShelf(function (sh) {
      if (!sh) { if (opt && opt.onFail) opt.onFail(); return; }
      shelf = sh; openBook(slug, null, opt);
    });
  }
  function titleOf(slug, cb) { getShelf(function (sh) { var t = null; (sh ? sh.books : []).forEach(function (b) { if (b.slug === slug) t = T(b.title); }); cb(t); }); }
  if (W.BMUnlock && BMUnlock.onChange) BMUnlock.onChange(function () { try { if (root && shelf) paint(); } catch (e) {} });
  W.BMRak = { bookFree: function (s) { return bookFree(s); }, open: open, close: close, openSlug: openSlug, tonight: tonight, titleOf: titleOf, bedtime: BEDTIME, lines: function (lang) { return [[GREET[lang === "en" ? 1 : 0], "Buku Cerita · rak / shelf"]]; } };
})();
