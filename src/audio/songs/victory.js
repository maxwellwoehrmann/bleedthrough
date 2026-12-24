/* VICTORY — "Three O'Clock". D major, 132, sixteenths with a small limp: a samba school, because it is a school.
 *
 * The last bell of the last day. It rings, nobody says anything, and somebody on a glockenspiel tries the tune of the title, and it turns out it was in major all along:
 *   F# d F# d F# . . A~ | G# G F# D    F# d F# d F# . . B~ | A G E C#    F# d F# A~  F# d F# B~  F# d F# D~~ | C# B A G E C# | D
 * Then the corridor has it. Lockers are the big drums, pencils are the tamborim, coach's whistle calls the breaks, a banjo stands in for the cavaquinho,
 * and the hole before every strike, which has been empty since this morning, belongs to three hundred children who shout into it.
 * The parade has two tunes of its own: A climbs a stair a line, short short LONG (A A B D E | F#), and B goes down the front steps two at a time.
 * In "sun" everybody has left. The tune at half speed, with the harmony of a lullaby. The same eight bars are in "death", where they are remembered from the other side.
 * The drums rest three times: "bell", "sun", and the first half of A3, which has only hands and voices.
 * The game plays this at intensity .2: the parade is complete by then. Above: more drums, trumpets on top.
 * Form: bell 4 | T 8 | A 8 | B 8 | T2 8 | drums 4 | sun 8 | A3 8 | B2 8 | T3 8, back to T (68 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.victory = {
    name: "Three O'Clock", bpm: 132, beats: 4, key: 'D major', swing: 0.54, swingUnit: 16, space: 'class', gain: 4,
    delay: { time: 0.75, fb: 0.22, lp: 3400, hp: 500 }, lift: 'bat:c',
    chords: {
      bell: 'D | % | % | A7',
      T: 'D | D/F# | G6 | A7 | D | Em7 | G@1 A7@3 | D',
      A: 'D | D/F# | G | A7 | Bm7 | G | Em7 . A7 . | D',
      B: 'G | A7 | F#m7 | Bm7 | Em7 | A7 | D | Am7 . D7 .',
      sun: 'Dadd9 | D/F# | D . E7 A7 | D . Bm7 . | Gmaj7 | % | Em7 | A7 . Dadd9 .',
      out: 'G | A7 | F#m7 | B7 | Em7 | A7 | D . Bm7 . | Em7 . A7 .',
    },
    pat: {
      /* ---- the tune of the title, by daylight */
      row: "F#5 D5? F#5 D5? F#5' . . A5/! | - - G#5 G5 F#5 D5'! . . | F#5 D5? F#5 D5? F#5' . . B5/! | - - A5 G5 E5 C#5'! . . | F#5 D5? F#5' A5/! - - F#5 D5? | F#5' B5/! - - F#5 D5? F#5' D6/! | - - C#6 B5 A5 G5 E5 C#5 | D5! - . . D5' D5' D5'! .",
      /* on glockenspiel: nobody else is there yet */
      try: ". | F#5 D5? F#5 D5? F#5' . . A5 | - - G#5 G5 F#5 D5 . . | .",
      rowtop: "D6' . D6' . D6' . . F#6 | - . E6' E6' D6' A5' . . | D6' . D6' . D6' . . G6 | - . E6' E6' C#6' A5' . . | D6' . D6' F#6 - . D6' . | D6' G6 - . D6' . D6' B6 | - . A6' G6' F#6' E6' C#6' A5' | F#6' . . . F#6' F#6' F#6' .",
      /* written a fourth low, their track is tuned up again: that makes them small */
      gap: ". . . . . . A4'+E4'! . | . | . . . . . . B4'+F#4'! . | . | . . . . A4'+E4'! . . . | . . B4'+F#4'! . . . . . | . | . . . . A4' A4' A4'! .",
      gap2: ". . . . . . A4'+E4'! . | . . . . . . A4' A4' | . . . . . . B4'+F#4'! . | . . . . . . B4' B4' | . . . . A4'+E4'! . . . | . . B4'+F#4'! . . . . . | . | . . . . A4' A4' A4'! .",
      /* ---- the parade's own: up the stairs, short short LONG */
      tune: "A4 . A4 B4 . D5 . E5 | F#5 - - - . . E5 D5 | B4 . B4 D5 . E5 . G5 | E5 - - - . . F#5 E5 | D5 . D5 E5 . F#5 . A5 | B5 - - A5 - . G5 F#5 | E5 . G5 F#5 . E5 . C#5 | D5 - - - . . . .",
      tuneEnd: ". | . | . | . | D5 . D5 E5 . F#5 . A5 | B5 - - D6 - . B5 A5 | G5 . B5 A5 . G5 . E5 | D5 - . . . . . .",
      hey: ". | . . . . A4+E4 . A4+E4 . | . | . . . . G#4+E4 . G#4+E4 . | . | . . . . . . . . | . | . . A4+E4 . A4!+E4! . . .",
      chorus: "E4 . E4 F#4 . A4 . B4 | C#5 - - . . . B4 A4 | F#4 . F#4 A4 . B4 . D5 | B4 - - . A4 . A4! . | A4' . A4' B4' . C#5' . E5' | F#5 - - E5 - . D5 C#5 | B4 . D5 C#5 . B4 . G#4 | A4 . . A4 . A4! . .",
      /* ---- down the front steps, two at a time */
      steps: ". D5 D5 . B5 - A5 G5 | A5 - - E5 - - . . | . C#5 C#5 . A5 - G5 F#5 | F#5 - - D5 - - . . | . B4 B4 . G5 - F#5 E5 | E5 - F#5 - G5 - A5 - | F#5 . F#5 A5 . F#5 . D5 | E5 . . . F#5 - A5 -",
      steps2: ". D5 D5 . B5 - A5 G5 | A5 - - E5 - - A5 B5 | C#6 - A5 . A5 - G5 F#5 | D#5 - F#5 - B5 - - . | . B4 B4 . G5 - F#5 E5 | E5 - F#5 - G5 - A5 - | F#5 . A5 D6 . B5 . F#5 | G5 . E5 . C#5 - . .",
      stepsK: '. | . . . . . . B4+G#4 . | . | . . . . . . C#5+A4 . | . | . | . | . . . . A4+E4 . A4!+E4! .',
      /* ---- everybody has left */
      sun: "F#5 - D5 - F#5 - D5 - | F#5 - - - - - A5 - | - - - - G#5 - G5 - | F#5 - - - D5 - - - | F#5 - D5 - F#5 - D5 - | F#5 - - - - - B5 - | - - - - A5 - G5 - | E5 - C#5 - D5 - - -",
      sunlow: "A4@4 F#4@4 | A4@6 D5@2 | D5@4 D5@2 C#5@2 | A4@4 F#4@4 | D5@4 B4@4 | B4@6 F#5@2 | E5@4 D5@2 B4@2 | C#5@2 G4@2 F#4@4", drops: 'x5:4 . . . . . x6:3 . | . . . . x4:3 . . .',
      ting: "x4' . x6' . x5' . x7' .", bells: "D5 . F#5 . A5 . . . | D6 . . . . . . . | D5 . G5 . B5 . . . | E6 . . . . . . . | F#5 . A5 . D6 . . . | G6 . . . . . . . | E6 . D6 . C#6 . . . | D6 . . . . . . .",
      slide: "D3 - F#3 - A3 - D4/ - | D4 - - A3 - - F#3 - | G3 - B3 - D4 - B3 - | C#4/ - - A3 - - G3 - | F#3 - A3 - B3 - D4/ - | D4 - B3 - G3 - B3 - | G3 - B3 - C#4 - A3 - | D4/ - - A3 A3 - . .",
      slideB: "B3 - - D4/ - - G3 - | C#4 - - E4/ - - A3 - | A3 - - C#4/ - - E4 - | B3 - - F#4> - - . . | G3 - - B3/ - - E4 - | C#4 - - G3 - - E3 - | A3 - - D4/ - - F#4 - | E4 - - - A3 - - .",
      slideC: ". | . | . | . | G3 - - B3/ - - E4 - | C#4 - - G3 - - E3 - | A3 - - D4/ - - F#4 - | E4 - - - A3 - - .",
      /* the trombone draws the strikes, as it did this morning */
      slash: "D3' . D3' . D3' . . A3/! | - - - . . . . . | D3' . D3' . D3' . . B3/! | - - A3 - . . . . | D3' . D3' A3/! - - D3' . | D3' B3/! - - D3' . D3' D4/! | - - - G3 A3 - E3 - | F#3! - . . A3' A3' D3'! .",
      /* ---- tuba, last man out, carrying the tuba */
      stops: "D2' . D2' . D2' . . F#1 | - . A1' . D2' . F#2' . | G1' . G1' . G1' . . A1 | - . E2' . A1' . C#2' . | D2' . . A1' F#2' - . A1' | E2' . . B1' G2' . F#2' . | G2 - A1' . E2' . C#2' . | D2! - . . A1' A1' D2'! .",
      sway: "R' . . 5v' R - . 5v' | R' . . 5v' R - . nb' | R' . . 5v' R - . 5' | R' . . 5v' R' . 3' nb' | R' . . 5v' R - . 5v' | R' . . 5v' R - . nb' | R' . . 5v' R - . nb' | R! - . . . . 5v' nb'",
      swayT: "D2' . . A1' D2 - . F#1' | F#1 - A1' . D2' . F#2' . | G1' . . D2' G1 - . A1' | A1 - E2' . A1' . C#2' . | D2' . . A1' F#2' - . A1' | E2' . . B1' G2' . F#2' . | G2 - A1' . E2' . C#2' . | D2! - . . A1' A1' D2'! .",
      swayEnd: ". | . | . | . | R' . . 5v' R - . 5v' | R' . . 5v' R - . nb' | R' . . 5v' R - . nb' | R! - . . . . 5v' nb'",
      swayB: "R - . R' 5v' . . nb' | R - . R' 5v' . . nb' | R - . R' 5v' . . nb' | R - . R' 5' . . nb' | R - . R' 5v' . . nb' | R - . R' 5' . 3' nb' | R' . . 5v' R - 5v' . | R' . . 5v' R' . . nb'",
      slow: "R@8 | R@8 | R@4 R@2 R@2 | R@4 R@4 | R@8 | R@8 | R@8 | R@4 R@3 5v'",
      /* ---- cavaquinho */
      cava: "x' . x' x'? . x' . x'", cava2: "x'! x'? . x' . x' x'? .", cavaS: "x . . . x' . x' .", cavaT: "x' . x' . x' . . x'! | . . x' x'? . x' . x'? | x' . x' . x' . . x'! | . . x' x'? . x' . x'? | x' . x' x'! . . x' . | x' x'! . . x' . x' x'! | . . x' x' x' x' x' x' | x'! . . . x' x' x'! .",
      cavaX: "x'! . . . . . x' x'!", push: "x' . x' . . x' . . | . . . . x' . x' . | x' . x' . . x' . . | . . . . x' x' . x'!", long: 'x', sus: 'x | x | x | x | x | x | x x | x x',
      /* ---- the bateria. One part at a time has the sixteenths */
      surdo: { D: 'o.......X.......', b: '....x.......x...' }, surdo2: { D: 'o.......X......x|o.......X..x..x.', b: '....x.......x...' }, caixa: { s: 'Xo.xo.xoXo.xo.xo' }, caixaS: { s: 'o..o..o.o..o.o..' }, splash: { c: 'X...............|................|................|................|................|................|................|................' },
      stopT: { D: 'x...x...X.....X.|........X.......|x...x...X.....X.|........X.....x.|x.......X.......|X...........X...|........x...x...|X.......x.x.X...', s: 'o...o...x.....X.|....x..oX..o.xo.|o...o...x.....X.|....x..oX..o.xx.|x..o..X.o..ox..o|x.X.o..ox..ox.X.|oooooooooxxxxxXX|X.......x.x.X...', b: '................|....x.......x...|................|....x.......x...|....x.......x...|....x.......x...|....x.......x...|X...............', c: '..............x.|................|..............x.|................|......x.........|..x...........X.|................|x...............' },
      goT: { D: 'o.......X.......|o.......X.......|o.......X.......|o.......X..x..x.|o.......X.......|o.......X.......|........x...x...|X.......x.x.X...', s: 'Xo.xo.xoX.....X.|Xo.xo.xoXo.xo.xo|Xo.xo.xoX.....X.|Xo.xo.xoXo.xo.xo|Xo.xo.XoXo.xo.xo|XoX.o.xoXo.xo.Xo|oooooooooxxxxxXX|X.......x.x.X...', b: '....x.......x...|....x.......x...|....x.......x...|....x.......x...|....x.......x...|....x.......x...|....x.......x...|X...............', c: 'x.............x.|................|..............x.|................|......x.........|..x...........X.|................|x...............' },
      tambor: { p: 'x.x.xx.x.x.xx.x.', q: '.o......o.......' }, tamborX: { p: 'x...........x.xx', w: '........x.x.x...' }, lockers: { L: 'o.......x.......' }, stairsL: { L: '........x.....x.|................|........x.....x.|................|......x.........|..x...........X.|................|X.......x.x.X...', p: '................|x.x.xx.x.x.xx.x.|................|x.x.xx.x.x.xx.x.|x.x.xx.x.x.xx.x.|x.x.xx.x.x.xx.x.|................|................' },
      pandeiro: { m: 'xo.Xx.xXxo.Xx.xX' }, agogo: { w: 'x..x......x.x...|x..x......x.....', v: '......x.x.......|......x.x...x...' }, clap: { l: '....x.......x...' }, ganza: { s: 'xooxxooxxooxxoox' }, claps3: { l: 'x...x...x.......|............x...|x...x...x.......|............x...|....x.......x...|....x.......x...|................|x.......x.x.x...' },
      ring: { B: 'X...............|................|................|................' }, wait: { p: '................|x.o.x.o.x.......|x.o.x.o.x.......|................', L: '................|................|................|x...x...x.x.x.x.', w: '................|................|................|x...x...x.x.x...' }, enter: { s: '................|................|................|ooooooooxxxxXXXX', D: '................|................|................|............X...' },
      brk1: { D: 'X..X..X.....X...|X..X..X.........|X..X..X.....X...|X.X.X.X.XXXX....', s: '................|........xoxxoxxo|................|............XXXX', b: 'X..X..X.....X...|X..X..X.........|X..X..X.....X...|X.X.X.X.X.......' }, brkP: { p: '........xxoxxoxx|................|........xxoxxoxx|................', L: '................|........X...X...|................|............X...', w: '................|................|................|........x.x.xx..' }, brkH: ". | . . . . A4+E4 . A4+E4 . | . | . . . . A4!+E4! . . .",
      stopB: { D: 'X...........X...', s: 'X...........xxXX', b: 'X...............' }, roll1: { s: '................|................|................|................|................|................|................|ooooooooxxxxXXXX', D: '................|................|................|................|................|................|................|........X...X.X.' }, lastL: { L: 'x...............|................|................|................|................|................|................|........x.......', f: '................|................|........x.......|................|................|................|................|................' },
    },
    tracks: {
      tuba: { inst: 'tuba', vol: 2, reg: 'A1', mono: true, vel: 0.78, rev: 0.05 },
      bat: { inst: 'orch', vol: -4, rev: 0.12, vel: 0.68, mix: { s: -3, D: -5.5 } },
      desk: { inst: 'school', vol: 5, pan: -0.32, rev: 0.12, vel: 0.68, mix: { B: 3, L: -4, k: -3 } },
      hands: { inst: 'perc', vol: 3.5, pan: 0.34, rev: 0.12, vel: 0.62 },
      cava: { inst: 'banjo', vol: -4, pan: 0.45, rev: 0.12, reg: ['F#4', 'A5'], voices: 3, vel: 0.62, strum: 5 },
      brass: { inst: 'brass', vol: 3, pan: -0.08, rev: 0.18, vel: 0.78, legato: true, glide: 90, eq: [['pk', 320, 0.8, -3]] },
      kids: { inst: 'chant', vol: -2, tune: 500, rev: 0.26, vel: 0.8 },
      bone: { inst: 'trombone', vol: -5, pan: -0.38, rev: 0.18, mono: true, legato: true, glide: 150, vel: 0.72, eq: [['pk', 300, 0.8, -2]] },
      glock: { inst: 'glock', vol: -6, pan: 0.2, rev: 0.28, dly: 0.08, reg: ['A5', 'A6'], voices: 3, vel: 0.66 },
      box: { inst: 'celesta', vol: 2, pan: 0.04, rev: 0.32, dly: 0.12, oct: 1, vel: 0.68 },
      silk: { inst: 'strings', vol: -8, pan: 0.1, rev: 0.3, reg: ['C#4', 'D5'], voices: 3, vel: 0.58, legato: true, att: 0.2, rel: 0.5 },
      tpt: { inst: 'trumpet', vol: -3, pan: 0.18, rev: 0.22, vel: 0.8, harm: 1, legato: true, glide: 90, in: 0.4, enter: 4, eq: [['pk', 2800, 1, -2]] },
    },
    sections: {
      bell: { bars: 4, chords: 'bell', play: { desk: 'ring&wait', box: 'try', bat: 'enter', tuba: ". | . | . | A1' . A1' . A1' . C#2' .", brass: '. | . | . | . . . . A4 A4 B4 C#5' } },
      T: { bars: 8, chords: 'T', play: { tuba: 'stops', bat: 'stopT', desk: 'stairsL', hands: 'claps3', cava: 'cavaT', brass: 'row', kids: 'gap', bone: 'slash', tpt: 'row' } },
      A: { bars: 8, chords: 'A', play: { tuba: 'sway', bat: ['surdo*4 surdo&caixaS*3 stopB', 'splash'], desk: 'tambor*7 tamborX', hands: { 0: 'agogo*3 agogo', 0.5: 'pandeiro&agogo&clap*3 pandeiro&clap ~' }, cava: 'cava*7 cavaX', brass: 'tune', kids: 'hey', bone: 'slide', tpt: 'tune' } },
      B: { bars: 8, chords: 'B', play: { tuba: 'swayB', bat: '~*4 surdo*3 stopB', desk: '~*4 tambor*4', hands: { 0: 'ganza*4 clap*4', 0.5: 'pandeiro&clap*4 pandeiro&agogo&clap*2' }, cava: 'cavaS*4 cava*4', brass: { 0: 'steps', 0.4: 'push' }, tpt: 'steps', bone: 'slideC', silk: 'sus', kids: 'stepsK' } },
      T2: { bars: 8, chords: 'T', play: { tuba: 'swayT', bat: 'goT', desk: 'stairsL', hands: { 0: 'claps3', 0.5: 'pandeiro&claps3' }, cava: 'cavaT', brass: 'row', kids: 'gap2', bone: 'slash', glock: 'rowtop', tpt: 'row', silk: 'long' } },
      drums: { bars: 4, chords: 'D | % | % | A7', play: { bat: 'brk1', desk: 'brkP', kids: 'brkH', hands: '~*3 clap', cava: '~*3 cava2' } },
      sun: { bars: 8, chords: 'sun', vol: { tuba: -9, silk: 1, cava: -2, box: 3, desk: -3 }, play: { tuba: 'slow', box: 'sun', silk: 'sunlow', cava: 'cavaS', desk: 'lastL', glock: 'drops', bat: 'roll1' } },
      A3: { bars: 8, chords: 'A', vol: { kids: 3 }, play: { tuba: 'swayEnd', bat: '~*4 surdo2&caixa surdo&caixa stopB', desk: '~*3 lockers tambor&lockers*3 tamborX', hands: 'clap*7 ~', cava: '~*4 cava2*3 cavaX', kids: 'chorus', brass: 'tuneEnd', glock: 'bells', tpt: 'tuneEnd', silk: '~*4 long*4' } },
      B2: { bars: 8, chords: 'out', play: { tuba: 'swayB', bat: ['surdo2&caixaS*3 surdo stopB', 'splash'], desk: 'tambor&lockers', hands: 'clap', cava: 'cava', brass: 'steps2', tpt: 'steps2', bone: 'slideB', silk: 'long' } },
      T3: { bars: 8, chords: 'T', play: { tuba: 'swayT', bat: 'goT', desk: 'stairsL', hands: { 0: 'pandeiro&claps3', 0.5: 'pandeiro&agogo&claps3' }, cava: 'cavaT', brass: 'row', kids: 'gap2', bone: 'slash', glock: 'rowtop', tpt: 'row', silk: 'long' } },
    },
    form: 'bell T A B T2 drums sun A3 B2 T3', loop: 'T',
    sting: { score: { q: 4, len: 1, play: [['glock', 'x4:6 x5:6 x6:7 x7:9', -8, { reg: ['A4', 'A5'] }], ['chant', '. . . x!', -8, { reg: ['A4', 'E5'], voices: 2 }]] } },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
