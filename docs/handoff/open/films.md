# films: what is left

Copy: /tmp/claude-0/s/605032304377/scratchpad/sw/films, branch sw-films. Pictures and scripts: this folder.
Committed: 73d2ab7 (event pictures: tear, notes, lids, spoon, bottle, tails, gum), 983a386 (Class Photo: polaroid whole).
No tests from tests/ have been run for either commit. Do that first (films, scenes, door, map, wide, eye, whatever covers the event pictures).

## In the stash, half done, NOT proven
Name: "films: half done, not proven (...)". The stash list is shared by all copies: find it by NAME, not by number. Same content: rest.patch (against 73d2ab7, so it holds the polaroid as well) and full/ (the three whole files).

1. src/subjects/eddie.js, film(), "he comes out of it, hat first" (the g.clip() there).
   Wrong: at 1.70 s a piece of his hat with the pompon hangs cut off UNDER the pipe, left of its mouth, for a frame or two; 1.87-1.93 s a pale sliver under the rim; 2.60-2.67 s his back and a shoe are cut in a straight line below the pipe, with wall between the pipe and the cut.
   Repair: the part of the clip below the pipe is only a narrow strip for the pompon until T.slip, then a shape along the pipe's lower side.
   Seen: the first part, only at 1440x820 (sc/D-ed-f5.jpg: gone at 1.70 and 1.87-1.93). Not seen: the second part, and nothing on phones (there MOUTH[1] is -330).
   Pictures: before sc/D-ed-f1.jpg; second fault sc/D-ed-f5.jpg, last two rows.
2. src/gfx/vignettes-a.js, firedrill 'out': the flame and umbrella at the end of the line are cut in narrow boxes. Camera goes along by clamp(220 - S.half, 0, 56). Seen with 214/52 (good, tip of the umbrella just touched the edge at 580x532), not with the last numbers. Picture vig/shC-firedrill.jpg.
3. src/gfx/vignettes-a.js, gum 'chew', mouthful: the upside-down head is cut at 390x455 and 414x560. Moved in by S.half - 184. Not seen. Before: vig/shB-gum.jpg.
4. src/gfx/vignettes-c.js, trenchcoat 'tell': the running kid is cut at the right (x 172 -> min(172, q.half - 46)). Not seen. Before: vig/shC-trenchcoat.jpg.
5. src/gfx/vignettes-c.js, capsule: the sign DO NOT OPEN UNTIL is cut at the left. It is a picture of its own now (Q.sign) and moves in by clamp(194 - q.half, 0, 26). Not seen: look whether anything that used to lie over or under it has changed. Before: vig/shC-capsule.jpg.
To look at 2-5: node vshape.mjs firedrill,gum,trenchcoat,capsule 676x532,580x532,291x268,414x306,390x455,414x560 shD -

## Found, not repaired
6. Same cause as 2-5: zoom(w, h) in vignettes-a.js takes h / 374 in a tall upright box (after a choice at 414x794 it is 414x560), so only 138 units to each side are in view instead of the promised 170. Still cut there: armwrestle (gift and last candy, right), trenchcoat 'deal' (your hand and ruler, left), capsule (IT IS QUIET, right), swap (third raccoon), closet (hand with pencils, candies). Changing the zoom would leave black above and below: a decision of taste. Or move single things in with q.half (needs the stash). Pictures vig/shB-armwrestle.jpg, vig/shB-swap.jpg, vig/shC-*.jpg.

## Looked at, contact sheets, 1440x820, found right (crops at full size only where named)
- Principal: office, three phases, all moods, KO, attack, morph (also office, attack, morph at 414x794). Full size: smug.
- Mr. Grout: both forms, moods, KO, sweep. Corrupted Eddie: phase 0 and 1, moods, attack, entrance (except 1), defeat. The Corruption: three rounds, moods, attack, entrance, defeat.
- Cine at 1440x820 and 896x350 notch: victory, expelled, basement door with the key, Eddie's stall in and out (stout-s and map-s were made, not looked at). Map unfolding and choosing a room at 1440x820 and 414x794.
- All sixteen event pictures, all choices, at 390x248 every 0.1 s, and in the other box shapes at a few moments.

## Not looked at
- Grout, Eddie and The Corruption on phones; the principal's phases on phones on their side. Dizzy; press and hold, for all of them.
- The principal's end in the real game (bossDown, lastCut); the other bosses' bossDown.
- Upright: victory, expelled, door, stall. Title, taping the key, the bell on its own, the way down, lights, map below, the stall below that turns, walking into a stop, time's up, summer school, basement won, page folding and turning.
- Calm mode, skipped with a tap, turned in the middle, away in the middle: nothing of cine or the last enemies.
- Event pictures: calm, following the finger, armwrestle's second try, turned or away in the middle. Event screens in the real game: only vending, photo, nurse at 390x664 and 414x794 (the photo there before its repair).
- Safari or WebKit: nothing. All pictures are from Chromium.

## Ready to run (each behind ../slot, from the films copy)
- cine.mjs jobs2.json (upright, turned, away, tapped), jobs3.json (calm), jobs4.json (dark, dawn, lair: the map below), jobs5.json (map: calm, turned, tapped). Third word: names, separated by commas; three or four at a time stay under a minute. The events in jobs2-5 have never run, nor has mkDeep.
- sfilm.mjs 414x794 "$(cat jobsU2_0.txt)" --cell 200 --cols 10, likewise jobsU*_*.txt and jobsS*_*.txt (896x350,notch).
- tools/film.mjs OUT.jpg "in 1.5 win 7/0.14" --subject principal --boss --period 5 --hp 6 --view 1440x820 : the principal's end. Never run.
