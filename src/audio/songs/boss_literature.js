/* THE RAVEN — "Love Is Not a Bird". B flat minor at 120, so the clock on the wall really ticks twice a second.
 *
 * The most famous song in the world about a bird is a habanera, and this one knows it: DUM, da DUM DUM, all the way through, on a coffin. The bell has one note, B flat,
 * and does not care what the chord is. The cello reads aloud, one note for every syllable, stress first, and falls off the end of every line:
 *   ONCE u-PON a MID-night DREA-ry   F Bb Db C | Bb A Bb F      Gb Bb Eb Db | C Bb C Gb      F Eb C A | Eb Db C Bb A C F
 *   and whatever the question was, the answer is the same three notes:   NE - - ver MORE   Bb Ab F.   The door says it too, with its knuckles.
 * The chord under those three is a different one every time (G flat, E flat minor, C flat): he is not a reliable narrator.
 * "type" is the bridge: under the bird sits a girl, and she is typing. D flat major, a typewriter for a drum kit with a bell at the end of every line, and she hums his tune the
 * other way up, with her mouth closed. Then she hears the wings.
 * Round two, the hood comes off: her key, but in the minor (C sharp), faster, and she has a band. Goth rock. Now her mouth is open. The bird still says NE-ver-MORE, and she says the
 * same three notes backwards, going up: E-ver-MORE,  G# B C#. In "nest" there is only the bell, the clock and the two of them. "moon" is a third higher (E minor) and has only
 * that one word in it, B D E | D E G | E F# G, and he sings against it. Then the poem once more, and hers is the last word.
 *   0.0  bell, clock, cello, habanera, knuckles     0.2 kit     0.35 violins an octave up     0.45 organ, low bows     0.6 the wings     0.7 choir     0.8 busier drums
 * Form: toll 2 | A 8 | A2 8 | perch 8 | type 8 | wings 4, back to A (36) || hatch 2 | flight 8 | flight2 8 | nest 8 | moon 8 | moon2 8, back to flight (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_literature = {
    name: 'Love Is Not a Bird', bpm: 120, beats: 4, key: 'Bb minor', space: 'hall', gain: 0,
    delay: { time: 0.75, fb: 0.26, lp: 2400, hp: 450 }, tone: [6200, 19000], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.2, rel: 0.12 },
    chords: {
      toll: 'Gbmaj7 | F7',
      A: 'Bbm | % | Ebm | Cm7b5 | F7 | % | Gbmaj7 | Gb . F7 .',
      A2: 'Bbm | Bbm/Ab | Ebm | B | Bbm/F | F7 | Ebm7 | F7',
      perch: 'Ebm | Bbm | F7 | Bbm | Ebm | Bbm7 | C7 | F7',
      type: 'Db | Ab/C | Bbm7 | Gb | Db/F | Ebm7 | Ab7 | Db',
      wings: 'Ebm7 | Gbmaj7 | Bmaj7 | F7',
      hatch: 'Amaj7 | G#7', flight: 'C#m | A | F#m | D#m7b5 | G#7 | % | Amaj7 | E', flight2: 'C#m | C#m/B | F#m | D | C#m/G# | G#7 | F#m7 | E',
      nest: 'C#m | E | Amaj7 | E/G# | C#m | C#m/B | F#m7 | B7',
      moon: 'Em | G | C | B7 | Em | G | Am . B7 . | Em', moon2: 'Em | Em/D | Am | F | Em/B | B7 | Cmaj7 | B7 . E .',
    },
    pat: {
      /* ---- he reads. Two lines, then the word */
      read: 'F4! - - Bb4 Db5 - - C5 | Bb4 - - A4 Bb4 - F4 - | Gb4! - - Bb4 Eb5 - - Db5 | C5 - - Bb4 C5 - Gb4 - | F5! - - Eb5 C5 - A4 - | Eb5 Db5 C5 Bb4 A4 C5 F4 - | Bb4! - - Ab4 F4! - - - | .',
      read2: 'F4! - - Bb4 Db5 - - C5 | Bb4 - - A4 Bb4 - F4 - | Gb4! - - Bb4 Eb5 - - F5 | Eb5 - - Db5 B4 - Gb4 - | Db5! - - C5 Bb4 - F5 - | Eb5 Db5 C5 Bb4 A4 C5 Eb5 - | Bb4! - - Ab4 F4! - - - | .',
      never: 'Bb4! - - Ab4 F4! - - - | .', nevers: 'Bb4! - - Ab4 F4! - - -', neverC: 'C#5! - - B4 G#4! - - -', neverE: 'E5! - - D5 B4! - - -',
      /* a second reader, who only knows the long words */
      gloss: '. | . . . . Db4@2 C4@2 | Bb3@4 Eb4@4 | Eb4@8 | A3@4 C4@4 | F4@4 Eb4@4 | . | . . . . A3@2 C4@2', gloss2: 'Db4@8 | F4@4 Db4@4 | Eb4@4 Bb3@4 | B3@4 Eb4@4 | Db4@8 | C4@4 A3@4 | . | . . . . Eb4@2 C4@2',
      /* ---- and he is pleased with it */
      perch: '. Bb4 Eb5 F5 Gb5! - F5 Eb5 | F5 - - Db5 Bb4 - - - | . A4 C5 Db5 Eb5! - Db5 C5 | Db5 - - Bb4 F4 - - - | . Bb4 Eb5 F5 Gb5! - Ab5 Bb5 | Ab5 - - F5 Db5 - - - | . G4 Bb4 C5 E5! - F5 G5 | F5! - - Eb5 C5 - A4 -',
      perchC: 'Gb4@4 Eb4@4 | Db4@4 F4@4 | C4@4 A3@4 | Bb3@4 Db4@4 | Bb4@4 Gb4@4 | F4@4 Ab4@4 | G4@4 Bb4@4 | A4@4 Eb4@4',
      /* ---- she hums. Mouth closed */
      hum: 'Ab4 - - Db5 F5 - - Eb5 | Eb5 - - C5 Ab4 - - - | Bb4 - - Db5 Ab5 - - F5 | Gb5 - F5 - Eb5 - Db5 - | Ab4 - - Db5 F5 - - Ab5 | Gb5 - F5 Eb5 Db5 - Bb4 - | C5 - - Eb5 Ab5 - Gb5 - | F5 - - Eb5 Db5 - - .',
      keysT: "R'^ x2' x3' x2' x4' x2' x3' x2'", tock: "R . 5' . R . 5' .",
      /* ---- she sings. The same words, her key. And the word, the other way round */
      sing: 'G#4! - - C#5 E5 - - D#5 | C#5 - - B4 C#5 - A4 - | A4! - - C#5 F#5 - - E5 | D#5 - - C#5 D#5 - A4 - | G#5! - - F#5 D#5 - B#4 - | F#5 E5 D#5 C#5 B#4 D#5 G#4 - | . | G#4! - - B4 C#5! - - -',
      sing2: 'G#4! - - C#5 E5 - - D#5 | C#5 - - B4 C#5 - G#4 - | A4! - - C#5 F#5 - - G#5 | F#5 - - E5 D5 - A4 - | E5! - - D#5 C#5 - G#5 - | F#5 E5 D#5 C#5 B#4 D#5 F#5 - | . | G#4! - - B4 C#5! - - -',
      /* and then she stops reading. Nothing but the word, in all sizes. He says it too, against her, on the way down */
      moon: 'B4! - - D5 E5! - - - | D5! - - E5 G5! - - - | E5! - - F#5 G5! - - - | A5 - G5 F#5 D#5 - B4 - | B4! - - D5 E5! - - - | D5! - - G5 B5! - - - | C6 - B5 A5 B5 - A5 F#5 | G5 - F#5 E5 - - - -',
      moonB: '. | E5! - - D5 B4! - - - | . | . | . | E5! - - D5 B4! - - - | . | . . . . E5 - D5 B4',
      moon2: 'B4! - - E5 G5 - - F#5 | E5 - - D5 E5 - B4 - | C5! - - E5 A5 - - B5 | A5 - - G5 F5 - C5 - | G5! - - F#5 E5 - B5 - | A5 G5 F#5 E5 D#5 F#5 A5 - | . | B4! - - D#5 E5! - - -',
      /* ---- the two of them, alone. And somebody downstairs in the piano, humming what everybody hums today */
      nestB: 'C#5 - - B4 G#4 - - - | . | C#5 - - B4 G#4 - - - | . | . | . | C#5 - - B4 A4 - - - | A4 - - - F#4 - - -', nestG: '. | G#4 - - B4 C#5 - - - | . | G#4 - - B4 E5 - - - | G#5 - - F#5 E5 - D#5 - | E5 - D#5 C#5 G#4 - - - | . . . . C#5 - E5 - | F#5 - - A5 G#5 - F#5 -',
      day: '. | . | . | . | E4 C#4 E4 C#4 E4 . . G#4 | - - G4 F#4 E4 C#4 . . | . | .',
      /* ---- wings. One at a time, sixteen to the bar */
      flap: 'x1 x2 x3 x2 x1 x2 x3 x2 x1 x2 x3 x2 x1 x2 x3 x2', flapUp: 'x1:3 x2:3 x1:3 x2:3 x1:4 x2:4 x1:4 x2:4 x2:5 x3:5 x2:5 x3:5 x3:6 x4:6 x3:7 x4:7', flurry: '. . . . . . . . x4 x3 x2 x3 x4 x5 x4 x5', off: '. | . . . . . . . . x1:4 x2:4 x3:5 x4:5 x5:6 x6:7 x7:7 x8:8',
      flutter: '[x1:3 x2:3]*4 [x1:4 x2:4]*4 | [x2:4 x3:4]*4 [x2:5 x3:5]*4 | [x3:5 x4:5]*4 [x3:6 x4:6]*4 | [x4:6 x5:6]*4 [x5:7 x6:8]*4',
      dive: 'A6 G6 E6 C#6 G6 E6 C#6 A5 E6 C#6 A5 G5 C#6 A5 G5 E5 | D#6 B#5 A5 F#5 B#5 A5 F#5 D#5 A5 F#5 D#5 B#4 F#5 D#5 B#4 G#4',
      /* ---- underneath: the habanera */
      haba: 'R - - 5 3^ - 5 -', habaE: 'R - - 5 3^ - n# nb', habaL: 'R - - 5 R^ - 5 -', bow: "R' . . R' R' . R' .", bowS: "R':5 R':3 R':3 R':5 R':5 R':3 R':5 R':3", pads: 'x@8', half: 'x@4 x@4', hits: 'x! . . x x! . . .', chk: ". . x' . . . x' .",
      eight: 'R R R R R R R R', eightN: 'R! . . R! R! . . . | . . . . R R n# nb', ring: 'R!@8', ringN: 'R!@3 R! R! . . . | . . . . R!@4', chugN: 'R! . . R! R! . . . | . . . . R R R R', arpN: 'x! . . . . . . . | x1:5 x3:5 x4:5 x3:5 x5 x3 x4 x3', arp: 'x1 x3 x4 x3 x5 x3 x4 x3', chugs: 'R . R R . R R .', long: 'R@8',
      over: 'E5@8 | E5@4 C#5@4 | C#5@8 | F#5@4 D#5@4 | B#4@4 D#5@4 | D#5@8 | E5@4 C#5@4 | B4@8', over2: 'E5@8 | E5@4 C#5@4 | C#5@8 | F#5@4 D5@4 | E5@4 C#5@4 | D#5@8 | E5@4 C#5@4 | B4@8', overM: 'G5@8 | B5@8 | C6@8 | F#5@4 A5@4 | G5@8 | B5@4 G5@4 | E5@4 D#5@4 | E5@8',
      bell: 'Bb4! . . . | . | Bb4! . . . | . | . | . | Bb4! . . . | .', bell1: 'Bb4! . . .', bellD1: 'Db5 . . .', bellC: 'C#5! . . . | . | C#5! . . . | . | . | . | C#5! . . . | .', bellN: 'C#5! . . .', bellE: 'E5! . . . | . | E5! . . . | . | . | . | E5! . . . | .',
      timp: 'R! . . R R . R . | .', timpR: '[R:3 R:3 R:3 R:3]*2 [R:4 R:4 R:4 R:4]*2 | [R:5 R:5 R:6 R:6]*2 [R:7 R:7 R:8 R:8]*2', timpT: 'R! . . R R . . .',
      /* ---- the room. school: p pencil, t tap, k knuckles, f paper, y keys, z the bell at the end of the line, r ruler */
      clock: { p: 'x...x...x...x...', t: '..o...o...o...o.' }, knock: { k: 'X.....X.X.......' }, knockQ: { k: 'x.....x.x.......' }, page: { f: '................|............x...' }, tear: { f: 'X.x.x.xxxxxxxxxx|X...............' },
      typeA: { y: 'x.xxx.xxx.x.xxx.|xx.x.xxx........', z: '................|........x.......', r: '................|............x...' }, typeB: { y: 'x.xxxxxxx.x.xx.x|xxx.xxx.x.......', z: '................|..........x.....', r: '................|............x...' },
      wingK: { f: 'x...x...x...x...|x..x..x..x..x.x.|x.x.x.x.x.x.x.x.|xxxxxxxxxxxxxxxx' },
      /* ---- coffin, then a kit, then a band. rock: k s g h r e c t1 t2 t3 x */
      tango: { k: 'x.....x.x...x...', x: '......x.....x...', h: 'x.o.o.x.x.o.x.o.' }, tangoB: { k: 'x.....x.x.....x.|x.....x.x...x...', s: '............X...|............X.oo', h: 'x.o.o.x.x.o.x.o.', t3: '......x.x.......' },
      tangoC: { k: 'x.....x.x.x...x.|x.....x.x.x.x...', s: '....x.......X..o|....x.......X.xx', r: 'x.x.x.x.x.x.x.x.', t3: '......x.x.......', t2: '................|..............x.' },
      stopK: { k: 'X.....X.X.......|................', t3: 'X.....X.X.......|............x.xx', s: '................|..........xxx.xX' }, boomK: { k: 'X...............|X.....X.X.......', c: 'X...............|................', t2: '................|..........xx....', t3: '................|............xxxx' },
      rise: { t3: 'x.......x.......|x...x...x...x...|x.x.x.x.x.x.x.x.', t2: '................|................|..x...x...x...x.', s: '................|................|................|xxxxxxxxXxXxXXXX', k: 'x.......x.......|x...x...x...x...|x...x...x...x...|x...x...x...x...' },
      roll1: { s: 'xxxxxxxxXxXxXXXX', k: 'x...x...x...x...' }, gothT: { k: 'x.....x.x.x.....|x...x...x.......', s: '....X.......X...|....X...X..xXXXX', h: 'x.xxx.xxx.xxx.xx|x.xxx.xx........', t2: '................|.........xx.....' }, goth: { k: 'x.....x.x.x.....|x.....x.x.x...x.', s: '....X.......X...', h: 'x.xxx.xxx.xxx.xx' }, gothF: { k: 'X.....X.X.......|x.......x...x...', s: '......X.X.......|........X..xXXXX', c: 'X...............|................', t2: '................|.........xx.....' },
      gothB: { k: 'x.x...x.x.x...x.|x.x...x.x.xx..x.', s: '....X.......X..o|....X..o....X...', r: 'x.x.x.x.x.x.x.x.', t3: '..x.......x.....' }, gothBF: { k: 'X.....X.X.......|x...x...x...x...', s: '......X.X.......|........X.xxXXXX', c: 'X...............|................', t2: '................|........xx......', t3: '................|x.x.x.x.........' },
      crash: { c: 'X...............|................|................|................' }, crash2: { c: 'X...............|................' }, boom: 'B! . . .', gong: 'G . . .', suck: 'y', riser: 'v | -',
    },
    tracks: {
      cello: { inst: 'cello', vol: 2.5, pan: -0.1, rev: 0.2, mono: true, legato: true, glide: 45, vel: 0.86, expr: 0.2, eq: [['pk', 300, 0.9, -2]] },
      bell: { inst: 'tubular', vol: -3.5, pan: 0.18, rev: 0.45, vel: 0.85 },
      bass: { inst: 'upright', vol: 0.5, reg: 'Bb1', mono: true, vel: 0.85 },
      desk: { inst: 'school', vol: -2, pan: -0.36, rev: 0.16, vel: 0.74 },
      knock: { inst: 'school', vol: 3, pan: 0.42, rev: 0.32, vel: 0.88 },
      type: { inst: 'school', vol: 0, pan: -0.16, rev: 0.1, hp: 170, vel: 0.8, hum: { t: 0 } },
      harp: { inst: 'pizz', vol: -4, pan: 0.3, rev: 0.18, reg: ['Bb3', 'Db5'], voices: 3, vel: 0.7 },
      gloss: { inst: 'bassoon', vol: -3, pan: 0.32, rev: 0.2, mono: true, legato: true, vel: 0.75 },
      kit: { inst: 'rock', vol: -1, rev: 0.08, vel: 0.84, in: 0.2 },
      viol: { inst: 'strings', vol: -1.5, pan: 0.14, rev: 0.26, vel: 0.82, legato: true, in: 0.35, eq: [['pk', 2800, 0.9, -2]] },
      bows: { inst: 'spicc', vol: -4, pan: 0.1, rev: 0.12, reg: 'Bb2', vel: 0.75, in: 0.42, pump: true, eq: [['pk', 280, 0.9, -3]] },
      organ: { inst: 'organ', vol: -9, rev: 0.28, reg: ['Bb3', 'C5'], voices: 3, vel: 0.75, in: 0.45, pump: true, eq: [['pk', 380, 0.9, -4]] },
      wingL: { inst: 'spicc', vol: -7, pan: -0.62, rev: 0.2, reg: ['F4', 'F5'], voices: 3, vel: 0.62, in: 0.55 },
      wingR: { inst: 'spicc', vol: -6, pan: 0.62, rev: 0.2, reg: ['F4', 'F5'], voices: 3, vel: 0.65 },
      choir: { inst: 'choir', vol: -7, rev: 0.32, reg: ['F3', 'Bb4'], voices: 3, vel: 0.75, in: 0.68, eq: [['pk', 380, 0.9, -3]] },
      timp: { inst: 'timp', vol: -6, rev: 0.18, reg: 'Bb1', vel: 0.8, in: 0.3 },
      fx: { inst: 'orch', vol: -6, rev: 0.24, vel: 0.85, hp: 40 },
      /* ---- the girl, and her band */
      hum: { inst: 'choiroo', vol: 4, pan: 0.04, rev: 0.2, mono: true, legato: true, glide: 40, vel: 0.8, expr: 0.25 },
      girl: { inst: 'choir', vol: 3, pan: 0.04, rev: 0.24, dly: 0.08, legato: true, vel: 0.92, eq: [['pk', 350, 0.9, -3], ['hs', 2600, 0.7, 2]] },
      bird: { inst: 'trombone', vol: 3.5, pan: -0.24, rev: 0.22, mono: true, oct: -1, vel: 0.88 },
      gtr: { inst: 'gtr', vol: -4, pan: -0.42, rev: 0.16, dly: 0.14, reg: ['C#4', 'E5'], voices: 4, vel: 0.7, chorus: 0.6 },
      drive: { inst: 'synbass', vol: -3, reg: 'C#2', mono: true, vel: 0.84, lp: 2400, pump: true, eq: [['pk', 250, 0.9, -3]] },
      power: { inst: 'power', vol: -8, reg: 'B1', mono: true, vel: 0.82, rev: 0.05, hp: 95, in: 0.4, pump: true, eq: [['pk', 300, 0.9, -3.5]] },
      keys: { inst: 'piano', vol: -4, pan: 0.36, rev: 0.3, vel: 0.6 },
    },
    sections: {
      toll: { bars: 2, chords: 'toll', play: { bell: 'bell1 ~', cello: 'never', bass: 'ring haba', knock: '~ knock', fx: ['gong ~', '~ suck'], desk: 'clock', wingR: 'off', timp: 'timpT ~', kit: 'boomK' }, vol: { cello: 1, bell: 2 } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.4, -1] } }, play: { cello: 'read', bell: 'bell', bass: 'haba*7 habaE', desk: 'clock&page', knock: '~*7 knock', harp: 'chk*6 ~*2', gloss: 'gloss', kit: { 0: 'tango*6 stopK', 0.45: ['tangoB*3 stopK', 'crash'], 0.8: ['tangoC*3 stopK', 'crash'] }, bows: 'bow*6 ~*2', organ: 'pads*6 ~*2', viol: { 0.55: '~*6 nevers ~' }, choir: 'pads*6 ~*2', timp: '~*6 timp' } },
      A2: { bars: 8, chords: 'A2', play: { cello: 'read2', viol: 'read2', bell: 'bell', bass: 'haba*7 habaE', desk: 'clock&page', knock: '~*7 knock', harp: 'chk*6 ~*2', gloss: { 0: 'gloss2' }, kit: { 0: 'tangoB*3 stopK', 0.7: ['tangoC*3 stopK', 'crash'] }, bows: { 0: 'bow*6 ~*2', 0.6: 'bowS*6 ~*2' }, organ: 'pads*6 ~*2', wingL: '~ flurry ~ flurry ~ flurry ~*2', wingR: '~*6 off', choir: 'half*6 ~*2', timp: 'timp ~*4 timp' }, vol: { viol: 0 } },
      perch: { bars: 8, chords: 'perch', play: { viol: 'perch', cello: { 0: 'perch', 0.35: 'perchC' }, bell: 'bell', bass: 'habaL', desk: 'clock', harp: 'chk', kit: { 0: ['tangoB', 'crash'], 0.7: ['tangoC', 'crash'] }, bows: 'bow', organ: 'hits', wingR: { 0.6: 'flap' }, choir: 'pads', timp: 'timp', knock: { 0: '~ ~ ~ knockQ', 0.4: '~' } }, vol: { viol: 3, organ: 1 } },
      type: { bars: 8, key: 'Db major', chords: 'type', auto: { all: { vol: [0.8, 0.8] } }, play: { type: 'typeA typeB', hum: 'hum', harp: 'keysT', bass: 'tock', bell: '~*7 bellD1', gloss: '~' }, vol: { type: 7.5, bass: -2 } },
      wings: { bars: 4, chords: 'wings', auto: { all: { vol: [-2, 0.5] } }, play: { cello: 'nevers*3 ~', viol: '~ nevers*2 ~', bell: 'bell1*3 ~', wingL: '~ ~ flapUp*2', wingR: 'flutter', desk: 'wingK', knock: '~*3 knock', bass: 'long*2 habaL habaE', kit: 'rise', timp: '~*2 timpR', fx: ['boom ~*3', '~*2 riser'], organ: 'pads', choir: 'pads', bows: '~*2 bowS*2' }, vol: { wingR: 2, desk: 1 } },
      /* ---- round two. She has a band */
      hatch: { bars: 2, bpm: 138, key: 'C# minor', chords: 'hatch', auto: { all: { vol: [-0.6, -0.6] } }, play: { wingL: 'dive', wingR: 'dive', bird: 'neverC ~', girl: '~', fx: ['boom&gong ~', '~ suck'], desk: 'tear', kit: 'boomK', timp: 'timpT ~', power: 'ring', drive: 'ring', bell: 'bellN ~' }, vol: { wingL: 5, wingR: 3, power: 2, desk: 3 } },
      flight: { bars: 8, bpm: 138, key: 'C# minor', chords: 'flight', auto: { all: { vol: [-1.6, -1.2] } }, play: { girl: 'sing', bird: '~*6 neverC ~', cello: '~*6 neverC ~', kit: { 0: ['goth*3 gothF', 'crash'], 0.75: ['gothB*3 gothBF', 'crash'] }, drive: 'eight*6 eightN', gtr: 'arp*6 arpN', power: 'ring*6 ringN', bows: { 0.6: 'bow' }, organ: 'pads*6 ~ pads', wingR: { 0.5: 'flurry' }, viol: { 0.6: 'over' }, bell: 'bellC', timp: '~*6 timp', knock: '~*6 knock ~' } },
      flight2: { bars: 8, bpm: 138, key: 'C# minor', chords: 'flight2', auto: { all: { vol: [-1.2, -1] } }, play: { girl: 'sing2', bird: '~*6 neverC ~', cello: '~*6 neverC ~', kit: { 0: ['goth*3 gothF', 'crash2'], 0.7: ['gothB*3 gothBF', 'crash2'] }, drive: 'eight*6 eightN', gtr: 'arp*6 arpN', power: { 0: 'ring*6 ringN', 0.65: 'chugs*6 chugN' }, organ: 'pads*6 ~ pads', wingL: 'flap*6 ~*2', wingR: '~ flurry ~ flurry ~ flurry ~*2', viol: 'over2', choir: '~*7 half', bell: 'bellC', timp: 'timp', knock: '~*6 knock ~' } },
      nest: { bars: 8, bpm: 138, key: 'C# minor', chords: 'nest', auto: { all: { vol: [0.3, 0.5] } }, play: { cello: 'nestB', hum: 'nestG', keys: 'day', bell: 'bellC', desk: 'clock', knock: '~ ~ ~ knockQ ~*4', bass: 'long', fx: ['boom ~*7', '~*6 riser'], wingR: '~*6 flapUp*2', timp: '~*6 timpR', kit: '~*7 roll1' }, vol: { bass: -2 } },
      moon: { bars: 8, bpm: 138, key: 'E minor', chords: 'moon', auto: { all: { vol: [-0.7, -0.7] } }, play: { girl: 'moon', bird: 'moonB', cello: 'moonB', choir: 'half', kit: { 0: ['goth*3 gothT', 'crash2'], 0.65: ['gothB*3 gothT', 'crash2'] }, drive: 'eight', gtr: 'arp', power: { 0: 'ring', 0.65: 'chugs' }, organ: 'half', viol: 'overM', wingL: { 0.55: 'flap' }, fx: 'boom ~*7', bell: 'bellE', timp: 'timp' }, vol: { choir: 2 } },
      moon2: { bars: 8, bpm: 138, key: 'E minor', chords: 'moon2', auto: { all: { vol: [-0.7, -0.4] } }, play: { girl: 'moon2', bird: '~*6 neverE ~', cello: '~*6 neverE ~', kit: { 0: ['gothB*3 gothBF', 'crash2'] }, drive: 'eight*6 eightN', gtr: 'arp*6 arpN', power: { 0: 'ring*6 ringN', 0.55: 'chugs*6 chugN' }, organ: 'half*6 ~ half', viol: { 0: 'moon2' }, wingL: '~ flurry ~ flurry ~ flurry ~*2', wingR: 'flap*6 ~*2', choir: 'half', bell: 'bellE', timp: 'timp', knock: '~*6 knock ~' } },
    },
    theme: { inst: 'cello', vol: 1, tune: 'F4@3 Bb4 Db5@3 C5 | Bb4@3 A4 Bb4@2 F4@2 | F5@3 Eb5 C5@2 A4@2 | Bb4@3 Ab4 F4@4' },
    form: 'toll A A2 perch type wings hatch flight flight2 nest moon moon2', loop: 'A', rounds: 'toll:A hatch:flight', count: 'pizz', voice: 'cello viol girl hum bird',
    sting: {
      score: { q: 4, len: 1, play: [['pizz', 'x3:6 x4:7 x5:7 x7:9', -2, { reg: ['F4', 'F5'] }], ['school', 'k:8 . k:9 .', -3]] },
      combo: { q: 2, len: 2, play: [['cello', '5:9 b5:8 4:8 3:8 R:9 - - .', 1, { reg: 'Bb4', mono: 1 }], ['tubular', 'R:8 . . . R^:9 . . .', -5, { reg: 'Bb4' }], ['organ', 'x:7 . . x:7 x:9 - - .', -9, { reg: ['Bb3', 'F5'], voices: 4 }], ['school', 'k! . . k! k! . . .', -1]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
