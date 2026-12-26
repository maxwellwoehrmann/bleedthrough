# The numbers of Tic Tac GO
The workshop is `/tmp/claude-0/s/781754106773/scratchpad/wave12/go`. Plain JavaScript; the rules run in `bun` (`tests/load.js` loads them). No commits, no installs, no network. Read first, completely: `../OWNER.md` (the law), `docs/HEART.md` (the rules, **the count has just become simpler**, see below), the head of `src/rules/fight.js` and of `src/rules/trinkets.js`, `src/rules/tuning.js`. Then `../_w/me/reports/*.md`: what the makers of the knickknacks and the people have measured under the old count, and what bothers them.

**What is new since those reports (00:20 UTC):**
1. INK: every X counts **once**, in the first of its lines (before: once in every line). PRESS: every line by its length, and **+2** for every X on a square that is soaked right through (before +1, in every line). So a three is 30, a cross 100, a four 120, a five 300, a three on soaked paper 630.
2. The stroke of a GO! soaks the **whole** row, column or slanted line it runs over, one layer (before: only the squares of the line).
3. They never finish a line that was not pencilled in red. A line in which every X stays goes off twice at the most. `S.more` gives nine marks a turn at the most. They block squares, corners and dots too, if you have the knickknack for it. `R.risk` plays HOLD on a copy and is exact.
Why: before, "HOLD until it kills" beat everything from 4×4 on. Now whoever GOes at once, at two lines, at three, or only to kill loses about the same hearts on every size of page (`bun ../_w/me/upto.js 4 700 40` shows it). **That must stay so**: GO! or HOLD has to depend on the page.

**The owner:** "the balance is a bit off. either you win the entire game or lose the whole game. trying to find the balance that slay the spire strikes ... there needs to be more tension" · "no one-shots, no scratches, not super healthy the whole time" · "being limited to 5 knick knacks is great, and makes the player need to truly think about what they pick" · "more knick-knacks related to cool powers ... versus only knick knacks that add numbers" · "It was strong, but felt fun and good to get combos with. We want to lean into that feel-good feeling while still being fair" · simple early, crazy late · unique playstyles.

**fight.js, page.js and run.js belong to the art director.** They are fast enough (a whole fight on 5×5 takes 40 ms, a day about a second or two). If something is wrong in there, write it into your report and into `../_w/screen-notes.md` (append one line), and work around it in your own copy. Several of you work at the same time, each on his own files. The machine has four cores for everybody: never more than two processes of yours at a time, each no longer than two minutes, and write what you have after every step.

**One yardstick for everybody: `bun tools/ten.js`** (its head explains it; `--all common --grades 0,1,2,3 --n 5`, `--knacks a,b,c --grade 1`, `--foe biology --boss`, `--marks star`, `--kit frog`). It asks: how much health does somebody beat in ten turns, playing it the way that suits it best? *strength* is that health, divided by what somebody without anything beats. And it shows what a normal fight costs in hearts, with and without. Without anything: 3×3 114 health and 2.4 hearts, 4×4 520 and 5.7, 5×5 571 and 8.6, 6×6 652 and 13.7, 7×7 715 and 18.9.
**What a knickknack should be worth** (5×5, and not very different on 4×4 and 6×6; on 3×3 it may be less, never more than half as much again):

| | C | B | A | A+ |
|---|---|---|---|---|
| common | 1.25 to 1.5 | 1.6 to 1.9 | 2 to 2.5 | 2.6 to 3.5 |
| uncommon | 1.4 to 1.8 | 1.8 to 2.4 | 2.4 to 3.2 | 3.2 to 4.5 |
| rare | 1.7 to 2.2 | 2.2 to 3 | 3 to 4.4 | 4.4 to 6.5 |
| mythical, trophy | 2 to 3 | 2.8 to 4 | 4 to 6 | 6 to 9 |

Something that saves hearts instead: a quarter of the hearts of a normal fight at C, up to two thirds at A+ (common), a third to three quarters (rare). Something that is both sits a little lower in both. Something that pays candy is measured in candy (a Class pays 5, a common thing costs 9). A thing that only shines in the right hands may be 1.15 for the yardstick's player if it is in its band for one who plays for it (say how you know).
**Together:** three things of one way of playing at B should multiply (1.5 × 1.5 × 1.5 or a bit more), never explode. The strongest trio at A+ you can find should stay under 60, and there should be many good ones, not one.

**Your report** is read by the art director only: tables, what you changed and why, what still bothers you. No praise.
