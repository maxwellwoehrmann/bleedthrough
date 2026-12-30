/* TIC TAC GO: BT.Ink, the drawing kit. Everything on screen is built from
     form()    closed shape: paper/gouache fill + thick-to-thin contour
     brush()   open stroke with a width per point and a dry-brush tail
     feather() tapered wedges that comb a shadow edge into the light
     hatch()   dip pen hatching clipped to a polygon
   Shapes are authored as "x,y x,y! x,y" (on-curve points, ! = corner),
   brushes as "x,y,width ...". Each is baked in 3 jittered variants so
   the line boils like hand-inked animation at no per-frame cost.
   See docs/ART.md for how to draw with it.
---------------------------------------------------------------- */
(function (BT) {
'use strict';
const TAU = Math.PI * 2;
const INK = '#120e18', PAPER = '#f3ecdc';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const outBack = t => { const c = 1.9; t = clamp(t) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };
const outCubic = t => 1 - Math.pow(1 - clamp(t), 3);
const inCubic = t => { t = clamp(t); return t * t * t; };

function rnd(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.pick = a => a[f() * a.length | 0];
  return f;
}
const h1 = n => { n = Math.imul(n ^ n >>> 13, 0x5bd1e995); n ^= n >>> 15; return ((Math.imul(n, 0x27d4eb2d) >>> 0) / 4294967296) * 2 - 1; };
function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h1(i * 7919 + seed * 104729), h1((i + 1) * 7919 + seed * 104729), u); }
function noise2(x, y, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const H = (a, b) => h1(a * 374761 + b * 668265 + seed * 9973);
  return lerp(lerp(H(i, j), H(i + 1, j), u), lerp(H(i, j + 1), H(i + 1, j + 1), u), v);
}
/* gradient noise, about -1..1, without the lattice that value noise shows when it is blown up. The directions come from a table: fields of it are worked out by the ten thousand */
const DIR = new Float32Array(8192); for (let i = 0; i < 4096; i++) { DIR[i * 2] = Math.cos((i / 2048 - 1) * Math.PI); DIR[i * 2 + 1] = Math.sin((i / 2048 - 1) * Math.PI); }
function grad2(x, y, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), c = i * 374761 + j * 668265 + seed * 9973;
  const d = (n, fx, gy) => { n = Math.imul(n ^ n >>> 13, 0x5bd1e995); n ^= n >>> 15; const k = Math.imul(n, 0x27d4eb2d) >>> 20 << 1; return DIR[k] * fx + DIR[k + 1] * gy; };
  const a = d(c, f, g), b = d(c + 374761, f - 1, g), e = d(c + 668265, f, g - 1), h = d(c + 1043026, f - 1, g - 1), p = a + (b - a) * u; return (p + (e + (h - e) * u - p) * v) * 1.5;
}
const fbm = (x, y, s, o = 4) => { let a = .5, r = 0; for (let k = 0; k < o; k++) { r += a * noise2(x, y, s + k); x *= 2.03; y *= 2.03; a *= .5; } return r; };

const pts = s => typeof s !== 'string' ? s : s.trim().split(/\s+/).map(q => {
  const c = q.endsWith('!'); const a = q.replace('!', '').split(',').map(Number);
  return { x: a[0], y: a[1], w: a[2] === undefined ? 0 : a[2], c };
});

/* on-curve points -> evenly sampled polyline [x,y,w]. Its .cut says where the points it was made from lie on it: 2 * index, and 1 more for a corner. flow() needs that.
   per: so many points from one to the next (or a list), however far apart they are, in place of one every `step` */
function sample(p, closed, step = 4, per = 0) {
  const n = p.length, out = [], segs = closed ? n : n - 1, cut = out.cut = [];
  for (let i = 0; i < segs; i++) {
    cut.push(out.length * 2 + (p[i].c ? 1 : 0));
    const a = p[i], b = p[(i + 1) % n];
    const pr = closed || i > 0 ? p[(i - 1 + n) % n] : null, nx = closed || i < n - 2 ? p[(i + 2) % n] : null;
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-3;
    let h1x, h1y, h2x, h2y;
    const sa = !a.c && pr, sb = !b.c && nx;
    if (sa) { const l = Math.hypot(b.x - pr.x, b.y - pr.y) || 1; h1x = a.x + (b.x - pr.x) / l * d * .36; h1y = a.y + (b.y - pr.y) / l * d * .36; }
    if (sb) { const l = Math.hypot(nx.x - a.x, nx.y - a.y) || 1; h2x = b.x - (nx.x - a.x) / l * d * .36; h2y = b.y - (nx.y - a.y) / l * d * .36; }
    if (!sa) { h1x = lerp(a.x, sb ? h2x : b.x, .5); h1y = lerp(a.y, sb ? h2y : b.y, .5); }
    if (!sb) { h2x = lerp(b.x, sa ? h1x : a.x, .5); h2y = lerp(b.y, sa ? h1y : a.y, .5); }
    const N = per ? per[i] || per : Math.max(2, Math.ceil(d / step));
    for (let k = 0; k < N; k++) {
      const t = k / N, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
      out.push([A * a.x + B * h1x + C * h2x + D * b.x, A * a.y + B * h1y + C * h2y + D * b.y, lerp(a.w, b.w, t * t * (3 - 2 * t))]);
    }
  }
  if (!closed) { const e = p[n - 1]; cut.push(out.length * 2); out.push([e.x, e.y, e.w]); }
  return out;
}
/* A glass is slow with paths of many points: on WebKit a contour of 160 takes three times as long as the same contour in a dozen curves. So everything is worked out in many points, as always, and written down in
   few curves that go through them. A: the points, flat [x, y, x, y ...]. cut: where a new stretch begins, 2 * index and 1 more for a corner, from the first point to the last (sample().cut). Between two of them the
   points have to follow each other smoothly; where they do not, the curve is halved until it lies no further than tol from any of them. p: a context or a Path2D. The pen has to be on the first point */
const FIT = [];
function fit(m) {                    // the curve through the ends and two points at a third of the way: what it is made of, and which of the others are looked at
  const a = Math.round(m / 3), b = m - a, B = t => { const u = 1 - t; return [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; }, P = B(a / m), Q = B(b / m), D = P[1] * Q[2] - P[2] * Q[1], see = [];
  for (const k of [Math.round(m / 6), m >> 1, m - Math.round(m / 6)]) if (k > 0 && k < m && k !== a && k !== b && !see.some(q => q[0] === k)) see.push([k, ...B(k / m)]);
  return FIT[m] = { a, b, see, c: [(P[2] * Q[0] - P[0] * Q[2]) / D, Q[2] / D, -P[2] / D, (P[2] * Q[3] - P[3] * Q[2]) / D, (P[0] * Q[1] - P[1] * Q[0]) / D, -Q[1] / D, P[1] / D, (P[3] * Q[1] - P[1] * Q[3]) / D] };
}
function span(p, A, i, j, tol) {
  const m = j - i, x0 = A[i * 2], y0 = A[i * 2 + 1], x3 = A[j * 2], y3 = A[j * 2 + 1]; if (m < 2) { if (m === 1) p.lineTo(x3, y3); return; }
  if (m === 2) { p.quadraticCurveTo(2 * A[i * 2 + 2] - (x0 + x3) / 2, 2 * A[i * 2 + 3] - (y0 + y3) / 2, x3, y3); return; }
  const F = FIT[m] || fit(m), a = (i + F.a) * 2, b = (i + F.b) * 2, xa = A[a], ya = A[a + 1], xb = A[b], yb = A[b + 1], c = F.c;
  const x1 = c[0] * x0 + c[1] * xa + c[2] * xb + c[3] * x3, y1 = c[0] * y0 + c[1] * ya + c[2] * yb + c[3] * y3, x2 = c[4] * x0 + c[5] * xa + c[6] * xb + c[7] * x3, y2 = c[4] * y0 + c[5] * ya + c[6] * yb + c[7] * y3;
  for (const [k, q0, q1, q2, q3] of F.see) { const o = (i + k) * 2; if (Math.abs(q0 * x0 + q1 * x1 + q2 * x2 + q3 * x3 - A[o]) + Math.abs(q0 * y0 + q1 * y1 + q2 * y2 + q3 * y3 - A[o + 1]) > tol) { const h = i + (m >> 1); span(p, A, i, h, tol); span(p, A, h, j, tol); return; } }
  const dx = x3 - x0, dy = y3 - y0, l = (Math.abs(dx) + Math.abs(dy)) * tol * .7; if (Math.abs((x1 - x0) * dy - (y1 - y0) * dx) < l && Math.abs((x2 - x0) * dy - (y2 - y0) * dx) < l && (x1 - x0) * dx + (y1 - y0) * dy >= 0 && (x3 - x2) * dx + (y3 - y2) * dy >= 0) p.lineTo(x3, y3); else p.bezierCurveTo(x1, y1, x2, y2, x3, y3);
}
function flow(p, A, cut, tol) {
  for (let k = 1; k < cut.length; k++) {
    let i = cut[k - 1] >> 1, j = cut[k] >> 1; const end = j; if (j <= i) continue;
    if (cut[k - 1] & 1 && j > i + 1) { i++; p.lineTo(A[i * 2], A[i * 2 + 1]); } if (cut[k] & 1 && j > i + 1) j--;        // the line narrows over the last steps before a corner: those stay as they are
    span(p, A, i, j, tol); if (j < end) p.lineTo(A[end * 2], A[end * 2 + 1]);
  }
}
/* how far a curve may be off, in the units of g: less than a seventh of what the glass can show */
const slack = g => { const m = g.getTransform(), k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); return k > 0 ? clamp(.14 / k, .01, 2) : 2; };
/* An open line, sampled: s and its normals N, k times half its width to either side. The path is begun and closed, and nothing is filled yet */
let ROOM = new Float64Array(2048); const roomy = n => (ROOM.length < n ? (ROOM = new Float64Array(n * 2)) : ROOM), CUT = [];
function stripe(g, s, N, tol = slack(g), more = false) {      // more: it joins the path that has begun already
  const n = s.length, A = roomy(n * 4), c = s.cut; if (!more) g.beginPath(); if (!n) return; CUT.length = 0;
  for (let i = 0, o = 0, e = (n * 2 - 1) * 2; i < n; i++, o += 2, e -= 2) { const q = s[i], x = N[i][0] * q[2] * .5, y = N[i][1] * q[2] * .5; A[o] = q[0] + x; A[o + 1] = q[1] + y; A[e] = q[0] - x; A[e + 1] = q[1] - y; }
  for (let i = 0; i < c.length; i++) CUT.push(c[i]); for (let i = c.length - 1; i >= 0; i--) CUT.push((n * 2 - 1 - (c[i] >> 1)) * 2 + (c[i] & 1));
  g.moveTo(A[0], A[1]); flow(g, A, CUT, tol); g.closePath();
}
function normals(q, closed) {
  const n = q.length, out = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = q[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = q[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; out[i] = [dy / l, -dx / l];
  }
  return out;
}
const area = q => { let s = 0; for (let i = 0, n = q.length; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

/* Working out a contour takes a hundred times longer than writing it down, and a scene writes down hundreds in one go. So a shape
   only remembers how it is made. The points are worked out when somebody first needs them, or a few at a time before that:
   while `later` is a list, everything new signs up on it, and whoever owns the list calls the entries when there is time */
let later = null;
const lazy = make => { let r = null; return () => { if (make) { r = make(); make = null; } return r; }; };

let BOIL = 0, STIRS = 0;            // current variant 0..2. STIRS counts how often anything was told which one it is and could look different because of it: a picture that was painted without a stir needs only one inking
const VAR = 3, turn = n => { if (n > 1) STIRS++; return BOIL % n; }, chance = o => { if (!o.clean) STIRS++; return SEED++; };
class Shape {                       // a bag of polygons, in VAR variants. v: the polygons, or a function that returns them
  constructor(v) { this.made = typeof v === 'function' ? null : v; this.make = this.made ? null : v; this.paths = null; this.part = false; if (later) later.push(() => { this.part ? this.v : this.p; }); }
  get v() { if (!this.made) { this.made = this.make(); this.make = null; } return this.made; }
  get p() { return this.paths || (this.paths = this.v.map(polys => { const p = new Path2D(); for (const q of polys) tracePoly(p, q); return p; })); }
  fill(g, color, warp) { g.fillStyle = color; if (this.v.length === 1 && !this.v[0].length) return; if (warp) { this.trace(g, warp); g.fill(); } else g.fill(this.p[turn(this.p.length)]); }
  trace(g, warp) {
    g.beginPath(); const o = [0, 0]; let tol = 0;
    for (const q of this.v[turn(this.v.length)]) { if (q.cut) { ring(g, q, tol = tol || slack(g), warp); continue; } for (let i = 0; i < q.length; i += 2) { warp(q[i], q[i + 1], o); i ? g.lineTo(o[0], o[1]) : g.moveTo(o[0], o[1]); } g.closePath(); }
  }
  clip(g, warp) { if (warp) { this.trace(g, warp); g.clip(); } else g.clip(this.p[turn(this.p.length)]); }
}
function tracePoly(p, q) { if (q.cut) { ring(p, q, .05); return; } for (let i = 0; i < q.length; i += 2) i ? p.lineTo(q[i], q[i + 1]) : p.moveTo(q[i], q[i + 1]); p.closePath(); }
/* a closed contour whose .cut is known, in few curves */
function ring(p, q, tol, warp) {
  const n = q.length / 2, c = q.cut, from = c[0] >> 1, A = roomy(n * 2 + 2), o = [0, 0]; CUT.length = 0;
  for (let i = 0; i < n; i++) { const k = (i + from) % n * 2; if (warp) { warp(q[k], q[k + 1], o); A[i * 2] = o[0]; A[i * 2 + 1] = o[1]; } else { A[i * 2] = q[k]; A[i * 2 + 1] = q[k + 1]; } }
  A[n * 2] = A[0]; A[n * 2 + 1] = A[1]; for (let i = 0; i < c.length; i++) CUT.push(c[i] - from * 2); CUT.push(n * 2 + (c[0] & 1));
  p.moveTo(A[0], A[1]); flow(p, A, CUT, tol); p.closePath();
}
/* the shape some points become. A list of points may be changed after we return, text cannot */
const shape = (str, work) => { const s = new Shape(work); if (str && typeof str !== 'string') s.v; return s; };
const merge = (...s) => { s.forEach(a => { a.part = true; }); return new Shape(() => (s.every(a => a.v.length === 1) ? [0] : [0, 1, 2]).map(k => s.flatMap(a => a.v[k % a.v.length]))); };       // nobody draws the parts

let SEED = 1;
/* closed shape. w:[thin,thick] contour, shade: direction the shadow side faces (radians) */
function form(str, o = {}) {
  o = Object.assign({}, o); const seed = o.seed || chance(o), w = o.w || [1.2, 5], sh = o.shade === undefined ? .75 : o.shade, amp = o.clean ? 0 : o.rough === undefined ? .5 : o.rough;
  const step = o.step || 4, work = () => {
  const q = sample(pts(str), true, step); let cut = q.cut; if (area(q) < 0) { q.reverse(); cut = cut.map(c => (q.length - 1 - (c >> 1)) * 2 + (c & 1)).reverse(); }
  const N = normals(q, true), sx = Math.cos(sh), sy = Math.sin(sh), inn = [], out = [], mid = [];
  for (let v = 0; v < (o.clean ? 1 : VAR); v++) {      // a clean edge does not tremble: one is enough
    const a = new Float32Array(q.length * 2), b = new Float32Array(q.length * 2), m = new Float32Array(q.length * 2);
    for (let i = 0; i < q.length; i++) {
      const s = i * .33, r = amp * (noise1(s * .35, seed + v * 31) * 1.1 + noise1(s * 1.7, seed + v * 31 + 7) * .45);
      const nx = N[i][0], ny = N[i][1], d = clamp((nx * sx + ny * sy) * .5 + .5);
      const wd = Math.max(.35, lerp(w[0], w[1], Math.pow(d, 1.4)) * (o.clean ? 1 : 1 + .3 * noise1(s * .22, seed + 3) + .12 * noise1(s * 2.1, seed + v * 17)));
      const x = q[i][0] + nx * r, y = q[i][1] + ny * r;
      const e = Math.min(1.1, wd * .7); m[i * 2] = x + nx * e; m[i * 2 + 1] = y + ny * e; a[i * 2] = x; a[i * 2 + 1] = y; b[i * 2] = x + nx * wd; b[i * 2 + 1] = y + ny * wd;
    }
    a.cut = b.cut = m.cut = cut; inn.push([a]); out.push([b]); mid.push([m]);
  }
  return [inn, out, mid]; }, all = lazy(work), f = { inn: new Shape(() => all()[0]), out: new Shape(() => all()[1]), mid: new Shape(() => all()[2]) };
  if (typeof str !== 'string') all();
  f.draw = (g, fill, ink, warp) => { f.out.fill(g, ink || INK, warp); f.inn.fill(g, fill, warp); };
  f.black = (g, ink, warp) => f.out.fill(g, ink || INK, warp);
  f.within = (g, fn, warp) => { g.save(); f.mid.clip(g, warp); fn(g); g.restore(); };
  return f;
}
/* solid ink (or gouache) shape: no contour */
const blot = (str, o = {}) => form(str, Object.assign({ w: [0, 0], rough: .7 }, o)).inn;

/* open stroke; width per point. dry: 0..1 how much of the tail breaks into bristles. slit: paper gaps in the belly */
function brush(str, o = {}) {
  o = Object.assign({}, o); const seed = o.seed || chance(o), dry = o.clean ? 0 : o.dry || 0, k = o.k || 1, amp = o.clean ? 0 : o.rough === undefined ? .35 : o.rough, line = lazy(() => { const q = sample(pts(str), false, o.step || 4); return [q, normals(q, false), q.length]; });
  const s = shape(str, () => { const [q, N, n] = line(), V = [];
  for (let v = 0; v < (o.clean ? 1 : VAR); v++) {
    const polys = [], R = rnd(seed * 13 + 5), end = dry ? Math.max(3, Math.floor(n * (1 - dry))) : n, L = [], M = [];
    for (let i = 0; i < end; i++) {
      const s = i * .4, w = q[i][2] * k * .5, e = Math.min(1, w * .35);
      const a = w + amp * e * (noise1(s, seed + v * 11) * 1.3 + noise1(s * 3.1, seed + v * 11 + 3) * .6), b = w + amp * e * (noise1(s, seed + v * 11 + 50) * 1.3 + noise1(s * 3.1, seed + v * 5 + 53) * .6);
      L.push(q[i][0] + N[i][0] * a, q[i][1] + N[i][1] * a); M.push([q[i][0] - N[i][0] * b, q[i][1] - N[i][1] * b]);
    }
    if (dry) {                                    // the wet body gives out in torn teeth, never a flat cut
      const e = end - 1, w = q[e][2] * k * .5, tx = -N[e][1], ty = N[e][0], T = Math.max(5, Math.round(w * 1.1)), Z = rnd(seed * 7 + 2);
      for (let i = 0; i <= T; i++) { const u = 1 - i / T * 2, l = (i % 2 ? Z.range(.8, 3.2) : Z.range(-1.2, .3)) * w * (1 - .5 * Math.abs(u)); L.push(q[e][0] + N[e][0] * w * u + tx * l, q[e][1] + N[e][1] * w * u + ty * l); }
    }
    for (let i = M.length - 1; i >= 0; i--) L.push(M[i][0], M[i][1]);
    const body = new Float32Array(L); polys.push(body); if (!dry) body.cut = q.cut.concat(q.cut.map(c => (n * 2 - 1 - (c >> 1)) * 2 + (c & 1)).reverse());
    if (dry) {                                    // bristles run on past the wet part
      const mw = Math.max(...q.map(a => a[2])) * k, B = Math.max(3, Math.round(mw / (o.bristle || 2.6)));
      for (let b = 0; b < B; b++) {
        const u = (b + .5) / B * 2 - 1 + R.range(-.12, .12), i0 = Math.max(0, end - 3 - (R() * n * .06 | 0)), i1 = Math.min(n - 1, Math.floor(lerp(end, n - 1, .15 + .85 * Math.pow(R(), .7) * (1 - .35 * u * u))));
        ribbon(polys, q, N, i0, i1, u, mw / B * R.range(.45, 1.15), k, true);
        if (R() < .5 && i1 < n - 8) { const j0 = i1 + 2 + (R() * 5 | 0), j1 = Math.min(n - 1, j0 + 3 + (R() * n * .12 | 0)); ribbon(polys, q, N, j0, j1, u, mw / B * R.range(.2, .6), k, false); }
      }
    }
    V.push(polys);
  }
  return V; });
  if (o.slit) s.slits = shape(str, () => {        // dry gaps cut back in paper colour by the caller
    const [q, N, n] = line(), R = rnd(seed + 99), S = [];
    for (let i = 0; i < o.slit; i++) { const a = R.range(.2, .85) * n | 0, b = Math.min(n - 2, a + (R.range(.06, .3) * n | 0)); ribbon(S, q, N, a, b, R.range(-.8, .8), R.range(.8, 2.4), k, false); }
    return [S];
  });
  return s;
}
function ribbon(polys, q, N, i0, i1, u, w, k, open) {
  const L = [], M = [], m = i1 - i0; if (m < 2) return;
  for (let i = i0; i <= i1; i++) {
    const t = (i - i0) / m, off = u * q[i][2] * k * .5 * .92, ww = Math.max(.15, w * .5 * (open ? 1 - t * t : Math.sin(Math.PI * clamp(t, .04, .96))));
    const x = q[i][0] + N[i][0] * off, y = q[i][1] + N[i][1] * off;
    L.push(x + N[i][0] * ww, y + N[i][1] * ww); M.push([x - N[i][0] * ww, y - N[i][1] * ww]);
  }
  for (let i = M.length - 1; i >= 0; i--) L.push(M[i][0], M[i][1]);
  polys.push(new Float32Array(L));
}
/* wedges along a guide line, pointing to dir (radians) or its normal */
function feather(str, o = {}) {
  o = Object.assign({}, o); const seed = o.seed || chance(o); return shape(str, () => {
  const q = sample(pts(str), false, 3), N = normals(q, false), n = q.length, R = rnd(seed), cnt = o.n || 12, len = o.len || [10, 26], w = o.w || 4, V = [];
  const items = []; for (let i = 0; i < cnt; i++) items.push([(i + R.range(.1, .9)) / cnt, R.range(len[0], len[1]), w * R.range(.6, 1.3), R.range(-.12, .12), R.range(-.12, .12)]);
  for (let v = 0; v < VAR; v++) {
    const polys = [];
    items.forEach((it, j) => {
      const i = Math.min(n - 1, it[0] * n | 0), env = o.flat ? 1 : .45 + .55 * Math.sin(Math.PI * it[0]), a0 = o.dir === undefined ? Math.atan2(N[i][1], N[i][0]) * 1 : o.dir, a = a0 + (o.flip ? Math.PI : 0) + it[3] + h1(j * 77 + v) * .02;
      const l = it[1] * env, dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx, W = it[2] * .5, x = q[i][0] - dx * 2, y = q[i][1] - dy * 2, c = (o.curve || 0) * l;
      const P = []; for (let k = 0; k <= 5; k++) { const t = k / 5, ww = W * Math.pow(1 - t, 1.25); P.push(x + dx * l * t + px * (ww + c * t * t), y + dy * l * t + py * (ww + c * t * t)); }
      for (let k = 5; k >= 0; k--) { const t = k / 5, ww = W * Math.pow(1 - t, 1.25); P.push(x + dx * l * t - px * (ww - c * t * t), y + dy * l * t - py * (ww - c * t * t)); }
      polys.push(new Float32Array(P));
    });
    V.push(polys);
  }
  return V; });
}
/* pen hatching inside a polygon; dens(x,y)->0..1 thins the line */
function hatch(str, o = {}) {
  o = Object.assign({}, o); const seed = o.seed || chance(o); return shape(str, () => {
  const q = sample(pts(str), true, 6), ang = o.a === undefined ? -.9 : o.a, sp = o.s || 6, w = o.w || 1.6, R = rnd(seed), c = Math.cos(ang), s = Math.sin(ang), polys = [];
  const r = q.map(p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]); let lo = 1e9, hi = -1e9; for (const p of r) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (let y = lo + sp * .5; y < hi; y += sp * R.range(.8, 1.2)) {
    const xs = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      let x0 = xs[i] + R.range(0, o.fray || 3), x1 = xs[i + 1] - R.range(0, o.fray || 3); if (x1 - x0 < 5) continue;
      let x = x0;
      while (x < x1) {
        const e = o.dash ? Math.min(x1, x + R.range(o.dash * .5, o.dash * 1.6)) : x1, L = [], M = [], K = Math.max(3, Math.ceil((e - x) / 12)), bow = R.range(-1, 1) * (o.bow || 1);
        for (let k = 0; k <= K; k++) {
          const t = k / K, xx = lerp(x, e, t), yy = y + Math.sin(t * Math.PI) * bow + noise1(xx * .03, seed + (y | 0)) * .8, X = xx * c - yy * s, Y = xx * s + yy * c;
          const ww = Math.max(.12, w * .5 * Math.pow(Math.sin(Math.PI * clamp(o.lead ? .5 + t * .5 : t, .05, .97)), .6) * (o.dens ? clamp(o.dens(X, Y)) : 1) * (1 + .3 * noise1(xx * .08, seed)));
          L.push(X - s * ww, Y + c * ww); M.push([X + s * ww, Y - c * ww]);
        }
        for (let k = M.length - 1; k >= 0; k--) L.push(M[k][0], M[k][1]);
        polys.push(new Float32Array(L)); x = e + (o.dash ? R.range(3, 10) : 1e9);
      }
    }
  }
  return [polys]; });
}
/* flicked droplets */
function spatter(cx, cy, dir, spread, dist, n, size, seed) {
  return shape('', () => { const R = rnd(seed), polys = [];
  for (let i = 0; i < n; i++) {
    const a = dir + (R() - .5) * spread * (.4 + R()), d = dist * Math.pow(R(), .8), r = size * Math.pow(R(), 2.6) + .5, st = 1 + R() * 1.6 * (d / dist), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, q = [];
    for (let k = 0; k < 10; k++) { const t = k / 10 * TAU, u = Math.cos(t) * r * st, v = Math.sin(t) * r; q.push(x + u * Math.cos(a) - v * Math.sin(a) + R.range(-.15, .15) * r, y + u * Math.sin(a) + v * Math.cos(a) + R.range(-.15, .15) * r); }
    polys.push(new Float32Array(q));
  }
  return [polys]; });
}
let made = 0;                       // pictures so far, so that a frame can tell whether it had to paint one
/* every picture says so if it was taken away and has come back empty (Stage.hurt): a browser that has lost its graphics chip hands them back one after the other, and until then nothing that is painted on them stays.
   One ear for all of them: it knows none of them by name, so it keeps none of them alive */
const back = () => { if (BT.Stage && BT.Stage.hurt) BT.Stage.hurt(); };
const canvas = (w, h) => { made++; const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); if (c.addEventListener) c.addEventListener('contextrestored', back); return c; };

/* a cloud lump with three hard tones: lit cap, cool belly, ink underside. one shape, two offsets */
function puff(str, seed) {
  const f = form(str, { w: [2.6, 9], shade: 1.1, rough: 1.3, seed }), a = blot(str, { rough: 1.6, seed: seed + 1 }), b = blot(str, { rough: 1.8, seed: seed + 2 });
  f.lump = (g, lit, cool, ink, k = 1) => { f.draw(g, ink, ink); f.within(g, g => { g.save(); g.translate(-9 * k, -13 * k); a.fill(g, cool); g.restore(); g.save(); g.translate(-20 * k, -27 * k); b.fill(g, lit); g.restore(); }); };
  /* moving but rigid: bake the three inkings once, then it costs one drawImage */
  f.bake = (scale, r, lit, cool, ink, k) => [0, 1, 2].map(v => { const c = canvas(r * 2 * scale, r * 2 * scale), g = c.getContext('2d'), b = BOIL; BOIL = v; g.scale(scale, scale); g.translate(r, r); f.lump(g, lit, cool, ink, k); BOIL = b; return c; });
  f.stamp = (g, set, r) => g.drawImage(set[turn(3)], -r, -r, r * 2, r * 2);
  return f;
}
/* wet-edge: push every pixel of a baked layer along a noise field so vector edges read as ink on tooth. The field is 256 square: a coarse grid of random numbers and
   a fine one, blended between their points. A row of it is worked out when the first picture gets that far down: all of it at once would hold up whoever comes first */
const TOOTH = new Float32Array(131072), bitten = new Uint8Array(256), GRIDS = [[8, 32, 5, []], [2.7, 95, 17, []]];
const lay = (L, p, k, H) => { for (let x = 0; x < 256; x++) { const v = x / k, i = v | 0, f = v - i, q = i % p, a = L[q]; H[x] = a + (L[q + 1] - a) * (f * f * (3 - 2 * f)); } return H; };
const blend = (A, B, u, C, D, v, T, o) => { for (let x = 0; x < 256; x++, o += 2) { const a = A[x], b = C[x]; T[o] = (a + (B[x] - a) * u) * .75 + (b + (D[x] - b) * v) * .55; } };
function gridRow([k, p, s, rows], j, c) { j %= p; const id = j * 2 + c; if (rows[id]) return rows[id]; const L = new Float64Array(p + 1); for (let i = 0; i <= p; i++) L[i] = h1(i % p * 374761 + j * 668265 + s + c * 9); return rows[id] = lay(L, p, k, new Float64Array(256)); }
function bite(y) {
  bitten[y] = 1; const [G, F] = GRIDS, i = y >> 3, j = Math.floor(y / F[0]), f = y / G[0] - i, g = y / F[0] - j;
  for (let c = 0; c < 2; c++) blend(gridRow(G, i, c), gridRow(G, i + 1, c), f * f * (3 - 2 * f), gridRow(F, j, c), gridRow(F, j + 1, c), g * g * (3 - 2 * g), TOOTH, y * 512 + c);
}
/* rows y0..y1 of the picture S (w x h) into O. dy: how far down in a larger picture its first row lies. Most of any picture is flat color, where pushing changes nothing: it is cut into tiles
   first, and only tiles with an edge in or next to them are worked through pixel by pixel */
function wetRows(S, O, w, h, amp, y0, y1, dy = 0) {
  const T = TOOTH, B = amp < 2.3 ? 2 : amp < 5.5 ? 3 : 4, N = 1 << B, bw = (w + N - 1) >> B, r0 = Math.max(0, (y0 >> B) - 1), r1 = Math.min((h - 1) >> B, ((y1 - 1) >> B) + 1), busy = new Uint8Array(bw * (r1 - r0 + 1)), far = Math.ceil(amp * 1.35) + 1;
  for (let y = y0 + dy; y < y1 + dy && y < y0 + dy + 256; y++) if (!bitten[y & 255]) bite(y & 255);
  for (let y = r0 << B, ye = Math.min(h, (r1 + 1) << B); y < ye; y++) {
    const row = ((y >> B) - r0) * bw, end = y * w + w - 1, down = y < h - 1 ? w : 0;
    for (let p = y * w, x = 0, a = S[p]; p < end; p++, x++) { const b = S[p + 1]; if (a !== b || a !== S[p + down]) busy[row + (x >> B)] = 1; a = b; }
    if (S[end] !== S[end + down]) busy[row + bw - 1] = 1;
  }
  const near = (bx, by) => { for (let j = Math.max(r0, by - 1); j <= Math.min(r1, by + 1); j++) for (let i = Math.max(0, bx - 1), o = (j - r0) * bw; i <= Math.min(bw - 1, bx + 1); i++) if (busy[o + i]) return true; return false; };
  O.set(S.subarray(y0 * w, y1 * w), y0 * w);
  for (let by = y0 >> B; by <= (y1 - 1) >> B; by++) for (let bx = 0; bx < bw; bx++) {
    if (!near(bx, by)) continue;
    const X = Math.min(w, (bx + 1) << B), Y = Math.min(y1, (by + 1) << B), rim = bx << B < far || X > w - 1 - far || by << B < far || Y > h - 1 - far;      // only there can a pixel be pushed off the picture
    for (let y = Math.max(y0, by << B); y < Y; y++) for (let x = bx << B, q = ((y + dy & 255) << 8 | x & 255) << 1; x < X; x++, q = x & 255 ? q + 2 : (y + dy & 255) << 9) {
      let fx = x + T[q] * amp, fy = y + T[q + 1] * amp; if (rim) { fx = fx < 0 ? 0 : fx > w - 1.01 ? w - 1.01 : fx; fy = fy < 0 ? 0 : fy > h - 1.01 ? h - 1.01 : fy; }
      const i = fx | 0, j = fy | 0, p = j * w + i, a = S[p], b = S[p + 1], c = S[p + w], d = S[p + w + 1]; if (a === b && a === c && a === d) { O[y * w + x] = a; continue; }
      const u = fx - i, v = fy - j, a0 = (a >>> 24) * (1 - u) * (1 - v), a1 = (b >>> 24) * u * (1 - v), a2 = (c >>> 24) * (1 - u) * v, a3 = (d >>> 24) * u * v, al = a0 + a1 + a2 + a3; if (!al) { O[y * w + x] = 0; continue; }   // weigh color by alpha: empty pixels are black and would leave a dark fringe
      const k = 1 / al, r = ((a & 255) * a0 + (b & 255) * a1 + (c & 255) * a2 + (d & 255) * a3) * k + .5 | 0, g = ((a >> 8 & 255) * a0 + (b >> 8 & 255) * a1 + (c >> 8 & 255) * a2 + (d >> 8 & 255) * a3) * k + .5 | 0, e = ((a >> 16 & 255) * a0 + (b >> 16 & 255) * a1 + (c >> 16 & 255) * a2 + (d >> 16 & 255) * a3) * k + .5 | 0;
      O[y * w + x] = (al + .5 | 0) << 24 | e << 16 | g << 8 | r;
    }
  }
}
/* the same for pixels that somebody is holding already: w x h of them in S, and a new ImageData comes back */
function push(S, w, h, amp) { const out = new ImageData(w, h); wetRows(S, new Uint32Array(out.data.buffer), w, h, amp, 0, h); return out; }
/* and in helpings: jobs that hand over a new ImageData of S at the end */
function pushJobs(S, w, h, amp, give) { const out = new ImageData(w, h), O = new Uint32Array(out.data.buffer), jobs = []; for (let y = 0; y < h; y += 160) jobs.push(() => { wetRows(S, O, w, h, amp, y, Math.min(h, y + 160)); }); return [...jobs, () => { give(out); }]; }
/* The pixels of a canvas, or null. Safari may say no: always on a Mac without a graphics chip, and perhaps on a phone that is short of memory. Then it is asked once more for a copy that lies where the processor
   can reach it. Whoever gets null leaves the picture as it was painted: with its margin and without rough edges. That is no reason to stop painting */
let refused = 0;
function peek(g, x, y, w, h) {
  if (refused < 3) try { return g.getImageData(x, y, w, h); } catch (e) { if (!refused++) console.warn('BT.Ink: Safari does not let us read what we have painted. ' + e); }
  const c = canvas(w, h); try { const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(g.canvas, -x, -y); return q.getImageData(0, 0, w, h); } catch (e) { return null; } finally { drop(c); }
}
function wet(cv, amp) { const w = cv.width, h = cv.height, im = peek(cv.getContext('2d'), 0, 0, w, h); return im && push(new Uint32Array(im.data.buffer), w, h, amp); }
function inkEdge(cv, amp) { const im = cv.width > 1 && cv.height > 1 && wet(cv, amp); if (im) cv.getContext('2d').putImageData(im, 0, 0); return cv; }
/* the same, and only as much canvas as there is ink: {cv, x, y}. For the hundreds of small ones */
function inkCut(cv, amp) {
  if (cv.width < 2 || cv.height < 2) return { cv, x: 0, y: 0 }; const im = wet(cv, amp); if (!im) return { cv, x: 0, y: 0 }; const b = ink(new Uint32Array(im.data.buffer), cv.width, cv.height); drop(cv); if (!b) return { cv: canvas(1, 1), x: 0, y: 0 };
  const c = canvas(b.r - b.l, b.b - b.t); c.getContext('2d').putImageData(im, -b.l, -b.t); return { cv: c, x: b.l, y: b.t };
}
/* the box around everything that is not empty, with a pixel to spare for whoever draws it between two pixels */
function ink(S, w, h) {
  let l = w, r = -1, t = h, b = -1;
  for (let y = 0, o = 0; y < h; y++, o += w) { let x = 0; while (x < w && !S[o + x]) x++; if (x === w) continue; if (t === h) t = y; b = y; if (x < l) l = x; x = w - 1; while (x > r && !S[o + x]) x--; if (x > r) r = x; }
  return r < 0 ? null : { l: Math.max(0, l - 1), t: Math.max(0, t - 1), r: Math.min(w, r + 2), b: Math.min(h, b + 2) };
}
/* the same for a big picture, in helpings: a list of jobs. Bands of 128 rows, plus a few to lean on. They read from a copy that lies where the processor can reach it, so that a phone has to fetch it only once */
function edgeJobs(cv, amp) {
  const w = cv.width, h = cv.height, jobs = []; let was = null; if (!w || !h) return jobs;      // nobody wants that picture any more
  jobs.push(() => { if (cv.width !== w || cv.height !== h) return; was = canvas(w, h); was.getContext('2d', { willReadFrequently: true }).drawImage(cv, 0, 0); });
  for (let y = 0; y < h; y += 128) jobs.push(() => {
    if (!was || cv.width !== w || cv.height !== h) return;    // dropped, or painted over at another size
    const t = Math.max(0, y - 8), n = Math.min(h, y + 136) - t, a = y - t, b = Math.min(h, y + 128) - t, got = peek(was.getContext('2d'), 0, t, w, n); if (!got) return; const S = new Uint32Array(got.data.buffer), out = new ImageData(w, n);
    wetRows(S, new Uint32Array(out.data.buffer), w, n, amp, a, b, t); cv.getContext('2d').putImageData(out, 0, t, 0, a, w, b - a);
  });
  jobs.push(() => { if (was) drop(was); }); return jobs;
}
/* A list of jobs, each of which may hand back more jobs, to be done next: all of it now, or as much as fits into so many milliseconds (at least one). True if there is something left */
function toil(list, ms = Infinity) { const end = performance.now() + ms; while (list.length) { const more = list.shift()(); if (Array.isArray(more)) list.unshift(...more); if (ms < Infinity && performance.now() >= end) break; } return list.length > 0; }
/* A silhouette laid down many times over, each time pushed a little: how much of all that lies on every pixel. A: how solid each of the n x n pixels is, 0..255. ring: [[dx, dy], ...]
   Laying whole pictures on top of each other twenty times takes longer than drawing them did. So it is cut into tiles of 4 x 4, and a tile is told by the ones that are pushed
   onto it: nothing there, nothing to do; one that is solid ink, done; and only along an edge does anybody look at the pixels. Where A is solid itself the answer is always solid,
   unless it is loose: then none of the copies lies where the silhouette itself is */
function spread(A, n, ring, loose) {
  const b = (n + 3) >> 2, m = ring.length, pad = Math.ceil(Math.max(...ring.map(q => Math.max(Math.abs(q[0]), Math.abs(q[1])))) / 4) + 2, B = b + pad * 2, W = B + 1, some = new Uint8Array(B * B), sum = new Int32Array(W * W), out = new Uint8Array(n * n);      // some: 1 for a little ink, 2 for nothing but ink
  for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) { const X = Math.min(n, i * 4 + 4), Y = Math.min(n, j * 4 + 4); let lo = X < i * 4 + 4 || Y < j * 4 + 4 ? 0 : 255, hi = 0; for (let y = j * 4; y < Y; y++) for (let x = i * 4, p = y * n + x; x < X; x++, p++) { lo &= A[p]; hi |= A[p]; } some[(j + pad) * B + i + pad] = lo === 255 ? 2 : hi ? 1 : 0; }
  for (let y = 0; y < B; y++) for (let x = 0, o = y * B, run = 0; x < B; x++, o++) { if (some[o]) run++; sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + run; }
  const near = (x, y) => { const r = pad - 1, t = Math.max(0, y - r) * W, u = Math.min(B, y + r + 1) * W, l = Math.max(0, x - r), k = Math.min(B, x + r + 1); return sum[u + k] - sum[u + l] - sum[t + k] + sum[t + l]; };      // is there any ink within reach?
  const ix = ring.map(q => Math.floor(-q[0])), iy = ring.map(q => Math.floor(-q[1])), fx = ring.map((q, i) => -q[0] - ix[i]), fy = ring.map((q, i) => -q[1] - iy[i]), tile = ring.map((q, i) => (iy[i] >> 2) * B + (ix[i] >> 2)), hot = new Uint8Array(m);
  for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) {
    if (!near(i + pad, j + pad)) continue; const o = (j + pad) * B + i + pad; let k = 0, solid = !loose && some[o] === 2;
    for (let e = 0; e < m && !solid; e++) { const q = o + tile[e], s = some[q] + some[q + 1] + some[q + B] + some[q + B + 1]; if (s === 8) solid = true; else if (s) hot[k++] = e; }
    if (!solid && !k) continue; const X = Math.min(n, i * 4 + 4), Y = Math.min(n, j * 4 + 4);
    for (let y = j * 4; y < Y; y++) for (let x = i * 4, p = y * n + x; x < X; x++, p++) out[p] = solid || (A[p] === 255 && !loose) ? 255 : piled(A, n, x, y, hot, k, ix, iy, fx, fy);
  }
  return out;
}
function piled(A, n, x, y, hot, k, ix, iy, fx, fy) {
  let t = 1;
  for (let h = 0; h < k; h++) {
    const e = hot[h], X = x + ix[e], Y = y + iy[e]; if (X < 0 || Y < 0 || X > n - 2 || Y > n - 2) continue;
    const q = Y * n + X, a = A[q], b = A[q + 1], c = A[q + n], d = A[q + n + 1]; if (!(a | b | c | d)) continue; const u = a + (b - a) * fx[e], v = u + (c + (d - c) * fx[e] - u) * fy[e];
    t *= 1 - v / 255; if (t < .002) return 255;
  }
  return 255 - 255 * t + .5 | 0;
}
/* the picture S on top of masks, each in one color, the uppermost first: [[mask, '#rrggbb'], ...]. S is changed in place */
const code = color => { const n = parseInt(/^#[0-9a-f]{6}$/i.test(color) ? color.slice(1) : '120c14', 16); return ((n & 255) << 16 | n & 65280 | n >>> 16) >>> 0; };      // a color the way it lies in memory
function under(S, masks) {
  const M = masks.map(q => q[0]), K = masks.map(q => code(q[1])), first = M[0], full = (255 << 24 | K[0]) >>> 0;
  for (let p = 0; p < S.length; p++) {
    const v = S[p], a = v >>> 24; if (a === 255) continue; if (!a && first[p] === 255) { S[p] = full; continue; }
    let t = a / 255, r = (v & 255) * t, g = (v >>> 8 & 255) * t, b = (v >>> 16 & 255) * t;
    for (let i = 0; i < M.length && t < .998; i++) { const d = M[i][p]; if (!d) continue; const w = (1 - t) * d / 255, c = K[i]; r += (c & 255) * w; g += (c >>> 8 & 255) * w; b += (c >>> 16 & 255) * w; t += w; }
    if (t) S[p] = ((t * 255 + .5 | 0) << 24 | (b / t + .5 | 0) << 16 | (g / t + .5 | 0) << 8 | (r / t + .5 | 0)) >>> 0;
  }
  return S;
}
const pixels = c => { const im = peek(c.getContext('2d'), 0, 0, c.width, c.height); return im ? new Uint32Array(im.data.buffer) : null; };
const alphaOf = (S, n = 0) => { const A = new Uint8Array(S ? S.length : n); if (S) for (let i = 0; i < A.length; i++) A[i] = S[i] >>> 24; return A; };      // nothing to be had: n empty ones

/* give the pixels back now. A phone counts them until the garbage collector comes round, and closes the page if there are too many */
function drop(...list) { for (const c of list) if (c) c.width = c.height = 0; }
/* a shelf for small pictures: entries are {cv, ...}. When it holds more than `most` pixels the ones nobody asked for longest are emptied */
const shelves = [];
function shelf(most) {
  const m = new Map(); let held = 0;
  const me = {
    get(k) { const e = m.get(k); if (e) { m.delete(k); m.set(k, e); } return e; },       // a Map remembers the order: used last, thrown last
    put(k, e) { const old = m.get(k); if (old) { held -= old.cv.width * old.cv.height; drop(old.cv); m.delete(k); } m.set(k, e); held += e.cv.width * e.cv.height;
      if (held > most) for (const [q, x] of m) { if (held < most * .75 || x === e) break; held -= x.cv.width * x.cv.height; drop(x.cv); m.delete(q); } return e; },
    has: k => m.has(k),
    /* throw out what a test says, or everything */
    sweep(f) { for (const [k, x] of m) if (!f || f(k, x)) { held -= x.cv.width * x.cv.height; drop(x.cv); m.delete(k); } },
    get held() { return held; }, get size() { return m.size; },
  };
  shelves.push(me); return me;
}
/* Every picture has come back empty (Stage.lost): none of them is any good. Whoever keeps some in another way than on a shelf says here how he lets go of them, and all of them do it before anybody
   paints again: a new picture that is put together from an old one would be as empty as that one. Let go of, and not painted over: Safari has been seen to hand back a canvas that takes no more ink */
const keepers = [], onWiped = (f) => { keepers.push(f); };
function wiped() { drop(...LADDER.splice(0)); shelves.forEach((s) => s.sweep()); keepers.forEach((f) => { try { f(); } catch (e) { console.error('BT.Ink: a picture that cannot be let go of', e); } }); }
/* a picture without its empty margin: {cv, x, y}. The margin is found on a copy an eighth the size, so next to nothing is read back. The copies are made on three sheets that stay for the next one, and the last of
   them lies where the processor can reach it */
const LADDER = [];
function rung(i, w, h) { let c = LADDER[i]; if (!c || c.width < w || c.height < h) { const W = Math.max(w, c ? c.width : 0), H = Math.max(h, c ? c.height : 0); drop(c); c = LADDER[i] = canvas(W, H); c.getContext('2d', i === 2 ? { willReadFrequently: true } : undefined); } const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); return g; }
function crop(cv) {
  let a = cv, w = cv.width, h = cv.height, k = 1, g = null; const same = { cv, x: 0, y: 0 }; if (w * h < 2048) return same;
  if (w * h > 40000) for (let i = 0; k < 8; k *= 2, i++) { g = rung(i, Math.ceil(w / 2), Math.ceil(h / 2)); g.drawImage(a, 0, 0, w, h, 0, 0, w / 2, h / 2); a = g.canvas; w /= 2; h /= 2; }
  const W = Math.ceil(w), H = Math.ceil(h), im = peek(g || a.getContext('2d'), 0, 0, W, H); if (!im) return same; const b = ink(new Uint32Array(im.data.buffer), W, H);
  if (!b) { drop(cv); return { cv: canvas(1, 1), x: 0, y: 0 }; }
  const x = b.l * k, y = b.t * k, X = Math.min(cv.width, b.r * k), Y = Math.min(cv.height, b.b * k); if ((X - x) * (Y - y) > cv.width * cv.height * 0.85) return same;
  const c = canvas(X - x, Y - y); c.getContext('2d').drawImage(cv, -x, -y); drop(cv); return { cv: c, x, y };
}

/* a pull of a nearly dry brush: a bundle of hairs that start and give out at different moments */
function bristles(str, o = {}) {
  o = Object.assign({}, o); const seed = o.seed || chance(o); return shape(str, () => { const q = sample(pts(str), false, 3), N = normals(q, false), n = q.length, R = rnd(seed), c = o.n || 5, S = [];
  for (let i = 0; i < c; i++) { const u = c === 1 ? 0 : (i / (c - 1) * 2 - 1) * .9 + R.range(-.1, .1), mid = 1 - Math.abs(u) * .55, a = Math.floor(n * R.range(0, .3) * (1.3 - mid)), b = Math.floor(n * lerp(.55, 1, R() * mid + (1 - R()) * .3)); if (b - a > 4) ribbon(S, q, N, a, Math.min(n - 1, b), u, R.range(.5, 1.5) * (o.w || 1.5), 1, false); }
  return [S]; });
}
/* paper tooth showing through the big blacks, and a little dirt in the lights */
function speckle(w, h, light, dark, seed) {
  const c = canvas(w, h), g = c.getContext('2d'), R = rnd(seed); g.fillStyle = light;
  const n = w * h / 520; for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h; if (noise2(x * .012, y * .012, seed) + .5 * noise2(x * .05, y * .05, seed + 1) < .02) continue; const r = .3 + 1.1 * Math.pow(R(), 5); g.globalAlpha = R.range(.25, .8); g.fillRect(x, y, r * 1.5, r); }
  g.fillStyle = dark; for (let i = 0; i < n * .5; i++) { g.globalAlpha = R.range(.12, .4); const r = .3 + .8 * Math.pow(R(), 4); g.fillRect(R() * w, R() * h, r, r); } return c;
}

/* The scalpel. People are cut, not brushed ("sharp and edgy, just cleaner, like the new cover"): the same shapes with knife-sharp edges, one line of one weight, and nothing hairy. Whatever a drawing asks for that is only
   texture (feather, hatch, bristles) comes back empty, unless it says { keep: true }: then it is there because it makes that person, and it is drawn like everything else */
const NONE = () => new Shape([[]]), cut = (f) => (str, o) => f(str, Object.assign({}, o, { clean: true })), kept = (f) => (str, o) => (o && o.keep ? f(str, o) : NONE());
const knife = { form: cut(form), blot: cut(blot), brush: cut(brush), feather: kept(feather), hatch: kept(hatch), bristles: kept(bristles) };

BT.Ink = {
  knife,
  TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic,
  rnd, noise1, noise2, grad2, fbm, pts, sample, normals, area, flow, slack, stripe,
  Shape, merge, form, blot, brush, feather, hatch, spatter, bristles, puff,
  canvas, drop, crop, shelf, wiped, onWiped, inkEdge, inkCut, edgeJobs, toil, push, pushJobs, spread, under, alphaOf, pixels, peek, code, speckle,
  /* start a numbered block of shapes so their jitter never changes when other files load first */
  seed(n) { SEED = n; },
  /* which of the 3 hand-inked variants is showing; the stage advances it about 7 times a second */
  get boil() { STIRS++; return BOIL; }, set boil(k) { BOIL = k; },
  /* goes up whenever something asks which one, or takes the next number for a rough edge. If it has not moved while a picture was painted, the other two inkings would be the same picture */
  get stirs() { return STIRS; },
  /* a list, and pictures that are asked for (Stage.layer, Figure.sprite) are painted by whoever owns it, one entry at a time. An entry
     may return more entries, to be done next. list.born, if there is one, collects every picture made. null: paint at once
     haste: the same for finishing touches to something that is already on show. null: nothing is shown before it is finished */
  queue: null, haste: null, get made() { return made; },
  /* somebody only wants to know what a picture needs (needs() in src/game.js): shapes do not fill now, so nothing that is painted now may be kept */
  dry: false,
  /* the KO is as close as it gets: a stored picture that would be stretched is painted again, as large as it is seen (sprite() in src/gfx/figure.js) */
  close: false,
  /* a list, and every shape made from now on puts its share of the work on it. null: they wait to be needed */
  get later() { return later; }, set later(list) { later = list; },
};
/* And since the owner has said that the people's ink is the one he wants everywhere ("the same ink art style as the characters we face"), whoever asks for a brush gets the knife as well: icons, paper, rooms, the strip */
{ Object.assign(BT.Ink, { form: knife.form, blot: knife.blot, brush: knife.brush, feather: knife.feather, hatch: knife.hatch, bristles: knife.bristles, inkEdge: (cv) => cv, inkCut: (cv) => crop(cv), edgeJobs: () => [] }); }
Object.setPrototypeOf(knife, BT.Ink);      // everything else is the brush
})(window.BT = window.BT || {});
