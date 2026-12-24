/* BLEEDTHROUGH — every trinket. A trinket is data plus the few hooks it cares about.

   Hooks get (S, t, ...): S is the running step (S.run, S.D the duel, S.rng and the verbs in duel.js),
   t is { id, n copies, v current values, all copies included }.

     periodStart(S,t)              a new class begins (no duel yet)
     pageStart(S,t)                the page is open, nothing is planned yet
     turnStart(S,t)                start of the player's turn, before anything is announced
     grow(S,t)                     the turn has been announced, the foe has not pencilled yet
     perks(S,t,p)                  what the next tapped X will be: p.star p.lam p.kind p.root p.bolt p.stamp p.mirror
     placed(S,t,cell,p)            a tapped X has landed
     lineRules(S,t,o)              change what counts as a line (o goes to Board.findLines)
                                   o.step: 1 = what is loaded or struck, 2 and on = what comes through after it
     loads(S,t,lines,first)        what is loaded has changed. first: nothing was loaded before
     penRules(S,t,o)               where the pen may go on: o.turn (on any X it ran over), o.passes (so often along one line), o.every (every line, not just one)
     pulled(S,t,p)                 the pen has run along p = {dir, way, cells, run, to, made: the X it left, turned: the square it turned on}. An X written here counts at once
     lifting(S,t,drawn)            the pen comes off the paper, nothing has been counted yet
     lines(S,t,x,n)                so many lines more the hit counts as, on top of n
     lineLen(S,t,x)                the press of the hit is that of a line this long, if that is longer than its longest
     stuck(S,t,n)                  nothing lines up any more after link n: return true if you have made it easier (S.loose), for one more link
     ink(S,t,cell,line,x)          extra ink for one X in one line
     linePress(S,t,line)           extra press for one line
     press(S,t,x) xpress(S,t,x)    flat press, then multipliers, for the whole step (x = {step, lines, cells, n: lines it counts as; step 1 only: waited: turns it was held, pen: the stroke, see stretch() in duel.js})
     scored(S,t,x)                 the hit has landed
     soak(S,t,cell,pressed)        extra stain for a scored square; pressed: you put an X there yourself this turn
     afterClear(S,t,x)             marks are gone: make something happen, it may chain
     rattled(S,t)                  return true to swallow the fumbled O
     oBanned(S,t,cell)             return true if O's may not sit there
     hurt(S,t,hit) wounded(S,t,hit)  before / after losing candy (hit.n)
     lostX(S,t,n,src)              they took n of your X's (eraser, special, trick), also when a soaked square gives one straight back
     tookO(S,t,n,src)              you took n O's off the page: your things, your contraband, your stroke or a line they counted in ('strike')
     stole(S,t,cell)               your X lands on a square they had pencilled. Not on a bluff
     bitten(S,t,{n,lines})         a line of theirs is about to cost hearts, before anything softens it
     rubbed(S,t,cell)              the eraser is on this X of yours: return true and it stays
     sweep(S,t,p)                  the pen is about to run along p = {dir, way, cells, run: every square on its way, to}; the O's are still there
     used(S,t,id)                  a gadget or contraband has been used
     gratis(S,t,id,pocket)         return true and using it does not use it up
     paid(S,t,n,id)                you spent n candy in a fight
     dying(S,t)                    return true to stay in class
     crumpled(S,t,info)            info.cost, info.pay
     pageWon(S,t,info)             info.turnsLeft; S.pay(n, id) hands out candy
     bossWon(S,t)
   price(run,v): it costs so much candy (R.cost); without `uses` it works as long as you can pay. tag(run,v): the number on its icon (R.tag).
   Gadgets: aim(S,t) lists legal targets, use(S,t,target) does it, arms:true just marks the next X. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const B = () => R.Board;
  const TRINKETS = (R.TRINKETS = {});

  /* ---------- value makers ---------- */
  /* count: how many times or how many marks. The Quiz leaves those alone. The Test only touches ink.
     fixed: nothing but grade and copies changes it.
     stack: add = copies add up, x = multiplier (bonus adds up), one = copies do not matter, split = every Nth, copies share the work */
  const up = (a, b, c, d, o) => Object.assign({ v: [a, b, c, d], dir: 'up', stack: 'add', min: 0 }, o);
  const times = (a, b, c, d, o) => Object.assign({ v: [a, b, c, d], dir: 'up', stack: 'x', min: 1 }, o);
  const pct = (a, b, c, d, o) => Object.assign({ v: [a, b, c, d], dir: 'up', stack: 'add', min: 0, max: 100 }, o);
  const nth = (a, b, c, d, o) => Object.assign({ v: [a, b, c, d], dir: 'down', stack: 'split', min: 1 }, o);
  const uses = (a, b, c, d) => up(a, b, c, d, { max: 9, count: true });
  const xs = (a, b, c, d) => up(a, b, c, d, { count: true });
  const flag = (a, b, c, d) => ({ v: [a, b, c, d], dir: 'up', stack: 'one', fixed: true });

  const s = (n, one, many) => (n === 1 ? one : many || one + 's');
  const ord = (n) => (n === 1 ? '' : n === 2 ? 'other ' : n === 3 ? '3rd ' : n + 'th ');
  const every = (n) => 'Every ' + ord(n);
  const perPage = (n) => n + (n === 1 ? ' use' : ' uses') + ' a page: ';
  const perFight = (n) => n + (n === 1 ? ' use' : ' uses') + ' a fight: ';
  const often = (n) => (n === 1 ? 'Once' : n === 2 ? 'Twice' : n + ' times') + ' a fight';
  const perPeriod = (n) => n + (n === 1 ? ' use' : ' uses') + ' a period: ';

  const add = (rarity) => (t) => {
    t.rarity = rarity;
    t.kind = t.use || t.arms ? 'gadget' : 'passive';
    if (t.kind === 'gadget') { t.per = t.per || 'page'; t.target = t.target || 'none'; }
    t.order = t.order || 0;
    TRINKETS[t.id] = t;
  };
  const common = add('common'), uncommon = add('uncommon'), rare = add('rare'), mythical = add('mythical');
  const signature = (from) => (t) => { t.signature = from; mythical(t); };

  /* ---------- shared bits ---------- */
  /* what this fight has to remember, for whoever draws the number on an icon: tag(run, v) -> a few signs or null */
  const inFight = (run) => (run && run.duel && !run.duel.over ? run.duel.mem : {});
  const plus = (n) => (n ? '+' + n : null);
  /* what an Allowance can ask for */
  const CHORES = R.CHORES = { slant: 'Strike a Slant', double: 'Strike a Double', long: 'Strike a Long One', strike: 'Strike through', steal: 'Steal two squares', over: 'Run over an O', turn: 'Turn a corner', corner: 'Stop in a corner', wait: 'Let a line wait two turns' };
  const isCorner = (S, cell) => {
    const { rows, cols } = S.D.size;
    return (cell.r === 0 || cell.r === rows - 1) && (cell.c === 0 || cell.c === cols - 1);
  };
  const isCentre = (S, cell) => {
    const { rows, cols } = S.D.size;
    return !cell.margin && Math.abs(cell.r - (rows - 1) / 2) < 1 && Math.abs(cell.c - (cols - 1) / 2) < 1;
  };
  const cellsOf = (list) => list.map((c) => ({ r: c.r, c: c.c }));
  /* O's touching what just scored, most dangerous first */
  const touchingOs = (S, x) => {
    const seen = new Set(), out = [];
    x.cells.forEach((cell) => B().near(S.D, cell).forEach((n) => {
      if (n.m === 'O' && !seen.has(n)) { seen.add(n); out.push(n); }
    }));
    return out.map((c) => ({ c, w: S.worth(c, 'O') })).sort((a, b) => b.w - a.w).map((o) => o.c);
  };
  const centreFirst = (S) => (a, b) => {
    const { rows, cols } = S.D.size, d = (c) => { const y = c.r - (rows - 1) / 2, x = c.c - (cols - 1) / 2; return y * y + x * x; };
    return d(a) - d(b) || a.r - b.r || a.c - b.c;
  };

  /* a diagonal, also one that bounces */
  const slants = (ln) => ln.dir === 'd' || ln.dir === 'a' || ln.dir === 'z';
  /* right across the page, from edge to edge */
  const across = (S, ln) => {
    const D = S.D, { rows, cols } = D.size, c0 = ln.cells[0];
    if (ln.dir === 'h' || ln.dir === 'v') return (ln.dir === 'h' ? B().rowCells(D, c0.r) : B().colCells(D, c0.c)).every((c) => c.hole || ln.cells.includes(c));
    return slants(ln) && ln.len >= Math.min(rows, cols);
  };
  const soaked = (S, cell) => R.soaked(S.run, cell.stain);
  /* would an X written here stay where it is? */
  const holds = (S, cell) => B().empty(cell) && (!S.D.gravity || B().landing(S.D, cell.c, 'X') === cell);
  const now = (n) => (n ? ` Now +${R.fmt(n)}.` : '');

  /* ============================================================ COMMON */
  common({
    id: 'sharpener', name: 'Pencil Sharpener', flavor: 'The shavings are free. The confidence is not.', styles: ['long'],
    values: { press: up(2, 3, 5, 8), keep: flag(0, 0, 0, 1) },
    text: (v) => (v.keep ? `Every turn a line waits: +${v.press} press, until the fight is over.` : `A loaded line gets sharper every turn it waits: +${v.press} press.`),
    press: (S, t, x) => ((x.waited || 0) + (t.v.keep && x.step === 1 ? S.D.mem.sharp || 0 : 0)) * t.v.press,
    scored(S, t, x) { if (t.v.keep && x.waited) S.D.mem.sharp = (S.D.mem.sharp || 0) + x.waited; },
  });
  uncommon({
    id: 'gluestick', name: 'Glue Stick', flavor: 'Somebody has bitten this.', styles: ['double', 'long'],
    values: { plus: xs(0, 0, 1, 2), all: flag(0, 1, 1, 1), touch: flag(0, 0, 0, 1) },
    text: (v) => (v.all ? `Lines that ${v.touch ? 'touch' : 'share an X'} count as long as all together${v.plus ? ', plus ' + v.plus : ''}.` : 'Two lines that share an X count as long as both together.'),
    lineLen(S, t, x) {
      const lines = x.lines.filter((ln) => ln.dir !== 'blob').map((ln) => ln.cells), size = (list) => new Set(list.flat()).size;
      const glued = (a, b) => a.some((c) => b.includes(c) || (t.v.touch && b.some((q) => Math.abs(q.r - c.r) < 2 && Math.abs(q.c - c.c) < 2)));
      let most = 0;
      lines.forEach((ln, i) => {
        if (!t.v.all) { lines.slice(i + 1).forEach((q) => { if (glued(ln, q)) most = Math.max(most, size([ln, q])); }); return; }
        const heap = [ln];
        for (let k = 0; k < heap.length; k++) lines.forEach((q) => { if (!heap.includes(q) && glued(heap[k], q)) heap.push(q); });
        if (heap.length > 1) most = Math.max(most, size(heap));
      });
      return most ? most + t.v.plus : 0;
    },
  });
  common({
    id: 'sash', name: 'Hall Monitor Sash', flavor: 'It gives you no powers. Tell no one.', styles: ['angles'],
    values: { press: up(4, 6, 9, 12), wide: flag(0, 0, 0, 1) },
    text: (v) => (v.wide ? `Every diagonal: +${v.press} press. Diagonal strokes are three squares wide.` : `Every diagonal in the blow: +${v.press} press.`),
    linePress: (S, t, ln) => (slants(ln) ? t.v.press : 0),
    pulled(S, t, p) { if (t.v.wide && slants(p)) S.destroy([...new Set(p.run.flatMap((c) => B().near(S.D, c, false)))].filter((c) => c.m === 'O' && !p.cells.includes(c)), t.id); },
  });
  common({
    id: 'straightedge', name: 'Straightedge', flavor: 'For people who find rulers too emotional.', styles: ['double', 'angles'],
    values: { press: up(4, 7, 11, 17), kick: flag(0, 0, 0, 1) },
    text: (v) => (v.kick ? `Your pen turns on any X. Corners: +${v.press} press, and an O goes.` : `Your pen may turn on any X. Every corner: +${v.press} press.`),
    penRules(S, t, o) { o.turn = true; },
    press: (S, t, x) => (x.pen ? x.pen.corners * t.v.press : 0),
    pulled(S, t, p) { if (t.v.kick && p.turned) S.destroy(S.likely(B().near(S.D, p.turned).filter((c) => c.m === 'O'), 1, 'O'), t.id); },
  });
  uncommon({
    id: 'cornerTabs', name: 'Corner Tabs', flavor: 'For the four places nobody ever looks.', styles: ['angles', 'double'],
    values: { n: xs(2, 3, 3, 3), safe: flag(0, 0, 1, 1), sweep: flag(0, 0, 0, 1) },
    text: (v) => `Stop your pen in a corner: ${v.sweep ? 'all four are yours, and safe' : v.n + ' more corners get ' + (v.safe ? 'a safe X' : 'an X')}.`,
    pulled(S, t, p) {
      if (!p.way || !isCorner(S, p.to)) return;
      const rest = B().inner(S.D).filter((c) => c !== p.to && isCorner(S, c));
      if (t.v.sweep) S.destroy(rest.filter((c) => c.m === 'O'), t.id);
      const made = S.likely(rest.filter((c) => holds(S, c)), t.v.n);
      made.forEach((c) => S.addX(c, t.id));
      if (t.v.safe) S.safe(t.v.sweep ? rest.concat(p.to) : made, t.id);
    },
  });
  common({
    id: 'bullseye', name: 'Bullseye Sticker', flavor: 'The pencil was already in it. You only drew the rest.', styles: ['angles'],
    values: { press: up(6, 10, 17, 28), n: flag(1, 1, 1, 2) },
    text: (v) => (v.n > 1 ? `Targets hang in two corners. Stop your pen on one: +${v.press} press.` : `A target hangs in one corner. Stop your pen on it: +${v.press} press.`),
    /* the corners, clockwise. Where there is a hole nothing can hang */
    corners(S) { const { rows, cols } = S.D.size; return [[0, 0], [0, cols - 1], [rows - 1, cols - 1], [rows - 1, 0]].map(([r, c]) => B().at(S.D, r, c)); },
    from(S, i) { const list = this.corners(S); for (let k = 0; k < 4; k++) if (!list[(i + k) % 4].hole) return (i + k) % 4; return i % 4; },
    hang(S, t, at) { const list = this.corners(S); S.D.mem.target = at.map((i) => ({ r: list[i].r, c: list[i].c })); S.pop(t.id, undefined, { target: S.D.mem.target }); },
    pageStart(S, t) { const i = this.from(S, S.rng.int(4)); this.hang(S, t, t.v.n > 1 ? [i, this.from(S, i + 2)] : [i]); },
    hit: (S, x) => (x.pen && S.D.mem.target ? S.D.mem.target.findIndex((q) => q.r === x.pen.to.r && q.c === x.pen.to.c) : -1),
    press(S, t, x) { return this.hit(S, x) >= 0 ? t.v.press : 0; },
    /* it moves on to the next corner, so you can plan */
    scored(S, t, x) { if (this.hit(S, x) >= 0) this.hang(S, t, S.D.mem.target.map((q) => this.from(S, this.corners(S).findIndex((c) => c.r === q.r && c.c === q.c) + 1))); },
  });
  common({
    id: 'paperclip', name: 'Paper Clip', flavor: 'It looks like you are trying to win a game.', styles: ['double'],
    values: { ink: up(15, 25, 40, 60), stay: flag(0, 0, 0, 1) },
    text: (v) => (v.stay ? `An X in two lines: +${v.ink} ink in each, and it stays.` : `An X in two lines at once: +${v.ink} ink in each.`),
    twice: (x, cell) => x.lines.filter((ln) => ln.cells.includes(cell)).length > 1,
    ink(S, t, cell, ln, x) { return this.twice(x, cell) ? t.v.ink : 0; },
    scored(S, t, x) { if (t.v.stay) S.stay(x.cells.filter((c) => this.twice(x, c)), t.id); },
  });
  rare({
    id: 'stickerStar', name: 'Sticker Star', flavor: 'Nothing but diagonals, if you look at it.', styles: ['angles'],
    values: { ink: up(3, 4, 6, 8), x: times(1, 1, 1, 1.5, { fixed: true }) },
    text: (v, run) => (v.x > 1 ? `Every diagonal you strike: +${v.ink} ink on diagonals, all day. Two: ×${v.x}.` : `Every diagonal you strike: +${v.ink} ink on all diagonals, all day.`) + now(run && run.mem.star),
    tag: (run) => plus(run.mem.star),
    ink: (S, t, cell, ln) => (slants(ln) ? S.run.mem.star || 0 : 0),
    xpress: (S, t, x) => (x.step === 1 && x.lines.filter(slants).length > 1 ? t.v.x : 1),
    scored(S, t, x) { const n = x.step === 1 ? x.lines.filter(slants).length * t.v.ink : 0; if (n) { S.run.mem.star = (S.run.mem.star || 0) + n; S.pop(t.id, '+' + n + ' ink'); } },
  });
  common({
    id: 'apple', name: "Teacher's Apple", flavor: 'Shameless. Effective. Occupied.',
    values: { candy: { v: [2, 1, 1, 1], dir: 'down', stack: 'one', min: 1 }, once: flag(0, 0, 1, 1), own: flag(0, 0, 0, 1) },
    text: (v) => (v.own ? `Rubbing at your X? ${v.candy} candy, and all fight they rub their own.` : v.once ? `They rub at an X? ${v.candy} candy, and it is safe all fight.` : `They rub at an X? They take ${v.candy} candy instead.`),
    rubbed(S, t, cell) {
      const m = S.D.mem;
      if (!(t.v.once && m.apple)) { if (S.run.candy < t.v.candy) return false; S.spend(t.v.candy, t.id); m.apple = 1; }
      S.pop(t.id, 'thanks', { r: cell.r, c: cell.c });
      if (t.v.own) { const o = B().marks(S.D, 'O').map((c) => ({ c, w: S.worth(c, 'O') })).sort((a, b) => b.w - a.w)[0]; if (o) S.destroy([o.c], t.id); }
      return true;
    },
  });
  common({
    id: 'looseChange', name: 'Loose Change', flavor: "Found in the couch of the teachers' lounge.",
    values: { candy: up(4, 6, 8, 12), again: flag(0, 0, 0, 1) },
    text: (v) => (v.again ? `Two coins on the page. Both with one strike: +${v.candy} candy, new coins.` : `Two coins lie on the page. Hit both with one strike: +${v.candy} candy.`),
    /* a knight's move apart: no single line has both. They lie on the paper, whatever stands on them */
    toss(S, t) {
      const open = B().inner(S.D).filter((c) => !c.hole && !c.m), pairs = [];
      open.forEach((a, i) => open.slice(i + 1).forEach((b) => { if (Math.abs(a.r - b.r) * Math.abs(a.c - b.c) === 2) pairs.push([a, b]); }));
      S.D.mem.coins = pairs.length ? cellsOf(S.rng.pick(pairs)) : null;
      if (S.D.mem.coins) S.pop(t.id, undefined, { coins: S.D.mem.coins });
    },
    pageStart(S, t) { this.toss(S, t); },
    scored(S, t, x) {
      const m = S.D.mem, all = m.coins; if (!all) return;
      m.coinGot = (x.step > 1 && m.coinGot) || 0; all.forEach((p, i) => { if (x.cells.includes(S.at(p))) m.coinGot |= 1 << i; });
      if (m.coinGot !== 3) return;
      m.coins = null; m.coinGot = 0; S.pop(t.id, '+' + t.v.candy, { coins: [] }); S.candy(t.v.candy, t.id);
    },
    afterClear(S, t, x) { if (t.v.again && !S.D.mem.coins) this.toss(S, t); },
  });
  common({
    id: 'gum', name: 'Gum', flavor: 'It has been under four desks. It is considered lucky.',
    values: { save: up(1, 2, 3, 4), first: flag(0, 0, 0, 1) },
    text: (v) => (v.first ? `The first bite takes nothing. Under half your hearts all take ${v.save} less.` : `Under half your hearts, every bite takes ${v.save} less.`),
    hurt(S, t, hit) {
      if (hit.src !== 'line') return;
      const run = S.run, first = t.v.first && !S.D.mem.gum, save = first ? hit.n : run.hearts * 2 < run.heartsMax ? Math.min(hit.n, t.v.save) : 0;
      S.D.mem.gum = 1; if (save) { hit.n -= save; S.pop(t.id, 'blocked'); }
    },
  });
  common({
    id: 'ribbon', name: 'Participation Ribbon', flavor: 'Everyone gets one. You have a drawer.',
    values: { press: up(3, 5, 8, 12), half: flag(0, 0, 0, 1) },
    text: (v) => (v.half ? `Every bite, every X they take: +${v.press} press, and half of it stays.` : `Every bite and every X they take: +${v.press} press on your next hit.`),
    tag: (run) => plus(inFight(run).ribbon),
    bitten(S, t) { this.lostX(S, t, 1); },
    lostX(S, t, n) { S.D.mem.ribbon = (S.D.mem.ribbon || 0) + n * t.v.press; S.pop(t.id, '+' + S.D.mem.ribbon + ' press'); },
    press: (S, t, x) => (x.step === 1 ? S.D.mem.ribbon || 0 : 0),
    scored(S, t, x) { const m = S.D.mem; if (x.step === 1 && m.ribbon) m.ribbon = t.v.half && m.ribbon >= t.v.press ? Math.floor(m.ribbon / 2) : 0; },
  });
  common({
    id: 'candyWrapper', name: 'Candy Wrapper', flavor: 'It is empty. It is looking at you.', snack: true,
    values: { press: up(1, 2, 3, 4), loud: flag(0, 0, 0, 1) },
    text: (v) => (v.loud ? `Every candy spent in a fight: +${v.press} press. Eating one stops the eraser.` : `Every candy you spend in a fight: +${v.press} press. You may eat one.`),
    tag: (run) => plus(inFight(run).sugar),
    price: () => 1,
    aim: (S) => ((S.D.mem.eaten || 0) < 3 ? [{}] : []),
    use(S, t) { S.D.mem.eaten = (S.D.mem.eaten || 0) + 1; if (t.v.loud) S.hush(); },
    paid(S, t, n) { S.D.mem.sugar = (S.D.mem.sugar || 0) + n * t.v.press; S.pop(t.id, '+' + S.D.mem.sugar + ' press'); },
    press: (S, t, x) => (x.step === 1 ? S.D.mem.sugar || 0 : 0),
    scored(S, t, x) { if (x.step === 1) { S.D.mem.sugar = 0; S.D.mem.eaten = 0; } },
  });
  rare({
    id: 'stopwatch', name: 'Stopwatch', flavor: 'Property of Coach. Coach has been informed.',
    values: { turns: { v: [4, 4, 3, 3], dir: 'down', stack: 'one', min: 1 }, x: times(2, 2.5, 3, 4), soft: flag(0, 0, 0, 1) },
    text: (v) => `The bell rings after ${v.turns} turns. ${v.soft ? `Then you hit ×${v.x}, late turns cost 1.` : `After the bell you hit ×${v.x}.`}`,
    pageStart(S, t) { S.D.bell = Math.min(S.D.bell, t.v.turns); },
    xpress: (S, t) => (S.D.bell === 0 ? t.v.x : 1),
    hurt(S, t, hit) { if (t.v.soft && hit.src === 'bell') hit.n = Math.min(1, hit.n); },
  });
  rare({
    id: 'bandaid', name: 'Dinosaur Band-Aid', flavor: 'The dinosaur has seen worse.',
    values: { press: up(2, 3, 5, 8), low: flag(0, 0, 0, 5) },
    text: (v) => (v.low ? `+${v.press} press for every 4 hearts missing. At ${v.low} hearts or less: ×1.5.` : `+${v.press} press for every 4 hearts you are missing.`),
    tag: (run, v) => plus(v.press * Math.floor((run.heartsMax - run.hearts) / 4)),
    press: (S, t) => t.v.press * Math.floor((S.run.heartsMax - S.run.hearts) / 4),
    xpress: (S, t) => (S.run.hearts <= t.v.low ? 1.5 : 1),
  });
  common({
    id: 'warmup', name: 'Warm-Up Sheet', flavor: 'Ungraded, which is why you tried.', styles: ['strike'],
    values: { n: xs(4, 5, 5, 6), row: flag(0, 0, 1, 1) },
    text: (v) => `Every fight starts with ${v.n} more soaked squares${v.row ? ', three side by side' : ''}.`,
    /* never three of them in a row, or the first line would be a gift: only the last two grades give that */
    pageStart(S, t) {
      const D = S.D, e = R.bleedEvery(S.run), at = (r, c) => { const q = B().at(D, r, c); return q && !q.margin && !q.hole ? q : null; }, wet = new Set();
      const free = (c) => c && !c.m && !soaked(S, c) && c.stain < R.TUNING.stainMax - 1, ready = (c) => !!c && (wet.has(c) || soaked(S, c));
      const threes = (c) => B().ALL8.slice(0, 4).concat([[-1, 1]]).flatMap(([dr, dc]) => [0, 1, 2].map((k) => [0, 1, 2].map((i) => at(c.r + (i - k) * dr, c.c + (i - k) * dc))));
      const open = S.rng.shuffle(B().inner(D).filter(free));
      if (t.v.row) { const best = open.flatMap(threes).find((w) => w.every((c) => c && (free(c) || soaked(S, c))) && w.some(free)); if (best) best.filter(free).forEach((c) => wet.add(c)); }
      open.forEach((c) => { if (wet.size < t.v.n && !wet.has(c) && !threes(c).some((w) => w.every((q) => q === c || ready(q)))) wet.add(c); });
      if (wet.size) { S.pop(t.id); S.stain([...wet], (c) => e - 1 - (c.stain % e), t.id); }
    },
  });
  common({
    id: 'whoopee', name: 'Whoopee Cushion', flavor: 'It hurts them more than it hurts you. Mostly it is the noise.',
    values: { pct: pct(4, 5, 7, 10), laugh: flag(0, 0, 0, 1) },
    text: (v) => (v.laugh ? `Every time you lose hearts they lose ${v.pct}% and cannot write next turn.` : `Every time you lose hearts, they lose ${v.pct}% of their health.`),
    wounded(S, t) { S.strike(S.D.foe.hpMax * t.v.pct / 100, t.id); if (t.v.laugh) S.D.mem.laugh = 1; },
    planned(S, t, places) { if (!S.D.mem.laugh) return; S.D.mem.laugh = 0; places.length = 0; S.pop(t.id, 'cannot write'); },
  });

  /* ============================================================ UNCOMMON */
  uncommon({
    id: 'fork', name: 'Fork', flavor: 'Not for the food. Nothing in there is food.', target: 'cell', styles: ['long', 'show'],
    values: { uses: uses(2, 3, 4, 5), thru: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + (v.thru ? 'stab a hole, even through an O. Lines skip it.' : 'stab a hole. Lines skip it, nobody writes there.'),
    aim(S, t) {
      const all = B().inner(S.D), solid = all.filter((c) => !c.hole);
      return solid.length <= R.TUNING.minSquares ? [] : cellsOf(solid.filter((c) => !c.blocked && (!c.m || (t.v.thru && c.m === 'O' && !R.solid(c)))));
    },
    use(S, t, at) { const c = S.at(at); if (c.m) S.destroy([c], t.id); S.hole([c], t.id, 0); },
  });
  rare({
    id: 'eraser', name: 'Pink Eraser', flavor: 'It mostly smears. Mostly is enough.', target: 'o',
    values: { uses: uses(1, 2, 3, 3), wide: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + (v.wide ? 'rub out an O and those beside it. Steal: refill.' : "rub out an O. Each steal: one use back."),
    aim: (S) => cellsOf(B().marks(S.D, 'O')),
    use(S, t, at) { const c = S.at(at); S.destroy([c].concat(t.v.wide ? B().near(S.D, c).filter((q) => q.m === 'O') : []), t.id); },
    stole(S, t) { const full = R.maxCharges(S.run, t.id), left = S.D.charges[t.id]; if (left < full) S.pop(t.id, 'like new', { left: S.D.charges[t.id] = t.v.wide ? full : left + 1 }); },
  });
  common({
    id: 'magnet', name: 'Magnet', flavor: 'Confiscated from the science lab. Repeatedly.', target: 'x>cell',
    values: { uses: uses(2, 3, 4, 4), far: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + (v.far ? "slide one of your X's to any free square." : "slide one of your X's one square, any direction."),
    aim(S, t) {
      const out = [], open = t.v.far ? B().inner(S.D).filter(B().empty) : null;
      B().marks(S.D, 'X').forEach((x) => {
        if (x.root) return;
        (open || B().near(S.D, x)).forEach((n) => { if (B().empty(n)) out.push({ from: B().pos(x), to: B().pos(n) }); });
      });
      return out;
    },
    use(S, t, tg) { S.move([{ from: S.at(tg.from), to: S.at(tg.to) }], t.id); },
  });
  uncommon({
    id: 'compass', name: 'Compass', flavor: 'It draws perfect circles. It is trying to quit.', target: 'cell', styles: ['long', 'show'],
    values: { uses: uses(2, 3, 4, 5), stay: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + (v.stay ? "free X's outside the page, and they stay." : 'draw a free X outside the page. It counts.'),
    aim: (S) => cellsOf(S.D.cells.filter((c) => c.margin && !c.m)),
    use(S, t, at) { S.addX(S.at(at), t.id, { lam: t.v.stay ? 9 : 0 }); },
  });
  uncommon({
    id: 'candycane', name: 'Candy Cane', flavor: 'Licked to a point since December.', arms: true,
    values: { ink: up(30, 40, 55, 80), stay: flag(0, 0, 0, 1) },
    price: () => 1,
    text: (v) => (v.stay ? `1 candy: your next X gets +${v.ink} ink, is safe and stays once.` : `1 candy: your next X gets +${v.ink} ink and nobody can take it.`),
    perks(S, t, p) { if (S.D.armed[t.id]) { p.kind = 'candy'; if (t.v.stay) p.lam += 1; } },
    ink: (S, t, cell) => (cell.kind === 'candy' ? t.v.ink : 0),
  });
  common({
    id: 'ballpoint', name: 'Ballpoint Pen', flavor: 'Three carbon copies deep.', styles: ['strike'],
    values: { n: xs(2, 3, 4, 5), all: flag(0, 0, 0, 1) },
    text: (v) => (v.all ? 'Every X that scores soaks one layer deeper.' : v.n === 1 ? 'The X you wrote last soaks one layer deeper when it scores.' : `The last ${v.n} X's you wrote soak one layer deeper when they score.`),
    placed(S, t, cell) { S.D.mem.nib = (S.D.mem.nib || []).concat(cell.id); },
    scored(S, t, x) { const mine = S.D.mem.nib || []; S.nibbed = new Set(x.cells.filter((c) => c.m === 'X' && mine.includes(c.id)).sort((a, b) => mine.indexOf(b.id) - mine.indexOf(a.id)).slice(0, t.v.n)); },
    soak: (S, t, cell) => (t.v.all || (S.nibbed && S.nibbed.has(cell)) ? 1 : 0),
  });
  common({
    id: 'inkwell', name: 'Inkwell', flavor: 'The desk has a hole for it. The desk has been waiting.', styles: ['strike'],
    values: { ink: up(5, 9, 13, 18), over: flag(0, 0, 0, 1) },
    text: (v) => (v.over ? `+${v.ink} ink for every layer under an X. Full squares run over.` : `The darker its square, the louder an X: +${v.ink} ink a layer.`),
    ink: (S, t, cell) => cell.stain * t.v.ink,
    scored(S, t, x) { if (t.v.over) x.full = x.cells.filter((c) => c.stain >= R.TUNING.stainMax); },
    /* what a full square cannot drink goes to the neighbour that is closest to coming up, one layer a hit */
    afterClear(S, t, x) { (x.full || []).forEach((c) => { const to = S.thirstiest(S.around([c]), 1); if (to.length) S.soak(to, 1, t.id); }); },
  });
  uncommon({
    id: 'carbon', name: 'Carbon Paper', flavor: 'A copy of a copy of a problem.', styles: ['strike', 'double'],
    values: { n: xs(2, 3, 5, 99), again: flag(0, 0, 0, 1) },
    text: (v) => (v.again ? '' : v.n + ' times a fight: ') + `${v.again ? 'Write' : 'write'} on a soaked square, get a copy beside it.${v.again ? ' Every time.' : ''}`,
    /* the best free square beside it. The last grade copies copies as well, five in a row at most */
    copy(S, t, cell) {
      for (let i = 0; i < (t.v.again ? 5 : 1) && cell && !cell.margin && soaked(S, cell) && (S.D.mem.carbon || 0) < t.v.n; i++) {
        const to = S.likely(S.around([cell]).filter((c) => holds(S, c)), 1)[0];
        if (!to) return;
        S.D.mem.carbon = (S.D.mem.carbon || 0) + 1; S.addX(to, t.id); cell = to;
      }
    },
    placed(S, t, cell) { this.copy(S, t, cell); },
    pulled(S, t, p) { this.copy(S, t, p.made); },
  });
  uncommon({
    id: 'laminator', name: 'Laminator', flavor: "The librarian's true power, borrowed.", styles: ['long', 'double'],
    values: { safe: flag(0, 1, 1, 1), every: flag(0, 0, 1, 1), stay: flag(0, 0, 0, 1) },
    text: (v) => (v.stay ? 'Nothing can happen to loaded lines. The first ones stay standing once.' : v.every ? 'Nothing can happen to a line of yours once it is loaded.' : v.safe ? 'Nothing can happen to the first line you load in a fight.' : 'The first line you load in a fight cannot be rubbed out.'),
    loads(S, t, lines) {
      const first = !S.D.mem.foil, cells = lines.flatMap((ln) => ln.cells).filter((c) => c.m === 'X');
      if (!first && !t.v.every) return;
      if (first) S.D.mem.foil = cells.map((c) => c.id);
      if (first && !t.v.safe) S.pop(t.id, undefined, { cells: cells.map((c) => ({ r: c.r, c: c.c })) }); else S.safe([...new Set(cells)], t.id, first && t.v.stay ? 1 : 0);
    },
    rubbed: (S, t, cell) => !!S.D.mem.foil && S.D.mem.foil.includes(cell.id),
  });
  uncommon({
    id: 'toothFairy', name: 'Tooth Fairy', flavor: 'She pays out for any calcium-adjacent loss.',
    values: { candy: up(3, 4, 5, 6), x: flag(0, 0, 0, 1) },
    text: (v) => (v.x ? `Every bite pays you ${v.candy} candy, every X they take pays ${v.x}.` : `Every bite they take out of you pays ${v.candy} candy.`),
    bitten(S, t) { S.candy(t.v.candy, t.id); },
    lostX(S, t, n) { if (t.v.x) S.candy(t.v.x * n, t.id); },
  });
  uncommon({
    id: 'vendingKey', name: 'Vending Key', flavor: 'B4 has been stuck since spring. Today it falls.',
    values: { candy: { v: [4, 3, 2, 2], dir: 'down', stack: 'one', min: 1 }, uses: uses(1, 1, 1, 1), n: xs(1, 1, 1, 2) },
    price: (run, v) => v.candy,
    text: (v) => `${often(v.uses)}: ${v.candy} candy in, ${v.n === 1 ? 'one piece' : 'two pieces'} of contraband out.`,
    aim: (S) => (S.run.pockets.length < S.run.pocketMax ? [{}] : []),
    use(S, t) {
      const run = S.run, list = S.rng.shuffle(Object.keys(R.CONTRABAND).filter((id) => !run.pockets.includes(id)));
      list.slice(0, Math.min(t.v.n, run.pocketMax - run.pockets.length)).forEach((id) => { run.pockets = run.pockets.concat(id); S.emit({ t: 'pocket', id, got: true }); });
    },
  });
  rare({
    id: 'piggyBank', name: 'Piggy Bank', flavor: 'Compound interest, but it oinks.',
    values: { press: up(1, 2, 3, 4), pays: flag(0, 0, 0, 1) },
    text: (v) => `+${v.press} press for every 5 candy you hold.` + (v.pays ? ' 1 candy interest for every 10.' : ''),
    tag: (run, v) => plus(v.press * Math.floor(run.candy / 5)),
    press: (S, t) => t.v.press * Math.floor(S.run.candy / 5),
    pageWon(S, t) { if (t.v.pays) S.pay(Math.min(5, Math.floor(S.run.candy / 10)), t.id); },
  });
  uncommon({
    id: 'studentId', name: 'Student ID', flavor: 'The photo is of a dog. Nobody has said anything.',
    values: { off: up(1, 2, 3, 4) },
    text: (v) => `Everything on Eddie's shelf costs ${v.off} candy less, down to half price. Not the back room.`,
  });
  common({
    id: 'seatingChart', name: 'Seating Chart', flavor: 'Whoever holds the chart holds the room.', target: 'pencil>cell',
    values: { uses: uses(2, 3, 4, 5), again: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses).replace(': ', v.again ? ', one back every turn: ' : ': ') + 'move their pencil to another square.',
    /* a mask that lies can be moved like the others, or the chart would tell which one it is */
    aim(S) {
      const list = S.D.plan.places, free = S.landings('O').filter((c) => !S.avoided(c) && !list.some((p) => p.r === c.r && p.c === c.c)), out = [];
      list.forEach((p) => { if (!p.pair && !S.took(S.at(p))) free.forEach((c) => out.push({ from: B().pos(p), to: B().pos(c) })); });
      return out;
    },
    use(S, t, tg) { const D = S.D; D.plan.places = D.plan.places.map((p) => (p.r === tg.from.r && p.c === tg.from.c ? Object.assign({}, p, { r: tg.to.r, c: tg.to.c }) : p)); S.redraw(); },
    turnStart(S, t) { if (t.v.again && S.D.turn > 1 && S.D.charges[t.id] < R.maxCharges(S.run, t.id)) S.pop(t.id, '+1', { left: ++S.D.charges[t.id] }); },
  });
  common({
    id: 'firecracker', name: 'Firecracker', flavor: 'Confiscated twice. The second time it went off in the drawer.',
    values: { n: xs(1, 2, 3, 99) },
    text: (v) => `Every hit blows ${v.n > 9 ? "all O's" : v.n + s(v.n, ' O', " O's")} next to the line off the page.`,
    afterClear(S, t, x) { const os = touchingOs(S, x).slice(0, t.v.n); if (os.length) S.destroy(os, t.id); },
  });
  uncommon({
    id: 'lunchMoney', name: 'Lunch Money', flavor: 'It came with a glove. The glove has ideas.',
    values: { max: up(4, 6, 9, 14), first: flag(1, 1, 1, 3) },
    text: (v) => (v.first > 1 ? `O's you take off drop candy: the first ${v.first}, then 1. ${v.max} a fight.` : `Every O you take off the page drops a candy, ${v.max} a fight.`),
    tookO(S, t, n) {
      const m = S.D.mem, had = m.lunch || 0, pay = Math.min(t.v.max - had, n + (had ? 0 : t.v.first - 1));
      if (pay > 0) { m.lunch = had + pay; S.pop(t.id, '+' + pay); S.candy(pay, t.id); }
    },
  });
  uncommon({
    id: 'goldChart', name: 'Gold Star Chart', flavor: 'It has your name on it. It has always had your name on it.', styles: ['double'],
    values: { press: up(1, 2, 3, 5), more: flag(0, 0, 0, 1) },
    text: (v, run) => (v.more ? `Blows of two lines or more: +${v.press} press, all day. Three: twice.` : `Every blow of two lines or more: +${v.press} press, all day.`) + now(run && run.mem.goldChart),
    tag: (run) => plus(run.mem.goldChart),
    press: (S) => S.run.mem.goldChart || 0,
    scored(S, t, x) {
      if (x.step > 1 || x.n < 2) return;
      const n = t.v.press * (t.v.more && x.n > 2 ? 2 : 1);
      S.run.mem.goldChart = (S.run.mem.goldChart || 0) + n; S.pop(t.id, '+' + n + ' press');
    },
  });
  common({
    id: 'chalkDust', name: 'Chalk Dust', flavor: 'Clap the erasers. Watch them panic.',
    values: { press: up(3, 5, 8, 12), stay: flag(0, 0, 0, 1) },
    text: (v) => `Every O you take off the page: +${v.press} press ${v.stay ? 'for the whole fight' : 'on your next hit'}.`,
    tag: (run) => plus(inFight(run).chalk),
    tookO(S, t, n) { S.D.mem.chalk = (S.D.mem.chalk || 0) + n * t.v.press; S.pop(t.id, '+' + S.D.mem.chalk + ' press'); },
    press: (S, t, x) => (x.step === 1 ? S.D.mem.chalk || 0 : 0),
    scored(S, t, x) { if (x.step === 1 && !t.v.stay) S.D.mem.chalk = 0; },
  });

  /* ============================================================ RARE */
  rare({
    id: 'studyGuide', name: 'Study Guide', flavor: "Everything with an O in it is crossed out. Somebody had a system.",
    values: { most: xs(1, 1, 2, 2), x: times(2, 2.5, 2.5, 3) },
    text: (v) => `Strike with at most ${v.most} ${s(v.most, 'O', "O's")} left on the page: ×${v.x}.`,
    xpress: (S, t, x) => (x.step === 1 && B().marks(S.D, 'O').filter((c) => !x.cells.includes(c)).length <= t.v.most ? t.v.x : 1),
  });
  rare({
    id: 'stamp', name: 'Rubber Stamp', flavor: 'APPROVED. APPROVED. APPROVED.', styles: ['double'],
    values: { len: xs(4, 5, 6, 7), fourth: flag(0, 0, 0, 1) },
    text: (v) => (v.fourth ? `Four X's in a square: a line of ${v.len}. Once, the fourth stamps itself.` : `Four X's in a square count as a line of ${v.len}.`),
    lineRules(S, t, o) { o.square = t.v.len; },
    placed(S, t) {
      if (!t.v.fourth || S.D.mem.stamped) return;           // once a fight: every turn was twenty times as much
      const D = S.D, last = [];
      for (let r = 0; r + 1 < D.size.rows; r++) for (let c = 0; c + 1 < D.size.cols; c++) {
        const four = [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]].map(([y, x]) => B().at(D, y, x));
        if (four.filter((q) => q.m === 'X').length === 3) last.push(four.find((q) => q.m !== 'X'));
      }
      const to = S.likely(last.filter((c) => holds(S, c)), 1)[0];
      if (to) { D.mem.stamped = 1; S.addX(to, t.id); }
    },
  });
  rare({
    id: 'fountainPen', name: 'Fountain Pen', flavor: 'The ink wants to connect. Let it.', order: 9, styles: ['long'],
    values: { n: xs(1, 2, 3, 9), all: flag(0, 0, 0, 1) },
    text: (v) => (v.all ? 'Lines with gaps are loaded. Your pen fills every gap on its way.' : `XX X is loaded too. Your pen fills ${v.n} ${s(v.n, 'gap')} on its way.`),
    lineRules(S, t, o) { if (o.step === 1) o.skip = (o.skip || 0) + t.v.n; },
    /* n gaps a stroke, first those the pen runs over, then those in lines nobody has drawn */
    fill(S, t, run, cells, whole) {
      const at = cells.map((c) => run.indexOf(c)).filter((i) => i >= 0), a = whole ? 0 : Math.min(...at), b = whole ? run.length - 1 : Math.max(...at);
      for (let i = a; i <= b; i++) {
        const pen = S.D.mem.pen || {}, n = pen.filled || 0;
        if (n >= t.v.n) return;
        if (holds(S, run[i])) { S.addX(run[i], t.id); S.D.mem.pen = Object.assign({}, pen, { filled: n + 1 }); }
      }
    },
    pulled(S, t, p) { if (p.way) this.fill(S, t, p.run, p.cells, t.v.all); },
    lifting(S, t) { S.loaded().filter((ln) => ln.gaps).forEach((ln) => this.fill(S, t, S.along(ln, 1), ln.cells)); },
  });
  common({
    id: 'ruler', name: 'Ruler', flavor: 'Eleven and a half inches. Nobody has ever checked.', styles: ['long'],
    values: { press: up(4, 7, 11, 15), more: flag(0, 0, 0, 1) },
    text: (v, run) => (v.more ? `A line from edge to edge: +${v.press + ((run && run.mem.ruler) || 0)} press, and ${v.more} more every time.` : `A line right across the page, edge to edge: +${v.press} press.`),
    tag: (run, v) => (v.more ? plus(run.mem.ruler) : null),
    linePress: (S, t, ln) => (across(S, ln) ? t.v.press + (t.v.more ? S.run.mem.ruler || 0 : 0) : 0),
    scored(S, t, x) { const n = t.v.more ? x.lines.filter((ln) => across(S, ln)).length : 0; if (n) { S.run.mem.ruler = (S.run.mem.ruler || 0) + n; S.pop(t.id, '+' + n + ' press'); } },
  });
  rare({
    id: 'mirrorTape', name: 'Mirror Tape', flavor: 'It is taped shut for a reason. The reason is waving.', styles: ['angles', 'long'],
    values: { press: up(3, 6, 10, 14), ring: flag(0, 0, 0, 1) },
    text: (v) => (v.ring ? `Diagonals bounce off the edge: +${v.press} press each. A ring is three lines.` : `Your diagonals bounce off the edge and go on: +${v.press} press a bounce.`),
    lineRules(S, t, o) { o.bounce = true; },
    linePress: (S, t, ln) => (ln.bounces || 0) * t.v.press,
    lines: (S, t, x) => (t.v.ring ? 2 * x.lines.filter((ln) => ln.bounces && ln.full).length : 0),
  });
  uncommon({
    id: 'cheatSheet', name: 'Cheat Sheet', flavor: "Written on your hand in somebody smarter's handwriting.", styles: ['angles', 'double'],
    values: { n: xs(2, 3, 4, 5), safe: flag(0, 0, 0, 1) },
    text: (v) => (v.safe ? `Your first ${v.n} X's are copied onto the opposite square. Copies are safe.` : `Your first ${v.n} X's of a fight are copied onto the opposite square.`),
    placed(S, t, cell) {
      const D = S.D, r = D.size.rows - 1 - cell.r, c = D.size.cols - 1 - cell.c, n = D.mem.cheat || 0;
      if (cell.margin || n >= t.v.n || (r === cell.r && c === cell.c)) return;                 // the exact middle has no opposite and uses nothing up
      D.mem.cheat = n + 1;
      const to = D.gravity ? B().landing(D, c, 'X') : B().at(D, r, c);
      if (B().empty(to) && S.addX(to, t.id) && t.v.safe) S.safe([to], t.id);
    },
  });
  uncommon({
    id: 'mathQuiz', name: 'Math Quiz', flavor: 'It is about your other things. They were not told.',
    values: { press: up(2, 4, 6, 9), less: flag(0, 0, 0, 1) },
    text: (v) => (v.less ? `Use a gadget: eraser dropped, one O less, next hit +${v.press} press.` : `Use a gadget: they drop the eraser, and your next hit gets +${v.press} press.`),
    tag: (run) => plus(inFight(run).quiz),
    used(S, t) { const m = S.D.mem; m.quiz = (m.quiz || 0) + t.v.press; S.pop(t.id, '+' + m.quiz + ' press'); S.hush(); if (t.v.less) S.fewer(1); },
    press: (S, t, x) => (x.step === 1 ? S.D.mem.quiz || 0 : 0),
    scored(S, t, x) { if (x.step === 1) S.D.mem.quiz = 0; },
  });
  uncommon({
    id: 'allowance', name: 'Allowance', flavor: 'For doing chores you did not do.',
    values: { candy: up(4, 5, 6, 6), n: xs(1, 1, 1, 2) },
    text(v, run) { const m = inFight(run), list = m.chores || []; return `Every fight has ${v.n === 1 ? 'a chore. Do it' : v.n + ' chores. For each'}: +${v.candy} candy.` + (list.length ? ' ' + list.map((q) => (q.done ? 'Done.' : CHORES[q.id] + '.')).join(' ') : ''); },
    tag(run) { const list = inFight(run).chores; return list ? list.filter((q) => q.done).length + '/' + list.length : null; },
    pageStart(S, t) { const list = S.rng.shuffle(Object.keys(CHORES)).slice(0, t.v.n); S.D.mem.chores = list.map((id) => ({ id, done: false })); S.pop(t.id, list.map((id) => CHORES[id]).join('. '), { chores: list }); },
    done(S, t, id) {
      const list = S.D.mem.chores; if (!list || !list.some((q) => q.id === id && !q.done)) return;
      S.D.mem.chores = list.map((q) => (q.id === id ? { id, done: true } : q)); S.pop(t.id, 'done', { chore: id, what: CHORES[id] }); S.candy(t.v.candy, t.id);
    },
    scored(S, t, x) {
      const sort = (f) => x.lines.some(f);
      if (sort((ln) => ln.len === 3 && (ln.dir === 'd' || ln.dir === 'a'))) this.done(S, t, 'slant');
      if (x.lines.length > 1) this.done(S, t, 'double');
      if (sort((ln) => ln.len > 3)) this.done(S, t, 'long');
      if (x.step > 1) this.done(S, t, 'strike');
      if (x.waited > 1) this.done(S, t, 'wait');
      if (x.pen && x.pen.corners) this.done(S, t, 'turn');
      if (x.pen && isCorner(S, x.pen.to)) this.done(S, t, 'corner');
    },
    stole(S, t) { S.D.mem.stolenAll = (S.D.mem.stolenAll || 0) + 1; if (S.D.mem.stolenAll > 1) this.done(S, t, 'steal'); },
    tookO(S, t, n, src) { if (src === 'strike') this.done(S, t, 'over'); },
  });
  rare({
    id: 'detentionSlip', name: 'Detention Slip', flavor: 'See me after class. (The Management)',
    values: { nth: nth(5, 4, 4, 3), bare: flag(0, 0, 1, 1) },
    text: (v) => `${every(v.nth)}square you steal: out they go, O's and all${v.bare ? ', eraser left behind' : ''}.`,
    tag: (run, v) => (run.mem.slips || 0) + '/' + v.nth,
    stole(S, t) {
      const m = S.run.mem; m.slips = (m.slips || 0) + 1;
      if (m.slips < t.v.nth) { S.pop(t.id, m.slips + '/' + t.v.nth); return; }
      m.slips = 0; S.pop(t.id, 'out'); S.destroy(B().marks(S.D, 'O'), t.id);
      if (t.v.bare) S.D.mem.bare = 1;
      S.out();
    },
  });
  rare({
    id: 'juiceBox', name: 'Juice Box', flavor: "Emergency sugar. Break glass. It's cardboard.",
    values: { candy: up(3, 5, 8, 12) },
    text: (v, run) => (run && run.mem.juiceBox ? 'Empty. It already saved you once today.' : `Once a day, when you run out of candy, stay in class with ${v.candy}.`),
    dying(S, t) {
      if (S.run.mem.juiceBox) return false;
      S.run.mem.juiceBox = 1; S.pop(t.id, 'saved'); S.candy(t.v.candy - S.run.candy, t.id);
      return true;
    },
  });
  rare({
    id: 'couponBook', name: 'Coupon Book', flavor: "Expired in 1997. Eddie doesn't check.", styles: ['long', 'double'],
    values: { every: flag(0, 1, 1, 1), five: flag(0, 0, 1, 1), threes: flag(0, 0, 0, 1) },
    text: (v) => (v.threes ? 'Every line counts as two, lines of five or more as three.' : v.five ? 'Lines of four count as two, lines of five as three.' : `Two for one: ${v.every ? 'every' : 'your longest'} line of four or more counts as two.`),
    lines(S, t, x) {
      const list = x.lines.filter((ln) => ln.dir !== 'blob' && (ln.len > 3 || t.v.threes));
      return t.v.every ? list.reduce((n, ln) => n + (t.v.five && ln.len > 4 ? 2 : 1), 0) : Math.min(1, list.length);
    },
  });
  rare({
    id: 'tutor', name: 'Tutor', flavor: 'He is an owl. He bills by the hour. The hour is midnight.',
    values: { candy: { v: [6, 5, 4, 4], dir: 'down', stack: 'one', min: 1 }, uses: uses(1, 1, 1, 1), n: xs(1, 1, 1, 2) },
    price: (run, v) => v.candy,
    text: (v) => `${often(v.uses)}, ${v.candy} candy: the best move you have loaded gains ${v.n === 1 ? 'a level' : v.n + ' levels'}.`,
    /* of the moves in what striking would do the one you have worked on most, else the rarest */
    pick(S) {
      const lines = R.worth(S.run).off; if (!lines.length) return null;
      const rare = ['steal', 'long', 'double', 'slant', 'straight'], has = R.movesIn(S.run, { step: 1, lines, cells: [] }, S.D.mem.stolen).filter((e) => e.level < R.TUNING.moveMax);
      return has.length ? has.sort((a, b) => b.level - a.level || rare.indexOf(a.move) - rare.indexOf(b.move))[0].move : null;
    },
    aim(S) { return this.pick(S) ? [{}] : []; },
    use(S, t) {
      const id = this.pick(S), run = S.run; if (!id) return;
      if (S.sim) { run.moves = Object.assign({}, run.moves, { [id]: Math.min(R.TUNING.moveMax, R.levelOf(run, id) + t.v.n) }); return; }
      R.raiseMove(run, id, t.v.n, S.ev);
    },
  });
  rare({
    id: 'highlighter', name: 'Highlighter', flavor: 'If everything is highlighted, nothing is. This is not everything.',
    values: { x: times(2, 2.5, 3, 4) },
    text: (v) => `One row and one column glow each page. Score along either for ×${v.x} press.`,
    pageStart(S) { S.D.highlight = { row: S.rng.int(S.D.size.rows), col: S.rng.int(S.D.size.cols) }; },
    xpress(S, t, x) {
      const h = S.D.highlight;
      return h && x.lines.some((ln) => (ln.dir === 'h' && ln.cells[0].r === h.row) || (ln.dir === 'v' && ln.cells[0].c === h.col)) ? t.v.x : 1;
    },
  });
  rare({
    id: 'megaphone', name: 'Megaphone', flavor: 'For announcements. The announcement is you.', styles: ['double'], order: 9,
    values: { n: xs(1, 2, 3, 5), drop: flag(0, 0, 0, 1) },
    text: (v) => (v.drop ? `Two lines or more count as ${v.n} more, and they drop a pencil.` : `Two lines or more in one blow count as ${v.n} more.`),
    /* the same line drawn twice (Infinity Sign) is not two lines: together they made every blow a Quad */
    lines: (S, t, x, n) => (n - (x.pen ? Object.values(x.pen.passes).reduce((k, p) => k + p - 1, 0) : 0) > 1 ? t.v.n : 0),
    scored(S, t, x) { if (t.v.drop && x.step === 1 && x.n > 1 && S.D.mem.loud !== S.D.turn) { S.D.mem.loud = S.D.turn; if (S.fewer(1)) S.pop(t.id, 'dropped it'); } },
  });
  rare({
    id: 'permanentMarker', name: 'Permanent Marker', flavor: 'The other one said washable.', styles: ['strike'],
    values: { ink: up(2, 3, 5, 8), blow: flag(0, 0, 0, 1) },
    text: (v, run) => `Every ${v.blow ? 'blow and every link' : 'Strike-Through link'}: +${v.ink} ink on all X's, all day.` + now(run && run.mem.marker),
    tag: (run) => plus(run.mem.marker),
    ink: (S) => S.run.mem.marker || 0,
    scored(S, t, x) { if (x.step > 1 || t.v.blow) S.run.mem.marker = (S.run.mem.marker || 0) + t.v.ink; },
  });
  rare({
    id: 'reportCard', name: 'Report Card', flavor: 'Laminated before anyone could check.',
    values: { ink: up(1, 2, 3, 4), all: flag(0, 0, 0, 1) },
    text: (v, run) => `Every gadget ${v.all ? 'or contraband ' : ''}you use: +${v.ink} ink on all your X's, all day.` + (run && run.mem.reportCard ? ` Now +${run.mem.reportCard}.` : ''),
    tag: (run) => plus(run.mem.reportCard),
    /* what works for candy counts once a fight, or a full pocket would write the grades */
    used(S, t, id) {
      const m = S.run.mem, D = S.D; if (!TRINKETS[id] && !t.v.all) return;
      if (TRINKETS[id] && TRINKETS[id].price) { if (D.mem['paid_' + id]) return; D.mem['paid_' + id] = 1; }
      m.reportCard = (m.reportCard || 0) + t.v.ink; S.pop(t.id, '+' + m.reportCard + ' ink');
    },
    ink: (S) => S.run.mem.reportCard || 0,
  });
  rare({
    id: 'dominoes', name: 'Dominoes', flavor: 'Missing the double six. Nobody has noticed.', styles: ['strike'],
    values: { n: xs(2, 3, 4, 4), pair: flag(0, 0, 0, 1) },
    text: (v) => (v.pair ? `Every link soaks ${v.n} squares. Once a fight two X's are enough.` : `Once it strikes through, every link also soaks ${v.n} squares next to it.`),
    /* not the blow itself, and never all of them: that was twenty times as much */
    afterClear(S, t, x) { if (x.step < 2) return; const to = S.thirstiest(S.around(x.cells), t.v.n); if (to.length) { S.pop(t.id); S.soak(to, 1, t.id); } },
    stuck(S, t) { if (!t.v.pair || S.D.mem.tipped) return false; S.D.mem.tipped = 1; S.loose = true; return true; },
    lineRules(S, t, o) { if (S.loose) o.pair = true; },
    scored(S) { S.loose = false; },
  });

  /* ============================================================ MYTHICAL */
  mythical({
    id: 'extraCredit', name: 'Extra Credit', flavor: 'Interest starts in June.', styles: ['double'], order: -5,
    values: { n: xs(1, 2, 3, 4), safe: flag(0, 0, 0, 1) },
    text: (v) => (v.n === 1 ? 'Load two lines with one X and write another X at once.' : `${v.n === 2 ? 'Twice' : v.n + ' times'} a turn: load two lines with one X, write another${v.safe ? ', safe' : ' at once'}.`),
    got: (S) => (S.D.mem.extra && S.D.mem.extra.turn === S.D.turn ? S.D.mem.extra.n : 0),
    perks(S, t, p) { S.had = S.loaded().map((ln) => ln.cells); if (t.v.safe && this.got(S)) p.star = t.id; },
    /* two lines that were not there before. Longer than before is not new, and one is never enough: a turn has to end */
    placed(S, t, cell) {
      const n = this.got(S), fresh = S.loaded().filter((ln) => ln.cells.includes(cell) && !(S.had || []).some((was) => was.every((c) => ln.cells.includes(c))));
      if (fresh.length < 2 || n >= t.v.n) return;
      S.D.mem.extra = { turn: S.D.turn, n: n + 1 }; S.D.placesLeft++; S.pop(t.id, 'one more', { r: cell.r, c: cell.c }); S.emit({ t: 'more', places: S.D.placesLeft - 1, src: t.id });
    },
  });
  mythical({
    id: 'skippingStone', name: 'Skipping Stone', flavor: 'It sees the water coming every time.', styles: ['long', 'angles'],
    values: { skip: up(1, 1, 2, 2, { max: 4, count: true }), overO: flag(0, 0, 0, 1), press: up(3, 6, 9, 14) },
    text: (v) => `Your lines may skip over ${v.skip} ${v.overO ? "squares, O's too" : 'empty ' + s(v.skip, 'square')}: +${v.press} press a skip.`,
    linePress: (S, t, ln) => (ln.gaps || 0) * t.v.press,
    lineRules(S, t, o) { o.skip = (o.skip || 0) + t.v.skip; o.skipO = !!t.v.overO; },
  });
  rare({
    id: 'mathTest', name: 'Math Test', flavor: 'This will be 200% of your grade.',
    values: { x: times(2, 2.5, 3, 4), calm: flag(0, 0, 0, 1) },
    text: (v) => `All your gadgets used up? Your hits count ×${v.x}${v.calm ? ', and the eraser stays down' : ''}.`,
    /* things with a price are never used up, and what is ready but has not gone off is not used yet */
    empty(S) { const D = S.D, ids = Object.keys(D.charges).filter((id) => !TRINKETS[id].price && R.count(S.run, id)); return ids.length > 0 && ids.every((id) => D.charges[id] < 1 && !D.armed[id]); },
    used(S, t) { if (!this.empty(S)) return; S.pop(t.id, '×' + t.v.x); if (t.v.calm) { S.D.mem.bare = 1; S.hush(); } },
    xpress(S, t) { return this.empty(S) ? t.v.x : 1; },
  });
  mythical({
    id: 'connectDots', name: 'Connect-the-Dots', flavor: 'It was a duck the whole time.', styles: ['double', 'long'],
    values: { size: { v: [7, 6, 5, 4], dir: 'down', stack: 'one', min: 4, fixed: true }, diag: flag(0, 0, 0, 1) },
    text: (v) => (v.diag ? `${v.size} X's that touch, even at corners, count as one line more.` : `${v.size} X's that touch, in any shape, count as one line more.`),
    lineRules(S, t, o) { o.blob = t.v.size; o.blobDiag = !!t.v.diag; },
  });
  mythical({
    id: 'principalsPhone', name: "Principal's Phone", flavor: '"...yes, all of them. Yes, even the horse."',
    values: { uses: uses(1, 1, 2, 2), out: flag(0, 1, 1, 1), keep: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + (v.keep ? 'every O goes, no writing, then one less a turn.' : v.out ? 'every O has to go and nobody writes this turn.' : 'every O on the page has to go.'),
    aim: (S, t) => (B().marks(S.D, 'O').length || (t.v.out && S.D.plan.places.length) ? [{}] : []),
    use(S, t) {
      S.destroy(B().marks(S.D, 'O'), t.id);
      if (t.v.out) S.out();
      if (t.v.keep && !S.D.mem.kept) { S.D.mem.kept = 1; S.D.foe.os = Math.max(1, S.D.foe.os - 1); }
    },
  });
  mythical({
    id: 'redPen', name: 'Red Pen', flavor: 'It only writes in judgment.',
    values: { nth: nth(12, 9, 7, 5), show: flag(0, 0, 0, 1) },
    text: (v, run) => `${every(v.nth)}O you take off the page: one knickknack, one grade up.` + (v.show && run && TRINKETS[run.mem.redNext] ? ` Next: ${TRINKETS[run.mem.redNext].name}.` : ''),
    tag: (run, v) => (run.mem.redPen || 0) + '/' + v.nth,
    pageStart(S, t) { if (t.v.show && !this.due(S).includes(S.run.mem.redNext)) this.look(S); },
    due: (S) => R.owned(S.run).filter((id) => R.grade(S.run, id) < 3),
    look(S) { const open = this.due(S); S.run.mem.redNext = open.length ? S.rng.pick(open) : null; },
    tookO(S, t, n, src) {
      const m = S.run.mem; m.redPen = (m.redPen || 0) + n; S.pop(t.id, m.redPen + '/' + t.v.nth);
      if (src !== 'strike' && src !== 'flask') this.mark(S, t);
    },
    /* not while the pen is on the paper: a blow is what it said it would be */
    scored(S, t) { this.mark(S, t); },
    mark(S, t) {
      const run = S.run, m = run.mem;
      while (m.redPen >= t.v.nth) {
        m.redPen -= t.v.nth;
        const open = S.sim ? [] : this.due(S); if (!open.length) continue;      // a copy of the page changes no grades
        const id = t.v.show && open.includes(m.redNext) ? m.redNext : S.rng.pick(open);
        R.setGrade(run, id, R.grade(run, id) + 1);
        S.pop(t.id, TRINKETS[id].name + ' ' + R.GRADES[R.grade(run, id)], { up: id }); S.emit({ t: 'trinket', id, got: 'better', grade: R.grade(run, id) });
        if (t.v.show) this.look(S);
      }
    },
  });
  uncommon({
    id: 'bleeder', name: 'Leaky Pen', flavor: 'It has ruined every shirt it ever met.', styles: ['strike'],
    values: { n: xs(2, 3, 5, 99) },
    text: (v) => `Your pen drips: ${v.n > 9 ? 'every square it runs over soaks' : v.n + ' ' + s(v.n, 'square') + ' it runs over ' + s(v.n, 'soaks', 'soak')} up one layer more.`,
    /* once a stroke. Never while the pen is down: a layer that comes through under an X is lost */
    scored(S, t, x) { S.drip = x.pen ? new Set(S.thirstiest(x.pen.run.map((i) => S.D.cells[i]), t.v.n)) : null; },
    soak: (S, t, cell) => (S.drip && S.drip.has(cell) ? 1 : 0),
    afterClear(S, t, x) { const rest = S.drip ? [...S.drip].filter((c) => !x.cells.includes(c)) : []; S.drip = null; if (rest.length) { S.pop(t.id); S.soak(rest, 1, t.id); } },
  });
  rare({
    id: 'photocopier', name: 'Photocopier', flavor: 'Warm. Humming. On your side.',
    values: { n: xs(1, 2, 3, 3), pocket: flag(0, 0, 0, 1) },
    text: (v) => (v.pocket ? `The first ${v.n} gadgets and first contraband of a fight are not used up.` : v.n === 1 ? 'The first gadget you use in a fight is not used up.' : `The first ${v.n} gadgets you use in a fight are not used up.`),
    tag: (run, v) => (run.duel && !run.duel.over ? String(Math.max(0, v.n - (run.duel.mem.copied || 0))) : null),
    gratis(S, t, id, pocket) {
      const m = S.D.mem;
      if (pocket ? !t.v.pocket || m.copiedPocket : (m.copied || 0) >= t.v.n) return false;
      if (pocket) m.copiedPocket = 1; else m.copied = (m.copied || 0) + 1;
      S.pop(t.id, 'copy'); return true;
    },
  });

  /* ============================================================ SIGNATURES */
  signature('history')({
    id: 'bicorneHat', name: 'Bicorne Hat', flavor: 'An army marches on its stomach. This one takes licorice.', target: 'cell',
    values: { candy: { v: [5, 4, 3, 3], dir: 'down', stack: 'one', min: 1 }, n: xs(2, 2, 2, 3) },
    price(run, v) { for (let n = v.candy, i = inFight(run).hats || 0; ; i--) { if (i < 1) return n; n *= 2; } },
    text: (v) => `${v.candy} candy: ${v.n === 2 ? 'two' : 'three'} X's ride in instead of yours. Every time costs double.`,
    ride: (S, t, c) => Array.from({ length: t.v.n }, (_, i) => B().at(S.D, c.r + i, c.c)),
    aim(S, t) { return S.D.placesLeft < 1 ? [] : cellsOf(B().inner(S.D).filter((c) => this.ride(S, t, c).every((q) => q && !q.margin && B().empty(q)))); },
    use(S, t, at) { S.D.mem.hats = (S.D.mem.hats || 0) + 1; this.ride(S, t, at).reverse().forEach((c) => S.addX(c, t.id)); S.D.placesLeft--; S.emit({ t: 'more', places: S.D.placesLeft, src: t.id }); },
  });
  signature('myth')({
    id: 'stolenThunder', name: 'Stolen Thunder', flavor: 'Zeus is still looking for it.', arms: true, styles: ['angles', 'show'],
    values: { uses: uses(1, 1, 1, 1), n: up(2, 3, 4, 4, { stack: 'one', fixed: true }), burn: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + (v.burn ? "your next X takes all its diagonals, O's too." : `your next X strikes ${v.n} more X's onto its diagonals.`),
    perks(S, t, p) { if (S.D.armed[t.id]) p.bolt = true; },
    placed(S, t, cell, p) {
      if (!p.bolt) return;
      const near = B().DIAG.map(([dr, dc]) => B().at(S.D, cell.r + dr, cell.c + dc)).filter((c) => c && !c.margin);
      if (t.v.burn) S.destroy(near.filter((c) => c.m === 'O'), t.id);
      S.likely(near.filter(B().empty), t.v.n).forEach((c) => S.addX(c, t.id));
    },
  });
  signature('biology')({
    id: 'beanstalk', name: 'Beanstalk', flavor: 'Traded the family cow for it. Worth it.', styles: ['long'],
    values: { push: flag(0, 1, 1, 1), ends: xs(1, 1, 2, 2), pairs: flag(0, 0, 0, 1) },
    text: (v) => (v.pairs ? "Every turn, lines and pairs of X's grow 1 X at each end." : `Every turn a line waits, it grows 1 X ${v.ends > 1 ? 'at each end' : 'longer'}.${v.push && v.ends < 2 ? " O's make way." : ''}`),
    /* the squares just past the ends of a run */
    past(S, t, ln) {
      if (ln.dir === 'blob') return [];
      const ends = [];
      if (ln.ring) { const n = ln.ring.length, a = ln.ring.indexOf(ln.cells[0]), b = ln.ring.indexOf(ln.cells[ln.cells.length - 1]); if (!ln.full) ends.push(ln.ring[ln.closed ? (a - 1 + n) % n : a - 1], ln.ring[ln.closed ? (b + 1) % n : b + 1]); } else { const run = S.along(ln, 1), at = ln.cells.map((c) => run.indexOf(c)).filter((i) => i >= 0); ends.push(run[Math.min(...at) - 1], run[Math.max(...at) + 1]); }
      return [...new Set(ends)].filter((c) => c && (holds(S, c) || (t.v.push && c.m === 'O' && !R.solid(c) && !S.D.gravity)));
    },
    grow(S, t) {
      const D = S.D;
      let lines = D.since && D.since < D.turn ? S.loaded() : [];
      if (!lines.length && t.v.pairs && D.turn > 1) {
        const line = ([dr, dc], i) => B().inner(D).map((a) => { const b = B().at(D, a.r + dr, a.c + dc); return a.m === 'X' && b && !b.margin && b.m === 'X' ? { cells: [a, b], len: 2, dir: 'hvda'[i] } : null; });
        lines = [[0, 1], [1, 0], [1, 1], [1, -1]].flatMap(line).filter(Boolean).map((ln) => ({ ln, w: Math.max(0, ...this.past(S, t, ln).map((c) => S.worth(c, 'X'))) })).sort((a, b) => b.w - a.w).map((o) => o.ln);
      }
      const ln = lines.slice().sort((a, b) => b.len - a.len).find((q) => this.past(S, t, q).length);
      if (!ln) return;
      S.likely(this.past(S, t, ln), t.v.ends).forEach((c) => { if (c.m === 'O') S.destroy([c], t.id); S.addX(c, t.id); });
    },
  });
  signature('physics')({
    id: 'newtonsApple', name: "Newton's Cradle", flavor: 'Click. Click. Click. Click. Click.', styles: ['strike'],
    values: { x: times(1.3, 1.4, 1.5, 1.5), out: flag(0, 0, 0, 1) },
    text: (v) => (v.out ? `Every link swings ×${v.x} harder. The blow knocks out one more X.` : `Every link of a Strike-Through swings ×${v.x} harder than the last.`),
    xpress: (S, t, x) => (x.step > 1 ? Math.round(R.power(t.v.x, Math.min(12, x.step - 1)) * 100) / 100 : 1),
    afterClear(S, t, x) {
      if (!t.v.out || x.step > 1) return;
      const ends = new Set();
      x.lines.forEach((ln) => {
        const a = ln.cells[0], b = ln.cells[ln.cells.length - 1], dr = Math.sign(b.r - a.r), dc = Math.sign(b.c - a.c);
        if (ln.dir !== 'blob' && !ln.ring) [B().at(S.D, a.r - dr, a.c - dc), B().at(S.D, b.r + dr, b.c + dc)].forEach((c) => { if (B().empty(c)) ends.add(c); });
      });
      S.likely([...ends], 1).forEach((c) => S.addX(c, t.id));
    },
  });
  signature('chemistry')({
    id: 'flask', name: "Philosopher's Flask", flavor: 'Turns lead into gold and gold into detention.',
    values: { n: xs(1, 1, 2, 2), under: flag(0, 1, 1, 1), acid: flag(0, 0, 0, 1) },
    text: (v) => (v.acid ? `Strokes turn ${v.n} O's beside and all under them into X's. Touching O's go.` : v.under ? `Your stroke turns ${v.n} ${s(v.n, 'O', "O's")} beside it, and all under it, into X's.` : `When you strike, ${v.n} O next to your line turns into an X.`),
    sweep(S, t, p) {
      const m = S.D.mem, seen = new Set(), os = [], line = p.cells.filter((c) => !c.margin);
      line.forEach((c) => B().near(S.D, c).forEach((q) => { if (q.m === 'O' && !seen.has(q) && !line.includes(q) && !p.run.includes(q)) { seen.add(q); os.push({ c: q, w: S.worth(q, 'X') }); } }));
      const beside = os.sort((a, b) => b.w - a.w).slice(0, Math.max(0, t.v.n - (m.flask || 0))).map((o) => o.c), all = beside.concat(t.v.under ? p.run.filter((c) => c.m === 'O') : []);
      if (!all.length) return;
      m.flask = (m.flask || 0) + beside.length;
      const gold = S.flip(all, 'X', t.id);
      if (t.v.acid) S.destroy([...new Set(gold.flatMap((c) => B().near(S.D, c)))].filter((c) => c.m === 'O' && !p.run.includes(c)), t.id);
    },
    scored(S, t, x) { if (x.step === 1) S.D.mem.flask = 0; },
  });
  signature('math')({
    id: 'infinitySign', name: 'Infinity Sign', flavor: 'An eight that finally lay down.', styles: ['double', 'long'],
    values: { passes: xs(2, 2, 3, 4), every: flag(0, 1, 1, 1) },
    text: (v) => (v.passes > 2 ? `Draw a line up to ${v.passes} times: every pass counts as a line.` : v.every ? 'Draw lines back and forth: every way back counts as a line.' : 'Draw one line back and forth: the way back counts as a line.'),
    penRules(S, t, o) { o.passes = Math.max(o.passes, t.v.passes); o.every = !!t.v.every; },
    lines: (S, t, x) => (x.pen ? Object.values(x.pen.passes).reduce((n, k) => n + k - 1, 0) : 0),
  });
  signature('art')({
    id: 'mastersBrush', name: "Master's Brush", flavor: "It's not vandalism if it's framed.", target: 'o',
    values: { uses: uses(1, 2, 3, 4), wet: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + (v.wet ? 'an O becomes your X, and its square soaks deeper.' : 'paint over an O. Now it is your X.'),
    aim: (S) => cellsOf(B().marks(S.D, 'O')),
    use(S, t, at) { const c = S.at(at); S.flip([c], 'X', t.id); if (t.v.wet) S.stain([c], 1); },
  });
  signature('music')({
    id: 'metronome', name: 'Metronome', flavor: 'It has never once been wrong and it wants you to know.', styles: ['long'],
    values: { x: times(2, 2.5, 3, 3.5), late: flag(0, 0, 0, 1) },
    text: (v) => `Let a line wait ${v.late ? 'three turns or more' : 'exactly three turns'}, then strike: ×${v.x}.`,
    /* 3, 2, 1, HIT */
    tag(run, v) { const D = run.duel, n = D && !D.over && D.since ? D.turn - D.since : -1; return n < 0 ? null : n < 3 ? String(3 - n) : n === 3 || v.late ? 'HIT' : null; },
    xpress: (S, t, x) => (x.waited === 3 || (t.v.late && x.waited > 3) ? t.v.x : 1),
  });
  signature('gym')({
    id: 'dodgeball', name: 'Dodgeball', flavor: 'The glasses belonged to somebody who did not dodge.',
    values: { uses: uses(1, 1, 1, 1), x: times(2.5, 3, 3.5, 4), all: flag(0, 0, 0, 1) },
    text: (v) => (v.all ? `Throw the page: all X's and O's hit as one, ×${v.x}. 3 hearts.` : `Throw the page: all X's hit as one line, ×${v.x}. Costs 3 hearts.`),
    aim: (S) => (S.run.hearts > 3 && !S.D.standing && B().marks(S.D, 'X').length > 2 ? [{}] : []),
    /* the O's are gone before it lands, or fly along. Whoever is knocked out by it hits nobody back */
    use(S, t) {
      const os = B().marks(S.D, 'O'); if (t.v.all) S.flip(os, 'X', t.id); else S.destroy(os, t.id);
      S.heave(); if (S.D.foe.hp > 0) S.hurt(3, t.id);
    },
    xpress: (S, t, x) => (x.thrown ? t.v.x : 1),
  });
  signature('lunch')({
    id: 'mysteryMeat', name: 'Mystery Meat', flavor: 'Do not ask. She will tell you.', order: -9,
    values: { n: xs(1, 1, 2, 2), grade: up(1, 2, 2, 3) },
    text: (v) => `Every fight she serves you ${v.n} ${s(v.n, 'gadget')} you do not own, at ${R.GRADES[v.grade]}.`,
    pageStart(S, t) {
      const pool = 'magnet seatingChart fork compass eraser mastersBrush principalsPhone stolenThunder ctrlV'.split(' ').filter((id) => TRINKETS[id] && TRINKETS[id].kind === 'gadget' && !R.copies(S.run, id) && !R.gone(id));
      S.rng.shuffle(pool).slice(0, t.v.n).forEach((id) => { S.ghost(id, t.v.grade); S.pop(t.id, TRINKETS[id].name, { ghost: id }); });
    },
  });
  signature('geography')({
    id: 'pangaea', name: 'Pangaea', flavor: 'It was all one desk once.', styles: ['angles', 'double'],
    values: { press: up(4, 7, 10, 14), both: flag(0, 0, 0, 1) },
    text: (v) => (v.both ? `No edges: lines across get +${v.press} press. The pen marks both ends.` : `The page has no edges: a line across the edge gets +${v.press} press.`),
    lineRules(S, t, o) { o.wrap = true; },
    linePress: (S, t, ln) => (ln.over ? t.v.press : 0),
    pulled(S, t, p) { if (!t.v.both || !p.way) return; const c = p.ring ? p.run.find((q) => !p.cells.includes(q)) : p.run[0]; if (c && holds(S, c)) S.addX(c, t.id); },
  });
  signature('astronomy')({
    id: 'pocketVoid', name: 'Pocket Void', flavor: 'Lint, a button, the end of light, your other X.',
    values: { n: up(1, 1, 1, 2, { count: true }), safe: flag(0, 1, 1, 1), ink: up(20, 30, 50, 70) },
    text: (v) => `An X they take ${v.n > 1 ? 'gives you two' : 'is yours again'} next turn, ${v.safe ? 'safe, ' : ''}+${v.ink} ink.`,
    tag: (run) => (inFight(run).pocket ? String(inFight(run).pocket) : null),
    lostX(S, t, n) { S.D.mem.pocket = (S.D.mem.pocket || 0) + n * t.v.n; S.pop(t.id, String(S.D.mem.pocket)); },
    turnStart(S, t) { const m = S.D.mem, n = Math.min(2, m.pocket || 0); m.void = n; if (n) { m.pocket -= n; S.D.placesLeft += n; S.pop(t.id, '+' + n + ' X'); } },
    perks(S, t, p) { if (!S.D.mem.void) return; if (t.v.safe) p.star = p.star || t.id; if (!p.kind) p.kind = 'void'; },
    placed(S) { if (S.D.mem.void) S.D.mem.void--; },
    ink: (S, t, cell) => (cell.kind === 'void' ? t.v.ink : 0),
  });
  signature('literature')({
    id: 'ravenQuill', name: "Raven's Quill", flavor: 'It writes one word. You know the word.', styles: ['strike', 'thief'],
    values: { stain: { v: [3, 3, 2, 1], dir: 'down', stack: 'one', min: 1, fixed: true }, ink: up(4, 6, 8, 10) },
    text: (v) => `They never ${v.stain < 2 ? 'touch squares you have scored on' : `write on squares soaked ${v.stain} deep`}. Every layer: +${v.ink} ink.`,
    ink: (S, t, cell) => cell.stain * t.v.ink,
    oBanned: (S, t, cell) => cell.stain >= t.v.stain,
    rubbed: (S, t, cell) => t.v.stain < 2 && cell.stain >= 1,
  });
  signature('drama')({
    id: 'twoFaces', name: 'Two-Faced Mask', flavor: 'One is smiling. Neither means it.',
    values: { turns: xs(1, 2, 3, 99), most: xs(2, 3, 3, 4) },
    text: (v) => `After a bite, O's count as X's ${v.turns === 1 ? 'next turn' : v.turns > 9 ? 'all fight' : `for ${v.turns} turns`}, ${v.most} lines at most.`,
    tag(run) { const D = run.duel, n = D && !D.over ? (inFight(run).mask || 0) - D.turn + 1 : 0; return n > 0 ? (n > 9 ? 'on' : String(n)) : null; },
    lineRules(S, t, o) { if (S.D.turn <= (S.D.mem.mask || 0)) { o.wild = true; o.most = t.v.most; } },
    bitten(S, t) { S.D.mem.mask = S.D.turn + t.v.turns; S.pop(t.id, 'two-faced'); },
  });
  signature('computers')({
    id: 'ctrlV', name: 'CTRL+V', flavor: 'Technically a citation.',
    values: { uses: uses(1, 1, 2, 2), safe: flag(0, 1, 1, 1), wet: flag(0, 0, 0, 1) },
    text: (v) => perFight(v.uses) + `the X's of your last blow are back${v.wet ? ', safe, wetter' : v.safe ? ', safe' : ''}.`,
    aim(S) { return (S.D.mem.last || []).some((i) => B().empty(S.D.cells[i])) ? [{}] : []; },
    use(S, t) { const back = S.D.mem.last.map((i) => S.D.cells[i]).filter(B().empty); back.forEach((c) => S.addX(c, t.id, { star: t.v.safe ? t.id : false })); if (t.v.wet) S.stain(back, 1); },
    scored(S, t, x) { if (x.step === 1) S.D.mem.last = x.cells.map((c) => S.D.cells.indexOf(c)); },
  });
  signature('principal')({
    id: 'skeletonKey', name: 'Skeleton Key', flavor: 'Opens every door in the building. Including that one.',
    values: { uses: up(1, 2, 3, 4, { count: true }), half: flag(0, 0, 0, 1) },
    text: (v) => (v.half ? `Every gadget works ${v.uses} more times a fight, and prices are halved.` : `Every gadget works ${v.uses} more ${s(v.uses, 'time')} in every fight.`),
  });

  /* ============================================================ STICKERS */
  /* One after each of the first three bosses, on a square you choose, for the rest of the day. They belong to the paper: marks
     come and go, a sticker stays. What each one does is in duel.js, next to the rule it bends. */
  R.STICKERS = {};
  /* what is written on them stands in words.js, like everything else that can be read */
  Object.keys(((R.WORDS || {}).stickers) || {}).forEach((id) => { const w = R.WORDS.stickers[id]; R.STICKERS[id] = { id, name: w.name, text: R.WORDS.put(w.text, w.n), flavor: w.flavor }; });

  /* ============================================================ BUILDS */
  /* What goes with what. The first card of a pick leans toward a build you have started, the locker offers three different
     beginnings, and tools/sim.js --builds plays a few hundred days on purpose with each. A trinket can be in more than one. */
  R.BUILDS = {
    soak: { name: 'Soaked through', ids: ['ballpoint', 'inkwell', 'bleeder', 'ravenQuill', 'permanentMarker', 'highlighter'] },
    chain: { name: 'Chain reaction', ids: ['carbon', 'dominoes', 'laminator', 'bleeder', 'ballpoint', 'newtonsApple', 'pocketVoid', 'flask', 'gluestick'] },
    combo: { name: 'Two birds', ids: ['megaphone', 'dominoes', 'connectDots', 'stamp', 'cheatSheet', 'mirrorTape', 'magnet'] },
    long: { name: 'Coloring outside the lines', ids: ['compass', 'ruler', 'fork', 'skippingStone', 'fountainPen', 'straightedge', 'sash'] },
    crowd: { name: 'More X', ids: ['seatingChart', 'cheatSheet', 'mirrorTape', 'stamp', 'fountainPen', 'extraCredit', 'beanstalk', 'stolenThunder', 'bicorneHat'] },
    sweets: { name: 'Sweet tooth', ids: ['lunchMoney', 'allowance', 'apple', 'looseChange', 'piggyBank', 'candyWrapper', 'juiceBox', 'gum', 'toothFairy', 'whoopee'] },
    kit: { name: 'Pencil case', ids: ['fork', 'eraser', 'magnet', 'compass', 'candycane', 'ruler', 'principalsPhone', 'mastersBrush', 'dodgeball', 'pangaea', 'ctrlV', 'bicorneHat', 'stolenThunder', 'beanstalk', 'skeletonKey'] },
    turncoat: { name: 'In their head', ids: ['chalkDust', 'studyGuide', 'eraser', 'firecracker', 'flask', 'mastersBrush', 'twoFaces', 'dodgeball', 'principalsPhone', 'ravenQuill'] },
    grades: { name: 'Teacher\'s pet', ids: ['reportCard', 'mathQuiz', 'mathTest', 'redPen', 'tutor', 'studentId', 'couponBook', 'vendingKey'] },
    opener: { name: 'Strong start', ids: ['warmup', 'goldChart', 'photocopier', 'ctrlV', 'metronome', 'infinitySign', 'stopwatch'] },
    /* only ink: a good thing to add to any of the others, and no way to get through a day. Rewards never lean here. */
    ink: { name: 'Heavy hand', support: true, ids: ['sharpener', 'cornerTabs', 'bullseye', 'paperclip', 'stickerStar', 'candycane', 'permanentMarker', 'mathTest', 'inkwell'] },
  };
  /* What the first pick of the day is drawn from: the commons, by style, three different beginnings. No Gum: at full hearts it does nothing. */
  R.LOCKER = {
    strike: ['warmup', 'inkwell', 'ballpoint'], double: ['paperclip', 'straightedge'], long: ['ruler', 'sharpener'], angles: ['sash', 'cornerTabs', 'bullseye'],
    thief: ['chalkDust', 'firecracker'], show: ['magnet', 'seatingChart'], sweet: ['apple', 'looseChange', 'candyWrapper'], sore: ['whoopee', 'ribbon'],
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
