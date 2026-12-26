/* TIC TAC GO: BT.Type, lettering on the canvas.
   text() is display type dragged through a dry brush, one cached sprite per glyph.
   small() is plain book type for labels and dialogue. */
(function (BT) {
  'use strict';
  const { rnd, noise1, canvas, inkCut, shelf } = BT.Ink;
  const cache = shelf(2.2e6), wide = new Map();               // counters churn through sizes: about 9 MB, then the oldest go
  let D = 0, stage = true, fresh = 0, asked = 0, ruler = null;

  /* the advance of one letter. Asked far more often than letters are drawn */
  function advance(ch, size) {
    const k = ch + size; let w = wide.get(k); if (w !== undefined) return w; if (wide.size > 4000) wide.clear();
    ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = `${size}px Display`; wide.set(k, w = ruler.measureText(ch).width); return w;
  }
  function glyph(ch, size, col, dry) {
    const k = ch + '|' + size + '|' + col + '|' + dry;
    let s = cache.get(k);
    /* after a change of resolution the old letters will do, and a few are inked again at a time */
    if (s) { if (s.D >= D) return s; const t = performance.now(); if (t - asked > 12) { asked = t; fresh = 3; } if (stage && fresh <= 0) return s; fresh--; }
    const w = advance(ch, size), pad = size * 0.2, cv = canvas((w + pad * 2) * D, size * 1.5 * D), g = cv.getContext('2d');
    const R = rnd(ch.charCodeAt(0) * 7 + size);
    g.scale(D, D); g.font = `${size}px Display`; g.textBaseline = 'alphabetic'; g.fillStyle = col;
    g.translate(pad + w / 2, size * 0.75);
    g.fillText(ch, -w / 2, size * 0.36);
    if (false) {
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
      const n = Math.round(3 + size * 0.07), ox = R.range(-0.2, 0.2) * w, oy = R.range(-0.1, 0.3) * size;
      for (let i = 0; i < n; i++) {
        const x = ox + R.range(-w * 0.3, w * 0.22), y = oy + R.range(-size * 0.16, size * 0.16), l = R.range(size * 0.1, size * 0.42), h = R.range(0.35, size * 0.011 + 0.4);
        g.save(); g.translate(x, y); g.rotate(-0.62 + R.range(-0.06, 0.06)); g.beginPath(); g.moveTo(0, 0);
        g.quadraticCurveTo(l * 0.5, -h, l, 0); g.quadraticCurveTo(l * 0.5, h, 0, 0); g.fill(); g.restore();
      }
    }
    const q = inkCut(cv, Math.min(1.5, 0.4 + size * 0.013) * D); return cache.put(k, { cv: q.cv, w, px: pad - q.x / D, py: size * 0.75 - q.y / D, D });
  }
  /* on the stage as fine as the stage, on a sheet of paper as fine as the glass */
  function density(g) { const S = BT.Stage; stage = !!(S && S.view) && g.canvas === S.canvas; D = stage ? S.view.dpr : Math.min(2, window.devicePixelRatio || 1); }

  function width(str, size) {
    size = Math.round(size); let w = 0;
    for (const ch of String(str)) w += advance(ch, size) + size * 0.012;
    return w;
  }
  /* x is the left, centre or right edge by o.align; y is the vertical middle. o.pop(i, n) scales single letters */
  function text(g, str, x, y, size, col, o = {}) {
    density(g); str = String(str); size = Math.round(size);
    const dry = o.dry !== false, w = width(str, size), n = str.length;
    let X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, i = 0;
    for (const ch of str) {
      const s = glyph(ch, size, col, dry), dy = 0, p = o.pop ? o.pop(i, n) : 1;
      g.save(); g.translate(X + s.w / 2, y + dy); if (p !== 1) g.scale(p, p);
      g.drawImage(s.cv, -s.w / 2 - s.px, -s.py, s.cv.width / s.D, s.cv.height / s.D); g.restore();
      X += s.w + size * 0.012; i++;
    }
    return w;
  }
  function small(g, str, x, y, size, col, align = 'left', font = 'Fell') {
    g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(str, x, y);
  }
  /* call and await once before the first frame. The 7 has a file of its own (css/fonts.css), and nobody fetches it who does not ask for a 7 */
  const load = () => Promise.all([['Display'], ['Display', '7'], ['Fell'], ['FellSC'], ['Hand']].map(([f, what]) => document.fonts.load('20px ' + f, what).catch(() => { /* one that never came must not keep the others waiting */ }))).then(() => wide.clear());

  BT.Type = { text, width, small, load, sweep: () => cache.sweep(), get held() { return cache.held; } };
})(window.BT = window.BT || {});
