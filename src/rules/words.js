/* TIC TAC GO: everything a player reads that nobody says out loud. What people say is in voices.js. What a knickknack, a mark, something from home, something in a pocket or somebody's trick does stands right next to the code that does it
   (knacks-*.js, trophies.js, marks.js, kits.js, subjects*.js, detention.js), so that the two never part.

   R.WORDS.<table>[id] = { name, text, flavor, ... }: text is the rule, one line, exact and nothing else; flavor is the joke, one line, short.
   Numbers stand in braces, because they belong to the rules: {candy}, or {hearts:heart} for "1 heart" and "6 hearts" (candy is always candy).
     R.WORDS.fill(R.WORDS.honors.hearts, 'text', { n: 4 })      a line with its numbers          R.WORDS.put('Costs {n} candy', { n: 4 })      any other string

     hearts candy           the two things you count
     glossary               every word that means something of its own in here. R.WORDS.known(text): the words of a sentence that can be touched
     plain                  the second sentence on a card: how you use it. R.WORDS.plainOf(id, kind). For HOLD and long lines it stands in knacks-hold.js
     gain                   R.WORDS.gain(old sentence, new sentence): what one more grade changes, for the card
     diff                   R.WORDS.diff(old sentence, new sentence): both in one, as somebody corrects it with a red pen: {text, was: [the words that go], now: [the words that are new]}
     help                   "how you play", five lines
     hud calls fight tips   the few words of a fight: in the panel under the page, in the big moments, beside a finger, on the strip that explains something
     opened                 what a boss has given back to the school
     bring                  what do you bring? (the things themselves are in kits.js, and so is what fits in a pocket)
     stops pays map margins people         the note in your hand: where you can go, what it pays, how big the pages are, what somebody has written in the margin, who sits there
     events why             the hallway: every choice and every way it can end
     desk tape shop study   what lies on your desk, Eddie's stall, Study Hall
     paper                  what is printed on a hall pass
     remarks                what the red pen says about it on the report card
     honors feats           the ladder and the gold stars

   House rules. These words mean something and are used for nothing else: page, line, lit, GO!, HOLD, INK, PRESS, stroke, chain, damp, soaked, fully soaked, dizzy, red pencil, mark, special mark, pencil case, knickknack, gadget, contraband, hearts, candy.
     soaked          a stroke has run over that square. Once is damp, twice is fully soaked, and more does not go in. So "soaks" is always once, and "fully soaks" is all of it
     next to         all eight squares around it
     they hit you    three O's in a row have. Whatever else costs hearts says so itself
     changes sides   an X is an O from now on, or an O an X
   GO!, HOLD, INK and PRESS are always written like that. First when it happens, then a colon, then what you get: "GO! without a HOLD: +1 PRESS." A digit is a number that changes with the grade, everything else is
   written out. "All day" is until the day is over. One exclamation mark, and it belongs to GO! (people who shout, shout in voices.js). No dashes, no brackets, nobody explains a joke, and nothing is waiting, has opinions or looks back at you unless there is
   a picture in which it does. tests/words.js reads all of it.
   Loads in bun and in the browser, touches nothing. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const W = (R.WORDS = {});

  W.put = (s, v) => String(s).replace(/\{(\w+)(?::(\w+))?\}/g, (all, k, one) => (!v || v[k] === undefined ? all : one ? v[k] + ' ' + one + (+v[k] === 1 ? '' : one.length < 2 ? "'s" : 's') : v[k]));
  W.fill = (o, key, v) => W.put(o[key], Object.assign({}, o.n, v));
  /* straight quotes in the tables, curly ones on paper */
  W.curly = (s) => String(s).replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/(^|[\s(\u201c])'/g, '$1\u2018').replace(/'/g, '\u2019');

  /* ============================================================ the two things you count */
  W.hearts = { name: 'Hearts', text: "Hearts keep you in school. Three O's in a row cost some, and so does a full page. At zero you are expelled." };
  W.candy = { name: 'Candy', text: 'Candy is money. Eddie takes nothing else.', flavor: 'It will not save your life. It will buy the thing that does.' };

  /* ============================================================ the glossary
     say: one or two sentences for somebody who is ten. words: how it stands on a card, up to four words in a row, in small letters unless it is always written large (PRESS is PRESS, and "press" is only a word).
     All of them can be touched. key: what a knickknack can be about. Each of those is lettered in a way of its own, wherever it stands (BT.Keys), so that somebody who looks for more of the same finds it at a glance, and two knickknacks
     that share one do something together under a strip of tape (synergy.js). quiet: it looks like any other word. The rest is underlined. unlisted: it can be touched in a text, but the book does not list it, because everybody knows it after the first page */
  W.glossary = {
    fully: { name: 'Fully soaked', key: 'soak', words: ['fully soaked', 'fully soaks', 'fully soak'], say: 'As wet as paper gets. An X here has 30 INK, and it adds 2 PRESS.' },
    damp: { name: 'Damp', key: 'soak', words: ['damp'], say: 'Soaked once. An X here has 20 INK. Once more, and the square is fully soaked.' },
    soaked: { name: 'Soaked', key: 'soak', words: ['soaked', 'soaks', 'soak'], say: 'An X on wet paper hits harder. Soaked once is damp, soaked twice is fully soaked. More does not go in.' },
    press: { name: 'PRESS', key: 'press', words: ['PRESS'], say: 'What your INK is multiplied by. Three in a row is 1, four 3, five 6, six 10, seven 15. All your lines are added up.' },
    ink: { name: 'INK', key: 'ink', words: ['INK', 'ink'], say: 'Ten for every X that goes off, and it counts once, however many lines it is in. More on soaked paper.' },
    lit: { name: 'Lit', key: 'lit', words: ['lit', 'light', 'lights'], say: "Three X's in a row light up. What is lit waits until you press GO!" },
    hold: { name: 'HOLD', key: 'hold', words: ['HOLD', 'HOLDs', 'holding'], say: 'What is lit stays lit, but now it is their turn, and they pay attention. After that you write one more X.' },
    go: { name: 'GO!', key: 'go', words: ['GO'], say: 'Everything lit goes off at once: INK × PRESS. They are too dizzy to write in that turn. It never costs you your X.' },
    chain: { name: 'Chain', words: ['chain', 'chains'], say: 'What comes back and is three in a row goes off again by itself. Every time with 1 PRESS more.' },
    stroke: { name: 'Stroke', words: ['stroke', 'strokes'], say: "GO! runs along the whole row, from edge to edge. It washes their O's away, and it soaks every square." },
    dizzy: { name: 'Dizzy', words: ['dizzy', 'reeling'], say: 'Whoever you hit writes nothing in that turn. Never twice in a row: the second time only the red pencil falls.' },
    red: { name: 'Red pencil', words: ['red pencil', 'red pencils'], say: 'Here they make it three in a row next. Write there first, or GO! If there is no red pencil, nobody hits you.' },
    theirs: { name: "Three O's", unlisted: true, key: 'theirs', words: ["three o's"], say: "Three O's in a row hit you, and that costs hearts. A red pencil shows you the square a turn before." },
    os: { name: 'O', unlisted: true, key: 'theirs', words: ['o', "o's"], say: "Theirs. Three in a row hit you. The stroke of a GO! washes away every O in its way." },
    extra: { name: 'Extra X', key: 'extra', words: ['extra x', "extra x's"], say: 'An X that writes itself. The one a turn that is yours, you still have.' },
    surprise: { name: 'Surprise mark', words: ['surprise mark'], say: 'A special mark. Which one? You will see when you have it.' },
    special: { name: 'Special mark', words: ['special mark', 'special marks'], say: 'An X that can do something. It lies in your pencil case between the plain ones, and you see it coming.' },
    plain: { name: 'Plain X', words: ['plain x', "plain x's"], say: '10 INK. That is all it does, and it does it well.' },
    gadget: { name: 'Gadget', words: ['gadget', 'gadgets'], say: 'It does nothing by itself. Tap it when you want it.' },
    contraband: { name: 'Contraband', words: ['contraband'], say: 'Not allowed in school. It hides in your pocket, works once, and then it is gone.' },
    pencilcase: { name: 'Pencil case', words: ['pencil case'], say: 'Your marks are in it, eight of them. You write them one after the other, and you see which one comes next.' },
    slanted: { name: 'Slanted', words: ['slanted'], say: 'From corner to corner, like a slide.' },
    beside: { name: 'Next to', quiet: true, words: ['next to'], say: 'All eight squares around it, the slanted ones too.' },
    knickknack: { name: 'Knickknack', quiet: true, words: ['knickknack', 'knickknacks'], say: 'A thing for your bag. It works in every fight, all day. Detention, bosses and Eddie have them.' },
    line: { name: 'Line', key: 'line', words: ['line', 'lines'], say: "Three X's in a row or more: across, down or slanted. However long it is, it is one line." },
    page: { name: 'Page', quiet: true, words: ['page'], say: 'It stays until the fight is over. When every square is full and nothing is lit it is turned, and that costs hearts.' },
    grade: { name: 'Grade', quiet: true, words: ['grade'], say: 'C, B, A, A+. The better the grade, the more it does. Two of the same thing melt into one, a grade better.' },
    hearts: { name: W.hearts.name, key: 'hearts', words: ['heart', 'hearts'], say: W.hearts.text },
    candy: { name: W.candy.name, key: 'candy', words: ['candy'], say: W.candy.text },
  };
  /* The words of a sentence that can be touched: [{id, key, from, to, loud}], counted in words between blanks. The longest one wins, what belongs together is one piece. A word that is lettered in its own way is that every time it
     stands there, any other only once. key: how it is lettered. loud: it is not lettered, but underlined */
  const WORD = {}, rank = Object.keys(W.glossary); rank.forEach((id) => W.glossary[id].words.forEach((w) => { WORD[w] = id; }));
  W.known = (text) => {
    const list = String(text).replace(/[\u2018\u2019]/g, "'").split(/\s+/).filter(Boolean), bare = list.map((w) => w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '')), ends = (i) => /[.:?!,]$/.test(list[i]), out = [];
    for (let i = 0; i < list.length; i++) for (let n = 4; n; n--) {
      const to = i + n - 1; if (to >= list.length || bare.slice(i, to).some((_, k) => ends(i + k))) continue; const s = bare.slice(i, to + 1).join(' '), id = WORD[s] || WORD[s.toLowerCase()]; if (!id) continue;
      const key = W.glossary[id].key || null, old = out.filter((q) => q.id === id).pop(); if (!old || (key && i - old.to > 1)) out.push({ id, key, from: i, to }); else if (i - old.to < 3 && !list.slice(old.to, i).some((w) => /[.:?!]$/.test(w))) old.to = to; i = to; break;
    }
    /* num: the word right before it is a number of it, +20 INK: that one has its color */
    out.forEach((q) => { q.loud = !q.key && !W.glossary[q.id].quiet; if (q.key && q.from && /^[+\u00d7]?\d+$/.test(list[q.from - 1])) q.num = q.from - 1; }); return out;
  };

  /* ============================================================ the second sentence on a card: how you use it. The rule above it says what it does, so this one never says it again. One thing, at most 70 letters.
     The ones for HOLD and for long lines stand in knacks-hold.js, next to what they do */
  W.plain = {
    trinket: {
      /* cross, stamp */
      stamp: 'It counts all day. Save the big one for somebody big.', mirrorTape: 'In the middle column there is nothing to mirror.', snowball: 'The more things write for you, the bigger it gets.', inkblot: 'Build in one corner. Then you have it in all four.',
      gluestick: 'Put it where the most lines run. It will be in all of them.', magnet: 'A red pencil is open? Not any more.', cornerTabs: 'The bigger the page, the longer the row.', fourSquare: "Two more X's beside it, and you have two squares.",
      connectDots: 'Corner to corner is touching, too.', megaphone: 'Look for the square that lights two at once.', paperclip: 'A plus has one crossing. A # has four.', bullseye: 'That makes a plus, and a plus is two lines already.',
      extraCredit: 'One X that lights two lines will do as well.', goldChart: 'Start in the first period. It adds up.', photocopier: 'At the end of the row it looks at the first one.',
      /* soak, quick */
      carbon: 'What comes back may be three in a row again.', inkwell: 'Write where it is wet. Then write there again.', ballpoint: 'It counts all day. Use that one where you will write again.', bleeder: 'Stay in one corner, and soon the whole corner is blue.',
      warmup: 'Your first line belongs there. They can see it, too.', dominoes: 'Rows fall down, columns fall to the right. Leave some room.', permanentMarker: 'Soak new squares, not the old ones again.', sponge: "First the row your X's are in. Then GO!",
      boomerang: 'It lands where it left, and it is lit again.', stopwatch: 'Small lines love it. Big ones hardly notice.', sneakers: 'They are still dizzy, and you are writing already.', pomPoms: 'It counts all day. Save your biggest line for that one.',
      jumpRope: 'The first GO! gets nothing. Keep jumping.', hotPotato: 'It never takes your last heart.',
      /* what is lit */
      magnifier: 'Hold a line right next to where they like to write.', stringLights: 'Two lines that cross are two lines.', glowStick: "Crack it when the page is full of X's.", discoBall: 'Two small lines will do. Then it is about the crowd.',
      /* thief, sore, sweet, and what goes with everything */
      eraser: "Two O's in a row? One of them is enough.", firecracker: "Build right next to their O's.", chalkDust: 'The three that have just hit you count as well.', trickPencil: "When it says NOW, leave two X's in a row open. They write the third.",
      loveLetter: 'Leave the middle open. They cannot help themselves.', boxingGlove: "Look for two O's next to each other.", bandaid: "A red pencil is an offer: some hearts for X's in a good place.", whoopee: 'The more health they have, the louder it is.',
      ribbon: 'Have something lit when it happens. It stays lit.', lastStraw: 'So do not feel better too soon.', nurseNote: 'The GO! that wins the fight counts, too.', looseChange: 'If they write on it first, it is gone.',
      toothFairy: 'A heart is worth more. But candy is candy.', piggyBank: 'Everything you buy makes it thinner.', vendingKey: 'The later in the day, the stranger what falls out.', sharpener: 'The more PRESS you have, the more it does.', crayonBox: "Fill the case. It helps your plain X's just as much.", apple: 'Detention is a fight. So is a boss.',
      /* what the bosses leave behind */
      bicorneHat: 'Choose the row you have begun. They finish it.', stolenThunder: 'Use it in the middle. At the edge half of it misses.', mastersBrush: 'The best O is the one in the middle of your own line.', dodgeball: 'Wait until there is one in every row.',
      twoFaces: 'Let them fill the page first.', ctrlV: 'Copy the big one, not the small one after it.', beanstalk: 'Light a small line and wait. That is gardening.', metronome: 'The hit comes every time. Dizzy is only every other time.',
      newtonsApple: 'Leave the top row free, or nothing can fall.', flask: 'A line they make or stretch goes off in the same GO!', infinitySign: 'The whole attack again, chain and all.', mysteryMeat: 'It takes no slot, and it is gone after the fight.',
      pangaea: 'The two ends of a row are next to each other now.', pocketVoid: 'An X on each side of it, and that is three.', ravenQuill: 'A soaked row is yours, GO! after GO!', skeletonKey: 'Without a gadget in your bag it is only a key.', brokenKey: 'It works on gadgets. Doors would need the rest of it.',
      /* what is not allowed */
      redButton: 'One big GO! is cheaper than three small ones.', shakenSoda: 'A boss that gets up again shakes it again.', grudgeBook: 'More hearts for good: that still works.', cheatSheet: 'Two lines in one turn. Look for the crossing.',
      superglue: 'One more X, and it is a line again.', raccoon: 'Go to Eddie first. What is spent it cannot eat.',
    },
    mark: {
      bold: 'It counts once, so any line will do.', wet: 'That alone makes it 20 INK.', dice: 'You see the dots before you press GO!', gold: 'Where two lines cross it pays for both.', trap: 'After that it is a plain X.', bomb: 'It blows up when you write it, not later.',
      ghost: 'The O is gone, and you have its square.', star: 'You see it coming. Leave a crossing open for it.', glue: "The next line needs only two more X's.", twin: 'It looks for the best square by itself.', bridge: 'Even if there is an O on it.', ivy: 'Write it at the bottom. It only climbs up.',
      glass: 'When it breaks, a plain X takes its place.', copycat: 'The first one in a fight has nobody to copy.',
    },
  };
  W.plainOf = (id, kind) => (W.plain[kind === 'trophy' ? 'trinket' : kind] || {})[id] || '';
  /* What one more grade changes: whatever part of the sentence is new, whole, so that it can be read by itself ("4 times a fight, +3 PRESS for each"). A part ends at a colon, a comma or a full stop.
     A few words behind a comma that mean nothing by themselves ("O's or not") bring the part before them along. Nothing is new, only something is not there any more ("Once a fight, when ..")? Then it works every time.
     No looking behind in a pattern: Safari before 16.4 can not read a file with one in it */
  const parts = (s) => String(s).replace(/([:,.])\s+/g, '$1\n').split('\n'), bare1 = (s) => s.replace(/[:,.]+$/, '');
  W.gain = (a, b) => {
    if (a === b) return ''; const P = parts(b), old = new Set(parts(a).map((s) => bare1(s).toLowerCase())), fresh = P.map((s) => !old.has(bare1(s).toLowerCase())), few = (i) => i > 0 && fresh[i] && bare1(P[i]).length < 17 && !/\d/.test(P[i]) && /,$/.test(P[i - 1]);
    const L = P.map((s, i) => ({ s, i })).filter(({ i }) => fresh[i] || few(i + 1)), gap = (k) => L[k + 1] && L[k + 1].i - L[k].i > 1;
    return bare1(L.map((q, k) => (gap(k) ? bare1(q.s) + ', ' : q.s + ' ')).join('').trim()).replace(/^and /, '') || 'Every time';
  };

  /* Two sentences in one, word by word: "Every X: +6 +12 INK." was and now say which words of it go and which ones are new. Capitals and what stands behind a word do not make it another word. A little word that is all that has stayed between two new ones is written anew as well */
  W.diff = (a, b) => {
    const A = String(a).split(/\s+/).filter(Boolean), B = String(b).split(/\s+/).filter(Boolean), key = (s) => (/^[ABC]\+?\.$/.test(s) ? s : bare1(s).toLowerCase()), n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0)), runs = [];
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = key(A[i]) === key(B[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const put = (kind, w) => { const r = runs[runs.length - 1]; if (r && !!r.same === (kind === 'same')) r[kind].push(w); else runs.push(kind === 'same' ? { same: [w] } : Object.assign({ was: [], now: [] }, { [kind]: [w] })); };
    for (let i = 0, j = 0; i < n || j < m;) { if (i < n && j < m && key(A[i]) === key(B[j])) { put('same', B[j]); i++; j++; } else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) put('was', A[i++]); else put('now', B[j++]); }
    for (let k = 1; k < runs.length - 1; k++) { const r = runs[k], p = runs[k - 1], q = runs[k + 1]; if (!r.same || r.same.length > 1 || r.same[0].length > 3 || /[\dX:]/.test(r.same[0]) || !p.was.length || !p.now.length || !q.was.length || !q.now.length) continue; p.was.push(r.same[0], ...q.was); p.now.push(r.same[0], ...q.now); runs.splice(k, 2); k--; }
    const text = [], was = [], now = []; runs.forEach((r) => { if (r.same) { text.push(...r.same); return; } r.was.forEach((w) => { was.push(text.length); text.push(w); }); r.now.forEach((w) => { now.push(text.length); text.push(w); }); }); return { text: text.join(' '), was, now };
  };

  /* ============================================================ how you play. [which little picture (src/ui/menus.js), what it is about, the rule] */
  W.help = {
    rows: [
      ['tic', 'You write an X, they write an O.', 'Tap a square to try it. WRITE makes it real. Every boss brings a bigger page.'],
      ['lit', 'Three in a row light up.', 'Every X is 10 INK. The line is PRESS: three are 1, four are 3, five are 6. INK × PRESS is how hard it hits.'],
      ['choose', 'GO!, or HOLD?', 'GO! hits them, and they are too dizzy to write. HOLD, and you can make it bigger first. But then it is their turn.'],
      ['soak', 'GO! runs along the whole row.', "It washes their O's away and soaks the paper. An X on soaked paper hits much harder."],
      ['red', "Three O's in a row hit you.", 'That costs hearts. A red pencil shows you where: write there, or GO! first.'],
    ],
    marks: 'In your pencil case',
  };

  /* ============================================================ a fight. In the panel and the head (src/ui/hud.js) */
  W.hud = {
    ink: 'INK', press: 'PRESS', hold: 'HOLD', write: 'WRITE', go: 'GO!', last: 'KO!', next: 'NEXT TURN', later: 'IN {n} TURNS', worse: 'NOW IT GETS WORSE', strong: 'STRONG AGAIN', skip: 'skip', enough: 'enough for {n}', broke: "no candy: {n} O's",
    /* a finger rests on HOLD, on GO! or on INK x PRESS, and for whoever only listens: the same in whole sentences. still: it is not their turn (a hall pass, a bribe). toll, last, price: what a HOLD costs that has nothing to do with a red pencil. pen, more, first: WRITE, awake and asleep */
    tell: {
      hold: 'Nothing goes off yet. They write, then you write.', still: 'Nothing goes off yet, and they do not write. You do.', block: 'They pay attention now, and block what they can.',
      risk: 'A red pencil is still open: they hit you first. That costs {n:heart}.', dead: 'A red pencil is still open: they hit you first, and that is the end of you.', toll: 'It costs you {n:heart}.', last: 'It costs you {n:heart}, and that is all you have.', price: 'It costs you {n} candy.', left: 'You have {n}: enough for {k}, because every one is dearer.', broke: 'You cannot pay for it: they write {n}.',
      next: 'Next you write: {mark}.', dark: "Three X's in a row light up. Then GO! sends them.", how: 'Ten INK for every X in a lit line, and more where the paper is soaked. PRESS is how hard the line presses: three in a row are 1, four are 3, five are 6.',
      sum: '{ink} INK \u00d7 {press} PRESS: it hits them for {n}.', luck: 'At least.', all: 'That is all they have left.', chain: 'Then it goes off again: {all} in all.', reel: 'They will be too dizzy to write.', shake: 'They were dizzy just now. This time they write all the same.',
      pen: 'So far it is only pencil. This writes it for good, and then it is their turn.', more: 'You still have another one first.', first: 'Tap a square first. Nothing is written before you say so.',
    },
    /* a mark lies there in pencil, and the arrow keys walk over the page: for whoever only listens */
    tent: { at: 'Row {r}, column {c}.', hit: 'GO! would hit them for {n}.', none: 'Nothing lights up. It is only pencil so far.', stop: 'It stops a red pencil.', x: 'Your X.', o: 'Their O.', red: 'A red pencil.', free: 'Free.', shut: 'Nobody can write here.' },
  };
  /* the seven things to know, at most eight words each. When: src/ui/coach.js. both: the same as pen, when the X has already lit something */
  W.tips = {
    write: 'You are X. Tap a square.', pen: 'Only pencil. Look around, then press WRITE.', both: 'Only pencil. GO! or HOLD writes it.', go: 'Three in a row. Press GO!', press: 'INK × PRESS is how hard it hits.', red: 'A red pencil: write there first.', hold: 'Or HOLD, and light a second line.', soak: 'Soaked squares hit harder. Write there.',
  };
  /* what Timmy says in Kindergarten. It stays until something has been done about it. When: R.lesson (src/rules/detention.js). GO!, HOLD, WRITE, INK and PRESS are painted like the things themselves */
  W.kinder = {
    hello: "Hi, I'm Timmy! You do the X's. Tap a square!", pen: "That's only pencil. Press WRITE to make it real!", three: "Now get THREE X's in a row. I'll just watch.", on: 'Keep going! Three in a row.', ink: 'Good. Press WRITE!',
    lit: 'Three or more in a row LIGHT UP! Press GO! to hit me!', hit: "OW! That's what GO! does. See my bar? When it's empty, you win!",
    two: "New page! I drew some X's for you. Finish the line!", two2: 'That was {n}. You can do MORE! Make a line, but then press HOLD first.', hold: "One line hits for {n}. Don't GO! yet. Press HOLD!", second: 'HOLD saves your line, and you write again. Make a SECOND line!', full: 'No room left! Press GO!', lucky: 'Two lines at once, wow! Press HOLD to save them.', both: 'TWO lines! Now it hits for {n}! Press GO!', lots: 'WOW, so many lines! Now it hits for {n}! Press GO!', no: "That doesn't make a line. Try over there!",
    more: 'OWWW! HOLD, make more lines, THEN press GO! It hurts way more.',
    inks: 'This is INK. Every X in a line is 10, so three X\'s make 30!', press: 'This is PRESS. One line is 1. More lines or LONGER lines make it bigger!', times: 'GO! does INK × PRESS. Right now that\'s only {ink}\u00a0×\u00a0{press}. Make another line!', times2: 'That was only {n}. Make another line FIRST, then press GO!', sum: '{ink} INK × {press} PRESS =\u00a0{n}! Press GO!', math: "OOF! More X's, more INK. More lines, more PRESS. Get BOTH!",
    mine: "My turn! I do O's. When I get three in a row, it hurts YOU. Watch!", bit: "Three O's! I took two of your hearts. No hearts left means you lose.",
    block: 'Here, you can have them back. Now STOP me! Put your X on my red pencil.', block2: 'Three again! Put your X on my red pencil, then I can\'t.', stop: 'Yes, there! Press WRITE!', miss: 'Not there! On my red pencil!', blocked: 'You blocked me! When you HOLD, the big kids draw an O. Watch for the red pencil!',
    big: "BIG paper! It's still three in a row, and it works ANYWHERE on the page!", four: 'You try! Make three in a row.', four2: 'That was only {n}. Make three, press HOLD, and then make it FOUR.', long: 'Three! But a line can be LONGER. Press HOLD!', longer: 'Now make it FOUR in a row!', last: "WOW, {ink}\u00a0×\u00a0{press} =\u00a0{n}! That's all I have left. Press GO!",
    end: 'You win! Now you know how it works. This X tastes bad. You can have it.', tap: 'tap to go on',
  };
  /* right on the page: WRITE is asleep and somebody has pressed it. And beside a finger that has poked them, again and again */
  W.fight = { more: "WRITE {n} X'S!", one: 'WRITE ONE MORE!', dizzy: 'TOO DIZZY!', dizzy1: 'TOO DIZZY TO WRITE!', missed: 'MISSED IT!', finger: { look: 'TAP A SQUARE', poke: ['BOOP', 'HEY', 'RUDE', 'QUIT IT', 'MOM', 'FINE.'] } };
  /* more, one: you have got X's that have to be written this turn. dizzy, missed: they write nothing, and that is why (rules: skip). dizzy1 is what the first one of a fight says */
  /* and in the big moments (src/gfx/go.js). lines: by how many go off at once, more: from thirteen on. long: by the length of the longest one. chain: by the link, when it goes off again by itself. tic tac go: the two strokes of the final blow and what
     stands behind them. round: a boss gets up again. last: what is stamped on it when somebody has had enough */
  W.calls = {
    lines: ['', '', 'DOUBLE', 'TRIPLE', 'QUAD', 'HIGH FIVE', 'SIXTH SENSE', 'LUCKY SEVEN', 'CRAZY EIGHT', 'CLOUD NINE', 'PERFECT TEN', 'UP TO ELEVEN', 'FULL DOZEN'], more: '{n} LINES',
    long: ['', '', '', '', 'FOUR LONG', 'FIVE LONG', 'SIX LONG', 'WALL TO WALL'], chain: ['', 'AGAIN', 'AND AGAIN', 'ONCE MORE', 'STILL GOING', 'NO BRAKES', 'UNSTOPPABLE'],
    tic: 'TIC', tac: 'TAC', go: 'GO!', ko: 'KO!', round: 'ROUND {n}',
    last: { class: ['PENCILS DOWN', 'NEXT', 'THIS SEAT IS FREE', 'MARKED ABSENT', 'CROSSED OUT', 'OUT OF PENCIL', 'GONE HOME SICK', 'EXCUSED'], boss: ['CLASS DISMISSED', 'POSITION NOW OPEN', 'EARLY RETIREMENT', 'YOUR CLASS NOW', 'SCHOOL IS OUT'] },
  };

  /* ============================================================ what two taped knickknacks do together that talk about the same thing (synergy.js has what it is). A name has room for 18 letters */
  W.synergies = {
    candy: { name: 'Allowance', flavor: 'For chores nobody saw you do.' },
    hearts: { name: 'Get Well Card', flavor: 'Everybody signed it. Even them.' },
    soak: { name: 'Spilled Water', flavor: 'It was like that when you sat down.' },
    lit: { name: 'Bright Idea', flavor: 'You had one once. This is the other one.' },
    extra: { name: 'Group Project', flavor: 'For once somebody else has done something.' },
    hold: { name: 'The Quiet Game', flavor: 'Whoever writes first, loses.' },
    theirs: { name: 'Finders Keepers', flavor: 'It was lying on the page. Anybody could have.' },
    ink: { name: 'Double Dip', flavor: 'Twice into the ink. Do not tell the art teacher.' },
    press: { name: 'Heavy Hand', flavor: 'You can read it three pages down.' },
    line: { name: 'Long Division', flavor: 'It goes on, and on, and on.' },
    go: { name: 'Slammed Door', flavor: 'Things fall off the wall.' },
  };
  /* on a card, in the bag, and when it is found. {word}: what both are about */
  W.synergy = { name: 'Synergy', found: 'New synergy!', again: 'Synergy', none: 'They have nothing in common. Both still work.', yes: 'Got it', book: 'Synergies', locked: 'Tape two knickknacks together that share this word.', unknown: 'Not found yet', about: 'Both are about', count: '{n} of {all} found', kept: 'It is in your Glossary now.',
    words: { candy: 'candy', hearts: 'hearts', soak: 'soaked', lit: 'light', extra: 'extra X', hold: 'HOLD', theirs: "O's", ink: 'INK', press: 'PRESS', line: 'line', go: 'GO!' } };
  /* everything you have had in your hands, and what came of it */
  W.glossaryBook = { title: 'Glossary', things: 'Things', synergies: 'Synergies', words: 'Words', not: 'Not yet', where: 'It is in somebody\'s desk. Nobody is saying whose.', sort: { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', mythical: 'Taken from bosses', forbidden: 'Forbidden' }, drawer: 'It is locked away in this school. You would have to be somewhere you should not be.', pens: 'The marker on a name says how rare it is.', boss: 'From a boss', marks: 'Marks', bags: 'Contraband',
    /* what turns up nowhere before somebody has been beaten (R.TUNING.locks). blind: you have never seen what comes out of that class, and nobody tells you here */
    shut: 'Beat {who} and it can turn up.', blind: 'Beat the boss in {in} and it can turn up.' };
  /* A boss has been beaten for the first time, and what was locked away with them is in the school from now on (UI.opened). from: where it turns up, and it has to be true (run.js, draw and drawTrophies): what is taken from bosses lies on their desks as well */
  W.opened = { title: 'New in school', lots: '{n} new things in school', had: '{who} had it.', from: "From now on it can turn up at Eddie's, in Detention and in the hallway.", mythical: "From now on it can turn up at Eddie's, in Detention and on the desk of a boss.", all: 'From now on all of it can turn up. The Glossary knows what it does.', yes: 'Got it', card: 'New in school today: {what}.' };
  /* a boss in the middle of a sentence */
  W.bossOf = (id) => { const s = (R.SUBJECTS || {})[id]; return !s ? 'Somebody' : id === 'principal' ? 'the principal' : s.boss || s.student; };

  /* ============================================================ what do you bring? The things themselves are in kits.js (R.KITS), and so is contraband (R.CONTRABAND): their words come from there, also into R.WORDS.kits and R.WORDS.contraband */
  W.bring = {
    title: 'What do you bring?', go: 'Take it', then: 'and start the day', fresh: 'New', honors: 'Honors',
    /* what you say when you take it */
    take: { grandpa: 'Borrow it', frog: 'Pocket it', cast: 'Put it on', brother: 'Take him along', halloween: 'Take all of it', cold: 'Go anyway', twin: 'Go together', shoebox: 'Look inside', nothing: 'Just go', note: 'Pocket it', spurt: 'Stand up tall', goo: 'Step in it' },
    /* what is not yours yet: what you can tell about it from the outside, and how you get it */
    shut: 'Locked', rest: 'Not yours yet', how: 'To get it:', star: 'Gold star: {n}.', best: 'Your best so far: {n}.', won: 'And something new to bring!',
    hint: { grandpa: 'Something drips', frog: 'Something hops', cast: 'Something itches', brother: 'Something giggles', toolbox: 'Something clanks', halloween: 'Something crackles', cold: 'Something sneezes', twin: 'Something whispers', shoebox: 'Something scratches', nothing: 'Nothing is there', note: 'Something rustles', spurt: 'Something stretches', goo: 'Something squelches' },
    /* what is new, and what you did for it (kits.js, how) */
    unlocked: 'New to bring', lots: '{n} new things to bring',
    why: {
      grandpa: 'You got it for fully soaking 30 squares in one day.', note: 'You got it for winning three Detentions in one day.', twin: 'You got one for beating Ida and Ada.', nothing: 'You got it for carrying seven knickknacks at once.',
      frog: 'You got it because one GO! went off again by itself.', halloween: 'You got it for having 60 candy at once.', toolbox: 'You got it for using 25 gadgets in one day.', brother: 'You got him for beating a boss without losing a heart.',
      cast: 'You got it for one GO! of 500,000.', cold: 'You got it for writing on 25 red pencils in one day.', shoebox: 'You got it for beating the principal.', spurt: 'You got it for having 40 hearts at once.', goo: 'You got it for cleaning up under the school.',
    },
    sewn: 'You have already made it through a day with this.', sewnon: 'You have already made it through a day with this, on {n}.',
    /* the row for whoever wants it harder. harder: what each of them does, the short way. The long one is in W.honors */
    many: 'Honors: harder days', none: 'This is a normal one. Press + for more.', less: 'Easier', more: 'Harder', what: 'Every step makes the day harder, and what came before it stays. Beat the principal and the next step opens.', closed: 'Beat the principal on {n} to open it.',
    harder: { lead: 'They begin with one more O.', hearts: 'You have {n:heart} less.', sharp: 'There are more red pencils.', price: 'Eddie wants {n} more for everything.', wit: 'They write where it hurts.', study: 'Sleeping in Study Hall heals {pct}%.', bite: "Three O's cost {n:heart} more.", hp: 'Everybody has {pct}% more health.' },
  };

  /* ============================================================ the map. text: where nobody sits, and you have to decide without a face. go: on the yellow button */
  W.stops = {
    class: { name: 'Class', go: 'Sit down' },
    detention: { name: 'Detention', go: 'Go in anyway' },
    event: { name: 'Something', text: 'Something is going on down there. Nobody will say what.', go: 'Go and look' },
    eddie: { name: 'Eddie', text: 'He sells. He buys. He sits in stall three.', go: 'Knock twice' },
    study: { name: 'Study Hall', text: 'Sleep, learn, or get a clean bill of health. One of them.', go: 'Find a quiet desk' },
    boss: { name: 'The boss', go: 'Deep breath' },
  };
  /* what is pinned to a room */
  W.pays = { mark: { name: 'A new mark' }, trinket: { name: 'Knickknack' }, candy: { name: 'Extra candy' }, contraband: { name: 'Contraband' }, trophy: { name: 'Something of theirs' } };
  W.map = {
    /* one heading a period, in the hand of whoever passed you the note, and how big the pages are in it (tuning.js). At most 42 letters. 5 is the long hallway, 6 and on Summer School */
    period: {
      1: { name: 'First period', text: 'Three by three. You know this one.' },
      2: { name: 'Second period', text: 'Four by four. They have heard about you.' },
      3: { name: 'Third period', text: 'Five by five. It smells like lunch.' },
      4: { name: 'Last period', text: 'Six by six. Nobody runs in the halls now.' },
      5: { name: 'The long hallway', text: 'Seven by seven. All his.' },
      6: { name: 'Summer School', text: 'It is July. They came in for you.' },
    },
    /* look, here, back: only looked at, in the middle of something. open: the button that does it */
    look: 'Tap a room.', here: 'you are here', back: 'Back to it', open: 'The map',
    pick: 'Pick a way up.', pickAcross: 'Pick a way.', mercyAcross: 'No other way.', next: 'Then you can go here.', gone: 'Too late for that one.', done: 'been there', you: 'you', note: 'Mom says you may skip this one.', mercy: 'No other way up.', rough: 'Heard about yesterday. Is going easy on you.', shard: 'Found a piece of an old key.',
  };
  /* scribbled in the margin of the note, in pencil, by whoever had it before you. Short enough for one or two rows of the map */
  W.margins = [
    'you are here. sorry', 'eat this map if caught', 'if found, act normal', 'I got lost drawing this', 'shortcut (it is not)', 'do not wave back', 'something is in the vent', 'locker 113 hums',
    'left. no. other left', 'more stairs down than up', 'viola waxed these', 'dash was here. and here. and', 'moe slept here (october)', 'warm spot. do not ask', 'that door is painted on', 'I counted. 9 toilets, 1 door',
    'there is no pool on the roof', 'ask the spider. she is nice', 'lost: 1 tooth. keep it', 'kevin??', 'I cried here (allergies)', 'the lunch line starts here', 'gwen can see this corner', 'that clock is wrong. always was',
    'free gum. look under it', 'if you hear an organ, walk', 'the printer wants a day off', 'last seen: my left shoe', 'timmy was here. he ate it', 'norm fell off his books here', 'rhodes, if you read this: UP', 'somebody lives in here',
    'mom says hi', 'the fish knows', 'wrong door. do not ask', 'the left fountain. LEFT', 'they painted over the window', 'I ran here once. ask gwen', 'X marks nothing here', 'brick says hi. give him candy', 'detention has the good stuff',
    /* and about the way down, for whoever reads such things */
    'these stairs go on. and on', 'the drain said my name', 'half a key is not a key', 'save your tape. trust me', 'grout will not go down there',
  ];

  /* ============================================================ the map of what is under the school (src/cine/down.js). head: when there is light down there, ground: before that. says: he stands in front of the door, and this is all he has to say about it. on: your answer, on the button */
  W.down = {
    head: 'Under the school', ground: 'The ground floor', end: 'the end', nobody: ['Nobody drew', 'this part.'], hums: ['locker 113', 'hums'],
    one: 'The Basement Door', sign: 'KEEP OUT', says: "Kid, you don't wanna go down there.", more: 'He will not say why.', on: 'Yes I do', wage: 'The way down', still: 'Somebody is still down here.',
    pipe: 'The Pipe', noshop: 'There is no stall three.', three: 'The Drain', drain: 'It is not locked.', go: 'Go in',
  };

  /* ============================================================ who they are, in one line: under their trick on the map, in the yearbook */
  W.people = {
    history: { who: 'Nine books. One of them is about you.' },
    myth: { who: 'Toga. Do not say bedsheet.' },
    biology: { who: 'Looking for Kevin. Have you seen Kevin?' },
    physics: { who: 'Hangs from the ceiling. On purpose.' },
    chemistry: { who: 'Draws her eyebrows on. The old ones blew up.' },
    math: { who: 'Has counted his shadows. None.' },
    art: { who: 'Still on the same empty canvas.' },
    music: { who: 'First chair. Nobody asks how.' },
    gym: { who: 'Up since four. Has not sat down.' },
    lunch: { who: 'Half asleep. Runs the whole table.' },
    geography: { who: 'Left home on Tuesday. Almost here.' },
    astronomy: { who: 'Has been watching you since the bus.' },
    literature: { who: 'Has read how this ends.' },
    drama: { who: 'Is crying. Is not really crying.' },
    computers: { who: 'Ten cans, and it is not even lunch.' },
    principal: { who: 'He is expecting you. He is always expecting you.' },
    brick: { who: 'Third time in fifth grade. He likes it here.' },
    twins: { who: "They finish each other's" },
    gwen: { who: 'Hall monitor. She gave herself detention. For running.' },
    grout: { who: 'The janitor. He is not in trouble. He just never leaves.' },
    kyle: { who: 'The substitute. No, just Kyle.' },
    nibbles: { who: 'The class hamster. Nobody closed the cage.' },
    percy: { who: "Teacher's pet. He asked to be here." },
    moe: { who: 'Asleep since October. Let him.' },
    timmy: { who: 'He is five.' },
    eddie: { who: 'He used to sell things. Now something sells him.' },
    corruption: { who: 'Everybody\'s worst day, in one puddle.' },
  };

  /* ============================================================ what happens in the hallway. The numbers come from R.EVENTS
     choices: label on the scrap, gives and costs in so many words. The chances are printed beside them.
     after: how it ends. won / lost where it can go two ways. {thing} is the name of the knickknack it is about, {mark} of the mark */
  W.events = {
    vending: {
      title: 'B4 Has Been Stuck Since Spring',
      text: 'He hangs in there by one corner and counts the days on the glass. The whole school has paid for him. The whole school has also kicked.',
      choices: {
        pay: { label: 'Pay like a person', gives: 'One piece of contraband', costs: '{candy} candy', after: 'It hums. It thinks. It drops the thing next to B4. B4 shuts his eyes.' },
        shake: { label: 'Shake it', gives: 'Two pieces of contraband', costs: 'It falls on you: {hearts:heart}', won: 'Two at once. Neither of them is B4. He is upside down now.', lost: 'It falls on you, slowly, as if it had thought about it. B4 has never been this close to anybody. He is smiling.' },
      },
    },
    lostfound: {
      title: 'Lost and Found',
      text: 'There is a kid in the box, under three hats. The tag says 1974. Nobody has asked for him yet. He is holding something you would know anywhere.',
      choices: {
        take: { label: 'That is mine', gives: 'Your {thing}, at grade C', costs: '', after: 'He lets go, one mitten at a time, and waves. It is a bit sticky. It missed you.' },
        dig: { label: 'What else is in there?', gives: 'A common knickknack', costs: '', after: 'He dives. Things fly. He comes up with this, and he has never been so proud.' },
      },
    },
    firedrill: {
      title: 'Fire Drill',
      text: 'The alarm goes off. Everybody walks out in two neat lines and stands in the rain. Almost everybody. One of the coats is whistling.',
      choices: {
        out: { label: 'Walk out like everybody', gives: '{heal:heart} back', costs: '', after: 'You stand in the rain for nine minutes, next to somebody very warm. Best class of the day.' },
        coats: { label: 'Go through the coats', gives: '{candy} candy', costs: '{hearts:heart}', after: 'You got the candy. He got something up his nose. He says sorry with his eyebrows. You have none left to answer with.' },
      },
    },
    photo: {
      title: 'Class Photo',
      text: '"Watch the birdie," says somebody under a black cloth. The birdie wears a bow tie. It has been watching you for a while now.',
      choices: {
        smile: { label: 'Smile', gives: 'A special mark, one of three', costs: '', after: 'It came out nice. The birdie blinked. You get a mark. It gets a talking to.' },
        face: { label: 'Make a face', gives: 'Two special marks', costs: '{hearts:heart}', after: 'The lens cracks. The birdie faints. Two marks roll out of the camera, and your face stays like that until lunch. They always said it would.' },
      },
    },
    swap: {
      title: 'Swap Meet Behind the Gym',
      text: 'Three gentlemen in hats. They wear the masks all day. Three paper bags, and one of the bags is moving. "No names," says the one with the beans.',
      choices: {
        swap: { label: 'Put one down', gives: 'One of three, just as rare', costs: 'The knickknack you put down', after: 'Nobody shakes hands. He bites your {thing}. It is real. It goes under the hat.' },
        leave: { label: 'You saw nothing', gives: 'Nothing', costs: '', after: 'They pull the lid shut from the inside. One of them is still looking.' },
      },
    },
    nurse: {
      title: 'The Nurse Is Not a Nurse',
      text: 'She has the hat. She has the tears. She has a great many teeth. "So where does it hurt," she says, "and is it tender?"',
      choices: {
        bandage: { label: 'A bandage, please', gives: '{heal:heart} back', costs: '', after: 'It has a heart on it, and it helps. She only licked it once.' },
        good: { label: '"The good stuff"', gives: 'All your hearts back', costs: '{candy} candy', after: 'You have never felt better, or seen such lovely hair. Do not look at her hands.' },
        clean: { label: 'A clean bill of health', gives: '{clean:heart} more, for good', costs: '', after: 'She looks you over twice. Not a scratch. "What a pity," she says, and stamps it.' },
      },
    },
    gum: {
      title: 'Gum Under the Desk',
      text: 'It has been there since before you were born. It is still warm. It winks.',
      choices: {
        chew: { label: 'Chew it', gives: '{max:heart} more, for good', costs: 'Everybody saw. Your next fight pays no candy', after: 'It tastes like 1988. You feel stronger. Everybody is looking at you. So is the gum.' },
        peel: { label: 'Peel it off politely', gives: '{candy} candy', costs: '', after: 'There is {candy} candy under it. You press the gum back on. Somebody may still need it.' },
      },
    },
    closet: {
      title: "The Janitor's Closet",
      text: 'Unlocked, for once. Mops. A chair. A photo of a clean floor, in a frame. And on the top shelf, behind the bleach: the good pens.',
      choices: {
        climb: { label: 'Climb up', gives: 'A rare mark', costs: '{hearts:heart}, in bleach', after: 'You got a good pen. The bucket got you.' },
        scrub: { label: 'Scrub a mark off', gives: '{candy} candy', costs: 'One of your special marks', after: 'Mr. Grout watches you scrub off your {mark}. He wipes away a tear. He mops up the tear.' },
      },
    },
    armwrestle: {
      title: 'Arm Wrestling',
      text: "A table, two chairs and Brick's little sister. She is seven. There is a line of big kids with ice on their hands.",
      choices: {
        candy: { label: 'Bet {bet} candy', gives: '{back} candy back', costs: 'Your {bet} candy are gone', won: 'She looks at her hand. Then at you. "Again," she says. You leave quickly.', lost: 'You did not see it happen. Nobody saw it happen. It was very fast.' },
        thing: { label: 'Bet a knickknack', gives: 'It goes up a grade', costs: 'It goes down a grade', won: 'She bends your {thing} into shape. A better shape.', lost: 'Your {thing} is flatter now. So are you.' },
      },
    },
    answers: {
      title: 'The Copier Is Still Warm',
      text: 'Somebody has left the answer key in it. Every answer to every test this year. The hallway is empty. The hallway is never empty.',
      choices: {
        copy: { label: 'Copy one of your marks', gives: 'One more of the same', costs: 'You get caught: {hearts:heart}', won: 'Nobody saw. Now you have your {mark} once more, and nobody can say which one was first.', lost: 'You have your {mark} once more. Then the copier jams. The copier screams. You run.' },
        back: { label: 'Look at the key', gives: 'One special mark', costs: '', after: 'You only looked at one page. It was the right one.' },
      },
    },
    secondgrader: {
      title: 'A Second Grader Is Crying',
      text: 'She is sitting on the stairs. Her lunch is on the other stairs.',
      choices: {
        give: { label: 'Give her {candy} candy', gives: 'Her best mark, a rare one', costs: '{candy} candy', after: 'She gives you the one she was saving. She does not say what for.' },
        walk: { label: 'Walk on', gives: '{found} candy she dropped', costs: '{hearts:heart}. You know why', after: 'Nobody saw. Well. You did.' },
      },
    },
    forge: {
      title: 'Forge a Signature',
      text: "There is a package at the front desk, and it wants a grown-up's signature. The secretary holds out a pen and looks the other way. She is chewing.",
      choices: {
        sign: { label: 'Sign as your mother', gives: 'What is in it: {thing}', costs: 'Gum in your bag: one slot less until the next boss', after: '"She is getting better at this," says the secretary. Then you feel the gum.' },
        leave: { label: 'Leave it', gives: 'Nothing', costs: '', after: 'It will be there until June. So will she.' },
      },
    },
    capsule: {
      title: 'The Time Capsule',
      text: 'The class of 1974 buried a box under the flagpole. The sign says DO NOT OPEN UNTIL. The rest of the sign is missing.',
      choices: {
        bury: { label: 'Bury something', gives: 'It is there tomorrow, a grade higher', costs: 'One knickknack, for today', after: 'You pat the dirt. Tomorrow somebody will be so happy. It is you.' },
        dig: { label: 'Dig theirs up', gives: 'An uncommon knickknack', costs: '{hearts:heart}', after: 'There is a note in the box as well. It says "Put it back."' },
      },
    },
    trenchcoat: {
      title: 'Two Kids in a Trench Coat',
      text: '"Good day, fellow adult," says the top half. The bottom half sneezes. "We are here to do one business."',
      choices: {
        deal: { label: 'Do one business', gives: 'What is under the coat: {thing}', costs: '{hearts:heart}', after: 'You shake hands on it. The hand comes off. It is a mitten on a ruler.' },
        tell: { label: 'Tell on them', gives: '{candy} candy', costs: '', after: '"Run, legs," says the top half.' },
      },
    },
    drawer: {
      title: 'The Bottom Drawer',
      text: "Principal Payne is out for coffee. The bottom drawer says FORBIDDEN, and it is not locked, because who would dare. Something in it has just sneezed.",
      choices: {
        one: { label: '{thing}', gives: '{does}', costs: '{but}', after: 'It is warm. You push the drawer shut with your knee and walk out slowly, like somebody who has never been in trouble. The portrait saw everything.' },
        two: { label: '{thing}', gives: '{does}', costs: '{but}', after: 'It was on a list. You take the list as well. On the wall the portrait of the principal has stopped smiling. It never smiled.' },
        shut: { label: 'Shut the drawer', gives: 'Nothing', costs: '', after: 'You shut it very gently. Something inside sighs.' },
      },
    },
  };
  /* why a scrap cannot be picked up, in four words */
  W.why = { candy: 'You have {n} candy.', hearts: 'You have {n:heart}.', thing: 'You carry nothing.', bet: 'Nothing worth betting.', again: 'You have nothing left to bet.', pen: 'Only plain ones left.', full: 'Your bag is full.', fullHearts: 'You feel fine.', twice: 'Once is enough.', bitten: 'You lost {n:heart} on this floor.', grudge: 'Your Grudge Book says no.', forbidden: 'Nobody touches the forbidden ones.' };

  /* ============================================================ what lies on your desk: [what stands above it, more about it]. Nobody reads more than a heading while something lies there to be picked */
  W.desk = {
    trinket: ['Pick one'], detention: ['Pick one'], one: ['Take it or leave it'], trophy: ['Take their thing'], kit: ['Pack one thing'], timmy: ['From Timmy'], contraband: ['Something for your pocket'],
    mark: ['Pick a mark', ['It takes the place of a plain X.']],
    box: ['This is in the shoebox'], boxNew: ['{was} turned into this'], boxFoot: ['Changes after every boss'], boxed: 'It sits in your shoebox. After the next boss it turns into a different one.',
    candy: ['{n} candy', ['The bag has been opened, counted and closed again.', 'Not from a stranger. From somebody you beat.', 'Do not eat it all at once. Do not eat it at all. It is money.']],
    /* a piece of the key: [what it is, what stands below it], one for every floor that has one. And above it: the first, the second, the last */
    shard: ['Something was in their desk', 'Another piece of it', 'The last piece'], shards: { keyJaw: ['The Jaw', 'It belonged to a key once. Somewhere there is more of it.'], keyRibs: ['The Ribs', 'A piece of the same key. No teeth yet.'], keyBit: ['The Teeth', 'They bite into a lock. All that is missing now is the head.'] },
    key: ['This fell out of his pocket'], keyFoot: ['Maybe it can be fixed?'], hat: ['He left this behind'], hatName: "Eddie's Hat", hatText: 'It is still warm. Everything you carry gets one grade better.', wear: 'PUT IT ON',
    /* a little picture has been touched */
  };

  /* ============================================================ tape: on its card, and what the hallway asks when something has to go. And the coat, when it is shaken */
  W.tape = { name: 'Tape', text: 'Tape two knickknacks together. Both work, and they share one slot. For good.', flavor: 'It fixes everything. That is the problem with it.', first: 'Which one?' };
  W.shop = { shakeText: 'Other things fall out. These do not come back.', raiseText: 'Which one of yours gets better?', raiseUsed: '{n} a visit, and those were {n}. His wrist hurts.', raiseBest: 'Everything you carry is an A+ already.', raiseNone: 'You carry nothing he could make better.' };

  /* ============================================================ Study Hall. asleep / learned: one of these when it is over */
  W.study = {
    title: 'Study Hall', leave: 'Tiptoe out',
    rest: { label: 'Put your head down', itches: 'Not with that arm. It itches.', full: 'You are not tired. You have all your hearts.', grudge: 'You lie there and think about it all. Your Grudge Book says no.' },
    learn: { label: 'Open a book', thing: 'A knickknack, up a grade', none: 'You already know everything in here.' },
    clean: { label: 'A clean bill of health', text: 'No heart lost on this floor: {n} more, for good.', after: ['Not a scratch on you. It says so, with a stamp.', 'He looks you over with one eye, and signs it with the other.', 'It has a stamp and a signature. Neither of them is a doctor.'] },
    asleep: ['You were a horse in the dream. A good one.', 'You wake up with a staple in your cheek. You feel wonderful.', 'You dreamed of a hallway. It was this one.', 'You drooled on a map. Somewhere it is raining.', 'Somebody has put a jacket over you. Nobody admits it.', 'You missed the whole thing. It was the best part.', 'For eleven minutes nobody wanted anything from you.'],
    learned: ['Something went in. You can hear it rolling around.', 'You understood it. Do not tell anybody.', 'It was on the last page. It is always on the last page.', 'Somebody had drawn a horse in chapter four. That helped.', 'He woke up with one eye and saw you reading. He will tell nobody.', 'You read it twice. The second time with your eyes open.', 'You close the book. Nobody saw you open it.', 'It turns out you had it upside down. It helped anyway.'],
  };

  /* ============================================================ paper: what is printed on a hall pass */
  W.paper = { pass: { lines: ['Where to: out. Why: yes.', 'Good for one hall.', 'Not valid on stairs.', 'The bearer has to go.', 'Back by: probably.', 'If lost, so is the bearer.'] } };

  /* ============================================================ the report card */
  /* the red pen beside your last page: a fact, and one thing you can do better the next minute. {t} what was lit when it ended, or your best GO!, {l} what they had left, {p} how much of them that was.
     far: too far away for any of these, so it is what was missing today */
  W.remarks = {
    had: ['You were holding {t}. They had {l} left. One GO! and it was over.', '{t} on the page and {l} to go. You had won. Next time, GO!'],
    held: ['You were still holding {t}. It looks better on them.', '{t}, lit and ready. Let it go one turn sooner.'],
    close: ['{l} left. You hit for {t} once. Do that twice.', 'Your {t} nearly did it. Same again.'],
    full: ['Every square was full, and that costs hearts. GO! sooner, it makes room.'],
    far: '{p} left.', cross: 'An X where two lines cross lights them both. Look for that square.', long: 'Four in a row press three times as hard as three. Leave the ends open.', red: 'A red pencil: that one is theirs next. Sit on it first.', candy: 'You had {n} candy. Eddie had things.',
    case: 'Your bag was half empty. Fill it first.', marks: "Eight plain X's. Trade some for special marks.", hold: 'No red pencil on the page? Then a HOLD is cheap.',
  };
  /* ============================================================ the ladder, and the stars. The numbers come from R.HONORS */
  W.honors = {
    lead: { text: 'They start before you sit down. One more O before you begin.' },
    hearts: { text: 'You did not sleep. {n:heart} less.' },
    sharp: { text: 'Everybody has slept well. There are more red pencils.' },
    price: { text: 'Eddie has heard about inflation. Everything costs {n} more.' },
    wit: { text: 'Everybody did their homework. They write where it hurts.' },
    study: { text: 'Somebody is practicing the tuba. Sleeping in Study Hall heals {pct}%.' },
    bite: { text: "Sharp pencils. Three O's cost {n:heart} more." },
    hp: { text: 'Everybody has {pct}% more health. The school board is watching.' },
  };
  /* [name, what it takes], by the ids of R.FEATS */
  W.feats = {
    kindergarten: ['Older Than Five', 'Beat Timmy. He would like you to know that he let you.'], firstPage: ['Present', 'Win a fight.'], firstBoss: ['Teacher Has Left the Building', 'Beat a boss.'], graduate: ["School's Out", 'Beat Principal Payne.'],
    expelled: ['Expelled', 'Run out of hearts. It happens to the best of us.'],
    combo2: ['Two Birds', 'GO! with two lines at once.'], combo4: ['That Is Five Birds', 'GO! with five lines at once.'], chain4: ['It Keeps Going', 'One GO!, and it goes off a second time by itself.'], chain10: ['It Will Not Stop Going', 'One GO!, and it goes off four times.'],
    longLine: ['Not Yet', 'HOLD four times in a row, and then GO!'], soaked: ['Through the Desk', 'Fully soak {n} squares in one day.'], rattler: ['In Their Head', 'Write on 25 red pencils in one day.'], streak: ['And Again. And Again.', 'Win three fights in a row without being hit.'],
    quickie: ['Pop Quiz', 'Win a fight in five turns or fewer.'], crumbs: ['Barely', 'Win a fight with 1 heart left.'], spotless: ['Spotless', 'Beat a boss without losing a heart.'],
    hoarder: ['Dentist on Speed Dial', 'Have {n} candy at once.'], taped: ['Unlicensed Repair', 'Tape two knickknacks together.'], collector: ['Overpacked', 'Carry seven knickknacks at once. You have five slots. Think.'],
    soldAll: ['Everything Must Go', 'Beat a boss with an empty bag.'], aplus: ['Straight A-Plus', 'Raise a knickknack to A+.'], level9: ["Teacher's Nightmare", 'No plain X left in your pencil case.'], pockets: ['Empty Your Pockets', 'Use two pieces of contraband in one fight.'],
    bothWays: ['Double Detention', 'Win two Detentions in one period.'], detention3: ['Repeat Offender', 'Win three Detentions in one day.'], goody: ['Good Influence', 'Win the day without setting foot in Detention.'], noStall: ['Iron Bladder', 'Win the day without visiting Eddie.'],
    hamster: ['Do Not Tell the Class', 'Beat Mr. Nibbles.'], breakfast: ['Saturday Regulars', 'Beat all eight of Detention. Take your time. They have time.'], classPhoto: ['Nobody Blinked', 'Beat all fifteen classmates, on any day, one way or the other.'],
    unclogged: ['Unclogged', 'Get to the bottom of all this.'],
    pajamas: ['Pajama Day', 'Win the day with nothing but your pajamas.'], honors8: ['Valedictorian', 'Win the day on Honors VIII.'], summer3: ['Endless Summer', 'Survive three periods of Summer School.'],
    double: ['Seeing Double', 'Beat Ida and Ada.'], rich: ['Sitting on It', 'Have 60 candy at once.'], handy: ['There Is a Tool for That', 'Use 25 gadgets in one day.'], tall: ['Heart of the Class', 'Have 40 hearts at once.'], heavy: ['Property Damage', 'One GO! that hits for 500,000.'],
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
