/* BLEEDTHROUGH: BT.Eraser, what they do about a line you are holding over them.

   As soon as something is loaded, three pink erasers stand on three squares: small, on the lower right corner, feet on the line, so that whatever is in the square can be read. Chewed at one end, and in a
   long lesson somebody has scratched a face into each of them. They move by themselves, the way the pencil does: nobody has a hand left for them. The end that rubs is the end with the mouth.
   Over an X that is loaded they show their teeth. Over anything else they are bored. Over a shiny square they have no idea what they are doing there: it is as smooth as ice, and it will do them no good.

   They stand still, because somebody has to think. A blink, a look at your thumb, a crumb thrown at another one, one thing every few seconds and never while the line does something itself (BT.Loaded.bar).
   What they can do they do when it counts: a thumb on HOLD and they lean in, the pen on the paper and they duck, and when they have to go to work one jumps, gets big and bites, and the others shrug and walk.
   Which one is real is not decided before it rubs, and nothing in here knows it either.

   Drawn by BT.Board in page units and in the time of the page (Board.now): the faster the page is told, the faster this is, and a tap is enough for that.
     under(g, t, dt)       above the marks: shadows, the X that is being smeared, what comes off the rubber
     over(g, t)            after their hand: the erasers themselves

   Eraser.play(e)          one of the rules' events `eraser` and `rub`. -> seconds until the next one may start
   Eraser.sync(E|null)     the way it stands in run.duel.eraser, without an entrance
   Eraser.flee()           too late: down behind the line. The board does not have to say so, they look at BT.Loaded themselves
   Eraser.sink(r, c)       what is left of the mark on that square goes into the paper (destroy, src 'rub'). -> false if nobody has rubbed there
   Eraser.back(r, c)       an X comes up there. Whoever is bent over the square gets it under the chin. -> true if somebody was
   Eraser.gaze(t, only)    where somebody looks who is thinking about all this: the line, your thumb, one of the erasers. {x, y} in page units, or null. only: only while one of
                           them is doing something
   Eraser.tell             (what) => ..  'up' 'touch' 'hit' 'own' 'air' 'look' 'back' 'held' 'drop' 'gone', in the moment it can be seen. For their face
   Eraser.risk             {n, of}: so many of them stand where they can take an X out of a loaded line. A shiny square does not count, the X comes straight back. null: there is nobody
   Eraser.share(cell)      how much of a square one of them takes up, from the lower edge: the number of the line keeps above that
   Eraser.paint(g, i, mood, o)   one of the three by itself. The point it rubs with is 0,0, it is about 90 high
   Eraser.hit(x, y)        is one of them under that point of the glass (stage pixels)                 Eraser.near(x, y)   does one stand on that spot, in page units
   Eraser.here             is there anything to draw      Eraser.clear() */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, { TAU, INK, clamp, lerp, smooth, noise1, outBack, outCubic, inCubic, rnd, form, blot, brush } = Ink;
  const PINK = '#ff8d9e', DEEP = '#d5405f', PALE = '#ffc9c6', LIGHT = '#fffaf0', SHEET = '#f7f1e3', BLUE = '#1729b4', BLUE_D = '#0b1470', BLUE_L = '#4058ea', STEEL = '#c5dfe6', HANDLE = '#ff8a1f', GRAVY = '#a4551c', RED = '#d3231b', RED_D = '#8d0f10';

  // ================================================================ three pieces of rubber
  /* The point they rub with is 0,0, the chewed end is up. Every one has been bitten somewhere else */
  let ART = null;
  function art() {
    if (ART) return ART; Ink.seed(52600); const foot = '34,-25 31,-10 18,-1 -12,0 -27,-6 -32,-21';
    ART = [
      ['-30,-84! -17,-87! -14,-77 -5,-73 4,-78 6,-88! 14,-89! 16,-77 24,-70 33,-72!', ['-14,-79,1 -5,-75,4.4 5,-80,1', '15,-79,1 23,-72,4.4 32,-74,1'], ['-10,-73,.5 -9,-67,3 -9,-62,.5', '-1,-73,.5 0,-68,2.6 0,-64,.5', '21,-69,.5 20,-63,3 19,-58,.5']],
      ['-32,-62! -23,-64 -15,-72 -13,-86! 9,-89! 12,-80 19,-78 24,-87! 33,-86!', ['-31,-64,1 -20,-68,5 -13,-80,1', '11,-82,1 18,-80,4 24,-86,1'], ['-25,-62,.5 -22,-56,3 -20,-51,.5', '-16,-69,.5 -12,-64,3 -8,-60,.5', '17,-77,.5 17,-71,2.6 16,-67,.5']],
      ['-31,-85! -25,-86! -23,-78 -15,-76 -11,-85! -8,-86! -6,-75 3,-72 9,-83! 13,-85! 15,-75 24,-73 33,-79!', ['-24,-80,1 -16,-78,3.6 -11,-84,1', '-7,-78,1 2,-74,4 9,-82,1', '14,-78,1 23,-75,4 32,-80,1'], ['-18,-75,.5 -18,-70,2.6 -18,-66,.5', '1,-71,.5 1,-65,3 2,-60,.5', '22,-72,.5 21,-66,2.8 20,-62,.5']],
    ].map(([top, rims, teeth], i) => ({
      body: form(`${top} ${foot}`, { w: [2.2, 5.4], rough: 0.7, step: 4 }), rims: rims.map((s) => brush(s)), teeth: teeth.map((s) => brush(s)),
      side: form(`${i === 1 ? '27,-86! 45,-91!' : i ? '27,-78! 45,-84!' : '27,-71! 45,-77!'} 47,-32 43,-14 31,-3 14,0! 28,-14! 33,-26`, { w: [2, 4], rough: 0.6 }), lit: blot(`${i === 1 ? '40,-82! 43.4,-83!' : i ? '40,-75! 43.4,-76!' : '40,-68! 43.4,-69!'} 44,-34 41,-20 37,-13! 39.6,-30`),
      shine: brush(i === 1 ? '-25,-52,1 -27,-34,4.6 -25,-22,1' : '-24,-76,1 -26.6,-54,4.8 -26,-30,1'), glint: brush('-24,-17,1 -20,-9,4 -11,-5,1'),
    }));
    const cast = '-31,-85! 33,-88! 46,-80! 47,-30 42,-13 22,0 -14,0 -29,-7 -32,-22'; ART.shade = blot(cast, { rough: 1 }); ART.spot = blot('-30,2 -12,-6 24,-7 64,-4 78,4 44,11 -8,11', { rough: 0.6 }); ART.rim = blot('-38,-90! -10,-93 14,-96! 52,-91! 54,-30 49,-9 26,7 -16,7 -36,-3 -40,-22', { rough: 0.5 }); ART.dirt = ['-26,-9,1 -12,-4,5 2,-6,1', '2,-3,1 14,-5,5.4 27,-13,1', '-20,-13,1 -4,-10,3.6 9,-12,1'].map((s) => brush(s, { rough: 0.8 }));
    return ART;
  }
  /* Lunch has no erasers. She has spoons: one for soup, a ladle, and the thing with the points that nobody ever asked for. The face is in the bowl, what they rub with is its rim, and
     what comes off is gravy */
  let CUTLERY = null, skin = PINK;
  const lunch = () => { const S = B() && st(); return !!(S && S.subject === 'lunch'); };
  function cutlery() {
    if (CUTLERY) return CUTLERY; Ink.seed(52700); const all = [
      ['0,1 -20,-4 -33,-22 -34,-44 -24,-63 -9,-72 9,-72 24,-63 34,-44 33,-22 20,-4', '-8,-68! -6,-92 -10,-110 -8,-122 0,-127 8,-122 10,-110 6,-92 8,-68!', '-1,-120,1 -2.6,-104,3 -1.6,-78,1'],
      ['0,1 -24,-3 -39,-20 -42,-44! -36,-55 0,-61 36,-55 42,-44! 39,-20 24,-3', '-6,-56! -5,-96 -3,-116 8,-129 24,-127 28,-114! 19,-110! 15,-117 8,-114 7,-96 7,-56!', '-0,-108,1 -1,-88,3 0,-64,1'],
      ['-13,-14! -18,1! -27,-15 -34,-32 -33,-50 -22,-66 -8,-73 8,-73 22,-66 33,-50 34,-32 27,-15 18,1! 13,-14! 6,0! 0,-13! -6,0!', '-8,-69! -5,-92 -12,-117! 12,-120! 6,-92 8,-69!', '-3,-112,1 -1.6,-96,3 -1,-78,1'],
    ].map(([bowl, stem, gleam]) => ({ bowl: form(bowl, { w: [2.6, 6], rough: 0.5, step: 4 }), stem: form(stem, { w: [2, 4], rough: 0.5 }), gleam: brush(gleam) }));
    CUTLERY = { all, shine: brush('-24,-25,1 -28,-42,5 -19,-60,1'), glint: brush('26,-30,1 27,-22,3.4 21,-13,1'), night: blot('8,2 26,-7 37,-26 37,-46 29,-62! 31,-42 27,-22 16,-9', { rough: 0.5 }), dirt: ['-19,-9,1 -8,-3,5 3,-5,1', '-2,-3,1 9,-5,5.4 20,-11,1', '-15,-12,1 -2,-9,3.6 11,-11,1'].map((q) => brush(q, { rough: 0.8 })) };
    return CUTLERY;
  }
  function spoon(g, i, mood, o) {
    const Q = cutlery(), A = Q.all[i % 3]; skin = STEEL; g.save(); g.translate(0, -38); g.scale(1.14, 1.14); g.translate(0, 38); A.bowl.black(g, LIGHT); g.restore(); A.stem.draw(g, HANDLE, INK); A.stem.within(g, () => A.gleam.fill(g, LIGHT)); A.bowl.draw(g, STEEL, INK);
    A.bowl.within(g, () => { Q.night.fill(g, INK); Q.shine.fill(g, LIGHT); const d = o.dirt || 0; for (let k = 0; k < Math.min(3, d); k++) Q.dirt[k].fill(g, k === 1 ? BLUE_D : BLUE); if (!d) Q.glint.fill(g, GRAVY); });
    g.save(); g.translate(0, -4); g.scale(0.94, 0.94); features(g, i, mood, o); g.restore(); skin = PINK;
  }
  const SHADE = '0,3 -22,-3 -36,-22 -36,-46 -25,-66 -9,-75 -9,-126 9,-128 10,-75 27,-66 37,-46 36,-22 22,-3'; let shade2 = null;
  function shadow(g) { if (!lunch()) { ART.shade.fill(g, INK); return; } if (!shade2) { Ink.seed(52760); shade2 = blot(SHADE, { rough: 1 }); } shade2.fill(g, INK); }
  /* a line that swells in the middle, the way a brush does it */
  const line = (g, x0, y0, cx, cy, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w, ny = dx / L * w; g.moveTo(x0, y0); g.quadraticCurveTo(cx + nx, cy + ny, x1, y1); g.quadraticCurveTo(cx - nx, cy - ny, x0, y0); g.closePath(); };
  const dot = (g, x, y, rx, ry = rx, a = 0) => { g.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); g.ellipse(x, y, rx, ry, a, 0, TAU); };
  const fill = (g, col, fn) => { g.fillStyle = col; g.beginPath(); fn(); g.fill(); };

  /* Who they are. eyes: x, y, r. The first wants to fight you, the second is not the brightest, the third has not slept since September */
  const WHO = [
    { eyes: [[-14, -48, 9.4], [13, -49, 9.4]], brow: 1, bite: 'fang' },
    { eyes: [[-12, -45, 12.6], [16, -43, 7.6]], brow: 0, bite: 'buck' },
    { eyes: [[-14, -47, 8.8], [13, -46, 8.8]], brow: -1, bite: 'saw' },
    { eyes: [[0, -46, 14]], brow: 1, bite: 'fang' },                                  // the fourth and the fifth only come along with people who overdo it
    { eyes: [[-17, -45, 7.4], [1, -52, 8.4], [18, -44, 7]], brow: 0, bite: 'buck' },
  ];
  /* mood: bored hungry silly shock work oh pleased. look: -1..1, where the eyes go. gape: 0..1, how far the mouth is open. u: a clock of its own, for what trembles */
  function face(g, i, mood, look, gape, u, shut) {
    const W = WHO[i], wide = mood === 'shock' || mood === 'oh', tired = mood === 'bored' || (mood === 'pleased' && i !== 1);
    W.eyes.forEach(([x, y, r], j) => {
      const s = j === W.eyes.length - 1 ? 1 : -1;
      if (shut) { fill(g, INK, () => dot(g, x, y, r + 2.6)); fill(g, skin, () => dot(g, x, y - 1.4, r + 0.6)); fill(g, INK, () => line(g, x - r, y, x, y + r * 0.9, x + r, y, 2.8)); return; }
      if (mood === 'work') { fill(g, INK, () => { line(g, x + s * r, y - r * 0.8, x, y - r * 0.1, x - s * r * 0.9, y + 0.6, 3.4); line(g, x - s * r * 0.9, y + 0.6, x, y + r * 0.2, x + s * r, y + r * 0.86, 3); }); return; }
      const R = r * (wide ? 1.28 : mood === 'hungry' ? 1.08 : 1); fill(g, INK, () => dot(g, x, y, R + 2.7, R + 2.9));
      if (tired) {                                             // half shut
        fill(g, LIGHT, () => { g.moveTo(x - R, y + 0.6); g.lineTo(x + R, y + 0.6); g.arc(x, y + 0.6, R, 0, Math.PI); }); fill(g, INK, () => { dot(g, x + look.x * R * 0.42, y + R * 0.42, R * 0.4); });
        fill(g, skin, () => { g.moveTo(x + R, y - 1.6); g.arc(x, y - 1.6, R - 0.6, 0, Math.PI, true); }); return;
      }
      fill(g, LIGHT, () => dot(g, x, y, R, R * 1.04)); const p = mood === 'silly' ? { x: -s * 0.72, y: 0.5 - 0.35 * s + 0.2 * Math.sin(u * 5 + j) } : look, q = R * (wide ? 0.2 : mood === 'hungry' ? 0.42 : 0.4); fill(g, INK, () => dot(g, x + p.x * R * 0.52, y + p.y * R * 0.52, q));
    });
    /* brows: the eyes of somebody who wants something are cut off by them */
    const a = W.eyes[0], b = W.eyes[W.eyes.length - 1], one = a === b; if (mood === 'hungry' || (mood === 'bored' && W.brow > 0)) { const d = mood === 'hungry' ? 1 : 0.4, k = i === 1 ? 0.55 : 1; fill(g, INK, () => { line(g, a[0] - a[2] * 1.5, a[1] - a[2] * (1.1 + 0.5 * d), a[0], a[1] - a[2] * 0.95, a[0] + a[2] * 1.3, a[1] - a[2] * (0.62 - 0.32 * d) * k, 5.4); if (!one) line(g, b[0] + b[2] * 1.5, b[1] - b[2] * (1.1 + 0.5 * d), b[0], b[1] - b[2] * 0.95, b[0] - b[2] * 1.3, b[1] - b[2] * (0.62 - 0.32 * d) * k, 5.4); }); }
    else if (wide || mood === 'silly') fill(g, INK, () => { const y = wide ? 2 : 1.6; line(g, a[0] - a[2], a[1] - a[2] * y, a[0], a[1] - a[2] * (y + 0.5), a[0] + a[2] * 0.7, a[1] - a[2] * (y - 0.1), 2.6); if (!one) line(g, b[0] - b[2] * 0.7, b[1] - b[2] * (y - 0.1), b[0], b[1] - b[2] * (y + 0.5), b[0] + b[2], b[1] - b[2] * y, 2.6); });
    if (i === 2 && !wide && mood !== 'work') fill(g, INK, () => { for (const [x, y, r] of W.eyes) line(g, x - r * 0.9, y + r * 1.42, x, y + r * 1.86, x + r * 0.9, y + r * 1.42, 1.7); });      // bags
    mouth(g, i, mood, gape, u);
  }
  function mouth(g, i, mood, gape, u) {
    const kind = WHO[i].bite;
    if (mood === 'hungry' || (mood === 'shock' && gape > 0)) {
      /* the whole end comes open */
      const o = 6 + 17 * gape, top = -27 - 2 * gape, low = Math.min(-2, top + o + 6), w = 23; const shape = (e) => { g.moveTo(-w - e, top + 3); g.quadraticCurveTo(0, top - 7 - e, w + e, top + 1); g.quadraticCurveTo(w + 3 + e, low - 2, 4, low + e); g.quadraticCurveTo(-w - 3 - e, low + e, -w - e, top + 3); g.closePath(); };
      fill(g, INK, () => shape(2.2)); g.save(); g.beginPath(); shape(0); g.clip(); if (gape > 0.4) fill(g, RED, () => dot(g, 3, low - 1, 13, 7 * gape));
      const teeth = kind === 'buck' ? [[-9, 10, 9], [1, 10, 8.4]] : kind === 'fang' ? [[-21, 9, 8], [-12, 9, 6], [-3, 9, 9], [6, 9, 6], [15, 9, 8]] : [[-22, 7, 6], [-15, 7, 7], [-8, 7, 6], [-1, 7, 7], [6, 7, 6], [13, 7, 7], [20, 7, 6]], curve = (x) => top - 5 + (x / w) * (x / w) * 7 + 1;
      fill(g, LIGHT, () => teeth.forEach(([x, tw, h]) => { const y = curve(x + tw / 2) - 3; if (kind === 'buck') { g.moveTo(x, y); g.lineTo(x + tw - 1, y); g.lineTo(x + tw - 1.6, y + h + 3); g.lineTo(x + 0.6, y + h + 3); } else { g.moveTo(x, y); g.lineTo(x + tw, y); g.lineTo(x + tw * 0.5, y + h + 4); } g.closePath(); }));
      if (kind !== 'buck' && gape > 0.5) fill(g, LIGHT, () => { for (let k = 0; k < 4; k++) { const x = -15 + k * 8.6; g.moveTo(x, low + 2); g.lineTo(x + 8, low + 2); g.lineTo(x + 4, low - 6.4 + (k % 2) * 2); g.closePath(); } });
      g.restore(); return;
    }
    if (mood === 'work') {                                     // teeth together
      fill(g, INK, () => { g.moveTo(-21, -24); g.quadraticCurveTo(0, -30, 21, -24.6); g.quadraticCurveTo(25, -14, 19, -7); g.quadraticCurveTo(0, -3, -19, -7); g.quadraticCurveTo(-25, -14, -21, -24); }); fill(g, LIGHT, () => { for (const y of [-21.4, -13]) for (let k = 0; k < 5; k++) { const x = -18 + k * 7.4; g.rect(x, y - (k === 2 ? 1 : 0), 5.8, 6.4); } }); return;
    }
    if (mood === 'silly') { fill(g, INK, () => line(g, -20, -23, -2, -9 + Math.sin(u * 4) * 1.4, 20, -25, 3)); fill(g, INK, () => dot(g, 7, -10.6, 8.6, 9.6)); fill(g, RED, () => dot(g, 7, -11, 6, 7.2)); fill(g, INK, () => line(g, 7, -17, 7.6, -12, 7, -7, 1.2)); return; }
    if (mood === 'shock') { fill(g, INK, () => dot(g, 0, -16, 9.6, 12)); fill(g, RED, () => dot(g, 0, -9.6, 5.4, 3.6)); return; }
    if (mood === 'oh') { fill(g, INK, () => { line(g, -13, -15, -6, -23, 0, -16, 2.7); line(g, 0, -16, 6, -10, 13, -18, 2.7); }); return; }
    if (mood === 'pleased') { fill(g, INK, () => line(g, -21, -26, 0, -3, 21, -27, 8)); fill(g, LIGHT, () => line(g, -14, -21.6, 0, -9, 14, -22, 3.2)); return; }
    if (i === 1) { fill(g, INK, () => dot(g, 5, -17, 6, 6.6)); fill(g, DEEP, () => dot(g, 5, -17, 2.6, 3)); return; }      // bored, and whistling
    fill(g, INK, () => (i ? line(g, -15, -17, 0, -20, 16, -15, 2.8) : line(g, -16, -13, 0, -24, 16, -14, 3))); fill(g, LIGHT, () => { if (i) return; g.moveTo(6, -19); g.lineTo(13, -17); g.lineTo(11, -26); g.closePath(); });
  }
  /* small as they are when they only stand there, the face is what counts: it is drawn bigger */
  function features(g, i, mood, o) { const k = o.big || 1; if (k !== 1) { g.save(); g.translate(0, -20); g.scale(k, k); g.translate(0, 20); } face(g, i, mood, o.look || { x: 0, y: 0.6 }, o.gape === undefined ? 0.7 : o.gape, o.u || 0, o.lid); if (k !== 1) g.restore(); }
  /* two feet, and two arms when there is something to say. In ink, with a rim of light, or nobody would see them on a loaded line */
  function limbs(g, o) {
    const L = 8 * (o.legs || 0), A = o.arm || 0; if (L < 0.5 && A < 0.05) return; g.beginPath(); g.lineCap = g.lineJoin = 'round';
    if (L >= 0.5) for (const s of [0, 1]) { const x = s ? 15 : -12, y = L - 2 - (o.step ? 7 * Math.max(0, Math.sin(o.step + s * Math.PI)) : 0); g.moveTo(x, -8); g.lineTo(x, y); g.lineTo(x + 6 * (o.toe || -1), y); }
    if (A >= 0.05) for (const s of [-1, 1]) { const x = s < 0 ? -30 : 42; g.moveTo(x, -34); g.quadraticCurveTo(x + s * 17 * A, -30, x + s * 21 * A, -34 - 19 * A); }
    g.strokeStyle = LIGHT; g.lineWidth = 11; g.stroke(); g.strokeStyle = INK; g.lineWidth = 5.4; g.stroke();
  }
  /* o: {look, gape, dirt: 0..3 how blue the end is that rubs, u, legs: 0..1, arm: 0..1 thrown up, step: where its feet are, toe: -1 1 which way they point, lid: its eyes are shut, big: the face, spoon: true or
     false whoever sits there} */
  function paint(g, i, mood, o = {}) {
    limbs(g, o); if (o.legs) g.translate(0, -8 * o.legs); if (o.spoon === undefined ? lunch() : o.spoon) { spoon(g, i, mood, o); return; } const A = art()[i % 3]; ART.rim.fill(g, LIGHT); A.side.draw(g, INK); A.lit.fill(g, DEEP); A.body.draw(g, PINK, INK);
    A.body.within(g, () => { A.rims.forEach((s) => s.fill(g, PALE)); A.shine.fill(g, LIGHT); const d = o.dirt || 0; for (let k = 0; k < Math.min(3, d); k++) ART.dirt[k].fill(g, k === 1 ? BLUE_D : BLUE); if (!d) A.glint.fill(g, PALE); }); A.teeth.forEach((s) => s.fill(g, INK));
    features(g, i, mood, o);
  }

  // ================================================================ where they are
  /* seconds. IN: one after the other they come up from behind the line their square stands on, a small hop, and there they are. JOB: HOLD. They have leaned in already. Now and then somebody starts too
     early, then one of them means it, jumps, and gets big, and the others shrug and walk off. OUT: down behind the line again. TALL: one of them, feet and all, in the units it is drawn in */
  const IN = { wait: 0.05, lag: 0.14, hop: 0.27, land: 0.12 }, JOB = { hush: 0.14, early: 0.24, jump: 0.2, rub: 0.3, look: 0.4, shrug: 0.46, walk: 0.5 }, OUT = 0.17, SIZE = 0.0078, TALL = 97;
  const B = () => BT.Board, st = () => B().state, sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx && B().sound) BT.Audio.sfx(id, o); }, tell = (what) => { if (Eraser.tell) Eraser.tell(what); }, key = (r, c) => (r + 1) * 20 + c + 1;
  const hash = (...a) => { let h = 7; for (const n of a) h = Math.imul(h ^ (n | 0), 2654435761) ^ (h >>> 13); return ((h ^ (h >>> 11)) >>> 0) / 4294967296; };
  /* E: the erasers. job: the one that is being done. smears, holes, bits: what it leaves on the page. blue: how often each of them has been in the ink */
  let E = [], job = null, smears = [], holes = [], bits = [], todo = [], blue = [0, 0, 0, 0, 0], count = 0, born = -9, armed = false, wet = false, risk = null, keen = 0;
  const later = (t, fn) => { todo.push({ t, fn }); }, due = (t) => { while (todo.length) { let n = -1; todo.forEach((d, i) => { if (d.t <= t && (n < 0 || d.t < todo[n].t)) n = i; }); if (n < 0) return; todo.splice(n, 1)[0].fn(); } };
  const waiting = (e) => e.mode === 'hover' || e.mode === 'in', alive = (e) => waiting(e) || e.mode === 'watch';
  const go = (e, mode, t, o) => { e.from = Object.assign({}, e.p); e.mode = mode; e.t0 = t; if (o) Object.assign(e, o); };
  /* one more layer and there is an X on it again: as smooth as ice */
  function slick(r, c) { const S = st(), R = BT.Rules, day = B().run || (BT.Game && BT.Game.run), every = day && R && R.bleedEvery ? R.bleedEvery(day) : 3, k = key(r, c), n = S.wash[k] !== undefined ? S.wash[k] : S.stain[k] || 0; return n % every === every - 1; }
  const nudge = (x, y, f) => { const k = st().kick; if (Stage.calm) f *= 0.3; k.vy += 46 * f; k.vr += x * 0.0016 * f; k.vx += x * 0.05 * f; };
  const word = (r, c, list, o = {}) => { const q = B().cell(r, c); if (BT.Fx) BT.Fx.word(q.x, q.y + q.size * (o.under ? 0.52 : -0.5), list[Math.floor(hash(count, r, c, 3) * list.length)], Object.assign({ size: 30, color: SHEET }, o)); };
  /* How tall one of them stands, as a share of its square: a third of it, a little more where the squares are small. BT.Loaded asks for this too, because the number keeps above their heads */
  const share = (z = st().geo.cell) => clamp(0.215 + 13.5 / (z * Stage.view.p), 0.33, 0.42), small = (z) => share(z) / (SIZE * TALL) * (lunch() ? 0.86 : 1);

  /* An eraser on its square: x, y is the spot on the paper under its feet, h how high above it they are (below 0 it is behind the line, and cut off by it: cut), k how big, piv 0..1 what it turns around: its
     feet, or its middle. legs, arm, step, lid: what else there is to move.
     They stand on the lower right corner, feet on the line. Nobody writes in the corners, so whatever is in that square can still be read, and the number of the line is kept out of there by whoever draws it */
  function home(e, p) {
    const S = st(), q = B().cell(e.r, e.c), z = S.geo.cell; p.x = q.x + z * (e.ring ? 0.46 : 0.42); p.y = q.y + z * 0.5; p.h = 0; p.k = small(z); p.rot = -0.04; p.sx = p.sy = p.legs = 1; p.piv = p.arm = p.step = p.lid = 0; p.toe = -1; p.hide = p.cut = false; p.mood = e.slick ? 'silly' : e.on ? 'hungry' : 'bored'; p.gape = e.on ? 0.62 : 0; p.lx = -0.8; p.ly = e.on ? -0.3 : 0.2;
  }
  const watch = (p, x, y) => { const dx = x - p.x, dy = y - (p.y - p.h - 0.2 * st().geo.cell), l = Math.hypot(dx, dy) || 1; p.lx = dx / l; p.ly = dy / l; };
  /* HOLD is under the thumb, or it has been said and they are writing: all of them on tiptoe, over the edge of the square, and even the bored ones wake up */
  function lean(e, p, a, t) { if (a < 0.01) return; p.k *= 1 + 0.16 * a; p.rot -= 0.27 * a; p.sy *= 1 + 0.12 * a; p.sx *= 1 - 0.05 * a; p.lx = -0.7; p.ly = -0.5; if (a > 0.3 && !e.slick) { p.mood = 'hungry'; p.gape = lerp(p.gape, 1, a); } if (!Stage.calm) p.rot += 0.012 * a * Math.sin(t * 31 + e.i * 2); }
  /* They stand still. Only when the line has had its turn (BT.Loaded.bar) one of them may do something: it blinks, it looks at your thumb, or it flicks a crumb at another one, who takes it badly */
  let flick = null;
  function idle(e, t, p, z) {
    const b = BT.Loaded && BT.Loaded.bar; if (!b || !b.them || Stage.calm) return; const all = E.filter((x) => x.mode === 'hover'), who = all[Math.floor(hash(b.n, 5, count) * all.length)], k = (b.n >> 1) % 4, v = b.s; if (!who) return;
    if (k === 1) { if (e === who && v < 1) watch(p, 40, st().geo.H / 2 + 90); return; }
    const other = all.filter((x) => x !== who)[Math.floor(hash(b.n, 7, count) * (all.length - 1))]; if (k !== 3 || !other) { if (e === who && ((v > 0.1 && v < 0.2) || (v > 0.32 && v < 0.42))) p.lid = 1; return; }
    if (e === who) { const a = v < 0.2 ? Math.sin(v / 0.2 * Math.PI) : 0; p.arm = v < 0.34 ? 0.8 : 0; p.rot += 0.13 * a; if (v < 0.6) watch(p, other.p.x, other.p.y); else if (v < 1.25) { p.lx = 0.8; p.ly = -0.6; if (!e.slick) { p.mood = 'bored'; p.gape = 0; } } if (v > 0.14 && v < 0.46) flick = { a: e.p, b: other.p, u: (v - 0.14) / 0.32, i: e.i }; }
    if (e === other && v > 0.46 && v < 1.25) { const u = v - 0.46; p.rot += 0.2 * Math.exp(-u * 8) * Math.cos(u * 34); p.lid = u < 0.13 ? 1 : 0; watch(p, who.p.x, who.p.y); if (!e.slick) { p.mood = 'hungry'; p.gape = 0.3; } }
  }
  /* -> false: it is gone */
  function pose(e, t, dt) {
    const z = st().geo.cell, p = e.p, A = e.from, v = t - e.t0, H = share(z) * z * 1.12; e.up += ((e.duck ? 1 : 0) - e.up) * (1 - Math.exp(-dt * 24));
    switch (e.mode) {
      case 'in': {
        home(e, p); const u = v / IN.hop, l = (v - IN.hop) / IN.land; if (u < 0) { p.hide = true; return true; }
        if (u < 1) { const a = u < 0.55 ? outCubic(u / 0.55) : 1 - inCubic((u - 0.55) / 0.45); p.h = u < 0.55 ? lerp(-H, z * 0.12, a) : z * 0.12 * a; p.cut = u < 0.4; p.sy = u < 0.55 ? 1.16 : 1.05; p.sx = 0.92; p.gape = e.on ? 1 : 0; return true; }
        if (!e.here) { e.here = true; sfx('eraser_touch', { step: e.no, vol: 0.55, pan: clamp(p.x / 260, -0.8, 0.8) }); nudge(p.x, p.y, 0.3); }
        if (l >= 1) { e.mode = 'hover'; return true; } p.sy = 1 - 0.24 * (1 - l) * (1 - l); p.sx = 1 + 0.18 * (1 - l) * (1 - l); return true;
      }
      case 'hover': home(e, p); if (e.up < 0.05) { const P = st().preview, F = (BT.Loaded && BT.Loaded.touch) || (P ? B().cell(P.r, P.c) : null); idle(e, t, p, z); if (F) watch(p, F.x, F.y); lean(e, p, keen, t); } break;
      case 'watch': act(e, t, p, z); return true;
      case 'look': look(e, t, p, z, v, A); return true;
      /* not me, then */
      case 'shrug': {
        home(e, p); const w = v - e.lag, a = clamp(w / 0.1) * clamp((JOB.shrug - w) / 0.09), d = e.way; if (w < 0) { lean(e, p, 1, t); return true; } if (w > JOB.shrug) { go(e, 'walk', t); return true; }
        p.arm = a; p.k *= 1.16 + 0.16 * a; p.sy = 1 + 0.08 * a; p.rot = -d * 0.13 * a; p.mood = e.i === 1 ? 'oh' : 'bored'; p.gape = 0; if (e.boss) watch(p, e.boss.p.x, e.boss.p.y); if (e.i !== 1 && w > 0.16) { p.lx = 0; p.ly = -1; } return true;
      }
      case 'walk': {
        const u = v / JOB.walk, d = e.way, s = v * 25, w = clamp((u - 0.72) / 0.28); if (u >= 1) return false; home(e, p); p.k *= 1.16; p.x += d * z * 0.62 * Math.min(u, 0.8); p.toe = d; p.lx = d; p.ly = 0.15; p.mood = 'bored'; p.gape = 0; p.step = w ? 0 : s; p.rot = w ? 0 : 0.15 * Math.sin(s); p.h = w ? z * 0.1 * Math.sin(Math.PI * Math.min(1, w * 1.6)) - H * inCubic(w) : z * 0.03 * Math.abs(Math.sin(s)); p.cut = w > 0.4; return true;
      }
      /* down behind the line. In a hurry when the pen has gone off */
      case 'out': {
        const u = (v - e.lag) / OUT, m = clamp(u / 0.5), w = clamp((u - 0.35) / 0.65), k = A.k; if (u >= 1) return false; if (u < 0) return true; home(e, p); p.x = lerp(A.x, p.x, m); p.y = lerp(A.y, p.y, m); p.rot = lerp(A.rot, 0, m); p.k = lerp(k, p.k, m); p.h = lerp(A.h, 0, m) + z * 0.1 * Math.sin(Math.PI * m) - H * inCubic(w); p.cut = w > 0.2; p.sy = 1 + 0.12 * w; p.sx = 1 - 0.08 * w;
        p.legs = m; p.mood = e.scared ? 'shock' : 'oh'; p.gape = e.scared ? 0.8 : 0; p.lx = 0; p.ly = e.scared ? -0.8 : 0.9; return true;
      }
      case 'fly': return fly(e, t, p, z);
      case 'lie': p.y = A.y; p.h = 0; p.piv = 1; p.rot = e.way * 1.35; p.sx = p.sy = 1; p.mood = 'shock'; p.gape = 0; return v < 0.6;                              // reduced motion: there they lie, and then they do not
    }
    /* the pen is on the glass: heads down, and eyes on it */
    if (e.up > 0.01) { const T = BT.Strike && BT.Strike.tip, P = st().preview, F = T ? Stage.screenToPage(T.x, T.y) : P ? B().cell(P.r, P.c) : null; p.sy *= 1 - 0.46 * e.up; p.sx *= 1 + 0.13 * e.up; p.legs = 1 - e.up; if (F) watch(p, F.x, F.y); if (e.up > 0.4) { p.mood = 'oh'; p.gape = 0; } }
    return true;
  }

  // ================================================================ rubber
  /* Loose, and it bounces. In small steps of its own, so that a slow phone and a fast one see the same thing */
  function toss(e, t, o) { go(e, 'fly', t); const p = e.p; Object.assign(e, { v: Object.assign({ x: 0, y: 0, h: 0, r: 0, keep: 0.74, first: 0 }, o), s: t, sq: 0, hits: 0 }); p.x -= Math.sin(p.rot) * -42 * SIZE * st().geo.cell * p.k; p.h += 42 * SIZE * st().geo.cell * p.k * (Math.cos(p.rot) - 1); p.piv = 1; p.cut = p.hide = false; p.legs = 1; p.lid = p.arm = 0; }
  function fly(e, t, p, z) {
    const V = e.v, H = st().geo.H, D = 1 / 120; let n = 0;
    while (e.s < t && n++ < 400) {
      e.s += D; if (e.s < e.t0 + (V.lag || 0)) continue; V.h -= 27 * z * D; p.x += V.x * D; p.y += V.y * D; p.h += V.h * D; p.rot += V.r * D; e.sq *= Math.exp(-D * 17);
      if (p.h <= 0 && V.h < 0 && Math.abs(p.x) < 200 + z * 0.1 && p.y < H / 2 + z * 0.12) { p.h = 0; const f = e.hits++ ? -V.h * V.keep : V.first || -V.h * V.keep; if (f < z * 0.9) { V.h = 0; } else { V.h = f; e.sq = clamp(f / (5 * z)); V.r = -V.r * 0.6 + (hash(e.i, e.hits) - 0.5) * 9; if (BT.Fx) BT.Fx.dust(p.x, p.y, 2); nudge(p.x, p.y, 0.4 * e.sq); } }
    }
    p.sx = 1 + 0.34 * e.sq; p.sy = 1 - 0.36 * e.sq; p.mood = 'shock'; p.gape = 0; p.step = t * 30; p.lx = Math.cos(t * 9) * 0.6; p.ly = Math.sin(t * 9) * 0.6; return p.h > -3.4 * z && Math.abs(p.x) < 420 && t - e.t0 < 2;
  }
  /* You have taken the square they had set their heart on: all of it goes, screaming a little, and it bounces off the page towards you */
  function rattled(t) {
    const S = st(), z = S.geo.cell; let n = 0; todo = todo.filter((d) => !d.up); E.filter(alive).forEach((e) => {
      const i = n++; e.way = e.p.x < 0 ? -1 : 1; if (Stage.calm) { go(e, 'lie', t); return; } if (e.p.hide || e.p.cut) { E = E.filter((q) => q !== e); return; }
      e.cry = ['eek', 'iiih', 'aaah', 'eep', 'oh no'][e.i]; toss(e, t, { lag: i * 0.05, x: (e.p.x / 200 * 2.6 + (hash(e.i, count, 1) - 0.5) * 2) * z, y: (S.rows * 0.75 + 1.6 * hash(e.i, count, 2)) * z, h: 3 * z, r: e.way * (4 + 5 * hash(e.i, count, 4)), first: (4.3 + hash(e.i, 6)) * z });
    });
    count++; if (!n) return 0; sfx('eraser_drop'); tell('drop'); return 0.1;
  }
  function flee(t = B().now) { const list = E.filter(waiting); if (!list.length) return; armed = false; risk = null; todo = todo.filter((d) => !d.up); if (Stage.calm) { E = E.filter((e) => !list.includes(e)); return; } list.forEach((e, i) => { if (e.p.hide) E = E.filter((q) => q !== e); else go(e, 'out', t, { lag: i * 0.02, scared: true }); }); sfx('whoosh', { vol: 0.35, pitch: 7 }); tell('gone'); }

  // ================================================================ somebody goes to work
  /* Now and then somebody starts too early: one of the others, or the right one, who thinks better of it once. So a twitch says nothing */
  function eager(me, rest, a, b) { const n = hash(a, b, 3); return n < 0.5 ? null : n < 0.85 && rest.length ? rest[Math.floor(hash(a, b, 1) * rest.length)] : me; }
  function theatre(e, t) {
    const S = st(), calm = Stage.calm, q = B().cell(e.r, e.c), at = (x) => x.r === e.r && x.c === e.c && alive(x); if (!E.some(at)) seat(E.filter(alive).map((x) => ({ r: x.r, c: x.c, on: x.on })).concat({ r: e.r, c: e.c, on: e.on }), t, true); const me = E.find(at); if (!me) return 0;
    E.filter(alive).forEach((x) => { if (x.p.hide || x.mode === 'in') home(x, x.p); go(x, 'watch', t); }); count++; armed = false; risk = null; todo = todo.filter((d) => !d.up);
    const others = E.filter((x) => x !== me && x.mode === 'watch'), first = calm ? null : eager(me, others, count, (S.turn || 0) * 31 + e.r * 5 + e.c), start = t + (calm ? 0 : JOB.hush + (first ? JOB.early : 0)), down = calm ? 0.02 : JOB.jump, long = e.saved ? JOB.rub * 0.6 : JOB.rub;
    job = { e, me, first, start, down, long, end: start + down + long, q, m: S.on.get(key(e.r, e.c)) || null }; const J = job, twitch = (step) => { sfx('eraser_touch', { step, pan: clamp(q.x / 260, -0.8, 0.8) }); tell('touch'); };
    if (first) later(start - JOB.early * 0.8, () => twitch(0)); if (!calm) later(start, () => { twitch(1); others.forEach((x, i) => go(x, 'shrug', B().now, { lag: 0.05 + 0.07 * i, boss: me, way: x.p.x > 200 - z4() ? -1 : x.p.x < z4() - 200 ? 1 : x.p.x < me.p.x ? -1 : 1 })); });
    later(start + down, () => contact(J)); if (!calm) for (let i = 1; i < 5; i++) later(start + down + long * i / 5, () => stroke(J, i)); later(J.end, () => finish(J)); return J.end - t + 0.02;
  }
  const z4 = () => st().geo.cell * 0.55, lines = (r, c) => (BT.Loaded ? BT.Loaded.lines.filter((l) => l.cells.some((k) => k.r === r && k.c === c)) : []);
  const wobble = (m, f, dur) => { const t0 = B().now; m.anims.push({ t0, dur, fn(P, u) { const s = f * Math.sin(u * Math.PI * 3) * (1 - u); P.sx *= 1 + s; P.sy *= 1 - s; } }); };
  function contact(J) {
    const { e, q, m, me } = J, t = B().now, on = e.hit === 'X' || e.hit === 'O'; sfx('eraser_rub', { step: on ? 1 : 0, pan: clamp(q.x / 260, -0.8, 0.8) }); nudge(q.x, q.y, 2.2); lines(e.r, e.c).forEach((l) => BT.Loaded.wince(l)); tell('rub'); shave(J, 0);
    if (e.saved && m) wobble(m, 0.22, 0.3); else if (on && m) { const S = st(), w = m.who === 'X' && BT.Loaded ? BT.Loaded.sway(m.r, m.c, t) : null, n = S.stain[key(m.r, m.c)] || 0; if (m.who === 'X') blue[me.i]++;
      smears.push({ r: m.r, c: m.c, x: q.x + (w ? w.x : 0), y: q.y + (w ? w.y : 0), z: q.size, red: m.who === 'O', img: B().Mark.sprite(m, w ? 2 : n < 3 ? 0 : n < 6 ? 1 : 2, S.pal), box: B().Mark.BOX, t0: t, dur: Stage.calm ? 0.06 : J.long, sink: 0, a: 0.07, d: drag(m.who === 'O', m.id * 7 + 3) }); m.anims.push({ t0: t, dur: 99, fn: (P) => { P.hide = true; } }); }
  }
  function stroke(J, i) { const k = st().kick, d = i % 2 ? 1 : -1; k.vx += d * 150; k.vy += 30; k.vr += d * 0.12; shave(J, i); if (J.m && BT.Fx && !J.e.saved && i > 1) BT.Fx.flecks(J.q.x, J.q.y, { n: 2, color: J.e.hit === 'O' ? RED : BLUE }); }
  function finish(J) {
    const { e, me } = J, t = B().now, z = st().geo.cell; if (job !== J) return; job = null; E = E.filter((x) => x === me || x.mode !== 'watch'); go(me, 'look', t); me.res = e.saved ? 'held' : !e.hit ? 'air' : e.hit === 'O' ? 'own' : e.shiny ? 'back' : 'hit';
    if (e.saved) { toss(me, t, { x: 2.6 * z, y: -0.6 * z, h: 7 * z, r: 13 }); sfx('eraser_silly', { step: 0 }); if (!e.said) word(e.r, e.c, ['IT STAYS!', 'STILL MINE!', 'SAFE!'], { color: BLUE_L }); }
    else if (!e.hit) { holes.push({ x: J.q.x, y: J.q.y, z: J.q.size, t0: t }); later(t + 0.16, () => word(e.r, e.c, ['MISSED!', 'JUST PAPER', 'MISSED ME!'], { under: true, size: 27, color: BLUE_L })); }
    else if (e.hit === 'O') later(t + 0.16, () => word(e.r, e.c, ['THEIR OWN!', 'THANK YOU!', 'HOW KIND!'], { under: true, size: 27, color: BLUE_L }));
    else if (!e.shiny) lines(e.r, e.c).forEach((l) => BT.Loaded.fire(l));                      // the string has lost an end. What is still long enough is tied again by the rules
    tell(me.res === 'back' ? 'hit' : me.res); if (me.res === 'back') later(t + 0.14, () => tell('look')); later(t + (Stage.calm ? 0.24 : JOB.look), () => { if (me.mode !== 'look') return; if (Stage.calm) E = E.filter((x) => x !== me); else go(me, 'out', B().now, { lag: 0, scared: false }); });
  }
  /* all of them hold their breath. Then one jumps into the middle of the square and is as big as his appetite */
  function act(e, t, p, z) {
    const J = job, q = B().cell(e.r, e.c); home(e, p); lean(e, p, 1, t); if (!J) return;
    if (t < J.start) { const v = J.first === e ? 1 - (J.start - t) / JOB.early : -1; if (v > 0) { const a = Math.sin(Math.PI * clamp(v * 1.25)); p.h = z * 0.2 * a; p.k *= 1 + 0.22 * a; if (v > 0.55 && !e.slick) { p.mood = 'oh'; p.gape = 0; p.ly = 0.9; } } else if (J.first && t > J.start - JOB.early) { watch(p, J.first.p.x, J.first.p.y); } return; }
    if (e !== J.me) return; const v = t - J.start, k0 = p.k, x0 = p.x, y0 = p.y;
    if (v < J.down) { const u = v / J.down, d = smooth(0, 1, u); p.x = lerp(x0, q.x + z * 0.24, d); p.y = lerp(y0, q.y + z * 0.12, d * d); p.h = z * 0.62 * Math.sin(Math.PI * u) * (1 - 0.25 * u); p.k = lerp(k0, 1.04, outCubic(u * 1.5)); p.rot = lerp(p.rot, 0.1, d); p.sy = u < 0.8 ? 1.12 : 1.2; p.sx = 0.94; p.legs = 1 - clamp(u * 1.6); p.mood = u < 0.45 ? 'pleased' : 'hungry'; p.gape = 1; p.lx = -0.2; p.ly = 0.95; return; }
    const u = clamp((v - J.down) / J.long), w = Math.sin(u * 2.5 * TAU - Math.PI / 2), s = Math.cos(u * 2.5 * TAU - Math.PI / 2); p.x = q.x - z * 0.27 * w; p.y = q.y + z * lerp(0.12, 0.38, u); p.h = 0; p.k = 1.04; p.legs = 0; p.rot = 0.34 * s - 0.16; p.sx = 1.08 + 0.05 * Math.abs(s); p.sy = 0.9; p.mood = 'work'; p.gape = 1;
  }
  /* what has it done? It lifts itself off and bends over the square */
  function look(e, t, p, z, v, A) {
    const q = B().cell(e.r, e.c), u = outBack(clamp(v / 0.13)); home(e, p); p.x = lerp(A.x, q.x + z * 0.4, u); p.y = lerp(A.y, q.y + z * 0.16, u); p.h = z * 0.3 * u; p.rot = lerp(A.rot, -0.42, u); p.k = lerp(1.04, 0.86, u); p.legs = clamp(u); p.lx = -0.5; p.ly = 0.95; p.mood = e.res === 'hit' || e.res === 'back' ? 'pleased' : e.res === 'own' && v > 0.1 ? 'shock' : 'oh'; p.gape = 0;
  }
  /* an X comes up under it */
  function back(r, c) { const e = E.find((x) => (x.mode === 'look' || x.mode === 'out') && x.res === 'back' && x.r === r && x.c === c); if (!e) return false; const z = st().geo.cell; if (!Stage.calm) toss(e, B().now, { x: 3 * z, y: -0.9 * z, h: 8.6 * z, r: 15 }); else E = E.filter((x) => x !== e); e.res = null; sfx('eraser_silly', { step: 1 }); tell('back'); word(r, c, ['STILL HERE!', 'IT TICKLED', 'BACK ALREADY'], { color: BLUE_L }); return true; }

  // ================================================================ what is left on the paper
  /* It cannot be rubbed out, only pulled apart. The rubber takes some of the ink along on every pull: strokes that start fat where the mark is and run out into nothing, there and back
     and there, and between them the paper looks through */
  function drag(red, seed) {
    const R = rnd(seed), out = [], gone = []; for (let i = 0; i < 15; i++) { const y = -34 + i * 4.9 + R.range(-1.6, 1.6), side = R() < 0.5 ? -1 : 1, d = i % 2 ? 1 : -1, x = side * (red ? Math.sqrt(Math.max(0, 1100 - y * y)) : Math.min(33, Math.abs(y) * 0.94)); out.push({ y, x: x - d * 5, l: d * R.range(17, 45), w: R.range(2, 4.6), at: 0.12 + 0.6 * i / 15 + R.range(-0.08, 0.08), tone: i % 4 === 1 ? 2 : i % 3 ? 0 : 1, sag: R.range(-2.4, 2.4) }); }
    for (let i = 0; i < 9; i++) gone.push({ y: -30 + i * 7.6 + R.range(-2, 2), x: R.range(-9, 9), l: R.range(30, 50), w: R.range(1.3, 3), at: 0.2 + 0.55 * i / 9, sag: R.range(-2, 2) }); return { out, gone };
  }
  function smear(g, s, t) {
    const v = clamp((t - s.t0) / s.dur), out = s.sink ? clamp((t - s.sink) / 0.42) : 0, z = s.z / 100, pull = v < 1 ? Math.sin(v * 2.5 * TAU - Math.PI / 2) * 5 * v : 0, thin = 1 - 0.75 * out; if (out >= 1) return false;
    g.save(); g.translate(s.x, s.y + 3 * z * out); g.rotate(s.a); g.scale(z, z); if (out > 0.3) g.globalAlpha = 1 - (out - 0.3) / 0.7;
    /* what is left of the mark: it stays where it is, with stripes missing */
    g.save(); g.beginPath(); g.rect(-90, -90, 180, 180); for (const q of s.d.gone) { const k = outCubic((v - q.at) / 0.3) * (1 + 0.9 * out), l = q.l * k; if (k <= 0) continue; const w = q.w * k; g.moveTo(q.x - l, q.y); g.quadraticCurveTo(q.x, q.y + w + q.sag, q.x + l, q.y - 1); g.quadraticCurveTo(q.x, q.y - w + q.sag, q.x - l, q.y); g.closePath(); } g.clip('evenodd'); g.translate(pull * 0.5, 0); g.scale(1 + 0.05 * v, 1); g.drawImage(s.img, -s.box / 2, -s.box / 2, s.box, s.box); g.restore();
    for (let tone = 0; tone < 3; tone++) fill(g, (s.red ? [RED, RED_D, '#ff5a41'] : [BLUE, BLUE_D, '#4058ea'])[tone], () => { for (const q of s.d.out) { if (q.tone !== tone) continue; const k = outCubic((v - q.at) / 0.35); if (k <= 0) continue; const x0 = q.x + pull, x1 = x0 + q.l * k * (1 - 0.35 * out), w = q.w * (0.5 + 0.5 * k) * thin, m = lerp(x0, x1, 0.45); g.moveTo(x0, q.y - w * 0.7); g.quadraticCurveTo(m, q.y - w + q.sag, x1, q.y + q.sag * 0.6); g.quadraticCurveTo(m, q.y + w + q.sag, x0, q.y + w * 0.7); g.quadraticCurveTo(x0 - Math.sign(q.l) * w * 1.4, q.y, x0, q.y - w * 0.7); g.closePath(); } });
    g.restore(); return true;
  }
  function sink(r, c) { due(B().now); const s = smears.find((q) => q.r === r && q.c === c && !q.sink); if (!s) return false; s.sink = B().now + (Stage.calm ? 0.1 : 0.17); s.t0 = Math.min(s.t0, B().now - s.dur); return true; }
  /* nothing was there, and now there is a little less */
  function worn(g, h, t) {
    const v = t - h.t0, u = v < 0.12 ? outBack(v / 0.12) : 1 - inCubic((v - 1.15) / 0.2); if (v > 1.35) return false; const z = h.z * 0.17 * u, ring = (r0, j, s) => { g.beginPath(); for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU, r = r0 * (1 + (i % 2 ? 0.2 : -0.06) * j + 0.16 * noise1(i % 22 * 0.9, s)); g.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 0.9); } g.closePath(); };
    g.save(); g.translate(h.x, h.y + h.z * 0.14); g.rotate(-0.12); g.fillStyle = '#e4d9c1'; ring(h.z * 0.36 * Math.min(1, u), 0.7, 4); g.fill(); g.fillStyle = LIGHT; ring(z * 1.5, 1.5, 8); g.fill(); g.fillStyle = INK; ring(z, 0.8, 2); g.fill(); g.restore(); return true;
  }
  /* what comes off the rubber: small rolls. They are gone before anybody has to read what is under them */
  function shave(J, i) {
    const z = st().geo.cell, x = J.me.p.x, y = J.q.y + z * lerp(0.12, 0.38, i / 5), d = i % 2 ? 1 : -1, calm = Stage.calm; for (let n = 0; n < (calm ? 5 : 2); n++) { const a = Math.random(), b = Math.random(); if (bits.length > 40) return; bits.push({ x: calm ? J.q.x + (a - 0.5) * z * 0.9 : x + d * z * 0.2, y: calm ? J.q.y + (b - 0.1) * z * 0.5 : y, h: 0, vx: calm ? 0 : (d * (1.6 + 2.4 * a) + (b - 0.5)) * z, vy: calm ? 0 : (b - 0.35) * 2.6 * z, vh: calm ? 0 : (1.6 + 2.6 * Math.random()) * z, rot: a * TAU, vr: (b - 0.5) * 26, l: z * (0.05 + 0.055 * Math.random()), bend: (Math.random() - 0.5) * 1.6, ink: J.m && !J.e.saved && a > 0.55 ? (J.e.hit === 'O' ? RED : BLUE) : lunch() ? GRAVY : PINK, t0: B().now, life: 0.55 + 0.45 * b }); }
  }
  function crumbs(g, t, dt) {
    const z = st().geo.cell; bits = bits.filter((b) => t - b.t0 < b.life); if (!bits.length) return; for (const b of bits) if (b.h > 0 || b.vh > 0) { b.vh -= 24 * z * dt; b.h += b.vh * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; if (b.h <= 0) { b.h = 0; b.vh = b.vh < -2.4 * z ? -b.vh * 0.35 : 0; if (!b.vh) b.vx = b.vy = 0; else { b.vx *= 0.5; b.vy *= 0.5; } } }
    const path = (b) => { const u = clamp((b.life - (t - b.t0)) / 0.18), c = Math.cos(b.rot) * b.l * u, s = Math.sin(b.rot) * b.l * u, y = b.y - b.h; g.moveTo(b.x - c, y - s); g.quadraticCurveTo(b.x - s * b.bend, y + c * b.bend, b.x + c, y + s); }; g.lineCap = 'round'; const w = Math.max(3.2, z * 0.042);
    g.strokeStyle = INK; g.lineWidth = w + 2.6; g.beginPath(); bits.forEach(path); g.stroke(); for (const col of [PINK, GRAVY, BLUE, RED]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); bits.forEach((b) => { if (b.ink === col) path(b); }); g.stroke(); }
  }

  // ================================================================ one frame
  function under(g, t, dt) {
    const S = st(), z = S.geo.cell, L = BT.Loaded, pen = BT.Strike, H = BT.Hud, F = S.preview; due(t); dt = clamp(dt, 0, 0.1);
    /* too late: the pen has gone off, or whatever they were standing on is not loaded any more. Whoever plays the stroke does not have to think of them. (wet: it was already on its
       way a frame ago. The ink of the last stroke is still drying when the next line is loaded, and that is no reason to run) */
    const off = !!(pen && pen.busy), now = off && !wet; wet = off; if (L && L.lines.length) armed = true; if ((armed && ((L && !L.lines.length) || now)) || S.wad || S.grade || S.sign) flee(t);
    /* a thumb on HOLD, or the page is theirs: they lean in. The pen on the paper: it may still be pulled back, so for now they only duck */
    const want = !!(H && (H.holding || (H.state && H.state.away)) && E.some(waiting)); if (want && keen < 0.05 && !Stage.calm) { keen = 0.05; sfx('eraser_up', { step: E.length, vol: 0.5 }); todo.push({ t: t + 0.3, up: true, fn: () => { if (keen > 0.5) sfx('eraser_hover'); } }); } keen = Math.max(0, keen + ((want ? 1 : 0) - keen) * (1 - Math.exp(-dt * 17)) - (want ? 0 : 0.002));
    const down = !!(pen && L && L.lines.length && (pen.paper || pen.sure || pen.drawn || L.touch)); flick = null; E.forEach((e) => { e.duck = down || !!(F && F.r === e.r && F.c === e.c); }); E = E.filter((e) => pose(e, t, dt)); smears = smears.filter((s) => smear(g, s, t)); holes = holes.filter((h) => worn(g, h, t));
    /* one light, from the left. Whoever stands has a small dark patch at his feet, whoever is busy a big one, and the higher he is the further off it falls */
    art(); for (const e of E) {
      const p = e.p; if (p.hide || p.cut || p.h < -1 || Math.abs(p.x) > 210 || p.y > S.geo.H / 2) continue; const far = p.h / z, k = SIZE * z * p.k; g.save();
      if (p.k < 0.8) { const s = k * (1 - Math.min(0.6, far)); g.translate(p.x, p.y); g.scale(s, s); ART.spot.fill(g, INK); } else { g.translate(p.x + z * (0.03 + 0.5 * far), p.y + z * (0.035 + 0.2 * far)); body(g, p, k * lerp(1, 0.6, clamp(far * 2)), () => shadow(g)); } g.restore();
    }
    if (bits.length) crumbs(g, t, dt);
  }
  /* turned around the feet, or around its middle */
  function body(g, p, k, fn) { const c = -42 * p.piv; g.translate(0, c * k); g.rotate(p.rot); g.scale(k * p.sx, k * p.sy); g.translate(0, -c); fn(); }
  function over(g, t) {
    const S = st(), z = S.geo.cell, list = E.length > 1 ? E.slice().sort((a, b) => a.p.k - b.p.k || a.p.y - b.p.y) : E, k0 = S.kick, boil = Ink.boil;
    for (const e of list) {
      const p = e.p; if (p.hide) continue; Ink.boil = e.mode === 'hover' && keen < 0.05 ? e.i % 3 : boil; const k = SIZE * z * p.k, low = clamp(1 - Math.abs(p.h) / z * 3); g.save(); if (p.cut) { g.beginPath(); g.rect(-420, p.y - 400, 840, 401); g.clip(); }
      g.translate(p.x + k0.x * low, p.y - p.h + k0.y * low); body(g, p, k, () => paint(g, e.i, p.mood, { look: { x: p.lx * Math.cos(p.rot) + p.ly * Math.sin(p.rot), y: p.ly * Math.cos(p.rot) - p.lx * Math.sin(p.rot) }, gape: p.gape, dirt: blue[e.i], u: p.mood === 'silly' && e.mode === 'hover' ? 1 : t + e.seed, legs: p.legs, arm: p.arm, step: p.step, toe: p.toe, lid: p.lid, big: p.k < 0.8 ? 1.16 : 1 })); g.restore(); if (e.mode === 'fly' && e.cry) cry(g, e, t, z);
    }
    Ink.boil = boil;                                          // whoever stands still does so to the last line
    if (flick) { const f = flick, a = f.a, b = f.b, h = share(z) * z * 0.7, x = lerp(a.x - z * 0.12, b.x, f.u), y = lerp(a.y, b.y, f.u) - h - Math.sin(Math.PI * f.u) * z * 0.42; g.save(); g.translate(x, y); g.rotate(f.u * 9); g.scale(z / 100, z / 100); fill(g, LIGHT, () => dot(g, 0, 0, 7.6, 5.8)); fill(g, INK, () => dot(g, 0, 0, 6, 4.4)); fill(g, lunch() ? GRAVY : PINK, () => dot(g, 0, 0, 4, 2.6)); g.restore(); }
  }
  /* a very small scream */
  function cry(g, e, t, z) {
    const v = t - e.t0 - (e.v.lag || 0), p = e.p, s = Math.max(17 / Stage.view.p, z * 0.19); if (v < 0 || v > 0.7) return; g.save(); g.translate(clamp(p.x + z * 0.05, -165, 165), p.y - p.h - 60 * SIZE * z * p.k - s * 0.9); g.rotate(-0.14 * e.way); g.font = `${s}px Hand`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = SHEET; g.lineWidth = s * 0.34; g.strokeText(e.cry, 0, 0); g.fillStyle = INK; g.fillText(e.cry, 0, 0); g.restore();
  }

  // ================================================================ in and out
  /* Who is standing where somebody has to stand stays there. The others go down behind their line and come up somewhere else, one after the other: nobody flies over the page, and nobody is in two places */
  function seat(cells, t, still) {
    const S = st(), quick = still || Stage.calm, places = (S.plan && S.plan.places) || [], of = (c) => ({ r: c.r, c: c.c, on: !!c.on, slick: slick(c.r, c.c), ring: places.some((q) => q.r === c.r && q.c === c.c) }), stay = new Set(), open = [];
    cells.forEach((c) => { const e = E.find((x) => waiting(x) && x.r === c.r && x.c === c.c && !stay.has(x)); if (!e) { open.push(c); return; } stay.add(e); Object.assign(e, of(c)); if (quick) { e.mode = 'hover'; home(e, e.p); } });
    E = E.filter((e) => { if (stay.has(e) || !waiting(e)) return true; if (quick || e.p.hide) return false; go(e, 'out', t, { lag: 0, scared: false }); return true; }); if (still) E = E.filter((e) => stay.has(e));
    const used = new Set([...stay].map((e) => e.i)), turn = Math.floor(hash(count, S.seed, S.turn || 0) * 3), TIME = { look: JOB.look + OUT, shrug: JOB.shrug + JOB.walk, walk: JOB.walk, out: OUT, fly: 0.8 }, left = (i) => E.reduce((m, e) => (e.i !== i || stay.has(e) ? m : Math.max(m, e.t0 + (e.lag || 0) + (TIME[e.mode] || 0))), 0);
    const who = [0, 1, 2].map((i) => (i + turn) % 3).concat(3, 4).filter((i) => !used.has(i)).slice(0, open.length).sort((a, b) => left(a) - left(b)); let at = t + IN.wait - IN.lag;
    open.sort((a, b) => a.r - b.r || a.c - b.c).forEach((c, n) => { const i = who[n] || 0; at = Math.max(at + IN.lag, left(i)); const e = Object.assign({ i, no: n, seed: i * 3.7 + 1, mode: quick ? 'hover' : 'in', t0: quick ? t : at, from: null, up: 0, duck: false, lag: 0, res: null, here: quick, cry: '', way: 1, p: { x: 0, y: 0, h: 0, rot: 0, k: 1, sx: 1, sy: 1, piv: 0, legs: 1, arm: 0, step: 0, toe: -1, lid: 0, cut: false, hide: false, mood: 'bored', gape: 0, lx: 0, ly: 0 } }, of(c)); home(e, e.p); e.p.hide = !quick; E.push(e); });
    born = t; wet = !!(BT.Strike && BT.Strike.busy); risk = cells.length ? { cells, of: cells.length } : null; if (!quick && open.length) later(t + IN.wait, () => tell('up'));
  }
  /* So many of them stand where it would hurt: on an X of a loaded line. Not on a shiny square, the X comes straight back. And not on one that something of yours looks after. The rules know that, so
     whoever owns such a thing has every one of them played through once, on a copy */
  function risky() {
    if (!risk || risk.n !== undefined) return risk; const R = BT.Rules, run = B().run || (BT.Game && BT.Game.run), hot = risk.cells.filter((c) => c.on && !slick(c.r, c.c)); if (!run || !run.duel || R.turnOf(run) !== 'choose') return { n: hot.length, of: risk.of };
    const kept = run.kit === 'frog' || (run.trinkets || []).some((q) => ((R.TRINKETS || {})[q.id || q] || {}).rubbed); risk.n = hot.filter((c) => { if (!kept) return true; const q = JSON.parse(JSON.stringify(run)); q.duel.eraser = { cells: [c], n: 1 }; return R.hold(q).some((e) => e.t === 'rub' && e.hit === 'X' && !e.saved && !e.shiny) || q.candy < run.candy; }).length; return risk;
  }
  function play(e) {
    const t = B().now; if (!st()) return 0; due(t); if (e.t === 'rub') return theatre(e, t);
    if (!e.cells.length) { risk = null; if (e.why === 'rattled') return rattled(t); flee(t); return 0; } seat(e.cells, t); return 0;
  }
  /* the line, your thumb, one of them, and then for a moment nothing in particular */
  function gaze(t, only) {
    const S = st(); if (!S || !E.length) return null; const z = S.geo.cell, of = (e) => ({ x: e.p.x, y: e.p.y - Math.max(0, e.p.h) - z * 0.25 });
    if (job) return t >= job.start ? of(job.me) : job.first && t > job.start - JOB.early ? of(job.first) : null; const me = E.find((e) => e.mode === 'look' || e.mode === 'fly'); if (me) return of(me); if (only) return null;
    const on = E.filter((e) => waiting(e) && !e.p.hide), u = (t - born) % 3.9, N = BT.Loaded && BT.Loaded.number; if (!on.length) return null; if (u < 0.7) return N ? { x: N.x, y: N.y } : null; if (u < 1.5) return { x: 40, y: S.geo.H / 2 + 90 };
    const hot = on.filter((e) => e.on), l = hot.length ? hot : on; return u < 2.7 ? of(l[Math.floor((t - born) / 3.9) % l.length]) : null;
  }
  /* is there one under this point of the glass? */
  function hit(x, y) { if (!st() || !E.length) return false; const q = Stage.screenToPage(x, y), z = st().geo.cell; return E.some((e) => { const p = e.p, k = SIZE * z * p.k, dx = q.x - p.x, dy = q.y - (p.y - p.h), a = dx * Math.cos(p.rot) + dy * Math.sin(p.rot), b = dy * Math.cos(p.rot) - dx * Math.sin(p.rot); return waiting(e) && !p.hide && !p.cut && Math.abs(a - 6 * k) < 44 * k && b < 6 * k && b > -100 * k; }); }
  /* and does one stand, or is about to stand, on that spot of the page? So that nothing is hung up behind him */
  function near(x, y) { const z = st().geo.cell; return E.some((e) => { if (!waiting(e)) return false; const q = B().cell(e.r, e.c); return Math.abs(x - q.x - z * 0.45) < z * 0.34 && y > q.y && y < q.y + z * 0.68; }); }
  function clear() { E = []; job = flick = risk = null; smears = []; holes = []; bits = []; todo = []; blue = [0, 0, 0, 0, 0]; armed = false; keen = 0; }

  const Eraser = (BT.Eraser = {
    under, over, play, flee, sink, back, gaze, hit, near, paint, clear, share, tell: null, sync(D) { job = flick = null; smears = []; holes = []; todo = []; armed = false; keen = 0; seat(D && D.cells ? D.cells : [], B().now, true); }, art,
    get here() { return E.length > 0 || smears.length > 0 || holes.length > 0 || bits.length > 0 || todo.length > 0; }, get list() { return E; }, get job() { return job; }, get risk() { return risky(); },
  });
})(window.BT = window.BT || {});
