# How a fight is shown

The rules hand over events (docs/CONTRACTS.md). These files turn them into something to see and hear, and each does one thing.

```
src/game.js        BT.Game   the director: order, timing, the thumb, the faces, music. Splits what the rules return into scenes and lets one thing happen at a time
src/gfx/board.js   BT.Board  the page: paper, squares, marks, soaked squares, what is lit, red pencils, signs
src/ui/hud.js      BT.Hud    the head (their name, their health) and the panel under the page (INK x PRESS, GO!, HOLD, heart, five slots, two pockets, the mark in your hand)
src/gfx/epic.js    BT.Epic   what a blow does to the whole glass: ink on paper, the page turned over, one flat colour over everything; the brush, the splats and the numbers in your ink. go.js says when
src/gfx/go.js      BT.Go     the big moments: GO! being counted and landing, three O's hitting you, the end of a boss's round, the final blow
src/gfx/stage.js   BT.Stage  the glass, and where everything is on it (layout)
src/gfx/light.js   BT.Light  how bright the page is
src/gfx/looks.js   BT.Look   X, O, soaked paper, what lies under a lit line. Nobody draws a mark any other way. The drawing itself is in look-1.js
src/gfx/marks.js   BT.Marks  the special marks, signs and covers (what lies on a shut square)
```

## The look
Everything on the screen is drawn by the hand that has drawn the people: flat colour, one hard black shadow, a knife-sharp contour that swells, one small hard gleam. `BT.Ink.form/blot/brush` are the knife everywhere now. No gradients, no blur, no texture, no drips, no brush hair. Big words and all numbers: 'Display' (League Spartan 900, straight, never tilted by more than a degree or two). What people say: 'Fell'.
The picture to build is `../look/c` (`1.png` .. `4.png`, `index.html?s=1..6`, `screen.js`, `notes.md`): head, page and panel as they are there. Three things are different: X, O and soaked paper come from `BT.Look`; HOLD has no odds on it; and squares soak in two layers, not three.
- **Whoever sits there is in full colour, always.** Nobody is put in the dark to make something else loud (only Go! may, for the length of a blow).
- **Nothing lit:** white page, the panel asleep in black. The eye goes to the page. **Something lit:** the page gets its evening (multiply `Look.C.dusk`), the yellow lies under the line, and the same yellow slides in under INK x PRESS and GO!. Yellow is GO! and nothing else.
- Blue is you and INK. PRESS is black with white figures. Red is them, and danger. A red pencil on the page is the only red thing that may move.
- One thing at a time moves. What does not matter stands still.
- 390x844 is the phone to draw for, 360x640 has to work, everything up to a tablet must not break. A square is never smaller than 40 px to the thumb. Safe areas at the top and the bottom.
- Reduced motion (`Stage.calm`): the same pictures, no shaking, no flashes.
- 60 pictures a second on a middling phone: what stands still is painted once.
- **The battery.** 60 a second is the most, on a glass that could show 120 as well. A second and a half after the last thing has happened (no thumb, no film, nothing flying, Eddie done with his hands and his sentence: `Cine.stall.still`) every second picture is left out, on a phone that has already given up pixels after 0.8, under an open sheet after 0.4, on the map after 12. But only as long as nobody can see it: the stage measures how far the fastest thing on the glass goes (`Stage.measure`, `Stage.drift`), and between two pictures that may be 3 CSS pixels, 4.5 on a phone that is hot, 6 under a sheet, where it is dark. As soon as something is faster, all 60 are there. Every third picture is enough after half a minute, or under a sheet, if hardly anything moves. Under a full screen of paper nothing is painted (`doze` in src/game.js, `Stage.rest`). Any touch brings the 60 back at once. A picture that is painted into a canvas of its own and only then laid on the stage does not count as moving, whatever happens inside it.
- **A slow phone shows fewer pictures of a film, not the same ones in slow motion.** The clock goes as far as the frames of this phone usually lie apart (`far` in src/gfx/stage.js, up to 140 ms); a single late frame still counts for 50 ms at most, so nobody misses what he was waiting for.
- **The same goes for what moves outside the stage.** A canvas of its own on a sheet of paper asks `K.pace()` for its clock and never `performance.now()`. Whoever leaves with a movement out of the stylesheet is taken off the page by `K.off` (or waited for with `K.over`), when that movement is over: Safari begins it a picture or two late, and a `setTimeout` as long as the movement cuts off its end.
- **Films count.** The governor watches the page and the films apart: if a film keeps coming late, the picture gets a little less fine (never below `FILM`) the next time nobody is looking. If the frame after a piece of work for later comes late, the next piece waits for one frame (`winded` in src/game.js).
- **Chrome says nothing about an iPhone.** There the brush is what costs, not the script: count fills, points, clips, new canvases and above all what is read back (`getImageData`), and measure in WebKit (tools/webkit.mjs).
- **What does not change is painted once.** A rigid part of somebody (hat, face with a shut mouth, coat, sleeve) is an `F.sprite` and is stamped; it is painted live only while it bends. Settled marks, lines and signs are one picture with the page (`src/gfx/board.js`). Many small shapes of one color are one fill, but never mirrored or twisted ones in one path: where they cross they would cut a hole. In the close-up of the KO (`BT.Ink.close`) a stamp that would be stretched is painted once more, as large as it is seen. While `Ink.dry` is on (somebody only wants to know what a picture needs) no stamp paints itself.
- **Pictures are made before they are needed, one a frame while somebody is looking** (`Scenes.work` in src/game.js): the boss's film while the student still talks (`rehearse`), Eddie's stall while the map lies there (`Cine.stall.ahead`), the two big sheets of GO! in the quiet of the fight (`Go.ahead`), the rooms behind the doors as soon as the portraits are done (`Cine.map.sitting`). A new film needs the same, or its first frame is its slowest.
- While a film covers the glass the panel is painted once, by whoever covers it (`Hud.late`, `Go.covers`). A mark that grows or shrinks takes the nearest size there is (`px` in src/gfx/marks.js).
- **A picture that breathes must not be painted anew for every size.** `Icons.draw(.., { grown })` says how much it is stretched just now; `Look.X/O` do it by themselves; `Marks` goes in steps. If a screen makes new canvases while nothing happens, that is a fault.
- **A number that climbs is made of single digits** (`card` in src/gfx/go.js): the ink block of every digit is one picture in steps of a quarter, and the face is written on top. A picture for every number was thirty new canvases in one long GO!.
- **Many of one color are one fill:** `F.lines` for a fringe, one path with many arcs for steam. They have to run the same way, or they cut holes into each other.
- With both sliders at zero there is no sound engine at all: no instruments are made and the speakers are off. `S.later` remembers the song.

- **A show of a boss's knickknack** (`src/gfx/feats.js`) keeps its big pictures only while the fight lasts, and draws anew only what bends.

## Safari
Its brush is another one than Chrome's (CoreGraphics), and no machine but Apple's has it. What follows was read in WebKit's source for Safari 15.4 to 27.3. `node tools/like-safari.mjs -- node tools/film.mjs ..` puts a canvas that does the same in front of any picture tool and lists who made such a call.
- **A `drawImage` with a source stays inside its picture**, roundings included. Otherwise Safari 15 paints nothing, and 18.4 and later stretch what is there. `level()` in src/core/util.js cuts it there; do not lean on that in a loop.
- **A picture that will be turned has an empty pixel all round** (`F.sprite` does that by itself if its box is roomy enough). iPhones and iPads paint pictures without a soft edge, so an edge that is full gets stairs. A shape that has to be full to the edge is a path.
- **Strips overlap by a whole pixel of the glass**, half a CSS pixel at least: every strip is put on whole pixels there.
- **`textBaseline` is `alphabetic`** and the height is reckoned from the size, as in `Hud.text`. `middle`, `top` and `bottom` go by whole units of the font in Safari, and a word that is written small and then enlarged sits at the wrong height. `level()` puts `middle` right for our own fonts and only for those: a new font needs its number in `MID`.
- **Nothing on the stage is rubbed out** (`clearRect`, `destination-out`, `copy`): Safari does not know `{ alpha: false }`, and the page shows through. In a layer it is fine.
- **Not there, or late:** `filter`, `fontKerning`, `textRendering`, `contextlost` and the `loadingdone` of `document.fonts` never; `roundRect` from 16, `reset` 17.2, `letterSpacing` 18.4 on. We use none of them; whoever does has to have another way.
- **A canvas is no larger than 4096 x 4096 pixels altogether** (iPhones before 18.4).
- **Nobody calls `decode()` on a picture**, and no `<img>` that is painted on a canvas as well says `decoding=async`: while Safari unpacks a picture on the side, `drawImage` paints nothing and says nothing (WebKit's `BitmapImageSource`, `isPendingDecodingAtIndex`; 23 of 23 faces). To have it unpacked early, paint it once, very small. `tests/words.js` watches over it.
- **Letters are bolder on a Mac** unless `-webkit-font-smoothing: antialiased` says no (`css/fonts.css`). A canvas that is not on the page does not hear of that: `slim()` in src/core/util.js puts it there for the moment in which it is given its font.
- **Reading pixels may be refused** (`InvalidStateError`, on a Mac without a working graphics chip, where ordinary canvases stay dark as well). `plain()` in src/core/util.js asks once at the start. Whoever reads pixels does it with `Ink.peek`, which gives null instead of an error, and has something to show for that.

## Where things are
`Stage.view`, all of it in CSS pixels of the stage, worked out once for every phone (`Stage.layout`, pure): `W H` · `top` the bar with their name ends here · `desk` the far edge of the desk, the paper begins · `grid` how wide all the squares together are, `x0 y0` their upper left corner: the same whatever lies there, 3x3 to 7x7 · `stripY` the panel begins, `strip` how high it is (safe area included, `safe.top` `safe.bottom`) · `tall` a phone with room to spare · `z` 1 on every phone, up to 1.6 on a tablet: the head and the panel are drawn in units of W / z.
A frame, from the bottom up: the room, whoever sits there, `Board.draw`, their hand, `Board.over`, `Hud.draw`, `Go.draw`, whoever explains. While `Go.covers` the film paints all but the panel itself (it calls `Board.draw` too), and it writes their mood straight into `stage.act.s`; the director goes on from there.

### Lying across
A computer, a tablet or a phone that is turned: `Stage.layout` lies across (`view.side`) as soon as the glass is 540 wide and 1.25 times as wide as high. Everything upright stays exactly as it was; whatever is different across asks `view.side`.
- **With room** (`view.tall`): the bar with their name along the top, them on the left, the page on the right, the panel along the bottom. **`view.short`**, a phone held sideways (less than 600 high): the page as high as the glass, them on the left with everything you carry in two rows below, the buttons in a column (`view.col`) at the edge with GO! under the thumb. `view.flip`: the same in a mirror, for a left thumb (only across does the stage know which thumb it is: `Stage.lefty`)
- New in the view, upright as well: `pl pr pt pb` the edges of the paper, `pcx` its middle (across it is not `cx`, which is the middle of them) · `hero` [x, y, w, h] the window through which one sees them and their room · `foot` where that window ends at the desk. On a phone across `desk`, on which they stand, lies a little below `foot`, so that their eyes are never behind their name. Whoever asks "is this still visible" means `foot`, whoever puts somebody on the desk means `desk` · `z` can be up to 3
- `Stage.onTurn((view, was) => {})`: after the glass has been turned, or has got another size while it lies across. The canvas needs none of this, it is drawn anew every frame; it is for whatever was built once: sheets, pictures of a whole screen
- `Stage.ui`: the stage for everything that is HTML. Across all of `#ui` is `z` times as large (`--z`, `--ui-w`, `--ui-h` in css/game.css), so a button is 56 high in there on any glass. Whoever builds something in `#ui` asks here how much room there is, never `Stage.view`. `K.spot(e)` and `K.rect(el)` (src/ui/skin.js) turn a finger and an element into these units. `Stage.grain()` is how many pixels a picture in there needs for a unit
- `<html>` has the classes `side` and `short`, for the stylesheet. In Safari also `zoomed` as long as `z` is not 1: there `#ui` is larger by `zoom` and not by `transform`, because WebKit paints a layer in its small size and enlarges the finished picture, and all letters were soft. So never ask `getBoundingClientRect` in there and divide by `z`: `K.rect(el)` and `K.seen()` know what this browser answers in
- `UI.ask({ turn: true })`: the sheet is built again when the glass turns and comes back as it was; or a function that moves things itself
- `tests/wide.js` measures all of it on 26 sizes of glass, for both hands: nothing lies on anything else, every place belongs to one thing, their eyes are free

## Light
`Light.set(moment)`: 'write' 'choose' 'go' 'hit' 'them' 'theirs' 'boss' 'flat'. `Light.lit` (the board says so): the page keeps its evening in 'write' and 'them' as well. `Light.step(dt)` once a frame (the director does it). `Light.page` 0 white paper .. 1 evening .. `Light.marks` how far marks that do not matter now step back. `Light.on(name, ..)`, `Light.since`, `Light.C`, `Light.shade(what, k)` as before; 'room' and 'foe' are always in full light.

## Board
```
Board.open(run | null)        the page of run.duel lies on the desk as it stands. null: an empty desk          Board.sync()  snap to the truth          Board.wrong() -> []  strings: what on the paper disagrees with the rules
Board.play(event) -> Promise | undefined      everything on the paper: page turn plan mark more kind lit hold clear soak reel his full rub flip move shut unshut shatter signs omen special frog, spark and pop with r and c.
                                              Resolves when the next may begin, the picture keeps moving. A mark takes 0.12 s until the next may begin, a hand that writes 0.2
Board.rest({r,c} | null, what)   your next mark lies there in pencil, not yet written: at once, and with what (R.whatif, and red: the pencils that would still be open) the lines it would light and what it stops
Board.threat(on)              a finger rests on HOLD: the red pencils jump
Board.caret({r,c} | null)     the square a mouse or the arrow keys are on     Board.nudge()  nothing lies there yet: the sheet hops     Board.deny(r, c)  a tap that cannot count: the mark that is there shakes its head
Board.targets(list | null, {id})  Board.pick(x0, y0, x1, y1)      where a gadget may go, and which of these a tap or a swipe means
Board.at(r, c) -> {x, y, size}   stage pixels, the middle of the square          Board.hit(x, y) -> {r, c} | null          Board.where() -> {x, y, w, h, tilt}   the paper, x and y its middle
Board.count(part)             one part of a GO! is being counted (go.parts): that X answers          Board.hide(cells)  these X's are in the air: Go draws them          Board.photo() -> canvas  the page as it stands
Board.glyph(g, kind, x, y, size, {col, v})       a mark as it looks on the page, for the panel, the case, the shop
Board.draw(g, t, dt)  Board.over(g, t)   under and over their hand          Board.busy  Board.speed  Board.sound
Board.grab  a thing that moves something from here to there takes two taps, and that was the first          Board.free()  between two fights: every canvas goes          Board.warm() -> bool  paints one picture ahead, while nothing happens
```
The page is square and as large as the width allows, from 3x3 (squares of 120) to 7x7 (51). The first page of a new size is unfolded: a boss brings it (`page` with a size the last fight did not have). A full page is turned over, and the soaked squares come through from the back, a layer lighter: that is a small moment of its own.

## Hud
```
Hud.sync(run, soft)  Hud.play(event) -> Promise | undefined      all events are safe
Hud.count({ink, press, damage, stage: 'ink'|'press'|'slam'|'gone', part, k})      Go counts, the two boxes show it: INK climbs with every X, PRESS jumps with every line, a knickknack that adds something hops in its slot and its number flies into the box it adds to,
                              what multiplies lands on PRESS with a bang. At 'slam' both boxes crash into one number, and in that frame it belongs to Go. Until the `hit` what has been counted hangs in yellow on their health
Hud.ask = true                a decision is waiting: HOLD and GO! are awake. GO! is awake before you write as well, as long as something is lit          Hud.armed = id | null   that gadget is being aimed
Hud.weigh()                   something has changed the page and no event has said so: the numbers count again (R.worth)
Hud.dream(q | null)           a mark lies there in pencil: the panel says what it would be worth, and HOLD or WRITE is awake          Hud.land()  it is your turn and nothing moves
Hud.resting  Hud.tell(that) -> {name, text}      what the finger is on, and what it is about to do, in whole sentences. The screen reader reads the same
Hud.press(x, y) -> bool, Hud.drag(x, y), Hud.release(x, y) -> action | null      false: nothing is there, the tap is yours ("hurry")
   {kind:'go'} {kind:'hold'} {kind:'mark'} {kind:'knack',id} {kind:'use',id[,x,y]} {kind:'pocket',id[,x,y]} {kind:'hearts'} {kind:'foe'} {kind:'menu'} {kind:'sum'} (a tap on INK x PRESS: what the number is made of)
Hud.say(line, {mouth}) -> Promise      what they say: a small paper bubble beside their head. null: they stop          Hud.band(small, big) -> Promise   an announcement across the picture; `omen` does it by itself
Hud.spot(what) -> {x, y, w, h}   'go' 'hold' 'ink' 'press' 'hearts' 'hp' 'mark' 'foe' 'menu' 'chart' (the map) or the name of a thing          Hud.draw(g, t, dt)  Hud.busy  Hud.speed  Hud.nudge()  Hud.thump()  Hud.wrong() -> [] like Board.wrong          Hud.zones() what a keyboard and a screen reader can touch
```
What the panel says without a word: the yellow on their health is what GO! would take; all of it, and GO! turns into KO!. A boss shows the round he is in and a small mark for every round to come. HOLD says nothing as long as it costs nothing; if a red pencil is still open it says what it costs, in red: `-3` and a heart, because then they hit you before you strike. With few hearts left the heart beats, and nothing else does. Your mark stands beside the panel only when there is something special in your pencil case: what you write now, and small beside it what comes next. A knickknack sleeps in its slot until it does something; a gadget that can be used now lies on paper, its number of uses on it. A tap on a thing shows its small card (`UI.peek`, src/ui/card.js).
Under their name: their trick, one short line (`twist.short`), and when a boss has announced something, that, in ink on a strip of paper.

## Go
```
Go.play(events, stage) -> Promise     GO!: from `go` to `reel` or the last event before `turn`, `choose`, `mark` of theirs, `phase` or `win`: count, cut, land, what comes back, the next link. A `hit` without a `go` (a cushion, a metronome) as well. stage: { run, act, face, boss, hurry() -> bool, sfx, shake, say(event), play(event), then }
                                      play(e): this happens now (page, panel, their health, their face, the buzz): call it for every event of the list in its moment
Go.theirs(events, stage) -> Promise   `his`, `hurt`, `clear`: three O's hit you. It comes out of the page at the glass and at your heart, 0.9 s
Go.down(events, stage) -> Promise     the blow that ends a round of a boss: he gets up again, bigger, 1.6 s          Go.out(events, stage) -> Promise   the final blow, 3 s at most: `win`
Go.draw(g, t, dt)                     on top of everything          Go.busy  Go.rush()   a tap: faster; a second one: straight to the end, nothing lost
Go.hand                               true: their hand is in the film, nobody else draws it          Go.clear()   when the page is out of sight
```
**An attack** is a row of held pictures (`BT.Epic`), and only your ink is alive in them. Counted on the page and in the panel; then the light goes out and the whole glass, bar with their name included, is ink on paper: a breath. The stroke goes across the face in the direction the line had on the page. CONTACT: the page is turned over, black with bone lines. The number falls on it, and the sheet jumps under it, more with every blow. Every stroke is drawn, not painted: one flat blue, two darker streaks, and an end that splits into clean tongues. From then on every line, every link of a chain and every time round of the eight washes one more flat colour over everything, them included, out of the place that was hit with a wet blue edge: dark, hot, bright, out of their own palette (`Epic.dyes`, never one your blue would drown in). The number stands on the page in your ink; when the next one comes it is struck out and goes up into the corner. Then the world comes back out of the stroke, and the head flies. One small blow by itself stays ink on paper; a big one by itself (a third of their health, or the end) brings one colour.
**When colour comes.** Classroom and student are black and white. When they have lost three quarters of their health one shape in the room turns (`Epic.colour`, `s.flood`), and nothing else until the last blow: with GO! all of it is there at once.
**The final blow** close on the face, in the dark and in black and white; the first stroke says TIC and brings their hot colour, the second TAC and the bright one; that colour stays for half a second of nothing (the owner: no ink on paper in between, it flashed white); and then the picture falls apart along the X, GO! stands behind it in every colour they have, and they leave in their own way (`dying`). The player may give each stroke with a tap; otherwise they come by themselves.
**Three O's** turn the whole glass black and red for a quarter of a second, and what it has cost stands on the page in red. **A boss gets up** out of the dark, and his colours run out of him over everything.
Rhythm, from the thumb to the next turn: a small GO! 1.2 s, a big one 2.6, every link of a chain 0.6 and shorter, the final blow 3. A new colour at most four times a second, light and dark change places at most once. With less motion (`Stage.calm`) the same pictures, held, with hard cuts.

## Whoever explains
`UI.tutor.draw(g, dt, run, on)` (src/ui/coach.js), once a frame after everything else; `on`: it is your turn, nothing moves and no finger is down. One strip of paper, eight words at most, and a crayon arrow beside the thing. Each idea comes once in a lifetime, in the moment it matters: write an X · three in a row: GO! · INK x PRESS · a red pencil: write there first · HOLD for a second line · soaked squares hit harder. Any touch puts it away. What somebody has been told is in `UI.meta` as `notes`; `notes: ['all']` keeps it quiet for good.
Kindergarten is a fight like any other against a run of its own (`UI.kinder()`, `run.toy`), against Timmy, and there he explains instead (`UI.tutor.lesson`). What he says lies on a sheet of paper under him and stays until it has been done, or until somebody taps where there is nothing to do (`R.teach`). `Stage.talk = true` gives an upright phone room for that sheet between him and the squares (`Stage.view.note`); across it lies at the foot of his window. The order is his (`STEPS`, `R.lesson` in src/rules/detention.js), the words are `R.WORDS.kinder`: three in a row and GO! · HOLD and a second line · INK x PRESS · his three O's, and how to stop them · a larger page, lines anywhere, four in a row.

## A turn, seen by the director
1. `turn`: the mark is dealt, the red pencils appear. `Light.set('write')`.
2. A tap on a square puts your next X there in pencil, and nothing has happened yet. GO! and HOLD write it (`R.place`) and do what they do, in one scene. If nothing would be lit, WRITE is in HOLD's place and only writes it. Tapping while things move leaves the X there in pencil; a GO!, HOLD or WRITE that came too early is done as soon as it can be. If something is still lit from before, GO! without an X in pencil costs no mark.
3. Nothing lit: they write, 0.35 s, back to 1. Something lit: `choose`, `Light.set('choose')`: GO! or HOLD.
4. GO!: `Go.play`; they are reeling and lose their turn (`reel`): dizzy, no O, back to 1. The stars go round their head (`drawDizzy`, one ring for every head that Doodles sees) until their next turn begins. HOLD: they write, and they look at your line while they do.
5. Three O's: `Go.theirs`. Their health is gone: `Go.out`.
A turn without a decision is over in 0.6 s after the tap. As soon as everything has come to rest the director asks `Board.wrong()` and `Hud.wrong()`; what comes back is trouble (`BT.Game.trouble`, read by the test players) and is put right with `Board.sync()`.
Taps: a tap puts the X there in pencil, another square moves it, a tap on it takes it away, a finger that slides takes it along. On a computer: arrows and Enter, G, H or W, Escape for the menu. Nobody ever drags anything through marks.

## The poster
The title is not on the canvas. It stands in index.html as a drawing, it is there in the very first frame, and it writes itself while everything else is still on its way. Three files share it:
```
index.html          BT.poster    the drawing, where things go on this phone (lay), the writing, the discs and the thumb on them. Whatever moves is set from one place: paint() reads S and nothing else.
                                 S.k how much is written, 0..1 (1.3 s) · S.gap how far the discs are apart, 1 at rest · S.iris how much the black has swallowed. wish: what was pressed before the game was there
src/cine/title.js   Cine.title   what it needs the game for: the beat, the line under GO!, go() the way out (0.25 s, then nothing is left but night), enter() the way back. ask({line, does, names}) says what the words do
src/ui/menus.js     UI.title     what they mean, and what is worth a line. One line, never two: the rest stands on the sheet behind its word
```
Under it the canvas is night, and whatever GO! leads to is painted already (`title()` in src/game.js). `go()` resolves when it is dark; the next scene calls `Cine.title.leave()` as soon as there is something to see, and may be touched within 0.6 s. A sheet that opens takes the night away as well.
The scripts are sent for at once and read one by one, at most one a picture while it writes (the end of index.html). `BT.late.first`: Kindergarten can begin, and for somebody new GO! is good. `BT.late.here`: everything is there. A file that does not arrive is sent for again (five times in about five seconds), and a file that stumbled because that one was missing is read once more after it; so every file has to bear being read twice. Safari remembers that an address failed and never asks for it again, hence `?again=1`. `node tests/lost.mjs` loses files on purpose. What has to be there for Kindergarten stands above src/game.js in the list.
With less motion it stands from the first frame, and GO! is a cut. Sounds: `clock_tic` and `clock_tac` for the strokes, `blocked` when the discs meet, `go_press` and `go_fly` for GO!.
A tool is in when `BT.poster.answer` is set. `BT.poster.go.click()` presses GO!, `BT.Cine.title.up` says whether the poster is still there.
