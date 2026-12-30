/* Baby Mo — little sounds for the picture books (Web Audio, no sound files).
   BMBookSnd.fx(word)   a sound for a tapped sound word (Kukuruyuk!, Byur!, Plok!, Meong, Wusss!, Hap!, Prrr…);
                        returns its length in ms (0 if the word has no sound), so the word can be said after it.
   BMBookSnd.amb(kind)  a quiet place sound under the reading: "birds" (outdoors by day), "night" (crickets), or
                        null to stop. It plays only while a book's reading voice is on, and pauses when the screen
                        rests (bm:rest, see bm-nav.js) so an idle iPad stays cool. */
(function () {
  "use strict";
  var W = window, ac = null, out = null, noiseBuf = null, ambKind = null, ambT = 0, resting = false;
  function muted() { try { return localStorage.getItem("bm_muted") === "1" || localStorage.getItem("babymo_muted") === "1"; } catch (e) { return false; } }
  function ctx() {
    if (!ac) { var A = W.AudioContext || W.webkitAudioContext; if (!A) return null; ac = new A(); out = ac.createGain(); out.gain.value = 1; out.connect(ac.destination); }
    if (ac.state === "suspended") { try { ac.resume(); } catch (e) {} }
    return ac;
  }
  function noise() {
    if (noiseBuf) return noiseBuf;
    var n = ac.sampleRate * 1.5, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (noiseBuf = b);
  }
  // one tone: frequency path [[time, Hz]…], volume, wave, vibrato
  function tone(t0, path, dur, vol, wave, vib, dest) {
    var o = ac.createOscillator(), g = ac.createGain(); o.type = wave || "sine";
    o.frequency.setValueAtTime(path[0][1], t0 + path[0][0]);
    for (var i = 1; i < path.length; i++) o.frequency.linearRampToValueAtTime(path[i][1], t0 + path[i][0]);
    if (vib) { var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + .05); }
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.03, dur / 4)); g.gain.setValueAtTime(vol, t0 + dur * .7); g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g); g.connect(dest || out); o.start(t0); o.stop(t0 + dur + .05);
  }
  // filtered noise: type/frequency path, volume envelope [[time, vol]…]
  function hiss(t0, ftype, fpath, q, env, dest) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise(); s.loop = true;
    f.type = ftype; f.Q.value = q || 1; f.frequency.setValueAtTime(fpath[0][1], t0 + fpath[0][0]);
    for (var i = 1; i < fpath.length; i++) f.frequency.exponentialRampToValueAtTime(fpath[i][1], t0 + fpath[i][0]);
    g.gain.setValueAtTime(0, t0); env.forEach(function (e) { g.gain.linearRampToValueAtTime(e[1], t0 + e[0]); });
    s.connect(f); f.connect(g); g.connect(dest || out); var end = env[env.length - 1][0]; s.start(t0); s.stop(t0 + end + .05);
  }

  var FX = {
    rooster: function (t) {   // cock-a-doodle-doo
      tone(t, [[0, 520], [.12, 640]], .16, .07, "sawtooth", [7, 10]);
      tone(t + .2, [[0, 600], [.1, 700]], .14, .07, "sawtooth", [7, 10]);
      tone(t + .38, [[0, 640], [.12, 760]], .16, .07, "sawtooth", [7, 12]);
      tone(t + .6, [[0, 760], [.25, 820], [.7, 560]], .75, .075, "sawtooth", [6, 16]);
      return 1400;
    },
    splash: function (t) {
      hiss(t, "lowpass", [[0, 3200], [.5, 500]], .8, [[.02, .32], [.18, .14], [.55, 0]]);
      [0.08, .16, .27, .36].forEach(function (d, i) { tone(t + d, [[0, 900 + i * 260], [.06, 1500 + i * 300]], .07, .05, "sine"); });
      return 700;
    },
    bounce: function (t) {    // duk! duk!
      [0, .32].forEach(function (d, i) { tone(t + d, [[0, 190 - i * 20], [.12, 70]], .16, .3, "sine"); hiss(t + d, "bandpass", [[0, 1800]], 2, [[.005, .08], [.05, 0]]); });
      return 650;
    },
    hit: function (t) {       // plok!
      hiss(t, "bandpass", [[0, 2400], [.06, 1200]], 3, [[.004, .5], [.07, 0]]);
      tone(t, [[0, 700], [.06, 420]], .08, .12, "triangle");
      return 350;
    },
    wind: function (t) {      // wusss!
      hiss(t, "bandpass", [[0, 350], [.5, 1400], [1.1, 500]], 1.4, [[.25, .22], [.7, .2], [1.15, 0]]);
      return 1200;
    },
    meow: function (t) {
      var f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 1.2; f.connect(out);
      tone(t, [[0, 480], [.18, 760], [.6, 420]], .62, .22, "sawtooth", [5, 8], f);
      return 700;
    },
    purr: function (t) {
      var lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), s = ac.createBufferSource(), f = ac.createBiquadFilter();
      s.buffer = noise(); s.loop = true; f.type = "lowpass"; f.frequency.value = 260; g.gain.value = 0;
      lfo.frequency.value = 24; lg.gain.value = .16; lfo.connect(lg); lg.connect(g.gain);
      s.connect(f); f.connect(g); g.connect(out); s.start(t); lfo.start(t); s.stop(t + 1.3); lfo.stop(t + 1.3);
      return 1300;
    },
    chomp: function (t) {     // hap! nyam
      [0, .2].forEach(function (d) { hiss(t + d, "bandpass", [[0, 900]], 1.5, [[.01, .25], [.09, 0]]); tone(t + d, [[0, 220], [.08, 160]], .09, .1, "triangle"); });
      return 450;
    },
    hooray: function (t) {    // hore! a little chime up
      [523, 659, 784, 1047].forEach(function (f, i) { tone(t + i * .09, [[0, f]], .35, .07, "triangle"); });
      return 650;
    }
  };
  // the sound words used in the books (both languages), shared with words() in bm-book.js
  var WORD = { kukuruyuk: "rooster", "cock-a-doodle-doo": "rooster", byur: "splash", splash: "splash", duk: "bounce", bonk: "bounce",
    plok: "hit", thwack: "hit", wusss: "wind", whoosh: "wind", meong: "meow", meow: "meow", prrr: "purr", purrr: "purr",
    hap: "chomp", yum: "chomp", nyam: "chomp", hore: "hooray", hooray: "hooray" };

  function fx(word) {
    var k = WORD[String(word || "").toLowerCase().replace(/[^\p{L}-]/gu, "")]; if (!k || muted() || !ctx()) return 0;
    try { return FX[k](ac.currentTime + .02); } catch (e) { return 0; }
  }

  /* place sounds: a few soft events every few seconds, scheduled one at a time (nothing runs between them) */
  var AMB = {
    birds: function (t) {
      var n = 2 + Math.floor(Math.random() * 3), f = 2600 + Math.random() * 1400;
      for (var i = 0; i < n; i++) tone(t + i * .13, [[0, f], [.07, f * (1.25 + Math.random() * .2)]], .09, .018, "sine");
      return 2600 + Math.random() * 3800;
    },
    night: function (t) {   // crickets: a short train of chirps
      for (var j = 0; j < 3; j++) for (var i = 0; i < 4; i++) tone(t + j * .28 + i * .035, [[0, 4400]], .025, .006, "square");
      return 1400 + Math.random() * 1600;
    }
  };
  function loop() {
    clearTimeout(ambT); ambT = 0;
    if (!ambKind || resting || muted() || D.hidden) return;
    if (!ctx()) return;
    var next = 3000; try { next = AMB[ambKind](ac.currentTime + .05); } catch (e) {}
    ambT = setTimeout(loop, next);
  }
  var D = document;
  function amb(kind) {
    kind = AMB[kind] ? kind : null; if (kind === ambKind) return;
    ambKind = kind; clearTimeout(ambT); ambT = 0;
    if (kind) ambT = setTimeout(loop, 700);
  }
  W.addEventListener("bm:rest", function () { resting = true; clearTimeout(ambT); ambT = 0; });
  W.addEventListener("bm:wake", function () { resting = false; if (ambKind && !ambT) ambT = setTimeout(loop, 400); });
  D.addEventListener("visibilitychange", function () { if (!D.hidden && ambKind && !ambT) ambT = setTimeout(loop, 400); });

  W.BMBookSnd = { fx: fx, amb: amb, words: Object.keys(WORD) };
})();
