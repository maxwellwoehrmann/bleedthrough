# Safari, look and behaviour: what is left (branch sw-speed, last commit 3d7e36c, nothing uncommitted, no stash)

All paths below are in /tmp/claude-0/s/605032304377/scratchpad/sw/out-speed unless they begin with src, css or docs.

## Not checked yet
1. **A paper that is open while the phone is turned.** In the turning day the desk is one flat black picture right after a turn: play-turn/004 and 005 (WebKit), play-turn-cr/005 (Chrome too, 004 is painted there). Probably only the tool: `--fast` leaves out what is painted while nobody looks, and a table at rest is not painted again (src/gfx/paper.js, `table`, `T.paint`). For the desk this is settled: with real painting in WebKit, sideways to upright, it is there 50 ms after the turn and at rest (tn-wk/desk-0 to -2). The nine other papers and the way back have not been seen: `../slot ./batch5.sh` does them, it was ended for the pause.
2. **The larger-by-zoom change (786f9ae) has not been looked at** in 1920x1000, 1280x800 and 896x350 --notch. Seen: 1440x820 and 844x390 (w2), 896x414 with a notch (play-turn). Also not looked at: a knickknack that flies between the two places of the tape (src/ui/card.js ~229, `places`), papers that are photographed and thrown (src/ui/rooms.js ~81, `photograph`), the left thumb. `Object.defineProperty(Navigator.prototype,'vendor',...)`, `--plain` in places.mjs, shows the old way for comparing. To take it back: remove the `zoomed` toggle in src/gfx/stage.js, everything else then behaves as before.
3. **"Fully soaked" in the glossary (cca7200, src/ui/found.js 26 and 35):** before in z1.png (447 wide, WebKit). The picture after the change has not been taken.
4. **WebKit against Chrome side by side:** only title, settings, bag, desk at 1440x820, before the zoom change (cmp1.jpg: 0 to 2.6 %, only edges of letters and line breaks). The Chrome half of the rest (c2) never got a place. `./run.sh cr c2 844x390,1440x820 bring,pause,...`, then `python3 cmp.py w2 c2 cmp2.jpg`. The upright pictures in w2 are 447 wide, not 414: use WK_FRAME=1.
5. **Turning in the middle of a film and of the map** by hand-picked moments (turn-wk) never ran. The turning day went through them without a complaint.
6. **tests/words.js** did not finish inside the time I gave it. lost, page, wide and films are fine.

## Not provable here, only on a phone
- Page pushed up after a turn or the keyboard (575247f, src/gfx/stage.js `check`), sticky light name in the yearbook (915d117, src/ui/school.js 246).
- Whether letters across are now sharp on a real Mac or iPhone: in WebKitGTK they are (soft2.png: before, after, Chrome).

## For whoever merges
- The helper `safari` changes the same export line and neighbours in src/ui/skin.js (`off, pace`), and src/ui/sheets.js, src/ui/rooms.js, src/gfx/paper.js. Both sides are needed.

## Tools
`wk` / `cr` CMD: the same tool in WebKit / Chromium. prove.mjs taps and drags, icons.mjs counts empty pictures per frame, behave.mjs late fonts, refused storage, away and back, copying.
