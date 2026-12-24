/* COACH CARNAGE — "Give Me Another Lap". A minor at 168, and every lap is a half step higher. He is not tired. You are.
 *
 * A whistle, somebody drops a ball, and the whole band falls down the stairs with it: it bounces after 5, 4, 3, 2 and 1 sixteenths, which is exactly
 * one bar, and lands on the next one together. That is how he comes in, and how every lap ends.
 * The fight song says what he says, on a rhythm a whole gym can stamp, DUM, da DUM DUM:   GIVE me a-NO-ther LAAAP   A A C A | E   HEY HEY
 *   GIVE me a-NO-ther ONE   A A C D | C A   HEY HEY     I DON'T CARE if you're SICK   A C E G | F E C     THAT'S not HOW you RUN   D D F D | E (G# E)
 * The bridge is "state": he went to State in 86. The same song in D flat major, one trumpet, far away, in an empty hall with one ball in it, and for
 * eight bars it is beautiful. Then he blows the whistle. Sprints.
 * Round two, the windbreaker comes off: the bleachers have it now. C minor at half speed, stamping, a whole school singing the song in notes twice as long
 * while the brass throws the ball about underneath. Then two more laps, faster.
 *   0.0  drumline, trombones, tuba, a ball      0.2 kit     0.33 trumpets     0.42 xylophones     0.48 synth bass     0.58 punches     0.75 everybody
 * Form: whistle 2 | A 8 | bounce 4 | A2 8 | state 8 | sprints 4 | A3 8 | bounce2 4, back to A (44) || shirt 2 | stands 16 | lap5 8 | lap6 8 | bounce3 4, back to stands (36)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_gym = {
    name: 'Give Me Another Lap', bpm: 168, beats: 4, key: 'A minor', space: 'class', gain: 0,
    delay: { time: 0.5, fb: 0.18, lp: 3000, hp: 500 }, tone: [7000, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.22, rel: 0.09 },
    chords: {
      whistle: 'Am | %', A: 'Am | C | Am | F . G . | Am7 | F | Dm7 | E7',
      A2: 'Bbm | Db | Bbm | Gb . Ab . | Bbm7 | Gb | Ebm7 | F7', A3: 'Bm | D | Bm | G . A . | Bm7 | G | Em7 | F#7',
      A5: 'C#m | E | C#m | A . B . | C#m7 | A | F#m7 | Ab7', A6: 'Dm | F | Dm | Bb . C . | Dm7 | Bb | Gm7 | A7',
      bounce: 'Am | % | F7 | %', bounce2: 'Bm | % | E7 | %', bounce3: 'Dm | % | G7 | %', shirt: 'G7 | %',
      state: 'Db | Ab/C | Bbm | Gb | Db/F | Gb | Ab7sus4 | F#7', sprints: 'Bm | F#7 | Bm | F#7',
      stands: 'Cm | % | Eb | % | Cm | % | Ab | Bb | Cm7 | % | Ab | % | Fm7 | % | G7 | %',
    },
    pat: {
      /* ---- the fight song, five keys */
      lap1: "A4 - - A4 C5 - A4 - | E5 - - - . . . . | A4 - - A4 C5 - D5 - | C5 - A4 - . . . . | A4 - - C5 E5 - G5 - | F5 - - E5 C5 - . . | D5 - - D5 F5 - D5 - | E5 - - - . G#5' E5'! .",
      lap2: "Bb4 - - Bb4 Db5 - Bb4 - | F5 - - - . . . . | Bb4 - - Bb4 Db5 - Eb5 - | Db5 - Bb4 - . . Ab4' A4' | Bb4 - - Db5 F5 - Ab5 - | Gb5 - - F5 Db5 - . Bb4' | Eb5 - - Eb5 Gb5 - Eb5 - | F5 - - F5 A5 - C6! -",
      lap3: "B4 - - B4 D5 - B4 - | F#5 - - - . . . . | B4 - - B4 D5 - E5 - | D5 - B4 - . . A4' Bb4' | B4 - - D5 F#5 - A5 - | G5 - - F#5 D5 - . B4' | E5 - - E5 G5 - E5 - | F#5 - - F#5 Bb5 - C#6! -",
      lap5: "C#5 - - C#5 E5 - C#5 - | Ab5 - - - . . . . | C#5 - - C#5 E5 - F#5 - | E5 - C#5 - . . . . | C#5 - - E5 Ab5 - B5 - | A5 - - Ab5 E5 - . . | F#5 - - F#5 A5 - F#5 - | Ab5 - - - . C6' Ab5'! .",
      lap6: "D5 - - D5 F5 - D5 - | A5 - - - . . . . | D5 - - D5 F5 - G5 - | F5 - D5 - . . C5' Db5' | D5 - - F5 A5 - C6 - | Bb5 - - A5 F5 - . D5' | G5 - - G5 Bb5 - G5 - | A5 - - A5 Db6 - E6! -",
      lap3up: "B5 - - B5 D6 - B5 - | F#6 - - - . . . . | B5 - - B5 D6 - E6 - | D6 - B5 - . . A5' Bb5' | B5 - - D6 F#6 - A6 - | G6 - - F#6 D6 - . B5' | E6 - - E6 G6 - E6 - | F#6 - - F#6 Bb6 - C#7! -",
      lap6up: "D6 - - D6 F6 - D6 - | A6 - - - . . . . | D6 - - D6 F6 - G6 - | F6 - D6 - . . C6' Db6' | D6 - - F6 A6 - C7 - | Bb6 - - A6 F6 - . D6' | G6 - - G6 Bb6 - G6 - | A6 - - A6 Db7 - E7! -",
      hey: ". . . . x'! . x'! .", heys: ". | . . . . x'! . x'! . | . | . . . . x'! . x'! . | . | . . . . . . x'! . | . | . . . . . x'! x'! .",
      /* ---- the dropped ball: 5 4 3 2 1 1, and down */
      ball: "A4! - - . . C5 - . . D5 . . Eb5 . E5 G5 | A5! - - - . . . . . . . . . . . . | F4! - - . . A4 - . . C5 . . D5 . Eb5 E5 | F5! - - - . . . . . . . . . . . .",
      ball2: "B4! - - . . D5 - . . E5 . . F5 . F#5 A5 | B5! - - - . . . . . . . . . . . . | E4! - - . . G#4 - . . B4 . . C#5 . D5 D#5 | E5! - - - . . . . . . . . . . . .",
      ball3: "D5! - - . . F5 - . . G5 . . Ab5 . A5 C6 | D6! - - - . . . . . . . . . . . . | G4! - - . . B4 - . . D5 . . E5 . F5 F#5 | G5! - - - . . . . . . . . . . . .",
      ball0: "A4! - - . . C5 - . . D5 . . Eb5 . E5 G5 | A5! - - - . . . . . . . . . . . .", ballG: "G4! - - . . B4 - . . D5 . . E5 . F5 F#5 | G5! - - - - - - - - - - - . . . .",
      ballR: "R! - - . . R - . . R . . R . R R | R! - - - . . . . . . . . . . . .", ballX: ". | . . . . . . . . x'! . . . x'! . . .", land: "x'! . . . . . . . . . . . . . . . | .",
      /* ---- State, 1986 */
      state: 'F4 - - F4 Ab4 - F4 - | C5 - - - Bb4 - Ab4 - | F4 - - F4 Ab4 - Bb4 - | Ab4 - F4 - - - . . | F4 - - Ab4 C5 - Eb5 - | Db5 - - C5 Bb4 - Ab4 - | Bb4 - - Bb4 Db5 - Eb5 - | C#5 - - - - - . .',
      glee: 'x | x | x | x | x | x | x | x@5 . . .', alone: '. | . . . . . . . . . . Db6 - Bb5 - . . | . | . . . . . . . . Bb5 - Gb5 - . . . . | . | . . . . . . . . . . Db6 - Bb5 - . . | . | .',
      /* ---- there and back */
      there: "B4 C#5 D5 E5 F#5 E5 F#5 G5 A5 B5 C#6 D6 F#6! . . . | F#6 E6 D6 C#6 B5 A#5 G5 F#5 E5 D5 C#5 D5 A#4! . . . | B4 C#5 D5 E5 F#5 E5 F#5 G5 A5 B5 C#6 D6 F#6! . . . | F#6 . E6 F#6 . C#6 . E6 . A#5 . C#6 F#5! . . .",
      sprintB: "B4! . . . F#4 . . . B4 . . . D5! . . . | C#5! . . . A#4 . . . F#4 . . . A#4! . . . | B4! . . . F#4 . . . B4 . . . D5! . . . | F#5! . . . F#5! . . . F#5! . F#5! . F#5! . F#5! .",
      jogS: "R R R R R R R' . | R 5 3 R 5v R R' . | R R R R R R R' . | R! . R! . R! R! R! R!", brake: ". . . . . . . . . . . . E7'< . . . | . . . . . . . . . . . . D7'< . C7'< .", brakeS: ". . . . . . x'! .",
      go: "x'! . x'! . x'! x'! x'! x'!", squeak: ". . . . . . D7'< . . . . . . . . . | . . . . . . . . . . . C7'< . . . .", squeak2: ". . . . . . . . . . . . E7'< . . C7'< | . . . . . . . . . . . . C7'< . D7'< .",
      /* ---- the bleachers: every note twice as long, so that everybody can keep up */
      stands: 'C5@6 C5@2 | Eb5@4 C5@4 | G5@8 | G5@2 . . . . . . | C5@6 C5@2 | Eb5@4 F5@4 | Eb5@4 C5@4 | . | C5@6 Eb5@2 | G5@4 Bb5@4 | Ab5@6 G5@2 | Eb5@4 . . . . | F5@6 F5@2 | Ab5@4 F5@4 | G5@8 | G5@3 . B5!@3 .',
      throw: "R! - - . . s3 - . . s5 . . s6 . s7 s10 | R^! - - - . . . . R . . . R . . .", throwb: "R! - - . . 5 - . . R . . 3 . 5 6 | R^! - - - . . . . R . . . R . nb nb", throwc: "R! - - . . 5 - . . R . . 5 . R 5 | n! - - - . . . . n . . . R . 5 .",
      throwT: 'C4! - - . . Eb4 - . . F4 . . Gb4 . G4 Bb4 | C5! - - - . . . . . . . . . . . . | Eb4! - - . . Bb4 - . . Eb4 . . G4 . Bb4 C5 | Eb5! - - - . . . . . . . . . . . . | C4! - - . . Eb4 - . . F4 . . Gb4 . G4 Bb4 | C5! - - - . . . . . . . . . . . . | Ab4! - - . . Eb4 - . . Ab4 . . Eb4 . Ab4 Eb4 | Bb4! - - - . . . . . . . . . . . . | C4! - - . . Eb4 - . . F4 . . Gb4 . G4 Bb4 | C5! - - - . . . . . . . . . . . . | Ab4! - - . . Eb4 - . . Ab4 . . C5 . Eb5 F5 | Ab4! - - - . . . . . . . . . . . . | F4! - - . . C4 - . . F4 . . Ab4 . C5 D5 | F4! - - - . . . . . . . . . . . . | G4! - - . . D4 - . . G4 . . B4 . D5 E5 | G4! - - - . . . . . . . . . . . .',
      letsgo: ". | . . . . . x'! x'! .", echo: ". . . . . . . . | . . . . . . . . | . | . . . . G5' G5' G5' . | . | . | . | . . Bb4 C5 D5 - F5 - | . | . | . | . . . . C5' Eb5' Ab5' . | . | . | . | .",
      /* ---- feet */
      oom: "R . . 5v R . 5v .", oom2: "R . R' 5v . 5v R nb", run: "R R' R R' R R' 5v nb", run2: "R R 5v R R R 5v nb", long: 'R - - - - - 5v -',
      chop: ". x' . x' . x' . x'", punch: "x'! . . x' . . x' .", punch2: "x'! . . x' . . x' . | . . . . x'! . x'! .", hit: "x'! . . . . . . .",
      ladder: "x1 x2 x3 x4 x3 x2 x3 x4", ladder2: "x1 x2 x3 x4 x5 x4 x3 x2 x1 x2 x3 x4 x5 x6 x5 x4",
      /* ---- the drumline. orch: s snare, f rims, b bass drum, D d i tuned basses, t1 t2 t3 tenors, c cymbals */
      sticksS: { f: 'xoxoxoxoxoxoX...', b: 'x...x...x...X...' }, sticks: { f: 'x.oox.oox.oox.ox', b: 'o.......o.......' }, line: { s: 'X.ooX.oxoXo.X.oo|X.ooX.oxoXoxXoXo', b: 'x.......x.......' },
      line2: { s: 'X.ooX.oxoXo.X.oo|X.ooX.oxoXoxXXXX', b: 'x.....x.........', t1: '..xx............|......xx........', t2: '..............x.|..x..........x..', t3: '......x.........|............x...' },
      line3: { s: 'XooXooXoXooXoXXX|XooXooXoxoxoXXXX', D: 'x.....x.........', d: '............x.x.', t1: '....xx..........|....xx..........', t2: 'xx............xx|xx........xx....', c: 'X...............|........X.......' },
      ballD: { s: 'X....X...X..X.XX|X...............', D: 'x....x...x..x.xx|X...............', t1: '................|..xx..xx........', t2: '................|....xx..xx......', t3: '................|..........xxxx..', c: '................|X...............' },
      ballD0: { s: 'X....X...X..X.XX|X...r...r...rrrr', D: 'x....x...x..x.xx|X...............', c: '................|X...............' },
      roll: '[s:4 s:3 s:4 s:3 s:4 s:4 s:4 s:4] [s:5 s:4 s:5 s:4 s:5 s:5 s:5 s:5] [s:6 s:5 s:6 s:5 s:7 s:6 s:7 s:6] [s:8 s:7 s:8 s:7 s:9 s:8 s:9 s:9]', rollin: { s: '............oooo' },
      stopD: { s: 'XoXoXoXoXoXoX...', b: 'x...........X...' }, stamp: { D: 'X.......x.x.....|X.......x...x...', b: 'X...............|................', d: '................|............o.oo' }, stamp2: { D: 'X.......x.x.....|X.......x...x...', s: 'o.ooo.ooX.ooo.oo|o.ooo.ooX.ooXoXo', b: 'X...............|................' },
      /* ---- the kit under it, and people with hands */
      four: { k: 'x...x...x...x...', l: '....x.......x...' }, fourC: { k: 'x...x...x...x...', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.', c: 'X...............|................' }, fourE: { k: 'x...x...x...x...', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
      punk: { k: 'x.x...x.x.x...x.', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.', c: 'X...............|................|................|................' }, punkB: { k: 'x.x...x.x.x...x.', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
      ballK: { k: 'x....x...x..x.xx|x...x...x...x...', s: '................|....X.......X.xx', c: '................|X...............' }, stopK: { k: 'x.x.x.x.x.x.X...', h: 'xxxxxxxxxxxxx...', s: '............X...' },
      claps: { l: '................|........x...x...|................|........x...x...|................|............x...|................|..........x.x...' }, clapsB: { l: '................|........x...x...' }, fill: { s: 'X...X...X.X.XXXX', k: 'x...x...x...x...', t1: '..xx............', t2: '......xx........', t3: '..........x.....' },
      half: { k: 'X.....x...x.....|x.........x.x...', s: '........X.......', c: 'X...............|................|................|................' }, half2: { k: 'X.....x...x.....|x.........x.x...', s: '........X.......|........X.....xx', h: 'x...x...x...x...', c: 'X...............|................|................|................' }, half3: { k: 'X.....x...x.....|x.........x.x...|X.....x...x.....|x...x...x...x...', s: '........X.......|........X.....xx|........X.......|X...X...X.X.XXXX', h: 'x...x...x...x...|x...x...x...x...|x...x...x...x...|................', t1: '................|................|................|..xx............', t2: '................|................|................|......xx........', t3: '................|................|................|..........x.....', c: 'X...............|................|................|................' }, cheer: { l: 'x...x...x.x.x...|x.x.x.x.........' },
      /* ---- gym floor. school: b ball, w whistle, k knock, r clipboard, L locker, p pencil */
      dribble: { b: 'x...x...x...x...' }, dribble2: { b: 'x...x...x...x...|x...x...x....x.x', r: '................|............x...' }, drop: { b: 'X....x...x..o.oo|................' }, tweet: { w: 'X...............|................' }, tweet1: { w: 'X...............' }, tweetEnd: { w: 'X...X...........' }, locker: { L: 'X...............', r: '................|........x.......' },
      boom: 'B! . . .', gong: 'G . . .', suck: '. . . y',
    },
    tracks: {
      line: { inst: 'orch', vol: -3, rev: 0.1, vel: 0.8, mix: { b: -7, D: -8, d: -4, f: 4, c: -3 }, hp: 45 },
      bone: { inst: 'trombone', vol: 3, pan: -0.24, rev: 0.14, oct: -1, mono: true, vel: 0.85, eq: [['pk', 350, 0.9, -3]] },
      tpt: { inst: 'trumpet', vol: 3, pan: 0.12, rev: 0.16, mono: true, legato: true, vel: 0.85, eq: [['pk', 2900, 1, -3]] },
      tpt2: { inst: 'trumpet', vol: -4, pan: 0.42, rev: 0.18, harm: 1, legato: true, vel: 0.78, eq: [['pk', 2900, 1, -4]] },
      tuba: { inst: 'tuba', vol: 2, reg: 'A1', mono: true, vel: 0.82, gate: 0.85, out: 0.52, eq: [['pk', 250, 0.9, -2]] },
      crowd: { inst: 'chant', vol: -1, rev: 0.26, reg: ['A3', 'A4'], voices: 3, vel: 0.85 },
      sing: { inst: 'choir', vol: 1, rev: 0.34, legato: true, vel: 0.88, eq: [['pk', 350, 0.9, -3]] },
      solo: { inst: 'trumpet', vol: 0.5, pan: 0.05, rev: 0.55, dly: 0.12, mono: true, legato: true, vel: 0.46, expr: 0.3 },
      glee: { inst: 'choiroo', vol: -9, rev: 0.4, reg: ['F3', 'F4'], voices: 3, vel: 0.6, eq: [['pk', 350, 0.9, -3]] },
      floor: { inst: 'school', vol: 0, pan: 0.28, rev: 0.16, vel: 0.8 },
      shoe: { inst: 'whistle', vol: -8, pan: -0.4, rev: 0.22, vel: 0.7, hum: { t: 14 }, in: 0.15 },
      kit: { inst: 'rock', vol: -1, rev: 0.05, vel: 0.85, mix: { k: -2 }, in: 0.2 },
      bass: { inst: 'synbass', vol: -5, reg: 'A1', mono: true, vel: 0.85, in: 0.48, pump: true, eq: [['pk', 260, 0.9, -3]] },
      pit: { inst: 'xylo', vol: -8, pan: 0.4, rev: 0.14, reg: ['A5', 'A6'], voices: 4, vel: 0.7, in: 0.42 },
      stab: { inst: 'stab', vol: -5, pan: -0.3, rev: 0.14, reg: ['F3', 'G4'], voices: 3, vel: 0.8, in: 0.58, eq: [['pk', 330, 0.9, -3]] },
      growl: { inst: 'growl', vol: -3, reg: 'A1', mono: true, vel: 0.86, pump: true, hp: 120, eq: [['pk', 280, 0.9, -3]] },
      fx: { inst: 'orch', vol: -4, rev: 0.2, vel: 0.85 },
    },
    sections: {
      whistle: { bars: 2, chords: 'whistle', play: { floor: ['tweet', 'drop'], bone: 'ball0', tpt: 'ball0', tpt2: 'ball0', line: 'ballD0', kit: 'ballK', tuba: 'ballR', bass: 'ballR', crowd: 'ballX' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.2, -0.8] } }, play: { bone: 'lap1', tpt: 'lap1', tpt2: { 0.55: 'lap1' }, crowd: 'heys', tuba: 'oom', bass: 'run', line: { 0: 'sticks', 0.5: 'line', 0.7: 'line2' }, kit: ['fourC', 'claps'], pit: { 0: 'ladder', 0.8: '~' }, stab: 'chop', floor: 'dribble2', shoe: 'squeak' } },
      bounce: { bars: 4, chords: 'bounce', play: { bone: 'ball', tpt: 'ball', tpt2: { 0.5: 'ball' }, pit: 'ball', crowd: 'ballX', tuba: 'ballR', bass: 'ballR', line: 'ballD', kit: ['ballK', 'clapsB'], stab: 'land', floor: 'drop', shoe: 'squeak2' } },
      A2: { bars: 8, chords: 'A2', play: { bone: 'lap2', tpt: 'lap2', tpt2: 'lap2', crowd: 'heys', tuba: 'oom2', bass: 'run2', line: { 0: 'sticks', 0.3: 'line', 0.6: 'line2', 0.8: 'line3' }, kit: ['fourC*3 fourE fill', 'claps'], pit: { 0: 'ladder', 0.8: '~' }, stab: 'punch', floor: 'dribble2&locker', shoe: 'squeak2' } },
      state: { bars: 8, key: 'Db major', chords: 'state', auto: { all: { vol: [2.5, 2] } }, play: { solo: 'state', glee: 'glee', tuba: 'long', floor: ['drop*4', '~*7 tweetEnd'], shoe: 'alone', line: '~*6 rollin roll' }, vol: { tuba: -5, floor: -2, shoe: 1 } },
      sprints: { bars: 4, key: 'B minor', chords: 'sprints', play: { pit: 'there', bone: 'sprintB', tuba: 'jogS', bass: 'jogS', line: { 0: 'sticksS', 0.3: 'stopD' }, kit: 'stopK*3 fill', shoe: 'brake', floor: 'dribble', crowd: '~*3 go', stab: 'brakeS' }, vol: { pit: 6, shoe: 5 } },
      A3: { bars: 8, key: 'B minor', chords: 'A3', play: { bone: 'lap3', tpt: 'lap3', tpt2: 'lap3', crowd: 'heys', tuba: 'oom2', bass: 'run2', line: { 0: 'line', 0.4: 'line2', 0.7: 'line3' }, kit: { 0: ['fourC', 'claps'], 0.7: ['punk', 'claps'] }, pit: { 0: 'ladder', 0.7: 'lap3up' }, stab: 'punch2', floor: 'dribble', shoe: 'squeak' } },
      bounce2: { bars: 4, chords: 'bounce2', play: { bone: 'ball2', tpt: 'ball2', tpt2: { 0.5: 'ball2' }, pit: 'ball2', crowd: 'ballX', tuba: 'ballR', bass: 'ballR', line: 'ballD', kit: ['ballK', 'clapsB'], stab: 'land', floor: 'drop', shoe: 'squeak2' } },
      /* ---- round two */
      shirt: { bars: 2, key: 'C minor', chords: 'shirt', play: { floor: ['tweet', 'drop'], bone: 'ballG', tpt: 'ballG', tpt2: 'ballG', growl: 'ballR', line: 'ballD0', kit: 'ballK', fx: 'boom&gong suck', crowd: 'land' } },
      stands: { bars: 16, key: 'C minor', chords: 'stands', play: { sing: 'stands', tpt: { 0: 'echo', 0.62: 'stands' }, tpt2: 'echo', crowd: ['~*8 letsgo*4'], growl: 'throw throwb throw throwc throw throwb throwc throwb', bone: { 0: 'throwT' }, line: 'stamp*4 stamp2*4', kit: ['half*2 half2 half3', '~*8 cheer*4'], floor: 'drop', fx: 'boom ~*7 boom ~*6 suck' } },
      lap5: { bars: 8, key: 'C# minor', chords: 'A5', bpm: 174, play: { bone: 'lap5', tpt: 'lap5', tpt2: 'lap5', sing: { 0.6: 'lap5' }, crowd: 'heys', bass: 'run2', line: { 0: 'line2', 0.6: 'line3' }, kit: { 0: 'fourC*3 fourE fill', 0.6: 'punk punkB*3 fill' }, pit: { 0: 'ladder', 0.8: '~' }, stab: 'punch2', floor: 'dribble', shoe: 'squeak2', fx: 'boom ~*7' }, vol: { sing: -4 } },
      lap6: { bars: 8, key: 'D minor', chords: 'A6', bpm: 180, play: { bone: 'lap6', tpt: 'lap6', tpt2: 'lap6', sing: 'lap6', crowd: 'heys', bass: 'run2', line: { 0: 'line2', 0.6: 'line3' }, kit: 'punk punkB*3 fill', pit: { 0: 'ladder', 0.7: 'lap6up' }, stab: 'punch2', floor: 'dribble', shoe: 'squeak', fx: 'boom ~*7' }, vol: { sing: -4 } },
      bounce3: { bars: 4, chords: 'bounce3', bpm: 174, play: { bone: 'ball3', tpt: 'ball3', tpt2: 'ball3', pit: 'ball3', crowd: 'ballX', bass: 'ballR', growl: 'ballR', line: 'ballD', kit: ['ballK', 'clapsB'], stab: 'land', floor: ['drop', 'tweet ~*2'], shoe: 'squeak2' } },
    },
    theme: { inst: 'trumpet', vol: 0.5, tune: "A4@3 A4 C5@2 A4@2 | E5@4 . . . . | A4@3 A4 C5@2 D5@2 | C5@2 A4@2 . . . ." },
    form: 'whistle A bounce A2 state sprints A3 bounce2 shirt stands lap5 lap6 bounce3', loop: 'A', rounds: 'whistle:A shirt:stands', count: 'xylo', voice: 'bone tpt tpt2 sing solo',
    sting: {
      score: { q: 4, len: 1, play: [['xylo', 'x3:6 x4:7 x5:7 x7:9', -3, { reg: ['A4', 'A5'] }], ['orch', 's:5 s:6 s:7 t1:8', -7]] },
      combo: { q: 2, len: 2, play: [['trumpet', '5:9 b5:8 4:8 3:8 R:9 - - .', -3, { reg: 'A4', mono: 1 }], ['stab', 'x:7 . . . x:9 - . .', -7, { reg: ['A3', 'A4'], voices: 4 }], ['orch', 's s s s D!+c . . .', -5], ['chant', ". . . . x'! . x'! .", -5, { reg: ['A3', 'A4'], voices: 3 }]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
