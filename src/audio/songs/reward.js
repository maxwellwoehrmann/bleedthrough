/* REWARD — "One of These". E lydian, five beats to the bar, 144. A small glow while paper lies on the desk and you make up your mind.
 *
 * Why five: X o X o X are five notes, and so is the way down. The tune of the game lies in a bar of five as if it had been cut for it. And cut it is: three scraps of
 * paper, three voices, left, middle and right.   kalimba  G# E G# E G#  |  celesta  . . . . B~ |  harp  A# A G#  E.   Whoever you listen to has a third of it.
 * In "thru" every bar has a strike of its own. In "round" they lie on top of each other, another six bars in three lines that all fit:
 *   1  E F# B | A# F# C#      2  G# F# | F# E D#      3  B B D# | C# C# F#
 * and whoever you listen to is the best one. The chord underneath hardly ever comes home (E, F# over E), because you have not chosen yet. Halfway all of it is lifted
 * a minor third to G and set down again.
 * It is on for ten seconds at a time, after every fight, so it begins with the tune wherever it begins (starts). No paper and no candy in the band: they are on the desk.
 * The game plays this at intensity .2. Above: snaps, strings.
 * Form: torn 8 | thru 4 | round 12 | lifted 12 | wish 8 | torn2 8 | thru2 4 | breath 4, and again (60 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.reward = {
    name: 'One of These', bpm: 144, beats: 5, key: 'E major', space: 'plate', gain: 6,
    delay: { time: 1.5, fb: 0.34, lp: 4200, hp: 600 },
    chords: {
      torn: 'E6/9 | % | % | F#/E | C#m7 | % | B7 | %', thru: 'E6/9 | A6 | F#9 | B7',
      round: 'E6/9 | F#/E', lifted: 'G6/9 | A/G',
      wish: 'C#m7 | G#m7 | A6 | Bsus4 | C#m7 | F#9/A# | A6 | Bsus4',
      breath: 'E6/9 | F#/E | E6/9 | Bsus4',
    },
    pat: {
      /* ---- the tune of the game in three scraps: X o X o X. The strike, and it waits for it. The way down */
      xox: 'G#5 E5? G#5 E5? G#5 | . | . | . | G#5 E5? G#5 E5? G#5 | . | . | .', strike: '. | . . . . B5! | - - - - . | . | . | . . . . C#6! | - - - - . | .', down: '. | . | . . A#5 A5 G#5 | E5 - - - - | . | . | . . B5 A5 F#5 | D#5 - - - -',
      /* one strike a bar, another voice each time, and all of them down the stairs */
      t1: 'G#5 E5? G#5 B5! - | - - . . . | . | D#6 C#6 B5 G#5 F#5', t2: '. | A5 E5? A5 C#6! - | - - . . . | D#6 C#6 B5 G#5 F#5', t3: '. | . | G#5 E5? G#5 E6! - | D#6 C#6 B5 G#5 F#5',
      /* ---- the round, whole, as each voice sings it */
      song: 'E5 . F#5 B5 - | A#5 . F#5 C#5 - | G#5 - . F#5 - | F#5 - . E5 D#5 | B4 B4 . . D#5 | C#5 C#5 . . F#4',
      songG: 'G5 . A5 D6 - | C#6 . A5 E5 - | B5 - . A5 - | A5 - . G5 F#5 | D5 D5 . . F#5 | E5 E5 . . A4',
      ask: 'E5 . F#5 B5 - | A#5 . F#5 C#5 -', askG: 'G5 . A5 D6 - | C#6 . A5 E5 -',
      head: 'E5 . F#5 B5 - | A#5 . F#5 C#5 - | G#5 - . F#5 - | F#5 - . E5 D#5', headG: 'G5 . A5 D6 - | C#6 . A5 E5 - | B5 - . A5 - | A5 - . G5 F#5',
      last: '. . . . . | . | G#5 E5? G#5 E5? G#5 | . . . . B5!',
      wish: 'G#5 - - - E5 | D#5 - - B4 - | C#5 - - E5 G#5 | F#5 - - - - | G#5 - - - B5 | A#5 - - F#5 - | E5 - G#5 C#6 - | B5 - - - -',
      echo: '. | . . . . [G#5 B5] | . | . . . . [B5 F#5] | . | . . . . [C#6 A#5] | . | . . . [F#5 A5] [C#6 E6]',
      /* ---- underneath */
      floor: 'R - - R - | R - - . 5v', floorW: "R - - 5v - | R - - . nb | R - - 5v - | R - - R -", floorT: "R - - R' . | R - - 5v' . | R - - R' . | R - - . nb'", heart: { k: 'x.....x...', x: '....o...o.' }, snap: { n: '....x...x.' },
      web: 'x1:5 x3:3 x2:3 x4:4 x3:3 x2:3 x5:5 x4:3 x3:4 x2:3', web2: 'x1:5 . x2:3 x4:4 . x3:3 x5:5 . x3:4 .',
      air: 'x', oo: 'G#4+B4 | F#4+A#4+C#5 | G#4+C#5 | F#4+A#4+C#5', ooG: 'B4+D5 | A4+C#5+E5 | B4+E5 | A4+C#5+E5', ooW: 'x',
      spark: 'x4 . . . . | . . . x6 . | . | . x5 . . . | . . x7 . . | .', spark2: 'x4:5 x5:4 x6:5 x7:6 x8:7 | . | . | . | . . . x5 x6 | x7 . . . .', sparkT: '. | . . . . x6 | . | . | . | . . . . x7 | . | .', sparkU: '. . . x5 . | . . . x6 . | . . . x7 . | .',
      shaker: { s: 'xooxooxoxo' }, ting: { e: 'x.........|..........|..........|..........|..........|..........' }, tingT: { e: '..........|........x.|..........|..........|..........|........x.|..........|..........' }, wood: { w: 'x.....o...|...o....o.' },
    },
    tracks: {
      floor: { inst: 'upright', vol: -3, reg: 'B1', mono: true, vel: 0.64, rev: 0.06, drive: 0.15, eq: [['pk', 700, 0.7, 4]] },
      one: { inst: 'kalimba', vol: 4, pan: -0.55, rev: 0.2, dly: 0.16, vel: 0.78 },
      two: { inst: 'celesta', vol: -0.5, oct: 1, pan: 0, rev: 0.26, dly: 0.1, vel: 0.74 },
      three: { inst: 'harp', vol: 2, oct: -1, pan: 0.55, rev: 0.24, dly: 0.14, vel: 0.75 },
      keys: { inst: 'epiano', vol: -1, pan: 0.12, rev: 0.2, reg: ['G#3', 'B4'], voices: 4, vel: 0.5, chorus: 0.6, eq: [['pk', 320, 0.8, -4]] },
      glow: { inst: 'glass', vol: -17, rev: 0.4, reg: ['E4', 'E5'], voices: 3 },
      oo: { inst: 'choiroo', vol: -12, rev: 0.42, reg: ['E4', 'E5'], voices: 3, legato: true, att: 0.3 },
      perc: { inst: 'perc', vol: 4, pan: 0.3, rev: 0.2, vel: 0.6 },
      heart: { inst: 'jazz', vol: 1, rev: 0.12, vel: 0.66, in: 0.18 },
      spark: { inst: 'glock', vol: -3.5, pan: 0.35, rev: 0.4, dly: 0.2, reg: ['E5', 'E6'], voices: 4, vel: 0.6, in: 0.12 },
      silk: { inst: 'strings', vol: -8, pan: -0.15, rev: 0.36, reg: ['B3', 'G#4'], voices: 3, vel: 0.5, att: 0.4, rel: 0.7, in: 0.45, enter: 4 },
    },
    sections: {
      torn: { bars: 8, chords: 'torn', play: { one: 'xox', two: 'strike', three: 'down', floor: 'floorW', keys: 'web2', glow: 'air', perc: 'tingT', spark: 'sparkT', silk: 'air' } },
      thru: { bars: 4, chords: 'thru', play: { one: 't1', two: 't2', three: 't3', floor: 'floorT', keys: 'web', glow: 'air', oo: 'ooW', perc: 'shaker', heart: 'heart', spark: 'sparkU', silk: 'air' } },
      round: { bars: 12, chords: 'round', play: { one: 'song*2', two: '~*2 song head', three: '~*4 song ask', floor: 'floor', keys: 'web', glow: 'air', oo: '~*4 oo*2', perc: '~*4 shaker*8', heart: { 0: '~*6 heart*6', 0.5: 'heart&snap' }, spark: 'spark', silk: 'air' } },
      lifted: { bars: 12, chords: 'lifted', play: { one: 'songG*2', two: 'askG songG headG', three: 'headG songG askG', floor: 'floor', keys: 'web', glow: 'air', oo: 'ooG', perc: 'shaker&wood', heart: 'heart&snap', spark: 'spark2', silk: 'air' } },
      wish: { bars: 8, chords: 'wish', play: { oo: 'ooW', two: 'wish', one: 'echo', floor: 'floorW', keys: 'web2', glow: 'air', three: 'x1 x2 x3 x4 x5 | . | x1 x2 x3 x4 x5 | . ', heart: 'heart', silk: 'air', perc: 'ting ~*2' } },
      torn2: { bars: 8, chords: 'torn', play: { three: 'xox', one: 'strike', two: 'down', floor: 'floorW', keys: 'web', glow: 'air', oo: 'ooW', perc: 'shaker&tingT', heart: 'heart&snap', spark: 'sparkT', silk: 'air' } },
      thru2: { bars: 4, chords: 'thru', play: { three: 't1', one: 't2', two: 't3', floor: 'floorT', keys: 'web', glow: 'air', oo: 'ooW', perc: 'shaker&wood', heart: 'heart&snap', spark: 'sparkU', silk: 'air' } },
      breath: { bars: 4, chords: 'breath', play: { two: 'last', floor: 'R - - - - | R - - - - | R - - - - | R - - 5v -', keys: 'web2*3 ~', glow: 'air', oo: 'x | x | x | x', three: '. | . | . | x1 x2 x3 x4 x5' } },
    },
    form: 'torn thru round lifted wish torn2 thru2 breath', loop: 'torn', starts: 'torn round torn2 wish thru lifted',
    sting: { score: { q: 4, len: 1, play: [['celesta', 'x3:6 x4:6 x5:7 x6:9', -4, { reg: ['G#4', 'A#5'] }]] } },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
