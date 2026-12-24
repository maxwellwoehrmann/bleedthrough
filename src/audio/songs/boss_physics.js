/* NEWTON — "Equal and Opposite". C minor, 140. A cop show with a harpsichord in it. He is the law, and he is wearing a wig.
 *
 * Four steel balls hang in a row. Click, click, click, click, and the last one flies up. Then it comes down, and it falls the way things fall, long, shorter, short:
 *   EV-ry-thing goes UP - -   C C C C Ab   |   AND - THEN - it-comes-right-back   G - F - Eb D C B   |   C, bang.
 * That is the push. Every push has a push back: the trombone says the same thing from the other side (5 for 1, 4 for 2, 7 for 6), G G G G B | C - D - Eb F G Ab | G.
 *   and that's - - - the - - - LAW.   Eb, D, C, and two shouts.
 * "beat" is his second tune, on foot, with a siren: YOU have the RIGHT to re-MAIN on the FLOOR.
 * "float": somebody has let go of gravity. Four balls, and the last one goes up and does not come back. Three times. Then he finds it again (the day's own
 * falling line, spaced by the square root), and everything that is still up there comes down at once ("apples"): a bar each, then two a bar, then four.
 * Round two, up is down now, and he means it: every note of the song is turned over between Eb and E. Everybody who was C is G, everybody who was minor is major, what
 * went up goes down and falls back up. So the worst thing that can happen to you sounds like a coronation, in C major at half speed, with an organ and a choir.
 *   C C C C Ab | G F Eb D C B | C   ->   G G G G B | C D E F G Ab | G      and the law is 3, 4, FIVE.
 * At the end both laws are in force at the same time (D minor): what one hand throws, the other hand catches.
 *   0.0  harpsichord, trombone, bass, the balls, kit     0.2 chopped guitar, congas     0.32 trumpets     0.42 punches     0.5 brass in thirds     0.6 bows in sixteenths     0.7 busy kit
 * Form: drop 2 | A 8 | A2 8 | beat 8 | float 8 | apples 8, back to A (40) || upside 2 | neg 8 | neg2 8 | trial 8 | both 8 | both2 8, back to neg (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_physics = {
    name: 'Equal and Opposite', bpm: 140, beats: 4, key: 'C minor', space: 'plate', gain: 1,
    delay: { time: 0.75, fb: 0.2, lp: 2800, hp: 500 }, tone: [7500, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.2, rel: 0.1 },
    chords: {
      drop: 'Cm . Fm . | G7', A: 'Cm . Fm . | Cm/G . G7 . | Cm . G/B . | Cm . Fm . | Eb . Ab . | Bb7 | Ab . G7 . | Cm', A2: 'Cm . Fm . | Cm/G . G7 . | Cm . G/B . | Cm . Fm . | Eb . Ab . | Bb7 | Ab . G7 . | Cm . C7 .',
      beat: 'Fm | Cm | Fm | Cm | Db | Ab | D7 | G7',
      float: 'Abmaj7 | Fm9 | Cm7 | Gm7 | Abmaj7 | Am7b5 | G7sus4 | G7',
      apples: 'Cm | Ab | Fm | G7 | Cm . Ab . | Fm . G7 . | Cm Ab Fm G7 | G7',
      upside: 'Fm6 | %', neg: 'C . G/B . | C . Fm6 . | C . Fm/Ab . | G7 | Am . Em/G . | Am . Dm6 . | Em . Fm6 . | C', neg2: 'C . G/B . | C . Fm6 . | C . Fm/Ab . | G7 | Am . Em/G . | Am . Dm6 . | Em . Fm6 . | C . A7 .',
      trial: 'Dm/A | A7 | Dm/A | A7 | Bb/A | Gm/A | A7 | %',
      both: 'Dm . A7b9 . | % | % | % | F . Dm . | C7 | Bb . A7 . | Dm', both2: 'Dm . A7b9 . | % | % | % | F . Dm . | C7 | Bb . A7 . | Dm . G7 .',
    },
    pat: {
      /* ---- push. The second time, the last bar is four clicks again and pushes the next section */
      push: "C5' C5' C5' C5' Ab5! - - - | G5 - F5 - Eb5 D5 C5 B4 | C5! - . . . . . . | . | Eb5' Eb5' Eb5' Eb5' C6! - - - | Bb5 - Ab5 - G5 F5 Eb5 D5 | Eb5! - - - D5! - - - | C5! - - . . . . .",
      push2: "C5' C5' C5' C5' Ab5! - - - | G5 - F5 - Eb5 D5 C5 B4 | C5! - . . . . . . | . | Eb5' Eb5' Eb5' Eb5' C6! - - - | Bb5 - Ab5 - G5 F5 Eb5 D5 | Eb5! - - - D5! - - - | C5! - - . C5' C5' C5' C5'",
      /* ---- push back */
      back: ". | . | G4' G4' G4' G4' B3! - - - | C4 - D4 - Eb4 F4 G4 Ab4 | G4! - . . . . . . | . | . | .",
      /* ---- on foot */
      beat: "F5 - E5 F5 Ab5 - G5 F5 | Eb5 - D5 C5 G5 - - - | F5 - E5 F5 Ab5 - Bb5 Ab5 | G5 - F5 Eb5 C5 - - - | F5 - E5 F5 Db6 - C6 Bb5 | Ab5 - G5 F5 Eb5 - - - | F#5 - E5 F#5 A5 - C6 A5 | B5! - - - G5' G5' G5' G5'",
      siren: ". | . . . . G5@2 C6@2 | . | . . . . G5@2 C6@2 | . | . . . . Eb5@2 Ab5@2 | . | G5@2 D6@2 . .",
      /* ---- nobody is holding anything down */
      balls: "C5 . C5 . C5 . C5 . | .", up1: '. | Ab5@8 | . | Bb5@8 | . | C6@8 | D6@8 | .', drift: ". | . . x1 x2 x3 x4 x5 x6", spill: 'G5@1.79 F#5@.74 F5@.57 Eb5@.48 C5@.42',
      /* ---- things that fall. The pauses between the notes go like the square roots, because he is watching */
      drop: "C5' C5' C5' C5' Ab5! - - - | G5@1.16 F5@.48 Eb5@.37 D5@.31 C5@.27 B4@.25 Ab4@.23 G4@.21 F4@.2 Eb4@.19 D4@.18 B3@.17",
      fallA: 'C6@1.41 Bb5@.59 Ab5@.45 G5@.38 F5@.33 Eb5@.3 D5@.28 C5@.26 | . | F6@1.41 Eb6@.59 Db6@.45 C6@.38 Bb5@.33 Ab5@.3 G5@.28 F5@.26 | . | C6@.89 Bb5@.37 Ab5@.28 G5@.24 Eb5@.22 .@2 | F6@.89 Eb6@.37 C6@.28 Bb5@.24 Ab5@.22 .@2 | C6 G5 Eb5 C5 . . . . F6 C6 Ab5 F5 . . . . | G6 F6 Eb6 D6 C6 B5 Ab5 G5 F5 Eb5 D5 C5 B4 Ab4 G4 B3',
      fallB: '. | Eb6@1.41 Db6@.59 C6@.45 Bb5@.38 Ab5@.33 G5@.3 F5@.28 Eb5@.26 | . | G6@1.41 F6@.59 Eb6@.45 D6@.38 C6@.33 B5@.3 Ab5@.28 G5@.26 | .@2 Eb6@.89 C6@.37 Bb5@.28 Ab5@.24 Eb5@.22 | .@2 G6@.89 F6@.37 D6@.28 B5@.24 G5@.22 | . . . . Eb6 C6 Ab5 Eb5 . . . . G6 D6 B5 G5 | G6 F6 Eb6 D6 C6 B5 Ab5 G5 F5 Eb5 D5 C5 B4 Ab4 G4 B3',
      land: 'C5@8 | Eb5@8 | F5@8 | G5@8 | C5@4 Eb5@4 | F5@4 G5@4 | C5@2 Eb5@2 F5@2 G5@2 | B5! - - - . . . .', tail: '. | . | . | . | . | . | . | . . G6@.89 Eb6@.37 D6@.28 C6@.24 G5@.22',
      spin: '. | . | . | x6 x5 x4 x3 x5 x4 x3 x2 x4 x3 x2 x1 x3 x2 x1 .',
      /* ---- and things that fall up */
      upside: '. . . . . . . . | F3@1.16 Ab3@.48 C4@.37 D4@.31 F4@.27 Ab4@.25 C5@.23 D5@.21 F5@.2 Ab5@.19 C6@.18 D6@.17', riseA: '. | . | . | . | . | . | . | . . C5@.89 E5@.37 G5@.28 C6@.24 E6@.22',
      neg: "G5' G5' G5' G5' B4! - - - | C5 - D5 - E5 F5 G5 Ab5 | G5! - - . . . . . | . | E5' E5' E5' E5' G4! - - - | A4 - B4 - C5 D5 E5 F5 | E5! - - - F5! - - - | G5! - - - - . . .",
      negB: ". | . | C5' C5' C5' C5' Ab5! - - - | G5 - F5 - E5 D5 C5 B4 | C5! - . . . . . . | . | . | .", negLow: ". | . | C4' C4' C4' C4' Ab4! - - - | G4 - F4 - E4 D4 C4 B3 | C4! - . . . . . . | . | . | .",
      /* ---- on trial: the ball flies a little higher every time, and then there is no time */
      trial: ". | . | A4' A4' A4' A4' F5! - - - | A4' A4' A4' A4' G5! - - - | A4' A4' A4' A4' Bb5! - - - | A4' A4' A4' A4' D6! - - - | A4' A4' C#6 - A4' A4' E6 - | A5! . . . . . . .",
      upA: '. | . | . | . | . | . | . | . . A4 C#5 E5 G5 A5 Bb5 C#6 E6',
      /* ---- both at once. What goes up on the left comes down on the right, and then they change places */
      top: "D5' D5' D5' D5' Bb5! - - - | A5 - G5 - F5 E5 D5 C#5 | A5' A5' A5' A5' C#5! - - - | D5 - E5 - F5 G5 A5 Bb5 | F5' F5' F5' F5' D6! - - - | C6 - Bb5 - A5 G5 F5 E5 | F5! - - - E5! - - - | D5! - - . . . . .",
      low: "A4' A4' A4' A4' C#4! - - - | D4 - E4 - F4 G4 A4 Bb4 | D4' D4' D4' D4' Bb4! - - - | A4 - G4 - F4 E4 D4 C#4 | F4' F4' F4' F4' A3! - - - | Bb3 - C4 - D4 E4 F4 G4 | F4! - - - G4! - - - | A4! - - . . . . .",
      over: 'D5@4 E5@4 | F5@4 E5@4 | D5@4 E5@4 | F5@4 G5@4 | A5@4 F5@4 | G5@8 | Bb5@4 A5@4 | A5@6 . .',
      /* ---- the balls: left, right */
      tickL: "R . . . R . . .", tickR: ". . R . . . R .", tockL: "w . . . w . . .", tockR: ". . v . . . v .", fourL: 'w . w . . . . .', fourR: '. v . v . . . .', fourLn: 'R . R . . . . .', fourRn: '. R . R . . . .', oneL: 'w . . . . . . .', oneR: '. . . . v . . .', 
      /* ---- the car */
      funk: "R - . R . . R^ . R . . 5 . 5 R^ . | R - . R . . R^ . R . R 5 . 3 . nb", funkS: "R! - . . . . . . . . . . R R 5v nb", funkQ: "R! - . . . . . . R R . R . R R nb",
      walk: "R . R^' . 5 . 3 . | R . 5 . R^' . nb .", walkE: "R . 3 . 5 . R^ . | R' R' . . R' R' R' R'", dig: 'R R R R R R R R', digS: 'R R R R R R R R R R R R R R R R', bang: "R! - - . . . . .", 
      halfB: "R! - - - - - . R . . 5 . R - nb - | R! - - - - - . R . . R . 5 . 7v nb", halfC: "R! - - - - - . . R! - - - - - . nb",
      chank: "x'? . x' . . x' . x'? . x'? x' . . x' . x'?", chankS: "x' . . . . . . . . . . . x'? x'? x' .", offs: ". x' . x' . x' . x'",
      punch: "x'! . . . . . . . | . | x'! . . . . . . x' | . . . x' . . . . | x'! . . . . . . . | . | x! - - - x! - - - | x'! . . . x'! . x'! .", punchB: ". | . . . . . . x'! x'! | . | . . . . . . x'! x'! | . | . . . . . . x'! x'! | x! - - - - - . . | x'! . x'! . x'! x'! x'! x'!",
      bang2: "R! - - - - - . . n! - - - - - . .", landL: 'C4@8 | Eb4@8 | F4@8 | G4@8 | C4@4 Eb4@4 | F4@4 G4@4 | C4@2 Eb4@2 F4@2 G4@2 | G3! - - - . . . .', last: 'G5 F5 Eb5 D5 C5 B4 Ab4 G4 F4 Eb4 D4 C4 B3 Ab3 G3 B2', bangP: "x'! . . . . . . . | x'! . . . . . . . | x'! . . . . . . . | x'! . . . . . . . | x'! . . . x'! . . . | x'! . . . x'! . . . | x'! . x'! . x'! . x'! . | x! - - - . . . .",
      beatL: 'F4 - E4 F4 Ab4 - G4 F4 | Eb4 - D4 C4 G4 - - - | F4 - E4 F4 Ab4 - Bb4 Ab4 | G4 - F4 Eb4 C4 - - - | F4 - E4 F4 Db5 - C5 Bb4 | Ab4 - G4 F4 Eb4 - - - | F#4 - E4 F#4 A4 - C5 A4 | B4! - - - G4 G4 G4 G4', spill0: 'G5@1.16 F5@.48 Eb5@.37 D5@.31 C5@.27 B4@.25 Ab4@.23 G4@.21 F5@.2 Eb5@.19 D5@.18 B4@.17',
      dropK: { k: 'X...............', c: 'X...............', s: '..........o.oxxx' }, negP: "x'! . . . . . . . | . . . . x' . . . | x'! . . . . . . . | . . . x' . . . . | x'! . . . . . . . | . . . . x' . . . | x! - - - x! - - - | x'! . . . x'! . x'! .", trialL: '. | . | . | . | A3 A3 A3 A3 Bb4! - - - | A3 A3 A3 A3 D5! - - - | A3 A3 C#4 - A3 A3 E4 - | A4! . . . . . . .', xb: 'x!@8 | .', upsideX: '. . . . . . . . | F4@1.16 Ab4@.48 C5@.37 D5@.31 F5@.27 Ab5@.25 C6@.23 D6@.21 F6@.2 Ab6@.19 C7@.18 D7@.17', trialB: "A4' A4' A4' A4' Bb5! - - - | A4' A4' A4' A4' D6! - - - | A4' A4' C#6 - A4' A4' E6 - | A5! . . . . . . .",
      pedB: "R . . . R . . .", siren2: 'F5@2 Bb5@2 F5@2 Bb5@2 | G5@2 D6@2 G5@2 D6@2 | . | .', tail2: '. | . | . | . | . | . | . | . . A6@.89 F6@.37 E6@.28 D6@.24 A5@.22', riseG: '. | . | . | . | . | . | . | . . D5@.89 F5@.37 G5@.28 B5@.24 D6@.22',
      hah: ". . . . x'! . x'! .", 
      chase: "x1' x1' x2' x1' x1' x2' x1' x1' x1' x2' x1' x1' x2' x1' x2' x1'", web: "x1' x3' x2' x4' x3' x5' x4' x3'",
      longs: 'x', pulse: "x' x' x' x' x' x' x' x'",
      yes: '. | . | x@8 | x@4 x@4 | . | . | x@4 x@4 | x@6 . .',
      timpA: "R! . . . . . . . | . . . . 5v:5 5v:6 5v:7 5v:8", timpE: "R! . . . n . . . | R! . . . . . . .", timpN: "R! . . . . . . . | R! . . . . . 5v 5v", ped: "R:4 . . . R:4 . . . | R:5 . R:5 . R:5 . R:5 .", pedR: '[R:5 R:5 R:5 R:5]*2 [R:6 R:6 R:6 R:6]*2', bangT: 'R! . . . . . . .',
      apT: 'R! . . . . . . . | R! . . . . . . . | R! . . . . . . . | R! . . . . . . . | R! . . . R! . . . | R! . . . R! . . . | R! . R! . R! . R! . | [R:5 R:5 R:6 R:6]*2 [R:7 R:7 R:8 R:8]*2',
      /* ---- drums. Somebody is being followed */
      cop: { k: 'x.....x.x.....x.|x..x..x.x.......', s: '....X.......X...|....X..o.o..X..o', h: 'x.xxx.xxx.xxx.xx' }, cop2: { k: 'x..x..x.x..x..x.|x..x..x.x.x...x.', s: '....X..o.o..X..o|....X..o.o..X.oo', h: 'xxxxxxxxxxxxxxxx', w: 'x...x...x...x...' },
      lawK: { k: 'x.......x.......|x...........x.x.', s: '................|........oooox.x.', c: 'X.......X.......|X...............' }, clickK: { k: 'x.......x.......|x...............', s: '................|........x.x.x.x.' }, copL: { k: 'x.......x.......|x...............', s: '................|........X.X.X.X.', c: 'X.......X.......|X...............' },
      crash: { c: 'X...............|................|................|................' }, foot: { k: 'x.......x.......', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.', w: 'x...x...x...x...' }, foot2: { k: 'x..x..x.x..x..x.', s: '....X.......X..o', h: 'xxxxxxxxxxxxxxxx', w: 'x...x...x...x...' }, footE: { k: 'x...............', s: '................|x.x.....x.x.x.x.', h: 'x.x.x.x.........', c: 'X...............|................' },
      ap: { k: 'x...............|x...............|x...............|x...............|x.......x.......|x.......x.......|x...x...x...x...|X...............', c: 'X...............|x...............|x...............|x...............|X.......x.......|x.......x.......|x...x...x...x...|X...............', s: '....o.....o.o...|....o.....o.o.o.|....x.....x.x...|....x.....x.x.xx|....x.xx....x.xx|....x.xx....x.xx|..xx..xx..xx..xx|xxxxxxxxxxxxXXXX', t3: '................|................|................|................|................|................|................|........xxxxXXXX' },
      upK: { k: 'X...............|................', c: 'X...............|................', s: '................|............xxxx' },
      halfT: { k: 'x.....x...x.....|x..x......x...x.', s: '........X.......', r: 'x...x...x...x...' }, halfT2: { k: 'x..x..x...x..x..|x..x......x..xx.', s: '........X......o', r: 'x.x.x.x.x.x.x.x.', e: 'x...x...x...x...' }, halfE: { k: 'x.......x.......|x...............', s: '................|........X.X.X.X.', c: 'X.......X.......|X...............' },
      trialK: { k: 'x...............|x...............|x...x...x...x...|x...x...x...x...|x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.|X...............', s: '................|................|................|............o.oo|oo.ooo.ooo.ooo.o|xo.xoo.xoo.xoo.x|xxxxxxxxxxxxxxxx|X.......xxxxXXXX', p: '....x.......x...|....x.......x...|................|................|................|................|................|................' },
      dbl: { k: 'x..xx..xx..xx.x.|x..xx..xx.xxx.xx', s: '....X..o....X..o|....X..o....X.oo', h: 'xxxxxxxxxxxxxxxx', w: 'x...x...x...x...' }, con: { q1: '..x...x...x..x..|..x...x...x...xx', q2: '......xx......x.|......xx....x...', q3: '....x.......x...' },
      boom: 'B! . . .', gong: 'G!+B . . .', revc: 'y:4@4', apD: { D: 'X...............|X...............|X...............|X...............|X.......X.......|X.......X.......|X...X...X...X...|X...............', d: '............o.oo|............o.oo|............o.oo|............x.xx|....x.xx....x.xx|....x.xx....x.xx|..xx..xx..xx..xx|................' }, big: { D: 'X.........x.....|X.........x..xx.' },
      bounce: "b!@1.2 b:7@.75 b:6@.46 b:5@.29 b:4@.18 b:3@.12 .@1", steps: 'k . t . k . t .',
    },
    tracks: {
      hp: { inst: 'harpsi', vol: 1.5, pan: -0.08, rev: 0.14, dly: 0.05, vel: 0.88 },
      tpt: { inst: 'trumpet', vol: -1, pan: -0.16, rev: 0.16, vel: 0.8, ivol: [-3, 1], in: 0.32, eq: [['pk', 2800, 1, -2.5]] },
      brass: { inst: 'brass', vol: -4, pan: 0.05, rev: 0.16, vel: 0.82, in: 0.5, harm: 1, oct: -1, eq: [['pk', 330, 0.9, -3]] },
      lowb: { inst: 'brass', vol: -2.5, pan: 0.24, rev: 0.16, vel: 0.85, eq: [['pk', 330, 0.9, -3]] },
      bone: { inst: 'trombone', vol: 0.5, pan: 0.26, rev: 0.14, mono: true, vel: 0.85, eq: [['pk', 320, 0.9, -2]] },
      clar: { inst: 'clarinet', vol: -2, pan: 0.3, rev: 0.16, oct: 1, vel: 0.82 },
      siren: { inst: 'mute', vol: -4, pan: 0.4, rev: 0.3, dly: 0.2, vel: 0.75, in: 0.15 },
      fl: { inst: 'flute', vol: 0, pan: 0.08, rev: 0.36, dly: 0.2, legato: true, vel: 0.75, expr: 0.5, att: 0.05 },
      cel: { inst: 'celesta', vol: -1, pan: -0.2, rev: 0.3, vel: 0.75, reg: ['G4', 'G5'], voices: 4 },
      glass: { inst: 'glass', vol: -6, rev: 0.4, reg: ['C4', 'C5'], voices: 3, vel: 0.6 },
      drop: { inst: 'harpsi', vol: 0, pan: -0.45, rev: 0.18, dly: 0.08, vel: 0.85, reg: ['C4', 'C5'], voices: 4 },
      drop2: { inst: 'xylo', vol: -4, pan: 0.45, rev: 0.18, dly: 0.08, vel: 0.8, reg: ['G4', 'G5'], voices: 4 },
      org: { inst: 'organ', vol: -1, pan: 0.02, rev: 0.26, vel: 0.9, eq: [['pk', 330, 0.8, -3]] },
      chor: { inst: 'choir', vol: 0, rev: 0.28, vel: 0.92, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 3]] },
      crowd: { inst: 'choir', vol: -6, rev: 0.32, reg: ['E3', 'C5'], voices: 4, vel: 0.75, in: 0.55, eq: [['pk', 350, 0.9, -4]] },
      shout: { inst: 'chant', vol: -4, rev: 0.2, reg: ['G3', 'G4'], voices: 3, vel: 0.9 },
      ballL: { inst: 'perc', vol: -2, pan: -0.75, rev: 0.12, vel: 0.8 }, ballR: { inst: 'perc', vol: -2, pan: 0.75, rev: 0.12, vel: 0.8 },
      steelL: { inst: 'glock', vol: -11, pan: -0.75, rev: 0.14, reg: 'C6', vel: 0.8 }, steelR: { inst: 'glock', vol: -11, pan: 0.75, rev: 0.14, reg: 'C6', vel: 0.8 },
      bass: { inst: 'synbass', vol: -2.5, reg: 'C2', mono: true, vel: 0.82, lp: 2400, pump: true, eq: [['pk', 250, 0.9, -3]] },
      gtr: { inst: 'gtr', vol: -7, pan: 0.36, rev: 0.06, reg: ['A3', 'G4'], voices: 2, vel: 0.7, strum: 4, hp: 240, in: 0.2 },
      punch: { inst: 'stab', vol: -4, pan: 0.12, rev: 0.15, reg: ['G3', 'A4'], voices: 4, vel: 0.8, in: 0.42, eq: [['pk', 330, 0.9, -3]] },
      bows: { inst: 'spicc', vol: -8, pan: -0.36, rev: 0.12, reg: ['G3', 'G4'], voices: 2, vel: 0.7, in: 0.6, pump: true },
      growl: { inst: 'growl', vol: -6, reg: 'C2', mono: true, vel: 0.85, hp: 70, in: 0.4, pump: true, eq: [['pk', 280, 0.9, -3]] },
      kit: { inst: 'rock', vol: 0, rev: 0.06, vel: 0.82, mix: { w: -6, h: -5, c: -3 } },
      con: { inst: 'perc', vol: -5, pan: 0.2, rev: 0.08, vel: 0.75, in: 0.2 },
      timp: { inst: 'timp', vol: -5, rev: 0.16, reg: 'C2', vel: 0.82 },
      fx: { inst: 'orch', vol: -4, rev: 0.22, vel: 0.85 },
      desk: { inst: 'school', vol: -3, pan: 0.1, rev: 0.16, vel: 0.78 },
    },
    sections: {
      drop: { bars: 2, chords: 'drop', play: { hp: 'drop', drop2: '~ spill0', ballL: 'fourL ~', ballR: 'fourR ~', steelL: 'fourLn ~', steelR: 'fourRn ~', fx: '~ revc', timp: '~*1 pedR', kit: '~ dropK', brass: '. . . . Ab5! - - - | .', punch: ". . . . x! - - - | .", bass: '. . . . n! - - - | .' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-0.8, -0.4] } }, play: { hp: 'push', tpt: 'push', brass: 'push', bone: 'back', clar: 'back', ballL: 'tockL*7 fourL', ballR: 'tockR*7 fourR', steelL: 'tickL*7 fourLn', steelR: 'tickR*7 fourRn', bass: 'funk*3 bang2 funkS', gtr: 'chank*6 ~ chankS', punch: 'punch', bows: 'chase*6 ~*2', kit: { 0: ['cop*3 lawK', 'crash'], 0.7: ['cop2*3 lawK', 'crash'] }, con: 'con*3 ~*2', shout: '~*7 hah', timp: '~*6 timpE', drop: 'spin&tail' } },
      A2: { bars: 8, chords: 'A2', play: { hp: 'push2', tpt: 'push2', brass: 'push2', bone: 'back', clar: 'back', ballL: 'tockL*8', ballR: 'tockR*8', steelL: 'tickL*8', steelR: 'tickR*8', bass: 'funk*3 bang2 funkQ', gtr: 'chank*6 ~ chankS', punch: 'punch', bows: 'chase*6 ~*2', kit: { 0: ['cop*3 clickK', 'crash'], 0.7: ['cop2*3 copL', 'crash'] }, con: 'con*3 ~*2', timp: '~*6 timpE', drop: 'spin', drop2: 'spin' } },
      beat: { bars: 8, key: 'F minor', chords: 'beat', play: { hp: 'beat', clar: 'beatL', tpt: { 0.5: 'beat' }, siren: 'siren', bass: 'walk*3 walkE', gtr: 'offs*6 ~*2', punch: 'punchB', bows: 'chase*7 ~', kit: { 0: ['foot*6 footE', 'crash'], 0.62: ['foot2*6 footE', 'crash'] }, desk: 'steps', con: 'con*3 ~*2', ballL: '~*7 fourL', ballR: '~*7 fourR' }, vol: { tpt: -2 } },
      float: { bars: 8, chords: 'float', auto: { all: { vol: [4, 4] } }, play: { cel: ['balls*3 ~*2', 'drift*3 ~*2'], fl: 'up1', glass: 'longs*7 ~', hp: '~*7 spill', ballL: 'oneL ~ oneL ~ oneL ~*3', ballR: 'oneR ~ oneR ~ oneR ~*3', fx: 'boom ~*6 revc', timp: '~*7 pedR', desk: '~*5 bounce ~*2' } },
      apples: { bars: 8, chords: 'apples', auto: { all: { vol: [-2, 0.5] } }, play: { drop: 'fallA', drop2: 'fallB', brass: 'land', tpt: 'land', hp: '~*7 last', bone: 'landL', bass: 'dig*7 bang', bows: { 0.45: 'chase*7 ~' }, punch: "bangP", kit: 'ap', fx: 'apD', timp: 'apT', growl: 'dig*7 bang' }, vol: { hp: 1, tpt: 1.5, brass: 1 } },
      /* ---- round two. Everybody hold on to your wig */
      upside: { bars: 2, key: 'C major', chords: 'upside', play: { hp: 'upside', drop2: 'upsideX', org: 'xb', shout: "x'! . . . . . . . | .", fx: ['gong ~', '~ revc'], kit: 'upK', timp: 'bangT pedR', bass: 'bang ~', growl: 'bang ~', ballL: '. . . . . . . . | .', brass: "Ab4! - - . . . . . | ." } },
      neg: { bars: 8, key: 'C major', chords: 'neg', auto: { all: { vol: [-0.8, -0.8] } }, play: { org: 'neg', chor: 'neg', brass: 'neg', tpt: { 0.55: 'neg' }, hp: 'negB', bone: 'negLow', clar: 'negLow', bass: 'halfB*3 halfC bang', growl: 'halfB*3 halfC bang', kit: { 0: ['halfT*3 halfE', 'crash'], 0.75: ['halfT2*3 halfE', 'crash'] }, fx: 'big*3 ~*2', punch: { 0.42: 'negP' }, timp: 'timpN*3 timpE', drop: 'riseA', drop2: 'riseA', ballL: 'tockL*7 ~', ballR: 'tockR*7 ~', shout: '~*7 hah' }, vol: { chor: 1, bone: 1 } },
      neg2: { bars: 8, key: 'C major', chords: 'neg2', auto: { all: { vol: [-0.8, -0.8] } }, play: { org: 'neg', chor: 'neg', brass: 'neg', tpt: 'neg', hp: 'negB', drop: 'web*2 ~*2 web*3 ~', bone: 'negLow', clar: 'negLow', bass: 'funk*3 bang2 funkQ', gtr: 'chank*6 ~*2', bows: 'chase*6 ~*2', kit: { 0: ['cop*3 lawK', 'crash'], 0.7: ['cop2*3 lawK', 'crash'] }, punch: 'punch', timp: 'timpN*3 timpE', con: 'con*3 ~*2', shout: '~*7 hah', ballL: 'tockL*7 ~', ballR: 'tockR*7 ~' }, vol: { chor: -1 } },
      trial: { bars: 8, key: 'D minor', chords: 'trial', auto: { all: { vol: [1.5, 0] } }, play: { hp: 'trial', tpt: '~*4 trialB', bone: 'trialL', ballL: 'tockL*2 fourL*4 ~*2', ballR: 'tockR*2 fourR*4 ~*2', steelL: 'tickL*2 fourLn*4 ~*2', steelR: 'tickR*2 fourRn*4 ~*2', bass: '~*2 pedB*2 dig*2 digS bang', bows: { 0: 'pulse*7 ~' }, kit: 'trialK', timp: 'ped*3 pedR ~', siren: '~*4 siren2', drop2: 'upA', drop: 'upA', fx: 'boom ~*6 revc', org: '~*4 longs*3 ~' }, vol: { org: -7, steelL: 4, steelR: 4, bows: 2 } },
      both: { bars: 8, key: 'D minor', chords: 'both', auto: { all: { vol: [-0.8, -0.8] } }, play: { hp: 'top', tpt: 'top', org: 'top', lowb: 'low', bone: 'low', bass: 'funk*3 bang2 funkS', growl: 'funk*3 bang2 ~', gtr: 'chank*6 ~*2', bows: 'chase*6 ~*2', kit: { 0: ['cop2*3 lawK', 'crash'], 0.72: ['dbl*3 copL', 'crash'] }, crowd: 'yes', punch: 'punch', timp: 'timpA*3 timpE', shout: '~*7 hah', fx: 'gong ~*7', drop: 'tail2' }, vol: { org: 0, tpt: 1.5, hp: 1, lowb: -2, bone: -1.5 } },
      both2: { bars: 8, key: 'D minor', chords: 'both2', auto: { all: { vol: [-0.8, -0.6] } }, play: { hp: 'top', tpt: 'top', org: 'top', lowb: 'low', bone: 'low', chor: 'over', bass: 'funk*3 bang2 funkQ', growl: 'funk*3 bang2 ~', gtr: 'chank*6 ~*2', bows: 'chase*6 ~*2', kit: { 0: ['cop2*3 lawK', 'crash'], 0.72: ['dbl*3 copL', 'crash'] }, punch: 'punch', timp: 'timpA*3 timpE', shout: '~*7 hah', drop: 'riseG', drop2: 'riseG' }, vol: { org: 0, tpt: 1.5, hp: 1, lowb: -2, bone: -1.5, chor: -9 } },
    },
    theme: { inst: 'harpsi', vol: 2, tune: "C5 C5 C5 C5 Ab5@4 | G5@2 F5@2 Eb5 D5 C5 B4 | C5@2 .@6 | Eb5@4 D5@4" },
    form: 'drop A A2 beat float apples upside neg neg2 trial both both2', loop: 'A', rounds: 'drop:A upside:neg', count: 'harpsi', voice: 'hp tpt org chor fl',
    sting: {
      score: { q: 4, len: 1, play: [['harpsi', 'x3:7 x4:7 x5:8 x7:9', -3, { reg: ['G4', 'G5'] }], ['glock', '. . . x7:7', -10]] },
      combo: { q: 2, len: 2, play: [['trumpet', '5:9 b5:8 4:8 3:8 R:9 - - .', -3, { reg: 'C5', mono: 1 }], ['harpsi', 'x4 x5 x6 x7 x8:9 . . .', -5, { reg: ['G4', 'G5'] }], ['stab', 'x:7 . . . x:9 - . .', -6, { reg: ['G3', 'A4'], voices: 4 }], ['orch', 's s s s D!+c . . .', -5]] },
      loss: { q: 1, len: 4, roman: 'I . . .', play: [['trombone', 's12@.71 s10@.29 s9@.23 s7@.19 s5@.16 s3@.15 s2@.14 s0>@.13 .@2', -2, { reg: 'E2', mono: 1 }], ['school', '.@2 L+b!@.6 b:6@.38 b:5@.23 b:4@.15 b:3@.09 .@.55', -3]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
