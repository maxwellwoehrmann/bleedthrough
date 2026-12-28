/* TIC TAC GO: BT.Hero, the kid you are. The same one everywhere: spiky blue hair, a hat folded out of a failed test, a striped shirt, a blue bag
   with an X on it, and a ballpoint as long as they are. (The little one that walks over the map is drawn in src/cine/map.js and stays as it is.)

     Hero.whole(g, {mouth})     all of it, the pen planted beside them. mouth: smile | oh
     Hero.body Hero.arm Hero.head Hero.look Hero.grin Hero.hat     the same in layers, for somebody who has to move: the arm that holds the pen up,
                                everything below the chin, hair and face, the eyes, the grin of a winner, and what hangs over the eyes
     Hero.stand(g, legs)        below the chin, and both arms hang down. legs 0: only as far as the chest
     Hero.back(g) Hero.behind(g)     from behind: below the chin, and the head
     Hero.hair Hero.fringe Hero.paper Hero.paint     for a face that has met a window
     Hero.sleeve(g, q, o)       your arm in an event: a tube along q in your stripes. o: w, gap, start, blunt, bare (no shadow)

   0,0 is between the feet, 420 high, the eyes at y -243. Hands: the four fingers go one way round a thing and the thumb comes from the other side.
   Everything is cut once, when somebody first needs it. */
(function (BT) {
  'use strict';
  const { form, blot } = BT.Ink.knife, F = BT.Figure, { at } = F, { NIGHT, BONE, HOT, BLUE, BLUED, tube, quad, oval, dline: line } = BT.Cine.kit;
  const WHITE = '#fffaf0', RULE = '#9fb0e4', cuts = {}; let n = 5000;
  /* a cut shape with a contour, and what is printed on it. The contour goes on once more, or what is clipped leaves a breath of its color in it */
  const cut = (g, str, col, inside, w = [2.6, 7], rough = 0.4) => { const f = cuts[str] || (cuts[str] = form(str, { w, shade: 0.8, rough, step: 3, seed: ++n })); f.draw(g, col, NIGHT); if (!inside) return; f.within(g, inside); if (!f.rim) { f.rim = new Path2D(); f.rim.addPath(f.out.p[0]); f.rim.addPath(f.inn.p[0]); } g.fillStyle = NIGHT; g.fill(f.rim, 'evenodd'); };
  const flat = (g, str, col) => (cuts[str] || (cuts[str] = blot(str, { rough: 0.3, step: 3, seed: ++n }))).fill(g, col), skin = (g, str, w) => cut(g, str, BONE, null, w, 0.2);
  const limb = (g, q, o) => tube(g, q, WHITE, Object.assign({ w: [2.2, 5.6], ink: NIGHT, inside: (g, s, N) => F.stripes(g, s, N, { gap: 8.6, color: BLUE, bow: 3, start: 1 }) }, o));

  // ------------------------------------------------------------ the head
  const hair = (g) => at(g, 0, -258, 0, 0.9, () => { g.translate(0, 258); cut(g, '-58,-318! -92,-352! -88,-318! -128,-322! -103,-290! -140,-270! -106,-256! -134,-222! -98,-226! -106,-196! -72,-206! -40,-196! 40,-196! 72,-206! 104,-194! 97,-226! 130,-224! 104,-256! 136,-274! 102,-290! 122,-324! 86,-318! 84,-350! 54,-318!', BLUE, () => { flat(g, '66,-360! 150,-360! 150,-180! 66,-180!', BLUED); line(g, [[-116, -300, 1], [-104, -304, 4.6], [-94, -300, 1]], WHITE); line(g, [[-124, -262, 1], [-108, -268, 4.6], [-96, -262, 1]], WHITE); }, [3, 8.5]); }, 0.96);
  const fringe = (g) => cut(g, '-84,-292 -76,-308! 76,-310! 86,-292 78,-256! 62,-276! 48,-258! 36,-284! 20,-264! 6,-288! -8,-268! -22,-288! -38,-260! -52,-282! -68,-252! -78,-268!', BLUE, null, [2.4, 5.4]);
  /* a page folded into a hat. plain: nobody has written on this side */
  function paper(g, plain) {
    cut(g, '-70,-322! 2,-428! 74,-324!', WHITE, () => { for (let y = -410; y < -310; y += 14) line(g, [[-90, y, 1.8], [90, y - 2, 1.8]], RULE); flat(g, '4,-432! 90,-432! 90,-310! 38,-310!', NIGHT); line(g, [[2, -426, 2], [36, -318, 3]], NIGHT); }, [3, 7]);
    cut(g, '-116,-296! -92,-342! 0,-332! 94,-344! 118,-298! 60,-290 0,-287 -60,-289', WHITE, () => { for (const y of [-330, -316, -302]) line(g, [[-130, y, 1.8], [0, y + 7, 1.8], [130, y - 1, 1.8]], RULE); flat(g, '74,-350! 130,-350! 130,-280! 62,-280!', NIGHT); }, [3, 7.5]);
    if (!plain) at(g, -26, -314, -0.1, 1, () => { for (const q of [[[-9, -15, 3.4], [-10, 0, 4.4], [-10, 15, 3.4]], [[-9, -14, 4], [9, -16, 3.6]], [[-9, -1, 4], [5, -2, 3.4]], [[-2, -25, 2], [-24, -12, 3.2], [-22, 14, 3.2], [2, 22, 3], [22, 8, 3.2], [20, -16, 3], [-8, -25, 1.6]]]) line(g, q, HOT); });
  }
  const face = (g) => cut(g, '-74,-272 -76,-236 -58,-204 -22,-189 22,-189 58,-204 75,-236 74,-272 60,-310 0,-326 -60,-310', BONE, () => flat(g, '52,-320! 90,-320! 90,-180! 20,-180! 50,-206 62,-240 62,-280', NIGHT), [2.8, 7.5]);
  const paint = (g) => { for (const d of [-1, 1]) line(g, [[d * 61, -224, 1.4], [d * 45, -219, 6], [d * 29, -219, 1.6]], BLUE); };
  const head = (g) => { hair(g); face(g); paint(g); line(g, [[-1, -228, 1], [8, -220, 3.6], [-2, -217, 1.4]], NIGHT); };
  /* o: look {x, y} -1..1, blink 0..1, brow: how far up */
  function look(g, o = {}) {
    const L = o.look || { x: 0.15, y: 0.05 }, lid = o.blink || 0;
    for (const [x, y, r] of [[-28, -243, 17.5], [29, -243, 17.5]]) {
      const h = r * 1.12 * (1 - lid); oval(g, x + 0.8, y + 1, r + 3.4, Math.max(3, h + 3.6 * (1 - lid)), NIGHT); if (lid > 0.8) continue;
      g.save(); g.beginPath(); g.ellipse(x, y, r, h, 0, 0, Math.PI * 2); g.clip(); oval(g, x, y, r, h, WHITE); const z = r * 0.5, px = x + L.x * r * 0.46, py = y + L.y * r * 0.5; oval(g, px, py, z, z * 1.08, NIGHT); oval(g, px - z * 0.35, py - z * 0.42, z * 0.32, z * 0.32, WHITE); g.restore();
    }
  }
  const hat = (g, o = {}) => { fringe(g); const up = o.brow || 0; line(g, [[-52, -268 - up, 1], [-30, -274 - up, 5], [-12, -268 - up, 1]], NIGHT); paper(g); };
  /* every tooth there is, minus one. wide 0..1 */
  function grin(g, wide = 0) { at(g, 1, -205.5, 0, 1.1 + wide * 0.1, () => { g.translate(-1, 208);
    cut(g, '-28,-213! 0,-209 30,-219! 27,-201 8,-191 -14,-195', NIGHT, () => { quad(g, [-30, -216, 34, -222, 32, -208, -28, -203], WHITE); for (const x of [-12, 0, 21]) line(g, [[x, -220, 1.8], [x, -200, 1.8]], NIGHT); quad(g, [1, -222, 11, -222, 11, -200, 1, -200], NIGHT); oval(g, 6, -190, 13, 6, HOT); }, [0.6, 1.2]);
    line(g, [[28, -224, 0.8], [33, -218, 2.8], [31, -212, 0.8]], NIGHT); }, 1.02 + wide * 0.08); }

  // ------------------------------------------------------------ hands
  /* round a shaft that stands upright at x 0 and is 40 wide. The arm comes from the left and the palm looks at us from behind the shaft (from a photograph of somebody with a
     microphone): the four fingers come round the right side and point left, the thumb grows out of the ball of the hand, goes over the front of the shaft and lies IN FRONT of the
     pointer finger, with its tip to be seen. First palm, then the shaft, then grasp */
  function palm(g) { skin(g, '-37,2 -34,-6 -27,-11.6 -20,-16.4 -8,-21 12,-21 24,-14 25,2 22,24 4,28 -14,26 -29,20 -37,12', [2.2, 4.6]); }
  function grasp(g) {
    for (const [y, a, b, h] of [[20, 23, 1, 6], [8.6, 26, -3, 6.6], [-3.6, 27, -4, 6.8], [-15.6, 25, 0, 6.4]]) skin(g, `${a - 5},${y - h} ${a},${y - h * 0.5} ${a + 0.6},${y + h * 0.4} ${a - 5},${y + h} ${b + 5},${y + h} ${b},${y + h * 0.45} ${b - 0.6},${y - h * 0.4} ${b + 5},${y - h}`, [2, 3.6]);
    flat(g, '-26,-8! -22.6,-14.2! -19,-17 -8,-21.4 3,-23.8 10.6,-22.8 14.4,-18.4 13,-13.8 7,-11.8 -2,-11 -10,-7 -16,-2.2 -18.4,0.4! -22,-3!', BONE);      // open where it grows out of the hand: no line there
    line(g, [[-21.6, -16.6, 2.4], [-17, -18.9, 2.8], [-8, -22, 2.8], [3, -24.4, 2.8], [10.9, -23.4, 3], [15, -18.4, 3.4], [13.4, -13.2, 3.8], [7, -11, 3.8], [-2, -10.2, 3.8], [-9.6, -6.2, 3.6], [-15.6, -1, 3], [-18.6, 3.2, 2]], NIGHT);
  }
  /* round a strap that runs up and down at x 0: the back of the hand, the arm from the left. The fingers go over the strap, the thumb lies along it and points up */
  function clasp(g) {
    skin(g, '-19,-8 -14,-22 -7,-36 0,-41 6,-37 5,-27 0,-15 -4,-6', [2.2, 4.2]); line(g, [[-9, -27, 0.6], [-5, -25, 2], [-1, -26, 0.6]], NIGHT);
    for (const [y, b, h] of [[17.6, 14, 5.8], [6.6, 18, 6.4], [-5.2, 19, 6.6], [-16.4, 17, 6.2]]) skin(g, `-10,${y - h} ${b - 5},${y - h} ${b},${y - h * 0.45} ${b + 0.6},${y + h * 0.4} ${b - 5},${y + h} -10,${y + h}`, [2, 3.8]);
    skin(g, '-41,-12 -28,-18 -14,-23 -5,-22! -1,-16 -4,-10.6! 0,-5 -3,0.6! 0,6 -4,12! -2,18 -7,23! -18,22 -30,17 -41,12', [2.2, 4.4]);
  }

  // ------------------------------------------------------------ what they have with them
  /* the ballpoint, point down. 0,0 is where a hand holds it */
  function pen(g) { quad(g, [-15, -168, 15, -168, 15, 118, 0, 150, -15, 118], NIGHT); quad(g, [-11, -164, 11, -164, 11, 116, -11, 116], WHITE); quad(g, [-3.4, -130, 3.4, -130, 3.4, 116, -3.4, 116], BLUE); quad(g, [-10, 119, 10, 119, 0, 142], BLUE); quad(g, [-2.6, 136, 2.6, 136, 0, 143], NIGHT); quad(g, [-15, -196, 15, -196, 17, -118, -17, -118], NIGHT); quad(g, [-11, -192, 11, -192, 13, -122, -13, -122], BLUE); quad(g, [13, -188, 24, -186, 23, -104, 16, -104], NIGHT); quad(g, [16, -184, 21, -183, 20, -108, 18, -108], BLUE); line(g, [[-6, -186, 1], [-7, -156, 4], [-6, -128, 1]], WHITE); quad(g, [4, -116, 13, -116, 13, 114, 6, 118], NIGHT); }
  const bag = (g, x, y, r) => at(g, x, y, r, 0.86, () => { cut(g, '-38,-34 -30,-46 30,-46 38,-34 41,30 32,42 -32,42 -41,30', BLUE, () => { flat(g, '22,-60! 60,-60! 60,60! 18,60! 27,0', BLUED); line(g, [[-44, -18, 2.6], [0, -13, 3.4], [44, -18, 2.6]], NIGHT); }, [3, 7.5]); line(g, [[-16, 0, 4.4], [-3, 13, 6.5], [10, 26, 3.9]], WHITE); line(g, [[10, -0.6, 4.4], [-3, 13, 6.5], [-16, 26, 3.9]], WHITE); });
  const strap = (g, q) => { line(g, q.map((a) => [a[0], a[1], 18]), NIGHT); line(g, q.map((a) => [a[0], a[1], 12]), BLUE); };
  const shirt = (g) => cut(g, '-46,-190! 46,-190! 55,-150 57,-98! -57,-98! -55,-150', WHITE, () => { for (let y = -180; y < -96; y += 19) line(g, [[-74, y, 8], [0, y + 5, 9], [74, y, 8]], BLUE); flat(g, '32,-200! 90,-200! 90,-80! 38,-80! 35,-140', NIGHT); line(g, [[-70, -103, 3], [70, -103, 3]], NIGHT); });
  const legs = (g) => { for (const d of [-1, 1]) tube(g, [[d * 24, -104, 34], [d * 29, -60, 30], [d * 31, -22, 25]], BLUED, { w: [2.2, 5.6], ink: NIGHT }); for (const d of [-1, 1]) at(g, d * 28, 0, 0, d, () => { cut(g, '-19,-34! 12,-34! 17,-24 40,-19 49,-8 47,-1! -21,-1! -23,-16', WHITE, () => line(g, [[-26, -9.6, 2.4], [52, -9.6, 2.4]], NIGHT)); }, 1); };

  // ------------------------------------------------------------ put together
  /* below the chin, without the arm that holds the pen */
  function body(g, between) {
    legs(g); if (between) between(); limb(g, [[-40, -170, 33], [-76, -152, 32], [-88, -126, 30]]); shirt(g); if (between) between(1);
    strap(g, [[42, -194], [2, -146], [-58, -82]]); bag(g, -82, -64, 0.1); limb(g, [[-88, -124, 29], [-70, -119, 27], [-38, -131, 22]], { round: 1, blunt: 0.4 }); at(g, -15, -127, 0.52, 0.68, clasp);
  }
  /* the pen held up, point first. It turns round the shoulder, which is at SHOULDER. The ink runs out at TIP */
  const SHOULDER = [38, -170], GRIP = [136, -188, 0.2], UP = 0.9, TIP = [GRIP[0] + Math.sin(GRIP[2]) * 232 * UP, GRIP[1] - Math.cos(GRIP[2]) * 232 * UP];
  const RAISED = [[38, -170, 33], [84, -132, 31], [115, -178, 24]], PLANTED = [[38, -170, 33], [79, -115, 30], [108, -136, 24]];
  function arm(g) { const [x, y, a] = GRIP; at(g, x, y, a, 0.76, palm); limb(g, RAISED); at(g, x, y, a + Math.PI, UP, () => { g.translate(0, 84); pen(g); }); at(g, x, y, a, 0.76, grasp); }
  function whole(g, o = {}) {
    body(g, (over) => { if (over) { at(g, 128, -150, 0.06, 1, pen); at(g, 128, -148, 0.06, 0.76, grasp); } else { at(g, 128, -148, 0.06, 0.76, palm); limb(g, PLANTED); } });
    head(g); look(g, o); if (o.mouth === 'oh') { oval(g, 3, -203, 13, 11.5, NIGHT); oval(g, 4, -196.5, 8, 4, HOT); } else line(g, [[-20, -207, 1], [2, -200, 4], [24, -207, 3], [30, -213, 1]], NIGHT); hat(g, o);
  }
  /* two arms that have nothing to do. front: the thumb is on this side, next to the leg */
  const idle = (g, front) => { for (const d of [-1, 1]) { at(g, d * 79, -94, 0, d, () => { skin(g, '-11,-12 11,-12 13,4 9,17 0,20 -9,16 -13,4', [2, 4.4]); for (const x of [-4, 4]) line(g, [[x, 6, 0.8], [x, 12, 2.2], [x, 18, 1]], NIGHT); if (front) skin(g, '-15,-10 -8,-12 -5,0 -8,10 -13,8', [1.8, 3.6]); }, 1); limb(g, [[d * 40, -170, 33], [d * 75, -142, 31], [d * 79, -104, 26]]); } };
  /* just standing there: legs 0 for a picture that ends below the chest */
  function stand(g, below = 1) { if (below) legs(g); idle(g, true); shirt(g); strap(g, [[42, -194], [2, -146], [-58, -82]]); if (below) bag(g, -82, -64, 0.1); }
  /* they have turned round: what was left is right, and the strap goes the other way */
  function back(g) { legs(g); idle(g); shirt(g); strap(g, [[-42, -194], [-2, -146], [58, -82]]); bag(g, 82, -64, -0.1); }
  function behind(g) { hair(g); cut(g, '-86,-300 -92,-256 -84,-214! -66,-226! -50,-194! -32,-212! -14,-190! 4,-212! 22,-191! 40,-212! 56,-196! 70,-226! 86,-214! 92,-256 86,-300 0,-330', BLUE, () => flat(g, '50,-340! 110,-340! 110,-180! 40,-180! 60,-250', BLUED), [2, 5]); line(g, [[-66, -276, 1], [-72, -250, 6], [-66, -232, 1]], WHITE); paper(g, true); }

  // ------------------------------------------------------------ your arm in an event
  const sleeve = (g, q, o = {}) => tube(g, q, WHITE, { w: o.w || [3, 8], ink: NIGHT, blunt: o.blunt, inside: (g, s, N) => { F.stripes(g, s, N, { gap: o.gap || 17, color: BLUE, bow: 5, start: o.start === undefined ? 6 : o.start }); if (!o.bare) F.combed(g, s, N, 0.12, NIGHT, 6); } });

  BT.Hero = { WHITE, whole, body, stand, arm, head, look, hat, grin, back, behind, hair, fringe, paper, paint, face, sleeve, SHOULDER, TIP };
})(window.BT = window.BT || {});
