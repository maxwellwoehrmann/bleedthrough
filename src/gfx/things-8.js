/* TIC TAC GO: BT.Things, drawer 8: what belongs to the lit lines (src/rules/knacks-lit.js). How a thing is drawn, and with which knives, stands at the top of things-0.js */
(function (BT) {
  'use strict';
  const T = BT.Things, { C, body, flat, line, gleam, dot, cord, oval, box, move, at, O } = BT.Cut;
  /* what is under it looks bigger than it is */
  T.magnifier = (g) => at(g, -0.6, -0.6, 0, 0.95, () => {
    at(g, 22, 22.6, 0.785, 1, () => { body(g, '-9,-6! 19,-7.4 22.4,0 19,7.4 -9,6!', C.red, '-60,2.4! 60,2.4! 60,40! -60,40!'); gleam(g, [[1, -2.8, 3, true], [15, -3.4]]); });
    body(g, oval(-8, -9, 34), C.wood, move('-60,-60! 60,-60! 60,60! -60,60!', 60, 40, 0.785, 0.9)); body(g, oval(-8, -9, 25.6), C.cream, null, () => { flat(g, oval(-1, -2, 27), C.light); flat(g, oval(-12, -13, 23), C.cream); O(g, -7.6, -8.4, 52); }, [3, 4.4]);
  });
  /* three of them, so that one can still see them in a slot */
  T.stringLights = (g) => at(g, -0.8, -2.4, 0, 0.98, () => {
    const bulb = (x, y, a, c, dark) => at(g, x, y, a, 1, () => { body(g, '-6.4,-3! 6.4,-3! 12,12 9.4,24 0,32 -9.4,24 -12,12', c, dark ? '4,-20! 40,-20! 40,60! 0,60! 7,20' : null); body(g, '-7.4,-11! 7.4,-11! 8,1! -8,1!', C.steel, '2,-40! 40,-40! 40,40! 2,40!', null, [2.4, 4.4]); gleam(g, [[-6.4, 19], [-7.6, 11, 4], [-3.4, 5]]); });
    cord(g, '-43,-30 -38,-36 -33,-31 -29,-19 -15,-11 0,-9 15,-12 28,-20 33,-32 38,-36 43,-30', 3.4, C.teal, false, [2, 3.6]);
    bulb(-26.6, -7, 0.2, C.red, true); bulb(26.4, -8, -0.2, C.teal, true); bulb(0, 4.6, 0, C.yellow, true);
  });
  /* bent once in the middle, and there it begins */
  T.glowStick = (g) => at(g, -3.2, 0, 0, 1, () => {
    cord(g, '24,-27 33,-24 41,-30 39,-40 30,-41 24,-34', 2.6, C.cream, false, [1.6, 3]);
    cord(g, '-27,27 -9,12 6,-7 20,-26', 15, C.teal); line(g, [[-26, 26, 8.4], [-9, 11.6, 9.4], [6, -7, 9.4], [15, -19.6, 8.4]], C.cream);
    at(g, 23.4, -30.4, -0.93, 1, () => body(g, '-9,-9.6! 7,-8.4! 7,8.4! -9,9.6!', C.violet, '-40,2! 40,2! 40,40! -40,40!', null, [2.4, 5]));
    for (const [x, y, a, k] of [[-25, -10, 2.6, 1], [-10, -29, 2.05, 1.1], [20, 17, -0.6, 1.1], [3, 37, -1.1, 1]]) at(g, x, y, -a, k, () => body(g, '-6.4,-3.4! 6.4,-2.2! 6.4,2.2! -6.4,3.4!', C.yellow, null, null, [2, 3.4]));
  });
  T.discoBall = (g) => {
    body(g, '-7,-37! 7,-37.4! 8,-26! -8,-26!', C.pink, null, null, [2.4, 4.4]); cord(g, '0,-44 0,-36', 2, C.ink, false, [0.6, 1.4]);
    body(g, oval(0, 6, 35, 34), C.steel, '34,-20 27,8 6,30 -20,38! 20,80! 80,60! 80,-20!', () => {
      const tile = (x, y, w, h, c) => flat(g, `${x},${y}! ${x + w},${y}! ${x + w},${y + h}! ${x},${y + h}!`, c);
      tile(-40, -18, 21, 13, C.violet); tile(-9, -18, 18, 13, C.pink); tile(-40, 9, 18, 13, C.pink); tile(-22, -5, 13, 14, C.cream); tile(9, -5, 13, 14, C.pink); tile(-9, 9, 18, 13, C.violet); tile(-22, 22, 13, 20, C.cream); tile(-9, -40, 18, 22, C.cream);
      for (const [y, b] of [[-18, -3], [-5, -1], [9, 1.6], [22, 4]]) line(g, [[-40, y - b, 2.4], [0, y + b, 2.6], [40, y - b, 2.4]]);
      for (const x of [-22, -8.6, 8.6, 22]) line(g, [[x * 0.42, -32, 2.2], [x * 1.12, 6, 2.8], [x * 0.42, 44, 2.2]]);
    });
    body(g, '-27,-36! -23.4,-25! -13,-21.6! -23.4,-17.6! -27,-7! -30.6,-17.6! -41,-21.6! -30.6,-25!', C.yellow, null, null, [2.2, 3.8]);
  };
})(window.BT = window.BT || {});
