/* DR. MELTDOWN — "Do Not Shake". G minor and hotter, 132. Acid, a theremin, blown bottles, one rubber duck.
 *
 * The tune is the label on the bottle, sung by a theremin: short, short, LONG, and the long one wobbles and slides off.
 *   do not SHAAAKE   G G Eb~ D  |  (bubbles)  |  Ab Ab E~ Eb  |  (bubbles)  |  A A F E | Bb Bb Gb F | B G F#, C Ab G | C# A G#, POP
 * That is what a bubble does: every time a half step hotter and sooner than the last, 2 bars, 2, 1, 1, a half, a half, a half, until it bursts and
 * starts again at the bottom. On the word SHAKE somebody shakes something. "melt" goes the other way, a face sliding down the glass.
 * The bridge is the cork. The cork is a duck. The duck reads the label out very seriously, nobody else dares to move, and then the flask fills up:
 * its note climbs a half step a beat, like any bottle under a tap.
 * Round two: the glass is broken. C sharp minor, as far from home as one can get, at half speed, and there are three of her: three theremins read the same
 * label one bar apart, each more melted than the one before, and something in the bass reads it too. Then the reaction: A minor at 144, B flat minor
 * at 152, bang. The duck survives.
 *   0.0  acid, bubbles, theremin     0.16 a beat     0.32 bottles, claps     0.52 brass     0.64 sixteenths, a saw under the tune
 * Form: intro 2 | A 8 | A2 8 | melt 8 | C 8 | duck 4 | fuse 8, back to A (44) || crack 2 | pour 8 | pour2 8 | hot 8 | hotter 8 | bang 2, back to pour (34)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_chemistry = {
    name: 'Do Not Shake', bpm: 132, beats: 4, key: 'G minor', swing: 0.55, swingUnit: 16, space: 'tile', gain: 2.6,
    delay: { time: 0.75, fb: 0.3, lp: 3400, hp: 600 }, tone: [6000, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.3, rel: 0.1 },
    chords: {
      vat: 'Gm | %', A: 'Gm . Eb/G . | Gm | Abm . E/G# . | Abm | Am . F/A Am | Bbm . Gb/Bb Bbm | Bm@1 G/B@3 Cm@1 Ab/C@3 | C#m@1 A/C#@3 D7@4',
      A2: 'Gm@3 Eb/G@5 | Gm | Abm@3 E/G#@5 | Abm | Am@3 F/A@3 Am@2 | Bbm@3 Gb/Bb@3 Bbm@2 | Bm@1 G/B@3 Cm@1 Ab/C@3 | C#m@1 A/C#@3 D7@4',
      melt: 'Ebmaj7 | D7 | Gm | C9 | Cm7 | Ebm6 | Gm/D | D7b9',
      C: 'Gm7 | C7 | Gm7 | C7 | Gm7 | C7 | Eb7 | D7#9',
      duck: 'Gm . Eb/G . | Gm | Abm . E/G# . | Abm . D7 .', fuse: 'Gm | % | % | % | Gm/D | % | D7 | D7b9',
      crack: 'C#m | %', pour: 'C#m . A/C# . | C#m | C#m . A/C# . | G#7 | C#m . A/C# . | C#m | F#m6 | G#7', pour2: 'C#m . A/C# . | C#m/G# | C#m . A/C# . | G#7 | C#m . A/C# . | C#m/G# | C#m . A/C# . | E7',
      hot: 'Am@3 F/A@5 | Am | Bbm@3 Gb/Bb@5 | Bbm | Bm@3 G/B@3 Bm@2 | Cm@3 Ab/C@3 Cm@2 | C#m@1 A/C#@3 Dm@1 Bb/D@3 | Ebm@1 B/D#@3 F7@4', hotter: 'Bbm@3 Gb/Bb@5 | Bbm | Bm@3 G/B@5 | Bm | Cm@3 Ab/C@3 Cm@2 | C#m@3 A/C#@3 C#m@2 | Dm@1 Bb/D@3 Ebm@1 B/D#@3 | Em@1 C/E@3 F7@4', bang: 'G#7 | %',
    },
    pat: {
      /* ---- the label on the bottle: do not SHAAAKE. The second one is in a hurry: SHAKE comes an eighth early */
      whoop: 'G3 - - G5/ - - - . | .',
      hook: 'G4 . G4 . Eb5~ - - - | D5/ - - . . . . . | Ab4 . Ab4 . E5~ - - - | Eb5/ - - . . . . . | A4 . A4 . F5~ - E5/ - | Bb4 . Bb4 . Gb5~ - F5/ - | B4 G5/ - F#5/ C5 Ab5/ - G5/ | C#5 A5/ - G#5/ [D5 F#5 A5 C6]@2 . .',
      hook2: "G4 . G4 Eb5~ - - - - | D5/ - - C5 D5/ - Bb4 . | Ab4 . Ab4 E5~ - - - - | Eb5/ - - Db5 Eb5/ - B4 . | A4 . A4 F5~ - - E5/ - | Bb4 . Bb4 Gb5~ - - F5/ - | B4 G5/ - F#5/ C5 Ab5/ - G5/ | C#5 A5/ - G#5/ [D5 F#5 A5 C6]@2 D6 .",
      /* what rides along with it: attacks for a voice that has none */
      tap: "G4' . G4' . Eb5 . . . | D5 . . . . . . . | Ab4' . Ab4' . E5 . . . | Eb5 . . . . . . . | A4' . A4' . F5 . E5 . | Bb4' . Bb4' . Gb5 . F5 . | B4' G5 . F#5' C5' Ab5 . G5' | C#5' A5 . G#5' [D5 F#5 A5 C6]@2 . .",
      tap2: "G4' . G4' Eb5 . . . . | D5 . . C5' D5 . Bb4' . | Ab4' . Ab4' E5 . . . . | Eb5 . . Db5' Eb5 . B4' . | A4' . A4' F5 . . E5 . | Bb4' . Bb4' Gb5 . . F5 . | B4' G5 . F#5' C5' Ab5 . G5' | C#5' A5 . G#5' [D5 F#5 A5 C6]@2 D6' .",
      /* the bubble under it: slow, slow, quicker, pop */
      blub: ". | . . . . . . G4 . . Bb4 . Db5 . D5 G5! . | . | . . . . . . Ab4 . . B4 . D5 . Eb5 Ab5! . | . | . | . | .",
      blub2: ". | . . . . . . . . . . . . . . G5! . | . | . . . . . . . . . . . . . . Ab5! . | . . . . . . . . . . . . E5' . . . | . . . . . . . . . . . . F5' . . . | . | . . . . . . . . . . . . . . G5! .",
      /* ---- a face sliding down the glass */
      melt: 'Bb5 - - - G5/ - Eb5/ - | F#5/ - - - - - D5 - | G5 - - - D5/ - Bb4/ - | E5/ - - - - - C5 - | Eb5 - - - C5/ - G4/ - | Gb5/ - - - - - Eb5 - | D5 - Eb5 D5 C5/ - Bb4 - | A4 - C5/ - F#5/ - A5/ -',
      meltlow: '. | . . . . . . F#4 G4 A4 C5 . . . . . . | . | . . . . . . E4 G4 Bb4 C5 . . . . . . | . | . . . . . . Gb4 Ab4 A4 C5 . . . . . . | . | F#4 . . . A4 . . . C5 . . . Eb5 . . .',
      /* ---- the lab gets a groove, and she shouts the last word over it */
      funk: "G4 . Bb4 . C5 Db5 . C5 . Bb4 . G4 . . F4 . | G4' . . . . . . . . . . . . . D4 F4 | G4 . Bb4 . C5 Db5 . C5 . Bb4 . G4 . . E4 . | G4' . . . . . . . . . . . . . D4 F4 | G4 . Bb4 . C5 Db5 . C5 . Bb4 . G4 . . F4 . | G4' . . . . . . . . . . . . . . . | Eb5 . Db5 . Bb4 Bb4 . G4 . Bb4 . Db5 . . Eb5 . | F#5 . D5 . C5 A4 . F#4 . A4 . C5 . D5! . .",
      shout: '. | . . Eb5~ - - D5/ - . | . | . . G5~ - - E5/ - . | . | . . Bb5~ - - A5/ G5/ E5/ | . | . . . . . . . .',
      funkB: "x'! . . . . . . . . . . . . . . . | . . . . x' . . . . . . . . . . . | x'! . . . . . . . . . . . . . . . | . . . . x' . . x' . . . . . . . . | x'! . . . . . . . . . . . . . . . | . . . . x' . . . . . . . . . . . | x' . . . . . x' . . . x' . . . . . | x' . . . . . x' . . . x' . x'! . . .",
      /* ---- the cork reads it out. Nobody breathes; then everybody shakes */
      quack: "G4' . G4' . Eb5~ - - - | D5> - . . . . . . | Ab4' . Ab4' . E5~ - - - | Eb5> - . . . A4' A4' .", clink: '. | . . . . . . x6 . | . | . . . . . . . .',
      quack2: ". . . . G4'< . . . | . . . . . . Bb4'< Db4>'",
      /* ---- the flask fills up, one half step a beat */
      fill: 'G3 . G#3 . A3 . A#3 . | B3 . C4 . C#4 . D4 . | D#4 . E4 . F4 . F#4 . | G4 . G#4 . A4 . A#4 . | B4 B4 C5 C5 C#5 C#5 D5 D5 | D#5 D#5 E5 E5 F5 F5 F#5 F#5 | [G5 G5 G#5 G#5 A5 A5 A#5 A#5 B5 B5 C6 C6 C#6 C#6 D6 D6] | [D#6 D#6 E6 E6 F6 F6 F#6 F#6 D#6 E6 F6 F#6] . .',
      fillup: ". | . | . | . | B4' . C5' . C#5' . D5' . | D#5' . E5' . F5' . F#5' . | G5' G#5' A5' A#5' B5' C6' C#6' D6' | D#6' E6' F6' F#6' . . . .",
      kettle: 'G4@16 | Ab4/@16 | A4/@16 | Bb4/@16 | B4/@8 C5/@8 | C#5/@8 D5/@8 | D#5/@4 E5/@4 F5/@4 F#5/@4 | G5/@2 G#5/@2 A5/@2 Bb5/@2 B5/@2 C6/@2 C#6/@2 D6/@2',
      /* ---- round two. She pours: three of her, a bar apart, and the third one can hardly stand */
      spill: 'C#6 - - - - - - - | G#4/ - - - - - - -', spill2: '. . A5 - - - - - | C#4/ - - - - - - -', spill3: '. . . . E5 - - - | G#3/ - - - - - - -',
      face1: 'C#5 . C#5 . A5~ - - - | G#5/ - - . . . . . | C#5 . C#5 . A5~ - - - | G#5/ - - F#5/ D#5/ - - . | E5 . E5 . C#6~ - - - | G#5/ - - . . . . . | F#5 . F#5 . D#6~ - - - | C6/ - - A5/ G#5 - - .',
      face2: '. | G#4 . G#4 . E5~ - - - | D#5/ - . . . . . . | G#4 . G#4 . D#5~ - - - | C#5/ - . . . . . . | G#4 . G#4 . E5~ - - - | D#5/ - . . . . . . | G#4 . G#4 . D#5~ - - -',
      face3: '. | . | E4 . E4 . C#5~ - - - | C5/ - - . . . . . | E4 . E4 . C#5~ - - - | C#5/ - . . . . . . | F#4 . F#4 . D#5~ - - - | C5/ - . . . . . .',
      low: "C#3 . C#3 . A3 - - - | G#3/ - - . . . . . | C#3 . C#3 . A3 - - - | G#3/ - - F#3 D#3 - C3 - | C#3 . C#3 . A3 - - - | G#3/ - - . . . . . | C#3 . C#3 . A3 - - - | G#3/ - - F#3 E3 - . .",
      lowS: 'C#5 . C#5 . A5 - - - | G#5/ - - . . . . . | C#5 . C#5 . A5 - - - | G#5/ - - F#5 D#5 - C5 - | C#5 . C#5 . A5 - - - | G#5/ - - . . . . . | C#5 . C#5 . A5 - - - | G#5/ - - F#5 E5 - . .',
      wail: '. | . . . D#6 - - C#6/ - | - - . . A5/ - - - | G#5/ - - - F#5/ - - . | . | . . . D#6 - - C#6/ - | - - . . A5/ - - - | E5/ - G#5/ - B5/ - D6/ -',
      hot: 'A4 . A4 F5~ - - - - | E5/ - - D5 E5/ - C5 . | Bb4 . Bb4 Gb5~ - - - - | F5/ - - Eb5 F5/ - Db5 . | B4 . B4 G5~ - - F#5/ - | C5 . C5 Ab5~ - - G5/ - | C#5 A5/ - G#5/ D5 Bb5/ - A5/ | Eb5 B5/ - Bb5/ [F5 A5 C6 Eb6]@2 F6 .',
      hotter: 'Bb4 . Bb4 Gb5~ - - - - | F5/ - - Eb5 F5/ - Db5 . | B4 . B4 G5~ - - - - | F#5/ - - E5 F#5/ - D5 . | C5 . C5 Ab5~ - - G5/ - | C#5 . C#5 A5~ - - G#5/ - | D5 Bb5/ - A5/ Eb5 B5/ - Bb5/ | E5 C6/ - B5/ [F5 A5 C6 Eb6] [F5 A5 C6 Eb6] F6! .',
      aah: '. . . x@5 | x@3 . . . . . | . . . x@5 | x@3 . . . . . | . . . x@5 | . . . x@5 | . x@3 . x@3 | . x@3 x@4', aah2: 'x@8 | x@8', lowC: 'C#4 . C#4 . A4 - - - | G#4 - - . . . . . | C#4 . C#4 . A4 - - - | G#4 - - F#4 D#4 - C4 - | C#4 . C#4 . A4 - - - | G#4 - - . . . . . | C#4 . C#4 . A4 - - - | G#4 - - F#4 E4 - . .',
      yell: "x' . x' x!@5 | . . . . . . . . | x' . x' x!@5 | . . . . . . . . | x' . x' x!@5 | x' . x' x!@5 | x' x!@3 x' x!@3 | x' x!@3 x'! x'! x'! .", yellA: "x' . x' . x!@4 | . | x' . x' . x!@4 | . | x' . x' . x!@4 | x' . x' . x!@4 | x' x!@3 x' x!@3 | x' x!@3 x'! x'! x'! .",
      /* ---- squelch */
      twitch: "R! . . . . . . . R' . . . . . R^' . | R . R^' . R . s10v . R . s3 . s5/ s6 s5 .", acid: "R . R^' . R . s10v . R . s3 . s5/ s6 s5 .", acidb: "R . R^' . R . s10v . R^ . s10 . s6/ . s5 s3", steps: "R . R^' . R . R^' . R . R^' . R . R^' .", stepsb: "R . R^' . R . R^' . R . R^' . . . . .", acidA: "R . R^' . R . R^' R^' R . R^' . R . R^' nb'",
      squelch: "R R^' R s10v R . R^/ s10 R R^' s3 R s5/ s6 s5 s3", squelchb: "R R^' R s10v R . R^/ s10 R^ . s10 s6/ s5 . nb nb'", ooze: "R - - - . . R^' . s10v - . . R . s3/ .", oozeA: "R - - - . . R^' . R - . . R . R^' .", drip1: "R' . . . . . . . R' . . . . . R^' .", boil: "R R^' R R^' R R^' R R^' R R^' R R^' R R^' R R^'",
      floor: 'R . . . . . . . . . . R . . . .', floorb: 'R . . . . . . . R . . . . . . .', floor2: 'R - - . R - - . R - - . R - - .', drop: 'R!@16', deep: 'R - - - - - - . . . R . R - - .', drone: 'R - - - - - - - - - - - - - - -', gulp: 'R!@6 . . . . R . . 5v - R', gulpb: 'R!@6 . . . . R . . nb - nb',
      /* ---- bubbles: some of them never reach the top */
      fizz: "x1:4 . x3:3=5 . x2:4=6 . x5:4=4 . x3:4 . x6:5=4 x4:3=5 . x2:3=6 . x7:6=5", fizz2: "x1:5 x3:4 x5:4 x2:4 x4:5 x6:4 x3:4 x5:5 x7:5 x4:4 x6:4 x8:5 x5:4 x3:4 x6:5 x9:6=7", rush: '[x1:4 x2:4 x3:5 x4:5 x5:6 x6:6 x7:7 x8:7]@8 . . . . . . . . | .',
      shards: 'G#6! F6 D#6 C6 B5 G#5 F#5 D#5 [G#5? B5?] . D#6? . . . B5:3 . | . . . . . . . . G#6:3 . . . . . . .', gurgle: '. . x3+x5 . . . . . | . . . . . x4+x6 . .',
      hoot: ". . x' . . . x' . . . x' . . . x' x'?", hootb: ". . x' . . . x' . . . x' . . . . .", hoot2: ". . x' . . x' . . . . x' . x' . . .", breath: 'x:4 - - - . . . . | .', long: 'x:5@8',
      stabs: "x'! . . x' . . x' . . . . . . . . . | .", held: 'x@8',
      /* ---- beats. trap: k s l h o r c t1 t2 q */
      first: { k: 'x...............|x.....x...x.....', q: '........X.......|................' }, tick: { k: 'x.......x.o.....', r: '....x.......x..o', h: '..o...o...o...o.' }, four: { k: 'x...x...x...x...', l: '....x.......x...', h: 'o.x.o.x.o.x.o.xo' }, fourb: { k: 'x...x...x...x.x.', l: '....x.......x..o', h: 'o.x.o.x.o.x.o.x.', o: '..............x.' },
      pops: { q: '................|..............x.|................|..............x.|................|................|................|............X...' },
      popb: { k: 'x...x...x.......', l: '....x...........', h: 'o.x.o.x.o.......' }, rush1: { k: 'x...x...x...x...', s: '....X.......X...', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.' }, rushK: { k: 'x...x...x...x...|x...x...x..xx.x.', s: '....X.......X...|....X.......X.oo', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.' }, crash: { c: 'X...............|................|................|................' }, one: { c: 'X...............', k: 'X...............' },
      up2: { k: 'x...x...x...x...|x...x...x.......', s: '....x.......x...|x..xx.xx........', t1: '................|..........x.....', t2: '................|...........x....' },
      hush: { h: '..o...o...o...o.' }, lurch: { k: 'x.....x.......x.|x.....x...x.....', s: '........X.......|........X......o', h: 'x.x.x.x.x.x.x.xo', q: '................|............x...' }, fill8: { k: 'x...x...........', s: '....x...x.xxXxXX', t1: '..........x.....', t2: '............x.x.' },
      pourK: { k: 'X.........x...x.|x.....x...x.....', s: '........X.......|........X.....oo', h: 'x.xox.x.x.x3x.xo|x.xox.xrx.x.x...', o: '................|..............x.' }, pourB: { k: 'X..x......x...x.|x.....x...xx....', s: '........X.......|........X..o..oo', h: 'xoxoxoxrxoxox3xo|xoxoxrxoxoxoxrx.' }, roll2: { s: 'x..x..x.x..x..x.|x.xxx.xxxxxxxxxx', k: 'x...x...x...x...' },
      /* ---- the desk: p pencil notes everything down, t table, m the shaker on the word SHAKE, z done, r ruler */
      notes: { p: '..o.oox...o.ooxo|..o.oox.o.oox.r.', t: '....o.......o...' }, shake: { m: '........xoxoxoxo|x...............|........xoxoxoxo|x...............|........xoxoxoxo|........xoxoxoxo|..xoxo....xoxo..|..xoxo..........' }, shake2: { m: '......xoxoxoxoxo|x...............|......xoxoxoxoxo|x...............|......xoxoxoxoxo|......xoxoxoxoxo|..xoxo....xoxo..|..xoxo..........' },
      still: { p: 'x...o...x...o...|x...o...x...o...|x...o...x...o...|x...o...x...o...', z: '................|............x...|................|................' }, shiver: { m: '................|........xoxoxoxo|................|................' }, clock: { p: 'x...o...x...o...|x...o...x...o...|x...o...x...o...|x...o...x...o...|x.o.x.o.x.o.x.o.|x.o.x.o.x.o.x.o.|xoxoxoxoxoxoxoxo|rrrrrrrrrrrr....' },
      bits: { r: 'x.......o.......|................' }, ding: { z: '................|........x.......' }, drips: { q: '....o.........o.|..........o.....' },
      boom: 'B! . . .', gong: 'G! . . .', riser: 'v | - | - | -', suck: '. . . y', suck2: '. | . . . y',
    },
    tracks: {
      acid: { inst: 'acid', ivol: [2.5, 0], vol: -2.5, reg: 'G1', mono: true, glide: 60, vel: 0.78, ilp: [900, 7000], pump: true, eq: [['pk', 280, 0.9, -3]] },
      thm: { inst: 'theremin', vol: 1, pan: -0.06, rev: 0.24, dly: 0.12, mono: true, legato: true, glide: 95, vel: 0.85 },
      bub: { inst: 'pluck', vol: 0, pan: 0.1, rev: 0.1, dly: 0.1, vel: 0.76 },
      tube: { inst: 'xylo', vol: -1, pan: 0.34, rev: 0.18, dly: 0.24, oct: 1, vel: 0.78, eq: [['hs', 4000, 0.7, -2]] },
      fizz: { inst: 'pluck', vol: -7, pan: 0.4, rev: 0.22, dly: 0.24, reg: ['G4', 'G5'], voices: 4, vel: 0.6 },
      glass: { inst: 'fmbell', vol: -5, rel: 0.45, pan: 0.45, rev: 0.3, dly: 0.2, reg: ['G4', 'G5'], voices: 4, vel: 0.7 },
      kit: { inst: 'trap', vol: -0.5, rev: 0.05, vel: 0.84, mix: { h: -4, o: -4, k: -1 } },
      hoot: { inst: 'flute', vol: -1, pan: -0.45, rev: 0.16, reg: ['D4', 'D5'], voices: 3, vel: 0.62, in: 0.32, eq: [['pk', 500, 0.8, -2]] },
      floor: { inst: 'sub', vol: -8, reg: 'G1', mono: true, vel: 0.85, ivol: [-3, 0], pump: true },
      brass: { inst: 'stab', vol: -2, pan: 0.16, rev: 0.16, reg: ['F3', 'F4'], voices: 4, vel: 0.8, in: 0.5, eq: [['pk', 330, 0.9, -3]] },
      saw: { inst: 'sawlead', vol: -7, pan: 0.06, rev: 0.12, oct: -1, mono: true, legato: true, glide: 60, vel: 0.7, in: 0.62 },
      thm2: { inst: 'theremin', vol: -1, pan: -0.55, rev: 0.34, dly: 0.14, mono: true, legato: true, glide: 230, vel: 0.85, tune: -14 },
      thm3: { inst: 'theremin', vol: 0.5, pan: 0.55, rev: 0.42, dly: 0.16, mono: true, legato: true, glide: 420, vel: 0.85, tune: -30 },
      growl: { inst: 'growl', vol: 0, reg: 'G1', mono: true, glide: 120, vel: 0.86, pump: true, hp: 110, eq: [['pk', 280, 0.9, -3]] },
      choir: { inst: 'choir', vol: -7, rev: 0.3, reg: ['G3', 'E5'], voices: 3, vel: 0.8, legato: true, in: 0.6, eq: [['pk', 350, 0.9, -3]] },
      duck: { inst: 'kazoo', vol: 0, pan: -0.1, rev: 0.12, mono: true, vel: 0.8 },
      desk: { inst: 'school', vol: -1, pan: -0.4, rev: 0.12, vel: 0.74 },
      fx: { inst: 'orch', vol: -4, rev: 0.22, vel: 0.85 },
    },
    sections: {
      intro: { bars: 2, chords: 'vat', play: { thm3: 'whoop', tube: 'rush', acid: 'twitch', kit: 'first', duck: 'quack2', desk: 'notes', fizz: '~ fizz' }, vol: { thm3: 5, tube: -3 } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.2, -0.6] } }, play: { thm: 'hook', bub: 'tap', tube: 'blub', acid: { 0: 'oozeA ooze oozeA ooze oozeA*2 steps*2', 0.3: 'acidA acid acidA acidb acidA*2 steps stepsb' }, kit: { 0: 'tick&pops', 0.25: ['four fourb four fourb four fourb four popb', 'pops'], 0.7: ['rushK*3 rush1 popb', 'crash', 'pops'] }, hoot: 'hoot*7 hootb', floor: 'floor*7 floorb', brass: 'yellA', saw: 'tap', desk: { 0: 'notes&shake', 0.7: 'shake' } } },
      A2: { bars: 8, chords: 'A2', play: { thm: 'hook2', bub: 'tap2', tube: 'blub2', acid: { 0: 'oozeA ooze oozeA ooze oozeA*2 steps*2', 0.3: 'acidA acid acidA acidb acidA*2 steps*2', 0.64: 'boil squelch boil squelchb boil*2 steps*2' }, fizz: 'fizz2', kit: { 0: 'tick', 0.25: 'four fourb four fourb four fourb four fill8', 0.64: ['rushK*3 up2', 'crash'] }, hoot: 'hoot2', floor: 'floor2', brass: 'yell', saw: 'tap2', choir: { 0.72: 'aah' }, desk: { 0: 'shake2&notes', 0.64: 'shake2' } } },
      melt: { bars: 8, chords: 'melt', play: { thm: 'melt', bub: 'meltlow', acid: { 0: 'ooze', 0.6: 'acid' }, glass: 'gurgle', kit: ['lurch*3 ~ fill8', 'crash'], floor: 'deep', hoot: 'long', brass: "~*6 stabs", saw: null, desk: 'notes', fizz: 'fizz' } },
      C: { bars: 8, chords: 'C', play: { bub: 'funk', tube: 'funk', saw: 'funk', thm: 'shout', acid: { 0: 'acid acidb', 0.64: 'squelch squelchb' }, brass: 'funkB', kit: { 0: 'four*7 fill8', 0.64: ['rushK*3 up2', 'crash'] }, hoot: 'hoot2', floor: 'floor2', desk: 'notes', fizz: 'fizz' }, vol: { bub: 3, tube: -4 } },
      duck: { bars: 4, chords: 'duck', play: { duck: 'quack', glass: 'clink', desk: 'still&shiver', kit: 'hush', acid: 'drip1', hoot: '~ breath ~', fx: '~*3 suck' }, vol: { duck: 2, acid: -3 } },
      fuse: { bars: 8, chords: 'fuse', auto: { acid: { lp: [260, 5200] } }, play: { bub: 'fill', acid: 'drip1*4 boil*4', desk: 'clock', thm: 'kettle', floor: 'drone', fx: '~*4 riser', hoot: 'fillup', kit: '~*6 roll2' }, vol: { thm: -9, floor: -4, acid: -1, bub: 2 } },
      /* ---- round two */
      crack: { bars: 2, key: 'C# minor', chords: 'crack', auto: { all: { vol: [-1.5, -1.5] } }, play: { thm: 'spill', thm2: 'spill2', thm3: 'spill3', glass: 'shards', fx: 'boom&gong suck', kit: 'one ~', floor: 'drop ~', desk: 'bits' }, vol: { glass: 4 } },
      pour: { bars: 8, key: 'C# minor', chords: 'pour', play: { thm: 'face1', thm2: 'face2', thm3: 'face3', growl: 'gulp gulpb', floor: 'deep', kit: ['pourK*3 ~*2', '~*6 pourB', 'crash'], glass: 'gurgle', desk: 'drips', brass: '~*6 stabs', hoot: 'breath' }, vol: { thm: -1, desk: -3 } },
      pour2: { bars: 8, key: 'C# minor', chords: 'pour2', play: { growl: 'low', brass: 'low', saw: 'lowS', thm: 'wail', choir: 'lowC', kit: ['pourB*3 ~*2', '~*6 roll2', 'crash'], floor: 'deep', fizz: 'fizz2', glass: 'gurgle', desk: 'shake', fx: '~*7 suck' }, vol: { thm: -1, saw: 4, growl: 2 } },
      hot: { bars: 8, key: 'A minor', chords: 'hot', bpm: 144, auto: { all: { vol: [-1.2, -1] } }, play: { thm: 'hot', bub: 'hot', saw: 'hot', tube: 'blub2', acid: 'boil squelch boil squelchb boil*2 steps*2', kit: ['rushK', 'crash'], hoot: 'hoot', floor: 'floor2', brass: 'yell', choir: 'aah', desk: 'shake2' } },
      hotter: { bars: 8, key: 'Bb minor', chords: 'hotter', bpm: 152, auto: { all: { vol: [-1.2, -0.6] } }, play: { thm: 'hotter', bub: 'hotter', saw: 'hotter', thm3: 'hotter', acid: 'boil squelch boil squelchb boil*4', kit: ['rushK*3 roll2', 'crash'], hoot: { 0: 'hoot', 0.75: '~' }, floor: 'floor2', brass: 'yell', choir: 'aah', desk: 'shake2', fx: '~*4 riser' }, vol: { thm3: -5 } },
      bang: { bars: 2, key: 'C# minor', chords: 'bang', bpm: 126, play: { fx: 'boom&gong ~', glass: 'shards', kit: 'one ~', floor: 'drop ~', duck: 'quack2', desk: 'bits&ding' }, vol: { glass: 3, duck: 1 } },
    },
    theme: { inst: 'theremin', tune: "G4 . G4 . Eb5@4 | D5@3 .@5 | A4 . A4 . F5@4 | Eb5@3 .@5" },
    form: 'intro A A2 melt C duck fuse crack pour pour2 hot hotter bang', loop: 'A', rounds: 'intro:A crack:pour', count: 'xylo', voice: 'thm thm2 thm3 duck',
    sting: {
      score: { q: 4, len: 1, play: [['pluck', 'x3:6 x4:7 x5:7 x7:9', -3, { reg: ['G4', 'G5'] }], ['xylo', '. x5:6 . x7:8', -7, { reg: ['G5', 'G6'] }]] },
      /* the bubbles go up, she comes down: 5 b5 4 3 1, the way the strike falls in the title */
      combo: { q: 4, len: 2, play: [['pluck', 'x1:5 x2:5 x3:6 x4:6 x5:7 x6:7 x7:8 x8:9', -4, { reg: ['G4', 'G5'] }], ['theremin', '5:8 b5/:7 4/:7 3/:7 R/:9 - - .', -3, { reg: 'G4', mono: 1, glide: 50 }], ['stab', 'x:8 . . . x:9 - . .', -7, { reg: ['G3', 'G4'], voices: 4 }]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
