# Notes of the first playtesters (December 30)

The owner: "Swarm these issues and suggestions but do not implement anything new without my go ahead."

## Repaired
- **Brick, "Shh"**: a finger that stands up and a thumb that sticks out show their inside, so no letter and no nail (`fist` in `src/subjects/brick.js`).
- **Beanstalk and Newton**: at A+ the X fell, its square was free again and got another one, and so on: 45 X's from one HOLD on 7x7. One X for a square now. The Fountain Pen did the same with its gap.
- **Move in the bag**: `R.shift` counted places in the stored list and not in the bag, so with a taped pair or the key some things did not move. The button stays under the finger. `tests/bag.mjs` presses it.
- **The Photocopier** read the same stored list and could copy its left neighbour. It goes by the bag now.

## Works as the rules say, nothing changed
- **Master's Brush and the red pencil**: a red O needs both of its O's. Paint over an O that all of them share and they all go, the others stay. 18,000 strokes tried.

## Decided by the owner and built (docs/handoff/OWNER.md has the words)
- **The order of the count** stays as it was: adding always comes before multiplying, wherever things lie, so the count is the best there is (strictly from left to right: days won fell from 37 to 26 % with Last Straw and Grudge Book). "Show your work" shows it step by step.
- **Eddie's stalls**: no numbers, doors above a floor, shoes. **Napoleon**: all fire, as fast as before. **The map**: three new scribbles.
- Not built because the owner said no: an arrow to the left in the bag, a help page.

## Waiting for the owner
- **Kindergarten**: a new lesson is built, but not in the game. The owner plays it first, in an artifact of its own ("Before implementing anything, send me a private artifact with just the tutorial"). It is `drafts/C-kindergarten-lesson.patch`, made for this commit's parent (`git apply` it on a branch of your own).
  - What the owner asked for: Timmy explains, simply but well, and what he says stays until something has been done about it. Three or more in a row light up, GO! hurts them. HOLD, more lines, more damage. A 4x4 page: lines work on larger pages, anywhere. He writes O's only where it is about them: his three hurt you.
  - How it is made: `STEPS` and `R.lesson` in `src/rules/detention.js` (what there is to say, where the arrow goes), the words are `R.WORDS.kinder`, the sheet between him and the squares is `UI.tutor.lesson` in `src/ui/coach.js`, room for it is `Stage.talk`. `tests/kinder.js` proves it, `node tools/lesson.mjs OUT.jpg --who good|early|blind|wild` makes a picture of every sentence, `bun tools/testdrive.js OUT lesson` builds the artifact with nothing but the lesson.
  - Left out on purpose, because the owner did not list it: INK x PRESS, soaked squares, special marks. The first two still come as short hints in the first real fights.
  - When it goes in: `tests/detention.js` (the four tests about Timmy) and `tests/items.js` (the bot has to know that he waits for a tap) still describe the old lesson, `tools/first.mjs` can go, and so can the drafts A and B.
