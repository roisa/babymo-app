#!/usr/bin/env python3
"""Make the bookshelf story-voice clips (tools/voice/clips-books.json, built by build-book-clips.js) with Google
text-to-speech, the same voice as the rest of the app (Chirp3-HD-Algenib), and write the download packs.

These clips are an optional download (www/bm-bookvoice.js): they are served from play.babymo.id/bookvoice/ and never
go into the app bundle or the offline cache list.

  www/bookvoice/<lang>/<id>.mp3     one clip per line (shared by every book that says the same line)
  www/bookvoice/<lang>/<slug>.json  a book's pack: {"v": tag, "c": {"<text>": "<id>.mp3", …}}  (only complete books)
  www/bookvoice/index.json          {"v": 1, "id": {slug: [clips, bytes]}, "en": {…}}  what the app offers to download

Usage (Google Cloud Shell, signed in; usually through make-book-voices.sh):
  python3 tools/voice/gen-books.py --lang id --test          # one clip, prints what came back
  python3 tools/voice/gen-books.py --lang id --batches       # how many batches there are
  python3 tools/voice/gen-books.py --lang id --batch 3       # make the missing clips of batch 3 (books in shelf order)
  python3 tools/voice/gen-books.py --lang id                 # every missing clip
  python3 tools/voice/gen-books.py --pack                    # rewrite the packs + index from the clips on disk
  python3 tools/voice/gen-books.py --lang id --dry-run       # what would be made (no API calls)
Speech-to-text check: only every Nth new clip (--check-every, default 40; 0 = none), to stay inside the free
speech-to-text minutes. Results go to tools/voice/check-books.json.
Resumable: clips already on disk are kept, so re-running carries on where it stopped.
"""
import argparse, json, os, sys, threading, time
from concurrent.futures import ThreadPoolExecutor, as_completed

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen  # noqa: E402  (synth, transcribe, heard_ok, family, tag, DEFAULT_VOICE)

ROOT = gen.ROOT
DATA = os.path.join(HERE, "clips-books.json")
OUT = os.path.join(ROOT, "www", "bookvoice")
SHELF = os.path.join(ROOT, "www", "rak", "shelf.json")
REPORT = os.path.join(HERE, "check-books.json")
BATCH = 15          # books per batch (one commit + push per batch)


def items():
    return json.load(open(DATA, encoding="utf-8"))


def book_order(its):
    """books in shelf order (series together), only those that have clips"""
    have = {s for x in its for s in x["b"]}
    return [b["slug"] for b in json.load(open(SHELF, encoding="utf-8"))["books"] if b["slug"] in have]


def fpath(x):
    return os.path.join(OUT, x["lang"], x["id"] + ".mp3")


def made(x):
    p = fpath(x)
    return os.path.exists(p) and os.path.getsize(p) > 500


def write_packs(its, voice):
    order = book_order(its)
    index = {"v": 1, "voice": voice}
    for lang in ("id", "en"):
        index[lang] = {}
        d = os.path.join(OUT, lang)
        for slug in order:
            sel = [x for x in its if x["lang"] == lang and slug in x["b"]]
            if not sel or not all(made(x) for x in sel):
                p = os.path.join(d, slug + ".json")
                if os.path.exists(p): os.remove(p)
                continue
            os.makedirs(d, exist_ok=True)
            json.dump({"v": gen.tag(voice), "c": {x["t"]: x["id"] + ".mp3" for x in sel}},
                      open(os.path.join(d, slug + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
            index[lang][slug] = [len(sel), sum(os.path.getsize(fpath(x)) for x in sel)]
    os.makedirs(OUT, exist_ok=True)
    json.dump(index, open(os.path.join(OUT, "index.json"), "w", encoding="utf-8"), separators=(",", ":"))
    for lang in ("id", "en"):
        n = len(index[lang]); mb = sum(v[1] for v in index[lang].values()) / 1e6
        print(f"packs {lang}: {n}/{len(order)} books complete, {mb:.1f} MB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["id", "en"])
    ap.add_argument("--batch", type=int, help="1-based batch number (books in shelf order, %d per batch)" % BATCH)
    ap.add_argument("--batches", action="store_true", help="print the number of batches")
    ap.add_argument("--test", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--pack", action="store_true", help="only rewrite the packs and index")
    ap.add_argument("--check-every", type=int, default=int(os.environ.get("CHECK_EVERY", "40")))
    ap.add_argument("--voice", default=gen.DEFAULT_VOICE)
    ap.add_argument("--workers", type=int, default=int(os.environ.get("WORKERS", "4")))
    a = ap.parse_args()
    its = items()
    order = book_order(its)
    nb = (len(order) + BATCH - 1) // BATCH
    if a.batches:
        print(nb); return
    if a.pack:
        write_packs(its, a.voice); return
    if not a.lang:
        raise SystemExit("--lang id or --lang en")
    voice = gen.family(a.voice, a.lang)
    if a.test:
        mp3 = gen.synth("Selamat pagi!" if a.lang == "id" else "Good morning!", "line", voice, a.lang)
        print(f"OK — {voice}: got {len(mp3)} bytes of audio"); return
    books = order if not a.batch else order[(a.batch - 1) * BATCH: a.batch * BATCH]
    bs = set(books)
    todo = [x for x in its if x["lang"] == a.lang and bs & set(x["b"]) and not made(x)]
    chars = sum(len(x["t"]) for x in todo)
    tag = f"batch {a.batch}/{nb}" if a.batch else "all books"
    print(f"▶ {a.lang} {tag}: {len(books)} books, {len(todo)} clips to make ({chars} characters)", flush=True)
    if a.dry_run:
        for x in todo[:40]: print("   +", x["id"], x["t"][:80])
        return
    os.makedirs(os.path.join(OUT, a.lang), exist_ok=True)
    report, lock, done = [], threading.Lock(), [0]
    every = a.check_every

    def one(i, x):
        mp3 = gen.synth(x["t"], "line", voice, a.lang)
        tmp = fpath(x) + ".part"
        open(tmp, "wb").write(mp3); os.replace(tmp, fpath(x))
        r = None
        if every and i % every == 0:
            alts = gen.transcribe(mp3, a.lang)
            r = {"text": x["t"], "lang": a.lang, "book": x["g"], "heard": alts, "ok": gen.heard_ok(x["t"], alts, a.lang), "file": "www/bookvoice/%s/%s.mp3" % (a.lang, x["id"])}
        with lock:
            done[0] += 1
            if r: report.append(r)
            if done[0] % 25 == 0 or done[0] == len(todo):
                print(f"   {done[0]}/{len(todo)} clips", flush=True)

    t0 = time.time()
    with ThreadPoolExecutor(max_workers=max(1, a.workers)) as ex:
        fs = [ex.submit(one, i, x) for i, x in enumerate(todo, 1)]
        for f in as_completed(fs):
            f.result()   # a fatal API error stops the run (the clips made so far are kept)
    print(f"made {len(todo)} clips in {int(time.time() - t0)} s")
    if report:
        try:
            prev = [r for r in json.load(open(REPORT, encoding="utf-8")) if r["file"] not in {x["file"] for x in report}]
        except Exception:
            prev = []
        json.dump(prev + report, open(REPORT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        bad = [r for r in report if not r["ok"]]
        for r in bad: print(f"   CHECK {r['book']}: {r['text'][:70]}  heard={r['heard'][:1]}")
        print(f"speech check (sample): {len(report) - len(bad)} OK, {len(bad)} to listen to")
    write_packs(its, a.voice)


if __name__ == "__main__":
    main()
