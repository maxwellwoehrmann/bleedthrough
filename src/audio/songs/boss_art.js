/* MONA LEER — "No Flash Photography". B flat major, a waltz at 156. She smiles, and the smile keeps going.
 *
 * What is she SMI-ling? What is she SMI-ling? The tune is a mouth: every second bar it opens from the same low F, and every time it opens wider.
 *   F A F | Bb      F Bb F | D      F D F | E (too wide)      F E F | Gb (much too wide)      then it closes, politely
 * She comes in with the whole smile in two bars, on a harpsichord, A Bb C D Eb E over that F, and a musical saw that does not know when to stop.
 * "eyes" is the second tune, the one that never looks away. In "still" nobody moves: a guard walks past, one note slides up the wall, somebody takes a picture. A jump cut:
 * the waltz goes on as if nothing had happened, but everything hangs a half step higher (B).
 * Round two, the varnish is off. "square": the waltz is forced into a square frame, four even beats, B flat minor, and now it is hung on guitars. "cut": the same tune in
 * the same order, but every bar is played by somebody else, in another octave and another corner of the room, over a drum that counts two. "varnish": the waltz
 * again, in the minor, in boots, and once more a whole step up.
 *   0.0  harpsichord, plucked bass, brushes    0.12 oboe and squeezebox    0.35 string quartet
 *   0.5  brass, bass drum                      0.6 low bows    0.7 the brushes put on boots
 * Form: leer 4 | A 16 | eyes 16 | A2 16 | still 8 | A3 16, back to A (72) || crack 4 | square 16 (four beats) | cut 16 | varnish 16 | varnish2 16, back to square (64)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_art = {
    name: 'No Flash Photography', bpm: 156, beats: 3, key: 'Bb major', swing: 0.55, space: 'plate', gain: 5.4,
    delay: { time: 1, fb: 0.2, lp: 2600, hp: 500 }, tone: [6500, 19000], lift: 'kit:c',
    chords: {
      leer: 'Bbmaj9 | % | Gb7 | F7',
      A3: 'Bmaj9 | B6 | Emaj9 | F#9 | Bmaj9 | C#7 | F#7 | F#7b9 | Bmaj9 | C#m7 | F#7 | B6 | Abm7 | Eb7 | G7 | F#7@2 F7@1', crack: 'B7 | % | Gb7 | F7',
      sq: 'Bbm | % | Gbmaj9 | % | Bbm/Db | C7b9 | F7b9 | Gb7 | Bbm | Cm7b5 | F7 | Bbm | Gbmaj9 | D7 | Gb7 | F7',
      dark2: 'Cm | Abmaj9 | Fm9 | G7 | Cm | D7b9 | G7 | G7b9 | Cm | Dm7b5 | G7 | Cm | Abmaj9 | E7 | Ab7 | F7',
      A: 'Bbmaj9 | Bb6 | Ebmaj9 | F9 | Bbmaj9 | C7 | F7 | F7b9 | Bbmaj9 | Cm7 | F7 | Bb6 | Gm7 | D7 | Gb7 | Bb6',
      A2: 'Bbmaj9 | Bb6 | Ebmaj9 | F9 | Bbmaj9 | C7 | F7 | F7b9 | Bbmaj9 | Cm7 | F7 | Bb6 | Gm7 | D7 | Gb7 | F7',
      eyes: 'Gbmaj9 | Db/F | Ebm7 | Bbm/Db | Cm7b5 | F7 | Bbm | F7b9 | Gbmaj9 | Db/F | Ebm7 | Bbm/Db | Cm7b5 | Gb7 | F7sus4 | F7',
      still: 'Bb5 | % | % | % | B5 | % | F7b9 | %',
      dark: 'Bbm | Gbmaj9 | Ebm9 | F7 | Bbm | C7b9 | F7 | F7b9 | Bbm | Cm7b5 | F7 | Bbm | Gbmaj9 | D7 | Gb7 | F7',
      coda: 'Bbmaj9 | Bb6 | Ebmaj9 | F9 | Bbmaj9 | Gb7 | F7b9 | %',
    },
    pat: {
      /* ---- the smile */
      smile: 'F4 - A4 - F4 - | [Bb4 C5] Bb4 - - . . | F4 - Bb4 - F4 - | [D5 Eb5] D5 - - . . | F4 - D5 - F4 - | [E5 F5] E5 - - . . | F4 - E5 - F4 - | Gb5 - - - - . | F5 - - - Eb5 D5 | C5 - G4 - C5 - | Eb5 - - - D5 C5 | Bb4 - F4 - . . | D5 - - - C5 Bb4 | A4 - Bb4 - C5 - | Db5 - - - Bb4 Ab4 | Bb4 - - . . .',
      smile2: 'F4 - A4 - F4 - | [Bb4 C5] Bb4 - - D4 Eb4 | F4 - Bb4 - F4 - | [D5 Eb5] D5 - - F4 G4 | F4 - D5 - F4 - | [E5 F5] E5 - - C5 Bb4 | F4 - E5 - F4 - | Gb5 - - - - . | F5 - G5 F5 Eb5 D5 | C5 - G4 - C5 - | Eb5 - F5 Eb5 D5 C5 | Bb4 - F4 - . . | D5 - - Eb5 D5 Bb4 | A4 - C5 - F#5 - | Db5 - - Bb4 Gb4 Db5 | C5 - A4 - F4 -',
      smileB: 'D5 - - - C5 Bb4 | Eb5 - - - Eb5 - | C5 - - - Bb4 A4 | F4 - D4 - . . | Bb4 - - - A4 G4 | F#4 - G4 - A4 - | Bb4 - - - Gb4 E4 | F4 - - . . .',
      wide1: 'Gb4@2 Gb5/@4', wide2: 'G4@2 G5/@4', wide3: 'Ab4@2 Ab5/@4', wideQ: 'Gb4@3 Gb5/@5', leer2: 'Gb5 - - - - - | . . . . . .', oomL: '. . . . nb -', gong1: 'G', crackH: 'F#5! D#5 B4 A4 F#4 D#4 | F#4 A4 B4 D#5 F#5 A5 | Gb5! - Bb4 - Gb4 - | F4! . . . . .', crackG: ". | . . . . . . | Gb4 - - Gb5/ - - | F5/ - - . . .", crackR: 'R! - - - - - | . . . . . . | R! - - - - - | R! . . R! R! R!', crackK: { c: 'X.....|......|X.....|......', k: 'X.....|......|X.....|X..XXX', s: '......|......|......|...XXX' }, boom4: 'B! . . .', wide4: 'Bb4 - - - D5/ - | Bb5/ - - - - - | A5/ - - - - - | Gb5/ - - - . .', coda: 'F4 - A4 - F4 - | [Bb4 C5] Bb4 - - . . | F4 - Bb4 - F4 - | [D5 Eb5] D5 - - . . | F4 - D5 - F4 - | Bb5 - - - - . | . | . . . . F4 -', codaO: '. | Db5 - - - - . | C5 - - - A4 - | Gb4 - - - . .',
      /* the same mouth in the minor, and it does not close */
      grin: 'F4 - Ab4 - F4 - | [Bb4 C5] Bb4 - - . . | F4 - Bb4 - F4 - | [Eb5 F5] Eb5 - - . . | F4 - Db5 - F4 - | [E5 F5] E5 - - . . | F4 - E5 - F4 - | Gb5 - - - - . | F5 - - - Eb5 Db5 | C5 - Gb4 - C5 - | Eb5 - - - Db5 C5 | Bb4 - F4 - Bb4 - | Db5 - - - Bb4 Gb4 | A4 - C5 - F#5 - | Bb5 - - - Gb5 E5 | F5 - Eb5 - C5 -',
      /* the whole smile at once, and too far */
      leer: 'F4 A4 F4 Bb4 F4 C5 | F4 D5 F4 Eb5 F4 E5 | Gb5! - - - - - | . . . . . .', leerS: '. | . . . . . E5 | Gb5/ - - Bb5/ - - | B5/ - - - . .', leerP: ". | . | . | . . x' . x' .",
      smile3: 'F#4 - Bb4 - F#4 - | [B4 C#5] B4 - - Eb4 E4 | F#4 - B4 - F#4 - | [Eb5 E5] Eb5 - - F#4 Ab4 | F#4 - Eb5 - F#4 - | [F5 F#5] F5 - - C#5 B4 | F#4 - F5 - F#4 - | G5 - - - - . | F#5 - Ab5 F#5 E5 Eb5 | C#5 - Ab4 - C#5 - | E5 - F#5 E5 Eb5 C#5 | B4 - F#4 - . . | Eb5 - - E5 Eb5 B4 | Bb4 - C#5 - G5 - | D5 - - B4 G4 D5 | C#5 - A#4 - F4 -',
      grin2: 'G4 - Bb4 - G4 - | [C5 D5] C5 - - . . | G4 - C5 - G4 - | [F5 G5] F5 - - . . | G4 - Eb5 - G4 - | [F#5 G5] F#5 - - . . | G4 - F#5 - G4 - | Ab5 - - - - . | G5 - - - F5 Eb5 | D5 - Ab4 - D5 - | F5 - - - Eb5 D5 | C5 - G4 - C5 - | Eb5 - - - C5 Ab4 | B4 - D5 - Ab5 - | C6 - - - Ab5 F#5 | G5 - F5 - D5 -', sqm: "F4! Ab4 F4 Bb4 | Bb4! - . . | F4! Bb4 F4 Eb5 | Eb5! - . . | F4! Db5 F4 E5 | E5! - . E5 | F4! E5 F4 Gb5 | Gb5! - - . | F5! F5 Eb5 Db5 | C5! Gb4 C5 Db5 | Eb5! Eb5 Db5 C5 | Bb4! F4 . . | Db5! Db5 Bb4 Gb4 | A4! C5 F#5 A5 | Bb5! Gb5 E5 Db5 | F5! Eb5 C5 A4",
      sqmlow: "F3! Ab3 F3 Bb3 | Bb3! - . . | F3! Bb3 F3 Eb4 | Eb4! - . . | F3! Db4 F3 E4 | E4! - . E4 | F3! E4 F3 Gb4 | Gb4! - - . | F4! F4 Eb4 Db4 | C4! Gb3 C4 Db4 | Eb4! Eb4 Db4 C4 | Bb3! F3 . . | Db4! Db4 Bb3 Gb3 | A3! C4 F#4 A4 | Bb4! Gb4 E4 Db4 | F4! Eb4 C4 A3",
      sqfill: ". | [. Bb5] [Ab5 Bb5] [Db6 Bb5] [Ab5 F5] | . | [. Db6] [Bb5 Db6] [Eb6 Db6] [Bb5 Gb5] | . | [. E6] [Db6 E6] [F6 E6] [Db6 Bb5] | . | [. Gb6] [F6 Gb6] [E6 Eb6] [Db6 C6] | . | . | . | [. . ] [F5 Gb5] [Ab5 A5] [Bb5 C6] | . | . | . | .",
      sqR: "R! . R' R R' . R R' | R! . R' R . R' nb' nb'", sqG: "R! . R R . R R . | R! . R R . . . .", sqHalf: { k: 'X.....x...x.....|X..x..x...x...x.', s: '........X.......|........X.....oo', h: 'x...x...x...x...', c: 'X...............|................|................|................' }, sqBig: { k: 'X..x..x.x.x..x..|X..x..x.x.x.x.x.', s: '........X.......|........X...x.xx', r: 'x.x.x.x.x.x.x.x.', c: 'X...............|................|................|................' },
      sqRule: { r: 'x.......|....x...', s: '........|......x.' }, breaks: { w: 'X.....|...X..|X..X..|X.....' }, shards: 'G6! F#6 D#6 B5 A5 F#5 | D#5 B4 . A5? . D#6? | . . B5:3 . . . | . . . . . .', guard2: { k: 'x.....|...x..|x.....|...x..|x.....|...x..|......|......', r: '......|......|......|......|......|......|..x...|......', w: '......|......|......|......|......|......|......|X.....' },
      /* ---- the eyes: a second tune that never looks away */
      eyes: 'Bb4 - - - Db5 Gb5 | F5 - - - Eb5 Db5 | Gb4 - - - Bb4 Eb5 | Db5 - - - C5 Bb4 | Eb5 - C5 - Gb4 - | A4 - C5 - Eb5 - | Db5 - C5 - Bb4 - | A4 - - - . . | Bb4 - - - Db5 Gb5 | Ab5 - - - F5 Db5 | Gb5 - - - F5 Eb5 | Db5 - - - F5 Bb5 | Gb5 - Eb5 - C5 - | Bb4 - Db5 - E5 - | F5 - - - Eb5 - | C5 - A4 - . .',
      glance: ". . Bb4' . B4' . | . . Bb4' . B4' . | . . F4' . Gb4' . | . . F4' . Gb4' .",
      /* ---- still: one note, going up the wall */
      slide: 'F4@6 | Gb4/@6 | G4/@6 | Ab4/@6 | A4/@6 | Bb4/@3 B4/@3 | C5/@3 Db5/@3 | E5/@3 Gb5/@3', tapR: ". . . . . . | F4' . . . . . | . . . . . . | F4' . Gb4' . . . | . . . . . . | F4' . . Gb4' . . | . . . . . . | . . . . . .",
      /* ---- cubism, first view: one bar each, and the tune never stops. h harpsichord, o oboe, b brass, z pizzicato */
      c1h: "F4! - A4 - F4 - | . | . | [D6 Eb6] D6! - - . . | . | . | . | . | F6! - - - Eb6 D6 | . | . | . | D6! - - - C6 Bb5 | . | . | Bb5! - . . . .",
      c1o: ". | [Bb4 C5] Bb4! - - . . | . | . | . | . | F4! - E5 - F4 - | . | . | . | Eb5! - - - D5 C5 | . | . | . | Db5! - - - Bb4 Ab4 | Bb4! - . . . .",
      c1b: ". | . | F3! - Bb3 - F3 - | . | . | [E4 F4] E4! - - . . | . | . | . | C4! - G3 - C4 - | . | . | . | A3! - Bb3 - C4 - | . | Bb3! - . . . .",
      c1z: ". | . | . | . | F4! . D5! . F4 . | . | . | . | . | . | . | Bb4! . F4! . Bb3 . | . | . | . | Bb4! . . . . .",
      /* ---- cubism, second view: three into four */
      sq: "F4! A4 F4 Bb4 | Bb4! - . . | F4! Bb4 F4 D5 | D5! - . . | F4! D5 F4 E5 | E5! - . E5 | F4! E5 F4 Gb5 | Gb5! - . . | F5! F5 Eb5 D5 | C5! G4 C5 D5 | Eb5! Eb5 D5 C5 | Bb4! F4 . . | D5! D5 C5 Bb4 | A4! Bb4 C5 A4 | Db5! Db5 Bb4 Ab4 | A4! . C5! .",
      sqlow: "F3! A3 F3 Bb3 | Bb3! - . . | F3! Bb3 F3 D4 | D4! - . . | F3! D4 F3 E4 | E4! - . E4 | F3! E4 F3 Gb4 | Gb4! - . . | F4! F4 Eb4 D4 | C4! G3 C4 D4 | Eb4! Eb4 D4 C4 | Bb3! F3 . . | D4! D4 C4 Bb3 | A3! Bb3 C4 A3 | Db4! Db4 Bb3 Ab3 | A3! . C4! .",
      reply: ". | . . F5' G5' | . | . . A5' Bb5' | . | . . C6' Db6' | . | . Bb5' Db6' E6' | . | . | . | . . D6' C6' | . | . | . | .", sqB: "R! R . R | R! . 5v 5v", sqBE: "R! R . R | R! . R! .", four: "x'! x'? x' x'?",
      sqK: { k: 'x...|x.x.', s: '.x.x', h: 'xxxx' }, sqL: { k: 'x.x.|xxx.', s: '.X.X', r: 'xxxx' }, sqC: { c: 'X...|....|....|....' }, sqE: { k: 'x.x.|X.X.', s: '.x.x|X.X.', c: '....|X...' }, sqD: { D: 'X...|X.x.', d: '.x.x|.x.x' }, sqS: { r: 'x...|..x.', f: '....|....|....|...x' },
      hemi: "x'! . . . x' . | . . x'! . . . ",
      /* ---- waltz machinery */
      oom: 'R - - - - . | 5v - - - - . | R - - - - . | 5v - - - nb .', oomA: 'R - - - 5v - | R - - - n# - | R - - - 5v - | R - 3 - n# - | R - - - 5v - | R - 5 - nb - | R - - - n - | . | R - - - 5v - | R - 5 - nb - | R - - - 5v - | R - 3 - 5 - | R - - - 5v - | R - 5 - nb - | R - - - 5v - | R - 5v - nb -',
      oomB: 'R - - - 5 - | R - - - nb - | R - - - 5 - | R - - - nb - | R - 3 - 5 - | R - 5 - nb - | R - - - 5v - | R - 3 - nb - | R - - - 5 - | R - - - nb - | R - - - 5 - | R - - - nb - | R - 3 - 5 - | R - 5 - nb - | R - - - 5v - | R - 3 - nb -',
      stomp: 'R - . R R - | R - . R nb -', cutB: "R - . R' . R' | R - R - . . | R' R' . R - . | R' . . . . .", cutE: "R - . R' . R' | R - R - . . | . | R' . . . 5v .", still: 'R - - - - - | . | R - - - - - | .',
      pah: ". . x' . x' .", pah2: ". . x' . x' x'?", pahS: ". . x - x' .", sweep: 'x1 x2 x3 x4 x5 x4 | x3 x2 x3 x4 x5 x6', trill: 'x4 x5 x4 x5 x4 x5', hold: 'x | x', one: 'x@6', swell: 'x:4@6 | x:6@6', saw3: "x' x'? x'? x' x'? x'?", saw6: "[x' x'?] [x' x'?] [x' x'?] [x' x'?] [x' x'?] [x' x'?]",
      jabs: ". . . . . . | . . . . x' x'! | . . . . . . | x'! . . . . .", jabs2: "x'! . . x' . . | . . x' . . .",
      /* ---- brushes, then boots. jazz: b k g x h p r c t1-3 */
      brush: { b: 'x.....', k: 'o.....|......', p: '..x.x.', g: '.....o|......' }, brush2: { b: 'x..o..', k: 'x.....', x: '..x.x.', p: '..x.x.', g: '...o.o' },
      waltz: { k: 'x.....|x..x..', s: '..x.X.|..x.Xo', r: 'x.xxx.', c: 'x.....|......|......|......' }, boots: { k: 'x..x..|x..xx.', s: '..X.X.|..X.Xo', r: 'xxxxxx' }, boots2: { k: 'x.xx.x', s: '..X.X.|..X.Xx', r: 'xxxxxx', c: 'X.....|......|......|......' },
      cutK: { k: 'x...x.|..x...|x...x.|......', x: '..x...|x...x.|..x...|......', h: 'xoxoxo|xoxoxo|xoxoxo|x.....' }, cutL: { k: 'x...x.|..x...|x...x.|x.....', s: '..X...|X...X.|..X...|......', r: 'xoxoxo|xoxoxo|xoxoxo|......', c: 'X.....|......|......|x.....' }, cutD: { b: 'x.....|x..o..|x.....|x.....' }, waltz2: { k: 'x.....|x..x..', s: '..x.X.|..x.Xo', r: 'x.xxx.' }, waltz1: { k: 'x.....', s: '..x.X.', r: 'x.xxx.' }, brush1: { b: 'x.....', k: 'o.....', p: '..x.x.' }, boots1: { k: 'x..x..', s: '..X.X.', r: 'xxxxxx' }, fill: { s: 'X.xxXx', t1: '.x....', t2: '...x..', k: 'x.x.x.' }, last: { t1: 'x.....', t3: '..x...', s: '....X.' },
      /* ---- the gallery. school: f page, c chalk, r ruler, n snap, w whistle; orch: w whip, D taiko, b bass drum, G gong */
      charcoal: { c: 'o.....|...o..|......|....o.', f: '......|......|......|x.....' }, guard: { k: 'x.....|......|......|......', r: '......|......|...x..|......' }, look: { n: '..x.x.|......|..x.x.|......' }, snip: { r: 'x.....|...x..|.x....|....x.', f: '....x.|x.....|...x..|..x...' },
      drum1: { b: 'x.....' }, drum3: { b: 'x.....|x..o..' }, drum4: { D: 'X.....|X..x..', b: 'x..x..', d: '..x.x.|..x.xx' }, flash: { w: 'X.....|......|......|......|......|......|......|......' }, gong: 'G | . | . | .', suck: '. y', boom: 'B! . .',
    },
    tracks: {
      harpsi: { inst: 'harpsi', vol: 4, pan: -0.2, rev: 0.16, vel: 0.85, reg: ['F4', 'G5'], voices: 4 },
      bass: { inst: 'upright', vol: -2, reg: 'Bb1', mono: true, vel: 0.8, rev: 0.03 },
      pizz: { inst: 'pizz', vol: -4.5, pan: 0.3, rev: 0.16, reg: ['Bb3', 'Bb4'], voices: 3, vel: 0.62, eq: [['pk', 320, 0.8, -4], ['hs', 2600, 0.7, 4]] },
      oboe: { inst: 'oboe', vol: -1, pan: 0.12, rev: 0.22, dly: 0.05, mono: true, legato: true, vel: 0.75, in: 0.12, expr: 0.3 },
      box: { inst: 'accordion', vol: -12, pan: 0.36, rev: 0.16, reg: ['F3', 'F4'], voices: 3, vel: 0.62, in: 0.15, eq: [['pk', 350, 0.9, -4]] },
      grin: { inst: 'saw', vol: -3, pan: 0, rev: 0.4, dly: 0.15, mono: true, legato: true, glide: 420, vel: 0.8 },
      str: { inst: 'strings', vol: -10, pan: -0.3, rev: 0.26, reg: ['D4', 'F5'], voices: 3, vel: 0.65, legato: true, in: 0.33 },
      bows: { inst: 'spicc', vol: -2, pan: -0.12, rev: 0.12, reg: ['Bb2', 'D4'], voices: 3, vel: 0.72, in: 0.6, eq: [['pk', 300, 0.9, -4]] },
      brass: { inst: 'brass', vol: -3, pan: 0.14, rev: 0.2, reg: ['F3', 'F4'], voices: 4, vel: 0.8, in: 0.5, eq: [['pk', 330, 0.9, -4]] },
      frame: { inst: 'power', vol: -9, reg: 'Bb1', mono: true, vel: 0.85, rev: 0.04, hp: 90, eq: [['pk', 300, 0.9, -4]] },
      deep: { inst: 'growl', vol: -8, reg: 'Bb1', mono: true, vel: 0.85, hp: 60, eq: [['pk', 280, 0.9, -3]] },
      boots: { inst: 'rock', vol: -5, rev: 0.07, vel: 0.85 },
      kit: { inst: 'jazz', vol: 1, rev: 0.08, vel: 0.8, mix: { k: -3 } },
      big: { inst: 'orch', vol: -7, rev: 0.16, vel: 0.85, in: 0.5 },
      desk: { inst: 'school', vol: 0, pan: -0.42, rev: 0.16, vel: 0.72 },
      glass: { inst: 'fmbell', vol: -2, rel: 0.35, pan: 0.4, rev: 0.34, dly: 0.2, vel: 0.8 },
      room: { inst: 'orch', vol: -4, rev: 0.26, vel: 0.85 },
    },
    sections: {
      leer: { bars: 4, chords: 'leer', play: { harpsi: 'leer', oboe: '~*2 leer2', grin: 'leerS', bass: '~*3 oomL', pizz: 'leerP', box: 'leerP', kit: '~*3 brush1', room: 'gong1 ~*3', desk: 'charcoal' } },
      A: { bars: 16, chords: 'A', auto: { all: { vol: [-4, -2] } }, play: { harpsi: 'smile', bass: 'oomA', pizz: { 0: 'pah*7 ~ pah*8', 0.5: 'pah2*7 ~ pah2*8' }, oboe: 'smile', box: 'pah*7 ~ pah*8', str: 'one*7 ~ one*8', kit: { 0: 'brush*3 brush1 ~ brush*4', 0.4: 'brush2*7 ~ brush2*8', 0.7: 'waltz2*3 waltz1 ~ waltz2*4' }, big: 'drum3*3 drum1 ~ drum3*4', brass: '~*8 jabs*2', bows: 'saw3*7 ~ saw3*8', desk: 'charcoal' } },
      eyes: { bars: 16, chords: 'eyes', play: { oboe: 'eyes', grin: 'eyes', bass: 'oomB', pizz: 'glance', harpsi: 'sweep', box: 'swell', str: { 0.6: 'hold' }, kit: { 0: 'brush', 0.4: 'brush2', 0.7: 'waltz' }, big: 'drum3', bows: 'saw3', brass: 'jabs', desk: 'look' }, auto: { all: { vol: [-3.5, -1.5] }, pizz: { pan: [-0.8, 0.8] } }, vol: { harpsi: -8, str: -6, box: -5, oboe: 1.5, grin: -1 } },
      A2: { bars: 16, chords: 'A2', auto: { all: { vol: [-1.8, -1.4] } }, play: { oboe: 'smile2', harpsi: 'smile2', grin: '~*7 wide1 ~*8', bass: 'oomA', pizz: 'pah2*7 ~ pah2*8', box: 'pahS*7 ~ pahS*8', str: 'one*7 ~ one*8', kit: { 0: 'brush2*7 ~ brush2*8', 0.35: 'waltz2*3 waltz1 ~ waltz2*3 waltz1 fill', 0.75: 'boots*3 boots1 ~ boots*3 boots1 fill' }, big: { 0: 'drum3*3 drum1 ~ drum3*4', 0.75: 'drum4*3 drum1 ~ drum4*4' }, bows: 'saw3*7 ~ saw3*8', brass: 'jabs2*3 ~*2 jabs2*4', desk: 'charcoal' }, vol: { harpsi: -2 } },
      still: { bars: 8, chords: 'still', play: { grin: 'slide', harpsi: 'tapR', bass: 'still', desk: 'guard2', room: 'gong ~*4', str: '~*4 swell*2', box: '~*6 hold', kit: '~*7 last' }, auto: { all: { vol: [-5, 0] }, harpsi: { pan: [-0.7, 0.7] } }, vol: { grin: 1, str: -3 } },
      A3: { bars: 16, key: 'B major', chords: 'A3', auto: { all: { vol: [-1.8, -1.4] } }, play: { oboe: 'smile3', harpsi: 'smile3', grin: '~*7 wide2 ~*8', bass: 'oomA', pizz: 'pah2*7 ~ pah2*8', box: 'pahS*7 ~ pahS*8', str: 'one*7 ~ one*8', kit: { 0: 'brush2*7 ~ brush2*8', 0.35: 'waltz2*3 waltz1 ~ waltz2*3 waltz1 fill', 0.75: 'boots*3 boots1 ~ boots*3 boots1 fill' }, big: { 0: 'drum3*3 drum1 ~ drum3*4', 0.75: 'drum4*3 drum1 ~ drum4*4' }, bows: 'saw3*7 ~ saw3*8', brass: 'jabs2*3 ~*2 jabs2*4', desk: 'charcoal' }, vol: { harpsi: -2 } },
      /* ---- round two. Behind the rope, please */
      crack: { bars: 4, key: 'Bb minor', chords: 'crack', auto: { all: { vol: [-3, -3] } }, play: { room: ['breaks', 'boom ~*3'], glass: 'shards', harpsi: 'crackH', grin: 'crackG', frame: 'crackR', deep: 'crackR', boots: 'crackK', big: 'drum4' } },
      square: { bars: 16, beats: 4, key: 'Bb minor', chords: 'sq', auto: { all: { vol: [-3, -2.6] } }, play: { harpsi: 'sqm', brass: 'sqmlow', oboe: { 0.55: 'sqm' }, frame: 'sqG', deep: 'sqR', pizz: 'sqfill', boots: { 0: 'sqHalf', 0.7: 'sqBig' }, desk: 'sqRule', bows: { 0.6: 'four' }, grin: '~*7 wideQ ~*8', room: 'boom4 ~*15' }, vol: { harpsi: 2, brass: 1, pizz: 3 } },
      cut: { bars: 16, key: 'Bb major', chords: 'A', auto: { all: { vol: [-3, -1] }, harpsi: { pan: [-0.7, -0.7] }, oboe: { pan: [0.7, 0.7] }, brass: { pan: [0.35, 0.35] }, pizz: { pan: [-0.35, -0.35] } }, play: { harpsi: 'c1h', oboe: 'c1o', brass: { 0: 'c1b' }, box: 'c1b', pizz: 'c1z', grin: '~*7 wide1 ~*8', bass: 'cutB*3 cutE', kit: { 0: 'cutK', 0.5: 'cutL' }, desk: 'snip', bows: { 0.7: 'hemi' }, big: 'cutD', str: '~*14 swell', room: 'flash' }, vol: { brass: 2, box: 7, pizz: 6, oboe: 2, harpsi: 1.5, str: -2 } },
      varnish: { bars: 16, key: 'Bb minor', chords: 'dark', play: { harpsi: 'grin', oboe: 'grin', str: 'grin', grin: '~*7 wide1 ~*8', brass: { 0: 'jabs2', 0.7: 'grin' }, bass: 'stomp', pizz: 'pah2', box: 'pahS', kit: { 0: 'waltz', 0.4: 'boots', 0.75: 'boots2' }, big: 'drum4', bows: 'saw3', desk: 'snip', room: 'boom ~*15' }, auto: { all: { vol: [-3.4, -3] } }, vol: { str: 4, brass: -1, harpsi: 1 } },
      varnish2: { bars: 16, key: 'C minor', chords: 'dark2', play: { harpsi: 'grin2', oboe: 'grin2', str: 'grin2', grin: '~*7 wide3 ~*8', brass: { 0: 'jabs2', 0.6: 'grin2' }, bass: 'stomp', pizz: 'pah2', box: 'pahS', kit: { 0: 'waltz', 0.4: 'boots', 0.75: 'boots2' }, big: 'drum4', bows: 'saw3', desk: 'snip', room: 'boom ~*15' }, auto: { all: { vol: [-2.8, -2.2] } }, vol: { str: 4, brass: -1, harpsi: 1 } },
    },
    theme: { inst: 'oboe', tune: "[F4 A4 F4]@2 [Bb4@2 .]@2 | [F4 Bb4 F4]@2 [D5@2 .]@2 | [F4 D5 F4]@2 [E5@2 .]@2 | [F4 E5 F4]@2 Gb5@2" },
    form: 'leer A eyes A2 still A3 crack square cut varnish varnish2', loop: 'A', rounds: 'leer:A crack:square', count: 'harpsi', voice: 'harpsi oboe grin',
    sting: {
      score: { q: 2, len: 1, play: [['harpsi', 'x4:7 x5:7 x6:8 x7:9', -4, { reg: ['F4', 'G5'] }], ['pizz', 'x2:7 . x4:8 .', -5, { reg: ['G3', 'A4'] }]] },
      combo: { q: 2, len: 2, play: [['harpsi', '5:9 b5:9 4:9 3:9 R:9 . . .', 0, { reg: 'F4', mono: 1 }], ['pizz', 'x1 x2 x3 x4 x5:9 . . .', -6, { reg: ['F4', 'G5'] }], ['brass', 'x:7 . . . x:9 - . .', -7, { reg: ['A3', 'E5'], voices: 4 }], ['orch', 'D . . . D!+w . . .', -5]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
