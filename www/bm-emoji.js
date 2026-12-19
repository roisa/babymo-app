/* Baby Mo — one emoji look on every phone.
   Emoji are drawn by each phone's own font, so the same 🌙 looks different (and often flat or dated) on
   Android, older iPhones and the web. This swaps emoji in the page text for the bundled Fluent 3D emoji
   (Microsoft, MIT licence — emoji/LICENSE.txt), which match the glossy 3D Mo art. Only emoji we have a
   picture for are swapped; the character stays as the picture's alt text. Pictures are local files
   (no network, no third-party requests). Text inside [data-no-emo], form fields, SVG and canvas is left alone. */
(function () {
  "use strict";
  if (window.BMEmoji || !document.createTreeWalker) return;
  var HAVE = {};
  "00a9,1f0cf,1f1ec-1f1e7,1f1ee-1f1e9,1f304,1f305,1f307,1f308,1f309,1f30a,1f30b,1f30c,1f30d,1f310,1f312,1f319,1f31e,1f31f,1f324,1f327,1f32c,1f331,1f333,1f334,1f337,1f338,1f339,1f33a,1f33b,1f33c,1f33d,1f33e,1f33f,1f340,1f343,1f344,1f345,1f347,1f349,1f34a,1f34b,1f34c,1f34d,1f34e,1f350,1f351,1f352,1f353,1f359,1f35a,1f35e,1f366,1f369,1f36a,1f36c,1f36d,1f36f,1f371,1f372,1f373,1f375,1f37d,1f381,1f382,1f388,1f389,1f38b,1f392,1f396,1f3a7,1f3a8,1f3ab,1f3ae,1f3af,1f3b2,1f3b4,1f3b5,1f3b6,1f3b7,1f3b8,1f3b9,1f3ba,1f3bb,1f3bc,1f3be,1f3c3,1f3c5,1f3c6,1f3ca,1f3d0,1f3d4,1f3d5,1f3d6,1f3d9,1f3db,1f3dd,1f3e0,1f3e1,1f3eb,1f3ee,1f3f0,1f3f7,1f3fa,1f404,1f407,1f40b,1f40c,1f410,1f411,1f412,1f414,1f418,1f419,1f41a,1f41b,1f41c,1f41d,1f41e,1f41f,1f420,1f421,1f422,1f423,1f424,1f426,1f427,1f42a,1f42b,1f42c,1f430,1f431,1f433,1f434,1f435,1f438,1f43b,1f43e,1f440,1f442,1f443,1f446,1f447,1f449,1f44a,1f44b,1f44d,1f451,1f455,1f45f,1f466,1f467,1f468,1f469,1f46a,1f476,1f486,1f48c,1f48d,1f48e,1f490,1f493,1f495,1f496,1f497,1f499,1f49a,1f49b,1f49c,1f49d,1f4a1,1f4a4,1f4a6,1f4a7,1f4aa,1f4ab,1f4ac,1f4af,1f4c5,1f4cb,1f4cd,1f4cf,1f4d2,1f4d6,1f4d7,1f4da,1f4dc,1f4dd,1f4de,1f4e4,1f4e6,1f4f1,1f4f5,1f4f8,1f4ff,1f501,1f504,1f506,1f507,1f50a,1f50d,1f512,1f514,1f517,1f524,1f525,1f526,1f52d,1f534,1f53a,1f54a,1f54b,1f54c,1f56f,1f570,1f58d,1f5bc,1f5e1,1f5e3,1f5fa,1f5fc,1f601,1f604,1f60a,1f60b,1f624,1f634,1f642,1f64c,1f64f,1f680,1f681,1f682,1f692,1f697,1f69c,1f6a6,1f6a7,1f6a9,1f6aa,1f6b0,1f6b2,1f6b6,1f6bf,1f6cd,1f6cf,1f6dd,1f6e1,1f6f0,1f6f6,1f6f7,1f6f8,1f90e,1f912,1f914,1f916,1f917,1f91d,1f927,1f929,1f932,1f940,1f941,1f944,1f955,1f958,1f95a,1f95b,1f95d,1f95f,1f963,1f965,1f96d,1f971,1f97a,1f97e,1f97f,1f980,1f981,1f985,1f986,1f988,1f989,1f98a,1f98b,1f98c,1f98e,1f992,1f993,1f994,1f996,1f99c,1f9b6,1f9b8,1f9c1,1f9c3,1f9e0,1f9e1,1f9e2,1f9e3,1f9e4,1f9e6,1f9e9,1f9ed,1f9f1,1f9f2,1f9f3,1f9f6,1f9f8,1f9f9,1f9fa,1f9fb,1f9fd,1fa80,1fa81,1fa84,1fa87,1fa88,1fa94,1fa97,1fa98,1fa99,1fa9e,1faa3,1faa5,1faa8,1fab4,1fab6,1fab7,1fabb,1fabd,1fac2,1fad6,1fad9,1fae7,2194,231a,23ed,23ee,23f0,23f1,23f3,23f8,25b6,2600,2601,2602,2604,2614,261d,262a,2665,2694,2699,26a0,26a1,26bd,26c4,26c5,26c8,26cf,26f0,26f5,26f8,26fa,2702,2705,2708,2709,270b,270d,270f,2714,2728,2744,2753,2754,2764,27a1,2b06,2b50,a9".split(",").forEach(function (k) { HAVE[k] = 1; });
  /* "button" emoji (▶ ⏸ ⏭ ⏮ 🔁 🔄 🔊 🔇) are blue squares in the 3D set and look dated on a button; draw them as
     simple SF-style glyphs in the button's own text colour instead. */
  var GLYPH = {
    "25b6": '<path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.6-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z" fill="currentColor"/>',
    "23f8": '<rect x="6.5" y="5" width="4" height="14" rx="1.4" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.4" fill="currentColor"/>',
    "23ed": '<path d="M4 6.3v11.4a.9.9 0 0 0 1.4.75l8.3-5.7a.9.9 0 0 0 0-1.5L5.4 5.55A.9.9 0 0 0 4 6.3z" fill="currentColor"/><rect x="16" y="5" width="3.4" height="14" rx="1.2" fill="currentColor"/>',
    "23ee": '<path d="M20 6.3v11.4a.9.9 0 0 1-1.4.75l-8.3-5.7a.9.9 0 0 1 0-1.5l8.3-5.7A.9.9 0 0 1 20 6.3z" fill="currentColor"/><rect x="4.6" y="5" width="3.4" height="14" rx="1.2" fill="currentColor"/>',
    "1f501": '<path d="M5 10.5V9a3 3 0 0 1 3-3h10M15.5 3l3 3-3 3M19 13.5V15a3 3 0 0 1-3 3H6M8.5 21l-3-3 3-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    "1f50a": '<path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" fill="currentColor"/><path d="M15.2 9a4 4 0 0 1 0 6M17.6 6.6a7.4 7.4 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    "1f507": '<path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    "1f504": '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4.5H15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  var RE;
  try { RE = new RegExp("(?:\\p{Regional_Indicator}{2}|\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*)", "gu"); }
  catch (e) { return; }   // very old browser: keep the phone's emoji
  var TEST = new RegExp(RE.source, "u");
  var base = "";
  try { var cs = document.currentScript; if (cs && cs.src) base = cs.src.replace(/[^\/]*([?#].*)?$/, ""); } catch (e) {}
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, TITLE: 1, CANVAS: 1, svg: 1, SVG: 1 };
  function key(seq) {
    var out = [];
    for (var i = 0; i < seq.length; ) { var c = seq.codePointAt(i); i += c > 0xFFFF ? 2 : 1; if (c !== 0xFE0F) out.push(c.toString(16)); }
    return out.join("-");
  }
  function skip(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      if (SKIP[n.nodeName] || n.isContentEditable || (n.hasAttribute && n.hasAttribute("data-no-emo"))) return true;
      if (n.namespaceURI === "http://www.w3.org/2000/svg") return true;
    }
    return false;
  }
  function doText(t) {
    var v = t.nodeValue;
    if (!v || !TEST.test(v) || !t.parentNode || skip(t.parentNode)) return;
    var frag = null, last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(v))) {
      var k = key(m[0]);
      if (!HAVE[k] && !GLYPH[k]) continue;
      if (!frag) frag = document.createDocumentFragment();
      if (m.index > last) frag.appendChild(document.createTextNode(v.slice(last, m.index)));
      if (GLYPH[k]) {
        var g = document.createElement("span");
        g.className = "bm-gly"; g.setAttribute("role", "img"); g.setAttribute("aria-label", m[0]);
        g.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + GLYPH[k] + "</svg>";
        frag.appendChild(g);
      } else {
        var img = document.createElement("img");
        img.className = "bm-emo"; img.alt = m[0]; img.draggable = false; img.decoding = "async";
        img.src = base + "emoji/" + k + ".webp";
        frag.appendChild(img);
      }
      last = m.index + m[0].length;
    }
    if (!frag) return;
    if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
    t.parentNode.replaceChild(frag, t);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) if (TEST.test(n.nodeValue)) list.push(n);
    for (var i = 0; i < list.length; i++) doText(list[i]);
  }
  var st = document.createElement("style");
  st.textContent = "img.bm-emo{display:inline-block;width:1.18em;height:1.18em;margin:0 .02em;vertical-align:-.22em;object-fit:contain;pointer-events:none;-webkit-user-drag:none;user-select:none}"
    + ".bm-gly{display:inline-block;width:1em;height:1em;margin:0 .06em;vertical-align:-.14em;line-height:0}.bm-gly svg{width:100%;height:100%;display:block}";
  (document.head || document.documentElement).appendChild(st);
  function start() {
    walk(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === "characterData") doText(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  window.BMEmoji = { refresh: function () { walk(document.body); } };
})();
