/* Baby Mo — "Mo talks you in" (Batch 1, 20 Dec 2026).
   Small children can't read, so every game's start screen gets ONE short spoken line from Mo
   (or Ais / Kak Adam in their own games) saying what to do. Loaded on every page by bm-kit.js.

   - When the page opens: if the device lets sound play without a tap (the iOS app does: Capacitor
     sets mediaTypesRequiringUserActionForPlayback = []), Mo speaks right away. On the website the
     browser blocks sound until the first touch, so Mo speaks on the first tap that is NOT on a
     button (a tap on "Start" means the child has already moved on, so the greeting is skipped).
   - The big Mo picture on the screen bounces while talking, and tapping Mo says the line again.
   - Elements marked data-say are read aloud whenever they appear or their text changes
     (data-say="" reads the element's own text; data-say="Indonesia|English" reads that text).
   - Silent when the parent switched sound off (bm_muted), and never more than once in 10 minutes
     per game on its own (tapping Mo always works).
   Speech goes through speechSynthesis, so bm-voice.js plays the recorded clip when there is one
   (tools/voice/build-lines-clips.js collects these lines) and the phone's voice otherwise.
   Exposes window.BMGuide = {say, greet, line, lines}. */
(function () {
  "use strict";
  if (window.BMGuide) return;
  var W = window, D = document, ss = W.speechSynthesis;

  var LINES = {
    "babymo-doa-harian": ["Ayo baca doa bareng Mo! Ketuk doanya, lalu dengarkan.", "Let's read du'as with Mo! Tap a du'a, then listen."],
    "babymo-dua-game": ["Ayo cocokkan kartu doa! Ketuk kotak di dekat Mo.", "Let's match the du'a cards! Tap the box next to Mo."],
    "babymo-arabic-spelling": ["Ayo susun huruf jadi kata Arab! Ketuk tombol hijau untuk mulai.", "Let's build Arabic words! Tap the green button to start."],
    "babymo-dreamtime": ["Sudah waktunya tidur. Ayo siap-siap bareng Mo!", "It's bedtime. Let's get ready with Mo!"],
    "babymo-hijaiyah": ["Ayo jelajahi pulau dan temukan huruf hijaiyah!", "Let's explore the island and find the Hijaiyah letters!"],
    "babymo-hijaiyah-classic": ["Ayo belajar huruf hijaiyah! Ketuk hurufnya untuk mendengar.", "Let's learn the Hijaiyah letters! Tap a letter to hear it."],
    "babymo-puzzle-katabaik": ["Ayo belajar kata baik bareng Mo! Ketuk kotaknya.", "Let's learn good words with Mo! Tap a box."],
    "babymo-look-and-find": ["Ayo cari Baby Mo dan benda-benda yang tersembunyi!", "Let's find Baby Mo and the hidden things!"],
    "babymo-memory-match": ["Ayo cari dua kartu yang sama! Ketuk tombol hijau untuk main.", "Let's find two cards that match! Tap the green button to play."],
    "babymo-sahabat-hewan": ["Ayo rawat sahabat hewan bareng Mo!", "Let's look after our animal friends with Mo!"],
    "babymo-kebun-ais": ["Halo, aku Ais! Ayo tanam dan siram tanaman bareng aku.", "Hi, I'm Ais! Let's plant and water the garden together."],
    "babymo-tenis-adam": ["Halo, aku Kak Adam! Ayo belajar tenis bareng aku.", "Hi, I'm Adam! Let's learn tennis together."],
    "baby-mo-forehand-beat": ["Ketuk tombolnya untuk mulai, lalu pukul bola ikuti iramanya!", "Tap the button to start, then hit the ball to the beat!"],
    "babymo-wudhu": ["Sebelum sholat, kita wudhu dulu. Ayo belajar bareng Mo!", "Before we pray, we make wudu. Let's learn with Mo!"],
    "babymo-pray-with-mo": ["Yuk sholat bareng Mo! Ikuti gerakannya satu per satu.", "Let's pray with Mo! Follow the moves one by one."],
    "babymo-puzzle": ["Siapa aku? Ketuk kotaknya untuk melihat!", "Who am I? Tap the boxes to find out!"],
    "babymo-room": ["Ini kamar Mo! Pakai bintangmu untuk menghias.", "This is Mo's room! Use your stars to decorate it."]
  };
  // pictures that count as "the guide" on a start screen (Mo, Ais, Kak Adam)
  var GUIDE_IMG = /baby-mo|mo-dream\/|mo-hero|mo-waving|ais-garden\/|adam-tennis/i;

  function page() { var m = /([^\/]+?)(?:\.html)?$/.exec(location.pathname); return m ? m[1] : ""; }
  function en() { try { return (localStorage.getItem("bm_lang") || "id") === "en"; } catch (e) { return false; } }
  function muted() { try { return localStorage.getItem("bm_muted") === "1"; } catch (e) { return false; } }
  function pick(pair) { return typeof pair === "string" ? pair : (en() ? pair[1] : pair[0]); }

  /* ── talking bounce on the guide picture ── */
  function css() {
    if (D.getElementById("bm-guide-css")) return;
    var s = D.createElement("style"); s.id = "bm-guide-css";
    s.textContent = "@keyframes bmTalk{0%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.025,.985)}100%{transform:translateY(0) scale(1)}}" +
      ".bm-talking{animation:bmTalk .34s ease-in-out infinite!important;transform-origin:50% 100%}" +
      ".bm-guide-tap{cursor:pointer;-webkit-tap-highlight-color:transparent}" +
      "@media (prefers-reduced-motion:reduce){.bm-talking{animation:none!important}}";
    D.head.appendChild(s);
  }
  function visible(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    for (var e = el; e && e !== D.body; e = e.parentElement) {
      var cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return false;
    }
    return true;
  }
  function guideEl() {
    var best = null, area = 0;
    Array.prototype.forEach.call(D.querySelectorAll("img"), function (im) {
      if (!GUIDE_IMG.test(im.currentSrc || im.src || "") || !visible(im)) return;
      var r = im.getBoundingClientRect(), a = r.width * r.height;
      if (a > area && r.width >= 70) { area = a; best = im; }
    });
    return best;
  }

  /* ── speaking ── */
  var talkEl = null, speaking = null, greetU = null;
  function say(text, el, opts) {
    opts = opts || {};
    if (!ss || !W.SpeechSynthesisUtterance || muted()) return false;
    text = pick(text); if (!text) return false;
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = en() ? "en-US" : "id-ID"; u.rate = 0.92; u.pitch = 1.08;
      var target = el === undefined ? guideEl() : el, safety = 0;
      var stop = function () { clearTimeout(safety); if (talkEl === target && talkEl) talkEl.classList.remove("bm-talking"); if (talkEl === target) talkEl = null; if (speaking === u) speaking = null; };
      var go = function () {
        if (talkEl && talkEl !== target) talkEl.classList.remove("bm-talking");
        if (target) { css(); talkEl = target; target.classList.add("bm-talking"); }
        clearTimeout(safety); safety = setTimeout(stop, 1500 + text.length * 85);   // engines that never report the end
      };
      u.onstart = go;
      u.onend = u.onerror = stop;
      if (opts.cut) ss.cancel();
      speaking = u;
      ss.speak(u);
      if (!ss.pending) go();
      return true;
    } catch (e) { return false; }
  }
  function line() { var p = LINES[page()]; return p ? pick(p) : ""; }

  /* ── greeting on arrival ── */
  var unlocked = false, greeted = false, cancelled = false;
  var SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function recently() {
    try { var t = +(sessionStorage.getItem("bm_guide_" + page()) || 0); return Date.now() - t < 600000; } catch (e) { return false; }
  }
  function mark() { try { sessionStorage.setItem("bm_guide_" + page(), String(Date.now())); } catch (e) {} }
  function greet(force) {
    var p = LINES[page()];
    if (!p || muted()) return false;
    if (!force && (greeted || cancelled || recently())) return false;
    if (!force && ss && (ss.speaking || ss.pending)) return false;     // the page is already talking
    greeted = true; mark();
    var ok = say(p); greetU = speaking; return ok;
  }
  function interactive(t) {
    return t && t.closest && t.closest("button,a,input,select,textarea,label,[role=button],[role=tab],[role=radio],[onclick],.btn,.tile,.card");
  }
  function bindGuideTap() {
    var el = guideEl();
    if (!el || el._bmGuide || interactive(el)) return;
    el._bmGuide = 1; css(); el.classList.add("bm-guide-tap");
    el.addEventListener("click", function (e) { e.stopPropagation(); unlocked = true; greet(true); });
  }
  // a tap on a button while Mo is still greeting: stop the greeting so the game's own voice comes straight away
  D.addEventListener("pointerdown", function (e) {
    if (greetU && speaking === greetU && interactive(e.target) && !(e.target && e.target._bmGuide)) { greetU = null; try { ss.cancel(); } catch (er) {} }
  }, true);
  function onFirstTouch(e) {
    D.removeEventListener("pointerdown", onFirstTouch, true);
    unlocked = true; flushSay();
    if (greeted) return;
    if (e.target && e.target._bmGuide) return;                        // its own handler speaks
    if (interactive(e.target)) { cancelled = true; return; }           // went straight for a button
    setTimeout(function () { greet(); }, 60);
  }
  function start() {
    if (!LINES[page()]) { watchSay(); return; }
    setTimeout(bindGuideTap, 900);
    setTimeout(bindGuideTap, 2500);
    D.addEventListener("pointerdown", onFirstTouch, true);
    // can sound play without a tap here? (iOS app: yes; most browsers: no)
    setTimeout(function () {
      if (greeted || cancelled || recently() || muted()) { watchSay(); return; }
      try {
        var a = new Audio(); a.muted = false; a.volume = 0; a.src = SILENT;
        var pr = a.play();
        if (pr && pr.then) pr.then(function () { unlocked = true; greet(); watchSay(); }, function () { watchSay(); });
        else watchSay();
      } catch (e) { watchSay(); }
    }, 1100);
  }

  /* ── data-say: read hint text when it appears or changes ── */
  var lastSaid = typeof WeakMap === "function" ? new WeakMap() : null, pending = [], sayTimer = 0, watching = false;
  function textOf(el) {
    var v = el.getAttribute("data-say");
    if (v && v.indexOf("|") > 0) { var p = v.split("|"); return en() ? p[1] : p[0]; }
    return (v || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  }
  function scan() {
    sayTimer = 0;
    if (!lastSaid) return;
    Array.prototype.forEach.call(D.querySelectorAll("[data-say]"), function (el) {
      // a hidden marker (<span hidden data-say="…">) speaks when the box around it shows
      if (!visible(el.hidden ? el.parentElement : el)) { if (lastSaid.get(el)) lastSaid.set(el, ""); return; }   // say it again next time it shows
      var t = textOf(el);
      if (!t || lastSaid.get(el) === t) return;
      lastSaid.set(el, t);
      pending.push(t);
    });
    flushSay();
  }
  var tries = 0;
  function flushSay() {
    if (!pending.length || !unlocked) return;
    if (ss && (ss.speaking || ss.pending) && tries < 8) { tries++; setTimeout(flushSay, 700); return; }   // let the game finish first
    tries = 0;
    var t = pending.pop(); pending = [];       // only the newest hint matters
    say(t);
  }
  function watchSay() {
    if (watching || !W.MutationObserver) return; watching = true;
    var kick = function () { if (!sayTimer) sayTimer = setTimeout(scan, 350); };
    new MutationObserver(kick).observe(D.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "hidden", "data-say"] });
    kick();
  }

  W.BMGuide = {
    say: function (t, el) { unlocked = true; return say(t, el); },
    greet: function () { unlocked = true; return greet(true); },
    line: line,
    // every line, for tools/voice/build-lines-clips.js
    lines: function (lang) { var i = lang === "en" ? 1 : 0; return Object.keys(LINES).map(function (k) { return [LINES[k][i], k]; }); }
  };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();
})();
