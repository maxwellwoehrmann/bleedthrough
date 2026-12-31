# Notes of the first playtesters (December 30)

The owner: "Swarm these issues and suggestions but do not implement anything new without my go ahead."

## Repaired
- **Brick, "Shh"**: a finger that stands up and a thumb that sticks out show their inside, so no letter and no nail (`fist` in `src/subjects/brick.js`).
- **Beanstalk and Newton**: at A+ the X fell, its square was free again and got another one, and so on: 45 X's from one HOLD on 7x7. One X for a square now. The Fountain Pen did the same with its gap.
- **Move in the bag**: `R.shift` counted places in the stored list and not in the bag, so with a taped pair or the key some things did not move. The button stays under the finger. `tests/bag.mjs` presses it.
- **The Photocopier** read the same stored list and could copy its left neighbour. It goes by the bag now.

- **Letters missing in words** (AKE I, BLUE SCREE): never seen here, in 14,000 words and three browsers. What could make it last is gone: letters are no longer kept as pictures (src/gfx/type.js). And a cause that was there to see: where the health bar is empty the name was dark gray on dark gray, so its last letters looked missing. It is as bright as the number now (src/ui/hud.js).
- **Drawings**: Dash's sweatband sits on his forearm, Mona Leer's and Molly's thumb is behind the hand, Percy's and Newt's apple lie on something in the wide version.

## Works as the rules say, nothing changed
- **Fountain Pen**, grade B: it fills two gaps before every GO!, 18,000 X's tried. It answers to the X that is being written, so a gap that was there before stays; one X that closes two gaps takes both at once; and the count starts again with GO!.
- **Master's Brush and the red pencil**: a red O needs both of its O's. Paint over an O that all of them share and they all go, the others stay. 18,000 strokes tried.

## Decided by the owner and built (docs/handoff/OWNER.md has the words)
- **The order of the count** stays as it was: adding always comes before multiplying, wherever things lie, so the count is the best there is (strictly from left to right: days won fell from 37 to 26 % with Last Straw and Grudge Book). "Show your work" shows it step by step.
- **Eddie's stalls**: no numbers, doors above a floor, shoes. **Napoleon**: all fire, as fast as before. **The map**: three new scribbles.
- Not built because the owner said no: an arrow to the left in the bag, a help page.

## Decided by the owner on 31 December, and built
- **Keywords while picking**: press and hold a card (desk and Eddie's counter), and a slip says what every lettered word on it means (`D.words` in `src/ui/desk.js`, `long` of `T.button` in `src/gfx/paper.js`). It stays when the finger goes, until the next touch, and chooses nothing. Upright it lies where that card can still be read, across it hangs from the top. A Glossary tab on the desk was the other draft: not wanted. Nobody is told yet that one can hold. `tests/keywords.mjs`
- **Fountain Pen**: the rule stays, and the card says that a new X sets it off.
- **Percy**: his raised arm seemed to have two elbows, because arm and side were one long hose with a shadow across it. Now the jacket is one piece as far as the shoulder, the arm comes out of that (`shoulder`, `sleeve` in `src/subjects/percy.js`), and his flank lies in the dark under it.

## Waiting for the owner
- **Kindergarten** has a new lesson, and it is in the game. Left out on purpose, because the owner did not list it: soaked squares and special marks. The first still comes as a short hint in the first real fights. `bun tools/testdrive.js OUT lesson` builds an artifact with nothing but the lesson.
