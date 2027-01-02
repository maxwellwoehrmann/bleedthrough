/* TIC TAC GO: BT.UI core. Sheets that rise from the bottom edge, full screens slapped on the desk,
   and the pieces they are made of. Everything returns a Promise with the player's choice.

   UI.mount(parent)     once, after BT.Stage.init. Also puts invisible buttons over the HUD for keyboards and screen readers
   UI.open              true while anything covers the game (the game should not take board taps then)
   UI.handle(action, run)  what a tap on the HUD means. Resolves to {use:id}, {leave:'home'|'quit'} or null
   UI.prefs, UI.setPref(key, value), UI.onPref(fn)       music sfx speed calm twos, kept in storage
   UI.meta              what survives a day: kits, stars, honors, records, yearbook, homework, patches, what is buried and what was lost.
                        get() set(part) has(kit) start(o) handIn(run) see(run, offered) finish(run, sum, date) met(id, won, left, boss) star(id)
   UI.css(text)         the styles of one screen, brought along by the file that draws it. Begin every selector with a class of your own
   UI.toast(text), UI.star(featId), UI.stars([featIds], under), UI.live(text) for screen readers.  under: along the lower edge, where no heading is (the map)      UI.shutAt: when the last card or sheet has gone  */
(function (BT) {
  'use strict';
  const UI = (BT.UI = BT.UI || {}), K = BT.Skin, C = K.C, U = BT.util;
  let root, live, stack = [], toasts, lows, unders;

  // ---------------------------------------------------------------- tiny DOM helper
  /* h('div.card#x', {attrs or on*: fn}, ...children) */
  function h(spec, props, ...kids) {
    const m = spec.match(/^([a-z0-9]*)(.*)$/i), el = m[1] === 'canvas' ? BT.Ink.canvas(1, 1) : document.createElement(m[1] || 'div');
    (m[2].match(/[.#][^.#]+/g) || []).forEach((q) => { if (q[0] === '.') el.classList.add(q.slice(1)); else el.id = q.slice(1); });
    if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
    for (const k in props || {}) {
      const v = props[k]; if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'html') el.innerHTML = v; else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(3).forEach((c) => { if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : String(c)); });
    if (el.tagName === 'BUTTON' && !el.type) el.type = 'button';
    return el;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };
  const calm = () => !!(BT.Stage && BT.Stage.calm);
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, calm() ? Math.min(ms, 120) : ms));

  /* every screen brings its own clothes: they go in after css/game.css, so with equal weight the screen wins */
  UI.css = (text) => { const el = document.createElement('style'); el.textContent = text; document.head.append(el); return el; };

  // ---------------------------------------------------------------- one layer
  /* o.turn: the phone was turned while this was open (or a window has another size now). true: everything in it is built again, for a screen that remembers nothing but what `run` knows. A function gets (panel, layer) and puts things
     where they belong now. Without it the CSS has to do (.side, .short on <html>, --ui-w and --ui-h)
     o.lost(panel, layer): every picture has come back empty (src/gfx/stage.js). Whatever hangs in the document has painted itself again by then (K.stay, K.attach), so only a screen that keeps pictures anywhere else wants to hear of it
     Upright a sheet comes up from below. Across it stands in the middle, and with `drawer` in cls it is pulled out of the side where the thumb is and is as high as the glass
     o: full (covers the stage), night: on black boards with scratches in them (UI.dusk), room(w, h) where there is place for the scratches, cls, label (for screen readers), back (value when dismissed; leave out to forbid), hatch:false, tall
     again: a second tap on the same spot while it is still rising, so a double tap can mean something
   build(panel, done, layer) fills it. Resolves with whatever done() was given */
  /* where nobody has written anything on any sheet: to the right of its heading, and across in a drawer under it */
  const beside = (cls) => (w, h) => (!BT.Stage.view.side ? [[w * 0.56, 14, w * 0.44 - 66, 46, true]] : /drawer/.test(cls) ? [[32, h * 0.32, w * 0.25, h * 0.26, true]] : []);
  let tapped = { x: -99, y: -99 };
  document.addEventListener('pointerdown', (e) => { tapped = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  function ask(o, build) {
    UI.mount(); if (UI.peek && UI.peek.on) UI.peek.hush(true);
    return new Promise((resolve) => {
      const from = document.activeElement, canBack = 'back' in o;
      const blank = () => h('div.panel', { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.label, tabindex: -1 }); let panel = blank();
      const layer = h('div.layer.' + (o.full ? 'full' : 'sheet') + (o.cls ? '.' + o.cls.split(' ').join('.') : ''), o.full || o.hatch === false ? null : h('div.hatch'), panel);
      let over = false;
      const done = (v) => {
        if (over) return; over = true; UI.shutAt = performance.now(); layer.classList.add('leaving'); layer.inert = true;      // shutAt: when the last card went. GO does not listen to a finger that was meant for it (src/game.js)
        stack = stack.filter((s) => s !== me); refresh();
        K.off(layer, [layer, panel], calm() ? 0 : 220, () => { if (layer.after) layer.after(); });      // layer.after: what has to be let go of once nobody sees it any more
        if (from && from.isConnected && from !== document.body && from.focus) from.focus({ preventScroll: true });
        resolve(v);
      };
      const fill = () => { if (canBack && !o.full) slideAway(panel, me.back); if (!o.full) K.desk(panel, { seed: o.label, room: o.room || (o.cls && o.cls.includes('small') ? null : beside(o.cls)) }); else if (o.night && UI.bench) { UI.bench(panel, { night: true, seed: o.label, room: o.room }); panel.classList.add('wood'); } build(panel, done, layer); };
      const me = { layer, back: canBack ? () => { sfx('tap'); done(o.back); } : null, turn: !o.turn ? null : typeof o.turn === 'function' ? () => o.turn(panel, layer) : () => {
        if (over) return; const old = panel, at = [...old.querySelectorAll('.scroll')].map((q) => q.scrollTop); panel = blank(); old.replaceWith(panel); fill(); [...panel.querySelectorAll('.scroll')].forEach((q, i) => { q.scrollTop = at[i] || 0; });
        if (layer.getAnimations) layer.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* it never ends */ } }); (panel.querySelector('[data-first]') || panel).focus({ preventScroll: true });      // it lies there already: nothing rises a second time
      }, lost: () => { if (o.lost) o.lost(panel, layer); } };
      const born = performance.now(); let mine = false;      // the finger that opened this must not also press something in it, however long the opening took: a click counts if its finger came down in here
      layer.addEventListener('pointerdown', () => { mine = true; }, true); layer.addEventListener('click', (e) => { if (!mine && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
      if (o.again) { const at = tapped; layer.addEventListener('pointerdown', (e) => { if (performance.now() - born < 420 && Math.hypot(e.clientX - at.x, e.clientY - at.y) < 40) { e.stopPropagation(); o.again(done); } }, true); }
      if (canBack && !o.full) { layer.querySelector('.hatch') && layer.querySelector('.hatch').addEventListener('click', () => me.back()); }
      fill();
      stack.push(me); root.append(layer); refresh(); UI.toast.clear(); if (o.full) UI.toast.sweep();
      const first = panel.querySelector('[data-first]') || panel; first.focus({ preventScroll: true });
    });
  }
  function refresh() { root.classList.toggle('busy', stack.length > 0); stack.forEach((s, i) => { s.layer.inert = i !== stack.length - 1; }); if (keys) keys.inert = stack.length > 0; }

  /* pull a sheet down by its top to put it away, and a drawer back to where it came from, by whatever part of it is not something to press or to read. Only what moves is held on to: a word can still be asked what it means */
  function slideAway(panel, back) {
    let y0 = null, y = 0, t0 = 0;
    const drawer = () => BT.Stage.view.side && !!panel.closest('.drawer'), out = () => (BT.Stage.view.flip ? -1 : 1); let x0 = null, x = 0, held = false;
    panel.addEventListener('pointerdown', (e) => { if (!drawer() || e.target.closest('button,input,textarea,.scroll')) return; x0 = e.clientX; x = 0; held = false; t0 = performance.now(); });
    panel.addEventListener('pointermove', (e) => { if (x0 === null) return; const d = (e.clientX - x0) * out(); if (!held) { if (d < 9) return; held = true; panel.setPointerCapture(e.pointerId); panel.style.transition = 'none'; } x = Math.max(0, d) / K.large(); panel.style.transform = `translateX(${x * out()}px)`; });
    const let1 = () => { if (x0 === null) return; const quick = x > 30 && performance.now() - t0 < 260; x0 = null; if (!held) return; panel.style.transition = ''; panel.style.transform = ''; if (x > 110 || quick) back(); }; panel.addEventListener('pointerup', let1); panel.addEventListener('pointercancel', let1);
    panel.addEventListener('pointerdown', (e) => { if (drawer() || e.target.closest('button,input,.scroll') || K.spot(e).y > K.rect(panel).top + 90 / K.large()) return; y0 = e.clientY; y = 0; t0 = performance.now(); panel.setPointerCapture(e.pointerId); panel.style.transition = 'none'; });
    panel.addEventListener('pointermove', (e) => { if (y0 === null) return; y = Math.max(0, e.clientY - y0) / K.large(); panel.style.transform = `translateY(${y}px)`; });
    const end = () => { if (y0 === null) return; const quick = y > 30 && performance.now() - t0 < 260; y0 = null; panel.style.transition = ''; panel.style.transform = ''; if (y > 90 || quick) back(); };
    panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end);
  }

  function onKey(e) {
    if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Enter') root.classList.add('keys');
    const top = stack[stack.length - 1]; if (!top) return;
    if (e.key === 'Escape') { if (top.back) { e.preventDefault(); top.back(); } return; }
    const all = [...top.layer.querySelectorAll('button:not([disabled]),input,textarea,[tabindex="0"]')].filter((b) => b.offsetWidth), i = all.indexOf(document.activeElement);
    if (e.key === 'Tab' && all.length) { e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus(); return; }
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d || document.activeElement.tagName === 'INPUT' && document.activeElement.type === 'range' || document.activeElement.tagName === 'TEXTAREA') return;
    { const a = document.activeElement; if (BT.Stage.view.side && /Up|Down/.test(e.key) && a.classList.contains('scroll') && (d < 0 ? a.scrollTop > 1 : a.scrollTop + a.clientHeight < a.scrollHeight - 1)) return; }      // across there is a keyboard more often than not, and it can read on
    // arrows go to whatever is nearest that way
    e.preventDefault(); if (i < 0) { if (all[0]) all[0].focus(); return; }
    const c = (b) => { const r = K.rect(b); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(all[i]), hor = /Left|Right/.test(e.key); let best = null, bd = 1e9;
    all.forEach((b, j) => { if (j === i) return; const [a, q] = c(b), along = (hor ? a - x : q - y) * d, off = Math.abs(hor ? q - y : a - x); if (along < 4) return; const w = along + off * 2.2; if (w < bd) { bd = w; best = b; } });
    if (best) best.focus();
  }

  // ---------------------------------------------------------------- pieces
  /* o: kind go (yellow: the one that goes on) | plain (paper) | night (asleep: the way out) | hot | dark (black, on paper or a picture) | quiet (no slab), sub (small second line), first, disabled, sound, dry (how much of the brush gives out at the right end: .07) */
  function button(label, fn, o = {}) {
    const kind = o.kind || 'go', b = h('button.btn.' + kind + (o.cls ? '.' + o.cls : ''), { onclick: (e) => { if (b.getAttribute('aria-disabled') === 'true') { sfx('deny'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } sfx(o.sound || 'tap'); fn(e); }, 'data-first': o.first, 'data-id': o.id, 'aria-label': o.aria, 'aria-disabled': o.disabled ? 'true' : null }, h('span.t', o.icon || null, label), o.sub ? h('span.s', o.sub) : null);
    b.setOff = (off) => { b.setAttribute('aria-disabled', off ? 'true' : 'false'); paint(); };
    const paint = () => { const off = b.getAttribute('aria-disabled') === 'true'; if (kind !== 'quiet') K.slab(b, off ? (kind === 'night' ? '#2a2421' : C.soot) : { go: C.accent, plain: C.paper, hot: '#d3231b', dark: C.ink, night: '#3b332f' }[kind], { seed: 'btn' + kind + (o.seed || label), under: o.under, dry: o.dry }); };
    paint();
    return b;
  }
  const cross = (fn, label = 'Close') => h('button.x', { 'aria-label': label, onclick: () => { sfx('tap'); fn(); } }, K.sign('close', 26));
  /* title row of a sheet or screen. back: draws the way out. right: anything */
  function head(title, o = {}) {
    return h('header.head', o.back ? h('button.x', { 'aria-label': 'Back', onclick: () => { sfx('tap'); o.back(); } }, K.sign('back', 28)) : null, h('div.ttl', K.word(title, { size: o.size || 38, color: o.color || C.paper, max: o.max || 270, tag: 'h2' }), o.sub ? h('p.sub', o.sub) : null), o.right || null, o.close ? cross(o.close) : null);
  }
  /* any element, on a piece of paper. kind and o are what BT.Paper knows (src/gfx/paper.js): corner squared sticky index pass receipt slip note napkin poster tag, { seed, fill, title, from ... }.
     big: a whole page. It goes without the last touch to its edges, which would take as long as everything else together */
  const leaf = (el, kind, o = {}) => (BT.Paper && o.big ? K.attach(el, (g, w, hh) => BT.Paper.paint(g, kind, w, hh, Object.assign({ shadow: 3 }, o)), { bleed: 14, seed: o.seed }) : BT.Paper && BT.Paper.skin ? BT.Paper.skin(el, kind, o) : K.paper(el, { seed: o.seed, fill: o.fill || { sticky: C.accent, receipt: '#fffaf0', napkin: '#fffaf0' }[kind], w: [1.4, 6], jitter: 4 }));

  /* Across there is not much height, and what goes on below the edge has to say so: a tab over the lower edge of whatever scrolls, for as long as something is hidden there. A click on it goes on by a page. Upright it is only there where somebody asks for it (up).
     It lies beside the box and not in it (before it, so that whatever is the last one stays the last one): in a paper that is drawn larger WebKit puts position: sticky somewhere else */
  function further(box, up) {
    const by = () => box.scrollBy({ top: box.clientHeight * 0.8, behavior: calm() ? 'auto' : 'smooth' }), arrow = K.sign('next', 15, C.paper), tab = h('span.further', { 'aria-hidden': 'true' }, h('span', { onclick: by, onwheel: (e) => { box.scrollTop += e.deltaY; } }, h('span', 'more'), arrow)); K.slab(tab.firstChild, C.ink, { seed: 'more', bleed: 3 });
    const see = () => { const V = BT.Stage && BT.Stage.ui; if (!V || !(V.side || up) || !box.isConnected || box.scrollHeight - box.scrollTop - box.clientHeight <= 14) { tab.remove(); return; } if (tab.nextSibling !== box) { box.before(tab); arrow.again(); } Object.assign(tab.style, { left: box.offsetLeft + 'px', top: box.offsetTop + box.offsetHeight + 'px', width: box.offsetWidth + 'px' }); };
    const eye = new ResizeObserver(see); eye.observe(box); [...box.children].forEach((q) => eye.observe(q)); box.addEventListener('scroll', see, { passive: true }); return box;
  }

  // ---------------------------------------------------------------- numbers that changed
  const NUM = /([+\u00d7]?\d[\d,.]*\d(?:e\d+)?[KMBT%]?|[+\u00d7]?\d[KMBT%]?)/;
  /* The second half of a forbidden card, what it wants from you, is red wherever it is printed (BT.Rules.BUTS). f: what is done with the text around it */
  let buts = null; const cutBut = (s) => { buts = buts || (BT.Rules.BUTS || []).flatMap((q) => [q, q.replace(/'/g, '\u2019')]); for (const q of buts) { const i = s.indexOf(q); if (i >= 0) return [s.slice(0, i), q, s.slice(i + q.length)]; } return null; };
  /* two versions of the same sentence -> html with the old number struck out beside the new one */
  function diff(a, b) {
    const p = cutBut(a), q = cutBut(b); if (p && q) return `${diff(p[0], q[0])}<span class="but">${diff(p[1], q[1])}</span>${diff(p[2], q[2])}`;
    const x = a.split(NUM), y = b.split(NUM);
    if (x.length !== y.length) return y.map((s, i) => (i % 2 ? `<b>${esc(s)}</b>` : esc(s))).join('');
    return y.map((s, i) => (i % 2 ? (x[i] === s ? `<b>${esc(s)}</b>` : `<span class="ch"><del>${esc(x[i])}</del> <ins>${esc(s)}</ins></span>`) : esc(s))).join('');
  }
  const bold = (s) => s.split(NUM).map((q, i) => (i % 2 ? `<b>${esc(q)}</b>` : esc(q))).join(''), plain = (s) => { const q = cutBut(s); return q ? `<span class="does">${bold(q[0])}</span><span class="but">${bold(q[1])}</span>${bold(q[2])}` : bold(s); };

  // ---------------------------------------------------------------- pictures of knickknacks
  function portrait(id, size, o = {}) { const el = h('span.pic', { style: `width:${size}px;height:${size}px` }, K.pic(id, Math.round(size * 0.86), o)); return el; }
  /* whatever sits in one slot: one thing, or two that are taped together for good. Lays out as size x size */
  function slot(ids, size, o = {}) {
    if (ids.length < 2) return portrait(ids[0], size, o); const D = K.dpr(), pad = size * 0.2, cv = BT.Ink.canvas((size + pad * 2) * D, (size + pad * 2) * D), T = BT.Rules.TRINKETS, P = BT.Paper, c = pad + size / 2;
    const el = h('span.pic.pair', { style: `width:${size}px;height:${size}px`, role: 'img', 'aria-label': ids.map((id) => T[id].name).join(' and ') + ', taped together' });
    K.stay(cv, (g) => { g.scale(D, D); if (P && P.pair) P.pair(g, ids[0], ids[1], c, c, size * 0.86, { palette: 'color', spent: o.spent }); else ids.slice(0, 2).forEach((id, i) => { if (BT.Icons) BT.Icons.draw(g, id, c + (i ? 0.17 : -0.17) * size, c + (i ? 0.1 : -0.1) * size, size * 0.62, { palette: 'color', spent: o.spent }); }); });
    Object.assign(cv.style, { width: size + pad * 2 + 'px', height: size + pad * 2 + 'px', margin: -pad + 'px', maxWidth: 'none' }); cv.setAttribute('aria-hidden', 'true'); el.append(cv); return el;
  }
  /* what is in the case, slot by slot: [{ ids }]. gum and empty ones are left out */
  const slots = (q) => { const two = q.taped || [], done = new Set(), out = []; (q.trinkets || []).map((t) => (typeof t === 'string' ? t : t.id)).filter((id) => BT.Rules.TRINKETS[id]).forEach((id) => { if (done.has(id)) return; const p = two.find((a) => a.includes(id)), ids = p ? p.filter((a) => BT.Rules.TRINKETS[a]) : [id]; ids.forEach((a) => done.add(a)); out.push({ ids }); }); return out; };
  /* the gold star that is a sticker, with its opinion of your work. Without a got: only the outline of one */
  function star(size, got = true) {
    const D = K.dpr(), cv = BT.Ink.canvas(size * D, size * D); cv.className = 'sign'; cv.style.width = cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true'); return K.stay(cv, (g) => {
    g.scale(D, D); if (got && BT.Stickers) { BT.Stickers.draw(g, 'goldStar', size * 0.49, size * 0.49, size * 0.92, {}); return; } g.translate(size / 2, size / 2); g.scale(size / 32, size / 32);
    BT.Ink.form('0,-13.4! 4.2,-4.2! 13.6,-4! 6.2,2.4! 9,12! .4,6.7! -8.5,12.4! -5.8,2.2! -13.6,-3.6! -4,-4.4!', { w: [0.9, 2], rough: 0.4, step: 2, seed: 5740 }).draw(g, got ? C.accent : C.ink, got ? C.ink : C.dim); });
  }
  // ---------------------------------------------------------------- small things that interrupt
  UI.css(`.asks { padding: 24px 22px 26px 24px; color: var(--ink); transform: rotate(-.7deg); margin: 0 1px; } .asks .big { font-size: 22px; line-height: 1.24; text-wrap: pretty; } .small .row > .btn { font-size: 21px; padding-inline: 10px 16px; } .small .row > .btn.stays { flex: 1.35; }`);
  /* What changes nothing is always on the same side, away from the thumb, and is the wider of the two. The other one is red. Hands remember sides, and a finger that taps twice is not heard: nobody loses a day by accident */
  UI.confirm = (text, yes = 'Yes', no = 'No') => ask({ label: text, back: false, cls: 'small' }, (p, done) => { const note = h('div.asks', h('p.big', text)); leaf(note, 'note', { seed: text, folds: [1, 1], lined: true }); const born = performance.now(), say = (v) => () => { if (performance.now() - born > 450) done(v); }; p.append(note, h('div.row', button(no, say(false), { kind: 'plain', first: true, cls: 'stays' }), button(yes, say(true), { kind: 'hot' }))); });

  /* low: in the strip under the page, one at a time, gone as soon as the page is touched.
     Across there is no such strip, and along the top edge lies the page: in a fight all of them lie at the foot of the window through which one sees them, above the small card if that is there, and a gold star above a small note (near). Everywhere else they lie where they do upright */
  /* A gold star that was won on the way out of a fight is told along the lower edge of the map (under), and whoever is quick sits down at the next desk before it has been read. There it moves over what is still asleep, INK x PRESS, and in every other room up to the top edge: it never lies on the knickknacks */
  const fighting = () => { const q = BT.Game && BT.Game.run && BT.Game.run.duel; return !!q && !stack.length && !(BT.Cine && BT.Cine.active) && !BT.Game.debug().onMap; };
  function near() {
    const V = BT.Stage && BT.Stage.ui; if (!V || !toasts) return; if (unders.firstChild) { const at = BT.Game.debug().onMap ? '' : fighting() ? 'fight' : 'room'; unders.at = at === 'fight'; if (unders.dataset.at !== at) unders.dataset.at = at; } const card = V.side && document.querySelector('.peek:not(.gone)');
    [toasts, lows, unders].forEach((q, i) => { const on = V.side && (i === 1 || q.at); q.classList.toggle('near', !!on); if (!on) { q.style.cssText = ''; return; } const z = V.scale, a = (V.flip ? V.safe.right : V.safe.left) + 8, w = Math.min(V.short ? 999 : 420, V.hero[2] / z - a - 10); q.style.cssText = `left:${V.flip ? V.W - a - w : a}px;right:auto;top:auto;width:${w}px;bottom:${V.H - V.stripY + (V.short ? 4 : 10) }px`; const low1 = !i && [...lows.children].filter((e) => !e.gone).pop(), over = (card ? card.offsetHeight + 12 : 0) + (low1 ? low1.offsetHeight + 6 : 0); if (over) q.style.bottom = Math.min(V.H - V.stripY + over, Math.max(V.H - V.stripY, V.H - V.safe.top - 4 - q.offsetHeight)) + 'px'; });
  }
  UI.toast = (text, o = {}) => {
    UI.mount(); const el = h('div.toast', o.icon || null, h('span', o.title ? h('b', o.title) : null, text)), box = o.low ? lows : o.under ? unders : toasts; K.attach(el, (g, w, h, s) => BT.Hud.slip(g, w, h, s), { seed: text }); if (o.low) UI.toast.clear(); if (!o.low && !o.under) toasts.at = fighting(); box.append(el); near(); UI.live((o.title ? o.title + '. ' : '') + text);
    el.bye = () => { if (el.gone) return; el.gone = true; el.classList.add('leaving'); K.off(el, [el], 260, near); }; setTimeout(el.bye, o.ms || 2600); if (o.under) { const t = setInterval(() => (el.isConnected ? near() : clearInterval(t)), 120); }
  };
  /* the ones along the top: something with a title is about to lie down there */
  UI.toast.sweep = () => { if (toasts) [...toasts.children].forEach((el) => el.bye()); };
  UI.toast.near = near;
  UI.toast.clear = () => { if (lows) [...lows.children].forEach((el) => el.bye()); };
  /* a star that something to bring hangs on */
  const gift = (ids) => { const n = Object.values(BT.Rules.KITS).filter((k) => k.star && ids.includes(k.star)).length; return n ? ' ' + BT.Rules.WORDS.bring.won : ''; };
  UI.star = (id, under) => { const f = BT.Rules.FEATS[id]; if (!f) return; sfx('unlock'); UI.toast(f.text + gift([id]), { title: 'Gold star: ' + f.name, icon: star(42), ms: 3000, under }); };
  /* a good page can earn several. More than two share one slip */
  UI.stars = (ids, under) => { const F = BT.Rules.FEATS, list = ids.filter((id) => F[id]); if (list.length < 2) { list.forEach((id) => UI.star(id, under)); return; } sfx('unlock'); UI.toast(list.map((id) => F[id].name).join(', ') + '.' + gift(list), { title: list.length + ' gold stars', icon: star(42), ms: 3400, under }); };
  UI.live = (text) => { UI.mount(); live.textContent = ''; setTimeout(() => { live.textContent = text; }, 30); };

  // ---------------------------------------------------------------- settings that stick
  const prefs = Object.assign({ music: 0.8, sfx: 0.9, speed: 1, calm: null, twos: false }, U.store.get('settings', {})), watchers = [];
  delete prefs.lefty;      // it was a choice once (everything in a mirror, for the left thumb), and nobody may be left behind in it. The stage can still do it: UI.setPref('lefty', true), until the next time the game is opened
  let still = null; const wantsCalm = () => (prefs.calm === null ? !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) : prefs.calm);
  function applyPrefs() {
    if (BT.Audio && BT.Audio.setVolume) BT.Audio.setVolume({ music: prefs.music, sfx: prefs.sfx });
    if (root) { root.classList.toggle('calm', wantsCalm()); root.classList.toggle('lefty', !!prefs.lefty); }      // first: changing the thumb lays every open sheet out again, and it measures with this
    if (BT.Stage) { BT.Stage.calm = wantsCalm(); BT.Stage.twos = !!prefs.twos; BT.Stage.lefty = !!prefs.lefty; } if (BT.Hud) { BT.Hud.lefty = !!prefs.lefty; BT.Hud.speed = prefs.speed; } if (BT.Board) BT.Board.speed = prefs.speed;
    watchers.forEach((f) => f(prefs));
  }
  UI.setPref = (key, v) => { prefs[key] = v; U.store.set('settings', prefs); applyPrefs(); };
  UI.applyPrefs = applyPrefs;                                // the sound comes later than the poster (index.html), and has to hear how loud it may be
  UI.onPref = (f) => { watchers.push(f); f(prefs); };

  // ---------------------------------------------------------------- what survives a day
  /* kits         what you can bring besides the backpack, in the order it came: whatever hangs on a star you have (hung), and what an older version has given away
     shown        what has had its moment (UI.bring)      fresh   what is marked as new until a day has begun
     news         [{ id, foe }]: knickknacks a boss has just given back to the school (R.LOCKS) and nobody has told you yet. It is written down in the same breath as the win, and crossed out when its moment has been seen
                  (UI.opened), so it is lost with no day and comes with none twice. What was open before anybody counted is simply open: only a win puts something in here
     lost         the best thing you had on you when you were last expelled, { id, grade }. It is in the Lost and Found now
     capsule      what you buried, { id, grade } as you buried it, on a day of your own or in homework that counts. The next day of your own digs it up (UI.meta.start)
     deeper       what lies below it, if you have buried something twice before you came back with a shovel: the day after digs that up
     past[id]     { won, lost, last: 'won' | 'lost', left, boss: { won, lost } }      you and them, the kid and what it turns into together, and the boss
                  alone. left: the share of health they had when they last got you
     patches[kit] highest honors survived with it, 0 for a plain win
     unread       who has written in the yearbook since you last looked       crossed   whom you have seen with the cross on already
     best         { hit: the best GO, page: what it looked like (run.best), hold: how often you have held on one page, chain: how often one GO! went off, fights: people in one day }
     last         what you brought and how hard you wanted it, for Again. early: it was over in the first period, so tomorrow they go easy on you, once
     book         how much of the current day is already in `past`: { seed, n, wrote, opened } */
  const FRESH = { v: 5, kits: [], lost: null, capsule: null, deeper: [], feats: [], honors: 0, wins: 0, runs: 0, coached: false, seenTrinkets: [], seenPockets: [], seenMarks: [], seenFoes: [], beatenFoes: [], best: { hit: 0, hearts: 0, page: null, hold: 0, chain: 0, fights: 0 }, daily: {}, history: [], last: { kit: 'backpack', honors: 0, early: false }, past: {}, patches: {}, unread: [], book: null, shown: [], fresh: [], news: [] };
  const WRITES = [1, 3, 5];                                                  // the wins after which they pick up a pen
  const own = (run) => !run.daily && !run.dare && !run.practice;             // a day of your own: not one that everybody gets
  const counts = (run) => !!run.daily && !run.practice, same = (a, b) => !!a && !!b && a.id === b.id && a.grade === b.grade;      // homework, and the one try that is handed in
  const union = (a, b) => [...new Set((a || []).concat(b || []))], FIGHT = /^(class|detention|boss)$/;
  /* every stop of the day. Before there was a map there were only the bosses you had beaten */
  const wayOf = (run) => run.way || (run.beaten || []).map((id) => ({ kind: 'boss', foe: id, end: 'won' })), wins = (run) => wayOf(run).filter((q) => q.foe && q.end === 'won');
  const thing = (q) => (q && BT.Rules.TRINKETS[q.id] && !BT.Rules.TRINKETS[q.id].free ? { id: q.id, grade: U.clamp(q.grade | 0, 0, 3) } : null);

  /* What you can bring is earned: every thing hangs on a gold star (R.KITS[id].star), and nothing comes for a day that is only over. Whoever has the star has the thing, however long ago that was.
     allKits: all of them but the backpack, the easy stars first (kits.js, R.LADDER). hung: what somebody with these stars can bring */
  const allKits = () => (BT.Rules.LADDER || []).map((q) => q[0]), hung = (feats) => allKits().filter((id) => (feats || []).includes(BT.Rules.KITS[id].star));
  /* the order in which they used to be handed out, one a day. Only for the backpacks of the very first weeks (bags) */
  const LINE = ['grandpa', 'twin', 'halloween', 'frog', 'brother', 'cast', 'toolbox', 'cold', 'shoebox', 'note', 'nothing'];

  /* a save from the very first weeks. What can be known is filled in, nothing is thrown away except the second copy of a day */
  function convert(m) {
    const rows = m.history || [], best = m.best || {}, survived = (r) => !r.left && /^(A\+|S\+?)$/.test(r.grade), patches = {};
    rows.filter(survived).forEach((r) => { if (r.backpack) patches[r.backpack] = Math.max(patches[r.backpack] || 0, r.honors || 0); });
    return Object.assign({}, m, { v: 2, patches, unread: (m.beatenFoes || []).slice(), past: {}, best });
  }
  /* The school has been rebuilt three times. The first time backpacks became strange things to bring. The second time tic-tac-toe got its GO, the third time INK and PRESS, and no number from before means anything any more:
     the records begin again, and so does whoever explains. Everything that is still true comes along: who you have beaten, your stars, your kits, your honors */
  const BAGS = ['hoarder', 'soaked', 'aplus', 'rattler', 'chain4', 'expelled', 'graduate'];      // the seven stars that used to be worth a backpack
  function rebuild(m) {
    if (!m.v) m = convert(m); if (m.v < 3) m = bags(m); const T = BT.Rules.TRINKETS || {}, out = Object.assign({}, m, { v: 5, best: Object.assign({}, FRESH.best), book: null, seenTrinkets: (m.seenTrinkets || []).filter((id) => T[id]), seenPockets: (m.seenPockets || []).filter((id) => (BT.Rules.CONTRABAND || {})[id]), history: (m.history || []).map((q) => ({ old: true, grade: q.grade, at: q.at })), daily: Object.fromEntries(Object.entries(m.daily || {}).map(([d, q]) => [d, { grade: q.grade, old: true }])) });
    for (const k of ['goal', 'styles', 'lastYear', 'notes', 'tips', 'looked']) delete out[k]; return out;
  }
  /* Whoever had backpacks open gets as many strange things to bring, and whatever a rival had taken lies in the Lost and Found */
  function bags(m) {
    const feats = m.feats || [], open = Array.isArray(m.bags) ? m.bags.length : BAGS.filter((id) => feats.includes(id)).length, sewn = Object.values(m.patches || {}).filter((n) => n >= 0), r = m.rival, past = Object.assign({}, m.past);
    (m.beatenFoes || []).forEach((id) => { const p = Object.assign({ won: 1, lost: 0, last: 'won', left: 0 }, past[id]); if (!p.boss) p.boss = { won: Math.max(1, p.won), lost: 0 }; past[id] = p; });
    const out = Object.assign({}, m, { kits: LINE.slice(0, open), lost: r && r.trinket ? { id: r.trinket, grade: r.grade || 0 } : null, capsule: null, last: { kit: 'backpack', honors: Math.min(m.honors || 0, (m.last || {}).honors || 0) }, past, patches: sewn.length ? { backpack: Math.max(...sewn) } : {}, shown: [] });
    for (const k of ['bags', 'packs', 'rival', 'owed']) delete out[k]; try { for (const k of ['photos', 'mugs']) localStorage.removeItem('bleedthrough.' + k); } catch (e) { /* nothing is kept here */ } return out;      // they have all been drawn again since
  }
  let pocket = {};                                          // where nothing may be stored it is at least remembered until the tab is closed
  UI.meta = {
    get() {
      let m = U.store.get('meta', pocket); if (!m || typeof m !== 'object') m = {}; if (Object.keys(m).length && !(m.v >= 5)) m = rebuild(m);
      const out = Object.assign({}, FRESH, m, { kits: union(m.kits, hung(m.feats)), best: Object.assign({}, FRESH.best, m.best), last: Object.assign({}, FRESH.last, m.last), lost: thing(m.lost), capsule: thing(m.capsule) }); delete out.owed; delete out.came; return out;      // the queue of the days when every day gave one away
    },
    /* can you bring it? */
    has(id, m) { return id === 'backpack' || (m || UI.meta.get()).kits.includes(id); },
    /* every kit there is, the ones you have first, then the others, the easy ones first */
    line(m) { m = m || UI.meta.get(); const all = allKits(), have = m.kits.filter((id) => all.includes(id)); return ['backpack'].concat(have, all.filter((id) => !have.includes(id))); },
    /* what you can bring by now and have never been shown */
    unseen(m) { m = m || UI.meta.get(); const all = allKits(); return m.kits.filter((id) => all.includes(id) && !m.shown.includes(id)); },
    /* what a boss has left behind for the whole school, and you have not been told: the first one first. What has gone from the list since, or hangs on somebody else now, is no news */
    news(m) { m = m || UI.meta.get(); const shut = BT.Rules.shutFor(m); return m.news.filter((q) => q && BT.Rules.TRINKETS[q.id] && !shut.includes(q.id)); },
    /* its moment has been seen to its end. You have read its card, so it is in the Glossary now */
    heard(ids) { const m = UI.meta.get(); UI.meta.set({ news: m.news.filter((q) => !ids.includes(q.id)), seenTrinkets: union(m.seenTrinkets, ids) }); },
    /* the stars that somebody has earned long ago and nobody has given out, because they are new or because the save comes from another phone. What hangs on them comes along */
    late() { const m = UI.meta.get(), F = BT.Rules.FEATS, L = Object.keys(F).filter((id) => F[id].life && !m.feats.includes(id) && F[id].life(m)); if (L.length) UI.meta.set({ feats: union(m.feats, L) }); return L; },
    /* does a day of your own begin in Kindergarten? For whoever is new, and for whoever only knows the school from before there was one */
    kinder() { const m = UI.meta.get(); return !!UI.kinder && !m.notes && (!m.coached || Object.keys(m.past).length > 0); },
    set(part) { const m = Object.assign(UI.meta.get(), part); if (!U.store.set('meta', m)) pocket = m; return m; },
    /* what R.newRun takes, from what somebody chose: { seed, kit, honors, daily, practice, dare }. On a day of your own the time capsule is dug up, the Lost and Found
       has what you lost, the very first one is a gentle one (first), and after one that ended in the first period they have heard about you (rough). A day that everybody gets
       knows nothing about you; a dare brings along whatever it was for them. A day that was thrown away before its first stop gives the capsule back. Whatever begins comes
       through here while the day before it is still written down: homework somebody walks away from is handed in now */
    start(o = {}) {
      const was = U.store.get('run', null), left = UI.meta.handIn(was); UI.meta.keepWin(was); const m = UI.meta.get(), mine = own(o), again = was && was.v === BT.Rules.EDITION && !was.over && own(was) && wayOf(was).length < 2 ? thing(was.capsule) : null, kit = o.daily ? UI.kitOf ? UI.kitOf(o.daily) : 'backpack' : (BT.Rules.KITS || { backpack: 1 })[o.kit] ? o.kit : 'backpack', down = [same(again, m.capsule) ? null : again, m.capsule].concat(m.deeper.map(thing)).filter(Boolean), cap = mine ? down.shift() || null : null;      // what lies in the ground, the top one first
      UI.meta.set(Object.assign({ capsule: down[0] || null, deeper: down.slice(1) }, mine ? { last: { kit, honors: o.honors || 0, early: false } } : null)); if (left && root) UI.toast(`Homework handed in: ${left}.`);
      return Object.assign({ honors: 0, daily: null, practice: false, dare: null }, o, { kit, first: mine ? !m.coached && !m.runs : !!o.first, rough: mine ? !!m.last.early && m.runs > 0 : !!o.rough, capsule: mine ? cap : thing(o.capsule), lost: mine ? m.lost : null, pieces: !o.daily && m.beatenFoes.includes('principal'), shut: mine ? BT.Rules.shutFor(m) : [] });
    },
    /* the first "Do it" is the try. Homework that is still open is handed in as it is, and its grade comes back. Anything else: null, and nothing happens */
    handIn(run) {
      const m = UI.meta.get(), q = run && m.daily[run.daily]; if (!run || run.v !== BT.Rules.EDITION || !counts(run) || run.over || run.filed || (q && !q.old)) return null;
      try { const R = BT.Rules, r = (R.mend && R.mend(run)) || run, sum = R.summary(r); UI.meta.finish(r, sum, UI.today ? UI.today() : r.daily, null); return sum.grade; } catch (e) { console.error('homework nobody can read: ' + e.message); return null; }
    },
    /* The principal is beaten and the day is not over yet (his desk, the basement): whoever begins another one then has won this one all the same. Also if they had dropped out of it before and come back to class (filed: left) */
    keepWin(run) {
      if (!run || run.v !== BT.Rules.EDITION || !run.passed || run.over || counts(run)) return; const q = UI.meta.get().history[0]; if (run.filed && (run.filed !== 'left' || !q || q.seed !== run.seed || q.won)) return;
      try { const R = BT.Rules, r = R.mend(run); if (r) UI.meta.finish(r, R.summary(r), UI.today ? UI.today() : r.daily, null); } catch (e) { console.error('a day nobody can read: ' + e.message); }
    },
    /* one more between you and them. True if that makes them write in your yearbook */
    met(id, won, left, boss) {
      const m = UI.meta.get(), p = Object.assign({ won: 0, lost: 0, left: 0 }, m.past[id]), q = (p.boss = Object.assign({ won: 0, lost: 0 }, p.boss)); if (won) p.won++; else { p.lost++; p.left = U.clamp(+left || 0); } if (boss) q[won ? 'won' : 'lost']++; p.last = won ? 'won' : 'lost';
      const pen = won && WRITES.includes(p.won); UI.meta.set({ past: Object.assign({}, m.past, { [id]: p }), seenFoes: union(m.seenFoes, [id]), beatenFoes: won ? union(m.beatenFoes, [id]) : m.beatenFoes, unread: pen ? union(m.unread, [id]) : m.unread }); return !!pen;
    },
    /* a star that no single day can give, or that is given outside of one. True if it is new */
    star(id) { const m = UI.meta.get(); if (!BT.Rules.FEATS[id] || m.feats.includes(id)) return false; UI.meta.set({ feats: union(m.feats, [id]) }); return true; },
    /* call after every stop and everything you take: things and people met, stars, and what has been earned. Returns stars never seen before */
    see(run, offered = []) {
      const m = UI.meta.get(), F = BT.Rules.FEATS, beat = wins(run), known = m.book && m.book.seed === run.seed && m.book.n <= beat.length ? m.book : { seed: run.seed, n: 0, wrote: [] }, shut = BT.Rules.shutFor(m), wrote = beat.slice(known.n).filter((q) => UI.meta.met(q.foe, true, 0, q.kind === 'boss')).map((q) => q.foe), n = UI.meta.get();
      /* The first win over a boss, wherever it was: homework counts as well, and there the rules have nothing to open (run.shut) and nothing to say. So it is the save that is asked, before and after */
      const still = BT.Rules.shutFor(n), open = shut.filter((id) => !still.includes(id)).map((id) => ({ id, foe: BT.Rules.LOCKS[id] }));
      const life = Object.keys(F).filter((id) => F[id].life && !n.feats.includes(id) && F[id].life(n)), fresh = (run.feats || []).filter((id) => !n.feats.includes(id)).concat(life), hid = own(run) || counts(run) ? thing(run.buried) : null;
      UI.meta.set({ seenTrinkets: union(n.seenTrinkets, run.trinkets.concat(offered.filter((id) => BT.Rules.TRINKETS[id]))), seenPockets: union(n.seenPockets, run.pockets), seenMarks: union(n.seenMarks, run.marks.filter((k) => k !== 'x' && BT.Rules.MARKS[k] && BT.Rules.MARKS[k].rarity !== 'plain')), seenFoes: union(n.seenFoes, wayOf(run).map((q) => q.foe).filter(Boolean)), feats: union(n.feats, fresh), capsule: hid || n.capsule, deeper: hid && n.capsule && !same(hid, n.capsule) ? [n.capsule].concat(n.deeper) : n.deeper, news: n.news.concat(open), book: { seed: run.seed, n: beat.length, wrote: known.wrote.concat(wrote), opened: (known.opened || []).concat(open.map((q) => q.id)) } });
      return fresh;
    },
    /* call when the day is over, with R.summary(run), today's date as yyyy-mm-dd. A day that ends a second time, after
       Summer School (run.filed is set by then), is the same day: its line in the history is changed, not repeated. Everything the report card shows
       that is not in the summary comes back, for run.filing:
         fresh    stars never seen before          records  which bests were beaten: hit hold chain fights
         kits     what you can bring from now on and have not been shown yet: whatever hangs on the stars of this day, or nothing
         honors   the level that has just been opened, or 0         patch  sewn on today: {kit, level} or null
         wrote    who wrote in the yearbook today        opened   ids of the knickknacks that a boss has given back to the school today
         day      { foe: {id, name, boss, hp, max, top, rounds: of theirs that were yours, short: hearts you needed more, fatal: the lines that did it} or null, where: the kind of stop it ended on, practice, dare, capsule: what was dug up that morning, first, rough }         */
    finish(run, sum, date) {
      const same = !!run.filed, fresh = UI.meta.see(run), D = run.duel, lost = run.over === 'over' || run.over === 'summer', d = run.death || {}, st = run.stats;
      /* somebody got you, or you were in the middle of them when you left. Not whoever you had beaten before something in the hallway did it */
      const foe = D && D.foe && (run.over === 'victory' || !D.over || (lost && D.over !== 'win' && (!d.kind || FIGHT.test(d.kind)))) ? { id: D.foe.subject, name: D.foe.name, boss: !!D.foe.boss, hp: D.over === 'win' ? 0 : D.foe.hp, max: D.foe.hpMax, top: D.sum || 0, rounds: D.foe.boss ? D.foe.phase - 1 : 0, short: D.short || 0 } : null;
      if (lost && foe) UI.meta.met(foe.id, false, foe.hp / foe.max, foe.boss);
      const m = UI.meta.get(), b = Object.assign({}, m.best), records = [], fights = wins(run).length, up = (k, v) => { if (v > (b[k] || 0)) { b[k] = v; records.push(k); } };
      if (st.bestHit > (b.hit || 0)) b.page = run.best || null; up('hit', st.bestHit); up('hearts', Math.max(st.heartsTop || 0, run.hearts)); up('hold', st.heldMax); up('chain', st.chainMax); up('fights', fights);
      const signs = UI.signs ? UI.signs(wayOf(run)) : '', left = foe && foe.max ? foe.hp / foe.max : 0, line = { grade: sum.grade, signs, hit: st.bestHit, won: !!sum.won, foe: (lost || !run.over) && foe ? foe.id : null, boss: !!(foe && foe.boss), hp: left, period: d.period || run.period, chain: st.chainMax, seed: run.seed };
      const daily = Object.assign({}, m.daily), hers = daily[run.daily]; if (run.daily && !run.practice && (!hers || hers.old || (same && hers.seed === run.seed))) daily[run.daily] = line;
      const row = Object.assign({}, line, { left: !run.over && !sum.won, at: date, kit: run.kit, honors: run.honors, fights }, run.daily ? { daily: run.daily, practice: !!run.practice } : null), old = m.history[0], over = same && old && old.seed === run.seed;
      const kits = same ? [] : UI.meta.unseen(m), had = m.patches[run.kit], patch = sum.won && run.kit && !(had >= run.honors) ? { kit: run.kit, level: run.honors } : null;
      const honors = sum.won ? Math.max(m.honors, Math.min(8, run.honors + 1)) : m.honors, rank = { common: 0, uncommon: 1, rare: 2, mythical: 3 }, best = lost && own(run) ? run.trinkets.filter((id) => BT.Rules.TRINKETS[id] && !BT.Rules.TRINKETS[id].free && !BT.Rules.isForbidden(id)).map((id, i) => ({ id, grade: (run.grades || {})[id] || 0, w: ((run.grades || {})[id] || 0) * 100 + (rank[BT.Rules.TRINKETS[id].rarity] || 0) * 10 - i / 10 })).sort((a, c) => c.w - a.w)[0] : null;
      UI.meta.set({ best: b, runs: m.runs + (same ? 0 : 1), wins: m.wins + (sum.won && (!same || (over && !old.won)) ? 1 : 0), honors, daily, history: [row].concat(over ? m.history.slice(1) : m.history).slice(0, 12), patches: patch ? Object.assign({}, m.patches, { [patch.kit]: patch.level }) : m.patches,
        lost: best ? { id: best.id, grade: best.grade } : m.lost, last: Object.assign({}, m.last, kits.length ? { kit: kits[kits.length - 1] } : null, own(run) && !same ? { early: run.over === 'over' && (d.period || run.period) === 1 } : null) });
      return { fresh, records, kits, honors: honors > m.honors ? honors : 0, patch, wrote: (m.book || { wrote: [] }).wrote, opened: (m.book || {}).opened || [], day: { foe, where: d.kind || (foe ? (foe.boss ? 'boss' : 'class') : null), practice: !!run.practice, dare: run.dare || null, capsule: thing(run.capsule), first: !!run.first, rough: !!run.rough } };
    },
  };

  /* once and at once, before anybody plays on */
  { const m = U.store.get('meta', null); if (m && typeof m === 'object' && Object.keys(m).length) { if (!(m.v >= 5)) U.store.set('meta', UI.meta.get()); UI.meta.late(); } }

  // ---------------------------------------------------------------- mounting, and buttons over the canvas for people without a finger on it
  let keys, stamped = '';
  function syncKeys() {
    if (!BT.Hud || !BT.Stage || !BT.Stage.view || stack.length || document.hidden) return;
    const z = BT.Game && BT.Game.run && BT.Game.run.duel && !BT.Game.run.duel.finished && BT.Hud.zones ? BT.Hud.zones() : [], id = z.map((q) => q.key + q.label).join('|');
    if (id === stamped) return; stamped = id;
    const had = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.key;
    keys.replaceChildren(...z.map((q) => h('button', { 'data-key': q.key, 'aria-label': q.label, onclick: () => { if (UI.onAction) UI.onAction(q.act || Object.assign({ kind: q.kind }, q.id !== undefined ? { id: q.id } : null, q.slot !== undefined ? { slot: q.slot } : null, q.ids ? { ids: q.ids } : null)); }, onfocus: () => { if (root.classList.contains('keys')) BT.Hud.focus = q.key; }, onblur: () => { BT.Hud.focus = null; } })));
    if (had) { const b = [...keys.children].find((q) => q.dataset.key === had); if (b) b.focus(); }
  }
  UI.mount = (parent) => {
    if (root) return root;
    root = h('div#ui'); live = h('div.vh', { 'aria-live': 'polite' }); toasts = h('div.toasts'); lows = h('div.toasts.low'); unders = h('div.toasts.under'); keys = h('div.hudkeys', { role: 'toolbar', 'aria-label': 'Your desk' });
    root.append(keys, live, toasts, lows, unders); (parent && parent.nodeType ? parent : document.body).append(root);
    if (BT.Stage && BT.Stage.onTurn) BT.Stage.onTurn((v, was, lost) => { stack.slice().forEach((s) => { if (lost) s.lost(); else if (s.turn) s.turn(); }); near(); });
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', () => { root.classList.remove('keys'); if (BT.Hud) BT.Hud.focus = null; }, true); setInterval(syncKeys, 400); applyPrefs();
    try { still = matchMedia('(prefers-reduced-motion: reduce)'); still.addEventListener('change', applyPrefs); } catch (e) { /* an old browser is asked once */ }      // whoever switches it on in the middle of the day means now. Held on to, or WebKit forgets that somebody listens
    return root;
  };

  Object.assign(UI, { prefs, ask, h, el: { button, head, cross, portrait, slot, slots, leaf, star, further }, fx: { sfx, calm, sleep }, words: { diff, plain, esc } });
  Object.defineProperty(UI, 'open', { get: () => stack.length > 0 });
})(window.BT = window.BT || {});
