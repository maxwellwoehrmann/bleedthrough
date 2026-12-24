/* BLEEDTHROUGH: BT.Icons, every trinket and interface glyph, painted once and kept as a sprite.

   ART FILES (icons-a.js, icons-b.js) register pictures by id:

     BT.IconArt = Object.assign(BT.IconArt || {}, {
       fork(g, P) { ... },
     });

   Draw centred on 0,0 in a 64 unit box (-32..32; up to 40 is safe for a tip that pokes out).
   P = { light, hot, accent, deep, ink, tone, mono }
     color  light bone    hot vermilion    accent sulphur    deep teal    ink night    tone vermilion
     ink    light paper   hot paper        accent paper      deep ink     ink black    mono true
            tone engraved paper: pen lines that swell from nothing at the upper left into the shadow.
            Only for big planes; it is a pattern, so never use it for thin lines.
   So planes that touch need a drawn-back ink line between them, or a choice: P.mono ? P.ink : P.hot.
   Shapes come from BT.Ink (form, blot, brush...). The seed is set for you, so the jitter is stable.
   Do not paint a background and do not outline the whole thing: a rough ink backing is cut around
   the silhouette here, heavier on the lower right, which vanishes on black and is the contour on paper.

   USING THEM
     Icons.draw(g, id, x, y, size, { palette: 'ink'|'color', t, spent, edge, solid })
        palette can also be a world's own { ink, deep, hot, accent, pale } (BT.Scenes[id].palette), which
        recuts every trinket in the five colors of that world.
        x,y is the centre, size is the 64 unit box in the caller's units. t (seconds) makes the line boil.
        spent: scratched away to a hollow husk. edge: false drops the ink backing.
        solid: '#14100f' paints the whole silhouette one color, no backing. For the stroke glyphs
        (back, close, arrow) on paper, which are paper white otherwise.
        most: never ink one with more device pixels than this, for things a camera flies into.
     Icons.url(id, size, opts)   data URL for DOM, size in CSS px. The picture is 1.5 x size square
                                 because tips and backing overhang the box: use Icons.img for a ready <img>.
     Icons.img(id, size, opts)   <img> that lays out as exactly size x size, overhang included.
     Icons.sheet({ ids, size, palette, bg, cols, spent })   canvas with a labelled contact sheet. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { canvas, inkEdge, clamp } = Ink;
  const BOX = 64, SPAN = 96;                       // the art box, and the sprite around it
  const LIMIT = 4e6;                               // pixels of sprites kept (about 16 MB)

  const PALETTES = {
    color: { light: '#f9ebd0', hot: '#df3d1c', accent: '#ffc914', deep: '#0d6a72', ink: '#120c14', mono: false },
    ink: { light: '#f3ecdc', hot: '#f3ecdc', accent: '#f3ecdc', deep: '#14100f', ink: '#14100f', mono: true },
  };

  const inks = (p) => (p === 'ink' ? PALETTES.ink : p && p.ink ? { light: p.pale || p.light, hot: p.hot, accent: p.accent, deep: p.deep, ink: p.ink, mono: false } : PALETTES.color);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const missing = new Set();

  /* nobody has drawn this one: a torn tag with a question mark, so a gap is visible and never a crash */
  function unknown(g, P) {
    Ink.form('-20,-22! 14,-26! 24,-16! 20,24! -22,22!', { w: [0.2, 0.2], rough: 0.8, step: 2 }).draw(g, P.light, P.light);
    Ink.brush('-9,-8,3 -2,-15,5 7,-9,6 2,0,5 0,6,4', { step: 1.5 }).fill(g, P.ink);
    Ink.blot('-3,11 3,10 4,16 -2,17', { step: 1.5 }).fill(g, P.ink);
  }

  // ---- baking

  /* the grey of a world without grey: lines that swell toward the shadow side, as a fill. The plate is kept: a shelf full of things is printed at one size */
  let plate = null;
  function engraving(g, s, P) {
    const n = Math.ceil(SPAN * s), key = [n, s, P.light, P.ink].join(), old = plate && plate.key === key ? plate.c : null, c = old || canvas(n, n), pattern = () => { const p = g.createPattern(c, 'no-repeat'); p.setTransform(new DOMMatrix([1 / s, 0, 0, 1 / s, -n / 2 / s, -n / 2 / s])); return p; }; if (old) return pattern();
    if (plate) Ink.drop(plate.c); plate = { key, c }; const k = c.getContext('2d'), R = Ink.rnd(61);
    k.fillStyle = P.light; k.fillRect(0, 0, n, n); k.setTransform(s, 0, 0, s, n / 2, n / 2); k.fillStyle = P.ink;
    const a = 1.02, dx = Math.cos(a), dy = Math.sin(a), gap = 4.7;
    for (let u = -60; u < 60; u += gap) {
      const from = R.range(-9, 7) - u * 0.32 * (dy - dx), L = [], M = [];
      for (let i = 0; i <= 14; i++) {
        const t = from + i / 14 * 66, w = clamp((t - from) / 34) * 1.75 * (1 + 0.18 * Ink.noise1(t * 0.12, u | 0)), b = Math.sin(t * 0.03 + 0.4) * 5;
        const x = dx * t - dy * (u + b), y = dy * t + dx * (u + b); L.push([x - dy * w, y + dx * w]); M.unshift([x + dy * w, y - dx * w]);
      }
      k.beginPath(); L.concat(M).forEach((q, i) => (i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1]))); k.fill();
    }
    return pattern();
  }

  const tint = (src, color) => {
    const c = canvas(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    return c;
  };

  /* one sprite, px = device pixels across the 64 unit box */
  function bake(id, o, boil, px) {
    const spent = !!o.spent, edge = o.edge !== false, art = (BT.IconArt || {})[id], s = px / BOX, n = Math.ceil(SPAN * s);
    if (!art && !missing.has(id)) { missing.add(id); if (BT.IconArt) console.warn('BT.Icons: no art for "' + id + '"'); }
    const raw = canvas(n, n), g = raw.getContext('2d'), keep = Ink.boil, P = Object.assign({}, spent ? PALETTES.ink : inks(o.palette));
    if (spent && o.palette && o.palette.ink) { P.ink = P.deep = o.palette.ink; P.light = P.hot = P.accent = o.palette.pale || P.light; }
    P.tone = !P.mono ? P.hot : spent ? P.light : engraving(g, s, P);
    g.setTransform(s, 0, 0, s, n / 2, n / 2); g.lineCap = g.lineJoin = 'round';
    Ink.seed(20000 + hash(id) % 60000); Ink.boil = boil;
    g.save();
    try { (art || unknown)(g, P); } catch (e) { console.error('BT.Icons: ' + id, e); }
    g.restore();
    if (spent) scratch(g, P);
    Ink.boil = keep;
    const amp = clamp(0.36 * s, 0.35, 1.7); if (o.solid) { const out = tint(raw, o.solid); Ink.drop(raw); return inkEdge(out, amp); } if (!edge) return inkEdge(raw, amp);
    /* the backing: the silhouette twenty times over, pushed out in a wobbling ring and away from the light */
    const S = Ink.pixels(raw), ring = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Ink.TAU, r = (1.9 + 0.5 * Ink.noise1(i * 0.8, hash(id) % 97 + boil)) * s; ring.push([Math.cos(a) * r + 0.7 * s, Math.sin(a) * r + 1 * s]); }
    Ink.under(S, [[Ink.spread(Ink.alphaOf(S), n, ring), P.ink]]); g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(Ink.push(S, n, n, amp), 0, 0); return raw;
  }

  /* spent: the picture is still there, but most of the paint has been scraped off */
  function scratch(g, P) {
    const n = g.canvas.width, s = n / SPAN, rim = canvas(n, n), h = rim.getContext('2d');
    h.drawImage(g.canvas, 0, 0);                    // keep a thin lit rim: the shape minus itself, nudged inwards
    const flat = tint(g.canvas, P.light); h.globalCompositeOperation = 'source-over'; h.drawImage(flat, 0, 0);
    const hollow = canvas(n, n), k = hollow.getContext('2d'); k.drawImage(flat, 0, 0); k.globalCompositeOperation = 'destination-in';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Ink.TAU; k.drawImage(flat, Math.cos(a) * 1.5 * s, Math.sin(a) * 1.5 * s); }
    h.globalCompositeOperation = 'destination-out'; h.drawImage(hollow, 0, 0);
    g.save(); g.globalCompositeOperation = 'destination-out';
    Ink.hatch('-46,-46! 46,-46! 46,46! -46,46!', { a: -0.72, s: 5.2, w: 3.7, fray: 0, bow: 1.4, seed: 4242 }).fill(g, '#000');
    g.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(rim, 0, 0); g.restore(); Ink.drop(rim, flat, hollow);
  }

  // ---- cache: keyed by look, holding a few resolutions of each

  const cache = new Map();                          // key -> {px, cv, used}[]
  let held = 0, clock = 0, rest = 0;
  const look = (o) => (o.palette && o.palette.ink ? [o.palette.ink, o.palette.hot, o.palette.accent, o.palette.deep, o.palette.pale].join('') : o.palette === 'ink' ? 'ink' : 'color') + (o.spent ? '|s' : '') + (o.solid ? '|' + o.solid : o.edge === false ? '|n' : '');
  const STEPS = [24, 32, 40, 48, 56, 64, 72, 84, 100, 120, 144, 176, 216, 264, 320, 400, 512];

  function sprite(id, px, o) {
    if (o.most && px > o.most) px = o.most;
    const boil = o.t === undefined || o.t === null ? 0 : Ink.boil % 3, key = id + '|' + look(o) + '|' + boil;
    let set = cache.get(key); if (!set) cache.set(key, set = []);
    // a sprite near enough in size will do, so a popping chip never re-inks itself mid pop
    let best = null;
    for (const e of set) if (e.px >= px * 0.78 && e.px <= px * 1.9 && (!best || Math.abs(e.px - px) < Math.abs(best.px - px))) best = e;
    if (!best) {
      // the 2nd and 3rd inkings arrive one every few frames; until then the line simply holds still
      if (boil) { const now = performance.now(); if (now < rest) return sprite(id, px, Object.assign({}, o, { t: null })); rest = now + 40; }
      const size = STEPS.find((q) => q >= px - 1) || STEPS[STEPS.length - 1];
      best = set.find((e) => e.px === size);
      if (!best) { best = { px: size, cv: bake(id, o, boil, size), used: 0 }; set.push(best); held += best.cv.width * best.cv.height; if (held > LIMIT) trim(best); }
    }
    best.used = ++clock;
    return best;
  }
  function trim(spare) {
    const all = []; for (const set of cache.values()) for (const e of set) if (e !== spare) all.push([e, set]);
    all.sort((a, b) => a[0].used - b[0].used);
    for (const [e, set] of all) { if (held < LIMIT * 0.7) break; held -= e.cv.width * e.cv.height; e.cv.width = e.cv.height = 0; set.splice(set.indexOf(e), 1); }
  }

  // ---- public

  function draw(g, id, x, y, size, o = {}) {
    const m = g.getTransform(), e = sprite(id, size * (Math.hypot(m.a, m.b) || 1), o), w = size * SPAN / BOX;
    g.drawImage(e.cv, x - w / 2, y - w / 2, w, w);
  }

  const urls = new Map();
  function url(id, size = 64, o = {}) {
    const px = Math.round(size * Math.min(3, window.devicePixelRatio || 1)), key = id + '|' + px + '|' + look(o);
    let u = urls.get(key);
    if (!u) {
      const c = bake(id, o, 0, clamp(px, 16, 640));
      u = c.toDataURL('image/png'); c.width = 0;
      if (urls.size > 240) urls.delete(urls.keys().next().value);
      urls.set(key, u);
    }
    return u;
  }
  function img(id, size = 64, o = {}) {
    const el = new Image(), w = size * SPAN / BOX, m = (size - w) / 2;
    el.src = url(id, size, o); el.alt = ''; el.draggable = false; el.className = 'icon';
    el.style.cssText = `width:${w}px;height:${w}px;max-width:none;margin:${m}px;pointer-events:none`;
    return el;
  }

  const ids = () => Object.keys(BT.IconArt || {});
  const has = (id) => !!(BT.IconArt && BT.IconArt[id]);

  function sheet(o = {}) {
    const list = o.ids || ids(), size = o.size || 64, cols = o.cols || 8, cell = Math.round(size * 1.5), label = o.label === false ? 0 : 14, dpr = o.dpr || Math.min(2, window.devicePixelRatio || 1);
    const rows = Math.ceil(list.length / cols), W = cols * cell, H = rows * (cell + label), c = canvas(W * dpr, H * dpr), g = c.getContext('2d');
    g.scale(dpr, dpr); g.fillStyle = o.bg || '#14100f'; g.fillRect(0, 0, W, H);
    list.forEach((id, i) => {
      const x = (i % cols + 0.5) * cell, y = Math.floor(i / cols) * (cell + label) + cell / 2;
      const e = bake(id, o, 0, size * dpr), w = size * SPAN / BOX;
      g.drawImage(e, x - w / 2, y - w / 2, w, w); e.width = 0;
      if (label) { g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillStyle = o.fg || '#8a8078'; g.fillText(has(id) ? id : id + ' ?', x, y + cell / 2 + 9); }
    });
    c.style.width = W + 'px'; c.style.height = H + 'px';
    return c;
  }

  BT.Icons = {
    draw, url, img, sheet, ids, has, PALETTES, SPAN, BOX,
    /* ink a few ahead of time, e.g. the shelf between pages: Icons.warm(['fork'], 34 * dpr, {palette}) */
    warm(list, px, o = {}) { const k = Ink.boil; list.forEach((id) => { for (let b = 0; b < (o.boil ? 3 : 1); b++) { Ink.boil = b; rest = 0; sprite(id, px, o.boil ? Object.assign({ t: 0 }, o) : o); } }); Ink.boil = k; },
    clear() { cache.clear(); urls.clear(); held = 0; },
    get held() { return held; },
  };
})(window.BT = window.BT || {});
