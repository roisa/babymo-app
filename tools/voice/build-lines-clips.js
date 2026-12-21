#!/usr/bin/env node
/* Build tools/voice/clips-lines.json: every Indonesian and English line the games speak (instructions,
   praise, tips, narration, greetings, story read-alouds), so they play in the same recorded voice as the
   Arabic clips instead of the phone's own voice.

   The lines come from the pages' own data, read in a real browser in both languages:
     - each page's builder below lists what the page passes to speechSynthesis.speak(), with data arrays and
       template lines enumerated over their real values;
     - in English mode an Indonesian utterance (lang id-ID) is translated exactly like bm-i18n.js does
       (window.BM_T on the whole text), so the English entry is the text that really reaches the speech engine;
     - lines that are only an Arabic transliteration ("Bismillah", "Bismika Allahumma ahya wa amut") are left
       out: aliases.json already plays the Arabic clip for them.

   Needs Playwright and the site served locally:
     (cd www && python3 -m http.server 8815) &
     node tools/voice/build-lines-clips.js [http://127.0.0.1:8815/]

   Ids are stable: lines-<first 8 hex of sha1("lang|normalised text")>; the normalising is the same as in
   www/bm-voice.js and tools/voice/gen.py (see voicekey.js). */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { norm, trKey, speakable } = require('./voicekey.js');
const ROOT = path.resolve(__dirname, '..', '..');
const WWW = path.join(ROOT, 'www') + '/';
const BASE = process.argv[2] || 'http://127.0.0.1:8815/';
const keyOf = (lang, t) => lang + '|' + norm(t, lang);
const idOf = (lang, t) => 'lines-' + crypto.createHash('sha1').update(keyOf(lang, t)).digest('hex').slice(0, 8);

/* a literal declared inside a page's closure: `var NAME = [ … ];` → its source text (brackets matched) */
function literal(file, name) {
  const s = fs.readFileSync(WWW + file, 'utf8');
  const m = new RegExp('(?:var|let|const)\\s+' + name + '\\s*=\\s*').exec(s);
  if (!m) throw new Error(file + ': no ' + name);
  let i = m.index + m[0].length, depth = 0, q = null;
  const start = i;
  for (; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { depth--; if (!depth) return s.slice(start, i + 1); }
  }
  throw new Error(file + ': unterminated ' + name);
}

/* Page builders. They run inside the page (so window.BM_T is the page's own translator) and return what the
   page speaks in mode M ("id" | "en"): [text, utteranceLang ("id" | "en"), group]. */
const PAGES = {
  'babymo-wudhu': {
    g: 'Wudhu', lits: ['STEPS'],
    fn: (M, X) => {
      const a = [];
      X.STEPS.forEach(s => a.push([s.title + '. ' + s.text, 'id', 'langkah / steps']));          // go(): every step, title + text
      X.STEPS.forEach(s => a.push([s.short, 'id', 'urutkan / order game']));                            // order game: the step tapped
      [1, 2, 3].forEach(n => a.push(M === 'en' ? [['One', 'Two', 'Three'][n - 1], 'en', 'hitungan / counting'] : [String(n), 'id', 'hitungan / counting']));   // wash(): taps counted (≤ 3; English says the word)
      a.push(['MasyaAllah, wudhumu selesai! Sekarang siap sholat.', 'id', 'selesai / done']);
      a.push(M === 'en' ? ['MashaAllah, wudu done!', 'en', 'check-in'] : ['MasyaAllah, sudah wudhu!', 'id', 'check-in']);
      return a;
    }
  },
  'babymo-kebun-ais': {
    g: 'Kebun Ais', lits: ['CROPS', 'ORDER', 'FRIENDS'],
    fn: (M, X) => {
      const E = M === 'en', L = (i, e) => E ? e : i, C = X.CROPS, a = [];
      const say = (t, g) => a.push([t, M, g]);
      say(L('Ups! Sudah basah!', "Oops! It's already wet!"), 'siram / watering');
      X.ORDER.forEach(k => say(L('Alhamdulillah! Panen ' + C[k].id, 'Alhamdulillah! We picked ' + C[k].en), 'panen / harvest'));
      say(L('Ulat juga makhluk Allah. Kita pindahkan ke pohon, ya.', "Caterpillars are Allah's creatures too. Let's move it to the tree."), 'ulat / caterpillar');
      // playMorning(): "Selamat pagi! " + morningLine(); grewLine() names one crop or two different ones
      const grew = (ks, ripe) => {
        let id = C[ks[0]].id.toLowerCase(), en = C[ks[0]].en.toLowerCase();
        if (ks.length > 1) { id += ' dan ' + C[ks[1]].id.toLowerCase(); en += ' and ' + C[ks[1]].en.toLowerCase(); }
        id = id.charAt(0).toUpperCase() + id.slice(1);
        if (ripe) return L(id + 'mu siap dipanen! 🧺', 'Your ' + en + (ks.length > 1 ? ' are' : ' is') + ' ready to pick! 🧺');
        return L(id + 'mu tumbuh! 🌱', 'Your ' + en + (ks.length > 1 ? ' have' : ' has') + ' grown! 🌱');
      };
      const lines = [];
      [true, false].forEach(ripe => X.ORDER.forEach(k1 => {
        lines.push(grew([k1], ripe));
        X.ORDER.forEach(k2 => { if (k2 !== k1) lines.push(grew([k1, k2], ripe)); });
      }));
      lines.push(L('Tanaman haus. Ayo siram! 💧', "The plants are thirsty. Let's water them! 💧"),
                 L('Ayo tanam benih hari ini! 🌱', "Let's plant a seed today! 🌱"),
                 L('Ayo rawat kebun hari ini! 💧', "Let's look after the garden today! 💧"));
      lines.forEach(l => say(L('Selamat pagi! ', 'Good morning! ') + l, 'pagi / morning'));
      X.ORDER.forEach(k => X.FRIENDS.forEach(f => say(L('Ais memberi ' + C[k].id + ' untuk ' + f[0], 'Ais gives a ' + C[k].en + ' to ' + f[1]), 'berbagi / sharing')));
      say(L("Assalamu'alaikum! Ayo berkebun bersama Ais!", "Assalamu'alaikum! Let's do some gardening with Ais!"), 'sapaan / greeting');
      say(L('Hihi!', 'Hehe!'), 'sapaan / greeting');
      say('Bismillah', 'tanam / planting'); say('Bismika Allahumma ahya wa amut', 'tidur / bedtime');   // aliases → Arabic clip
      return a;
    }
  },
  'babymo-tenis-adam': {
    g: 'Tenis Adam', lits: ['STATIONS'],
    fn: (M, X) => {
      const T = s => (window.BM_T ? window.BM_T(s) : s), a = [];
      const say = (t, g) => a.push([String(t).replace(/<[^>]+>/g, ''), M, g]);
      say('Bismillah', 'mulai / start');
      ['Alhamdulillah! Masya Allah!', 'Alhamdulillah!', 'Alhamdulillah. Ayo coba lagi!'].forEach(t => say(T(t), 'hasil / result'));
      X.STATIONS.forEach(st => say(T(st.title) + '. ' + (M === 'en' ? st.tipEn : st.tip).replace(/<[^>]+>/g, '') + ' ' + T(st.how), 'pos latihan / station intro'));
      ['Forehand dua tangan: lebih kuat dan stabil!', 'Forehand satu tangan: jangkauan lebih panjang!', 'Acak: gaya forehand Kak Adam ganti-ganti!'].forEach(t => say(T(t), 'gaya forehand / forehand style'));
      return a;
    }
  },
  'babymo-sahabat-hewan': {
    g: 'Sahabat Hewan', lits: ['ANIMALS', 'ORDER', 'GIVES', 'FRIENDS'],
    fn: (M, X) => {
      const E = M === 'en', L = (i, e) => E ? e : i, a = [];
      const say = (t, g) => a.push([t, M, g]);
      say(L("Assalamu'alaikum! Ayo rawat sahabat-sahabat kita!", "Assalamu'alaikum! Let's look after our animal friends!"), 'sapaan / greeting');
      say(L("Assalamu'alaikum, teman-teman!", "Assalamu'alaikum, friends!"), 'sapaan / greeting');
      X.ORDER.forEach(k => { const n = X.ANIMALS[k].pname[E ? 1 : 0];
        say(L('Selamat pagi! ' + n + ' lapar, ayo beri makan.', 'Good morning! ' + n + ' is hungry — time for breakfast!'), 'pagi / morning'); });
      Object.keys(X.GIVES).forEach(k => X.FRIENDS.forEach(f => say(L('Mo memberi ' + X.GIVES[k][1].toLowerCase() + ' untuk ' + f[0], 'Mo gives ' + X.GIVES[k][2].toLowerCase() + ' to ' + f[1]), 'berbagi / sharing')));
      say('Bismillah', 'makan / feeding'); say(L('Alhamdulillah', 'Alhamdulillah'), 'makan / feeding'); say('Bismika Allahumma ahya wa amut', 'tidur / bedtime');
      return a;
    }
  },
  'babymo-dreamtime': {
    g: 'Dreamtime', lits: ['PH', 'STORIES', 'DTSAY'],
    fn: (M, X) => {
      const a = [];
      X.PH.forEach(p => a.push([p.say, 'id', 'sikat gigi / brushing']));                    // speakMom(): always id-ID (bm-i18n translates)
      X.DTSAY.forEach(t => a.push([t, 'id', 'rutinitas tidur / bedtime routine']));       // 21 Dec 2026: rinse, brush-along, thanks, bed ritual, du'a mic
      X.STORIES.forEach(st => [st.t[M === 'en' ? 1 : 0] + '.'].concat(M === 'en' ? st.en : st.id).forEach(t => a.push([t, M, 'cerita / story: ' + st.t[0]])));
      return a;
    }
  },
  'babymo-puzzle-katabaik': {
    g: 'Kata Baik', lits: [],
    fn: (M) => {
      const E = M === 'en', T = s => (window.BM_T ? window.BM_T(s) : s), a = [];
      const clean = t => String(t || '').replace(/[^\p{L}\p{N}\s'.,!?\-]/gu, '').trim();
      PHRASES.forEach(p => {
        a.push([clean(p.title) + '.', M, 'nama kata / phrase name', true]);                    // tu.bmRaw: the Latin name itself, never the alias
        a.push([clean(E ? T(p.indo) : p.indo), M, 'arti / meaning']);
      });
      // the spoken cheer: the toast's text (translated on screen in English), cleaned, translated, cleaned
      PRAISES.forEach(p => { const shown = p.star + (E ? T(p.text) : p.text); a.push([clean(E ? T(clean(shown)) : shown), M, 'pujian / praise']); });
      return a;
    }
  },
  // Doa Ramadan (babymo-doa-harian.html?series=ramadan): Mo says when we read each du'a as its page opens
  // (doa-ramadan.js narrate(): always id-ID, bm-i18n speaks the English line in English mode)
  'doa-ramadan': {
    g: 'Doa Ramadan', file: 'babymo-doa-harian', q: '&series=ramadan', lits: [],
    fn: () => window.DOA_SERIES_DATA.duas.map(d => [d.desc, 'id', 'kapan dibaca / when: ' + d.title])
  },
  // Memory Match: the praise Mo says after every pair (celebrateMatch → speakWord, in the game's language)
  'babymo-memory-match': {
    g: 'Memory Match', lits: [],
    fn: (M) => JOY_WORDS.map(w => [w, M, 'pujian setelah cocok / praise after a match'])
  },
  // Forehand Beat: the grade word Mo says after a forehand (fhSay → id-ID / en-US by the game's language)
  'baby-mo-forehand-beat': {
    g: 'Forehand Beat', lits: [],
    fn: (M) => (M === 'en' ? ['Perfect!', 'Great!', 'Nice!', 'Good!'] : FH_TIERS.map(t => t.say)).map(w => [w, M, 'nilai pukulan forehand / forehand grade'])
  },
  // Meet Baby Mo: the cheers while uncovering the picture (pzCheer), "Yeay!" and Mo's pose name at the reveal (moAlive)
  'babymo-puzzle': {
    g: 'Meet Baby Mo', lits: [],
    fn: (M) => {
      const i = M === 'en' ? 1 : 0, a = [];
      Object.keys(PZ_CHEERS).forEach(k => PZ_CHEERS[k].forEach(c => a.push([c[i], M, 'semangat saat membuka / cheer while uncovering'])));
      a.push([M === 'en' ? 'Yay!' : 'Yeay!', M, 'Mo ketemu / Mo found']);
      Object.keys(POSE_NAMES).forEach(k => a.push([POSE_NAMES[k][i], M, 'nama gaya Mo / Mo\'s pose: ' + k]));
      if (window.MoColor) { MoColor.CRAYONS.forEach(c => a.push([c.name[i], M, 'nama krayon / crayon name'])); Object.keys(MoColor.LINES).forEach(k => a.push([MoColor.LINES[k][i], M, 'mewarnai / colouring'])); a.push([i ? 'MashaAllah, beautiful!' : 'MasyaAllah, indah!', M, 'mewarnai selesai / colouring done']); }
      return a;
    }
  },
  'index': {
    g: 'Beranda', lits: ['GREETINGS'],
    fn: (M, X) => {
      const c = t => t.replace(/[^\p{L}\p{N}\s',!?]/gu, ''), a = [];
      a.push([c("Assalamu'alaikum! 👋"), M, 'sapaan / greeting']);                           // alias → Arabic clip
      a.push([M === 'en' ? 'Hi!' : 'Halo!', M, 'sapaan dengan nama anak / greeting with the child\'s name']);     // the name itself is not spoken
      Object.keys(X.GREETINGS).forEach(k => a.push([c(X.GREETINGS[k][M]), M, 'sapaan / greeting']));
      // bm-guide.js (every page): the start-screen line of each game and the hints it reads aloud
      if (window.BMGuide) BMGuide.lines(M).forEach(l => a.push([l[0], M, 'Mo menyapa di layar mulai / start-screen line: ' + l[1]]));
      // bm-book.js: Buku Cerita Mo — every page, the short versions, choices, replies and the book's own lines
      if (window.BMBook) BMBook.lines(M).forEach(l => a.push([l[0], M, l[1]]));
      if (window.BMRak) BMRak.lines(M).forEach(l => a.push([l[0], M, l[1]]));
      // bm-rak.js: the 15 calm bedtime books (Dreamtime "Cerita malam ini" + the evening shelf row) are read in Mo's voice:
      // title, every page's text and question, spoken exactly as bm-book.js narrate() sends them (other shelf books use the device voice)
      if (window.BMRak && BMRak.bedtime) BMRak.bedtime.forEach(slug => {
        const x = new XMLHttpRequest(); x.open('GET', 'rak/' + slug + '.json', false); x.send(); if (x.status !== 200) return;
        const w = JSON.parse(x.responseText), k = M === 'en' ? 'en' : 'id', g = 'Buku Cerita · malam / bedtime · ' + slug;
        // lines the TTS voice keeps garbling as a whole (28 s of noise for one sentence): recorded sentence by sentence;
        // bm-voice.js plays the sentence clips back to back when the whole line has no clip
        const SPLIT = ['Baby Mo memegang tiang. Baby Ais membawa pasak. Umi menyiapkan selimut dan lampu kemah.'];
        const push = (t, h) => SPLIT.includes(t) ? (t.match(/[^.!?…]+[.!?…]*/g) || []).forEach(x => a.push([x.trim(), M, h + ' (per kalimat / per sentence)'])) : a.push([t, M, h]);
        const sp = t => String(t).replace(/(^\s*|[.!?…]\s+)(\p{Ll})/gu, (m, b, c) => b + c.toUpperCase());
        if (w.title && w.title[k]) a.push([sp(w.title[k]), M, g + ' · judul / title']);
        w.pages.forEach((pg, i) => { if (pg.t && pg.t[k]) push(sp(pg.t[k]), g + ' · hal. ' + (i + 1)); if (pg.q && pg.q[k]) a.push([sp(pg.q[k]), M, g + ' · tanya / question']); });
        // its "Giliranmu!" moments (bm-book.js turnsOf: the same picks the reader makes)
        if (window.BMBook && BMBook.turnLines) { const sh = new XMLHttpRequest(); sh.open('GET', 'rak/shelf.json', false); sh.send();
          const tap = sh.status === 200 ? JSON.parse(sh.responseText).tap : {};
          BMBook.turnLines({ web: 1, tap, pages: [{ k: 'cover' }].concat(w.pages.map(q => ({ k: 'story', svg: q.svg, t: [q.t.id, q.t.en] }))) }, M).forEach(t => a.push([t, M, g + ' · giliranmu / your turn'])); }
      });
      // bm-book.js artTap(): the name said when a child taps a thing in a shelf-book picture (shelf.json "tap")
      { const x = new XMLHttpRequest(); x.open('GET', 'rak/shelf.json', false); x.send();
        if (x.status === 200) { const tp = JSON.parse(x.responseText).tap || {}, k = M === 'en' ? 'en' : 'id';
          Object.keys(tp).forEach(n => { if (tp[n] && tp[n][k]) a.push([tp[n][k], M, 'Buku Cerita · nama benda yang diketuk / tapped thing: ' + n]); }); } }
      const H = M === 'en'
        ? ['Tap the green button to play!', "Here's how to play.", 'Tap the letters to build the word', 'Listen, then build it!', 'Tap a letter to hear it', 'Tap the letter!',
           'Move the left joystick, to walk', 'Swipe the right side, to look around', 'DIG and BUILD buttons, take or place blocks', 'Go near the gold boxes, hear the letter and collect all 28!', 'Say hi to the villagers, they give you letter clues', 'Who wants to play?', 'Great job! You are ready to try Big Kids.', 'No mistakes! Want to try something harder?']
        : ['Ketuk tombol hijau untuk main!', 'Begini cara mainnya.', 'Ketuk huruf untuk menyusun', 'Dengarkan, lalu susun!', 'Ketuk huruf untuk mendengar', 'Ketuk hurufnya!',
           'Geser joystick kiri, untuk berjalan', 'Geser layar kanan, untuk melihat sekeliling', 'Tombol GALI dan BANGUN, ambil atau pasang balok', 'Dekati kotak emas, dengar hurufnya dan kumpulkan 28!', 'Sapa warga kampung, mereka memberi petunjuk huruf', 'Siapa yang mau main?', 'Hebat! Kamu sudah siap mencoba Si Besar.', 'Tanpa salah! Mau coba yang lebih seru?'];
      H.forEach(t => a.push([t, M, 'petunjuk yang dibacakan / hint read aloud']));
      return a;
    }
  },
};

(async () => {
  const br = await chromium.launch();
  const aliases = JSON.parse(fs.readFileSync(path.join(__dirname, 'aliases.json'), 'utf8'));
  const aliasKeys = new Set(Object.keys(aliases).map(trKey));
  const app = JSON.parse(fs.readFileSync(path.join(__dirname, 'clips-app.json'), 'utf8'));
  const appKeys = new Set(app.filter(x => x.lang !== 'ar').map(x => keyOf(x.lang, x.t)));
  const items = new Map(), audit = {}, untranslated = [];
  for (const pg in PAGES) {
    const P = PAGES[pg], lits = {};
    for (const n of P.lits) lits[n] = literal((P.file || pg) + '.html', n);
    audit[pg] = { found: 0, id: 0, en: 0, alias: [], untranslated: [] };
    const ks = new Set();
    for (const M of ['id', 'en']) {
      const ctx = await br.newContext(); const p = await ctx.newPage();
      p.on('pageerror', e => console.error(pg, M, 'page error:', e.message));
      await p.goto(BASE + (P.file || pg) + '.html?lang=' + M + (P.q || ''), { waitUntil: 'load' }); await p.waitForTimeout(400);
      const got = await p.evaluate(([src, lits, M]) => {
        const X = {}; for (const n in lits) X[n] = (0, eval)('(' + lits[n] + ')');
        const raw = (0, eval)('(' + src + ')')(M, X);
        // what bm-i18n.js does to an Indonesian utterance in English mode
        return raw.map(([t, ul, g, bmRaw]) => {
          let text = t, lang = ul;
          if (M === 'en' && ul === 'id' && typeof window.BM_T === 'function') { const tx = window.BM_T(t); if (tx !== t) { text = tx; lang = 'en'; } }
          return { text, lang, g, raw: !!bmRaw, src: t, ul };
        });
      }, [P.fn.toString(), lits, M]);
      await ctx.close();
      for (const x of got) {
        const t = speakable(x.text), k = keyOf(x.lang, t);
        if (!norm(t, x.lang)) continue;
        audit[pg].found++;
        if (M === 'en' && x.lang === 'id' && x.ul === 'id') { if (!audit[pg].untranslated.includes(t)) audit[pg].untranslated.push(t); }
        if (!x.raw && aliasKeys.has(trKey(t))) { if (!audit[pg].alias.includes(t)) audit[pg].alias.push(t); continue; }
        if (appKeys.has(k)) continue;
        ks.add(k);
        if (!items.has(k)) items.set(k, { id: idOf(x.lang, t), t, lang: x.lang, sec: 'lines', k: 'line',
          h: x.g, g: P.g + ' — ' + (x.lang === 'id' ? 'Indonesia' : 'English'), p: [] });
        const it = items.get(k); if (!it.p.includes(pg)) it.p.push(pg);
      }
    }
    audit[pg].id = [...ks].filter(k => k.startsWith('id|')).length;
    audit[pg].en = [...ks].filter(k => k.startsWith('en|')).length;
  }
  await br.close();
  // grouped by game, Indonesian then English inside each group (the listening page shows them in this order)
  const order = Object.values(PAGES).map(p => p.g);
  const all = [...items.values()].sort((a, b) => order.indexOf(a.g.split(' — ')[0]) - order.indexOf(b.g.split(' — ')[0])
    || (a.lang === b.lang ? 0 : a.lang === 'id' ? -1 : 1));
  const ids = new Set(all.map(x => x.id)); if (ids.size !== all.length) throw new Error('id clash');
  fs.writeFileSync(path.join(__dirname, 'clips-lines.json'), '[\n' + all.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  const chars = all.reduce((n, x) => n + x.t.length, 0);
  console.log(JSON.stringify(audit, null, 1));
  console.log(`clips-lines.json: ${all.length} clips (${all.filter(x => x.lang === 'id').length} ID + ${all.filter(x => x.lang === 'en').length} EN), ${chars} characters`);
})().catch(e => { console.error(e); process.exit(1); });
