# Handoff: Tic Tac GO (formerly Bleedthrough)

State of December 27, 2026. **Playable from title to report card, balanced by bots, all tests green. The owner has played it three times on an iPhone; what they said is at the end of `OWNER.md` and is done.**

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
- **Tests**: `tests/all.sh` is green, all 27 files, nothing left open. Whole days in a real browser (`tools/play.mjs`) without an error, `--peek` looks at the map all the time while it plays.
- **After the owner's second playtest** (docs/handoff/OWNER.md, the last part): the X is tentative until GO!, HOLD or WRITE; no GO! carries a boss past more than one round; 25 hearts and every bite one more; Classes never pay a knickknack, Detention does; a clean bill of health (+5 hearts at most) in Study Hall and at the nurse; rarity is a highlighter behind the name; every day starts with "What do you bring?".
- **Found on the way**: two gadgets that are taped together have a button each in a fight (`UI.peek`; before, only the first could be used). Esc closes the pause menu and no longer opens it again at once.
- **Forbidden knickknacks** (red, `src/rules/forbidden.js`): six, each strong and each with a price, only from the event `drawer` (question mark rooms from period 2 on, 60 % each, once a day). Measured with `tools/gift.js` (the bot "human" is given one at the start of period 2, 40 to 60 days each, so give or take 6 %): nothing 24 to 29 % of the days won, a rare one 30, Cheat Sheet 42, Grudge Book 38, Raccoon 38, Superglue 35, Red Button 31, Shaken Soda about 28. The last two ask for somebody who plans a GO!, which the bot does not. If one of them is too strong or too weak, change `values` at the top of its entry.
- **What do you bring?**: every starter set but the backpack hangs on a gold star (`R.LADDER` in `src/rules/kits.js`, easy ones first). Measured with `bun tools/gift.js --kits all --stars` (40 days each): the easy stars come on 60 to 85 % of a bot's days, the principal on about 32, 25 red pencils on 26, one GO! of 500,000 on 10. Days won with a set: pen 13 %, backpack 19 to 23, nothing 25, twin 28, note and halloween 30, frog and toolbox 35, shoebox 38, brother 40, cold and broken arm 45. The pen is the weakest and could use something.
- **What you brought, in the bag**: a strip at the top with its picture and its number right now ("7 signatures: +42 INK for every line"), a tap opens its card with everything else it has done today (`now(run)` of every kit in `src/rules/kits.js`). The hall pass no longer has "How they play"; a tap on the person in a fight still says it.
- **The shoebox is open** (`shoebox` in `src/rules/kits.js`, `Icons.boxed`): its knickknack stands in a small yellow box wherever it is shown, a tap opens its card, and on the desk lies what is in there now, in the morning and after every boss (a lot of kind `box`). It keeps its grade. It used to be a secret until the first boss, and the owner could not tell whether it did anything. Never a Photocopier while it is alone.
- **Late in a long day** (the owner's iPhone 11 got hot and slow): no leak, whole days at 35 to 110 MB of pictures. What cost was a new picture for every number of a long GO!, 60 pictures a second while nobody did anything, and Napoleon's steam and fringe. With a touch every four seconds a late boss now paints 39 % less (`tools/webkit.mjs --chrome`, fills). Heat itself cannot be measured here.
- **The map in the middle of something** (`chart()` in `src/game.js`, `Cine.map({look: true})`): the button is next to the menu in a fight (key M) and in the corner of the picture in a story. Not in the tutorial. The rest of the screen steps aside (`.layer.behind`) and is there again as it was.
- **A Growth Spurt** (`spurt`, for 40 hearts at once): 43 % of the days won (40 days, give or take 8 %), like the others at the end of the ladder. A bot gets there on about one careful day in six, and "human" never did in 36.
- **Knickknacks**: in their bands on 5x5 (`tools/ten.js`) before the second playtest, with small exceptions; not measured again since. What saves hearts (Gum, Laminator, Magnet, Boxing Glove ...) or pays over a day is measured differently. In mixed bags Snowball, Bicorne Hat, Stolen Thunder and Inkblot grow very strong at A+: look at them again. The owner found the Trick Pencil too strong: every 7th, 5th, 4th, 3rd O (it was 6, 4, 3, 2). At A+ that is 2.0 times the strength of an empty bag on 5x5 instead of 3.3, at C nearly the same as before. New, on the owner's wish, for whoever builds on special marks: the **Crayon Box** (uncommon, from 4x4 on): every X +3, 5, 8, 12 INK for every special mark in the pencil case. On 5x5, against the same case without it: 1.3 to 1.7 times with one mark (C to A+), 1.5 to 3.5 with four, 1.9 to 4.6 with all eight. The bots know that it grows with the case (`much` in bots.js).
- **The day** (`src/rules/tuning.js`, measured with `tools/sim.js`, 40 to 120 days each): the bot "human" comes past boss 1 to 4 on 94, 81, 64 and 43 % of its days and wins 23 % (wanted: 22 to 28). One that never trades a knickknack away (`--loyal`) wins about 35 %, "careful" 38 %, "casual" 24 % (wanted: clearly less than "human"). Candy left at the end of a long day: about 20 (30 before).
  Not as wanted: in periods 3 and 4 just under half of the Classes end with a single GO!. Not measured with the new numbers: Summer School, honors, single kits. If it turns out too hard, lower the principal first (last entry of `bosses`).
- **Pictures**: every knickknack and everything for the pocket is drawn in the new style (`things-0.js` to `things-6.js`). Kits and the small signs for pay still use the old art (`things-7.js` is empty).
- **Shows of the boss knickknacks** (`src/gfx/feats.js`, asked for by the owner: "every boss knickknack should have its own unique animation"): sixteen, each looked at frame by frame (`tools/film.mjs`, `--start` films a fight from its first moment). In headless Chromium a frame costs about as much as one of the folding page. Not seen on a phone.
- **Lettering**: pencil (`tools/pencil.py`), and one lettering for each of the eleven key words (`tools/keys.py`, `BT.Type.KEYS`). The font files the game no longer uses (IM Fell, League Spartan, Potta One, `seven.ttf`) are still in `assets/fonts` because the old drawing tools in `tools/soft` load them; they do not go into the one file.
- **Sound**: the drafts are in the game (`tests/sounds.js`). Nobody has listened to it on a phone.
- **Speed and battery** (December 27, measured in headless Chromium, not on a phone): the backpack on "What do you bring?" was painted anew eleven times a second for ever (now never), the big letters of GO! took 146 ms the first time (now 11), a fight that waits for you is drawn 30 times a second after a second and a half, and with both sliders at zero the sound engine is off. The rules are in docs/STAGE.md ("The battery").

`docs/handoff/unmerged/`: the day tools, the pictures and the sound from there are in the game now. The knickknack drafts are older than the game, do not merge them. `people/` and `signs/` have not been looked at.

## The look at everybody (December 27)
Every student and every boss was looked at in every mood, still and in motion (`tools/people.mjs`, `tools/film.mjs`). What was wrong, almost always one of four things, so look for these first when somebody new is drawn:
- A thumb on the wrong side of a hand, or one that sticks out past the little finger of a fist.
- A thing in a hand, on a desk or on a chest that is there in one mood and gone in the next (Rhodes' map, Paige's book, Brick's candy, the LOUDER sign, a baton, a plaster). It stays, or one sees where it goes.
- A shoulder in front of a head that leans in (Dash, the principal).
- A sleeve that ends in a straight cut, or an arm that comes from nowhere.
The hand on the page is `F.grip` in `src/gfx/figure.js`; it has no thumb to be seen: that is behind the paper. As a thin curve with its tip over the edge the owner did not like it ("Option A where the thumb is tucked away is way better"). Gym, Percy and Kyle have a `clasp()` of their own, Atlas and Norm a hand of their own.

Then the owner looked at the hands alone: things lay on top of fists, thumbs lay beside the fingers, and the Maestro's glove had its seams on the palm. Everybody was gone through once more in every mood, together with the hallway, Eddie and the end of the day, and compared with photographs of people who hold the same thing. The hands that hold something are `F.hold` in `src/gfx/figure.js`, what to look for is in docs/SCENES.md ("Hands"), and `tools/people.mjs --hands` writes on every hand which one it is. The Maestro, the emperor, Atlas, the Lunch Lady, Drama and the flask in Chemistry have hands of their own.

**You** (`src/gfx/hero.js`, `BT.Hero`): the owner chose the kid with the hat folded out of a failed test, and the grin with a gap when the day is won. The same kid in the picture at the end of the day, against the window when you are expelled, and with your sleeve in the hallway. The little figure on the map stays as it was.

## Small things nobody has done yet
- X's that appear without showing where they come from: Snowball, the pair bonus `extra` and Homemade Volcano most of all (random squares, no picture); Newton's Apple, Boomerang, Carbon Paper, Dominoes (the card says that something moves, nothing does); Twin X, Ivy X and Beanstalk a little. The owner asked for a picture for the Inkblot, these are the same thing.
- Seen once in about ten bot days with a racing clock, and not again on the same day: a paper plane that was used still stood in the pocket ("picture is wrong: panel: pockets", `Hud.wrong`). The game puts that right by itself at once.
- The sound `quilt` is not used any more.
- The map has scribbles ("if lost", "mom says hi"): idea of the last director, to calm it down. Not asked for by the owner, but they want them to stay the same when the phone is turned (`tests/map.js`).

The game lies across on a computer and on a phone that is turned on its side, every screen of it: how it is built and what nobody has looked at yet is in `docs/handoff/wide/NOTES.md`, the layout itself in `docs/STAGE.md`. Pictures of the current look: `docs/handoff/images/`. The X and O comparison there is what the owner was shown.

## Next, in this order
1. Fresh players, and a real phone with sound. 2. Make playing well count for more, fewer one-blow Classes in periods 3 and 4. 3. Kits and small signs in the new style. 4. Release.

## Decided
- X and O: number 1 (`src/gfx/look-1.js`). The other two are deleted; drafts stay in `docs/handoff/looks/`.
- Eddie's lines from inside the stall ("Close the door. No, with you INSIDE it.", `src/rules/voices.js`) stay as they are.
- Hands: nails or knuckles to be seen means the back of the hand, so the thumb points away from the body and there is no ball of the thumb. The thumb comes from BEHIND the four fingers, never out of a knuckle. Something thin is pinched between thumb and pointer (`pinch` in `F.hand`), something flat has the fingers in front and the thumb behind it (`under`). Seams of a glove are on the back only. In a fist round a handle the thumb is tucked behind the handle and the fingers, never curled on the front of them (the owner: "a sausage in front of the fingers").
- Things do not come from nowhere: Percy's apple stands on the desk while his hand is on the page, Dot's brush is behind the ear when it is not in the hand, and the CRY and LAUGH cards are flicked out between pointer and middle finger (`trickster` in `src/subjects/drama.js`).
- Norm lets go of the page when he hides, and that is fine. The Lunch Lady has no button on her collar. Carbon Paper is uncommon.

## Waiting for the owner
- The public link https://claude.ai/artifact/Krok74NGSPtB9fR6snFet9 still has the old game. Ask before replacing it. The owner plays the new one on a page of their own.
- Before many people see it: a few names are brands (Band-Aid, White-Out).
- Two rules no document settles: may Molly finish her line on a flask (it explodes, does the line still bite?), and does the square under Bridge X give 10 INK (today it does not)?

## House rules
Work on `claude/new-edition`, not `main`. No pull request unless asked. The repository is public: nothing private in it. The owner likes early looks at drafts and decides on looks themselves. Never strike through marks with a finger, never more than two hands on a person, tone never mocks bodies or origins.
