/* DEATH — "Held Back". F minor, a New Orleans funeral at 100 that cannot keep a straight face.
 *
 * It begins with the tune of the game, once more, from memory: Ab f Ab f Ab, hold, and then the strike does not go up. It falls down the stairs and takes the drummer with it.
 * The band's own tune (kazoo) is a sigh in two bars, five notes that sag at the end, and every sigh starts one step lower than the last:
 *   C C Db C | Ab F~   Bb Bb C Bb | G E~   Ab Ab Bb Ab | F Db~   F F E C | F
 * Between the sighs an upright piano leans in with two notes and an eyebrow, up a fourth: "a-GAIN?" That is the odd idea:
 * the question is in every hole of the song, each time a bit higher, and after eight bars of mourning the band gives in,
 * turns the same tune over (now it climbs, F major, 126) and cuts loose down the street. Then they run out of breath,
 * bar by bar, slower and lower, somebody asks once more, and it starts over. So should you.
 * "river" is the lullaby from "sun" in victory: the tune of the game at half speed, in major. The clarinet remembers how it would have ended. Then somebody asks again.
 * The game plays this at intensity .2: everyone is there by then. Above: brass, gang shouts, a second drummer.
 * Whoever dies twice in a day hears it from another place: starts.
 * Form: fail 2 | dirge 8 | loose 8 | loose2 8 | puff 2 | puff2 2 | dirge2 8 | river 8 | loose3 8 | loose2 8 | puff 2 | puff2 2, back to the dirge (64 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.death = {
    name: 'Held Back', bpm: 100, beats: 4, key: 'F minor', swing: 0.655, space: 'class', gain: 7,
    delay: { time: 1, fb: 0.2, lp: 2200, hp: 500 }, lift: 'kit:c',
    chords: {
      fail: 'Fm | C7',
      dirge: 'Fm | % | C7 | % | Fm/Ab | Bbm | Db7 . C7 . | Fm . . F',
      river: 'Abadd9 | Ab/C | Ab . Bb7 Eb7 | Ab . Fm7 . | Dbmaj7 | % | Bbm7 | C7',
      loose: 'F | F . F7 . | Bb | F . C7 . | D7 | G7 | C7 | F . C7 .',
      loose2: 'F | F7 | Bb | Bdim7 | F/C . D7 . | G7 . C7 . | F | %',
      puff: 'F | Db7', puff2: 'Bbm | C7',
    },
    pat: {
      /* ---- once more, from memory. The strike slips */
      oops: "Ab4 F4? Ab4 F4? Ab4' . . . | . . . . . . . .", slip: "F3':6 . F3':6 . F3':7 . [. . . F3:1] C4/! | B3/ Bb3/ A3/ Ab3/ G3/? Gb3/? F3/>? -", slipB: "F2':6 . F2':6 . F2':7 . . F2 | - . . . . . C2' E2'", slipP: "F2'+F3':6 . F2'+F3':6 . F2'+F3':7 . . . | .", tss: { k: 'o.o.x...|........', t3: 'o.o.x...|........', s: '........|......rr', c: '.......o|........' }, lid: { L: '....x...|........', k: 'x.x.x...|........', e: '........|....x...', r: '.......x|........' },
      /* ---- the sigh */
      sigh: "C5 - - C5 Db5 - C5 - | Ab4 - F4> - - . . . | Bb4 - - Bb4 C5 - Bb4 - | G4 - E4> - - . . . | Ab4 - - Ab4 Bb4 - Ab4 - | F4 - Db4> - - . . . | F4 - - F4 E4 - C4 - | F4> - - - . . . .",
      sigh2: "C5 - - C5 Db5 - C5 - | Ab4 - F4> - - . F4' Ab4' | Bb4 - - Bb4 C5 - Bb4 - | G4 - E4> - - . E4' G4' | Ab4 - - Ab4 Bb4 [C5 Bb4] Ab4 - | F4 - Db4> - - . . . | F4 - [G4 F4] - E4 - C4 - | F4> - - - . . . .",
      /* ---- a-GAIN? */
      again: ". . . . . . . . | . . . . . C5' F5 - | . . . . . . . . | . . . . . G5' C6 - | . . . . . . . . | . . . . . F5' Bb5 - | . . . . . . . . | . C5' F5 . C5' F5 A5! -",
      again2: ". . . . . . . . | . . . . . C6' F6 - | . . . . . . . . | . . . . . G5' C6 - | . . . . . . . . | . . . . . Bb5' F6 - | . . . . . . . . | . C5' F5 C5' F5 C5' F5! A5!",
      /* ---- trombone mourns with its whole arm */
      sorry: "F3 - - - - - - - | F3/ - Ab3> - - . . . | E3 - - - - - - - | Bb3 - G3> - - . . . | C4 - - - - - - - | Db4 - Bb3> - - . . . | Ab3 - - - G3 - E3 - | F3 - - - . . . .",
      /* ---- the river: clarinet remembers better days, all four of them */
      river: "C5 - Ab4 - C5 - Ab4 - | C5 - - - - - Eb5/ - | - - - - D5 - Db5 - | C5 - - - Ab4 - - - | C5 - Ab4 - C5 - Ab4 - | C5 - - - - - F5/ - | - - - - Eb5 - Db5 - | Bb4 - G4 - [C4 E4 G4]@2 Bb4 C5",
      riverlow: "Eb4 - - - C4 - - - | Eb4 - - - - - Ab4 - | - - - - Ab4 - G4 - | Eb4 - - - C4 - - - | Ab4 - - - F4 - - - | F4 - - - - - C5 - | - - - - Bb4 - F4 - | E4 - . . . . . .",
      /* ---- cut loose: the same sigh, but somebody opened a window and it goes up */
      up: "C5 - - C5 D5 - Eb5 E5 | F5 - - C5' A4' . . . | D5 - - D5 F5 - D5 - | C5' A4' F4 - - . . . | D5 - - D5 E5 - F5 F#5 | G5 - - D5' B4' . . . | E5 - - E5 G5 - E5 - | F5! - - . . . C5' C5'",
      up2: "F5' F5' . F5' . D5' C5' A4' | Eb5' Eb5' . Eb5' . C5' A4' F4' | D5' D5' . D5' . F5' D5' Bb4' | D5 - - F5 - - Ab5 - | A5! - G5 F5 F#5 - E5 D5 | F5 - E5 D5 E5 - C5 - | F5! - . . . . . . | . . . . . . . .",
      noodle: ". . . . . A4 C5 D5 | F5 - [F5 G5 F5] C5 A4 - Eb5 - | D5 . . . . Bb4 D5 F5 | A5 - [G5 A5 G5] F5 E5 C5 Bb4 G4 | F#4 A4 C5 D5 F#5 - A5 - | G5 - F5 D5 B4 - G4 - | [G4 Bb4 C5] E5 G5 Bb5 - G5 E5 | F5 A5 C6 - Bb5 G5 E5 C5",
      noodle2: "A5 - . C6 - . A5 - | G5 - . A5 - . F5 - | F5 - . Bb5 - . F5 - | [Ab5 B5 D6]@2 [B5 Ab5 F5]@2 D5 - B4 - | C5 F5 A5 C6 A5 F#5 D5 C5 | B4 D5 F5 G5 Bb5 G5 E5 C5 | A5! - . . . . . . | . . . . . . . .",
      slide: "F3 - A3 - C4 - A3 - | A3 - C4 - Eb4> - . . | D4 - Bb3 - F3 - Bb3 - | C4 - A3 - G3 - E3 - | F#3 - A3 - C4 - D4 - | D4 - B3 - F3 - G3 - | Bb3 - G3 - C4/ - Bb3 - | A3 - C4/ - Bb3 - G3 -",
      slide2: "C4/ - - F3 - - A3 - | C4/ - - F3 - - Eb4 - | D4/ - - Bb3 - - D4 - | D4 - - B3 - - Ab3 - | C4 - F4/ - F#4 - D4 - | B3 - G3 - Bb3 - C4 - | F4! - . . . . . . | . . . . . . . .",
      /* the stop at the end of loose2: again, again, again */
      q1: ". . C5' F5 . C5' F5 .", q2: "C5' F5' C5' F5' C5' F5 A5! .",
      /* ---- out of breath */
      wilt: "C5 - - C5 D5 - C5 - | Ab4 - F4> - - . . .", wilt2: "Ab4 - - Ab4 Bb4 - Ab4 - | G4> - - - . . . .", lastask: '. | . . . . . G5 C6 -', wiltb: "R - . 5v - . R - | R - . 5v> - . . .", wiltb2: 'R - - - 5v> - - - | R - - - . . . .',
      /* ---- tuba */
      trudge: "R - . . 5v - . . | R - . . 5v - 7v' nb' | R - . . 5v - . . | R - . . 5v - 3' nb' | R - . . 5 - . . | R - . . 5v - n#' n#' | R - . . R - . . | R - . 5v' R - . nb'",
      oompah: "R . 5v . R . 5v nb | R . 5v . R . 3 nb | R . 5v . R . 5v nb | R . 5v . R . 3 nb | R . 5v . R . 3 nb | R . 5v . R . 3 nb | R . 5v . 3 . 5 nb | R . 5v . R . 5v nb",
      oompah2: "R . 5v . R . 5v . | R . 5v . 7v . 5v nb | R . 5v . R . 5v . | R . 3 . 5 . 6 nb | R . 5v . R . 3 nb | R . 5v . R . 3 nb | R! - . . . . . . | . . . . . . . nb",
      riverB: "Ab1 - . Eb2 Ab2 - . Eb2 | C2 - . Eb2 Ab2 - . C2 | Ab1 - . Eb2 Bb1 - Eb2 - | Ab1 - . Eb2 F2 - . C2 | Db2 - . Ab2 Db2 - . Ab2 | Db2 - . Ab2 Db2 - . C2 | Bb1 - . F2 Bb1 - . F2 | C2 - . . . . . .",
      /* ---- banjo: cannot be sad, has tried */
      plunk: ". . x' . . . x' . | . . x' . . . . .", plunkR: "x1' x2' x3' x2' x1' x2' x3' x4'", chunk: ". x' x' x'? . x' x' x'?", chunk2: "x' x'? x' x'? x' x'? x' x'?", chunkStop: "x' x'? x' x'? x' x'? x' x'? | % | % | % | % | % | x'! . . . . . . . | . . . . . . . .",
      stride: ". . x' . . . x' .", strideU: ". . x' x' . . x' .", gang: ". | . . . . . . x' x'! | . | . . . . . . x' x'!", stab: "x' . . x' . . x' . | . . x' . . x' . . | x' . . x' . . x' . | . . x' . x' . x'! .", stab2: "x' . . x' . . x' . | . . x' . . x' . . | x' . . x' . . x' . | x - - - - - . . | x' . . x' x' . . x' | x' . . x' x' . . x' | x'! . . . . . . . | . . . . . . x'! .",
      /* ---- drums: one man, black armband, enjoying himself in secret */
      slow: { k: 'x...x...|x...x..o', s: '......r.|......rr', p: '..x...x.' }, slow2: { k: 'x...x...|x...x..x', s: '..,.o.r.|..o...rr', p: '..x...x.' },
      line: { k: 'x..x..x.|x..x..xx', s: 'o.xo.xox|oxo.xoXo', p: '..x...x.' }, line2: { k: 'x..x..x.|x..x.xx.', s: 'oxooxoxo|xoxooxXx', r: 'x.xox.xo', p: '..x...x.' }, lineStop: { k: 'x..x..x.|x..x..xx|x..x..x.|x..x..xx|x..x..x.|x..x..xx|X.......|......x.', s: 'o.xo.xox|oxo.xoXo|o.xo.xox|oxo.xoXo|o.xo.xox|oxo.xoXo|X.......|......X.', c: '........|........|........|........|........|........|X.......|......X.' },
      riverK: { k: 'x.......|x.....o.', b: 'x...x...', p: '..x...x.', s: '........|......r.' }, press: { s: 'rrrrrrX.', k: 'x.....x.' }, tired: { k: 'x...x...|x.......', s: '..o...o.|..o.....', p: '..x...x.|........' }, tired2: { k: 'x.......|x.......', p: '..x...x.|..x.....' },
      hand: { l: '..x...x.' }, tamb: { m: 'xoxoxoxo' }, school: { L: '........|........|........|........|........|........|........|X.......' }, chalk: { y: '..x...x.|..x.xxx.', k: 'x.......|........' }, sigh_: { e: '........|........|........|........|........|........|........|...x....' },
    },
    tracks: {
      tuba: { inst: 'tuba', vol: -1, reg: 'F1', mono: true, vel: 0.76, rev: 0.06, gate: 0.94, push: 8, eq: [['pk', 270, 0.8, -4]] },
      kit: { inst: 'jazz', vol: 2, rev: 0.14, vel: 0.66, pan: -0.05 },
      cornet: { inst: 'trumpet', vol: -1, pan: 0.05, rev: 0.16, mono: true, legato: true, vel: 0.74, push: 6 },
      kazoo: { inst: 'kazoo', vol: 7, pan: 0.04, rev: 0.16, dly: 0.05, mono: true, legato: true, vel: 0.74, push: 14, hum: { t: 14 }, expr: 0.35, eq: [['pk', 2800, 0.7, -9], ['hs', 3600, 0.7, -5]] },
      ask: { inst: 'honky', vol: -1, pan: 0.34, rev: 0.2, dly: 0.1, vel: 0.78 },
      keys: { inst: 'honky', vol: -8, pan: 0.28, rev: 0.14, reg: ['C4', 'D5'], voices: 3, vel: 0.62, eq: [['pk', 320, 0.8, -3]] },
      banjo: { inst: 'banjo', vol: -4, pan: -0.45, rev: 0.12, reg: ['C4', 'E5'], voices: 3, vel: 0.68, strum: 10 },
      bone: { inst: 'trombone', vol: -6, pan: -0.25, rev: 0.18, mono: true, legato: true, glide: 170, vel: 0.7, push: 16, eq: [['pk', 290, 0.8, -5]] },
      clar: { inst: 'clarinet', vol: -2, pan: 0.2, rev: 0.22, mono: true, legato: true, vel: 0.74, push: 6 },
      desk: { inst: 'school', vol: 0, pan: -0.35, rev: 0.16, vel: 0.68 },
      hands: { inst: 'perc', vol: 0, pan: 0.3, rev: 0.18, vel: 0.6, in: 0.15 },
      brass: { inst: 'stab', vol: -5, pan: 0.08, rev: 0.2, reg: ['F3', 'A4'], voices: 4, vel: 0.72, in: 0.42 },
      gang: { inst: 'chant', vol: -4, rev: 0.28, reg: ['C4', 'C5'], voices: 3, vel: 0.75, in: 0.3 },
    },
    sections: {
      fail: { bars: 2, chords: 'fail', vol: { bone: 8 }, play: { cornet: 'oops', bone: 'slip', tuba: 'slipB', keys: 'slipP', kit: 'tss', desk: 'lid' } },
      dirge: { bars: 8, chords: 'dirge', vol: { bone: -2, banjo: -3 }, play: { tuba: 'trudge', kit: 'slow', kazoo: 'sigh', ask: 'again', banjo: 'plunk', bone: 'sorry', desk: 'chalk&sigh_' } },
      dirge2: { bars: 8, chords: 'dirge', play: { tuba: 'trudge', kit: 'slow2', kazoo: 'sigh2', ask: 'again2', banjo: 'plunk', bone: 'sorry', keys: 'stride', desk: 'chalk&sigh_' } },
      river: { bars: 8, chords: 'river', vol: { kazoo: -7, clar: 2, keys: -4, banjo: -2 }, play: { tuba: 'riverB', kit: 'riverK', clar: 'river', kazoo: 'riverlow', keys: 'strideU', banjo: 'plunkR', desk: 'chalk' } },
      loose: { bars: 8, bpm: 126, chords: 'loose', vol: { clar: -4, bone: -3 }, play: { tuba: 'oompah', kit: { 0: 'line', 0.6: 'line2' }, kazoo: 'up', cornet: 'up', clar: 'noodle', bone: 'slide', banjo: 'chunk', keys: 'stride', hands: 'hand&tamb', brass: 'stab', gang: 'gang' } },
      loose2: { bars: 8, bpm: 126, chords: 'loose2', vol: { clar: -3, bone: -3 }, play: { tuba: 'oompah2', kit: 'lineStop', kazoo: ['up2', '~*6 q1 q2'], cornet: 'up2', clar: 'noodle2', bone: 'slide2', banjo: 'chunkStop', keys: 'stride*6 ~*2', ask: '~*6 q1 q2', hands: 'hand*6 ~*2', brass: 'stab2', gang: '~*4 gang', desk: 'school' } },
      loose3: { bars: 8, bpm: 126, chords: 'loose', play: { tuba: 'oompah', kit: 'line2', clar: 'up', cornet: 'up', kazoo: '. . . . . . . C4\' | F4 - - A4\' . . . . | . . . . . . . Bb4\' | A4 - - C5\' . . . . | . . . . . . . D5\' | D5 - - B4\' . . . . | Bb4 - - C5 - - Bb4 - | A4! - - . . . C5\' C5\'', bone: 'slide', banjo: 'chunk2', keys: 'strideU', hands: 'hand&tamb', brass: 'stab', gang: 'gang' } },
      puff: { bars: 2, bpm: 108, chords: 'puff', play: { tuba: 'wiltb', kit: 'tired', kazoo: 'wilt', banjo: 'plunk', bone: 'F3 - - - A3 - - - | Ab3 - F3> - - . . .', keys: 'stride ~' } },
      puff2: { bars: 2, bpm: 84, chords: 'puff2', play: { tuba: 'wiltb2', kit: 'tired2', kazoo: 'wilt2', bone: 'F3 - - - Db3 - - - | E3> - - - . . . .', ask: 'lastask', desk: { e: '........|...x....' } } },
    },
    form: 'fail dirge loose loose2 puff puff2 dirge2 river loose3 loose2 puff puff2', loop: 'dirge', starts: 'fail river dirge2',
    sting: { score: { q: 4, len: 1, play: [['honky', 'x2:7 . x4:9 .', -3, { reg: ['C5', 'D6'] }]] } },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
