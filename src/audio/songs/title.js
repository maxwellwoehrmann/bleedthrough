/* TITLE — "Three in a Row". D minor, 120, swung. The tune of the whole game.
 *
 * It is a game of tic-tac-toe that X wins in five moves. X has the beats, O answers in the gaps: F d F d F. Then everybody holds their breath, and the strike comes
 * on the last half beat of the bar, over the line, and falls down the stairs:   F d F d F . . A~ | Ab G F D (snap)   F d F d F . . Bb~ | A G E C# (snap)
 * Then he can not wait any longer and it strikes through, a strike every three beats against the four:   F d F A~  F d F Bb~  F d F D~~ | C Bb Ab F E C# | D
 * The third it is made of is the one with which every child on earth says nyah nyah. In B the whole class does (F major, C C A D C A), and stamps back down into the tune.
 * The hero is the gap. In A it is black. In A2 it lasts too long and somebody drops a pencil. In "desks" the class holds it together. In A4 they shout into it.
 * "duel": X and O trade licks until they run into each other. "night": the school clock, and the tune at half speed. "desks": the class drums it, and you know what it is.
 * Two seconds a bar. The strikes land 1.8, 5.8, 8.8, 10.3 and 11.8 s after the first note, for whoever wants to draw a line at the same time.
 * Form: A 8 | B 8 | A2 8 | duel 8 | B2 8 | night 8 | desks 8 | A4 8 | tag 4, back to A (68 bars). The game plays this at intensity .35: everybody is in by then.
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.title = {
    name: 'Three in a Row', bpm: 120, beats: 4, key: 'D minor', swing: 0.62, space: 'class', gain: 4,
    delay: { time: 0.75, fb: 0.22, lp: 2600, hp: 500 }, lift: 'kit:c',
    chords: {
      A: 'Dm | Dm/C | Bb6 | A7b9 | Dm | Gm7 | Bb9 . A7b9 . | Dm6',
      B: 'F6 | Dm7 | Bb6 | C7 | F6 | F7/Eb | Bb/D . Bdim7 . | A7',
      duel: 'Dm6 | % | Gm6 | Gm6 . A7 . | Dm6 | A7 | Dm/F . G7 . | A7',
      night: 'Dm | A/C# | Am/C | G7/B | Bbmaj7 | Gm9 | Dm/A | A7',
      desks: 'Dm | Dm/C | Bb6 | A7b9 | Dm | Gm7 | Bb9 . A7b9 . | A7',
      tag: 'Dm | Dm/C | Bb9 | A7b9',
    },
    pat: {
      /* ---- the tune */
      tune: "F5 D5? F5 D5? F5' . [. . . D5:1] A5/! | - - Ab5 G5 F5 D5'! . . | F5 D5? F5 D5? F5' . [. . . D5:1] Bb5/! | - - A5 G5 E5 C#5'! . . | F5 D5? [F5@3 D5:1] A5/! - - F5 D5? | [F5@3 D5:1] Bb5/! - - F5 D5? [F5@3 D5:1] D6/! | - - C6 Bb5 Ab5 F5 E5 C#5 | D5! - . . . . . .",
      tuneB: "F5 D5? [F5@3 D5:1] A5/! - - F5 D5? | [F5@3 D5:1] Bb5/! - - F5 D5? [F5@3 D5:1] D6/! | - - C6 Bb5 Ab5 F5 E5 C#5 | A4! - . . . . . .",
      /* he holds it one beat too long, and then he has to hurry */
      tune2: "F5 D5? F5 D5? F5' . [. . . D5:1] A5/! | - - Ab5 G5 F5 D5'! . . | F5 D5? F5 D5? F5' . . . | . [. . . D5:1] Bb5/! - [A5 G5] [E5 C#5'!] . . | F5 D5? [F5@3 D5:1] A5/! - - F5 D5? | [F5@3 D5:1] Bb5/! - - F5 D5? [F5@3 D5:1] D6/! | - - C6 Bb5 Ab5 F5 E5 C#5 | D5! - . . . . . .",
      /* ---- nyah nyah */
      nyah: "C5 - C5' A4' D5 - C5' A4' | C5 - C5' A4' D5' . . . | F5 - F5' D5' G5 - F5' D5' | E5 - C5' E5' G5' . . . | C5 - C5' A4' D5 - C5' A4' | Eb5 - Eb5' C5' F5 - Eb5' C5' | F5 - D5' F5' Bb5 - Ab5 - | A5' . G5' . E5' . C#5' .",
      /* the same a fourth lower: the kids' track is tuned up a fourth again, which makes them small */
      kids: "G4 - G4' E4' A4 - G4' E4' | G4 - G4' E4' A4' . . . | C5 - C5' A4' D5 - C5' A4' | B4 - G4' B4' D5' . . . | G4 - G4' E4' A4 - G4' E4' | Bb4 - Bb4' G4' C5 - Bb4' G4' | C5 - A4' C5' F5 - Eb5 - | E5' . D5' . B4' . G#4' .",
      /* the second time it is one half of the room against the other */
      halfX: "C5 - C5' A4' D5 - C5' A4' | . | F5 - F5' D5' G5 - F5' D5' | . | C5 - C5' A4' D5 - C5' A4' | . | F5 - D5' F5' Bb5 - Ab5 - | A5' . G5' . E5' . C#5' .",
      halfO: ". | G4 - G4' E4' A4 - G4' E4' | . | B4 - B4' G4' C5 - B4' G4' | . | Bb4 - Bb4' G4' C5 - Bb4' G4' | C5 - A4' C5' F5 - Eb5 - | E5' . D5' . B4' . G#4' .",
      halfOk: ". | C5 - C5' A4' D5 - C5' A4' | . | E5 - E5' C5' F5 - E5' C5' | . | Eb5 - Eb5' C5' F5 - Eb5' C5' | F5 - D5' F5' Bb5 - Ab5 - | A5' . G5' . E5' . C#5' .",
      hey: ". . . . . . F5' . | . | . . . . . . F5' . | . | . . . . F5' . . . | . . F5' . . . . . | . | .",
      /* a third under it, for whoever thinks he can sing */
      nyahlow: ". | . | . | . | A4 - A4' F4' Bb4 - A4' F4' | C5 - C5' A4' C5 - C5' A4' | D5 - Bb4' D5' F5 - F5 - | A4' . G4' . E4' . C#4' .",
      /* ---- X and O across the desk */
      cross: "D6' . A5' F5' A5 - D5' . | . | D6' . Bb5' G5' Bb5 - E5' . | . | [D6 C6] A5' F5' . . . . . | [C#6 Bb5] G5' E5' . . . . . | D5 E5 F5 G5 A5 B5 C#6 E6 | . . . . . . . .",
      round: ". | . . F4 G4 Ab4 G4 F4 D4 | . | . . E4 G4 Bb4 G4 E4 C#4 | . . . . [F4 G4] Ab4 F4 - | . . . . [E4 F4] G4 E4 - | D4 C4 A3 G3 F3 D3 B2 G2 | A2 - - - - - . .",
      /* ---- the clock of the school, and the tune at half speed */
      clock: 'F5@4 D5@4 | E5@4 A4@4 | A4@4 E5@4 | F5@4 D5@4 | . | . | . | .',
      slow: ". | . | . | . | F5 - - - D5 - - - | F5 - - - - . . A5/ | - - - - Ab5 - G5 - | F5 - D5 - E5 - C#5 -",
      /* ---- O, who is round, and boops */
      boop: ". D4' . D4' . . . . | . | . D4' . D4' . . . . | . | . D4' . . . . . D4' | . . . . . D4' . . | . | .",
      boop2: ". D4' . D4' . . . . | . | . D4' . D4' . . . . | . | . D4' . . . . . D4' | . . . . . D4' . . | . | . . . . F4' D4' Ab3/ D3'",
      ooh: "A4+D5@6 . . | A4+C5@8 | F4+Bb4@6 . . | G4+Bb4@4 G4+A4@4 | F4+A4@8 | F4+Bb4@8 | F4+Ab4@4 E4+G4@4 | F4+A4@4 . . . .",
      low: ". | . | F3 D3 F3 D3 F3' . . Bb3/ | - - A3 G3 E3 C#3' . . | F3 D3 F3' A3/ - - F3 D3 | F3' Bb3/ - - F3 D3 F3' D4/ | - - C4 Bb3 Ab3 F3 E3 C#3 | A2 - . . . . . .",
      /* ---- the trombone draws the strikes with its whole arm */
      slash: "D3':6 . D3':6 . D3':7 . . A3/! | - - - . . . . . | D3':6 . D3':6 . D3':7 . . Bb3/! | - - A3 - . . . . | D3' . D3' A3/ - - D3' . | D3' Bb3/ - - D3' . D3' D4/ | - - Ab3 - - - G3 - | F3! - . . . . . .",
      slash2: "D3':6 . D3':6 . D3':7 . . A3/! | - - - . . . . . | D3':6 . D3':6 . D3':7 . . . | . . Bb3/! - A3' . . . | D3' . D3' A3/ - - D3' . | D3' Bb3/ - - D3' . D3' D4/ | - - Ab3 - - - G3 - | F3! - . . . . . .",
      rude: ". | . . . . . F3 - C4/> | . | . . . . . G3 - E4/> | . | . | . | A3' . G3' . E3' . C#3' .",
      rude2: "F3? - - - - - - - | . | Bb3? - - - - - - - | . | F3? - - - - - - - | . | Bb3? - - - B3? - - - | A3' . G3' . E3' . C#3' .",
      /* ---- bass */
      stops: "D2':6 . D2':6 . D2':7 . . C2! | - - - . . . . A1' | Bb1':6 . Bb1':6 . Bb1':7 . . A1! | - - - . . . . C#2' | D2 F2 A2 F#2 | G2 D2 F2 A2 | Bb2 F2 A2 C#2 | D2! . . .",
      stops2: "D2':6 . D2':6 . D2':7 . . C2! | - - A2 - F2 - B1 - | Bb1' . Bb1' . Bb1' . . . | . . A1 - . . A1' C#2' | D2 F2 A2 F#2 | G2 D2 F2 A2 | Bb2 F2 A2 C#2 | D2! . . .",
      stops4: "D2':6 . D2':6 . D2':7 . . C2! | - - A2 - F2 - B1 - | Bb1' . Bb1' . Bb1' . . A1 | - - E2 - G2 - C#2 - | D2 F2 A2 F#2 | G2 D2 F2 A2 | Bb2 F2 A2 C#2 | D2! . . .",
      strut: "F2 A2 C3 A2 | D3 C3 A2 F2 | Bb1 D2 F2 G2 | C2 E2 G2 E2 | F2 A2 C3 A2 | Eb2 C2 A1 C2 | D2 F2 B1 D2 | A2' G2' E2' C#2'",
      vamp: "D2 . A1 . | D2 . F2 F#2 | G2 . D2 . | G2 . E2 C#2 | D2 . A1 . | A1 . C#2 E2 | F2 A2 G2 B2 | A2! . . .",
      lament: "D2@6 A1@2 | C#2@6 A1@2 | C2@6 A1@2 | B1@6 A1@2 | Bb1@6 F2@2 | G1@6 D2@2 | A1@6 E2@2 | A1@4 . C#2@3",
      wait: ". | . | . | . | D2 . D2 C2 | Bb1 . Bb1 . | Bb1 . A1 . | . . . .",
      tagb: "D2 . F2 A2 | C2 . E2 G2 | Bb1 . D2 F2 | A1! . . .",
      /* ---- chords */
      offs: ". x' . x' . x' . x'", offs2: ". x' . x'? . x' . x'?", chain: ". | . | . | . | . x' . x' . x' . x' | % | . x' . x' . x' . x' | x'! . . . . . . .", chain2: ". | . x' . x' . x' . . | . | . | . x' . x' . x' . x' | % | % | x'! . . . . . . .",
      hits2: ". | . | . | . | . . . D4+F4+A4! . . . . | . D4+G4+Bb4! . . . . . D4+Ab4+C5+F5! | - - . . . . . . | A3'+D4'+F4'+B4'! . . . . . . .",
      hits: ". . . . . . . D4+F4+A4! | . | . . . . . . . D4+F4+Bb4! | . | . . . D4+F4+A4! . . . . | . D4+G4+Bb4! . . . . . D4+Ab4+C5+F5! | - - . . . . . . | A3'+D4'+F4'+B4'! . . . . . . .",
      /* the whole row in block chords: X is fat, O is thin, and the stairs are diminished */
      fat: "A4+D5+F5 . A4+D5+F5 . A4+D5+F5' . . F5+A5/ | - - B4+D5+F5+Ab5 Bb4+Db5+E5+G5 A4+D5+F5 F4+A4+D5' . . | Bb4+D5+F5 . Bb4+D5+F5 . Bb4+D5+F5' . . D5+F5+Bb5/ | - - C#5+E5+A5 Bb4+C#5+E5+G5 G4+Bb4+C#5+E5 E4+G4+C#5' . . | A4+D5+F5 . A4+D5+F5' F5+A5/ - - A4+D5+F5 . | Bb4+D5+F5' D5+F5+Bb5/ - - Bb4+D5+F5 . Bb4+D5+F5' Ab5+D6/ | - - F5+C6 D5+Bb5 C5+Ab5 Ab4+F5 G4+E5 E4+C#5 | F4+B4+D5! - . . . . . .",
      stamp: "D2'+D3':6 . D2'+D3':6 . D2'+D3':7 . . F3+A3+D4:9 | . | Bb1'+Bb2':6 . Bb1'+Bb2':6 . Bb1'+Bb2':7 . . F3+Bb3+D4:9 | . | . | . | . | D2+D3! . . . . . . .",
      dark: 'x@8',
      /* ---- drums */
      kitA: { k: 'o.o.x..X|........|o.o.x..X|........|x..xx...|xx..x..x|x.......|X.......', t3: 'o.o.x...|........|o.o.x...|........|........|........|......xx|x.......', o: '.......X|........|.......X|........|........|........|........|........', p: '........|..o.....|........|..o.....|........|........|........|........',
        s: '........|........|........|........|..x...x.|..x...oo|........|x.......', r: '........|........|........|........|x.x.x.xx|x.xxx.x.|........|........', c: '........|........|........|........|...o....|.o.....x|........|x.......', t1: '........|........|........|........|........|........|..xx....|........', t2: '........|........|........|........|........|........|....xx..|........' },
      kitA2: { k: 'o.o.x..X|x..xx...|o.o.x...|..X.....|x..xx...|xx..x..x|x.......|X.......', t3: 'o.o.x...|........|o.o.x...|........|........|........|......xx|x.......', o: '.......x|........|........|..x.....|........|........|........|........', p: '........|..o.....|........|......o.|........|........|........|........',
        s: '........|..x...x.|........|........|..x...x.|..x...oo|........|x.......', r: '........|x.xxx.xx|........|........|x.x.x.xx|x.xxx.x.|........|........', c: '........|........|........|........|...o....|.o.....x|........|x.......', t1: '........|........|........|........|........|........|..xx....|........', t2: '........|........|........|........|........|........|....xx..|........' },
      kitA4: { k: 'o.o.x..X|x..xx...|o.o.x..X|x..xx...|x..xx...|xx..x..x|x.......|X.......', t3: 'o.o.x...|........|o.o.x...|........|........|........|......xx|x.......',
        s: '........|..x...x.|........|..x...xo|..x...x.|..x...oo|........|x.......', r: '........|x.xxx.xx|........|x.xxx.xx|x.x.x.xx|x.xxx.x.|........|........', c: '.......x|........|.......x|........|...x....|.x.....X|........|X.......', t1: '........|........|........|........|........|........|..xx....|........', t2: '........|........|........|........|........|........|....xx..|........' },
      ska: { k: 'x...x...|x...x..o', s: '..x...x.', r: 'x.xxx.xx' }, skaX: { k: 'x...x...', s: '..x..xxx', r: 'x.xxx...' }, crash: { c: 'x.......|........|........|........|........|........|........|........' }, stairs: { k: 'x.x.x.x.', s: 'o.o.o.x.', t2: 'x.x.....', t3: '....x.x.' },
      duelK: { r: 'x.xxx.xx', p: '..x...x.', k: 'x.......|x...o...', x: '......x.' }, crashIn: { k: 'x.x.x.x.', s: 'oooooxxX', t1: 'xx......', t2: '..xx....', t3: '....xxxx' }, bang: { k: 'X.......', c: 'X.......', s: 'X.......' },
      creep: { s: '........|........|........|........|........|........|,,,,oooo|xoxoxoXo', k: '........|........|........|........|x...x...|x...x...|x...x...|x.......' },
      tick: { p: '..o...o.' }, tagK: { k: 'x...x...|x...x...|x..xx.x.|X.......', s: '..x...x.|..x...x.|..x...xx|x.......', r: 'x.xxx.xx|x.xxx.xx|x.xxx.x.|........', c: '........|........|........|x.......' },
      /* ---- the room: whip and breath, snaps, knuckles, lockers, pencils */
      whipA: '. . . . . . . w:9 | . | . . . . . . . w:9 | . | . . . w:6 . . . . | . w:7 . . . . . w:9 | . | .', whipA2: '. . . . . . . w:8 | . | . | . . w:9 . . . . . | . . . w:6 . . . . | . w:7 . . . . . w:9 | . | .',
      whipA4: '. . . . . . . w:8 | . | . . . . . . . w:8 | . | . . . w:6 . . . . | . w:7 . . . . . w:9 | . | .', breath: '. | . | . | . | . | . | . | . . . . y:8@4',
      snaps: { n: '........|......X.|........|......X.|........|........|........|........', b: '.......X|........|.......X|........|...x....|.x.....X|........|........' }, snaps2: { n: '........|......X.|........|......X.|........|........|........|........', b: '.......X|........|........|..X.....|...x....|.x.....X|........|........' }, two: { n: '..o...o.' },
      knuck: { k: 'x.x.x...|........|x.x.x...|........|........|........|........|....oxX.', L: '....x...|........|....x...|........|........|........|........|x.......' },
      knuck2: { k: 'x.x.x...|........|x.x.x...|........|........|........|........|........', L: '....x...|........|....x...|........|........|........|........|x.......', e: '........|........|........|x.......|........|........|........|........' },
      knuck4: { k: 'x.x.x...|........|x.x.x...|........|........|........|........|........', L: '....x...|........|....x...|........|........|........|........|x.......', r: '........|........|........|........|........|........|........|..x.....' },
      class: { p: 'x.oxx.ox|x.ox..x.' }, classB: { p: 'x.oxx.ox|x.ox....|x.oxx.ox|x.ox....|x.oxx.ox|x.oxx.ox|x.oxx.ox|........', k: '........|.....xx.|........|........|........|........|........|x.x.x.x.', L: '........|........|........|.....xx.|........|........|........|......x.' },
      drum: { k: 'x.x.x...|........|x.x.x...|........|x.x...x.|x...x.x.|........|X.......', t: 'x.x.x...|........|x.x.x...|........|x.x...x.|x...x.x.|........|........', p: '.x.x....|........|.x.x....|........|.x.....x|.....x..|........|........', q: '........|..xxxx..|........|..xxxx..|........|........|..xx....|........', y: '........|........|........|........|........|........|....xxxx|........',
        r: '.......x|........|.......x|........|...x....|.x.....X|........|........', n: '........|......x.|........|......x.|........|........|........|........', L: '........|........|....x...|........|........|....x...|........|X.......' },
      ticktock: { t: 'x...o...' }, steps: { b: '........|........|........|........|o...o...|o...o...|o...o...|o.......' },
      tagD: { p: 'x.oxx.ox|x.oxx.ox|x.oxx.ox|........', k: '........|........|........|....oxX.', L: '........|........|........|x.......' },
    },
    tracks: {
      lead: { inst: 'trumpet', vol: 1.5, pan: 0.06, rev: 0.16, dly: 0.06, mono: true, legato: true, glide: 130, vel: 0.74, push: 6, hum: { t: 8 }, expr: 0.3 },
      twang: { inst: 'surf', vol: -3, pan: -0.12, rev: 0.12, oct: -1, mono: true, glide: 110, vel: 0.74 },
      bass: { inst: 'upright', vol: -2.5, reg: 'A1', mono: true, vel: 0.8, rev: 0.03 },
      tic: { inst: 'surf', vol: -7, pan: 0.2, oct: 1, gate: 0.5, vel: 0.7, rev: 0.05, in: 0.2 },
      bone: { inst: 'trombone', vol: -3, pan: -0.28, rev: 0.16, mono: true, legato: true, glide: 170, vel: 0.8, in: 0.1 },
      stab: { inst: 'stab', vol: -3, pan: 0.16, rev: 0.18, vel: 0.8, in: 0.2 },
      brass: { inst: 'brass', vol: -4, pan: 0.1, rev: 0.16, vel: 0.78, legato: true, glide: 85, eq: [['pk', 320, 0.8, -3]], in: 0.3 },
      keys: { inst: 'piano', vol: -4, pan: -0.2, rev: 0.1, vel: 0.8, in: 0.1 },
      chop: { inst: 'gtr', vol: -7, pan: 0.36, rev: 0.1, reg: ['F3', 'F4'], voices: 3, vel: 0.6, strum: 6, hp: 240, in: 0.2 },
      oh: { inst: 'bassoon', vol: -3, pan: -0.36, rev: 0.14, mono: true, vel: 0.72, in: 0.1 },
      kids: { inst: 'chant', vol: -0.5, tune: 500, rev: 0.2, vel: 0.8 },
      kazoo: { inst: 'kazoo', vol: 4, pan: 0.22, rev: 0.14, mono: true, legato: true, vel: 0.72, eq: [['pk', 2800, 0.7, -7]] },
      bell: { inst: 'tubular', vol: -5, pan: 0.2, rev: 0.4, dly: 0.12, vel: 0.7 },
      ghost: { inst: 'theremin', vol: -5, pan: -0.1, rev: 0.42, dly: 0.2, mono: true, legato: true, glide: 200 },
      dark: { inst: 'trem', vol: -13, rev: 0.4, reg: ['C3', 'C4'], voices: 3, vel: 0.5, att: 0.4, rel: 0.6, in: 0.15 },
      ooh: { inst: 'choiroo', vol: -11, pan: -0.1, rev: 0.3, legato: true, att: 0.1, in: 0.3 },
      kit: { inst: 'rock', vol: -1, rev: 0.08, vel: 0.74, in: 0.12 },
      desk: { inst: 'school', vol: -1, pan: 0.14, rev: 0.12, vel: 0.76 },
      snap: { inst: 'jazz', vol: 4, rev: 0.24, vel: 0.8 },
      fx: { inst: 'orch', vol: -5, rev: 0.14, vel: 0.8, in: 0.1 },
    },
    sections: {
      A: { bars: 8, chords: 'A', play: { lead: 'tune', twang: 'tune', bass: 'stops', bone: 'slash', stab: 'hits', keys: 'stamp', oh: 'boop', chop: 'chain', kit: 'kitA', desk: 'knuck', snap: 'snaps', fx: 'whipA' } },
      B: { bars: 8, chords: 'B', vol: { lead: -4, twang: -5, kazoo: 3 }, play: { kids: 'kids', kazoo: 'nyah', lead: 'nyahlow', twang: 'nyahlow', bass: 'strut', tic: 'strut', bone: 'rude', chop: 'offs*7 ~', kit: ['ska*3 skaX stairs', 'crash'], desk: 'classB', snap: 'two*7 ~' } },
      A2: { bars: 8, chords: 'A', play: { lead: 'tune2', twang: 'tune2', bass: 'stops2', bone: 'slash2', stab: 'hits2', keys: 'stamp', oh: 'boop2', chop: 'chain2', kit: 'kitA2', desk: 'knuck2', snap: 'snaps2', fx: 'whipA2' } },
      duel: { bars: 8, chords: 'duel', play: { lead: 'cross', oh: 'round', bass: 'vamp', tic: 'vamp', chop: 'offs2*6 ~*2', kit: 'duelK*3 crashIn bang', desk: 'class*3 ~*2', snap: 'two*7 ~' } },
      B2: { bars: 8, chords: 'B', play: { brass: 'halfX', kids: 'halfO', kazoo: 'halfOk', bass: 'strut', tic: 'strut', bone: 'rude2', chop: 'offs*7 ~', kit: ['ska*3 skaX stairs', 'crash'], desk: 'classB', snap: 'two*7 ~' } },
      night: { bars: 8, chords: 'night', play: { bell: 'clock', ghost: 'slow', bass: 'lament', dark: 'dark', desk: 'ticktock&steps' } },
      desks: { bars: 8, chords: 'desks', play: { desk: 'drum', oh: 'low', twang: '~*4 tuneB', bass: 'wait', kit: 'creep', bone: '. | . | . | . | . | . | . | A2 - - - - - - A3/', fx: 'breath' } },
      A4: { bars: 8, chords: 'A', play: { lead: 'tune', brass: 'fat', twang: 'tune', kids: 'hey', ooh: 'ooh', bass: 'stops4', tic: 'stops4', bone: 'slash', keys: 'stamp', chop: 'chain2', kit: 'kitA4', desk: 'knuck4', snap: 'snaps', fx: 'whipA4' } },
      tag: { bars: 4, chords: 'tag', play: { bass: 'tagb', tic: 'tagb', chop: 'offs*3 ~', lead: ". . . F5' D5' F5' A5/ - | . . . . . . . . | . . . F5' D5' F5' Bb5/ - | A5! - . . . . . .", kids: ". | . . . Bb4' G4' Bb4' D5 - | . | .", kit: 'tagK', desk: 'tagD', snap: 'two*3 ~' } },
    },
    form: 'A B A2 duel B2 night desks A4 tag', loop: 'A', starts: 'A A2 A4', voice: 'lead kids brass ghost bell',
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
