/* CORRUPTED EDDIE — "Everything Must Go". E flat minor, 138. The closing sale. He is the first thing that went.
 *
 * It is his own cha-cha ("Cha-Cha-Ching", songs/stall.js) with something in the pipes. "look what I got", three notes, creeping up a half step a bar like a hand towards
 * your pocket, and all of them have turned minor:   G - F Eb  is now  Gb - F Eb | G - F# E | Ab - G F | Bb (cha, cha, CHING)   and the smooth talk comes down on you:
 *   Cb Bb Gb | Bb Ab F | F Ab Gb Cb D | Eb.   The chords do the same cheap thing as ever, all in parallel, but they are power chords: Ebm, Em, Fm, Bb7.
 * The two bars before it are the last clean ones he has: his trombone, his key, his guiro, and under the second one the floor gives way.
 * The odd idea is still the cash register. cha, cha, CHING (four, four-and, ONE) is what the guitars, the growl and the drums play all the time now.
 * "sale" is an auction, the whole shop shouts it, a half step more every time:   EV-ry-thing must GO!   Bb Bb Bb Ab Bb | Cb | C | D, sold.
 * "old": for eight bars the goo looks the other way, and there he is, E flat major at 118, the tap, the electric piano, psst. A musical saw finds the tune too, late and flat,
 * and the last note is not his any more. Then somebody pulls the chain. "spin" is the three notes going round the drain, a half step lower and a shorter way round
 * each time, 8 eighths, 6, 4, 4, 3, 3, gulp.
 * Round two, down the drain: D minor, 150. The tune still creeps up, but now the floor creeps down under it (F over D, F# over C, G over B, A over A), and it is the goo that sings,
 * a trombone without a bottom and the saw. "jokes": he tells his three jokes. It laughs. "fin" goes back up to E flat minor, the tune and the shout at once, each in the gaps of the other.
 *   0.0  upright, guiro and cowbell, bar-room piano, trombone, till     0.2 growl, kit     0.3 guitars, punches     0.36 trumpet an octave up     0.5 shouts     0.62 choir     0.85 double time
 * Form: open 2 | A 8 | A2 8 | sale 8 | deal 8 | old 8 | spin 8, back to A (48) || drain 2 | goo 8 | goo2 8 | jokes 8 | sale2 8 | fin 8 | fin2 8 | spin2 8, back to goo (56)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_eddie = {
    name: 'Everything Must Go', bpm: 138, beats: 4, key: 'Eb minor', space: 'tile', gain: -0.7,
    delay: { time: 0.75, fb: 0.24, lp: 2800, hp: 500 }, tone: [6200, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.24, rel: 0.11 },
    chords: {
      open: 'Eb6/9 | Bb7',
      A: 'Ebm | Em | Fm | Bb7 | B | Abm6 | Fm7b5 . Bb7b9 . | Ebm . Bb7 .',
      A2: 'Ebm | Eb7/Db | Fm/C | Ebm/Bb . Bb7 . | B | Abm6 | Fm7b5 . Bb7b9 . | Ebm . Db .',
      sale: 'Ebm | Db | B | Abm | F7 | F7/A | Bb7 | %',
      deal: 'Abm7 | Db7 | Gb | B | Fm7b5 | Bb7 | Ebm . Ddim7 . | Fm7b5 . Bb7 .',
      old: 'Eb6/9 | E9 | F9 | Bb13 | Ebmaj9 | Ab9 | Fm9 . Bb13 . | Ebm . Bb7 .',
      spin: 'Ebm | Dm@6 C#m@2 | C#m@2 Cm@4 Bm@2 | Bm@1 Bbm@3 Bb7@4 | F#m | Fm@6 Em@2 | Em@2 Ebm@4 Dm@2 | Dm@1 C#m@3 Bb7@4',
      drain: 'Dm | A7',
      goo: 'Dm | D7/C | Em/B | Dm/A . A7 . | Bb | Gm6 | Em7b5 . A7b9 . | Dm . A7 .',
      goo2: 'Dm | Ebm | Em | A7 | Bb | Gm6 | Em7b5 . A7b9 . | Dm . A7 .',
      jokes: 'Dm | % | Gm | % | Em7b5 | A7 | Bb | A7',
      sale2: 'Dm | C | Bb | Gm | F7 | F7/A | Bb7 | %',
      fin: 'Ebm | Em | Fm | Bb7 | B | Abm6 | Fm7b5 . Bb7b9 . | Ebm . Bb7 .',
      fin2: 'Ebm | Eb7/Db | Fm/C | Ebm/Bb . Bb7 . | B | Abm6 | Fm7b5 . Bb7b9 . | Ebm',
      spin2: 'Ebm | Dm@6 C#m@2 | C#m@2 Cm@4 Bm@2 | Bm@1 Bbm@3 A7@4 | Fm | Em@6 Ebm@2 | Ebm@2 Dm@4 C#m@2 | C#m@1 Cm@3 A7@4',
    },
    pat: {
      /* ---- look what I got */
      hello: 'G4 - - F4 Eb4 - . . | Bb4/ - - Ab4/ D4/> - . .',
      tune: 'Gb4! - - F4 Eb4 - . . | G4/! - - F#4 E4 - . . | Ab4/! - - G4 F4 - . . | Bb4/~! - - - - . . . | . . Cb5< - Bb4 - Gb4 - | . . Bb4/ - Ab4 - F4 - | F4 - Ab4 - Gb4 Cb4 D4 - | Eb4! - - - . . . .',
      tune2: 'Gb4! - - F4 Eb4 - . Eb4 | G4/! - - F4 Eb4 - . Eb4 | Ab4/! - - G4 F4 - G4 Ab4 | Bb4/~! - - - - - . . | . . Cb5< - Bb4 [Cb5 Bb4] Gb4 - | . . Bb4/ - Ab4 [Bb4 Ab4] F4 - | F4 - Ab4 - Gb4 Cb4 D4 F4/ | Eb4! - - - . . . .',
      /* ---- everything must go. Four times, and more every time */
      sale: "Bb4' Bb4' Bb4' Ab4' Bb4! - - . | . | Cb5' Cb5' Cb5' Bb4' Cb5! - - . | . | C5' C5' C5' Bb4' C5! - - . | . | D5' D5' D5' C5' D5! - - - | - - - . . . . .",
      how: ". | . . Ab4' Ab4' . F4/ - Db4' | . | . . Cb5' Cb5' . Ab4/ - Eb4' | . | . . C5' C5' . A4/ - F4' | . | . . . . . . Bb3' Bb3'",
      saleD: "A4' A4' A4' G4' A4! - - . | . | Bb4' Bb4' Bb4' A4' Bb4! - - . | . | C5' C5' C5' Bb4' C5! - - . | . | D5' D5' D5' C5' D5! - - - | - - - . . . . .",
      howD: ". | . . G4' G4' . E4/ - C4' | . | . . Bb4' Bb4' . G4/ - D4' | . | . . C5' C5' . A4/ - F4' | . | . . . . . . Bb3' Bb3'",
      /* ---- the back of the shop: what the band plays in the stall between two customers, in a hurry */
      deal: "Cb5' Cb5' . Bb4 - . Ab4' . | . . . . F4' . Ab4/ . | Bb4' Bb4' . Ab4 - . Gb4' . | . . . . Eb4' . Gb4/ . | Ab4' Ab4' . Gb4 - . F4' . | . . . . D4' . F4/ Ab4 | Gb4/ - - Eb4 F4/ - - D4 | Ab4/ - - F4 . . . .",
      vamp: "[Ab4 Cb5] Eb5 . Cb5 Ab4' . Gb5' . | [Ab4 Db5] F5 . Db5 Ab4' . Cb5' . | [Bb4 Db5] Gb5 . Db5 Bb4' . F5' . | [Cb5 Eb5] Gb5 . Eb5 Cb5' . Gb5' . | [Ab4 Cb5] Eb5 . F5 . Eb5 Cb5' . | [Bb4 D5] F5 . Ab5 . F5 D5' . | Eb5 . Gb5' Bb5' D5 . F5' Ab5' | Ab5 . F5' Cb5' Bb4 . . .",
      /* ---- the way he used to play it */
      old: 'G4 - - F4 Eb4 - . . | G#4/ - - F#4 E4 - . . | A4/ - - G4 F4 - . . | Bb4/ - - - . . . . | . . C5< - Bb4 - G4 - | . . Bb4/ - Ab4 - Gb4 - | F4 - Ab4 - G4 C4 D4 - | Eb4 - Eb4> - - . . .',
      late: '. | . | . | . | . . . C5 - Bb4/ - G4/ | - . . Bb4 - Ab4/ - Gb4/ | - F4 - Ab4/ - G4/ C4 D4/ | - Gb4/ - - Cb5/ - D5/ -',
      comp: ". . x' . . x - . | . . x' . . x - . | . . x' . . x - . | . . x' . . . x' x' | x' . . . . x - . | . . x' . . x - . | . . x' . . x' . . | x' . . . . . . .",
      /* ---- round and round and round */
      spin: 'Gb5 - - F5 Eb5 - . . | F5 - E5 D5 - . E5 Eb5 | Db5 . Eb5 D5 C5 . D5 Db5 | Cb5 Db5 C5 Bb4 [C5 Cb5] [Ab4 Bb4] [Ab4 F4] [Ab4 D4] | A5 - - G#5 F#5 - . . | Ab5 - G5 F5 - . G5 F#5 | E5 . F#5 F5 Eb5 . F5 E5 | D5 E5 Eb5 Db5 D5! - . .',
      spinL: 'Gb4 - - F4 Eb4 - . . | F4 - E4 D4 - . E4 Eb4 | Db4 . Eb4 D4 C4 . D4 Db4 | Cb4 Db4 C4 Bb3 - . . . | A4 - - G#4 F#4 - . . | Ab4 - G4 F4 - . G4 F#4 | E4 . F#4 F4 Eb4 . F4 E4 | D4 E4 Eb4 Db4 D4! - . .',
      spinT: 'A4 - - G#4 F#4 - . . | Ab4 - G4 F4 - . G4 F#4 | E4 . F#4 F4 Eb4 . F4 E4 | D4 E4 Eb4 Db4 D4! - . .', spin2T: 'Ab4 - - G4 F4 - . . | G4 - F#4 E4 - . F#4 F4 | Eb4 . F4 E4 D4 . E4 Eb4 | Db4 Eb4 D4 C4 C#4! - . .',
      spinS: 'Gb5@4 Eb5/@4 | F5/@3 D5/@3 E5/@2 | Db5/@2 Eb5/@2 C5/@2 D5/@2 | Cb5/ Db5/@2 Bb4/ Ab4/@4 | A5@4 F#5/@4 | Ab5/@3 F5/@3 G5/@2 | E5/@2 F#5/@2 Eb5/@2 F5/@2 | D5/ E5/@2 Db5/ D5/@2 . .',
      spinB: 'R! - - - - - . . | R! - - - - . R! - | - . R! - - . R! - | - R! - - R! R R R', spinG: 'R! . R R R . . . | R! . R R . . R! . | . . R! . R . R! . | . R! . . R! R R R',
      spin2: 'Gb5 - - F5 Eb5 - . . | F5 - E5 D5 - . E5 Eb5 | Db5 . Eb5 D5 C5 . D5 Db5 | Cb5 Db5 C5 Bb4 [C#5 B4] [G4 A4] [G4 E4] [G4 C#4] | Ab5 - - G5 F5 - . . | G5 - F#5 E5 - . F#5 F5 | Eb5 . F5 E5 D5 . E5 Eb5 | Db5 Eb5 D5 C5 C#5! - . .',
      spin2L: 'Gb4 - - F4 Eb4 - . . | F4 - E4 D4 - . E4 Eb4 | Db4 . Eb4 D4 C4 . D4 Db4 | Cb4 Db4 C4 Bb3 - . . . | Ab4 - - G4 F4 - . . | G4 - F#4 E4 - . F#4 F4 | Eb4 . F4 E4 D4 . E4 Eb4 | Db4 Eb4 D4 C4 C#4! - . .',
      spin2S: 'Gb5@4 Eb5/@4 | F5/@3 D5/@3 E5/@2 | Db5/@2 Eb5/@2 C5/@2 D5/@2 | Cb5/ Db5/@2 Bb4/ G4/@4 | Ab5@4 F5/@4 | G5/@3 E5/@3 F#5/@2 | Eb5/@2 F5/@2 D5/@2 E5/@2 | Db5/ Eb5/@2 C5/ C#5/@2 . .',
      gush: "F6! E6 D6 E6 Eb6 Db6 Eb6 D6 C6 D6 Db6 B5 Db6 C6 Bb5 C6 | B5 A5 B5 Bb5 Ab5 Bb5 A5 G5 A5 Ab5 Gb5 . A4'! . A4'! .", gushS: 'F6@6 Eb6/@4 Db6/@6 | C6/@4 Bb5/@4 A5/@4 . . . .', gushT: "D5~!@8 | C#5/~@5 . A4'! A4'!", gushL: 'D4! - - - - - Db4/ - | C4/ - B3/ - A3/ - . .',
      /* ---- round two. The goo has the tune, and he is somewhere in it */
      goo: 'F4! - - E4 D4 - . . | F#4/! - - E4 D4 - . . | G4/! - - F#4 E4 - . . | A4/~! - - - - . . . | . . Bb4< - A4 - F4 - | . . A4/ - G4 - E4 - | E4 - G4 - F4 Bb3 C#4 - | D4! - - - . . . .',
      goo2: 'F4! - - E4 D4 - . D4 | Gb4/! - - F4 Eb4 - . Eb4 | G4/! - - F#4 E4 - F#4 G4 | A4/~! - - - - - . . | . . Bb4< - A4 [Bb4 A4] F4 - | . . A4/ - G4 [A4 G4] E4 - | E4 - G4 - F4 Bb3 C#4 E4/ | D4! - - - . . . .',
      /* ---- heard the one about the plunger? */
      jokes: "[. A3'] [A3' A3'] D4' F4/ - E4' D4' . | F4~ - - . . . . . | [. Bb3'] [Bb3' Bb3'] D4' G4/ - F4' [D4' Bb3'] . | G3> - - . . . . . | [. G3'] [Bb3' Bb3'] E4' G4/ - F4' [E4' D4'] C#4' | [. E4'] G4' [G4' G4'] A4 - G4/ - E4/ | D4!> - - - . . . . | .",
      haha: ". | . . . . x'! x' x' . | . | . . . . x'! x' x'? . | . | . | . . x'! x' x' x' x' x' | x'! . x'! . x'! . x'! x'!",
      punch: "x'! . . . . . . . | . | x'! . . . . . . . | . | x'! . . . . . . . | . | x'! . . . . . . . | . . . . . . x'! x'!",
      lean: "R'! . . R'? . . R'? . | R'? . . R'? . . . . | R'! . . R'? . . R'? . | R'? . . R'? . . . . | R'! . . R'? . . R'? . | R' . . R' . . R' . | R! - - - - - . . | R . R . R . R! R!",
      budum: { t1: '................|x.......X.......', t2: '................|..x.............', t3: '................|....x...........', h: 'x...x...x...x...|........x...x...', k: 'X...............|......x.X.......', w: 'x...x...x...x...', c: '................|........o.......' },
      roarD: { k: 'X.....x.....x...|X...X...X...X.X.', s: '........X.......|..xxx.xxx.xxX.X.', w: 'x...x...x...x...', c: 'X...............|................' },
      /* ---- the engine: one, two-and, four, four-and. cha, cha, CHING */
      riff: 'R! . . R . . R R', riffb: "R! . . R . . R! R!", riffc: "R! . . . . . . .", grind: "R! . R' R . R' R R", grindb: "R! . R' R . . R! R!",
      chug: "R! . R' R' R . R' . R . R' R' R . R .", chugb: "R! . R' R' R . R' . . . . . R! . R! .", chugr: "R! . R' R' R . R' . . . . . R . R .", dig: "R! R' R' R' R R' R' R' R R' R' R' R! R' R! R'", ring: 'R!@6 . .',
      tumb: 'R - . 5 - . R^ - | R - . 5 - . R^ - | R - . 5 - . R^ - | R - . 5 - . 5v nb', tumbB: "R - . 5 - . R^ - | R - . 5 - . 7' nb'", tumbO: "R - . 5 - . R^ - | R - . 5 - . R^ - | R - . 5 - . R^ - | R - 5' . . . 5' 5' | R - . 5 - . R^ - | R - . 5 - . R^ n# | R - . 5 R - . nb | R - - - . . 5v' nb'",
      cha: ". . . . . . . . | . | . | . . . . . . x' x' | x'! . . . . . . . | . | . | . . . . . . x' x'", ching: "x'! . . . . . . . | . | . | . . . . . . x' x' | x'! . . . . . . . | . | . | . . . . . . x' x'", chacha: ". . . . . . x' x' | x'! . . . . . . . | . . . . . . x' x' | x'! . . . . . x'! x'!",
      mont: "x1+x4' . x2' x3' . x1+x4' . x2' | x3' . x1+x4' . x2' x3' x1+x4' .", montb: "x1+x4 x3' x2' x1+x4 x3' x2' x1+x4 x3' | x2' x1+x4 x3' x2' x1+x4 x3' x1+x4 x2'",
      /* ---- the shop */
      ev: ". . . . x' x' x' x' | x'! . . . . . . . | . . . . x' x' x' x' | x'! . . . . . x'! x'! | x'! . . . . . . . | . | . . . . . . . . | . . . . . . x'! x'!", hey: ". | . . . . . . x'! x'! | x'! . . . . . . . | . . . . . . x'! x'!", unh: ". | . | . | . . . . . . x'! x'!",
      c2: ". . . . . . x'! x'!", c2R: '. . . . . . R! R!', one: "x'! . . . . . . .", roar: 'x!@6 . .', gulp: 'R! - - - - - R! R!', roll: 'R R R R R R R! R!',
      aah: 'x | x | x | x@4 x@3 . | . | . | x@4 x@4 | x@4 x@3 .', aahS: 'x | x@6 x@2 | x@2 x@4 x@2 | x x@3 x@4', aahU: 'x:4 | x:4 | x:5 | x:5 | x:6 | x:6 | x:8 | x:8@6 . .', low: 'R!@8',
      till: { y: '................|................|................|............x.x.', z: 'X...............|................|................|................' }, tillS: { y: '............x.x.', z: 'X...............|................' }, psst: { f: '............x.x.|................|............x.x.|................' }, sweets: { m: 'x.....x.....x...' }, chain: { z: 'X...............|................|................|................', L: 'x...............|................|................|................' },
      pull: { z: 'X...............|................', L: 'x...............|................', f: '............x.x.|................' }, tap2: { q: 'o..o..o.|.o..o..o' }, glug2: { q: 'x...x...x..x..x.|x.x.x.xxxxxx....' },
      tap: { q: 'o..o..o.|.o..o..o|..o..o..|o..o..o.' }, glug: { q: 'x.......x.......|x...........x...|....x.......x...|..x.....x.x.xxxx' }, blub: { q: '..............x.|......o.........|..........o...x.|................' },
      /* ---- guiro, cowbell, congas; and then a kit that has been drinking the same thing */
      guiro: { g: 'x...o.o.', q3: '..x.....', q2: '......xx', q1: 'o..o.o..|o..oo...' }, guiro2: { g: 'x..ox.oo', q3: '..x...x.|..x.....', q2: '......xx|...x..xx', q1: 'o..o.o..|o...oo..', s: 'xoxoxoxo' }, conga: { q1: 'x..x.x..|x..xx...', q2: '......xx|...x..xx', q3: '..x.....|..x...x.', x: 'x..x..x.|..x.x...', s: 'xoxoxoxo' }, scrape: { g: 'x...o.o.' },
      beat: { k: 'X.....x.....x.x.|x.....x.....x.x.|x.....x.....x.x.|x.....x.....X.X.', s: '....X.......X...|....X.......X...|....X.......X...|....X.......X.X.', w: 'x...x...x...x...', h: '..x...x...x...x.' }, beatB: { k: 'x.x...x...x.x.x.|x.x...x...x.x.x.|x.x...x...x.x.x.|x.x...x.....X.X.', s: '....X.......X..o|....X..o....X...|....X.......X..o|....X...x.xxX.X.', w: 'x...x...x...x...', r: 'x.xxx.xxx.xxx.xx' }, beatD: { k: 'x.xxx.xxx.xxx.xx|x.xxx.xxx.xxx.xx|x.xxx.xxx.xxx.xx|x.xxx.xxx...X.X.', s: '....X.......X...|....X.......X...|....X.......X...|....X...x.xxX.X.', r: 'x...x...x...x...', w: '..x...x...x...x.' },
      beatS: { k: 'X.....x.X...x...|X.....x.....X.X.', s: '....X.......X...|....X..xx.x.X.X.', w: 'x...x...x...x...', h: 'x.x.x.x.x.x.x.x.' }, stomp: { k: 'X.......x.x.....|X.....x...x.X.X.', s: '........X.......|........X...X.X.', h: 'x.x.x.x.x.x.x.x.', w: 'x...x...x...x...' }, crash: { c: 'X...............|................|................|................' }, crash2: { c: 'X...............|................' }, crash8: { c: 'X...............|................|................|................|................|................|................|................' },
      fillo1: { k: 'X...X...X...X.X.', s: '..x.x.xxx.xxX.X.' },
      spinK: { k: 'X.......x.......|X...........X...|....X.......X...|..X.....X...X...', t1: '................|................|................|..X.............', t2: '................|............X...|....X...........|..........x.....', t3: '................|X...............|............X...|............x.x.', s: '....x.......x...|....x.......x...|x...x...x...x...|x.x.x.x.xxxxXxXx', w: 'x...x...x...x...', h: 'x.x.x.x.x.x.x.x.' }, spinK2: { k: 'X.......x.......|X...........X...|....X.......X...|..X.....X...X.X.', t1: '................|................|................|..X.............', t2: '................|............X...|....X...........|................', t3: '................|X...............|............X...|................', s: '....X.......X...|....X.......X.xx|x.x.x.x.x.x.x.x.|xxxxxxxxX...X.X.', w: 'x...x...x...x...', r: 'x.x.x.x.x.x.x.x.' },
      boom: { B: 'X...............' }, bang: { B: 'X...............', G: 'X...............' }, whip: { w: '............X...' }, rev: 'y', riser: 'v | -', suck: 'v | - | - | -', drop: 'R!@8',
    },
    tracks: {
      bass: { inst: 'upright', vol: 0, ivol: [0, -3], reg: 'D1', mono: true, vel: 0.8, rev: 0.02, gate: 0.94, pump: true, eq: [['pk', 280, 0.9, -2]] },
      perc: { inst: 'perc', vol: 4, pan: 0.26, rev: 0.12, vel: 0.74, mix: { g: 1 } },
      bone: { inst: 'trombone', vol: 3, pan: -0.06, rev: 0.16, dly: 0.05, mono: true, legato: true, glide: 130, vel: 0.84, push: 8, expr: 0.3, eq: [['pk', 320, 0.9, -3]] },
      mont: { inst: 'honky', vol: -1.5, pan: -0.34, rev: 0.12, reg: ['Ab4', 'Ab5'], voices: 3, vel: 0.72, eq: [['pk', 330, 0.8, -3]] },
      desk: { inst: 'school', vol: 2.5, pan: 0.36, rev: 0.2, vel: 0.8 },
      drip: { inst: 'trap', vol: 4, pan: -0.6, rev: 0.45, vel: 0.62 },
      kit: { inst: 'rock', vol: 0, rev: 0.05, vel: 0.85, mix: { w: -5 }, in: 0.1 },
      growl: { inst: 'growl', vol: -2, reg: 'D1', mono: true, vel: 0.86, in: 0.2, pump: true, hp: 75, eq: [['pk', 280, 0.9, -3]] },
      chug: { inst: 'chug', vol: -3, reg: 'D1', vel: 0.86, rev: 0.02, in: 0.3, pump: true, eq: [['pk', 290, 0.9, -3]] },
      gtr: { inst: 'power', vol: -6, reg: 'D1', mono: true, vel: 0.85, rev: 0.05, in: 0.5, pump: true, hp: 85, eq: [['pk', 300, 0.9, -3.5]] },
      stab: { inst: 'stab', vol: -3, pan: 0.14, rev: 0.14, reg: ['Ab3', 'Bb4'], voices: 4, vel: 0.84, in: 0.25, eq: [['pk', 330, 0.9, -3]] },
      tpt: { inst: 'trumpet', vol: 0, pan: 0.16, rev: 0.18, dly: 0.05, oct: 1, mono: true, legato: true, glide: 60, vel: 0.82, in: 0.34, eq: [['pk', 2800, 1, -3]] },
      gang: { inst: 'chant', vol: -1, rev: 0.2, reg: ['Bb3', 'Bb4'], voices: 3, vel: 0.88, in: 0.4 },
      choir: { inst: 'choir', vol: -6, rev: 0.3, reg: ['Ab3', 'Eb5'], voices: 3, vel: 0.8, legato: true, in: 0.6, eq: [['pk', 350, 0.9, -3]] },
      saw: { inst: 'saw', vol: 0, pan: 0.3, rev: 0.36, dly: 0.12, mono: true, legato: true, glide: 240, vel: 0.8, tune: -22, push: 30 },
      sink: { inst: 'trombone', vol: 0, pan: 0.2, rev: 0.24, oct: -1, mono: true, legato: true, glide: 320, vel: 0.9, tune: -16, push: 40, eq: [['pk', 280, 0.9, -3]] },
      keys: { inst: 'epiano', vol: -2, pan: -0.32, rev: 0.16, reg: ['G3', 'A4'], voices: 4, vel: 0.6, strum: 9, trem: { rate: 4.2, depth: 0.35 }, eq: [['pk', 320, 0.8, -4]] },
      fx: { inst: 'orch', vol: -4, rev: 0.22, vel: 0.85 },
      floor: { inst: 'sub', vol: -8, reg: 'D1', mono: true, vel: 0.85, glide: 200 },
    },
    sections: {
      open: { bars: 2, key: 'Eb major', chords: 'open', play: { bone: 'hello', bass: "R - . 5 - . R^ - | R! - - - - - R' R'", keys: ". . x' . . x - . | x' . . . . . . .", perc: 'scrape', desk: 'pull', drip: 'tap2', kit: '~ fillo1', saw: '. | Bb5@3 Ab5/ D5/@3 .', stab: '~ c2', growl: '~ gulp', chug: '~ c2R', fx: '~ rev', gang: '~ c2' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1, -0.6] } }, play: { bone: 'tune', tpt: 'tune', bass: 'tumb', perc: 'guiro', mont: 'mont', desk: 'till', kit: { 0: 'beat&crash', 0.62: 'beatB&crash', 0.88: 'beatD&crash' }, growl: 'riff*3 riffb', chug: 'chug chugr chug chugb', gtr: { 0.72: 'ring*3 ~' }, stab: 'ching', gang: 'unh', choir: 'aah', fx: 'boom ~*7' } },
      A2: { bars: 8, chords: 'A2', play: { bone: 'tune2', tpt: 'tune2', bass: 'tumb', perc: { 0: 'guiro', 0.5: 'guiro2' }, mont: { 0: 'mont', 0.6: 'montb' }, desk: 'tillS', kit: { 0: 'beat&crash', 0.66: 'beatB&crash', 0.88: 'beatD&crash' }, growl: 'grind*3 grindb', chug: 'chug*3 chugb', stab: 'chacha', gang: 'hey', choir: 'aah', gtr: { 0.72: 'ring*3 ~' } } },
      sale: { bars: 8, chords: 'sale', play: { gang: 'sale', stab: "x'! . . . . . . . | . . . . . . x' x'", tpt: 'sale', bone: 'how', bass: 'tumbB', perc: 'guiro2', mont: { 0: 'mont', 0.6: 'montb' }, desk: 'tillS', kit: { 0: 'beatS&crash2', 0.88: 'beatD&crash2' }, growl: 'grind grindb', chug: 'chug chugb', choir: 'aahU', gtr: { 0.72: 'ring ~' } }, vol: { gang: 2.5, bone: 1 } },
      deal: { bars: 8, chords: 'deal', auto: { all: { vol: [-1.5, -0.5] } }, play: { bone: 'deal', tpt: 'deal', mont: 'vamp', bass: 'tumbB', perc: 'conga', desk: 'sweets&psst', kit: { 0: 'beat&crash', 0.66: 'beatB&crash' }, growl: '~*4 riff*3 riffb', chug: { 0: '~*4 chugr*3 chugb', 0.66: 'chugr*7 chugb' }, stab: 'hey', gang: 'hey' }, vol: { mont: 3, perc: 2, bone: 4, tpt: 4 } },
      old: { bars: 8, bpm: 118, key: 'Eb major', chords: 'old', auto: { all: { vol: [3, 2] } }, play: { bone: 'old', bass: 'tumbO', keys: 'comp', perc: 'guiro', drip: 'tap', desk: 'till&psst', saw: 'late', stab: null, floor: '. | . | . | . | R:3@8 | R:4@8 | R:6@8 | nb:8@8', fx: '~*6 riser' }, vol: { saw: -4, perc: 1 } },
      spin: { bars: 8, chords: 'spin', auto: { all: { vol: [-2.5, 0] } }, play: { mont: 'spin', bone: 'spinL', tpt: '~*4 spinT', saw: 'spinS', bass: 'spinB', growl: 'spinB', chug: 'spinG', perc: 'guiro2', kit: 'spinK spinK2', drip: 'glug', desk: 'chain', stab: '~*7 c2', gang: '~*7 c2', choir: { 0.6: '~*4 aahS' }, fx: ['bang ~*7', '~*4 suck'] }, vol: { mont: 3, saw: -1 } },
      /* ---- round two, down the drain */
      drain: { bars: 2, bpm: 150, key: 'D minor', chords: 'drain', play: { mont: 'gush', saw: 'gushS', tpt: 'gushT', sink: 'gushL', growl: 'low gulp', chug: 'roll*2', gtr: 'ring', floor: 'drop ~', kit: 'roarD', perc: 'scrape', drip: 'glug2', gang: 'roar c2', stab: 'one c2', choir: 'x:8@8 | x:9@5 . . .', fx: 'bang rev', desk: 'pull', bass: 'gulp*2' }, vol: { mont: 4, chug: 1 } },
      goo: { bars: 8, bpm: 150, key: 'D minor', chords: 'goo', auto: { all: { vol: [-0.8, -0.6] } }, play: { sink: 'goo', bone: 'goo', saw: 'goo', tpt: { 0.72: 'goo' }, bass: 'tumb', perc: 'guiro', mont: { 0.6: 'mont' }, desk: 'till', drip: 'blub', kit: { 0: 'stomp&crash', 0.78: 'beatB&crash' }, growl: 'riff*3 riffb', chug: 'chug chugr chug chugb', gtr: 'ring*3 ~', stab: 'ching', gang: 'unh', choir: 'aah' }, vol: { saw: -0.5 } },
      goo2: { bars: 8, bpm: 150, key: 'D minor', chords: 'goo2', play: { sink: 'goo2', bone: 'goo2', tpt: 'goo2', saw: { 0: 'goo2', 0.8: '~' }, bass: 'tumb', perc: { 0: 'guiro2', 0.8: 'guiro' }, mont: 'montb', desk: 'tillS', kit: { 0: 'beat&crash', 0.6: 'beatB&crash', 0.85: 'beatD&crash' }, growl: 'grind*3 grindb', chug: 'dig*3 chugb', gtr: 'ring*3 ~', stab: 'chacha', gang: 'hey', choir: 'aah' }, vol: { saw: -1 } },
      jokes: { bars: 8, bpm: 150, key: 'D minor', chords: 'jokes', auto: { all: { vol: [1, 0.5] } }, play: { bone: 'jokes', bass: 'lean', growl: '~*6 gulp roll', keys: 'punch', stab: 'punch', gang: 'haha', kit: 'budum*3 roarD', perc: 'scrape*6 ~*2', drip: 'tap', desk: 'psst', sink: '. | . | . | . | . | . | D4!@8 | D4/ - C#4/ - A3/ - . .', saw: '. | . | . | . | . | . | D5/@8 | E5/@6 . .', chug: '~*7 roll', fx: '~*6 riser' }, vol: { bone: 1, gang: 2 } },
      sale2: { bars: 8, bpm: 150, key: 'D minor', chords: 'sale2', play: { gang: 'saleD', stab: "x'! . . . . . . . | . . . . . . x' x'", tpt: 'saleD', bone: 'howD', sink: 'howD', bass: 'tumbB', perc: 'guiro2', mont: 'montb', desk: 'tillS', kit: { 0: 'beatS&crash2', 0.8: 'beatD&crash2' }, growl: 'grind grindb', chug: 'chug chugb', gtr: 'ring ~', choir: 'aahU' }, vol: { gang: 2.5, bone: 1 } },
      fin: { bars: 8, bpm: 150, chords: 'fin', play: { bone: 'tune', tpt: 'tune', sink: 'tune', gang: 'ev', bass: 'tumb', perc: 'guiro2', mont: 'montb', desk: 'till', kit: { 0: 'beatB&crash', 0.8: 'beatD&crash' }, growl: 'riff*3 riffb', chug: 'chug*3 chugb', gtr: 'ring*3 ~', stab: 'ching', choir: 'aah', fx: 'boom ~*7' }, vol: { gang: 1 } },
      fin2: { bars: 8, bpm: 150, chords: 'fin2', play: { bone: 'tune2', tpt: 'tune2', saw: 'tune2', sink: 'tune2', gang: 'ev', bass: 'tumb', perc: { 0: 'guiro2', 0.8: 'guiro' }, mont: 'montb', desk: 'tillS', kit: { 0: 'beatB&crash', 0.74: 'beatD&crash' }, growl: 'grind*3 grindb', chug: 'dig*3 chugb', gtr: 'ring*3 ~', stab: 'chacha', choir: 'aah' }, vol: { gang: 1, saw: -1 } },
      spin2: { bars: 8, bpm: 150, chords: 'spin2', auto: { all: { vol: [-2, 0] } }, play: { mont: 'spin2', bone: 'spin2L', tpt: '~*4 spin2T', saw: 'spin2S', bass: 'spinB', growl: 'spinB', chug: 'spinG', gtr: 'spinB', perc: 'guiro2', kit: 'spinK spinK2', drip: 'glug', desk: 'chain', stab: '~*7 c2', gang: '~*7 c2', choir: '~*4 aahS', fx: ['bang ~*7', '~*4 suck'] }, vol: { mont: 3 } },
    },
    theme: { inst: 'trombone', vol: 1, tune: 'Gb4@3 F4 Eb4@2 .@2 | Ab4@3 Gb4 F4@2 .@2 | Bb4@3 Ab4 Gb4@2 .@2 | Cb5@2 Bb4@2 F4@3 .' },
    form: 'open A A2 sale deal old spin drain goo goo2 jokes sale2 fin fin2 spin2', loop: 'A', rounds: 'open:A drain:goo', count: 'honky', voice: 'bone tpt saw sink gang',
    sting: {
      score: { q: 4, len: 1, play: [['honky', 'x3:6 x4:6 x5:7 x6:9', -4, { reg: ['Bb4', 'Bb5'] }], ['school', '. . . z', -5]] },
      combo: { q: 2, len: 2, play: [['trombone', '5:8 b5/:7 4/:7 3/:7 R:9 - - .', -1, { reg: 'Eb4', mono: 1, glide: 70 }], ['stab', "x:7 . . . x:9 - . .", -6, { reg: ['G3', 'Bb4'], voices: 4 }], ['honky', 'x3 x4 x5 x6 x7 . . .', -8, { reg: ['G4', 'G5'] }], ['school', '. . y y z! . . .', -3]] },
      loss: { q: 2, len: 4, roman: 'I . V7 .', play: [['trombone', '. 5 b5/ 4/ b3/~ - - .', -1, { reg: 'Eb3', mono: 1, glide: 120 }], ['school', '. . . . . . . z!', -4]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
