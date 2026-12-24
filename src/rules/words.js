/* BLEEDTHROUGH — everything a player reads that nobody says out loud. What people say is in voices.js.

   R.WORDS.<table>[id] = { name, text, flavor, ... }: text is the rule, one line, clear first and funny second; flavor is the other way round.
   Numbers stand in braces, because they belong to whoever tunes them: {candy}, or {hearts:heart} for "1 heart" and "6 hearts", {os:O} for "1 O" and "2 O's" (candy is always candy).
   n holds the numbers as the book has them, so an entry reads right even if nobody hands any over:
     R.WORDS.fill(R.WORDS.kits.cold, 'text')                 the line with its own numbers
     R.WORDS.fill(R.WORDS.kits.grandpa, 'text', { hearts: 18 })   with yours
     R.WORDS.put('Costs {n} candy', { n: 4 })                any other string
   Lists (after, lines, margins ...) want R.fresh(run.said, slot, list, roll), so that nothing comes twice.

     hearts candy help      what the two are, and the sheet behind "how you play"
     glossary plain         every word nobody knows, and what every single thing does for you, in one sentence each. Cards, shop, desk and the rules page all read from here:
       R.WORDS.known(text)      the words of a sentence that can be touched      R.WORDS.plainOf(id, kind)      what the thing does for you
     kits bring             what you bring to school, and the bed it lies on
     contraband moves calls stickers styles
     stops pays map margins the map: every kind of stop, what it pays, the headings, forty notes in the margin
     people                 who they are in one line; for Detention and Timmy also their trick, and how it gets worse
     events                 the hallway: every choice and every way it can end
     desk full pocket tape melt sell shop study kindergarten loading
     fight deep             an offer for a fight in which you strike yourself, and for a blow that goes through the floor
     paper death            what is printed, scribbled and carved on the paper and the desk; what the report card says you died of
     honors feats           the ladder and the gold stars, fitted to a day with a map, hearts and five slots

   House rules: "knickknack", hearts are health, candy is money. No dashes, no rows of exclamation marks. Loads in bun and in the browser, touches nothing. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const W = (R.WORDS = {});

  W.put = (s, v) => String(s).replace(/\{(\w+)(?::(\w+))?\}/g, (all, k, one) => (!v || v[k] === undefined ? all : one ? v[k] + ' ' + one + (+v[k] === 1 ? '' : one.length < 2 ? "'s" : 's') : v[k]));
  W.fill = (o, key, v) => W.put(o[key], Object.assign({}, o.n, v));
  /* straight quotes in the tables, curly ones on paper */
  W.curly = (s) => String(s).replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/(^|[\s(\u201c])'/g, '$1\u2018').replace(/'/g, '\u2019');

  /* ============================================================ the two things you count */
  W.hearts = { name: 'Hearts', text: 'Hearts keep you in school. Their lines bite them off, and so does the bell. At zero you are expelled.', flavor: 'They are yours. For now.' };
  W.candy = { name: 'Candy', text: 'Candy is money. Eddie takes nothing else.', flavor: 'It will not save your life. It will buy the thing that does.' };
  /* ============================================================ the glossary: words that mean something of their own in here
     say: one sentence for somebody who is ten. words: how it stands on a card, in small letters; two in a row are written with a blank. On a card the first two in this order are written
     in blue, the others can be touched as well */
  W.glossary = {
    rattle: { name: 'Rattled', words: ['rattle', 'rattled'], say: 'Rattled kids write in the wrong place. Their O lands on a square where it does no harm.' },
    layer: { name: 'Soaking in', words: ['soak', 'soaks', 'layer', 'layers', 'deep', 'deeper', 'wetter'], say: 'Every hit leaves more ink in its squares. At the third layer an X comes back up by itself.' },
    strike: { name: 'Strike-Through', words: ['strike-through', 'strikes through'], say: 'Ink that has soaked in comes back up as an X. If that makes a line, it hits again, all by itself.' },
    link: { name: 'Link', words: ['link', 'links'], say: 'In a Strike-Through one hit sets off the next one, like a chain. Every hit in it is a link.' },
    soaked: { name: 'Soaked', words: ['soaked'], say: 'A dark blue square is soaked. Hit it once more, and an X comes back up by itself.' },
    loaded: { name: 'Loaded', words: ['load', 'loads', 'loaded'], say: "Three X's in a row are loaded. They wait for you, and go off when you slash through them." },
    gadget: { name: 'Gadget', words: ['gadget', 'gadgets'], say: 'A thing you tap when you want to use it. It works a few times in every fight.' },
    contraband: { name: 'Contraband', words: ['contraband'], say: 'Not allowed in school. It hides in your pocket, works once, and then it is gone.' },
    pencil: { name: 'Pencilled', words: ['pencil', 'pencilled'], say: 'The pencil shows where their next O will go. Put your X there, and they lose the square.' },
    steal: { name: 'Steal', words: ['steal', 'steals'], say: 'Put your X on the square they have pencilled. They lose it and drop their eraser, and your next hit gets more ink.' },
    blow: { name: 'Blow', words: ['blow'], say: 'Everything that goes off with one slash is one blow. Two lines in it hit twice as hard.' },
    eraser: { name: 'Their eraser', words: ['eraser', 'rubbed', 'rub at', 'rubbing at'], say: 'If you let a line wait, their eraser hangs over three squares. One of them gets rubbed out.' },
    press: { name: 'Press', words: ['press'], say: 'Press is how hard your pen presses. Every hit is ink times press.' },
    bite: { name: 'Bite', words: ['bite', 'bites'], say: "Three O's in a row bite. That costs you hearts." },
    bell: { name: 'The bell', words: ['bell'], say: 'The bell counts your turns. At 0 it rings, and then every turn bites: one heart, then two, then three.' },
    safe: { name: 'Safe', words: ['safe'], say: 'Nobody can rub out an X that is safe, and nobody can take it away.' },
    diagonal: { name: 'Diagonal', words: ['diagonal', 'diagonals'], say: 'A slanted line, from corner to corner, like a slide.' },
    level: { name: 'Level', words: ['level', 'levels'], say: 'Every level makes one kind of hit stronger. Cheat sheets and Study Hall raise it.' },
    grade: { name: 'Grade', words: ['grade'], say: 'C, B, A, A+. The better the grade, the more a knickknack does.' },
    ink: { name: 'Ink', words: ['ink'], say: "Your X's are made of ink. The more ink there is in a line, the bigger the hit." },
    wait: { name: 'Hold', words: ['wait', 'waits'], say: 'Press HOLD and your line waits. You get to write one more X, but their eraser gets a bite first.' },
    score: { name: 'Score', words: ['score', 'scores'], say: 'You score when you slash through a line and it goes off.' },
    knickknack: { name: 'Knickknack', words: ['knickknack', 'knickknacks'], say: 'A thing for your case. It helps you in every fight, the whole day.' },
    hearts: { name: W.hearts.name, words: [], say: W.hearts.text },
    candy: { name: W.candy.name, words: [], say: W.candy.text },
  };
  /* What each thing does for you, in one breath: no numbers, those stand on the card, and true at every grade. Whatever is a word of its own is explained on the way */
  W.plain = {
    trinket: {
      warmup: 'Soaked squares are dark blue: hit one, and an X comes back up. Some are there from the start.',
      inkwell: "Every hit makes its squares darker. An X on a dark square hits harder.",
      ballpoint: 'Ink soaks in when you hit. At three layers an X comes back up by itself, and this pen gets there sooner.',
      bleeder: 'Your pen drips wherever it runs. A square that has had enough ink writes an X by itself.',
      carbon: 'Soaked squares are dark blue. Write on one, and a second X appears right beside it.',
      dominoes: 'When ink comes back up and hits by itself, it wets the squares next to it. So the next one falls as well.',
      permanentMarker: "Every time ink comes back up and hits by itself, all your X's get stronger, for the whole day.",
      newtonsApple: 'When one hit sets off the next, each one swings harder than the one before.',
      ravenQuill: 'Squares you have soaked deep enough are yours. They never write there, and you hit harder there.',
      paperclip: 'One X can stand in two lines at once, like the corner of an L. That X counts for a lot more.',
      straightedge: 'Slash along one line, turn on an X and go on along the next. Do not lift. Every turn hits harder.',
      gluestick: 'Two lines that share an X are glued into one long line. The longer a line, the harder it hits.',
      goldChart: 'Every time you slash two lines at once, all your hits get a bit harder, for the whole day.',
      megaphone: 'Slash two lines at once, and it counts as if there were even more of them.',
      stamp: "Four X's in a square, two by two, count as one long line.",
      extraCredit: 'Finish two lines with the same X, and you may write another X at once.',
      connectDots: "A big heap of X's that touch each other counts as one more line, whatever shape it has.",
      infinitySign: 'Slash along a line and straight back again without lifting. The way back counts as one more line.',
      ruler: 'Fill a line all the way from one edge of the page to the other, and it hits much harder.',
      sharpener: 'Do not slash at once. For every turn your line waits, it hits harder.',
      laminator: 'If you let a line wait, they reach for the eraser. The first line you make in a fight is safe from it.',
      fork: 'Tap it, then a square: now there is a hole in the page. Your lines jump over it, and nobody writes there.',
      compass: 'Tap it, and draw an extra X outside the squares, at the edge of the page. It counts for your lines.',
      fountainPen: "Three X's with a gap in between are a line already. When you slash, your pen fills the gap.",
      couponBook: 'A long line, four or more, counts as two lines. Two lines hit twice as hard.',
      skippingStone: 'Your line may jump over an empty square and go on behind it. Every jump hits harder.',
      beanstalk: 'Leave a line on the page and it grows, one more X for every turn it waits.',
      metronome: 'Count to three: let a line wait three turns, then slash. That hit is at least twice as hard.',
      sash: 'Slanted lines, from corner to corner like a slide, hit harder than before.',
      bullseye: 'A target hangs in a corner of the page. End your slash right there, and it hits much harder.',
      cornerTabs: 'End your slash in a corner of the page, and other corners get an X for free.',
      cheatSheet: 'Your first X\'s in a fight are copied: a second one appears straight across the middle of the page.',
      stickerStar: 'Every slanted line you slash makes your slanted lines stronger, for the whole day.',
      mirrorTape: 'Slanted lines do not stop at the edge. They bounce off like a ball, go on, and hit harder.',
      stolenThunder: "Tap it, then write an X. Lightning puts more X's on the squares slanted from it.",
      pangaea: 'The page has no edges. A line that runs out on one side comes back in on the other, and hits harder.',
      chalkDust: "Get rid of their O's, any way you like. Every one that goes makes your next hit harder.",
      firecracker: "Every time you hit, O's right next to your line fly off the page.",
      eraser: 'Tap it, then tap an O: gone. Take a square they have pencilled, and you may use it once more.',
      studyGuide: "First get rid of their O's. With hardly any left on the page your slash hits at least twice as hard.",
      detentionSlip: "The pencil shows where their next O will go. Take enough of those squares, and all their O's fly out.",
      redPen: "Get rid of their O's, all day long. After enough of them one of your knickknacks gets better.",
      principalsPhone: 'Tap it, and every O on the page has to go. Save it for a bad moment.',
      flask: 'Slash along a line, and an O that stands next to it turns into your X.',
      mastersBrush: 'Tap it, then tap an O. Now it is your X.',
      magnet: "Tap it, and slide one of your X's to another square. It can pull one out from under their eraser.",
      seatingChart: 'The pencil shows where their next O will go. Tap this, and you choose another square for it.',
      mathQuiz: 'Gadgets are the things you tap. Every time you use one, they drop the eraser and you hit harder.',
      reportCard: "Gadgets are the things you tap. Every time you use one, all your X's get stronger, for the whole day.",
      mathTest: 'Gadgets are the things you tap. When all of them are used up, you hit at least twice as hard.',
      photocopier: 'Gadgets are the things you tap, and they run out. The first one you use in a fight does not.',
      ctrlV: "Slash first, then tap it. The X's that just went off are back on the page, ready to go again.",
      mysteryMeat: 'Every fight she hands you a gadget, a thing you can tap to use. You never know which.',
      skeletonKey: 'Gadgets are the things you tap, and they run out. With this, every one of them lasts longer.',
      apple: 'If they want to rub out one of your X\'s, they take some candy from you instead. The X stays.',
      looseChange: 'Two coins lie on the page. Hit both of those squares with one slash, and you get candy.',
      candyWrapper: 'Candy you spend in a fight makes your next hit harder. Tap the wrapper, and you eat one.',
      allowance: 'Every fight gives you a small job to do. Do it, and you get candy.',
      lunchMoney: "Get rid of their O's. Every one that goes drops a candy.",
      candycane: 'Pay for it with candy, and your next X hits harder, and nobody can rub it out.',
      vendingKey: 'Put candy in during a fight, and something for your pocket falls out. It works once.',
      piggyBank: 'The more candy you keep, the harder you hit.',
      tutor: 'Pay him candy, then slash. The kind of line you hit with gets stronger, for the whole day.',
      bicorneHat: "Pay with candy, and more than one X rides onto the page. The next time it costs double.",
      whoopee: 'Every time you lose hearts, it hurts them too.',
      gum: 'When you are low on hearts, their lines cost you fewer of them.',
      ribbon: 'Whenever they bite you or take one of your X\'s, your next hit gets harder.',
      toothFairy: "Three O's in a row bite: you lose hearts. With this you get candy for it.",
      stopwatch: 'The bell rings early. From then on every turn costs you hearts, but you hit much harder.',
      bandaid: 'The fewer hearts you have left, the harder you hit.',
      twoFaces: "When they bite you, their O's change sides: for a turn they count as X's in your lines.",
      dodgeball: "Tap it to throw the whole page at them. Every X on it hits at once, like one long line. It costs you hearts.",
      pocketVoid: 'An X they take from you is not lost. Next turn you get it back, and it hits harder.',
    },
    sticker: {
      goldStar: 'Slash a line that runs through this square, and the whole hit counts double.',
      smiley: 'Slash a line through this square and you get candy, once in every fight.',
      wetSpot: 'This square is always soaked. One hit, and an X comes back up by itself.',
      skunk: 'They never write on this square, and nobody can take your X away from it.',
      dino: 'Every fight begins with an X of yours on this square.',
      unicorn: 'Write your X on this square, and you may write a second one at once. It works once in every fight.',
      rainbow: 'As long as nobody writes on this square, it counts as an X of yours.',
      cupcake: "If their three O's in a row run through this square, they cost you no hearts.",
    },
    contraband: {
      juiceBox: 'Drink it, and you get hearts back. In a fight or on the way there.',
      stinkBomb: 'Open it in a fight, and they write nothing at all on their next turn.',
      whiteOut: 'Choose a row or a column. Every O in it disappears.',
      energyDrink: "This turn you write three X's, not one.",
      waterBalloon: 'Throw it at four squares. They soak up ink, and a square with enough ink writes an X by itself.',
      paperPlane: 'Pick up any X or any O, and put it down on an empty square.',
      highlighter: 'Your next hit is three times as hard. Save it for a big one.',
      popRocks: 'When ink comes back up and hits by itself, it does not stop there. It hits again, and again.',
      loadedDie: "The pencil shows where their next O's will go. Roll this, and they land where they do no harm.",
      doctorsNote: 'When your last heart is gone, this sends you back to your seat with one. It works by itself.',
    },
    /* a cheat sheet: that kind of hit is stronger from now on */
    move: {
      straight: 'From now on you hit harder whenever you slash three in a row, across or down.',
      slant: 'From now on you hit harder whenever you slash a slanted three.',
      long: 'From now on you hit harder whenever you slash four or more in one line.',
      double: 'From now on you hit harder whenever you slash two lines at once.',
      strike: 'From now on it hits harder whenever ink comes back up and strikes by itself.',
      steal: 'From now on you hit harder after you write on a square they have pencilled.',
    },
  };
  W.plainOf = (id, kind) => (W.plain[{ trophy: 'trinket', sheet: 'move' }[kind] || kind] || {})[id] || '';
  /* The words of a sentence that can be touched: [{id, from, to, loud}], counted in words between blanks. What belongs together is one piece ("soaks one layer deeper"), nothing comes twice.
     loud: written in blue. Not more than two, or a card looks like a ransom note */
  const WORD = {}; Object.keys(W.glossary).forEach((id) => W.glossary[id].words.forEach((w) => { WORD[w] = id; }));
  W.known = (text) => {
    const list = String(text).split(/\s+/).filter(Boolean), bare = list.map((w) => w.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '')), out = [], rank = Object.keys(W.glossary);
    for (let i = 0; i < list.length; i++) {
      const two = i + 1 < list.length && !/[.:?!,]$/.test(list[i]) && WORD[bare[i] + ' ' + bare[i + 1]], id = two || WORD[bare[i]]; if (!id) continue; const to = two ? i + 1 : i, old = out.find((q) => q.id === id);
      if (!old) out.push({ id, from: i, to }); else if (i - old.to < 3 && !list.slice(old.to, i).some((w) => /[.:?!]$/.test(w))) old.to = to; if (two) i++;
    }
    out.slice().sort((a, b) => rank.indexOf(a.id) - rank.indexOf(b.id)).forEach((q, i) => { q.loud = i < 2; }); return out;
  };
  /* the sheet behind "how you play": the same sentences */
  W.help = {
    title: 'How you play',
    first: ['Now, or one more', 'Three in a row is loaded. Slash through it, or press STRIKE. Your pen leaves an X where it stops. Three again? Keep going.'],
    /* name, sentence, and which of the little pictures goes with it (LESSON in src/ui/menus.js) */
    rows: [['wait', 6], ['strike', 2], ['steal', 3], ['bell', 7], ['hearts', 4], ['candy', 5]].map(([k, pic]) => [W.glossary[k].name, W.glossary[k].say, pic]),
    words: 'What the words mean', signs: 'What the little pictures mean',
    foot: 'Press a square and stay: it does the sum for you. Only a tap writes.',
  };

  /* ============================================================ what do you bring? */
  /* short: where there is room for 18 letters. with: how the report card says it, "with a live frog". how: how it gets out from under the blanket (a proposal, the condition belongs to R.KITS) */
  W.kits = {
    backpack: { name: 'Your Backpack', with: 'your backpack', n: { candy: 10 },
      text: 'Start with one of three knickknacks and {candy} candy.', flavor: 'Nothing special about it. The zipper almost works.' },
    grandpa: { name: "Grandpa's Fountain Pen", short: "Grandpa's Pen", with: "Grandpa's fountain pen", n: { nth: '2nd', hearts: 20 },
      text: 'Ink comes back up at every {nth} layer, not every 3rd. Only {hearts:heart}.', flavor: 'It has never run dry. He says that like a warning.', how: 'Set off a Strike-Through of 4. Grandpa will hear about it.' },
    frog: { name: 'A Live Frog', with: 'a live frog', n: {},
      text: 'It hops one square a turn. Where it sits nobody writes and nobody rubs. Hit through it and it eats an O.', flavor: 'You set it free from Biology. It has not said thank you.', how: 'Beat Bea, or what becomes of her.' },
    cast: { name: 'A Broken Arm', with: 'a broken arm', n: { press: 1 },
      text: 'Everybody you beat signs the cast: +{press} press each, all day. No sleeping in Study Hall. It itches.', flavor: 'You told everyone it was a shark. It was a beanbag.', how: 'Get expelled. There are stairs out there.' },
    brother: { name: 'Your Little Brother', short: 'Little Brother', with: 'your little brother', n: { every: '3rd', eats: 1 },
      text: 'Every {every} turn he copies you: an X right next to your last one. After every fight he eats {eats} candy.', flavor: 'Mom had no sitter. Do not let go of his hood.', how: 'Score three lines with one hit.' },
    toolbox: { name: "Dad's Toolbox", with: "Dad's toolbox", n: { gadgets: 2, slots: 4 },
      text: 'Start with {gadgets} gadgets. Every gadget has one more use a fight. Only {slots} slots.', flavor: 'He thinks it is in the garage. He thinks the garage is locked.', how: 'Use five gadgets in one day.' },
    halloween: { name: 'Halloween Leftovers', short: 'Halloween Candy', with: 'Halloween leftovers', n: { candy: 28, per: 8, more: 2 },
      text: 'Start with {candy} candy. +1 press for every {per} you hold. Eddie has heard: everything costs {more} more.', flavor: 'It is April.', how: 'Hold 30 candy at once.' },
    cold: { name: 'A Cold', with: 'a cold', n: {},
      text: 'Every other turn you sneeze: a square soaks up a layer, and nobody comes near you with an eraser. Healing is halved.', flavor: 'Everybody gave you their seat. And the seats around it.', how: 'Get to period 3. It is going around.' },
    twin: { name: 'Your Twin', with: 'your twin', n: { hearts: 18 },
      text: "Two X's on the first turn of every fight. {hearts:heart}, and you share them.", flavor: 'One of you is supposed to be at the dentist.', how: 'Beat Ida and Ada.' },
    shoebox: { name: 'A Shoebox. Something Is in It', short: 'A Shoebox', with: 'a shoebox', n: { grade: 'A' },
      text: 'A rare knickknack at grade {grade}. No peeking before the first fight, no selling it. After every boss it is something else.', flavor: 'It has air holes. You did not make them.', how: 'Beat two bosses in one day. Something will follow you home.' },
    nothing: { name: 'Nothing. You Forgot It Is a School Day', short: 'Nothing', with: 'nothing at all', n: { slots: 6, usual: 5 },
      text: '{slots} slots instead of {usual}. No candy, no knickknack.', flavor: 'Pajamas. The ones with the ducks.', how: 'Beat the principal. Then sleep in.' },
    note: { name: 'A Note from Mom', with: 'a note from Mom', n: { hearts: 24 },
      text: 'Once a period, walk past a class or Detention and still get paid. Only {hearts:heart}.', flavor: 'It is signed "My Mom."', how: 'Sleep in Study Hall twice in one day. Somebody will call Mom.' },
  };
  W.bring = {
    title: 'What do you bring?', sub: 'It is 7:41. The bus left at 7:40.', go: 'Take it', fresh: 'new on your bed', gone: 'The bed is empty. You have taken everything to school once.',
    locked: 'Not here yet. Finish a day, however it ends, and something else is lying on your bed.', honors: 'Honors', none: 'A normal day. Allegedly.', homework: 'Today everybody brings {with}.',
  };

  /* ============================================================ contraband: once, then it is gone. shout: in brush letters when it goes off */
  W.contraband = {
    juiceBox: { name: 'Juice Box', text: 'Get {hearts:heart} back.', n: { hearts: 8 }, flavor: "Emergency sugar. Break glass. It's cardboard.", shout: 'SLURP' },
    stinkBomb: { name: 'Stink Bomb', text: 'They write nothing on their next turn.', n: {}, flavor: 'Smells like a locker in June. It is from a locker, in June.', shout: 'WHO DID THAT' },
    whiteOut: { name: 'White-Out', text: 'Paint over every O in one row or column.', n: {}, flavor: 'For when you were never wrong.', shout: 'WHAT O?' },
    energyDrink: { name: 'Energy Drink', text: "Put down {places} X's this turn.", n: { places: 3 }, flavor: "It is one of Chip's. He has counted them.", shout: 'I CAN HEAR BLUE' },
    waterBalloon: { name: 'Water Balloon', text: 'Soak a 2x2 patch {deep} layers deeper.', n: { deep: 2 }, flavor: 'It has been in your back pocket. You sat down twice.', shout: 'SPLAT' },
    paperPlane: { name: 'Paper Plane', text: 'Fly one mark, yours or theirs, to any empty square.', n: {}, flavor: 'It was a test. It got a D. It flies like an A.', shout: 'CLEARED FOR TAKEOFF' },
    highlighter: { name: 'Highlighter', text: 'Your next hit gets ×{x} press.', n: { x: 3 }, flavor: 'If everything is highlighted, nothing is. This is not everything.', shout: 'THIS WILL BE ON THE TEST' },
    popRocks: { name: 'Popping Candy', text: 'Your next Strike-Through goes {n} links further.', n: { n: 2 }, flavor: 'Hold it to your ear. It is arguing.', shout: 'IT IS NOT DONE' },
    loadedDie: { name: 'Loaded Die', text: 'Rattle everything they have pencilled.', n: {}, flavor: 'It has six sides. All of them are six.', shout: 'SIX' },
    doctorsNote: { name: "Fake Doctor's Note", text: 'When your hearts run out, stay in school with {left}. Works by itself.', n: { left: 1 }, flavor: 'Diagnosis: Tuesday.', shout: 'EXCUSED' },
  };

  /* ============================================================ moves: the six ways to hit. sheet: what somebody wrote on the cheat sheet, hand: whose hand it was */
  W.moves = {
    straight: { name: 'Straight', text: 'Three in a row or a column.', flavor: 'The sandwich of lines.', sheet: 'Go right. Keep going right.', hand: 'Dash' },
    slant: { name: 'Slant', text: 'Three on a diagonal.', flavor: 'Nobody ever looks there. Look there.', sheet: 'Tip your head over. There it is.', hand: 'Newt' },
    long: { name: 'Long One', text: 'Four or more in one line.', flavor: 'Leave the gap. Leave it. Leave it. Now.', sheet: 'Fill in the middle LAST.', hand: 'Dot' },
    double: { name: 'Double', text: 'Two lines or more with one X. They multiply.', flavor: 'One pencil, two problems. Both theirs.', sheet: 'Use the same X twice. They never check.', hand: 'Cal' },
    strike: { name: 'Strike-Through', text: 'Ink comes back up and scores again, all by itself.', flavor: 'You did that. Say you meant to.', sheet: 'Dark blue is soaked. Hit it again.', hand: 'Molly' },
    steal: { name: 'Steal', text: 'Your X on the square they had pencilled. Your next hit gets more ink.', flavor: 'It had their name on it. In pencil.', sheet: "It's only pencil.", hand: 'Eddie' },
  };
  /* what is called out while a hit lands. {n} links */
  W.calls = {
    lines: ['', '', 'DOUBLE', 'TRIPLE', 'QUAD', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'], long: ['', '', '', '', 'FOUR LONG', 'FIVE LONG', 'WALL TO WALL'], strike: 'STRIKE-THROUGH ×{n}', back: 'BACK TO BACK', steal: '{whose} SQUARE', level: '{name} is level {n} now.',
    then: ['', '', 'then again', 'then again, and again', 'then {n} times more'], thenShort: ['', '', 'then again', 'then twice more', 'then {n} more'],      // how a blow goes on by itself, after the first of it
    round: 'ROUND {n} OF {of}', lastRound: 'LAST ROUND', down: 'DOWN!',
    ends: { it: 'ends it', round: 'ends the round', you: 'ends you' }, ending: { it: '{n}. That ends it.', round: '{n}. That ends the round.', you: 'That ends you.' }, loads: 'this loads {n}',
  };

  /* ============================================================ stickers. A name has room for 12 letters, a sentence for 50 */
  W.stickers = {
    goldStar: { name: 'Gold Star', text: 'A hit that runs through it counts double.', flavor: 'You gave it to yourself. It still counts.' },
    smiley: { name: 'Smiley', text: 'Score through it, once a fight: +{n} candy.', n: { n: 1 }, flavor: 'It has seen what you did. It is smiling anyway.' },
    wetSpot: { name: 'Wet Spot', text: 'Never dries. One score, and an X comes back up.', flavor: 'Nobody has asked what it is.' },
    skunk: { name: 'Skunk', text: 'They never write here. Nothing can take your X off it.', flavor: 'Scratch and sniff. Somebody scratched. Everybody sniffed.' },
    dino: { name: 'Dinosaur', text: 'Every fight starts with an X of yours on it.', flavor: 'He was here first. He would like that noted.' },
    unicorn: { name: 'Unicorn', text: 'Put an X here and put another one. Once a fight.', flavor: 'She does not believe in taking turns.' },
    rainbow: { name: 'Rainbow', text: 'Counts as your X for as long as it is empty.', flavor: 'There is supposed to be something at the end of it. It is a third X.' },
    cupcake: { name: 'Cupcake', text: 'Their line through it does not bite.', flavor: 'Smells of strawberry. Tastes of sticker.' },
  };

  /* ============================================================ styles: how you look at the page */
  W.styles = {
    strike: { name: 'Strike-Through', text: 'Ink soaks in, comes back up as an X and hits again, all by itself.', flavor: 'You start it. It decides when it is done.' },
    double: { name: 'Double Trouble', text: 'Two lines, finished with the same X. Together they hit twice as hard.', flavor: 'Never do one thing at a time.' },
    long: { name: 'Long Ones', text: 'Four in a row, five in a row, the whole page. The longer, the harder.', flavor: 'Good things come to those who wait and then hit somebody.' },
    angles: { name: 'Angles', text: 'Slanted lines, from corner to corner, like a slide.', flavor: 'Tip your head. More. There.' },
    thief: { name: 'Thief', text: "Take the squares they want, and get rid of their O's.", flavor: 'You are only borrowing it. In front of them.' },
    show: { name: 'Show and Tell', text: 'Things you use yourself: tap one in the middle of a fight.', flavor: 'You brought enough for the whole class. You are not sharing.' },
    sweet: { name: 'Sweet Tooth', text: 'Candy that makes you hit harder, if you keep it or if you spend it.', flavor: 'Your dentist has your picture on the wall.' },
    sore: { name: 'Sore Loser', text: 'The more it hurts you, the harder you hit.', flavor: 'You are not crying. You are loading.' },
  };

  /* ============================================================ the map */
  W.stops = {
    class: { name: 'Class', text: 'A fight. Beat them and get paid.', go: 'Sit down' },
    detention: { name: 'Detention', text: 'A harder fight with somebody who never leaves. Pays a knickknack, and you get to sit down after.', go: 'Go in anyway' },
    event: { name: 'Something', text: 'Something is going on down there. Nobody will say what.', go: 'Go and look' },
    eddie: { name: 'Eddie', text: 'He sells. He buys. He sits in stall three.', go: 'Knock twice' },
    study: { name: 'Study Hall', text: 'Put your head down and heal, or learn something. Not both.', go: 'Find a quiet desk' },
    boss: { name: 'The boss', text: 'Everything on this map leads here. Sorry.', go: 'Take a deep breath' },
  };
  W.pays = {
    sheet: { name: 'Cheat sheet', text: 'One of your moves goes up a level.' },
    sticker: { name: 'Sticker', text: 'Goes on a square of your page and stays there all day.' },
    contraband: { name: 'Contraband', text: 'Works once. Fits in a pocket.' },
    candy: { name: 'Extra candy', text: '{n} more than usual.', n: { n: 6 } },
    trinket: { name: 'Knickknack', text: 'Pick one of three.' },
    trophy: { name: 'Trophy', text: 'Something of theirs. Pick one of three.' },
  };
  W.map = {
    /* one heading a period, in the hand of whoever passed you the note. 5 is the long hallway, 6 and on Summer School */
    period: {
      1: { name: 'First period', text: 'Start at the bottom. Everybody does.' },
      2: { name: 'Second period', text: 'They have started talking about you.' },
      3: { name: 'Third period', text: 'It smells like lunch. It is not lunch.' },
      4: { name: 'Last period', text: 'Nobody is running in the halls any more.' },
      5: { name: 'The long hallway', text: 'It was shorter this morning.' },
      6: { name: 'Summer School', text: 'It is July. Why are you here.' },
    },
    pick: 'Pick a way up.', next: 'Then you can go here.', gone: 'Too late for that one.', done: 'been there', you: 'you', walk: 'Go', note: 'Mom says you may skip this one.', mercy: 'No other way up.', rough: 'Heard about yesterday. Is going easy on you.',
    writes: '{n:O} a turn', bites: 'A line of theirs bites off {hearts:heart}.',
  };
  /* scribbled in the margin of the note, in pencil, by whoever had it before you. Short enough for one or two rows of the map */
  W.margins = [
    'you are here. sorry', 'eat this map if caught', 'if found, act normal', 'I got lost drawing this', 'shortcut (it is not)', 'do not wave back', 'do not feed the vent', 'locker 113 hums',
    'left. no. other left', 'more stairs down than up', 'viola waxed these', 'dash was here. and here. and', 'moe slept here (october)', 'warm spot. do not ask', 'that door is painted on', 'this stain moves',
    'there is no pool on the roof', 'ask the spider. she is nice', 'lost: 1 tooth. keep it', 'kevin??', 'I cried here (allergies)', 'the lunch line starts here', 'gwen can see this corner', 'the clock is lying',
    'free gum. look under it', 'if you hear an organ, walk', 'shh. the printer is asleep', 'last seen: my left shoe', 'timmy was here. he ate it', 'norm fell off his books here', 'rhodes, if you read this: UP', 'somebody lives in here',
    'mom says hi', 'the fish knows', 'this wall was a door', 'the left fountain. LEFT', 'they painted over the window', 'I owe this hallway an apology', 'X marks nothing here', 'brick says hi. give him candy',
  ];

  /* ============================================================ the ones who are always in there. R.SUBJECTS[id] = { title: 'Detention', student: name, twist: trick }
     who: under the name on the map and in the yearbook, for the sixteen others as well. short: the trick, for the map and the strip: what will happen on the page, said from the side of my X or his O, so that reading it once is enough. One line on the narrowest phone (290 px of Fell at 16 px, some 44 letters), no numbers in braces. worse: from half health on.
     For the sixteen: text of the trick is one sentence of at most twelve words. special, what the boss does when the count is down: short stands beside the count, worse is what changes from half health on.
     src/rules/subjects.js reads text and worse from here, as detention.js does for the nine */
  W.people = {
    history: { who: 'Nine books. One of them is about you.', trick: { name: 'Cavalry', short: 'Every 3rd O is a pair. Block one, stop both.', n: { every: '3rd' },
      text: 'Every {every} O takes two squares: block one and neither comes.' },
      special: { name: 'Grande Charge', short: "O's fill the marked squares", n: {}, text: 'Three squares of a row are marked. Every one that is still empty gets an O. Stand in the way.', worse: 'the whole row.' } },
    myth: { who: 'Toga. Do not say bedsheet.', trick: { name: 'Winged Sandals', short: 'Every 3rd O hops along its arrow. Block it.', n: { every: '3rd' },
      text: 'Every {every} O has wings and hops to where its arrow points.' },
      special: { name: 'Thunderbolt', short: "your marked X's burn", n: {}, text: "Your two best X's are marked. Lightning takes them, ink and all. Strike first, or rattle her and the best one is safe.", worse: 'three.' } },
    biology: { who: 'Looking for Kevin. Have you seen Kevin?', trick: { name: 'Mice', short: 'Every 2nd O runs to loaded lines. Squash it.', n: { every: '2nd' },
      text: 'Every {every} O is a mouse and runs to your loaded lines.' },
      special: { name: 'Stampede', short: 'a mouse in every marked square', n: {}, text: 'Three squares are marked. Every one that is still empty gets a mouse. Sit there first, or have a line ready to run them over.', worse: 'four.' } },
    physics: { who: 'Hangs from the ceiling. On purpose.', trick: { name: 'Gravity', short: 'Everything falls to the bottom.', n: {},
      text: 'Everything falls, and falls again when a line clears.' },
      special: { name: 'Falling Apple', short: 'the apple crushes the top mark', n: {}, text: 'A column is marked. An apple squashes whatever is on top and stays there as an O. Strike first, or put something else on top.', worse: 'it goes through two.' } },
    chemistry: { who: 'Has drawn her eyebrows on herself.', trick: { name: 'Volatile Square', short: 'An X on bubbles is double. Wait, and it sinks.', n: {},
      text: 'An X on the bubbles counts double now, or soaks in overnight.' },
      special: { name: 'Acid Bath', short: 'everything marked dissolves', n: {}, text: 'A 2x2 patch is marked. Everything on it dissolves into the paper, and the patch is shut for a turn. Strike first, or let it soak.', worse: 'two turns.' } },
    math: { who: 'Eleven fingers. He has checked.', trick: { name: 'Order of Operations', short: '×2 and ÷2 move on every turn. Strike on ×2.', n: {},
      text: 'Each turn ×2 moves on by one line, and ÷2 follows it.' },
      special: { name: 'Carry the Zero', short: 'the marked row goes to zero', n: {}, text: 'A row is marked. Everything written in it is gone, and half of its ink. Cash it in, or write somewhere else.', worse: 'all of its ink.' } },
    art: { who: 'Still on the same empty canvas.', trick: { name: 'Golden Frame', short: 'Slash through the frame and you hit double.', n: {},
      text: 'A stroke through the golden frame hits twice as hard.' },
      special: { name: 'Paint Over', short: "your marked X's become O's", n: {}, text: "Two of your X's are marked. They are repainted as O's. Use them first, or keep a line ready to run over the paint.", worse: 'three.' } },
    music: { who: 'First chair. Nobody asks how.', trick: { name: '4/4 Time', short: 'Every 4th turn you hit double, they add an O.', n: { every: '4th' },
      text: 'Every {every} turn your hits count double, and they write one more.' },
      special: { name: 'Crescendo', short: "extra O's, more every turn", n: {}, text: 'One extra O, then two, then three, then a rest. All of it pencilled. Make some room before the loud part.', worse: 'the loud part comes twice.' } },
    gym: { who: 'Up since four. Has not sat down.', trick: { name: 'Dodgeball', short: 'Every 3rd turn a ball knocks out a loaded X.', n: { every: '3rd' },
      text: 'Every {every} turn a ball flies at what you have loaded.' },
      special: { name: 'Wind Sprints', short: 'two moves, and a shorter bell', n: { bell: 2, mad: 3 }, text: 'He writes twice in one turn, and the bell comes {bell} turns sooner. Take one of the squares he has pencilled and he trips.', worse: '{mad} turns sooner.' } },
    lunch: { who: 'Half asleep. Runs the whole table.', trick: { name: 'Slop', short: 'Every 3rd turn slop shuts an empty square.', n: { every: '3rd', turns: 2 },
      text: 'Slop shuts a square for {turns} turns and leaves it darker.' },
      special: { name: 'Mystery Meatloaf', short: 'slop eats what is marked', n: { heal: 4 }, text: 'Three squares are marked. Slop buries them, eats what is there, and heals her {heal}% for every X in it. Strike first, or feed her nothing.', worse: 'four.' } },
    geography: { who: 'Left home on Tuesday. Almost here.', trick: { name: 'Continental Drift', short: 'The marked row or column slides every turn.', n: {},
      text: 'Each turn the marked row or column slides on by one square.' },
      special: { name: 'Tectonics', short: 'every row slides', n: {}, text: "Every row slides one square: left, right, left, right. Put your X's where they are going to be, or strike before.", worse: 'two squares.' } },
    astronomy: { who: 'Has been watching you since the bus.', trick: { name: 'Orbit', short: 'Every 2nd turn the outer ring moves by one.', n: { every: '2nd' },
      text: 'Every {every} turn the outer ring of the page turns one square.' },
      special: { name: 'Black Hole', short: 'everything is dragged inward', n: { turns: 2 }, text: 'The center is marked. Every mark is pulled one square in, and the center is shut for {turns} turns. Strike first, or let it pull a line together.', worse: 'it pulls twice.' } },
    literature: { who: 'Has read how this ends.', trick: { name: 'Nevermore', short: 'Where you score, nobody can write for a turn.', n: {},
      text: 'Where you have just scored, nobody writes for a turn.' },
      special: { name: 'Murder of Crows', short: 'the crows take what is marked', n: {}, text: 'Three crows sit down on marks, yours or theirs. Each one flies off with whatever is under it. Strike first, or rattle him and the best one stays.', worse: 'four.' } },
    drama: { who: 'Is crying. Is not really crying.', trick: { name: 'Masks', short: 'One pencilled O is a fake. It never comes.', n: {},
      text: 'One pencil mark is lying, and there is one eraser too many.' },
      special: { name: 'Role Reversal', short: "marked X's and O's trade places", n: {}, text: "Three squares are marked. The X's on them become O's, and the O's become X's. Use yours first, or let hers finish your line.", worse: 'four.' } },
    computers: { who: 'Ten cans, and it is not even lunch.', trick: { name: 'Bug', short: 'Your X goes in one glitch and out the other.', n: {},
      text: 'What goes in at one glitch comes out at the other.' },
      special: { name: 'CTRL+Z', short: "your marked X's are undone", n: {}, text: "Your last two X's are marked. Then they never happened. Strike first, or rattle it and the last one stays.", worse: 'two pop-ups open as well.' } },
    principal: { who: 'He is expecting you. He is always expecting you.', trick: { name: 'Confiscated', short: 'Each round he locks away one knickknack.', n: {},
      text: 'The knickknack that has helped you most goes in his drawer.' },
      special: { name: 'Permanent Record', short: 'he signs every flag you have not', n: {}, text: 'Three squares are flagged. He signs every one you have not taken with an O. After that he does the special of every boss you beat today.', worse: 'four flags.' } },
    brick: { name: 'Brick', title: 'Detention', who: 'Third time in fifth grade. He likes it here.', trick: { name: 'Shakedown', short: 'Turns without a hit cost 1, 2, then 3 candy.', n: { n: 1 },
      text: 'A turn without a hit costs you {n} candy, the next one 2, then 3. No candy? He takes hearts. Beat him and the candy comes back, and a bit more.' }, worse: 'Now it starts at 2 candy.' },
    twins: { name: 'Ida and Ada', title: 'Detention', who: "They finish each other's", trick: { name: 'Both or Neither', short: 'Every O has a twin. Block one, stop both.', n: {},
      text: 'They write every O twice: once here, once in the mirror. Take either square and they lose both.' }, worse: 'Now the mirror runs from corner to corner.' },
    gwen: { name: 'Gwen', title: 'Detention', who: 'Hall monitor. She gave herself detention. For running.', trick: { name: 'No Running', short: 'An X on the taped squares costs 2 hearts.', n: { hearts: 2 },
      text: 'Every turn she closes one row or column. You may still write there. Every X costs you {hearts:heart}, also the one your pen leaves behind.' }, worse: 'Now she closes two.' },
    grout: { name: 'Mr. Grout', title: 'Detention', who: 'The janitor. He is not in trouble. He just never leaves.', trick: { name: 'Mop', short: 'He wipes the marked squares. Strike first.', n: { every: '3rd' },
      text: 'Every {every} turn he mops a row or column. Marks, ink, everything in it is gone. He puts the sign up two turns before.' }, worse: 'Now he mops every other turn.' },
    kyle: { name: 'Kyle', title: 'Detention', who: 'The substitute. No, just Kyle.', trick: { name: 'Whatever, Man', short: 'His board says which lines count. It changes.', n: { every: '3rd' },
      text: 'Every {every} turn he changes what counts. The next rule is already on the board behind him.' }, worse: 'Now he changes it every other turn.',
      /* on the board, in his hand, exactly as src/subjects/kyle.js draws it. note: under it, smaller, wherever there is room for one */
      rules: { any: { board: 'WHATEVER', note: 'normal rules I guess', text: 'Everything counts.' }, slant: { board: 'ONLY DIAGONALS', note: 'be yourself', text: 'Only diagonals count.' }, four: { board: 'ONLY FOURS', note: 'dream bigger', text: 'Only lines of four or more count.' },
        double: { board: 'EVERYTHING ×2', note: 'good vibes', text: 'Everything counts double.' }, swap: { board: 'O = X', note: 'we are all marks', text: "O's count as X's. And the other way round." } } },
    nibbles: { name: 'Mr. Nibbles', title: 'Detention', who: 'The class hamster. Nobody closed the cage.', trick: { name: 'Cheeks', short: 'He eats the X or O his paw prints lead to.', n: {},
      text: 'Every turn he waddles one square and eats what is there, yours or theirs. Paw prints show where. Nobody can write under him.' }, worse: 'Now he is hungry. Two squares.' },
    percy: { name: 'Percy', title: 'Detention', who: "Teacher's pet. He asked to be here.", trick: { name: 'Ooh! Me! Me!', short: 'His O goes exactly opposite your last X.', n: {},
      text: 'Wherever you leave your last X, his next O goes exactly opposite, through the middle of the page.' }, worse: 'Now he adds an O wherever he likes.' },
    moe: { name: 'Moe', title: 'Detention', who: 'Asleep since October. Let him.', trick: { name: 'Do Not Wake Him', short: "No O's until hits or loaded lines wake him.", awake: "Awake. {os} O's a turn.", n: { os: 3 },
      text: "He writes nothing until you have taken a quarter of his health, or held too many loaded lines. They tremble. Awake he writes {os} O's a turn." }, worse: 'The other eye opens. It finds the eraser.' },
    timmy: { name: 'Timmy', title: 'Kindergarten', who: 'He is five.', trick: { name: 'Crayons', short: "No tricks. Just his O's against your X's.", n: {}, text: 'He mostly eats the crayons.' }, worse: '' },
  };

  /* ============================================================ what happens in the hallway
     choices: label on the scrap, gives and costs in so many words. Where luck has a say n.win and n.lose are the chances in per cent, printed beside them.
     after: how it ends. won / lost where it can go two ways. {thing} is the name of the knickknack it is about, {move} of a move */
  W.events = {
    vending: {
      title: 'B4 Has Been Stuck Since Spring', n: { candy: 4, win: 60, lose: 40, hearts: 6 },
      text: 'He hangs in there by one corner and counts the days on the glass. The whole school has paid for him. The whole school has also kicked.',
      choices: {
        pay: { label: 'Pay like a person', gives: 'One contraband', costs: '{candy} candy', after: 'It hums. It thinks. It drops the thing next to B4. B4 shuts his eyes.' },
        shake: { label: 'Shake it', gives: 'Two contraband', costs: 'It falls on you: {hearts:heart}', won: 'Two at once. Neither of them is B4. He is upside down now.', lost: 'It falls on you, slowly, as if it had thought about it. B4 has never been this close to anybody. He is smiling.' },
      },
    },
    lostfound: {
      title: 'Lost and Found', n: {},
      text: 'There is a kid in the box, under three hats. The tag says 1974. Nobody has asked for him yet. He is holding something you would know anywhere.',
      choices: {
        take: { label: 'That is mine', gives: 'Your {thing}, at grade C', costs: '', after: 'He lets go, one mitten at a time, and waves. It is a bit sticky. It missed you.' },
        dig: { label: 'What else is in there?', gives: 'A common knickknack, any one', costs: '', after: 'He dives. Things fly. He comes up with this, and he has never been so proud.' },
      },
    },
    firedrill: {
      title: 'Fire Drill', n: { heal: 5, candy: 12, hearts: 4 },
      text: 'The alarm goes off. Everybody walks out in two neat lines and stands in the rain. Almost everybody. One of the coats is whistling.',
      choices: {
        out: { label: 'Walk out like everybody', gives: '{heal:heart} back', costs: '', after: 'You stand in the rain for nine minutes, next to somebody very warm. Best class of the day.' },
        coats: { label: 'Go through the coats', gives: '{candy} candy', costs: '{hearts:heart}', after: 'You got the candy. He got something up his nose. He says sorry with his eyebrows. You have none left to answer with.' },
      },
    },
    photo: {
      title: 'Class Photo', n: { hearts: 3, levels: 2 },
      text: '"Watch the birdie," says somebody under a black cloth. The birdie wears a bow tie. It has been watching you for a while now.',
      choices: {
        smile: { label: 'Smile', gives: 'Pick a sticker', costs: '', after: 'It came out nice. The birdie blinked. You get a sticker. It gets a talking to.' },
        face: { label: 'Make a face', gives: 'A random move goes up {levels:level}', costs: '{hearts:heart}', after: 'The lens cracks. The birdie faints. {move} goes up, and your face stays like that until lunch. They always said it would.' },
      },
    },
    swap: {
      title: 'Swap Meet Behind the Gym', n: {},
      text: 'Three gentlemen in hats. They wear the masks all day. Three paper bags, and one of the bags is moving. "No names," says the one with the beans.',
      choices: {
        swap: { label: 'Put one down', gives: 'One of three, just as rare', costs: 'The knickknack you put down', after: 'Nobody shakes hands. He bites it. It is real. It goes under the hat.' },
        leave: { label: 'You saw nothing', gives: 'Nothing', costs: '', after: 'They pull the lid shut from the inside. One of them is still looking.' },
      },
    },
    nurse: {
      title: 'The Nurse Is Not a Nurse', n: { heal: 6, candy: 9 },
      text: 'She has the hat. She has the tears. She has a great many teeth. "So where does it hurt," she says, "and is it tender?"',
      choices: {
        bandage: { label: 'A bandage, please', gives: '{heal:heart} back', costs: '', after: 'It has a heart on it, and it helps. She only licked it once.' },
        good: { label: '"The good stuff"', gives: 'All your hearts back', costs: '{candy} candy', after: 'You have never felt better, or seen such lovely hair. Do not look at her hands.' },
      },
    },
    gum: {
      title: 'Gum Under the Desk', n: { max: 4, candy: 4 },
      text: 'It has been there since before you were born. It is still warm. It winks.',
      choices: {
        chew: { label: 'Chew it', gives: '+{max:heart}, for good', costs: 'Everybody saw. Your next fight pays no candy', after: 'It tastes like 1988. You feel stronger. Everybody is looking at you. So is the gum.' },
        peel: { label: 'Peel it off politely', gives: '{candy} candy', costs: '', after: 'It lets go of {candy} candy. It wears the paper like a scarf, and the scarf looks good.' },
      },
    },
    closet: {
      title: "The Janitor's Closet", n: { hearts: 5, candy: 8 },
      text: 'Unlocked, for once. Mops. A chair. A photo of a clean floor, in a frame. And on the top shelf, behind the bleach: tape.',
      choices: {
        tape: { label: 'Climb up', gives: 'A strip of tape', costs: '{hearts:heart}, in bleach', after: 'You got the tape. The bucket got you.' },
        scrub: { label: 'Scrub your page', gives: '{candy} candy', costs: 'One of your stickers', after: 'Mr. Grout watches you clean. He wipes away a tear. He mops up the tear.' },
      },
    },
    armwrestle: {
      title: 'Arm Wrestling', n: { bet: 6, back: 14, win: 50, lose: 50 },
      text: "A table, two chairs and Brick's little sister. She is seven. There is a line of big kids holding ice on their hands.",
      choices: {
        candy: { label: 'Bet {bet} candy', gives: '{back} candy back', costs: 'All of it gone', won: 'She looks at her hand. Then at you. "Again," she says. You leave quickly.', lost: 'You did not see it happen. Nobody saw it happen. It was very fast.' },
        thing: { label: 'Bet a knickknack', gives: 'It goes up a grade', costs: 'It goes down a grade', won: 'She bends your {thing} into shape. A better shape.', lost: 'Your {thing} is flatter now. So are you.' },
      },
    },
    answers: {
      title: 'The Answer Key', n: { levels: 2, lose: 40, hearts: 7, one: 1 },
      text: 'It is lying in the copier. Every answer to every test this year, still warm. The hallway is empty. The hallway is never empty.',
      choices: {
        copy: { label: 'Copy it', gives: 'Pick a move: up {levels:level}', costs: 'You get caught: {hearts:heart}', won: 'Nobody saw. The answer was C. It was always C.', lost: 'The copier jams. The copier screams. You run with what you have.' },
        back: { label: 'Put it back', gives: 'A random move goes up {one:level}', costs: '', after: 'You only looked at one page. You cannot unlook.' },
      },
    },
    secondgrader: {
      title: 'A Second Grader Is Crying', n: { candy: 5, hearts: 2, found: 5 },
      text: 'She is sitting on the stairs. Her lunch is on the other stairs.',
      choices: {
        give: { label: 'Give her {candy} candy', gives: 'Her best sticker', costs: '{candy} candy', after: 'She gives you the one she was saving. She does not say what for.' },
        walk: { label: 'Walk on', gives: '{found} candy she dropped', costs: '{hearts:heart}. You know why', after: 'Nobody saw. Well. You did.' },
      },
    },
    forge: {
      title: 'Forge a Signature', n: {},
      text: 'There is a package at the front desk, and it wants a grown-up\'s signature. The secretary holds out a pen and looks the other way. She is chewing.',
      choices: {
        sign: { label: 'Sign as your mother', gives: 'What is in it: {thing}', costs: 'Gum in your hair: one slot less until the next boss', after: '"She is getting better at this," says the secretary. Then you feel the gum.' },
        leave: { label: 'Leave it', gives: 'Nothing', costs: '', after: 'It will be there until June. So will she.' },
      },
    },
    capsule: {
      title: 'The Time Capsule', n: { hearts: 4 },
      text: 'The class of 1974 buried a box under the flagpole. The sign says DO NOT OPEN UNTIL. The rest of the sign is missing.',
      choices: {
        bury: { label: 'Bury something', gives: 'It is there tomorrow, a grade higher', costs: 'One knickknack, for today', after: 'You pat the dirt. Tomorrow somebody will be so happy. It is you.' },
        dig: { label: 'Dig theirs up', gives: 'An uncommon knickknack, any one', costs: '{hearts:heart}', after: 'There is a note in the box as well. It says "Put it back."' },
      },
    },
    trenchcoat: {
      title: 'Two Kids in a Trench Coat', n: { hearts: 9, candy: 6 },
      text: '"Good day, fellow adult," says the top half. The bottom half sneezes. "We are here to do one business."',
      choices: {
        deal: { label: 'Do one business', gives: 'What is under the coat: {thing}', costs: '{hearts:heart}', after: 'You shake hands on it. The hand comes off. It is a mitten on a ruler.' },
        tell: { label: 'Tell on them', gives: '{candy} candy', costs: '', after: '"Run, legs," says the top half.' },
      },
    },
  };

  /* why a scrap can not be picked up, in four words */
  W.why = {
    candy: 'You have {n} candy.', hearts: 'You have {n:heart}.', thing: 'You carry nothing.', bet: 'Nothing above a C.', sticker: 'No sticker on it.', full: 'Your case is full.', squares: 'No square left for it.', pockets: 'Your pockets are full.', best: 'It is A+ already.', all: 'Nothing left to learn.', gum: 'You have gum already.', fullHearts: 'You feel fine.', twice: 'Once is enough.',
  };

  /* ============================================================ what lies on your desk */
  W.desk = {
    /* [heading, one of these under it] */
    trinket: ['Pick one', ['Take something that is not yours.', 'It fell out of their desk. You were holding the desk.', 'They will not notice until spring.', 'One. The other two have been counted.', 'They owe you this. They do not know it yet.', 'They said you could. They said it with their eyes shut.']],
    detention: ['Pick one', ['It was in the drawer marked EVIDENCE.', 'Confiscated in 1998. Still ticking.', 'Nobody is ever coming back for these.', 'There is a list of who owns this. You ate the list.']],
    /* there is only one, so nothing can be picked */
    one: ['Take it or leave it', ['There is only the one.', 'It looked at you first.', 'Nobody else wanted it. Think about that.']],
    trophy: ['Take their thing', ['They will not be needing it.', 'It is still warm.', 'It looks smaller without them.', 'They had it engraved. It says MINE.']],
    kit: ['Pack one thing', ['It was under the bed. So was something else.', 'You have four minutes.', 'Mom said one.']],
    sheet: ['Pick a cheat sheet', ['Three people have been cheating. Choose a handwriting.', 'It is not cheating if it is folded.', 'Read it. Eat it. Forget who gave it to you.']],
    sticker: ['Pick a sticker', ['It goes on your page and stays there all day.', 'Peel carefully. You get one try at straight.', 'You are twelve. You are going to do it anyway.']],
    contraband: ['Something for your pocket', ['If anybody asks, it is a calculator.', 'Works once. So did the last kid who had it.', 'Do not sit down with this.']],
    candy: ['{n} candy', ['The bag has been opened, counted and closed again.', 'Not from a stranger. From somebody you beat.', 'Do not eat it all at once. Do not eat it at all. It is money.']],
    tape: ['A strip of tape', ['For two things that never asked to be one thing.', 'There is hair on it already.', 'It holds the whole building together. Now it is yours.']],
    hearts: ['{n:heart} back', ['You sat down for a minute. Nobody hit you.', 'The bell rang, and for once it was good news.', 'They grew back. Do not ask how.']],
    case: ['Your case', ['Everything you own. Mind the elastic.', 'It closes if nobody breathes.', 'One of these is still warm.', 'This used to be for pencils.', 'It is heavier than it was this morning.', 'Do not open it near your mother.']],
    stick: ['Stick it on', ['Any square. It stays there all day.', 'Straight, if you can. Nobody can.', 'It is coming to every class with you.', 'Rub it down with your thumb. Mean it.']],
    take: 'Take {thing}', up: '{thing} up to {grade}', leave: 'Leave it', instead: '{n} candy instead', rest: 'the other two', styles: 'goes with', best: 'You have that one at A+. Here is {n} candy.',
    /* a little picture has been touched, or the things behind "goes with" */
    same: 'Things with the same picture help each other.', pals: 'Your {things} and this one help each other.', goes: 'This goes, and {other} comes.', touch: 'Touch a card. Blue words will explain.', yours2: 'You have one. Two of the same melt into one, and that one is better.',
  };
  W.full = { title: 'No room', text: 'Your case is full. Which one goes?', give: 'Eddie gives you {n} for it.', keep: 'Keep what I have', slot: 'room', gum: 'gum' };
  W.pocket = { title: 'Your pockets', full: 'Both pockets are full. Use one or leave it.', empty: 'Lint.', ask: 'Use it now?', use: 'Use it', keep: 'Not yet', notNow: 'It would do nothing right now.', own: 'This one works by itself.' };

  /* ============================================================ tape, melting, selling */
  W.tape = {
    name: 'Tape', text: 'Tape two knickknacks together. Both work, and they share one slot. For ever.', flavor: 'It fixes everything. That is the problem with it.',
    button: 'Tape two together', first: 'Which one?', second: 'To what?', sure: '{a} and {b}. There is no peeling this off again.', go: 'Tape them', stop: 'Let go',
    pair: '{a} and {b}', taken: 'That one is already stuck on somebody.', none: 'You have no tape. Some bosses leave a strip behind.', left: '{n:strip} of tape',
    after: ['They are one thing now. Nobody asked them.', 'It holds. It should not hold.', 'Now they are stuck with each other. Like cousins.', 'Do not call it ugly. It can hear you, on both sides.', 'You used your teeth. It shows.', 'One of them has stopped ticking. The other one has started.'],
  };
  W.melt = {
    title: 'Two of the same', text: 'A second one melts into the first. It goes up a grade.', up: '{thing} is {grade} now.',
    lines: ['They hugged. Now there is one.', 'It knew itself at once.', 'Two went in. The better one came out.', 'Neither of them would say who started it.', 'You looked away for a second.', 'It is heavier than two. Nobody can explain that.'],
    best: 'It cannot get any better. Have {n} candy.',
  };
  W.sell = { button: 'Trade it in', text: 'You get half of what it is worth: {n} candy.', sure: 'Trade in your {thing} for {n} candy?', yes: 'Trade it in', no: 'Hold on to it', fight: 'Not in the middle of a fight.', box: 'Nobody may sell the box. The box was clear about that.', pair: 'They go together or not at all.' };

  /* ============================================================ Eddie's stall: what is written on things, not what he says */
  W.shop = {
    name: 'Stall three', buy: 'For sale', back: 'Back room', sell: 'He buys', leave: 'Flush', leaveSub: 'and go', sold: 'Sold', short: 'You are {n} short.', leaves: 'leaves you {n}',
    backText: 'One thing goes up a grade. One a visit, and dearer every time.', backUsed: 'That was your one. He has washed his hands.', backNone: 'Everything you own is already perfect. Eddie finds that suspicious.',
    sellText: 'He pays half. He has never paid more than half.', sellNone: 'You have nothing. He looked twice.',
    shake: 'Shake the coat', shakeText: 'Other things fall out. These do not come back.', shakeFlavor: 'Do not ask what the rattling is.', tape: 'One strip a day. He bites it off himself.',
  };

  /* ============================================================ Study Hall. asleep / learned: one of these when it is over */
  W.study = {
    title: 'Study Hall', text: 'It is warm. The clock is slow. The teacher is watching you with both eyes. He drew them himself.', either: 'One or the other. There is only the one desk.',
    rest: { label: 'Put your head down', gives: '{hearts:heart} back', itches: 'Not with that arm. It itches.', full: 'You are not tired. You have all your hearts.' },
    learn: { label: 'Open a book', gives: 'One knickknack up a grade, or one move up {levels:level}', n: { levels: 1 }, thing: 'A knickknack, up a grade', move: 'A move, up {levels:level}', none: 'You already know everything in here.' },
    leave: 'Tiptoe out',
    asleep: ['You were a horse in the dream. A good one.', 'You wake up with a staple in your cheek. You feel wonderful.', 'You dreamed of a hallway. It was this one.', 'You drooled on a map of Peru. Sorry, Peru.', 'Somebody has put a jacket over you. Nobody admits it.', 'You missed the whole thing. It was the best part.', 'For eleven minutes nobody wanted anything from you.'],
    learned: ['Something went in. You can hear it rolling around.', 'You understood it. Do not tell anybody.', 'It was on the last page. It is always on the last page.', 'Somebody had drawn a horse in chapter four. That helped.', 'He woke up with one eye and saw you reading. He will tell nobody.', 'You read it twice. The second time it read you.', 'You close the book. The book looks tired.', 'It turns out that you were holding it upside down all day.'],
  };

  /* ============================================================ Kindergarten: six tiny pages, by doing. Written in crayon, never more than ten words at a time. say, go: what to do.
     done: what just happened. timmy: what he says about it. early left bitten rubbed gone: something else happened, and that is fine as well */
  W.kindergarten = {
    title: 'Kindergarten', text: 'It started here.', skip: 'Skip', again: 'Back to Kindergarten', againSub: 'six small pages, crayons', again1: 'Again! Again!', no: 'Timmy. Timmy, no.', end: 'Timmy ate the page.', go: 'Now go to class.', ink: 'ink', press: 'press', lines: 'lines',
    pages: {
      line: { say: 'You are X. Slash through all three!', done: 'That hurt him. Good.', timmy: 'Ow! Do it again!' },
      sum: { say: 'How hard? Count the ink.', press: 'Long lines press harder.', go: 'Slash! Watch the number.', done: 'Ink times press. Always.', timmy: "That's more than a HUNDRED!" },
      /* HOLD is the real button. Then a finger that stays: it only looks, and a tap writes */
      hold: { say: 'Not yet! HOLD it.', his: 'Now he gets his turn.', look: 'Press here and stay.', tap: 'It does the sum for you. Now tap!', one: 'one line', two: 'two lines', four: 'Look at that!', done: 'Waiting pays. A little.', eraser: 'Erasers! Slash, quick!', rubbed: 'He rubbed one out. Slash the rest!', missed: 'He missed. Slash, quick!', gone: 'All rubbed out. Be quicker!', early: 'That was the small one. HOLD it.', timmy: 'I was going to ERASE that!' },
      turn: { say: 'Your pen leaves an X where it stops.', go: 'Pull right. Turn the corner. Do not lift!', left: 'To the right. Then turn down.', done: 'Two lines: times two!', timmy: 'You went round the CORNER!', sum: true },
      shiny: { say: 'This row is soaked with ink. Hit it again!', done: 'It writes itself. Again and again!', timmy: 'AGAIN! It did it AGAIN!' },
      pencil: { say: 'The pencil is his next O.', go: 'Three bite! Take his square.', bitten: 'Ow. That was the red line.', done: 'No red line, no bite.', timmy: 'That square was my FRIEND.' },
    },
  };

  /* ============================================================ the fight, in case a line waits on the page until you strike it (book, chapter 0). An offer: whoever builds the fight takes what fits */
  W.fight = {
    loaded: { name: 'Loaded', text: 'Three in a row is loaded. It goes off when you strike, not before.' },
    strike: { name: 'Strike', go: 'Strike', text: 'Slash through it. Everything that is loaded goes off at once.' },
    hold: { name: 'Hold', go: 'Not yet', text: 'Leave it loaded and build on. A full page takes all of it into the bin.', first: 'Hold it and write one more X. But their erasers get a bite.' },
    bell: { first: 'At 0 this bell rings. Then every turn bites: one heart, then two, then three.' },
    /* lettered right beside a finger: it has only looked; it has slashed where there is no line; it has touched the page when it was asked something else; and it has poked them, again and again */
    finger: { look: 'TAP TO WRITE', slash: 'SLASH THREE X’S', ask: 'STRIKE IT, OR HOLD IT?', poke: ['BOOP', 'HEY', 'RUDE', 'QUIT IT', 'MOM!', 'FINE.'] },
    through: { name: 'Through', text: 'Soaked ink comes back up, lines up by itself and goes again.' },
    onward: { name: 'One line all day', text: 'The stroke that finished the last one comes in on the other side, and leaves an X.' },
    warn: { full: 'No free square after their turn. What you hold goes in the bin.', bell: 'The bell is next. After it every turn bites.', hearts: '{n:heart} gone if you hold.', sure: 'Strike now and it is over.' },
    /* the page was full and everything loaded went with it */
    lost: ['The bin has never been hit that hard.', 'Nobody will ever know how big that was.', 'You had it. You had all of it.', 'It was going to be so good.'],
    /* first fight, in this order, each one only when it is true */
    coach: ['It is loaded. Slash through it with your finger.', 'Or leave it there and load another one.', 'Now both of them. One slash.', 'When the page is full, it all goes in the bin. Do not get too brave.'],
  };
  /* how far down a blow went, if it ever goes further than the paper: one short word, as big as the phone, and what is down there */
  W.deep = [['PAPER', 'Through the page.'], ['DESK', 'Through the desk. They only just sanded it.'], ['GUM', 'Some of it is older than you.'], ['ROOM 4', 'Somebody downstairs has a drop on his nose.'], ['CELLAR', 'So that is where the chairs go.'], ['BONES', 'The class of a very long time ago.'], ['HELLO', 'It came out on the other side. They waved.']];

  /* ============================================================ while something is being painted. One of these, never the same twice running */
  W.loading = ['Sharpening something.', 'Licking the pencil.', 'Looking for a dry page.', 'Somebody is in your seat. Asking nicely.', 'Waking the hamster. Carefully.', 'Copying from the left.', 'Finding out what class this is.', 'Unsticking the desk.', 'Counting the exits.', 'Blaming the printer.'];

  /* ============================================================ paper: what is printed, scribbled and carved */
  W.paper = {
    /* a detention slip: NAME, REASON. Contraband comes wrapped in one */
    slip: { title: 'DETENTION', name: 'Name', reason: 'Reason', names: ['You', 'You again', 'You know who', 'See above', 'Yes'],
      reasons: ['a noise', 'a second noise', 'breathing at somebody', 'a frog', 'the thing with the frog', 'asked why', 'ran, then walked, then ran', 'humming', 'was told', 'licking', 'knows what they did', 'looked innocent'] },
    pass: { title: 'HALL PASS', lines: ['Where to: out. Why: yes.', 'Good for one hall.', 'Not valid on stairs.', 'The bearer has to go.', 'Back by: probably.', 'If lost, so is the bearer.'] },
    receipt: { title: 'RECEIPT', lines: ['1 thing', 'tax: also a thing', 'no refunds', 'no eye contact', 'you were never here', 'thank you, come alone'] },
    sticky: ['do not lose this note', 'see other note', 'the other note', 'buy milk. apologize for milk', 'ask about the smell', 'feed him (who?)', 'it was tuesday all along', 'NOT the blue one', 'return the ladder', 'call mom. be brave'],
    folded: ['pass it on', 'do you like me: yes / also yes', 'not you. left. LEFT', 'burn after reading. no matches in school', 'I can see you reading this', 'he is looking. chew'],
    carved: ['help', 'help (older)', 'P. PAYNE 1974', 'norm was here first', 'this desk has won more than you', 'X + O', 'turn around', 'I was good today', 'class of never', 'sit up', 'ask the spider', 'do not carve'],
  };

  /* ============================================================ the report card. By what it was: D.lostTo. {who} the name on the page, {special} their boss trick, {n} turns or hearts */
  W.death = {
    line: ["Three O's in a row. You watched it happen.", 'The red line was there the whole turn, nice and thick.', 'Beaten at tic-tac-toe by {who}. It is on the notice board.', 'Beaten by three circles. They were not even good circles.', 'You had a pencil. {who} had a plan.'],
    bell: ['The bell rang. You were both still going.', 'School ended. You did not. {who} sent a bill.', 'Cause of death: punctuality.'],
    crumple: ['You ran out of page.', 'Cause of death: stationery.', 'You wrote until there was no paper left. Nobody stopped you.'],
    special: ['Finished off with {special}.', '{who} told you it was coming. In writing.', 'You read the warning. You read it very well.'],
    toll: ['Cause of death: jaywalking.', 'You crossed a closed row. It was closed.', '{who} has let your family know. On foot.'],
    shakedown: ['Out of candy. {who} took the rest.', 'Cause of death: no change.'],
    left: ['You left early. It has been noted.'],
  };

  /* ============================================================ the ladder, and the stars */
  /* Proposals: whoever owns R.HONORS and R.FEATS takes the ones whose rule exists */
  W.honors = {
    pencil: { text: "Everybody brings a second pencil. Two O's a turn from the {from} fight on.", n: { from: 'second' } },
    hearts: { text: 'You did not sleep. {n:heart} less.', n: { n: 4 } },
    torn: { text: 'Used notebooks. Every page has a corner torn off before you sit down.' },
    price: { text: 'Eddie has heard about inflation. Everything costs {n} more.', n: { n: 2 } },
    study: { text: 'Somebody is practicing the tuba. Sleeping in Study Hall heals {pct}%.', n: { pct: 20 } },
    bell: { text: 'Every bell rings {n} turns sooner.', n: { n: 2 } },
    early: { text: 'Early signs. Every kid already does the special of the boss inside them, once a fight.' },
    hp: { text: 'Everybody has {pct}% more health. The school board is watching.', n: { pct: 20 } },
    pay: { text: 'Budget cuts. Every fight pays {n} candy less.', n: { n: 1 } },
  };
  /* [name, what it takes], by the ids of R.FEATS (day/meta/stars.js) */
  W.feats = {
    kindergarten: ['Older Than Five', 'Beat Timmy. He would like you to know that he let you.'],
    firstPage: ['Present', 'Win a fight.'], firstBoss: ['Teacher Has Left the Building', 'Beat a boss.'], graduate: ['Last Bell', 'Beat Principal Payne.'], expelled: ['Expelled', 'Run out of hearts. It happens to the best of us.'],
    combo2: ['Two Birds', 'Score two lines with one hit.'], combo4: ['Four Birds, One Pencil', 'Score four lines with one hit.'], chain4: ['It Keeps Going', 'A Strike-Through of 4.'], chain10: ['It Will Not Stop Going', 'A Strike-Through of 10.'],
    longLine: ['Coloring Outside the Lines', 'Score a line of 6 or more.'], soaked: ['Soaked Through', 'Soak one square as deep as it goes.'], rattler: ['In Their Head', 'Steal five squares from the same person in one fight.'], streak: ['No Breaks', 'Score five turns in a row.'],
    quickie: ['Pop Quiz', 'Win a fight on your first turn.'], crumbs: ['Barely', 'Win a fight with 1 heart left.'], spotless: ['Spotless', 'Beat a boss without losing a heart.'],
    hoarder: ['Dentist on Speed Dial', 'Hold {n} candy at once.'], taped: ['Unlicensed Repair', 'Tape two knickknacks together.'], collector: ['Overpacked', 'Carry seven knickknacks at once. You have five slots. Think.'],
    soldAll: ['Everything Must Go', 'Beat a boss with an empty case.'], aplus: ['Straight A-Plus', 'Raise a knickknack to A+.'], level9: ['One Trick Pony', 'Get one move to level 9.'], pockets: ['Empty Your Pockets', 'Use two pieces of contraband in one fight.'],
    bothWays: ['Double Detention', 'Win two Detentions in one period.'], detention3: ['Repeat Offender', 'Win three Detentions in one day.'], goody: ['Goody Two-Shoes', 'Win the day without setting foot in Detention.'], noStall: ['Iron Bladder', 'Win the day without visiting Eddie.'],
    hamster: ['Do Not Tell the Class', 'Beat Mr. Nibbles.'], breakfast: ['Saturday Regulars', 'Beat all eight of Detention. Take your time. They have time.'], classPhoto: ['Class Photo', 'Beat all fifteen classmates. Nobody blinked.'],
    pajamas: ['Pajama Day', 'Win the day with nothing but your pajamas.'], honors8: ['Valedictorian', 'Win the day on Honors VIII.'], summer3: ['Endless Summer', 'Survive three periods of Summer School.'],
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
