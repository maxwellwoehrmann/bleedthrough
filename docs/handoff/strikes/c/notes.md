# The X's do it themselves
1. **The attack is the rule, acted.** Every X tears itself off the page and jumps in their face, to the place it had on the page: hit, hit. That is INK, counted out loud (10, 20, ..). The last one stays behind, takes a breath, and PRESS lands on it. Then it runs down its own line, drags the ink after it and strikes through the X's on the face. That blow is INK × PRESS, and it is three in a row on their nose.
2. **The gap on the face is the anticipation.** X, X, and one free place: you know what is coming, and so do they.
3. **Direction.** A row comes from the side (left and right in turns), a column from above, a diagonal from its upper corner. Two lines cross on the face where they crossed on the page.
4. **The blow.** Contact on one picture, 60 to 145 ms of standing still, and the face is really dented there: whoever sits there is pushed together in thin strips along the blow. Nobody has to be drawn anew. From tier 2 on, and in a chain, the room makes way for black lines and a yellow star.
5. **Seconds.** three 1.17, cross 1.87, five 2.25, chain 0.83 + 0.74 + 1.32. What grows is the breath before it (0.08 to 0.58), hardly the noise after it.
6. **Chain.** X's come back, the line lights up for a moment and goes off by itself, each time quicker, bigger, higher.
7. **The last blow** (2.99 s) is the cover of the game: yellow ground, their face, blue X. An X stands in the upper corner, they see it: stroke. The other corner: stroke. Quiet. They go down behind the desk, two eyes look over the edge once more, gone. The X drops and stands where they sat.
8. **A tap** gives the next stroke of the last blow (`final.tap`). During an attack the caller lets the clock run faster (2.4 in the stand).
9. **Taking it in.** `strike.js` needs `BT.Ink` and the font, nothing else. Order: room, `strike.back`, `strike.person(g, u, q, paint)`, page, hand, `strike`. Its head explains the rest; `show.js` is a working example. The marks on the board have to be drawn with `StrikeKit.X`, or the change at GO! shows.
10. **More than was asked:** `q.steps`, every knickknack lands on the last X, one after the other (`?case=knacks`). Also there to see if it holds: `seven`, `many` (four fives at once, 2.7 s), `side`; `&who=history|lunch|art|math` puts somebody else in the chair.
## Not happy with
- On a diagonal against somebody as big as the Lunch Lady, X and star still hide about a third of the face.
- Where the face and the eyes are is one line of numbers per person. Four are done (`WHO` in `show.js`), 21 are not, and 20 px off means an X in the hair.
- The marks vanish from the face in the one picture in which it is hit.
- Speed on a real phone is not measured. The dent costs most, for a third of a second.
- A strike has no quiet version for reduced motion yet.
