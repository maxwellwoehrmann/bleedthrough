# safari: what is left

Copy: sw/safari, branch sw-safari. Commits: c6057ee (tools/webkit.mjs), 79bb185 (repairs + play.mjs --leaks says the peak), 511e2eb (docs). Nothing half done, nothing stashed by me (stash@{0} "graphics reset" belongs to somebody else).
Scripts are in this folder; everything through `slot`, times through `quiet`.

## First: check what is committed
1. **Tests after the last change.** bring day kits lost map voice words page marks trophies were fine BEFORE `K.off` was split into `K.over` + `K.off` (src/ui/skin.js ~19-32) and `sell` in src/ui/card.js ~258 began to use `K.over`. The run after that never got its turn (timed out in the queue). Do: `slot tests/all.sh`.
2. **Paper table in WebKit after the repair** (src/gfx/paper.js, `table`: `eye` and `frame`). Before: EMPTY in its first picture in WebKit and in Chrome. After: painted, seen in Chrome only. Do: `slot node out-safari/table.mjs <copy> webkit`. The other half (another size noticed in `frame()`) could not be made to fail before either: 0 of 20.
3. **Not looked at after the change:** Eddie's stall at any size (both runs were too slow, no picture), an event upright, a synergy upright to its end, selling in the bag. Looked at and right: look/sheet-1440x820.jpg (bag, question, synergy, event), look/event-896x350/event.png, look/sheet-phone.jpg (question; the bag and the synergy there were taken too early, on a machine with load 60, and are not finished). Do: `out-safari/looks.sh`.

## Times
4. **No "after" table.** before/*.txt is the table before (07:24-07:28, through `quiet`; load not looked at then). No repair was meant to make anything faster and none is claimed to. Do: `three.sh 2` (phone), `three.sh 3` (computer): before, after, before, after in one `quiet` of under 60 s, only if the machine is 90 % idle, two minutes between them. All times in look/*.txt and rise/leave runs of 07:34-08:16 are worthless.
5. **896x350 has no times at all.**

## Speed, not touched
6. **The school map standing still** is the most expensive place: 34 ms of script a frame on the phone size, 56 on the computer (software WebKit, before/class-*.txt, "map"). Src: `Him.paint` in src/cine/map.js ~309, called by `Him.next`. It paints him into `mask` and `day`, and `watch()` wraps moveTo and fill to measure how far he moves. On a fast device it is only every fourth picture (15 a second). Idea: measure in every second painting only, or paint `day` only when `sun`/`lit` moved. Compare pixels with a held clock.

## Faults one can see, by the five points
7. **Memory** (all canvases together, peak): 414x794 83 / 99 / 44 MB (day / boss / basement), 896x350 47 / 86 / 51, 1920x1000 204 (Eddie, day), 1440x820 126 (basement); WebKit tour: phone up to 107, computer up to 199 (report card). WebKit had a limit until about Safari 17: a quarter of the memory on iOS (224-384 MB on phones), over 2 GB on a Mac; since then only the whole process counts. So no danger found. NOT measured: 1920x1000 boss and basement, 1440x820 day and boss. Do: the rest of mem.sh. Pictures of UI sheets (`K.dpr`, src/ui/skin.js `attach`) are not held down by `MAX_AREA` the way the stage is: up to 28 MB each at 1920x1000. A bound there would be the first thing to do if memory ever is the trouble; it changes how sharp paper looks, so it needs a decision.
8. **Sheets that OPEN** can still skip their middle after one long picture (rise.mjs: 205 px below, then in place). Seen only in software WebKit, where such movements run in the page's own thread; in Safari they run in the compositor, so probably not there. Left alone: setting their clock back while Safari already moves them would make a jump.
9. **Sound of an event** (src/ui/rooms.js ~229, `N.forEach(... setTimeout`) goes by the wall clock, the picture now by `K.pace`. After a long picture the sound can come up to that much too early. Repair: start the sounds from the picture's own `q.p`.
10. **Canvas and page moving together**: only read, nothing found. The one place to look at on a device is `glass()` in src/gfx/go.js ~287: GO! shakes the stage canvas with a CSS transform.
11. **Governor** (gov.js runs it on made-up phones, no browser): steps down after 3-5 s when slow, never for 30 Hz Low Power or 120 Hz, comes back about two minutes a level after one bad moment of 6 s. Never changes the resolution during a film: read in `relieve()` in src/game.js, not tried in WebKit with `#pace`.

## What this machine can not say
WebKitGTK here has no graphics chip and paints with Skia, an iPhone and a Mac paint with CoreGraphics on a chip. Counts, order of events and what is skipped carry over; milliseconds do not. Since December 30 there are pictures from a real Safari 27.2 on a Mac (`tools/safari/look.sh`), but no milliseconds: that Mac has no graphics chip.
