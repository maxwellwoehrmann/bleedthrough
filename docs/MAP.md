# Map of the code

What every file that is shipped is for, what it gives to the others, what it needs, and what to know before changing it. In the order they are loaded. Written on December 26, 2026, by reading all of it once, file by file: about 2.5 million tokens, so nobody has to do that again to change one thing. If a file and its entry disagree, the file is right; put the entry right with it.

Read this, then the files you want to change. `docs/CONTRACTS.md` has the events and who draws what, `docs/HEART.md` the rules.

## the page

### index.html
The poster, which writes itself before anything else has arrived, and the loader. The poster is plain SVG moved from one place (`paint`); `BT.poster` is taken over by src/cine/title.js. Every script stands in here as `<script type="text/late">`, and the order of these lines is the order they run in: a new file has to be put in here. `BT.late` = { here: everything is in, first: enough for Kindergarten, fresh: nobody has ever played here }.
Before changing: line 75 knows R.EDITION by heart (tests/run.js compares them). `claude:search` in the head has to stay true.

## css

### css/fonts.css
Fifteen @font-face rules and nothing else: Pencil (sentences), Thick (names, buttons, numbers), Hand (other people's writing), Display (the wide brush of the old game, Potta One: names and numbers that hit you, never a sentence), and eleven Key... faces, one for each word a knickknack can be about (ink, press, hold, go, soak, line, extra, theirs, candy, hearts, lit).
Puts nothing on BT. The files are relative URLs into assets/fonts, so a page made of one file has to carry them inside itself. All are font-display: block: text stays invisible for a moment while they load.
Before changing: canvas code asks for these family names as well (Hud, Type, found.js), so a renamed family breaks drawings, not only the page. The key faces belong to BT.Type.KEYS and tools/keys.py. Schoolbell is Apache 2.0, Mansalva and Potta One are OFL, and the licence texts lie beside the font files, not in here.

### css/game.css
Places everything BT.UI lays over the canvas. Colours and the two springy curves are variables on :root; papers and buttons are painted by src/ui/skin.js, never here. Parts in order: stage box, sheets and full screens, buttons, pick cards, settings, toasts, left hand, short, tall and narrow phones, calm, then report, desk, rooms, and the words that explain themselves.
Puts nothing on BT. Stage has to set --stage-left, --stage-w, --stage-h and --strip-top; the scripts set --i, --r, --n, --k, --pic and the classes lefty, calm, keys, leaving, and data-strip and data-epic.
Before changing: its own rule is nothing under 16px and nothing tappable under 44px. Class names are short and shared: .small is both the class of a confirm sheet and a small grid, .tab exists twice (.room .tab is another thing), and the @keyframes no, bump, deal, slam and rise are used by rules written inside menus.js, card.js and found.js. Those files add their own rules at run time through UI.css.

## src/core

### src/core/util.js
`BT.util`: numbers, chance (`rng`, `hash`), noise, `fmt`, and `store`, the drawer (localStorage, keys `bleedthrough.*`; where nothing may be kept it is kept in the hand). `store.code / read / put` are the save as a word to copy. DRAWER lists what belongs to somebody's game.
Before changing: keys keep their names, people have saves. A new thing that has to survive goes into DRAWER, or neither the word nor the account has it.

### src/core/keep.js
`BT.keep`: the same drawer once more in the account of whoever plays, when the game runs as an artifact on claude.ai (`window.claude`, capability `db`). Everywhere else it keeps quiet. The comment on top says how it works; tests/keep.js plays two phones and one account.
Before changing: nothing may be written there that has not been compared with what lies there, and nobody loses a game without having been asked.

## src/rules

### src/rules/words.js
Everything a player reads that nobody says out loud: glossary, help, HUD, tips, calls, map notes, the fifteen hallway events, desk, Study Hall, report card, honors, gold stars. Puts R.WORDS (tables plus put, fill, curly, known, plainOf, gain, diff: which words of a sentence go and which are new when a thing gets a better grade; paper.js flow draws them crossed out and underlined, o.was and o.now).
Needs nothing, but nearly every other file needs it, and it is first in line: if it does not parse, nothing after it works.
Numbers stand in braces and are filled in by whoever owns the rule (R.EVENTS n, R.HONORS n, R.FEATS with 30). The keys are the contract: glossary keys decide how words are lettered and which knickknacks have a synergy, event and choice keys must be the same as in events.js. House rules for wording are in the head and are checked by tests/words.js.
No lookbehind in here or anywhere in src: Safari before 16.4 can not parse one, and then there is no game at all. tests/words.js looks for them.

### src/rules/tuning.js
Every balance number that is not on a card: INK and PRESS table, soaking, HOLD, hearts, fights by period and row, bosses, Summer School, floor plan odds, prices, rarities. Puts R.TUNING, R.power, R.ROOKIE.
Needs nothing. Everything reads it live through T(). Page sizes grow 3, 4, 5, 6, 7 here and nowhere else.
Change a number, then run tools/sim.js; R.TUNING.linePress ends at seven, longer lines are handled by page.js and the Rubber Band.

### src/rules/page.js
What it is for: how squares lie next to each other, and what counts as a line. It knows nothing about a fight.
Puts on R: geo (everything about a page of n x m, worked out once and kept), lines (every run of three or more, with all the ways knickknacks can bend it: min, skip, over, wrap, square, corners, hook, dots, longer), presses (PRESS by length).
Needs: only R.TUNING.linePress, and only when presses is called.
Before changing: the key of a line (direction plus sorted squares) is how fight.js knows the same line again next turn; the clearing stroke in fight.js uses rays, never loops.

### src/rules/marks.js
The kinds of X in the pencil case (plain, fat, wet, dice, gold, mousetrap, bomb, ghost, star, sticky, twin, bridge, ivy, glass, copycat).
Puts on BT: `BT.Rules.MARKS`, by id, each with id, rarity, name, styles, text and one property or a few hooks.
Needs from others at play time: the running step S of fight.js (S.put, S.rub, S.soak, S.spark, S.turns, S.shatter, S.candy, S.rng), `R.lines` and `R.presses` of page.js.
Know before changing: the head of the file lists every hook fight.js asks for; the add() helper wraps `wrote` so that S.D.mem.special remembers the last special mark written by hand (Copycat lives on it). Anything that rolls must check S.sim or roll when written, otherwise the number on the GO! button becomes uncertain.

### src/rules/marks.js
See the one it was written down with, above.

### src/rules/trinkets.js
How a knickknack is written, and the small helpers for it. No knickknack lives here.
Puts on BT: `BT.Rules.TRINKETS` (empty, filled by the others), `R.values4.up`, `R.many`, `R.often`, `R.knack(rarity)`, `R.EASY`, `R.LOCKER` (what may lie on the desk in the morning).
Needs nothing; must be loaded before knacks-hold, knacks-cross, knacks-soak, knacks-lit, knacks-them, trophies.
Know before changing: the head is the contract for every hook and verb. Memory belongs into S.D.mem (one fight) or S.run.mem (one day), never on the thing itself, because looks into the future work on copies. Ids in R.LOCKER have to exist.

### src/rules/knacks-hold.js
Fifteen knickknacks for HOLD and for long lines: hallPass, eggTimer, marbleJar, laminator, gum, volcano, puzzlePiece, thermos, ruler, highFive, straightedge, fountainPen, skippingStone, bookends, rubberBand. Registers them with R.knack into R.TRINKETS, adds four to R.EASY and writes their second sentence into R.WORDS.plain.trinket.
Needs words, tuning, trinkets (R.values4, R.often), and at run time page (R.geo), marks and the verbs of the Step in fight.js.
What they remember lies in S.D.mem under their own id, because the Photocopier gives a copy a memory of its own. The Hall Pass is a real HOLD: it puts the next mark in the hand first and then calls keep, so everything that hangs on held fires. Bookends has a guard so that a line of nothing but stayers goes off only twice.

### src/rules/knacks-cross.js
Knickknacks for many lines at once and for X's that write themselves: Rubber Stamp, Mirror Tape, Snowball, Inkblot, Glue Stick, Magnet, Corner Tabs, Four Square, Connect-the-Dots, Megaphone, Paper Clip, Bullseye, Extra Credit, Gold Star Chart, and the Photocopier.
Puts on BT: only entries in `R.TRINKETS` and four names in `R.EASY`.
Needs trinkets.js at load; at play time fight.js, page.js, `R.MARKS`, and from run.js `R.pairOf`, `R.loadout`, `R.GRADES`.
Know before changing: the Photocopier runs other knickknacks through a Proxy that swaps their memory (S.D.mem.photocopier, S.run.mem 'copy/...'), so a knickknack must keep its memory under S.D.mem / S.run.mem by plain keys. `order` matters: the stamp comes before the mirror. Day memory (stamp, goldChart) must stay plain numbers, imagine() copies it one level deep only.

### src/rules/knacks-soak.js
What it is for: 14 knickknacks, soak (Carbon Paper, Inkwell, Ballpoint Pen, Leaky Pen, Warm-Up Sheet, Dominoes, Permanent Marker, Sponge, Boomerang) and quick (Stopwatch, Light-Up Sneakers, Pom-Poms, Jump Rope, Hot Potato).
Puts nothing new on R: every one goes into R.TRINKETS through R.knack, and ballpoint and warmup go into R.EASY.
Needs: R.values4, R.knack, R.often (trinkets.js), R.TUNING.soakMax, and the verbs of the running step S in fight.js.
Before changing: numbers are given per grade (C, B, A, A+). What has to be remembered lies in S.D.mem (one fight) or S.run.mem (the day) under the id, never in the thing itself, because everything also runs on copies for the preview. The words of these cards stand here, not in words.js.

### src/rules/knacks-lit.js
Four knickknacks for what is lit: Magnifying Glass, String Lights, Glow Stick, Disco Ball. Registers them with R.knack into R.TRINKETS and tells Extra Credit that it belongs to them.
Needs trinkets.js and knacks-cross.js at load; page.js and the verbs of the Step in fight.js at play time. The hook `lit` hears of the new lines and of the keys of what was lit before (refresh in fight.js).
Know before changing: the Glow Stick lights lines of two through `shapes` (o.min) and is out after a HOLD, after the GO! and at your next turn; a chain is always about three. What grows with the lines and with something else at the same time runs away (120 times the bare strength with Extra Credit and Straightedge at A+), so String Lights count lines and not HOLDs, and Bright Idea (synergy.js) gives the same INK however many X's there are. `tests/knacks-lit.js`.

### src/rules/knacks-them.js
Knickknacks about their O's, hearts and candy: Pink Eraser, Cootie Catcher, Firecracker, Chalk Dust, Trick Pencil, Love Letter, Boxing Glove, Dinosaur Band-Aid, Whoopee Cushion, Participation Ribbon, Last Straw, Nurse's Note, Loose Change, Tooth Fairy, Piggy Bank, Vending Key, Pencil Sharpener, Crayon Box, Apple.
Puts on BT: entries in `R.TRINKETS`, names in `R.EASY`, and hangs R.EASY into `R.TUNING.easy.knacks` (tuning.js has to be loaded before this file for that).
Needs trinkets.js at load; fight.js, `R.MARKS`, `R.TUNING.markWeights`, `R.heal` at play time.
Know before changing: Loose Change and the Magnet show themselves only through a sign with `by` in S.D.signs; whoever replaces the signs has to keep those. Chalk Dust counts O's by their id, so whatever removes an O must go through S.rub, S.flip or the stroke. The Cootie Catcher is asked by the hook `stopped` (your hand has written on a red pencil) and makes them dizzy with `S.spin(id)`, not with `S.daze()`: that one is for blows and remembers them (D.reeled).

### src/rules/forbidden.js
The six forbidden knickknacks (rarity `forbidden`, red): Red Button, Shaken Soda, Grudge Book, Cheat Sheet, Superglue, Stray Raccoon. Puts R.isForbidden, R.grudge (hearts never come back) and R.BUTS (every drawback sentence there is, so that whoever prints a card can print it red).
Needs trinkets.js. `text` of such a card is does + but. They come only from the event `drawer` (events.js): R.pool('forbidden') is asked for there and nowhere else, and swap, capsule and Eddie's second offer leave them out by hand.
Before changing: a heart that is taken at the start of a turn has to be told to HOLD as well (hook `due`). `tests/forbidden.js`; what one is worth over a day: `tools/gift.js`.

### src/rules/trophies.js
Sixteen mythical knickknacks, one from every boss (Bicorne Hat to Skeleton Key), each one the power that boss has just used.
Puts on BT: entries in `R.TRINKETS` with `signature` set to the id of the boss.
Needs trinkets.js at load; fight.js, page.js, `R.pool` and `R.GRADES` of run.js at play time.
Know before changing: `signature` must match the `signature` field of the person in subjects.js / subjects-b.js, or the desk after a boss offers nothing of theirs. `order` decides who comes first (Flask before Firecracker, Skeleton Key before the copier). Mystery Meat writes D.ghosts and D.served, which loadout() in run.js reads. better() and best() are free of luck on purpose.

### src/rules/synergy.js
Eleven things two taped knickknacks do together when their cards share a lettered word. Puts R.SYNERGIES, R.keysOf, R.synergyOf, R.synergies, R.synergyText, R.bondOf.
Needs words (known, synergies), trinkets and R.text, R.grade from run.js at call time. run.js (loadout) lays them on the shelf as syn_<id>.
The words are read from the card's sentence, so rewording a card can give or take away a synergy. One pair has one synergy, the first in the list; its strength is the lower of the two grades.

### src/rules/voices.js
What it is for: every spoken line of all 16 classroom people and their bosses, the eight in Detention, Timmy, and Eddie in the toilet stall.
Puts on R: VOICES (by person, by slot, always lists) and EDDIE (his shop talk; kit, about and sold are one line per id, the rest lists).
Needs nothing. subjects.js (addPerson) picks the lines up; fight.js (say, lineFor) chooses one, boss slots first, and fills in {n}, {N}, {hit}, {boss}.
Before changing: at most 60 letters a line, no line twice. A newline in the twins' lines divides Ida from Ada. At the end of the file every list except yearbook and rematch gets non-breaking spaces, so a slot of a person must be a list, and searching for a line at run time has to allow for them. Eddie's lines are left alone.

### src/rules/subjects.js
The people across the table, first half: history, myth, biology, physics, chemistry, math, art, music. Each has one trick (twist) and, as a boss, a special that is announced a turn ahead.
Puts on BT: `R.SUBJECTS`, `R.person(id)`, `R.addPerson(person)`.
Needs `R.VOICES` (voices.js) loaded before it, because addPerson merges the lines at load; fight.js, page.js and `R.power` at play time.
Know before changing: the head lists every hook. add() wraps aim, fire, wrote, went, tick and extraOs of everybody, that is where an omen is postponed by a GO! and where it is worked out again. Whoever adds or moves an O has to ask S.wins(c) first: only a red pencil or an announced special may finish three O's. tw is copied as JSON, so only plain numbers, lists and strings in there.

### src/rules/subjects-b.js
What it is for: Dash, Patty, Rhodes, Luna, Paige, Thea, Chip and Principal Payne: one trick each (twist) and, as a boss, one announced special.
Puts nothing new on R: they go into R.SUBJECTS through R.addPerson.
Needs: subjects.js before it, R.lines, voices, and the step verbs of fight.js. The local function add wraps every hook: while a special is announced (S.D.omen) the trick rests, a GO! puts the special off by a turn, and O's are taken off that turn.
Before changing: the principal borrows all the other specials, so a special may keep things only in its omen or in S.D.mem, never in S.D.tw. Nobody may make three O's in a row by moving, turning or bringing back; ask three or S.wins first. subjects.js has its own, slightly different add.
It lends its tools (show, top, dear, knock ...) to basement.js as `R.lend`. Nobody puts up a sign any more once a fight is over (show).

### src/rules/basement.js
What it is for: who waits under the school. Corrupted Eddie (The Bill: price tags, and his hits take candy before hearts; Flush) and The Corruption (It Spreads: goo, an X in it turns into an O, a GO! washes the row it runs along; High Tide). The first one down there is somebody everybody knows (tuning.js, `deep.foes`).
Needs: subjects-b.js before it (`R.lend`), `R.TUNING.deep` (how strong) and `R.TUNING.basement` (what they do). The way down itself is in run.js: canMend, descend, below, and in map.js.
Know before changing: `deep: true` on a person means a boss from the first page on: no kid before, no words for one (voices.js has only boss lines), not in the yearbook before you have met, never in the principal's office. `comes(S, tw)` and `felt(S, tw, heart)` in a twist are for the bots (pilot.js) and do nothing in a fight. `R.bots.hoard` says how many strips of tape a bot uses up instead of saving them.

### src/rules/detention.js
The eight of Detention (Brick, Ida and Ada, Gwen, Mr. Grout, Kyle, Mr. Nibbles, Percy, Moe) and Timmy, whose fight is the tutorial.
Puts on BT: entries in `R.SUBJECTS` through `R.addPerson`; loaded after subjects.js.
Needs fight.js, page.js, `R.pencils`, `R.TUNING.soakMax`, `R.heal`.
Know before changing: the file has its own show() for signs, which unlike the one in subjects.js replaces all of them. Kyle's rules change what counts as a line for both sides and must never hand him three O's that are there already. Timmy overrides S.tier and S.floor on the running step and rewrites his own numbers at the start. His lesson is `STEPS` (tw.step) with a prepared page for some of them (`PAGES`); `R.lesson(run, pen)` says which sentence it is and where the arrow goes, `R.teach(run)` is the tap that goes on, and both change nothing else. He is `mute` (fight.js): no lines out of voices.js in a fight, and his paper does not soak. `tests/kinder.js`.

### src/rules/detention.js
See the one it was written down with, above.

### src/rules/styles.js
What it is for: the ten ways to play, and how well a thing goes with what somebody carries.
Puts on R: worded (gives a table its names and texts out of R.WORDS), STYLES, stylesOf, thing, builds, fits.
Needs: R.WORDS when it loads; R.TRINKETS, R.CONTRABAND, R.MARKS, R.KITS, R.owned and R.copies only when asked, so it may load before kits.js and run.js. kits.js needs worded.
Before changing: the first style in a list is the one a thing is for; marks count half and only by their first style.

### src/rules/kits.js
What it is for: the 13 things you can bring to school (KITS) and the 10 things that work once out of your pocket (CONTRABAND), with their words.
Puts on R: KITS, CONTRABAND, and R.WORDS.kits and R.WORDS.contraband.
Needs: R.worded and R.TUNING when it loads; R.heal, R.unpocket, R.pool, R.shoebox and R.swapIn from run.js when used. run.js lays a kit on the shelf as kit_<id> and everything that has an armed function as pocket_<id>, always, so its hooks have to ask for themselves whether it is at work.
Before changing: a function that is not a hook has to be in the list PLAIN in run.js. Numbers on a card come from n and stand next to the constants the code uses; change both. What a kit is unlocked by is a gold star: R.LADDER at the end of the file (easy ones first, the strongest kits last), the star itself is in R.FEATS (run.js), and `how` says the same in words. `now(run)` says where a kit stands at the moment, for the bag: up to three short sentences, the most important one first, and it only looks. What it has to count for that lies in run.mem and only counts what has really happened (tick; run.mem.gave and hits come from owed in fight.js, which works a GO! out again without the kit). The ids are in people's saved games.

### src/rules/map.js
Floor plan of a period: shape (rows, lanes, doors), furnish (what is in the rooms, with all promises about ways), pays, seat (who sits there), and walking. Puts R.STUDENTS, R.DETENTION, R.person, R.makeMap, R.unfold, R.node, R.here, R.ways, R.walk, R.routes, R.bossOrder.
Needs tuning, R.luck and R.phase from run.js, R.stall and R.event when a room is entered, R.SUBJECTS for people.
Everything is drawn from the seed; one more or one fewer throw of the dice changes every day and the shared homework. Period 5 is a fixed hallway (Eddie, Study Hall, principal), from 6 on it is summer and people come back. There is a spare plan if the dice refuse four thousand times. A Class never pays a knickknack, Detention always does; from every first door a Detention can be reached. On the first morning of somebody's life there is none before the third stop.

### src/rules/map.js
See the one it was written down with, above.

### src/rules/map.js
See the one it was written down with, above.

### src/rules/events.js
The fifteen question mark rooms: costs, gives, chances and what really happens. Puts R.EVENTS and R.event (begin, view, choose, leave). Fourteen are shuffled like a deck; `drawer`, where the forbidden knickknacks are, is not in it (`apart`: 60 % of the rooms from period 2 on, until it has been there that day).
Needs words (events, why), and run.js for hearts, marks, draws, tape, grades, slots, plus R.step from fight.js.
The numbers stand twice: once in n (for the sentence) and once in the choice (for the rule), so change both. Dice belong to the room, so going back gives the same result. Certain costs are paid before go runs; what has to be picked up waits on the desk until you leave.

### src/rules/run.js
The school day: a run as plain JSON, what you carry, prices, taping, pockets, honors, gold stars, a new day, picking up a saved one, draws, desk, pay after a fight, Eddie's stall, Study Hall, report card.
Puts on BT, all on `BT.Rules`: fmt, EDITION, GRADES, luck, HONORS, FEATS, pencilsText, shoebox, stall, study, and by the list at the end newRun, mend, phase, loadout, pageSpec, draw, drawMarks, drawTrophies, take, pass, finishPage, excuse, enterSummer, summary, sell, tapeUp, canTapeNew, usePocket, heal, ache, room, spots and more.
Needs at load `BT.util` and `R.WORDS` (names and sentences of honors and stars are fixed then); at play time R.TUNING, R.KITS, R.CONTRABAND, R.synergies/SYNERGIES, R.fits, R.builds, R.here, R.node, R.unfold, R.bossOrder, R.step, R.Step.
Know before changing: run.v must equal R.EDITION or mend() throws a saved day away; new fields need a default in newRun, mend fills them in from there. loadout() is cached by run.tv, the length of the shelf and D.disabled/ghosts: whatever changes grades, tape or the shelf has to raise run.tv. Everything random outside of a fight goes through R.luck(run, what, where), so that the daily homework is the same for everybody. A function on a thing that is not a hook has to be named in PLAIN. run.trinkets is not the order of the bag: the second one of a taped pair may be somewhere else in it, and the key as well. What lies beside what says spots(). R.health(run) says whether a clean bill of health can be had; it reads what fights have cost on this floor from run.way. With a full bag Eddie always has a second one of something you carry, if any of it can still get better. The basement door: `guarded` (Mr. Grout stands in front of it, the map is dark), `atDoor` (he is beaten and it is still shut), `openDoor` (sets run.opened, after the film and not before it). A saved day without run.opened that is past him counts as open.

### src/rules/fight.js
One fight: the class Step with all its verbs (put, scrawl, rub, flip, move, soak, shut, more, hit, hurt, say), counting INK x PRESS (count), GO! with its chain (blow, clear), HOLD (keep), their turn (look, wish, theirs, bite), full pages, boss rounds and announcements. Puts R.Step, step, startFight, startPage, canPlace, place, canGo, go, canHold, hold, worth, risk, whatif, targets, gadget, moves, turnOf, line, lineFor, fresh, copyDuel, imagine, pencils.
Needs BT.util (rng, hash, fmt), tuning, page (R.lines, R.geo, R.presses), marks, trinkets, subjects, and run.js (pageSpec, loadout, phase, val).
The events it returns are complete and in order, and the screen draws only from them. Looks into the future (worth, risk, whatif) run the very same code on a copy with sim on: every change to stats, voice or the dice has to be guarded by sim, and everything in the duel must survive JSON. put is lay and then settle: whoever writes several X's at once lays them all first. One GO! ends at most one round of a boss (rose, blow). All real steps share one die that is loaded from run.rng, so two real steps may never be open at once.
The last link of a chain is what the went hooks and the linesMax statistic get, not the first attack.

### src/rules/pilot.js
What it is for: people who play a fight by themselves (careful, human, casual, learner, hasty, miser). Only src/rules/bots.js uses them, for tools and tests. index.html loads both files for the player as well, but the game never calls them.
Puts on R: pilot.
Needs: BT.util (rng, hash), R.geo, R.imagine, R.worth, R.risk, R.targets, R.pocketTargets, R.canPlace.
Before changing: it must not change the run it is given, and its dice depend only on the page, so the balance numbers from the tools can be repeated.

## src/gfx

### src/gfx/ink.js
The drawing kit: closed shapes, brush strokes, hatching, wet-edge pixel push, small-picture shelves, job lists. Every other drawing file stands on it.
Puts BT.Ink (form, blot, brush, feather, hatch, bristles, merge, canvas, drop, crop, shelf, toil, queue/haste/later/boil, ... and BT.Ink.knife). Needs only canvas, Path2D, ImageData.
Before changing: the block at the end replaces BT.Ink's brush functions with the knife ones and turns inkEdge/edgeJobs into no-ops. knife's prototype is BT.Ink. Shapes are lazy, and their jitter seeds are numbered by creation order (seed()).

### src/gfx/stage.js
The one upright canvas, its four coordinate spaces (screen, scene, page, glass grid), resize handling, the frame loop, the performance governor and cached static layers.
BT.Stage (layout, init, run, stop, layer, crisp, screen/scene/page, fine, governor, shake, onResize, lost, prune, converters). Needs BT.Ink (canvas, drop, crop, edgeJobs, queue, haste) and BT.util.store; reads CSS --safe-top/--safe-bottom.
layout() and governor() are pure (tests use them).
A browser may hand back every canvas empty: a laptop that has slept, a phone that was away, a graphics chip that broke down. `lost()` puts it right, in this order: every picture is let go of (`Ink.wiped`, and whoever has said so with `Ink.onWiped(f)`), the epoch goes up, then everybody lays himself out again (`onResize(f)` and `onTurn(f)` with `lost` = true), and whatever is running goes on at the same moment. WebKit does it without an event: there `spy()` looks at one pixel when somebody comes back and after a very slow frame, and reloads the page only if a new picture does not hold its ink either.
So whoever keeps a canvas for longer than a frame makes it with `Ink.canvas` and puts it on an `Ink.shelf`, or into a `Stage.layer`, or gives it back in `Ink.onWiped`, or has `Stage.epoch` in its key; a small picture in the HTML goes through `Skin.stay(cv, paint)`. `node tools/play.mjs --wipe` empties every canvas after each picture and takes a second one: the two have to look alike. `tests/lost.js`.
A picture that breaks in the middle leaves its window (clip) open, and everything that is drawn after it is cut off, for ever: the board under Kyle was gone that way once. So game.js draws the room, whoever sits in it and their hand each through `Stage.part(g, fn, broken)`, which takes everything down again and goes on with the rest of the frame, and every frame begins with `Stage.unwind(g)`. Whoever adds a big part to the frame does the same.

### src/gfx/type.js
Canvas lettering: display type letter by letter, the wide brush for names and numbers (big), plain text, and the styled keywords of knickknacks.
Puts BT.Type (KEYS, under, text, width, big, bigWidth, small, load). Needs BT.Ink, BT.Stage (optional) and the loaded fonts (Thick, Pencil, Hand, Display, Key*). big is for what is painted once and kept, not for every frame.
Before changing: every letter is written afresh every time and no picture of one is kept. There used to be one picture per letter on shared sheets, and where a browser lost a single stroke that letter was missing from then on in every word of that size (AKE I on a button that said TAKE IT). A size that moves goes in steps of 1/64, so a browser can keep its own shapes. load() must be awaited before the first frame. `tests/letters.js`, and `tools/safari/letters.mjs` for any real browser.

### src/gfx/light.js
How dim the page is for each moment of a turn, and the colours that carry meaning.
Puts BT.Light (C, moment, set, snap, step, on, shade, page, marks, lit). Takes colours from BT.Look.C if it loaded earlier, and reads BT.Stage.calm.
Before changing: the director calls step(dt) every frame. shade() is white for anything but 'page'.

### src/gfx/icons.js
Paints every thing's picture once and keeps it as a sprite at the exact size (about 20 MB cap, oldest evicted).
BT.Icons (draw, boxed, img, url, has, ids, sheet, order, ready, warm, clear), and creates BT.Things (new drawings) and BT.IconArt (old ones, inheriting from Things). Needs BT.Ink, BT.Cut.C.
The option `bone` draws the same picture as a pen drawing in bone white with hatched halftones, for things that rest on the black desk (Hud).
Never replace BT.Things or BT.IconArt, only write into them. A missing id draws a "?" tag and warns.

### src/gfx/figure.js
Shared living parts of students and bosses: posing, gaze, blink, limbs, hands, eyes, mouth, lightning, baked boiling sprites. Puts BT.Figure.
Needs BT.Ink (knife, boil, queue, haste, crop, canvas, drop, pts) and BT.Stage (view, epoch, now, pageToScene). grip() reads BT.Ink.pts at load, so ink comes first.
`F.hold` are the hands that hold something (docs/SCENES.md, "Hands").
Takes colours as arguments only. Sprites must be free()d with their scene; poser/gaze keep state per instance.

### src/gfx/hero.js
The kid you are, big: whole, in layers (for the picture at the end of the day), from behind, and your sleeve in the hallway. Puts BT.Hero.
Needs BT.Ink.knife, BT.Figure and BT.Cine.kit. Used by cine/endings.js and the three vignettes files. The little one on the map is drawn in cine/map.js.

### src/gfx/doodles.js
Blue pen drawings (glasses, moustache, tooth, horns, pox, X) that pile up on the opponent's face. Puts BT.Doodles.
Needs BT.Ink and BT.Figure.hash; every character calls draw(g, t, face) at the end of its head transform.
Doodles.list is plain data saved with the run: keep it to {k, seed}. Animation birth times live in a WeakMap. At most six (ORDER).

### src/gfx/paper.js
Everything paper: torn/cut sheets, sticky notes, tape, stamps, handwriting, wrapped book text, carved wood desk, and the "table" of moving things with real buttons over them.
BT.Paper (make, order, skin, paint, pose, act, table, flow, hand, carve, wood, planks, tape, clip, pair, stamp, strip, rim, drawRim, cast, lay, drawLaid, KIND, C, clock). planks: the teal desk with its scratchings. It is flat colour and black lines, without gradients; tones are its five colours (the black boards under the menus are the same boards with others), rings how the light of the lamp falls off in steps. Sides of a sheet: torn, rip (not so deep, for papers with words up to the edge), nick, soft, or {of, bend, fine}: a side that is torn in big waves (px into the sheet along its way). The white inside of a tear is one flat shape. strip: a torn piece of coloured paper, which is what every button is. rim and drawRim: the yellow paint round the torn edge of the one that is chosen, made out of the outline of that very sheet. lay and drawLaid: a sheet that lies still, with its shadow and whatever is on it, as one picture. Needs BT.Ink, BT.util.hash, BT.Stage; optionally BT.Skin, BT.Icons, BT.Rules.bondOf, BT.Type.
Fonts Hand, Thick, Pencil must be loaded. In make(), amp is fixed at 0, so the wet-edge path for sheets is currently inactive.

### src/gfx/look-1.js
The X, O, red pencil, soaked paper and yellow ready blade, drawn on a square of 100 units. Puts BT.Marx (not BT.Look).
Needs BT.Ink.knife and BT.Figure.line. Hand variants v 0..4 (HANDS, RINGS) must stay in step with whoever passes v.
Outlines are cached on the stroke objects. Paths are Path2D. crayon is the little brother's X.

### src/gfx/looks.js
The chosen look of the plain X, the O, soaked paper and lit/ready lines; keeps a cache of finished marks (about 24 MB, then emptied).
Puts `BT.Look` (C, art, v, X, O, red, soak, lit, ready, clear). Needs `BT.Marx` (the actual drawing) to be there when first called.
All coordinates are centred on the square; finished marks are cached by v/soak/pixel size, so anything that changes the picture must go into that key.

### src/gfx/marks.js
See the one it was written down with, above.

### src/gfx/marks.js
Special X kinds, copycat, frog, die, covers; cached pictures (Ink.shelf) and stroke-by-stroke writing.
Puts `BT.Marks` (KIND, OKIND, SIGN, COVER, draw, flat, o, sign, cover, stain, frog, sweep, held). Needs `BT.Ink`, optionally `BT.Look`; SIGN, COVER and OKIND are filled by gfx/signs.js.
A new kind needs a KIND entry (under/x/on, n); whatever changes a picture must be part of `nameOf`. `glue` is an alias of `sticky`.

### src/gfx/signs.js
What tricks and boss attacks look like on the page: signs, omens, moments, blows, how O's enter and marks leave. Puts BT.Signs.
Needs BT.Marks (returns early without it) and fills Marks.SIGN, COVER, OKIND, deleting older entries except COVER.any. Also uses BT.Ink, BT.Rules (foresee), BT.Look, BT.Hud, BT.Icons, font 'Thick'.
Draws only through the B object board.js hands it. A picture that throws is switched off for the session (safe()). Keys are sign icons, subject ids and "id stage" strings from the rules.

### src/gfx/board.js
The page: layout, layers, event playback, animations, light, finger preview, targeting. Puts BT.Board.
Needs BT.Ink, Stage, Light, Marks, Look, Rules, Scenes, Audio, util, Signs (looked up lazily).
Cached layers are keyed by a name built from their content (S.names): anything new that shows on them must go into the key, m.by (who wrote it) too. The event fold shuts and opens the page (S.press, S.film 'fold'): marks of the same src land inside it, everybody else's wait until it is flat. Delayed callbacks check S and S.gen; clock.drop() resolves waiters.

### src/gfx/faces.js, src/gfx/faces-big.js
The faces on the map as finished pictures (WebP in a data: URL, so that a canvas they are painted on can still be read): four of everybody, 184 points for phones, 380 for computers and tablets. index.html sends for one of the two, and GO! waits for it.
Puts BT.Faces[184 or 380][id] = { of, mouth, src }; src/cine/map.js hangs them up (`hang`, `framed`).
Before changing: never by hand. Whoever changes a person in src/subjects, one of the brushes (ink, looks, look-1, figure, light) or the way the map cuts a face out has to run `node tools/faces.mjs` afterwards (a quarter of a minute); `tests/faces.js` says so.

### src/gfx/epic.js
What a blow does to the whole glass: the living picture drained to black and white, turned over, or under one flat colour; how one becomes the next; brush, splats, drops, hearts and numbers in ink.
Puts BT.Epic (take, drain, hang, show, give, flood, burst, brush, hoop, cross, splat, drops, heart, number, slip, spell, dyes, colour, ahead, free, clear). Needs Ink, Stage; Board.state for where the page lies, its cut.all and rim for turning it over.
Before changing: three sheets as large as the glass ('tone', 'a', 'b'), made once per blow with composite operations, never per frame, and no canvas filter (Safari has none). Where black ends and paper begins is a border per person (OWN) and one for the page; whoever changes a palette looks at their held pictures. `colour` is the rule for s.flood: src/game.js and go.js ask it.

### src/gfx/go.js
The big moments as films on one clock: GO! counted and landing, chains, their three O's, a boss rising, the final blow.
Puts BT.Go (play, theirs, down, out, draw, letters, wide, rush, clear, free, covers, hand, busy). Needs Ink, Stage, Epic (when it loads), Board, Hud, Look, Light, Scenes, Doodles, Rules.WORDS, util.
Before changing: it wraps BT.Doodles.draw to learn where their face is, and shakes by moving the canvas element (style.transform). Game events are told from cues inside the film (in the final blow, 'win' from paint). See docs/STAGE.md. A film that throws ends itself: every event it owes is told once and its promise resolves. tests/films.js holds that.

## src/cine

### src/cine/cine.js
Plays cinematic scenes (one at a time, plus overlay wipes), takes their taps and keys on window in capture phase, and holds the shared drawing helpers. Load before the other cine files.
Puts BT.Cine: frame, over, wipe, play, skip, active, wiping, manual (read), kit (tube, dline, quad, oval, wrap, layer, cutout, hinge, bleed, paper, wear, palette, colors, beat, sfx, color constants, and the comb for everything dark: shade, dark, glow, join, teeth, and fall: one lamp, with a night around it that gets darker in toothed steps; it goes over what has been painted already, so only into pictures that are painted once). Needs BT.Ink, BT.Stage; optional BT.Audio, BT.Doodles, BT.Scenes.
Before changing: scenes are objects {dur, draw, begin, end, tapped, key...}; end() also runs on skip, so anything the game relies on must happen there too. kit.wear works by swapping BT.Doodles.draw/list for a moment.

### src/cine/title.js
Game side of the title poster whose markup, writing and discs live in index.html (BT.poster): beat, line under GO!, buttons, GO transition, and printing the name as a mark on paper.
Puts BT.Cine.title (a draw function with enter, ask, say, wish, forget, go, leave, print, ready, still, up). Needs BT.poster, BT.Stage, BT.Cine; BT.UI, BT.Audio, BT.late.
Before changing: the header says the owner fixed the look to the pixel, add nothing. The DOM element is inert under sheets; go() resolves once all is night, leave() takes the night away.

### src/cine/title.js
See the one it was written down with, above.

## src/ui

### src/ui/hud.js
The head (name, health bar, rounds to come, the trick, what is announced) and the panel (INK x PRESS, GO!, HOLD, the mark in your hand, heart, slots, pockets), the candy under the menu, and the button for the map next to the menu, all drawn on the stage canvas. It also draws what they say (every line on a torn strip of its own), the announcement strip, and the scratched wood of the desk, which goes on round the page (desk, asked for by Board.draw) and keeps what has been spilt on it in this fight (stains), lends everybody else the torn or brushed piece under a word (scrap for the canvas, slip for the document), runs the counting animation, and turns a finger into an action.
Puts BT.Hud there: sync, play, count, draw, desk, scrap, slip, press, drag, release, cancel, spot, zones, say, band, tell, wrong, weigh, nudge, thump, hush, clear, used, paintCandy, and the switches ask, armed, speed, lefty, sound, focus, resting, busy, state.
Needs BT.Ink, BT.Stage (view, epoch, calm, screen), BT.Look, BT.Rules (worth, risk, spots, tag, bondOf, synergies, WORDS.hud, TUNING), BT.Icons and BT.IconArt, BT.Board.glyph and at, BT.Paper.spark, BT.Type.KEYS, BT.Audio, BT.util.fmt.
Before changing: everything here is flat and drawn: one colour, a few strokes in one darker tone (streaks), a ragged edge; no bristles, no fibers, no gloss. S is what it was last told, not the run. play(event) moves it on, sync(run) snaps it to the truth, and wrong() lists every place where the two differ. Its clock only runs while draw is called, so a promise from play, say or band waits for frames. Whatever does not move is kept as a picture under a text key in keep(): a new thing that changes the look must go into that key. Single pieces (slabs, slips, the blot of GO!) are stamp()s on a shelf, painted once at the size they rest at (rest) and stretched while they move: a stamp without `rest` whose size changes is painted again in every frame. ahead() paints what will light up while the panel is still dark. place() is the only layout, in stage units, and bar() in desk.js repeats its proportions by hand.

### src/ui/skin.js
The inked look of everything that is HTML: paper, brush slabs, lettering, stamps and signs, painted on a canvas behind an element at its exact size and painted again by a ResizeObserver when the size changes. Also the glossary words in a text that can be touched, and the note that explains them.
Puts on BT: BT.Skin (stay, off, over, pace, attach, paper, slab, desk, splash, rule, word, words, stamp, sign, pic, candy, mark, gloss, letters, tell, hush, pull, tear, cut, measure, dpr, large, seen, rect, spot, C, RARE, rare, swipe, inked, ear). slab (every button) and tear are torn strips of paper from BT.Paper.strip. rare and swipe are the highlighter behind a knickknack's name: common green, uncommon blue, rare purple, from a boss orange.
Needs BT.Ink, BT.Type, BT.util.hash, BT.Stage, and at the time of drawing BT.Hud.paintCandy, BT.Board.glyph, BT.Icons and BT.Rules.WORDS (known, curly, glossary, plainOf). The font Thick has to be there, or the widths are wrong. Under every sheet lie the black boards of UI.dusk (desk.js).
Before changing it: the skin is a span with the class skin that is put first in the element. Whoever empties an element with replaceChildren has to keep that span or paint again. The seed of the drawing comes from the class and the text if none is given. gloss cuts text nodes apart, so call it after the text is final. Whatever is dark on light while it is chosen and light on dark otherwise goes through inked or ear, never through a CSS colour alone: the iPhone did not repaint the word.

### src/ui/sheets.js
The core of BT.UI: the stack of sheets and full screens (UI.ask, each one a promise; night: it lies on the black boards of UI.dusk, room: where on them there is space for something scratched), the DOM helper h, buttons, portraits, toasts, stars, UI.confirm (a sheet of its own, not the one of the browser), settings, keyboard, the invisible buttons over the HUD, and UI.meta, which is everything that survives a day (meta.unseen(m): what you own and have not been shown; meta.news(m), meta.heard(ids): what a boss has given back to the school and nobody has told you yet. see() writes it down with the win, whatever kind of day it is, so it does not depend on the event `opened`; meta.kinder(): does a day of your own begin in Kindergarten; came, shown and fresh: how you got a thing, whether you have seen its moment, whether it is still marked New).
Puts on BT: BT.UI with ask, h, el, fx, words, css, confirm, toast, star, stars, live, prefs, setPref, applyPrefs, onPref, mount, open, shutAt, meta.
Needs BT.Skin and BT.util.store before it, BT.Rules (TRINKETS, KITS, FEATS, MARKS, CONTRABAND, summary, mend) at run time, and UI.today, UI.kitOf, UI.signs from menus.js and school.js.
Before changing it: a click in a layer only counts if its finger also came down in that layer, and UI.confirm ignores the first 450 ms. The save has a version (v: 5) and a rebuild for older ones. The constant DAY is 4 while R.EDITION in rules/run.js is 5: whoever raises the edition has to raise DAY as well, or better read R.EDITION, because handIn and start compare a stored day with it.

### src/ui/menus.js
Everything that can be opened from outside a fight or in the middle of it: what the words on the title poster do, records (the office), show your work, how you play, the hall pass (pause), settings with copy and bring a save, and what a tap on the panel comes to.
Puts on BT.UI: title, office, sum, rules, pause, settings, bring1, handle, today, kindOf, whereabouts, fate, leave, el.kit, el.heart. Adds the four drawings office_yearbook, office_glossary, office_records and office_kinder to BT.IconArt.
Needs UI.ask, UI.el, UI.fx, UI.words, UI.css, UI.meta, UI.prefs, UI.setPref, UI.copy, UI.confirm, UI.live, UI.bring, UI.daily, UI.yearbook, UI.records, UI.glossary, UI.bag, UI.foe, UI.peek, BT.Cine.title, BT.util.store, BT.Game.save, R.worth and R.imagine.
Before changing: UI.leave and UI.fate are the only guard against losing a running day, and everything that starts a day must ask them. GO! and new day always ask UI.bring, unless the day begins in Kindergarten. Go home and Drop out keep their places on purpose. The save word is made before the tap, because a phone only allows copying at the moment of a tap. If BT.util.store.keeps is false the texts say that nothing is kept. "Show your work" (UI.sum) goes through the parts of the count in the order fight.js makes them: everything that adds, then everything that multiplies, with "so far" and every step in between as soon as something multiplies.

### src/ui/school.js
What the school keeps on file: the photographs of everybody (drawn once, stored as small JPEG under face.<id>), the red pen, the patches, dares in a link, copying to the clipboard, the daily homework and the yearbook.
Puts on BT: UI.photo, UI.face (jobs, later), UI.crossed, UI.el.snap, UI.signs, UI.remark, UI.deathLine, UI.patch, UI.dare (read, hash, write, open, begin, ask), UI.dared, UI.behind, UI.dayOf, UI.copy, UI.daily, UI.kitOf, UI.yearbook, UI.nice.
Needs sheets.js and menus.js before it (UI.el.kit, UI.today, UI.fate, UI.leave, UI.whereabouts), UI.shareText from report.js later, BT.Scenes, BT.Doodles, BT.Cine, BT.Look, BT.Paper, BT.Stickers and the rules (SUBJECTS, HONORS, WORDS.remarks, WORDS.people, worth, newRun).
Before changing it: a link is checked against fixed patterns and the game's own lists, and YEAR has to go up when old links stop being true. Links are only made on a top-level https page or if BT.HOME is set; in a frame the text goes out without one. dare.ask compares the stored day with the literal 4, dare.open with R.EDITION: keep both on R.EDITION. The yearbook reads the save once when it opens.

## src/subjects

### src/subjects/timmy.js
Kindergarten: Timmy in crayon (room, sun, poses, hands, shadow). Sets `BT.Scenes.timmy` {moods:['crossed'], solo, palette, build, free, classroom, student, studentHand}.
Needs BT.Ink, BT.Figure, BT.Stage, optionally BT.Doodles (used only for face anchors, `only: []`).
He is the one who is NOT ink on bone: no pots, no flood. The wall, his big paper and the other drawings (`snail`, `house`, `hors`) are all in the one kept picture L.room; `old(c)` is a crayon that has faded, so that they stay behind him.
Before changing: `moment()` computes a frame once, cached by `keyOf(t,s)`; a new state field that affects the pose must go into that key. Sprites are listed in K.sprites (baked/freed there).

## src/ui

### src/subjects/eddie.js, src/subjects/corruption.js, src/subjects/basement.js
Who sits under the school, and what stands behind them. BT.Basement is the cellar they share, Grout's closet included: the shapes of the light (pool, beam), the bricks in it (masonry, lit), pipes, and a dozen old things in the dark (put). Everybody mixes his own paint for it (T) and keeps the room as a picture; only watch, the two eyes, is painted per frame. Without basement.js all of them still have a wall.
One lamp a room, and the second round is the darker one: Eddie's lamp goes out and everything is SOLD, the pipes of The Corruption let go and it comes down both sides, and in the third round what stood there floats in its throat.
Eddie is put together from the parts of the stall (`Cine.stall.pieces`), so whoever changes his face there changes it here. His entrance is `film(g, u)`, on the whole glass, a function of the second: out of the pipe, afraid, then the goo. It is slow on purpose. Both have a film for the end as well (`defeat`, played by `Scenes.film` in game.js).
The Corruption wears one thing of every boss of today (`s.loot`, or `BT.Scenes.corruption.loot`) and has three rounds: the heap, the heap that has eaten your picture, the inside of its mouth. Its tongue is the principal's tie and begins in the throat.
Before changing: one face, one mouth, and never more than two hands (the tentacle has suckers, it is no hand). Eddie has a `border` of his own, so that in the black and white of a GO! the lit wall is paper and his hat stands in front of it.

### src/ui/coach.js
The tutor: six short notes, each waiting for its moment, one strip of paper and one blue arrow, drawn on the game canvas. And Kindergarten, a run of its own (run.toy) with Timmy, where the notes are silent and he speaks himself (`lesson`: his sheet of paper, `point`: the arrow, and the lines that flash up on the larger page).
Puts on BT: UI.tutor (draw, active, known, hand, shows, lesson, point, tap, read, say), UI.kinder (call, day, over).
Needs BT.Light.C, BT.Ink, BT.Stage, BT.Hud.spot, BT.Board.at, R.geo, R.newRun, R.walk, R.TUNING.pay and R.WORDS.tips. It is called once a frame by game.js.
Before changing it: what has been learnt is kept in the save as notes. In Kindergarten a set of its own is used and joined to the real one when it is over. The order of NOTES decides who speaks first.

### src/ui/card.js
One card for everything (knickknack, taped pair, mark, contraband, what you brought from home, person), the bag with its shelves, selling, taping and moving, and the small note above the page in a fight.
Puts on BT.UI: card (with card.gain and card.whyNot), bag, case and thing (both are the bag), foe, who, peek (with peek.hush and peek.on). It writes UI.shutAt and calls UI.onPeek.use and UI.onPeek.more, which src/game.js sets.
Needs BT.Rules (text, grade, spots, canSell, priceOf, sell, canTape, tapeUp, shift, usePocket, pocketTargets, targets, pageSpec, synergyOf, keysOf), BT.Skin, BT.Icons, BT.Board.glyph, BT.Paper (pair, tape), BT.Acts for the moving pictures, UI.tiny (desk.js), UI.bondOf, UI.keyword and UI.found (found.js), UI.photo and UI.face, BT.Hud.used.
Before changing: selling, taping and moving exist only if on is given and the phase is map, page, desk, stall or study. The bag changes run directly, so whoever opened it has to bring its own numbers up to date afterwards. One listener on the document puts the small note away at the next touch, wherever it lands. Two things count as the same if their first id is the same. Move makes the row of buttons again at every press: over() sees to it that the new button lies under the finger and has the focus (tests/bag.mjs). Pictures on a card go through stand(), which paints them together with their shadow; there is never a ground under them. The strip at the top of the bag is what you brought, with the first sentence of R.KITS[id].now; it is not there on somebody's first day and while somebody tapes. While somebody tapes, sel holds what is chosen (none, one or two); null means nobody is taping. What is chosen lies in the two places under the row (places), and with fresh one of the two may be a knickknack nobody has yet: desk.js and shop.js open the bag that way when there is no room, and the rule that takes it is theirs.

## src

### src/game.js
`BT.Game`, the director: one frame, the thumb, the keyboard, showing events (`present`, one after the other, `Board.play` and `Hud.play` and `feel`), and the day (`day()` asks `R.phase(run)` what comes next and calls the screen for it). `forever()` begins, `title()` is the poster, `save()` after everything that changes.
Before changing: rules never happen in here. A promise that may never come has to go through `guard`. `debug()`, `spot()` and `button()` are what the tools and tests hold on to. run.unpacked: Kindergarten is over and nobody has chosen yet. The pale X (tent, dream, ponder) lives here, is never saved, and commit, hold and go write it. title() puts a lost day away once its report is written.

## src/audio

### src/audio/engine.js
The Web Audio graph, the instrument bank (rendering in workers), voices, iOS keep-alive, place-to-song choice and the public API. Puts BT.Audio (init, unlock, ready, music, stopMusic, preload, warm, intensity, duck, stinger, beat, toBeat, dread, lit, hum, setVolume, mute, volume, now, stats, renderOffline, songFor, _), creates BT.AudioParts and BT.Songs, and adds Parts.lit.
Needs Parts.toolkit, instruments, effects, renderer, loadSong, Deck (sfx*, sting, hum, waiting, air etc. are partly optional) and BT.Songs from the other files; src/game.js calls unlock on pointerup/touchend/keydown.
Before changing: the worker is built from the functions' own source text, so toolkit, instruments, effects and renderer must stay self-contained (no outer variables, no minifying). PLACES/NEXT hold the song ids; A.warm runs on DOMContentLoaded only if the page is still loading. While everything is turned down (`A.silent()`) nothing is made or played, the context is suspended, and S.later remembers which song to begin with.

### src/audio/instruments.js
DSP toolkit and every computed instrument/drum kit (no samples). Puts BT.AudioParts.toolkit, .renderer, .instruments; .renderer takes an optional effects builder supplied elsewhere (D.fxDefs, D.renderSfx).
These functions are sent to Web Workers as source text, so they must close over nothing outside: everything comes through D. Songs name instruments and kit letters by id; `lite` jobs (no workers) render at 22050 Hz.

### src/audio/music.js
See the one it was written down with, above.

### src/audio/music.js
Parses the song format, compiles songs to bars, plays them (Track, Deck), and runs stingers, boss round changes and the hummed boss "guest". The head comment documents the format.
Puts on BT.AudioParts: compile, parseChord, parseKey, voiceChord, midiOf, nameOf, parsePat, songSeconds, loadSong, Deck, Track, STING, sting, turn, unplug, hold, themeOf, themeFit, hum, humNeed, tonal.
Needs BT.Songs, BT.Audio._ (nap, SLICE), a sound bank (zoneJobs, find, want, open, root, cost, listeners, D.defs) and a graph (gain, space, musicIn, stingIn, admit, voices, hole, cue, blow, over).
Know first: stingers' RANK and graph.cue decide who answers a GO; bad song data is warned and skipped, not thrown; long one-line statements.

### src/audio/sfx.js
- All sound effects, synthesized (no samples; the announcer is in voice.js). `Parts.effects(D)` defines every sound with `D.fx(id, meta, render)` (runs in workers); the second half plays them: render ordering, per-place preloading, STAGE hooks (timing, variants, ducking, band stops around a GO), held loops, building ambience.
- Puts `BT.Audio.sfx/hold/air/sfxList`; on `BT.AudioParts`: effects, sfxInit, sfxNeed, sfxFor, sfxTune, sfxRest, playSfx, holdSfx, waiting, calm, air, airTick, ready, looseSting, sfxPlaces.
- Needs the toolkit on D (buf, modes, burst, eq, room, def, random, loopXf...), the bank (want/find/zones/open), the mixer graph (admit, voices, rings, hole, duck, gate), Parts.tonal/hold/unplug/sting, `A._` (S, warnOnce, audible).
- Before changing: ids are referenced by name in PLACE, TURN/DESK/PAGE, WITH and STAGE, so rename in all. `len` caps sound and notes. The header comment still lists draw_x1/draw_x2/draw_o names; the ids in code are draw_x and draw_o.

### src/audio/voice.js
The announcer: TIC, TAC, GO! three blows of 0.2 s each, as text, one letter a sample (7000 a second, 3 bits), unpacked by `Parts.voice(D)`, which runs in the workers next to `Parts.effects`.
Puts Parts.voice; the sounds are voice_tic, voice_tac, voice_go. Asked for by src/cine/title.js (`speaks`, `go`) and src/gfx/go.js (`out`), played by `speak` in sfx.js's STAGE.
Before changing: do not edit the letters, tools/audio/voice.py writes them (it needs flite and pyworld) and says where the voice comes from and under which licence. tests/voice.js holds that he is there, stays under the strokes and is asked for once.

## src/audio/songs

### src/audio/songs/title.js
See the one it was written down with, above.

### src/audio/songs/title.js
BT.Songs.title, "Three in a Row", D minor 120: the game's main tune, which other songs quote.
Needs only the sequencer and the instrument/kit names it lists. Section names are used by form, loop and starts.

### src/audio/songs/kinder.js
BT.Songs.kinder, "For One Finger": the main tune on toy piano, with traditional Hot Cross Buns on recorder. Own score/combo stingers.
Needs the 'toy' instrument (also its count instrument).

## src/cine

### src/cine/morph.js
The boss metamorphosis (about 3.8 s): she shuts her eyes, ink rises, it is dark for half a second, he bursts out. No eye opens in between (the owner's wish). The player's doodles go under with her and come back on the boss.
Puts BT.Cine.morph, morphScene (for tools), inkFront. Needs BT.Ink, BT.Stage, BT.Figure, BT.Cine.kit.wear, BT.Type, BT.Board; a BT.Scenes entry (classroom, world, student, studentHand, boss, bossHand, palette, optional morphBeat).
Before changing: beats are in BEAT, and transform_rumble is cut to fit them. In the burst one sees his shadow whole and small (BOX is larger than the window for that), standing behind a black ground; nothing else belongs into that picture. From BEAT.shut on F.blink is overridden while the student is drawn. The boss's left arm is up from the burst on and comes down in one piece (armAt: body and hand are given the same lift), so it is never without its hand. The student's hand stays on the page until the ink has it. morphBeat runs 0.33 s earlier than its own numbers say. onBoss is also fired from end(), so a skip still changes the music.
Its pictures: a list in begin(), each with the moment it has to be there. jobs() hands them out, rehearse() in src/game.js has them done while the last words are said; what is missing then is made in the first 0.3 s or in the dark, never while something moves. The rows under the page are not painted (inkFront's hide), so the page has to stay opaque there.

### src/cine/map.js
See the one it was written down with, above.

### src/cine/map.js
The floor-plan map of a period: layout, the pre-painted sheet, lit rooms, face photos of the kids, the boss at the top, info slip, bottom strip, unfold and walk-in. Also the page wipe. With `look: true` the same map is only looked at, out of the middle of a fight or a story: nobody walks, the strip at the bottom is the way back.
Puts BT.Cine.map (with plan, scribbles, him, ahead, forget), Cine.ROOMS, Cine.pageWipe, kit.star, kit.emblem; ensures BT.Rules exists. Needs run.map/at/trail, R.pageSpec, R.spots, R.WORDS/SUBJECTS/VOICES/CONTRABAND, BT.Ink, Type, Look, Icons, Scenes, Hud, Audio, util.
Before changing: scenes are borrowed (S.build is trapped, I.queue muted) and may be taken over by someone else; night colors are made by overriding fillStyle/strokeStyle/drawImage on the context. Layout is computed when the map opens, in units of a 390-wide sheet. What is written on it may only depend on the map (`jotted`), never on the size of the glass: `tests/map.js`. The faces upstairs are painted in advance, see src/gfx/faces.js; only who is missing there sits (`sit`), and then the sheet becomes a data: URL image, with the canvas kept until that loads. `sit` takes more than an id: never hand it bare to map() or flatMap(). In the last hallway the sheet is his suit: crown() finds the part of S.boss that paints the head, bust() lets only that through, front() lays it on top. A scene has to call Doodles.draw inside the same save as the head.

### src/cine/map.js
See the one it was written down with, above.

### src/cine/down.js
The map of the basement: somebody tears the school map off below the ground floor, and under it there is nothing but darkness. The first stop is still on the ground floor: the basement door, with Mr. Grout in his frame next to it, who says that you do not wanna go down there. When he is beaten and his desk is cleared, game.js (mapStop) shows the film of the door (Cine.door, src/cine/door.js), `R.openDoor` notes that it has been seen, and this map opens with `dawn: true`: the light goes down in front of you, from the door to the ladder, the shop, the last door and the lake (DAWN, lights).
Puts Cine.down (with plan, ahead, forget). Cine.map hands over to it as soon as `run.deep` is set, so nobody else has to know that there are two maps. Needs `Cine.map.kit` and `Cine.map.kid`, BT.Goo, R.guarded and what map.js needs. Its words are `R.WORDS.down`.
Before changing: in the dark (`hidden`, from R.guarded) plan() knows of one stop and no other, and that is what keeps fingers, keys and the note from finding one: never put the others back in to hide them by hand. The two sheets, dark and lit, are two pictures with two keys. Eddie's room has to look like the shop of the school map until somebody has been in it (SHOP), nothing on this map may give him away. The last door says that it is shut, and not who is behind it. The goo comes out under the door and never from under Mr. Grout. `tests/map.js` measures both sheets on every glass.

### src/cine/door.js
The film after Mr. Grout in the basement: the taped skeleton key floats in by itself, hangs in front of the lock, goes in, sticks, turns, the bolts go back, and the door swings open with the key still in it. Then down the first steps, and the map of the basement takes over.
Puts Cine.door (a film: at, haste, calm, cues, dur; draw(g, u) paints any second of it; standing(g, o) is the door, shut, for his room in the fight; ahead, free, camera, pose, box). Needs BT.Key, BT.Goo, BT.Cut, BT.Figure, Cine.kit, and the sounds key_in, key_no, key_turn, lock_clunk, steel_open, deep_breath.
Before changing: draw remembers nothing, so a phone may be turned at any moment. Nobody holds the key, and it has no face that moves: only a light in its eyes. The door on the map (down.js) has to look like this one. The lock and the whole key have to stay on the glass until the bolts are back: `tests/door.js`.

### src/cine/stall.js
Eddie's shop: door, Eddie with his coat of wares, price tags, his hands' jobs, speech bubble, flush exit.
Puts BT.Cine.stall: enter, draw, leave, sheetTop, at, spots, stock, pick, glow, say, act, react, ticket, picture, night, free, state. Needs BT.Ink.knife, BT.Stage, Cine.kit, BT.Icons, BT.Board.glyph, BT.Paper, BT.Skin.candy, BT.Rules (TRINKETS, stall.view), BT.Figure.
Before changing: seven ware slots in fixed pin order, slot 7 (the shake slip, on his shirt) and slot 8 (the Upgrade slip, inside the coat); BT.UI.stall lays DOM buttons over spots(), so pin positions and those buttons must agree. Calm mode skips the animations and resolves at once. When it lies across (across, hall, walk) he stands at one side, the scrap hangs on the wall beside him (at.paper), and a row of doors stands in front of it all (they end above the floor, carry no numbers, and what stands under them is `stands`: his shoes, somebody's, or only porcelain; when he has flushed himself nobody stands there); UI.night.free says how much of the glass the strip leaves him.

### src/cine/stall.js
See the one it was written down with, above.

### src/cine/endings.js
Boss defeat (with a special last cut for the principal), expulsion, and the victory picture.
Puts BT.Cine.bossDown, expelled, victory. Writes run.wore. Needs BT.Ink(.knife), Stage, Cine.kit, BT.Scenes, BT.Rules (SUBJECTS, TRINKETS, line), BT.UI (deathLine, tutor), BT.Icons, BT.Type, BT.Figure, BT.Hero, BT.Board, BT.Fx, BT.Game (run, face), BT.Audio.
Two endings: `run.cleaned` (the goo in the basement is beaten) is a bright day, a sun without a face, everybody happy. Without it the goo comes up as a silhouette in front of the sun (loom), and they have seen it.
Before changing: the pictures of you and of the class are painted ahead, one a frame (album.jobs), and none while you turn round. What stands still in expelled and victory is one picture as large as the glass (plate): laid down one to one it costs next to nothing, a scaled one costs four times as much. game.js swaps music in bossDown's onRoom, which only fires if the scene gets that far (a skip misses it). Victory reads run.beaten and run.wore and stays up until tapped.

## src/gfx

### src/gfx/things-0.js
The drawing knives for item pictures (BT.Cut) and the first nine pictures on BT.Things.
Needs BT.Ink, an existing BT.Things, BT.Marx, BT.Look, font 'Thick'. Other drawers destructure BT.Cut, so it loads before them.
Shapes are cached by string; use at()/move(), not g.rotate, or the light turns too.

### src/gfx/things-1.js
Knickknack drawings for HOLD and LONG (hallPass, marbleJar, laminator, gum, volcano, ... rubberBand).
Writes into BT.Things. Needs BT.Cut (from things-0.js); coordinates -46..46.

### src/gfx/things-2.js
Drawer 2 of the knickknack drawings (mirrorTape to photocopier).
Adds to BT.Things. Needs BT.Cut (the knives, explained at the top of things-0.js).
Before changing: 100-unit style coordinates, and outlines must still read small.

### src/gfx/things-3.js
Item pictures for the soaking and quick-player sets; only adds to BT.Things.
Needs BT.Things, BT.Cut and BT.Ink. Pictures stay within -46..46 round 0,0.

### src/gfx/things-4.js
Drawings of one drawer of items (firecracker ... apple, cootieCatcher). Adds functions to `BT.Things`. `T.cootieCatcher.snaps(g, 0..2)` is the same thing shut, half open and wide open, for its show.
Needs `BT.Things` and the knives in `BT.Cut` (things-0.js) loaded first.

### src/gfx/things-5.js
Drawer 5 of the knickknack drawings (bicorneHat to w7).
Adds to BT.Things. Needs BT.Cut and BT.Ink.sample (for the tapered band helper).
Before changing: w5, w6, w7 share one pocket and ring helper.

### src/gfx/things-6.js
Drawings of the ten pocket items (juiceBox ... doctorsNote). Adds to `BT.Things`.
Each is shrunk and centred by the FIT table at the bottom, so every FIT key must have a drawing. The ids are used by rules, sfx and art; the shown names live in rules/kits.js.

### src/gfx/things-7.js
Empty drawer: only destructures the knives, draws nothing. The small glyphs it was meant for come from icons-d.js.
Needs BT.Things, BT.Cut.

### src/gfx/things-8.js
The four of knacks-lit.js: Magnifying Glass, String Lights, Glow Stick, Disco Ball. Adds to BT.Things. Needs BT.Cut.

### src/gfx/feats.js
What a boss's knickknack does on the page: sixteen shows, one each, four small ones for what is lit (knacks-lit.js), and one for a red pencil that has been stopped (Cootie Catcher). Puts BT.Feats (begin, loop, mask, stand, sweep, ids).
Needs BT.Cut and BT.Things (so it is loaded after them, late), BT.Signs.tools, BT.Look, BT.Hud.spot. The rules say `{ t: 'feat', id, cells, ... }` before anything that comes of it (src/rules/trophies.js); board.js (PLAY.feat) asks `begin` and gets when it is out of the way (hold), when it gets to which square (due), how an O leaves (out), noises and jolts (beats), and what the page itself does (film: globe, swirl, drawn in board.js). Whatever is told with the same src meanwhile lands at that moment, everybody else waits, a film as well (`Board.shown`). The second time in a fight it runs faster. With reduced motion one still picture (`still`), and nobody waits.
Two of them are not there: the Infinity Sign is part of the GO! film (go.js, L.laps, calls `loop`), and the Inkblot is the older fold in board.js. What is under the lid of the Mystery Meat stays off the shelf until it is served (`Hud.promise`, `Hud.serve`). tests/feats.js paints all of them.

### src/gfx/icons-a.js
Icon art for common and uncommon trinkets, interface glyphs and letter grades. Merges into BT.IconArt.
Needs BT.Ink (form, blot, brush, TAU, boil). Each entry is (g, P) with palette P, including a mono variant.
How to add one is explained in icons.js. The paperclip entry has eyes and a comment that echoes Microsoft's Clippy.

### src/gfx/icons-b.js
Older-style art for rare/mythical/signature trinkets, backpacks (pack_*) and door bonuses (bonus_*), with a FIT table of scale/nudge.
Writes BT.IconArt (plus non-enumerable bare aliases). Needs BT.Ink.
A new BT.Things entry of the same id takes precedence in BT.Icons.

### src/gfx/icons-c.js
Icon art for the starting bags (`kit_<id>`). Adds to `BT.IconArt`. Needs `BT.Ink`; drawn through BT.Icons (gfx/icons.js).
64 unit box; FIT scales per id; the little ABC alphabet has only A D M O X Y.

### src/gfx/icons-d.js
Art for contraband (pocket_*), line kinds (move_*), style marks (style_*), map stops (node_*), payouts (pay_*), heart and tape.
Writes BT.IconArt. Needs BT.Ink. style_stamp borrows icons-b's stamp; style_soak equals style_deep.

### src/gfx/icons-e.js
Icon art, part five: 16 knickknacks in a 64 unit box.
Adds to BT.IconArt. Needs BT.Ink (form, blot, brush, hatch).
Before changing: must read at 34 px. P.mono switches to black-and-white shading. FIT scales and nudges each one into its box.

### src/gfx/icons-f.js
Art for thirteen more items (earPencil, walkieTalkie, stickerAlbum, dressCode, crayons, classPhoto ... icePack).
Writes BT.IconArt. Needs BT.Ink (form, blot, brush, pts, sample).

### src/gfx/icons-g.js
Thirteen more item icons (grudgeList ... goStone). Adds to `BT.IconArt`. Needs `BT.Ink`.
Same 64 unit box and FIT convention; `P.mono` variants must stay legible.

### src/gfx/acts.js
The half-second animation of each knickknack and pocket item, by cutting up the finished icon sprite.
Puts `BT.Acts` (draw, warm, again, secs, has). Needs `BT.Ink`, `BT.Icons` (draw, PALETTES), optionally `BT.Stage.calm` and `BT.Things`.
Cut coordinates depend on the old icon art: if `BT.Things[id]` exists, an act that cuts is replaced by the generic hop. ROOM holds scale/nudge per act; at u 0 and 1 it must equal the plain icon. inkblot clips by itself, because acts with cuts are switched off for pictures from BT.Things.

### src/gfx/stickers.js
Eight die-cut stickers: printing, drawing, peeling, slapping on, backing hole, DOM image as data URL.
Puts `BT.Stickers`. Needs `BT.Ink`, the fonts 'Thick' (gold star), optionally `BT.Stage` (calm, onResize) and `Ink.queue`.
Sprites are cached (store with a size cap) and cleared when the stage reports lost canvases.

### src/gfx/vignettes-a.js
Hallway pictures 1 to 7 (vending, lostfound, firedrill, photo, swap, nurse, gum) and the Study Hall, with the shared stage (bake, scene, tools).
Puts BT.Vignettes[id] (draw, build, free, picks, dur) and BT.VignetteKit for vignettes-b. Needs Ink.knife, BT.Figure, BT.Stage, BT.Cine.kit (the comb), optionally BT.Icons/IconArt.
Before changing: pick names are matched to R.EVENTS. Box is 340 high, x 0 in the middle, and -170 to 170 is always to be seen: paint to 250. Every room has one lamp (kit.fall) and, in the black corners, things in GLOOM and GLOOM2 that one only finds on a second look. Baked layers go on Ink.queue when there is one.

### src/gfx/vignettes-b.js
Hallway scenes answers, armwrestle, closet and forge. Registers them with `scene()`; exports nothing else.
Needs `BT.Ink.knife`, `BT.Figure`, `BT.VignetteKit` (from vignettes-a.js, loaded first), BT.Ink.
`q` carries u, clock, pick, won, calm, see(), item/got/give; pick indexes follow each scene's `picks`.

### src/gfx/vignettes-c.js
Three animated hallway event pictures: trenchcoat, secondgrader, capsule, each with idle and two chosen-option endings.
Registers through BT.VignetteKit.scene. Needs BT.Ink.knife, BT.Figure, BT.VignetteKit (vignettes-a.js), optionally BT.Stickers.
Choice ids in picks ('deal'/'tell', 'give'/'walk', 'bury'/'dig') and timings in dur must match the event rules.

## src/subjects

### src/subjects/history.js
History subject: Norm behind a wall of books, and the Napoleon boss (campaign sky, horse, two hands, hoof telegraph and cavalry attack), all canvas drawing.
Puts `BT.Scenes.history` (moods ['crossed'], palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat).
Needs BT.Ink.knife, BT.Figure, BT.Stage (crisp layers, view, calm), optional BT.Doodles, fonts 'Hand' and 'Thick'.
Before changing: draw functions depend on build() and share module state (N, B, H, Q, L, wet). Poses blend through actor() with the SPAN/PLAIN/LATE tables, so a new pose key needs its place there.

### src/subjects/myth.js
Mythology class (Zoe) and boss Zeus: room, student, Olympus, boss, page-space bolt attack, change-scene beat; drawn on canvas with its own spring "actor" pose system. Zoe's room is where the school keeps its plaster casts, at night, with weather at the window (and a goat); Olympus is night in layers with a temple far out, and in round two it burns from behind (`paintSky` modes 0, 1, 2).
Puts BT.Scenes.myth (moods, palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat).
Needs BT.Ink (knife, queue, sample via shapes), BT.Figure, BT.Stage (crisp layers, view, calm, shake, coordinate converters), BT.Doodles (optional), font 'Thick'.
Before changing: `PLACE(view)` (Zoe) and `SHRINE()` (Zeus) say what stands where on which width; the sky in Zoe's window is a clip without the man who stands in front of it (`glass`, `BUST`), so move them together. Her colour is one wet star out of her face (`front`, `tint`, `soak`) from flood 0.36 on; before that only the sky reddens. Every pose key needs an entry in KID_OF/GOD_OF and PARTS; attack timing is shared between pose tracks, BOLT and STAB constants; new baked layers/sprites must be registered so free() releases them. It is the template other subjects copy.

### src/subjects/biology.js
Biology class (Bea) and boss Mother Nature: greenhouse at night with jars that look back, magnifying glass that redraws her face, night jungle (round two: thorns and jaws), flower/fly-trap head, mouse stampede attack.
Puts BT.Scenes.biology (same hooks as myth, moods ['crossed']).
Needs BT.Ink (knife, sample, normals), BT.Figure, BT.Stage, BT.Doodles (ring() is called at load time for TREE, so doodles.js must load first), font 'Thick'.
Before changing: its pose system (mover/player, WAY/PART/TEMPO) differs from myth's; JUMP constants tie the paw to the mice; fangs and jaw sprites are baked late in world(). Where things stand in the greenhouse is decided by `stand(v)`, who looks out of the jungle by `watchers(v)`, both by the room there is beside the head. The rooms are kept pictures (L.*), only eyes, pollen, the lime in the jars (s.flood up to 0.3) and the round-two `jaws` are painted live.

### src/subjects/physics.js
Physics subject: Newt hanging upside down in a dark room lit through a hole in the ceiling, and the Isaac Newton boss (profile; phase two turned over, front view, negative colours) in a night of falling things, with the apple telegraph and attack.
Puts `BT.Scenes.physics` (same set of members as history, and `border()`: in phase two his red skin is paper under GO!).
Needs BT.Ink.knife, BT.Figure, BT.Stage (layer, view, sceneToScreen, screenToPage, calm), optional BT.Doodles.
Before changing: every pose key needs an entry in KID_PART / LAW_PART (its spring). boss and bossHand share the clock and the held dying pose (leaving()). N.at and N.neg, set while drawing the arm, are read by the attack and telegraph (N.neg by border() as well). `back` in a pose: 1 we see the back of that hand. LAB: accent things are holes in the ink layer, their colour lies beneath (`ripe`, `tint`); L.loud and L.over are painted late, in a quiet moment. ORCHARD: phase two paints the same orchard mirrored about MIRROR; lit tree and falling things are sprites in W.

### src/subjects/chemistry.js
The art and animation for the Chemistry fight: Molly (student), Dr. Meltdown (boss, a face in a flask), their hands, Molly's laboratory at night, the cellar of boilers (ROW: where they stand and what they are called; paintSky round one, paintFire round two), the acid attack and the phase change. Canvas drawing only.
Puts `BT.Scenes.chemistry` = {moods:['crossed'], palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack{dur,hit,draw}, morphBeat}.
Needs BT.Ink.knife, BT.Figure, BT.Stage (layers, calm, view, coordinate transforms) and optionally BT.Doodles; fonts 'Thick'; a state `s` (mood, moodT, hurt, load, flood, lift, enraged, hp, beat, talk, calm, morph, glow).
Before changing: build() must run before any draw and free() drops everything; module state is time-based (springs, `wet` colour wash, `once()` for dying), so calls assume advancing `t`. A glove shows its back (three lines, D.behind) or its palm (none): `back` in the pose.

### src/subjects/math.js
Math: Cal in his room by night (ink until the last blow; the moon is the first thing that is gold), Count Calculus in a castle hall with a smaller Count on every step, and in round two over a well full of eyes; ZERO telegraph/attack, morph. Sets `BT.Scenes.math` {classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat, build, free, palette, moods}.
Needs BT.Ink.knife, BT.Ink (sample, normals, pts, area), BT.Figure, BT.Stage, fonts 'Hand'/'Thick', optionally BT.Doodles.
Before changing: poses go through `rig/chase/arrive`, so a new pose field needs a REST/SEAT default and an entry in WHOSE/LORDS. Cal's room is one painting (`paintRoom`) in three pots of colour (`POT`, `dyed`): layers `room`, `dusk`, `hue`; `dusk`, `hue` and the boss' `night` are painted lazily, one at a time. `stair(i)` and `round(q)` say where a step is, for the painting and for whoever stands on it (`QUEUE`, `EYES`). Module vars P, Q (pot, tint) and W (world) are global within the file.

### src/subjects/art.js
Art class: Dot across the desk (classroom, student, studentHand) and the boss Mona Leer (world, boss, bossHand), plus telegraph, attack ("STROKE", page space) and morphBeat. All drawn on canvas.
Puts `BT.Scenes.art` = { moods, palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat }.
Needs `BT.Ink.knife`, `BT.Figure`, `BT.Stage`, optional `BT.Doodles`, fonts "Hand" and "Thick". Reads from state s: mood, moodT, hurt, flood, enraged, hp, load, lift, talk, beat, calm, morph, glow, look.
The gallery behind Mona is painted once (`L.wall`, `L.night`, `L.floor`); what hangs there (the duchess, the rule, the arch with the rooms behind it) is placed by `hangs(view)` and left out where there is no room. Alive in it: the eyes of the portraits (`peer`), the lantern on the mountain (`wanderer`), the moth, her lamp (`burns` says when it flickers, never with calm). The frame is four sprites laid in leaning strips (`bent`), in the second round nine pieces (`W.bits`).
Before changing: module-level R/D/W/M/L exist only between build() and free(). Poses are spring-driven (mover + WAY/PART/TEMPO), so a new pose key needs a base value and a PART entry. L.loud and L.night are painted lazily (skipped in build). Much state is time-keyed, so head and page hand must be drawn with the same t.

### src/subjects/music.js
Music class: Viola (classroom, student, studentHand) and The Maestro (world, boss, bossHand), with telegraph, attack ("TUTTI") and morphBeat; wet-ink colouring by s.flood. Viola sits in the music room in the evening (somebody lives in the tuba, the metronome keeps the beat); the Maestro's hall is seen from the pit, and in round two the organ behind him is on fire.
Puts `BT.Scenes.music` (same shape as art).
Needs `BT.Ink.knife`, `BT.Figure`, `BT.Stage`, optional `BT.Audio.beat()` (falls back to a clock) and `BT.Doodles`.
Before changing: `PLACE(view)` says what stands where in Viola's room. In `glove` a finger bends once (`bends`), only a hand that has hold of the stick goes all the way round it; the back of a glove has three lines and its little finger on top, the palm has none. TUTTI's timings are shared with its sound effect. Layers dusk, color, throat, upper, lower are painted lazily, not in build(). The pose functions (actor, KID_ACT, MAN_ACT) need pace/parts entries per mood/key.

### src/subjects/music.js
See the one it was written down with, above.

### src/subjects/gym.js
The same for Gym: Dash (student), Coach Carnage (boss), hall (the gym at night), arena (a stadium at night, with LAPS OWED and, in round two, STILL IN), the dodgeball line-up attack (`cells`, `plan.both/side`) and the phase change.
Puts `BT.Scenes.gym` with the same set of keys as chemistry, and `border`, a function: where black ends in his held pictures, another place in round two.
Same needs as chemistry (also BT.Figure.drop/hand/sprite; fonts 'Hand' and 'Thick').
Before changing: `mover`, `spring`, `late`, `wash`/`seep` are a separate copy of chemistry's; idle runs short "shows" (snap/lap/box, lunge/tender) picked from moodT; LINEUP timings are shared by the coach's attack pose and the attack effect. What is worth reading in a room lies below `v.t + 37`: in a fight the line that says what they do covers the rest.

### src/subjects/lunch.js
Lunch: Patty, the Lunch Lady and meatloaf phase, the canteen after closing time, the kitchen lit from below (`places()`: what there is room for on which glass), CLEAN PLATE telegraph/attack. Sets `BT.Scenes.lunch` with the same hooks as math.
Needs BT.Ink.knife (+ BT.Ink.sample/pts), BT.Figure (poser, hand, combed, mix), BT.Stage, BT.Light (optional), BT.Doodles (optional), fonts 'Hand'/'Thick'.
Before changing: colour flood is stateful (`wet`, needs the captured canvas transform); phase two is delayed by `risen()`; `steady()` mutates LADY_SPEED/PATTY_SPEED.hurt; springs are cut on mood change. In round two only the meatloaf has a face of hers; it wears her things and holds the ladle. The pot has one lid: while she hides behind it, `pot()` draws none. The rabbit is in its pot in round one and beside the tins in round two, never both.

### src/subjects/geography.js
Geography art: Rhodes (student), Atlas (boss), classroom, the edge of the world at night (mountains, a sea that falls over the brink, lighthouse), the volcano isle holding the page, and the quake telegraph and attack. All canvas drawing and posing.
Puts `BT.Scenes.geography` (moods ['crossed'], palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack{dur,hit,draw}, morphBeat).
Needs BT.Ink (knife, sample, queue), BT.Figure, BT.Stage (calm, view, crisp), optional BT.Doodles, fonts 'Hand' and 'Thick'.
Before changing: state is module-wide (R K W A L, wet/born), build() and free() must pair. A mood key with "2" is round two (s.enraged > 0.5); keys absent from poses.rest are dropped by F.mix. Color pictures (K.late) are baked only once the flood starts and freed by world(). In round two he holds the world as a ball in one hand; it has no face. Shapes without a seed of their own take the next number of one counter: the `seed(..)` in `build()` before the pictures of Rhodes keeps him as he is, whatever is drawn for Atlas before it.

### src/subjects/astronomy.js
Art and animation for Astronomy: the school's observatory (open dome, one moon, a model of the planets with one missing), pupil Luna, the swirl world that has the classroom going round in it, boss The Event Horizon, its pull attack (telegraph, attack) and morphBeat.
Puts `BT.Scenes.astronomy` {moods, palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat}.
Needs `BT.Ink` (knife, boil), `BT.Figure`, `BT.Stage`, optional `BT.Doodles`; reads scene state s (mood, moodT, hurt, load, flood, enraged, hp, lift, calm, talk, beat, morph, glow).
Know: it has its own spring-based poser `mover`, and every pose key needs an entry in KIDPART/VOIDPART (or defaults to 'head'). `world` sets the spin `S.rot` that `boss` uses; phase-two sprites (E.late) are baked lazily; 'dying' is held at 1.5 s for the boss by `once`. At s.flood up to 0.3 the one thing that changes is an eclipse. What drifts round the boss are LOOT sprites on the ORBIT; in round two `maw` puts teeth round the window and the stars go out. Luna's pose key `back` (1 in smug, dread, crossed) turns her hand so that it shows its back: it is on her own face there.

### src/subjects/literature.js
Art and animation for Literature: library room with a crow, pupil Paige, the night world (churchyard, library tower, one candle; in round two the moon is eclipsed), boss The Raven (second round: his head from the front with the beak open, and Paige in it), crows as page attack and morphBeat.
Puts `BT.Scenes.literature`, same shape as astronomy.
Needs `BT.Ink` (knife, optional `queue` to defer late sprites), `BT.Figure`, `BT.Stage`, optional `BT.Doodles` (incl. custom `own` sets); the attack reads `a.cells`, `a.plan.arrows`, `a.cell`, `a.cols`.
Know: its own poser `cast` requires every pose key to appear in the *_PARTS table (otherwise it throws); it has idle timetables (DAY, NIGHTLY, WITCHING). Code lines are very long with trailing comments: statements appended after `//` are silently dead (see line 493). In round two everything of hers hangs on `gaped` (her head, his bill, both hands): `gape` opens and shuts it, `shut` closes it over her, `over` lets her hang out over your page, and `PRY` is the opening itself (see docs/SCENES.md). The `seed(..)` in `build()` before her pictures keeps Paige as she is, whatever is drawn for the Raven before it; `GLOOM` are his colours where the light does not get to.

### src/subjects/drama.js
Drama subject: Thea (classroom, page hand) and the two-faced Phantom (an opera house lit from below; boss; in phase two the curtain burns, masks without end hang behind it and he has his own two on sticks), plus the X/O swap attack with little curtains.
Puts on BT: `Scenes.drama` = { moods, palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat }.
Needs: BT.Ink (knife, area), BT.Figure, BT.Stage, BT.Doodles (optional), fonts 'Hand' and 'Thick'; BT.Board does the actual mark flipping during the attack.
Before changing: build() must run before any draw, state lives in module variables (R T W P L S0); play()/perform() are shared by body and hand and are keyed on t; L.late and L.color are painted lazily, and so are the masks that hang nearest (W.late); scenery() says how wide the curtain is and what there is room for beside it; LOW are his five colors out of the light; shades that lie over each other go into a pile(), merge() punches holes; a mood/pose key needs matching entries in the CUE and TEMPO tables. All masks but his own are holes and paint, without eyes or mouths. Nobody in the game ever has a second mouth (the owner saw two).

### src/subjects/computers.js
Computers subject: Chip in the computer room after hours (ink until the last blow; the projector is the first thing that is blue) and Blue Screen in a hall of screens (phase two: red light, four of them come loose, brick skull), plus the Ctrl+Z telegraph and attack.
Puts on BT: `Scenes.computers` = { moods, palette, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat, border }.
Needs: BT.Ink, BT.Figure (mix, hand, grip, corner, mouth, brow), BT.Stage, BT.Doodles (optional), font 'Thick'.
Before changing: every pose key needs an entry in KID_PART/BLUE_PART (else treated as 'head'); the lab is one painting (`paintLab`) in three pots of colour (`POT`, `dyed`), the hall another (`paintNet`) in two (`net`, `alarm`); `dusk`, `loud`, the red layer and the brick sprites are prepared lazily, one at a time; `border` tells epic.js where black ends, and it is another place in round two; `leaving` holds the boss dying mood at 1.39 s; WALL and OFF are indexed by monitor number (i===6, i===9 are special).

### src/subjects/principal.js
Principal art: one shared head, Mr. Payne at his desk with the fish deputy, and Principal Payne in his office at night in three rounds: blinds, cabinets and a clock like a moon; the drawers open and today's beaten look out; the clock is his face and the office falls apart in red light. The NO/YES stamp, telegraph, attack, morph, and `border` for src/gfx/epic.js.
Puts `BT.Scenes.principal` (same shape as geography).
Needs BT.Ink, BT.Figure (incl. grip), BT.Stage, optional BT.Doodles; reads BT.Game.run.duel to decide whether the stamp turns to YES.
Before changing: attack.draw uses this.dur (call it as attack.draw) and needs a.cells and a.from; it sets T.busy so his arm is not drawn twice. P.cuffAt is set before each reach(). MR_SPEED.hurt is deliberately mutated by steady(). The rooms of the later rounds, suit and clock are painted ahead of time in world(), a piece a frame. Everything behind the desk goes through behind(g), a clip on whole pixels (a soft one costs a lot). The room has to go on below the page: press and hold shows it. `print` here is a local drawing function, not window.print.

### src/subjects/brick.js
Detention subject: Brick, classroom only (`solo: true`, no world or boss), standing up as s.enraged rises; desk, milk, candy, hands.
Puts on BT: `Scenes.brick` = { moods, solo, palette, build, free, classroom, student, studentHand }.
Needs: BT.Ink, BT.Figure (poser, mix, grip, star, drop, corner), BT.Stage, BT.Doodles (optional, with own WALLS drawings), fonts 'Hand' and 'Thick'.
Before changing: moment(s, t) computes everything once per frame and is shared by classroom, student and studentHand; steady() writes into SPEED.hurt; LOUD overrides SELF when standing; L.stand is painted lazily; positions of both hands go through springs.
Colours: `C` is the pot of paint in use (POT: bare = ink on bone, dusk = the same with a red light, full); up to s.flood 0.3 only the light turns red (`one`), after that everything is painted a second time in full colour and breaks out of the face (`twice`). Kept pictures exist once per pot, and `dyed(pot, fn)` says which. Never keep a colour outside a function: ask `C` while painting.

### src/subjects/twins.js
Detention: the twins Ida and Ada, one rig drawn twice (mirrored), merging into one face at half health (s.enraged). One shared sweater; no boss of its own (`solo: true`).
Puts `BT.Scenes.twins` = { moods, solo, palette, build, free, classroom, student, studentHand }.
Needs `BT.Ink.knife`, `BT.Ink.sample/normals/Shape`, `BT.Figure` (poser, hand, grip, gaze, mix, star), `BT.Stage`, optional `BT.Doodles`, fonts "Thick" and "Hand".
Colours work as in brick.js (POT, dyed, twice, one); what the two wear is in DAY and GLASS, which change with the pot. Up to s.flood 0.3 only the light turns pink. The room is two pictures, L.dark and L.lit, and the light is the shape (H.glow) one sees the second one through: it swings with the bulb, and its teeth go over the two sheets of paper, the cherries and the paper girls. Round two is L.glass (cracks, the sheets as the mirror has them, an eye in two of the pieces) over turning rays. Nothing that matters hangs in the top 42 units: the line with the rule lies there.
Before changing: poses are written from Ida's side; Ada is mirrored, with her own list and lag (BEHIND, SPEED). student and studentHand share one cached frame (meet). steady() mutates the speed table handed to F.poser. Idle gags run on a 24 s clock, 25 s when merged.

### src/subjects/gwen.js
Detention's Gwen, a solo character (no boss/world/attack): corridor by day and alarm, Gwen with stencil-lettered STOP/SLOW/RUN/GO sign, "you" in her lenses, and both hands.
Puts `BT.Scenes.gwen` {moods, solo: true, palette, build, free, classroom, student, studentHand}.
Needs `BT.Ink` (knife), `BT.Figure` (incl. mix, hand, star, drop), `BT.Stage`, optional `BT.Doodles` (mirror, draw).
Know: letters exist only for glyphs in CUT, so a new word needs its glyphs. `studentHand` reuses the frame cached in `G.q` by `student`. `hands(q)` alone decides where each hand is.
Colours work as in brick.js (POT, dyed, twice, one): up to s.flood 0.3 only the light over the way out turns red. The corridor is L.hall / L.alarm, each also as Red and Full. What lies on top of each other goes into `heap`, not `merge`: merged strokes that run in opposite directions cut holes into each other.

### src/subjects/grout.js
Detention art: the janitor Mr. Grout, his mop and his wet-floor sign, the tiled room, the flood from half health (out of him, and out of a pipe), and the one-row swipe. No boss, world or metamorphosis.
In Detention he is ink on bone, the lamp gets its yellow back in the last quarter (s.flood), and the last blow brings all his colours (POT, dyed, twice, as in brick.js). In the basement he has them from the start and s.flood means nothing.
Puts `BT.Scenes.grout` (moods ['crossed'], solo: true, palette, build, free, classroom, student, studentHand, twist, sweep{dur,hit,when}).
Needs BT.Ink, BT.Figure (mix, hand-pose numbers), BT.Stage (calm, page, pageToScene, crisp), optional BT.Doodles and BT.Basement.
Before changing: K (dry/drowned paint, out of the pot in use) is set in wear(), at the top of both draw calls; module const W is the running swipe, but several functions use a local W for other things. twist(a) starts the swipe and working() overrides his mood with 'attack' while it runs. student and studentHand share the cached frame G.now. In the basement (`run.deep`) he stands in front of the door that he guards: below() asks, doorway() paints it (Cine.door.standing), and what he says there are the `deep..` lines of voices.js.

### src/subjects/kyle.js
Detention substitute Kyle: chalk lettering, the rule written live on the board, seated rig with chair, arms, leg, shoe and idle antics. Round one is an empty classroom at night, round two a film with his own shadow in it.
Puts BT.Scenes.kyle (solo, moods ['crossed'], build, free, classroom, student, studentHand; no boss/world).
Needs BT.Ink, BT.Figure (poser, hand, fist, grip), BT.Stage, BT.Game.run.duel and BT.Board.state.signs (icon 'board', from rules/detention.js), BT.Doodles (optional).
Before changing: chalk ABC has capitals, x, +, and the digit 2 only, so a new rule text needs its letters added; words are drawn by the classroom or by the student (flag `wall`), never both; act() caches one result per frame. NEXT on the board has only a question mark after it, so that it never claims a rule.
Colours work as in brick.js (POT, dyed, twice, one): up to s.flood 0.3 only the light turns yellow. The rooms are L.board and L.film, each also as Dusk and Full. His jacket is black in front of black: it lives from its ribs (`cord`) and its rim. paw() shows the back of a hand that lies on his own head (Lv, Rv).

### src/subjects/nibbles.js
Detention: Mr. Nibbles the hamster (fur outlines, habits, spill, shrinks to a tiny hamster and shuts himself in the cage). No boss.
Puts `BT.Scenes.nibbles` (solo, moods ['crossed'], palette, build, free, classroom, student, studentHand).
Needs BT.Ink (knife, later), BT.Figure (poser, combed, etc.), BT.Stage (crisp, TILT), BT.Type.small, optional BT.Doodles.
Before changing: live(t, s) computes one frame into G.now, used by the body before the page and the arms after it. G.free, eager, gl and munch are eased values kept across frames; munch is not set in buildHam.
Colours work as in brick.js (POT, dyed, twice, one): up to s.flood 0.3 only the light turns yellow. The corner is L.room (the lamp on the poster) / L.night (the wall clawed open), each also as Red and Full, and one is painted ahead at a time in `classroom`. His coat is black on black, so `coat()` keeps a second edge (I) for where the light is. L.roomFull is the room he wakes up in when he is small.

### src/subjects/percy.js
Detention: Percy, room with turning blackboard, two pose sets (ONE, and TWO derived from ONE + WILD), arm, apple, hands. Sets `BT.Scenes.percy` {moods, solo, palette, build, free, classroom, student, studentHand}.
Needs BT.Ink.knife, BT.Figure (incl. hand, grip, limp, open), BT.Stage, optionally BT.Doodles.
Colours work as in brick.js (POT, dyed, twice, one): up to s.flood 0.3 only the apples on the ledge turn red. In the full pot he has two sets of colours, before and after half health: `coat`, `trim`, `fruit` in `moment()` are 0 or 1 and pick one. `lit` and `cloth` paint what is black on black with the light along one edge. The room is L.room / L.worse (the back of the board), each also as Red and Full; the big shadow on the screen (`giant`) follows his hand.
Before changing: `moment()` computes a frame once and is asked by the room, by him and by his hand; whatever else can change within one `t` must go into its first line; new pose fields need a default in ONE.idle and a WHEN entry if their timing differs.

### src/subjects/moe.js
The Detention sleeper Moe: two figures (asleep mountain, awake), dream cloud, the spot of a forgotten projector with what he had to write, the wall behind the screen with the rest of it, eyes in the dark, the wake-up and fall-back sequence on its own clock, and his hands.
Puts `BT.Scenes.moe` = {moods:['crossed'], solo:true, palette, build, free, classroom, student, studentHand} (no boss half).
Needs BT.Ink (knife, queue), BT.Figure (incl. poser), BT.Stage, BT.Doodles, and reads BT.Game.run.duel (foe.subject, tw.up, foe.enraged) and BT.Board.state.signs (icon 'sleep').
Before changing: whether he is up comes from the game rules during a duel and from s.enraged/s.hp elsewhere; the `W` timings drive room, figure and hand together.
Colours work as in brick.js (POT, dyed, twice, one): up to s.flood 0.3 only the light turns green. The rooms are L.night and L.day, each also as Dusk and Full. The awake half of his face is black, and what is drawn on it is drawn in C.on.

## src/ui

### src/ui/desk.js
The teal desk after a fight: candy and hearts fall in, then the picks one after the other on torn paper, then the tape. The one you take up grows, straightens up and gets a yellow edge, a yellow strip over the heading says what it is good for, and the others make way and go dark. It is one canvas (BT.Paper.table) with invisible real buttons on top. It also makes the little films of what a mark does, played by the real rules on a page of three by three.
Puts on BT.UI: desk, desk.ahead, tiny, bench (the same desk behind an HTML page: What do you bring, New in school), dusk (the black boards under everything one opens on top of the game: menus, bag, Glossary, yearbook, report card), carved (the scratched heading as an element), and night, the tool box shop.js and rooms.js are built from (screen, open, bar, about, raised: a thing one grade up, with what changes in its sentence, plan, card, scrap, fly, glide, pic, sweet, heart, aim, layOut, only, more and marker, the swipe behind a knickknack's name).
Needs BT.Paper, BT.Ink, BT.Type, BT.Icons, BT.Acts, BT.Board.glyph, BT.Look, BT.Hud.paintCandy and BT.Hud.lefty, UI.ask, UI.case, UI.live, UI.meta, and BT.Rules (lot, take, pass, room, spots, priceOf, canTape, step, newRun).
Every paper of a pick has its own width, height, slant, side for the picture and outline (cast): one is torn in a wave, one has lost a corner, one is stepped, and at the next stop they are others. layOut and sideBySide make them as large as they are in your hand; lying there they are shrunk (rest, back).
Before changing: nothing may cover a name. card() hands the boxes of all words to formed(), which makes the bites shallower until they stay clear of them (and to ripped(), the gentle tears, if none does, and for the papers of shop.js and rooms.js), shifted() and aside() move the others out of the way of the one that has grown, and scratches() only uses wood on which neither a paper nor a heading can lie. The pictures of a scrap at rest (q.flat, q.night, q.up) are thrown away with q.bare(): call it whenever something on the paper changes. Nothing is remembered here, the desk can be opened again from run alone, and that is what happens when the window changes its size. The strip counts hearts and candy itself (B.hearts, B.candy): they change through sweets, pay and heal, not because run has changed. Rehearsing a mark puts a person called nobody into R.SUBJECTS for a moment and builds a duel by hand, so a new field in the real duel has to be added there too.

### src/ui/mend.js
The moment after the principal, every time: the sheet with the outline of the key, the list of what it is made of (missing things are red, in both), TAPE IT. With all four parts and three strips of tape it goes on: GO DOWN or GO HOME. With less it does not hold, the list stays, GO HOME.
Puts on BT: UI.mend(run) -> 'mend' or null. Needs UI.night, BT.Key (the drawing of the key, in parts) and R.WORDS.mend.
Before changing: what is on the sheet, and whether there is one (not in homework), says `R.keySheet(run)`. It only asks. `R.take(run, 'mend')` does it afterwards, and the desk opens again from run alone, so a day that is closed here is asked again.

### src/ui/shop.js
Eddie's counter: the coat with seven things, one scrap about whatever was touched, the strip below, and what he says about it. All rules are in R.stall and R.sell, this file only shows them.
Puts on BT: UI.stall.
Needs UI.night from desk.js, UI.case, UI.tiny, BT.Cine.stall (spots, stock, pick, act, say, sheetTop, at, night), and R.stall, R.sell, R.spots, R.copies, R.grade, R.fits, R.synergyOf, R.pairOf, R.EDDIE.
The Upgrade slip in his coat opens a page of its own (look = { raise: 1 }): everything of yours that can still get better, with its two grades. One of them (red: 1) shows the sentence with the old numbers crossed out and the new ones beside them, the button names the grade and the price, and afterwards (done: 1) you see what it says now. Tapping your own thing in the strip still offers the same.
Before changing it: the inside of the screen is built again whenever the window changes its size; look, out, sure, seen, deals and told live outside of that and survive. The rules have been applied before anything flies, so look is set to what comes afterwards at once: turned in the middle of a deal, nothing is bought twice. busy has to be put back after every deal, or the counter is dead. The first words he says depend on the period (R.TUNING.periods is 5, and the fifth is the long hallway).

### src/ui/rooms.js
The quiet rooms: something happens in the hallway (UI.event), Study Hall (UI.study), and the page where one chooses what to bring (UI.bring). Also the moving pictures for them, crumpling and pocketing of paper, and the eyelids. UI.bring() first shows what is new, one moment each (outOfTheDark), then the page; it gives {kit, honors} or null. Its argument meta is only for tools and skips the moment. UI.opened() is the same moment for what only a boss had (R.LOCKS): game.js calls it before the desk and before the report card, and UI.bring() before anything else, and it shows whatever UI.meta.news() still has.
Puts on BT: UI.event, UI.study, UI.bring (each with ahead), BT.Rooms for the preview pages.
Needs sheets.js, UI.night from desk.js, UI.patch, BT.Vignettes, BT.Icons, BT.Paper, BT.Ink (spread, pixels, push, alphaOf, edgeJobs, feather), and R.event, R.study, R.take, R.lot, R.KITS, R.HONORS.
Before changing it: event and study open again from the run alone, and are built again on every change of size. In study the choice (now) and the result (end) live outside of the builder, in event everything lives inside. Study Hall has three scraps: sleep, a clean bill of health, learn. One setInterval looks every 700 ms whether the title is up.

### src/ui/found.js
The celebration when two taped knickknacks share a word for the first time, and the glossary: things, synergies, words.
Puts on BT.UI: found, bondOf, keyword, glossary.
Needs R.synergies, R.SYNERGIES, R.synergyText, R.WORDS (synergy, synergies, glossaryBook, glossary), BT.Type.KEYS (tape, chip, font, colour), BT.Paper.pair and spark, BT.Icons, BT.Skin, UI.meta (synergies, newSyn, seenTrinkets, seenMarks, seenPockets).
Before changing: a synergy is written into the save before it is shown, so an interrupted celebration does not come back. Opening the synergies page empties newSyn, which is what marks the book as having something new. The look of the glossary's ears, notes and tiles comes from the yearbook rules (class yb) in another file.

### src/ui/report.js
The report card at the end of a day, drawn as one picture that is also the picture to send, the text that goes with it, and the records.
Puts on BT: UI.report (and report.day for the tools), UI.dayPic, UI.shareText, UI.records, UI.next, UI.el.page.
Needs sheets.js, menus.js and school.js (UI.copy, UI.dare.write, UI.dared, UI.behind, UI.face, UI.remark, UI.dayOf, UI.nice), UI.bring, BT.Go.letters, BT.Look, BT.Cine, BT.Icons.order, and the sum that R.summary makes together with what UI.meta.finish gave back.
Before changing it: the picture is a list of parts and small jobs, each part with a time at which it comes; the same function makes the glass and the 1080 x 1350 picture, so sizes go through S(). Behind the page lies the light of whoever sat there last (lampOn), in the colour of their room. New day opens UI.bring over the report, and UI.next is only set when something has been chosen. On homework no face and no name may be shown. Sharing tries Web Share, then the clipboard, then a sheet with the text selected.

## src/audio/songs

### src/audio/songs/map.js
See the one it was written down with, above.

### src/audio/songs/map.js
See the one it was written down with, above.

### src/audio/songs/map.js
Map screen waltz "X Marks the Spot" (B minor, 120). Puts BT.Songs.map; data only, played by the sequencer (music.js/engine.js).
Parts enter by intensity (`in`/`enter`); `starts` lists the sections a visit may begin at (map row). Pattern names in `sections.play` must exist in `pat`.

### src/audio/songs/hall.js
"The Long Hallway", map music of the last day. Puts BT.Songs.hall.
Needs the pattern compiler and the named instruments. Pattern names are referenced by string in sections; form, loop and starts name sections.

### src/audio/songs/stall.js
See the one it was written down with, above.

### src/audio/songs/stall.js
BT.Songs.stall, "Cha-Cha-Ching": shop/toilet-stall cha-cha, own score stinger.
Intensity-keyed play objects ({0:..,0.6:..}) switch patterns at bar lines.

### src/audio/songs/study.js
BT.Songs.study, study2, study3, study4: one per period, built by a shared song() helper with shared tracks and patterns (own entries override).
study4 quotes Beethoven's Fur Elise (public domain) and ends on dream3 with its own form.

### src/audio/songs/event.js
- Hallway-event song "Connect the Dots": five 16-bar stanzas in different keys and instruments, picked in turn by `starts`.
- Puts `BT.Songs.event`.
- Needs the song player's pattern notation and instruments.
- `move`/`chords` helpers transpose pattern and chord strings by regex; `kit()` builds the drum "dots" (16 bars each).

### src/audio/songs/class.js
Lesson/battle theme "Here" (C minor, 110 shuffle). Puts BT.Songs.class, with a score sting.
`flavour` swaps the `hum` track's instrument per classroom id; keep those keys in step with the subject ids.

### src/audio/songs/class2.js
Period 2 classroom, "Is It Lunch Yet". Puts BT.Songs.class2 (with flavour and sting).
Needs the compiler and instruments. Chord constants at the top are reused by the key patterns; flavour swaps only the `hum` track, one entry per teacher id.

### src/audio/songs/class3.js
Period 3 classroom, "Right Behind You". Puts BT.Songs.class3.
Same needs. Many patterns are built by string joining and .replace on shared phrases (M1, YAWN, HOME), so editing a constant can silently stop a replace from matching.

### src/audio/songs/class4.js
BT.Songs.class4, "Two Fifty-Nine": last-period class music, intensity-layered, with a flavour table per school subject and own stingers. Quotes Fur Elise in "hide".
Form is meant to match class.js bar for bar (class.js is outside this slice).

### src/audio/songs/detention.js
See the one it was written down with, above.

### src/audio/songs/detention.js
Detention song plus eight per-character variants as flavour functions (brick, twins, gwen, grout, kyle, nibbles, percy, moe). Puts BT.Songs.detention.
Variants derive patterns from the base with raise/lift/split/replace on exact substrings (e.g. `again.split('| [F5')`, the regex on `names`), and `as()` drops play entries for null tracks. Change base patterns only after checking all variants.

### src/audio/songs/reward.js
Five-beat reward-screen music, "One of These". Puts BT.Songs.reward.
Needs the compiler and instruments. Every pattern bar is in 5 beats; `starts` lists where a visit may begin.

### src/audio/songs/death.js
- Game-over song "Held Back", New Orleans funeral style (F minor, then a faster major part).
- Puts `BT.Songs.death`.
- Needs the song player and instruments (tuba, kazoo, honky, banjo, ...).
- `loop: 'dirge'`, `starts` varies where a second death begins; layers come in by intensity (`in`).

### src/audio/songs/victory.js
"Three O'Clock" (D major samba, 132). Puts BT.Songs.victory, with a score sting.
The game plays it at intensity .2, so only `tpt` is held back above that. The `kids` track is tuned up 500 cents and its notes are written a fourth low.

### src/audio/songs/boss_history.js
Napoleon fight, two rounds. Puts BT.Songs.boss_history.
`rounds` ('salute:A neigh:hunt') ties boss phases to sections; `theme` is what gets hummed through the wall.

### src/audio/songs/boss_myth.js
Zeus fight, two rounds. Puts BT.Songs.boss_myth; it is also the fallback for any boss without a song (engine resolveSong).
Has `theme`, `rounds`, `sting`.

### src/audio/songs/boss_biology.js
Mother Nature fight, two rounds. Puts BT.Songs.boss_biology.
The p1..p4 and q1..q4 phrases are a round and must keep fitting over the same bass.

### src/audio/songs/boss_physics.js
Newton's boss song "Equal and Opposite". Puts BT.Songs.boss_physics: two rounds (`rounds` drop:A, upside:neg), `theme`, stings score/combo/loss.
Round two is the round-one melody inverted; the engine finds the song by the name boss_<id>.

### src/audio/songs/boss_chemistry.js
Dr. Meltdown fight, two rounds; some sections set their own bpm. Puts BT.Songs.boss_chemistry.
Has `theme`, `rounds`, `sting`.

### src/audio/songs/boss_math.js
Count Calculus's song "Carry the Zero" (B minor 152, round two F minor). Puts BT.Songs.boss_math with theme and score/combo stings.
Phrases are counted 1-3-5-7 to fill exactly four bars; `sheep` is in three (beats: 3).

### src/audio/songs/boss_art.js
BT.Songs.boss_<id>: boss music with two rounds (principal three) via `rounds`, each with a `theme` that other songs hum through the wall (themeOf), own stingers (principal also a loss stinger).
Need the named instruments and kit voices (rock, orch, school, perc, jazz). Patterns are read per bar; section `bars` should be a multiple of each pattern's length.
Know first: section names appear in form/loop/rounds; A.stinger('phase') moves to the next round. Geography builds two grid strings in code (PLATE); drama expands 'h' in two patterns with replace.

### src/audio/songs/boss_music.js
The Maestro's song "Wave Arms, Look Angry" (D major 144). Puts BT.Songs.boss_music with theme and score/combo stings.
`dies`, `dies2`, `lost` form round two; `solo` is the recorder bridge in E flat (section key override).

### src/audio/songs/boss_gym.js
Coach Carnage's song "Give Me Another Lap" (A minor 168, rising a half step per lap). Puts BT.Songs.boss_gym with theme and stings.
Each lap/bounce pattern is written out per key, so a key change means rewriting notes and chords together; some sections override bpm.

### src/audio/songs/boss_lunch.js
Lunch Lady fight, two rounds. Puts BT.Songs.boss_lunch.
Has `theme`, `rounds`, `sting` including a `loss` sting.

### src/audio/songs/boss_geography.js
See the one it was written down with, above.

### src/audio/songs/boss_astronomy.js
- Boss song "No Tardies, No Exits" (Event Horizon): round one with a waltz bridge, round two in C minor then A minor.
- Puts `BT.Songs.boss_astronomy`.
- Needs the song player and instruments.
- `rounds: 'call:A maw:deep'` ties the entry sections to their loop points; section names in `form` must match.

### src/audio/songs/boss_literature.js
See the one it was written down with, above.

### src/audio/songs/boss_drama.js
See the one it was written down with, above.

### src/audio/songs/boss_computers.js
Blue Screen's song "Have You Tried Turning It Off" (B minor 160, round two 172). Puts BT.Songs.boss_computers with theme and stings.
Chip voices plus the trap kit; keys move between sections, with a matching hook/under/low pattern per key.

### src/audio/songs/boss_principal.js
See the one it was written down with, above.

### src/audio/songs/boss_eddie.js
Corrupted Eddie's song "Everything Must Go" (E flat minor 138, round two D minor 150). Puts BT.Songs.boss_eddie with theme and score/combo/loss stings; `rounds` open:A, drain:goo.
It is the tune of songs/stall.js in minor: change the notes there and `tune`, `tune2`, `goo`, `goo2` and `old` here no longer quote it.

### src/audio/songs/boss_corruption.js
The last boss's song "Lost and Found" (E minor 132, E flat minor 148, D minor 160). Puts BT.Songs.boss_corruption with theme and score/combo/loss stings; three `rounds`, rise:T1, split:M1, core:X1.
`found`, `hands`, `under` and `drown` quote the other bosses, `both` and `whist` the title. Every key has its own copy of the patterns written in notes, so a key change means rewriting notes and chords together.

## src/rules

### src/rules/bots.js
People who play whole days by themselves, for the tools and the tests. Puts R.bots (careful, human, casual, learner, hasty, miser, chaotic, apply, think, cost, worth ...).
Needs everything above plus pilot.js for the fights. The game never asks it, but it is loaded in the page as the last file.
BOOK, the table of what things are worth, is written by tools/sim.js --teach and not by hand; it has to be taught again after a rule or a card has changed. think swaps R.targets and R.pocketTargets for a moment and puts them back.

