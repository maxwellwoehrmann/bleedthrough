# Drawing a subject

One file, `src/subjects/<id>.js`, holds a whole subject: classroom, student, world, boss, telegraph and attack.
`src/subjects/myth.js` is the worked example. Copy its structure, not its drawings. Read `docs/ART.md` for the look
and `docs/CONTRACTS.md` (`BT.Scenes`) for the interface. This page is the recipe.

```
tools/scene-preview.html?id=myth&form=boss&mood=windup&w=390&h=844&t=2.3     one state, frozen
tools/scene-preview.html?id=myth&form=class&w=390&h=664                      running; buttons for every state
node tools/scene-shots.mjs myth --out /tmp/shots                             contact sheets, audit, timings
```

## Order of work

1. **Write the two characters in one sentence each**, and the echo between them. Zoe is a girl who holds a pencil like a
   thunderbolt; Zeus is what happens when she is right. List what crosses over: hair outline, emblem, gesture, one
   mark on the face, one pet. Myth uses laurel, bolt pin, bedsheet, mole, raised fist, and the owl in the hair.
2. **Pick the dumb human detail** (Zeus: a "#1 DAD" mug hanging off his moustache) and **one joke in the room**.
3. **Block it in with flat shapes at 390x844** and look at it 90 px wide. If the pose does not read, redraw it. Do this
   before any detail.
4. **Idle first, until you would screenshot it.** Then windup, hurt, dying. The other moods are variations.
5. Boss, phase two, attack, telegraph. Then run `scene-shots` and fix what it says. Then look at the sheets again.

## The frame

- Hero space is x -210..210, y -372..0, with 0,0 in the middle of the desk's far edge. A tall phone (390x844) shows x ±237.
  iPhone Safari (390x664) and 360x640 show x **±371**, so the same drawing has to survive much more room at the sides.
  Paint scenery over x -400..400 and down to `view.b`. The audit counts bare pixels.
- **Go big.** Zeus' head is 580 units wide and gets cropped by a tall phone. That is the effect we want. A face should
  be 160 to 230 units across. Leave the room to the corners.
- The picture is about 300 px tall on a tall phone and only 180 px on a small one. Expression has to work at 70 px: big eye
  whites, thick brows, a mouth with teeth, a hand with a clear outline.
- The top bar covers everything above `view.t`; the page covers x ±226 (tall) to ±288 (short) from y 0 down.
- **The left hand holds the page's top left corner**: use `Figure.corner(dx, dy)` so it follows the page on every
  phone. Fingertips may reach about 45 units over the edge and no further, or they hide the first square.
- **Across** (`Stage.view.side`) the page lies beside them and not below: one sees x ±200 on a small phone, ±224 on a computer, up to ±370 in a very wide window, and down to 6 units under
  the desk's edge. **The resting hand lies on the lower edge of their window** (`view.b`), right above what the player carries, beside the heart: the knuckles on the edge, the fingertips 8 to 14 css px over it and onto the
  panel (`view.reach`), as if they reached out of the picture. `Figure.corner` is that place, `view.lip` is how far the hand layer is painted, and `Figure.sill(g, fn)` cuts at the edge whatever is not a finger (a sleeve, a forearm; `grip` does it for its `arm`). No two hands are
  equally wide: from `view.rest` (the first free place beside the heart) and the reach of its own little finger a hand works out where it lies, so that four fingers are to be seen (`beside()` in most subjects). A hand that is lifted out of the picture leaves through
  that edge and is only then gone. The films of a GO! and of the last blow paint the fingertips once more over the dark desk. The heart, the candy and the
  knickknacks are painted over the fingers and never hidden. Whatever flies at the page asks where it is
  (`Stage.pageToScene`, `BT.Board.at`) and never assumes "below". Left-handed the page is on their other side (`view.flip`).
  `sleeve: true` in the scene: across, part of that arm is painted by `student` / `boss` and comes in from the side of the window. In the GO! picture of the last blow the star is that window, and the body ends at it like the hand does.
- **The right hand is the actor**, up beside the face, at x 180..210.

## A classroom with the punch of the boss world

No greys and no quiet line drawing. What made Zoe work:

- Half her face is solid ink with a combed edge (`feather`), and her hair, shirt and shadow join into one black mass.
  Light is what is *left*. Myth's class frame is about 60 % ink.
- White behind the hair, or the silhouette is lost. A window, a spotlight, a torn slab of light.
- The room is tilted (`DUTCH`) and its edges are clawed with wide feathers.
- Pattern as an accent: striped sleeves (`Figure.stripes`), bold folds.
- Something alive in the window: rain, a strike every six seconds.

## Structure of the file

```js
const GOD = {                       // poses: numbers only. idle is complete, other moods list what differs
  idle:   { x: 0, y: 0, turn: 0, top: [0.06, 0.04], brow: [[0, 0], [0, 0]], mouth: {...}, fist: [208, -258], ... },
  hurt:   (mt, t) => ({ x: 16, turn: -0.17, ... }),            // or a function of seconds in the mood
  attack: (mt) => ({ fist: track(mt, [[0, [212, -276]], [0.27, [250, -318]], [0.36, [58, -48], true]]) }),
};
function buildZeus() { seed(5000); G = { pose: F.poser(GOD, SPEED), look: F.gaze(300) }; G.face = form(...); ... }
function boss(g, t, s) { const p = G.pose(s, t); ... }          // drawing reads p, never s.mood
```

- **Poses are data.** `poser` blends from whatever was on screen, so moods cannot pop. Every extreme goes into the pose, and the
  drawing code only reads numbers. Two poses must have the same shape (same keys, same array lengths).
- `boss` and `bossHand` both call `G.pose(s, t)`; that is safe within a frame.
- **Shapes are strings** built once with `form`, `blot`, `brush`. Start every block with `seed(n)`. Take your own thousand:
  myth uses 100 to 1400, 3000 to 3700, 5000 to 5900. Add 10000 times your place in the ART.md table (history 10000, ...).
- **Bend with warp functions, not redraws**: hair, beard, cloth and the dropping jaw are the same shape pushed through
  `(x, y, out) => {...}`. Pass the *same* warp to the shape, to everything inside it, and to its `within` clip.
- Things that move but do not bend are `Figure.sprite`: one drawImage instead of a dozen fills.
- `build()` makes everything, paints the layers and bakes the sprites. `free()` lets go of all of it, and `build()` must work again after it.

## The ten moods

| mood | what the player must read | Zoe | Zeus |
|---|---|---|---|
| idle | I am watching you | pencil raised, one brow up, nails drumming | laughing at your grade |
| smug | I told people I would win | the hand-to-cheek laugh, one eye open to check | gleaming clenched grin, gold tooth pings |
| think | plotting | finger to lip, eyes away | scratches his head with a live bolt |
| rattled | you took my square | pin pupils, pencil in the air, owl appalled | brows up, moustache springs, laurel hops |
| dread | this is going to hurt: a big number is hanging over the page | behind her owl | the mug as a shield |
| hurt | that landed | eyes screwed shut, head knocked aside | one eye shut, laurel askew |
| windup | get ready | chin down, face in shadow, all teeth | bolt cocked and shaking |
| attack | now | stabs the page | throws over the top, open hand |
| roar | phase two, or a big laugh | cackles | mouth like a cave, hair blown out |
| dying | I am leaving, and it is your fault | swoons, hand to forehead, one tear | sets behind the page, laurel slides off |

- **Change the hand in every mood**, not only the face. The silhouette must differ.
- `s.hurt` is the blow (falls from 1 to 0 by itself): shake, squash, wince. The `hurt` *mood* is how they take it. Support both.
- `s.look` moves the eyes. `lead: [x, y, weight]` in a pose lets a mood look elsewhere.
- **The unsettling idle**, every 5 to 9 s, idle only: `F.beat(t, 8.6, 3.6)` gives the envelope. They lean in, stop
  blinking and look at the player instead of the page. Everything else goes still.
- **Phase two** (`s.enraged` 0..1) must be recognisable at 90 px. Change the big masses: Zeus' cream hair and beard turn storm
  teal, his face burns black, his eyes go blind white, his mouth lights up, the sky goes to ink and a second hand arrives.
  Swap parts one by one as the number passes thresholds. Never fade.
- **A second round that has to be opened first** (the Raven): the scene has `pry: { secs, burst, sounds }`. The film (`down` in `src/gfx/go.js`) then lets them come up in the black, in the mood `windup`,
  while `s.enraged` goes from 0.5 to 1 in `secs`; the scene draws the opening out of that number and nothing else. At `burst` the light, the roar, the new health and ROUND 2 come together. `sounds` are
  [second, id, options] from the moment they are up, and what is new among them also belongs into `WITH` in `src/audio/sfx.js`, or it is made too late.
- During the metamorphosis the student also gets `s.morph` 0..1 and `s.glow` (a color). The eyes
  shut early and stay shut, so nothing in it may look like an open eye.
- `s.flood` 0..1 lets the subject's colors into the room and onto the student, and when a boss goes home (`Cine.bossDown`) the student
  is there with all of it at once. So what is the boss' alone must not get the boss' color on the student: Viola's hair flies like the
  Maestro's, and as long as it turned gold as well it looked like his that had stayed on her head. Hers stays black. The pictures the
  color needs have to be asked for when the student is drawn with `flood: 1` on a tiny canvas, or they come back in black and white.
  `home: 0.86` in the scene: that much color stays when the boss has gone home (1 if nothing is said). Molly, Cal and Newt get the boss' skin with the
  last step, just before you beat them in an ordinary class. After the boss it is over, so they stop one step earlier and are as pale as they came.

## Telegraph and attack (page space)

- The mark on a threatened square must stay readable: draw *around* it. `turnsLeft` 1 is loud, more is quiet.
- `attack.draw(g, p, a)`: p 0 is the same instant as `moodT` 0 of the attack mood. Keep the timings in one table
  (`BOLT`) and use them in both the pose and the drawing, so the hand and the thing it throws agree.
- 0.9 to 1.3 s: about 0.3 s of reaching back, a release in 2 or 3 frames, impact held 0.1 s or more, then a fast collapse.
  Nothing eases into an impact. It comes from the boss and strikes exactly `a.cells`, however many there are (possibly none).
- `a.from` is the middle of the boss' face. If it leaves from a hand, work out the point yourself (see `palm`).
- One flash per attack at most, none when `Stage.calm`. Leave the corner with the hand alone: the attack is drawn on top of it.
- End clean: whatever you drew must be gone at p = 1. The board removes the marks.

## The metamorphosis

`Cine.morph(scene, {title, ink, onBoss})` works from the contract alone: it shuts the student's eyes, soaks them in the player's
blue, lets everything go under in black and has the boss burst out. No eye may open in between (the owner's wish). It uses your boss' `roar` pose at y about -196, so
**have the eyes near 0,-206**: they are the first thing the color shows. `morphBeat(g, t, p, s)` is your one extra beat
(Zeus: a bolt hits her at p 0.27 to 0.4). Keep it under half a second.

`Cine.inkFront` is the soaking edge on its own, for any other picture that has to bleed into the next. Give it `open` of 1 or more
and it needs no off-screen painting.

## BT.Figure, so you do not draw a hand from nothing

| | |
|---|---|
| `poser gaze blink beat track mix` | posing: blends, eyes that follow, keyframes |
| `tube(g, [[x,y,w]...], fill, {inside})` | arm, finger, tail, neck. `inside`: `combed` for shadow, `stripes` for sleeves |
| `ruler(points, normals)` | in `inside`: a place at a length along the limb. A pattern lies at lengths, never at the nth point: a limb that gets longer has more points, and the pattern would hop. Or give `tube` a fixed number of them, `per` |
| `line(g, [[x,y,w]...], color)` | quick brush line: wrinkles, folds, whiskers |
| `hand(g, pose, skin, {prop, back})` | a raised hand. Blend `hand.open fist point claw limp`. `prop` is drawn inside the grip |
| `hold.shaft back sheet show wrap pinch write cup` | a hand that holds something, the thing between its fingers. `r` half the width of the thing, `wrist` where the arm comes from, `part: 'behind' / 'front'` for two hands on one thing. The comment above it in figure.js says which is for what |
| `fist.back / fist.front` | heavy fist round a shaft; draw the shaft in between; `open` lets go |
| `grip(g, x, y, skin, {s, slim, drum, lift, arm})` | the hand on the page, for students and bosses |
| `eye brow mouth` | drawn faces. `eye.wince`, `mouth.grit`, `mouth.fang` do most of the acting |
| `ball` | round boss eye with ink lids. `blank` for blind white |
| `arc bolt star drop` | crackle, thunderbolt, impact star, sweat and tears |
| `sprite(draw, box)`, `lay`, `corner` | bake anything that does not bend; paint a layer safely; find the page's corner |

A skin is `{fill, ink, nail, hi}`. Add to figure.js only what a second subject needs, and keep subjects out of it.

## Hands
The owner looks at hands first. Before you call one done, look at a photograph of somebody holding the same thing.
- Four fingers go ACROSS the thing, the thumb comes from the other side. Part of the hand is behind the thing, part in front. A pole comes out above and below the fist. What a real hand would hide is not drawn: no row of knuckles beside a sheet.
- **A fist round a handle has its thumb behind it.** Four fingers in front, the thumb behind the handle and behind the fingers, at most its tip looks out above them. A thumb that lies curled on the front of the fingers looks like a sausage: the owner threw it out everywhere.
- **A hand that lies on the edge of the page has no thumb to be seen.** It is behind the paper, tucked away; it is drawn only while the hand is lifted (`free` in the hands of their own). The owner chose this from three drafts: a thin curve with a tip looks like nothing.
- **The one exception is the kid with the big pen** (`palm` and `grasp` in hero.js), where we look into the palm: there the thumb grows out of the ball of the hand without a line, goes over the front of the pen and lies in front of the pointer finger, its tip to be seen and no thicker than a finger. The owner chose it after seeing it left of the pen, right of it, behind the pointer finger and as a loose oval: leave it.
- `hand()` points its fingers up and folds them down. It holds nothing that stands upright: that would lie along the fingers. Use `hold`.
- **The thing lies in the bend of the fingers**, not on the knuckles: there is finger above it and finger below it. A crayon that comes out level with the top of the fist looks as if it went through the bones (Timmy, `clutch`).
- **A rope is held by a handle or goes through the fist.** Wound round the back of a hand it looks as if somebody had tied her up (the twins' skipping rope has handles).
- **Back or palm?** On the back: the seams of a glove, nails of straight fingers, knuckles, the stone of a ring, the face of a watch, and the thumb comes out from behind or beside. On the palm: creases, ball of the thumb, the thumb in front, no nails except on a finger that curls towards us. Never both.
- **Left or right?** Turn it until the fingers point up. Thumb on the left and we see the back: a right hand. Thumb on the left and we see the palm: a left hand. Who faces us has the left hand on the right side of the picture. "You", from your own eyes: the right hand comes from the right.
- Not mirrored, `hand` is a left palm (`back: true`: a right hand from the back); `hold.shaft back sheet show pinch cup` are left hands, `hold.wrap` and `hold.write` right ones.
- `node tools/people.mjs OUT.jpg <id> --hands` writes on every hand from the kit which one it is. Red: a hand that cannot be.

## Pitfalls

- `Stage.layer(...).draw(g)` resets the transform. Use `Figure.lay(g, layer)` or what follows lands in the wrong place.
- `grip` and `hand` curl with numbers, but a hand turned upside down is lit from below: pass `shade: false`.
- Do not call `Stage.scene(g)` inside `boss()` or `student()`. The metamorphosis draws them scaled.
- An arm that passes in front of the face hides the acting. Move the elbow outward, or draw the forearm in `bossHand`
  (`over` in the pose), which also puts it over the page.
- An open mouth needs a jaw: push the chin down with it (`jaw` in `student`).
- Closed petals round a square look like a sunflower, not a warning. Black thorns outside, bright zigzag inside.
- Reading pixels back or redrawing a full-stage canvas each frame costs 10 to 40 ms. Draw on the main canvas and lay one cheap mask on top.
- `C.ink` in the boss world, `INK` in the classroom. Mixing them shows as a seam.
- No emoji or symbol characters in lettering. No text that must be read below 17 scene units.

## Budget (390x844, dpr 2)

| | budget | myth |
|---|---|---|
| script per frame, world plus boss | 4 ms | about 2 |
| script per frame, metamorphosis | 8 ms | 2 to 7 (median); single frames to 15, and about 5 slow ones (up to 50 to 70) in the first 0.3 s while its pictures are made |
| `build()` | 250 ms | 140 to 260, depending on how busy the machine is |
| full-stage layers | 5 | room, sky, flash, ground, night |

Measured in headless Chromium on a shared 4-core machine, **not on a phone**. Cheapest wins, in order: `step: 6` or `7` on big
warped shapes, sprites for anything rigid, `edge` 0 on layers nobody looks at closely, and painting a late layer late (phase two's sky
is painted when health drops under 70 %).

## Before you hand it in

- [ ] `node tools/scene-shots.mjs <id>` ends with "all hard rules hold", and you looked at all three sheets
- [ ] Every mood is recognisable in the 360x640 row, by face and by hand
- [ ] Student and boss are clearly the same person; phase two is clearly not phase one
- [ ] A third solid ink, one quiet area, no gradients, no transparency, only the five colors of the ART.md row
- [ ] Watched live for a minute: blinks, breathes, big idle, eyes follow a finger
- [ ] `calm=1`: no flash, no shake, still alive
- [ ] `lift=1` (somebody holds on to them, upright or across): the hand is gone and nothing behind it looks unfinished
- [ ] Attack hits the exact squares on 3x3 and 6x6 (`rows=6&cols=6`)
- [ ] `free()` then `build()` works
- [ ] The joke is funny
