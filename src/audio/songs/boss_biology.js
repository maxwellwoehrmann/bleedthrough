/* MOTHER NATURE — "Nap Time in the Food Chain". E dorian, 126, rocking in twelve. A lullaby that breeds.
 *
 * A music box, two bars of the sweetest thing you ever heard, something large breathes, and then it goes SNAP.
 * The lullaby is a real round, like the ones sung on the school bus: four phrases of two bars over a bass that only ever walks E D C# B, so that every phrase fits
 * on top of every other one.   p1 the cradle  B G B G | A F# D | E F# A | F#      p2 the answer  G A B | D A | C# B A C# | D
 *                              p3 the call    E | A F# | E | D C# B              p4 the mice    running triplets
 * One voice sings it, then two, then three. "recess" is the thing she invented: a skipping rope and a recorder, G major. In "nest" it is quiet in the grass, and something rattles.
 * Round two, the flower opens and it has teeth. It grows the way plants do, 1 3 8 13 notes to the bar. "jaws" is the same rocking rhythm at half speed with a half step
 * and a tritone in it, sung by horns and by whatever lives under the bed, while the music box goes on as if nothing were wrong. Then the round again, a third
 * higher, all four phrases at once, and at the end the cradle song in notes twice as long from everybody, with everybody's feet.
 *   0.0  music box, harp, cradle drum      0.12 mice      0.22 the third voice, strings    0.35 kit, growling bass
 *   0.45 horns on the lullaby    0.5 bows     0.65 the chant    0.8 stomping
 * Form: hush 2 | A1 8 | A2 8 | recess 8 | A3 8 | nest 8, back to A1 (40) || bloom 4 | jaws 8 | jaws2 8 | C1 8 | C2 8 | turn 4, back to jaws (36)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_biology = {
    name: 'Nap Time in the Food Chain', bpm: 126, beats: 4, key: 'E minor', space: 'hall', gain: 1,
    delay: { time: 1, fb: 0.26, lp: 2800, hp: 600 }, tone: [6500, 19000], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.22, rel: 0.12 },
    chords: {
      drone: 'Em . D/E . | A/E . Bm/E .',
      round: 'Em . D . | A/C# . Bm .',
      teeth: 'Em | % | Bb | F | Em | % | C | B7',
      nest: 'Cmaj7 | Bm7 | F#m7b5 | B7b9 | Cmaj7 | Bm7 | A/C# | B7#9',
      recess: 'G | Am7 . G . | G . C . | D7 . G . | G | Am7 . G . | Am . F#m7b5 . | B7', bloom: 'Em | C | F | B7',
      jaws2: 'Em | % | Bb | F | Em | G . Bb . | C . F#m7b5 . | B7',
      round2: 'Gm . F . | C/E . Dm .',
      turn: 'Eb | C | F#m7b5 | B7b9',
    },
    pat: {
      /* ---- the round, and the round a third higher */
      p1: 'B4 - G4 B4 - G4 A4 - F#4 D4 - - | E4 - F#4 A4 - - F#4 - - - - .',
      p2: 'G4 - A4 B4 - - D5 - - A4 - - | C#5 - B4 A4 - C#5 D5 - - - - .',
      p3: 'E5 - - - - - A5 - - F#5 - - | E5 - - - - - D5 - C#5 B4 - .',
      p4: 'E4 F#4 G4 A4 B4 G4 F#4 G4 A4 D5 A4 F#4 | E4 A4 C#5 E5 C#5 A4 B4 F#4 D4 B3 - .',
      q1: 'D5 - Bb4 D5 - Bb4 C5 - A4 F4 - - | G4 - A4 C5 - - A4 - - - - .',
      q2: 'Bb4 - C5 D5 - - F5 - - C5 - - | E5 - D5 C5 - E5 F5 - - - - .',
      q3: 'G5 - - - - - C6 - - A5 - - | G5 - - - - - F5 - E5 D5 - .',
      q4: 'G4 A4 Bb4 C5 D5 Bb4 A4 Bb4 C5 F5 C5 A4 | G4 C5 E5 G5 E5 C5 D5 A4 F4 D4 - .',
      /* ---- recess. She invented it */
      skip: 'G4 - A4 B4 - D5 B4 - G4 A4 - - | A4 - B4 C5 - E5 D5 - - B4 - - | G4 - A4 B4 - D5 G5 - F#5 E5 - - | D5 - C5 B4 - A4 G4 - - - - . | G4 - A4 B4 - D5 B4 - G4 A4 - - | A4 - B4 C5 - E5 D5 - - G5 - - | E5 - D5 C5 - B4 A4 - B4 C5 - A4 | B4 - - D#5 - - F#5 - - - - .',
      skip2: ". | . | . | . . . . . . . . . B4 D5 G5 | . | . | . | . . . . . . . . . F#5 D#5 B4", rope: ". . x' . . x'? . . x' . . x'?", jigb: 'R - - 5 - - R - - 5 - - | R - - 5 - - R - - 5 - - | R - - 5 - - R - - 5 - - | R - - 5v - - R - - R - nb | R - - 5 - - R - - 5 - - | R - - 5 - - R - - 5 - - | R - - 5 - - R - - 5 - - | R - - 5 - - 3 - - b9 - -',
      ropeK: { p: 'x.....x.....', n: '...x.....x..', f: '..o.....o...' }, ropeS: { k: 'x.....x.....', x: '...x.....x..', h: 'x.ox.ox.ox.o' }, ropeS2: { k: 'x....xx....x', s: '...X.....X..', h: 'x.ox.ox.ox.o' },
      /* ---- one, three, eight, thirteen */
      fib: 'E4 | E4 G4 C5 | F4 G4 A4 C5 D5 F5 G5 A5 | [B4 C5 C#5 D5 D#5 E5 F5 F#5 G5 G#5 A5 A#5 B5]@11 .', fibd: 'd:4 | d:5 d:5 d:5 | d:6*8 | [d:7 d:7 d:7 d:7 d:8 d:8 d:8 d:8 d:9 d:9 D:9 D:9 D:9]@11 .', sprout: 'R | R*3 | R*8 | [R*13]@11 .', yawn: 'x:4 | x:5 | x:7 | x:9@11 .',
      snapB: { z: '............|............', w: '............|.........X..' }, snapO: '. | . . . w', breathe: "R@7 5/@5 | R@9 . . .", hushR: { m: '............|......rrr...', f: 'o...........|............' },
      /* ---- the cradle for giants */
      big1: 'D5@4 Bb4@2 D5@4 Bb4@2 | C5@4 A4@2 F4@6 | G4@4 A4@2 C5@6 | A4@10 . . | D5@4 Bb4@2 D5@4 Bb4@2 | C5@4 A4@2 F5@6 | G5@4 E5@2 C5@6 | D5@10 . .',
      /* ---- teeth */
      jaw2: 'E4 - F4 E4 - D4 E4 - - B4 - - | A4 - G4 F4 - G4 E4 - - - - . | D4 - Eb4 D4 - C4 D4 - - Bb4 - - | A4 - G4 F4 - E4 C4 - - - - . | E4 - F4 E4 - D4 E4 - - E5 - - | D5 - C5 B4 - D5 F5 - E5 D5 - - | E5 - - D5 - C5 C5 - B4 A4 - - | B4 - - D#5 - - F#5 - - - - .',
      jaw: 'E4 - F4 E4 - D4 E4 - - B4 - - | A4 - G4 F4 - G4 E4 - - - - . | D4 - Eb4 D4 - C4 D4 - - Bb4 - - | A4 - G4 F4 - E4 C4 - - - - . | E4 - F4 E4 - D4 E4 - - B4 - - | C5 - B4 A4 - B4 G4 - - - - . | E5 - - - D5 C5 G4 - - C5 - - | B4 - - D#5 - - B4 - - A4 - -',
      jawLow: 'E2 - F2 E2 - D2 E2 - - B2 - - | A2 - G2 F2 - G2 E2 - - - - . | D2 - Eb2 D2 - C2 D2 - - Bb2 - - | A2 - G2 F2 - E2 C2 - - - - .', jawMid: 'E3 - F3 E3 - D3 E3 - . B3 - . | A3 - G3 F3 - G3 E3 - . - . . | D3 - Eb3 D3 - C3 D3 - . Bb3 - . | A3 - G3 F3 - E3 C3 - . - . .',
      overB2: '. | . | . | . | G5@12 | . . . . . . E5 - - G5 - - | C6@6 B5@3 G5@3 | F#5@6 A5@6', overB: 'G5@12 | . . . . . . E5 - - G5 - - | C6@6 B5@3 G5@3 | F#5@6 A5@6',
      bite: "R - - R . R b2^' . . 5v - R", biteEnd: "R - - R . R R - 3 5 - R | R - - R - - R - - nb - -",
      /* ---- the nest: the cradle at half speed, over chords it never asked for */
      slow1: 'B4 - - - G4 - B4 - - - G4 - | A4 - - - F#4 - D4 - - - - - | E4 - - - F#4 - A4 - - - - - | F#4 - - - - - - - - - . . | B4 - - - G4 - B4 - - - G4 - | A4 - - - F#4 - D4 - - - - - | E4 - - - F#4 - A4 - - - - - | F#4 - - - - - - - - - . .',
      slow2: '. | . | . | . | G4@4 A4@2 B4@6 | D5@6 A4@6 | C#5@4 B4@2 A4@4 C#5@2 | D#5@10 . .',
      breath: 'x@9 . . . | x@9 . . .', heart: 'D? . . D?:2 . . . . . . . .',
      /* ---- cradle */
      rock: 'x1 x2 x3 x4 x3 x2 x1 x2 x3 x4 x3 x2', rock2: 'x1 x3 x2 x4 x3 x5 x1 x3 x2 x4 x3 x2', feet: 'R - - - - 5 R - - - - .', feet2: 'R - - 5 - - R - - 5v - -',
      drip: '. . . . . . . . . x5 . x6', mm: 'x@6 x@6', one: 'R@12',
      scurry: ". | . . . . . . A5' F#5' D5' B4' D5' F#5' | . | . . . . . . F#5' D5' B4' F#4' B4' D5'",
      nibble: ". . x2' . . x3' . . x2' . . x3'", flee: "x4' x3' x2' x4' x3' x2' x5' x4' x3' x2' x1' x2'",
      /* ---- engine room */
      gallop: "R' . R' R' . R' R' . R' R' . R'", mow: "x' . x'? x' . x'? x' . x'? x' . x'?", mowAll: "x' x'? x'? x' x'? x'? x' x'? x'? x' x'? x'?",
      bass: 'R - - R - R R - - 5v - R', bass2: 'R - R R - R R - R 5v - R', halt: 'R . . . . . . . . R R R', bitelow: 'R - - . . . . . . . R R | R - - . . . . 5v - R - nb', bitelow2: 'R - - . . R . . . R - R | R - - . . R . 5v - R - nb', run: 'R R R R R R R R R R R R', hah: "x'! . . . . . x' . . . . . | . . . . . . x' . x' x'! . .", hahEnd: ". . . . . . . . . x'! x' x'", hah2: "x'! . . x' . . x'! . . x' . x'",
      /* ---- twelve to the bar. orch: D d i drums, b bass drum, m j h shakers, e triangle */
      cradle: { b: 'o.....,.....', m: '..o..o..o..o' }, cradle2: { b: 'o.....,..o..', j: 'o.,o.,o.,o.,', e: 'o...........|............|............|............' },
      walk: { D: 'x.....x..o..', d: '..o..o..o.oo', j: 'x.ox.ox.ox.o' }, stomp: { D: 'X..x..X..x..|X..x..X..x.x', d: '..xo..x..o.x|..xo..x..oxx' }, chew: { D: 'X.....x..x..|X.....x..x.x', d: '..o..x..o..x', j: 'x.ox.ox.ox.o' },
      kitA: { k: 'x....xx.....|x....xx..x..', s: '...X.....X..|...X.....X.o', h: 'x.ox.ox.ox.o' }, kitB: { k: 'x.xx.xx.xx.x|x.xx.xx.xxxx', s: '...X.....X..|...X.....X.x', e: 'x..x..x..x..' }, snapK1: { z: '.........X..', k: '.........X..' }, crash1: { c: 'X...........', k: 'X...........' }, snapK: { k: 'x..x........|x..x.......x', s: '......X.....|......X.....', z: 'X...........|............' }, kitS: { k: 'x....xx.....|x....xx..x..', s: '...X.....X..|...X.....X.o' }, kitAC: { k: 'x....xx.....|x....xx..x..', s: '...X.....X..|...X.....X.o', h: 'x.ox.ox.ox.o', c: 'x...........|............' }, half: { k: 'x....x...x..|x..x.....x.x', s: '......X.....', r: 'x.ox.ox.ox.o' }, half2: { k: 'X....x...x..|X..x.....x.x', s: '......X.....|......X..o.o', o: '..o..o..o..o', h: 'x..x..x..x..' }, halfB: { k: 'X.xx.x.x.x..|X.xx.x...xxx', s: '......X.....|......X..o.X', r: 'x.xx.xx.xx.x' },
      crash: { c: 'X...........|............|............|............' }, fillA: { k: 'x...........', s: '......x.xXxX', t1: '...xxx......', t2: '......xx....', t3: '........xx..' }, fillB: { s: 'X.oX.oXoxXXX', k: 'x..x..x..x..' },
      boom: 'B! . . .', suck: '. . . y', blink: '. | . | . | . . . w', gong: 'G',
      /* ---- leaves, seeds, beaks, little feet. school: f paper, m candy shake, n snap, p q pencil, k knock */
      leaves: { f: 'o........,..|......,.....', m: '......o.....|.........o.o' }, beaks: { n: '...o.....o..', m: 'o..o..o..o..' }, feet3: { p: 'x.oxo.x.oxoo|xooxoo......', m: '......o.....' }, rattle: { m: '......rrrrr.|............|............|...rrr......', f: 'o...........' },
      turnT: 'Bb4 - G4 Bb4 - G4 Eb5 - - - - - | G4 - E4 G4 - E4 C5 - - - - - | A4 - F#4 A4 - F#4 C5 - - A4 - - | B4 - - A4 - - F#4 - - D#4 - -',
      turnB: 'R - - R - - R - R 5v - - | R - - R - - R - R 5v - - | R - - R - - 3 - - 5 - - | R - - 3 - - 5 - - b9 - -',
    },
    tracks: {
      box: { inst: 'musicbox', rel: 0.5, vol: 2, pan: -0.08, rev: 0.24, dly: 0.08, oct: 1, vel: 0.78, eq: [['hs', 2400, 0.7, 4]] },
      harp: { inst: 'harp', rel: 0.22, vol: -8, pan: 0.3, rev: 0.2, reg: ['G3', 'E5'], voices: 4, vel: 0.6, out: 0.72, eq: [['pk', 320, 0.8, -4]] },
      root: { inst: 'harp', vol: -1, rev: 0.12, reg: 'B1', mono: true, vel: 0.8, out: 0.36 },
      oo: { inst: 'choiroo', vol: -4.5, pan: 0.16, rev: 0.32, reg: ['G3', 'E5'], voices: 3, vel: 0.75, legato: true, eq: [['pk', 350, 0.9, -3], ['pk', 900, 0.7, -2]] },
      mice: { inst: 'pizz', vol: -3, pan: 0.36, rev: 0.16, reg: ['E4', 'D6'], voices: 3, oct: 0, vel: 0.72, in: 0.12, eq: [['pk', 330, 0.8, -4], ['hs', 2600, 0.7, 4]] },
      str: { inst: 'strings', vol: -5.5, pan: -0.32, rev: 0.26, reg: ['B3', 'G5'], voices: 3, vel: 0.72, legato: true, in: 0.22, eq: [['pk', 400, 0.9, -2], ['pk', 1000, 0.7, -2]] },
      flute: { inst: 'recorder', vol: -1, pan: 0.12, rev: 0.18, mono: true, legato: true, vel: 0.8 },
      giant: { inst: 'brass', vol: 1, pan: 0.04, rev: 0.24, vel: 0.85, legato: true, eq: [['pk', 330, 0.9, -3]] },
      horn: { inst: 'horn', vol: -0.5, pan: -0.14, rev: 0.22, vel: 0.84, legato: true, eq: [['pk', 380, 0.9, -2]] },
      bass: { inst: 'growl', vol: -2, reg: 'B1', mono: true, vel: 0.78, in: 0.33, pump: true, ilp: [700, 3400], eq: [['pk', 260, 0.9, -3]] },
      bows: { inst: 'spicc', vol: -1, pan: 0.2, rev: 0.12, reg: ['E3', 'E4'], voices: 3, vel: 0.72, in: 0.5, pump: true, eq: [['pk', 320, 0.9, -3], ['hs', 3000, 0.7, 3]] },
      chant: { inst: 'chant', vol: -2.5, rev: 0.24, reg: ['E3', 'E4'], voices: 3, vel: 0.85, in: 0.65 },
      bassy: { inst: 'growl', vol: -6, reg: 'E1', mono: true, glide: 500, vel: 0.6, rev: 0.2, lp: 900 },
      wood: { inst: 'orch', vol: -3, rev: 0.12, vel: 0.8 },
      kit: { inst: 'rock', vol: 1, rev: 0.06, vel: 0.82, in: 0.36 },
      leaf: { inst: 'school', vol: 1, pan: -0.36, rev: 0.16, vel: 0.72 },
    },
    sections: {
      hush: { bars: 2, chords: 'drone', play: { box: 'p1', bassy: 'breathe', leaf: 'hushR', wood: 'snapO', kit: '~ snapK1', harp: '~ rock' }, vol: { box: 1 } },
      A1: { bars: 8, chords: 'drone', auto: { all: { vol: [-2, -1] } }, play: { box: 'p1 p2 p3 p4', root: 'feet', harp: 'rock*6 ~*2', oo: 'mm', mice: { 0: 'scurry ~*2 p4', 0.6: 'nibble*6 p4' }, str: 'mm*6 ~*2', horn: { 0: '~', 0.45: 'p1 p2 p1 ~*2' }, bass: 'bass*6 ~ halt', bows: 'gallop*6 ~*2', chant: 'hah*3 ~ hahEnd', wood: { 0: 'cradle', 0.3: 'walk*6 cradle*2', 0.8: 'stomp*3 cradle*2' }, kit: { 0: 'kitS*3 ~ fillB', 0.7: 'kitAC*3 ~ fillB' }, leaf: 'leaves*3 feet3' }, vol: { oo: -3, str: -3, horn: -1 } },
      A2: { bars: 8, chords: 'round', auto: { all: { vol: [-1, -0.5] } }, play: { box: 'p1 p2 p3 p4', oo: '~*2 p1 p2 p3', root: 'feet2', harp: 'rock2', mice: 'nibble*6 p4', str: 'mm', horn: { 0: '~', 0.45: 'p1 p2 p1 p2' }, bass: 'bass*7 halt', bows: 'gallop*7 ~', chant: 'hah*3 ~ hahEnd', wood: { 0: 'cradle2', 0.3: 'walk*7 cradle', 0.8: 'stomp*3 walk cradle' }, kit: ['kitA*3 ~ fillB', 'crash'], leaf: 'feet3' }, vol: { str: -3, oo: 1.5 } },
      recess: { bars: 8, key: 'G major', chords: 'recess', play: { flute: 'skip', box: 'skip2', mice: 'rope', harp: 'rock2', bass: 'jigb', root: 'jigb', leaf: 'ropeK', str: { 0.55: 'mm' }, oo: 'mm', kit: { 0: ['ropeS', 'crash'], 0.62: ['ropeS2*7 fillB', 'crash'] }, wood: { 0: 'cradle2', 0.7: 'walk' }, bows: 'gallop' }, vol: { oo: -5, str: -5, bows: -2, mice: 1 } },
      A3: { bars: 8, chords: 'round', play: { str: 'p1 p2 p3 p4', oo: 'p3 p4 p1 p2', box: 'p2 p3 p4 p1', root: 'feet2', harp: 'rock2', mice: 'nibble', horn: { 0: '~', 0.5: 'p1 p2 p1 p2' }, bass: 'bass2', bows: 'gallop', chant: 'hah', wood: { 0: 'cradle2', 0.3: 'walk', 0.8: 'stomp' }, kit: ['kitB', 'crash'], leaf: 'feet3' }, vol: { str: 3, oo: -2, box: -3 } },
      nest: { bars: 8, chords: 'nest', play: { box: 'slow1', oo: 'slow2', harp: 'drip', root: 'one', str: '~*4 breath*2', wood: 'heart', leaf: 'rattle', bass: '~*7 one' }, vol: { oo: 2, str: -5, box: 1.5, wood: 1 } },
      /* ---- round two. It has been photosynthesising until now */
      bloom: { bars: 4, chords: 'bloom', auto: { bass: { lp: [400, 6000] } }, play: { box: 'fib', mice: 'fib', wood: ['fibd', 'boom ~*2 suck'], bass: 'sprout', bows: 'sprout', oo: 'yawn', str: 'yawn', giant: 'yawn', kit: ['crash1 ~*2 fillB'], leaf: 'rattle' }, vol: { giant: -4 } },
      jaws: { bars: 8, chords: 'teeth', play: { horn: 'jaw', giant: 'jaw', bass: 'bitelow', bows: 'jawMid mow*4', box: 'p1 ~*2 p1 ~*2', wood: ['chew', 'boom ~*3 boom ~*3'], kit: { 0: ['half2', 'crash'], 0.75: ['halfB', 'crash'] }, chant: 'hah*2 hah2*4', leaf: 'beaks' }, vol: { box: -3, horn: 1 } },
      jaws2: { bars: 8, chords: 'jaws2', play: { horn: 'jaw2', giant: 'jaw2', bass: 'bitelow2', bows: 'mow', mice: 'flee', box: 'p1 ~*6', wood: ['chew', 'boom ~*7'], kit: { 0: ['half2*3 ~ fillA', 'crash'], 0.7: ['halfB*3 ~ fillB', 'crash'] }, chant: 'hah*2 hah2*4', leaf: 'beaks', str: { 0.55: 'jaw2' }, harp: '~*7 rock' }, vol: { box: -3, horn: 1, mice: -2, str: -2 } },
      C1: { bars: 8, key: 'G minor', chords: 'round2', play: { horn: 'q1 q2 q1 q2', box: 'q1 q2 q3 q4', str: 'q3 q4 q1 q2', oo: 'q2 q3 q4 q1', mice: 'q4 q1 q2 q3', root: 'feet2', harp: { 0: 'rock2', 0.4: '~' }, bass: 'run', bows: 'mow', chant: 'hah', wood: ['stomp', 'boom ~*7'], kit: ['kitB', 'crash'], leaf: 'feet3' }, vol: { str: 2, horn: 1, harp: -2, chant: -5, bows: -5, mice: -3 } },
      C2: { bars: 8, key: 'G minor', chords: 'round2', play: { giant: 'big1', horn: 'big1', oo: 'big1', box: 'q3 q4 q3 q4', str: 'q3 q2 q3 q2', mice: 'q4', bass: 'run', bows: 'mow', chant: 'hah', wood: ['stomp', 'boom ~*7'], kit: ['kitB', 'crash', '~*7 fillB'], leaf: 'feet3' }, vol: { str: 0, horn: 1, oo: 2, mice: -6, chant: -5, bows: -5 } },
      turn: { bars: 4, chords: 'turn', play: { box: 'turnT', horn: { 0: '~', 0.45: 'turnT' }, oo: 'mm', str: 'mm', harp: 'rock', root: 'feet2', bass: 'turnB', bows: 'gallop', mice: '~*3 flee', wood: ['walk', '~*3 suck'], kit: ['half', '~*3 fillA'], leaf: 'beaks' }, vol: { str: -2, oo: -3 } },
    },
    theme: { inst: 'musicbox', vol: 0, oct: 1, tune: "[B4@2 G4] [B4@2 G4] [A4@2 F#4] D4 | [E4@2 F#4] A4 F#4@2 | [G4@2 A4] B4 D5 A4 | [C#5@2 B4] [A4@2 C#5] D5@2" },
    form: 'hush A1 A2 recess A3 nest bloom jaws jaws2 C1 C2 turn', loop: 'A1', rounds: 'hush:A1 bloom:jaws', count: 'harp', voice: 'box horn giant oo str flute',
    sting: {
      score: { q: 3, len: 1, play: [['musicbox', 'x4:6 x5:7 x6:9', -4, { reg: ['G4', 'A5'] }], ['pizz', 'x2:7 x3:7 x4:8', -6, { reg: ['G3', 'A4'] }]] },
      combo: { q: 3, len: 2, play: [['musicbox', '5:9 b5:9 4:9 3:9 . . R:9 . . . . .', -1, { reg: 'E5', mono: 1 }], ['pizz', 'x1:5 x2:6 x3:6 x4:7 x5:8 x6:8 x7:9 . . . . .', -5, { reg: ['G4', 'A5'] }], ['horn', 'x:7 - - . . . x:9 - - . . .', -6, { reg: ['G3', 'G4'], voices: 3 }], ['orch', 'd d d d d d D! . . . . .', -4]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
