/* MAP — "X Marks the Spot". B minor, a waltz on tiptoe at exactly 120: the clock on the wall ticks once a second, and it is right.
 *
 * Night, an empty school, a folded floor plan, a pencil, and somebody planning a crime. The tune was written to words that nobody sings:
 *   l1  In through the window,  out through the door,     F# D B  G  F#  |  F# D B  E#      the same question every time, and every time another door
 *   l2  down past the lockers,  over the floor,           E C# A#  F#  E |  D B C#  F#
 *   l3  nobody heard us,        nobody knows,             F# D B  A  G   |  G E C   B
 *   x   up - on - our - toes                              A#  G  F#  E  C#  B               long steps, and every one of them falls on a tick of the clock, so that nobody hears it
 * In that last line somebody else comes the other way, F# A# C# E F# B, and they meet in the middle on the same E: two lines that cross. That is the odd idea.
 * Under the long notes the plucked strings go X o X o X, the tune of the title, holding its breath. In "door" somebody really plays it, and what has to run against the bar
 * in a march is at home in a waltz: one strike in every bar.
 * Told by one guitar, and mostly left out: step, stop, listen. The holes close from stop to stop, one more in on it every time (starts, A.music('map', {row})), and under
 * the boss's door everybody draws the X. Whoever is heard humming upstairs has room for it: nobody sings here but the guitar and a clarinet.
 *   0.0  all of this      0.3 brushes      0.42 bassoon      0.55 short strings      0.66 trembling ones      0.78 a heart
 * Form: listen 32 | walk 24 | door 16 | two 24 | flash 8 | turned 24 | pipes 24 | all 24, and again (176 bars, four and a half minutes).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  const X = 'F#7b9 | % | F#7 | F#7 Bm .', L1 = 'Bm | Em/B | Bm | C#7/B', L2 = 'F#7/A# | F#7 | Gmaj7 | F#7', L3 = 'Bm/D | D7 | Cmaj7/E | %', HOME = 'Bm | % | % | %';
  BT.Songs.map = {
    name: 'X Marks the Spot', bpm: 120, beats: 3, key: 'B minor', swing: 0.6, space: 'hall', gain: 10.5,
    delay: { time: 2, fb: 0.2, lp: 2200, hp: 500 },
    chords: {
      listen: `Bm | Em/B | Bm | % | Bm | C#7/B | % | % | ${X} | ${HOME} | Bm/D | D7 | % | % | Cmaj7/E | % | % | % | ${X} | ${HOME}`,
      walk: `${L1} | ${X} | ${L2} | ${L3} | ${X} | ${HOME}`,
      door: `Bm6 | % | Bm/A | % | G6 | % | F#7b9 | % | Bm | Em7 | G9 | F#7b9 | ${X}`,
      flash: 'Bm',
      turned: `D | A7/C# | D | E7/D | ${X} | A7/C# | A7 | Bm7 | F#7 | ${L3} | ${X} | ${HOME}`,
    },
    pat: {
      /* ---- the tune, line by line. Singly, and with its shadow an octave below */
      s1: "F#5' D5' B4' | G5 - F#5 | . | . | F#5' D5' B4' | E#5 - - | . | .", s3: "F#5' D5' B4' | A5 - G5 | . | . | G5' E5' C5' | B5 - - | . | .",
      l1: "F#5' D5' B4' | G5+G4 - F#5+F#4 | F#5' D5' B4' | E#5+E#4 - -", l2: "E5' C#5' A#4' | F#5+F#4 - E5+E4 | D5' B4' C#5' | F#5+F#4 - -", l3: "F#5' D5' B4' | A5+A4 - G5+G4 | G5' E5' C5' | B5+B4 - -",
      fall: 'A#5 - G5 | - F#5 - | E5 - C#5 | - B4 -', rise: 'F#4 - A#4 | - C#5 - | E5 - F#5 | - B5 -', air: '. | . | . | .',
      /* two of them now. The other one takes the wrong door the second time, and at the very end once more */
      y1: "F#5' D5' B4' | . | F#5' D5' B4' | . E#5! -", y2: "E5' C#5' A#4' | . | D5' B4' C#5' | .", y3: "F#5' D5' B4' | . | G5' E5' C5' | .",
      m1: ". | G5 - F#5 | . | G5' . .", m2: '. | F#5 - E5 | . | F#5 - -', m3: '. | A5 - G5 | . | B5 - -', mt: ". | . . G5'? | . F#5'? . | .",
      /* the plan held upside down: the same steps going up, and for a while it looks easy */
      u1: "D5' F#5' A5' | C#5 - D5 | D5' F#5' A5' | G#5 - -", u2: "G5' E5' C#5' | A5 - G5 | F#5' D5' E5' | F#5 - -",
      /* in the pipes: low, and drops */
      p1: "F#4 D4 B3 | G4 - F#4 | F#4 D4 B3 | E#4 - -", p2: "E4 C#4 A#3 | F#4 - E4 | D4 B3 C#4 | F#4 - -", p3: "F#4 D4 B3 | A4 - G4 | G4 E4 C4 | B4 - -",
      d1: ". | . . B5'? | . | . B5'? C#6'?", d2: ". | . . A#5'? | . | . A#5'? C#6'?", d3: ". | . . C6'? | . | . B5'? G5'?", dt: ". . F#6'? | . | . B5'? . | .",
      /* the second burglar, thinking about it */
      o1: ". | . | . . B3' | D4' . F#4' | . | . | . | .", o3: ". | . | . . F#3' | A3' . C4' | . | . | . | .",
      /* X o X o X under the long notes, a falling third and no strike */
      r1: ". | B4 G4? B4 G4? B4' . | . | G#4 F4? G#4 F4? G#4' .", r2: ". | A#4 F#4? A#4 F#4? A#4' . | . | C#5 A#4? C#5 A#4? C#5' .", r3: ". | C5 A4? C5 A4? C5' . | . | G4 E4? G4 E4? G4' .",
      q1: ". | G4 E4? G4 E4? G4' . | . | B4 G#4? B4 G#4? B4' .", q2: ". | C#5 A4? C#5 A4? C#5' . | . | C#5 A#4? C#5 A#4? C#5' .",
      /* a harp, now and then */
      look: '. | . | . | . | . | . | . | F#6 . .', look3: '. | . | . | . | . | . | G4 B4 E5 | G5 . .', g1: '. | . | . | . G#5 C#6', g2: '. | . | . | A#4 C#5 E5', g3: '. | . | . | . E5 G5', up: '. . B3 | F#4 B4 D5 | F#5 . . | .', stars: '. | F#5 B5 D6 | F#6 . . | .',
      /* humming between the teeth, only the long ones. And a sixth below, when everybody is there */
      h1: '. | G5 - F#5 | . | E#5 - -', h2: '. | F#5 - E5 | . | F#5 - -', h3: '. | A5 - G5 | . | B5 - -', k1: '. | B4 - A4 | . | G#4 - -', k23: ". | A#4 - C#5 | . | A#4 - - - - F#5/ | - - F5 E5 D5 B4' | F#5 - D5 | . | G5 - -",
      /* ---- the title's tune behind some door */
      door: "D5 B4? D5 B4? D5' . | . . . . . F#5/ | - - F5 E5 D5 B4' | . | D5 B4? D5 B4? D5' . | . . . . . G5/ | - - F#5 E5 C#5 A#4' | . | D5 B4? D5' F#5/ - - | D5 B4? D5' G5/ - - | D5 B4? D5' B5/ - - | A5 G5 F5 D5 C#5 A#4 | . | . | . | .",
      moon: 'x1 x2 x3 | x4 . . | x5 x4 x3 | . . . | x1 x2 x3 | x4 . . | x5 x4 x3 | . . . | x1 . . | x2 . . | x3 . . | . . .',
      /* ---- the bass */
      bs1: "B2 . . | . | . . B2' | D3' . F#2' | B2 . . | . | . | .", bs3: "D3 . . | . | . . F#2' | A2' . D3' | E3 . . | . | . | . . G2'", bx: "F#2 - . | . | . . F#2' | . B1 -", bh: ". | . | . . B2' | D3' . F#2'",
      b1: "B2 . . | B2 . F#2' | B2 . . | B2 . G#2'", b2: "A#2 . . | F#2 . C#3' | G2 . . | F#2 . C#3'", b3: "D3 . . | D2 . F#2' | E2 . . | E2 . G2'", c1: "B2 . F#2' | B2 . . | B2 . F#2' | B2 . .", c2: "A#2 . C#3' | F#2 . . | G2 . B2' | F#2 . .", c3: "D3 . B2' | F#2 . . | E2 . G2' | E2 . .",
      bu1: "D3 . . | C#3 . A2' | D3 . . | D3 . B2'", bu2: "C#3 . . | A2 . C#3' | B2 . . | F#2 . C#3'", bd: "B2 - - | - . . | A2 - - | . . F#2' | G2 - - | - . . | F#2 - - | . . A#2' | B2 . . | E2 . . | G2 . . | F#2 . C#3'",
      w1: 'B2 D3 F#3 | E3 B2 F#2 | B2 D3 F#2 | B2 G#2 E#2', w2: 'A#2 C#3 E3 | F#2 A#2 C#3 | G2 B2 D3 | F#2 A#2 C#3', w3: 'D3 F#3 B2 | D3 C3 A2 | E3 G3 C3 | E3 D3 G2', wh: "B1 . . | . . F#2' | B2 . . | . . F#2'",
      v1: "F#3' D3' B2' | G3 - F#3 | F#3' D3' B2' | E#3 - -", v2: "E3' C#3' A#2' | F#3 - E3 | D3' B2' C#3' | F#3 - -", v3: "F#3' D3' B2' | A3 - G3 | G3' E3' C3' | B3 - -",
      /* ---- the clock: every two beats, against three in a bar. In the last X everybody snaps along */
      clock: { q: 'x.....|..x...|....x.|......', p: '....x.|......|x.....|..x...' }, snap: { n: 'x...x.|..x...|x...x.|..x...' },
      /* ---- the light of somebody with a torch, from left to right. Nobody moves. The third note comes when he is gone */
      freeze: "F#5' D5' . | . | . | . | . | . | . | . . B4'", beam: 'B5+F#6 - - | - - - | - - - | - - - | - - - | - - - | . | .',
      /* ---- the closer the boss, the more people are in on it */
      brush: { b: 'x.....|x...o.', p: '..x...|..x.o.' }, sigh1: 'D4 - - | E4 - - | D4 - - | C#4 - -', sigh2: 'C#4 - - | A#3 - - | B3 - - | A#3 - C#4', sigh3: 'D4 - - | C4 - - | G3 - - | B3 - -', sighX: 'A#3 - - | C#4 - - | A#3 - - | - B3 -',
      feet: "x1' x2'? x1'? x3' x1'? x2'?", cold: 'x', coldX: 'x | x | x | x x -', heart: 'R:7 . . . R?:4 . | .',
    },
    tracks: {
      gtr: { inst: 'nylon', vol: 3, pan: -0.14, rev: 0.16, dly: 0.05, vel: 0.72, gate: 1.15, hum: { t: 9 } },
      bass: { inst: 'upright', vol: -5.5, reg: 'A1', mono: true, vel: 0.68, rev: 0.08, drive: 0.2, eq: [['pk', 700, 0.7, 5]] },
      two: { inst: 'pizz', vol: -1, pan: 0.38, rev: 0.26, vel: 0.62 },
      harp: { inst: 'harp', vol: -3, pan: 0.3, rev: 0.4, reg: ['B3', 'B4'], voices: 4, vel: 0.6, gate: 2 },
      clar: { inst: 'clarinet', vol: -9, pan: -0.35, rev: 0.5, mono: true, legato: true, glide: 90, vel: 0.6, push: 20, lp: 2600 },
      clock: { inst: 'school', vol: 1, pan: 0.6, rev: 0.4, vel: 0.55, hp: 700, lp: 5000 },
      snap: { inst: 'jazz', vol: -9, pan: 0.2, rev: 0.4, vel: 0.6 },
      beam: { inst: 'glass', vol: -15, rev: 0.4, att: 3, rel: 2, expr: 0.9 },
      brush: { inst: 'jazz', vol: -4, rev: 0.12, vel: 0.6, in: 0.3 },
      low: { inst: 'bassoon', vol: -9, pan: -0.3, rev: 0.2, mono: true, legato: true, vel: 0.6, in: 0.42, enter: 4 },
      feet: { inst: 'spicc', vol: -9, pan: 0.2, rev: 0.16, reg: ['F#3', 'F#4'], voices: 3, vel: 0.55, in: 0.55, enter: 4 },
      cold: { inst: 'trem', vol: -13, pan: -0.1, rev: 0.4, reg: ['D4', 'D5'], voices: 2, vel: 0.5, att: 0.4, rel: 0.6, in: 0.66, enter: 4 },
      heart: { inst: 'timp', vol: -7, rev: 0.25, reg: 'F2', vel: 0.6, in: 0.78, enter: 4 },
    },
    sections: {
      listen: { bars: 32, chords: 'listen', play: { gtr: 's1 fall air s3 fall air', two: 'o1 rise air o3 rise air', harp: 'look air up look3 air stars', bass: 'bs1 bx bh bs3 bx bh', clock: 'clock', cold: 'cold*8 coldX cold*12 coldX cold*4', heart: 'heart' } },
      walk: { bars: 24, chords: 'walk', play: { gtr: 'l1 fall l2 l3 fall air', two: 'r1 rise r2 r3 rise air', harp: 'g1 air g2 g3 air up', bass: 'b1 bx b2 b3 bx bh', clar: 'h1 air h2 h3 air*2', clock: 'clock', brush: 'brush', low: 'sigh1 sighX sigh2 sigh3 sighX ~*4', feet: 'feet', cold: 'cold*4 coldX cold*8 coldX cold*4', heart: 'heart' } },
      door: { bars: 16, chords: 'door', play: { clar: 'door', harp: 'moon rise', gtr: '~*12 fall', bass: 'bd bx', clock: 'clock', cold: 'cold*12 coldX', heart: 'heart' }, vol: { clar: 7 } },
      two: { bars: 24, chords: 'walk', play: { gtr: 'y1 fall y2 y3 fall air', two: 'm1 rise m2 m3 rise mt', harp: 'air air g2 g3 air air', bass: 'c1 bx c2 c3 bx bh', clock: 'clock', brush: 'brush', low: 'sigh1 sighX sigh2 sigh3 sighX ~*4', feet: 'feet', cold: 'cold*4 coldX cold*8 coldX cold*4', heart: 'heart' }, vol: { two: 3 } },
      flash: { bars: 8, chords: 'flash', play: { gtr: 'freeze', bass: 'B2 . . | . | . | . | . | . | . | .', beam: 'beam', clock: 'clock' }, auto: { beam: { pan: [-0.95, 0.95] } } },
      turned: { bars: 24, chords: 'turned', play: { gtr: 'u1 rise u2 l3 fall air', two: 'q1 fall q2 r3 rise air', harp: 'g1 air g2 g3 air stars', bass: 'bu1 bx bu2 b3 bx bh', clock: 'clock', brush: 'brush', feet: 'feet', cold: 'cold*4 coldX cold*8 coldX cold*4', heart: 'heart' } },
      pipes: { bars: 24, chords: 'walk', play: { gtr: 'p1 fall p2 p3 fall air', two: 'd1 rise d2 d3 rise dt', bass: 'v1 bx v2 v3 bx bh', clar: 'h1 air h2 h3 air*2', clock: 'clock', low: 'sigh1 sighX sigh2 sigh3 sighX ~*4', feet: 'feet', cold: 'cold*4 coldX cold*8 coldX cold*4', heart: 'heart' } },
      all: { bars: 24, chords: 'walk', play: { gtr: 'l1 fall l2 l3 fall air', two: 'r1 rise r2 r3 rise air', harp: 'g1 rise g2 g3 rise up', bass: 'w1 bx w2 w3 bx wh', clar: 'k1 air k23 air*2', clock: 'clock', snap: '~*4 snap ~*8 snap ~*4', brush: 'brush', low: 'sigh1 sighX sigh2 sigh3 sighX ~*4', feet: 'feet', cold: 'cold*4 coldX cold*8 coldX cold*4', heart: 'heart' }, vol: { clar: 2 } },
    },
    form: 'listen walk door two flash turned pipes all', loop: 'listen', starts: 'listen walk two turned pipes all', voice: 'gtr clar',
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
