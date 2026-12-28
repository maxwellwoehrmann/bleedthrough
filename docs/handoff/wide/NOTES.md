# The game on a wide screen

**Decided on December 28:** a fight on a computer looks like `sketch-3.jpg`. Of three sketches the owner said: "Sketch 3 is the best one." It is built when the phone version is finished, not before. The phone keeps its own layout.

![sketch 3](sketch-3.jpg)

- The boss fills the screen behind everything, his face in the left half. The page lies in front of him on the right, larger than on a phone
- His bar runs across the top, what he does stands under it. Map and menu are at the right end
- One strip at the bottom: heart, candy, five knickknacks, two pockets, then INK x PRESS, HOLD, GO!. Only the right part of it turns yellow
- Proposed with it, not yet decided: the name of a knickknack, and what it does, when the mouse is on it

The sketch is the real game with other positions: `sketch-3.js` has all of them for 1280x800, and `try.py` builds a copy of the game that uses them.

## What it takes
Nearly everything comes from two places: `Stage.layout` (`src/gfx/stage.js`) and `place()` (`src/ui/hud.js`). What a wide screen needs and a phone does not:
- the page has a middle and a top of its own (`pcx`, `ptop`); on a phone they are the middle of the screen and the edge of the desk
- the room has a window of its own (`hero`), and his left hand lies on the desk, not on the corner of the page (`Figure.corner`)
- the bubble has to stay in the left half (`lay` in hud.js)

## What was looked at
Standing still, as a boss: Napoleon, Zeus, Newton, the Lunch Lady, the Maestro, Mona Leer, Coach Carnage. They fill the picture as they are. **Mona Leer's** right arm lies across the page.

## What nobody has looked at
- the students, and the other bosses
- attacks, transformations, phase two, GO! (`src/gfx/go.js`), the way in and out of a fight. Some of them ask where the edge of the page is (`Stage.pageToScene`: art, chemistry, drama, grout, gym, math, myth, percy, twins)
- the map, Eddie, the desk, the study hall, the events, the bag, the title, the report card: each still needs a wide layout
- wider (16:9, 21:9) and smaller windows, the keyboard all the way through, a controller
