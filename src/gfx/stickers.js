/* BLEEDTHROUGH: BT.Stickers. Eight stickers that belong to somebody who is eleven and slightly unwell.

   They are things, not drawings: printed at a factory, so their line does not boil like everything done by hand; die-cut with
   a white edge; glossy; and one corner never quite sticks. Whoever glues one down makes the page their own.

     Stickers.draw(g, id, x, y, size, o)        centred on x, y. size: the whole sticker with its white edge, in the caller's units
        o.t      seconds. The loose corner breathes and now and then the light runs over it. Leave it out for a still picture
        o.wear   0..1, how much it has been through: scuffs, dirt, a corner that lifts more. (0..4, like Board.wear, is understood as well)
        o.glow   0..1, it is doing its thing right now: it comes up from the paper with a burst behind it
        o.lift   0..1, how high above the paper it is held: the shadow moves away       o.rot  radians, on top of its own small tilt
        o.peel   0..1, how far it is peeled off, corner first. 1: gone from here        o.tilt 0: without its own tilt
        o.gloss  -1..1, where the light lies on it, for a sticker that hangs on a finger
        o.shadow false: none, for one that lies flat on its backing sheet
     Stickers.slap(g, id, x, y, size, p, o)     p 0..1 is the 0.35 s of slapping it on: it lands, a thumb rubs it flat and leaves
     Stickers.hole(g, id, x, y, size)           what stays on the backing sheet once it is off
     Stickers.url(id, size), Stickers.img(id, size)   for the DOM
     Stickers.warm(ids, size, wear)               a sticker takes about 30 ms to print: do it behind a sheet of paper
     Stickers.ids, Stickers.SLAP (seconds), Stickers.clear()

   Pictures are kept as sprites. A sticker lying on a page costs one drawImage. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { form, blot, brush, canvas, drop, clamp, lerp, smooth, noise1, rnd, TAU } = Ink;
  const K = '#14100f', W = '#fffdf6', EDGE = '#d8cfbe', BACK = '#f1e7d4', BOX = 100, SPAN = 128;            // art box, and the sprite round it

  // ================================================================ the hand that cut the printing plates
  const n2 = (v) => v.toFixed(2);
  const oval = (x, y, rx, ry = rx, a = 0, n = 8) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, u = Math.cos(t) * rx, v = Math.sin(t) * ry; o.push(n2(x + u * Math.cos(a) - v * Math.sin(a)) + ',' + n2(y + u * Math.sin(a) + v * Math.cos(a))); } return o.join(' '); };
  const FINE = { step: 1.5, rough: 0.16 };
  const shape = (g, s, c, w = [1.3, 3.4], o) => { const f = form(s, Object.assign({ w, shade: 0.8 }, FINE, o)); f.draw(g, c, K); return f; };
  const flat = (g, s, c, o) => blot(s, Object.assign({}, FINE, o)).fill(g, c);
  const line = (g, s, c = K, o) => brush(s, Object.assign({ step: 1.5, rough: 0.14 }, o)).fill(g, c);
  /* paint on a shape without spoiling its contour */
  const on = (g, f, fn) => { const m = f.mid.p[0]; g.save(); g.clip(m); fn(g); g.restore(); };
  const at = (g, x, y, a, k, fn) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); fn(g); g.restore(); };
  /* an eye with a lid. px, py: where the pupil is, in eye units; lid 0..1 from above, low 0..1 from below */
  function eye(g, x, y, r, px = 0, py = 0, pr = 0.42, o = {}) {
    const f = shape(g, oval(x, y, r * (o.wide || 1), r, o.a || 0), o.white || W, o.w || [1.2, 2.4]);
    on(g, f, (g) => {
      if (o.veins) for (const v of o.veins) line(g, v, '#ff5a4d');
      if (o.iris) flat(g, oval(x + px * r, y + py * r, r * pr * 1.75), o.iris);
      flat(g, oval(x + px * r, y + py * r, r * pr), K); if (o.shine !== 0) flat(g, oval(x + px * r - r * pr * 0.35, y + py * r - r * pr * 0.4, r * pr * (o.shine || 0.34)), W);
      const w = r * 1.5, s = o.slant || 0;
      if (o.lid) { const Y = y - r * 1.1 + r * 2.2 * o.lid; flat(g, `${x - w},${y - r * 2}! ${x + w},${y - r * 2}! ${x + w},${Y + s * r}! ${x - w},${Y - s * r}!`, o.color || K); line(g, `${x - w},${Y - s * r},1.6 ${x},${Y + r * 0.06},2.4 ${x + w},${Y + s * r},1.6`); }
      if (o.low) { const Y = y + r * 1.1 - r * 2.2 * o.low; flat(g, `${x - w},${y + r * 2}! ${x + w},${y + r * 2}! ${x + w},${Y}! ${x},${Y - r * 0.14} ${x - w},${Y}!`, o.color || K); line(g, `${x - w},${Y},1 ${x},${Y - r * 0.14},1.6 ${x + w},${Y},1`); }
    });
    return f;
  }

  // ================================================================ the eight. 100 unit box, about -42..42
  const ART = {
    /* a gold star for turning up */
    goldStar(g) {
      const P = [], R = 45, r = 23.5; for (let i = 0; i < 10; i++) { const a = -TAU / 4 + i * TAU / 10, q = i % 2 ? r : R; P.push([Math.cos(a) * q, Math.sin(a) * q + 3]); }
      const f = shape(g, P.map((p) => `${n2(p[0])},${n2(p[1])}!`).join(' '), '#ffc914', [1.4, 3.8]);
      on(g, f, (g) => { for (let i = 0; i < 10; i++) { const a = P[i], b = P[(i + 1) % 10], m = -TAU / 4 + (i + 0.5) * TAU / 10, d = Math.cos(m) * -0.66 + Math.sin(m) * -0.75 + (i % 2 ? 0.24 : -0.24) * Math.cos(m), c = [b[0] * 0.44, (b[1] - 3) * 0.44 + 3], e = [a[0] * 0.44, (a[1] - 3) * 0.44 + 3], q = i % 2 ? [a, b, c] : [a, b, e]; flat(g, q.map((p) => `${n2(p[0])},${n2(p[1])}!`).join(' '), d > 0.42 ? '#fff2a6' : d > -0.28 ? '#ffdc3d' : '#f39315', { rough: 0 }); } });
      flat(g, oval(0, 2, 19, 18), '#ffc914');
      // it has seen your work
      eye(g, -8.4, -4, 7.4, 0.12, 0.3, 0.4, { lid: 0.5, color: '#e88a10', slant: 0.1 }); eye(g, 8.6, -4, 7.4, 0.12, 0.3, 0.4, { lid: 0.56, color: '#e88a10', slant: -0.06 });
      line(g, '-15,-13.6,1 -9,-15.4,3 -2.6,-13.4,1.4'); line(g, '3,-15.6,1.2 9,-18.2,3 15.6,-15,1');
      line(g, '-6,7.6,1 0,8.8,2.4 7,7,1.6'); line(g, '6,5.4,.8 8.4,6.8,1.6 8.6,9.2,.8');
      // the ribbon says what everybody was thinking
      flat(g, '-41,20! -25,16! -25,33! -41,36! -35,28!', '#a3121f'); flat(g, '41,16! 25,13! 25,29! 41,32! 35,24.6!', '#a3121f');
      line(g, '-41,20,1.2 -25,16,1.4'); line(g, '-41,36,1.4 -35,28,1.4! -41,20,1.2'); line(g, '-41,36,1.6 -25,33,1.8'); line(g, '41,16,1 25,13,1'); line(g, '41,32,1.8 35,24.6,1.4! 41,16,1.2'); line(g, '41,32,1.8 25,29,2');
      const b = shape(g, '-30,15.5! 0,12 30,12.6! 31,30.4! 0,29.6 -29,34!', '#ec2f35', [1.3, 3]); on(g, b, (g) => flat(g, '-32,29! 0,25 34,26! 34,40! -32,40!', '#a3121f'));
      at(g, 0.6, 21.8, -0.05, 1, (g) => { g.font = '15.5px Display'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = K; g.fillText('FINE.', 0.9, 1.9); g.fillStyle = W; g.fillText('FINE.', 0, 0.7); });
    },

    /* has seen things */
    smiley(g) {
      const f = shape(g, oval(0, 0, 41, 41, 0, 12), '#ffd91f', [1.4, 4.2]);
      on(g, f, (g) => { flat(g, '46,-30 34,-8 26,16 4,31 -26,36 -20,60! 60,60! 60,-30!', '#f7a117'); flat(g, '-34,-14 -26,-29 -11,-36.4 -15,-31 -24,-24 -30,-10', '#fff3a8'); });
      for (const s of [-1, 1]) { flat(g, oval(s * 14.6, -5, 13.6, 15), '#e0861a'); line(g, `${s * 14.6 - 10},8.8,.7 ${s * 14.6},11.8,2 ${s * 14.6 + 10},8.6,.7`); line(g, `${s * 14.6 - 7},12.8,.5 ${s * 14.6 + 1},14.8,1.4 ${s * 14.6 + 7},12.6,.5`); }
      eye(g, -14.4, -7, 12.6, 0.06, 0.02, 0.15, { veins: ['-27,-10,1.6 -22,-8,1 -20,-9.4,.4', '-25,-1,1.6 -20.6,-2.4,1 -19,-1,.4'], shine: 0 }); eye(g, 14.8, -7.6, 13.6, -0.02, 0.05, 0.13, { veins: ['28,-13,1.8 23,-10.6,1 21.6,-12,.4', '27.4,-1,1.8 22,-3,1.1 20,-1.8,.4', '10,-22,1.6 11,-16.6,1 9.8,-15,.4'], shine: 0 });
      // still smiling. nobody told it to stop
      const m = shape(g, '-26,15.6! -14,21 0,22.8 14,21 27,14.6! 25,22 14,30.4 0,33 -14,31 -24,23', W, [1.4, 3]);
      on(g, m, (g) => { line(g, '-27,20,1 -12,26.6,1.6 0,28,1.8 12,26.4,1.6 27,19,1'); for (const x of [-19, -12, -4.6, 3, 10.6, 18]) line(g, `${x},16,1.1 ${x * 0.96},36,1.5`); });
      line(g, '-29,12,1 -26.4,15.4,2.6 -24.6,19.6,1'); line(g, '29.6,11,1 27.2,14.6,2.6 25.6,19,1');
      const d = shape(g, '34,-33! 40,-22 38,-15 32.6,-14.6 28.6,-19 30,-25', '#5fd8f7', [1, 2.4]); on(g, d, (g) => flat(g, '32,-25 30.6,-19 33,-17 32,-21', W));
    },

    /* do not ask what it is */
    wetSpot(g) {
      // the puddle it is making
      const p = shape(g, '-40,30 -30,24 0,22 32,24 42,31 34,37 28,36 27,42 23,43 21,37 -2,39 -20,37 -22,44 -27,44 -28,37 -37,36', '#1c9fd6', [1.3, 3]); on(g, p, (g) => flat(g, '-34,28 -20,26 -22,29 -34,31', '#8be8ff'));
      const f = shape(g, '3,-45! 11,-31 25,-13 32,6 28,24 12,34 -10,34 -27,24 -31,6 -23,-14 -7,-32', '#35cdf4', [1.4, 4]);
      on(g, f, (g) => { flat(g, '8,-46! 22,-12 22,14 6,28 -20,32 -10,44! 60,40! 50,-40!', '#1c9fd6'); flat(g, '-2,-32 -13,-20 -19,-8 -16,-9 -9,-18 0,-27', '#c8f6ff'); });
      // the snorkel, and the mask that keeps it in
      line(g, '27,10,10.6 38,2,10.6 38.6,-20,10.6 37,-36,10.4'); line(g, '27,10,6 37.8,2,6 38.4,-20,6 37,-34,6', '#ff5fa8'); line(g, '33.8,-24,1.4 38.6,-23,2.2 43.4,-24.4,1.4'); flat(g, oval(37, -36.6, 5.2, 2.8), K);
      line(g, '-30,-2,8.6 -24,-4,8'); line(g, '-31,-2,4.6 -22,-4,4.6', '#ff7a1a');
      const m = shape(g, '-25,-13 -14,-17 0,-15.6 14,-17 26,-13 29,0 25,12 12,14.6 3,10 -4,10 -13,14.6 -25,11 -28,-1', '#ff7a1a', [1.3, 3.2]); on(g, m, (g) => flat(g, '30,-10 26,8 14,12 -4,8 -24,10 -30,20! 34,20!', '#c94a08'));
      for (const s of [-1, 1]) { const e = shape(g, s < 0 ? '-22,-9 -13,-12 -4,-9 -2,-1 -6,7 -14,9.6 -22,6 -24,-2' : '4,-9 14,-12.4 23,-9 25,-1 22,6 14,9.6 6,7 2,-1', '#e4fbff', [1, 2.2]);
        on(g, e, (g) => { flat(g, oval(s * 12.6 + 1, -1.6, 7.4, 7.8), W); line(g, `${n2(s * 12.6 - 6.4)},-1.6,1 ${n2(s * 12.6 + 1)},-10,1.8 ${n2(s * 12.6 + 8.4)},-1.6,1.2`); flat(g, oval(s * 12.6 + (s < 0 ? 2.4 : -1), -3, 3.1), K); g.save(); g.globalCompositeOperation = 'multiply'; flat(g, s < 0 ? '-26,2! -17,.6 -10,3 0,1.4! 0,14! -26,14!' : '0,1.4! 8,3.4 18,.4 28,2.2! 28,14! 0,14!', '#4fc6ee'); g.restore(); line(g, s < 0 ? '-26,2,1 -17,.6,1.6 -10,3,1.6 0,1.4,1' : '1,1.6,1 8,3.4,1.6 18,.4,1.6 27,2.2,1', '#0d6f9e'); }); }
      // it is having a lovely time
      const t = shape(g, '-12,18! 0,21.6 13,17! 11,25 4,29.6 -5,29.4 -11,25', '#7a1030', [1.2, 2.4]); on(g, t, (g) => { flat(g, '-6,26 1,23.6 8,25.6 6,33 -4,33', '#ff6f91'); flat(g, '-13,16! 14,15! 9,21.6! -8,22.4!', W); });
    },

    /* nobody sits here */
    skunk(g) {
      const c = shape(g, '-36,-6 -44,8 -37,22 -40,34 -26,41 -8,38.6 10,42 28,38 41,29 38,14 45,0 38,-16 42,-30 27,-40 12,-36 -2,-42 -16,-33 -31,-33 -30,-18 -40,-14', '#a6ea2f', [1.3, 3.4]);
      on(g, c, (g) => { flat(g, '-30,44 -14,30 14,34 34,24 34,2 50,-10! 60,60! -40,60!', '#5fb81a'); for (const s of ['-33,8,1 -27,1,3.4 -32,-6,3.4 -27,-13,1', '36,-6,1 41,-13,3 36,-19,3 40,-26,1']) line(g, s, '#e8ff9a'); });
      // most of a skunk is an announcement
      const T = shape(g, '10,34 26,27 33,10 32,-10 24,-28 7,-37 -9,-33 -15,-22 -9,-14 1,-15 8,-9 10,4 4,17', '#1d1722', [1.2, 3]);
      on(g, T, (g) => { flat(g, '15,33 22,18 23,0 18,-17 6,-26 -5,-25 -9,-20 -2,-19 8,-18 14,-8 16,6 11,22', W); for (const s of ['20,18,1 27,10,3 30,2,1', '22,-4,1 28,-10,3 30,-18,1', '10,-22,1 16,-30,3 14,-38,1']) line(g, s, '#1d1722'); flat(g, '31,24 36,0 28,-26 34,-30! 44,20!', '#4a3f5c'); });
      const b = shape(g, '-20,14 -6,9 10,14 17,27 13,38 -4,41 -22,38 -28,27', '#1d1722', [1.2, 3]); on(g, b, (g) => flat(g, '1,8! 9,12 14,26 8,42! -1,42! 3,26', W));
      const h = shape(g, '-30,-9 -22,-17! -18,-11 -8,-13 -2,-18! 2,-8 3,4 -4,14 -14,18 -27,16 -36,9 -35,-1', '#1d1722', [1.2, 3]);
      on(g, h, (g) => { flat(g, '-16,-16! -8,-16! -9,-4 -16,6 -24,8 -20,-2', W); flat(g, oval(-28, 12, 4, 2.6), '#ff6f91'); flat(g, oval(-4, 9, 4.4, 2.8), '#ff6f91'); });
      eye(g, -25, -1, 6, -0.36, 0.2, 0.42, { lid: 0.5, color: '#6d5b86', w: [0.8, 1.6] }); eye(g, -7.6, -1.6, 7, -0.36, 0.2, 0.42, { lid: 0.52, color: '#6d5b86', w: [0.8, 1.6] });
      flat(g, oval(-20, 7.4, 4, 3), '#ff4f8b'); flat(g, oval(-21, 6.6, 1.3, 0.9), W); line(g, '-20,10,1 -17,13.6,2 -9,12.4,1.6 -5.6,8.6,.8', W); flat(g, '-14,13! -10.6,12.4! -12,16.6!', W);
    },

    /* very proud of them. eighteen more months */
    dino(g) {
      for (const [x, y, a] of [[-33, -6, -1.25], [-30, -21, -0.8], [-18, -33, -0.4], [-37, 10, -1.6]]) at(g, x, y, a, 1, (g) => { const f = shape(g, '-8,5! 0,-12! 8,5!', '#ff8a1e', [1.2, 2.6]); on(g, f, (g) => flat(g, '0,-14! 10,8! 0,8!', '#d4560c')); });
      const b = shape(g, '-30,43! -37,22 -33,-6 -25,-24 -9,-35 9,-33 18,-25 33,-20 42,-9 42,3 38,9! 39,18 30,28 14,30 4,29! 3,43!', '#4fcb46', [1.4, 4]);
      on(g, b, (g) => { flat(g, '-8,50! -14,30 -4,28 6,30 6,50!', '#ffe98a'); flat(g, '-38,50! -40,18 -33,-2 -30,14 -24,30 -20,50!', '#1f9340'); for (const [x, y, r] of [[-16, -22, 4], [-23, -9, 3], [-19, 6, 4.4], [-8, -29, 2.6], [-25, 24, 3.4]]) flat(g, oval(x, y, r, r * 0.8), '#1f9340'); flat(g, '40,16 30,24 14,26 2,24 4,34 30,34 46,20!', '#1f9340'); });
      // the mouth, and four thousand dollars
      const m = shape(g, '-9,3! 2,1 18,-2 34,-4 44,-2! 42,10 33,21 18,25 4,22.6 -5,14', '#7a1030', [1.3, 3.2]);
      on(g, m, (g) => {
        flat(g, '6,30 12,15 24,13 33,16 34,32', '#ff6f91');
        for (let i = 0; i < 5; i++) { const x = 4 + i * 8, y = 24.4 - Math.abs(i - 1.7) * 1.5; shape(g, `${n2(x - 3.6)},${n2(y + 5)}! ${n2(x - 3.2)},${n2(y - 5)} ${n2(x + 3.2)},${n2(y - 5)} ${n2(x + 3.6)},${n2(y + 5)}!`, W, [0.8, 1.4]); }
        for (let i = 0; i < 7; i++) { const x = -7 + i * 8, y = 1.6 - i * 0.95; shape(g, `${n2(x - 4)},${n2(y - 5)}! ${n2(x + 4)},${n2(y - 5.6)}! ${n2(x + 3.7)},${n2(y + 8.4)} ${n2(x)},${n2(y + 10.4)} ${n2(x - 3.7)},${n2(y + 8.8)}`, W, [0.8, 1.4]); }
        line(g, '-12,8.6,2 10,5.8,3 30,3.4,3 48,1.6,2.4'); line(g, '-12,8.4,.9 10,5.6,1.5 30,3.2,1.5 48,1.4,1', '#b8c8d6');
        for (let i = 0; i < 7; i++) { const x = -7 + i * 8, y = 7.7 - i * 0.98; at(g, x, y, -0.12, 1, (g) => { flat(g, '-2.8,-2.8! 2.8,-2.8! 2.8,2.8! -2.8,2.8!', K, { rough: 0 }); flat(g, '-1.8,-1.8! 1.8,-1.8! 1.8,1.8! -1.8,1.8!', i % 2 ? '#38d6f0' : '#ff4f9a', { rough: 0 }); }); }
      });
      line(g, '-13.4,-1.6,1 -9.4,3,3 -10.6,8,1');
      eye(g, 4, -16, 10, 0.3, 0.1, 0.44, { lid: 0.3, color: '#2fa93c', slant: 0.16 }); line(g, '-6,-28,1.2 3,-31,3.6 13,-27,1.4');
      flat(g, oval(35, -13, 1.9, 1.5, 0.4), K); flat(g, oval(-9, 1.6, 3.8, 2.4), '#ff8fb0');
      // the arm it has
      shape(g, '-14,25 -4,20.6 4,24! 1,27.6! 6,30! 1,32.4 -8,33 -14,34', '#4fcb46', [1, 2.6]);
    },

    /* whatever */
    unicorn(g) {
      const lock = (s, c, d, sh) => { const f = shape(g, s, c, [1.2, 3]); on(g, f, (g) => flat(g, sh, d)); };
      lock('2,-31 18,-38 34,-30 42,-13 38,4 43,20 33,36 18,43 8,40 22,24 20,4 14,-14', '#ff5fa8', '#c92a78', '38,-34 30,-6 34,14 26,34 14,46 46,46! 60,-20!');
      lock('2,-30 16,-31 28,-20 31,-3 27,12 31,26 22,37 10,38 18,22 14,2 8,-14', '#3fd9f2', '#1597bd', '28,-24 23,-2 26,20 16,40 40,40! 40,-20!');
      lock('0,-27 12,-24 20,-12 21,2 18,14 20,24 12,32 6,30 8,10 2,-10', '#ffd91f', '#f39315', '18,-18 14,2 15,20 8,34 28,34! 28,-14!');
      const f = shape(g, '-3,-28 -13,-23 -20,-12 -25,3 -33,13 -34,22 -27,28 -16,27 -7,22 -6,32 -9,43! 17,43! 13,28 12,10 10,-10 5,-23', '#eadcff', [1.4, 3.8]);
      on(g, f, (g) => { flat(g, '7,-24 4,-2 6,16 1,28 5,48! 24,48! 18,-10!', '#b796f2'); flat(g, '-7,23 -4,30 -6,44! 2,44! 3,24 -1,16', '#b796f2'); flat(g, '-36,16 -26,14 -18,20 -14,28 -30,32 -38,24', '#ffc2dc'); });
      const e = shape(g, '3,-20! 8,-38! 15,-22 10,-13', '#eadcff', [1.1, 2.6]); on(g, e, (g) => flat(g, '8,-32! 11.6,-22 9,-17 6,-20', '#ff8fb8')); line(g, '11,-15,1.4 15.6,-11.6,1.8 12.6,-7.6,1.8 9.4,-11,1.4', '#c98a00');
      // the horn has been through something
      const h = shape(g, '-9,-23! -21,-46! -19,-47.6! 1,-27! -3,-22', '#ffd91f', [1.2, 2.8]); on(g, h, (g) => { flat(g, '-15,-46! 4,-24! 0,-20! -8,-27!', '#f39315'); for (const s of ['-13,-26,1 -7,-31,1.8 -2,-31,1', '-16,-33,1 -11.6,-36.4,1.6 -8,-37,1']) line(g, s); });
      at(g, -9.6, -33.6, 0.82, 1, (g) => { shape(g, '-6.6,-2.6! 6.6,-2.6! 6.6,2.6! -6.6,2.6!', '#ffb98a', [0.7, 1.4]); flat(g, '-2,-1.6! 2,-1.6! 2,1.6! -2,1.6!', '#e88a55'); });
      lock('-1,-31 10,-30 8,-20 0,-13 -10,-12 -5,-20', '#ff5fa8', '#c92a78', '8,-34 4,-22 -4,-14 12,-10!');
      // eyes that have been asked to smile
      eye(g, -8.4, -1.6, 7.6, -0.4, 0.18, 0.42, { lid: 0.52, color: '#9a5fe0', slant: -0.08, iris: '#38c6e8' }); line(g, '0,-4,2.2 4.6,-6.6,.6', K); line(g, '-.4,-1.6,2 4.4,-2,.6', K); line(g, '-17,-10.6,1.2 -10,-13,2.8 -3,-10.4,1');
      flat(g, oval(-22, 13.4, 1.7, 2.3, 0.5), K); flat(g, oval(-3, 10.4, 4, 2.6), '#ff8fb8');
      // and what it is doing instead
      const u = shape(g, oval(-27, 27, 16.4, 15.6), '#ff4f9a', [1.4, 3.4]); on(g, u, (g) => { flat(g, '-14,14 -16,30 -27,39 -40,39 -30,50! -4,46! -6,16!', '#c21c68'); flat(g, '-39,24 -35,16.6 -27,14.4 -30,18 -35,25', W); flat(g, oval(-36.6, 29, 1.7, 2.2), W); });
      line(g, '-20,14.6,1.4 -16,15.4,2.4 -13.4,18.4,1.2');
    },

    /* it was the school lunch */
    rainbow(g) {
      const C = ['#ef2f3a', '#ff8a1e', '#ffdc2e', '#43c94f', '#2f8df0'], X = 1, Y = 22, a0 = Math.PI * 0.98, a1 = TAU * 1.01;
      const arc = (r, w, c) => { const o = []; for (let i = 0; i <= 14; i++) { const a = lerp(a0, a1, i / 14); o.push(`${n2(X + Math.cos(a) * r * 0.92)},${n2(Y + Math.sin(a) * r * 1.32)},${w}`); } line(g, o.join(' '), c, { rough: 0.05 }); };
      arc(33, 33.4, K); C.forEach((c, i) => arc(45.4 - i * 6, 6.5, c)); for (let i = 1; i < 5; i++) arc(48.4 - i * 6, 0.8, K);
      // the bucket, thank goodness
      const b = shape(g, '15,21! 46,21! 42,41 31,43.4 20,41', '#8fa8bd', [1.4, 3.4]); on(g, b, (g) => { flat(g, '34,16! 52,16! 48,46! 32,46!', '#56708a'); flat(g, '14,27! 44,27! 43.4,31! 14.8,31!', '#c8dae8'); });
      const p = shape(g, '13,21 17,16 23,18 27,14 33,17 38,14 43,18 49,21 43,25.6 30,27 18,25.6', '#2f8df0', [1.2, 2.6]); on(g, p, (g) => { flat(g, '10,20 18,16 22,20 18,26', '#43c94f'); flat(g, '21,21 26,14 31,19 27,26', '#ffdc2e'); flat(g, '30,20 35,14 41,19 36,26', '#ff8a1e'); flat(g, '40,20 45,14 52,19 46,26', '#ef2f3a'); });
      for (const [x, y, r, c] of [[9, 12, 2.4, '#ffdc2e'], [6, 21, 1.6, '#43c94f']]) shape(g, oval(x, y, r), c, [0.8, 1.4]);
      // the cloud it came out of, head back, eyes shut
      const c = shape(g, '-43,-2 -39,4 -28,7 -17,5 -11,-1 -3,0 2,8 1,17 5,26 0,35 -9,38 -17,43 -28,39 -39,42 -47,35 -46,26 -51,18 -49,7', '#fdfdff', [1.4, 3.8]);
      on(g, c, (g) => { flat(g, '-54,28 -44,34 -30,31 -16,36 -6,29 0,20 12,46! -54,50!', '#b9cbe4'); flat(g, oval(-41.6, 25, 5.4, 3.8), '#a6de6c'); flat(g, oval(-9, 25.4, 5.4, 3.8), '#a6de6c'); });
      flat(g, '-44,-4! -9,-4! -9,4 -13,17 -19,24.6 -26,26.4 -33,24.6 -39,17 -43.6,4', '#7a1030'); flat(g, '-34,21 -26,17 -17,21 -20,25.4 -26,26.6 -32,25.4', '#ff6f91');
      const Q = (i, y) => [[-43.4 + i * 6.3, -5], [-41.6 + i * 6, 4], [-37 + i * 4.4, 14], [-33 + i * 2.9, 19.4]].map(([x, v]) => [x, v + y]);
      C.forEach((q, i) => { const A = Q(i, 0), Z = Q(i + 1, 0).reverse(); flat(g, A.concat(Z).map((z, j) => `${n2(z[0])},${n2(z[1])}${j % 4 === 0 || j % 4 === 3 ? '!' : ''}`).join(' '), q, { rough: 0 }); }); for (let i = 1; i < 5; i++) line(g, Q(i, 0).map((z) => `${n2(z[0])},${n2(z[1])},.8`).join(' '));
      line(g, '-44.6,-4,1.6 -42.8,5,2.2 -39.4,16,2.6 -33.4,24.4,3 -26,26.8,3 -18.4,24.4,3 -12.6,16,2.6 -9.4,5,2.2 -10.4,-2,1.6');
      line(g, '-50,8.6,1.2 -43.8,14,3.4! -49.6,19,1.2'); line(g, '-1,8.6,1.2 -7.6,14,3.4! -1.6,19,1.2');
    },

    /* take a bite. it is fine. it would rather you did */
    cupcake(g) {
      const w = shape(g, '-29,11! 29,11! 21,42 10,44 0,43 -10,44 -21,42', '#8f4ff0', [1.4, 3.8]);
      on(g, w, (g) => { for (let i = -3; i <= 3; i++) if (i % 2) flat(g, `${i * 8.6 - 4.3},8! ${i * 8.6 + 4.3},8! ${i * 6 + 3},48! ${i * 6 - 3},48!`, '#ffe14a'); flat(g, '16,8! 34,8! 26,48! 11,48!', '#5a24b0', {}); flat(g, '-34,8! 34,8! 34,16! -34,16!', '#5a24b0'); });
      const f = shape(g, '-35,13 -39,3 -31,-5! -29,-15 -20,-19! -16,-29 -3,-33 9,-29! 12,-25 10,-20 15,-17! 16,-11 22,-9! 23,-3 30,-1! 34,6 33,13 24,17 12,14 0,18 -12,14 -24,18', '#ff86bb', [1.4, 3.8]);
      on(g, f, (g) => { flat(g, '-40,16 -26,9 -10,8 8,4 20,6 40,2! 44,24! -44,24!', '#e23f8c'); flat(g, '-30,-3 -14,-6 4,-11 18,-8 20,-3 2,-4 -14,0 -30,2', '#e23f8c'); flat(g, '-20,-17 -6,-20 10,-23 10,-17 -6,-15 -20,-13', '#e23f8c'); flat(g, '-31,1 -25,-2 -18,-2 -26,2 -33,6', '#ffd3e6'); flat(g, '-24,-14 -17,-16 -20,-11 -25,-8', '#ffd3e6');
        // somebody has
        flat(g, '9,-31! 12.4,-24 10.4,-19 16.4,-16 16.6,-10.4 23,-8.4 23.4,-3 31,-.6 40,4! 44,-40!', '#ffe9b0'); for (const [x, y, c, a] of [[-31, 8, '#38d6f0', 0.4], [-17, 5, '#ffe14a', -0.7], [-2, 10, '#fffdf6', 0.9], [13, 9, '#38d6f0', -0.3], [26, 8, '#ffe14a', 0.7], [-20, -8, '#fffdf6', 1.2], [-4, -8, '#38d6f0', -0.5], [8, -13, '#ffe14a', 0.5], [-9, -22, '#ffe14a', -0.2], [2, -25, '#fffdf6', 0.8]]) at(g, x, y, a, 1, (g) => { flat(g, '-3.8,-1.9! 3.8,-1.9! 3.8,1.9! -3.8,1.9!', K); flat(g, '-2.9,-1.1! 2.9,-1.1! 2.9,1.1! -2.9,1.1!', c, { rough: 0 }); }); });
      for (const [x, y, r] of [[27, -17, 2.6], [33, -8, 1.8], [20, -25, 1.7]]) shape(g, oval(x, y, r), '#ffe9b0', [0.8, 1.4]);
      // the cherry
      line(g, '-3,-44,1 4,-46.6,2.8 12,-44,1.6', '#1f9340'); eye(g, -5, -34, 11.4, 0.42, 0.2, 0.3, { iris: '#27b7a8', veins: ['-16,-36,1.8 -11.6,-34.4,1.2 -10,-36,.5', '-14,-28,1.8 -10,-29.6,1.1', '-8,-45,1.6 -7,-40.6,1'], lid: 0.2, color: '#e5262c', slant: 0.2 }); line(g, '-5,-44,1.6 -2.6,-47,2.2 3,-48,1.4');
      // very brave about it
      line(g, '-15,27,1 -11.6,23.4,2.6 -8,26.8,1'); line(g, '3,26.8,1 6.4,23.4,2.6 10,27,1'); const m = shape(g, '-8,30.4! -2.4,31.6 4,30.2! 2.6,37 -2,39 -6.6,36.6', '#7a1030', [1, 2]); on(g, m, (g) => flat(g, '-6,36 -2,33.8 3,36 0,41 -5,41', '#ff6f91')); flat(g, oval(-17, 31, 3.4, 2.2), '#ff86bb'); flat(g, oval(12, 31, 3.4, 2.2), '#ff86bb');
      shape(g, '-17,24! -14.6,28.6 -16.6,31.4 -19.6,30.4 -19.6,27', '#5fd8f7', [0.8, 1.6]);
    },
  };

  /* how each one hangs, which way its loose corner points, and how much of it is loose */
  const WAY = { goldStar: [-0.1, -2.83, 11], smiley: [0.09, 0.72, 6.5], wetSpot: [-0.07, 2.5, 9], skunk: [0.05, 0.8, 8], dino: [-0.06, 2.3, 8], unicorn: [0.06, 1.05, 9], rainbow: [-0.08, 2.5, 7], cupcake: [0.08, 0.95, 9] };
  const ids = Object.keys(ART);

  // ================================================================ printing
  const tint = (src, color) => { const c = canvas(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; };
  /* the same outline, r units fatter all round, as a mask. Two rings of copies: the second fills the gaps the first one leaves */
  function grow(A, n, r, s, dx = 0, dy = 0) { const ring = (turn, x, y) => [[x, y], ...Array.from({ length: 16 }, (_, i) => { const a = (i + turn) / 16 * TAU; return [Math.cos(a) * r * 0.5 * s + x, Math.sin(a) * r * 0.5 * s + y]; })]; return Ink.spread(Ink.spread(A, n, ring(0, 0, 0)), n, ring(0.5, dx * s, dy * s)); }
  /* a mask in one color */
  function flood(A, n, color) { const c = canvas(n, n), im = new ImageData(n, n), S = new Uint32Array(im.data.buffer), k = Ink.code(color); for (let i = 0; i < A.length; i++) if (A[i]) S[i] = A[i] << 24 | k; c.getContext('2d').putImageData(im, 0, 0); return c; }
  /* pictures nobody asked for lately are emptied, all of their canvases at once */
  function store(most) {
    const m = new Map(); let held = 0; const size = (e) => e.all.reduce((n, c) => n + c.width * c.height, 0), out = (k, e) => { held -= size(e); drop(...e.all); m.delete(k); };
    return { get(k) { const e = m.get(k); if (e) { m.delete(k); m.set(k, e); } return e; }, put(k, e) { m.set(k, e); held += size(e); for (const [q, x] of m) { if (held <= most || x === e) break; out(q, x); } return e; }, sweep() { for (const [k, e] of m) out(k, e); }, get held() { return held; } };
  }
  const sheets = store(4.6e6), flats = store(3.4e6), STEPS = [48, 64, 84, 108, 136, 168, 208, 256, 320, 400, 512];
  const near = (px) => STEPS.find((q) => q >= px - 1) || STEPS[STEPS.length - 1];
  const LV = 3;                                       // steps of wear

  /* front, back and outline of one sticker, px device pixels across. The outline is black and doubles as the shadow */
  function plate(id, px, wear) {
    const key = id + '|' + px + '|' + wear, had = sheets.get(key); if (had) return had;
    const s = px / BOX, n = Math.ceil(SPAN * s), raw = canvas(n, n), g = raw.getContext('2d'), keep = Ink.boil;
    g.setTransform(s, 0, 0, s, n / 2, n / 2); g.lineCap = g.lineJoin = 'round'; Ink.seed(33000 + ids.indexOf(id) * 400); Ink.boil = 0; g.save(); ART[id](g); g.restore(); Ink.boil = keep;
    const A = Ink.alphaOf(Ink.pixels(raw)), fat = grow(A, n, 4.6, s), line = flood(grow(A, n, 5.7, s, 0.25, 0.35), n, K), body = flood(fat, n, W), low = flood(fat, n, EDGE), cv = canvas(n, n), f = cv.getContext('2d');
    f.drawImage(line, 0, 0); f.drawImage(low, 0, 0);
    { const c = canvas(n, n), q = c.getContext('2d'); q.drawImage(body, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(body, -0.9 * s, -1.1 * s); f.drawImage(c, 0, 0); drop(c); }      // the cut has a thickness: the side away from the light is darker
    f.drawImage(raw, 0, 0); shine(f, s, n, body); if (wear) scuff(f, s, n, body, id, wear);
    const back = canvas(n, n), b = back.getContext('2d'); b.drawImage(line, 0, 0); { const c = tint(body, BACK), q = c.getContext('2d'); q.globalCompositeOperation = 'source-atop'; q.setTransform(s, 0, 0, s, n / 2, n / 2); q.fillStyle = '#ddd0b8'; for (let i = -9; i < 10; i++) { q.save(); q.rotate(0.6); q.fillRect(i * 9 - 1, -80, 2, 160); q.restore(); } b.drawImage(c, 0, 0); drop(c); }
    drop(raw, low);
    return sheets.put(key, { cv, back, line, body, n, s, all: [cv, back, line, body] });
  }
  /* gloss: flat and hard-edged. Two bands across,
     the way light falls on vinyl */
  function shine(f, s, n, body) {
    const c = canvas(n, n), q = c.getContext('2d'); q.drawImage(body, 0, 0); q.globalCompositeOperation = 'source-in'; q.setTransform(s, 0, 0, s, n / 2, n / 2); q.fillStyle = '#fff'; bands(q, -14); f.globalAlpha = 0.2; f.drawImage(c, 0, 0); f.globalAlpha = 1; drop(c);
  }
  function bands(q, x) { q.beginPath(); for (const [o, w] of [[0, 17], [22, 5]]) { q.moveTo(x + o + 28, -64); q.lineTo(x + o + w + 28, -64); q.lineTo(x + o + w - 28, 64); q.lineTo(x + o - 28, 64); q.closePath(); } q.fill(); }
  /* pocket lint, a key, one winter */
  function scuff(f, s, n, body, id, wear) {
    const c = canvas(n, n), q = c.getContext('2d'), R = rnd(ids.indexOf(id) * 77 + 5); q.setTransform(s, 0, 0, s, n / 2, n / 2);
    for (let i = 0; i < wear * 7; i++) { const x = R.range(-40, 40), y = R.range(-40, 40), a = R.range(-0.9, -0.3) + (i % 3 ? 0 : 1.4), l = R.range(3, 7 + wear * 5); brush(`${x},${y},.3 ${x + Math.cos(a) * l * 0.5},${y + Math.sin(a) * l * 0.5 + 0.6},${R.range(0.8, 1.2 + wear * 0.5)} ${x + Math.cos(a) * l},${y + Math.sin(a) * l},.3`, { step: 1.5, rough: 0.5, seed: 900 + i }).fill(q, i % 4 ? W : '#cfc3ae'); }
    for (let i = 0; i < wear * 9; i++) { const a = R() * TAU, r = R.range(34, 47); q.fillStyle = '#5a4c3f'; q.beginPath(); q.ellipse(Math.cos(a) * r, Math.sin(a) * r, R.range(0.5, 1.6), R.range(0.4, 1), a, 0, TAU); q.fill(); }
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(body, 0, 0); f.drawImage(c, 0, 0); drop(c);
  }

  // ================================================================ paper that bends
  /* a sticker folded back along the line at distance d in direction a. g has the sprite's own space: 0,0 in the middle, units of the art box */
  function folded(g, P, d, a) {
    const h = SPAN / 2, img = (c) => g.drawImage(c, -h, -h, SPAN, SPAN), ux = Math.cos(a), uy = Math.sin(a);
    const half = (e) => { g.beginPath(); const X = ux * (d + e), Y = uy * (d + e), q = 140; g.moveTo(X - uy * q, Y + ux * q); g.lineTo(X + uy * q, Y - ux * q); g.lineTo(X + uy * q - ux * 2 * q, Y - ux * q - uy * 2 * q); g.lineTo(X - uy * q - ux * 2 * q, Y + ux * q - uy * 2 * q); g.closePath(); };
    const mirror = (e = 0) => { const c = 1 - 2 * ux * ux, s = -2 * ux * uy, k = 1 - 2 * uy * uy; g.transform(c, s, s, k, 2 * (d + e) * ux, 2 * (d + e) * uy); };
    g.save(); half(0.6); g.clip(); img(P.cv);
    g.save(); mirror(-1.1); g.globalCompositeOperation = 'source-atop'; img(P.line); g.restore();                 // what the flap throws on the rest
    g.save(); mirror(); img(P.back); g.restore(); g.restore();
  }
  /* from where to where the sticker goes along its fold direction, so that a corner is a corner and a peel ends exactly at the far edge */
  const spans = {};
  function span(id) {
    if (spans[id]) return spans[id]; const P = plate(id, 64, 0), n = P.n, D = P.body.getContext('2d').getImageData(0, 0, n, n).data, ux = Math.cos(WAY[id][1]), uy = Math.sin(WAY[id][1]); let lo = 99, hi = -99;
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) if (D[(y * n + x) * 4 + 3] > 90) { const d = ((x - n / 2) * ux + (y - n / 2) * uy) / P.s; if (d < lo) lo = d; if (d > hi) hi = d; }
    return (spans[id] = [lo - 1.5, hi + 0.6]);
  }

  /* one resting sticker as a single picture. flap 0..3: how far the loose corner stands up */
  function still(id, px, wear, flap) {
    const key = id + '|' + px + '|' + wear + '|' + flap, had = flats.get(key); if (had) return had;
    const P = plate(id, px, wear), cv = canvas(P.n, P.n), g = cv.getContext('2d'), [, a, d] = WAY[id], hi = span(id)[1]; g.setTransform(P.s, 0, 0, P.s, P.n / 2, P.n / 2);
    folded(g, P, hi - d - flap * 0.7 - wear * 1.8, a); return flats.put(key, { cv, n: P.n, s: P.s, all: [cv] });
  }

  /* light on vinyl: two hard bands that belong to the room, not to the sticker, so they stay put while it turns */
  let tmp = null;
  function gloss(g, P, pos, strong) {                 // P: a plate, or a resting picture
    if (!tmp) tmp = canvas(1, 1); if (tmp.width !== P.n) { tmp.width = tmp.height = P.n; } const q = tmp.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, P.n, P.n); q.drawImage(P.body || P.cv, 0, 0); q.globalCompositeOperation = 'source-in';
    q.setTransform(P.s, 0, 0, P.s, P.n / 2, P.n / 2); q.fillStyle = '#fff'; bands(q, pos * 80 - 8);
    g.save(); g.globalAlpha *= strong; g.drawImage(tmp, -SPAN / 2, -SPAN / 2, SPAN, SPAN); g.restore();
  }

  // ================================================================ drawing
  const wearOf = (w) => { w = +w || 0; return Math.round(clamp(w > 1 ? w / 4 : w) * LV); };
  function draw(g, id, x, y, size, o = {}) {
    if (!ART[id]) return; const m = g.getTransform(), px = near(size * (Math.hypot(m.a, m.b) || 1)), wear = wearOf(o.wear), glow = clamp(o.glow || 0), lift = clamp(Math.max(o.lift || 0, glow * 0.55)), k = size / BOX, [tilt, a, d] = WAY[id], peel = clamp(o.peel || 0); if (peel >= 1) return;
    const fold0 = peel ? span(id)[1] - d : 0, fold1 = peel ? span(id)[0] : 0;
    const calm = BT.Stage && BT.Stage.calm, t = calm ? null : o.t, seed = ids.indexOf(id);
    g.save(); g.translate(x, y); g.scale(k, k);
    if (glow > 0) { const n = 12, r = 46 + 20 * smooth(0, 0.7, glow), T = (t || 0) * 0.7; g.beginPath(); for (let i = 0; i < n * 2; i++) { const b = i / (n * 2) * TAU + T, q = i % 2 ? r * 0.72 : r * (1.05 + 0.13 * noise1(i * 1.7, seed)); g.lineTo(Math.cos(b) * q, Math.sin(b) * q); } g.closePath(); g.fillStyle = K; g.save(); g.translate(1.4, 2); g.fill(); g.restore(); g.fillStyle = '#ffe14a'; g.fill(); }
    g.rotate((o.tilt === undefined ? tilt : o.tilt) + (o.rot || 0)); const z = 1 + 0.16 * glow + 0.05 * lift; g.scale(z, z);
    const P = peel || o.gloss !== undefined || lift > 0 ? plate(id, px, wear) : null, h = SPAN / 2;
    if (o.shadow !== false) {                       // always solid, always down and to the right of the page, however the sticker is turned
      const r = -((o.tilt === undefined ? tilt : o.tilt) + (o.rot || 0)), l = 1.5 + 11 * lift, sx = l * 0.62, sy = l, dx = sx * Math.cos(r) - sy * Math.sin(r), dy = sx * Math.sin(r) + sy * Math.cos(r);
      if (P) { g.save(); if (peel) clipTo(g, lerp(fold0, fold1, peel), a); else if (lift < 0.05) clipTo(g, span(id)[1] - d - 1, a); g.drawImage(P.line, dx - h, dy - h, SPAN, SPAN); g.restore(); }
    }
    if (peel) { g.save(); folded(g, P, lerp(fold0, fold1, peel), a); g.restore(); } else {
      const f = t === undefined || t === null ? 0 : Math.round((noise1(t * 0.55 + seed * 3.1, 41) * 0.5 + 0.5) * 3); g.drawImage(still(id, px, wear, f).cv, -h, -h, SPAN, SPAN);
      const run = t === undefined || t === null ? 9 : ((t + seed * 1.37) % 7.5) / 0.7;                                             // every few seconds the light runs over it
      if (o.gloss !== undefined) gloss(g, P, clamp(o.gloss, -1.4, 1.4), 0.34); else if (run < 1) gloss(g, still(id, px, wear, f), lerp(-1.25, 1.25, run), 0.5);
    }
    g.restore();
  }
  function clipTo(g, d, a) { const ux = Math.cos(a), uy = Math.sin(a), X = ux * d, Y = uy * d, q = 160; g.beginPath(); g.moveTo(X - uy * q, Y + ux * q); g.lineTo(X + uy * q, Y - ux * q); g.lineTo(X + uy * q - ux * 2 * q, Y - ux * q - uy * 2 * q); g.lineTo(X - uy * q - ux * 2 * q, Y + ux * q - uy * 2 * q); g.closePath(); g.clip(); }

  // ================================================================ slapping it on
  /* a thumb with a leaky pen's ink on it. x, y is the pad of the thumb, in sticker units */
  let thumb = null;
  function press(g, x, y, squash) {
    if (!thumb) {                                       // [shape, color], some of them inside the shape before
      Ink.seed(36900); const f = (q, c, w) => { const z = form(q, Object.assign({ w: w || [1.6, 4.6], shade: 0.8 }, FINE)); return (g) => { z.draw(g, c, K); return z; }; }, b = (q, c) => { const z = blot(q, FINE); return (g) => z.fill(g, c); }, l = (q, c = K) => { const z = brush(q, { step: 1.5, rough: 0.14 }); return (g) => z.fill(g, c); }, skin = '#f9ebd0';
      thumb = [[f('134,86! 104,150! 700,960! 960,700!', K, [2, 5])], [f('38,30 52,8 70,-6 88,-6 100,6 118,6 130,20 142,32 146,48 156,66 150,92 122,124 100,140 78,118 56,92 40,62', skin), b('160,40 130,60 118,96 84,104 60,84 40,90 100,170! 180,120!', K), l('70,-6,1 76,14,3 70,34,1'), l('100,6,1 104,26,3 96,46,1'), l('130,20,1 130,42,3 120,58,1')],
        [f('140,74 154,92 128,136 100,158 88,142 116,104', '#df3d1c', [1.8, 5]), l('142,70,5 122,108,6 90,142,5', W), l('151,78,5 131,117,6 99,151,5', W)], [f('-9,-10 3,-15 14,-9 28,6 48,32 62,58 54,80 36,66 14,32 -10,4', skin), b('60,30 66,90! 34,90! 8,36 26,48 44,56', K), b('-14,-18! 8,-20! 2,-4 -6,6 -16,8!', '#2a41d8'), l('20,9,1 26,7,1.8 31,10,1'), l('24,15,1 30,13,1.6 35,16,1')], [f('-6,-9 3,-12.6 11,-7 14,1 6,5 -4,0', W, [1, 2])]];
    }
    const boil = Ink.boil; Ink.boil = 0; g.save(); g.translate(x, y); g.scale(1 + 0.05 * squash, 1 - 0.05 * squash); for (const [body, ...rest] of thumb) { const z = body(g); if (rest.length) on(g, z, (g) => rest.forEach((r) => r(g))); } g.restore(); Ink.boil = boil;
  }
  function slap(g, id, x, y, size, p, o = {}) {
    if (!ART[id]) return; p = clamp(p); const k = size / BOX, hit = 0.3, q = clamp(p / hit), after = clamp((p - hit) / (1 - hit)), calm = BT.Stage && BT.Stage.calm;
    if (calm) { draw(g, id, x, y, size, o); return; }
    if (q < 1) { const e = q * q; draw(g, id, x - (1 - e) * 0.1 * size, y - (1 - e) * 0.34 * size, size * lerp(1.42, 1, e), Object.assign({}, o, { lift: 1 - e, rot: (o.rot || 0) + 0.3 * (1 - e) })); return; }
    // the air that had to leave
    const n = 11, r0 = 50 + 22 * Ink.outCubic(after * 1.7), len = 13 * (1 - smooth(0.1, 0.55, after)); if (len > 0.4) { g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; for (const [c, w, d] of [[K, 6.4, 1], [W, 3.2, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2, m = r0 + (i % 2) * 5; g.moveTo(Math.cos(a) * m + d, Math.sin(a) * m + d); g.lineTo(Math.cos(a) * (m + len) + d, Math.sin(a) * (m + len) + d); } g.stroke(); } g.restore(); }
    const b = Math.exp(-after * 9) * Math.cos(after * 21), rub = smooth(0.12, 0.72, after);
    g.save(); g.translate(x, y); g.scale(1 + 0.13 * b, 1 - 0.13 * b); draw(g, id, 0, 0, size, Object.assign({}, o, { gloss: after < 0.8 ? lerp(-1.1, 1.2, rub) : undefined })); g.restore();
    // the thumb comes down on it, rubs across, and is gone
    const come = smooth(0, 0.16, after) * (1 - smooth(0.74, 1, after)); if (o.thumb !== false && come > 0.01) { g.save(); g.translate(x, y); g.scale(k, k); const away = (1 - come) * 210; press(g, lerp(-26, 26, rub) + away, lerp(18, -14, rub) + Math.sin(rub * Math.PI * 2) * 5 + away, come); g.restore(); }
  }
  /* the backing sheet where it used to be */
  function hole(g, id, x, y, size) {
    if (!ART[id]) return; const m = g.getTransform(), P = plate(id, near(size * (Math.hypot(m.a, m.b) || 1)), 0), key = id + '|hole|' + P.n; let e = flats.get(key);
    if (!e) { const cv = canvas(P.n, P.n), q = cv.getContext('2d'), a = tint(P.body, '#c9d6d8'), b = tint(P.body, '#dfe9e8'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-atop'; q.drawImage(b, 1.6 * P.s, 2 * P.s); drop(a, b); e = flats.put(key, { cv, all: [cv] }); }
    g.save(); g.translate(x, y); g.scale(size / BOX, size / BOX); g.rotate(WAY[id][0]); g.drawImage(e.cv, -SPAN / 2, -SPAN / 2, SPAN, SPAN); g.restore();
  }

  const urls = {};
  function url(id, size = 64, o = {}) { const px = Math.round(size * Math.min(2, window.devicePixelRatio || 1)), key = id + px + (o.wear || 0); if (!urls[key]) { const c = canvas(px * 1.3, px * 1.3), g = c.getContext('2d'); draw(g, id, px * 0.65, px * 0.65, px, o); urls[key] = c.toDataURL('image/png'); drop(c); } return urls[key]; }
  function img(id, size = 64, o) { const el = new Image(), w = size * 1.3; el.src = url(id, size, o); el.alt = ''; el.draggable = false; el.className = 'icon'; el.style.cssText = `width:${w}px;height:${w}px;max-width:none;margin:${-size * 0.15}px;pointer-events:none`; return el; }

  if (BT.Stage && BT.Stage.onResize) BT.Stage.onResize((v, lost) => { if (lost) BT.Stickers.clear(); });      // a phone may hand back every canvas empty
  /* paint them before anybody looks. Without a list of its own this does it now; with one (Ink.queue) it signs up on it */
  function warm(list, size, wear = 0) { const px = near(size * Math.min(2, window.devicePixelRatio || 1)), jobs = list.map((id) => () => { still(id, px, wearOf(wear), 0); }); if (Ink.queue) Ink.queue.push(...jobs); else jobs.forEach((j) => j()); }
  BT.Stickers = { draw, slap, warm, hole, url, img, press, ids, ART, WAY, SPAN, BOX, SLAP: 0.35, clear() { sheets.sweep(); flats.sweep(); drop(tmp); tmp = null; }, get held() { return sheets.held + flats.held; } };
})(window.BT = window.BT || {});
