/* Baby Mo — free version + "Unlock everything" (one in-app purchase).

   v2 (Dec 2026) — "taste of everything": every game and every du'a opens for free.
   The free version plays the first levels of each game (GAMES below: lessons,
   rooms, drills, stops, word groups, animal friends, seeds, colouring pages);
   the later levels open with "Baby Mo Lengkap / The full Baby Mo": a one-time
   StoreKit purchase (ios/App/App/BabyMoStore.swift), Family Sharing, no
   subscription, no ads. Every du'a stays free to read and listen to.
   Fully free: Doa Harian, Pray with Mo, Wudhu, Forehand Beat, Dreamtime,
   Meet Baby Mo puzzles, the Prayer tab, missions, Parents settings.
   Games call BMUnlock.allow(game, index, { onDone }) before starting a unit.

   Grown-ups only: a child who taps a locked game sees Mo asking for a grown-up;
   the price and the purchase come only after the parental gate
   (BabyMo.parentGate in bm-kit.js). Restore purchase lives in the same sheet and
   in the Parents tab.

   Who has everything:
     · whoever bought "Unlock everything" (or got it through Family Sharing)
     · families who bought Baby Mo while it was a paid app (iOS 16+: App Store
       AppTransaction date before FREE_FROM, checked natively; and any phone that
       already had Baby Mo progress when this version was first opened)
   FREE_FROM lives in bm-unlock-config.json (bundled + on play.babymo.id, so it can
   be set without a new app build). While it is null the website stays fully
   open and every App Store copy counts as bought; TestFlight / App Review
   (sandbox) always see the free version so the purchase can be tested.

   API (window.BMUnlock):
     owned()            → true when everything is open
     lockedUrl(href)    → true when that link needs the full version
     duaFree(id)        → du'a id is in the free set
     ask(opts)          → open the sheet ({ href, title:[id,en] })
     grownUp()          → the sheet straight at the grown-up step (after a gate)
     restore()          → restore purchases (after a gate)
     onChange(fn)       → called when owned() may have changed
     card(el)           → render the Parents-tab card into el
     FREE_DUAS, FREE_PAGES

   Screens/tests: localStorage bm_full_v1 = {"owned":true,"via":"dev"} opens everything. */
(function () {
  if (window.BMUnlock) return;
  var D = document, W = window;

  /* ---------------- config ---------------- */
  // v2 (Dec 2026): every game and every du'a opens for free; the full version adds
  // the later levels of each game (GAMES below) and the extras (FEATURES).
  var FREE_PAGES = [];
  var FREE_DUAS = null;           // null = every du'a is free
  var LOCKED = {};                // no page is locked any more
  // free: how many units (levels, lessons, rooms…) are open in the free version.
  var GAMES = {
    hijaiyah: { title: ["Huruf Hijaiyah", "Hijaiyah Letters"], unit: ["Pelajaran berikutnya", "The next lessons"], icon: "huruf-hijaiyah", free: 3 },
    pulau:    { title: ["Pulau Hijaiyah", "Hijaiyah Island"], unit: ["Musim baru Pulau Hijaiyah", "The next Hijaiyah Island seasons"], icon: "hijaiyah", free: 1 },
    kata:     { title: ["Kata Islam", "Islamic Words"], unit: ["Kategori kata berikutnya", "More word groups"], icon: "kata-islam", free: 2 },
    katabaik: { title: ["Kata Baik", "Good Words"], unit: ["Kata baik lainnya", "More good words"], icon: "kata-baik", free: 10 },
    find:     { title: ["Cari Baby Mo", "Find Baby Mo"], unit: ["Ruangan berikutnya", "The next rooms"], icon: "cari-baby-mo", free: 5 },
    memory:   { title: ["Memory Match", "Memory Match"], unit: ["Level berikutnya", "The next levels"], icon: "memory-match", free: 3 },
    hewan:    { title: ["Sahabat Hewan", "Animal Friends"], unit: ["Teman hewan berikutnya", "More animal friends"], icon: "sahabat-hewan", free: 3 },
    kebun:    { title: ["Kebun Ais", "Ais's Garden"], unit: ["Tanaman lainnya", "More plants"], icon: "kebun-ais", free: 3 },
    tenis:    { title: ["Tenis Adam", "Adam's Tennis"], unit: ["Latihan berikutnya", "The next drills"], icon: "tenis-adam", free: 3 },
    dua:      { title: ["Dua Journey", "Dua Journey"], unit: ["Perjalanan berikutnya", "The next stops"], icon: "dua-journey", free: 3 },
    colour:   { title: ["Mewarnai Baby Mo", "Colour Baby Mo"], unit: ["Halaman mewarnai berikutnya", "More colouring pages"], icon: "puzzle", free: 5 },
    // books (Dec 2026): Cerita Mo chapters 1–2 and about 40 shelf books are free (BMRak.bookFree: the 15 bedtime
    // books, the first 2 of every series, the first 5 other books); reading aloud stays free in every open book
    cerita:   { title: ["Cerita Mo", "Mo's Story"], unit: ["Bab Cerita Mo berikutnya", "The next Mo's Story chapters"], icon: "buku-cerita", free: 2, sub: ["Bab 1 dan 2 sudah kamu baca! Minta Ayah atau Bunda membuka bab berikutnya, ya.", "You've read chapters 1 and 2! Ask a grown-up to open the next chapters."] },
    buku:     { title: ["Buku Cerita", "Storybooks"], unit: ["Buku cerita lainnya", "More storybooks"], icon: "buku-cerita", free: 1, sub: ["Ada banyak buku gratis di rak. Untuk buku ini, minta Ayah atau Bunda membukanya, ya.", "There are lots of free books on the shelf. For this one, ask a grown-up to unlock it."] }
  };
  var FEATURES = {
    // Doa Harian "Dengarkan Semua": the free version plays the first du'a of the playlist
    listen: { title: ["Dengarkan semua doa tanpa henti", "Listen to every du'a, hands-free"], icon: "doa-harian",
      heading: ["Mo mau membacakan semua doanya untukmu!", "Mo would love to read you every du'a!"] }
  };
  var APP_STORE = "https://apps.apple.com/app/baby-mo-islamic-kids-games/id6831891898";
  var CONFIG_URL = "https://play.babymo.id/bm-unlock-config.json";
  var KEY = "bm_full_v1", CFG_KEY = "bm_full_cfg", SEEN_KEY = "bm_full_seen";
  var MO_KID = "baby-mo-poses/baby-mo-gw-welcome.webp";
  var MO_GROWN = "baby-mo-poses/baby-mo-gw-hope.webp";
  var MO_YAY = "baby-mo-poses/baby-mo-fh-hooray.webp";

  /* ---------------- small helpers ---------------- */
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function json(k) { try { return JSON.parse(get(k) || "null"); } catch (e) { return null; } }
  function en() { return get("bm_lang") === "en"; }
  function L(id, e) { return en() ? e : id; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isApp() {
    try {
      if (location.protocol === "babymo:" || location.protocol === "capacitor:") return true;
      var C = W.Capacitor;
      if (C) return typeof C.isNativePlatform === "function" ? !!C.isNativePlatform() : true;
    } catch (e) {}
    return false;
  }
  function root() {
    // pages live at the web root (play.babymo.id/…, capacitor://localhost/…)
    return location.protocol === "file:" ? "" : "/";
  }

  /* ---------------- state ---------------- */
  var BUNDLED_CFG = { freeFrom: null };
  function cfg() { var c = json(CFG_KEY); return c && typeof c === "object" ? c : BUNDLED_CFG; }
  function freeFrom() {
    var f = cfg().freeFrom; if (!f) return null;
    var t = Date.parse(f); return isNaN(t) ? null : t;
  }
  var state = json(KEY) || { owned: false };
  var native = { asked: false, answered: false, price: null, product: false };
  var listeners = [];

  // A phone that already had Baby Mo progress when this version first ran was
  // a paid copy (the update ships while Baby Mo is still a paid app).
  (function legacy() {
    if (!isApp() || get(SEEN_KEY)) return;
    put(SEEN_KEY, String(Date.now()));
    var ff = freeFrom(); if (ff && Date.now() >= ff) return;
    var had = ["bm_daily_v1", "bm_star_jar", "bm_doa_harian_v2", "mo_child_name", "bm_mo_color"].some(function (k) { return !!get(k); });
    if (had && !state.owned) { state = { owned: true, via: "legacy", t: Date.now() }; put(KEY, JSON.stringify(state)); }
  })();

  function active() {
    // the app always has the free/full split; the website joins on FREE_FROM
    if (isApp()) return true;
    var ff = freeFrom(); return !!ff && Date.now() >= ff;
  }
  function owned() { return !active() || !!(state && state.owned); }
  function setOwned(v, via) {
    var before = owned();
    if (v) state = { owned: true, via: via || "purchase", t: Date.now() };
    else if (state.via === "legacy" || state.via === "dev") return; // a paid copy from before this version stays open
    else state = { owned: false, t: Date.now() };
    put(KEY, JSON.stringify(state));
    if (before !== owned()) emit();
  }
  function emit() {
    D.documentElement.classList.toggle("bm-full", owned());
    decorate();
    listeners.forEach(function (fn) { try { fn(owned()); } catch (e) {} });
  }

  /* ---------------- native bridge (StoreKit) ---------------- */
  var plugin = null;
  function store() {
    if (plugin) return plugin;
    try {
      var C = W.Capacitor; if (!C || !isApp()) return null;
      plugin = (C.Plugins && C.Plugins.BabyMoStore) || (typeof C.registerPlugin === "function" ? C.registerPlugin("BabyMoStore") : null);
      if (plugin && plugin.addListener) {
        try { plugin.addListener("change", function (s) { applyStatus(s); }); } catch (e) {}
      }
    } catch (e) { plugin = null; }
    return plugin;
  }
  function ffIso() { var ff = freeFrom(); return ff ? new Date(ff).toISOString().replace(/\.\d{3}Z$/, "Z") : ""; }
  function applyStatus(s) {
    if (!s) return;
    native.answered = true;
    if (s.price) native.price = s.price;
    native.product = !!s.product;
    if (s.owned) setOwned(true, s.purchased ? "purchase" : "original");
    // offline / App Store unreachable: a family that was already confirmed keeps everything
    else if (state.owned && state.via === "original" && s.appTx !== "ok" && s.appTx !== "sandbox") return renderCards();
    else setOwned(false);
    renderCards();
  }
  function refresh() {
    var p = store(); if (!p || !p.status) return Promise.resolve(null);
    native.asked = true;
    return p.status({ paidBefore: ffIso() }).then(function (s) { applyStatus(s); return s; }, function () { return null; });
  }
  function loadConfig() {
    var url = isApp() ? CONFIG_URL : root() + "bm-unlock-config.json";
    if (!W.fetch) return Promise.resolve();
    return fetch(url + "?t=" + Math.floor(Date.now() / 36e5), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) {
        if (!c || typeof c !== "object") return;
        var before = owned(), old = JSON.stringify(cfg());
        put(CFG_KEY, JSON.stringify({ freeFrom: c.freeFrom || null }));
        if (JSON.stringify(cfg()) !== old && isApp()) return refresh();
        if (before !== owned()) emit();
      }).catch(function () {});
  }

  /* ---------------- what is locked ---------------- */
  function fileOf(u) {
    var p = u.pathname.split("/").pop() || "index.html";
    return p.toLowerCase();
  }
  function lockInfo(href) {
    try {
      var u = new URL(String(href), location.href);
      if (u.host !== location.host || u.protocol !== location.protocol) return null;
      var f = fileOf(u);
      if (LOCKED[f]) return { file: f, title: [LOCKED[f][0], LOCKED[f][1]], icon: LOCKED[f][2] };
    } catch (e) {}
    return null;
  }
  function lockedUrl(href) { return !owned() && !!lockInfo(href); }
  function duaFree(id) { return owned() || !FREE_DUAS || FREE_DUAS.indexOf(id) >= 0; }
  /* levels: unit i (0-based) of a game is free when i < GAMES[game].free */
  function levelFree(game, i) { var g = GAMES[game]; return owned() || !g || +i < g.free; }
  function allow(game, i, o) {
    if (levelFree(game, i)) return true;
    var g = GAMES[game]; o = o || {};
    var t = o.title || g.unit;
    ask({ title: t, heading: o.heading || [t[0] + " ada di Baby Mo Lengkap", t[1] + " are waiting in the full Baby Mo"], icon: g.icon, kind: "level", game: g.title, sub: o.sub || g.sub, onDone: o.onDone });
    return false;
  }
  function featureOpen(f) { return owned() || !FEATURES[f]; }
  function feature(f, o) {
    if (featureOpen(f)) return true;
    var x = FEATURES[f]; o = o || {};
    ask({ title: o.title || x.title, heading: o.heading || x.heading, icon: x.icon, kind: "feature", onDone: o.onDone });
    return false;
  }

  /* ---------------- styles ---------------- */
  function css() {
    if (D.getElementById("bmu-css")) return;
    var s = D.createElement("style"); s.id = "bmu-css";
    s.textContent =
      /* lock badge on locked links (home grid, lists, game links) */
      ".bmu-lk{position:relative}" +
      ".bmu-badge{position:absolute;z-index:3;top:-5px;right:-5px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;pointer-events:none;" +
        "background:linear-gradient(135deg,#FFB547,#F2603A);box-shadow:0 0 0 2.5px #fff,0 6px 12px -6px rgba(160,60,20,.7)}" +
      ".bmu-badge svg{width:14px;height:14px;fill:#fff}" +
      ".lrow.bmu-lk .bmu-badge,.pd-door.bmu-lk .bmu-badge,.dm-tok.bmu-lk .bmu-badge{top:6px;right:auto;left:34px;width:22px;height:22px}" +
      ".lrow.bmu-lk .bmu-badge svg{width:12px;height:12px}" +
      ".app-icon.bmu-lk .ai-square{filter:saturate(.72)}" +
      "html[data-bm-theme=classic] .bmu-badge,html[data-theme=dark] .bmu-badge{box-shadow:0 0 0 2.5px #1E2430,0 6px 12px -6px rgba(0,0,0,.7)}" +
      /* sheet */
      ".bmu-bg{position:fixed;inset:0;z-index:2147482990;background:rgba(20,30,50,.38);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;transition:opacity .22s}" +
      ".bmu-bg.open{opacity:1}" +
      ".bmu{position:fixed;left:0;right:0;bottom:0;z-index:2147482991;max-width:520px;max-height:92vh;overflow:auto;margin:0 auto;box-sizing:border-box;" +
        "padding:10px 20px calc(18px + env(safe-area-inset-bottom));border-radius:30px 30px 0 0;font-family:'Nunito',system-ui,-apple-system,sans-serif;color:#152230;text-align:center;" +
        "background:rgba(255,255,255,.9);-webkit-backdrop-filter:saturate(180%) blur(28px);backdrop-filter:saturate(180%) blur(28px);" +
        "box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 -18px 48px -18px rgba(20,40,80,.45);transform:translateY(105%);transition:transform .36s cubic-bezier(.2,.9,.25,1)}" +
      ".bmu.open{transform:none}.bmu:focus{outline:none}.bmu *{box-sizing:border-box}" +
      ".bmu-grab{width:40px;height:5px;border-radius:3px;background:rgba(21,34,48,.18);margin:0 auto 6px}" +
      ".bmu-hero{position:relative;height:150px;margin:0 auto 2px;max-width:320px}" +
      ".bmu-hero .mo{position:absolute;left:50%;bottom:-4px;height:160px;transform:translateX(-62%);filter:drop-shadow(0 10px 14px rgba(40,60,100,.25))}" +
      ".bmu-hero .gi{position:absolute;left:58%;top:18px;width:74px;height:74px;border-radius:22px;padding:8px;background:#fff;box-shadow:0 10px 22px -10px rgba(30,60,110,.55);transform:rotate(6deg)}" +
      ".bmu-hero .gi img{width:100%;height:100%;object-fit:contain}" +
      ".bmu-hero .lk{position:absolute;left:calc(58% + 54px);top:6px;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#FFB547,#F2603A);box-shadow:0 0 0 3px #fff}" +
      ".bmu-hero .lk svg{width:16px;height:16px;fill:#fff}" +
      ".bmu-k{font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#E8590C;margin-top:6px}" +
      ".bmu h2{margin:6px 0 4px;font-family:'Fredoka','Nunito',sans-serif;font-size:23px;font-weight:700;line-height:1.22}" +
      ".bmu-sub{margin:0 0 14px;font-size:15px;font-weight:700;color:#5A6878;line-height:1.38}" +
      ".bmu-list{list-style:none;margin:4px 0 12px;padding:12px 14px;border-radius:20px;background:rgba(10,148,136,.08);text-align:left;display:grid;gap:8px}" +
      ".bmu-list li{display:flex;gap:10px;align-items:flex-start;font-size:15px;font-weight:800;line-height:1.3}" +
      ".bmu-list li i{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#10A765;color:#fff;font-style:normal;font-size:13px;margin-top:-1px}" +
      ".bmu-pills{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 14px}" +
      ".bmu-pills span{font-size:12.5px;font-weight:800;padding:6px 10px;border-radius:999px;background:rgba(21,34,48,.06);color:#3A4A5C}" +
      ".bmu-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:58px;margin:0 0 10px;border:none;border-radius:20px;cursor:pointer;" +
        "font:800 18px/1.15 'Nunito',system-ui,sans-serif;color:#fff;text-shadow:0 1px 1.5px rgba(0,70,35,.38);-webkit-tap-highlight-color:transparent;touch-action:manipulation;" +
        "background:linear-gradient(120deg,#10A765 0%,#0A9488 52%,#0A7FB0 100%);" +
        "box-shadow:inset 0 18px 16px -14px rgba(255,255,255,.45),inset 0 1px 0 rgba(255,255,255,.6),inset 0 -1px 0 rgba(0,0,0,.1),0 12px 24px -12px rgba(10,143,160,.6);" +
        "transition:transform 260ms cubic-bezier(.34,1.56,.64,1)}" +
      ".bmu-btn:active{transform:scale(.95)}" +
      ".bmu-btn.sun{background:linear-gradient(120deg,#FF8F0F 0%,#F2603A 50%,#E23E6E 100%);text-shadow:0 1px 1.5px rgba(120,45,0,.38);box-shadow:inset 0 18px 16px -14px rgba(255,255,255,.45),inset 0 1px 0 rgba(255,255,255,.6),0 12px 24px -12px rgba(236,90,100,.55)}" +
      ".bmu-btn[disabled]{opacity:.6;pointer-events:none}" +
      ".bmu-btn small{display:block;font-size:12px;font-weight:800;opacity:.9}" +
      ".bmu-link{display:block;width:100%;min-height:44px;border:none;background:transparent;cursor:pointer;font:800 15px/1 'Nunito',system-ui,sans-serif;color:#0A7FB0}" +
      ".bmu-link.dim{color:#7A8796}" +
      ".bmu-msg{min-height:20px;margin:2px 0 8px;font-size:14px;font-weight:800;color:#0A7F5A}" +
      ".bmu-msg.err{color:#B42318}" +
      ".bmu-spin{width:18px;height:18px;border-radius:50%;border:3px solid rgba(255,255,255,.45);border-top-color:#fff;animation:bmuSpin .8s linear infinite}" +
      "@keyframes bmuSpin{to{transform:rotate(360deg)}}" +
      ".bmu-fine{margin:6px 0 0;font-size:11.5px;font-weight:700;color:#8A96A4;line-height:1.35}" +
      "html[data-theme=dark] .bmu,html[data-bm-theme=classic] .bmu{color:#F2F5FA;background:rgba(30,36,48,.9);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 -18px 48px -18px rgba(0,0,0,.7)}" +
      "html[data-theme=dark] .bmu-grab,html[data-bm-theme=classic] .bmu-grab{background:rgba(255,255,255,.25)}" +
      "html[data-theme=dark] .bmu-k,html[data-bm-theme=classic] .bmu-k{color:#FFB547}" +
      "html[data-theme=dark] .bmu-sub,html[data-bm-theme=classic] .bmu-sub{color:rgba(242,245,250,.74)}" +
      "html[data-theme=dark] .bmu-list,html[data-bm-theme=classic] .bmu-list{background:rgba(16,167,101,.16)}" +
      "html[data-theme=dark] .bmu-pills span,html[data-bm-theme=classic] .bmu-pills span{background:rgba(255,255,255,.1);color:rgba(242,245,250,.86)}" +
      "html[data-theme=dark] .bmu-link,html[data-bm-theme=classic] .bmu-link{color:#7CC8FF}" +
      "html[data-theme=dark] .bmu-link.dim,html[data-bm-theme=classic] .bmu-link.dim{color:rgba(242,245,250,.6)}" +
      "html[data-theme=dark] .bmu-msg,html[data-bm-theme=classic] .bmu-msg{color:#7EE2B0}" +
      "html[data-theme=dark] .bmu-msg.err,html[data-bm-theme=classic] .bmu-msg.err{color:#FF9B9B}" +
      "html[data-theme=dark] .bmu-fine,html[data-bm-theme=classic] .bmu-fine{color:rgba(242,245,250,.5)}" +
      "html[data-theme=dark] .bmu-hero .gi,html[data-bm-theme=classic] .bmu-hero .gi{background:#2A3242}" +
      /* locked page cover */
      "html.bmu-page-locked body>*:not(.bmu):not(.bmu-bg):not(.bmu-cover){visibility:hidden!important}" +
      ".bmu-cover{position:fixed;inset:0;z-index:2147482980;background:linear-gradient(180deg,#BFE7FF 0%,#E9F7FF 55%,#FFF6E6 100%)}" +
      "html[data-theme=dark] .bmu-cover,html[data-bm-theme=classic] .bmu-cover{background:linear-gradient(180deg,#14233A 0%,#1B2B45 55%,#22283A 100%)}" +
      /* Parents-tab card */
      ".bmu-card{margin:0 16px 6px;padding:16px;border-radius:22px;display:grid;grid-template-columns:64px 1fr;gap:4px 12px;align-items:center;text-align:left;" +
        "font-family:'Nunito',system-ui,sans-serif;color:#152230;background:linear-gradient(135deg,#FFF4DE,#FFE6EE);box-shadow:0 10px 24px -16px rgba(160,70,40,.6)}" +
      ".bmu-card.full{background:linear-gradient(135deg,#E2F8EC,#DDF1FA)}" +
      ".bmu-card img{grid-row:span 2;width:64px;height:64px;object-fit:contain}" +
      ".bmu-card b{font-family:'Fredoka','Nunito',sans-serif;font-size:18px;font-weight:700}" +
      ".bmu-card small{font-size:13px;font-weight:700;color:#5A6878;line-height:1.35}" +
      ".bmu-card .row{grid-column:1/-1;display:flex;gap:8px;margin-top:10px}" +
      ".bmu-card .row .bmu-btn{min-height:48px;font-size:15.5px;margin:0;flex:1.4}" +
      ".bmu-card .row .bmu-link{flex:1;min-height:48px;border-radius:16px;background:rgba(255,255,255,.7)}" +
      "html[data-theme=dark] .bmu-card,html[data-bm-theme=classic] .bmu-card{color:#F2F5FA;background:linear-gradient(135deg,rgba(255,181,71,.16),rgba(226,62,110,.14))}" +
      "html[data-theme=dark] .bmu-card.full,html[data-bm-theme=classic] .bmu-card.full{background:linear-gradient(135deg,rgba(16,167,101,.18),rgba(10,127,176,.16))}" +
      "html[data-theme=dark] .bmu-card small,html[data-bm-theme=classic] .bmu-card small{color:rgba(242,245,250,.72)}" +
      "html[data-theme=dark] .bmu-card .row .bmu-link,html[data-bm-theme=classic] .bmu-card .row .bmu-link{background:rgba(255,255,255,.1)}" +
      "@media (prefers-reduced-motion:reduce){.bmu,.bmu-bg{transition:none}}";
    (D.head || D.documentElement).appendChild(s);
  }
  var LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9z"/></svg>';

  /* ---------------- lock badges ---------------- */
  var decoTimer = 0;
  function decorate() {
    if (!D.body) return;
    css();
    var own = owned();
    Array.prototype.forEach.call(D.querySelectorAll("a[href]"), function (a) {
      if (a.closest(".bmu,.bmu-cover")) return;
      var lock = !own && !!lockInfo(a.href);
      var has = a.classList.contains("bmu-lk");
      if (lock === has) return;
      a.classList.toggle("bmu-lk", lock);
      var b = a.querySelector(":scope > .bmu-badge");
      if (lock && !b) {
        b = D.createElement("span"); b.className = "bmu-badge"; b.innerHTML = LOCK_SVG;
        // home grid: the badge sits on the icon square
        var sq = a.querySelector(".ai-square,.lrow-icon,.dm-ti");
        (sq || a).appendChild(b);
        a.setAttribute("data-bmu-label", a.getAttribute("aria-label") || "");
      }
      if (!lock) Array.prototype.forEach.call(a.querySelectorAll(".bmu-badge"), function (x) { x.remove(); });
    });
  }
  function decorateSoon() { clearTimeout(decoTimer); decoTimer = setTimeout(decorate, 60); }

  /* taps on locked links open the sheet instead */
  D.addEventListener("click", function (e) {
    try {
      if (owned()) return;
      var a = e.target && e.target.closest && e.target.closest("a[href]");
      if (!a || a.closest(".bmu")) return;
      var info = lockInfo(a.href); if (!info) return;
      e.preventDefault(); e.stopImmediatePropagation();
      ask({ href: a.href, title: info.title, icon: info.icon });
    } catch (er) {}
  }, true);

  /* ---------------- sheet ---------------- */
  var sheet = null;
  function close(cb) {
    var s = sheet; sheet = null; if (!s) { if (cb) cb(); return; }
    D.removeEventListener("keydown", s.key, true);
    s.bg.classList.remove("open"); s.el.classList.remove("open");
    s.bg.style.pointerEvents = s.el.style.pointerEvents = "none";
    setTimeout(function () { s.bg.remove(); s.el.remove(); }, 380);
    if (s.onClose) try { s.onClose(); } catch (e) {}
    if (cb) cb();
  }
  function open(html, opts) {
    opts = opts || {};
    css();
    if (sheet) { sheet.el.innerHTML = html; sheet.onClose = opts.onClose; return sheet; }
    var bg = D.createElement("div"); bg.className = "bmu-bg";
    var el = D.createElement("div"); el.className = "bmu"; el.tabIndex = -1;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "bmuT");
    el.innerHTML = html;
    D.body.appendChild(bg); D.body.appendChild(el);
    var s = sheet = { bg: bg, el: el, onClose: opts.onClose, key: function (e) { if (e.key === "Escape") { e.preventDefault(); if (!opts.sticky) close(); } } };
    D.addEventListener("keydown", s.key, true);
    bg.addEventListener("click", function () { if (!opts.sticky) close(); });
    requestAnimationFrame(function () { bg.classList.add("open"); el.classList.add("open"); try { el.focus({ preventScroll: true }); } catch (e) {} });
    return s;
  }
  function sfx(n) { try { if (W.BabyMo && BabyMo.sfx) BabyMo.sfx(n); } catch (e) {} }
  function img(src) { return root() + src; }
  function gate(fn, sub) {
    var B = W.BabyMo;
    if (B && B.parentGate) B.parentGate(fn, null, true, sub || ["Jawab dulu untuk membuka Baby Mo Lengkap.", "Answer to see the full Baby Mo."]);
    else if (W.confirm(L("Untuk orang tua: lanjutkan?", "For grown-ups: continue?"))) fn();
  }

  var pendingHref = null, pendingDone = null, onCover = false;
  /* step 1 — the child: Mo asks for a grown-up (no price, no buy button) */
  function ask(o) {
    o = o || {};
    if (owned()) { if (o.href) location.href = o.href; return; }
    pendingHref = o.href || null; pendingDone = o.onDone || null;
    var t = o.title || ["Game ini", "This game"], icon = o.icon || "puzzle";
    sfx("tap");
    var h = '<div class="bmu-grab"></div>' +
      '<div class="bmu-hero"><img class="mo" src="' + img(MO_KID) + '" alt="" draggable="false">' +
      '<span class="gi"><img src="' + img("icons/games/" + icon + ".svg") + '" alt="" draggable="false"></span><span class="lk">' + LOCK_SVG + "</span></div>" +
      '<div class="bmu-k">' + L("Baby Mo Lengkap", "The full Baby Mo") + "</div>" +
      '<h2 id="bmuT">' + (o.heading ? esc(L(o.heading[0], o.heading[1])) : esc(L(t[0], t[1])) + L(" ada di Baby Mo Lengkap", " is in the full Baby Mo")) + "</h2>" +
      '<p class="bmu-sub">' + (o.sub ? esc(L(o.sub[0], o.sub[1])) : o.kind === "level" ? L("Hebat, bagian gratisnya sudah kamu mainkan! Minta Ayah atau Bunda membuka sisanya ya 💛", "Well done, you've played the free part! Ask a grown-up to unlock the rest 💛")
        : L("Minta Ayah atau Bunda membukanya ya 💛", "Ask a grown-up to unlock it 💛")) + "</p>" +
      '<button type="button" class="bmu-btn sun" data-a="grown">' + L("Panggil Ayah / Bunda", "Get a grown-up") + "</button>" +
      '<button type="button" class="bmu-link" data-a="close">' + (onCover ? L("Kembali ke beranda", "Back to home") : L("Main yang lain", "Play something else")) + "</button>";
    var s = open(h, { sticky: onCover });
    wire(s);
  }
  /* step 2 — the grown-up (after the parental gate): what's inside, price, buy / restore */
  function grownUp() {
    var app = isApp() && !!store();
    var price = native.price;
    var h = '<div class="bmu-grab"></div>' +
      '<div class="bmu-hero" style="height:128px"><img class="mo" src="' + img(MO_GROWN) + '" alt="" draggable="false" style="height:140px;transform:translateX(-50%)"></div>' +
      '<div class="bmu-k">' + L("Untuk orang tua", "For grown-ups") + "</div>" +
      '<h2 id="bmuT">' + L("Buka semua Baby Mo", "Unlock all of Baby Mo") + "</h2>" +
      '<ul class="bmu-list">' +
        "<li><i>✓</i>" + L("Semua level di setiap game: 28 huruf hijaiyah, semua musim Pulau Hijaiyah, semua ruangan, latihan, dan kata",
          "Every level of every game: all 28 hijaiyah letters, every Hijaiyah Island season, every room, drill and word group") + "</li>" +
        "<li><i>✓</i>" + L("Semua 40 halaman Mewarnai Baby Mo", "All 40 Colour Baby Mo pages") + "</li>" +
        "<li><i>✓</i>" + L("Semua buku di rak Buku Cerita dan ketujuh bab Cerita Mo, lengkap dengan dibacakan dan Giliranmu!", "Every book on the Storybooks shelf and all seven Mo's Story chapters, read aloud, with \"Your turn!\" moments") + "</li>" +
        "<li><i>✓</i>" + L("🎧 Dengarkan Semua: doa pagi, siang, sore, dan malam diputar berurutan, bisa diulang 3× untuk menghafal",
          "🎧 Listen to All: the morning, daytime, evening and night du'as play one after another, with 3× repeat for memorising") + "</li>" +
        "<li><i>✓</i>" + L("Semua level dan game baru berikutnya", "Every new level and game we add") + "</li>" +
        "<li><i>♡</i>" + L("Setiap doa tetap gratis untuk dibaca dan didengar satu per satu", "Every du'a stays free to read and listen to, one at a time") + "</li>" +
      "</ul>" +
      '<div class="bmu-pills"><span>' + L("Sekali bayar", "Pay once") + "</span><span>" + L("Tanpa langganan", "No subscription") + "</span><span>" +
        L("Tanpa iklan", "No ads") + "</span><span>" + L("Satu keluarga (Family Sharing)", "Whole family (Family Sharing)") + "</span></div>" +
      '<p class="bmu-msg" aria-live="polite"></p>';
    if (app) {
      h += '<button type="button" class="bmu-btn sun" data-a="buy">' + L("Buka semua", "Unlock everything") + (price ? " · " + esc(price) : "") + "</button>" +
        '<button type="button" class="bmu-link" data-a="restore">' + L("Pulihkan pembelian", "Restore purchase") + "</button>";
    } else {
      h += '<button type="button" class="bmu-btn sun" data-a="store">' + L("Dapatkan di App Store", "Get it on the App Store") + "</button>" +
        '<p class="bmu-fine">' + L("Sudah membeli di iPhone atau iPad? Semua terbuka di aplikasi Baby Mo.", "Bought it on iPhone or iPad? Everything is open in the Baby Mo app.") + "</p>";
    }
    h += '<button type="button" class="bmu-link dim" data-a="close">' + (onCover ? L("Kembali ke beranda", "Back to home") : L("Nanti saja", "Not now")) + "</button>";
    if (app) h += '<p class="bmu-fine">' + L("Pembayaran lewat Apple ID. Pembelian dipulihkan otomatis di perangkat keluarga.", "Paid with your Apple ID. It's restored automatically on your family's devices.") + "</p>";
    var s = open(h, { sticky: onCover });
    wire(s);
    if (app && !native.price) refresh().then(function () {
      var b = sheet && sheet.el.querySelector('[data-a="buy"]');
      if (b && native.price && !b.disabled) b.textContent = L("Buka semua", "Unlock everything") + " · " + native.price;
    });
  }
  function done() {
    sfx("win");
    var h = '<div class="bmu-grab"></div>' +
      '<div class="bmu-hero"><img class="mo" src="' + img(MO_YAY) + '" alt="" draggable="false" style="transform:translateX(-50%)"></div>' +
      '<div class="bmu-k">' + L("Baby Mo Lengkap", "The full Baby Mo") + "</div>" +
      '<h2 id="bmuT">' + L("Alhamdulillah, semua sudah terbuka! 🎉", "Alhamdulillah, everything is open! 🎉") + "</h2>" +
      '<p class="bmu-sub">' + L("Terima kasih sudah mendukung Baby Mo.", "Thank you for supporting Baby Mo.") + "</p>" +
      '<button type="button" class="bmu-btn" data-a="go">' + L("Ayo main!", "Let's play!") + "</button>";
    var s = open(h, {});
    wire(s);
  }
  function msg(t, err) {
    var m = sheet && sheet.el.querySelector(".bmu-msg"); if (!m) return;
    m.textContent = t || ""; m.classList.toggle("err", !!err);
  }
  function busy(btn, on, label) {
    if (!btn) return;
    btn.disabled = on;
    if (on) { btn.setAttribute("data-label", btn.innerHTML); btn.innerHTML = '<span class="bmu-spin"></span>' + esc(label || ""); }
    else if (btn.hasAttribute("data-label")) btn.innerHTML = btn.getAttribute("data-label");
  }
  function buy(btn) {
    var p = store(); if (!p || !p.purchase) { msg(L("Pembelian belum tersedia. Coba lagi nanti.", "Purchase isn't available right now. Please try later."), true); return; }
    busy(btn, true, L("Menghubungi App Store…", "Contacting the App Store…")); msg("");
    p.purchase().then(function (r) {
      busy(btn, false);
      if (r && r.owned) { applyStatus(r); setOwned(true, "purchase"); done(); return; }
      if (r && r.pending) { msg(L("Menunggu persetujuan. Baby Mo terbuka otomatis setelah disetujui.", "Waiting for approval. Baby Mo unlocks by itself once it's approved.")); return; }
      msg("");
    }, function (e) {
      busy(btn, false);
      var code = e && (e.code || e.message);
      msg(code === "not_found" ? L("Pembelian belum tersedia. Coba lagi nanti.", "Purchase isn't available right now. Please try later.")
        : L("Belum berhasil. Periksa internet lalu coba lagi.", "That didn't work. Check the internet and try again."), true);
    });
  }
  function restore(btn) {
    var p = store();
    if (!p || !p.restore) { msg(L("Pulihkan pembelian hanya di aplikasi Baby Mo.", "Restore works in the Baby Mo app."), true); return Promise.resolve(); }
    busy(btn, true, L("Memeriksa…", "Checking…")); msg("");
    return p.restore({ paidBefore: ffIso() }).then(function (s) {
      busy(btn, false); applyStatus(s);
      if (s && s.owned) { if (sheet) done(); else if (W.BabyMo && BabyMo.toast) BabyMo.toast(L("Alhamdulillah, semua sudah terbuka! 🎉", "Alhamdulillah, everything is open! 🎉")); }
      else msg(L("Belum ada pembelian di Apple ID ini.", "No purchase found for this Apple ID."), true);
      renderCards();
      return s;
    }, function () { busy(btn, false); msg(L("Belum berhasil. Periksa internet lalu coba lagi.", "That didn't work. Check the internet and try again."), true); });
  }
  function leaveCover() {
    if (!onCover) return;
    try {
      var r = D.referrer && new URL(D.referrer);
      if (r && r.host === location.host && history.length > 1) { history.back(); return; }
    } catch (e) {}
    location.href = root() + "index.html";
  }
  function wire(s) {
    s.el.onclick = function (e) {
      var b = e.target.closest("[data-a]"); if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "close") { close(); leaveCover(); }
      else if (a === "grown") gate(function () { grownUp(); });
      else if (a === "buy") buy(b);
      else if (a === "restore") restore(b);
      else if (a === "store") { var w = W.open(APP_STORE, "_blank", "noopener"); if (!w) location.href = APP_STORE; }
      else if (a === "go") {
        var href = pendingHref, fn = pendingDone; close();
        if (onCover) { uncover(); return; }
        if (fn) { try { fn(); } catch (er) {} return; }
        if (href) location.href = href;
      }
    };
  }

  /* ---------------- a locked page opened directly (deep link, widget, back button) ---------------- */
  var coverEl = null;
  function pageInfo() { return lockInfo(location.href); }
  function cover() {
    if (owned() || coverEl) return;
    var info = pageInfo(); if (!info) return;
    // Doa Harian itself is free; its own code locks single du'as / the Ramadan series
    if (info.file === "babymo-doa-harian.html" && !new URL(location.href).searchParams.get("series")) return;
    onCover = true;
    D.documentElement.classList.add("bmu-page-locked");
    css();
    coverEl = D.createElement("div"); coverEl.className = "bmu-cover";
    D.body.appendChild(coverEl);
    silence(true);
    ask({ title: info.title, icon: info.icon });
  }
  function uncover() {
    onCover = false;
    D.documentElement.classList.remove("bmu-page-locked");
    if (coverEl) { coverEl.remove(); coverEl = null; }
    silence(false);
  }
  // a covered page must not talk or play music behind the sheet
  var origPlay = null, origSpeak = null;
  function silence(on) {
    try {
      var MP = W.HTMLMediaElement && HTMLMediaElement.prototype;
      if (on && MP && !origPlay) {
        origPlay = MP.play;
        MP.play = function () { return Promise.resolve(); };
        Array.prototype.forEach.call(D.querySelectorAll("audio,video"), function (m) { try { m.pause(); } catch (e) {} });
      } else if (!on && MP && origPlay) { MP.play = origPlay; origPlay = null; }
      var ss = W.speechSynthesis;
      if (on && ss && !origSpeak) { origSpeak = ss.speak; ss.speak = function () {}; try { ss.cancel(); } catch (e) {} }
      else if (!on && ss && origSpeak) { ss.speak = origSpeak; origSpeak = null; }
    } catch (e) {}
  }

  /* ---------------- Parents tab card ---------------- */
  var cards = [];
  function card(el) { if (!el) return; if (cards.indexOf(el) < 0) cards.push(el); renderCard(el); }
  function renderCards() { cards.forEach(renderCard); }
  function renderCard(el) {
    css();
    var own = owned(), app = isApp();
    if (!active() && !app) { el.hidden = true; return; }
    el.hidden = false;
    var via = state && state.via;
    el.innerHTML = '<div class="bmu-card' + (own ? " full" : "") + '">' +
      '<img src="' + img(own ? MO_YAY : MO_GROWN) + '" alt="" draggable="false">' +
      "<b>" + (own ? L("Baby Mo Lengkap ✓", "The full Baby Mo ✓") : L("Baby Mo versi gratis", "Baby Mo free version")) + "</b>" +
      "<small>" + (own
        ? (via === "original" || via === "legacy" ? L("Semua terbuka. Terima kasih sudah membeli Baby Mo!", "Everything is open. Thank you for buying Baby Mo!")
          : L("Semua game dan doa sudah terbuka.", "Every game and du'a is open."))
        : L("Semua game dan doa bisa dicoba gratis. Buka semua level dengan sekali bayar.", "Every game and du'a is free to try. Unlock every level with one payment.")) + "</small>" +
      '<div class="row">' +
        (own ? "" : '<button type="button" class="bmu-btn sun" data-c="unlock">' + L("Buka semua", "Unlock everything") + "</button>") +
        (app ? '<button type="button" class="bmu-link" data-c="restore">' + L("Pulihkan pembelian", "Restore purchase") + "</button>" : "") +
      "</div></div>";
    if (own && !app) { var r = el.querySelector(".row"); if (r) r.remove(); }
    el.onclick = function (e) {
      var b = e.target.closest("[data-c]"); if (!b) return;
      var c = b.getAttribute("data-c");
      if (c === "unlock") gate(function () { pendingHref = null; grownUp(); });
      else if (c === "restore") gate(function () { restoreFromCard(b); }, ["Jawab dulu untuk memulihkan pembelian.", "Answer to restore the purchase."]);
    };
  }
  function restoreFromCard(btn) {
    var p = store(); if (!p) return;
    busy(btn, true, "");
    p.restore({ paidBefore: ffIso() }).then(function (s) {
      busy(btn, false); applyStatus(s); renderCards();
      var B = W.BabyMo;
      var t = s && s.owned ? L("Alhamdulillah, semua sudah terbuka! 🎉", "Alhamdulillah, everything is open! 🎉") : L("Belum ada pembelian di Apple ID ini.", "No purchase found for this Apple ID.");
      if (B && B.toast) B.toast(t); else W.alert(t);
    }, function () { busy(btn, false); });
  }

  /* ---------------- boot ---------------- */
  W.BMUnlock = {
    owned: owned, lockedUrl: lockedUrl, duaFree: duaFree, ask: ask,
    levelFree: levelFree, allow: allow, featureOpen: featureOpen, feature: feature, GAMES: GAMES,
    badge: function () { css(); return '<span class="bmu-badge" aria-hidden="true">' + LOCK_SVG + "</span>"; },
    grownUp: function () { gate(function () { grownUp(); }); },
    restore: function () { gate(function () { restore(null); }); },
    refresh: refresh,
    onChange: function (fn) { if (typeof fn === "function") listeners.push(fn); },
    card: card, decorate: decorate, active: active, isApp: isApp,
    FREE_DUAS: FREE_DUAS ? FREE_DUAS.slice() : null, FREE_PAGES: FREE_PAGES.slice(), LOCKED: LOCKED
  };
  D.documentElement.classList.toggle("bm-full", owned());
  function boot() {
    decorate();
    cover();
    try { new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var n = ms[i].target; if (n && n.closest && n.closest(".bmu,.bmu-bg")) continue; decorateSoon(); return; }
    }).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] }); } catch (e) {}
    // native status as soon as the Capacitor bridge is there
    var tries = 0;
    (function ask4() { if (store()) { refresh().then(function () { if (owned()) uncover(); }); return; } if (isApp() && ++tries < 40) setTimeout(ask4, 150); })();
    loadConfig();
  }
  onChange(function (v) { if (v && coverEl && !sheet) uncover(); });
  function onChange(fn) { listeners.push(fn); }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot); else boot();
  // back/forward cache: a page shown again after buying elsewhere
  W.addEventListener("pageshow", function () { var s = json(KEY); if (s && !!s.owned !== !!state.owned) { state = s; emit(); if (owned()) uncover(); } });
})();
