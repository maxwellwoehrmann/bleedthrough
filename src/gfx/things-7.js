/* TIC TAC GO: BT.Things, drawer 7: what is not allowed in this school (src/rules/forbidden.js). How a thing is drawn, and with which knives, stands at the top of things-0.js */
(function (BT) {
  'use strict';
  /* where each of them lies in the frame, and how big */
  const FIT = { redButton: [-0.6, 0.4, 0.99], shakenSoda: [0, -0.2, 0.9], grudgeBook: [-1.4, -0.6, 0.9], cheatSheet: [-1, -1.6, 0.92], superglue: [-7, 2.4, 0.9], raccoon: [0, -0.4, 0.91] };
  const T = BT.Things, { C, body, flat, line, gleam, dot, cord, hole, oval, box, move, flip, at, X, O, word } = BT.Cut;

  /* a big one on a small box. One sees at once what it is for, and that it is not for you */
  T.redButton = (g) => {
    body(g, '-37,12! -30,2! 30,2! 38,12! 38,39! -37,40!', C.yellow, '20,-10! 60,-10! 60,60! 30,60! 27,13!', () => { for (const x of [-40, -20, 0]) flat(g, `${x},14! ${x + 10},14! ${x + 1},60! ${x - 9},60!`, C.ink); });
    body(g, oval(0, 5, 30, 10), C.steel, '16,-20! 60,-20! 60,40! 9,40! 20,8!');
    body(g, '-24,1 -27,-16 -20,-33 0,-41 20,-33 27,-16 24,1 0,9', C.red, '8,-60! 60,-60! 60,30! -4,30! 14,4 17,-18 6,-36');
    gleam(g, [[-18, -12], [-16, -25, 6.4], [-6, -33]]);
  };

  /* shaken: it is swollen, and it has started already */
  T.shakenSoda = (g) => at(g, 0, 1, 0.13, 1, () => {
    dot(g, 27, -40, 4.6); dot(g, 27, -40, 2, 2, C.cream); dot(g, -29, -35, 5.2); dot(g, -29, -35, 2.4, 2.4, C.cream);
    body(g, '-13,-24! -22,-30 -19,-39 -10,-39 -7,-47 4,-47 7,-40 17,-40 20,-31 13,-24!', C.cream, null, null, [2.6, 4.4]);
    body(g, '-20,-21! -14,-27! 15,-27! 21,-21! 26,-2 26,14 21,34! 15,41! -14,41! -20,34! -26,14 -26,-2', C.teal, '11,-60! 60,-60! 60,60! 7,60! 15,30 17,-6', () => { flat(g, '-60,0 -20,-7 8,3 60,-6! 60,17 20,22 -10,12 -60,21!', C.cream); });
    line(g, [[-19, -20, 3, true], [20, -20, 3, true]]); line(g, [[-19, 34, 3, true], [20, 34, 3, true]]);
    line(g, [[-9, -1, 5, true], [-6, 8, 5, true], [-12, 8, 5, true], [-7, 19, 1.4, true]], C.red); line(g, [[5, 0, 5, true], [7, 9, 5, true], [1, 9, 5, true], [5, 21, 1.4, true]], C.red); gleam(g, [[-20, -6, 1], [-19, -13, 4.4], [-15, -17, 1]]);
  });

  /* it has been closed with a belt, and somebody has crossed somebody out */
  T.grudgeBook = (g) => at(g, 0, 0, -0.08, 1, () => {
    body(g, '-27,-37! 34,-40! 37,35! -24,40!', C.cream, null, () => { for (const y of [-31, -25]) line(g, [[-30, y, 1.6, true], [40, y - 1, 1.6, true]]); });
    body(g, '-34,-39! 26,-42! 29,34! -31,38!', C.violet, '21,-60! 60,-60! 60,60! 14,60! 23,30', () => { flat(g, '-60,-60! -26,-60! -23,60! -60,60!', C.ink); });
    body(g, '-13,-29! 16,-30.4! 17,-13! -12,-11.6!', C.cream, null, null, [2, 3.6]); line(g, [[-7, -24.4, 2.6, true], [10, -25.2, 2.6, true]]); line(g, [[-7, -17.6, 2.6, true], [5, -18, 2.6, true]]); line(g, [[-10, -15, 1.6], [2, -21, 4.4], [14, -26.6, 1.6]], C.red);
    body(g, '-37,4! 38,0! 38.6,13! -36.4,17.6!', C.red, null, null, [2.4, 4.4]); body(g, box(-3, 9, 18, 19, 0), C.yellow, null, () => flat(g, box(-3, 9, 7, 8, 0), C.ink), [2.4, 4.4]);
    gleam(g, [[-16, 33, 1], [-16.6, 27, 4], [-17, 22, 1]]);
  });

  /* a strip of paper that has been folded to nothing, with everything on it */
  T.cheatSheet = (g) => at(g, 0, 0, 0.1, 1, () => {
    body(g, '-31,-42! -11,-36! 10,-43! 31,-37! 30,12! 31,38! 11,44! -10,37! -31,43! -30,0!', C.cream, null, () => {
      flat(g, '-11,-60! 10,-60! 10,60! -10,60!', C.light);
      [[-20.5, -24], [20.5, -26], [0, -1], [-20.5, 22]].forEach(([x, y]) => X(g, x, y, 18)); [[0, -26], [-20.5, -1], [20.5, 0]].forEach(([x, y]) => O(g, x, y, 17)); });
    line(g, [[-11, -36, 3, true], [-10, 37, 3, true]]); line(g, [[10, -43, 3, true], [11, 43, 3, true]]);
    line(g, [[-6, 20, 2.6, true], [5, 19, 2.6, true]]); line(g, [[-6, 27, 2.6, true], [6, 26, 2.6, true]]); line(g, [[15, 19, 2.6, true], [26, 18, 2.6, true]]); line(g, [[15, 26, 2.6, true], [23, 25.6, 2.6, true]]);
  });

  /* it hangs from its own thread. Nobody has ever got the cap back on */
  T.superglue = (g) => at(g, 0, 0, 0.42, 1, () => {
    body(g, '-4,20! 4,20! 5,32 11,42 0,46 -10,42 -5,32', C.cream, null, null, [2, 4]);
    body(g, '-7,6! 7,6! 4.6,24! -4.6,24!', C.steel, '2,0! 40,0! 40,40! 0,40!');
    body(g, '-19,-32! 19,-32! 17,-6 13,9! -13,9! -17,-6', C.red, '8,-60! 60,-60! 60,30! 2,30! 9,-4', () => flat(g, '-60,-24! 60,-24! 60,-8! -60,-8!', C.yellow));
    body(g, '-23,-45! 23,-45! 22,-31! -22,-31!', C.steel, '10,-60! 60,-60! 60,0! 8,0!', () => { for (const x of [-14, -5, 4]) line(g, [[x, -50, 2, true], [x, -26, 2, true]]); });
    line(g, [[-14, -20, 1.6], [-5, -14, 5.4], [6, -13, 1.6]]); line(g, [[-13, -11, 1.6], [-5, -16, 5.4], [3, -22, 1.6]]); gleam(g, [[-12, 3], [-13.6, -2, 3.4], [-14, -5]]);
  });

  /* he sits there as if he had always been in this class */
  T.raccoon = (g) => {
    for (const s of [1, -1]) { const f = s < 0 ? (q) => q : flip; body(g, f('-37,-14! -40,-38 -30,-43 -12,-31!'), C.steel, null, () => flat(g, f('-31,-20! -34,-34 -28,-36 -18,-28!'), C.ink)); }
    body(g, '-37,-6 -30,-25 -13,-34 0,-31 13,-34 30,-25 37,-6 44,10! 31,17 16,33 0,40 -16,33 -31,17 -44,10!', C.steel, '26,-60! 60,-60! 60,60! 8,60! 24,28 35,6', () => {
      flat(g, '-60,8! -34,10 -14,14 -7,60! -60,60!', C.cream); flat(g, '60,8! 34,10 14,14 7,60! 60,60!', C.cream); flat(g, '-6,-60! 6,-60! 4,-8! -4,-8!', C.ink);
      flat(g, '-44,8 -34,-12 -20,-17 -6,-8 -5,4 -17,14 -32,16', C.ink); flat(g, '44,8 34,-12 20,-17 6,-8 5,4 17,14 32,16', C.ink); flat(g, '-9,2 0,-3 9,2 15,20 0,45 -15,20', C.cream); });
    for (const s of [-1, 1]) { dot(g, s * 18, -1, 7, 7.6, C.cream); dot(g, s * 18 + 2.4, 0, 3.6, 4.4, C.ink); }
    body(g, '-8,15 0,12 8,15 5,22 0,25 -5,22', C.ink, null, null, [1, 1]); line(g, [[-7, 30, 1], [0, 32.4, 3], [8, 29, 1]]); dot(g, -2, 16.6, 2.2, 1.4, C.cream);
  };

  for (const id in FIT) { const draw = T[id], [x, y, z] = FIT[id]; T[id] = (g) => at(g, x, y, 0, z, draw); }
})(window.BT = window.BT || {});
