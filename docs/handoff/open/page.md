# page: what is left (paused 29 Dec, 08:45 UTC)

Commits on sw-page: a11c7d5, 0390072, and the last one (head and panel in hud.js). wide, films, feats: nothing red.

Done on December 30: the long yellow sum stays on the glass from its first moment (375x629, 896x350, 1440x820). And in go.js the place of the page reaches 9 to 15 units under their window across: what is dark or lit now goes by the edge of the paper, before that a brownish strip stood between them after every blow.

## Committed, but not seen everywhere
2. src/ui/hud.js, counter(), `const pop`: the limit by height was seen with enormous numbers at 1440x820 only; at 896x350 with small ones, at 375x629 not since this last change (it can only make the hop smaller). At 1440x820 a big number still touches the word INK / PRESS while it hops (z13.png), and 3,924 / 7,848 touch PRESS at rest (z14.png). Repair: a smaller z1 in the low boxes, or the number further down.
3. src/ui/hud.js, purseAt(): the candy for a left thumb on a computer was seen with Chip at 1440x820 only. Look at 1280x800, 1920x1000 and a few other people (`node s11.mjs 1280x800 left`).

## Seen, not repaired (room or taste)
4. 896x350, 7x7: signs at the upper edge of the page (abacus, music bars, HOLD candy, Kyle's rules) are about 9 px high and cover some 15 % of row one.
5. 896x350: over the top row the raven and the flask are mostly above the screen; "bonk" and "+n" lie over the heart for a moment.
6. "TOO DIZZY TO WRITE!" covers NEXT TURN for about 1.3 s when both come together, upright (hand-375x629-left.jpg, last picture).
7. 1440x820: after a blow the yellow of the burst is seen round the darkened page (go-1440x820-huge.jpg 016, 022).

## Not looked at
- bub-896x350-notes.jpg and bub-1440x820-notes.jpg (filmed; only the first note of each was looked at), hand-375x629-pair.jpg, bub-896x350-hurt22/hurt1.jpg, int-896x350-win0.8/2.4/3.2.jpg.
- Map, bag, foe sheet and knickknack open while the phone is turned: the pictures int-414x794-open-* are old and all show the Hall pass (fault of the script, since repaired). Again: `node s9.mjs 414x794 896x414 260 open`.
- Longest bubbles at 896x350 and 1440x820 (`s10.mjs view w say gym,gym:1,...`, list in bI.sh). At 375x629 seen, small pictures only: inside the screen.
- Shows at 1440x820, and inkblot, stringLights, glowStick anywhere (bJ.sh). Grade F only at 375x629, grade S only at 896x350.
- Real fights with the Maestro, Eddie, the corruption, and brick, twins, gwen, grout, kyle, nibbles, percy, moe (`s3.mjs`).
- 1920x1000, 1280x800, 844x390, 390x664 as good as not at all. Safari itself: not at all, everything here is Chromium.

Scripts: rig.mjs is the base; s4 GO!, s6 shows, s9 turning, s10 bubbles and notes, s11 taps, left thumb, keys. Always through `../slot`.
