/* TIC TAC GO: the front door, and everything you can open in the middle of class.

   UI.title({canContinue, run, bygone})   -> {action:'continue'} | {action:'new', kit, honors} | {action:'daily', daily, seed, practice} | {action:'kindergarten'} | {action:'brought'}, another game has taken the place of this one
                                     what its words on the poster (src/cine/title.js) mean. What you bring, homework, records and settings open on top of it and come back
   UI.kindOf(run)                 -> 'Homework' | 'Second try' | 'A dare' | '' for a day of your own      UI.whereabouts(run) -> 'period 2, 21 hearts', in Summer School 'July, 26 hearts'
   UI.fate(run)                   -> what becomes of the day that is running when another one begins, one sentence, or '' if nothing is lost.   UI.leave(run, question, yes) asks, and is true if it may go
   UI.office()                    -> 'kindergarten' | null      what the school keeps: yearbook, records, and the way back to Timmy
   UI.pause(run, {on})            -> 'resume' | 'home' (saved, back to the title) | 'quit' (day thrown away, already confirmed).  The hall pass: in a fight and on the map
                                     on(events): somebody who writes down what is sold or taped in the bag (src/ui/card.js). Without it the bag is only looked at
   UI.rules()                     -> null
   UI.settings({door})            -> null | 'brought'      with the save as a word to copy. door: from the poster, where no day is running, another one can be brought in as well (BT.util.store)
   UI.sum(go event)               -> null      how a number comes about, for a tap on INK x PRESS: what is lit now, or else the last one that went off (UI.lastSum)
   UI.handle(action, run)         -> what a tap on the HUD comes to: {kind:'use' | 'pocket', id}, {leave:'home' | 'quit'} or null
   UI.el.kit(id, size, locked)    -> the picture of something you bring to school */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, { h, ask } = UI, { button, head, leaf, further } = UI.el, { sfx, calm } = UI.fx, { plain } = UI.words, { brush, blot, form } = BT.Ink;
  const R = BT.Rules, W = R.WORDS || {}, name = (id) => (R.TRINKETS[id] || {}).name || id, art = (id) => !!(BT.IconArt && BT.IconArt[id]);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  UI.today = today;
  /* which day this is, how far it has got, and what becomes of it when another one begins. Everybody who starts a day asks here first, and nobody loses one without having been told */
  UI.kindOf = (run) => (run.daily ? (run.practice ? 'Second try' : 'Homework') : run.dare ? 'A dare' : '');
  UI.whereabouts = (run) => (run.kinder ? 'Kindergarten, Timmy' : run.unpacked ? 'a new day' : `${run.summer ? 'July' : 'period ' + run.period}, ${run.hearts} ${run.hearts === 1 ? 'heart' : 'hearts'}`);
  const beaten = (run) => !!run && !!(run.summer || run.over === 'victory'), earnedOn = (run) => (UI.meta.get().history.find((q) => q.seed === run.seed && q.won) || {}).grade || 'S';       // he is crossed out, and that grade is theirs for good
  UI.fate = (run, it = 'The day') => (!run || run.unpacked || (run.over && !beaten(run)) ? '' : beaten(run) ? `Your ${earnedOn(run)} stays. Only July goes in the bin.` : run.daily && !run.practice ? 'Your homework is handed in as it is.' : run.passed ? `The principal stays beaten. Only ${run.deep ? 'the basement' : 'what he dropped'} goes in the bin.` : run.daily ? 'Your second try goes in the bin.' : `${it} you are in the middle of goes in the bin.`);      // passed: he is beaten, and the day is not over yet (UI.meta.keepWin)
  UI.leave = async (run, what = 'Start a new day?', yes = 'New day', it) => { const f = UI.fate(run, it); return !f || UI.confirm(`${what} ${f}`, yes, 'Keep it'); };

  UI.css(`
    .leaf { color: var(--ink); flex: none; } .leaf .tx, .leaf .fl, .leaf .kd { color: var(--ink); } .leaf .sign { color: inherit; }
    .hand { font-family: Hand; color: var(--blue); }
    /* the counter: whatever the school keeps. The words begin under the picture: on a small phone 'Timmy asks about you.' takes two lines, and pushed the name up into it */
    .notes1 { display: contents; } .notes1:empty { display: none !important; } .counter .filed:last-child:nth-child(odd) { grid-column: 1 / -1; min-height: 88px; } .counter { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 12px; padding: 4px 0 8px; } .filed { min-height: 128px; padding: 64px 12px 12px 14px; text-align: left; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; transform: rotate(var(--r)); transition: transform .14s var(--slap); color: var(--ink); }
    .filed:active { transform: rotate(0) scale(.95); } .filed .art { position: absolute !important; right: 10px; top: 10px; width: 62px; height: 62px; } .filed .nm { font-size: 21px; } .filed .s { font-size: 16px; line-height: 1.1; display: block; } .filed.wave .art { animation: no .4s 1s 3; }
    /* the hall pass */
    .pausing .panel { gap: 12px; } .pausing .menu { gap: 10px 12px; } .pausing .menu .btn.night { min-height: 56px; font-size: 20px; padding-inline: 4px 14px; } .pausing .row { justify-content: space-between; } .pausing .row .btn { flex: 0 1 auto; padding-inline: 8px; }
    /* show your work: squared paper, as it should be */
    .maths { padding: 24px 18px 16px 18px; min-height: 0; display: flex; flex-direction: column; } .maths .work { max-height: 56vh; } .maths .wk { color: var(--ink); } .maths .wk.to { border-color: var(--ink); } .maths .wk.mid { color: #6d635a; } .maths .wk.link { border-color: #b9ae9d; } .maths .eq { color: var(--blue); font-size: 28px; } .maths h3 { color: #c4300f; font: 19px/1.2 Pencil; padding: 6px 0 2px; }
    /* how you play */
    .how { min-height: 0; margin: 0 -8px; padding: 4px 8px 14px; } .five5 { padding: 8px 16px 8px 12px; } .r5 { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; align-items: center; padding: 8px 0 9px; } .r5 + .r5 { border-top: 2px solid #dccfb8; } .r5 canvas.les { display: block; } .r5 .nm { font-size: 20px; } .r5 .tx { font-size: 17px; line-height: 1.13; margin-top: 2px; }
    .how h3 { font: 24px/1.1 Thick; color: var(--paper); padding: 17px 2px 9px; } .wds { display: flex; flex-wrap: wrap; gap: 7px; } .wd { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 5px 13px 6px; color: #fffaf0; font: 19px/1 Thick; } .wd > :not(.skin) { position: relative; z-index: 1; } .wd:active { transform: scale(.95); }
    /* the form for it */
    .settings .form { padding: 12px 18px 10px 20px; display: grid; gap: 2px; margin: 0 0 4px; } .settings .form .set { grid-template-columns: 78px minmax(0, 1fr) auto; } .set .why { grid-column: 1 / -1; margin: -3px 4px 4px 0; font-size: 14px; line-height: 1.1; text-align: right; } .settings .form .set .v { color: var(--blue); } .settings .form .slide::after { background: var(--blue); } .settings .form .slide input::-webkit-slider-thumb { background: #fffaf0; } .settings .form .slide input::-moz-range-thumb { background: #fffaf0; }
    .settings .keep { display: flex; gap: 10px; margin-top: 6px; } .settings .keep > .btn { flex: 1; min-height: 56px; } .settings .forgets { font: 17px/1.2 Pencil; color: var(--paper); margin: 8px 4px 0; }
    .copyit textarea { min-height: 120px; }
    .settings .form .seg button { color: var(--ink); } .settings .form .seg button[aria-checked=true] { color: var(--paper); }
    @media (max-height: 700px) { .filed { min-height: 126px; padding-bottom: 14px; } .filed .art { top: 7px; } .own1 { padding-block: 12px; gap: 5px; } .own1 .tx { font-size: 18px; line-height: 1.16; } .own1 .half { padding-top: 4px; } .own1 .half .tx { font-size: 16.5px; line-height: 1.12; } .own1 .half .nm { font-size: 20px; } .thing .strip { padding-block: 3px 6px; } .thing .panel { gap: 6px; } .notes { gap: 9px; } .notes .tx { font-size: 17px; } }
    /* ---- it lies across: they are drawers on the side of the thumb. On a computer everything lies one below the other and is larger, on a phone it lies in two columns, and what one touches most is the one at the thumb */
    .side .office { --in: 540px; } .side:not(.short) .counter { grid-auto-rows: 176px; gap: 18px 16px; padding: 10px 0; } .side:not(.short) .filed { padding: 18px 16px 18px 20px; } .side:not(.short) .filed .art { zoom: 1.32; } .side:not(.short) .filed .nm { font-size: 25px; } .side:not(.short) .filed .s { font-size: 18px; } .side:not(.short) .office p.tx { font-size: 19px; }
    .side .pausing { --in: 480px; } .side:not(.short) .pausing .menu { flex: 1 1 0; grid-template-rows: 1.35fr 1fr 1fr; gap: 16px; max-height: 470px; margin-top: 8px; } .side:not(.short) .pausing .menu .btn.night { font-size: 23px; } .side:not(.short) .pausing .menu .huge { font-size: 36px; } .side .pausing .row { margin-top: auto; } .side .pausing .row .t { white-space: nowrap; }
    .side .settings { --in: 520px; } .side:not(.short) .settings .form { padding: 20px 24px 18px 26px; gap: 10px; flex: 0 1 430px; align-content: space-evenly; } .side:not(.short) .settings .form .set { grid-template-columns: 92px minmax(0, 1fr) auto; min-height: 56px; } .side:not(.short) .settings .form .lb { font-size: 21px; } .side:not(.short) .settings .form .seg button { font-size: 20px; min-height: 52px; } .side:not(.short) .settings .keep { margin-top: 10px; } .side .settings .seg button { min-width: 44px; }
    .side .sum { --in: 470px; } .side .maths { flex: 0 1 auto; } .side .maths .work { max-height: none; }
    .side .copyit.drawer { --in: 540px; } .side .copyit.drawer .leaf { flex: 0 1 auto; min-height: 0; } .side .copyit.drawer textarea { min-height: 44px; height: 300px; max-height: 100%; } .side.short .copyit.drawer .leaf { flex: 1 1 0; padding: 10px 14px; } .side.short .copyit.drawer textarea { height: 100%; }
    .side .rules { --in: 960px; } .side .how { display: grid; grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr); grid-template-rows: auto 1fr; gap: 0 28px; align-content: start; } .side .how > .leaf { grid-row: 1 / span 2; } .side .how h3 { padding-top: 8px; } .side:not(.short) .wds { gap: 11px; align-content: start; } .side:not(.short) .wd { min-height: 52px; font-size: 21px; padding-inline: 17px; } .side:not(.short) .r5 { padding: 11px 0 12px; } .side:not(.short) .five5 { padding: 12px 22px 12px 18px; }
    .side.short .how { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; } .side.short .how > .leaf { grid-row: auto; } .side.short .five5 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: repeat(3, auto); grid-auto-flow: column; gap: 0 22px; align-items: center; } .side.short .r5 { gap: 10px; align-self: stretch; padding: 6px 0 7px; } .side.short .r5 .nm { line-height: 1.05; } .side.short .r5 canvas.les { width: 62px !important; height: 45px !important; } .side.short .five5 > .r5:nth-of-type(4) { border-top: 0; }
    .side.short .office { --in: 610px; } .side.short .office .panel { display: grid; grid-template: auto minmax(0, 1fr) / 190px minmax(0, 1fr); gap: 0 20px; align-content: stretch; } .side.short .office .counter { grid-area: 1 / 2 / span 2; padding: 2px 0; gap: 12px; grid-auto-rows: minmax(0, 1fr); } .side.short .office .filed { min-height: 0; } .side.short .office .notes1 { align-self: end; } .side .office .notes1 { display: grid; gap: 9px; }
    .side.short .pausing { --in: 590px; } .side.short .pausing .panel { display: grid; grid-template: auto minmax(0, 1fr) / 196px minmax(0, 1fr); gap: 0 22px; } .side.short .pausing .menu { grid-area: 1 / 2 / span 2; grid-template-rows: 1fr 1fr 1.3fr; gap: 11px; } .side.short .pausing .menu .huge { order: 9; min-height: 0; } .side.short .pausing .row { align-self: end; }
    .side.short .settings { --in: 640px; } .side.short .settings .panel { display: grid; grid-template: auto minmax(0, 1fr) auto / 206px minmax(0, 1fr); gap: 0 20px; } .side.short .settings .form { grid-area: 1 / 2 / span 3; align-content: space-evenly; padding-block: 8px; margin: 0; } .side.short .settings .keep { flex-direction: column; grid-area: 3 / 1; margin: 0; } .side.short .settings .keep > .btn { flex: none; } .side.short .settings .forgets { grid-area: 2 / 1; margin: 6px 0; align-self: start; }
    .side.short .lefty .office .panel, .side.short .lefty .pausing .panel, .side.short .lefty .settings .panel { grid-template-columns: minmax(0, 1fr) var(--at); } .side.short .office .panel { --at: 190px; } .side.short .pausing .panel { --at: 196px; } .side.short .settings .panel { --at: 206px; }
    .side.short .lefty .office .head, .side.short .lefty .pausing .head, .side.short .lefty .settings .head { grid-column: 2; } .side.short .lefty .office .counter, .side.short .lefty .pausing .menu, .side.short .lefty .settings .form { grid-column: 1; } .side.short .lefty .office .notes1, .side.short .lefty .pausing .row, .side.short .lefty .settings .keep, .side.short .lefty .settings .forgets { grid-column: 2; }
    @media (hover: hover) and (pointer: fine) { .side .filed:hover:not(:active) { transform: rotate(0) scale(1.025); } .side .wd { transition: transform .12s ease-out; } .side .wd:hover:not(:active) { transform: translateY(-2px) rotate(-1deg); } .side .settings .seg button[aria-checked=false]:hover { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; } }
    @media (max-width: 374px) { .filed .art { zoom: .84; } .pausing .btn.plain { font-size: 20px; padding-inline: 8px 17px; } }
  `);

  // ================================================================ what you bring to school, and what lies on the counter
  const pic = (id, size, o = {}) => { const im = BT.Icons.img(id, size, Object.assign({ palette: 'color' }, o)); im.alt = ''; return im; };
  /* somebody draws the kits properly (icon kit_<id>). Until then, and for anything nobody has drawn: a lump under brown paper */
  function kit(id, size, locked) {
    if (art('kit_' + id)) { const el = h('span.pic', { style: `width:${size}px;height:${size}px` }, pic('kit_' + id, Math.round(size * 0.9), { spent: locked })); return el; }
    const D = K.dpr(), cv = BT.Ink.canvas(size * D, size * D); cv.style.width = cv.style.height = size + 'px'; cv.style.display = 'block'; cv.setAttribute('aria-hidden', 'true'); return K.stay(cv, (g) => {
    g.scale(size / 100 * D, size / 100 * D); g.translate(50, 50); form('-34,34! -40,2 -28,-24 -6,-32 18,-30 34,-14 38,10 33,35!', { w: [1.4, 5], seed: 7000 + id.length, step: 3 }).draw(g, locked ? C.soot : '#d98e3f', C.ink); if (locked) { g.translate(-50, -50); g.drawImage(K.sign('lock', 40, C.accent), 30, 34, 40, 40); return; }
    blot('14,-30! 34,-14 38,10 33,35! 12,35! 24,8', { seed: 7010, step: 3 }).fill(g, C.ink); brush('-39,4,2 -8,9,3 36,4,2', { seed: 7011 }).fill(g, C.paper); brush('-4,-32,2 0,2,3 -3,35,2', { seed: 7012 }).fill(g, C.paper); brush('-3,7,2 -15,-3,3 -20,7,3 -3,8,3 12,-4,3 15,7,3 -2,8,2', { seed: 7013 }).fill(g, C.paper); BT.Type.text(g, '?', -21, -9, 24, C.ink, { align: 'center' }); });
  }
  UI.el.kit = kit;
  /* a drawing each, 64 unit box, inked like the knickknacks */
  const BLUE = '#1729b4'; BT.IconArt = Object.assign(BT.IconArt || {}, {
    office_yearbook(g, P) {
      form('-20,-20! 21,-26! 27,19! -14,27!', { w: [0.6, 1.8] }).draw(g, P.light, P.ink); brush('-10,25,1 8,21,1.6 26,17,1').fill(g, P.ink); form('-27,-21! 14,-28! 21,17! -20,25!', { w: [1, 3] }).draw(g, P.hot, P.ink); blot('-27,-21! -19,-22.4! -12,23.6! -20,25!').fill(g, P.ink);
      form('-11,-17! 9,-20.4! 12.6,4! -7.4,7.6!', { w: [0.8, 2] }).draw(g, P.light, P.ink); blot('-9,-8 -6,-15 2,-17.4 9,-13 9.6,-6! 5,-10 0,-11 -4,-8 -5,-1!').fill(g, P.ink); blot('-3,-5 -1,-6 -.4,-4 -2,-3').fill(g, P.ink); blot('4.4,-6 6.4,-7 7,-5 5.4,-4').fill(g, P.ink); brush('-2,1,1 2.6,2,1.8 7,-1,1').fill(g, P.ink);
      brush('-4,14,1.4 4,12.6,3 15,10.6,1.4').fill(g, P.accent); form('5,-3! 19,-5! 20.6,9! 6.6,10.6!', { w: [0.8, 2] }).draw(g, P.light, P.ink); brush('8.6,-.6,1 12.8,3,3 17.4,6.4,1').fill(g, P.mono ? P.ink : BLUE); brush('16.6,-2,1 12.8,3,2.8 9.6,8,1').fill(g, P.mono ? P.ink : BLUE);
    },
    /* a notebook held together with tape, and two things in it that belong together */
    office_glossary(g, P) {
      form('-19,-24! 23,-27! 27,21! -15,26!', { w: [0.6, 1.8] }).draw(g, P.light, P.ink); form('-25,-24! 16,-28! 21,20! -20,25!', { w: [1, 3] }).draw(g, P.mono ? P.deep : '#6f86ff', P.ink); blot('-25,-24! -18,-24.8! -13,24.2! -20,25!').fill(g, P.ink);
      form('-11,-17! 12,-19.4! 14.4,2! -8.6,4.6!', { w: [0.8, 2] }).draw(g, P.light, P.ink); brush('-5,-12,1.6 3,-3,3 7,-1,1.2').fill(g, P.mono ? P.ink : BLUE); brush('6,-13,1.2 1,-6,3 -4,-1,1.4').fill(g, P.mono ? P.ink : BLUE); brush('-6,10.6,1.2 4,9.6,2 15,8.2,1.2').fill(g, P.light); brush('-5,16,1.2 3,15.4,2 10,14.4,1.2').fill(g, P.light);
      form('20,-30! 22.6,-20.6! 31,-18! 22.6,-15.4! 20,-6! 17.4,-15.4! 9,-18! 17.4,-20.6!', { w: [1.4, 3] }).draw(g, P.accent, P.ink);
    },
    office_records(g, P) {
      form('-24,-12! -20,-24! -5,-25! -2,-18! 24,-20! 27,22! -23,24!', { w: [1, 3] }).draw(g, P.accent, P.ink); form('-15,-27! 17,-23! 14,12! -18,8!', { w: [0.8, 2] }).draw(g, P.light, P.ink); brush('-10,-20,1 0,-19,1.8 11,-17.6,1').fill(g, P.ink); brush('-11,-14,1 -4,-13.4,1.6 4,-12.6,1').fill(g, P.ink);
      form('-28,-4! 22,-9! 27,23! -23,26!', { w: [1, 3.2] }).draw(g, P.accent, P.ink); blot('16,-8.4! 22,-9! 27,23! 17,23.8! 21,8').fill(g, P.ink); brush('-17,13,2 -12,3,3.4! -6,12,2.4! ', {}).fill(g, P.hot); brush('-15,10,1.4 -8,9.4,1.8').fill(g, P.hot); brush('1,7.4,1.6 9,6.8,2.4').fill(g, P.hot); brush('5,2.6,1.6 5.4,11.6,2.4').fill(g, P.hot);
    },
    office_kinder(g, P) {
      brush('-28,14,2 -18,4,5 -21,18,5 -8,6,5 -12,22,5 2,9,5 -2,24,4 12,14,3', { dry: 0.1 }).fill(g, P.accent); g.save(); g.rotate(-0.62); form('-19,-9! 13,-9.6! 13,8.6! -19,9!', { w: [1, 3] }).draw(g, P.deep, P.ink); form('13,-7! 20,-4.6 27,-1.6 27,1.4 20,3.8 13,6!', { w: [0.9, 2.4] }).draw(g, P.deep, P.ink); form('-13,-9.4! 7,-9.6! 7,8.8! -13,9!', { w: [0.8, 1.6] }).draw(g, P.light, P.ink); brush('-9,-5.4,1 -4,-5.8,1.8 3,-5.4,1').fill(g, P.ink); brush('-9,5.4,1 -2,5,1.8 3,5.4,1').fill(g, P.ink); blot('-8,-1.8 -3,-2.6 2,-1.8 3,1.4 -2,2.6 -8,2').fill(g, P.hot); blot('-19,3! 13,2.4! 13,8.6! -19,9!').fill(g, P.ink); g.restore();
      form('2,-16! 0,-29! 7,-22! 12,-31! 16,-22! 24,-27! 21,-14!', { w: [0.9, 2.4] }).draw(g, P.accent, P.ink); blot('12,-20 14.6,-20.4 14.6,-17.6 12,-17.4').fill(g, P.hot);
    },
  });

  const kitName = (id) => { const q = (R.KITS || {})[id] || {}; return q.short || q.name || id; };

  // ================================================================ title
  /* The poster is src/cine/title.js, and this is what its words mean. GO! goes on with the day that was put down; if there is none it begins one, and for somebody new that is Kindergarten. One small line in the disc says where you were, or else the
     one thing worth knowing before you go. Whatever else there is to say stands on the sheet behind its word */
  UI.title = ({ canContinue, run, bygone } = {}) => new Promise((done) => {
    const T = BT.Cine.title, m = UI.meta.get(), live = canContinue && !run.over, sort = live ? UI.kindOf(run).toLowerCase() : '', news = UI.meta.unseen(m), short = (s, or) => (s.length < 27 ? s : or), go = async (v) => { await T.go(); done(v); }, old = () => go({ action: 'continue' });      // a day you survived is only kept for its report card, and for the summer
    const line = live ? (sort ? `${sort}, ${run.summer ? 'July' : 'period ' + run.period}` : UI.whereabouts(run)) : canContinue ? 'summer school' : bygone ? 'new rules, so a new day' : news.length ? (news.length > 1 ? `${news.length} new things to bring` : 'something new to bring') : m.lost ? short(`found: ${name(m.lost.id)}`, 'something turned up') : m.capsule ? 'you buried something here' : null;
    const fresh = async () => {
      if (canContinue && !(await UI.leave(run, 'Start a new day?', 'New day', 'The one'))) return; await T.go();
      const pick = UI.meta.kinder() ? {} : await UI.bring(); if (pick) done(Object.assign({ action: 'new' }, pick)); else { T.enter(); ask1(); }
    };
    const daily = async () => { const d = await UI.daily({ going: canContinue ? run : null }); if (d === 'on') await old(); else if (d) await go(Object.assign({ action: 'daily', honors: 0 }, d)); }, office = async () => { if ((await UI.office()) === 'kindergarten') await go({ action: 'kindergarten' }); };
    const ask1 = () => T.ask({ line: line && line.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u2019/g, "'"), does: { go: canContinue ? old : fresh, 'new day': canContinue && !run.unpacked ? fresh : null, homework: daily, records: office, settings: async () => { if ((await UI.settings({ door: true })) === 'brought') await go({ action: 'brought' }); } }, names: { go: `GO! ${live ? 'Back to class' : canContinue ? 'On with it' : 'Start a day'}${line ? ', ' + line : ''}` } }); ask1(); UI.anew = () => { if (T.still && T.up && !UI.open) done({ action: 'brought' }); };      // the poster once more, because of what lies in the drawer now
  });
  /* what the school keeps about you. Whatever does not fit on the poster stands under it */
  UI.office = () => ask({ label: 'Records', back: null, cls: 'office drawer' }, (p, done) => {
    const m = UI.meta.get(), pens = m.unread || [], wrote = pens.length && R.SUBJECTS[pens[pens.length - 1]], beat = m.beatenFoes.length, notes = [m.lost ? `Somebody found your ${name(m.lost.id)}. Ask around.` : null, m.capsule ? `You buried a ${name(m.capsule.id)}. Your next day digs it up.` : null].filter(Boolean);
    const file = (id, label, sub, r, fn) => { const el = h('button.filed.leaf', { style: `--r:${r}deg`, onclick: () => { sfx('paper_lift'); fn(); } }, h('span.art', { 'aria-hidden': 'true' }, pic(art('office_' + id) ? 'office_' + id : 'office_kinder', 62)), h('span.nm', label), h('span.s', sub)); leaf(el, 'index', { seed: 'office' + id, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); return el; };
    const kinder = UI.kinder ? file('kinder', 'Kindergarten', m.runs ? 'Timmy asks about you.' : 'It started there.', 1.1, () => done('kindergarten')) : file('rules', 'How you play', 'It is tic-tac-toe. Mostly.', 1.1, () => UI.rules()); if (UI.kinder && !(m.past.timmy || {}).won) kinder.classList.add('wave');      // Kindergarten is being written again
    p.append(head('Records', { close: () => done(null), max: 280 }), h('div.counter',
      file('yearbook', 'Yearbook', wrote ? `${wrote.student} wrote in it.` : `${beat} beaten, ${m.feats.length} ${m.feats.length === 1 ? 'star' : 'stars'}`, -1.2, () => UI.yearbook()),
      file('glossary', W.glossaryBook.title, (m.newSyn || []).length ? 'Something new is in it.' : `${m.seenTrinkets.length} things, ${(m.synergies || []).length} ${(m.synergies || []).length === 1 ? 'synergy' : 'synergies'}`, 0.7, () => UI.glossary({ tab: (m.newSyn || []).length ? 'synergies' : 'things' })),
      file('records', 'Records', m.best.hit ? `Best GO! ${BT.util.fmt(m.best.hit)}` : 'Nothing yet.', 0.9, () => UI.records()), kinder), h('div.notes1', notes.map((s) => h('p.tx', s))));
  });

  // ================================================================ where the last number came from
  /* e: the last `go`. Everything in the order it was counted */
  UI.sum = (e) => ask({ label: 'Show your work', back: null, cls: 'sum drawer' }, (p, done) => {
    const T = R.TRINKETS, fmt = BT.util.fmt, num = (n) => (n >= 1e3 ? fmt(n) : String(Math.round(n * 100) / 100)), box = h('div.scroll.work', { tabindex: 0 }), row = (pc, label, v, cls = '') => h('div.wk' + cls, h('span.pc', pc || ''), h('span', label), h('b', v));
    const SYN = (id) => (String(id).startsWith('syn_') ? (W.synergies || {})[String(id).slice(4)] : null), who = (q) => (q.foe ? 'Their trick' : SYN(q.id) ? SYN(q.id).name : q.k ? R.MARKS[q.k].name : T[q.id] ? T[q.id].name : R.KITS[String(q.id).replace('kit_', '')] ? R.KITS[String(q.id).replace('kit_', '')].name : 'Something'), pic = (q) => (SYN(q.id) && UI.keyword ? UI.keyword(q.id.slice(4), { size: 17 }) : q.k ? K.mark(q.k, 28) : T[q.id] ? K.pic(q.id, 28) : null), P = e.parts || [], many = (n, s) => `${n} ${n === 1 ? s : s === 'X' ? 'X\u2019s' : s + 's'}`;
    const plus = (q, n) => row(pic(q), who(q) + (n > 1 ? `, ${n} times` : ''), '+' + num(q.press || q.ink)), grouped = (key) => { const all = new Map(); P.filter((q) => q[key] && (q.id || q.foe || (q.k && !q.line))).forEach((q) => { const k = q.id || q.k || 'foe', o = all.get(k); if (o) { o[key] += q[key]; o.n++; } else all.set(k, Object.assign({}, q, { n: 1 })); }); return [...all.values()].map((q) => plus(q, q.n)); };
    const squares = P.filter((q) => q.r !== undefined && q.ink && !q.id && !q.k && !q.foe), lens = new Map(), wet = P.filter((q) => q.soaked).reduce((n, q) => n + q.press, 0), link = P.find((q) => q.link); P.filter((q) => q.len).forEach((q) => { const o = lens.get(q.len) || { n: 0, press: 0 }; o.n++; o.press += q.press; lens.set(q.len, o); });
    /* PRESS is added up first and multiplied afterwards, wherever things lie in the bag: that is the most it can be. With something that multiplies the paper says so, and shows every step */
    const times = P.filter((q) => q.xpress); let now = P.reduce((n, q) => n + (q.press || 0), 0);
    box.append(row(null, `${many(squares.length, 'X')} in ${many(e.lines.length, 'line')}`, fmt(squares.reduce((n, q) => n + q.ink, 0))), ...grouped('ink'), row(null, 'INK', fmt(e.ink), '.to'), times.length ? h('h3', 'First everything adds up') : '', ...[...lens].sort((a, b) => b[0] - a[0]).map(([len, o]) => row(null, `${o.n > 1 ? o.n + ' lines' : 'a line'} of ${len}`, num(o.press))), wet ? row(null, 'fully soaked', '+' + num(wet)) : '', link ? row(null, `a chain of ${link.link + 1}`, '+' + num(link.press)) : '', ...grouped('press'), ...(times.length ? [row(null, 'so far', num(now), '.far'), h('h3', 'Then everything multiplies')] : []), ...times.map((q) => { const was = now; now *= q.xpress; return row(pic(q), [who(q), h('small', `${num(was)} \u00d7 ${num(q.xpress)} = ${num(now)}`)], '\u00d7' + num(q.xpress), '.mul'); }), row(null, 'PRESS', num(e.press), '.to'), h('div.eq', `${fmt(e.ink)} \u00d7 ${num(e.press)} = ${fmt(e.damage)}`));
    const sheet = h('div.maths.leaf', box); leaf(sheet, 'squared', { seed: 'sum' + e.damage }); further(box, true); p.append(head('Show your work', { size: 34, max: 290, sub: e.held ? (e.held === 1 ? 'held once' : `held ${e.held} times`) : null, close: () => done(null) }), sheet);
  });

  /* the same for what is lit just now. It is counted on a copy, so looking changes nothing, and if that comes to another number than the one on GO! nobody shows it */
  function counted(run) {
    const D = run.duel, w = R.worth(run), S = R.imagine(run), x = { k: 0, held: D.held, how: 'go', lines: S.rows('X') }; S.fire('going', x); S.marks('going', x); x.lines = S.rows('X'); if (!x.lines.length) return null; S.sim = false; try { S.count(x); } finally { S.sim = true; }
    return x.ink === w.ink && x.press === w.press ? { lines: x.lines, parts: x.parts, ink: x.ink, press: x.press, damage: x.damage, held: D.held } : null;
  }

  // ================================================================ how you play
  /* the heart of it, drawn. 100 x 64 units each, with the marks of the page itself */
  const L = () => BT.Look, put1 = (g, x, y, f) => { g.save(); g.translate(x, y); f(); g.restore(); }, card1 = (g, pts, c) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = c; g.fill(); }, says1 = (g, s, x, y, z, c) => { g.font = `${z}px Thick`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, x, y + z * 0.355); };
  const HOW = {      // what they say: W.help
    tic: (g) => { put1(g, 27, 32, () => L().X(g, 44, { v: 1 })); put1(g, 74, 32, () => L().O(g, 42, { v: 2 })); },
    lit: (g) => { L().ready(g, [{ dir: 'h', cells: [0, 1, 2].map((c) => ({ r: 0, c, soak: 0, seed: c })) }], { size: 31, x0: 19, y0: 32, t: 0.4 }); [0, 1, 2].forEach((c) => put1(g, 19 + 31 * c, 32, () => L().X(g, 31, { v: c }))); },
    choose: (g) => { card1(g, [[1, 20], [44, 18.6], [43, 45], [2, 44]], C.ink); card1(g, [[3, 21.8], [42, 20.6], [41, 42], [4, 41.6]], '#fffaf0'); says1(g, 'HOLD', 22.6, 31.4, 13.5, C.ink); for (const [x, y, c] of [[-2.4, -2.4, L().C.blue], [2.4, 2.4, L().C.red], [0, 0, L().C.ink]]) { g.beginPath(); g.arc(73 + x, 32 + y, 24, 0, BT.Ink.TAU); g.fillStyle = c; g.fill(); } says1(g, 'GO!', 73, 32, 18, L().C.yellow); },
    soak: (g) => { put1(g, 50, 32, () => { L().soak(g, 58, 2, { seed: 3 }); L().X(g, 48, { v: 3, soak: 2 }); }); },
    red: (g) => put1(g, 50, 32, () => L().red(g, 52, { v: 1, t: 0.4 })),
  };
  const drawn = (f, w) => { const D = K.dpr(), cv = BT.Ink.canvas(w * D, w * 0.72 * D); K.stay(cv, (g) => { g.scale(w / 108 * D, w / 108 * D); g.translate(4, 6); f(g); }); cv.className = 'les'; cv.style.width = w + 'px'; cv.style.height = w * 0.72 + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv; };
  UI.rules = () => ask({ label: 'How you play', back: null, cls: 'rules drawer' }, (p, done) => {
    const w = BT.Stage.ui.W < 375 ? 82 : 92, G = W.glossary || {}, word = (id) => h('button.wd', { 'aria-label': G[id].name, onclick: (e) => { sfx('tap'); K.tell({ head: G[id].name, text: G[id].say }, e.currentTarget); } }, G[id].key && BT.Type.KEYS[G[id].key] ? h('span.kwd', h('span.kw.key.k-' + G[id].key, G[id].name)) : h('span', G[id].name));
    const sheet = h('div.leaf.five5', W.help.rows.map(([k, t, s]) => h('div.r5', drawn(HOW[k], w), h('div', h('div.nm', W.curly(t)), h('p.tx', { html: plain(W.curly(s)) }))))); leaf(sheet, 'index', { seed: 'how', line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3', big: true });
    K.letters(); p.append(head('How you play', { size: 34, max: 280, close: () => done(null) }), further(h('div.scroll.how', { tabindex: 0 }, sheet, h('h3', 'Words'), h('div.wds.dusk', ['lit', 'ink', 'press', 'go', 'hold', 'stroke', 'soaked', 'fully', 'dizzy', 'red', 'chain', 'page', 'special', 'contraband'].filter((id) => G[id]).map(word))))); p.querySelectorAll('.wd').forEach((b) => K.paper(b, { fill: '#3b332f', seed: b.textContent, jitter: 3, w: [0.6, 1.4] }));
  });

  // ================================================================ the hall pass: a minute off, wherever you are
  UI.pause = (run, o = {}) => ask({ label: 'Paused', back: 'resume', cls: 'pausing drawer' }, (p, done) => {
    const D = run && run.duel, fight = !!(D && !D.finished && (R.phase ? /duel|finish/.test(R.phase(run)) : true)), night = (label, fn, cls) => button(label, fn, { kind: 'night', cls }), lines = (W.paper && W.paper.pass.lines) || ['Back by: probably.'], sort = UI.kindOf(run), honor = run.honors && R.HONORS[run.honors - 1];
    p.append(head('Hall pass', { size: 36, sub: [sort, honor && honor.name].filter(Boolean).map((q) => q + '. ').join('') + lines[((run.seed || 0) + run.period * 3 + (run.taps || 0)) % lines.length] }),
      h('div.menu', button('Back to it', () => done('resume'), { first: true, cls: 'huge' }), night('Your bag', () => UI.bag(run, fight || !o.on ? { look: true } : { on: o.on })), night(W.glossaryBook.title, () => UI.glossary({ tab: (UI.meta.get().newSyn || []).length ? 'synergies' : 'things' })), night('Settings', () => UI.settings()), night('How you play', () => UI.rules(), 'last')),
      /* the two ways out never move, whatever else is on here: home at the bottom left, out at the bottom right. Somebody has lost a day because they did */
      h('div.row', button('Go home', () => done('home'), { kind: 'quiet', sub: BT.util.store.keeps ? 'it is saved' : 'until you close this' }), button('Drop out', async () => {
        if (!(await UI.confirm(`Drop out? ${beaten(run) ? `Your ${earnedOn(run)} stays. Only July is over.` : `${sort === 'Homework' ? 'Your homework is handed in as it is' : 'This day is over if you do'}, and nothing in your bag comes home with you.`}`, 'Drop out', 'Stay'))) return;
        if (!run.taps && !(run.trail || []).length) UI.meta.handIn(run); done('quit');      // a day on which nothing has happened yet gets no card, but homework is homework
      }, { kind: 'quiet' })));
  });
  /* as long as the picture is not there yet: the same outline as in rooms.js */
  const heartSign = (size) => { const D = K.dpr(), cv = BT.Ink.canvas(size * D, size * D); K.stay(cv, (g) => { g.scale(size / 46 * D, size / 46 * D); g.translate(23, 23); form('0,-9! -7,-18 -18,-16 -20,-4 -12,9 0,20! 12,9 20,-4 18,-16 7,-18', { w: [1.4, 4.6], seed: 81001, step: 2, rough: 0.5 }).draw(g, C.red, C.ink); }); cv.className = 'sign'; cv.style.width = cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv; };
  UI.el.heart = (size) => (art('heart') ? pic('heart', size) : heartSign(size));

  // ================================================================ settings
  /* The whole game as one word. It is ready before anybody asks for it: a phone only lets somebody copy in the same moment in which he has tapped */
  function saveButton() {
    let word = null; if (BT.Game && BT.Game.save) BT.Game.save(); const ready = BT.util.store.code().then((s) => { word = s; return s; }), b = button('Copy my save', async () => { const ok = await UI.copy(word || (await ready)); if (!ok) return; sfx('stamp'); b.querySelector('.t').textContent = 'Copied'; b.querySelector('.s').textContent = 'keep it in a note'; UI.live('Copied. Keep it in a note.'); }, { kind: 'plain', seed: 'savecopy', sub: 'one long word', id: 'copysave' }); return b;
  }
  /* what is in it, in one line */
  const contents = (q) => { const m = q.meta || {}, n = (m.beatenFoes || []).length, s = (m.feats || []).length, day = q.run && !q.run.over && q.run.v === R.EDITION ? UI.whereabouts(q.run) : null; return [day ? `A day in ${day}` : 'No day running', `${n} beaten`, `${s} ${s === 1 ? 'star' : 'stars'}`].join(', ') + '.'; };
  /* two games that have both gone on, one here and one in the account: only one of them can. BT.keep keeps the other for a rainy day. -> 'here' | 'there' */
  UI.which = async (here, there) => ((await UI.confirm(`You have two games. In your account: ${contents(there)} On this phone: ${contents(here)} Which one goes on?`, 'The account', 'This phone')) ? 'there' : 'here');
  UI.bring1 = () => ask({ label: 'Bring a save', back: null, cls: 'copyit drawer' }, (p, done) => {
    const t = h('textarea', { rows: 6, 'aria-label': 'Your save', placeholder: 'Hold your finger here, then paste.', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' }); t.addEventListener('contextmenu', (e) => e.stopPropagation()); const box = h('div.slip.leaf', t); leaf(box, 'index', { seed: 'bringit', line: 999 });
    const say = h('p.sub', 'The long word that begins with TTG.'), top = head('Bring a save', { size: 34, close: () => done(null) }); top.querySelector('.ttl').append(say);
    const go = async () => {
      const q = await BT.util.store.read(t.value); if (!q) { sfx('deny'); say.textContent = t.value.trim() ? 'Something is missing. Copy all of it, up to the last dot.' : 'There is nothing in here yet.'; UI.live(say.textContent); return; }
      if (!(await UI.confirm(`${contents(q)} It takes the place of the game in this window.`, 'Bring it in', 'Not now'))) return; BT.util.store.put(q); for (const k in q.settings || {}) if (k in UI.prefs) UI.setPref(k, q.settings[k]); sfx('stamp'); done('brought');
    };
    p.append(top, box, h('div.foot', button('Bring it in', go, { first: true, id: 'bringin' })));
  });
  /* where all of this is kept, if there is anything to say about it */
  const kept = () => { const s = BT.keep ? BT.keep.state : 'none', here = BT.util.store.keeps; return s === 'kept' ? 'Your game is kept in your Claude account.' : s === 'apart' ? 'Your account has another game. Go home and you can pick one.' : !here ? 'This window keeps nothing once it is closed. Copy your save first.' : s === 'none' ? null : 'Your account does not answer. Your game is kept on this phone.'; };
  UI.settings = ({ door } = {}) => ask({ label: 'Settings', back: null, cls: 'settings drawer' }, (p, done) => {
    const P = UI.prefs;
    const slider = (label, key, test) => { const v = h('span.v'), i = h('input', { type: 'range', min: 0, max: 10, step: 1, 'aria-label': label, value: Math.round(P[key] * 10), oninput: () => { UI.setPref(key, i.value / 10); show(); }, onchange: () => sfx(test) }), show = () => { v.textContent = +i.value ? i.value : 'off'; wrap.style.setProperty('--v', i.value / 10); }, wrap = h('span.slide', i); const row = h('label.set', h('span.lb', label), wrap, v); K.attach(wrap, (g, w, hh, s) => { brush(`2,${hh / 2},4 ${w * 0.4},${hh / 2 - 1},8 ${w - 2},${hh / 2},5`, { rough: 1.2, seed: s }).fill(g, C.ink); }, { bleed: 0 }); show(); return row; };
    const choice = (label, list, get, set, note) => { const box = h('span.seg', { role: 'radiogroup', 'aria-label': label }), paint = () => [...box.children].forEach((b, i) => { const on = list[i][1] === get(); b.setAttribute('aria-checked', on); K.inked(b, on ? C.paper : C.ink, (g, w, hh, s) => { if (on) K.pull(g, w, hh, C.ink, s); }, { seed: label + i }); }); list.forEach(([t, v]) => box.append(h('button', { role: 'radio', onclick: () => { sfx('tap'); set(v); paint(); } }, h('span', t)))); paint(); return h('div.set', h('span.lb', label), box, note ? h('small.why', note) : null); };
    const sheet = h('div.form.leaf', slider('Music', 'music', 'tap'), slider('Sounds', 'sfx', 'stamp'),
      choice('Speed', [['1\u00d7', 1], ['1.5\u00d7', 1.5], ['2\u00d7', 2]], () => P.speed, (v) => UI.setPref('speed', v)),
      choice('Motion', [['Auto', null], ['Full', false], ['Calm', true]], () => P.calm, (v) => UI.setPref('calm', v)),
      choice('Graphics', [['Normal', false], ['Half', true]], () => P.twos, (v) => UI.setPref('twos', v), 'Recommended for slower devices')); leaf(sheet, 'index', { seed: 'form7b', line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' });
    p.append(head('Settings', { close: () => done(null) }), sheet, h('div.keep', saveButton(), door ? button('Bring a save', async () => { if (await UI.bring1()) done('brought'); }, { kind: 'plain', seed: 'savebring', sub: 'from somewhere else', id: 'bringsave' }) : null), kept() ? h('p.forgets', kept()) : null);
  });

  // ================================================================ a tap on the HUD
  UI.handle = async (a, run) => {
    if (!a) return null; const D = run.duel, slip = (name, text) => { sfx('tap'); UI.peek(run, { name, text }); return null; };
    if (a.kind === 'use') return a;
    /* a thing is looked at without stopping anything; the big card is one more tap away (UI.peek.more) */
    if (a.kind === 'knack') { UI.peek(run, { trinket: a.id }); return null; } if (a.kind === 'mark') { UI.peek(run, { mark: a.id }); return null; } if (a.kind === 'marks') { UI.peek(run, { marks: a.ids }); return null; } if (a.kind === 'pocket') { UI.peek(run, { pocket: a.id }); return null; }
    if (a.kind === 'menu') { sfx('tap'); const r = await UI.pause(run); return r === 'resume' ? null : { leave: r }; }
    if (a.kind === 'foe') { sfx('tap'); await UI.foe(run); return null; }
    if (a.kind === 'sum') { const e = (D && !D.over && D.lit.length && counted(run)) || UI.lastSum, t = e ? null : BT.Hud.tell('sum'); if (e) { sfx('tap'); await UI.sum(e); } else if (t) slip(t.name, t.text); return null; }
    if (a.kind === 'hearts') return slip(W.hearts.name, W.hearts.text);
    if (a.kind === 'candy') return slip(W.candy.name, `${W.candy.text} ${W.candy.flavor}`);
    return null;
  };
})(window.BT = window.BT || {});
