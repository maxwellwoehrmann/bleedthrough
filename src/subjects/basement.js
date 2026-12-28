/* TIC TAC GO: BT.Basement, the room behind whoever is fought down there. Nobody sits in it: a boss of the basement calls it first in his world() and stands in front of it.
     BT.Basement.room(g, L, t, o)      in the units of a scene, the edge of the desk at 0. L: the glass as in Stage.view (none: Stage.view itself), t: seconds
       o.beaten   the ids of whoever has been beaten today, those are its colors. Nothing given: eight of them
       o.quiet    0..1, how much of the goo behind the figure stays away. Nothing given: 1 on a small glass, 0 on a large one. There half of the lines lie on top of each other, and then it is only stripes
       o.sign     false: without the sign, if somebody stands where it does
     BT.Basement.build()  BT.Basement.free()      for the build and free of that scene. room() builds by itself if nobody has
   What it is: everything that was pulled down the hole in the page. So nothing in here has a light of its own: the goo has, and it lies on the floor. Whatever is lit is lit from below.
   Three planes. The wall, black above, in three cuts of violet towards the lake, brightest in the middle, where they stand: whoever is black stands out against it.
   The iron: a boiler on the left, a sewer pipe on the right, two pipes under the ceiling. The goo: down the wall, out of the pipe, and the lake with a drain in it that has given up */
(function (BT) {
  'use strict';
  const I = BT.Ink, F = BT.Figure, Stage = BT.Stage, { form, blot, brush } = I.knife, { noise1, rnd, TAU } = I;
  const C = { ink: '#0e0b14', deep: '#2d2166', hot: '#5238b0', accent: '#9a82f5', pale: '#f4ecdc' }, UP = -Math.PI / 2, IRON = '#1d1733', RUST = '#d3431c', SIGN = '#ffb21a', GLOW = ['#d62f86', '#ff8ac4', '#127a80', '#4fd6b8'];      // what the lake does to iron: on the left it is pink, on the right it is green
  const ALL = ['myth', 'art', 'gym', 'chemistry', 'astronomy', 'biology', 'history', 'computers'];
  let A = null, still = null;
  const G = () => BT.Goo, poly = (g, q, c) => { g.fillStyle = c; g.beginPath(); q.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); }, oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
  const inside = (g, f, fn) => { f.within(g, () => fn(g)); };

  // ---------------------------------------------------------------- the wall
  /* how high the light reaches at x: k 0 the brightest cut, 2 the last one before it is dark. It comes off something that moves, so its edge is a row of flames that are not hot */
  const SHORE = -78, HIGH = [[136, 150, 0.075], [196, 196, 0.055], [252, 250, 0.043]];
  const reach = (k, x, t) => { const [h, w, f] = HIGH[k], u = Math.min(1, Math.abs(x + 6) / (w * 1.65)), e = h * (1 - 0.72 * u * u), z = x * f + k * 1.7; return SHORE - e - 13 * Math.pow(Math.abs(Math.sin(z + 0.5 * Math.sin(z * 0.6) + t * 0.22 * (k % 2 ? -1 : 1))), 0.7) * (k ? 1 : 1.2); };
  function light(g, t, quiet) {
    [2, 1, 0].forEach((k) => {
      const p = new Path2D(); p.moveTo(-420, 20); for (let x = -420; x <= 420; x += 5) p.lineTo(x, Math.min(SHORE + 4, reach(k, x, t))); p.lineTo(420, 20); p.closePath(); g.fillStyle = [C.accent, C.hot, C.deep][k]; g.fill(p);
      g.save(); g.clip(p); g.fillStyle = [C.hot, C.deep, C.ink][k]; g.beginPath(); for (const [x, y, w, h] of A.bricks) if (quiet < 0.5 || Math.abs(x + w / 2) > 120) g.rect(x, y, w, h); g.fill(); g.restore();
    });
  }
  /* bricks: only here and there, in bunches, each as dark as the next cut, or the wall is louder than whoever stands in front of it */
  function bricks() {
    const R = rnd(91811), list = [], bunch = [[-104, -250, 3, 3], [-70, -168, 2, 3], [-108, -120, 2, 2], [60, -236, 3, 3], [30, -150, 2, 2], [96, -108, 1, 2], [-24, -292, 3, 2], [-30, -112, 1, 1], [262, -56, 2, 1], [-352, -130, 3, 2], [-300, -260, 2, 2], [312, -300, 3, 2]];
    for (const [x, y, n, m] of bunch) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (R() < 0.82) { const w = 28 + R.range(-2, 2); list.push([x + i * 32 + (j % 2 ? 16 : 0), y + j * 17, w, 12.6]); } return list;
  }

  // ---------------------------------------------------------------- the iron
  /* a pipe that lies across: black, its belly in the light. x0 < x1 */
  function pipe(g, x0, x1, y, r, bend = 0) {
    const P = (k, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, y - r * k + a); g.quadraticCurveTo((x0 + x1) / 2, y - r * k + bend + a, x1, y - r * k + a); g.lineTo(x1, y + r * k + a); g.quadraticCurveTo((x0 + x1) / 2, y + r * k + bend + a, x0, y + r * k + a); g.closePath(); g.fill(); };
    P(1, C.ink); g.save(); g.beginPath(); g.moveTo(x0, y - r); g.quadraticCurveTo((x0 + x1) / 2, y - r + bend, x1, y - r); g.lineTo(x1, y + r); g.quadraticCurveTo((x0 + x1) / 2, y + r + bend, x0, y + r); g.closePath(); g.clip(); P(0.36, C.deep, r * 0.44); P(0.13, C.accent, r * 0.56); g.restore();
  }
  function flange(g, x, y, r, w = 13) { poly(g, [[x - w / 2, y - r], [x + w / 2, y - r], [x + w / 2, y + r], [x - w / 2, y + r]], C.ink); poly(g, [[x - w / 2 + 2.6, y + r * 0.1], [x + w / 2 - 2.6, y + r * 0.1], [x + w / 2 - 2.6, y + r - 3], [x - w / 2 + 2.6, y + r - 3]], C.hot); }
  function wheel(g, x, y, r, a = 0.3) { g.save(); g.translate(x, y); g.scale(1, 0.94); g.rotate(a); g.lineCap = 'round'; for (const [c, w] of [[C.ink, 12], [RUST, 5.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(0, 0); g.lineTo(Math.cos(i / 5 * TAU) * r, Math.sin(i / 5 * TAU) * r); } g.stroke(); } oval(g, 0, 0, 6.6, 6.6, C.ink); oval(g, 0, 0, 3, 3, C.pale); g.restore(); }
  function rivets(g, list, c = C.accent) { for (const [x, y, r = 2.6] of list) { oval(g, x, y, r + 1.4, r + 1.4, C.ink); oval(g, x, y + 0.7, r * 0.8, r * 0.8, c); } }

  function make() {
    I.seed(91000);
    A = { bricks: bricks(),
      drum: form('-262,-24! -266,-196! -254,-222 -226,-238 -186,-244 -146,-238 -118,-222 -106,-196! -110,-24!', { w: [2.4, 6], shade: UP, step: 3 }),
      drumLit: blot('-300,-20! -300,-92! -262,-92 -228,-80 -186,-76 -146,-80 -110,-92 -60,-92! -60,-20!'), drumGlow: blot('-300,-20! -300,-62! -262,-60 -226,-50 -186,-46 -146,-50 -110,-60 -60,-62! -60,-20!'),
      hoop: ['-268,-202! -186,-184 -104,-202! -104,-190! -186,-172 -268,-190!', '-268,-108! -186,-90 -104,-108! -104,-96! -186,-78 -268,-96!'].map((s) => blot(s)), hoopLit: ['-268,-194! -186,-176.4 -104,-194! -104,-190.6! -186,-172.6 -268,-190.6!', '-268,-100.6! -186,-82.6 -104,-100.6! -104,-96.6! -186,-78.6 -268,-96.6!'].map((s) => blot(s)),
      door: form('-222,-104! -222,-142! -212,-158 -186,-164 -160,-158 -150,-142! -150,-104! -186,-96', { w: [2.4, 5], shade: UP, step: 3 }), mouth: form('-213,-110! -213,-140! -205,-151 -186,-155.4 -167,-151 -159,-140! -159,-110! -186,-103.6', { w: [2, 4], shade: UP, step: 3 }),
      collar: form('-216,-236! -214,-256! -186,-262 -158,-256! -156,-236! -186,-230', { w: [2, 5], shade: UP }),
      rim: form('124,-172 134,-212 164,-236 200,-234 226,-208 232,-166 222,-126 196,-102 162,-104 134,-130', { w: [2.6, 6.6], shade: UP, step: 3 }), rimLit: blot('100,-140! 134,-130 162,-112 200,-112 224,-138 260,-160! 260,-60! 100,-60!'), throat: form('139,-170 147,-203 170,-222 197,-220 215,-200 219,-166 211,-134 191,-115 166,-116 147,-137', { w: [2, 4.4], shade: UP, step: 3 }),
      tube: blot('176,-238! 300,-262! 430,-268! 430,-70! 300,-76! 180,-101!'), tubeLit: blot('190,-104! 300,-116! 430,-112! 430,-60! 180,-92!'), tubeGlow: blot('190,-100! 300,-93! 430,-88! 430,-60! 180,-92!'),
      sign: form('-240,-6! -226,-84! -221,-90 -205,-90 -199,-84! -184,-4!', { w: [2.4, 5.4], shade: UP, step: 3 }), leg: form('-202,-82! -192,-85! -166,-8! -180,-4!', { w: [2, 4.6], shade: UP }),
    };
    still = Stage.crisp ? Stage.crisp(iron) : null;
  }
  /* everything of iron stands still: painted once */
  function iron(g) {
    const top = Stage.view.side ? 0 : 36;
    // under the ceiling
    pipe(g, -420, 420, -338 + top, 17, 6); pipe(g, -420, 420, -300 + top, 11, 9); for (const x of [-300, -96, 74, 262]) flange(g, x, -334 + top, 24); for (const x of [-226, 24, 176]) flange(g, x, -295 + top, 16, 10);
    // the flue of the boiler goes up into them
    poly(g, [[-208, -250], [-208, -352], [-164, -352], [-164, -250]], C.ink); poly(g, [[-203, -250], [-203, -316], [-197, -316], [-197, -250]], C.deep); poly(g, [[-176, -250], [-176, -316], [-169, -316], [-169, -250]], C.hot); poly(g, [[-216, -292], [-156, -292], [-156, -278], [-216, -278]], C.ink); poly(g, [[-213, -285], [-159, -285], [-159, -280.6], [-213, -280.6]], C.hot);
    g.save(); g.translate(8, 0); A.collar.draw(g, IRON, C.ink); inside(g, A.collar, () => poly(g, [[-220, -243], [-150, -243], [-150, -230], [-220, -230]], C.hot));
    A.drum.draw(g, IRON, C.ink); inside(g, A.drum, () => { A.drumLit.fill(g, C.deep); A.drumGlow.fill(g, GLOW[0]); poly(g, [[-264, -300], [-248, -300], [-248, 0], [-264, 0]], C.ink); poly(g, [[-128, -300], [-100, -300], [-100, -100], [-128, -112]], C.ink); });
    A.hoop.forEach((h) => h.fill(g, C.ink)); A.hoopLit.forEach((h, i) => h.fill(g, i ? GLOW[1] : C.accent)); rivets(g, [[-244, -208], [-218, -215], [-154, -215], [-128, -208], [-246, -52], [-222, -46], [-150, -46], [-126, -52]]); g.restore();
    // a gauge on a thin pipe of its own, and it is past the end
    pipe(g, -420, -262, -150, 9); flange(g, -268, -150, 14, 9); poly(g, [[-306, -150], [-306, -186], [-298, -186], [-298, -150]], C.ink); oval(g, -302, -198, 25, 25, C.ink); oval(g, -302, -198, 19.6, 19.6, C.pale); for (let i = 0; i < 6; i++) { const a = 2.5 + i * 0.86; F.line(g, [[-302 + Math.cos(a) * 18, -198 + Math.sin(a) * 18, 2.6], [-302 + Math.cos(a) * 13.4, -198 + Math.sin(a) * 13.4, 2.6]], C.ink); } F.line(g, [[-305, -201, 5], [-292, -187, 2]], RUST); oval(g, -302, -198, 3, 3, C.ink);
    // the sewer
    A.tube.fill(g, C.ink); A.tubeLit.fill(g, C.deep); A.tubeGlow.fill(g, GLOW[2]); for (const x of [262, 352]) { poly(g, [[x, -272], [x + 17, -274], [x + 17, -62], [x, -64]], C.ink); poly(g, [[x + 4, -118], [x + 13, -118], [x + 13, -70], [x + 4, -71]], GLOW[3]); }
    A.rim.draw(g, C.deep, C.ink); inside(g, A.rim, () => A.rimLit.fill(g, GLOW[3])); A.throat.draw(g, C.ink, C.ink); rivets(g, [[131.4, -150], [131, -186], [146, -216], [174, -231], [204, -228], [224, -192]], C.hot);
    wheel(g, 44, -300 + top, 19);
  }

  // ---------------------------------------------------------------- the goo
  /* down the wall: x, where it begins, how far it gets, how fat, whose it is */
  const RUNS = [[-92, -372, -160, 12, 0], [-66, -372, -70, 19, 1], [66, -372, -196, 11, 2], [92, -372, -70, 21, 3], [118, -372, -232, 12, 4], [-292, -372, -60, 20, 5], [-334, -372, -120, 15, 3], [276, -372, -266, 14, 1], [372, -372, -60, 20, 0]];
  function down(g, t, ids, quiet) {
    RUNS.forEach(([x, y0, y1, w, who], i) => {
      if (quiet > 0.5 && Math.abs(x) < 130) return;
      const id = ids[who % ids.length], lake = y1 > SHORE - 4, slow = Math.sin(t * 0.5 + i * 1.9), end = lake ? SHORE + 16 : y1 + 7 * slow, n = 6, q = []; for (let k = 0; k <= n; k++) { const u = k / n, y = y0 + (end - y0) * u, bulge = Math.exp(-Math.pow((((t * 0.09 + i * 0.37) % 1.3) - 0.1 - u) * 9, 2)); q.push([x + 5 * Math.sin(u * 5 + i * 2.2), y, w * (0.78 + 0.22 * Math.sin(u * 7 + i) + 0.42 * bulge + (lake ? 0.9 * Math.pow(u, 7) : u > 0.99 ? 0.62 : u > 0.8 ? 0 : 0))]); }
      G().run(g, q, id, { edge: 4 });
    });
  }
  /* out of the sewer: as many of them as have been beaten, side by side, one tongue */
  function tongue(g, t, ids) {
    const n = Math.min(4, ids.length); g.save(); g.beginPath(); g.rect(40, -200, 300, 280); g.clip();
    inside(g, A.throat, () => G().bands(g, [ids[3 % ids.length], ids[1 % ids.length], ids[4 % ids.length]], 120, 240, (i, x) => -160 + i * 11 - 2.6 * Math.sin(x * 0.09 + i * 2 + t), { low: -90, step: 3, thick: [1.4, 6] }));
    const q = (i) => { const u = (i + 0.5) / n - 0.5, w = 74 / n, wob = 2.4 * Math.sin(t * 1.3 + i * 1.1); return [[182 + u * 56, -133 + 22 * u * u * 2, w * 0.7], [180 + u * 62, -122 + 9 * u * u * 4, w], [174 + u * 64 + wob * 0.4, -106, w * 1.04], [166 + u * 66 + wob, -84, w * 1.06], [150 + u * 110, SHORE + 18, w * 1.9]]; };
    for (let i = 0; i < n; i++) G().band(g, G().way(q(i)), G().INK, 1, 13); for (let i = 0; i < n; i++) G().run(g, q(i), ids[(i + 1) % ids.length], { edge: 1 }); g.restore();
  }
  /* the lake: from the wall to the desk, one color behind the other, slow and thick */
  function lake(g, t, ids, quiet) {
    const N = quiet > 0.5 ? 4 : 6, y = (i, x) => { const near = i / (N - 1), a = 3 + near * 6, f = 0.03 - near * 0.012; return SHORE + 8 + 82 * Math.pow(near, 1.5) - a * Math.sin(x * f + i * 2.3 + t * (0.5 - near * 0.2) * (i % 2 ? 1 : -1)) - a * 0.6 * Math.sin(x * f * 2.3 - i + t * 0.33); };
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(-420, 160); for (let x = -420; x <= 420; x += 6) g.lineTo(x, y(0, x) - 4); g.lineTo(420, 160); g.closePath(); g.fill();
    for (let i = 0; i < N; i++) G().bands(g, [ids[(i * 3 + 1) % ids.length]], -420, 420, (_, x) => y(i, x), { low: 200, thick: quiet > 0.5 ? [2.2 + i * 0.7, 5 + i * 2.6] : [1.3 + i * 0.4, 3 + i * 1.5] });
  }
  /* now and then something down there breathes out: x, y, how big, whose */
  const BUBBLES = [[34, -52, 15, 2, 0.1], [62, -44, 8, 4, 0.55], [-128, -58, 9, 5, 0.3], [112, -18, 17, 6, 0.8], [214, -46, 11, 0, 0.45], [150, -60, 7, 1, 0.7], [-300, -40, 14, 3, 0.2], [330, -30, 13, 2, 0.9]];
  function bubbles(g, t, ids) { BUBBLES.forEach(([x, y, r0, who, at]) => { const u = (t * 0.11 + at) % 1, r = r0 * Math.min(1, u * 1.5), c = G().of(ids[who % ids.length]); if (r < 3) return; const dome = (k, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r * k, Math.PI, 0); g.quadraticCurveTo(x, y + r * 0.62 * k, x - r * k, y); g.closePath(); g.fill(); }; g.save(); dome(1.28, C.ink); dome(1, c.rim); dome(0.78, c.body); g.translate(r * 0.1, r * 0.06); dome(0.62, C.ink); g.restore(); F.line(g, [[x - r * 0.52, y - r * 0.2, 0.6], [x - r * 0.4, y - r * 0.56, r * 0.2], [x - r * 0.08, y - r * 0.72, 0.6]], C.pale); }); }
  /* the drain. It has given up: it comes up here */
  function drain(g, t, ids) {
    g.save(); g.translate(-52, -23); g.scale(1, 0.36); const r = 58;
    oval(g, 0, 7, r + 9, r + 13, C.ink); oval(g, 0, 0, r + 4, r + 4, C.accent); oval(g, 0, -5, r - 1, r - 3, C.hot); oval(g, 0, 0, r - 6, r - 6, C.ink); g.save(); g.beginPath(); g.ellipse(0, 0, r - 6, r - 6, 0, 0, TAU); g.clip();
    for (let k = 2; k >= 0; k--) { const R1 = (k + 0.4 + ((t * 0.3) % 1)) * 20, c = G().of(ids[((k - Math.floor(t * 0.3)) % ids.length + ids.length) % ids.length]); oval(g, 0, 0, R1 + 5, R1 + 5, C.ink); oval(g, 0, 0, R1, R1, c.rim); if (R1 > 3) oval(g, 0, 2, R1 - 3, R1 - 3, c.body); if (R1 > 9) oval(g, 0, 3, R1 - 9, R1 - 9, C.ink); } g.restore();
    for (let i = -2; i <= 2; i++) { const x = i * 20, h = Math.sqrt(Math.max(0, (r - 2) * (r - 2) - x * x)); poly(g, [[x - 6, -h], [x + 6, -h], [x + 6, h], [x - 6, h]], C.ink); poly(g, [[x - 3.4, -h + 3], [x + 2.6, -h + 3], [x + 2.6, h - 3], [x - 3.4, h - 3]], C.accent); } g.restore();
  }
  /* somebody has done everything by the book */
  function wet(g, t) {
    g.save(); g.translate(-210, -4); g.rotate(-0.12 + 0.02 * Math.sin(t * 0.9)); g.translate(210, 4 + 1.6 * Math.sin(t * 1.1)); A.leg.draw(g, C.ink, C.ink); A.sign.draw(g, SIGN, C.ink); inside(g, A.sign, () => poly(g, [[-200, -110], [-170, -110], [-170, 10], [-191, 10], [-203, -92]], C.ink));
    g.fillStyle = C.ink; g.textAlign = 'center'; g.save(); g.translate(-216, -58); g.font = '14.5px Thick'; g.fillText('WET', 0, 0); g.font = '11.6px Thick'; g.fillText('FLOOR', 0, 14); g.restore(); g.restore();
  }

  /* Without the goo (a test paints rooms without it) it is a dry cellar */
  const DROPS = [[-150, -280, 8, 0], [-34, -280, 11, 5], [146, -280, 9, 6], [232, -316, 10, 2], [-12, -280, 6, 3], [330, -280, 11, 4]];
  function drops(g, t, ids) { const top = Stage.view.side ? 0 : 36; DROPS.forEach(([x, y, w, who], i) => { const u = (t * 0.16 + i * 0.29) % 1, len = 12 + 20 * u * u; G().run(g, [[x, y - 8 + top, w * 1.5], [x, y + len * 0.5 + top, w * 0.5], [x, y + len + top, w * 0.95]], ids[who % ids.length], { edge: 3 }); }); }

  function room(g, L, t, o) {
    if (!A) make(); o = o || {}; const v = L || Stage.view, wetly = !!BT.Goo, ids = o.beaten && o.beaten.length ? o.beaten : ALL, id = (i) => ids[i % ids.length], quiet = o.quiet === undefined ? (v.side && !v.short ? 0 : 1) : o.quiet;
    g.fillStyle = C.ink; g.fillRect(-420, -420, 840, 640); light(g, t, quiet); if (wetly) { down(g, t, ids, quiet); drops(g, t, ids); } if (still) F.lay(g, still); else iron(g);
    // what is in the boiler wants out
    g.save(); g.translate(8, 0); A.mouth.draw(g, C.ink, C.ink); if (wetly) inside(g, A.mouth, () => G().bands(g, [id(2), id(0), id(4)], -220, -150, (i, x) => -143 + i * 13 - 2.4 * Math.sin(x * 0.12 + i * 2 + t * 1.4), { low: -90, step: 3, thick: [1.6, 9] }));
    for (let i = 0; i < 4; i++) poly(g, [[-207 + i * 14 - 2.6, -160], [-207 + i * 14 + 2.6, -160], [-207 + i * 14 + 2.6, -100], [-207 + i * 14 - 2.6, -100]], C.ink); g.restore();
    if (wetly) { tongue(g, t, ids); lake(g, t, ids, quiet); bubbles(g, t, ids); drain(g, t, ids); } if (o.sign !== false) wet(g, t); g.fillStyle = C.ink; g.fillRect(-420, 1, 840, 200);
  }
  BT.Basement = { palette: C, room, build: make, free() { if (still) still.free(); A = still = null; } };
})(window.BT = window.BT || {});
