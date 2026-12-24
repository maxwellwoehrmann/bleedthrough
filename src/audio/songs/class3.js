/* CLASS, PERIOD 3 — "Right Behind You". B flat minor, 84, swung. After lunch: warm, full, nobody is awake, and somebody with heavy shoes and a bunch of keys walks the rows.
 *
 * It is the tune of the whole game (X o X o X, hold, strike) after a heavy meal. The third X does not make it, it sinks half a step and stays there:   F - - d F d E~
 * and the strike comes too late, from behind. The bass has been copying your steps a beat after you, and when you stop, he takes one more:   .. F.   His X. Three in a row.
 * Then somebody winks (E F, very quick). Everything here is that half step: again a fourth higher (B flat g B flat g A~ .. B flat), then a yawn from the top of the
 * bassoon down to the cellar, and home by half steps, D flat C B~, and this time you and he set your feet down together.
 * In A2 he lets you wait for it. In A4 the tune is his (trombone) and it is you who walks behind him. At the end of B the half step is left hanging on purpose as well, and before "run".
 *   B      asleep: three notes in, one long note out, every breath begins lower, the clarinet sinks with the eyelids. The last breath in does not stop, and then you are awake
 *   A3     yawning is catching: bassoon, then the one who hums, then the trombone, each half a step deeper, and the class goes under
 *   hide   a fly hums the tune. Somebody swats it before the last note, so the shoes say it. They come nearer, half a tone at a time. A pencil falls
 *   run    now everybody knows: F D E F, all in one bar, with both feet
 *   turn   he hums the tune of the whole game in his sleep, and gets it right
 * The bass is heard on a phone because a damped guitar plays it an octave higher, and because of the shoes. The tune lies in the low middle and always has a copy an octave up.
 *   0.0  bass, shoes, keys, clock, a guitar that shimmers like a hot road   0.05 bassoon and a guitar with sunglasses on (the nylon one belongs to the map, and the map comes before and after)   0.1 clarinet, the hum   0.18 small kit   0.38 the trombone says the last word with him
 *   0.43 claps   0.45 snare, and the class shouts it   0.56 taiko   0.6 strings   0.66 growl   0.7 the trombone takes the tune to the cellar, the hats go into triplets   0.8 brass
 * Form as in class.js, bar for bar: intro 2 | A 8 | A2 8 | B 8 | A3 8 | hide 8 | run 8 | B2 8 | A4 8 | turn 4, back to A (68 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  /* a step is a heel on the floor and leather on lino, the second one is what a phone can say. A rest in front of a pattern: `late` bars */
  const step = (s) => ({ k: s, t: s }), late = (n, s) => '. | '.repeat(n) + s;
  const Q = '- . . . . . . .', M1 = 'F4 - - Db4 F4 Db4 E4< -', M2 = 'Bb4 - - Gb4 Bb4 Gb4 A4< -', H1 = 'F5 - - Db5 F5 Db5 E5< -', H2 = 'Bb5 - - Gb5 Bb5 Gb5 A5< -', L1 = 'F3 - - Db3 F3 Db3 E3< -', L2 = 'Bb3 - - Gb3 Bb3 Gb3 A3< -', WINK = "- . . . . . [E4 F4'@2] .";
  const YAWN = 'Db5/ - - - - Bb4 Ab4 Gb4 | F4 - - Eb4 C4 Eb4 A3 -', YAWN2 = 'Db5/ - - - E5 Db5 Bb4 Ab4 | F4 - - Eb4 C4 Eb4 A3 -', HOME = 'Db4 - - C4 Db4 C4 B3< - | - . Bb3 - - . . .';
  const HIGH = 'Db6/ - - - - Bb5 Ab5 Gb5 | F5 - - Eb5 C5 Eb5 A4 - | Db5 - - C5 Db5 C5 B4< - | - . Bb4 - - . . .', LOW = 'Db4/ - - - - Bb3 Ab3 Gb3 | F3 - - Eb3 C3 Eb3 A2 - | Db3 - - C3 Db3 C3 B2< - | - . Bb2! - - . . .';
  BT.Songs.class3 = {
    name: 'Right Behind You', bpm: 84, beats: 4, key: 'Bb minor', swing: 0.62, space: 'plate', gain: 4.2,
    delay: { time: 1, fb: 0.26, lp: 2300, hp: 420 }, tone: [6800, 19000], lift: 'kit:c',
    chords: {
      /* one voice of the guitar goes with the tune: F, E, and home only when the step has fallen */
      intro: 'Bbm6@3 Bbdim7 | Bbdim7 Bbm6@3',
      A: 'Bbm6@3 Bbdim7 | Bbdim7 Bbm6@3 | Ebm6@3 Ebdim7 | Ebdim7 Ebm6@3 | Gb7 | F7 | Bbm6@3 B7 | B7 Bbm6@2 F7',
      A2: 'Bbm6@3 Bbdim7 | Bbdim7 Bbm6@3 | Ebm6@3 Ebdim7 | Ebdim7@3 Ebm6 | Gb7 | F7 | Bbm6@3 B7 | B7 Bbm6@3',
      A3: 'Bbm6@3 Bbdim7 | Bbdim7 Bbm6@3 | Ebm6@3 Ebdim7 | Ebdim7 Ebm6@3 | Gb7 | F7 | E7 | Eb7',
      A4: 'Bbm6@3 Bbdim7 | Bbdim7 Bbm6@3 | Ebm6@3 Ebdim7 | Ebdim7 Ebm6@3 | Gb7 | F7 | Bbm6@3 B7 | B7 Bbm6@3',
      B: 'Gb | Gb6 | Fm7 | Bb7 | Ebm7 . Ab7 . | Ab9 | Db | F7',
      hide: 'Bbm/F | % | Gb6 | % | Gm7b5 | Ab7@3 F7/A | F7/A | %',
      run: 'Bbm | % | Gb7 | F7 | Bbm | % | B7 | F7',
      turn: 'Bbm | Bbm/Ab | Gb6 | F7b9',
    },
    pat: {
      /* ---- "someone's right behind .." The word that is missing is not yours to say */
      ask0: `${M1} | ${WINK}`,
      ask: `${M1} | ${WINK} | ${M2} | ${Q} | ${YAWN} | ${HOME}`,
      ask2: `${M1} | - . . . . . [E4 F4'@2] Ab4 | ${M2} | - . . . . . . C5 | ${YAWN2} | ${HOME}`,
      ask3: `. | . . . . . . [E4 F4'@2] . | ${M2} | ${Q} | ${YAWN} | . | .`,
      askEnd: `${YAWN2} | ${HOME.replace('Bb3', 'Bb3!')}`,
      /* the same an octave higher, for people who hear it on a telephone */
      high: `${H1} | ${Q} | ${H2} | ${Q} | ${HIGH}`, high1: `${H1} | ${Q}`, highEnd: HIGH.replace('Bb4', 'Bb4!'),
      notme: late(1, ". . . . F5' Db5' . . | . | . . . . Bb5' Gb5' . . | . | . | . | . . . . Db5 Bb4 A4 Ab4"),
      /* the yawn goes round */
      yawn2: late(5, 'C6/ - - - - A5 G5 F5 | E5 - - D5 B4 D5 G#4 - | .'), yawn3: late(6, 'B3/ - - - - G#3 F#3 E3 | Eb3 - - Db3 Bb2 Db3 G2 -'),
      /* the trombone, in the cellar. Down there he can also take the step */
      swap: `F3! - - Db3 F3 Db3 E3< - | ${Q} | Bb3! - - Gb3 Bb3 Gb3 A3< - | ${Q}`,
      deep: `${L1} | - . F3!<> - - . . . | ${L2} | - . Bb3!<> - - . . . | ${LOW}`, deep2: `${L1} | - . F3!<> - - . . . | ${L2} | - . . . . . Bb2! - | ${LOW}`, deepEnd: LOW,
      /* you, on tiptoe behind him */
      steps: "Bb4' . F4' . Db4' . E4' . | . . F4' . . . [E4 F4'@2] . | Eb5' . Bb4' . Gb4' . A4' . | . . Bb4' . . . . .", stepsHi: "Bb5' . F5' . Db5' . E5' . | . . F5' . . . . . | Eb6' . Bb5' . Gb5' . A5' . | . . Bb5' . . . . .",
      /* ---- breathing. In, in, in, and out */
      doze: '[Bb4 Db5 F5]@2 Eb5@2 | Db5@2 . . | [Ab4 C5 Eb5]@2 C5@2 | D5@2 . . | [Gb4 Bb4 Db5]@2 C5@2 | Bb4@2 . . | [F4 Ab4 C5]@2 [Eb5 F5 Ab5]@2 | A5@3 .',
      doze2: '[Bb4 Db5 F5]@2 [Gb5 F5 Eb5]@2 | Db5@3 . | [Ab4 C5 Eb5]@2 [F5 Eb5 C5]@2 | D5@3 . | [Gb4 Bb4 Db5]@2 [Eb5 Db5 C5]@2 | Bb4@3 . | [F4 Ab4 C5]@2 [Eb5 F5 Ab5]@2 | A5@3 .',
      dream: late(2, '[Bb4 Db5 F5]@2 Eb5@2 | Db5@2 . . | . | . | . | .'),
      sink: 'F4@8 | Eb4@6 . . | Eb4@8 | D4@6 . . | Db4@4 C4@4 | C4@6 . . | Bb3@8 | A3@6 . .', glow: 'Bb3@8 | Bb3@6 . . | Ab3@8 | Ab3@6 . . | Gb3@8 | Gb3@6 . . | F3@8 | Eb3@6 . .',
      echo: late(1, '. . [Db4 Gb4 Bb4]@2 | . | . . [F4 Ab4 D5]@2 | . | . . [C4 Eb4 Gb4]@2 | . | .'),
      /* ---- a fly has the tune */
      fly: 'F4~ - - Db4/ F4/ Db4/ E4/~ - | . | . | . | . . . . . . Gb4/ Ab4/ | Bb4/~ - - Gb4/ Bb4/ Gb4/ A4/~ - | . | .',
      /* ---- the stomp, and what you say to it */
      taunt: late(1, ". . Ab4' Ab4' F4/ - E4 F4' | . | . . Eb4' Eb4' C4/ - A3 C4' | . | . . Db5' Db5' Bb4/ - A4 Bb4' | D#4 - - F#4 A4 - - B4 | C5! - - - . . . ."),
      tauntHi: late(1, ". . Ab5' Ab5' F5/ - E5 F5' | . | . . Eb5' Eb5' C5/ - A4 C5' | . | . . Db6' Db6' Bb5/ - A5 Bb5' | D#5 - - F#5 A5 - - B5 | C6! - - - . . . ."),
      cry: 'F5/ - - - - - . . | . | Gb5/ - - - - - . . | . | Ab5/ - - - - - . . | . | A5/ - - - - - - - | C6 - - - - - . .',
      /* ---- the tune of the whole game: here the strike comes in time */
      three: "Db5 Bb4? Db5 Bb4? Db5' . . F5/ | - - E5 Eb5 Db5 Bb4' . . | Db5 Bb4? Db5 Bb4? Db5' . . Gb5/ | - - F5 Eb5 C5 A4' . .", threelow: "Db4 Bb3? Db4 Bb3? Db4' . . F4/ | - - E4 Eb4 Db4 Bb3' . . | Db4 Bb3? Db4 Bb3? Db4' . . Gb4/ | - - F4 Eb4 C4 A3' . .",
      /* ---- the bass, one beat behind you */
      you0: ". | . . 5 - . . . nb'",
      walk: "R - 5 - 3 - 5 - | . . 5 - . . . nb' | R - 5 - 3 - 5 - | . . 5v - . . . nb' | R - 3 - 5 - 7 - | R^ - 5 - 3 - R - | R - 5 - 3 - R - | . . R - . . R nb'",
      walk2: "R - 5 R' 3 - 5 - | . . 5 - . . 3' nb' | R - 5 R' 3 - 5 - | . . . . . . 5v nb' | R - 3 - 5 - 7 nb' | R^ - 5 R' 3 - R - | R - 5 - 3 - R - | . . R - . . 5v' nb'",
      walk3: "R - 5 - 3 - 5 - | . . 5 - . . . nb' | R - 5 - 3 - 5 - | . . 5v - . . . nb' | R@8 | R@8 | Rv@8 | Rv@8",
      walk4: "R - - - - - - - | - . . . . . . nb' | R - - - - - - - | - . . . 5v - . nb' | R - 3 - 5 - 7 - | R^ - 5 - 3 - R - | R - 5 - 3 - R - | . . R - . . 5v' nb'",
      lull: "R - - - 5 - - - | R - - - 3 - . nb' | R - - - 5 - - - | R - - - 3 - . nb' | R - - - 5 - - - | R - - - 3 - . nb' | R - - - 5 - - - | R - - - . . . nb'",
      lull2: "R - 5 - 3 - 5 - | R - 3 - 5 - . nb' | R - 5 - 3 - 5 - | R - 3 - 5 - . nb' | R - 5 - 3 - 5 - | R - 3 - 5 - . nb' | R - 5 - 3 - 5 - | R - - - . . . nb'",
      near: '. | . . R:4 - - - - - | R:5 - - - - - . . | . . . . R:5 - - - | R:6 - - - R:6 - - - | R:6 - - - R:7 - R:7 - | R:7 - R:7 - R:7 - R:8 - | R:8 . . . . . . .',
      riff: "R! - - 5 3 b5 5' . | R! . . . . . . 7' | R! - - 5 3 b5 5' . | R! . . . . . . 7' | R! - - 5 3 b5 5' . | R! . . . . . . 7' | R! - - 5 3 b5 5' . | R! - - 5 3 b5 5' .",
      turnb: "R - 5 - 3 - . . | R - - - . . R' . | R - 5 - 3 - . . | R - - - . . 3' nb'",
      /* ---- the last word, for as many as are awake */
      you: late(1, '. . x! . . . . . | . | . . x! . . . . . | . | . | . | . . x! . . . . .'), you2: late(1, '. . x! . . . . . | . | . . . . . . x! . | . | . | . | . . x! . . . . .'),
      youB: late(1, '. . F3<> - - . . . | . | . . Bb3<> - - . . . | . | . | . | . . Bb2< - - . . .'), youB2: late(1, '. . F3<> - - . . . | . | . . . . . . Bb2 - | . | . | . | . . Bb2< - - . . .'),
      /* ---- the air above the radiator */
      ring0: 'x - - - - - x - | - . . . x? - - -',
      ring: 'x - - - - - x - | - . . . x? - - - | x - - - - - x - | - . . . x? - - - | x@8 | x@8 | x - - - - - x - | - . x - - - x -',
      ring2: 'x - - - - - x - | - . . . x? - - - | x - - - - - x - | - . . . . . x? - | x@8 | x@8 | x - - - - - x - | - . x - - - - -',
      ring3: 'x - - - - - x - | - . . . x? - - - | x - - - - - x - | - . . . x? - - - | x@8 | x@8 | x@8 | x@8',
      ring4: 'x - - - - - x - | - . . . x? - - - | x - - - - - x - | - . . . x? - - - | x@8 | x@8 | x - - - - - x - | - . x - - - - -',
      ringN: 'x?@6 . . | . | x?@6 . . | . | x?@6 . . | x?@6 x@2 | x@8 | - . . . . . . .', ringT: 'x@6 . . | x@8 | x@6 . . | 7v+9v+3+5 - - - - - . .', chop: ". . x' . . . x' .",
      holdB: 'x@8 | x@8 | x@8 | x@8 | x@4 x@4 | x@8 | x@8 | x@8', holdA: 'x@6 x@2 | x@2 x@6 | x@6 x@2 | x@2 x@6 | x@8 | x@8 | x@6 x@2 | x@2 x@4 x@2', holdA4: 'x@6 x@2 | x@2 x@6 | x@6 x@2 | x@2 x@6 | x@8 | x@8 | x@6 x@2 | x@2 x@6', holdA2: 'x@6 x@2 | x@2 x@6 | x@6 x@2 | x@6 x@2 | x@8 | x@8 | x@6 x@2 | x@2 x@6', swell: late(2, 'x@8 | x@8 | x@8 | x@6 x@2 | x@8 | - . . . . . . .'),
      web: '[x1 x2 x3] [x4 x3 x2] [x1 x2 x3] [x5 x4 x3]',
      /* ---- shoes, and keys on the way up from every step */
      shoes1: step('........|..x.....'), keys1: { m: '........|...x....' },
      shoes: step('x.o.x.o.|..x.....|x.o.x.o.|..x.....|x.o.x.o.|x.o.x.o.|x.o.x.o.|..x.....'), keys: { m: '.x.o.x.o|...x....|.x.o.x.o|...x....|.x.o.x.o|.x.o.x.o|.x.o.x.o|...x....' },
      shoes2: step('x.o.x.o.|..x.....|x.o.x.o.|......x.|x.o.x.o.|x.o.x.o.|x.o.x.o.|..x.....'), keys2: { m: '.x.o.x.o|...x....|.x.o.x.o|.......x|.x.o.x.o|.x.o.x.o|.x.o.x.o|...x....' },
      shoes3: step('x.o.x.o.|..x.....|x.o.x.o.|..x.....|x...o...|x...o...|x.......|x.......'), keys3: { m: '.x.o.x.o|...x....|.x.o.x.o|...x....|.x...o..|.x...o..|.x......|.o......' },
      shoes4: step('x.o.x.o.|..x.....|x.o.x.o.|..o.X...|x.o.x.o.|x.o.x.o.|x.o.x.o.|..x.....'), keys4: { m: '.x.o.x.o|...x....|.x.o.x.o|...o.x..|.x.o.x.o|.x.o.x.o|.x.o.x.o|...x....' },
      shoesN: step('........|..o.....|x.......|....x...|x...x...|x...x.x.|x.x.x.x.|x.......'), keysN: { m: '........|...x....|.x......|.....x..|.x...x..|.x...x.x|.x.x.x.x|.x......' },
      shoesT: step('x.o.x...|x.....o.'), keysT: { m: '.x.o.x..|.x......' },
      palms: { l: '....x...' }, palms2: { l: '....x..o|....x.x.' },
      /* ---- desks. The clock is only heard when nobody walks; the ruler has a wink of its own */
      desk: { q: '........|....o...|........|....o...|........|........|........|....o...', p: '..o..o..|......o.|.o..o...|........|..o..o.o|.o..o...|o..o..o.|........', r: '........|........|........|......o.|........|........|........|......o.' },
      desk2: { q: '........|....o...|........|x.o.x...|........|........|........|....o...', p: '..o..o..|......o.|.o..o...|........|..o..o.o|.o..o...|o..o..o.|........', r: '........|........|........|........|........|........|........|......o.' },
      clock: { q: 'x...o...' }, swat: { f: '.......x|........', t: '........|x.......' }, pencil: { e: '........|........|........|........|........|........|........|....x...' }, locker: { L: '....x...|........' },
      /* ---- drums. A slow song gets excited in triplets */
      stalk: { k: 'x.......|x......o', x: '....x...', p: '..o...o.', g: '......,.|....,.,.' }, stalkF: { k: 'x.......|x......o', x: '....x...', p: '..o...o.', t1: '........|.....,..', t2: '........|......o.', t3: '........|.......o' },
      strut: { k: 'x.....o.|x......o', s: '....x...|....x..o', h: 'x.xox.xo|x...x.xo' }, strutF: { k: 'x.....o.|x......o', s: '....x...', h: 'x.xox.xo|x...x...', t1: '........|.....x..', t2: '........|......x.', t3: '........|.......x' },
      stomp: '[k h] h? h? h h? h? [s! h] h? h? h h? [h? k] | [k h] . h? h . h? [s! h] . h? h t3:5 [t3:6 k:6]', stompF: '[k h] h? h? h h? h? [s! h] h? h? h h? [h? k] | [k h] . h? h . h? [s! h] . t1:5 t1:6 t2:7 t3:8',
      chase: { k: 'x.......|x......o', x: '....x...', t3: 'x.....o.|x.......', p: '..o...o.' }, chaseF: { k: 'x.......|x......o', x: '....x...', t3: 'x.....o.|x......x', p: '..o...o.', t1: '........|.....o..', t2: '........|......x.' },
      brush: { b: 'x.......|....o...', k: 'o.......', x: '........|....o...' }, slow: { k: 'x......o', s: '....x...', r: 'x.xox.xo' }, slow2: { k: 'x..o..x.|x......x', s: '....x...|....x..o', r: 'x.xxx.xx', t3: '........|.....ox.' },
      thud: { D: 'X.......|..X.....|X.......|..X.....|X...x...|X...x...|X...x...|..X.....' }, thud2: { D: 'X.......|..X.....|X.......|......X.|X...x...|X...x...|X...x...|..X.....' }, thudB: { D: 'X.......|....x...' }, thudR: { D: 'X..x..x.|X.......', w: '........|......x.' }, thudT: { D: 'x.......|........', k: '.......X|........', c: '.......o|........' }, ready: '. . . . . . t1:5 [t2:6 t3:8]', thudN: { D: '........|..o.....|x.......|....x...|x...x...|x...x.x.|x.x.x.x.|X.......' },
    },
    tracks: {
      bass: { inst: 'upright', vol: -1, ivol: [-0.6, 1.6], reg: 'F1', mono: true, vel: 0.82, rev: 0.03, gate: 0.92, push: 6, glide: 110 },
      tic: { inst: 'gtr', vol: -3, ivol: [-0.6, 1.4], pan: 0.06, reg: 'F2', mono: true, vel: 0.78, rev: 0.05, gate: 0.5, hp: 150, eq: [['pk', 900, 0.7, 4], ['hs', 2200, 0.7, 4]] },
      shoes: { inst: 'school', vol: -3, rev: 0.14, vel: 0.7 },
      keys: { inst: 'perc', vol: 5, ivol: [-0.5, 1.5], pan: 0.12, rev: 0.16, vel: 0.62, mix: { l: -7 } },
      desk: { inst: 'school', vol: -1.5, pan: -0.35, rev: 0.14, vel: 0.7 },
      gtr: { inst: 'gtr', vol: -0.5, ivol: [0.8, -2.5], pan: 0.32, rev: 0.22, reg: ['C3', 'D4'], voices: 4, vel: 0.62, strum: 16, trem: { rate: 4.2, depth: 0.6 }, eq: [['pk', 320, 0.8, -4], ['hs', 2200, 0.7, 4]] },
      ask: { inst: 'bassoon', vol: -2.5, ivol: [-0.4, 2], pan: -0.06, rev: 0.16, mono: true, legato: true, glide: 240, vel: 0.8, push: 14, hum: { t: 8 }, expr: 0.3, in: 0.05 },
      pick: { inst: 'surf', vol: 0.3, ivol: [-0.4, 1.8], pan: -0.16, rev: 0.18, dly: 0.08, mono: true, glide: 160, vel: 0.8, push: 8, in: 0.05, reg: ['F3', 'Gb4'], voices: 4, eq: [['pk', 1500, 0.7, 2]] },
      clar: { inst: 'clarinet', vol: -4.5, ivol: [-0.4, 2], pan: 0.16, rev: 0.22, dly: 0.06, mono: true, legato: true, glide: 200, vel: 0.7, push: 12, in: 0.1 },
      hum: { inst: 'choiroo', vol: -2.5, ivol: [-0.4, 2], pan: -0.24, rev: 0.3, mono: true, legato: true, glide: 260, vel: 0.62, in: 0.1, push: 26, hum: { t: 10 }, expr: 0.25, hp: 220 },
      bone: { inst: 'trombone', vol: -3, ivol: [-0.6, 2], pan: 0.1, rev: 0.16, reg: 'F2', mono: true, legato: true, glide: 300, vel: 0.76, push: 10, in: 0.1 },
      kit: { inst: 'jazz', vol: 2.5, ivol: [-1.6, 3.4], rev: 0.1, vel: 0.72, in: 0.18 },
      fly: { inst: 'kazoo', vol: -13, pan: -0.8, rev: 0.12, mono: true, legato: true, glide: 220, vel: 0.6 },
      str: { inst: 'strings', vol: -11, ivol: [0, 3], rev: 0.34, reg: ['F3', 'Gb4'], voices: 3, vel: 0.5, att: 0.3, rel: 0.6, in: 0.2 },
      shout: { inst: 'chant', vol: -6, rev: 0.26, reg: ['F3', 'F4'], voices: 3, vel: 0.8, in: 0.45 },
      war: { inst: 'orch', vol: -4, rev: 0.16, vel: 0.8, in: 0.56 },
      growl: { inst: 'growl', vol: -5.5, reg: 'F1', mono: true, vel: 0.82, in: 0.66, hp: 170, glide: 110 },
      brass: { inst: 'stab', vol: -6, pan: 0.06, rev: 0.2, reg: ['F3', 'Ab4'], voices: 4, vel: 0.8, in: 0.8 },
    },
    sections: {
      intro: { bars: 2, chords: 'intro', play: { ask: 'ask0', pick: 'ask0', clar: 'high1', bass: 'you0', tic: 'you0', shoes: 'shoes1', keys: 'keys1', desk: 'clock', gtr: 'ring0' } },
      A: { bars: 8, chords: 'A', play: { bass: 'walk', tic: 'walk', shoes: 'shoes', keys: { 0: 'keys', 0.43: 'keys&palms' }, desk: 'desk', gtr: 'ring', ask: 'ask', pick: 'ask', clar: 'high', kit: { 0: 'stalk*3 stalkF', 0.5: 'strut*3 strutF', 0.72: 'stomp*3 stompF' }, bone: { 0: '~*8', 0.38: 'youB', 0.7: 'deep' }, shout: 'you', war: 'thud', growl: 'walk', brass: 'you', str: { 0: '~*8', 0.6: 'holdA' } } },
      A2: { bars: 8, chords: 'A2', play: { bass: 'walk2', tic: 'walk2', shoes: 'shoes2', keys: { 0: 'keys2', 0.43: 'keys2&palms' }, desk: 'desk2', gtr: 'ring2', ask: 'ask2', pick: 'ask2', hum: 'high', clar: 'notme', kit: { 0: 'stalk*3 stalkF', 0.45: 'strut*3 strutF', 0.72: 'stomp*3 stompF' }, bone: { 0: '~*8', 0.38: 'youB2', 0.7: 'deep2' }, shout: 'you2', war: 'thud2', growl: 'walk2', brass: 'you2', str: { 0: '~*8', 0.6: 'holdA2' } } },
      B: { bars: 8, chords: 'B', play: { bass: 'lull', tic: 'lull', desk: 'clock', gtr: 'holdB', hum: 'doze', clar: 'sink', pick: 'web', str: 'holdB', kit: { 0: 'brush', 0.5: 'slow', 0.72: 'slow2' }, bone: { 0: '~*8', 0.5: 'glow' }, growl: 'lull' }, vol: { hum: 1, clar: -4, pick: -8, bone: -4 } },
      A3: { bars: 8, chords: 'A3', play: { bass: 'walk3', tic: 'walk3', shoes: 'shoes3', keys: 'keys3', desk: 'desk', gtr: 'ring3', clar: 'high1 ~*6', ask: 'ask3', pick: 'ask3', hum: 'yawn2', bone: 'yawn3', kit: { 0: 'stalk*2 brush*2', 0.5: 'strut*2 brush*2' }, shout: 'you', war: 'thud', brass: 'you' }, vol: { hum: 4, bone: 4 } },
      hide: { bars: 8, chords: 'hide', play: { bass: 'near', tic: 'near', shoes: 'shoesN', keys: 'keysN', desk: ['clock', 'swat ~*6', 'pencil'], fly: 'fly', hum: 'dream', gtr: 'ringN', kit: { 0: '~*8', 0.36: '~*7 ready' }, str: { 0: '~*8', 0.45: 'swell' }, war: 'thudN', growl: 'near' }, vol: { hum: -4 }, auto: { shoes: { pan: [0.8, 0], rev: [0.6, 0.1], vol: [-7, 1] }, keys: { pan: [0.9, 0.1], rev: [0.6, 0.15], vol: [-6, 1] }, fly: { pan: [-0.9, 0.7] }, str: { vol: [-12, 5] } } },
      run: { bars: 8, chords: 'run', play: { bass: 'riff', tic: 'riff', bone: 'riff', ask: 'taunt', pick: 'taunt', clar: 'tauntHi', hum: { 0: '~*8', 0.36: 'cry' }, gtr: 'chop', keys: { 0: 'palms', 0.4: 'palms2' }, desk: { 0: '~*8', 0.5: 'locker' }, kit: { 0: 'chase*3 chaseF', 0.4: 'strut*3 strutF', 0.68: 'stomp*3 stompF' }, shout: 'x! . . . . . . . | .', war: 'thudR', growl: 'riff', brass: '. . . . . . x! . | x! . . . . . . .' } },
      B2: { bars: 8, chords: 'B', play: { bass: 'lull2', tic: 'lull2', desk: 'clock', gtr: 'holdB', hum: 'doze2', clar: 'sink', ask: 'echo', pick: 'web', str: 'holdB', kit: { 0: 'stalk*3 stalkF', 0.5: 'slow', 0.72: 'stomp*3 stompF' }, bone: { 0: '~*8', 0.4: 'glow' }, war: 'thudB', growl: 'lull2' }, vol: { hum: 1, clar: -4, pick: -8, ask: -4, bone: -4 } },
      A4: { bars: 8, chords: 'A4', play: { bone: { 0: 'swap ~*4', 0.7: 'swap deepEnd' }, ask: 'steps askEnd', pick: 'steps askEnd', clar: 'stepsHi ~*4', hum: '~*4 highEnd', bass: 'walk4', tic: 'walk4', shoes: 'shoes4', keys: { 0: 'keys4', 0.43: 'keys4&palms' }, desk: 'desk', gtr: 'ring4', kit: { 0: 'stalk*3 stalkF', 0.45: 'strut*3 strutF', 0.72: 'stomp*3 stompF' }, shout: 'you', war: 'thud', growl: 'walk4', brass: 'you', str: { 0: '~*8', 0.6: 'holdA4' } }, vol: { bone: 2 } },
      turn: { bars: 4, chords: 'turn', play: { hum: 'three', pick: 'threelow', ask: { 0: '~*4', 0.4: 'threelow' }, bass: 'turnb', tic: 'turnb', shoes: 'shoesT', keys: 'keysT', desk: 'clock', gtr: 'ringT', kit: { 0: 'stalk stalkF', 0.45: 'strut strutF', 0.72: 'stomp stompF' }, war: 'thudT', growl: 'turnb', brass: '. . . . . . . x2!+x3!+x4! | .' }, vol: { pick: -4, hum: 1 } },
    },
    form: 'intro A A2 B A3 hide run B2 A4 turn', loop: 'A', starts: 'intro run A2 hide', count: 'surf', voice: 'ask pick clar hum bone fly',
    /* who is asleep in whose classroom. A.music('class', {period: 3, flavour: 'history'}) */
    flavour: { track: 'hum', myth: 'flute', history: { inst: 'trumpet', vol: 1, vel: 0.5 }, biology: { inst: 'kalimba', vol: -1 }, physics: { inst: 'vibes', vol: -5.5 }, chemistry: 'saw', math: { inst: 'harpsi', vol: 3 }, art: { inst: 'oboe', vol: -0.5 }, music: { inst: 'strings', vol: -3.5 }, gym: 'whistle', lunch: { inst: 'honky', vol: -2 },
      geography: { inst: 'accordion', vol: -4.5 }, astronomy: 'theremin', literature: 'choiroo', drama: { inst: 'organ', vol: -4.5 }, computers: 'square', principal: { inst: 'mute', vol: -0.5 } },
    sting: {
      score: { q: 4, len: 1, play: [['surf', 'x2:6 x3:6 x4:7 x5:9', 0, { reg: ['F4', 'Gb5'] }], ['perc', '. . . m!', 2]] },
      /* the whole row says it: YOU */
      combo: { q: 2, len: 2, play: [['surf', '[x2:6 x3:6 x4:7]@2 [x5:7 x6:8 x7:8]@2 x8:9@2 . .', -1, { reg: ['F3', 'Gb4'] }], ['trombone', '5:7 - - - R^:9/ - - .', -2, { reg: 'F2', mono: true, glide: 240 }], ['stab', 'x:6 . . . x2:9+x3:9+x4:9+x5:9 - . .', -6, { reg: ['F3', 'D5'], voices: 4 }], ['chant', '. . . . x:9 . . .', -5, { reg: ['F3', 'F4'], voices: 3 }], ['perc', '. . . . l! . . .', -2]] },
      loss: { q: 1, len: 4, roman: 'I . V7 .', play: [['bassoon', '[. 5] b5 4 b3~@2 .', 1, { reg: 'F3', mono: 1 }], ['upright', '. . . . . R:7', -2, { reg: 'F1' }]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
