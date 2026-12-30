/* Baby Mo — "Buku Cerita Mo": the story chapters as real picture books.
   Full-screen pages (3D scene backgrounds + render-1 family), Mo reads every page aloud in his recorded
   voice while the words light up (BMVoice clips, phone voice as fallback), swipe or tap the arrows to
   turn pages. Each book has: the child's own name, one choice ("Apa yang Mo lakukan?"), one line to say
   out loud ("Giliranmu!"), a little star hidden on every page, tappable characters, and a "help Mo"
   moment that opens a game — when the child comes back to the hub the book continues on the next page.
   The ending gives a sticker + 2 stars (BMStory.finish) and a card for the grown-ups.
   Storage (per child): localStorage "bm_book_v1" {c<ch>: {page, day, found:[pages]}, stickers:[ids], resume}.
   Opened by bm-story.js (BMStory.open → BMBook.open) for chapters that have a book. */
(function () {
  "use strict";
  var W = window, D = document, KEY = "bm_book_v1";
  function en() { try { return (localStorage.getItem("bm_lang") || "id") === "en"; } catch (e) { return false; } }
  function L(a, b) { return en() ? b : a; }
  function T(p) { return p ? (en() ? p[1] : p[0]) : ""; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function load() { var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {} return s && typeof s === "object" ? s : {}; }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function muted() { try { return localStorage.getItem("bm_muted") === "1" || localStorage.getItem("babymo_muted") === "1"; } catch (e) { return false; } }
  function did(g, t) { try { return !!(W.BabyMo && BabyMo.daily && BabyMo.daily.did(g, t)); } catch (e) { return false; } }
  function sfx(n) { try { W.BabyMo && BabyMo.sfx && BabyMo.sfx(n); } catch (e) {} }
  function age() { try { return (W.BMProfiles && BMProfiles.age && BMProfiles.age()) || ""; } catch (e) { return ""; } }
  function kidName() {
    var n = "";
    try { var c = W.BMProfiles && BMProfiles.current && BMProfiles.current(); n = (c && c.name) || ""; } catch (e) {}
    if (!n) try { n = localStorage.getItem("mo_child_name") || ""; } catch (e) {}
    return String(n).trim().slice(0, 18);
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ── the books ────────────────────────────────────────────────────────────────────────────────
     page: {bg, fx (background focus %), floor (feet line %), cast:[[fig, x%, height%, who, flip]],
            t:[id,en], s:[short id, short en] (ages 2–3), ar:{a, m:[id,en]}, star:[x%, y%],
            k: "cover" | "story" | "choice" | "chant" | "help" | "parent" | "end", ...}
     Heights keep the family's sizes: Mo 27% of the page, Umi 45% (adult). {n} = the child's name. */
  var FIG = "book/fig/", BGP = "book/bg/";
  // scene "lens" per background (page.bz / page.by override): the street-view house picture is zoomed in so the
  // lawn fills the bottom of the page and the family stands on grass in front of the house, not on the fence
  var SCN = { house: { z: 1.55, y: 47, fs: .88 }, garden: { fs: .86 }, yard: { fs: .86 }, pets: { fs: .86 }, farm: { fs: .86 } };
  // picture versions (a replaced picture gets a new name); house v3 = depth of field baked in (far house soft, lawn sharp)
  var BGV = { house: 3, garden: 1, yard: 1, pets: 1, farm: 1, bedroom: 3, living: 3, playroom: 3, mosque: 3, bathroom: 3, kitchen: 3 };
  /* where each shelf-book figure really is inside its square pose picture (tools/rak/pose-box.py): a kneeling or
     hugging pose has lots of empty space above the head, so the picture's box is not the figure */
  var PB = null; try { fetch("rak/pose-box.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { PB = j; }, function () {}); } catch (e) {}
  function figBox(el) {
    if (!el.closest || !el.closest("svg")) { var im0 = el.querySelector && el.querySelector("img"); return (im0 || el).getBoundingClientRect(); }
    var ims = el.tagName.toLowerCase() === "image" ? [el] : [].slice.call(el.querySelectorAll("image")), u = null;
    ims.forEach(function (im) {
      var href = im.getAttribute("href") || im.getAttribute("xlink:href") || ""; if (/story-bg/.test(href)) return;
      var r = im.getBoundingClientRect(); if (!r.width) return;
      var b = PB && PB[href.split("/").pop()] || [.2, 0, .8, 1], l = Math.min(b[0], 1 - b[2]), rr = Math.max(b[2], 1 - b[0]);
      var q = { left: r.left + r.width * l, right: r.left + r.width * rr, top: r.top + r.height * b[1], bottom: r.top + r.height * b[3] };
      u = u ? { left: Math.min(u.left, q.left), right: Math.max(u.right, q.right), top: Math.min(u.top, q.top), bottom: Math.max(u.bottom, q.bottom) } : q;
    });
    if (!u) return el.getBoundingClientRect();
    u.width = u.right - u.left; u.height = u.bottom - u.top; return u;
  }
  var BGAR = { bathroom: 1.778, bedroom: 1.778, kitchen: 1.778, living: 1.826, mosque: 1.581, playroom: 1.745, house: 1.783, garden: 2, yard: 2, pets: 2, farm: 2 };
  // page.bgx: the x of its cast and props is given in % of the background picture (so Mo stays at the sink on every screen shape)
  function bgX(p, x) {
    if (!p.bgx || !R || !R.root) return x;
    var r = R.root.getBoundingClientRect(), Wd = r.width || 1, Ht = r.height || 1, zc = SCN[p.bg] || {}, bz = p.bz || zc.z || 1;
    var bw = Math.max(Wd, bz * Ht * (BGAR[p.bg] || 1.778)), off = (p.fx || 50) / 100 * (bw - Wd);
    return +((x / 100 * bw - off) / Wd * 100).toFixed(1);
  }
  // shelf-book pages that quote a du'a word-for-word like Doa Harian: show that du'a's exact Arabic
  // (copied from babymo-doa-harian.html) and play its recorded clip. Only exact matches are listed.
  var WEBDUA = { "ayam-jago-paling-pagi": { 12: "wakeup" }, "petani-cilik-di-ruang-main": { 14: "after_eat" }, "bandara-di-ruang-main": { 5: "vehicle" },
    "polisi-lalu-lintas-cilik": { 11: "leave_home" }, "baby-mo-terpisah-di-supermarket": { 0: "leave_home" }, "mo-bisa-ke-kamar-mandi-sendiri": { 2: "bathroom_in" },
    "hujan-tenis-batal": { 5: "rain" }, "hujan-pelangi-doa-baby-mo": { 4: "rain" }, "hujan-pertama-setelah-lama-kering": { 11: "rain" } };
  var DUAAR = {"wakeup": "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَمَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", "after_eat": "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ", "vehicle": "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ", "leave_home": "بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", "bathroom_in": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبْثِ وَالْخَبَائِثِ", "rain": "اللَّهُمَّ صَيِّبًا نَافِعًا"};
  // figure shapes (width/height of book/fig/*.webp): Safari sizes a height-only box from the
  // image's natural width, which stretched the figures on iPad. A new figure without an entry
  // keeps its shape too (object-fit + the size is read when it loads).
  /* where each figure meets the ground, as fractions of its picture width: [planted-foot centre, width, both-feet centre, width]
     (measured from the alpha of the bottom 2.5% / 8% of each cutout). AIR lifts a mid-jump pose off the floor (fraction of its
     height) with a lighter shadow below; NOSH figures sit in bed and cast no floor shadow. */
  var FOOT = {"mo-pose07":[0.5,0.97,0.5,0.97],"umi-dua-kneel":[0.51,0.97,0.51,0.97],"abi-hug-mo":[0.48,0.97,0.48,0.97],"mo-pose23":[0.51,0.97,0.51,0.97],"mo-pose06":[0.39,0.97,0.39,0.97],"abi-arms-open-welcome":[0.48,0.47,0.48,0.47],"abi-dua-mat-kneel":[0.52,0.58,0.53,0.92],"abi-idea-point-stand":[0.53,0.69,0.53,0.69],"abi-kneel-arms-open":[0.48,0.54,0.49,0.59],"abi-thumbs-up-stand":[0.44,0.88,0.44,0.88],"abi-tie-shoes":[0.53,0.7,0.58,0.81],"abi-wave-hello":[0.47,0.76,0.47,0.76],"adam-clap-cheer":[0.5,0.54,0.5,0.56],"adam-crouch-pat":[0.38,0.57,0.38,0.58],"adam-give-ball":[0.46,0.87,0.46,0.87],"adam-high-five-mo":[0.47,0.87,0.47,0.87],"adam-kneel-talk":[0.4,0.26,0.34,0.69],"adam-offer":[0.56,0.69,0.56,0.69],"adam-proud-hands-hips":[0.57,0.84,0.57,0.84],"adam-tennis-hit-forehand":[0.41,0.82,0.41,0.83],"adam-tennis-hold-ball":[0.51,0.9,0.48,0.96],"adam-tennis-win-fist":[0.41,0.3,0.41,0.3],"ais-cheer-fist":[0.45,0.77,0.45,0.77],"ais-heart-hands-smile":[0.59,0.61,0.59,0.61],"ais-hug-cat":[0.46,0.71,0.45,0.76],"ais-hug-kitten":[0.5,0.69,0.51,0.89],"ais-idea-point":[0.49,0.65,0.49,0.65],"ais-jump-joy":[0.42,0.15,0.53,0.41],"ais-sad-tears":[0.64,0.65,0.58,0.8],"ais-surprised":[0.5,0.58,0.5,0.58],"ais-think-question":[0.53,0.77,0.53,0.77],"ais-watering-can":[0.8,0.26,0.48,0.95],"ais-wave-hello":[0.48,0.62,0.48,0.62],"mo-idea":[0.45,0.64,0.45,0.64],"mo-ok":[0.51,0.64,0.51,0.64],"mo-pj":[0.54,0.63,0.54,0.63],"mo-pose03":[0.54,0.32,0.6,0.44],"mo-pose12":[0.51,0.56,0.51,0.73],"mo-pose24":[0.52,0.51,0.52,0.51],"mo-sleep-lie":[0.89,0.12,0.84,0.18],"mo-takbir-mat":[0.51,0.95,0.5,1.0],"mo-thanks":[0.58,0.63,0.58,0.63],"mo-w01-niat-c":[0.49,0.35,0.58,0.6],"mo-w05-wajah-c":[0.52,0.35,0.62,0.64],"mo-w10-doa-c":[0.49,0.35,0.58,0.6],"mo-wake-sit":[0.63,0.14,0.54,0.9],"mo-wave":[0.41,0.7,0.41,0.7],"mo-wow":[0.43,0.77,0.43,0.77],"mo-yes":[0.43,0.51,0.43,0.51],"mo-yeyy":[0.56,0.33,0.53,0.4],"umi-cheer":[0.48,0.5,0.47,0.52],"umi-dua":[0.5,0.54,0.51,0.72],"umi-explain":[0.35,0.61,0.35,0.61],"umi-hold-quran":[0.47,0.56,0.49,0.6],"umi-hug-mo":[0.48,0.97,0.49,0.97],"umi-offer":[0.52,0.51,0.49,0.59],"umi-think":[0.45,0.64,0.52,0.79],"umi-wave":[0.55,0.47,0.5,0.58],"umi-welcome":[0.49,0.49,0.47,0.55]};
  /* which way a pose turns (1 = towards the right of the picture, -1 = left). With two or more people on a page, a pose turned
     away from the others is mirrored so they face each other (not when the page says right/left hand, not umi-hold-quran). */
  var FACE = {"adam-clap-cheer": 1, "adam-crouch-pat": 1, "adam-give-ball": 1, "adam-kneel-talk": 1, "adam-tennis-hit-forehand": 1, "ais-cheer-fist": 1, "ais-idea-point": 1,
    "ais-think-question": 1, "ais-watering-can": 1, "ais-wave-hello": 1, "umi-explain": 1, "mo-pose03": 1, "mo-yes": 1, "mo-wave": 1, "mo-idea": -1};
  function faceEachOther(p) {
    var cs = p.cast || []; if (cs.length < 2 || p.k === "cover" || /kanan|kiri|\b(right|left)\b/i.test(String(p.t && p.t.join(" ")))) return cs;
    var mid = 0; cs.forEach(function (c) { mid += c[1]; }); mid /= cs.length;
    return cs.map(function (c) { var f = FACE[c[0]]; if (!f || c[4] !== undefined || Math.abs(c[1] - mid) < 4) return c;
      var want = c[1] < mid ? 1 : -1; if (f === want) return c; c = c.slice(); c[4] = 1; return c; });
  }
  var AIR = {"ais-jump-joy": .06}, NOSH = {"mo-sleep-lie": 1, "mo-wake-sit": 1, "mo-bed-wave": 1, "mo-bed-dua": 1, "mo-bed-sleep": 1};
  var FIGAR = {"umi-dua-kneel":"245/398","abi-hug-mo":"272/461","mo-pose23":"310/521","mo-pose06":"321/483","abi-arms-open-welcome":"458/640","abi-dua-mat-kneel":"426/507","abi-idea-point-stand":"334/639","abi-kneel-arms-open":"390/436","abi-thumbs-up-stand":"216/587","abi-tie-shoes":"223/436","abi-wave-hello":"295/619","adam-clap-cheer":"402/640","adam-crouch-pat":"466/597","adam-give-ball":"274/619","adam-high-five-mo":"571/601","adam-kneel-talk":"452/597","adam-offer":"350/640","adam-proud-hands-hips":"352/640","adam-tennis-hit-forehand":"534/587","adam-tennis-hold-ball":"325/640","adam-tennis-win-fist":"405/606","ais-cheer-fist":"347/625","ais-heart-hands-smile":"299/613","ais-hug-cat":"372/489","ais-hug-kitten":"295/451","ais-idea-point":"349/640","ais-jump-joy":"388/557","ais-sad-tears":"278/500","ais-surprised":"320/640","ais-think-question":"315/582","ais-watering-can":"328/498","ais-wave-hello":"402/601","mo-idea":"313/601","mo-ok":"312/609","mo-pj":"189/360","mo-pose03":"308/596","mo-pose12":"308/479","mo-pose07":"335/600","mo-pose24":"319/600","mo-takbir-mat":"552/504","mo-thanks":"316/606","mo-w01-niat-c":"263/590","mo-w05-wajah-c":"262/590","mo-w10-doa-c":"263/590","mo-wake-sit":"401/502","mo-sleep-lie":"344/415","mo-bed-wave":"374/500","mo-bed-dua":"308/493","mo-bed-sleep":"364/499","mo-wave":"310/602","mo-wow":"281/605","mo-yes":"390/613","mo-yeyy":"401/590","umi-cheer":"240/596","umi-dua":"203/595","umi-explain":"311/600","umi-hold-quran":"197/593","umi-hug-mo":"279/352","umi-offer":"202/587","umi-think":"252/607","umi-wave":"222/585","umi-welcome":"244/594"};
  var BOOKS = {
    0: {
      id: "pagi", look: 1, title: ["Selamat Pagi, Mo!", "Good Morning, Mo!"], game: "doa-harian", task: "read", url: "babymo-doa-harian.html",
      gameName: ["Doa Harian", "Daily Du'as"], icon: "icons/games/doa-harian.svg",
      sticker: { id: "pagi-ceria", name: ["Pagi Ceria", "Happy Morning"], c1: "#FFD34D", c2: "#FF8A3D" },
      pages: [
        { k: "cover", bg: "bedroom", fx: 56, floor: 88, cast: [["mo-pj", 50, 36, "mo"]] },
        { k: "story", bg: "bedroom", fx: 42, bz: 1.8, by: 70, bgx: 1, fg: "quilt", fgcut: 78, floor: 71, cast: [["mo-wake-sit", 44, 20, "mo"]], props: [["duvet", "pink", 44, 1428, 64, 0, 0, 2]], star: [16, 52],
          t: ["Kukuruyuk! Matahari mengintip dari jendela kamar. Baby Mo membuka mata pelan-pelan.", "Cock-a-doodle-doo! The sun peeks in through the window. Baby Mo slowly opens his eyes."],
          s: ["Kukuruyuk! Mo bangun.", "Cock-a-doodle-doo! Mo wakes up."] },
        { k: "chant", bg: "bedroom", fx: 42, bz: 1.8, by: 62, bgx: 1, fg: "quilt", fgcut: 84.4, floor: 77.4, cast: [["mo-pose12", 45, 25, "mo"]], props: [["duvet", "pink", 45, 1408, 70, 0, 0, 2]], star: [86, 86],
          t: ["Sebelum turun dari kasur, Mo ingat pesan Umi: bangun tidur, baca doa dulu!", "Before getting out of bed, Mo remembers what Umi says: when you wake up, say a du'a first!"],
          s: ["Bangun tidur, baca doa dulu!", "Wake up, say a du'a first!"],
          ar: { a: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَمَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", m: ["Segala puji bagi Allah yang menghidupkan kami setelah mematikan kami.", "All praise to Allah who revived us after death."] },
          chant: ["Giliranmu! Ucapkan bersama Mo: Alhamdulillah!", "Your turn! Say it with Mo: Alhamdulillah!"] },
        { k: "story", bg: "living", fx: 46, floor: 93, cast: [["umi-wave", 30, 49.5, "umi"], ["mo-wave", 68, 27, "mo"]], star: [88, 46],
          t: ["Mo berganti baju dan berlari ke ruang tengah. “Selamat pagi, Sayang!” sapa Umi.", "Mo gets dressed and runs to the living room. “Good morning, sweetheart!” says Umi."],
          s: ["“Selamat pagi, Sayang!” kata Umi.", "“Good morning, sweetheart!” says Umi."] },
        { k: "choice", bg: "living", fx: 62, floor: 76, cast: [["umi-explain", 28, 34, "umi"], ["mo-idea", 70, 23, "mo"]], star: [12, 40],
          t: ["Mainan Mo ada di lantai. Mo ingin langsung main! Tapi pagi ini Umi mau mengajak Mo belajar doa pagi.", "Mo's toys are on the floor. Mo wants to play right away! But this morning Umi wants to learn the morning du'as with Mo."],
          s: ["Mo mau main. Tapi Umi mengajak belajar doa.", "Mo wants to play. But Umi says: let's learn du'as."],
          choice: { q: ["Apa yang Mo lakukan?", "What should Mo do?"], o: [
            { l: ["Main dulu, doanya nanti", "Play first, du'a later"], ok: false, r: ["Hmm, kalau main dulu, nanti Mo bisa lupa. Coba lagi!", "Hmm, if Mo plays first, Mo might forget. Try again!"] },
            { l: ["Belajar doa bersama Umi", "Learn du'as with Umi"], ok: true, r: ["Betul! Doa dulu, main kemudian.", "That's right! Du'a first, then play."] }], win: [["umi", "umi-cheer"], ["mo", "mo-yes"]] } },
        { k: "help", bg: "living", fx: 50, floor: 76, cast: [["umi-think", 26, 38, "umi"], ["mo-pose03", 68, 23, "mo"]], star: [90, 50],
          t: ["Ada banyak doa pagi. Tapi Mo masih sering lupa! {n}, maukah kamu membantu Mo membaca doa?", "There are lots of morning du'as, but Mo still forgets! {n}, will you help Mo read the du'as?"],
          s: ["Mo lupa doanya! {n}, bantu Mo, yuk!", "Mo forgot the du'as! {n}, help Mo!"] },
        { k: "story", bg: "living", fx: 40, floor: 93, cast: [["umi-hug-mo", 50, 32, "umi"]], star: [14, 62], cheer: 1,
          t: ["Hore! Berkat bantuanmu, Mo membaca doa dengan suara yang indah. Umi memeluk Mo erat-erat.", "Hooray! Thanks to you, Mo read the du'as so beautifully. Umi gives Mo a big hug."],
          s: ["Hore! Mo bisa! Umi memeluk Mo.", "Hooray! Mo did it! Umi hugs Mo."] },
        { k: "story", bg: "kitchen", fx: 50, bz: 1.25, by: 80, bgx: 1, fg: "table2", floor: 67.5, cast: [["mo-pose12", 52.6, 19, "mo"], ["umi-offer", 43, 45, "umi", 0, 1, 90]], props: [["chairT", 52.6, 14, 28.2], ["rice", 52.4, 32, 4.2, 0, 0, 0, 1]], star: [86, 40],
          t: ["Sarapan sudah siap! Sebelum makan, Mo membaca doa:", "Breakfast is ready! Before eating, Mo says:"],
          s: ["Sarapan! Mo membaca doa:", "Breakfast! Mo says:"],
          ar: { a: "بِسْمِ اللَّهِ", m: ["Dengan nama Allah.", "In the name of Allah."] } },
        { k: "story", bg: "kitchen", fx: 52, bz: 1.25, by: 80, bgx: 1, fg: "table2", fgcut: 69, floor: 73, cast: [["mo-pose07", 52.6, 24.5, "mo"]], props: [["chairT", 52.6, 14, 28.2], ["rice", 52.4, 32, 4.2, 0, 0, 0, 1]], star: [12, 56],
          t: ["Hap! Nasi goreng buatan Umi enak sekali. Mo makan dengan tangan kanan, pelan-pelan.", "Yum! Umi's fried rice is so tasty. Mo eats with the right hand, nice and slow."],
          s: ["Hap! Enak sekali!", "Yum! So tasty!"] },
        { k: "story", bg: "living", fx: 22, floor: 93, cast: [["umi-cheer", 36, 45, "umi"], ["mo-yeyy", 70, 27, "mo"]], star: [84, 34],
          t: ["“Setiap pagi adalah hadiah dari Allah,” kata Umi. “Terima kasih, ya Allah, untuk pagi yang indah!” seru Mo.", "“Every morning is a gift from Allah,” says Umi. “Thank you, Allah, for this beautiful morning!” Mo cheers."],
          s: ["“Terima kasih, ya Allah!” seru Mo.", "“Thank you, Allah!” Mo cheers."] },
        { k: "parent", title: ["Pagi Bersama Doa", "Mornings with Du'a"],
          tips: [["Baca doa bangun tidur bersama anak sebelum turun dari kasur, pelan-pelan dan sambil tersenyum.", "Say the waking-up du'a together before getting out of bed, slowly and with a smile."],
            ["Tempel satu doa di dekat meja makan. Biarkan anak yang mengingatkan semua orang: “Bismillah dulu!”", "Stick one du'a near the table. Let your child remind everyone: “Bismillah first!”"],
            ["Puji usahanya, bukan hafalannya: “Kamu ingat berdoa, MasyaAllah!”", "Praise the effort, not the memorising: “You remembered to make du'a, MashaAllah!”"]],
          talk: [["Doa apa yang Mo baca waktu bangun tidur?", "Which du'a did Mo say on waking up?"],
            ["Kenapa Mo belajar doa dulu sebelum main?", "Why did Mo learn the du'as before playing?"],
            ["Apa hadiah dari Allah pagi ini untukmu?", "What gift did Allah give you this morning?"]] },
        { k: "end" }
      ]
    }
  };

  if (W.BM_BOOKS) Object.keys(W.BM_BOOKS).forEach(function (k) { BOOKS[k] = W.BM_BOOKS[k]; });

  function soil(w, h) { return '<defs><linearGradient id="slG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A6238"/><stop offset="1" stop-color="#5E3A1E"/></linearGradient></defs>' +
    '<ellipse cx="' + w / 2 + '" cy="' + (h - 8) + '" rx="' + (w / 2 - 2) + '" ry="7" fill="#1F4A1A" opacity=".25"/><path d="M6 ' + (h - 10) + "Q" + w / 2 + " " + (h - 38) + " " + (w - 6) + " " + (h - 10) + "Q" + w / 2 + " " + (h - 2) + " 6 " + (h - 10) + 'Z" fill="url(#slG)"/>' +
    '<path d="M24 ' + (h - 18) + "Q" + w / 2 + " " + (h - 34) + " " + (w - 24) + " " + (h - 18) + '" fill="none" stroke="#B57A48" stroke-width="3" opacity=".6" stroke-linecap="round"/>'; }
  function leaf(x, y, rx, ry, rot, c1, c2) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + c1 + '" transform="rotate(' + rot + " " + x + " " + y + ')"/><path d="M' + (x - rx * .8) + " " + y + "H" + (x + rx * .8) + '" stroke="' + c2 + '" stroke-width="1.4" transform="rotate(' + rot + " " + x + " " + y + ')"/>'; }
  function chairSvg(c, E) { c = c || ["#F4789C", "#C94F76", "#F2A23A", "#C97A1E", "#A98BEA", "#7D62C9"];
      return '<defs><linearGradient id="chL" x1="0" x2="1"><stop offset="0" stop-color="' + c[3] + '"/><stop offset=".45" stop-color="' + c[2] + '"/><stop offset="1" stop-color="' + c[3] + '"/></linearGradient><linearGradient id="chB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[4] + '"/><stop offset="1" stop-color="' + c[5] + '"/></linearGradient><radialGradient id="chF" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3A2A40" stop-opacity=".28"/><stop offset="1" stop-color="#3A2A40" stop-opacity="0"/></radialGradient></defs>' +
        '<ellipse cx="65" cy="' + (177 + E) + '" rx="66" ry="7" fill="url(#chF)"/>' +
        '<path d="M16 14Q16 4 30 4H100Q114 4 114 14V70H104V22Q104 14 94 14H36Q26 14 26 22V70H16Z" fill="url(#chB)"/><path d="M24 9Q32 7 44 7" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>' +
        '<path d="M36 94L38 ' + (162 + E) + 'Q38 ' + (165 + E) + ' 41 ' + (165 + E) + 'H44Q47 ' + (165 + E) + ' 47 ' + (162 + E) + 'L47 94ZM94 94L92 ' + (162 + E) + 'Q92 ' + (165 + E) + ' 89 ' + (165 + E) + 'H86Q83 ' + (165 + E) + ' 83 ' + (162 + E) + 'L83 94Z" fill="' + c[3] + '" opacity=".75"/>' +
        '<path d="M14 92L10 ' + (174 + E) + 'Q10 ' + (178 + E) + ' 15 ' + (178 + E) + 'H20Q24 ' + (178 + E) + ' 24 ' + (174 + E) + 'L28 92Z" fill="url(#chL)"/><path d="M116 92L120 ' + (174 + E) + 'Q120 ' + (178 + E) + ' 115 ' + (178 + E) + 'H110Q106 ' + (178 + E) + ' 106 ' + (174 + E) + 'L102 92Z" fill="url(#chL)"/>' +
        '<path d="M6 80Q6 75 13 75H117Q124 75 124 80V88Q124 94 117 94H13Q6 94 6 88Z" fill="' + c[1] + '"/><path d="M8 78Q8 74 15 74H115Q122 74 122 78V82H8Z" fill="' + c[0] + '"/><path d="M16 77H70" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'; }
  /* drawn scenery props: [kind, x%, bottom%, height%, rotate°, arg]; viewBox → width from aspect-ratio */
  var PROPS = {
    // flower beds (Kebun Ais): a soil mound with five plants; bedWilt droops, bedBloom flowers
    bedWilt: [200, 96, function () { var h = soil(200, 96);
      [30, 64, 100, 136, 170].forEach(function (x, i) { var t = 54 + (i % 2) * 6;
        h += '<path d="M' + x + ' 82Q' + (x + 2) + " " + t + " " + (x + 14) + " " + (t - 4) + '" fill="none" stroke="#8E9A4C" stroke-width="4.5" stroke-linecap="round"/>' +
          leaf(x + 16, t + 4, 13, 6, 70, "#B8B25E", "#8E8A3E") + leaf(x - 6, t + 14, 12, 5.5, -40, "#A9A657", "#85803A") + leaf(x + 6, t + 20, 11, 5, 120, "#B3AD5A", "#8E8A3E"); });
      return h; }],
    bedBloom: [200, 116, function () { var h = soil(200, 116), c = [["#FF8DB8", "#E9447F"], ["#FFE27A", "#F2B21B"], ["#C3A2F0", "#8C62D6"], ["#FFB17A", "#F07A2A"], ["#FF8DB8", "#E9447F"]];
      [30, 64, 100, 136, 170].forEach(function (x, i) { var y = 30 + (i % 2) * 10, g = "fl" + i;
        h += '<path d="M' + x + ' 100V' + (y + 8) + '" stroke="#3E9E4A" stroke-width="4.5" stroke-linecap="round"/>' + leaf(x - 10, y + 44, 13, 6, -30, "#5CCB66", "#2F9A41") + leaf(x + 10, y + 34, 13, 6, 30, "#5CCB66", "#2F9A41") +
          '<defs><radialGradient id="' + g + '" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="' + c[i][0] + '"/><stop offset="1" stop-color="' + c[i][1] + '"/></radialGradient></defs>';
        for (var k = 0; k < 6; k++) { var an = k * Math.PI / 3 + i * .3; h += '<ellipse cx="' + (x + Math.cos(an) * 8).toFixed(1) + '" cy="' + (y + Math.sin(an) * 8).toFixed(1) + '" rx="7.5" ry="6.5" transform="rotate(' + (an * 57.3).toFixed(0) + " " + (x + Math.cos(an) * 8).toFixed(1) + " " + (y + Math.sin(an) * 8).toFixed(1) + ')" fill="url(#' + g + ')"/>'; }
        h += '<circle cx="' + x + '" cy="' + y + '" r="6" fill="#FFD84D"/><circle cx="' + (x - 1.6) + '" cy="' + (y - 1.8) + '" r="2.2" fill="#FFF6C0"/>'; });
      return h; }],
    // a kids' tennis net: round posts, a sagging mesh and a white band
    net: [300, 96, function () { var h = '<defs><linearGradient id="ntP" x1="0" x2="1"><stop offset="0" stop-color="#B9BFCC"/><stop offset=".45" stop-color="#FFFFFF"/><stop offset="1" stop-color="#9DA4B4"/></linearGradient><clipPath id="ntC"><path d="M14 16Q150 24 286 16V80H14Z"/></clipPath></defs>' +
        '<ellipse cx="150" cy="88" rx="146" ry="7" fill="#1F4A1A" opacity=".22"/><g clip-path="url(#ntC)"><rect x="14" y="14" width="272" height="68" fill="#2A3A4A" opacity=".18"/>';
      for (var x = 20; x < 286; x += 9) h += '<path d="M' + x + ' 14V82" stroke="#F4F6FA" stroke-width="1.3" opacity=".75"/>';
      for (var y = 26; y < 82; y += 8) h += '<path d="M14 ' + y + "Q150 " + (y + 6) + " 286 " + y + '" fill="none" stroke="#F4F6FA" stroke-width="1.3" opacity=".75"/>';
      return h + '</g><path d="M14 16Q150 24 286 16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M14 18Q150 26 286 18" fill="none" stroke="#C9CFDA" stroke-width="2"/>' +
        '<rect x="6" y="8" width="11" height="80" rx="5.5" fill="url(#ntP)"/><rect x="283" y="8" width="11" height="80" rx="5.5" fill="url(#ntP)"/><circle cx="11.5" cy="8" r="6.5" fill="#FF8A3D"/><circle cx="288.5" cy="8" r="6.5" fill="#FF8A3D"/><circle cx="9.5" cy="6" r="2" fill="#FFD2B0"/><circle cx="286.5" cy="6" r="2" fill="#FFD2B0"/>'; }],
    ball: [40, 40, function () { return '<defs><radialGradient id="tbB" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#F4FF8A"/><stop offset=".65" stop-color="#C9E43A"/><stop offset="1" stop-color="#94B01C"/></radialGradient></defs>' +
      '<circle cx="20" cy="20" r="17" fill="url(#tbB)"/><path d="M7 9Q19 20 7 31M33 9Q21 20 33 31" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".95"/><ellipse cx="14" cy="12" rx="5" ry="3" fill="#fff" opacity=".45" transform="rotate(-30 14 12)"/>'; }],
    bowl: [100, 54, function () { return '<defs><linearGradient id="pbB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DBBF5"/><stop offset="1" stop-color="#3D82D6"/></linearGradient><radialGradient id="pbK" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#E9A35C"/><stop offset="1" stop-color="#A9652A"/></radialGradient></defs>' +
      '<ellipse cx="50" cy="48" rx="46" ry="6" fill="#1F4A1A" opacity=".22"/><path d="M6 18Q8 46 50 46T94 18Z" fill="url(#pbB)"/><ellipse cx="50" cy="18" rx="44" ry="10" fill="#5FA3EC"/><ellipse cx="50" cy="19" rx="38" ry="7.5" fill="#2F6FBF"/>' +
      [[36, 17], [46, 14], [56, 17], [64, 15], [42, 20], [52, 20], [60, 20], [30, 19]].map(function (d) { return '<ellipse cx="' + d[0] + '" cy="' + d[1] + '" rx="5" ry="3.6" fill="url(#pbK)"/>'; }).join("") +
      '<path d="M14 30Q50 42 86 30" fill="none" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/><path d="M42 33l3 3 6-6" fill="none" stroke="#fff" stroke-width="0"/>'; }],
    drops: [80, 60, function () { var h = '<defs><radialGradient id="wdG" cx=".35" cy=".55" r=".7"><stop offset="0" stop-color="#E6F7FF"/><stop offset=".5" stop-color="#8FD6FF"/><stop offset="1" stop-color="#3FA7F0"/></radialGradient></defs>';
      [[14, 20, 1], [40, 8, .8], [64, 26, 1.1], [30, 44, .9], [56, 50, .7]].forEach(function (d) { h += '<g transform="translate(' + d[0] + " " + d[1] + ") scale(" + d[2] + ')"><path d="M0 -8Q7 2 6 7A6 6 0 0 1 -6 7Q-7 2 0 -8Z" fill="url(#wdG)"/><ellipse cx="-2" cy="4" rx="1.6" ry="2.4" fill="#fff" opacity=".85"/></g>'; }); return h; }],
    // a toddler bed in two layers: bedBack (headboard, mattress, pillow) goes behind the figure, bedFront (the quilt) in front (prop flag 1)
    bedBack: [300, 190, function () { return '<defs><linearGradient id="bbH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD3F7"/><stop offset="1" stop-color="#5E9FD6"/></linearGradient>' +
      '<linearGradient id="bbM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE5F2"/></linearGradient><radialGradient id="bbP" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#F1F4FA"/><stop offset="1" stop-color="#D5DDEA"/></radialGradient></defs>' +
      '<path d="M44 128V44Q44 8 150 8T256 44V128Z" fill="url(#bbH)"/><path d="M62 124V52Q62 26 150 26T238 52V124Z" fill="#B9E0FA" opacity=".7"/><path d="M150 38l6 12 13 2-9.5 9 2.3 13-11.8-6.2-11.8 6.2 2.3-13-9.5-9 13-2z" fill="#FFE27A"/>' +
      '<path d="M54 22Q150 -2 246 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>' +
      '<rect x="14" y="104" width="272" height="66" rx="22" fill="url(#bbM)"/><path d="M26 112Q150 98 274 112" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M96 116Q90 84 118 80Q150 74 184 80Q212 84 206 116Q150 126 96 116Z" fill="url(#bbP)"/><path d="M112 88Q150 82 190 88" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="22" y="160" width="12" height="28" rx="5" fill="#C98A55"/><rect x="266" y="160" width="12" height="28" rx="5" fill="#C98A55"/>'; }],
    bedFront: [300, 118, function (c) { c = c || "#FF9EC4"; var dots = "", id = "bfQ" + c.replace(/\W/g, "");
      for (var i = 0; i < 9; i++) for (var j = 0; j < 3; j++) dots += '<path transform="translate(' + (30 + i * 30 + (j % 2) * 15) + " " + (32 + j * 24) + ') scale(.9)" d="M0-6l1.8 3.7 4 .6-2.9 2.8.7 4L0 3.2-3.6 5.1l.7-4-2.9-2.8 4-.6z" fill="#fff" opacity=".8"/>';
      return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".82"/></linearGradient><linearGradient id="bfS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3A1A40" stop-opacity=".28"/></linearGradient></defs>' +
        '<path d="M6 22Q40 8 80 16T150 14T220 16T294 22L298 100Q150 116 2 100Z" fill="url(#' + id + ')"/>' + dots +
        '<path d="M6 22Q40 8 80 16T150 14T220 16T294 22L296 34Q150 22 4 34Z" fill="#fff" opacity=".92"/><path d="M40 42Q150 54 262 42" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M2 60L298 60L298 100Q150 116 2 100Z" fill="url(#bfS)"/><rect x="0" y="98" width="300" height="18" rx="8" fill="#C98A55"/><rect x="0" y="98" width="300" height="5" rx="2.5" fill="#E2A673"/>'; }],
    // a kids' tennis racket (held in a hand via a cast entry's hold spec, or lying on the lawn)
    racket: [60, 150, function () { var h = '<defs><linearGradient id="rkF" x1="0" x2="1"><stop offset="0" stop-color="#FF7A3D"/><stop offset=".5" stop-color="#FFB347"/><stop offset="1" stop-color="#E8590C"/></linearGradient><clipPath id="rkC"><ellipse cx="30" cy="40" rx="22" ry="30"/></clipPath></defs>' +
        '<rect x="26" y="74" width="8" height="18" rx="3" fill="#E8590C"/><rect x="25" y="92" width="10" height="52" rx="5" fill="#2E4A7A"/><path d="M25.5 100h9M25.5 110h9M25.5 120h9M25.5 130h9" stroke="#4E6FA8" stroke-width="2"/>' +
        '<ellipse cx="30" cy="40" rx="22" ry="30" fill="rgba(255,255,255,.16)"/><g clip-path="url(#rkC)" stroke="#fff" stroke-width="1.4" opacity=".9">';
      for (var x = 12; x < 50; x += 6) h += '<path d="M' + x + ' 8V72"/>';
      for (var y = 14; y < 70; y += 6) h += '<path d="M6 ' + y + 'H54"/>';
      return h + '</g><ellipse cx="30" cy="40" rx="24" ry="32" fill="none" stroke="url(#rkF)" stroke-width="5.5"/><ellipse cx="24" cy="24" rx="5" ry="9" fill="#fff" opacity=".35" transform="rotate(-20 24 24)"/>'; }],
    // a kids' tennis court seen from the side, net built in (so court and net always line up):
    // blue surface with a green apron, white lines, the net slanting from the far sideline to the near one
    court: [400, 100, function () {
      var P = function (u, v) { return [((90 + 280 * u) * (1 - v) + (4 + 392 * u) * v).toFixed(1), (30 + v * 64).toFixed(1)]; };
      var pt = function (u, v) { return P(u, v).join(" "); }, ln = function (a, b, c, d, w) { return '<path d="M' + pt(a, b) + "L" + pt(c, d) + '" stroke="#fff" stroke-width="' + (w || 2.4) + '" stroke-linecap="round"/>'; };
      var h = '<defs><linearGradient id="ctS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FA6E0"/><stop offset="1" stop-color="#3F7FCB"/></linearGradient>' +
        '<linearGradient id="ctA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CC46E"/><stop offset="1" stop-color="#5DAE55"/></linearGradient></defs>';
      h += '<path d="M' + pt(-.05, -.1) + "L" + pt(1.05, -.1) + "L" + pt(1.05, 1.08) + "L" + pt(-.05, 1.08) + 'Z" fill="url(#ctA)"/>';   // grass apron
      h += '<path d="M' + pt(0, 0) + "L" + pt(1, 0) + "L" + pt(1, 1) + "L" + pt(0, 1) + 'Z" fill="url(#ctS)"/>';
      h += ln(0, 0, 1, 0, 2) + ln(0, 1, 1, 1, 3) + ln(0, 0, 0, 1, 2.6) + ln(1, 0, 1, 1, 2.6) + ln(0, .12, 1, .12, 1.6) + ln(0, .88, 1, .88, 2.2) +   // outline + doubles alleys
        ln(.25, .12, .25, .88, 2) + ln(.75, .12, .75, .88, 2) + ln(.25, .5, .75, .5, 2);   // service lines + centre line
      // the net: posts just outside the sidelines, taller nearer the viewer
      var f = P(.5, -.05), n = P(.5, 1.05), fh = 11, nh = 24;
      h += '<path d="M' + f[0] + " " + (+f[1] + 1) + "L" + n[0] + " " + (+n[1] + 1) + "L" + (n[0] - 14) + " " + (+n[1] + 4) + "L" + (f[0] - 6) + " " + (+f[1] + 2) + 'Z" fill="#000" opacity=".14"/>';   // its shadow
      h += '<path d="M' + f[0] + " " + f[1] + "L" + n[0] + " " + n[1] + "L" + n[0] + " " + (n[1] - nh) + "L" + f[0] + " " + (f[1] - fh) + 'Z" fill="#2A3442" opacity=".55"/>';
      for (var k = 1; k < 12; k++) { var t = k / 12, x = (+f[0] + (n[0] - f[0]) * t).toFixed(1), yb = (+f[1] + (n[1] - f[1]) * t), hh = fh + (nh - fh) * t;
        h += '<path d="M' + x + " " + yb.toFixed(1) + "V" + (yb - hh).toFixed(1) + '" stroke="#fff" stroke-width=".7" opacity=".6"/>'; }
      for (var r = 1; r < 4; r++) { var q = r / 4; h += '<path d="M' + f[0] + " " + (f[1] - fh * q).toFixed(1) + "L" + n[0] + " " + (n[1] - nh * q).toFixed(1) + '" stroke="#fff" stroke-width=".7" opacity=".6"/>'; }
      h += '<path d="M' + f[0] + " " + (f[1] - fh) + "L" + n[0] + " " + (n[1] - nh) + '" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>';
      h += '<path d="M' + f[0] + " " + f[1] + "V" + (f[1] - fh - 1) + "M" + n[0] + " " + n[1] + "V" + (n[1] - nh - 1) + '" stroke="#C9D0DC" stroke-width="3" stroke-linecap="round"/>';
      return h; }],
    // a watering can the child drags onto the flower bed (Kebun Ais)
    can: [120, 90, function () { return '<defs><linearGradient id="wcB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FD8FF"/><stop offset="1" stop-color="#2F9BE0"/></linearGradient></defs>' +
        '<ellipse cx="58" cy="86" rx="40" ry="4" fill="#000" opacity=".15"/><path d="M86 52 116 22l3 4-26 34z" fill="#2F9BE0"/><ellipse cx="117" cy="23" rx="6" ry="8" transform="rotate(40 117 23)" fill="#1C7FC4"/>' +
        '<path d="M26 40h62l-4 44H30z" fill="url(#wcB)"/><rect x="22" y="34" width="70" height="9" rx="4.5" fill="#1C7FC4"/><path d="M36 34C36 6 78 6 78 34" fill="none" stroke="#1C7FC4" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M36 50h10v26h-6z" fill="#fff" opacity=".35"/><circle cx="60" cy="62" r="8" fill="#FFD84D"/><circle cx="60" cy="62" r="3.5" fill="#FF8A3D"/>'; }],
    // a little bedside lamp: tap it and the room goes dark (Cerita Mo chapter 7)
    lamp: [70, 110, function () { return '<defs><radialGradient id="lpG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".9"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs>' +
        '<circle class="lp-glow" cx="35" cy="34" r="34" fill="url(#lpG)"/><path class="lp-shade" d="M16 12h38l10 38H6z" fill="#FFD77A" stroke="#E8A93A" stroke-width="2"/><rect x="31" y="50" width="8" height="40" rx="3" fill="#C98A4B"/>' +
        '<ellipse cx="35" cy="96" rx="22" ry="8" fill="#A86A33"/><ellipse cx="35" cy="93" rx="22" ry="7" fill="#C98A4B"/>'; }],
    // a kids' chair seen from the front, behind the table: a seated Mo sits on its seat (seat top at y 75 of 180), legs on the floor
    chair: [130, 180, function (c) { return chairSvg(c, 0); }],
    // the same kids' chair with longer legs: a higher seat, for a small Mo at the table
    chairT: [130, 230, function (c) { return chairSvg(c, 50); }],
    // a plate of nasi goreng with a fried egg (Selamat Pagi breakfast)
    rice: [120, 56, function () { return '<defs><radialGradient id="rcR" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#F2B661"/><stop offset="1" stop-color="#C9792E"/></radialGradient></defs>' +
        '<ellipse cx="60" cy="44" rx="56" ry="11" fill="#E6EBF3"/><ellipse cx="60" cy="41" rx="50" ry="9" fill="#fff"/><path d="M22 40C24 18 44 10 60 10S96 18 98 40Z" fill="url(#rcR)"/>' +
        '<g fill="#E9A04F" opacity=".8"><circle cx="40" cy="30" r="2"/><circle cx="52" cy="22" r="2"/><circle cx="74" cy="26" r="2"/><circle cx="84" cy="34" r="2"/><circle cx="62" cy="32" r="2"/></g>' +
        '<circle cx="46" cy="27" r="2.4" fill="#5DBB63"/><circle cx="80" cy="30" r="2.4" fill="#5DBB63"/><circle cx="66" cy="20" r="2" fill="#E8553E"/>' +
        '<path d="M52 16c-6-9 10-14 18-8 9-1 12 9 4 12-6 4-18 4-22-4z" fill="#fff"/><circle cx="62" cy="13" r="5" fill="#FFC531"/><circle cx="60.5" cy="11.5" r="1.6" fill="#FFF3B8"/>'; }],
    // the little step stool a child stands on at the sink
    stool: [120, 70, function () { return '<defs><linearGradient id="stT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E3E7EF"/></linearGradient></defs>' +
      '<path d="M8 24L14 68H34L38 34H82L86 68H106L112 24Z" fill="#F4F6FA"/><path d="M38 34H82L86 68" fill="none" stroke="#C9D0DC" stroke-width="3"/>' +
      '<rect x="2" y="8" width="116" height="20" rx="9" fill="url(#stT)"/><path d="M60 12l3.5 7 7.7 1.1-5.6 5.4 1.3 7.7L60 29.6l-6.9 3.6 1.3-7.7-5.6-5.4 7.7-1.1z" fill="#FFC93C" transform="translate(0 -6) scale(1 .75)"/>'; }],
    card: [60, 74, function (l, c) { return '<rect x="3" y="3" width="54" height="68" rx="10" fill="#fff" stroke="' + (c || "#17A86B") + '" stroke-width="4"/><text x="30" y="52" text-anchor="middle" font-size="40" fill="' + (c || "#17A86B") + '" font-family="Scheherazade New,Amiri,serif">' + l + "</text>"; }]
  };
  /* "look" books: the figures take the room's light. LIGHT[bg] = [angle of the light (deg, CSS gradient), lit colour, shade colour, cast-shadow skew]
     a soft-light wash masked to the figure's own outline, a thin rim of window light, and a soft shadow thrown on the floor */
  var LIGHT = { bedroom: [115, "rgba(255,226,178,.45)", "#4A5A8C", -38], living: [110, "rgba(255,228,184,.45)", "#5E4E7E", -40], kitchen: [150, "rgba(255,240,206,.45)", "#4E5F8C", 28] };
  // which part of a figure shows: in-bed / behind-table figures are cut at p.fgcut; a cast entry's 9th item (page y) shows only
  // what is below it (the crossed legs of a seated pose under a table, joined to another pose's upper body above the tabletop)
  function figClip(c, p, floor) {
    if (c[8] != null) return "inset(" + Math.max(0, (c[8] - (floor - c[2])) / c[2] * 100).toFixed(1) + "% 0 0 0)";
    return p.fgcut && !c[5] ? "inset(0 0 " + Math.max(0, (floor - p.fgcut) / c[2] * 100).toFixed(1) + "% 0)" : "";
  }
  function lit(c, p, floor, lk) {
    var src = "url(" + FIG + c[0] + ".webp)", a = c[4] ? 360 - lk[0] : lk[0];
    var clip = figClip(c, p, floor); clip = clip ? "clip-path:" + clip + ";" : "";
    var t = '<i class="bk-tint" style="' + clip + "-webkit-mask-image:" + src + ";mask-image:" + src + ";background:linear-gradient(" + a + "deg," + lk[1] + " 0%,rgba(128,128,128,0) 45%," + lk[2] + ' 100%)"></i>';
    if ((p.fg && !c[5]) || NOSH[c[0]] || AIR[c[0]]) return t;
    return t + '<img class="bk-cs" src="' + FIG + c[0] + '.webp" alt="" aria-hidden="true" draggable="false" style="transform:skewX(' + (c[4] ? -lk[3] : lk[3]) + 'deg) scaleY(.2)">';
  }
  // something held in a figure's hand: cast entry c[7] = [prop, x%, y% of the figure box, height % of the figure, rotate°]
  function hold(c) {
    var q = c[7], P = q && PROPS[q[0]]; if (!P) return "";
    return '<div class="bk-hold" style="left:' + (c[4] ? 100 - q[1] : q[1]) + "%;top:" + q[2] + "%;height:" + q[3] + "%;aspect-ratio:" + P[0] + "/" + P[1] + ";transform:translate(-50%,-50%) rotate(" + (c[4] ? -(q[4] || 0) : (q[4] || 0)) + 'deg)"><svg viewBox="0 0 ' + P[0] + " " + P[1] + '" aria-hidden="true">' + P[2](q[5], q[6]) + "</svg></div>";
  }
  /* a Dreamtime-style quilt tucked over someone in one of the bedroom picture's beds (owner, 24 Dec 2026: "Mo on bed feels weird").
     q = ["duvet", bed, x (picture %), cuff y (picture px of 2160), half width (px), 0, 0, 2]; drawn in picture pixels so it
     sits exactly on that bed's mattress at any zoom; flag 2 = over the in-bed figure but behind anyone standing in front. */
  var BEDS = { pink: { l: 1452, r: 1928, b: 1436, f: 1518, c: ["#F59AC0", "#FFC2DB", "#fff", "#FFE6F1", "#B8487C"] },
    green: { l: 2082, r: 2615, b: 1424, f: 1497, c: ["#7462E6", "#9C8DF7", "#FFD36B", "#FFF3D6", "#2A1C86"] } };
  function duvet(q, p) {
    var B = BEDS[q[1]]; if (!B) return "";
    var zc = SCN[p.bg] || {}, bz = p.bz || zc.z || 1, by = p.by != null ? p.by : 50, PW = 3840, PH = 2160;
    var mx = q[2] / 100 * PW, cuff = q[3], hw = q[4] || 70, yb = B.b + 12, L = B.l - 8, Rr = B.r + 8, hemY = B.f + 30;
    var x0 = B.l - 40, x1 = B.r + 40, y0 = cuff - 40, y1 = hemY + 50, c = B.c, id = "dv" + q[1] + Math.round(mx);
    function bump(x) { return Math.exp(-Math.pow(Math.abs(x - mx) / (hw * 1.18), 2.4)); }
    // the soft top edge: a body-shaped rise over Mo, a lazy wave elsewhere (no stiff scallops)
    function ty(x, off) { var g = bump(x); return yb - (yb - cuff) * g + 2.6 * Math.sin(x / 41 + 0.7) + 1.6 * Math.sin(x / 17) * (1 - g) + off * (0.6 + 0.4 * g); }
    function hy(x) { var u = x - B.l, v = B.r - x; return hemY + 5 * Math.sin(u / 47) + 3 * Math.sin(u / 19 + 2) + 20 * Math.exp(-Math.pow(u / 46, 2)) + 20 * Math.exp(-Math.pow(v / 46, 2)); }
    function line(fn, a0, a1, mv) { var d = "", N = 48; for (var i = 0; i <= N; i++) { var x = a0 + (a1 - a0) * i / N; d += (i || mv === false ? " L" : "M") + x.toFixed(1) + " " + fn(x).toFixed(1); } return d; }
    function edge(off) { return line(function (x) { return ty(x, off); }, L, Rr); }
    function back(off) { return line(function (x) { return ty(x, off); }, Rr, L, false); }
    var th = function (x) { return 22 + 8 * bump(x) + 2 * Math.sin(x / 23); };
    var cuffBot = line(function (x) { return ty(x, 0) + th(x); }, Rr, L, false);
    var body = edge(0) + " Q" + (Rr + 10) + " " + ((yb + hemY) / 2) + " " + (Rr + 6) + " " + hy(Rr).toFixed(1) + line(hy, Rr, L, false) + " Q" + (L - 10) + " " + ((yb + hemY) / 2) + " " + L + " " + ty(L, 0).toFixed(1) + " Z";
    var te = (B.f - cuff) / (y1 - cuff);
    var pat = '<pattern id="' + id + 'P" patternUnits="userSpaceOnUse" width="56" height="56" patternTransform="translate(' + mx.toFixed(0) + " " + cuff + ') rotate(4)"><rect width="56" height="56" fill="' + c[0] + '"/><path d="M0 0L56 56M56 0L0 56" stroke="' + c[1] + '" stroke-width="1.6" opacity=".35"/>' +
      '<path transform="translate(28 28) scale(1.1)" d="M0-10.5l2.1 4.6 5 .5-3.7 3.4 1 4.9L0 0.4-4.4 2.9l1-4.9-3.7-3.4 5-.5Z" fill="' + c[2] + '" opacity=".9"/><circle cx="0" cy="0" r="3" fill="' + c[3] + '" opacity=".8"/><circle cx="56" cy="0" r="3" fill="' + c[3] + '" opacity=".8"/><circle cx="0" cy="56" r="3" fill="' + c[3] + '" opacity=".8"/><circle cx="56" cy="56" r="3" fill="' + c[3] + '" opacity=".8"/></pattern>';
    var defs = "<defs>" + pat + '<filter id="' + id + 'B" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter><filter id="' + id + 'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<clipPath id="' + id + 'K"><path d="' + body + '"/></clipPath>' +
      '<linearGradient id="' + id + 'S" gradientUnits="userSpaceOnUse" x1="0" y1="' + cuff + '" x2="0" y2="' + y1 + '"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="' + (te * .45).toFixed(3) + '" stop-color="#fff" stop-opacity="0"/><stop offset="' + (te - .04).toFixed(3) + '" stop-color="#fff" stop-opacity=".16"/><stop offset="' + (te + .02).toFixed(3) + '" stop-color="#fff" stop-opacity=".2"/><stop offset="' + (te + .12).toFixed(3) + '" stop-color="' + c[4] + '" stop-opacity=".3"/><stop offset="1" stop-color="' + c[4] + '" stop-opacity=".55"/></linearGradient>' +
      '<linearGradient id="' + id + 'X" gradientUnits="userSpaceOnUse" x1="' + L + '" y1="0" x2="' + Rr + '" y2="0"><stop offset="0" stop-color="' + c[4] + '" stop-opacity=".3"/><stop offset=".12" stop-color="' + c[4] + '" stop-opacity="0"/><stop offset=".88" stop-color="' + c[4] + '" stop-opacity="0"/><stop offset="1" stop-color="' + c[4] + '" stop-opacity=".34"/></linearGradient>' +
      '<linearGradient id="' + id + 'C" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".6" stop-color="#F6F1FC"/><stop offset="1" stop-color="#DCD3EE"/></linearGradient></defs>';
    var mid = (yb + B.f) / 2, k = hw * 0.85;
    // soft shapes inside the quilt, clipped to it: knees lump in front of Mo, sagging folds to the corners, the rolled front edge
    var soft = '<g clip-path="url(#' + id + 'K)">' +
      '<ellipse cx="' + (mx + 10) + '" cy="' + (mid + 4) + '" rx="' + (k * 1.25) + '" ry="26" fill="#fff" opacity=".16" filter="url(#' + id + 'B)"/>' +
      '<ellipse cx="' + (mx + 14) + '" cy="' + (mid + 30) + '" rx="' + (k * 1.2) + '" ry="14" fill="' + c[4] + '" opacity=".2" filter="url(#' + id + 'B)"/>' +
      '<g fill="none" stroke-linecap="round" filter="url(#' + id + 'b)">' +
      '<path stroke="' + c[4] + '" stroke-opacity=".22" stroke-width="9" d="M' + (mx - k) + " " + (cuff + 40) + " C" + (mx - k * 1.3) + " " + (yb + 20) + " " + (B.l + 110) + " " + (B.f - 10) + " " + (B.l + 50) + " " + (hemY + 18) + '"/>' +
      '<path stroke="#fff" stroke-opacity=".16" stroke-width="7" d="M' + (mx - k + 12) + " " + (cuff + 44) + " C" + (mx - k * 1.3 + 14) + " " + (yb + 24) + " " + (B.l + 126) + " " + (B.f - 6) + " " + (B.l + 70) + " " + (hemY + 18) + '"/>' +
      '<path stroke="' + c[4] + '" stroke-opacity=".2" stroke-width="9" d="M' + (mx + k) + " " + (cuff + 42) + " C" + (mx + k * 1.4) + " " + (yb + 22) + " " + (B.r - 120) + " " + (B.f - 8) + " " + (B.r - 54) + " " + (hemY + 18) + '"/>' +
      '<path stroke="' + c[4] + '" stroke-opacity=".16" stroke-width="7" d="M' + (mx + k * 2.1) + " " + (yb + 6) + " Q" + (mx + k * 2.4) + " " + (B.f - 4) + " " + (mx + k * 2.2) + " " + (hemY + 10) + '"/>' +
      '<path stroke="#fff" stroke-opacity=".32" stroke-width="8" d="' + line(function (x) { return B.f - 3 + 4 * Math.sin((x - B.l) / 47); }, B.l + 14, B.r - 14) + '"/>' +
      '<path stroke="' + c[4] + '" stroke-opacity=".22" stroke-width="10" d="' + line(function (x) { return B.f + 12 + 4 * Math.sin((x - B.l) / 47); }, B.l + 20, B.r - 20) + '"/></g>' +
      '<path d="' + line(function (x) { return ty(x, 0) + th(x); }, L, Rr) + line(function (x) { return ty(x, 0) + th(x) + 16; }, Rr, L, false) + ' Z" fill="' + c[4] + '" opacity=".26" filter="url(#' + id + 'b)"/></g>';
    var svg = defs + '<path d="' + body + '" fill="url(#' + id + 'P)"/><path d="' + body + '" fill="url(#' + id + 'S)"/><path d="' + body + '" fill="url(#' + id + 'X)"/>' + soft +
      '<path d="' + edge(0) + cuffBot + ' Z" fill="url(#' + id + 'C)"/>' +
      '<path d="' + line(function (x) { return ty(x, 0) + th(x) - 3; }, L + 10, Rr - 10) + '" fill="none" stroke="#C9BEE6" stroke-width="2.4" opacity=".7"/>' +
      '<path d="' + line(function (x) { return ty(x, 3); }, mx - hw * 1.3, mx + hw * 0.9) + '" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85" filter="url(#' + id + 'b)"/>';
    var top = by * (1 - bz) + bz * 100 * y0 / PH, bot = by * (1 - bz) + bz * 100 * y1 / PH;
    var lx = bgX(p, (x0 + x1) / 2 / PW * 100);
    return '<div class="bk-dvl"><div class="bk-duvet" style="left:' + lx + "%;bottom:" + (100 - bot).toFixed(2) + "%;height:" + (bot - top).toFixed(2) + "%;aspect-ratio:" + (x1 - x0) + "/" + (y1 - y0) + '"><svg viewBox="' + x0 + " " + y0 + " " + (x1 - x0) + " " + (y1 - y0) + '" aria-hidden="true" style="overflow:visible">' + svg + "</svg></div></div>";
  }
  function prop(q, p) {
    if (q[0] === "duvet") return duvet(q, p);
    if (p && p.bgx) { q = q.slice(); q[1] = bgX(p, q[1]); }
    if (q[0] === "icon" && q[6] === "bub") return '<div class="bk-prop bk-bub" style="left:' + q[1] + "%;bottom:" + q[2] + "%;height:" + (q[3] * 1.5) + '%;aspect-ratio:1.15"><img src="' + q[5] + '" alt=""></div>';
    if (q[0] === "icon") return '<img class="bk-prop" src="' + q[5] + '" alt="" style="left:' + q[1] + "%;bottom:" + q[2] + "%;height:" + q[3] + "%;aspect-ratio:1;transform:translateX(-50%) rotate(" + (q[4] || 0) + 'deg)">';
    var P = PROPS[q[0]]; if (!P) return "";
    return '<div class="bk-prop" data-k="' + q[0] + '"' + (q[0] === "card" ? ' data-l="' + q[5] + '"' : "") + ' style="left:' + q[1] + "%;bottom:" + q[2] + "%;height:" + q[3] + "%;aspect-ratio:" + P[0] + "/" + P[1] + ";transform:translateX(-50%) rotate(" + (q[4] || 0) + 'deg)"><svg viewBox="0 0 ' + P[0] + " " + P[1] + '" aria-hidden="true">' + P[2](q[5], q[6]) + "</svg></div>";
  }
  function nightSky(bg) {
    // indoors (every night page so far) the room just gets darker: no sky moon/stars painted on the walls
    if (!/^(garden|yard|pets|farm|house)$/.test(bg || "")) return '<div class="bk-night"></div>';
    var st = "", pts = [[12, 10], [26, 22], [70, 8], [86, 20], [58, 26], [40, 6], [92, 34], [8, 32]];
    pts.forEach(function (p, i) { st += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 ? 0.7 : 1.1) + '" fill="#FFF6C8" style="animation-delay:' + (i * 0.4) + 's"/>'; });
    return '<div class="bk-night"></div><svg class="bk-sky" viewBox="0 0 100 40" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><circle cx="80" cy="12" r="5" fill="#FFF3B0"/><circle cx="82.4" cy="10.6" r="4.4" fill="#2A2C6A"/>' + st + "</svg>";
  }

  /* lines Mo says that aren't in a page */
  var UI = {
    find: ["Cari bintang kecil di setiap halaman!", "Find the little star on every page!"],
    found: ["Ketemu!", "Found it!"],
    great: ["Hebat!", "Great job!"],
    back: ["Kamu berhasil membantu Mo! Ayo lanjut.", "You helped Mo! Let's keep reading."],
    end: ["Tamat! Kamu dapat stiker baru.", "The end! You got a new sticker."],
    mo: ["Halo!", "Hello!"], umi: ["Assalamu'alaikum, Sayang!", "Assalamu'alaikum, sweetheart!"],
    ais: ["Hai, aku Ais!", "Hi, I'm Ais!"], adam: ["Ayo semangat!", "Let's go!"], abi: ["Assalamu'alaikum, Nak!", "Assalamu'alaikum, my dear!"]
  };

  /* ── narration: Mo's recorded clip if there is one, else the phone voice; the words light up ── */
  var ss = W.speechSynthesis, tick = 0, cur = null, seq = null;
  function stop() { clearInterval(tick); tick = 0; cur = null; seq = null; try { if (duaA) duaA.pause(); } catch (e) {} try { ss && ss.cancel(); } catch (e) {} D.querySelectorAll(".bk-w.on").forEach(function (w) { w.classList.remove("on"); }); }
  function spokenOf(t) {
    var n = kidName();
    return String(t).replace(/\{n\},\s*/g, "").replace(/\{n\}/g, L("kamu", "you")).replace(/(^\s*|[.!?…]\s+)(\p{Ll})/gu, function (m, b, c) { return b + c.toUpperCase(); }) || "";
  }
  function speakSeq(items, done, force) {
    stop();
    if ((R && !R.sound && !force) || muted() || !ss || !W.SpeechSynthesisUtterance || !items.length) { paintPP(); if (done) done(); return; }
    var i = 0, me = {}; cur = me; seq = { items: items, done: done, at: 0 };
    function next() {
      if (cur !== me) return;
      if (i >= items.length) { clearInterval(tick); tick = 0; cur = null; seq = null; paintPP(); if (done) done(); return; }
      seq.at = i;
      var it = items[i++], u = new SpeechSynthesisUtterance(it.t), words = it.el ? it.el.querySelectorAll(".bk-w") : [], t0 = 0;
      u.lang = it.lang || (en() ? "en-US" : "id-ID"); u.rate = it.lang === "ar-SA" ? 0.8 : (slowPref() ? 0.74 : 0.92);
      if (slowPref()) u.bmRate = 0.85;                       // Mo's recorded clips play a little slower too
      var bd = -1, said = String(it.t || "").length || 1;  // word boundaries from the voice engine (Safari), when it sends them
      var total = 0, ends = []; for (var w = 0; w < words.length; w++) { total += words[w].textContent.length + 1; ends.push(total); }
      u.onstart = function () {
        t0 = Date.now(); clearInterval(tick);
        if (words.length) tick = setInterval(function () {
          var a = W.BMVoice && BMVoice.clipOf && BMVoice.clipOf(u), p;
          if (a && a.duration && isFinite(a.duration)) p = a.currentTime / a.duration;
          else if (bd >= 0) p = bd / said;
          else p = (Date.now() - t0) / (Math.max(1.2, total * (u.lang === "ar-SA" ? 0.11 : 0.068) * (0.92 / (u.rate || 0.92))) * 1000);
          var k = 0, c = Math.min(0.999, p) * total; while (k < ends.length - 1 && ends[k] < c) k++;
          for (var j = 0; j < words.length; j++) words[j].classList.toggle("on", j === k);
        }, 60);
      };
      var fin = function () { for (var j = 0; j < words.length; j++) words[j].classList.remove("on"); if (cur !== me) return; clearInterval(tick); tick = 0; setTimeout(next, 260); };   // a late "interrupted" from an old reading must not stop the new one
      u.onend = fin; u.onerror = fin;
      u.onboundary = function (e) { if (e && (!e.name || e.name === "word") && e.charIndex >= 0) bd = e.charIndex + 1; };
      try { ss.speak(u); } catch (e) { fin(); }
    }
    next(); paintPP();
  }
  function sayOne(t, cb, force) { speakSeq([{ t: t }], cb, force); }
  /* "Giliranmu! Ucapkan bersama Mo: Alhamdulillah!" → "Alhamdulillah!" (what Mo and the child say together) */
  /* the child's own voice on "Say it together" pages: memory only, freed on page turn / close */
  var REC = { deny: false }, SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function canRec() { return !REC.deny && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && W.MediaRecorder); }
  /* live sound bars while the mic listens: bar heights follow the child's voice level */
  function meter(st, q) {
    var wv = q && q.querySelector(".bk-wv"), ac = REC.ac; if (!wv || !ac) return;
    try {
      if (ac.state === "suspended" && ac.resume) ac.resume();
      var an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(st).connect(an);
      var buf = new Uint8Array(an.fftSize), bars = wv.querySelectorAll("i"), shape = [.45, .65, .85, .95, 1, .95, .85, .65, .45], lv = 0;
      wv.classList.add("live");
      (function loop() {
        an.getByteTimeDomainData(buf); var sum = 0; for (var k = 0; k < buf.length; k++) { var v = (buf[k] - 128) / 128; sum += v * v; }
        var rms = Math.sqrt(sum / buf.length), tgt = Math.min(1, rms * 5); lv += (tgt - lv) * (tgt > lv ? .6 : .2);
        for (var j = 0; j < bars.length; j++) bars[j].style.height = Math.round(16 + 12 * (.5 + .5 * Math.sin(Date.now() / 170 + j * .9)) + 72 * lv * shape[j] * (.75 + .25 * Math.random())) + "%";
        REC.raf = requestAnimationFrame(loop);
      })();
    } catch (e) { wv.classList.remove("live"); }
  }
  function meterOff() { try { cancelAnimationFrame(REC.raf); } catch (e) {} try { if (REC.ac && REC.ac.close) REC.ac.close(); } catch (e) {} REC.ac = null; }
  function recFree(keepDeny) {
    clearTimeout(REC.t); meterOff();
    try { if (REC.mr && REC.mr.state !== "inactive") { REC.mr.onstop = null; REC.mr.stop(); } } catch (e) {}
    try { if (REC.st) REC.st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    try { if (REC.a) REC.a.pause(); } catch (e) {}
    try { if (REC.url) URL.revokeObjectURL(REC.url); } catch (e) {}
    REC = { deny: REC.deny };
  }
  function chantWord(p) { var t = String(p || ""), k = t.lastIndexOf(":"); return (k >= 0 ? t.slice(k + 1) : t).trim(); }
  /* tap a word: Mo (the device voice) says just that word, even with the reading voice off */
  function sayWord(el) {
    var w = String(el.textContent || "").replace(/[^\p{L}\p{N}'’-]+/gu, " ").trim(); if (!w) return;
    el.classList.remove("tap"); void el.offsetWidth; el.classList.add("tap");
    if (muted()) return;
    // a sound word (Kukuruyuk!, Byur!, Plok!…) plays its sound first, then the word is said
    var wait = el.classList.contains("sfx") && W.BMBookSnd ? BMBookSnd.fx(w) : 0;
    if (!ss || !W.SpeechSynthesisUtterance) return;
    stop(); if (R) R.paused = null; paintPP();
    if (wait) { var at = R && R.i; setTimeout(function () { if (R && R.i === at && !cur) sayW(w); }, wait); return; }
    sayW(w);
  }
  function sayW(w) {
    try { var u = new SpeechSynthesisUtterance(w); u.lang = en() ? "en-US" : "id-ID"; u.rate = slowPref() ? 0.6 : 0.75; u.bmVoice = false; ss.speak(u); } catch (e) {}
  }
  var duaA = null;
  function playDua(id, btn) {
    stop(); if (R) R.paused = null;
    try { if (duaA) { duaA.pause(); } duaA = new Audio("doa-voice/d-" + id + ".mp3"); duaA.setAttribute("playsinline", ""); } catch (e) { return; }
    btn.classList.add("on"); duaA.onended = duaA.onerror = function () { btn.classList.remove("on"); };
    var pr = duaA.play(); if (pr && pr.catch) pr.catch(function () { btn.classList.remove("on"); });
  }
  /* pause / play: pausing keeps the sentence Mo was on; play says it again from there */
  function pauseRead() {
    if (!R || !seq) return;
    var rest = seq.items.slice(seq.at), d = seq.done;
    stop(); R.paused = { items: rest, done: d }; paintPP();
  }
  function playRead() {
    if (!R) return;
    if (!R.sound) { R.sound = true; paintTop(); }
    var p = R.paused; R.paused = null;
    if (p && p.items.length) speakSeq(p.items, p.done); else narrate();
  }
  function paintPP() {
    if (!R || !R.root) return; var b = R.root.querySelector(".bk-pp"); if (!b) return;
    var on = !!cur; b.hidden = false;
    b.innerHTML = on ? IC.pause : IC.play;
    b.setAttribute("aria-label", on ? L("Jeda", "Pause") : L("Bacakan halaman ini", "Read this page aloud"));
    R.root.classList.toggle("talking", on);
  }
  function autoPref() { try { return localStorage.getItem("bm_book_auto") === "1"; } catch (e) { return false; } }
  function pref(k) { try { return localStorage.getItem(k) === "1"; } catch (e) { return false; } }
  function setPref(k, v) { try { localStorage.setItem(k, v ? "1" : "0"); } catch (e) {} }
  function biPref() { return pref("bm_book_bi"); }        // two languages: the other language under the text
  function slowPref() { return pref("bm_book_slow"); }    // slower voice
  function zPref() { var z = 0; try { z = parseFloat(localStorage.getItem("bm_book_z")) || 0; } catch (e) {} return z || (age() === "2-3" ? 1.15 : 1); }
  function rerender() { if (!R) return; var i = R.i; stop(); R.i = -1; go(i); }
  function openSettings() {
    if (!R || R.root.querySelector(".bk-set")) return;
    var el = D.createElement("div"); el.className = "bk-set"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", L("Atur cara membaca", "Reading settings"));
    var sw = function (k, on, t, sub) { return '<button class="bk-sw" data-k="' + k + '" aria-pressed="' + on + '"><span class="tx"><b>' + t + "</b><small>" + sub + '</small></span><span class="tg"><i></i></span></button>'; };
    var paint = function () {
      el.innerHTML = '<div class="bk-setp"><div class="hd"><b>' + L("Atur cara membaca", "Reading settings") + '</b><button class="bk-ib x" aria-label="' + L("Tutup", "Close") + '">' + IC.x + "</button></div>" +
        '<div class="sz"><span>' + L("Ukuran huruf", "Text size") + "</span>" + [[1, "A"], [1.15, "A"], [1.3, "A"]].map(function (z, k) { return '<button class="z' + k + (Math.abs(R.z - z[0]) < .01 ? " on" : "") + '" data-z="' + z[0] + '">' + z[1] + "</button>"; }).join("") + "</div>" +
        sw("auto", autoPref(), L("Balik halaman otomatis", "Turn pages automatically"), L("Setelah Mo selesai membaca", "After Mo finishes reading")) +
        sw("bi", biPref(), L("Dua bahasa", "Two languages"), L("Tampilkan bahasa Inggris di bawah teks", "Show Indonesian under the text")) +
        sw("slow", slowPref(), L("Suara lebih pelan", "Slower voice"), L("Untuk si kecil yang baru belajar", "For little ones still learning")) + "</div>";
      el.querySelector(".x").onclick = function () { el.remove(); };
      el.querySelectorAll("[data-z]").forEach(function (b) { b.onclick = function () { R.z = +b.getAttribute("data-z"); R.root.style.setProperty("--bkz", R.z); try { localStorage.setItem("bm_book_z", R.z); } catch (e) {} paint(); }; });
      el.querySelectorAll(".bk-sw").forEach(function (b) { b.onclick = function () {
        var k = b.getAttribute("data-k");
        if (k === "auto") { setPref("bm_book_auto", !autoPref()); if (R.sound) R.auto = autoPref(); }
        if (k === "bi") { setPref("bm_book_bi", !biPref()); rerender(); }
        if (k === "slow") setPref("bm_book_slow", !slowPref());
        paint(); R.root.querySelectorAll(".bk-setc").forEach(function (cv) { cv.innerHTML = setLabel(); });
      }; });
    };
    el.onclick = function (e) { if (e.target === el) el.remove(); };
    paint(); R.root.querySelector(".bk-stage").appendChild(el);
  }
  function setLabel() {
    var on = []; if (autoPref()) on.push(L("otomatis", "auto")); if (biPref()) on.push(L("2 bahasa", "2 languages")); if (slowPref()) on.push(L("pelan", "slow"));
    return IC.gear + L("Atur cara membaca", "Reading settings") + (on.length ? " · <b>" + on.join(", ") + "</b>" : "");
  }
  function autoLabel() { return L("Balik halaman otomatis: ", "Turn pages automatically: ") + "<b>" + (autoPref() ? L("Nyala", "On") : L("Mati", "Off")) + "</b>"; }

  /* words as spans (sound words big), {n} = the child's name */
  function words(t) {
    var n = kidName();
    if (!n && /\{n\}/.test(t)) t = String(t).replace(/\{n\},\s*/g, "").replace(/\{n\}/g, L("kamu", "you")).replace(/(^\s*|[.!?…]\s+)(\p{Ll})/gu, function (m, b, c) { return b + c.toUpperCase(); });
    return String(t).split(/\s+/).filter(function (w) { return w; }).map(function (w) {
      if (w.indexOf("{n}") >= 0) return '<b class="bk-name">' + esc(n) + "</b>" + esc(w.replace("{n}", ""));
      var core = w.replace(/[^\p{L}-]/gu, ""), shout = /^(kukuruyuk|cock-a-doodle-doo|hap|yum|nyam|hore|hooray|byur|splash|duk|bonk|plok|thwack|wusss|whoosh|meong|meow|prrr|purrr)$/i.test(core);
      return '<span class="bk-w' + (shout ? " sfx" : "") + '">' + esc(w) + "</span>";
    }).join(" ");
  }

  /* ── drawn bits (no emoji in the pictures) ── */
  function starSvg(c) { return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l4.9 10.6 11.6 1.3-8.6 7.9 2.4 11.4L20 28.4 9.7 34.2l2.4-11.4-8.6-7.9 11.6-1.3z" fill="' + (c || "#FFD34D") + '" stroke="#E8A200" stroke-width="2" stroke-linejoin="round"/><circle cx="15" cy="17" r="2.4" fill="#fff" opacity=".8"/></svg>'; }
  var IC = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    ear: '<svg viewBox="0 0 24 24"><path d="M4 13a8 8 0 0 1 16 0v4a3 3 0 0 1-3 3h-1v-7h4M4 13v4a3 3 0 0 0 3 3h1v-7H4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="width:16px;height:16px;vertical-align:-3px;margin-right:5px"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M4.2 7.5l2.2 1.3M17.6 15.2l2.2 1.3M4.2 16.5l2.2-1.3M17.6 8.8l2.2-1.3"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.6 6.9 4.6c2 0 3.6 1.2 5.1 3 1.5-1.8 3.1-3 5.1-3 3.5 0 5.5 3.4 4.2 6.7-1.8 4.6-9.3 9.2-9.3 9.2z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    again: '<svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function stickerSvg(b) {
    var st = b.sticker, rays = "";
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; rays += '<path d="M' + (60 + Math.cos(a) * 34).toFixed(1) + " " + (56 + Math.sin(a) * 34).toFixed(1) + "L" + (60 + Math.cos(a + .13) * 48).toFixed(1) + " " + (56 + Math.sin(a + .13) * 48).toFixed(1) + "L" + (60 + Math.cos(a + .26) * 34).toFixed(1) + " " + (56 + Math.sin(a + .26) * 34).toFixed(1) + 'Z" fill="' + st.c2 + '"/>'; }
    return '<svg viewBox="0 0 120 124" aria-hidden="true"><circle cx="60" cy="56" r="52" fill="#fff"/>' + rays + '<circle cx="60" cy="56" r="32" fill="' + st.c1 + '"/>' +
      '<circle cx="50" cy="51" r="3.6" fill="#7A3E00"/><circle cx="70" cy="51" r="3.6" fill="#7A3E00"/><path d="M48 62q12 11 24 0" fill="none" stroke="#7A3E00" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="43" cy="60" r="4" fill="#FF8A8A" opacity=".55"/><circle cx="77" cy="60" r="4" fill="#FF8A8A" opacity=".55"/>' +
      '<path d="M14 96h92l-6 9 6 9H14l6-9z" fill="#E8590C"/><text x="60" y="109" text-anchor="middle" font-size="12.5" font-weight="900" fill="#fff" font-family="Nunito,system-ui,sans-serif">' + esc(T(st.name)) + "</text></svg>";
  }

  /* ── styles ── */
  function css() {
    if (D.getElementById("bm-book-css")) return;
    var st = D.createElement("style"); st.id = "bm-book-css";
    var rules = [
      ".bk{position:fixed;inset:0;z-index:100000;background:#1B1430;display:flex;justify-content:center;opacity:0;transition:opacity .28s;font-family:'Nunito',system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:pan-y}",
      ".bk.open{opacity:1}.bk-blur{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(26px) brightness(.55);transform:scale(1.1)}",
      ".bk-stage{position:relative;height:100%;width:min(100vw,66vh);overflow:hidden;perspective:1400px;background:#2A2040}",
      ".bk-pg{position:absolute;inset:0;overflow:hidden;transform-origin:0 50%;backface-visibility:hidden}",
      ".bk-artc{position:absolute;inset:0;overflow:hidden}",
      /* ── landscape: the picture fills the screen; the words are a column on the emptier side (.sr = right, .sl = left) ── */
      ".bk.ls .bk-stage{width:100%}.bk.ls .bk-blur{display:none}",
      ".bk.ls .bk-card{left:auto;right:3%;width:min(36%,460px);top:calc(env(safe-area-inset-top) + 74px);max-height:calc(100% - 190px);overflow:auto;box-sizing:border-box}",
      ".bk.ls .bk-pg.hact .bk-card{max-height:calc(100% - 330px)}",
      ".bk.ls .bk-txt{font-size:calc(21px * var(--bkz,1))}@media (min-width:1000px) and (min-height:700px){.bk.ls .bk-txt{font-size:calc(24px * var(--bkz,1))}}",
      ".bk.ls .bk-act,.bk.ls .bk-act.side,.bk.ls .bk-turn{left:auto;right:3%;width:min(36%,460px);box-sizing:border-box}",
      ".bk.ls .bk-act.side{flex-direction:row;align-items:center}.bk.ls .bk-act.side .bk-q{flex:1;text-align:left}",
      ".bk.ls .bk-pg.sl .bk-card,.bk.ls .bk-pg.sl .bk-act,.bk.ls .bk-pg.sl .bk-turn{right:auto;left:3%}",
      ".bk.ls .bk-cvw{display:block;padding:0}",
      ".bk.ls .bk-cvw>.bk-art{position:absolute;inset:0;border:0;border-radius:0;box-shadow:none;min-height:0}",
      ".bk.ls .bk-cvw>.bk-cover{z-index:2;position:absolute;right:3%;width:min(38%,470px);box-sizing:border-box;top:calc(env(safe-area-inset-top) + 74px)}",
      ".bk.ls .bk-cvw>.bk-act.cov{z-index:2;position:absolute;right:3%;left:auto;width:min(38%,470px);box-sizing:border-box;bottom:calc(env(safe-area-inset-bottom) + 22px)}",
      ".bk.ls .bk-pg.sl .bk-cvw>.bk-cover,.bk.ls .bk-pg.sl .bk-cvw>.bk-act.cov{right:auto;left:3%}",
      ".bk.ls .bk-sheet{padding-left:max(6%,calc(50% - 340px));padding-right:max(6%,calc(50% - 340px))}",
      ".bk-pg.in{animation:bkIn .55s cubic-bezier(.2,.9,.3,1) both}.bk-pg.in.back{animation-name:bkInB}",
      ".bk-pg.out{animation:bkOut .5s cubic-bezier(.5,0,.7,.4) both;z-index:3}.bk-pg.out.back{animation-name:bkOutB}",
      "@keyframes bkIn{from{transform:translateX(18%);opacity:.2}to{transform:none;opacity:1}}@keyframes bkInB{from{transform:translateX(-18%);opacity:.2}to{transform:none;opacity:1}}",
      "@keyframes bkOut{to{transform:rotateY(-88deg);opacity:.6;filter:brightness(.6)}}@keyframes bkOutB{to{transform:translateX(30%);opacity:0}}",
      ".bk-svgw{position:absolute;inset:0}.bk-svgw svg{position:absolute;inset:0;width:100%;height:100%;display:block}",
      ".bk-quote{margin:8px 0 0;padding:8px 10px;border-radius:14px;background:rgba(16,167,101,.09);font-weight:700;font-style:italic;font-size:calc(14.5px * var(--bkz,1));line-height:1.45;text-align:center;color:#5A4A3A}",
      ".bk-end .stk.thumb{position:relative;width:150px;height:188px;border-radius:22px;overflow:hidden;box-shadow:0 14px 30px -14px rgba(60,30,0,.6)}.bk-end .stk.thumb .ok{position:absolute;right:8px;bottom:8px;width:40px;height:40px;border-radius:50%;background:#10A765;color:#fff;display:grid;place-items:center;box-shadow:0 0 0 3px #fff}.bk-end .stk.thumb .ok svg{width:24px;height:24px}",
      "html[data-theme='dark'] .bk-quote{background:rgba(16,167,101,.16);color:#D8C8B8}",
      ".bk-quote.fold{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer;position:relative;padding:0 30px 0 10px;border:solid transparent;border-width:8px 0}.bk-quote.fold::after{content:'';position:absolute;right:10px;top:50%;width:8px;height:8px;margin-top:-6px;border:solid currentColor;border-width:0 2.5px 2.5px 0;transform:rotate(45deg);opacity:.55}.bk-quote.fold.open{display:block;-webkit-line-clamp:unset}.bk-quote.fold.open::after{transform:rotate(-135deg);margin-top:-2px}",
      ".bk-bg{position:absolute;inset:0;background-size:cover;transform-origin:50% 86%;animation:bkKen 16s ease-in-out infinite alternate}.bk-fg{pointer-events:none;background-repeat:no-repeat}.bk-dvl{position:absolute;inset:0;pointer-events:none;transform-origin:50% 86%;animation:bkKen 16s ease-in-out infinite alternate}.bk-duvet{position:absolute;transform:translateX(-50%);filter:drop-shadow(0 -2px 3px rgba(40,20,80,.25))}.bk-duvet svg{width:100%;height:100%;display:block}.night .bk-duvet{filter:drop-shadow(0 -2px 3px rgba(0,0,0,.35)) brightness(.78) saturate(.85)}",
      "@keyframes bkKen{from{transform:scale(1.02)}to{transform:scale(1.08)}}",
      ".bk-prop{position:absolute;display:block;filter:drop-shadow(0 3px 4px rgba(0,0,0,.2))}.bk-prop svg{width:100%;height:100%;display:block;overflow:visible;filter:blur(.3px) saturate(.92)}.bk-bub{transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#EDEBFF);box-shadow:0 4px 14px rgba(20,10,60,.35);display:flex;align-items:center;justify-content:center;filter:none;opacity:.94}.bk-bub img{height:62%;width:auto}.bk-bub::before,.bk-bub::after{content:'';position:absolute;border-radius:50%;background:#F4F2FF;box-shadow:0 2px 6px rgba(20,10,60,.3)}.bk-bub::before{width:20%;height:17%;left:44%;bottom:-16%}.bk-bub::after{width:11%;height:9.5%;left:49%;bottom:-31%}.bk-prop[data-k=net] svg{transform:perspective(520px) rotateY(34deg);transform-origin:50% 100%}",
      ".bk-night{position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,20,70,.72),rgba(30,26,90,.5) 60%,rgba(20,16,60,.55));pointer-events:none}",
      ".bk-sky{position:absolute;left:0;top:0;width:100%;height:46%;pointer-events:none}.bk-sky circle{animation:bkTw 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}",
      ".bk-pg.night .bk-prop{filter:drop-shadow(0 6px 6px rgba(0,0,0,.3)) brightness(.8) saturate(.9)}.bk-pg.night .bk-fig{filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))}.bk-pg.night .bk-fig img{filter:brightness(.82) saturate(.78) contrast(1.06)}",
      ".bk-fig{position:absolute;transform:translateX(-50%);transform-origin:50% 100%;cursor:pointer;filter:drop-shadow(0 2px 3px rgba(0,0,0,.2))}",
      ".bk-fig img{display:block;width:100%;height:100%;object-fit:contain;object-position:50% 100%;animation:bkBreath 3.2s ease-in-out infinite;transform-origin:50% 100%}",
      ".bk-fig.flip img{transform:scaleX(-1);animation-name:bkBreathF}.bk-fig.legs img,.bk-fig.legs .bk-tint{animation:none}",
      ".bk-tint{position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;opacity:.4;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:50% 100%;mask-position:50% 100%;animation:bkBreath 3.2s ease-in-out infinite;transform-origin:50% 100%}.bk-fig.flip .bk-tint{animation-name:bkBreathF}",
      ".bk-cs{position:absolute;left:0;bottom:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;transform-origin:50% 100%;filter:brightness(0) blur(4px);opacity:.3;z-index:-1;pointer-events:none;animation:none!important}.bk-fig.flip .bk-cs{scale:-1 1}",
      ".bk-lk .bk-fig{isolation:isolate}.bk-lk .bk-fig>img:first-child{filter:saturate(1.05) contrast(1.03)}.bk-lk .bk-bg:not(.bk-fg){filter:blur(.7px) saturate(1.03)}",
      ".bk-grain{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:.09;mix-blend-mode:overlay;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")}",
      ".bk-hold{position:absolute;pointer-events:none;transform-origin:50% 50%}.bk-hold svg{width:100%;height:100%;display:block;overflow:visible}",
      ".bk-bg.dry{filter:saturate(.32) sepia(.5) hue-rotate(-6deg) brightness(1.02) contrast(.94)}",
      ".bk-drag{animation:bkDrag 1.2s ease-in-out infinite;z-index:6;cursor:grab}@keyframes bkDrag{0%,100%{filter:drop-shadow(0 0 0 rgba(255,211,77,0)) drop-shadow(0 3px 4px rgba(0,0,0,.2))}50%{filter:drop-shadow(0 0 12px #FFD34D) drop-shadow(0 3px 4px rgba(0,0,0,.2))}}",
      ".bk-over img,.bk-prop.bk-over{filter:drop-shadow(0 0 14px #7CF2B0)!important}.bk-gone{opacity:0;transition:opacity .5s .3s}",
      ".bk-prop[data-k=card]{transition:left .45s cubic-bezier(.3,1.4,.5,1),bottom .45s cubic-bezier(.3,1.4,.5,1),transform .45s}.bk-prop.shake{animation:bkShk .4s}@keyframes bkShk{20%,60%{translate:-7px 0}40%,80%{translate:7px 0}}",
      ".bk-fly{animation:bkFly 1.1s cubic-bezier(.3,.6,.4,1) forwards}@keyframes bkFly{0%{translate:0 0}45%{translate:-60% -340%}100%{translate:-900% -60%;opacity:0}}",
      ".bk-rain{animation:bkRain 1.4s ease-in 2 forwards;pointer-events:none}@keyframes bkRain{0%{opacity:0;translate:0 -40%}30%{opacity:1}100%{opacity:0;translate:0 60%}}",
      ".bk-pg .bk-art::before{content:'';position:absolute;inset:-10%;background:rgba(8,10,40,.6);opacity:0;transition:opacity 1.2s;pointer-events:none;z-index:4}.bk-pg.lightsoff .bk-art::before{opacity:1}",
      ".bk-pg.lightsoff .lp-glow{opacity:0}.bk-pg.lightsoff .lp-shade{fill:#B8A57A}.bk-prop .lp-glow{transition:opacity .8s}",
      ".bk-act.rep .bk-q{display:none}.bk-act.rep .bk-reply{order:-1;flex:0 0 100%}",
      ".bk-pg.in .bk-fig{animation:bkPop .7s cubic-bezier(.3,1.5,.5,1) both}.bk-pg.in .bk-fig:nth-of-type(2){animation-delay:.12s}",
      "@keyframes bkPop{from{opacity:0;transform:translateX(-50%) translateY(14%) scale(.9)}to{opacity:1;transform:translateX(-50%)}}",
      "@keyframes bkBreath{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.018)}}@keyframes bkBreathF{0%,100%{transform:scaleX(-1)}50%{transform:scaleX(-1) scaleY(1.018)}}",
      ".bk-fig.hop{animation:bkHop .6s cubic-bezier(.3,1.6,.5,1)!important}@keyframes bkHop{0%{transform:translateX(-50%)}40%{transform:translateX(-50%) translateY(-9%) scale(1.04)}100%{transform:translateX(-50%)}}",
      ".bk-shadow{position:absolute;transform:translate(-50%,-50%);height:2.4%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,22,5,.26),rgba(40,22,5,.1) 60%,transparent);pointer-events:none}",
      ".bk-shadow i{position:absolute;top:22%;height:56%;border-radius:50%;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(30,15,0,.5),rgba(30,15,0,.22) 55%,transparent)}.bk-shadow.air{opacity:.55}.bk-pg.night .bk-shadow{opacity:.8}",
      ".bk-card{position:absolute;left:4%;right:4%;top:calc(env(safe-area-inset-top) + 66px);padding:14px 16px 15px;border-radius:24px;background:rgba(255,251,242,.94);color:#3A2410;box-shadow:0 12px 30px -14px rgba(60,30,0,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}",
      ".bk-txt{font-weight:800;font-size:calc(19px * var(--bkz,1));line-height:1.5;text-align:center;margin:0}",
      ".bk-w{border-radius:7px;padding:0 1px;transition:background .15s,color .15s}.bk-w.on{background:#FFD34D;color:#5A2A00;box-shadow:0 0 0 2px #FFD34D}",
      ".bk-w.sfx{display:inline-block;font-weight:900;color:#E8590C;font-size:1.12em;transform:rotate(-3deg)}",
      ".bk-name{color:#0E8A4A;font-weight:900;background:rgba(16,167,101,.12);padding:0 4px;border-radius:8px;margin-right:1px}",
      ".bk-ar{margin:10px 0 0;padding:10px 10px 6px;border-radius:18px;background:rgba(16,167,101,.09);text-align:center}",
      ".bk-ar .a{font-family:'Scheherazade New','Amiri',serif;font-size:calc(27px * var(--bkz,1));line-height:1.9;color:#0B6B44;direction:rtl}.bk-ar .a.on{color:#E8590C}",
      ".bk-ar.long .a{font-size:calc(21px * var(--bkz,1));line-height:1.75}.bk-ar.long .m{font-size:calc(13px * var(--bkz,1))}",
      ".bk-ar .m{font-weight:700;font-size:calc(14.5px * var(--bkz,1));color:#5A4A3A;margin-top:2px}",
      ".bk-top{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 10px) 12px 0}",
      ".bk-ib{width:46px;height:46px;border-radius:50%;border:none;display:grid;place-items:center;background:rgba(255,255,255,.92);color:#3A2410;cursor:pointer;box-shadow:0 6px 16px -8px rgba(0,0,0,.5)}.bk-ib svg{width:22px;height:22px}",
      ".bk-ib.off{color:#A89A8A}.bk-sp{flex:1}.bk-ib[hidden]{display:none}",
      ".bk-eqp{display:none;align-items:center;gap:8px;border:none;cursor:pointer;padding:6px 14px 6px 11px;min-height:36px;border-radius:999px;background:rgba(0,0,0,.32);color:#fff;font:800 13.5px Nunito,sans-serif;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}.bk-eqp>svg{width:18px;height:18px;flex:0 0 auto}",
      ".bk-eq{display:flex;align-items:center;gap:3px;height:20px}.bk-eq i{width:4px;height:100%;border-radius:2px;background:#FFD34D;transform-origin:50% 50%;animation:bkEq .9s ease-in-out infinite}",
      ".bk-eq i:nth-child(2){animation-delay:-.45s;animation-duration:.8s}.bk-eq i:nth-child(3){animation-delay:-.2s;animation-duration:1.05s}.bk-eq i:nth-child(4){animation-delay:-.65s;animation-duration:.75s}.bk-eq i:nth-child(5){animation-delay:-.3s;animation-duration:.95s}",
      "@keyframes bkEq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}",
      ".bk.talking .bk-dots{display:none}.bk.talking .bk-eqp{display:flex}",
      ".bk.talking .bk-fig[data-who=mo] img{animation:bkTalk .42s ease-in-out infinite alternate}.bk.talking .bk-fig.flip[data-who=mo] img{animation-name:bkTalkF}",
      "@keyframes bkTalk{0%{transform:translateY(0) rotate(0)}100%{transform:translateY(-1.6%) rotate(-1deg)}}@keyframes bkTalkF{0%{transform:scaleX(-1)}100%{transform:scaleX(-1) translateY(-1.6%) rotate(-1deg)}}",
      ".bk-autot{align-self:center;border:none;background:rgba(255,255,255,.88);color:#5A4632;font:800 13.5px Nunito,sans-serif;padding:8px 14px;min-height:36px;border-radius:999px;cursor:pointer;box-shadow:0 4px 12px -8px rgba(0,0,0,.5)}.bk-autot b{color:#C2410C}.bk-autot[aria-pressed=true] b{color:#0B8A55}",
      ".bk-chip{display:flex;align-items:center;gap:5px;height:46px;padding:0 14px 0 9px;border-radius:999px;background:rgba(255,255,255,.92);font-weight:900;font-size:17px;color:#7A3E00;box-shadow:0 6px 16px -8px rgba(0,0,0,.5)}.bk-chip svg{width:26px;height:26px}",
      ".bk-chip.bump{animation:bkBump .6s cubic-bezier(.3,1.6,.5,1)}@keyframes bkBump{40%{transform:scale(1.25)}}",
      ".bk-nav{position:absolute;left:0;right:0;bottom:0;z-index:6;display:flex;align-items:center;justify-content:space-between;padding:0 14px calc(env(safe-area-inset-bottom) + 14px)}",
      ".bk-arrow{width:64px;height:64px;border-radius:50%;border:none;display:grid;place-items:center;cursor:pointer;color:#fff;background:linear-gradient(135deg,#FFB938,#E8590C);box-shadow:0 10px 22px -10px rgba(160,60,0,.9),inset 0 2px 0 rgba(255,255,255,.4)}",
      ".bk-arrow svg{width:30px;height:30px}.bk-arrow.prev{background:rgba(255,255,255,.9);color:#C2410C}.bk-arrow[hidden]{visibility:hidden;display:grid}",
      ".bk-arrow.pulse{animation:bkPulse 1.2s ease-in-out infinite}@keyframes bkPulse{50%{transform:scale(1.1);box-shadow:0 0 0 10px rgba(255,185,56,.35)}}",
      ".bk-dots{display:flex;align-items:center;gap:9px;padding:7px 13px;border-radius:999px;background:rgba(0,0,0,.3);color:#fff;font:900 14px Nunito,sans-serif;min-width:0;flex:0 1 auto}.bk-dots b{white-space:nowrap}.bk-dots .bar{display:block;width:clamp(48px,22vw,140px);height:7px;border-radius:4px;background:rgba(255,255,255,.35);overflow:hidden}.bk-dots .bar i{display:block;height:100%;border-radius:4px;background:#FFD34D;transition:width .3s}",
      ".bk-star{position:absolute;width:38px;height:38px;margin:-19px 0 0 -19px;border:none;padding:0;background:none;cursor:pointer;z-index:4;animation:bkTw 2.4s ease-in-out infinite}",
      ".bk-star svg{width:100%;height:100%;filter:drop-shadow(0 2px 4px rgba(120,60,0,.4))}@keyframes bkTw{0%,100%{transform:scale(.86) rotate(-8deg);opacity:.82}50%{transform:scale(1.02) rotate(6deg);opacity:1}}",
      ".bk-star.got{animation:bkGot .8s ease-out forwards;pointer-events:none}@keyframes bkGot{40%{transform:scale(1.9) rotate(30deg)}100%{transform:scale(.2) translateY(-200px);opacity:0}}",
      ".bk-act{position:absolute;left:5%;right:5%;bottom:calc(env(safe-area-inset-bottom) + 92px);z-index:5;display:flex;flex-direction:column;gap:10px}",
      ".bk-act.row{flex-direction:row;flex-wrap:wrap}.bk-act.row .bk-q{flex:0 0 100%;text-align:center}.bk-act.row .bk-btn{flex:1 1 0;min-height:66px;font-size:16px;padding:8px 10px}",
      ".bk-act.side{left:46%;align-items:center}.bk-act.side .bk-q{text-align:center;font-size:14.5px;border-radius:18px}",
      ".bk-act.cov{bottom:calc(env(safe-area-inset-bottom) + 18px)}",
      ".bk-w{cursor:pointer}.bk-w.tap{animation:bkTap .6s ease}@keyframes bkTap{30%{background:#FFD34D;color:#5A2A00;transform:scale(1.12)}}",
      ".bk-bi{margin:6px 0 0;padding-top:6px;border-top:1.5px dashed rgba(138,90,58,.25);font-weight:700;font-style:italic;font-size:calc(14.5px * var(--bkz,1));line-height:1.45;text-align:center;color:#7A5A3A}",
      ".bk-yt{margin-top:6px;font-weight:900;font-size:13px;color:#C2410C}",
      ".bk-fav{position:absolute;right:12px;top:12px;width:42px;height:42px;border-radius:50%;border:none;display:grid;place-items:center;cursor:pointer;background:#FFF0F3;color:#E7B4C0}.bk-fav svg{width:24px;height:24px}.bk-fav.on{color:#F43F5E;background:#FFE4EA}.bk-fav.on svg{animation:bkHeart .5s ease}@keyframes bkHeart{40%{transform:scale(1.35)}}",
      ".bk-fav.big{position:static;width:auto;height:auto;display:inline-flex;align-items:center;gap:7px;padding:9px 16px;border-radius:999px;font:900 14.5px Nunito,sans-serif;color:#C2416C}.bk-fav.big.on{color:#E11D48}",
      ".bk-cover{position:relative}",
      ".bk-fp{margin:4px auto 10px;max-width:380px}.bk-fp b{display:block;font-weight:900;font-size:15.5px;margin-bottom:8px}.bk-fp .row{display:flex;gap:10px;justify-content:center}",
      ".bk-fpk{flex:0 1 104px;aspect-ratio:4/5;border:none;padding:0;border-radius:16px;overflow:hidden;cursor:pointer;background:#FFE0B8;box-shadow:0 8px 16px -10px rgba(80,40,0,.6);transition:transform .2s}.bk-fpk span{display:block;width:100%;height:100%}.bk-fpk svg{width:100%;height:100%;display:block}",
      ".bk-fpk.on{transform:translateY(-4px) scale(1.04);box-shadow:0 0 0 4px #FFB938,0 12px 20px -10px rgba(80,40,0,.6)}.bk-fpr{margin:10px 0 0!important;font-size:14.5px!important;color:#0B8A55}",
      ".bk-set{position:absolute;inset:0;z-index:20;display:flex;align-items:flex-end;justify-content:center;background:rgba(20,12,30,.45)}",
      ".bk-setp{width:100%;max-width:520px;padding:16px 16px calc(env(safe-area-inset-bottom) + 18px);border-radius:26px 26px 0 0;background:#FFF8EE;color:#3A2410;animation:bkUp .25s ease-out}@keyframes bkUp{from{transform:translateY(40px);opacity:0}}",
      ".bk-setp .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}.bk-setp .hd b{font:700 21px 'Fredoka','Nunito',sans-serif}",
      ".bk-setp .sz{display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid rgba(138,90,58,.15)}.bk-setp .sz span{flex:1;font-weight:900;font-size:15.5px}",
      ".bk-setp .sz button{width:48px;height:44px;border-radius:14px;border:2px solid #F2C9A0;background:#fff;color:#3A2410;font-weight:900;cursor:pointer}.bk-setp .sz .z0{font-size:15px}.bk-setp .sz .z1{font-size:19px}.bk-setp .sz .z2{font-size:24px}.bk-setp .sz button.on{background:#E8590C;border-color:#E8590C;color:#fff}",
      ".bk-sw{display:flex;align-items:center;gap:12px;width:100%;padding:12px 0;border:none;border-bottom:1px solid rgba(138,90,58,.15);background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.bk-sw:last-child{border-bottom:none}",
      ".bk-sw .tx{flex:1}.bk-sw b{display:block;font-weight:900;font-size:15.5px}.bk-sw small{display:block;font-weight:700;font-size:13px;opacity:.7}",
      ".bk-sw .tg{width:52px;height:30px;border-radius:15px;background:#E2D6C8;position:relative;flex:0 0 auto;transition:background .2s}.bk-sw .tg i{position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.25);transition:transform .2s}",
      ".bk-sw[aria-pressed=true] .tg{background:#10A765}.bk-sw[aria-pressed=true] .tg i{transform:translateX(22px)}",
      ".bk-hook{margin:12px auto 0;max-width:440px;padding:10px 13px;border-radius:16px;background:#FFF0DC;color:#5A3A1E;font-weight:700;font-size:14.5px;line-height:1.45;text-align:left}.bk-hook b{display:block;font-weight:900;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#C2410C;margin-bottom:2px}",
      ".bk-duap{display:inline-flex;align-items:center;gap:6px;margin-top:8px;border:none;cursor:pointer;padding:7px 14px;border-radius:999px;background:#10A765;color:#fff;font:900 13.5px Nunito,sans-serif}.bk-duap.on{background:#0B7A4A;box-shadow:0 0 0 4px rgba(16,167,101,.25)}",
      ".bk-lesson{margin:0 0 14px;padding:12px 14px;border-radius:16px;background:#E8F7EF;color:#14532D;font-weight:700;font-size:15.5px;line-height:1.45}.bk-lesson b{display:block;font-weight:900;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#0B8A55;margin-bottom:3px}",
      ".bk-bonus{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 auto 12px;max-width:340px;font-weight:800;font-size:15px;color:#7A4A00}.bk-bonus svg{width:22px;height:22px;flex:0 0 auto}.bk-bonus.tip{font-weight:700;font-size:14px;opacity:.8}",
      ".bk.onend .bk-nav,.bk.onend .bk-chip,.bk.onend .bk-sz,.bk.onend .bk-pp,.bk.onend .bk-snd{visibility:hidden;pointer-events:none}",
      ".bk.onsheet .bk-nav{background:linear-gradient(180deg,rgba(255,232,210,0),#FFE8D2 55%);padding-top:28px}.bk.dk.onsheet .bk-nav{background:linear-gradient(180deg,rgba(46,32,56,0),#2E2038 55%)}",
      "@media (max-height:640px){.bk-quote{font-size:calc(13px * var(--bkz,1));line-height:1.4}.bk-ar .a{font-size:calc(24px * var(--bkz,1))!important}.bk-ar{padding:8px 10px!important}.bk-card{padding:11px 13px 12px}.bk-hook{font-size:13px;padding:8px 11px;margin-top:8px}.bk-cover .bk-title{font-size:30px}.bk-act.cov{gap:8px}.bk-act.cov .bk-btn{min-height:50px;font-size:16px}}",
      "@media (max-height:720px){.bk-act.side{left:5%;flex-direction:row;align-items:center}.bk-act.side .bk-q{flex:1;text-align:left}.bk-act.side .bk-mic{width:74px;height:74px;flex:0 0 auto}.bk-act.side .bk-mic svg{width:34px;height:34px}.bk-end .stk.thumb{width:118px;height:148px}.bk-end h3{font-size:26px}}",
      ".bk.oncover .bk-nav{visibility:hidden}",
      ".bk-btn{display:flex;align-items:center;justify-content:center;gap:10px;min-height:60px;padding:8px 18px;border:none;border-radius:22px;font:900 18px 'Nunito',system-ui,sans-serif;color:#fff;cursor:pointer;text-decoration:none;text-align:center;line-height:1.2;",
      "  background:linear-gradient(120deg,#FF8A3D,#E8590C);box-shadow:0 12px 24px -12px rgba(160,60,0,.9),inset 0 2px 0 rgba(255,255,255,.35)}.bk-btn svg{width:24px;height:24px;flex:0 0 auto}",
      ".bk-btn.g{background:linear-gradient(120deg,#10A765,#0A7FB0)}.bk-btn.w{background:rgba(255,251,242,.96);color:#3A2410}.bk-btn img{width:40px;height:40px;border-radius:12px}",
      ".bk-btn.shake{animation:bkShake .45s}@keyframes bkShake{20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}",
      ".bk-btn.right{background:linear-gradient(120deg,#10A765,#0A7FB0);color:#fff}",
      ".bk-q{align-self:center;padding:7px 16px;border-radius:999px;background:#E8590C;color:#fff;font-weight:900;font-size:16px;box-shadow:0 8px 18px -10px rgba(0,0,0,.6)}",
      ".bk-reply{align-self:center;max-width:100%;padding:10px 14px;border-radius:18px;background:#fff;color:#3A2410;font-weight:800;font-size:15.5px;text-align:center;box-shadow:0 8px 18px -10px rgba(0,0,0,.5)}",
      ".bk-mic{align-self:center;width:96px;height:96px;border-radius:50%;border:none;color:#fff;cursor:pointer;display:grid;place-items:center;background:linear-gradient(135deg,#FF6FA3,#C0356E);box-shadow:0 0 0 0 rgba(255,111,163,.6);animation:bkMic 1.4s ease-out infinite}",
      ".bk-mic.mo,.bk-mic.play{transform:scale(1.06);background:linear-gradient(135deg,#10A765,#0A7FB0);animation:none}.bk-mic.said{background:linear-gradient(135deg,#10A765,#0A7FB0);animation:none}.bk-mic.rec{background:linear-gradient(135deg,#F43F5E,#BE123C);animation:bkRec 1s ease-out infinite}@keyframes bkRec{0%{box-shadow:0 0 0 0 rgba(244,63,94,.7)}100%{box-shadow:0 0 0 22px rgba(244,63,94,0)}}.bk-wv{display:flex;align-items:center;justify-content:center;gap:4px;height:28px;margin-top:6px}.bk-wv i{display:block;width:5px;height:25%;border-radius:3px;background:#fff;opacity:.95}.bk-wv.live i{transition:height .07s linear}.bk-wv:not(.live) i{animation:bkWv .9s ease-in-out infinite}.bk-wv.play i{background:#FFE08A}.bk-wv.mo i{background:#C8F2DC;animation-duration:1.1s}.bk-wv i:nth-child(2){animation-delay:-.75s}.bk-wv i:nth-child(3){animation-delay:-.3s}.bk-wv i:nth-child(4){animation-delay:-.6s}.bk-wv i:nth-child(5){animation-delay:-.15s}.bk-wv i:nth-child(6){animation-delay:-.5s}.bk-wv i:nth-child(7){animation-delay:-.2s}.bk-wv i:nth-child(8){animation-delay:-.7s}.bk-wv i:nth-child(9){animation-delay:-.4s}@keyframes bkWv{0%,100%{height:22%}50%{height:100%}}.bk-mine{align-self:center;display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border:none;border-radius:999px;background:#fff;color:#BE185D;font:900 15px Nunito,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 18px -10px rgba(0,0,0,.6)}.bk-mine svg{width:16px;height:16px}@media (max-height:720px){.bk-act.side .bk-mine{position:absolute;right:0;top:-48px}}.bk-mic svg{width:44px;height:44px}@keyframes bkMic{0%{box-shadow:0 0 0 0 rgba(255,111,163,.6)}100%{box-shadow:0 0 0 26px rgba(255,111,163,0)}}",
      ".bk-cover{position:absolute;left:6%;right:6%;top:calc(env(safe-area-inset-top) + 70px);text-align:center;padding:18px 14px 16px;border-radius:28px;background:rgba(255,251,242,.95);color:#3A2410;box-shadow:0 16px 34px -14px rgba(60,30,0,.6)}",
      ".bk-kick{font-weight:900;font-size:12.5px;letter-spacing:.12em;text-transform:uppercase;color:#C2410C}",
      ".bk-title{font:700 32px/1.1 'Fredoka','Nunito',sans-serif;margin:6px 0 8px;color:#3A2410}",
      ".bk-for{display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:15px;color:#7A5A3A}.bk-for b{color:#0E8A4A}",
      ".bk-sheet{position:absolute;inset:0;overflow:auto;padding:calc(env(safe-area-inset-top) + 70px) 6% calc(env(safe-area-inset-bottom) + 100px);background:linear-gradient(180deg,#FFF6E6,#FFE8D2)}",
      ".bk-pcard{border:2.5px dashed #F2B07A;border-radius:24px;background:#fff;padding:18px 16px;color:#3A2410}",
      ".bk-pcard h3{margin:6px 0 10px;font:700 23px 'Fredoka','Nunito',sans-serif}.bk-pcard .tag{display:inline-block;padding:4px 12px;border-radius:999px;background:#FFE3D2;color:#C2410C;font-weight:900;font-size:12px;letter-spacing:.08em;text-transform:uppercase}",
      ".bk-pcard ol{margin:0;padding:0;list-style:none;counter-reset:k}.bk-pcard ol li{position:relative;padding:0 0 12px 40px;font-weight:700;font-size:15.5px;line-height:1.45;counter-increment:k}",
      ".bk-pcard ol li::before{content:counter(k);position:absolute;left:0;top:-1px;width:28px;height:28px;border-radius:50%;background:#10A765;color:#fff;font-weight:900;display:grid;place-items:center;font-size:14px}",
      ".bk-pcard h4{margin:6px 0 8px;font-size:16px;font-weight:900;color:#C2410C}.bk-pcard ul{margin:0;padding-left:20px;font-weight:700;font-size:15px;line-height:1.5}",
      ".bk-end{text-align:center;color:#3A2410}.bk-end .stk{width:170px;height:176px;margin:4px auto 0;animation:bkStk 1s cubic-bezier(.3,1.5,.5,1) both}.bk-end .stk svg{width:100%;height:100%}",
      "@keyframes bkStk{from{transform:scale(.2) rotate(-30deg);opacity:0}to{transform:none;opacity:1}}",
      ".bk-end h3{font:700 30px 'Fredoka','Nunito',sans-serif;margin:6px 0 4px;color:#E8590C}.bk-end p{margin:0 0 6px;font-weight:800;font-size:16.5px;line-height:1.45}",
      ".bk-stars{display:inline-flex;align-items:center;gap:6px;margin:8px 0 16px;padding:8px 16px;border-radius:999px;background:#FFF0C2;font-weight:900;font-size:18px;color:#7A3E00}.bk-stars svg{width:26px;height:26px}",
      ".bk-end .bk-btn{margin-top:10px;width:100%}",
      ".bk-conf{position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden}.bk-conf i{position:absolute;top:-20px;width:10px;height:14px;border-radius:3px;animation:bkFall 1.8s linear forwards}",
      "@keyframes bkFall{to{transform:translateY(110vh) rotate(720deg)}}",
      "html[data-theme='dark'] .bk-card,html[data-theme='dark'] .bk-cover{background:rgba(36,28,52,.94);color:#FFF1E2}html[data-theme='dark'] .bk-title{color:#FFF1E2}",
      "html[data-theme='dark'] .bk-ar{background:rgba(16,167,101,.16)}html[data-theme='dark'] .bk-ar .a{color:#6EE7B7}html[data-theme='dark'] .bk-ar .m,html[data-theme='dark'] .bk-for{color:#D8C8B8}",
      "html[data-theme='dark'] .bk-w.on{color:#3A2410}html[data-theme='dark'] .bk-name{color:#6EE7B7}",
      "html[data-theme='dark'] .bk-sheet{background:linear-gradient(180deg,#241C34,#2E2038)}html[data-theme='dark'] .bk-pcard{background:#1E1830;color:#FFF1E2;border-color:#8A5A3A}",
      "html[data-theme='dark'] .bk-end{color:#FFF1E2}html[data-theme='dark'] .bk-mine{background:#2E2442;color:#F9A8C0}html[data-theme='dark'] .bk-reply,html[data-theme='dark'] .bk-btn.w{background:#2E2442;color:#FFF1E2}html[data-theme='dark'] .bk-bi{color:#D8C8B8;border-top-color:rgba(255,255,255,.15)}html[data-theme='dark'] .bk-yt{color:#FFB37A}html[data-theme='dark'] .bk-fav{background:rgba(255,255,255,.08);color:#8A6A80}html[data-theme='dark'] .bk-fav.on{color:#FB7185;background:rgba(244,63,94,.18)}html[data-theme='dark'] .bk-fav.big{color:#F9A8C0}html[data-theme='dark'] .bk-setp{background:#241C34;color:#FFF1E2}html[data-theme='dark'] .bk-setp .sz button{background:#2E2442;color:#FFF1E2;border-color:#4A3A60}html[data-theme='dark'] .bk-setp .sz button.on{background:#E8590C;border-color:#E8590C}html[data-theme='dark'] .bk-sw .tg{background:#4A3A60}html[data-theme='dark'] .bk-fpr{color:#6EE7B7}html[data-theme='dark'] .bk-hook{background:rgba(255,255,255,.08);color:#E8DACB}html[data-theme='dark'] .bk-hook b{color:#FFB37A}html[data-theme='dark'] .bk-lesson{background:rgba(16,167,101,.16);color:#C8F2DC}html[data-theme='dark'] .bk-lesson b{color:#6EE7B7}html[data-theme='dark'] .bk-bonus{color:#FFD9A0}html[data-theme='dark'] .bk.onsheet .bk-nav{background:linear-gradient(180deg,rgba(46,32,56,0),#2E2038 55%)}html[data-theme='dark'] .bk-autot{background:rgba(46,36,66,.92);color:#E8DACB}html[data-theme='dark'] .bk-autot b{color:#FFB37A}html[data-theme='dark'] .bk-autot[aria-pressed=true] b{color:#6EE7B7}",
      ".bk-svgw [data-k],.bk-svgw [data-who],.bk-prop{cursor:pointer}.bk-prop{pointer-events:auto;transform-origin:50% 100%}.bk-prop.sa-poke{animation:bkPoke .8s ease-out}.bk-svgw .sa-poke{transform-box:fill-box}",
      "@keyframes bkPoke{0%{translate:0 0;scale:1 1}25%{translate:0 -22px;scale:.94 1.08}50%{translate:0 0;scale:1.1 .9}70%{rotate:-6deg;scale:1 1}85%{rotate:5deg}100%{translate:0 0;rotate:0deg;scale:1 1}}",
      ".bk-art::after{content:'';position:absolute;inset:0;background:radial-gradient(circle at var(--lx,50%) var(--ly,60%),rgba(10,8,40,0) 0,rgba(10,8,40,.72) 70%);opacity:0;transition:opacity .5s;pointer-events:none}.bk-art.dim::after{opacity:1}",
      ".bk-burst{position:absolute;width:0;height:0;z-index:5;pointer-events:none}.bk-burst i{position:absolute;left:-11px;top:-11px;width:22px;height:22px;animation:bkBurst .85s ease-out forwards}.bk-burst svg{width:100%;height:100%;display:block}",
      "@keyframes bkBurst{0%{transform:rotate(var(--a)) translateX(0) scale(.4);opacity:1}100%{transform:rotate(var(--a)) translateX(46px) scale(1);opacity:0}}",
      ".bk-turn{position:absolute;left:4%;right:4%;bottom:calc(env(safe-area-inset-bottom) + 92px);z-index:6;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 8px;border-radius:24px;background:#FFF8EE;color:#3A2410;box-shadow:0 0 0 3px #FFB938,0 14px 30px -12px rgba(60,30,0,.6);animation:bkTurnIn .5s cubic-bezier(.3,1.5,.5,1) both}",
      ".bk-turn img{width:58px;height:58px;flex:0 0 auto;object-fit:cover;object-position:50% 12%;border-radius:50%;background:#FFE3C2}.bk-turn .tx{flex:1;min-width:0}.bk-turn b{display:block;font:700 19px 'Fredoka','Nunito',sans-serif;color:#E8590C}.bk-turn span{display:block;font-weight:800;font-size:calc(16px * var(--bkz,1));line-height:1.35}",
      ".bk-turn .bk-did{flex:0 0 auto;min-height:52px;padding:6px 16px;font-size:16px;border-radius:18px}.bk-turn.ok{box-shadow:0 0 0 3px #10A765,0 14px 30px -12px rgba(0,60,30,.6)}.bk-turn.ok b{color:#0B8A55}.bk-turn.bye{opacity:0;transform:translateY(16px);transition:.35s}",
      "@keyframes bkTurnIn{from{opacity:0;transform:translateY(30px) scale(.9)}to{opacity:1;transform:none}}",
      ".bk-hint{animation:bkHint 1.1s ease-in-out infinite}.bk-fig.bk-hint img{animation:bkHint 1.1s ease-in-out infinite}@keyframes bkHint{0%,100%{filter:drop-shadow(0 0 0 rgba(255,211,77,0))}50%{filter:drop-shadow(0 0 10px #FFD34D) drop-shadow(0 0 4px #fff)}}",
      "html[data-theme='dark'] .bk-turn{background:#2E2442;color:#FFF1E2}",
      /* the picture layer; the "camera" (camera()) frames it per page */
      ".bk-art{position:absolute;inset:0;overflow:hidden;transform-origin:var(--cx,50%) var(--cy,80%)}",
      // picture-book light: a soft vignette pulls the eye to the middle, a warm wash from the top joins figures and room
      ".bk-art::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:3;background:radial-gradient(120% 90% at 50% 46%,rgba(0,0,0,0) 58%,rgba(40,18,60,.2) 100%),linear-gradient(180deg,rgba(255,226,170,.1),rgba(255,226,170,0) 45%)}.bk-pg.night .bk-art::after{background:radial-gradient(110% 85% at 50% 50%,rgba(0,0,0,0) 50%,rgba(8,6,30,.38) 100%)}",
      ".bk-art.cam-est{animation:bkEst 1.6s cubic-bezier(.2,.8,.3,1) both}@keyframes bkEst{from{transform:scale(1.14)}to{transform:none}}",
      ".bk-art.cam-close{animation:bkClose 1.1s cubic-bezier(.3,.8,.3,1) .15s both}@keyframes bkClose{from{transform:none}to{transform:scale(var(--s,1.2))}}",
      ".bk-art.cam-push{animation:bkPush 9s ease-out both}@keyframes bkPush{from{transform:none}to{transform:scale(var(--s,1.1))}}",
      ".bk-art.cam-panl{animation:bkPanL 11s ease-in-out both}@keyframes bkPanL{from{transform:scale(var(--ps,1.14)) translateX(var(--pt,4%))}to{transform:scale(var(--ps,1.14)) translateX(calc(var(--pt,4%) * -1))}}",
      ".bk-art.cam-panr{animation:bkPanR 11s ease-in-out both}@keyframes bkPanR{from{transform:scale(var(--ps,1.14)) translateX(calc(var(--pt,4%) * -1))}to{transform:scale(var(--ps,1.14)) translateX(var(--pt,4%))}}",
      ".bk-art.cam-low{animation:bkLow 1.3s cubic-bezier(.2,.8,.3,1) both}@keyframes bkLow{from{transform:scale(calc(var(--ls,1.08) + .12)) translateY(-5%)}to{transform:scale(var(--ls,1.08))}}",
      /* the turning page darkens towards its spine, like paper */
      ".bk-pg.out::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.35),rgba(0,0,0,0) 40%,rgba(255,255,255,.12) 85%,rgba(0,0,0,.25));pointer-events:none;z-index:9}",
      /* cover: title card on top, the picture in a framed window, buttons under it (nothing covers Mo) */
      ".bk-pg.cv{background:linear-gradient(165deg,#FFB067,#F07A2E 55%,#C4500F)}.bk.dk .bk-pg.cv,html[data-theme='dark'] .bk-pg.cv{background:linear-gradient(165deg,#3B2A58,#241A38 60%,#170F26)}",
      ".bk-cvw{position:absolute;inset:0;display:flex;flex-direction:column;gap:12px;padding:calc(env(safe-area-inset-top) + 66px) 5% calc(env(safe-area-inset-bottom) + 14px)}",
      ".bk-cvw .bk-cover{position:relative;left:auto;right:auto;top:auto;flex:0 0 auto;padding:14px 14px 12px}",
      ".bk-cvw .bk-art{position:relative;inset:auto;flex:1 1 auto;min-height:150px;border-radius:26px;border:4px solid rgba(255,251,242,.95);box-shadow:0 18px 34px -16px rgba(60,20,0,.75);background:#2A2040}",
      ".bk.dk .bk-cvw .bk-art,html[data-theme='dark'] .bk-cvw .bk-art{border-color:rgba(255,241,226,.18)}",
      ".bk-cvw .bk-act.cov{position:relative;left:auto;right:auto;bottom:auto;flex:0 0 auto}",
      ".bk-cvw .bk-title{font-size:30px;margin:4px 0 6px}",
      "details.bk-hook{margin:10px auto 0;padding:7px 12px}details.bk-hook summary{cursor:pointer;font-weight:900;font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;color:#C2410C;list-style:none;text-align:center}details.bk-hook summary::-webkit-details-marker{display:none}",
      "details.bk-hook summary::after{content:' ▾'}details.bk-hook[open] summary::after{content:' ▴'}details.bk-hook[open] summary{margin-bottom:4px}",
      "html[data-theme='dark'] .bk-hook{background:rgba(255,179,122,.12);color:#F3DCC8}html[data-theme='dark'] details.bk-hook summary{color:#FFB37A}",
      "@media (min-width:600px){.bk-cvw .bk-act.cov{display:grid;grid-template-columns:1fr 1fr;gap:10px}.bk-cvw .bk-act.cov .bk-cont,.bk-cvw .bk-act.cov .bk-setc{grid-column:1/-1;justify-self:center}.bk-cvw .bk-act.cov .bk-cont{justify-self:stretch}}",
      "@media (max-height:700px){.bk-cvw{gap:9px}.bk-cvw .bk-title{font-size:25px}.bk-cvw .bk-act.cov .bk-btn{min-height:50px;font-size:16px}.bk-cvw .bk-cover{padding:10px 12px 9px}}",
      "@media (prefers-reduced-motion:reduce){.bk-art,.bk-bg,.bk-dvl,.bk-fig img,.bk-star,.bk-arrow.pulse,.bk-mic,.bk-eq i,.bk-wv i{animation:none!important}.bk-pg.in,.bk-pg.out{animation-duration:.01s!important}}"
    ];
    /* .bk.dk (a night-time book, e.g. from Dreamtime) uses the dark-theme look in any theme */
    rules = rules.concat(rules.filter(function (r) { return r.indexOf("html[data-theme='dark'] ") === 0; }).map(function (r) {
      return r.replace(/html\[data-theme='dark'\] \.bk([\w-]*)/g, function (m, rest) { return ".bk.dk .bk" + rest; }).replace(/\.bk\.dk \.bk(?=[\s{,])/g, ".bk.dk");
    }));
    st.textContent = rules.join("\n");
    D.head.appendChild(st);
  }

  /* ── the reader ── */
  var R = null;   // {ch, b, i, root, auto, sound, z}
  function has(ch) { return !!BOOKS[ch]; }
  function stState() { var s = load(), k = R.key; s[k] = s[k] || {}; return s; }
  function found() { var s = load(), c = s[R.key] || {}; return (c.day === today() && c.found) || []; }
  function storyPages() { return R.b.pages.filter(function (p) { return p.star; }).length; }
  function savePos() { var s = stState(), c = s[R.key]; if (c.day !== today()) { c.found = []; } c.day = today(); c.page = R.i; c.n = R.b.pages.length; c.t = Date.now(); save(s); }
  /* for the shelf: shelf books left part-way ({slug, page, n, t}), newest first */
  function inProgress() {
    var s = load(), out = [];
    Object.keys(s).forEach(function (k) { var c = s[k]; if (k.indexOf("w_") === 0 && c && c.page > 1 && c.n && c.page < c.n - 2) out.push({ slug: k.slice(2), page: c.page, n: c.n, t: c.t || 0 }); });
    return out.sort(function (a, b) { return b.t - a.t; });
  }

  function open(ch, page, opt) {
    ch = ch | 0; if (!has(ch)) return false;
    // chapters 1–2 are free; the rest are in the full Baby Mo (the unlock sheet opens the chapter once bought)
    if (W.BMUnlock && !BMUnlock.levelFree("cerita", ch)) { BMUnlock.allow("cerita", ch, { onDone: function () { open(ch, page, opt); } }); return "locked"; }
    return start(BOOKS[ch], "c" + ch, ch, page, opt);
  }
  /* a babymo.id picture book from the bookshelf (www/rak/<slug>.json, see bm-rak.js) */
  function openWeb(w, opt) {
    if (!w || !w.pages) return false;
    if (!D.getElementById("bm-rak-art")) { var l = D.createElement("link"); l.id = "bm-rak-art"; l.rel = "stylesheet"; l.href = "rak/story-art.css"; D.head.appendChild(l); }
    var pair = function (o) { return o ? [o.id, o.en] : null; }, h = 0, k;
    for (k = 0; k < w.slug.length; k++) h = (h * 31 + w.slug.charCodeAt(k)) >>> 0;
    var rnd = function () { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
    var blur = function (svg) { var m = /href="(rak\/img\/story-bg[^"]+)"/.exec(svg); return m ? m[1] : ""; };
    var pages = [{ k: "cover", svg: w.cover, blur: blur(w.cover) }];
    var dmap = WEBDUA[w.slug] || {};
    w.pages.forEach(function (p, j) { pages.push({ k: "story", svg: p.svg, blur: blur(p.svg), t: pair(p.t), q: pair(p.q), du: dmap[j], star: [Math.round(12 + rnd() * 76), Math.round(44 + rnd() * 26)] }); });
    // every shelf book ends with a grown-up card: the book's own tips, its lesson (takeaway) and talk prompts (its hook question + two open ones)
    var talk = [];
    if (w.hook) talk.push(pair(w.hook));
    talk.push(["Bagian mana yang paling kamu suka? Kenapa?", "Which part did you like best? Why?"]);
    talk.push(["Kalau kamu ada di cerita ini, apa yang akan kamu lakukan?", "If you were in this story, what would you do?"]);
    pages.push({ k: "parent", lesson: pair(w.takeaway),
      title: w.card ? pair(w.card.title) : ["Pesan dari cerita ini", "What this story teaches"],
      tips: w.card ? w.card.items.id.map(function (t, i) { return [t, w.card.items.en[i] || t]; }) : [], talk: talk });
    pages.push({ k: "end" });
    var b = { web: 1, tap: w.tap || null, slug: w.slug, title: pair(w.title), hook: pair(w.hook), kick: w.kick, fav: w.fav, thumb: w.thumb, pages: pages, onDone: w.onDone, onClose: w.onClose, dark: w.dark, doneLabel: pair(w.doneLabel) };
    var r = start(b, "w_" + w.slug, -1, (opt && opt.page) || undefined, null);
    try { if (W.BMBookVoice) BMBookVoice.use(w.slug); } catch (e) {}   // a downloaded story voice plays instead of the phone's
    return r;
  }
  /* landscape (an iPad on its side): the picture fills the whole screen as a wide landscape scene (no column, no
     blurred copy), and the words sit in a column on the side where the scene is empty; the characters move to the
     other side (landPage for the chapters, landSvg for shelf books) */
  function land() { try { return !!(R && R.root && R.root.classList.contains("ls")); } catch (e) { return false; } }
  function wantLand() { try { return W.matchMedia("(min-aspect-ratio: 6/5) and (min-width: 900px) and (min-height: 600px)").matches; } catch (e) { return false; } }
  // the text column's width in a landscape page, as % of the screen (card + its margin)
  function colPct() { var w = (R && R.root && R.root.offsetWidth) || W.innerWidth || 1; return (Math.min(w * .36, 460) + w * .03 + 14) / w * 100; }
  /* a chapter page in landscape: the text column goes on the side away from the characters; the characters (and drawn
     props) are placed in the rest of the scene. Pages pinned to the picture (bgx) slide the picture instead. */
  function landPage(p) {
    var q = {}, k; for (k in p) q[k] = p[k];
    var cs = p.cast || [], m = 50; if (cs.length) { m = 0; cs.forEach(function (c) { m += c[1]; }); m /= cs.length; }
    var side = m <= 50 ? "r" : "l", cp = colPct(), f0 = side === "r" ? 2 : cp + 1, f1 = side === "r" ? 99 - cp : 98;
    q._side = side;
    if (p.bgx) {
      var r = R.root.getBoundingClientRect(), Wd = r.width || 1, Ht = r.height || 1, zc = SCN[p.bg] || {}, bz = p.bz || zc.z || 1;
      var bw = Math.max(Wd, bz * Ht * (BGAR[p.bg] || 1.778));
      if (bw > Wd + 1) { var t = (f0 + f1) / 2, off = m / 100 * bw - t / 100 * Wd; q.fx = Math.max(0, Math.min(100, off / (bw - Wd) * 100)); }
    } else {
      var mx = function (x) { return +(f0 + x / 100 * (f1 - f0)).toFixed(1); };
      q.cast = cs.map(function (c) { c = c.slice(); c[1] = mx(c[1]); return c; });
      if (p.props) q.props = p.props.map(function (pp) { pp = pp.slice(); pp[1] = mx(pp[1]); return pp; });
      if (p.star) q.star = [mx(p.star[0]), p.star[1]];
    }
    return q;
  }
  /* a shelf-book picture in landscape: widen the picture to the screen (its background reaches far to the sides), put
     the text column on the emptier side and slide the scene so the characters sit in the rest */
  function landSvg(pg) {
    var svg = pg.querySelector(".bk-svgw svg"), art = pg.querySelector(".bk-art"); if (!svg || !art) return;
    var vb = svg.viewBox && svg.viewBox.baseVal; if (!vb || !vb.width) return;
    var a = art.getBoundingClientRect(); if (!a.width || !a.height) return;
    var bgi = svg.querySelector('image[href*="story-bg"]'), bx = -1e9, bw = 2e9;
    if (bgi) { bx = parseFloat(bgi.getAttribute("x")) || 0; bw = parseFloat(bgi.getAttribute("width")) || 2e9; }
    else [].forEach.call(svg.querySelectorAll("rect"), function (r) {   // a drawn scene: its sky is the widest rect
      var rw = parseFloat(r.getAttribute("width")) || 0, rh = parseFloat(r.getAttribute("height")) || 0;
      if (rw >= 600 && rh >= 500 && rw < bw) { bw = rw; bx = parseFloat(r.getAttribute("x")) || 0; } });
    var set = function (x, w) { x = Math.max(bx, Math.min(bx + bw - w, x)); svg.setAttribute("viewBox", [x, vb.y, w, vb.height].map(function (v) { return +(+v).toFixed(2); }).join(" ")); return x; };
    var w = Math.min(vb.height * a.width / a.height, bw), x = set(vb.x + vb.width / 2 - w / 2, w);
    var u = null; [].forEach.call(svg.querySelectorAll("[data-who]"), function (g) { var r = figBox(g); if (!r.width || r.height < a.height * .08) return;
      u = u ? { l: Math.min(u.l, r.left), r: Math.max(u.r, r.right) } : { l: r.left, r: r.right }; });
    var cw = colPct() / 100 * a.width;
    var side = !u || (a.right - u.r) >= (u.l - a.left) ? "r" : "l";
    pg.classList.toggle("sl", side === "l"); pg.classList.toggle("sr", side === "r");
    if (!u) return;
    var fc = side === "r" ? a.left + (a.width - cw) / 2 : a.left + cw + (a.width - cw) / 2, ctm = svg.getScreenCTM(); if (!ctm || !ctm.a) return;
    set(x - (fc - (u.l + u.r) / 2) / ctm.a, w);
  }
  function onResize() {
    if (!R || !R.root) return; var s = wantLand();
    if (s === land()) return;
    R.root.classList.toggle("ls", s); var k = R.i; R.i = -1;
    [].forEach.call(R.root.querySelectorAll(".bk-pg"), function (x) { x.remove(); });   // no page animation for a rotation
    go(k);   // rebuild this page in the new layout
  }
  function start(b, key, ch, page, opt) {
    css(); stop(); var R0 = 0;
    markGuide();
    var s = load(), c = s[key] || {}, start = 0;
    if (typeof page === "number") start = page;
    else if (b.web && c.page > 1 && c.page < b.pages.length - 2) R0 = c.page;   // shelf books: continue from the cover, any day
    else if (!b.web && c.day === today() && c.page > 0 && c.page < b.pages.length - 1) start = c.page;
    var hi = helpIndex(b);
    if (start === hi && did(b.game, b.task)) { start = hi + 1; opt = opt || { back: 1 }; }
    R = { ch: ch, key: key, b: b, i: -1, auto: false, sound: false, z: zPref(), resumeAt: R0 };   // the voice starts off: a grown-up turns it on (Listen, play or the speaker)
    var root = D.createElement("div"); root.className = "bk" + (b.dark ? " dk" : ""); root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", T(b.title));
    root.innerHTML = '<div class="bk-blur"></div><div class="bk-stage"><div class="bk-top">' +
      '<button class="bk-ib bk-close" aria-label="' + L("Tutup buku", "Close the book") + '">' + IC.x + "</button>" +
      '<div class="bk-chip" aria-label="' + L("Bintang ditemukan", "Stars found") + '">' + starSvg() + '<span class="bk-fn">0/0</span></div><span class="bk-sp"></span>' +
      '<button class="bk-ib bk-sz" aria-label="' + L("Ukuran huruf", "Text size") + '" style="font:900 17px Nunito,sans-serif">Aa</button>' +
      '<button class="bk-ib bk-pp" hidden></button>' +
      '<button class="bk-ib bk-snd" aria-label="' + L("Bacakan", "Read aloud") + '"></button></div>' +
      '<div class="bk-nav"><button class="bk-arrow prev" aria-label="' + L("Halaman sebelumnya", "Previous page") + '">' + IC.prev + '</button><div class="bk-dots"></div><button class="bk-eqp" aria-label="' + L("Jeda", "Pause") + '">' + IC.sound + '<span class="bk-eq"><i></i><i></i><i></i><i></i><i></i></span><b>' + L("Mo membaca", "Mo is reading") + '</b></button>' +
      '<button class="bk-arrow next" aria-label="' + L("Halaman berikutnya", "Next page") + '">' + IC.next + "</button></div></div>";
    try { R.turns = ch >= 0 && CHTURN[ch] ? CHTURN[ch] : turnsOf(b); } catch (e) { R.turns = {}; }
    D.body.appendChild(root); R.root = root; root.classList.toggle("ls", wantLand()); W.addEventListener("resize", onResize);
    root.querySelector(".bk-close").onclick = close;
    root.querySelector(".bk-arrow.prev").onclick = function () { go(R.i - 1); };
    root.querySelector(".bk-arrow.next").onclick = function () { go(R.i + 1); };
    root.querySelector(".bk-snd").onclick = function () { R.sound = !R.sound; R.paused = null; if (!R.sound) { R.auto = false; stop(); } else narrate(); paintTop(); };
    root.querySelector(".bk-pp").onclick = function () { if (cur) pauseRead(); else playRead(); };
    root.querySelector(".bk-eqp").onclick = function () { pauseRead(); };
    root.querySelector(".bk-sz").onclick = function () { openSettings(); };
    root.style.setProperty("--bkz", R.z);
    var x0 = null, y0 = 0;
    root.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; });
    root.addEventListener("pointerup", function (e) {
      if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(R.i + (dx < 0 ? 1 : -1));
    });
    D.addEventListener("keydown", onKey);
    D.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { root.classList.add("open"); });
    go(start, opt);
    return true;
  }
  function onKey(e) { if (!R) return; if (e.key === "ArrowRight") go(R.i + 1); else if (e.key === "ArrowLeft") go(R.i - 1); else if (e.key === "Escape") close(); }
  function close() {
    if (!R) return; stop(); recFree(); savePos();
    try { if (W.BMBookVoice) BMBookVoice.release(); } catch (e) {}
    try { if (W.BMBookSnd) BMBookSnd.amb(null); } catch (e) {}
    var root = R.root, bk = R.b; R = null; root.classList.remove("open");
    if (bk.onClose) setTimeout(function () { try { bk.onClose(); } catch (e) {} }, 0);
    D.removeEventListener("keydown", onKey); W.removeEventListener("resize", onResize); D.documentElement.style.overflow = "";
    setTimeout(function () { root.remove(); }, 300);
    try { W.BMStory && BMStory.refresh && BMStory.refresh(); } catch (e) {}
  }
  function markGuide() {
    try { var m = /([^\/]+?)(?:\.html)?$/.exec(location.pathname); sessionStorage.setItem("bm_guide_" + (m ? m[1] : ""), String(Date.now())); } catch (e) {}
  }
  function helpIndex(b) { for (var i = 0; i < b.pages.length; i++) if (b.pages[i].k === "help") return i; return -1; }
  function helped() { return did(R.b.game, R.b.task); }
  function blocked(i) { var p = R.b.pages[R.i]; return p && p.k === "help" && !helped() && i > R.i; }

  /* a quiet place sound under the reading (bm-booksnd.js): birds outdoors, crickets at night; only with the voice on */
  function ambSync() {
    if (!W.BMBookSnd) return; var p = R && R.b.pages[R.i], k = null;
    if (R && R.sound && p && p.k !== "cover" && p.k !== "end" && p.k !== "parent") {
      if (p.night || (R.b.web && R.root.classList.contains("dk"))) k = "night";
      else if (p.bg && /^(garden|yard|pets|farm|house)$/.test(p.bg)) k = "birds";
    }
    BMBookSnd.amb(k);
  }
  function paintTop() {
    ambSync();
    var f = found().length, n = storyPages(), root = R.root;
    root.querySelector(".bk-fn").textContent = f + "/" + n;
    var snd = root.querySelector(".bk-snd"); snd.innerHTML = R.sound ? IC.sound : IC.mute; snd.classList.toggle("off", !R.sound);
    var P = R.b.pages, last = P.length - 1;
    // a compact "5 / 18" with a progress bar (a dot per page didn't fit small phones)
    root.querySelector(".bk-dots").innerHTML = '<b>' + Math.min(R.i, last) + " / " + last + '</b><span class="bar"><i style="width:' + Math.round(R.i / last * 100) + '%"></i></span>';
    var p = P[R.i];
    root.classList.toggle("onend", p.k === "end"); root.classList.toggle("onsheet", p.k === "parent");
    root.querySelector(".bk-arrow.prev").hidden = R.i <= 0;
    var nx = root.querySelector(".bk-arrow.next"); nx.hidden = R.i >= P.length - 1 || p.k === "cover" || (p.k === "help" && !helped());
    nx.classList.remove("pulse");
    paintPP();
  }

  function go(i, opt) {
    if (!R) return; var P = R.b.pages;
    if (i < 0 || i >= P.length || i === R.i) return;
    if (blocked(i)) { var hb = R.root.querySelector(".bk-help"); if (hb) { hb.classList.remove("shake"); void hb.offsetWidth; hb.classList.add("shake"); } return; }
    var back = i < R.i, stage = R.root.querySelector(".bk-stage"), old = stage.querySelector(".bk-pg:not(.out)");
    stop(); recFree(); R.paused = null; R.want = null; R.i = i; savePos(); sfx("tap");
    var pg = build(P[i], i); pg.classList.add("in"); if (back) pg.classList.add("back");
    stage.insertBefore(pg, R.root.querySelector(".bk-top"));
    if (old) { old.classList.add("out"); if (back) old.classList.add("back"); setTimeout(function () { old.remove(); }, 520); }
    var p = P[i];
    R.root.querySelector(".bk-blur").style.backgroundImage = p.bg ? "url(" + BGP + p.bg + "-v" + (BGV[p.bg] || 2) + ".webp)" : p.blur ? "url(" + p.blur + ")" : "none";
    paintTop(); R.root.classList.toggle("oncover", p.k === "cover");
    if (opt && opt.back) { confetti(); sayOne(T(UI.back), function () { narrate(); }); return; }
    if (p.cheer) confetti();
    requestAnimationFrame(function () { if (!R) return; foldQuote(pg); if (land()) landSvg(pg); frameCast(pg, R.b.pages[i]); reframe(pg, R.b.pages[i]); liftFeet(pg, R.b.pages[i]); ground(pg); placeStar(pg); camera(pg, i); });
    setTimeout(function () { if (R && R.i === i) narrate(); }, 420);
    if (R.turns && R.turns[i]) setTimeout(function () { if (R && R.i === i && !cur && !(ss && ss.speaking)) showTurn(i, function () { autoNext(i); }); }, 1600);   // voice off (or nothing being read): the moment comes on its own
  }

  /* ── the camera: pages in the same room shouldn't all look the same ──
     a new place opens wide (settling in); more pages in that place get a close-up on the
     characters, a slow push-in or a slow pan, never the same framing twice in a row;
     sad / scared / hugging pages get a close-up. */
  function sceneOf(p) { if (!p) return ""; if (p.bg) return p.bg; var m = p.svg && /story-bg-([\w-]+)\.webp/.exec(p.svg); return m ? m[1] : p.svg ? "drawn" : ""; }
  var FEEL = /\b(sedih|menangis|nangis|takut|kaget|peluk|memeluk|cemas|khawatir|malu|marah|sad|cry|cried|crying|tears|scared|afraid|frightened|hug|hugged|worried|shy|angry|upset)\b/i;
  /* keep everyone inside the picture on narrow phones: a crowded group shrinks a little (the family keeps its
     height ratios), then anyone poking out of a side is moved in. Pages anchored to the background (bgx) stay put. */
  function frameCast(pg, p) {
    var art = pg.querySelector(".bk-art"); if (!art || !p || p.bgx || p.k === "cover") return;
    var W = art.offsetWidth; if (!W) return;   // layout sizes (offsetWidth), not the pop-in animation's
    var figs = [].slice.call(art.querySelectorAll(".bk-fig")); if (!figs.length) return;
    var sum = 0; figs.forEach(function (f) { sum += f.offsetWidth; });
    var sc = Math.min(1, (W * .98) / (sum * .8 || 1));
    figs.forEach(function (f) {
      if (sc < 1) f.style.height = (parseFloat(f.style.height) * sc).toFixed(2) + "%";
      var w = f.offsetWidth, cx = parseFloat(f.style.left) / 100 * W, m = W * .02, dx = 0;
      if (cx - w / 2 < m) dx = m - (cx - w / 2); else if (cx + w / 2 > W - m) dx = (W - m) - (cx + w / 2);
      if (dx) f.style.left = ((cx + dx) / W * 100).toFixed(1) + "%";
    });
  }
  /* contact shadows under the feet, placed from the laid-out figure (after frameCast), so they follow flips, bgx pages and
     phone reframing: a soft pool under both feet plus a darker core where the weight is (FOOT). */
  function ground(pg) {
    var art = pg.querySelector(".bk-art"); if (!art) return; var W = art.offsetWidth, H = art.offsetHeight; if (!W || !H) return;
    [].forEach.call(art.querySelectorAll(".bk-shadow"), function (sh) {
      var f = sh.nextElementSibling; if (!f || !f.classList.contains("bk-fig")) return;
      var ft = FOOT[sh.getAttribute("data-f")] || [.5, .5, .5, .6], fl = f.classList.contains("flip"), fw = f.offsetWidth, x0 = f.offsetLeft - fw / 2;
      var c1 = fl ? 1 - ft[0] : ft[0], c2 = fl ? 1 - ft[2] : ft[2], air = sh.classList.contains("air");
      var w = Math.max(ft[3], ft[1]) * fw * (air ? .75 : 1.18), cx = x0 + c2 * fw;
      sh.style.left = (cx / W * 100).toFixed(2) + "%"; sh.style.width = (w / W * 100).toFixed(2) + "%";
      sh.style.height = (Math.max(6, Math.min(w * .2, fw * .12)) / H * 100).toFixed(2) + "%";
      var i = sh.firstChild; if (i) { i.style.width = Math.min(92, ft[1] * fw * 1.05 / w * 100).toFixed(1) + "%"; i.style.left = (50 + (c1 - c2) * fw / w * 100).toFixed(1) + "%"; }
    });
  }
  function camera(pg, i) {
    var P = R.b.pages, p = P[i], art = pg.querySelector(".bk-art");
    if (!art || !p || /^(cover|parent|end)$/.test(p.k || "")) return;
    var sc = sceneOf(p); if (!sc) return;
    var run = 0; for (var k = 1; k < i; k++) if (sceneOf(P[k]) === sc) run++;   // earlier pages in this place
    var cams = ["close", "push", "panl", "close", "panr", "low"], cam = run === 0 ? "est" : cams[(run - 1 + (i % 2)) % cams.length];
    var txt = String((p.t && (p.t[0] + " " + p.t[1])) || "");
    if (run > 0 && FEEL.test(txt)) cam = "close";
    if (R.turns && R.turns[i] && R.turns[i].some(hands)) cam = "est";   // hands-on pages stay wide and still, so nothing drifts away from a finger
    if (p.cam) cam = p.cam;   // a page can pin its framing (e.g. "est" when a wide cast would be cut off)
    if (land() && cam !== "est") cam = "push";   // landscape: a gentle push-in only, so nobody drifts under the text column
    if (cam === "close" || cam === "push") {
      // frame the characters: origin at their feet, as close as fits under the text card
      var a = art.getBoundingClientRect(), u = null;
      art.querySelectorAll("svg [data-who],.bk-fig").forEach(function (el) {
        var r = figBox(el); if (!r.width || r.height < a.height * .08) return;
        var l = r.left, rr = r.right;
        u = u ? { l: Math.min(u.l, l), r: Math.max(u.r, rr), t: Math.min(u.t, r.top), b: Math.max(u.b, r.bottom) } : { l: l, r: rr, t: r.top, b: r.bottom };
      });
      if (!u) { cam = cam === "close" ? "low" : "push"; art.style.setProperty("--cx", "50%"); art.style.setProperty("--cy", "75%"); art.style.setProperty("--s", "1.1"); }
      else {
        // the card only limits the zoom when it is above the characters (in landscape it is a column beside them)
        var card = pg.querySelector(".bk-card"), crc = card && card.getBoundingClientRect(), cb = crc && !(crc.left > u.r - 8 || crc.right < u.l + 8) ? crc.bottom + 8 : a.top + a.height * (card ? .06 : .2);
        var feet = Math.min(u.b, a.bottom - a.height * .04), cx = (u.l + u.r) / 2;
        var s = Math.min(1.26, (a.width * .94) / Math.max(1, u.r - u.l), feet - u.t > 0 ? (feet - cb) / (feet - u.t) : 1.2);
        if (cam === "push") s = Math.min(s, land() ? 1.05 : 1.1);
        if (land()) s = Math.max(1, s);   // never zoom out: the screen edge would show
        // keep everyone inside the frame: zooming by s about origin O moves x to O + (x - O)s, so O must sit in [lo, hi]
        var m = a.width * .03, L = a.left + m, Rr = a.right - m;
        s = Math.min(s, (Rr - L) / Math.max(1, u.r - u.l));
        if (s > 1.001) { var lo = (s * u.r - Rr) / (s - 1), hi = (s * u.l - L) / (s - 1); cx = Math.max(lo, Math.min(hi, cx)); }
        if (s < 1.06 && !land()) cam = run % 2 ? "panl" : "panr";
        else { art.style.setProperty("--cx", ((cx - a.left) / a.width * 100).toFixed(1) + "%"); art.style.setProperty("--cy", ((feet - a.top) / a.height * 100).toFixed(1) + "%"); art.style.setProperty("--s", s.toFixed(3)); }
      }
    }
    if (cam !== "est" && cam === R.lastCam && !land()) cam = { close: "low", low: "push", panl: "panr", panr: "low", push: "panl" }[cam];   // never the same framing twice in a row
    R.lastCam = cam;
    if (/^(panl|panr|low)$/.test(cam)) fitPan(art, cam);
    art.classList.add("cam-" + cam); pg.setAttribute("data-cam", cam);
  }

  /* a long grown-up quote (hadith / ayah) on a small screen folds to two lines; a tap opens it.
     The child's story line and any Arabic du'a stay as they are. */
  function foldQuote(pg) {
    var q = pg.querySelector(".bk-card .bk-quote"), card = pg.querySelector(".bk-card"), art = pg.querySelector(".bk-art"); if (!q || !card || !art || land()) return;
    if (card.offsetHeight < art.offsetHeight * .34 || q.offsetHeight < 60) return;
    q.classList.add("fold"); q.setAttribute("role", "button"); q.setAttribute("aria-expanded", "false"); q.setAttribute("title", L("Ketuk untuk membaca semuanya", "Tap to read it all"));
    q.addEventListener("click", function (e) { e.stopPropagation(); var o = q.classList.toggle("open"); q.setAttribute("aria-expanded", o ? "true" : "false"); });
  }
  /* shelf-book pictures were framed for a wide page: on a phone the text card sits over the grown-ups' heads.
     Slide the picture down until every head clears the card (legs may leave the bottom; each figure keeps at
     least its top 62% on screen, 40% under a very full card), then zoom out a little if that is not enough. The background picture reaches
     far above the frame, so nothing empty shows. */
  function reframe(pg, p) {
    if (!p || !p.svg || p.k === "cover") return;
    var svg = pg.querySelector(".bk-svgw svg"), art = pg.querySelector(".bk-art"), card = pg.querySelector(".bk-card"); if (!svg || !art || !card) return;
    var a = art.getBoundingClientRect(), cr = card.getBoundingClientRect(), cb = cr.bottom + 6, figs = [];
    // only figures that stand under the card (in landscape the card is a side column, usually beside them)
    [].forEach.call(svg.querySelectorAll("[data-who]"), function (g) { var r = figBox(g); if (r.height > a.height * .08 && r.right > a.left && r.left < a.right && r.right > cr.left + 8 && r.left < cr.right - 8) figs.push(r); });
    if (!figs.length) return;
    var top = Math.min.apply(null, figs.map(function (r) { return r.top; })), need = cb - top; if (need <= 2) return;
    var vb = svg.viewBox && svg.viewBox.baseVal, ctm = svg.getScreenCTM(); if (!vb || !vb.width || !ctm || !ctm.d) return;
    var k = ctm.d, bgi = svg.querySelector('image[href*="story-bg"]'), bgTop = bgi ? parseFloat(bgi.getAttribute("y")) : NaN;
    var visTop = (a.top - ctm.f) / k, upRoom = isNaN(bgTop) ? need : (visTop - bgTop) * k, low = a.bottom - 40;
    var keep = (cb - a.top) / a.height > .55 ? .4 : .62;   // a very full card (a du'a with its reading): head and shoulders are enough
    var room = Math.min.apply(null, figs.map(function (r) { return low - r.top - r.height * keep; }));
    var d = Math.max(0, Math.min(need, room, upRoom)), rest = need - d, f = 1;
    if (rest > 2) { var D = a.bottom - (top + d); f = Math.min(1.3, D / Math.max(1, D - rest)); }
    var w = vb.width * f, h = vb.height * f, x = vb.x - (w - vb.width) / 2, y = vb.y + vb.height - h - d / (k / f);
    if (!isNaN(bgTop)) y = Math.max(y, bgTop + (h - (a.height / (k / f))));   // never show above the background picture
    svg.setAttribute("viewBox", [x, y, w, h].map(function (v) { return +v.toFixed(2); }).join(" "));
    // still too high? (the background ran out) — check again after the move and lift no further
    if (!isNaN(bgTop)) { var c2 = svg.getScreenCTM(); if (c2 && (a.top - c2.f) / c2.d < bgTop - .5) { y += bgTop - (a.top - c2.f) / c2.d; svg.setAttribute("viewBox", [x, y, w, h].map(function (v) { return +v.toFixed(2); }).join(" ")); } }
  }
  /* shelf-book pictures: lift the picture until every figure's feet stand above the bottom controls (arrows, page
     counter, "Mo is reading" bar) — the floor moves with it, so they still stand on the ground (owner, 23 Dec 2026).
     Never so far that a head goes under the text card or the picture's floor runs out. */
  function navBoxes() {
    var nv = R && R.root.querySelector(".bk-nav"); if (!nv) return [];
    var pr = nv.querySelector(".bk-arrow.prev"), nx = nv.querySelector(".bk-arrow.next"), out = [];
    [pr, nx].forEach(function (b) { if (b) { var r = b.getBoundingClientRect(); if (r.width) out.push(r); } });
    // the counter and the reading bar take turns in the middle: reserve the taller of the two, between the arrows
    var mid = 1e9; [".bk-dots", ".bk-eqp"].forEach(function (q) { var e = nv.querySelector(q), r = e && e.getBoundingClientRect(); if (r && r.height) mid = Math.min(mid, r.top, r.bottom - 44); });
    if (mid < 1e8) { var L0 = out[0] ? out[0].right : 0, R0 = out[1] ? out[1].left : W.innerWidth; out.push({ left: L0, right: R0, top: mid }); }
    return out;
  }
  // which figures stand with their feet behind the bottom controls (feet below the screen = a close-up crop: left as it is)
  function underNav(list, nb, a, cr, box) {
    var out = [], VH = W.innerHeight;
    list.forEach(function (el) {
      var r = (box || figBox)(el), n0 = 0; if (!(r.height > a.height * .08) || r.right < a.left || r.left > a.right || r.bottom > VH + 4) return;
      nb.forEach(function (n) { if (r.right - 12 > n.left && r.left + 12 < n.right) n0 = Math.max(n0, r.bottom - n.top + 12); });
      if (n0 > 2) out.push({ el: el, r: r, need: n0, room: cr && r.right > cr.left + 8 && r.left < cr.right - 8 ? r.top - cr.bottom - 6 : 1e9 });
    });
    return out;
  }
  function liftFeet(pg, p) {
    if (!p || p.k === "cover") return;
    var art = pg.querySelector(".bk-art"), card = pg.querySelector(".bk-card"), nb = navBoxes(); if (!art || !nb.length) return;
    var a = art.getBoundingClientRect(), cr = card ? card.getBoundingClientRect() : null;
    if (!p.svg) return liftCast(pg, p, art, a, cr, nb);
    var svg = pg.querySelector(".bk-svgw svg"); if (!svg) return;
    var hit = underNav([].slice.call(svg.querySelectorAll("[data-who]")), nb, a, cr); if (!hit.length) return;
    var need = 0, room = 1e9; hit.forEach(function (h) { need = Math.max(need, h.need); room = Math.min(room, h.room); });
    var vb = svg.viewBox && svg.viewBox.baseVal, ctm = svg.getScreenCTM(); if (!vb || !vb.width || !ctm || !ctm.d) return;
    var k = ctm.d, bgi = svg.querySelector('image[href*="story-bg"]'), bgRoom = 0;
    if (bgi) { var bb = parseFloat(bgi.getAttribute("y")) + parseFloat(bgi.getAttribute("height")); if (!isNaN(bb)) bgRoom = Math.max(0, (bb - (a.bottom - ctm.f) / k) * k); }
    // 1) where the background goes on below the screen, slide the whole picture up
    var d = Math.max(0, Math.min(need, room, bgRoom));
    if (d >= 2) { svg.setAttribute("viewBox", [vb.x, vb.y + d / k, vb.width, vb.height].map(function (v) { return +v.toFixed(2); }).join(" ")); room -= d; }
    // 2) then step those figures back on the floor (a touch smaller, as things further away are) as far as their heads allow,
    // 3) and if a head would reach the card, shrink the figure about its head instead (at most to 82%)
    var e = Math.max(0, Math.min(need - d, room)), sc = 1 - .3 * e / a.height;
    hit.forEach(function (h) {
      var host = h.el.parentNode; if (!host || host === svg || host.tagName.toLowerCase() !== "g") return;
      var rem = h.need - d - e, H = h.r.height * sc, t = "";
      if (host.getAttribute("data-lift") == null) host.setAttribute("data-lift", host.getAttribute("transform") || "");
      var base = host.getAttribute("data-lift");
      if (rem > 2 && H > 0) {
        var s2 = Math.max(.82, (H - rem) / H), m = host.getScreenCTM(), pt = svg.createSVGPoint(); if (!m) return;
        pt.x = (h.r.left + h.r.right) / 2; pt.y = h.r.top; var lp = pt.matrixTransform(m.inverse()), ty = lp.y;
        t = "translate(0 " + (-e / k).toFixed(2) + ") " + base + " scale(" + sc.toFixed(3) + ") translate(0 " + ty.toFixed(2) + ") scale(" + s2.toFixed(3) + ") translate(0 " + (-ty).toFixed(2) + ")";
      } else if (e >= 2) t = "translate(0 " + (-e / k).toFixed(2) + ") " + base + " scale(" + sc.toFixed(3) + ")";
      if (t) host.setAttribute("transform", t);
    });
  }
  /* Cerita Mo chapters: the same for the cut-out figures (not on sink / in-bed pages, where the picture places them) */
  function liftCast(pg, p, art, a, cr, nb) {
    if (p.bgx || p.fg || !a.height) return;
    // layout boxes, not the pop-in animation's (offsetParent = the picture layer; .bk-fig is centred with translateX(-50%))
    var lay = function (f) { var o = f.offsetParent, q = o ? o.getBoundingClientRect() : a, w = f.offsetWidth, l = q.left + f.offsetLeft - w / 2, t = q.top + f.offsetTop;
      return { left: l, right: l + w, top: t, bottom: t + f.offsetHeight, width: w, height: f.offsetHeight }; };
    var hit = underNav([].slice.call(art.querySelectorAll(".bk-fig")), nb, a, cr, lay); if (!hit.length) return;
    var need = 0, room = 1e9; hit.forEach(function (h) { need = Math.max(need, h.need); room = Math.min(room, h.room); });
    var e = Math.max(0, Math.min(need, room, a.height * .045));   // a small step back keeps them on the lawn / the floor
    hit.forEach(function (h) {
      var f = h.el, rem = Math.max(0, h.need - e), hp = f.offsetHeight || h.r.height, s2 = rem > 2 ? Math.max(.84, (hp - rem) / hp) : 1;
      var up = e + hp * (1 - s2), sh = f.previousElementSibling;
      f.style.bottom = (parseFloat(f.style.bottom) + up / a.height * 100).toFixed(2) + "%";
      if (s2 < 1) f.style.height = (parseFloat(f.style.height) * s2).toFixed(2) + "%";
      if (sh && sh.classList.contains("bk-shadow")) sh.style.top = (parseFloat(sh.style.top) - up / a.height * 100).toFixed(2) + "%";
    });
  }
  /* how far the camera may zoom about (50%, oy) before someone's head goes under the text card */
  function headCap(art, oy) {
    var pg = art.closest(".bk-pg"), card = pg && pg.querySelector(".bk-card"); if (!card) return 9;
    var a = art.getBoundingClientRect(), cr = card.getBoundingClientRect(); if (cr.left > a.right - 20 || cr.right < a.left + 20) return 9;
    var cb = cr.bottom + 6 - a.top, O = a.height * oy, t = 1e9;
    [].forEach.call(art.querySelectorAll(".bk-fig,svg [data-who]"), function (el) { var r = figBox(el); if (r.height > a.height * .08 && r.right > cr.left + 8 && r.left < cr.right - 8) t = Math.min(t, r.top - a.top); });
    if (t >= O || t > 1e8) return 9;
    return Math.max(1, (O - cb) / (O - t));
  }
  /* pans and the low angle zoom about the middle (50% 80%): shrink the zoom / the sweep until no figure leaves the frame */
  function fitPan(art, cam) {
    var W = art.offsetWidth; if (!W) return; var l = W, r = 0;
    [].forEach.call(art.querySelectorAll(".bk-fig"), function (f) { var w = f.offsetWidth; l = Math.min(l, f.offsetLeft - w * .4); r = Math.max(r, f.offsetLeft + w * .4); });
    var a0 = art.getBoundingClientRect();
    [].forEach.call(art.querySelectorAll("svg [data-who]"), function (g) { var b = figBox(g); if (!b.width) return; l = Math.min(l, b.left - a0.left); r = Math.max(r, b.right - a0.left); });
    var cap = headCap(art, .8);
    if (r <= l) { l = W * .3; r = W * .7; }
    var m = W * .03, O = W / 2, S = Math.min(cam === "low" ? 1.08 : 1.14, cap);
    var fitS = Math.min((O - m) / Math.max(1, O - l), (W - m - O) / Math.max(1, r - O));
    if (cam === "low") { art.style.setProperty("--ls", Math.max(1, Math.min(S, fitS)).toFixed(3)); return; }
    S = Math.min(S, fitS); if (S < 1.02) { art.style.setProperty("--ps", "1"); art.style.setProperty("--pt", "0%"); return; }
    var T = Math.min(W * .04, l - O - (m - O) / S, (W - m - O) / S - r + O);
    art.style.setProperty("--ps", S.toFixed(3)); art.style.setProperty("--pt", Math.max(0, T / W * 100).toFixed(2) + "%");
  }
  function placeStar(pg) {
    var st = pg.querySelector(".bk-star"); if (!st) return;
    var box = pg.getBoundingClientRect(); if (!box.height) return;
    var strict = true, hit = function () { var r = st.getBoundingClientRect(), bad = false;
      pg.querySelectorAll(strict ? ".bk-card,.bk-act,.bk-turn,.bk-fig" : ".bk-card,.bk-act,.bk-turn").forEach(function (el) { var q = el.getBoundingClientRect(); if (r.right > q.left - 6 && r.left < q.right + 6 && r.bottom > q.top - 6 && r.top < q.bottom + 6) bad = true; });
      // shelf-book characters: keep the star off their faces (the top third of each figure)
      if (strict) pg.querySelectorAll(".bk-art svg [data-who]").forEach(function (g) { var q = figBox(g); if (!q.width) return; var fb = q.top + q.height * .36; if (r.right > q.left && r.left < q.right && r.bottom > q.top - 6 && r.top < fb) bad = true; });
      var nav = R.root.querySelector(".bk-nav").getBoundingClientRect(); if (r.bottom > nav.top - 8) bad = true; return bad; };
    if (!hit()) return;
    // try a few spots below the text card, left and right of the middle
    var card = pg.querySelector(".bk-card"), ac = pg.querySelector(".bk-artc") || pg, ar = ac.getBoundingClientRect();
    var top0 = card && !land() ? (card.getBoundingClientRect().bottom - box.top) / box.height * 100 + 7 : 30;
    var xs = [12, 88, 24, 76, 50], ys = [top0, top0 + 8, top0 + 16];
    // spots are % of the picture (a spread's picture is only the left page), set as % of the page
    var put = function (x, y) { st.style.left = ((ar.left - box.left + x / 100 * ar.width) / box.width * 100).toFixed(2) + "%"; st.style.top = ((ar.top - box.top + y / 100 * ar.height) / box.height * 100).toFixed(2) + "%"; };
    for (var pass = 0; pass < 2; pass++, strict = false)
      for (var a = 0; a < ys.length; a++) for (var b = 0; b < xs.length; b++) { put(xs[b], Math.min(80, ys[a])); if (!hit()) return; }
    // no free spot (a very full page on a small phone): tuck it on the text card's top corner
    if (card) { var c = card.getBoundingClientRect(); st.style.left = ((c.right - box.left) / box.width * 100 - 3) + "%"; st.style.top = ((c.top - box.top) / box.height * 100 + 1) + "%"; }
  }
  function text(p) { return age() === "2-3" && p.s ? T(p.s) : T(p.t); }
  function build(p, i) {
    var pg = D.createElement("div"); pg.className = "bk-pg";
    if (land()) { if (!p.svg) p = landPage(p); pg.classList.add(p._side === "l" ? "sl" : "sr"); }
    var h = "";   // the picture goes in .bk-art (the "camera" frames it; on the cover it is the window between title and buttons)
    if (p.svg) h += '<div class="bk-svgw">' + p.svg.replace("<svg", '<svg preserveAspectRatio="xMidYMax slice"') + "</div>";
    if (p.bg) { var zc = (p.k !== "cover" && SCN[p.bg]) || {}, bz = p.bz || zc.z || 1, by = p.by != null ? p.by : (zc.y != null ? zc.y : 50);
      var bgPos = (p.fx || 50) + "% " + by + "%", bgSz = bz > 1 ? "auto " + (bz * 100).toFixed(0) + "%" : "cover";
      h += '<div class="bk-bg' + (p.dry ? " dry" : "") + '" style="background-image:url(' + BGP + p.bg + '-v' + (BGV[p.bg] || 2) + '.webp);background-position:' + bgPos + ";background-size:" + bgSz + '"></div>';
      // fg: a cut of the picture itself drawn over the figures (the bed's own quilt), masked by <bg>-<fg>-mask.png and moving with the picture
      if (p.fg) { var mk = "url(" + BGP + p.bg + "-" + p.fg + "-mask.png)";
        var fgH = '<div class="bk-bg bk-fg" style="background-image:url(' + BGP + p.bg + '-v' + (BGV[p.bg] || 2) + '.webp);background-position:' + bgPos + ";background-size:" + bgSz +
          ";-webkit-mask-image:" + mk + ";mask-image:" + mk + ";-webkit-mask-position:" + bgPos + ";mask-position:" + bgPos + ";-webkit-mask-size:" + bgSz + ";mask-size:" + bgSz + ';-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat"></div>'; } }
    if (p.night) { h += nightSky(p.bg); pg.classList.add("night"); }
    var lk = R.b.look && p.bg && LIGHT[p.bg]; if (lk) pg.classList.add("bk-lk");
    (p.props || []).forEach(function (q) { if (!q[7]) h += prop(q, p); });
    var front = "";   // cast entries with c[5] stand in front of the fg cut (e.g. Umi beside the bed)
    faceEachOther(p).forEach(function (c, j) {
      var h0 = h; if (c[5]) h = "";
      var floor = c[6] || p.floor || 92, fs = (p.k !== "cover" && p.bg && SCN[p.bg] && SCN[p.bg].fs) || 1; c = c.slice(); c[1] = bgX(p, c[1]); c[2] = +(c[2] * fs).toFixed(2);
      var air = AIR[c[0]] || 0;
      h += (NOSH[c[0]] || (p.fg && !c[5]) ? "" : '<div class="bk-shadow' + (air ? " air" : "") + '" data-f="' + c[0] + '" style="left:' + c[1] + '%;top:' + floor + '%;width:' + (c[2] * 0.4) + '%"><i style="left:50%;width:60%"></i></div>') +
        '<div class="bk-fig' + (c[4] ? " flip" : "") + (c[8] != null ? " legs" : "") + '" data-who="' + c[3] + '" data-j="' + j + '" style="left:' + c[1] + "%;bottom:" + (100 - floor + air * c[2]).toFixed(2) + "%;height:" + c[2] + "%" + (FIGAR[c[0]] ? ";aspect-ratio:" + FIGAR[c[0]] : "") + '"><img src="' + FIG + c[0] + '.webp" alt="" draggable="false"' +
(function (k) { return k ? ' style="clip-path:' + k + '"' : ""; })(figClip(c, p, floor)) + (FIGAR[c[0]] ? "" : ' onload="this.parentNode.style.aspectRatio=this.naturalWidth+\'/\'+this.naturalHeight"') + '>' + (lk ? lit(c, p, floor, lk) : "") + hold(c) + '</div>';
      if (c[5]) { front += h; h = h0; }
    });
    if (typeof fgH === "string") h += fgH;
    (p.props || []).forEach(function (q) { if (q[7] === 2) h += prop(q, p); });
    h += front;
    (p.props || []).forEach(function (q) { if (q[7] && q[7] !== 2) h += prop(q, p); });
    if (lk) h += '<div class="bk-grain" aria-hidden="true"></div>';
    h = '<div class="bk-art">' + h + "</div>";
    if (p.k !== "cover") h = '<div class="bk-artc">' + h + "</div>";   // clips the camera's zoom (in a spread the text page sits beside it)
    if (p.k === "cover") { var cv = cover(); h = '<div class="bk-cvw">' + cv[0] + h + cv[1] + "</div>"; pg.classList.add("cv"); }
    else if (p.k === "parent") h += parentCard(p);
    else if (p.k === "end") h += endPage();
    else {
      var other = biPref() && p.t ? String(en() ? p.t[0] : p.t[1] || "").replace(/\{n\},\s*/g, "").replace(/\{n\}/g, kidName() || (en() ? "kamu" : "you")) : "";
      h += '<div class="bk-card"><p class="bk-txt" data-say="main">' + words(text(p)) + "</p>" + (other && other !== T(p.t) ? '<p class="bk-bi" lang="' + (en() ? "id" : "en") + '">' + esc(other) + "</p>" : "") + (p.q ? '<p class="bk-quote">' + esc(T(p.q)) + "</p>" : "") +
        (p.du && DUAAR[p.du] ? '<div class="bk-ar' + (DUAAR[p.du].length > 60 ? " long" : "") + '"><div class="a" lang="ar" dir="rtl">' + DUAAR[p.du] + '</div><button class="bk-duap" data-d="' + p.du + '">' + IC.play.replace("<svg", '<svg style="width:16px;height:16px"') + L("Dengar doa ini", "Hear this du'a") + '</button><div class="bk-yt">' + L("Giliranmu! Ucapkan bersama, ya.", "Your turn! Say it together.") + "</div></div>" : "") +
        (p.ar ? '<div class="bk-ar' + (p.ar.a.length > 60 ? " long" : "") + '"><div class="a" lang="ar" dir="rtl">' + p.ar.a + '</div><div class="m">' + esc(T(p.ar.m)) + "</div></div>" : "") + "</div>";
      if (p.k === "choice") h += '<div class="bk-act row"><div class="bk-q">' + esc(T(p.choice.q)) + "</div>" + p.choice.o.map(function (o, k) { return '<button class="bk-btn w bk-opt" data-k="' + k + '">' + esc(T(o.l)) + "</button>"; }).join("") + "</div>";
      if (p.k === "chant") h += '<div class="bk-act side"><div class="bk-q">' + esc(T(p.chant)) + '</div><button class="bk-mic" aria-label="' + L("Aku sudah bilang!", "I said it!") + '">' + IC.mic + "</button></div>";
      if (p.k === "help") h += helpBox();
    }
    if (p.star && found().indexOf(i) < 0) h += '<button class="bk-star" style="left:' + p.star[0] + "%;top:" + p.star[1] + '%" aria-label="' + L("Bintang tersembunyi", "Hidden star") + '">' + starSvg() + "</button>";
    pg.innerHTML = h;
    if (pg.querySelector(".bk-act")) pg.classList.add("hact");
    wire(pg, p, i);
    return pg;
  }
  function cover() {
    var n = kidName();
    return ['<div class="bk-cover"><div class="bk-kick">' + (R.b.web ? esc(R.b.kick || L("Buku Cerita", "Storybooks")) : L("Buku Cerita Mo · Bab ", "Mo's Storybook · Chapter ") + (R.ch + 1)) + "</div>" +
      (R.b.fav ? favBtn() : "") + '<div class="bk-title">' + esc(T(R.b.title)) + "</div>" +
      '<div class="bk-for">' + starSvg("#FF8A8A").replace("<svg", '<svg style="width:18px;height:18px"') + L("Dibacakan untuk ", "Read for ") + "<b>" + esc(n || L("kamu", "you")) + "</b></div>" +
      (R.b.hook ? '<details class="bk-hook"><summary>' + L("Sebelum membaca, tanya si kecil", "Before reading, ask your little one") + "</summary>" + esc(T(R.b.hook)) + "</details>" : "") + "</div>",
      '<div class="bk-act cov">' + (R.resumeAt ? '<button class="bk-btn g bk-cont">' + IC.next.replace("<svg", '<svg style="width:22px;height:22px"') + L("Lanjutkan · halaman " + R.resumeAt, "Continue · page " + R.resumeAt) + "</button>" : "") +
      '<button class="bk-btn ' + (R.resumeAt ? "w" : "g") + ' bk-listen">' + IC.ear + L("Dengarkan cerita", "Listen to the story") + "</button>" +
      '<button class="bk-btn w bk-read">' + IC.book + L("Baca bersama", "Read together") + "</button>" +
      (R.b.web && W.BMBookVoice ? '<div class="bv-w"></div>' : "") +
      '<button type="button" class="bk-autot bk-setc">' + setLabel() + "</button></div>"];
  }
  function favBtn(big) { var on = R.b.fav && R.b.fav.is(); return '<button class="bk-fav' + (big ? " big" : "") + (on ? " on" : "") + '" aria-pressed="' + !!on + '" aria-label="' + L("Simpan ke Favorit", "Save to favourites") + '">' + IC.heart + (big ? "<span>" + L("Favoritku", "My favourite") + "</span>" : "") + "</button>"; }
  function helpBox() {
    var b = R.b;
    if (helped()) return '<div class="bk-act"><div class="bk-reply">' + IC.check.replace("<svg", '<svg style="width:20px;height:20px;vertical-align:-4px;color:#10A765"') + " " + L("Kamu sudah membantu Mo hari ini!", "You already helped Mo today!") + "</div></div>";
    return '<div class="bk-act"><a class="bk-btn bk-help" href="' + b.url + '"><img src="' + b.icon + '" alt="">' + L("Bantu Mo: ", "Help Mo: ") + esc(T(b.gameName)) + "</a>" +
      '<button class="bk-btn w bk-later" style="min-height:46px;font-size:15px">' + L("Nanti saja", "Maybe later") + "</button></div>";
  }
  function parentCard(p) {
    return '<div class="bk-sheet"><div class="bk-pcard"><span class="tag">' + L("Kartu untuk Ayah & Bunda", "A card for grown-ups") + "</span><h3>" + esc(T(p.title)) + "</h3>" +
      (p.lesson ? '<div class="bk-lesson"><b>' + L("Pesan cerita", "The lesson") + "</b>" + esc(T(p.lesson)) + "</div>" : "") +
      (p.tips.length ? "<ol>" + p.tips.map(function (t) { return "<li>" + esc(T(t)) + "</li>"; }).join("") + "</ol>" : "") + (p.talk && p.talk.length ? "<h4>" + L("Ngobrol, yuk!", "Let's talk!") + "</h4><ul>" +
      p.talk.map(function (t) { return "<li>" + esc(T(t)) + "</li>"; }).join("") + "</ul>" : "") + "</div></div>";
  }
  function webEnd() {
    var b = R.b, got = false, f = found().length, n = storyPages();
    try { got = b.onDone ? b.onDone() : false; } catch (e) {}
    try { var s0 = stState(); s0[R.key].page = 0; save(s0); } catch (e) {}
    return '<div class="bk-sheet"><div class="bk-end"><div class="stk thumb">' + (b.thumb || "") + '<span class="ok">' + IC.check + "</span></div><h3>" + L("Tamat!", "The End!") + "</h3>" +
      "<p>" + L("Terima kasih sudah membaca bersama Mo!", "Thanks for reading with Mo!") + "</p>" +
      starLine(f, n, got ? 1 : 0) + favPick() + (b.fav ? '<div style="margin:2px 0 6px">' + favBtn(1) + "</div>" : "") +
      '<button class="bk-btn g bk-done">' + IC.check + (b.doneLabel ? esc(T(b.doneLabel)) : L("Kembali ke rak", "Back to the shelf")) + "</button>" +
      '<button class="bk-btn w bk-again">' + IC.again + L("Baca lagi", "Read again") + "</button></div></div>";
  }
  /* end of a shelf book: "which page did you like best?" (three page pictures) — a talk starter, no right answer */
  function favPick() {
    var P = R.b.pages, st = []; P.forEach(function (p, i) { if (p.k === "story" && p.svg) st.push(i); }); if (st.length < 3) return "";
    var ks = [st[Math.floor(st.length * .2)], st[Math.floor(st.length * .55)], st[st.length - 2]];
    return '<div class="bk-fp"><b>' + L("Halaman mana yang paling kamu suka?", "Which page did you like best?") + '</b><div class="row">' + ks.map(function (k) {
      return '<button class="bk-fpk" aria-label="' + L("Halaman ", "Page ") + k + '"><span>' + P[k].svg.replace("<svg", '<svg preserveAspectRatio="xMidYMid slice"') + "</span></button>"; }).join("") +
      '</div><p class="bk-fpr" hidden>' + L("Pilihan bagus! Ceritakan ke Ayah atau Bunda, kenapa kamu suka halaman itu.", "Great choice! Tell a grown-up why you like that page.") + "</p></div>";
  }
  /* the end page celebrates finishing; hidden stars are a bonus, never "0/16" */
  function starLine(f, n, plus) {
    var h = plus ? '<div class="bk-stars">' + starSvg() + L("+" + plus + " bintang karena selesai membaca!", "+" + plus + (plus === 1 ? " star" : " stars") + " for finishing the book!") + "</div>" : "";
    if (f) h += '<div class="bk-bonus">' + starSvg() + (f >= n ? L("Wah, semua " + n + " bintang tersembunyi ketemu!", "Wow, you found all " + n + " hidden stars!") : L("Bonus: " + f + " bintang tersembunyi ketemu", "Bonus: " + f + " hidden " + (f === 1 ? "star" : "stars") + " found")) + "</div>";
    else h += '<div class="bk-bonus tip">' + L("Psst… ada bintang kecil tersembunyi di setiap halaman. Cari saat baca lagi, ya!", "Psst… a little star hides on every page. Look for them next time!") + "</div>";
    return h;
  }
  function endPage() {
    if (R.b.web) return webEnd();
    var b = R.b, res = null, st = load();
    if (helped()) { try { res = W.BMStory && BMStory.finish ? BMStory.finish(R.ch) : null; } catch (e) {} }
    if (helped()) { st.stickers = st.stickers || []; if (st.stickers.indexOf(b.sticker.id) < 0) st.stickers.push(b.sticker.id); save(st); }
    var f = found().length, n = storyPages();
    return '<div class="bk-sheet"><div class="bk-end"><div class="stk">' + stickerSvg(b) + "</div><h3>" + L("Tamat!", "The End!") + "</h3>" +
      "<p>" + (helped() ? L("Kamu dapat stiker <b>" + esc(T(b.sticker.name)) + "</b>!", "You got the <b>" + esc(T(b.sticker.name)) + "</b> sticker!") : L("Terima kasih sudah membaca bersama Mo!", "Thanks for reading with Mo!")) + "</p>" +
      starLine(f, n, res && res.got ? 2 : 0) +
      "<p style=\"opacity:.75;font-size:15px\">" + (res && res.last ? L("Pekan Ceria selesai! Ada foto keluarga di Kamar Mo.", "Happy Week complete! There's a family photo in Mo's Room.") : L("Bab berikutnya besok, insyaAllah.", "Next chapter tomorrow, insyaAllah.")) + "</p>" +
      '<button class="bk-btn g bk-done">' + IC.check + L("Selesai", "Done") + "</button>" +
      '<button class="bk-btn w bk-again">' + IC.again + L("Baca lagi", "Read again") + "</button></div></div>";
  }

  /* tap anything in the picture: it bounces (story-art .sa-poke), sparkles, and its name is said
     (shelf.json "tap", from babymo-web TAP_NAMES) unless Mo is reading. Small fingers miss small
     things, so the nearest tappable thing within 34 px counts; the sky and the floor still sparkle. */
  function burst(pg, x, y, heart) {
    var r = pg.getBoundingClientRect(), b = D.createElement("span"); b.className = "bk-burst";
    b.style.left = (x - r.left) + "px"; b.style.top = (y - r.top) + "px";
    for (var k = 0; k < 5; k++) b.innerHTML += '<i style="--a:' + (k * 72 - 90) + 'deg">' + (heart && k % 2 === 0 ? '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.6 6.9 4.6c2 0 3.6 1.2 5.1 3 1.5-1.8 3.1-3 5.1-3 3.5 0 5.5 3.4 4.2 6.7-1.8 4.6-9.3 9.2-9.3 9.2z" fill="#FF6F9A"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#FFD34D"/></svg>') + "</i>";
    pg.appendChild(b); setTimeout(function () { b.remove(); }, 900);
  }
  function poke(el) { el.classList.remove("sa-poke"); void el.getBoundingClientRect(); el.classList.add("sa-poke"); setTimeout(function () { el.classList.remove("sa-poke"); }, 900); }
  function tapName(k) { var t = R && R.b.tap && R.b.tap[k]; if (t) return en() ? t.en : t.id; if (k === "abi" || k === "ayah") return en() ? "Abi!" : "Abi!"; return ""; }
  function artTap(pg, e) {
    var art = pg.querySelector(".bk-svgw"); if (!art) return;
    var el = e.target.closest && e.target.closest("[data-k],[data-who]");
    // a "find it" moment is on: a tap on or near the thing asked for counts, even if something overlaps it
    if (R.want && art.contains(R.want)) { var wr = R.want.getBoundingClientRect(); if (Math.hypot(Math.max(wr.left - e.clientX, 0, e.clientX - wr.right), Math.max(wr.top - e.clientY, 0, e.clientY - wr.bottom)) <= 34) el = R.want; }
    if (!el || !art.contains(el)) {
      el = null; var best = 34, area = 1e9;
      art.querySelectorAll("[data-k],[data-who]").forEach(function (c) {
        var b = c.getBoundingClientRect(); if (!b.width) return;
        var d = Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom)), ar = b.width * b.height;
        if (d < best || (d === best && ar < area)) { best = d; area = ar; el = c; }
      });
    }
    if (!el) { sfx("tap"); burst(pg, e.clientX, e.clientY); return; }
    var who = el.getAttribute("data-who"), k = who || el.getAttribute("data-k");
    poke(el); sfx(who ? "correct" : "tap"); burst(pg, e.clientX, e.clientY, !!who);
    // lights: a lamp, lantern or torch switches the room dark and back
    if (/^(lamp|lantern|camplight|flashlight|candle|fanous)$/.test(k)) { var a = pg.querySelector(".bk-art"); if (a) a.classList.toggle("dim"); }
    try { W.dispatchEvent(new CustomEvent("bm:booktap", { detail: { k: k, who: !!who, page: R.i } })); } catch (x) {}
    var name = tapName(k);
    if (name && !cur && !(ss && ss.speaking) && !muted()) sayOne(name, null, true);
  }

  /* ── "Giliranmu!" — 2–3 moments per book where the child does something ──
     find: "Find the lamp! Tap, tap!" (a named thing or a family member in the picture);
     copy: "Can you yawn like Mo?" (from the page's own words: yawn, wave, hug, clap, jump…), then "I did it!".
     Picked per book from the page text and the picture (turnsOf), spread over the book, never two
     pages in a row; a moment comes after Mo finishes reading the page (or after a moment with the
     voice off), never blocks the page, and the target must be visible on this screen. */
  var ACT = [
    ["yawn", /\b(menguap|nguap|hoa+m)\b|\byawn/i, ["Bisa menguap seperti Mo? Hoaaahm…", "Can you yawn like Mo? Haaa-um…"]],
    ["stretch", /\b(meregang|menggeliat|peregangan)\b|\bstretch/i, ["Ayo meregang! Tangan ke atas, tinggi-tinggi!", "Let's stretch! Arms up, up high!"]],
    ["wave", /\b(melambai|lambai|dadah)\b|\bwav(e|ed|ing)\b/i, ["Lambaikan tanganmu, yuk! Dadah!", "Wave your hand! Bye-bye!"]],
    ["clap", /\b(tepuk tangan|bertepuk|prok)\b|\bclap/i, ["Tepuk tangan, yuk! Prok, prok, prok!", "Let's clap! Clap, clap, clap!"]],
    ["hug", /\b(peluk|memeluk|dipeluk|pelukan)\b|\bhug/i, ["Peluk dirimu sendiri erat-erat!", "Give yourself a big, tight hug!"]],
    ["jump", /\b(lompat|melompat|meloncat|loncat)\b|\b(jump|hop)(s|ed|ing)?\b/i, ["Lompat di tempat, yuk! Satu, dua, tiga!", "Jump on the spot! One, two, three!"]],
    ["blow", /\b(tiup|meniup|ditiup)\b|\bblow/i, ["Tiup pelan-pelan… fuuuh!", "Blow gently… whooo!"]],
    ["brush", /\b(sikat gigi|gosok gigi|menggosok gigi)\b|\bbrush(ed|ing)? (his|her|their|our|your)? ?teeth/i, ["Pura-pura gosok gigi, yuk! Sikat, sikat!", "Pretend to brush your teeth! Brush, brush!"]],
    ["wash", /\b(cuci tangan|mencuci tangan|sabun)\b|\b(wash(ed|ing)? (his|her|their|our|your)? ?hands|soap)\b/i, ["Gosok-gosok tanganmu, seperti pakai sabun!", "Rub your hands, like washing with soap!"]],
    ["eat", /\b(nyam|lahap)\b|\b(yum|munch)/i, ["Pura-pura makan, yuk! Nyam, nyam!", "Pretend to eat! Yum, yum!"]],
    ["smile", /\b(tersenyum|senyum)\b|\bsmil(e|ed|ing)\b/i, ["Tunjukkan senyummu yang paling lebar!", "Show me your biggest smile!"]],
    ["shh", /\b(berbisik|ssst+|sstt)\b|\b(whisper|shh+)/i, ["Ssst… bisikkan \"halo\" pelan-pelan.", "Shh… whisper \"hello\" very softly."]],
    ["sleep", /\b(tertidur|terlelap|mendengkur)\b|\b(fell asleep|snor(e|ed|ing)|zzz)/i, ["Pura-pura tidur, yuk… Zzz…", "Pretend to sleep… Zzz…"]]
  ];
  var SACRED = /ﷺ|\bdu'?a|\bdoa\b|berdoa|\bpray|sholat|shalat|salat|takbir|allahu akbar|bismi|hasbun|qur'?an|surah|surat\b|\bayat|\bverse|masjid|mosque|wudh?u/i;
  var WHO = { mo: "Baby Mo", ais: "Baby Ais", adam: "Kak Adam", umi: "Umi", abi: "Abi", ayah: "Abi" };
  var NOFIND = /^(heart|sleeper|blocksfall|litter|footprints|swoosh|bonk|ballmark|cracks|germs|goldstar|wall|counter|progresschart|glassbroken|tomatodry|carmud|minirainbow|ballfly|ballrally|balltoss|ballrebound|bloom)$/;
  var NOUN = { kitten: ["anak kucing", "kitten"], dog: ["anjing", "dog"], rooster: ["ayam jago", "rooster"], octopushide: ["gurita", "octopus"], orangutanswing: ["orangutan", "orangutan"], faucet: ["keran air", "water tap"], hatchlings: ["tukik", "baby turtles"] };
  function nounOf(tap, k) {
    if (NOUN[k]) return NOUN[k]; var t = tap && tap[k]; if (!t) return null;
    var f = function (x, eng) { x = String(x).split(/[!…]/)[0].replace(/^(halo|hello|a|an|the),?\s+/i, "").trim(); if (!x || x.length > 22) return ""; return /^(Al-|Qur|Kak |Baby )/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1); };
    var a = f(t.id), b = f(t.en, 1); return a && b ? [a, b] : null;
  }
  /* Cerita Mo chapters: hand-picked moments on their story pages (the chapters already have a choice, a chant and a "help Mo" page) */
  function cp(id, en) { return { k: "copy", a: "x", say: [id, en] }; }
  function fw(k) { return { k: "find", sel: '.bk-fig[data-who="' + k + '"]', say: ["Mana " + WHO[k] + "? Ketuk " + WHO[k] + "!", "Where's " + WHO[k] + "? Tap " + WHO[k] + "!"] }; }
  // hands-on moments: drag a thing onto someone (k "drag"), tap something to make it happen (find + fx),
  // tap the letter cards in order (k "order"); fx runs when the child has done it
  function dr(sel, to, id, en, fx) { return { k: "drag", sel: sel, to: to, say: [id, en], fx: fx }; }
  var CHTURN = {
    0: { 1: [cp("Bangun, yuk! Regangkan badanmu tinggi-tinggi!", "Wake up! Stretch up high, like Mo!")], 8: [cp("Pura-pura makan dengan tangan kanan… nyam, nyam!", "Pretend to eat with your right hand… yum, yum!")] },
    1: { 5: [dr('.bk-prop[data-k="can"]', '.bk-prop[data-k="bedWilt"]', "Geser penyiramnya ke tanaman! Byur!", "Drag the watering can to the plants! Splash!", function (pg) {
          swapProp(pg, "bedWilt", "bedBloom"); addDrops(pg, '.bk-prop[data-k="bedBloom"]'); swapFig(pg, "ais", "ais-jump-joy"); })],
         8: [cp("Angguk-angguk kepalamu seperti Mo… iya, iya!", "Nod your head like Mo… yes, yes!")] },
    2: { 2: [fw("abi")], 5: [dr('.bk-prop[data-k="drops"]', '.bk-fig[data-who="mo"]', "Geser airnya ke Mo! Basuh, basuh!", "Drag the water to Mo! Wash, wash!", function (pg, it) { it.classList.add("bk-gone"); var m = pg.querySelector('.bk-fig[data-who="mo"]'); if (m) { poke(m); var r = m.getBoundingClientRect(); burst(pg, r.left + r.width / 2, r.top + r.height * .3); } })],
         8: [cp("Peluk dirimu erat-erat, seperti Mo memeluk Abi!", "Give yourself a big hug, like Mo hugs Abi!")] },
    3: { 1: [fw("adam")], 4: [{ k: "find", sel: '.bk-prop[data-k="ball"]', say: ["Pukul bolanya! Ketuk bolanya!", "Hit the ball! Tap the ball!"], fx: function (pg, it) { it.classList.add("bk-fly"); } }],
         7: [cp("Tepuk tangan bersama Mo, yuk! Prok, prok, prok!", "Clap along with Mo! Clap, clap, clap!")] },
    4: { 2: [cp("Tiup seperti angin… fuuuh!", "Blow like the wind… whooosh!")],
         6: [{ k: "order", sel: '.bk-prop[data-k="card"]', say: ["Susun kartunya! Ketuk Alif dulu, lalu Ba, Ta, Tsa, Jim.", "Put the cards in order! Tap Alif first, then Ba, Ta, Tsa, Jim."],
               names: ["Alif", "Ba", "Ta", "Tsa", "Jim"], slots: [[30, 15], [40, 15], [50, 15], [60, 15], [70, 15]] }] },
    5: { 1: [cp("Tirukan suara anak kucing, yuk… meong, meong!", "Make a little kitten sound… meow, meow!")],
         4: [dr('.bk-prop[data-k="bowl"]', '.bk-fig[data-who="ais"]', "Geser mangkuknya ke anak kucing!", "Drag the bowl to the kitten!", function (pg) { swapFig(pg, "ais", "ais-hug-cat"); var a = pg.querySelector('.bk-fig[data-who="ais"]'); if (a) { var r = a.getBoundingClientRect(); burst(pg, r.left + r.width / 2, r.top + r.height * .45, 1); } })],
         8: [cp("Elus Mimi pelan-pelan… usap, usap!", "Stroke Mimi gently… pat, pat!")] },
    6: { 1: [fw("umi"), fw("abi")], 8: [{ k: "find", sel: '.bk-prop[data-k="lamp"]', say: ["Matikan lampunya! Ketuk lampunya.", "Turn off the lamp! Tap the lamp."], fx: function (pg) { pg.classList.add("lightsoff"); sfx("tap"); } }] }
  };
  // what a moment changes in the picture
  function swapFig(pg, who, fig) {
    var f = pg.querySelector('.bk-art .bk-fig[data-who="' + who + '"]'), im = f && f.querySelector("img"); if (!im) return;
    var n = new Image(); n.onload = function () { im.src = n.src; if (FIGAR[fig]) f.style.aspectRatio = FIGAR[fig];
      var t = f.querySelector(".bk-tint"), cs = f.querySelector(".bk-cs"); if (t) { t.style.webkitMaskImage = t.style.maskImage = "url(" + n.src + ")"; } if (cs) cs.src = n.src; poke(f); }; n.src = FIG + fig + ".webp";
  }
  function swapProp(pg, from, to) {
    var q = pg.querySelector('.bk-art .bk-prop[data-k="' + from + '"]'), P = PROPS[to]; if (!q || !P) return;
    q.setAttribute("data-k", to); q.style.aspectRatio = P[0] + "/" + P[1]; q.querySelector("svg").setAttribute("viewBox", "0 0 " + P[0] + " " + P[1]); q.querySelector("svg").innerHTML = P[2](); poke(q);
  }
  function addDrops(pg, sel) {
    var q = pg.querySelector(".bk-art " + sel); if (!q) return; var d = D.createElement("div"); d.className = "bk-prop bk-rain"; d.setAttribute("data-k", "drops");
    d.style.cssText = "left:" + q.style.left + ";bottom:calc(" + q.style.bottom + " + " + q.style.height + ");height:6%;aspect-ratio:80/60;transform:translateX(-50%)";
    d.innerHTML = '<svg viewBox="0 0 80 60" aria-hidden="true">' + PROPS.drops[2]() + "</svg>"; q.parentNode.appendChild(d);
  }
  // a choice's right answer changes the picture: choice.win = [[who, pose], …]
  function choiceWin(pg, p) { (p.choice.win || []).forEach(function (w) { swapFig(pg, w[0], w[1]); }); pg.querySelectorAll(".bk-art .bk-fig").forEach(function (f, k) { setTimeout(function () { poke(f); }, 120 * k); }); }
  function turnsOf(b) {
    if (b.ch >= 0 && CHTURN[b.ch]) return CHTURN[b.ch];
    var P = b.pages, story = [], i;
    for (i = 0; i < P.length; i++) if (P[i].k === "story" && P[i].t) story.push(i);
    if (story.length < 4) return {};
    var cand = story.slice(1).map(function (i) {
      var p = P[i], txt = p.t[0] + " \n " + p.t[1], c = { i: i, list: [] };
      // no "copy me" games on a du'a, prayer or Qur'an page: those moments stay calm
      if (!SACRED.test(txt)) ACT.forEach(function (a) { if (!c.list.some(function (x) { return x.k === "copy"; }) && a[1].test(txt)) c.list.push({ k: "copy", a: a[0], say: a[2] }); });
      var seen = {};
      if (p.svg) {
        (p.svg.match(/class="sa-tap" data-k="[^"]+"/g) || []).forEach(function (m) { var k = m.slice(23, -1), n; if (seen[k] || NOFIND.test(k) || !(n = nounOf(b.tap, k))) return; seen[k] = 1; c.list.push({ k: "find", sel: '[data-k="' + k + '"]', say: ["Cari " + n[0] + "! Ketuk, ketuk!", "Find the " + n[1] + "! Tap, tap!"], w: 2 }); });
        (p.svg.match(/data-who="[a-z]+"/g) || []).forEach(function (m) { var k = m.slice(10, -1); if (seen[k] || !WHO[k]) return; seen[k] = 1; c.list.push({ k: "find", sel: '[data-who="' + k + '"]', say: ["Mana " + WHO[k] + "? Ketuk " + WHO[k] + "!", "Where's " + WHO[k] + "? Tap " + WHO[k] + "!"], w: k === "mo" ? 0 : 1 }); });
      }
      (p.cast || []).forEach(function (cc) { var k = cc[3]; if (seen[k] || !WHO[k]) return; seen[k] = 1; c.list.push({ k: "find", sel: '.bk-fig[data-who="' + k + '"]', say: ["Mana " + WHO[k] + "? Ketuk " + WHO[k] + "!", "Where's " + WHO[k] + "? Tap " + WHO[k] + "!"], w: k === "mo" ? 0 : 1 }); });
      c.list.sort(function (x, y) { return (y.k === "copy" ? 3 : y.w) - (x.k === "copy" ? 3 : x.w); });
      return c;
    }).filter(function (c) { return c.list.length; });
    var n = story.length >= 10 ? 3 : 2, out = {}, last = "", lastI = -9, seg = cand.length / n, used = {};
    var score = function (x) { return (x.k === "copy" ? 3 : x.w) - (x.k === last ? 4 : 0); };
    for (var s = 0; s < n; s++) {
      // in this part of the book: a different kind from the last moment, never the same thing twice in a book
      var best = null;
      cand.slice(Math.floor(s * seg), Math.floor((s + 1) * seg)).forEach(function (c) {
        if (c.i - lastI <= 2) return;
        var items = c.list.filter(function (x) { return !used[x.sel || x.a]; }).sort(function (x, y) { return score(y) - score(x); });
        if (items.length && (!best || score(items[0]) > score(best.items[0]))) best = { i: c.i, items: items };
      });
      if (!best) continue;
      out[best.i] = best.items.slice(0, 3); used[best.items[0].sel || best.items[0].a] = 1;
      last = best.items[0].k; lastI = best.i;
    }
    return out;
  }
  /* for the voice builder: every moment prompt of a book */
  function turnLines(b, lang) { var k = lang === "en" ? 1 : 0, o = [], t = turnsOf(b); Object.keys(t).forEach(function (i) { t[i].forEach(function (x) { o.push(x.say[k]); }); }); return o; }

  function hands(x) { return x.k === "drag" || x.k === "order" || !!x.fx; }
  function onScr(el, pg) { var r = el.getBoundingClientRect(), a = pg.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    return r.width > 10 && cx > a.left + 8 && cx < a.right - 8 && cy > a.top + 60 && cy < a.bottom - 40; }
  function seen(el, pg) {
    var r = el.getBoundingClientRect(), a = pg.getBoundingClientRect(); if (r.width < 24 || r.height < 24) return false;
    var cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    if (cx < a.left + a.width * .08 || cx > a.right - a.width * .08 || cy < a.top || cy > a.bottom - 150) return false;
    var c = pg.querySelector(".bk-card"); if (c) { var q = c.getBoundingClientRect(); if (cy < q.bottom + 10) return false; }
    return true;
  }
  function showTurn(i, then) {
    if (!R || R.i !== i || !R.turns || !R.turns[i]) { if (then) then(); return; }
    var pg = R.root.querySelector(".bk-pg:not(.out)"); if (!pg || pg.querySelector(".bk-turn")) return;
    var t = null, target = null;
    R.turns[i].some(function (x) { if (x.k === "copy") { t = x; return true; } var el = pg.querySelector(".bk-art " + x.sel); if (el && (hands(x) ? onScr(el, pg) : seen(el, pg))) { t = x; target = el; return true; } return false; });
    if (!t) { if (then) then(); return; }
    var box = D.createElement("div"); box.className = "bk-turn"; box.setAttribute("role", "status");
    box.innerHTML = '<img src="baby-mo-poses/baby-mo-yes.webp" alt=""><div class="tx"><b>' + L("Giliranmu!", "Your turn!") + "</b><span>" + esc(T(t.say)) + "</span></div>" +
      (t.k === "copy" ? '<button class="bk-btn g bk-did">' + IC.check + L("Sudah!", "I did it!") + "</button>" : "");
    if (t.k === "drag" || t.k === "order") box.classList.add("hands");
    pg.appendChild(box); sfx("star"); R.want = target;
    // the bubble sits at the bottom or just under the text card, wherever it hides less of the characters' faces
    // (top 45% of each figure); it never covers what the child has to find
    if (!land()) (function () {
      var pr = pg.getBoundingClientRect(), cd = pg.querySelector(".bk-card"), h = box.offsetHeight, y0 = box.offsetTop;   /* offsetTop: the layout spot, not the slide-in animation */
      var yt = cd ? cd.getBoundingClientRect().bottom - pr.top + 10 : 80;
      function cost(y) { var c = 0;
        pg.querySelectorAll(".bk-art .bk-fig,.bk-art svg [data-who]").forEach(function (f) { var r = figBox(f); if (!r.width) return; var ft = r.top - pr.top, fc = ft + r.height * .28, fb = ft + r.height * .45;
          var ov = function (a, b) { return Math.max(0, Math.min(b, y + h) - Math.max(a, y)); };
          c += (ov(ft, fc) * 8 + ov(fc, fb) * 3 + ov(fb, r.bottom - pr.top)) * (f === target ? 1000 : 1) * (f.getAttribute("data-who") === "mo" ? 1.5 : 1); });
        pg.querySelectorAll(".bk-art .bk-prop").forEach(function (q) { var r = q.getBoundingClientRect(); c += Math.max(0, Math.min(r.bottom - pr.top, y + h) - Math.max(r.top - pr.top, y)) * .5; });
        if (target) { var tr = target.getBoundingClientRect(), tt = tr.top - pr.top, tb = tr.bottom - pr.top; if (Math.min(tb, y + h) > Math.max(tt, y)) c += 1e6; }
        if (hands(t)) pg.querySelectorAll(".bk-art " + t.sel + (t.to ? ",.bk-art " + t.to : "")).forEach(function (q) { var r = q.getBoundingClientRect(); c += Math.max(0, Math.min(r.bottom - pr.top, y + h) - Math.max(r.top - pr.top, y)) * 1e4; });
        return c; }
      // try the bottom, just under the card and the spots in between; the bottom wins a tie
      var best = y0, bc = cost(y0);
      for (var y = yt; y + h < y0 - 8; y += 14) { var c = cost(y); if (c < bc - 1) { bc = c; best = y; } }
      if (best !== y0) { box.style.bottom = "auto"; box.style.top = best + "px"; }
      placeStar(pg);   // the hidden star moves out from under the bubble
    })();
    if (R.sound) sayOne(T(t.say));
    var done = false, hint = 0, idle = setTimeout(function () { if (!done && then) { var t2 = then; then = null; t2(); } }, 15000);   // never hold up auto page turns for long
    function ok() {
      if (done || !R || R.i !== i) return; done = true; clearTimeout(hint); clearTimeout(idle); R.want = null;
      if (target) target.classList.remove("bk-hint", "bk-drag");
      if (t.fx) try { t.fx(pg, target); } catch (e) {}
      R.turnsDone = (R.turnsDone || 0) + 1; confetti(); sfx("win");
      box.classList.add("ok"); box.innerHTML = '<img src="baby-mo-poses/baby-mo-yeyy.webp" alt=""><div class="tx"><b>' + (t.k === "find" && !t.fx ? L("Ketemu! Hebat!", "You found it! Great job!") : L("Hebat sekali!", "Well done!")) + "</b></div>";
      try { W.dispatchEvent(new CustomEvent("bm:bookturn", { detail: { k: t.k, page: i } })); } catch (e) {}
      var fin = function () { setTimeout(function () { if (box.parentNode) box.classList.add("bye"); setTimeout(function () { box.remove(); }, 400); if (then) then(); }, 900); };
      if (!muted()) sayOne(t.k === "find" && !t.fx ? L("Ketemu! Hebat!", "You found it! Great job!") : L("Hebat sekali!", "Well done!"), fin, true); else fin();
    }
    if (t.k === "copy") box.querySelector(".bk-did").onclick = function (e) { e.stopPropagation(); ok(); };
    else if (t.k === "drag") dragTurn(pg, target, t, ok);
    else if (t.k === "order") orderTurn(pg, t, ok);
    else {
      var onTap = function (e) { var x = e.detail || {}; if (x.page === i && target && (target.getAttribute("data-k") === x.k || target.getAttribute("data-who") === x.k)) { W.removeEventListener("bm:booktap", onTap); setTimeout(ok, 350); } };
      W.addEventListener("bm:booktap", onTap);
      hint = setTimeout(function () { if (!done && target) target.classList.add("bk-hint"); }, 7000);   // a gentle glow after a while
    }
  }

  // drag the item onto its target (a tap on the item without moving sends it there by itself, for the littlest hands)
  function dragTurn(pg, it, t, ok) {
    var to = pg.querySelector(".bk-art " + t.to); if (!it || !to) return;
    it.classList.add("bk-drag"); var st = null, moved = false;
    var sc = function () { return it.getBoundingClientRect().width / (it.offsetWidth || 1) || 1; };
    var hit = function () { var a = it.getBoundingClientRect(), b = to.getBoundingClientRect(), m = 24; return a.right > b.left - m && a.left < b.right + m && a.bottom > b.top - m && a.top < b.bottom + m; };
    var land = function () {   // fly the item onto the target, then the moment is done
      var a = it.getBoundingClientRect(), b = to.getBoundingClientRect(), k = sc(), dx = (b.left + b.width / 2 - (a.left + a.width / 2)) / k, dy = (b.top + b.height * .55 - (a.top + a.height / 2)) / k;
      var bx = st ? st.bx : 0, by = st ? st.by : 0;
      it.style.transition = "translate .45s cubic-bezier(.3,1.4,.5,1)"; it.style.translate = (bx + dx) + "px " + (by + dy) + "px";
      it.onpointerdown = it.onpointermove = it.onpointerup = null; setTimeout(ok, 420);
    };
    it.style.touchAction = "none";
    it.onpointerdown = function (e) { e.stopPropagation(); e.preventDefault(); var tr = (it.style.translate || "0px 0px").split(" ");
      st = { x: e.clientX, y: e.clientY, bx: parseFloat(tr[0]) || 0, by: parseFloat(tr[1]) || 0, k: sc() }; moved = false; it.style.transition = "none"; try { it.setPointerCapture(e.pointerId); } catch (x) {} };
    it.onpointermove = function (e) { if (!st) return; var dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
      it.style.translate = (st.bx + dx / st.k) + "px " + (st.by + dy / st.k) + "px"; to.classList.toggle("bk-over", hit()); };
    it.onpointerup = function () { if (!st) return; to.classList.remove("bk-over");
      if (!moved || hit()) { st = { bx: parseFloat((it.style.translate || "0").split(" ")[0]) || 0, by: parseFloat((it.style.translate || "0px 0px").split(" ")[1]) || 0 }; land(); return; }
      it.style.transition = "translate .35s ease"; it.style.translate = st.bx + "px " + st.by + "px"; st = null; sfx("tap"); };
  }
  // tap the letter cards in order; each right one flies to its place in the row
  function orderTurn(pg, t, ok) {
    var cards = Array.prototype.slice.call(pg.querySelectorAll(".bk-art " + t.sel)), n = 0;
    if (land()) {   // landscape: the row goes in the free side of the scene, not under the text column (as landPage does for the cast)
      var cp = colPct(), l = pg.classList.contains("sl"), f0 = l ? cp + 1 : 2, f1 = l ? 98 : 99 - cp;
      t = Object.create(t); t.slots = t.slots.map(function (q) { return [+(f0 + q[0] / 100 * (f1 - f0)).toFixed(1), q[1]]; });
    }
    cards.forEach(function (c, k) {
      c.addEventListener("click", function (e) {
        if (n >= cards.length || c.classList.contains("put")) return;
        if (c !== cards[n]) { c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); sfx("wrong"); if (!muted()) sayOne(L("Cari huruf " + t.names[n] + ", ya!", "Look for " + t.names[n] + "!")); return; }
        c.classList.add("put"); c.style.left = t.slots[k][0] + "%"; c.style.bottom = t.slots[k][1] + "%"; c.style.transform = "translateX(-50%) rotate(0deg)";
        if (!muted()) sayOne(t.names[k], null, true); n++;
        if (n === cards.length) setTimeout(ok, 500);
      });
    });
    cards[0].classList.add("bk-drag");
    // the page says every card is back in place: if the child leaves them, they line up by themselves after a while
    var me = R.i; setTimeout(function tidy() {
      if (!R || R.i !== me || n >= cards.length) return;
      var c = cards[n]; cards.forEach(function (x) { x.classList.remove("bk-drag"); }); c.classList.add("put"); c.style.left = t.slots[n][0] + "%"; c.style.bottom = t.slots[n][1] + "%"; c.style.transform = "translateX(-50%) rotate(0deg)";
      n++; if (n < cards.length) setTimeout(tidy, 300); else setTimeout(ok, 500);
    }, 14000);
  }
  function wire(pg, p, i) {
    var svgw = pg.querySelector(".bk-svgw"); if (svgw) svgw.addEventListener("click", function (e) { artTap(pg, e); });
    pg.querySelectorAll(".bk-prop").forEach(function (q) { q.addEventListener("click", function (e) { if (!q.style.translate) poke(q); sfx("tap"); burst(pg, e.clientX, e.clientY); try { W.dispatchEvent(new CustomEvent("bm:booktap", { detail: { k: q.getAttribute("data-k"), page: R.i } })); } catch (x) {} }); });
    pg.querySelectorAll(".bk-fig").forEach(function (f) {
      f.addEventListener("click", function (e) {
        f.classList.remove("hop"); void f.offsetWidth; f.classList.add("hop"); sfx("correct"); burst(pg, e.clientX, e.clientY, true);
        try { W.dispatchEvent(new CustomEvent("bm:booktap", { detail: { k: f.getAttribute("data-who"), who: true, page: R.i } })); } catch (x) {}
        if (cur || (ss && ss.speaking) || muted()) return;   // like tapping a word: said even with the reading voice off, never over Mo's reading
        sayOne(T(UI[f.getAttribute("data-who")] || UI.mo), null, true);
      });
    });
    var star = pg.querySelector(".bk-star");
    if (star) star.addEventListener("click", function (e) {
      e.stopPropagation(); star.classList.add("got"); sfx("star");
      var s = stState(), c = s[R.key]; if (c.day !== today()) c.found = []; c.day = today(); c.found = (c.found || []); if (c.found.indexOf(i) < 0) c.found.push(i); save(s);
      var chip = R.root.querySelector(".bk-chip"); chip.classList.remove("bump"); void chip.offsetWidth; chip.classList.add("bump"); paintTop();
      if (R.sound && !(ss && ss.speaking)) sayOne(T(UI.found));
    });
    var a;
    // "Listen": Mo reads each page and waits for the next-page tap (auto page-turn is a grown-up choice on the cover, off by default)
    if ((a = pg.querySelector(".bk-listen"))) a.onclick = function () { R.auto = autoPref(); R.sound = true; R.paused = null; stop(); paintTop(); go(1); };   // straight to page 1: no intro line first (it felt like the reader was stuck)
    // "Read together": a grown-up reads, so Mo stays quiet (the speaker or play button reads a page)
    if ((a = pg.querySelector(".bk-read"))) a.onclick = function () { R.auto = false; R.sound = false; stop(); paintTop(); go(1); };
    if ((a = pg.querySelector(".bk-cont"))) a.onclick = function () { var to = R.resumeAt; R.resumeAt = 0; go(to); };
    pg.querySelectorAll(".bk-duap").forEach(function (el) { el.onclick = function (e) { e.stopPropagation(); playDua(el.getAttribute("data-d"), el); }; });
    if ((a = pg.querySelector(".bv-w")) && W.BMBookVoice) BMBookVoice.cover(a, R.b.slug);   // optional story-voice download (bm-bookvoice.js)
    if ((a = pg.querySelector(".bk-setc"))) a.onclick = function (e) { e.stopPropagation(); openSettings(); };
    pg.querySelectorAll(".bk-txt .bk-w").forEach(function (w) { w.addEventListener("click", function (e) { e.stopPropagation(); sayWord(w); }); });
    if ((a = pg.querySelector(".bk-fav"))) a.onclick = function (e) { e.stopPropagation(); var on = R.b.fav.toggle(); sfx(on ? "star" : "tap"); pg.querySelectorAll(".bk-fav").forEach(function (f) { f.classList.toggle("on", on); f.setAttribute("aria-pressed", on); }); };
    pg.querySelectorAll(".bk-fpk").forEach(function (b) { b.onclick = function () {
      pg.querySelectorAll(".bk-fpk").forEach(function (x) { x.classList.toggle("on", x === b); });
      confetti(); sfx("win"); var r = pg.querySelector(".bk-fpr"); if (r) { r.hidden = false; }
      if (R.sound) sayOne(L("Pilihan bagus! Ceritakan ke Ayah atau Bunda, kenapa kamu suka halaman itu.", "Great choice! Tell a grown-up why you like that page."));
    }; });
    pg.querySelectorAll(".bk-opt").forEach(function (btn) {
      btn.onclick = function () {
        var o = p.choice.o[+btn.getAttribute("data-k")], act = pg.querySelector(".bk-act"), r = act.querySelector(".bk-reply");
        if (!r) { r = D.createElement("div"); r.className = "bk-reply"; act.appendChild(r); }
        act.classList.add("rep");   // the answer takes the question's place, so the box doesn't grow over faces
        r.textContent = T(o.r);
        if (o.ok) { btn.classList.add("right"); sfx("win"); confetti(); choiceWin(pg, p); act.querySelectorAll(".bk-opt").forEach(function (x) { x.disabled = true; });
          sayOne(T(o.r), function () { autoNext(i, 1); }); }
        else { btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake"); sfx("wrong"); sayOne(T(o.r)); }
      };
    });
    // "Say it together": Mo says the words, then the child says them into the mic and hears their own voice back.
    // The recording lives only in memory on this page: never saved, never sent; it is dropped on page turn or close.
    pg.querySelectorAll(".bk-mic").forEach(function (m) {
      var q = m.parentNode.querySelector(".bk-q"), q0 = q ? q.textContent : "", act = m.parentNode;
      var set = function (st, txt) { m.setAttribute("data-s", st); m.className = "bk-mic " + st; m.innerHTML = st === "rec" ? IC.stop : IC.mic;
        if (q) { q.textContent = txt || q0; if (st === "rec" || st === "play" || st === "mo") q.insertAdjacentHTML("beforeend", '<span class="bk-wv ' + st + '" aria-hidden="true">' + new Array(10).join("<i></i>") + "</span>"); } };
      var cheer = function () {
        set("said"); sfx("win"); confetti(); sayOne(T(UI.great), function () { autoNext(i, 1); }, true);
        if (REC.url && !act.querySelector(".bk-mine")) {
          var b = D.createElement("button"); b.className = "bk-mine"; b.innerHTML = IC.play + L("Dengar suaramu", "Hear your voice");
          b.onclick = function (e) { e.stopPropagation(); if (!REC.url || m.getAttribute("data-s") === "rec") return; stop(); var a = REC.a || new Audio(); REC.a = a; a.onended = null; a.src = REC.url; a.play().catch(function () {}); sfx("tap"); };
          act.appendChild(b);
        }
      };
      var playBack = function () {
        if (!R || !REC.url) { cheer(); return; }
        set("play", L("Ini suaramu!", "That's your voice!"));
        var a = REC.a || new Audio(), done = false, fin = function () { if (done) return; done = true; clearTimeout(REC.t); cheer(); };
        REC.a = a; a.onended = fin; a.src = REC.url; REC.t = setTimeout(fin, 7000); a.play().catch(fin);
      };
      var stopRec = function () { clearTimeout(REC.t); try { if (REC.mr && REC.mr.state !== "inactive") REC.mr.stop(); } catch (e) { playBack(); } };
      var startRec = function () {
        if (!R || !canRec()) { cheer(); return; }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
          if (!R || R.i !== i) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
          var chunks = [], mr; REC.st = st;
          try { mr = new MediaRecorder(st); } catch (e) { recFree(); REC.deny = true; cheer(); return; }
          REC.mr = mr;
          mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          mr.onstop = function () {
            meterOff(); st.getTracks().forEach(function (t) { t.stop(); }); REC.st = null;      // mic off before playback (iOS plays quietly while it is open)
            if (chunks.length) { if (REC.url) URL.revokeObjectURL(REC.url); REC.url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || "audio/mp4" })); }
            setTimeout(playBack, 150);
          };
          mr.start(); sfx("tap"); set("rec", L("Sekarang kamu! Mo mendengarkan…", "Your turn! Mo is listening…")); meter(st, q);
          REC.t = setTimeout(stopRec, 4000);
        }).catch(function () { REC.deny = true; cheer(); });
      };
      m.onclick = function () {
        var st = m.getAttribute("data-s");
        if (st === "rec") { stopRec(); return; }
        if (st === "mo" || st === "play") return;
        stop(); recFree(true);
        // unlock one audio element inside the tap, so the playback after the recording may play (iOS)
        if (canRec()) { try { REC.a = new Audio(SILENT); REC.a.play().catch(function () {}); } catch (e) {} try { var AC = W.AudioContext || W.webkitAudioContext; if (AC) REC.ac = new AC(); } catch (e) {} }
        set("mo"); sfx("tap");
        if (muted()) { startRec(); return; }
        speakSeq([{ t: chantWord(T(p.chant)) }], function () { setTimeout(startRec, 250); }, true);
      };
    });
    if ((a = pg.querySelector(".bk-help"))) a.addEventListener("click", function () {
      var s = load(); s.resume = { ch: R.ch, page: i, day: today() }; save(s); stop();
    });
    if ((a = pg.querySelector(".bk-later"))) a.onclick = close;
    if ((a = pg.querySelector(".bk-done"))) a.onclick = close;
    if ((a = pg.querySelector(".bk-again"))) a.onclick = function () { go(0); };
  }

  function narrate() {
    if (!R || !R.sound) return;
    var p = R.b.pages[R.i], pg = R.root.querySelector(".bk-pg:not(.out)"); if (!pg) return;
    var items = [];
    if (p.k === "cover") items.push({ t: T(R.b.title) });
    else if (p.k === "end") items.push({ t: T(UI.end) });
    else if (p.t) {
      items.push({ t: spokenOf(text(p)), el: pg.querySelector(".bk-txt") });
      if (p.q) items.push({ t: T(p.q) });
      if (p.ar) { items.push({ t: p.ar.a, lang: "ar-SA", ar: 1 }); items.push({ t: T(p.ar.m) }); }
      if (p.k === "choice") items.push({ t: T(p.choice.q) });
      if (p.k === "chant") items.push({ t: T(p.chant) });
    }
    // a page read in the recorded voice never switches to the phone voice for a side line (quote, meaning) that has
    // no recording yet: that line stays silent until it is recorded (owner, 23 Dec 2026)
    var cp = W.BMVoice && BMVoice.canPlay, L = en() ? "en-US" : "id-ID";
    if (cp && items.length > 1 && BMVoice.canPlay(items[0].t, L)) items = items.filter(function (it, k) { return !k || BMVoice.canPlay(it.t, it.lang || L); });
    var arEl = pg.querySelector(".bk-ar .a"), arWrap = { querySelectorAll: function () { return arEl ? [arEl] : []; } };
    var at = R.i;
    speakSeq(items.map(function (it) { return it.ar ? { t: it.t, lang: it.lang, el: arWrap } : it; }), function () { if (R && R.turns && R.turns[at]) showTurn(at, function () { autoNext(at); }); else autoNext(R && R.i); });
  }
  function autoNext(i, answered) {
    if (!R || R.i !== i) return;
    var p = R.b.pages[i], nx = R.root.querySelector(".bk-arrow.next");
    if (p.k === "story" && R.auto) { setTimeout(function () { if (R && R.i === i) go(i + 1); }, 1300); return; }
    if ((p.k === "story" || p.k === "parent") && nx && !nx.hidden) nx.classList.add("pulse");
    if (answered && (p.k === "choice" || p.k === "chant")) { if (R.auto) setTimeout(function () { if (R && R.i === i) go(i + 1); }, 900); else if (nx) nx.classList.add("pulse"); }
  }
  function confetti() {
    if (!R) return; var c = D.createElement("div"), cols = ["#FFD34D", "#FF8A3D", "#10A765", "#7B61FF", "#FF6FA3", "#16A3E0"], h = "";
    for (var k = 0; k < 36; k++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + "%;background:" + cols[k % 6] + ";animation-delay:" + (Math.random() * .5).toFixed(2) + "s;animation-duration:" + (1.4 + Math.random()).toFixed(2) + 's"></i>';
    c.className = "bk-conf"; c.innerHTML = h; R.root.querySelector(".bk-stage").appendChild(c); setTimeout(function () { c.remove(); }, 2600);
  }

  /* back from the "help Mo" game: carry on reading on the next page */
  function resume() {
    if (!/(^|\/)(index\.html)?$/.test(location.pathname)) return;   // only the hub carries on a chapter
    var s = load(), r = s.resume; if (!r || R) return;
    if (r.day !== today()) { delete s.resume; save(s); return; }
    var b = BOOKS[r.ch]; if (!b || !did(b.game, b.task)) return;
    delete s.resume; save(s);
    setTimeout(function () { open(r.ch, r.page + 1, { back: 1 }); }, 350);
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { setTimeout(resume, 200); }); else setTimeout(resume, 200);
  W.addEventListener("pageshow", function (e) { if (e.persisted) setTimeout(resume, 200); });

  /* every spoken line, for the voice builder (tools/voice/build-lines-clips.js) */
  function lines(lang) {
    var k = lang === "en" ? 1 : 0, out = [], add = function (p, why) { if (p) out.push([spokenOfLang(p[k], k), why]); };
    function spokenOfLang(t, kk) { return String(t).replace(/\{n\},\s*/g, "").replace(/\{n\}/g, kk ? "you" : "kamu").replace(/(^\s*|[.!?…]\s+)(\p{Ll})/gu, function (m, b, c) { return b + c.toUpperCase(); }); }
    Object.keys(BOOKS).forEach(function (ch) {
      var b = BOOKS[ch], tag = "Buku Cerita Mo bab " + (+ch + 1);
      add(b.title, tag + " · judul / title");
      b.pages.forEach(function (p, i) {
        add(p.t, tag + " · hal. " + i); add(p.s, tag + " · hal. " + i + " (versi pendek / short)");
        if (p.ar) add(p.ar.m, tag + " · arti doa / du'a meaning");
        if (p.choice) { add(p.choice.q, tag + " · pilihan / choice"); p.choice.o.forEach(function (o) { add(o.r, tag + " · jawaban / reply"); }); }
        add(p.chant, tag + " · giliranmu / your turn"); if (p.chant) out.push([spokenOfLang(chantWord(p.chant[k]), k), tag + " · diucapkan bersama / said together"]);
      });
    });
    Object.keys(UI).forEach(function (u) { add(UI[u], "Buku Cerita Mo · " + u); });
    // "Giliranmu!" moments: the chapters' prompts and the praise after any moment
    Object.keys(CHTURN).forEach(function (ch) { Object.keys(CHTURN[ch]).forEach(function (i) { CHTURN[ch][i].forEach(function (x) { add(x.say, "Buku Cerita Mo bab " + (+ch + 1) + " · giliranmu / your turn");
      (x.names || []).forEach(function (n) { add([n, n], "Buku Cerita Mo · nama huruf / letter name"); add(["Cari huruf " + n + ", ya!", "Look for " + n + "!"], "Buku Cerita Mo · susun kartu / card order"); }); }); }); });
    add(["Ketemu! Hebat!", "You found it! Great job!"], "Buku Cerita · giliranmu berhasil / your turn done"); add(["Hebat sekali!", "Well done!"], "Buku Cerita · giliranmu berhasil / your turn done");
    return out;
  }

  W.BMBook = { figBox: figBox, turnLines: turnLines, turnsOf: turnsOf, open: open, openWeb: openWeb, close: close, has: has, lines: lines, books: BOOKS, inProgress: inProgress };
})();
