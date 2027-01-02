/* TIC TAC GO: BT.Things, drawer 9, what belongs to the basement. The key in its four pieces and taped together, Eddie's hat, the goo on your shoe. The knives stand at the top of things-0.js */
(function (BT) {
  'use strict';
  const T = BT.Things, { C, body, flat, line, gleam, dot, cord, hole, oval, box, move, flip, at, X, O, word } = BT.Cut;

  /* The whole key stands upright round 0,0: skull above, teeth below, 137 high. Every piece is drawn where it belongs, so that they fit into each other wherever they are laid down together (BT.Key).
     Three breaks, three strips of tape: the jaw on the skull, the ribs on the neck, the bit on the ribs */
  const BIT = '-6.4,45! -2.6,49.6! 1.4,44! 6.4,48.4! 6.4,53! 21,52! 21,60.4! 14,61.4! 14,66.6! 21,67.6! 21,76! -6.4,76!';
  const ROD = '-6.4,12.4! -2,8.6! 2.4,13! 6.4,9! 6.4,46.6! 1.4,42! -2.6,47.6! -6.4,43!', STUB = '-6.4,-20! 6.4,-20! 6.4,7! 2.4,11! -2,6.6! -6.4,10.4!';
  const HEAD = '-13.6,-15.4! -14.6,-19 -25,-27! -28,-43 -16,-57 0,-60.4 16,-57 28,-43 25,-27! 14.6,-19 13.6,-15.4!', JAW = '-25.4,-26! -17.4,-23! -13.6,-9.4! 13.6,-9.4! 17.4,-23! 25.4,-26! 23,-8 14.6,3! 0,5.6 -14.6,3! -23,-8', TEETH = [[-13, -7.4], [-6.4, -0.4], [6.8, 13]];
  /* one rib, the left one: it comes out from behind the rod, goes up a little and hangs down like a hook. y where it sits, w how far it reaches, d how far it hangs */
  const rib = (y, w, d) => `0,${y - 3.4}! ${-w * 0.62},${y - 4.4} ${-w},${y + d * 0.36} ${-w + 0.6},${y + d}! ${-w + 4.6},${y + d - 0.6}! ${-w * 0.62},${y + 2.6} 0,${y + 3}!`;
  const P = {
    stub(g) { body(g, STUB, C.ink, null, () => flat(g, move(STUB, -2.2, -0.8), C.yellow)); flat(g, '-6.4,10.4! -2,6.6! 2.4,11! 2.4,7! -2,2.8! -6.4,6.6!', C.wood); },
    head(g) {
      body(g, HEAD, C.cream, '19.4,-80! 60,-80! 60,20! 6,20! 5.4,-15! 17,-22 22.6,-38');
      flat(g, '-20.6,-37 -15.6,-43 -6.4,-41 -3.8,-33 -7.2,-26 -15.4,-25 -19.6,-30', C.ink); flat(g, '3,-33 5,-41 12.4,-43 18.4,-37 17.4,-30 12.4,-25 6,-26', C.ink); flat(g, '-1,-25! 3,-17.6! -5,-17.6!', C.ink);
      line(g, [[7, -61, 3.6], [3.6, -53, 3, true], [8.6, -50, 2.6, true], [4.6, -44.6, 0.6]]);      // it has fallen down before
    },
    jaw(g) {
      TEETH.forEach(([l, r], i) => body(g, `${l},-5! ${l + 0.3},-16! ${r - 0.3},-16.6! ${r},-5!`, i === 1 ? C.yellow : C.cream, null, null, [2, 3.4]));
      body(g, JAW, C.cream, '60,-40! 60,20! -10,20! 1,2 13.6,-3 18.4,-20', null, [3, 6]);
    },
    ribs(g) {
      for (const [y, w, d] of [[21.4, 23, 13], [34, 18.6, 10]]) for (const s of [rib(y, w, d), flip(rib(y, w, d))]) body(g, s, C.cream, null, null, [2.4, 4.6]);
      body(g, ROD, C.ink, null, () => flat(g, move(ROD, -2, -0.6), C.yellow)); flat(g, '-6.4,12.4! -2,8.6! 2.4,13! 4.4,11! 4.4,14.6! 2.4,16.6! -2,12.4! -6.4,16!', C.wood); flat(g, '-6.4,43! -2.6,47.6! 1.4,42! 4.4,44.6! 4.4,41.2! 1.4,38.4! -2.6,43.8! -6.4,39.2!', C.wood);
    },
    bit(g) { body(g, BIT, C.ink, null, () => { flat(g, move(BIT, -2.4, -0.8), C.yellow); }); flat(g, '-6.4,45! -2.6,49.6! 1.4,44! 4,46.2! 4,50! 1.4,47.8! -2.6,53.4! -6.4,48.8!', C.wood); gleam(g, [[-4.4, 57, 3, true], [-4.6, 71]]); },
  };
  /* where the three strips go: x, y, how long, which way, seed. Lengths in units of the key */
  const STRAPS = [[-0.4, 11, 37, -0.24, 5], [0.8, 45.6, 35, 0.2, 8], [21.4, -20, 28, -1.16, 11]], tape = (g, k, n = 3, wet) => STRAPS.slice(0, n).forEach(([x, y, l, a, seed]) => BT.Paper && BT.Paper.tape(g, x, y, l * (k || 1), a, { w: 11.6, seed }));
  BT.Key = { P, S: { stub: [STUB], head: [HEAD], jaw: [JAW], ribs: [ROD, rib(21.4, 23, 13), flip(rib(21.4, 23, 13)), rib(34, 18.6, 10), flip(rib(34, 18.6, 10))], bit: [BIT] }, STRAPS, tape, all(g) { P.stub(g); P.head(g); P.jaw(g); P.ribs(g); P.bit(g); } };

  /* As much of it as somebody has. have: {head, jaw, ribs, bit}. What is missing is a line of dashes round where it belongs, or, small and on the dark (o.dark), its flat shape: there nobody would see dashes, and what is there has a light edge, because black on black is nothing either.
     On a canvas of its own: the dashes are cut out where the pieces lie over each other, and a little round it, so that the breaks between two that are both missing close */
  BT.Key.found = (g, have, col, o = {}) => {
    const N = ['head', 'jaw', 'ribs', 'bit'], all = (q) => N.filter((n) => !have[n] === !q).flatMap((n) => (n === 'head' ? ['stub', 'head'] : [n])), lines = (l) => l.flatMap((n) => BT.Key.S[n]).map((s) => BT.Ink.knife.blot(s).p[0]), lack = lines(all(0)), got = all(1);
    g.save(); g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = col; if (o.dark) { lack.forEach((p) => g.fill(p)); g.strokeStyle = C.cream; g.lineWidth = 9; lines(got).forEach((p) => g.stroke(p)); } else { g.lineWidth = 9; g.setLineDash([6.4, 4.4]); lack.forEach((p) => g.stroke(p)); g.setLineDash([]); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 4.6; lack.forEach((p) => { g.fill(p); g.stroke(p); }); } g.restore(); got.forEach((n) => P[n](g));
  };

  T.brokenKey = (g) => at(g, 16.4, 24.4, -0.46, 1.12, () => { P.stub(g); P.head(g); });
  T.keyJaw = (g) => at(g, 1, 15.4, -0.12, 1.55, () => P.jaw(g));
  T.keyRibs = (g) => at(g, 11.6, -51, 0.24, 1.8, () => P.ribs(g));
  T.keyBit = (g) => at(g, 17, -126, 0.24, 2.05, () => P.bit(g));
  /* nobody has ever seen it in one piece: what is called Skeleton Key in the game is the one somebody has taped together */
  T.skeletonKey = (g) => at(g, -4.6, -6, -0.66, 0.68, () => { BT.Key.all(g); BT.Key.tape(g); });

  /* The hat out of src/cine/stall.js, off his head */
  { const H = (s) => move(s, -14.6, 33.4, 0, 0.485), HAT = H('-56,-26! -60,-62 -44,-104 -8,-126 34,-122 66,-106 92,-82 104,-56 96,-40 80,-44 70,-60! 62,-48 56,-26! 0,-20'), BRIM = H('-60,-18! -62,-48! -30,-54 0,-55 32,-54 61,-48! 60,-18! 0,-12');
    const POM = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2, r = i % 2 ? 10.4 : 7; return `${(35.6 + Math.cos(a) * r).toFixed(1)},${(14 + Math.sin(a) * r).toFixed(1)}!`; }).join(' ');
    T.eddiesHat = (g) => at(g, 0, -0.6, 0, 0.94, () => {
      body(g, HAT, C.teal, H('8,-140! 38,-104 54,-82 60,-56 58,-20! 74,-20! 74,-74! 90,-60 100,-40! 140,-40! 140,-140!'), () => { for (const q of [[[-40, -40], [-42, -78, 5], [-26, -112]], [[-14, -40], [-14, -82, 5], [0, -120]]]) line(g, q.map(([x, y, w]) => [x * 0.485 - 14.6, y * 0.485 + 33.4, w ? 3 : 0.8])); });
      body(g, BRIM, C.red, null, () => { for (const x of [-46, -29, -12, 5, 22, 39]) line(g, [[x * 0.485 - 14.6, 4, 2.6, true], [x * 0.485 - 14.4, 30, 2.6, true]]); }); body(g, POM, C.yellow, null, null, [2, 4]);
      gleam(g, [[-38.6, 2], [-36.8, -9, 4.4], [-29, -19]]);
    }); }

  /* A shoe that wanted to go on, and what it stood in */
  T.kit_goo = (g) => at(g, -1.4, 1.2, 0, 0.8, () => {
    const string = (x0, x1, top, y, w) => `${x0 - w},${top}! ${x0 + w},${top}! ${(x0 + x1) / 2 + w * 0.36},${(top + y) / 2} ${x1 + w * 1.5},${y}! ${x1 - w * 1.5},${y}! ${(x0 + x1) / 2 - w * 0.36},${(top + y) / 2}`;
    for (const [a, b, t, y, w, c] of [[-31, -30, 0, 34, 6.4, C.teal], [-10, -11, 6, 33, 7, C.yellow]]) body(g, string(a, b, t, y, w), c);
    /* what it stood in, and it looks up at whoever that was */
    body(g, '-47,38 -40,30 -26,31 -14,29 -4,30 4,24 14,14.6 28,13 38,20 44,31 49,38 44,46 30,48 8,46.4 -10,48 -34,47', C.ink, null, () => {
      line(g, [[-54, 38, 5], [-34, 35, 6.6], [-16, 38, 6], [0, 34, 4]], C.red); line(g, [[-14, 33, 1], [2, 30, 6], [14, 21, 7.4], [28, 18.4, 7], [37, 26, 6], [44, 38, 4]], C.teal); line(g, [[-36, 43, 2], [-6, 43.4, 5.4], [16, 39.4, 6.6], [40, 41, 5], [54, 42, 4]], C.yellow);
    });
    for (const [x, y, r] of [[17, 28, 6.8], [32, 28.6, 5.8]]) { body(g, oval(x, y, r, r), C.cream, null, null, [2, 3.4]); dot(g, x - 1.6, y - 2.6, r * 0.44); }
    at(g, -2, -18, 0.2, 0.96, () => {
      body(g, '-31,14! -34,-4 -30,-22 -29,-33! -5,-34! 0,-22 9,-13 21,-8 35,-4 42,5 42,14!', C.red, '-60,6! 0,7 20,1 24,-6 60,-6! 60,60! -60,60!');
      body(g, '-29,-33! -17,-36.4 -5,-34! -16,-29.6', C.ink); body(g, '20,14! 18.6,2 27,-6 38,-3.4 43.6,6 43,14!', C.cream, null, null, [2.4, 5]);
      for (const [x, y] of [[-2.6, -24], [3.4, -15.6], [12, -9.6]]) line(g, [[x - 9, y + 4, 4.2, true], [x + 3, y - 3.4, 4.2, true]], C.cream);
      dot(g, -21, -13, 7.4, 7.4, C.cream); line(g, [[-24.4, -16.4, 2.8, true], [-17.6, -9.6, 2.8, true]], C.red); line(g, [[-17.6, -16.4, 2.8, true], [-24.4, -9.6, 2.8, true]], C.red);
      body(g, '-36,11! 45,11! 47,17 43,23.6! -35,23.6! -38.6,17', C.cream, '-60,19.4! 60,19.4! 60,60! -60,60!');
    });
    /* it has climbed up the heel a little */
    body(g, '-41,2! -40,-13 -33,-17.6 -28,-11 -25,-6 -21,-8 -18,-2 -20,6! -30,4!', C.teal, null, null, [2.6, 5]);
  });
})(window.BT = window.BT || {});
