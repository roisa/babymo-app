#!/usr/bin/env python3
"""Measure where each figure really is inside its square pose picture (www/rak/img/*.webp, not backgrounds).
Writes www/rak/pose-box.json: {"<file>": [left, top, right, bottom]} as fractions of the picture.
The reader uses it to know where heads are (a kneeling or hugging pose has a lot of empty space above it).
Run by build-rak.sh; run it by hand after adding pictures:  python3 tools/rak/pose-box.py"""
import json, os, glob
from PIL import Image
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "www", "rak")
out = {}
for f in sorted(glob.glob(os.path.join(here, "img", "*.webp"))):
    n = os.path.basename(f)
    if n.startswith("story-bg"): continue
    im = Image.open(f)
    if im.mode != "RGBA": continue
    a = im.split()[3].point(lambda v: 255 if v > 40 else 0)
    b = a.getbbox()
    if not b: continue
    w, h = im.size
    out[n] = [round(b[0] / w, 3), round(b[1] / h, 3), round(b[2] / w, 3), round(b[3] / h, 3)]
json.dump(out, open(os.path.join(here, "pose-box.json"), "w"), separators=(",", ":"))
print("pose-box.json:", len(out), "pictures")
