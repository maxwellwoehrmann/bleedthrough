/* BLEEDTHROUGH — the six moves and the eight styles. Names and sentences are in words.js, here is what they are worth.

   MOVES are the poker hands of this game: every hit is made of them, each has a level (run.moves, 1 to T.moveMax) and a cheat sheet
   raises it by one. What a move is worth at level 1 the page pays anyway (tuning.js: ink, linePress, chainPress), except a Steal: that is `base`.
   Every level after the first adds `ink` and `press` for each time the move is in the hit; half a press is a press at every other level. The
   rarer a move, the more a level is worth. Set so that two levels of what you play most are worth about as much as a grade on the
   best thing you carry (Study Hall gives one or the other, T.learn): a fifth more damage, early in the day a good deal more.
     R.moveAt(id, level)    -> { ink, press, say }   what a move of that level brings to a hit, and the same in a few words ('+10 ink, +2 press')
     R.moveStep(id, from, to) -> { was, now }        both in the same words, for a sheet or a book
     R.movesIn(run, x, n)   -> [{ move, level, n, ink?, press?, label }]   the tally entries for one hit x = {step, lines, cells}; n = how many of
                               their pencilled squares were taken since the last one. Pure: whoever counts a hit adds them up
   STYLES are eight ways to look at the same page. Everything you can own belongs to one or two of them:
     R.stylesOf(id, kind)   -> ['strike', 'double']
     R.fits(run, id)        -> { styles, with: [what you carry that goes with it], score: 0..3 }                                       */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const W = R.WORDS || { put: (s) => s };
  /* the table with its words: { id, name, text, flavor, ... } */
  R.worded = (table, key) => { Object.keys(table).forEach((id) => { const w = (W[key] || {})[id] || {}; Object.assign(table[id], { id, name: w.name || id, text: W.put(w.text || '', Object.assign({}, w.n, table[id].n)), flavor: w.flavor || '' }); }); return table; };

  R.MOVES = R.worded({
    straight: { styles: ['double', 'strike'], ink: 8, press: 0.34 },
    slant: { styles: ['angles'], ink: 8, press: 1 },
    long: { styles: ['long'], ink: 12, press: 1.5 },
    double: { styles: ['double'], ink: 8, press: 1 },
    strike: { styles: ['strike'], ink: 6, press: 1 },
    steal: { styles: ['thief'], ink: 0, press: 1, base: { ink: 10, press: 0 } },
  }, 'moves');
  ['sheet', 'hand'].forEach((k) => Object.keys(R.MOVES).forEach((id) => { R.MOVES[id][k] = ((W.moves || {})[id] || {})[k] || ''; }));

  const levelOf = (run, id) => (run && run.moves && run.moves[id]) || 1;
  /* '+16 ink, +1 press'. beside: another one of these, so that two numbers that stand next to each other are counted in the same things */
  const words = (v, beside) => ['ink', 'press'].filter((k) => v[k] || (beside && beside[k])).map((k) => `+${v[k]} ${k}`).join(', ') || '+0 ink';
  function moveAt(id, level) {
    const m = R.MOVES[id], k = Math.max(0, (level || 1) - 1), b = m.base || { ink: 0, press: 0 }, ink = b.ink + m.ink * k, press = b.press + Math.floor(m.press * k);
    return { ink, press, say: words({ ink, press }) };
  }
  /* before and after, for whoever prints both: { was: '+8 ink, +0 press', now: '+24 ink, +1 press' } */
  function moveStep(id, from, to) { const a = moveAt(id, from), b = moveAt(id, to); return { was: words(a, b), now: words(b, a) }; }
  /* which moves are in a hit, and how often each */
  function sorts(x, stolen) {
    const n = { straight: 0, slant: 0, long: 0, double: 0, strike: 0, steal: stolen || 0 };
    /* a square of four or a heap is no line of its own kind, it only makes the Double. The page that is thrown is a Long One */
    x.lines.forEach((ln) => { if (ln.dir === 'blob') n.long += x.thrown ? 1 : 0; else if (ln.len > 3) n.long++; else if (ln.dir === 'd' || ln.dir === 'a' || ln.dir === 'z') n.slant++; else n.straight++; });
    n.double = Math.max(0, (x.n || x.lines.length) - 1);
    n.strike = x.step > 1 ? 1 : 0;
    return n;
  }
  function movesIn(run, x, stolen) {
    const n = sorts(x, stolen), out = [];
    for (const id in n) {
      if (n[id] < 1) continue;
      const level = levelOf(run, id), v = moveAt(id, level), e = { move: id, level, n: n[id], label: R.MOVES[id].name };
      if (v.ink) e.ink = v.ink * n[id];
      if (v.press) e.press = v.press * n[id];
      out.push(e);
    }
    return out;
  }

  /* ============================================================ the eight styles */
  R.STYLES = R.worded({ strike: {}, double: {}, long: {}, angles: {}, thief: {}, show: {}, sweet: {}, sore: {} }, 'styles');
  /* What belongs where, for everything that does not say so itself (`styles` on the thing always wins). First the style it is for. */
  const BELONGS = {
    strike: 'wetSpot',
    double: 'rainbow unicorn',
    long: 'highlighter goldStar',
    angles: 'dino',
    thief: 'chalkDust firecracker eraser studyGuide detentionSlip redPen principalsPhone flask mastersBrush skunk',
    show: 'magnet seatingChart mathQuiz reportCard mathTest photocopier ctrlV mysteryMeat skeletonKey',
    sweet: 'apple looseChange candyWrapper allowance lunchMoney candycane vendingKey piggyBank tutor bicorneHat studentId smiley',
    sore: 'whoopee gum ribbon toothFairy stopwatch bandaid twoFaces dodgeball pocketVoid juiceBox cupcake',
  }, ALSO = {
    juiceBox: 'show', cupcake: 'sweet', dino: 'double',
    firecracker: 'strike', eraser: 'show', principalsPhone: 'show', flask: 'long', mastersBrush: 'show', magnet: 'double', seatingChart: 'thief', ctrlV: 'strike', apple: 'long', looseChange: 'double', lunchMoney: 'thief', candycane: 'show', vendingKey: 'show', tutor: 'show', bicorneHat: 'show', ribbon: 'strike', toothFairy: 'sweet', twoFaces: 'thief', dodgeball: 'show', pocketVoid: 'long',
  }, home = Object.create(null);
  for (const k in BELONGS) BELONGS[k].split(' ').forEach((id) => { home[id] = [k].concat(ALSO[id] || []); });
  const things = (kind) => ({ trinket: R.TRINKETS, trophy: R.TRINKETS, sticker: R.STICKERS, contraband: R.CONTRABAND, sheet: R.MOVES, move: R.MOVES, kit: R.KITS }[kind]);
  /* kind only matters for a name that two kinds of things share */
  const own = (table, id) => (table && typeof id === 'string' && Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null);
  function thing(id, kind) {
    if (kind) return own(things(kind), id);
    for (const k of ['trinket', 'contraband', 'sticker', 'move', 'kit']) { const t = own(things(k), id); if (t) return t; }
    return null;
  }
  const stylesOf = (id, kind) => { const t = thing(id, kind); return (t && t.styles) || (t && home[id]) || []; };
  /* how many things of each style you carry */
  function builds(run) { const out = {}; for (const k in R.STYLES) out[k] = run.trinkets.filter((id) => stylesOf(id, 'trinket').includes(k)).length; return out; }

  /* How well it goes with what you carry: everything of yours that shares a style with it, your kit and a move you have worked on count one
     each, and something you own already always fits, because it melts. */
  function fits(run, id, kind) {
    const styles = stylesOf(id, kind), share = (list) => list.some((s) => styles.includes(s));
    const mates = R.owned(run).filter((q) => q !== id && share(stylesOf(q, 'trinket')));
    const extra = share((R.KITS[run.kit] || { styles: [] }).styles) ? 1 : 0, raised = Object.keys(R.MOVES).some((m) => m !== id && levelOf(run, m) > 2 && share(R.MOVES[m].styles)) ? 1 : 0;
    return { styles: styles.slice(), with: mates, score: R.TRINKETS[id] && R.copies(run, id) ? 3 : Math.min(3, mates.length + extra + raised) };
  }

  Object.assign(R, { moveAt, moveStep, movesIn, levelOf, stylesOf, fits, thing, builds });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
