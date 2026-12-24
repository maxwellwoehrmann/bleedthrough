/* BLEEDTHROUGH: BT.Skin, the inked look of everything that is HTML.
   Papers, brush slabs, lettering and stamps are painted by BT.Ink at the exact size of the element
   they sit behind, so nothing is ever stretched. A skin repaints itself when its element changes size. */
(function (BT) {
  'use strict';
  const { form, blot, brush, merge, canvas, inkEdge, rnd, noise1, TAU } = BT.Ink;
  const C = { ink: '#14100f', paper: '#f3ecdc', hot: '#df3d1c', accent: '#ffc914', deep: '#0d6a72', blue: '#1729b4', red: '#d3231b', soot: '#3b332f', dim: '#b9ae9d' };
  const RARITY = { common: C.soot, uncommon: C.deep, rare: C.hot, mythical: C.accent };
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const hash = (s) => BT.util.hash(String(s)) % 90000 + 50000;

  // ---------------------------------------------------------------- painting behind an element
  const jobs = new WeakMap();
  const eye = new ResizeObserver((list) => list.forEach((e) => { const j = jobs.get(e.target); if (j) j(); }));
  /* paint(g, w, h, seed). bleed: how far it may spill over the edges. frames: 3 makes the line boil */
  function attach(el, paint, o = {}) {
    const b = o.bleed === undefined ? 8 : o.bleed, n = o.frames && !(BT.Stage && BT.Stage.calm) ? o.frames : 1, seed = o.seed === undefined ? hash((el.className || '') + (el.textContent || '')) : hash(o.seed);
    const old = el.querySelector(':scope > .skin'); if (old) old.remove();
    const box = document.createElement('span'), cv = document.createElement('canvas');
    box.className = 'skin' + (n > 1 ? ' boil' : ''); box.setAttribute('aria-hidden', 'true'); box.style.inset = -b + 'px'; box.append(cv); el.prepend(box); el.classList.add('skinned');
    let W = 0, H = 0;
    jobs.set(el, () => {
      const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; const D = dpr(), g = cv.getContext('2d'), keep = BT.Ink.boil;
      cv.width = Math.ceil((w + 2 * b) * D); cv.height = Math.ceil((h + 2 * b) * D) * n; cv.style.height = n * 100 + '%';
      for (let k = 0; k < n; k++) { BT.Ink.boil = k; g.setTransform(D, 0, 0, D, b * D, b * D + k * cv.height / n); paint(g, w, h, seed); }
      BT.Ink.boil = keep;
    });
    eye.unobserve(el); eye.observe(el);                 // an element that is watched already is not reported again, and a skin put on it a second time would never be painted
    return el;
  }

  /* a rectangle somebody cut out in a hurry */
  function cut(w, h, seed, j = 3) {
    const q = rnd(seed), r = (a) => q.range(-a, a).toFixed(1), x = (v, a) => (v + +r(a)).toFixed(1);
    return `${x(0, j)},${x(0, j)}! ${x(w * 0.36, w * 0.1)},${x(0, j * 0.5)} ${x(w, j)},${x(0, j)}! ${x(w, j * 0.4)},${x(h * 0.55, h * 0.1)} ${x(w, j)},${x(h, j)}! ${x(w * 0.6, w * 0.1)},${x(h, j * 0.5)} ${x(0, j)},${x(h, j)}! ${x(0, j * 0.4)},${x(h * 0.4, h * 0.1)}`;
  }
  const paper = (el, o = {}) => attach(el, (g, w, h, s) => {
    const f = form(cut(w, h, s, o.jitter || 3), { w: o.w || [1.4, 5.5], shade: 0.9, rough: 0.7, step: 6, seed: s });
    f.draw(g, o.fill || C.paper, o.ink || C.ink);
    if (o.lines) f.within(g, (q) => { q.fillStyle = '#c9d3d6'; for (let y = o.lines; y < h; y += 26) q.fillRect(0, y + noise1(y, s) * 0.8, w, 1.1); q.fillStyle = '#e2a79c'; q.fillRect(26, 0, 1.3, h); });
    if (o.over) f.within(g, (q) => o.over(q, w, h, s));
  }, o);
  /* one pull of a wide brush */
  function pull(g, w, h, color, seed, dry = 0.07) {
    brush(`3,${h * 0.52},${h * 0.8} ${w * 0.26},${h * 0.5 - 1},${h * 0.98} ${w * 0.72},${h * 0.5 + 1},${h * 0.96} ${w - 1},${h * 0.5 - 1},${h * 0.84}`, { rough: 2, dry, bristle: 3, step: 6, seed }).fill(g, color);
  }
  const slab = (el, color, o = {}) => attach(el, (g, w, h, s) => { if (o.under) { g.save(); g.translate(2.5, 4); pull(g, w, h, o.under, s, o.dry); g.restore(); } pull(g, w, h, color, s, o.dry); }, Object.assign({ frames: 3 }, o));
  /* black desk with a torn top edge, for sheets */
  const desk = (el, o = {}) => attach(el, (g, w, h, s) => {
    const q = rnd(s), top = []; for (let i = 0; i <= 11; i++) top.push(`${(w / 11 * i * 1.04 - w * 0.02).toFixed(1)},${(q.range(-3, 5) + (i % 3 ? 0 : 3)).toFixed(1)}${i === 0 || i === 11 ? '!' : ''}`);
    const back = top.slice().reverse(), edge = (dy, k) => top.map((p, i) => { const [x, y] = p.split(','); return `${x},${parseFloat(y) + dy + noise1(i * 1.7 + k, s) * 3}${/!$/.test(p) ? '!' : ''}`; });
    void back;
    blot([...edge(-5, 0), `${w + 12},${h + 30}!`, `-12,${h + 30}!`].join(' '), { seed: s, rough: 1.4, step: 5 }).fill(g, o.rim || C.paper);
    blot([...edge(0, 9), `${w + 12},${h + 30}!`, `-12,${h + 30}!`].join(' '), { seed: s + 1, rough: 1.6, step: 5 }).fill(g, o.fill || C.ink);
  }, Object.assign({ bleed: 14 }, o));
  /* flat splash of colour, for behind icons */
  const splash = (el, color, o = {}) => attach(el, (g, w, h, s) => {
    const q = rnd(s), p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, r = q.range(0.44, 0.56); p.push(`${(w / 2 + Math.cos(a) * r * w).toFixed(1)},${(h / 2 + Math.sin(a) * r * h).toFixed(1)}`); }
    blot(p.join(' '), { seed: s, rough: 1.6, step: 3 }).fill(g, color);
  }, Object.assign({ bleed: 6 }, o));
  /* underline or divider */
  const rule = (el, color, o = {}) => attach(el, (g, w, h, s) => brush(`0,${h / 2},2 ${w * 0.3},${h / 2 - 1},${o.w || 5} ${w * 0.7},${h / 2 + 1},${(o.w || 5) * 0.8} ${w},${h / 2},1`, { rough: 1, dry: 0.3, bristle: 1.5, seed: s }).fill(g, color), o);

  // ---------------------------------------------------------------- lettering
  let pen;
  function measure(str) { pen = pen || canvas(1, 1).getContext('2d'); pen.font = '100px Display'; let w = 0; for (const ch of String(str)) w += pen.measureText(ch).width / 100 + 0.012; return w; }
  /* brush lettering as an element that reads as plain text. max: widest it may get */
  function word(str, o = {}) {
    str = String(str); const size = Math.max(16, Math.floor(Math.min(o.size || 40, (o.max || 340) / measure(str)))), el = document.createElement(o.tag || 'span'), D = dpr();
    const pad = size * 0.22, w = measure(str) * size, h = size * 1.12, cv = canvas((w + pad * 2) * D, (h + pad * 2) * D), g = cv.getContext('2d');
    g.scale(D, D); g.translate(pad, pad + h / 2);
    if (o.shadow) BT.Type.text(g, str, size * 0.05, size * 0.07, size, o.shadow, { dry: false });
    BT.Type.text(g, str, 0, 0, size, o.color || C.paper, { dry: o.dry });
    Object.assign(cv.style, { width: w + pad * 2 + 'px', height: h + pad * 2 + 'px', margin: -pad + 'px' }); cv.setAttribute('aria-hidden', 'true');
    const t = document.createElement('span'); t.className = 'vh'; t.textContent = str; el.className = 'word ' + (o.cls || ''); el.append(t, cv);
    return el;
  }
  /* the same, broken over two lines when one would have to be small */
  function words(str, o = {}) {
    const max = o.max || 340, size = o.size || 40, parts = String(str).split(' ');
    if (measure(str) * size <= max || parts.length < 2) return word(str, o);
    let best = null, d = 1e9; for (let i = 1; i < parts.length; i++) { const a = parts.slice(0, i).join(' '), b = parts.slice(i).join(' '), w = Math.max(measure(a), measure(b)); if (w < d) { d = w; best = [a, b]; } }
    const el = document.createElement(o.tag || 'span'), z = Math.min(size, max / d); el.className = 'words'; best.forEach((s, i) => { if (i) el.append(' '); el.append(word(s, Object.assign({}, o, { size: z, tag: 'span' }))); });
    return el;
  }
  /* rubber stamp: lettering in a hand-cut ring or box, inked unevenly */
  function stamp(str, o = {}) {
    const size = o.size || 40, D = dpr(), w0 = measure(str) * size, box = o.box, w = box ? w0 + size * 0.8 : size * 1.9, h = box ? size * 1.6 : size * 1.9, col = o.color || C.red, seed = hash('stamp' + str), pad = 6, cv = canvas((w + pad * 2) * D, (h + pad * 2) * D), g = cv.getContext('2d');
    g.scale(D, D); g.translate(pad + w / 2, pad + h / 2);
    if (box) { const t = size * 0.11, x = w / 2 - t, y = h / 2 - t; merge(brush(`${-x},${-y},${t} ${x},${-y - 1},${t * 1.2}`, { seed }), brush(`${x},${-y - t / 2},${t} ${x},${y},${t * 1.1}`, { seed: seed + 1 }), brush(`${x + t / 2},${y},${t * 1.2} ${-x},${y},${t}`, { seed: seed + 2 }), brush(`${-x},${y + t / 2},${t * 1.1} ${-x},${-y - t / 2},${t * 1.2}`, { seed: seed + 3 })).fill(g, col); } else if (o.ring !== false) {
      const r = size * 0.86, p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU - 1; p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)},${(size * (0.07 + 0.04 * Math.sin(a * 2 + 1))).toFixed(1)}`); } brush(p.join(' '), { seed, rough: 0.6 }).fill(g, col);
    }
    const z = box || o.ring === false ? 1 : str.length > 1 ? 1.12 : 1.3; BT.Type.text(g, str, -w0 * z / 2, size * 0.03, size * z, col);
    g.globalCompositeOperation = 'destination-out'; const q = rnd(seed); for (let i = 0; i < w * h / 26; i++) { const x = q.range(-w / 2, w / 2), y = q.range(-h / 2, h / 2); if (noise1(x * 0.06 + 9, seed) + noise1(y * 0.07, seed + 1) + q.range(-0.5, 0.5) < 0.35) continue; g.fillRect(x, y, q.range(0.5, 1.8), q.range(0.5, 1.6)); }
    inkEdge(cv, 0.8 * D); cv.className = 'stamp'; cv.style.width = w + pad * 2 + 'px'; cv.style.height = h + pad * 2 + 'px'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label || str);
    return cv;
  }

  // ---------------------------------------------------------------- small brush signs, 32 unit box
  const SIGNS = {
    close: ['-10,-11,3 0,0,6 11,12,3', '11,-12,3 0,0,6 -10,10,2'], back: ['8,-13,3 -9,0,7! 8,13,3'], next: ['-8,-13,3 9,0,7! -8,13,3'], more: ['-9,0,3 0,1,6 10,0,3', '0,-10,3 1,0,6 0,10,3'], less: ['-10,0,3 0,1,6 10,0,3'],
    pencil: ['13,-13,7! -5,5,7.4!', '-6,6,5 -14,14,.8'], check: ['-12,1,3 -4,10,7! 13,-13,3'], lock: ['-8,-2,2.4 -8,-12,4 0,-15,4 8,-12,4 8,-2,2.4', '-11,5,13 0,4,16 11,5,13'], gear: ['-10,-8,3 11,-8,3', '-10,3,3 11,3,3', '-3,-12,5 -3,-3,5', '5,-1,5 5,8,5'],
    star: '0,-15! 4.6,-4.6! 15,-4.4! 6.8,2.6! 10,13.4! .4,7.4! -9.4,13.8! -6.4,2.4! -15,-4! -4.4,-4.8!', roll: ['-13,-3,2 -9,-11,5 1,-13,6 11,-7,4', '13,-15,2 12,-5,5! 1,-6,2', '13,3,2 9,11,5 -1,13,6 -11,7,4', '-13,15,2 -12,5,5! -1,6,2'], book: ['-12,-10,3 -12,11,4', '-12,-10,3 0,-7,4 12,-10,3', '12,-10,3 12,11,4', '-12,11,3 0,13,5 12,11,3', '0,-7,2 0,13,3'],
  };
  const signs = {};
  function sign(name, size = 26, color = C.paper) {
    const D = dpr(), cv = canvas(size * D, size * D), g = cv.getContext('2d'), s = signs[name] = signs[name] || (typeof SIGNS[name] === 'string' ? blot(SIGNS[name], { seed: 60300, rough: 0.6, step: 2 }) : merge(...SIGNS[name].map((q, i) => brush(q, { seed: 60100 + i + name.length * 7, rough: 0.7, step: 2 }))));
    g.scale(size / 32 * D, size / 32 * D); g.translate(16, 16); s.fill(g, color); cv.className = 'sign'; cv.style.width = cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true');
    return cv;
  }

  // ---------------------------------------------------------------- the picture of a trinket
  /* a wrapped candy with an ink line round it, so it holds on black, yellow or paper */
  function candy(size) {
    const D = dpr(), w = size * 1.25 * D, hh = size * D, raw = canvas(w, hh), back = canvas(w, hh), cv = canvas(w, hh), g = cv.getContext('2d'), s = size / 72 * D;
    [[raw, { pale: '#f9ebd0', hot: C.hot, ink: C.ink }], [back, { pale: C.ink, hot: C.ink, ink: C.ink }]].forEach(([c, p]) => { const q = c.getContext('2d'); q.scale(s, s); q.translate(45, 36); BT.Hud.paintCandy(q, p); });
    for (let i = 0; i < 12; i++) g.drawImage(back, Math.cos(i / 12 * TAU) * 1.5 * D, Math.sin(i / 12 * TAU) * 1.5 * D); g.drawImage(raw, 0, 0);
    cv.className = 'candy'; cv.style.width = size * 1.25 + 'px'; cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv;
  }
  function pic(id, size, o = {}) {
    if (BT.Icons && (!BT.IconArt || BT.IconArt[id])) { const im = BT.Icons.img(id, size, Object.assign({ palette: 'color' }, o)); im.alt = ''; im.draggable = false; return im; }
    const t = BT.Rules && BT.Rules.TRINKETS[id], cv = canvas(size * dpr(), size * dpr()), g = cv.getContext('2d'); g.scale(dpr(), dpr());
    BT.Type.text(g, (t ? t.name : id)[0].toUpperCase(), size / 2, size / 2, size * 0.8, o.spent ? C.soot : C.paper, { align: 'center' }); cv.style.width = cv.style.height = size + 'px'; cv.className = 'initial'; cv.setAttribute('aria-hidden', 'true');
    return cv;
  }

  /* Whatever is behind a sheet is pushed back into the night with a dry brush, like the edges of the map: black, and scratched open again in short pulls. Every pull has a few hairs, and they swell, run
     dry and end where they like. A tile that fits to itself on all four sides, 264 pixels wide (game.css: .hatch) */
  function hatchTile() {
    const T = 264, D = dpr(), cv = canvas(T * D, T * D), g = cv.getContext('2d'), q = rnd(612), n = 7; g.scale(D, D); g.fillStyle = C.ink; g.fillRect(0, 0, T, T); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) + 0.5 + q.range(-0.45, 0.45)) * T / n, y = (Math.floor(i / n) + 0.5 + q.range(-0.45, 0.45)) * T / n, a = -0.8 + q.range(-0.13, 0.13), c = Math.cos(a), s = Math.sin(a), L = q.range(24, 74), hairs = 2 + (q() * 4.6 | 0), bow = q.range(-5, 5), apart = q.range(3.6, 5.6), path = new Path2D();
      for (let k = 0; k < hairs; k++) {
        const v = (k - (hairs - 1) / 2) * apart, from = -L / 2 + q.range(-13, 13), to = L / 2 + q.range(-17, 17), fat = q.range(0.5, 1.45), N = 7, up = [], down = []; if (to - from < 10) continue;
        for (let j = 0; j <= N; j++) { const t = j / N, u = lerp2(from, to, t), z = v + bow * Math.sin(t * Math.PI) + noise1(u * 0.06, 90 + i * 9 + k) * 0.9, h = Math.max(0.12, fat * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.7) * (1 + 0.5 * noise1(u * 0.11, 40 + i + k * 7))); up.push([x + u * c - (z - h) * s, y + u * s + (z - h) * c]); down.push([x + u * c - (z + h) * s, y + u * s + (z + h) * c]); }
        up.concat(down.reverse()).forEach(([X, Y], j) => (j ? path.lineTo(X, Y) : path.moveTo(X, Y))); path.closePath();
      }
      for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { if (x + dx < -70 || x + dx > T + 70 || y + dy < -70 || y + dy > T + 70) continue; g.save(); g.translate(dx, dy); g.fill(path); g.restore(); }
    }
    return cv.toDataURL();
  }
  const lerp2 = (a, b, t) => a + (b - a) * t;

  // ---------------------------------------------------------------- words that explain themselves
  /* Every word of the glossary (R.WORDS.glossary) in el can be touched after this, and so can everything with data-style on it: a yellow note says in one sentence what it is. Not inside of buttons, those
     have something else to do. The sentences stand in rules/words.js and nowhere else */
  let ready = false, note = null, noteBy = null;
  const W = () => (BT.Rules && BT.Rules.WORDS) || {}, node = (cls, text) => { const e = document.createElement('div'); e.className = cls; if (text) e.textContent = text; return e; };
  function gloss(el) {
    if (!el || !W().known) return el; listen(); if (el.closest('button')) return el; const walk = document.createTreeWalker(el, 4), nodes = [], at = []; for (let n; (n = walk.nextNode());) nodes.push([n, n.data.length]);
    const all = nodes.map(([n]) => n.data).join(''), re = /\S+/g; for (let m; (m = re.exec(all));) at.push([m.index, m[0]]); let s = 0; nodes.forEach((n) => { n.push(s); s += n[1]; });
    W().known(all).reverse().forEach((q) => {
      const a = at[q.from][0] + /^[^\w+]*/.exec(at[q.from][1])[0].length, z = at[q.to], b = z[0] + z[1].length - /[^\w%]*$/.exec(z[1])[0].length; let first = true;
      nodes.forEach(([n, len, s0]) => { const x = Math.max(a, s0) - s0, y = Math.min(b, s0 + len) - s0; if (y <= x || x >= n.data.length) return; const r = x ? n.splitText(x) : n, k = document.createElement('span'); if (y - x < r.data.length) r.splitText(y - x); k.className = 'kw' + (q.loud ? ' loud' : ''); k.dataset.w = q.id; if (first) { k.tabIndex = 0; k.setAttribute('role', 'button'); } first = false; r.replaceWith(k); k.append(r); });
    });
    return el;
  }
  function listen() {
    if (ready) return; ready = true; const c = canvas(120, 7), g = c.getContext('2d'); brush('1,3,1 40,2.6,3 84,3.4,2.4 119,2.8,1', { rough: 0.6, seed: 6120, step: 3 }).fill(g, C.blue); document.documentElement.style.setProperty('--kw', `url(${c.toDataURL()})`);
    const said = (e) => { const k = e.target.closest && (e.target.closest('.kw, [data-style]') || e.target.closest('[data-plain]')); if (!k || k.closest('button') || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.stopPropagation(); e.preventDefault(); if (noteBy === k) { hush(); return; } const G = (W().glossary || {})[k.dataset.w], t = (BT.Rules.STYLES || {})[k.dataset.style]; if (t) tell({ sign: k.dataset.style, head: t.name, text: t.text, small: (W().desk || {}).same }, k); else if (G) tell({ head: G.name, text: G.say }, k); else if (k.dataset.plain) { const [kind, id] = k.dataset.plain.split(':'), q = BT.Rules.thing(id, kind) || {}; tell({ text: W().plainOf(id, kind), joke: q.flavor }, k); } };
    document.addEventListener('click', said, true); document.addEventListener('keydown', said, true); document.addEventListener('pointerdown', (e) => { if (note && !(e.target.closest && e.target.closest('.kw, [data-style], [data-plain]') === noteBy)) hush(); }, true);
  }
  const hush = () => { const n = note; note = noteBy = null; if (!n) return; n.classList.add('gone'); setTimeout(() => n.remove(), 160); };
  /* a yellow note held up over the paper that was touched, until the next touch. o: {sign: a style, head, text, small, joke} */
  function tell(o, by) {
    hush(); listen(); const host = (by && by.closest('.layer')) || document.getElementById('ui'); if (!host) return; const el = node('tellme'), line = (s) => (W().curly ? W().curly(s) : s); noteBy = by || null; note = el; el.setAttribute('role', 'status');
    if (o.head) { const hd = node('hd'); if (o.sign && BT.Icons && BT.Icons.has('style_' + o.sign)) hd.append(BT.Icons.img('style_' + o.sign, 27, { palette: 'color' })); hd.append(node('', line(o.head))); el.append(hd); } el.append(node('tx', line(o.text))); if (o.small) el.append(node('sm', line(o.small))); if (o.joke) el.append(node('jk', line(o.joke)));
    host.append(el); if (BT.Paper) BT.Paper.skin(el, 'sticky', { seed: o.text, curl: false }); else paper(el, { fill: C.accent, seed: o.text }); const r0 = host.getBoundingClientRect(), box = by && by.closest('.scrap, .slip, .leaf, .tell, .story'), r = box && box.getBoundingClientRect(), hh = el.offsetHeight, top = r ? r.top - r0.top - hh - 9 : 6; el.style.top = (top > 3 ? top : r && r.bottom - r0.top + hh + 12 < r0.height ? r.bottom - r0.top + 9 : 6) + 'px'; if (BT.UI && BT.UI.live) BT.UI.live((o.head ? o.head + '. ' : '') + o.text); if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx('card_hover');
  }

  BT.Skin = { gloss, tell, hush, C, RARITY, attach, paper, slab, desk, splash, rule, word, words, stamp, sign, pic, candy, pull, cut, measure, hatchTile, dpr };
})(window.BT = window.BT || {});
