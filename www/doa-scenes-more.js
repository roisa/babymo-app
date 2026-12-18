/* Baby Mo — Doa Harian illustrated scenes, set 2 (9 du'as added Dec 2026):
   dressing, mirror, wudhu, mosque_in, mosque_out, sneeze, angry, visit_sick, after_rain.
   Same engine, frame and style as doa-scenes.js, registered through doaScenesExtend().
   Frame: x 0…400, y -120…180, Baby Mo's feet at y≈128 on the right. Every scene is drawn
   in its END state; pre() hides what the tap brings in, run() plays it.
   Never draws Allah, prophets or angels; no other people (the patient is a teddy bear).
   Gradient ids start with "ds" (cards re-suffix them). */
(function () {
  "use strict";
  if (!window.doaScenesExtend) return;
  var EN = window.BM_LANG === "en" || (function () { try { return localStorage.getItem("bm_lang") === "en"; } catch (e) { return false; } })();
  function L(a, b) { return EN ? b : a; }

  window.doaScenesExtend(function (K) {
    var lg = K.lg, rg = K.rg, f = K.f, bg = K.bg, band = K.band, shadow = K.shadow, gloss = K.gloss, cloud = K.cloud, star = K.star,
      sparkle = K.sparkle, heart = K.heart, sun = K.sun, tree = K.tree, bush = K.bush, plant = K.plant, rug = K.rug,
      windowFrame = K.windowFrame, floorShine = K.floorShine, bird = K.bird, at = K.at, burst = K.burst, say = K.say,
      pre = K.pre, geo = K.geo, run = K.run, mo = K.mo, SPRING = K.SPRING;

    /* ───────── small drawing kit for this set ───────── */
    function hanger(x, y, col, col2, cls) {
      // a little T-shirt on a hanger, hook at (x, y)
      return '<g class="' + (cls || "sway") + '" style="transform-origin:' + x + "px " + y + 'px"><path d="M' + x + " " + y + "c0-6 6-6 6-1" + '" fill="none" stroke="#8A6A4A" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M' + (x - 16) + " " + (y + 10) + "L" + x + " " + (y + 2) + "L" + (x + 16) + " " + (y + 10) + '" fill="none" stroke="#8A6A4A" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M' + (x - 8) + " " + (y + 6) + "l-14 8 5 9 6-3v26h22v-26l6 3 5-9-14-8q-8 7-16 0z" + '" fill="' + col + '"/>' +
        '<path d="M' + (x - 8) + " " + (y + 6) + "q8 7 16 0" + '" fill="none" stroke="' + col2 + '" stroke-width="2"/>' +
        '<rect x="' + (x - 9) + '" y="' + (y + 14) + '" width="5" height="18" rx="2.5" fill="#fff" opacity=".3"/></g>';
    }
    function dome(cx, by, w, h, fill) {
      // an onion dome sitting on (cx, by), with a crescent finial
      return '<path d="M' + (cx - w / 2) + " " + by + "C" + (cx - w / 2) + " " + (by - h * 0.55) + " " + (cx - w * 0.12) + " " + (by - h * 0.72) + " " + cx + " " + (by - h) +
        "C" + (cx + w * 0.12) + " " + (by - h * 0.72) + " " + (cx + w / 2) + " " + (by - h * 0.55) + " " + (cx + w / 2) + " " + by + 'z" fill="' + fill + '"/>' +
        '<ellipse cx="' + f(cx - w * 0.16) + '" cy="' + f(by - h * 0.45) + '" rx="' + f(w * 0.08) + '" ry="' + f(h * 0.2) + '" fill="#fff" opacity=".35"/>' +
        '<rect x="' + (cx - 1.5) + '" y="' + (by - h - 12) + '" width="3" height="12" fill="#E8B046"/>' +
        '<path d="M' + (cx + 3) + " " + (by - h - 22) + "a7 7 0 1 0 0 11a5.5 5.5 0 1 1 0-11z" + '" fill="#FFD34D"/>';
    }
    function arch(x, y, w, h, fill) { return '<path d="M' + x + " " + (y + h) + "V" + (y + w / 2) + "A" + w / 2 + " " + w / 2 + " 0 0 1 " + (x + w) + " " + (y + w / 2) + "V" + (y + h) + 'z" fill="' + fill + '"/>'; }
    function lantern(x, y, s, cls) {
      return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><g class="' + (cls || "swing") + '"><path d="M0-30v10" stroke="#B9781C" stroke-width="2"/>' +
        '<circle class="glow" cx="0" cy="0" r="26" fill="url(#dsHalo)"/><path d="M-9-20h18l4 8-4 22h-18l-4-22z" fill="url(#dsGold)"/>' +
        '<path d="M-5-14h10l2 5-2 15h-10l-2-15z" fill="#FFF3B0"/><path d="M-6 10h12l-6 7z" fill="#E8B046"/></g></g>';
    }
    function puddle(cx, cy, rx) {
      return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + f(rx * 0.22) + '" fill="#8FC6EE" opacity=".8"/><ellipse cx="' + f(cx - rx * 0.3) + '" cy="' + f(cy - rx * 0.05) + '" rx="' + f(rx * 0.35) + '" ry="' + f(rx * 0.06) + '" fill="#fff" opacity=".6"/>';
    }
    function rainbow(cx, cy, r, cls, d) {
      var cols = ["#FF8A8A", "#FFC266", "#FFE680", "#9BE07F", "#7FD3F7", "#B49BFF"], h = "";
      cols.forEach(function (c, i) { h += '<path d="M' + (cx - r + i * 7) + " " + cy + "A" + (r - i * 7) + " " + (r - i * 7) + " 0 0 1 " + (cx + r - i * 7) + " " + cy + '" fill="none" stroke="' + c + '" stroke-width="7.5"/>'; });
      return '<g class="' + (cls || "") + '"' + (d != null ? ' style="--d:' + d + 's;--t:.9s"' : "") + ' opacity=".9">' + h + "</g>";
    }
    function teddySick(x, y, s) {
      // a teddy bear tucked in bed with an ice pack: the "patient" Mo visits
      return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + lg("dsTedM", ["#E0A36A", "#B9773F"]) +
        '<circle cx="-11" cy="-44" r="6" fill="url(#dsTedM)"/><circle cx="11" cy="-44" r="6" fill="url(#dsTedM)"/><circle cx="-11" cy="-44" r="3" fill="#F6D2A8"/><circle cx="11" cy="-44" r="3" fill="#F6D2A8"/>' +
        '<circle cx="0" cy="-32" r="15" fill="url(#dsTedM)"/><ellipse cx="0" cy="-27" rx="6.5" ry="5" fill="#F6D2A8"/>' +
        '<path d="M-7.5-35q2.5-2 5 0M2.5-35q2.5-2 5 0" fill="none" stroke="#3A2418" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="0" cy="-29" rx="2.2" ry="1.6" fill="#3A2418"/>' +
        '<path d="M-2.4-25q2.4 1.6 4.8 0" fill="none" stroke="#3A2418" stroke-width="1.1" stroke-linecap="round"/>' +
        '<circle cx="-9" cy="-28" r="2.6" fill="#FF8FA3" opacity=".7"/><circle cx="9" cy="-28" r="2.6" fill="#FF8FA3" opacity=".7"/>' +
        '<rect x="-12" y="-49" width="24" height="8" rx="4" fill="#9FD8F5"/><rect x="-9" y="-48" width="8" height="3" rx="1.5" fill="#fff" opacity=".7"/></g>';
    }

    var POSE = {
      "baby-mo-gw-proud": [0.246, 0.033, 0.758, 0.96, 1], "baby-mo-pose-16": [0.273, 0.148, 0.671, 0.906, 1],
      "baby-mo-gw-eid": [0.267, 0.042, 0.735, 0.963, 1], "baby-mo-yes": [0.287, 0.142, 0.775, 0.906, 1],
      "baby-mo-pose-37": [0.244, 0.152, 0.656, 0.906, 1], "baby-mo-gw-calm": [0.242, 0.031, 0.76, 0.96, 1],
      "baby-mo-gw-flowers": [0.244, 0.044, 0.76, 0.963, 1], "baby-mo-yeyy": [0.24, 0.169, 0.742, 0.906, 1]
    };

    var scenes = {
      /* Berpakaian — a bright bedroom: an open wardrobe with little shirts on hangers, a folded
         outfit on the stool; tap: the hangers swing and the new shirt sparkles */
      dressing: {
        pose: "baby-mo-gw-proud", mo: { x: 308, y: 128, h: 198 },
        svg: function () {
          return "<defs>" + lg("dsDrWall", ["#FFF5E8", "#FFE6CC"]) + lg("dsDrFl", ["#F3CFA2", "#E0AA72"]) + lg("dsDrWd", ["#EBB57E", "#C88650"]) +
            lg("dsDrIn", ["#B57E4E", "#8E5A32"]) + lg("dsDrSky", ["#9ED8FF", "#DFF3FF"]) + "</defs>" +
            bg("url(#dsDrWall)") + '<circle cx="110" cy="-30" r="150" fill="#fff" opacity=".35"/>' +
            windowFrame("dsDrWin", 196, -96, 96, 80, 14, '<rect x="196" y="-96" width="96" height="80" fill="url(#dsDrSky)"/>' + sun(270, -70, 12) + cloud(222, -56, 0.45)) +
            band(40, "url(#dsDrFl)") + floorShine(40) + rug(150, 108, 120, 16, "#BFE6FF", "#fff") +
            // the wardrobe
            shadow(96, 52, 80, 7) + '<rect x="20" y="-104" width="152" height="156" rx="12" fill="url(#dsDrWd)"/>' + gloss(20, -104, 152, 156, 10, 0.4) +
            '<rect x="30" y="-94" width="132" height="120" rx="6" fill="url(#dsDrIn)"/><rect x="34" y="-82" width="124" height="4" rx="2" fill="#E8C49A"/>' +
            hanger(56, -80, "#7FD3F7", "#4FA7D8", "sway") + hanger(96, -80, "#FFC266", "#E0963A", "sway") + hanger(136, -80, "#FF9FBE", "#E06A92", "sway") +
            '<rect x="30" y="30" width="132" height="16" rx="4" fill="#D69A62"/><circle cx="96" cy="38" r="3" fill="url(#dsGold)"/>' +
            // stool with a folded outfit + peci
            shadow(214, 92, 28, 5) + '<rect x="190" y="60" width="48" height="10" rx="5" fill="url(#dsDrWd)"/><rect x="196" y="70" width="6" height="22" rx="3" fill="#C88650"/><rect x="226" y="70" width="6" height="22" rx="3" fill="#C88650"/>' +
            '<rect x="196" y="48" width="36" height="13" rx="4" fill="#fff"/><path d="M200 54h28" stroke="#DDE6F0" stroke-width="2"/>' +
            '<path d="M202 48c0-10 24-10 24 0z" fill="#2B2F3A"/><rect x="202" y="45" width="24" height="4" rx="2" fill="#3E4454"/>' +
            at("axpop", 0.55, sparkle(96, -40, 1.1, "twinkle", "#FFF3B0")) + at("axpop", 0.75, sparkle(60, -30, 0.8, "twinkle t2", "#fff")) +
            at("axpop", 0.9, sparkle(140, -34, 0.8, "twinkle t3", "#fff")) + burst(96, -44, 26, "#FFE07A", 0.5) +
            sparkle(250, -110, 0.7, "twinkle", "#FFC94A") + plant(-40, 52, 1, "sway") + plant(440, 52, 1.05, "sway");
        }
      },

      /* Bercermin — a bathroom-sink mirror that shows Mo's smiling face; tap: the mirror shines */
      mirror: {
        pose: "baby-mo-pose-16", mo: { x: 310, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsMrFl", ["#CFE6F7", "#A8CBEA"]) + lg("dsMrGl", ["#F3FBFF", "#C6E6F8"], "d") + lg("dsMrFr", ["#FFD27A", "#E8A93A"]) +
            lg("dsMrSink", ["#FFFFFF", "#DCEAF5"]) +
            '<pattern id="dsMrTile" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#E6F4FF"/><rect x="1.5" y="1.5" width="23" height="23" rx="5" fill="#F2FAFF"/></pattern>' +
            '<clipPath id="dsMrClip"><ellipse cx="118" cy="-46" rx="58" ry="66"/></clipPath></defs>' +
            bg("url(#dsMrTile)") + band(40, "url(#dsMrFl)") + floorShine(40) +
            // the mirror with Mo's reflection (render 1, head and shoulders)
            shadow(118, 26, 60, 6) + '<ellipse cx="118" cy="-46" rx="66" ry="74" fill="url(#dsMrFr)"/>' +
            '<ellipse cx="118" cy="-46" rx="58" ry="66" fill="url(#dsMrGl)"/>' +
            '<g clip-path="url(#dsMrClip)"><image href="baby-mo-poses/baby-mo-pose-16.webp" x="44" y="-104" width="150" height="150" transform="translate(238 0) scale(-1 1)" opacity=".92"/>' +
            '<path d="M70-112l30 0-60 140-30 0z" fill="#fff" opacity=".28"/><path d="M112-112l12 0-60 140-12 0z" fill="#fff" opacity=".22"/></g>' +
            '<g class="axpop" style="--d:.45s"><path class="m-shine" d="M60-112l40 0-60 150-40 0z" fill="#fff" opacity=".55"/></g>' +
            // sink + counter
            shadow(118, 72, 86, 7) + '<rect x="28" y="22" width="180" height="16" rx="6" fill="#B5D6EE"/><path d="M60 38h116l-10 32h-96z" fill="url(#dsMrSink)"/>' +
            '<rect x="112" y="8" width="12" height="18" rx="4" fill="#BFCFDD"/><path d="M112 10h22a4 4 0 0 1 0 8h-6" stroke="#BFCFDD" stroke-width="6" fill="none" stroke-linecap="round"/>' +
            '<rect x="44" y="2" width="16" height="22" rx="5" fill="#FF9FBE"/><rect x="48" y="-4" width="8" height="8" rx="2" fill="#fff"/>' +
            '<rect x="178" y="6" width="10" height="20" rx="3" fill="#7FD3F7"/><rect x="190" y="12" width="8" height="14" rx="3" fill="#FFE07A"/>' +
            at("axpop", 0.6, sparkle(70, -92, 1, "twinkle", "#fff")) + at("axpop", 0.78, sparkle(166, -20, 0.8, "twinkle t2", "#FFF3B0")) +
            at("axpop", 0.95, heart(172, -88, 0.7, "url(#dsPink)", "float")) + plant(250, 40, 0.9, "sway") + plant(-40, 52, 1, "sway") + plant(440, 52, 1.05, "sway");
        },
        fx: function (card) { return card ? "" : say(204, -100, L("Senyum! 😊", "Smile! 😊"), 0.8, 246, -60); }
      },

      /* Sesudah wudhu — a clean wudhu corner: a row of taps, water drops, a towel; tap: water runs,
         sparkles, and Mo lifts a finger for the shahada */
      wudhu: {
        pose: "baby-mo-pose-05", mo: { x: 312, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsWuWall", ["#E9F7F1", "#CBEBDD"]) + lg("dsWuFl", ["#BFDCCB", "#9CC7AF"]) + lg("dsWuSt", ["#FFFFFF", "#D9E8F0"]) +
            lg("dsWuWater", ["#D9F3FF~.95", "#8FD3F5~.9"]) + lg("dsWuTow", ["#9BE0BE", "#4FB98A"]) + "</defs>" +
            bg("url(#dsWuWall)") + '<circle cx="120" cy="-40" r="140" fill="#fff" opacity=".35"/>' +
            // tiled arch niche
            arch(24, -112, 196, 152, "#DDF2E8") + arch(36, -100, 172, 140, "#F4FCF8") +
            '<path d="M36-12h172" stroke="#BFE3D2" stroke-width="2"/><path d="M36-44h172M36-76h172" stroke="#D2EEE1" stroke-width="2"/>' +
            // pipe + three taps
            '<rect x="40" y="-30" width="164" height="7" rx="3.5" fill="#C9D6E0"/>' +
            [70, 122, 174].map(function (x) { return '<rect x="' + (x - 4) + '" y="-30" width="8" height="16" rx="3" fill="#B7C6D3"/><path d="M' + (x - 4) + ' -16h8v6h-8z" fill="#9FB2C2"/><rect x="' + (x - 7) + '" y="-36" width="14" height="5" rx="2.5" fill="#E2E8EE"/>'; }).join("") +
            // water from the middle tap (runs on tap)
            '<g class="axfade" style="--d:.3s;--t:.3s"><rect x="119" y="-10" width="6" height="46" rx="3" fill="url(#dsWuWater)"/></g>' +
            // stone basin + stools
            shadow(122, 62, 96, 7) + '<rect x="32" y="34" width="180" height="22" rx="8" fill="url(#dsWuSt)"/><rect x="40" y="38" width="164" height="8" rx="4" fill="#A6DCF6" opacity=".7"/>' +
            '<rect x="102" y="66" width="40" height="8" rx="4" fill="#C88650"/><rect x="108" y="74" width="5" height="16" fill="#A86A38"/><rect x="131" y="74" width="5" height="16" fill="#A86A38"/>' +
            band(56, "url(#dsWuFl)") + floorShine(56) +
            // towel on a hook
            '<circle cx="246" cy="-64" r="4" fill="#B7C6D3"/><path d="M234-62h24l-2 56h-20z" fill="url(#dsWuTow)"/><path d="M236-20h20" stroke="#fff" stroke-width="3" opacity=".7"/>' +
            // drops + sparkles
            [[96, 4, 0.5], [150, 10, 0.65], [84, 20, 0.8]].map(function (p) { return at("axpop", p[2], '<path d="M' + p[0] + " " + p[1] + 'c0 0-5 6-5 9a5 5 0 0 0 10 0c0-3-5-9-5-9z" fill="#8FD3F5"/>'); }).join("") +
            at("axpop", 1.05, sparkle(122, -60, 1.1, "twinkle", "#FFF3B0")) + at("axpop", 1.2, sparkle(70, -70, 0.7, "twinkle t2", "#fff")) + at("axpop", 1.3, sparkle(176, -66, 0.7, "twinkle t3", "#fff")) +
            plant(-40, 56, 1, "sway") + plant(440, 56, 1.05, "sway");
        }
      },

      /* Masuk masjid — the mosque doorway: arches, a green carpet inside, lanterns; Mo steps in
         with his right foot first; tap: the doorway lights up */
      mosque_in: {
        pose: "baby-mo-gw-eid", mo: { x: 314, y: 128, h: 198 },
        svg: function () {
          return "<defs>" + lg("dsMqSky", ["#8FD0FF", "#CDEBFF@.6", "#F4FBFF"]) + lg("dsMqWall", ["#FFFFFF", "#EEF2F8"]) + lg("dsMqDome", ["#8FEBC0", "#1FA971@.6", "#0E7A4C"], "d") +
            lg("dsMqIn", ["#FFF3C8", "#FFE08A"]) + lg("dsMqCarp", ["#3FB37A", "#1E8A57"]) + lg("dsMqStep", ["#F2E6D6", "#D9C6AE"]) + lg("dsMqGr", ["#A4D489", "#7CBE6A"]) + "</defs>" +
            bg("url(#dsMqSky)") + cloud(320, -96, 0.55) + cloud(-40, -80, 0.6, "drift d2") + bird(260, -70, 0.8, "#5A6A8A") +
            // the mosque front
            shadow(130, 60, 140, 8) + dome(130, -68, 120, 56, "url(#dsMqDome)") +
            '<rect x="8" y="-70" width="244" height="130" rx="6" fill="url(#dsMqWall)"/><rect x="8" y="-74" width="244" height="10" rx="4" fill="#DCE6F0"/>' +
            // minaret
            '<rect x="-34" y="-104" width="28" height="164" rx="6" fill="url(#dsMqWall)"/><rect x="-38" y="-70" width="36" height="7" rx="3" fill="#DCE6F0"/>' + dome(-20, -104, 30, 22, "url(#dsMqDome)") +
            // side arch windows
            arch(26, -46, 30, 50, "#BFE3F7") + arch(204, -46, 30, 50, "#BFE3F7") +
            // the big doorway, lit inside with a green carpet and lanterns
            arch(80, -60, 100, 120, "#E8B046") + arch(86, -54, 88, 114, "url(#dsMqIn)") +
            '<path d="M86 30h88v30H86z" fill="url(#dsMqCarp)"/><path d="M92 40h76M92 50h76" stroke="#7FD9A8" stroke-width="2" stroke-dasharray="6 4"/>' +
            lantern(108, -18, 0.6) + lantern(152, -18, 0.6, "swing k2") +
            '<g class="axfade" style="--d:.5s;--t:.7s"><circle cx="130" cy="0" r="60" fill="url(#dsHalo)"/></g>' +
            '<rect x="70" y="60" width="120" height="10" rx="4" fill="url(#dsMqStep)"/><rect x="60" y="70" width="140" height="10" rx="4" fill="url(#dsMqStep)"/>' +
            band(80, "url(#dsMqGr)") + bush(-60, 86, 1, true) + bush(240, 86, 0.9, true) + bush(460, 86, 1, true) +
            // right footprint first (tap)
            '<g transform="translate(150 98) rotate(-8) scale(1.6)"><g class="axpop" style="--d:.2s" fill="#6FB86A"><path d="M-3.5-6C-2-9.5 4.5-9 5-4.5 5.4-1 3.4 2 3.4 5 3.4 8.5 1.6 10-.4 10S-3.6 8.4-3.4 5.5C-3.2 3-1.2 1-2.4-1.5-3.4-3.4-4.4-4-3.5-6z"/><circle cx="-2.4" cy="-11.4" r="2.1"/><circle cx=".7" cy="-12.6" r="1.5"/><circle cx="3.1" cy="-12" r="1.3"/><circle cx="5" cy="-10.4" r="1.15"/><circle cx="6.2" cy="-8.2" r="1"/></g></g>' +
            at("axpop", 0.8, sparkle(130, -40, 1, "twinkle", "#FFF3B0")) + at("axpop", 0.95, sparkle(96, -30, 0.7, "twinkle t2", "#fff")) + at("axpop", 1.05, sparkle(166, -30, 0.7, "twinkle t3", "#fff"));
        },
        fx: function (card) { return card ? "" : say(236, -96, L("Kaki kanan dulu 🦶", "Right foot first 🦶"), 0.3, 290, -60); }
      },

      /* Keluar masjid — afternoon outside the mosque: sandals on the rack, Mo waves goodbye and
         heads off with his left foot first; tap: the sun beams and birds fly */
      mosque_out: {
        pose: "baby-mo-yes", mo: { x: 312, y: 128, h: 194 },
        svg: function () {
          return "<defs>" + lg("dsMoSky", ["#FFC48A", "#FFE1B8@.55", "#FFF6E6"]) + lg("dsMoWall", ["#FFFFFF", "#F1EEE8"]) + lg("dsMoDome", ["#FFE58A", "#F2B232@.55", "#C98612"], "d") +
            lg("dsMoGr", ["#A4D489", "#7CBE6A"]) + lg("dsMoPath", ["#F2E2C8", "#E0C9A6"]) + lg("dsMoWd", ["#D99B63", "#A8683A"]) + "</defs>" +
            bg("url(#dsMoSky)") + sun(330, -84, 18, true) + cloud(250, -100, 0.5, "drift d2", 1, "#FFEADB") + cloud(-30, -90, 0.6, "drift slow", 1, "#FFEADB") +
            '<g class="axfade" style="--d:.4s;--t:.8s">' + bird(200, -84, 0.9, "#8A4A5A") + bird(224, -96, 0.7, "#8A4A5A", "k2") + "</g>" +
            '<path d="M-800 0Q0-20 120-4Q260-20 400-4Q600-18 1200 0V300H-800Z" fill="#C9D7A0"/>' +
            // the mosque, a little behind
            shadow(100, 40, 110, 7) + dome(100, -60, 100, 48, "url(#dsMoDome)") +
            '<rect x="0" y="-62" width="200" height="102" rx="6" fill="url(#dsMoWall)"/><rect x="0" y="-66" width="200" height="9" rx="4" fill="#E6DED2"/>' +
            '<rect x="-40" y="-100" width="26" height="140" rx="6" fill="url(#dsMoWall)"/>' + dome(-27, -100, 28, 20, "url(#dsMoDome)") +
            arch(18, -40, 28, 46, "#BFE3F7") + arch(154, -40, 28, 46, "#BFE3F7") + arch(68, -46, 64, 86, "#C98612") + arch(73, -41, 54, 81, "#FFEFC2") +
            // sandal rack
            shadow(214, 54, 34, 5) + '<rect x="182" y="22" width="64" height="8" rx="3" fill="url(#dsMoWd)"/><rect x="182" y="42" width="64" height="8" rx="3" fill="url(#dsMoWd)"/>' +
            '<rect x="184" y="22" width="5" height="32" fill="#A8683A"/><rect x="239" y="22" width="5" height="32" fill="#A8683A"/>' +
            '<ellipse cx="198" cy="18" rx="9" ry="4" fill="#5FAF5A"/><ellipse cx="220" cy="18" rx="9" ry="4" fill="#FF8FB0"/><ellipse cx="200" cy="38" rx="9" ry="4" fill="#7FD3F7"/><ellipse cx="226" cy="38" rx="9" ry="4" fill="#FFC266"/>' +
            band(56, "url(#dsMoGr)") + '<path d="M70 56h60l60 80H10z" fill="url(#dsMoPath)"/>' +
            bush(-60, 62, 1, true) + bush(262, 64, 0.85, true) + tree(440, 58, 0.9) +
            // left footprint first (tap)
            '<g transform="translate(116 104) rotate(10) scale(-1.6,1.6)"><g class="axpop" style="--d:.25s" fill="#B9884E"><path d="M-3.5-6C-2-9.5 4.5-9 5-4.5 5.4-1 3.4 2 3.4 5 3.4 8.5 1.6 10-.4 10S-3.6 8.4-3.4 5.5C-3.2 3-1.2 1-2.4-1.5-3.4-3.4-4.4-4-3.5-6z"/><circle cx="-2.4" cy="-11.4" r="2.1"/><circle cx=".7" cy="-12.6" r="1.5"/><circle cx="3.1" cy="-12" r="1.3"/><circle cx="5" cy="-10.4" r="1.15"/><circle cx="6.2" cy="-8.2" r="1"/></g></g>' +
            at("axpop", 0.9, sparkle(130, -80, 0.9, "twinkle", "#FFF3B0")) + at("axpop", 1.05, heart(254, -40, 0.6, "url(#dsPink)", "float"));
        },
        fx: function (card) { return card ? "" : say(230, -100, L("Kaki kiri dulu 🦶", "Left foot first 🦶"), 0.3, 290, -60); }
      },

      /* Bersin — a cosy living room, a fluffy dandelion and a tissue box; tap: "Hatchiii!" puff,
         the dandelion seeds float away, then the reply bubbles */
      sneeze: {
        pose: "baby-mo-pose-37", mo: { x: 312, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsSnWall", ["#F2EEFF", "#E2DAFB"]) + lg("dsSnFl", ["#E9C9A0", "#D2A774"]) + lg("dsSnSofa", ["#8FB8FF", "#5E8DEB"]) +
            lg("dsSnBox", ["#FFD27A", "#F2A93A"]) + lg("dsSnSky", ["#A8DBFF", "#E2F4FF"]) + "</defs>" +
            bg("url(#dsSnWall)") + windowFrame("dsSnWin", 24, -100, 110, 84, 14, '<rect x="24" y="-100" width="110" height="84" fill="url(#dsSnSky)"/>' + cloud(60, -64, 0.5) + tree(110, -16, 0.5)) +
            band(40, "url(#dsSnFl)") + floorShine(40) + rug(170, 110, 130, 16, "#FFD6E2", "#fff") +
            // sofa
            shadow(110, 70, 100, 7) + '<rect x="14" y="-6" width="196" height="48" rx="18" fill="url(#dsSnSofa)"/>' + gloss(14, -6, 196, 48, 16, 0.4) +
            '<rect x="2" y="16" width="40" height="52" rx="16" fill="url(#dsSnSofa)"/><rect x="182" y="16" width="40" height="52" rx="16" fill="url(#dsSnSofa)"/>' +
            '<rect x="34" y="30" width="156" height="34" rx="12" fill="#7AA6F5"/><rect x="40" y="62" width="10" height="10" rx="3" fill="#5A4A8A"/><rect x="174" y="62" width="10" height="10" rx="3" fill="#5A4A8A"/>' +
            heart(150, 22, 0.8, "url(#dsPink)") +
            // side table with a tissue box and a dandelion in a vase
            shadow(244, 92, 26, 5) + '<rect x="222" y="48" width="44" height="8" rx="4" fill="#C88650"/><rect x="240" y="56" width="8" height="36" fill="#A86A38"/>' +
            '<rect x="224" y="30" width="30" height="18" rx="4" fill="url(#dsSnBox)"/><path d="M232 30q7-14 14 0" fill="#fff" stroke="#E6ECF5" stroke-width="1.5"/>' +
            // the "hatchiii" puff + floating seeds (tap)
            burst(252, -30, 24, "#9B8CF2", 0.35) +
            '<g class="axpop" style="--d:.4s"><circle cx="262" cy="-34" r="10" fill="#fff" opacity=".85"/><circle cx="248" cy="-28" r="7" fill="#fff" opacity=".8"/><circle cx="274" cy="-24" r="6" fill="#fff" opacity=".75"/></g>' +
            [[220, -70, 0.6], [200, -86, 0.75], [182, -60, 0.9]].map(function (p) { return at("axpop", p[2], '<g class="float"><path d="M' + p[0] + " " + p[1] + "v10" + '" stroke="#CFC6F7" stroke-width="1.5"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="2 2"/></g>'); }).join("") +
            plant(-40, 52, 1, "sway") + plant(440, 52, 1.05, "sway");
        },
        fx: function (card) { return card ? "" : say(206, -104, "Alhamdulillah!", 0.85, 280, -70); }
      },

      /* Ketika marah — a block tower got knocked over; a little storm cloud over Mo melts into
         sunshine when he says the words and takes a calm breath; tap: cloud fades, sun + hearts */
      angry: {
        pose: "baby-mo-gw-calm", mo: { x: 312, y: 128, h: 198 },
        svg: function () {
          return "<defs>" + lg("dsAnWall", ["#FFF2E6", "#FFE2CC"]) + lg("dsAnFl", ["#F0CFA6", "#DDAD78"]) + lg("dsAnStorm", ["#9AA3B8", "#6E7890"]) + "</defs>" +
            bg("url(#dsAnWall)") + '<circle cx="140" cy="-30" r="150" fill="#fff" opacity=".35"/>' +
            // shelf with books
            '<rect x="30" y="-76" width="130" height="8" rx="4" fill="#C88650"/>' +
            [["#FF8FB0", 38], ["#7FD3F7", 52], ["#FFC266", 66], ["#9BE07F", 80]].map(function (b) { return '<rect x="' + b[1] + '" y="-104" width="12" height="28" rx="2" fill="' + b[0] + '"/>'; }).join("") +
            plant(132, -76, 0.6, "sway") +
            band(40, "url(#dsAnFl)") + floorShine(40) + rug(150, 108, 130, 16, "#C9E9FF", "#fff") +
            // the fallen blocks
            [[70, 74, "#FF8A8A", -12], [100, 82, "#FFC266", 18], [132, 70, "#7FD3F7", -24], [160, 86, "#9BE07F", 8], [118, 96, "#B49BFF", 30], [190, 92, "#FF9FBE", -6]].map(function (b) {
              return '<g transform="translate(' + b[0] + " " + b[1] + ") rotate(" + b[3] + ')">' + shadow(0, 14, 16, 3) + '<rect x="-14" y="-14" width="28" height="28" rx="5" fill="' + b[2] + '"/><rect x="-10" y="-11" width="20" height="8" rx="3" fill="#fff" opacity=".35"/></g>';
            }).join("") +
            // storm cloud (goes away on tap) → sunshine
            '<g class="axout" opacity="0" style="--d:.5s;--t:.7s">' + cloud(250, -78, 0.75, "float", 1, "url(#dsAnStorm)") +
            '<path d="M244-58l-6 12h7l-5 12 12-16h-7l5-8z" fill="#FFD34D"/></g>' +
            '<g class="axpop" style="--d:1s">' + sun(250, -80, 16, true) + "</g>" +
            at("axpop", 1.2, heart(212, -46, 0.7, "url(#dsPink)", "float")) + at("axpop", 1.35, heart(206, -20, 0.5, "#FFB0C4", "float")) +
            sparkle(40, -40, 0.7, "twinkle", "#FFC94A") + plant(-40, 52, 1, "sway") + plant(440, 52, 1.05, "sway");
        },
        fx: function (card) { return card ? "" : say(170, -104, L("Tarik napas… 🌬️", "Deep breath… 🌬️"), 0.2, 270, -60); }
      },

      /* Menjenguk orang sakit — Mo visits a poorly teddy tucked in bed (with an ice pack and
         medicine), bringing flowers; tap: get-well hearts and sparkles */
      visit_sick: {
        pose: "baby-mo-gw-flowers", mo: { x: 314, y: 128, h: 198 },
        svg: function () {
          return "<defs>" + lg("dsVsWall", ["#EEF7FF", "#D8EBFA"]) + lg("dsVsFl", ["#E9D2B4", "#D2B48C"]) + lg("dsVsQuilt", ["#FFC2D4", "#FF94B4"]) +
            lg("dsVsWd", ["#E9AE78", "#C27E46"]) + lg("dsVsSky", ["#9ED8FF", "#E4F5FF"]) + "</defs>" +
            bg("url(#dsVsWall)") + windowFrame("dsVsWin", 150, -102, 90, 76, 14, '<rect x="150" y="-102" width="90" height="76" fill="url(#dsVsSky)"/>' + sun(214, -78, 11, true) + cloud(176, -56, 0.42)) +
            band(40, "url(#dsVsFl)") + floorShine(40) +
            // bed with the teddy patient
            '<g transform="translate(46 0)">' + shadow(80, 84, 110, 8) + '<rect x="-30" y="-30" width="22" height="112" rx="10" fill="url(#dsVsWd)"/>' +
            '<rect x="-24" y="30" width="196" height="44" rx="12" fill="url(#dsVsWd)"/><rect x="-24" y="16" width="196" height="26" rx="13" fill="url(#dsWhite)"/>' +
            '<rect x="-14" y="-4" width="58" height="30" rx="15" fill="url(#dsWhite)"/>' + teddySick(22, 26, 1.3) +
            '<path d="M8 20c30-10 120-8 164 0v40c-16 6-140 6-164 0z" fill="url(#dsVsQuilt)"/><path d="M8 20c30-10 120-8 164 0v8c-30-6-140-4-164 4z" fill="#fff" opacity=".35"/>' +
            '<path d="M8 44c30 6 120 6 164 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" opacity=".7"/></g>' +
            // bedside table: medicine + glass of water
            '<g transform="translate(36 0)">' + shadow(206, 92, 24, 5) + '<rect x="184" y="44" width="44" height="48" rx="8" fill="url(#dsVsWd)"/>' + gloss(184, 44, 44, 48, 6, 0.4) +
            '<rect x="192" y="28" width="12" height="16" rx="3" fill="#FF8A8A"/><rect x="193" y="24" width="10" height="6" rx="2" fill="#fff"/>' +
            '<path d="M210 24h12l-2 20h-8z" fill="url(#dsGlass)" opacity=".9"/><rect x="211" y="32" width="10" height="11" fill="#9ED8F5" opacity=".7"/></g>' +
            at("axpop", 0.4, heart(70, -40, 0.9, "url(#dsPink)", "float")) + at("axpop", 0.6, heart(110, -60, 0.65, "#FFB0C4", "float2")) +
            at("axpop", 0.8, sparkle(40, -62, 0.9, "twinkle", "#FFF3B0")) + at("axpop", 0.95, sparkle(140, -30, 0.7, "twinkle t2", "#fff")) +
            plant(440, 52, 1.05, "sway");
        },
        fx: function (card) { return card ? "" : say(160, -104, L("Cepat sembuh ya! 💗", "Get well soon! 💗"), 0.5, 270, -60); }
      },

      /* Sesudah hujan — the rain has just stopped: clouds part, a rainbow, puddles, wet flowers;
         tap: the last cloud slides away, the rainbow appears and Mo jumps */
      after_rain: {
        pose: "baby-mo-yeyy", mo: { x: 312, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsArSky", ["#8EC8F2", "#C8E6FA@.6", "#EEF8FF"]) + lg("dsArHill", ["#9FD98A", "#6FBE68"]) + lg("dsArGr", ["#9ED486", "#76BC66"]) + "</defs>" +
            bg("url(#dsArSky)") + sun(60, -80, 20, true) +
            rainbow(170, 20, 150, "axfade", 0.55) +
            cloud(300, -96, 0.7, "drift") + cloud(-20, -60, 0.6, "drift slow") +
            '<g class="axout" opacity="0" style="--d:.1s;--t:.7s"><g>' + cloud(150, -70, 0.9, "", 1, "#B8C4D6") + "</g></g>" +
            '<path d="M-800 20Q-60-6 60 14Q200-14 300 10Q420-10 1200 14V300H-800Z" fill="url(#dsArHill)"/>' + tree(10, 24, 0.8) + tree(250, 22, 0.7) +
            band(60, "url(#dsArGr)") + puddle(110, 92, 46) + puddle(212, 112, 30) + puddle(30, 120, 24) +
            bush(-50, 66, 1, true) + bush(170, 66, 0.8, true) + bush(460, 66, 1, true) +
            // drops on the flowers + a little frog by the puddle
            [[160, 46], [182, 50], [-60, 46]].map(function (p) { return '<path d="M' + p[0] + " " + p[1] + 'c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6z" fill="#BFE6FF"/>'; }).join("") +
            '<g transform="translate(70 88)">' + shadow(0, 6, 14, 3) + '<ellipse cx="0" cy="0" rx="13" ry="9" fill="#6FCF6A"/><circle cx="-6" cy="-8" r="5" fill="#6FCF6A"/><circle cx="6" cy="-8" r="5" fill="#6FCF6A"/>' +
            '<circle cx="-6" cy="-8" r="2.4" fill="#fff"/><circle cx="6" cy="-8" r="2.4" fill="#fff"/><circle cx="-6" cy="-8" r="1.2" fill="#223"/><circle cx="6" cy="-8" r="1.2" fill="#223"/><path d="M-5 0q5 4 10 0" fill="none" stroke="#2F7A2E" stroke-width="1.5" stroke-linecap="round"/></g>' +
            at("axpop", 1.0, sparkle(110, -40, 1, "twinkle", "#fff")) + at("axpop", 1.15, sparkle(230, -60, 0.8, "twinkle t2", "#FFF3B0")) +
            bird(300, -60, 0.8, "#5A6A8A");
        }
      }
    };

    var css = [
      // dressing: hangers swing harder, then settle
      run(".scene-bg [class~=sway]", ""),
      mo("dressing", "animation:dmHop .55s " + SPRING + " .55s both"),
      // mirror: shine sweeps
      geo(".m-shine", "transform-box:fill-box"), run(".m-shine", "animation:dmShine .9s ease-out .4s both"),
      "@keyframes dmShine{from{transform:translateX(-60px);opacity:0}40%{opacity:.7}to{transform:translateX(150px);opacity:0}}",
      mo("mirror", "animation:dmHop .55s " + SPRING + " .9s both"),
      mo("wudhu", "animation:dmHop .55s " + SPRING + " 1.1s both"),
      mo("mosque_in", "animation:dmStep .8s ease-in-out .15s both"),
      mo("mosque_out", "animation:dmWave .9s ease-in-out .2s both"),
      mo("sneeze", "animation:dmAchoo .55s ease .2s both"),
      mo("angry", "animation:dmBreath 1.4s ease-in-out .1s both"),
      mo("visit_sick", "animation:dmStep .8s ease-in-out .2s both"),
      mo("after_rain", "animation:dmHop .6s " + SPRING + " .8s both"),
      "@keyframes dmHop{0%{transform:none}35%{transform:translateY(-16px) scale(1.02,.98)}70%{transform:translateY(0) scale(1.04,.96)}100%{transform:none}}",
      "@keyframes dmStep{0%{transform:none}50%{transform:translateX(-10px) rotate(-2deg)}100%{transform:none}}",
      "@keyframes dmWave{0%,100%{transform:none}25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}",
      "@keyframes dmAchoo{0%{transform:none}30%{transform:rotate(4deg) scale(1.02)}55%{transform:rotate(-7deg) translateX(-6px)}100%{transform:none}}",
      "@keyframes dmBreath{0%,100%{transform:none}45%{transform:scale(1.035,1.05)}}"
    ].filter(function (x) { return x && x.indexOf("{}") < 0; }).join("\n");

    return {
      scenes: scenes, pose: POSE, css: css,
      sounds: {
        dressing: function (T) { T.whoosh(0.05, 0.4, 600, 1800, 0.08); T.creak(0.1, 0.4); T.sparkle(0.6); },
        mirror: function (T) { T.whoosh(0.4, 0.5, 1800, 5200, 0.07); T.sparkle(0.6); T.chime(0.95, 1047, 0.8, 0.05); },
        wudhu: function (T) { T.click(0.1); for (var k = 0; k < 14; k++) T.noise(0.3 + k * 0.05, 0.06, { f: 1800 + Math.random() * 1600, q: 2, vol: 0.05 }); T.drip(0.6); T.drip(0.85); T.sparkle(1.1); },
        mosque_in: function (T) { T.step(0.2); T.step(0.55); [523, 659, 784].forEach(function (fr, k) { T.chime(0.7 + k * 0.14, fr, 1.0, 0.06); }); },
        mosque_out: function (T) { T.step(0.25); T.step(0.6); T.tone(0.8, 2600, 0.08, { f2: 3400, vol: 0.05 }); T.tone(0.92, 2900, 0.1, { f2: 3700, vol: 0.05 }); T.chime(1.1, 784, 0.8, 0.05); },
        sneeze: function (T) { T.tone(0.05, 420, 0.25, { f2: 700, vol: 0.05 }); T.noise(0.33, 0.22, { f: 3000, f2: 900, q: 0.8, vol: 0.22 }); T.pop(0.6); T.pop(0.75, 1.2); T.chime(0.95, 784, 0.7, 0.05); },
        angry: function (T) { T.tone(0.05, 110, 0.4, { type: "sawtooth", lp: 300, vol: 0.06 }); T.whoosh(0.3, 0.9, 900, 300, 0.07); [523, 659, 784, 1047].forEach(function (fr, k) { T.chime(1.0 + k * 0.1, fr, 0.9, 0.05); }); },
        visit_sick: function (T) { T.tone(0, 300, 0.25, { f2: 520, vol: 0.07 }); T.pop(0.45); T.pop(0.65, 1.2); T.sparkle(0.85); },
        after_rain: function (T) { T.whoosh(0.1, 0.6, 1200, 400, 0.06); [523, 587, 659, 784, 880, 1047].forEach(function (fr, k) { T.chime(0.55 + k * 0.08, fr, 0.8, 0.04); }); }
      },
      thumb: {
        dressing: [0, -112, 240, 220], mirror: [30, -116, 220, 210], wudhu: [10, -110, 240, 220], mosque_in: [10, -120, 250, 230],
        mosque_out: [-10, -110, 250, 230], sneeze: [100, -104, 240, 220], angry: [30, -100, 270, 230], visit_sick: [20, -80, 250, 220],
        after_rain: [20, -110, 260, 240]
      },
      actMs: { dressing: 1600, mirror: 1700, wudhu: 1700, mosque_in: 1600, mosque_out: 1600, sneeze: 1600, angry: 1900, visit_sick: 1600, after_rain: 1700 }
    };
  });
})();
