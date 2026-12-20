# Baby Mo — working notes for Claude

## Baby Mo art rules (from the owner, 12 Nov 2026)
1. **Render 1 first.** For screenshots, App Store banners, header art and anything new, use the
   original real-render series `www/baby-mo-poses/` (render 1) at the highest quality available
   (prefer the 800×800 `.png` over the 480 `.webp` for marketing images).
2. **Render 2 = upper body only.** The `www/baby-mo-render2/` poses have slightly different
   proportions (bigger head, different height), so when render 2 is used, show only the upper body
   (crop at the waist, or tuck the lower half behind a card/scenery) so Mo looks consistent next to
   render 1 and the family.
3. **Render 3 = motion-graphics set, marketing only.** `art/baby-mo-render3/` (60 poses, ChatGPT-made
   from render-1 references, 21 Nov 2026): talking mouths, blinks, walk, turnaround, tablet/phone/watch
   with magenta screens, daily routine, hooks, endings. Use it for animated marketing (TikTok, Reels,
   Promo Studio) as a set — don't mix render 3 and render 1 Mo in the same frame. Not for in-app art,
   App Store screenshots or banners (render 1 stays first there). Lives outside `www/`, so it never ships.
4. **Dreamtime frames = `www/mo-dream/`.** 30 in-app poses made with ChatGPT from render-1 references
   (22 Nov 2026; sheets in `art/mo-dream-sheets/`): brushing teeth (tools, brushing loops, rinse), the
   pajama states (day → top / trousers → full → nightcap → teddy), du'a and bed. The bed and sleep
   screen use the 23 Nov `mo-dream-night-{wave,yawn,sleep}` frames (sheet `6-bedtime.jpg`, upper body,
   the quilt covers the rest); the old `bed-*` frames were removed.
   **24 Nov 2026 (v5):** the owner's transparent sheets (`art/mo-dream-sheets/v5/`) replaced every frame
   except the brushing loop: files are now `mo-dream/mo5-<name>.webp` (tools, rinse, pj, dua, night);
   the brushing loop is `mo5-brush-*` (the 22 Nov frames re-scaled and re-centred so face width, eye line and shoulders match the v5 set); replace them when a new brushing sheet arrives. Those PNGs carry a faint glow haze in the
   alpha — cut them with `tools/cut-mo-dream-v5.py`, never use them raw on a dark screen. Each set shares one
   stance and position so swapping frames reads as motion. Use them only in Dreamtime; elsewhere
   render 1 stays first.
5. **No old "good words" (Kata Baik) poses.** The old blurry Kata Baik Mo cutouts were removed
   (`baby-mo-dua-smile`, `babymo-companion/mo-assets/*`). Don't bring them back.

## Other standing rules
- Home screen stays uncluttered (owner, 20 Dec 2026): no Mo's Room banner or other extra cards on the hub. Mo's Room and Cerita Mo open from the star jar (tap the star counter → sheet → Cerita Mo / Kamar Mo); a tiny house badge on the star counter shows when there are stars to spend, an orange book badge when a story ending is ready. Mo Ingat (review) is a Misi Hari Ini mission (`mo-ingat`, takes the learn slot every other day when something is due), not a card. New features find a home behind an existing control, not as a new home-screen card.
- Child profiles (`www/bm-profiles.js`, 20 Dec 2026): up to 4 children; every `bm_*`/`bm-*`/`babymo_*`/`mo_*`/`bmo2*` localStorage key is per child (swapped on switch) EXCEPT the shared ones in its `GLOBAL` regex (language, theme, sound, prayer/city, play-time guard, purchase). A new setting that every child should share must be added to `GLOBAL`. Age is optional (`2-3`/`4-5`/`6-8`) and only picks a starting level; games step up on their own (Dua Journey, Susun Huruf, Memory Match).
- Buku Cerita Mo (`www/bm-book.js`, 20 Dec 2026): the Cerita Mo chapters as full-screen picture books (cover → pages → "help Mo" game → ending sticker + parent card). Art lives in `www/book/` (backgrounds from babymo-web `story-bg`, figures cropped to their outline so heights line up: Mo 27% of the page, Umi/Abi 45%). Each book has one choice, one "Giliranmu!" line, a hidden star per page and the child's name (shown, never spoken). New book lines are spoken by Mo: they reach the voice builder through `BMBook.lines()`. All 7 chapters are books: chapter 1 lives in `bm-book.js`, chapters 2–7 in `www/bm-book-data.js` (`window.BM_BOOKS`, same page format). Pages can add drawn `props` (flower beds, net, ball, bowl, letter cards, game icons) and `night:1` for a dark sky; du'as longer than 60 characters get a smaller Arabic size.
- Buku Cerita bookshelf (`www/bm-rak.js`, 20 Dec 2026): the home icon "Buku Cerita" (Huruf & Kata group) opens a shelf of all babymo.id picture books by series, plus the Cerita Mo chapter card. Books are exported, not hand-copied: `bash tools/rak/build-rak.sh` runs babymo-web `scripts/export-app-books.tsx` (pages pre-rendered to SVG by StoryArt) and writes `www/rak/` (shelf.json with cover thumbnails, one `<slug>.json` per book, `story-art.css`, images shrunk to `rak/img/*.webp`). Re-run it after web books change. Books open in the same reader (`BMBook.openWeb`); finishing a book gives +1 star once a day. Book JSON and images are cached on first read, not in SHELL. Dreamtime's "Cerita malam ini" opens one of the 15 calm `BEDTIME` books in `bm-rak.js` (a new one each night, `BMRak.tonight()`, night look via `.bk.dk`); its old short text stories are only the offline fallback. The same books show as a "Cerita Sebelum Tidur" row at the top of the shelf after 17:00. Web-book text is not in the voice builder (thousands of lines), so it is read with the device voice. Reader (20 Dec 2026, from iPad testing): the voice starts OFF in every book (Listen / play / speaker turn it on); pages never turn by themselves unless the cover switch "Balik halaman otomatis" (`bm_book_auto`) is on; "Baca bersama" stays silent; a pause/play button and a "Mo membaca" sound bar (replaces the dots while Mo talks) show reading state. The shelf has a search bar (titles in both languages + series names, with a small synonym list in `bm-rak.js`). Front page order: "Pilihan Mo hari ini" carousel (3 picks a day, unread + age-fit first, one per series) → series chips (tap = that series as a grid, incl. "Cerita Lainnya" for the 43 books with no series) → Cerita Mo card → reading progress → shelves (books stand on a wooden plank; each series tinted in its colour; every 4th row has big covers; a shuffled "Belum pernah kamu baca" row after the second series). Reader batch A (20 Dec 2026): page counter "5 / 18" with a bar instead of dots; shelf books show their `hook` on the cover ("Sebelum membaca, tanya si kecil") and always end with a grown-up card (book tips if any + `takeaway` as "Pesan cerita" + talk prompts); shelf books keep their page across days (cover "Lanjutkan · halaman N", shelf row "Lanjutkan membaca", `BMBook.inProgress()`); `WEBDUA` in bm-book.js maps the 9 shelf pages whose du'a matches Doa Harian word-for-word to its exact Arabic + `doa-voice/d-<id>.mp3` (add only exact matches); end pages say "+1 star for finishing" and treat hidden stars as a bonus; stars are moved off the text card after layout.
- Mo talks (`www/bm-guide.js`): every game's start screen has one spoken line (its `LINES` table) and elements with `data-say` are read aloud. New spoken lines go into `tools/voice/build-lines-clips.js`; the owner records them with `tools/voice/make-mo-talks.sh` in Cloud Shell.
- Never depict Allah, prophets or angels. Arabic text must stay exact.
- Every user-facing string in Indonesian and English; dark mode must work.
- Kids Category: no third-party data; parental gate on external links and sharing.
- Twins: Baby Mo and Ais are the same height; Kak Adam a little taller; Abi/Umi adult height.
- Replaced art gets a new filename (or `?v=` bump) so phones refetch; bump `babymo-games-vNNN` in
  `www/sw.js` and add new assets to its SHELL list when shipping.
