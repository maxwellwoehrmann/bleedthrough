/* THE MAESTRO — "Wave Arms, Look Angry". D major at 144, the grandest key there is, played by the grandest orchestra in the building. It would be perfect if nobody conducted it.
 *
 * All he knows is what it says on his cue card, so the tune is what his arms do, one note for every wave:  DOWN  left  right  UUUP!  and the violins tumble back down to where he wants
 * them next, every time one stair higher:
 *   D A F# D' - C# B A G F# E | E B G E' - D C# B A G F# | F# D' A F#' - G F# E D C# B | A C# E A#!! (that was not it) A A D
 * He points up on the fourth beat, so that is where the cymbals come. They are supposed to come on the first. Nobody dares to tell him.
 * "aria" is the second tune, as wide as his mouth. "cresc" is the one trick of the old Italians, the same two bars again and again, each time with more people in it, up to the
 * biggest entrance of the evening, and he turns round and points at: second grade. One recorder, E flat major, a toy piano and a triangle. That is the bridge. Then he breaks a breadstick.
 * Round two, the hair has mouths and all of them can sing: G minor, half time, a requiem. A choir and an organ say DOWN left right UP and mean it, and then they do the aria, too.
 * In "lost" he has lost his place. Everybody tries the first four notes, somebody in the wrong key, and somebody plays what everybody is humming today.
 * "presto" is G major and both tunes at once. The ending ends, and ends, and ends, and then on the wrong chord, with all of his might.
 *   0.0  breadstick, trumpet, piccolo, tuba, snare     0.2 horns    0.3 kit     0.4 trombones     0.5 violins that run     0.6 bass     0.7 organ     0.8 everybody
 * Form: tap 2 | A 8 | A2 8 | aria 8 | cresc 8 | solo 8, back to A (40) || hair 2 | dies 8 | dies2 8 | lost 8 | presto 8 | presto2 8 | end 4, back to dies (44)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_music = {
    name: 'Wave Arms, Look Angry', bpm: 144, beats: 4, key: 'D major', space: 'hall', gain: 0,
    delay: { time: 0.75, fb: 0.2, lp: 3000, hp: 600 }, tone: [7600, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.22, rel: 0.11 },
    chords: {
      tap: 'A7 | D . A7 .',
      A: 'D | % | Em7 . A7 . | A7 | D/F# | G | A7 | A7 . D .', A2: 'D | % | Em7 . A7 . | A7 | D/F# | G . Gm . | A7 | A7 . D .',
      aria: 'G | % | D | % | Bm | G | E7 | A7',
      cresc: 'D | A7 | D | A7 | D | A7 | D A7 D A7 | A7',
      solo: 'Eb | % | Fm7 . Bb7 . | Bb7 | Eb/G | Ab | Bb7 | Eb . A7 .',
      hair: 'C#dim7 | D7',
      dies: 'Gm | Gm/F | Am7b5 | D7 | Gm/Bb | Cm7 | D7 | Gm', dies2: 'Eb | % | Bb/D | % | Gm | Eb | A7 | D7',
      lost: 'Gm | % | Abm | D7 | Gm | Gm/F | Eb | D7',
      presto: 'G | % | Am7 . D7 . | D7 | G/B | C | D7 | D7 . G .', presto2: 'G | % | Am7 . D7 . | D7 | G/B | C . Cm . | D7 | D7 . G .',
      end: 'D7 . G . | D7 . G . | D7 G D7 G | Ab . D7 .',
    },
    pat: {
      /* ---- down, left, right, up */
      wave: 'D4! . A4 . F#4 . D5! - | - - C#5 B4 A4 G4 F#4 E4 | E4! . B4 . G4 . E5! - | - - D5 C#5 B4 A4 G4 F#4 | F#4! . D5 . A4 . F#5! - | - - G5 F#5 E5 D5 C#5 B4 | A4! . C#5 . E5 . A#5! - | A5! . A5 . D5! . . .',
      wave2: 'D4! . A4 . F#4 . D5! - | - - C#5 B4 A4 G4 F#4 E4 | E4! . B4 . G4 . E5! - | - - D5 C#5 B4 A4 G4 F#4 | F#4! . D5 . A4 . F#5! - | - - G5 F#5 G5 D5 Bb4 G4 | A4! . C#5 . E5 . G5! - | F#5! . E5 . D5! . . .',
      wave3: 'G4! . D5 . B4 . G5! - | - - F#5 E5 D5 C5 B4 A4 | A4! . E5 . C5 . A5! - | - - G5 F#5 E5 D5 C5 B4 | B4! . G5 . D5 . B5! - | - - C6 B5 A5 G5 F#5 E5 | D5! . F#5 . A5 . C#6! - | D6! . D6 . G5! . . .',
      wave4: 'G4! . D5 . B4 . G5! - | - - F#5 E5 D5 C5 B4 A4 | A4! . E5 . C5 . A5! - | - - G5 F#5 E5 D5 C5 B4 | B4! . G5 . D5 . B5! - | - - C6 B5 C6 G5 Eb5 C5 | D5! . F#5 . A5 . C6! - | B5! . A5 . G5! . . .',
      kid: 'Eb5 . Bb5 . G5 . Eb6 - | - - D6 C6 Bb5 Ab5 G5 F5 | F5 . C6 . Ab5 . F6 - | - - Eb6 D6 C6 Bb5 Ab5 G5 | G5 . Eb6 . Bb5 . G6 - | - - Ab6 G6 F6 Eb6 D6 C6 | Bb5 . D6 . F6 . B6 - | Bb6 . Bb6 . Eb6 . . .',
      dies: 'G4! - D5 - Bb4 - G5! - | - - F5 Eb5 D5 C5 Bb4 A4 | A4! - Eb5 - C5 - A5! - | - - G5 F#5 Eb5 D5 C5 A4 | Bb4! - G5 - D5 - Bb5! - | - - C6 Bb5 A5 G5 F5 Eb5 | D5! - F#5 - A5 - C6! - | Bb5! - A5 - G5! - - .',
      /* ---- as wide as his mouth */
      aria: 'B4 - - - D5 - - G5/ | F#5 - E5 - D5 - - - | A4 - - - D5 - - F#5/ | E5 - D5 - A4 - - - | D5 - - - F#5 - - B5/ | A5 - G5 - D5 - - - | E5 - - F#5 G#5 - - B5 | A5! . A5 . A5 - G5 E5',
      ariaM: 'G4 - - - Bb4 - - Eb5 | D5 - C5 - Bb4 - - - | F4 - - - Bb4 - - D5 | C5 - Bb4 - F4 - - - | Bb4 - - - D5 - - G5 | F5 - Eb5 - Bb4 - - - | C#5 - - D5 E5 - - G5 | F#5! - F#5 - F#5 - Eb5 C5',
      both: 'B4 - - - D5 - - G5 | F#5 - E5 - D5 - B4 - | A4 - - - C5 - - F#5 | E5 - D5 - C5 - A4 - | B4 - - - D5 - - G5 | E5 - - - G5 - - C6 | A5 - - - F#5 - - D5 | F#5 . F#5 . G5 - - .',
      sigh: '. | . . . . . [A5 G5] F#5 E5 | . | . . . . . [F#5 E5] D5 C#5 | . | . . . . . [B5 A5] G5 F#5 | . | .',
      /* ---- they run. One line, never more */
      run: ". | D5 . . . D5' C#5' B4' A4' B4' C#5' D5' E5' F#5' G5' A5' B5' | . | E5 . . . E5' D5' C#5' B4' C#5' D5' E5' F#5' G5' A5' B5' C#6' | . | G5 . . . B5' A5' G5' F#5' G5' A5' B5' C#6' D6' C#6' B5' A5' | . | . . . . . . . . D6' C#6' B5' A5' G5' F#5' E5' C#5'",
      runG: ". | G5 . . . G5' F#5' E5' D5' E5' F#5' G5' A5' B5' C6' D6' E6' | . | A5 . . . A5' G5' F#5' E5' F#5' G5' A5' B5' C6' D6' E6' F#6' | . | C6 . . . E6' D6' C6' B5' C6' D6' E6' F#6' G6' F#6' E6' D6' | . | . . . . . . . . G6' F#6' E6' D6' C6' B5' A5' F#5'",
      noodle: "G4 A4 Bb4 A4 G4 F#4 G4 Bb4 D5 C#5 D5 Eb5 D5 C5 Bb4 A4 | G4 A4 Bb4 C5 D5 Eb5 F5 D5 Eb5 D5 C5 Bb4 C5 Bb4 A4 G4 | A4 Bb4 C5 Bb4 A4 G#4 A4 C5 Eb5 D5 Eb5 F5 Eb5 D5 C5 Bb4 | A4 C5 D5 Eb5 F#5 G5 F#5 Eb5 D5 Eb5 D5 C5 Bb4 C5 Bb4 A4 | Bb4 C5 D5 C5 Bb4 A4 Bb4 D5 G5 F#5 G5 A5 G5 F5 Eb5 D5 | C5 D5 Eb5 F5 G5 A5 Bb5 G5 A5 G5 F5 Eb5 F5 Eb5 D5 C5 | D5 Eb5 F#5 G5 A5 G5 F#5 Eb5 D5 C5 D5 Eb5 F#5 G5 A5 F#5 | G5 F#5 Eb5 D5 C5 Bb4 A4 F#4 G4 . . . . . . .",
      arpM: 'x1 x2 x3 x4 x3 x2 x3 x4 x5 x4 x3 x2 x3 x4 x3 x2',
      /* ---- the same two bars again, with more people */
      fuss: "F#4' F#4' G4' F#4' E4' F#4' D4' D4' | E4' E4' F#4' E4' C#4' E4' A4' .", fuss2: "F#5' F#5' G5' F#5' E5' F#5' D5' D5' | E5' E5' F#5' E5' C#5' E5' A5' .", fussT: "F#5! F#5' G5' F#5' E5! F#5' D5' D5' | E5! E5' F#5' E5' C#5! E5' A5' .", fuss4: "F#5! . E5! . F#5! . G5! . | A5! . C#6! . E6! - - .",
      /* ---- brass, being right behind him. The stab is on the up */
      up: "x' . . . . . x! - | - . . . . . . . | x' . . . . . x! - | - . . . . . . . | x' . . . . . x! - | - . . . . . . . | x' . . . . . x! - | x! . x! . x! . . .", upR: 'R . . . . . R! - | - . . . . . . . | R . . . . . R! - | - . . . . . . . | R . . . . . R! - | - . . . . . . . | R . . . . . R! - | R! . R! . R! . . .',
      late: ". | . . . D3! . . . . | . | . . . E3! . . . . | . | . . . G3! . . . . | . | . . . . . . Eb3/ D3!",
      pah: ". x' . x' . x' . x'", oom: "R' . 5v' . R' . 5v' .", oomE: "R' . 5v' . R' . n#' nb'", pahs: ". . x' . . . x' .", gallop: "R' . R' R' 5' . R' R'", eight: "R' R' R' R' R' R' R' R'", eightE: "R' R' R' R' R' R' n# nb", pads: 'x@8', half: 'x@4 x@4', long: 'R@8', grow: "x' . . . x' . . . | x' . . . x' . . . | x' . x' . x' . x' . | x! . x! . x! - - .", growR: "R' . . . R' . . . | R' . . . R' . . . | R' . R' . R' . R' . | R! . R! . R! - - .",
      slow: 'R! - - - - - R - | R - - - R - nb -', dirge: 'R! - - . R - R - | R! - - . R - n# nb', ha: ". | . . . . x' . x' . | . | . . . . x' . x' . | . | . . . . x' . x' x' | . | . . . . . . . .", ohh: 'x@8', stabs: '. . . . . . x! - | - . . . . . . .',
      fall: 'G5! - F5 - E5 - C#5 - | C5 - A4 - F#4 - D4 -', slither: 'Bb5 A5 G5 F#5 G5 F5 E5 Eb5 E5 Eb5 D5 C#5 D5 C5 Bb4 A4 | C5 B4 Bb4 A4 Bb4 A4 Ab4 G4 A4 Bb4 C5 D5 Eb5 F#5 A5 C6',
      /* ---- has anybody seen the page? */
      lost1: "G3' . D4' . Bb3' . G4 - | -", lost2: ". | . . . . . G2' . D3' | . | . . . . . . . . ", lost3: ". | . | G#4' . D#5' . B4' . G#5 - | - . . . . . . .", today: '. | . | . | . | Bb4 G4 Bb4 G4 Bb4 . . D5 | - - Db5 C5 Bb4 G4 . . | . | .',
      find: '. | . | . | . | . | . | . . . . Bb4:4 C5:4 D5:5 Eb5:5 | D5:5 E5:5 F#5:6 G5:6 A5:7 B5:7 C6:8 C#6:9', findL: 'R:3 . . . | . | R:3 . . . | . . . . | R:3 . . . | R:3 . . . | [R:4 R:4 R:4 R:4]*2 [R:5 R:5 R:5 R:5]*2 | [R:6 R:6 R:6 R:6]*2 [R:7 R:7 R:8 R:8]*2',
      /* ---- the endings */
      amen: 'F#5! . . . G5! - - . | A5! . . . B5! - - . | C6! . B5! . F#5! . G5! . | Ab5! - - . F#5! . . .', amenX: 'x! . . . x! - - . | x! . . . x! - - . | x! . x! . x! . x! . | x! - - . x! . . .', amenR: 'R! . . . R! - - . | R! . . . R! - - . | R! . R! . R! . R! . | R! - - . R! . R R', amenF: ". . . . . . . . | . . [G5 A5 B5 C6] D6' . . . . | . | . . . . [D5 E5 F#5 G5] [A5 Bb5 C6 C#6]",
      upLast: 'R! . R! . R! . . .', upX: "x! . x! . x! . . .", upTimp: 'R! . R! . R! . R R', fanf: 'A4! . A4 . A4 . C#5 E5', growE: "R' . R' . R' . R' . | R! . R! . R! - - .", growX: "x' . x' . x' . x' . | x! . x! . x! - - .", lastR: 'R! . R! . R! . . .', hits4: "x! . x' . x' . x' .", find1: '. . . . A4:5 B4:6 C5:7 C#5:8', last3: { r: '........X.X.X...' }, run2: '. . . . . . . . D5 E5 F#5 G5 A5 B5 C#6 C#6',
      tada: '. . . . . . x! - | - - - . x! . x! .', tadaR: '. . . . . . R! - | - - - . R! . R! .', tadaT: '. . . . . . C#5! - | D5! - - . A4 B4 C#5 C#5',
      /* ---- a breadstick on a music stand. school: r ruler, t tap, k knock, e a dropped pencil, y keys */
      stick: { r: 'X...X...X.......|................' }, time: { r: 'x...o...o...x...' }, snap: { r: '................|................|................|................|................|................|................|........X.X.X...', z: '................|................|................|................|................|................|................|..............X.', e: '................|..........x.....|................|................|................|................|................|................' },
      where: { r: '................|............x.x.|................|X.X.X.X.........|o...o...o...o...|o...o...o...o...|x...x...x...x...|x...x...x...x...', p: 'x...x...x...x...|x...x...x.......|x...x...x...x...|................|................|................|................|................' }, ding: { e: '........x.......|................' },
      /* ---- galop. orch: s snare, c cymbals (on the up), b bass drum, D taikos, w whip, G gong */
      trot: { s: 'x.oox.oox.oox.oo|x.oox.oox.oox.oo|x.oox.oox.oox.oo|x.oox.oox.ooxxxx' }, clash: { c: '............X...|................', b: 'x...........X...|x.......x.......' }, clashE: { c: '............X...|x...x...X.......', b: 'x...........X...|x...x...x.......' },
      swell: { s: '................|................|x...x...x...x...|x...x...x...x...|x.oox.oox.oox.oo|x.oox.oox.oox.oo|x.xxx.xxx.xxx.xx|xxxxxxxxxxxx....', b: '................|................|................|................|x.......x.......|x.......x.......|x...x...x...x...|X...X...X.......', c: '................|................|................|................|................|................|........x.......|........X.......' }, 
      doom: { b: 'X...........X...|................', D: 'X...........X...|........x...x.xx', c: '............X...|................' }, doom2: { b: 'X...........X...', D: 'X.....x.....X...|X.....x...x.x.xx', c: 'X...............|............x...' }, doomT: { D: 'X.......X...X...|X...x...X.xxXXXX', c: 'X...........X...|................', G: 'X...............|................' },
      roll: { s: '................|................|................|................|................|................|oooooooooooooooo|xxxxxxxxXXXXXXXX' }, ends: { c: 'X.......X.......|X.......X.......|X...X...X...X...|X...............', b: 'X.......X.......|X.......X.......|X...X...X...X...|X.......x...x...', s: '........xxxx....|........xxxxx.xx|x.x.x.x.x.x.x.x.|........xxxxXXXX' },
      kitA: { k: 'x...x...x...x...', h: '..x...x...x...x.' }, kitB: { k: 'x...x...x...x...', h: 'x.xox.xox.xox.xo', s: '....X.......X...|....X.......X.oo' }, kitC: { k: 'x...x.x.x...x.x.', r: 'x.x.x.x.x.x.x.x.', s: '....X..o....X...|....X..o....X.xx' }, kitE: { k: 'x...x...x...x...|X...X...X.......', s: '....X.......X...|X...X...X...xxxx' },
      kitH: { k: 'X.......x...x...|x.....x.x.......', s: '................|........X.......', t3: '............x...|............x.xx' }, kitH2: { k: 'X.....x...x.....|X.....x...x...x.', s: '........X.......', r: 'x...x...x...x...', t3: '................|............x.x.' }, kitP: { k: 'x...x...x...x...', s: '..X...X...X...X.', r: 'x...x...x...x...' }, kitPE: { k: 'x...x...x...x...|X...X...X.......', s: '..X...X...X...X.|X...X...X...XXXX' },
      kitG: { k: 'x.......x.......|x.......x.......|x...x...x...x...|x...x...x...x...|x...x...x...x...|x...x...x...x...|x...x...x...x...|X...X...X.......', h: '................|................|................|................|..x...x...x...x.|..x...x...x...x.|..x...x...x...x.|................', s: '................|................|................|................|....x.......x...|....x.......x...|....x..x....x.xx|X...X...X.......' }, kitZ: { k: 'X.......X.......|X.......X.......|X...X...X...X...|X...............', s: 'X.......X.......|X.......X...xxxx|X...X...X...X...|X...........xxxx' }, bang: { c: 'X...............|................|................|................' }, bang1: { c: 'X...............' },
    },
    tracks: {
      stick: { inst: 'school', vol: 0, pan: 0.12, rev: 0.12, vel: 0.84, hum: { t: 0 } },
      tpt: { inst: 'trumpet', vol: 2, pan: 0.1, rev: 0.18, vel: 0.85, eq: [['pk', 2800, 1, -3]] },
      picc: { inst: 'flute', vol: -2, pan: -0.24, rev: 0.22, oct: 1, vel: 0.8 },
      tuba: { inst: 'tuba', vol: 0, reg: 'D2', mono: true, vel: 0.85, rev: 0.08, out: 0.62 },
      horns: { inst: 'horn', vol: -0.5, pan: -0.2, rev: 0.16, reg: ['F#3', 'F#4'], voices: 3, vel: 0.75, in: 0.12, eq: [['pk', 350, 0.9, -3]] },
      drum: { inst: 'orch', vol: -5, pan: -0.1, rev: 0.14, vel: 0.82, hp: 55, mix: { b: -3, D: -2 } },
      kit: { inst: 'rock', vol: -1, rev: 0.05, vel: 0.84, in: 0.3, hum: { t: 0 } },
      brass: { inst: 'brass', vol: -2, pan: 0.06, rev: 0.2, reg: ['A3', 'E5'], voices: 4, vel: 0.85, in: 0.3, eq: [['pk', 320, 0.9, -3]] },
      bone: { inst: 'trombone', vol: -1.5, pan: 0.32, rev: 0.16, mono: true, vel: 0.85, in: 0.3 },
      vln: { inst: 'spicc', vol: -1.5, pan: -0.42, rev: 0.16, vel: 0.68, reg: ['G4', 'G5'], voices: 3, eq: [['pk', 320, 0.8, -2]] },
      low: { inst: 'spicc', vol: -4, pan: 0.18, rev: 0.1, reg: 'D2', vel: 0.76, in: 0.4, pump: true, hp: 110, eq: [['pk', 300, 0.9, -3]] },
      str: { inst: 'strings', vol: 1, pan: -0.14, rev: 0.26, vel: 0.85, legato: true, glide: 60, eq: [['pk', 2800, 0.9, -2]] },
      vc: { inst: 'cello', vol: 0, pan: 0.2, rev: 0.2, oct: -1, mono: true, legato: true, vel: 0.85 },
      timp: { inst: 'timp', vol: -5, rev: 0.16, reg: 'D2', vel: 0.82, in: 0.2 },
      bass: { inst: 'synbass', vol: -3, reg: 'D2', mono: true, vel: 0.82, in: 0.6, pump: true, lp: 2600, eq: [['pk', 250, 0.9, -3]] },
      organ: { inst: 'organ', vol: -7, rev: 0.3, reg: ['D3', 'G4'], voices: 4, vel: 0.85, in: 0.68, pump: true, eq: [['pk', 330, 0.8, -4], ['pk', 800, 0.7, -2]] },
      /* ---- second grade */
      kid: { inst: 'recorder', vol: 1, pan: 0.05, rev: 0.18, mono: true, vel: 0.8, hum: { t: 26 }, push: 12 },
      toy: { inst: 'toy', vol: -5, pan: -0.25, rev: 0.12, reg: ['Eb4', 'Eb5'], voices: 3, vel: 0.65, hum: { t: 14 } },
      pizz: { inst: 'pizz', vol: -2, pan: 0.2, rev: 0.14, reg: 'Eb2', vel: 0.72 },
      /* ---- the hair */
      hair: { inst: 'choir', vol: 3.5, pan: 0.04, rev: 0.26, vel: 0.95, legato: true, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 2]] },
      ha: { inst: 'chant', vol: -3, pan: -0.3, rev: 0.24, reg: ['G3', 'G4'], voices: 3, vel: 0.85 },
      tenor: { inst: 'choir', vol: -1.5, pan: -0.16, rev: 0.26, oct: -1, vel: 0.9, legato: true, eq: [['pk', 350, 0.9, -2]] },
      bsn: { inst: 'bassoon', vol: 2, pan: 0.3, rev: 0.18, mono: true, vel: 0.8 },
      clar: { inst: 'clarinet', vol: 1, pan: -0.34, rev: 0.18, mono: true, vel: 0.8 },
      cel: { inst: 'celesta', vol: 1, pan: 0.36, rev: 0.3, vel: 0.7 },
    },
    sections: {
      tap: { bars: 2, chords: 'tap', play: { stick: 'stick', tpt: 'tadaT', brass: 'tada', horns: 'tada', bone: 'tadaR', tuba: 'tadaR', timp: 'tadaR', organ: 'tada', drum: { c: '............X...|................', b: '............X...|........x...x...', s: '................|........x...xxxx' }, vln: '~ run2' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.6, -1.2] } }, play: { tpt: 'wave', picc: 'wave', tuba: 'oom*7 upLast', bass: 'oom*7 upLast', horns: 'pah*7 upX', brass: 'up', bone: 'late', drum: ['trot*2', 'clash*3 clashE'], stick: 'time*7 ~', kit: { 0: 'kitA*7 ~', 0.55: 'kitB*3 kitE' }, vln: { 0.5: 'run' }, low: 'gallop*7 ~', timp: 'upR', organ: 'up' } },
      A2: { bars: 8, chords: 'A2', auto: { all: { vol: [-0.8, -0.6] } }, play: { tpt: 'wave2', picc: 'wave2', str: { 0.35: 'wave2' }, tuba: 'oom*7 upLast', bass: 'oom*7 upLast', horns: 'pah*7 upX', brass: 'up', bone: 'late', drum: ['trot*2', 'clash*3 clashE'], stick: 'time*7 ~', kit: { 0: 'kitA*7 ~', 0.4: ['kitB*3 kitE', 'bang'], 0.75: ['kitC*3 kitE', 'bang'] }, vln: { 0: 'run' }, low: 'gallop*7 ~', timp: 'upR', organ: 'up' }, vol: { str: -3 } },
      aria: { bars: 8, chords: 'aria', auto: { all: { vol: [-0.6, -0.4] } }, play: { str: 'aria', vc: 'aria', picc: 'sigh', tuba: 'oom*7 oomE', bass: 'oom*7 oomE', horns: 'pah', drum: 'trot*2', stick: 'time', kit: { 0: 'kitA', 0.4: ['kitB', 'bang'], 0.75: ['kitC', 'bang'] }, low: 'gallop', brass: { 0.7: 'pahs' }, organ: 'pads', timp: '~*7 upTimp', tpt: '~*7 fanf' }, vol: { picc: -1, brass: -2 } },
      cresc: { bars: 8, chords: 'cresc', auto: { all: { vol: [-7, 1] } }, play: { vln: 'fuss*3 fuss4', picc: '~*4 fuss fuss4', tpt: '~*4 fussT fuss4', str: '~*2 fuss2*2 fuss4', tuba: 'oom*6 growE', bass: '~*4 oom*2 growE', horns: '~*2 pah*4 growX', brass: '~*4 grow', bone: '~*4 growR', low: 'eight*6 growE', drum: 'swell', kit: 'kitG', timp: '~*4 growR', organ: '~*4 grow', stick: 'time' } },
      solo: { bars: 8, key: 'Eb major', chords: 'solo', auto: { all: { vol: [3, 3] } }, play: { kid: 'kid', toy: 'pah', pizz: 'oom*7 oomE', drum: 'ding', stick: 'snap' }, vol: { drum: -4 } },
      /* ---- round two. The hair has read the card */
      hair: { bars: 2, key: 'G minor', chords: 'hair', auto: { all: { vol: [-3, -4] } }, play: { hair: 'fall', vln: 'slither', drum: 'doomT', organ: 'pads', brass: 'half', bone: 'long', timp: 'dirge', kit: 'bang1 ~', ha: "~ hits4", bass: 'long', tuba: 'long' }, vol: { vln: 2 } },
      dies: { bars: 8, key: 'G minor', chords: 'dies', auto: { all: { vol: [-5.4, -5] } }, play: { hair: 'dies', tpt: { 0.6: 'dies' }, organ: 'pads', drum: 'doom', kit: 'kitH', bass: 'slow', tuba: 'slow', low: 'eight*7 eightE', brass: 'stabs', bone: 'dirge', vln: { 0.5: 'noodle' }, timp: 'dirge', ha: 'ha', stick: 'time' }, vol: { tpt: -4, vln: -4, organ: 1 } },
      dies2: { bars: 8, key: 'Bb major', chords: 'dies2', auto: { all: { vol: [-6.6, -5.8] } }, play: { hair: 'ariaM', str: 'ariaM', tenor: 'ohh', organ: 'half', drum: 'doom2', kit: { 0: ['kitH2', 'bang'] }, bass: 'slow', tuba: 'slow', low: 'eight*7 eightE', brass: { 0.6: 'pahs' }, bone: 'dirge', vln: 'arpM', timp: 'dirge', ha: { 0.5: 'stabs' }, stick: 'time' }, vol: { str: -1, vln: -4 } },
      lost: { bars: 8, key: 'G minor', chords: 'lost', auto: { all: { vol: [3, 1.5] } }, play: { stick: 'where', bsn: 'lost1 ~*6', tuba: 'lost2 ~*4', clar: 'lost3 ~*4', cel: 'today', timp: 'findL', vln: 'find', tpt: '~*7 find1', drum: 'roll' }, vol: { timp: -3 } },
      presto: { bars: 8, key: 'G major', chords: 'presto', auto: { all: { vol: [-0.6, -0.5] } }, play: { tpt: 'wave3', picc: 'wave3', tenor: 'both', vc: { 0: 'both', 0.5: '~' }, tuba: 'oom*7 upLast', bass: 'oom*7 upLast', horns: 'pah*7 upX', brass: 'up', bone: '~*7 lastR', drum: ['trot*2', 'clash*3 clashE'], stick: 'time*7 ~', kit: ['kitP*6 kitPE', 'bang'], low: 'gallop*7 ~', timp: 'upR', organ: 'up' }, vol: { tenor: -2, brass: -3, tpt: 1 } },
      presto2: { bars: 8, key: 'G major', chords: 'presto2', auto: { all: { vol: [-0.4, 0] } }, play: { tpt: 'wave4', picc: 'wave4', str: 'wave4', hair: { 0.5: 'both' }, tenor: 'both', tuba: 'oom*7 upLast', bass: 'oom*7 upLast', horns: 'pah*7 upX', brass: 'up', drum: ['trot*2', 'clash*3 clashE'], stick: 'time*7 ~', kit: ['kitP*6 kitPE', 'bang'], vln: 'runG', low: 'gallop*7 ~', timp: 'upR', organ: 'up' }, vol: { hair: -9, str: -2, tenor: -2.5, brass: -3, tpt: 1 } },
      end: { bars: 4, key: 'G major', chords: 'end', play: { tpt: 'amen', picc: 'amen', hair: 'amen', str: 'amen', vln: 'amenF', brass: 'amenX', horns: 'amenX', organ: 'amenX', tuba: 'amenR', bass: 'amenR', bone: 'amenR', timp: 'amenR', low: 'amenR', drum: 'ends', kit: 'kitZ', stick: '~*3 last3' }, vol: { hair: -3, str: -3, picc: -2 } },
    },
    theme: { inst: 'trumpet', vol: 0, tune: 'D4 . A4 . F#4 . D5@2 | . . C#5 B4 A4 G4 F#4 E4 | E4 . B4 . G4 . E5@2 | F#5 . E5 . D5@2 . .' },
    form: 'tap A A2 aria cresc solo hair dies dies2 lost presto presto2 end', loop: 'A', rounds: 'tap:A hair:dies', count: 'pizz', voice: 'tpt picc str hair kid',
    sting: {
      score: { q: 4, len: 1, play: [['pizz', 'x1:6 x2:7 x3:8 .', -5, { reg: ['G4', 'Bb5'] }], ['flute', 'x3:6 x4:6 x5:8 .', -9, { reg: ['G4', 'Bb5'] }]] },
      combo: { q: 2, len: 2, play: [['trumpet', '5:9 b5:8 4:8 3:8 R:9 - - .', 0, { reg: 'D4', mono: 1 }], ['brass', 'x:8 . . . x:9 - - .', -6, { reg: ['A3', 'F5'], voices: 4 }], ['timp', 'R:7 . R:7 R:7 R:9 . . .', -5, { reg: 'D2' }], ['orch', 'b! . . . b!+c . . .', -5]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
