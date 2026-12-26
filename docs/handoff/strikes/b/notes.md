# The comic page: what I decided, and why
1. **One gesture for everything.** The line is pulled off the paper backwards, like a whip, runs up the side of the screen as one stroke and cracks into the face in its own direction: h from the side, v from above, d down across, a an uppercut. The pull is the wind-up, so a small GO! needs no other.
2. **The poster is the moment the ink touches the skin, not the one after.** The head of the stroke sits in the cheek, the face gives way round it (eyes and mouth stay visible), a star with its long points on the far side. That picture stands still for 73 to 140 ms: two frames in black, white and blue, the rest in yellow. Then the stroke goes through, and the wet ink stays on the face and moves with it.
3. **TIC, TAC, GO!** The first blow of a GO! says TIC, the second TAC, the third GO!; a five on its own says GO! at once. The letters are hit as well: flat under a chop, thrown up by an uppercut. The last blow says the same: TIC, TAC, silence, GO!.
4. **One thing at a time:** the word, then the number in its place, then the number flies up and breaks a piece off their health. While a good blow stands there is nothing on the page but the word.
5. **Size:** tier 0-1 fills the picture, 2-3 picture and page, 4-5 the whole screen. The ink of a big one swells while it waits and the room goes dark. A chain gets faster with every link.
6. **The last blow:** the picture grows over the page, the ink waits in the corner, they look at it. The X is a cut: after half a second of nothing the picture falls into its four pieces, GO! stands behind it, and they leave the way only they do (their own `dying`: Cal goes up in smoke as a bat).
7. **From the press on GO!:** three 1.2 s, cross 2.0, five 2.1, chain 2.8, the last blow alone 2.9 (with quick taps about 2.0).

# How to take it in
- `BT.Strike.strike(g, u, q)` paints the whole screen and calls the game back for room, them, page, hand and bars; `q` is described at the head of strike.js. `plan(q)` holds every time, `cues(q)` and `lastCues(q)` the sounds by their names in sfx.js, `tap(q, u)` a finger during the last blow, `free(..)` gives the canvases back.
- A chain is one q for every link: `before` holds the earlier ones, the next clock begins at `plan.next`.
- Of a person it only has to know a rough box round the face: middle 195, 192, size 165 x 190 did for the eight others I tried (twins, hamster, Newt upside down, monitors, black hole ..): `index.html?case=five&who=principal,boss`.
- Page, X, O and buttons in demo.js are scaffolding; their look is somebody else's.

# What I am not happy with
- The chain is 0.2 s over the 2.6 you allowed, and between two links the page is busy: X's come back, letters leave, the next count starts.
- The bending is done in thin slices: the picture that stands is painted once, the ten after it every time. Never measured on a real phone; `q.rough = 3` makes it cheaper.
- In the last blow, whoever leans when hurt (Cal) sits right of the middle, and the X hides most of his eyes.
- After a small blow TIC stands between the marks of the top row for a tenth of a second and can read OTICX.
