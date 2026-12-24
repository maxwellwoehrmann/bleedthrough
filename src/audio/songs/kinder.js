/* KINDER — "For One Finger". The tune of the game, "Three in a Row", played by the Ladybug Class. C major, 116.
 *
 * C major because it is a toy piano: the black keys are only painted on. Where the tune wants to slide down G F# F, it goes G G F, and the kazoo does the sliding
 * for everybody. The left hand knows two notes and is proud of both, whatever the harmony does. They clap on one and three. The xylophone has lost a bar: tok.
 * The recorder plays Hot Cross Buns, because that is the one it knows, and it nearly fits.
 * The odd idea is the boy with the triangle. He has one note, on the strike (E C E C E . . G!), and he misses it: three beats late, then two, then half a beat.
 * And at the end of A3, on the very last note, he is there. It goes to his head, he can not stop, somebody says shh, and at the end of nap time, very softly: ting.
 * B is the lesson: three in a row, four in a row, five in a row, eight, each louder than the one before.
 * Kindergarten takes sixty to ninety seconds, so his great moment comes after seventy.
 * Form: ready 2 | A 8 | A2 8 | B 8 | A3 8 | nap 8 | B2 8 | A4 8, back to A (56 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  const TOY = 'toy';
  BT.Songs.kinder = {
    name: 'For One Finger', bpm: 116, beats: 4, key: 'C major', swing: 0.54, space: 'class', gain: 7.5,
    delay: { time: 0.75, fb: 0.2, lp: 3000, hp: 500 }, lift: 'sticks:j',
    chords: {
      ready: 'C',
      A: 'C | % | Am7 | G7 | C | Am7 | D7 . G7 . | C',
      A2: 'C | C/E | Fmaj7 | G7 | C | Am7 | D7 . G7 . | C',
      B: 'C | % | F | % | G7 | % | C | C . G7 .',
      B2: 'F | % | C/E | % | Dm7 | G7 | C | C . G7 .',
      nap: 'C | Cmaj7/B | Am7 . Dm7 . | C/G | Am | Am/G | F . G7 . | C',
    },
    pat: {
      /* ---- one finger */
      early: ". . . . . . E5' C5' | .",
      tune: "E5 C5 E5 C5 E5' . . G5! | - - G5 F5 E5 C5' . . | E5 C5 E5 C5 E5' . . A5! | - - G5 F5 D5 B4' . . | E5 C5 E5' G5! - - E5 C5 | E5' A5! - - E5 C5 E5' C6! | - - B5 A5 G5 E5 D5 B4 | C5 - . . . . . .",
      /* the second time he hits two keys at once, and in bar 4 the wrong one first */
      tune2: "E5 C5 E5 C5 E5' . . G5! | - - G5+F5 F5 E5 C5' . . | E5 C5 E5 C5 E5' . . A5! | - - G5 F5 D5 [C5' B4'] . . | E5 C5 E5' G5! - - E5 C5 | E5' A5! - - E5 C5 E5' C6! | - - B5 A5 G5 E5+F5 D5 B4 | C5 - . . . . . .",
      tune3: "E5 C5 E5 C5 E5' . . G5! | - - G5 F5 E5 C5' . . | E5 C5 E5 C5 E5' . . A5! | - - G5 F5 D5 B4' . . | E5 C5 E5' G5! - - E5 C5 | E5' A5! - - E5 C5 E5' C6! | - - B5 A5 G5 E5 D5 B4 | C5+C6! - . . . . . .",
      three: "C5 . D5 . E5! - . . | . | C5 . D5 . E5 . F5! - | . | C5 . D5 . E5 . F5 . | G5! - - . . . . . | C5 D5 E5 F5 G5 A5 B5 C6! | - - - . . . . .",
      stairs: "C6 . B5 . A5! - . . | . | C6 . B5 . A5 . G5! - | . | C6 . B5 . A5 . G5 . | F5! - - . . . . . | C6 B5 A5 G5 F5 E5 D5 C5! | - - - . . . . .",
      doze: "E5 - C5 - E5 - C5 - | E5 - . . . . . G5 | - - - - G5 - F5 - | E5 - C5 - . . . . | E5 - C5 - E5 - C5 - | E5 - . . . . . A5 | - - G5 - E5 - D5 - | C5 - - - . . . .",
      left: "C4 . G4 . C4 . G4 .", leftEnd: "C4 . G4 . C4 . . .", leftB: "C4 . G4 . C4 . G4 . | C4 . G4 . C4 . . .",
      /* ---- the kazoo owns the half step */
      wah: ". . . . . . . G4/ | - - F#4 F4 E4 C4' . . | . . . . . . . A4/ | - - G4 F4 D4 B3' . . | . . . G4/ - - . . | . A4/ - - . . . C5/ | - - B4 A4 G4 E4 D4 B3 | C4 - . . . . . .",
      kaz: "E4 C4 E4 C4 E4' . . G4/ | - - F#4 F4 E4 C4' . . | E4 C4 E4 C4 E4' . . A4/ | - - G4 F4 D4 B3' . . | E4 C4 E4' G4/ - - E4 C4 | E4' A4/ - - E4 C4 E4' C5/ | - - B4 A4 G4 E4 D4 B3 | C4! - . . . . . .",
      me2: ". | . . C4 D4 E4<! - . . | . | . . C4 D4 E4 F4<! . . | . | . . . . D4 F4 G4/ - | - - - - - - - C5/> | - - - . . . . .", me3: ". | . . C5 B4 A4<! - . . | . | . . C5 B4 A4 G4<! . . | . | . . . . D4 E4 F4/ - | - - - - - - - C4 | - - - . . . . .",
      /* ---- the only song he can play. One a penny, two a penny */
      buns: "E6 - D6 - C6 - - - | E6 - D6 - C6 - - - | C6 C6 C6 C6 D6 D6 D6 D6 | E6 - D6 - C6 - - - | E6 - D6 - C6 - - - | E6 - D6 - C6 - - - | C6 C6 C6 C6 D6 D6 D6 D6 | E6! - . . . . . .",
      buns2: "E6 - D6 - C6 - - - | E6 - D6 - C6 - - - | C6 C6 C6 C6 D6 D6 D6 D6 | E6 - D6 - C6 - . G6'< | E6 - D6 - C6 - - - | E6 - D6 - C6 - - - | C6 C6 C6 C6 D6 D6 D6 D6 | E6! - . . . . . .",
      /* ---- C, E, and where G used to be there is a hole */
      xyl: "C5' . E5' . . . E5' .", hole: { v: '....x...' },
      /* ---- the teacher. In tune, patient */
      oom: "R . x' . 5v . x' .", oomB: "R . x' . R . x' . | R . x' . 5v . x' x'", oomEnd: "R . x' . 5v . x' . | R . x' . 5v . x' . | R . x' . 5v . x' . | R . x' . 5v . x' . | R . x' . 5v . x' . | R . x' . 5v . x' . | R . x' . R . x' . | R+x! . . . . . . .", lull: 'R . x1 x2 x3 x2 x1 .',
      boom: "R . . . 5v . . .", boomEnd: "R . . . 5v . . . | R . . . 5v . . . | R . . . 5v . . . | R . . . 5v . . . | R . . . 5v . . . | R . . . 5v . . . | R . . . R . . . | R . . . . . . .",
      /* ---- a box of things to hit */
      count: { x: 'x.x.x...|x.x.x...' }, shh: { f: '........|X.......' }, clap: { l: 'x...x...|x...x..o' }, clapEnd: { l: 'x...x...|x...x...|x...x...|x...x...|x...x...|x...x...|x...x...|x.......' },
      sticks: { x: 'x.x.x...|........|x.x.x...|........|x.x.....|x...x...|........|........' }, tamb: { j: '.......x|........|.......x|........|...x....|.x.....x|........|X.......', m: '........|..x.x.x.|........|..x.x.x.|........|........|x.x.x.x.|........' },
      drum: { q2: 'x...x...', q1: '..x...xx' }, drumEnd: { q2: 'x...x...|x...x...|x...x...|x...x...|x...x...|x...x...|x.x.x.x.|X.......', q1: '..x...xx|..x...x.|..x...xx|..x...x.|..x...xx|..x...x.|.x.x.x.x|........' },
      hitB: { q2: '....X...|........|......X.|........|........|X.......|x.x.x.xX|........', j: '....x...|........|......x.|........|........|x.......|.......X|........', w: 'x.x.....|........|x.x.x...|........|x.x.x.x.|........|........|........' },
      /* ---- the boy with the triangle */
      late3: { e: '........|......x.|........|......x.|........|........|........|......x.' }, late2: { e: '........|..x.....|........|...x....|......x.|....x...|........|..x.....' }, lateB: { e: '........|x.......|........|x.......|........|..x.....|........|.x......' },
      there: { e: '........|x.......|........|x.......|....x...|..x.....|........|X...o.o.' }, proud: { e: 'o.o.o.o.|o.o.....|........|........|........|........|........|......,.' }, always: { e: '.......x|........|.......x|........|...x....|.x.....x|........|X.......' },
      hey: ". | . . . . . . E4+G4! . | . | . . . . . . D4+G4! . | . | . | . | . . . . C4+E4+G4! . . .", heyB: ". . . . E4+G4! . . . | . | . . . . . . F4+A4! . | . | . | D4+G4! . . . . . . . | . . . . . . . E4+G4+C5! | .", heyC: ". . . . F4+A4! . . . | . | . . . . . . E4+G4! . | . | . | D4+F4! . . . . . . . | . . . . . . . E4+G4+C5! | .",
    },
    tracks: {
      toy: { inst: TOY, vol: 0, pan: -0.1, rev: 0.12, vel: 0.8, hum: { t: 12, v: 0.09 } },
      left: { inst: TOY, vol: -8, pan: -0.25, rev: 0.12, vel: 0.6, hum: { t: 14, v: 0.09 } },
      boom: { inst: 'marimba', vol: -2.5, reg: 'G2', rev: 0.1, vel: 0.72, eq: [['pk', 470, 0.7, 8]] },
      teach: { inst: 'piano', vol: -3, pan: 0.3, rev: 0.16, reg: ['E4', 'E5'], voices: 3, vel: 0.55, strum: 6 },
      tbass: { inst: 'piano', vol: -4, pan: 0.2, rev: 0.12, reg: 'G2', vel: 0.55 },
      kazoo: { inst: 'kazoo', vol: 2, pan: 0.25, rev: 0.14, mono: true, legato: true, glide: 130, vel: 0.74, tune: 9, eq: [['pk', 2800, 0.7, -8], ['hs', 3600, 0.7, -4]] },
      rec: { inst: 'recorder', vol: -8, pan: -0.45, rev: 0.2, mono: true, vel: 0.7, tune: 14, push: 20, hum: { t: 14 } },
      xyl: { inst: 'xylo', vol: -3, pan: 0.5, rev: 0.12, vel: 0.66 },
      kids: { inst: 'chant', vol: -5, rev: 0.26, vel: 0.8 },
      hands: { inst: 'perc', vol: -5, pan: 0.2, rev: 0.16, vel: 0.6 },
      box: { inst: 'perc', vol: -3, pan: -0.3, rev: 0.14, vel: 0.66 },
      desk: { inst: 'school', vol: 2, pan: 0.1, rev: 0.2, vel: 0.7 },
      tri: { inst: 'perc', vol: 1, pan: 0.6, rev: 0.3, vel: 0.8 },
      star: { inst: 'glock', vol: -12, oct: 1, pan: 0.1, rev: 0.26, vel: 0.6, in: 0.4, enter: 2 },
    },
    sections: {
      ready: { bars: 2, chords: 'ready', play: { box: 'count', toy: 'early', desk: 'shh' } },
      A: { bars: 8, chords: 'A', play: { toy: 'tune', left: 'left*7 leftEnd', boom: 'boomEnd', hands: 'clapEnd', tri: 'late3', star: 'tune' } },
      A2: { bars: 8, chords: 'A2', play: { toy: 'tune2', left: 'left*7 leftEnd', kazoo: 'wah', xyl: 'xyl', box: 'hole&sticks', boom: 'boomEnd', teach: ". . x' . . . x' .", hands: 'clapEnd', tri: 'late2', star: 'tune' } },
      B: { bars: 8, chords: 'B', play: { toy: 'three', kazoo: 'me2', boom: 'boom', teach: ". . x' . . . x' .", hands: 'clap', box: 'hitB', kids: 'heyB', tri: 'lateB' } },
      A3: { bars: 8, chords: 'A', play: { toy: 'tune3', left: 'left*7 leftEnd', kazoo: 'kaz', rec: 'buns', xyl: 'xyl*7 ~', box: 'drumEnd', boom: 'boomEnd', teach: ". . x' . . . x' .", hands: 'clapEnd&tamb', kids: 'hey', tri: 'there', star: 'tune3' } },
      nap: { bars: 8, chords: 'nap', play: { toy: 'doze', tbass: 'R . . . . . . .', teach: '. . x1 x2 x3 x2 x1 .', tri: 'proud', desk: { f: '........|....X...|........|........|........|........|........|........' } }, vol: { toy: -3 } },
      B2: { bars: 8, chords: 'B2', play: { toy: 'stairs', kazoo: 'me3', boom: 'boom', teach: ". . x' . . . x' .", hands: 'clap', box: 'hitB', kids: 'heyC', tri: 'lateB', xyl: 'stairs' } },
      A4: { bars: 8, chords: 'A2', play: { toy: 'tune3', left: 'left*7 leftEnd', kazoo: 'kaz', rec: 'buns2', xyl: 'xyl*7 ~', box: 'drumEnd', boom: 'boomEnd', teach: ". . x' . . . x' .", hands: 'clapEnd&tamb', kids: 'hey', tri: 'always', star: 'tune3' } },
    },
    form: 'ready A A2 B A3 nap B2 A4', loop: 'A', count: TOY, voice: 'toy kazoo',
    sting: {
      score: { q: 4, len: 2, play: [[TOY, 'x3:6 x4:6 x5:9 . . . . .', -1, { reg: ['C5', 'C6'] }], ['perc', '. . . . . . e:8 .', 1]] },
      combo: { q: 2, len: 2, play: [[TOY, 'x1 x2 x3 x4 x5 x6 x7:9 .', -2, { reg: ['C5', 'C6'] }], ['chant', '. . . . . . x:9 .', -4, { reg: ['G3', 'E4'] }], ['perc', '. . . . . . j:9 e:9', 0]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
