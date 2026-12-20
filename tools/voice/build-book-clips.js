#!/usr/bin/env node
/* Build tools/voice/clips-books.json: every line Mo reads in the bookshelf picture books (www/rak/), in
   Indonesian and English, so the books can be read in the recorded voice. These clips are NOT part of the
   app: they live in www/bookvoice/<lang>/ on play.babymo.id and a grown-up downloads them per book
   ("Unduh suara cerita" on the book cover, or "Unduh semua" in Orang Tua → Suara cerita), see www/bm-bookvoice.js.

   Per book, exactly what bm-book.js narrate() sends to speechSynthesis for a shelf book:
     the title (cover), every page's text and question, and its "Giliranmu!" prompts (BMBook.turnLines).
   Lines that already have a built-in clip (tools/voice/clips-lines.json: the 15 bedtime books, the
   "Giliranmu!" phrases they share, tap names…) are left out: the app plays those from www/voice/.
   The 15 BEDTIME books have no pack: they are read in the recorded voice already.

   Needs Playwright and the site served locally:
     (cd www && python3 -m http.server 8815) &
     node tools/voice/build-book-clips.js [http://127.0.0.1:8815/]
   Then (in Google Cloud Shell) bash tools/voice/make-book-voices.sh id   (and later: … en)

   Ids are stable: bk-<first 8 hex of sha1("lang|normalised text")>, the same normalising as bm-voice.js. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { norm, speakable } = require('./voicekey.js');
const ROOT = path.resolve(__dirname, '..', '..');
const BASE = process.argv[2] || 'http://127.0.0.1:8815/';
const keyOf = (lang, t) => lang + '|' + norm(t, lang);
const idOf = (lang, t) => 'bk-' + crypto.createHash('sha1').update(keyOf(lang, t)).digest('hex').slice(0, 8);

(async () => {
  const have = new Set();
  for (const f of ['clips-lines.json', 'clips-app.json'])
    JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')).forEach(x => { if (x.lang !== 'ar') have.add(keyOf(x.lang, x.t)); });
  const br = await chromium.launch(), p = await br.newPage();
  p.on('pageerror', e => console.error('page error:', e.message));
  await p.goto(BASE + 'index.html?lang=id', { waitUntil: 'load' });
  await p.waitForFunction(() => window.BMBook && BMBook.turnLines && window.BMRak && BMRak.bedtime, null, { timeout: 20000 });
  const books = await p.evaluate(async () => {
    const sh = await (await fetch('rak/shelf.json')).json(), bed = new Set(BMRak.bedtime), out = [];
    const sp = t => String(t).replace(/(^\s*|[.!?…]\s+)(\p{Ll})/gu, (m, b, c) => b + c.toUpperCase());
    for (const s of sh.books) {
      if (bed.has(s.slug)) continue;
      const w = await (await fetch('rak/' + s.slug + '.json')).json(), lines = { id: [], en: [] };
      for (const M of ['id', 'en']) {
        const a = lines[M];
        if (w.title && w.title[M]) a.push([sp(w.title[M]), 'judul / title']);
        w.pages.forEach((pg, i) => {
          if (pg.t && pg.t[M]) a.push([sp(pg.t[M]), 'hal. ' + (i + 1)]);
          if (pg.q && pg.q[M]) a.push([pg.q[M], 'tanya / question, hal. ' + (i + 1)]);
        });
        BMBook.turnLines({ web: 1, tap: sh.tap, pages: [{ k: 'cover' }].concat(w.pages.map(q => ({ k: 'story', svg: q.svg, t: [q.t.id, q.t.en] }))) }, M)
          .forEach(t => a.push([t, 'giliranmu / your turn']));
      }
      out.push({ slug: s.slug, series: s.series || '', lines });
    }
    return out;
  });
  await br.close();
  const items = new Map(), per = {};
  for (const b of books) for (const M of ['id', 'en']) for (const [raw, h] of b.lines[M]) {
    const t = speakable(raw), k = keyOf(M, t);
    if (!norm(t, M) || have.has(k)) continue;
    if (!items.has(k)) items.set(k, { id: idOf(M, t), t, lang: M, sec: 'book', k: 'line', g: b.slug, h, b: [] });
    const it = items.get(k); if (!it.b.includes(b.slug)) it.b.push(b.slug);
    per[M + '/' + b.slug] = (per[M + '/' + b.slug] || 0) + 1;
  }
  const all = [...items.values()];
  if (new Set(all.map(x => x.id)).size !== all.length) throw new Error('id clash');
  fs.writeFileSync(path.join(__dirname, 'clips-books.json'), '[\n' + all.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  for (const M of ['id', 'en']) {
    const s = all.filter(x => x.lang === M);
    console.log(`${M}: ${s.length} clips, ${s.reduce((n, x) => n + x.t.length, 0)} characters, ${books.length} books`);
  }
})().catch(e => { console.error(e); process.exit(1); });
