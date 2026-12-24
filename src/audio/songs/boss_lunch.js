/* THE LUNCH LADY — "Seconds". G blues, 126 written, 63 felt: a half-time shuffle with grease on it.
 *
 * Scoop, tip, SPLAT: a low G, a slide from Bb up to B, the flat fifth dripping down C, Bb, and the G on three, together with a dropped tray. That is how she
 * comes in, and it is the bass of everything. The tune (trombones, and a piano nobody has ever tuned, an octave higher) is the oldest rhyme in the cafeteria line,
 * only its speech rhythm:   you GET what you GET, and you DON'T get upSET
 *   D | G - F D F - C D | F - D C G!     then up a fourth for more:   Bb - G F Bb - G Bb | C - Bb G C!
 * The pot bubbles under everything, never twice the same way, and it boils faster as the fight heats up. In "hum" she forgets that you are there and hums her own
 * tune to it at half speed.
 * Round two, the pot boils over: a half step every two beats, G to D flat, and the meatloaf stands up. It sings the rhyme itself, a fourth higher and with the
 * shuffle at full speed, in the voice of a guitar that has been under a heat lamp since 1974, and the whole queue shouts it along. In "lid" somebody fetches the big lid.
 * It does not fit. Another whole step up, and then everything slides back down.
 *   0.0  tuba, kit, trays, trombones, piano, twang     0.2 guitars     0.35 chords, shouts     0.55 brass     0.7 growl
 * Form: splat 2 | A 12 | line 8 | A2 12 | hum 8, back to A (40) || boil 4 | S 12 | S2 12 | lid 4 | S3 12, back to S (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_lunch = {
    name: 'Seconds', bpm: 126, beats: 4, key: 'G minor', swing: 0.665, space: 'tile', gain: 0,
    delay: { time: 1, fb: 0.24, lp: 2200, hp: 400 }, tone: [4800, 19000], lift: 'kit:z',
    pump: { by: 'kit:k', depth: 0.24, rel: 0.12 },
    chords: {
      splat: 'G7',
      A: 'G7 | % | % | % | C7 | % | G7 | % | Eb7 | D7#9 | G7 | %',
      line: 'Cm7 | % | Gm7 | % | Ab7 | % | D7#9 | %',
      hum: 'Gm7 | % | Cm7 | % | Gm7 | D7b9 | Gm7 | %',
      boil: 'G7 . Ab7 . | A7 . Bb7 . | B7 . C7 . | Db7 . G7 .',
      S: 'C7 | % | % | % | F7 | % | C7 | % | Ab7 | G7#9 | C7 | %', lid: 'C7 | % | Db7 | A7#9', S3: 'D7 | % | % | % | G7 | % | D7 | % | Bb7 | A7#9 | D7 | D7 . Db7 .',
    },
    pat: {
      /* ---- the rhyme */
      rhyme: "G4! - F4 D4 F4! - C4 D4 | F4! - D4 C4 G3! - - - | . | . . . . . . . F4 | Bb4! - G4 F4 Bb4! - G4 Bb4 | C5! - Bb4 G4 C4! - - - | . | . . . . . . . D4 | G4! - Bb4 G4 Bb4! - G4 Eb4 | F#4! - A4 F#4 C5! - A4 F4 | G4! - - - - - . . | . . . . . . . D4",
      rhyme2: "G4! - F4 D4 F4! - [C4 D4] D4 | F4! - D4 C4 G3! - - - | . . . . . . G3 Bb3/ | B3! - G3> - . . . F4 | Bb4! - G4 F4 Bb4! - [G4 Bb4] Bb4 | C5! - Bb4 G4 C4! - . . | . . . . . . Bb3 C4 | Db4/ - C4 Bb3 G3 - . D4 | G4! - Bb4 G4 Bb4! - G4 Eb4 | F#4! - A4 F#4 C5! - A4 F4 | G4! - G4 - G3! - . . | . . . . . . . D4",
      stew: 'G3@4 Ab3@4 | A3@4 Bb3@4 | B3 - D#4 - C4 - E4 - | Db4 - F4 Ab4 G4 - B4 G4', pick: '. . . . . . . D4',
      /* ---- the meatloaf has been listening to this for fifty years and knows the words */
      loaf: 'C5! - Bb4 G4 Bb4! - F4 G4 | Bb4! - G4 F4 C4! - . . | . | . . . . . . . Bb4 | Eb5! - C5 Bb4 Eb5! - C5 Eb5 | F5! - Eb5 C5 F4! - . . | . | . . . . . . . G4 | C5! - Eb5 C5 Eb5! - C5 Ab4 | B4! - D5 B4 F5! - D5 Bb4 | C5! - . . . . . . | . . . . . . . G4',
      loaf2: 'C5! - Bb4 G4 Bb4! - [F4 G4] G4 | Bb4! - G4 F4 C4! - . . | . . . . . . C4 Eb4/ | E4! - C4> - . . . Bb4 | Eb5! - C5 Bb4 Eb5! - [C5 Eb5] Eb5 | F5! - Eb5 C5 F4! - . . | . . . . . . Eb4 F4 | Gb4/ - F4 Eb4 C4 - . G4 | C5! - Eb5 C5 Eb5! - C5 Ab4 | B4! - D5 B4 F5! - D5 Bb4 | C5! - C5 - C4! - . . | . . . . . . . G4',
      loafD: 'D5! - C5 A4 C5! - G4 A4 | C5! - A4 G4 D4! - . . | . | . . . . . . . C5 | F5! - D5 C5 F5! - D5 F5 | G5! - F5 D5 G4! - . . | . | . . . . . . . A4 | D5! - F5 D5 F5! - D5 Bb4 | C#5! - E5 C#5 G5! - E5 C5 | D5! - . . . . . . | . . . . . . . A4',
      queue: "x'! . x' x' x'! . x' x' | x'! . x' x' x'! . . . | . | . . . . . . . x' | x'! . x' x' x'! . x' x' | x'! . x' x' x'! . . . | . | . . . . . . . x' | x'! . x' x' x'! . x' x' | x'! . x' x' x'! . x' x' | x'! . . . . . . . | . . . . x'! . . .",
      /* ---- twang: a swamp, a fly, a ceiling fan */
      twang: ". | . | . . G4/ - Bb4 - G4 F4 | G4 - D4/ - - - . . | . | . | . . D5/ - - C5 Bb4 G4 | F4 - D4/ - - - . . | Eb4' . . Eb4' . . Eb4' . | F#4' . . F#4' . . F4/ - | . . G4/ - Bb4 - B4/ - | D5 - - Bb4 G4 - . .",
      twang2: ". | . . . . . . Bb4/ B4 | D5 - Bb4 G4 Bb4 - G4 F4 | G4 - D4/ - - - . . | . | . . . . . . Eb5/ E5 | G5 - F5 D5 F5 - D5 C5 | Bb4 - G4/ - - - . . | Eb4 G4 Bb4 Db5 Eb5 - Db5 Bb4 | C5 - A4 - F#4 - F4/ - | . . G4/ - Bb4 - B4/ - | D5 - - F5 G5! - . .",
      single: "C5' C5' . Bb4 . G4 . Eb4 | F4 . G4~ - - - . . | Bb4' Bb4' . G4 . F4 . D4 | Eb4 . D4~ - - - . . | Eb5' Eb5' . C5 . Ab4 . Gb4 | Ab4 . C5~ - - - . . | F5' F5' . D5 . C5 . A4 | F#4 - A4 - C5 - D5 -",
      file: "C4' C4' . Bb3 . G3 . Eb3 | F3 . G3 - - - . . | Bb3' Bb3' . G3 . F3 . D3 | Eb3 . D3 - - - . . | Eb4' Eb4' . C4 . Ab3 . Gb3 | Ab3 . C4 - - - . . | F4' F4' . D4 . C4 . A3 | F#3 - A3 - C4 - D4 -",
      twangC: ". | . | . . C5/ - Eb5 - C5 Bb4 | C5 - G4/ - - - . . | . | . | . . G5/ - - F5 Eb5 C5 | Bb4 - G4/ - - - . . | Ab4' . . Ab4' . . Ab4' . | B4' . . B4' . . Bb4/ - | . . C5/ - Eb5 - E5/ - | G5 - - Eb5 C5 - . .",
      twangC2: '. | . . . . . . Ab5/ A5 | C6 - Bb5 G5 Bb5 - G5 F5 | Eb5 - C5/ - - - . . | Ab4 C5 Eb5 Gb5 Ab5 - Gb5 Eb5 | F5 - D5 - B4 - Bb4/ - | . . C5/ - Eb5 - E5/ - | G5 - - Bb5 C6! - . .',
      twangD: '. | . . . . . . F5/ F#5 | A5 - F5 D5 F5 - D5 C5 | D5 - A4/ - - - . . | . | . . . . . . Bb5/ B5 | D6 - C6 A5 C6 - A5 G5 | F5 - D5/ - - - . . | Bb4 D5 F5 Ab5 Bb5 - Ab5 F5 | G5 - E5 - C#5 - C5/ - | . . D5/ - F5 - F#5/ - | A5 - Ab5 G5 F#5 F5 E5 Eb5',
      lick: ". | . . G5/ - - F5 Eb5 C5 | . | . . . . C#5 E5 G5 C6",
      /* she hums it to the pot */
      hum: "G4 - - - - - F4 D4 | F4 - - - - - C4 D4 | F4 - - - D4 - C4 - | G3 - - - - - . . | . . . . G4 - F4 D4 | F#4 - - - A4 - C5 - | Bb4 - - - G4 - F4 - | G4 - - - - - . .",
      /* ---- scoop, tip, splat */
      ladle: "R! - - . s3 s4/ - . | s6 s5/ - s3 R! - . .", ladleE: "R! - . R! - . R! -", ladleD: "R! - . R! - . 3/ -",
      drag: "R - - - - - - - | . . . . R - 5v - | R - - - - - - - | . . . . R - 5v - | R - - - - - - - | R - - - 5 - 3 - | R - - - - - - - | . . . . R - . .", climb: "R! . R R! . R R . ", lidb: "R! . . . . . . . | . . . . . . s3 s4/ | R! . . . . . . . | R! . R! . R! R! R! .", march: "R . 5v . R . 5v . | R . 5v . R R 5v nb",
      boogieD: "R R 3 R 5 R 6 5 | s10 6 5 6 5 3 R nb | R R 3 R 5 R 6 5 | s10 6 5 6 5 3 R nb | R R 3 R 5 R 6 5 | s10 6 5 6 5 3 R nb | R R 3 R 5 R 6 5 | R 3 5 s10 R^ 6 5 nb | R R 3 R 5 R 6 5 | R R 3 R 5 3 R nb | R! - - . s3 s4/ - . | R! - . . R! - . .",
      boogieA: "R R 3 R 5 R 6 5 | s10 6 5 6 5 3 R nb | R R 3 R 5 R 6 5 | s10 6 5 6 5 3 R nb | R R 3 R 5 R 6 5 | s10 6 5 6 5 3 R nb | R R 3 R 5 R 6 5 | R 3 5 s10 R^ 6 5 nb | R R 3 R 5 R 6 5 | R R 3 R 5 3 R nb | R! - - . s3 s4/ - . | s6 s5/ - s3 R! - R nb",
      /* stop time: the band says one word a bar and lets the rhyme do the rest */
      stopR: "R! . . . . . R! . | R! . . . . . . . | R! . . . . . R! . | R! . . . s3 s4/ - .", boogieZ: "R R 3 R 5 R 6 5 | s10 6 5 6 5 3 R nb | R R 3 R 5 R 6 5 | R 3 5 s10 R^ 6 5 nb | R R 3 R 5 R 6 5 | R R 3 R 5 3 R nb | R! - - . s3 s4/ - . | s6 s5/ - s3 R! - R nb", stopX: "x! . . . . . x! . | x! . . . . . . .", serveZ: "x! . . x' . . x' . | x! . . . x' x' . . | . | . . . . . . x' x' | x! . . x! . . x! . | x! . . x! . . x! . | x! - - - . . . . | .",
      chugS: "R! . R R! . R R . R | R! . R R . R R! . .",
      /* ---- the pot has opinions */
      pot: '. [q:3=4 . .] . . [. q:2=5 q:4=3] . . [q:3=5 . .] | . . [q:4=4 . q:2=4] . . . [. . q:3=5] .', potB: '[q:3=5 . q:4=4] . [. q:4=6 .] [q:2=4 . q:3=5] . [q:5=5 q:3=4 q:2=4] . [. . q:4=6]', potC: '[q:4=5 . q:5=5] [. q:4=6 .] [q:5=6 . q:3=6] [q:4=5 . .] [. q:4=6 q:5=4] [q:3=6 . q:4=6] [. q:5=7 .] [q:5=6 q:4=5 q:6=6]',
      /* ---- bar-room piano, never been tuned, never been asked */
      honk: "[x' x'? x'?] . [x' x'? x'?] . [x' x'? x'?] . [x' x'? x'?] .", honk2: ". x' . x' . x' . x'", honkL: ". . x' . . . x' . | . . x' . . x' x' .",
      /* ---- hot plates */
      serve: "x! . . x' . . x' . | x! . . . x' x' . . | . . . . . . . . | . . . . . . x' x' | x! . . x' . . x' . | x! . . . x' x' . . | . | . . . . . . x' x' | x! . . x! . . x! . | x! . . x! . . x! . | x! - - - . . . . | .", kick_: "x! . . x' . . x' .",
      shoutN: '. . . . x! . . .', dish: ". | . . . . x' . . . | . | . . . . x' . . . | . | . . . . x' . . . | . | . . . . x' . . . | . . . x' . . x' . | . . . x' . . x' . | x! . . . . . . . | . . . . x! . . .", dishZ: ". | . . . . x' . . . | . | . . . . x' . . . | . . . x' . . x' . | . . . x' . . x' . | x! . . . . . . . | . . . . x! . . .", grunt: ". . x' . . . x' . | . . x' . . . x' x'", rise: 'x:5@4 x:6@4 | x:6@4 x:7@4 | x:7@4 x:8@4 | x:8@4 x:9@4', seconds: ". . . . x'! x'! . . | . | . . . . x'! x'! . . | x'! . x'! . x'! x'! x'! .",
      /* ---- half-time shuffle, trays, spoons */
      half: { k: 'x..x...x|x..x.x..', s: '....X...', g: '.o.o.o.o|.o.o.o.,', h: 'x.xox.xo' }, half2: { k: 'x..x..xx|x..x.x.x', s: '....X...|....X..x', g: '.o.o.o.o', p: 'x.x.x.x.', e: 'x.x.x.x.' },
      halfFill: { k: 'x..x...x|x..x....', s: '....X...|....X.xx', t1: '........|.....x..', t3: '........|.......x', g: '.o.o.o.o', h: 'x.xox.xo|x.xo....' }, crash: { z: 'X.......|........|........|........' }, drop_: { k: 'X.......|....X...', s: '........|....X...' },
      full: { k: 'x..xx..x|x..xx.xx', s: '..X...X.|..X...X.', h: 'xoxoxoxo' }, full2: { k: 'x.xxx.xx|x.xxx.xx', s: '..X...X.|..X...Xx', r: 'x.xox.xo', w: 'x...x...' }, stopK: { k: 'X.....X.|X.......|X.....X.|X.......', s: 'X.....X.|X.......|X.....X.|X..xxxxX', p: '..x...x.' }, fullFill: { k: 'x..xx..x|x...x...', s: '..X...X.|..X.xxXX', h: 'xoxoxoxo|xoxo....', t2: '........|....x...', t3: '........|......xx' },
      marchK: { k: 'x...x...', s: 'o.xo.oxo|o.xo.xxx', h: '..x...x.' }, boilK: { k: 'x.x.x.x.|x.x.x.x.|xxxxxxxx|xxxx....', s: '....x...|..x...x.|x.x.x.x.|xxxxrrrr', t3: '......xx|........|........|........' }, lidK: { t3: 'x..x..x.|..x..x..|x..x..x.|........', t2: '..x..x..|x....x.x|..x..x..|........', p: '..x...x.|..x...x.|..x...x.|........', s: '........|........|........|x.x.xxXX', z: 'x.......|........|x.......|........' }, rattle: { L: 'x.oox.o.|xo.ox.oo|xooxo.ox|xooxxxxx' },
      tray: { L: '....X...|........|....X...|........' }, trayB: { L: '....x...' }, spoon: { p: '..x...x.|..x..xx.', t: 'o.......' }, scrapeS: { c: '......x.|........|..x.....|........' }, clank: { z: '........|........|........|......x.', r: '........|...x....|........|........' }, bell1: { B: 'X.......|........' }, trayS: { L: 'x.......|....X...', r: '....x...|........' }, pulse: { p: '..o...o.', k: 'o.......' }, opener: { k: 'X.......|....X...', s: '........|....X..x', z: 'X.......|....X...', h: 'x.xox.xo|x.xo....' }, chug8: 'R R R R R R R R', pickC: '. . . . . . . G4', pickD: '. . . . . . . A4', line_: { b: 'x...x...', s: '..x...x.|..x...xx' }, dab: { t: 'x.......|........|x.......|........' },
    },
    tracks: {
      tuba: { inst: 'tuba', vol: 1.5, reg: 'G1', mono: true, legato: true, glide: 130, vel: 0.84, rev: 0.05, push: 14, pump: true, eq: [['pk', 220, 0.8, -2]] },
      kit: { inst: 'rock', vol: 2, rev: 0.07, vel: 0.8, hum: { t: 5 } },
      pot: { inst: 'trap', vol: 11, pan: -0.45, rev: 0.34, dly: 0.1, vel: 0.6, ivol: [1, -2] },
      trays: { inst: 'school', vol: 0, pan: 0.36, rev: 0.22, vel: 0.78 },
      bone: { inst: 'trombone', vol: 4.5, pan: -0.1, rev: 0.16, vel: 0.82, legato: true, glide: 120, push: 20, harm: 0, eq: [['pk', 300, 0.8, -2]] },
      keysing: { inst: 'honky', vol: 1, pan: -0.18, rev: 0.12, oct: 1, vel: 0.74, eq: [['pk', 320, 0.8, -3]] },
      loaf: { inst: 'dist', vol: -1, pan: 0.04, rev: 0.12, oct: -1, mono: true, glide: 110, vel: 0.9, hp: 140, eq: [['pk', 3000, 1, -3]] },
      twang: { inst: 'surf', vol: 1, pan: 0.36, rev: 0.26, dly: 0.14, mono: true, glide: 140, vel: 0.78, push: 12 },
      gtr: { inst: 'power', vol: -4, reg: 'G1', mono: true, glide: 130, vel: 0.85, rev: 0.05, in: 0.18, push: 14, pump: true, hp: 120, eq: [['pk', 300, 0.9, -4], ['pk', 850, 0.8, -3]] },
      honky: { inst: 'honky', vol: -7, pan: -0.36, rev: 0.12, reg: ['G3', 'Bb4'], voices: 3, vel: 0.68, in: 0.32, eq: [['pk', 320, 0.8, -3]] },
      crew: { inst: 'chant', vol: -4, rev: 0.26, reg: ['G3', 'G4'], voices: 3, vel: 0.85, in: 0.32 },
      hum: { inst: 'choiroo', vol: -1, rev: 0.34, legato: true, glide: 140, vel: 0.7, push: 22 },
      brass: { inst: 'brass', vol: -4, pan: 0.14, rev: 0.18, reg: ['G3', 'D5'], voices: 4, vel: 0.8, in: 0.55, eq: [['pk', 320, 0.9, -3]] },
      plate: { inst: 'brass', vol: 3, pan: -0.06, rev: 0.16, legato: true, vel: 0.86, eq: [['pk', 320, 0.9, -3]] },
      growl: { inst: 'growl', vol: -5, reg: 'G1', mono: true, glide: 160, vel: 0.85, in: 0.68, pump: true, hp: 170, push: 10 },
    },
    sections: {
      splat: { bars: 2, chords: 'splat', play: { tuba: 'ladle', gtr: 'ladle', twang: 'ladle', kit: 'opener', pot: 'potB', trays: ['trayS', 'bell1'], bone: '~ pick', crew: '~ shoutN', honky: 'honkL' } },
      A: { bars: 12, chords: 'A', auto: { all: { vol: [-1, -0.6] } }, play: { tuba: 'ladle*4 ladleE ladleD ladle', kit: { 0: 'half*5 halfFill', 0.7: 'half2*5 halfFill' }, pot: { 0: 'pot', 0.55: 'potB', 0.8: 'potC' }, trays: 'tray&spoon', bone: 'rhyme', keysing: 'rhyme', twang: 'twang', gtr: 'ladle*4 ladleE ladleD ladle', honky: 'honkL', crew: 'dish', brass: 'serve', growl: 'ladle*4 ladleE ladleD ladle' } },
      line: { bars: 8, chords: 'line', play: { tuba: 'march', kit: 'marchK', pot: 'pot', trays: 'line_&clank', twang: 'single', keysing: { 0.6: 'single' }, bone: { 0: '~*7 pick', 0.4: 'file' }, honky: 'honk2', gtr: 'ladleE', crew: 'grunt', brass: ". | . . x! - - - . . | . | . . x! - - - . . | . | . . x! - - - . . | x! . . x' . . x' . | x! . . x! . . x! ." } },
      A2: { bars: 12, chords: 'A', play: { tuba: 'ladle*4 ladleE ladleD ladle', kit: { 0: 'half*5 halfFill', 0.6: 'half2*5 halfFill' }, pot: { 0: 'pot', 0.5: 'potB', 0.75: 'potC' }, trays: 'tray&spoon&clank', bone: 'rhyme2', keysing: 'rhyme2', twang: 'twang2', gtr: 'ladle*4 ladleE ladleD ladle', honky: { 0: 'honkL', 0.7: 'honk2' }, crew: 'dish', brass: 'serve', growl: 'ladle*4 ladleE ladleD ladle' } },
      hum: { bars: 8, chords: 'hum', vol: { tuba: -4, pot: 7 }, play: { hum: 'hum', tuba: 'drag', pot: 'potB', trays: 'scrapeS&dab', kit: 'pulse', twang: '. | . | . | . . . . . . G4? D5?/ | . | . | . | .', bone: '~*7 pick' } },
      /* ---- round two. It stood up */
      boil: { bars: 4, chords: 'boil', auto: { all: { vol: [-2, 1] }, pot: { vol: [3, 7] } }, play: { pot: 'potC', tuba: 'climb', growl: 'climb', gtr: 'chug8', kit: 'boilK', plate: 'stew', brass: 'rise', crew: 'kick_*3 shoutN', honky: 'honk2', trays: 'rattle', loaf: '~*3 pickC' } },
      S: { bars: 12, key: 'C minor', chords: 'S', play: { loaf: 'loaf', plate: 'loaf', crew: 'queue', tuba: 'boogieA', kit: { 0: 'full*5 fullFill', 0.7: 'full2*5 fullFill' }, pot: { 0: 'potB', 0.6: 'potC' }, trays: 'trayB&spoon', twang: 'twangC', gtr: 'chugS', honky: 'honk2', keysing: 'loaf', brass: { 0.75: 'serve' }, growl: 'boogieA' }, vol: { keysing: -1, crew: -5, honky: -2 } },
      S2: { bars: 12, key: 'C minor', chords: 'S', play: { loaf: 'loaf2', plate: 'loaf2', crew: 'queue', tuba: 'stopR boogieZ', kit: { 0: 'stopK full*3 fullFill', 0.5: 'stopK full2*3 fullFill' }, pot: 'potC', trays: '~*4 trayB&spoon&clank*2', twang: '~*4 twangC2', gtr: 'stopR chugS*4', honky: '~*4 honk2*8', keysing: 'loaf2', brass: 'stopX*2 serveZ', growl: 'stopR boogieZ' }, vol: { keysing: -1, crew: -5, honky: -2 } },
      lid: { bars: 4, key: 'C minor', chords: 'lid', play: { kit: 'lidK', trays: 'rattle&clank', pot: 'potC', crew: 'seconds', tuba: 'lidb', growl: 'lidb', gtr: 'lidb', twang: 'lick', loaf: '~*3 pickD' }, vol: { trays: 3, pot: 2 } },
      S3: { bars: 12, key: 'D minor', chords: 'S3', play: { loaf: 'loafD', plate: 'loafD', crew: 'queue', tuba: 'boogieD', kit: { 0: 'full2*5 fullFill' }, pot: 'potC', trays: 'trayB&spoon&clank', twang: 'twangD', gtr: 'chugS', honky: 'honk2', keysing: 'loafD', brass: { 0.6: 'serve' }, growl: 'boogieD' }, vol: { keysing: -1, crew: -5, honky: -2 } },
    },
    theme: { inst: 'surf', tune: "G4@2 F4 D4 F4@2 C4 D4 | F4@2 D4 C4 G3@2 . F4 | Bb4@2 G4 F4 Bb4@2 G4 Bb4 | C5@2 Bb4 G4 C4@3 ." },
    form: 'splat A line A2 hum boil S S2 lid S3', loop: 'A', rounds: 'splat:A boil:S', count: 'honky', voice: 'bone keysing twang hum loaf plate',
    sting: {
      score: { q: 4, len: 1, play: [['honky', 'x3:7 . x5:8 x6:9', -4, { reg: ['G4', 'A5'] }], ['trap', 'q . q! .', -4]] },
      combo: { q: 2, len: 2, play: [['trombone', '5:9 b5/:8 4/:8 3:8 R:9 - - .', -1, { reg: 'G3', mono: 1, glide: 70 }], ['honky', 'x1 x2 x3 x4 x5:9 . . .', -4, { reg: ['G4', 'A5'] }], ['stab', 'x:7 . . . x:9 - . .', -7, { reg: ['G3', 'G4'], voices: 4 }], ['school', '. . . . L! . . .', -5]] },
      loss: { q: 1, len: 4, roman: 'I . V7 .', play: [['trombone', '5 b5/ 4/ b3>', -2, { reg: 'G2', mono: 1 }], ['school', '. . . L!', -4]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
