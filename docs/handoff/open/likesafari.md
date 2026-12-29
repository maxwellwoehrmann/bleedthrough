# What is left of `likesafari` (branch sw-likesafari, 4 commits: 91b7948, 704b219, cf5cfc6, dbcaae7; tree clean, nothing stashed)
Sources: "WK" = WebKit release branches 613 (15.4) .. 626 (27.3) and main, copies in out-likesafari/ext/<branch>; "BCD" = MDN browser-compat-data 8.1.14 in ext/bcd. bugs.webkit.org was blocked here.
Nothing of this was seen on a real iPhone or Mac.

## To look at first
1. **Report card after a defeat, computer 1440x820: the photo at the top right is a blank white sheet** (out-likesafari/d4/031 and 032, crop rep.png). Taken with `--fast` AND the imitation (--mac --v 26 --mended), so it may be neither Safari nor the game: `--fast` leaves live canvases unpainted. The run without both (d5) was stopped by the pause.
   Next: `../slot timeout 170 node tools/play.mjs --lose --mute --view 1440x820 --minutes 2.4 --seed 33 --out DIR`. Photo there: nothing to do. No photo: src/ui/school.js:70 `photo()` / `UI.el.snap`.
2. **18.4 to 27.3 with the repair was never filmed.** batch6.sh (melt as 18.6, without and with help) never got a slot. The cut itself is checked without a browser (unit.js: 306883 random calls, 0 bad), and by film only as 15.4.
   Next: `../slot ../out-likesafari/batch6.sh`, then `python3 melt3.py OUT.png plain v18 m18`.
3. **tests/all.sh ran (30 files, all fine) before the last change in src/cine/endings.js:288**; after it only films, saving, lost. Run it once more.

## Places known and left alone
- **Turned pictures that are full to their edge** have stairs of one device pixel on iPhone/iPad, all versions incl. main (WK GraphicsContextCG.cpp, drawNativeImage, `PLATFORM(IOS_FAMILY)`: no antialiasing, target rounded to device pixels). src/cine/map.js:916, 917, 925, 931 (the map note unfolds, about a second); src/gfx/go.js:58 (sheets of GO!); src/gfx/paper.js:296 (a bent sheet, mostly inner joints). Seen only imitated; hidden or off the glass in geography.js:752/758 and gym.js:646.
  Repair if it bothers somebody: an empty pixel round the picture, or a stroke of the paper's edge as a path on top.
- **src/gfx/stickers.js:216**, `destination-in` with a picture at a fraction of a pixel: up to 0.8 px beside its place, all versions to 27.3 (WK CanvasRenderingContext2DBase, fullCanvasCompositedDrawImage). Judged invisible. Repair: whole device pixels for x and y.
- **src/subjects/math.js:971** (his calculator): reported once as full to its edge at 79 %, not explained; could be the tool remembering a recycled canvas.
- **F.sprite().draw, src/gfx/figure.js:559**: up to half a device pixel of jitter against what is painted live, iPhone/iPad, all versions. Idea: `g.translate(x, y); drawImage(cv, 0, 0, w, h); g.translate(-x, -y)`, because the translation is not rounded. Not tried.
- **src/cine/cine.js:165 (hinge) and src/gfx/board.js:507 (globe)** ask for up to 1 px beyond their picture. 15.x left the strip out, 18.4+ stretched it; now cut by `level()` in src/core/util.js, not at the place itself.

## Not looked at
- Mac with `--mac` only one lost day at 1440x820; dpr 3; memory of all canvases together (15.x and 16.x: a quarter of the RAM, WK).
- Red of the canvas against red of the page (colour space): only suspected to be fine, not checked.
- Late fonts (src/ui/hud.js:70): `loadingdone` never fires in Safari (BCD, webkit.org/b/304091). Repaired from reading, never reproduced.
- Below 15.4: not tested. No syntax newer than that was found by searching. `inert` (src/ui/sheets.js:57, 77) is there from 15.5 only, so in 15.4 a sheet underneath could still take a tap.

## Tools
`tools/like-safari.mjs` (committed, usage in its head). In this folder: probe3.mjs (heights of 'middle' in WebKitGTK before/after: probe3.txt), still.mjs, hard.mjs, crew.mjs, unit.js, cmp.py, melt3.png (Chrome | 15.4 before | 15.4 after). The NaN in gym.js:778 comes from tools/scene-preview.html only (no x0), not from the game.
