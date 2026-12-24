/* STALL — "Cha-Cha-Ching". E flat major, 118, a bachelor-pad cha-cha in the third cubicle from the left.
 *
 * Tune (trombone, slides included, he owns the slides): "look what I got", three notes, creeping up a half step a bar
 * like a hand towards your pocket.   G - F Eb | G# - F# E | A - G F | Bb ...   and then the smooth talk coming down:
 * C Bb G | Bb Ab Gb | F Ab G C D | Eb.   The chords do the same cheap thing: Eb6, E9, F9, all in parallel.
 * The odd idea: the last cha is a cash register. cha, cha, CHING (four, four-and, ONE), and every phrase leaves room for it.
 * A tap drips in threes against the fours, somebody says psst on the fourth beat, and in "act" Eddie tells three jokes.
 * Two of them get a rimshot.
 * The game plays this at intensity .2: the whole band is in by then. Above: strings, brass, the shout, a busier kit.
 * Form: intro 2 | A 8 | A2 8 | back 8 | A3 8 | act 8 | cha 8 | back2 8 | A2 8, back to A (64 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.stall = {
    name: 'Cha-Cha-Ching', bpm: 118, beats: 4, key: 'Eb major', swing: 0.53, space: 'tile', gain: 4.5,
    delay: { time: 0.75, fb: 0.2, lp: 2600, hp: 500 }, lift: 'kit:c',
    chords: {
      vamp: 'Eb6/9 | Bb13',
      A: 'Eb6/9 | E9 | F9 | Bb13 | Ebmaj9 | Ab9 | Fm9 . Bb13 . | Eb6/9',
      back: 'Cm9 | F13 | Cm9 | F13 | Abm9 | Db13 | Gbmaj9 | Bb7b9',
      act: 'Eb6/9 | % | Ab9 | % | Fm9 | Bb13 | Eb6/9 | %',
      cha: 'Fm9 | Bb13 | Eb6/9 | C7b9 | Fm9 | Bb13 | Gm7 . Gbdim7 . | Fm9 . Bb13 .',
    },
    pat: {
      /* ---- the pitch */
      tune: "G4 - - F4 Eb4 - . . | G#4/ - - F#4 E4 - . . | A4/ - - G4 F4 - . . | Bb4/ - - - . . . . | . . C5< - Bb4 - G4 - | . . Bb4/ - Ab4 - Gb4 - | F4 - Ab4 - G4 C4 D4 - | Eb4 - - - . . . .",
      tune2: "G4 - - F4 Eb4 - . Eb4 | G#4/ - - F#4 E4 - . E4 | A4/ - - G4 F4 - G4 A4 | Bb4~ - - - - . . . | . . C5< - Bb4 [C5 Bb4] G4 - | . . Bb4/ - Ab4 [Bb4 Ab4] Gb4 - | F4 - Ab4 - G4 C4 D4 F4/ | Eb4 - - - . . . .",
      /* the back room: a flute that has seen things */
      back: 'G5 - - - - - F5 Eb5 | D5 - - - - - C5 D5 | Eb5 - - G4 - - Bb4 - | A4 - - - - - . . | Eb5 - - - - - Db5 Cb5 | Bb4 - - - - - Ab4 Bb4 | Db5 - - F5 - - Eb5 Db5 | Cb5 - - - D5 - F5 -',
      back2: 'G5 - - - - G5 F5 Eb5 | D5 - - - - - C5 D5 | Eb5 - - G4 - Bb4 D5 C5 | A4~ - - - - - . . | Eb5 - - - - Gb5 F5 Eb5 | F5 - - Db5 - - Ab4 Bb4 | Db5 - - F5 - - Ab5 F5 | D5~ - - - - - . .',
      low: "C4 - - . . . . . | . . . . . . G3 A3 | C4 - - . . . . . | . . . . F3' G3' A3 - | Ab3 - - . . . . . | . . . . . . Gb3 Ab3 | Bb3 - - - . . . . | Ab3 - - - . . . .",
      /* birds in a bathroom */
      birds: ". . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . [F5 G5 A5] D6' . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .",
      birds2: "Bb5 - - Ab5 G5 - . . | B5/ - - A5 G#5 - . . | C6/ - - Bb5 A5 - [G5 A5 Bb5] C6 | D6 - - - . . . . | . . . . . . . . | . . . . . . [Eb5 F5] Gb5' | . . . . . . . . | . . [Bb5 C6 Bb5] G5' . . . .",
      /* ---- the act. Joke, joke, joke */
      jokes: "[. Bb3'] [Bb3' Bb3'] D4' F4/ - Eb4' D4' . | F4~ - . . . . . . | [. C4'] [C4' C4'] [Eb4' Eb4'] Gb4/ - Eb4' [C4' Bb3'] . | Ab3> - . . . . . . | [. Ab3'] [C4' C4'] Eb4' Ab4/ - G4' [F4' Eb4'] D4' | [. D4'] F4' [Ab4' Ab4'] G4' - F4/ - D4> | . | .",
      budum: { t1: '........|....x...|........|....x...|........|........|........|........', t3: '........|.....x..|........|.....x..|........|........|........|........', c: '........|......x.|........|......X.|........|........|........|........', k: '........|......x.|........|......x.|........|........|........|........' },
      cough: { k: '........|........|........|........|........|........|........|...o....' , p: '........|........|........|........|........|........|........|..oo....' },
      hits: "x' . . . . . . . | . | x' . . . . . . . | . | x' . . . . . . . | . | . | . . . . . . . .",
      /* ---- cha cha cha */
      riff: "Ab4' Ab4' . G4 - . F4' . | . . . . D4' . F4/ . | G4' G4' . F4 - . Eb4' . | . . . . E4' . G4/ . | Ab4' Ab4' . G4 - . F4' . | . . . . D4' . F4/ Ab4 | Bb4/ - - G4 A4/ - - Gb4 | Ab4/ - - F4 . . . .",
      vamp: "[C5 Eb5] G5 . Eb5 C5' . Ab4' . | [D5 F5] Ab5 . F5 D5' . C5' . | [Bb4 D5] G5 . F5 D5' . Bb4' . | [Bb4 Db5] E5 . G5 . Db5 Bb4' . | [C5 Eb5] G5 . Bb5 . G5 Eb5' . | [D5 F5] Ab5 . C6 . Ab5 F5' . | Bb5 . F5' D5' Bb5 . Gb5' Eb5' | Ab5 . G5' Eb5' . . . .",
      /* ---- bass: a man who leans on door frames */
      tumb: "R - . 5 - . R^ - | R - . 5 - . R^ - | R - . 5 - . R^ - | R - 5' . . . 5' 5' | R - . 5 - . R^ - | R - . 5 - . R^ n# | R - . 5 R - . nb | R - 5v' . . . 5v' nb'",
      tumbB: "R - . 5 - . 7 - | R - . 5v - . nb - | R - . 5 - . 7 - | R - 3 - 5 - nb - | R - . 5 - . 7 - | R - . 5v - . nb - | R - . 5 - . 6 - | R - 3 - 5 - . nb",
      tumbC: "R - . 5 - . R^ - | R - . 5 - . 7' nb' | R - . 5 - . R^ - | R - . 3 5 - 7' nb' | R - . 5 - . R^ - | R - . 5 - . 7' nb' | R - . 5 R - . nb | R - . 5 R . 5' nb'",
      lean: "R' . . . . . . . | . | R' . . . . . . . | . | R' . . . . . . . | . | . | . . . . . . nb nb",
      vampB: "R - . 5 - . R^ - | R - . 5 - . R^ - | R - . 5 - . nb - | R - 5' . . . 5' 5'",
      /* ---- chords in slippers */
      comp: ". . x' . . x - . | . . x' . . x - . | . . x' . . x - . | . . x' . . . x' x' | x' . . . . x - . | . . x' . . x - . | . . x' . . x' . . | . . x' . . . x' x'",
      soft: 'x - - - - - . x? | x - - - - - . . | x - - - - - . x? | x - - - - - . .', mont: "x' . x' x' . x' . x' | . x' . x' . x' x' .",
      ching: ". . . . . . . . | . | . | . . . . . . x' x' | x'! . . . . . . . | . | . | . . . . . . x' x'", chingA: "x'! . . . . . . . | . | . | . . . . . . x' x' | x'! . . . . . . . | . | . | . . . . . . x' x'",
      velvet: 'Bb4@8 | A4@8 | Bb4@8 | A4@8 | Gb4@8 | F4@8 | F4@8 | Ab4@6 . .', answer: ". | . . . . A5 C6 A5' . | . | . . . . A5 C6 G5' . | . | . . . . F5 Ab5 F5' . | . | .",
      silk: 'G5@8 | G#5@8 | A5@8 | Bb5@6 . . | G5@8 | Gb5@8 | F5@8 | Eb5@6 . .', shout: ". | . | . | . . . . . . x' x' | x'! . . . . . . . | . | . | . . . . . . x' x'",
      /* ---- guiro, bell, congas, door */
      cha: { g: 'x...o.o.', q3: '..x.....', q2: '......xx', q1: 'o..o.o..|o..oo...', b: 'o.o.o.o.' }, cha2: { g: 'x..ox.oo', q3: '..x...x.|..x.....', q2: '......xx|...x..xx', q1: 'o..o.o..|o...oo..', b: 'x.o.x.oo' },
      chaStop: { g: 'x...o.o.|x...o.o.|x...o.o.|x.......', q3: '..x.....|..x.....|..x.....|..x.....', q2: '......xx', q1: 'o..o.o..', b: 'o.o.o.o.|o.o.o.o.|o.o.o.o.|o.......' }, scrape: { g: 'x...o.o.' }, maracas: { s: 'xoxoxoxo' },
      kit: { k: 'x..o..x.|x..o..x.|x..o..x.|x.....xx', x: '..x...x.|..x...xo', p: '..x...x.' }, kitB: { k: 'x..x..x.', x: '..x..x..|..x...xx', h: 'xoxoxoxo', p: '........' }, kitRide: { k: 'x..x..x.', x: '..x..x..|..x...xx', r: 'x.xxx.xx' },
      fill: { t1: '........|........|........|........|........|........|........|...xx...', t2: '........|........|........|........|........|........|........|.....x..' },
      tillA: { z: 'X.......|........|........|........|X.......|........|........|........', y: '........|........|........|......xx|........|........|........|......xx' },
      psst: { f: '......xx|........|......xx|........|........|......xx|........|........' }, sweets: { m: 'x..x..x.' },
      tap: { q: 'o..o..o.|.o..o..o|..o..o..|o..o..o.' }, tapSlow: '. | . | . | . | . | . | q . . q . . q . | . q . . q . . .',
    },
    tracks: {
      bass: { inst: 'upright', vol: 1.5, reg: 'Ab1', mono: true, vel: 0.76, rev: 0.03, gate: 0.94, push: 6 },
      perc: { inst: 'perc', vol: 4, pan: 0.22, rev: 0.14, vel: 0.68, mix: { g: -1, b: -5 } },
      kit: { inst: 'jazz', vol: 3.5, pan: -0.12, rev: 0.16, vel: 0.62 },
      desk: { inst: 'school', vol: -1, pan: 0.32, rev: 0.26, vel: 0.75 },
      drip: { inst: 'trap', vol: 0, pan: -0.62, rev: 0.5, vel: 0.6 },
      bone: { inst: 'trombone', vol: 4.5, pan: -0.05, rev: 0.2, dly: 0.05, mono: true, legato: true, glide: 150, vel: 0.72, push: 16, hum: { t: 12 }, expr: 0.35, eq: [['pk', 300, 0.8, -2]] },
      flute: { inst: 'flute', vol: 0.5, pan: 0.24, rev: 0.32, dly: 0.12, mono: true, legato: true, glide: 90, vel: 0.68, push: 8 },
      keys: { inst: 'epiano', vol: 0, pan: -0.32, rev: 0.16, reg: ['G3', 'A4'], voices: 4, vel: 0.6, strum: 9, trem: { rate: 4.2, depth: 0.35 }, eq: [['pk', 320, 0.8, -4]] },
      vibes: { inst: 'vibes', vol: -5.5, pan: 0.42, rev: 0.28, dly: 0.08, reg: ['Bb4', 'C6'], voices: 4, vel: 0.68, trem: { rate: 5.2, depth: 0.3 } },
      silk: { inst: 'strings', vol: -6, pan: -0.2, rev: 0.36, reg: ['G4', 'G5'], voices: 3, vel: 0.55, att: 0.25, rel: 0.5, legato: true, in: 0.35, enter: 4 },
      brass: { inst: 'stab', vol: -7, pan: 0.1, rev: 0.22, reg: ['G3', 'Bb4'], voices: 4, vel: 0.72, in: 0.5 },
      boys: { inst: 'chant', vol: -9, rev: 0.3, reg: ['G3', 'G4'], voices: 3, vel: 0.7, in: 0.65 },
    },
    sections: {
      intro: { bars: 2, chords: 'vamp', play: { bass: "R - . 5 - . R^ - | R - 5' . . . 5' 5'", perc: 'cha', kit: 'kitB', drip: { q: 'x..x..x.|.x..x..x' }, keys: ". . x' . . x - . | . . x' . . . x' x'", desk: { 0: { f: '....x.x.|........', y: '........|......xx' } }, brass: ". | . . . . . . x' x'" } },
      A: { bars: 8, chords: 'A', play: { bass: 'tumb', perc: { 0: 'chaStop', 0.6: 'cha2' }, kit: { 0: 'kit', 0.6: 'kitB' }, bone: 'tune', keys: 'comp', vibes: 'chingA', desk: 'tillA&psst', drip: 'tap', silk: 'silk', brass: 'chingA', boys: 'shout' } },
      A2: { bars: 8, chords: 'A', play: { bass: 'tumb', perc: { 0: 'chaStop', 0.6: 'cha2' }, kit: { 0: 'kitB', 0.7: 'kitRide' }, bone: 'tune2', flute: 'birds2', keys: 'comp', vibes: 'chingA', desk: 'tillA&sweets', silk: 'silk', brass: 'chingA', boys: 'shout' } },
      back: { bars: 8, chords: 'back', play: { bass: 'tumbB', perc: 'scrape&maracas', kit: 'kit', flute: 'back', bone: 'low', keys: 'soft', vibes: 'answer', desk: 'sweets', drip: 'tap', silk: 'velvet' } },
      A3: { bars: 8, chords: 'A', play: { bass: 'tumb', perc: { 0: 'cha', 0.6: 'cha2' }, kit: 'kitB', vibes: "[G5 .] . . F5 Eb5' . . . | [G#5 .] . . F#5 E5' . . . | [A5 .] . . G5 F5' . [G5 A5] C6 | Bb5 - - - . . x' x' | x'! . C6 - Bb5 - G5 - | . . Bb5 - Ab5 - Gb5 - | F5 - Ab5 - G5 C5 D5 - | Eb5 - - - . . x' x'", keys: 'comp', desk: 'tillA&psst', bone: ". . . . . . D4' Eb4' | . . . . . . D#4' E4' | . . . . . . C4' F4' | . | . | . . . . . . Eb4 F4/ | . | . . Bb3' Bb3' Eb4 - . .", silk: 'silk', brass: 'ching', boys: 'shout', flute: 'birds' } },
      act: { bars: 8, chords: 'act', play: { bass: 'lean', keys: 'hits', vibes: 'hits', bone: 'jokes', perc: 'scrape*4 ~*4', kit: 'budum&fill', drip: 'tapSlow', desk: { 0: 'cough' } } },
      cha: { bars: 8, chords: 'cha', play: { bass: 'tumbC', perc: { 0: 'cha2', 0.7: 'cha2&maracas' }, kit: { 0: 'kitB', 0.5: 'kitRide' }, bone: 'riff', vibes: 'vamp', keys: 'mont', desk: 'sweets', brass: ". | . . . . . . x' x' | x'! . . . . . . . | . . . . . . x' x'", boys: 'shout' } },
      back2: { bars: 8, chords: 'back', play: { bass: 'tumbB', perc: { 0: 'cha', 0.6: 'cha2' }, kit: 'kitB', flute: 'back2', bone: 'low', keys: 'soft', vibes: 'answer', drip: 'tap', silk: 'velvet', desk: 'sweets' } },
      A4: { bars: 8, chords: 'A', play: { bass: 'tumb', perc: { 0: 'cha', 0.6: 'cha2' }, kit: { 0: 'kitB', 0.5: 'kitRide' }, bone: 'tune2', flute: 'birds2', keys: 'comp', vibes: 'chingA', desk: 'tillA&sweets', silk: 'silk', brass: 'chingA', boys: 'shout', drip: 'tap' } },
    },
    form: 'intro A A2 back A3 act cha back2 A4', loop: 'A', starts: 'intro cha back act',
    sting: { score: { q: 4, len: 1, play: [['vibes', 'x3:6 x4:6 x5:7 x6:9', -5, { reg: ['Bb4', 'C6'] }], ['school', '. . . z', -6]] } },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
