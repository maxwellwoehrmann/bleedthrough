# News from the director, 25 December, 21:45 UTC. Newer than the brief: this counts
The owner has decided, word for word: "they cant write over your Xs, but if you hold they could block your placements, or damage you before you strike".

**What is new**
- **Nobody ever writes over an X of yours.** There is no `nerve`, no `scribbled`, no `guard`, no `safe`, no `over` on a mark event any more. If you wrote something with these: take it out.
- **HOLD gives them their turn.** They pay attention while you hold (`T.focus` is added to their wit): they write where you need the square, or they finish the line that is pencilled in red and hit you before you strike.
- **GO! strikes first.** Whoever is hit is reeling: he does not write in this turn at all (event `reel`), and a red pencil that was still open does not come. Not twice in a row: then he only drops the red pencil (`S.daze()`, `T.reel`).
- **A square is soaked right through after TWO layers now, not three** (`T.soakMax: 2`): damp, soaked. A soaked square is still +10 INK a layer and +1 PRESS for the line. `S.drenched(c)` asks for it. Whatever counts layers (Carbon Paper, Inkwell, Warm-Up Sheet, Sponge, Ballpoint, Raven's Quill, Wet X) has to be tuned for that.
- `R.risk(run)` is now `{ hearts, squares, takes }`: what HOLD costs for sure, because a red pencil is open.

**What that means for you**
- `knacks-hold.js`: laminator: "While you HOLD, they can't write on the squares at the ends of your lit lines." (the first 1/2/3 HOLDs of a fight, A+ always: use `S.shut` for one turn, or `shuns`) · gum: "While you HOLD, three O's in a row take 1/2/3/all hearts less." · volcano: "The third HOLD in a row erupts: GO! by itself, with PRESS ×3." (×3/×4/×5/×7) · thermos and the others stay.
- `subjects*.js`, `detention.js`: `page.nerve` is gone. Somebody who plays differently: `sees` (notices his own chances), `mind` (above 1: goes for his own lines, below 1: likes to block you), `wit`, `bite`, `os`, `lead`.
- `marks.js`: no `safe`. Artists of the fight screen: no O over an X, and HOLD does not say "1 in 4": it says nothing, or in red what it costs right now ("-3" and a heart).
