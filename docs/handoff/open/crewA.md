# crewA: what is left (art, astronomy, biology, chemistry, computers, drama, geography, gym)
Copy: /tmp/claude-0/s/605032304377/scratchpad/sw/crewA, branch sw-crewA, clean. Nothing half done, so no stash of mine (stash@{0} "graphics reset" was there before me).
Pictures: /tmp/claude-0/s/605032304377/scratchpad/sw/out-crewA

## Done (committed)
- ae5fc6c Rhodes: end of the bare forearm looked out behind the elbow. Looked at after: 1440x820, 896x350, 414x794 (u-geo-*.jpg)
- efa1778 Bea: stump of her arm on the page for 2 frames per windup and attack, upright only. After: 414x794, 390x664, 1440x820 (0w-bio-*.jpg; 375x629 rendered, not looked at)
- 048d51a Coach Carnage enraged: hand hid the last letter of "tweet". After: 1440x820, 896x350, 414x794 (0t-gym-*.jpg)
- bun tests/scenes.js gym biology geography: 10 fine, 0 not. tests/faces.js not run; it will ask for new faces of these three.

## Found, not repaired
1. Mona Leer enraged, src/subjects/art.js `rising()` (line 564): the broad paint streaks behind her vanish from one frame to the next. y runs from 60 to -470 and wraps, but a streak hangs up to 1.7*l (l = 120..210) below y, so its lower part is still in the picture at the wrap. Seen: 1p-art.jpg, idle 7.70 -> 7.73, the black column on the left. Repair: let y run on until the tail is out as well (end at -470 - 1.7*l) and slow v down in proportion, so the speed on screen stays. Cause read in the code, repair not tried.
2. Dr. Meltdown enraged, attack 0.33-0.90 (src/subjects/chemistry.js): her left eyebrow hangs on the orange background, outside the tilted glass and above the head. t-che1.jpg. Could be meant (cartoon eyebrows): taste, ask the owner.
3. Chip, after `crossed`: the can is in the open hand from one frame to the next (idle 0.10 -> 0.13, `hold: 'cut'` in computers.js). y-com5.jpg. Small, taste.
4. KO film at 1440x820, about 0.76 s: a banner "NEXT TURN / ROLE REVERSA..." runs under the left edge of the page. ko-drama--boss.jpg. Not checked whether the whole word is ever shown.

## Looked at and dropped
Dot's beret over the thumb while dying (thin light line between two black shapes, t-art1.jpg); Phantom roar/dread/idle first frames (t-dra1.jpg); arm of Bea over the page in v-bio-*.jpg is my tool, the game cuts it at `view.lip`.

## Looked at
- All moods and changes between them, class + boss + enraged, 1440x820 and 414x794: all eight. 896x350: all but the enraged sheets of astronomy, biology, computers (rendered: astronomy-kle, biology-kle, computers-kle).
- Idle for 20 s: art, astronomy (three forms each).
- Six doodles + press and hold, upright: art (three forms).
- KO in the real game with both slashes and GO!: enraged Phantom, Coach Carnage.

## Not looked at
- Rendered, not looked at: 1l-*.jpg (line lit, drops of sweat; art to computers), d-astronomy-*.jpg, fs-drama.jpg (entrance + KO of Thea in the real game).
- Not rendered: idle for 20 s and doodles + press and hold of biology, chemistry, computers, drama, geography, gym (d- of astronomy exists); 1l- of drama, geography, gym; transformation (form=morph) and attack drawing (form=attack) of all eight as films; entrances; KO of the other forms; dizzy stars up close; talking; faces on the map and in the yearbook; 1920x1000 except Bea; 1280x800, 844x390.
- Nothing of this was looked at in WebKit/Safari, only in Chromium.

## Go on
In out-crewA: `mv hold/*.job q/; nohup ./pump.sh &` renders the waiting jobs (i- idle, d- doodles, 1l- lit, m- morph, a- attack); `nohup ./fpump.sh &` the real-game films in f/. `./add.sh "job"` adds one (format: first line of crew.mjs). Lines "pop?" in the log name frames that differ strongly from their neighbours.
