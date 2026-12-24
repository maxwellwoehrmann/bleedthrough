/* ZEUS — "Thunderhead". D minor, 150. A thunderstorm with a job title and a mug.
 *
 * Lightning is a line that falls in fourths and changes its mind every time: D A, Bb F, G D, E Bb, C G, A E, F C# and then D, on the floor, with a bang.
 * That is the first bar, and it comes back whenever he throws something.
 * The theme (horns, brass, trumpets) says what he says: KNEEL - - OR - - bring me COF - - fee - in the MUG.   D A F G | Bb A G F
 *   and every line starts on a higher stair until it reaches the leading tone:   C A F G | G E C D E | D Bb G A | A F D | G Bb Eb D | C# E
 * The guitar has its own tune in B. The bridge is the coffee: the storm is on hold, and somebody whistles the theme in F major over a small bossa nova.
 * Round two, his eyes go white: E minor, twice as fast, two bolts, one from each side. The choir has the theme now, and it no longer climbs, it comes down
 * on you, B G E F# | G E D C. In "eye" the wind drops, one horn is still standing. Then the whole mountain plays the theme.
 *   0.0  drums, low strings, horns     0.18 guitars, kit, bass     0.32 brass     0.36 trumpets an octave up     0.5 choir     0.6 strings     0.85 double kick
 * The highest voice is the tune, always: the choir answers in bars 4, 7 and 8 and is silent while the theme is being said.
 * Form: bolt 2 | A 8 | A2 8 | B 8 | coffee 8 | climb 8, back to A (40) || bolts 2 | storm 8 | storm2 8 | eye 8 | F1 8 | F2 8, back to storm (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_myth = {
    name: 'Thunderhead', bpm: 150, beats: 4, key: 'D minor', space: 'hall', gain: -1.6,
    delay: { time: 0.75, fb: 0.3, lp: 3000, hp: 500 }, tone: [5600, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.28, rel: 0.11 },
    chords: {
      bolt: 'Dm | %',
      A: 'Dm | Bb | F | C | Gm | Dm | Eb | A',
      A2: 'Dm | Bb | F | C | Gm | Dm/F | Eb . A . | Dm . C .',
      B: 'Bb | C | Dm | F | Gm | A | Bb . C . | Dm . C .',
      coffee: 'Fmaj9 | Dm9 | Am7 | Gm9 . C13 . | Bbmaj9 | Dm7 | Gm9 | A7b9',
      climb: 'Dm | Eb | F | Eb | F | Gm | Bb | A',
      bolts: 'B7 | %', storm: 'Em | C | Am | B7 | Em | C | D | B7', storm2: 'Em | C | Am | B7 | Em/G | Am | F#m7b5 . B7 . | Em . B7 .',
      eye: 'Em | G/D | C | D | Em | C | F | B7sus4 . B7 .',
      F1: 'Em | C | G | D | Am | Em | F | B7',
      F2: 'Em | C | G | D | Am | Em/G | F . B7 . | Em . B7 .',
    },
    pat: {
      /* ---- lightning. It never strikes the same place on the way down */
      bolt: 'D6! A5 Bb5 F5 G5 D5 E5 Bb4 C5 G4 A4 E4 F4 C#4 D4 . | .',
      boltL: 'B5! F#5 G5 D5 E5 B4 C5 G4 A4 E4 F#4 C#4 D#4 A3 B3 . | .', boltR: '. . . . . . . . . . . . . . . . | F#6! C6 D#6 A5 B5 F#5 G5 D#5 E5 B4 C5 G4 A4 E4 F#4 D#4',
      strike: '. | . | . | . . . . . . . . C5 G4 A4 E4 F4 C4 D4 . | . | . | . | .', strikeF: '. | . | . | F#5 C#5 D5 A4 B4 F#4 G4 D4 . . . . . . . . | . | . | . | B5 F#5 A5 D#5 F#5 C5 D#5 A4 B4 F#4 A4 D#4 . . . .',
      zig: 'E5 B4 C5 G4 E5 B4 D5 B4 E5 B4 C5 G4 B4 G4 A4 F#4 | E5 C5 D5 G4 E5 C5 D5 B4 E5 C5 D5 G4 C5 G4 A4 E4 | E5 A4 C5 A4 E5 A4 D5 A4 E5 A4 C5 A4 D5 A4 B4 G4 | D#5 B4 C5 A4 D#5 B4 F#5 B4 D#5 B4 C5 A4 B4 F#4 A4 D#4',
      /* ---- the theme, and the theme with an ending */
      theme: 'D4 - - A4 - - F4 G4 | Bb4! - - A4 - G4 F4 - | C5! - - A4 - - F4 G4 | G4 - E4 - C4 - D4 E4 | D5! - - Bb4 - - G4 A4 | A4! - - F4 - - D4 - | G4 - Bb4 - Eb5! - D5 - | C#5! - - - E5! - - -',
      theme2: 'D4 - - A4 - - F4 G4 | Bb4! - - A4 - G4 F4 - | C5! - - A4 - - F4 G4 | G4 - E4 - C4 - D4 E4 | D5! - - Bb4 - - G4 A4 | A4! - - F4 - - A4 - | G4 - Bb4 - C#5! - E5 - | D5! - - - - - . .',
      finale: 'E4 - - B4 - - G4 A4 | C5! - - B4 - A4 G4 - | D5! - - B4 - - G4 A4 | A4 - F#4 - D4 - E4 F#4 | E5! - - C5 - - A4 B4 | B4! - - G4 - - E4 - | A4 - C5 - F5! - E5 - | D#5! - - - F#5! - - -',
      finale2: 'E4 - - B4 - - G4 A4 | C5! - - B4 - A4 G4 - | D5! - - B4 - - G4 A4 | A4 - F#4 - D4 - E4 F#4 | E5! - - C5 - - A4 B4 | B4! - - G4 - - B4 - | A4 - C5 - D#5! - F#5 - | E5! - - - - - . .',
      /* ---- and the way he throws it when he is angry: the same words, downhill */
      storm: 'B4! - - G4 - - E4 F#4 | G4! - - E4 - D4 C4 - | A4! - - E4 - - C4 D4 | D#4 - F#4 - B3 - . . | B4! - - G4 - - E4 F#4 | G4! - - A4 - B4 C5 - | B4! - A4 - F#4 - D4 - | D#4! - - - F#4! - - -',
      storm2: 'B4! - - G4 - - E4 F#4 | G4! - - E4 - D4 C4 - | A4! - - E4 - - C4 D4 | D#4 - F#4 - A4 - B4 - | E5! - - B4 - - G4 A4 | C5! - - A4 - - E4 - | A4 - C5 - D#5! - F#5 - | E5! - - - - - . .',
      stormM: 'B4! - - G4 - - E4 F#4 | G4! - - E4 - D4 C4 - | A4! - - E4 - - C4 D4 | D#4 - F#4 - A4 - B4 - | E4! - - B3 - - G3 A3 | C4! - - A3 - - E3 - | A3 - C4 - D#4! - F#4 - | E4! - - - - - . .',
      /* ---- a high line that moves while the theme holds, and holds while it moves */
      over: 'D5@8 | D5@4 F5@4 | F5@8 | E5@4 C5@4 | Bb4@4 D5@4 | F5@8 | G5@4 E5@4 | F5@4 G5@4',
      overF: 'E5@8 | E5@4 G5@4 | G5@8 | F#5@4 D5@4 | C5@4 E5@4 | G5@8 | F5@4 A5@4 | F#5@4 B5@4',
      overF2: 'E5@8 | E5@4 G5@4 | G5@8 | F#5@4 D5@4 | C5@4 E5@4 | G5@8 | A5@4 F#5@4 | G5@6 . .',
      /* ---- the guitar speaks */
      lead: 'F5 - - D5 - - Bb4 C5 | E5 - - C5 - - G4 C5 | F5 - E5/ D5 - A4 D5 F5 | A5~ - - - G5 - F5/ - | Bb5! - - G5 - - D5 F5 | A5 - G5/ - E5 - C#5 - | D5 - F5 - E5 - G5 - | [F5 G5 F5]@2 D5 - C5 - E5 -',
      leadlow: 'F4 - - D4 - - Bb3 C4 | E4 - - C4 - - G3 C4 | F4 - E4 D4 - A3 D4 F4 | A4 - - - G4 - F4 - | Bb4 - - G4 - - D4 F4 | A4 - G4 - E4 - C#4 - | D4 - F4 - E4 - G4 - | F4 - D4 - C4 - E4 -',
      licks: '. | . | . | . . . . . . [E5 F#5] G5 | . | . . . . [G5 F#5] [E5 D5] B4 - | . | B5~ - - - - - - -', licks2: '. | . | . | . . . . . . [G5 A5] B5 | . | . . . . [B5 A5] [G5 E5] D5 - | . | E6~! - - - - - - -',
      push: 'x5v - - x5v - - x5v -',
      /* ---- on hold. He is getting a coffee, please stay in the storm */
      whist: "F5 - - C6 - - A5 Bb5 | D6 - - C6 - Bb5 A5 - | E6 - - C6 - - A5 G5 | Bb5 - G5 - E5 - F5 G5 | F6 - - D6 - - Bb5 C6 | C6 - - A5 - - F5 - | Bb5 - D6 - F6> - . E6 | C#6~ - - - . . . .",
      bossa: ". x' . x' x' . x' . | x' . x' . . x' . .", bossb: 'R - - 5 5 - - R | R - - 5 5 - nb -', clave: { x: 'x..x..x...x..x..|..x..x....x..x..', h: 'o.x.o.x.o.x.o.x.', k: 'o.....o.o.....o.' }, sip: '. | . | . | . | . | . | . . . d:3 d:3 | [d:4 d:4 d:4 d:4] [d:5 d:5 d:5 d:5] [d:6 d:6 d:6 d:6] [D:7 D:7 D:8 D:8]', vibe: '. . . . x4 - - - | . . x5 - - - - .',
      /* ---- engine room */
      eight: 'R R R R R R R R', eightB: 'R R R R R R 5v nb', eightQ: 'R? R? R? R? R R R R', sixt: 'R^ R R^ R 5 R R^ R 5 R R^ R 5 R 3 R', tick: "R'? . . . R'? . . .", tick2: "R'? . R'? . R'? . R'? .", dig: 'R R R R R R R R R R R R R R R R', digUp: 'R R R R R! R! R! R!', bang: 'R!@8 | . . . . . . R R', bangR: 'R!@8 | . . R R R R R R',
      chugs: 'R . R R R . R R R . R R R . R R', chugB: 'R . R R . R R . R . R R R . 5v 7v', chugH: 'R . R R R . R R . . . . R . R R', ring: 'R!@8', powerS: 'R! - - R - - R - | R - - R - - nb -', run: 'x1 x2 x3 x4 x3 x2 x1 x2 x3 x4 x5 x4 x3 x4 x3 x2', runQ: "x1' x3' x2' x4' x3' x2' x3' x5'",
      /* ---- voices */
      longs: 'x', half: 'x@2 x@2', rise: 'x:3 | x:4 | x:5 | x:5 | x:6 | x:7 | x:8 | x:9', hah: "x! . . x' . . x' . | x! . . x' . . . .", hah2: "x! . . x' . . x' . | x! . . x' . . x' x'", hahb: "x! . . . . . . x'!",
      eyeH: 'E3@3 B3@3 G3 A3 | G3@6 . . | . | . . . . . . G3 A3 | E3@3 B3@3 G3 A3 | C4@8 | C4@4 A3@4 | B3@8',
      hymnL: 'B3@6 A3@2 | B3@4 G3@4 | E3@4 G3@4 | F#3@4 A3@4 | B3@6 D4@2 | C4@4 G3@4 | A3@4 C4@4 | E4@4 D#4@4', yesL: '. | . | . | . . . . A3@2 F#3@2 | . | . | C4@4 B3@4 | B3@4 D#4@4',
      finaleM: '. | . . . . . . G3 A3 | B3@4 G3@4 | A3@4 F#3@4 | C4@4 A3@4 | B3@4 G3@4 | A3 - C4 - D#4! - F#4 - | E4! - - - - - . .', boltE: 'B5! F#5 A5 D#5 F#5 C5 D#5 A4 B4 F#4 A4 D#4 F#4 C4 D#4 .',
      stairs: 'D4@8 | Eb4@8 | F4@8 | G4@8 | A4@8 | Bb4@8 | D5@4 F5@4 | C#5@4 E5@4', stairs2: 'F4 - A4 - C5 - A4 - | G4 - Bb4 - D5 - Bb4 - | Bb4 - D5 - F5 - D5 - | C#5! - - - E5! - - -',
      sky: 'C5@8 | D5@8 | F5@8 | E5@4 A5@4', stabs: "x! . . x' . . x' . | . | x! . . x' . . x' . | . . . . . . x' x'", yes: '. | . | . | . . . . x@4 | . | . | x@4 x@4 | x@8', yes2: '. | . | . | . . . . x@4 | . | . | x@4 x@4 | x@6 . .',
      /* ---- thunder, with a chart. orch: D big taiko, d small, i smaller, f sticks */
      war: { D: 'X.....x...x.....', d: '..xo.o..xo..xoxo' }, war2: { D: 'X.....x...x...x.|X.....x...xxx.x.', d: 'x.xo.ox.xo.oxoxo', i: '..o...o...o.o.oo|..o...o...oooooo' }, warL: { D: 'X.....x...x.....', b: 'x...............|................' }, warB: { D: 'X...............|......x.x.x.xxxx', d: '................|............xxxx' },
      warT: { D: 'X...............|........x.......', b: '........o.......|................', f: '............o...|......o.....o.oo' },
      warC: { D: 'X...x...x...x...|X...x...x...x...|X...x...x...x...|X...x...x...x...|X.x.x.x.X.x.x.x.|X.x.x.x.X.x.x.x.|XxxxxxxxXxxxxxxx|X.......X.X.X...', s: '................|............oooo|................|............oooo|o.oo.o.oo.oo.ooo|o.oo.o.oo.oo.ooo|oooooooooooooooo|rrrrrrrr........' },
      rockA: { k: 'x..xx.x...x.x...|x..xx.x...x.x.x.|x..xx.x...x.x...|x.x.x.x.x.......', s: '....X.......X...|....X.......X...|....X.......X...|....X..x....X.xX', h: 'x.o.x.o.x.o.x.o.|x.o.x.o.x.o.x.o.|x.o.x.o.x.o.x.o.|x.o.x.o.........', t2: '................|................|................|........xx......', t3: '................|................|................|..........xx....' },
      rockB: { k: 'x.....x.x.x.....|x.....x.x.x...x.', s: '....X.......X...', e: 'x...x...x...x...', r: '..x...x...x...x.' }, dbl: { k: 'x.xxx.xxx.xxx.xx', s: '....X.......X...', r: 'x...x...x...x...' },
      thrash: { k: 'x...x...x...x...|x...x...x..xx...', s: '..X...X...X...X.', r: 'x.x.x.x.x.x.x.x.' }, thrash2: { k: 'x..xx..xx..xx..x', s: '..X...X...X...X.', r: 'x.x.x.x.x.x.x.x.' }, thrashF: { k: 'x...x...x...x...', s: '..X...X...X...X.|..X...X.X.X.XXXX', r: 'x.x.x.x.x.x.x.x.|................', t1: '................|........xx......', t2: '................|..........xx....' },
      crash: { c: 'X...............|................|................|................' }, crash2: { c: 'X...............|................|........X.......|................' }, crash1: { c: 'X...............', k: 'X...............' },
      halfT: { k: 'x.........x.....|x.........x.....', s: '........X.......', c: 'X...............|................' }, climbK: 'k . . . | k . . . | k . k . | k . k . | k k k k | k k k k | [k s:5] [k s:5] [k s:6] [k s:6] | [k+s s s s] [k+s s s s] [t1! t1 t2! t2] [t3!+k t3!+k c!+k .]',
      boom: 'B! . . .', gong: 'G . . .', rev: 'y', riser: 'v | -', timpA: 'R! . . R . . R . | . . . . R:5 R:5 R:7 R:8', timpT: '. . . . R:4 . R:5 .', roll: '[R:3 R:3 R:3 R:3]*2 [R:4 R:4 R:4 R:4]*2 | [R:5 R:5 R:6 R:6]*2 [R:7 R:7 R:8 R:8]*2', bells: 'R! . . . | .', timpB: 'R! . . . [R:5 R:5] [R:6 R:6] [R:7 R:7] [R:8 R:8]', toll: 'R! . . .',
      timpC: 'R! . . . | . | R! . . . | . | R! . R . | R! . R .', cup: { m: '................|................|................|................|................|................|................|................', z: '................|................|................|............x...|................|................|................|................' },
    },
    tracks: {
      war: { inst: 'orch', vol: -2.5, rev: 0.1, vel: 0.82 },
      low: { inst: 'spicc', vol: -4, pan: -0.12, rev: 0.12, reg: 'D2', vel: 0.8, pump: true, eq: [['pk', 300, 0.9, -3]] },
      horns: { inst: 'horn', vol: -1.5, pan: -0.24, rev: 0.24, vel: 0.85, legato: true, eq: [['pk', 380, 0.9, -2]] },
      hah: { inst: 'chant', vol: -7, rev: 0.28, reg: ['D3', 'D4'], voices: 3, vel: 0.85 },
      timp: { inst: 'timp', vol: -5, pan: -0.06, rev: 0.16, reg: 'D2', vel: 0.8 },
      fx: { inst: 'orch', vol: -5, rev: 0.25, vel: 0.85 },
      kit: { inst: 'rock', vol: 0.5, rev: 0.05, vel: 0.85 },
      bass: { inst: 'synbass', vol: -4.5, reg: 'D2', mono: true, vel: 0.8, lp: 2400, pump: true, eq: [['pk', 250, 0.9, -3]] },
      chug: { inst: 'chug', vol: -4, reg: 'A1', vel: 0.85, rev: 0.02, in: 0.18, pump: true, eq: [['pk', 280, 0.9, -3]] },
      gtr: { inst: 'power', vol: -6.5, reg: 'A1', mono: true, vel: 0.85, rev: 0.05, pump: true, hp: 85, eq: [['pk', 300, 0.9, -3.5]] },
      bells: { inst: 'tubular', vol: -11, pan: 0.3, rev: 0.4, reg: 'D4', vel: 0.8, in: 0.3 },
      brass: { inst: 'brass', vol: 1, pan: 0.1, rev: 0.2, vel: 0.85, harm: 1, in: 0.3, eq: [['pk', 320, 0.9, -3]] },
      tpt: { inst: 'trumpet', vol: 1.5, pan: 0.2, rev: 0.22, vel: 0.85, oct: 1, in: 0.36, ivol: [-3, 1], legato: true, eq: [['pk', 2800, 1, -2.5]] },
      lead: { inst: 'lead', vol: 0, pan: 0.08, rev: 0.16, dly: 0.2, mono: true, glide: 90, vel: 0.85, eq: [['pk', 3000, 1, -2]] },
      lead2: { inst: 'lead', vol: -1, pan: -0.7, rev: 0.16, dly: 0.16, mono: true, glide: 90, vel: 0.85, eq: [['pk', 3000, 1, -2]] },
      choir: { inst: 'choir', vol: -4, rev: 0.3, reg: ['F3', 'C5'], voices: 4, vel: 0.8, in: 0.45, eq: [['pk', 350, 0.9, -3]] },
      mount: { inst: 'choir', vol: 1.5, pan: 0.05, rev: 0.28, vel: 0.95, oct: 1, legato: true, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 3]] },
      str: { inst: 'spicc', vol: -8, pan: 0.36, rev: 0.18, reg: ['D4', 'F5'], voices: 4, vel: 0.65, in: 0.6, pump: true },
      high: { inst: 'strings', vol: -9, pan: -0.3, rev: 0.3, vel: 0.75, legato: true, in: 0.7, enter: 4 },
      dad: { inst: 'whistle', vol: -2, pan: 0.06, rev: 0.2, dly: 0.1, mono: true, legato: true, vel: 0.7, push: 18, hum: { t: 12 }, expr: 0.3 },
      keys: { inst: 'epiano', vol: -5, pan: -0.3, rev: 0.14, reg: ['E3', 'F4'], voices: 4, vel: 0.6, chorus: 0.3, eq: [['pk', 300, 0.8, -3]] },
      upr: { inst: 'upright', vol: -1.5, reg: 'A1', mono: true, vel: 0.7, rev: 0.04 },
    },
    sections: {
      bolt: { bars: 2, chords: 'bolt', play: { lead: 'bolt', fx: '~ boom&gong', war: 'warB', timp: '~ timpB', gtr: '~ ring', bass: '~ ring', low: '~ eightQ', kit: '~ crash1', hah: '~ hahb', bells: '~ toll' }, vol: { lead: 3 } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1, -0.6] } }, play: { war: { 0: 'war', 0.75: 'warL' }, kit: { 0: 'rockA&crash', 0.85: 'dbl&crash' }, low: 'eight*7 eightB', bass: 'eight*7 eightB', chug: 'chugH chugs chugH chugs chugH chugs*2 chugB', gtr: { 0.32: 'ring' }, horns: 'theme', brass: 'theme', tpt: 'theme', choir: 'yes', timp: 'timpA', bells: 'bells', hah: '~*6 hah', lead: { 0.3: 'strike' } } },
      A2: { bars: 8, chords: 'A2', play: { war: { 0: 'war', 0.55: 'war2', 0.75: 'warL' }, kit: { 0: 'rockA&crash', 0.85: 'dbl&crash' }, low: { 0: 'sixt', 0.6: 'eight*7 eightB' }, bass: 'eight*7 eightB', chug: 'chugs*7 chugB', gtr: 'powerS', horns: 'theme2', brass: 'theme2', tpt: 'theme2', choir: 'yes2', high: 'over', str: 'run', timp: 'timpA', bells: 'bells' } },
      B: { bars: 8, chords: 'B', vol: { brass: -5 }, play: { war: 'war', kit: { 0: 'rockB&crash2', 0.85: 'dbl&crash2' }, low: 'eight*7 eightB', bass: 'eight*7 eightB', chug: 'chugB', gtr: 'powerS', lead: 'lead', horns: { 0: 'leadlow', 0.4: 'push' }, hah: 'hah2', choir: { 0.65: 'longs' }, str: 'runQ', timp: 'timpA', brass: 'stabs' } },
      coffee: { bars: 8, key: 'F major', chords: 'coffee', auto: { all: { vol: [4, 3] } }, play: { dad: 'whist', keys: 'bossa', upr: 'bossb', kit: ['clave*3 ~*2', 'cup'], war: 'sip', timp: '~*6 roll' }, vol: { kit: -5, war: -2, timp: -3 } },
      climb: { bars: 8, chords: 'climb', auto: { all: { vol: [-3, 0.5] }, str: { lp: [900, 12000] } }, play: { war: 'warC', kit: 'climbK', low: 'eight*4 dig*4', bass: 'eight', chug: 'chugs', gtr: 'ring', choir: 'rise', horns: 'stairs', brass: '~*4 stairs2', str: 'run', high: '~*4 sky', hah: '~*4 hah2*2', timp: 'timpC roll', fx: 'boom ~*5 riser', tpt: '~*4 stairs2' }, vol: { tpt: -3 } },
      /* ---- round two */
      bolts: { bars: 2, key: 'E minor', chords: 'bolts', play: { lead2: 'boltL', lead: 'boltR', fx: ['boom&gong ~', '~ rev'], war: 'warB', timp: 'timpB ~', gtr: 'ring', kit: 'crash1', hah: 'hahb', bells: 'toll' }, vol: { lead: 2, lead2: 3 } },
      storm: { bars: 8, key: 'E minor', chords: 'storm', play: { mount: 'storm', horns: 'storm', lead: 'zig', kit: { 0: ['thrash*4', 'crash'], 0.7: ['thrash2', 'crash'] }, low: 'eight*7 eightB', bass: 'eight*7 eightB', chug: 'chugs*7 chugB', gtr: 'powerS', war: { 0: 'war', 0.75: 'warL' }, timp: 'timpA', fx: 'boom ~*7', brass: { 0: 'stabs', 0.62: 'storm' }, bells: 'bells' }, vol: { lead: -7, brass: -2 } },
      storm2: { bars: 8, key: 'E minor', chords: 'storm2', play: { mount: 'stormM', horns: 'storm2', tpt: 'storm2', lead: 'zig', kit: { 0: ['thrash*3 thrashF', 'crash'], 0.7: ['thrash2*6 thrashF', 'crash'] }, low: 'eight*7 eightB', bass: 'eight*7 eightB', chug: 'chugs*7 chugB', gtr: 'powerS', war: { 0: 'war', 0.75: 'warL' }, timp: 'timpA', brass: { 0: 'stabs', 0.5: 'storm2' }, bells: 'bells' }, vol: { lead: -7, brass: -1 } },
      eye: { bars: 8, key: 'E minor', chords: 'eye', vol: { choir: 2, horns: 2 }, play: { fx: 'boom ~*3 boom ~*2 rev', war: 'warT', mount: 'hymnL', horns: 'eyeH', bells: 'bells', timp: '~ timpT ~*3 timpT roll', low: '~*4 tick*2 tick2 digUp', lead2: '~*7 boltE' } },
      F1: { bars: 8, key: 'E minor', chords: 'F1', play: { fx: 'boom&gong ~*6 rev', war: { 0: 'war', 0.55: 'war2', 0.75: 'warL' }, kit: { 0: 'rockA&crash', 0.75: 'dbl&crash' }, low: { 0: 'sixt', 0.6: 'eight*7 eightB' }, bass: 'eight*7 eightB', chug: 'chugs*7 chugB', gtr: 'powerS', horns: 'finale', brass: 'finale', tpt: 'finale', mount: 'yesL', high: 'overF', lead: 'licks', lead2: 'strikeF', str: 'run', timp: 'timpA', bells: 'bells' } },
      F2: { bars: 8, key: 'E minor', chords: 'F2', play: { war: { 0: 'war', 0.55: 'war2', 0.75: 'warL' }, kit: { 0: 'rockA&crash2', 0.75: 'dbl&crash2' }, low: { 0: 'sixt', 0.6: 'eight*7 eightB' }, bass: 'eight*7 eightB', chug: 'chugs*7 chugB', gtr: 'powerS', horns: 'finale2', brass: 'finale2', tpt: 'finale2', mount: 'finaleM', high: 'overF2', lead: 'licks2', lead2: 'strikeF', str: 'run', timp: 'timpA', bells: 'bells', hah: '~*6 hah2' }, vol: { mount: -1 } },
    },
    theme: { inst: 'brass', tune: "D4@3 A4@3 F4 G4 | Bb4@3 A4@2 G4 F4@2 | C5@3 A4@3 F4 G4 | G4@2 E4@2 C4@3 ." },
    form: 'bolt A A2 B coffee climb bolts storm storm2 eye F1 F2', loop: 'A', rounds: 'bolt:A bolts:storm', count: 'tubular', voice: 'horns brass tpt mount lead dad',
    sting: {
      score: { q: 4, len: 1, play: [['stab', 'x2:7 . x4:9 .', -5, { reg: ['D4', 'D5'] }], ['glock', 'x3:5 x4:6 x5:7 x6:8', -10]] },
      combo: { q: 2, len: 2, play: [['brass', 'x:8 - - - x:9 - - .', -6, { reg: ['A3', 'E5'], voices: 4 }], ['lead', '5:9 b5:8 4:8 3:8 R:9 - - .', -3, { reg: 'D4', mono: 1 }], ['orch', 'D! . . . D!+c . . .', -4], ['glock', 'x3 x4 x5 x6 x7 . . .', -10]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
