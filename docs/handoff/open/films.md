# films: what is left

Copy: /tmp/claude-0/s/605032304377/scratchpad/sw/films, branch sw-films. Pictures and scripts: this folder.
Committed: 73d2ab7 (event pictures: tear, notes, lids, spoon, bottle, tails, gum), 983a386 (Class Photo: polaroid whole).
No tests from tests/ have been run for either commit. Do that first (films, scenes, door, map, wide, eye, whatever covers the event pictures).

## Finished on December 30
Eddie out of the pipe (seen at 1440x820, 896x350, 414x794), fire drill, gum, trench coat and time capsule in narrow boxes (six shapes). tests films, scenes, wide, door: fine.

## Found, not repaired
1. zoom(w, h) in vignettes-a.js takes h / 374 in a tall upright box (after a choice at 414x794 it is 414x560), so only 138 units to each side are in view instead of the promised 170. Still cut there: trenchcoat 'deal' (your hand and ruler, left), swap (third raccoon), closet (hand with pencils, candies). Changing the zoom would leave black above and below: a decision of taste. Or move single things in with q.half (needs the stash). Pictures vig/shB-swap.jpg, vig/shC-*.jpg.

## Looked at, contact sheets, 1440x820, found right (crops at full size only where named)
- Principal: office, three phases, all moods, KO, attack, morph (also office, attack, morph at 414x794). Full size: smug.
- Mr. Grout: both forms, moods, KO, sweep. Corrupted Eddie: phase 0 and 1, moods, attack, entrance (except 1), defeat. The Corruption: three rounds, moods, attack, entrance, defeat.
- Cine at 1440x820 and 896x350 notch: victory, expelled, basement door with the key, Eddie's stall in and out (stout-s and map-s were made, not looked at). Map unfolding and choosing a room at 1440x820 and 414x794.
- All sixteen event pictures, all choices, at 390x248 every 0.1 s, and in the other box shapes at a few moments.

## Looked at on December 30, found right
- Transformations of all fifteen bosses at 1440x820 and 414x794. KO in the real game: all fifteen bosses (after their second form) at 1440x820, all classmates and detention at 414x794, Mona Leer, principal, Eddie, The Corruption and detention at 896x350.
- cine.mjs: jobs2 (upright victory, expelled, door, stall in and out, door turned in the middle), jobs4 (school map and the map below: dark, dawn, lair, on phones), jobs5 (map and dawn turned in the middle).

## Not looked at
- The principal's end in the real game after the KO (bossDown, lastCut); the other bosses' bossDown. Dizzy; press and hold, for Grout, Eddie, The Corruption and the principal.
- Title, taping the key, the bell on its own, the stall below that turns, walking into a stop, time's up, summer school, basement won, page folding and turning, at phone sizes.
- Calm mode, skipped with a tap, away in the middle: nothing of cine or the last enemies.
- Event pictures: calm, following the finger, turned or away in the middle (armwrestle: looked at, second try too). Event screens in the real game: only vending, photo, nurse at 390x664 and 414x794, and armwrestle at 390x664, 414x896, 896x414 and 1440x900.

## Ready to run (each behind ../slot, from the films copy)
- cine.mjs jobs2.json (upright, turned, away, tapped), jobs3.json (calm), jobs4.json (dark, dawn, lair: the map below), jobs5.json (map: calm, turned, tapped). Third word: names, separated by commas; three or four at a time stay under a minute.
- sfilm.mjs 414x794 "$(cat jobsU2_0.txt)" --cell 200 --cols 10, likewise jobsU*_*.txt and jobsS*_*.txt (896x350,notch).
- tools/film.mjs OUT.jpg "in 1.5 win 7/0.14" --subject principal --boss --period 5 --hp 6 --view 1440x820 : the principal's end. Never run.
