/* BLEEDTHROUGH: BT.Epic, what a blow looks like when it is more than a blow.

   Epic is another picture, held, after a silence. Not the same picture with more spikes. Every rung has one device that nobody sees below it:
     two lines         HUSH      every colour on the glass is gone but your ink, and nothing moves. On the beat your stroke bursts open and the world comes out of it in colour
     three, four       APART     hush, and then the picture itself, name and health bar and all, is cut in pieces along the way your stroke went. Ink in the gaps
     link 2, 3, 4      FLOOD     it came up again: every link washes one more flat colour of the subject over everything, dark, then hot, then bright. Black stays black, your ink stays blue
     link 4            EYES      a strip torn across the glass, and only their eyes in it
     link 5 and more   SUM       the number is the picture: its digits as big as the phone, struck out and written over by every link
     could be the end  NEGATIVE  the page turns over: its paper is black, its marks are bone, and one square swells. Nobody knows. Whoever sits there is left alone: an inverted face is a caricature
     deeper than ever  the fall  BT.Depth, after the sum
   Below all that there is the number in your own hand: every link strikes it out and writes a bigger one, and what is struck out stays. That is the counter.
   Whoever is crossed out is crossed out by BT.Strike, and nothing here ever draws a stroke across a face.

   The show never knows how long it will be, so it cannot tell. One call after the other, as things happen; every call gives a Promise for the moment it lands ('dropped' if clear() came first):
     await Epic.begin(o)      the thumb is up. Resolves when the blow lands: one line at once, two on the click, three and more when it has come apart
     await Epic.link(e)       it came back up and strikes again. Resolves when it lands: 0.6 s after the last one, then 0.82 of that, never under 0.12. Call it as soon as the last one has landed
     await Epic.end(q)        nothing more is coming. Resolves when the glass belongs to the game again. After a blow without links: at once, and the number goes to their health by itself
   o   lines     how many go off together                    pulls   the way of the pen, [{x, y}..], corners and ends      cuts   [[x0, y0, x1, y1]..] loaded lines nobody drew
       total     the number that stood on the page           number  false: do not write it     stay  seconds it stands when nothing comes after it     stroke (g) => the stroke as it lies there (else: pulls, by BT.Stroke)
       id, palette, boss  the subject, and whether it is the grown-up      hand   (g) => their hand, which lies on the page and is not part of it          eyes, face   where they are, or functions that say it: [{x, y, r}..], {x, y, w, h}
       ink       (g) => the player's X's, on an empty sheet: then they stay blue in every colour                           deepest  links of the longest chain today: deeper than that goes down to BT.Depth
       beat      () => seconds to the next one (0.3 at most is waited)      sound (id, o)      speed 1, 2, 4               goal () => {x, y} where the number goes, paid () when it is there
   e   {damage, total, lines: [[{x, y, size}..]..] or cells, at: {x, y} where it hits, colour, open: true if it could be the end of them, square: {x, y, size} the one that decided it}
   q   {total, last: they are beaten: no sum, the glass is given back in silence, missed: {x, y, size} a square that almost came up, best: the best blow of the day, record: a floor for BT.Depth, ever}
     Epic.read(events)        the rules' events in these words: {lines, pulls, cuts, total, sum: everything, number, last, missed, links: Map(score event -> e)}
     Epic.play(plan)          all of it at once: o, and links: [e..], open: before which of them nobody knew, onland(n)
     Epic.hurry()             a tap: every wait is over, the sum is there. The sum itself stands as long as it stands
     Epic.draw(g, dt)         last of all, over everything, in every frame       Epic.clear()   somebody left: all of it is gone, nobody is left waiting
     Epic.covers              nothing under it can be seen: the room need not be painted, unless
     Epic.hungry              it wants the living picture in this frame, to take a picture of it or because it is about to be seen again
     Epic.warm({total, size}) something is loaded: lay out the sheets, a little per frame       Epic.freeze(canvas, {palette, id, boss, cam, ink, eyes, hand})  Epic.dye(sheet, colour, {neg})   by hand

   Sounds, asked for in the very frame they belong to: hush {lines} · cap {lines} (the click, on the beat) · tear {i, of} · crown (four lines) · land {lines} · rise {i, of, link} · link {link, damage, total} ·
   eyes · roll {secs} · stop · sink · sum {links, total, best} · fall {secs, floor} · thup {floor} · creak · back

   Stills are cheap: a held picture is one drawImage. Four sheets as big as the stage at most, put away six seconds after the last show. No canvas filters: Safari has none.
   Flashing: a new colour at most four times a second, light and dark change places at most once in a second. Reduced motion: the same pictures, held, with hard cuts. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, Stroke = BT.Stroke, { TAU, INK, PAPER, clamp, lerp, outBack, outCubic, inCubic, rnd, noise1, canvas, drop, shelf } = Ink;
  const { BLUE, BLUE_D, BLUE_L, LIGHT } = Stroke.COLORS, V = () => Stage.view, quiet = () => !!Stage.calm;

  // ================================================================ sheets
  /* A held picture is a canvas as big as the stage. There are never more than four: `tone` the last picture that was taken, black on white; `a` the one
     on the glass; `b` the next one; `ink` the player's own X's. They are kept while something is going on and emptied a few seconds later */
  const bank = new Map(); let idle = 0;
  function sheet(id, w, h) {
    w = Math.ceil(w); h = Math.ceil(h); let c = bank.get(id); if (!c) bank.set(id, (c = canvas(w, h))); else if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return g;
  }
  const full = (id) => { const v = V(); return sheet(id, Math.round(v.W * v.dpr), Math.round(v.H * v.dpr)); }, has = (id) => bank.get(id);
  const css = (g, w = V().W) => { const k = g.canvas.width / w; g.setTransform(k, 0, 0, k, 0, 0); return g; };
  function wash(g, op, col) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  function free() { bank.forEach((c) => drop(c)); bank.clear(); LET.sweep(); XS.sweep(); todo.length = ahead.length = 0; }

  // ---------------------------------------------------------------- colour sums
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (a) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const lum = (h) => { const [r, g, b] = rgb(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; }, grey = (v) => hex([v * 255, v * 255, v * 255]);
  const hue = (h) => { const [r, g, b] = rgb(h), m = Math.max(r, g, b), n = Math.min(r, g, b), d = m - n || 1; return (m === r ? ((g - b) / d + 6) % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; };
  const chroma = (h) => { const c = rgb(h), m = Math.max(...c); return m ? 1 - Math.min(...c) / m : 0; };
  /* the same colour, as bright as that and so much stronger */
  function mix(h, to, strong = 1, turn = hue(h)) { const a = turn / 60, at = (s) => [5, 3, 1].map((n) => { const k = (n + a) % 6; return 255 * (1 - s * clamp(Math.min(k, 4 - k))); }); let s = clamp(chroma(h) * strong), c = at(s); while (lum(hex(c)) < to && s > 0.02) c = at((s -= 0.03)); const k = Math.min(1, to / lum(hex(c))); return hex(c.map((v) => v * k)); }
  const swallows = (h) => { const a = hue(h); return a > 204 && a < 251 && chroma(h) > 0.4 && lum(h) < 0.6; };        // your ink would drown in it
  /* The three flat colours of a subject: dark, then hot, then bright. Never one that swallows the player's ink: a world that is as blue as that goes a step to the green, or to the violet */
  function dyes(p) {
    if (!p) return ['#0f8790', '#df3d1c', '#ffc914']; const hot = swallows(p.hot) ? p.accent : p.hot, l = lum(hot), bright = lum(p.accent) > 0.6 ? p.accent : mix(p.accent, 0.66);
    return [swallows(p.deep) ? mix(p.deep, 0.34, 1, hue(p.deep) < 232 ? 190 : 278) : lum(p.deep) < 0.34 ? mix(p.deep, 0.34, 0.92) : p.deep, l < 0.34 ? mix(hot, 0.36) : l > 0.6 ? mix(hot, 0.57, 1.5) : hot, bright];
  }
  /* Where black ends and paper begins in the pictures of a subject: near the middle, and as far as possible from every colour it has. But skin is always paper, whatever colour they are:
     nobody gets a black face from us. So those whose skin is dark in brightness (a red one, a blue screen) have a border of their own below it. So do the ones who hide behind something */
  const OWN = { myth: [0.335, 0.385], history: [0.12, 0.2], computers: [0.12, 0.2], lunch: [0.22, 0.32], drama: [0.1, 0.18], gym: [0.2, 0.3], music: [0.26, 0.36] };
  /* and one of them is a hole in the sky. He is drawn in ink on paper like everybody else: what is above the page is turned over */
  const HOLE = { astronomy: 1 };
  function gapOf(p, id) {
    if (OWN[id]) return OWN[id]; if (!p) return [0.42, 0.56]; const l = [p.ink, p.deep, p.hot, p.accent, p.pale].filter(Boolean).map(lum); let best = 0.45, top = -1;
    for (let t = 0.26; t < 0.57; t += 0.01) { let d = 0.1; for (const v of l) d = Math.min(d, Math.abs(v - t)); const s = d - 0.15 * Math.abs(t - 0.45); if (s > top) { top = s; best = t; } } return [best - 0.06, best + 0.06];
  }

  // ---------------------------------------------------------------- taking the picture
  /* The picture is copied in the frame that asks for it. After that three fills take the colour out and pull what is left apart into ink and paper. No filters: Safari has none.
     cam {k, a, x, y}: as if somebody had taken a step towards the point x, y and tilted the phone. It is done before the fills, so the lines stay sharp */
  const todo = [], ahead = []; let gap = [0.42, 0.62], ops = 3;
  const place = (g, cam) => { const v = V(), d = v.dpr; if (!cam) { g.setTransform(1, 0, 0, 1, 0, 0); return; } g.setTransform(d, 0, 0, d, 0, 0); g.translate(v.W / 2, v.H / 2); g.rotate(cam.a || 0); g.scale(cam.k, cam.k); g.translate(-cam.x, -cam.y); g.scale(1 / d, 1 / d); };
  const seen = (cam, p) => { if (!cam) return p; const v = V(), c = Math.cos(cam.a || 0) * cam.k, s = Math.sin(cam.a || 0) * cam.k, x = p.x - cam.x, y = p.y - cam.y; return Object.assign({}, p, { x: v.W / 2 + x * c - y * s, y: v.H / 2 + x * s + y * c, size: (p.size || 0) * cam.k, r: (p.r || 0) * cam.k }); };
  /* The page has only four colours: paper, pale washes, red, and ink. A soaked square is ink, a damp one is paper. So it gets a border of its own, right above the red */
  const PAGE = [0.37, 0.45]; let leaf = null;
  function twice(g, op, col, on) { if (!leaf) { wash(g, op, col); return; } const w = g.canvas.width, h = g.canvas.height; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; for (const inside of [false, true]) { g.fillStyle = inside ? on : col; g.beginPath(); if (!inside) g.rect(0, 0, w, h); leaf.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.y)); g.closePath(); g.fill('evenodd'); } g.restore(); }
  const drain = (g, [a, b], page) => [() => wash(g, 'saturation', '#808080'), () => { if (page) twice(g, 'color-burn', grey(1 - a), grey(1 - PAGE[0])); else wash(g, 'color-burn', grey(1 - a)); }, () => { const f = ([p, q]) => grey(1 - (q - p) / (1 - p)); if (page) twice(g, 'color-dodge', f([a, b]), f(PAGE)); else wash(g, 'color-dodge', f([a, b])); }];
  function leafOf(cam) { const b = BT.Board, w = b && b.state && b.where && b.where(), d = V().dpr; if (!w) return null; const c = Math.cos(Stage.TILT), s = Math.sin(Stage.TILT); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * w.w / 2, y = j * w.h / 2, q = seen(cam, { x: w.x + x * c - y * s, y: w.y + x * s + y * c }); return { x: Math.round(q.x * d), y: Math.round(q.y * d) }; }); }
  function freeze(cv, o = {}) {
    const g = full('tone'); todo.length = 0; idle = 0; place(g, o.cam); g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-over'; { const v = V(), d = v.dpr; g.fillStyle = '#000'; g.fillRect(-9, (v.stripY + 1) * d, cv.width + 18, v.H * d); }      // the strip keeps quiet: there is one number, and it is not down there
    gap = o.border ? [o.border - 0.06, o.border + 0.06] : gapOf(o.palette, o.boss ? o.id : null); leaf = leafOf(o.cam); todo.push(...drain(g, gap, true)); if (HOLE[o.id] && o.boss) { const w = V(), q = [[-60, w.top - 2], [w.W + 60, w.top - 2], [w.W + 60, w.stripY], [-60, w.stripY]].map(([x, y]) => { const p = seen(o.cam, { x, y }); return { x: p.x * w.dpr, y: p.y * w.dpr }; }), out = leaf; todo.push(() => turnOver(g, q, out)); }
    if (o.hand) { const q = full('hand'); q.clearRect(0, 0, q.canvas.width, q.canvas.height); todo.push(() => { try { o.hand(q); } catch (e) { console.error('BT.Epic hand', e); } q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-in'; q.drawImage(g.canvas, 0, 0); }); } else if (has('hand')) { drop(has('hand')); bank.delete('hand'); }
    if (o.ink) { const q = full('ink'); q.clearRect(0, 0, q.canvas.width, q.canvas.height); todo.push(() => { try { o.ink(q); } catch (e) { console.error('BT.Epic ink', e); } }); } else if (has('ink')) { drop(has('ink')); bank.delete('ink'); }
    if (o.eyes && o.eyes.length) closeUp(cv, o.eyes);
    return Epic;
  }
  const work = (n = ops) => { while (n-- > 0 && todo.length) todo.shift()(); return !todo.length; };
  /* letters, X's, the way the picture will break: painted while something is being held, never more than a millisecond or two at a time */
  function prepare(ms = 1.4) { const t = performance.now(); while (ahead.length && performance.now() - t < ms) ahead.shift()(); }
  const spell = (str, z) => { for (const ch of new Set(String(str))) for (const kind of ['b', 'f']) ahead.push(() => { letter(ch, z, kind); }); };

  /* black for paper and paper for black, inside one shape and outside another */
  function turnOver(g, a, b) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.beginPath(); for (const l of b ? [a, b] : [a]) { l.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.y)); g.closePath(); } g.fill('evenodd'); g.restore(); }

  /* A picture out of the black and white one: flat colour where the paper was, black stays black, and the player's ink on top of it as blue as ever */
  function dye(id, col, o = {}) {
    work(99); const g = full(id); g.globalCompositeOperation = 'copy'; g.drawImage(has('tone'), 0, 0); if (o.neg && leaf) { turnOver(g, leaf); if (has('hand')) { g.globalCompositeOperation = 'source-over'; g.drawImage(has('hand'), 0, 0); } } wash(g, 'multiply', col); g.globalCompositeOperation = 'source-over';
    if (o.ink !== false && has('ink') && !swallows(col)) { place(g, o.cam); g.drawImage(has('ink'), 0, 0); } css(g); return g;
  }

  // ---------------------------------------------------------------- shapes
  /* a crown of ink, the way a drop makes it on a table: long fingers and short ones, all of them round */
  const CROWNS = [0, 1, 2, 3].map((id) => { const R = rnd(901 + id * 17), n = [19, 23, 17, 27][id], out = []; for (let i = 0; i < n * 2; i++) { const a = (i + R.range(-0.2, 0.2)) / n / 2 * TAU, r = i % 2 ? R.range(0.6, 0.72) : R() < 0.4 ? R.range(1, 1.3) : R.range(0.76, 0.95); out.push(Math.cos(a) * r, Math.sin(a) * r); } return out; });
  function crown(g, x, y, r, seed = 0, turn = 0) {
    const q = CROWNS[((seed % 4) + 4) % 4], n = q.length, c = Math.cos(turn) * r, s = Math.sin(turn) * r, X = (i) => x + q[i % n] * c - q[(i + 1) % n] * s, Y = (i) => y + q[i % n] * s + q[(i + 1) % n] * c;
    g.moveTo((X(0) + X(2)) / 2, (Y(0) + Y(2)) / 2); for (let i = 2; i <= n; i += 2) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 2)) / 2, (Y(i) + Y(i + 2)) / 2); g.closePath();
  }
  /* the front of a wave: a puddle that runs, with a few long tongues in it, and drops that were too fast for it */
  const FRONTS = [0, 1, 2].map((id) => {
    const R = rnd(977 + id * 13), n = 216, out = new Float32Array(n * 2), dots = [], T = Array.from({ length: 9 }, (_, i) => [(i + R.range(-0.3, 0.3)) / 9 * TAU, R.range(0.1, 0.27), R.range(0.035, 0.075)]), f = [R() * 6, R() * 6, R() * 6];
    for (let i = 0; i < n; i++) { const a = i / n * TAU; let r = 0.87 + 0.055 * Math.sin(3 * a + f[0]) + 0.04 * Math.sin(7 * a + f[1]) + 0.018 * Math.sin(17 * a + f[2]); for (const [b, l, w] of T) { const d = Math.atan2(Math.sin(a - b), Math.cos(a - b)) / w; r += l * Math.exp(-d * d) - l * 0.22 * Math.exp(-(Math.abs(d) - 2.2) * (Math.abs(d) - 2.2) * 1.6); } out[i * 2] = Math.cos(a) * r; out[i * 2 + 1] = Math.sin(a) * r; }
    for (const [b, l] of T) for (let k = 0; k < 2; k++) { const a = b + R.range(-0.09, 0.09), d = 0.98 + l + R.range(0.05, 0.3) * (k + 0.6); dots.push(Math.cos(a) * d, Math.sin(a) * d, R.range(0.007, 0.024) / (k + 1)); } return { out, dots };
  });
  function front(g, x, y, r, seed, more = 0) {
    const { out: q, dots } = FRONTS[((seed % 3) + 3) % 3], k = r + more; g.moveTo(x + q[0] * k, y + q[1] * k); for (let i = 2; i < q.length; i += 2) g.lineTo(x + q[i] * k, y + q[i + 1] * k); g.closePath();
    for (let i = 0; i < dots.length; i += 3) { const u = x + dots[i] * r, v = y + dots[i + 1] * r, z = dots[i + 2] * r + more * 0.4; g.moveTo(u + z, v); g.arc(u, v, z, 0, TAU); }
  }
  function splat(g, x, y, r, col, seed, edge = INK) {
    const R = rnd(seed * 7 + 3), dots = []; for (let i = 0; i < 6; i++) { const a = R() * TAU, d = r * R.range(1.2, 1.75); dots.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * R.range(0.04, 0.12)]); }
    for (const [c, z] of edge ? [[edge, Math.max(2.5, r * 0.07)], [col, 0]] : [[col, 0]]) { g.fillStyle = c; g.beginPath(); crown(g, x, y, r + z, seed, seed); for (const [X, Y, q] of dots) { g.moveTo(X + q + z, Y); g.arc(X, Y, q + z, 0, TAU); } g.fill(); }
  }
  /* The way of the pen as something BT.Stroke can paint: corners stay corners, the pulls between them straight */
  function way(pts, v = 1.6, fine = 6) { const raw = []; let t = 0; pts.forEach((p, i) => { if (i) { const o = pts[i - 1], d = Math.hypot(p.x - o.x, p.y - o.y), n = Math.max(1, Math.round(d / 26)); for (let k = 1; k <= n; k++) { const u = k / n, s = v * (0.7 + 0.9 * Math.sin(u * Math.PI)); t += d / n / s; raw.push({ x: lerp(o.x, p.x, u), y: lerp(o.y, p.y, u), t, v: s }); } } else raw.push({ x: p.x, y: p.y, t: 0, v: v * 0.6 }); }); return Stroke.even(raw, fine); }

  // ================================================================ letters
  /* Big ones, in your ink. A letter is two pictures: what lies under it (ink, then a rim of bare paper) and its face, brushed. First all that lies under, then all faces */
  const LET = shelf(5e6);
  function letter(ch, z, kind) {
    const k = ch + z + kind, d = Math.min(V().dpr, z > 200 ? 1.25 : 2); let s = LET.get(k); if (s && s.d >= d) return s; const w = BT.Type.width(ch, z) - z * 0.012, pad = z * 0.17, h = z * 1.24, c = canvas((w + pad * 2) * d, h * d), g = c.getContext('2d'), R = rnd(ch.charCodeAt(0) * 7 + z);
    g.scale(d, d); g.font = `${z}px Display`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.translate(pad + w / 2, h / 2); g.rotate(R.range(-0.03, 0.03)); const x = -w / 2, y = z * 0.36;
    if (kind === 'b') { g.strokeStyle = INK; g.lineWidth = z * 0.2; g.strokeText(ch, x, y); g.translate(z * 0.02, z * 0.035); g.strokeText(ch, x, y); g.translate(-z * 0.02, -z * 0.035); g.strokeStyle = g.fillStyle = LIGHT; g.lineWidth = z * 0.105; g.strokeText(ch, x, y); g.fillText(ch, x, y); }
    else {
      g.fillStyle = BLUE_D; g.fillText(ch, x, y); g.globalCompositeOperation = 'source-atop'; g.fillStyle = BLUE; g.fillText(ch, x - z * 0.016, y - z * 0.024);
      /* where the brush ran dry, and one cut of light */
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (let i = 0; i < 9; i++) { const X = R.range(-w * 0.42, w * 0.3), Y = R.range(-z * 0.34, z * 0.34), l = R.range(z * 0.14, z * 0.5), q = R.range(0.4, z * 0.012); g.save(); g.translate(X, Y); g.rotate(-0.66 + R.range(-0.07, 0.07)); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -q, l, 0); g.quadraticCurveTo(l * 0.5, q, 0, 0); g.fill(); g.restore(); }
    }
    return LET.put(k, { cv: c, d, w, pad, h });
  }
  const zOf = (size) => (size > 150 ? 300 : 110);
  function face(g, s, k, x, y, size, sx = 1) { const q = size / k; g.drawImage(s.cv, x - (s.w / 2 + s.pad) * q * sx, y - s.h / 2 * q, (s.w + s.pad * 2) * q * sx, s.h * q); }
  const wide = (str, size) => BT.Type.width(str, 100) * size / 100;
  /* one line of them, x and y the middle. pop(i, n) -> how big that letter is just now */
  function line(g, str, x, y, size, pop) {
    const z = zOf(size), at = []; let w = 0; for (const ch of str) { const s = letter(ch, z, 'f'); at.push([ch, s, w + s.w * size / z / 2]); w += s.w * size / z + size * 0.012; }
    for (const kind of ['b', 'f']) at.forEach(([ch, s, cx], i) => { const p = pop ? pop(i, at.length) : 1; if (p > 0.02) face(g, kind === 'b' ? letter(ch, z, 'b') : s, z, x - w / 2 + cx, y, size * p); });
    return w;
  }

  // ================================================================ what lies on the glass
  /* The held picture, or two of them while a colour is washing over. Then layers, lowest first: {z, t, dur, draw(g, t, u)}. Then loose drops.
     Everything here is a function of the time since it began, so any frame can be drawn on its own */
  let base = null, wave = null, L = [], clock = 0;
  const lay = (z, dur, draw, o) => { const l = Object.assign({ z, t: 0, dur, draw }, o); L.push(l); L.sort((a, b) => a.z - b.z); return l; }, lift = (f) => { L = L.filter((l) => !f(l)); };
  const show = (id, cam) => { L = L.filter((l) => !l.first); base = { id, cam, t: 0, k: 0 }; wave = null; if (S) S.bare = false; }, held = () => !!base && !L.some((l) => l.first), punch = (k = 1) => { if (base && !quiet()) { base.t = 0; base.k = k; } };
  function drawBase(g, dt) {
    if (wave && wave.over) {                                  // nothing is held yet: the first colour washes over the living room
      wave.t += dt; const { W, H } = V(), u = clamp(wave.t / wave.dur), r = wave.far * (0.05 + 0.95 * (1 - Math.pow(1 - u, 1.7))); if (u >= 1) { const w = wave; show(w.id, w.cam); lift((l) => l.under); g.drawImage(has(w.id), 0, 0, W, H); return; }
      g.fillStyle = wave.col; g.beginPath(); front(g, wave.x, wave.y, r, wave.seed, wave.rim); g.fill(); g.save(); g.beginPath(); front(g, wave.x, wave.y, r, wave.seed); g.clip(); g.drawImage(has(wave.id), 0, 0, W, H); g.restore(); return;
    }
    if (!base) return; const { W, H } = V(), e = base.k * Math.exp(-base.t * 21), z = 1 + 0.085 * e, x = noise1(base.t * 41, 3) * e * 11, y = noise1(base.t * 41, 8) * e * 13; base.t += dt; if (e < 0.004) base.k = 0;
    const put = (id) => { const c = has(id); if (c) g.drawImage(c, W / 2 - W * z / 2 + x, H / 2 - H * z / 2 + y, W * z, H * z); };
    if (wave) { wave.t += dt; const u = clamp(wave.t / wave.dur), r = wave.far * (0.05 + 0.95 * (1 - Math.pow(1 - u, 1.7))); eat(base.id, wave.rim, wave.col, (q, k) => front(q, wave.x, wave.y, r, wave.seed, k)); put(wave.id); put(base.id); if (u >= 1) { base.id = wave.id; base.cam = wave.cam; wave = null; } return; }
    put(base.id);
  }
  /* Whatever is drawn here falls out of a held picture, and what is under it shows: the next picture, or the living one. A rim of colour runs ahead of the hole */
  function eat(id, rim, col, path) {
    const c = has(id); if (!c) return; const q = css(c.getContext('2d')); if (rim) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = col; q.beginPath(); path(q, rim); q.fill(); }
    q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; q.beginPath(); path(q, 0); q.fill(); q.globalCompositeOperation = 'source-over';
  }
  /* the next picture washes over this one, from where it hit */
  function washOver(id, x, y, o = {}) {
    const { W, H } = V(); if (quiet() || o.hard) { show(id, o.cam); lift((l) => l.under); return; } const far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) / 0.76;
    wave = { id, cam: o.cam, over: !held(), x, y, far, t: 0, dur: o.dur || 0.15, rim: 21, col: o.col || BLUE, seed: o.seed || 0 };
  }

  // ---------------------------------------------------------------- drops
  const MOST = 110, DR = new Float32Array(MOST * 7); let dn = 0; const RD = rnd(4411);
  function spray(x, y, n, v, o = {}) {
    if (quiet()) return; for (let i = 0; i < n; i++) { const j = (dn++ % MOST) * 7, a = o.dir === undefined ? RD() * TAU : o.dir + (RD() - 0.5) * (o.wide || 1), s = v * (0.3 + RD() * RD() * 1.1); const q = o.from || 26; DR[j] = x + (o.w ? (RD() - 0.5) * o.w : 0) + Math.cos(a) * q; DR[j + 1] = y + (o.h ? (RD() - 0.5) * o.h : 0) + Math.sin(a) * q; DR[j + 2] = Math.cos(a) * s; DR[j + 3] = Math.sin(a) * s; DR[j + 4] = (o.r || 6) * (0.35 + RD() * RD() * 1.2); DR[j + 5] = (o.life || 0.42) * (0.6 + 0.6 * RD()); DR[j + 6] = 0; }
  }
  function drawDrops(g, dt) {
    let any = false; for (let j = 0; j < DR.length; j += 7) if (DR[j + 5] > 0) { any = true; DR[j + 6] += dt; if (DR[j + 6] > DR[j + 5]) { DR[j + 5] = 0; continue; } DR[j + 3] += 1500 * dt; DR[j] += DR[j + 2] * dt; DR[j + 1] += DR[j + 3] * dt; } if (!any) return;
    for (const [col, z] of [[LIGHT, 1.6], [BLUE, 0]]) {
      g.fillStyle = col; g.beginPath(); for (let j = 0; j < DR.length; j += 7) { if (!(DR[j + 5] > 0)) continue; const u = DR[j + 6] / DR[j + 5], r = DR[j + 4] * (1 - u * u * u) + z, vx = DR[j + 2], vy = DR[j + 3], v = Math.hypot(vx, vy) || 1, dx = vx / v, dy = vy / v, l = r * (1.6 + Math.min(3, v / 240)), x = DR[j], y = DR[j + 1];
        g.moveTo(x - dx * l, y - dy * l); g.quadraticCurveTo(x - dy * r * 1.3, y + dx * r * 1.3, x + dx * r, y + dy * r); g.quadraticCurveTo(x + dy * r * 1.3, y - dx * r * 1.3, x - dx * l, y - dy * l); } g.fill();
    }
  }

  // ================================================================ HUSH
  /* Every colour is gone but your ink. The way back: the stroke bursts open along its whole length, and the world comes out of it in colour */
  function band(g, pts, h, seed) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, m = Math.max(3, Math.min(64, Math.ceil((d + h) / 13))), x0 = a.x - ux * h * 0.5, y0 = a.y - uy * h * 0.5, l = d + h, j = Math.min(26, h * 0.34);
      for (let k = 0; k <= m; k++) { const e = h * (0.62 + 0.38 * Math.sin(clamp(k / m * 1.1 - 0.05) * Math.PI)) + (noise1(k * 0.37, seed + i) * 0.75 + noise1(k * 1.7, seed + i + 9) * 0.4) * j; g[k ? 'lineTo' : 'moveTo'](x0 + ux * l * k / m + uy * e, y0 + uy * l * k / m - ux * e); }
      for (let k = m; k >= 0; k--) { const e = h * (0.62 + 0.38 * Math.sin(clamp(k / m * 1.1 - 0.05) * Math.PI)) + (noise1(k * 0.37, seed + i + 40) * 0.75 + noise1(k * 1.7, seed + i + 49) * 0.4) * j; g.lineTo(x0 + ux * l * k / m - uy * e, y0 + uy * l * k / m + ux * e); } g.closePath();
      if (i > 1) { g.moveTo(a.x + h * 0.9, a.y); g.arc(a.x, a.y, h * 0.9, 0, TAU); }
    }
  }
  function burst(pts) {
    if (quiet()) { base = null; return; } const { W, H } = V(), far = Math.hypot(W, H); lay(5, 0.13, (g, t, u) => { if (!base) return; const h = lerp(20, far * 0.62, Math.pow(u, 2.1)); eat(base.id, 26, BLUE, (q, k) => band(q, pts, h + k, 7)); }, { end() { base = null; }, first: true });
  }

  // ================================================================ APART
  /* A flat picture cut by a straight line is two flat pictures. Every side remembers which cut made it; -1 is the edge of the glass */
  function split(list, c, id) {
    const out = []; for (const P of list) {
      const A = [], B = [], n = P.p.length; for (let i = 0; i < n; i++) {
        const a = P.p[i], b = P.p[(i + 1) % n], da = (a.x - c.x) * c.nx + (a.y - c.y) * c.ny, db = (b.x - c.x) * c.nx + (b.y - c.y) * c.ny; (da >= 0 ? A : B).push(a);
        if (da >= 0 !== db >= 0) { const u = da / (da - db), x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u); (da >= 0 ? A : B).push({ x, y, e: id }); (da >= 0 ? B : A).push({ x, y, e: a.e }); }
      }
      if (A.length > 2) out.push({ p: A, s: P.s.concat(1) }); if (B.length > 2) out.push({ p: B, s: P.s.concat(-1) });
    } return out;
  }
  /* the paper tears a little to the left and right of the cut, and both sides of it know how */
  const tear = (id, s) => noise1(s * 0.06, id * 9 + 1) * 3.6 + noise1(s * 0.31, id * 9 + 5) * 1.5;
  function prepareCut(segs) {
    const { W, H } = V(), cuts = segs.map(([x0, y0, x1, y1]) => { const d = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / d, dy = (y1 - y0) / d; return { x: x0, y: y0, dx, dy, nx: -dy, ny: dx, len: d }; });
    let list = [{ p: [{ x: -14, y: -14, e: -1 }, { x: W + 14, y: -14, e: -1 }, { x: W + 14, y: H + 14, e: -1 }, { x: -14, y: H + 14, e: -1 }], s: [] }]; cuts.forEach((c, i) => { list = split(list, c, i); });
    const mid = cuts.reduce((m, c) => ({ x: m.x + (c.x + c.dx * c.len / 2) / cuts.length, y: m.y + (c.y + c.dy * c.len / 2) / cuts.length }), { x: 0, y: 0 });
    const pieces = list.map((P, k) => {
      let area = 0, cx = 0, cy = 0; const n = P.p.length, path = new Path2D(), edges = cuts.map(() => new Path2D()), R = rnd(k * 31 + 5);
      P.p.forEach((a, i) => {
        const b = P.p[(i + 1) % n], q = a.x * b.y - b.x * a.y; area += q; cx += (a.x + b.x) * q; cy += (a.y + b.y) * q; if (!i) path.moveTo(a.x, a.y); else path.lineTo(a.x, a.y); if (a.e < 0) return;
        const c = cuts[a.e], d = Math.hypot(b.x - a.x, b.y - a.y), m = Math.max(1, Math.round(d / 11)), s0 = (a.x - c.x) * c.dx + (a.y - c.y) * c.dy, s1 = (b.x - c.x) * c.dx + (b.y - c.y) * c.dy, E = edges[a.e]; E.moveTo(a.x, a.y);
        for (let j = 1; j < m; j++) { const u = j / m, s = lerp(s0, s1, u), o = tear(a.e, s) * clamp(Math.min(u, 1 - u) * d / 16), x = lerp(a.x, b.x, u) + c.nx * o, y = lerp(a.y, b.y, u) + c.ny * o; path.lineTo(x, y); E.lineTo(x, y); } E.lineTo(b.x, b.y);
      }); path.closePath(); cx /= area * 3 || 1; cy /= area * 3 || 1; const dx = cx - mid.x, dy = cy - mid.y, l = Math.hypot(dx, dy) || 1;
      return { path, edges, s: P.s, x: cx, y: cy, big: Math.abs(area) / 2, fx: dx / l, fy: dy / l, spin: R.range(-1, 1), go: R.range(0.85, 1.2) };
    });
    /* strings of ink from one lip of a cut to the other */
    const side = (p, i) => cuts.map((c, k) => (k === i ? 0 : (p.x - c.x) * c.nx + (p.y - c.y) * c.ny >= 0 ? 1 : -1)), find = (s, i, v) => pieces.find((P) => P.s.every((q, k) => q === (k === i ? v : s[k]))), strings = [];
    cuts.forEach((c, i) => { const R = rnd(i * 13 + 71); for (let s = -c.len * 0.1; s < c.len * 1.1; s += R.range(30, 96)) { const p = { x: c.x + c.dx * s, y: c.y + c.dy * s }; if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue; const q = side(p, i), a = find(q, i, 1), b = find(q, i, -1); if (a && b) strings.push({ x: p.x, y: p.y, a, b, w: R.range(3, 11), max: R.range(90, 260), i }); } });
    pieces.sort((a, b) => b.big - a.big); return { cuts, pieces, strings, mid, W, H };
  }
  const FLOOR = (k) => clamp(k - 2, 1, 12), EVERY = 0.05, POSE = { x: 0, y: 0, a: 0, z: 1 };
  /* where a piece is: t seconds after the first cut, f seconds after it all let go (0: not yet) */
  function pose(C, P, t, f, out) {
    const n = C.cuts.length, G = [19, 16, 13.5, 11][n - 1] || 10, S = [24, 19, 16, 13][n - 1] || 12; let x = 0, y = 0, a = 0;
    C.cuts.forEach((c, i) => { const s = t - i * EVERY; if (s <= 0) return; const e = (1 - Math.pow(0.0001, s / 0.075)) * 0.78 + 0.22 * clamp(s / 0.4), k = P.s[i]; x += (c.nx * G + c.dx * S) * k * e; y += (c.ny * G + c.dy * S) * k * e; a += k * 0.017 * e * (i % 2 ? -1 : 1); });
    if (f > 0) { const q = f * 700 * P.go + 21000 * f * f; x += P.fx * q; y += P.fy * q + 900 * f * f; a += P.spin * (f * 2.4 + f * f * 16); }
    out.z = f > 0 ? 1 + 9 * f * f : 1; out.x = x; out.y = y; out.a = a; return out;
  }
  const PA = { x: 0, y: 0, a: 0, z: 1 }, PB = { x: 0, y: 0, a: 0, z: 1 }, turned = (P, q, x, y, o) => { const c = Math.cos(q.a), s = Math.sin(q.a), dx = (x - P.x) * q.z, dy = (y - P.y) * q.z; o.X = P.x + q.x + dx * c - dy * s; o.Y = P.y + q.y + dx * s + dy * c; return o; }, TA = { X: 0, Y: 0 }, TB = { X: 0, Y: 0 };
  function apart(g, C, t, f, id) {
    const c = has(id), { W, H } = C; if (!c) return; if (f <= 0) { g.fillStyle = BLUE; g.fillRect(0, 0, W, H); }
    for (const P of C.pieces) {
      const q = pose(C, P, t, f, POSE); if (f > 0.05 && (P.x + q.x < -W || P.x + q.x > W * 2 || P.y + q.y < -H * 0.8 || P.y + q.y > H * 1.9)) continue; g.save(); g.translate(P.x + q.x, P.y + q.y); g.rotate(q.a); if (q.z > 1) g.scale(q.z, q.z); g.translate(-P.x, -P.y); g.lineJoin = 'round';
      if (f > 0) { g.strokeStyle = BLUE; g.lineWidth = Math.max(9, 40 - f * 150); for (const E of P.edges) g.stroke(E); } g.strokeStyle = INK; g.lineWidth = 9; P.edges.forEach((E, i) => { if (t > i * EVERY) g.stroke(E); }); g.save(); g.clip(P.path); g.drawImage(c, 0, 0, W, H); g.strokeStyle = LIGHT; g.lineWidth = 4; P.edges.forEach((E, i) => { if (t > i * EVERY) g.stroke(E); }); g.restore(); g.restore();
    }
    if (f <= 0) return; g.fillStyle = BLUE; g.beginPath();
    for (const s of C.strings) {
      turned(s.a, pose(C, s.a, t, f, PA), s.x, s.y, TA); turned(s.b, pose(C, s.b, t, f, PB), s.x, s.y, TB); const dx = TB.X - TA.X, dy = TB.Y - TA.Y, l = Math.hypot(dx, dy) || 1, k = l / s.max, nx = -dy / l, ny = dx / l;
      if (k < 1) { const w = s.w * (1.5 - 0.6 * k), m = s.w * 0.45 * Math.pow(1 - k, 1.3) + 1, mx = (TA.X + TB.X) / 2, my = (TA.Y + TB.Y) / 2 + l * 0.12; g.moveTo(TA.X + nx * w, TA.Y + ny * w); g.quadraticCurveTo(mx + nx * m, my + ny * m, TB.X + nx * w, TB.Y + ny * w); g.lineTo(TB.X - nx * w, TB.Y - ny * w); g.quadraticCurveTo(mx - nx * m, my - ny * m, TA.X - nx * w, TA.Y - ny * w); g.closePath(); }
      else if (k < 2.2) for (const [p, o] of [[TA, 1], [TB, -1]]) { const r = s.max * 0.4 * (1 - (k - 1) / 1.2), w = s.w * 0.6; g.moveTo(p.X + nx * w, p.Y + ny * w); g.quadraticCurveTo(p.X + dx / l * r * o * 0.3, p.Y + dy / l * r * o * 0.3, p.X + dx / l * r * o, p.Y + dy / l * r * o); g.quadraticCurveTo(p.X + dx / l * r * o * 0.3, p.Y + dy / l * r * o * 0.3, p.X - nx * w, p.Y - ny * w); g.closePath(); }
    }
    g.fill();
  }

  // ================================================================ EYES
  /* A strip torn across the glass, and in it nothing but their eyes. It is cut out of the same picture and blown up before the colours are pulled apart, so it is as sharp as if somebody had drawn it that big */
  const eye = { w: 0, h: 0 };
  function torn(g, w, h, o, seed) { const m = 24; for (let i = 0; i <= m; i++) { const u = i / m; g[i ? 'lineTo' : 'moveTo'](u * w, 35 - o + noise1(u * 9, seed) * 9 + noise1(u * 37, seed + 3) * 3.5); } for (let i = m; i >= 0; i--) { const u = i / m; g.lineTo(u * w, h + 35 + o + noise1(u * 8, seed + 9) * 9 + noise1(u * 41, seed + 5) * 3.5); } g.closePath(); }
  function closeUp(cv, list) {
    const { W, H, dpr } = V(), e = list.slice().sort((a, b) => a.x - b.x), a = e[0], b = e[e.length - 1], far = Math.hypot(b.x - a.x, b.y - a.y), two = far > 8, r = Math.max(a.r || 0, b.r || 0, far * 0.16, 9), k = clamp(W / (two ? far + r * 4.2 : r * 7), 1.4, 4.2), h = Math.round(clamp(r * k * 2.9, 120, Math.min(196, H * 0.24))), w = W + 90, g = sheet('eyes', w * dpr, (h + 70) * dpr);
    eye.w = w; eye.h = h + 70; css(g, w); g.clearRect(0, 0, w, h + 70); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h + 70); g.translate(w / 2, h / 2 + 35); g.rotate(-Math.atan2(b.y - a.y, b.x - a.x) * 0.8); g.scale(k, k); g.translate(-(a.x + b.x) / 2, -(a.y + b.y) / 2 + r * 0.3); g.drawImage(cv, 0, 0, W, H);
    todo.push(...drain(g, gap), () => { wash(g, 'multiply', PAPER); css(g, w); g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#000'; g.beginPath(); torn(g, w, h, 0, 3); g.fill(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = LIGHT; g.beginPath(); torn(g, w, h, 6, 4); g.fill(); g.fillStyle = INK; g.beginPath(); torn(g, w, h, 12, 3); g.fill(); g.globalCompositeOperation = 'source-over'; });
  }
  function eyes(g, t, y, tilt) {
    const c = has('eyes'); if (!c) return; const { W } = V(), u = quiet() ? 1 : clamp(t / 0.085), k = quiet() ? 1 : 1 + 0.02 * Math.min(1.6, t), s = Math.max(0.03, outBack(u)), x = quiet() ? 0 : (1 - outCubic(clamp(t / 0.13))) * 46;
    g.save(); g.translate(W / 2 + x, y); g.rotate(tilt); g.scale(k, k * s); g.drawImage(c, -eye.w / 2, -eye.h / 2, eye.w, eye.h); g.restore();
  }

  // ================================================================ the number
  /* It stands on the page in your own hand. Whatever comes next strikes it out and writes a bigger one, and what has been struck out stays: that is the chain, for whoever wants to count */
  const N = { now: null, slips: [] }, fmt = (n) => BT.util.fmt(Math.round(n));
  const paper = () => { const v = V(), b = BT.Board, w = b && b.state && b.where && b.where(); return w || { x: v.cx, y: v.pageY, top: v.pageY - 200 * v.p, bottom: v.pageY + 200 * v.p, w: 400 * v.p, h: 400 * v.p }; };
  function write(n, k = 1, o = {}) { const { W } = V(), str = fmt(n), p = paper(); N.now = { str, t: 0, hit: -1, x: W / 2, y: p.y + p.h * 0.15, size: Math.min(o.size || 88 + 6 * k, W * (o.full ? 0.93 : 0.74) / wide(str, 1)), tilt: k % 2 ? -0.05 : 0.035, k, big: 1 }; if (o.at) Object.assign(N.now, o.at); }
  function strikeOut() { const c = N.now; if (!c || c.hit >= 0) return; const w = wide(c.str, c.size), R = rnd(c.k * 7 + 3); c.hit = 0; c.q = way([{ x: -w * 0.56, y: c.size * R.range(0.1, 0.18) }, { x: 0, y: R.range(-4, 4) }, { x: w * 0.58, y: -c.size * R.range(0.14, 0.24) }], 2.4, 7); c.w = c.size * 0.2; ahead.unshift(() => { if (N.now === c) bakeSlip(c); }); }
  const strokeOver = (g, c, u) => { const q = c.q; if (u > 0) Stroke.paint(g, q, { w: c.w, seed: 5 + c.k * 3, to: q[q.length - 1].s * u, edge: c.size * 0.035, wet: 0, tail: c.w, tip: c.w * 1.4 }); };
  /* The struck number becomes a slip: one small picture, however long the list gets. The list stands on the page; when the number is the picture it stands in the margin */
  function bakeSlip(c) {
    if (c.cv) return; const { dpr } = V(), k = 42 / c.size, w = wide(c.str, 42) + 26, h = 62, cv = canvas(w * dpr, h * dpr), g = cv.getContext('2d'); g.scale(dpr, dpr); g.translate(w / 2, h / 2); g.scale(k, k); line(g, c.str, 0, 0, c.size); strokeOver(g, c, 1); Object.assign(c, { cv, sw: w, sh: h, sk: Math.min(2.6, 1 / k) });
  }
  function slip() { const c = N.now; if (!c) return; strikeOut(); bakeSlip(c); N.slips.push({ cv: c.cv, w: c.sw, h: c.sh, t: 0, x0: c.x, y0: c.y, k0: c.sk, tilt: c.tilt }); N.now = null; }
  const forget = () => { N.slips.forEach((s) => drop(s.cv)); N.slips.length = 0; }, slipOf = (n, k) => { const keep = N.now; write(n, k, { size: 100 }); N.now.size = 100; strikeOut(); slip(); N.now = keep; };
  function numbers(g, dt, margin) {
    const p = paper(), n = N.slips.length, top = margin ? V().top + 24 : p.top + 16, row = margin ? Math.min(38, (V().H - top - 40) / Math.max(1, n)) : Math.min(44, p.h * 0.115), K = margin ? 0.8 : 1;
    N.slips.forEach((s, i) => { s.t += dt; const u = quiet() ? 1 : outCubic(clamp(s.t / 0.13)), k1 = margin ? Math.min(K, 84 / s.w) : K, x1 = margin ? 4 + s.w * k1 / 2 : 14 + s.w / 2 + (i % 2) * 5, y1 = top + i * row; if (s.x === undefined) { s.x = x1; s.y = y1; s.k = k1; } const m = quiet() ? 1 : 1 - Math.exp(-dt * 26); s.x += (x1 - s.x) * m; s.y += (y1 - s.y) * m; s.k += (k1 - s.k) * m; const z = lerp(s.k0, s.k, u); g.save(); g.translate(lerp(s.x0, s.x, u), lerp(s.y0, s.y, u)); g.rotate(s.tilt); g.scale(z, z); g.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h); g.restore(); });
    const c = N.now; if (!c) return; const t = c.t; c.t += dt; if (c.hit >= 0) c.hit += dt; g.save(); g.translate(c.x, c.y); g.rotate(c.tilt); if (c.off !== undefined) { c.off += dt; const u = clamp(c.off / 0.16), z = 1 - 0.8 * u * u, q = c.to; g.translate((q.x - c.x) * u * u, (q.y - c.y) * u * u); g.scale(z, z); if (u >= 1) { N.now = null; g.restore(); if (c.paid) c.paid(); return; } }
    if (!quiet() && t < 0.2) g.translate(noise1(t * 60, 2) * 7 * (1 - t / 0.2), 0); line(g, c.str, 0, 0, c.size, quiet() ? null : (i) => { const u = clamp((t - i * 0.016) / 0.085); return u <= 0 ? 0 : u < 0.55 ? lerp(1.75, 0.9, u / 0.55) : lerp(0.9, 1, (u - 0.55) / 0.45); }); if (c.hit >= 0) strokeOver(g, c, quiet() ? 1 : clamp(c.hit / 0.06)); g.restore();
  }

  // ================================================================ SUM
  /* From the fifth link on the number is the picture: its digits one above the other, as big as the phone. The old ones go flat into the colour behind them, struck out, and are written over */
  function tall(n) { let s = n < 1e5 ? String(Math.round(n)) : fmt(n); if (s.length > 5) s = s.replace(/[,.].*?(?=[A-Z]|$)/, ''); return s.replace(/,/g, '').match(/.\.?/g) || ['0']; }
  function stack(n, k, secs = 1) {
    const { W, H, safe } = V(), rows = tall(n), m = rows.length, top = (safe ? safe.top : 0) + 5, h = (H - top + 4) / m, f = Math.min(h * 1.17, 460), left = N.slips.length ? 72 : 0, room = W - left, list = rows.map((ch, i) => { const w = wide(ch, f); return { ch, x: left + room / 2 + noise1(i * 3 + k, 5) * 7, y: top + h * (i + 0.5) + f * 0.03, f, sx: clamp(room * 0.95 / w, 0.7, 1.75) }; });
    return { list, tilt: (k % 2 ? -1 : 1) * 0.022, k, t: 0, hit: -1, each: Math.min(0.024, secs * 0.42 / m) };
  }
  const digit = (g, d, kind, p = 1) => { for (const ch of d.ch) { const s = letter(ch, 300, kind); face(g, s, 300, d.x, d.y, d.f * p, d.sx); } };
  function sum(g, Q, t) {
    const { W, H } = V(); g.save(); g.translate(W / 2, H / 2); g.rotate(Q.tilt); if (!quiet() && t < 0.22) { const e = 1 - t / 0.22; g.translate(noise1(t * 50, 4) * 11 * e, noise1(t * 50, 9) * 11 * e); } g.translate(-W / 2, -H / 2);
    const pop = (i) => { if (quiet()) return 1; if (Q.again) return 1 + 0.2 * Math.exp(-t * 17) * (1 + 0.35 * noise1(i * 3.3, 2)); const u = clamp((t - i * Q.each) / 0.07); return u <= 0 ? 0 : u < 0.6 ? lerp(1.55, 0.93, u / 0.6) : lerp(0.93, 1, (u - 0.6) / 0.4); };
    for (const kind of Q.best ? ['b'] : ['b', 'f']) Q.list.forEach((d, i) => { const p = pop(i); if (p > 0) digit(g, d, kind, p); }); if (Q.hit >= 0) Stroke.paint(g, Q.q, { w: Q.w, seed: 3 + Q.k * 5, to: Q.q[Q.q.length - 1].s * (quiet() ? 1 : clamp(Q.hit / 0.07)), edge: 5, wet: 0.6 }); g.restore();
  }
  /* the wall behind it: old digits as holes in the black, so whatever colour comes next goes into them */
  function wall(Q) {
    const { W, H } = V(), g = css(has('tone').getContext('2d')); g.translate(W / 2, H / 2); g.rotate(Q.tilt); g.translate(-W / 2, -H / 2); Q.list.forEach((d) => digit(g, d, 'b')); if (Q.q) Stroke.paint(g, Q.q, { w: Q.w, seed: 3 + Q.k * 5, col: '#000', dark: '#000', light: '#fff', edge: 5, wet: 0 });
  }
  function strikeDown(Q) { const { W, H } = V(), R = rnd(Q.k * 11 + 1); Q.hit = 0; Q.w = 58; Q.q = way([{ x: W * R.range(0.52, 0.64), y: -30 }, { x: W * R.range(0.4, 0.5), y: H * 0.36 }, { x: W * R.range(0.5, 0.6), y: H * 0.7 }, { x: W * R.range(0.4, 0.5), y: H + 40 }], 3, 11); }

  // ================================================================ NEGATIVE
  /* The world turns over: the paper is black and every mark on it is bone. The one thing in it that has a colour is the square that may still come up. It swells, it trembles. Nobody knows */
  function swell(g, q, t, back) {
    const u = clamp(t / 0.5), e = back > 0 ? 1 - inCubic(clamp(back / 0.12)) : 0.3 + 0.7 * (1 - Math.pow(1 - u, 2)) + (quiet() ? 0 : 0.07 * Math.sin(t * 46) * u), r = (q.size || 80) * 0.6 * e; if (r < 1) return;
    const n = 18, at = (k, z) => { const a = k / n * TAU, w = r * (0.93 + 0.1 * noise1(k % n * 1.7, 6) + (quiet() ? 0 : 0.075 * Math.sin(a * 3 + t * 13) + 0.05 * Math.sin(a * 5 - t * 21) * u)) + z; return [q.x + Math.cos(a) * w, q.y + Math.sin(a) * w]; };
    for (const [c, z] of [[LIGHT, 5], [BLUE, 0]]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k <= n; k++) { const [x0, y0] = at(k, z), [x1, y1] = at(k + 1, z); if (!k) g.moveTo((x0 + x1) / 2, (y0 + y1) / 2); else g.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); } g.closePath(); g.fill(); }
    if (!back) { g.fillStyle = BLUE_L; g.beginPath(); g.ellipse(q.x - r * 0.3, q.y - r * 0.34, r * 0.24, r * 0.11, -0.6, 0, TAU); g.fill(); }
  }

  // ---------------------------------------------------------------- the X's of the next link, and the pull through them
  const XS = shelf(4e5);
  function cross(size) { const z = Math.max(24, Math.round(size / 6) * 6), d = Math.min(2, V().dpr), k = 'x' + z; let s = XS.get(k); if (s && s.d >= d) return s; const cv = canvas(z * 1.3 * d, z * 1.3 * d), g = cv.getContext('2d'); g.scale(d, d); g.translate(z * 0.65, z * 0.65); for (const [a, b, c, e, n] of [[-0.35, -0.39, 0.38, 0.35, 3], [0.36, -0.36, -0.37, 0.4, 8]]) Stroke.paint(g, way([{ x: a * z, y: b * z }, { x: (a + c) / 2 * z + z * 0.03, y: (b + e) / 2 * z }, { x: c * z, y: e * z }], 1.1), { w: z * 0.2, seed: n, edge: z * 0.045, flecks: 0.4 }); return XS.put(k, { cv, z: z * 1.3, d }); }
  const stampX = (g, p, k = 1) => { const s = cross(p.size), z = s.z * k; g.drawImage(s.cv, p.x - z / 2, p.y - z / 2, z, z); };
  /* the way back from a long one: three pulls of a broad brush across the glass, and behind them the room is as it was */
  function swipes(back) {
    if (quiet() || !base) { base = null; if (back) back(); return; } const { W, H } = V(); lay(5, 0.2, (g, t, u) => { if (!base) return; eat(base.id, 0, '', (q) => { for (let i = 0; i < 3; i++) { const e = clamp((u * 1.35 - i * 0.16) / 1), x1 = e * e * (3 - 2 * e) * (W + 260) - 130, dir = i % 2 ? -1 : 1, y0 = H * (i / 3) - 34, h = H / 3 + 68, m = 15, X = (x) => (dir > 0 ? x : W - x); if (e <= 0) continue; q.moveTo(X(-150), y0 - 20); for (let k = 0; k <= m; k++) { const y = y0 + h * k / m - 20, c = Math.sin(k / m * Math.PI) * 60, j = noise1(k * 1.3, i * 7 + 2) * 46 + (k % 2 ? 20 : -8); q.lineTo(X(x1 + c + j), y + (x1 / W) * -34); q.lineTo(X(x1 + c + j * 0.4 - 16), y + h / m * 0.6 + (x1 / W) * -34); } q.lineTo(X(-150), y0 + h); q.closePath(); } }); }, { first: true, end() { base = null; if (back) back(); } });
  }

  // ================================================================ the show
  /* What is played is a list of scenes, one after the other, each a generator: `yield 0.2` waits so many seconds, `yield 0` a frame, `yield f` until f() is true.
     A tap (hurry) makes every wait nothing, except the ones that say {solid}: the sum stands as long as it stands */
  let S = null; const SOUND = (id, o) => { if (S && S.o.sound) try { S.o.sound(id, o); } catch (e) { console.error('BT.Epic sound ' + id, e); } };
  function begun(o) {
    clear(); return (S = { o, dyes: dyes(o.palette), total: o.total || 0, links: 1, list: [], oks: [], cur: null, wait: 0, solid: false, clock: 0, last: 0,      // last: when it landed
      hurry: false, done: false, tint: -1, tinted: -9, turned: -9, hungry: null, bare: false, shatter: null, pieces: null, cut: null, sum: null, neg: null, fall: null, stains: [] });
  }
  /* the number has gone where it hurts. Once, and also when somebody puts an end to the show */
  function pay(q = S) { if (!q || !q.owing) return; q.owing = false; if (q.o.paid) q.o.paid(); }
  const scene = (f) => new Promise((ok) => { S.oks.push(ok); S.list.push(f(ok)); step(0); });
  const since = () => S.clock - S.last, till = (s) => Math.max(0, s - since()), landed = () => { S.last = S.clock; }, pace = (k) => Math.max(0.12, 0.6 * Math.pow(0.82, k - 2)) / (S.o.speed || 1);
  /* The living picture, as it is in this very frame. Epic.hungry says a frame ahead that it is wanted, so nobody has to paint a room that is covered up */
  function* take(o = {}) { let got = false; S.hungry = (cv) => { freeze(cv, Object.assign({ palette: S.o.palette, id: S.o.id, boss: S.o.boss, ink: S.o.ink }, o)); got = true; }; yield () => got; }
  /* so many seconds more, and then it will be seen again */
  function* bare(secs = 0) { if (secs > 0.02) yield secs - 0.02; S.bare = true; yield 0; }
  const wipe = () => { base = wave = null; L = []; N.now = null; forget(); S.sum = S.neg = S.cut = null; }, over = () => { S.done = true; };
  const ask = (f) => (typeof f === 'function' ? f() : f), eyesNow = () => { const l = ask(S.o.eyes); return l && l.length ? l : null; }, faceNow = () => ask(S.o.face) || (BT.Fx && BT.Fx.face) || Object.assign(Stage.sceneToScreen(0, -190), { w: 88 * V().s, h: 96 * V().s });
  const other = () => (base && base.id === 'a' ? 'b' : 'a'), shot = (k) => (k === 3 ? { k: 1.2, a: -0.05, x: V().W * 0.5, y: V().H * 0.44 } : null);      // the third time somebody takes a step closer
  /* what they have on them by now: every link leaves one more, round the face and never across it */
  const ROUND = [[1.45, 0.75], [-1.5, -0.5], [1.25, -1.05], [-1.35, 1.0], [0.35, -1.6], [-2.0, 0.35], [2.0, -0.15]];
  function stain(k) { const f = faceNow(), [x, y] = ROUND[(k - 2) % ROUND.length]; S.stains.push({ x: f.x + x * f.w, y: clamp(f.y + y * f.h, V().top + 50, V().desk - 20), r: (22 + 7 * Math.min(4, k)) * V().s / 0.82, seed: k * 3 + 1 }); }
  const stains = (g, cam) => S.stains.forEach((s) => { const p = seen(cam, s); splat(g, p.x, p.y, p.r, BLUE, s.seed); });

  /* The blow itself. One line: nothing. Two: hush. Three and four: hush, and then it comes apart */
  function* opening(o, go) {
    const n = o.lines || 1, lands = () => { landed(); if (S.total && o.number !== false) { S.owing = true; write(S.total, 1); } go(); }; if (n < 2) { lands(); return; }
    SOUND('hush', { lines: n }); if (o.number !== false) spell(fmt(S.total), 110); yield* take({ ink: null });
    const g = dye('a', PAPER, { ink: false }); if (o.stroke) o.stroke(g); else if (o.pulls) Stroke.paint(g, way(o.pulls), { w: o.width || 40, seed: o.seed || 3, wet: 1 }); show('a');
    if (n > 2) {
      const segs = (o.pulls || []).slice(1).map((p, i) => [o.pulls[i].x, o.pulls[i].y, p.x, p.y]).concat(o.cuts || []).slice(0, 4); if (!segs.length) { const p = paper(); segs.push([p.x - p.w / 2, p.y, p.x + p.w / 2, p.y - 20]); }
      S.shatter = () => { if (S.pieces) return; S.pieces = prepareCut(segs); dye('b', PAPER, { ink: false }); }; ahead.unshift(() => { if (S && S.shatter) S.shatter(); });
    }
    /* the click is on the beat. A silence that is shorter than a tenth of a second is not one */
    let w = o.beat ? o.beat() : 0.2; if (w < 0.1) w += o.half || 0.16; yield* bare(Math.min(0.3, w)); SOUND('cap', { lines: n });
    if (n < 3) { lands(); if (!o.pulls || S.hurry) base = null; else { burst(o.pulls); o.pulls.forEach((p) => spray(p.x, p.y, 9, 640, { r: 7 })); } return; }
    S.shatter(); S.cut = { C: S.pieces, t: 0, f: 0 }; base = null; if (n > 3) SOUND('crown');
    for (const [i, c] of S.pieces.cuts.entries()) { SOUND('tear', { i, of: S.pieces.cuts.length }); spray(c.x + c.dx * c.len, c.y + c.dy * c.len, 9, 900, { dir: Math.atan2(c.dy, c.dx), wide: 0.9, r: 7 }); yield quiet() ? 0.001 : EVERY; }
    yield quiet() ? 0.22 : 0.11; lands(); SOUND('land', { lines: n }); if (quiet()) { S.cut = null; return; }
    S.cut.f = 0.0001; S.pieces.cuts.forEach((c) => spray(c.x + c.dx * c.len / 2, c.y + c.dy * c.len / 2, 16, 760, { w: Math.abs(c.dx) * c.len, h: Math.abs(c.dy) * c.len, r: 9, life: 0.5 }));
  }

  /* It came back up and strikes again */
  function* another(e, go) {
    const k = ++S.links, all = pace(k), up = Math.min(0.25, all * 0.46), big = k > 4, old = S.total, rows = (e.lines && e.lines.length ? e.lines : e.cells && e.cells.length ? [e.cells] : []).slice(0, 4), cells = [...new Set(rows.flat())].slice(0, 9), cam = shot(k);
    S.total = e.total === undefined ? S.total + (e.damage || 0) : e.total; if (S.hurry) { landed(); go(); return; }
    if (big) for (const q of tall(S.total)) spell(q, 300); else { spell(fmt(S.total), 110); cells.forEach((c) => { ahead.push(() => { cross(c.size); }); }); if (k === 4) spell('0123456789', 300); }
    if (e.open) yield* doubt(e); const dark = !!S.neg || (base && base.neg);
    /* What they look like now: the picture is taken when the last one has had time to show on their face. After a doubt there is no time for that */
    if (!held() || (all > 0.26 && !dark)) { yield till(Math.min(0.2, all * 0.36)); yield* take({ eyes: k === 4 ? eyesNow() : null, cam }); }
    /* they come up out of the paper, one after the other: so you see which */
    yield till(all - up); for (let i = 0; i < cells.length && !S.hurry; i++) {
      SOUND('rise', { i, of: cells.length, link: k }); if (!big && !held()) { const c = cells[i]; lay(3, 1.2, (g, t) => { if (t < 0.035) splat(g, c.x, c.y, c.size * 0.44 * (0.6 + t * 18), BLUE, i + k, null); stampX(g, c, lerp(1.6, 1.05, clamp(t / 0.055))); }, { under: true }); } else if (!big) { const c = seen(base.cam, cells[i]), me = base; lay(8, 0.055, (g, t, u) => { if (u < 0.6) splat(g, c.x, c.y, c.size * 0.44 * (0.6 + u), BLUE, i + k, null); stampX(g, c, lerp(1.6, 1.05, u)); }, { end() { if (base === me && has(me.id)) stampX(css(has(me.id).getContext('2d')), c, 1.05); } }); }
      yield up * 0.6 / cells.length;
    }
    /* one pull through every line of them, and through the number */
    yield till(all - 0.05); if (!big) rows.forEach((l, i) => {
      if (l.length < 2) return; const live = !held(), at = live ? null : base.cam, a = seen(at, l[0]), b = seen(at, l[l.length - 1]), d = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = (b.x - a.x) / d * a.size * 0.75, y = (b.y - a.y) / d * a.size * 0.75, q = way([{ x: a.x - x, y: a.y - y }, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, { x: b.x + x, y: b.y + y }], 2.6, 7 + rows.length * 2.5);
      lay(live ? 4 : 9, live ? 0.3 : 0.075 + i * 0.014, (g, t) => { const u = quiet() ? 1 : clamp((t - i * 0.014 + 0.017) / 0.05); if (u > 0) Stroke.paint(g, q, { w: a.size * 0.42, seed: k * 3 + i, wet: 1, to: q[q.length - 1].s * u }); }, { under: live });
    });
    if (S.sum) strikeDown(S.sum); else { if (!N.now && old) { write(old, 1); N.now.t = 1; } strikeOut(); } yield till(all); landed(); if (S.hurry) { go(); return; }

    SOUND('link', { link: k, damage: e.damage, total: S.total }); if (S.o.deepest !== undefined && k >= Math.max(2, S.o.deepest) && BT.Depth && BT.Depth.warm) BT.Depth.warm(FLOOR(k + 1)); stain(k);
    if (S.sum) { wall(S.sum); S.sum = null; slipOf(old, k); } else slip();
    /* no new colour within a quarter of a second of the last one, however fast they come */
    const same = S.clock - S.tinted < 0.25 && S.tint >= 0, i = same ? S.tint : k < 5 ? k - 2 : 1 + (k + 1) % 2, id = other(), g = dye(id, (!same && e.colour) || S.dyes[i]), hit = seen(cam, e.at || paper()); if (!same) { S.tint = i; S.tinted = S.clock; } if (!big) stains(g, cam);
    if (all > 0.17 && !same) washOver(id, hit.x, hit.y, { dur: Math.min(0.16, all * 0.42), seed: k, cam }); else show(id, cam); punch(1);
    if (big) { S.sum = stack(S.total, k, pace(k + 1)); lift((l) => l.eyes); } else { write(S.total, k); spray(hit.x, hit.y, 14, 820, { r: 8 }); } go();
    if (k === 4 && eyesNow()) { SOUND('eyes'); lay(20, Infinity, (g, t) => eyes(g, t, V().H * 0.3, -0.075), { eyes: true }); }
  }

  /* The next one could be the end of them, and one square will decide it. At most once in a second, and not at all when it could not be read */
  function* doubt(e) {
    if (S.hurry || S.clock - S.turned < 1) return; const next = pace(S.links + (e.missed ? 1 : 0)), q = e.square || e.at || paper();
    yield till(Math.min(0.25, next * 0.5)); yield* take({ hand: S.o.hand }); if (S.hurry) return; if (!held()) { dye('a', PAPER); show('a'); }
    const was = base.id, cam = base.cam, id = other(); S.turned = S.clock; dye(id, '#efe3cb', { neg: true, ink: false }); show(id); base.neg = true; S.neg = { q: Object.assign({ size: 84 }, q), t: 0, back: 0 };
    SOUND('roll', { secs: 0.5 }); yield 0.5; SOUND('stop'); if (!e.missed) { S.neg = null; S.last = S.clock - next + Math.min(0.25, next * 0.46); return; }
    S.neg.back = 0.0001; SOUND('sink'); yield 0.22; S.neg = null; show(was, cam); landed();
  }

  function* closing(q, go) {
    const k = S.links, best = !!q.best; if (q.total !== undefined) S.total = q.total;
    /* one blow and nothing after it: nobody waits for the number. It goes to where it hurts by itself */
    if (k < 2) { go(); if (q.last) N.now = null; else { yield till(S.o.stay || 0.5); const c = N.now; if (c) { c.off = 0; c.to = ask(S.o.goal) || { x: V().W * 0.6, y: V().top - 20 }; c.paid = pay; yield 0.16; } else pay(); } over(); return; }
    if (q.missed) yield* doubt({ square: q.missed, missed: true });
    /* beaten. There is no number left to strike out, so it is them. Not a sound, and the living picture back at once */
    if (q.last) { yield* bare(0.3); wipe(); go(); over(); return; }
    /* nothing comes up any more. That takes as long as something would have taken */
    yield till(pace(k + 1) * 0.62); if (S.clock - S.tinted < 0.25) yield 0.25 - (S.clock - S.tinted); const digits = k > 4 || (best && k > 2), fresh = S.hurry || !held() || !digits; if (fresh) yield* take();
    SOUND('sum', { total: S.total, links: k, best }); lift((l) => l.eyes);
    if (digits) { if (fresh || best) { if (S.sum && !fresh) { S.sum.q = null; wall(S.sum); } const id = other(); dye(id, best ? BLUE : S.dyes[2], { ink: false }); show(id); } S.sum = stack(S.total, k); S.sum.again = !fresh; S.sum.best = best; N.now = null; }
    else { const id = other(), p = paper(), g = dye(id, S.dyes[2]); stains(g, null); washOver(id, p.x, p.y + p.h * 0.15, { dur: 0.13, seed: k + 1, hard: S.hurry }); write(S.total, k, { size: 236, full: true }); }
    punch(1.4); yield { solid: best ? 1.5 : k > 2 ? 1 : 0.6 };
    const deep = q.record === undefined ? (S.o.deepest !== undefined && k > 2 && k > S.o.deepest ? FLOOR(k) : 0) : q.record;
    if (deep && !S.hurry && BT.Depth && BT.Depth.fall) { const p = paper(), F = (S.fall = BT.Depth.fall({ to: deep, from: { x: p.x, y: p.y }, record: !!q.ever })); SOUND('fall', { secs: F.lands, floor: deep }); yield F.lands; SOUND('thup', { floor: deep }); S.bare = true; yield () => !S.fall; wipe(); pay(); go(); over(); return; }
    /* nobody has moved. A chair creaks, and the room is wiped clean */
    SOUND('creak'); yield* bare(0.09); SOUND('back'); if (base && !quiet()) { const c = css(has(base.id).getContext('2d')); if (S.sum) sum(c, S.sum, 9); numbers(c, 0, !!S.sum); } S.sum = null; N.now = null; forget(); swipes(); pay(); go(); over();
  }

  function step(dt) {
    S.clock += dt; let guard = 0; if (typeof S.wait === 'number') S.wait -= dt;
    while (S && guard++ < 60) {
      if (typeof S.wait === 'function') { if (!S.wait()) return; S.wait = 0; } if (S.hurry && !S.solid) S.wait = Math.min(S.wait, 0); if (S.wait > 0.0005) return; if (!S.cur && !(S.cur = S.list.shift())) { S.cur = null; S.wait = 0; return; }
      const r = S.cur.next(); if (!S) return; if (r.done) { S.cur = null; S.solid = false; continue; } const w = r.value, secs = w && w.solid ? w.solid : w; S.solid = !!(w && w.solid); if (typeof w === 'function') { S.wait = w; continue; } if (!secs) { S.wait = 0.0006; return; } S.wait = Math.min(0, S.wait) + secs;
    }
  }
  /* Drawn last, over everything. g: the stage. Whatever the game has painted in this frame is what it finds */
  function draw(g, dt) { try { frame(g, dt); } catch (e) { console.error('BT.Epic', e); clear(); } }
  function frame(g, dt) {
    const taken = !!(S && S.hungry); if (taken) { const f = S.hungry; S.hungry = null; f(g.canvas); } if (S) step(dt); if (todo.length) work(); else if (ahead.length && !taken) prepare();
    if (!base && !L.length && !N.now && !N.slips.length && !(S && (S.cut || S.sum || S.fall || !S.done))) { let wet = false; for (let j = 5; j < DR.length; j += 7) if (DR[j] > 0) { wet = true; break; } if (wet) { Stage.screen(g); drawDrops(g, dt); } else if ((idle += dt) > 6 && bank.size) free(); if (S && S.done && !S.cur && !S.list.length) { const q = S; S = null; q.oks.forEach((ok) => ok('dropped')); } return; }
    idle = 0; Stage.screen(g); g.globalAlpha = 1; const row = (f) => { for (const l of L) if (f(l)) l.draw(g, l.t, clamp(l.t / l.dur)); };
    row((l) => l.first || l.under); drawBase(g, dt); if (S && S.cut) { const c = S.cut; c.t = quiet() ? 9 : c.t + dt; if (c.f > 0) c.f += dt; apart(g, c.C, c.t, c.f, 'b'); if (c.f > 0.26) S.cut = null; }
    if (S && S.neg) { const n = S.neg; n.t += dt; if (n.back) n.back += dt; swell(g, n.q, n.t, n.back); } row((l) => !l.first && !l.under && l.z < 10); if (S && S.sum) { const Q = S.sum; if (Q.hit >= 0) Q.hit += dt; sum(g, Q, Q.t); Q.t += dt; }
    if (!(S && S.neg)) numbers(g, dt, !!(S && S.sum)); row((l) => l.z >= 10); drawDrops(g, dt); if (S && S.fall && (S.hurry || S.fall.draw(g, dt) === false)) { if (S.hurry && S.fall.skip) S.fall.skip(); S.fall = null; }
    let gone = null; for (const l of L) { l.t += dt; if (l.t >= l.dur) (gone = gone || []).push(l); } if (gone) { L = L.filter((l) => !gone.includes(l)); gone.forEach((l) => l.end && l.end()); }
  }
  function clear() { const q = S; S = null; base = wave = null; L = []; N.now = null; forget(); DR.fill(0); todo.length = ahead.length = 0; if (q) { if (q.fall && q.fall.skip) q.fall.skip(); pay(q); q.oks.forEach((ok) => ok('dropped')); } }

  /* What the rules tell (strike, pull, lift, score, stain, mark), in the words of this file: {lines, pulls, cuts, total, sum, number, last, links: a Map from every score event to what link() wants, missed: a square
     that almost came up and would have been the end}. Squares are asked of the page as it lies there, so ask before anything is played */
  /* The world turns over when one more blow like the last would just about finish them. Not when it would do so three times over: then nobody holds his breath. Between these two it is the end about
     as often as not (30 days of the careful bot: 10 times it was, 9 times it was not), and it happens once in a day or two */
  const tight = (left, blow) => left > 0 && left >= blow * 0.8 && left <= blow * 1.25;
  function read(events) {
    const B = BT.Board, st = B.state, key = (c) => c.r * 16 + c.c, spots = new Map(), at = (c) => { let s = spots.get(key(c)); if (!s) { const q = B.cell(c.r, c.c), p = Stage.pageToScreen(q.x, q.y); spots.set(key(c), (s = { x: p.x, y: p.y, size: q.size * V().p, r: c.r, c: c.c })); } return s; }, end1 = events.findIndex((e) => e.t === 'turn' || e.t === 'win'), list = end1 < 0 ? events : events.slice(0, end1);
    const grow = (a, b, k) => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: b.x + (b.x - a.x) / d * b.size * k, y: b.y + (b.y - a.y) / d * b.size * k }; }, far = (l) => { const a = at(l[0]), b = at(l[l.length - 1]), p = grow(b, a, 0.62), q = grow(a, b, 0.62); return [p.x, p.y, q.x, q.y]; };
    const lift = list.find((e) => e.t === 'lift') || list.find((e) => e.t === 'strike') || { lines: [] }, drawn = list.filter((e) => e.t === 'pull'), pulls = []; drawn.forEach((e, i) => { const c = e.way < 0 ? e.cells.slice().reverse() : e.cells, a = at(c[0]), b = at(e.to || c[c.length - 1]); if (!i) pulls.push(grow(b, a, 0.62)); pulls.push(i === drawn.length - 1 ? grow(a, b, 0.62) : b); });
    const same = (l, e) => l.dir === e.dir && l.cells.filter((c) => e.cells.some((q) => key(q) === key(c))).length > 1, cuts = lift.lines.filter((l) => l.dir !== 'blob' && !drawn.some((e) => same(l, e))).map((l) => far(l.cells));
    /* the page as it changes: which squares have an X, and how much ink is in them */
    const X = new Set(), ink = new Map(), fresh = new Set(), links = new Map(); if (st) { st.on.forEach((m) => { if (m.who === 'X') X.add(key(m)); }); for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) ink.set(r * 16 + c, st.stain[(r + 1) * 20 + c + 1] || 0); } let total = 0, n = 0, left = Infinity, most = 0, o = null;
    for (const e of list) {
      if (e.t === 'mark') { const k = key(e); if (e.who === 'X') { X.add(k); if (e.src === 'bleed') fresh.add(k); } else X.delete(k); } else if (e.t === 'clear') e.cells.forEach((c) => X.delete(key(c))); else if (e.t === 'stain') e.cells.forEach((c) => ink.set(key(c), c.stain));
      else if (e.t === 'score' && !e.wasted) { total += e.damage; if (!e.lines.length) { left = e.hp; continue; } n++; const rows = e.lines.map((l) => l.cells.map(at)), all = rows.flat(), m = all[all.length >> 1] || { x: V().cx, y: V().pageY }, up = [...new Set(all.filter((c) => fresh.has(key(c))).map(key))]; o = { damage: e.damage, total, lines: rows, at: { x: m.x, y: m.y } };
        if (n > 1 && e.hp <= 0 && tight(left, most) && up.length) { o.open = true; o.square = all.find((c) => key(c) === up[up.length - 1]); } left = e.hp; most = e.damage; links.set(e, o); fresh.clear(); }
    }
    /* nothing more came, and one more like the last would have been enough. Which square was it? One that wanted a single drop: best of all one with a line waiting for it */
    let missed = null, line = false; if (n > 1 && tight(left, most) && st) for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) if (!line && !X.has(r * 16 + c) && (ink.get(r * 16 + c) || 0) % 3 === 2) { missed = missed || at({ r, c }); for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) for (const s of [-2, -1, 0]) if ([0, 1, 2].every((i) => i + s === 0 || X.has((r + a * (i + s)) * 16 + c + b * (i + s)))) { missed = at({ r, c }); line = true; } }
    return { lines: lift.lines.length || 1, pulls: pulls.length > 1 ? pulls : null, cuts, total: links.size ? [...links.values()][0].total : 0, sum: total, links, last: events.some((e) => e.t === 'win'), number: links.size > 1 || !events.some((e) => e.t === 'win'), missed };
  }

  const begin = (o) => { begun(o); return scene((ok) => opening(o, ok)); }, link = (e) => { if (!S) begun({}); return scene((ok) => another(e, ok)); }, end = (o = {}) => { if (!S) return Promise.resolve(); return scene((ok) => closing(o, ok)); };
  /* Something big is loaded, or a thumb has come down on it: the sheets are laid out and the number is spelled, a little in every frame. Ask again as long as it may happen; they are put away after a few seconds */
  function warm(o = {}) { idle = 0; for (const id of ['tone', 'a', 'b']) if (!has(id)) ahead.push(() => { full(id); }); if (o.total) spell(fmt(o.total), 110); if (o.size) ahead.push(() => { cross(o.size); }); }
  /* all of it at once, for whoever knows how it goes: {pulls, lines, links: [{damage, total, at, cells, colour}], open: before which link nobody knew, last, record, best} */
  async function play(p) { const l = p.links || []; await begin(Object.assign({ total: l[0] && (l[0].total || l[0].damage) }, p)); if (p.onland) p.onland(1); for (let i = 1; i < l.length; i++) { await link(Object.assign({ open: p.open === i + 1 }, l[i])); if (p.onland) p.onland(i + 1); } return end({ last: p.last, record: p.record, best: p.best, missed: p.open > l.length ? p.square || { x: paper().x, y: paper().y } : null }); }

  const Epic = (BT.Epic = { warm, freeze, free, dye, dyes, gapOf, work, line, wide, splat, crown, way, sheets: bank, read, begin, link, end, play, clear, draw, hurry() { if (S) S.hurry = true; },
    get busy() { return !!S && !S.done; }, get covers() { return held() || !!(S && S.cut && !(S.cut.f > 0)); }, get hungry() { return !!(S && (S.hungry || S.bare)); }, get held() { let n = LET.held + XS.held; bank.forEach((c) => { n += c.width * c.height; }); return n * 4; } });
})(window.BT = window.BT || {});
