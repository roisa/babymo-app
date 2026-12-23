# Cerita Mo outdoor backgrounds (23 Dec 2026)

`www/book/bg/{garden,yard,pets,farm}-v1.webp` are rendered from the games' own vector scenes, so they stay sharp:
garden + yard = Kebun Ais `.hm-scene` (yard: no beds, warm late-afternoon sky), pets = Sahabat Hewan `.hm-scene`
(Mimi's house), farm = the same scene with the farm game's barn and FarmKit animals.

With the local server on :8815 (run from `www/`), and S set to a work folder that contains `bgx/`:
1. `S=$S node tools/book-bg/ext.js` copies the scene SVGs and the page CSS into `$S/bgx/`.
2. `S=$S node tools/book-bg/compose2.js` writes `$S/bgx/c-<name>.svg`.
3. For each name: `node tools/book-bg/rend.js c-<name>.svg babymo-<game>.css 800 400 r-<name>.png 5` (4000×2000),
   then save the PNG as webp at quality 86 and give it a new version number.

## Indoor rooms (v3, 23 Dec 2026)
`www/book/bg/{bedroom,living,playroom,mosque,bathroom,kitchen}-v3.webp` = the v2 pictures upscaled 2× with
Real-ESRGAN (`RealESRGAN_x4plus_anime_6B.pth` from the xinntao/Real-ESRGAN GitHub release, `pip install torch`):
`python3 tools/book-bg/upscale.py RealESRGAN_x4plus_anime_6B.pth 6 in.png out.png 2`, then webp quality 86.
The mosque's two Arabic pieces (the "لا إله إلا الله" sign and the "الله" medallion) are pasted back from a plain
Lanczos enlargement of the original, because the upscaler invents strokes in Arabic letters. Do the same for any
picture with Arabic writing.
