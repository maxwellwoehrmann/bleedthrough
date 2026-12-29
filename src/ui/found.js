/* TIC TAC GO: what two knickknacks do together, and the book it is written down in.

     UI.found(run)          -> resolves when it has been seen. Everything that is taped and that nobody has seen before (UI.meta synergies) is celebrated, one after the other: the two slam together, their tape takes
                               the color of the word they share, the word lands on them, and a scrap says what comes of it. Nothing new: it resolves at once. Call it after something has been taped or has become better
     UI.bondOf(run, ids)    -> an element for the card of two taped things: what they do together, or that they have nothing in common
     UI.keyword(key, o)     -> the word itself, in its own lettering. o.size
     UI.glossary({tab})     -> null     every knickknack, mark and piece of contraband you have had in your hands, every synergy you have found, and what the words mean. tab: things synergies words
   The words are in R.WORDS (synergy, synergies, glossaryBook), the rules in src/rules/synergy.js. */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, R = BT.Rules, { h, ask } = UI, { button, head, leaf, further } = UI.el, { sfx, calm } = UI.fx, { plain } = UI.words, { clamp, ease: { outBack, outCubic } } = BT.util;
  const W = R.WORDS || {}, S = W.synergy || {}, B = W.glossaryBook || {}, SY = R.SYNERGIES || {}, ALL = Object.keys(SY), curly = (s) => W.curly(s || ''), put = (s, v) => W.put(s, v), KEYS = () => BT.Type.KEYS, art = (id) => !!(BT.IconArt && BT.IconArt[id]), NIGHT = '#120e18';

  UI.css(`
    .bondof { position: relative; margin: 12px -4px 2px; padding: 9px 12px 11px 15px; } .bondof > :not(.skin) { position: relative; z-index: 1; } .bondof .nm { font: 21px/1.1 Thick; display: flex; align-items: center; gap: 8px; } .bondof .nm .kwd { margin-left: auto; font-size: 21px; } .bondof .say { font-size: 18px; margin-top: 3px; }
    .bondof.no { padding: 2px 9px 0; margin-top: 8px; } .kwd { white-space: nowrap; line-height: 1; } .kwd > .kw { line-height: 1 !important; cursor: inherit; }
    .found.full { background: ${NIGHT}; } .found .panel { padding: 0; overflow: hidden; } .found canvas.show1 { position: absolute; inset: 0; width: 100%; height: 100%; }
    .found .low1 { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 18px calc(18px + var(--safe-bottom)); display: grid; gap: 16px; justify-items: stretch; z-index: 2; max-width: 460px; margin: 0 auto; }
    .found .tale { position: relative; padding: 18px 22px 20px; color: var(--ink); text-align: center; transform: translateY(calc(100% + 190px + var(--safe-bottom))) rotate(5deg); } .found.told .tale { transform: rotate(-.7deg); transition: transform .34s cubic-bezier(.2,1.25,.4,1); } .found .tale > :not(.skin) { position: relative; z-index: 1; }
    .found .tale .nm { font: 31px/1.05 Thick; } .found .tale .say { font: 22px/1.2 Pencil; margin-top: 7px; text-wrap: balance; } .found .tale .say b { font-family: Thick; color: #c4300f; } .found .tale .joke { font: 18px/1.15 Hand; color: #6d5f55; margin-top: 8px; }
    .found .low1 .btn, .found .kept { opacity: 0; } .found.told .low1 .btn, .found.told .kept { opacity: 1; transition: opacity .2s .4s; } .found .kept { color: #fffaf0; background: #120e18; justify-self: center; padding: 6px 13px 7px; font: 18px/1 Pencil; text-align: center; transform: rotate(-.6deg); margin: -4px 0; }
    .calm.found .tale, .found.still .tale { transition: none; }
    .gbook .pens { display: flex; flex-wrap: wrap; gap: 9px 17px; padding: 4px 5px 4px 6px; margin-bottom: 18px; } .gbook .pens p { flex: 1 0 100%; font: 18px/1.15 Pencil; color: #cfc4d6; margin-left: -4px; } .gbook .pens .p1 { font: 18px/1.15 Thick; white-space: nowrap; } @media (max-width: 374px) { .gbook .pens { column-gap: 14px; padding-right: 0; } .gbook .pens .p1 { font-size: 16px; } }
    .gbook .syns { display: grid; gap: 12px; padding-top: 8px; } .syn1 { position: relative; display: grid; grid-template-columns: 78px minmax(0, 1fr); gap: 2px 12px; align-items: center; padding: 12px 16px 13px 10px; color: var(--ink); min-height: 76px; } .syn1 > :not(.skin) { position: relative; z-index: 1; } .syn1 .kwd { font-size: 23px; justify-self: center; text-align: center; }
    .syn1 .nm { font: 21px/1.1 Thick; } .syn1 .tx { font: 18px/1.17 Pencil; margin-top: 2px; } .syn1 .tx b { font-family: Thick; } .syn1 .by { font: 17px/1.15 Hand; color: #6d5f55; margin-top: 4px; } .syn1.shut { color: #cbbfc7; min-height: 62px; } .syn1.shut .tx { color: #a398ab; font-size: 17px; }
    .gbook .defs { display: grid; gap: 0; padding: 6px 0 10px; } .gbook .defs .d1 { display: grid; grid-template-columns: 126px minmax(0, 1fr); gap: 10px; align-items: baseline; padding: 9px 4px; color: #fffaf0; border-bottom: 1.5px solid #3b3444; font: 18px/1.18 Pencil; } .gbook .defs .kwd { font-size: 18.5px; } .gbook .defs .kwd.pl { font-family: Thick; font-size: 19px; white-space: normal; }
    .syn1 .new { background: var(--hot); color: #fff6e6; font: 16px/1 Thick; padding: 3px 7px 4px; margin-left: 8px; display: inline-block; transform: rotate(-4deg); } .gbook .count { font: 18px/1 Pencil; color: #a398ab; padding: 8px 2px 0; }
    /* ---- it lies across. Found: what comes of it is on the side of the thumb. The glossary: everything there is on the left, and the one you want to know about as a page of its own on the right */
    .side .found.full .panel { padding: 0; } .side .found .low1 { left: auto; right: calc(6% + var(--safe-right)); top: 0; bottom: 0; width: 430px; max-width: none; margin: 0; padding: 0; align-content: center; gap: 24px; } .side .lefty .found .low1 { right: auto; left: calc(6% + var(--safe-left)); } .side .found:not(.told) .tale { transform: translateY(calc(var(--ui-h) * .5 + 100%)) rotate(5deg); } .side:not(.short) .found .tale { padding: 30px 32px 34px; } .side:not(.short) .found .tale .nm { font-size: 39px; } .side:not(.short) .found .tale .say { font-size: 26px; margin-top: 12px; } .side:not(.short) .found .tale .joke { font-size: 21px; margin-top: 13px; } .side:not(.short) .found .kept { font-size: 20px; }
    .side.short .found .low1 { width: 330px; right: calc(14px + var(--safe-right)); gap: 14px; } .side.short .lefty .found .low1 { left: calc(14px + var(--safe-left)); } .side.short .found .tale { padding: 15px 18px 16px; } .side.short .found .tale .nm { font-size: 28px; } .side.short .found .tale .say { font-size: 20px; margin-top: 5px; }
    .side .gbook.full .panel { --note: 400px; display: grid; grid-template-columns: minmax(0, 1fr) var(--note); grid-template-rows: auto minmax(0, 1fr); gap: 12px 40px; padding: calc(24px + var(--safe-top)) max(calc(34px + var(--safe-right)), calc((var(--ui-w) - 1220px) / 2)) calc(24px + var(--safe-bottom)) max(calc(34px + var(--safe-left)), calc((var(--ui-w) - 1220px) / 2)); }
    .side .gbook .ears { margin: 0; align-self: center; justify-self: end; width: max(100%, 330px); } .side .gbook .in { grid-column: 1 / -1; min-height: 0; margin: 0 -10px; padding-inline: 10px; } .side .gbook .in:not(:last-child) { grid-column: 1; } .side .gbook .note1.th { grid-column: 2; grid-row: 2; display: flex; flex-direction: column; align-items: stretch; justify-content: flex-end; gap: 10px; margin: 6px 0 0; padding: 22px 28px 28px; min-height: 0; }
    .side .gbook .note1.th > span:nth-child(2) { flex: 1 1 0; min-height: 0; } .side:not(.short) .gbook .note1.th .nm { font-size: 30px; } .side:not(.short) .gbook .note1.th .tx { font-size: 23px; line-height: 1.22; margin-top: 8px; } .side:not(.short) .gbook .note1.th .fl1 { font-size: 21px; margin-top: 12px; } .side:not(.short) .gbook .tiles { grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 14px 6px; }
    .side .gbook .syns, .side .gbook .defs { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px 22px; } .side .gbook .defs { gap: 0 34px; } .side:not(.short) .syn1 { grid-template-columns: 104px minmax(0, 1fr); padding: 18px 20px 20px 14px; } .side:not(.short) .syn1 .kwd { font-size: 27px; } .side:not(.short) .syn1 .nm { font-size: 24px; } .side:not(.short) .syn1 .tx { font-size: 20px; } .side:not(.short) .gbook .defs .d1 { font-size: 20px; grid-template-columns: 136px minmax(0, 1fr); padding: 12px 4px; }
    .side.short .gbook.full .panel { --note: 280px; gap: 4px 20px; padding: calc(8px + var(--safe-top)) calc(14px + var(--safe-right)) calc(10px + var(--safe-bottom)) calc(14px + var(--safe-left)); } .side.short .gbook .ears { width: max(100%, 320px); } .side.short .gbook .note1.th { padding: 12px 18px 15px; gap: 4px; margin-top: 4px; } .side.short .gbook .pens { margin-bottom: 12px; } .side.short .gbook .defs .d1 { grid-template-columns: 128px minmax(0, 1fr); }
    .side .lefty .gbook.full .panel { grid-template-columns: var(--note) minmax(0, 1fr); } .side .lefty .gbook .head { grid-column: 2; grid-row: 1; justify-self: end; } .side .lefty .gbook .ears { grid-column: 1; grid-row: 1; justify-self: start; } .side .lefty .gbook .in { grid-row: 2; } .side .lefty .gbook .in:not(:last-child) { grid-column: 2; } .side .lefty .gbook .note1.th { grid-column: 1; }
  `);

  /* the word itself */
  const keyword = (key, o = {}) => (K.letters(), 0) || h('span.kwd' + (o.cls ? '.' + o.cls : ''), { style: o.size ? `font-size:${o.size}px` : null }, KEYS()[key] ? h('span.kw.key.k-' + key, (S.words || {})[key] || key) : key);
  const sparkle = (z = 24) => { const D = K.dpr(), c = BT.Ink.canvas(z * D, z * D); K.stay(c, (g) => { g.scale(D, D); BT.Paper.spark(g, z / 2, z / 2, z * 0.36); }); c.style.cssText = `width:${z}px;height:${z}px;flex:none`; c.setAttribute('aria-hidden', 'true'); return c; };
  const of = (run, ids) => (run && R.synergies ? R.synergies(run).find((q) => q.pair.every((id) => ids.includes(id))) : null), fills = { ink: '#dfe4ff', press: '#e6dfea', hold: '#ffe2c9', go: '#fff0b8', soak: '#d5f0f7', line: '#e8f4cf', lit: '#fff3d2', extra: '#e9ddff', theirs: '#ffd9d2', candy: '#ffdcee', hearts: '#ffd9dc' };
  UI.keyword = keyword;
  UI.bondOf = (run, ids) => {
    const q = of(run, ids); if (!q) return h('div.bondof.no', h('p.hint', S.none)); const el = h('div.bondof', h('div.nm', sparkle(), h('span', SY[q.id].name), keyword(q.id)), h('p.say', { html: plain(curly(R.synergyText(q.id, q.g))) })); K.paper(el, { fill: fills[q.id] || '#fff0b8', seed: 'bond' + q.id, jitter: 3, w: [1.2, 3.6] }); return el;
  };

  // ================================================================ found one
  const known = () => UI.meta.get().synergies || [];
  const EDGE = [[-3, -3], [0, -4], [3, -3], [4, 0], [-4, 0], [-3, 3], [0, 4], [3, 4.5]];      // ink all round the heading: the rays turn behind it, and white on a pale one was not to be read
  UI.found = async (run) => {
    if (!run || !R.synergies || run.toy) return; for (const q of R.synergies(run)) if (!known().includes(q.id)) { UI.meta.set({ synergies: known().concat(q.id), newSyn: (UI.meta.get().newSyn || []).concat(q.id) }); await show(run, q); }
  };
  /* seconds: when the two hit each other, the tape, the word, and the scrap */
  const HIT = 0.42, TAPE = 0.62, WORD = 1.12, TELL = 1.62;
  function show(run, q) {
    const Y = SY[q.id], key = KEYS()[q.id], [a, b] = q.pair, col = key.tape, word = (S.words || {})[q.id] || q.id;
    return ask({ full: true, label: S.found, cls: 'found', turn: (p) => p.again(), lost: (p) => p.again() }, (p, done, layer) => {
      /* wd: how wide the half is in which the two of them meet. Upright that is all of it, and the scrap lies below. Across the scrap lies on the side of the thumb, and they have the rest */
      let V, D, low, cx, cy, size, wd, zt; const cv = BT.Ink.canvas(8, 8), g = cv.getContext('2d'), clock = K.pace(); let t0 = 0; cv.className = 'show1'; cv.setAttribute('aria-hidden', 'true');
      const lay = () => {
        V = BT.Stage.ui; D = K.dpr(); cv.width = V.W * D; cv.height = V.H * D; low = V.H < 720; cx = V.W / 2; cy = V.H * (low ? 0.3 : 0.33); size = Math.min(V.W * 0.46, low ? 150 : 190); wd = V.W; zt = low ? 34 : 40; if (!V.side) return;
        low = V.short; const out = (low ? 330 : 430) + (low ? 14 : V.W * 0.06) + (V.flip ? V.safe.left : V.safe.right); wd = V.W - out; cx = V.flip ? out + (wd - V.safe.right) / 2 : (wd + V.safe.left) / 2; cy = V.H * 0.53; size = Math.min(wd * 0.46, V.H * 0.4); zt = low ? 38 : 56;
      }; lay();
      const tale = h('div.tale', h('div.nm', Y.name), h('p.say', { html: plain(curly(R.synergyText(q.id, q.g))) }), Y.flavor ? h('p.joke', curly(Y.flavor)) : null); leaf(tale, 'corner', { seed: 'found' + q.id, side: ['torn', 'torn', 'torn', 'torn'], line: 999, holes: false, curl: false }); K.gloss(tale.querySelector('.say'));
      p.append(cv, h('div.low1', tale, h('p.kept', S.kept), button(S.yes || 'Got it', () => { on = false; done(null); }, { first: true, id: 'ok', seed: 'foundok' })));
      let on = true, heard = 0; const beat = (n, fn) => { if (heard === n) { heard++; fn(); } }, still = calm();
      const rays = (t) => { const k = outCubic(clamp((t - HIT) / 0.4)), n = 14, r = Math.hypot(V.W, V.H) * k; if (k <= 0) return; g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a0 = i / n * BT.Ink.TAU + t * 0.1, w = 0.1 + 0.05 * Math.sin(i * 2.7); g.moveTo(cx + Math.cos(a0) * size * 0.3, cy + Math.sin(a0) * size * 0.3); g.lineTo(cx + Math.cos(a0 - w) * r, cy + Math.sin(a0 - w) * r); g.lineTo(cx + Math.cos(a0 + w) * r, cy + Math.sin(a0 + w) * r); g.closePath(); } g.fill(); };
      const burst = (t, R1, n, c, seed) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a0 = i / (n * 2) * BT.Ink.TAU + 0.05 * Math.sin(t * 2), r = R1 * (i % 2 ? 0.72 : 1 + 0.12 * Math.sin(i * 5.1 + seed)); pts.push([cx + Math.cos(a0) * r, cy + Math.sin(a0) * r * 0.94]); } g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
      const paint = (t) => {
        g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = NIGHT; g.fillRect(0, 0, V.W, V.H); const shake = t > HIT && t < HIT + 0.28 ? (HIT + 0.28 - t) * 34 : 0; if (shake) g.translate(Math.sin(t * 90) * shake, Math.cos(t * 77) * shake * 0.6);
        rays(t); if (t > HIT) { const e = outBack(clamp((t - HIT) / 0.3)); burst(t, size * 0.92 * e, 13, NIGHT, 1); burst(t, size * 0.84 * e, 13, '#fffaf0', 1); }
        const come = clamp(t / HIT), e = come * come, gap = (1 - e) * wd * 0.62, squash = t > HIT ? 1 + 0.22 * Math.exp(-(t - HIT) * 9) * Math.cos((t - HIT) * 30) : 1; g.save(); g.translate(cx, cy); g.scale(squash, 2 - squash);
        if (t < TAPE) { const z = size * 0.72, d = size * 0.22; BT.Icons.draw(g, a, -d - gap, -d * 0.66 + (1 - e) * 60, z, { palette: 'color' }); BT.Icons.draw(g, b, d + gap, d * 0.66 - (1 - e) * 60, z, { palette: 'color' }); } else BT.Paper.pair(g, a, b, 0, 0, size * 0.92, { palette: 'color', syn: q.id }); g.restore();
        if (t > WORD - 0.16) { const k = clamp((t - WORD + 0.16) / 0.16), z0 = Math.min(V.side ? size * 0.42 : low ? 58 : 72, wd * 0.72 / Math.max(2, word.length) * 1.7), z = z0 * (3 - 2 * k * k), y = cy + size * 0.72; g.save(); g.globalAlpha = k; g.translate(cx, y); g.rotate(-0.06); g.font = `${z}px ${key.font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const w = g.measureText(word).width, pad = z * 0.26; g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-w / 2 - pad - 5, -z * 0.92); g.lineTo(w / 2 + pad + 6, -z * 0.98); g.lineTo(w / 2 + pad + 4, z * 0.36); g.lineTo(-w / 2 - pad - 6, z * 0.3); g.fill(); g.fillStyle = key.on ? key.chip : '#fffaf0'; g.beginPath(); g.moveTo(-w / 2 - pad, -z * 0.84); g.lineTo(w / 2 + pad, -z * 0.9); g.lineTo(w / 2 + pad - 2, z * 0.24); g.lineTo(-w / 2 - pad - 2, z * 0.2); g.fill(); g.fillStyle = key.c; g.fillText(word, 0, 0); g.restore(); }
        if (t > HIT) { const k = outBack(clamp((t - HIT - 0.05) / 0.28)); g.save(); g.translate(cx, Math.max(46, cy - size * 1.02)); g.scale(k, k); g.rotate(-0.03); EDGE.forEach(([x, y]) => BT.Type.text(g, S.found, x, y, zt, NIGHT, { align: 'center' })); BT.Type.text(g, S.found, 0, 0, zt, '#fffaf0', { align: 'center' }); g.restore(); }
      };
      const told = () => { layer.classList.add('told'); if (UI.live) UI.live(`${S.found} ${Y.name}. ${curly(R.synergyText(q.id, q.g))}`); };
      p.again = () => { lay(); paint(still ? TELL + 1 : t0); };
      if (still) { layer.classList.add('still'); paint(TELL + 1); told(); sfx('unlock'); return; }
      const go = (now) => {
        if (!on || (t0 > 0.2 && !cv.isConnected)) return; const t = t0 += clock(now) / 1000;
        if (t > 0) beat(0, () => sfx('paper_slide')); if (t > HIT) beat(1, () => { sfx('land', { pitch: 3 }); sfx('sparkle'); if (navigator.vibrate) navigator.vibrate([18, 30, 12]); }); if (t > TAPE) beat(2, () => sfx('tape_press')); if (t > WORD) beat(3, () => { sfx('stamp'); if (navigator.vibrate) navigator.vibrate(26); }); if (t > TELL) beat(4, () => { sfx('unlock'); told(); });
        paint(t); requestAnimationFrame(go);
      }; requestAnimationFrame(go);
      cv.addEventListener('pointerdown', () => { if (heard < 5) { heard = 5; told(); } });      // whoever is in a hurry
    });
  }

  // ================================================================ the glossary
  UI.glossary = ({ tab = 'things' } = {}) => ask({ full: true, label: B.title, back: null, cls: 'yb gbook', turn: (p) => p.again() }, (p, done) => {
    const m = UI.meta.get(), body = h('div', { style: 'display:contents' }), T = R.TRINKETS, M = R.MARKS, Q = R.CONTRABAND || {}, fresh = m.newSyn || [], got = m.synergies || [];
    /* a knickknack, *contraband, or +a mark: everything there is, and what of it you have had in your hands */
    const bare = (id) => id.slice(1), isBag = (id) => id[0] === '*', isMark = (id) => id[0] === '+', def = (id) => (isBag(id) ? Q[bare(id)] : isMark(id) ? M[bare(id)] : T[id]), met = (id) => (isBag(id) ? m.seenPockets.includes(bare(id)) : isMark(id) ? (m.seenMarks || []).includes(bare(id)) : m.seenTrinkets.includes(id)), pic = (id, z) => (isMark(id) ? K.mark(bare(id), z, met(id) ? undefined : { col: '#332c3d' }) : isBag(id) && !art('pocket_' + bare(id)) ? UI.el.kit(bare(id), z, !met(id)) : K.pic(isBag(id) ? 'pocket_' + bare(id) : id, z, met(id) ? {} : { solid: '#332c3d' }));
    let last = null, here = tab; const large = () => BT.Stage.view.side && !BT.Stage.view.short;      // the one that lies there, and the page that is open
    const things = () => {
      const detail = h('div.note1.leaf.th'), boxes = [], rank = ['common', 'uncommon', 'rare', 'mythical', 'forbidden'], ids = Object.keys(T).filter((id) => !R.gone || !R.gone(id));
      const show = (id) => {
        last = id; const V = BT.Stage.view, d = def(id), ok = met(id), text = !ok ? (d.rarity === 'forbidden' ? B.drawer : B.where) : isBag(id) || isMark(id) ? d.text : R.text(null, id); boxes.forEach((b) => [...b.children].forEach((q) => q.setAttribute('aria-selected', q.dataset.id === id)));
        detail.replaceChildren(...[detail.querySelector(':scope > .skin'), h('span', { style: 'display:grid;place-items:center' }, ok ? pic(id, V.side ? (V.short ? 92 : 190) : 68) : BT.Skin.sign('lock', large() ? 74 : 34, K.C.dim)), h('div', K.rare(h('div.nm', ok ? d.name : B.not), ok && !isBag(id) && !isMark(id) ? d.rarity : null), h('p.tx', { html: plain(curly(text)) }), ok && d.flavor ? h('p.fl1', curly(d.flavor)) : null)].filter(Boolean)); leaf(detail, 'index', { seed: 'y' + id, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); if (ok) K.gloss(detail.querySelector('.tx'));
      };
      const wall = (list) => { const box = h('div.tiles', { role: 'listbox', 'aria-label': 'Things' }, list.map((id) => h('button.tile', { role: 'option', 'data-id': id, 'aria-label': met(id) ? def(id).name : 'Not met yet', onclick: () => { sfx('card_hover'); show(id); } }, pic(id, large() ? 60 : 44)))); boxes.push(box); return box; }, part = (title, list) => (list.length ? [h('h3', title, h('small', `${list.filter(met).length} of ${list.length}`)), wall(list)] : []);
      const marks = Object.keys(M).filter((id) => id !== 'x' && M[id].rarity !== 'plain').map((id) => '+' + id), bags = Object.keys(Q).map((id) => '*' + id);
      body.replaceChildren(further(h('div.in.scroll', { tabindex: 0 }, h('div.pens', h('p', B.pens), rank.map((r) => K.rare(h('span.p1', r === 'mythical' ? B.boss : (B.sort || {})[r] || r), r))), rank.flatMap((r) => part((B.sort || {})[r] || r, ids.filter((id) => T[id].rarity === r))), part(B.marks, marks), part(B.bags, bags))), detail); show(last || ids.find(met) || ids[0]);
    };
    const synergies = () => {
      const row = (id) => {
        const ok = got.includes(id), el = h('div.syn1' + (ok ? '' : '.shut.dusk'), keyword(id), h('div', h('div.nm', ok ? SY[id].name : S.unknown, fresh.includes(id) ? h('span.new', 'new') : null), h('p.tx', { html: plain(curly(ok ? R.synergyText(id, 0) : S.locked)) }), ok && SY[id].flavor ? h('p.by', curly(SY[id].flavor)) : null)); if (ok) leaf(el, 'corner', { seed: 'syn' + id, side: ['torn', 'torn', 'torn', 'torn'], line: 999, holes: false, curl: false, fill: fills[id] }); else K.paper(el, { fill: '#241f2a', seed: 'syn' + id, jitter: 3, w: [0.6, 1.4] }); if (ok) K.gloss(el.querySelector('.tx')); return el;
      };
      body.replaceChildren(further(h('div.in.scroll', { tabindex: 0 }, h('p.count', put(S.count, { n: got.length, all: ALL.length })), h('div.syns', ALL.slice().sort((x, y) => got.includes(y) - got.includes(x)).map(row))))); if (fresh.length) UI.meta.set({ newSyn: [] });
    };
    const words = () => { K.letters(); const G = W.glossary || {}, ids = Object.keys(G).filter((id) => G[id].say && !G[id].unlisted).sort((x, y) => !!G[y].key - !!G[x].key); body.replaceChildren(further(h('div.in.scroll', { tabindex: 0 }, h('div.defs.dusk', ids.map((id) => h('div.d1', G[id].key && KEYS()[G[id].key] ? h('span.kwd', h('span.kw.key.k-' + G[id].key, G[id].name)) : h('span.kwd.pl', G[id].name), h('span', curly(G[id].say)))))))); };
    const go = { things, synergies, words }, ears = h('div.ears', { role: 'tablist' }), turn = (id) => { here = id; [...ears.children].forEach((b) => K.ear(b, b.dataset.id === id)); go[id](); };
    [['things', B.things], ['synergies', B.synergies], ['words', B.words]].forEach(([id, label]) => ears.append(h('button.ear', { role: 'tab', 'data-id': id, onclick: () => { sfx('page_turn'); turn(id); } }, h('span', label)))); p.append(head(B.title, { back: () => done(null) }), ears, body); turn(go[tab] ? tab : 'things');
    p.again = () => { const q = body.querySelector('.in'), at = q ? q.scrollTop / Math.max(1, q.scrollHeight - q.clientHeight) : 0, k = p.contains(document.activeElement) && document.activeElement.dataset.id; go[here](); const n = body.querySelector('.in'); n.scrollTop = at * (n.scrollHeight - n.clientHeight); if (k) { const b = p.querySelector(`[data-id="${k}"]`); if (b) b.focus({ preventScroll: true }); } };      // the phone was turned
  });
})(window.BT = window.BT || {});
