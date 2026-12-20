/* Baby Mo — child profiles (Batch 2, 20 Dec 2026). Loaded by the hub (index.html) only.

   Up to 4 children on one device. Each child has their own progress: stars, star jar, Mo's Room,
   Cerita Mo, missions + streak, learned du'as and letters, Mo Ingat, game levels, colouring…
   Shared by everyone: language, dark mode, sound, prayer times / city, play-time settings and the purchase.

   How: the games keep reading and writing localStorage exactly as before. The "live" keys always
   belong to the child who is playing; the other children's keys wait in a snapshot
   (localStorage "bm_pf_<id>"). Switching child saves the live per-child keys into the old child's
   snapshot, clears them, restores the new child's snapshot and reloads the hub. So no game needed
   changing, and the existing progress simply becomes the first child's.
   Everything stays on this device (Kids Category: nothing is sent anywhere).

   Meta: localStorage "bm_profiles" = {v:1, active:"p1", list:[{id, name, age:""|"2-3"|"4-5"|"6-8", color:0-3}]}
   The age is optional: it only picks a starting level (games still start easy and step up on their own).
   Switching child: one tap, no gate (small children can do it). Adding or removing a child asks
   a grown-up question first (BabyMo.parentGate).
   Exposes window.BMProfiles. */
(function () {
  "use strict";
  if (window.BMProfiles) return;
  var W = window, D = document, LS;
  try { LS = W.localStorage; LS.getItem("bm_lang"); } catch (e) { return; }

  var META = "bm_profiles", SNAP = "bm_pf_", MAX = 4;
  var COLORS = ["#22A65A", "#F2700F", "#7C5CFF", "#E8457F"];
  // keys every child shares
  var GLOBAL = /^(bm_lang|bm_theme|bm_muted|babymo_muted|bm_dz_speed|bm_upd|bm_scroll_y|bm_active_tab|bm_season_preview|bm_guard.*|bm_full.*|bm_profiles|bm_pf_.*|mo_prayer_settings|mo_prayer_cache_v1|mo_cached_loc|mo_manual_city|mo_reverse_city)$/;
  // keys that belong to the child playing (all of Baby Mo's own keys except the shared ones)
  var MINE = /^(bm[_-]|babymo_|mo_|bmo2)/;
  var AGES = ["", "2-3", "4-5", "6-8"];

  function en() { try { return (LS.getItem("bm_lang") || "id") === "en"; } catch (e) { return false; } }
  function L(a, b) { return en() ? b : a; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function liveName() { try { return (LS.getItem("mo_child_name") || "").trim(); } catch (e) { return ""; } }

  /* ── data ── */
  function save(m) { try { LS.setItem(META, JSON.stringify(m)); } catch (e) {} }
  function meta() {
    var m = null;
    try { m = JSON.parse(LS.getItem(META) || "null"); } catch (e) { m = null; }
    if (!m || !Array.isArray(m.list) || !m.list.length) {
      m = { v: 1, active: "p1", list: [{ id: "p1", name: liveName(), age: "", color: 0 }] };
      save(m);
    }
    if (!m.list.some(function (p) { return p.id === m.active; })) m.active = m.list[0].id;
    return m;
  }
  function find(m, id) { for (var i = 0; i < m.list.length; i++) if (m.list[i].id === id) return m.list[i]; return null; }
  function current() { var m = meta(); return find(m, m.active); }
  function syncName(m) {   // the live name (mo_child_name, set by the name sheet) is the active child's name
    m = m || meta(); var c = find(m, m.active), n = liveName();
    if (c && n && c.name !== n) { c.name = n; save(m); }
    return m;
  }
  function ownKeys() {
    var a = [];
    for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k && MINE.test(k) && !GLOBAL.test(k)) a.push(k); }
    return a;
  }
  function snapshot(id) { var o = {}; ownKeys().forEach(function (k) { o[k] = LS.getItem(k); }); LS.setItem(SNAP + id, JSON.stringify(o)); }
  function clearOwn() { ownKeys().forEach(function (k) { LS.removeItem(k); }); }
  function restore(id) {
    var o = {};
    try { o = JSON.parse(LS.getItem(SNAP + id) || "{}") || {}; } catch (e) { o = {}; }
    Object.keys(o).forEach(function (k) { if (MINE.test(k) && !GLOBAL.test(k) && o[k] != null) LS.setItem(k, o[k]); });
    LS.removeItem(SNAP + id);
  }
  function switchTo(id) {
    var m = syncName(meta());
    if (id === m.active) return true;
    var to = find(m, id); if (!to) return false;
    var from = m.active;
    try { snapshot(from); } catch (e) { toast(L("Memori HP penuh, belum bisa ganti.", "The device is full, can't switch yet.")); return false; }
    clearOwn();
    try { restore(id); } catch (e) { clearOwn(); try { restore(from); } catch (e2) {} toast(L("Memori HP penuh, belum bisa ganti.", "The device is full, can't switch yet.")); return false; }
    if (to.name && !liveName()) { try { LS.setItem("mo_child_name", to.name); } catch (e) {} }
    m.active = id; save(m);
    return true;
  }
  function add(name, age, color) {
    var m = syncName(meta());
    if (m.list.length >= MAX) return null;
    var used = m.list.map(function (p) { return p.color; }), c = color;
    if (c == null) for (c = 0; c < COLORS.length && used.indexOf(c) >= 0; c++) {}
    var p = { id: "p" + Date.now().toString(36), name: (name || "").trim(), age: AGES.indexOf(age) >= 0 ? age : "", color: (c || 0) % COLORS.length };
    m.list.push(p); save(m);
    return p;
  }
  function update(id, f) {
    var m = syncName(meta()), p = find(m, id); if (!p) return;
    if (f.name != null) { p.name = String(f.name).trim(); if (id === m.active) { try { LS.setItem("mo_child_name", p.name); } catch (e) {} } }
    if (f.age != null && AGES.indexOf(f.age) >= 0) p.age = f.age;
    if (f.color != null) p.color = f.color % COLORS.length;
    save(m);
  }
  function remove(id) {
    var m = syncName(meta());
    if (m.list.length < 2 || !find(m, id)) return false;
    if (id === m.active) { var other = m.list.filter(function (p) { return p.id !== id; })[0]; if (!switchTo(other.id)) return false; m = meta(); }
    // the removed child's progress is in its snapshot now: delete it
    try { LS.removeItem(SNAP + id); } catch (e) {}
    m.list = m.list.filter(function (p) { return p.id !== id; }); save(m);
    return true;
  }
  function ageOf(p) { return (p && p.age) || ""; }

  /* ── look ── */
  function avatar(p, size) {
    var n = (p.name || "").trim(), ch = n ? n.charAt(0).toUpperCase() : "";
    return '<span class="pf-av" style="--pc:' + COLORS[p.color % COLORS.length] + (size ? ";--ps:" + size + "px" : "") + '" aria-hidden="true">' +
      (ch ? esc(ch) : '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4.2" fill="#fff"/><path d="M4.5 20.5c1.2-4 4.2-6 7.5-6s6.3 2 7.5 6" fill="#fff"/></svg>') + "</span>";
  }
  function ageLabel(a) { return a ? a.replace("-", "–") + L(" tahun", " years") : L("Umur belum diatur", "Age not set"); }
  function css() {
    if (D.getElementById("pf-css")) return;
    var s = D.createElement("style"); s.id = "pf-css";
    s.textContent =
      ".pf-av{--ps:44px;width:var(--ps);height:var(--ps);flex:0 0 var(--ps);border-radius:50%;display:inline-grid;place-items:center;background:var(--pc);color:#fff;" +
      "font:800 calc(var(--ps)*.46)/1 Fredoka,Nunito,system-ui,sans-serif;box-shadow:inset 0 -3px 0 rgba(0,0,0,.14),0 6px 14px -8px var(--pc)}.pf-av svg{width:62%;height:62%}" +
      ".pf-bg{position:fixed;inset:0;z-index:9000;display:flex;align-items:flex-end;justify-content:center;background:rgba(20,30,60,.38);opacity:0;pointer-events:none;transition:opacity .22s}" +
      ".pf-bg.open{opacity:1;pointer-events:auto}" +
      ".pf-sh{width:min(480px,100%);box-sizing:border-box;background:#fff;color:#1D2540;border-radius:28px 28px 0 0;padding:22px 18px calc(18px + env(safe-area-inset-bottom));" +
      "transform:translateY(30px);transition:transform .28s cubic-bezier(.2,.9,.3,1.1);font-family:Nunito,system-ui,sans-serif;max-height:88vh;overflow:auto}" +
      ".pf-bg.open .pf-sh{transform:none}.pf-sh h3{margin:0 0 4px;text-align:center;font:800 22px/1.2 Fredoka,Nunito,sans-serif}.pf-sh p.pf-s{margin:0 0 16px;text-align:center;color:#5A6680;font-weight:700;font-size:14px}" +
      ".pf-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}" +
      ".pf-kid{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 8px 14px;border-radius:22px;border:0;background:#F3F6FB;color:inherit;font:800 16px/1.15 Nunito,sans-serif;cursor:pointer}" +
      ".pf-kid small{font-weight:700;font-size:12px;color:#6B7690}.pf-kid.on{background:#E7F7EE;box-shadow:inset 0 0 0 3px #22A65A}.pf-kid:active{transform:scale(.96)}" +
      ".pf-kid .pf-av{--ps:64px}.pf-kid.add{background:transparent;box-shadow:inset 0 0 0 2px #D5DCEA;color:#4A5578}.pf-kid.add .pf-plus{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-size:34px;background:#EEF2F8;color:#7A86A0}" +
      ".pf-btn{display:block;width:100%;margin-top:14px;padding:14px;border:0;border-radius:18px;font:800 16px/1 Nunito,sans-serif;cursor:pointer;background:linear-gradient(135deg,#22C06E,#0A9488);color:#fff}" +
      ".pf-btn.sec{background:#EEF2F8;color:#4A5578}.pf-btn.del{background:transparent;color:#D9363E;margin-top:6px}" +
      ".pf-in{width:100%;box-sizing:border-box;padding:14px 16px;border-radius:16px;border:2px solid #DCE3EF;font:700 17px Nunito,sans-serif;background:#fff;color:#1D2540;margin-bottom:14px}" +
      ".pf-lab{display:block;font-weight:800;font-size:13px;color:#5A6680;margin:4px 2px 8px}" +
      ".pf-ages{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}.pf-ages button{padding:11px 4px;border-radius:14px;border:0;background:#F0F3F9;font:800 14px/1.1 Nunito,sans-serif;color:#3A4560;cursor:pointer}" +
      ".pf-ages button.on{background:#22A65A;color:#fff}.pf-cols{display:flex;gap:12px;justify-content:center;margin-bottom:6px}.pf-cols button{width:40px;height:40px;border-radius:50%;border:0;cursor:pointer}" +
      ".pf-cols button.on{box-shadow:0 0 0 3px #fff,0 0 0 6px #1D2540}.pf-note{font-size:12.5px;color:#6B7690;font-weight:700;text-align:center;margin:10px 4px 0}" +
      ".kid-chip{display:inline-flex;align-items:center;gap:6px}.kid-chip .pf-av{--ps:22px}" +
      ".pf-row .pf-av{--ps:36px}" +
      "html[data-theme=dark] .pf-sh{background:#1C2338;color:#F2F5FA}html[data-theme=dark] .pf-sh p.pf-s,html[data-theme=dark] .pf-lab,html[data-theme=dark] .pf-note,html[data-theme=dark] .pf-kid small{color:#AEB8CF}" +
      "html[data-theme=dark] .pf-kid{background:#262F4A}html[data-theme=dark] .pf-kid.on{background:#1E3B33}html[data-theme=dark] .pf-kid.add{box-shadow:inset 0 0 0 2px #3A4566;color:#C9D1E4}" +
      "html[data-theme=dark] .pf-kid.add .pf-plus{background:#2B3552;color:#AEB8CF}html[data-theme=dark] .pf-in{background:#141A2C;border-color:#3A4566;color:#F2F5FA}" +
      "html[data-theme=dark] .pf-ages button,html[data-theme=dark] .pf-btn.sec{background:#2B3552;color:#DCE2F0}html[data-theme=dark] .pf-ages button.on{background:#22A65A;color:#fff}" +
      "html[data-theme=dark] .pf-cols button.on{box-shadow:0 0 0 3px #1C2338,0 0 0 6px #F2F5FA}html[data-theme=dark] .pf-btn.del{color:#FF7A80}";
    D.head.appendChild(s);
  }
  var bg = null;
  function sheet(html, after) {
    css();
    if (!bg) {
      bg = D.createElement("div"); bg.className = "pf-bg"; bg.innerHTML = '<div class="pf-sh" role="dialog" aria-modal="true"></div>';
      D.body.appendChild(bg);
      bg.addEventListener("click", function (e) { if (e.target === bg) close(); });
    }
    bg.querySelector(".pf-sh").innerHTML = html;
    if (after) after(bg.querySelector(".pf-sh"));
    requestAnimationFrame(function () { bg.classList.add("open"); });
  }
  function close() { if (bg) bg.classList.remove("open"); }
  function toast(t) { try { if (W.showToast) W.showToast(t); else if (W.BabyMo && BabyMo.toast) BabyMo.toast(t); } catch (e) {} }
  function gate(fn) {
    var B = W.BabyMo;
    if (B && B.parentGate) B.parentGate(fn, null, true, ["Untuk orang tua: jawab dulu, ya.", "For grown-ups: answer this first."]);
    else fn();
  }
  function sfx(n) { try { W.BabyMo && BabyMo.sfx && BabyMo.sfx(n); } catch (e) {} }
  function reload() { setTimeout(function () { location.reload(); }, 220); }

  /* "Siapa yang main?" — tap a child to play as them */
  function openPicker() {
    var m = syncName(meta());
    var h = "<h3>" + L("Siapa yang main?", "Who's playing?") + "</h3><p class=\"pf-s\">" + L("Ketuk namamu", "Tap your name") + "</p><div class=\"pf-grid\">";
    m.list.forEach(function (p) {
      h += '<button class="pf-kid' + (p.id === m.active ? " on" : "") + '" type="button" data-id="' + p.id + '">' + avatar(p) +
        "<span>" + esc(p.name || L("Si Kecil", "Little one")) + "</span><small>" + (p.id === m.active ? L("Sedang main ✓", "Playing now ✓") : esc(ageLabel(p.age))) + "</small></button>";
    });
    if (m.list.length < MAX) h += '<button class="pf-kid add" type="button" data-add="1"><span class="pf-plus">+</span><span>' + L("Tambah anak", "Add a child") + "</span><small>" + L("untuk orang tua", "for grown-ups") + "</small></button>";
    h += "</div><p class=\"pf-note\">" + L("Setiap anak punya bintang, kamar, dan progresnya sendiri. Semua tersimpan di HP ini saja.", "Each child has their own stars, room and progress. Everything stays on this device.") + "</p>";
    sheet(h, function (sh) {
      Array.prototype.forEach.call(sh.querySelectorAll(".pf-kid[data-id]"), function (b) {
        b.onclick = function () {
          var id = b.getAttribute("data-id"); sfx("tap");
          if (id === meta().active) { close(); return; }
          if (switchTo(id)) { close(); reload(); }
        };
      });
      var a = sh.querySelector("[data-add]"); if (a) a.onclick = function () { gate(function () { openEdit(null); }); };
    });
    try { W.BMGuide && BMGuide.say(["Siapa yang mau main?", "Who wants to play?"], null); } catch (e) {}
  }

  /* add / edit a child (name, optional age, colour) */
  function openEdit(id) {
    var m = syncName(meta()), p = id ? find(m, id) : null, isNew = !p;
    var used = m.list.map(function (x) { return x.color; }), col = p ? p.color : 0;
    if (isNew) for (col = 0; col < COLORS.length && used.indexOf(col) >= 0; col++) {}
    col = col % COLORS.length;
    var age = p ? p.age : "";
    var h = "<h3>" + (isNew ? L("Tambah anak", "Add a child") : L("Ubah data anak", "Edit child")) + "</h3>" +
      "<p class=\"pf-s\">" + (isNew ? L("Progresnya mulai dari awal. Progres anak lain tetap aman.", "Their progress starts fresh. The other children's progress stays safe.") : esc(p.name || "")) + "</p>" +
      '<label class="pf-lab" for="pfName">' + L("Nama", "Name") + '</label><input class="pf-in" id="pfName" maxlength="20" autocomplete="off" placeholder="' + L("Ketik nama…", "Type a name…") + '" value="' + esc(p ? p.name : "") + '">' +
      '<span class="pf-lab">' + L("Umur (boleh dilewati)", "Age (optional)") + '</span><div class="pf-ages">' +
      AGES.map(function (a) { return '<button type="button" data-age="' + a + '"' + (a === age ? ' class="on"' : "") + ">" + (a ? a.replace("-", "–") : L("Nanti", "Skip")) + "</button>"; }).join("") + "</div>" +
      '<span class="pf-lab">' + L("Warna", "Colour") + '</span><div class="pf-cols">' +
      COLORS.map(function (c, i) { return '<button type="button" data-col="' + i + '" style="background:' + c + '"' + (i === col ? ' class="on"' : "") + ' aria-label="' + L("Warna ", "Colour ") + (i + 1) + '"></button>'; }).join("") + "</div>" +
      '<p class="pf-note">' + L("Umur hanya memilih level awal. Game tetap mulai dari yang mudah dan naik sendiri saat si kecil sudah bisa.", "The age only picks the starting level. Games still start easy and step up on their own when your child is ready.") + "</p>" +
      '<button class="pf-btn" type="button" id="pfSave">' + (isNew ? L("Simpan & main", "Save & play") : L("Simpan", "Save")) + "</button>" +
      '<button class="pf-btn sec" type="button" id="pfCancel">' + L("Batal", "Cancel") + "</button>" +
      (!isNew && m.list.length > 1 ? '<button class="pf-btn del" type="button" id="pfDel">' + L("Hapus anak ini", "Remove this child") + "</button>" : "");
    sheet(h, function (sh) {
      Array.prototype.forEach.call(sh.querySelectorAll("[data-age]"), function (b) {
        b.onclick = function () { age = b.getAttribute("data-age"); Array.prototype.forEach.call(sh.querySelectorAll("[data-age]"), function (x) { x.classList.toggle("on", x === b); }); };
      });
      Array.prototype.forEach.call(sh.querySelectorAll("[data-col]"), function (b) {
        b.onclick = function () { col = +b.getAttribute("data-col"); Array.prototype.forEach.call(sh.querySelectorAll("[data-col]"), function (x) { x.classList.toggle("on", x === b); }); };
      });
      sh.querySelector("#pfCancel").onclick = close;
      sh.querySelector("#pfSave").onclick = function () {
        var name = sh.querySelector("#pfName").value.trim();
        if (!name) { sh.querySelector("#pfName").focus(); return; }
        if (isNew) {
          var np = add(name, age, col); if (!np) return;
          if (switchTo(np.id)) { try { LS.setItem("mo_child_name", name); } catch (e) {} syncName(); close(); reload(); }
        } else { update(p.id, { name: name, age: age, color: col }); close(); refresh(); if (W.renderName) try { W.renderName(); } catch (e) {} }
      };
      var del = sh.querySelector("#pfDel");
      if (del) del.onclick = function () {
        gate(function () {
          var ok = W.confirm ? W.confirm(L("Hapus " + (p.name || "anak ini") + "? Bintang dan progresnya ikut terhapus.", "Remove " + (p.name || "this child") + "? Their stars and progress will be deleted.")) : true;
          if (!ok) return;
          var wasActive = p.id === meta().active;
          if (remove(p.id)) { close(); if (wasActive) reload(); else refresh(); }
        });
      };
    });
  }

  /* ── where it shows ── */
  // home: a small "switch" chip inside Mo's greeting bubble, only when there are 2+ children
  function renderChip() {
    var m = meta(), chip = D.getElementById("kidChip");
    if (!chip) return;
    if (m.list.length < 2) { chip.hidden = true; return; }
    css();
    var c = find(m, m.active);
    chip.hidden = false;
    chip.innerHTML = avatar(c) + "<span>" + L("Ganti pemain", "Switch player") + "</span>";
  }
  // Parents tab: one row per child + "add a child"
  function renderParents() {
    var box = D.getElementById("kidsGroup"); if (!box) return;
    css();
    var m = syncName(meta()), h = "";
    m.list.forEach(function (p) {
      h += '<a class="lrow pf-row" href="#" data-edit="' + p.id + '">' + '<div class="lrow-icon">' + avatar(p) + "</div>" +
        '<div class="lrow-body"><div class="lrow-title">' + esc(p.name || L("Belum diberi nama", "No name yet")) + (p.id === m.active ? ' <span style="color:#22A65A;font-size:.85em">· ' + L("sedang main", "playing") + "</span>" : "") + "</div>" +
        '<div class="lrow-sub">' + esc(ageLabel(p.age)) + "</div></div><div class=\"lrow-chev\">›</div></a>";
    });
    if (m.list.length < MAX) h += '<a class="lrow pf-row" href="#" data-add="1"><div class="lrow-icon"><span class="pf-av" style="--pc:#C7D0E0"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg></span></div>' +
      '<div class="lrow-body"><div class="lrow-title">' + L("Tambah anak", "Add a child") + '</div><div class="lrow-sub">' + L("Sampai 4 anak, progres masing-masing", "Up to 4 children, each with their own progress") + "</div></div><div class=\"lrow-chev\">›</div></a>";
    box.innerHTML = h;
    Array.prototype.forEach.call(box.querySelectorAll("[data-edit]"), function (a) {
      a.onclick = function (e) {
        e.preventDefault(); var id = a.getAttribute("data-edit"), mm = meta();
        // the name of a single, unnamed child goes through the hub's own name sheet
        if (mm.list.length === 1 && !find(mm, id).name && W.openNameSheet) { W.openNameSheet(); return; }
        openEdit(id);
      };
    });
    var ad = box.querySelector("[data-add]"); if (ad) ad.onclick = function (e) { e.preventDefault(); gate(function () { openEdit(null); }); };
  }
  function refresh() { syncName(); renderChip(); renderParents(); }

  W.BMProfiles = {
    list: function () { return meta().list.slice(); }, current: current, age: function () { return ageOf(current()); },
    switchTo: switchTo, add: add, update: update, remove: remove, openPicker: openPicker, openEdit: openEdit, refresh: refresh,
    _keys: ownKeys
  };
  function boot() {
    refresh();
    var chip = D.getElementById("kidChip"); if (chip) chip.addEventListener("click", function () { sfx("tap"); openPicker(); });
    // the language toggle re-renders the hub's labels
    D.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#langBtn,.lang-opt")) setTimeout(refresh, 60); });
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot); else boot();
})();
