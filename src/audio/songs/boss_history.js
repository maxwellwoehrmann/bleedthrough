/* NAPOLEON — "Small Man, Large Hat". E flat major, 132, twelve-eight. A march several sizes too big for its owner.
 *
 * The strut: two small steps, a leap of a whole octave to look taller, then down the stairs in dotted rhythm. I am NOT SHORT, the TA-ble is.
 *   Bb Bb Bb'! G | Ab F G | C C Ab'! F | G E F | Eb D Eb G | F E F A | Bb Ab F (D Eb F) D Bb | Eb, ta-TA!
 * A bugle, a drum and a horse announce him: that is two bars, more he was not given. A piccolo and one trumpet have the tune first, the brass believe him in A2.
 * In "trio" he sits for a painting, hand in his waistcoat, and must not move for eight bars. The kazoo is the horse. It has opinions, always in the gaps.
 * The odd idea is the step stool: he climbs up a half step (E), then another (F), and then falls off it in dominant sevenths, F E Eb D Db C B Bb, right back to
 * where he started.
 * Round two, the hat is on fire and the horse has taken over: C minor, a gallop, and the kazoo has the tune, the trumpets follow it. DUM, da-da DUM, da-da DUM.
 * Then Russia: the strut again, alone, in the minor, in the snow. Then the charge, and Waterloo, where both tunes are played at once by people who are not speaking.
 *   0.0  piccolo, trumpet, tuba, squeezebox, knuckle hooves     0.28 low strings    0.4 rock kit, timpani
 *   0.5  full brass      0.62 shouting infantry, busier kit      0.8 double kick
 * Form: salute 2 | A 8 | A2 8 | trio 8 | stool 8 | stool2 8 | fall 4, back to A (44) || neigh 2 | hunt 8 | hunt2 8 | winter 8 | charge 8 | waterloo 8, back to hunt (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_history = {
    name: 'Small Man, Large Hat', bpm: 132, beats: 4, key: 'Eb major', swing: 0.667, space: 'hall', gain: 1.4,
    delay: { time: 1, fb: 0.22, lp: 2600, hp: 500 }, tone: [7000, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.18, rel: 0.1 },
    chords: {
      salute: 'Eb | Bb7', neigh: 'G7 | %',
      A: 'Eb | Bb7/D . Eb . | Ab . Fm . | Bb7 | Cm | F7 | Bb7 | Eb . Bb7 .',
      A2: 'Eb | Bb7/D . Eb . | Ab . Fm . | Bb7 | B | Abm | Eb/Bb . Bb7 . | Eb . G7 .',
      hunt: 'Cm | % | Ab | G7 | Cm | Db | G7 | Cm . Eb7 .',
      trio: 'Ab | Eb7/G | Fm | Db | Ab/Eb | E | Eb7 | Ab . B7 .',
      hunt2: 'Cm | % | Ab | G7 | Fm | Bb7 | Eb . D7 . | G7',
      waterloo: 'Cm | G7/B . Cm . | Fm . Dm7b5 . | Cm/G . G7 . | Ab | D7 | Cm/G . G7 . | Cm@3 G7@1',
      winter: 'Cm | % | Fm | Cm | Ab | Db | G7sus4 | G7',
      charge: 'Cm | % | Db | % | Abm | % | B7 | %',
      S1: 'E | B7/D# . E . | A . F#m . | B7 | C#m | F#7 | B7 | E . C7 .',
      S2: 'F | C7/E . F . | Bb . Gm . | C7 | Db | Bbm | F/C . C7 . | F',
      fall: 'F7 . E7 . | Eb7 . D7 . | Db7 . C7 . | B7 . Bb7 .',
    },
    pat: {
      /* ---- the strut, the strut with a bigger hat, and both of them on the stool */
      strut: "Bb4 - . Bb4 Bb5! - - G5 | Ab5 - - F5 G5 - - . | C5 - . C5 Ab5! - - F5 | G5 - - E5 F5 - - . | Eb5 - - D5 Eb5 - - G5 | F5 - - E5 F5 - - A5 | Bb5 - Ab5 F5 [D5 Eb5 F5]@2 D5 Bb4 | Eb5 - - Bb4' Eb5'! . . .",
      strut2: "Bb4 - . Bb4 Bb5! - - G5 | Ab5 - - F5 G5 - Bb5' . | C5 - . C5 Ab5! - - F5 | G5 - - E5 F5 - Ab5' . | F#5 - - F5 F#5 - - B5 | Eb5 - - D5 Eb5 - - B5 | Bb5 - - G5 Ab5 F5 D5 Bb4 | Eb5 - - Bb4' Eb5'! . . .",
      stoolE: "B4 - . B4 B5! - - G#5 | A5 - - F#5 G#5 - B5' . | C#5 - . C#5 A5! - - F#5 | G#5 - - F5 F#5 - A5' . | E5 - - Eb5 E5 - - G#5 | F#5 - - F5 F#5 - - Bb5 | B5 - A5 F#5 [Eb5 E5 F#5]@2 Eb5 B4 | E5 - - B4' E5'! - G5'! .",
      stoolF: "C5 - . C5 C6! - - A5 | Bb5 - - G5 A5 - C6' . | D5 - . D5 Bb5! - - G5 | A5 - - F#5 G5 - Bb5' . | Ab5 - - G5 Ab5 - - C#6 | F5 - - E5 F5 - - C#6 | C6 - - A5 Bb5 G5 E5 C5 | F5 - - C5' F5'! . . .",
      tumble: 'F5! [. Eb5 C5] E5! [. D5 B4] | Eb5! [. Db5 Bb4] D5! [. C5 A4] | Db5! [. B4 Ab4] C5! [. Bb4 G4] | B4! [. A4 F#4] Bb4! .',
      /* ---- the cavalry: DUM, da-da DUM, da-da DUM */
      hunt: "C5 [. G4 G4] C5 [. G4 G4] | Eb5 [. D5 Eb5] G5' . | Ab5! [. G5 Ab5] Eb5 [. C5 C5] | D5 [. B4 C5] D5' . | C5 [. G4 G4] C5 [. G4 G4] | F5 [. Eb5 F5] Ab5'! . | G5 [. F5 D5] B4 [. D5 F5] | Eb5 [. D5 C5] Db5' .",
      huntlow: "G4 [. Eb4 Eb4] G4 [. Eb4 Eb4] | G4 [. G4 G4] C5' . | C5! [. Bb4 C5] Ab4 [. Ab4 Ab4] | B4 [. G4 G4] B4' . | G4 [. Eb4 Eb4] G4 [. Eb4 Eb4] | Ab4 [. Ab4 Ab4] F5'! . | D5 [. B4 B4] G4 [. G4 B4] | G4 [. G4 Eb4] G4' .",
      hunt2: "C5 [. G4 G4] C5 [. Eb5 Eb5] | G5 [. F5 Eb5] G5 - | Ab5! [. G5 Ab5] C5 [. Eb5 Eb5] | D5 [. B4 C5] D5 - | F5 [. C5 C5] F5 [. G5 Ab5] | Ab5! [. F5 F5] D5 [. F5 F5] | G5 [. Eb5 G5] F#5 [. A5 F#5] | G5! [. D5 F5] B4 [. D5 G5]",
      hunt2low: "G4 [. Eb4 Eb4] G4 [. G4 G4] | C5 [. C5 C5] C5 - | Eb5! [. Eb5 Eb5] Ab4 [. Ab4 Ab4] | B4 [. G4 G4] B4 - | Ab4 [. Ab4 Ab4] Ab4 [. C5 C5] | D5! [. Bb4 Bb4] Bb4 [. Bb4 Bb4] | Bb4 [. G4 Bb4] A4 [. C5 A4] | B4! [. B4 B4] G4 [. G4 B4]",
      /* the strut has lost its feather */
      loo: "G4 - . G4 G5! - - Eb5 | F5 - - D5 Eb5 - - . | Ab4 - . Ab4 F5! - - D5 | Eb5 - - B4 D5 - - . | C5 - - B4 C5 - - Eb5 | D5 - - C#5 D5 - - F#5 | G5 - F5 D5 [B4 C5 D5]@2 B4 G4 | C5 - - G4' C5'! - B4'! .",
      loohorse: "[C5 G4 G4]*4 | [D5 G4 G4]*2 [Eb5 G4 G4]*2 | [F5 C5 C5]*2 [F5 D5 D5]*2 | [G5 D5 D5]*2 G5> . | [Eb5 C5 C5]*4 | [F#5 D5 D5]*4 | [Eb5 C5 C5]*2 [D5 B4 B4]*2 | [C5 G4 G4]*2 C5'! [G5 F#5 Ab5 F5 C5>]",
      salute: "Eb5 [. . Bb4] Eb5 [. . G5] | Bb5! - . .", salutelow: 'x! [. . x] x [. . x] | x! - . .', whinny: '. | . . [G5 F#5 Ab5 F5 C5>] .', neighH: '[C5 Eb5 G5] Ab5~ - [F#5 Eb5 C5>] | . . [G4 G4 G4] [G4 G4 G4]', neighT: '. | . . [G4 G4 G4] [B4 B4 D5]',
      /* ---- hand in waistcoat, eyes on the horizon */
      noble: 'C5 - - Db5 Eb5 - - - | Db5 - - C5 Bb4 - - - | Ab4 - - Bb4 C5 - - Ab4 | F5 - - Eb5 Db5 - - - | C5 - - Db5 Eb5 - - Ab5 | Ab5! - - F#5 E5 - - - | Eb5 - - F5 G5 - - Bb5 | Ab5 - - - F#5 - . .',
      fifes: ". . . . [Ab4 Bb4 C5] Eb5' | . . . . [G4 Ab4 Bb4] Eb5' | . . . . [F4 G4 Ab4] C5' | . . . . [Ab4 Bb4 C5] F5' | . . . . [Eb5 F5 Eb5] C5' | . . . . [B4 C#5 D#5] E5' | [Eb5 F5 Eb5] Db5' [Bb4 C5 Bb4] G4' [Bb4 Db5 Eb5] G5' | . . . . [B4 C5 D5] G5'",
      /* ---- Russia: the strut again, minor, with nobody behind him */
      winter: 'G3 - . G3 G4 - - - | F4 - . D4 Eb4 - - . | C4 - . C4 Ab4 - - - | G4 - . D4 Eb4 - - . | C4 - . B3 C4 - . Eb4 | Db4 - . C4 Db4 - . F4 | G4~ - - - - - - - | - - - - . . . .',
      /* ---- bugles */
      bugle: '. | G4 [. C5 C5] Eb5 - | . | Ab4 [. Db5 Db5] F5 - | Eb5 [. B4 B4] Eb5 [. B4 B4] | Ab5 - Eb5 [. Eb5 Ab5] | F#5! [F#5 F#5 F#5] A5! [A5 A5 A5] | B5! - [F#5 A5 B5] [Eb5 F#5 A5]',
      answers: ". | . . . . . . [Eb5 Eb5 Eb5] G5' | . | . . . . . . [F5 F5 F5] D5' | . . G4' G4' . . . . | . . A4' A4' . . . . | . | . . . . . . [Bb4 Bb4 Bb4] D5'",
      over: 'E5@8 | F#5@4 G#5@4 | C#6@4 A5@4 | F#5@6 . . | G#5@4 E5@4 | C#6@4 Bb5@4 | B5@8 | B5@4 Bb5@4', overF: 'F5@8 | G5@4 A5@4 | D6@4 Bb5@4 | G5@6 . . | F5@4 Ab5@4 | F5@4 Db6@4 | C6@4 E5@4 | F5@4 . . . .',
      /* ---- the horse */
      horse: '. | . . . [. [G5 Ab5] [F#5 C5>]] | . | . . . [F5 E5 F#5 Eb5 Bb4>] | . | . | . | . . . [. Bb4 [G5 F#5 Ab5 F5 C5>]]', horse2: '. | . | . | . . . [Ab4 . [F5 E5 F#5 Eb5 Bb4>]] | . | . . . [Eb5 D5 E5 C#5 Ab4>] | . | . . . [G5 F#5 Ab5 F5 C5>]', horse3: '. . . . | . . . [G5 F#5 Ab5 F5 C5>] | . | . . . [F5 E5 F#5 Eb5 Bb4>] | . | . . . [Ab5 G5 A5 F#5 C#5>] | . | . . . [. [G5 Ab5] [F#5 C5>]]', sulk: '. | . | . | . . . [G4 F#4 Ab4 F4 C4>] | . | . | . | .',
      yawn: '. | . | . | . . Db5>@2 | . | . | . | . . . [. [F5 F#5] [E5 Bb4>]]', horseC: '. | . . . [Eb5 D5 E5 C#5 Ab4>] | . | . . . [F5 E5 F#5 Eb5 Bb4>] | . | . . . [Ab5 G5 A5 F#5 C#5>] | . | . . . [. [F#5 G5] [F5 B4>]]', neigh: '. | . | . | . | . | . | . . [G5 F#5 Ab5 F5 C5>] . | .', horseE2: '. | . . . [. [A5 Bb5] [Ab5 D5>]] | . | . . . [G5 F#5 Ab5 F5 C5>] | . | . | . | . . . [Ab5 G5 A5 F#5 C#5>]', horseE: '. | . . . [. [Ab5 A5] [G5 C#5>]] | . | . . . [F#5 F5 G5 E5 B4>] | . | . | . | . . . [G5 F#5 Ab5 F5 C5>]',
      horseF: 'C5 - . C5 F5! - . F5 | G5 - . E5 F5 - [F5 E5 F#5 Eb5 Bb4>] . | D5 - . D5 Bb4! - . Bb4 | A4 - . F#4 G4 - [G5 F#5 Ab5 F5 C5>] . | Ab4 - . G4 Ab4 - . F5 | F4 - . E4 F4 - . F5 | C5 - . A4 Bb4 G4 E4 C4 | F4 - . C4\' F4\'! . [F5 E5 F#5 Eb5 Bb4>] .', trip: "F4! . E4! . | Eb4! . D4! . | Db4! . C4! . | B3! . Bb3! [F5 E5 F#5 Eb5 Bb4>]",
      /* ---- tuba: oom, with ambitions */
      oomA: "R . 5v [. . 5v] | R . R [. . nb] | R . R [. . 5v] | R . 5v [. . nb] | R . 5v [. . nb] | R . 5v [. . nb] | R 3 5 [7 . 5] | R [. . 5v] R' nb'",
      oomA2: "R [. . R] 5v [. . 5v] | R . R [. . nb] | R [. . 3] R [. . 5v] | R [D2 Eb2 E2] F2 [. . nb] | R . 5v . | R . 5v [. . nb] | R . R [Bb1 C2 D2] | R [. . 5v] R' nb'",
      oomH: 'R [. R R] R [. R R] | R [. R R] R [. R R] | R [. R R] R [. R R] | R [. R R] 5v [. 5v 5v] | R [. R R] R [. R R] | R [. R R] R [. R R] | R [. R R] 5v [. 5v 7v] | R [. R R] R [. . nb]',
      oomC: '. | . . . [. . nb] | R [. R R] R [. R R] | R [. R R] R [. R R] | R [. R R] R [. R R] | R [. R R] R [. R R] | R [. R R] R [. R R] | R [. R R] R nb', oomT: "R . 5v . | R . 5 [. . nb] | R . 5v . | R . 5v [. . nb] | R . R . | R . 5v [. . nb] | R 3 5 7 | R . R' nb'",
      oomF: "R [. . R] 5v [. . 5v] | R . R [. . nb] | R [. . 3] R [. . 5v] | R [. . 3] 5 [. . nb] | R [. . R] 5v [. . nb] | R [. . R] 5v [. . nb] | R 3 5 [7 . 5] | R [. . 5v] n nb",
      snow: 'R@3 . | . | R@3 . | R@3 . | R@3 . | R@3 . | R@4 | R@2 [R R R] [R R R]', slide: 'R! . R! . | R! . R! . | R! . R! . | R! . R! nb', oomS: 'R! . R . | R! - . .', oomL: 'R [. . 5v] R [. . nb] | R [. . 5v] R [. . nb] | R [. . 5v] R [. . 5v] | R [. . 3] 5 [. . nb] | R [. . 5v] R [. . nb] | R [. . 5v] R [. . nb] | R [. . 5v] R [. . 5v] | R . R nb',
      /* ---- low strings: the actual horsepower */
      trot: 'R [. R R] R [. R R]', gallop: "[R R R] [R R R] [R R R] [R R R]", 
      chop: ". x' . x'", chopB: ". x' . [x' . x']", squeeze: ". x' . x' | . x' . x' | . x' . x' | . x' . [x' . x'] | . x' . x' | . x' . x' | . x' x' x' | x' [. . x'] x'! .", hold: 'x | x | x | x | x | x | x | x@2 x@2', cold: 'x:3 | x:3 | x:4 | x:3 | x:4 | x:4 | x:5 | x:6',
      sawing: "[x' x' x'] [x' x' x'] [x' x' x'] [x' x' x']", swell: 'x:4 | x:5 | x:5 | x:6 | x:6 | x:7 | x:8 | x:9',
      hits: "x! . . . | . . . [x x x'] | x! . . . | . . . [x x x'] | x' . . . | x' . . . | x' . x' . | x! [. . x'] x'! .", stabH: "x'! . . . | . . . x'! | x'! . . . | . . . x'! | x'! . . . | . . . x'! | x'! . x' . | x'! [. . x'] x'! .", falls: "x'! . x'! . | x'! . x'! . | x'! . x'! . | x'! . x'! .",
      /* ---- infantry */
      hup: ". . . . | . . . x'! | . . . . | . . . x'! | . . . . | . . . . | . . . . | . [. . x'!] x'! .", hey: "x'! . . . | . . . x'! | x'! . . . | . . . x'! | x'! . . . | . . . x'! | x'! . x'! . | x'! [. . x'] x'! .",
      left: ". x' . x'", rally: '. | . . x\' x\' | . | . . x\' x\' | . x\' . x\' | . x\' . x\' | x\' x\' x\' x\' | x\' x\' x\'! .',
      /* ---- drums, in twelfths of a bar */
      salD: { s: 'X.....X.....|........xxxx', b: '............|X...........', B: '............|X...........', G: '............|X...........' }, neighD: { B: 'X...........|............', G: 'X...........|............', s: '............|......xxxXXX' }, call: { r: '............|.........X..' },
      side: { b: 'x.....o.....', s: '..ox.oo.ox.o|..ox.oo.oxoo' }, side2: { b: 'x.....x.....', s: 'x.ox.ox.oxoo|x.ox.oxxxx.o' }, crash: { c: 'X...........|............|............|............' }, crash2: { c: 'X...........|............|............|............|X...........|............|............|......X.....' }, crash1: { c: 'X...........|............' }, side0: { s: '..o.....o...|..o.....oxoo' }, sideR0: { s: '..o.....o...|x.oxooxxxXXX' }, sideR1: { b: 'x.....o.....', s: '..ox.oo.ox.o|x.ox.oxxxxXx' }, sideR: { b: 'x.....x.....', s: 'x.ox.ox.oxoo|xxxxxxXxxXXX' }, clockh: { k: 'x...........|......x.....' },
      rollup: { s: 'oooooooooooo|oooooooooooo|oooooooooooo|xxxxxxxxxxxx|xxxxxxxxxxxx|rrrrrrrrrrrr|X..X..X..X..|XxxXxxXxxXxx', b: 'x...........|x...........|x...........|x.....x.....|x.....x.....|x.....x.....|x..x..x..x..|x..x..x.....' },
      canon: { B: 'x...........|............|x...........|............|x...........|............|x...........|............' }, snowroll: { s: '............|............|............|............|............|............|oooooooooooo|oxoxxoxxxxXX' }, gust: '. | . | . | y | . | . | . | y',
      big: { G: 'X...........|............|X...........|............|X...........|............|............|............', b: 'X....xX....x|X...........|X....xX....x|X...........|X..xxxX..xxx|X...........|............|............', c: '............|X...........|............|X...........|............|X...........|............|............' },
      tiptap: { k: 'x.....x.....', t: '.....o.....o|.....o.oo..o' }, canter: { k: 'x.....x.....', t: '.oo....oo...|.oo....oo..o' }, gallopK: { k: 'x..x..x..x..', t: '.xx.xx.xx.xx' }, far: { k: 'o...........|............', t: '....o......o|............' }, crop: { r: '............|............|............|.........x..' },
      strutK: { k: 'x.....x.....|x.....x....x', s: '...x.....x..', h: 'x.ox.ox.ox.o', o: '............|............|............|...........x' }, strutB: { k: 'x....xx.....|x....xx..x..', s: '...x.....x..|...x.....x.x', r: 'x.xx.xx.xx.x' },
      charge: { k: 'x.xx.xx.xx.x', s: '...x.....x..', r: 'x..x..x..x..' }, dbl: { k: 'xxxxxxxxxxxx', s: '...X.....X..', r: 'x..x..x..x..' }, dblh: { k: 'x.xxxxx.xxxx', s: '...X.....X..', r: 'x..x..x..x..' }, build: { k: '............|............|x...........|x...........|x.....x.....|x.....x.....|x..x..x..x..|x..x..x..x..', s: '............|............|............|............|............|............|x..x..x..x..|xxxxxxXXXXXX', t3: '............|............|............|............|x..x..x..x..|xoxxoxxoxxox|............|............' },
      down: { k: 'x.....x.....', s: '...x.....x..', t1: '....xx......|............|............|............', t2: '..........xx|....xx......|............|............', t3: '............|..........xx|....xx....xx|....xx......', c: 'X...........|............|............|......X.....', e: '............|............|............|.........o.o' },
      timpA: 'R! . . . | . | R . . . | . . . [5v 5v 5v] | R . . . | R . . . | R . 5v . | R [. . 5v] R! .', timpT: '. | . | . | . | . | . | . | R . [R R R] R', timpG: 'R! . R . | R . 5v . ', timpF: 'R! . R! . | R! . R! . | R! . R! . | R! . R! .', timpS: 'R! . R . | R! . [R:5 R:5 R:6] [R:6 R:7 R:8]', timpR: '. | . | . | . | R:3 . . . | R:4 . . . | [R:3 R:3 R:4] [R:4 R:4 R:5] [R:5 R:5 R:6] [R:6 R:6 R:7] | R:8 . . .', timpR1: '[R:4 R:4 R:5] [R:5 R:5 R:6] [R:6 R:6 R:7] [R:7 R:8 R:9]', timpC: '. | R:5 . . . | . | R:6 . . . | R:7 . R . | R:7 . R . | [R R R] R [R R R] R | [R:7 R:7 R:7]*2 [R:8 R:8 R:8]*2',
    },
    tracks: {
      hooves: { inst: 'school', vol: -3, pan: 0.3, rev: 0.1, vel: 0.78 },
      army: { inst: 'orch', vol: -3, pan: -0.08, rev: 0.14, vel: 0.76, mix: { b: -11, B: -7, G: -4, s: 1 } },
      bass: { inst: 'tuba', vol: -1, ivol: [2, 0], reg: 'Bb1', mono: true, vel: 0.8, rev: 0.05, gate: 0.85, eq: [['pk', 300, 0.8, -2]] },
      box: { inst: 'accordion', vol: -9, ivol: [2, 0], pan: -0.32, rev: 0.12, reg: ['F3', 'G4'], voices: 3, vel: 0.62, eq: [['pk', 320, 0.8, -3]] },
      fife: { inst: 'flute', vol: -1, pan: -0.12, rev: 0.22, dly: 0.05, mono: true, legato: true, oct: 1, vel: 0.8, ivol: [2, -1] },
      horse: { inst: 'kazoo', vol: -4, pan: 0.42, rev: 0.12, mono: true, vel: 0.85 },
      rider: { inst: 'kazoo', vol: -0.5, pan: -0.14, rev: 0.14, mono: true, vel: 0.9, eq: [['pk', 2700, 1, -6]] },
      low: { inst: 'spicc', vol: -3, pan: -0.16, rev: 0.1, reg: 'Eb2', vel: 0.8, in: 0.28, enter: 2, pump: true, eq: [['pk', 300, 0.9, -3]] },
      tpt: { inst: 'trumpet', vol: 2, pan: 0.1, rev: 0.2, mono: true, legato: true, vel: 0.84, eq: [['pk', 2900, 1, -2]] },
      timp: { inst: 'timp', vol: -5, pan: 0.06, rev: 0.16, reg: 'D2', vel: 0.8, in: 0.4 },
      pomp: { inst: 'brass', vol: -3, pan: -0.1, rev: 0.22, reg: ['Bb2', 'Bb3'], voices: 3, vel: 0.85, eq: [['pk', 330, 0.9, -3]] },
      kit: { inst: 'rock', vol: 0, rev: 0.06, vel: 0.82, in: 0.4 },
      brass: { inst: 'brass', vol: -2.5, pan: -0.14, rev: 0.2, vel: 0.8, harm: 1, in: 0.44, eq: [['pk', 330, 0.9, -3]] },
      stab: { inst: 'brass', vol: -6.5, pan: 0.05, rev: 0.2, reg: ['Bb2', 'Bb3'], voices: 3, vel: 0.85, in: 0.42, enter: 2, eq: [['pk', 330, 0.9, -3]] },
      men: { inst: 'chant', vol: -4.5, rev: 0.2, reg: ['Bb2', 'C4'], voices: 3, vel: 0.85, in: 0.6 },
      saws: { inst: 'spicc', vol: -8, pan: 0.36, rev: 0.16, reg: ['Bb3', 'D5'], voices: 3, vel: 0.62, in: 0.55, enter: 2, pump: true },
    },
    sections: {
      salute: { bars: 2, chords: 'salute', play: { tpt: 'salute', pomp: 'salutelow', fife: 'salute', army: 'salD', bass: 'oomS', timp: 'timpS', hooves: 'call', horse: 'whinny', kit: 'crash1' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.2, -1] } }, play: { hooves: 'tiptap&crop', army: 'side*3 sideR1', bass: 'oomA', box: 'squeeze', fife: 'strut', tpt: 'strut', horse: 'horse', low: 'trot', timp: 'timpA', kit: { 0: 'strutK&crash', 0.62: 'strutB&crash', 0.85: 'dblh&crash' }, brass: { 0.62: 'strut' }, stab: 'hits', men: 'hup', saws: 'chop' } },
      A2: { bars: 8, chords: 'A2', auto: { all: { vol: [-0.6, -0.4] } }, play: { hooves: 'canter&crop', army: 'side2*3 sideR', bass: 'oomA2', box: 'chopB', fife: 'strut2', horse: 'horse2', low: 'trot', tpt: 'strut2', timp: 'timpA', kit: { 0: 'strutK&crash', 0.6: 'strutB&crash2', 0.8: 'dblh&crash2' }, brass: 'strut2', stab: 'hits', men: 'hup', saws: 'chop' } },
      trio: { bars: 8, chords: 'trio', auto: { all: { vol: [-2.5, -1.5] } }, play: { hooves: 'clockh', army: 'side0*3 sideR0', bass: 'oomT', box: 'hold', tpt: 'noble', fife: 'fifes', low: { 0.6: 'trot' }, timp: 'timpT', kit: { 0.55: 'strutK' }, brass: { 0.55: 'noble' }, saws: 'chop', men: 'left', horse: 'yawn' }, vol: { box: -1, men: -4, kit: -2, tpt: 1, brass: -3, fife: -3 } },
      stool: { bars: 8, key: 'E major', chords: 'S1', auto: { all: { vol: [-1, -1] } }, play: { hooves: 'canter', army: 'side2&crash2', bass: 'oomF', box: 'chopB', fife: 'stoolE', horse: 'horseE', low: 'gallop', tpt: 'stoolE', timp: 'timpA', kit: { 0: 'strutB&crash2', 0.6: 'dblh&crash2', 0.85: 'dbl&crash2' }, brass: 'stoolE', stab: 'hits', men: 'hup', saws: 'chop' } },
      stool2: { bars: 8, key: 'F major', chords: 'S2', auto: { all: { vol: [-0.6, -0.6] } }, play: { hooves: 'canter', army: 'side2&crash2', bass: 'oomF', box: 'chopB', fife: 'stoolF', horse: 'horseE2', low: 'gallop', tpt: 'stoolF', timp: 'timpA', kit: { 0: 'strutB&crash2', 0.6: 'dblh&crash2', 0.85: 'dbl&crash2' }, brass: 'stoolF', stab: 'stabH', men: 'hey', saws: 'chop' } },
      fall: { bars: 4, chords: 'fall', auto: { all: { vol: [-2, -2] } }, play: { hooves: 'canter', army: 'side2', bass: 'slide', box: 'falls', fife: 'tumble', horse: 'trip', low: 'trot', tpt: 'tumble', timp: 'timpF', kit: 'down', brass: 'tumble', stab: 'falls', men: '~*3 left' } },
      /* ---- round two. The horse would like a word */
      neigh: { bars: 2, key: 'C minor', chords: 'neigh', play: { rider: 'neighH', tpt: 'neighT', army: 'neighD', low: '~ gallop', bass: 'R!@4 | .', pomp: 'x!@4 | .', timp: '~ timpR1', hooves: '~ gallopK', kit: 'crash1' } },
      hunt: { bars: 8, key: 'C minor', chords: 'hunt', play: { rider: 'hunt', tpt: 'hunt', brass: { 0.6: 'huntlow' }, hooves: 'gallopK', army: 'side2&crash', bass: 'oomH', box: 'chopB', low: 'gallop', timp: 'timpG', kit: { 0: 'charge&crash', 0.75: 'dbl&crash' }, stab: 'stabH', men: 'hey', saws: 'chop' }, vol: { hooves: 2, tpt: -1, box: -2 } },
      hunt2: { bars: 8, key: 'C minor', chords: 'hunt2', auto: { all: { vol: [-1, -0.8] } }, play: { rider: 'hunt2', tpt: 'hunt2', brass: 'hunt2low', hooves: 'gallopK', army: 'side2&crash', bass: 'oomH', box: 'chopB', low: 'gallop', timp: 'timpG', kit: { 0: 'charge&crash2', 0.7: 'dbl&crash2' }, stab: 'stabH', men: 'hey', saws: 'chop' }, vol: { hooves: 2, brass: -2, box: -2 } },
      winter: { bars: 8, key: 'C minor', chords: 'winter', play: { hooves: 'far', army: 'canon&snowroll&gust', bass: 'snow', box: 'cold', fife: 'winter', horse: 'sulk', timp: 'timpR' }, vol: { fife: 2, box: 0, bass: -4 } },
      charge: { bars: 8, key: 'C minor', chords: 'charge', auto: { all: { vol: [-4, 0.5] }, saws: { lp: [900, 14000] } }, play: { hooves: 'canter gallopK*6', army: 'rollup', bass: 'oomC', low: '~*2 trot*2 gallop*4', tpt: 'bugle', box: 'swell', timp: 'timpC', kit: 'build', stab: 'swell', men: 'rally', saws: '~*2 sawing*6', horse: 'horseC' }, vol: { box: -2 } },
      waterloo: { bars: 8, key: 'C minor', chords: 'waterloo', auto: { all: { vol: [-0.6, -0.4] } }, play: { tpt: 'loo', fife: 'loo', brass: 'loo', rider: 'loohorse', hooves: 'gallopK', army: 'side2&crash2', bass: 'oomL', low: 'gallop', timp: 'timpG', kit: { 0: 'charge&crash2', 0.6: 'dblh&crash2', 0.85: 'dbl&crash2' }, stab: 'hits', men: 'hey', box: 'chopB' }, vol: { rider: -7, box: -2 } },
    },
    theme: { inst: 'flute', vol: 0.5, tune: "[Bb4@3 .@2 Bb4]@2 [Bb5@5 G5]@2 | [Ab5@5 F5]@2 G5@2 | [C5@3 .@2 C5]@2 [Ab5@5 F5]@2 | [G5@5 E5]@2 F5@2" },
    form: 'salute A A2 trio stool stool2 fall neigh hunt hunt2 winter charge waterloo', loop: 'A', rounds: 'salute:A neigh:hunt', count: 'spicc', voice: 'tpt fife brass rider',
    sting: {
      score: { q: 3, len: 1, play: [['trumpet', 'x1:6 x2:7 x3:9', -7, { reg: ['Bb4', 'G5'] }], ['flute', 'x3:6 x4:6 x5:8', -9, { reg: ['Bb4', 'G5'] }]] },
      combo: { q: 3, len: 2, play: [['kazoo', '5:9 b5:8 4:8 3:8 . . R:9 - - . . .', -4, { reg: 'Bb4', mono: 1 }], ['brass', 'x:7 . . . . . x:9 - - . . .', -6, { reg: ['Bb3', 'F5'], voices: 4 }], ['orch', 'D! . . s s s D!+c . . . . .', -4]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
