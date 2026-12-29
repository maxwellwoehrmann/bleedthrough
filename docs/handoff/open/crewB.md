# What crewB left (branch sw-crewB, last commit 0a7f8b5)
Half done work: git stash, commit fe5a0a42db0e191416a7e4dca8ec3dd3344e19fa (the stash list is shared by all copies, so go by this number: `git stash apply fe5a0a42db0e191416a7e4dca8ec3dd3344e19fa` in crewB). node --check passes. tests/scenes.js was 53 fine with an earlier state of it. NOT looked at in a picture unless it says so.

## In the stash, to look at (1440x820, 896x350, 414x794), then commit
Pictures ready to be made: `cd out-crewB; ./zz.sh < bf.txt` gives z/q1 to z/q8 (it goes through slot by itself).
1. src/gfx/figure.js, new F.hand.out(): how far a hand reaches to the right. Used by the next three. Before: z/cut1.jpg (pink line = where the page begins).
2. src/subjects/physics.js arm(): the free hand of the boss was cut by the page (rattled 33 units at 1440, up to 38 at 1280). Measured: only 6 frames of windup left at 1280. q5.
3. src/subjects/gwen.js, after tight(): hand cut in hurt and rattled (33 units at 1440, 49 at 1280). At 1280 rattled still 16. After the measuring I changed the weight to (1 - hold * 2): measure again. q6.
4. src/subjects/percy.js: the raised hand (w: ... F.within), 1280 only; and dying 0.7 to 1.1: a red notch in the inner elbow (z/d1.jpg), the coat dot now goes away when the arm lies over the head. q2, q3.
5. src/subjects/literature.js wingArm(): slide, the last feather of the boss's hand was cut in rattled and hurt (42 to 56 units at 1440). q7. Its attack still leaves the window by 90 at 1280.
6. src/subjects/myth.js zoe(): 40 became 70, hurt hand cut for 37 frames, now 6. rattled still 20 at 1440. q8.
7. src/subjects/kyle.js upper(): attack 0.3 to 0.7, the upper arm began in the air beside the coat (z/d4.jpg). Now it begins deep in the coat. q1.
8. src/subjects/kyle.js about 268: the nap bubble should hang on the nostril (before z/x3.jpg). e6 and e7 were taken at the wrong time (idle 3.6 to 5.2, no bubble there): find the nap first.
9. brick tear, myth tears and beads, physics drop and tears, timmy sweat: they vanished at full size, now they shrink at the end.
10. src/subjects/physics.js bossHand(), last line: MY REPAIR DOES NOT WORK. attack 0.4 to 0.8: the sleeve ends about 5 units above the window's edge and a green strip of the chin shows under it (z/d15.jpg). I added at: {y: p.sink} to sill(); the strip is still there and I did not find the reason. Next step: print the clip box (out-crewB/vb.js prints v.b, v.hero, v.desk; never ran).

## Seen, not touched
- physics student, dying 0.87 to 1.17 (z/d17.jpg): the left hand and arm go UP while they fall down. studentHand(), "- (p.drop > 40 ? p.drop - 40 : 0)". Repair: + instead of -, inside F.sill, sleeve beginning at the shoulder (now it begins 390 above the wrist and would show its end). Changes a known KO, so perhaps ask.
- literature student: windup hand 13 units over the edge at 1440 (29 at 1280); at idle about 4.0 and 11.3 the quill leaves the window; idle 4.8 a white spike at the hand. z/g1.jpg was made, not looked at.
- math student: attack 45 at 1440, thin, not looked at closely; at 1280 hand 13 to 23 in most moods.
- twins plain, rattled 0.47: top of a head 12 units over the top at 1440, a moment.
- gwen dying about 2.0: something yellow and red crosses the right edge (57 to 84 units), not looked at. percy crossed 0.27: arm 58 over the right edge, looked natural.
- Made, not looked at: z/f4 f5 f6 g1 g2 (physics student, hand with apple at the right end) g3 (myth boss enraged, thin spark over the lower edge at idle 8.0, 12.0, 14.4) g4 (lunch boss enraged, cheese drops) i1 e7.
- Pop candidates from the detector, not checked: history s idle 1.70 5.70; history b idle 0.5 11.67; lunch e idle 1.33 11.3; math s think 0.97 1.23, idle 7.43; myth s idle 7.03 10.63 11.03 13.5; myth b idle 4.43 7.73; myth e windup 1.53, crossed 1.2; twins w idle 13.5; nibbles idle 4.93; percy idle 8.03.

## Not looked at at all, for all fifteen
KO films with both slashes and GO!, entrance, morph and the attack effect on the page, the moment a Detention student gets enraged in the real game, dizzy stars, doodles and glasses (doodles=6), talking (talk=1), press and hold (lift=1), faces on the map and in the yearbook. Fine steps after a blow or an attack only for: music s dread to hurt, music b attack to idle, math s dread to roar, physics e windup to dying.
Sizes: every mood of every figure was looked at at 1440x820 only (sheets out-crewB/m). At 1920x1000, 896x350, 414x794 only the repaired places. 1280x800, 390x664, 375x629, 844x390: no pictures. Right edge measured at 1440, 1280, 414; top at 1440, 896; left at 1440, 414 (out-crewB/ext-*.txt).
Tests: only tests/scenes.js (53 fine, on the last commit). Not run: subjects, subjects-b, detention, films, fight.

## Tools in out-crewB
zz.sh (pictures of any mood), ko.sh VIEW "win eye go! 3.6/0.15 eye!" TAG id[:b] (films out of the real game, not yet tried; start through ../slot), one.sh id form and ext.sh WxH r|t|l (measure what an edge cuts, no browser, take a slot by themselves), small.py, crop.py.
