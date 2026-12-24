/* BLEEDTHROUGH: BT.UI core. Sheets that rise from the bottom edge, full screens slapped on the desk,
   and the pieces they are made of. Everything returns a Promise with the player's choice.

   UI.mount(parent)     once, after BT.Stage.init. Also puts invisible buttons over the HUD for keyboards and screen readers
   UI.open              true while anything covers the game (the game should not take board taps then)
   UI.handle(action, run)  what a tap on the HUD means. Resolves to {use:id}, {leave:'home'|'quit'} or null
   UI.prefs, UI.setPref(key, value), UI.onPref(fn)       music sfx speed calm lefty, kept in storage
   UI.meta              what survives a day: kits, stars, honors, records, yearbook, homework, patches, what is buried and what was lost.
                        get() set(part) has(kit) start(o) see(run, offered) finish(run, sum, date, pen) met(id, won, left, boss) star(id)
   UI.css(text)         the styles of one screen, brought along by the file that draws it. Begin every selector with a class of your own
   UI.toast(text), UI.star(featId), UI.stars([featIds]), UI.live(text) for screen readers                                              */
(function (BT) {
  'use strict';
  const UI = (BT.UI = BT.UI || {}), K = BT.Skin, C = K.C, U = BT.util;
  let root, live, stack = [], toasts, lows;

  // ---------------------------------------------------------------- tiny DOM helper
  /* h('div.card#x', {attrs or on*: fn}, ...children) */
  function h(spec, props, ...kids) {
    const m = spec.match(/^([a-z0-9]*)(.*)$/i), el = document.createElement(m[1] || 'div');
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
  /* o: full (covers the stage), cls, label (for screen readers), back (value when dismissed; leave out to forbid), hatch:false, tall
     again: a second tap on the same spot while it is still rising, so a double tap can mean something
   build(panel, done, layer) fills it. Resolves with whatever done() was given */
  let tapped = { x: -99, y: -99 };
  document.addEventListener('pointerdown', (e) => { tapped = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  function ask(o, build) {
    UI.mount();
    return new Promise((resolve) => {
      const from = document.activeElement, canBack = 'back' in o;
      const panel = h('div.panel', { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.label, tabindex: -1 });
      const layer = h('div.layer.' + (o.full ? 'full' : 'sheet') + (o.cls ? '.' + o.cls.split(' ').join('.') : ''), o.full || o.hatch === false ? null : h('div.hatch'), panel);
      let over = false;
      const done = (v) => {
        if (over) return; over = true; layer.classList.add('leaving'); layer.inert = true;
        stack = stack.filter((s) => s !== me); refresh();
        setTimeout(() => layer.remove(), calm() ? 0 : 220);
        if (from && from.isConnected && from !== document.body && from.focus) from.focus({ preventScroll: true });
        resolve(v);
      };
      const me = { layer, back: canBack ? () => { sfx('tap'); done(o.back); } : null };
      const born = performance.now();                       // the tap that opened this must not also press something in it
      layer.addEventListener('click', (e) => { if (performance.now() - born < 130 && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
      if (o.again) { const at = tapped; layer.addEventListener('pointerdown', (e) => { if (performance.now() - born < 420 && Math.hypot(e.clientX - at.x, e.clientY - at.y) < 40) { e.stopPropagation(); o.again(done); } }, true); }
      if (canBack && !o.full) { layer.querySelector('.hatch') && layer.querySelector('.hatch').addEventListener('click', () => me.back()); slideAway(panel, me.back); }
      if (!o.full) K.desk(panel, { seed: o.label });
      build(panel, done, layer);
      stack.push(me); root.append(layer); refresh(); UI.toast.clear(); if (o.full && !/title/.test(o.cls)) UI.toast.sweep();
      const first = panel.querySelector('[data-first]') || panel; first.focus({ preventScroll: true });
    });
  }
  function refresh() { root.classList.toggle('busy', stack.length > 0); stack.forEach((s, i) => { s.layer.inert = i !== stack.length - 1; }); if (keys) keys.inert = stack.length > 0; }

  /* pull a sheet down by its top to put it away */
  function slideAway(panel, back) {
    let y0 = null, y = 0, t0 = 0;
    panel.addEventListener('pointerdown', (e) => { if (e.target.closest('button,input,.scroll') || e.clientY > panel.getBoundingClientRect().top + 90) return; y0 = e.clientY; y = 0; t0 = performance.now(); panel.setPointerCapture(e.pointerId); panel.style.transition = 'none'; });
    panel.addEventListener('pointermove', (e) => { if (y0 === null) return; y = Math.max(0, e.clientY - y0); panel.style.transform = `translateY(${y}px)`; });
    const end = () => { if (y0 === null) return; const quick = y > 30 && performance.now() - t0 < 260; y0 = null; panel.style.transition = ''; panel.style.transform = ''; if (y > 90 || quick) back(); };
    panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end);
  }

  function onKey(e) {
    if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Enter') root.classList.add('keys');
    const top = stack[stack.length - 1]; if (!top) return;
    if (e.key === 'Escape') { if (top.back) { e.preventDefault(); top.back(); } return; }
    const all = [...top.layer.querySelectorAll('button:not([disabled]),input,[tabindex="0"]')].filter((b) => b.offsetWidth), i = all.indexOf(document.activeElement);
    if (e.key === 'Tab' && all.length) { e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus(); return; }
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d || document.activeElement.tagName === 'INPUT' && document.activeElement.type === 'range') return;
    // arrows go to whatever is nearest that way
    e.preventDefault(); if (i < 0) { if (all[0]) all[0].focus(); return; }
    const c = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(all[i]), hor = /Left|Right/.test(e.key); let best = null, bd = 1e9;
    all.forEach((b, j) => { if (j === i) return; const [a, q] = c(b), along = (hor ? a - x : q - y) * d, off = Math.abs(hor ? q - y : a - x); if (along < 4) return; const w = along + off * 2.2; if (w < bd) { bd = w; best = b; } });
    if (best) best.focus();
  }

  // ---------------------------------------------------------------- pieces
  /* o: kind go (yellow) | plain (paper) | hot | dark (black, for on top of a picture) | quiet (no slab), sub (small second line), first, disabled, sound, dry (how much of the brush gives out at the right end: .07) */
  function button(label, fn, o = {}) {
    const kind = o.kind || 'go', b = h('button.btn.' + kind + (o.cls ? '.' + o.cls : ''), { onclick: (e) => { if (b.getAttribute('aria-disabled') === 'true') { sfx('deny'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } sfx(o.sound || 'tap'); fn(e); }, 'data-first': o.first, 'aria-label': o.aria, 'aria-disabled': o.disabled ? 'true' : null }, h('span.t', o.icon || null, label), o.sub ? h('span.s', o.sub) : null);
    b.setOff = (off) => { b.setAttribute('aria-disabled', off ? 'true' : 'false'); paint(); };
    const paint = () => { const off = b.getAttribute('aria-disabled') === 'true'; if (kind !== 'quiet') K.slab(b, off ? C.soot : { go: C.accent, plain: C.paper, hot: C.hot, dark: C.ink }[kind], { seed: 'btn' + kind + (o.seed || label), under: o.under, dry: o.dry }); };
    paint();
    return b;
  }
  const cross = (fn, label = 'Close') => h('button.x', { 'aria-label': label, onclick: () => { sfx('tap'); fn(); } }, K.sign('close', 26));
  /* title row of a sheet or screen. back: draws the way out. right: anything */
  function head(title, o = {}) {
    return h('header.head', o.back ? h('button.x', { 'aria-label': 'Back', onclick: () => { sfx('tap'); o.back(); } }, K.sign('back', 28)) : null, h('div.ttl', K.word(title, { size: o.size || 38, color: o.color || C.accent, max: o.max || 270, tag: 'h2' }), o.sub ? h('p.sub', o.sub) : null), o.right || null, o.close ? cross(o.close) : null);
  }
  function tabs(list, now, pick) {
    const row = h('div.tabs', { role: 'tablist' }), mark = (id) => { row.querySelectorAll('.tab').forEach((b) => { const on = b.dataset.id === id; b.setAttribute('aria-selected', on); const s = b.querySelector('.skin'); if (s) s.remove(); if (on) K.attach(b, (g, w, hh, s2) => BT.Ink.brush(`4,${hh - 6},3 ${w * 0.4},${hh - 7},7 ${w - 4},${hh - 6},3`, { dry: 0.2, seed: s2 }).fill(g, C.accent), { bleed: 4 }); }); };
    list.forEach(([id, label]) => row.append(h('button.tab', { role: 'tab', 'data-id': id, onclick: () => { sfx('tap'); mark(id); pick(id); } }, label))); mark(now);
    return row;
  }

  /* any element, on a piece of paper. kind and o are what BT.Paper knows (src/gfx/paper.js): corner squared sticky index pass receipt slip note napkin poster tag, { seed, fill, title, from ... }.
     big: a whole page. It goes without the last touch to its edges, which would take as long as everything else together */
  const leaf = (el, kind, o = {}) => (BT.Paper && o.big ? K.attach(el, (g, w, hh) => BT.Paper.paint(g, kind, w, hh, Object.assign({ shadow: 3 }, o)), { bleed: 14, seed: o.seed }) : BT.Paper && BT.Paper.skin ? BT.Paper.skin(el, kind, o) : K.paper(el, { seed: o.seed, fill: o.fill || { sticky: C.accent, receipt: '#fffaf0', napkin: '#fffaf0' }[kind], w: [1.4, 6], jitter: 4 }));

  // ---------------------------------------------------------------- numbers that changed
  const NUM = /([+\u00d7]?\d[\d,.]*\d(?:e\d+)?[KMBT%]?|[+\u00d7]?\d[KMBT%]?)/;
  /* two versions of the same sentence -> html with the old number struck out beside the new one */
  function diff(a, b) {
    const x = a.split(NUM), y = b.split(NUM);
    if (x.length !== y.length) return y.map((s, i) => (i % 2 ? `<b>${esc(s)}</b>` : esc(s))).join('');
    return y.map((s, i) => (i % 2 ? (x[i] === s ? `<b>${esc(s)}</b>` : `<span class="ch"><del>${esc(x[i])}</del> <ins>${esc(s)}</ins></span>`) : esc(s))).join('');
  }
  const plain = (s) => s.split(NUM).map((q, i) => (i % 2 ? `<b>${esc(q)}</b>` : esc(q))).join('');

  // ---------------------------------------------------------------- pictures of knickknacks
  const kindWord = (t) => (t.signature ? 'signature' : t.rarity) + (t.kind === 'gadget' ? ' gadget' : '');
  function gradeStamp(run, id, size = 26, over) { const g = BT.Rules.GRADES[over !== undefined ? over : run ? BT.Rules.grade(run, id) : 0]; return K.stamp(g, { size, label: 'Grade ' + g }); }
  function portrait(id, size, o = {}) { const t = BT.Rules.TRINKETS[id], el = h('span.pic', { style: `width:${size}px;height:${size}px` }, K.pic(id, Math.round(size * 0.86), o)); if (o.splash !== false) K.splash(el, o.spent ? C.soot : K.RARITY[t.rarity], { seed: id }); return el; }
  /* whatever sits in one slot: one thing, or two that are taped together for good. Lays out as size x size */
  function slot(ids, size, o = {}) {
    if (ids.length < 2) return portrait(ids[0], size, o); const D = K.dpr(), pad = size * 0.2, cv = BT.Ink.canvas((size + pad * 2) * D, (size + pad * 2) * D), T = BT.Rules.TRINKETS, g = cv.getContext('2d'), P = BT.Paper, c = pad + size / 2;
    const el = h('span.pic.pair', { style: `width:${size}px;height:${size}px`, role: 'img', 'aria-label': ids.map((id) => T[id].name).join(' and ') + ', taped together' }); g.scale(D, D);
    if (o.splash !== false) ids.forEach((id, i) => { const q = BT.Ink.rnd(id.length * 7 + i), p = [], x = c + (i ? 0.17 : -0.17) * size, y = c + (i ? 0.1 : -0.1) * size; for (let k = 0; k < 9; k++) { const a = k / 9 * BT.Ink.TAU, r = q.range(0.34, 0.42) * size; p.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`); } BT.Ink.blot(p.join(' '), { seed: 5730 + i, step: 3 }).fill(g, K.RARITY[T[id].rarity]); });
    if (P && P.pair) P.pair(g, ids[0], ids[1], c, c, size * 0.86, { palette: 'color', spent: o.spent }); else ids.slice(0, 2).forEach((id, i) => { if (BT.Icons) BT.Icons.draw(g, id, c + (i ? 0.17 : -0.17) * size, c + (i ? 0.1 : -0.1) * size, size * 0.62, { palette: 'color', spent: o.spent }); });
    Object.assign(cv.style, { width: size + pad * 2 + 'px', height: size + pad * 2 + 'px', margin: -pad + 'px', maxWidth: 'none' }); cv.setAttribute('aria-hidden', 'true'); el.append(cv); return el;
  }
  /* what is in the case, slot by slot: [{ ids }]. gum and empty ones are left out */
  const slots = (q) => { const two = q.taped || [], done = new Set(), out = []; (q.trinkets || []).map((t) => (typeof t === 'string' ? t : t.id)).filter((id) => BT.Rules.TRINKETS[id]).forEach((id) => { if (done.has(id)) return; const p = two.find((a) => a.includes(id)), ids = p ? p.filter((a) => BT.Rules.TRINKETS[a]) : [id]; ids.forEach((a) => done.add(a)); out.push({ ids }); }); return out; };
  /* the gold star that is a sticker, with its opinion of your work. Without a got: only the outline of one */
  function star(size, got = true) {
    const D = K.dpr(), cv = BT.Ink.canvas(size * D, size * D), g = cv.getContext('2d'); g.scale(D, D); cv.className = 'sign'; cv.style.width = cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true');
    if (got && BT.Stickers) { BT.Stickers.draw(g, 'goldStar', size / 2, size / 2, size * 0.98, {}); return cv; } g.translate(size / 2, size / 2); g.scale(size / 32, size / 32);
    BT.Ink.form('0,-13.4! 4.2,-4.2! 13.6,-4! 6.2,2.4! 9,12! .4,6.7! -8.5,12.4! -5.8,2.2! -13.6,-3.6! -4,-4.4!', { w: [0.9, 2], rough: 0.4, step: 2, seed: 5740 }).draw(g, got ? C.accent : C.ink, got ? C.ink : C.dim); return cv;
  }
  /* wall of small icons, one pressed at a time. o: selected, badge(id), dim(id) -> bool, label(id), size */
  function tiles(ids, o, pick) {
    const box = h('div.tiles', { role: 'listbox', 'aria-label': o.aria || 'Knickknacks' }), press = (b, id) => { [...box.children].forEach((q) => q.setAttribute('aria-selected', q === b)); pick(id); };
    ids.forEach((id) => {
      const off = o.dim && o.dim(id), b = h('button.tile', { role: 'option', 'aria-selected': o.selected === id, 'aria-label': (o.label && o.label(id)) || BT.Rules.TRINKETS[id].name, onclick: () => { sfx('card_hover'); press(b, id); } }, portrait(id, o.size || 58, { spent: off, splash: !off }), o.badge ? h('span.badge', o.badge(id)) : null);
      box.append(b);
    });
    box.select = (id) => { const i = ids.indexOf(id); if (i >= 0) press(box.children[i], id); };
    return box;
  }

  // ---------------------------------------------------------------- small things that interrupt
  UI.css(`.asks { padding: 24px 22px 26px 24px; color: var(--ink); transform: rotate(-.7deg); margin: 0 1px; } .asks .big { font-size: 22px; line-height: 1.24; text-wrap: pretty; } .small .row > .btn { font-size: 21px; padding-inline: 10px 16px; }`);
  UI.confirm = (text, yes = 'Yes', no = 'No') => ask({ label: text, back: false, cls: 'small' }, (p, done) => { const note = h('div.asks', h('p.big', text)); leaf(note, 'note', { seed: text, folds: [1, 1], lined: true }); p.append(note, h('div.row', button(no, () => done(false), { kind: 'plain', first: true }), button(yes, () => done(true), { kind: 'hot' }))); });

  /* low: in the strip under the page, one at a time, gone as soon as the page is touched */
  UI.toast = (text, o = {}) => {
    UI.mount(); const el = h('div.toast', o.icon || null, h('span', o.title ? h('b', o.title) : null, text)), box = o.low ? lows : toasts; K.paper(el, { seed: text, jitter: o.low ? 3 : 4 }); if (o.low) UI.toast.clear(); box.append(el); UI.live((o.title ? o.title + '. ' : '') + text);
    el.bye = () => { if (el.gone) return; el.gone = true; el.classList.add('leaving'); setTimeout(() => el.remove(), 260); }; setTimeout(el.bye, o.ms || 2600);
  };
  /* the ones along the top: something with a title is about to lie down there */
  UI.toast.sweep = () => { if (toasts) [...toasts.children].forEach((el) => el.bye()); };
  UI.toast.clear = () => { if (lows) [...lows.children].forEach((el) => el.bye()); };
  UI.star = (id) => { const f = BT.Rules.FEATS[id]; if (!f) return; sfx('unlock'); UI.toast(f.text, { title: 'Gold star: ' + f.name, icon: star(42), ms: 3000 }); };
  /* a good page can earn several. More than two share one slip */
  UI.stars = (ids) => { const F = BT.Rules.FEATS, list = ids.filter((id) => F[id]); if (list.length < 3) { list.forEach(UI.star); return; } sfx('unlock'); UI.toast(list.map((id) => F[id].name).join(', ') + '.', { title: list.length + ' gold stars', icon: star(42), ms: 3400 }); };
  UI.live = (text) => { UI.mount(); live.textContent = ''; setTimeout(() => { live.textContent = text; }, 30); };

  // ---------------------------------------------------------------- settings that stick
  const prefs = Object.assign({ music: 0.8, sfx: 0.9, speed: 1, calm: null, lefty: false }, U.store.get('settings', {})), watchers = [];
  const wantsCalm = () => (prefs.calm === null ? !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) : prefs.calm);
  function applyPrefs() {
    if (BT.Audio && BT.Audio.setVolume) BT.Audio.setVolume({ music: prefs.music, sfx: prefs.sfx });
    if (BT.Stage) BT.Stage.calm = wantsCalm(); if (BT.Hud) { BT.Hud.lefty = prefs.lefty; BT.Hud.speed = prefs.speed; } if (BT.Board) BT.Board.speed = prefs.speed;
    if (root) { root.classList.toggle('calm', wantsCalm()); root.classList.toggle('lefty', prefs.lefty); }
    watchers.forEach((f) => f(prefs));
  }
  UI.setPref = (key, v) => { prefs[key] = v; U.store.set('settings', prefs); applyPrefs(); };
  UI.applyPrefs = applyPrefs;                                // the sound comes later than the poster (index.html), and has to hear how loud it may be
  UI.onPref = (f) => { watchers.push(f); f(prefs); };

  // ---------------------------------------------------------------- what survives a day
  /* kits         what lies on your bed besides the backpack, in the order it came      owed   earned and still on its way: the end of a day lays one down
     lost         the best thing you had on you when you were last expelled, { id, grade }. It is in the Lost and Found now
     capsule      what you buried, { id, grade } as you buried it. The next day of your own digs it up (UI.meta.start)
     past[id]     { won, lost, last: 'won' | 'lost', left, boss: { won, lost } }      you and them, the kid and what it turns into together, and the boss
                  alone. left: the share of health they had when they last got you
     styles[id]   { days, won, hit }     how you play and how it went          patches[kit]   highest honors survived with it, 0 for a plain win
     unread       who has written in the yearbook since you last looked       crossed   whom it has crossed out before your eyes already
     goal         what the report card dangled in front of you last time
     last         what you brought and how hard you wanted it, for Again. early: it was over in the first period, so tomorrow they go easy on you, once
     book         how much of the current day is already in `past`: { seed, n, wrote }
     lastYear     { hit, chain }: the records of a save from before the school was rebuilt. The numbers were bigger then */
  const FRESH = { v: 3, kits: [], owed: [], lost: null, capsule: null, feats: [], honors: 0, wins: 0, runs: 0, coached: false, seenTrinkets: [], seenPockets: [], seenFoes: [], beatenFoes: [], best: { hit: 0, chain: 0, combo: 0, fights: 0, fastest: 0, candy: 0, summer: 0, hearts: 0 }, daily: {}, history: [], last: { kit: 'backpack', honors: 0, early: false }, past: {}, styles: {}, patches: {}, unread: [], goal: null, book: null, lastYear: null };
  const WRITES = [1, 3, 5];                                                  // the wins after which they pick up a pen
  const own = (run) => !run.daily && !run.dare && !run.practice;             // a day of your own: not one that everybody gets
  const union = (a, b) => [...new Set((a || []).concat(b || []))], FIGHT = /^(class|detention|boss)$/;
  /* every stop of the day. Before there was a map there were only the bosses you had beaten */
  const wayOf = (run) => run.way || (run.beaten || []).map((id) => ({ kind: 'boss', foe: id, end: 'won' })), wins = (run) => wayOf(run).filter((q) => q.foe && q.end === 'won');
  const thing = (q) => (q && BT.Rules.TRINKETS[q.id] ? { id: q.id, grade: U.clamp(q.grade | 0, 0, 3) } : null);

  /* What lands on the bed next, if nobody has done anything special: the loud and simple ones first. Doing what is written on a kit (R.KITS[id].how, and
     earned(run) says whether) puts it at the front of the queue. Every finished day lays one down, however it ended, until there is nothing left to lay down */
  const LINE = ['grandpa', 'twin', 'halloween', 'frog', 'brother', 'cast', 'toolbox', 'cold', 'shoebox', 'note', 'nothing'];
  const allKits = () => { const K = BT.Rules.KITS; return K ? LINE.filter((id) => K[id]).concat(Object.keys(K).filter((id) => id !== 'backpack' && !LINE.includes(id))) : LINE; };
  const earned = (id, run) => { const K = (BT.Rules.KITS || {})[id]; try { return !!(K && K.earned && K.earned(run)); } catch (e) { return false; } };

  /* a save from the very first weeks. What can be known is filled in, nothing is thrown away except the second copy of a day */
  function convert(m) {
    const rows = m.history || [], best = m.best || {}, survived = (r) => !r.left && /^(A\+|S\+?)$/.test(r.grade), patches = {};
    rows.filter(survived).forEach((r) => { if (r.backpack) patches[r.backpack] = Math.max(patches[r.backpack] || 0, r.honors || 0); });
    return Object.assign({}, m, { v: 2, patches, unread: (m.beatenFoes || []).slice(), past: {}, best });
  }
  /* The school was rebuilt over the break: another map, other numbers, hearts. Everything that is still true comes along. Whoever had backpacks open gets as many
     strange things on the bed, whatever a rival had taken lies in the Lost and Found, and the old records hang on the wall as last year's */
  const BAGS = ['hoarder', 'soaked', 'aplus', 'rattler', 'chain4', 'expelled', 'graduate'];      // the seven stars that used to be worth a backpack
  function rebuild(m) {
    if (!m.v) m = convert(m); const b = m.best || {}, feats = m.feats || [], open = Array.isArray(m.bags) ? m.bags.length : BAGS.filter((id) => feats.includes(id)).length, late = (m.owed || []).length, sewn = Object.values(m.patches || {}).filter((n) => n >= 0), r = m.rival, past = Object.assign({}, m.past);
    (m.beatenFoes || []).forEach((id) => { const p = Object.assign({ won: 1, lost: 0, last: 'won', left: 0 }, past[id]); if (!p.boss) p.boss = { won: Math.max(1, p.won), lost: 0 }; past[id] = p; });
    const out = Object.assign({}, m, { v: 3, kits: LINE.slice(0, open), owed: LINE.slice(open, open + late), lost: r && r.trinket ? { id: r.trinket, grade: r.grade || 0 } : null, capsule: null, best: Object.assign({}, FRESH.best), last: { kit: 'backpack', honors: Math.min(m.honors || 0, (m.last || {}).honors || 0) }, past, patches: sewn.length ? { backpack: Math.max(...sewn) } : {}, styles: {}, goal: null, book: null, shown: [],
      history: (m.history || []).map((q) => ({ old: true, grade: q.grade, hit: q.hit, left: q.left, fights: q.pages, at: q.at })), daily: Object.fromEntries(Object.entries(m.daily || {}).map(([d, q]) => [d, { grade: q.grade, old: true }])), lastYear: b.hit ? { hit: b.hit, chain: b.chain || 0 } : null });
    for (const k of ['bags', 'packs', 'rival']) delete out[k]; try { for (const k of ['photos', 'mugs']) localStorage.removeItem('bleedthrough.' + k); } catch (e) { /* nothing is kept here */ } return out;      // they have all been drawn again since
  }
  let pocket = {};                                          // where nothing may be stored it is at least remembered until the tab is closed
  UI.meta = {
    get() {
      let m = U.store.get('meta', pocket); if (!m || typeof m !== 'object') m = {}; if (Object.keys(m).length && !(m.v >= 3)) m = rebuild(m);
      return Object.assign({}, FRESH, m, { best: Object.assign({}, FRESH.best, m.best), last: Object.assign({}, FRESH.last, m.last), lost: thing(m.lost), capsule: thing(m.capsule) });
    },
    /* is it on your bed? */
    has(id, m) { return id === 'backpack' || (m || UI.meta.get()).kits.includes(id); },
    /* every kit there is, the ones you have first */
    line(m) { m = m || UI.meta.get(); const all = allKits(), have = m.kits.filter((id) => all.includes(id)); return ['backpack'].concat(have, m.owed.filter((id) => all.includes(id) && !have.includes(id)), all.filter((id) => !have.includes(id) && !m.owed.includes(id))); },
    set(part) { const m = Object.assign(UI.meta.get(), part); if (!U.store.set('meta', m)) pocket = m; return m; },
    /* what R.newRun takes, from what somebody chose: { seed, kit, honors, daily, practice, dare }. On a day of your own the time capsule is dug up, the Lost and Found
       has what you lost, the very first one is a gentle one (first), and after one that ended in the first period they have heard about you (rough). A day that everybody gets
       knows nothing about you; a dare brings along whatever it was for them. A day that was thrown away before its first stop gives the capsule back */
    start(o = {}) {
      const m = UI.meta.get(), mine = own(o), was = U.store.get('run', null), again = was && was.v === 3 && !was.over && thing(was.capsule) && own(was) && wayOf(was).length < 2 ? thing(was.capsule) : null, kit = o.daily ? UI.kitOf ? UI.kitOf(o.daily) : 'backpack' : (BT.Rules.KITS || { backpack: 1 })[o.kit] ? o.kit : 'backpack', cap = mine ? m.capsule || again : null;
      if (mine) UI.meta.set({ capsule: null, last: { kit, honors: o.honors || 0, early: false } }); else if (again && !m.capsule) UI.meta.set({ capsule: again });
      return Object.assign({ honors: 0, daily: null, practice: false, dare: null }, o, { kit, first: mine ? !m.coached && !m.runs : !!o.first, rough: mine ? !!m.last.early && m.runs > 0 : !!o.rough, capsule: mine ? cap : thing(o.capsule), lost: mine ? m.lost : null });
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
      const m = UI.meta.get(), F = BT.Rules.FEATS, beat = wins(run), known = m.book && m.book.seed === run.seed && m.book.n <= beat.length ? m.book : { seed: run.seed, n: 0, wrote: [] }, wrote = beat.slice(known.n).filter((q) => UI.meta.met(q.foe, true, 0, q.kind === 'boss')).map((q) => q.foe), n = UI.meta.get();
      const life = Object.keys(F).filter((id) => F[id].life && !n.feats.includes(id) && F[id].life(n)), fresh = (run.feats || []).filter((id) => !n.feats.includes(id)).concat(life), due = allKits().filter((id) => !n.kits.includes(id) && !n.owed.includes(id) && earned(id, run));
      UI.meta.set({ seenTrinkets: union(n.seenTrinkets, run.trinkets.concat(offered.filter((id) => BT.Rules.TRINKETS[id]))), seenPockets: union(n.seenPockets, run.pockets), seenFoes: union(n.seenFoes, wayOf(run).map((q) => q.foe).filter(Boolean)), feats: union(n.feats, fresh), owed: n.owed.concat(due), capsule: own(run) && thing(run.buried) || n.capsule, book: { seed: run.seed, n: beat.length, wrote: known.wrote.concat(wrote) } });
      return fresh;
    },
    /* call when the day is over, with R.summary(run), today's date as yyyy-mm-dd and what R.hindsight found. A day that ends a second time, after
       Summer School (run.filed is set by then), is the same day: its line in the history is changed, not repeated. Everything the report card shows
       that is not in the summary comes back, for run.filing:
         fresh    stars never seen before          records  which bests were beaten: hit chain combo fights candy hearts fastest summer
         kits     what lies on your bed now: one thing, or none (a day that is walked out of brings nothing, and one day all of it is there)
         more     how many are still on their way (earned by what is written on them)
         honors   the level that has just been opened, or 0         patch  sewn on today: {kit, level} or null
         wrote    who wrote in the yearbook today  near     the next thing worth having (UI.nearest)          pen    as given
         day      { foe: {id, name, boss, hp, max, top} or null, where: the kind of stop it ended on, practice, dare, capsule: what was dug up that morning, first, rough }         */
    finish(run, sum, date, pen) {
      const same = !!run.filed, fresh = UI.meta.see(run), D = run.duel, lost = run.over === 'over' || run.over === 'summer', d = run.death || {}, st = run.stats;
      /* somebody got you, or you were in the middle of them when you left. Not whoever you had beaten before something in the hallway did it */
      const foe = D && D.foe && (run.over === 'victory' || !D.over || (lost && D.over !== 'win' && (!d.kind || FIGHT.test(d.kind)))) ? { id: D.foe.subject, name: D.foe.name, boss: !!D.foe.boss, hp: D.over === 'win' ? 0 : D.foe.hp, max: D.foe.hpMax, top: D.topTap || D.topHit || 0 } : null;
      if (lost && foe) UI.meta.met(foe.id, false, foe.hp / foe.max, foe.boss);
      const m = UI.meta.get(), b = Object.assign({}, m.best), records = [], fights = wins(run).length, summer = sum.summer ? wins(run).filter((q) => q.period > 5).length : 0, up = (k, v) => { if (v > (b[k] || 0)) { b[k] = v; records.push(k); } };
      up('hit', st.bestHit); up('chain', st.longestChain); up('combo', st.maxCombo); up('fights', fights); up('candy', st.candyMax); up('summer', summer); if (sum.won && !sum.summer) { up('hearts', run.hearts || 0); if (!b.fastest || st.turns < b.fastest) { b.fastest = st.turns; records.push('fastest'); } }
      const signs = UI.signs ? UI.signs(wayOf(run)) : '', left = foe && foe.max ? foe.hp / foe.max : 0, line = { grade: sum.grade, signs, hit: st.bestHit, won: !!sum.won, foe: (lost || !run.over) && foe ? foe.id : null, boss: !!(foe && foe.boss), hp: left, period: d.period || run.period, chain: st.longestChain, seed: run.seed };
      const daily = Object.assign({}, m.daily), hers = daily[run.daily]; if (run.daily && !run.practice && (!hers || hers.old || (same && hers.seed === run.seed))) daily[run.daily] = line;
      const style = sum.style || null, styles = Object.assign({}, m.styles); if (style && run.over) { const q = Object.assign({ days: 0, won: 0, hit: 0 }, styles[style]); if (!same) { q.days++; if (sum.won) q.won++; } q.hit = Math.max(q.hit, st.bestHit); styles[style] = q; }
      const row = Object.assign({}, line, { left: !run.over && !sum.won, at: date, kit: run.kit, honors: run.honors, style, fights }, run.daily ? { daily: run.daily, practice: !!run.practice } : null), old = m.history[0], over = same && old && old.seed === run.seed;
      /* one a day, earned or not, and it is what Again takes */
      const owed = m.owed.slice(), next = () => owed.shift() || allKits().find((id) => !m.kits.includes(id)), kits = run.over && !same ? [next()].filter(Boolean) : [], had = m.patches[run.kit], patch = sum.won && run.kit && !(had >= run.honors) ? { kit: run.kit, level: run.honors } : null;
      const honors = sum.won ? Math.max(m.honors, Math.min(8, run.honors + 1)) : m.honors, rank = { common: 0, uncommon: 1, rare: 2, mythical: 3 }, best = lost && own(run) ? run.trinkets.filter((id) => BT.Rules.TRINKETS[id]).map((id, i) => ({ id, grade: (run.grades || {})[id] || 0, w: ((run.grades || {})[id] || 0) * 100 + (rank[BT.Rules.TRINKETS[id].rarity] || 0) * 10 - i / 10 })).sort((a, c) => c.w - a.w)[0] : null;
      UI.meta.set({ best: b, runs: m.runs + (same ? 0 : 1), wins: m.wins + (sum.won && !same ? 1 : 0), honors, daily, styles, history: [row].concat(over ? m.history.slice(1) : m.history).slice(0, 12), patches: patch ? Object.assign({}, m.patches, { [patch.kit]: patch.level }) : m.patches,
        kits: union(m.kits, kits), owed, lost: best ? { id: best.id, grade: best.grade } : m.lost, last: Object.assign({}, m.last, kits.length ? { kit: kits[0] } : null, own(run) && !same ? { early: run.over === 'over' && (d.period || run.period) === 1 } : null) });
      const near = UI.nearest ? UI.nearest(run, m.goal) : null; if (near) UI.meta.set({ goal: near.key });
      return { fresh, records, kits, more: owed.length, honors: honors > m.honors ? honors : 0, patch, wrote: (m.book || { wrote: [] }).wrote, near, pen: pen || (lost && UI.plainPen ? UI.plainPen(run, sum) : null), day: { foe, where: d.kind || (foe ? (foe.boss ? 'boss' : 'class') : null), practice: !!run.practice, dare: run.dare || null, capsule: thing(run.capsule), first: !!run.first, rough: !!run.rough } };
    },
  };

  /* once and at once, before anybody plays on */
  { const m = U.store.get('meta', null); if (m && typeof m === 'object' && Object.keys(m).length && !(m.v >= 3)) U.store.set('meta', UI.meta.get()); }

  // ---------------------------------------------------------------- mounting, and buttons over the canvas for people without a finger on it
  let keys, stamped = '';
  function syncKeys() {
    if (!BT.Hud || !BT.Stage || !BT.Stage.view || stack.length || document.hidden) return;
    const z = BT.Hud.state.name ? BT.Hud.zones() : [], id = z.map((q) => q.key + q.label).join('|');
    if (id === stamped) return; stamped = id;
    const had = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.key;
    keys.replaceChildren(...z.map((q) => h('button', { 'data-key': q.key, 'aria-label': q.label, onclick: () => { if (UI.onAction) UI.onAction(q.gadget !== undefined ? { kind: 'trinket', id: q.id } : q.id !== undefined ? { kind: q.kind, id: q.id } : { kind: q.kind }); }, onfocus: () => { if (root.classList.contains('keys')) BT.Hud.focus = q.key; }, onblur: () => { BT.Hud.focus = null; } })));
    if (had) { const b = [...keys.children].find((q) => q.dataset.key === had); if (b) b.focus(); }
  }
  UI.mount = (parent) => {
    if (root) return root;
    root = h('div#ui'); live = h('div.vh', { 'aria-live': 'polite' }); toasts = h('div.toasts'); lows = h('div.toasts.low'); keys = h('div.hudkeys', { role: 'toolbar', 'aria-label': 'Your desk' });
    root.append(keys, live, toasts, lows); (parent && parent.nodeType ? parent : document.body).append(root);
    root.style.setProperty('--hatch', `url(${K.hatchTile()})`);
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', () => { root.classList.remove('keys'); if (BT.Hud) BT.Hud.focus = null; }, true); setInterval(syncKeys, 400); applyPrefs();
    return root;
  };

  Object.assign(UI, { prefs, ask, h, el: { button, head, tabs, tiles, cross, portrait, gradeStamp, slot, slots, leaf, star }, fx: { sfx, calm, sleep }, words: { diff, plain, kindWord, esc } });
  Object.defineProperty(UI, 'open', { get: () => stack.length > 0 });
})(window.BT = window.BT || {});
