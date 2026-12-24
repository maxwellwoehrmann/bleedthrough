/* PRINCIPAL PAYNE — "Permanent Record". C sharp minor, 120 exactly, so that his clock ticks once a second.
 *
 * It is the tune of the whole game, "Three in a Row", sent to his office. Everything that made it fun has been confiscated: no swing, no gap, nobody holds his
 * breath, the strike comes on the beat, on every fourth, and it is stamped:   E C# E C# E . G#!  | G F# E C# | E C# E C# E . A! | G# F# D# B# |
 *   E C# G#! E C# A! | E C# C#! B A | G F# E B# | C#!
 * "file": he reads it out on one note, with disappointment at the end of every line. "office": the clock, and somebody in the corridor plays the tune the way
 * it goes, gap and all. Two strikes. He stamps the third.
 * Round two, the drawers: Exhibit A is Zeus, B is Dr. Meltdown, C the coach, D the Lunch Lady, two bars each, stamped. Then an organ, a third higher, and
 * everything in triplicate: white copy, yellow copy, pink copy, one bar apart.
 * Round three, the clock is his face, and it is three. So it is in three-four, 180, one bar a second, and in three the tune falls into place: a strike in every
 * other bar, three in a row. The class can be heard through the door (nyah nyah). In "fish" he looks at the fish. In "last" it all goes up a half step.
 *   0.0  clock, typewriter, low strings, brass     0.25 trumpets     0.32 kit, growl     0.5 choir     0.55 guitars     0.72 organ     0.9 double time
 * Loud is not thick: one part at a time may run in sixteenths, and in every second bar the guitars and the growl stop for two beats: that is where a blow has room.
 * Form: enter 2 | A 8 | A2 8 | file 8 | office 8, back to A (32) || drawers 2 | record 8 | B 8 | copies 8 | climb 8, back to record (32)
 *       || strikes 4 | T1 16 | class 16 | fish 16 | T2 16 | last 16, back to T1 (80 short bars)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_principal = {
    name: 'Permanent Record', bpm: 120, beats: 4, key: 'C# minor', space: 'hall', gain: 0.6,
    delay: { time: 0.75, fb: 0.28, lp: 2600, hp: 450 }, tone: [6800, 19800], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.24, rel: 0.12 },
    chords: {
      enter: 'C#m', A: 'C#m | Em/B . C#m/B . | A6 | G#7b9 | C#m . A . | A . F#m . | A7@3 G#7@1 | C#m',
      A2: 'C#m | Em/B . C#m/B . | A6 | G#7b9 | C#m . A . | A . F#m . | A7@3 G#7@1 | C#m . G#7 .',
      file: 'C#m . F#m/C# C#m | B | A | G#7 | F#m . D . | C#m/E . A/E C#m/E | D | G#7',
      office: 'C#m | C#m/B | A6 | G#7b9 | C#m | F#m7 | A7 | G#7',
      drawers: 'C#m . D . | Ebdim7 . G#7 .', record: 'C#m | A | C#m . A/C# . | C#m | C#m | E | C#7 | C#7',
      B: 'Em | Gm/D . Em/D . | C6 | B7b9 | Em . C . | C . Am . | C7@3 B7@1 | Em . B7 .',
      copies: 'C#m | Em . C#m . | C#m/B | Em/B . C#m/B . | A7 | Em/G . A7 . | D9 | G#7b9',
      climb: 'C#m | D | E | F | F#m | G | G#7 | %',
      strikes: 'A7', T: 'Dm | F/C | Bb | Gm7 | Dm/A | Bb | Bb7 | A7sus4@1 A7@2 | Dm | F/C | Bb | Gm7 | Dm/A | Bb | Bb7@2 A7@1 | Dm',
      class_: 'F | % | Dm | % | Bb | % | C7 | % | F | % | F7/Eb | % | Bb | Bdim7 | A7 | %',
      fish: 'D | D/C# | Bm7 | G6 | D/A | Gm6 | Em7 | A7 | D | F#7/C# | Bm7 | G6 | D/A | Gm6 | A7sus4 | A7',
      last: 'Ebm | Gb/Db | B | Abm7 | Ebm/Bb | B | B7 | Bb7sus4@1 Bb7@2 | Ebm | Gb/Db | B | Abm7 | Ebm/Bb | B | B7@2 Bb7@1 | A7',
    },
    pat: {
      /* ---- the tune of the game, in triplicate */
      payne: 'E4 C#4 E4 C#4 E4 . G#4! - | G4 - F#4 - E4 - C#4 - | E4 C#4 E4 C#4 E4 . A4! - | G#4 - F#4 - D#4 - C4 - | E4 C#4 G#4! - E4 C#4 A4! - | E4 C#4 C#5! - B4 - A4 - | G4 - F#4 - E4 - C4 - | C#4! - - - - - . .',
      payne2: 'E4 C#4 E4 C#4 E4 . G#4! - | G4 - F#4 - E4 - C#4 - | E4 C#4 E4 C#4 E4 . A4! - | G#4 - F#4 - D#4 - C4 - | E4 C#4 G#4! - E4 C#4 A4! - | E4 C#4 C#5! - B4 - A4 - | G4 - F#4 - E4 - C4 - | C#4! - - - D#4 - C4 -',
      payneE: 'G4 E4 G4 E4 G4 . B4! - | Bb4 - A4 - G4 - E4 - | G4 E4 G4 E4 G4 . C5! - | B4 - A4 - F#4 - D#4 - | G4 E4 B4! - G4 E4 C5! - | G4 E4 E5! - D5 - C5 - | Bb4 - A4 - G4 - D#4 - | E4! - - - F#4 - D#4 -',
      copy1: 'E4 C#4 E4 C#4 E4 . G#4! - | G4 - F#4 - E4 - C#4 - | E4 C#4 E4 C#4 E4 . G#4! - | G4 - F#4 - E4 - C#4 - | E4 C#4 E4 C#4 E4 . A4! - | G4 - F#4 - E4 - C#4 - | E4 D4 E4 D4 E4 . C5! - | C5 - A4 - G#4 - F#4 -', copy2: '. | E4? C#4? E4? C#4? E4? . G#4 - | G4? - F#4? - E4? - C#4? - | E4? C#4? E4? C#4? E4? . G#4 - | G4? - F#4? - E4? - C#4? - | E4? C#4? E4? C#4? E4? . A4 - | A4? - F#4? - E4? - D4? - | D#4? C4? D#4? C4? D#4? . G#4 -',
      copy3: 'E4? C#4? E4? C#4? E4? . G#4? - | G4? - F#4? - E4? - C#4? - | E4 C#4 E4 C#4 E4 . A4! - | G4 - F#4 - E4 - C#4 - | E4 D4 E4 D4 E4 . C5! - | C5 - A4 - G#4 - F#4 -',
      /* the way it goes. This track still swings */
      way: "E5 C#5? E5 C#5? E5' . . G#5/ | - - G5 F#5 E5 C#5' . . | E5 C#5? E5 C#5? E5' . . A5/ | - - G#5 F#5 D#5 C5' . . | E5 C#5? E5' G#5/ - - E5 C#5? | E5' A5/ - - E5 C#5? E5' . | . | .",
      /* ---- in three. One item is an eighth, six in a bar, a bar a second */
      three: 'F4 - D4 - F4 - | A4! - - - - - | F4 - D4 - F4 - | Bb4! - - - - - | F4 - D4 - F4 - | D5! - - - C5 Bb4 | Ab4 - F4 - E4 - | D4 - C#4 - . . | F4 - D4 - F4 - | A4! - - - - - | F4 - D4 - F4 - | Bb4! - - - - - | F4 - D4 - F4 - | D5! - - - C5 Bb4 | Ab4 - F4 - E4 C#4 | D4! - - - - .',
      three2: 'F4 - D4 - F4 - | A4! - - - - - | F4 - D4 - F4 - | Bb4! - - - - - | F4 - D4 - F4 - | D5! - - - C5 Bb4 | Ab4 - F4 - E4 - | D4 - C#4 - E4 - | F4 - D4 - F4 - | A4! - - - G4 F4 | F4 - D4 - F4 - | Bb4! - - - A4 G4 | F4 - D4 - F4 - | D5! - - - C5 Bb4 | Ab4 - F4 - E4 C#4 | D4! - - - - .',
      threeE: 'Gb4 - Eb4 - Gb4 - | Bb4! - - - - - | Gb4 - Eb4 - Gb4 - | B4! - - - - - | Gb4 - Eb4 - Gb4 - | Eb5! - - - Db5 B4 | A4 - Gb4 - F4 - | Eb4 - D4 - F4 - | Gb4 - Eb4 - Gb4 - | Bb4! - - - Ab4 Gb4 | Gb4 - Eb4 - Gb4 - | B4! - - - Bb4 Ab4 | Gb4 - Eb4 - Gb4 - | Eb5! - - - Db5 B4 | A4 - Gb4 - F4 D4 | E4 - C#4 - A4! -',
      nyah: "C5 - A4' - D5 - | C5 - A4' - . . | C5 - A4' - D5 - | C5 - A4' - . . | F5 - D5' - G5 - | F5 - D5' - . . | E5 - C5' - G5 - | E5 - C5' - . . | C5 - A4' - D5 - | C5 - A4' - . . | Eb5 - C5' - F5 - | Eb5 - C5' - . . | F5 - D5' - Bb5 - | Ab5 - - - F5 - | A5 - G5' - E5 - | C#5 - E5 - A5 -",
      fish: 'F#5 - D5 - F#5 - | A5 - - - - - | F#5 - D5 - F#5 - | B5 - - - - - | F#5 - D5 - F#5 - | D6 - - - Bb5 - | G5 - - - E5 - | C#5 - - - . . | F#5 - D5 - F#5 - | A#5 - - - - - | F#5 - D5 - F#5 - | B5 - - - A5 G5 | F#5 - D5 - F#5 - | D6 - - - Bb5 G5 | E5 - D5 - E5 - | C#5 - - - - .',
      /* ---- reading from the file: one note, and disappointment at the end of each line */
      drone: "G#4' G#4' G#4' G#4' A4 - G#4 - | F#4' F#4' F#4' F#4' G#4 - F#4 - | E4' E4' E4' E4' F#4 - E4 - | D#4 - - - C4 - - . | A4' A4' A4' A4' B4 - A4 - | G#4' G#4' G#4' G#4' A4 - G#4 - | F#4' F#4' F#4' F#4' A4 - F#4 - | G#4 - - - C5 - D#5 -",
      sighs: '. . . . E5/ - C#5/ - | . . . . D#5/ - B4/ - | . . . . C#5/ - A4/ - | . . F#5 - D#5 - C5/ - | . . . . F#5/ - D5/ - | . . . . E5/ - C#5/ - | . . . . D5/ - A4/ - | C5@4 F#5@4',
      /* ---- exhibits: thunder, a bottle, a lap, seconds */
      exA: 'C#4 - - G#4 - - E4 F#4 | A4! - - G#4 - F#4 . . | . | . | . | . | . | .', exB: '. | . | C#5 . C#5 . A5~ - - - | G#5/ - - . . . . . | . | . | . | .', exC: ". | . | . | . | C#5 - - C#5 E5 - C#5 - | G#5 - - - . . . . | . | .", exAc: '. | . | . | . | C#4 - - C#4 E4 - C#4 - | G#4 - - - . . . . | . | .', exHey: ". | . | . | . | . | . . . . x'! . . . | . | .", exD: '. | . | . | . | . | . | C#5! - B4 G#4 B4! - F#4 G#4 | B4! - G#4 F#4 C#4! - . .', exLow: '. | . | . | . | . | . | C#3! - B2 G#2 B2! - F#2 G#2 | B2! - G#2 F#2 C#2! - . .',
      /* ---- machinery */
      walk: "R' . R' . R' . R' .", walkb: "R' R'^ R' R' R' R'^ R' nb'", grind: "R . R' R' . R' R' . R . R' R' . R' nb' .", grindb: "R . R' R' . R' R' . R . 5' R' . 5' nb' nb'", grindr: "R . R' R' . R' R' . R' . . . . . . .", ride16: "R R' R' R' R R' R' R' R R' R' R' R R' R' nb'", feet: 'R! - . . R - . .', feetb: 'R! - . R R - nb nb', rec: "R! . . R' . . R' . | R! . . R' . . R! .", pedal: "R' R' R' R' R' R' R' R'",
      chug: 'R . R R . R R . R . R R . R . .', chugb: 'R . R R . R R . R . R R R R nb nb', chugr: "R . R R . R R . R' . . . . . . .", chugd: 'R R R R R R R R R R R R R R R R', ring: 'R! . . . R! . . .', stampR: '. | . . . R! | . | . . . R! | . | . . . R! | . | . . . R!',
      hold: 'x', swellin: 'x:3@8', half: 'x@2 x@2', slams: 'x! . . . x! . . . | x! . . . x! . . .', rise: 'x:3 | x:4 | x:5 | x:5 | x:6 | x:7 | x:8 | x:9', dn: 'x! . . . . . . .', yes: '. . . . . . x! - | . | . . . . . . x! - | . | . . x! - . . x! - | . . x! - . . . . | . | x! - - - - - . .',
      arp: "x1' x2' x3' x2' x4' x3' x2' x3'", web: "x1' x3' x2' x3' x1' x3' x2' x3' x1' x4' x3' x4' x2' x4' x3' x4'", shiver: "x' x'? x'? x'? x' x'? x'? x'? x' x'? x'? x'? x' x'? x'? x'?", toc: 'x1 x2 x3 x4 x5 x4 x3 x2 x1 x2 x3 x4 x5 x4 x3 x2', toc2: 'x5 x4 x5 x3 x5 x2 x5 x3 x6 x5 x6 x4 x6 x3 x6 x5',
      stairs: 'C#4@8 | D4@8 | E4@8 | F4@8 | F#4@8 | G4@8 | G#4@4 C5@4 | D#5@4 F#5@4', stairshi: '. | . | . | . | C#5@8 | D5@8 | D#5@4 F#5@4 | G#5@4 C6@4', stairs4: 'F#4@8 | G4@8 | G#4@4 C5@4 | D#5@4 F#5@4',
      /* in three */
      oom: "R . 5v", oomb: 'R - - R - 5v | R - - 5v - nb', gall: "R' R' R' R' R' R'", gallop: "R . R' R . R' R . R' R . nb'", pah: ". x' x'?", pah6: ". . x' . x' .", one: 'x', web3: "x1' x2' x3' x4' x3' x2'", web6: "x1' x3' x2' x4' x3' x5'", chug3: 'R . R R . R', chug3b: 'R . R R . R | R . . . . .', ring3: 'R! - - - - - | .', yes3: '. | x! - - | . | x! - - | . | x! - - | x - - | . . .', lull: 'x1 x3 x2', toc3: 'x1 x2 x3 x4 x5 x4 x3 x4 x5 x6 x5 x4', hey3: ". . x'! . x'! .", fishy: 'F#4@6 | E4@6 | D4@6 | E4@6 | F#4@6 | G4@6 | E4@6 | C#5@6', drops: '. . . | . . x6=5 | . . . | . x7=5 .',
      /* ---- the office. One tick is one second */
      clock: { t: 'x.......x.......', q: 'o...............' }, clock2: { t: 'x...x...x...x...', q: 'o.......o.......' }, clock4: { t: 'x.x.x.x.x.x.x.x.' }, clock8: { t: 'xxxxxxxxxxxxxxxx' }, enterC: { t: 'x...x...x...x...', s: '............X...', L: '............X...' }, clock3: { t: 'x.....', q: 'o.....' }, clock3b: { t: 'x.o.o.', q: 'o.....' },
      stampP: { s: '............X...|................|............X...|................|....X.......X...|....X...........|................|X...............', L: '............o...|................|............o...|................|....o.......o...|....o...........|................|X...............' },
      type0: { y: '....oooo.ooo....|oo.ooo.oooo.....', z: '................|..........x.....' }, type1: { y: '..oooo.ooo.oo...' }, typing: { y: 'oo.ooo.ooo.oo.oo|ooo.oo.oooo.ooo.|oo.ooo.ooo.oo.oo|oooooo.ooo.oo...', z: '................|................|................|..............o.' }, typeR: { y: 'xoooxoooxoooxooo' }, type3: { y: 'xo.oxo|xooo..|xo.oxo|xoooo.', z: '......|....o.|......|......' },
      exstamp: { s: '................|............X...|................|........X.......|................|............X...|................|............X...', L: '................|............X...|................|........X.......|................|............X...|................|............X...' }, extype: { y: '................|........oo.o....|................|............oo.o|................|................|................|................' }, slam: { L: 'X...............', s: 'X...............' }, slams4: { L: 'X.......X.......|X.......X.......', c: '......o.......o.|......o.........' }, stamp3: { s: '......|X.....', L: '......|o.....' }, bell3: { B: 'X.....|......|......|......' },
      one_: 'R! . . . | .', one1: 'R! . . .', bong: 'R! . . . | . | . | . | R! . . . | . | . | .', toll3: 'R! . . | R! . . | R! . . | .', toll8: 'R! . . | . | . | . | . | . | . | .',
      foot: { D: 'X.......X.......', d: '....o.......o...' }, footb: { D: 'X.......X.......|X.......X.....x.', d: '....x..o....x.oo', b: 'x...............|................' }, stampO: { a: '................|............X...|................|........X.......|................|............X...|................|............X...', D: '................|............X...|................|........X.......|................|............X...|................|............X...' }, march: { D: 'X...x...X...x...', d: '..xo..xo..xo.xoo', i: 'oooooooooooooooo' }, boom: { B: 'X...............|................|................|................' }, boom1: { B: '............X...|X...............' }, gong1: { G: 'X...............' }, gong: { G: 'X...............|................|................|................|................|................|................|................' },
      foot3: { D: 'X.....|....x.|X...x.|x...xx', d: '..x.x.|x.x...|..x.x.|xox.xo' }, foot3b: { D: 'X.....|X.....' }, boom3: { B: 'X.....|......|......|......|......|......|......|......' }, boom8: { B: 'X.....|......|......|......', G: 'X.....|......|......|......' }, rev: 'y', riser3: 'v | - | - | -', slamO: { B: 'X...............', G: 'X...............', D: 'X...............', a: 'X...............' },
      stomp: { k: 'x.......x.x.....|x.......x.x...x.', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' }, stompB: { k: 'x..x..x.x.x..x..|x..x..x.x.x..xx.', s: '....X.......X...|....X.......X..o', h: 'xoxoxoxoxoxoxoxo', z: '....o.......o...' }, stompC: { k: 'x.xxx.xxx.xxx.xx', s: '....X.......X...|....X.......X.xx', r: 'x...x...x...x...' }, bang: { c: 'X...............|................|................|................' }, exk: { k: 'X..x..x.x..x....|X..x..x.....X...', s: '....X.......X...|....X.......X...', h: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.......' },
      build: { k: 'x.......x.......|x.......x.......|x...x...x...x...|x...x...x...x...|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|xxxxxxxxxxxxxxxx|X.......X...X...', s: '................|................|............x...|............x.xx|....x.......x...|....x...x...x.xx|xxxxxxxxxxxxxxxx|X.....xxX.xxXXXX' },
      big3: { k: 'X..x.x|...x..|X..x.x|...x.x', s: '......|X.....|......|X...xo', h: 'x.x.x.' }, big3b: { k: 'X.xx.x|..xx.x|X.xx.x|..xx.x', s: '......|X.....|......|X..xxx', r: 'xxxxxx' }, bang3: { c: 'X.....|......|......|......|......|......|......|......' }, soft3: { x: '..o.o.|..o.o.' }, fill3: { s: 'x.xxxx', t1: '..x...', t3: '....x.' }, roll3: { s: 'oooooo|oxoxox|xxxxxx|XXXXXX' },
    },
    tracks: {
      office: { inst: 'school', vol: -2, pan: 0.2, rev: 0.2, vel: 0.78, hum: { t: 0 } },
      paper: { inst: 'school', vol: -6, pan: -0.36, rev: 0.1, vel: 0.7 },
      feet: { inst: 'orch', vol: -2, rev: 0.16, vel: 0.84, mix: { B: -3, G: -3 } },
      low: { inst: 'spicc', vol: -3, pan: -0.12, rev: 0.1, reg: 'C2', vel: 0.8, pump: true, eq: [['pk', 300, 0.9, -3]] },
      brass: { inst: 'brass', vol: 0, pan: -0.1, rev: 0.22, vel: 0.86, legato: true, eq: [['pk', 330, 0.9, -3]] },
      tpt: { inst: 'trumpet', vol: 1, pan: 0.12, rev: 0.22, oct: 1, mono: true, legato: true, vel: 0.82, in: 0.2, eq: [['pk', 2900, 1, -3]] },
      bells: { inst: 'tubular', vol: -5, pan: 0.24, rev: 0.45, reg: 'C4', vel: 0.85 },
      kid: { inst: 'mute', vol: 0, pan: 0.4, rev: 0.5, dly: 0.2, mono: true, legato: true, swing: 0.62, vel: 0.66, glide: 70 },
      hush: { inst: 'strings', vol: -8, rev: 0.36, reg: ['C#4', 'E5'], voices: 3, vel: 0.5, att: 0.5, rel: 0.7 },
      light: { inst: 'organ', vol: -10, pan: -0.1, rev: 0.3, reg: ['C3', 'G#4'], voices: 3, vel: 0.4 },
      kit: { inst: 'rock', vol: 0, rev: 0.06, vel: 0.86, in: 0.28 },
      growl: { inst: 'growl', vol: -4.5, reg: 'C2', mono: true, vel: 0.85, in: 0.3, pump: true, eq: [['pk', 280, 0.9, -3], ['pk', 2700, 1, -3]] },
      pipe: { inst: 'organ', vol: -2, pan: 0.08, rev: 0.26, vel: 0.9, oct: 1, eq: [['pk', 330, 0.8, -3]] },
      choir: { inst: 'choir', vol: -4, rev: 0.32, reg: ['G#3', 'E5'], voices: 3, vel: 0.82, in: 0.45, eq: [['pk', 350, 0.9, -3]] },
      say: { inst: 'choir', vol: 0, rev: 0.24, vel: 0.9, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 3]] },
      chug: { inst: 'chug', vol: -3, reg: 'C2', vel: 0.86, rev: 0.02, in: 0.54, pump: true, eq: [['pk', 280, 0.9, -3]] },
      strs: { inst: 'spicc', vol: -9, pan: 0.36, rev: 0.16, reg: ['C#4', 'E5'], voices: 2, vel: 0.7, in: 0.5, out: 0.9, enter: 2, pump: true },
      organ: { inst: 'organ', vol: -8, rev: 0.28, reg: ['C3', 'G#4'], voices: 4, vel: 0.95, in: 0.7, pump: true, eq: [['pk', 330, 0.8, -4]] },
      high: { inst: 'strings', vol: -5, pan: 0.3, rev: 0.3, legato: true, mono: true, glide: 120, vel: 0.78 },
      toccata: { inst: 'organ', vol: -9.5, pan: -0.34, rev: 0.22, reg: ['G#4', 'C6'], voices: 4, vel: 0.8, in: 0.86 },
      flask: { inst: 'theremin', vol: 1, pan: 0.2, rev: 0.26, mono: true, legato: true, glide: 95, vel: 0.85 },
      twang: { inst: 'surf', vol: 1, pan: 0.3, rev: 0.24, mono: true, glide: 120, vel: 0.8 },
      crowd: { inst: 'chant', vol: -2, rev: 0.26, reg: ['A3', 'A4'], voices: 3, vel: 0.85 },
      kids: { inst: 'kazoo', vol: -4, pan: -0.2, rev: 0.3, mono: true, vel: 0.75 },
      fish: { inst: 'celesta', vol: 1, pan: 0.1, rev: 0.34, dly: 0.16, vel: 0.72 },
    },
    sections: {
      enter: { bars: 2, chords: 'enter', play: { office: 'enterC*2', paper: 'type0', feet: ['boom1', '~ gong1'], bells: '~ one1', light: '~ hold', low: '~ walk', choir: '~ swellin', organ: '~ dn', growl: '~ feet' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.5, -1] } }, play: { office: 'clock2&stampP', paper: 'typing', feet: ['foot', 'boom'], low: 'walk*7 walkb', brass: 'payne', tpt: 'payne', kit: { 0: 'stomp&bang', 0.72: 'stompB&bang', 0.92: 'stompC&bang' }, growl: 'feet*7 feetb', chug: 'chug chugr chug chugr chug*3 chugb', strs: 'arp', choir: 'yes', bells: 'bong', organ: 'dn', toccata: 'toc' } },
      A2: { bars: 8, chords: 'A2', auto: { all: { vol: [-1, -0.6] } }, play: { office: 'clock2&stampP', paper: 'typeR', feet: 'footb', low: 'walkb', brass: 'payne2', tpt: 'payne2', pipe: { 0.6: 'payne2' }, kit: { 0: 'stomp&bang', 0.68: 'stompB&bang', 0.92: 'stompC&bang' }, growl: 'grind grindr grind grindr grind*3 grindb', chug: 'chug chugr chug chugr chug*3 chugb', strs: 'web', choir: 'yes', bells: 'bong', organ: 'dn', toccata: 'toc toc2' }, vol: { pipe: -5 } },
      file: { bars: 8, chords: 'file', play: { office: 'clock2', paper: 'typeR', feet: 'footb', low: { 0: 'pedal', 0.6: 'ride16' }, say: 'drone', brass: { 0.62: 'drone' }, high: 'sighs', kit: { 0: 'stomp&bang', 0.7: 'stompB&bang' }, growl: 'feet*7 feetb', chug: 'chugr', organ: 'dn', toccata: 'toc2' } },
      office: { bars: 8, chords: 'office', play: { office: 'clock*6 slam clock', kid: 'way', hush: 'hold*6 ~*2', light: 'hold*6 ~*2', feet: '~*6 slamO rev', bells: '~*6 one1 ~', paper: '~*3 type1 ~*4' } },
      /* ---- round two */
      drawers: { bars: 2, chords: 'drawers', play: { office: 'slams4', pipe: 'slams', brass: 'slams', feet: 'slamO ~', kit: 'exk', growl: 'feet', choir: 'half', paper: 'typeR' }, vol: { pipe: -6 } },
      record: { bars: 8, chords: 'record', play: { office: 'clock2&exstamp', paper: 'extype', feet: 'foot&stampO', low: 'rec', brass: 'exA', tpt: 'exAc', flask: 'exB', crowd: 'exHey', twang: 'exD', growl: 'rec', kit: 'exk', chug: 'stampR', strs: { 0.6: 'arp' }, choir: { 0.7: 'half' }, bells: 'one_' } },
      B: { bars: 8, key: 'E minor', chords: 'B', play: { office: 'clock2&stampP', paper: 'typeR', feet: ['footb', 'gong'], low: 'walkb', pipe: 'payneE', brass: 'payneE', tpt: { 0.55: 'payneE' }, kit: { 0: 'stompB&bang', 0.78: 'stompC&bang' }, growl: 'grind grindr grind grindr grind*3 grindb', chug: 'chug chugr chug chugr chug*3 chugb', choir: { 0: 'yes', 0.6: 'half' }, strs: 'web', bells: 'bong', organ: 'dn', toccata: 'toc toc2' }, vol: { choir: 1 } },
      copies: { bars: 8, chords: 'copies', auto: { all: { vol: [-3, -0.5] } }, play: { office: 'clock*4 clock2*4', paper: 'type1*4 typeR*4', pipe: 'copy1', tpt: 'copy2', brass: '~*2 copy3', low: '~*2 walk*4 pedal*2', feet: '~*4 foot*4', growl: '~*4 feet*4', kit: '~*6 stomp', hush: 'hold', choir: '~*6 half*2', bells: 'bong' }, vol: { pipe: -3, tpt: -3 } },
      climb: { bars: 8, chords: 'climb', auto: { all: { vol: [-2.5, 0.5] }, strs: { lp: [900, 14000] } }, play: { office: 'clock2*4 clock4*2 clock8 ~', feet: 'foot*4 march*3 rev', low: 'pedal*4 ride16*4', brass: 'stairs', pipe: 'stairs', tpt: '~*4 stairs4', kit: 'build', growl: 'feet*4 grind*4', chug: '~*4 chug*2 chugd*2', strs: 'shiver', choir: 'rise', organ: 'rise', high: 'stairshi', toccata: 'toc' }, vol: { pipe: -5 } },
      /* ---- round three. Three beats, a hundred and eighty of them a minute */
      strikes: { bars: 4, beats: 3, bpm: 180, key: 'D minor', chords: 'strikes', play: { office: 'clock3*3 ~', bells: 'toll3', feet: ['boom8', 'riser3'], light: 'one', kit: 'roll3', choir: '~*2 one*2', low: '~*2 gall*2' }, vol: { bells: 4 } },
      T1: { bars: 16, beats: 3, bpm: 180, key: 'D minor', chords: 'T', auto: { all: { vol: [-1.4, -1] } }, play: { office: 'clock3&stamp3', paper: 'type3', bells: 'toll8', brass: 'three', tpt: 'three', pipe: { 0.7: 'three' }, low: 'oom', strs: 'web3', kit: { 0: 'big3*3 big3', 0.75: 'big3b' }, growl: 'oomb', chug: 'chug3', choir: 'yes3', feet: ['foot3', 'boom3'], organ: { 0.7: 'yes3' } }, vol: { pipe: -5 } },
      class_: { bars: 16, beats: 3, bpm: 180, key: 'F major', chords: 'class_', play: { office: 'clock3', kids: 'nyah', say: 'nyah', kid: { 0.62: 'nyah' }, low: 'oom', hush: 'one', strs: 'web6', kit: { 0: 'big3*4', 0.75: 'big3b' }, growl: 'oomb', feet: 'foot3b', crowd: "~ hey3 ~ hey3 ~ hey3 ~ hey3 ~ hey3 ~ hey3 ~*4", chug: { 0.7: 'chug3b' } }, vol: { say: 1, kid: -4 } },
      fish: { bars: 16, beats: 3, bpm: 180, key: 'D major', chords: 'fish', auto: { all: { vol: [3, 2] } }, play: { fish: 'fish', office: 'clock3', hush: 'one', light: 'lull', bells: 'toll8', low: '~*8 oom*8', high: '~*8 fishy', kit: '~*8 soft3*3 ~*2', feet: '~*12 riser3' }, vol: { low: -5, high: -5, bells: -4 } },
      T2: { bars: 16, beats: 3, bpm: 180, key: 'D minor', chords: 'T', auto: { all: { vol: [-1.2, -0.8] } }, play: { office: 'clock3&stamp3', paper: { 0: 'type3', 0.85: '~' }, bells: 'toll8', brass: 'three2', tpt: 'three2', pipe: 'three2', say: { 0.55: 'three2' }, low: 'gallop', strs: 'web6', kit: { 0: 'big3', 0.6: 'big3b' }, growl: 'oomb', chug: 'chug3', choir: 'yes3', feet: ['foot3', 'boom8'], organ: 'yes3', toccata: 'toc3' }, vol: { pipe: -5, say: -3 } },
      last: { bars: 16, beats: 3, bpm: 180, key: 'Eb minor', chords: 'last', auto: { all: { vol: [-0.8, -0.4] } }, play: { office: ['clock3b&stamp3', 'bell3 ~*12'], paper: { 0: 'type3', 0.85: '~' }, bells: 'toll8', brass: 'threeE', tpt: 'threeE', pipe: 'threeE', say: 'threeE', low: 'gallop', strs: 'web6', kit: { 0: 'big3*3 big3', 0.5: 'big3b' }, growl: 'oomb', chug: 'chug3', choir: { 0.7: 'yes3' }, feet: ['foot3', 'boom8'], organ: 'yes3', toccata: 'toc3' }, vol: { pipe: -5, say: -2 } },
    },
    theme: { inst: 'brass', tune: "E4 C#4 E4 C#4 E4 . G#4@2 | G4@2 F#4@2 E4@2 C#4@2 | E4 C#4 E4 C#4 E4 . A4@2 | G#4@2 F#4@2 D#4@2 C4@2" },
    form: 'enter A A2 file office drawers record B copies climb strikes T1 class_ fish T2 last', loop: 'A', rounds: 'enter:A drawers:record strikes:T1', count: 'tubular', voice: 'brass tpt pipe say kid flask twang kids fish',
    sting: {
      score: { q: 4, len: 1, play: [['tubular', 'x3:5 . x5:7 .', -9, { reg: ['C5', 'C6'] }], ['mute', "x3:7 x4:7 x5:9 .", -4, { reg: ['G#4', 'A5'], mono: 1 }]] },
      combo: { q: 2, len: 2, play: [['brass', '5:8 b5:7 4:7 3:7 R:9 - - .', -3, { reg: 'C#4', mono: 1 }], ['stab', 'x:7 . . . x:9 - - .', -7, { reg: ['C#3', 'G#4'], voices: 4 }], ['tubular', '. . . . x5:7 . . .', -8, { reg: ['C5', 'C6'] }], ['school', 's . . . s!+L! . . .', -4]] },
      loss: { q: 1, len: 4, roman: 'I . V7 .', play: [['school', 's!+L! . . .', -1], ['brass', '[. 5] b5 4 b3', -4, { reg: 'C#3', mono: 1 }], ['tubular', 'R:7 . . .', -6, { reg: 'C4' }]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
