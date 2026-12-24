/* THE PHANTOM — "Star of Every Role". C minor, 168, a waltz with a knife in it.
 *
 * In a theatre somebody knocks three times with a stick before the curtain goes up. KNOCK KNOCK KNOCK, and a very large organ. That is how he comes in, and because it is a
 * waltz, three knocks are one bar, and they fill every hole he leaves for his applause:
 *   LOOK at me, I'M the star   G - F# | G - Eb | C   (knock knock knock)       LOOK at the TEARS I cry   Ab - G | Ab - F | D   (knock knock knock)
 *   DO not look, DON'T you dare LOOK AT ME, LOOK   C - B | C - Ab | F Ab C | Db   (the knife)        well THAT was the END of it   Eb - D | G - B | C   (knock ..)
 * "rent" is the oldest play there is, for three people, and he is all of them. You MUST pay the rent (trombone). I CAN'T pay the rent (theremin). MUST! CAN'T! MUST! CAN'T!
 * I'LL pay the rent (a trumpet, in C major). My hero. Curses.
 * The bridge is the wardrobe: the same tune, all sixteen bars, but every four bars he is wearing something else. A cowboy, a robot, a baby, a dying swan. The swan takes its time.
 * Round two, the mask slips. F sharp minor, the other end of the circle, half as fast, guitars, a choir, and the tune is seen in a mirror: what fell now climbs.
 *   F# - G | F# - A | C#   (HA HA HA)      E - F# | E - G | B   (HA HA HA) ..
 * "face" is what is under it: somebody small who has to practise his scales, and always makes the same mistake on the way down. In "both" the tune and its mirror are sung at
 * the same time, and they fit, because they were always two halves of one mask. Then he bows. Then he bows again, faster. Then again.
 *   0.0  organ, pedals, short strings, knocks, timpani, cello     0.2 kit     0.36 trumpet     0.46 choir     0.5 brass, guitars     0.62 people who knock along
 * The highest voice is the tune, always. Form (three beats): knock 4 | A 16 | rent 16 | A2 16 | wardrobe 16 | trap 8, back to A (72) || slip 4 | mirror 16 | mirror2 16 |
 * face 16 | both 16 | bows 8, back to mirror (72)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_drama = {
    name: 'Star of Every Role', bpm: 168, beats: 3, key: 'C minor', space: 'hall', gain: -0.7,
    delay: { time: 1, fb: 0.22, lp: 2800, hp: 500 }, tone: [6000, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.2, rel: 0.12 },
    chords: {
      knock: 'Cm | Cm | Db | G7',
      A: 'Cm | % | Cm/Eb | % | Fm | % | Dm7b5 | G7 | Ab | % | Fm | Db | Cm/G | G7 | Cm | G7',
      rent: 'Cm | % | % | Ab | Eb . Ab | Bbm | % | Gb | Db | G7 | % | G7b9 | G7 | C | % | Ab . G7',
      ward: 'C | % | % | % | F | % | Dm7 | G7 | Ab | % | Fm | Db | Cm/G | G7 | Cm | %',
      trap: 'Cm | Db | D7 | Eb | G7 | % | % | %',
      slip: 'F#m | % | G | C#7',
      M: 'F#m | % | F#m/A | F#m | Em | % | Em/G | Em | D | % | Bm | G | C#7 | % | F#m | C#7',
      face: 'F#m | D | E | F#m | F#m | D | Bm | C#7 | A | Bm | E | A | Dmaj7 . D7 | Bm | F#m | C#7',
      both: 'F#m | % | F#m/A | % | Bm | % | C#7 | % | D | % | Bm | G | F#m/C# | C#7 | F#m | C#7',
      bows: 'F#m/C# | C#7 | F#m | % | F#m/C# . C#7 | C#7 F#m . | F#m C#7 F#m | C#7',
    },
    pat: {
      /* ---- the tune, and what it looks like an octave down */
      tune: 'G5! - F#5 | G5 - Eb5 | C5 - - | . . . | Ab5! - G5 | Ab5 - F5 | D5 - - | . . . | C6! - B5 | C6 - Ab5 | F5 Ab5 C6 | Db6! - . | Eb5! - D5 | G5 - B4 | C5! - - | . . .',
      tune2: 'G5! - [F#5 G5] | G5 - [F5 Eb5] | C5 - - | . . . | Ab5! - [G5 Ab5] | Ab5 - [G5 F5] | D5 - - | . . . | C6! - [B5 C6] | C6 - [Bb5 Ab5] | F5 Ab5 C6 | Db6! - . | Eb5! - D5 | G5 - B4 | C5! - - | . . .',
      low: 'G4! - F#4 | G4 - Eb4 | C4 - - | . . . | Ab4! - G4 | Ab4 - F4 | D4 - - | . . . | C5! - B4 | C5 - Ab4 | F4 Ab4 C5 | Db5! - . | Eb4! - D4 | G4 - B3 | C4! - - | . . .',
      /* a man leaning on a pillar, one half step lower every bar */
      lean: 'C4 - - | B3 - - | Bb3 - - | A3 - - | Ab3 - - | C4 - - | Ab3 - - | G3 - - | Eb4 - - | C4 - - | Ab3 - - | F3 - Ab3 | G3 - - | F3 - - | Eb3 - - | . . .',
      /* ---- the oldest play there is */
      must: '. . G4 | Eb4! Eb4 D4 | C4> - . | . | . . Ab4 | F4! F4 E4 | Db4> - . | . | . . G4 | B3! - . | . . G4 | Ab4! - . | . . . | . | . | . . . ',
      mustO: '. . G3 | Eb3! Eb3 D3 | C3 - . | . | . . Ab3 | F3! F3 E3 | Db3 - . | . | . . G3 | B2! - . | . . G3 | Ab3! - . | . . . | . | . | . [G3 F3] [Eb3 D3]',
      cant: '. | . | . . Eb5 | C6! C6 Bb5 | G5> - . | . | . . F5 | Db6! Db6 C6 | Ab5> - . | . . G5 | D6! - . | . . G5 | F6! - . | . | . | Eb6! - D6/',
      hero: '. | . | . | . | . | . | . | . | . | . | . | . | . . G4 | C5! E5 G5 | C6! - - | - . .',
      heroB: '. | . | . | . | . | . | . | . | . | . | . | . | . | x! x x | x! - - | - . .',
      /* ---- the wardrobe */
      cowboy: "[G5! D5] [E5 D5] F#5 | [G5 E5] [C5 D5] E5 | [C5 G4] [E4 G4] [C5 E5] | C5' . .", cowB: "C4'? x'? x'? | G3'? x'? x'? | C4'? x'? x'? | C4' . .",
      robot: "A5' A5' G#5' | A5' A5' F5' | [D5 F5] [A5 D6] [A5 F5] | D5' . .", botB: "F3' C4' F3' | F3' C4' F3' | D3' A3' D3' | G3' . G3'",
      baby: 'C6 - B5 | C6 - Ab5 | F5 Ab5 C6 | Db6 - -', babyL: 'Ab4 C5 Eb5 | Ab4 C5 Eb5 | F4 Ab4 C5 | F4 Ab4 -',
      swan: 'Eb5~ - D5/ | G5~ - B4/ | C5~ - - | - - G4/', swanH: '[G3 C4] [Eb4 G4] [C5 G4] | [G3 B3] [D4 F4] [B4 F4] | [C4 Eb4 G4] [C5 Eb5 G5] C6 | .',
      /* ---- the trapdoor was there. He was aiming for it */
      trap: 'G5! F#5 G5 | Ab5! G5 Ab5 | A5! G#5 A5 | Bb5! A5 Bb5 | B5! - - | - - . | . | .', trapL: 'G4! F#4 G4 | Ab4! G4 Ab4 | A4! G#4 A4 | Bb4! A4 Bb4 | B4! - - | - - . | . | .',
      fall: '. | . | . | . | . | F6! - - | B3/ - - | . . .', gliss: '. | . | . | . | . | [F6 D6 B5 G5] [F5 D5 B4 G4] [F4 D4 B3 G3] | . | . . .',
      /* ---- in the mirror */
      mirror: 'F#4! - G4 | F#4 - A4 | C#5 - - | . . . | E4! - F#4 | E4 - G4 | B4 - - | . . . | D5! - C#5 | D5 - F#5 | B4 D5 F#5 | G5! - - | F5! - F#5 | G#5 - F5 | F#5! - - | . . .',
      mirrorH: 'F#5! - G5 | F#5 - A5 | C#6 - - | . . . | E5! - F#5 | E5 - G5 | B5 - - | . . . | D6! - C#6 | D6 - F#5 | B5 D6 F#6 | G6! - - | F6! - F#6 | G#6 - F6 | F#6! - - | . . .',
      mirrorL: 'F#3! - G3 | F#3 - A3 | C#4 - - | . . . | E3! - F#3 | E3 - G3 | B3 - - | . . . | D4! - C#4 | D4 - F#4 | B3 D4 F#4 | G4! - - | F4! - F#4 | G#4 - F4 | F#4! - - | . . .',
      /* ---- the half under it. C sharp, C, B, A, F sharp: everybody in this building makes that mistake */
      scales: 'F#4 G#4 A4 | B4 C#5 - | B4 A4 G#4 | F#4 - - | F#4 G#4 A4 | B4 C#5 - | D5 C#5 B4 | G#4 - - | A4 B4 C#5 | D5 E5 - | D5 C#5 B4 | A4 - - | C#5 - C5 | B4 - A4 | F#4 - - | . . .',
      scalesL: 'F#3:3 C#4:3 A3:3 | D3:3 A3:3 F#3:3 | E3:3 B3:3 G#3:3 | F#3:3 C#4:3 A3:3 | F#3:3 C#4:3 A3:3 | D3:3 A3:3 F#3:3 | B2:3 F#3:3 D3:3 | C#3:3 G#3:3 F3:3 | A2:3 E3:3 C#3:3 | B2:3 F#3:3 D3:3 | E3:3 B3:3 G#3:3 | A2:3 E3:3 C#3:3 | D3:3 A3:3 F#3:3 | B2:3 F#3:3 D3:3 | F#2:3 C#3:3 A2:3 | C#3:3 - -',
      faceO: '. | . | . | . | . | . | . | . | A5 - - | D5 E5 - | G#5 - - | E5 - - | F#5 - - | D5 - - | C#5 - - | . . .',
      /* ---- both halves */
      both: 'C#5! - C5 | C#5 - A4 | F#4 - - | . . . | D5! - C#5 | D5 - B4 | G#4 - - | . . . | F#5! - F5 | F#5 - D5 | B4 D5 F#5 | G5! - . | A4! - G#4 | C#5 - F4 | F#4! - - | . . .',
      bothH: 'C#6! - C6 | C#6 - A5 | F#5 - - | . . . | D6! - C#6 | D6 - B5 | G#5 - - | . . . | F#6! - F6 | F#6 - D6 | B5 D6 F#6 | G6! - . | A5! - G#5 | C#6 - F5 | F#5! - - | . . .',
      bothM: 'F#3! - G3 | F#3 - A3 | C#4 - - | . . . | B3! - C#4 | B3 - D4 | F4 - - | . . . | A3! - B3 | A3 - F#3 | D4 B3 A3 | G3! - . | C#4! - B3 | F3 - G#3 | F#3! - - | . . .',
      /* ---- he bows, three bars. He bows, two bars. He bows. Would somebody please clap */
      bow: 'A4! - G#4 | C#5 - F4 | F#4! - - | . . . | A4! G#4 C#5 | F4 F#4! . | [A4 G#4] [C#5 F4] F#4! | . . .', bowH: 'A5! - G#5 | C#6 - F5 | F#5! - - | . . . | A5! G#5 C#6 | F5 F#5! . | [A5 G#5] [C#6 F5] F#5! | . . .', bowL: 'C#4 - C#4 | F3 - B3 | A3! - - | . . . | C#4! C#4 C#4 | B3 A3! . | [A3 G#3] [F3 G#3] A3! | . . .',
      /* ---- curtain */
      grand: ". . . | [C6! B5 C6@4]@2 - | [Ab5 F5 Db5 F5] [Db5 Ab4 F4 Ab4] [F4 Db4 Ab3 F3] | [B3 D4 F4 G4] [B4 D5 F5 G5] B5!", grandC: ". . . | x! - - | x! - - | . . x!'", grandP: 'R! - - | R! - - | R! - - | R! - n',
      slipO: '[F#5! F5 F#5@4]@2 - | [C6 A5 F#5 D#5] [C5 A4 F#4 D#4] [C4 A3 F#3 D#3] | G3+B3+D4+G4! - - | . . .', slipW: 'C6! - - | F#4/ - - | . | .', slipG: 'R! - - | - - - | R! - - | R! R! R!',
      /* ---- the waltz. In the fourth bar everybody listens to the stick */
      oom: "R - . | R - . | R - . | R . . | R - . | R - . | R - . | R . 5' | R - . | R - . | R - . | R - . | R - . | R - . | R - . | R . nb'",
      oomR: "R - . | R - 5' | R - . | R - nb' | R - . | R - 5' | R - . | R - nb' | R - . | R - 5' | R - . | R - 5' | R - . | R - nb' | R - . | R . .",
      pah: ". x' x' | . x' x' | . x' x' | . . . | . x' x' | . x' x' | . x' x' | . . . | . x' x' | . x' x' | . x' x' | . . . | . x' x' | . x' x' | . x' x' | . . .", pahR: ". x' x' | % | % | % | % | % | % | % | % | % | . x' . | . x' . | . x' . | x' x' x' | x' x' x' | x' . .",
      whirl: 'x1 x3 x2 x4 x3 x2 | x1 x3 x2 x4 x3 x2 | x1 x3 x2 x4 x3 x2 | . . . . . . | x1 x3 x2 x4 x3 x2 | x1 x3 x2 x4 x3 x2 | x1 x3 x2 x4 x3 x2 | . . . . . . | x1 x3 x2 x4 x3 x2 | x1 x3 x2 x4 x3 x2 | x2 x4 x3 x5 x4 x6 | . . . . . . | x1 x3 x2 x4 x3 x2 | x1 x3 x2 x4 x3 x2 | x1 x3 x2 x4 x3 x2 | . . . . . .',
      run: 'x1 x3 x2 x4 x3 x2', grow: "x1' x2' x3' x1' x2' x3'",
      /* the knife. Second beat, third beat */
      knife: '. | . | . | . | . | . | . | . | . | . | . | . C6+Db6:9\' C6+Db6:9\' | . | . | . | .', knife2: '. | . | . | . | . | . | . | . . B5+C6:9\' | . | . | . | . C6+Db6:9\' C6+Db6:9\' | . | . | . | .', knifeM: '. | . | . | . | . | . | . | . . F#5+G5:9\' | . | . | . | . F#5+G5:9\' F#5+G5:9\' | . | . | . | .',
      whipA: { w: '...|...|...|...|...|...|...|...|...|...|...|.xx|...|...|...|...' }, whip2: { w: '...|...|...|...|...|...|...|..x|...|...|...|.xx|...|...|...|...' },
      /* ---- three knocks */
      k3: { k: '...|...|...|XXX|...|...|...|XXX|...|...|...|...|...|...|...|XXX', L: '...|...|...|xxx|...|...|...|xxx|...|...|...|...|...|...|...|xxx' }, k32: { k: '...|...|...|XXX|...|...|...|XX.|...|...|...|...|...|...|...|XXX', L: '...|...|...|xxx|...|...|...|xx.|...|...|...|...|...|...|...|xxx' }, k1: { k: 'XXX', L: 'XXX' },
      d3: { D: 'x..|x..|x..|XXX|x..|x..|x..|XXX|x..|x..|x..|x..|x..|x..|x..|XXX' }, d32: { D: 'x..|x.x|x..|XXX|x..|x.x|x..|XX.|x..|x.x|x.x|X..|x..|x.x|x..|XXX', d: '..xx..|..xxo.|..xx..|......|..xx..|..xxo.|..xx..|......|..xx..|..xxo.|xoxoxx|......|..xx..|..xxo.|..xx..|......' },
      h3: "h | h | h | x! x! x! | h | h | h | x! x! x! | h | h | h | h | h | h | h | x! x! x!".replace(/h/g, '. . .'), hA2: "h | h | h | x! x! x! | h | h | h | x! x! . | h | h | h | h | h | h | h | x! x! x!".replace(/h/g, '. . .'),
      g3: "R! - - | - - - | R! - - | R!' R!' R!' | R! - - | - - - | R! - - | R!' R!' R!' | R! - - | - - - | R! - - | R! - - | R! - - | R! - - | R! - - | R!' R!' R!'",
      t3: 'R . . | . . . | R . . | R! R! R! | R . . | . . . | R . . | R! R! R! | R . . | . . . | R . . | R! . . | R . . | R . . | R . . | R! R! R!',
      /* ---- the pit */
      wz: { k: 'x.....|x.....|x.....|......|x.....|x.....|x.....|......|x.....|x.....|x.....|X.....|x.....|x.....|x.....|......', s: '..o.o.|..o.oo|..o.o.|......|..o.o.|..o.oo|..o.o.|......|..o.o.|..o.oo|..o.o.|..X.X.|..o.o.|..o.oo|..o.o.|......', h: 'x.x.x.|x.x.x.|x.x.x.|x.....|x.x.x.|x.x.x.|x.x.x.|x.....|x.x.x.|x.x.x.|x.x.x.|......|x.x.x.|x.x.x.|x.x.x.|x.....' },
      wz2: { k: 'x....x|x.....|x....x|X.X.X.|x....x|x.....|x....x|X.X...|x....x|x.....|x....x|X.....|x....x|x.....|x....x|X.X.X.', s: '..X.x.|..X.xo|..X.x.|......|..X.x.|..X.xo|..X.x.|......|..X.x.|..X.xo|..X.x.|..X.X.|..X.x.|..X.xo|..X.x.|....xx', r: 'x.x.x.' },
      wz3: { k: 'x.xx.x|x.xx.x|x.xx.x|X.X.X.|x.xx.x|x.xx.x|x.xx.x|X.X...|x.xx.x|x.xx.x|x.xx.x|X.....|x.xx.x|x.xx.x|x.xx.x|X.X.X.', s: '..X.X.|..X.Xo|..X.X.|......|..X.X.|..X.Xo|..X.X.|......|..X.X.|..X.Xo|..X.X.|..X.X.|..X.X.|..X.Xo|..X.X.|....xx', e: 'x.x.x.' },
      crash: { c: 'X..|...|...|...|x..|...|...|...|x..|...|...|x..|...|...|...|...' },
      duelK: "k h h | k h h | k h h | k h h | k h h | k h h | k h h | k h h | k h h | k! s! . | k! s! . | k! s! . | k! s! s | k+c! s s | k+c! s s | k s [s s]",
      stage: { q: 'o..|o..|o..|o..|o..|o..|o..|o..|o..|o..|o..|o..|...|...|...|...', f: '...|...|...|.x.|...|...|...|.x.|...|...|...|.x.|...|...|...|...', k: 'x.xx..|x.xx..|x.xx..|x.....|......|......|......|......|......|......|......|......|......|......|......|......', n: '...|...|...|...|.XX|.XX|.XX|...|...|...|...|...|...|...|...|...' },
      /* he falls over. One person claps */
      thud: { b: '...|...|...|...|...|...|...|...|...|...|...|...|...|...|...|x..', l: '......|......|......|......|......|......|......|......|......|......|......|......|......|......|......|....x.' },
      tock: { p: 'x..' }, trapK: 'k s s | k s s | k [s s] s | k [s s] [s s] | k+c! . . | . . . | . . h | h h h', trapO: { D: 'X..|X..|X.x|Xxx|X..|...|...|XXX', w: '...|...|...|...|...|x..|...|...', B: '...|...|...|...|...|...|X..|...' }, trapP: { k: '...|...|...|...|...|...|...|XXX', L: '...|...|...|...|...|...|...|xxx', r: '...|...|...|...|...|xxxxxx|...|...' },
      roll8: '. | . | . | . | [R:3 R:3 R:3 R:3]*3 | [R:4 R:4 R:4 R:4]*3 | . | R! R! R!',
      open: { D: 'XXX|X..|X..|...', G: '...|x..|...|...', c: '...|X..|...|...', y: '...|...|...|x--'.replace(/-/g, '.') }, openK: { k: 'XXX|...|...|...', L: 'XXX|...|...|...' }, slipD: { D: 'X..|...|X..|XXX', G: 'x..|...|...|...', a: '...|x.x|...|...', c: 'X..|...|X..|...' },
      /* half as fast: one, and the other one */
      half: { k: 'x....x|......|x..x..|X.X.X.|x....x|......|x..x..|X.X.X.|x....x|......|x..x..|X.....|x....x|......|x..x..|X.X.X.', s: '......|X.....|......|......|......|X.....|......|......|......|X.....|......|X...X.|......|X.....|......|X.X.X.', r: 'x..x..|x..x..|x..x..|......|x..x..|x..x..|x..x..|......|x..x..|x..x..|x..x..|......|x..x..|x..x..|x..x..|......' },
      halfD: { k: 'xxxx.x|x.xxxx|xxxx.x|X.X.X.|xxxx.x|x.xxxx|xxxx.x|X.X...|xxxx.x|x.xxxx|xxxxxx|X.....|xxxx.x|x.xxxx|xxxxxx|X.X.X.', s: '......|X.....|......|......|......|X.....|......|......|......|X.....|......|X...X.|......|X.....|......|X.X.X.', e: 'x..x..' },
      riff: "R! . R' | R' . nb' | R! . R' | R!' R!' R!' | R! . R' | R' . nb' | R! . R' | R!' R!' R!' | R! . R' | R' . 5v' | R! . R' | R! - - | R! . R' | R' . 5v' | R! . R' | R!' R!' R!'",
      bowK: 'k s s | k s s | k+c! . . | . . . | k s s | k k+c! . | [k s] [k s] k+c! | . . .', bowD: { D: 'x..|x..|X..|...|x..|xX.|x.X|XXX', l: '...|...|...|.x.|...|...|...|...' }, bowP: { p: '...|...|...|x.x|...|...|...|...', k: '...|...|...|...|...|...|...|XXX', L: '...|...|...|...|...|...|...|XXX' }, bowG: "R - - | R - - | R! - - | . . . | R - R | R R! . | R R R! | R!' R!' R!'", bowHa: '. | . | . | . | . | . | . | x! x! x!',
      t1: 'R! . .', t2: 'R! R R', bang: { D: 'X.x', c: 'X..' }, ha3: 'x! x! x!', glissH: '[G4 B4 D5 F5] [G5 B5 D6 F6] G6', ooh8: 'x:4 - -', rollE: '[R:3 R:4 R:4 R:5] [R:5 R:6 R:6 R:7] R:8', up: 'y - -',
      long8: 'E4 - - | F#4 - - | G#4 - - | E4 - - | F#4 - - | D4 - - | C#4 - - | G#3 - B3',
      aah: 'x - - | - - - | x - - | . . . | x - - | - - - | x - - | . . . | x - - | - - - | x - - | x - - | x - - | x - - | x - - | . . .',
    },
    tracks: {
      stick: { inst: 'school', vol: 2, pan: 0.05, rev: 0.22, vel: 0.85 },
      pedal: { inst: 'organ', vol: 1.5, reg: 'C2', mono: true, vel: 0.62, rev: 0.1, eq: [['pk', 280, 0.8, -3]] },
      song: { inst: 'organ', vol: 3, pan: -0.06, rev: 0.24, vel: 0.85, legato: true, eq: [['pk', 340, 0.8, -3], ['pk', 950, 0.7, -2], ['hs', 4200, 0.7, -4]] },
      pah: { inst: 'organ', vol: -8, pan: -0.34, rev: 0.16, reg: ['G3', 'F4'], voices: 3, vel: 0.62, eq: [['pk', 340, 0.8, -4]] },
      bows: { inst: 'spicc', vol: -7, pan: 0.36, rev: 0.16, reg: ['G3', 'D5'], voices: 4, vel: 0.66, eq: [['pk', 320, 0.8, -3]] },
      cello: { inst: 'cello', vol: -4, pan: 0.22, rev: 0.22, legato: true, vel: 0.72, glide: 80, mono: true, eq: [['pk', 300, 0.8, -2]] },
      timp: { inst: 'timp', vol: -4.5, pan: -0.08, rev: 0.16, reg: 'C2', vel: 0.8 },
      pit: { inst: 'orch', vol: -3, rev: 0.14, vel: 0.82, mix: { c: -4, G: -4 } },
      eek: { inst: 'spicc', vol: -3, pan: 0.2, rev: 0.3, vel: 0.95 },
      lady: { inst: 'theremin', vol: 0.5, pan: 0.28, rev: 0.34, dly: 0.1, mono: true, legato: true, glide: 150 },
      rogue: { inst: 'trombone', vol: 1.5, pan: -0.28, rev: 0.16, mono: true, vel: 0.9 },
      kit: { inst: 'rock', vol: 0, rev: 0.06, vel: 0.8, in: 0.2, mix: { c: -4, h: -2 } },
      tpt: { inst: 'trumpet', vol: -1, pan: 0.14, rev: 0.2, vel: 0.82, legato: true, in: 0.36, eq: [['pk', 2800, 1, -3]] },
      choir: { inst: 'choir', vol: -8, rev: 0.32, reg: ['G3', 'C5'], voices: 3, vel: 0.78, in: 0.46, eq: [['pk', 350, 0.9, -3]] },
      brass: { inst: 'brass', vol: -4, pan: -0.14, rev: 0.2, vel: 0.84, in: 0.5, eq: [['pk', 320, 0.9, -3]] },
      gtr: { inst: 'power', vol: -8, reg: 'G1', mono: true, vel: 0.85, rev: 0.04, in: 0.5, hp: 85, pump: true, eq: [['pk', 300, 0.9, -3.5]] },
      ha: { inst: 'chant', vol: -4, rev: 0.24, reg: ['C3', 'D4'], voices: 3, vel: 0.9, in: 0.62 },
      piano: { inst: 'piano', vol: 5, pan: 0.08, rev: 0.26, vel: 0.55, hum: { t: 14, v: 0.08 } },
      harp: { inst: 'harp', vol: 0, pan: -0.3, rev: 0.3, vel: 0.7 },
      cow: { inst: 'banjo', vol: 3, pan: -0.12, rev: 0.12, vel: 0.8, reg: ['G3', 'E4'], voices: 3 },
      bot: { inst: 'nes', vol: 1.5, pan: 0.12, rev: 0.06, vel: 0.75 },
      box: { inst: 'musicbox', vol: 3, pan: -0.05, rev: 0.26, vel: 0.7 },
      sing: { inst: 'choir', vol: 0.5, pan: -0.05, rev: 0.26, vel: 0.92, legato: true, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 2]] },
      growl: { inst: 'growl', vol: -4, reg: 'E1', mono: true, vel: 0.85, pump: true, eq: [['pk', 280, 0.9, -3], ['pk', 2600, 1, -3]] },
    },
    sections: {
      knock: { bars: 4, chords: 'knock', play: { stick: 'openK', pit: 'open', timp: 'R! R! R! | R! . . | R! . . | [R:4 R:4 R:5 R:5] [R:6 R:6 R:7 R:7] R!', song: 'grand', pah: 'grandC', pedal: 'grandP', brass: 'grandC', choir: 'grandC' }, vol: { stick: 3, pah: 4, song: 1.5 } },
      A: { bars: 16, chords: 'A', auto: { all: { vol: [-0.8, -0.8] } }, play: { stick: 'k3', song: 'tune', pedal: 'oom', pah: 'pah', bows: 'whirl', cello: 'lean', timp: 't3', pit: 'd3&whipA', eek: 'knife', kit: { 0: 'wz&crash', 0.66: 'wz2&crash', 0.86: 'wz3&crash' }, tpt: 'low', choir: 'aah', brass: { 0.72: 'low' }, gtr: { 0.55: 'g3' }, ha: 'h3' } },
      rent: { bars: 16, chords: 'rent', auto: { all: { vol: [0, 0.6] } }, play: { rogue: 'must', song: 'mustO', lady: 'cant', tpt: 'hero', pedal: 'oomR', pah: 'pahR', bows: { 0.45: 'grow' }, stick: 'tock', kit: 'duelK', timp: '~*9 t1*4 t2*2 ~', brass: 'heroB', choir: 'heroB', pit: '~*13 bang ~*2', harp: '~*15 glissH' }, vol: { song: -4, pah: -2, rogue: 1, tpt: 4, bows: -2, choir: 3, lady: 1 } },
      A2: { bars: 16, chords: 'A', play: { stick: 'k32', song: 'tune2', pedal: 'oom', pah: 'pah', bows: 'whirl', cello: 'lean', timp: 't3', pit: 'd32&whip2', eek: 'knife2', kit: { 0: 'wz2&crash', 0.8: 'wz3&crash' }, tpt: 'low', choir: 'aah', brass: 'low', gtr: 'g3', ha: 'hA2' } },
      wardrobe: { bars: 16, key: 'C major', chords: 'ward', auto: { all: { vol: [3, 3] } }, play: { cow: 'cowboy&cowB ~*12', bot: '~*4 robot&botB ~*8', box: '~*8 baby&babyL ~*4', cello: '~*12 swan', harp: '~*12 swanH', stick: 'stage', pit: 'thud' }, vol: { cello: 6 } },
      trap: { bars: 8, chords: 'trap', auto: { all: { vol: [-2, 0] } }, play: { song: 'trap', tpt: 'trapL', brass: 'trapL', bows: 'run*5 ~*3', pah: "x!' x' x' | x!' x' x' | x!' x' x' | x!' x' x' | x! - - | - - . | . | .", pedal: 'R - - | R - - | R - - | R - - | R! - - | - - . | R! . . | .', lady: 'fall', harp: 'gliss', kit: 'trapK', pit: 'trapO', stick: 'trapP', timp: 'roll8', gtr: "R! - - | R! - - | R! - - | R! - - | R! - - | - - . | . | R!' R!' R!'", ha: '~*7 ha3', choir: 'x - - | x - - | x - - | x - - | x! - - | - - . | . | .' } },
      /* ---- round two */
      slip: { bars: 4, key: 'F# minor', chords: 'slip', play: { song: 'slipO', lady: 'slipW', pit: 'slipD', growl: 'slipG', gtr: 'slipG', timp: 'R! . . | . . . | R! . . | R! R! R!', ha: '. | . | . | x! x! x!', stick: '~*3 k1', kit: 'k+c! . . | . . . | k+c! . . | [k+s!] [k+s!] [k+s!]', choir: '. | . | x! - - | .' }, vol: { choir: 4, song: 1 } },
      mirror: { bars: 16, key: 'F# minor', chords: 'M', play: { sing: 'mirror', brass: { 0: 'mirrorL' }, tpt: 'mirror', growl: 'riff', gtr: 'g3', bows: 'whirl', stick: 'k3', timp: 't3', pit: 'd3&whipA', eek: 'knifeM', kit: { 0: 'half&crash', 0.8: 'halfD&crash' }, ha: 'h3', song: 'aah' }, vol: { song: -8, sing: 1, brass: -2, tpt: -0.5, gtr: 1, kit: 1.5 } },
      mirror2: { bars: 16, key: 'F# minor', chords: 'M', play: { sing: 'mirror', song: 'mirror', lady: 'mirrorH', brass: 'mirrorL', tpt: 'mirror', growl: 'riff', gtr: 'g3', bows: 'whirl', stick: 'k32', timp: 't3', pit: 'd32&whip2', eek: 'knifeM', kit: { 0: 'half&crash', 0.7: 'halfD&crash' }, ha: 'hA2' }, vol: { song: -3, lady: -2.5, gtr: 1, kit: 1.5 } },
      face: { bars: 16, key: 'F# minor', chords: 'face', auto: { all: { vol: [3.5, 3.5] } }, play: { piano: ['scales', 'scalesL'], stick: 'tock*15 ~', lady: 'faceO', cello: '~*8 long8', choir: { 0: '~*8 ooh8*8' }, timp: '~*15 rollE', pit: '~*15 up' }, vol: { lady: -4, choir: -3, cello: -2 } },
      both: { bars: 16, key: 'F# minor', chords: 'both', play: { song: 'both', lady: 'bothH', tpt: 'both', sing: 'bothM', brass: 'bothM', growl: 'riff', gtr: 'g3', bows: 'whirl', stick: 'k3', timp: 't3', pit: 'd32&whipA', eek: 'knifeM', kit: { 0: 'wz2&crash', 0.75: 'wz3&crash' }, ha: 'h3' }, vol: { lady: -1.5, tpt: 1 } },
      bows: { bars: 8, key: 'F# minor', chords: 'bows', play: { song: 'bow', lady: 'bowH', tpt: 'bow', brass: 'bowL', sing: 'bowL', growl: 'bowG', gtr: 'bowG', kit: 'bowK', pit: 'bowD', stick: 'bowP', timp: '. | . | R! . . | . | . | . R! . | . . R! | R! R! R!', pah: ". x' x' | . x' x' | x!' . . | . | . x' x' | x' x!' . | . . x!' | .", ha: 'bowHa' }, vol: { lady: -3 } },
    },
    theme: { inst: 'organ', vol: 1, tune: "[G4@2 F#4]@2 [G4@2 Eb4]@2 | C4@2 [C4' C4' C4']@2 | [Ab4@2 G4]@2 [Ab4@2 F4]@2 | D4@2 [D4' D4' D4']@2" },
    form: 'knock A rent A2 wardrobe trap slip mirror mirror2 face both bows', loop: 'A', rounds: 'knock:A slip:mirror', count: 'piano', voice: 'song lady rogue tpt sing cow bot box cello',
    sting: {
      score: { q: 3, len: 1, play: [['school', 'k! k! k!', -1], ['organ', "x!' x!' x!'", -8, { reg: ['G4', 'G5'], voices: 3 }]] },
      combo: { q: 3, len: 2, play: [['organ', '5:9 b5:8 4:8 3:8 R:9 -', -1, { reg: 'C5', mono: 1 }], ['brass', 'x:7 . . . x:9 -', -7, { reg: ['G3', 'Eb5'], voices: 4 }], ['orch', 'D! . d d D!+c .', -4]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
