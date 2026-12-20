/* Baby Mo — smooth moves between the hub and the games.
   1. Page transitions: the old page fades into the new one (CSS cross-document view transitions;
      Safari 18.2+ / Chrome 126+, others just switch as before) instead of flashing white.
   2. A gentle Mo "on the way" splash if a game takes more than ~0.35s to open (slow network or
      first visit), so the child never stares at a frozen screen. Gone on arrival / when coming back. */
(function () {
  "use strict";
  if (window.BMNav) return;
  window.BMNav = 1;
  var reduce = false; try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var css = "@view-transition{navigation:auto}" +
    "::view-transition-old(root){animation:bmNavOut .22s ease-in both}" +
    "::view-transition-new(root){animation:bmNavIn .32s cubic-bezier(.2,.8,.3,1) both}" +
    "@keyframes bmNavOut{to{opacity:0;transform:scale(.985)}}" +
    "@keyframes bmNavIn{from{opacity:0;transform:scale(1.02)}}" +
    "@media (prefers-reduced-motion:reduce){::view-transition-old(root),::view-transition-new(root){animation:none}}" +
    ".bm-go{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;pointer-events:none;opacity:0;transition:opacity .25s;" +
    "background:radial-gradient(circle at 50% 42%,rgba(255,255,255,.92),rgba(232,244,255,.9) 60%,rgba(214,232,250,.92))}" +
    "html[data-bm-theme=classic] .bm-go,html[data-theme=dark] .bm-go{background:radial-gradient(circle at 50% 42%,rgba(46,52,110,.94),rgba(22,26,60,.95))}" +
    ".bm-go.on{opacity:1;pointer-events:auto}" +
    ".bm-go-in{display:flex;flex-direction:column;align-items:center;gap:10px}" +
    ".bm-go img{width:150px;height:150px;object-fit:contain;animation:bmGoHop .9s cubic-bezier(.3,.7,.4,1) infinite;filter:drop-shadow(0 12px 12px rgba(30,60,110,.22))}" +
    ".bm-go i{display:flex;gap:7px}.bm-go i b{width:10px;height:10px;border-radius:50%;background:#22B573;animation:bmGoDot 1s ease-in-out infinite}" +
    ".bm-go i b:nth-child(2){background:#FFB400;animation-delay:.15s}.bm-go i b:nth-child(3){background:#7C6BFF;animation-delay:.3s}" +
    "@keyframes bmGoHop{0%,100%{transform:translateY(0) scaleY(1)}45%{transform:translateY(-16px) scaleY(1.02)}85%{transform:translateY(0) scaleY(.96)}}" +
    "@keyframes bmGoDot{50%{transform:translateY(-6px);opacity:.6}}" +
    "@media (prefers-reduced-motion:reduce){.bm-go img,.bm-go i b{animation:none}}";
  var st = document.createElement("style"); st.id = "bm-nav-css"; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  var base = "";
  try { var cs = document.currentScript; if (cs && cs.src) base = cs.src.replace(/[^\/]*([?#].*)?$/, ""); } catch (e) {}
  var el = null, timer = 0;
  function show() {
    if (!el) {
      el = document.createElement("div"); el.className = "bm-go"; el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<div class="bm-go-in"><img src="' + base + 'baby-mo-poses/baby-mo-pose-41.webp" alt=""><i><b></b><b></b><b></b></i></div>';
      document.body.appendChild(el);
    }
    void el.offsetWidth; el.classList.add("on");
  }
  function hide() { clearTimeout(timer); if (el) el.classList.remove("on"); }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a || a.target && a.target !== "_self" || a.hasAttribute("download") || a.hasAttribute("data-no-splash")) return;
    var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname)) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    clearTimeout(timer);
    timer = setTimeout(function () { if (!document.hidden) show(); }, reduce ? 600 : 350);
  }, false);
  addEventListener("pageshow", hide);

  /* 3. Mo feels alive: big render-1 Mo pictures (baby-mo-poses, shown ≥ 140px wide) breathe gently, and
        hop when tapped. Uses the separate CSS "translate"/"scale" properties, so a page's own transform
        on Mo is kept; pictures that already run their own animation, or sit in [data-no-alive], are left alone. */
  var MO = /baby-mo-poses\/(hd\/)?baby-mo-[a-z0-9-]+\.(webp|png)/i;
  var st2 = document.createElement("style");
  st2.textContent = "img.bm-alive{transform-origin:50% 100%;animation:bmBreath 3.6s ease-in-out infinite}" +
    "@keyframes bmBreath{0%,100%{scale:1 1}50%{scale:1.012 1.022}}" +
    "@media (prefers-reduced-motion:reduce){img.bm-alive{animation:none}}";
  (document.head || document.documentElement).appendChild(st2);
  function alive(img) {
    if (reduce || !img || img.tagName !== "IMG" || img.classList.contains("bm-alive") || img.dataset.alive === "no") return;
    if (!MO.test(img.getAttribute("src") || "")) return;
    if (img.closest && img.closest("[data-no-alive],button,.card,.lang-btn")) return;
    var r = img.getBoundingClientRect(); if (r.width < 140) return;
    var cs = getComputedStyle(img); if (cs.animationName && cs.animationName !== "none") return;
    img.style.animationDelay = (-Math.random() * 3).toFixed(2) + "s";
    img.classList.add("bm-alive");
  }
  function scan() { var a = document.images; for (var i = 0; i < a.length; i++) if (a[i].complete) alive(a[i]); }
  document.addEventListener("load", function (e) { alive(e.target); }, true);
  addEventListener("load", function () { scan(); setTimeout(scan, 1500); });
  /* hop: find a breathing Mo under the finger (Mo pictures often ignore pointer events) */
  document.addEventListener("pointerdown", function (e) {
    if (reduce || !document.elementsFromPoint) return;
    var els = document.elementsFromPoint(e.clientX, e.clientY);
    for (var i = 0; i < els.length && i < 8; i++) {
      var m = els[i];
      if (m.tagName === "IMG" && m.classList.contains("bm-alive")) {
        if (!m.animate || m._hop) return;
        m._hop = m.animate([{ translate: "0 0" }, { translate: "0 -18px", offset: .35 }, { translate: "0 0", offset: .7 }, { translate: "0 -5px", offset: .85 }, { translate: "0 0" }],
          { duration: 620, easing: "ease-out" });
        m._hop.onfinish = m._hop.oncancel = function () { m._hop = null; };
        return;
      }
      if (m.tagName === "BUTTON" || m.tagName === "A" || m.tagName === "INPUT") return;
    }
  }, true);
  addEventListener("pagehide", function () { clearTimeout(timer); });
})();

/* Cool-down (20 Dec 2026, iPad got warm): after 20 s with no touch, and while nothing is being read
   aloud, every looping decoration (twinkles, bobs, glows, shines) is paused — they kept the GPU
   redrawing the screen 60 times a second while nobody was looking. Any touch, key or scroll brings
   them back at once. Pages with their own drawing loop can check BMRest.on() and listen for
   "bm:rest" / "bm:wake". */
(function () {
  "use strict";
  if (window.BMRest) return;
  var d = document.documentElement, last = Date.now(), IDLE = 20000;
  var st = document.createElement("style");
  st.textContent = "html.bm-rest *,html.bm-rest *::before,html.bm-rest *::after{animation-play-state:paused!important}";
  (document.head || d).appendChild(st);
  function on() { return d.classList.contains("bm-rest"); }
  function busy() { try { return !!(window.speechSynthesis && speechSynthesis.speaking); } catch (e) { return false; } }
  function fire(n) { try { window.dispatchEvent(new Event(n)); } catch (e) {} }
  function wake() { last = Date.now(); if (on()) { d.classList.remove("bm-rest"); fire("bm:wake"); } }
  ["pointerdown", "pointermove", "touchstart", "touchmove", "keydown", "wheel", "scroll"].forEach(function (e) {
    window.addEventListener(e, wake, { passive: true, capture: true });
  });
  setInterval(function () {
    if (busy()) { wake(); return; }
    if (!on() && Date.now() - last > IDLE) { d.classList.add("bm-rest"); fire("bm:rest"); }
  }, 2000);
  window.BMRest = { on: on, wake: wake };
})();

/* Still scenes (20 Dec 2026, iPad still warm while playing): Safari cannot move an animation of a shape INSIDE an
   <svg> to the GPU, so a twinkling star or drifting cloud in a big scene picture repaints the whole picture about
   60 times a second (Look & Find's map: 91 of them in a picture 21 screens tall). Looping animations inside the biggest
   pictures are paused where they are (still a pretty frame) until what still moves covers less than 12% of the
   screen; small pictures (animal friends, Mo's Room toys) keep moving. Animate the whole <svg> or an HTML element instead
   when a scene really needs motion. One-off animations (pop-ins, fades) still play. */
(function () {
  "use strict";
  if (window.BMStill) return;
  var BIG = 0.12, t = 0;
  function topSvg(el) { var s = el.ownerSVGElement; while (s && s.ownerSVGElement) s = s.ownerSVGElement; return s; }
  function scan() {
    t = 0;
    if (!document.getAnimations) return;
    var vp = Math.max(1, innerWidth * innerHeight), by = new Map();
    document.getAnimations().forEach(function (a) {
      try {
        var el = a.effect && a.effect.target;
        if (!el || !(el instanceof SVGElement) || el.tagName.toLowerCase() === "svg" || a.playState !== "running") return;
        if (a.effect.getTiming().iterations !== Infinity) return;
        var s = topSvg(el); if (!s || s.hasAttribute("data-bm-move")) return;
        var e = by.get(s); if (!e) { var r = s.getBoundingClientRect(); by.set(s, e = { area: r.width * r.height / vp, list: [] }); }
        e.list.push(a);
      } catch (e) {}
    });
    // biggest pictures first, until what still moves covers less than 12% of the screen in total
    var all = Array.from(by.values()).sort(function (a, b) { return b.area - a.area; }), tot = 0;
    all.forEach(function (e) { tot += e.area; });
    all.forEach(function (e) { if (tot < BIG) return; e.list.forEach(function (a) { try { a.pause(); } catch (x) {} }); tot -= e.area; });
  }
  function soon(ms) { if (!t) t = setTimeout(scan, ms || 700); }
  if (document.readyState === "complete") soon(300); else addEventListener("load", function () { soon(300); });
  setTimeout(function () { soon(1); }, 3000);
  ["click", "touchend", "bm:wake"].forEach(function (e) { addEventListener(e, function () { soon(900); }, { passive: true, capture: true }); });
  window.BMStill = { scan: scan };
})();

/* Quiet sound engine (20 Dec 2026): every game made its own Web Audio context for its little sounds and left it
   running for good, which keeps the iPad's audio hardware working even in silence. A context is now suspended
   4 s after its last sound ends and resumed by the next sound (any source's start()). Sources that never end
   (music loops, endless oscillators) keep their context running, as before. */
(function () {
  "use strict";
  var P = window.AudioScheduledSourceNode && AudioScheduledSourceNode.prototype;
  if (!P || !P.start || P.start.__bm) return;
  var start = P.start, IDLE = 4000;
  function later(c) {
    clearTimeout(c.__bmT);
    c.__bmT = setTimeout(function () {
      if (c.__bmN > 0 || c.state !== "running") return;
      try { c.suspend(); } catch (e) {}
    }, IDLE);
  }
  P.start = function () {
    var c = this.context, me = this;
    try {
      if (c && c.suspend && !(window.OfflineAudioContext && c instanceof OfflineAudioContext)) {
        c.__bmN = (c.__bmN || 0) + 1; clearTimeout(c.__bmT);
        if (c.state === "suspended") { try { c.resume(); } catch (e) {} }
        var done = false;
        me.addEventListener("ended", function () { if (done) return; done = true; c.__bmN = Math.max(0, c.__bmN - 1); if (!c.__bmN) later(c); });
      }
    } catch (e) {}
    return start.apply(this, arguments);
  };
  P.start.__bm = 1;
  // a context a page resumed (first tap) but never plays anything on also goes quiet after 4 s
  var AC = window.AudioContext || window.webkitAudioContext;
  // …and so does a context that is made (often during a tap, so already running) but never plays a sound
  if (AC) { try {
    var Q = class extends AC { constructor(o) { super(o); later(this); } };
    window.AudioContext = Q; if (window.webkitAudioContext) window.webkitAudioContext = Q;
  } catch (e) {} }
  if (AC && AC.prototype.resume) {
    var resume = AC.prototype.resume;
    AC.prototype.resume = function () { var p = resume.apply(this, arguments); if (!(this.__bmN > 0)) later(this); return p; };
  }
})();
