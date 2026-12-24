/* BLEEDTHROUGH: BT.Hud, everything scratched out of the black above and below the page.

   The head     their health as one broad stroke with the name lettered on it, a notch where a boss gets up, the bell on its rope, and under it one line: how they play,
                or what is coming and in how many turns.
   The strip    row 1: your heart, and beside it what the moment is about: what is loaded, STRIKE and HOLD; the moves of a hit, called out as they count; or a few words.
                row 2: menu, the slots of your case, two pockets. All of it is always there, nothing scrolls. Candy is not a thing in a fight.

   The short version for a game loop
     Hud.sync(run, soft)           snap everything to the truth (start of a page). soft: after a queue of events, let the last bits land
     await Hud.play(event)         every event from the rules that concerns the HUD. Safe to call with all of them
     Hud.draw(g, t, dt)            last thing on the canvas
     Hud.forecast(R.preview(..))   while a finger rests on a square; null when it leaves
     Hud.pen(R.stroke(run, path))  while the pen is on the paper: the strip counts along, line by line. null when it is lifted or thought better of
     Hud.threat(T, base)           every frame while the page waits for a thumb: what their turn will cost (T: R.threats for the square under
                                   the finger, or for doing nothing; base: always the second). null while things are moving. Hud.thump(): a heartbeat was heard
     Hud.press(x,y) -> bool, Hud.drag(x,y) -> {kind:'aim',id,x,y}|null, Hud.release(x,y) -> action|null
        feed it pointer events first; true from press() means the pointer belongs to the HUD until release
        actions: {kind:'menu'} {kind:'foe'} {kind:'sum'} {kind:'bell'} {kind:'hearts'} {kind:'trinket',id} {kind:'pocket',id}
                 {kind:'use',id} second tap on a gadget      {kind:'use',id,x,y} gadget dropped at x,y (screen)
                 {kind:'strike'} {kind:'hold'} the button and the slip while something is loaded. A thumb that goes through the line does not need them
     Hud.on.entry(entry, i, event) each step of a tally, to flash the square it came from
     Hud.on.slam(event)            the frame the total lands, to shake things       Hud.on.brink(event)   a moment before that, when it is the last blow
     Hud.on.call(name, i, last)    each name that is called out in the strip while a hit is told: a sound for it would go here
     Hud.edge() Hud.land()         where their health ends, for a number that flies there, and the moment it arrives: only then a piece breaks off
     Hud.snap()                    it was the last piece       Hud.hush()   their mouth is shut, in a hurry
     Hud.spot('hearts' | id)       where that is on the glass
     Hud.rush = true               play everything about five times as fast (finger held down)

   With a page open on BT.Board the HUD runs on Board.speed, leaves the noises to the Board and counts on its beat:
     Promise.all([BT.Board.play(e), Hud.play(e)])      if you set Board.onBeat yourself, call Hud.beat(item, i, event) from it */
(function (BT) {
  'use strict';
  const { form, blot, brush, merge, hatch, canvas, inkEdge, pts, sample, clamp, lerp, noise1, outCubic, outBack, rnd, spatter, TAU } = BT.Ink;
  const Type = BT.Type, fmt = BT.util.fmt;
  const R = () => BT.Rules;
  const CLASS = { ink: '#14100f', deep: '#5c544a', hot: '#d3231b', accent: '#f3ecdc', pale: '#f3ecdc' };
  const WORLD = { ink: '#120c14', deep: '#0d6a72', hot: '#df3d1c', accent: '#ffc914', pale: '#f9ebd0' };
  const RED = '#d3231b', BITE = '#ff5a48', DRY = '#4a1512', CREAM = '#fffaf0', PAPER = '#f3ecdc', INK = '#14100f', BLUE = '#1729b4', BLUE_D = '#0b1470', BLUE_L = '#4058ea';
  const PAD = 14, BAR = 326;

  const S = {                                    // the truth, as last told
    name: '', boss: false, subject: null, hp: 1, hpMax: 1, hearts: 1, heartsMax: 1, bell: 9, late: 0, places: 1, pressed: 0, phases: [], phase: 1, mad: false,
    how: null, notice: null, charges: {}, disabled: [], armed: {}, slots: [], pockets: [],
    load: null, ask: false, away: false, eraser: null,      // what is loaded, as R.loaded says it; ask: they are waiting for you; away: it is their turn; eraser: how many of theirs hover over your lines
  };
  let P = CLASS, art = null;
  let hpShown = 1, hpRead = 1, downT = 9, roundT = 9, fill = null; const FIST = 20; let due = null, scraps = [], barHurt = 9, snapT = null, howT = 9;
  let bellHop = 9, swing = 0;
  let cast = null, said = null, loadT = 9, askT = 9, nudgeT = 9, hopT = 9, noteT = 9;
  let hold = null, now = 0, lastTap = null;
  const things = new Map();                      // how lively everything you carry is: {pop, text, born, most}
  /* what their turn will cost: {cost, mortal: that is all you have, sure: false while your own luck could change it, held: said of the square under the finger,
     saved: that square is the way out, t: since it last changed, beat: since the last heartbeat} */
  let risk = { cost: 0, mortal: false, sure: true, held: false, saved: false, t: 9, beat: 9 };

  // ---------------------------------------------------------------- words
  const W = () => R().WORDS || {}, folk = (id) => (W().people || {})[id] || {}, put = (s, n) => (W().put ? W().put(s || '', n) : s || ''), cap = (s) => String(s || '').toUpperCase();
  /* the one line under their name. How they play, or what the boss in them is about to do. mad: they are past half and have got worse */
  function howOf(id, sp, mad) {
    if (sp) { const q = folk(sp.id).special || {}; return { n: Math.max(1, sp.in || 1), text: put(q.short, q.n), ghost: sp.ghost ? sp.id : null }; }
    const q = folk(id), k = q.trick || {}; return { n: 0, text: put((mad && k.awake) || k.short, k.n), worse: (mad && !k.awake && q.worse) || '' };
  }
  /* what a blow is made of, in as few words as there are. q: R.loaded, a preview, a stroke. The word for how many lines it is stands for how often they multiply */
  const count = (list, k) => { const c = W().calls || {}, a = c[k] || []; return a[Math.min(a.length - 1, list)] || ''; };
  const move = (id) => cap(((R().MOVES || {})[id] || {}).name || id);
  function shapeOf(lines) {                       // what one would call the best of these lines
    const len = lines.reduce((m, ln) => Math.max(m, ln.len || (ln.cells || ln).length || 0), 0);
    if (len > 3 || lines.some((ln) => ln.dir === 'blob')) return count(len, 'long') || move('long'); return lines.some((ln) => ln.dir === 'd' || ln.dir === 'a') ? move('slant') : move('straight');
  }
  /* what goes off in the first blow: that is what it is called by. The X the pen leaves at the edge may have made more of it than what is loaded */
  const goes = (q) => (q.off && q.off.length ? q.off : q.lines || []);
  /* and after that, by itself: the longest way to say it that fits */
  function onward(g, links, max) {
    if (!(links > 1)) return ''; const c = W().calls || {}, say = (a) => put((a || [])[Math.min((a || []).length - 1, links)], { n: links - 1 }), all = [say(c.then), say(c.thenShort)]; return all.find((s) => s && smallWidth(g, s, 17) <= max) || all[1] || '';
  }
  const trim = (n) => (n >= 1e3 ? fmt(n) : n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));

  const board = () => (BT.Board && BT.Board.state ? BT.Board : null);
  const sfx = (id, o) => { if (Hud.sound && BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };
  const shared = (id, o) => { if (!board()) sfx(id, o); };          // noises the page makes when there is one
  const yellow = () => (P.accent === CLASS.accent ? '#ffc914' : P.accent);              // the one loud colour that is ours, in a room that has none
  const calm = () => !!(BT.Stage && BT.Stage.calm);
  const lesson = () => !!(BT.UI && BT.UI.tutor && BT.UI.tutor.active);                  // one new thing at a time

  // ---------------------------------------------------------------- a clock that only runs while we are drawn
  let timers = [], ran = 0;
  const wait = (s) => new Promise((ok) => { timers.push({ left: s, ok }); });
  const rate = () => (board() ? board().speed || 1 : Hud.speed * (Hud.rush ? 5 : 1));
  function runClock(dt) {
    ran += dt * rate();
    if (!timers.length) return;
    const list = timers; timers = [];
    list.forEach((w) => { w.left -= dt * rate(); if (w.left <= 0) w.ok(); else timers.push(w); });
  }

  // ---------------------------------------------------------------- lettering
  let ruler; const widths = new Map();
  function meas(str) {                            // width at size 1, without painting a single glyph
    let w = widths.get(str);
    if (w === undefined) {
      ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = '100px Display'; w = 0;
      for (const ch of str) w += ruler.measureText(ch).width / 100 + 0.012;
      if (widths.size > 600) widths.clear();
      widths.set(str, w);
    }
    return w;
  }
  const fit = (str, size, max) => Math.max(12, Math.floor(Math.min(size, max / meas(str)) / 2) * 2);
  const small = (g, str, x, y, size, col, align, font) => Type.small(g, str, x, y, size, col, align || 'left', font || 'Fell');
  function smallWidth(g, str, size, font) { g.font = `${size}px ${font || 'Fell'}`; return g.measureText(str).width; }
  function fitSmall(g, str, size, max) { while (size > 13 && smallWidth(g, str, size) > max) size -= 0.5; return size; }
  const popper = (age, by) => { const k = age < 0.03 ? 1 : Math.max(0, 1 - (age - 0.03) / 0.13); return () => 1 + by * k * k; };
  /* book type in lines no wider than max */
  function wrap(g, str, max, size = 17) {
    g.font = `${size}px Fell`; const lines = []; let cur = '';
    str.split(' ').forEach((w) => { const s = cur ? cur + ' ' + w : w; if (g.measureText(s).width > max && cur) { lines.push(cur); cur = w; } else cur = s; });
    if (cur) lines.push(cur);
    // no lonely last word
    if (lines.length > 1) { const a = lines[lines.length - 2].split(' '), b = lines[lines.length - 1]; if (b.length < 9 && a.length > 2) { const w = a.pop(); if (g.measureText(w + ' ' + b).width < max) { lines[lines.length - 2] = a.join(' '); lines[lines.length - 1] = w + ' ' + b; } } }
    return lines;
  }

  // ---------------------------------------------------------------- art
  function build() {
    BT.Ink.seed(41000);
    const a = {}, ring = (n, rx, ry, l, w) => { const Q = rnd(n), q = []; for (let i = 0; i < n; i++) { const an = (i + 0.5) / n * TAU, sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(an)), 5) + Math.pow(Math.abs(Math.sin(an)), 5), 0.2), x = Math.cos(an) * sq * rx, y = Math.sin(an) * sq * ry, tx = -Math.sin(an), ty = Math.cos(an), k = Math.abs(Math.cos(an)) > 0.86 || Math.abs(Math.sin(an)) > 0.86 ? 0 : 1, dx = k ? tx : Math.abs(Math.cos(an)) > 0.86 ? 0 : Math.sign(tx) || 1, dy = k ? ty : Math.abs(Math.cos(an)) > 0.86 ? Math.sign(ty) || 1 : 0, j = Q.range(-0.5, 0.5); q.push(brush(`${x - dx * l},${y - dy * l + j},${w * 0.6} ${x},${y},${w} ${x + dx * l},${y + dy * l - j},${w * 0.5}`, { rough: 0.3 })); } return merge(...q); };
    a.bar = brush('0,0,25 30,-1.4,30 160,1.2,32 280,-1,31 326,.6,27', { rough: 1.5 });
    a.lines = merge(brush('0,-15,.8 120,-16,2 326,-13,1', { rough: 0.5 }), brush('2,15,.8 170,16,2 324,14,1', { rough: 0.5 }));
    a.hatch = hatch('0,-16! 326,-16! 326,17! 0,17!', { a: -1.1, s: 7, w: 3.4, fray: 1 });
    a.rule = brush('0,0,1 60,-2,5 200,1,3.4 330,-1,1', { rough: 1, dry: 0.4, bristle: 1.4 });
    a.top = blot('0,4! 12,1 40,3 80,0 130,2.6 190,.4 240,2.8 300,.2 350,2.4 400,1! 400,14! 0,14!', { rough: 1 });
    a.menu = merge(brush('-13,-9,3 0,-10,5 13,-9,2.4', { rough: 0.7 }), brush('-12,0,2.6 2,1,5 12,0,3', { rough: 0.7 }), brush('-13,10,3 -1,9,5 9,10,1.6', { rough: 0.7, dry: 0.2 }));
    a.times = merge(brush('-12,-13,3 0,0,6 13,14,3', { rough: 0.8 }), brush('13,-14,3 0,0,6.5 -13,13,2', { rough: 0.8 }));
    a.swipe = brush('0,0,30 60,-3,46 200,2,50 330,-2,40 390,0,20', { rough: 2, dry: 0.3, bristle: 3 });
    // the button: one wet pull of a wide brush, and the paper it was cut out with
    a.push = brush('0,3,28 20,-3,48 82,2,51 138,-1,49 168,1,36', { rough: 1.8, dry: 0.15, bristle: 2.4 }); a.full = brush('-8,3,36 20,-3,50 82,2,52 138,-1,51 184,1,43', { rough: 1.8 }); a.fullOut = brush('-10,3,44 20,-3,59 82,2,61 138,-1,60 189,1,52', { rough: 1.6, dry: 0.1, bristle: 2.4 }); a.pushed = brush('-1,3,36 20,-3,57 82,2,60 138,-1,58 171,1,46', { rough: 1.6, dry: 0.13, bristle: 2.4 });
    // a slip of paper, torn off along the top
    a.slip = form('-41,-22! -33,-25 -27,-22.6 -19,-25.4 -12,-23 -4,-25.6 3,-23 11,-25.4 18,-22.8 26,-25 33,-23 41,-25! 42.4,0 41,24! 14,25.6 -14,24.4 -42,25.6! -41,2', { w: [1, 4.4], shade: 0.9, rough: 0.5, step: 3 });
    // your pen, through a number that was not enough, and twice under the one that is
    a.cut = [0, 1, 2].map((i) => brush(['-6,7,3 30,1,8 72,-3,7 106,-8,2', '-7,-2,3 26,4,7.6 70,1,8 107,3,2', '-6,5,3 34,-4,8 66,2,7 107,-5,2'][i], { rough: 0.9 })); a.cutOut = [0, 1, 2].map((i) => brush(['-7,7,6.4 30,1,11.4 72,-3,10.4 108,-8,5', '-8,-2,6.4 26,4,11 70,1,11.4 109,3,5', '-7,5,6.4 34,-4,11.4 66,2,10.4 109,-5,5'][i], { rough: 0.7 }));
    a.sum = [brush('0,0,2 30,-1.6,5.4 100,.4,2.4', { rough: 0.6 }), brush('3,7,2 44,6,5 96,7.4,2', { rough: 0.6 })];
    // the bell hangs from 0,0
    a.fist = form('-15,-7! -14,-13 -9,-15.4 -5,-14 -1,-16.4 4,-14.6 8,-16 13,-13.4 16.4,-8 17,2 14.6,10 9,15.4 -7,16 -14,11 -17,2', { w: [1.4, 5], shade: 0.5, step: 2 }); a.fistIn = merge(...['-6.4,-13,1.4 -7,-5,3.6 -6.4,-1,1.6', '1,-14.4,1.4 .6,-5,3.6 1.2,-1.4,1.6', '8.6,-13.6,1.4 8.4,-6,3.4 8.8,-2.4,1.4', '-15,1.6,1.6 -4,2.4,4 6,1,4 9.4,4.6,2.4 6.4,8.6,1.4'].map((q) => brush(q, { rough: 0.3 })));
    a.bell = form('0,9 8,11 13,18 15.5,31 17,40 23,47! 0,50 -23,47! -17,40 -15.5,31 -13,18 -8,11', { w: [1, 4], shade: 0.6, step: 2 });
    a.bellDark = blot('4,8! 9,12 14,19 17,32 19,41 24,48! 8,50! 12,42 11,28 8,17', { step: 2 });
    a.bellLip = brush('-20,43,1.4 0,45.6,2.8 21,43,1.2');
    a.clap = form('-5,50 0,47 5,50 4,57 0,59 -4,57', { w: [0.6, 2.4], step: 2 });
    a.rope = brush('0,-16,3 .6,-2,3.4 0,12,2.4');
    a.ring = merge(brush('-29,22,.6 -31,32,3 -27,42,.6'), brush('27,22,.6 29,32,3 25,42,.6'));
    // where things are kept: a hole somebody has sewn round, and a pocket off an old pair of jeans
    a.hole = blot('-15,-15 0,-16.4 15,-15 16.6,0 15,15 0,16.4 -15,15 -16.6,0', { rough: 0.8, step: 3 }); a.sewn = ring(20, 18, 18, 2.5, 2.1);
    a.pocket = blot('-19,-9! 0,-7.4 19,-9.6! 18.6,9 13,19 0,23.6 -13,19 -18.6,9', { rough: 0.6, step: 3 }); a.hem = brush('-20,-7.4,4 0,-5.6,6.4 20,-8,4', { rough: 0.5 });
    a.seam = merge(...['-15.4,-2 -15.4,3', '-15,7 -13.2,11.4', '-10.6,14.6 -6.8,17', '-2.6,18.6 2.4,18.6', '6.6,17.2 10.4,14.8', '13,11.6 14.8,7.2', '15.2,3 15.4,-2'].map((s) => { const [p, q] = s.split(' '); return brush(`${p},1 ${q},1.7`, { rough: 0.2 }); }));
    a.gum = blot('-15,3 -13,-7 -4,-12 7,-10 15,-3 14,7 5,9 7,17 1,19 0,9 -9,11', { rough: 0.8, step: 2 }); a.gumLit = brush('-9,-3,1 -4,-7.4,3 3,-7,1'); a.gumDark = merge(brush('4,3,1 9,1,2.4 10,-3,1'), brush('-8,5,.6 -3,6.6,1.8 1,5,.6'));
    a.tape = form('-25,-4.6! -23,-3 -24.6,-1! -23,1 -24.4,4.4! 0,5 24,4.8! 22.6,2.6 24.2,.6! 22.8,-1.6 24,-4.4! 0,-4', { w: [0.8, 2], step: 2, rough: 0.3 }); a.tapeLit = brush('-19,-1.6,.6 0,-2.4,1.6 18,-1.6,.6', { rough: 0.3 });
    a.strike = merge(brush('-22,-20,3 0,2,7 21,22,2'), brush('22,-21,2 0,0,6.5 -22,20,2'));
    a.under = brush('-20,0,2 0,1.4,5 21,-1,1.6', { dry: 0.3 });
    a.pip = blot('-4.2,0 0,-4.4 4.3,0 0,4.2', { step: 1.4, rough: 0.35 }); a.pipGone = brush('-3.6,.6,.7 0,-3.5,1.6 3.6,0,1.6 0,3.5,1.6 -3.6,.2,.7', { step: 1.4, rough: 0.2 });
    a.rays = (() => { const R0 = rnd(77), q = []; for (let i = 0; i < 9; i++) { const n = i / 9 * TAU + R0.range(-0.12, 0.12), c = Math.cos(n), s = Math.sin(n), r = R0.range(38, 46); q.push(brush(`${c * 27},${s * 27},.6 ${c * 32},${s * 32},3.4 ${c * r},${s * r},.4`)); } return merge(...q); })();
    // what the big hits land on
    a.burst = [[18, 0.62, 5], [24, 0.55, 6]].map(([n, k, seed]) => {
      const Q = rnd(seed), q = [];
      for (let i = 0; i < n * 2; i++) { const an = i / n / 2 * TAU, r = i % 2 ? k * Q.range(0.9, 1.08) : Q.range(0.84, 1.18); q.push(`${(Math.cos(an) * r * 150).toFixed(1)},${(Math.sin(an) * r * 46).toFixed(1)}!`); }
      return blot(q.join(' '), { rough: 1.2, step: 6 });
    });
    a.drops = spatter(0, 0, 0, TAU * 2, 120, 26, 6, 9);
    a.heart = heartMade(); art = a;
  }
  /* one wrapped candy, 88 unit box centred on 0,0. Not in a fight, but the map and the shop borrow it */
  let sweet;
  function paintCandy(g, p) {
    if (!sweet) {
      const F = (s) => form(s, { w: [0.2, 0.2], rough: 0.5 });
      BT.Ink.seed(41500);
      sweet = { l: F('-17,0! -36,-15 -39,-3 -35,3 -38,15!'), r: F('17,0! 36,-15 39,-3 35,3 38,15!'), ball: F('-20,0 -11,-17 0,-20 12,-17 20,0 12,17 0,20 -11,17'), leaf: blot('0,0! 6,-11 14,-19 22,-18! 12,-6', { rough: 0.3 }),
        folds: merge(...['-22,-3,.4 -30,-7,2 -36,-10,.4', '-22,3,.4 -30,6,2 -35,10,.4', '22,-3,.4 30,-7,2 36,-10,.4', '22,3,.4 30,6,2 35,10,.4'].map((s) => brush(s))), shine: brush('-13,-6,.6 -9,-12,3 -2,-15,.6') };
    }
    const c = sweet; g.save(); g.rotate(-0.3);
    c.l.draw(g, p.pale, p.pale); c.r.draw(g, p.pale, p.pale); c.ball.draw(g, p.pale, p.pale);
    c.ball.within(g, (q) => { for (let i = 0; i < 6; i++) { q.save(); q.rotate(i * TAU / 6); c.leaf.fill(q, p.hot); q.restore(); } });
    c.folds.fill(g, p.ink); c.shine.fill(g, p.pale); g.restore();
  }
  /* the picture, or a brushed initial until somebody has drawn it */
  function icon(g, id, x, y, size, o) {
    if (BT.Icons && (!BT.IconArt || BT.IconArt[id])) { BT.Icons.draw(g, id, x, y, size, o); return; }
    const key = id.replace(/^pocket_/, ''), t = R() && ((R().TRINKETS || {})[key] || (R().CONTRABAND || {})[key]);
    Type.text(g, (t ? t.name : key)[0].toUpperCase(), x, y, Math.round(size * 0.8 / 2) * 2, o && o.spent ? P.deep : P.pale, { align: 'center' });
  }

  // ---------------------------------------------------------------- where things are
  const BELL = 44, HEART = 58;
  function place() {
    const v = BT.Stage.view, W = v.W, top = v.safe.top, y0 = v.stripY, line = v.H - v.safe.bottom - 17, flip = !!Hud.lefty, L = { W, H: v.H, top, y0, line, flip };
    L.bx = W - PAD - BELL / 2 + 4; L.ex = W - PAD - BELL;                                // the bell, and where health ends
    /* row 1: the heart in its corner, the rest belongs to the moment */
    L.hx = flip ? W - 8 - HEART / 2 : 8 + HEART / 2; L.hy = y0 + 34; L.x0 = flip ? PAD : 14 + HEART; L.x1 = flip ? W - 14 - HEART : W - PAD;
    /* row 2: menu, slots, pockets, at least as wide as a thumb each */
    const n = Math.max(1, S.slots.length), m = Math.max(1, S.pockets.length), side = W < 372 ? 1 : 8, gap = W < 372 ? 5 : 10, all = W - side * 2 - 44 - gap;
    /* six slots on a small phone: whatever is empty makes room, so that whatever is in there is a thumb wide */
    const full = S.slots.concat(S.pockets).map((e) => !!(e && (typeof e === 'string' || e.ids || e.gum))), k = full.filter(Boolean).length, even = Math.min(52, all / (n + m)), few = even < 44 && k && k < n + m, hole = few ? Math.max(24, Math.min(even, (all - 44 * k) / (n + m - k))) : even, z = few ? Math.min(44, (all - hole * (n + m - k)) / k) : even;
    const wide = (i) => (full[i] ? z : hole), sum = [0]; for (let i = 0; i < n + m; i++) sum.push(sum[i] + (full.length ? wide(i) : z)); L.z = z; L.w = (i) => wide(i); L.pw = (i) => wide(S.slots.length + i);
    const slack = (all - sum[n + m]) / 2, a = flip ? side : side + 44 + slack; L.menuX = flip ? W - side - 22 : side + 22;
    L.slot = (i) => a + (sum[i] + sum[i + 1]) / 2; L.pocket = (i) => a + gap + (sum[n + i] + sum[n + i + 1]) / 2; L.s0 = a; L.s1 = a + sum[n + m] + gap; L.mid = line - 25;
    return L;
  }

  // ---------------------------------------------------------------- your heart
  /* Red ink, and what they have had of it is gone, bite by bite, teeth marks and all: every bite that hurt you is still there to be seen. What their turn will cost is the
     next one, and it is loose already. How big it is one can see; the only number is what you have. Solid: it will cost that. Hollow: it may.
     One heart is so much of the area, so what is left of the shape is what is left of you */
  const HEARTED = '0,38 -24,18 -39,-2 -38,-22 -22,-34 -6,-30 0,-18! 7,-31 24,-34 39,-21 39,0 24,19', FROM = [-48, 8, -88, 42, -22, 100, -62, 24, -100, 62, -8, 80].map((a) => a * Math.PI / 180);
  const life = { bites: [], of: 0, hurt: 9, gain: 9, bits: [] };             // bites: {x, y, r, n: hearts, p: its outline}, all of them together what is gone. of: how many hearts the whole one is
  let loose = { cost: 0, mortal: false, sure: true, t: 9 };             // the next bite. It stays loose while they write, until it is bitten off or a new turn begins
  function heartMade() {
    const q = sample(pts(HEARTED), true, 2.5), x = [], y = [], inside = (x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
    for (let a = -40; a <= 40; a += 2) for (let b = -36; b <= 40; b += 2) if (inside(a, b)) { x.push(a); y.push(b); }
    const p = new Path2D(), o = new Path2D(), e = new Path2D(), n = q.length; q.forEach((c, i) => { const a = q[(i + n - 1) % n], b = q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l, s = c[0] * nx + (c[1] - 2) * ny < 0 ? -3.2 : 3.2; p[i ? 'lineTo' : 'moveTo'](c[0], c[1]); o[i ? 'lineTo' : 'moveTo'](c[0] + nx * s, c[1] + ny * s); e[i ? 'lineTo' : 'moveTo'](c[0] + nx * s * 1.4, c[1] + ny * s * 1.4); }); p.closePath(); o.closePath(); e.closePath();
    return { p, o, e, x: Float32Array.from(x), y: Float32Array.from(y), d: new Float32Array(x.length), shine: brush('-27,-6,1.6 -29,-18,6.4 -18,-25.6,1.8', { rough: 0.5 }), wet: brush('-6,31,1 13,20,4.4 28,4,1.4', { rough: 0.5 }) };
  }
  /* where the next one goes, and how wide the mouth opens for n hearts. They come from the right, and a bit from everywhere */
  function biteOf(list, n, of) {
    const H = art.heart, a = FROM[list.length % FROM.length], cx = Math.cos(a), cy = Math.sin(a), want = Math.max(1, Math.round(H.x.length * n / of)), here = (i) => { for (const b of list) { const x = H.x[i] - b.x, y = H.y[i] - b.y; if (x * x + y * y <= b.r * b.r) return false; } return true; };
    let m = 0, best = -1e9, x0 = 0, y0 = 0; for (let i = 0; i < H.x.length; i++) { if (!here(i)) { H.d[i] = 1e9; continue; } H.d[i] = 0; m++; const v = H.x[i] * cx + H.y[i] * cy; if (v > best) { best = v; x0 = H.x[i]; y0 = H.y[i]; } } if (m <= want + 6) return mouth({ x: 0, y: 0, r: 99, n });
    const out = Math.sqrt(want) * 0.9, x = x0 + cx * out, y = y0 + cy * out; for (let i = 0; i < H.d.length; i++) if (!H.d[i]) { const p = H.x[i] - x, q = H.y[i] - y; H.d[i] = p * p + q * q; } return mouth({ x, y, r: Math.sqrt(H.d.slice().sort()[want - 1]) + 1, n });
  }
  /* the edge of a mouthful: every tooth leaves its own hollow */
  function mouth(b) { const n = Math.max(5, Math.round(b.r * 0.72)), p = (b.p = new Path2D()); for (let i = 0; i < n * 6; i++) { const a = i / (n * 6) * TAU + b.x, u = (i % 6) / 6 * 2 - 1, d = b.r - 1.6 + 3.2 * Math.sqrt(Math.max(0, 1 - u * u)); p[i ? 'lineTo' : 'moveTo'](b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); } p.closePath(); return b; }
  /* as many bites as are missing: the ones that are remembered, and for what was lost before anybody looked some of an ordinary size */
  function chewed(left, of) {
    const lost = Math.max(0, of - left), L = life; if (L.of !== of) { L.bites = []; L.of = of; } let sum = L.bites.reduce((n, b) => n + b.n, 0);
    while (sum > lost && L.bites.length) sum -= L.bites.pop().n; for (const most = Math.max(2, Math.round(of * 0.11)); sum < lost;) { const n = Math.min(most, lost - sum); L.bites.push(biteOf(L.bites, n, of)); sum += n; }
  }
  /* What is left of it in that color, with a rim of paper that follows every tooth. only: just the piece that one bite would take. Where something is missing it is dry */
  function flesh(g, fill, bites, only) {
    const H = art.heart; g.save(); if (only) g.clip(only.p); g.save(); g.clip(H.e); g.fillStyle = CREAM; g.fill(H.o); g.fillStyle = fill; g.fill(H.p); if (fill === RED) { H.shine.fill(g, '#ff8a7a'); H.wet.fill(g, '#9c130e'); }
    g.strokeStyle = CREAM; g.lineWidth = 6; g.lineJoin = 'round'; bites.forEach((b) => g.stroke(b.p)); if (only) g.stroke(only.p); g.fillStyle = P.ink; bites.forEach((b) => g.fill(b.p)); g.restore();
    g.clip(H.o); g.fillStyle = DRY; bites.forEach((b) => g.fill(b.p)); g.restore();
  }
  let ahead = { key: '', b: null };                   // the next bite, worked out once
  function nextBite() { if (!loose.cost || loose.mortal) return null; const key = life.bites.map((b) => b.n).join() + '/' + life.of + '/' + loose.cost; if (ahead.key !== key) ahead = { key, b: biteOf(life.bites, Math.max(loose.cost, life.of * 0.045), life.of) }; return ahead.b; }
  const lub = (q) => (q < 0 ? 0 : Math.min(1, q / 0.05) * Math.exp(-Math.max(0, q - 0.05) * 9)), thump = () => (calm() ? 0 : lub(risk.beat) + 0.7 * lub(risk.beat - 0.24));      // two knocks, like the real thing
  function threat(T, base) {
    const cost = T && T.cost > 0 && !(lesson() && !T.lethal) ? T.cost : 0, mortal = !!(cost && T.lethal), held = !!(T && base && T !== base), saved = held && !!base.lethal && !mortal, sure = !T || T.sure !== false;
    if (T && (loose.cost !== cost || loose.mortal !== mortal || loose.sure !== sure)) loose = { cost, mortal, sure, t: 0 };
    if (cost === risk.cost && mortal === risk.mortal && held === risk.held && saved === risk.saved) { risk.sure = sure; return; }
    risk = { cost, mortal, held, saved, sure, t: cost === risk.cost && mortal === risk.mortal && saved === risk.saved ? risk.t : 0, beat: risk.beat };
  }
  /* n hearts gone, or grown back when it is less than nothing */
  function ouch(n, left) {
    const of = Math.max(1, S.heartsMax); S.hearts = left; if (n > 0) {
      chewed(left + n, of); const was = life.bites.slice(), b = biteOf(was, n, of), a = b.r > 90 ? -0.8 : Math.atan2(b.y, b.x); life.hurt = 0; life.bites.push(b);
      if (!calm()) { life.bits = life.bits.filter((p) => p.drop).concat({ was, b, a, t: 0 }); for (let i = 0; i < 5 + Math.min(9, n * 2); i++) life.bits.push({ drop: 1.6 + Math.random() * 3.4, a: a - 0.9 + Math.random() * 1.8, v: 70 + Math.random() * 150, t: 0 }); }
    } else { life.gain = 0; chewed(left, of); } loose = { cost: 0, mortal: false, sure: true, t: 9 };
  }
  function drawHeart(g, L, t, dt) {
    const h = life, of = Math.max(1, S.heartsMax), k = HEART / 82, low = S.hearts <= Math.max(3, of * 0.2), still = calm(); risk.t += dt; risk.beat += dt; loose.t += dt; h.hurt += dt; h.gain += dt; if (risk.beat > (risk.mortal ? 1.02 : low ? 0.92 : 1.6)) risk.beat = 0;
    let lost = 0; for (const b of h.bites) lost += b.n; if (h.of !== of || lost !== of - S.hearts) chewed(S.hearts, of);
    const next = nextBite(), b = thump(), hurt = still ? 0 : Math.exp(-h.hurt * 6), mortal = loose.mortal, z = 1 + b * (mortal ? 0.12 : low ? 0.08 : 0.035) - 0.16 * hurt * Math.cos(h.hurt * 30) + (still ? 0 : 0.2 * Math.exp(-h.gain * 6) * Math.sin(h.gain * 20));
    g.save(); g.translate(L.hx + noise1(t * 40, 3) * hurt * 6, L.hy + noise1(t * 40, 4) * hurt * 5); g.scale(k * z, k * z);
    if (mortal) { g.save(); g.rotate(0.2); g.scale(1.02 + b * 0.12, 1.02 + b * 0.12); art.rays.fill(g, BITE); g.restore(); }
    g.fillStyle = h.hurt < 0.07 ? CREAM : DRY; g.fill(art.heart.o); if (!mortal) flesh(g, RED, next ? h.bites.concat(next) : h.bites);
    if (next || mortal) {                             // loose, and it knows
      const u = still ? 1 : outBack(clamp(loose.t / 0.2)), a = next ? Math.atan2(next.y, next.x) : 0, d = next ? u * (4.5 + b * 2.5) : 0, s = still ? 0 : mortal ? 1.6 : 0.8;
      g.save(); g.translate(Math.cos(a) * d + noise1(t * 22, 8) * s, Math.sin(a) * d + noise1(t * 22, 9) * s); g.rotate(next && !still ? 0.03 * Math.sin(t * 9) : 0); flesh(g, loose.sure ? BITE : mortal ? '#8a1f18' : DRY, h.bites, next);
      if (mortal) { g.lineWidth = 4.4; g.lineJoin = 'miter'; g.strokeStyle = INK; g.beginPath(); [[1, -20], [-7, -9], [5, 0], [-5, 11], [4, 20], [-1, 39]].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } g.restore();
    }
    const str = String(Math.max(0, S.hearts)), size = str.length > 2 ? 30 : 38; for (const [x, y] of [[-3, 0], [3, 0], [0, -3], [0, 3], [2, 4], [4, 3]]) Type.text(g, str, x, y - 1, size, INK, { align: 'center', dry: false });
    Type.text(g, str, 0, -1, size, CREAM, { align: 'center', dry: false }); g.restore();
    h.bits = h.bits.filter((p) => (p.t += dt) < 1);
    h.bits.forEach((p) => {
      const u = p.t; if (p.drop) { g.fillStyle = RED; g.beginPath(); g.ellipse(L.hx + Math.cos(p.a) * (14 + p.v * u), L.hy + Math.sin(p.a) * (14 + p.v * u) + 420 * u * u, p.drop * 0.8, p.drop * 1.3 * clamp((1 - u) * 3), 0, 0, TAU); g.fill(); return; }
      g.save(); g.translate(L.hx + Math.cos(p.a) * (4 + 60 * u), L.hy + Math.sin(p.a) * (4 + 60 * u) - 50 * u + 360 * u * u); g.scale(k, k); g.rotate(u * 2.2); flesh(g, u < 0.06 ? CREAM : BITE, p.was, p.b); g.restore();
    });
  }

  // ---------------------------------------------------------------- what you carry
  /* list: R.spots(run), so one entry for every slot: {ids, taped, box, shut} {gum} null. A bare list of names will do. more: things that are only lent for this fight */
  function setSlots(list, more = []) {
    const T = (R() && R().TRINKETS) || {}, made = (q, i) => { if (!q) return { key: 'hole' + i }; if (q.gum) return { key: 'gum', gum: true }; const ids = typeof q === 'string' ? [q] : q.ids; return { key: ids.join('+'), ids, taped: !!q.taped, box: !!q.box, shut: !!q.shut, lent: !!q.lent, gadgets: ids.filter((id) => (T[id] || {}).kind === 'gadget') }; };
    S.slots = list.concat(more.map((id) => ({ ids: [id], lent: true }))).map(made); while (S.slots.length < 5 && !more.length && list.every((q) => typeof q === 'string')) S.slots.push({ key: 'hole' + S.slots.length });
    S.slots.forEach((e) => (e.ids || []).forEach((id) => thing(id)));
  }
  function thing(id) { let q = things.get(id); if (!q) things.set(id, q = { pop: 9, text: '', born: things.size ? 0 : 9, most: 0, grew: 9, tag: null }); return q; }
  /* Things that count down, and things that are finished for the fight. {next: n} the nth X, turn or score from now sets it off; {used: true} */
  function mood(run, ids = S.slots.flatMap((e) => e.ids || [])) {
    const D = run.duel, out = {}; if (!D || D.finished) return out; const M = D.mem || {}, v = (id, k) => R().val(run, id, k), X = (id) => { const n = v(id, 'nth'); return { next: n - (run.taps % n), what: 'X' }; };
    const ask = {
      stickerStar: () => X('stickerStar'), laminator: () => X('laminator'), stamp: () => X('stamp'), twoFaces: () => { const n = v('twoFaces', 'nth'); return { next: n - ((run.mem.faces || 0) % n) }; },
      warmup: () => ({ used: !!M.scores }), photocopier: () => ({ used: !!M.scores }), gum: () => ({ used: !!M.gum }), fountainPen: () => ({ used: (M.pen || 0) >= v('fountainPen', 'n') }), mirrorTape: () => ({ used: D.placed >= v('mirrorTape', 'n') }), juiceBox: () => ({ used: !!run.mem.juiceBox }),
    };
    ids.forEach((id) => { if (ask[id]) try { out[id] = ask[id](); } catch (err) { /* a knickknack somebody has rewritten: no badge */ } });
    return out;
  }
  let moods = {}, theirs = null;
  /* What has grown all day stands on the thing itself (R.tag), in your own ink, four signs at most. It hops when there is more of it */
  const worth = (s) => parseFloat(String(s).replace(/^\+/, '')) || 0, brief = (s) => { const m = /^\+?(\d+)$/.exec(s = String(s)); return (m && +m[1] > 999 ? (s[0] === '+' ? '+' : '') + Math.min(99, Math.floor(m[1] / 1000)) + 'k' : s).slice(0, 4); };
  const DAY = { permanentMarker: 'marker', goldChart: 'goldChart', stickerStar: 'star', reportCard: 'reportCard', ruler: 'ruler' };      // where the day keeps it, for those whose rule has no tag
  function grown(ids, still) { const Q = R(), f = Q && Q.tag; if (!f || !theirs) return; ids.forEach((id) => { let v = null; try { v = f(theirs, id); if (!v && DAY[id] && theirs.mem[DAY[id]] && !(Q.TRINKETS[id] || {}).tag) v = '+' + theirs.mem[DAY[id]]; } catch (e) { /* somebody is rewriting it: no number */ } const q = thing(id), was = q.tag; q.tag = v === null || v === undefined || v === '' ? null : brief(v); if (!still && q.tag !== was && q.tag !== null && (was === null || worth(v) > worth(was))) q.grew = 0; }); }
  function badge(g, q, x, y) {
    if (q.tag === null) return; const u = clamp(q.grew / 0.42), up = u < 1 && !calm(), size = 16, w = Math.max(9, smallWidth(g, q.tag, size, 'Display')) / 2 + 3, k = up ? 1 + 0.5 * Math.sin(Math.PI * Math.pow(u, 0.6)) : 1; g.save(); g.translate(x, y - (up ? 15 * 4 * u * (1 - u) : 0)); g.scale(k, k); g.rotate(-0.06);
    g.beginPath(); g.moveTo(-w - 1.5, -9.5); g.lineTo(w + 1, -10.5); g.lineTo(w + 2.5, 10); g.lineTo(-w - 2.5, 10.5); g.closePath(); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(-w, -8); g.lineTo(w - 0.5, -9); g.lineTo(w + 0.6, 7.4); g.lineTo(-w - 0.6, 8); g.closePath(); g.fillStyle = CREAM; g.fill(); g.font = size + 'px Display'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = BLUE; g.fillText(q.tag, 0, 5.4); g.restore();
  }
  const slotOf = (id) => S.slots.findIndex((e) => e.ids && e.ids.includes(id));
  function pop(id, text) { if (slotOf(id) < 0) return false; const q = thing(id); q.pop = BT.Acts.again(id, q.pop); q.text = text || ''; grown([id]); return true; }
  /* where that is on the glass, for effects that start there */
  function spot(id) {
    const L = place(); if (id === 'hearts' || id === 'candy') return { x: L.hx, y: L.hy }; const i = slotOf(id), j = S.pockets.indexOf(id); return i >= 0 ? { x: L.slot(i), y: L.mid } : j >= 0 ? { x: L.pocket(j), y: L.mid } : { x: L.W / 2, y: L.mid };
  }
  const left = (id) => S.charges[id], armed = (id) => !!S.armed[id], off = (id) => S.disabled.includes(id), done = (id) => !!(moods[id] && moods[id].used) || (left(id) === 0 && !armed(id));

  function drawSlots(g, L, t, dt) {
    const late = [], top = [], badges = [], z = Math.min(1, L.z / 46), still = calm(); things.forEach((q) => { q.pop += dt * rate(); q.born += dt; q.grew += dt * rate(); });
    const one = (e, i, over) => {
      const x = L.slot(i), y0 = L.mid;
      if (!over) { const z0 = Math.min(1, L.w(i) / 46); g.save(); g.translate(x, y0); g.scale(z0, z0); g.rotate((i % 2 ? 1 : -1) * 0.02); if (!e.ids) art.hole.fill(g, '#2b2220'); if (!e.ids || e.gum) art.sewn.fill(g, P.pale); if (e.gum) { g.rotate(-0.1); art.gum.fill(g, '#ff8fa3'); art.gumLit.fill(g, CREAM); art.gumDark.fill(g, '#c8506a'); } g.restore(); if (!e.ids) return; }
      const live = Math.min(...e.ids.map((id) => things.get(id).pop)), born = Math.max(...e.ids.map((id) => things.get(id).born)); const long = Math.max(...e.ids.map((id) => BT.Acts.secs(id))); if (!over && live < long) { top.push([e, i]); return; }      // the lively ones go on top of the numbers, later
      const p = clamp(live / long), up = live < long, hop = 0, big = up && !still ? 1 + 0.18 * Math.sin(Math.PI * p) : 1, size = (e.taped ? 45 : 42) * z, on = e.ids.some(armed), out = e.ids.every(off), spent = out || e.ids.every(done), ready = !spent && e.gadgets.some((id) => left(id) > 0);
      const soon = !still && e.ids.some((id) => moods[id] && moods[id].next === 1 && !off(id)), f = (t * 0.9 + i * 0.83) % 7, rest = ready && !still && f < 0.52 ? Math.max(0, Math.sin(f * 6)) * 5 : 0, drop = born < 0.3 && !still ? (1 - outBack(born / 0.3)) * -40 : 0;      // now and then one fidgets
      const y = y0 - 1 - hop - rest - (on ? 4 : 0) - (soon ? 2 + 2 * Math.sin(t * 6) : 0) + drop;
      if (up && p < 0.7) { const k = size / 46 * lerp(0.7, 1.15, outCubic(p * 1.6)); g.save(); g.translate(x, y); g.scale(k, k); g.rotate(i); art.rays.fill(g, P.accent); g.restore(); }
      if (!(hold && hold.mode === 'aim' && e.ids.includes(hold.id))) {
        g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.8 + i * 1.7) * (still ? 0 : 0.025) + (on && !still ? Math.sin(t * 9) * 0.06 : 0) + hop * 0.008 * (i % 2 ? 1 : -1)); g.scale(big, big);
        const o = { palette: S.boss ? P : 'ink', spent, t }, act = (id, X, Y, size) => BT.Acts.draw(g, id, X, Y, size, things.get(id).pop / BT.Acts.secs(id), { palette: o.palette, spent: spent && !up, t, big: 0.7, seed: i }); if (e.shut) icon(g, 'kit_shoebox', 0, 0, size, o); else if (e.taped) { act(e.ids[0], -size * 0.22, -size * 0.13, size * 0.84); act(e.ids[1], size * 0.23, size * 0.15, size * 0.84); g.rotate(0.95); g.scale(size / 52, size / 50); art.tape.draw(g, '#efd98f', INK); art.tapeLit.fill(g, '#fff3c4'); } else act(e.ids[0], 0, 0, size);
        if (out) { g.scale(size / 60, size / 60); art.strike.fill(g, P.hot === CLASS.hot ? RED : P.hot); } g.restore();
      }
      if (on) { g.save(); g.translate(x, L.line - 3); art.under.fill(g, P.accent); g.restore(); }
      if (!e.shut) { const two = e.taped && e.ids.every((id) => things.get(id).tag !== null), w = two ? e.ids.map((id) => Math.max(9, smallWidth(g, things.get(id).tag, 16, 'Display') / 2 + 3)) : null; e.ids.forEach((id, j) => badges.push([things.get(id), x + (two ? (j ? w[0] : -w[1]) : size * (j || !e.taped ? 0.26 : -0.26)), y0 + size * 0.4])); }      // all of them along the foot: above is the sum
      // underneath: how often it still works, or how long until it does
      const m = e.ids.map((id) => moods[id]).find((q) => q && q.next), pips = e.gadgets.filter((id) => left(id) !== undefined).flatMap((id) => { const q = things.get(id), n = left(id); q.most = Math.max(n, q.most || 0); return Array.from({ length: q.most }, (_, j) => j < n); });
      if (pips.length > 4) small(g, pips.filter(Boolean).length + ' left', x, L.line + 6, 16, P.pale, 'center'); else if (pips.length) pips.forEach((yes, j) => { g.save(); g.translate(x + (j - (pips.length - 1) / 2) * 11, L.line + 6); (yes ? art.pip : art.pipGone).fill(g, yes ? P.accent : P.pale); g.restore(); });
      else if (m && !out) small(g, m.next === 1 ? 'next' : 'in ' + m.next, x, L.line + 6, 16, m.next === 1 ? P.accent : P.pale, 'center');
      e.ids.forEach((id) => { const q = things.get(id); if (q.text && q.pop < 0.9) late.push([q, x]); });
    };
    S.slots.forEach((e, i) => one(e, i));
    S.pockets.forEach((id, i) => {
      const x = L.pocket(i), y = L.mid + 3, on = !!id && armed(id), up = on ? 5 : hold && hold.what.kind === 'pocket' && hold.what.i === i ? 4 : 0;
      if (id) { g.save(); g.translate(x, y - 9 * z - up); g.rotate((i ? 0.12 : -0.1) + (still ? 0 : on ? 0.06 * Math.sin(t * 9) : 0.02 * Math.sin(t * 1.3 + i * 2))); icon(g, 'pocket_' + id, 0, 0, 36 * z, { palette: S.boss ? P : 'ink', t }); g.restore(); }
      const z0 = Math.min(1, L.pw(i) / 46); g.save(); g.translate(x, y); g.scale(z0, z0); g.rotate(i ? 0.03 : -0.03); art.pocket.fill(g, '#22307a'); art.hem.fill(g, on ? yellow() : '#3a4cae'); art.seam.fill(g, P.pale); g.restore();
    });
    return () => {
      top.forEach(([e, i]) => one(e, i, true));
      badges.forEach((q) => badge(g, ...q)); const taken = []; late.sort((a, b) => a[0].pop - b[0].pop).forEach(([q, x]) => {      // the newest one is the one you want to read
        const size = 18, w = meas(q.text) * size, k = clamp(q.pop / 0.12), tx = clamp(x, PAD + w / 2, L.W - PAD - w / 2), ty = L.line + 9 - 3 * outCubic(q.pop / 0.9);      // on the thing itself, which has just jumped out of the way: the row above is being read
        if (taken.some((p) => Math.abs(p[0] - tx) < p[1] + w / 2 + 10)) return; taken.push([tx, w / 2]);
        g.save(); g.translate(tx, ty); g.scale(lerp(1.5, 1, k), lerp(1.5, 1, k)); g.fillStyle = P.ink; g.fillRect(-w / 2 - 6, -12, w + 12, 24); Type.text(g, q.text, 0, 0, size, P.accent, { align: 'center', dry: false }); g.restore();
      });
    };
  }

  // ---------------------------------------------------------------- the head
  const JAG = [[-22, 5], [-14, -4], [-6, 4], [1, -6], [8, 3], [14, -3], [22, 4]];
  function torn(g, a, b) {                          // part of the stroke between a and b (0..326), both ends ripped the same way
    g.beginPath();
    JAG.forEach(([y, x], i) => { const X = a <= 0 ? -20 : a + x; i ? g.lineTo(X, y) : g.moveTo(X, y); });
    for (let i = JAG.length - 1; i >= 0; i--) g.lineTo(b >= BAR ? BAR + 24 : b + JAG[i][1], JAG[i][0]);
    g.closePath(); g.clip();
  }
  /* The bar, its number and all that a blow takes off are this round alone (R.roundOf); of the rest one sees a fist for every round that is still to come. S.hp stays the whole truth */
  const round = () => R().roundOf({ boss: S.boss && S.phases.length > 0, subject: S.subject, phase: S.phase, hp: S.hp, hpMax: S.hpMax });
  const floorHp = () => round().floor, share = (hp) => { const q = round(); return clamp((hp - q.floor) / q.max); }, isDown = () => S.boss && S.hp > 0 && S.hp <= floorHp() && !due;
  const taken = (n) => Math.max(0, Math.min(n, S.hp - floorHp()));
  function hpTo(hp) {
    const a = share(hp), b = clamp(hpShown); S.hp = hp; hpRead = Math.max(0, hp - floorHp()); barHurt = 0; if (hp <= floorHp() && b > 0) downT = 0;
    if (a < b) scraps.push({ a: a * BAR, b: b * BAR, t: 0.2, s: (scraps.length % 2 ? 1 : -1) });
    hpShown = a;
  }
  /* The blow is on the paper and its number is still in the air. Alone it keeps them waiting. In a row of them every one cracks a piece off that
     stays where it is, pale and shaking, until the sum of them all comes down: then they go together */
  function later(hp, chain) {
    S.hp = hp; if (!chain) { due = { hp, t: 0 }; return; } const a = share(hp), b = clamp(hpShown); due = { hp, t: 0 }; hpRead = Math.max(0, hp - floorHp()); barHurt = 0.1; if (a < b) scraps.push({ a: a * BAR, b: b * BAR, t: 0, hang: true, s: (scraps.length % 2 ? 1 : -1) }); hpShown = a;
  }
  function land() {
    tell(); if (!due) return; const hp = due.hp; due = null; let i = 0; hpTo(hp); scraps.forEach((q) => { if (q.hang) { q.hang = false; q.t = 0.26 - 0.03 * Math.min(6, i++); } });
  }
  /* the last piece: the whole stroke gives way in the middle, name and all, and hangs from its two nails */
  function snap() { tell(); if (due) { S.hp = due.hp; due = null; } hpShown = 0; hpRead = 0; scraps = []; snapT = { t: 0 }; barHurt = 0; sfx('gad_ruler', { pitch: -4, vol: 1 }); }
  const barAt = () => { const L = place(); return { x: PAD - 2, w: L.ex - PAD - 4, y: L.top + 16 }; };

  function drawHead(g, L, t, dt) {
    g.fillStyle = P.ink; g.fillRect(0, 0, L.W, L.top + 52);
    g.save(); g.translate(0, L.top + 52); g.scale(L.W / 330, 1); art.rule.fill(g, P.pale); g.restore();
    if (!S.name) return;
    barHurt += dt; howT += dt; downT += dt; roundT += dt; if (fill) { fill.t += dt * Math.min(2, rate()); const u = clamp((fill.t - 0.16) / 0.55); hpShown = share(S.hp) * outCubic(u); hpRead = Math.max(0, S.hp - floorHp()) * outCubic(u); if (u >= 1) fill = null; }
    if (due && (due.t += dt * rate()) > 2.6 && !(BT.Fx && BT.Fx.flying) && !Hud.busy) land();      // nobody came: it is true all the same
    const q = barAt(), k = q.w / BAR, kk = 0.84, sh = calm() ? 0 : Math.exp(-barHurt * 9) * 6, bx = q.x + noise1(t * 46, 11) * sh, by = q.y + noise1(t * 46, 12) * sh, rd = round(), over = isDown() && !fill, hp = over ? (W().calls || {}).down || 'DOWN!' : fmt(hpRead), hw = Math.max(rd.left ? 58 : 0, meas(rd.max < 1e4 ? fmt(rd.max).replace(/\d/g, '0') : '00.0K') * 20);
    const fists = rd.left + (fill && fill.fist ? 1 : 0), name = cap(S.name), size = fit(name, 30, q.w - hw - 26 - (S.boss ? (rd.left + (fill ? 1 : 0)) * FIST + 4 : 0)), letters = (col) => { Type.text(g, name, 10 / k, 0.5, size, col, { dry: false }); };
    /* the letters belong to the stroke: what is torn off takes its share of them along */
    const bar = (fn, x = bx, y = by) => { g.save(); g.translate(x, y); g.scale(k, kk); fn(); g.restore(); }, words = (fn) => { g.save(); if (fn) fn(); g.translate(bx, by); Type.text(g, name, 11, 0.5, size, CREAM, { dry: false }); g.restore(); };
    const shade = () => { g.save(); g.translate(bx, by); Type.text(g, name, 13, 3, size, INK, { dry: false }); g.restore(); };
    if (snapT) { snapped(g, q, k, kk, name, size, dt); return; }
    bar(() => art.lines.fill(g, P.pale));
    if (hpShown > 0) bar(() => { torn(g, 0, hpShown * BAR); art.bar.fill(g, P.hot); });
    const hits = S.load && !S.load.gone && !cast ? S.load : cast, off = hits ? taken(hits.total) : 0;      // what the blow would take off, if it came now
    if (off > 0 && !fill) bar(() => { torn(g, Math.max(0, hpShown - off / rd.max) * BAR, hpShown * BAR); g.fillStyle = P.ink; g.fillRect(-20, -24, 390, 48); art.hatch.fill(g, P.hot); });
    shade(); words();
    /* so many rounds are still in him. The one that begins now has jumped off its place, and the new bar comes out of it */
    for (let i = 0; i < fists; i++) { const go = fill && fill.fist && i === fists - 1 ? clamp(fill.t / 0.2) : 0; if (go >= 1) continue; const z = calm() ? 1 - go : (1 + 0.9 * Math.sin(go * Math.PI * 0.6)) * (1 - go * go) * (over && i === fists - 1 ? 1 + 0.12 * Math.abs(Math.sin(t * 7)) : 1); g.save(); g.translate(bx + 11 + meas(name) * size + 15 + i * FIST, by + 0.5); g.rotate(i % 2 ? 0.1 : -0.08); g.scale(z * 0.5, z * 0.5); art.fist.draw(g, CREAM, INK); art.fistIn.fill(g, INK); g.restore(); }
    const pop1 = over && !calm() ? 1 + 0.5 * Math.exp(-downT * 7) : 1, hx = bx + q.w - 9; g.save(); g.translate(hx, by + 0.5); g.scale(pop1, pop1); Type.text(g, hp, 2, 2, 20, INK, { align: 'right', dry: false }); Type.text(g, hp, 0, 0, 20, over ? yellow() : CREAM, { align: 'right', dry: false }); g.restore();
    // what was just torn off: pale for a moment, then it falls
    scraps = scraps.filter((s) => s.t < 1.1);
    scraps.forEach((s) => {
      const piece = () => { torn(g, s.a, s.b); art.bar.fill(g, P.pale); g.save(); g.scale(1 / k, 1 / kk); Type.text(g, name, 11, 0.5, size, INK, { dry: false }); g.restore(); };
      if (s.hang) { const j = calm() ? 0 : 1.6; g.save(); g.translate(bx + s.a * k + noise1(t * 40, s.a + 3) * j, by + 1.5 + noise1(t * 40, s.a + 7) * j); g.scale(k, kk); g.rotate(s.s * 0.012); g.translate(-s.a, 0); piece(); g.restore(); return; }
      s.t += dt * Math.min(2, rate());
      const f = Math.max(0, s.t - 0.34), y = f * f * 520, z = clamp(1.25 - f * 1.5); if (z <= 0.02) return;
      g.save(); g.translate(bx + s.a * k, by + y); if (!calm()) g.rotate(s.s * f * 0.9); g.scale(k * z, kk * z * (s.t < 0.06 ? 1.4 : 1)); g.translate(-s.a, 0); piece(); g.restore();
    });
    drawHow(g, L, t);
  }
  /* under it, always: how they play. When something is coming, that, and in how many turns */
  const ROUND = 2.4;                                    // so long it says which round this is, before it says how they play
  function drawHow(g, L, t) {
    if (S.boss && S.phases.length && roundT < ROUND) {
      const rd = round(), c = W().calls || {}, y = L.top + 40, u = clamp(roundT / 0.16), v = clamp((roundT - ROUND + 0.12) / 0.12); howT = 0; g.save(); g.beginPath(); g.rect(L.W * v, y - 14, L.W * outCubic(u), 28); g.clip(); Type.text(g, rd.left ? put(c.round || '', { n: rd.n, of: rd.of }) : c.lastRound || '', PAD, y, 19, P.accent, { dry: false }); g.restore(); return;
    }
    const h = S.how; if (!h || !h.text) return; const y = L.top + 40, x0 = PAD, max = L.ex - x0 + 2, u = clamp(howT / 0.16), still = calm(), worse = h.worse && howT < 6;
    g.save(); if (u < 1) { g.beginPath(); g.rect(0, y - 14, L.W * outCubic(u), 28); g.clip(); }
    if (h.n) {
      const col = h.ghost ? (((BT.Scenes || {})[h.ghost] || {}).palette || WORLD).accent : S.boss ? P.accent : BITE, str = h.n < 2 ? 'NEXT TURN' : `IN ${h.n} TURNS`, w = meas(str) * 17, k = h.n < 2 && !still ? 1 + 0.05 * Math.pow(Math.max(0, Math.sin(t * 6)), 4) : 1;
      g.save(); g.translate(x0, y); g.scale(k, k); Type.text(g, str, 0, 0, 17, col, { dry: false }); g.restore(); const s = curly(h.text), z = fitSmall(g, s, 17, max - w - 8); small(g, s, x0 + w + 8, y - 0.5, z, P.pale);
    } else { const s = curly(worse ? h.worse : h.text), z = fitSmall(g, s, 17, max); small(g, s, x0, y - 0.5, z, worse ? BITE : P.pale); }
    g.restore();
  }
  function snapped(g, q, k, kk, name, size, dt) {
    const B = snapT, at = BAR * 0.5; B.t += dt * Math.min(1.6, rate()); const e = calm() ? 0.1 : 0.12 * (1 - Math.exp(-B.t * 5) * Math.cos(B.t * 17));
    for (const d of [0, 1]) { g.save(); g.translate(q.x + d * q.w, q.y - 6); g.rotate((d ? -1 : 1) * e * (d ? 1.1 : 1)); g.translate(-d * q.w, 6); g.scale(k, kk); torn(g, d ? at : 0, d ? BAR : at); art.lines.fill(g, P.pale); art.bar.fill(g, B.t < 0.07 ? P.pale : P.hot); g.scale(1 / k, 1 / kk); Type.text(g, name, 11, 0.5, size, CREAM, { dry: false }); g.restore(); }
    if (B.t < 0.5) { const Q = rnd(9), u = B.t; g.fillStyle = P.pale; for (let i = 0; i < 9; i++) { const a = -Math.PI * Q(), v = 90 + 190 * Q(), r = (2 + 3 * Q()) * (1 - u / 0.5), X = q.x + at * k + Math.cos(a) * v * u, Y = q.y + Math.sin(a) * v * u + 620 * u * u; g.beginPath(); g.moveTo(X - r, Y); g.lineTo(X + r * 0.4, Y - r); g.lineTo(X + r, Y + r * 0.7); g.fill(); } }
  }

  function drawBell(g, L, t, dt) {
    if (!S.name) return;
    bellHop += dt;
    const near = S.bell <= 3, rung = S.bell <= 0, hit = Math.exp(-bellHop * 3.2), still = calm(), amp = still ? 0 : near ? 0.09 + (3 - Math.max(0, S.bell)) * 0.04 + hit * 0.4 : 0.035;
    swing = Math.sin(t * (near ? 5.4 : 1.7)) * amp + Math.sin(bellHop * 24) * hit * (still ? 0 : 0.3);
    const size = 0.78 * (1 + (still ? 0 : hit * 0.12 * clamp(bellHop / 0.05))), n = rung ? '-' + (S.late + 1) : String(S.bell);
    g.save(); g.translate(L.bx, L.top - 1); g.rotate(swing); g.scale(size, size);
    art.rope.fill(g, P.pale);
    const body = near ? P.hot : P.accent;
    g.save(); g.rotate(-swing * 1.6); art.clap.draw(g, body, P.ink); g.restore();
    art.bell.draw(g, body, P.ink); art.bell.within(g, (q) => { if (near) art.bellDark.fill(q, P.ink); }); art.bellLip.fill(g, P.ink);
    if (near && (hit > 0.15 || rung) && !still) art.ring.fill(g, P.pale);
    Type.text(g, n, -0.5, 31, n.length > 1 ? 21 : 26, near ? CREAM : P.ink, { align: 'center', dry: false });
    g.restore();
  }

  // ---------------------------------------------------------------- row 1: a hit is told
  /* Every move in it is called by its name, and with every name the number grows: a stroke of your pen goes through the old one and the next stands where it stood, bigger.
     What was crossed out stays lying about in small, like sums on the edge of a page. The last one is underlined twice.
     The page does not wait for this and this does not wait for the page: a small hit is told in one breath, a big one runs on into the silence after the bang.
     tale: {calls: [{name, n, at: when, on the clock that only runs while we are drawn, big}], sum, links, open: more may come, tier} */
  let tale = null; const PACE = 0.25;
  function call(name, n, o = {}) {
    if (!tale || (tale.out !== undefined && !o.on)) tale = { calls: [], sum: 0, links: 0, tier: 0, t: 0, open: true, total: 0, more: 0 };
    const T = tale, last = T.calls[T.calls.length - 1]; if (last && last.name === name && last.n === n) return;
    if (last && o.same && last.name === name) { last.n = n; last.fresh = ran; return; }
    const gap = last ? PACE * (last.at - ran > 0.7 ? 0.45 : last.at - ran > 0.3 ? 0.7 : 1) : 0, at = last ? Math.max(ran, last.at + gap) : ran; T.calls.push({ name, n, at, tier: o.tier || 0, sub: o.sub || '', things: o.things, aside: o.aside, low: o.low, seed: T.calls.length % 3 }); T.total = n; T.more = 0; T.out = undefined;
  }
  /* the names in one blow and what the number was after each. Everything flat comes before everything that multiplies, so the order is free and the end is always e.damage */
  function story(e) {
    const c = W().calls || {}, base = tale && !tale.pen ? tale.sum : 0, out = [], T = (id) => ((R().TRINKETS || {})[id] || (R().SUBJECTS || {})[id] || {}).name || ''; let ink = 0, press = 0;
    const say = (name, sub) => out.push({ name, sub, n: base + Math.floor(ink * press + 1e-6) }), lines = e.lines || [], step = e.step || 1;
    if (e.repeat || !lines.length) return [{ name: cap(T(e.src) || c.back), n: base + e.damage }];
    if (step > 1) return [{ name: put(c.strike || 'STRIKE-THROUGH \u00d7{n}', { n: step }), n: base + e.damage }];
    const flat = e.tally.filter((q) => !q.xpress), own = flat.filter((q) => !q.id && !/^(double|steal)$/.test(q.move) && !/^Streak/.test(q.label || '')), add = (list) => list.forEach((q) => { ink += q.ink || 0; press += q.press || 0; });
    add(own); const lv = own.reduce((m, q) => Math.max(m, q.move ? q.level || 0 : 0), 0); say(shapeOf(lines), lv > 1 ? 'level ' + lv : '');
    const back = flat.filter((q) => /^Streak/.test(q.label || '')), steal = flat.filter((q) => q.move === 'steal'), help = flat.filter((q) => q.id), dbl = flat.filter((q) => q.move === 'double');
    if (steal.length) { add(steal); const who = S.name || ''; say(put(c.steal || '', { whose: cap(who + (/s$/i.test(who) ? '\u2019' : '\u2019s')) })); Object.assign(out[out.length - 1], { aside: true, low: put((c.steal || '').toLowerCase(), { whose: who + (/s$/i.test(who) ? '\u2019' : '\u2019s') }) }); } if (back.length) { add(back); say(c.back || 'BACK TO BACK'); }
    const mult = e.tally.filter((q) => q.xpress && !q.combo), all = help.concat(mult), names = [...new Set(all.map((q) => q.label || T(q.id)).filter(Boolean))]; add(help); mult.forEach((q) => { press *= q.xpress; }); if (all.length) { say(cap(names[0] || ''), names.length > 1 ? `and ${names.length - 1} more` : ''); out[out.length - 1].things = names; }
    const two = e.tally.find((q) => q.combo); if (two || dbl.length) { add(dbl); press *= two ? two.xpress : 1; say(count(lines.length, 'lines') || move('double'), dbl.length && dbl[0].level > 1 ? 'level ' + dbl[0].level : ''); }
    out[out.length - 1].n = base + e.damage; return out;
  }
  /* while the pen is still down: one line, two lines, three */
  function pen(q) {
    if (!q || !q.n) { if (tale && tale.pen) tale = null; return; }
    const off = goes(q), name = off.length < 2 ? shapeOf(off) : count(off.length, 'lines'), sum = q.total || q.sum; if (!tale || !tale.pen) { tale = null; call(name, sum); tale.pen = true; } else call(name, sum, { same: true, on: true });
  }
  /* BT.Strike knows whether it is on the paper and BT.Loaded what that is worth by now, so nobody has to tell us. When it has been gone for a moment and no blow has come of it, it was only a try */
  let penGone = 0;
  function watchPen(dt) {
    const K = BT.Strike, Q = BT.Loaded, on = K && K.paper && Q && Q.info && Q.lines.length && S.load; if (on && Q.info.did) Q.info.did.forEach((q) => slip(q.id, q)); if (on && !(tale && !tale.pen)) { penGone = 0; pen({ n: Q.lines.length, sum: Q.info.sum, total: Q.info.total, off: Q.info.off, lines: Q.lines }); }
    else if (tale && tale.pen && !on && S.load && !S.load.gone && (penGone += dt) > 0.12) pen(null);
  }
  const tell = () => { if (tale && tale.held) { tale.held = tale.open = false; tale.calls[tale.calls.length - 1].at = ran; } };              // the sum has come down: now it may be written here as well
  function endTale() { tell(); if (tale) { tale.open = false; tale.over = true; } }

  /* One score. The page deals the tally into beats (Board.timing) and whatever you carry jumps on its beat; health goes when the page says so */
  async function tally(e) {
    const flat = !e.lines.length || e.repeat, B = board(), T = B && B.timing ? B.timing(e) : null, beats = T ? T.beats : e.tally.map((c, i) => ({ from: i, to: i, d: clamp(0.95 / e.tally.length, 0.032, 0.115) }));
    cast = null; if (S.load) S.load = Object.assign({}, S.load, { gone: true, can: false }); S.ask = false; if (e.step > 1) shared('chain', { step: e.step }); if (T && !B.onBeat) B.onBeat = Hud.beat;
    if (!e.wasted) { const calls = story(e); if (tale && tale.pen && calls.length > 1) tale = null; else if (tale) tale.pen = false; calls.forEach((c, i) => call(c.name, c.n, { sub: c.sub, things: c.things, aside: c.aside, low: c.low, on: true, tier: i === calls.length - 1 ? e.tier : 0 })); tale.sum = calls[calls.length - 1].n; tale.links++; tale.tier = Math.max(tale.tier, e.tier); tale.held = Hud.chain === 2; tale.open = Hud.chain > 0; }
    const me = gate = { gates: [], heard: -1 }, t0 = ran, until = (x) => (x > 0.002 ? wait(x) : null);
    if (!flat) {
      for (let j = 0, s0 = t0; j < beats.length; j++) {
        const b = beats[j], i = b.from;
        /* the page does not wait for us. When it is already past this one (slow frame, long list), do it and move on */
        if (T) { if (me.heard < i && (!j || s0 + b.t > ran)) await Promise.race([new Promise((ok) => { me.gates[i] = ok; }), wait(Math.max(0, s0 + b.t - ran) + (j ? 0.02 : 0.5))]); if (!j) s0 = ran - b.t; }
        for (let k = b.from; k <= b.to; k++) { const c = e.tally[k]; if (c.id) pop(c.id, c.xpress ? '\u00d7' + trim(c.xpress) : '+' + fmt(c.ink || c.press || 0)); if (Hud.on.entry) Hud.on.entry(c, k, e); }
        shared(e.tally[i].xpress ? 'combo' + clamp(Math.round(e.tally[i].xpress), 2, 4) : e.tally[i].press ? 'press_up' : 'tally', { step: i }); if (!T) await wait(b.d);
      }
    } else { if (e.src) pop(e.src); }
    if (Hud.on.brink && e.hp <= 0 && !e.wasted) { await until(T ? t0 + T.slam - 0.06 - ran : 0.07); Hud.on.brink(e); }
    await until(T ? t0 + T.slam - ran : 0.1);
    S.hpMax = e.hpMax; if (!e.wasted) { if (BT.Fx && BT.Fx.total && B) later(e.hp, Hud.chain); else hpTo(e.hp); }
    shared(['hit_s', 'hit_s', 'hit_m', 'hit_l', 'hit_xl', 'hit_xl'][e.tier] || 'hit_s');
    if (said && !said.low && said.t > 0.4) said.t = Math.max(said.t, said.dur);      // nobody talks over a hit like that
    if (Hud.on.slam) Hud.on.slam(e);
    await wait(T ? T.end - T.slam : 0.3 + e.tier * 0.05);
  }
  let gate = null;

  /* one number with your pen through it, u 0..1 of the way */
  function crossed(g, str, size, w, u, seed, col) {
    Type.text(g, str, 0, 0, size, col, { align: 'center', dry: false }); if (u <= 0) return; const k = (w + size * 0.24) / 100, kk = clamp(size / 44, 0.5, 1.5);
    g.save(); g.translate(-w / 2 - size * 0.12, 0); g.scale(k, kk); g.beginPath(); g.rect(-20, -30, 20 + 128 * outCubic(u), 60); g.clip(); art.cutOut[seed].fill(g, CREAM); art.cut[seed].fill(g, BLUE); g.restore();
  }
  /* when it is over: the best of it by name, and what else was in it, in book type */
  function gist(T) {
    if (T.gist && T.gist.of === T.calls.length) return T.gist; const own = T.calls.filter((c) => !c.things && !c.aside && c.name), last = own[own.length - 1] || T.calls[T.calls.length - 1], rest = [...new Set(own.filter((c) => c !== last && !/^STRIKE/.test(c.name)).map((c) => c.name.toLowerCase()).reverse().concat(T.calls.filter((c) => c.aside).map((c) => c.low)))], used = [...new Set(T.calls.flatMap((c) => c.things || []))];
    return (T.gist = { of: T.calls.length, title: last.name, sub: last.sub, rest: rest.concat(used) });
  }
  /* -> true while there is something to look at */
  function drawTale(g, L, t, dt) {
    const T = tale; if (!T) return false; T.t += dt; const list = T.calls; let i = list.length - 1; while (i > 0 && list[i].at > ran) i--; if (T.held && i === list.length - 1) return drawHeld(g, L, t, T, i);
    const c = list[i], age = Math.max(0, ran - c.at), end = i === list.length - 1, still = calm(); if (T.told !== i) { T.told = i; if (Hud.on.call) Hud.on.call(c.name, i, end && !T.open); }
    const x0 = L.x0, x1 = L.x1, wide = x1 - x0, big = end && !T.open && !T.pen, grow = clamp(i / 6) + (T.tier > 2 ? 0.25 : 0);
    if (end && !T.pen) T.rest = (T.rest || 0) + dt * Math.min(2, rate()); if (T.over && (T.rest || 0) > (T.tier > 2 ? 2.2 : 1.5) && T.out === undefined) T.out = 0; if (T.out !== undefined && (T.out += dt * 4) >= 1) { tale = null; return false; }
    const str = fmt(c.n), size = fit(str, lerp(40, 56, clamp(grow)), wide * 0.52), w = meas(str) * size, prev = i > 0 ? list[i - 1] : null, cx = x1 - w / 2 - 2, cy = L.y0 + 31, over = big && age > 0.42 ? gist(T) : null, sumUp = over ? clamp((age - 0.42) / 0.14) : 0;
    g.save(); if (T.out) { g.beginPath(); g.rect(x0 - 4, L.y0, (wide + 24) * (1 - T.out), 64); g.clip(); }
    // what it was a moment ago: the pen goes through it, and it is shoved out of the way
    const cut = prev ? clamp(age / 0.07) : 1, shove = prev ? outCubic(clamp((age - 0.07) / 0.13)) : 1, trail = list.slice(0, i), room = wide - w - 14; let tx = x0 + room;
    if (T.tier > 2 && big && age > 0.1) { const u = outBack(clamp((age - 0.1) / 0.2)), b = art.burst[T.tier > 3 ? 1 : 0], kx = Math.max(0.5, (w + 46) / 300) * u; g.save(); g.beginPath(); g.rect(0, L.y0 + 2, L.W, 62); g.clip(); g.translate(cx, cy); g.rotate(-0.03); g.scale(kx, Math.min(1, kx * 1.3)); b.fill(g, P.hot === CLASS.hot ? RED : P.hot); g.restore(); }
    if (sumUp < 1) for (let j = trail.length - 1; j >= 0; j--) {
      const q = trail[j], s = fmt(q.n), z = 18, qw = meas(s) * z; if (tx - qw < x0 - 2) break; const fly = j === i - 1, ax = tx - qw / 2 - 2, ay = L.y0 + (/^STRIKE/.test(c.name) ? 53 : 48) + 30 * sumUp * sumUp, z0 = fit(s, 44, wide * 0.5), k = fly ? lerp(z0 / z, 1, shove) : 1, X = fly ? lerp(cx, ax, shove) : ax, Y = fly ? lerp(cy, ay, shove) : ay;
      if (fly && shove < 1) { g.save(); g.translate(X, Y); g.rotate(-0.12 * shove); g.scale(z * k / z0, z * k / z0); crossed(g, s, z0, meas(s) * z0, cut, q.seed, P.pale); g.restore(); } else { g.save(); g.translate(X, Y); g.rotate(-0.05); crossed(g, s, z, qw, 1, q.seed, P.pale); g.restore(); } tx -= qw + 12;
    }
    const a2 = prev ? age - 0.07 : age; if (a2 >= 0) {
      // the name, then the number
      const name = over ? over.title : c.name, again = over && over.title !== c.name, parts = called(g, L, name, room, again ? age - 0.42 : a2, over ? over.rest.length || over.sub : trail.length || c.sub, i || T.tier > 1 ? yellow() : P.pale);
      if (!over && c.sub && !trail.length && !parts) small(g, c.sub, x0 + 1, L.y0 + 47, 17, P.pale);
      if (over && !(parts && over.rest.length > 2)) { let s = ''; for (const q of (over.sub ? [over.sub] : []).concat(over.rest)) { const n = s ? s + ', ' + q : q; if (smallWidth(g, n, 17) > room + 6) break; s = n; } if (s) { g.save(); g.globalAlpha = 1; g.beginPath(); g.rect(x0 - 2, L.y0 + 34, (room + 14) * sumUp, 28); g.clip(); small(g, s, x0 + 1, L.y0 + (parts ? 53 : 47), 17, P.pale); g.restore(); } }
      const z = still ? 1 : lerp(1.6 + grow * 0.5, 1, outBack(clamp(a2 / 0.13))), j = still ? 0 : (a2 < 0.25 ? 1 - a2 / 0.25 : 0) * (2 + 5 * grow);
      g.save(); g.translate(cx + noise1(t * 60, 1) * j, cy + noise1(t * 60, 2) * j); g.rotate(-0.02); g.scale(z, z); Type.text(g, str, 2.5, 3, size, P.ink, { align: 'center', dry: false }); Type.text(g, str, 0, 0, size, big && T.tier === 2 ? yellow() : T.tier > 2 && big ? CREAM : P.pale, { align: 'center' }); g.restore();
      // that is all of it
      if (big && a2 > 0.16) { const u = clamp((a2 - 0.16) / 0.1), v = clamp((a2 - 0.24) / 0.1), kw = (w + 8) / 100; g.save(); g.translate(cx - w / 2 - 4, cy + size * 0.42); g.scale(kw, 0.8); g.beginPath(); g.rect(-4, -8, 112 * u, 13); if (v > 0) g.rect(-4, 3, 112 * v, 14); g.clip(); art.sum[0].fill(g, CREAM); art.sum[1].fill(g, CREAM); g.restore(); }
    }
    g.restore(); return true;
  }
  /* A row of blows, and the sum of it is still in the air. The last number is crossed out already and nobody has written the next one: it shakes, and so does everybody else */
  function drawHeld(g, L, t, T, i) {
    const c = T.calls[i], q = T.calls[i - 1], age = Math.max(0, ran - c.at), wide = L.x1 - L.x0; if (T.told !== i) { T.told = i; if (Hud.on.call) Hud.on.call(c.name, i, false); } if (!q) { called(g, L, c.name, wide, age, false); return true; } const s = fmt(q.n), size = fit(s, 48, wide * 0.48), w = meas(s) * size, room = wide - w - 24, j = calm() ? 0 : Math.min(2.6, 0.6 + age * 2.4);
    called(g, L, c.name, room, age, false); g.save(); g.translate(L.x1 - w / 2 - 2 + noise1(t * 50, 1) * j, L.y0 + 31 + noise1(t * 50, 2) * j); g.rotate(-0.03); crossed(g, s, size, w, clamp(age / 0.08), q.seed, P.pale); g.restore(); return true;
  }
  /* the name of a move, slapped down at the left. -> true: it needed two lines */
  function called(g, L, name, room, age, low, col = yellow()) {
    const k = calm() ? 1 : lerp(1.5, 1, outBack(clamp(age / 0.12))), one = fit(name, 32, room), parts = one < 21 && /[ -]/.test(name) ? halves(name) : null;
    g.save(); g.translate(L.x0, L.y0 + (parts ? 26 : low ? 21 : 32)); g.rotate(-0.02); g.scale(k, k); if (parts) { const z = Math.min(fit(parts[0], 22, room), fit(parts[1], 22, room)); Type.text(g, parts[0], 0, -9, z, col); Type.text(g, parts[1], 0, 9, z, col); } else Type.text(g, name, 0, 0, one, col); g.restore(); return !!parts;
  }
  /* a name on two lines, cut where they come out most alike */
  function halves(s) { let best = null, d = 1e9; for (let i = 1; i < s.length - 1; i++) if (s[i] === ' ' || s[i] === '-') { const a = s.slice(0, s[i] === '-' ? i + 1 : i), b = s.slice(i + 1), q = Math.abs(meas(a) - meas(b)); if (q < d) { d = q; best = [a, b]; } } return best; }

  // ---------------------------------------------------------------- row 1: something is loaded
  /* the button under the thumb, whichever hand that is, and the slip beside it */
  function buttons(L) { const w = L.W < 372 ? 108 : 122, h = 50, s = L.W < 372 ? 76 : 86, x = L.flip ? L.x0 : L.x1 - w, y = L.y0 + 6; return { strike: { x, y, w, h }, hold: { x: L.flip ? x + w + 3 : x - s - 3, y, w: s, h } }; }
  const asked = () => S.ask && !(Hud.lesson && Hud.lesson.one), aiming = () => !!S.notice && Object.keys(S.armed).some((id) => S.armed[id]);      // while you are looking for a square for something the strip says what to do with it
  const loaded = () => !!(S.load && !S.load.gone && !aiming() && !(BT.UI && BT.UI.tutor && BT.UI.tutor.active && !BT.UI.tutor.strikes));
  /* 0 1 0, a moment later for the second one */
  const hopped = (late) => { const u = (hopT - late) / 0.3; return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
  function drawStrike(g, z, L, t) {
    const q = S.load, heat = BT.Loaded ? BT.Loaded.heat : 0.5, down = hold && hold.what.kind === 'strike', still = calm(), u = clamp(loadT / 0.16), beat = BT.Loaded && !still ? BT.Loaded.stir : 0, j = heat * heat * 3 * beat, nod = nudgeT < 0.5 ? Math.sin(nudgeT * 26) * 5 * (1 - nudgeT / 0.5) : 0, k = (u < 1 ? outBack(u) : 1) * (down ? 0.93 : 1) * (1 + 0.05 * heat * beat), ends = q.ends === 'it' || q.ends === 'round', down1 = !(z.w < 118);
    g.save(); const hop = hopped(0.09); g.translate(z.x + z.w / 2 + noise1(t * 24, 1) * j + nod, z.y + z.h / 2 + noise1(t * 24, 2) * j - (still ? 0 : 17 * hop)); g.rotate(-0.025); g.scale(k * (1 + 0.07 * hop), k * (1 + 0.07 * hop));
    if (ends) { g.save(); const b = 0.08 * beat; g.scale(z.w / 62 * (0.92 + b), 0.86 + b); art.rays.fill(g, yellow()); g.restore(); }
    g.save(); g.translate(-z.w / 2, 0); g.scale(z.w / 188, z.h / 56); (ends ? art.fullOut : art.pushed).fill(g, ends ? '#ffc914' : CREAM); (ends ? art.full : art.push).fill(g, down ? BLUE_D : BLUE); g.restore();
    /* and under the word what it comes to, all of it: the same number as on the line. What it ends counts more than how much it is */
    const cx = -z.w * 0.04, room = z.w * 0.78, num = fmt(q.total), how = q.ends ? ((W().calls || {}).ends || {})[q.ends] || '' : '', wn = meas(num) * 17, wh = how ? smallWidth(g, how, 17) : 0, both = how && wn + wh + 6 <= room;
    Type.text(g, 'STRIKE', cx, -9, down1 ? 25 : 22, CREAM, { align: 'center' }); if (how && !both) small(g, how, cx, 14, fitSmall(g, how, 17, room + 4), q.ends === 'you' ? '#ff9c8f' : '#ffc914', 'center'); else { const x = cx - (both ? (wh + 6) / 2 : 0); Type.text(g, num, x, 13.5, 17, how ? '#ffc914' : CREAM, { align: 'center' }); if (both) small(g, how, x + wn / 2 + 6, 14, 17, '#ffc914'); }
    g.restore();
  }
  /* A slip of paper that says you may wait. What it may cost is on it: one of them, as he stands on the page, and how likely it is that the real one takes something of yours. Nothing at all when it cannot */
  const odds = () => { const q = BT.Eraser ? BT.Eraser.risk : S.eraser; return q && q.n > 0 ? q : null; };
  function drawHold(g, z, L, t) {
    const down = hold && hold.what.kind === 'hold', still = calm(), v = still ? 1 : clamp(askT / 0.2), e = odds(), k = z.w / 86 * (down ? 0.94 : 1), out = risk.mortal || loose.mortal, bin = !!Hud.warn, low = out || bin || e;
    const hop = hopped(0); g.save(); g.translate(z.x + z.w / 2, z.y + z.h / 2 + (1 - outBack(v)) * 60 - (still ? 0 : 17 * hop)); g.rotate(0.045 + (1 - v) * 0.3 - (still ? 0 : 0.08 * hop)); g.scale(k * (1 + 0.07 * hop), k * (1 + 0.07 * hop)); art.slip.draw(g, PAPER, INK); Type.text(g, 'HOLD', 0, low ? -8 : 1, 25, INK, { align: 'center' });
    if (out || bin) small(g, out ? 'expelled' : 'in the bin', 0, 14.5, 17, RED, 'center'); else if (e) { const str = `${e.n} in ${e.of}`, wide = smallWidth(g, str, 21, 'Hand'), x = -(wide + 23) / 2; small(g, str, x + 23, 14, 21, e.n * 2 >= e.of ? RED : INK, 'left', 'Hand'); if (BT.Eraser) { g.translate(x + 8, 25); g.scale(0.245, 0.245); BT.Eraser.paint(g, 1, 'hungry', { gape: 0.9, look: { x: 0.7, y: -0.3 }, legs: 1, big: 1.16 }); } }
    g.restore();
  }
  /* What it is made of: ink, press, and everything else that multiplies, in the order in which it counts. How many lines it is comes in the colour of the word that says so, a thing of yours brings
     its own picture, their own trick has their colour. Multiplied it is the number on the line, always; if the ink comes up again and strikes by itself it is the first part of that number, and
     then it says how it goes on */
  function factors(q) {
    const F = R().sumOf(q.tally), out = [{ s: fmt(F.ink), c: P.pale }, { s: trim(F.press), c: P.accent }];
    F.of.forEach((f) => out.push({ s: trim(f.x), c: f.foe ? (P.hot === CLASS.hot ? BITE : P.hot) : yellow(), own: f.lines ? f.by : f.id ? [f.id] : [], sticker: f.sticker }));
    out.forEach((f) => { f.w = meas(f.s); f.pics = f.own ? f.own.length + (f.sticker ? 1 : 0) : 0; }); return out;
  }
  const PIC = 1.02, span = (T, i0 = 0, gap = 0.74) => T.reduce((w, f, i) => w + f.w + (i + i0 ? gap : 0) + f.pics * PIC, 0);      // how wide it is at size 1
  /* one row of it. lead: it goes on from the row above, so it begins with a times sign. gap: how much room a times sign gets */
  function factorRow(g, T, x, y, size, pop, lead, gap) {
    T.forEach((f, i) => {
      if (i || lead) { g.save(); g.translate(x + size * gap / 2, y + size * 0.06); g.scale(size / 40 * 0.62, size / 40 * 0.62); art.times.fill(g, P.accent); g.restore(); x += size * gap; }
      Type.text(g, f.s, x, y, size, f.c, { pop }); x += f.w * size; const z = Math.max(17, size * 0.98);
      (f.own || []).concat(f.sticker ? [0] : []).forEach((id) => { const px = x + size * PIC * 0.52; if (id) icon(g, id, px, y - 1, z); else if (BT.Stickers) BT.Stickers.draw(g, f.sticker, px, y - 1, z * 1.15); x += size * PIC; });
    });
    return x;
  }
  /* The blow itself stands on the line, where it belongs. pencil: only a finger wondering */
  function drawRecipe(g, L, x0, x1, q, pencil, t) {
    const room = x1 - x0, off = goes(q), T = factors(q), shape = shapeOf(off), word = off.length > 1 ? count(off.length, 'lines') : shape === move('straight') ? '' : shape, on = onward(g, q.links || q.chainMin || 1, room + 3), pop = pencil ? null : popper(loadT, 0.35);
    let rows = [T], gap = 0.74, size = Math.floor(room / span(T)), top = word;
    if (size < 21) { gap = 0.58; size = Math.floor(room / span(T, 0, gap)); }
    if (size < 16 && T.length > 2) { rows = [T.slice(0, 2), T.slice(2)]; gap = 0.7; size = Math.floor(room / Math.max(span(rows[0], 0, gap), span(rows[1], 1, gap))); top = ''; }      // too much of it for a small phone: what multiplies goes below
    const two = rows.length > 1, slim = top && on; size = Math.min(two ? (on ? 19 : 22) : slim ? 23 : top ? 25 : on ? 34 : 40, size); const y = two ? (on ? 11 : 17) : slim ? 32 : top ? 44 : on ? 22 : 38;
    if (top) { const z = fit(top, slim ? 20 : 30, Math.min(room, 190)); g.save(); g.translate(x0, L.y0 + (slim ? 11 : 19)); g.rotate(-0.02); const k = pencil || calm() ? 1 : lerp(1.4, 1, outBack(clamp(loadT / 0.16))); g.scale(k, k); Type.text(g, top, 0, 0, z, yellow()); g.restore(); }
    else if (size > 24 && !on) { const px = x0 + (T[0].w + gap) * size; small(g, 'ink', x0 + 1, L.y0 + 12, 17, P.pale, 'left', 'FellSC'); small(g, 'press', Math.min(x1 - 37, Math.max(px, x0 + 34)), L.y0 + 12, 17, P.pale, 'left', 'FellSC'); }
    rows.forEach((r, i) => factorRow(g, r, x0, L.y0 + y + i * (on ? 20 : 25), size, pop, i > 0, gap));
    if (on) small(g, on, x0 + 1, L.y0 + 52, fitSmall(g, on, 17, room + 3), P.pale);
  }
  function drawLoad(g, L, t, dt) {
    const q = S.load, z = buttons(L), ask = asked(); if (q.gone) { drawRecipe(g, L, L.x0, L.x0 + (L.x1 - L.x0) * 0.6, q, true, t); return; } /* the pen has been through, and nobody has told it yet */ let x0 = L.x0, x1 = L.x1; loadT += dt; askT += dt; nudgeT += dt; hopT += dt; const room0 = (x1 - x0) * 0.6;
    if (S.away) { drawRecipe(g, L, x0, x0 + room0, q, true, t); return; }      // theirs now. It lies there and waits
    if (q.can) { drawStrike(g, z.strike, L, t); if (L.flip) x0 = z.strike.x + z.strike.w + 8; else x1 = z.strike.x - 8; if (ask) { drawHold(g, z.hold, L, t); if (L.flip) x0 = z.hold.x + z.hold.w + 8; else x1 = z.hold.x - 8; } }
    const les = Hud.lesson, room = x1 - x0;
    if (risk.mortal && !ask && !cast) { const b = thump(), z = fit('EXPELLED', 34, room - 8); small(g, risk.sure ? 'next turn:' : 'next turn, probably:', x0, L.y0 + 14, 17, P.pale); g.save(); g.translate(x0, L.y0 + 40); g.scale(1 + b * 0.05, 1 + b * 0.05); Type.text(g, 'EXPELLED', 0, 0, z, BITE); g.restore(); return; }
    if (les && !cast) { const rows = wrap(g, curly(les.text), room + 4, 17).slice(0, 3), h = rows.length > 2 ? 16.5 : 19; rows.forEach((s, i) => small(g, s, x0, L.y0 + 33 + (i - (rows.length - 1) / 2) * h, 17, P.pale)); return; }
    if (cast && cast.lines.length) drawRecipe(g, L, x0, x1, cast, true, t); else drawRecipe(g, L, x0, x1, q, false, t);
  }

  // ---------------------------------------------------------------- row 1: a few words
  function drawNote(g, L, n, t, o = {}) {
    const x0 = L.x0, max = L.x1 - L.x0 - (o.right ? o.right + 12 : 0), text = curly(n.text || ''), lines = n.for === text + max ? n.lines : (n.lines = smallWidth(g, text, 17) <= max ? [text] : wrap(g, text, max, 17)); n.for = text + max;
    const two = lines.length > 1, z = fit(n.title, two ? 23 : 28, max), k = noteT < 0.3 && !calm() ? lerp(1.4, 1, outBack(noteT / 0.25)) : 1, y = L.y0 + (two ? 15 : text ? 22 : 33);
    g.save(); g.translate(x0, y); g.scale(k, k); Type.text(g, n.title, 0, 0, z, n.hot ? (S.boss ? P.hot : BITE) : yellow()); g.restore(); lines.slice(0, 2).forEach((s, i) => small(g, s, x0, L.y0 + (two ? 34 + i * 17 : 45), 17, P.pale))
  }
  /* That is everything you have. Nothing else in here matters now */
  function drawAlarm(g, L) {
    const b = thump(), title = risk.sure ? (risk.held ? 'THIS ENDS YOU' : 'NEXT TURN: EXPELLED') : risk.held ? 'THIS MAY END YOU' : 'EXPELLED, PROBABLY', max = L.x1 - L.x0 - 14, size = fit(title, 32, max), u = clamp(risk.t / 0.14), z = calm() ? 1 : lerp(1.25, 1, outBack(u)) + b * 0.03, text = `They bite off ${risk.cost}. You have ${S.hearts}.`;
    g.save(); g.translate((L.x0 + L.x1) / 2, L.y0 + 34); g.rotate(-0.014); g.scale(z, z); g.save(); g.translate(-max / 2 - 14, 0); g.scale((max + 46) / 390, 1.08); art.swipe.fill(g, RED); g.restore();
    Type.text(g, title, -max / 2, -9, size, CREAM, { pop: () => 1 + b * 0.05 }); small(g, text, 1 - max / 2, 14, 17, CREAM); g.restore();
  }
  /* The sum you scribble before you put it down, whole as well: the same number as on the tag over your finger, and the one that will stand on the line */
  function scribble(g, L, q) {
    const c = W().calls || {}, T = factors(q), chain = q.chainMin > 1, col = q.ends === 'you' ? BITE : q.ends ? yellow() : P.pale, max = L.x1 - L.x0, end = chain ? '' : ' = ' + fmt(q.damage), hand = (s, z) => smallWidth(g, s, z, 'Hand'), wide = (z) => T.reduce((w, f, i) => w + hand((i ? ' \u00d7 ' : '') + f.s, z) + f.pics * z * 0.8, 0) + hand(end, z);
    let z = 34; const w = wide(34); let on = chain ? onward(g, q.chainMin, Math.max(110, max - w * 0.8 - 12)) : ''; const rest = max - (on ? smallWidth(g, on, 17) + 12 : 0); if (w > rest) z = Math.max(16, Math.floor(34 * rest / w));
    small(g, q.ends ? put((c.ending || {})[q.ends] || '', { n: fmt(q.total) }) : put(c.loads || '', { n: chain ? fmt(q.total) : '' }).trim(), L.x0, L.y0 + 13, 17, col);
    g.save(); g.translate(L.x0, L.y0 + 41); g.rotate(-0.012); let x = 0;
    T.forEach((f, i) => { const s = (i ? ' \u00d7 ' : '') + f.s; small(g, s, x, 0, z, col, 'left', 'Hand'); x += hand(s, z); (f.own || []).concat(f.sticker ? [0] : []).forEach((id) => { const px = x + z * 0.42; if (id) icon(g, id, px, -1, Math.max(17, z * 0.78)); else if (BT.Stickers) BT.Stickers.draw(g, f.sticker, px, -1, z * 0.9); x += z * 0.8; }); });
    if (end) small(g, end, x, 0, z, col, 'left', 'Hand'); else if (on) small(g, on, x + 12, 1, 17, P.pale); g.restore();
  }
  const SAVED = { title: 'You live.', text: '' };
  function drawIdle(g, L, t) {
    if (risk.mortal) return drawAlarm(g, L);
    if (cast && cast.lines.length) return scribble(g, L, cast);
    let right = 0; if (S.places > 0 && (S.pressed || S.places > 1)) {      // the turn is not over
      const n = S.places, s = S.pressed ? `${n} more X${n > 1 ? '\u2019s' : ''}` : `${n} X\u2019s`, z = fit(s, 32, (L.x1 - L.x0) * 0.46), k = 1 + (calm() || !S.pressed ? 0 : 0.05 * Math.pow(Math.max(0, Math.sin(t * 4)), 3)); right = meas(s) * z;
      g.save(); g.translate(L.x1, L.y0 + (S.notice ? 24 : 33)); g.scale(k, k); Type.text(g, s, 0, 0, z, yellow(), { align: 'right' }); g.restore();
    }
    if (risk.saved) { SAVED.text = risk.cost ? `They take ${risk.cost}. You keep ${S.hearts - risk.cost}.` : 'They get nothing.'; drawNote(g, L, SAVED, t, { right }); } else if (S.notice && !lesson()) drawNote(g, L, S.notice, t, { right });
  }
  /* slips of paper keep off the decision: game.css, .toasts.low */
  let open = false;
  function told() { const now0 = loaded() && S.ask; if (open === now0) return; open = now0; const el = typeof document !== 'undefined' && document.documentElement; if (el && el.dataset) el.dataset.strip = open ? 'ask' : ''; }
  function drawRow(g, L, t, dt) {
    noteT += dt; watchPen(dt); told(); if (tale && (!S.ask || tale.pen) && drawTale(g, L, t, dt)) return;
    if (loaded() || (S.load && S.load.gone && !Hud.busy)) { drawLoad(g, L, t, dt); return; } loadT = 0; drawIdle(g, L, t);
  }

  // ---------------------------------------------------------------- who did that?
  /* Your things work on the page while everybody looks at the page and nobody at their slot, and half of what they do looks exactly like what your pen does. So whoever does something there leaves a
     slip next to it, with picture and name, for a second. Its second only runs while the page can be seen: a big blow covers it. What you have just used yourself needs no slip.
     slips: {id, r, c, name, text, t, w}. told: when the last one was written for that thing on that square, on the clock that runs while we are drawn */
  let slips = [], told1 = new Map(), using = null; const SLIP = 1.25;
  function nameOf(id) { const Q = R(), m = /^(pocket|kit)_(\w+)$/.exec(id || ''), k = m ? m[2] : id, q = (m && m[1] === 'kit' ? Q.KITS : m ? Q.CONTRABAND : Q.TRINKETS) || {}; return (q[k] || {}).name || ''; }
  function slip(id, at, text) {
    const name = nameOf(id), k = id + '.' + at.r + '.' + at.c; if (!name || id === using || !board() || told1.get(k) > ran - 5) return; told1.set(k, ran); if (told1.size > 60) told1 = new Map([[k, ran]]);
    const old = slips.find((q) => q.id === id); if (old) { if (old.t < SLIP * 0.6) { if (!old.text && text) old.text = text; return; } slips = slips.filter((q) => q !== old); }      // three X's in one go are one slip
    slips.push({ id, r: at.r, c: at.c, name: cap(name), text: text || '', t: 0 }); if (slips.length > 3) slips.shift();
  }
  let last1 = null;                                     // where something happened last: a chore that is done is done there
  function worked(e) {
    const c = e.t === 'mark' || e.t === 'rub' ? e : e.cells && e.cells[0] ? e.cells[0] : e.moves && e.moves[0] ? e.moves[0].to : null; if (c && e.t !== 'eraser' && e.t !== 'loaded') last1 = { r: c.r, c: c.c }; if (e.t === 'score' && e.lines.length) { const L = e.lines[0].cells; last1 = L[L.length >> 1]; }
    if (e.t === 'turn' || e.t === 'hold' || e.t === 'strike') using = null; else if (e.t === 'trinket' && e.used) using = e.id;
    if (e.src && c && c.r !== undefined) slip(e.src, c); else if (e.t === 'trinket' && e.id && (e.r !== undefined || e.what) && (e.r !== undefined || last1)) slip(e.id, e.r !== undefined ? e : last1, e.what ? e.what + ': done' : '');
    /* hearts and candy have no square. Whoever brings them hops where it sits and says how much, unless it has just said something itself */
    if (e.src && e.delta && (e.t === 'candy' || e.t === 'heart') && slotOf(e.src) >= 0 && thing(e.src).pop > 0.6) pop(e.src, (e.delta > 0 ? '+' : '\u2212') + Math.abs(e.delta));
  }
  function drawSlips(g, L, dt) {
    if (!slips.length) return; const B = board(); if (!B) { slips = []; return; } if (BT.Epic && (BT.Epic.covers || BT.Epic.busy)) return; const rows = [];
    slips = slips.filter((q) => (q.t += dt * Math.min(1.5, rate())) < SLIP);
    slips.forEach((q) => {
      const at = B.cell(q.r, q.c), p = BT.Stage.pageToScreen(at.x, at.y), z = at.size * BT.Stage.view.p, size = 17, iw = 30, tw = q.text ? smallWidth(g, q.text, 16) : 0, w = iw + Math.max(meas(q.name) * size, tw) + 14, h = q.text ? 44 : 30;
      let x = clamp(p.x, w / 2 + 8, L.W - w / 2 - 8), y = Math.max(L.top + 74, p.y - Math.max(z * 0.5, 34) - h / 2 - 5); for (const o of rows) if (Math.abs(o.x - x) < (o.w + w) / 2 && Math.abs(o.y - y) < (o.h + h) / 2 + 2) y = o.y - (o.h + h) / 2 - 3; rows.push({ x, y, w, h });
      const u = clamp(q.t / 0.13), v = clamp((q.t - SLIP + 0.1) / 0.1), k = calm() ? 1 : lerp(0.5, 1, outBack(u)), tip = clamp(p.x - x, -w / 2 + 14, w / 2 - 14);
      g.save(); g.translate(x, y); g.rotate(-0.03); g.scale(k, k * (1 - v)); g.fillStyle = CREAM; g.beginPath(); g.moveTo(-w / 2 - 3, -h / 2 - 1); g.lineTo(w / 2 + 2, -h / 2 - 3); g.lineTo(w / 2 + 4, h / 2 + 2); g.lineTo(tip + 9, h / 2 + 3); g.lineTo(tip, h / 2 + 13); g.lineTo(tip - 9, h / 2 + 3); g.lineTo(-w / 2 - 2, h / 2 + 3); g.closePath(); g.fill();
      g.fillStyle = INK; g.beginPath(); g.moveTo(-w / 2, -h / 2 + 1.5); g.lineTo(w / 2 - 0.5, -h / 2); g.lineTo(w / 2 + 1, h / 2 - 0.5); g.lineTo(tip + 6, h / 2); g.lineTo(tip, h / 2 + 7); g.lineTo(tip - 6, h / 2); g.lineTo(-w / 2 + 1, h / 2); g.closePath(); g.fill();
      if (BT.Acts && BT.Acts.has && BT.Acts.has(q.id) && !calm()) BT.Acts.draw(g, q.id, -w / 2 + iw / 2 + 3, 0, 30, clamp(q.t / Math.max(0.3, BT.Acts.secs(q.id))), { palette: S.boss ? P : 'color', big: 0.6, t: q.t }); else icon(g, q.id, -w / 2 + iw / 2 + 3, 0, 30, { palette: S.boss ? P : 'color' });
      Type.text(g, q.name, -w / 2 + iw + 6, q.text ? -8 : 1, size, yellow(), { dry: false }); if (q.text) small(g, q.text, -w / 2 + iw + 6, 11.5, 16, CREAM); g.restore();
    });
  }

  // ---------------------------------------------------------------- telling it things
  function set(o) {
    if (!art) build();
    const fresh = o.name !== undefined && (o.name !== S.name || (o.boss !== undefined && o.boss !== S.boss));
    for (const k in S) if (o[k] !== undefined && k !== 'slots') S[k] = o[k];
    if (o.notice) { noteT = o.notice.t === undefined ? 9 : o.notice.t; if (o.notice.t === 0) tale = null; }      // something you need to read now beats what you just did
    const day = BT.Game && BT.Game.run; if (o.slots) setSlots(o.slots, o.lent); else if (o.trinkets) setSlots(day && R().spots && day.trinkets === o.trinkets ? R().spots(day) : o.trinkets);
    if (o.armed && !o.notice && !aiming()) S.notice = null;                      // it has been used, or put back
    if (o.palette) P = o.palette;
    else if (o.boss !== undefined || o.subject !== undefined) P = S.boss ? ((BT.Scenes && BT.Scenes[S.subject] || {}).palette || WORLD) : CLASS;
    if (fresh && S.boss) roundT = 0;
    if (o.hp !== undefined && (fresh || o.snap)) { fill = null; hpShown = share(S.hp); scraps = []; due = snapT = null; }
    if (o.hp !== undefined && !due && !fill) hpRead = Math.max(0, S.hp - floorHp());
    if (o.hearts !== undefined && (fresh || o.snap)) life.bits = [];
    if (fresh) { tale = null; cast = null; howT = 0; }
  }

  /* everything from the run, no animation. soft: the same truth, but whatever is still falling or counting may finish */
  function sync(run, soft) {
    const D = run.duel, Rules = R(), o = { hearts: run.hearts, heartsMax: run.heartsMax, snap: !soft, slots: Rules.spots ? Rules.spots(run) : run.trinkets, lent: D && !D.finished ? D.ghosts.filter((id) => !run.trinkets.includes(id)) : [], pockets: Array.from({ length: Math.max(run.pocketMax || 2, run.pockets.length) }, (_, i) => run.pockets[i] || null) };
    if (D) {
      const F = D.foe, was = S.how && S.how.text, mad = !!(F.enraged || F.phase > 1);
      Object.assign(o, {
        name: F.name, boss: F.boss, subject: F.subject, hp: F.hp, hpMax: F.hpMax, bell: D.bell, late: D.late, places: D.placesLeft, pressed: ((D.mem && D.mem.pressed) || []).length, phase: F.phase, mad,
        charges: Object.assign({}, D.charges), disabled: D.disabled.slice(), armed: Object.assign({}, D.armed), phases: F.boss ? Rules.TUNING.phases[F.subject === 'principal' ? 'principal' : 'boss'] : [], how: howOf(F.subject, D.plan && D.plan.special, mad), notice: null,
      });
      const q = Rules.loaded && !D.over ? Rules.loaded(run) : null, was1 = S.load; S.load = q && q.n ? q : null; S.ask = !!(S.load && Rules.turnOf(run) === 'choose'); S.away = false; S.eraser = eraserOf(D.eraser); if (S.load && !(was1 && was1.total === S.load.total && was1.sum === S.load.sum && !was1.gone)) loadT = soft ? 0 : 9; if (o.how.text !== was) howT = 0;
    } else { S.load = null; S.ask = false; S.eraser = null; }
    const was2 = theirs === run; theirs = run; set(o); moods = mood(run); S.slots.forEach((e) => { if (e.ids) grown(e.ids, !soft && !was2); }); if (soft && !due && !fill) hpShown = share(S.hp);
  }
  const eraserOf = (e) => (e && e.cells && e.cells.length ? { n: e.n === undefined ? e.cells.filter((c) => c.on).length : e.n, of: e.cells.length } : null);

  /* one event from the rules. Resolves when the next may start; anything longer keeps moving on its own */
  async function play(e) {
    worked(e);
    switch (e.t) {
      case 'score': return tally(e);
      case 'turn': S.away = false; S.bell = e.bell; S.places = e.places; S.pressed = 0; loose = { cost: 0, mortal: false, sure: true, t: 9 }; endTale(); return;
      case 'mark': if (e.who === 'X' && e.src === 'tap') { if (tale && !tale.pen) tale = null; S.places = Math.max(0, S.places - 1); S.pressed++; S.armed = {}; } return;
      case 'sticker': if (e.what === 'more') S.places++; return;
      case 'hit': ouch(e.hearts || 0, e.left); return wait(0.12);
      case 'heart': ouch(-e.delta, e.left); return wait(0.1);
      case 'bell':
        S.bell = e.left; bellHop = 0; shared(e.left <= 0 ? 'bell_ring' : 'bell_tick'); return wait(e.left <= 1 ? 0.35 : 0.18);
      case 'heal': S.hp = e.hp; S.hpMax = e.hpMax; fill = null; hpShown = share(e.hp); hpRead = e.hp - floorHp(); barHurt = 0.1; return wait(0.25);
      /* he gets up, and there is a new bar. Somebody in Detention only gets worse: his is what it was */
      case 'phase': barHurt = 0; if (due) land(); S.phase = e.n || S.phase + 1; if (S.boss) { fill = { t: 0, fist: true }; hpShown = 0; hpRead = 0; scraps = scraps.filter((q) => !q.hang); roundT = 0; } S.mad = true; S.how = howOf(S.subject, S.how && S.how.n ? special : null, true); howT = 0; return;
      case 'trinket':
        if (e.armed !== undefined) { if (e.armed) S.armed[e.id] = true; else delete S.armed[e.id]; S.charges[e.id] = (S.charges[e.id] || 0) + (e.armed ? -1 : 1); } else if (e.used && S.charges[e.id]) S.charges[e.id]--;
        pop(e.id, e.text); return wait(e.text ? 0.1 : 0.03);
      case 'pocket': if (e.used || e.gone) { const i = S.pockets.indexOf(e.id); if (i >= 0) S.pockets[i] = null; } else if (e.got) { const i = S.pockets.indexOf(null); if (i >= 0) S.pockets[i] = e.id; } return wait(0.1);
      case 'confiscate': S.disabled = S.disabled.concat(e.id); pop(e.id, 'taken'); return wait(0.5);
      case 'returned': S.disabled = S.disabled.filter((id) => id !== e.id); pop(e.id, 'back'); return wait(0.3);
      case 'say': say(e.line); return;
      case 'loaded': if (!e.n) S.load = null; else if (e.total !== undefined) { if (!S.load || S.load.gone || e.total !== S.load.total || e.sum !== S.load.sum) loadT = 0; S.load = e; } return;      // the rules said what it is worth when they said what it is: the page writes the same
      case 'eraser': S.eraser = eraserOf(e); return;
      case 'choose': S.ask = true; S.away = false; askT = 0; return;
      case 'hold': S.ask = false; S.away = true; return;
      case 'strike': S.ask = false; S.eraser = null; if (tale && !tale.pen) tale = null; if (S.load) S.load = Object.assign({}, S.load, { can: false, gone: true }); return;
      case 'special': special = e.stage === 'telegraph' ? { id: e.id, in: e.in || 2, ghost: e.ghost } : null; S.how = howOf(S.subject, special, S.mad); howT = 0; return;
      case 'intent': { S.away = false; special = e.special || null; const h = howOf(S.subject, special, S.mad); if (!S.how || h.text !== S.how.text || h.n !== S.how.n) { S.how = h; howT = 0; } return; }
    }
  }
  let special = null;

  // ---------------------------------------------------------------- what they say
  /* strips cut from a sheet of paper, slapped under the head. o.mouth: screen point the tail aims at */
  /* o.low: a line about them, not from them, while there is something to look at. It lies on the black below the page, next to your heart, where nothing else is written as long as it is there */
  /* o.who 'ghost': somebody else is talking, out of the wall. His own color, beside his face (o.mouth), with a tail that goes there, and it drips. o.palette: his */
  const curly = (str) => str.replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/(^|[\s(\u201c])'/g, '$1\u2018').replace(/'/g, '\u2019');
  function say(line, o) {
    if (said && said.ok) said.ok();
    if (!line) { said = null; return Promise.resolve(); }
    const s = said = { line: curly(String(line)), t: 0, mouth: o && o.mouth, low: !!(o && o.low), W: 0, ghost: !!(o && o.who === 'ghost'), pal: (o && o.palette) || WORLD };
    s.dur = clamp(1.3 + s.line.length * 0.045, 2.2, 5.4);
    if (Hud.on.say) Hud.on.say(s.line, o);
    return new Promise((ok) => { s.ok = ok; });
  }
  function drawSaid(g, L, t, dt) {
    const s = said;
    if (!s) return;
    s.t += dt * Math.min(1.6, Math.max(1, Hud.speed));
    if (s.t > s.dur + 0.25) { said = null; s.ok(); return; }
    if (s.W !== L.W) {
      s.W = L.W; const m = s.ghost && s.mouth, right = !!m && m.x < L.W / 2, room = m ? clamp(right ? m.x + 58 : L.W - m.x + 58, L.W * 0.3, L.W * 0.44) - PAD : 0, max = s.low ? L.x1 - L.x0 - 20 : L.W - PAD * 2 - 18 - room, seed = BT.util.hash(s.line) % 9999, q = rnd(seed);
      const lines = wrap(g, s.line, max); g.font = '17px Fell';
      const y0 = s.low ? L.y0 - L.top + Math.max(20, 35 - (lines.length - 1) * 11.8) : 67;
      s.strips = lines.map((str, i) => {
        const w = g.measureText(str).width + 22, j = (a) => q.range(-a, a), h = 12.8;
        return { str, w, x: (s.low ? L.x0 : right ? PAD + room : PAD - 4) + (i ? q.range(0, Math.max(0, Math.min(16, max + 26 - w))) : 0), y: y0 + i * 23.6, a: j(0.012),
          f: form(`${j(2)},${-h + j(2)}! ${w * 0.5},${-h + j(1.4)} ${w + j(3)},${-h + j(2)}! ${w + j(2) + 2},${h + j(1.5)}! ${w * 0.45},${h + j(1.4)} ${j(3)},${h + j(2)}!`, { w: [1.2, 4.6], shade: 0.9, rough: 0.5, seed: 43000 + seed + i }) };
      });
      if (s.ghost) {                                   // the tail leaves the side that is nearest to him, and the last strip runs
        const a = s.strips[0], b = s.strips[s.strips.length - 1], X = right ? 6 : a.w - 6, mx = m ? clamp(m.x - a.x, -46, a.w + 46) : 0, my = m ? clamp(m.y - L.top - a.y, -10, 34) : 0;
        s.tail = m ? form(`${X},-9! ${mx},${my}! ${X},10!`, { w: [1, 4.2], shade: 0.9, seed: 43900 + seed }) : null; s.drips = [0, 1, 2].map((i) => ({ x: b.w * (0.16 + 0.3 * i + q.range(-0.06, 0.06)), l: q.range(9, 24), r: q.range(2.6, 4.4) }));
      } else {
        const last = s.strips[s.strips.length - 1], tx = clamp((s.mouth ? s.mouth.x : L.W * 0.5) - last.x, 30, last.w - 26);
        s.tail = form(`${tx - 12},7! ${tx + 9},8! ${tx + 6 + (tx > last.w / 2 ? -12 : 12)},28!`, { w: [1, 4.2], shade: 0.9, seed: 43900 + seed }); s.tx = tx;
      }
    }
    const paper = s.ghost ? s.pal.accent : PAPER, edge = s.ghost ? s.pal.ink : P.ink;
    const leave = clamp((s.t - s.dur) / 0.2), n = s.strips.length, B = board();
    s.duck = lerp(s.duck || 0, !s.low && B && B.state.preview && B.state.tagTop < L.top + s.strips[n - 1].y + 16 ? 1 : 0, 1 - Math.exp(-dt * 26));      // a thumb on the top row wants to read its own numbers there
    for (let pass = 0; pass < 2; pass++) s.strips.forEach((p, i) => {          // shadows and tail first, then paper over them
      const u = calm() ? 1 : clamp((s.t - i * 0.07) / 0.16); if (u <= 0) return;
      const e = outBack(u);
      g.save(); g.translate(p.x + (1 - e) * -90, L.top + p.y + leave * leave * (s.low ? 90 : -110) - s.duck * 170); g.rotate(p.a + (1 - e) * -0.2 - leave * 0.1 * (i % 2 ? 1 : -1)); g.scale(1, lerp(1.6, 1, u));
      if (!pass) { if (s.ghost && i === n - 1) drip(g, s, edge, 2.6); p.f.black(g, edge); if (s.ghost ? !i && s.tail : i === n - 1 && !s.low) s.tail.draw(g, paper, edge); } else {
        p.f.inn.fill(g, paper); if (s.ghost) { if (i === n - 1) drip(g, s, paper, 0); if (!i && s.tail) s.tail.inn.fill(g, paper); }
        if (i === n - 1 && !s.low && !s.ghost) { g.fillStyle = PAPER; g.beginPath(); g.moveTo(s.tx - 11, 6); g.lineTo(s.tx + 8, 6); g.lineTo(s.tx + 7, 14); g.lineTo(s.tx - 9, 13.6); g.fill(); }
        small(g, p.str, 11, 1, 17, s.ghost ? s.pal.ink : INK);
      }
      g.restore();
    });
  }
  /* wet words: three runs from the last strip, and they get longer while you read */
  function drip(g, s, color, more) { const u = calm() ? 1 : outCubic(clamp((s.t - 0.2) / 1.6)); g.fillStyle = color; s.drips.forEach((d) => { const l = 10 + d.l * u, r = d.r + more; g.beginPath(); g.moveTo(d.x - r * 0.9, 6); g.lineTo(d.x - r * 0.5, l); g.arc(d.x, l + d.r * 0.4, r, Math.PI * 0.95, Math.PI * 0.05, true); g.lineTo(d.x + r * 0.9, 6); g.fill(); }); }

  // ---------------------------------------------------------------- one frame
  function draw(g, t, dt) {
    if (!art) build();
    dt = clamp(dt, 0, 0.05); now += dt; runClock(dt);
    BT.Stage.screen(g); g.globalAlpha = 1;
    const L = place();
    const low = said && said.low; if (!low) drawSaid(g, L, t, dt);
    drawHead(g, L, t, dt); drawBell(g, L, t, dt); drawSlips(g, L, dt);
    // the strip
    g.fillStyle = P.ink; g.fillRect(0, L.y0 + 6, L.W, L.H - L.y0);
    g.save(); g.translate(0, L.y0 - 2); g.scale(L.W / 400, 1); art.top.fill(g, P.ink); g.restore(); if (BT.Board && BT.Board.desk) { BT.Board.desk(g); BT.Stage.screen(g); }      // the desk goes on under all this
    const lively = drawSlots(g, L, t, dt), down = hold && hold.what.kind === 'menu';
    g.save(); g.translate(L.menuX, L.mid); if (down) g.scale(0.86, 0.86); art.menu.fill(g, P.pale); g.restore();
    if (S.name) { if (!(said && said.low)) drawRow(g, L, t, dt); drawHeart(g, L, t, dt); }
    lively(); if (low) drawSaid(g, L, t, dt);
    if (said && said.low && said.strips && said.t > 0.4 && said.t < said.dur && BT.UI && BT.UI.tutor && BT.UI.tutor.hand) { const p = said.strips[said.strips.length - 1]; BT.UI.tutor.hand(g, Math.min(L.W - 62, p.x + p.w - 6), L.top + p.y + 5, said.t - 0.4); }      // whoever has read it taps: the teacher's wooden hand, right where the words end
    if (hold && hold.mode === 'aim') {                 // carried on a fingertip, held up where the thumb does not hide it
      g.save(); g.translate(hold.x, hold.y - 38); g.rotate(0.1 * Math.sin(t * 11)); icon(g, hold.id, 0, 0, 64, { palette: S.boss ? P : 'ink', t }); g.restore();
    }
    if (Hud.focus) drawFocus(g, L);
  }
  function drawFocus(g, L) {                          // keyboard: a scratched bracket round the thing
    const z = zones(L).find((q) => q.key === Hud.focus); if (!z) return;
    g.strokeStyle = yellow(); g.lineWidth = 3; g.lineCap = 'round'; const a = z.x + 2, b = z.y + 2, c = z.x + z.w - 2, d = z.y + z.h - 2;
    g.beginPath(); [[a, b, 1, 1], [c, b, -1, 1], [c, d, -1, -1], [a, d, 1, -1]].forEach(([x, y, i, j]) => { g.moveTo(x + 12 * i, y); g.lineTo(x, y); g.lineTo(x, y + 12 * j); }); g.stroke();
  }

  // ---------------------------------------------------------------- touch
  /* every tappable place with a label, for the keyboard and screen reader layer in BT.UI */
  function zones(L) {
    L = L || place();
    const T = (R() && R().TRINKETS) || {}, C = (R() && R().CONTRABAND) || {}, h = S.how, B = buttons(L), row2 = (x, w) => ({ x: x - w / 2, y: L.line - 48, w, h: 62 }), hearts = (n) => `${n} ${n === 1 ? 'heart' : 'hearts'}`, out = [
      { key: 'foe', kind: 'foe', label: `${S.name}, ${fmt(Math.max(0, S.hp - floorHp()))} of ${fmt(round().max)} health${round().of > 1 ? `, round ${round().n} of ${round().of}` : ''}. ${h && h.text ? (h.n ? `${h.n < 2 ? 'Next turn' : `In ${h.n} turns`}: ${h.text}` : h.text) : 'How they play'}`, x: 0, y: L.top, w: L.ex + 2, h: 54 },
      { key: 'bell', kind: 'bell', label: S.bell > 0 ? `${S.bell} ${S.bell === 1 ? 'turn' : 'turns'} until the bell` : `The bell has rung. The next turn bites off ${hearts(S.late + 1)}`, x: L.bx - 24, y: L.top, w: 48, h: 54 },
      { key: 'hearts', kind: 'hearts', label: `You have ${hearts(S.hearts)}${risk.cost ? `. Their turn ${risk.sure ? 'bites' : 'may bite'} off ${risk.cost}${risk.mortal ? ', and that is all of them' : ''}` : ''}`, x: L.hx - HEART / 2 - 4, y: L.y0 + 4, w: HEART + 8, h: 58 },
    ];
    if (loaded() && S.load.can && !S.away && !(tale && !S.ask)) { out.push({ key: 'strike', kind: 'strike', label: `Strike. ${count(goes(S.load).length, 'lines')} ${fmt(S.load.total)} damage${S.load.ends ? ', ' + ((W().calls || {}).ends || {})[S.load.ends] : ''}`.replace('  ', ' '), ...B.strike }); if (asked()) out.push({ key: 'hold', kind: 'hold', label: `Hold on to it and let them have their turn.${S.eraser ? ` There are ${S.eraser.of} erasers on the page, ${S.eraser.n} of them on your lines, and one of the ${S.eraser.of} is real` : ''}`, ...B.hold }); }
    if (tale && !tale.pen && !S.ask) out.push({ key: 'sum', kind: 'sum', label: `${fmt(tale.total)} damage: ${tale.calls.map((c) => c.name.toLowerCase()).join(', ')}. Show your work`, x: L.x0, y: L.y0 + 4, w: L.x1 - L.x0, h: 56 });
    out.push({ key: 'menu', kind: 'menu', label: 'Menu', x: L.menuX - 22, y: L.line - 48, w: 44, h: 62 });
    S.slots.forEach((e, i) => {
      const at = row2(L.slot(i), L.w(i)), names = (e.ids || []).map((id) => (T[id] || { name: id }).name), use = (e.gadgets || []).find((id) => left(id) > 0 || armed(id)) || (e.gadgets || [])[0]; if (!e.ids) { out.push({ key: 'slot' + i, kind: 'trinket', label: e.gum ? 'Somebody stuck gum in this slot' : 'An empty slot', ...at }); return; }
      out.push({ key: e.ids[0], kind: 'trinket', id: use || e.ids[0], gadget: !!use, label: names.join(' and ') + (e.taped ? ', taped together' : '') + (use && left(use) !== undefined ? `, ${left(use)} ${left(use) === 1 ? 'use' : 'uses'} left` : '') + (e.ids.every(off) ? ', taken away' : ''), ...at });
    });
    S.pockets.forEach((id, i) => { const at = row2(L.pocket(i), L.pw(i)); if (id) out.push({ key: 'pocket' + i, kind: 'pocket', id, i, label: `In your pocket: ${(C[id] || { name: id }).name}`, ...at }); else out.push({ key: 'pocket' + i, kind: 'trinket', label: 'An empty pocket', ...at }); });
    return out;
  }
  function hit(x, y) {
    if (!S.name && !S.slots.length) return null; const all = zones(), inside = (z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h, z = all.filter((q) => q.kind === 'strike' || q.kind === 'hold').concat(all).find(inside);
    return z ? { kind: z.kind, id: z.id, gadget: z.gadget, i: z.i } : null;
  }
  const mine = (x, y) => { const L = place(); return y >= L.y0 + 4 || y <= L.top + 50; };

  function press(x, y) {
    if (!mine(x, y)) return false;
    const what = hit(x, y) || { kind: null }; hold = { what, x, y, x0: x, y0: y, t: now, mode: 'tap', id: what.id, gadget: what.gadget };
    return true;
  }
  function drag(x, y) {
    const h = hold; if (!h) return null; const dx = x - h.x0, dy = y - h.y0;
    if (h.mode === 'tap') {
      const usable = h.gadget && !off(h.id) && (left(h.id) > 0 || armed(h.id));
      if (usable && dy < -16 && -dy > Math.abs(dx) * 0.8) { h.mode = 'aim'; sfx('tap'); } else if (Math.hypot(dx, dy) > 16) h.mode = 'none';
    }
    h.x = x; h.y = y;
    return h.mode === 'aim' ? { kind: 'aim', id: h.id, x, y } : null;
  }
  function release(x, y) {
    const h = hold; hold = null; if (!h) return null;
    if (h.mode === 'aim') { return y > place().y0 ? null : { kind: 'use', id: h.id, x, y }; }
    if (h.mode !== 'tap' || !h.what.kind) return null; const w = h.what;
    if (h.gadget && lastTap && lastTap.id === h.id && now - lastTap.t < 0.34) { lastTap = null; return { kind: 'use', id: h.id }; }
    lastTap = h.id ? { id: h.id, t: now } : null;
    return w.id ? { kind: w.kind, id: w.id } : { kind: w.kind };
  }

  const Hud = {
    set, sync, play, tally, draw, hit, say, pop, spot, zones, press, drag, release, paintCandy, pen, threat, land, snap,
    cancel() { hold = null; },
    /* whatever they were saying, they stop. It lies across their forehead, and that is about to matter */
    hush() { if (said && !said.low) said.t = Math.max(said.t, said.dur); },
    /* somebody tapped the line: this would do it as well */
    nudge() { nudgeT = 0; },
    /* a thumb lies on HOLD: BT.Eraser leans in */
    get holding() { return !!(hold && hold.what && hold.what.kind === 'hold'); },
    /* somebody has touched the page, and what is asked stands down here: both of them hop, one after the other */
    hop() { hopT = 0; },
    lift() {},                                       // the sum stays down here now. The page has one of its own
    /* the torn end of their health, in screen pixels */
    edge() { const b = barAt(); return { x: b.x + b.w * clamp(hpShown), y: b.y }; },
    /* 1: more links are coming, what breaks off hangs on until the last of them. 2: until the sum lands, and nobody is told what it is before */
    chain: 0,
    /* from R.preview(run, r, c), or null */
    forecast(p) { cast = p && p.damage > 0 ? p : null; if (cast && tale && !tale.pen && (tale.rest || 0) > 0.5) tale = null; },      // read long enough: a finger is asking something else
    thump() { risk.beat = 0; }, get risk() { return risk; },
    /* forget the last page: before a new foe sits down */
    clear() { slips = []; last1 = using = null; S.load = null; S.ask = false; S.away = false; S.eraser = null; S.how = null; S.notice = null; special = null; said = null; tale = null; cast = null; scraps = []; life.bits = []; due = snapT = null; threat(null); loose = { cost: 0, mortal: false, sure: true, t: 9 }; Hud.chain = 0; S.name = ''; timers.forEach((w) => w.ok()); timers = []; },
    /* the page has just flashed tally item i */
    beat(item, i) { if (!gate) return; gate.heard = i; const f = gate.gates[i]; if (f) f(); },
    /* a gadget is on its way from the slot to the page */
    get carrying() { return !!hold && (hold.mode === 'aim' || !!hold.gadget); },
    get busy() { return !!tale && !tale.over && (!tale.calls.length || ran - tale.calls[tale.calls.length - 1].at < 0.25); },
    /* scribbled out up there: nothing more will come of it in this fight. For the sheet that says so */
    used: (run, id) => !!(mood(run, [id])[id] || {}).used,
    get state() { return S; }, get palette() { return P; }, set palette(p) { P = p || CLASS; },
    on: { entry: null, slam: null, say: null, brink: null, call: null },
    /* {text, one: only the strike, nothing to choose yet} beside the button, for somebody who has not done it yet */
    lesson: null,
    /* {title, text}: when holding on would lose it, because the page is full after their turn. The slip says so */
    warn: null,
    speed: 1, rush: false, lefty: false, sound: true, focus: null,
  };
  BT.Hud = Hud;
})(window.BT = window.BT || {});
