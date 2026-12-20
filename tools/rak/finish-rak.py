"""Copies the exported books into www/rak/ and shrinks the images they use
(poses to 480 px webp with alpha, backgrounds to 1280 px). Called by build-rak.sh."""
import os, shutil, sys
from PIL import Image
stage, pub, out = sys.argv[1:4]
img = os.path.join(out, "img")
for d in (out,):
    if os.path.isdir(d):
        for f in os.listdir(d):
            if f.endswith(".json"): os.remove(os.path.join(d, f))
os.makedirs(img, exist_ok=True)
want = set()
for line in open(os.path.join(stage, "_images.txt")).read().split("\n"):
    if not line.strip(): continue
    src, dst = line.split(" ")
    name = os.path.basename(dst); want.add(name)
    path = os.path.join(img, name)
    if os.path.exists(path) and os.path.getmtime(path) >= os.path.getmtime(pub + src): continue
    im = Image.open(pub + src)
    if "story-bg" in src: im = im.convert("RGB"); im.thumbnail((1280, 1280)); q = 72
    else: im = im.convert("RGBA"); im.thumbnail((480, 480)); q = 80
    im.save(path, "WEBP", quality=q, method=5)
for f in os.listdir(img):
    if f not in want: os.remove(os.path.join(img, f))
import json
shelf = json.load(open(os.path.join(stage, "shelf.json"), encoding="utf-8"))
for b in shelf["books"]:
    bk = json.load(open(os.path.join(stage, b["slug"] + ".json"), encoding="utf-8"))
    b["thumb"] = bk.pop("thumb", "")  # cover thumbnails live in shelf.json; the book file loads on open
    b.pop("pose", None)
    json.dump(bk, open(os.path.join(out, b["slug"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(shelf, open(os.path.join(out, "shelf.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
shutil.copy(os.path.join(stage, "story-art.css"), os.path.join(out, "story-art.css"))
print(len(want), "images,", len([f for f in os.listdir(out) if f.endswith(".json")]) - 1, "books ->", out)
