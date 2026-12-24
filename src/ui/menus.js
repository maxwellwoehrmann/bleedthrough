/* BLEEDTHROUGH: the front door, and everything you can open in the middle of class.

   UI.title({canContinue, run})   -> {action:'continue'} | {action:'new', kit, honors} | {action:'daily', daily, seed, practice} | {action:'kindergarten'}
                                     what you bring, homework and the front office open on top of it and come back
   UI.office()                    -> 'kindergarten' | null      yearbook, records, settings, and the way back to Timmy
   UI.choices()                   -> is there anything to choose from yet? Before that a new day goes straight to class
   UI.pause(run, {on})            -> 'resume' | 'home' (saved, back to the title) | 'quit' (day thrown away, already confirmed).  The hall pass: in a fight and on the map
                                     on(events): somebody who writes down what is sold or taped in the case. Without it the case is only looked at
   UI.thing(run, {trinket | pocket: id}, {canUse})  -> {kind:'use' | 'pocket', id} | null      one of your things up close; the others are on the strip below it
   UI.foe(run) UI.rules(run) UI.settings()  -> null
   UI.sum(score events)           -> null      how the last number came about. UI.lastSum is what the pass offers
   UI.handle(action, run)         -> what a tap on the HUD comes to: {kind:'use' | 'pocket', id}, {leave:'home' | 'quit'} or null
   UI.el.kit(id, size, locked)    -> the picture of something you bring to school */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, { h, ask } = UI, { button, head, gradeStamp, slot, slots, leaf } = UI.el, { sfx, calm } = UI.fx, { plain, kindWord } = UI.words, { brush, blot, form } = BT.Ink;
  const R = BT.Rules, W = R.WORDS || {}, name = (id) => (R.TRINKETS[id] || {}).name || id, art = (id) => !!(BT.IconArt && BT.IconArt[id]), says = (t, id) => (((t && t[id]) || {}).name) || id;
  const many = (n) => (n ? `${n} ${n === 1 ? 'thing' : 'things'}` : 'empty');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  UI.today = today;

  UI.css(`
    .leaf { color: var(--ink); flex: none; } .leaf .tx, .leaf .fl, .leaf .kd { color: var(--ink); } .leaf .sign { color: inherit; }
    .hand { font-family: Hand; color: var(--blue); }
    /* the front office: four things on the counter */
    .counter { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 12px; padding: 4px 0 8px; } .filed { min-height: 128px; padding: 14px 12px 12px 14px; text-align: left; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; transform: rotate(var(--r)); transition: transform .14s var(--slap); color: var(--ink); }
    .filed:active { transform: rotate(0) scale(.95); } .filed .art { position: absolute !important; right: 10px; top: 10px; width: 62px; height: 62px; } .filed .nm { font-size: 21px; } .filed .s { font-size: 16px; line-height: 1.1; display: block; } .filed.wave .art { animation: no .4s 1s 3; }
    /* the hall pass */
    .hpass { padding: 47px 20px 18px 22px; transform: rotate(-1deg); margin: 2px 2px 6px; display: grid; gap: 3px; } .hpass p { display: grid; grid-template-columns: 62px 1fr; gap: 8px; align-items: baseline; min-height: 27px; } .hpass .kd { font-size: 17px; } .hpass .hand { font-size: 21px; line-height: 1.04; } .hpass .own { display: flex; align-items: center; gap: 14px; font: 21px/1 Display; padding-top: 5px; } .hpass .own span { display: inline-flex; align-items: center; gap: 4px; }
    .pausing .panel { gap: 10px; } .pausing .menu { gap: 8px 14px; }
    /* one of your things, on the desk in front of you */
    .thing .panel { gap: 10px; } .thing .held1 { min-height: 0; overflow: hidden auto; scrollbar-width: none; touch-action: pan-y; margin: 0 -16px; padding: 2px 16px 6px; } .thing .held1::-webkit-scrollbar { display: none; } .thing .strip, .thing .foot { flex: none; } .own1 { padding: 16px 20px 16px 22px; display: grid; gap: 7px; transform: rotate(-.7deg); margin: 6px 0 2px; touch-action: pan-y; } .own1 .top { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 14px; align-items: center; } .own1 .tx { font-size: 20px; line-height: 1.2; } .own1 .tx b { color: #c4300f; } .own1 .fl { font-size: 17px; }
    .own1 .top > .stamp { position: absolute !important; right: 2px; top: -3px; transform: rotate(9deg); } .own1 .kd { margin-top: 5px; } .own1 .half { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 10px; border-top: 2.5px solid var(--ink); padding-top: 7px; } .own1 .half .tx { grid-column: 1 / -1; font-size: 18px; } .own1 .half .nm { font-size: 21px; align-self: center; }
    .own1 .marks8 { display: flex; flex-wrap: wrap; gap: 4px 14px; } .marks8 span { display: inline-flex; align-items: center; gap: 5px; font: 16px/1 FellSC; } .own1 .left { font: 19px/1.1 Hand; color: #c4300f; } .own1 .tx.pl { font-size: 17px; line-height: 1.14; color: #3b2f28; }
    .thing .strip { display: flex; gap: 8px; justify-content: safe center; overflow-x: auto; overflow-y: hidden; touch-action: pan-x; margin: 0 -16px; padding: 8px 16px 10px; flex: none; } .thing .strip .tile { flex: 0 0 52px; min-height: 58px; align-content: center; } .thing .strip i { flex: 0 0 2px; background: var(--soot); margin: 6px 2px; }
    /* who sits there, and what they do about it */
    .notes { display: grid; gap: 12px; padding: 4px 0 8px; } .notes .leaf { padding: 14px 18px 15px 20px; } .notes .leaf:nth-child(odd) { transform: rotate(-.8deg); } .notes .leaf:nth-child(even) { transform: rotate(.7deg); } .notes .nm { font-size: 23px; margin: 1px 0 3px; } .notes .tx { font-size: 18px; } .notes .worse { font: 19px/1.1 Hand; color: #c4300f; margin-top: 5px; display: block; }
    /* show your work: squared paper, as it should be */
    .maths { padding: 24px 18px 16px 18px; min-height: 0; display: flex; flex-direction: column; } .maths .work { max-height: 56vh; } .maths .wk { color: var(--ink); } .maths .wk.to { border-color: var(--ink); } .maths .wk.mid { color: #6d635a; } .maths .wk.link { border-color: #b9ae9d; } .maths .eq { color: var(--blue); font-size: 28px; } .maths h3 { color: #c4300f; font: 19px/1.2 FellSC; padding: 6px 0 2px; }
    /* how you play */
    .how { display: flex; flex-direction: column; gap: 10px; min-height: 0; margin: 0 -8px; padding: 4px 8px 10px; } .how .leaf { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 13px; align-items: center; padding: 10px 16px 11px 14px; } .how .leaf:nth-child(4n + 1) { transform: rotate(-.6deg); } .how .leaf:nth-child(4n + 3) { transform: rotate(.6deg); } .how .leaf canvas.les { display: block; } .how .nm { font-size: 20px; } .how .tx { font-size: 17px; line-height: 1.13; margin-top: 2px; } .hit1.leaf { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; gap: 3px; align-items: start; padding: 24px 12px 13px; flex: none; color: var(--ink); } .hit1 > div { display: grid; justify-items: center; text-align: center; gap: 3px; min-width: 0; } .hit1 b { font: 21px/1 Display; } .hit1 span { font: 16px/1.05 Fell; text-wrap: balance; } .hit1 i { font: 25px/1 Display; color: var(--hot); padding-top: 20px; } .pausing .hit1 { transform: rotate(.8deg); margin: 0 3px; } .how h3.hd3 { padding: 0 4px; } .how h3 { font: 26px/1.1 Display; color: var(--accent); padding: 8px 4px 0; }
    .how .moves { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; padding: 24px 16px 12px 18px; } .mv { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; min-height: 48px; } .mv + .mv { border-top: 2px solid var(--ink); } .mv .pc { grid-row: span 1; } .mv.wd { grid-template-columns: minmax(0, 1fr); padding: 5px 0 3px; } .mv.wd .tx { grid-column: 1; margin-top: -1px; } .mv .tx { grid-column: 2 / -1; font-size: 16px; margin: -3px 0 5px; line-height: 1.12; } .hinted { font: 19px/1.15 Hand; color: var(--accent); text-align: center; padding: 0 8px 2px; flex: none; }
    /* the form for it */
    .settings .form { padding: 12px 18px 10px 20px; display: grid; gap: 2px; margin: 0 0 4px; } .settings .form .set { grid-template-columns: 78px minmax(0, 1fr) auto; } .settings .form .set .v { color: var(--blue); } .settings .form .slide::after { background: var(--blue); } .settings .form .slide input::-webkit-slider-thumb { background: var(--accent); } .settings .form .slide input::-moz-range-thumb { background: var(--accent); }
    .settings .form .seg button { color: var(--ink); } .settings .form .seg button[aria-checked=true] { color: var(--paper); } .settings .form .fine { font: 16px/1.1 FellSC; color: #6d635a; text-align: right; }
    @media (max-height: 700px) { .filed { min-height: 126px; padding-bottom: 14px; } .filed .art { top: 7px; } .own1 { padding-block: 12px; gap: 5px; } .own1 .tx { font-size: 18px; line-height: 1.16; } .own1 .half { padding-top: 4px; } .own1 .half .tx { font-size: 16.5px; line-height: 1.12; } .own1 .half .nm { font-size: 20px; } .thing .strip { padding-block: 3px 6px; } .thing .panel { gap: 6px; } .notes { gap: 9px; } .notes .tx { font-size: 17px; } }
    @media (max-width: 374px) { .filed .art { zoom: .84; } .pausing .btn.plain { font-size: 20px; padding-inline: 8px 17px; } }
  `);

  // ================================================================ what you bring to school, and what lies on the counter of the office
  const pic = (id, size, o = {}) => { const im = BT.Icons.img(id, size, Object.assign({ palette: 'color' }, o)); im.alt = ''; return im; };
  /* somebody draws the kits properly (icon kit_<id>). Until then, and for anything nobody has drawn: a lump under brown paper */
  function kit(id, size, locked) {
    if (art('kit_' + id)) { const el = h('span.pic', { style: `width:${size}px;height:${size}px` }, pic('kit_' + id, Math.round(size * 0.9), { spent: locked })); return el; }
    const D = K.dpr(), cv = BT.Ink.canvas(size * D, size * D), g = cv.getContext('2d'); g.scale(size / 100 * D, size / 100 * D); g.translate(50, 50); cv.style.width = cv.style.height = size + 'px'; cv.style.display = 'block'; cv.setAttribute('aria-hidden', 'true');
    form('-34,34! -40,2 -28,-24 -6,-32 18,-30 34,-14 38,10 33,35!', { w: [1.4, 5], seed: 7000 + id.length, step: 3 }).draw(g, locked ? C.soot : '#d98e3f', C.ink); if (locked) { g.translate(-50, -50); g.drawImage(K.sign('lock', 40, C.accent), 30, 34, 40, 40); return cv; }
    blot('14,-30! 34,-14 38,10 33,35! 12,35! 24,8', { seed: 7010, step: 3 }).fill(g, C.ink); brush('-39,4,2 -8,9,3 36,4,2', { seed: 7011 }).fill(g, C.paper); brush('-4,-32,2 0,2,3 -3,35,2', { seed: 7012 }).fill(g, C.paper); brush('-3,7,2 -15,-3,3 -20,7,3 -3,8,3 12,-4,3 15,7,3 -2,8,2', { seed: 7013 }).fill(g, C.paper); BT.Type.text(g, '?', -21, -9, 24, C.ink, { align: 'center' }); return cv;
  }
  UI.el.kit = kit;
  /* a drawing each, 64 unit box, inked like the knickknacks */
  const BLUE = '#1729b4'; BT.IconArt = Object.assign(BT.IconArt || {}, {
    office_yearbook(g, P) {
      form('-20,-20! 21,-26! 27,19! -14,27!', { w: [0.6, 1.8] }).draw(g, P.light, P.ink); brush('-10,25,1 8,21,1.6 26,17,1').fill(g, P.ink); form('-27,-21! 14,-28! 21,17! -20,25!', { w: [1, 3] }).draw(g, P.hot, P.ink); blot('-27,-21! -19,-22.4! -12,23.6! -20,25!').fill(g, P.ink);
      form('-11,-17! 9,-20.4! 12.6,4! -7.4,7.6!', { w: [0.8, 2] }).draw(g, P.light, P.ink); blot('-9,-8 -6,-15 2,-17.4 9,-13 9.6,-6! 5,-10 0,-11 -4,-8 -5,-1!').fill(g, P.ink); blot('-3,-5 -1,-6 -.4,-4 -2,-3').fill(g, P.ink); blot('4.4,-6 6.4,-7 7,-5 5.4,-4').fill(g, P.ink); brush('-2,1,1 2.6,2,1.8 7,-1,1').fill(g, P.ink);
      brush('-15,-20,1.4 -2,-8,4.4 9,3,4 18,12,1.2', { rough: 0.6 }).fill(g, P.light); brush('-14,-19.4,.8 -2,-8,3 9,3,2.8 17,11,.8', { rough: 0.5 }).fill(g, P.mono ? P.ink : BLUE); brush('-4,14,1.4 4,12.6,3 15,10.6,1.4').fill(g, P.accent);
    },
    office_records(g, P) {
      form('-24,-12! -20,-24! -5,-25! -2,-18! 24,-20! 27,22! -23,24!', { w: [1, 3] }).draw(g, P.accent, P.ink); form('-15,-27! 17,-23! 14,12! -18,8!', { w: [0.8, 2] }).draw(g, P.light, P.ink); brush('-10,-20,1 0,-19,1.8 11,-17.6,1').fill(g, P.ink); brush('-11,-14,1 -4,-13.4,1.6 4,-12.6,1').fill(g, P.ink);
      form('-28,-4! 22,-9! 27,23! -23,26!', { w: [1, 3.2] }).draw(g, P.accent, P.ink); blot('16,-8.4! 22,-9! 27,23! 17,23.8! 21,8').fill(g, P.ink); brush('-17,13,2 -12,3,3.4! -6,12,2.4! ', {}).fill(g, P.hot); brush('-15,10,1.4 -8,9.4,1.8').fill(g, P.hot); brush('1,7.4,1.6 9,6.8,2.4').fill(g, P.hot); brush('5,2.6,1.6 5.4,11.6,2.4').fill(g, P.hot);
    },
    office_kinder(g, P) {
      brush('-28,14,2 -18,4,5 -21,18,5 -8,6,5 -12,22,5 2,9,5 -2,24,4 12,14,3', { dry: 0.1 }).fill(g, P.accent); g.save(); g.rotate(-0.62); form('-19,-9! 13,-9.6! 13,8.6! -19,9!', { w: [1, 3] }).draw(g, P.deep, P.ink); form('13,-7! 20,-4.6 27,-1.6 27,1.4 20,3.8 13,6!', { w: [0.9, 2.4] }).draw(g, P.deep, P.ink); form('-13,-9.4! 7,-9.6! 7,8.8! -13,9!', { w: [0.8, 1.6] }).draw(g, P.light, P.ink); brush('-9,-5.4,1 -4,-5.8,1.8 3,-5.4,1').fill(g, P.ink); brush('-9,5.4,1 -2,5,1.8 3,5.4,1').fill(g, P.ink); blot('-8,-1.8 -3,-2.6 2,-1.8 3,1.4 -2,2.6 -8,2').fill(g, P.hot); blot('-19,3! 13,2.4! 13,8.6! -19,9!').fill(g, P.ink); g.restore();
      form('2,-16! 0,-29! 7,-22! 12,-31! 16,-22! 24,-27! 21,-14!', { w: [0.9, 2.4] }).draw(g, P.accent, P.ink); blot('12,-20 14.6,-20.4 14.6,-17.6 12,-17.4').fill(g, P.hot);
    },
    office_settings(g, P) {
      form('-23,-27! 21,-29! 24,25! -21,28!', { w: [1.2, 3.4] }).draw(g, P.light, P.ink); for (const [x, y] of [[-15, -19], [14, -21], [17, 17], [-13, 19]]) blot(`${x - 2},${y} ${x},${y - 2} ${x + 2},${y} ${x},${y + 2}`).fill(g, P.ink);
      for (let i = 0; i < 9; i++) { const a = -3.9 + i * 0.58, c = Math.cos(a), s = Math.sin(a); brush(`${c * 18.4},${s * 18.4 + 1},1 ${c * 21.6},${s * 21.6 + 1},${i > 6 ? 3 : 2}`).fill(g, i > 6 ? P.hot : P.ink); } form('-13,1 -9,-9 1,-13 11,-8 14,2 9,11 0,14 -10,11', { w: [1.2, 4] }).draw(g, P.deep, P.ink); blot('8,-10 14,2 9,11 0,14 -4,13 6,7').fill(g, P.ink); brush('0,1,2 7,-6,4 13.6,-12.6,2.4').fill(g, P.accent);
    },
  });

  /* what has turned up on your bed since you last looked there */
  const unseen = (m) => m.kits.filter((id) => !(m.shown || []).includes(id));
  UI.choices = () => { const m = UI.meta.get(); return (m.honors || 0) > 0 || m.kits.length > 0; };
  const kitName = (id) => { const q = (R.KITS || {})[id] || {}; return q.short || q.name || id; };

  // ================================================================ title
  /* The way in is what lies about on that desk: scraps, taped to the edge of the page. Every kind of paper is something else, so you know them before you
     read them: a hall pass for playing, squared paper for homework, a pink slip for the office, a sticky note for anything new. Drawn at the size of the
     button, over a shadow of solid ink. w, h: the button. The page itself is src/cine/title.js, and whoever lives behind it looks at the scrap under your thumb */
  const SCRAP = (() => {
    const sheet = (g, w, h, s, col, o = {}) => { const q = o.q || K.cut(w, h, s, 2.6); g.save(); g.translate(o.dx || 4, o.dy || 6); blot(q, { seed: s, rough: 0.8, step: 6 }).fill(g, C.ink); g.restore(); const f = form(q, { w: [1.5, 5], shade: 0.9, rough: 0.7, step: 6, seed: s }); f.draw(g, col, C.ink); return f; };
    /* a strip of tape, torn off with the teeth. x, y its middle */
    const tape = (g, x, y, a, l = 54, s = 1) => { const z = (d) => [-9, -4.5, 0, 4.5, 9].map((v, i) => `${(d * (l / 2 + (i % 2 ? -3 : 1.5))).toFixed(1)},${v * d}!`), f = form([...z(1), ...z(-1)].join(' '), { w: [1, 3], shade: 1, rough: 0.5, step: 4, seed: 400 + s }); g.save(); g.translate(x, y); g.rotate(a); f.draw(g, '#e7cf93', C.ink); brush(`${-l * 0.36},-4.4,.6 0,-5.6,2.6 ${l * 0.3},-4.8,.6`, { seed: 410 + s, rough: 0.4 }).fill(g, '#fff3cf'); g.restore(); };
    return {
      pass(g, w, h, s) {
        const f = sheet(g, w, h, s, C.accent, { dy: 7 });
        f.within(g, () => { blot(`${w - 24},${h + 4}! ${w + 4},${h - 24}! ${w + 6},${h + 6}!`, { seed: s + 1 }).fill(g, C.ink); });
        form(`${w - 25},${h + 1}! ${w - 20},${h - 17} ${w + 1},${h - 24}! ${w - 8},${h - 10}`, { w: [1, 3], seed: s + 2, step: 3 }).draw(g, '#d99a00', C.ink);      // somebody has carried it about
        const y = h * 0.5, x = w - 50; brush(`${x - 24},${y + 3},3 ${x - 8},${y - 1},8 ${x + 12},${y - 1},5`, { seed: s + 3, rough: 0.8, step: 3 }).fill(g, C.hot); brush(`${x + 1},${y - 15},2.6 ${x + 16},${y - 1.6},7! ${x + 2},${y + 14},2.4`, { seed: s + 4, rough: 0.6, step: 3 }).fill(g, C.hot);
        blot(`26,${y - 8} 34,${y} 26,${y + 8} 18,${y}`, { seed: s + 5, step: 2, rough: 0.3 }).fill(g, C.ink); brush(`15,${y + 2},1 20,${y - 11},3 33,${y - 9},1.4`, { seed: s + 6, step: 2, rough: 0.3 }).fill(g, C.paper);      // the hole for the string
        tape(g, w * 0.13, 1, -0.16, 56, 1); tape(g, w * 0.87, 0, 0.13, 60, 2);
      },
      /* torn off along the bottom */
      squares(g, w, h, s) {
        const R = BT.Ink.rnd(s), n = Math.round(w / 9), torn = Array.from({ length: n + 1 }, (_, i) => `${(w - i / n * w).toFixed(1)},${(h - 1 + (i % 2 ? R.range(-4, -1) : R.range(0.5, 3.5))).toFixed(1)}!`).join(' '), f = sheet(g, w, h, s, C.paper, { q: `1,1! ${w * 0.5},-1 ${w - 1},2! ${w + 1},${h * 0.5} ${torn} -1,${h * 0.4}` });
        f.within(g, () => { g.fillStyle = '#b4c4ee'; for (let x = 8; x < w - 3; x += 9.5) g.fillRect(x + R.range(-0.4, 0.4), 2.5, R.range(0.8, 1.5), h + 8); for (let y = 8; y < h; y += 9.5) g.fillRect(3, y + R.range(-0.4, 0.4), w - 6, R.range(0.8, 1.5)); });
        tape(g, w * 0.5, 0, -0.07, 48, 3);
      },
      /* off a pad: little holes where it hung on, and the line you sign on */
      slip(g, w, h, s) { sheet(g, w, h, s, '#ff9fb4'); for (let y = 9; y < h - 4; y += 9) blot(`7,${y - 2.4} 9.4,${y} 7,${y + 2.4} 4.6,${y}`, { seed: s + y, step: 2, rough: 0.2 }).fill(g, C.ink); brush(`${w * 0.16},${h - 8},1.4 ${w * 0.5},${h - 9},3.4 ${w - 9},${h - 8},1.2`, { seed: s + 7, rough: 0.5, step: 5 }).fill(g, C.hot); tape(g, w * 0.5, 0, 0.09, 48, 4); },
      note(g, w, h, s) { const f = sheet(g, w, h, s, '#7fd6c2'); f.within(g, () => { blot(`1,1! ${w - 1},1! ${w - 1},10! ${w * 0.5},12 1,10!`, { seed: s + 8, step: 6 }).fill(g, '#5cbfa9'); }); tape(g, w * 0.54, 0, -0.05, 46, 5); },
    };
  })();
  /* on a computer the page is larger than a phone, and what lies on it with it */
  const large = () => BT.Ink.clamp(BT.Stage.view.W / 390, 1, 1.7);
  UI.css(`
    /* scraps of paper on the title. The top edge of the first one is where the page ends. --u: how much larger than a phone the page is */
    .title .panel { --u: 1; inset: auto 0 0 0; padding: 0 20px; animation: none; } .title .menu { display: flex; flex-direction: column; gap: calc(13px * var(--u)); } .title .row { gap: 15px; padding: 0 1px; } .title .row.three { gap: 11px; margin: 0 -7px; }
    .scrap { --r: -1.3deg; flex: 1; min-width: 0; min-height: calc(50px * var(--u)); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: var(--ink); transform: rotate(var(--r)); animation: slapon .3s cubic-bezier(.3, .7, .3, 1) calc(var(--i) * 80ms + 60ms) both; }
    .scrap.pass { min-height: calc(74px * var(--u)); flex: none; padding: 3px calc(74px * var(--u)) 0 calc(44px * var(--u)); } .scrap.squares { --r: 1.5deg; } .three .scrap.squares { flex: 1.3; } .scrap.slip { --r: -1.9deg; } .scrap.note { --r: 1deg; }
    .scrap .t { font: calc(21px * var(--u))/1 Display; } .three .scrap .t { font-size: calc(19px * var(--u)); } .scrap .s { font: calc(17px * var(--u))/1 Hand; margin-top: 3px; white-space: nowrap; } .scrap.pass .s { font-size: calc(19px * var(--u)); margin-top: 5px; } .three .scrap .s { font-size: calc(16px * var(--u)); }
    .scrap.squares .t, .scrap.squares .s { text-shadow: 2.5px 0 var(--paper), -2.5px 0 var(--paper), 0 2.5px var(--paper), 0 -2.5px var(--paper), 2px 2px var(--paper), -2px 2px var(--paper), 2px -2px var(--paper), -2px -2px var(--paper); }
    .scrap:active { transform: translate(2px, 3px) rotate(calc(var(--r) * .3)) scale(.97); } .scrap.nudge { animation: nudge .62s var(--slap) both; }
    .scrap.wave { animation: slapon .3s cubic-bezier(.3, .7, .3, 1) calc(var(--i) * 80ms + 60ms) both, nudge .62s var(--slap) 1.5s 2; }
    @keyframes slapon { 0% { transform: translateY(190px) rotate(17deg) scale(1.3); } 58% { transform: translateY(-5px) rotate(calc(var(--r) * 2.4)) scale(1.05); } 76% { transform: rotate(calc(var(--r) * .4)) scale(.965); } 100% { transform: rotate(var(--r)); } }
    @keyframes nudge { 0%, 100% { transform: rotate(var(--r)); } 22% { transform: translateY(-9px) rotate(2.2deg) scale(1.03); } 45% { transform: translateY(1px) rotate(-2.8deg); } 66% { transform: translateY(-3px) rotate(.2deg); } }
    .title.leaving .scrap { animation: dropoff .24s cubic-bezier(.5, 0, .9, .6) calc(var(--i) * 18ms) both; } .title.leaving .scrap.pass { animation: eaten .2s cubic-bezier(.4, 0, .8, .7) both; }
    @keyframes dropoff { to { transform: translateY(170px) rotate(24deg); } } @keyframes eaten { 0% { transform: rotate(var(--r)); } 30% { transform: translateY(9px) rotate(3deg) scale(1.03, .94); } 100% { transform: translate(var(--mx, 0), var(--my, -300px)) rotate(-38deg) scale(.1); } }
    @media (max-height: 700px) { .title .menu { gap: 11px; } .scrap.pass { min-height: 62px; } .scrap { min-height: 46px; } .scrap .t { font-size: 20px; } } @media (max-width: 374px) { .title .panel { padding: 0 17px; } .title .row.three { gap: 8px; } .three .scrap .t { font-size: 18px; } }
    .title.leaving .panel { animation: none; }
  `);
  const passLook = (sub) => { const u = large(); return { size: (BT.Stage.view.H < 700 ? (sub ? 26 : 31) : sub ? 32 : 35) * u, max: BT.Stage.view.W - 40 - 126 * u, color: C.ink }; };
  function scrap(kind, label, fn, o = {}) {
    const u = large(), T = BT.Cine && BT.Cine.title, look = (on) => () => { if (T && T.glance) T.glance(on ? el : null); };
    const el = h('button.scrap.' + kind, { onclick: (e) => { sfx(kind === 'pass' ? 'card_pick' : 'tap'); fn(e); }, 'data-first': o.first, onpointerdown: look(true), onpointerenter: (e) => { if (e.pointerType === 'mouse') look(true)(); }, onpointerleave: look(false), onpointercancel: look(false), onfocus: () => { if (el.closest('.keys')) look(true)(); } }, kind === 'pass' ? K.word(label, passLook(o.sub)) : h('span.t', label), o.sub ? h('span.s', o.sub) : null);
    K.attach(el, (g, w, hh, s) => { g.scale(u, u); SCRAP[kind](g, w / u, hh / u, s); }, { seed: 'scrap' + kind, bleed: Math.ceil(16 * u) }); return el;
  }
  UI.title = ({ canContinue, run } = {}) => ask({ label: BT.NAME || 'Bleedthrough', cls: 'title', full: true }, (p, done) => {
    const fresh = async () => {
      if (canContinue && !run.over && !(await UI.confirm('Start a new day? The one you are in the middle of goes in the bin.', 'Start over', 'Keep it'))) return;
      const pick = UI.choices() && UI.bring ? await UI.bring({ meta: UI.meta.get() }) : { kit: 'backpack', honors: 0 }; if (pick) go(Object.assign({ action: 'new' }, pick));
    };
    const daily = async () => { const d = await UI.daily(); if (d) go(Object.assign({ action: 'daily', honors: 0 }, d)); }, office = async () => { if ((await UI.office()) === 'kindergarten') go({ action: 'kindergarten' }); };
    const m = UI.meta.get(), news = unseen(m), mine = m.daily[today()], live = canContinue && !run.over;
    const where = live ? `period ${Math.min(run.period, 99)}, ${run.hearts} ${run.hearts === 1 ? 'heart' : 'hearts'}, ${run.candy} candy` : news.length ? (news.length > 1 ? `${news.length} new things on your bed` : `new on your bed: ${kitName(news[0])}`) : m.capsule ? `you buried a ${name(m.capsule.id)} here` : m.lost ? `somebody found your ${name(m.lost.id)}` : null;
    const work = scrap('squares', 'Homework', daily, { sub: m.runs ? (mine && !mine.old ? `${mine.grade} today` : 'same for everyone') : null }); if (m.runs && !Object.keys(m.daily).length) work.classList.add('wave');
    const old = () => go({ action: 'continue' });       // a day you survived is only kept for its report card, and for the summer
    const T = BT.Cine && BT.Cine.title, pass = scrap('pass', live ? 'Back to class' : canContinue ? 'New day' : 'Go to class', live ? old : fresh, { first: true, sub: where }), row = [live ? scrap('note', 'New day', fresh) : canContinue ? scrap('note', 'Summer', old) : null, work, scrap('slip', 'Office', office)].filter(Boolean);
    /* he eats the pass */
    const go = (v) => { if (calm()) { p.style.display = 'none'; done(v); return; } const r = pass.getBoundingClientRect(), q = T && T.mouth; if (q) { pass.style.setProperty('--mx', Math.round(q.x + BT.Stage.view.left - r.left - r.width / 2) + 'px'); pass.style.setProperty('--my', Math.round(q.y - r.top - r.height / 2) + 'px'); } if (T && T.go) { const l = p.closest('.layer'); if (l) l.style.zIndex = 61; T.go(); } done(v); };
    if (T) { const place = () => { p.style.top = T.menuTop + 'px'; }; let off = null; place(); p.style.setProperty('--u', large()); off = BT.Stage.onResize(() => { if (off && !p.isConnected) off(); else place(); }); T.onLean = () => { if (!pass.isConnected) { T.onLean = null; return; } pass.classList.remove('nudge'); void pass.offsetWidth; pass.classList.add('nudge'); }; }
    [pass, ...row].forEach((el, i) => { el.style.setProperty('--i', i); if (!calm()) setTimeout(() => { if (el.isConnected) sfx('card_hover', { vol: 0.8 }); }, 150 + i * 80); }); p.append(h('div.menu', pass, h('div.row' + (row.length > 2 ? '.three' : ''), row)));
  });
  /* the letters on the pass, inked one at a time while somebody is still pushing against the page. Both sizes: who knows what stands under them */
  UI.title.ahead = () => [...new Set('Go to classBackNew day')].filter((c) => c !== ' ').flatMap((c) => [false, true].map((sub) => () => { K.word(c, passLook(sub)); }));
  /* everything that is not playing. Four things on the counter */
  UI.office = () => ask({ label: 'Front office', back: null, cls: 'office' }, (p, done) => {
    const m = UI.meta.get(), pens = m.unread || [], wrote = pens.length && R.SUBJECTS[pens[pens.length - 1]], beat = m.beatenFoes.length;
    const file = (id, label, sub, kind, r, o, fn) => { const el = h('button.filed.leaf', { style: `--r:${r}deg`, onclick: () => { sfx('paper_lift'); fn(); } }, h('span.art', { 'aria-hidden': 'true' }, pic('office_' + id, 62)), h('span.nm', label), h('span.s', sub)); leaf(el, kind, Object.assign({ seed: 'office' + id }, o)); return el; };
    const kinder = file('kinder', 'Kindergarten', m.runs ? 'Timmy asks about you.' : 'It started there.', 'squared', 1.1, {}, () => done('kindergarten')); if (!(m.past.timmy || {}).won) kinder.classList.add('wave');
    p.append(head('Front office', { close: () => done(null), max: 280 }), h('div.counter',
      file('yearbook', 'Yearbook', wrote ? `${wrote.student} wrote in it.` : `${beat} crossed out, ${m.feats.length} ${m.feats.length === 1 ? 'star' : 'stars'}`, 'corner', -1.2, { from: 1 }, () => UI.yearbook()),
      file('records', 'Records', m.best.hit ? `Biggest hit ${BT.util.fmt(m.best.hit)}` : 'Nothing yet.', 'index', 0.9, {}, () => UI.records()), kinder,
      file('settings', 'Settings', 'Sound and speed.', 'sticky', -0.8, { curl: [0, 17] }, () => UI.settings())));
  });

  // ================================================================ one of your things, up close
  const live = (run) => !!(run.duel && !run.duel.over);
  function whyNot(run, id) {
    const D = run.duel, t = R.TRINKETS[id];
    if (!live(run)) return 'Save it for class.'; if (D.disabled.includes(id)) return 'The principal has it.'; if (D.armed[id]) return ''; if (!D.charges[id]) return `Used up for this ${t.per === 'page' ? 'fight' : t.per}.`; return R.targets(run, id).length ? '' : 'Nothing to use it on yet.';
  }
  /* contraband: where it could go right now. Some of it needs no square, and what heals also works between two classes */
  function pocketNo(run, id) { if (id === 'doctorsNote') return 'It works by itself.'; try { const q = R.pocketTargets ? R.pocketTargets(run, id) : []; return q && q.length !== 0 ? '' : live(run) ? 'Nothing to use it on yet.' : 'Save it for class.'; } catch (e) { return 'Not right now.'; } }
  const styleMarks = (list) => { const S = R.STYLES || W.styles || {}, ids = [...new Set(list || [])].filter((id) => S[id]); return ids.length ? h('p.marks8', ids.map((id) => h('span', { 'data-style': id }, art('style_' + id) ? pic('style_' + id, 24, { palette: 'ink' }) : null, S[id].name))) : null; };
  UI.el.styleMarks = styleMarks;
  UI.thing = (run, at = {}, o = {}) => ask({ label: 'One of your things', back: null, cls: 'thing', again: (done) => { const id = at.trinket; if (id && R.TRINKETS[id] && R.TRINKETS[id].kind === 'gadget' && o.canUse !== false && !whyNot(run, id)) done({ kind: 'use', id }); } }, (p, done) => {
    const list = slots(run).map((q) => ({ ids: q.ids })).concat((live(run) && run.duel.ghosts ? run.duel.ghosts.filter((id) => !run.trinkets.includes(id)) : []).map((id) => ({ ids: [id] })), (run.pockets || []).map((id) => ({ pocket: id })));
    let now = Math.max(0, list.findIndex((q) => (at.pocket ? q.pocket === at.pocket : at.trinket ? (q.ids || []).includes(at.trinket) : true))); if (!list.length) { p.append(head('Your pencil case', { close: () => done(null) }), h('p.none', 'Nothing in here but a feeling.'), h('div.foot', button('Fine', () => done(null), { kind: 'plain', first: true }))); return; }
    const box = h('div.held1'), foot = h('div.foot'), strip = h('div.strip', { role: 'listbox', 'aria-label': 'Everything you carry' });
    /* what is scribbled out on the strip says here why. The juice box says it itself, and it is empty all day */
    const did = (id) => live(run) && !!(BT.Hud && BT.Hud.used && BT.Hud.used(run, id));
    const uses = (id) => { const D = run.duel, t = R.TRINKETS[id], n = live(run) && t.kind === 'gadget' ? D.charges[id] : undefined; return n === undefined ? (did(id) && !run.mem[id] ? h('p.left', 'It has done its work in this fight.') : null) : h('p.left', n ? `${n} ${n === 1 ? 'use' : 'uses'} left this ${t.per === 'page' ? 'fight' : t.per}` : `used up for this ${t.per === 'page' ? 'fight' : t.per}`); };
    const show = (i, quiet) => {
      now = i; const q = list[i]; let card, acts = [];
      if (q.pocket) {
        const c = (R.CONTRABAND || {})[q.pocket] || { name: q.pocket, text: '' }, no = o.canUse === false ? 'Not right now.' : pocketNo(run, q.pocket), text = c.text;
        card = h('div.own1.leaf', h('div.top', art('pocket_' + q.pocket) ? pic('pocket_' + q.pocket, 84) : kit(q.pocket, 84), h('div', K.words(c.name, { size: 29, max: BT.Stage.view.W - 176, color: C.ink, tag: 'h2' }), h('p.kd', 'contraband'))), h('p.tx', { html: plain(text) }), h('p.tx.pl', W.plainOf ? W.curly(W.plainOf(q.pocket, 'contraband')) : ''), h('p.fl', c.flavor || ''), h('p.left', 'Works once. Then it is gone.')); card.style.paddingTop = '47px'; leaf(card, 'slip', { seed: 'p' + q.pocket });
        acts = [button('Use it', () => done({ kind: 'pocket', id: q.pocket }), { cls: 'huge', disabled: !!no, sub: no || null, first: true, seed: 'usepocket' })];
      } else {
        const T = q.ids.map((id) => R.TRINKETS[id]), one = T.length === 1, spent = (id) => T.length && R.TRINKETS[id].kind === 'gadget' && live(run) && !run.duel.charges[id], tools = q.ids.filter((id) => R.TRINKETS[id].kind === 'gadget'), marks = styleMarks(q.ids.flatMap((id) => (R.stylesOf ? R.stylesOf(id) : [])));
        card = h('div.own1.leaf', h('div.top', slot(q.ids, (one ? 92 : 104) - (BT.Stage.view.H < 700 ? 14 : 0), { spent: one && (spent(q.ids[0]) || did(q.ids[0])) }), h('div', one ? K.words(T[0].name, { size: 29, max: BT.Stage.view.W - 226, color: C.ink, tag: 'h2' }) : K.word('Two in one', { size: 29, max: BT.Stage.view.W - 186, color: C.ink, tag: 'h2' }), h('p.kd', one ? kindWord(T[0]) : 'taped together, for good')), one ? gradeStamp(run, q.ids[0], 27) : null),
          one ? [h('p.tx', { html: plain(R.text(run, q.ids[0])) }), h('p.tx.pl', W.plainOf ? W.curly(W.plainOf(q.ids[0], 'trinket')) : ''), h('p.fl', T[0].flavor), uses(q.ids[0])] : q.ids.map((id) => h('div.half', h('span.nm', name(id)), gradeStamp(run, id, 18), h('p.tx', { html: plain(R.text(run, id)) }), uses(id))), marks); leaf(card, 'corner', { seed: 't' + q.ids.join(), from: [1, 4, 2][i % 3] });
        acts = tools.map((id, n) => { const no = o.canUse === false ? 'Not right now.' : whyNot(run, id); return button(run.duel && run.duel.armed && run.duel.armed[id] ? 'Put it back' : tools.length > 1 ? name(id) : 'Use it', () => done({ kind: 'use', id }), { cls: tools.length > 1 ? null : 'huge', disabled: !!no, sub: tools.length > 1 ? (no ? 'not now' : 'use it') : no || null, first: !n, seed: 'use' + n }); });
      }
      card.querySelectorAll('.tx:not(.pl)').forEach(K.gloss); box.replaceChildren(card); foot.replaceChildren(...(acts.length ? acts : [button('Fine', () => done(null), { kind: 'plain', cls: 'huge', first: true, seed: 'fine' })]));
      [...strip.querySelectorAll('.tile')].forEach((b, k) => b.setAttribute('aria-selected', k === i)); const b = strip.querySelectorAll('.tile')[i]; if (b) strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + 26, behavior: quiet || calm() ? 'auto' : 'smooth' }); if (!quiet) { sfx('paper_slide'); card.classList.add('bump'); }
    };
    list.forEach((q, i) => { if (q.pocket && i && !list[i - 1].pocket) strip.append(h('i')); strip.append(h('button.tile', { role: 'option', 'aria-label': q.pocket ? says(W.contraband, q.pocket) : q.ids.map(name).join(' and '), onclick: () => show(i) }, q.pocket ? (art('pocket_' + q.pocket) ? pic('pocket_' + q.pocket, 42) : kit(q.pocket, 42)) : slot(q.ids, 44, { splash: false }))); });
    // swipe the paper for the next one
    let x0 = null; box.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); box.addEventListener('pointerup', (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > 46) show((now + (d < 0 ? 1 : -1) + list.length) % list.length); });
    p.append(h('div.grab', { 'aria-hidden': 'true' }), box, list.length > 1 ? strip : '', foot); show(now, true); requestAnimationFrame(() => { const b = strip.querySelectorAll('.tile')[now]; if (b) strip.scrollLeft = b.offsetLeft - strip.clientWidth / 2 + 26; });
  });

  // ================================================================ who you are up against
  UI.foe = (run) => ask({ label: 'Who you are up against', back: null, cls: 'foe' }, (p, done) => {
    const D = run.duel, F = D.foe, s = R.SUBJECTS[F.subject], w = (W.people || {})[F.subject], sp = !s.solo && s.special, os = R.pencilsText(F.os), bite = F.bite || F.atk || 1, seed = 'foe' + F.subject;
    const note = (kind, o, tag, title, text, more) => { const el = h('div.leaf', h('p.kd', tag), h('div.nm', title), h('p.tx', { html: plain(text) }), more ? h('span.worse', more) : null); leaf(el, kind, Object.assign({ seed: seed + title }, o)); return el; };
    p.append(head(F.name, { size: 38, color: F.boss || s.solo ? C.accent : C.paper, sub: w ? w.who : `${os}. Every line of theirs bites off ${bite} ${bite === 1 ? 'heart' : 'hearts'}.`, close: () => done(null) }),
      h('div.notes', note('corner', { from: 1 }, w ? `${os}, and a line bites off ${bite}` : 'what they do', s.twist.name, s.twist.text, w && w.worse ? 'From half health on: ' + w.worse[0].toLowerCase() + w.worse.slice(1) : null), F.boss && sp ? note('sticky', {}, `every ${Math.max(3, sp.cadence)} turns or so`, sp.name, sp.text) : null, F.boss || s.solo ? null : h('p.tx.after', 'On another day this one is a boss.')));
  });

  // ================================================================ where the last number came from
  /* events: the score events of one turn. The biggest link is written out in full, the others get a line each */
  UI.sum = (events) => ask({ label: 'Show your work', back: null, cls: 'sum' }, (p, done) => {
    const T = R.TRINKETS, M = Object.assign({}, W.moves, R.MOVES), fmt = BT.util.fmt, num = (n) => (n >= 1e3 ? fmt(n) : String(Math.round(n * 100) / 100)), all = events.reduce((n, e) => n + e.damage, 0), top = events.reduce((a, b) => (b.damage > a.damage && !b.repeat ? b : a)), box = h('div.scroll.work', { tabindex: 0 });
    const row = (pc, label, v, cls = '') => h('div.wk' + cls, h('span.pc', pc || ''), h('span', label), h('b', v)), who = (q) => q.label || (q.move && M[q.move] ? M[q.move].name + (q.level > 1 ? ', level ' + q.level : '') : T[q.id] ? T[q.id].name : R.SUBJECTS[q.id] ? R.SUBJECTS[q.id].twist.name : ''), pc = (q) => (q.move && art('move_' + q.move) ? pic('move_' + q.move, 26, { palette: 'ink' }) : T[q.id] ? K.pic(q.id, 28) : null);
    const full = (e) => {
      const sq = e.tally.filter((q) => q.r !== undefined), ink = e.tally.filter((q) => q.ink && q.r === undefined), press = e.tally.filter((q) => q.press), times = e.tally.filter((q) => q.xpress), rows = new Map(); press.forEach((q) => { const k = q.id || who(q), o = rows.get(k); if (o) { o.press += q.press; o.n++; } else rows.set(k, Object.assign({ n: 1 }, q)); });
      const flat = [...rows.values()].reduce((n, q) => n + q.press, 0);
      return [row(null, `${sq.length} ${sq.length === 1 ? 'square' : 'squares'}, and what had soaked in`, fmt(sq.reduce((n, q) => n + (q.ink || 0), 0))), ink.map((q) => row(pc(q), who(q), '+' + fmt(q.ink))), row(null, 'ink', fmt(e.ink), '.to'), [...rows.values()].map((q) => row(pc(q), who(q) + (q.n > 1 ? `, ${q.n} times` : ''), '+' + num(q.press))), times.length ? row(null, 'so far', num(flat), '.mid') : null, times.map((q) => row(pc(q), who(q), '\u00d7' + num(q.xpress))), row(null, 'press', num(e.press), '.to'), h('div.eq', `${fmt(e.ink)} \u00d7 ${num(e.press)} = ${fmt(e.damage)}`)];
    };
    const link = (e) => (e.repeat || !e.lines.length ? (T[e.src] ? T[e.src].name : 'again') : e.step > 1 ? `Strike-Through, link ${e.step}` : 'First');
    events.forEach((e) => { if (e === top) box.append(...[events.length > 1 ? h('h3', link(e)) : null].concat(full(e)).flat(2).filter(Boolean)); else box.append(h('div.wk.link', h('span.pc', T[e.src] ? K.pic(e.src, 28) : ''), h('span', link(e)), h('b', `${fmt(e.ink)} \u00d7 ${num(e.press)} = ${fmt(e.damage)}`))); });
    const sheet = h('div.maths.leaf', box); leaf(sheet, 'squared', { seed: 'sum' + events.length }); p.append(head('Show your work', { size: 34, max: 290, sub: events.length > 1 ? `${fmt(all)} in ${events.length} hits` : null, close: () => done(null) }), sheet);
  });

  // ================================================================ how you play
  /* six things, drawn. 100 x 64 units each */
  const inkX = (g, x, y, r, c = C.blue, sd = 1, k = 1) => { brush(`${x - r},${y - r * 0.94},${r * 0.34 * k} ${x + r * 0.1},${y},${r * 0.56 * k} ${x + r},${y + r},${r * 0.3 * k}`, { seed: 7100 + sd, rough: 0.7, step: 2 }).fill(g, c); brush(`${x + r * 0.96},${y - r},${r * 0.3 * k} ${x},${y + r * 0.06},${r * 0.56 * k} ${x - r},${y + r * 0.94},${r * 0.36 * k}`, { seed: 7130 + sd, rough: 0.7, step: 2 }).fill(g, c); };
  /* as it looks on the page: a square with n layers of ink in it, an X that can be read on ink, and the band that loaded ones hang on */
  const soak = (g, x, y, r, n, sd) => { const S = BT.Board.Stain, z = r * 2.3; g.save(); g.globalCompositeOperation = 'multiply'; S.soaked(g, x, y, z, n, sd * 53); g.restore(); if (S.look(n).q) S.glint(g, x, y, z, sd); }, onInk = (g, x, y, r, sd) => { inkX(g, x, y, r * 1.06, '#fffaf0', sd, 1.9); inkX(g, x, y, r, C.blue, sd); };
  const hung = (g, a, b, y, r, sd) => { for (const [w, c] of [[r * 2.3, '#fffaf0'], [r * 1.9, C.ink], [r * 1.5, '#0b1470']]) brush(`${a},${y},${w} ${(a + b) / 2},${y + 1},${w * 0.94} ${b},${y},${w}`, { seed: sd, rough: 0.5, step: 3 }).fill(g, c); };
  const ringO = (g, x, y, r, w, c, sd = 1) => { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 11.3 * BT.Ink.TAU - 1.1; p.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)},${(w * (0.7 + 0.5 * Math.abs(Math.sin(a)))).toFixed(1)}`); } brush(p.join(' '), { seed: 7160 + sd, rough: 0.5, step: 2 }).fill(g, c); };
  const heart = (g, x, y, z, c, sd = 1) => { g.save(); g.translate(x, y); g.scale(z, z); form('0,13! -13,1 -14,-9 -6,-13 0,-7! 7,-14 14,-8 12,2', { w: [0.9, 2.8], seed: 7180 + sd, step: 2 }).draw(g, c, C.ink); brush('-9,-7,1 -6,-9.4,2.6 -3,-8,1', { seed: 7181 + sd, step: 2 }).fill(g, '#fffaf0'); g.restore(); };
  const LESSON = [
    (g) => { hung(g, 12, 88, 32, 9.6, 7200); [16, 50, 84].forEach((x, i) => onInk(g, x, 32, 10.5, i)); brush('2,35,2 50,29,5 98,31,2', { seed: 7220, dry: 0.12 }).fill(g, C.hot); },
    (g) => { [3, 4, 5].forEach((n, r) => { const y = 11 + r * 21; for (let i = 0; i < n; i++) inkX(g, 8 + i * 13.4, y, 4.9, C.blue, r * 5 + i); const v = R.TUNING && R.TUNING.linePress && R.TUNING.linePress[n]; BT.Type.text(g, v ? '+' + v : '!'.repeat(r + 1), 100, y, 17, C.ink, { align: 'right', dry: false }); }); },
    /* struck, soaked, and up again */
    (g) => { inkX(g, 13, 32, 9.5, C.blue, 9); brush('0,36,2 12,31,4.4 28,30,2', { seed: 7411, dry: 0.12 }).fill(g, C.hot); soak(g, 47, 32, 13.5, 2, 7); soak(g, 84, 32, 15.5, 2, 5); onInk(g, 84, 32, 11.5, 9); },
    (g) => { ringO(g, 34, 32, 20, 3.4, '#8c8176', 1); ringO(g, 35, 31, 18, 2, '#6d635a', 2); inkX(g, 34, 32, 15, C.blue, 11); brush('64,16,2 76,24,4 72,38,4! 88,46,2', { seed: 7430 }).fill(g, C.hot); BT.Type.text(g, '!', 92, 22, 26, C.hot, { align: 'center', dry: false }); },
    (g) => { heart(g, 30, 32, 1.55, '#d3231b', 1); blot('44,4! 74,0! 74,36! 52,34! 47,28! 51,22! 45,17! 49,11!', { seed: 7440, rough: 0.6, step: 2 }).fill(g, '#f9ebd0'); ringO(g, 78, 32, 14, 6, '#d3231b', 4); },
    (g) => { g.save(); g.translate(30, 34); g.scale(0.95, 0.95); BT.Hud.paintCandy(g, { pale: C.paper, hot: C.hot, ink: C.ink }); g.restore(); brush('62,33,2 74,32,4 88,32,2', { seed: 7450 }).fill(g, C.ink); brush('80,25,2 90,32,4! 81,40,2', { seed: 7451 }).fill(g, C.ink); },
    /* the slip that says HOLD, and what it costs: something pink comes closer */
    (g) => { hung(g, 10, 58, 50, 7, 7460); [12, 34, 56].forEach((x, i) => onInk(g, x, 50, 7.6, 40 + i)); g.save(); g.translate(40, 17); g.rotate(-0.05); blot('-38,-15! 38,-14! 37,15! -37,14!', { seed: 7463, rough: 0.7, step: 3 }).fill(g, C.ink); blot('-35,-12! 35,-11! 34,12! -34,11!', { seed: 7464, rough: 0.5, step: 3 }).fill(g, '#fffaf0'); BT.Type.text(g, 'HOLD', 0, 1, 23, C.ink, { align: 'center', dry: false }); g.restore(); g.save(); g.translate(87, 46); g.rotate(0.14); blot('-13,-15! -5,-11! 0,-16! 6,-11! 13,-15! 12,16! -12,15!', { seed: 7465, rough: 0.6, step: 2 }).fill(g, C.ink); blot('-10,-10! -4,-7! 0,-11! 5,-7! 10,-10! 9,13! -9,12!', { seed: 7466, rough: 0.4, step: 2 }).fill(g, '#ff8d9e'); brush('-7,-4,2 -2,-1,3', { seed: 7467 }).fill(g, C.ink); brush('7,-4,2 2,-1,3', { seed: 7468 }).fill(g, C.ink); brush('-5,6,2 0,4,3 5,6,2', { seed: 7469 }).fill(g, C.ink); g.restore(); },
    /* the bell with a nought in it, and what follows: one, two, three */
    (g) => { g.save(); g.translate(24, 4); g.scale(1.12, 1.12); const f = '0,0 8,3 13,11 15,24 17,34 23,42! 0,46 -23,42! -17,34 -15,24 -13,11 -8,3'; g.save(); g.translate(1.5, 2.5); blot(f, { seed: 7470, rough: 0.4, step: 2 }).fill(g, C.ink); g.restore(); blot(f, { seed: 7470, rough: 0.4, step: 2 }).fill(g, C.accent); brush('-21,41,2 0,45,4 21,41,2', { seed: 7471 }).fill(g, C.ink); BT.Type.text(g, '0', 0, 25, 25, C.ink, { align: 'center', dry: false }); g.restore(); [[58, 46, 0.42], [73, 40, 0.58], [92, 32, 0.76]].forEach(([x, y, k], i) => heart(g, x, y, k, '#d3231b', 1 + i)); },
  ];
  /* How a hit is counted, and nothing else: three pictures and a sum. Ink of all squares, times the longest line, times how many lines there are */
  const HIT = [
    ['Ink', '10 an X, more where it is wet', (g) => { inkX(g, 14, 25, 9, C.blue, 20); [[45, 2], [77, 5]].forEach(([x, n], i) => { soak(g, x, 25, 13 + i, n, 7 - i * 2); onInk(g, x, 25, 9, 21 + i); }); }],
    ['Press', 'the longest line', (g) => { [3, 4, 5].forEach((n, r) => { const y = 7 + r * 18, v = R.TUNING && R.TUNING.linePress && R.TUNING.linePress[n]; for (let i = 0; i < n; i++) inkX(g, 6 + i * 12, y, 4.1, C.blue, r * 5 + i); BT.Type.text(g, String(v || r + 1), 91, y, 21, C.ink, { align: 'right', dry: false }); }); }],
    ['Lines', 'two at once count double', (g) => { [[24, 6], [24, 25], [24, 44], [45, 44], [66, 44]].forEach(([x, y], i) => inkX(g, x, y, 6, C.blue, 30 + i)); brush('24,-6,2 25,24,4.4 23,56,2', { seed: 7610, dry: 0.08 }).fill(g, C.hot); brush('12,44,2 44,43,4.4 79,45,2', { seed: 7611, dry: 0.08 }).fill(g, C.hot); }],
  ];
  function hitCard() {
    const D = K.dpr(), w = Math.min(96, (BT.Stage.view.W - 88) / 3), one = ([t, s, f]) => { const cv = BT.Ink.canvas(w * D, w * 0.66 * D), g = cv.getContext('2d'); g.scale(w / 96 * D, w / 96 * D); g.translate(3, 7); f(g); cv.style.width = w + 'px'; cv.style.height = w * 0.66 + 'px'; cv.setAttribute('aria-hidden', 'true'); return h('div', cv, h('b', t), h('span', s)); };
    const el = h('div.leaf.hit1', { role: 'group', 'aria-label': 'How a hit is counted: ink times press times lines' }, one(HIT[0]), h('i', '\u00d7'), one(HIT[1]), h('i', '\u00d7'), one(HIT[2])); leaf(el, 'squared', { seed: 'hit1' }); return el;
  }
  UI.el.hitCard = hitCard;
  const drawn = (i, w) => { const D = K.dpr(), cv = BT.Ink.canvas(w * D, w * 0.72 * D), g = cv.getContext('2d'); g.scale(w / 108 * D, w / 108 * D); g.translate(4, 6); if (LESSON[i]) LESSON[i](g); cv.className = 'les'; cv.style.width = w + 'px'; cv.style.height = w * 0.72 + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv; };
  /* a level the way people count: four strokes, and the fifth goes across */
  function tally(n, size = 20, c = C.blue) {
    const D = K.dpr(), G = size * 0.36, w = Math.max(size, (n + Math.floor(n / 5) * 0.4) * G + 6), cv = BT.Ink.canvas(w * D, size * 1.15 * D), g = cv.getContext('2d'); g.scale(D, D); let x = 4;
    for (let i = 1; i <= n; i++) { if (i % 5 === 0) { brush(`${x - G * 4.6},${size * 0.86},${size * 0.07} ${x - G * 2.2},${size * 0.55},${size * 0.15} ${x + G * 0.1},${size * 0.2},${size * 0.07}`, { seed: 7500 + i, rough: 0.5, step: 2 }).fill(g, c); x += G * 0.9; continue; } brush(`${x + 0.8},${size * 0.12},${size * 0.07} ${x},${size * 0.55},${size * 0.15} ${x - 0.6 + (i % 3) * 0.5},${size * 1.02},${size * 0.06}`, { seed: 7500 + i, rough: 0.5, step: 2 }).fill(g, c); x += G; }
    cv.className = 'sign'; cv.style.width = w + 'px'; cv.style.height = size * 1.15 + 'px'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'level ' + n); return cv;
  }
  UI.el.tally = tally;
  UI.rules = (run) => ask({ label: 'How you play', back: null, cls: 'rules' }, (p, done) => {
    const H = W.help || { title: 'How you play', rows: [], foot: '' }, M = Object.keys(W.moves || R.MOVES || {}).filter((id) => !R.MOVES || R.MOVES[id]), lv = (id) => (run && run.moves && run.moves[id]) || 1, w = BT.Stage.view.W < 375 ? 92 : 104;
    const card = h('div.leaf.moves', M.map((id) => { const q = Object.assign({}, W.moves[id], R.MOVES && R.MOVES[id]); return h('div.mv', h('span.pc', art('move_' + id) ? pic('move_' + id, 32) : null), h('span.nm', q.name), tally(lv(id)), h('p.tx', { html: plain(String(q.text).replace(/\{\w+\}/g, '')) })); })); leaf(card, 'squared', { seed: 'moves' });
    /* the eight little pictures and the words that are written in blue: the same sentences that answer on the cards */
    const ST = Object.assign({}, W.styles, R.STYLES), told = H.rows.map(([t]) => t), signs = h('div.leaf.moves', Object.keys(ST).map((id) => h('div.mv', h('span.pc', art('style_' + id) ? pic('style_' + id, 34) : null), h('span.nm', ST[id].name), h('p.tx', ST[id].text)))), words = h('div.leaf.moves', Object.values(W.glossary || {}).filter((q) => !told.includes(q.name)).map((q) => h('div.mv.wd', h('span.nm', q.name), h('p.tx', q.say)))); leaf(signs, 'corner', { seed: 'signs', from: 1, line: 999 }); leaf(words, 'index', { seed: 'words', line: 999 });
    p.append(head(H.title, { size: 34, max: 280, close: () => done(null) }), h('div.scroll.how', { tabindex: 0 }, h('h3.hd3', 'What a hit is worth'), hitCard(), [H.first || []].concat(H.rows).map(([t, s, pic], j) => { const i = pic === undefined ? (j ? j + 1 : 0) : pic; const el = h('div.leaf', drawn(i, w), h('div', h('div.nm', t), h('p.tx', s))); leaf(el, i % 2 ? 'index' : 'corner', { seed: 'how' + i, from: [1, 4, 2][(i >> 1) % 3], line: 300 }); return el; }), h('h3', 'Six ways to hit'), card, h('h3', H.signs), signs, h('h3', H.words), words), h('p.hinted', H.foot));
  });

  // ================================================================ the hall pass: a minute off, wherever you are
  UI.pause = (run, o = {}) => ask({ label: 'Paused', back: 'resume', cls: 'pausing' }, (p, done) => {
    const D = run && run.duel, fight = !!(D && !D.finished && (R.phase ? /duel|finish/.test(R.phase(run)) : true)), foe = fight && D.foe, q = (label, fn, x) => button(label, fn, Object.assign({ kind: 'quiet' }, x)), P = W.map && W.map.period && W.map.period[Math.min(6, run.period)], lines = (W.paper && W.paper.pass.lines) || ['Back by: probably.'];
    const pass = h('div.hpass.leaf', h('p', h('span.kd', 'Name'), h('span.hand', 'You' + (run.honors && R.HONORS[run.honors - 1] ? ', ' + R.HONORS[run.honors - 1].name : ''))), h('p', h('span.kd', 'Out of'), h('span.hand', `${P ? P.name : 'Period ' + run.period}${foe ? ', with ' + foe.name : ''}`)), h('p', h('span.kd', 'Remarks'), h('span.hand', lines[((run.seed || 0) + run.period * 3 + (run.taps || 0)) % lines.length])),
      h('div.own', h('span', art('heart') ? pic('heart', 26) : heartSign(24), `${run.hearts} of ${run.heartsMax}`), h('span', K.candy(22), String(run.candy)), run.tape && art('tape') ? h('span', pic('tape', 26), String(run.tape)) : null)); leaf(pass, 'pass', { seed: 'pass' + run.seed, title: (W.paper && W.paper.pass.title) || 'HALL PASS' });
    const more = [button('Pencil case', () => (UI.case && !fight && o.on ? UI.case(run, { on: o.on }) : UI.thing(run, {}, { canUse: false })), { kind: 'plain', sub: many((run.trinkets || []).length + (run.pockets || []).length) }), button('Settings', () => UI.settings(), { kind: 'plain', sub: 'sound, speed' }),
      q('How you play', () => UI.rules(run)), fight ? q('How they play', () => UI.foe(run)) : null, UI.lastSum && fight ? q('Your last hit', () => UI.sum(UI.lastSum), { sub: BT.util.fmt(UI.lastSum.reduce((n, e) => n + (e.wasted ? 0 : e.damage), 0)) + ', written out' }) : null, q('Go home', () => done('home'), { sub: 'it is saved' }),
      q('Drop out', async () => { if (await UI.confirm('Drop out? This day is over if you do, and nothing in your case comes home with you.', 'Drop out', 'Stay')) done('quit'); })].filter(Boolean); if (more.length % 2) more[more.length - 1].classList.add('last');
    p.append(...(fight && BT.Stage.view.H >= 740 ? [hitCard()] : []), pass, h('div.menu', button('Back to it', () => done('resume'), { first: true, cls: 'huge' }), more));
  });
  const heartSign = (size) => { const D = K.dpr(), cv = BT.Ink.canvas(size * D, size * D), g = cv.getContext('2d'); g.scale(size / 32 * D, size / 32 * D); heart(g, 16, 16, 1, '#d3231b', 5); cv.className = 'sign'; cv.style.width = cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv; };
  UI.el.heart = (size) => (art('heart') ? pic('heart', size) : heartSign(size));

  // ================================================================ settings
  UI.settings = () => ask({ label: 'Settings', back: null, cls: 'settings' }, (p, done) => {
    const P = UI.prefs;
    const slider = (label, key, test) => { const v = h('span.v'), i = h('input', { type: 'range', min: 0, max: 10, step: 1, 'aria-label': label, value: Math.round(P[key] * 10), oninput: () => { UI.setPref(key, i.value / 10); show(); }, onchange: () => sfx(test) }), show = () => { v.textContent = +i.value ? i.value : 'off'; wrap.style.setProperty('--v', i.value / 10); }, wrap = h('span.slide', i); const row = h('label.set', h('span.lb', label), wrap, v); K.attach(wrap, (g, w, hh, s) => { brush(`2,${hh / 2},4 ${w * 0.4},${hh / 2 - 1},8 ${w - 2},${hh / 2},5`, { rough: 1.2, seed: s }).fill(g, C.ink); }, { bleed: 0 }); show(); return row; };
    const choice = (label, list, get, set) => { const box = h('span.seg', { role: 'radiogroup', 'aria-label': label }), paint = () => [...box.children].forEach((b, i) => { const on = list[i][1] === get(); b.setAttribute('aria-checked', on); const s = b.querySelector('.skin'); if (s) s.remove(); if (on) K.slab(b, C.ink, { seed: label + i, frames: 1 }); }); list.forEach(([t, v]) => box.append(h('button', { role: 'radio', onclick: () => { sfx('tap'); set(v); paint(); } }, h('span', t)))); paint(); return h('div.set', h('span.lb', label), box); };
    const sheet = h('div.form.leaf', slider('Music', 'music', 'tap'), slider('Sounds', 'sfx', 'stamp'),
      choice('Speed', [['1\u00d7', 1], ['1.5\u00d7', 1.5], ['2\u00d7', 2]], () => P.speed, (v) => UI.setPref('speed', v)),
      choice('Motion', [['Auto', null], ['Full', false], ['Calm', true]], () => P.calm, (v) => UI.setPref('calm', v)),
      choice('Thumb', [['Right', false], ['Left', true]], () => P.lefty, (v) => UI.setPref('lefty', v)), h('p.fine', 'Form 7-B. Press hard.')); leaf(sheet, 'note', { seed: 'form7b', folds: [1, 2] });
    p.append(head('Settings', { close: () => done(null) }), sheet);
  });

  // ================================================================ a tap on the HUD
  UI.handle = async (a, run) => {
    if (!a) return null; const D = run.duel, slip = (text) => { sfx('tap'); UI.toast(text, { low: true, ms: 4200 }); return null; };
    if (a.kind === 'use') return a;
    if (a.kind === 'trinket') { sfx('tap'); return UI.thing(run, { trinket: a.id }); }
    if (a.kind === 'pocket') { sfx('tap'); return UI.thing(run, { pocket: a.id }); }
    if (a.kind === 'menu') { sfx('tap'); const r = await UI.pause(run); return r === 'resume' ? null : { leave: r }; }
    if (a.kind === 'foe') { sfx('tap'); await UI.foe(run); return null; }
    if (a.kind === 'sum') { if (UI.lastSum) { sfx('tap'); await UI.sum(UI.lastSum); } return null; }
    if (a.kind === 'bell') return slip(D.bell > 0 ? `${D.bell} ${D.bell === 1 ? 'turn' : 'turns'} until the bell. After that every turn bites: one heart, then two, then three.` : `The bell has rung. The next turn bites off ${(D.late || 0) + 1} ${D.late ? 'hearts' : 'heart'}.`);
    if (a.kind === 'hearts') return slip(W.hearts ? W.hearts.text : 'Hearts keep you in school. At zero you are expelled.');
    if (a.kind === 'candy') return slip(W.candy ? `${W.candy.text} ${W.candy.flavor}` : 'Candy is money.');
    return null;
  };
})(window.BT = window.BT || {});
