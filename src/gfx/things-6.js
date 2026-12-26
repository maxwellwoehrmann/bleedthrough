/* TIC TAC GO: BT.Things, drawer 6: what is in your pocket. How a thing is drawn, and with which knives, stands at the top of things-0.js */
(function (BT) {
  'use strict';
  const T = BT.Things, { C, body, flat, line, gleam, dot, cord, hole, oval, box, move, flip, at, X, O, word } = BT.Cut;
  /* everything here was drawn a little too big: k times, and its middle in the middle */
  const FIT = { juiceBox: [-0.6, -1.4, 0.92], stinkBomb: [-2.6, 0, 0.92], whiteOut: [2, -2.4, 0.92], energyDrink: [0, -1.4, 0.93], waterBalloon: [0.6, -1, 0.97], paperPlane: [-1, 0, 0.95], highlighter: [-0.6, 1.4, 0.96], popRocks: [-3.4, -1.6, 0.91], loadedDie: [-0.6, -0.6, 0.96], doctorsNote: [0, -1.4, 0.95] };
  /* a spark: n points on R, the notches on r */
  const star = (x, y, n, R, r, turn = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = turn + i * Math.PI / n, d = i % 2 ? r : R; return `${(x + Math.sin(a) * d).toFixed(1)},${(y - Math.cos(a) * d).toFixed(1)}!`; }).join(' ');

  T.juiceBox = (g) => {
    cord(g, '6,-22! 11,-38! 27,-41!', 6, C.paper);
    at(g, -2, 9, -0.06, 1, () => {
      body(g, '-28,-28! 27,-28! 29,33! -27,34!', C.red, '15,-60! 60,-60! 60,60! 15,60!', () => { flat(g, '-60,-60! 60,-60! 60,-15! -60,-15!', C.yellow); line(g, [[-40, -15, 3.2, true], [40, -15, 3.2, true]]); });
      at(g, -6, 9, 0, 0.36, T.heart);
    });
  };

  T.stinkBomb = (g) => {
    cord(g, '3,-19! 1,-30 9,-39 20,-37', 4.4, C.wood);
    body(g, oval(-3, 11, 31, 31), C.green, '19,-40! 60,-40! 60,60! -22,60! -8,42 11,33 22,15', () => { flat(g, '-60,16! -36,10 -22,18 -6,11 8,18 28,10 60,16! 60,60! -60,60!', C.teal); });
    body(g, box(-3, -21, 21, 11), C.steel, null, null, [2.6, 5]); gleam(g, [[-26, 6], [-21, -8, 6.4], [-11, -13]]);
    body(g, star(27, -34, 6, 13, 5.6, 0.2), C.yellow, null, null, [2.6, 5]);
  };

  T.whiteOut = (g) => at(g, -1, 1, 0.13, 0.97, () => {
    body(g, '-13,-44! 13,-44! 15,-15! -15,-15!', C.ink, null, () => line(g, [[-6, -40, 4, true], [-7, -20]], C.steel));
    body(g, '-17,-16! 17,-16! 18,-9 30,0 31,10 31,43! -31,43! -31,10 -30,0 -18,-9', C.cream, '20,-60! 60,-60! 60,60! 20,60! 22,8', () => { flat(g, '-60,9! 60,9! 60,34! -60,34!', C.blue); });
    at(g, -6, 21.6, 0, 1, () => { O(g, 0, 0, 23, { col: C.cream }); });
  });

  T.energyDrink = (g) => at(g, -1, 0, 0.12, 0.97, () => {
    body(g, '-19,-43! 19,-43! 26,-33! 26,34! 19,43! -19,43! -26,34! -26,-33!', C.violet, '15,-60! 60,-60! 60,60! 15,60!', () => { flat(g, '-60,-60! 60,-60! 60,-33! -60,-33!', C.steel); flat(g, '-60,34! 60,34! 60,60! -60,60!', C.steel); line(g, [[-40, -33, 3, true], [40, -33, 3, true]]); line(g, [[-40, 34, 3, true], [40, 34, 3, true]]); });
    body(g, '4,-28! -19,5! -6,5! -12,28! 12,-6! -1,-6! 9,-28!', C.yellow, null, null, [2.4, 4]);
  });

  T.waterBalloon = (g) => at(g, 0, 0, 0.32, 0.96, () => {
    body(g, '-8,-32! -11,-43! 0,-39! 11,-43! 8,-32!', C.light, null, null, [2.6, 5]);
    body(g, '-5,-32! 5,-32! 14,-23 31,-4 33,14 23,34 0,43 -23,34 -33,14 -31,-4 -14,-23', C.light, '20,-60! 60,-60! 60,60! -30,60! 2,40 20,22 22,0', () => flat(g, '-60,14! -28,8 -12,16 4,9 20,15 60,8! 60,60! -60,60!', C.blue));
    gleam(g, [[-24, 6], [-20, -8, 7], [-9, -20]]);
  });

  T.paperPlane = (g) => {
    body(g, '-43,-8! 43,-37! 10,33! -6,12!', C.cream, null, () => { flat(g, '43,-37! -14,6! -10,42! 60,42!', C.light); flat(g, '43,-37! -6,12! -60,-4! -60,-60!', C.cream); });
    body(g, '43,-37! -14,6! -12,36! 1,18!', C.carbon, null, null, [2.6, 5]);
    line(g, [[-32, 20, 4.4, true], [-22, 15, 4.4, true]], C.ink); line(g, [[-38, 38, 4.4, true], [-23, 30, 4.4, true]], C.ink);
  };

  T.highlighter = (g) => {
    flat(g, '-45,33! 30,28! 33,41! -43,45!', C.yellow);
    at(g, 4, -5, 0.68, 0.95, () => {
      body(g, '-9,24! 9,24! 9,34! -9,42!', C.yellow, null, null, [2.6, 5]);
      body(g, '-16,-42! 16,-42! 17,14! 9,28! -9,28! -17,14!', C.yellow, '9,-60! 60,-60! 60,60! 9,60!', () => { flat(g, '-60,11! 60,11! 60,60! -60,60!', C.ink); flat(g, '-60,-60! 60,-60! 60,-17! -60,-17!', C.pink); line(g, [[-30, -17, 3.2, true], [30, -17, 3.2, true]]); });
      gleam(g, [[-8, -11, 4.6, true], [-8, 6]]);
    });
  };

  T.popRocks = (g) => {
    at(g, -3, 11, -0.08, 0.96, () => {
      body(g, '-27,-24! -18,-17! -9,-25! 0,-17! 9,-25! 18,-17! 27,-24! 29,33! -29,33!', C.pink, '16,-60! 60,-60! 60,60! 16,60!', () => flat(g, '-60,23! 60,23! 60,60! -60,60!', C.violet));
      body(g, star(-6, 4, 8, 17, 9, 0.1), C.yellow, null, null, [2.4, 4]);
    });
    body(g, box(-14, -30, 13, 12, 1.6), C.teal, null, null, [2.6, 5]); body(g, move(box(0, 0, 13, 12), 10, -36, 0.6), C.red, null, null, [2.6, 5]); body(g, move(box(0, 0, 11, 11), 32, -23, 0.3), C.violet, null, null, [2.6, 5]);
  };

  /* three sides, and on all of them an O that has slid into the corner */
  T.loadedDie = (g) => {
    body(g, '-3,-42! 35,-25! 36,18! 2,41! -36,21! -37,-22!', C.cream, null, () => { flat(g, '0,-4! 60,-34! 60,60! 0,60!', C.ink); flat(g, '-60,-34! 0,-4! 0,60! -60,60!', C.steel); });
    line(g, [[-37, -22, 3.4, true], [0, -4, 3.4, true], [2, 41, 3.4, true]]); 
    dot(g, -1, -23, 9.6, 5.4, C.red); [[-26, -4], [-11, 24], [-18.6, 10]].forEach(([x, y]) => dot(g, x, y, 4.6, 6, C.ink, -0.2)); [[11, 23], [25, -3]].forEach(([x, y]) => dot(g, x, y, 4.4, 6, C.cream, 0.2));
  };

  T.doctorsNote = (g) => at(g, -1, 0, 0.07, 0.96, () => {
    body(g, '-32,-42! 31,-42! 32,42! -31,42!', C.cream, '-60,37! 60,36! 60,60! -60,60!', () => { flat(g, '-60,-60! 60,-60! 60,-21! -60,-21!', C.light); line(g, [[-40, -21, 3.2, true], [40, -21, 3.2, true]]); });
    body(g, '-24.6,-37! -15,-37! -15,-37! -15,-26! -24.6,-26!', C.red, null, null, [2, 3.4]);
    line(g, [[-10, -31.6, 4, true], [22, -31.6, 4, true]]); line(g, [[-22, -9, 4, true], [18, -9, 4, true]]); line(g, [[-22, 2, 4, true], [4, 2, 4, true]]);
    line(g, [[-22, 25, 3.4], [-15, 13, 4.4], [-12, 27, 4.4], [-3, 14, 4.4], [2, 26, 4.4], [11, 17, 4.4], [24, 22, 2]], C.blue);
  });

  for (const id in FIT) { const draw = T[id], [x, y, k] = FIT[id]; T[id] = (g) => at(g, x, y, 0, k, draw); }
})(window.BT = window.BT || {});
