/* CLASS — "Here". First period. C minor, 110, a shuffle with its hands in its pockets. Five to eight, still dark, still cold.
 *
 * The bass goes up the stairs that the tune of the game falls down (C Eb F Gb G) and comes down them again, and on the one beat where it rests, the radiator knocks.
 *   A    roll call. The teacher asks, a little less patient every time: a fourth, a fifth, a sixth, a seventh (G C, Ab Eb, G Eb, Ab Gb). Somebody says "here". The last one says nothing.
 *   A2   the third row hums the title tune, Eb c Eb c Eb . . G~ | Gb F Eb C, all of it, under its breath
 *   B    a yawn in E flat: one long note, and then it has to be put away somewhere
 *   A3   roll call, quicker. The answer to the fourth name is the tune again, and where its big strike belongs the ruler comes down. It stays unfinished, and that is why it stays in the ear
 *   hide everybody looks at his desk      run  somebody is late: the strike-through of the tune, ten strikes in a row, a beat and a half further each time, from the left ear to the right
 *   A4   everybody hums, and this time to the end. And after the last note, twenty-nine bars late: "here"
 * What the third row hums on depends on whose classroom it is (flavour).
 *   0.0  bass, pencils, radiator, the voices      0.12 rim and hat      0.3 electric piano, frost      0.45 snare and ride, bassoon, claps      0.6 strings, short      0.75 brass, timpani, long strings
 * Form: intro 2 | A 8 | A2 8 | B 8 | A3 8 | hide 8 | run 8 | B2 8 | A4 8 | turn 4, back to A (68 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.class = {
    name: 'Here', bpm: 110, beats: 4, key: 'C minor', swing: 0.63, space: 'class', gain: 6,
    delay: { time: 0.75, fb: 0.22, lp: 3000, hp: 500 }, tone: [9500, 20000], lift: 'kit:c',
    chords: {
      vamp: 'Cm7',
      A: 'Cm7 | % | Fm9 | % | Cm7 | % | Ab9 | G7b9',
      T: 'Cm | Cm/Bb | Ab6 | G7b9 | Cm | Fm7 | Ab9 . G7b9 . | Cm6',
      B: 'Ebmaj7 | Cm7 | Fm9 | Bb13 | Gm7 | C7b9 | Fm9 . Bb13 . | Ebmaj7 . G7b9 .',
      A3: 'Cm7 | % | Fm9 | G7b9 | Cm | Fm7 | G7b9 | %',
      hide: 'Cm | Cm(maj7)/B | Cm7/Bb | Am7b5 | Abmaj7 | Fm6 | G7 | %',
      run: 'Ab7 | G7 | Ab7 | G7 | Fm6 | Cm/G | D7 | G7b9',
      turn: 'Fm7 | G7b9 | Cm . Ab7 . | G7',
    },
    pat: {
      /* ---- the teacher. A question goes up */
      call: ". . G4 C5/ - - - . | . | . . Ab4 Eb5/ - - - . | . | . . G4 Eb5/~ - - - . | . | . . Ab4 Gb5/~ - - - - | - - . . . . . .",
      call3: ". . G4 C5/ - . . . | . . G4 Eb5/ - . . . | . . Ab4 F5/ - . . . | . . G4 F5/~ - - - . | . | . | . | . . . . Eb4 D4 C4> -",
      mumble: "C5 Bb4 C5 Ab4 . F4 Ab4 C5/ | B4 - Ab4 F4 . D4 F4 B4/ | . | .", tsk: '. | . | . | . | . . . . . . G4 C5/ | - . . . . . . . | . | .',
      /* ---- here */
      here: ". | . . Eb5' . . . . . | . | . . F5' . . . . . | . | . . G5' . . . . . | . | .", hereL: ". | . | . | . | . | . | . | . . G5'! . . . . .", here3: ". . . . . . Eb5' . | . . . . . . G5' . | . . . . . . Ab5' . | . | . | . | . | .",
      /* written a fourth low: this track is tuned up again, which makes the voices small */
      kid: ". | . . Bb4' . . . . . | . | . | . | . . D5' . . . . . | . | .", kid3: ". | . . . . . . D5' . | . | . | . | . | . | .", last: ". . . . . . C5' . | . | . . . . . . C5' . | . | . . . . C5' . . . | . . C5' . . . . . | . | . . D5'! . . . . .",
      /* ---- the third row */
      hum: "Eb5 C5? Eb5 C5? Eb5' . . G5/ | - - Gb5 F5 Eb5 C5' . . | Eb5 C5? Eb5 C5? Eb5' . . Ab5/ | - - G5 F5 D5 B4' . . | Eb5 C5? Eb5' G5/ - - Eb5 C5? | Eb5' Ab5/ - - Eb5 C5? Eb5' C6/ | - - Bb5 Ab5 Gb5 Eb5 D5 B4 | C5 - - - . . . .",
      hum3: ". | . | . | . | Eb5 C5? Eb5' G5/ - - Eb5 C5? | Eb5' Ab5/ - - Eb5 C5? Eb5' . | . | .",
      dare: ". | . | . | . . . . Eb5? C5? Eb5'? . | . | . . . . Eb5? C5? Eb5'? . | . | .",
      /* the X's again, on wood */
      row: "Eb5' . Eb5' . Eb5' . . G5' | . | Eb5' . Eb5' . Eb5' . . Ab5' | . | Eb5' . Eb5' G5' . . Eb5' . | Eb5' Ab5' . . Eb5' . Eb5' C6' | . . Bb5' Ab5' Gb5' Eb5' D5' B4' | C5' . . . . . . .",
      row3: ". | . | . | . | Eb5' . Eb5' G5' . . Eb5' . | Eb5' Ab5' . . Eb5' . Eb5' . | . | .",
      /* a third and a sixth under the tune, for the last time round */
      under: "C5 G4? C5 G4? C5' . . Eb5/ | - - Eb5 D5 C5 G4' . . | C5 Ab4? C5 Ab4? C5' . . F5/ | - - F5 D5 B4 G4' . . | C5 G4? C5' Eb5/ - - C5 G4? | C5' F5/ - - C5 Ab4? C5' Gb5/ | - - Gb5 Eb5 C5 Bb4 B4 F4 | Eb5 - - - . . . .",
      /* ---- the yawn */
      yawn: "G5/ - - - F5 Eb5 D5 Eb5 | Bb4 - - - - . . . | Ab5/ - - - G5 F5 E5 F5 | D5 - - - - . . . | Bb5/ - - - A5 G5 F#5 G5 | Db5 - - . E5 - G5 - | Ab5 - G5 F5 D5 - F5 - | Eb5 - - . B4' . D5' F5'",
      yawn2: "G5/ - - - F5 Eb5 D5 Eb5 | Bb4 - - - - . Bb4' D5' | Ab5/ - - - G5 F5 E5 F5 | D5 - - - - . D5' F5' | Bb5/ - - - A5 G5 F#5 G5 | Db5 - - . E5 - G5 - | C6/ - Bb5 Ab5 G5 F5 D5 F5 | Eb5 - - . B4' . D5' F5'",
      yawnlow: "Eb5/ - - - D5 C5 Bb4 C5 | G4 - - - - . . . | F5/ - - - Eb5 D5 C5 D5 | Bb4 - - - - . . . | G5/ - - - F5 Eb5 D5 Eb5 | Bb4 - - . C5 - C5 - | Ab5/ - G5 F5 Eb5 D5 Bb4 D5 | Bb4 - - . G4' . B4' D5'",
      /* behind it somebody goes nyah nyah, on tiptoe */
      tease: "Bb4' . Bb4' G4' C5' . Bb4' G4' | Bb4' . Bb4' G4' C5' . . . | C5' . C5' Ab4' D5' . C5' Ab4' | Bb4' . Bb4' F4' D5' . . . | D5' . D5' Bb4' F5' . D5' Bb4' | C5' . C5' G4' E5' . . . | C5' . C5' Ab4' D5' . D5' Bb4' | G4' . Bb4' . B4' . . .",
      /* ---- running: x o x STRIKE, x o x STRIKE, always a beat and a half further into the bar than the last one was */
      flee: "C5 Ab4 C5' Eb5/ - - C5 Ab4 | B4' D5/ - - B4 G4 B4' F5/ | - - C5 Ab4 C5' Gb5/ - - | B4 G4 B4' F5/ - - D5 B4 | D5' Ab5/ - - D5 C5 D5' Ab5/ | - - Eb5 C5 Eb5' G5/ - - | F#5 D5 F#5' A5/ - - F#5 D5 | F5' B5/! - - D6' B5' Ab5' F5'",
      fleeX: "C5' . C5' Eb5' . . C5' . | B4' D5' . . B4' . B4' F5' | . . C5' . C5' Gb5' . . | B4' . B4' F5' . . D5' . | D5' Ab5' . . D5' . D5' Ab5' | . . Eb5' . Eb5' G5' . . | F#5' . F#5' A5' . . F#5' . | F5' B5' . . D6' B5' Ab5' F5'",
      /* ---- bass: up the stairs, down the stairs */
      walkin: "C2 - Eb2' . F2' Gb2 G2 . | . Bb2 G2' . F2' . Eb2 B1", stay: "C2 - Eb2' . F2' Gb2 G2 . | . Bb2 G2' . F2' . . .",
      walk: "C2 - Eb2' . F2' Gb2 G2 . | . Bb2 G2' . F2' . Eb2 E2 | F2 - Ab2' . Bb2' B2 C3 . | . Eb3 C3' . Bb2' . Ab2 B1 | C2 - Eb2' . F2' Gb2 G2 . | . Bb2 G2' . F2' . Eb2 A2 | Ab2 - Gb2' . Eb2' . C2 . | G1 - - . . . . B1",
      walk3: "C2 - Eb2' . F2' Gb2 G2 . | . Bb2 G2' . F2' . Eb2 E2 | F2 - Ab2' . Bb2' B2 C3 . | B1 - D2' . F2' . G2 . | C2 - Eb2 - G2 - E2 - | F2 - C2 - Eb2 - . . | . | G1? - - . . . . .",
      stairs: "C2' . C2' . C2' . . Bb1 | - - G2 - Eb2 - A1 - | Ab1' . Ab1' . Ab1' . . G1 | - - D2 - F2 - B1 - | C2 - Eb2 - G2 - E2 - | F2 - C2 - Eb2 - G2 - | Ab2 - Eb2 - G2 - B1 - | C2 - . . . . G1 B1",
      sofa: "Eb2 - - - Bb1 - D2 - | C2 - - - G2 - E2 - | F2 - - - C2 - E2 - | Bb1 - - - F2 - F#2 - | G2 - - - D2 - B1 - | C2 - - - E2 - G2 - | F2 - C2 - Bb1 - D2 - | Eb2 - Bb1 - G1 - B1 -",
      tip: "C2 - - . . . . . | B1 - - . . . G2' . | Bb1 - - . . . . . | A1 - - . . . Eb2' . | Ab1 - - . . . . . | F2 - - . . . C2' . | G1 - - . . . . . | G1' . G1' . G1' G1' G1' G1'",
      dash: "R R^' R R^' R R^' 5 nb", turnb: "F2 - Ab2' . C3' . Ab2 . | G2 - F2' . D2' . B1 . | C2' . C2' . Ab1' . Ab1' . | G1 - - . . . . B1",
      /* ---- chords */
      charl: "x' . . x' . . . . | . . . x' . . x' .", soft: "x - - - - - . . | . . x' . . x' . .", hits: "x' . x' . x' . . x | - . . . . . x' . | x' . x' . x' . . x | - . . . . . x' . | . x' . x' . . . x' | . x' . . . x' . x | - . . . x' . . . | x' . . . . . . .",
      ice: ". . . . . . . . | . . . . . x5:4 . x6:3 | . . . . . . . . | . . . . x7:4 . . .", sun: 'x1:4 x2:3 x3:4 x4:3 x5:5 x4:3 x3:4 x2:3', drip: '. . . . . . . x6:4 | . . . x5:3 . . . .', hold: 'x', oct: "x1' x3' x2' x3' x1' x3' x2' x3'", oct2: "x3' x2' x1' x2' x3' x2' x1' x2'",
      ans: ". | . . x'! . . . . . | . | . . x'! . . . . . | . | . . x'! . . . . . | x@8 | .", str: ". . . . . . . x! | - . . . . . . . | . . . . . . . x! | - . . . . . . . | . . . x! - . . . | . x! - . . . . x! | - - . . . . . . | x'! . . . . . . .", strike10: ". . . x! . . . . | . x! . . . . . x! | . . . . . x! . . | . . . x! . . . . | . x! . . . . . x! | . . . . . x! . . | . . . x! . . . . | . x! - . . . . .",
      /* ---- the room */
      pencil: { p: 'x.xoo.xo|x.xoo.x.', t: '......o.' }, pencil2: { p: 'x.xoo.xo|x.xoxoxo', t: '..o...o.', y: '........|.......o' }, scratch: { p: 'x.o.x.o.', c: '........|...o....' }, listen: { p: 'x.xoo.xo|x.xoo...', n: '........|......x.' }, listen2: { p: 'x.xoo.xo|x.xoo.xo|x.xoo.xo|x.......', n: '........' },
      roll3: { p: 'x.xoo.xo|x.xoo.x.|x.xoo.xo|x.xoo.x.|x.xoo.xo|x.xo....|........|........', t: '......o.|......o.|......o.|......o.|......o.|........|........|........', r: '........|........|........|........|........|........|X.......|........' },
      tiptoe: { p: 'o.......|....o...', c: '........|........|........|......o.' }, clockT: { t: 'o...o...' }, race: { p: 'x.xoo.xo|xo.x.oxo', y: '........|......rr' }, feet: { t: 'xoxoxoxo', k: 'o...o...' }, door: { L: '........|........|........|........|........|........|........|......X.' }, three: { k: '........|........|....oxX.|........', p: 'x.xoo.xo|x.xoo.xo|x.......|........' },
      pipe: ". | b:6 . . b:3 . . . . | . | b:6 . . . b:4 . b:3 .", pipe2: ". | b:6 . . b:3 . . . . | . | b:6 . . b:3 . . . . | . | b:6 . . b:3 . . . . | . | b:7 . . b:4 . b:5 b:3 .", pipeH: ". | . . . . b:4 . b:3 . | . | . | . | . . . . b:4 . b:3 . | . | .",
      /* ---- drums */
      cool: { p: '..x...x.', x: '......x.', k: 'x.......|x..oo...', b: '....o...|.....x..' }, cool2: { p: '..x...x.', x: '..o...x.', k: 'x..o....|x..oo...', b: '....o...|........' }, hush: { p: '..x...x.', b: 'x...x...' }, stop3: { p: '..x...x.|..x...x.|..x...x.|..x...x.|..x...x.|..x.....|........|........', x: '......x.|......x.|......x.|......x.|......x.|........|........|........', k: 'x.......|x..oo...|x.......|x..oo...|x...x...|x...x...|X.......|........' },
      ride: { r: 'x.xxx.xx', s: '..x...x.|..x...xo', p: '..x...x.', k: 'x...x...|x..xx...' }, ride2: { r: 'x.xxx.xx', s: '..x..ox.|..x.oox.', p: '..x...x.', k: 'x..xx...|x..xx..x' }, chase: { h: '.xoxoxox|oxoxoxox', x: '..x...x.', k: 'x..xx...|x..x..x.' }, go: { r: 'x.xxx.xx', s: '.ox..ox.|.ox..oxo', k: 'x...x...' },
      clap: { l: '..x...x.' }, crash: { c: 'x.......|........|........|........|........|........|........|........' }, timpA: 'R! . . . . . . . | . . . . . . R:5 R:6', timpS: ". . . . . . . R! | . . . . . . . . | . . . . . . . R! | . | . . . R! . . . . | . R! . . . . . R! | . . . . . . . . | R! . . . . . . .",
    },
    tracks: {
      bass: { inst: 'upright', vol: -2, reg: 'G1', mono: true, vel: 0.8, rev: 0.03 },
      tic: { inst: 'gtr', vol: -4, pan: 0.16, reg: 'G2', oct: 1, gate: 0.42, vel: 0.62, rev: 0.05, lp: 3600 },
      desk: { inst: 'school', vol: 3, pan: -0.28, rev: 0.12, vel: 0.72 },
      feet: { inst: 'school', vol: -4, rev: 0.2, vel: 0.7 },
      pipe: { inst: 'perc', vol: -3, pan: 0.6, rev: 0.45, lp: 3200, vel: 0.6 },
      tell: { inst: 'mute', vol: 1, pan: 0.16, rev: 0.16, dly: 0.04, mono: true, legato: true, glide: 140, vel: 0.72, push: 8, in: 0.05 },
      ask: { inst: 'pizz', vol: -2, pan: -0.2, rev: 0.2, vel: 0.85, in: 0.05, eq: [['hs', 2200, 0.7, 4]] },
      kid: { inst: 'chant', vol: -6, pan: -0.34, tune: 500, rev: 0.22, vel: 0.7, in: 0.05 },
      hum: { inst: 'choiroo', vol: 0, pan: -0.16, rev: 0.2, mono: true, legato: true, glide: 110, vel: 0.7, in: 0.05, push: 6, hum: { t: 8 }, expr: 0.25, hp: 220 },
      mar: { inst: 'marimba', vol: -2, pan: 0.24, rev: 0.16, vel: 0.66, in: 0.05, eq: [['pk', 320, 0.8, -4], ['hs', 2500, 0.7, 4]] },
      clar: { inst: 'clarinet', vol: 0, pan: 0.1, rev: 0.2, dly: 0.05, mono: true, legato: true, glide: 120, vel: 0.74, in: 0.05, push: 6 },
      kit: { inst: 'jazz', vol: 1, rev: 0.1, vel: 0.7, in: 0.12 },
      keys: { inst: 'epiano', vol: -10, pan: 0.3, rev: 0.14, reg: ['Eb3', 'F4'], voices: 4, vel: 0.6, in: 0.12, eq: [['pk', 330, 0.8, -4]] },
      cel: { inst: 'celesta', vol: -7, pan: 0.46, rev: 0.32, dly: 0.14, reg: ['G4', 'A5'], voices: 4, vel: 0.62, in: 0.05 },
      clap: { inst: 'perc', vol: -5, rev: 0.16, in: 0.45 },
      bsn: { inst: 'bassoon', vol: -7, pan: -0.24, rev: 0.12, oct: 1, mono: true, vel: 0.7, in: 0.45, enter: 2 },
      chop: { inst: 'spicc', vol: -6, pan: -0.38, rev: 0.16, reg: ['G3', 'G4'], voices: 3, vel: 0.62, in: 0.6, ilp: [1800, 9000], enter: 2 },
      brass: { inst: 'stab', vol: -11, rev: 0.2, reg: ['G3', 'G4'], voices: 4, vel: 0.74, in: 0.72, enter: 2 },
      timp: { inst: 'timp', vol: -7, pan: 0.08, rev: 0.2, reg: 'G2', vel: 0.75, in: 0.78, enter: 2 },
      pad: { inst: 'strings', vol: -11, rev: 0.3, reg: ['G3', 'G4'], voices: 3, vel: 0.5, att: 0.3, rel: 0.5, in: 0.75, enter: 4 },
    },
    sections: {
      intro: { bars: 2, chords: 'vamp', play: { bass: 'walkin', tic: 'walkin', desk: 'pencil', pipe: '. | b:6 . . b:3 . . . .', kit: 'cool' } },
      A: { bars: 8, chords: 'A', play: { bass: 'walk', tic: 'walk', desk: 'pencil', pipe: 'pipe2', tell: 'call', ask: 'here', mar: 'here', kid: 'kid', kit: { 0: 'cool', 0.45: 'ride', 0.8: 'ride2' }, keys: { 0: '', 0.29: 'charl' }, cel: { 0: '', 0.29: 'ice' }, clap: 'clap', bsn: 'walk', chop: 'oct', brass: 'ans', timp: 'timpA', pad: 'hold' } },
      A2: { bars: 8, chords: 'T', play: { bass: 'stairs', tic: 'stairs', desk: 'listen', pipe: 'pipeH', hum: 'hum', mar: 'row', kit: { 0: 'cool2', 0.45: 'ride', 0.8: 'ride2' }, keys: { 0: '', 0.29: 'hits' }, cel: { 0: '', 0.29: 'drip' }, clap: 'clap', bsn: 'stairs', chop: 'oct', brass: 'str', timp: 'timpS', pad: 'hold' } },
      B: { bars: 8, chords: 'B', vol: { keys: 4 }, play: { bass: 'sofa', tic: 'sofa', desk: 'scratch', clar: 'yawn', kit: { 0: 'hush', 0.45: 'ride' }, keys: 'soft', cel: 'sun', clap: 'clap', chop: 'oct2', pad: 'hold', pipe: 'pipeH' } },
      A3: { bars: 8, chords: 'A3', play: { bass: 'walk3', tic: 'walk3', desk: 'roll3', pipe: '. | b:6 . . b:3 . . . . | . | b:6 . . b:3 . . . . | . | . | . | b:5 . . . b:4 . b:3 .', tell: 'call3', ask: 'here3', mar: 'here3&row3', kid: 'kid3', hum: 'hum3', kit: 'stop3', keys: { 0: '', 0.29: 'charl*3 ~*2' }, cel: { 0: '', 0.29: 'ice' }, bsn: 'walk3', clap: 'clap*6 ~*2', chop: 'oct*6 ~*2', timp: '. | . | . | . | . | . | R! . . . . . . . | .', brass: ". | . | . | . | . | . | x'! . . . . . . . | .", pad: 'hold*6 ~*2' } },
      hide: { bars: 8, chords: 'hide', play: { bass: 'tip', tic: 'tip', desk: 'tiptoe&clockT', pipe: 'pipeH', hum: 'dare', tell: 'tsk', cel: 'ice', keys: '. | . | . | . | x@6 . . | . | . | .', pad: 'hold', bsn: '. | . | . | . | . | . | G2@8 | G2@8', feet: '. | . | . | . | . | . | t? . t? . t? . t? . | t t t t t t t t' } },
      run: { bars: 8, chords: 'run', auto: { feet: { pan: [-0.85, 0.85] } }, play: { bass: 'dash', tic: 'dash', desk: 'race&door', feet: 'feet', clar: 'flee', ask: 'fleeX', mar: 'fleeX', kit: { 0: 'chase', 0.45: 'go' }, keys: { 0: '', 0.29: 'charl' }, cel: { 0: '', 0.29: 'sun' }, clap: 'clap', chop: 'oct', brass: 'strike10', timp: 'timpA', pad: 'hold' } },
      B2: { bars: 8, chords: 'B', play: { bass: 'sofa', tic: 'sofa', desk: 'pencil2', clar: 'yawn2', hum: 'yawnlow', ask: 'tease', kit: { 0: 'cool2', 0.45: 'ride', 0.8: 'ride2' }, keys: 'soft', cel: 'sun', clap: 'clap', chop: 'oct2', timp: 'timpA', pad: 'hold', pipe: 'pipeH', bsn: 'sofa' }, vol: { hum: -5, ask: -6, keys: 2 } },
      A4: { bars: 8, chords: 'T', play: { bass: 'stairs', tic: 'stairs', desk: 'listen', hum: 'hum', clar: 'under', mar: 'row&hereL', ask: 'hereL', kid: 'last', kit: { 0: 'cool2&crash', 0.4: 'ride&crash', 0.75: 'ride2&crash' }, keys: 'hits', cel: 'drip', clap: 'clap', bsn: 'stairs', chop: 'oct', brass: 'str', timp: 'timpS', pad: 'hold' }, vol: { clar: -4 } },
      turn: { bars: 4, chords: 'turn', play: { bass: 'turnb', tic: 'turnb', desk: 'three', tell: 'mumble', kit: 'cool ~*2', keys: { 0: '', 0.29: 'charl' }, cel: { 0: '', 0.29: 'ice' }, pipe: '. | . | . | b:6 . . b:4 . b:3 . .', bsn: 'turnb' } },
    },
    form: 'intro A A2 B A3 hide run B2 A4 turn', loop: 'A', starts: 'intro A3 run A2', count: 'marimba', voice: 'tell ask hum clar',
    /* what the humming sounds like in whose classroom. A.music('class', {flavour: 'history'}) */
    flavour: { track: 'hum', myth: 'flute', history: { inst: 'trumpet', vol: 3, vel: 0.58 }, biology: { inst: 'kalimba', vol: -1.5 }, physics: { inst: 'vibes', vol: -5 }, chemistry: { inst: 'saw', vol: -1.5 }, math: { inst: 'harpsi', vol: 5 }, art: { inst: 'oboe', vol: 1 }, music: { inst: 'strings', vol: -3 },
      gym: { inst: 'whistle', vol: -3 }, lunch: { inst: 'surf', vol: 1.5 }, geography: { inst: 'accordion', vol: -4 }, astronomy: { inst: 'theremin', vol: -1.5 }, literature: 'choiroo', drama: { inst: 'organ', vol: -4 }, computers: { inst: 'square', vol: -2.5 }, principal: { inst: 'mute', vol: 1 } },
    sting: { score: { q: 4, len: 1, play: [['marimba', 'x3:6 x4:6 x5:7 x6:9', -3, { reg: ['G4', 'A5'] }], ['pizz', 'x2:7 . x4:8 .', -5, { reg: ['G3', 'A4'] }]] } },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
