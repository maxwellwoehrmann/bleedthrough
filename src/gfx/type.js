/* TIC TAC GO: BT.Type, lettering on the canvas.
   text() is display type, letter by letter, because our letters stand a little further apart than the font has them. small() is plain book type for labels and dialogue.
   big() is the wide brush the old game was lettered with: names and numbers that are meant to hit you. Every letter stands a little crooked, and the brush was nearly dry (o.dry: the color that shows through). o.rim [color, width]: an outline under all of them. For what is painted once and kept, not for every frame
   Every letter is written where it stands, each time. There were pictures of them once, one per letter, on sheets that were used again and again: a letter that a browser lost on its way there was missing from then on, in
   every word of that size and color ("AKE I" on a button that said TAKE IT, seen by a player). What is written afresh is there again a frame later */
(function (BT) {
  'use strict';
  const { canvas, rnd } = BT.Ink, wide = new Map(), GAP = 0.012, FOOT = 0.36;      // GAP between two letters, FOOT from the middle of a line down to where its letters stand, both for a letter of size 1
  let ruler = null;

  /* the advance of one letter. Asked far more often than letters are written */
  const rule = (size) => { ruler = ruler || canvas(1, 1).getContext('2d'); const f = `${size}px Thick`; if (rule.f !== f) ruler.font = rule.f = f; return ruler; };
  function advance(ch, size) {
    const k = ch + size; let w = wide.get(k); if (w !== undefined) return w; if (wide.size > 4000) wide.clear();
    wide.set(k, w = rule(size).measureText(ch).width); return w;
  }
  function width(str, size) {
    size = Math.round(size); let w = 0;
    for (const ch of String(str)) w += advance(ch, size) + size * GAP;
    return w;
  }
  /* x is the left, centre or right edge by o.align; y is the vertical middle. o.pop(i, n) scales single letters, in small steps, because a browser cuts every new size of a letter anew. Nothing about g is different afterwards */
  function text(g, str, x, y, size, col, o = {}) {
    str = String(str); size = Math.round(size); const w = width(str, size), n = str.length, foot = size * FOOT; let X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, i = 0;
    g.save(); g.font = `${size}px Thick`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = col;
    for (const ch of str) {
      const p = o.pop ? Math.round(o.pop(i, n) * 64) / 64 : 1, a = advance(ch, size);
      if (!ch.trim() || p < 0.01) { /* nothing to be seen */ } else if (p === 1) g.fillText(ch, X, y + foot); else { g.save(); g.translate(X + a / 2, y); g.scale(p, p); g.fillText(ch, -a / 2, foot); g.restore(); }
      X += a + size * GAP; i++;
    }
    g.restore(); return w;
  }
  /* how wide that is, and the same in units of the size, so that somebody can ask what fits */
  let brush = null; const wides = new Map();
  function bigWidth(str, size) {
    let w = 0; for (const ch of String(str)) { let a = wides.get(ch); if (a === undefined) { brush = brush || canvas(1, 1).getContext('2d'); brush.font = '100px Display'; wides.set(ch, a = brush.measureText(ch).width / 100); } w += a + GAP; } return Math.max(0, w - GAP) * size;
  }
  function big(g, str, x, y, size, col, o = {}) {
    str = String(str); if (o.rim) big(g, str, x, y, size, o.rim[0], Object.assign({}, o, { rim: null, dry: null, line: o.rim[1] })); const w = bigWidth(str, size); let X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x; g.save(); g.font = `${size}px Display`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let i = 0;
    for (const ch of str) {
      const a = bigWidth(ch, size), R = rnd(ch.charCodeAt(0) * 7 + (o.seed || 0) + i * 31), t = o.still ? 0 : 1; if (ch.trim()) {
        g.save(); g.translate(X + a / 2, y + R.range(-0.022, 0.022) * size * t); g.rotate(R.range(-0.04, 0.04) * t); g.transform(1, R.range(-0.02, 0.02) * t, -0.06, 1, 0, 0); if (o.line) { g.lineJoin = 'round'; g.lineWidth = o.line; g.strokeStyle = col; g.strokeText(ch, 0, size * FOOT); } g.fillStyle = col; g.fillText(ch, 0, size * FOOT);
        if (o.dry) { g.fillStyle = o.dry; g.beginPath(); for (let n = Math.round(1.5 + size * 0.02), ox = R.range(-0.15, 0.15) * a, oy = R.range(-0.16, 0.2) * size; n > 0; n--) { const px = ox + R.range(-0.32, 0.18) * a, py = oy + R.range(-0.18, 0.18) * size, l = R.range(0.12, 0.42) * size, h = R.range(0.5, size * 0.014 + 0.5), c = 0.8, s = -0.6; g.moveTo(px, py); g.quadraticCurveTo(px + l * 0.5 * c - h * s, py + l * 0.5 * s + h * c, px + l * c, py + l * s); g.quadraticCurveTo(px + l * 0.5 * c + h * s, py + l * 0.5 * s - h * c, px, py); } g.fill(); }
        g.restore(); } X += a + size * GAP; i++;
    } g.restore(); return w;
  }
  function small(g, str, x, y, size, col, align = 'left', font = 'Pencil') {
    g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(str, x, y);
  }
  /* a letter is as wide as it is only when its font has come, and a brush that has come back empty has forgotten its font as well */
  const forget = () => { wide.clear(); wides.clear(); ruler = brush = null; rule.f = ''; };
  BT.Ink.onWiped(forget);
  /* call and await once before the first frame */
  const load = () => Promise.all(['Thick', 'Pencil', 'Hand', 'Display'].concat(Object.values(KEYS).map((k) => k.font)).map((f) => document.fonts.load('20px ' + f, 'GO').catch(() => { /* one that never came must not keep the others waiting */ }))).then(forget);

  /* The words a knickknack can be about (R.WORDS.glossary, key), each lettered in a way of its own, wherever it stands: whoever looks for another knickknack that says HOLD finds it before he has read a word.
     font, z: its size next to the pencil it stands in, c: its color on paper, n: at night, on: what lies under it (a chip as wide as the word, the stripe of a marker, a puddle, or a scrap of evening with a lamp behind the word), w: how much room it needs beside it, tape: the color of the strip round two knickknacks that share it */
  const KEYS = {
    ink: { tape: '#6f86ff', font: 'KeyInk', z: 0.98, c: '#1729b4', n: '#8fa2ff' }, press: { tape: '#b7a6c6', font: 'KeyPress', z: 0.84, c: '#14100f', n: '#fffaf0' }, hold: { tape: '#ff8a3d', font: 'KeyHold', z: 0.94, c: '#b3470d', n: '#ff9a4d' }, go: { tape: '#ffc914', font: 'KeyGo', z: 0.98, c: '#ffc914', n: '#ffc914', on: 'chip', chip: '#14100f', night: '#d3231b', w: 0.24 },
    soak: { tape: '#56c8e6', font: 'KeySoak', z: 0.9, c: '#075e78', n: '#063746', on: 'puddle', chip: '#b4e6f4', night: '#6fd3ea', w: 0.2 }, line: { tape: '#a8d84e', font: 'KeyLine', z: 0.94, c: '#14100f', n: '#14100f', on: 'marker', chip: '#ffd84a', night: '#ffc914', w: 0.1 }, extra: { tape: '#b48bff', font: 'KeyExtra', z: 0.98, c: '#6a2fc4', n: '#c9a6ff' }, theirs: { tape: '#ff5a45', font: 'KeyTheirs', z: 0.84, c: '#d3231b', n: '#ff6a55' },
    lit: { tape: '#fff3b0', font: 'KeyLit', z: 1.08, c: '#fff4cf', n: '#fff4cf', on: 'lamp', chip: '#241a45', night: '#43328a', w: 0.3 }, candy: { tape: '#ff7fc0', font: 'KeyCandy', z: 1.06, c: '#c9217d', n: '#ff8cc6' }, hearts: { tape: '#ff6f7d', font: 'KeyHearts', z: 1.08, c: '#c1121f', n: '#ff7a7a' },
  };
  /* what lies under a word: x its left edge, y the line it stands on */
  const GLOW = ['#ff9a2ecc', '#ff8a1f00'];
  function under(g, key, x, y, w, size, night) {
    const k = KEYS[key]; if (!k || !k.on) return;
    if (k.on === 'lamp') { const e = size * k.w, X0 = x - e, W1 = w + 2 * e, H = size * 1.2, t = y - size * 0.9, r = size * 0.42, cx = X0 + W1 / 2, cy = t + H * 0.52; g.save(); g.fillStyle = night ? k.night : k.chip; g.beginPath(); g.moveTo(X0 + r, t); g.arcTo(X0 + W1, t, X0 + W1, t + H, r); g.arcTo(X0 + W1, t + H, X0, t + H, r); g.arcTo(X0, t + H, X0, t, r); g.arcTo(X0, t, X0 + W1, t, r); g.fill(); g.clip(); g.translate(cx, cy); g.scale(W1 / H, 1); const q = g.createRadialGradient(0, 0, 0, 0, 0, H / 2); q.addColorStop(0, GLOW[0]); q.addColorStop(1, GLOW[1]); g.fillStyle = q; g.fillRect(-H / 2, -H / 2, H, H); g.restore(); return; }
    if (k.on === 'puddle') { const e = size * k.w, h = size * 0.56, m = y - size * 0.3, X0 = x - e, W1 = w + 2 * e; g.fillStyle = night ? k.night : k.chip; g.beginPath(); g.moveTo(X0 + h * 0.7, m - h); g.bezierCurveTo(X0 + W1 * 0.35, m - h * 1.12, X0 + W1 * 0.6, m - h * 0.86, X0 + W1 - h * 0.6, m - h * 0.98); g.bezierCurveTo(X0 + W1 + h * 0.34, m - h * 0.8, X0 + W1 + h * 0.2, m + h * 0.96, X0 + W1 - h * 0.8, m + h * 0.96); g.bezierCurveTo(X0 + W1 * 0.6, m + h * 1.1, X0 + W1 * 0.3, m + h * 0.84, X0 + h * 0.5, m + h); g.bezierCurveTo(X0 - h * 0.3, m + h * 0.9, X0 - h * 0.2, m - h * 0.9, X0 + h * 0.7, m - h); g.fill(); return; }
    const e = size * (k.w || 0) * 0.92, t = y - size * (k.on === 'chip' ? 0.86 : 0.62), b = y + size * (k.on === 'chip' ? 0.2 : 0.12), s = size * 0.05; g.fillStyle = night ? k.night : k.chip; g.beginPath(); g.moveTo(x - e, t + s); g.lineTo(x + w + e * 0.8, t - s); g.lineTo(x + w + e, b - s * 0.6); g.lineTo(x - e * 0.8, b + s); g.closePath(); g.fill(); }
  BT.Type = { KEYS, GLOW, under, text, width, big, bigWidth, small, load };
})(window.BT = window.BT || {});
