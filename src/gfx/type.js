/* TIC TAC GO: BT.Type, lettering on the canvas.
   text() is display type, one cached picture per glyph. The letters lie side by side on a few sheets, because a phone takes long to make a canvas and stands still to read one back: how large a letter is, is asked of the font.
   small() is plain book type for labels and dialogue. */
(function (BT) {
  'use strict';
  const { canvas, drop } = BT.Ink, SHEET = 512, LARGE = 170, MOST = 2.2e6;      // LARGE: letters higher than this many pixels have a canvas of their own. Counters churn through sizes: about 9 MB, then the sheets nobody has looked at for longest go
  const cache = new Map(), wide = new Map(); let sheets = [], held = 0, clock = 0;
  let D = 0, stage = true, fresh = 0, asked = 0, ruler = null;

  /* the advance of one letter. Asked far more often than letters are drawn */
  const rule = (size) => { ruler = ruler || canvas(1, 1).getContext('2d'); const f = `${size}px Thick`; if (rule.f !== f) ruler.font = rule.f = f; return ruler; };
  function advance(ch, size) {
    const k = ch + size; let w = wide.get(k); if (w !== undefined) return w; if (wide.size > 4000) wide.clear();
    wide.set(k, w = rule(size).measureText(ch).width); return w;
  }
  function sheet(w, h) { const cv = canvas(w, h), s = { cv, g: cv.getContext('2d'), rows: [], y: 0, used: clock, gone: false }; sheets.push(s); held += cv.width * cv.height; s.g.textBaseline = 'alphabetic'; return s; }
  /* a free place, w x h pixels: next to letters about as high, or in a new row, or on a new sheet */
  function place(w, h) {
    if (h > LARGE || w > SHEET) { tidy(w * h); return { s: sheet(w, h), x: 0, y: 0 }; }
    for (const s of sheets) { if (s.cv.width !== SHEET || s.cv.height !== SHEET) continue; for (const r of s.rows) if (r.h >= h && r.h <= h * 1.3 + 6 && r.x + w <= SHEET) { r.x += w; return { s, x: r.x - w, y: r.y }; } const t = Math.min(SHEET - s.y, h + 3 >> 2 << 2); if (t >= h) { s.rows.push({ y: s.y, h: t, x: w }); s.y += t; return { s, x: 0, y: s.y - t }; } }
    tidy(SHEET * SHEET); const s = sheet(SHEET, SHEET); s.rows.push({ y: 0, h, x: w }); s.y = h; return { s, x: 0, y: 0 };
  }
  /* what has been drawn in this very call stays */
  function tidy(more) { if (held + more <= MOST) return; const old = sheets.filter((s) => s.used < clock).sort((a, b) => a.used - b.used); while (old.length && held + more > MOST * 0.75) toss(old.shift()); sheets = sheets.filter((s) => !s.gone); for (const [k, e] of cache) if (e.s && e.s.gone) cache.delete(k); }
  function toss(s) { held -= s.cv.width * s.cv.height; s.gone = true; drop(s.cv); }
  function glyph(ch, size, col) {
    const k = ch + '|' + size + '|' + col;
    let e = cache.get(k);
    /* after a change of resolution the old letters will do, and a few are inked again at a time */
    if (e) { if (e.s) e.s.used = clock; if (e.D >= D) return e; const t = performance.now(); if (t - asked > 12) { asked = t; fresh = 3; } if (stage && fresh <= 0) return e; fresh--; }
    const w = advance(ch, size), m = rule(size).measureText(ch), pad = size * 0.2, X = pad * D, Y = size * 1.11 * D;       // where the pen stands, in pixels of a box as large as the letter could ever be. The fractions of it decide how the edges look
    const l = Math.floor(X - m.actualBoundingBoxLeft * D) - 2, r = Math.ceil(X + m.actualBoundingBoxRight * D) + 2, t = Math.floor(Y - m.actualBoundingBoxAscent * D) - 2, b = Math.ceil(Y + m.actualBoundingBoxDescent * D) + 2;
    e = { s: null, w, D }; cache.set(k, e); if (!(r - l > 4) || !(b - t > 4) || !ch.trim()) return e;
    const q = place(r - l, b - t), g = q.s.g, f = `${size}px Thick`; g.setTransform(D, 0, 0, D, q.x - l + X, q.y - t + Y); if (q.s.f !== f) g.font = q.s.f = f; g.fillStyle = col; g.fillText(ch, 0, 0);
    q.s.used = clock; return Object.assign(e, { s: q.s, x: q.x, y: q.y, cw: r - l, ch: b - t, dx: l / D - pad, dy: t / D - size * 0.75, W: (r - l) / D, H: (b - t) / D });
  }
  /* on the stage as fine as the stage, on a sheet of paper as fine as the glass */
  function density(g) { const S = BT.Stage; stage = !!(S && S.view) && g.canvas === S.canvas; D = stage ? S.view.dpr : S && S.grain ? S.grain() : Math.min(2, window.devicePixelRatio || 1); }

  function width(str, size) {
    size = Math.round(size); let w = 0;
    for (const ch of String(str)) w += advance(ch, size) + size * 0.012;
    return w;
  }
  /* x is the left, centre or right edge by o.align; y is the vertical middle. o.pop(i, n) scales single letters */
  function text(g, str, x, y, size, col, o = {}) {
    density(g); str = String(str); size = Math.round(size); clock++;
    const w = width(str, size), n = str.length, all = []; for (const ch of str) all.push(glyph(ch, size, col));       // all of them are there before the first one is used
    let X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, i = 0;
    for (const e of all) {
      const p = o.pop ? o.pop(i, n) : 1;
      if (!e.s) { /* a space */ } else if (p === 1) g.drawImage(e.s.cv, e.x, e.y, e.cw, e.ch, X + e.dx, y + e.dy, e.W, e.H);
      else { g.save(); g.translate(X + e.w / 2, y); g.scale(p, p); g.drawImage(e.s.cv, e.x, e.y, e.cw, e.ch, e.dx - e.w / 2, e.dy, e.W, e.H); g.restore(); }
      X += e.w + size * 0.012; i++;
    }
    return w;
  }
  function small(g, str, x, y, size, col, align = 'left', font = 'Pencil') {
    g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(str, x, y);
  }
  /* letters that will be needed on the stage in a moment. text() makes what is missing, so this is only for something that must not cost anything when it starts */
  function warm(str, size, col) { const S = BT.Stage; if (!S || !S.view) return; stage = true; D = S.view.dpr; clock++; size = Math.round(size); for (const ch of new Set(String(str))) glyph(ch, size, col); }
  /* a letter looks different before its font has come, and after every picture was lost: a brush that has come back empty has forgotten its font as well */
  function sweep() { sheets.forEach(toss); sheets = []; cache.clear(); wide.clear(); ruler = null; rule.f = ''; }
  BT.Ink.onWiped(sweep);
  /* call and await once before the first frame */
  const load = () => Promise.all(['Thick', 'Pencil', 'Hand'].concat(Object.values(KEYS).map((k) => k.font)).map((f) => document.fonts.load('20px ' + f, 'GO').catch(() => { /* one that never came must not keep the others waiting */ }))).then(() => { wide.clear(); rule.f = ''; sheets.forEach((q) => { q.f = ''; }); });

  /* The words a knickknack can be about (R.WORDS.glossary, key), each lettered in a way of its own, wherever it stands: whoever looks for another knickknack that says HOLD finds it before he has read a word.
     font, z: its size next to the pencil it stands in, c: its color on paper, n: at night, on: what lies under it (a chip as wide as the word, the stripe of a marker, a puddle, or a scrap of evening with a lamp behind the word), w: how much room it needs beside it, tape: the color of the strip round two knickknacks that share it */
  const KEYS = {
    ink: { tape: '#6f86ff', font: 'KeyInk', z: 0.98, c: '#1729b4', n: '#8fa2ff' }, press: { tape: '#b7a6c6', font: 'KeyPress', z: 0.84, c: '#120e18', n: '#fffaf0' }, hold: { tape: '#ff8a3d', font: 'KeyHold', z: 0.94, c: '#b3470d', n: '#ff9a4d' }, go: { tape: '#ffc914', font: 'KeyGo', z: 0.98, c: '#ffc914', n: '#ffc914', on: 'chip', chip: '#120e18', night: '#d3231b', w: 0.24 },
    soak: { tape: '#56c8e6', font: 'KeySoak', z: 0.9, c: '#075e78', n: '#063746', on: 'puddle', chip: '#b4e6f4', night: '#6fd3ea', w: 0.2 }, line: { tape: '#a8d84e', font: 'KeyLine', z: 0.94, c: '#120e18', n: '#120e18', on: 'marker', chip: '#ffd84a', night: '#ffc914', w: 0.1 }, extra: { tape: '#b48bff', font: 'KeyExtra', z: 0.98, c: '#6a2fc4', n: '#c9a6ff' }, theirs: { tape: '#ff5a45', font: 'KeyTheirs', z: 0.84, c: '#d3231b', n: '#ff6a55' },
    lit: { tape: '#fff3b0', font: 'KeyLit', z: 1.08, c: '#fff4cf', n: '#fff4cf', on: 'lamp', chip: '#241a45', night: '#43328a', w: 0.3 }, candy: { tape: '#ff7fc0', font: 'KeyCandy', z: 1.06, c: '#c9217d', n: '#ff8cc6' }, hearts: { tape: '#ff6f7d', font: 'KeyHearts', z: 1.08, c: '#c1121f', n: '#ff7a7a' },
  };
  /* what lies under a word: x its left edge, y the line it stands on */
  const GLOW = ['#ff9a2ecc', '#ff8a1f00'];
  function under(g, key, x, y, w, size, night) {
    const k = KEYS[key]; if (!k || !k.on) return;
    if (k.on === 'lamp') { const e = size * k.w, X0 = x - e, W1 = w + 2 * e, H = size * 1.2, t = y - size * 0.9, r = size * 0.42, cx = X0 + W1 / 2, cy = t + H * 0.52; g.save(); g.fillStyle = night ? k.night : k.chip; g.beginPath(); g.moveTo(X0 + r, t); g.arcTo(X0 + W1, t, X0 + W1, t + H, r); g.arcTo(X0 + W1, t + H, X0, t + H, r); g.arcTo(X0, t + H, X0, t, r); g.arcTo(X0, t, X0 + W1, t, r); g.fill(); g.clip(); g.translate(cx, cy); g.scale(W1 / H, 1); const q = g.createRadialGradient(0, 0, 0, 0, 0, H / 2); q.addColorStop(0, GLOW[0]); q.addColorStop(1, GLOW[1]); g.fillStyle = q; g.fillRect(-H / 2, -H / 2, H, H); g.restore(); return; }
    if (k.on === 'puddle') { const e = size * k.w, h = size * 0.56, m = y - size * 0.3, X0 = x - e, W1 = w + 2 * e; g.fillStyle = night ? k.night : k.chip; g.beginPath(); g.moveTo(X0 + h * 0.7, m - h); g.bezierCurveTo(X0 + W1 * 0.35, m - h * 1.12, X0 + W1 * 0.6, m - h * 0.86, X0 + W1 - h * 0.6, m - h * 0.98); g.bezierCurveTo(X0 + W1 + h * 0.34, m - h * 0.8, X0 + W1 + h * 0.2, m + h * 0.96, X0 + W1 - h * 0.8, m + h * 0.96); g.bezierCurveTo(X0 + W1 * 0.6, m + h * 1.1, X0 + W1 * 0.3, m + h * 0.84, X0 + h * 0.5, m + h); g.bezierCurveTo(X0 - h * 0.3, m + h * 0.9, X0 - h * 0.2, m - h * 0.9, X0 + h * 0.7, m - h); g.fill(); return; }
    const e = size * (k.w || 0) * 0.92, t = y - size * (k.on === 'chip' ? 0.86 : 0.62), b = y + size * (k.on === 'chip' ? 0.2 : 0.12), s = size * 0.05; g.fillStyle = night ? k.night : k.chip; g.beginPath(); g.moveTo(x - e, t + s); g.lineTo(x + w + e * 0.8, t - s); g.lineTo(x + w + e, b - s * 0.6); g.lineTo(x - e * 0.8, b + s); g.closePath(); g.fill(); }
  BT.Type = { KEYS, GLOW, under, text, width, small, load, warm, sweep, get held() { return held; } };
})(window.BT = window.BT || {});
