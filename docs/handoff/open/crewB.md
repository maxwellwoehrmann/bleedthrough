# What crewB left (branch sw-crewB, last commit 0a7f8b5)
The half done work of this note is finished and in the code (hands at the right edge, Kyle's arm, Percy's elbow, drops that shrink, the sleeve of the physics boss: its hand was painted flat and the flatness stayed on for everything after it). Looked at 1440x820, the hands also at 896x350 and 414x794.
Still a little over the edge at 1280x800: gwen rattled, raven attack, zoe rattled.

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
