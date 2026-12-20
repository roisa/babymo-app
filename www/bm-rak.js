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
  function load() { var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {} s = s && typeof s === "object" ? s : {}; s.read = s.read || {}; s.recent = s.recent || []; return s; }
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
      ".rk-cv .ld{position:absolute;inset:0;z-index:3;display:grid;place-items:center;background:rgba(255,246,230,.7)}.rk-cv .ld i{width:34px;height:34px;border-radius:50%;border:4px solid #FFD9B0;border-top-color:#E8590C;animation:rkSpin .8s linear infinite}@keyframes rkSpin{to{transform:rotate(1turn)}}",
      ".rk-b b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:7px;font-weight:800;font-size:13.5px;line-height:1.25}",
      ".rk-b:active .rk-cv{transform:scale(.95)}",
      ".rk-off{margin:10px 16px;padding:12px 14px;border-radius:18px;background:#fff;font-weight:800;font-size:15px;text-align:center}",
      "html[data-theme='dark'] .rk{background:linear-gradient(180deg,#1E1830,#2A1F3A);color:#FFF1E2}",
      "html[data-theme='dark'] .rk-x{background:#2E2442;color:#FFB938}html[data-theme='dark'] .rk-h small,html[data-theme='dark'] .rk-st .ct{color:#D8C8B8}",
      "html[data-theme='dark'] .rk-st .ag{background:rgba(255,255,255,.1);color:#E8D8C8}html[data-theme='dark'] .rk-off{background:#2E2442}",
      "html[data-theme='dark'] .rk-cv{box-shadow:0 10px 20px -12px rgba(0,0,0,.8)}",
      "@media (min-width:700px){.rk-b,.rk-cv{width:150px}.rk-cv{height:188px}}",
      "@media (prefers-reduced-motion:reduce){.rk,.rk-mo,.rk-cv .ld i{animation:none!important;transition:none!important}}"
    ].join("\n");
    D.head.appendChild(st);
  }
  var IC = {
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
    return '<button class="rk-b" data-slug="' + esc(b.slug) + '"><div class="rk-cv" data-th="' + esc(b.slug) + '">' + (st.read[b.slug] ? '<span class="ok">' + IC.ok + "</span>" : "") + "</div><b>" + esc(T(b.title)) + "</b></button>";
  }
  function paint() {
    if (!root) return;
    var body = root.querySelector(".rk-body"), st = load();
    if (!shelf) { body.innerHTML = '<div class="rk-off">' + L("Rak buku belum bisa dibuka. Coba lagi sebentar, ya.", "The bookshelf couldn't open. Please try again in a moment.") + "</div>"; return; }
    var h = "", story = null;
    try { story = W.BMStory && BMStory.status ? BMStory.status() : null; } catch (e) {}
    if (story) h += '<button class="rk-hero"><span class="th">' + story.thumb + '</span><span class="tx"><small>' + L("Cerita Mo · Bab ", "Mo's Story · Chapter ") + story.n + "/7</small><b>" + esc(story.title) + "</b><span>" + esc(story.sub) + '</span></span><span class="go" aria-hidden="true">›</span></button>';
    var byS = {}; shelf.books.forEach(function (b) { byS[b.slug] = b; });
    var rec = st.recent.map(function (s) { return byS[s]; }).filter(Boolean).slice(0, 10);
    if (rec.length) h += '<div class="rk-sec"><div class="rk-st"><i style="background:#E8590C"></i>' + L("Baru dibaca", "Read recently") + '</div><div class="rk-row">' + rec.map(function (b) { return bookBtn(b, st); }).join("") + "</div></div>";
    sections(shelf).forEach(function (x) {
      var done = x.books.filter(function (b) { return st.read[b.slug]; }).length;
      h += '<div class="rk-sec"><div class="rk-st"><i style="background:' + x.c + '"></i>' + esc(T(x.s.title)) + (x.s.age ? '<span class="ag">' + esc(x.s.age) + L(" th", " yrs") + "</span>" : "") +
        '<span class="ct">' + done + "/" + x.books.length + '</span></div><div class="rk-row">' + x.books.map(function (b) { return bookBtn(b, st); }).join("") + "</div></div>";
    });
    body.innerHTML = h;
    var hero = body.querySelector(".rk-hero");
    if (hero) hero.onclick = function () { sfx("tap"); try { BMStory.open(); } catch (e) {} };
    body.querySelectorAll(".rk-b").forEach(function (el) { el.onclick = function () { openBook(el.getAttribute("data-slug"), el); }; });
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
  function openBook(slug, el, opt) {
    if (busy || !W.BMBook || !BMBook.openWeb) return; busy = true; sfx("tap");
    var cv = el && el.querySelector(".rk-cv"), ld = null;
    if (cv) { ld = D.createElement("span"); ld.className = "ld"; ld.innerHTML = "<i></i>"; cv.appendChild(ld); }
    fetch("rak/" + encodeURIComponent(slug) + ".json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (w) {
      busy = false; if (ld) ld.remove();
      var k = kickOf(slug), st = load();
      st.recent = [slug].concat(st.recent.filter(function (s) { return s !== slug; })).slice(0, 12); save(st);
      w.kick = (opt && opt.kick) || k.kick; w.thumb = k.b && k.b.thumb;
      if (opt) { w.dark = opt.dark; w.doneLabel = opt.doneLabel; }
      w.onDone = function () {
        var s = load(); s.read[slug] = 1; save(s);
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

  function open() {
    if (root) return;
    css();
    if (!D.getElementById("bm-rak-art")) { var l = D.createElement("link"); l.id = "bm-rak-art"; l.rel = "stylesheet"; l.href = "rak/story-art.css"; D.head.appendChild(l); }
    root = D.createElement("div"); root.className = "rk"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", L("Buku Cerita", "Storybooks"));
    root.innerHTML = '<div class="rk-top"><button class="rk-x" aria-label="' + L("Kembali", "Back") + '">' + IC.back + '</button><div class="rk-h"><b>' + L("Buku Cerita", "Storybooks") + '</b><small class="rk-n">&nbsp;</small></div>' +
      '<img class="rk-mo" src="book/fig/mo-wave.webp" alt=""></div><div class="rk-body"></div>';
    D.body.appendChild(root);
    root.querySelector(".rk-x").onclick = close;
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
  W.BMRak = { open: open, close: close, openSlug: openSlug, tonight: tonight, titleOf: titleOf, bedtime: BEDTIME, lines: function (lang) { return [[GREET[lang === "en" ? 1 : 0], "Buku Cerita · rak / shelf"]]; } };
})();
