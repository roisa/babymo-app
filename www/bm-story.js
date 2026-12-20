/* Baby Mo — "Cerita Mo" (Mo's story): one short story chapter a day that ties the games together.
   Each chapter is a little scene with the family and one game to play ("help Ais water her garden"
   → Kebun Ais). When that game has been played today (BabyMo.daily.did), the chapter's ending
   shows, with 2 stars; the next chapter opens tomorrow. 7 chapters = "Pekan Ceria Mo" (a happy
   week); finishing it gives Mo's Room a family photo (babymo-room.html reads bm_story_v1.weeks).
   Storage: localStorage "bm_story_v1" {ch: 0-6, doneDay, weeks}. Home card: #stCard. */
(function () {
  "use strict";
  var W = window, D = document, KEY = "bm_story_v1";
  function en() { try { return (localStorage.getItem("bm_lang") || "id") === "en"; } catch (e) { return false; } }
  function L(a, b) { return en() ? b : a; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function load() { var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {} if (!s || typeof s !== "object") s = {}; s.ch = Math.max(0, Math.min(6, s.ch | 0)); s.weeks = s.weeks | 0; return s; }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function did(g, t) { try { return !!(W.BabyMo && BabyMo.daily && BabyMo.daily.did(g, t)); } catch (e) { return false; } }

  /* characters: [image, image size, feet y in the image, scale] — scales keep the family's heights
     (Mo and Ais the same, Kak Adam a little taller, Abi and Umi adult height) */
  var C = {
    mo:    function (p) { return { src: "baby-mo-poses/baby-mo-" + p + ".webp", w: 480, h: 480, foot: 438, cx: 240, s: 0.30 }; },
    adam:  function (p) { return { src: "adam-render2/adam2-" + p + ".webp", w: 480, h: 480, foot: 441, cx: 240, s: 0.337 }; },
    ais:   function (p) { return { src: "ais-garden/" + p + ".webp", w: p === "garden-wilt-worry" ? 360 : 300, h: p === "garden-wilt-worry" ? 360 : 300,
             foot: p === "garden-wilt-worry" ? 338 : 274, cx: p === "garden-wilt-worry" ? 180 : 150, s: p === "garden-wilt-worry" ? 0.40 : 0.47, lift: p === "jump-joy" ? 10 : 0 }; },
    umi:   function () { return { src: "family/umi-welcome.webp", w: 173, h: 420, foot: 420, cx: 86, s: 0.44 }; },
    abi:   function () { return { src: "family/abi-wave.webp", w: 200, h: 420, foot: 420, cx: 100, s: 0.455 }; }
  };
  function who(c, x) { var w = c.w * c.s, h = c.h * c.s, y = 214 - c.foot * c.s - (c.lift || 0);
    return '<image href="' + c.src + '" x="' + (x - c.cx * c.s).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '"/>'; }

  /* backdrops (400 × 230; the ground at y 214) */
  function star(x, y, r) { var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.48 : r; p.push((x + rr * Math.cos(a)).toFixed(1) + "," + (y + rr * Math.sin(a)).toFixed(1)); } return '<polygon points="' + p.join(" ") + '" fill="#FFE27A"/>'; }
  var BG = {
    room: function (night) { return '<rect width="400" height="230" fill="' + (night ? "#3B3A7A" : "#FFE9CC") + '"/><rect y="176" width="400" height="54" fill="' + (night ? "#5A4A6A" : "#E2AA70") + '"/><rect y="172" width="400" height="6" fill="' + (night ? "#4A4478" : "#F3C98F") + '"/>' +
      '<rect x="292" y="34" width="76" height="76" rx="8" fill="' + (night ? "#1E2660" : "#BFE6FF") + '" stroke="#fff" stroke-width="6"/><path d="M330 34v76M292 72h76" stroke="#fff" stroke-width="4"/>' +
      (night ? '<circle cx="350" cy="54" r="9" fill="#FFE27A"/><circle cx="354" cy="51" r="8" fill="#1E2660"/>' + star(310, 50, 3) + star(318, 96, 2.4) : '<circle cx="350" cy="56" r="10" fill="#FFD34D"/>'); },
    garden: function () { return '<rect width="400" height="230" fill="#BFE7FF"/><circle cx="340" cy="44" r="18" fill="#FFD34D"/><ellipse cx="80" cy="50" rx="34" ry="12" fill="#fff"/><ellipse cx="200" cy="34" rx="26" ry="9" fill="#fff"/>' +
      '<path d="M0 170q100-26 200-8t200-6v74H0z" fill="#8ED08A"/><rect y="200" width="400" height="30" fill="#7CC67A"/><path d="M250 196h120v14H250z" fill="#A0703F" opacity=".8"/>'; },
    yard: function () { return '<rect width="400" height="230" fill="#CBEBFF"/><circle cx="60" cy="44" r="16" fill="#FFD34D"/><rect y="160" width="400" height="70" fill="#5CB85C"/><path d="M0 190h400" stroke="#fff" stroke-width="3" opacity=".8"/>' +
      '<path d="M210 160v-40M210 120h150" stroke="#fff" stroke-width="3"/><path d="M210 128h150M210 140h150M210 152h150" stroke="#fff" stroke-width="1" opacity=".6"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return '<path d="M' + (215 + i * 15) + ' 120v40" stroke="#fff" stroke-width="1" opacity=".6"/>'; }).join(""); },
    porch: function () { return '<rect width="400" height="230" fill="#FFF1DC"/><rect x="250" y="40" width="110" height="140" rx="6" fill="#C98B55"/><rect x="262" y="52" width="86" height="128" rx="4" fill="#A56B3A"/><circle cx="336" cy="120" r="4" fill="#FFD34D"/>' +
      '<rect y="180" width="400" height="50" fill="#D9C2A0"/><path d="M0 180h400" stroke="#C4A57A" stroke-width="3"/>'; }
  };
  function emoji(t, x, y, s) { return '<text x="' + x + '" y="' + y + '" font-size="' + (s || 26) + '" text-anchor="middle">' + t + "</text>"; }
  function letters() { return ['<text x="60" y="70" font-size="34" fill="#17A86B" font-family="Scheherazade New, Amiri, serif">بَ</text>', '<text x="320" y="60" font-size="32" fill="#7B61FF" font-family="Scheherazade New, Amiri, serif">تَ</text>',
    '<text x="110" y="150" font-size="30" fill="#FF6FA3" font-family="Scheherazade New, Amiri, serif">جَ</text>', '<text x="300" y="140" font-size="34" fill="#E88A00" font-family="Scheherazade New, Amiri, serif">مَ</text>',
    '<text x="200" y="44" font-size="30" fill="#16A3E0" font-family="Scheherazade New, Amiri, serif">اَ</text>'].join(""); }
  function photo() { return '<rect x="40" y="30" width="122" height="88" rx="6" fill="#C98B55"/><image href="family/family-photo-v2.webp" x="47" y="37" width="108" height="74" preserveAspectRatio="xMidYMid slice"/>'; }

  /* the week: [title, story, ending, game, task, url, button, start scene, end scene] */
  var CH = [
    { t: ["Selamat Pagi, Mo!", "Good Morning, Mo!"],
      s: ["Matahari sudah bangun. Umi membuka jendela dan tersenyum: “Mo, sebelum bermain, yuk baca doa dulu!”", "The sun is up. Umi opens the window and smiles: “Mo, before we play, let's say a du'a first!”"],
      e: ["Alhamdulillah! Mo membaca doa dengan suara yang indah. Umi memeluk Mo erat-erat.", "Alhamdulillah! Mo read the du'a so beautifully. Umi gives Mo a big hug."],
      g: "doa-harian", k: "read", url: "babymo-doa-harian.html", b: ["Baca doa bersama Mo", "Read a du'a with Mo"],
      a: function () { return BG.room() + who(C.umi(), 120) + who(C.mo("pose-01"), 220); },
      z: function () { return BG.room() + who(C.umi(), 120) + who(C.mo("thank-you"), 220) + emoji("💛", 170, 70); } },
    { t: ["Kebun Ais Kehausan", "Ais's Thirsty Garden"],
      s: ["Aduh! Daun-daun di kebun Ais layu. “Mo, tolong bantu aku menyiram tanaman, ya?” kata Ais.", "Oh no! The leaves in Ais's garden are drooping. “Mo, will you help me water the plants?” asks Ais."],
      e: ["Tanamannya segar lagi! “Terima kasih, Mo!” kata Ais. Allah menumbuhkan tanaman dengan air hujan.", "The plants are fresh again! “Thank you, Mo!” says Ais. Allah makes plants grow with rain."],
      g: "kebun-ais", k: null, url: "babymo-kebun-ais.html", b: ["Bantu Ais di kebun", "Help Ais in the garden"],
      a: function () { return BG.garden() + who(C.ais("garden-wilt-worry"), 140) + who(C.mo("idea"), 270) + emoji("🥀", 330, 196, 22); },
      z: function () { return BG.garden() + who(C.ais("jump-joy"), 150) + who(C.mo("yeyy"), 260) + emoji("🌻", 340, 196, 26) + emoji("🌷", 60, 200, 22); } },
    { t: ["Mo Mau Sholat Seperti Abi", "Mo Wants to Pray Like Abi"],
      s: ["Abi bersiap ke masjid. Mo ingin ikut! “Sebelum sholat, kita wudhu dulu,” kata Abi.", "Abi is getting ready for the mosque. Mo wants to come! “Before we pray, we make wudu,” says Abi."],
      e: ["Wajah, tangan dan kaki Mo bersih dan segar. Abi tersenyum bangga.", "Mo's face, hands and feet are clean and fresh. Abi smiles proudly."],
      g: "wudhu", k: null, url: "babymo-wudhu.html", b: ["Belajar wudhu bersama Mo", "Learn wudu with Mo"],
      a: function () { return BG.porch() + who(C.abi(), 300) + who(C.mo("ok"), 170) + emoji("💧", 110, 120, 24); },
      z: function () { return BG.porch() + who(C.abi(), 300) + who(C.mo("wow"), 170) + emoji("✨", 120, 100, 26) + emoji("💧", 230, 90, 20); } },
    { t: ["Kak Adam Latihan Tenis", "Kak Adam's Tennis Practice"],
      s: ["Kak Adam sedang latihan tenis di halaman. “Mo, ayo pukul bolanya bersama Kakak!”", "Kak Adam is practising tennis in the yard. “Mo, come and hit the ball with me!”"],
      e: ["Pukulan hebat! Kak Adam bilang: “Menang atau kalah, kita tetap bersyukur dan senang.”", "Great shot! Kak Adam says: “Win or lose, we stay thankful and happy.”"],
      g: "forehand-beat", k: null, url: "baby-mo-forehand-beat.html", b: ["Main tenis bersama Mo", "Play tennis with Mo"],
      a: function () { return BG.yard() + who(C.adam("teach-point"), 130) + who(C.mo("pose-05"), 260) + emoji("🎾", 320, 110, 22); },
      z: function () { return BG.yard() + who(C.adam("yay-clap"), 130) + who(C.mo("yeyy"), 260) + emoji("🏆", 340, 120, 26); } },
    { t: ["Huruf-Huruf Berserakan", "The Scattered Letters"],
      s: ["Kartu huruf Mo jatuh dan tercampur! Yuk bantu Mo mengenal hurufnya satu per satu.", "Mo's letter cards fell and got all mixed up! Let's help Mo learn the letters one by one."],
      e: ["Semua huruf kembali ke tempatnya. Mo makin pandai mengenal huruf hijaiyah!", "Every letter is back in its place. Mo knows the Hijaiyah letters better and better!"],
      g: "hijaiyah-classic", k: null, url: "babymo-hijaiyah-classic.html", b: ["Belajar huruf bersama Mo", "Learn letters with Mo"],
      a: function () { return BG.room() + letters() + who(C.mo("idea"), 200); },
      z: function () { return BG.room() + '<g transform="translate(0 0)">' + '<rect x="40" y="150" width="120" height="30" rx="6" fill="#fff" opacity=".8"/>' + '<text x="100" y="174" font-size="22" text-anchor="middle" fill="#17A86B" font-family="Scheherazade New, Amiri, serif">ا ب ت ث ج</text></g>' + who(C.mo("yes"), 230); } },
    { t: ["Kucing yang Lapar", "The Hungry Kitten"],
      s: ["Ada anak kucing mengeong di depan rumah. Kak Adam memberi makan. “Mo, hewan juga butuh kasih sayang,” katanya.", "A kitten is meowing by the door. Kak Adam feeds it. “Mo, animals need kindness too,” he says."],
      e: ["Kucingnya kenyang dan mendengkur. Sayangi hewan, karena Allah menyayangi orang yang penyayang.", "The kitten is full and purring. Be kind to animals, because Allah loves those who are kind."],
      g: "sahabat-hewan", k: null, url: "babymo-sahabat-hewan.html", b: ["Rawat hewan bersama Mo", "Care for animals with Mo"],
      a: function () { return BG.porch() + who(C.adam("help-feed-cat"), 150) + who(C.mo("wow"), 300); },
      z: function () { return BG.porch() + who(C.adam("yay-thumb"), 130) + who(C.mo("thank-you"), 260) + emoji("🐱", 200, 206, 30) + emoji("💕", 200, 160, 22); } },
    { t: ["Malam Bersama Keluarga", "A Night with the Family"],
      s: ["Hari-hari ini seru sekali! Bulan sudah muncul. Abi dan Umi mengajak Mo bersiap tidur.", "What a wonderful week! The moon is out. Abi and Umi help Mo get ready for bed."],
      e: ["Mo tidur nyenyak setelah berdoa. Tamat! Kamar Mo dapat hadiah: foto keluarga. Besok cerita dimulai lagi.", "Mo sleeps soundly after the du'a. The end! Mo's Room gets a gift: a family photo. Tomorrow the story starts again."],
      g: "dreamtime", k: null, url: "babymo-dreamtime.html", b: ["Siap tidur bersama Mo", "Get ready for bed with Mo"],
      a: function () { return BG.room(true) + who(C.abi(), 90) + who(C.umi(), 160) + who(C.mo("pose-01"), 250); },
      z: function () { return BG.room(true) + photo() + who(C.abi(), 210) + who(C.mo("thank-you"), 280) + who(C.umi(), 350) + emoji("🌙", 230, 60, 22); } }
  ];
  function done(s) { return s.doneDay === today(); }                // today's chapter is finished
  function cur(s) { return CH[s.ch]; }
  function playedToday(c) { return did(c.g, c.k); }

  /* new day after a finished chapter: move on */
  function advance(s) {
    if (s.doneDay && s.doneDay !== today() && s.pend) { s.pend = 0; s.ch = (s.ch + 1) % 7; save(s); }
    return s;
  }

  function css() {
    if (D.getElementById("bm-story-css")) return;
    var st = D.createElement("style"); st.id = "bm-story-css";
    st.textContent = [
      ".st-card{display:flex;align-items:center;gap:12px;margin:12px 16px 2px;padding:10px 14px 10px 8px;border-radius:24px;border:none;width:calc(100% - 32px);text-align:left;cursor:pointer;font-family:inherit;color:#4A2A10;",
      "  background:linear-gradient(120deg,#FFF0D6 0%,#FFE3E3 100%);box-shadow:0 10px 24px -16px rgba(200,110,30,.6);min-height:72px}",
      ".st-card .st-face{position:relative;width:58px;height:58px;border-radius:18px;overflow:hidden;background:#fff;flex:0 0 auto}",
      ".st-card .st-face svg{width:100%;height:100%;display:block}",
      ".st-card .st-b{flex:1;min-width:0}.st-card .st-k{font-weight:900;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#C2410C}",
      ".st-card .st-t{font-weight:900;font-size:17px;line-height:1.2}.st-card .st-s{font-weight:700;font-size:13px;opacity:.75}",
      ".st-card .st-go{flex:0 0 auto;font-weight:900;font-size:14px;color:#fff;background:linear-gradient(120deg,#FF8A3D,#E8590C);padding:8px 14px;border-radius:999px;white-space:nowrap}",
      ".st-card.wait .st-go{background:rgba(232,89,12,.14);color:#C2410C}.st-card.end .st-go{background:linear-gradient(120deg,#10A765,#0A7FB0)}.st-card:active{transform:scale(.98)}",
      "html[data-theme='dark'] .st-card{color:#FFF1E2;background:linear-gradient(120deg,#4A2E1C 0%,#43233A 100%)}html[data-theme='dark'] .st-card .st-k{color:#FFB27A}",
      "html[data-theme='dark'] .st-card.wait .st-go{color:#FFB27A}",
      ".st-bg{position:fixed;inset:0;z-index:9500;display:flex;align-items:flex-end;justify-content:center;background:rgba(40,20,10,.45);padding:12px;opacity:0;pointer-events:none;transition:opacity .2s}",
      ".st-bg.open{opacity:1;pointer-events:auto}",
      ".st-sh{position:relative;width:100%;max-width:440px;max-height:calc(100% - 12px);overflow:auto;background:#FFFBF4;color:#3A2410;border-radius:30px;padding:14px 14px calc(16px + env(safe-area-inset-bottom));transform:translateY(40px);transition:transform .3s cubic-bezier(.3,1.4,.5,1)}",
      ".st-bg.open .st-sh{transform:none}html[data-theme='dark'] .st-sh{background:#2A2033;color:#FFF1E2}",
      ".st-x{position:absolute;top:22px;right:22px;z-index:2;width:44px;height:44px;border-radius:50%;border:none;background:rgba(255,255,255,.85);font:900 20px inherit;color:#3A2410;cursor:pointer}",
      ".st-art{width:100%;aspect-ratio:400/230;border-radius:22px;overflow:hidden;display:block}",
      ".st-art svg{width:100%;height:100%;display:block}",
      ".st-art.in image,.st-art.in text{animation:stIn .7s cubic-bezier(.3,1.4,.5,1) both}.st-art.in image:nth-of-type(2){animation-delay:.12s}.st-art.in image:nth-of-type(3){animation-delay:.24s}",
      "@keyframes stIn{0%{opacity:0;transform:translateY(16px)}100%{opacity:1;transform:none}}",
      "@media (prefers-reduced-motion:reduce){.st-art.in image,.st-art.in text{animation:none}}",
      ".st-pg{display:flex;gap:5px;justify-content:center;margin:10px 0 4px}.st-pg i{width:22px;height:6px;border-radius:3px;background:rgba(0,0,0,.1)}.st-pg i.d{background:#FFB938}.st-pg i.c{background:#E8590C}",
      "html[data-theme='dark'] .st-pg i{background:rgba(255,255,255,.15)}html[data-theme='dark'] .st-pg i.d{background:#FFB938}html[data-theme='dark'] .st-pg i.c{background:#FF8A3D}",
      ".st-kick{text-align:center;font-weight:900;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#C2410C}",
      ".st-h{text-align:center;font:700 23px 'Fredoka','Nunito',sans-serif;margin:2px 0 6px}",
      ".st-p{font-weight:700;font-size:17px;line-height:1.5;margin:0 4px 14px;text-align:center}",
      ".st-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:54px;border:none;border-radius:18px;font:900 17px inherit;color:#fff;text-decoration:none;background:linear-gradient(120deg,#FF8A3D,#E8590C);cursor:pointer}",
      ".st-btn.g{background:linear-gradient(120deg,#10A765,#0A7FB0)}.st-note{text-align:center;font-weight:800;font-size:13.5px;opacity:.7;margin-top:10px}"
    ].join("\n");
    D.head.appendChild(st);
  }
  function art(svgInner, anim) { return '<div class="st-art' + (anim ? " in" : "") + '"><svg viewBox="0 0 400 230" aria-hidden="true">' + svgInner + "</svg></div>"; }
  function pages(s) { var h = '<div class="st-pg">'; for (var i = 0; i < 7; i++) h += '<i class="' + (i < s.ch || (i === s.ch && done(s)) ? "d" : i === s.ch ? "c" : "") + '"></i>'; return h + "</div>"; }

  /* ── home card ── */
  function card() {
    // On the hub the story lives in the star jar (tap the star counter), not as a home card:
    // just keep the counter's badge up to date. Pages without a star jar keep the card.
    var jar = D.getElementById("starPill");
    if (jar) {
      var old = D.getElementById("stCard"); if (old) old.remove();
      try { var st = status(); jar.classList.toggle("story-ready", st.ready); } catch (e) {}
      return;
    }
    var anchor = D.getElementById("mrCard") || D.getElementById("homeCardsEnd") || D.getElementById("dailyCard");
    if (!anchor) return;
    css();
    var s = advance(load()), c = cur(s), el = D.getElementById("stCard");
    if (!el) { el = D.createElement("button"); el.id = "stCard"; el.type = "button"; el.className = "st-card"; el.addEventListener("click", open); }
    if (el.nextSibling !== anchor) anchor.parentNode.insertBefore(el, anchor);
    var fin = done(s), ready = !fin && playedToday(c);
    el.className = "st-card" + (fin ? " wait" : ready ? " end" : "");
    el.innerHTML = '<span class="st-face"><svg viewBox="80 40 240 190" preserveAspectRatio="xMidYMid slice">' + (fin ? c.z() : c.a()) + "</svg></span>" +
      '<span class="st-b"><span class="st-k" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + L("Cerita Mo · ", "Mo's Story · ") + (s.ch + 1) + "/7</span>" +
      '<span class="st-t" style="display:block">' + L(c.t[0], c.t[1]) + "</span>" +
      '<span class="st-s" style="display:block">' + (fin ? L("Bab berikutnya besok ✨", "Next chapter tomorrow ✨") : ready ? L("Kamu sudah membantu! Lihat akhirnya", "You helped! See how it ends") : L("Ketuk untuk membaca", "Tap to read")) + "</span></span>" +
      '<span class="st-go">' + (fin ? "✓" : ready ? "⭐ +2" : "📖 " + L("Baca", "Read")) + "</span>";
  }

  /* ── the story sheet ── */
  var bg = null;
  function open() {
    try { var s0 = advance(load()); if (W.BMBook && BMBook.has(s0.ch) && BMBook.open(s0.ch)) return; } catch (e) {}
    css();
    if (!bg) { bg = D.createElement("div"); bg.className = "st-bg"; bg.innerHTML = '<div class="st-sh" role="dialog" aria-modal="true"></div>'; D.body.appendChild(bg);
      bg.addEventListener("click", function (e) { if (e.target === bg || e.target.closest(".st-x")) close(); }); }
    try { W.BabyMo && BabyMo.sfx && BabyMo.sfx("tap"); } catch (e) {}
    render(); requestAnimationFrame(function () { bg.classList.add("open"); });
  }
  function close() { if (bg) bg.classList.remove("open"); card(); try { D.dispatchEvent(new Event("visibilitychange")); } catch (e) {} }
  function render() {
    var s = advance(load()), c = cur(s), sh = bg.querySelector(".st-sh"), x = '<button class="st-x" aria-label="' + L("Tutup", "Close") + '">✕</button>';
    var kick = '<div class="st-kick">' + L("Pekan Ceria Mo · Bab ", "A Happy Week with Mo · Chapter ") + (s.ch + 1) + "</div>";
    if (!done(s) && playedToday(c)) {               // the child played the game: finish the chapter now
      s.doneDay = today(); s.pend = 1; var last = s.ch === 6; if (last) s.weeks++; save(s);
      var got = false; try { got = W.BabyMo && BabyMo.daily && BabyMo.daily.reward("story", "ch" + (s.ch + 1) + "-w" + s.weeks, 2); } catch (e) {}
      try { W.BabyMo && BabyMo.sfx && BabyMo.sfx("win"); } catch (e) {}
      sh.innerHTML = x + art(c.z(), true) + pages(s) + kick + '<div class="st-h">' + L(c.t[0], c.t[1]) + '</div><p class="st-p">' + L(c.e[0], c.e[1]) + "</p>" +
        (last ? '<a class="st-btn g" href="babymo-room.html">🏠 ' + L("Lihat foto di Kamar Mo", "See the photo in Mo's Room") + "</a>" : '<button class="st-btn g st-ok" type="button">' + (got ? "⭐ +2 · " : "") + L("Asyik! Sampai besok", "Yay! See you tomorrow") + "</button>") +
        '<div class="st-note">' + (got ? L("+2 bintang untuk toples", "+2 stars for the jar") : "") + "</div>";
    } else if (done(s)) {
      sh.innerHTML = x + art(c.z(), false) + pages(s) + kick + '<div class="st-h">' + L(c.t[0], c.t[1]) + '</div><p class="st-p">' + L(c.e[0], c.e[1]) + "</p>" +
        '<button class="st-btn g st-ok" type="button">' + L("Bab berikutnya besok ✨", "Next chapter tomorrow ✨") + "</button>";
    } else {
      sh.innerHTML = x + art(c.a(), true) + pages(s) + kick + '<div class="st-h">' + L(c.t[0], c.t[1]) + '</div><p class="st-p">' + L(c.s[0], c.s[1]) + "</p>" +
        '<a class="st-btn" href="' + c.url + '">▶ ' + L(c.b[0], c.b[1]) + "</a>" +
        '<div class="st-note">' + L("Setelah bermain, kembali ke sini untuk akhir ceritanya", "After playing, come back here for the end of the story") + "</div>";
    }
    var ok = sh.querySelector(".st-ok"); if (ok) ok.onclick = close;
  }

  function boot() { card(); }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 80); }); else setTimeout(boot, 80);
  D.addEventListener("visibilitychange", function () { if (!D.hidden) card(); });
  W.addEventListener("pageshow", function () { card(); });
  /* for the star jar sheet: chapter n/7, title, state and a small picture */
  function status() {
    var s = advance(load()), c = cur(s), fin = done(s), ready = !fin && playedToday(c);
    return { n: s.ch + 1, title: L(c.t[0], c.t[1]), fin: fin, ready: ready,
      sub: fin ? L("Bab berikutnya besok ✨", "Next chapter tomorrow ✨") : ready ? L("Kamu sudah membantu! Lihat akhirnya", "You helped! See how it ends") : L("Bab baru hari ini · ketuk untuk membaca", "Today's chapter · tap to read"),
      thumb: '<svg viewBox="80 40 240 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + (fin ? c.z() : c.a()) + "</svg>" };
  }
  /* the picture book (bm-book.js) reached its last page after the child helped: finish today's chapter */
  function finish(ch) {
    var s = advance(load()); if (ch !== undefined && (ch | 0) !== s.ch) return null;
    var c = cur(s); if (!playedToday(c)) return null;
    if (done(s)) return { got: false, last: s.ch === 6, again: true };
    s.doneDay = today(); s.pend = 1; var last = s.ch === 6; if (last) s.weeks++; save(s);
    var got = false; try { got = !!(W.BabyMo && BabyMo.daily && BabyMo.daily.reward("story", "ch" + (s.ch + 1) + "-w" + s.weeks, 2)); } catch (e) {}
    try { W.BabyMo && BabyMo.sfx && BabyMo.sfx("win"); } catch (e) {}
    card(); return { got: got, last: last };
  }
  W.BMStory = { open: open, refresh: card, status: status, finish: finish, chapters: CH.length };
})();
