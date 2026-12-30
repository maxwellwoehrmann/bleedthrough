# Notes of the first playtesters (December 30)

The owner: "Swarm these issues and suggestions but do not implement anything new without my go ahead."

## Repaired
- **Brick, "Shh"**: a finger that stands up and a thumb that sticks out show their inside, so no letter and no nail (`fist` in `src/subjects/brick.js`).
- **Beanstalk and Newton**: at A+ the X fell, its square was free again and got another one, and so on: 45 X's from one HOLD on 7x7. One X for a square now. The Fountain Pen did the same with its gap.
- **Move in the bag**: `R.shift` counted places in the stored list and not in the bag, so with a taped pair or the key some things did not move. The button stays under the finger. `tests/bag.mjs` presses it.
- **The Photocopier** read the same stored list and could copy its left neighbour. It goes by the bag now.

## Works as the rules say, nothing changed
- **Master's Brush and the red pencil**: a red O needs both of its O's. Paint over an O that all of them share and they all go, the others stay. 18,000 strokes tried.

## Waiting for the owner (drafts in `drafts/`, `git apply` them on top of this commit; only one letter of each)
- **The order of the count**: adding always comes before multiplying, wherever things lie and whether they are taped, so the count is always the best there is. Strictly from left to right could only lose: days won fell from 37 to 26 % with Last Straw and Grudge Book, from 33 to 22 % with Red Button and Megaphone. Recommended: keep it and show it.
- **Move to both sides**: `arrows.patch` (recommended), `pull.patch` (pull a thing along the row).
- **HOLD in Kindergarten**: `A-hold-with-both-numbers.patch`, or `B-hold-and-when-not-to.patch` (contains A, recommended).
- **Help page**: `C-how-it-works.patch`.
- **Napoleon's second round** (icicles and fire at once: the winter of 1812 and burning Moscow): `napoleon-A` all fire (recommended), `-B` all winter, `-C` the fire melts the ice. Measure them on a phone first.
- **Eddie's stalls look like lockers**: `stalls-A` no numbers, `-B` a scribbled 3 on his door only (recommended), `-C` small plates. What one sees under his door changes in one frame when it opens: to be smoothed.
- **"it is awake" on the map** (`corner` in `src/cine/map.js`): "no running", "good luck" or "bring snacks" instead, or one scribble less.
