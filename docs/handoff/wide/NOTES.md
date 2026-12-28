# The game on a wide screen

**Decided on December 28:** a fight on a computer looks like `sketch-3.jpg`. Of three sketches the owner said: "Sketch 3 is the best one." Built the same day, for the whole game, and for a phone that is turned on its side as well: "I also want when I turn my phone sideways that it switches to the wide version." Held upright nothing has changed.

![sketch 3](sketch-3.jpg)

- The boss fills the screen behind everything, his face in the left half. The page lies in front of him on the right, larger than on a phone
- His bar runs across the top, what he does stands under it. Map and menu are at the right end
- One strip at the bottom: heart, candy, five knickknacks, two pockets, then INK x PRESS, HOLD, GO!. Only the right part of it turns yellow
- When the mouse rests on something you carry, its small card says what it does

The sketch is the real game with other positions: `sketch-3.js` has all of them for 1280x800, and `try.py` builds a copy of the game that uses them.

The sketch was drawn before the game could do it. What was built is in `docs/STAGE.md` (Lying across), and differs from the sketch in one thing: the page does not lie in front of the boss but beside him, so his hands and attacks never cover a square.

## How it is built
- **One stage, two layouts.** `Stage.layout` decides by the shape of the glass alone. There is no setting. A turn is only another size: nothing is loaded again, and a fight, a film or an open sheet goes on where it was
- **With room** (a computer, a tablet): everything of yours in one strip along the bottom. **Short** (a phone on its side): the page as high as the glass, the buttons in a column under the thumb, the rest under the boss
- **The size that counts most** is about 896x350 and 808x350 without safe areas: the owner plays inside the Claude app, whose bar stays on the glass when the phone lies across
- **Every screen has a form of its own:** the title (`index.html`), the map (the day from left to right), Eddie's stall, the desk, study hall, events, the bag and the menus, the endings, the report card, GO! and the last blow
- **A row of your own things gets the width of the glass** on a short one, and no button stands beside it. In study hall up to ten of them stand in a row, each at least 40 points wide; then comes a second row, and only then the arrow. The yellow button lies in the corner below them. The black behind the button column is painted over everything, from `B.L.column` on: a screen that wants to use that part moves it out of the glass
- **Left-handed** all of it is mirrored
- **What one reads stays the same.** A turn moves words, it never picks others. The scribbles on the map are chosen for the map of that period (always for one and the same upright sheet, `jotted` in `src/cine/map.js`), the note has the joke about whoever sits there in both positions, and whoever is talking goes on with the sentence. A glass that is too small leaves something out. `bun tests/map.js`

## How to look at it
`node tools/film.mjs OUT.jpg "words" --view 896x350` (or 1280x800), `view:390x844` as a word turns the phone in the middle of anything · `node tools/between.mjs OUT.png --screen stall --view 896x350 -- w1500 s v:390x844 w500 s` for the screens between fights · `node tools/play.mjs --turn` plays whole days and keeps turning · `bun tests/wide.js` measures the layout on 30 sizes of glass

Across a frame of a fight paints about three quarters of what it paints upright (`node tools/webkit.mjs 'kind=boss&who=chemistry&secs=9&period=3' --chrome --view 896x350`), because the boss has the smaller part of the glass.

## What nobody has looked at
- a real phone on its side, a real tablet, a controller
- windows wider than 2.2 times their height stay black at both sides
