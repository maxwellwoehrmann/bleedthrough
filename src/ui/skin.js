/* TIC TAC GO: BT.Skin, the inked look of everything that is HTML.
   Papers, brush slabs, lettering and stamps are painted by BT.Ink at the exact size of the element
   they sit behind, so nothing is ever stretched. A skin repaints itself when its element changes size. */
(function (BT) {
  'use strict';
  const { form, blot, brush, merge, canvas, drop, inkEdge, rnd, noise1, lerp, TAU } = BT.Ink;
  const C = { ink: '#14100f', paper: '#fffaf0', hot: '#d3231b', accent: '#ffc914', deep: '#14837a', blue: '#1729b4', red: '#d3231b', soot: '#3b332f', dim: '#b9ae9d' };
  const dpr = () => (BT.Stage && BT.Stage.grain ? BT.Stage.grain() : Math.min(2, window.devicePixelRatio || 1));
  /* where something is and where a finger is, in the units of #ui: when the phone lies across all of it is drawn larger (BT.Stage.ui), and the browser answers in pixels of the glass */
  const large = () => (BT.Stage && BT.Stage.ui && BT.Stage.ui.scale) || 1, rect = (el) => { const r = el.getBoundingClientRect(), z = seen(); return z === 1 ? r : { left: r.left / z, top: r.top / z, right: r.right / z, bottom: r.bottom / z, width: r.width / z, height: r.height / z }; }, spot = (e) => ({ x: e.clientX / large(), y: e.clientY / large() });
  /* by how much an answer of getBoundingClientRect is larger than these units. Where the box is larger by zoom (.zoomed, only WebKit) some answer in pixels of the glass and some in the units themselves, so one box of 100 is asked */
  let asked = 0; const seen = () => {
    const z = large(); if (z === 1 || !document.documentElement.classList.contains('zoomed')) return z; if (asked) return asked > 1 ? z : 1;
    const b = document.createElement('i'); b.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:1px;visibility:hidden;zoom:2'; document.body.append(b); asked = b.getBoundingClientRect().width / 100; b.remove(); return asked > 1 ? z : 1;
  };
  const hash = (s) => BT.util.hash(String(s)) % 90000 + 50000;

  // ---------------------------------------------------------------- painted once, and again if it has to be
  /* A small picture that is painted once and then only stands there. How it is painted stays with it (cv.again), on the element and nowhere else: whatever is thrown away is gone. A laptop that has slept gives every canvas back empty
     (Stage.lost), and then everything that hangs in the document is painted again where it stands. No page has to be built anew for that, so nothing is lost that somebody has typed, touched or scrolled to */
  function stay(cv, paint) {
    const mine = BT.Ink.boil; cv.again = () => { if (!cv.width) return; const keep = BT.Ink.boil; BT.Ink.boil = mine; cv.width = cv.width; try { paint(cv.getContext('2d')); } finally { BT.Ink.boil = keep; } }; paint(cv.getContext('2d')); return cv;
  }

  // ---------------------------------------------------------------- coming and going
  /* Something leaves with a movement out of the stylesheet, and is taken off the page when that movement is over and not so many milliseconds after it began. Safari begins it one or two pictures late, and much later if whatever comes next is just being painted:
     taken off by the clock a sheet was gone when it had hardly moved. moves: whoever moves. ms: how long to wait where nobody does, or where nobody can say. then: what has to happen after it. over(moves, ms) is only the waiting */
  const over = (moves, ms) => new Promise((ok) => {
    const list = ms && moves[0].getAnimations ? [].concat(...moves.map((q) => q.getAnimations())).filter((a) => a.finished && a.effect && a.effect.getComputedTiming().endTime < 2000) : []; setTimeout(ok, list.length ? ms + 900 : ms);
    if (list.length) requestAnimationFrame(() => { list.forEach((a) => { if (a.currentTime > 40) a.currentTime = 0; }); Promise.all(list.map((a) => a.finished)).then(ok, ok); });      // the first picture that shows any of it shows its beginning, however long that picture took: nobody has seen anything of it yet
  });
  const off = (el, moves = [el], ms = 220, then) => { over(moves, ms).then(() => { el.remove(); if (then) then(); }); };
  /* The clock of a picture that moves by itself, the way the stage has one: pace()(now) says how many milliseconds have gone by since the last call. A single late picture counts for 50 at most, so nothing jumps over the best part of itself; where all of them
     lie far apart it keeps up, and shows fewer of them. The first call says 0: it begins when it is seen, and not when somebody has thought of it */
  const pace = () => { let was = 0, usual = 17; return (now) => { const gap = was ? Math.max(0, now - was) : 0, most = Math.min(140, Math.max(50, usual * 1.5)); if (was) usual += (Math.min(200, gap) - usual) * 0.3; was = now; return Math.min(gap, most); }; };

  // ---------------------------------------------------------------- painting behind an element
  const jobs = new WeakMap();
  const eye = new ResizeObserver((list) => list.forEach((e) => { const j = jobs.get(e.target); if (j) j(); }));
  /* paint(g, w, h, seed). bleed: how far it may spill over the edges. frames: 3 makes the line boil. turns: it looks different when the phone lies across, or for the other thumb */
  function attach(el, paint, o = {}) {
    const b = o.bleed === undefined ? 8 : o.bleed, n = o.frames && !(BT.Stage && BT.Stage.calm) ? o.frames : 1, seed = o.seed === undefined ? hash((el.className || '') + (el.textContent || '')) : hash(o.seed);
    const old = el.querySelector(':scope > .skin'); if (old) old.remove();
    const box = document.createElement('span'), cv = canvas(1, 1);
    box.className = 'skin' + (n > 1 ? ' boil' : ''); box.setAttribute('aria-hidden', 'true'); box.style.inset = -b + 'px'; box.append(cv); el.prepend(box); el.classList.add('skinned');
    let W = 0, H = 0, how = '', era = 0;      // era: painted before or after every picture was lost. What was hidden then is painted when it is seen again
    jobs.set(el, (again) => {
      const w = el.offsetWidth, h = el.offsetHeight, D = dpr(), v = o.turns && BT.Stage && BT.Stage.view, how1 = D + (v ? v.side + ' ' + v.flip : ''), era1 = (BT.Stage && BT.Stage.epoch) || 0; if (!w || !h || (era === era1 && w === W && h === H && (!again || how === how1))) return;
      W = w; H = h; how = how1; era = era1; const g = cv.getContext('2d'), keep = BT.Ink.boil;
      cv.width = Math.ceil((w + 2 * b) * D); cv.height = Math.ceil((h + 2 * b) * D) * n; cv.style.height = n * 100 + '%';
      for (let k = 0; k < n; k++) { BT.Ink.boil = k; g.setTransform(D, 0, 0, D, b * D, b * D + k * cv.height / n); paint(g, w, h, seed); }
      BT.Ink.boil = keep;
    });
    eye.unobserve(el); eye.observe(el);                 // an element that is watched already is not reported again, and a skin put on it a second time would never be painted
    return el;
  }

  /* Every picture has come back empty. This is asked after everybody has thrown away what he had kept (Stage.onResize) and before any sheet hears of it */
  const anew = () => { if (ready) line(); Object.keys(pens).forEach((k) => { delete pens[k]; }); document.querySelectorAll('.skinned, canvas').forEach((el) => { const j = el.tagName === 'CANVAS' ? el.again : jobs.get(el); try { if (j) j(); } catch (e) { console.error('a picture that can not be painted again', e); } }); };      // (the line under a word and the marker behind a name are pictures as well: one that was made while nothing took any ink would stay empty)
  /* and across everything is drawn larger: whatever has kept its size is painted again as fine as it has to be now */
  if (BT.Stage && BT.Stage.onTurn) BT.Stage.onTurn((v, was, lost) => (lost ? anew() : requestAnimationFrame(() => { document.querySelectorAll('.skinned').forEach((el) => { const j = jobs.get(el); if (j) j('turned'); }); if (note) { if (noteBy && !noteBy.isConnected) hush(); else { if (noteBy && noteBy.closest('.scroll')) noteBy.scrollIntoView({ block: 'nearest' }); hang(); } } })));

  /* a rectangle somebody has cut out with a knife: four straight sides, no two of them quite parallel */
  function cut(w, h, seed, j = 3) {
    const q = rnd(seed), r = (v, a) => (v + q.range(-a, a)).toFixed(1), k = Math.min(j, 1 + h * 0.05); return `${r(0, k)},${r(0, k)}! ${r(w, k)},${r(0, k)}! ${r(w, k)},${r(h, k)}! ${r(0, k)},${r(h, k)}!`;
  }
  const paper = (el, o = {}) => attach(el, (g, w, h, s) => {
    const f = form(cut(w, h, s, o.jitter || 3), { w: o.w || [1.4, 5.5], shade: 0.9, rough: 0.7, step: 6, seed: s });
    f.draw(g, o.fill || C.paper, o.ink || C.ink);
    if (o.lines) f.within(g, (q) => { q.fillStyle = '#c9d3d6'; for (let y = o.lines; y < h; y += 26) q.fillRect(0, y + noise1(y, s) * 0.8, w, 1.1); q.fillStyle = '#e2a79c'; q.fillRect(26, 0, 1.3, h); });
    if (o.over) f.within(g, (q) => o.over(q, w, h, s));
  }, o);
  /* a button: one strip of coloured paper, torn off at both ends and wider at the bottom on one side (src/gfx/paper.js, strip), with its own thickness under it. What is small has no room for fibres: that is only cut */
  const darker = (c, k = 0.62) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function ripped(g, w, h, color, seed, o = {}) { const P = BT.Paper, s = P.strip(color, w, h, { seed: seed % 9973, side: o.side, core: o.core, tip: o.tip, D: dpr() }); if (o.edge) { g.save(); g.translate(w / 2 + (o.edge[2] || 0), h / 2 + o.edge[1]); g.fillStyle = o.edge[0]; g.fill(s.path); g.restore(); } s.draw(g, w / 2, h / 2, { shadow: false }); s.free(); }
  /* any sheet of plain coloured paper with torn edges behind an element: o {fill, seed, side, core, edge: [its thickness: colour, how far down, how far to the side]} */
  const tear = (el, o = {}) => attach(el, (g, w, h, s) => (BT.Paper ? ripped(g, w, h, o.fill || C.paper, s, Object.assign({ side: ['torn', 'nick', 'torn', 'nick'] }, o)) : pull(g, w, h, o.fill || C.paper, s)), o);
  function pull(g, w, h, color, seed) {
    const q = rnd(seed), r = (a) => q.range(0, a), k = Math.min(5, 1.5 + h * 0.06); g.beginPath(); [[r(k), r(k)], [w - r(k), r(k) * 0.6], [w - r(k) * 0.5, h - r(k)], [r(k) * 0.6, h - r(k) * 0.4]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = color; g.fill();
  }
  /* (black on a picture is the label a heading stands on, and its words begin right at the edge: that one is only cut) */
  const slab = (el, color, o = {}) => attach(el, (g, w, h, s) => { if (BT.Paper && h > 30 && w > 60 && /^#[0-9a-f]{6}$/i.test(color)) { const bright = color === C.accent; ripped(g, w, h, color, s, { edge: o.under ? [o.under, 4, 2.5] : [bright ? '#a87a00' : darker(color), 4], tip: bright ? '#b8890088' : null, core: bright ? '#fff3b8' : null, side: color === C.ink ? ['soft', 'soft', 'soft', 'soft'] : null }); return; } if (o.under) { g.save(); g.translate(2.5, 4); pull(g, w, h, o.under, s); g.restore(); } pull(g, w, h, color, s); }, Object.assign({}, o, { frames: 1 }));
  /* the black desk comes up over whatever was there: its far edge is one slanted cut with a step in it. Across one can see more of its edges: it stands in the middle and comes up from below, or (.small) it lies there all by itself, or (.drawer) it is
     pulled out of the side where the thumb is, and that one cut runs from top to bottom */
  const lying = (el, w, h, q) => {
    const at = (el.closest('.layer') || el).classList, e = () => q.range(-3, 3); if (at.contains('drawer')) { const a = h * q.range(0.2, 0.34), b = h * q.range(0.62, 0.8), x = [q.range(0, 4), q.range(-6, -3), q.range(3, 7), q.range(-5, -1), q.range(2, 6)], P = [[x[0], -14], [x[1], a], [x[2], a + 15], [x[3], b], [x[4], h + 14], [w + 14, h + 14], [w + 14, -14]]; return BT.Stage.view.flip ? P.map(([X, y]) => [w - X, y]).reverse() : P; }
    const a = w * q.range(0.24, 0.4), low = at.contains('small'), top = [[e() - 3, e()], [a, q.range(-6, -2)], [a + 16, q.range(1, 5)], [w * q.range(0.6, 0.8), q.range(-5, -1)], [w + 3 + e(), e()]]; return top.concat(low ? [[w + 1 + e(), h + e()], [w * 0.5, h + e() + 2], [e() - 1, h + e()]] : [[w + 8, h + 30], [-8, h + 30]]);
  };
  const desk = (el, o = {}) => attach(el, (g, w, h, s) => {
    const wood = () => { if (o.fill || !BT.UI || !BT.UI.dusk) return; g.save(); g.clip(); BT.UI.dusk(g, w, h, { seed: o.seed, y: 0.2, room: o.room }); g.restore(); };      // black boards with scratches in them (src/ui/desk.js), as soon as that file is there
    if (BT.Stage && BT.Stage.view && BT.Stage.view.side) { const P = lying(el, w, h, rnd(s)), draw = (c) => { g.beginPath(); P.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = g.strokeStyle = c; }; g.lineJoin = 'miter'; g.miterLimit = 3; draw(o.rim || C.paper); g.lineWidth = 9; g.stroke(); draw(o.fill || C.ink); g.fill(); wood(); return; }
    const q = rnd(s), a = w * q.range(0.24, 0.4), b = w * q.range(0.6, 0.8), y = [q.range(-2, 3), q.range(-6, -2), q.range(1, 5), q.range(-5, -1), q.range(0, 4)], top = [[-14, y[0]], [a, y[1]], [a + 16, y[2]], [b, y[3]], [w + 14, y[4]]];
    for (const [dy, c] of [[-4.5, o.rim || C.paper], [0, o.fill || C.ink]]) { g.beginPath(); top.forEach(([x, v], i) => g.lineTo(x, v + dy * (1 + 0.35 * (i % 2)))); g.lineTo(w + 14, h + 30); g.lineTo(-14, h + 30); g.closePath(); g.fillStyle = c; g.fill(); } wood();
  }, Object.assign({ bleed: 14, turns: true }, o));
  /* flat splash of colour, for behind icons */
  const splash = (el, color, o = {}) => attach(el, (g, w, h, s) => {
    const q = rnd(s), p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, r = q.range(0.44, 0.56); p.push(`${(w / 2 + Math.cos(a) * r * w).toFixed(1)},${(h / 2 + Math.sin(a) * r * h).toFixed(1)}!`); }
    blot(p.join(' '), { seed: s, step: 3 }).fill(g, color);
  }, Object.assign({ bleed: 6 }, o));
  /* underline or divider: a blade, lying down */
  const rule = (el, color, o = {}) => attach(el, (g, w, h) => { const k = (o.w || 5) * 0.4, y = h / 2; g.beginPath(); [[0, y], [w * 0.2, y - k], [w, y - k * 0.2], [w * 0.3, y + k]].forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.fillStyle = color; g.fill(); }, o);

  // ---------------------------------------------------------------- lettering
  let pen;
  function measure(str) { pen = pen || canvas(1, 1).getContext('2d'); pen.font = '100px Thick'; let w = 0; for (const ch of String(str)) w += pen.measureText(ch).width / 100 + 0.012; return w; }
  /* brush lettering as an element that reads as plain text. max: widest it may get */
  function word(str, o = {}) {
    str = String(str); const size = Math.max(16, Math.floor(Math.min(o.size || 40, (o.max || 340) / measure(str)))), el = document.createElement(o.tag || 'span'), D = dpr();
    const pad = size * 0.27, w = measure(str) * size, h = size * 1.12, cv = canvas((w + pad * 2) * D, (h + pad * 2) * D);
    stay(cv, (g) => { g.scale(D, D); g.translate(pad, pad + h / 2); if (o.shadow) BT.Type.text(g, str, size * 0.05, size * 0.07, size, o.shadow, { dry: false }); BT.Type.text(g, str, 0, 0, size, o.color || C.paper, { dry: o.dry }); });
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
    const size = o.size || 40, D = dpr(), w0 = measure(str) * size, box = o.box, w = box ? w0 + size * 0.8 : size * 1.9, h = box ? size * 1.6 : size * 1.9, col = o.color || C.red, seed = hash('stamp' + str), pad = 6, cv = canvas((w + pad * 2) * D, (h + pad * 2) * D);
    stay(cv, (g) => {
      g.scale(D, D); g.translate(pad + w / 2, pad + h / 2);
      if (box) { const t = size * 0.11, x = w / 2 - t, y = h / 2 - t; merge(brush(`${-x},${-y},${t} ${x},${-y - 1},${t * 1.2}`, { seed }), brush(`${x},${-y - t / 2},${t} ${x},${y},${t * 1.1}`, { seed: seed + 1 }), brush(`${x + t / 2},${y},${t * 1.2} ${-x},${y},${t}`, { seed: seed + 2 }), brush(`${-x},${y + t / 2},${t * 1.1} ${-x},${-y - t / 2},${t * 1.2}`, { seed: seed + 3 })).fill(g, col); } else if (o.ring !== false) {
        const r = size * 0.86, p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU - 1; p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)},${(size * (0.07 + 0.04 * Math.sin(a * 2 + 1))).toFixed(1)}`); } brush(p.join(' '), { seed, rough: 0.6 }).fill(g, col);
      }
      const z = box || o.ring === false ? 1 : str.length > 1 ? 1.12 : 1.3; BT.Type.text(g, str, -w0 * z / 2, size * 0.03, size * z, col);
    });
    cv.className = 'stamp'; cv.style.width = w + pad * 2 + 'px'; cv.style.height = h + pad * 2 + 'px'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label || str);
    return cv;
  }

  // ---------------------------------------------------------------- small brush signs, 32 unit box
  const SIGNS = {
    close: ['-10,-11,3 0,0,6 11,12,3', '11,-12,3 0,0,6 -10,10,2'], back: ['8,-13,3 -9,0,7! 8,13,3'], next: ['-8,-13,3 9,0,7! -8,13,3'], more: ['-9,0,3 0,1,6 10,0,3', '0,-10,3 1,0,6 0,10,3'], less: ['-10,0,3 0,1,6 10,0,3'],
    pencil: ['13,-13,7! -5,5,7.4!', '-6,6,5 -14,14,.8'], check: ['-12,1,3 -4,10,7! 13,-13,3'], lock: ['-8,0,2.4 -8,-10,4 0,-13,4 8,-10,4 8,0,2.4', '-11,7,13 0,6,16 11,7,13'], gear: ['-10,-8,3 11,-8,3', '-10,3,3 11,3,3', '-3,-12,5 -3,-3,5', '5,-1,5 5,8,5'],
    star: '0,-15! 4.6,-4.6! 15,-4.4! 6.8,2.6! 10,13.4! .4,7.4! -9.4,13.8! -6.4,2.4! -15,-4! -4.4,-4.8!', roll: ['-13,-3,2 -9,-10,5 1,-12,6 11,-6,4', '13,-14,2 12,-4,5! 1,-5,2', '13,3,2 9,10,5 -1,12,6 -11,6,4', '-13,14,2 -12,4,5! -1,5,2'], book: ['-12,-10,3 -12,11,4', '-12,-10,3 0,-7,4 12,-10,3', '12,-10,3 12,11,4', '-12,11,3 0,13,5 12,11,3', '0,-7,2 0,13,3'],
  };
  const signs = {};
  function sign(name, size = 26, color = C.paper) {
    const D = dpr(), cv = canvas(size * D, size * D), s = signs[name] = signs[name] || (typeof SIGNS[name] === 'string' ? blot(SIGNS[name], { seed: 60300, rough: 0.6, step: 2 }) : merge(...SIGNS[name].map((q, i) => brush(q, { seed: 60100 + i + name.length * 7, rough: 0.7, step: 2 }))));
    stay(cv, (g) => { g.scale(size / 32 * D, size / 32 * D); g.translate(16, 16); s.fill(g, color); }); cv.className = 'sign'; cv.style.width = cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true');
    return cv;
  }

  // ---------------------------------------------------------------- the picture of a trinket
  /* a wrapped candy with an ink line round it, so it holds on black, yellow or paper */
  function candy(size) {
    const D = dpr(), w = size * 1.25 * D, hh = size * D, cv = canvas(w, hh), s = Math.min(size / 72, (size * 0.625 - 1.9) / 41.5) * D;      // (a small one has the same line round it, and that has to fit as well)
    stay(cv, (g) => {
      const raw = canvas(w, hh), back = canvas(w, hh); [[raw, { pale: '#f9ebd0', hot: C.hot, ink: C.ink }], [back, { pale: C.ink, hot: C.ink, ink: C.ink }]].forEach(([c, p]) => { const q = c.getContext('2d'); q.translate(w / 2, hh / 2); q.scale(s, s); BT.Hud.paintCandy(q, p); });
      for (let i = 0; i < 12; i++) g.drawImage(back, Math.cos(i / 12 * TAU) * 1.5 * D, Math.sin(i / 12 * TAU) * 1.5 * D); g.drawImage(raw, 0, 0); drop(raw, back);
    });
    cv.className = 'candy'; cv.style.width = size * 1.25 + 'px'; cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv;
  }
  function pic(id, size, o = {}) {
    if (BT.Icons && (!BT.IconArt || BT.IconArt[id])) { const im = BT.Icons.img(id, size, Object.assign({ palette: 'color' }, o)); im.alt = ''; im.draggable = false; return im; }
    const t = BT.Rules && BT.Rules.TRINKETS[id], D = dpr(), cv = canvas(size * D, size * D);
    stay(cv, (g) => { g.scale(D, D); BT.Type.text(g, (t ? t.name : id)[0].toUpperCase(), size / 2, size / 2, size * 0.8, o.spent ? C.soot : C.paper, { align: 'center' }); }); cv.style.width = cv.style.height = size + 'px'; cv.className = 'initial'; cv.setAttribute('aria-hidden', 'true');
    return cv;
  }

  // ---------------------------------------------------------------- words that explain themselves
  /* Every word of the glossary (R.WORDS.glossary) in el can be touched after this: a note says in one sentence what it is. The ones a knickknack can be about have a lettering of their own (BT.Type.KEYS). Not inside of buttons, those
     have something else to do. The sentences stand in rules/words.js and nowhere else */
  let ready = false, note = null, noteBy = null;
  const W = () => (BT.Rules && BT.Rules.WORDS) || {}, node = (cls, text) => { const e = document.createElement('div'); e.className = cls; if (text) e.textContent = text; return e; };
  /* quiet: only the lettering, nothing to touch */
  function gloss(el, quiet) {
    if (!el || !W().known) return el; listen(); if (el.closest('button')) return el; const walk = document.createTreeWalker(el, 4), nodes = [], at = []; for (let n; (n = walk.nextNode());) nodes.push([n, n.data.length]);
    const all = nodes.map(([n]) => n.data).join(''), re = /\S+/g; for (let m; (m = re.exec(all));) at.push([m.index, m[0]]); let s = 0; nodes.forEach((n) => { n.push(s); s += n[1]; });
    W().known(all).reverse().forEach((q) => {
      const a = at[q.from][0] + /^[^\w+]*/.exec(at[q.from][1])[0].length, z = at[q.to], b = z[0] + z[1].length - /[^\w%!]*$/.exec(z[1])[0].length; let first = true;
      nodes.forEach(([n, len, s0]) => { const x = Math.max(a, s0) - s0, y = Math.min(b, s0 + len) - s0; if (y <= x || x >= n.data.length) return; const r = x ? n.splitText(x) : n, k = document.createElement('span'); if (y - x < r.data.length) r.splitText(y - x); k.className = (quiet ? '' : 'kw') + (q.key ? ' key k-' + q.key : q.loud && !quiet ? ' loud' : ''); if (!quiet) k.dataset.w = q.id; if (first && !quiet) { k.tabIndex = 0; k.setAttribute('role', 'button'); } first = false; r.replaceWith(k); k.append(r); });
    });
    return el;
  }
  const line = () => { const c = canvas(120, 7); brush('1,3,1 40,2.6,3 84,3.4,2.4 119,2.8,1', { rough: 0.6, seed: 6120, step: 3 }).fill(c.getContext('2d'), C.blue); document.documentElement.style.setProperty('--kw', `url(${c.toDataURL()})`); drop(c); };
  function listen() {
    if (ready) return; ready = true; line(); setTimeout(ahead, 400);
    const T = (BT.Type || {}).KEYS || {}, st = document.createElement('style'); st.textContent = '.key { white-space: nowrap; line-height: 0; }' + Object.keys(T).map((k) => { const q = T[k], on = q.on === 'lamp' ? (c) => `background: radial-gradient(closest-side, ${BT.Type.GLOW}) center / 100% 1.12em no-repeat, linear-gradient(${c}, ${c}) center / 100% 1.12em no-repeat; border-radius: .4em; padding: 0 ${q.w}em; margin: 0;` : q.on ? (c) => `background: linear-gradient(${c}, ${c}) center ${q.on === 'marker' ? '60%' : '52%'} / 100% ${q.on === 'marker' ? '.76em' : q.on === 'puddle' ? '1.3em' : '1.12em'} no-repeat;${q.on === 'puddle' ? ' border-radius: .62em .5em .66em .46em;' : ''} padding-left: ${q.w}em; padding-right: ${q.w}em; margin-left: 0; margin-right: 0;` : () => ''; return `.k-${k} { font-family: ${q.font}; font-size: ${q.z}em; color: ${q.c}; ${on(q.chip)} } .dusk .k-${k} { color: ${q.n}; ${q.on ? on(q.night) : ''} }`; }).join('\n'); document.head.append(st);
    const said = (e) => { const k = e.target.closest && (e.target.closest('.kw') || e.target.closest('[data-plain]')); if (!k || k.closest('button') || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.stopPropagation(); e.preventDefault(); if (noteBy === k) { hush(); return; } const G = (W().glossary || {})[k.dataset.w]; if (G) tell({ head: G.name, text: G.say }, k); else if (k.dataset.plain) { const [kind, id] = k.dataset.plain.split(':'), q = BT.Rules.thing(id, kind) || {}; tell({ text: W().plainOf(id, kind), joke: q.flavor }, k); } };
    document.addEventListener('click', said, true); document.addEventListener('keydown', said, true); document.addEventListener('pointerdown', (e) => { if (note && !(e.target.closest && e.target.closest('.kw, [data-plain]') === noteBy)) hush(); }, true);
  }
  const hush = () => { const n = note; note = noteBy = null; if (!n) return; n.classList.add('gone'); off(n, [n], 160); };
  /* where it hangs: over the paper with that word on it, as wide as the glass. Across the papers are as high as the glass and the glass is wide: there it hangs over the word itself, or under it, and is as wide as a note */
  function hang() {
    const el = note, by = noteBy, host = el.parentElement, r0 = rect(host), V = BT.Stage && BT.Stage.ui, hh = () => el.offsetHeight; if (V && V.side) {
      const q = V.safe, w = Math.min(420, r0.width - q.left - q.right - 20), r = by && rect(by); Object.assign(el.style, { width: w + 'px', right: 'auto', left: (r ? Math.max(q.left + 10, Math.min(r0.width - q.right - 10 - w, r.left - r0.left + r.width / 2 - w / 2)) : (r0.width - w) / 2) + 'px' });
      const h = hh(), top = r ? r.top - r0.top - h - 10 : 6; el.style.top = Math.min(top > q.top + 3 ? top : r && r.bottom - r0.top + h + 14 < r0.height - q.bottom ? r.bottom - r0.top + 11 : q.top + 6, r0.height - q.bottom - h - 8) + 'px'; return;
    }
    el.style.width = el.style.left = el.style.right = ''; const box = by && (by.closest('.scrap, .slip, .leaf, .tell, .story') || by), r = box && rect(box), top = r ? r.top - r0.top - hh() - 9 : 6; el.style.top = (top > 3 ? top : r && r.bottom - r0.top + hh() + 12 < r0.height ? r.bottom - r0.top + 9 : 6) + 'px';
  }
  /* a note held up over the paper that was touched, until the next touch. o: {head, text, small, joke} */
  function tell(o, by) {
    hush(); listen(); const host = (by && by.closest('.layer')) || document.getElementById('ui'); if (!host) return; const el = node('tellme'), line = (s) => (W().curly ? W().curly(s) : s); noteBy = by || null; note = el; el.setAttribute('role', 'status');
    if (o.head) { const hd = node('hd'); hd.append(node('', line(o.head))); el.append(hd); } el.append(node('tx', line(o.text))); if (o.small) el.append(node('sm', line(o.small))); if (o.joke) el.append(node('jk', line(o.joke)));
    host.append(el); paper(el, { fill: '#e9dfe6', seed: o.text, jitter: 3 }); hang(); if (BT.UI && BT.UI.live) BT.UI.live((o.head ? o.head + '. ' : '') + o.text); if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx('card_hover');
  }

  // ---------------------------------------------------------------- tabs and switches
  /* Something that is dark on light while it is chosen and light on dark otherwise. WebKit painted the words of such a tab only once, in the color they had when the book was opened, and every tap after that changed the paper and left the words: light on light. So paper and
     word are one picture that is painted as a whole: paint(g, w, h, seed) what lies under it, color the word. The text itself stays where it is for whoever has it read out, and nobody sees it (.inked in css/game.css) */
  function inked(el, color, paint, o) {
    const s = [...el.children].filter((q) => !q.classList.contains('skin')).pop(); el.classList.add('inked');
    return attach(el, (g, w, h, seed) => { paint(g, w, h, seed); if (!s) return; const f = getComputedStyle(s), z = parseFloat(f.fontSize); g.font = `${z}px ${f.fontFamily}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = color; const m = g.measureText(s.textContent), up = m.fontBoundingBoxAscent || z * 0.8, low = m.fontBoundingBoxDescent || z * 0.2; g.fillText(s.textContent, s.offsetLeft + (s.offsetWidth - m.width) / 2, s.offsetTop + (s.offsetHeight - up - low) / 2 + up); }, o);
  }
  /* one of the tabs on top of a book */
  function ear(el, on) { el.setAttribute('aria-selected', on); return inked(el, on ? C.ink : C.paper, (g, w, h, s) => form(cut(w, h, s, 3), { w: [0.6, 1.4], shade: 0.9, rough: 0.7, step: 6, seed: s }).draw(g, on ? C.paper : '#2a2420', C.ink), { seed: 'ear' + el.dataset.id }); }

  // ---------------------------------------------------------------- how rare a knickknack is: a swipe of highlighter behind its name
  /* Four markers, and the red one that means: not allowed here. They differ in lightness as well as in hue, so whoever does not see red and green well tells them apart too, and none of them is the yellow of a line or the pale blue of soaked paper (BT.Type.KEYS). The lettering on them is always ink */
  const RARE = { common: '#84db84', uncommon: '#7d9dfa', rare: '#dda8fc', mythical: '#ff8d30', forbidden: '#ff4a48' };
  /* one stroke of a broad tip on somebody's canvas: x its left edge, y its middle, w how wide the word is, h how high the tip. It starts a little before the word and runs out a little after it, uneven at both ends, never quite level, and wetter where the pen was put down and lifted */
  function swipe(g, x, y, w, h, rarity, o = {}) {
    const col = RARE[rarity]; if (!col) return; const s = hash('swipe' + (o.seed || rarity)), q = rnd(s), b = h / 2, tilt = q.range(0.5, 1) * Math.min(h * 0.07, 0.3 + w * 0.01) * (s % 4 ? -1 : 1), lean = h * q.range(0.12, 0.2), a = x - h * q.range(0.2, 0.28), z = x + w + h * q.range(0.22, 0.34), n = Math.max(2, Math.round((z - a) / (h * 1.6)));
    const at = (X) => y + tilt * ((X - a) / Math.max(1, z - a) * 2 - 1), long = (up) => Array.from({ length: n + 1 }, (_, i) => { const X = lerp(a, z, i / n) - up * lean * 0.5; return [X, at(X) + up * (b + noise1(i * 0.8 + (up > 0 ? 40 : 0), s) * h * 0.05)]; });
    /* an end from top to bottom, d: how far each hair of the tip got. sharp points stay sharp */
    const tip = (X, d) => d.map((v, i) => { const u = (i + 1) / (d.length + 1); return [X + lean * (0.5 - u) + v * h, at(X) + (u - 0.5) * h * 0.94]; }), body = new Path2D(), r = h * 0.09, P = long(-1).concat(tip(z, [q.range(0.02, 0.06), q.range(-0.1, -0.04), q.range(0.03, 0.09), q.range(-0.05, 0.02), q.range(-0.13, -0.07), q.range(-0.02, 0.03)]), long(1).reverse(), tip(a, [q.range(0, 0.04), q.range(-0.05, 0), q.range(0.02, 0.06)]).reverse());
    P.forEach((p, i) => { const m = P[(i + 1) % P.length], k = P[(i + P.length - 1) % P.length], e = (t) => { const l = Math.hypot(t[0] - p[0], t[1] - p[1]) || 1, f = Math.min(r, l / 2) / l; return [p[0] + (t[0] - p[0]) * f, p[1] + (t[1] - p[1]) * f]; }, u = e(k), v = e(m); i ? body.lineTo(u[0], u[1]) : body.moveTo(u[0], u[1]); body.quadraticCurveTo(p[0], p[1], v[0], v[1]); }); body.closePath();
    g.save(); if (!o.flat) g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fill(body); g.clip(body); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.2; for (const [X, W] of [[a - h, h * q.range(1.3, 1.45)], [z - h * q.range(0.3, 0.42), h]]) { g.beginPath(); g.moveTo(X + lean * 0.5, y - h); g.lineTo(X + W + lean * 0.5, y - h); g.lineTo(X + W - lean * 0.5, y + h); g.lineTo(X - lean * 0.5, y + h); g.fill(); } g.restore();
  }
  /* the same behind the name in an element. Every line of it gets a stroke of its own, and nothing has to be painted again when it changes its size. Without a rarity it is wiped off. -> el */
  const pens = {}, open = {}, tipped = (rarity, long, n) => {
    const key = rarity + long + n; if (!pens[key]) { const h = 60, w = [0, 150, 300, 450][long], c = canvas(w + 40, h + 14); swipe(c.getContext('2d'), 20, h / 2 + 7, w, h * 0.92, rarity, { seed: key, flat: true }); const u = c.toDataURL(); pens[key] = `url(${u})`; drop(c); (open[key] = new Image()).src = u; } return pens[key];
  };
  /* Safari shows a file later than the paper it lies on, even one that is right here, and the marker came after the name. So all of them are painted ahead, one at a time, and are kept open */
  const ahead = () => { for (const r in RARE) for (let i = 0; i < 9; i++) if (!open[r + (1 + (i / 3 | 0)) + i % 3]) { tipped(r, 1 + (i / 3 | 0), i % 3); setTimeout(ahead, 60); return; } };
  function rare(el, rarity) {
    if (!el) return el; let s = el.classList.contains('swiped') ? el : el.querySelector(':scope > .swiped'); if (!RARE[rarity]) { if (s && s !== el) s.replaceWith(...s.childNodes); return el; }
    if (!s) { s = document.createElement('span'); s.append(...[...el.childNodes].filter((q) => !(q.classList && q.classList.contains('skin')))); el.append(s); }
    const long = Math.min(3, Math.max(1, Math.round(s.textContent.length / 6)));
    s.className = 'swiped ' + rarity; s.style.backgroundImage = tipped(rarity, long, hash(s.textContent) % 3); return el;
  }

  /* a mark out of your pencil case, the way it is written on the page */
  function mark(id, size, o) { const D = dpr(), c = canvas(size * D, size * D); stay(c, (g) => { g.scale(D, D); BT.Board.glyph(g, id, size / 2, size / 2, size * 0.94, o || {}); }); c.className = 'sketch'; c.style.width = c.style.height = size + 'px'; c.setAttribute('aria-hidden', 'true'); return c; }
  BT.Skin = { stay, off, over, pace, mark, gloss, letters: listen, tell, hush, C, RARE, rare, swipe, inked, ear, attach, paper, tear, slab, desk, splash, rule, word, words, stamp, sign, pic, candy, pull, cut, measure, dpr, large, seen, rect, spot };
})(window.BT = window.BT || {});
