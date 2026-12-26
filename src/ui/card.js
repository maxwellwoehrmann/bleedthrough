/* TIC TAC GO: what you look at when you want to know something. One card for everything there is, the bag it all lies in, and the small card above the page.

     UI.card(run, what, o)     -> an element. what: {trinket: id} {ids: [two that are taped]} {mark: kind} {pocket: id} {foe: id, boss}
                                  A big picture, a name, one sentence. Under it, quiet: what the next grade would change. Two that are taped also say what they do together (UI.bondOf).
                                  o: pic (how high the picture is), room (pixels it may take: jokes go first), on(what) somebody has touched one of the small pictures, spec (R.pageSpec, for a person)
     UI.bag(run, {on, at, tape, look})   -> {kind: 'use' | 'pocket', id} | null      everything you have, and the card of one of them. at: which one. on(events): somebody who writes down what is sold, taped or eaten
                                  tape: it opens with the roll in your hand. look: nothing can be used from here. UI.case and UI.thing are the same place
     UI.foe(run) UI.who(run, node)   -> null      who you are up against, or who waits in a room of the map, on the same card
     UI.peek(run, what)        a tap in the middle of a fight: the same words, small, above the page. The panel stays free. Nothing stops for it, the next touch puts it away, and what
                                  can be used from it stays until then. what: as above, or {marks: [kinds]} what comes next, or {name, text} (what HOLD and GO are about to do, Hud.tell).
                                  {foe: id, o: kind} an O of theirs that is somebody. UI.onPeek = {use(action), more(what)}: what comes of it is the director's. UI.peek.hush() it goes
   Its words are in R.WORDS (glossary, contraband ...), the few of its own are in SAY and can be replaced by R.WORDS.bag. */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, R = BT.Rules, { h, ask } = UI, { button, head, slot, slots, leaf } = UI.el, { sfx, calm, sleep } = UI.fx, { plain } = UI.words, { brush, blot, rnd } = BT.Ink;
  const W = R.WORDS || {}, curly = (s) => (W.curly ? W.curly(s || '') : s || ''), art = (id) => !!(BT.IconArt && BT.IconArt[id]), pic = (id, size, o) => K.pic(id, size, o), low = () => BT.Stage.view.H < 720;
  const SAY = Object.assign({ title: 'Your bag', things: 'Knickknacks', marks: 'Pencil case', pockets: 'Pockets', best: 'It does not get better than this.', of: '{n} of your {all} marks', once: 'Works once, then it is gone.', alone: 'It works by itself.',
    sell: 'Sell', keep: 'Keep it', tape: 'Tape', move: 'Move', right: 'to the right', use: 'Use it', close: 'Close', what: 'Tape it to what?', which: 'Tape which two?', good: 'Two things, one slot. For good.', no: 'Better not', yes: 'Tape them', none: 'Nothing in here yet.', more: 'There is room for one more.', later: 'Save it for class.', fine: 'Nothing hurts right now.', all: 'All of your marks, so far.', nowhere: 'Nothing to use it on yet.', gone: 'The principal has it.',
    used: 'used up for this {per}', left: '{n} left this {per}', page: "Three O's cost you {n}.", size: '{n} by {n} squares.', health: '{n} health', then: 'And now and then', lord: 'As a boss', half: 'From half health on', now: 'And now' }, W.bag), put = (s, v) => (W.put ? W.put(s, v) : s);
  const NIGHT = '#241f2a', QUIET = '#a398ab', ASLEEP = '#3b3444', CREAM = '#fffaf0';

  UI.css(`
    .crd { position: relative; color: var(--ink); padding: 9px 18px 15px; display: flex; flex-direction: column; touch-action: pan-y; }
    .crd .big { position: relative; height: var(--pic, 132px); margin: 3px -3px 11px; display: grid; place-items: center; flex: none; }
    .crd .big > :not(.skin) { position: relative; z-index: 1; } .crd .big > .icon, .crd .big > img, .crd .big > .sketch, .crd .big > .pic { transform: translateY(-3px) scale(calc(var(--k, 1))); }
    .crd .big.both { display: flex; justify-content: space-evenly; align-items: center; } .crd .big > .tiny1 { transform: scale(var(--k, 1)) rotate(2deg); }
    .crd .hd { display: flex; align-items: flex-start; gap: 10px; min-height: 34px; } .crd .hd h2 { flex: 1; min-width: 0; } .crd .hd .words { display: grid; gap: 0; }
    .crd .grade { flex: none; margin: -7px -3px -8px 0; transform: rotate(8deg); }
    .crd .say { font-size: 20px; line-height: 1.2; margin-top: 5px; text-wrap: pretty; } .crd .say b { font-family: Thick; color: #c4300f; }
    .crd .half .nm { font-size: 20px; margin-top: 9px; } .crd .half .say { font-size: 18px; margin-top: 2px; }
    .crd .hint { font-size: 17px; line-height: 1.16; margin-top: 4px; color: #55483f; text-wrap: pretty; }
    .crd .rest { display: grid; gap: 7px; margin-top: 11px; padding-top: 10px; position: relative; font-size: 17px; line-height: 1.12; color: #55483f; }
    .crd .rest > .skin { height: 6px; } .crd .rest p { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 14px; min-height: 28px; } .crd .rest b { font-family: Thick; color: var(--ink); }
    .crd .next { gap: 3px 9px !important; flex-wrap: nowrap !important; align-items: baseline !important; } .crd .next i { font: 19px/1 Thick; color: #c8201a; }
    .crd .joke { font-style: italic; font-size: 16px; line-height: 1.16; color: #6d5f55; margin-top: 12px; } .crd .warn { font: 19px/1.12 Hand; color: #c4300f; }
    .crd.bump { animation: bump .2s var(--slap); }

    .bag.full { background: #17121c; } .bag .panel { gap: 0; padding-left: 14px; padding-right: 14px; } .bag .purse { display: flex; align-items: center; gap: 14px; flex: none; min-height: 42px; margin-bottom: 4px; } .bag .purse h2 { flex: 1; }
    .bag .purse span { display: inline-flex; align-items: center; gap: 4px; font: 21px/1 Thick; color: ${CREAM}; }
    .bag .lb { font: 16px/1 Pencil; color: ${QUIET}; margin: 8px 2px 7px; white-space: nowrap; }
    .bag .own { display: flex; gap: 14px; } .bag .own > div:first-child { flex: var(--n, 5); min-width: 0; } .bag .own > div + div { flex: var(--q, 2); min-width: 0; } .bag .five, .bag .eight, .bag .two { display: grid; gap: 3px; } .bag .five { grid-template-columns: repeat(var(--n, 5), 1fr); } .bag .eight { grid-template-columns: repeat(var(--n, 8), 1fr); gap: 5px; } .bag .two { grid-template-columns: repeat(var(--q, 2), 1fr); }
    .bag .it { position: relative; display: grid; place-items: center; min-width: 0; height: var(--h, 66px); transition: transform .14s var(--slap); } .bag .it > :not(.skin) { position: relative; z-index: 1; } .bag .eight .it { height: var(--m, 46px); }
    .bag .it[aria-selected=true] { transform: scale(1.05) rotate(-2deg); z-index: 2; } .bag .it:active { transform: scale(.93); }
    .bag .it .gr { position: absolute !important; right: 1px; bottom: 0; background: ${CREAM}; color: #c8201a; font: 16px/1 Thick; padding: 2px 4px 3px; transform: rotate(-4deg); z-index: 2 !important; }
    .bag.pairing .it.no { opacity: .28; } .bag.pairing .it.may { animation: may .5s ease-in-out infinite alternate; } @keyframes may { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
    .bag .lay { flex: 1; min-height: 0; margin: 10px -14px 0; padding: 4px 14px 8px; display: flex; flex-direction: column; gap: 12px; }
    .bag .acts { display: flex; gap: 10px; flex: none; } .bag .acts > .btn { flex: 1; min-height: 54px; } .bag .acts:empty { display: none; }
    .bag .foot { margin-top: 0; padding-top: 6px; } .btn.night { color: ${CREAM}; }
    .bag .none { color: ${CREAM}; font: 25px/1.15 Thick; padding: 34px 6px; text-align: center; }
    .crd .keys1 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 9px; font: 18px/1.25 Pencil; margin-top: 6px; } .crd .keys1 .kwd { font-size: 20px; } .crd .keys1.old { display: block; } .crd .keys1 b { font-family: Thick; }
    .bag .tapes { height: 190px; position: relative; } .bag .tapes > * { position: absolute; left: 50%; top: 50%; }

    .foe .crd .kd, .foe .crd .rest .kd { color: #6d5f55; } .foe .panel { gap: 10px; } .foe .crd .facts { gap: 4px 16px; }

    /* the small one, above the page */
    .peek { position: absolute; pointer-events: auto; color: var(--ink); display: grid; grid-template-columns: 58px minmax(0, 1fr); gap: 3px 6px; align-items: center; padding: 8px 14px 9px 8px; min-height: 66px; text-align: left; z-index: 8; animation: peek .16s var(--slap) both; transform-origin: 20% 100%; }
    .peek > :not(.skin) { position: relative; z-index: 1; } .peek .pp { display: grid; place-items: center; align-self: center; } .peek .nn { font: 19px/1.05 Thick; display: block; } .peek .ts { font: 17px/1.1 Pencil; display: block; margin-top: 2px; } .peek .ts b { font-family: Thick; } .peek .ts.no1 { color: #c4300f; }
    .peek.said { grid-template-columns: minmax(0, 1fr); padding-left: 17px; } .peek.said .ts { font-size: 18px; line-height: 1.14; } .peek.can { grid-template-columns: 58px minmax(0, 1fr) auto; } .peek .btn { min-height: 48px; font-size: 19px; padding: 4px 17px 5px 13px; margin-right: -6px; }
    /* two that are taped: one under the other, each with the whole width for its sentence. The button has a row of its own */
    .peek.two { grid-template-columns: 50px minmax(0, 1fr); gap: 7px 8px; } .peek.two .btn { grid-column: 1 / -1; margin: 2px 0 0 6px; } .peek .syn { grid-column: 1 / -1; display: flex; align-items: center; gap: 7px; font: 17px/1.12 Pencil; padding: 0 4px 0 13px; } .peek .syn b { font-family: Thick; } .peek .syn .nm { font: 17px/1.1 Thick; white-space: nowrap; }
    .peek.gone { animation: peekout .12s ease-in both; pointer-events: none; } @keyframes peek { from { transform: translateY(26px) scale(.96); opacity: 0; } } @keyframes peekout { to { transform: translateY(18px); opacity: 0; } } .calm .peek { animation: none; }
    @media (max-height: 719px) { .crd { padding: 7px 15px 11px; } .crd .big { margin: 3px -2px 7px; } .crd .say { font-size: 18.5px; line-height: 1.16; margin-top: 2px; } .crd .hint { font-size: 16.5px; line-height: 1.12; } .crd .rest { margin-top: 7px; padding-top: 8px; gap: 3px; font-size: 16px; } .crd .joke { margin-top: 6px; } .bag .panel { padding-top: calc(6px + var(--safe-top)); padding-bottom: calc(8px + var(--safe-bottom)); } .bag .lay { margin-top: 6px; gap: 8px; padding-bottom: 4px; } .bag .acts > .btn { min-height: 48px; } .bag .foot .btn { min-height: 48px; } .bag .lb { display: none; } .bag .own { margin-bottom: 5px; } .bag .purse { min-height: 36px; margin-bottom: 0; } }
  `);

  // ================================================================ what there is to say
  const gain = (a, b) => (W.gain ? W.gain(a, b) : b);      // what one more grade changes
  const thingOf = (what) => (what.mark ? R.MARKS[what.mark] : what.pocket ? (R.CONTRABAND || {})[what.pocket] : what.trinket ? R.TRINKETS[what.trinket] : null) || { name: '', text: '' };
  const textOf = (run, what, grade) => curly(what.trinket ? R.text(run, what.trinket, grade === undefined ? undefined : { grade }) : (R.MARKS && what.mark ? thingOf(what).text : thingOf(what).text) || '');
  const hintOf = (what) => (W.plainOf ? curly(W.plainOf(what.trinket || what.mark || what.pocket, what.trinket ? 'trinket' : what.mark ? 'mark' : 'contraband')) : '');
  /* the picture of it */
  const picture = (what, z, o = {}) => (what.mark ? K.mark(what.mark, z) : what.pocket ? (art('pocket_' + what.pocket) ? pic('pocket_' + what.pocket, z, o) : UI.el.kit(what.pocket, z)) : what.ids ? slot(what.ids, z, Object.assign({ splash: false }, o)) : pic(what.trinket, z, o));
  const live = (run) => !!(run && run.duel && !run.duel.over), fighting = (run) => !!run && /duel|finish|page/.test(R.phase(run)) && live(run);
  const uses = (run, id) => { const t = R.TRINKETS[id]; if (!live(run) || t.kind !== 'gadget') return ''; const n = run.duel.charges[id]; return n === undefined ? '' : put(n ? SAY.left : SAY.used, { n, per: t.per }); };

  /* what a mark does, played by the real rules on a small page beside it, again and again (UI.tiny). null: there is nothing to show */
  function shown(kind, z) {
    let q = null; try { q = UI.tiny && kind !== 'x' ? UI.tiny(kind) : null; } catch (e) { /* then the words have to do */ } if (!q) return null; const D = K.dpr(), cv = BT.Ink.canvas(z * D, z * D), g = cv.getContext('2d'), t0 = performance.now(); let was = -1; cv.className = 'tiny1'; Object.assign(cv.style, { width: z + 'px', height: z + 'px' }); cv.setAttribute('aria-hidden', 'true');
    const paint = (t) => { g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, z, z); g.translate(z / 2, z / 2); q.draw(g, z, t); }, go = (now) => { if (was >= 0 && !cv.isConnected) return; const n = Math.floor((now - t0) / 33); if (n !== was) { was = n; paint(calm() ? q.secs * 0.94 : ((now - t0) / 1000) % (q.secs + 0.9)); } if (!calm()) requestAnimationFrame(go); }; requestAnimationFrame(go); return cv;
  }

  /* a knickknack does its trick once when its card comes up, and again when somebody touches the picture (BT.Acts) */
  function alive(id, z) {
    const A = BT.Acts; if (!A || !A.has || !A.has(id)) return null; const D = K.dpr(), s = Math.round(z * 1.6), pad = (s - z) / 2, cv = BT.Ink.canvas(s * D, s * D), g = cv.getContext('2d'); cv.className = 'icon'; Object.assign(cv.style, { width: s + 'px', height: s + 'px', margin: -pad + 'px', maxWidth: 'none' }); cv.setAttribute('aria-hidden', 'true');
    let t0 = performance.now() + 330, on = !calm(); const paint = (u) => { g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, s, s); A.draw(g, id, s / 2, s / 2, z, u, { palette: 'color' }); }, go = (now) => { const u = Math.min(1, Math.max(0, (now - t0) / 1000 / A.secs(id))); paint(u); if (u < 1 && (cv.isConnected || now < t0)) requestAnimationFrame(go); else on = false; };
    paint(0); if (on) requestAnimationFrame(go); cv.addEventListener('click', () => { if (on || calm()) return; on = true; t0 = performance.now(); sfx('card_hover'); requestAnimationFrame(go); }); return cv;
  }

  // ================================================================ the card
  const field = (el, col, seed) => K.attach(el, (g, w, hh, s) => { const q = rnd(s), j = (a) => q.range(-a, a).toFixed(1); blot(`${j(2)},${j(2)}! ${w * 0.4},${j(2)} ${w + +j(2)},${j(2)}! ${w + +j(1.5)},${hh * 0.5} ${w + +j(2)},${hh + +j(2)}! ${w * 0.6},${hh + +j(2)} ${j(2)},${hh + +j(2)}! ${j(1.5)},${hh * 0.4}`, { seed: s, rough: 0.9, step: 5 }).fill(g, col); }, { bleed: 5, seed });
  const line = (el, seed) => { const i = h('i', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;top:0;height:5px' }); K.rule(i, '#cdbfa8', { w: 3, seed, bleed: 3 }); el.prepend(i); return el; };
  UI.card = (run, what, o = {}) => {
    if (what.foe) return person(run, what, o); if (what.ids && what.ids.length < 2) what = { trinket: what.ids[0] };
    const V = BT.Stage.view, two = what.ids, ph = o.pic || (low() ? 104 : 150), one = two ? null : thingOf(what), film = what.mark ? shown(what.mark, ph - 14) : null, big = h('div.big' + (film ? '.both' : ''), { style: `--pic:${ph}px` }, (what.trinket && !o.spent && alive(what.trinket, Math.round(ph * 0.86))) || picture(what, Math.round(ph * (two ? 0.72 : film ? 0.74 : 0.86)), { spent: !!o.spent }), film); field(big, NIGHT, 'f' + (what.trinket || what.mark || what.pocket || two.join()));
    const max = Math.min(V.W, 480) - 74, title = (s, z, m) => (K.measure(s) * 23 <= m ? K.word : K.words)(s, { size: z, max: m, color: what.mark ? K.C.blue : K.C.ink, tag: 'h2' }), g = what.trinket ? R.grade(run || null, what.trinket) : 0, el = h('div.crd.leaf'), rest = h('div.rest');
    if (two) el.append(big, ...two.map((id) => h('div.half', h('div.hd', h('div.nm', { style: 'flex:1' }, R.TRINKETS[id].name), K.stamp(R.GRADES[R.grade(run, id)], { size: 17 })), h('p.say', { html: plain(textOf(run, { trinket: id })) }), uses(run, id) ? h('p.warn', uses(run, id)) : null)));
    else {
      const stamp = what.trinket && run ? K.stamp(R.GRADES[g], { size: 21, label: 'Grade ' + R.GRADES[g] }) : null; if (stamp) stamp.classList.add('grade');
      el.append(big, h('div.hd', title(one.name, low() ? 27 : 31, stamp ? max - 46 : max), stamp), h('p.say', { html: plain(textOf(run, what)) })); const hint = o.hint === false ? '' : hintOf(what); if (hint) el.append(h('p.hint', hint));
      if (what.trinket && run) { const t = R.TRINKETS[what.trinket], up = g < 3 ? gain(textOf(run, what), textOf(run, what, g + 1)) : ''; if (uses(run, what.trinket)) rest.append(h('p.warn', uses(run, what.trinket))); if (up) rest.append(h('p.next', h('i', R.GRADES[g + 1]), h('span', { html: plain(up) }))); else if (g > 2) rest.append(h('p.next', SAY.best)); void t; }
      if (what.mark && run) { const n = run.marks.filter((k) => k === what.mark).length; if (n) rest.append(h('p', n === run.marks.length ? SAY.all : put(SAY.of, { n, all: run.marks.length }))); }
      if (what.pocket) rest.append(h('p', (R.CONTRABAND[what.pocket] || {}).when === 'auto' ? SAY.alone : SAY.once));
    }
    if (two && UI.bondOf) el.append(UI.bondOf(run, two)); if (rest.childNodes.length) el.append(line(rest, 'l' + (what.trinket || what.mark || '')));
    const joke = !two && one.flavor ? h('p.joke', curly(one.flavor)) : null; if (joke) el.append(joke); leaf(el, 'index', { seed: 'card' + (what.trinket || what.mark || what.pocket || two.join()), line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); el.querySelectorAll('.say').forEach((q) => K.gloss(q)); el.querySelectorAll('.next span').forEach((q) => K.gloss(q, true));
    /* too much for the room there is: the joke goes, then the hint. A smaller picture is the last thing */
    if (o.room) requestAnimationFrame(() => { for (const q of [joke, el.querySelector('.hint')]) if (q && el.offsetHeight > o.room) q.remove(); if (el.offsetHeight > o.room) { const z = Math.max(72, ph - (el.offsetHeight - o.room)); big.style.setProperty('--pic', z + 'px'); big.style.setProperty('--k', z / ph); } }); return el;
  };

  // ---------------------------------------------------------------- somebody
  /* what: {foe, boss}. o.spec: the numbers of the fight, if there is one to come */
  function person(run, what, o) {
    const s = R.SUBJECTS[what.foe], solo = s.solo, boss = what.boss && !solo, w = (W.people || {})[what.foe] || {}, D = live(run) && run.duel.foe.subject === what.foe ? run.duel : null, F = D && D.foe, spec = o.spec || (F ? { os: F.os, bite: F.bite, hp: F.hp, rows: run.duel.size.rows } : null), ph = o.pic || (low() ? 108 : 150), P = (BT.Cine && BT.Cine.kit.palette(what.foe)) || {}, big = h('div.big', { style: `--pic:${ph}px` }, UI.el.snap ? UI.el.snap(what.foe, !!boss, Math.round(ph * 0.8), { rot: -0.03 }) : null); field(big, P.deep || NIGHT, 'who' + what.foe + (boss ? 1 : 0));
    const el = h('div.crd.leaf'), sp = boss && s.special, name = boss || what.foe === 'principal' ? s.boss : s.student, red = (when, q) => (q ? h('p.warn', `${when}: ${curly(/^(HOLD|GO|O's|X's)/.test(q) ? q : q[0].toLowerCase() + q.slice(1))}`) : null), worse = (q) => red(F && F.enraged ? SAY.now : SAY.half, q), hearts = (n) => `${n} ${n === 1 ? 'heart' : 'hearts'}`, max = Math.min(BT.Stage.view.W, 480) - 74;
    el.append(big, h('div.hd', K.words(name, { size: low() ? 27 : 31, max, color: K.C.ink, tag: 'h2' })), h('p.say', { html: plain(curly(s.twist.text)) })); if (solo && s.twist.more) el.append(worse(s.twist.more)); if (boss && s.twist.boss) el.append(red(SAY.lord, s.twist.boss));
    if (sp) el.append(h('p.hint', { style: 'margin-top:9px' }, SAY.then + ':'), h('p.say', { style: 'margin-top:0', html: plain(curly(sp.text)) }), worse(sp.worse) || '');
    const rest = h('div.rest'); if (spec) rest.append(h('p.facts', spec.rows ? h('span', put(SAY.size, { n: spec.rows })) : null, spec.os > 1.02 ? h('span', curly(R.pencilsText(spec.os)) + '.') : null, h('span', put(SAY.page, { n: hearts(spec.bite) })), spec.hp && !F ? h('span', put(SAY.health, { n: BT.util.fmt(spec.hp) }) + '.') : null)); if (w.who) rest.append(h('p.joke', { style: 'margin:0' }, curly(w.who))); el.append(line(rest, 'l' + what.foe));
    leaf(el, 'index', { seed: 'who' + what.foe, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); el.querySelectorAll('.say').forEach((q) => K.gloss(q)); return el;
  }
  const whoSheet = (run, what, o) => ask({ label: 'Who you are up against', back: null, cls: 'foe' }, (p, done) => {
    const make = () => UI.card(run, what, o), box = h('div.scroll', { style: 'min-height:0;margin:0 -6px;padding:4px 6px 6px' }, make()); if (UI.face) UI.face.later(what.foe, !!what.boss, () => { if (box.isConnected) box.replaceChildren(make()); }); p.append(h('div.grab', { 'aria-hidden': 'true' }), box, h('div.foot', button(SAY.close, () => done(null), { kind: 'night', first: true })));
  });
  UI.foe = (run) => { const F = run.duel.foe; if (UI.photo) try { UI.photo(F.subject, F.boss, 'smug'); } catch (e) { /* then it is a shape against the light */ } return whoSheet(run, { foe: F.subject, boss: F.boss }); };
  /* somebody in a room on the map */
  UI.who = (run, node) => { let spec = null; try { spec = R.pageSpec(run, node); } catch (e) { /* no numbers yet */ } return whoSheet(run, { foe: node.foe, boss: node.kind === 'boss' }, { spec }); };

  // ================================================================ the bag
  /* why it cannot be used just now, or '' */
  function whyNot(run, what) {
    if (what.pocket) { const q = (R.CONTRABAND || {})[what.pocket] || {}; if (q.when === 'auto') return SAY.alone; const t = R.pocketTargets(run, what.pocket); return t && t.length ? '' : live(run) ? SAY.nowhere : q.when === 'any' ? SAY.fine : SAY.later; }
    const D = run.duel, id = what.trinket; if (!live(run)) return SAY.later; if (D.disabled.includes(id)) return SAY.gone; if (!D.charges[id]) return put(SAY.used, { per: R.TRINKETS[id].per }); return R.targets(run, id).length ? '' : SAY.nowhere;
  }
  const usable = (what) => !!(what.pocket ? (R.CONTRABAND[what.pocket] || {}).when !== 'auto' : what.trinket && R.TRINKETS[what.trinket].kind === 'gadget');
  const sameThing = (a, b) => !!a && !!b && (a.trinket || (a.ids || [])[0] || '') === (b.trinket || (b.ids || [])[0] || '') && (a.mark || '') === (b.mark || '') && (a.pocket || '') === (b.pocket || '');
  UI.bag = (run, o = {}) => ask({ full: true, label: SAY.title, back: null, cls: 'bag' }, (p, done) => {
    const V = BT.Stage.view, small = low(), fight = fighting(run), calmNow = !fight && !!o.on && /^(map|page|desk|stall|study)$/.test(R.phase(run)), purse = h('div.purse'), five = h('div.five', { role: 'listbox', 'aria-label': SAY.things }), eight = h('div.eight', { role: 'listbox', 'aria-label': SAY.marks }), two = h('div.two', { role: 'listbox', 'aria-label': SAY.pockets }), box = h('div.lay.scroll'), foot = h('div.foot');
    let now = null, list = [], pair = null, first = null, busy = false, due = [], busy1 = false;
    /* the small pictures come one after the other, so that the bag is open at once */
    const soon = (make) => { const el = h('span', { style: 'display:grid;place-items:center' }); due.push(() => { if (el.isConnected || !el.done) el.append(make()); el.done = 1; }); if (!busy1) { busy1 = true; const go = () => { const end = performance.now() + 6; while (due.length && performance.now() < end) due.shift()(); if (due.length && p.isConnected) requestAnimationFrame(go); else busy1 = false; }; requestAnimationFrame(go); } return el; };
    const heart = () => UI.el.heart(24), tell = (ev) => { if (ev && ev.length && o.on) o.on(ev); };
    function money() { purse.replaceChildren(...[K.word(SAY.title, { size: small ? 27 : 33, max: 190, color: CREAM, tag: 'h2' }), h('span', { 'aria-label': `${run.hearts} hearts` }, heart(), run.hearts), h('span', { 'aria-label': `${run.candy} candy` }, K.candy(20), run.candy), run.tape ? h('span', { 'aria-label': `${run.tape} tape` }, art('tape') ? pic('tape', 25) : null, run.tape) : null].filter(Boolean)); }
    const tile = (b, on, col) => { const old = b.querySelector(':scope > .skin'); if (old) old.remove(); if (col) K.paper(b, { fill: col, seed: b.dataset.k, jitter: 2, w: [1, 3] }); else if (on) K.paper(b, { fill: '#f7f1e3', seed: b.dataset.k, jitter: 2.4, w: [1, 3] }); };
    const thread = (b) => K.attach(b, (g, w, hh, s) => { g.strokeStyle = ASLEEP; g.lineWidth = 2; g.lineCap = 'round'; g.setLineDash([6, 7]); g.lineDashOffset = s % 9; g.strokeRect(6, 7, w - 12, hh - 14); }, { bleed: 0, seed: 'thread' + b.dataset.k });
    function item(what, k, inside, label) { const b = h('button.it', { role: 'option', 'data-k': k, 'data-id': what.trinket || (what.ids || [])[0] || what.mark || what.pocket, 'aria-selected': 'false', 'aria-label': label, onclick: () => pick(what) }, inside); list.push({ what, b }); return b; }
    function shelves() {
      list = []; due = []; const S = slots(run), room = R.spots ? R.spots(run) : S, n = Math.max(room.length, S.length, 1), many = Math.max(run.pocketMax || 2, run.pockets.length), z = Math.min(small ? 42 : 48, (V.W - 42) / (n + many) - 5); p.style.setProperty('--n', n); p.style.setProperty('--q', many); p.style.setProperty('--h', Math.round(z + 10) + 'px');
      five.replaceChildren(...room.map((s, i) => { if (!s || !s.ids) { const e = h('span.it', { 'data-k': 'e' + i, 'aria-hidden': 'true' }); if (s && s.gum) e.append(h('span', { style: 'font:16px/1 Pencil;color:#ff8fa3' }, 'gum')); thread(e); return e; } if (s.shut) return h('span.it', { 'data-k': 'e' + i }, UI.el.kit('shoebox', z)); const w = s.ids.length > 1 ? { ids: s.ids } : { trinket: s.ids[0] }; return item(w, 't' + s.ids.join(), [soon(() => picture(w, z)), s.ids.length < 2 ? h('i.gr', R.GRADES[R.grade(run, s.ids[0])]) : null], s.ids.map((id) => `${R.TRINKETS[id].name}, grade ${R.GRADES[R.grade(run, id)]}`).join(' and ')); }));
      const m = Math.min(small ? 38 : 46, (V.W - 28 - 35) / run.marks.length), order = run.marks.slice().sort((a, b) => (a === 'x') - (b === 'x')); eight.style.setProperty('--n', order.length); p.style.setProperty('--m', Math.round(m) + 'px'); eight.replaceChildren(...order.map((k, i) => item({ mark: k }, 'm' + i, soon(() => K.mark(k, Math.round(m * 0.84))), R.MARKS[k].name)));
      const ps = Array.from({ length: many }, (_, i) => run.pockets[i]); two.replaceChildren(...ps.map((id, i) => { if (!id) { const e = h('span.it', { 'data-k': 'p' + i, 'aria-hidden': 'true' }); thread(e); return e; } return item({ pocket: id }, 'p' + i + id, soon(() => picture({ pocket: id }, z - 2)), (R.CONTRABAND[id] || {}).name); })); paint();
    }
    /* what is up stands on paper, everything else on the dark. A mark is on paper anyway */
    function paint() { let done1 = false; list.forEach((q) => { const on = !done1 && sameThing(q.what, now); if (on && q.what.mark) done1 = true; q.b.setAttribute('aria-selected', on); const special = q.what.mark && q.what.mark !== 'x', want = q.what.mark ? (on ? '#fffaf0' : special ? '#e2d8e2' : '#8d8194') : on ? 'on' : ''; if (q.look !== want) { q.look = want; tile(q.b, on, q.what.mark ? want : null); } if (pair) { const id = q.what.trinket, ok = id && (!first ? run.trinkets.some((b) => b !== id && R.canTape(run, id, b)) : id !== first && R.canTape(run, first, id)); q.b.classList.toggle('may', !!ok); q.b.classList.toggle('no', !ok && !(id && id === first)); } else q.b.classList.remove('may', 'no'); }); p.closest('.layer').classList.toggle('pairing', !!pair); }
    function show(what, quiet) {
      now = what; paint(); if (!what) { box.replaceChildren(h('p.none', SAY.none)); acts([]); return; }
      const spent = !!(what.trinket && fight && BT.Hud && BT.Hud.used && BT.Hud.used(run, what.trinket)), body = box.clientHeight || V.H - (small ? 250 : 330), c = UI.card(run, what, { spent, on: (q) => pick(q), room: body - (sells(what) || uses1(what) ? (small ? 60 : 72) : 12) }); if (!quiet) c.classList.add('bump'); box.replaceChildren(c, row); box.scrollTop = 0; buttons(what); if (!quiet) UI.live((what.ids ? what.ids.map((id) => ({ trinket: id })) : [what]).map((q) => `${thingOf(q).name}. ${textOf(run, q)}`).join(' '));
      let x0 = null; c.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); c.addEventListener('pointerup', (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > 46) step(d < 0 ? 1 : -1); });
    }
    const row = h('div.acts'), acts = (l) => row.replaceChildren(...l.filter(Boolean)), sells = (what) => calmNow && !!(what.trinket || what.ids) && R.canSell(run, what.trinket || what.ids[0]), uses1 = (what) => !o.look && ((what.ids || [what.trinket]).some((id) => id && R.TRINKETS[id].kind === 'gadget' && fight) || (!!what.pocket && usable(what)));
    function buttons(what) {
      const l = []; if (!o.look) { for (const id of what.ids || (what.trinket ? [what.trinket] : [])) if (R.TRINKETS[id].kind === 'gadget' && fight) { const no = whyNot(run, { trinket: id }); l.push(button(what.ids ? R.TRINKETS[id].name : SAY.use, () => done({ kind: 'use', id }), { kind: 'plain', disabled: !!no, sub: no || null, first: true, seed: 'use' + id })); } if (what.pocket && usable(what)) { const no = whyNot(run, what); l.push(button(SAY.use, () => eat(what.pocket), { kind: 'plain', disabled: !!no, sub: no || null, first: true, seed: 'usepocket' })); } }
      if (sells(what)) { const id = what.trinket || what.ids[0], n = `${R.priceOf(run, id)} candy`; l.push(button(SAY.sell, () => { const t0 = performance.now(); sfx('card_hover'); acts([button(SAY.keep, () => buttons(what), { kind: 'plain', first: true, seed: 'keep' }), button(SAY.sell, () => { if (performance.now() - t0 > 450) sell(what); }, { kind: 'hot', sub: n, seed: 'sold', id: 'ok' })]); }, { kind: 'plain', sub: n, seed: 'sell', id: 'sell' })); }
      if (calmNow && what.trinket && run.tape > 0 && run.trinkets.some((b) => R.canTape(run, what.trinket, b))) l.push(button(SAY.tape, () => begin(what.trinket), { kind: 'plain', seed: 'tape', id: 'tape' }));
      if (calmNow && (what.trinket || what.ids) && R.spots(run).filter((q) => q && q.ids && !q.shut).length > 1) l.push(button(SAY.move, () => over(what), { kind: 'plain', sub: SAY.right, seed: 'move', id: 'move' })); acts(l);
    }
    function pick(what) { if (busy) return; if (pair) { choose(what); return; } if (sameThing(what, now)) return; sfx('paper_slide'); show(what); }
    function step(d) { if (pair || list.length < 2) return; const uniq = list.filter((q, i) => list.findIndex((z) => sameThing(z.what, q.what)) === i), i = uniq.findIndex((q) => sameThing(q.what, now)); pick(uniq[(i + d + uniq.length) % uniq.length].what); }
    /* between two fights it is used right here. In a fight somebody still has to say where */
    function eat(id) { if (fight) { done({ kind: 'pocket', id }); return; } const ev = R.usePocket(run, id, null); if (!ev.length) { sfx('deny'); return; } sfx('pocket_' + id); tell(ev); refresh(); }
    function refresh(what) { money(); shelves(); const keep = what || (list.some((q) => sameThing(q.what, now)) ? now : list.length ? list[0].what : null); show(keep); }
    async function sell(what) { if (busy) return; busy = true; const id = what.trinket || what.ids[0], n = R.priceOf(run, id), q = list.find((z) => sameThing(z.what, what)), ev = R.sell(run, id); if (!ev.length) { busy = false; sfx('deny'); return; } sfx('sell', { step: n }); if (q && !calm()) { q.b.style.transition = 'transform .26s cubic-bezier(.5,0,.9,.6)'; q.b.style.transform = `translate(${V.W * 0.6}px,-90px) rotate(60deg) scale(.6)`; await sleep(240); } sfx('candy_spill'); tell(ev); busy = false; now = null; refresh(); }

    /* one place to the right, and from the end to the front. The Photocopier does what lies to its right */
    function over(what) { if (busy) return; const id = what.trinket || what.ids[0], L = R.spots(run).filter((q) => q && q.ids).map((q) => q.ids), i = L.findIndex((q) => q.includes(id)); if (!R.shift(run, id, i + 1 < L.length ? i + 1 : 0)) { sfx('deny'); return; } sfx('paper_slide'); if (o.on) o.on([{ t: 'tidy', id }]); refresh(what); }

    // ---- the roll of tape: first one, then the other, for good
    function begin(id) { pair = true; first = id || null; now = id ? { trinket: id } : null; sfx('tape_pull', { vol: 0.5 }); paint(); box.replaceChildren(h('p.none', first ? SAY.what : SAY.which)); foot.replaceChildren(button(SAY.no, stop, { kind: 'night', first: true, seed: 'close', id: 'no' })); }
    function stop() { pair = first = null; foot.replaceChildren(way()); refresh(); }
    function choose(what) {
      const id = what.trinket; if (!id || id === first) { sfx('deny'); return; } if (!first) { if (!run.trinkets.some((b) => b !== id && R.canTape(run, id, b))) { sfx('deny'); return; } first = id; now = { trinket: id }; sfx('paper_lift'); paint(); box.replaceChildren(h('p.none', SAY.what)); return; } if (!R.canTape(run, first, id)) { sfx('deny'); return; }
      const c = h('div.crd.leaf', h('div.big', { style: `--pic:${small ? 104 : 140}px` }, h('span', { style: 'display:flex;gap:18px' }, pic(first, small ? 74 : 100), pic(id, small ? 74 : 100))), h('p.say', `${R.TRINKETS[first].name} and ${R.TRINKETS[id].name}.`), about1(first, id), h('p.hint', SAY.good)); field(c.querySelector('.big'), NIGHT, 'pair'); leaf(c, 'index', { seed: 'pair' + first + id, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); c.classList.add('bump'); sfx('paper_slide'); acts([button(SAY.yes, () => tape(first, id), { first: true, seed: 'yes', id: 'ok' })]); box.replaceChildren(c, row);
    }
    /* what each of them is about, in its own lettering: whoever looks sees for himself whether they share a word. What comes of it is only said when it has been found before */
    function about1(a, b) {
      if (!R.keysOf || !UI.keyword) return null; const was = R.synergyOf(a, b, run), old = was && (UI.meta.get().synergies || []).includes(was), row = (id) => { const l = R.keysOf(id, R.grade(run, id)); return l.length ? h('p.keys1', h('span', R.TRINKETS[id].name + ':'), l.map((k) => UI.keyword(k))) : null; };
      const g = Math.min(R.grade(run, a), R.grade(run, b)); return h('div', row(a), row(b), old ? h('p.keys1.old', h('b', W.synergies[was].name + ': '), h('span', { html: plain(curly(R.synergyText(was, g))) })) : null);
    }
    async function tape(a, b) {
      if (busy) return; const ev = R.tapeUp(run, a, b); if (!ev.length) { sfx('deny'); return; } busy = true; tell(ev); const z = small ? 96 : 124, one = h('span', { style: `margin:${-z / 2}px;transition:transform .2s cubic-bezier(.6,0,.9,.7);transform:translateX(-86px)` }, pic(a, z)), other = h('span', { style: `margin:${-z / 2}px;transition:transform .2s cubic-bezier(.6,0,.9,.7);transform:translateX(86px)` }, pic(b, z)), st = h('div.tapes', one, other); foot.replaceChildren(); box.replaceChildren(st);
      if (!calm()) { await sleep(160); one.style.transform = `translateX(-${z * 0.2}px) rotate(-8deg)`; other.style.transform = `translateX(${z * 0.2}px) rotate(7deg)`; await sleep(190); sfx('land', { pitch: 5 }); sfx('tape_pull'); await sleep(330); } const both = slot([a, b], z * 1.24, { splash: false }); both.style.marginLeft = both.style.marginTop = -z * 0.62 + 'px'; st.replaceChildren(both); both.classList.add('bump'); sfx('tape_press'); if (navigator.vibrate && !calm()) navigator.vibrate([12, 40, 24]); await sleep(150); sfx('taped'); await sleep(R.synergyOf && R.synergyOf(a, b, run) ? 240 : 620); if (UI.found) await UI.found(run);
      busy = false; pair = first = null; foot.replaceChildren(way()); now = null; refresh({ ids: [a, b] });
    }
    const way = () => button(SAY.close, () => done(null), { kind: 'night', first: true, seed: 'close', id: 'leave', sound: 'case_zip' }); sfx('case_zip', { pitch: 3 });
    p.append(purse, h('div.own', h('div', h('p.lb', SAY.things), five), h('div', h('p.lb', SAY.pockets), two)), h('p.lb', SAY.marks), eight, box, foot); foot.append(way()); money(); shelves();
    const at = o.at && (o.at.trinket || o.at.mark || o.at.pocket || o.at.ids) ? list.find((q) => sameThing(q.what, o.at) || (o.at.trinket && (q.what.ids || []).includes(o.at.trinket))) : null; if (o.tape && run.tape > 0) begin(null); else show(at ? at.what : list.length ? list[0].what : null, true);
    requestAnimationFrame(() => { if (box.isConnected && now && !pair) show(now, true); });      // now it is known how much room there is
  });
  UI.case = (run, o = {}) => UI.bag(run, o);
  UI.thing = (run, at = {}, o = {}) => UI.bag(run, Object.assign({}, o, { at, look: o.canUse === false }));

  // ================================================================ in the middle of a fight
  const theirs = (kind, z) => { const D = K.dpr(), c = BT.Ink.canvas(z * D, z * D), g = c.getContext('2d'); g.scale(D, D); g.translate(z / 2, z / 2); BT.Marks.o(g, z * 0.94, { kind }); c.style.width = c.style.height = z + 'px'; return c; };      // an O of theirs that is somebody
  let small1 = null, shut = { key: '', t: -9e9 }; const keyOf = (q) => JSON.stringify(q);
  function hush(quick, touched) { const e = small1; small1 = null; if (!e) return; if (!touched) UI.shutAt = performance.now(); clearTimeout(e.timer); shut = { key: e.key, t: performance.now() }; if (quick || calm()) e.remove(); else { e.classList.add('gone'); setTimeout(() => e.remove(), 140); } }
  UI.peek = (run, what, o = {}) => {
    if (!run || !live(run) || UI.open) return null; const key = keyOf(what); if (shut.key === key && performance.now() - shut.t < 420) { shut.t = -9e9; return null; } hush(true); const V = BT.Stage.view, P = BT.Board.where();
    const ids = what.trinket && R.pairOf(run, what.trinket), can = o.use !== false && usable(what) && !whyNot(run, what), body = (q) => { if (q.text) return h('div', h('span.nn', q.name), h('span.ts', { html: plain(q.text) })); const t = thingOf(q); return h('div', h('span.nn', { style: (t.name || '').length > 16 ? 'font-size:17px' : null }, q.foe ? R.SUBJECTS[q.foe].twist.name : t.name + (q.trinket && R.grade(run, q.trinket) ? ' ' + R.GRADES[R.grade(run, q.trinket)] : '')), h('span.ts', { html: plain(q.foe ? curly(R.SUBJECTS[q.foe].twist.text) : textOf(run, q)) }), q.trinket && R.TRINKETS[q.trinket].kind === 'gadget' && !can ? h('span.ts.no1', whyNot(run, q)) : null); };
    const list = what.marks ? what.marks.map((k) => ({ mark: k })) : ids ? ids.map((id) => ({ trinket: id })) : [what], syn = ids && UI.keyword && R.synergies ? R.synergies(run).find((q) => q.pair.includes(what.trinket)) : null, el = h('div.peek' + (ids ? '.two' : can ? '.can' : what.text ? '.said' : ''), { role: 'status' }, list.map((q) => [q.text ? null : h('span.pp', q.foe ? theirs(q.o, 50) : picture(q, list.length > 1 ? 40 : 50)), body(q)]).flat(), syn ? h('p.syn', UI.keyword(syn.id), h('span', { html: plain(curly(R.synergyText(syn.id, syn.g))) })) : null, can ? button(SAY.use, () => { const a = what.pocket ? { kind: 'pocket', id: what.pocket } : { kind: 'use', id: what.trinket }; hush(true); if (UI.onPeek) UI.onPeek.use(a); }, { kind: 'dark', cls: 'useit', seed: 'peekuse' }) : null);
    K.paper(el, { fill: '#fffaf0', seed: key, jitter: 3 }); const w = Math.min(V.W, 480) - 16; el.querySelectorAll('.ts, .syn > span').forEach((q) => K.gloss(q, true)); Object.assign(el.style, { left: (V.W - w) / 2 + 'px', width: w + 'px', bottom: V.H - (P.y - P.h / 2) - 7 + 'px' }); el.key = key; UI.mount().append(el); small1 = el; sfx('paper_slide', { vol: 0.6 }); const words = el.textContent; UI.live(words); if (!can) el.timer = setTimeout(() => { if (small1 === el) hush(); }, Math.max(3200, 1400 + words.length * 48));      // what can be used waits for the thumb
    /* the click that belongs to the finger which has brought it here is not meant for it */
    el.addEventListener('pointerdown', () => { el.mine = true; }, true); el.addEventListener('click', (e) => { if (!el.mine && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
    el.addEventListener('click', (e) => { if (e.target.closest('button')) return; hush(true); if (UI.onPeek && !what.text) UI.onPeek.more(what); }); return el;
  };
  UI.peek.hush = hush; Object.defineProperty(UI.peek, 'on', { get: () => !!small1 });
  /* the next touch puts it away, wherever it lands, and does its own work all the same */
  document.addEventListener('pointerdown', (e) => { if (small1 && !small1.contains(e.target)) hush(false, true); }, true);
  UI.card.gain = gain; UI.card.whyNot = whyNot;
})(window.BT = window.BT || {});
