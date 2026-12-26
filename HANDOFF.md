# Handoff: Tic Tac GO (formerly Bleedthrough)

State of December 26, 2026. **Runs from title to report card, but unfinished: numbers are half tuned and tests are partly red.**

## Read first
1. `docs/handoff/OWNER.md`: the owner's direction in their own words. It is the law. They rejected twelve redesigned cores: do not reinvent the core.
2. `docs/HEART.md`: the exact rules. 3. `README.md`: how to run and how it is built. 4. `docs/CONTRACTS.md`, `docs/STAGE.md`: events, and who draws what.
5. `docs/handoff/screen-notes.md`, `reports/`, `briefs/`: what the makers found. Paths under `/tmp/...` in there were a temporary machine: `wave12/go` is this repository, `wave12/_w`, `look`, `strike` mostly are in `docs/handoff/`.

## The game
One X a turn, then their O. The page stays. 3x3, and every boss brings a bigger page, up to 7x7. Three or more in a row light up. GO! hits for INK x PRESS and they lose a turn; HOLD gives them theirs, and they may block or hit you first. Nobody ever writes over your X's. Path map, random events, five knickknack slots, grades.
Decided last: every X counts once for INK; the stroke of a GO! soaks the whole row; soaked squares give +20 INK and +2 PRESS. Reason: before, "HOLD until it kills" beat everything from 4x4 on. `docs/handoff/tools/upto.js` measured it (its require paths need adjusting).

## Run it
Open `index.html`, or `python3 -m http.server`. No build, no dependencies. Tests: `tests/all.sh` (needs bun). Browser tools need Playwright: `tools/play.mjs` (whole days), `tools/film.mjs` (film strips). `tools/ten.js` is the yardstick for knickknacks.

## Checked at handoff
All scripts parse. A 90 second bot run in a browser went through without a reported problem.
Green: page, fight, day, items, trophies, marks, kits, subjects, subjects-b, detention.
Red: knacks-hold 7, knacks-cross 9, knacks-soak 19, knacks-them 6, run 1 (Stopwatch now needs a bigger page but is still in `R.LOCKER`) plus 1 known open. `tests/words.js` gave no result within 55 seconds. Not run: `sounds.js`, `blind.js`.
Most red knickknack tests look like old expected numbers: values were being retuned when work stopped. Check each: is it the number, or a real fault?

## Stopped halfway (helper agents hit a usage limit)
- **Knickknack numbers** (`src/rules/knacks-*.js`): partly retuned. Target bands are in `docs/handoff/briefs/BRIEF-numbers.md`.
- **Whole day**: `src/rules/tuning.js` still has first guesses for health and money. `tools/sim.js` and the value table in `src/rules/bots.js` belong to the old rules. No bot has been seen to win a day fairly.
- **Pictures**: `src/gfx/things-0.js` done; 1, 2, 3 and 5 partly; 4, 6 and 7 empty. Missing ones fall back to the old art in `icons-*.js`. Model: `docs/handoff/looks/things-model.png`, brief: `BRIEF-things.md`.
- **Signs of the tricks, words, sound**: started, no final report. Review them.

**Unmerged drafts of all this are in `docs/handoff/unmerged/`** (see its README): among them new day bots and tools, and the missing `things-4.js`. Look there before redoing anything.

## Small things nobody has done yet
- Knickknacks can not be reordered by the player, and the Photocopier needs it: `R.shift(run, id, to)` exists, no screen calls it.
- HOLD does not show it when it costs candy (`R.risk(run).candy`, Brick).
- The map has scribbles ("if lost", "mom says hi"): idea of the last director, to calm it down. Not asked for by the owner.

Pictures of the current look: `docs/handoff/images/`. The X and O comparison there is what the owner was shown.

## Next, in this order
1. Make the tests green. 2. Finish the numbers, then the day (targets are in `docs/handoff/briefs/the-numbers-*.js`). 3. Pictures, signs, sound. 4. Fresh players look at it, and a real phone with sound: neither has ever been tried. 5. Release.

## Decided
- X and O: number 1 (`src/gfx/look-1.js`). The other two are deleted; drafts stay in `docs/handoff/looks/`.

## Waiting for the owner
- The public link https://claude.ai/artifact/Krok74NGSPtB9fR6snFet9 still has the old game. Ask before replacing it.

## House rules
Work on `claude/new-edition`, not `main`. No pull request unless asked. The repository is public: nothing private in it. The owner likes early looks at drafts and decides on looks themselves. Never strike through marks with a finger, never more than two hands on a person, tone never mocks bodies or origins.
