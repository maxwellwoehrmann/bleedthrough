/* BLUE SCREEN — "Have You Tried Turning It Off". B minor, 160, chip voices on a machine that should have been replaced.
 *
 * It asks what they always ask, and on the word OFF the note goes off:   HAVE you TRIED - turn-ing it OFF?  (and the pitch dies)
 *   B B F# E D | E B!   B B F# E D | C# A (bonk bonk)   B B G F# E | F# D!   G G B A G | and then it hangs.
 * It hangs on one note, sixteen times a second, for two beats. Then the start-up chime, and it goes on as if nothing had happened, in another key. The note it hangs on
 * is the way there: C# is the fifth of F#7 and the third of A7, so from B minor it always comes back in D minor. Four crashes later it has been in B, D, F and
 * G sharp and is home again. The drums do not stop: somewhere in there a fan is still running.
 * It comes in like all machines of its age did: it dials. The number is the tune. Then the shriek, then the message.
 * "popup": o-KAY, o-KAY, and every window that is closed opens another one. The bridge is the shriek again, listened to properly: two modems who have found each
 * other, D major, very tender. Then "install", one step of the scale a beat, and of course it stops at 99 %: the leading note.
 * Round two, the screens pile up into a skull: F minor, 172, broken beats, half-time snare, and one word left of the tune, the leap: it OFF! it ON! it OFF!
 * Then the question again with teeth, crash, "safe mode" with one voice in it, and then it starts and crashes and starts and crashes, every time a third higher.
 *   0.0  chip lead, triangle, drums     0.15 second voice     0.3 arpeggios     0.45 growl     0.6 wide saws     0.8 double time
 * Form: dial 2 | A 8 | A2 8 | popup 8 | modem 8 | install 8, back to A (40) || panic 2 | skull 8 | F1 8 | safe 8 | re1 4 | re2 4 | F2 8, back to skull (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_computers = {
    name: 'Have You Tried Turning It Off', bpm: 160, beats: 4, key: 'B minor', space: 'plate', gain: 1.4,
    delay: { time: 0.75, fb: 0.28, lp: 3600, hp: 700 }, tone: [6500, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.3, rel: 0.1 },
    chords: {
      dial: 'Bm | F#7', A: 'Bm | G | Bm | A7 | G | D | Em | F#7 . A7 .', A2: 'Dm | Bb | Dm | C7 | Bb | F | Gm | A7',
      popup: 'Dm | Bb | Gm | A7 | Dm | Bb | Eb | A7', modem: 'D | Bm | G | A | D | F#m | G . Gm . | F#7',
      install: 'Bm | Em | G | F#7 | % | % | % | %',
      panic: 'C7 | %', skull: 'Fm | % | Gb | C7 | Fm | Ab | Gb | C7', F1: 'Fm | Db | Fm | Eb7 | Db | Ab | Bbm | C7 . Eb7 .', F2: 'Fm | Db | Fm | Eb7 | Db | Ab | Bbm | C7',
      safe: 'G#m | % | E | % | E9 . D#7b9 . | G#m | C#m7 | D#7 . F#7 .', re1: 'Bm | G | Em | F#7 . A7 .', re2: 'Dm | Bb | Gm | A7 . C7 .',
    },
    pat: {
      /* ---- the number it dials: two tones a key, and the keys are the tune. Then the shriek, then the message */
      dial: 'F#5+D6 . F#5+D6 . B5+F#6 . . A5+E6 F#5+D6 . A5+E6 . D6+B6 - - . | [E6 A#6]*4 [F#6 C#7]*4 A#4+E5! - - . A#4+E5! - - .', shriek: '. | . . . . . . . . x . . . x . . .',
      /* ---- have you tried */
      hook: 'B4 - B4 F#5 - - E5 D5 | E5 B5!> - - - . . . | B4 - B4 F#5 - - E5 D5 | C#5 - A4 - . . . . | B4 - B4 G5 - - F#5 E5 | F#5 D6!> - - - . . . | G5 - G5 B5 - - A5 G5 | [C#6 C#6] [C#6 C#6] [C#6 C#6] [C#6 C#6] . . . .', under: 'F#4 - F#4 D5 - - B4 B4 | B4 G5!> - - - . . . | F#4 - F#4 D5 - - B4 B4 | A4 - E4 - . . . . | G4 - G4 D5 - - D5 B4 | D5 A5!> - - - . . . | B4 - B4 G5 - - E5 E5 | [A#5 A#5] [A#5 A#5] [A#5 A#5] [A#5 A#5] . . . .', low: 'B3 - B3 F#4 - - E4 D4 | E4 B4!> - - - . . . | B3 - B3 F#4 - - E4 D4 | C#4 - A3 - . . . . | B3 - B3 G4 - - F#4 E4 | F#4 D5!> - - - . . . | G4 - G4 B4 - - A4 G4 | [C#5 C#5] [C#5 C#5] [C#5 C#5] [C#5 C#5] . . . .',
      hookD: 'D5 - D5 A5 - - G5 F5 | G5 D6!> - - - . . . | D5 - D5 A5 - - G5 F5 | E5 - C5 - . . . . | D5 - D5 Bb5 - - A5 G5 | A5 F6!> - - - . . . | Bb5 - Bb5 D6 - - C6 Bb5 | A5 - Db6 - E6! - - .', underD: 'A4 - A4 F5 - - D5 D5 | D5 Bb5!> - - - . . . | A4 - A4 F5 - - D5 D5 | C5 - G4 - . . . . | Bb4 - Bb4 F5 - - F5 D5 | F5 C6!> - - - . . . | D5 - D5 Bb5 - - G5 G5 | E5 - A5 - Db6! - - .', lowD: 'D4 - D4 A4 - - G4 F4 | G4 D5!> - - - . . . | D4 - D4 A4 - - G4 F4 | E4 - C4 - . . . . | D4 - D4 Bb4 - - A4 G4 | A4 F5!> - - - . . . | Bb4 - Bb4 D5 - - C5 Bb4 | A4 - Db5 - E5! - - .',
      hookF: 'F5 - F5 C6 - - Bb5 Ab5 | Bb5 F6!> - - - . . . | F5 - F5 C6 - - Bb5 Ab5 | G5 - Eb5 - . . . . | F5 - F5 Db6 - - C6 Bb5 | C6 Ab6!> - - - . . . | Db6 - Db6 F6 - - Eb6 Db6 | [G6 G6] [G6 G6] [G6 G6] [G6 G6] . . . .', underF: 'C4 - C4 Ab4 - - F4 F4 | F4 Db5!> - - - . . . | C4 - C4 Ab4 - - F4 F4 | Eb4 - Bb3 - . . . . | Db4 - Db4 Ab4 - - Ab4 F4 | Ab4 Eb5!> - - - . . . | F4 - F4 Db5 - - Bb4 Bb4 | [E5 E5] [E5 E5] [E5 E5] [E5 E5] . . . .', lowF: 'F4 - F4 C5 - - Bb4 Ab4 | Bb4 F5!> - - - . . . | F4 - F4 C5 - - Bb4 Ab4 | G4 - Eb4 - . . . . | F4 - F4 Db5 - - C5 Bb4 | C5 Ab5!> - - - . . . | Db5 - Db5 F5 - - Eb5 Db5 | [G5 G5] [G5 G5] [G5 G5] [G5 G5] . . . .',
      hookF2: 'F5 - F5 C6 - - Bb5 Ab5 | Bb5 F6!> - - - . . . | F5 - F5 C6 - - Bb5 Ab5 | G5 - Eb5 - . . . . | F5 - F5 Db6 - - C6 Bb5 | C6 Ab6!> - - - . . . | Db6 - Db6 F6 - - Eb6 Db6 | C6 - E6 - G6! - - .', underF2: 'C4 - C4 Ab4 - - F4 F4 | F4 Db5!> - - - . . . | C4 - C4 Ab4 - - F4 F4 | Eb4 - Bb3 - . . . . | Db4 - Db4 Ab4 - - Ab4 F4 | Ab4 Eb5!> - - - . . . | F4 - F4 Db5 - - Bb4 Bb4 | G4 - C5 - E5! - - .', lowF2: 'F4 - F4 C5 - - Bb4 Ab4 | Bb4 F5!> - - - . . . | F4 - F4 C5 - - Bb4 Ab4 | G4 - Eb4 - . . . . | F4 - F4 Db5 - - C5 Bb4 | C5 Ab5!> - - - . . . | Db5 - Db5 F5 - - Eb5 Db5 | C5 - E5 - G5! - - .',
      re1: 'B4 - B4 F#5 - - E5 D5 | E5 B5!> - - - . . . | G5 - G5 B5 - - A5 G5 | [C#6 C#6] [C#6 C#6] [C#6 C#6] [C#6 C#6] . . . .', re1u: 'F#4 - F#4 D5 - - B4 B4 | B4 G5!> - - - . . . | B4 - B4 G5 - - E5 E5 | [A#5 A#5] [A#5 A#5] [A#5 A#5] [A#5 A#5] . . . .', re1l: 'B3 - B3 F#4 - - E4 D4 | E4 B4!> - - - . . . | G4 - G4 B4 - - A4 G4 | [C#5 C#5] [C#5 C#5] [C#5 C#5] [C#5 C#5] . . . .',
      re2: 'D5 - D5 A5 - - G5 F5 | G5 D6!> - - - . . . | Bb5 - Bb5 D6 - - C6 Bb5 | [E6 E6] [E6 E6] [E6 E6] [E6 E6] . . . .', re2u: 'A4 - A4 F5 - - D5 D5 | D5 Bb5!> - - - . . . | D5 - D5 Bb5 - - G5 G5 | [Db6 Db6] [Db6 Db6] [Db6 Db6] [Db6 Db6] . . . .', re2l: 'D4 - D4 A4 - - G4 F4 | G4 D5!> - - - . . . | Bb4 - Bb4 D5 - - C5 Bb4 | [E5 E5] [E5 E5] [E5 E5] [E5 E5] . . . .',
      /* ---- bonk bonk. And the chime, always in the key that comes next */
      bonk: ". | . | . | . . . . . C#5+G5'! . C#5+G5'! | . | . | . | .", bonkD: ". | . | . | . . . . . E5+Bb5'! . E5+Bb5'! | . | . | . | .", bonkF: ". | . | . | . . . . . G5+Db6'! . G5+Db6'! | . | . | . | .",
      chimeD: '. . . . [A5 E6] [C#6 A6] - -', chimeA: '. . . . [Bb5 G6] [Eb6 Bb6] - -', chimeB: '. . . . [A#5 F#6] [C#6 A#6] - -', chimeF: '. . . . [C5 G5] [E5 C6] - -', chimeH: 'B4 F#5 B5 F#6 - - . .',
      /* ---- okay. okay. okay */
      okay: 'A5 D6! - . A5 D6! - . | A5 D6 - C6 - Bb5 - A5 | G5 Bb5! - . G5 Bb5! - . | G5 A5 - A5 - G5 - E5 | A5 D6! - . A5 F6! - . | D6 F6 - E6 - D6 - Bb5 | Bb5 Eb6! - . G5 Bb5! - . | A5 - C#6 - E6! - - .',
      okayU: '. . . A4 D5 . . A4 | D5 . F5 F5 - F5 - F5 | . . . D5 G5 . . D5 | G5 . E5 E5 - E5 - C#5 | . . . A4 D5 . . D5 | F5 . D5 C5 - Bb4 - F4 | . . . G4 Bb4 . . Eb4 | E5 - E5 - A5! - - .',
      pops: "D6' . . . . . . . | . . . . F6' . . . | D6' . . . G6' . . . | . . E6' . . . A6' . | D6' . F6' . . A6' . . | F6' . D6' . Bb6' . F6' . | Eb6' G6' . Bb6' . G6' Eb6' . | [A6 E6] [C#6 A6] [E6 C#6] [A6 E6] A6! - . .",
      /* ---- two modems */
      modL: 'A5 - D6 - - - C#6 A5 | B5/~ - - - - - . . | . | . . . . . . A5/ B5 | D6! - - - F#6/ - - - | E6 - C#6/ - - - A5 - | B5 - D6/ - Bb5 - D6/ - | C#6/~ - - - - - - .',
      modR: '. | . . . . . . D5 F#5 | G5 - B5 - - - A5 G5 | E5/~ - - - - - . . | F#5 - - - A5/ - - - | A5 - A5 - - - F#5 - | G5 - B5/ - G5 - Bb5/ - | A#5/~ - - - - - - .',
      bits: "x1' x3' x2' x4' x1' x4' x2' x3' x4' x1' x3' x2' x4' x2' x3' x1'",
      /* ---- one step a beat, and then nothing for a long time */
      bar: 'B4 . C#5 . D5 . E5 . | F#5 . G5 . A5 . B5 . | C#6 . D6 . E6 . F#6 . | G6 . A6 . A#6! - - - | - - . . . . A#5:6 . | . . A#5:5 . . . A#5:5 . | . . A#5:6 . A#5:6 . A#5:7 . | [A#5:6 A#5:6] [A#5:6 A#5:6] [A#5:7 A#5:7] [A#5:7 A#5:7] [A#5:8 A#5:8] [A#5:8 A#5:8] [A#5:9 A#5:9] [A#5:9 A#5:9]',
      barL: 'B3 . C#4 . D4 . E4 . | F#4 . G4 . A4 . B4 . | C#5 . D5 . E5 . F#5 . | G5 . A5 . A#5! - - - | - - . . . . . . | . | . | .',
      /* ---- everything it still knows */
      panic: '[C6 C6 C6 C6] [C6 C6 C6 C6] [Bb5 Bb5 Bb5 Bb5] [Bb5 Bb5 Bb5 Bb5] [G5 G5 G5] [G5 G5 G5] [E5 E5] [E5 E5] | C5! - - . C5+Gb5! - - .',
      skull: 'C5 F5!> - - - - . . | C5 Ab5!> - - - - . . | Bb4 Db5! - - Bb4 Gb5! - - | G5 - E5 - C5 - . . | C5 F5! - - C5 Ab5! - - | C5 C6!> - - - - . . | Db6 - Bb5 - Gb5 - Db5 - | C5 E5 G5 Bb5 C6! - - .',
      skullL: 'C4 F4!> - - - - . . | C4 Ab4!> - - - - . . | Bb3 Db4! - - Bb3 Gb4! - - | G4 - E4 - C4 - . . | C4 F4! - - C4 Ab4! - - | C4 C5!> - - - - . . | Db5 - Bb4 - Gb4 - Db4 - | C4 E4 G4 Bb4 C5! - - .',
      riff: "R! . . R . R b2' . | R! . . R . . 5v nb | R! . . R . R 5' . | R! . . R b2 . R .",
      safe: 'G#4 - - - G#4 - D#5 - | - - - - C#5 - B4 - | C#5 - G#5 - - - - - | - - . . . . . . | . | D#5 - - - B4 - - - | E5 - - - G#5 - - - | [A#5 A#5] [A#5 A#5] [A#5 A#5] [A#5 A#5] . . . .',
      fallen: '. | . | . | . | G#5 - F#5 E5 D5 B4 A#4 G4 | G#4 - - - . . . . | . | .',
      /* ---- arithmetic */
      arp: '[x1 x2 x3 x4]*4', arpC: '[x1 x2 x3 x4]*3 [x4 x4 x4 x4] | [x4 x4 x4 x4]*2 .@2', arpH: 'x1 x3 x2 x4 x3 x5 x4 x3', arp32: '[x1 x2 x3 x4]*6 .@2',
      hop: 'R . R^ R . R R^ . | R . R^ R . . 5v nb', hopB: 'R R R^ R R R R^ R | R R R^ R . . 5v nb', hop1: 'R . R^ R . R R^ .', hopB1: 'R R R^ R R R R^ R', hang: 'R R R R . . 5v nb', slow1: 'R - - - - - 5v -', slow: 'R - - - - - 5v - | R - - - - - nb -', loadB: 'R R R R R R R R', wait: 'R . . . . . . .',
      stab: ". x' . x' . x' . x'", stab2: "x'! . . x' . . x' .", stuck: "[x' x'] [x' x'] [x' x'] [x' x'] . . . .", held: 'x@8', panicS: 'x@8 | x! - - . x! - - .', heldE: 'x@6 . .', toggles: 'x! - - . . . . . | x! - - . . . . .',
      /* ---- trap: k s l h o r c t1 t2 q */
      four: { k: 'x...x...x...x...', s: '....x.......x...', h: 'o.x.o.x.o.x.o.x.' }, fourb: { k: 'x...x...x...x.x.', s: '....x.......x..o', h: 'o.x.o.x.o.x.oxxo', o: '..............x.' }, dbl: { k: 'x..x..x.x..x..x.', s: '....X.......X...', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.' },
      hangK: { s: 'xxxxxxxx........', k: 'x...x...x...x.x.', h: 'xxxxxxxxx.x.x.x.' }, fill: { k: 'x...x...x.x.x.x.', s: '....X...x.xxXrXr', q: 'x...............' }, crash: { c: 'X...............|................|................|................' }, idle: { h: 'o...o...o...o...', k: 'x...............' }, load: { k: 'x...x...x...x...', h: '..o...o...o...o.' }, fan: { k: 'x.......x.......', h: 'o.o.o.o.o.o.o.o.' },
      brk: { k: 'X.x.......xx....|X.x.......x..x..', s: '....X..o.o..X..o|....X..o.o..X.xo', h: 'x.x.x.x.x.x.x.x.' }, brkD: { k: 'X.x...x...xx..x.|X.x..x....x..xx.', s: '....X..x.x..X..x|....X..x.x..X.xx', h: 'xoxoxoxoxoxoxoxo' },
      brk1: { k: 'X.x.......xx....', s: '....X..o.o..X..o', h: 'x.x.x.x.x.x.x.x.' }, brkD1: { k: 'X.x...x...xx..x.', s: '....X..x.x..X..x', h: 'xoxoxoxoxoxoxoxo' }, heavy: { k: 'X.....x.........|x..x......x..x..', s: '........X.......|........X.....oo', h: 'x.xxx.x.x.xxx.x.' }, heavyD: { k: 'X..x..x.....x.x.|x..x..x...x..x..', s: '...o....X..o...o|...o....X..o.ooo', h: 'xoxxxoxoxoxxxoro' }, one: { k: 'X...............|X.......X.......', c: 'X...............|........X.......' }, rollK: { s: 'o.o.o.o.oooooooo|xxxxxxxxXXXXXXXX', k: 'x...x...x...x...|x...x...x.x.x.x.' },
      /* ---- school: y keys, z bell, s stapler. perc: g guiro (the printer), x v w clicks */
      type: { y: 'o.oo..o.oo.o....|oo.o.oo.....o...' }, type2: { y: 'oxoo.oxo.oo.oxoo|oo.oxoo.o.......', z: '................|............x...' }, keys: { y: '..x...x.x.x.....|x.x.x.x.........|................|..x..x..x.x.x.x.' }, tick: { y: 'o...o...o...o...' },
      printer: { g: '................|................|................|........xxxxxxxx' }, clicks: { w: 'x..x..x.....x...', v: '......x...x.....' }, dots: { x: '........x...x...' },
      dialK: { k: '........X...X...', s: '........X...X...', c: '........X.......' }, dialB: '. . . . R! - R! -', dotsB: "A#6' . . . . . . .", bonkS: ". . . . . E5+Bb5'! . E5+Bb5'!", printE: { g: '................|xxxxxxxxxxxxxxxx' }, offs: "x'! x'! x'! x'! . . . .",
      offF: '. | . F4!> - - - . . . | . | . . . . . . . . | . | . Ab4!> - - - . . . | . | C4! - E4! - G4! - - .', boom: 'B! . . .', suck: '. . . y', riser: 'v | -',
    },
    tracks: {
      lead: { inst: 'nes', lp: 8500, vol: 4.5, pan: -0.12, rev: 0.12, dly: 0.16, mono: true, vel: 0.85, eq: [['hs', 2400, 0.7, -9]] },
      two: { inst: 'square', lp: 6500, vol: -4.5, pan: 0.5, rev: 0.12, dly: 0.14, mono: true, vel: 0.8, in: 0.15, eq: [['hs', 2200, 0.7, -9]] },
      super: { inst: 'sawlead', vol: -1.5, pan: 0.08, rev: 0.18, mono: true, vel: 0.85, in: 0.58, eq: [['hs', 2800, 0.7, -4], ['pk', 350, 0.9, -3]] },
      tone: { inst: 'nes', vol: -3, pan: 0.12, rev: 0.1, vel: 0.8, lp: 7000, eq: [['hs', 2600, 0.7, -5]] },
      arp: { inst: 'pulse', vol: -3, pan: 0.55, rev: 0.12, dly: 0.1, reg: ['B4', 'B5'], voices: 4, vel: 0.68, lp: 6500, in: 0.3, eq: [['hs', 2600, 0.7, -6]] },
      tri: { inst: 'tri', vol: -4, reg: 'B1', mono: true, vel: 0.85, out: 0.43 },
      growl: { inst: 'growl', vol: -3, reg: 'B1', mono: true, vel: 0.84, in: 0.44, pump: true, eq: [['pk', 280, 0.9, -2]] },
      saws: { inst: 'sawlead', vol: -2, pan: -0.45, rev: 0.18, reg: ['F#3', 'F#4'], voices: 3, vel: 0.75, in: 0.5, chorus: 0.5, pump: true, eq: [['hs', 2800, 0.7, -4], ['pk', 330, 0.9, -3]] },
      crew: { inst: 'chant', vol: -2, pan: -0.05, rev: 0.22, vel: 0.9 },
      kit: { inst: 'trap', vol: -1, rev: 0.05, vel: 0.85, mix: { h: -9, o: -9 }, eq: [['hs', 4500, 0.7, -5]] },
      bell: { inst: 'fmbell', vol: 0, pan: 0.2, rev: 0.3, dly: 0.2, vel: 0.8 },
      loveL: { inst: 'theremin', vol: 1, pan: -0.4, rev: 0.28, dly: 0.14, mono: true, legato: true, glide: 110, vel: 0.8 },
      loveR: { inst: 'theremin', vol: 0, pan: 0.4, rev: 0.28, dly: 0.14, mono: true, legato: true, glide: 110, vel: 0.8 },
      desk: { inst: 'school', vol: 0, pan: -0.42, rev: 0.12, vel: 0.78 },
      print: { inst: 'perc', vol: -4, pan: 0.5, rev: 0.12, vel: 0.75 },
      fx: { inst: 'orch', vol: -4, rev: 0.2, vel: 0.85 },
    },
    sections: {
      dial: { bars: 2, chords: 'dial', play: { tone: 'dial', desk: 'tick ~', kit: '~ dialK', tri: '~ dialB', saws: 'shriek', fx: '~ suck' }, vol: { tone: 5 } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1, -0.5] } }, play: { lead: 'hook', two: 'under', super: 'low', tone: 'bonk', arp: 'arpH*6 arp ~', tri: 'hop*3 hop1 hang', growl: 'hop*3 hop1 hang', saws: 'stab*7 stuck', kit: { 0: ['four*7 hangK', 'crash'], 0.5: ['four fourb four fourb four fourb four hangK', 'crash'], 0.8: ['dbl*7 hangK', 'crash'] }, bell: '~*7 chimeD', desk: { 0: 'type', 0.6: 'tick' }, print: { 0: 'clicks*7 ~', 0.6: '~' } } },
      A2: { bars: 8, key: 'D minor', chords: 'A2', play: { lead: 'hookD', two: 'underD', super: 'lowD', tone: 'bonkD', arp: 'arp', tri: 'hopB', growl: 'hopB', saws: 'stab2', kit: { 0: ['four fourb four fourb four fourb four fill', 'crash'], 0.8: ['dbl*7 fill', 'crash'] }, desk: { 0: 'type2', 0.6: 'tick' }, print: { 0: 'clicks', 0.6: '~' } } },
      popup: { bars: 8, key: 'D minor', chords: 'popup', play: { lead: 'okay', two: 'okayU', bell: 'pops', arp: 'arp', tri: 'hopB', growl: 'hopB', saws: 'stab', kit: { 0: 'four fourb', 0.5: ['brk*3 brk1 fill', 'crash'], 0.8: ['brkD*3 brkD1 fill', 'crash'] }, desk: { 0: 'type2', 0.6: 'tick' }, print: 'printer' }, vol: { bell: -1 } },
      modem: { bars: 8, key: 'D major', chords: 'modem', auto: { all: { vol: [2, 1] } }, play: { loveL: 'modL', loveR: 'modR', arp: { 0: 'bits' }, tri: 'slow', saws: { 0: '~' }, desk: 'keys', kit: 'idle*7 fan', print: 'dots', bell: '~*7 chimeB' }, vol: { arp: -3, tri: -2, bell: -4 } },
      install: { bars: 8, chords: 'install', auto: { all: { vol: [-2, 0.5] } }, play: { lead: 'bar', two: 'barL', tri: 'loadB*4 wait*3 loadB', growl: 'loadB*4 ~*3 loadB', kit: { 0: 'load*7 fill', 0.45: 'fourb*4 load*3 fill' }, saws: 'stab*4 ~*3 stab', arp: 'arpH*4 ~*3 arp', desk: 'type*2 tick*4', print: '~*4 dots*3 ~', bell: '~*4 dotsB*3 ~', fx: '~*6 riser' }, vol: { lead: -2.5 } },
      /* ---- round two */
      panic: { bars: 2, key: 'F minor', bpm: 172, chords: 'panic', play: { lead: 'panic', two: 'panic', growl: 'R^^! - - - R/ - - - | R! - - . R! - - .', tri: 'R^! - - - R/ - - - | R! - - . R! - - .', saws: { 0: 'panicS' }, crew: '. | G4! - - . Gb4! - - .', kit: 'one', fx: 'boom suck', print: 'printE' }, vol: { lead: -1 } },
      skull: { bars: 8, key: 'F minor', bpm: 172, chords: 'skull', play: { lead: 'skull', super: { 0: 'skullL' }, crew: 'skullL', growl: 'riff', tri: 'riff', saws: { 0: 'toggles' }, kit: { 0: 'heavy&crash', 0.65: 'heavyD&crash' }, arp: { 0.6: 'arpC' }, tone: '~*3 bonkS ~*4', desk: { 0: 'type', 0.6: 'tick' }, print: 'printer', fx: 'boom ~*7' }, vol: { crew: 1 } },
      F1: { bars: 8, key: 'F minor', bpm: 172, chords: 'F1', play: { lead: 'hookF', two: 'underF', super: { 0: 'lowF' }, tone: 'bonkF', arp: 'arp*7 ~', tri: 'hopB*3 hopB1 hang', growl: 'hopB*3 hopB1 hang', saws: { 0: 'stab2*7 stuck' }, kit: { 0: ['brk*3 brk1 hangK', 'crash'], 0.65: ['brkD*3 brkD1 hangK', 'crash'] }, bell: '~*7 chimeA', crew: '~*7 offs', desk: { 0: 'type2', 0.6: 'tick' }, print: { 0: 'clicks*7 ~', 0.6: '~' } } },
      safe: { bars: 8, key: 'G# minor', bpm: 172, chords: 'safe', auto: { all: { vol: [2, 0] }, lead: { lp: [1800, 7000] } }, play: { lead: 'safe', bell: 'fallen', tri: 'slow*3 slow1 hang', desk: 'keys', kit: 'fan*6 rollK', print: 'dots', arp: { 0: '~*2 bits*2 ~ bits*2 ~' }, saws: '~*7 stuck', tone: '~*7 chimeB', fx: '~*6 riser' }, vol: { arp: -4, tri: -2 } },
      re1: { bars: 4, key: 'B minor', bpm: 172, chords: 're1', play: { lead: 're1', two: 're1u', super: { 0: 're1l' }, arp: 'arp*3 ~', tri: 'hopB hopB1 hang', growl: 'hopB hopB1 hang', saws: { 0: 'stab2*3 stuck' }, kit: { 0: ['brk brk1 hangK', 'crash'], 0.65: ['brkD brkD1 hangK', 'crash'] }, bell: '~*3 chimeD', desk: { 0: 'type2', 0.6: 'tick' }, print: { 0: 'clicks*3 ~', 0.6: '~' } } },
      re2: { bars: 4, key: 'D minor', bpm: 172, chords: 're2', play: { lead: 're2', two: 're2u', super: { 0: 're2l' }, arp: 'arp*3 ~', tri: 'hopB hopB1 hang', growl: 'hopB hopB1 hang', saws: { 0: 'stab2*3 stuck' }, kit: { 0: ['brk brk1 hangK', 'crash'], 0.65: ['brkD brkD1 hangK', 'crash'] }, bell: '~*3 chimeF', desk: { 0: 'type2', 0.6: 'tick' }, print: { 0: 'clicks*3 ~', 0.6: '~' } } },
      F2: { bars: 8, key: 'F minor', bpm: 172, chords: 'F2', play: { lead: 'hookF2', two: 'underF2', super: { 0: 'lowF2' }, tone: 'bonkF', crew: 'offF', arp: 'arp', tri: 'hopB', growl: 'hopB', saws: { 0: 'stab2' }, kit: { 0: ['dbl*7 fill', 'crash'], 0.65: ['dbl*4 brkD brkD1 fill', 'crash'] }, desk: { 0: 'type2', 0.6: 'tick' }, print: { 0: 'clicks', 0.6: '~' }, fx: 'boom ~*7' } },
    },
    theme: { inst: 'square', vol: 1, tune: "B4@2 B4 F#5@3 E5 D5 | E5 B5@4 . . . | B4@2 B4 F#5@3 E5 D5 | C#5@2 A4@2 . . . ." },
    form: 'dial A A2 popup modem install panic skull F1 safe re1 re2 F2', loop: 'A', rounds: 'dial:A panic:skull', count: 'nes', voice: 'lead super loveL loveR',
    sting: {
      score: { q: 4, len: 1, play: [['nes', "x3':6 x5':7 x6':8 x8':9", -9, { reg: ['B4', 'B5'] }], ['fmbell', '. . . x6:8', -6, { reg: ['B4', 'B5'] }]] },
      combo: { q: 4, len: 2, play: [['nes', "5':9 b5':8 4':8 3':8 R:9 - - .", -6, { reg: 'B4', mono: 1 }], ['square', "x1' x2' x3' x4' x5' x6' x7' x8'", -9, { reg: ['B4', 'B5'] }], ['trap', 'k . . . c+k . . .', -5]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
