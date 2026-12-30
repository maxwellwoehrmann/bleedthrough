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
- **Kindergarten** has a new lesson, and it is in the game. Left out on purpose, because the owner did not list it: soaked squares and special marks. The first still comes as a short hint in the first real fights. `bun tools/testdrive.js OUT lesson` builds an artifact with nothing but the lesson.
