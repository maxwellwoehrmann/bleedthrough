# Bleedthrough

*A school-day tic-tac-toe roguelike. Three in a row is only the beginning.*

Somebody across the desk challenges you to tic-tac-toe in the back of a notebook. You press too hard, the ink soaks into
the paper, comes back up by itself and strikes again. The harder you hit them, the more of their true colours come out.

Made for a phone, held upright, one thumb. On a computer the same upright stage sits in the middle of the window.

## Play it

Open `index.html`. That is all: no build step, no packages, no network. From disk or from any static server
(`python3 -m http.server` in this folder will do).

- **You are X.** Tap a square. Hold a finger on it first and it does the sum for you; that writes nothing.
- **Three in a row is loaded, not fired.** Slash through it with your finger and it hits them: **ink × press**. If the pen
  ends up on another loaded line, do not lift it. Turn, and take that one along: double, triple, quad.
- **Now, or one more?** A line that waits gets worse for them. But while it waits, three erasers hover over the page and
  one of them is real.
- **You see it coming.** Pencilled O's are where they write next. Take one of those squares and they are rattled.
- **Struck squares soak.** At the third layer an X comes back up there, and if it finds a line it strikes through on its own.
- **Hearts are health, candy is money.** Lines of O's bite. So does the bell, once it has rung.
- **Seventy-three knickknacks, five slots.** Eight styles to lean on, and tape to join two of them for good.
- A day is a map per period: classes, Detention, things that happen in the hallway, Eddie in the third stall, Study Hall, and
  a boss at the top. Four periods, then the principal. Nobody sits across from you twice in one day.
- Tap while things are moving to hurry them. Keyboard: arrows and Enter on the page, Tab for the case and menus, Escape to pause.

The day is saved after every move, so close it whenever you like.

## Working on it

| | |
|---|---|
| `bun tests/run.js` | all checks of the rules, the texts and the maps, about half a minute (`node tests/run.js` works too) |
| `bun tools/sim.js --n 80 --jobs 4` | whole days played by bots, for balance. `--styles` one style all day, `--teach` after every change to the rules |
| `bun tools/fit.js --jobs 4` | how long every fight lasts and what it costs, and which health would give the length one wants |
| `node tools/play.mjs --days 3` | a bot that plays the real game in a real browser by touch, takes pictures, and fails on errors, stuck screens, or a page that disagrees with the rules. Options are at the top of the file |
| `bun tools/soft/look.js out.png --id gym "idle@3" "attack@0.44"` | anybody in any mood, without a browser, in a second. `film.js` next to it does the same for whole scenes |
| `node tools/scene-shots.mjs myth --out DIR` | every mood of one subject at three phone sizes |

`play.mjs` and `scene-shots.mjs` need Playwright with Chromium. The game itself needs nothing.

Plain browser scripts, one global (`BT`), loaded in the order `index.html` lists them: the poster first, everything else behind it.

```
index.html            loading screen and the script order
src/game.js           BT.Game    the day from first bell to report card, the event presenter, the thumb
src/core/util.js      BT.util    seeded random, easing, number formats, storage
src/rules/            BT.Rules   the whole game as pure logic. tuning.js: the numbers, words.js: everything there is to read
src/gfx/              the drawing kit (Ink), canvas and coordinates (Stage), the page (Board), the stroke (Strike), big combos (Epic)
src/subjects/<id>.js  BT.Scenes  one file per person: classroom, student, world, boss, attack
src/cine/             BT.Cine    title, map, stall, metamorphosis, page turns, endings
src/ui/               BT.Hud on the canvas, BT.UI sheets, desk, shop and lessons in the DOM
src/audio/            BT.Audio   everything you hear is synthesised here; songs/<id>.js are the scores
css/, assets/fonts/   layout of the sheets, and four OFL typefaces with their licences
```

How it fits together: `R.place(run, r, c)`, `R.strike(run, path)` and `R.hold(run)` change the run and return a list of events.
`BT.Game` plays that list on the page, the HUD, the opponent's face and the speakers, then checks that the picture equals the
rules. Nothing on screen ever works out a rule by itself.

- `docs/HEART.md` what the game is about, and the rule everything else serves
- `docs/ART.md` the look · `docs/CAST.md` who is who · `docs/SCENES.md` how to draw a subject
- `docs/CONTRACTS.md` what each module promises the others · `src/audio/COMPOSING.md` how to write a song
