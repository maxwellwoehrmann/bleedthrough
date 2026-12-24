/* COUNT CALCULUS — "Carry the Zero". B minor, 152. An organ counts, a tango is danced to it, and somebody is very pleased with the result.
 *
 * He counts out loud, and every time he gets further. A number is a note, the last one is held for exactly as long as it took to get there:
 *   ONE -   |   one two THREE - - -   |   one two three four FIVE - - - - -   |   one two three four five six SEVEN - - - - - - -   |   ah! ah! ah!
 *   B       |   B C# D                |   B C# D E F#                         |   B C# D E F# G A#                                 |   B
 * One and three and five and seven beats. No two are alike, it feels like falling down the stairs, and it is sixteen: four bars, every time, on the dot. The odd
 * bars add up, so the drums never have to notice, and the band is back on the beat whenever the player throws something.
 * The rest is what he thinks about it: there is ONE - - too - MA-ny of - US.  E F# G | F# E# F# C# | A#. And in the gaps his calculator checks the sum, twice as fast.
 * "tango" is the cape: E - - G - - F# E | D - - F#. The same three to the end of every line, one stair lower every time.
 * "sheep": it is day. He has to sleep. He counts sheep, in G major, in three, and one of them answers. The day's theme walks past in it, on its way to school.
 * Then seven, five, three, one, backwards, and he is wide awake.
 * Round two, he is divided by zero, everything by two: F minor, which is exactly half of the way from B to B, at half speed, over the big drum of a car next door.
 * The numbers are as long as bars now. "stairs": there are more of him, two beats behind each other. "limit": a bell is struck after 1, 3, 5 and 7 beats, and
 * then after 5, 4, 3, 2, 1 and 1. Then the tango with everybody in it, and the count.
 *   0.0  organ, harpsichord, accordion, bass, kit, calculator    0.2 low bows    0.34 trumpet    0.45 punches    0.5 brass    0.55 bows in sixteenths    0.62 choir, busy kit
 * Form: one 2 | A 8 | A2 8 | tango 8 | sheep 16 (in three) | down 4, back to A (44) || zero 2 | half 16 | stairs 8 | limit 8 | sum 8 | sum2 8, back to half (48)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_math = {
    name: 'Carry the Zero', bpm: 152, beats: 4, key: 'B minor', space: 'hall', gain: -0.7,
    delay: { time: 0.75, fb: 0.2, lp: 3000, hp: 600 }, tone: [7500, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.22, rel: 0.11 },
    chords: {
      one: 'Bm | F#7', A: 'Bm | % | G . Em . | F#7 | Bm | Em | Bm/F# . F#7 . | F#7', A2: 'Bm | % | G . Em . | F#7 | Bm | Em | Bm/F# . F#7 . | Bm . B7 .',
      tango: 'Em | Bm | F#7 | Bm | Em | Bm/D | C#7 | F#7',
      sheep: 'G | % | C | G | Am | % | D7 | G | C | Cm | G/D | E7 | G/D | Am7 D7 . | G | F#7', down: 'Bm | Em6 | F#7 | %',
      zero: 'C7b9 | %', half: 'Fm | % | % | Fm/Ab | Db | Bbm | C7 | % | Fm | % | Bbm | % | Fm/C | % | C7 | %',
      stairs: 'Fm | % | Db . Bbm . | C7 | Fm | Bbm | Fm/C . C7 . | C7', limit: 'Fm | % | Db/F | C/F | Bbm/F | C7/F | C7 | %',
      sum: 'Bbm | Fm | C7 | Fm | Bbm | Fm/Ab | G7 | C7', sum2: 'Fm | % | Db . Bbm . | C7 | Fm | Bbm | Fm/C . C7 . | Fm . C7 .',
    },
    pat: {
      /* ---- one, three, five, seven */
      one: "B4' . B4' C#5' D5! - - - | F#5! - . . . . . .",
      count: "B4' . B4' C#5' D5! - - - | B4' C#5' D5' E5' F#5! - - - | - - B4' C#5' D5' E5' F#5' G5' | A#5! - - - - - - - | B5! - . . . . . . | E5 F#5 G5 - - - F#5 E5 | F#5 - - F5 F#5 - C#5 - | A#4! - - - - . . .",
      count2: "B4' . B4' C#5' D5! - - - | B4' C#5' D5' E5' F#5! - - - | - - B4' C#5' D5' E5' F#5' G5' | A#5! - - - - - - - | B5! - . . . . . . | E5 F#5 G5 - - - F#5 E5 | F#5 - - F5 F#5 - A#5 - | B5! - - - - . . .",
      /* ---- the calculator, in the time he holds the last number */
      check: ". . . . . . [B5' C#6'] D6' | . . . . . [B5' C#6'] [D6' E6'] F#6' | . | . . [B5' C#6'] [D6' E6'] [F#6' G6'] A#6' . . | . | . | . | . . . . [F#6' A#5'] [C#6' E6'] F#6' .",
      checkF: ". . . . . . [F5' G5'] Ab5' | . . . . . [F5' G5'] [Ab5' Bb5'] C6' | . | . . [F5' G5'] [Ab5' Bb5'] [C6' Db6'] E6' . . | . | . | . | . . . . [C6' E5'] [G5' Bb5'] C6' .",
      checkT: ". | . . . . . B5' C#6' D6' | . | . . . . . F#5' A#5' B5' | . | . . . . . B5' C#6' D6' | . | . . F#5' A#5' . . C#6' E6'", checkS: ". | . . . . . F5' G5' Ab5' | . | . . . . . C6' E6' F6' | . | . . . . . F5' G5' Ab5' | . | . . C6' E6' . . G6' Bb6'",
      /* ---- the cape */
      tango: "E5 - - G5 - - F#5 E5 | D5 - - F#5 - - - - | C#5 - - E5 - - D5 C#5 | B4 - - D5 - - - - | E5 - - G5 - - B5 G5 | F#5 - - B5 - - - - | G#5 - - F5 - - C#5 F5 | F#5 - - - A#5! - - -",
      tangoF: "Bb4 - - Db5 - - C5 Bb4 | Ab4 - - C5 - - - - | G4 - - Bb4 - - Ab4 G4 | F4 - - Ab4 - - - - | Bb4 - - Db5 - - F5 Db5 | C5 - - F5 - - - - | D5 - - B4 - - G4 B4 | C5 - - - E5! - - -",
      /* ---- one sheep, two sheep, three little sheep. Then six and one of them's you */
      sheep: 'D5@2 B4 | D5@2 B4 | E5 D5 C5 | B4@2 . | E5@2 C5 | E5@2 C5 | F#5 E5 F#5 | D5@2 . | G5@2 E5 | G5@2 Eb5 | D5 G5 B5 | G#5@2 . | D5@2 C#5 | C5@2 B4 | G4@3 | .',
      baa: '. | . | . | . . G3~ | . | . | . | . . G3~ | . | . | . | . . G#3~ | . | . | . | .', um: 'R . .', pah: ". x' x'", hoo: 'x@3',
      /* ---- seven, five, three, one */
      down: "B5' A#5' G5' F#5' E5' D5' C#5! - | - - - - - - G5' F#5' | E5' D5' C#5! - - - - - | E5' D5' C#5! - - - A#5! .", downK: { k: 'X...........X...|............x...|x...X...........|x...X.......X...', s: 'xxxxxxxxxxxx....|............x.x.|x.x.............|x.x.........X...', c: 'X...........X...|................|....X...........|....X.......X...' },
      downL: "R! - . . . . R! - | - - - - - - R' R' | R' R' R! - - - - - | R' R' R! - - - R! .", tally: { c: 'x.x.x.x.x.x.x...|............x.x.|x.x.x...........|x.x.x.......x...' }, tally1: { c: 'x...x.x.x.......|x...............' }, tallyA: { c: 'x...x.x.x.......|x.x.x.x.x.......|....x.x.x.x.x.x.|x...............' }, tallyT: { c: 'x.....x.....x.x.|x.....x.........' },
      /* ---- divided by two */
      ohno: "C7' . C7' . C7' . . . | .", runup: '. | . . . . [C4 Db4] [E4 F4] [G4 Ab4] [Bb4 E5]',
      half: 'F4 - . . F4 - G4 - | Ab4! - - - - - . . | F4 - G4 - Ab4 - Bb4 - | C5! - - - - - - - | - - . . F4 - G4 - | Ab4 - Bb4 - C5 - Db5 - | E5! - - - - - - - | - - - - - - . . | F5! - - - . . . . | . | Bb4 - C5 - Db5! - - - | - - - - C5 - Bb4 - | C5! - - - - - B4 - | C5 - - - G4 - - - | E4! - - - - - - - | - - - - . . . .',
      halfE: ". | . . . . . . [F5' G5'] Ab5' | . | . . . . [F5' G5'] [Ab5' Bb5'] C6' . | . | . | . | [F5' G5'] [Ab5' Bb5'] [C6' Db6'] E6' . . . . | . | . | . | . . . . . . . . | . | . . . . [C6' B5'] [C6' G5'] . . | . | [E5' F5'] [G5' Ab5'] [Bb5' C6'] [Db6' C6'] [Bb5' Ab5'] [G5' F5'] E5' .",
      /* ---- how many of you are there */
      st1: "F4' . F4' G4' Ab4! - - - | F4' G4' Ab4' Bb4' C5! - - - | - - F4' G4' Ab4' Bb4' C5' Db5' | E5! - - - - - - - | F5! - . . . . . . | Bb4 C5 Db5 - - - C5 Bb4 | C5 - - B4 C5 - G4 - | E4! - - - - - . .",
      st2: ". . . . F5' . F5' G5' | Ab5! - - - F5' G5' Ab5' Bb5' | C6! - - - - - F5' G5' | Ab5' Bb5' C6' Db6' E6! - - - | . | . . . . Bb5 C6 Db6 - | - - . . C6 - - B5 | C6 - E6 - G6! - . .",
      sum2: "F4' . F4' G4' Ab4! - - - | F4' G4' Ab4' Bb4' C5! - - - | - - F4' G4' Ab4' Bb4' C5' Db5' | E5! - - - - - - - | F5! - . . . . . . | Bb4 C5 Db5 - - - C5 Bb4 | C5 - - B4 C5 - E5 - | F5! - - - - . . .",
      tangoU: "Bb5 - - Db6 - - C6 Bb5 | Ab5 - - C6 - - - - | G5 - - Bb5 - - Ab5 G5 | F5 - - Ab5 - - - - | Bb5 - - Db6 - - F6 Db6 | C6 - - F6 - - - - | D6 - - B5 - - G5 B5 | C6 - - - E6! - - -",
      sum2u: "F5' . F5' G5' Ab5! - - - | F5' G5' Ab5' Bb5' C6! - - - | - - F5' G5' Ab5' Bb5' C6' Db6' | E6! - - - - - - - | F6! - . . . . . . | Bb5 C6 Db6 - - - C6 Bb5 | C6 - - B5 C6 - E6 - | F6! - - - - . . .", st2n: ". . . . F4' . F4' G4' | Ab4! - - - F4' G4' Ab4' Bb4' | C5! - - - - - F4' G4' | Ab4' Bb4' C5' Db5' E5! - - - | . | . . . . Bb4 C5 Db5 - | - - . . C5 - - B4 | C5 - E5 - G5! - . .", xb: 'x!@8 | .', wakeF: '. | . | . | . | . | . | . | . | . | . | . | . | . | . | . | B! . .', wakeT: '. | . | . | . | . | . | . | . | . | . | . | . | . | . | . | R! . .',
      /* ---- approaching it */
      limit: 'Ab4@8 | C5@8 | Db5@8 | E5@8 | F5@8 | G5@8 | Bb5@8 | C6@4 E6@4', struck: 'F4! F4! . . | C5! . . . | . F5! . . | . | F4! . . . | . G4! . . | . Bb4! . . | C5! . C5! E5!', struckT: 'R! R! . . | R! . . . | . R! . . | . | R! . . . | . R! . . | . R! . . | R! . R! R!', struckD: { D: 'X...X...........|X...............|....X...........|................|X...............|....X...........|....X...........|X.......X...X...', d: '................|................|................|................|............o.oo|........o...o.oo|........o.oooooo|....xxxx....xxxx' },
      /* ---- everybody laughs */
      ha: ". . x'! . x'! . x'! .", ha2: ". . . . x'! . . . | x'! . . . x'! . . .", haO: ". . . . . . . . | . . x'! . x'! . x'! .",
      /* ---- the floor */
      marc: "R . R . R . R . | R . R . R . R nb", marcB: "R! . . . . . R nb", marc8: "R R' R R' R R' R R' | R R' R R' R R' 5v nb", stop: 'R! - . . . . . .', hab: "R - - R - - 5 - | R - - R - . 5v nb", stopE: 'R! - - . R! - - .',
      slide: "R! - - - - - R - | - - R - . . R nb", slideB: "R! - - - - - R - | - - R - . R 5v 7v", pedal8: "R:4 . R:4 . R:4 . R:4 .",
      chop: ". x' . x' . x' . x'", stab3: "x'! . . x'! . . x'! .", hit: "x'! . . . . . . .", hits: "x'! . . . x'! . . . | x'! . . . x'! . . . | . | x'! . . . . . . . | x'! . . . . . . . | . | x'! . . . x'! . . . | x'! . . . . . . .",
      run: "x1' x2' x3' x4' x3' x2' x3' x4'", web: "x1' x3' x2' x4' x3' x2' x4' x3' x1' x3' x2' x4' x3' x4' x2' x3'", longs: 'x', swell: 'x:3 | x:3 | x:4 | x:4 | x:5 | x:6 | x:7 | x:9',
      toll: 'R! . . . | .', toll1: 'R! . . .', tollA: 'R! . . . | . | . | R! . . . | R! . . . | . | . | .', timpH: 'R! . . . . . . . | . . . . . . . . | . | R:5 R:5 R:6 R:6 R:7 R:7 R:8 R:8 | R! . . . . . . . | . | R! . . . n . . . | R! . . . . . 5v 5v', roll: '[R:4 R:4 R:4 R:4]*2 [R:6 R:6 R:6 R:6]*2', bang: 'R! . . .',
      boom: 'B! . . .', gong: 'G!+B . . .', revc: 'y:4@4', thunder: { D: 'X...............', d: '..rrrrrro.o.....' }, thunder2: { D: 'X...............|................', d: '..rrrrrrrrrro.o.|................' }, whip: '. . . . w . . .',
      /* ---- drums. The number he stops at gets the snare */
      tk: { k: 'x.....x.x.......|x.....x.x.....x.|x...x...x...x...|X...............', s: '....x.......x.oo|....x.......x.o.|....x.......x.xx|........x.....xx', h: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.' },
      tk2: { k: 'X...............|x.....x.x.....x.|x.....x.x.......|X...............', s: '....X...X...X...|....x.......x.oo|....x.......x.x.|........o.ooxxxx', h: 'x...............|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|................', c: 'X...............|................|................|X...............' },
      tb: { k: 'x..x..x.x..x..x.|x..x..x.x..x..x.|x..xx..xx..xx.x.|X..x..x.....x.x.', s: '....X..o....X.oo|....X..o....X.o.|....X..o....X.xx|........X.....xx', h: 'xxxxxxxxxxxxxxxx' }, tb2: { k: 'X...............|x..x..x.x..x..x.|x..x..x.x..x..x.|X...............', s: '....X...X...X...|....X..o....X.oo|....X..o....X.x.|........x.xxxxxx', h: 'x...............|xxxxxxxxxxxxxxxx|xxxxxxxxxxxxxxxx|................', c: 'X...............|................|................|X...............' },
      hb: { k: 'x.....x.....x...|x.....x.....x.x.', s: '....x.......x...|....x.......x.xx', x: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.' }, hbB: { k: 'x..x..x.x..x..x.', s: '....X..o....X..o|....X..o....X.xx', h: 'xxxxxxxxxxxxxxxx', x: '..x...x...x...x.' }, hbE: { k: 'x.....x.....x...|X.......X.......', s: '....x.......x...|..x.x.x...xxxxxx', h: 'x.x.x.x.x.x.x.x.|................' }, crash: { c: 'X...............|................|................|................' }, kitOne: { k: 'X...............|X...............', c: 'X...............|X...............', s: '........x.......|............xxxx' },
      zeroK: { k: 'X...............|................', c: 'X...............|................', s: '................|........x.x.xxxx' },
      trap: { k: 'x.....x.......x.|..x.......x.....|x.....x.......x.|..x...x...x.x...', s: '........X.......', l: '........X.......', h: 'x.x.x.x.x.x.x.3.|x.x.x3x.x.x.xrx.', o: '................|..............x.|................|................' }, trap2: { k: 'x.....x...x...x.|..x...x...x...x.', s: '........X.......|........X.....o.', l: '........X.......', h: 'xxx3xxxxxxx3xxxx|xxxxxxx3xxxxxrxr' }, trapE: { k: 'x.....x.......x.|..x.............', s: '........X.......|........X.x.xxxx', l: '........X.......', h: 'x.x.x.x.x.x.x.3.|................' }, trapL: { k: 'X...............|................', c: 'X...............|................', r: '....x...x...x...' },
      run4: { k: 'x..x..x.x..x..x.|x..x..x.x..x..x.', l: '....X.......X...', s: '....X..o....X..o', h: 'xxxxxxx3xxxxxxxr' },
      clock: { c: 'o.......x.......', p: '....o.......o...' }, wool: { p: 'x.....', t: '..o.o.' }, limK: { k: '................|................|................|................|x...............|....x...........|....x...x...x...|X.......X...X...', s: '................|................|................|................|................|........o...o...|o.o.o.o.o.o.oooo|xxxxxxxxxxxxXXXX' },
    },
    tracks: {
      org: { inst: 'organ', vol: 1.5, pan: -0.06, rev: 0.2, vel: 0.92, eq: [['pk', 330, 0.8, -3]] },
      pipes: { inst: 'organ', vol: -4, pan: 0.1, rev: 0.24, vel: 0.9, oct: 1, eq: [['pk', 2600, 0.8, -2]] },
      hp: { inst: 'harpsi', vol: -1.5, pan: 0.16, rev: 0.14, vel: 0.85 },
      tpt: { inst: 'trumpet', vol: -2, pan: 0.2, rev: 0.18, vel: 0.82, in: 0.34, eq: [['pk', 2800, 1, -2.5]] },
      brass: { inst: 'brass', vol: -3, pan: -0.16, rev: 0.18, vel: 0.85, in: 0.5, eq: [['pk', 330, 0.9, -3]] },
      str: { inst: 'strings', vol: 0, pan: -0.2, rev: 0.24, legato: true, vel: 0.85, eq: [['pk', 330, 0.8, -2]] },
      acc: { inst: 'accordion', vol: -2, pan: 0.28, rev: 0.14, vel: 0.8, eq: [['pk', 330, 0.8, -3]] },
      choir: { inst: 'choir', vol: 0, pan: 0.05, rev: 0.28, vel: 0.92, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 3]] },
      crowd: { inst: 'choir', vol: -7, rev: 0.32, reg: ['F3', 'C5'], voices: 4, vel: 0.75, in: 0.6, eq: [['pk', 350, 0.9, -4]] },
      laugh: { inst: 'chant', vol: -1, rev: 0.24, dly: 0.12, reg: ['B3', 'D5'], voices: 3, vel: 0.92 },
      calc: { inst: 'nes', vol: -11, pan: 0.5, rev: 0.08, dly: 0.14, vel: 0.75, lp: 7000 },
      clar: { inst: 'clarinet', vol: 1, pan: -0.12, rev: 0.24, legato: true, mono: true, vel: 0.75, expr: 0.3 },
      cel: { inst: 'celesta', vol: -2, pan: 0.14, rev: 0.28, vel: 0.7, oct: 1 },
      oo: { inst: 'choiroo', vol: -8, rev: 0.34, reg: ['D4', 'C5'], voices: 3, vel: 0.65 },
      pizz: { inst: 'pizz', vol: -3, pan: -0.2, rev: 0.16, reg: ['G3', 'G4'], voices: 3, vel: 0.7 },
      cb: { inst: 'pizz', vol: -1, rev: 0.12, reg: 'G2', vel: 0.8 },
      baa: { inst: 'kazoo', vol: -2, pan: 0.6, rev: 0.24, vel: 0.7 },
      bells: { inst: 'tubular', vol: -8, pan: -0.3, rev: 0.4, reg: 'B3', vel: 0.85 },
      bass: { inst: 'synbass', vol: -2.5, reg: 'F#1', mono: true, vel: 0.83, lp: 2400, pump: true, eq: [['pk', 250, 0.9, -3]] },
      low: { inst: 'spicc', vol: -5, pan: -0.24, rev: 0.12, reg: 'F#2', vel: 0.8, in: 0.2, pump: true, eq: [['pk', 300, 0.9, -3]] },
      stab: { inst: 'stab', vol: -5, pan: 0.1, rev: 0.16, reg: ['F#3', 'A4'], voices: 4, vel: 0.8, in: 0.45, eq: [['pk', 330, 0.9, -3]] },
      bows: { inst: 'spicc', vol: -8, pan: 0.36, rev: 0.14, reg: ['F#3', 'A4'], voices: 2, vel: 0.68, in: 0.55, pump: true },
      kit: { inst: 'rock', vol: 0, rev: 0.07, vel: 0.82, mix: { h: -4, x: -2 } },
      trap: { inst: 'trap', vol: 0, rev: 0.07, vel: 0.84, mix: { h: -4 } },
      timp: { inst: 'timp', vol: -5, rev: 0.18, reg: 'F#2', vel: 0.82 },
      fx: { inst: 'orch', vol: -3.5, rev: 0.24, vel: 0.85 },
      desk: { inst: 'school', vol: -4, pan: 0.3, rev: 0.14, vel: 0.78 },
    },
    sections: {
      one: { bars: 2, chords: 'one', play: { org: 'one', pipes: 'one', hp: 'one', bells: 'toll1', kit: 'kitOne', laugh: 'haO', fx: '~ thunder', timp: '~ roll', bass: '~ stop', desk: 'tally1' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.2, -0.8] } }, play: { org: 'count', pipes: 'count', hp: 'count', tpt: 'count', brass: 'count', calc: 'check', bells: 'tollA', bass: 'marc*4', low: 'marc8*4', acc: 'chop*4 ~ chop*2 ~', stab: 'hits', bows: 'web*4 ~ web*2 ~', kit: { 0: ['tk tk2', 'crash'], 0.62: ['tb tb2', 'crash'] }, laugh: '~*4 ha ~*3', fx: '~*4 thunder ~*3', timp: 'timpH', desk: 'tallyA ~*4' } },
      A2: { bars: 8, chords: 'A2', auto: { all: { vol: [-0.6, -0.4] } }, play: { org: 'count2', pipes: 'count2', hp: 'count2', tpt: 'count2', brass: 'count2', calc: 'check', crowd: { 0.6: 'longs*4 ~ longs*2 ~' }, bells: 'tollA', bass: 'marc*4', low: 'marc8*4', acc: 'chop*4 ~ chop*2 ~', stab: 'hits', bows: 'web*4 ~ web*2 ~', kit: { 0: ['tk tk2', 'crash'], 0.62: ['tb tb2', 'crash'] }, laugh: '~*4 ha ~*3', fx: '~*4 thunder ~*3', timp: 'timpH', desk: 'tallyA ~*4' } },
      tango: { bars: 8, chords: 'tango', play: { str: 'tango', acc: 'tango', tpt: { 0.5: 'tango' }, pipes: 'tango', calc: 'checkT', bass: 'hab*3 ~ stopE', low: 'hab*3 ~ stopE', org: 'stab3*7 hit', stab: 'stab3*7 hit', bows: 'run*7 ~', kit: { 0: ['hb*3 hbE', 'crash'], 0.62: ['hbB*3 hbE', 'crash'] }, desk: 'tallyT', fx: 'whip*7 ~', timp: '~*7 stopE' }, vol: { org: -10, stab: -2, pipes: -3, tpt: 1, str: 2, acc: 1 } },
      sheep: { bars: 16, beats: 3, key: 'G major', chords: 'sheep', auto: { all: { vol: [3, 3] } }, play: { clar: 'sheep', cel: 'sheep', oo: 'hoo*15 ~', pizz: 'pah*14 ~*2', cb: 'um*15 ~', baa: 'baa', desk: 'wool*14 ~*2', fx: 'wakeF', timp: 'wakeT' } },
      down: { bars: 4, chords: 'down', play: { org: 'down', pipes: 'down', hp: 'down', tpt: 'down', brass: 'down', kit: 'downK', bass: 'downL', low: 'downL', desk: 'tally', bells: 'toll1 ~*3', timp: '~*3 roll' } },
      /* ---- round two: do not do this at home */
      zero: { bars: 2, key: 'F minor', chords: 'zero', play: { org: 'xb', choir: 'E4! - - - . . . . | .', calc: 'ohno', kit: 'zeroK', fx: ['gong ~', '~ revc'], hp: 'runup', bells: 'toll1 ~', timp: 'bang roll', bass: 'stop ~', stab: 'hit ~', laugh: 'hit ~' } },
      half: { bars: 16, key: 'F minor', chords: 'half', play: { choir: 'half', org: 'half', pipes: 'half', brass: 'half', hp: 'halfE', calc: 'halfE', trap: { 0: 'trap*3 trapE trapE', 0.72: 'trap2*3 trapE' }, bass: 'slide*3 slideB slide*4', low: { 0.4: 'marcB' }, bows: 'run', laugh: '~*8 ha2 ~*6', fx: 'boom ~*7 thunder2 ~*6', bells: 'toll', timp: 'bang ~*6 roll bang ~*6 roll', stab: 'hit ~' }, vol: { laugh: 1 } },
      stairs: { bars: 8, key: 'F minor', chords: 'stairs', play: { brass: { 0: 'st1' }, choir: 'st1', org: 'st1', pipes: 'st2n', hp: 'st2', tpt: 'st2', bass: 'marc*4', low: 'marc8*4', bows: 'web*4 ~ web*2 ~', trap: { 0: 'run4*2 trapL run4', 0.72: 'run4*2 trapL run4' }, laugh: '~*4 ha ~*3', fx: '~*4 thunder ~*3', timp: 'timpH', desk: 'tallyA ~*4' }, vol: { org: -4, choir: -4, brass: -2, pipes: 4, tpt: 2, hp: 2, bows: -2 } },
      limit: { bars: 8, key: 'F minor', chords: 'limit', auto: { all: { vol: [2, 0] } }, play: { bells: 'struck', timp: 'struckT', fx: 'struckD', str: 'limit', desk: 'clock*7 ~', low: '~*4 pedal8*2 marc8', kit: 'limK', oo: 'swell', calc: '. | . | . . . . . . C6 . | . | . | . | . | .' }, vol: { bells: 4, str: -1 } },
      sum: { bars: 8, key: 'F minor', chords: 'sum', play: { str: 'tangoF', brass: 'tangoF', choir: 'tangoF', pipes: 'tangoF', acc: 'tangoU', tpt: 'tangoU', calc: 'checkS', bass: 'hab*3 ~ stopE', low: 'marc8*3 ~ stopE', org: 'stab3*7 hit', stab: 'stab3*7 hit', bows: 'web*7 ~', trap: 'run4*3 trapE', kit: 'crash', timp: '~*7 stopE', fx: 'gong ~*7' }, vol: { org: -8, choir: -2 } },
      sum2: { bars: 8, key: 'F minor', chords: 'sum2', play: { org: 'sum2', pipes: 'sum2', hp: 'sum2', brass: 'sum2', choir: 'sum2', tpt: 'sum2u', calc: 'checkF', bells: 'tollA', bass: 'marc*4', low: 'marc8*4', acc: 'chop*4 ~ chop*2 ~', stab: 'hits', bows: 'web*4 ~ web*2 ~', trap: 'run4*2 trapL trapE', kit: 'crash', laugh: '~*4 ha ~*3', fx: '~*4 thunder ~*3', timp: 'timpH', desk: 'tallyA ~*4' }, vol: { choir: -2 } },
    },
    theme: { inst: 'organ', vol: -1, tune: "B4 . B4 C#5 D5@4 | B4 C#5 D5 E5 F#5@4 | .@2 B4 C#5 D5 E5 F#5 G5 | A#5@6 .@2" },
    form: 'one A A2 tango sheep down zero half stairs limit sum sum2', loop: 'A', rounds: 'one:A zero:half', count: 'harpsi', voice: 'org pipes str clar choir tpt',
    sting: {
      score: { q: 4, len: 1, play: [['harpsi', 'x3:6 x4:7 x5:7 x6:9', -3, { reg: ['F#4', 'F#5'] }], ['nes', "x5' x6' x7' x8'", -17, { reg: ['F#4', 'F#5'] }]] },
      combo: { q: 2, len: 2, play: [['trumpet', '5:9 b5:8 4:8 3:8 R:9 - - .', -3, { reg: 'B4', mono: 1 }], ['organ', "x:7 . . . x:9 - . .", -5, { reg: ['F#3', 'A4'], voices: 4 }], ['harpsi', 'x4 x5 x6 x7 x8:9 . . .', -6, { reg: ['F#4', 'F#5'] }], ['orch', 's s s s D!+c . . .', -5], ['chant', ". . . . x'! . x'! x'!", -5, { reg: ['B3', 'D5'], voices: 3 }]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
