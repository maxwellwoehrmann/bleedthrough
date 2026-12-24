/* HALL — "The Long Hallway". E minor, 140 felt as 70: a spooky dub, because an empty corridor is already an echo chamber. The map of the last period, ten seconds at a time.
 *
 * Somebody whistles so as not to look nervous. He whistles the tune of the day, X o X o X, and there he stops: he does not dare the strike. The hallway repeats what
 * he said. He tries again. And from the far end, behind the last door, an organ finishes it for him. He knows that tune as well.
 * In "last" it is the other way round: the organ begins, holds its breath, and now it is you who strikes, three times running, and then all the way down.
 * Between the two there is his own tune, three steps on tiptoe up the chord and a long note that looks round the corner and thinks better of it (E G B C~ | B G),
 * over a bass that tiptoes the other way. And two doors: the left one (music box) sings something sweet in G, the right one (melodica) the same line upside down in
 * E minor. They take turns, then they both want you, then it goes quiet. The knocks never agree on a number.
 * The game plays this at intensity .2, so everything that matters is in by then. Above: horns, strings, a kick on every beat.
 * Form: A 8 | A2 8 | doors 8 | far 8 | dub 8 | A3 8 | last 16 | doors2 8 | far2 8 | turn 4, back to A (84 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.hall = {
    name: 'The Long Hallway', bpm: 140, beats: 4, key: 'E minor', swing: 0.57, space: 'hall', gain: 4.3,
    delay: { time: 1.5, fb: 0.4, lp: 3200, hp: 560 }, lift: 'kit:c',
    chords: {
      dare: 'Em | % | % | % | Em | Am7 | F6 | B7',
      A: 'Em | % | B7b9 | % | Em | Am7 | F6 | B7',
      last: 'Em | % | % | % | C6 | % | B7 | % | Em | Em/D | C6 | B7b9 | Em | Am7 | C9 . B7b9 . | Em',
      A2: 'Em | % | B7b9 | % | Em | Am7 | F6 . B7 . | Em',
      doors: 'G | D7 | B7 | Em | G | B7 | G B7 G B7 | B7',
      far: 'Em | D | C | B7 | Em | Am | F6 | B7',
      dub: 'Em | % | % | Am | Em | % | F7 | B7',
      turn: 'Am7 | Em | F7 | B7',
    },
    pat: {
      /* ---- the tune of the day, as far as he dares. The organ knows the rest */
      dare: "G5 E5? G5 E5? G5' . . . | . | G5 E5? G5 E5? G5'? . . . | . | . | . | . . . . . . . . | . . . . B4'? D#5'? F#5'? .", knows: '. | . | . | . . . . . . . B3/ | - - Bb3 A3 G3 E3 - . | . | . | .',
      /* he begins, you strike */
      begins: "G3 E3 G3 E3 G3' . . . | . | . | . | G3 E3 G3 E3 G3' . . . | . | . | . | B2 - - - - - - - | D3 - - - - - - - | C3 - - - - - - - | B2 - - - - - - - | E3 - - - - - - - | A2 - - - - - - - | C3 - - - B2 - - - | E3 - - - - . . .",
      strike: ". | . . . . . . . B5/ | - - Bb5 A5 G5 E5' . . | . | . | . . . . . . . C6/ | - - B5 A5 F#5 D#5' . . | . | G5 E5? G5 E5? G5' . . B5/ | - - Bb5 A5 G5 E5' . . | G5 E5? G5 E5? G5' . . C6/ | - - B5 A5 F#5 D#5' . . | G5 E5? G5' B5/ - - G5 E5? | G5' C6/ - - G5 E5? G5' E6/ | - - D6 C6 Bb5 G5 F#5 D#5 | E5! - - - . . . .",
      /* ---- the whistle */
      tune: "E5' . G5' . B5' . C6/ - | - - B5 - G5 - . . | D#5' . F#5' . A5' . C6/ - | - - B5 - F#5 - . . | E5' . G5' . B5' . E6/ - | - - D6 C6 A5 - . . | C6 - A5 - F5 - A5 - | B5~ - - - . . . .",
      tune2: "E5' . G5' . B5' . C6/ - | - - B5 - G5 - . . | D#5' . F#5' . A5' . C6/ - | - - B5 - F#5 - A5 B5 | E5' . G5' . B5' . E6/ - | - - D6 C6 A5 - B5 C6 | A5 - F5 - D#5 - F#5 - | E5 - - - . . . .",
      lost: ". . . . . . C6/ - | - - B5> - . . . . | . | . . . . . . A5' B5' | . | . . . . . . C6/ - | - - A5 - F5> - . . | .",
      hum: '. | . | . | . . . . . . B5? D6? | . | . | . | . . . . F#5 - A5/ -',
      turnW: "C6 - - A5 - - E5 - | G5 - - - . . . . | . | . . . . B5' . D#6'/ .",
      /* ---- behind the doors: the same line, one right way up and one upside down */
      left: "D5 - G5 - B5 - A5 G5 | F#5 - A5 - D5 - . . | . | . | D5' G5' B5 - - - . . | . | D5' G5' . . D5' G5' . . | G5!+B5!+D6! - . . . . . .",
      right: ". | . | B4 - F#4 - D#4 - E4 F#4 | G4 - E4 - B4 - . . | . | B4' F#4' D#4 - - - . . | . . F#4' D#4' . . F#4' D#4' | B3!+D#4!+A4! - . . . . . .",
      left2: "D5 - G5 - B5 - A5 G5 | F#5 - A5 - D5 - . . | . . . . . . B5' B5' | . | D5' G5' B5 - - D6 B5 - | . . . . . . A5' A5' | G5' G5' G5' . G5' G5' G5' . | G5!+B5!+D6! - . . . . . .",
      right2: ". | . . . . . . F#4' F#4' | B4 - F#4 - D#4 - E4 F#4 | G4 - E4 - B4 - . . | . . . . . . F#4' F#4' | B4' F#4' D#4 - - F#4 B3 - | . D#4' D#4' D#4' . D#4' D#4' D#4' | B3!+D#4!+A4! - . . . . . .",
      drip: '. . . . . . x5? . | . . . . x4? . . .',
      /* ---- the melodica has been down here longer than you */
      far: "B4 - - - - - A4 G4 | A4 - - F#4 - - . . | G4 - - - - - F#4 E4 | F#4 - - D#4 - - . . | E4' . G4' . B4' . D5/ - | - - C5 B4 A4 - . . | A4 - C5 - A4 - F4 - | F#4 - - D#4 B3 - . .",
      underA: "G4 - - - - - - - | E4 - - - - - . . | F#4 - - - - - - - | D#4 - - - - - . . | G4 - - - - - - - | E4 - - - C4 - . . | A3 - - - C4 - - - | B3 - - - . . . .",
      under: "G4 - - - - - - - | E4 - - - - - . . | F#4 - - - - - - - | D#4 - - - - - . . | G4 - - - - - - - | E4 - - - C4 - . . | A3 - - - D#4 - - - | B3 - - - . . . .",
      talk: ". | . . . . . . B3' E4' | G4 - - F#4 E4> - . . | . | . | . . . . E4' G4' B4 - | A4 - - F4 C4> - . . | . . . . F#4' . D#4' .",
      /* ---- bass: tiptoes down while the tune tiptoes up */
      creep: "R^' . . 5' . . 3 - | R - - - . . 5' nb'",
      creepL: "R^' . . 5' . . 3 - | R - - - . . 5' nb' | R^' . . 5' . . 3 - | R - - - . . 5' nb' | R^' . . 5' . . 3 - | R - - - . . 5' nb' | R^' . . 5' . . 3 - | R - - - . . 5' nb' | R - . 5' R^ - . 5' | R - . 5' R^' . 3' nb' | R - . 5' R^ - . 5' | R - . 5' R^' . 3' nb' | R - . 5' R^ - . . | R - . 5' R^ - . nb' | R - . . R - . nb' | R - - - . . 5' nb'",
      creepA: "R^' . . 5' . . 3 - | R - - - . . 5' nb' | R^' . . 5' . . 3 - | R - - - . . 5' nb' | R^' . . 5' . . 3 - | R - - . 3' . 5 n# | R^' . . 5' . . 3 - | R - . R' 3' . 5' nb'",
      creepA2: "R^' . . 5' . . 3 - | R - - - . . 5' nb' | R^' . . 5' . . 3 - | R - - - . . 5' nb' | R^' . . 5' . . 3 - | R - - . 3' . 5 n# | R - . 5' R - . nb' | R - - - . . 5' nb'",
      stroll: "R - . 5' R^ - . 5' | R - . 5' R^' . 3' nb' | R - . 5' R^ - . 5' | R - . 5' R^' . 3' nb' | R - . 5' R^ - . . | R - . 5' R^ - . . | R' . R' . R' . R' . | R! - . . . . . .",
      lament: "R - - R' . . 5 - | R - - R' . . 5' nb' | R - - R' . . 5 - | R - - R' . . 3' nb' | R^' . . 5' . . 3 - | R - - . 3' . 5' n#' | R - - R' . . 5 - | R - . R' 3' . 5' nb'",
      deep: "R - - - - - . . | . . . . 5' . 7' . | R^ - - 5' . . 3 - | R - - . . . 5' nb' | R - - - - - . . | . . R^' . 5' . 3' . | R - - R' . . 5 - | R - . R' 3' . 5' nb'",
      turnB: "R - - R' . . 5' nb' | R - - - . . 5' n#' | R - - R' . . 5' n#' | R - . . . . . .",
      /* ---- skank */
      skank: ". . x' . . . x' .", skank2: ". . x' x'? . . x' . | . . x' . . . x' x'?", chop1: ". . x' . . . . . | .",
      horns: ". | . . . . . . x' x' | . | . . . . . . x' . | . | . . . . . . x' x' | x - - x' . . . . | x! - . . . . . .", hornsB: "x - - x' . . x' . | .",
      shiver: 'x | x | x | x', shiver2: 'x | x | x | x | x | x | x@4 x@4 | x', wail: 'E5@8 | G5@8 | F#5@8 | D#5@4 F#5@4 | E5@8 | A5@8 | C6@8 | B5@8', creak: '. | . | . | . . . . D4? - A4/ -', creak2: '. | . | . | . | . | . | . | . . . . A4? - F#5/ -', wailF: 'G5@8 | F#5@8 | E5@8 | D#5@8 | G5@8 | A5@8 | A5@8 | F#5@8',
      /* ---- feet, doors, lockers. The left door knocks twice. The right one has never counted anything */
      knockL: { k: '........|......xx|........|........|........|........|........|....x.x.' }, knockR: { k: '........|........|........|......xx|........|........|........|........' },
      knockL2: { k: '....x.x.|........|........|........|......x.|........|........|........' }, knockR2: { k: '........|..x.x.x.|........|........|........|..xxx.xx|........|........' },
      feet: { q: 'x.x.x...|........', t: '........|....o.o.' }, feet2: { q: 'x.x.x...|......oo|x.x.x...|....o.o.' }, slam: { L: 'X.......|........|........|........' }, slamEnd: { L: '........|........|........|........|........|........|........|X.......' },
      clock: { t: 'o...o...' },
      drop: { k: '....x...', x: '....x...|....x..o', h: 'x.xox.xo|x.xox.x.' }, dropFill: { k: '....x...', x: '....x...', h: 'x.xox.xo|x.xo....', t1: '........|....x...', t2: '........|......x.', t3: '........|.......x' },
      drop2: { k: '....x...|....x..x', x: '....x...|....x.o.', h: 'xoxoxoxo|xoxoxo..', o: '........|......x.' },
      step: { k: 'x.x.x.x.', x: '....x...|....x..x', h: 'xoxoxoxo|xoxoxo..', o: '........|......x.' }, tick: { h: '..x...x.' }, halt: { k: 'x.x.x.x.|........', h: 'x.x.x.x.|........' },
      throwX: { x: '........|....x...|........|......x.|........|....x...|........|x.......' },
      shake: { s: 'o.x.o.x.' }, zip: { g: '........|........|........|......x.' },
    },
    tracks: {
      bass: { inst: 'synbass', vol: -1.2, reg: 'A1', mono: true, vel: 0.72, lp: 1500, push: 6, eq: [['pk', 230, 0.8, -3]] },
      kit: { inst: 'rock', vol: 3.5, rev: 0.1, vel: 0.68, mix: { h: 1 } },
      doorL: { inst: 'school', vol: -2, pan: -0.75, rev: 0.3, dly: 0.12, vel: 0.8 },
      doorR: { inst: 'school', vol: -2, pan: 0.75, rev: 0.3, dly: 0.12, vel: 0.8 },
      feet: { inst: 'school', vol: 1, pan: -0.1, rev: 0.25, vel: 0.65 },
      echo: { inst: 'rock', vol: -3, rev: 0.4, dly: 0.7, vel: 0.7 },
      skank: { inst: 'gtr', vol: 0, pan: 0.22, rev: 0.14, reg: ['G3', 'A4'], voices: 3, vel: 0.62, strum: 7, hp: 300, eq: [['pk', 480, 0.8, -3], ['hs', 2400, 0.7, 5]] },
      whis: { inst: 'whistle', vol: 0.5, pan: -0.06, rev: 0.34, dly: 0.24, mono: true, legato: true, glide: 130, vel: 0.72, push: 10, hum: { t: 10 } },
      left: { inst: 'musicbox', vol: -3, pan: -0.6, rev: 0.3, dly: 0.14, reg: ['G4', 'A5'], vel: 0.72 },
      right: { inst: 'accordion', vol: -6, pan: 0.42, rev: 0.26, dly: 0.2, mono: true, legato: true, vel: 0.74, push: 12, eq: [['pk', 480, 0.7, -4], ['hs', 2200, 0.7, 3]] },
      shake: { inst: 'perc', vol: -4, pan: 0.35, rev: 0.12, vel: 0.65, in: 0.15 },
      saw: { inst: 'saw', vol: -12, pan: 0.15, rev: 0.5, dly: 0.2, mono: true, legato: true, glide: 420, in: 0.15 },
      organ: { inst: 'organ', vol: -7, pan: 0.1, rev: 0.7, dly: 0.1, mono: true, legato: true, glide: 160, vel: 0.58, lp: 2400, eq: [['pk', 700, 0.7, 4]] },
      horns: { inst: 'trombone', vol: -8, pan: 0.18, rev: 0.2, dly: 0.12, reg: ['G3', 'B4'], voices: 3, vel: 0.74, in: 0.4, eq: [['pk', 400, 0.8, -3]] },
      cold: { inst: 'trem', vol: -13, pan: -0.25, rev: 0.4, reg: ['B3', 'D5'], voices: 3, vel: 0.55, att: 0.4, rel: 0.6, in: 0.55, enter: 4 },
    },
    sections: {
      A: { bars: 8, chords: 'dare', play: { bass: 'creepA', kit: { 0: 'drop*3 dropFill', 0.6: 'step*3 dropFill' }, feet: 'feet', skank: 'skank', whis: 'dare', organ: 'knows', doorL: 'knockL', doorR: 'knockR', shake: 'shake&zip', horns: 'horns', cold: 'shiver' } },
      A2: { bars: 8, chords: 'A2', play: { bass: 'creepA2', kit: { 0: 'drop*3 dropFill', 0.6: 'step*3 dropFill' }, feet: 'feet2', skank: 'skank2', whis: 'tune2', right: 'under', shake: 'shake', horns: 'horns', cold: 'shiver2', doorL: 'knockL2' } },
      doors: { bars: 8, chords: 'doors', play: { bass: 'stroll', kit: { 0: 'drop2*3 halt', 0.6: 'step*3 halt' }, skank: 'skank*6 ~*2', left: 'left', right: 'right', shake: 'shake*6 ~*2', doorL: 'slamEnd', doorR: 'slamEnd', whis: 'hum', horns: '~*6 hornsB' } },
      far: { bars: 8, chords: 'far', play: { bass: 'lament', kit: { 0: 'drop2*3 dropFill', 0.6: 'step*3 dropFill' }, skank: 'skank2', right: 'far', saw: 'wailF', shake: 'shake', left: 'drip', horns: 'hornsB', cold: 'shiver', feet: 'clock' } },
      dub: { bars: 8, chords: 'dub', play: { bass: 'deep', kit: { 0: 'tick', 0.45: 'drop' }, echo: 'throwX', skank: 'chop1', doorL: 'slam&knockL2', doorR: 'knockR2', whis: 'lost', right: 'talk', feet: '~*4 feet*2', saw: 'creak2' } },
      A3: { bars: 8, chords: 'A', play: { bass: 'creepA', kit: { 0: 'drop2*3 dropFill', 0.5: 'step*3 dropFill' }, feet: 'feet2', skank: 'skank2', whis: 'tune', right: 'underA', left: 'drip', shake: 'shake', horns: 'horns', cold: 'shiver', doorL: 'knockL', doorR: 'knockR', saw: 'wail' } },
      last: { bars: 16, chords: 'last', play: { bass: 'creepL', kit: { 0: 'tick*6 dropFill drop2*3 halt', 0.6: 'step*7 halt' }, feet: 'feet*4 ~*8', skank: '~*8 skank2*4', whis: 'strike', organ: 'begins', shake: '~*8 shake*8', horns: '~*8 horns', cold: 'shiver' } },
      doors2: { bars: 8, chords: 'doors', play: { bass: 'stroll', kit: { 0: 'drop2*3 halt', 0.6: 'step*3 halt' }, skank: 'skank2*3 ~*2', left: 'left2', right: 'right2', shake: 'shake*6 ~*2', doorL: 'slamEnd', doorR: 'slamEnd', horns: '~*6 hornsB', cold: 'shiver' } },
      far2: { bars: 8, chords: 'far', play: { bass: 'lament', kit: { 0: 'drop2*3 dropFill', 0.5: 'step*3 dropFill' }, skank: 'skank2', right: 'far', whis: 'E5@8 | F#5@6 . . | E5@8 | D#5@6 . . | G5@8 | A5@6 . . | C6@8 | B5@6 . .', shake: 'shake', horns: 'hornsB', cold: 'shiver', feet: 'clock' } },
      turn: { bars: 4, chords: 'turn', play: { bass: 'turnB', kit: 'drop tick*2', skank: 'skank*3 ~', whis: 'turnW', right: '. . . . . . C4\' E4\' | . . . . . . B3\' E4\' | A3 - C4 - F4 - A4 - | . | ', doorL: '. | . | . | . . k k . . . .', doorR: '. | . | . | . . . . . . . k k k', saw: 'creak', shake: 'shake*2 ~*2', left: '. | . | . | .' } },
    },
    form: 'A A2 doors far dub A3 last doors2 far2 turn', loop: 'A', starts: 'A doors last', voice: 'whis left right',
    sting: { score: { q: 4, len: 1, play: [['musicbox', 'x2:6 x3:6 x4:7 x5:9', -4, { reg: ['G4', 'A5'] }], ['school', '. . k! .', -4]] } },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
