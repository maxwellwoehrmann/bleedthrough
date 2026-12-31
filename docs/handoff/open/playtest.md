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

## Balance, 31 December: measured, decided, built

The owner took the suggestion (a quarter + A), keeps the red pencil for everybody and wants the locks. The locks became simpler: every boss has the key to his own mythical thing (`R.LOCKS`).

The owner and the playtesters find the game slightly easy. Four ideas of the owner, each played by the bot "human" (160 days, the same seeds; give or take 4 points):

| | wins | gets to the principal | ends in period 1 / 2 / 3 / 4 | hearts at the door in period 2 / 3 / 4 |
|---|---|---|---|---|
| as it is | 31% | 53% | 3 / 13 / 8 / 21 | 17 / 19 / 21 |
| a boss gives back a quarter of the missing hearts, not half (`hearts.boss=0.25`) | 30% | 46% | 3 / 12 / 11 / 25 | 15 / 17 / 19 |
| no healing after bosses and Detention | 26% | 39% | 4 / 18 / 14 / 23 | 13 / 15 / 17 |
| they notice more (A: `wit+0.05@1 sees+0.1@1 wit+0.25@2 sees+0.3@2 wit+0.1@3 sees+0.15@3 sees+0.1@4`) | 27% | 43% | 5 / 14 / 14 / 22 | 16 / 18 / 20 |
| nobody sees the red pencil (the bot reckons with how often they notice) | 24% | 43% | 7 / 8 / 16 / 24 | 17 / 18 / 20 |
| no rare and no mythical things but the boss's own (143 days) | 30% | 52% | 4 / 7 / 18 / 17 | 17 / 18 / 21 |
| **a quarter + A** (suggested) | 20% | 35% | 6 / 21 / 18 / 18 | 14 / 16 / 17 |
| no healing + A | 13% | 26% | 7 / 26 / 21 / 17 | 12 / 13 / 15 |
| a quarter + A + no red pencil | 16% | 27% | 8 / 26 / 19 / 18 | 13 / 15 / 16 |

The careful bot (90 days each, give or take 5): 55% as it is, 46% with the suggestion, 37% with no healing + A. `sees` in period 2 (0.35 to 0.4) is lower than in period 1 (0.45 to 0.55): that is where they miss what everybody else sees.

What was built, and is in the public link since 31 December (a quarter + A, every boss's own thing locked until he has been beaten once, after a boss his own and two that are at least rare, his thing in Detention and at Eddie's from then on, the Cootie Catcher), 160 days "human" each, give or take 4:

| | wins | gets to the principal | ends in period 1 / 2 / 3 / 4 | hearts at the door in period 2 / 3 / 4 |
|---|---|---|---|---|
| everything open | 23% | 30% | 6 / 23 / 19 / 20 | 13 / 14 / 16 |
| nobody beaten yet (`--locked`) | 25% | 36% | 6 / 23 / 19 / 13 | 13 / 14 / 17 |

So the locks change what one finds and not how hard the day is. "careful": 55 and 61% (90 days each, two sets of seeds), 57% with everything locked, 58% with mythical things half as often in Detention and at Eddie's: that is not where to turn if it is still too easy for the best; the principal is. First day ever (`--first --locked`, "learner", 120 days): nobody wins, 70% end in period 3 (66 before).

How often one of three is mythical, by period: Detention 0, 11, 26, 39%; Eddie 0, 6, 11, 17%. After a boss: his own always, each of the other two with `trophy` (0.2).

## Seen on the way, 31 December, not repaired
Random fights (a copy of `tests/blind.js` with one knickknack forced in, 1800 of them) found two old ones: with Dominoes against Newton the button promised one link of a chain and there were two (fight 112), and against Napoleon HOLD said 4 hearts and cost none (fight 681). Both are the same without the new knickknack.
