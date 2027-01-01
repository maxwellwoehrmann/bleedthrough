/* TIC TAC GO: BT.Icons, the picture of every thing, painted once and kept as a sprite that is exactly as fine as the glass needs it.

   WHO DRAWS THEM   BT.Things[id] = (g, C, t) => {...} in src/gfx/things-0.js .. things-8.js: 0,0 the middle, everything between -46 and 46. The knives for it (BT.Cut) and the nine that show how
                    lie in things-0.js. Look at them all in tools/things.html, or shoot them with tools/things.mjs. Never put another object in the place of BT.Things: write into it.
                    What nobody has drawn there yet comes out of the old drawers (BT.IconArt, icons-a.js .. icons-g.js). BT.IconArt[id] finds the new ones as well, for everybody who asks it.
   WHO WANTS ONE
     Icons.draw(g, id, x, y, size, o)    x, y its middle, size how big a thing is that goes from edge to edge, in the units of g. Give it the real size: it reads the scale of g by itself
     Icons.img(id, size, o)              an element that takes up exactly size x size.   Icons.url(id, size, o)   the same as a data URL, 1.5 times as big all round, as draw has it
     Icons.has(id)                       is there a picture?                           Icons.ids()              all there are
     Icons.order(id, px, o)              a list of jobs that paint one ahead of time, px device pixels wide.   Icons.ready(id, px, o)   is it there?   Icons.warm([ids], px, o)   paint them now
     Icons.sheet({ ids, size, bg, cols, label })   a canvas with many of them
       o.asleep    it does nothing just now: dark and quiet, and still to be recognized on #14100f. (o.spent: the same)
       o.bone      a pen drawing scratched out of the black: whatever is light is bone, whatever has a color of its own is hatched, the darker the closer. For the things in a fight while they rest (src/ui/hud.js)
       o.solid     '#14100f': nothing but its silhouette, contour and all, in that color
       o.palette   { ink, deep, hot, accent, pale }: every color becomes the one of these five that is as light as it is. If the lightest of them is a dark one, that is asleep as well. 'color', or nothing: as it was drawn
       o.most      never more device pixels than this, for things a camera flies into
       o.grown     1.02: g is stretched so much just now, because the thing breathes. It keeps the picture it has when it stands still

   THE SMALL GLYPHS (artist 7, src/gfx/things-7.js). Everything else that the old drawers have and the rules do not know (grade_, pack_, bonus_, move_, node_, star, lock, gear, bell, door ...) nobody asks for any more: do not draw it.
     style_hold style_long style_cross style_soak style_stamp style_lit style_thief style_quick style_sweet style_sore
                    the ten ways to play (R.STYLES, one sentence each in src/rules/styles.js). 18 to 32 px, on paper, on night, in a yellow and in a cream circle, and in two shades of one color beside their name (o.palette):
                    one shape each, two at the most, so big and so simple that it is still itself at 18 px. Contour [4, 9] instead of [3, 7]
     pay_mark pay_trinket pay_candy pay_contraband pay_trophy
                    what a stop on the map pays. 21 to 30 px, on a small paper tag: an X (the game's own), any knickknack, candy (T.pay_candy = T.candy will do), something for the pocket, a trophy
     office_yearbook office_records office_kinder
                    three files in the Principal's office. 62 px, on paper */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { canvas, drop, clamp, TAU } = Ink;
  const BOX = 64, SPAN = 96;                        // a thing from edge to edge, and the sprite around it (BT.Acts counts in these)
  const REACH = 92;                                 // the same box in the units a thing is drawn in: -46 .. 46
  const LIMIT = 5e6;                                // so many pixels are kept, about 20 MB
  const NEW = (BT.Things = Object.assign(Object.create(null), BT.Things)), OLD = (BT.IconArt = Object.assign(Object.create(NEW), BT.IconArt)), INK = '#14100f';
  /* what the old pictures are painted with, and BT.Acts when it adds something to one of them */
  const color = { light: '#fffaf0', hot: '#d3231b', accent: '#ffc914', deep: '#1f9d8b', ink: INK, tone: '#d3231b', mono: false }, PALETTES = { color, ink: Object.assign({}, color, { light: '#b3a692', hot: '#776a5b', accent: '#978975', deep: '#3a322a', tone: '#776a5b' }) };
  const has = (id) => !!OLD[id], ids = () => [...new Set(Object.keys(NEW).concat(Object.keys(OLD)))], hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  // ---------------------------------------------------------------- how it looks today
  const SLEEP = ['#0e0b09', '#40372e', '#6b6052', '#85786a', '#9c8f7c'], AT = [0.065, 0.22, 0.42, 0.66, 0.97], rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, luma = (r, g, b) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
  /* the five colors it is told in instead of its own, and how much of its own shines through. null: as it is */
  const BONE = { five: [INK, '#c9bea9', '#efe7d6', '#f3ecdc', '#fffaf0'], own: 0, key: 'b', pen: true };
  function dress(o) {
    if (o.bone) return BONE; const p = o.palette, five = p && p.ink ? [p.ink, p.deep, p.hot, p.accent, p.pale || p.light] : null, dark = five && luma(...rgb(five[4])) < 0.7;
    return o.asleep || o.spent || dark ? { five: SLEEP, own: 0.3, key: 'z' } : five ? { five, own: 0, key: five.join('') } : null;
  }
  /* From here on whatever is painted on g is painted in those colors: every color is translated as it is asked for. So nothing has to be read back, which would hold up a phone until its graphics chip is done */
  const PENS = typeof CanvasRenderingContext2D === 'undefined' ? [] : ['fillStyle', 'strokeStyle'].map((k) => [k, Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k)]), told = new Map();
  /* the grey of a drawing that has none: bone with black lines through it, so many device pixels apart however large the thing is drawn. dark: how much of it is black */
  function hatched(g, k, dark) { const n = k > 0.5 ? 6 : 4, c = canvas(n, n), q = c.getContext('2d'); q.fillStyle = BONE.five[3]; q.fillRect(0, 0, n, n); q.strokeStyle = INK; q.lineWidth = n * 0.71 * dark; q.beginPath(); for (const d of [-n, 0, n]) { q.moveTo(d - 1, n + 1); q.lineTo(d + n + 1, -1); } q.stroke(); const p = g.createPattern(c, 'repeat'); if (p && p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0])); drop(c); return p; }
  function dye(g, { five, own, key, pen }, unit = 1) {
    const tones = pen ? [[0.1, 0.27, hatched(g, unit, 0.56)], [0.27, 0.57, hatched(g, unit, 0.34)]] : null, lines = new Map();
    let all = told.get(key); if (!all) { if (told.size > 24) told.clear(); told.set(key, all = new Map()); } const R = five.map(rgb);
    const say = (r, g, b) => { const l = luma(r, g, b), c = [r, g, b]; let j = 0; while (j < 3 && l > AT[j + 1]) j++; const u = clamp((l - AT[j]) / (AT[j + 1] - AT[j])); return c.map((v, q) => Math.round((R[j][q] + (R[j + 1][q] - R[j][q]) * u) * (1 - own) + v * own)); };
    for (const [k, d] of PENS) Object.defineProperty(g, k, { configurable: true, get() { return d.get.call(this); }, set(v) {
      if (typeof v !== 'string') return d.set.call(this, v); let c = all.get(v); if (tones && lines.has(v)) return d.set.call(this, lines.get(v));
      if (!c) { d.set.call(this, v); const w = d.get.call(this), n = w[0] === '#' ? rgb(w).concat(1) : w.slice(w.indexOf('(') + 1, -1).split(',').map(Number), tone = tones && n[3] > 0.6 && tones.find((q) => { const l = luma(n[0], n[1], n[2]); return l > q[0] && l <= q[1]; }); if (tone) { lines.set(v, tone[2]); return d.set.call(this, tone[2]); } all.set(v, c = `rgba(${say(n[0], n[1], n[2]).join()},${n[3]})`); }      // the browser itself says what a color is in numbers
      d.set.call(this, c); } });
  }
  const flood = (cv, col) => { const g = cv.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height); g.restore(); return cv; };

  // ---------------------------------------------------------------- painting one
  const missing = new Set();
  /* nobody has drawn it: a tag with a question on it, so that a gap is seen and never a crash */
  function unknown(g, id) { if (!missing.has(id)) { missing.add(id); console.warn('BT.Icons: no picture of "' + id + '"'); } g.fillStyle = INK; g.fillRect(-26, -24, 57, 57); g.fillStyle = color.light; g.fillRect(-23, -23, 48, 48); g.fillStyle = INK; g.font = '44px Thick'; g.textAlign = 'center'; g.fillText('?', 1, 17); }
  /* an old one: it has no contour of its own, so its silhouette is laid down in ink behind it, a little to the lower right. It is painted next door, on a sheet that is kept for the next one */
  const NEAR = { willReadFrequently: true }; let raw = null;
  function old(g, id, n, k, look, near) {
    const keepsake = raw; if (near) raw = canvas(n, n); else if (raw && raw.width < n) { drop(raw); raw = null; } if (!raw) raw = canvas(Math.max(n, 160), Math.max(n, 160)); const q = raw.getContext('2d', near ? NEAR : undefined), keep = Ink.boil; if (look) dye(q, look, k); q.save(); q.clearRect(0, 0, raw.width, raw.height); q.translate(n / 2, n / 2); q.scale(k, k); q.lineCap = q.lineJoin = 'round'; Ink.seed(20000 + hash(id) % 60000); Ink.boil = 0; let bad = false;
    try { OLD[id](q, Object.assign({}, color)); } catch (e) { bad = true; console.error('BT.Icons: ' + id, e); } q.restore(); Ink.boil = keep; if (look) PENS.forEach(([p]) => { delete q[p]; });
    const lay = (x, y) => g.drawImage(raw, 0, 0, n, n, x, y, n, n); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; lay((Math.cos(a) * 1.9 + 0.7) * k, (Math.sin(a) * 1.9 + 1) * k); } flood(g.canvas, INK); lay(0, 0); if (bad || near || n > 320) { drop(raw); raw = near ? keepsake : null; }
  }
  /* px: device pixels from edge to edge. span: how much of its surroundings the sprite has. near: it becomes a file and is never drawn on the glass, so it is painted where the processor can reach it */
  function bake(id, px, o, span = SPAN / BOX, near) {
    let n = Math.ceil(px * span); if (n - px & 1) n++; const cv = canvas(n, n), g = cv.getContext('2d', near ? NEAR : undefined), k = px / REACH, look = o.solid ? null : dress(o); if (look) dye(g, look, k);
    if (!NEW[id] && OLD[id]) old(g, id, n, px / BOX, look, near); else { g.translate(n / 2, n / 2); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.save(); try { if (NEW[id]) NEW[id](g, BT.Cut.C, 0); else unknown(g, id); } catch (e) { console.error('BT.Icons: ' + id, e); } g.restore(); }
    if (o.solid) flood(cv, o.solid); if (look) PENS.forEach(([p]) => { delete g[p]; }); return cv;
  }

  // ---------------------------------------------------------------- the shelf
  /* id and look -> { all: sprites of it, asked: how often somebody wanted a size that is not there }. Who asks for the first time gets one that is a little finer than he needs, or one that lies there and is not much too fine:
     so nothing is painted again and again while it grows or shakes. Who asks for the same size again stands still, and gets one that fits to the pixel. On the glass that means three frames in a row: a knickknack that hops goes through
     the same sizes with every GO!, and each of them had its own picture painted in the middle of the chain */
  const shelf = new Map(), keyOf = (id, o) => { const q = o.solid ? null : dress(o); return id + '|' + (o.solid ? 's' + o.solid : q ? q.key : ''); }, size = (px, o) => clamp(Math.round(o.most ? Math.min(px, o.most) : px), 8, 1024); let held = 0, clock = 0;
  const room = (px) => { let q = 20; while (q < px) q = Math.ceil(q * 1.16); return q; }, find = (key, n) => { let best = null; for (const e of (shelf.get(key) || { all: [] }).all) { if (e.px === n) return e; if (e.px >= n * 0.99 && e.px <= n * 2 && (!best || e.px < best.px)) best = e; } return best; };      // the one that fits comes first: a neighbour that is nearly as large would have it painted over and over
  function put(key, n, cv) {
    let s = shelf.get(key); if (!s) shelf.set(key, (s = { all: [], asked: new Map() })); const e = { px: n, cv, used: ++clock }; s.all.push(e); held += cv.width * cv.height; if (held <= LIMIT) return e;
    const all = []; for (const q of shelf.values()) for (const x of q.all) if (x !== e) all.push([x, q]); all.sort((a, b) => a[0].used - b[0].used); for (const [x, q] of all) { if (held < LIMIT * 0.7) break; held -= x.cv.width * x.cv.height; drop(x.cv); q.all.splice(q.all.indexOf(x), 1); } return e;
  }
  function sprite(id, px, o, glass) {
    const n = size(px, o), key = keyOf(id, o); let e = find(key, n);
    if (!e) { const q = room(n); e = put(key, q, bake(id, q, o)); } else if (e.px !== n) { const A = shelf.get(key).asked, at = BT.Stage ? BT.Stage.stamp : 0, was = A.get(n), k = !was || (glass && at - was.at > 130) ? 1 : was.k + (glass && was.at === at ? 0 : 1); if (A.size > 60) A.clear(); A.set(n, { k, at }); if (k > (glass ? 2 : 1)) { A.delete(n); e = put(key, n, bake(id, n, o)); } }
    e.used = ++clock; return e;
  }

  // ---------------------------------------------------------------- for everybody
  function draw(g, id, x, y, z, o = {}) {
    if (!(z > 0)) return; const m = g.getTransform(), k = (Math.hypot(m.a, m.b) || 1) / (o.grown || 1), e = sprite(id, z * k, o, BT.Stage && g.canvas === BT.Stage.canvas), w = e.cv.width / (Math.abs(e.px - z * k) < 0.6 ? k : e.px / z); g.drawImage(e.cv, x - w / 2, y - w / 2, w, w);
  }
  /* a knickknack that sits in an open shoebox: one sees what it is, and where it came from */
  function boxed(g, id, x, y, z, o) { draw(g, id, x, y - z * 0.1, z * 0.86, o); draw(g, 'kit_tray', x, y, z, o); }
  const urls = new Map();
  function packed(id, z, o, span) { const D = BT.Stage && BT.Stage.grain ? BT.Stage.grain(3) : Math.min(3, window.devicePixelRatio || 1), px = clamp(Math.round(z * D), 8, 900), key = keyOf(id, o) + '|' + px + '|' + span; let u = urls.get(key); if (!u) { const cv = bake(id, px, o, span, true); u = { url: cv.toDataURL('image/png'), w: cv.width / px * z, cv, im: new Image() }; u.im.onload = u.im.onerror = () => drop(cv); u.im.src = u.url; if (urls.size > 240) urls.delete(urls.keys().next().value); urls.set(key, u); } return u; }
  const url = (id, z = 64, o = {}) => packed(id, z, o, SPAN / BOX).url;
  /* Safari opens such a file only after the paper it lies on has been painted, although it is right here, and there was a hole in the paper for a moment. So as long as the file is not open (u.im, which also keeps it open for the next one) the painting itself goes there */
  function img(id, z = 64, o = {}) {
    const q = packed(id, z, o, NEW[id] ? 1.1 : SPAN / BOX), open = q.im.complete, el = open ? new Image() : canvas(q.cv.width, q.cv.height); if (open) { el.src = q.url; el.alt = ''; el.draggable = false; } else { el.setAttribute('aria-hidden', 'true'); (el.again = () => { const g = el.getContext('2d'); g.clearRect(0, 0, el.width, el.height); g.drawImage(q.im.complete ? q.im : q.cv, 0, 0); })(); }
    el.className = 'icon'; el.style.cssText = `width:${q.w}px;height:${q.w}px;max-width:none;margin:${(z - q.w) / 2}px;pointer-events:none`; return el;
  }
  function sheet(o = {}) {
    const list = o.ids || ids(), z = o.size || 64, cols = o.cols || 8, cell = Math.round(z * 1.3), label = o.label === false ? 0 : 14, D = o.dpr || Math.min(2, window.devicePixelRatio || 1), W = cols * cell, H = Math.ceil(list.length / cols) * (cell + label), cv = canvas(W * D, H * D), g = cv.getContext('2d');
    g.scale(D, D); g.fillStyle = o.bg || INK; g.fillRect(0, 0, W, H); list.forEach((id, i) => { const x = (i % cols + 0.5) * cell, y = Math.floor(i / cols) * (cell + label) + cell / 2; draw(g, id, x, y, z, o); if (label) { g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillStyle = o.fg || '#998c7b'; g.fillText(id, x, y + cell / 2 + 9); } }); cv.style.width = W + 'px'; cv.style.height = H + 'px'; return cv;
  }
  const ready = (id, px, o = {}) => !!find(keyOf(id, o), size(px, o)), order = (id, px, o = {}) => [() => { if (!ready(id, px, o)) { const n = size(px, o); put(keyOf(id, o), n, bake(id, n, o)); } return null; }];
  const clear = () => { shelf.forEach((s) => s.all.forEach((e) => drop(e.cv))); shelf.clear(); urls.clear(); held = 0; drop(raw); raw = null; }; Ink.onWiped(clear);
  BT.Icons = { draw, boxed, img, url, has, ids, sheet, order, ready, clear, PALETTES, SPAN, BOX, warm: (list, px, o = {}) => list.forEach((id) => order(id, px, o)[0]()), get held() { return held; } };
})(window.BT = window.BT || {});
