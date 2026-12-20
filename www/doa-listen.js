/* Doa Harian — "Dengarkan Semua / Listen to All" (hands-free du'a playlist).

   Plays every du'a of one time of day (morning, daytime, evening, night) one after
   another with the recorded voice (doa-voice/, the device's Arabic voice only as a
   fallback), showing the picture, Arabic, transliteration and meaning. Repeat 1× or
   3× for memorising. No tapping needed: good for the morning routine, the car or
   bedtime.

   Part of the full Baby Mo (bm-unlock.js feature "listen"). The free version plays
   the first du'a of the list, then Mo invites a grown-up; after unlocking it
   carries on.

   window.doaListen({ k, name:[id,en], e, sky, dark, list:[du'a objects] }) */
(function () {
  var D = document, W = window;
  function en() { try { return localStorage.getItem("bm_lang") === "en"; } catch (e) { return false; } }
  function L(id, e) { return en() ? e : id; }
  function T(t) { return en() && W.BM_T ? W.BM_T(t) : t; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function muted() { try { return (W.BabyMo && BabyMo.isMuted && BabyMo.isMuted()) || localStorage.getItem("bm_muted") === "1"; } catch (e) { return false; } }
  function dark() { var h = D.documentElement; return h.getAttribute("data-bm-theme") === "classic" || h.getAttribute("data-theme") === "dark"; }
  var REP_KEY = "bm_doa_listen_rep", SPD_KEY = "bm_doa_listen_speed";
  /* reciting speed for little ones (recorded clip playbackRate, pitch kept): slow is the default */
  var SPEEDS = { slow: 0.8, slower: 0.65, normal: 1 };
  function spd() { var v = "slow"; try { v = localStorage.getItem(SPD_KEY) || "slow"; } catch (e) {} return SPEEDS[v] ? v : "slow"; }

  function css() {
    if (D.getElementById("lsn-css")) return;
    var s = D.createElement("style"); s.id = "lsn-css";
    s.textContent =
      ".dh-listen{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;max-width:380px;margin:-6px auto 16px;padding:14px;border:none;border-radius:20px;cursor:pointer;" +
        "font:900 17px/1.1 'Nunito',sans-serif;color:#fff;background:linear-gradient(120deg,#7B5CFF 0%,#5B6CF0 50%,#3E8BE8 100%);" +
        "box-shadow:inset 0 18px 16px -14px rgba(255,255,255,.4),inset 0 1px 0 rgba(255,255,255,.55),0 12px 24px -12px rgba(80,90,230,.6);text-shadow:0 1px 1.5px rgba(20,20,90,.35);-webkit-tap-highlight-color:transparent}" +
      ".dh-listen:active{transform:scale(.96)}.dh-listen small{font-size:12.5px;font-weight:800;opacity:.9}" +
      ".dh-listen .bmu-badge{top:-6px;right:-6px}" +
      "@media(min-width:820px){.dh-listen{max-width:680px}}" +
      "#lsn{position:fixed;inset:0;z-index:2147482000;display:flex;flex-direction:column;align-items:center;overflow:auto;padding:calc(12px + env(safe-area-inset-top)) 18px calc(18px + env(safe-area-inset-bottom));" +
        "font-family:'Nunito',sans-serif;color:#1B2340;opacity:0;transition:opacity .25s}" +
      "#lsn.on{opacity:1}#lsn.dk{color:#F2F5FA}" +
      "#lsn .top{width:100%;max-width:560px;display:flex;align-items:center;gap:10px}" +
      "#lsn .x{width:44px;height:44px;border-radius:50%;border:none;background:rgba(255,255,255,.7);font:900 18px/1 'Nunito',sans-serif;color:inherit;cursor:pointer;flex:none;box-shadow:0 6px 14px -8px rgba(0,0,0,.35)}" +
      "#lsn.dk .x{background:rgba(255,255,255,.14)}" +
      "#lsn .tt{flex:1;text-align:center;font:800 16px/1.2 'Fredoka','Nunito',sans-serif}#lsn .tt small{display:block;font:800 12.5px/1.3 'Nunito',sans-serif;opacity:.75}" +
      "#lsn .sp{width:44px;flex:none}" +
      "#lsn .card{width:100%;max-width:560px;margin-top:12px;border-radius:28px;overflow:hidden;background:rgba(255,255,255,.88);box-shadow:0 22px 40px -24px rgba(20,30,80,.6)}" +
      "#lsn.dk .card{background:rgba(24,30,52,.86)}" +
      "#lsn .art{position:relative;aspect-ratio:400/180;overflow:hidden;background:#BFE6FF}#lsn .art>:not(.wave){width:100%;height:100%;display:block}#lsn .art svg{width:100%;height:100%;display:block}" +
      "#lsn .art .wave{position:absolute;right:12px;top:12px;display:flex;gap:4px;align-items:flex-end;height:26px;padding:6px 10px;border-radius:999px;background:rgba(0,0,0,.35)}" +
      "#lsn .art .wave i{width:4px;border-radius:2px;background:#fff;height:30%;animation:lsnW 1s ease-in-out infinite}#lsn .art .wave i:nth-child(2){animation-delay:.15s}#lsn .art .wave i:nth-child(3){animation-delay:.3s}#lsn .art .wave i:nth-child(4){animation-delay:.45s}" +
      "#lsn.paused .art .wave i{animation:none}" +
      "@keyframes lsnW{50%{height:100%}}" +
      "#lsn .tx{padding:14px 18px 18px;text-align:center}" +
      "#lsn .dt{font:700 21px/1.25 'Fredoka','Nunito',sans-serif;margin:0 0 8px}" +
      "#lsn .ar{direction:rtl;font-family:'Scheherazade New',serif;font-size:clamp(26px,6.6vw,36px);line-height:1.9;margin:0}" +
      "#lsn .lt{font-size:14.5px;font-weight:700;font-style:italic;opacity:.75;margin:6px 0 0;line-height:1.4}" +
      "#lsn .mn{font-size:15px;font-weight:800;margin:8px 0 0;line-height:1.4}" +
      "#lsn .rp{margin-top:8px;font-size:12.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#6B4BE0}#lsn.dk .rp{color:#B9A8FF}" +
      "#lsn .dots{display:flex;gap:6px;justify-content:center;margin:14px 0 4px;flex-wrap:wrap}#lsn .dots i{width:9px;height:9px;border-radius:50%;background:rgba(0,0,0,.18)}#lsn.dk .dots i{background:rgba(255,255,255,.22)}" +
      "#lsn .dots i.on{background:#6B4BE0;width:22px;border-radius:5px}#lsn .dots i.dn{background:#10A765}" +
      "#lsn .ctl{display:flex;align-items:center;justify-content:center;gap:18px;margin:10px 0 6px}" +
      "#lsn .ctl button{border:none;cursor:pointer;color:inherit;-webkit-tap-highlight-color:transparent}" +
      "#lsn .ctl .sk{width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.75);box-shadow:0 8px 18px -10px rgba(0,0,0,.4)}#lsn.dk .ctl .sk{background:rgba(255,255,255,.14)}" +
      "#lsn .ctl .pp{width:82px;height:82px;border-radius:50%;color:#fff;background:linear-gradient(120deg,#7B5CFF,#3E8BE8);box-shadow:inset 0 18px 16px -14px rgba(255,255,255,.45),0 14px 26px -12px rgba(80,90,230,.7)}" +
      "#lsn .ctl svg{width:26px;height:26px;fill:currentColor}#lsn .ctl .pp svg{width:36px;height:36px}" +
      "#lsn .ctl button:active{transform:scale(.93)}" +
      "#lsn .reps{display:flex;gap:8px;justify-content:center;align-items:center;margin-top:6px;font-size:13.5px;font-weight:800}" +
      "#lsn .reps.spd{margin-top:8px;flex-wrap:wrap}#lsn .reps.spd button{padding:0 14px}" +
      "#lsn .reps button{min-width:54px;min-height:40px;border-radius:999px;border:none;cursor:pointer;font:900 15px/1 'Nunito',sans-serif;color:inherit;background:rgba(255,255,255,.7)}" +
      "#lsn.dk .reps button{background:rgba(255,255,255,.12)}#lsn .reps button.on{background:#6B4BE0;color:#fff}" +
      "#lsn .fin{display:none;text-align:center;padding:20px 18px 24px}#lsn.done .fin{display:block}#lsn.done .tx,#lsn.done .art{display:none}" +
      "#lsn .fin img{height:150px}#lsn .fin h3{font:700 22px/1.25 'Fredoka','Nunito',sans-serif;margin:8px 0 14px}" +
      "#lsn .fin button{min-height:52px;padding:0 22px;border:none;border-radius:18px;cursor:pointer;font:900 16px/1 'Nunito',sans-serif;color:#fff;background:linear-gradient(120deg,#10A765,#0A7FB0);margin:4px}" +
      "#lsn .fin button.sec{background:rgba(0,0,0,.08);color:inherit}#lsn.dk .fin button.sec{background:rgba(255,255,255,.12)}" +
      "@media (prefers-reduced-motion:reduce){#lsn{transition:none}#lsn .art .wave i{animation:none}}";
    D.head.appendChild(s);
  }
  var ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.6v14.8L19.4 12z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6.5 4.5h4v15h-4zm7 0h4v15h-4z"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M6 5h2.5v14H6zm3.5 7L19 5v14z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M15.5 5H18v14h-2.5zM5 5l9.5 7L5 19z"/></svg>'
  };

  var P = null; // the running player
  function stopAudio() {
    if (!P) return;
    clearTimeout(P.timer);
    if (P.audio) { P.audio.onended = P.audio.onerror = null; try { P.audio.pause(); } catch (e) {} P.audio = null; }
    try { if (W.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  }
  function close() {
    if (!P) return;
    stopAudio();
    try { if (P.lock) P.lock.release(); } catch (e) {}
    var el = P.el; P = null;
    el.classList.remove("on"); setTimeout(function () { el.remove(); }, 260);
    D.removeEventListener("visibilitychange", onVis);
  }
  function onVis() { if (P && D.visibilityState === "visible" && P.playing && !P.lock) wake(); }
  function wake() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (l) { if (P) P.lock = l; else l.release(); }, function () {}); } catch (e) {} }

  function render() {
    var d = P.list[P.i], el = P.el;
    el.querySelector(".tt").innerHTML = "🎧 " + esc(L("Doa " + P.name[0], P.name[1] + " du'as")) + "<small>" + (P.i + 1) + " / " + P.list.length + "</small>";
    el.querySelector(".art").innerHTML = (W.doaSceneArt ? doaSceneArt(d.id, "h") : "") + '<span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
    el.querySelector(".dt").textContent = T(d.title);
    el.querySelector(".ar").textContent = d.arabic;
    el.querySelector(".lt").textContent = d.latin || "";
    el.querySelector(".mn").textContent = "“" + (en() ? d.meaningEn : d.meaningId) + "”";
    el.querySelector(".dots").innerHTML = P.list.map(function (x, k) { return '<i class="' + (k === P.i ? "on" : k < P.i ? "dn" : "") + '"></i>'; }).join("");
    upd();
  }
  function upd() {
    var el = P.el;
    el.classList.toggle("paused", !P.playing);
    el.querySelector(".pp").innerHTML = P.playing ? ICON.pause : ICON.play;
    el.querySelector(".pp").setAttribute("aria-label", P.playing ? L("Jeda", "Pause") : L("Putar", "Play"));
    el.querySelector(".rp").textContent = P.rep > 1 ? L("Ulangan " + P.r + " dari " + P.rep, "Repeat " + P.r + " of " + P.rep) : "";
    Array.prototype.forEach.call(el.querySelectorAll(".reps button[data-n]"), function (b) { b.classList.toggle("on", +b.dataset.n === P.rep); });
    Array.prototype.forEach.call(el.querySelectorAll(".reps button[data-s]"), function (b) { b.classList.toggle("on", b.dataset.s === spd()); });
  }
  function playOne() {
    stopAudio();
    if (!P || !P.playing) return;
    var d = P.list[P.i], f = W.DOA_VOICE && W.DOA_VOICE[d.arabic];
    var after = function () { if (!P) return; P.timer = setTimeout(step, P.r < P.rep ? 900 : 1400); };
    if (muted()) { P.timer = setTimeout(after, 4000); return; }
    if (f) {
      var a = P.audio = new Audio("doa-voice/" + f);
      try { a.preservesPitch = a.webkitPreservesPitch = true; } catch (e) {} a.playbackRate = a.defaultPlaybackRate = SPEEDS[spd()];
      a.onended = after;
      a.onerror = function () { if (P && P.audio === a) { P.audio = null; tts(d.arabic, after); } };
      a.play().catch(function () { if (P && P.audio === a) { P.playing = false; upd(); } });
    } else tts(d.arabic, after);
  }
  function tts(text, after) {
    try {
      if (!W.speechSynthesis) { P.timer = setTimeout(after, 4000); return; }
      var u = new SpeechSynthesisUtterance(text); u.lang = "ar-SA"; u.rate = 0.8 * SPEEDS[spd()]; u.onend = after; u.onerror = after;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { P.timer = setTimeout(after, 4000); }
  }
  // after one recitation: repeat, or move to the next du'a
  function step() {
    if (!P) return;
    if (P.r < P.rep) { P.r++; upd(); playOne(); return; }
    markRead(P.list[P.i]);
    // free version: the first du'a is the taste; the rest of the playlist comes with the full Baby Mo
    if (W.BMUnlock && !BMUnlock.featureOpen("listen") && P.i === 0 && P.list.length > 1) {
      P.playing = false; upd();
      BMUnlock.feature("listen", { onDone: function () { if (P) { go(1); } } });
      return;
    }
    if (P.i < P.list.length - 1) go(P.i + 1);
    else finish();
  }
  function go(i) {
    if (!P) return;
    P.i = Math.max(0, Math.min(P.list.length - 1, i)); P.r = 1; P.playing = true;
    if (W.BMUnlock && !BMUnlock.featureOpen("listen") && P.i > 0) { P.playing = false; render(); BMUnlock.feature("listen", { onDone: function () { go(i); } }); return; }
    P.el.classList.remove("done"); render(); playOne();
  }
  function finish() {
    stopAudio(); P.playing = false; upd();
    P.el.classList.add("done");
    P.el.querySelector(".dots").innerHTML = P.list.map(function () { return '<i class="dn"></i>'; }).join("");
    try { if (W.BabyMo && BabyMo.sfx) BabyMo.sfx("win"); } catch (e) {}
  }
  // a listened du'a counts like a read one for Mo's daily mission
  function markRead(d) {
    try { if (W.BabyMo && BabyMo.daily && BabyMo.daily.mark) BabyMo.daily.mark("doa-harian", "read"); } catch (e) {}
  }

  css();
  W.doaListen = function (o) {
    if (!o || !o.list || !o.list.length) return;
    css();
    if (P) close();
    try { if (W.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    var rep = 1; try { rep = +localStorage.getItem(REP_KEY) === 3 ? 3 : 1; } catch (e) {}
    var el = D.createElement("div"); el.id = "lsn"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    var dk = dark(); if (dk) el.classList.add("dk");
    el.style.background = (dk ? o.dark : o.sky) || (dk ? "#141A3A" : "#EAF4FF");
    el.innerHTML =
      '<div class="top"><button class="x" type="button" aria-label="' + L("Tutup", "Close") + '">✕</button><div class="tt"></div><span class="sp"></span></div>' +
      '<div class="card"><div class="art"></div><div class="tx"><p class="dt"></p><p class="ar" lang="ar"></p><p class="lt"></p><p class="mn"></p><div class="rp"></div></div>' +
      '<div class="fin"><img src="baby-mo-poses/baby-mo-fh-hooray.webp" alt=""><h3>' + L("Alhamdulillah, semua doa sudah didengarkan!", "Alhamdulillah, you listened to every du'a!") + "</h3>" +
        '<button type="button" data-f="again">' + L("Dengarkan lagi", "Listen again") + '</button><button type="button" class="sec" data-f="close">' + L("Selesai", "Done") + "</button></div></div>" +
      '<div class="dots"></div>' +
      '<div class="ctl"><button class="sk" type="button" data-c="prev" aria-label="' + L("Sebelumnya", "Previous") + '">' + ICON.prev + '</button>' +
        '<button class="pp" type="button" data-c="pp"></button>' +
        '<button class="sk" type="button" data-c="next" aria-label="' + L("Berikutnya", "Next") + '">' + ICON.next + "</button></div>" +
      '<div class="reps"><span>' + L("Ulangi tiap doa", "Repeat each du'a") + '</span><button type="button" data-n="1">1×</button><button type="button" data-n="3">3×</button></div>' +
      '<div class="reps spd"><span>' + L("Kecepatan", "Speed") + '</span><button type="button" data-s="slower">' + L("Lebih pelan", "Slower") + '</button><button type="button" data-s="slow">' + L("Pelan", "Slow") + '</button><button type="button" data-s="normal">Normal</button></div>';
    D.body.appendChild(el);
    P = { el: el, list: o.list.slice(), name: o.name || ["", ""], i: 0, r: 1, rep: rep, playing: true, audio: null, timer: 0, lock: null };
    el.querySelector(".x").onclick = close;
    el.onclick = function (e) {
      var c = e.target.closest("[data-c]"), n = e.target.closest("[data-n]"), f = e.target.closest("[data-f]"), sp = e.target.closest("[data-s]");
      if (sp) { try { localStorage.setItem(SPD_KEY, sp.dataset.s); } catch (er) {} if (P.audio) P.audio.playbackRate = SPEEDS[spd()]; upd(); return; }
      if (c) {
        var a = c.getAttribute("data-c");
        if (a === "pp") { if (P.el.classList.contains("done")) { go(0); return; } P.playing = !P.playing; upd(); if (P.playing) playOne(); else stopAudio(); }
        else if (a === "prev") go(P.r > 1 || P.i === 0 ? P.i : P.i - 1);
        else if (a === "next") { if (P.i < P.list.length - 1) go(P.i + 1); else finish(); }
      } else if (n) { P.rep = +n.dataset.n; if (P.r > P.rep) P.r = P.rep; try { localStorage.setItem(REP_KEY, String(P.rep)); } catch (er) {} upd(); }
      else if (f) { if (f.getAttribute("data-f") === "again") go(0); else close(); }
    };
    D.addEventListener("visibilitychange", onVis);
    wake();
    render();
    requestAnimationFrame(function () { el.classList.add("on"); });
    playOne();
  };
})();
