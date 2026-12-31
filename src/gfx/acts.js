/* TIC TAC GO: BT.Acts, what a knickknack does when it does its work. Every one of them has half a second of its own.

     Acts.draw(g, id, x, y, size, u, { palette, big, seed, gone, t, spent })
        u goes from 0 to 1. At 0 and at 1 it is BT.Icons.draw to the pixel, so an act can be cut in and out of a shelf.
        big 0..1: how hard it hits (0.5). gone: at 1 nothing is left. Contraband is used once, so its acts end that way.
        The rest of the options go on to BT.Icons. Nothing leaves a box of 1.6 times the size, whatever big says.
     Acts.secs(id)   how long it wants, in seconds.
     Acts.again(id, t)   asked to act while it is t seconds into an act: the time to go on from. Not wound up yet, it goes on as it is.
                         Later than that it winds up once more, quickly. So six triggers in a row are six blows and not six false starts.
     Acts.warm(id)   cuts its paper and inks its strokes ahead of time (a few milliseconds, once), so that the first hit does not pay for it.
     Reduced motion: the held extreme, as a still.

   HOW AN ACT IS MADE. The picture is never painted again. It is the finished sprite, turned, squeezed and cut with scissors:
     cut('x,y x,y ...')   a piece of the 64 unit box of the icon. bit() draws it on a pivot of its own, but() everything else.
     S('Y', '...')        a stroke of ink that belongs to this one act: 'x,y,width ...' a brush, 'x,y! x,y' a cut shape.
     hit() beat() hop()   the timing: a breath the other way, the snap, one extreme that is held, home with an overshoot.
   The pivot is the joke. A pendulum hangs from its top, a stamp comes down on its foot, a ruler hums from the edge of the desk. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { form, brush, merge, clamp, lerp, outBack } = Ink, { sin, cos, min, max, abs, pow, hypot, PI } = Math, TAU = PI * 2;

  // the act on stage. One is drawn at a time, so its things simply lie here: canvas, sprite, inks, the moment, how strong, a little chance
  let g, cv, P, u = 0, k = 1, z = 0;

  // ---- when

  const at = (a, b) => clamp((u - a) / (b - a));                          // how far between two moments
  const soft = (t) => t * t * (3 - 2 * t), fall = (t) => t * t, rise = (t) => 1 - (1 - t) * (1 - t);
  /* the whole gesture: a breath the other way until a, there by b (1, and it quivers), held until c, home past the mark and back */
  function hit(a, b, c, back = 0.28, loose = 1.7) {
    if (u < a) return -back * sin(PI / 2 * u / a);
    if (u < b) { const t = (u - a) / (b - a); return lerp(-back, 1, t * t); }
    if (u < c) { const t = (u - b) / (c - b); return 1 + 0.14 * sin(PI * 3 * t) * (1 - t); }
    const t = (u - c) / (1 - c); return cos(PI * 1.5 * t) * pow(1 - t, loose);
  }
  const beat = (a, b) => { const t = at(a, b); return t <= 0 || t >= 1 ? 0 : sin(PI * pow(t, 0.55)); };        // up at once, down at leisure
  const hop = (a, b) => { const t = at(a, b); return 4 * t * (1 - t); };                                          // up and down like a ball
  const ring = (a, b, n) => { const t = at(a, b); return t <= 0 || t >= 1 ? 0 : sin(TAU * n * t) * (1 - t); };  // n swings that die away

  // ---- where

  const all = () => g.drawImage(cv, -48, -48, 96, 96);
  const edge = (s) => (abs(s) < 0.07 ? (s < 0 ? -0.07 : 0.07) : s);      // a coin seen from the side is a line, not nothing
  /* from here on everything hangs from (x, y): turned by a, sized sx by sy, moved by dx, dy */
  const hang = (x, y, a, sx = 1, sy = sx, dx = 0, dy = 0) => { g.translate(x + dx, y + dy); if (a) g.rotate(a); g.scale(edge(sx), edge(sy)); g.translate(-x, -y); };
  /* from here on everything is l times as long along the direction t, and w times as wide across it */
  const pull = (x, y, t, l, w = 1) => { g.translate(x, y); g.rotate(t); g.scale(edge(l), edge(w)); g.rotate(-t); g.translate(-x, -y); };

  const cut = (...list) => { const c = { list, a: null, b: null }; mine.push(c); return c; }, join = (...c) => cut(...c.flatMap((q) => q.list));
  /* a: the piece. b: all the rest, which keeps a hair of the piece so that no light falls through the cut */
  function way(c) {
    if (c.a) return c;
    c.a = new Path2D(); c.b = new Path2D(); c.b.rect(-64, -64, 128, 128);
    for (const s of c.list) {
      const q = Ink.pts(s); let x = 0, y = 0; for (const p of q) { x += p.x / q.length; y += p.y / q.length; }
      q.forEach((p, i) => { const l = 0.7 / (hypot(x - p.x, y - p.y) || 1), X = lerp(p.x, x, l), Y = lerp(p.y, y, l); if (i) { c.a.lineTo(p.x, p.y); c.b.lineTo(X, Y); } else { c.a.moveTo(p.x, p.y); c.b.moveTo(X, Y); } });
      c.a.closePath(); c.b.closePath();
    }
    return c;
  }
  const part = (c) => { g.save(); g.clip(way(c).a); all(); g.restore(); };
  const but = (c) => { g.save(); g.clip(way(c).b, 'evenodd'); all(); g.restore(); };
  const bit = (c, x, y, a = 0, sx = 1, sy = sx, dx = 0, dy = 0) => { g.save(); hang(x, y, a, sx, sy, dx, dy); g.clip(way(c).a); all(); g.restore(); };
  const hole = (c, col) => { g.fillStyle = ink(col); g.fill(way(c).a); };
  /* what is behind a piece of something round: the same place on the other side of it */
  const mirror = (c, x) => { g.save(); g.clip(way(c).a); g.translate(2 * x, 0); g.scale(-1, 1); all(); g.restore(); };
  /* a round lump under the skin: the picture, larger, in a circle */
  const lump = (x, y, r, s) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); hang(x, y, 0, s); all(); g.restore(); };
  /* the picture between two heights, moved sideways */
  const band = (y0, y1, dx) => { const s = cv.width / 96; g.drawImage(cv, 0, (y0 + 48) * s, cv.width, (y1 - y0) * s, dx - 48, y0, 96, y1 - y0); };
  /* the picture in n slices from y0 to y1, each as wide as wide(t) and pushed by push(t): waists, wobbles, heat */
  function jelly(x, y0, y1, n, wide, push) {
    const s = cv.width / 96, h = (y1 - y0) / n;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = wide ? wide(t) : 1, y = y0 + i * h, e = i < n - 1 ? 0.5 : 0; g.drawImage(cv, 0, (y + 48) * s, cv.width, (h + e) * s, x - (x + 48) * w + (push ? push(t) : 0), y, 96 * w, h + e); }
  }
  /* a springy strip w wide to either side: held at (x, y), lying along t, in n pieces of length d. Every joint gives by a */
  function bend(x, y, t, d, n, a, w) {
    g.save(); g.translate(x, y); g.rotate(t);
    for (let i = 0; i < n; i++) {
      if (i) { g.translate(i * d, 0); g.rotate(a); g.translate(-i * d, 0); }
      g.save(); g.beginPath(); g.rect(i ? i * d - 1.5 : -14, -w, (i < n - 1 ? d : 40) + (i ? 1.5 : 14), 2 * w); g.clip(); g.rotate(-t); g.translate(-x, -y); all(); g.restore();
    }
    g.restore();
  }

  // ---- ink that is not in the picture

  /* L light, H hot, Y accent, T deep, K ink: with ink behind them, and in a world without color all but the last are paper.
     D and G: deep and accent for a mark on something light. No ink behind those, and without color they are ink */
  const ink = (c) => (c === 'K' || P.mono && 'DG'.includes(c) ? P.ink : c === 'L' || P.mono ? P.light : c === 'H' ? P.hot : c === 'Y' || c === 'G' ? P.accent : P.deep);
  let seeds = 71000, mine = [];                // mine: what the next act on the list has brought along, so that it can be cut and inked ahead of time
  /* the ink behind a brush stroke: the same stroke, wider, and a little longer at both ends */
  function fat(s) {
    const q = Ink.pts(s), n = q.length - 1, end = (a, b) => { const l = 1.3 / (hypot(a.x - b.x, a.y - b.y) || 1); return [a.x + (a.x - b.x) * l, a.y + (a.y - b.y) * l]; }, A = end(q[0], q[1]), B = end(q[n], q[n - 1]);
    return q.map((p, i) => `${i ? i < n ? p.x : B[0] : A[0]},${i ? i < n ? p.y : B[1] : A[1]},${p.w + 3}`).join(' ');
  }
  function S(col, ...list) {
    const f = [], b = [];
    for (const s of list) {
      const seed = seeds += 7;
      if (/^\S+,\S+,/.test(s)) { f.push(brush(s, { step: 2, rough: 0.3, seed })); b.push(brush(fat(s), { step: 2, rough: 0.5, seed: seed + 1 })); }
      else { const q = form(s, { w: [1.3, 2.6], rough: 0.4, step: 2, seed }); f.push(q.inn); b.push(q.out); }
    }
    const m = { col, bare: 'KDG'.includes(col), f: merge(...f), b: merge(...b) }; mine.push(m); return m;
  }
  const put = (s, x, y, a = 0, sx = 1, sy = sx) => {
    if (abs(sx) < 0.03 || abs(sy) < 0.03) return;
    g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(sx, sy); if (!s.bare) s.b.fill(g, P.ink); s.f.fill(g, ink(s.col)); g.restore();
  };
  /* ink that flies: from (x, y) by dx, dy between the moments a and b, falling by drop. It leaves by getting small. Nothing here ever fades */
  const fly = (s, a, b, x, y, dx, dy, drop = 0, spin = 0, size = 1) => {
    const t = at(a, b); if (t <= 0 || t >= 1) return;
    const e = rise(t); put(s, x + (dx + z * 2) * e, y + dy * e + drop * t * t, spin * t, size * k * (t < 0.2 ? 0.5 + t * 3 : t < 0.55 ? 1.1 : 1.1 * (1 - fall((t - 0.55) / 0.45))));
  };
  /* ink that is suddenly there and holds: marks around a blow */
  const flash = (s, a, b, x, y, r = 0, size = 1) => { const t = at(a, b); if (t > 0 && t < 1) put(s, x, y, r, size * k * (t < 0.25 ? 0.6 + 1.7 * t : t < 0.6 ? 1.025 : 1.025 * (1 - fall((t - 0.6) / 0.4)))); };
  /* corners given in the frame the picture was painted in (FIT in the art files: scale, nudge; then its turn; then the place and turn of a part) */
  const from = (s, dx, dy, r = 0, X = 0, Y = 0, a = 0) => (str) => str.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, p, q) => {
    const x = X + p * cos(a) - q * sin(a), y = Y + p * sin(a) + q * cos(a); return (dx + s * (x * cos(r) - y * sin(r))).toFixed(2) + ',' + (dy + s * (x * sin(r) + y * cos(r))).toFixed(2);
  });

  const ACT = {};
  /* id, seconds, the moment that stands for all of it when nothing may move, the act. once: it does not survive it */
  const add = (id, secs, peak, fn, once = false) => { ACT[id] = { secs, peak, fn, once, kit: mine, cuts: mine.some((q) => q.list) }; mine = []; };
  /* an act that cuts its picture in pieces knows where they lie in the old one (icons-*.js). A new one (BT.Things) keeps every act that moves it as a whole, and hops where it would be cut */
  const actOf = (id) => { const a = ACT[id]; return !a || (a.cuts && BT.Things && BT.Things[id]) ? ACT[''] : a; };

  // ============================================================ the commons

  { // two turns of the crank, a shorter pencil, shavings everywhere
    const CRANK = cut('24,-36 46,-36 46,13 24,13'), PENCIL = cut('-45,-15 -28,-14 3,-4 4,3 -3,7 -28,6 -45,4'), CURL = S('Y', '-7,4,1.4 -5,-3,5 2,-6,5.6 7,-1,4 3,4,1.2');
    add('sharpener', 0.48, 0.42, () => {
      const busy = sin(PI * at(0.06, 0.9)), r = sin(u * 66) * busy * k, w = TAU * 2 * soft(at(0.12, 0.82)) - 0.7 * sin(PI * at(0, 0.24)) + 0.4 * sin(PI * at(0.8, 1));
      hang(0, 36, 0.035 * r, 1 + 0.07 * busy * k, 1 - 0.09 * busy * k);
      but(CRANK); bit(CRANK, 25, 4, 0, 1 + 0.16 * sin(w), cos(w)); bit(PENCIL, 0, 0, 0, 1, 1, 4 * busy * k + 1.4 * r, 0.6 * r);
      fly(CURL, 0.16, 0.58, -6, 14, -26, 6, 16, -4); fly(CURL, 0.34, 0.78, -8, -12, -26, -20, 30, 5, 0.85); fly(CURL, 0.5, 0.94, 2, 18, -10, 6, 16, 3, 0.9);
    });
  }
  { // somebody has knocked on the bottom of it: up it goes, and crumbs of every color with it
    const RED = S('H', '-3.6,-5! 0,-9! 3.6,-5! 3.6,8! -3.6,8!'), GOLD = S('Y', '-3.6,-5! 0,-9! 3.6,-5! 3.6,8! -3.6,8!'), CRUMB = S('L', '-3,-2! 2,-3.4! 3.4,2! -2,3!');
    add('crayonBox', 0.48, 0.42, () => {
      const p = hit(0.18, 0.32, 0.62) * k, q = max(0, p);
      fly(RED, 0.2, 0.84, -4, -26, -20, -20, 34, -3.4, 0.9); fly(GOLD, 0.24, 0.92, 9, -26, 22, -18, 36, 3.6, 0.9); fly(CRUMB, 0.3, 0.9, 2, -28, 5, -20, 26, 4);
      hang(0, 38, 0.09 * sin(TAU * 1.5 * at(0.26, 0.9)) * k, 1 - 0.1 * p, 1 + 0.12 * p, 0, -5 * q); all();
    });
  }
  { // squeezed from below: the glue stands up, and one thread of it will not let go
    const GLUE = cut('-36,-28 -36,-48 46,-48 46,-5 18,-13 -11,-21.5'), THREAD = S('L', '0,0,5 4,-7,2.4 12,-10,1.7 19,-6,2.4 23,2,6');
    add('gluestick', 0.42, 0.46, () => {
      const p = hit(0.2, 0.32, 0.62) * k, q = max(0, p), d = 19 * (1 + 1.15 * p);
      hang(-9, 36, -0.13 * p); pull(-9, 34, -1.31, 1 - 0.23 * p, 1 + 0.2 * p);
      but(GLUE); put(THREAD, 3 + 0.26 * d, -17 - 0.97 * d, 0.2, q);
      g.save(); pull(3, -17, -1.31, 1 + 1.15 * p, 1 + 0.16 * q); part(GLUE); g.restore();
    });
  }
  { // chest out, and the badge goes round
    const BADGE = cut('0,-19 4.6,-9 16,-7 8.4,1.4 12.4,13 1,6.6 -10,15 -7.6,3 -16,-6 -5.4,-8.6'), SHINE = S('L', '16,-22,1 20,-28,4 24,-33,1', '27,9,1 34,11,4 40,14,1', '1,28,1 1,34,4 2,40,1', '-27,9,1 -34,12,4 -40,14,1', '-16,-22,1 -20,-28,4 -23,-33,1');
    add('sash', 0.42, 0.5, () => {
      const p = hit(0.16, 0.28, 0.64, 0.5) * k;
      hang(0, 36, 0, 1 + 0.15 * p, 1 + 0.05 * p - 0.12 * beat(0.33, 0.5) * k, 0, -7 * hop(0.12, 0.35) * k);
      all(); hole(BADGE, 'K'); flash(SHINE, 0.26, 0.86, 0, -1, 0, 0.94); bit(BADGE, 0, -1, TAU * soft(at(0.14, 0.6)), 1 + 0.6 * max(p, -0.4));
    });
  }
  { // rocks back on its corner, lands square, and both arrows go as far as they can
    const UP = cut('-20,-42 2,-42 2,-20 -3,-18 -3,3 -12,13.5 -16,8 -14,-20 -20,-22'), OVER = cut('-12,13.5 -3,3 21,4 21,-6 44,3 44,8 24,17.4 8,14.6'), BOTH = join(UP, OVER), SQUARE = S('L', '-9,-7,3.4 6,-7.4,4.4', '6,-7,4.4 6.4,8,3.4');
    add('straightedge', 0.36, 0.46, () => {
      const p = hit(0.22, 0.3, 0.64, 0.6) * k, q = max(0, p);
      hang(-25, 31, min(0, p) * 0.32, 1, 1 - 0.06 * q);
      but(BOTH); bit(UP, -9, 9, 0, 1 + 0.12 * q, 1 + (p < 0 ? 0.7 : 0.22) * p); bit(OVER, -9, 9, 0, 1 + (p < 0 ? 0.7 : 0.15) * p, 1 + 0.12 * q); put(SQUARE, 8, -8, 0, q);
    });
  }
  { // the four of them let go one after the other and bite back all at once
    const TL = cut('-38,-36 -5,-34 -26,-1 -33,1 -38,-6'), TR = cut('2,-34 34,-39 35,-9 27,-6'), BR = cut('10,28 37,4 43,8 43,36 28,37 14,34'), BL = cut('-36,37 -31,4 -25,4 -1,32 -4,37'), TABS = join(TL, TR, BR, BL);
    const BITE = S('Y', '-34,-31,1 -39,-35,4 -43,-39,1', '34,-31,1 39,-35,4 43,-39,1', '34,31,1 39,35,4 43,39,1', '-34,31,1 -39,35,4 -43,39,1');
    add('cornerTabs', 0.48, 0.56, () => {
      const shut = 1 - fall(at(0.62, 0.71)), b = beat(0.69, 1) * k, o = (a) => outBack(at(a, a + 0.15)) * shut * k * 8, a = o(0.06), c = o(0.16), d = o(0.26), e = o(0.36);
      hang(2, 1, 0, 1 - 0.15 * b);
      but(TABS); bit(TL, -20, -18, -0.04 * a, 1, 1, -a, -a); bit(TR, 20, -20, 0.04 * c, 1, 1, c, -c); bit(BR, 28, 22, -0.04 * d, 1, 1, d * 0.8, d); bit(BL, -20, 22, 0.04 * e, 1, 1, -e, e);
      flash(BITE, 0.69, 0.99, 2, 1, 0, 1.1);
    });
  }
  { // out, back into the same hole, and it hums
    const ARROW = cut('0,3 -1,-3 13,-20 13,-38 24,-41 28,-26 42,-20 40,-14 26,-9 20,-12 5,3'), CRACK = S('K', '0,0,3.4 -7,-5,2.4 -9,-13,1.6 -15,-17,.4', '0,1,3.4 -6,7,2.2 -15,8,.4', '1,1,3.4 5,8,2.2 3,14,1.6 7,20,.4');
    add('bullseye', 0.48, 0.32, () => {
      const out = rise(at(0, 0.2)) * (1 - fall(at(0.2, 0.27))) * 12 * k, b = u < 0.27 ? 0 : pow(1 - at(0.27, 1), 1.8) * k, w = sin(TAU * 4.5 * at(0.27, 1)) * b;
      hang(0, 0, 0, 1, 1, -6 * b, 6 * b); pull(-3, 4, -0.82, 1 - 0.18 * b, 1 + 0.09 * b);
      all(); mirror(ARROW, -3); put(CRACK, -2, 2, 0, min(1.1, 1.6 * b)); bit(ARROW, 2, 0, 0.34 * w, 1, 1, 0.69 * out, -0.72 * out);
    });
  }
  { // knock knock. It looks like you are drawing a line
    const EYES = cut('-22,-29 -2,-31 4,-29 21,-27 21,-2 6,0 -2,-2 -20,0'), KNOCK = S('L', '-3,-7,1 -5,-13,4 -6,-18,1', '-8,-2,1 -14,-5,4.4 -19,-8,1', '-9,5,1 -15,6,4 -20,6,1');
    add('paperclip', 0.5, 0.52, () => {
      const p = (beat(0.12, 0.42) + beat(0.42, 0.86) - 0.45 * sin(PI * at(0, 0.14))) * k;
      g.save(); hang(0, 38, -0.24 * p, 1 + 0.06 * p, 1 + 0.06 * p, 5 * p); all(); bit(EYES, 0, -13, 0, 1 + 0.24 * max(0, p)); g.restore(); flash(KNOCK, 0.15, 0.36, -31, -30, 0, 0.85); flash(KNOCK, 0.45, 0.8, -31, -30, 0, 0.95);
    });
  }
  { // it knows something about you
    const EYE = cut('-.5,-10 5,-11.5 10,-9 10,1 4,3 -1,1'), WINK = S('K', '-5,-2,1.2 -1,2,3.4 6,-1,1'), GLINT = S('L', '0,-12! 2.4,-2.4! 12,0! 2.4,2.4! 0,12! -2.4,2.4! -12,0! -2.4,-2.4!');
    add('stickerStar', 0.44, 0.46, () => {
      const p = hit(0.18, 0.28, 0.66, 0.5) * k, q = max(0, p);
      hang(0, 32, 0.2 * p, 1 + 0.12 * p, 1 + 0.12 * p, -2 * q, -2 * q); all();
      if (u > 0.2 && u < 0.76) { hole(EYE, 'Y'); put(WINK, 4.6, -4, -0.15); }
      put(GLINT, 21, -21, 0.9 * u, 0.85 * q);
    });
  }
  { // somebody lives there, and looks both ways
    const LEAF = cut('4,-13 3,-24 14,-41 36,-42 36,-16 14,-11'), WORM = cut('-14,-1 -13,-5 -8,-8.4 0,-8.4 3,-5 5,2 8.4,9 5,13 0,10 -3,4.4 -8,3.6 -13,3'), WHO = S('L', '-3,-2,1 -6,-7,3.6 -8,-12,1', '3,-3,1 4,-9,3.6 4,-14,1');
    add('apple', 0.5, 0.5, () => {
      const p = hit(0.2, 0.3, 0.68, 0.6) * k, q = max(0, p), look = ring(0.34, 0.8, 1.5);
      hang(0, 37, -0.06 * p, 1 - 0.08 * p, 1 + 0.05 * p + 0.06 * min(0, p));
      but(LEAF); bit(LEAF, 5, -17, 0.5 * p, 1, 1 - 0.1 * q); g.save(); hang(6, 10, 0.5 * look * q); pull(6, 10, -2.45, 1 + 0.95 * q, 1 + 0.5 * q); part(WORM); g.restore();
      flash(WHO, 0.3, 0.8, -20, -20, -0.5);
    });
  }
  { // out of the pocket and back into it, one after the other
    const PALE = cut('-36,-16 -32,-28 -22,-35 -10,-33 -1,-24 1,-15.5 -9,-15 -17,-11 -23,-4 -26,1 -33,-6'), RED = cut('-3,-29 4,-37 15,-40 26,-36 33,-24 32,-12 24,-4 20,-8 12,-14 4,-16 -3,-16'), KNOB = cut('23,13 31,16 35,25 31,34 23,37 14,33 14,28 17,22 19,15'), THREE = join(PALE, RED, KNOB);
    const CLINK = S('L', '-6,2,1 -10,-3,3.6 -13,-8,1', '0,0,1 0,-6,4 1,-11,1', '6,2,1 10,-3,3.6 13,-7,1');
    add('looseChange', 0.5, 0.36, () => {
      const a = hop(0.04, 0.44) * k, b = hop(0.16, 0.6) * k, c = hop(0.3, 0.8) * k, w = TAU * soft(at(0.3, 0.8));
      const back = (q, col, x, y, dy, s, t) => { g.save(); hang(x, y, t, s, 1, 0, dy); g.fillStyle = P.ink; g.beginPath(); g.arc(x, y, 17.4, 0, TAU); g.fill(); g.fillStyle = ink(col); g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill(); part(q); g.restore(); };
      back(PALE, 'L', -18, -16, -11 * a, 1, -0.7 * a); back(RED, 'H', 14, -20, -10 * b, cos(TAU * soft(at(0.16, 0.6))), 0);
      g.save(); hang(-2, 34, 0, 1, 1 - 0.12 * beat(0.8, 1) * k, 0, -8 * c); hang(-2, 10, 0, cos(w), 1); but(THREE); g.restore();
      bit(KNOB, 23, 25, TAU * soft(at(0.08, 0.9)), 1, 1, 5 * sin(TAU * at(0.08, 0.9)) * k, -3 * hop(0.5, 0.74)); flash(CLINK, 0.3, 0.6, 0, -33);
    });
  }
  { // bigger. Bigger. Oh
    const BALL = cut('-6,-10 -4,-28 42,-28 42,38 -4,38 -8,14 -3,8 -3,-4'), LIPS = cut('-19,-7 -8,-11 -2,-4 -2,9 -8,14 -18,13'), BOTH = join(BALL, LIPS), DROP = S('H', '0,-5! 3.6,1 2.4,5 -2.4,5 -3.6,1');
    const SPLAT = S('H', '0,-32! 5,-14! 20,-27! 14,-8! 33,-7! 16,3! 29,20! 10,12! 6,31! -3,14! -17,23! -12,6! -23,0! -13,-6! -17,-22! -5,-12!');
    add('gum', 0.5, 0.42, () => {
      const s = u < 0.12 ? 1 - 0.16 * sin(PI / 2 * u / 0.12) : u < 0.5 ? lerp(0.84, 1 + 0.27 * k, outBack(at(0.12, 0.34))) + 0.025 * sin(u * 90) * at(0.34, 0.5) : u < 0.66 ? 0 : outBack(at(0.66, 0.97)), b = beat(0.5, 0.98) * k, puffed = at(0.1, 0.3) * (1 - at(0.5, 0.54));
      hang(-28, 36, -0.12 * b, 1 + 0.03 * puffed, 1 + 0.03 * puffed, -8 * puffed); but(BOTH); if (s > 0.03) bit(BALL, -9, 3, 0, s); bit(LIPS, -18, 3, 0, 1 + 0.2 * puffed - 0.2 * b, 1 + 0.12 * puffed);
      if (u > 0.5 && u < 0.72) put(SPLAT, 11, 3, 0.2, (u < 0.62 ? 0.75 + 0.35 * rise(at(0.5, 0.57)) : 1.1 * (1 - fall(at(0.62, 0.72)))) * k);
      fly(DROP, 0.52, 0.9, 20, -10, 18, -22, 22, 1); fly(DROP, 0.52, 0.86, 18, 14, 20, 6, 18, -1); fly(DROP, 0.52, 0.94, 0, 20, -4, 4, 20, 0, 1.2);
    });
  }
  { // wrung out, and round again
    const LEFT = cut('-43,-21 -20,-21 -17,-8 -19,6 -23,31 -43,31'), RIGHT = cut('43,-31 22,-31 17,-10 19,4 21,17 43,17'), WINGS = join(LEFT, RIGHT), CRISP = S('L', '-8,-3,1 -4,2,3.4 0,-3,3.6 4,2,3.4 8,-3,1');
    add('candyWrapper', 0.42, 0.42, () => {
      const p = hit(0.14, 0.3, 0.6, 0.25, 1.4) * k, w = TAU * soft(at(0.08, 0.66)), s = 2.4 * sin(w);
      g.save(); hang(1, 1, 0, 1 + 0.12 * p, 1 - 0.36 * p); but(WINGS); g.restore();
      bit(LEFT, -18, 3, 0, 1 + 0.14 * p, cos(w), -2 * p, s); bit(RIGHT, 19, -4, 0, 1 + 0.14 * p, cos(w), 2 * p, -s); flash(CRISP, 0.2, 0.66, -25, -26, -0.3); flash(CRISP, 0.28, 0.74, 26, 24, -0.3);
    });
  }
  { // somebody leans on the button, and the hand goes backwards
    const CAP = cut('-9,-41 18,-41 18,-27 -6,-26'), SLICE = cut('-2,5 -1.4,-13 8,-12 16,-5 18.6,7 14,17.6 7,14'), WINDS = S('L', '4,-7,1 -3,0,4.2 5,7,1', '13,-7,1 6,0,4.2 14,7,1');
    add('stopwatch', 0.46, 0.46, () => {
      const p = hit(0.12, 0.2, 0.7, 0.3) * k, w = -TAU * soft(at(0.16, 0.74));
      hang(0, 34, 0.07 * sin(TAU * 1.5 * at(0.2, 0.9)) * k, 1 + 0.1 * p, 1 - 0.12 * p);
      but(CAP); bit(CAP, 4, -27, 0, 1, 1, 0, 6 * p); hole(SLICE, 'L'); bit(SLICE, -0.6, 6.3, w); flash(WINDS, 0.2, 0.8, -37, 14, 0, 0.8);
    });
  }
  { // whoosh
    const FIRE = cut('-34,-8 -25,-3 -20,-1 -16,10 -8,-8 -3,0 2,-14 9,-10 9,4 14,6 18,-8 27,2 36,20 36,41 -34,41'), PAGE = cut('-28,-43 24,-43 25,-11 -27,-11'), BOTH = join(FIRE, PAGE), EMBER = S('Y', '0,-6! 3.4,0! 0,6! -3.4,0!'), SHEET = S('L', '-22.6,-14! 18.6,-15! 20,12! -20,13!');
    add('warmup', 0.46, 0.46, () => {
      const p = hit(0.2, 0.31, 0.66, 0.55, 1.4) * k, q = max(0, p), lick = sin(u * 48);
      but(BOTH); g.save(); hang(-2, -10, -0.16 * q, 1, 1, 1 * q, -6 * q); put(SHEET, 0, 0); part(PAGE); g.restore();
      g.save(); g.transform(1, 0, -0.09 * lick * abs(p), 1, 0.09 * lick * abs(p) * 38, 0); bit(FIRE, 1, 38, 0, 1 + 0.07 * p, 1 + 0.5 * p); g.restore();
      fly(EMBER, 0.28, 0.72, -16, -18, -8, -20, 0, 0.6); fly(EMBER, 0.34, 0.84, 14, -20, 10, -20, 0, -0.6, 0.8); fly(EMBER, 0.42, 0.94, 26, -8, 8, -26, 0, 0.5, 0.9);
    });
  }
  { // sat on
    const NOZZLE = cut('7,-6 5,-16 10,-31 20,-40 43,-40 43,-8 30,-7 18,-2'), GUST = S('L', '0,3,1 6,-2,6 13,-1,5 20,-6,1.4', '1,-6,1 6,-10,4.4 13,-13,1');
    add('whoopee', 0.48, 0.4, () => {
      const p = hit(0.18, 0.26, 0.64, 0.4, 1.3) * k, q = max(0, p), flap = sin(u * 74) * q;
      g.save(); hang(-8, 37, 0, 1 + 0.19 * p, 1 - 0.46 * p); but(NOZZLE); g.restore();
      bit(NOZZLE, 9, -8, 0.3 * q + 0.34 * flap, 1 + 0.12 * q, 1 + 0.12 * q, -1 * q, 21 * p); flash(GUST, 0.26, 0.5, 22, -12, -0.4 + 0.2 * flap, 1.1); flash(GUST, 0.46, 0.76, 20, -14, -0.7 + 0.2 * flap, 1.1);
    });
  }

  // ============================================================ the pencil case

  { // another one for the drawer: it puffs itself up, both tails fly out, and it sinks back into the lapel with a sigh
    const F = from(1, 0, 0, -0.07), LEFT = cut(F('-6,8 -3,24 -1,29 -6,36 -16,42 -34,37 -34,22 -26,4')), RIGHT = cut(F('4,8 10,46 32,46 34,26 26,4')), ROSE = cut(F(Array.from({ length: 16 }, (_, i) => `${(Math.cos(i / 16 * TAU) * 33.5).toFixed(1)},${(-8 + Math.sin(i / 16 * TAU) * 33.5).toFixed(1)}`).join(' '))), SIGH = S('L', '-6,3,1 -4,-3,4 2,-4,4.6 5,1,3.6 1,3,1.6');
    add('ribbon', 0.5, 0.4, () => {
      const p = hit(0.2, 0.28, 0.58, 0.5, 1.4) * k, q = max(0, p), f = sin(u * 46) * 0.12 * q;
      bit(RIGHT, 12, 10, -0.62 * p + f, 1, 1 + 0.12 * q); bit(LEFT, -13, 10, 0.66 * p - f, 1, 1 + 0.12 * q); bit(ROSE, 0, -8, 0.1 * p + ring(0.3, 0.6, 2) * 0.08, 1 + 0.17 * p, 1 + 0.17 * p, 0, -2 * q);
      fly(SIGH, 0.56, 0.96, 14, 2, 15, -9, 0, 0.5, 1);
    });
  }
  { // the loose end lets go of the skin and slaps down again. In between he has bitten somebody
    const F = from(1, 0, 0, -0.32), END = cut(F('23,-24 36,-40 54,-36 56,-10 47,8 38,11 30,14 24,14 24,2')), BITE = S('H', '-2,-7,1 1,0,4 -1,7,1'), TOOTH = S('L', '-3,-4! 3.4,-4! 0,5!');
    add('bandaid', 0.48, 0.36, () => {
      const p = hit(0.2, 0.27, 0.56, 0.5, 1.4) * k, q = max(0, p), jaw = q * (1 + 0.16 * sin(u * 80));
      g.save(); hang(-20, 10, -0.05 * p, 1 + 0.05 * q, 1 - 0.05 * q); but(END); lump(-1, 0.8, 16, 1 + 0.42 * jaw); g.restore(); bit(END, 23, -8, -0.75 * q + 0.25 * min(0, p) * -1, 1 + 0.06 * q);
      flash(BITE, 0.26, 0.5, 24, -26, -0.9, 1.1); flash(BITE, 0.26, 0.5, 3, -30, -1.7, 1); fly(TOOTH, 0.27, 0.8, 12, -16, 20, -14, 26, 7, 1);
    });
  }

  { // over it goes, down into the paper, and it hums
    const HOLES = S('L', '-10,0,1 -15,-4,4 -21,-5,1', '10,0,1 15,-4,4 21,-5,1', '-1,2,1 0,6,3.6 1,9,1');
    add('fork', 0.5, 0.42, () => {
      const w = PI * soft(at(0.1, 0.27)) + PI * soft(at(0.7, 0.95)) - 0.35 * sin(PI * at(0, 0.16)), down = fall(at(0.23, 0.31)) * (1 - soft(at(0.68, 0.8)));
      flash(HOLES, 0.3, 0.66, -12, 40, 0, 0.9);
      hang(0, 0, w, 1, 1 + 0.12 * hop(0.2, 0.32), 0, (-7 * hop(0.06, 0.32) + 8 * down - 5 * hop(0.7, 0.95)) * k); hang(12, -32, 0.24 * ring(0.31, 0.72, 4) * k); all();
    });
  }
  { // rub, rub, rub
    const RUBBER = cut('18,-43 28,-42 50,-18 48,-2 4,24 -4,20 -11,17 -23,-4 -22,-14'), SMEAR = S('L', '-16,-3,1 -4,-5,4.6 10,-4,4 19,-6,1', '-12,4,1 0,3,3.4 12,4,.8'), CRUMB = S('H', '-4,1 -2,-3 3,-3 4.4,1 1,3.4');
    add('eraser', 0.48, 0.36, () => {
      const e = soft(at(0.08, 0.18)) * (1 - soft(at(0.76, 0.98))), w = sin(TAU * 3 * at(0.12, 0.8)) * e * k, lift = sin(PI * at(0, 0.18));
      but(RUBBER); put(SMEAR, -12 + 3 * w, 25, -0.1, e, e * (0.7 + 0.3 * abs(w)));
      bit(RUBBER, -8, 14, 0.13 * w - 0.12 * lift, 1 + 0.05 * abs(w), 1, 9.5 * w - 5 * e, 3 * e - 3 * w - 4 * lift);
      fly(CRUMB, 0.2, 0.6, 4, 24, 26, -8, 22, 5); fly(CRUMB, 0.36, 0.76, -14, 24, -22, -6, 20, -5, 0.9); fly(CRUMB, 0.5, 0.94, 6, 26, 30, -14, 26, 4, 0.8);
    });
  }
  { // come here
    const ECKS = cut('-15,11 -9,9 1,8 3,16 1,30 -8,32 -18,30 -22,22 -20,15'), TUG = S('L', '-8,3,1 0,-2,4.4 8,3,1', '-6,-6,1 0,-10,3.4 6,-6,1');
    add('magnet', 0.44, 0.48, () => {
      const p = hit(0.2, 0.3, 0.68, 0.4) * k, q = max(0, p), jam = sin(u * 74) * q;
      flash(TUG, 0.04, 0.32, -5, 10, 0.45, 0.9);
      g.save(); hang(0, -34, 0.16 * p + 0.03 * jam, 1 - 0.05 * p, 1 + 0.05 * p, 0, 5 * p); but(ECKS); g.restore();
      bit(ECKS, -9, 20, -1.1 * p + 0.06 * jam, 1 + 0.15 * q, 1 + 0.15 * q, 8 * p, -17 * p);
    });
  }
  { // twice round on its needle, and the circle is closed
    const ARC = cut('-36,11 -29,11 -24,28 -16,33 10,33 21,28 29,11 38,11 37,27 20,39 -4,43 -26,39 -36,27'), ROUND = S('H', '33,17,2.4 23,9,5 3,5,6 -19,9,5 -33,17,2.4');
    add('compass', 0.5, 0.58, () => {
      const w = TAU * 2 * soft(at(0.12, 0.8)) - 0.8 * sin(PI * at(0, 0.22)), p = sin(PI * at(0.06, 0.94)) * k, r = soft(at(0.2, 0.46)) * (1 - soft(at(0.78, 0.98)));
      g.save(); hang(33, 16, 0, r, 1); if (r > 0.02) put(ROUND, 0, 0, 0, 1, 1); g.restore();
      bit(ARC, 0, 38, 0, 1 + 0.17 * p, 1 + 0.1 * p); hang(-2, 34, 0, cos(w), 1 + 0.06 * p, 0, -3 * p); but(ARC);
    });
  }
  { // like in the old films
    const TRAIL = S('H', '-31,14,1 -34,-4,4 -26,-22,6 -10,-33,5 8,-34,1.4', '31,-14,1 34,4,4 26,22,6 10,33,5 -8,34,1.4'), TAP = S('L', '-7,0,1 -13,-3,3.6 -19,-3,1', '7,0,1 13,-3,3.6 19,-3,1');
    add('candycane', 0.48, 0.7, () => {
      const w = TAU * soft(at(0.12, 0.52)) - 0.5 * sin(PI * at(0, 0.24)), b = beat(0.5, 0.74) * k, lean = beat(0.54, 1) * k, e = sin(PI * at(0.16, 0.52));
      if (e > 0.05) put(TRAIL, 2, 0, w - 0.5, k, k * (0.4 + 0.6 * e));
      flash(TAP, 0.51, 0.84, 7, 39); hang(8, 38, 0.24 * lean, 1 + 0.16 * b, 1 - 0.2 * b); hang(2, 0, w, 1, 1, 0, -6 * hop(0.08, 0.54) * k); all();
    });
  }
  { // click. And down
    const LINE = cut('-38,25 -17,31 0,27 28,26 28,42 -38,42'), KNOB = cut('8,-31 10,-40 19,-42 23,-34 17,-26'), BOTH = join(LINE, KNOB), POOL = S('H', '-12,0 -9,-6 -1,-8 9,-6 15,0 9,6 -1,7 -10,5');
    add('ballpoint', 0.42, 0.5, () => {
      const p = hit(0.26, 0.35, 0.7, 0.45) * k, q = max(0, p), click = beat(0.02, 0.3) * 0.8 + q * 0.7;
      bit(LINE, -22, 33, 0, 1 + 0.1 * q, 1 + 0.3 * q); put(POOL, -20, 33, 0, 1.15 * q);
      pull(-22, 30, -0.92, 1 - 0.24 * p, 1 + 0.17 * p); but(BOTH); bit(KNOB, 0, 0, 0, 1, 1, -4.4 * click, 5.8 * click);
    });
  }
  { // it was only sleeping
    const HAND = cut('-20,-44 22,-44 22,-21 -20,-21'), EYES = cut('-19,13 18,13 18,31 -19,31'), DRIP = S('T', '0,-6! 3.8,1 2.8,5.4 -2.8,5.4 -3.8,1');
    add('inkwell', 0.48, 0.46, () => {
      const p = hit(0.2, 0.3, 0.66, 0.6, 1.4) * k, q = max(0, p), blink = 1 - 0.85 * beat(0.02, 0.22) - 0.8 * beat(0.76, 0.96);
      hang(0, 38, 0.13 * sin(TAU * 2 * at(0.2, 0.86)) * k, 1 - 0.1 * p, 1 + 0.02 * p + 0.1 * min(0, p));
      but(HAND); bit(HAND, 1, -21, 0.1 * sin(u * 34) * q, 1 + 0.35 * q, 1 + 0.34 * p); hole(EYES, 'K'); bit(EYES, -1, 22, 0, 1 + 0.32 * q, (1 + 0.55 * q) * blink);
      fly(DRIP, 0.3, 0.82, -12, -30, -22, -10, 40, 0.4); fly(DRIP, 0.34, 0.92, 14, -30, 22, -6, 46, -0.4, 0.8);
    });
  }
  { // lift a corner: there it is again
    const TOP = cut('-42,-46 36,-46 36,-12 28,-9 17,-3 2,21 -4,26.5 -42,26'), COPY = cut('4,14 14,9 27,12 26,33 5,34'), UNDER = S('L', '-14,-17! 30,-11! 28.4,38! -16,32!'), FRESH = S('D', '-6,-7,3 0,0,5.4 6,7,3', '6,-7,3 0,0,5 -7,7,3');
    add('carbon', 0.46, 0.5, () => {
      const p = hit(0.16, 0.32, 0.66, 0.22) * k, q = max(0, p);
      but(TOP); if (q > 0.04) put(UNDER, 0, 0); bit(COPY, 15, 22, 0.2 * q, 1 + 0.35 * beat(0.3, 0.66)); put(FRESH, 1, -1, 0.1, outBack(at(0.34, 0.5)) * min(1, 2 * q));
      hang(-34, -8, 0, 1 - 0.6 * p, 1 + 0.07 * p); g.transform(1, -0.12 * q, 0, 1, 0, -0.12 * q * 34); part(TOP);
    });
  }
  { // in at the top, hot, out at the bottom
    const PAGE = cut('-26,-46 24,-46 24,-8.5 -26,-8.5'), OUT = cut('-42,20.5 22,20.5 24,42 -42,42'), BOTH = join(PAGE, OUT), STEAM = S('L', '0,3,1.4 -4,-2,4 2,-8,4 -3,-14,1');
    add('laminator', 0.48, 0.48, () => {
      const p = hit(0.18, 0.36, 0.68, 0.3) * k, q = max(0, p), hum = sin(u * 84) * q;
      flash(STEAM, 0.3, 0.72, -31, -14, 0.2 * hum); flash(STEAM, 0.38, 0.82, 33, -12, -0.2 * hum); hang(0, 38, 0, 1 + 0.09 * p, 1 - 0.09 * p, 0.9 * hum);
      g.save(); g.clip(way(PAGE).a); if (p < 0) hang(-2, -8.5, 0, 1, 1 - 0.5 * p); else g.translate(0, 21 * p); part(PAGE); g.restore();
      but(BOTH); bit(OUT, -8, 21, 0, 1 + 0.05 * q, 1 + (p < 0 ? 0.6 : 0.42) * p);
    });
  }
  { // three beats of the wing and a tap
    const WL = cut('-43,-41 -11,-41 -13,-18 -17,-4 -20,4 -25,3 -33,9 -43,8'), WR = cut('43,-39 13,-39 14,-18 17,-4 18,14 43,12'), WAND = cut('-33,9 -24,4 -9,11 -9,24 -19,30 -24,37 -33,37'), MOVES = join(WL, WR, WAND), DUST = S('Y', '0,-6! 1.6,-1.6! 6,0! 1.6,1.6! 0,6! -1.6,1.6! -6,0! -1.6,-1.6!');
    add('toothFairy', 0.5, 0.56, () => {
      const e = sin(PI * at(0.04, 0.96)), f = sin(TAU * 3 * at(0.02, 0.92)) * e * k, p = hit(0.34, 0.44, 0.74, 0.6) * k;
      hang(0, 0, 0, 1, 1, 0, -7 * e * k + 2.2 * f); but(MOVES);
      bit(WL, -14, -6, 0.42 * f, 1 - 0.22 * abs(f)); bit(WR, 15, -6, -0.42 * f, 1 - 0.22 * abs(f)); bit(WAND, -27, 34, 0.55 * p, 1 + 0.14 * max(0, p));
      fly(DUST, 0.44, 0.8, -12, 6, -22, -12, 18, 2); fly(DUST, 0.46, 0.9, -10, 8, -2, -20, 34, -2, 0.8); fly(DUST, 0.5, 0.98, -14, 12, -20, 8, 18, 2, 0.7);
    });
  }
  { // turned over in the lock, while the tag has a swing
    const TAG = cut('4,3 9,1 32,8 47,10 47,47 0,47 -7,34 -4,12 1,4'), CLUNK = S('L', '3,-6,1 8,-10,4 13,-12,1', '6,2,1 12,1,4 18,2,1');
    add('vendingKey', 0.48, 0.42, () => {
      const p = hit(0.14, 0.24, 0.66, 0.6) * k, c = cos(PI * soft(at(0.2, 0.32)) + PI * soft(at(0.68, 0.84)));
      hang(0, 0, 0, 1, 1, 4 * p, -3.4 * p); g.save(); pull(-12, 5, -0.64, 1, c); but(TAG); g.restore(); bit(TAG, 3, 7, (0.35 * min(0, p) + 0.95 * ring(0.22, 1, 2.5)) * k); flash(CLUNK, 0.3, 0.66, 30, -26, 0, 0.9);
    });
  }
  { // it wants to know what you put in there
    const COIN = cut('-13,-46 21,-46 21,-15.5 -8.4,-15.5 -8.4,-21 -13,-27'), RATTLE = S('L', '0,-9,1 4,0,4.4 0,9,1', '7,-6,1 10,0,3.4 7,6,1');
    add('piggyBank', 0.5, 0.5, () => {
      const c = -5 * sin(PI * at(0, 0.12)) + 27 * fall(at(0.1, 0.22)) * (1 - outBack(at(0.8, 0.98))), j = hop(0.28, 0.76) * k, w = sin(TAU * 4 * at(0.26, 0.78)) * k, b = (beat(0.2, 0.34) * 0.8 + beat(0.75, 0.96)) * k;
      flash(RATTLE, 0.32, 0.56, 39, -14, 0, 0.9); flash(RATTLE, 0.42, 0.74, -40, 2, PI, 0.9);
      hang(0, 36, 0.17 * w, 1 + 0.13 * b - 0.04 * j, 1 - 0.17 * b + 0.05 * j, 0, -10 * j);
      g.save(); g.clip(way(COIN).a); g.translate(0, c); part(COIN); g.restore(); but(COIN);
    });
  }
  { // the photo is not good. The dog is
    const DOG = cut('-17,8 -15,3 -8,1 -2,3 .5,12 -3,24 -9,27 -15,22'), WOOF = S('L', '4,-10,1 -1,-15,4 -3,-20,1', '0,0,1 -7,-2,4.4 -13,-2,1', '3,9,1 -3,13,4 -7,17,1');
    add('studentId', 0.46, 0.46, () => {
      const p = hit(0.2, 0.3, 0.66, 0.6) * k, q = max(0, p), bark = beat(0.28, 0.46) + beat(0.46, 0.68);
      hang(-1, -36, -0.14 * p + 0.1 * ring(0.66, 1, 1)); all(); if (q > 0) bit(DOG, -8, 27, -0.2 * q, 1 + 0.75 * q, 1 + (0.65 + 0.16 * bark) * q, -2 * q); flash(WOOF, 0.29, 0.46, -30, 0, 0, 0.9); flash(WOOF, 0.46, 0.76, -30, 0);
    });
  }
  { // everybody up, everybody down, and two are sitting there who were not there before
    const ONE = cut('-18,-16 -5.6,-16 -5,-3.6 -17.6,-3.6'), TWO = cut('-6,-.5 7,-.2 7.4,12 -6,11.6'), THREE = cut('5.4,16.5 18,17 18.6,28 5.4,28'), CLIP = cut('-14,-42 14,-42 15,-20 -14,-20'), SEAT = S('K', '-5,-5,2 0,0,4 5,5,2', '5,-5,2 0,0,3.6 -5,5,2');
    add('seatingChart', 0.46, 0.44, () => {
      const a = beat(0.06, 0.42) * k, b = beat(0.2, 0.58) * k, c = beat(0.34, 0.8) * k, s = outBack(at(0.4, 0.52)) * (1 - fall(at(0.8, 0.94)));
      hang(-2, 38, 0.13 * (a - c), 1 + 0.04 * b, 1 - 0.04 * b, 0, -3.4 * (a + c)); but(CLIP); bit(CLIP, 0, -21, 0, 1, 1 + 0.22 * beat(0, 0.3) - 0.2 * beat(0.74, 1)); put(SEAT, 1.4, -9.4, 0, s); put(SEAT, -11, 5.6, 0.1, s);
      bit(ONE, -11.4, -9.8, -0.3 * a, 1 + 0.85 * a); bit(TWO, 0.8, 5.7, 0.3 * b, 1 + 0.85 * b); bit(THREE, 12, 22, -0.3 * c, 1 + 0.85 * c);
    });
  }
  { // down the fuse, and
    const SPARK = cut('13,-13 10,-24 13,-41 46,-43 47,6 23,7 17,-3'), BANG = S('Y', '2,-43! 9,-20! 25,-35! 22,-15! 43,-13! 27,1! 42,18! 21,17! 21,38! 6,24! -6,42! -10,22! -30,33! -23,13! -43,8! -26,-3! -38,-22! -17,-18! -18,-37! -4,-22!'), HOT = S('H', '1,-27! 7,-13! 21,-19! 15,-5! 27,5! 13,8! 11,24! 0,13! -14,23! -12,8! -27,4! -14,-4! -21,-18! -6,-12!');
    add('firecracker', 0.5, 0.46, () => {
      const t = fall(at(0.02, 0.28)), on = u > 0.28 && u < 0.74, s = on ? (u < 0.36 ? lerp(0.6, 1.06, rise(at(0.28, 0.34))) : 1) * (1 - fall(at(0.6, 0.74))) * k : 0, b = outBack(at(0.76, 0.99));
      if (on) { put(BANG, 0, 0, 0.5 * u, s); put(HOT, 0, 0, -0.9 * u, s * 0.98); }
      g.save(); hang(-7, 10, on ? 0.12 * sin(u * 80) : 0, 1 - 0.16 * t * (u < 0.28) + 0.28 * s); but(SPARK); g.restore();
      if (u < 0.28) bit(SPARK, 24, -20, 9 * u, 1 - 0.3 * t + 0.12 * sin(u * 90), 1 - 0.3 * t, -19 * t, 6 * t); else if (u > 0.76) bit(SPARK, 24, -20, 0, max(0.05, b), max(0.05, b), -19 * (1 - b), 6 * (1 - b));
    });
  }

  // ============================================================ money, paper, tools

  { // a fist on the table
    const CASH = cut('-36,-43 36,-43 36,-14 27,-9 -25,-9 -36,-14'), THUD = S('L', '-23,2,1 -32,-1,4.4 -43,1,1', '23,2,1 32,-1,4.4 43,1,1', '-25,-6,1 -32,-12,3.4 -38,-15,1', '25,-6,1 32,-12,3.4 38,-15,1');
    add('lunchMoney', 0.44, 0.4, () => {
      const p = hit(0.2, 0.28, 0.54, 1) * k, up = max(0, -p), q = max(0, p), m = hop(0.28, 0.8) * k;
      flash(THUD, 0.28, 0.66, 0, 37, 0, 0.96); hang(0, 38, -0.06 * up, 1 + 0.17 * q, 1 - 0.23 * q, 0, -9 * up); but(CASH);
      bit(CASH, 0, -9, 0.12 * sin(u * 22) * m, 1 + 0.3 * m, 1 + 0.12 * m - 0.2 * up, 0, -13 * m);
    });
  }
  { // slapped on so hard that the others jump
    const A1 = cut('-29,-10 -25,-13 -19,-11 -17,-6 -20,-1 -27,-1'), A2 = cut('-29,4 -24,1 -18,3 -17,8 -20,14 -27,14'), A3 = cut('-17,5 -12,1 -6,3 -4.6,8 -8,14 -15,14'), A4 = cut('-29,19 -24,16 -18,18 -17,23 -20,29 -27,29');
    const BIG = cut('15,-20 21,-4 42,0 28.5,12 31,33 15,22 -3,34 3,14 -11,-2 9,-4'), RIPPLE = S('K', '-3,-15,.6 -9,-6,2.6 -11,5,.6', '-4,18,.6 -9,24,2.6 -10,32,.6');
    add('goldChart', 0.48, 0.2, () => {
      const p = hit(0.24, 0.31, 0.5, 1) * k, up = max(0, -p), q = max(0, p), w = (a) => hop(a, a + 0.34) * k;
      hang(4, 38, 0.07 * q, 1 + 0.09 * q, 1 - 0.18 * q); all(); put(RIPPLE, 0, 0, 0, (u > 0.3 && u < 0.62) ? 1 : 0); const a = w(0.32), b = w(0.4), c = w(0.48);
      hole(A3, 'L'); hole(A2, 'L'); hole(A1, 'L'); hole(A4, 'L'); bit(A3, -11, 8, -a, 1 + 0.4 * a, 1 + 0.4 * a, -2 * a, -9 * a); bit(A2, -23, 8, b, 1 + 0.4 * b, 1 + 0.4 * b, -3 * b, -8 * b); bit(A1, -23, -6, -c, 1 + 0.4 * c, 1 + 0.4 * c, 0, -9 * c); bit(A4, -23, 23, c, 1 + 0.4 * c, 1 + 0.4 * c, -2 * c, -8 * c);
      hole(BIG, 'K'); bit(BIG, 15, 6, -0.75 * up, 1 + 0.3 * up - 0.05 * q, 1 + 0.3 * up - 0.05 * q, -3 * up, -10 * up);
    });
  }
  { // clapped out of the window
    const LE = cut('-41,37 -41,24 -15,-14 -6,-15 0,-1 -2,12 -20,38'), RE = cut('41,37 41,24 15,-16 6,-17 0,-1 2,12 20,38'), BOTH = join(LE, RE), DUST = S('L', '-10,3! -12,-3 -6,-5! -4,-11 3,-8! 9,-9 9,-2! 13,2 7,5! 3,10 -3,6! -8,9 -10,3!');
    add('chalkDust', 0.44, 0.42, () => {
      const p = hit(0.18, 0.27, 0.62, 0.45, 1.4) * k, q = max(0, p);
      g.save(); hang(0, -14, 0, 1 + 0.17 * q, 1 + 0.24 * q); but(BOTH); g.restore();
      fly(DUST, 0.27, 0.86, -6, 24, -21, 2, 0, -1, 1.1); fly(DUST, 0.27, 0.92, 6, 24, 21, 0, 0, 1); fly(DUST, 0.29, 0.8, -2, 28, -8, 7, 0, 1, 0.7); fly(DUST, 0.31, 0.84, 4, 28, 10, 7, 0, 1, 0.6);
      bit(LE, -8, -12, -0.52 * p, 1, 1, 1 * p, 0); bit(RE, 8, -13, 0.52 * p, 1, 1, -1 * p, 0);
    });
  }
  { // opened, read, shut
    const LID = cut('-23.5,-30 14,-35 22,32 -16,38'), FLAGS = cut('22,-31 44,-34 44,22 27,24 19,-14'), PAGE = S('L', '-20,-26! 13,-30! 20,28! -14,33!'), LINES = S('K', '-13,-17,1 -2,-19,3 8,-20,1', '-12,-8,1 0,-10,3 9,-10.6,1', '-11,1,1 -1,-.6,3 7,-1,1', '-10,10,1 2,8,3 11,8,1', '-9,19,1 -1,17.6,3 5,17,1'), CLAP = S('L', '0,-6,1 5,-11,4 11,-14,1', '1,3,1 8,3,4 14,4,1');
    add('studyGuide', 0.46, 0.36, () => {
      const o = soft(at(0.08, 0.28)) * (1 - fall(at(0.56, 0.68))), b = beat(0.67, 1) * k, w = 1 - 1.55 * o, v = sin(u * 44) * sin(PI * at(0.04, 0.96));
      hang(-26, 36, 0.05 * o - 0.1 * b, 1 - 0.07 * b + 0.02 * o, 1 + 0.03 * b); but(FLAGS); bit(FLAGS, 21, -4, 0, 1 + 0.12 * v, 1, 0, 1.4 * v);
      if (o > 0.02) { put(PAGE, 0, 0); put(LINES, 0, 0); }
      g.save(); hang(-20, 4, 0, w, 1); g.transform(1, -0.14 * o, 0, 1, 0, -0.14 * o * 20); if (w > 0) part(LID); else { hole(LID, 'K'); hang(-3, 1, 0, 0.9, 0.93); hole(LID, 'T'); } g.restore();
      flash(CLAP, 0.67, 0.96, 22, -27, 0, 0.9);
    });
  }
  { // approved
    const SQUIRT = S('H', '-31,0,3 -39,-4,5 -45,-10,1', '31,0,3 38,-4,5 44,-10,1', '-33,6,2 -41,5,3.4 -47,6,1', '33,6,2 40,5,3.4 46,6,1');
    add('stamp', 0.4, 0.42, () => {
      const p = hit(0.24, 0.31, 0.64, 1, 1.8) * k, up = max(0, -p), q = max(0, p);
      flash(SQUIRT, 0.3, 0.78, 0, 33, 0, 0.94); hang(-2, 39, -0.12 * up, 1 + 0.2 * q - 0.05 * up, 1 - 0.32 * q + 0.03 * up, -2 * up, -9 * up); all();
    });
  }
  { // signed, with a flourish
    const LINE = cut('-38,20 -20,27 -10,25.8 38,21 38,43 -38,43'), LOOP = S('H', '-3,2,1.6 7,0,4.4 11,-7,3.8 5,-11,3.4 0,-5,3.4 5,1,4.4 15,-1,1');
    add('fountainPen', 0.5, 0.64, () => {
      const a = soft(at(0, 0.2)), b = soft(at(0.2, 0.52)), c = soft(at(0.74, 1)), s = soft(at(0.44, 0.58)) * (1 - soft(at(0.76, 0.92)));
      bit(LINE, -33, 32, 0, u < 0.2 ? 1 - 0.8 * a : u < 0.52 ? 0.2 + 0.88 * b : 1.08 - 0.08 * c, 1); put(LOOP, 25, 30, 0, s);
      hang(-12, 26, (-0.32 * sin(PI * at(0.04, 0.44)) + 0.18 * sin(PI * at(0.4, 1))) * k, 1, 1, -15 * a + 22 * b - 7 * c, -7 * sin(PI * at(0, 0.2)) - 4 * hop(0.42, 0.58) - 8 * hop(0.74, 1)); but(LINE);
    });
  }
  { // held down on the edge of the desk, and let go
    const WOOD = cut('-46,20 24,-43 48,-26 48,-14 -18,46'), HUM = S('L', '-10,-9,1 0,-3,3.6 7,6,1', '-7,-18,1 6,-11,3.4 15,0,1');
    add('ruler', 0.5, 0.3, () => {
      const t = at(0.34, 1), a = (u < 0.34 ? soft(at(0, 0.24)) : cos(TAU * 3.5 * t) * pow(1 - t, 1.6)) * 0.105 * k;
      but(WOOD); if (t > 0) { flash(HUM, 0.36, 0.72, 22, -34, 0, 0.8); flash(HUM, 0.4, 0.8, 36, 2, PI - 0.3, 0.8); }
      bend(-32, 24.6, -0.64, 13.6, 6, a, 15);
    });
  }
  { // turned round to look at itself
    const EYES = cut('-9,-21 19,-20 18,-8 6,-6 -8,-9'), GLEAM = S('L', '-6,13,1 -1,0,5 6,-14,1', '3,12,.8 7,3,3 12,-8,.8');
    add('mirrorTape', 0.48, 0.5, () => {
      const w = PI * soft(at(0.12, 0.34)) + PI * soft(at(0.68, 0.94)) - 0.5 * sin(PI * at(0, 0.16)), h = u > 0.3 && u < 0.7;
      hang(0, 38, 0, cos(w), 1 + 0.06 * abs(sin(w))); all(); if (h) bit(EYES, 5, -14, 0, 1.2, 1.2, 2.4 * sin(TAU * at(0.34, 0.68)), 0);
      g.beginPath(); g.arc(3, -12, 21, 0, TAU); if (h) { g.save(); g.clip(); put(GLEAM, lerp(24, -20, at(0.36, 0.62)), -12, 0, 1.15); g.restore(); }
    });
  }
  { // one half over the other, a wet thud, and open again
    const EDGE = [[-29.4, -25.6], [-1.4, -19], [-1.4, 27.4], [-28.4, 20.8]], BACK = S('L', EDGE.map((p) => p + '!').join(' ')), WET = S('T', '-2,-9! 2,-9! 0.6,6! -0.8,6!'), half = (x) => { g.beginPath(); g.rect(x, -64, 64, 128); g.clip(); all(); };
    add('inkblot', 0.8, 0.4, () => {
      const c = cos(PI * (soft(at(0.02, 0.32)) - soft(at(0.52, 0.86)))), up = 1 - abs(c), q = beat(0.32, 0.56) * k;
      hang(0, 32, 0, 1 + 0.06 * q, 1 - 0.07 * q); g.save(); half(-0.4); g.restore();
      for (let i = 0; i < 5; i++) { const a = i * 0.5 - 1; flash(WET, 0.32, 0.6, 2 + 38 * cos(a), 2 + 38 * sin(a), a + PI / 2, 0.9); }
      g.save(); g.transform(edge(c), -0.2 * up * (c < 0 ? -1 : 1), 0, 1 + 0.06 * up, 0, 0); if (c < 0) put(BACK, 0, 0); g.save(); if (c < 0) { g.beginPath(); EDGE.forEach((p) => g.lineTo(p[0], p[1])); g.clip(); g.globalAlpha = 0.22; } half(-63.6); g.restore(); g.restore();
    });
  }
  { // nothing. What
    const FING = cut('-17,-10 -19,-30 -8,-43 36,-43 39,-14 23,-5 2,-8 -8,-8'), THUMB = cut('-35,-17 -22,-20 -11,-1 -10,9 -19,11 -35,0'), BOTH = join(FING, THUMB), SWEAT = S('T', '0,-7! 4,1 3,6 -3,6 -4,1');
    add('cheatSheet', 0.48, 0.44, () => {
      const p = hit(0.16, 0.25, 0.68, 0.35, 1.4) * k, q = max(0, p), n = 0.8 * sin(u * 80) * q;
      hang(0, 38, 0.02 * n, 1 + 0.05 * q, 1 - 0.02 * q, 0.6 * n); but(BOTH); bit(FING, 4, -7, 0, 1 - 0.05 * p, 1 - 0.63 * p); bit(THUMB, -13, 7, 1.3 * p); fly(SWEAT, 0.3, 0.72, 27, -18, 10, -12, 26, 0.4); fly(SWEAT, 0.4, 0.8, -20, -16, -14, -12, 24, -0.4, 0.8);
    });
  }
  { // four keys and the red one
    const PLUS = cut('4,-5 18.6,-4 17.6,28 3,27'), KEY = S('G', '-4.6,-4.6! 4.6,-5! 5,4.4! -4.8,5!'), SUM = S('Y', '-8,-4,4 7,-4.6,3.6', '-8,4.4,4 7,3.8,3.6'), KEYS = [[-12, -2.4], [-2, 7.3], [-13.4, 16.6], [-3.6, 25.4]];
    add('mathQuiz', 0.46, 0.6, () => {
      const b = beat(0.44, 0.9) * k; let n = 0; for (let i = 0; i < 4; i++) n += (i % 2 ? 1 : -1) * beat(0.04 + i * 0.1, 0.18 + i * 0.1);
      put(SUM, 36, -8, 0.12, 1.15 * b); hang(2, 37, 0.1 * n * k - 0.2 * b, 1 + 0.05 * b + 0.03 * abs(n), 1 - 0.06 * abs(n) + 0.04 * b); all();
      for (let i = 0; i < 4; i++) put(KEY, KEYS[i][0], KEYS[i][1], 0, beat(0.04 + i * 0.1, 0.22 + i * 0.1)); bit(PLUS, 11, 11, 0, 1 + 0.45 * b);
    });
  }
  { // squeezed until it gives
    const LID = cut('-34,-3 -34,-43 43,-43 43,-18 28,-3 21,-11 0,-16 -20,-11 -28,-1'), MOUTH = cut('-28,1 28,-1 29,-12 20,-20 0,-24 -20,-20 -28,-9'), COIN = S('Y', '0,-9 7,-6.6 9,0 6.6,7 0,9 -7,6.4 -9,0 -6.4,-7'), SLOT = S('K', '0,-4.6,1.6 .4,0,3 0,4.6,1.6');
    add('allowance', 0.5, 0.46, () => {
      const p = hit(0.22, 0.31, 0.62, 0.6, 1.5) * k, q = max(0, p), t = at(0.27, 0.8), y = -10 - 26 * (4 * t * (1 - t)), s = t > 0 && t < 1 ? min(1, 6 * t, 6 * (1 - t)) : 0;
      hang(0, 38, 0.05 * sin(TAU * 2 * at(0.3, 0.9)) * k, 1 - 0.19 * p, 1 + 0.05 * p + 0.12 * min(0, p)); if (q > 0.05) hole(MOUTH, 'K'); bit(LID, -29, -4, -0.16 * q, 1 + 0.06 * q, 1, 0, -2 * q);
      if (s) { g.save(); hang(2, y, 0, cos(TAU * 2 * t) * s, s); put(COIN, 2, y); put(SLOT, 2, y); g.restore(); }
      but(LID);
    });
  }
  { // he can bend them. He just likes it in there
    const F = from(1.04, 0, 1.3, -0.09), WIN = cut(F('-17.6,-22.8 17.6,-23.8 18.6,8 -17.6,9')), LB = cut(F('-18.4,-24 -11.6,-24 -11.6,-5 -8.4,-4.6 -8.4,9.4 -18.4,9.6')), RB = cut(F('11,-24.4 18.4,-24.4 19.4,8.6 9,9 9,-5 11.4,-5.4')), EYES = cut(F('-12.6,-17.6 13,-18 13.6,-3.6 -12.6,-3.6')), STRAIN = S('L', '-28,-8,1 -34,-11,4 -39,-11,1', '-28,2,1 -35,3,3.6 -40,5,1', '29,-12,1 35,-15,4 40,-16,1', '30,-2,1 36,-2,3.6 41,-1,1');
    add('detentionSlip', 0.46, 0.46, () => {
      const p = hit(0.18, 0.32, 0.68, 0.5) * k, q = max(0, p), n = sin(u * 86) * q;
      flash(STRAIN, 0.28, 0.76, 0, 0); hang(0, 36, 0.045 * n, 1 + 0.1 * q, 1 - 0.05 * p, 1.4 * n); all();
      g.save(); g.clip(way(WIN).a); hole(WIN, 'K'); bit(EYES, 0, -9, 0, 1 + 0.32 * q, 1 + 0.5 * q); bit(LB, -14, 9, -0.14 * q, 1 + 0.3 * q, 1, -4.4 * p); bit(RB, 14, 8, 0.14 * q, 1 + 0.3 * q, 1, 4.4 * p); g.restore();
    });
  }
  { // held too tight
    const STRAW = cut('-3,-16.5 -4,-36 11,-44 36,-44 36,-22 24,-28 7,-26 5.6,-16.5'), SQUIRT = S('Y', '0,1,2.4 6,-6,5.4 13,-7,5.6 19,-1,4.4 21,6,1'), DROP = S('H', '0,-5! 3,1 2,5 -2,5 -3,1');
    add('juiceBox', 0.44, 0.44, () => {
      const p = hit(0.2, 0.29, 0.62, 0.45) * k, q = max(0, p);
      hang(-6, 38, -0.09 * q, 1, 1 + 0.05 * p, -3 * q); g.save(); g.beginPath(); g.rect(-60, -60, 120, 40.6); g.clip(); but(STRAW); g.restore(); jelly(-6, -19.4, 44, 24, (t) => 1 - 0.4 * p * pow(sin(PI * clamp((t - 0.1) / 0.78)), 1.3));
      put(SQUIRT, 27, -33, 0, q * 0.95); bit(STRAW, 2, -17, -0.1 * q, 1 - 0.04 * q, 1 + 0.1 * p); fly(DROP, 0.34, 0.8, 36, -34, 8, 8, 24, 0); fly(DROP, 0.46, 0.94, 34, -36, 12, 4, 40, 0, 0.8);
    });
  }
  { // snip, snip
    const F = from(0.99, -1.7, 0.2, 0.06), LC = cut(F('-41,-36 -8.6,-38 -10.6,-18 -6.6,1 -9,4 -38,5 -41,-4')), RC = cut(F('8.6,-38 41,-39 43,1 36,7 7,3 6.6,1 10.6,-18')), A = cut(F('0,-19 6,-39 9,-39 11,-18 5.2,12 3,13 2.4,-13'), F('-28,14 -20,12 -10,13 -4,7 0,8 -3,19 -1,26 -4,37 -14,40 -27,37 -29,25')), B = cut(F('0,-19 2.4,-13 3.6,13 -3,14 -5.2,12 -11,-18 -9,-39 -6,-39'), F('28,14 20,12 10,13 4,7 0,8 3,19 1,26 4,37 14,40 27,37 29,25'));
    const SCRAP = S('Y', '-4,-3! 4,-4! 3,2! -3,4!');
    add('couponBook', 0.5, 0.66, () => {
      const s = (0.46 * soft(at(0.04, 0.18)) * (1 - fall(at(0.18, 0.25))) + 0.5 * soft(at(0.28, 0.42)) * (1 - fall(at(0.42, 0.49)))) * k, o = 5 * s + (u < 0.46 ? 0 : outBack(at(0.46, 0.58)) * (1 - soft(at(0.76, 1)))) * 6.4 * k, w = 0.035 * o;
      bit(LC, -24, -16, -w, 1, 1, -o, 0.5 * o); bit(RC, 22, -16, w, 1, 1, o, 0.5 * o); bit(A, -1.7, 9, 0.9 * s); bit(B, -1.7, 9, -0.9 * s);
      fly(SCRAP, 0.24, 0.66, -4, -28, -10, 2, 40, 4, 0.8); fly(SCRAP, 0.48, 0.94, 2, -30, 8, -2, 46, -4);
    });
  }

  // ============================================================ people and other animals

  { // graduated
    const CAP = cut('-41,-27 4,-47 48,-26 21,-13 18,-9.6 0,-12.6 -18,-9.6 -19.6,-15 -22.4,-13 -21.6,4 -39,4'), CROWN = S('T', '-20,-5! -20,-15 -12,-23 0,-25 12,-23 20,-15 20,-5!'), LIDS = S('T', '-15,-5 -13,-10.6 -8,-12 -3,-10 -1.6,-5 -4,0 -8,1.4 -13,0', '1.6,-5 3.6,-10 8.4,-12 13.4,-10.6 15.4,-5 13.4,0 8.4,1.4 4,0'), SHUT = S('K', '-13,-4,1 -8,-1.4,2.8 -3.4,-4,1', '3.4,-4,1 8.4,-1.4,2.8 13.6,-4,1');
    add('tutor', 0.5, 0.42, () => {
      const h = hop(0.16, 0.7) * k, d = (beat(0, 0.24) + beat(0.68, 0.98)) * k, w = (0.5 * sin(PI * at(0.16, 0.44)) - 0.42 * sin(PI * at(0.4, 0.74))) * k;
      hang(0, 38, 0, 1 + 0.07 * d - 0.03 * h, 1 - 0.1 * d + 0.04 * h); if (h > 0) put(CROWN, 0, 0); but(CAP); if (u > 0.69 && u < 0.88) { put(LIDS, 0, 0); put(SHUT, 0, 0); }
      bit(CAP, 0, -14, w, 1, 1, 0, -9.5 * h + 2 * d);
    });
  }
  { // one row. And one column
    const PEN = cut('-18,14 -13,-4 0,-46 10,-46 42,-34 40,-4 24,16 4,18 -4,24 -14,24'), DOWN = S('Y', '-1,-41,9 1,-20,13 -1,4,12 1,24,13 0,41,8');
    add('highlighter', 0.46, 0.54, () => {
      const a = soft(at(0, 0.18)), b = fall(at(0.18, 0.32)), c = soft(at(0.72, 1)), x = -21 * a + 25 * b - 4 * c, r = rise(at(0.36, 0.5)), s = 1 - fall(at(0.7, 0.86));
      if (r > 0 && s > 0) { g.save(); g.beginPath(); g.rect(-60, 48 - 96 * r, 120, 100); g.clip(); put(DOWN, -23, 0, 0.04, 1.05 * s, 1); g.restore(); }
      g.save(); hang(-38, 28, 0, 1 - 0.85 * a * (u < 0.32 ? 1 - b : 0) + 0.06 * sin(PI * at(0.3, 0.9)), 1 + 0.35 * sin(PI * at(0.28, 0.86)) * k); but(PEN); g.restore();
      hang(-10, 22, (-0.3 * sin(PI * at(0.05, 0.32)) + 0.13 * sin(PI * at(0.28, 0.94))) * k, 1 + 0.16 * hop(0.18, 0.34), 1, x, -4 * sin(PI * at(0, 0.18))); part(PEN);
    });
  }
  { // HEY
    const BELL = cut('-4,-13 0,-43 12,-43 41,-31 43,8 28,33 14,33 2,10'), LOUD = S('L', '-2,-15,1 4,-1,5.4 -1,14,1'), LOUDER = S('L', '0,-21,1 6,-2,5.4 1,19,1');
    add('megaphone', 0.42, 0.44, () => {
      const p = hit(0.2, 0.27, 0.66, 0.6) * k, q = max(0, p), n = sin(u * 90) * q;
      hang(-16, 10, 0.08 * min(0, p) + 0.025 * n, 1 + 0.03 * p, 1 + 0.03 * p, -8 * q, 1.2 * n);
      flash(LOUD, 0.27, 0.6, 37, -4, -0.05); flash(LOUDER, 0.33, 0.78, 46, -5, -0.05); but(BELL); bit(BELL, -10, 1, 0, 1 + 0.17 * p, 1 + 0.27 * p + 0.04 * n);
    });
  }
  { // do not smell it
    const FUMES = cut('-28,-44 10,-44 9,-24 -4,-21 -12,-20 -28,-22'), SKULL = cut('-9,-1 0,-3 10,-1 13,11 8,21 -3,21 -9,12'), CURL = S('Y', '0,3,1.4 -7,-2,5 1,-8,5.4 -5,-14,4 -1,-18,1');
    add('permanentMarker', 0.5, 0.5, () => {
      const p = hit(0.24, 0.42, 0.68, 0.45, 1.3) * k, q = max(0, p), h = beat(0.42, 0.56) + beat(0.56, 0.72);
      hang(8, 36, 0.24 * p, 1 + 0.03 * q, 1 - 0.05 * q); but(FUMES); bit(FUMES, -9, -20, -0.36 * p + 0.1 * sin(u * 40) * q, 1 + 0.2 * p, 1 + 0.22 * p); put(CURL, -25, -11, -0.5, q); bit(SKULL, 1, 11, -0.24 * p, 1 + 0.32 * q, 1 + 0.32 * q + 0.14 * h * q);
    });
  }
  { // well. Better
    const PLUS = S('H', '-10,1,5 0,-.6,7.4 10,-1,5', '-.6,-10,5 .4,-5,7', '.4,4,7 1,11,5'), PINS = S('K', '-13,-9,1 -16,-13,2.6 -18,-17,.6', '-15,2,1 -20,3,2.6 -24,3,.6', '-10,11,1 -13,15,2.6 -16,18,.6');
    add('reportCard', 0.44, 0.44, () => {
      const p = hit(0.2, 0.27, 0.7, 0.4) * k, q = max(0, p), s = u < 0.13 || u > 0.86 ? 0 : u < 0.27 ? lerp(2, 1, fall(at(0.13, 0.27))) : u < 0.7 ? 1 : 1 - fall(at(0.7, 0.86));
      hang(-2, 38, 0.17 * p, 1 + 0.07 * q, 1 - 0.14 * p); all(); if (u > 0.27 && u < 0.62) put(PINS, 17, -8); put(PLUS, 17, -8, 0.5 * (1 - at(0.13, 0.27)), s * k);
    });
  }
  { // up on their feet, and then what always happens
    // each has a corner the others lie on: painted in while it stands alone, first the ink, then the tile
    const tile = (x, y, a, col, to) => { const F = from(0.94, -1.6, -0.4, 0, x, y, a); return { col, all: cut(F('-12.6,-19 -10,-21.4 9.6,-21.4 15.4,-17.6 15.4,20 11,21.4 -10,21.4 -12.6,19')), k: cut(F(`-12.6,-14 -12.6,19.4 -10,21.4 ${to},21.4`)), f: cut(F(`-10.6,-10 -10.6,18 -9,19.2 ${to - 2},19.2`)) }; };
    const A = tile(-17, 1, 0.22, 'L', 0), B = tile(5, 6, 0.62, 'H', 1), C = tile(21, 17, 1.12, 'L', 6), ALL = join(A.all, B.all, C.all), BUMP = S('L', '0,0,1 4,-6,4 6,-12,1', '6,3,1 13,0,4 18,-3,1');
    add('dominoes', 0.5, 0.34, () => {
      const up = outBack(at(0, 0.22)), a = up * (1 - fall(at(0.38, 0.52))), b = up * (1 - fall(at(0.45, 0.61))), c = up * (1 - fall(at(0.53, 0.72))), d = beat(0.71, 1) * k, w = 0.03 * sin(u * 60) * at(0.24, 0.3) * (u < 0.4);
      const one = (t, x, y, r, e, dx, dy) => { g.save(); hang(x, y, r, 1, 1, dx * e, dy * e); part(t.all); if (e > 0.02 && t !== A) { hole(t.k, 'K'); hole(t.f, t.col); } g.restore(); };
      hang(0, 36, 0, 1, 1 - 0.06 * d, 0, -3 * hop(0.72, 0.94)); but(ALL); flash(BUMP, 0.71, 0.98, 32, 12, 0, 0.9);
      one(C, 17, 33, -1.12 * c + w, c, 14, -5); one(B, 8, 27, -0.6 * b - w - 0.05 * d, b, 3, -1); one(A, -9, 20, -0.24 * a + w - 0.06 * d, a, -5, 5);
    });
  }
  { // swiped
    const CARD = cut('-38,-2 24,-15 33,26 -29,43'), X1 = cut('-14,2 4,-1 6,18 -12,21'), X2 = cut('5,-2 21,-5 24,13 8,17'), QUICK = S('L', '0,0,1 10,-2,3.6 24,-5,1', '-2,10,1 9,8,4 22,5,1', '2,20,1 10,18,3 18,16,1');
    add('extraCredit', 0.44, 0.42, () => {
      const p = hit(0.18, 0.25, 0.68, 1.1, 1.5) * k, q = max(0, p), a = beat(0.28, 0.56), b = beat(0.4, 0.74);
      but(CARD); hole(CARD, 'K'); g.save(); hang(20, 20, 0.2 * q, 1, 1, 3 * q, -8 * q); g.clip(way(CARD).b, 'evenodd'); all(); g.restore();
      flash(QUICK, 0.2, 0.5, -38, 8, 0, 0.9); hang(0, 14, -0.05 * p, 1 + 0.08 * abs(p), 1 - 0.04 * q, 8 * p, -2 * p); part(CARD); bit(X1, -4.6, 9.6, 0, 1 + 0.55 * a * k); bit(X2, 14, 6, 0, 1 + 0.55 * b * k);
    });
  }
  { // once is luck
    const STONE = cut('-36,-46 41,-46 41,-6 20,1.6 -8,3 -27,3 -36,-8'), JET = cut('-15,3 18,1 20,17 14,27 -8,27 -14,17'), BOTH = join(STONE, JET), SPRAY = S('L', '0,-4! 2.8,1 1.8,4.4 -1.8,4.4 -2.8,1');
    add('skippingStone', 0.5, 0.36, () => {
      const d = 17 * fall(at(0.1, 0.24)) * (1 - rise(at(0.24, 0.42))) - 5 * sin(PI * at(0, 0.12)) - 7 * hop(0.3, 0.66) + 11 * hop(0.6, 0.86), b = (beat(0.22, 0.5) + 0.7 * beat(0.7, 0.98)) * k, t = at(0.24, 0.6), w = (0.3 * sin(PI * at(0.04, 0.3)) - 0.34 * sin(PI * at(0.28, 0.72)) + 0.16 * sin(PI * at(0.7, 1))) * k;
      g.save(); hang(4, 24, 0, 1 + 0.22 * b, 1 + 0.12 * b); but(BOTH); g.restore(); bit(JET, 2, 26, 0, 1 + 0.12 * b, u < 0.2 ? 1 - 0.7 * soft(at(0, 0.16)) : t < 1 ? 0.3 + 1.15 * outBack(t * 1.7) * (1 - 0.32 * soft(t)) - 0.1 * t : 0.98 + 0.02 * at(0.6, 0.7) + 0.3 * beat(0.7, 0.98));
      fly(SPRAY, 0.24, 0.62, -10, 8, -24, -14, 26, -0.4); fly(SPRAY, 0.24, 0.68, 14, 8, 24, -16, 28, 0.4); fly(SPRAY, 0.7, 0.98, 16, 10, 16, -8, 16, 0.4, 0.8);
      bit(STONE, 0, -18, w, 1 + 0.12 * beat(0.2, 0.36), 1 - 0.2 * beat(0.2, 0.36), 5 * sin(TAU * at(0.1, 0.9)) * k, d * k);
    });
  }
  { // it is dead already. One more
    const KNIFE = cut('-9,-43 13,-43 13,-10 5,-6 -4,-8 -9,-20'), WOUND = cut('-7,-19 11,-19 11,-10 4,-6.6 -4,-8'), EX = cut('-24,-9 -6,-10 11,-10 9,16 -23,17'), DRIPS = cut('-22,19 -13,19 -13,38 -22,38', '5,19 13,19 13,41 5,41'), STAB = S('K', '-9,-13,1 -15,-19,3.4 -20,-23,.4', '-10,-4,1 -18,-5,3 -24,-5,.4', '10,-3,1 16,2,3 20,5,.4');
    add('mathTest', 0.44, 0.4, () => {
      const p = hit(0.22, 0.28, 0.62, 1) * k, up = max(0, -p), q = max(0, p), n = ring(0.28, 0.7, 4) * k;
      hang(16, 38, 0.15 * q + 0.07 * n, 1, 1 - 0.05 * q, 2 * q); but(KNIFE); hole(WOUND, 'K'); if (u > 0.28 && u < 0.6) put(STAB, 0, 0);
      bit(EX, -7, 3, 0.04 * n, 1 + 0.12 * q); bit(DRIPS, 0, 19, 0, 1, 1 + 0.5 * soft(at(0.28, 0.5)) * (1 - soft(at(0.7, 1)))); bit(KNIFE, 2, -8, 0.3 * sin(u * 40) * up, 1, 1, 0, -8 * up + 3 * q);
    });
  }
  { // it was a duck a minute ago
    const F = from(0.94, 0.8, 1.8, -0.04), TOP = cut(F('-46,-20 -22,-24 -12,-20 -11,-9.4 -46,-8.6')), LOW = cut(F('-46,-8.6 -11,-9.4 -8,2 -20,5 -46,3')), JAWS = cut(F('-46,-20 -22,-24 -12,-20 -11,-9.4 -8,2 -20,5 -46,3')), TAIL = cut(F('27,-26 46,-26 43,20 29,14 26,-8')), GAPE = cut(F('-16,-19 -9,-20 -9,3 -16,2')), SNAP = S('L', '0,-6,1 -5,-11,4 -7,-16,1', '0,5,1 -5,9,4 -7,14,1');
    add('connectDots', 0.48, 0.24, () => {
      const p = hit(0.26, 0.31, 0.66, 1.1) * k, o = max(0, -p), q = max(0, p);
      hang(4, 34, -0.1 * q + 0.07 * o, 1 + 0.05 * q, 1 - 0.08 * q + 0.04 * o, 1.5 * q + 3 * o); g.save(); g.clip(way(TAIL).b, 'evenodd'); but(JAWS); g.restore(); bit(TAIL, 24, 6, 0.36 * p + 0.2 * ring(0.31, 0.8, 3)); hole(GAPE, 'K');
      bit(LOW, -10, -6, -0.62 * o + 0.06 * q, 1 + 0.16 * q, 1); bit(TOP, -10, -8, 0.62 * o - 0.06 * q, 1 + 0.16 * q, 1); flash(SNAP, 0.31, 0.6, -38, -8, 0, 0.8);
    });
  }
  { // it is for you
    const HORN = cut('-41,-39 41,-39 41,-6 22,-2 19,-12 -13,-9 -18,-1 -39,-3'), RING = S('Y', '0,6,1.4 5,0,4.4 1,-4,3.4 7,-11,1');
    add('principalsPhone', 0.5, 0.4, () => {
      const e = min(1, at(0.12, 0.2) * 1, 1 - fall(at(0.66, 0.78))) * k, n = sin(u * 96), b = (beat(0, 0.2) + beat(0.77, 1)) * k;
      hang(0, 37, 0.045 * n * e, 1 + 0.08 * b, 1 - 0.13 * b, 1.2 * n * e); but(HORN); bit(HORN, 0, -14, -0.17 * n * e, 1, 1, 0, -8.5 * e * (0.85 + 0.15 * abs(n)) + 1.5 * b);
      flash(RING, 0.18, 0.5, 38, -4, 0.3, 0.9); flash(RING, 0.42, 0.76, 38, 14, 0.7, 0.9); flash(RING, 0.18, 0.5, -38, -2, -0.6, 0.9); flash(RING, 0.42, 0.76, -36, 16, -1.1, 0.9);
    });
  }
  { // round it goes
    const PEN = cut('-38,38 -30,24 -14,8 21,-39 35,-37 40,-27 4,14 -20,30 -32,42'), GAPS = S('H', '11,-31,7 22,-25.6,7.4 30,-16,7', '-32,11,7 -26,24,7 -14,32,7');
    add('redPen', 0.48, 0.62, () => {
      const w = TAU * soft(at(0.12, 0.62)) - 0.35 * sin(PI * at(0, 0.22)), b = beat(0.58, 1) * k, s = 0.17 * k * (1 - soft(at(0.7, 1)));
      put(GAPS, 0, 1, 0, 0.97); but(PEN); if (u > 0.12 && u < 1) { g.save(); g.beginPath(); g.moveTo(0, 1); g.arc(0, 1, 64, 2.28, 2.28 + clamp(w, 0, TAU)); g.closePath(); g.clip(); hang(0, 1, 0, 1 + s); put(GAPS, 0, 1, 0, 0.97); but(PEN); g.restore(); }
      bit(PEN, 0, 1, w, 1 + 0.05 * b, 1 + 0.05 * b);
    });
  }
  { // swallowed. Not to its taste
    const PEN = cut('-9,10 -7,-4 3,-28 1,-37 8,-44 30,-42 29,-18 21,-6 11,-5 9,9'), MOUTH = cut('-24,3 -9,5 -6,3 10,3 12,1 26,-2 40,-50 -24,-50'), SPILL = S('T', '-30,33,3 -38,35,6 -45,36,1.4', '32,32,3 39,34,6 46,35,1.4'), BLOB = S('T', '0,-6 4,-1 3,4 -3,4 -4,-1');
    add('bleeder', 0.5, 0.44, () => {
      const p = hit(0.2, 0.34, 0.66, 0.4, 1.3) * k, q = max(0, p);
      put(SPILL, 0, 0, 0, 0.5 + 0.5 * q, q); hang(0, 36, 0, 1 + 0.16 * q - 0.05 * min(0, p), 1 - 0.13 * p);
      g.save(); g.clip(way(MOUTH).a); g.translate(-7 * p, 17 * p); part(PEN); g.restore(); but(PEN);
      fly(BLOB, 0.32, 0.72, -26, -2, -14, -16, 22, 1); fly(BLOB, 0.36, 0.84, 26, -4, 14, -18, 26, -1); fly(BLOB, 0.7, 0.98, 2, -30, -16, -8, 26, 1, 0.8);
    });
  }
  { // one more of those
    const FLAP = cut('-42,-46 16,-46 37,-6 34,-1 -42,-3'), TONGUE = cut('-22,17 9,17 9,40 -22,40'), BOTH = join(FLAP, TONGUE), LIGHT = S('Y', '-4,2! -17,-13! -9,-12! -10,-25! -3,-16! 1,-29! 5,-15! 12,-23! 11,-11! 19,-11! 4,2!');
    add('photocopier', 0.5, 0.46, () => {
      const p = hit(0.14, 0.24, 0.68, 0.3) * k, q = max(0, p), t = at(0.28, 0.64), n = sin(u * 80) * q, o = soft(at(0.3, 0.58)) * (1 - soft(at(0.76, 1)));
      hang(0, 38, 0, 1 + 0.06 * beat(0.23, 0.44), 1 - 0.09 * beat(0.23, 0.44), 0.7 * n); if (t > 0 && t < 1) put(LIGHT, lerp(-24, 24, soft(t)), -7, 0, 1.15 * k, 1.1 * k * sin(PI * pow(t, 0.6)));
      but(BOTH); bit(FLAP, 0, -3, 0, 1 + 0.02 * q, 1 - 0.74 * p); g.save(); g.beginPath(); g.rect(-40, 17, 80, 60); g.clip(); bit(TONGUE, -6, 17, 0.06 * n, 1 + 0.12 * o, 1 + 0.28 * o); g.restore();
    });
  }
  { // forward
    const HAT = cut('-43,24 -33,24 -18,13.6 0,10.6 20,11.4 34,17 43,14 43,-6 32,-43 10,-43 -20,-25 -43,8'), GLARE = cut('-19,12 -8,13 6,11.6 28,14 27,26 -2,27 -20,27'), BLADE = S('L', '0,0,4 9,-4,5.4 22,-14,6 33,-28,1.4'), GRIP = S('Y', '-7,2,4 0,0,6', '-3,-7,1.4 1,0,4.4 6,5,1.4');
    add('bicorneHat', 0.48, 0.46, () => {
      const p = hit(0.2, 0.31, 0.66, 0.7) * k, q = max(0, p), d = max(0, -p), w = -2.4 + 1.8 * soft(at(0.14, 0.31)) - 1.8 * soft(at(0.68, 0.9)) + 0.12 * ring(0.31, 0.66, 2), s = clamp(min((u - 0.12) * 14, (0.92 - u) * 12)) * k;
      hang(0, 38, 0.1 * p, 1 + 0.04 * d, 1 - 0.05 * d, -2 * p); 
      but(HAT); bit(GLARE, 3, 20, 0, 1 + 0.2 * q, 1 + 0.4 * q); bit(HAT, 34, 14, 0.24 * q - 0.05 * d, 1, 1, 0, 6 * d - 3 * q);
      if (s > 0.05) { put(BLADE, 20, 27, w, s); put(GRIP, 20, 27, w, s); }
    });
  }
  { // he will want that back
    const BOLT = cut('-25,-6 -17,-14 -8,-43 34,-43 31,-22 24,-4 14,-3 -4,-4 -14,-2'), FORK = S('Y', '0,0,1.4 7,-6,4.4 7,-12,3.6 16,-18,1'), FORKED = S('Y', '0,0,1.4 6,4,4 5,10,3.4 13,17,1');
    add('stolenThunder', 0.42, 0.42, () => {
      const p = hit(0.22, 0.29, 0.62, 1) * k, q = max(0, p), f = q * (0.75 + 0.25 * sin(u * 110));
      put(FORK, 23, -21, 0, f); put(FORKED, 27, -8, 0.2, f * 0.9); put(FORK, -20, -17, -2.4, f * 0.9); put(FORK, -24, 24, 2.9, f * 0.8);
      hang(22, 36, -0.22 * p, 1 + 0.03 * q, 1, -3 * p, 0); but(BOLT); bit(BOLT, 0, -6, 0.04 * sin(u * 110) * q, 1 + 0.26 * q, 1 + 0.14 * p);
    });
  }
  { // up
    const L1 = cut('-43,-9 -20,-12 -9,8 -11,16.5 -30,21 -43,8'), L2 = cut('11,5 28,-3 47,11 47,29 20,27 10,13'), L3 = cut('-34,-41 -9,-31 -1,-14 -5,-10 -22,-8 -34,-20'), L4 = cut('7,-16 17,-33 42,-34 41,-3 15,-4'), ALL = join(L1, L2, L3, L4), SPROUT = S('Y', '0,0 5,-9 15,-12 13,-3 6,2');
    add('beanstalk', 0.5, 0.58, () => {
      const e = u < 0.2 ? -0.24 * sin(PI / 2 * u / 0.2) : u < 0.4 ? lerp(-0.24, 0.13, rise(at(0.2, 0.4))) : 0.13 * (1 - soft(at(0.72, 1))) + 0.02 * ring(0.4, 0.72, 2), o = (a) => 1 - 0.75 * sin(PI / 2 * at(0, 0.2)) * (1 - outBack(at(a, a + 0.18))), leaf = (c, x, y, w, s) => bit(c, x, y, w * (1 - s), max(0.05, s));
      hang(0, 38, 0.07 * ring(0.2, 1, 2) * k, 1 - 0.7 * e * k, 1 + e * k); but(ALL); put(SPROUT, 7, 2, 0.1, 1.2 * outBack(at(0.46, 0.62)) * (1 - fall(at(0.74, 0.88))));
      leaf(L1, -11, 11, 0.9, o(0.26)); leaf(L2, 12, 10, -0.9, o(0.33)); leaf(L3, -4, -14, 0.9, o(0.4)); leaf(L4, 9, -11, -0.9, o(0.47));
    });
  }
  { // click. Clack
    const F = from(0.95, 0.8, 1.4, 0.02), APPLE = cut(F('-17,-31 -7,-31 -17,-11 -6,-6 -6,-1 -12,2 -11.6,9 -18,18 -30,19 -43,8 -43,-6 -30,-13 -24,-13')), BALL = cut(F('15.6,-29.4 26.4,-29.4 26.6,6 28.4,13 25,21.6 17,21.6 15.2,17 15.6,8')), BOTH = join(APPLE, BALL), POST = S('Y', F('-18.6,-30! -14.4,-30! -14.4,27! -18.6,27!')), CLICK = S('L', '-3,-4,1 -6,-10,3.6 -7,-15,1', '3,-4,1 7,-9,3.6 9,-14,1');
    add('newtonsApple', 0.5, 0.46, () => {
      const w = 0.42 * sin(PI / 2 * at(0, 0.18)) * (1 - fall(at(0.18, 0.28))) + 0.16 * hop(0.74, 1), v = -0.62 * sin(PI * at(0.28, 0.74)) ** 0.8;
      hang(4, 36, 0.06 * (beat(0.27, 0.6) - beat(0.73, 1)) * k, 1, 1, 3 * (beat(0.27, 0.6) - beat(0.73, 1)) * k); put(POST, 0, 0); but(BOTH); bit(BALL, 20.4, -26, v * k); bit(APPLE, -10.6, -26, w * k); flash(CLICK, 0.27, 0.5, -11, 7, 0, 0.9); flash(CLICK, 0.73, 0.95, 14, 6, 0, 0.9);
    });
  }
  { // it was fine until somebody wrote it down
    const STEAM = cut('-2,-44 18,-44 18,-27 -2,-27'), STARS = cut('-23,-30 -6,-30 -6,-11 -23,-11', '17,-21 34,-21 34,-1 24,-1 19,-9'), IRIS = cut('-9,10 8,10 9,28 -9,28'), ALL = join(STEAM, STARS), HEAD = S('H', '-9,5! -16,2 -13,-5! -13,-13 -4,-12! 1,-19 8,-13! 16,-14 14,-6! 19,-1 11,5!'), RUN = S('H', '3,-4,7 0,3,7 -4,11,8.4 -7,18,5', '14,-3,6 18,4,6 23,12,7.4 26,18,4'), POP = S('Y', '0,-4 3.6,-1 3,3.4 -2,4 -4,0');
    add('flask', 0.5, 0.52, () => {
      const p = hit(0.22, 0.34, 0.7, 0.6, 1.4) * k, q = max(0, p), r = soft(at(0.3, 0.52)) * (1 - soft(at(0.72, 0.94)));
      g.save(); g.clip(way(ALL).b, 'evenodd'); hang(0, 38, 0, 1, 1 + 0.04 * p); jelly(6, -48, 48, 12, (t) => 1 + 0.12 * p * sin(PI * clamp((t - 0.4) * 1.7)) - 0.05 * p, (t) => 2.4 * q * sin(t * 9 + u * 44) * (1 - t)); g.restore();
      bit(STARS, 5, 6, 0, 1 + 0.16 * q); bit(IRIS, 0, 19, 0.4 * sin(u * 30) * q, 1 + 0.34 * q); put(RUN, 2, -19, 0, 1, r); put(HEAD, 10, -24, 0, q, q * (1 + 0.1 * sin(u * 50)));
      fly(POP, 0.34, 0.74, 4, -34, -14, -6, 10, 2); fly(POP, 0.42, 0.88, 16, -34, 16, -4, 16, -2, 0.8);
    });
  }
  { // itself, again
    const F = from(0.86, -0.4, 1.8, -0.1, 25, -13, 0.12), TOP = cut(F('-21,-4 -8,-1 15,-1 15,-9 3,-15.6 -12,-12.6 -21,-7')), LOW = cut(F('-20,4.6 -8,-2 15,-3 16.4,11 0,12.4 -12,11.4 -20,6.4')), HEAD = join(TOP, LOW), MAW = S('H', '2,0! -14,-15 -27,-9 -20,0 -28,9 -13,13'), GULP = S('L', '0,0,1 -4,-6,3.6 -5,-12,1', '7,-3,1 7,-9,3.6 9,-15,1');
    add('infinitySign', 0.5, 0.24, () => {
      const p = hit(0.24, 0.31, 0.5, 1.2) * k, o = max(0, -p), q = max(0, p), t = at(0.34, 0.88), f = PI / 2 - TAU * t;
      hang(36, 6, 0.05 * o, 1 - 0.1 * p, 1 + 0.12 * p); but(HEAD); hole(HEAD, 'K'); const s = 1 + 0.42 * sin(PI * t) ** 0.5 * k; if (t > 0 && t < 1) lump(30 * sin(f) - 1, 4.5 + 12 * sin(2 * f), 14, s);
      g.save(); hang(33, -10, -0.16 * q + 0.1 * o, 1 + 0.14 * q + 0.06 * o, 1 + 0.14 * q + 0.06 * o, -2 * q + 3 * o, 0); if (o > 0.1) put(MAW, 30, -10, 0, 0.8, 0.8 * o); bit(LOW, 32, -11, -0.42 * o); bit(TOP, 32, -11, 0.5 * o); g.restore(); flash(GULP, 0.3, 0.6, 4, -17, -0.3);
    });
  }
  { // it suits you
    const BRUSH = cut('24,-45 49,-45 49,-20 41,-2 31,18 29,43 2,43 4,26 9.6,10 9.6,-4 16,-14'), FACE = S('L', '-11,-28 4,-24 13,-12 15,3 12,18 3,29 -11,33 -24,28 -34,16 -36,0 -33,-14 -24,-24'), HAIR = S('H', '40,-10,3 33,-19,11 20,-26,15 4,-28,15 -10,-25,13 -20,-19,7 -25,-12,1');
    add('mastersBrush', 0.5, 0.5, () => {
      const a = 0.1 * sin(PI / 2 * at(0, 0.18)) * (1 - soft(at(0.18, 0.4))), b = soft(at(0.18, 0.44)), c = soft(at(0.72, 0.98)), w = a - 0.98 * b * (1 - c), s = 1 - fall(at(0.72, 0.9)), n = beat(0.42, 0.8) * k;
      g.save(); hang(-10, 32, -0.08 * n, 1 + 0.04 * n, 1 + 0.06 * n); put(FACE, 0, 0); but(BRUSH); g.restore();
      if (b > 0 && s > 0.03) { g.save(); g.beginPath(); g.moveTo(10, 36); g.arc(10, 36, 90, -1.02 + min(0, w), -0.2); g.closePath(); g.clip(); hang(10, 36, 0, 1, 1, 0, 0); put(HAIR, 0, 0, 0, 1, 1); g.restore(); }
      bit(BRUSH, 10, 36, w * k, 1, 1 - 0.06 * sin(PI * b));
    });
  }
  { // tock
    const ROD = cut('-10,16 -12,22 -5,25 4,10 8,1 20,-1 23,-18 31,-37 21,-40 12,-22 2,-16 2,-4 -6,10'), TOCK = S('L', '2,-6,1 -5,-11,4.4 -9,-18,1', '-2,3,1 -9,1,4 -15,-2,1');
    add('metronome', 0.5, 0.42, () => {
      const w = 0.16 * sin(PI / 2 * at(0, 0.14)) * (1 - at(0.14, 0.24)) - 1.02 * fall(at(0.14, 0.3)) * (1 - fall(at(0.54, 0.7))) - 0.07 * ring(0.3, 0.54, 2) + 0.13 * ring(0.7, 1, 1.5), b = beat(0.29, 0.52) - beat(0.69, 0.95);
      hang(-5, 38, -0.1 * b * k, 1, 1); but(ROD); mirror(ROD, -4.5); bit(ROD, -6, 19, w); flash(TOCK, 0.29, 0.6, -28, -22, 0, 0.9);
    });
  }
  { // out
    const BALL = cut('3,-31 15,-28 26,-19 30,-6 37,4 34,17 23,28 8,33 -2,26 -8.6,22.6 -18.6,13.8 -24.4,4 -24.6,-4 -20,-15 -10,-25'), SPECS = cut('-39,-20 -32,-35 -18,-32 -10,-35 -10.6,-25.6 -20.8,-15.6 -25.4,-5 -34,-8'), STAR = cut('-42,3 -25.4,5 -19.6,14.8 -10.4,23.2 -15,26 -18,42 -32,37 -42,20'), TOOTH = cut('-14.4,26.4 -9.6,23.8 -3,27 1,33 -4,42 -17,42'), ALL = join(BALL, SPECS, STAR, TOOTH), DENT = S('L', '-19,9,1 -15,18,4.4 -6,25,1', '-27,9,1 -22,23,3.6 -9,32,1');
    add('dodgeball', 0.44, 0.38, () => {
      const p = hit(0.22, 0.28, 0.58, 0.9) * k, q = max(0, p), h = u < 0.28 ? 0 : 1, f = sin(PI * at(0.28, 0.98)) * k;
      but(ALL); g.fillStyle = P.ink; g.beginPath(); g.arc(3, -3, 26, 0, TAU); g.fill(); bit(STAR, -20, 21, 0.5 * p, 1 + 0.32 * p, 1 + 0.32 * p, 2 * q, -2 * q); g.save(); pull(3, -3, 2.36, 1 - 0.3 * p, 1 + 0.16 * p); hang(3, -3, -0.5 * p, 1, 1, -10 * p, 10 * p); part(BALL); g.restore();
      if (h) flash(DENT, 0.28, 0.56, -5, 6); bit(SPECS, -22, -20, -2.6 * f, 1, 1, -9 * f, -11 * f); bit(TOOTH, -8, 32, 3 * f, 1, 1, 12 * f, -4 * f);
    });
  }
  { // it is looking back
    const LIVE = cut('-26,-43 30,-43 30,-19 27,-3 9,-1 -7,1 -24,.5'), LOOK = cut('-17,-14 -10,-19 -2,-14 -1.6,-8 -9,-4 -17,-8'), GRAVY = S('H', '-3.6,0 0,-5 3.6,0 3,4.6 -3,4.6'), CLANK = S('L', '-1,-6,1 -6,-10,3.6 -9,-15,1', '-2,2,1 -8,2,4 -14,0,1');
    add('mysteryMeat', 0.5, 0.6, () => {
      const d = 15 * soft(at(0.02, 0.16)) * (1 - outBack(at(0.4, 0.52))), j = ring(0.16, 0.42, 3) * k, p = outBack(at(0.4, 0.52)) * (1 - soft(at(0.76, 1))) * k, b = beat(0.4, 0.62) * k;
      flash(CLANK, 0.18, 0.4, -27, 4, 0, 0.8); hang(0, 38, 0.2 * j, 1 + 0.06 * b, 1 - 0.06 * b, 0, -4 * abs(j));
      g.save(); g.beginPath(); g.rect(-60, -70, 120, 70); g.clip(); g.translate(0, d); hang(0, 0, 0.05 * p, 1 + 0.12 * p, 1 + 0.16 * p); part(LIVE); if (p > 0) bit(LOOK, -9, -11, 0, 1 + 0.4 * p, 1 + 0.4 * p, 0.8 * sin(TAU * at(0.5, 0.86)), 0); g.restore();
      but(LIVE); fly(GRAVY, 0.41, 0.82, -22, -10, -18, -16, 36, 1); fly(GRAVY, 0.42, 0.9, 20, -12, 18, -14, 34, -1, 0.8);
    });
  }
  { // there was a crack there anyway
    const EAST = S('H', '0,-7! 9,0! 0,7! 3,0!'), WEST = S('H', '0,-6! -8,0! 0,6! -3,0!');
    add('pangaea', 0.44, 0.46, () => {
      const p = hit(0.2, 0.29, 0.66, 0.55) * k; flash(EAST, 0.28, 0.76, 41, 1, 0, 0.9); flash(WEST, 0.28, 0.76, -37, -21, 0, 0.8); flash(WEST, 0.32, 0.8, -36, 22, 0, 0.8);
      band(-48, -7.6, -7 * p); band(9, 48, -7 * p); band(-9, 10.4, 9 * p);
    });
  }
  { // more
    const JEANS = cut('-34,-2 -8,-2.4 10,-4 28,-3 40,-2 40,47 -34,47'), SEAM = cut('-28,-6 26,-8 27,3 -28,4'), STARE = cut('-11,-21 10,-21 10,-10 -11,-10'), PULL = S('L', '0,0,1 9,-2.4,5 22,-1,1');
    add('pocketVoid', 0.48, 0.48, () => {
      const p = hit(0.2, 0.34, 0.66, 0.4) * k, q = max(0, p); hang(0, -4, 0, 1, 1, 0, 3 * q);
      for (let i = 0; i < 5; i++) { const t = at(0.14 + 0.07 * i, 0.44 + 0.07 * i), a = i * 1.257 + 0.5 + 0.9 * t; if (t > 0 && t < 1) put(PULL, cos(a) * lerp(23, 8, t * t), -9 + sin(a) * lerp(19, 6, t * t), a, 0.95 * (1 - t * t * 0.7), 1.1 * sin(PI * pow(t, 0.7))); }
      if (p < 0) hole(SEAM, 'K'); bit(JEANS, 0, -8, -0.05 * p, 1 - 0.34 * p, 1 - 0.4 * p); g.save(); hang(0, -14, 0.24 * p, 1 + 0.2 * p, 1 + 0.2 * p); but(JEANS); bit(STARE, 0, -15, -0.24 * p, 1 + 0.45 * q); g.restore();
    });
  }
  { // two beats, and one of them is a wink
    const EYE = cut('4,-7 8,-12 15,-11 17,-6 13,-1 6,-2'), NAP = S('K', '-6,0,1 0,2.4,3.4 6,-1,1'), DOWN = S('T', '-9,2,.8 -3,-2,4.6 4,-3,4 10,-1,.8');
    add('ravenQuill', 0.5, 0.4, () => {
      const w = (0.35 * sin(PI * at(0, 0.18)) - 1 * sin(PI * at(0.14, 0.52)) + 0.55 * sin(PI * at(0.48, 0.78)) - 0.3 * sin(PI * at(0.76, 1))) * k;
      fly(DOWN, 0.28, 0.92, -14, -8, -16, 8, 26, -1.6); bend(-22, 30, -0.91, 16.5, 5, 0.15 * w, 26);
      if (u > 0.26 && u < 0.62) { const h = 0.15 * w; g.save(); g.translate(-22, 30); g.rotate(-0.91); for (let i = 1; i < 3; i++) { g.translate(16.5 * i, 0); g.rotate(h); g.translate(-16.5 * i, 0); } g.rotate(0.91); g.translate(22, -30); hole(EYE, 'K'); put(NAP, 10.6, -6, -0.2, 0.9); g.restore(); }
    });
  }
  { // it can also do this
    const COMIC = cut('-45,-42 1,-42 1.4,-33 4.6,-20 0.4,-12 4.4,0 0.2,10 3.4,20 -2,34 -3,42 -45,42'), RIP = S('Y', '0,-39! 6,-20! 1,-18! 8,2! 2,3! 6,20! -1,38! -3,19! 1,17! -7,0! -1,-2! -5,-20! 0,-21!');
    add('twoFaces', 0.44, 0.44, () => {
      const p = hit(0.18, 0.27, 0.66, 0.35) * k, q = max(0, p);
      put(RIP, 0.6, 0, 0.12 * q, 1.1 * min(1, 2 * q), 1.05 * min(1, 2 * q)); g.save(); hang(4, 34, 0.12 * p, 1, 1, 7.6 * p, 3 * p); but(COMIC); g.restore(); bit(COMIC, -4, 34, -0.12 * p, 1, 1, -7.6 * p, -4 * p);
    });
  }
  { // and again. And again
    const VEE = cut('-19,-23 11,-25 13,13 -4,15 -17,11'), KEYED = S('L', '4,-5,1 -3,-8,4 -9,-13,1', '2,4,1 -6,4,4 -12,2,1', '6,12,1 1,17,4 -4,23,1');
    add('ctrlV', 0.42, 0.44, () => {
      const p = hit(0.16, 0.23, 0.68, 0.35) * k, q = max(0, p), a = outBack(at(0.26, 0.38)) * (1 - fall(at(0.7, 0.84))) * k, b = outBack(at(0.36, 0.48)) * (1 - fall(at(0.64, 0.78))) * k;
      for (const o of [b * 11, a * 5.6]) if (o > 0.3) { g.save(); g.translate(o, -o); all(); g.restore(); }
      hang(-2, 4, 0, 1 - 0.07 * p, 1 - 0.07 * p, -4 * q, 4 * q); all(); bit(VEE, -3, -5, 0, 1 + 0.16 * q); flash(KEYED, 0.22, 0.56, -36, 14, 0, 0.8);
    });
  }
  { // it fits everything
    const HAT = cut('1,-34 4,-42 22,-41 35,-24 31,-13 22,-13 12,-24'), BITE = cut('-13,-5 3,5 7,18 -1,41 -33,41 -33,20 -16,6'), BOTH = join(HAT, BITE), TURNED = S('L', '-12,-7,1 -3,-12,4.4 8,-9,1', '12,7,1 3,12,4.4 -8,9,1');
    add('skeletonKey', 0.48, 0.44, () => {
      const p = hit(0.18, 0.28, 0.68, 0.35, 1.5) * k, q = max(0, p), jaw = 3.4 * abs(sin(TAU * 1.5 * at(0.32, 0.7))) * q, h = hop(0.2, 0.42) * k;
      flash(TURNED, 0.26, 0.62, 32, -30, 0.8, 0.8); flash(TURNED, 0.26, 0.62, -30, -26, -0.8, 0.8); hang(0, 2, -1.45 * p); but(BOTH); bit(HAT, 18, -24, 0.3 * h, 1, 1, 5 * h, -8 * h); bit(BITE, 0, 4, 0.12 * jaw / 3.4, 1, 1, -0.5 * jaw, 0.87 * jaw);
    });
  }

  // ============================================================ contraband. Used once, and then it was never there

  { // all of it, in one go
    const HEART = S('H', '0,10! -8,2 -10,-4 -6,-9 -2,-7 0,-3! 2,-7 6,-9 10,-4 8,2'), SLURP = S('L', '-4,0,1 -8,-6,3.6 -9,-12,1', '4,-1,1 9,-6,3.6 11,-12,1');
    add('pocket_juiceBox', 0.5, 0.42, () => {
      const a = soft(at(0.06, 0.34)), b = fall(at(0.44, 0.56)), c = fall(at(0.72, 0.9)), h = outBack(at(0.5, 0.64)) * (1 - fall(at(0.86, 1)));
      flash(SLURP, 0.12, 0.42, 18, -34, 0.4, 0.8);
      g.save(); hang(-5, 38, 0.06 * sin(u * 70) * a * (1 - b), (1 + 0.24 * b) * (1 - c), (1 + 0.05 * a - 0.8 * b) * (1 - c)); if (c < 1) { band(-48, -19.4, 0); jelly(-4, -20, 44, 24, (t) => 1 - 0.58 * a * k * pow(sin(PI * clamp((t - 0.06) / 0.84)), 1.2)); } g.restore();
      if (h > 0) put(HEART, -3, lerp(22, -22, rise(at(0.48, 0.9))), 0.12 * sin(u * 30), 1.5 * h * k);
    }, true);
  }
  { // drop it and look somewhere else
    const FUG = S('Y', '-17,8! -24,3 -18,-5! -18,-15 -7,-14! 0,-22 11,-14! 21,-11 17,-3! 23,4 15,8! 6,12 -2,9! -10,13 -17,8!'), STINK = S('K', '-7,3,1 -4,-3,3 1,2,3 6,-4,1'), PEG = S('H', '-3,-8! 1,-8! 1.6,0! 5,-7! 8,-5! 3,8! -2,8!');
    add('pocket_stinkBomb', 0.5, 0.56, () => {
      const d = -10 * sin(PI / 2 * at(0, 0.18)) * (1 - at(0.18, 0.28)) + 5 * fall(at(0.18, 0.28)), q = beat(0.26, 0.4), s = (i) => outBack(at(0.3 + 0.03 * i, 0.46 + 0.03 * i)) * (1 - fall(at(0.7 + 0.05 * i, 0.9 + 0.05 * i))) * k, w = 14 * rise(at(0.62, 1));
      if (u < 0.36) { g.save(); hang(0, 34, 0.1 * sin(u * 60) * at(0, 0.18), 1 + 0.2 * q, 1 - 0.28 * q, 0, d); all(); g.restore(); }
      const a = s(0), b = s(1), c = s(2); put(FUG, -20 - w * 0.5, 16, -0.1, a); put(FUG, 20 + w * 0.6, 14, 0.12, -1.05 * b, 1.05 * b); put(FUG, 0, -12 - w * 0.6, 0, 1.4 * c); put(STINK, -20 - w * 0.5, 14, 0, a); put(STINK, 19 + w * 0.6, 12, 0, b); put(STINK, 0, -14 - w * 0.6, 0, 1.4 * c);
      fly(PEG, 0.3, 0.84, 0, 12, 20, -34, 50, 5);
    }, true);
  }
  { // it corrects itself
    const ST = [S('L', '-38,2,9 -22,-2,15 2,1,17 24,-2,15 39,1,8'), S('L', '39,3,8 22,-2,16 0,2,17 -24,-1,15 -39,2,9'), S('L', '-37,-1,9 -20,2,15 3,-2,17 25,1,16 38,-2,8')];
    add('pocket_whiteOut', 0.5, 0.44, () => {
      if (u < 0.52) { hang(0, 36, 0, 1, 1); g.save(); hang(0, 0, 0.12 * sin(TAU * 3 * at(0, 0.24)) * (1 - at(0.1, 0.24)), 1); all(); g.restore(); }
      for (let i = 0; i < 3; i++) {
        const a = rise(at(0.12 + 0.13 * i, 0.24 + 0.13 * i)), b = fall(at(0.64 + 0.07 * i, 0.84 + 0.07 * i)), x = i % 2 ? 40 : -40; if (a <= 0 || b >= 1) continue;
        g.save(); hang(x, -23 + 23 * i, 0, a, 1); put(ST[i], 0, -23 + 23 * i, i % 2 ? 0.04 : -0.05, 1, 1.45 * (1 - b)); g.restore();
      }
    }, true);
  }
  { // heart rate: yes
    const JET = S('L', '-7,-2! 7,-2! 9,6 14,12 7,11! 8,19 3,13! 0,25 -3,13! -9,20 -7,11! -14,12 -9,6'), BUZZ = S('Y', '0,0,1 4,-4,4 9,-5,1', '1,7,1 7,7,4 12,9,1');
    add('pocket_energyDrink', 0.48, 0.44, () => {
      const n = u < 0.5 ? sin(u * 100) * (0.4 + 2.4 * at(0, 0.5)) : 0, q = soft(at(0.3, 0.5)), t = at(0.52, 1), y = -52 * fall(t) , s = 1 - fall(at(0.7, 1));
      flash(BUZZ, 0.16, 0.38, 33, -8); flash(BUZZ, 0.32, 0.54, -33, -4, PI); if (t > 0 && t < 1) put(JET, 0, 26 + y * 0.8, 0, k * (1 - fall(at(0.76, 1))), k * (0.5 + 0.35 * hop(0.5, 1)) * (1 - fall(at(0.8, 1))));
      hang(0, 36, 0.07 * n * k * (t > 0 ? 0 : 1), (1 + 0.16 * q - 0.42 * soft(at(0.5, 0.62))) * s, (1 - 0.24 * q + 0.42 * soft(at(0.5, 0.62))) * s, 1.4 * n * k, y - 29 * (1 - s)); if (s > 0.02) all();
    }, true);
  }
  { // everybody knew. The water is always the last to hear of it
    const PIN = cut('13,-13 21,-25 24,-36 37,-36 39,-19 28,-17 17,-9'), KNOT = cut('-22,-36 -4,-40 4,-33 -1,-15.6 -12,-14.6 -18,-20'), SKIN = join(PIN, KNOT), WET = S('T', '0,-7 4,1 2.6,6 -2.6,6 -4,1'), RAG = S('H', '-7,-3! 0,-1! 8,-6! 4,2! 7,8! -2,4! -8,6! -4,0!'), SNAP = S('L', '16,-21,1 22,-27,4 26,-33,1', '25,-6,1 32,-7,4 39,-6,1', '-24,-18,1 -30,-24,4 -34,-31,1', '-29,0,1 -36,1,4 -42,0,1');
    add('pocket_waterBalloon', 0.5, 0.36, () => {
      const a = sin(PI / 2 * at(0, 0.16)) * (1 - fall(at(0.16, 0.24))), b = fall(at(0.16, 0.24)), t = at(0.24, 0.58), f = fall(at(0.56, 0.68)), c = fall(at(0.76, 1)), out = 1 - fall(at(0.62, 0.86)), w = 3 * (1 - 0.5 * t) * k;
      if (u > 0.24) { flash(SNAP, 0.24, 0.46, -3, 6); fly(RAG, 0.24, 0.9, -8, -20, -22, -18, 40, 6); fly(RAG, 0.24, 0.8, 12, -8, 20, -22, 44, -5, 0.7); }
      if (c < 1) {
        g.save(); hang(-3, 37, -0.06 * a, (1 + 0.08 * a + 0.36 * f) * (1 - c), (1 - 0.07 * a - 0.84 * f) * (1 - c)); g.clip(way(SKIN).b, 'evenodd');
        if (u < 0.24) { all(); g.restore(); g.save(); hang(-3, 37, -0.06 * a, 1 + 0.08 * a, 1 - 0.07 * a); part(KNOT); } else jelly(-3, -34, 42, 24, (y) => 1 + 0.03 * w * sin(y * 13 + t * 16) * (1 - f), (y) => w * sin(y * 11 - t * 19) * (1 - f)); g.restore();
      }
      fly(WET, 0.62, 0.92, -14, 26, -18, -34, 36, 0.3); fly(WET, 0.62, 0.97, 12, 26, 16, -38, 42, -0.3); fly(WET, 0.64, 0.99, -2, 26, 2, -46, 44, 0, 0.9);
      if (out > 0.02) bit(PIN, 26, -24, 0.5 * at(0.5, 0.86), out, out, 6 * a - 10 * b, -6 * a + 10 * b + 30 * fall(at(0.5, 0.86)));
    }, true);
  }
  { // it does fly
    const WAKE = S('L', '0,0,1 -7,1,4 -15,0,1');
    add('pocket_paperPlane', 0.5, 0.42, () => {
      const a = sin(PI / 2 * at(0, 0.22)) * (1 - soft(at(0.22, 0.34))), t = at(0.22, 1), e = t * t * (1.6 - 0.6 * t), w = -TAU * soft(at(0.42, 0.8)), s = 1 - 0.72 * soft(at(0.26, 0.8)) - 0.28 * fall(at(0.8, 1));
      const X = (e1) => -8 + 50 * e1 - 15 * sin(TAU * e1), Y = (e1) => 4 - 44 * e1 + 13 * (1 - cos(TAU * e1)) * (e1 < 1 ? 1 : 0), x = lerp(0, X(e), min(1, t * 6)), y = lerp(0, Y(e), min(1, t * 6));
      for (let i = 1; i < 4; i++) { const v = t - i * 0.11; if (v > 0.12 && t < 1) { const f = v * v * (1.6 - 0.6 * v), h = f + 0.02; put(WAKE, X(f), Y(f), Math.atan2(Y(h) - Y(f), X(h) - X(f)), (1 - 0.25 * i) * k * (1 - fall(at(0.86, 1))), 0.9 * (1 - 0.25 * i)); } }
      g.translate(x - 8 * a, y + 7 * a); if (s > 0.02) { g.rotate(w + 0.12 * a); g.scale(s * (1 + 0.14 * sin(PI * at(0.22, 0.44))), s); all(); }
    }, true);
  }
  { // down to the last drop
    const PEN = cut('-7,14 -9,2 0,-40 10,-41 41,-31 40,2 26,13 8,13.4 4,19 -4,19.4'), DRY = S('Y', '-10,0,1 0,-2,4 10,0,1');
    add('pocket_highlighter', 0.5, 0.36, () => {
      const l = 1 - 0.88 * at(0.12, 0.66), x = 15 * sin(TAU * 2 * at(0.12, 0.66)) * (1 - 0.3 * u) - 9 * soft(at(0, 0.16)), s = 1 - fall(at(0.62, 0.72)), e = fall(at(0.66, 1));
      if (e < 1) { g.save(); hang(38, 24, 0, 1 - e, 1 + 0.4 * sin(PI * at(0.12, 0.8)) * k); but(PEN); g.restore(); } if (u > 0.1) flash(DRY, 0.62, 0.9, 6, 4, -0.3, 0.9);
      if (s > 0.02) { g.save(); hang(-1, 17, 0.3 * cos(TAU * 2 * at(0.12, 0.66)) * at(0.1, 0.2), s, s, x, -5 * hop(0, 0.16)); pull(-1, 17, -1.07, l, 1 + 0.2 * (1 - l)); part(PEN); g.restore(); }
    }, true);
  }
  { // listen
    const POP = S('Y', '0,-12! 3,-4! 11,-7! 6,0! 12,7! 3,5! 0,13! -3,5! -11,8! -6,0! -12,-6! -3,-4!'), LAST = S('H', '0,-34! 6,-14! 22,-27! 16,-8! 36,-4! 17,5! 28,22! 9,15! 3,34! -6,16! -23,25! -15,7! -35,3! -16,-6! -25,-24! -7,-14!'), ROCK = S('T', '-5,-3! 1,-6! 6,-2! 4,4! -3,5!');
    add('pocket_popRocks', 0.5, 0.72, () => {
      let n = 0; const o = [-25, -18, 26, -10, -23, 14, 24, 18]; for (let i = 0; i < 4; i++) { const b = beat(0.06 + 0.13 * i, 0.26 + 0.13 * i); n += b * (i % 2 ? -1 : 1); }
      const q = soft(at(0.5, 0.66)), on = u < 0.68, s = on ? 0 : 1.06 * (0.75 + 0.25 * rise(at(0.68, 0.74))) * (1 - fall(at(0.82, 1)));
      if (on) { g.save(); hang(0, 32, 0.24 * n * k, 1 + 0.12 * abs(n) + 0.2 * q, 1 - 0.1 * abs(n) + 0.12 * q, 0, -6 * abs(n) * k); all(); g.restore(); }
      for (let i = 0; i < 4; i++) flash(POP, 0.06 + 0.13 * i, 0.26 + 0.13 * i, o[i * 2], o[i * 2 + 1], i, 1.15); put(LAST, 0, 0, 0.3, s * k); fly(ROCK, 0.69, 1, 10, -10, 26, -20, 18, 4); fly(ROCK, 0.69, 0.98, -12, -6, -26, -16, 20, -4); fly(ROCK, 0.7, 1, 2, 12, 6, 16, 6, 3);
    }, true);
  }
  { // six. What a surprise
    const KNOCK = S('L', '-8,0,1 -14,-4,4 -20,-5,1', '8,0,1 14,-4,4 20,-5,1');
    add('pocket_loadedDie', 0.5, 0.6, () => {
      const a = at(0, 0.2), r = at(0.2, 0.58), h = r < 0.55 ? hop(0.2, 0.41) * 9 : hop(0.41, 0.58) * 5, w = 0.24 * sin(TAU * 3 * a) * (1 - r) * (r > 0 ? 0 : 1) + TAU * rise(r), b = beat(0.4, 0.56) * 0.7 + beat(0.57, 0.8), c = fall(at(0.8, 0.98));
      flash(KNOCK, 0.4, 0.6, -2, 38, 0, 0.8); flash(KNOCK, 0.57, 0.84, 3, 38, 0, 1); if (c >= 1) return;
      hang(0, 34, 0, (1 + 0.12 * b) * (1 + 0.5 * c) * (1 - fall(at(0.93, 1))), (1 - 0.15 * b) * (1 - c)); hang(0, 0, w, 1, 1, (3 * sin(TAU * 3 * a) * (r > 0 ? 0 : 1) - 7 * hop(0.2, 0.58)) * k, -(4 * a * (1 - r) + h) * k); all();
    }, true);
  }
  { // excused
    const HEAT = cut('-1,14 19,-30 20,-42 42,-42 43,-18 25,34 6,33 -3,24'), FEVER = S('H', '0,0,3 2,-6,5 7,-9,4 12,-7,1', '-1,-1,3 -4,-6,4 -9,-6,1'), OVER = cut('-2,14 15,-22 14,18 6,31 -3,24'), CREASE = S('K', '-1,-30,1 0,0,2.4 -1,30,1');
    add('pocket_doctorsNote', 0.5, 0.34, () => {
      const q = soft(at(0.08, 0.24)) * (1 - soft(at(0.44, 0.54))), n = sin(u * 80) * q, a = soft(at(0.48, 0.6)), b = soft(at(0.62, 0.74)), c = fall(at(0.8, 1)), out = 1 - fall(at(0.46, 0.6));
      if (c < 1) { g.save(); hang(-14, 10, -0.1 * c, (1 - 0.5 * a) * (1 - 0.6 * c), (1 - 0.5 * b) * (1 - 0.6 * c), 12 * a, 34 * c); but(HEAT); hole(OVER, 'L'); if (a > 0.3) put(CREASE, -10, 0, -0.09, 1); g.restore(); }
      if (out > 0.02) { bit(HEAT, 9, 24, 0.12 * n, (1 + 0.2 * q) * out, (1 + 0.2 * q) * out, 1.2 * n, 0); flash(FEVER, 0.18, 0.5, 32, -36, 0.2, 1); }
    }, true);
  }

  // ============================================================ what is lit. Whole pictures only: these were drawn by BT.Things
  { // it leans in, sees something, and there is a flash on the glass
    const GLINT = S('L', '0,-15! 3,-3! 15,0! 3,3! 0,15! -3,3! -15,0! -3,-3!'), HEAT = S('Y', '-22,-26,1 -28,-33,4 -32,-37,1', '-6,-34,1 -7,-42,4 -7,-46,1', '-32,-8,1 -40,-9,4 -45,-9,1');
    add('magnifier', 0.44, 0.44, () => { const p = hit(0.2, 0.34, 0.68) * k; g.save(); hang(30, 32, -0.3 * p, 1 + 0.14 * p, 1 + 0.14 * p); all(); g.restore(); flash(HEAT, 0.32, 0.86, 0, 0); flash(GLINT, 0.34, 0.8, -12, -13, 1.2 * u); });
  }
  { // somebody has pushed them, and they come on one after the other
    const ON = S('Y', '0,-13! 3,-4! 12,-5! 6,2! 9,11! 0,6! -9,11! -6,2! -12,-5! -3,-4!');
    add('stringLights', 0.5, 0.5, () => { g.save(); hang(0, -34, 0.24 * ring(0.06, 1, 1.5) * k, 1, 1 + 0.05 * beat(0.1, 0.5)); all(); g.restore(); flash(ON, 0.14, 0.52, -26, 24, 0.2, 0.9); flash(ON, 0.3, 0.68, 0, 38, 0.5, 0.9); flash(ON, 0.46, 0.86, 27, 24, 0.9, 0.9); });
  }
  { // bent between two hands until it cracks
    const CRACK = S('L', '-14,-16! -3,-7! 1,-22! 5,-7! 17,-13! 8,0! 18,9! 5,6! 1,20! -3,7! -15,12! -7,0!'), DROP = S('Y', '-3,-2.6! 2.6,-3! 3,2.4! -2.4,3!');
    add('glowStick', 0.46, 0.46, () => { const p = hit(0.3, 0.38, 0.64, 1) * k, up = max(0, -p), q = max(0, p); g.save(); pull(0, 0, -0.93, 1 - 0.2 * up + 0.16 * q, 1 + 0.18 * up - 0.05 * q); all(); g.restore(); flash(CRACK, 0.36, 0.66, -2, 2, 0.3); fly(DROP, 0.38, 0.9, -6, 0, -26, -16, 18, 3, 1.3); fly(DROP, 0.38, 0.94, 6, 4, 26, -10, 16, -3, 1.3); fly(DROP, 0.4, 0.86, 0, -4, 8, -28, 14, 2, 1.1); });
  }
  { // once round, and spots on every wall
    const SPOT = S('L', '-4,-3! 4,-3.4! 4.4,3! -3.6,3.4!'), STAR = S('Y', '0,-12! 2.6,-2.6! 12,0! 2.6,2.6! 0,12! -2.6,2.6! -12,0! -2.6,-2.6!');
    add('discoBall', 0.54, 0.3, () => { const w = TAU * soft(at(0.06, 0.8)), b = beat(0.1, 0.9) * k; g.save(); hang(0, 6, 0.05 * sin(w), 1 - 0.34 * sin(w) * sin(w), 1 + 0.04 * b); all(); g.restore(); [[-30, -8], [-24, 20], [28, 10], [30, -18], [2, -34]].forEach(([dx, dy], i) => fly(SPOT, 0.16 + 0.06 * i, 0.72 + 0.05 * i, dx * 0.4, 4 + dy * 0.4, dx * 0.7, dy * 0.7, 0, 0.6, 1.2)); flash(STAR, 0.5, 0.92, 20, -16, 0.4); });
  }

  /* four fingers: together this way, together that way */
  add('cootieCatcher', 0.46, 0.32, () => { const a = beat(0.1, 0.46) * k, b = beat(0.44, 0.86) * k; g.save(); hang(0, 6, 0.12 * b - 0.1 * a, 1 - 0.4 * a + 0.14 * b, 1 + 0.12 * a - 0.36 * b); all(); g.restore(); });

  // ---- anybody nobody has thought of yet: a hop and a landing
  add('', 0.4, 0.4, () => { const p = hit(0.2, 0.3, 0.6) * k; hang(0, 38, 0, 1 - 0.1 * p, 1 + 0.12 * p, 0, -7 * max(0, p)); all(); });

  /* scale and nudge while it moves, measured from the finished acts at their hardest, so that nothing leaves its box */
  const ROOM = {
    sharpener: [0.97, -2, 0], straightedge: [0.96, 1.5, 0], bullseye: [1, -0.1, 0], paperclip: [1, 2.6, 0], stickerStar: [1, -1.6, 0], gum: [1, -3.1, 0], candyWrapper: [0.98, -2.2, 0],
    whoopee: [1, -3.6, 0], fork: [0.97, 0, 1.2], eraser: [1, -6.6, 0], magnet: [1, 0, -2.1], candycane: [1, 0, 2.6], laminator: [1, 0, -0.6], vendingKey: [0.97, -3.7, -0.2],
    piggyBank: [0.95, 0.5, 0], firecracker: [0.98, -1.2, 0], lunchMoney: [1, 0, 1.6], goldChart: [1, -1.6, 0], chalkDust: [0.94, 0, -5.4], studyGuide: [1, 0, 0.1], stamp: [0.99, -1, 0],
    fountainPen: [1, -1.1, 0.6], ruler: [1, 0, 1.1], allowance: [1, 0, 5.1], juiceBox: [1, -1.1, 5.1], couponBook: [1, -0.1, 0], tutor: [1, 0, 3.6], megaphone: [0.99, -0.7, 0],
    dominoes: [1, -1.1, 0], extraCredit: [0.95, -3.1, 0], skippingStone: [1, 0, 0.1], mathTest: [1, 0, -1.1], connectDots: [0.95, 0, 0], principalsPhone: [0.98, -3, 0], redPen: [0.95, 0, -1],
    bleeder: [0.89, -0.2, 0], photocopier: [1, 0.1, 0], bicorneHat: [1, -1.1, 0], stolenThunder: [1, 0, -3.1], beanstalk: [1, 0, 0.6], newtonsApple: [0.93, -1.6, 0], flask: [1, 0, 0.6],
    mastersBrush: [1, -1.6, 0], metronome: [1, 0.1, 0], pangaea: [1, -1.6, 0], pocketVoid: [0.98, -0.5, -1], twoFaces: [0.91, -0.7, 0], ctrlV: [0.99, -1.7, 1.2], skeletonKey: [1, 5.1, 0.1],
    pocket_stinkBomb: [0.98, -1.5, 2], pocket_energyDrink: [0.97, -0.5, 6.4], pocket_paperPlane: [0.98, -3.5, 0], pocket_loadedDie: [1, 2.6, 4.6], pocket_doctorsNote: [1, -1.1, 0],
  };

  // ---- on stage

  /* the sprites belong to BT.Icons, and it chooses one by what the canvas says of its scale. So it is asked once, for the size at rest,
     with this instead of a canvas. A picture that is squeezed in an act must never be a reason to paint a new one */
  const hand = { cv: null, m: { a: 1, b: 0 }, getTransform() { return this.m; }, drawImage(c) { this.cv = c; } };
  let worn = null, dye = null;
  const inks = (p) => { if (!p || !p.ink) return BT.Icons.PALETTES[p === 'ink' ? 'ink' : 'color']; if (p !== worn) { worn = p; dye = { light: p.pale || p.light, hot: p.hot, accent: p.accent, deep: p.deep, ink: p.ink, mono: false }; } return dye; };
  const NONE = {};

  function draw(to, id, x, y, size, when, o = NONE) {
    const a = actOf(id);
    if (!(when > 0) || when >= 1) { if (!(when >= 1 && o.gone)) BT.Icons.draw(to, id, x, y, size, o); return; }
    const m = to.getTransform(); hand.m.a = hypot(m.a, m.b) || 1; BT.Icons.draw(hand, id, 0, 0, size, o); if (!hand.cv) return;
    g = to; cv = hand.cv; P = o.spent ? BT.Icons.PALETTES.ink : inks(o.palette); k = 0.8 + 0.25 * clamp(o.big === undefined ? 0.5 : o.big); z = sin((o.seed || 0) * 12.9898);
    u = BT.Stage && BT.Stage.calm ? a.peak : when;
    g.save(); g.translate(x, y); g.scale(size / 64, size / 64);
    const r = a === ACT[id] && ROOM[id]; if (r) { const e = soft(clamp(min(u, 1 - u) * 7)), f = 1 - (1 - r[0]) * e; g.translate(r[1] * e, r[2] * e); g.scale(f, f); }
    if (a.once && !o.gone && !(BT.Stage && BT.Stage.calm)) {      // somebody only wants to see it: it is gone, and there is another one
      if (when > 0.8) { const s = edge(outBack((when - 0.8) / 0.2)); g.scale(s, s); all(); g.restore(); return; }
      u = when / 0.8;
    } else if (o.gone && !a.once && u > 0.7 && u === when) { const s = max(0.001, 1 - fall((u - 0.7) / 0.3)); hang(0, 0, 0, s); }
    a.fn(); g.restore();
  }

  const secs = (id) => actOf(id).secs, again = (id, t) => { const s = secs(id); return !(t < s) ? 0 : t < 0.34 * s ? t : 0.14 * s; };
  const warm = (id) => { const a = actOf(id); if (a && a.kit) { a.kit.forEach((q) => { if (q.list) way(q); else { q.f.p; if (!q.bare) q.b.p; } }); a.kit = null; } };

  BT.Acts = { draw, warm, again, secs, has: (id) => !!id && !!(ACT[id] || (BT.Things && BT.Things[id])) };
})(window.BT = window.BT || {});
