/* Baby Mo — optional story voices for the bookshelf (Buku Cerita) picture books.
   The shelf books are read with the phone's voice unless a grown-up downloads their recorded voice:
     - per book: "Unduh suara cerita · 0,5 MB" on the book cover (bm-book.js calls BMBookVoice.cover);
     - all at once: Orang Tua → "Suara cerita" (index.html #bvRow, BMBookVoice.settings), per language, with delete.
   Clips are made in Google Cloud Shell (tools/voice/make-book-voices.sh) and served from play.babymo.id/bookvoice/
   (index.json, <lang>/<slug>.json, <lang>/<id>.mp3); they are never in the app bundle or the offline cache list.
   Downloads are kept in IndexedDB "bm-bookvoice" (shared by every child profile; ArrayBuffers, which iOS keeps
   reliably), so they work offline. When a book opens, its clips become blob: URLs that bm-voice.js plays
   (BMVoice.addClips) instead of the phone's voice; they are freed when the book closes. */
(function () {
  "use strict";
  if (window.BMBookVoice) return;
  var W = window, D = document;
  var web = /^https?:$/.test(location.protocol);
  var BASE = web ? "bookvoice/" : "https://play.babymo.id/bookvoice/";
  function en() { try { return (W.BM_LANG || localStorage.getItem("bm_lang")) === "en"; } catch (e) { return false; } }
  function L(a, b) { return en() ? b : a; }
  function lang() { return en() ? "en" : "id"; }
  function mb(bytes) { var v = bytes / 1e6, s = (v < 10 ? v.toFixed(1) : Math.round(v)) + ""; return (en() ? s : s.replace(".", ",")) + " MB"; }

  /* ── IndexedDB: clip (lang/id → ArrayBuffer), book (lang/slug → {c, bytes, at}), meta (index) ── */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, no) {
      if (!W.indexedDB) return no(new Error("no IndexedDB"));
      var r = indexedDB.open("bm-bookvoice", 1);
      r.onupgradeneeded = function () { var d = r.result; ["clip", "book", "meta"].forEach(function (s) { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function tx(store, mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction(store, mode), s = t.objectStore(store), out = fn(s);
        t.oncomplete = function () { ok(out && "result" in out ? out.result : out); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  function get(store, k) { return tx(store, "readonly", function (s) { return s.get(k); }); }
  function put(store, k, v) { return tx(store, "readwrite", function (s) { s.put(v, k); }); }
  function keys(store) { return tx(store, "readonly", function (s) { return s.getAllKeys ? s.getAllKeys() : null; }).then(function (k) { return k || []; }); }

  /* ── what can be downloaded (index.json; the last copy is kept for offline) ── */
  var idx = null;
  function index() {
    if (idx) return idx;
    idx = fetch(BASE + "index.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { put("meta", "index", j).catch(function () {}); return j; })
      .catch(function () { idx = null; return get("meta", "index").then(function (j) { return j || {}; }, function () { return {}; }); });
    return idx;
  }
  function offer(slug, lg) { return index().then(function (j) { return (j[lg] || {})[slug] || null; }); }
  function stored(slug, lg) { return get("book", lg + "/" + slug).then(function (b) { return b || null; }, function () { return null; }); }

  /* ── download one book: its pack, then every clip it does not have yet (4 at a time) ── */
  var busy = {};
  function download(slug, lg, prog) {
    var k = lg + "/" + slug;
    if (busy[k]) return busy[k];
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    busy[k] = fetch(BASE + lg + "/" + slug + ".json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("pack " + r.status); return r.json(); })
      .then(function (pack) {
        var ids = [], seen = {};
        for (var t in pack.c) if (!seen[pack.c[t]]) { seen[pack.c[t]] = 1; ids.push(pack.c[t]); }
        return keys("clip").then(function (have) {
          var hs = {}; have.forEach(function (h) { hs[h] = 1; });
          var todo = ids.filter(function (f) { return !hs[lg + "/" + f]; }), n = 0, bytes = 0, i = 0;
          if (prog) prog(ids.length - todo.length, ids.length);
          function worker() {
            if (i >= todo.length) return Promise.resolve();
            var f = todo[i++];
            return fetch(BASE + lg + "/" + f + "?v=" + (pack.v || "")).then(function (r) { if (!r.ok) throw new Error("clip " + r.status); return r.arrayBuffer(); })
              .then(function (buf) { bytes += buf.byteLength; return put("clip", lg + "/" + f, buf); })
              .then(function () { n++; if (prog) prog(ids.length - todo.length + n, ids.length); return worker(); });
          }
          return Promise.all([worker(), worker(), worker(), worker()]).then(function () {
            return put("book", k, { c: pack.c, v: pack.v, at: Date.now() });
          });
        });
      })
      .then(function () { delete busy[k]; changed(); if (cur && cur.slug === slug) use(slug); return true; },
            function (e) { delete busy[k]; throw e; });
    return busy[k];
  }

  /* ── delete: one language, or everything ── */
  function remove(lg) {
    return Promise.all([keys("book"), keys("clip")]).then(function (a) {
      return tx("book", "readwrite", function (s) { a[0].forEach(function (k) { if (!lg || k.indexOf(lg + "/") === 0) s.delete(k); }); })
        .then(function () { return tx("clip", "readwrite", function (s) { a[1].forEach(function (k) { if (!lg || k.indexOf(lg + "/") === 0) s.delete(k); }); }); });
    }).then(function () { changed(); });
  }
  function stats(lg) {
    return keys("book").then(function (ks) {
      var books = ks.filter(function (k) { return k.indexOf(lg + "/") === 0; }).length;
      return index().then(function (j) {
        var o = j[lg] || {}, all = Object.keys(o), bytes = 0, total = 0;
        all.forEach(function (s) { total += o[s][1]; if (ks.indexOf(lg + "/" + s) >= 0) bytes += o[s][1]; });
        return { books: books, of: all.length, bytes: bytes, total: total, slugs: all.filter(function (s) { return ks.indexOf(lg + "/" + s) < 0; }) };
      });
    }, function () { return { books: 0, of: 0, bytes: 0, total: 0, slugs: [] }; });
  }

  /* ── the open book: its downloaded clips → blob: URLs for bm-voice.js ── */
  var cur = null;
  function release() {
    if (!cur) return;
    cur.urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    cur = null;
    try { W.BMVoice && BMVoice.clearClips && BMVoice.clearClips(); } catch (e) {}
  }
  function use(slug) {
    release();
    if (!W.BMVoice || !BMVoice.addClips) return;
    var me = cur = { slug: slug, urls: [] };
    ["id", "en"].forEach(function (lg) {
      stored(slug, lg).then(function (b) {
        if (!b || cur !== me) return;
        var map = {}, ps = [];
        Object.keys(b.c).forEach(function (t) {
          ps.push(get("clip", lg + "/" + b.c[t]).then(function (buf) {
            if (!buf || cur !== me) return;
            var u = URL.createObjectURL(new Blob([buf], { type: "audio/mpeg" })); me.urls.push(u); map[t] = u;
          }, function () {}));
        });
        return Promise.all(ps).then(function () { if (cur === me) BMVoice.addClips(map, lg); });
      });
    });
  }

  /* ── UI ── */
  var IC = {
    dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function css() {
    if (D.getElementById("bm-bv-css")) return;
    var s = D.createElement("style"); s.id = "bm-bv-css";
    s.textContent = ".bv-c{display:inline-flex;align-items:center;justify-content:center;gap:7px;margin:2px auto 0;padding:7px 14px;border-radius:999px;border:0;background:rgba(255,255,255,.72);color:#7A4A1E;font:800 13.5px/1.2 'Nunito',sans-serif;cursor:pointer;max-width:100%}" +
      ".bv-c svg{width:17px;height:17px;flex:none}.bv-c.ok{background:rgba(16,167,101,.13);color:#0B7A4A;cursor:default}.bv-c.go{cursor:default}.bv-c small{font-weight:700;opacity:.75}" +
      ".bv-c .bar{width:70px;height:6px;border-radius:9px;background:rgba(122,74,30,.18);overflow:hidden}.bv-c .bar i{display:block;height:100%;background:#E8590C;border-radius:9px;transition:width .2s}" +
      ".bk-act.cov .bv-w{grid-column:1/-1;display:flex;justify-content:center}" +
      "html[data-theme='dark'] .bv-c{background:rgba(46,36,66,.92);color:#FFD9A0}html[data-theme='dark'] .bv-c.ok{background:rgba(16,167,101,.2);color:#6EE7B7}html[data-theme='dark'] .bv-c .bar{background:rgba(255,255,255,.15)}" +
      "#bvRow .bv-ls{display:flex;flex-wrap:wrap;gap:8px;width:100%}#bvRow .bv-b{flex:1 1 140px;display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:8px 12px;border-radius:14px;border:1.5px solid rgba(124,92,255,.35);background:rgba(124,92,255,.08);color:inherit;font:800 14px/1.2 'Nunito',sans-serif;cursor:pointer;text-align:center}" +
      "#bvRow .bv-b svg{width:17px;height:17px;flex:none}#bvRow .bv-b.ok{border-color:rgba(16,167,101,.4);background:rgba(16,167,101,.1);color:#0B7A4A;cursor:default}#bvRow .bv-b small{font-weight:700;opacity:.7}" +
      "#bvRow .bv-x{border:0;background:none;color:#C2410C;font:800 13px 'Nunito',sans-serif;cursor:pointer;padding:4px 2px;text-decoration:underline}" +
      "#bvRow .lrow-sub{white-space:normal;overflow:visible;text-overflow:clip}" +
      "html[data-theme='dark'] #bvRow .bv-b{background:rgba(124,92,255,.16);border-color:rgba(167,139,250,.4)}html[data-theme='dark'] #bvRow .bv-b.ok{color:#6EE7B7;background:rgba(16,167,101,.16)}html[data-theme='dark'] #bvRow .bv-x{color:#FDBA74}";
    D.head.appendChild(s);
  }

  /* book cover: a small download button for this book in the current language (nothing if it has no pack) */
  function cover(el, slug) {
    if (!el) return;
    css();
    var lg = lang();
    var paint = function () {
      Promise.all([offer(slug, lg), stored(slug, lg)]).then(function (a) {
        var o = a[0], have = a[1];
        if (!el.isConnected) return;
        if (have) { el.innerHTML = '<span class="bv-c ok">' + IC.ok + L("Suara cerita tersimpan", "Story voice saved") + " <small>· " + L("bisa tanpa internet", "works offline") + "</small></span>"; return; }
        if (!o) { el.innerHTML = ""; return; }
        el.innerHTML = '<button type="button" class="bv-c">' + IC.dl + L("Unduh suara cerita", "Download story voice") + " <small>· " + mb(o[1]) + "</small></button>";
        el.querySelector("button").onclick = function (e) {
          e.stopPropagation();
          var b = this; b.classList.add("go"); b.disabled = true;
          b.innerHTML = IC.dl + L("Mengunduh…", "Downloading…") + ' <span class="bar"><i style="width:0"></i></span>';
          download(slug, lg, function (d, n) { var i = b.querySelector(".bar i"); if (i) i.style.width = Math.round(d / Math.max(1, n) * 100) + "%"; })
            .then(paint, function () { b.disabled = false; b.classList.remove("go"); b.innerHTML = IC.dl + L("Gagal mengunduh. Coba lagi", "Download failed. Try again"); });
        };
      });
    };
    paint();
  }

  /* Orang Tua → "Suara cerita": download all (per language) and delete */
  var all = null;   // {lg, stop, done, n}
  function settings() {
    var row = D.getElementById("bvRow"); if (!row) return;
    css();
    Promise.all([stats("id"), stats("en")]).then(function (S) {
      var has = S[0].of || S[1].of || S[0].books || S[1].books;
      row.hidden = !has; if (!has) return;
      var sub = L("Buku Cerita dibacakan dengan suara rekaman, juga tanpa internet. Tanpa unduhan, buku dibacakan suara HP.",
                  "Storybooks are read with the recorded voice, offline too. Without it, books use the phone's voice.");
      var btn = function (lg, s, name) {
        if (all && all.lg === lg) return '<button class="bv-b go" data-stop="' + lg + '">' + L("Mengunduh ", "Downloading ") + all.done + "/" + all.n + " <small>· " + L("ketuk untuk berhenti", "tap to stop") + "</small></button>";
        if (s.of && !s.slugs.length) return '<span class="bv-b ok">' + IC.ok + name + " <small>· " + mb(s.bytes) + "</small></span>";
        if (!s.of) return "";
        return '<button class="bv-b" data-lg="' + lg + '">' + IC.dl + name + " <small>· " + (s.books ? s.books + "/" + s.of + " · " : "") + mb(s.total - s.bytes) + "</small></button>";
      };
      var any = S[0].books + S[1].books;
      row.querySelector(".lrow-sub").textContent = sub;
      row.querySelector(".bv-ls").innerHTML = btn("id", S[0], "Bahasa Indonesia") + btn("en", S[1], "English") +
        (any ? '<button class="bv-x">' + L("Hapus suara cerita", "Delete story voices") + " (" + mb(S[0].bytes + S[1].bytes) + ")</button>" : "");
      var gate = function (fn) { if (W.BabyMo && BabyMo.parentGate) BabyMo.parentGate(fn); else fn(); };
      row.querySelectorAll("[data-lg]").forEach(function (b) { b.onclick = function () { var lg = b.getAttribute("data-lg"); gate(function () { downloadAll(lg); }); }; });
      row.querySelectorAll("[data-stop]").forEach(function (b) { b.onclick = function () { if (all) all.stop = 1; }; });
      var x = row.querySelector(".bv-x"); if (x) x.onclick = function () { gate(function () { if (all) all.stop = 1; remove(null); }); };
    });
  }
  function downloadAll(lg) {
    if (all) return;
    stats(lg).then(function (s) {
      var list = s.slugs.slice(), me = all = { lg: lg, stop: 0, done: s.books, n: s.of };
      settings();
      (function next() {
        if (me.stop || !list.length) { all = null; settings(); return; }
        download(list.shift(), lg).then(function () { me.done++; settings(); next(); }, function () { me.stop = 1; all = null; settings(); });
      })();
    });
  }
  var changedT = 0;
  function changed() { clearTimeout(changedT); changedT = setTimeout(function () { if (!all) settings(); }, 50); }

  W.BMBookVoice = { cover: cover, settings: settings, use: use, release: release, download: download, remove: remove, stats: stats, offer: offer, stored: stored };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", settings); else settings();
  var _set = W.setLang; if (typeof _set === "function") W.setLang = function () { var r = _set.apply(this, arguments); settings(); return r; };
})();
