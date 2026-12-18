/* Baby Mo — Doa Harian illustrated scenes, set 2 (9 du'as added Dec 2026):
   dressing, mirror, wudhu, mosque_in, mosque_out, sneeze, angry, visit_sick, after_rain;
   set 3: morning_dhikr, salam, thanks, mashaallah, after_adhan, good_news, istighfar, afraid, rabbana.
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
      sparkle = K.sparkle, heart = K.heart, sun = K.sun, tree = K.tree, bush = K.bush, plant = K.plant, rug = K.rug, bunting = K.bunting,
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
      "baby-mo-gw-flowers": [0.244, 0.044, 0.76, 0.963, 1], "baby-mo-yeyy": [0.24, 0.169, 0.742, 0.906, 1],
      "baby-mo-gw-hope": [0.252, 0.073, 0.752, 0.963, 1], "baby-mo-pose-26": [0.29, 0.15, 0.681, 0.908, 1],
      "baby-mo-pose-40": [0.298, 0.25, 0.685, 0.906, 1], "baby-mo-pose-28": [0.304, 0.179, 0.69, 0.906, 1],
      "baby-mo-gw-trust": [0.25, 0.04, 0.752, 0.963, 1]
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
      ,

      /* ── set 3 ── */
      /* Dzikir pagi — a big sunrise over the hills seen from the porch; tap: the sun rises, the sky warms */
      morning_dhikr: {
        pose: "baby-mo-gw-hope", mo: { x: 310, y: 128, h: 198 },
        svg: function () {
          return "<defs>" + lg("dsMdSky", ["#8FB8F2", "#FFC3A0@.55", "#FFE9C0"]) + lg("dsMdHill", ["#A9DE8F", "#6CC06A"]) + lg("dsMdHill2", ["#C7E9A6", "#94D17E"]) +
            lg("dsMdPorch", ["#E9C29A", "#CF9C6A"]) + "</defs>" +
            bg("url(#dsMdSky)") +
            '<g class="axpop" style="--d:.2s">' + sun(150, -40, 26, true) + "</g>" +
            '<rect class="axout" opacity="0" style="--d:.3s;--t:1.2s" x="-800" y="-900" width="2000" height="1500" fill="#3A3F86" fill-opacity=".35"/>' +
            cloud(60, -88, 0.55, "drift") + cloud(270, -100, 0.5, "drift d2") + bird(210, -74, 0.9, "#7A5A6A") + bird(236, -84, 0.7, "#7A5A6A", "k2") +
            '<path d="M-800 0Q-100-30 60-6Q160-34 260-4Q360-24 1200 0V300H-800Z" fill="url(#dsMdHill2)"/>' +
            '<path d="M-800 26Q0 4 120 20Q240 0 400 22Q700 6 1200 24V300H-800Z" fill="url(#dsMdHill)"/>' +
            tree(30, 24, 0.7) + tree(240, 20, 0.6) + bush(120, 30, 0.7, true) +
            band(52, "url(#dsMdPorch)") + floorShine(52) + '<rect x="-800" y="44" width="2000" height="8" fill="#B9844E"/>' +
            [20, 70, 120, 170, 220].map(function (x) { return '<rect x="' + x + '" y="10" width="7" height="36" rx="3" fill="#FFF3E2"/>'; }).join("") + '<rect x="-800" y="8" width="2000" height="6" rx="3" fill="#FFF3E2"/>' +
            plant(-40, 60, 1, "sway") + plant(440, 60, 1.05, "sway") +
            at("axpop", 1.0, sparkle(110, -70, 0.9, "twinkle", "#FFF3B0")) + at("axpop", 1.15, sparkle(196, -56, 0.7, "twinkle t2", "#fff")) + burst(150, -40, 40, "#FFE07A", 0.9);
        }
      },

      /* Salam — the school gate in the morning sun; tap: Mo waves and says salam, hearts float */
      salam: {
        pose: "baby-mo-pose-15", flip: true, mo: { x: 312, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsSlSky", ["#8FD3FF", "#D8F0FF"]) + lg("dsSlWall", ["#FFF3D6", "#F5DDAA"]) + lg("dsSlRoof", ["#7FCB8F", "#3E9B5A"]) +
            lg("dsSlGr", ["#A4D489", "#7CBE6A"]) + lg("dsSlPath", ["#F2E2C8", "#E0C9A6"]) + "</defs>" +
            bg("url(#dsSlSky)") + sun(360, -94, 16, true) + cloud(80, -96, 0.5, "drift") + cloud(230, -90, 0.45, "drift d2") +
            // school building
            shadow(120, 40, 140, 8) + '<rect x="0" y="-64" width="240" height="104" rx="6" fill="url(#dsSlWall)"/>' +
            '<path d="M-14-58L120-108L254-58Z" fill="url(#dsSlRoof)" stroke="url(#dsSlRoof)" stroke-width="8" stroke-linejoin="round"/>' +
            [18, 70, 150, 202].map(function (x) { return '<rect x="' + x + '" y="-40" width="34" height="30" rx="5" fill="#BFE6FF" stroke="#fff" stroke-width="3"/>'; }).join("") +
            '<rect x="100" y="-36" width="40" height="76" rx="5" fill="#C98A52"/><circle cx="132" cy="4" r="3" fill="url(#dsGold)"/>' +
            '<rect x="60" y="-100" width="120" height="20" rx="6" fill="#fff"/><text x="120" y="-85" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="12" fill="#3E9B5A">' + L("SEKOLAH", "SCHOOL") + "</text>" +
            // fence + gate
            band(40, "url(#dsSlGr)") + '<path d="M90 40h60l40 100H50z" fill="url(#dsSlPath)"/>' +
            [-40, -20, 0, 20, 40, 60, 160, 180, 200, 220, 240, 260].map(function (x) { return '<rect x="' + x + '" y="20" width="8" height="34" rx="3" fill="#fff"/>'; }).join("") +
            '<rect x="-60" y="30" width="148" height="6" rx="3" fill="#fff"/><rect x="152" y="30" width="130" height="6" rx="3" fill="#fff"/>' +
            bush(-60, 62, 0.9, true) + bush(250, 62, 0.8, true) + bush(460, 62, 1, true) +
            at("axpop", 0.8, heart(230, -60, 0.8, "url(#dsPink)", "float")) + at("axpop", 0.95, heart(208, -40, 0.55, "#FFB0C4", "float2"));
        },
        fx: function (card) { return card ? "" : say(206, -102, "Assalamu'alaikum!", 0.3, 286, -70); }
      },

      /* Berterima kasih — a friend's gift on the table (a wrapped box and cookies); tap: the bow pops,
         hearts, "Jazakallahu khairan!" */
      thanks: {
        pose: "baby-mo-thank-you", mo: { x: 312, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsThWall", ["#FFF0F4", "#FFDCE6"]) + lg("dsThFl", ["#F0CFA6", "#DDAD78"]) + lg("dsThTab", ["#9ED8F5", "#5AB0DE"]) +
            lg("dsThBox", ["#9BE07F", "#4FB05A"]) + lg("dsThSky", ["#A8DBFF", "#E2F4FF"]) + "</defs>" +
            bg("url(#dsThWall)") + windowFrame("dsThWin", 40, -102, 100, 80, 14, '<rect x="40" y="-102" width="100" height="80" fill="url(#dsThSky)"/>' + cloud(80, -64, 0.5) + sun(120, -82, 10)) +
            bunting(160, 400, -112, ["#FF8FB0", "#FFD25A", "#7FD3F7", "#9BE07F"]) +
            band(40, "url(#dsThFl)") + floorShine(40) + rug(150, 110, 130, 16, "#FFE29A", "#fff") +
            // table
            shadow(130, 92, 100, 7) + '<rect x="40" y="20" width="180" height="12" rx="6" fill="url(#dsThTab)"/><rect x="54" y="32" width="8" height="60" rx="3" fill="#4A9CCB"/><rect x="198" y="32" width="8" height="60" rx="3" fill="#4A9CCB"/>' +
            // gift box
            '<rect x="70" y="-18" width="58" height="38" rx="5" fill="url(#dsThBox)"/><rect x="94" y="-18" width="10" height="38" fill="#FFD34D"/>' +
            '<rect x="66" y="-26" width="66" height="12" rx="4" fill="#7CCB66"/><rect x="94" y="-26" width="10" height="12" fill="#FFC23D"/>' +
            '<g class="axpop" style="--d:.3s"><path d="M99-26c-10-14-24-8-16 0zM99-26c10-14 24-8 16 0z" fill="#FF8FB0"/><circle cx="99" cy="-26" r="4" fill="#FF6B95"/></g>' +
            // cookies
            '<ellipse cx="174" cy="16" rx="30" ry="6" fill="#fff"/>' + [[160, 8], [176, 6], [190, 9], [168, 0], [184, 0]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#E7A45A"/><circle cx="' + (p[0] - 2) + '" cy="' + (p[1] - 1) + '" r="1.4" fill="#6A3A1A"/><circle cx="' + (p[0] + 2) + '" cy="' + (p[1] + 2) + '" r="1.2" fill="#6A3A1A"/>'; }).join("") +
            burst(99, -30, 22, "#FF8FB0", 0.35) +
            at("axpop", 0.7, heart(140, -60, 0.8, "url(#dsPink)", "float")) + at("axpop", 0.85, heart(60, -40, 0.6, "#FFB0C4", "float2")) +
            plant(-40, 52, 1, "sway") + plant(440, 52, 1.05, "sway");
        },
        fx: function (card) { return card ? "" : say(210, -100, "Jazakallahu khairan!", 0.6, 288, -70); }
      },

      /* Masya Allah — a tall, colourful block tower and a big flower in the garden; tap: sparkles, "MasyaAllah!" */
      mashaallah: {
        pose: "baby-mo-wow", mo: { x: 312, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsMaSky", ["#9FD6FF", "#E8F6FF"]) + lg("dsMaGr", ["#A4D489", "#7CBE6A"]) + lg("dsMaStem", ["#6FC06A", "#3E9B4A"]) + "</defs>" +
            bg("url(#dsMaSky)") + sun(40, -88, 18, true) + cloud(160, -96, 0.5, "drift") + cloud(300, -84, 0.5, "drift d2") +
            '<path d="M-800 20Q0-6 120 12Q260-8 400 12Q700 0 1200 16V300H-800Z" fill="#C3E5A2"/>' + tree(-20, 30, 0.8) + tree(450, 26, 0.8) +
            band(50, "url(#dsMaGr)") +
            // a giant sunflower
            '<path d="M80 60C80 20 84-20 80-50" stroke="url(#dsMaStem)" stroke-width="7" fill="none"/><path d="M80 20c-20-6-28-20-26-26 10 2 22 10 26 26zM82 0c20-6 28-20 26-26-10 2-22 10-26 26z" fill="#6FC06A"/>' +
            (function () { var h = ""; for (var i = 0; i < 14; i++) { var a = i * Math.PI / 7; h += '<ellipse cx="' + f(80 + Math.cos(a) * 24) + '" cy="' + f(-62 + Math.sin(a) * 24) + '" rx="12" ry="6" transform="rotate(' + f(a * 180 / Math.PI) + " " + f(80 + Math.cos(a) * 24) + " " + f(-62 + Math.sin(a) * 24) + ')" fill="#FFD34D"/>'; } return h; })() +
            '<circle cx="80" cy="-62" r="17" fill="#8A5A2A"/><circle cx="74" cy="-68" r="4" fill="#B07A44" opacity=".7"/>' +
            // block tower
            [[160, 44, "#FF8A8A"], [160, 18, "#FFC266"], [160, -8, "#7FD3F7"], [160, -34, "#9BE07F"], [160, -60, "#B49BFF"]].map(function (b, i) {
              return '<rect x="' + (b[0] - 14 + (i % 2 ? 3 : -2)) + '" y="' + (b[1] - 13) + '" width="28" height="26" rx="5" fill="' + b[2] + '"/><rect x="' + (b[0] - 10 + (i % 2 ? 3 : -2)) + '" y="' + (b[1] - 10) + '" width="20" height="7" rx="3" fill="#fff" opacity=".35"/>';
            }).join("") + '<path d="M160-73l5 9h-10z" fill="#FF6B95"/>' + shadow(160, 58, 24, 4) +
            bush(220, 60, 0.8, true) + bush(-60, 60, 1, true) +
            at("axpop", 0.3, sparkle(126, -86, 1.1, "twinkle", "#FFF3B0")) + at("axpop", 0.45, sparkle(196, -40, 0.8, "twinkle t2", "#fff")) +
            at("axpop", 0.6, sparkle(40, -20, 0.8, "twinkle t3", "#FFF3B0")) + burst(160, -60, 22, "#FFE07A", 0.25);
        },
        fx: function (card) { return card ? "" : say(220, -104, "MasyaAllah!", 0.5, 290, -70); }
      },

      /* Sesudah adzan — a mosque at sunset with the call to prayer ringing out from the minaret
         (sound rings, no people); Mo sits quietly on the porch and listens; tap: the rings pulse */
      after_adhan: {
        pose: "baby-mo-pose-12", mo: { x: 314, y: 130, h: 140 },
        svg: function () {
          return "<defs>" + lg("dsAdSky", ["#FF9C82", "#FFC3A0@.5", "#FFE9CF"]) + lg("dsAdWall", ["#FFFFFF", "#F1EEE8"]) + lg("dsAdDome", ["#8FEBC0", "#1FA971@.6", "#0E7A4C"], "d") +
            lg("dsAdGr", ["#A4D489", "#7CBE6A"]) + lg("dsAdPorch", ["#E8D6C0", "#D2B894"]) + "</defs>" +
            bg("url(#dsAdSky)") + sun(250, -86, 18, true) + cloud(250, -96, 0.5, "drift d2", 1, "#FFE4D6") + cloud(20, -100, 0.5, "drift", 1, "#FFE4D6") +
            '<path d="M-800 14Q-100-10 0 10Q140-16 260 6Q340-8 400 6Q600-14 1200 6V300H-800Z" fill="#C7C48F"/>' +
            // minaret with sound rings
            '<rect x="40" y="-90" width="30" height="140" rx="6" fill="url(#dsAdWall)"/><rect x="36" y="-60" width="38" height="7" rx="3" fill="#DCE6F0"/>' + dome(55, -90, 32, 24, "url(#dsAdDome)") +
            '<rect x="49" y="-80" width="12" height="16" rx="6" fill="#BFE3F7"/>' +
            [0, 1, 2].map(function (i) { return '<g class="axpop" style="--d:' + (0.2 + i * 0.25) + 's"><path class="ad-ring" d="M' + (78 + i * 14) + " " + (-96 - i * 6) + "a" + (26 + i * 14) + " " + (26 + i * 14) + " 0 0 1 0 " + (44 + i * 14) + '" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="' + (0.9 - i * 0.2) + '"/></g>'; }).join("") +
            // mosque body
            shadow(170, 50, 90, 7) + dome(170, -34, 90, 44, "url(#dsAdDome)") + '<rect x="96" y="-36" width="148" height="86" rx="6" fill="url(#dsAdWall)"/>' +
            arch(110, -14, 26, 40, "#BFE3F7") + arch(204, -14, 26, 40, "#BFE3F7") + arch(150, -24, 40, 74, "#E8B046") + arch(154, -20, 32, 70, "#FFEFC2") +
            band(50, "url(#dsAdGr)") + '<rect x="-800" y="96" width="2000" height="300" fill="url(#dsAdPorch)"/><rect x="-800" y="92" width="2000" height="6" fill="#C9AE88"/>' +
            rug(314, 132, 70, 12, "#3FB37A", "#9FE3C4") + bush(-40, 60, 1, true) + bush(268, 60, 0.8, true) +
            at("axpop", 1.1, sparkle(120, -90, 0.8, "twinkle", "#FFF3B0"));
        }
      },

      /* Kabar gembira — a present opens with confetti and a gold star for Mo; tap: lid pops, confetti */
      good_news: {
        pose: "baby-mo-pose-26", mo: { x: 312, y: 128, h: 196 },
        svg: function () {
          return "<defs>" + lg("dsGnWall", ["#EEF0FF", "#DCE0FF"]) + lg("dsGnFl", ["#F0CFA6", "#DDAD78"]) + lg("dsGnBox", ["#FF8FB0", "#E2557F"]) + "</defs>" +
            bg("url(#dsGnWall)") + '<circle cx="130" cy="-30" r="150" fill="#fff" opacity=".4"/>' +
            bunting(-20, 260, -110, ["#FF8FB0", "#FFD25A", "#7FD3F7", "#9BE07F"]) +
            band(40, "url(#dsGnFl)") + floorShine(40) + rug(150, 108, 130, 16, "#C9E9FF", "#fff") +
            // open present
            shadow(130, 86, 50, 6) + '<rect x="92" y="34" width="76" height="52" rx="6" fill="url(#dsGnBox)"/><rect x="124" y="34" width="12" height="52" fill="#FFD34D"/>' +
            '<g class="axpop" style="--d:.25s"><g transform="rotate(-24 90 20)"><rect x="70" y="14" width="80" height="16" rx="5" fill="#FF6B95"/><rect x="104" y="14" width="12" height="16" fill="#FFC23D"/></g></g>' +
            // a big gold star rising from the box
            '<g class="axpop" style="--d:.45s">' + '<circle cx="130" cy="-24" r="40" fill="url(#dsHalo)"/>' + star(130, -24, 26, "", "#FFD34D") + '<circle cx="122" cy="-30" r="3" fill="#7A4A10"/><circle cx="138" cy="-30" r="3" fill="#7A4A10"/><path d="M123-20q7 6 14 0" fill="none" stroke="#7A4A10" stroke-width="2.4" stroke-linecap="round"/></g>' +
            // confetti
            [[60, -60, "#FF8FB0", 20], [90, -90, "#7FD3F7", -30], [180, -80, "#9BE07F", 40], [210, -40, "#FFC266", -10], [40, -20, "#B49BFF", 60], [200, -100, "#FF8A8A", 15]].map(function (c, i) {
              return at("axpop", 0.5 + i * 0.07, '<rect x="' + c[0] + '" y="' + c[1] + '" width="9" height="5" rx="2" fill="' + c[2] + '" transform="rotate(' + c[3] + " " + c[0] + " " + c[1] + ')"/>');
            }).join("") + burst(130, -24, 34, "#FFE07A", 0.4) +
            plant(-40, 52, 1, "sway") + plant(440, 52, 1.05, "sway");
        }
      },

      /* Istighfar — oops, a cup of juice spilled; Mo says astaghfirullah and wipes it up; tap: the spill
         disappears, the cup stands up again, sparkles */
      istighfar: {
        pose: "baby-mo-pose-40", mo: { x: 312, y: 128, h: 172 },
        svg: function () {
          return "<defs>" + lg("dsIsWall", ["#FFF7E4", "#FFE8C2"]) + lg("dsIsFl", ["#EBD3AE", "#D6B585"]) + lg("dsIsTab", ["#E9AE78", "#C27E46"]) + lg("dsIsSky", ["#A8DBFF", "#E2F4FF"]) + "</defs>" +
            bg("url(#dsIsWall)") + windowFrame("dsIsWin", 30, -100, 100, 80, 14, '<rect x="30" y="-100" width="100" height="80" fill="url(#dsIsSky)"/>' + cloud(70, -62, 0.5) + tree(116, -20, 0.5)) +
            band(40, "url(#dsIsFl)") + floorShine(40) +
            // low table
            shadow(150, 76, 90, 6) + '<rect x="70" y="30" width="160" height="12" rx="6" fill="url(#dsIsTab)"/><rect x="84" y="42" width="8" height="34" rx="3" fill="#A86A38"/><rect x="208" y="42" width="8" height="34" rx="3" fill="#A86A38"/>' +
            '<ellipse cx="110" cy="28" rx="20" ry="4" fill="#fff"/><circle cx="104" cy="22" r="6" fill="#FF8A8A"/><circle cx="116" cy="23" r="5" fill="#FFC266"/>' +
            // the spill (fades) and the cup lying down (fades) → the cup standing (pops)
            '<g class="axout" opacity="0" style="--d:.5s;--t:.6s"><ellipse cx="176" cy="96" rx="40" ry="8" fill="#FFA94D" opacity=".85"/><ellipse cx="166" cy="94" rx="12" ry="2.5" fill="#fff" opacity=".5"/>' +
            '<g transform="rotate(90 170 24)"><path d="M160 10h20l-3 26h-14z" fill="url(#dsGlass)"/></g></g>' +
            '<g class="axpop" style="--d:.8s"><path d="M168 4h20l-3 26h-14z" fill="url(#dsGlass)"/><rect x="171" y="16" width="14" height="13" fill="#FFA94D" opacity=".75"/></g>' +
            // cloth
            '<g class="axpop" style="--d:.4s"><path d="M200 100c10-6 30-4 36 2-6 6-28 8-36-2z" fill="#7FD3F7"/></g>' +
            at("axpop", 1.0, sparkle(176, 80, 0.9, "twinkle", "#fff")) + at("axpop", 1.15, sparkle(140, 90, 0.6, "twinkle t2", "#FFF3B0")) +
            plant(-40, 52, 1, "sway") + plant(440, 52, 1.05, "sway");
        }
      },

      /* Ketika takut — a stormy night outside the window; Mo is a little scared, then the night light
         glows and the teddy keeps him company; tap: lightning fades, the lamp lights up, stars */
      afraid: {
        pose: "baby-mo-pose-28", mo: { x: 312, y: 128, h: 188 },
        svg: function () {
          return "<defs>" + lg("dsAfWall", ["#3A3F86", "#2B2F66"]) + lg("dsAfFl", ["#4E4A8A", "#3A3670"]) + lg("dsAfSky", ["#1E2450", "#3A3F86"]) + lg("dsAfQuilt", ["#86CDF8", "#4E9DEA"]) +
            lg("dsAfWood", ["#B98A62", "#8E6440"]) + "</defs>" +
            bg("url(#dsAfWall)") +
            windowFrame("dsAfWin", 40, -102, 110, 86, 14, '<rect x="40" y="-102" width="110" height="86" fill="url(#dsAfSky)"/>' +
              cloud(80, -70, 0.55, "", 1, "#5A6090") + cloud(120, -80, 0.45, "", 1, "#5A6090") +
              '<g class="axout" opacity="0" style="--d:.1s;--t:.5s"><path d="M100-60l-8 16h9l-6 16 16-22h-9l6-10z" fill="#FFE07A"/></g>' +
              '<g fill="#9FB6E8" opacity=".7">' + [52, 70, 88, 106, 124, 142].map(function (x, i) { return '<rect x="' + x + '" y="' + (-50 + (i % 3) * 8) + '" width="2" height="10" rx="1"/>'; }).join("") + "</g>", "#C9C2F0") +
            band(40, "url(#dsAfFl)") + floorShine(40) + rug(170, 110, 120, 16, "#6E6AB8", "#9C98E0") +
            // bed with the teddy
            shadow(90, 84, 100, 8) + '<rect x="-20" y="-20" width="20" height="104" rx="9" fill="url(#dsAfWood)"/>' +
            '<rect x="-14" y="34" width="190" height="42" rx="12" fill="url(#dsAfWood)"/><rect x="-14" y="22" width="190" height="24" rx="12" fill="#E6ECF5"/>' +
            '<path d="M40 24c30-10 110-8 136 0v40c-16 6-110 6-136 0z" fill="url(#dsAfQuilt)"/>' +
            '<g transform="translate(20 30) scale(.8)"><ellipse cx="0" cy="-14" rx="15" ry="16" fill="#C98A52"/><circle cx="0" cy="-34" r="14" fill="#C98A52"/><circle cx="-11" cy="-44" r="6" fill="#C98A52"/><circle cx="11" cy="-44" r="6" fill="#C98A52"/><ellipse cx="0" cy="-29" rx="6.5" ry="5" fill="#F6D2A8"/><circle cx="-5" cy="-37" r="1.8" fill="#3A2418"/><circle cx="5" cy="-37" r="1.8" fill="#3A2418"/><ellipse cx="0" cy="-31" rx="2.2" ry="1.6" fill="#3A2418"/></g>' +
            // night light on the nightstand: glows on tap
            shadow(214, 90, 24, 5) + '<rect x="194" y="44" width="40" height="46" rx="8" fill="url(#dsAfWood)"/>' +
            '<g class="axpop" style="--d:.55s"><circle cx="214" cy="22" r="46" fill="url(#dsHalo)"/></g>' +
            '<rect x="211" y="26" width="6" height="18" rx="3" fill="#C9B6F2"/><path d="M200 28h28l-6-22h-16z" fill="#FFE08A"/>' +
            at("axpop", 0.9, star(200, -70, 5, "twinkle", "#FFE27A")) + at("axpop", 1.0, star(240, -90, 4, "twinkle t2", "#FFE27A")) + at("axpop", 1.1, heart(250, -40, 0.6, "url(#dsPink)", "float"));
        }
      },

      /* Rabbana atina — a calm starry night on the balcony, the moon and lanterns of the town; Mo makes du'a;
         tap: stars twinkle in */
      rabbana: {
        pose: "baby-mo-gw-trust", mo: { x: 312, y: 128, h: 198 },
        svg: function () {
          return "<defs>" + lg("dsRbSky", ["#1E2450", "#3A3F86@.6", "#6E5FB0"]) + lg("dsRbHill", ["#2E3A6A", "#232C52"]) + lg("dsRbBal", ["#5A5498", "#3E3A78"]) + "</defs>" +
            bg("url(#dsRbSky)") + K.moon(80, -70, 22, "#2B3470") +
            [[150, -96, 3], [200, -70, 2.4], [250, -100, 3.2], [30, -30, 2], [340, -80, 2.6], [380, -40, 2]].map(function (p, i) { return star(p[0], p[1], p[2], "twinkle t" + (i % 4 + 1), "#FFE27A"); }).join("") +
            [[120, -40], [180, -50], [230, -30]].map(function (p, i) { return at("axpop", 0.3 + i * 0.2, sparkle(p[0], p[1], 0.8, "twinkle", "#FFF3B0")); }).join("") +
            '<path d="M-800 20Q-100 0 40 14Q160-6 280 12Q400 0 1200 14V300H-800Z" fill="url(#dsRbHill)"/>' +
            // little town lights + a mosque silhouette
            [[10, 6], [40, 10], [190, 4], [230, 8], [260, 10]].map(function (p) { return '<rect x="' + p[0] + '" y="' + (p[1] - 18) + '" width="22" height="22" rx="3" fill="#232C52"/><rect x="' + (p[0] + 7) + '" y="' + (p[1] - 12) + '" width="7" height="7" rx="1" fill="#FFE08A"/>'; }).join("") +
            '<path d="M110 14v-22a14 14 0 0 1 28 0v22z" fill="#232C52"/><rect x="146" y="-26" width="7" height="40" fill="#232C52"/><circle cx="124" cy="-24" r="2" fill="#FFE08A"/>' +
            // balcony
            band(52, "url(#dsRbBal)") + '<rect x="-800" y="40" width="2000" height="8" rx="4" fill="#8A84C8"/>' +
            plant(-30, 60, 1, "sway") + plant(440, 60, 1.05, "sway");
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
      mo("morning_dhikr", "animation:dmBreath 1.4s ease-in-out .6s both"),
      mo("salam", "animation:dmWave .9s ease-in-out .2s both"),
      mo("thanks", "animation:dmBow .8s ease-in-out .3s both"),
      mo("mashaallah", "animation:dmHop .55s " + SPRING + " .2s both"),
      mo("after_adhan", "animation:dmBreath 1.4s ease-in-out .9s both"),
      mo("good_news", "animation:dmHop .6s " + SPRING + " .45s both"),
      mo("istighfar", "animation:dmBow .8s ease-in-out .2s both"),
      mo("afraid", "animation:dmAchoo .5s ease .05s both"),
      mo("rabbana", "animation:dmBreath 1.6s ease-in-out .2s both"),
      "@keyframes dmBow{0%,100%{transform:none}45%{transform:rotate(4deg) translateY(4px)}}",
      run(".ad-ring", "animation:dmRing 1s ease-out var(--d,0s) 2 both"),
      "@keyframes dmRing{0%{opacity:0;transform:translateX(-6px)}40%{opacity:1}100%{opacity:.8;transform:none}}",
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
        morning_dhikr: function (T) { [523, 659, 784, 1047].forEach(function (fr, k) { T.chime(0.3 + k * 0.15, fr, 1.0, 0.06); }); T.tone(1.2, 2600, 0.08, { f2: 3400, vol: 0.05 }); T.tone(1.32, 2900, 0.1, { f2: 3700, vol: 0.05 }); },
        salam: function (T) { T.chime(0.25, 659, 0.8, 0.06); T.chime(0.4, 784, 0.9, 0.06); T.pop(0.8); T.pop(0.95, 1.2); },
        thanks: function (T) { T.pop(0.3, 1.3); T.whoosh(0.32, 0.3, 1200, 3000, 0.06); T.pop(0.7); T.pop(0.85, 1.2); T.chime(0.6, 784, 0.8, 0.05); },
        mashaallah: function (T) { T.sparkle(0.25); T.sparkle(0.55); T.chime(0.5, 1047, 0.9, 0.05); },
        after_adhan: function (T) { [392, 440, 392].forEach(function (fr, k) { T.tone(0.2 + k * 0.3, fr, 0.5, { vol: 0.05, a: 0.1 }); }); T.chime(1.1, 784, 1.0, 0.04); },
        good_news: function (T) { T.pop(0.25, 1.1); T.whoosh(0.3, 0.3, 800, 3000, 0.08); [523, 659, 784, 1047].forEach(function (fr, k) { T.chime(0.45 + k * 0.08, fr, 0.8, 0.06); }); },
        istighfar: function (T) { T.whoosh(0.4, 0.4, 1600, 600, 0.07); T.pop(0.8); T.sparkle(1.0); },
        afraid: function (T) { T.noise(0.05, 0.6, { type: "lowpass", f: 400, f2: 120, vol: 0.18 }); T.click(0.55); [784, 988, 1175].forEach(function (fr, k) { T.chime(0.7 + k * 0.12, fr, 0.9, 0.04); }); },
        rabbana: function (T) { [1568, 1760, 2093].forEach(function (fr, k) { T.chime(0.3 + k * 0.2, fr, 0.8, 0.04); }); },
        after_rain: function (T) { T.whoosh(0.1, 0.6, 1200, 400, 0.06); [523, 587, 659, 784, 880, 1047].forEach(function (fr, k) { T.chime(0.55 + k * 0.08, fr, 0.8, 0.04); }); }
      },
      thumb: {
        dressing: [0, -112, 240, 220], mirror: [30, -116, 220, 210], wudhu: [10, -110, 240, 220], mosque_in: [10, -120, 250, 230],
        mosque_out: [-10, -110, 250, 230], sneeze: [100, -104, 240, 220], angry: [30, -100, 270, 230], visit_sick: [20, -80, 250, 220],
        after_rain: [20, -110, 260, 240], morning_dhikr: [30, -110, 250, 230], salam: [0, -116, 250, 230], thanks: [30, -104, 230, 210],
        mashaallah: [30, -110, 220, 210], after_adhan: [10, -110, 240, 220], good_news: [40, -116, 220, 210], istighfar: [60, -90, 220, 200],
        afraid: [10, -110, 260, 230], rabbana: [20, -110, 260, 230]
      },
      night: ["afraid", "rabbana"],
      actMs: { dressing: 1600, mirror: 1700, wudhu: 1700, mosque_in: 1600, mosque_out: 1600, sneeze: 1600, angry: 1900, visit_sick: 1600, after_rain: 1700,
        morning_dhikr: 1700, salam: 1500, thanks: 1600, mashaallah: 1300, after_adhan: 1900, good_news: 1500, istighfar: 1500, afraid: 1500, rabbana: 1300 }
    };
  });
})();
