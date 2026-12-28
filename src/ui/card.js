/* TIC TAC GO: what you look at when you want to know something. One card for everything there is, the bag it all lies in, and the small card above the page.

     UI.card(run, what, o)     -> an element. what: {trinket: id} {ids: [two that are taped]} {mark: kind} {pocket: id} {kit: id} {foe: id, boss}
                                  A big picture, a name, one sentence. Under it, quiet: what the next grade would change. Two that are taped also say what they do together (UI.bondOf). What you brought from home says where it stands now (R.KITS[id].now).
                                  o: pic (how high the picture is), room (pixels it may take, or somebody to ask once it hangs: jokes go first), wide (how wide it is going to be, if that is not a phone held upright), on(what) somebody has touched one of the small pictures, spec (R.pageSpec, for a person)
     UI.bag(run, {on, at, tape, look})   -> {kind: 'use' | 'pocket', id} | null      everything you have, and the card of one of them. at: which one. on(events): somebody who writes down what is sold, taped or eaten
                                  tape: it opens with the roll in your hand, and whoever puts it away is back where he came from. look: nothing can be used from here. UI.case and UI.thing are the same place
     UI.foe(run) UI.who(run, node)   -> null      who you are up against, or who waits in a room of the map, on the same card
     UI.peek(run, what)        a tap in the middle of a fight: the same words, small, above the page. The panel stays free. Nothing stops for it, the next touch puts it away, and what
                                  can be used from it stays until then. what: as above, or {marks: [kinds]} what comes next, or {name, text} (what HOLD and GO are about to do, Hud.tell).
                                  {foe: id, o: kind} an O of theirs that is somebody. UI.onPeek = {use(action), more(what)}: what comes of it is the director's. UI.peek.hush() it goes
                                  o: {use: false} without its button, {hover: true} a mouse only rests on the thing: nothing is heard or said, no mouse can land on it, and the click that follows opens the ordinary one. It never takes the
                                  place of one that somebody has asked for (then null comes back). UI.peek.hovers: the one that is there is of that sort. Across it lies at the foot of their picture, never on the page or on a button
   The strip at the top of the bag is what you brought from home, with its number: nobody has to tap anything to see it.
   Its words are in R.WORDS (glossary, contraband ...), the few of its own are in SAY and can be replaced by R.WORDS.bag. */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, R = BT.Rules, { h, ask } = UI, { button, head, slot, slots, leaf } = UI.el, { sfx, calm, sleep } = UI.fx, { plain } = UI.words, { canvas } = BT.Ink;
  const W = R.WORDS || {}, curly = (s) => (W.curly ? W.curly(s || '') : s || ''), art = (id) => !!(BT.IconArt && BT.IconArt[id]), pic = (id, size, o) => K.pic(id, size, o), low = () => (BT.Stage.ui.side ? BT.Stage.ui.short : BT.Stage.ui.H < 720), tallest = () => (BT.Stage.ui.side ? BT.Stage.ui.short ? 112 : 220 : low() ? 104 : 150);      // how high the picture on a card is
  const SAY = Object.assign({ title: 'Your bag', kit: 'What you brought', things: 'Knickknacks', marks: 'Pencil case', pockets: 'Pockets', best: 'It does not get better than this.', of: '{n} of your {all} marks', once: 'Works once, then it is gone.', alone: 'It works by itself.',
    sell: 'Sell', keep: 'Keep it', tape: 'Tape', move: 'Move', right: 'to the right', use: 'Use it', close: 'Close', what: 'Tape it to what?', which: 'Tape which two?', good: 'Two things, one slot. For good.', read: 'Tap one to read it. Tap it again to put it back.', back: 'Tap it again to put it back.', back2: 'Tap one again to put it back.', stuck: 'Those two are taped already.', no: 'Not now', noSub: 'keep the tape', yes: 'Tape them', yesSub: 'for good', under: 'more', none: 'Nothing in here yet.', more: 'There is room for one more.', later: 'Save it for class.', fine: 'Nothing hurts right now.', all: 'All of your marks, so far.', nowhere: 'Nothing to use it on yet.', gone: 'The principal has it.',
    used: 'used up for this {per}', left: '{n} left this {per}', page: "Three O's cost you {n}.", size: '{n} by {n} squares.', health: '{n} health', then: 'And now and then', lord: 'As a boss', half: 'From half health on', now: 'And now' }, W.bag), put = (s, v) => (W.put ? W.put(s, v) : s);
  const SHADE = '#dacdb4', QUIET = '#a398ab', ASLEEP = '#3b3444', CREAM = '#fffaf0';

  UI.css(`
    .crd { position: relative; color: var(--ink); padding: 9px 18px 15px; display: flex; flex-direction: column; touch-action: pan-y; }
    .crd .big { position: relative; height: var(--pic, 132px); margin: 3px -3px 11px; display: grid; place-items: center; flex: none; }
    .crd .big > :not(.skin) { position: relative; z-index: 1; } .crd .big > .icon, .crd .big > .photo { transform: scale(var(--k, 1)); }
    .crd .photo { position: relative; display: grid; } .crd .photo > i { position: absolute; inset: 5% -5% -5% 4%; background: ${SHADE}; transform: rotate(-1.7deg); } .crd .photo > canvas { position: relative; }
    .crd .big.both { display: flex; justify-content: space-evenly; align-items: center; } .crd .big > .tiny1 { transform: scale(var(--k, 1)) rotate(2deg); }
    .crd .hd { display: flex; align-items: flex-start; gap: 10px; min-height: 34px; } .crd .hd h2 { flex: 1; min-width: 0; } .crd .hd .words { display: grid; gap: 3px; } .crd .word > .swiped { display: inline-block; }
    .crd .grade { flex: none; margin: -7px -3px -8px 0; transform: rotate(8deg); }
    .crd .say { font-size: 20px; line-height: 1.2; margin-top: 5px; text-wrap: pretty; } .crd .say b { font-family: Thick; color: #c4300f; }
    .crd .half { margin-top: 9px; } .crd .half .hd { min-height: 0; align-items: center; } .crd .half .stamp { margin: -6px -3px -6px 0; } .crd .half .nm { font: 21px/1.1 Thick; } .crd .half .say { font-size: 18px; margin-top: 2px; }
    /* the two somebody wants to tape, one under the other, each with its picture beside its words */
    .crd .one1 { position: relative; display: grid; grid-template-columns: var(--z, 64px) minmax(0, 1fr); gap: 0 13px; padding: 9px 0 11px; } .crd .one1 + .one1 { border-top: 0; padding-top: 14px; } .crd .one1 > .icon { margin-top: 2px !important; justify-self: center; } .crd .one1 .nm { font: 21px/1.1 Thick; } .crd .one1 .hd { min-height: 0; align-items: center; } .crd .one1 .say { font-size: 18.5px; line-height: 1.17; margin-top: 3px; } .crd .one1 .hint { font-size: 16.5px; line-height: 1.13; margin-top: 2px; }
    @media (min-height: 760px) { .crd .one1 .say { font-size: 20px; } .crd .one1 .nm { font-size: 23px; } .crd .one1 .hint { font-size: 17.5px; } }
    .crd .one1 .stamp { margin: -6px -4px -6px 0; } .crd .known { margin-top: 2px; } .crd .known .bondof { margin-top: 2px; }
    .crd .hint { font-size: 17px; line-height: 1.16; margin-top: 4px; color: #55483f; text-wrap: pretty; }
    .crd .rest { display: grid; gap: 7px; margin-top: 11px; padding-top: 10px; position: relative; font-size: 17px; line-height: 1.12; color: #55483f; }
    .crd .rest > .skin { height: 6px; } .crd .rest p { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 14px; min-height: 28px; } .crd .rest b { font-family: Thick; color: var(--ink); }
    .crd .next { gap: 3px 9px !important; flex-wrap: nowrap !important; align-items: baseline !important; } .crd .next i { font: 19px/1 Thick; color: #c8201a; }
    .crd .now1 { font-size: 19px; color: var(--ink); min-height: 0 !important; }
    .crd .joke { font-style: italic; font-size: 16px; line-height: 1.16; color: #6d5f55; margin-top: 12px; } .crd .warn { font: 19px/1.12 Hand; color: #c4300f; }
    .crd.bump { animation: bump .2s var(--slap); }

    .bag.full { background: #17121c; } .bag .panel { gap: 0; padding-left: 14px; padding-right: 14px; } .bag .purse { display: flex; align-items: center; gap: 14px; flex: none; min-height: 42px; margin-bottom: 4px; } .bag .purse h2 { flex: 1; }
    .bag .purse span { display: inline-flex; align-items: center; gap: 4px; font: 21px/1 Thick; color: ${CREAM}; }
    .bag .purse small { font: 16px/1 Pencil; color: ${QUIET}; margin: 4px 0 0 -3px; }
    .bag .lb { font: 16px/1 Pencil; color: ${QUIET}; margin: 8px 2px 7px; white-space: nowrap; }
    .bag .own { display: flex; gap: 14px; } .bag .own > div:first-child { flex: var(--n, 5); min-width: 0; } .bag .own > div + div { flex: var(--q, 2); min-width: 0; } .bag .five, .bag .eight, .bag .two { display: grid; gap: 3px; } .bag .five { grid-template-columns: repeat(var(--n, 5), 1fr); } .bag .eight { grid-template-columns: repeat(var(--n, 8), 1fr); gap: 5px; } .bag .two { grid-template-columns: repeat(var(--q, 2), 1fr); }
    .bag .it { position: relative; display: grid; place-items: center; min-width: 0; height: var(--h, 66px); transition: transform .14s var(--slap); } .bag .it > :not(.skin) { position: relative; z-index: 1; } .bag .eight .it { height: var(--m, 46px); }
    .bag .it[aria-selected=true] { transform: scale(1.05) rotate(-2deg); z-index: 2; } .bag .it:active { transform: scale(.93); }
    .bag .it .gr { position: absolute !important; right: 1px; bottom: 0; background: ${CREAM}; color: #c8201a; font: 16px/1 Thick; padding: 2px 4px 3px; transform: rotate(-4deg); z-index: 2 !important; }
    .bag .it .tp { position: absolute !important; left: -9px; top: -7px; width: 38px; height: 38px; z-index: 3 !important; pointer-events: none; }
    .bag .lead { display: none; color: ${CREAM}; text-align: center; padding: 9px 2px 1px; } .bag.pairing .lead { display: block; } .bag .lead b { display: block; font: 22px/1.1 Thick; } .bag .lead span { font: 17px/1.15 Pencil; color: #c9bfcd; } .bag.pairing .eight, .bag.pairing .lb.mk, .bag.pairing .home1 { display: none; }
    .bag .it.kit1 { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px; width: 100%; height: auto; min-height: 48px; padding: 3px 10px 4px 6px; text-align: left; justify-items: start; color: ${CREAM}; } .bag .it.kit1[aria-selected=true] { transform: none; color: var(--ink); }
    .bag .kw1 { display: grid; gap: 2px; min-width: 0; } .bag .kw1 b { font: 19px/1.05 Thick; } .bag .kw1 > span { font: 17px/1.12 Pencil; color: #d6cbd9; text-wrap: pretty; } .bag .kit1[aria-selected=true] .kw1 > span { color: #55483f; }
    .bag.pairing .it.no { opacity: .28; } .bag.pairing .it.may { animation: may .5s ease-in-out infinite alternate; } @keyframes may { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
    .bag .hold1 { position: relative; flex: 1; min-height: 0; margin: 10px -14px 0; display: flex; flex-direction: column; } .bag .lay { flex: 1; min-height: 0; padding: 4px 14px 8px; display: flex; flex-direction: column; gap: 12px; }
    /* there is more of it further down: the paper is cut off by the edge, and a tab says so until one is there */
    .bag .more1 { position: absolute; left: 50%; bottom: -3px; width: 86px; margin-left: -43px; height: 29px; display: none; align-items: center; justify-content: center; gap: 5px; color: ${CREAM}; font: 17px/1 Pencil; pointer-events: none; z-index: 4; } .bag .more1 > :not(.skin) { position: relative; z-index: 1; } .bag .more1 .sign { transform: rotate(90deg); } .bag .hold1.under .more1 { display: flex; }
    .bag .acts { display: flex; gap: 10px; flex: none; } .bag .acts > .btn { flex: 1; min-height: 54px; padding-left: 6px; padding-right: 10px; } .bag .acts > [data-id=move] .s { white-space: nowrap; } .bag .acts:empty { display: none; }
    .bag .foot { margin-top: 0; padding-top: 6px; } .bag.pairing .foot > .btn { flex: 1; } .bag.pairing .foot > .btn + .btn { flex: 1.45; } .btn.night { color: ${CREAM}; }
    .boxed1 { position: relative; display: block; } .boxed1 > * { position: absolute; left: 0; top: 0; } .boxed1 > :first-child { left: 7%; top: -3%; }
    .bag .none { color: ${CREAM}; font: 25px/1.15 Thick; padding: 34px 6px; text-align: center; }
    .crd .keys1 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 9px; font: 18px/1.25 Pencil; margin-top: 6px; } .crd .keys1 .kwd { font-size: 20px; } .crd .keys1.old { display: block; } .crd .keys1 b { font-family: Thick; }
    .bag .tapes { height: 190px; position: relative; } .bag .tapes > * { position: absolute; left: 50%; top: 50%; }

    .foe .crd .kd, .foe .crd .rest .kd { color: #6d5f55; } .foe .panel { gap: 10px; } .foe .crd .facts { gap: 4px 16px; }

    /* ---- it lies across: two halves. What you carry on the left, the paper about one of them as high as the glass on the right */
    .bag .carry { display: contents; } .side .bag .carry { display: grid; grid-column: 1; grid-row: 1; grid-template-columns: minmax(0, 1fr) auto; grid-auto-rows: max-content; align-content: start; min-height: 0; } .side .bag .carry > * { grid-column: 1 / -1; }
    .side .bag .panel { display: grid; grid-template-columns: var(--left) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; column-gap: var(--gap); row-gap: 14px; padding: calc(26px + var(--safe-top)) calc(var(--pad) + var(--safe-right)) calc(26px + var(--safe-bottom)) calc(var(--pad) + var(--safe-left)); }
    .side .bag .hold1 { grid-column: 2; grid-row: 1 / span 2; margin: 0 -14px; } .side .bag.acting .hold1, .side .bag.pairing .hold1 { grid-row: 1; } .side .bag .acts { grid-column: 2; grid-row: 2; } .side .bag .foot { grid-column: 1; grid-row: 2; padding: 0; } .side .bag.pairing .foot { grid-column: 2; } .side .bag.pairing .carry { grid-row: 1 / span 2; } .side .bag .acts > .btn, .side .bag .foot > .btn { min-height: 62px; }
    .side .lefty .bag .panel { grid-template-columns: minmax(0, 1fr) var(--left); } .side .lefty .bag .carry, .side .lefty .bag .foot { grid-column: 2; } .side .lefty .bag .hold1, .side .lefty .bag .acts, .side .lefty .bag.pairing .foot { grid-column: 1; }
    .side .bag .own { display: contents; } .side .bag .own > div:first-child { grid-column: 1 / -1; } .side .bag .own > div + div { grid-column: 2; grid-row: 4 / span 2; margin-left: 14px; } .side .bag .eight { grid-column: 1; grid-row: 5; align-self: start; } .side .bag .lb.mk { grid-column: 1; grid-row: 4; } .side .bag .home1 { grid-row: 2; } .side .bag .own > div:first-child { grid-row: 3; } .side .bag .lead { grid-row: 6; }
    .side .bag.pairing .lb.mk { display: none; } .side .bag.pairing .own > div + div { grid-column: 1; margin-left: 0; } .side .bag .two { grid-template-columns: repeat(var(--q, 2), var(--pw, 60px)); } .side .bag .two .it { height: calc(var(--m) * 2 + 5px); } .side .bag .lay { padding-bottom: 8px; } .side .bag .more1 { bottom: 3px; }
    .side .bag .lay > .crd { min-height: 100%; flex: none; } .side .bag .carry .purse { margin-bottom: 12px; } .side .bag .home1:empty { display: none; } .side .bag .lay > .none { height: 100%; display: grid; place-items: center; } .side .bag .home1 { margin: 0 -6px 4px; }
    .side:not(.short) .bag .lb { display: block; font-size: 18px; margin: 18px 2px 9px; } .side:not(.short) .bag .purse { gap: 20px; } .side:not(.short) .bag .purse span { font-size: 25px; } .side:not(.short) .bag .it .gr { font-size: 19px; padding: 3px 6px 4px; right: 3px; bottom: 2px; } .side:not(.short) .bag .it.kit1 { padding: 7px 12px 8px 8px; gap: 14px; } .side:not(.short) .bag .kw1 b { font-size: 22px; } .side:not(.short) .bag .kw1 > span { font-size: 19px; }
    .side:not(.short) .crd { padding: 16px 28px 22px; } .side:not(.short) .crd .big { flex: 1 0 auto; height: auto; min-height: var(--pic); } .side:not(.short) .crd .say { font-size: 23px; line-height: 1.22; margin-top: 7px; } .side:not(.short) .crd .hint { font-size: 19px; margin-top: 7px; } .side:not(.short) .crd .rest { font-size: 19px; margin-top: 15px; padding-top: 14px; gap: 9px; } .side:not(.short) .crd .joke { font-size: 18px; margin-top: 15px; } .side:not(.short) .crd .half .say { font-size: 20px; }
    .side:not(.short) .crd .one1 { padding: 16px 0 18px; gap: 0 20px; } .side:not(.short) .crd .one1 .say { font-size: 22px; line-height: 1.2; } .side:not(.short) .crd .one1 .nm { font-size: 25px; } .side:not(.short) .crd .one1 .hint { font-size: 18px; } .side:not(.short) .bag .lead { padding-top: 34px; } .side:not(.short) .bag .lead b { font-size: 27px; } .side:not(.short) .bag .lead span { font-size: 20px; }
    .side.short .bag .panel { row-gap: 8px; padding: calc(10px + var(--safe-top)) calc(var(--pad) + var(--safe-right)) calc(10px + var(--safe-bottom)) calc(var(--pad) + var(--safe-left)); } .side.short .bag .carry { row-gap: 7px; } .side.short .bag .carry .purse { margin: 0; } .side.short .bag .home1 { margin-block: 0; } .side.short .bag .acts > .btn, .side.short .bag .foot > .btn { min-height: 48px; } .side.short .bag .hold1 { margin-top: -4px; margin-bottom: -6px; }
    .side.short .crd { display: flow-root; padding: 10px 16px 11px; } .side.short .crd .say { font-size: 19.5px; line-height: 1.17; } .side.short .crd .big:not(.both) { float: left; width: var(--pic); margin: 1px 14px 4px -2px; } .side.short .crd > .say, .side.short .crd > .hint, .side.short .crd > .half { display: flow-root; } .side.short .crd .rest { clear: both; } .side.short .foe .crd .rest { padding-top: 9px; } .side.short .bag .lead { padding-top: 12px; }
    .side .bag .it.kit1 { cursor: pointer; } @media (hover: hover) and (pointer: fine) { .side .bag .it[aria-selected=false]:not(.no):hover { transform: translateY(-3px) rotate(-2deg) scale(1.04); } .side .bag .it.kit1[aria-selected=false]:hover { transform: translateX(3px); } .side .peek:not(.hover) { cursor: pointer; } }
    .side .foe { --in: 480px; } .side.short .foe { --in: 540px; } .side .foe .panel > .scroll { flex: 1 1 0; } .side .foe .crd { min-height: 100%; } .side:not(.short) .foe .panel { gap: 16px; }

    /* the small one, above the page */
    .peek { position: absolute; pointer-events: auto; color: var(--ink); display: grid; grid-template-columns: 58px minmax(0, 1fr); gap: 3px 6px; align-items: center; padding: 8px 14px 9px 8px; min-height: 66px; text-align: left; z-index: 8; animation: peek .16s var(--slap) both; transform-origin: 20% 100%; }
    .peek > :not(.skin) { position: relative; z-index: 1; } .peek .pp { display: grid; place-items: center; align-self: center; } .peek .nn { font: 19px/1.05 Thick; display: block; } .peek .ts { font: 17px/1.1 Pencil; display: block; margin-top: 2px; } .peek .ts b { font-family: Thick; } .peek .ts.no1 { color: #c4300f; }
    .peek.said { grid-template-columns: minmax(0, 1fr); padding-left: 17px; } .peek.said .ts { font-size: 18px; line-height: 1.14; } .peek.can { grid-template-columns: 58px minmax(0, 1fr) auto; } .peek .btn { min-height: 48px; font-size: 19px; padding: 4px 17px 5px 13px; margin-right: -6px; }
    /* two that are taped: one under the other, each with the whole width for its sentence. The button has a row of its own */
    .peek.two { grid-template-columns: 50px minmax(0, 1fr); gap: 7px 8px; } .peek.two .uses { grid-column: 1 / -1; display: flex; gap: 8px; margin: 2px 0 0 6px; } .peek.two .uses .btn { flex: 1 1 0; min-width: 0; margin: 0; } .peek .syn { grid-column: 1 / -1; display: flex; align-items: center; gap: 7px; font: 17px/1.12 Pencil; padding: 0 4px 0 13px; } .peek .syn b { font-family: Thick; } .peek .syn .nm { font: 17px/1.1 Thick; white-space: nowrap; }
    .peek.gone { animation: peekout .12s ease-in both; pointer-events: none; } @keyframes peek { from { transform: translateY(26px) scale(.96); opacity: 0; } } @keyframes peekout { to { transform: translateY(18px); opacity: 0; } } .calm .peek { animation: none; } .peek.hover { pointer-events: none; }
    .side.short .peek { grid-template-columns: 46px minmax(0, 1fr); padding: 7px 11px 8px 7px; min-height: 58px; } .side.short .peek .pp > * { zoom: .88; } .side.short .peek.said { grid-template-columns: minmax(0, 1fr); padding-left: 13px; } .side.short .peek.can:not(.two) .uses { grid-column: 1 / -1; display: flex; margin: 3px 0 0 4px; } .side.short .peek.can:not(.two) .btn { flex: 1; margin: 0; }
    @media (max-height: 719px) { .crd { padding: 7px 15px 11px; } .crd .big { margin: 3px -2px 7px; } .crd .say { font-size: 18.5px; line-height: 1.16; margin-top: 2px; } .crd .hint { font-size: 16.5px; line-height: 1.12; } .crd .rest { margin-top: 7px; padding-top: 8px; gap: 3px; font-size: 16px; } .crd .joke { margin-top: 6px; } .bag .panel { padding-top: calc(6px + var(--safe-top)); padding-bottom: calc(8px + var(--safe-bottom)); } .bag .hold1 { margin-top: 6px; } .bag .lay { gap: 8px; padding-bottom: 4px; } .bag .lead { padding-top: 6px; } .bag .lead b { font-size: 21px; } .crd .one1 { padding: 5px 0 7px; } .crd .one1 + .one1 { padding-top: 9px; } .crd .one1 .say { font-size: 18.5px; line-height: 1.13; } .bag .acts > .btn { min-height: 48px; } .bag .foot .btn { min-height: 48px; } .bag .lb { display: none; } .bag .own { margin-bottom: 5px; } .bag .purse { min-height: 36px; margin-bottom: 0; } }
  `);

  // ================================================================ what there is to say
  const gain = (a, b) => (W.gain ? W.gain(a, b) : b);      // what one more grade changes
  const thingOf = (what) => (what.mark ? R.MARKS[what.mark] : what.pocket ? (R.CONTRABAND || {})[what.pocket] : what.kit ? (R.KITS || {})[what.kit] : what.trinket ? R.TRINKETS[what.trinket] : null) || { name: '', text: '' };
  const textOf = (run, what, grade) => curly(what.trinket ? R.text(run, what.trinket, grade === undefined ? undefined : { grade }) : (R.MARKS && what.mark ? thingOf(what).text : thingOf(what).text) || '');
  const hintOf = (what) => (W.plainOf && !what.kit ? curly(W.plainOf(what.trinket || what.mark || what.pocket, what.trinket ? 'trinket' : what.mark ? 'mark' : 'contraband')) : '');
  /* the picture of it */
  const picture = (what, z, o = {}) => (what.mark ? K.mark(what.mark, z) : what.pocket ? (art('pocket_' + what.pocket) ? pic('pocket_' + what.pocket, z, o) : UI.el.kit(what.pocket, z)) : what.kit ? UI.el.kit(what.kit, z) : what.ids ? slot(what.ids, z, Object.assign({ splash: false }, o)) : o.box ? h('span.boxed1', { style: `width:${z}px;height:${z}px` }, pic(what.trinket, z * 0.86), pic('kit_tray', z)) : pic(what.trinket, z, o)), inBox = (run, id) => !!(run && run.box && id && run.box.id === id);      // box: it sits in the shoebox, like Icons.boxed
  /* where the thing you brought stands right now: its numbers, the most important one first */
  const stands = (run) => { const k = (R.KITS || {})[run.kit]; return k && k.now ? k.now(run).map(curly) : []; };
  const live = (run) => !!(run && run.duel && !run.duel.over), fighting = (run) => !!run && /duel|finish|page/.test(R.phase(run)) && live(run);
  const uses = (run, id) => { const t = R.TRINKETS[id]; if (!live(run) || t.kind !== 'gadget') return ''; const n = run.duel.charges[id]; return n === undefined ? '' : put(n ? SAY.left : SAY.used, { n, per: t.per }); };

  /* what a mark does, played by the real rules on a small page beside it, again and again (UI.tiny). null: there is nothing to show */
  function shown(kind, z) {
    let q = null; try { q = UI.tiny && kind !== 'x' ? UI.tiny(kind) : null; } catch (e) { /* then the words have to do */ } if (!q) return null; const { cv, s, put: lay } = stand(z), t0 = performance.now(); let was = -1; cv.className = 'tiny1';
    const paint = (t) => lay((g) => { g.translate(s / 2, s / 2); q.draw(g, z, t); }), go = (now) => { if (was >= 0 && !cv.isConnected) return; const n = Math.floor((now - t0) / 33); if (n !== was) { was = n; paint(calm() ? q.secs * 0.94 : ((now - t0) / 1000) % (q.secs + 0.9)); } if (!calm() || now - t0 < 500) requestAnimationFrame(go); }; requestAnimationFrame(go); return cv;
  }

  /* A picture on a card stands on the paper itself: nothing under it but its own contour and the shadow it throws, which is one flat color like every shadow here. put(fn): fn paints it round the middle of s x s, somewhere nobody sees,
     and it is laid down with its shadow in one go, so that a picture that moves takes its shadow along */
  function stand(z) {
    const D = K.dpr(), s = Math.round(z * 1.6), pad = (s - z) / 2, cv = canvas(s * D, s * D), g = cv.getContext('2d'), back = canvas(s * D, s * D), b = back.getContext('2d'); cv.className = 'icon'; Object.assign(cv.style, { width: s + 'px', height: s + 'px', margin: -pad + 'px', maxWidth: 'none' }); cv.setAttribute('aria-hidden', 'true');
    g.shadowColor = SHADE; g.shadowOffsetX = z * 0.045 * D; g.shadowOffsetY = z * 0.065 * D;
    return { cv, s, put(fn) { b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, back.width, back.height); b.setTransform(D, 0, 0, D, 0, 0); b.save(); fn(b); b.restore(); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(back, 0, 0); } };
  }
  /* the same for what does not move: a knickknack, two under one strip of tape, a mark, something for the pocket */
  function still(what, z, o = {}) {
    const id = what.pocket ? 'pocket_' + what.pocket : what.kit ? 'kit_' + what.kit : what.trinket; if (id && !(art(id) && BT.Icons)) return picture(what, z, o); const q = stand(z), c = q.s / 2;
    q.put((g) => { if (what.mark) BT.Board.glyph(g, what.mark, c, c, z * 0.94, {}); else if (what.ids) BT.Paper.pair(g, what.ids[0], what.ids[1], c, c, z * 0.86, { palette: 'color', spent: o.spent }); else BT.Icons.draw(g, id, c, c, z, { palette: 'color', spent: o.spent }); }); return q.cv;
  }

  /* a knickknack does its trick once when its card comes up, and again when somebody touches the picture (BT.Acts) */
  function alive(id, z) {
    const A = BT.Acts; if (!A || !A.has || !A.has(id)) return null; const { cv, put: paint1, s } = stand(z), paint = (u) => paint1((g) => A.draw(g, id, s / 2, s / 2, z, u, { palette: 'color' }));
    let t0 = performance.now() + 330, on = !calm(); const go = (now) => { const u = Math.min(1, Math.max(0, (now - t0) / 1000 / A.secs(id))); paint(u); if (u < 1 && (cv.isConnected || now < t0)) requestAnimationFrame(go); else on = false; };
    paint(0); if (on) requestAnimationFrame(go); cv.addEventListener('click', () => { if (on || calm()) return; on = true; t0 = performance.now(); sfx('card_hover'); requestAnimationFrame(go); }); return cv;
  }

  // ================================================================ the card
  const rare = (el, id) => { if (K.rare && id && R.TRINKETS[id]) (el.classList.contains('words') ? [...el.children] : [el]).forEach((q) => K.rare(q, R.TRINKETS[id].rarity)); return el; };      // how rare it is: a swipe of highlighter behind the name
  const line = (el, seed) => { const i = h('i', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;top:0;height:5px' }); K.rule(i, '#cdbfa8', { w: 3, seed, bleed: 3 }); el.prepend(i); return el; };
  UI.card = (run, what, o = {}) => {
    if (what.foe) return person(run, what, o); if (what.ids && what.ids.length < 2) what = { trinket: what.ids[0] };
    const V = BT.Stage.ui, two = what.ids, ph = o.pic || tallest(), one = two ? null : thingOf(what), film = what.mark ? shown(what.mark, ph - 14) : null, big = h('div.big' + (film ? '.both' : ''), { style: `--pic:${ph}px` }, (what.trinket && !o.spent && alive(what.trinket, Math.round(ph * 0.86))) || still(what, Math.round(ph * (two ? 0.84 : film ? 0.74 : 0.86)), { spent: !!o.spent }), film);
    const max = (o.wide || Math.min(V.W, 480)) - 74 - (V.short && V.side && !film ? ph + 14 : 0), title = (s, z, m) => (K.measure(s) * 23 <= m ? K.word : K.words)(s, { size: z, max: m, color: what.mark ? K.C.blue : K.C.ink, tag: 'h2' }), g = what.trinket ? R.grade(run || null, what.trinket) : 0, el = h('div.crd.leaf'), rest = h('div.rest');
    if (two) el.append(big, ...two.map((id) => h('div.half', h('div.hd', rare(h('div.nm', { style: 'flex:1' }, R.TRINKETS[id].name), id), K.stamp(R.GRADES[R.grade(run, id)], { size: 17 })), h('p.say', { html: plain(textOf(run, { trinket: id })) }), uses(run, id) ? h('p.warn', uses(run, id)) : null)));
    else {
      const stamp = what.trinket && run ? K.stamp(R.GRADES[g], { size: 21, label: 'Grade ' + R.GRADES[g] }) : null; if (stamp) stamp.classList.add('grade');
      el.append(big, h('div.hd', rare(title(one.name, low() ? 27 : 31, stamp ? max - 46 : max), what.trinket), stamp), h('p.say', { html: plain(textOf(run, what)) })); const hint = o.hint === false ? '' : hintOf(what); if (hint) el.append(h('p.hint', hint));
      if (what.trinket && run) { const t = R.TRINKETS[what.trinket], up = g < 3 ? gain(textOf(run, what), textOf(run, what, g + 1)) : ''; if (uses(run, what.trinket)) rest.append(h('p.warn', uses(run, what.trinket))); if (up) rest.append(h('p.next', h('i', R.GRADES[g + 1]), h('span', { html: plain(up) }))); else if (g > 2) rest.append(h('p.next', SAY.best)); if (inBox(run, what.trinket)) rest.append(h('p', curly((W.desk || {}).boxed || ''))); void t; }
      if (what.mark && run) { const n = run.marks.filter((k) => k === what.mark).length; if (n) rest.append(h('p', n === run.marks.length ? SAY.all : put(SAY.of, { n, all: run.marks.length }))); }
      if (what.kit && run) stands(run).forEach((s) => rest.append(h('p.now1', h('span', { html: plain(s) }))));
      if (what.pocket) rest.append(h('p', (R.CONTRABAND[what.pocket] || {}).when === 'auto' ? SAY.alone : SAY.once));
    }
    if (two && UI.bondOf) el.append(UI.bondOf(run, two)); if (rest.childNodes.length) el.append(line(rest, 'l' + (what.trinket || what.mark || '')));
    const joke = !two && one.flavor ? h('p.joke', curly(one.flavor)) : null; if (joke) el.append(joke); leaf(el, 'index', { seed: 'card' + (what.trinket || what.mark || what.pocket || what.kit || two.join()), line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); el.querySelectorAll('.say').forEach((q) => K.gloss(q)); el.querySelectorAll('.next span, .now1 span').forEach((q) => K.gloss(q, true));
    /* too much for the room there is: the joke goes, then the hint. A smaller picture is the last thing */
    if (o.room) requestAnimationFrame(() => { const room = typeof o.room === 'function' ? o.room() : o.room; for (const q of [joke, el.querySelector('.hint')]) if (q && el.offsetHeight > room) q.remove(); if (el.offsetHeight > room) { const z = Math.max(72, ph - (el.offsetHeight - room)); big.style.setProperty('--pic', z + 'px'); big.style.setProperty('--k', z / ph); } }); return el;
  };

  // ---------------------------------------------------------------- somebody
  /* what: {foe, boss}. o.spec: the numbers of the fight, if there is one to come */
  function person(run, what, o) {
    const s = R.SUBJECTS[what.foe], solo = s.solo, boss = what.boss && !solo, w = (W.people || {})[what.foe] || {}, D = live(run) && run.duel.foe.subject === what.foe ? run.duel : null, F = D && D.foe, spec = o.spec || (F ? { os: F.os, bite: F.bite, hp: F.hp, rows: run.duel.size.rows } : null), V = BT.Stage.ui, ph = o.pic || (V.side ? tallest() : low() ? 108 : 150), big = h('div.big', { style: `--pic:${ph}px` }, UI.el.snap ? h('span.photo', h('i'), UI.el.snap(what.foe, !!boss, Math.round(ph * 0.98), { rot: -0.03 })) : null);
    const el = h('div.crd.leaf'), sp = boss && s.special, name = boss || what.foe === 'principal' ? s.boss : s.student, red = (when, q) => (q ? h('p.warn', `${when}: ${curly(/^(HOLD|GO|O's|X's)/.test(q) ? q : q[0].toLowerCase() + q.slice(1))}`) : null), worse = (q) => red(F && F.enraged ? SAY.now : SAY.half, q), hearts = (n) => `${n} ${n === 1 ? 'heart' : 'hearts'}`, max = (o.wide || Math.min(V.W, 480)) - 74 - (V.side && V.short ? ph + 14 : 0);
    el.append(big, h('div.hd', K.words(name, { size: low() ? 27 : 31, max, color: K.C.ink, tag: 'h2' })), h('p.say', { html: plain(curly(s.twist.text)) })); if (solo && s.twist.more) el.append(worse(s.twist.more)); if (boss && s.twist.boss) el.append(red(SAY.lord, s.twist.boss));
    if (sp) el.append(h('p.hint', { style: 'margin-top:9px' }, SAY.then + ':'), h('p.say', { style: 'margin-top:0', html: plain(curly(sp.text)) }), worse(sp.worse) || '');
    const rest = h('div.rest'); if (spec) rest.append(h('p.facts', spec.rows ? h('span', put(SAY.size, { n: spec.rows })) : null, spec.os > 1.02 ? h('span', curly(R.pencilsText(spec.os)) + '.') : null, h('span', put(SAY.page, { n: hearts(spec.bite) })), spec.hp && !F ? h('span', put(SAY.health, { n: BT.util.fmt(spec.hp) }) + '.') : null)); if (w.who) rest.append(h('p.joke', { style: 'margin:0' }, curly(w.who))); el.append(line(rest, 'l' + what.foe));
    leaf(el, 'index', { seed: 'who' + what.foe, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); el.querySelectorAll('.say').forEach((q) => K.gloss(q)); return el;
  }
  const whoSheet = (run, what, o) => ask({ label: 'Who you are up against', back: null, cls: 'foe drawer', turn: true }, (p, done) => {
    const V = BT.Stage.ui, make = () => UI.card(run, what, V.side ? Object.assign({ pic: V.short ? 158 : 260, wide: Math.min(V.short ? 540 : 480, V.W - 60 - V.safe.left - V.safe.right) - 30 }, o) : o), box = h('div.scroll', { style: 'min-height:0;margin:0 -6px;padding:4px 6px 6px' }, make()); if (UI.face) UI.face.later(what.foe, !!what.boss, () => { if (box.isConnected) box.replaceChildren(make()); }); p.append(h('div.grab', { 'aria-hidden': 'true' }), box, h('div.foot', button(SAY.close, () => done(null), { kind: 'night', first: true })));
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
  const sameThing = (a, b) => !!a && !!b && (a.trinket || (a.ids || [])[0] || '') === (b.trinket || (b.ids || [])[0] || '') && (a.mark || '') === (b.mark || '') && (a.pocket || '') === (b.pocket || '') && (a.kit || '') === (b.kit || '');
  UI.bag = (run, o = {}) => ask({ full: true, label: SAY.title, back: null, cls: 'bag', turn: (p) => p.again() }, (p, done) => {
    let V, small, L, C1; const fight = fighting(run), calmNow = !fight && !!o.on && /^(map|page|desk|stall|study)$/.test(R.phase(run)), purse = h('div.purse'), five = h('div.five', { role: 'listbox', 'aria-label': SAY.things }), eight = h('div.eight', { role: 'listbox', 'aria-label': SAY.marks }), home = h('div.home1'), two = h('div.two', { role: 'listbox', 'aria-label': SAY.pockets }), box = h('div.lay.scroll'), lead = h('div.lead', { role: 'status' }), more = h('div.more1', { 'aria-hidden': 'true' }, h('span', SAY.under), K.sign('next', 15, CREAM)), hold = h('div.hold1', box, more), foot = h('div.foot'), carry = h('div.carry');
    let now = null, asking = false, high = 0, moved = -9e9, list = [], sel = null, straight = !!o.tape && run.tape > 0, busy = false, due = [], busy1 = false;
    /* Across there are two halves: what you carry on the left (L wide), and the paper about the one you have chosen on the right (C1 wide). What can be done with it lies under the paper, at the thumb, and the way out at the other end.
       Upright neither half is there (display: contents), and everything lies one below the other */
    const lay = () => { V = BT.Stage.ui; small = low(); p.style.setProperty('--left', '0'); L = V.W - 28; if (V.side) { const pad = V.short ? 14 : Math.max(38, (V.W - 1200) / 2), all = V.W - 2 * pad - V.safe.left - V.safe.right, gap = V.short ? 18 : 40; L = Math.round(V.short ? Math.min(390, Math.max(306, all * 0.46)) : all * 0.45); C1 = all - L - gap; p.style.setProperty('--left', L + 'px'); p.style.setProperty('--pad', pad + 'px'); p.style.setProperty('--gap', gap + 'px'); } }; lay();
    /* the small pictures come one after the other, so that the bag is open at once */
    const soon = (make) => { const el = h('span', { style: 'display:grid;place-items:center' }); due.push(() => { if (el.isConnected || !el.done) el.append(make()); el.done = 1; }); if (!busy1) { busy1 = true; const go = () => { const end = performance.now() + 6; while (due.length && performance.now() < end) due.shift()(); if (due.length && p.isConnected) requestAnimationFrame(go); else busy1 = false; }; requestAnimationFrame(go); } return el; };
    const heart = () => UI.el.heart(24), tell = (ev) => { if (ev && ev.length && o.on) o.on(ev); };
    function money() { purse.replaceChildren(...[K.word(SAY.title, { size: small ? 27 : 33, max: 190, color: CREAM, tag: 'h2' }), h('span', { 'aria-label': `${run.hearts} of ${run.heartsMax} hearts` }, heart(), run.hearts, h('small', '/' + run.heartsMax)), h('span', { 'aria-label': `${run.candy} candy` }, K.candy(20), run.candy), run.tape ? h('span', { 'aria-label': `${run.tape} tape` }, art('tape') ? pic('tape', 25) : null, run.tape) : null].filter(Boolean)); }
    /* is there more of the paper further down than one can see? */
    const under = () => { const q = !V.side && row.isConnected && row.childNodes.length ? row : box.firstElementChild; hold.classList.toggle('under', !!q && q.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom > 12); }, eye = new ResizeObserver(() => { under(); if (now && !busy && performance.now() - moved < 1500 && Math.abs(box.clientHeight - high) > 4) { high = box.clientHeight; if (!(sel && sel.length > 1)) show(now, true); else if (box.querySelector('.crd') && box.querySelector('.crd').fit) box.querySelector('.crd').fit(); } }), fill = (...l) => { eye.disconnect(); eye.observe(box); box.replaceChildren(...l); box.scrollTop = 0; l.forEach((q) => eye.observe(q)); under(); };
    K.slab(more, K.C.ink, { seed: 'more', bleed: 3 }); box.addEventListener('scroll', under, { passive: true });
    const tile = (b, on, col) => { const old = b.querySelector(':scope > .skin'); if (old) old.remove(); if (col) K.paper(b, { fill: col, seed: b.dataset.k, jitter: 2, w: [1, 3] }); else if (on) K.paper(b, { fill: '#f7f1e3', seed: b.dataset.k, jitter: 2.4, w: [1, 3] }); };
    const thread = (b) => K.attach(b, (g, w, hh, s) => { g.strokeStyle = ASLEEP; g.lineWidth = 2; g.lineCap = 'round'; g.setLineDash([6, 7]); g.lineDashOffset = s % 9; g.strokeRect(6, 7, w - 12, hh - 14); }, { bleed: 0, seed: 'thread' + b.dataset.k });
    function item(what, k, inside, label) { const b = h('button.it', { role: 'option', 'data-k': k, 'data-id': what.trinket || (what.ids || [])[0] || what.mark || what.pocket || what.kit, 'aria-selected': 'false', 'aria-label': label, onclick: () => pick(what) }, inside); list.push({ what, b }); return b; }
    function shelves() {
      list = []; due = []; const S = slots(run), room = R.spots ? R.spots(run) : S, n = Math.max(room.length, S.length, 1), many = Math.max(run.pocketMax || 2, run.pockets.length), z = V.side ? Math.min(small ? 46 : 84, (L - 3 * (n - 1)) / n - 6) : Math.min(small ? 42 : 48, (V.W - 42) / (n + many) - 5); p.style.setProperty('--n', n); p.style.setProperty('--q', many); p.style.setProperty('--h', Math.round(z + (V.side && !small ? 20 : 10)) + 'px');
      five.replaceChildren(...room.map((s, i) => { if (!s || !s.ids) { const e = h('span.it', { 'data-k': 'e' + i, 'aria-hidden': 'true' }); if (s && s.gum) e.append(h('span', { style: 'font:16px/1 Pencil;color:#ff8fa3' }, 'gum')); thread(e); return e; } const w = s.ids.length > 1 ? { ids: s.ids } : { trinket: s.ids[0] }; return item(w, 't' + s.ids.join(), [soon(() => picture(w, z, { box: s.box })), s.ids.length < 2 ? h('i.gr', R.GRADES[R.grade(run, s.ids[0])]) : null], s.ids.map((id) => `${R.TRINKETS[id].name}, grade ${R.GRADES[R.grade(run, id)]}`).join(' and ')); }));
      const pw = small ? 50 : 76, row1 = Math.ceil(run.marks.length / 2), m = V.side ? Math.min(small ? 46 : 70, (L - many * (pw + 3) - 14 - 5 * (row1 - 1)) / row1) : Math.min(small ? 38 : 46, (V.W - 28 - 35) / run.marks.length), order = run.marks.slice().sort((a, b) => (a === 'x') - (b === 'x')); eight.style.setProperty('--n', V.side ? row1 : order.length); p.style.setProperty('--m', Math.round(m) + 'px'); p.style.setProperty('--pw', pw + 'px'); eight.replaceChildren(...order.map((k, i) => item({ mark: k }, 'm' + i, soon(() => K.mark(k, Math.round(m * (V.side && !small ? 0.74 : 0.84)))), R.MARKS[k].name)));
      const ps = Array.from({ length: many }, (_, i) => run.pockets[i]); two.replaceChildren(...ps.map((id, i) => { if (!id) { const e = h('span.it', { 'data-k': 'p' + i, 'aria-hidden': 'true' }); thread(e); return e; } return item({ pocket: id }, 'p' + i + id, soon(() => picture({ pocket: id }, V.side ? pw - 4 : z - 2)), (R.CONTRABAND[id] || {}).name); }));
      /* what you brought, on somebody's very first day there was nothing to choose */
      const k = !run.first && (R.KITS || {})[run.kit]; if (k) { const now1 = stands(run)[0], b = item({ kit: run.kit }, 'kit', [UI.el.kit(run.kit, small ? 36 : V.side ? 58 : 44), h('span.kw1', h('b', curly(k.name.length > 26 ? k.short : k.name)), h('span', { html: plain(now1 || textOf(run, { kit: run.kit })) }))], `${SAY.kit}: ${k.name}. ${now1 || ''}`); b.classList.add('kit1'); K.gloss(b.querySelector('.kw1 > span'), true); home.replaceChildren(b); } paint();
    }
    /* what is up stands on paper, everything else on the dark. A mark is on paper anyway */
    function paint() { let done1 = false; list.forEach((q) => { const on = sel ? sel.includes(q.what.trinket) : !done1 && sameThing(q.what, now); if (on && q.what.mark) done1 = true; q.b.setAttribute('aria-selected', on); const special = q.what.mark && q.what.mark !== 'x', want = q.what.mark ? (on ? '#fffaf0' : special ? '#e2d8e2' : '#8d8194') : on ? 'on' : ''; if (q.look !== want) { q.look = want; tile(q.b, on, q.what.mark ? want : null); } const ok = !!sel && goes(q.what.trinket); q.b.classList.toggle('may', ok && !on && sel.length < 2); q.b.classList.toggle('no', !!sel && !ok && !on); const strip = q.b.querySelector('.tp'); if (!on || !sel) { if (strip) strip.remove(); } else if (!strip) q.b.append(taped(q.what.trinket)); }); p.closest('.layer').classList.toggle('pairing', !!sel); }
    /* can it be one of the two? With two chosen another one takes the place of the second */
    const goes = (id) => !!id && !sel.includes(id) && (sel.length ? R.canTape(run, sel[0], id) : run.trinkets.some((b) => b !== id && R.canTape(run, id, b)));
    /* whatever is chosen has a strip of the tape on it already */
    const taped = (id) => { const D = K.dpr(), c = canvas(38 * D, 38 * D), g = c.getContext('2d'); c.className = 'tp'; c.setAttribute('aria-hidden', 'true'); g.scale(D, D); BT.Paper.tape(g, 17, 17, 36, -0.72, { w: 12, seed: id }); return c; };
    function show(what, quiet) {
      now = what; paint(); if (!what) { fill(h('p.none', SAY.none)); acts([]); return; }
      const spent = !!(what.trinket && fight && BT.Hud && BT.Hud.used && BT.Hud.used(run, what.trinket)), c = UI.card(run, what, { spent, wide: V.side ? C1 : 0, pic: V.side && small && C1 < 320 ? 84 : 0, on: (q) => pick(q), room: () => (box.clientHeight || V.H - (small ? 250 : 330)) - 12 - (!V.side && row.isConnected && row.childNodes.length ? row.offsetHeight + (small ? 8 : 12) : 0) }); if (!quiet) c.classList.add('bump'); if (sel) { acts([]); fill(c); } else { if (V.side) { fill(c); p.append(row); } else fill(c, row); if (!asking || !quiet) buttons(what); } if (!quiet) UI.live((what.ids ? what.ids.map((id) => ({ trinket: id })) : [what]).map((q) => `${thingOf(q).name}. ${textOf(run, q)}`).join(' '));
      let x0 = null; c.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); c.addEventListener('pointerup', (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > 46) step(d < 0 ? 1 : -1); });
    }
    const row = h('div.acts'), acts = (l) => { asking = false; row.replaceChildren(...l.filter(Boolean)); p.closest('.layer').classList.toggle('acting', !!row.childNodes.length); }, sells = (what) => calmNow && !!(what.trinket || what.ids) && R.canSell(run, what.trinket || what.ids[0]);
    function buttons(what) {
      const l = []; if (!o.look) { for (const id of what.ids || (what.trinket ? [what.trinket] : [])) if (R.TRINKETS[id].kind === 'gadget' && fight) { const no = whyNot(run, { trinket: id }); l.push(button(what.ids ? R.TRINKETS[id].name : SAY.use, () => done({ kind: 'use', id }), { kind: 'plain', disabled: !!no, sub: no || null, first: true, seed: 'use' + id })); } if (what.pocket && usable(what)) { const no = whyNot(run, what); l.push(button(SAY.use, () => eat(what.pocket), { kind: 'plain', disabled: !!no, sub: no || null, first: true, seed: 'usepocket' })); } }
      if (sells(what)) { const id = what.trinket || what.ids[0], n = `${R.priceOf(run, id)} candy`; l.push(button(SAY.sell, () => { const t0 = performance.now(); sfx('card_hover'); acts([button(SAY.keep, () => buttons(what), { kind: 'plain', first: true, seed: 'keep' }), button(SAY.sell, () => { if (performance.now() - t0 > 450) sell(what); }, { kind: 'hot', sub: n, seed: 'sold', id: 'ok' })]); asking = true; }, { kind: 'plain', sub: n, seed: 'sell', id: 'sell' })); }
      if (calmNow && what.trinket && run.tape > 0 && run.trinkets.some((b) => R.canTape(run, what.trinket, b))) l.push(button(SAY.tape, () => begin(what.trinket), { kind: 'plain', seed: 'tape', id: 'tape' }));
      if (calmNow && (what.trinket || what.ids) && R.spots(run).filter((q) => q && q.ids && !q.shut).length > 1) l.push(button(SAY.move, () => over(what), { kind: 'plain', sub: SAY.right, seed: 'move', id: 'move' })); acts(l);
    }
    function pick(what) { if (busy) return; if (sel) { choose(what); return; } if (sameThing(what, now)) return; sfx('paper_slide'); show(what); }
    function step(d) { if (sel || list.length < 2) return; const uniq = list.filter((q, i) => list.findIndex((z) => sameThing(z.what, q.what)) === i), i = uniq.findIndex((q) => sameThing(q.what, now)); pick(uniq[(i + d + uniq.length) % uniq.length].what); }
    /* between two fights it is used right here. In a fight somebody still has to say where */
    function eat(id) { if (fight) { done({ kind: 'pocket', id }); return; } const ev = R.usePocket(run, id, null); if (!ev.length) { sfx('deny'); return; } sfx('pocket_' + id); tell(ev); refresh(); }
    function refresh(what) { money(); shelves(); const keep = what || (list.some((q) => sameThing(q.what, now)) ? now : list.length ? list[0].what : null); show(keep); }
    async function sell(what) { if (busy) return; busy = true; const id = what.trinket || what.ids[0], n = R.priceOf(run, id), q = list.find((z) => sameThing(z.what, what)), ev = R.sell(run, id); if (!ev.length) { busy = false; sfx('deny'); return; } sfx('sell', { step: n }); if (q && !calm()) { q.b.style.transition = 'transform .26s cubic-bezier(.5,0,.9,.6)'; q.b.style.transform = `translate(${V.W * 0.6}px,-90px) rotate(60deg) scale(.6)`; await sleep(240); } sfx('candy_spill'); tell(ev); busy = false; now = null; lay(); refresh(); }

    /* one place to the right, and from the end to the front. The Photocopier does what lies to its right */
    function over(what) { if (busy) return; const id = what.trinket || what.ids[0], L = R.spots(run).filter((q) => q && q.ids).map((q) => q.ids), i = L.findIndex((q) => q.includes(id)); if (!R.shift(run, id, i + 1 < L.length ? i + 1 : 0)) { sfx('deny'); return; } sfx('paper_slide'); if (o.on) o.on([{ t: 'tidy', id }]); refresh(what); }

    // ---- the roll of tape: two of them, for good. sel: what is chosen so far. Choosing one is also how it is read, and another tap on it puts it back
    function begin(id) { sel = id ? [id] : []; sfx('tape_pull', { vol: 0.5 }); chosen(true); }
    function stop() { sel = null; if (straight) { sfx('case_zip'); done(null); return; } sfx('paper_slide'); foot.replaceChildren(way()); refresh(); }
    const told = (a, b) => lead.replaceChildren(h('b', a), h('span', b));
    function choose(what) {
      const id = what.trinket, i = id ? sel.indexOf(id) : -1; if (i >= 0) { sel.splice(i, 1); sfx('paper_slide'); chosen(); return; } if (!goes(id)) { sfx('deny'); if (what.ids) lead.firstChild.textContent = SAY.stuck; return; }
      sel = sel.slice(0, 1).concat(id); sfx(sel.length > 1 ? 'paper_slide' : 'paper_lift'); chosen();
    }
    function chosen(quiet) {
      const n = sel.length, [a, b] = sel; now = n ? { trinket: a } : null; paint(); told(n > 1 ? SAY.good : n ? SAY.what : SAY.which, n > 1 ? SAY.back2 : n ? SAY.back : SAY.read);
      foot.replaceChildren(button(SAY.no, stop, { kind: 'night', first: n < 2, seed: 'close', id: 'no', sub: SAY.noSub }), n > 1 ? button(SAY.yes, () => tape(a, b), { first: true, seed: 'yes', id: 'ok', sub: SAY.yesSub }) : '');
      if (!n) { fill(h('p.none', { 'aria-hidden': 'true' }, art('tape') ? pic('tape', V.side ? (small ? 130 : 210) : small ? 92 : 120) : null)); return; } if (n < 2) { show(now, quiet); return; }
      const c = both(a, b, V.side ? () => box.clientHeight - 12 : (box.clientHeight || V.H - 300) - 12); if (!quiet) c.classList.add('bump'); fill(c); if (!quiet) UI.live(sel.map((id) => `${R.TRINKETS[id].name}. ${textOf(run, { trinket: id })}`).join(' '));
    }
    /* two of them on one paper, each with its whole sentence. The words they could share have their own lettering in there, so whoever looks sees for himself. What comes of it is only said when it has been found before */
    function both(a, b, room) {
      const z = small ? 54 : 66, was = R.synergyOf ? R.synergyOf(a, b, run) : null, old = was && UI.bondOf && (UI.meta.get().synergies || []).includes(was), one = (id) => {
        const g = R.grade(run, id), say = K.gloss(h('p.say', { html: plain(textOf(run, { trinket: id })) })), hint = hintOf({ trinket: id }), lost = R.keysOf && UI.keyword ? R.keysOf(id, g).filter((k) => !say.querySelector('.k-' + k)) : []; lost.forEach((k) => say.append(' ', UI.keyword(k)));      // a word it had at a lower grade still counts
        return h('div.one1', still({ trinket: id }, z), h('div', h('div.hd', h('div', { style: 'flex:1' }, rare(h('div.nm', R.TRINKETS[id].name), id)), K.stamp(R.GRADES[g], { size: 17, label: 'Grade ' + R.GRADES[g] })), say, hint ? h('p.hint', hint) : null));
      };
      const c = h('div.crd.leaf', { style: `--z:${z}px` }, one(a), line(one(b), 'two' + b), old ? h('div.known', UI.bondOf(Object.assign({}, run, { taped: [[a, b]] }), [a, b])) : null); c.querySelectorAll('.known .say').forEach((q) => K.gloss(q)); leaf(c, 'index', { seed: 'pair' + a + b, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' });
      /* the second lines only if there is room for them. Asked again when a phone that is being turned has its last size */
      const extra = [...c.querySelectorAll('.hint')].map((q) => [q, q.parentElement]), fit = c.fit = () => { extra.forEach(([q, at]) => at.append(q)); if (c.offsetHeight > (typeof room === 'function' ? room() : room)) extra.forEach(([q]) => q.remove()); }; requestAnimationFrame(fit); return c;
    }
    async function tape(a, b) {
      if (busy) return; const ev = R.tapeUp(run, a, b); if (!ev.length) { sfx('deny'); return; } busy = true; tell(ev); const z = small ? 96 : 124, one = h('span', { style: `margin:${-z / 2}px;transition:transform .2s cubic-bezier(.6,0,.9,.7);transform:translateX(-86px)` }, pic(a, z)), other = h('span', { style: `margin:${-z / 2}px;transition:transform .2s cubic-bezier(.6,0,.9,.7);transform:translateX(86px)` }, pic(b, z)), st = h('div.tapes', one, other); foot.replaceChildren(); lead.replaceChildren(h('b', SAY.good), h('span', '\u00a0')); fill(st);
      if (!calm()) { await sleep(160); one.style.transform = `translateX(-${z * 0.2}px) rotate(-8deg)`; other.style.transform = `translateX(${z * 0.2}px) rotate(7deg)`; await sleep(190); sfx('land', { pitch: 5 }); sfx('tape_pull'); await sleep(330); } const both = slot([a, b], z * 1.24, { splash: false }); both.style.marginLeft = both.style.marginTop = -z * 0.62 + 'px'; st.replaceChildren(both); both.classList.add('bump'); sfx('tape_press'); if (navigator.vibrate && !calm()) navigator.vibrate([12, 40, 24]); await sleep(150); sfx('taped'); await sleep(R.synergyOf && R.synergyOf(a, b, run) ? 240 : 620); if (UI.found) await UI.found(run);
      busy = straight = false; sel = null; lay(); foot.replaceChildren(way()); now = null; refresh({ ids: [a, b] });
    }
    /* the phone was turned: the same things and the same paper, laid out for the other way. Whatever was chosen stays chosen, and a question that has been asked stays asked. In the middle of taping or selling it waits for that.
       A phone does not get its last size at once. For a while the paper is laid out again whenever there is another amount of room for it (eye) */
    p.again = () => {
      if (busy) return; const at = box.scrollTop, k = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null; moved = performance.now(); high = 0; lay(); if (!V.side && row.parentNode === p) row.remove(); money(); shelves(); if (sel) chosen(true); else show(now, true); box.scrollTop = at; if (k) { const b = list.find((q) => q.b.dataset.k === k); if (b) b.b.focus({ preventScroll: true }); }
    };
    const way = () => button(SAY.close, () => done(null), { kind: 'night', first: true, seed: 'close', id: 'leave', sound: 'case_zip' }); sfx('case_zip', { pitch: 3 });
    carry.append(purse, home, h('div.own', h('div', h('p.lb', SAY.things), five), h('div', h('p.lb', SAY.pockets), two)), h('p.lb.mk', SAY.marks), eight, lead); p.append(carry, hold, foot); foot.append(way()); money(); shelves();
    const at = o.at && (o.at.trinket || o.at.mark || o.at.pocket || o.at.kit || o.at.ids) ? list.find((q) => sameThing(q.what, o.at) || (o.at.trinket && (q.what.ids || []).includes(o.at.trinket))) : null; if (o.tape && run.tape > 0) begin(null); else show(at ? at.what : list.length ? list[0].what : null, true);
    requestAnimationFrame(() => { if (box.isConnected && now && !sel) show(now, true); });      // now it is known how much room there is
  });
  UI.case = (run, o = {}) => UI.bag(run, o);
  UI.thing = (run, at = {}, o = {}) => UI.bag(run, Object.assign({}, o, { at, look: o.canUse === false }));

  // ================================================================ in the middle of a fight
  const theirs = (kind, z) => { const D = K.dpr(), c = canvas(z * D, z * D), g = c.getContext('2d'); g.scale(D, D); g.translate(z / 2, z / 2); BT.Marks.o(g, z * 0.94, { kind }); c.style.width = c.style.height = z + 'px'; return c; };      // an O of theirs that is somebody
  let small1 = null, shut = { key: '', t: -9e9 }; const keyOf = (q) => JSON.stringify(q);
  function hush(quick, touched) { const e = small1; small1 = null; if (!e) return; if (!touched && !e.hover) UI.shutAt = performance.now(); clearTimeout(e.timer); shut = { key: e.key, t: performance.now() }; if (quick || calm()) e.remove(); else { e.classList.add('gone'); setTimeout(() => e.remove(), 140); } }
  /* where it lies: upright just above the page. Across that would be off the glass, so it stands at the foot of the window one sees them through: beside the page, above the things it may be about, and far from GO!.
     On a phone that window is narrow. What does not fit into it gets wider, and only as much wider as it has to be */
  function hang(el) {
    const V = BT.Stage.ui, P = BT.Board.where(); if (!V.side) { const w = Math.min(V.W, 480) - 16; Object.assign(el.style, { left: (V.W - w) / 2 + 'px', right: '', width: w + 'px', bottom: V.H - (P.y - P.h / 2) / V.scale - 7 + 'px' }); return; }
    const a = (V.flip ? V.safe.right : V.safe.left) + 8, wide = V.hero[2] / V.scale, most = Math.min(464, V.W - a - (V.flip ? V.safe.left : V.safe.right) - V.col - 24), room = V.stripY - V.top - (V.short ? 0 : 60); let w = Math.min(464, wide - a - 8); const x = a + (V.short ? 0 : Math.max(0, (wide - a - 8 - w) / 2));
    Object.assign(el.style, { left: V.flip ? 'auto' : x + 'px', right: V.flip ? x + 'px' : 'auto', width: w + 'px', bottom: V.H - V.stripY + (V.short ? 4 : 8) + 'px' }); while (el.offsetHeight > room && w < most) el.style.width = (w = Math.min(most, w + 24)) + 'px'; if (UI.toast.near) UI.toast.near();
  }
  if (BT.Stage.onTurn) BT.Stage.onTurn(() => { if (small1) hang(small1); });
  UI.peek = (run, what, o = {}) => {
    if (!run || !live(run) || UI.open || (o.hover && small1 && !small1.hover)) return null; const key = (o.hover ? '~' : '') + keyOf(what); if (!o.hover && shut.key === key && performance.now() - shut.t < 420) { shut.t = -9e9; return null; } hush(true);
    /* what can be used now: of two that are taped it may be both, and then each of them has a button with its name on it */
    const ids = what.trinket && R.pairOf(run, what.trinket), able = o.use === false ? [] : (ids ? ids.map((id) => ({ trinket: id })) : [what]).filter((q) => usable(q) && !whyNot(run, q)), can = able.length > 0, body = (q) => { if (q.text) return h('div', h('span.nn', q.name), h('span.ts', { html: plain(q.text) })); const t = thingOf(q); return h('div', h('span.nn', { style: (t.name || '').length > 16 ? 'font-size:17px' : null }, q.foe ? R.SUBJECTS[q.foe].twist.name : t.name + (q.trinket && R.grade(run, q.trinket) ? ' ' + R.GRADES[R.grade(run, q.trinket)] : '')), h('span.ts', { html: plain(q.foe ? curly(R.SUBJECTS[q.foe].twist.text) : textOf(run, q)) }), q.trinket && R.TRINKETS[q.trinket].kind === 'gadget' && whyNot(run, q) ? h('span.ts.no1', whyNot(run, q)) : null); };
    const list = what.marks ? what.marks.map((k) => ({ mark: k })) : ids ? ids.map((id) => ({ trinket: id })) : [what], syn = ids && UI.keyword && R.synergies ? R.synergies(run).find((q) => q.pair.includes(what.trinket)) : null, el = h('div.peek' + (ids ? '.two' : can ? '.can' : what.text ? '.said' : '') + (o.hover ? '.hover' : ''), { role: o.hover ? null : 'status' }, list.map((q) => [q.text ? null : h('span.pp', q.foe ? theirs(q.o, 50) : picture(q, list.length > 1 ? 40 : 50, { box: list.length < 2 && inBox(run, q.trinket) })), body(q)]).flat(), syn ? h('p.syn', UI.keyword(syn.id), h('span', { html: plain(curly(R.synergyText(syn.id, syn.g))) })) : null, can ? h('div.uses', able.map((q) => button(able.length > 1 ? R.TRINKETS[q.trinket].name : SAY.use, () => { const a = q.pocket ? { kind: 'pocket', id: q.pocket } : { kind: 'use', id: q.trinket }; hush(true); if (UI.onPeek) UI.onPeek.use(a); }, { kind: 'dark', cls: 'useit', seed: 'peekuse' + (q.trinket || '') }))) : null);
    K.paper(el, { fill: '#fffaf0', seed: key, jitter: 3 }); el.querySelectorAll('.ts, .syn > span').forEach((q) => K.gloss(q, true)); el.key = key; el.hover = !!o.hover; UI.mount().append(el); hang(el); small1 = el; if (o.hover) return el; sfx('paper_slide', { vol: 0.6 }); const words = el.textContent; UI.live(words); if (!can) el.timer = setTimeout(() => { if (small1 === el) hush(); }, Math.max(3200, 1400 + words.length * 48));      // what can be used waits for the thumb
    /* the click that belongs to the finger which has brought it here is not meant for it */
    el.addEventListener('pointerdown', () => { el.mine = true; }, true); el.addEventListener('click', (e) => { if (!el.mine && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
    el.addEventListener('click', (e) => { if (e.target.closest('button')) return; hush(true); if (UI.onPeek && !what.text) UI.onPeek.more(what); }); return el;
  };
  UI.peek.hush = hush; Object.defineProperties(UI.peek, { on: { get: () => !!small1 }, hovers: { get: () => !!small1 && small1.hover } });
  /* the next touch puts it away, wherever it lands, and does its own work all the same */
  document.addEventListener('pointerdown', (e) => { if (small1 && !small1.contains(e.target)) hush(false, true); }, true);
  UI.card.gain = gain; UI.card.whyNot = whyNot;
})(window.BT = window.BT || {});
