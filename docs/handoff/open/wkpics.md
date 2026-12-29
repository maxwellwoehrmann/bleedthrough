# wkpics: what is left (paused on the owner's wish)
All pictures below lie in /tmp/claude-0/s/605032304377/scratchpad/sw/out-wkpics

## Half done, in the stash
`git stash list`: "wkpics: GO! on 896x350, no light beside and above the buttons (not seen in a browser yet)". The stash is shared by all worktrees: take it by its name, not by its number. Branch sw-wkpics.
- Place: src/gfx/go.js, `around`, `page`, end of `paintGo`, `paint` of the film `down`.
- Wrong: on a phone on its side, while the light stands behind them and the buttons are back, a yellow line 1 to 2 px wide runs between the page and the buttons, and in the first picture of "ROUND 2" (film `down`, u < 0.12) a yellow bar flashes behind the map and menu signs. Picture: c50.jpg (left the line, right the bar), whole pictures live/13-chain896/pic/00049.jpg to 00057.jpg. The cause is in our code, so other browsers should show it too; looked at in WebKit only.
- Repair in the stash: `around` gets `shut`; when the buttons are there it stops at the edge of the page. It parses, and nothing more is known.
- To prove: `cd wkpics; ../slot node ../out-wkpics/live.mjs p896 "0.4 go 6 shot:end" --view 896x350 --boss --subject music --period 3 --page XXX.O/.O.X./X.X.O/..O../O...X --soak 12001/00010/10000/00000/00001 --links 5 --hp 9000 --dpr 1 --scale 1; python3 ../out-wkpics/look.py ../out-wkpics/live/p896 1 1`, the same with `eval:void(BT.Stage.lefty=true)` as the first word, then tests/films.js and tests/wide.js.

## Not looked at
- Still pictures WebKit against Chromium (still.mjs, 414x794 dpr 2): done myth art astronomy biology brick chemistry computers corruption gym history kyle literature lunch math music. NOT done: basement drama eddie geography grout gwen moe nibbles percy physics principal timmy twins. No other size done.
- First start with letters and pictures that come late: first.mjs is written and has never run (`--slow "assets/fonts=3000"`, and 7000, which is past the 4 s that src/game.js waits).
- The app away for a while: a new tab in the MiniBrowser did not hide the game (document.hidden stayed false), so this is not tested at all.
- The map in the middle of a fight, HOLD, special marks and GO! at 414 (11-marks414 was cut off by its time limit and not evaluated), a KO on its side and on a computer, dpr 2 of all moving recordings but the first (l1).
- The recordings use a clock of their own (30 pictures a second of the game, one per picture of WebKit): they show order and flicker, not speed.
- Real Safari paints with CoreGraphics. Nothing here proves a clean picture on an iPhone.

## Seen, not the game's fault
- White bands for a few pictures while the window changes its size (18-resize, 17-turn 66): in regions WebKitGTK had not painted yet. I take it for the MiniBrowser, not proven.
- Letters sit about a pixel further along or lower than in Chromium: `likesafari` had that one (../wk/SAFARI-FACTS.txt, point 1).

## Tools
../wk/wk.mjs opens WebKit at any size; live.mjs records what stood on the glass; look.py finds what flickers; still.mjs compares; strip.py makes strips. Until 08:16 wk.mjs left its browser running after an error or a time limit; repaired. All of mine are ended, and the one that belonged to the helper `safari` is gone as well.
