/* ATLAS — "Hold This a Second". F, 138, felt half as fast, because everything on his shoulders is.
 *
 * He plays the horn that people play on mountains. It has no valves, so it only owns the notes that live in the tube, F C F A C, and one that is out of tune with every
 * piano in the world, a B where a B flat ought to be. That B is his. He pushes a fifth up into the air, it slips back over it, and two drums fall, one left, one right:
 *   HOLD THIIIS   F C -     it is ON-ly FRANCE   B C B A F   (boom boom)       HOLD THIIIS   F C -     and a bit of SPAIN   D C B A C   (boom boom)
 *   I HAVE one   F Eb C     NOSE, and it   D C A     ITCHes like a   B C A G     MOUNTAIN   F   (boom boom)
 * The drums are from everywhere and stand everywhere: big ones on the left, hands and wood on the right, the floor in the middle.
 * "globe": from far enough away it is really very pretty. He calls, and the next mountain calls back, twice as fast.
 * "drift": two continents, one rhythm. The right one stays, the left one slides an eighth earlier every bar, until they meet again on the other side.
 * The bridge is the nose. It itches. Aah. Aaah. AAAAH. (tchi.) And then the other one.
 * Round two: HE DROPPED IT. It falls for a whole bar. Now his hands are free, the volcano goes off, and the half time is over: B flat minor, twice as fast, and it is no longer
 * a horn, it is a crowd. The same tune fits, with the same foreign note in it, and there it is not quaint at all. "eons" is what he always wanted to say:
 *   E-ONS   F Bb     E-ONS   Gb Bb     and not ONE thank-you CARD   F F Ab Gb F Db
 * "far" is the globe, falling, seen from the moon. In "crown" he catches it: F major again, with all the drums still running.
 *   0.0  horn, tuba, drums left and right, marimba, desk     0.16 slow kit     0.32 trumpet, crew     0.44 choir     0.5 brass, growl for tuba     0.62 more hands    0.85 double kick
 * Form: lift 2 | A 8 | A2 8 | globe 8 | drift 8 | itch 8 | A3 8, back to A (48) || drop 2 | lava 8 | eons 8 | far 8 | rise 8 | crown 8, back to lava (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  /* a continent: sixteen steps, and the same sixteen, moved */
  const PLATE = 'X..x.xx.X.x..x..', moved = (k) => PLATE.slice(k) + PLATE.slice(0, k), plates = [0, 2, 4, 6, 10, 12, 14].map(moved).join('|') + '|X.x.X.x.XxXxXXXX';
  BT.Songs.boss_geography = {
    name: 'Hold This a Second', bpm: 138, beats: 4, key: 'F major', space: 'hall', gain: -1.7,
    delay: { time: 1.5, fb: 0.3, lp: 2400, hp: 400 }, tone: [6000, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.22, rel: 0.14 },
    chords: {
      lift: 'F | %',
      A: 'F | % | F | F . C . | Eb | Bb/D | G7@3 C7@5 | F',
      globe: 'Db | Fm | Gb | % | Ab | Fm7 | Gb | C7',
      drift: 'F | % | Eb | % | Db | % | C7 | %',
      itch: 'Fm | Fm(maj7) | Gb | C7b9 | Fm | Fm(maj7) | C7b9 | C7',
      drop: 'F7 | Bbm',
      lava: 'Bbm | % | Bbm | Gb . F7 . | Db | Gb | C7@3 F7@5 | Bbm',
      eons: 'Bbm | Gb | Db | Bbm | Bbm | Gb | Gb | F7',
      far: 'Db | % | Db | Gb . Ab . | B | Gb/Bb | Bbm | Fsus4 . F7 .',
      rise: 'Bbm | B | C | Db | D . Eb . | E . F . | C7 | %',
      crown: 'F | % | F | F . C . | Eb | Bb/D | G7@3 C7@5 | F . F7 .',
    },
    pat: {
      /* ---- up with a fifth, and it slips */
      tune: 'F4! - - C5 - - - - | B4 C5 B4 A4 F4 - . . | F4! - - C5 - - - - | D5 C5 B4 A4 C5 - . . | F5! - - Eb5 - - C5 - | D5 - - C5 - - A4 - | B4 - - C5 - A4 G4 - | F4! - - - - - . .',
      tuneL: 'F3! - - C4 - - - - | B3 C4 B3 A3 F3 - . . | F3! - - C4 - - - - | D4 C4 B3 A3 C4 - . . | F4! - - Eb4 - - C4 - | D4 - - C4 - - A3 - | B3 - - C4 - A3 G3 - | F3! - - - - - . .',
      /* a man under it, going the other way */
      harmA: 'A4! - - A4 - - - - | G4 A4 G4 F4 C4 - . . | A4! - - A4 - - - - | B4 A4 G4 F4 G4 - . . | Bb4! - - Bb4 - - G4 - | Bb4 - - F4 - - F4 - | F4 - - G4 - E4 E4 - | A4! - - - - - . .',
      call: '[F3 C4] [F4 A4] C5! - | B4 - C5 - - - . .', callL: 'F2 - - - - - - - | - - - - - - . .',
      /* ---- the next mountain */
      globe: 'Ab4 - F4 - Ab4 - Db5 - | C5 - - - Ab4 - - - | Bb4 - Gb4 - Bb4 - Eb5 - | Db5 - - - Bb4 - - - | C5 - Ab4 - C5 - F5 - | Eb5 - - - C5 - Ab4 - | Db5 - Bb4 - Gb4 - Bb4 - | G4 - - - C5 - . .',
      echo: '. | . . Ab5 F5 Ab5 Db6 C6 - | . | . . Bb5 Gb5 Bb5 Eb6 Db6 - | . | . . C6 Ab5 C6 F6 Eb6 - | . | . . . . G5 Bb5 C6 -',
      globeL: 'F4@8 | Ab4@4 F4@4 | Gb4@8 | Bb4@4 Gb4@4 | Ab4@8 | C5@4 Ab4@4 | Bb4@4 Gb4@4 | E4@6 . .',
      drift: 'F4! - - - C5 - - - | B4 - - - - - . . | Eb4! - - - Bb4 - - - | A4 - - - - - . . | Db4! - - - Ab4 - - - | G4 - - - - - . . | C5! - - - E5 - - - | G5 - - - - - . .',
      driftH: 'F4! - - - C5 - - - | B4 - - - - - . . | Eb4! - - - Bb4 - - - | A4 - - - - - . . | Db4! - - - Ab4 - - - | G4 - - - - - . . | C4! - - - E4 - - - | G4 - - - - - . .',
      /* ---- could you possibly scratch my nose */
      tickle: ". . . . [C6' B5'] [C6' B5'] C6' . | . . . . . . . . | . . [Db6' C6'] [Db6' C6'] [Db6' C6'] [Db6' C6'] Db6' . | . . . . . . . . | [C6' B5'] [C6' B5'] [C6' B5'] [C6' B5'] [Db6' C6'] [Db6' C6'] [Db6' C6'] Db6' | [E6' Eb6'] [E6' Eb6'] [E6' Eb6'] [E6' Eb6'] [F6' E6'] [F6' E6'] [G6' F#6'] [G6' F#6'] | . | . . . . . . . .",
      ah: '. | C4+E4+Ab4:4@6 . . | . | Db4+E4+Bb4:6@6 . . | . | E4+Ab4+C5:8@8 | E4+Bb4+Db5:9@4 . . . . | .', drone: 'F2:4@8 | E2:4@8 | Gb2:4@8 | C3:4@8 | F2:4@8 | E2:5@8 | C2:5@4 . . . . | .',
      itchD: { e: '................|................|................|................|................|................|............o...|................', D: '................|................|................|................|................|................|................|........oxxxXXXX', v: '................|................|................|................|................|x...............|................|................' }, scratch: { g: '................|................|................|................|x.x.x.xx........|x.x.x.xxx.x.xxxx|................|................' },
      chooB: 'C5+F5+A5! - - - . . . .',
      /* ---- he dropped it */
      whee: 'C7 - C5/ - - - - - | .', dropH: '. | [Bb3 F4] [Bb4 Db5] F5! - E5 - - -', dropB: '. | R! - - - - - nb -',
      lava: 'Bb4! - - F5 - - - - | E5 F5 E5 Db5 Bb4 - . . | Bb4! - - F5 - - - - | Gb5 F5 E5 Db5 F5 - . . | Bb5! - - Ab5 - - F5 - | Gb5 - - F5 - - Db5 - | E5 - - F5 - Db5 C5 - | Bb4! - - - - - . .',
      lavaL: 'Bb3! - - F4 - - - - | E4 F4 E4 Db4 Bb3 - . . | Bb3! - - F4 - - - - | Gb4 F4 E4 Db4 F4 - . . | Bb4! - - Ab4 - - F4 - | Gb4 - - F4 - - Db4 - | E4 - - F4 - Db4 C4 - | Bb3! - - - - - . .',
      eons: 'F5! - Bb4 - - - . . | Gb5! - Bb4 - - - . . | . . F5 F5 Ab5! - Gb5 F5 | Db5! - - - - - . . | F5! - Bb4 - - - . . | Bb5! - Db5 - - - . . | . . F5 F5 Gb5! - F5 E5 | F5! - - - - - . .',
      eonsL: 'F4! - Bb3 - - - . . | Gb4! - Bb3 - - - . . | . . F4 F4 Ab4! - Gb4 F4 | Db4! - - - - - . . | F4! - Bb3 - - - . . | Bb4! - Db4 - - - . . | . . F4 F4 Gb4! - F4 E4 | F4! - - - - - . .',
      /* he answers himself in the holes */
      reply: ". . . . . Bb4' [Db5' Bb4'] F4' | . . . . . Bb4' [Db5' Bb4'] Gb4' | . | . . . . [F5' E5'] [Eb5' Db5'] Bb4' . | . . . . . Bb4' [Db5' Bb4'] F4' | . . . . . Bb4' [Db5' Bb4'] Gb4' | . | . . . . [C5' D5'] [Eb5' F5'] A5' .",
      /* ---- from the moon. The horn falls past the window, once: F E Eb Db Bb. Everybody in this building knows those stairs */
      far: 'Db5 - - Ab5 - - - - | G5 Ab5 G5 F5 Db5 - . . | Db5 - - Ab5 - - - - | Bb5 Ab5 G5 F5 Ab5 - . . | Db6 - - B5 - - Ab5 - | Bb5 - - Ab5 - - Gb5 - | F5@8 | .', farH: '. | . | . | . | . | . | F4 - E4 - Eb4 - Db4 - | Bb3 - - - A3 - - -', stars: "x1? . . x3? . . x2? . | . . x4? . . x1? . .",
      rise: 'Bb4! - F4 - - - . . | B4! - Gb4 - - - . . | C5! - G4 - - - . . | Db5! - Ab4 - - - . . | D5! - A4 - Eb5! - Bb4 - | E5! - B4 - F5! - C5 - | G5! - - - - - - - | - - - - . . . .', riseL: 'Bb3! - F3 - - - . . | B3! - Gb3 - - - . . | C4! - G3 - - - . . | Db4! - Ab3 - - - . . | D4! - A3 - Eb4! - Bb3 - | E4! - B3 - F4! - C4 - | G4! - - - - - - - | - - - - . . . .',
      crown: 'F4! - - C5 - - - - | B4 C5 B4 A4 F4 - . . | F4! - - C5 - - - - | D5 C5 B4 A4 C5 - . . | F5! - - Eb5 - - C5 - | D5 - - C5 - - A4 - | B4 - - C5 - A4 G4 - | F4! - - - A4 - . .', crownO: 'A5@8 | G5@4 A5@4 | C6@8 | B5@4 C6@4 | Bb5@8 | F5@4 A5@4 | F5@4 E5@4 | F5@4 Eb5@4',
      /* ---- things with a low centre of gravity */
      plod: "R! - - - - . 5v - | R - - - R' . . . | R! - - - - . 5v - | R - - - R' . . . | R! - - - - . 5v - | R - - - - . 5v - | R! - - - R - - nb | R! - - - R' . . .", sway: 'R - - - 5v - - - | R - - - 5 - - -', still: 'R! - - - - - - - | - - - - - - . .',
      grind: "R! - - R' . R 5v - | R! - - R' R' . . . | R! - - R' . R 5v - | R! - - R' R' . . . | R! - - R' . R 5v - | R! - - R' . R 5v - | R! - - R' R - - nb | R! - - R' R' . . .",
      burn: "R! R . R R . R R | R! R . R R' . . . | R! R . R R . R R | R! R . R R' . . . | R! R . R R . R R | R! R . R R . R R | R! R . R R . R nb | R! R . R R' . . .", burnG: "R! - - R' . . R' R' | R! - - R' R' . . . | R! - - R' . . R' R' | R! - - R' R' . . . | R! - - R' . . R' R' | R! - - R' . . R' R' | R! - - R' R! - - - | R! - - R' R' . . .",
      up8: "R! R R R R R R R | R! R R R R R R R | R! R R R R R R R | R! R R R R R R R | R! R R R R! R R R | R! R R R R! R R R | R! - - - - - - - | - - - - R!' R!' R!' R!'",
      wheel: 'x1 x3 x2 x4 x1 x3 x2 x4 | x1 x3 x2 x4 x1 . . .', wheel2: 'x1 x3 x2 x4 x3 x5 x4 x6 | x1 x3 x2 x4 x1 . . .', turn: 'x1 x3 x5 x6 x5 x3 x2 x4 | x1 x3 x4 x6 x5 x4 x3 x2',
      wide: 'x@8 | x@6 . .', broad: 'x!@8 | x!@6 . .', soft: 'x:4@8', hup: ". | . . . . . . x'! x'! | . | . . . . . . x'! x'! | . | . | . | . . . . . . x'! x'!", hey: "x'! . . . . . . . | . . . . . . x'! x'!", shout: "x! - x! - . . . . | x! - x! - . . . . | . . x' x' x! - x' x' | x! - . . . . . .", four: '. | . | . | . | . | . | . | . . . . x\'! x\'! x\'! x\'!',
      /* ---- drums. Left: skins as big as a door. Right: hands. Boom boom is one of each */
      left: { D: 'X.........x.....|x.......x...X...', d: '....o.x....x..o.|....o.x.........', i: '..o.....o.....oo|..o.............' }, left2: { D: 'X.....x...x...x.|x.....x.x...X...', d: '..xo..x...xo..x.|..xo..x.........', i: '....o.o.o...o.oo|....o.o.........' },
      right: { D: '................|..............X.' }, hands: { q1: 'x..o..x.o..o..x.|x..o..x.o.......', q2: '..x..o....x.....|..x..o..........', q3: '....x.......x...|....x...........', s: 'x.o.x.o.x.o.x.o.|x.o.x.o.x.......' }, hands2: { q1: 'x..x..x.x..x..x.|x..x..x.x.......', q2: '.ox..o.ox.ox..o.|.ox..o.ox.......', q3: '....x..x....x...|....x..x........', b: 'x..x..x...x.x...|x..x..x.........', s: 'x.o.x.o.x.o.x.oo|x.o.x.o.x.......' },
      floor: { B: 'X...............|................', a: '................|........x.......' }, floor8: { B: 'X...............|................|................|................', G: 'x...............|................|................|................' }, plateR: { q1: [PLATE.replace(/X/g, 'x')].concat(Array(6).fill(PLATE.replace(/X/g, 'x')), ['x.x.x.x.xxxxxxxx']).join('|'), w: 'x.......x.......' }, plateL: { d: plates.replace(/X/g, 'x'), D: plates.replace(/x/g, '.') }, plateB: { D: 'X.......x.......|X.......x.......|X.......x.......|X.......x.......|X.......x...x...|X.......x...x...|X...x...X...x...|X...X...X.X.XXXX' },
      desk: { t: 'x...x...x...x...', p: '..o...o...o...oo' }, clock: { t: 'x.......o.......' }, clock1: { t: 'x...............' }, heart: { D: 'x..o............|................' },
      slow: { k: 'x.........x.....|x.........x.....', s: '........X.......|........X.......', h: 'x...x...x...x...|x...x...x.......' }, slow2: { k: 'x..x......x..x..|x..x......x.....', s: '........X.......|........X.......', r: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.......' }, slow3: { k: 'x.xxx.x...xxx.x.|x.xxx.x...x.....', s: '........X.......|........X.......', r: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.......' },
      crash: { c: 'X...............|................|................|................' }, one: { c: 'X...............', k: 'X...............' }, driftK: { k: 'x.......x.......', h: 'x...x...x...x...', s: '................|................|................|................|........x.......|........x.......|....x.......x...|x...x...x.x.xxxx' },
      run: { k: 'x..x..x.x.x.....|x..x..x.x.......', s: '....X.......X...|....X...........', r: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.......', t2: '................|............X...', t3: '................|..............X.' }, run2: { k: 'xxx.xxx.xxx.xxx.|xxx.xxx.xx......', s: '....X.......X...|....X...........', e: 'x...x...x...x...|x...x...x.......', t2: '................|............X...', t3: '................|..............X.' },
      build: { k: 'x...x...x...x...|x...x...x...x...|x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|X...............|........X.X.X.X.', s: '............x...|............x...|............x...|............x.xx|....x.......x...|....x.......xxxx|X...............|........X.X.X.X.', c: '................|................|................|................|................|................|X...............|................' }, buildD: { D: 'X.....x.....X.X.|X.....x.....X.X.|X.....x.....X.X.|X.....x.....X.X.|X...X...X...X...|X...X...X...X...|X...............|........X.X.X.X.', d: '..xo..xo..xo....|..xo..xo..xo....|..xo..xo..xo....|..xo..xo..xo....|..xx..xx..xx..xx|..xx..xx..xx..xx|................|................', y: '................|................|................|................|................|................|........x.......|................' },
      rollup: '. . . . [R:4 R:4] [R:5 R:5] [R:6 R:6] [R:7 R:7]', boomR: { D: '..............X.' }, boomL: { D: 'X...........X...' }, up: 'y', riseR: { D: '..............X.|..............X.|..............X.|..............X.|......X.......X.|......X.......X.|X...............|..........X...X.' }, riseS: 'C5! - G4 - - - . . | Db5! - Ab4 - - - . . | D5! - A4 - Eb5! - Bb4 - | E5! - B4 - F5! - C5 - | G5! - - - - - - - | - - - - . . . .',
      timpA: "R! . . . . . . . | . . . . R . R R", timpD: '. | [R! R R R] [R R R R] R! . . . . .', gong: { B: 'X...............|................', G: 'X...............|................' }, dropD: { y: 'x...............|................', B: '................|X...............', G: '................|X...............', D: '................|X.........X.X...', a: '................|x...............' },
    },
    tracks: {
      east: { inst: 'orch', vol: -0.8, pan: -0.55, rev: 0.12, vel: 0.84 },
      west: { inst: 'orch', vol: 0, pan: 0.55, rev: 0.12, vel: 0.84 },
      hands: { inst: 'perc', vol: -1, pan: 0.5, rev: 0.12, vel: 0.74 },
      floor: { inst: 'orch', vol: -4, rev: 0.2, vel: 0.85, mix: { G: -4 } },
      desk: { inst: 'school', vol: -7, pan: -0.3, rev: 0.12, vel: 0.72 },
      tuba: { inst: 'tuba', vol: 0, reg: 'C2', mono: true, vel: 0.84, rev: 0.06, out: 0.5, eq: [['pk', 280, 0.8, -2]] },
      horn: { inst: 'horn', vol: 3, pan: -0.08, rev: 0.28, dly: 0.05, legato: true, mono: true, glide: 45, vel: 0.88, eq: [['pk', 380, 0.9, -2]] },
      air: { inst: 'flute', vol: -5, pan: 0.32, rev: 0.36, oct: 1, vel: 0.72, legato: true },
      wood: { inst: 'marimba', vol: -6, pan: 0.26, rev: 0.16, reg: ['C4', 'F5'], voices: 4, vel: 0.62, eq: [['pk', 320, 0.8, -4]] },
      kit: { inst: 'rock', vol: 0.5, rev: 0.07, vel: 0.84, in: 0.16 },
      tpt: { inst: 'trumpet', vol: -2, pan: 0.16, rev: 0.22, vel: 0.82, legato: true, in: 0.32, eq: [['pk', 2800, 1, -3]] },
      crew: { inst: 'chant', vol: -4, rev: 0.22, reg: ['F2', 'G3'], voices: 3, vel: 0.9, in: 0.32 },
      choir: { inst: 'choir', vol: -8, rev: 0.32, reg: ['A3', 'C5'], voices: 3, vel: 0.8, in: 0.44, enter: 2, eq: [['pk', 350, 0.9, -3]] },
      brass: { inst: 'brass', vol: -3, pan: -0.16, rev: 0.2, vel: 0.86, in: 0.5, eq: [['pk', 330, 0.9, -3]] },
      growl: { inst: 'growl', vol: -4.5, reg: 'F1', mono: true, vel: 0.85, in: 0.5, pump: true, eq: [['pk', 280, 0.9, -3], ['pk', 2600, 1, -3]] },
      gtr: { inst: 'power', vol: -7.5, reg: 'A1', mono: true, vel: 0.85, rev: 0.04, in: 0.56, hp: 85, pump: true, eq: [['pk', 300, 0.9, -3.5]] },
      timp: { inst: 'timp', vol: -5, pan: 0.08, rev: 0.16, reg: 'D2', vel: 0.8, in: 0.4 },
      nose: { inst: 'pizz', vol: 2, pan: 0.4, rev: 0.1, vel: 0.75 },
      ah: { inst: 'choir', vol: 0, pan: -0.06, rev: 0.34, vel: 0.85, eq: [['pk', 350, 0.9, -2]] },
      whee: { inst: 'theremin', vol: 0, pan: 0, rev: 0.3, mono: true, glide: 1100, vel: 0.8 },
      sing: { inst: 'choir', vol: 1, pan: 0.04, rev: 0.26, vel: 0.95, legato: true, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 3]] },
      moon: { inst: 'celesta', vol: 1, pan: 0.05, rev: 0.4, dly: 0.2, vel: 0.65, reg: ['F4', 'Ab5'], voices: 4 },
    },
    sections: {
      lift: { bars: 2, chords: 'lift', play: { horn: 'call', tuba: 'callL', brass: { 0: 'call' }, floor: 'gong', east: { D: 'X...............|x.......x...X...' }, west: 'right', kit: 'one ~', timp: '~ rollup', air: { 0.4: '. | B4 - C5 - - - . .' } }, vol: { horn: 1, brass: 1 } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-0.8, -0.8] } }, play: { horn: 'tune', air: 'tune', tuba: 'plod', growl: 'grind', wood: 'wheel', east: 'left', west: 'right', hands: { 0: 'hands', 0.72: 'hands2' }, floor: 'floor', desk: 'desk', kit: { 0: 'slow&crash', 0.62: 'slow2&crash', 0.85: 'slow3&crash' }, crew: 'hup', choir: 'wide', timp: 'timpA', brass: { 0.62: 'tuneL' }, tpt: { 0.62: 'tune' } } },
      A2: { bars: 8, chords: 'A', play: { horn: 'tune', air: 'tune', tpt: 'harmA', brass: 'tuneL', tuba: 'plod', growl: 'grind', gtr: 'burnG', wood: 'wheel2', east: 'left2', west: 'right', hands: 'hands2', floor: 'floor', desk: 'desk', kit: { 0: 'slow2&crash', 0.82: 'slow3&crash' }, crew: 'hup', choir: 'wide', timp: 'timpA' }, vol: { tpt: -1.5 } },
      globe: { bars: 8, key: 'Db major', chords: 'globe', auto: { all: { vol: [1.5, 1.5] } }, play: { horn: 'globe', air: 'echo', tuba: 'sway', wood: 'turn', east: 'heart', hands: { s: 'o.o.o.o.o.o.o.o.' }, desk: 'clock', choir: 'soft', ah: 'globeL', growl: 'still' }, vol: { ah: -5, growl: -4, air: 4.5, wood: 2 } },
      drift: { bars: 8, chords: 'drift', auto: { all: { vol: [-1.5, 0.5] } }, play: { horn: 'driftH', tpt: 'drift', east: 'plateL', hands: 'plateR', floor: 'plateB', wood: { 0.6: 'wheel' }, tuba: 'still', growl: 'still', kit: 'driftK', brass: { 0.6: 'driftH' }, choir: { 0.5: '~*4 wide*2' }, desk: 'clock' }, vol: { hands: 3, east: 1 } },
      itch: { bars: 8, key: 'F minor', chords: 'itch', auto: { all: { vol: [3, 3] } }, play: { nose: 'tickle', ah: 'ah', tuba: 'drone', desk: 'clock*7 clock1', floor: 'itchD', hands: 'scratch' }, vol: { desk: 2 } },
      A3: { bars: 8, chords: 'A', play: { horn: 'tune', air: 'crownO', tpt: 'tune', brass: ['chooB ~*7', 'tuneL'], tuba: 'plod', growl: 'grind', gtr: 'burnG', wood: 'wheel2', east: 'left2', west: 'right', hands: 'hands2', floor: 'floor8', desk: 'desk', kit: { 0: 'slow2&crash', 0.7: 'slow3&crash' }, crew: 'hey', choir: 'broad', timp: 'timpA' }, vol: { air: -4, tpt: 1 } },
      /* ---- round two */
      drop: { bars: 2, key: 'Bb minor', chords: 'drop', play: { whee: 'whee', floor: 'dropD', horn: 'dropH', brass: 'dropH', growl: 'dropB', gtr: 'dropB', kit: '~ one', timp: 'timpD', crew: '. | x! - - - . . x\'! x\'!', west: '~ boomR', east: '~ boomL' } },
      lava: { bars: 8, key: 'Bb minor', chords: 'lava', play: { sing: 'lava', tpt: 'lava', brass: { 0: 'lavaL' }, horn: 'lavaL', growl: { 0: 'burn' }, gtr: 'burnG', east: 'left2', west: 'right', hands: 'hands2', floor: 'floor8', kit: { 0: 'run&crash', 0.8: 'run2&crash' }, crew: 'hup', timp: 'timpA' } },
      eons: { bars: 8, key: 'Bb minor', chords: 'eons', play: { sing: 'eons', crew: 'shout', tpt: 'eons', horn: 'eonsL', brass: 'eonsL', growl: 'burn', gtr: 'burnG', wood: 'reply', east: 'left2', west: 'right', hands: 'hands2', floor: 'floor', kit: { 0: 'run&crash', 0.75: 'run2&crash' }, timp: 'timpA' }, vol: { wood: 5, crew: -1 } },
      far: { bars: 8, key: 'Bb minor', chords: 'far', auto: { all: { vol: [3, 3] } }, play: { moon: ['far', 'stars'], horn: 'farH', east: 'heart', floor: 'gong ~*4 up ~', ah: '. | . | . | . | F4+Ab4+Db5:3@8 | F4+Bb4+Db5:4@8 | F4+Bb4+Db5:4@8 | F4+A4+C5:5@8', desk: 'clock' }, vol: { ah: -4, floor: -3 } },
      rise: { bars: 8, key: 'Bb minor', chords: 'rise', auto: { all: { vol: [-3, 0.5] } }, play: { horn: 'riseL', brass: 'riseL', tpt: 'rise', sing: '~*2 riseS', growl: 'up8', gtr: 'up8', east: 'buildD', west: 'riseR', hands: 'hands2*3 ~*2', kit: 'build', crew: 'four', timp: 'R! . . . . . R R', wood: 'turn*3 ~*2' } },
      crown: { bars: 8, key: 'F major', chords: 'crown', play: { horn: 'crown', tpt: 'crown', sing: 'crown', air: 'crownO', brass: 'tuneL', growl: 'burn', gtr: 'burnG', wood: 'wheel2', east: 'left2', west: 'right', hands: 'hands2', floor: 'floor8', kit: { 0: 'run&crash', 0.75: 'run2&crash' }, crew: 'hup', timp: 'timpA' }, vol: { air: -4 } },
    },
    theme: { inst: 'horn', vol: 1, tune: 'F4@3 C5@5 | B4 C5 B4 A4 F4@2 . . | F4@3 C5@5 | D5 C5 B4 A4 C5@2 . .' },
    form: 'lift A A2 globe drift itch A3 drop lava eons far rise crown', loop: 'A', rounds: 'lift:A drop:lava', count: 'marimba', voice: 'horn air tpt sing moon nose',
    sting: {
      score: { q: 2, len: 1, play: [['marimba', 'x3:7 x5:9', 0, { reg: ['C4', 'F5'], voices: 4 }], ['orch', 'D! D!', -5]] },
      combo: { q: 2, len: 2, play: [['horn', '5:9 b5:8 4:8 3:8', 0, { reg: 'F4', mono: 1 }], ['brass', 'x:7 . . x:9', -6, { reg: ['A3', 'F5'], voices: 4 }], ['orch', 'D!+c . D! D!', -3]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
