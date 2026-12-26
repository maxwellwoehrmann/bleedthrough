/* TIC TAC GO: BT.Things, the pictures of everything one can own. This is drawer 0: the knives (BT.Cut), and the nine pictures all the others measure themselves by.

   A PICTURE is a function that paints one thing round 0,0, contour and all between -46 and 46:

     T.stamp = (g) => {
       body(g, '-9,12! -7,-6 -18,-19 -1,-43 17,-19 7,-6 9,12!', C.teal, '3,-60! 60,-60! 60,20! 2,20! 2,-4 10,-22');      // shape, color, and the part of it that lies in the shadow
       body(g, '-40,18! -34,7! 33,6! 39,18! 39,38! -41,39!', C.paper, null, () => flat(g, '-60,29! 60,27! 60,60! -60,60!', C.blue));      // no shadow, but something printed on it
       gleam(g, [[-11, -21], [-10.5, -31, 6], [-3, -37]]);
     };

   Shapes are written 'x,y x,y! x,y': the line goes through these points in a curve, and a ! is a corner. The light comes from the upper left.

     body(g, shape, color, dark, inside, w)   a closed shape. Its contour swells by itself: 3 thin where the light comes from, 7 fat where it does not (w: [3, 7]). dark: a shape, or a list of them, in black.
                                    inside(g): planes, stripes, holes, everything that lies on it. dark and inside are cut off under the contour, so let them hang out over the edge, far: then no color can peek out
     flat(g, shape, color)          a plane without a contour. Only inside a body, or on top of one
     line(g, [[x, y, width, corner], ...], color)    a stroke, ink if nobody says otherwise. Exactly as wide as you write; without a width it runs out into a point. true: a sharp corner
     gleam(g, [[x, y, width, corner], ...])          the same in cream: ONE per picture, upper left. Either a bent blade ([[x, y], [x, y, 6], [x, y]]) or a wedge ([[x, y, 4.4, true], [x, y]])
     dot(g, x, y, rx, ry, color, turn)               an ellipse without a contour
     cord(g, 'x,y x,y! x,y', width, color, loop)     a string, a wire, a handle: a line of one width with a contour round it. loop true: it closes. Where it runs over itself, draw it in two pieces, the upper one last
     hole(g, shape)                 one can look through it, and it has its own contour: a key, a ring, the handles of scissors. After the body it is in
     oval(x, y, rx, ry, turn)       the shape of an ellipse, for body.   box(x, y, w, h, lean)   of a rectangle round x, y.   move(shape, x, y, turn, k)   any shape, moved, turned, k times as big.   flip(shape)   left is right
     at(g, x, y, turn, k, fn)       everything in fn moved, turned, k times as big, and body still knows where the light is and how fat a contour has to be. (With g.rotate it would not)
     X(g, x, y, size, { v, turn, col, ink })   O(...)   the game's own marks. col, ink: pressed through, printed, faded, instead of blue or red
     word(g, 'TEXT', x, y, size, color, turn)        League Spartan, capitals, x, y its middle. Nothing under 14: nobody could read it
     C                              the colors, and there are no others: ink cream paper blue carbon light red yellow wood pink teal green violet steel skin
   Every shape is worked out once and kept, whoever draws. No Math.random, no clock.

   WHAT WENT WRONG HERE BEFORE IT WENT RIGHT
     A round dot on something light, with a wedge under it, is an eye and a beak: the first sharpener was a duck. Look at the big one and ask whether it looks back at you
     A plane that ends exactly where the shadow begins leaves a thin colored line. Let it run on under the shadow
     On night the shadow is gone, and what is left has to be the thing still. So a shadow takes a quarter of a shape, not half of it, and never the part one knows it by
     A cream gleam on cream or paper is nothing. Then there is none
     Four pieces are too many for 26 px. The best ones here are one big shape and one thing on it
     Turning with g.rotate turns the light as well. at() does not, and neither does move()

   LOOK AT IT   node tools/things.mjs out.png 'file=3' (or 'ids=a,b,c', and '&big=1' for the corrections). It prints what is wrong as well: sticks out, too small, not in the middle, too heavy, a foreign color. */
(function (BT) {
  'use strict';
  const { knife, sample } = BT.Ink, T = BT.Things, W = [3, 7], LIGHT = 1;
  const C = { ink: '#120e18', cream: '#fffaf0', paper: '#f7f1e3', blue: '#1729b4', carbon: '#2a3a9e', light: '#aebcf5', red: '#d3231b', yellow: '#ffc914', wood: '#e58a3c', pink: '#ff7fae', teal: '#1f9d8b', green: '#3fa34d', violet: '#7a4bd0', steel: '#c3cfe0', skin: '#f0c9a0' };

  // ---------------------------------------------------------------- the knives
  const kept = new Map(), keep = (key, make) => { let v = kept.get(key); if (!v) kept.set(key, (v = make())); return v; }, r2 = (v) => Math.round(v * 100) / 100;
  let tilt = 0, zoom = 1;      // how far at() has turned and blown up what is being painted: the light does not turn with it, and a contour stays as fat as it is
  function at(g, x, y, turn, k, fn) { const a = tilt, z = zoom; g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); tilt += turn; zoom *= k; try { fn(g); } finally { tilt = a; zoom = z; g.restore(); } }
  const plane = (str) => keep(str, () => knife.form(str, { w: [0, 0], step: 2 }).inn.p[0]), flat = (g, str, color) => { g.fillStyle = color; g.fill(plane(str)); };
  /* color first, a little over its edge; what lies on it and its shadow; and the contour comes last, so that nothing is left outside of it */
  function body(g, str, color, dark, inside, w = W) {
    const a = r2(LIGHT - tilt), thin = r2(w[0] / zoom), thick = r2(w[1] / zoom), f = keep([str, a, thin, thick].join('|'), () => { const q = knife.form(str, { w: [thin, thick], shade: a, step: 2 }), rest = new Path2D(); rest.rect(-400, -400, 800, 800); rest.addPath(q.inn.p[0]); return { mid: q.mid.p[0], out: q.out.p[0], rest }; });
    g.fillStyle = color; g.fill(f.mid); if (dark || inside) { g.save(); g.clip(f.mid); if (inside) inside(g); if (dark) [].concat(dark).forEach((s) => flat(g, s, C.ink)); g.restore(); }
    g.save(); g.clip(f.rest, 'evenodd'); g.fillStyle = C.ink; g.fill(f.out); g.restore();
  }
  function line(g, q, color = C.ink) {
    const s = sample(q.map(([x, y, w = 0.7, c]) => ({ x, y, w, c: !!c })), false, 2), n = s.length; if (q.length === 2) s.forEach((p, i) => { p[2] = s[0][2] + (s[n - 1][2] - s[0][2]) * i / (n - 1); });      // a wedge is straight, a blade has a belly
    const side = (i) => { const a = s[Math.max(0, i - 1)], b = s[i], c = s[Math.min(n - 1, i + 1)], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]), p = i ? u : v, d = i < n - 1 && i ? Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2 : 0, h = b[2] / 2 / Math.max(0.6, Math.cos(d)); return [Math.sin(p + d) * h, -Math.cos(p + d) * h]; }, N = s.map((_, i) => side(i));
    g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(s[i][0] + N[i][0], s[i][1] + N[i][1]); for (let i = n - 1; i >= 0; i--) g.lineTo(s[i][0] - N[i][0], s[i][1] - N[i][1]); g.closePath(); g.fillStyle = color; g.fill();
  }
  const gleam = (g, q) => line(g, q, C.cream), dot = (g, x, y, rx, ry = rx, color = C.ink, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); g.fill(); };
  const move = (str, x, y, turn = 0, k = 1) => { const c = Math.cos(turn) * k, s = Math.sin(turn) * k; return str.trim().split(/\s+/).map((p) => { const [a, b] = p.replace('!', '').split(',').map(Number); return `${r2(x + a * c - b * s)},${r2(y + a * s + b * c)}${p.endsWith('!') ? '!' : ''}`; }).join(' '); };
  const flip = (str) => str.trim().split(/\s+/).map((p) => { const [a, b] = p.split(','); return `${-a},${b}`; }).join(' ');
  const oval = (x, y, rx, ry = rx, turn = 0) => move([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `${r2(Math.cos(i * Math.PI / 4) * rx)},${r2(Math.sin(i * Math.PI / 4) * ry)}`).join(' '), x, y, turn);
  const box = (x, y, w, h, lean = 0) => `${x - w / 2 + lean},${y - h / 2}! ${x + w / 2 + lean},${y - h / 2}! ${x + w / 2 - lean},${y + h / 2}! ${x - w / 2 - lean},${y + h / 2}!`;
  /* the ink of a cord is a little wider than its color, and pushed away from the light */
  function cord(g, str, width, color, loop = false, w = W) {
    const p = keep('cord' + loop + str, () => { const q = new Path2D(); sample(knife.pts(str), loop, 2).forEach((a) => q.lineTo(a[0], a[1])); if (loop) q.closePath(); return q; }), thin = w[0] / zoom, thick = w[1] / zoom, d = (thick - thin) / 2, a = LIGHT - tilt;
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = width + thin + thick; g.translate(Math.cos(a) * d, Math.sin(a) * d); g.stroke(p); g.translate(-Math.cos(a) * d, -Math.sin(a) * d); g.strokeStyle = color; g.lineWidth = width; g.stroke(p); g.restore();
  }
  /* round a hole the fat side of the contour is the upper left one: there the thing turns away from the light */
  function hole(g, str, w = W) { const f = keep(['hole', str, r2(tilt), r2(zoom), w].join('|'), () => { const q = knife.form(str, { w: [w[0] / zoom, w[1] / zoom], shade: LIGHT - tilt + Math.PI, step: 2 }); return { inn: q.inn.p[0], out: q.out.p[0] }; }); g.save(); g.fillStyle = C.ink; g.fill(f.out); g.globalCompositeOperation = 'destination-out'; g.fill(f.inn); g.restore(); }
  const mark = (kind) => (g, x, y, size, o = {}) => { g.save(); g.translate(x, y); if (o.turn) g.rotate(o.turn); if (o.col) { g.scale(size / 100, size / 100); BT.Marx[kind](g, { v: o.v || 0, col: o.col, ink: o.ink || o.col, gleam: null, thin: o.thin, thick: o.thick }); } else BT.Look[kind](g, size, { v: o.v || 0 }); g.restore(); }, X = mark('X'), O = mark('O');
  function word(g, s, x, y, size, color = C.ink, turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); g.font = `${size}px Display`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(s, 0, size * 0.36); g.restore(); }
  BT.Cut = { C, body, flat, line, gleam, dot, cord, hole, oval, box, move, flip, at, X, O, word };

  // ---------------------------------------------------------------- the nine
  T.ruler = (g) => at(g, -1.2, -1.8, -0.75, 1, () => {
    body(g, '-45,-13! 44,-14.5! 45,13! -44,14!', C.wood, '-70,7.4! 70,5.4! 70,40! -70,40!', () => { for (let i = 0; i < 6; i++) line(g, [[-35 + i * 11.6, -20, 4.8, true], [-34.5 + i * 11.6, i % 2 ? -5.4 : -0.4, 3.2, true]]); dot(g, 35.5, -4, 3.8); });
    gleam(g, [[-38, 3, 4.6, true], [2, 2.2]]);
  });
  T.stamp = (g) => {
    body(g, '-9,14! -7,-6 -18,-19 -17,-35 -1,-43 15,-35 17,-19 7,-6 9,14!', C.teal, '2,-60! 60,-60! 60,30! 1,30! 1.4,-5 10,-20 4,-34');
    body(g, '-40,18! -34,7! 33,6! 39.5,18! 40,38! -41.6,39!', C.paper, null, () => flat(g, '-60,28.6! 60,26.6! 60,60! -60,60!', C.blue));
    gleam(g, [[-11, -20], [-10.6, -31, 6], [-3, -37.4]]);
  };
  T.eggTimer = (g) => {
    body(g, '-24,-36! 23,-36! 21,-15 3.6,-1.5! 21,12 23,34! -24,34! -22,12 -4.6,-1.5! -22,-15', C.cream, null, () => { flat(g, '-15,-13! 16,-18.6! 3,-2! -3.6,-2!', C.blue); line(g, [[-0.4, -4, 3.4, true], [-0.4, 20, 3.4, true]], C.blue); flat(g, '-22,40! -15,20 -0.6,11! 14,20 21,40!', C.blue); });
    body(g, '-32.4,-43! 30.6,-42! 30,-31! -32,-31.6!', C.wood, '22,-60! 60,-60! 60,0! 17,0!'); body(g, '-32,28.6! 30,28! 31,39.4! -32.6,39!', C.wood, '22,10! 60,10! 60,60! 17,60!');
    gleam(g, [[-29, -38.6, 4.4, true], [-6, -38.4]]);
  };
  T.carbon = (g) => at(g, 0, 0, 0, 0.95, () => {
    body(g, '-22,-41! 40,-32! 31,38! -32,30!', C.paper); body(g, '-41,-34! 20,-42.6! 28.6,19! 10,35! -32.4,40!', C.carbon, null, () => X(g, -8, -4, 58, { v: 0, col: C.light })); body(g, '28.6,19! 10,35! 9,15.6!', C.paper);
  });
  T.sharpener = (g) => {
    body(g, '-41,-7! 24,-18! 36,5! 36,28! -34,38.6! -43,15!', C.steel, '-34,22! 60,7! 60,70! -34,70!');
    body(g, '-29,1! 17,-7! 24,10! -21,18!', C.cream, null, null, [2.6, 5]); dot(g, -5, 5.6, 5, 4.4);
    body(g, '6,-3! 7,-26 20,-42.6 36,-37 40,-20 29,-9 18,-14! 15,2!', C.wood, null, () => line(g, [[17.6, -13, 4], [15.6, -24, 4.4], [24, -33, 4.4], [32, -26, 4], [28, -19.4, 3], [24, -23]]));
  };
  T.candy = (g) => at(g, 0, 0, -0.2, 0.96, () => {
    body(g, '-19,-4! -41,-20! -36.6,-1! -41,18! -19,6!', C.paper); body(g, '19,-6! 39.6,-20! 35,0! 39.6,18! 19,4!', C.paper);
    body(g, oval(-1, -1, 24, 24.6), C.pink, '4,-50! 60,-50! 60,60! 4,60! 1,25! 13,10 13,-8'); gleam(g, [[-16.8, 0], [-13, -13, 6.6], [-1.6, -18.4]]);
  });
  T.eraser = (g) => {
    body(g, '-40,3! 16,-37! 39.6,-15.4! 38.6,3! -17,35.4! -38.6,19!', C.carbon, '-60,18! -38.6,19! -17,22.6! 39.6,-15.4! 60,-24! 60,60! -60,60!', () => { flat(g, '-60,16! -14.4,-15! 12,12! -6,60! -60,60!', C.pink); line(g, [[-18, -19, 5, true], [14, 13.6, 5, true]]); });
    gleam(g, [[-1.6, -18, 5, true], [14.6, -30]]);
  };
  T.heart = (g) => { body(g, '-1,38! -28,13 -42,-9 -38,-29 -24,-38 -9,-34 -1,-21! 8,-34 22,-38 35,-29 40,-11 27,13', C.red, '34,-60! 60,-60! 60,60! -8,60! -8,35! 15,13.6 30,-6 33,-24'); gleam(g, [[-31, -8], [-30, -23, 7.6], [-18, -30]]); };
  T.tape = (g) => {
    body(g, '-13,9! 39.6,10.4! 34,16.6! 40,22! 35,29.4! -13,28.4!', C.steel, '-13,0! 15,0! 17,14! 9,50! -13,50!');
    body(g, oval(-13, -2.4, 29.6, 30.6), C.steel, '6,-60! 60,-60! 60,60! -6,60! -6,29! 5,20 10.4,8 10,-10 5,-23'); body(g, oval(-13.4, -2.4, 14, 14), C.wood); dot(g, -12.4, -1, 8.6);
    gleam(g, [[-37, -3], [-33, -18, 5], [-21, -26.4]]);
  };
})(window.BT = window.BT || {});
