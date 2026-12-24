# Art bible: Brush noir, upright

**Decided by the owner:** the *color half* of the Brush noir entry is the look of this game, and the
game is **built for phones, held vertically**. The bar to meet is any boss in the game at 390x844.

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
- **Always moving.** Boil at 7 fps from `Ink.boil`; plus breathing, secondary motion on hair, cloth and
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
From top: name and health bar, opponent, **notebook page** (always as wide as it can be), INK × PRESS and
the total, trinket shelf and candy. Everything tappable sits in the lower two thirds, 44 px or larger.
Detail and shops open as sheets that rise from the bottom edge. Nothing important within 16 px of the
sides or under the notch and home bar. No hover-only information: a long press or tap does it.
Must hold at 360×640, 390×664 (iPhone Safari with its bars), 390×844 and 430×932. A computer shows the same
upright stage centred on black.

## Type
`Display` (Potta One) names, numbers, titles, through the dry-brush text helper on canvas. `Fell` rules
text and dialogue, never under 16 px on a phone. `FellSC` small labels. `Hand` (Mansalva) things students
wrote. No emoji, no icon fonts: every symbol is drawn.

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
