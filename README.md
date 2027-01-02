# Tic Tac GO

*Tic, tac, and then: GO, or hold?*

A tic-tac-toe roguelike set over one school day. Somebody across the desk pushes a page at you. You write an X, they write an O. Three in a row light up: press **GO!**, and INK × PRESS is what it does to them, or **HOLD** and make it bigger. But then it is their turn, and three O's in a row hurt.

Made for a phone and one thumb. Turned on its side, at any moment, or on a computer, everything lies across: them on the left, the page on the right, the whole day from left to right.

## Play it

Open `index.html`. That is all: nothing to build, nothing to install, no network. From disk or from any static server (`python3 -m http.server` in this folder will do).

- **You write an X, they write an O.** A tap puts yours there in pencil and shows what it would do; another tap moves it. GO!, HOLD or WRITE makes it stay.
- **Lit.** Three X's in a row light up, and wait for you. Every X that goes off is 10 **INK**, 20 where the paper is damp and 30 where it is fully soaked. A line of three is 1 **PRESS**, four in a row are 3, five are 6, six 10, seven 15, and all lines are added up.
- **GO!** INK × PRESS hits them, and they are too dizzy to write in that turn. The X's leave the page, and the stroke runs on along the whole row: it washes their O's away and soaks the paper. An X on soaked paper hits much harder.
- **HOLD.** What is lit stays lit, and it is their turn. They pay attention now: they block the square you need, or they hit you before you strike.
- **Nothing hits you that you could not see.** A red pencil shows where they can finish three in a row next: write there first, or GO!
- **The page grows.** 3×3 in the morning, and every boss unfolds a bigger one, up to 7×7.
- **A day** is a note with a floor plan for every period: classes, Detention, things that happen in the hallway, Eddie in stall three, Study Hall, and a boss at the top. Four periods, then the principal. Beat him, and there is summer school.
- **Five slots** for knickknacks, two pockets for contraband, eight marks in your pencil case. Tape joins two things for good, and two that share a key word (INK, PRESS, HOLD ...) do something extra together: eleven synergies, found by trying, kept in the Glossary.

Any tap hurries what is moving. On a computer: arrows and Enter on the page, G for GO!, H to hold, M for the map, Escape for the menu, and whatever you carry says what it does when the mouse rests on it. The day is saved after every move. Settings has the whole save as one word to copy, and from the title it can be brought in on another phone or in a newer version; where a window may not keep anything (the preview of a file), the game says so. Reduced motion and no sound are fine.

## How it is built

Plain browser scripts and one global, `BT`. Everything is drawn and synthesised in code. The rules know nothing about the picture: `R.place`, `R.go` and `R.hold` change the day and return what happened, in order, as a list of events. The director plays that list on the page, in the panel, on their face and through the speakers, and then compares the picture with the rules. Nothing on the glass ever works out a rule by itself.

```
index.html            the poster, which writes itself before anything else has arrived, and the order of the scripts
src/game.js           BT.Game    the director: the day from the first bell to the report card, one thing at a time, the thumb
src/core/util.js      BT.util    luck with a seed, easing, number formats, storage
src/rules/            BT.Rules   the whole game without a picture. tuning.js has the numbers, words.js everything there is to read, voices.js everything they say
src/gfx/              BT.Ink the knife, BT.Stage the glass, BT.Look X and O and soaked paper, BT.Board the page, BT.Go the big moments, BT.Light the evening, BT.Icons the things you own
src/subjects/<id>.js  BT.Scenes  a person each: their room, them, what they turn into, what they do to your page
src/cine/             BT.Cine    the way out of the poster and back, the note with the floor plan, the stall, how somebody becomes a boss, endings
src/ui/               BT.Hud the head and the panel, BT.UI every sheet of paper: desk, stall, hallway, yearbook, report card
src/audio/            BT.Audio   the instruments and the noises. songs/<id>.js are the scores
css/ assets/fonts/    how the sheets are laid out, and the pencil, the hand and the lettering of the key words, with their licences
```

## Working on it

| | |
|---|---|
| `bun tests/run.js` | everything that can be checked without a browser: a fight, a day, every sentence, every sound, and every knickknack, mark and person played through. `fight` `day` `words` `sounds` `items` for one of them |
| `bun tests/scenes.js kyle` | everybody (or only him) painted in every mood on a canvas that takes everything: finds what would break in the middle of a picture |
| `bun tools/sim.js --n 40 --jobs 4` | whole days, played by bots: how they end, how often GO was chosen, what a GO takes |
| `bun tools/lab.js --have eggTimer:1 --marks star` | what one thing is worth, in single fights against an empty bag |
| `node tools/play.mjs --days 3` | plays the real game in a real browser, by touch, takes pictures, and fails on errors, on a screen that is stuck and on a page that disagrees with the rules |
| `node tools/film.mjs out.jpg "go! 3/0.1"` | a film strip out of the real game, with a clock that moves only when it is told to. `"eye bot:9"` looks at every single frame and prints what flickers |
| `node tools/faces.mjs` | paints the faces for the map again, after somebody's drawing has changed |
| `node tools/people.mjs out.jpg gym --form boss` | one person in every mood, big and side by side (`--crop x,y,w,h --zoom 2` for a hand or a face) |
| `node tools/lesson.mjs out.jpg --who good` | Kindergarten, and a picture of everything Timmy says (`early` presses GO! too soon, `blind` does not block him, `wild` taps anywhere) |
| `node tools/webkit.mjs 'kind=eddie&secs=6'` | how smooth it is in WebKit, the engine of every browser on an iPhone: how far the frames lie apart and what had to be painted. Chrome hides all of that |
| `node tools/like-safari.mjs -- node tools/film.mjs ..` | any of these in front of a canvas that takes the calls the way Safari does, and a list of the places where that makes a difference |
| `node tools/twos.mjs --part 1/3` | Graphics "Half" from the settings (on 2s), for everybody: the same picture as without it, only held, twelve drawings a second, and no hand cut off. `film.mjs` and `play.mjs` take `--twos`. The switch itself: `node tests/twos.mjs` |
| `NODE_PATH=$PWD/tools/safari node tools/film.mjs ..` | any of these in WebKit (Linux) or in the real Safari (on a Mac; `SAFARI=phone`: in the simulator of an iPhone that is running). Without a Mac: change something in `tools/safari/` and push, then GitHub lends one (`.github/workflows/safari.yml`) |
| `node tools/safari/all.mjs OUTDIR` | 446 pictures at the same moments in any browser: everybody in every mood, every paper, the maps and the films. For comparing two browsers |
| `node tests/bag.mjs` | Move in the bag, with a finger, a mouse and the Enter key: every press takes the thing one place on, and the button stays where it was. In WebKit as well |
| `node tests/keywords.mjs` | press and hold a card, on seven sizes of glass and at Eddie's: does the slip explain every word on it, does it stay, and is nothing chosen by it? `--size 390x844` for one of them, `--shots DIR` for pictures. In WebKit as well |
| `node tests/lost.mjs` | files that get lost on the way (a phone in a tunnel): are they sent for again, and is everything there in the end? In WebKit: `NODE_PATH=$PWD/tools/safari` in front of it |
| `bun tools/soft/look.js out.png --id gym "idle@3" "hurt@0.2"` | pictures without a browser, in a second. Next to it: `pad.js` the page, `strip.js` the head and the strip, `go.js` the big moments, `icons.js` things, `marks.mjs` marks, `film.js` whole entrances |

`play.mjs` and `film.mjs` need Playwright with Chromium. The game needs nothing.

**A new knickknack** is one entry: what it is called, what it does at four grades, one sentence, one joke, and the few hooks it cares about (the head of `src/rules/trinkets.js`). A new mark is one line in `src/rules/marks.js`. The rules for sentences are in the head of `src/rules/words.js`, and `tests/words.js` reads them all.

- `docs/HEART.md` what the game is about. If a new idea gets in the way of that page, the page wins
- `docs/ART.md` the look, and who may be loud when · `docs/CAST.md` who is who · `docs/SCENES.md` how to draw a person
- `docs/CONTRACTS.md` what the rules promise the picture · `docs/STAGE.md` how a fight is shown · `src/audio/COMPOSING.md` how to write a song
