/* BLEEDTHROUGH: Eddie's counter. He stands over it with his coat open (src/cine/stall.js), and your pencil case lies on it.

     UI.stall(run, {on, tape}) -> resolves when everything is said and you want to go. The door and the flush belong to Cine.stall.enter and leave
         on({kind, id, events}) after every change: buy swap sell upgrade shake stick tape leave        tape: the taps of the last fight, for UI.proof
     UI.proof(tape, run, id)   -> {was, now, tag} | null: your best hit of the last fight, and what it would have been with this

   One screen. Nothing moves while you only look, and nothing costs anything until a button has said how much:
     the coat     seven things on seven hooks and the slip that shakes it: buttons laid over the drawing
     the scrap    whatever you touched last. The kind of paper says what kind of thing it is
     the receipt  what changes hands if you say yes, added up, and the button that says yes
     the case     what you carry. A yellow ring: goes with what you are looking at. A price: one of these has to go for it. A cross: this one
     the edge     candy, hearts, pockets, tape, and the way out
   R.stall, R.spots and R.fits know everything, this file only shows it. Closed in the middle of it, it opens again from the run alone. */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, { h, ask } = UI, { button } = UI.el, { sfx, calm, sleep } = UI.fx, { diff, plain } = UI.words, { clamp, lerp, smooth, outBack, outCubic, inCubic, brush, canvas, rnd } = BT.Ink;
  const R = BT.Rules, G = R.GRADES, W = () => R.WORDS || {}, put = (s, v) => (W().put ? W().put(s, v) : String(s).replace(/\{(\w+)[^}]*\}/g, (a, k) => (v && v[k] !== undefined ? v[k] : a))), curly = (s) => (W().curly ? W().curly(s) : s);
  const paper = () => BT.Paper, buzz = (n) => { if (navigator.vibrate && !calm()) navigator.vibrate(n); }, once = (list, i = 0) => (Array.isArray(list) ? list[i % list.length] : list || '');

  const quiet = (run) => Object.assign({}, run, { duel: null }), said = (run, id, grade) => curly(R.text(quiet(run), id, grade === undefined ? undefined : { grade }));
  const letter = (g) => (typeof g === 'number' ? G[g] : g), thing = (kind, id) => (kind === 'tape' ? Object.assign({ name: 'Tape', text: '' }, W().tape) : (R.thing ? R.thing(id, kind) : { trinket: R.TRINKETS, sticker: R.STICKERS, sheet: R.MOVES, contraband: R.CONTRABAND }[kind][id])) || { name: id, text: '' };
  const pic = (kind, id, size) => BT.Cine.stall.picture(kind, id, size), sweet = (z) => K.candy(z);
  /* what he wrote on it himself. Reads as plain text */
  function penned(str, o = {}) {
    const P = paper(), size = o.size || 22, D = K.dpr(), who = o.who || 'Eddie', w = P ? Math.min(o.max || 300, P.handWidth(str, size, { who })) : K.measure(str) * size, el = h(`${o.tag || 'span'}.word`), cv = canvas((w + 12) * D, size * 1.5 * D), g = cv.getContext('2d'); g.scale(D, D);
    if (P) P.hand(g, str, 5, size * 1.08, size, o.color || C.ink, { who, max: o.max, fat: o.fat }); else { g.font = `${size}px Hand`; g.fillStyle = o.color || C.ink; g.fillText(str, 5, size * 1.08, o.max); }
    Object.assign(cv.style, { width: w + 12 + 'px', height: size * 1.5 + 'px', margin: `${-size * 0.14}px 0 ${-size * 0.2}px -5px` }); cv.setAttribute('aria-hidden', 'true'); el.append(h('span.vh', str), cv); return el;
  }
  const stamp = (g, size = 18, color) => K.stamp(letter(g), { size, color, label: 'Grade ' + letter(g) });
  const arrow = (way, size, color) => { const D = K.dpr(), c = canvas(size * D, size * D), g = c.getContext('2d'); g.scale(size / 32 * D, size / 32 * D); g.translate(16, 16); if (way === 'up') g.rotate(Math.PI); brush('1,-14,4 -1,-3,6 1,9,5', { seed: 411, rough: 0.8, step: 2 }).fill(g, color); brush('-11,1,3 -5,7,5 1,14,5! 6,7,5 12,0,2.4', { seed: 412, rough: 0.8, step: 2 }).fill(g, color); c.className = 'sign'; c.style.width = c.style.height = size + 'px'; c.setAttribute('aria-hidden', 'true'); return c; };
  const PEN = { common: C.ink, uncommon: C.deep, rare: '#c8201a', mythical: C.blue };
  /* the eight ways to look at a page, as he sees them: only signs, until there is room for a name */
  const signs = (styles, names) => (styles || []).map((s) => { const q = (R.STYLES || {})[s] || { name: s }, has = BT.Icons.has('style_' + s); return h('span.sty', { 'data-style': s }, has ? BT.Icons.img('style_' + s, 21, { palette: 'color' }) : null, names ? h('span', q.name) : h('span.vh', q.name)); });

  // ================================================================ his voice
  /* old keys stand in for new ones until those are written */
  const LIKE = { sheet: 'buy', sticker: 'buy', contraband: 'buy', tape: 'buy', swap: 'buy', melt: 'buy', raise: 'regrade', shake: 'reroll', shakeAgain: 'reroll', again: 'greet', last: 'greet', full: 'greet', poor: 'greet', short: 'broke' }, HIS = {};
  function voice(run) {
    const mem = run.said || HIS; let at = 0;
    return {
      get at() { return at; }, set at(v) { at = v; },
      line(k, v) { const E = R.EDDIE || {}, list = E[k] || E[LIKE[k]]; if (!list) return ''; const s = Array.isArray(list) ? (R.fresh ? R.fresh(mem, 'eddie' + k, list, Math.random) : list[0]) : list; return put(s, v); },
      say(k, v) { const s = typeof k === 'string' ? this.line(k, v) : k[0]; if (s) { at = performance.now(); BT.Cine.stall.say(s); } return s; },
      /* once in a visit, once in a day */
      first: (key) => (mem['eddie:' + key] ? false : (mem['eddie:' + key] = 1)), knows: (key) => !!mem['eddie:' + key],
    };
  }

  // ================================================================ the counter
  UI.stall = (run, o = {}) => {
    const V = voice(run), S = BT.Cine.stall, on = (kind, id, events) => { if (o.on) o.on({ kind, id, events: events || [] }); }; let deals = 0;
    return ask({ label: "Eddie's stall", cls: 'stall', hatch: false }, (p, done, layer) => {
      let v = R.stall.view(run), look = null, deal = null, out = null, taping = null, just = null, gone = false, idle = 0, shown = run.candy; const seen = {}, coming = new Set();
      /* look: what the scrap is about, {ware: slot} {mine: id} {pocket: i} {shake: 1}. deal: the hook whose price is on the receipt. out: what leaves for it, an id or a pocket. taping: {a, b}. just: {id, from, back}, what he has raised a moment ago: its paper goes on showing the letter it had and the one it has */
      const hang = h('div.hang', { role: 'group', 'aria-label': 'In his coat' }), words = h('div.tell'), lap = h('div.lap', { role: 'group', 'aria-label': 'What you carry' }), edge = h('div.edge'), air = h('div.air', { 'aria-hidden': 'true' }), cv = h('canvas.lapart', { 'aria-hidden': 'true' });
      const wareAt = (i) => v.wares[i], needs = (w) => w && !w.sold && w.room === 'full' && (w.kind === 'trinket' || w.kind === 'contraband'), spots = () => R.spots(run), pairOf = (id) => (R.pairOf ? R.pairOf(run, id) : (run.taped || []).find((q) => q.includes(id)) || null), sellOf = (id) => (v.sells.find((q) => q.ids.includes(id)) || {}).price, mineAt = (id) => spots().findIndex((q) => q && q.ids && q.ids.includes(id));
      /* what the receipt says: {price, back, pay, short, ready} */
      const sum = () => { const w = deal === null ? null : wareAt(deal); if (!w) return null; const back = w.kind === 'trinket' && needs(w) && out !== null ? sellOf(out) || 0 : 0, pay = w.price - back; return { w, price: w.price, back, pay, short: Math.max(0, pay - run.candy), ready: !w.sold && w.room !== 'best' && !(w.room === 'full' && w.kind === 'sticker') && (!needs(w) || out !== null) && pay <= run.candy }; };

      // ---- the coat
      const hooks = Array.from({ length: 8 }, (_, i) => h('button.hk', { 'data-id': i < 7 ? 'ware' + i : 'shake', onclick: () => (i < 7 ? tapWare(i) : tapShake()) })); hang.append(...hooks);
      /* or pull at him */
      { let y0 = null, x0 = 0; layer.addEventListener('pointerdown', (e) => { idle = 0; y0 = [layer, hang, p, words, edge].includes(e.target) ? e.clientY : null; x0 = e.clientX; }); layer.addEventListener('pointerup', (e) => { if (y0 === null) return; y0 = null; if (gone) return; const far = Math.abs(e.clientX - x0); if (far < 30 && (look || deal !== null || taping)) { taping = null; drop(); return; } S.act('tug'); sfx('flap', { vol: 0.5 }); if (performance.now() - V.at > 3800) V.say('browse'); }); }
      function place() { const q = S.spots(); hooks.forEach((b, i) => { const s = q[i]; Object.assign(b.style, { left: s.x + 'px', top: s.y + 'px', width: s.w + 'px', height: s.h + 'px' }); }); p.style.height = BT.Stage.view.H - S.sheetTop + 'px'; layer.style.setProperty('--top', S.sheetTop + 'px'); }
      function tapWare(i) {
        const w = wareAt(i); if (gone || !w) return; if (taping) stopTaping(true); idle = 0; if (deal === i && look && look.ware === i) { drop(); return; }
        if (deal !== i) out = null; deal = i; look = { ware: i }; sfx('paper_land', { pitch: 5, vol: 0.7 }); buzz(5); draw(); const key = { sheet: 'lookSheet', sticker: 'lookSticker', contraband: 'lookContraband', tape: 'lookTape' }[w.kind], fit = w.kind === 'trinket' && !w.sold && R.fits ? R.fits(run, w.id, w.kind) : null;
        if (key && !w.sold && !seen[key] && (R.EDDIE || {})[key]) { seen[key] = 1; V.say(key); } else if (fit && fit.with.length > 1 && !seen['f' + w.id]) { seen['f' + w.id] = 1; S.act('nod'); if (!seen.fits && (R.EDDIE || {}).fits) { seen.fits = 1; V.say('fits'); } }
        UI.live(`${thing(w.kind, w.id).name}. ${w.sold ? 'Sold.' : w.price + ' candy.'} ${words.querySelector('.tx') ? words.querySelector('.tx').textContent : ''}${needs(w) ? ' Your case is full. Choose what goes.' : ''}`);
      }
      function tapShake() { if (gone) return; if (taping) stopTaping(true); if (look && look.shake) { drop(); return; } deal = null; out = null; look = { shake: 1 }; S.act('tug'); sfx('flap'); draw(); if (!seen.shake && (R.EDDIE || {}).lookShake) { seen.shake = 1; V.say('lookShake'); } }
      const drop = () => { look = deal = out = just = null; sfx('slide'); draw(); };

      // ---- what is yours
      function tapMine(id) {
        if (gone) return; idle = 0; if (taping) { tapeTap(id); return; } sfx('paper_land', { pitch: 3, vol: 0.7 }); buzz(5);
        const w = deal === null ? null : wareAt(deal), pair = pairOf(id), same = !!look && look.mine !== undefined && (pair || [id]).includes(look.mine), next = pair && same ? pair.find((x) => x !== look.mine) : id;      // a taped pair: the other half with every tap
        if (w && w.kind === 'trinket' && needs(w)) {
          if (sellOf(id) === undefined) { S.act('no'); sfx('deny'); V.say('box'); return; }
          if (same && !pair) { out = null; look = { ware: deal }; } else { out = id; look = { mine: next }; }
        } else if (same && !pair) { drop(); return; } else { deal = out = null; look = { mine: next }; }
        draw(); if (!seen.yours && !w && (R.EDDIE || {}).lookYours) { seen.yours = 1; V.say('lookYours'); } if (look.mine) UI.live(`${R.TRINKETS[look.mine].name}, grade ${letter(R.grade(run, look.mine))}. ${words.querySelector('.tx') ? words.querySelector('.tx').textContent : ''}`);
      }
      function tapPocket(i) { if (gone || !run.pockets[i]) return; if (taping) stopTaping(true); const w = deal === null ? null : wareAt(deal); sfx('card_hover'); if (w && w.kind === 'contraband' && needs(w)) { out = i; look = { pocket: i }; } else { if (look && look.pocket === i) { drop(); return; } deal = out = null; look = { pocket: i }; } draw(); }

      // ---- the scrap, and what is written on it. Longer than there is room for: first the joke goes, then the names of the signs, then the plain sentence (it comes when the paper is touched), then a point of its size, then your best hit, then the kind
      const SHED = ['s1', 's7', 's2', 's6', 's3', 's4', 's5'], plainly = (kind, id) => { const s = W().plainOf ? W().plainOf(id, kind) : ''; return s ? h('p.pl', { 'data-of': kind + ':' + id }, curly(s)) : null; };
      function lay(kind, nodes, bill, opt = {}) {
        const scrap = h('div.scrap.k-' + kind + (opt.cls ? '.' + opt.cls : ''), h('div.in', nodes)), P = paper(); words.replaceChildren(...[scrap, bill].filter(Boolean));
        const how = Object.assign({ seed: opt.seed || kind }, opt.skin); if (kind === 'index') Object.defineProperty(how, 'line', { enumerable: true, get() { const n = scrap.querySelector('.nmr, h2'); return n ? n.offsetTop + n.offsetHeight + 4 : 34; } });      // the red rule runs under the name, not through it
        if (P) P.skin(scrap, kind, how); else K.paper(scrap, { seed: opt.seed || kind });
        const inn = scrap.querySelector('.in'), kd = scrap.querySelector('.kd'); if (kd) [...kd.querySelectorAll('.sty')].reverse().forEach((q) => { if (kd.scrollWidth > kd.clientWidth + 1) q.classList.add('bare'); }); K.gloss(scrap.querySelector('.tx')); for (const c of SHED) { if (inn.scrollHeight <= inn.clientHeight + 1) break; scrap.classList.add(c); } if (opt.brief && inn.scrollHeight > inn.clientHeight + 1) { const tx = scrap.querySelector('.tx'); tx.innerHTML = opt.brief; Object.assign(tx.style, { lineHeight: 1.02, marginTop: 0 }); inn.style.padding = '5px 15px 3px'; scrap.querySelectorAll('.acts .btn').forEach((b) => Object.assign(b.style, { height: '45px', minHeight: '45px' })); }
        /* no room for the plain sentence: a question mark behind the rule, and it is held up over the paper */
        const pl = scrap.querySelector('.pl'); if (pl && scrap.classList.contains('s6')) { const tx = scrap.querySelector('.tx'), kind2 = scrap.querySelector('.kd'), high = tx.offsetHeight, why = h('span.why', '?'); tx.append(' ', why); if (tx.offsetHeight > high + 2) { why.remove(); if (kind2 && !scrap.classList.contains('s5')) { kind2.append(why); kind2.dataset.plain = pl.dataset.of; } } tx.dataset.plain = pl.dataset.of; tx.setAttribute('role', 'button'); } return scrap;
      }
      const Z = (n) => Math.round(n * (BT.Stage.view.H >= 740 ? 1.2 : 1));                  // a tall phone gets bigger letters
      const PAPER = { trinket: 'corner', sheet: 'squared', sticker: 'backing', contraband: 'slip', tape: 'index' };
      const kindLine = (kind, id, t) => { const st = R.stylesOf ? R.stylesOf(id, kind) : t.styles || [], word = kind === 'trinket' ? t.rarity + (t.kind === 'gadget' ? ' gadget' : '') : { sheet: 'cheat sheet', sticker: 'sticker', contraband: 'works once', tape: 'one use' }[kind]; return h('p.kd', h('span', word), signs(st, true)); };
      function wareWords(w) {
        const t = thing(w.kind, w.id), P = paper(), wide = p.clientWidth - 32 - billW(), name = (o) => penned(t.name, Object.assign({ size: Z(23), max: wide - 34, tag: 'h2', fat: 0.05 }, o)), have = w.kind === 'trinket' && R.copies ? R.copies(run, w.id) : 0; let body = [];
        if (w.kind === 'trinket') { const g = have ? R.grade(run, w.id) : 0; body = [h('div.nmr', name({ color: PEN[t.rarity] }), have ? h('span.up', stamp(g, 16, C.ink), g < 3 ? [K.sign('next', 13, C.ink), stamp(g + 1, 19)] : null) : null), kindLine('trinket', w.id, t), h('p.tx', { html: have && g < 3 ? diff(said(run, w.id, g), said(run, w.id, g + 1)) : plain(said(run, w.id, g)) }), plainly('trinket', w.id), proved(w.id), h('p.fl', curly(t.flavor || ''))]; }
        else if (w.kind === 'sheet') body = [h('div.nmr', name({ color: C.blue, who: t.hand || 'Cal', max: wide - 88 }), h('span.up.lv', String(w.from), K.sign('next', 13, C.ink), h('b', String(w.to)))), kindLine('sheet', w.id, t), h('p.tx', curly(t.text), ' ', w.now ? h('span', { html: diffWords(w.was, w.now) + ' each time.' }) : null), plainly('move', w.id), h('p.fl', curly(t.sheet ? '\u201c' + t.sheet + '\u201d' : t.flavor || ''))];
        else if (w.kind === 'sticker') body = [name({ color: C.ink }), kindLine('sticker', w.id, t), h('p.tx', { html: plain(curly(t.text)) }), plainly('sticker', w.id), h('p.fl', curly(t.flavor || ''))];
        else if (w.kind === 'contraband') body = [kindLine('contraband', w.id, t), h('p.tx', { html: plain(curly(t.text)) }), plainly('contraband', w.id), h('p.fl', curly(t.flavor || ''))];
        else body = [name({ color: '#c8201a' }), h('p.kd', h('span', 'one use')), h('p.tx', curly(t.text)), h('p.fl', curly(t.flavor || ''))];
        return lay(PAPER[w.kind], body, bill(), { seed: w.kind + w.id, skin: { slip: { title: t.name.toUpperCase() }, corner: { from: w.slot % 3, holes: false, curl: false }, backing: { title: 'DO NOT LICK' }, index: { fill: P && P.C.kraft } }[PAPER[w.kind]] });
      }
      /* the last fight again, with this in it */
      const proved = (id) => { const q = o.tape && UI.proof(o.tape, run, id), f = BT.util.fmt; return q ? h('p.pf', h('span', q.tag.replace('last fight, ', '')), h('del', f(q.was)), h('ins', f(q.now))) : null; };
      /* '+10 ink, +2 press' against '+20 ink, +4 press' */
      const diffWords = (a, b) => (a && !/^\+0/.test(a) ? diff(a, b) : plain(b));
      function mineWords(id) {
        const t = R.TRINKETS[id], g = R.grade(run, id), u = v.upgrade, up = u.list.find((q) => q.id === id), pay = sellOf(id), pair = pairOf(id), going = out !== null && deal !== null, flat = up && up.same, now = !going && just && just.id === id ? just : null, away = now && !now.back;
        const from = now ? now.from : g, to = now ? now.to : up && !going && !u.used ? g + 1 : null, step = (R.TUNING.upgrade || [])[Math.min(run.upgrades + 1, (R.TUNING.upgrade || []).length - 1)] - (R.TUNING.upgrade || [])[Math.min(run.upgrades, (R.TUNING.upgrade || []).length - 1)];
        const sellB = button('Sell', () => sellIt(id), { kind: 'dark', seed: 'sell', cls: 'half', disabled: pay === undefined }), raiseB = button('Raise', () => raiseIt(id), { kind: 'hot', seed: 'raise', cls: 'half', disabled: !up || flat || !u.can }), row = away || going ? null : h('div.acts', h('div.act', sellB, h('p.lv', pay === undefined ? 'nobody may' : pair ? 'both of them' : leaves(-pay))), h('div.act', raiseB, h('p.lv', !up ? 'it is perfect' : u.used ? 'one a visit' : flat ? 'changes nothing' : run.candy < u.price ? short(u.price - run.candy) : leaves(u.price))));
        sellB.dataset.id = 'sell'; raiseB.dataset.id = 'upgrade'; if (pay !== undefined) sellB.querySelector('.t').append(h('span.price', '+' + pay, sweet(Z(21)))); if (up && !u.used) raiseB.querySelector('.t').append(h('span.price', String(u.price), sweet(Z(21))));
        const room = going ? p.clientWidth - 32 - billW() - 92 : p.clientWidth - 62 - (to !== null ? 100 : 44) - (8 + 27 * (R.stylesOf ? R.stylesOf(id, 'trinket') : t.styles || []).length), scrap = lay('index', [h('div.nmr', penned(t.name, { size: Z(23), max: room, tag: 'h2', color: PEN[t.rarity], fat: 0.05 }), going ? null : h('span.mk', signs(R.stylesOf ? R.stylesOf(id, 'trinket') : t.styles)), h('span.up', stamp(from, to !== null ? 17 : 20, to !== null ? C.ink : C.red), to !== null ? [K.sign('next', 14, C.ink), stamp(to, 21)] : null)), going ? kindLine('trinket', id, t) : pair ? h('p.kd', h('span', 'taped to ' + R.TRINKETS[pair.find((x) => x !== id)].name)) : null,
          h('p.tx', { html: to !== null && !flat ? diff(said(run, id, from), said(run, id, to)) : plain(said(run, id)) }), plainly('trinket', id), to !== null && !now && !flat ? proved(id) : null, to !== null && !now && !flat && step > 0 ? h('p.fl', `One a visit. The next one is ${u.price + step}.`) : null, row], going ? bill() : null, { seed: 'mine' + id, cls: going ? null : 'wide', brief: to !== null ? plain(said(run, id, to)) : null });        // no room for both: how it will be
        if (away) { const q = K.stamp('Paid', { box: true, size: Z(23), color: '#c8201a' }); q.classList.add('slam'); q.style.top = '76%'; scrap.append(q); } return scrap;
      }
      function pocketWords(i) { const id = run.pockets[i], t = thing('contraband', id); return lay('slip', [kindLine('contraband', id, t), h('p.tx', { html: plain(curly(t.text)) }), plainly('contraband', id), h('p.fl', curly(t.flavor || ''))], deal === null ? null : bill(), { seed: 'pocket' + id, cls: deal === null ? 'wide' : null, skin: { title: t.name.toUpperCase() } }); }
      function shakeWords() { const s = W().shop || {}; return lay('sticky', [penned(s.shake || 'Shake the coat', { size: Z(23), max: 200, tag: 'h2', fat: 0.05 }), h('p.tx', curly(s.shakeText || 'Other things. These are gone.')), h('p.fl', curly(s.shakeFlavor || ''))], bill(), { seed: 'shake' }); }
      /* nothing touched yet: his sign. It is the whole manual */
      function sign() {
        const u = v.upgrade, line = (way, txt, more, cls) => h('p.sg' + (cls ? '.' + cls : ''), arrow(way, Z(30), C.red), penned(txt, { size: Z(21), max: p.clientWidth - 150, fat: 0.045 }), more || null), left = u.list.length && !u.used;
        return lay('sticky', [line('up', 'I sell'), line('down', 'I buy. half price'), line('down', 'one grade up', h('span.price', String(u.price), sweet(Z(22))), left ? '' : 'off')], null, { seed: 'sign', cls: 'wide', skin: { curl: [3, 19] } });       // the corner that has no price on it
      }

      // ---- the receipt
      const billW = () => (p.clientWidth < 372 ? 108 : 122);
      function bill() {
        const s = sum(), sh = look && look.shake, P = paper(), box = h('div.rc'), ln = (k, id, n, cls) => h('p.ln' + (cls ? '.' + cls : ''), id === null ? h('span.q', '?') : pic(k, id, Z(25)), h('b', n)); let btn;
        if (sh) { const q = v.shake; box.append(h('p.sumup', h('b', String(q.price)), sweet(Z(24))), h('p.lv', q.can ? leaves(q.price) : short(q.price - run.candy))); btn = button('Shake', shakeIt, { seed: 'shake', disabled: !q.can, cls: 'half' }); btn.dataset.id = 'ok'; }
        else {
          const w = s.w, need = needs(w), many = need && w.kind === 'trinket';
          if (many) box.append(ln(w.kind, w.id, String(w.price)), out === null ? ln('trinket', null, '\u2212', 'ask') : ln(pairOf(out) ? 'pair' : 'trinket', pairOf(out) ? pairOf(out).join('+') : out, '\u2212' + s.back, 'ask'));
          if (w.sold) box.append(h('p.lv', 'gone')); else if (w.room === 'best') box.append(h('p.lv', 'yours is perfect')); else box.append(h('p.sumup' + (many ? '.under' : ''), h('b', many && out === null ? '?' : s.pay < 0 ? '+' + -s.pay : String(s.pay)), sweet(Z(many ? 19 : 25))), h('p.lv', s.short ? short(s.short) : many && out === null ? '' : leaves(s.pay)));
          const ask = many && out === null ? 'What goes?' : w.kind === 'contraband' && need && out === null ? 'Which one?' : null; btn = button(w.sold ? 'Sold' : ask || (need ? 'Swap' : w.room === 'better' && w.kind === 'trinket' ? 'Melt it' : 'Buy'), () => dealIt(), { seed: 'buy', disabled: !s.ready, cls: 'half' }); btn.dataset.id = 'ok'; if (ask) btn.classList.add('ask'); if (ask) btn.append(h('span.s', arrow('down', 19, C.accent)));
        }
        const el = h('div.bill', { style: `width:${billW()}px` }, box, btn); if (P) P.skin(box, 'receipt', { seed: 'r' + (deal === null ? 'x' : deal), code: false }); else K.paper(box, { seed: 'receipt' });
        return el;
      }
      const leaves = (n) => put((W().shop || {}).leaves || 'leaves you {n}', { n: run.candy - n }), short = (n) => `${n} short`;

      // ---- your case. The same one that lies on your desk (src/ui/desk.js draws it), until that is there a plainer one
      const g = cv.getContext('2d'); let L = null, T = null, strip = null, raf = 0, last = 0, wants = true, crossed = 0;
      const slotBtns = [];
      function layLap() {
        const D = K.dpr(), wd = lap.clientWidth, hh = lap.clientHeight; if (!wd || (L && L.w === wd && L.h === hh && L.D === D)) return; L = { w: wd, h: hh, D, M: 16 }; cv.width = (wd + 32) * D; cv.height = (hh + 32) * D; Object.assign(cv.style, { width: wd + 32 + 'px', height: hh + 32 + 'px', left: '-16px', top: '-16px' });
        if (strip && strip.free) strip.free(); T = { D, t: 0, rate: 1, dirty: true, wake() { wants = true; } }; const geo = { x: 16, y: 16, w: wd, h: hh, px: -400, py: -400, bw: 40, bh: 50 }; strip = UI.desk && UI.desk.strip ? UI.desk.strip(T, run, geo) : plainCase(T, run, geo); strip.size = () => Math.min(hh * 0.76, strip.at(0).d * 1.08); strip.sync('case'); hold();
      }
      /* what is still in the air has not landed in its slot */
      function hold() { strip.slots.forEach((q) => { q.away = q.spot && q.spot.ids && q.spot.ids.some((id) => coming.has(id)) ? 1 : 0; }); wants = true; }
      function drawSlots() {
        const list = spots(), w = deal === null ? null : wareAt(deal), room = w && w.kind === 'trinket' && needs(w), hot = w && !w.sold && R.fits ? R.fits(run, w.id, w.kind).with.concat(w.kind === 'trinket' ? w.id : []) : [];
        while (slotBtns.length > list.length) slotBtns.pop().remove(); while (slotBtns.length < list.length) { const i = slotBtns.length, b = h('button.spot', { onclick: () => { const q = spots()[i]; if (q && q.ids) tapMine(q.ids[0]); else { sfx('tap'); if (q && q.gum) { S.act('no'); V.say('gum'); } else if (look || deal !== null) drop(); } } }); slotBtns.push(b); lap.append(b); }
        if (strip) { const was = strip.slots, key = (q) => q && q.spot && JSON.stringify(q.spot.ids || 0); strip.sync('case'); strip.slots.forEach((q) => { const o2 = was.find((z) => key(z) && key(z) === key(q)); if (o2) for (const k of ['over', 'price', 'fit', 'x', 'jump', 'press', 'hop', 'pay']) q[k] = o2[k]; }); hold(); }
        list.forEach((q, i) => {
          const b = slotBtns[i], ids = q && q.ids, pay = ids ? sellOf(ids[0]) : undefined, on = !!ids && ((look && ids.includes(look.mine)) || (taping && (ids.includes(taping.a) || ids.includes(taping.b)))), leaves2 = !!ids && room && out !== null && ids.includes(out), fits = !!ids && ids.some((id) => hot.includes(id)), s = strip && strip.slots[i];
          b.dataset.id = ids ? (room ? 'out:' : '') + ids[0] : q && q.gum ? 'gum' : 'empty' + i; b.classList.toggle('empty', !ids); b.setAttribute('aria-pressed', on || leaves2); b.setAttribute('aria-label', ids ? ids.map((id) => `${R.TRINKETS[id].name}, grade ${letter(R.grade(run, id))}`).join(' taped to ') + (room ? pay === undefined ? ', nobody may sell it' : `, ${pay} candy if it goes` : '') + (fits ? ', goes with this' : '') : q && q.gum ? 'Gum. Nothing fits in there.' : 'Empty slot');
          if (s) Object.assign(s, { want: { over: on ? 1 : 0, price: room && pay !== undefined ? 1 : 0, fit: fits ? 1 : 0, x: leaves2 ? 1 : 0, can: taping && ids && !on ? (canTape(ids) ? 1 : -1) : 0 }, pay: pay || 0 });
        }); wants = true;
      }
      function paintLap(now) {
        raf = requestAnimationFrame(paintLap); if (!layer.isConnected) { cancelAnimationFrame(raf); BT.Ink.drop(cv); if (strip && strip.free) strip.free(); return; } layLap(); if (!L || !strip) return; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; let busy = false; T.t = now / 1000;
        strip.slots.forEach((q, i) => { const w = q.want || {}, go = (k, to, sp) => { const v0 = q[k] || 0; if (calm()) { q[k] = to; return; } if (Math.abs(to - v0) < 0.004) { q[k] = to; return; } q[k] = v0 + (to - v0) * Math.min(1, dt * sp); busy = true; }; go('over', w.over || 0, 20); go('price', w.price || 0, 13 - i); go('fit', w.fit || 0, 15); go('x', w.x || 0, 22); q.hop = (q.over || 0) * 5 + (q.jump ? Math.abs(Math.sin(q.jump * 11)) * 14 * q.jump : 0); if (q.jump) { q.jump = Math.max(0, q.jump - dt * 1.9); busy = true; } if (q.burst) { q.burst = Math.max(0, q.burst - dt * 3.2); busy = true; } if (q.press) { q.press = Math.max(0, q.press - dt * 5); q.k = 1 - q.press * 0.2; busy = true; } });
        if (!wants && !busy && !T.dirty) return; wants = false; T.dirty = false; g.setTransform(L.D, 0, 0, L.D, 0, 0); g.clearRect(0, 0, L.w + 32, L.h + 32); strip.draw(g);
        strip.slots.forEach((q, i) => { if (q.price > 0.02) { const c = strip.at(i); S.ticket(g, '+' + q.pay, c.x, 16 + L.h - 5 - (1 - outBack(clamp(q.price))) * 14, { on: q.x > 0.5, k: clamp(q.price * 1.6), rot: i % 2 ? 0.05 : -0.06 }); } });      // what he gives for it
        strip.slots.forEach((q, i) => {                  // a ring: goes with it. A cross: goes
          const c = strip.at(i), r = Math.min(c.d * 0.5, L.h * 0.36), y = c.y - (q.hop || 0); if (q.fit > 0.02) loop(g, c.x, y, r, q.fit, i, C.accent); if (q.want && q.want.can === 1) loop(g, c.x, y, r, 1, i, C.accent);
          if (q.burst) spikes(g, c.x, c.y, r, 1 - q.burst, i); if (q.x > 0.02) { const e = clamp(q.x * 1.9), f = clamp(q.x * 1.9 - 0.9), z = r * 0.92; for (const [k, a, sd] of [[e, -1, 3], [f, 1, 4]]) if (k > 0.02) brush(`${c.x + a * z},${y - z},4 ${c.x + a * z * (1 - k)},${y - z * (1 - k)},9 ${c.x + a * z * (1 - 2 * k)},${y - z * (1 - 2 * k)},4`, { seed: 700 + i * 9 + sd, rough: 1.2, dry: 0.16 }).fill(g, C.red); }
        });
      }
      /* drawn round it with a crayon, a turn and a bit */
      const loop = (g, x, y, r, k, i, c) => { const q = rnd(40 + i), n = 15, p = []; for (let j = 0; j <= n * k; j++) { const a = -2 + j / n * 7.1, d = r * (1 + q.range(-0.05, 0.05) + j * 0.006); p.push(`${(x + Math.cos(a) * d * 1.04).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)},${j === 0 || j >= n * k - 1 ? 1.6 : 4.4}`); } if (p.length > 2) { brush(p.map((s) => { const z = s.split(','); return `${z[0]},${z[1]},${+z[2] + 3}`; }).join(' '), { seed: 60 + i, rough: 0.8 }).fill(g, C.ink); brush(p.join(' '), { seed: 60 + i, rough: 0.8 }).fill(g, c); } };
      /* it hits the bottom of the case. k: 0..1 */
      const spikes = (g, x, y, r, k, i) => { const q = rnd(90 + i), n = 10, a0 = q.range(0, 1), u = outCubic(k), w = 12 * (1 - k * k); for (let j = 0; j < n; j++) { const a = a0 + (j + q.range(-0.2, 0.2)) / n * 6.283, d1 = r * (0.95 + u * 0.75) + q.range(0, 9) * u, d0 = lerp(r * 0.8, d1, 0.25 + k * 0.6), pt = (d, z) => `${(x + Math.cos(a) * d * 1.05).toFixed(1)},${(y + Math.sin(a) * d * 0.9).toFixed(1)},${z.toFixed(1)}`; for (const [z, c] of [[w + 4.4, C.ink], [w, C.accent]]) brush(`${pt(d0, z * 0.45)} ${pt(lerp(d0, d1, 0.35), z)} ${pt(d1, 1)}`, { seed: 800 + j, rough: 0.7 }).fill(g, c); } };
      /* what it goes with says hello, one after the other */
      function hello(id) { const pals = R.fits ? R.fits(run, id, 'trinket').with.filter((x) => x !== id) : []; pals.concat(pals.length ? id : []).forEach((x, i) => setTimeout(() => { const q = layer.isConnected && slotOf(x); if (!q || !q.want || deal !== null) return; q.want.fit = 1; if (x !== id && !calm()) q.jump = 0.55; wants = true; sfx('card_hover', { step: i, pitch: i * 3 }); }, calm() ? 0 : 170 + i * 110)); return pals.length; }
      const slotOf = (id) => { const i = mineAt(id); return i < 0 || !strip ? null : strip.slots[i]; };
      function slotXY(id) { const i = typeof id === 'number' ? id : mineAt(id), a = lap.getBoundingClientRect(), r0 = layer.getBoundingClientRect(); if (!strip || i < 0) return { x: a.left - r0.left + a.width / 2, y: a.top - r0.top + a.height / 2 }; const c = strip.at(i); return { x: a.left - r0.left + c.x - 16, y: a.top - r0.top + c.y - 16 }; }

      // ---- the edge: money, hearts, pockets, tape, out
      const purse = h('span.purse', { role: 'status' }), hearts = h('span.hearts'), pocks = h('span.pocks'), tapeB = h('button.tapeb', { 'data-id': 'tape', onclick: () => (taping ? stopTaping() : startTaping()) }), flush = button('Flush', () => leave(), { kind: 'quiet', sub: 'and go', sound: 'pull_chain' }); flush.dataset.id = 'leave';
      function drawEdge() {
        if (!rolling) shown = run.candy; purse.replaceChildren(sweet(32), h('b', String(shown))); purse.setAttribute('aria-label', `${run.candy} candy`);
        if (run.heartsMax) { hearts.replaceChildren(heart(24), h('b', String(run.hearts))); hearts.setAttribute('aria-label', `${run.hearts} of ${run.heartsMax} hearts`); }
        const w = deal === null ? null : wareAt(deal), room = w && w.kind === 'contraband' && needs(w); pocks.replaceChildren(...Array.from({ length: run.pocketMax || 2 }, (_, i) => { const id = run.pockets[i], hide = id && coming.has('pocket' + i), b = h('button.pk' + (id ? '' : '.none') + (room ? '.ask' : '') + (room && out === i ? '.x' : ''), { 'data-id': id ? (room ? 'out:' : '') + id : 'pocket' + i, 'aria-label': id ? thing('contraband', id).name + (room ? ', throw it away for this' : '') : 'Empty pocket', onclick: () => tapPocket(i) }, id && !hide ? BT.Icons.img('pocket_' + id, 36, { palette: 'color' }) : null); pocketArt(b, i); return b; }));
        const can = run.tape > 0 && spots().filter((q) => q && q.ids && !q.taped).length > 1; tapeB.hidden = !(run.tape > 0) || coming.has('tape'); tapeB.replaceChildren(pic('tape', 'tape', 36), run.tape > 1 ? h('b', String(run.tape)) : ''); tapeB.setAttribute('aria-label', (W().tape || {}).button || 'Tape two together'); tapeB.setAttribute('aria-pressed', !!taping); edge.classList.toggle('tight', !tapeB.hidden && p.clientWidth < 420); tapeB.classList.toggle('no', !can); tapeB.classList.toggle('on', !!taping);
      }
      function heart(z) { if (BT.Icons.has('heart')) return BT.Icons.img('heart', z, { palette: 'color' }); const D = K.dpr(), c = canvas(z * D, z * D), q = c.getContext('2d'); q.scale(z / 32 * D, z / 32 * D); q.translate(16, 16); BT.Ink.form('0,12 -12,-1 -11,-10 -4,-12 0,-7! 5,-12 12,-9 12,-1', { w: [1.4, 3.6], step: 2, seed: 71 }).draw(q, C.red, C.ink); Object.assign(c.style, { width: z + 'px', height: z + 'px' }); return c; }
      const pocketArt = (b, i) => K.attach(b, (q, w, hh, s) => { const I = BT.Ink; I.form(`2,${hh * 0.4}! ${w * 0.5},${hh * 0.5} ${w - 2},${hh * 0.38}! ${w - 4},${hh - 6} ${w * 0.5},${hh - 1} 4,${hh - 6}`, { w: [1.8, 5], seed: s, step: 3 }).draw(q, '#2439cf', C.ink); I.brush(`7,${hh * 0.49},1.6 ${w * 0.5},${hh * 0.58},2 ${w - 7},${hh * 0.47},1.6`, { seed: s + 1 }).fill(q, C.accent); }, { seed: 'pocket' + i, bleed: 8 });

      // ---- things that fly. A canvas on a curve, in stage pixels
      function fly(el, a, b, o = {}) {
        if (calm() || !a || !b) return Promise.resolve(); const f = h('span.fly', { style: 'opacity: 0' }, el), n = 12, k = []; for (let i = 0; i <= n; i++) { const u = i / n, e = o.fall ? u * u * 0.55 + u * 0.45 : u; k.push({ opacity: 1, transform: `translate(${lerp(a.x, b.x, u)}px, ${lerp(a.y, b.y, e) - Math.sin(u * Math.PI) * (o.up || 0)}px) rotate(${(o.spin || 0) * u}rad) scale(${lerp(o.s0 || 1, o.s1 || 1, u)})` }); } air.append(f);
        const m = f.animate(k, { duration: (o.secs || 0.3) * 1000, delay: (o.wait || 0) * 1000, fill: 'forwards' }); return Promise.race([m.finished.catch(() => {}), sleep((o.secs || 0.3) * 1000 + (o.wait || 0) * 1000 + 400)]).then(() => f.remove());
      }
      const at = (el, dx = 0.5, dy = 0.5) => { const a = el.getBoundingClientRect(), b = layer.getBoundingClientRect(); return { x: a.left - b.left + a.width * dx, y: a.top - b.top + a.height * dy }; };
      /* Candy changes hands one by one. n > 0: to you. The number has a clock of its own: whatever becomes of the pieces in the air, it counts to the end. The next deal takes over where this one is */
      let rolling = 0;
      function coins(n, wait = 0) {
        const c = Math.min(8, Math.abs(n)), up = S.sheetTop * 0.74, x = BT.Stage.view.W * 0.5, a = at(purse, 0.24, 0.5), from = shown, to = run.candy; if (!c || calm()) { rolling = 0; shown = to; drawPurse(); return; }
        const me = rolling = performance.now() + Math.random(), late = n > 0 ? 0.3 : 0, end = () => { if (rolling !== me) return; rolling = 0; shown = run.candy; drawPurse(); };
        for (let i = 0; i < c; i++) { const q = { x: x + (i % 3 - 1) * 26, y: up + (i % 2) * 14 }, w = wait + i * 0.045, step = Math.round(from + (to - from) * (i + 1) / c); setTimeout(() => { if (rolling !== me) return; shown = step; drawPurse(n > 0); sfx('candy_one', n > 0 ? { step: i } : { vol: 0.5, step: c - i, pitch: -5 }); }, (w + late) * 1000); fly(sweet(24), n < 0 ? a : q, n < 0 ? q : a, { secs: 0.3, wait: w, up: 30 + i * 5, spin: 5, s1: n < 0 ? 0.6 : 1 }); }
        setTimeout(end, (wait + c * 0.045 + late) * 1000 + 90);
      }
      function drawPurse(kick) { const b = purse.querySelector('b'); if (!b) return; b.textContent = shown; if (kick) { purse.classList.remove('kick'); void purse.offsetWidth; purse.classList.add('kick'); } }

      // ---- yes
      const refresh = () => { v = R.stall.view(run) || v; }, stock = () => S.stock(v.wares.map((q) => { if (!q) return null; const f = R.fits ? R.fits(run, q.id, q.kind) : { styles: [], with: [] }; return Object.assign({ style: f.styles[0], fits: f.with.length > 0 }, q); }), v.shake), OW = () => { const E = R.EDDIE || {}; return E.two || ['ow.']; };
      function paid(word = 'Paid') { const box = words.querySelector('.rc'); sfx('paid'); sfx('receipt', { vol: 0.5 }); buzz([14, 40, 8]); if (!box) return; const s = K.stamp(word, { box: true, size: 21, color: '#c8201a' }), b = words.querySelector('.bill .btn'); s.classList.add('slam'); box.append(s); if (b) b.setOff(true); }
      const ow = (id) => { const l = OW(), i = (run.stats && run.stats.sold) || 0, s = l[Math.min(i, l.length - 1) % l.length]; return put(s, { thing: R.TRINKETS[id] ? R.TRINKETS[id].name.toLowerCase() : 'thing' }); };
      function land(id, jump = 1, how) { coming.delete(id); hold(); const q = slotOf(id); if (q) { q.press = 1; q.jump = jump * 0.6; if (!calm()) q.burst = 1; } sfx('case_in'); if (how) sfx(how, { step: R.grade(run, id) }); buzz(10); wants = true; }
      async function dealIt() {
        const s = sum(); if (gone || !s) return; const w = s.w, slot = deal; if (!s.ready) return;
        const leaving = needs(w) && out !== null ? out : null, pair = w.kind === 'trinket' && leaving !== null ? pairOf(leaving) : null, was = w.kind === 'trinket' && leaving !== null ? slotXY(leaving) : null, had = w.kind === 'trinket' && R.copies && R.copies(run, w.id) > 0, oldPocket = w.kind === 'contraband' && leaving !== null ? run.pockets[leaving] : null;
        const ev = R.stall.buy(run, slot, leaving === null ? undefined : { out: leaving }); if (!ev || !ev.length) { sfx('deny'); S.act('no'); return; } deals++; if (w.kind === 'trinket') V.first('had ' + w.id);
        const key = { trinket: was ? 'swap' : had ? 'melt' : 'buy', sheet: 'sheet', sticker: 'sticker', contraband: 'contraband', tape: 'tape' }[w.kind]; if (w.kind === 'trinket') coming.add(w.id); if (w.kind === 'contraband') coming.add('pocket' + (run.pockets.length - 1)); if (w.kind === 'tape') coming.add('tape');
        paid(); refresh(); on(was ? 'swap' : 'buy', w.id, ev); const E = R.EDDIE || {}, own = (w.kind === 'trinket' || w.kind === 'contraband') && !was && !had && E.sold && E.sold[w.id] && V.first('=' + w.id); if (own) V.say([E.sold[w.id]]); else V.say(key);
        const net = ev.filter((e) => e.t === 'candy').reduce((n, e) => n + e.delta, 0); coins(net, net < 0 ? 0 : 0.5); const mine = { slot }; look = { ware: slot }; deal = null; out = null; drawSlots(); drawEdge(); hooks[slot].setAttribute('aria-pressed', false);
        const a = was ? S.act('swap', { slot, kind: pair ? 'pair' : 'trinket', id: pair ? pair.join('+') : leaving, ow: ow(leaving) }) : S.act('give', { slot }); S.pick(null); setTimeout(stock, calm() ? 0 : 260); if (was) fly(pic(pair ? 'pair' : 'trinket', pair ? pair.join('+') : leaving, 54), was, a, { secs: a.arrive, up: 20, spin: -2 });
        if (oldPocket) sfx('drip'); const from = await a.out; if (!layer.isConnected) return;
        const to = w.kind === 'trinket' ? slotXY(w.id) : w.kind === 'contraband' ? at(pocks.children[run.pockets.length - 1] || pocks) : w.kind === 'tape' ? (tapeB.hidden ? at(pocks, 1.3) : at(tapeB)) : at(words, 0.36), big = w.kind === 'trinket' || w.kind === 'tape' || w.kind === 'contraband';
        await fly(pic(w.kind, w.id, 58), from, to, { secs: 0.28, up: -14, fall: true, spin: big ? 1.2 : 0.4, s0: 1.1, s1: big ? 0.9 : 0.3 }); if (!layer.isConnected) return;
        let pals = 0; if (w.kind === 'trinket') { land(w.id, had ? 1.6 : 1, had && 'melt'); if (had) graded(w.id); else pals = hello(w.id); } else { coming.clear(); if (w.kind === 'sheet') sfx('level_up', { move: w.id, step: w.to }); else sfx(w.kind === 'contraband' ? 'pocket_get' : w.kind === 'tape' ? 'tape_pull' : 'paper_land'); drawEdge(); if (w.kind === 'tape' && tapeB.classList) tapeB.classList.add('new'); if (w.kind === 'sheet') words.classList.add('bump'); }
        if (w.kind === 'sticker') { await stickIt(); return; }
        await sleep(pals ? 1150 + pals * 110 : 620); words.classList.remove('bump'); if (layer.isConnected && look && look.ware === mine.slot && deal === null) { look = null; draw(); }
      }
      /* it goes on a square of your page at once, and then you are back in here */
      async function stickIt() {
        if (!UI.stickOn || !run.peel) { if (!run.peel) { look = null; draw(); return; } gone = true; done('stick'); return; }
        const q = await UI.stickOn(run); if (q && R.canStick(run, q.r, q.c)) on('stick', run.peel, R.stick(run, q.r, q.c)); refresh(); look = null; draw();
      }
      /* the new letter, slapped on it */
      function graded(id) { if (calm()) return; const c = slotXY(id), st = K.stamp(letter(R.grade(run, id)), { size: 34, color: '#c8201a' }); st.classList.add('graded'); Object.assign(st.style, { left: c.x + 'px', top: c.y + 'px', background: C.paper, borderRadius: '50%' }); air.append(st); setTimeout(() => st.remove(), 900); }
      function sellIt(id) {
        if (gone || coming.has(id)) return; const from = slotXY(id), pair = pairOf(id), ev = R.sell(run, id); if (!ev || !ev.length) { sfx('deny'); S.act('no'); V.say('box'); return; } deals++; refresh(); look = deal = out = just = null; on('sell', id, ev); V.say(V.knows('had ' + id) && (R.EDDIE || {}).soldBack ? 'soldBack' : 'sell');
        const a = S.act('take', { kind: pair ? 'pair' : 'trinket', id: pair ? pair.join('+') : id, ow: ow(id) }); fly(pic(pair ? 'pair' : 'trinket', pair ? pair.join('+') : id, 54), from, a, { secs: a.arrive, up: 26, spin: -2.4 }); coins(ev.filter((e) => e.t === 'candy').reduce((n, e) => n + e.delta, 0), calm() ? 0 : 0.5); draw();
      }
      async function raiseIt(id) {
        const u = v.upgrade, up = u.list.find((q) => q.id === id); if (gone || !up || !u.can) return; const from = slotXY(id), ev = R.stall.upgrade(run, id); if (!ev || !ev.length) { sfx('deny'); S.act('no'); return; } deals++; coming.add(id); refresh(); look = { mine: id }; just = { id, from: up.from, to: up.to }; sfx('paid'); on('upgrade', id, ev); V.say('raise'); coins(-u.price);
        const a = S.act('raise', { id, from: up.from, to: up.to }); draw(); fly(pic('trinket', id, 54), from, a, { secs: a.arrive, up: 26, spin: -1.6 }); const back = await a.out; if (!layer.isConnected) return; await fly(pic('trinket', id, 58), back, slotXY(id), { secs: 0.28, up: -14, fall: true, spin: 1.2 }); if (!layer.isConnected) return; if (just && just.id === id) just.back = 1; land(id, 1.6, 'grade_up'); graded(id); if (look && look.mine === id && deal === null && !taping) draw();
      }
      function shakeIt() {
        if (gone) return; const ev = R.stall.shake(run); if (!ev || !ev.length) { sfx('deny'); S.act('no'); return; } deals += 0.01; refresh(); on('shake', null, ev); coins(ev.filter((e) => e.t === 'candy').reduce((n, e) => n + e.delta, 0)); look = deal = out = null; V.say(run.stall.rolls > 2 && (R.EDDIE || {}).shakeAgain ? 'shakeAgain' : 'shake'); S.act('shake', { wares: v.wares, shake: v.shake }); setTimeout(stock, calm() ? 0 : 900); for (const k in seen) if (k[0] === 'f') delete seen[k]; draw(true);
      }

      // ---- tape: one, the other, and never again apart
      const canTape = (ids) => !!ids && ids.length === 1 && (!taping || !taping.a || ids[0] === taping.a || R.canTape(run, taping.a, ids[0])) && !pairOf(ids[0]);
      function startTaping() { if (gone) return; if (tapeB.classList.contains('no')) { sfx('deny'); return; } look = deal = out = null; taping = { a: null, b: null }; sfx('tape_pull'); draw(); }
      function stopTaping(silent) { taping = null; if (!silent) { sfx('slide'); draw(); } }
      function tapeTap(id) { const t = taping; if (pairOf(id) || (t.a && id !== t.a && !R.canTape(run, t.a, id))) { sfx('deny'); S.act('no'); return; } if (t.a === id) { t.a = t.b; t.b = null; } else if (t.b === id) t.b = null; else if (!t.a) t.a = id; else t.b = id; sfx('card_hover'); buzz(5); draw(); }
      function tapeWords() {
        const w = W().tape || {}, { a, b } = taping, n = (id) => R.TRINKETS[id].name, wide = p.clientWidth - 32 - Z(96), one = (id, more) => penned(n(id) + (more || ''), { size: Z(22), max: wide - 30, color: PEN[R.TRINKETS[id].rarity], fat: 0.05 });
        const go = button(w.go || 'Tape them', () => tapeIt(), { seed: 'tape', cls: 'half', disabled: !b }); go.dataset.id = 'ok'; const no = button(w.stop || 'Let go', () => stopTaping(), { kind: 'plain', seed: 'letgo', cls: 'half' }); no.dataset.id = 'pass';
        return lay('index', [b ? h('div.duo', h('div', { style: `flex: none; width: ${Z(84)}px; margin: 0 2px 0 4px` }, pic('pair', a + '+' + b, Z(74))), h('div', one(a, ' &'), one(b), h('p.tx', 'One slot. For ever.'))) : [penned(a ? w.second || 'To what?' : w.first || 'Which one?', { size: Z(25), max: 260, color: '#c8201a', tag: 'h2', fat: 0.05 }), h('p.tx', curly(a ? n(a) + '. ' : '') + curly(w.text || ''))], h('div.acts', no, go)], null, { seed: 'tape', cls: 'wide', skin: { fill: paper() && paper().C.kraft } });
      }
      async function tapeIt() {
        const { a, b } = taping; if (gone || !a || !b) return; const A = slotXY(a), B = slotXY(b), M = { x: (A.x + B.x) / 2, y: Math.min(A.y, B.y) - 46 }, ev = R.tapeUp(run, a, b); if (!ev || !ev.length) { sfx('deny'); return; } deals++; taping = null; coming.add(a); coming.add(b); refresh(); on('tape', a, ev); draw(); sfx('tape_pull');
        const x = (q, d) => fly(pic('trinket', q, 54), d, { x: M.x + (q === a ? -12 : 12), y: M.y + (q === a ? -8 : 8) }, { secs: 0.2, up: 12 }); await Promise.all([x(a, A), x(b, B)]); if (!layer.isConnected) return; sfx('tape_press'); sfx('taped'); buzz(20); V.say('tapeup'); await fly(pic('pair', a + '+' + b, 60), M, M, { secs: 0.24, s0: 1.3 }); if (!layer.isConnected) return; await fly(pic('pair', a + '+' + b, 60), M, slotXY(a), { secs: 0.18, fall: true, s1: 0.92 }); if (!layer.isConnected) return; coming.delete(a); land(b, 1.4);
      }

      // ---- all of it, from the run
      function draw(fresh) {
        if (gone) return; const w = look && look.ware !== undefined ? wareAt(look.ware) : null; if (look && look.ware !== undefined && !w) look = deal = null; if (look && look.mine !== undefined && !run.trinkets.includes(look.mine)) look = null;
        if (taping) tapeWords(); else if (look && look.shake) shakeWords(); else if (w) { if (deal === null) deal = look.ware; wareWords(w); } else if (look && look.mine !== undefined) mineWords(look.mine); else if (look && look.pocket !== undefined && run.pockets[look.pocket]) pocketWords(look.pocket); else sign();
        const sel = look && look.shake ? 7 : deal; if (!fresh) stock(); S.pick(sel); const me = !fresh && deal === null && look && look.mine; S.glow(me && R.fits ? v.wares.map((q, i) => (q && !q.sold && R.fits(run, q.id, q.kind).with.concat(q.kind === 'trinket' ? q.id : []).includes(me) ? i : -1)).filter((i) => i >= 0) : []); hooks.forEach((b, i) => { const q = i < 7 ? v.wares[i] : null, t = q && thing(q.kind, q.id); b.setAttribute('aria-pressed', i === sel); b.disabled = i < 7 && !q; b.setAttribute('aria-label', i === 7 ? `Shake the coat for other things, ${v.shake.price} candy` : !q ? 'An empty hook' : `${t.name}, ${q.sold ? 'sold' : q.price + ' candy'}`); }); drawSlots(); drawEdge();
      }
      /* the red button says no. Not enough, or once is enough */
      layer.addEventListener('click', (e) => { const b = e.target.closest('.btn'); if (!b || b.getAttribute('aria-disabled') !== 'true' || gone) return; const s = sum(), sh = look && look.shake, up = b.dataset.id === 'upgrade', n = up ? v.upgrade.price - run.candy : sh ? v.shake.price - run.candy : s ? s.short : 0; if (up && v.upgrade.used) { S.act('no'); V.say('once'); } else if (n > 0) { S.act('broke'); V.say((R.EDDIE || {}).short ? 'short' : 'broke', { n }); } else if (s && s.w.room === 'best') { S.act('no'); V.say('best'); } else if (b.classList.contains('ask')) strip && strip.slots.forEach((q) => { q.press = 1; }); }, true);

      // ---- goodbye
      function leave() { if (gone) return; gone = true; clearInterval(clock); clearTimeout(clock2); on('leave', null, R.stall.leave(run)); done(deals >= 1 ? 'leave' : 'nothing'); }
      const clock = setInterval(() => { if (!layer.isConnected) { clearInterval(clock); return; } if (!gone && ++idle === 14) V.say('browse'); }, 1000);
      edge.append(purse, hearts, pocks, tapeB, flush); lap.append(cv); p.append(words, lap, edge); layer.prepend(hang); layer.append(air); requestAnimationFrame(() => { place(); draw(); raf = requestAnimationFrame(paintLap); }); let off = null; off = BT.Stage.onResize(() => { if (!off) return; if (!layer.isConnected && gone) { off(); return; } if (!layer.isConnected) return; place(); L = null; draw(); });
      // what he says first
      const E = R.EDDIE || {}, cheap = Math.min(...v.wares.filter((q) => q && !q.sold).map((q) => q.price).concat(99)), kit = E.kit && E.kit[run.kit], met = (run.way || []).filter((q) => q.period === run.period && q.foe && E.about && E.about[q.foe] && !V.knows('about ' + q.foe)).map((q) => q.foe).pop();
      const hi = kit && V.first('kit') ? [kit] : run.period === (R.TUNING.periods || 4) + 1 && E.last ? 'last' : met && Math.random() < 0.6 && V.first('about ' + met) ? [E.about[met]] : E.full && spots().every(Boolean) ? 'full' : run.candy >= 30 ? 'rich' : run.candy < cheap && E.poor ? 'poor' : (run.stats || {}).stallVisits > 1 && E.again && Math.random() < 0.5 ? 'again' : 'greet';
      const clock2 = setTimeout(() => { if (layer.isConnected && !gone) V.say(hi); }, calm() ? 0 : 160);
    }).then(async (how) => { if (how === 'stick') return; const s = V.say(how); if (!s) return; await new Promise((ok) => { const go = () => { clearTimeout(t); window.removeEventListener('pointerup', go, true); window.removeEventListener('keydown', go, true); ok(); }, t = setTimeout(go, Math.min(3000, 700 + s.length * 36)); window.addEventListener('pointerup', go, true); window.addEventListener('keydown', go, true); }); });      // a tap flushes at once
  };
  /* the case, drawn by somebody in a hurry: for as long as the real one is not there */
  function plainCase(T, run, o) {
    const S = { slots: [], at: (i) => { const d = (o.w - 24) / Math.max(1, S.slots.length); return { x: o.x + 12 + d * (i + 0.5), y: o.y + o.h * 0.43, d }; }, sync() { S.slots = R.spots(run).map((spot, i) => Object.assign({ hop: 0, rot: 0, k: 1, away: 0, over: 0, tag: 0 }, S.slots[i], { spot })); },
      draw(g) { g.save(); g.translate(o.x, o.y); BT.Ink.form(K.cut(o.w, o.h, 5, 2), { w: [2, 6], seed: 90 }).draw(g, C.deep, C.ink); g.restore(); S.slots.forEach((q, i) => { const c = S.at(i), z = Math.min(c.d, o.h * 0.64); g.fillStyle = C.ink; g.fillRect(c.x - c.d / 2 + 2, o.y + 6, c.d - 4, o.h - 12); if (!q.spot || !q.spot.ids || q.away) return; if (q.over > 0.05) { g.fillStyle = C.accent; g.beginPath(); g.ellipse(c.x, c.y - q.hop, z * 0.55, z * 0.52, 0, 0, 7); g.fill(); } if (q.spot.ids.length > 1 && BT.Paper) BT.Paper.pair(g, q.spot.ids[0], q.spot.ids[1], c.x, c.y - q.hop, z, { palette: 'color' }); else BT.Icons.draw(g, q.spot.ids[0], c.x, c.y - q.hop, z * q.k, { palette: 'color' }); BT.Type.text(g, q.spot.ids.map((id) => G[R.grade(run, id)]).join(' '), c.x, o.y + o.h - 14, 16, C.paper, { align: 'center', dry: false }); if (q.tag > 0.05) BT.Type.text(g, '+' + q.pay, c.x + z * 0.2, o.y + 12, 18, C.accent, { align: 'center', dry: false }); }); } };
    return S;
  }


  // ================================================================ what it would have made of the best thing you did in the last fight
  /* UI.proof(tape, run, id) -> {was, now, tag} | null. tape: that fight as it was recorded, [{run: JSON before it, r, c} an X | {run, act: 'strike', ids} | {run, act: 'hold'}]. A hit is a strike, together
     with the X it was struck with if that went down in the same turn: the same turn, the same luck, the same way of the pen, one more thing in the case, or the one you have a grade up. Every number is
     played out by the rules, never worked out on the side. For some things the honest question is a different one, and the tag says which:
       Photocopier   copies the first score of a page, so every hit of the page is tried, not only the best       CTRL+V  pastes it once it is there
       Extra Credit  another X on the turns it would have come, wherever it does most      Highlighter  the row or column your line lay in
       a gadget      used just before that X, on the squares nearest to it, for as long as a scrap of paper may take to think */
  const memos = new WeakMap(), total = (ev) => (R.tapTotal ? R.tapTotal(ev) : ev.reduce((n, e) => n + (e.t === 'score' && !e.wasted ? e.damage : 0), 0)), far = (a, b) => (a.r === undefined ? 0 : Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c)));
  UI.proof = (tape, run, id) => {
    if (!tape || !tape.length || !R.TRINKETS[id]) return null; const end = tape[tape.length - 1]; let memo = memos.get(end); if (!memo) memos.set(end, memo = {}); const key = [id, run.tv, run.trinkets.length].join(); if (key in memo) return memo[key];
    try { return (memo[key] = prove(tape, id)); } catch (e) { return (memo[key] = null); }
  };
  /* what one entry of the tape does to a day. The pen goes the way it went; with other lines under it, the plain way */
  const again = (run, q) => { if (!q.act) return R.place(run, q.r, q.c); if (q.act !== 'strike' || !R.canStrike(run)) return []; const ev = R.strike(run, q.ids); return ev.length ? ev : R.strike(run); };
  /* the strikes of a fight: {acts, r, c, sum, top, lines}. r, c: where the X went down, or the first square of the line */
  function hitsOf(tape) {
    const out = []; let old = null, was = null;
    for (const q of tape) {
      const D = JSON.parse(q.run).duel, key = D && [D.foe.id, D.turn].join(), fresh = !q.act && !!old && !old.act && was === key; if (q.act === 'strike' || (!q.act && !fresh)) {
        const acts = q.act === 'strike' && old && !old.act && was === key ? [old, q] : [q], r = JSON.parse(acts[0].run), ev = acts.flatMap((a) => again(r, a)), all = ev.filter((e) => e.t === 'score'), sum = total(ev), first = all.flatMap((e) => e.lines || []), x = acts.find((a) => !a.act) || (first[0] && first[0].cells[0]);
        if (sum > 0 && x) out.push({ acts, run: acts[0].run, r: x.r, c: x.c, sum, top: Math.max(...all.map((e) => e.damage)), lines: first });
      }
      old = q; was = key;
    }
    return out;
  }
  function prove(tape, id) {
    const T = R.TRINKETS[id], end = tape[tape.length - 1], hits = (end.hits = end.hits || hitsOf(tape)); if (!hits.length) return null;
    const withIt = (q) => { const r = JSON.parse(q.run); if (r.trinkets.includes(id)) r.grades[id] = Math.min(3, (r.grades[id] || 0) + 1); else { r.trinkets.push(id); r.grades[id] = 0; } r.tv = (r.tv || 0) + 1; return r; };
    const play = (r, q) => q.acts.reduce((n, a) => n + (r.duel.over ? 0 : a.act || R.canPlace(r, a.r, a.c) ? total(again(r, a)) : 0), 0);
    const best = hits.reduce((a, b) => (b.sum > a.sum ? b : a)), was = best.sum, had = JSON.parse(best.run).trinkets.includes(id), result = (now, tag) => (now > was && BT.util.fmt(now) !== BT.util.fmt(was) ? { was, now, tag: tag || 'best hit last fight' } : null);
    if (id === 'ctrlV') { const n = (r) => (r.trinkets.includes(id) ? R.val(Object.assign({}, r, { duel: null }), id, 'uses') : 0); return result(was + best.top * n(withIt(best)), 'last fight, pasted'); }
    if (id === 'extraCredit') {
      let now = 0; const till = performance.now() + 22; for (const q of hits.slice(-4)) { const r = withIt(q), F = r.duel, v = R.val(r, id, 'every'), n = R.val(r, id, 'places'); if (F.turn % v || F.placesLeft >= n || q.acts[0].act) continue; F.placesLeft = n; const mid = JSON.stringify(r); let top = 0; for (const m of R.moves(r).filter((m) => m.r !== q.r || m.c !== q.c).sort((a, b) => far(a, q) - far(b, q)).slice(0, 14)) { const c = JSON.parse(mid), one = total(R.place(c, m.r, m.c)); top = Math.max(top, one + play(c, q)); if (performance.now() > till) break; } now = Math.max(now, top); }
      return result(now, 'best turn');
    }
    if (T.kind === 'gadget') {
      if (had) return null; let now = 0; const r = withIt(best); r.duel.charges[id] = 1; const list = R.targets(r, id), at = (q) => far(q.to || q, best), till = performance.now() + 22, src = JSON.stringify(r); list.sort((a, b) => at(a) - at(b));
      for (const t of list) { const c = JSON.parse(src), n = total(R.gadget(c, id, t)) + play(c, best); if (n > now) now = n; if (performance.now() > till) break; } return result(now, 'last fight, used well');
    }
    let now = 0, tag; for (const q of hits) { const r = withIt(q); let glow; if (id === 'highlighter' && !r.duel.highlight) { const l = q.lines.find((x) => x.dir === 'h' || x.dir === 'v'); if (!l) continue; glow = true; r.duel.highlight = l.dir === 'h' ? { row: l.cells[0].r, col: -9 } : { row: -9, col: l.cells[0].c }; } const n = play(r, q); if (n > now) { now = n; tag = glow ? 'last fight, if it glows' : undefined; } }
    return result(now, tag);
  }
})(window.BT = window.BT || {});
