# Handoff: Tic Tac GO (formerly Bleedthrough)

State of December 26, 2026. **Playable from title to report card, balanced by bots, all tests green. The owner has played it once on an iPhone; what they said is at the end of `OWNER.md` and is done.**

## Read first
1. `docs/handoff/OWNER.md`: the owner's direction in their own words. It is the law. They rejected twelve redesigned cores: do not reinvent the core.
2. `docs/HEART.md`: the exact rules. 3. `README.md`: how to run and how it is built. 4. `docs/CONTRACTS.md`, `docs/STAGE.md`: events, and who draws what.
5. `docs/MAP.md`: every file of the game in a few lines, so that nobody has to read six megabytes to change one thing. 6. `docs/handoff/screen-notes.md`, `reports/`, `briefs/`: what the makers found. Paths under `/tmp/...` in there were a temporary machine: `wave12/go` is this repository, `wave12/_w`, `look`, `strike` mostly are in `docs/handoff/`.

## The game
One X a turn, then their O. The page stays. 3x3, and every boss brings a bigger page, up to 7x7. Three or more in a row light up. GO! hits for INK x PRESS and they lose a turn; HOLD gives them theirs, and they may block or hit you first. Nobody ever writes over your X's. Path map, random events, five knickknack slots, grades. Tape joins two knickknacks; two that share a key word also do something extra (`src/rules/synergy.js`, ten of them, found by trying: `UI.found` in `src/ui/found.js` shows it, the Glossary there keeps it).
Decided last: every X counts once for INK; the stroke of a GO! soaks the whole row; soaked squares give +20 INK and +2 PRESS. Reason: before, "HOLD until it kills" beat everything from 4x4 on. `docs/handoff/tools/upto.js` measured it (its require paths need adjusting).

## Run it
Open `index.html`, or `python3 -m http.server`. `bun tools/one-file.js OUT.html` puts the whole game into one file to send around. The preview of a file in an app forgets everything when it is closed: Settings, "Copy my save" and "Bring a save" (`BT.util.store.code`, `tests/saving.js`) carry a game over. On claude.ai the game runs as an artifact and keeps the save in the player's account (`src/core/keep.js`, `tests/keep.js`; capabilities `db`, `user`, `ui: {claims: 'all'}`): `bun tools/artifact.js OUT` lays the files out in an empty folder and prints the list to publish. No build, no dependencies. Tests: `tests/all.sh` (needs bun). Browser tools need Playwright: `tools/play.mjs` (whole days), `tools/film.mjs` (film strips). `tools/ten.js` is the yardstick for knickknacks.

## Where it stands
- **Tests**: `tests/all.sh` is green, all 21 files, nothing left open. Whole days in a real browser (`tools/play.mjs`) without an error.
- **Knickknacks**: in their bands on 5x5 (`tools/ten.js`), with small exceptions. What saves hearts (Gum, Laminator, Magnet, Boxing Glove ...) or pays over a day is measured differently. In mixed bags Snowball, Bicorne Hat, Stolen Thunder and Inkblot grow very strong at A+: look at them again. 4x4, 6x6 and sets of three have not been measured again.
- **The day** (`src/rules/tuning.js`, measured with `tools/sim.js`): the bot "human" comes past boss 1 to 4 on about 99, 85, 70 and 48 % of its days and wins about 35 % (wanted: 90-95, 78-84, 62-68, 48-55, 35-42).
  Not as wanted: the careful bot wins too seldom (about 40 %, wanted 60-70) and the casual one too often (about 40 %, wanted 13-18), so playing well counts for too little. In periods 3 and 4 about 40 % of the Classes end with a single GO! (wanted: under 10 %). Hearts at the door are about 80 % (wanted 45-75). Somebody's first day hardly ever gets past period 3.
- **Pictures**: every knickknack and everything for the pocket is drawn in the new style (`things-0.js` to `things-6.js`). Kits and the small signs for pay still use the old art (`things-7.js` is empty).
- **Lettering**: pencil (`tools/pencil.py`), and one lettering for each of the ten key words (`tools/keys.py`, `BT.Type.KEYS`). The font files the game no longer uses (IM Fell, League Spartan, Potta One, `seven.ttf`) are still in `assets/fonts` because the old drawing tools in `tools/soft` load them; they do not go into the one file.
- **Sound**: the drafts are in the game (`tests/sounds.js`). Nobody has listened to it on a phone.

`docs/handoff/unmerged/`: the day tools, the pictures and the sound from there are in the game now. The knickknack drafts are older than the game, do not merge them. `people/` and `signs/` have not been looked at.

## Small things nobody has done yet
- The map has scribbles ("if lost", "mom says hi"): idea of the last director, to calm it down. Not asked for by the owner.

Pictures of the current look: `docs/handoff/images/`. The X and O comparison there is what the owner was shown.

## Next, in this order
1. Fresh players, and a real phone with sound. 2. Make playing well count for more, fewer one-blow Classes in periods 3 and 4. 3. Kits and small signs in the new style. 4. Release.

## Decided
- X and O: number 1 (`src/gfx/look-1.js`). The other two are deleted; drafts stay in `docs/handoff/looks/`.

## Waiting for the owner
- The public link https://claude.ai/artifact/Krok74NGSPtB9fR6snFet9 still has the old game. Ask before replacing it. The owner plays the new one on a private page of their own.
- Before many people see it: Eddie's lines from inside the stall ("Close the door. No, with you INSIDE it.", `src/rules/voices.js`) can be read badly by somebody who does not know the game, and a few names are brands (Band-Aid, White-Out).
- Two rules no document settles: may Molly finish her line on a flask (it explodes, does the line still bite?), and does the square under Bridge X give 10 INK (today it does not)?

## House rules
Work on `claude/new-edition`, not `main`. No pull request unless asked. The repository is public: nothing private in it. The owner likes early looks at drafts and decides on looks themselves. Never strike through marks with a finger, never more than two hands on a person, tone never mocks bodies or origins.
