/* Baby Mo — "Mo ingat!" (Mo remembers): a gentle daily review on the home screen.
   Mo brings back things the child has already met: Hijaiyah letters from the letter game's
   practice record (babymo_hijaiyah_srs_v1 — weak and due letters first, the same record the
   game uses, so answers here feed it back) and du'as learned in Doa Harian (bm_doa_harian_v2).
   3 listen-and-tap questions; no reading needed. A wrong answer is never a "fail": Mo shows the
   right one, plays it again, and brings it back sooner. One star a day (BabyMo.daily.reward).
   Own record: localStorage "bm_memo_v1" {doa:{id:{ok,bad,last}}, day, done}.
   Needs index.html's Pojok Doa data: window.BM_DOA_PICK = {DOAS, icon}. */
(function () {
  "use strict";
  var W = window, D = document;
  function en() { try { return (localStorage.getItem("bm_lang") || "id") === "en"; } catch (e) { return false; } }
  function L(a, b) { return en() ? b : a; }
  function lj(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function sj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function muted() { try { return localStorage.getItem("bm_muted") === "1"; } catch (e) { return false; } }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function shift(ds, n) { var p = ds.split("-"), d = new Date(+p[0], p[1] - 1, +p[2] + n, 12); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function since(a, b) { if (!a) return 30; var x = a.split("-"), y = b.split("-"); return Math.round((Date.UTC(+y[0], y[1] - 1, +y[2]) - Date.UTC(+x[0], x[1] - 1, +x[2])) / 864e5); }
  // a steady "random" per day, so the card and the review agree on what Mo asks first
  function jit(id, n) { var h = 2166136261, t = today() + "|" + id; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (h % 1000) / 1000 * n; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* the 28 letters (the same ids, glyphs and Arabic names as babymo-hijaiyah-classic.html) */
  var LET = [["alif","اَ","أَلِف","Alif"],["ba","بَ","بَاء","Ba"],["ta","تَ","تَاء","Ta"],["tsa","ثَ","ثَاء","Tsa"],["jim","جَ","جِيم","Jim"],["ha","حَ","حَاء","Ha"],
    ["kha","خَ","خَاء","Kha"],["dal","دَ","دَال","Dal"],["dzal","ذَ","ذَال","Dzal"],["ra","رَ","رَاء","Ra"],["zai","زَ","زَاي","Zai"],["sin","سَ","سِين","Sin"],
    ["syin","شَ","شِين","Syin"],["shad","صَ","صَاد","Shad"],["dhad","ضَ","ضَاد","Dhad"],["tha","طَ","طَاء","Tha"],["zha","ظَ","ظَاء","Zha"],["ain","عَ","عَيْن","'Ain"],
    ["ghain","غَ","غَيْن","Ghain"],["fa","فَ","فَاء","Fa"],["qaf","قَ","قَاف","Qaf"],["kaf","كَ","كَاف","Kaf"],["lam","لَ","لَام","Lam"],["mim","مَ","مِيم","Mim"],
    ["nun","نَ","نُون","Nun"],["waw","وَ","وَاو","Waw"],["ha2","هَ","هَاء","Ha'"],["ya","يَ","يَاء","Ya"]];
  var LBY = {}; LET.forEach(function (l) { LBY[l[0]] = l; });

  var SRS_KEY = "babymo_hijaiyah_srs_v1", MEMO_KEY = "bm_memo_v1";
  function srs() { var s = lj(SRS_KEY); return s && s.L && typeof s.L === "object" ? s : { v: 1, L: {}, rev: null }; }
  function memo() { var m = lj(MEMO_KEY); if (!m || typeof m !== "object") m = {}; m.doa = m.doa || {}; return m; }
  function doaData() { return W.BM_DOA_PICK || null; }
  function learnedDuas() { var s = lj("bm_doa_harian_v2"), P = doaData(); if (!s || !s.learned || !P) return [];
    return P.DOAS.filter(function (d) { return s.learned[d[0]]; }); }

  /* what needs remembering most (higher = sooner) */
  function letterPool() { var S = srs(), t = today();
    return Object.keys(S.L).filter(function (id) { return LBY[id]; }).map(function (id) { var r = S.L[id] || {};
      return { k: "letter", id: id, sc: (r.due && r.due <= t ? 50 : 0) + (6 - (r.b || 1)) * 8 + (r.m || 0) * 10 + Math.min(14, since(r.last, t)) + jit(id, 5) }; }); }
  function doaPool() { var M = memo(), t = today();
    return learnedDuas().map(function (d) { var r = M.doa[d[0]] || {};
      return { k: "doa", id: d[0], d: d, sc: (r.bad || 0) * 12 - (r.ok || 0) * 3 + Math.min(20, since(r.last, t)) * 2 + jit(d[0], 6) }; }); }
  function plan() {
    var a = letterPool().sort(function (x, y) { return y.sc - x.sc; }), b = doaPool().sort(function (x, y) { return y.sc - x.sc; }), out = [];
    while (out.length < 3 && (a.length || b.length)) {
      var pickDoa = b.length && (!a.length || out.length % 2 === 0);
      out.push(pickDoa ? b.shift() : a.shift());
    }
    return out;
  }
  function ready() { return letterPool().length >= 1 || doaPool().length >= 1; }

  /* answers feed the same records the games use */
  function noteLetter(id, ok) { var S = srs(), t = today(), r = S.L[id] || (S.L[id] = { b: 1, due: t, last: "", ok: 0, bad: 0, m: 0 });
    r.last = t;
    if (ok) { r.ok = (r.ok || 0) + 1; r.m = Math.max(0, (r.m || 0) - 1); if (r.up !== t && r.miss !== t) { r.b = Math.min(5, (r.b || 1) + 1); r.up = t; r.due = shift(t, { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 }[r.b]); } }
    else { r.bad = (r.bad || 0) + 1; r.m = Math.min(5, (r.m || 0) + 1); r.b = 1; r.due = t; r.miss = t; }
    sj(SRS_KEY, S); }
  function noteDoa(id, ok) { var M = memo(), r = M.doa[id] || (M.doa[id] = { ok: 0, bad: 0 }); r.last = today(); if (ok) r.ok++; else r.bad++; sj(MEMO_KEY, M); }

  /* ── sound ── */
  var au = null;
  function play(src, rate) { if (muted()) return; try { if (au) au.pause(); au = new Audio(src); if (rate) { au.preservesPitch = au.webkitPreservesPitch = true; au.playbackRate = rate; } au.play().catch(function () {}); } catch (e) {} }
  function loadHij(cb) { if (W.HIJ_VOICE) return cb(); var s = D.createElement("script"); s.src = "hijaiyah-voice/voice.js"; s.onload = s.onerror = function () { cb(); }; D.head.appendChild(s); }
  function sayQ(q) {
    if (q.k === "doa") return play("doa-voice/d-" + q.id + ".mp3?v=algenib", 0.8); /* same gentle pace as Doa Harian */
    var f = W.HIJ_VOICE && W.HIJ_VOICE[LBY[q.id][2]];
    if (f) return play("hijaiyah-voice/" + f);
    try { if (!muted() && W.speechSynthesis) { var u = new SpeechSynthesisUtterance(LBY[q.id][2]); u.lang = "ar-SA"; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) {}
  }
  function sfx(n) { try { W.BabyMo && BabyMo.sfx && BabyMo.sfx(n); } catch (e) {} }

  /* ── styles ── */
  function css() {
    if (D.getElementById("bm-remember-css")) return;
    var st = D.createElement("style"); st.id = "bm-remember-css";
    st.textContent = [
      ".mr-card{display:flex;align-items:center;gap:12px;margin:12px 16px 2px;padding:10px 14px 10px 8px;border-radius:24px;border:none;width:calc(100% - 32px);text-align:left;cursor:pointer;font-family:inherit;color:#123B5C;",
      "  background:linear-gradient(120deg,#DDF3FF 0%,#E6FFF1 100%);box-shadow:0 10px 24px -16px rgba(20,110,170,.6);min-height:72px}",
      ".mr-face{position:relative;width:58px;height:58px;border-radius:18px;overflow:hidden;background:rgba(255,255,255,.6);flex:0 0 auto}.mr-face img{position:absolute;width:150px;height:150px;left:-47px;top:-16px;max-width:none}",
      ".mr-card .mr-b{flex:1;min-width:0}.mr-card .mr-t{font-weight:900;font-size:17px}.mr-card .mr-s{font-weight:700;font-size:13px;opacity:.78;line-height:1.3}",
      ".mr-card .mr-go{flex:0 0 auto;font-weight:900;font-size:14px;color:#fff;background:linear-gradient(120deg,#16A3E0,#10A765);padding:8px 14px;border-radius:999px}",
      ".mr-card.done .mr-go{background:rgba(16,167,101,.16);color:#0B8A52}.mr-card:active{transform:scale(.98)}",
      "html[data-theme='dark'] .mr-card{color:#E8F6FF;background:linear-gradient(120deg,#163A5A 0%,#17403A 100%)}",
      "html[data-theme='dark'] .mr-card.done .mr-go{color:#7FE3B0}",
      ".mr-bg{position:fixed;inset:0;z-index:9500;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,25,45,.45);padding:12px;opacity:0;pointer-events:none;transition:opacity .2s}",
      ".mr-bg.open{opacity:1;pointer-events:auto}",
      ".mr-sh{position:relative;width:100%;max-width:420px;background:#fff;color:#14283C;border-radius:30px;padding:16px 16px calc(16px + env(safe-area-inset-bottom));text-align:center;transform:translateY(40px);transition:transform .3s cubic-bezier(.3,1.4,.5,1)}",
      ".mr-bg.open .mr-sh{transform:none}",
      "html[data-theme='dark'] .mr-sh{background:#1C2640;color:#EEF4FF}",
      ".mr-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:none;background:rgba(0,0,0,.06);font:900 20px inherit;color:inherit;cursor:pointer}",
      "html[data-theme='dark'] .mr-x{background:rgba(255,255,255,.1)}",
      ".mr-dots{display:flex;gap:6px;justify-content:center;margin:2px 0 4px}.mr-dots i{width:10px;height:10px;border-radius:50%;background:rgba(0,0,0,.12)}",
      "html[data-theme='dark'] .mr-dots i{background:rgba(255,255,255,.18)}.mr-dots i.ok{background:#10A765}.mr-dots i.no{background:#FFB938}.mr-dots i.on{outline:3px solid rgba(22,163,224,.4)}",
      ".mr-mo{height:118px;width:118px;object-fit:contain;display:block;margin:0 auto -4px}",
      ".mr-mo.hop{animation:mrHop .6s cubic-bezier(.3,1.5,.5,1)}@keyframes mrHop{40%{transform:translateY(-12px)}}",
      ".mr-q{font:700 20px 'Fredoka','Nunito',sans-serif;margin:4px 0 2px}",
      ".mr-ear{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border-radius:999px;border:none;margin:6px 0 12px;font:900 16px inherit;color:#fff;background:linear-gradient(120deg,#16A3E0,#5B7BFF);cursor:pointer}",
      ".mr-ch{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}",
      ".mr-o{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:108px;padding:10px 4px;border-radius:22px;border:3px solid transparent;background:#F2F7FC;cursor:pointer;font:800 13px inherit;color:inherit;transition:transform .15s}",
      "html[data-theme='dark'] .mr-o{background:#26324F}",
      ".mr-o .lt{font:700 52px/1.1 'Scheherazade New','Amiri',serif}",
      ".mr-o .pdi{--s:58px}",
      ".mr-o:active{transform:scale(.95)}.mr-o.ok{border-color:#10A765;background:rgba(16,167,101,.12)}.mr-o.no{border-color:#FFB938;opacity:.6}",
      ".mr-o.ok{animation:mrPop .5s cubic-bezier(.3,1.6,.5,1)}@keyframes mrPop{40%{transform:scale(1.08)}}",
      ".mr-msg{min-height:24px;margin-top:10px;font-weight:800;font-size:15px}",
      ".mr-end .big{font-size:44px;line-height:1}.mr-end p{font-weight:700;opacity:.8;margin:6px 0 14px;line-height:1.4}",
      ".mr-btn{width:100%;min-height:52px;border:none;border-radius:18px;font:900 17px inherit;color:#fff;background:linear-gradient(120deg,#10A765,#0A7FB0);cursor:pointer}"
    ].join("\n");
    D.head.appendChild(st);
  }

  /* ── the home card ── */
  function hook(q) {
    if (!q) return L("Yuk ingat-ingat lagi bareng Mo!", "Let's remember together with Mo!");
    if (q.k === "doa") return L("Mo ingat kamu belajar " + q.d[2] + ". Masih ingat?", "Mo remembers you learned the " + q.d[3] + ". Still remember?");
    return L("Mo ingat huruf " + LBY[q.id][3] + ". Masih ingat?", "Mo remembers the letter " + LBY[q.id][3] + ". Still remember?");
  }
  function card() {
    var c = D.getElementById("mrCard"), anchor = D.getElementById("homeCardsEnd") || D.getElementById("dailyCard");
    if (!anchor) return;
    if (!ready()) { if (c) c.remove(); return; }
    css();
    if (!c) { c = D.createElement("button"); c.id = "mrCard"; c.className = "mr-card"; c.type = "button"; anchor.parentNode.insertBefore(c, anchor); c.addEventListener("click", open); }
    var M = memo(), done = M.day === today() && M.done, first = plan()[0];
    c.classList.toggle("done", !!done);
    c.innerHTML = '<span class="mr-face"><img src="baby-mo-poses/baby-mo-' + (done ? "yes" : "idea") + '.webp" alt=""></span>' +
      '<span class="mr-b"><span class="mr-t" style="display:block">' + L("Mo Ingat! 🧠", "Mo Remembers! 🧠") + '</span><span class="mr-s" style="display:block">' +
      (done ? L("Hari ini sudah. Besok Mo tanya lagi ya!", "Done for today. Mo will ask again tomorrow!") : hook(first)) + '</span></span>' +
      '<span class="mr-go">' + (done ? "✓ " + L("Lagi?", "Again?") : "▶ +1 ⭐") + '</span>';
  }

  /* ── the review sheet ── */
  var Q = [], qi = 0, res = [], busy = false, bg = null;
  function open() {
    css(); Q = plan(); if (!Q.length) return; qi = 0; res = []; sfx("tap");
    if (!bg) { bg = D.createElement("div"); bg.className = "mr-bg"; bg.innerHTML = '<div class="mr-sh" role="dialog" aria-modal="true"></div>'; D.body.appendChild(bg);
      bg.addEventListener("click", function (e) { if (e.target === bg || e.target.closest(".mr-x")) close(); }); }
    loadHij(function () { show(); requestAnimationFrame(function () { bg.classList.add("open"); }); });
  }
  function close() { if (bg) bg.classList.remove("open"); try { if (au) au.pause(); } catch (e) {} card();
    try { D.dispatchEvent(new Event("visibilitychange")); } catch (e) {} }   // the hub re-reads the star jar
  function dots() { var h = '<div class="mr-dots">'; for (var i = 0; i < Q.length; i++) h += '<i class="' + (res[i] === true ? "ok" : res[i] === false ? "no" : i === qi ? "on" : "") + '"></i>'; return h + "</div>"; }
  function options(q) {
    if (q.k === "letter") {
      var others = shuffle(LET.filter(function (l) { return l[0] !== q.id; })).slice(0, 2).map(function (l) { return l[0]; });
      return shuffle([q.id].concat(others)).map(function (id) { return { id: id, html: '<span class="lt" dir="rtl">' + LBY[id][1] + "</span>" }; });
    }
    var P = doaData(), learned = learnedDuas().filter(function (d) { return d[0] !== q.id; }), pool = learned.length >= 2 ? learned : P.DOAS.filter(function (d) { return d[0] !== q.id; });
    return shuffle([q.d].concat(shuffle(pool).slice(0, 2))).map(function (d) { return { id: d[0], html: P.icon(d) + "<span>" + (en() ? d[5] : d[4]) + "</span>" }; });
  }
  function show() {
    var q = Q[qi], sh = bg.querySelector(".mr-sh"); busy = false;
    sh.innerHTML = '<button class="mr-x" aria-label="' + L("Tutup", "Close") + '">✕</button>' + dots() +
      '<img class="mr-mo" src="baby-mo-poses/baby-mo-idea.webp" alt="">' +
      '<div class="mr-q">' + (q.k === "doa" ? L("Dengarkan… ini doa apa?", "Listen… which du'a is this?") : L("Dengarkan… ini huruf apa?", "Listen… which letter is this?")) + "</div>" +
      '<button class="mr-ear" type="button">🔊 ' + L("Dengar lagi", "Hear it again") + "</button>" +
      '<div class="mr-ch">' + options(q).map(function (o) { return '<button class="mr-o" type="button" data-id="' + o.id + '">' + o.html + "</button>"; }).join("") + "</div>" +
      '<div class="mr-msg" aria-live="polite"></div>';
    sh.querySelector(".mr-ear").onclick = function () { sayQ(q); };
    Array.prototype.forEach.call(sh.querySelectorAll(".mr-o"), function (b) { b.onclick = function () { answer(b); }; });
    setTimeout(function () { sayQ(q); }, 350);
  }
  function mo(pose) { var im = bg.querySelector(".mr-mo"); if (!im) return; im.src = "baby-mo-poses/baby-mo-" + pose + ".webp"; im.classList.remove("hop"); void im.offsetWidth; im.classList.add("hop"); }
  function answer(b) {
    if (busy) return; busy = true;
    var q = Q[qi], ok = b.getAttribute("data-id") === q.id, sh = bg.querySelector(".mr-sh"), msg = sh.querySelector(".mr-msg");
    res[qi] = ok;
    if (q.k === "letter") noteLetter(q.id, ok); else noteDoa(q.id, ok);
    if (ok) { b.classList.add("ok"); sfx("correct"); mo(["yes", "wow", "yeyy"][qi % 3]);
      msg.textContent = q.k === "doa" ? L("Betul! Itu " + q.d[2] + " 🌟", "Right! That's the " + q.d[3] + " 🌟") : L("Betul! Itu huruf " + LBY[q.id][3] + " 🌟", "Right! That's " + LBY[q.id][3] + " 🌟"); }
    else { b.classList.add("no"); var r = sh.querySelector('.mr-o[data-id="' + q.id + '"]'); if (r) r.classList.add("ok"); mo("ok");
      msg.textContent = L("Hampir! Yang ini ya. Dengarkan lagi…", "Almost! It's this one. Listen again…"); setTimeout(function () { sayQ(q); }, 500); }
    sh.querySelector(".mr-dots").outerHTML = dots();
    setTimeout(next, ok ? 1500 : 2900);
  }
  function next() {
    qi++; if (qi < Q.length) return show();
    var M = memo(), t = today(), first = !(M.day === t && M.done), got = false;
    M.day = t; M.done = true; sj(MEMO_KEY, M);
    if (first) { try { got = W.BabyMo && BabyMo.daily && BabyMo.daily.reward("mo-ingat", "review", 1); } catch (e) {} }
    var n = res.filter(Boolean).length, sh = bg.querySelector(".mr-sh");
    sfx("win");
    sh.innerHTML = '<button class="mr-x" aria-label="' + L("Tutup", "Close") + '">✕</button><div class="mr-end"><img class="mr-mo hop" src="baby-mo-poses/baby-mo-yeyy.webp" alt="">' +
      '<div class="big">' + "⭐".repeat(Math.max(1, n)) + "</div>" +
      '<div class="mr-q">' + (n === Q.length ? L("Kamu ingat semuanya!", "You remembered them all!") : L("Hebat, kamu berlatih!", "Great practice!")) + "</div>" +
      "<p>" + (got ? L("+1 bintang untuk toples. Yang belum ingat, Mo tanyakan lagi nanti.", "+1 star for the jar. Mo will ask the tricky ones again soon.") :
        L("Yang belum ingat, Mo tanyakan lagi nanti.", "Mo will ask the tricky ones again soon.")) + "</p>" +
      '<button class="mr-btn" type="button">' + L("Asyik! 🎉", "Yay! 🎉") + "</button></div>";
    sh.querySelector(".mr-btn").onclick = close;
  }

  function boot() { card(); }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 50); }); else setTimeout(boot, 50);
  D.addEventListener("visibilitychange", function () { if (!D.hidden) card(); });
  W.addEventListener("pageshow", function () { card(); });
  W.BMRemember = { open: open, plan: plan, refresh: card };
})();
