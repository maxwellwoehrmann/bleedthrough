# Art bible: Brush noir, upright

**Decided by the owner:** Brush noir, and the game is **built for phones, held vertically** (sideways and on a computer it is the same game). The bar to meet is any boss in the game at 390x844.

## Ink on bone, and colour that has to be earned (1 January)
"I like how the art feels a little more dramatic and how the backgrounds of the students are more filled out. Everything feels more real, dramatic, and impactful." Then, of the demo: "We like the live UI with the new dramatic art. Let's push it to the full game." So, for everybody and everywhere:
1. **The room is full, and it is dark.** Behind everybody there is a whole room, painted to the edges, in large blacks with a torn brush edge. Never somebody in front of an empty wall.
2. **Students and Detention are ink `#14100f` on bone.** With the last quarter of their health one shape in the room turns into their colour (`s.flood`), and only the last blow brings all of it (`Epic.colour`). Bosses have their colours from the start, on much more black; in round two it gets darker and more dangerous, not louder.
3. **A blow drains the picture** to black and bone, only your ink stays blue, and then it is dyed in one flat colour (`src/gfx/epic.js`, docs/STAGE.md).
4. **The page is a pad that somebody has used**: cream `#f7f1e3`, slim strokes, a torn edge, dark boards under it. "I'm not going for ultra-realistic paper nor an ultra realistic painted stroke nor soaked paper."
5. **The title poster, INK x PRESS, HOLD, GO! and the bars of health stay plain**, cut with the knife. They have to be read at once, and the paint lives round them.
6. When somebody's file changes, `tests/faces.js` is red until `node tools/faces.mjs` has painted the small faces again.

## The ladder: one lamp, one loud thing
There is a desk lamp in every picture, and at every moment it stands on one thing. That is lit, the rest is night: ink and one dark colour (on the desk where the knickknacks lie that is the teal of its boards). Nothing is taken away, it sleeps. The owner said why: "it's hard to see what the important things are. we shouldnt remove information, but help direct the player to what is important."

| moment (`BT.Light`) | loudest | then | how |
|---|---|---|---|
| `write` your turn | the page, the only white | the mark in your hand | the room asleep, a slit of light on their eyes, GO a dark sign |
| `danger` they threaten | the square that would give them the page: solid red, its price in hearts on it | their two O's | the page a shade darker, all other marks quieter |
| `choose` HOLD or GO | what is lit, and GO: the same yellow | the red square, then HOLD | the page in evening violet, what GO takes turns yellow on their health |
| `go` it is counted | one number | the X that is being counted | line and button go out: the number has left them. What has been counted goes dark |
| `hit` it lands | the blow, over the whole glass | the number | black and bone, then one flat colour over everything |
| `them` they write | their new O | their face and hand | the lamp swings over, the room stays dark |
| `theirs` they get the page | their line: solid red, cream O's | the bite in your heart | your line goes dark, the page deep violet |
| `boss` something is announced | the words, ink on a strip of paper | the squares they mean | then they shrink to one line under the name |

**Orders**
1. One thing at full strength. Squint before you are done: what is still there has to be the loudest thing on the list.
2. Night is multiplied over the drawing (`Light.shade`), so ink stays ink. Nobody decides for himself how bright he is.
3. Three volumes in the dark strip: awake `#fffaf0`, quiet `#a398ab` (words can still be read), asleep `#3b3444` (shapes only, no words).
4. Yellow `#ffc914` is GO: the lit line, the button, and what it takes off their health. In a fight nothing else is yellow, not a sign, not a shout, not a boss.
5. Solid red costs you something. Blue is you. Everything else on the page is ink, pencil and paper.
6. Every number stands in one place. What a GO is worth stands on GO, never on the line.
7. No pattern beside the page. On it no frames and no hatching: a trick gets a pale tint and one small tab.
8. What sleeps stands still, not even its lines boil. Only the loudest thing may pulse. With few hearts left that is the heart: all red, and GO stands still beside it.
9. The lamp does not fade, it swings: a slanted hard edge, 0.14 s into the dark, 0.2 s out of it. With reduced motion it switches.
10. With every turn somebody holds, what is lit burns a little higher.
11. An empty slot is a dashed thread, no more.

What sleeps keeps its place, and a thumb wakes it: the card of a thing, what a mark does, what the last number was made of, how somebody plays. Some of it wakes by itself: a knickknack when it does something, the pad when it gets thin, a boss's tab when it moves.

**An X that will come through** is carved into the page, dark in the middle, and ink runs out of it, one drip for every page it will go down. On the page below it is the same X, soaked in, fat, with the stain it brought. Nobody has to explain that.

## The poster: the one flat thing
The title is a poster, and the owner has chosen it to the pixel: "We like 4 strokes the most, especially how the Tic and Tac cross and the I of Tic is the cross of the A in tac." It is the only thing in the game that nobody has painted. Behind it everything is brush.
One bar and one circle, and every letter is made of them, the small ones too (src/cine/title.js has the alphabet). Two inks on yellow: blue `#1729b4` is TIC, red `#d3231b` is TAC, and where both lie it is black, `#120c14`, the same black the game plays in. GO! is the ground showing through.
No brush, no texture, no drip, no gloss, no shadow, no rough edge, no gradient, no other sign and no other lettering. Whoever adds paint has lost.
Flat things move flat: bars shoot out and stop hard, circles roll, black appears where blue and red meet. Nothing fades and nothing eases in. When it stands only the two rims breathe, a hair, on the beat.
Small, on paper or in a tab, it is the crossing: `Cine.title.print`, and the icon in index.html.
In the dramatic look the poster is the plain one: yellow to every edge of the glass (the owner has seen it torn off and lying on the wood, and wants it back). The panel under the page and the bar with their health are plain too, cut with the knife (src/ui/hud.js); everything round them is brushed and torn.

## The hand
Sumi brush and dip pen, then flat gouache. Five colors per world, no gradients, no glows, no
transparency haze, no texture photos. Shadow is **solid ink shape**, not a darker color. Light is a flat
cut of the bright color. Contours swell on the shadow side and thin to nothing on the lit side. Dry
brush tails where a stroke leaves. One light direction per scene (from upper left unless the scene
says otherwise).

- **Silhouette first.** Fill the character solid black at thumbnail size: if you cannot tell who it is
  and what they feel, start again.
- **Big, medium, small.** One huge shape, a few medium, tiny precise accents. Never evenly spread detail.
- **Faces and hands carry everything.** Eyes always look somewhere (at the player's last square, by default).
- **At least a third of every frame is solid black.** At least one large quiet area.
- **Funny and frightening at once.** Each boss has one dumb human detail (Zeus wears a "#1 DAD" mug).
- **Always moving, when the lamp is on them.** Boil at 7 fps from `Ink.boil`; plus breathing, secondary motion on hair, cloth and
  props through warp functions; plus one slow, large, unsettling idle every 5 to 9 seconds.

## Two worlds
**The classroom (student pages): pure black ink on paper `#f3ecdc`.** The owner singled out the color
half, so the classroom must earn its place: same graphic violence as the boss worlds with the color taken
away, not a quieter drawing. Big black shapes, a student with real attitude (smirking, scheming, bored
to the point of menace), one good visual joke in the room. The only colors are the player's blue and the
foe's red.

**The boss world: full color.** Ink bleeds out of the page and the subject's world opens. It should feel
like the roof came off. The boss is the student's echo: same hair shape, same emblem, same gesture.

| id | ink | deep | hot | accent | pale |
|---|---|---|---|---|---|
| myth | #120c14 | #0d6a72 | #df3d1c | #ffc914 | #f9ebd0 |
| history | #101426 | #1f3fa8 | #c8102e | #f2b632 | #f6ead2 |
| biology | #0d1410 | #1f7a3a | #ff4f8b | #c7e02b | #f3f0d0 |
| physics | #0f0d1c | #3a2c9e | #e5261f | #7fe0b5 | #f1efe6 |
| chemistry | #0e1210 | #6a2bb0 | #ff7a1a | #8be01f | #eef7cf |
| math | #150a10 | #7d0f22 | #b79ae8 | #f7d774 | #f3ead8 |
| art | #16100a | #1f55d6 | #e0288a | #d9a520 | #f5e6c4 |
| music | #120b1c | #4d1f6b | #e8322e | #e3a21a | #f7efdc |
| gym | #17100c | #1668c9 | #f26a1b | #ffd91f | #fdf3e1 |
| lunch | #1a0f0c | #3f7f6b | #cc2a1a | #e8b21a | #f4ecd0 |
| geography | #0b1418 | #0f7fa8 | #d4652f | #5fa845 | #f3e2b8 |
| astronomy | #07060f | #5a2fd0 | #ff3fa0 | #ffe28a | #dff3ff |
| literature | #0d0d12 | #2c2f78 | #b3122c | #ff9a2b | #efe6d0 |
| drama | #140609 | #a50f2d | #ff8fa0 | #d8f24a | #faf3e3 |
| computers | #05070f | #0a3cff | #ff2f6a | #35f28a | #eef4ff |
| principal | #0c0c0c | #5d6f68 | #d3231b | #e7c58a | #f0eee2 |

Constant everywhere: player ink `#1729b4` / `#0b1470`, foe red `#d3231b` / `#8d0f10`, page paper `#f3ecdc`.

## Upright layout (see `BT.Stage`)
From the top: their name, their health and the one line that says their trick; whoever sits there; the **notebook page**, always as wide as it can be; the strip: hearts, the two marks in your hand or HOLD, GO; under it the pad, five slots, two pockets. Left to right: what you may lose, what you do, what you win. Everything tappable sits in the lower two thirds, 44 px or larger.
Detail and shops open as sheets that rise from the bottom edge. Nothing important within 16 px of the sides or under the notch and home bar. No hover-only information: a tap or a finger that stays does it.
Must hold at 360×640, 390×664 (iPhone Safari with its bars), 390×844 and 430×932. A computer shows the same
upright stage centred on black.

## Type
Everything is written with a pencil, by hand, and can still be read. `Thick` names, numbers, titles: a soft pencil
pressed hard, with its grain. `Pencil` rules text and dialogue, never under 16 px on a phone. Both are made out of
Schoolbell by `tools/pencil.py`. `Hand` (Mansalva) things students wrote. No emoji, no icon fonts: every symbol is drawn.

The ten words a knickknack can be about (INK, PRESS, HOLD, GO!, soaked, line, extra X, O's, candy, hearts) each have
a lettering and a color of their own, everywhere they stand: `BT.Type.KEYS` in `src/gfx/type.js`, cut out by
`tools/keys.py`. On paper `c`, on the dark `n` (class `dusk`). Two taped things that share a word have tape in its color
and a spark. Paper is ripped, not cut: nobody in this school has scissors.

## Drawing with BT.Ink
Shapes are strings of on-curve points `"x,y x,y! x,y"` (`!` = sharp corner). `form(str,{w:[thin,thick],shade})`
is a filled shape with a living contour: `.draw(g, fill, ink, warp)`, `.within(g, fn)` clips shadow masses
inside it. `blot` solid black shape. `brush("x,y,width ...",{dry})` strokes with dry tails. `feather` combs a
shadow edge into light. `hatch` pen hatching. `bristles` hair shine. `puff` clouds. `spatter` droplets.
`Stage.layer(draw)` for anything static. Call `Ink.seed(n)` at the top of your build with a number nobody
else uses. Read `src/subjects/myth.js` before drawing a boss.

## Motion and comfort
Impacts: 2 to 4 frames of hold, then a big overshoot. Nothing eases in slowly when it should hit.
No full-screen flashing faster than 3 per second; `Stage.calm` (reduced motion) turns off shake, flashes
and large warps. Budget: 4 ms of script per frame at 390×844, dpr 2, for world plus boss.

**On 2s** (settings, "Graphics": Normal or Half, "Recommended for slower devices", Normal unless somebody wants it): whoever sits there and their room are drawn twelve times a second
and held in between, as in a cartoon. The page, the panel, the letters, the films of a blow and what one writes stay on ones.
`onTwos` in `src/game.js`; a new mood, a blow or a poke is seen at once. It halves the work of a picture (fifteen fights, phone and
laptop), so a slow phone stays sharp for longer. Leaving out the room instead was tried as well: a tenth, and it costs the look.
`node tools/twos.mjs` asks for everybody: the same picture, twelve a second, no hand cut off.
