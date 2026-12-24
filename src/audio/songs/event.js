/* EVENT — "Connect the Dots". 104, very dry. Something is standing in the hallway and wants something.
 *
 * The tune is a question mark, drawn the way one draws it: up, round, over the top, down to a note that leans on nothing. Then the gap. Then the dot.
 *   Bb D F G   F D Bb A  . . .  Bb        G Bb D Eb   D Bb G F#  . . .  G        C Eb G A   G Eb C A  . . .  Bb   ...
 * Every question stops one half step short, and the dot is the missing note. It is never the same dot: a knock, a ruler, a stapler, somebody's candy, everything
 * there is on a desk. The odd idea: six questions have six dots, Bb G Bb G Bb D, and whoever connects them has drawn the tune of the game, with the strike on it.
 * One stanza is half a minute, as long as such a thing takes. There are five, in five keys and five coats, because there is always somebody else standing there:
 *   nurse    G minor   clarinet and bassoon two octaves apart, a tuba in slippers
 *   coat     E minor   a tango. A trumpet with something in its mouth, somebody has brought an accordion
 *   bones    C minor   a xylophone on tiptoe, everything short
 *   capsule  F# minor  in three, a music box: that one has been down there for fifty years
 *   closet   D minor   the tuba asks, and somebody very small answers
 * Which one you get depends on how often you have stood here today (starts).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  /* the same question in another key: every note and every chord n half steps up */
  const N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], P = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, at = (l, a) => P[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0);
  const move = (s, n) => s.replace(/([A-G])([#b]?)(\d)/g, (_, l, a, o) => { const m = at(l, a) + 12 * +o + n; return N[((m % 12) + 12) % 12] + Math.floor(m / 12); }), chords = (s, n) => s.replace(/(^|[\s/|])([A-G])([#b]?)/g, (_, b, l, a) => b + N[(at(l, a) + n + 24) % 12]);
  const G = 'Gm7 . F7/A . | Bb | Eb6 . D7/F# . | Gm | Cm7 . F7/A . | Bb | Cm6 . D7/F# . | Gm | Bb6 . F7/A . | Bb | Em7b5 . A7/C# . | D7 | Gm | Gm/F | Gm | ', // and then the door to whoever is next
    ask = ". Bb4 D5 F5 G5@5 F5 D5 Bb4 A4@2 . . | . | . G4 Bb4 D5 Eb5@5 D5 Bb4 G4 F#4@2 . . | . | . C5 Eb5 G5 A5@5 G5 Eb5 C5 A4@2 . . | . | . A4 C5 Eb5 G5@5 Eb5 C5 A4 F#4@2 . . | . | . D5 F5 A5 Bb5@5 A5 F5 D5 A4@2 . . | . | . E5 G5 Bb5 D6@5 Bb5 G5 E5 C#5@2 . . | . | .@14 D5/!@2 | -@4 C#5@2 C5@2 Bb4@2 G4'@2 .@4 | . | .",
    /* the dots, and then the line through them: X o X o X, hold, strike */
    dots = ".@8 Bb4'@2 .@6", dotg = ".@8 G4'@2 .@6", line = "Bb4'@2 G4'?@2 Bb4'@2 G4'?@2 Bb4'@2 .@4 D5!@2 | -@4 C#5'@2 C5'@2 Bb4'@2 G4'@2 .@4", all = `. | ${dots} | . | ${dotg} | . | ${dots} | . | ${dotg} | . | ${dots} | . | .@8 D5'!@2 .@6 | ${line} | . | .`,
    bass = "R'@4 .@4 R'@2 .@6 | .@8 R'@2 .@6 | R'@4 .@4 R'@2 .@6 | .@8 R'@2 .@6 | R'@4 .@4 R'@2 .@6 | .@8 R'@2 .@6 | R'@4 .@4 R'@2 .@6 | .@8 R'@2 .@6 | R'@4 .@4 R'@2 .@6 | .@8 R'@2 .@6 | R'@4 .@4 R'@2 .@6 | .@8 R'!@2 .@6 | R'@2 .@2 R'@2 .@2 R'@2 .@4 R!@2 | -@4 .@4 R'@2 .@6 | R'@4 5v'@4 R'@4 5v'@4 | R'@4 .@4 R'@2 .@6",
    three = 'Gm7 . F7/A | Bb | Eb6 . D7/F# | Gm | Cm7 . F7/A | Bb | Cm6 . D7/F# | Gm | Bb6 . F7/A | Bb | Em7b5 . A7/C# | D7 | Gm | % | Gm/F | ',
    ask3 = '. Bb4 D5 F5 G5@5 F5 D5 Bb4 | A4@3 .@9 | . G4 Bb4 D5 Eb5@5 D5 Bb4 G4 | F#4@3 .@9 | . C5 Eb5 G5 A5@5 G5 Eb5 C5 | A4@3 .@9 | . A4 C5 Eb5 G5@5 Eb5 C5 A4 | F#4@3 .@9 | . D5 F5 A5 Bb5@5 A5 F5 D5 | A4@3 .@9 | . E5 G5 Bb5 D6@5 Bb5 G5 E5 | C#5@3 .@9 | Bb4@2 G4?@2 Bb4@2 G4?@2 Bb4@2 .@2 | .@10 D5!@2 | -@4 C#5@2 C5@2 Bb4@2 G4@2 | .',
    line3 = 'Bb4@2 G4?@2 Bb4@2 G4?@2 Bb4@2 .@2 | .@10 D5@2 | -@4 C#5@2 C5@2 Bb4@2 G4@2 | .', all3 = `. | .@8 Bb4@4 | . | .@8 G4@4 | . | .@8 Bb4@4 | . | .@8 G4@4 | . | .@8 Bb4@4 | . | .@8 D5@4 | ${line3}`;
  /* which thing is which dot: one after the other, and all of them again on the line */
  const kit = (a) => { const o = {}; a.split('').forEach((v, i) => { const g = Array.from({ length: 16 }, () => '................'.split('')); (o[v] = o[v] || g); o[v][i * 2 + 1][8] = i > 4 ? 'X' : 'x'; o[v][12][i > 4 ? 14 : i * 2] = i > 4 ? 'X' : i % 2 ? 'o' : 'x'; if (!i) o[v][15][12] = 'o'; }); for (const v in o) o[v] = o[v].map((x) => x.join('')).join('|'); return o; };
  BT.Songs.event = {
    name: 'Connect the Dots', bpm: 104, beats: 4, key: 'G minor', swing: 0.53, swingUnit: 16, space: 'class', gain: 6,
    delay: { time: 0.75, fb: 0.18, lp: 2600, hp: 500 },
    chords: { nurse: G + 'B7', coat: chords(G, -3) + 'G7', bones: chords(G, 5) + 'C#7', capsule: chords(three, -1) + 'A7', closet: chords(G, -5) + 'D7' },
    pat: {
      ask, all, bass, askE: move(ask, -3), allE: move(all, -3), askC: move(ask, 5), allC: move(all, 5), ask3: move(ask3, -1), all3: move(all3, -1), askD: move(ask, -29), askDb: move(ask, 7), allD: move(all, -5),
      jabs: ". | . | . | . | . | . | . | . | . | . | . | . | x'@2 .@2 x'@2 .@2 x'@2 .@4 x!@2 | -@2 .@2 x'@2 .@2 x'@2 .@6 | . | .", oom: ".@4 x'@2 .@6 x'@2 .@2 | .", oomL: "x'@2 .@2 x'@2 .@2 x'@2 .@4 x!@2 | -@2 .@2 x'@2 .@2 x'@2 .@6 | .@2 x'@2 .@2 x'@2 .@2 x'@2 .@2 x'@2 | .@2 x'@2 .@2 x'@2 .@8",
      /* the tango does not wait for anybody */
      tango: "R@3 R' .@2 5'@2 R@2 .@2 5v'@2 .@2 | R@3 R' .@2 5'@2 R'@2 .@6", tangoL: "R'@2 .@2 R'@2 .@2 R'@2 .@4 R!@2 | -@4 .@2 5v'@2 R'@2 .@6 | R@3 R' .@2 5'@2 R@2 .@2 5v'@2 .@2 | R'@2 .@6 5v'@2 .@2 5v'@2 .@2", bando: "x'@2 .@2 .@2 x'@2 x'@2 .@2 x'@2 .@2 | x'@2 .@2 .@2 x'@2 .@8", bandoL: "x'@2 .@2 x'@2 .@2 x'@2 .@4 x!@2 | -@2 .@2 x'@2 .@2 x'@2 .@6 | x'@2 .@2 .@2 x'@2 x'@2 .@2 x'@2 .@2 | x'@2 .@14",
      /* bones: eighth notes on the toes */
      toes: "R'@2 5v'@2 R'@2 5v'@2 R'@2 5v'@2 R'@2 nb'@2 | R'@2 .@6 R'@2 .@6", toesL: "R'@2 .@2 R'@2 .@2 R'@2 .@4 R'!@2 | .@8 R'@2 .@6 | R'@2 5v'@2 R'@2 5v'@2 R'@2 5v'@2 R'@2 nb'@2 | R'@2 .@14", click: { x: 'x.o.x.o.x.o.x.o.|x.......x.......', b: 'x.......x.......|x...............' },
      harp: 'x1@2 x2@2 x3@2 x4@2 .@4 | .', deep: 'R@12 | .@12', peep: ". | . | . | . | . | . | . | . | . | . | . | . | . | . | .@4 D6'@2 .@2 D6'@2 .@6 | .@8 G6'@2 .@6",
    },
    tracks: {
      ask: { inst: 'clarinet', vol: 0, pan: -0.1, rev: 0.1, mono: true, legato: true, vel: 0.76, push: 6 },
      low: { inst: 'bassoon', vol: -3, oct: -2, pan: 0.14, rev: 0.1, mono: true, legato: true, vel: 0.76 },
      coat: { inst: 'mute', vol: 0, pan: 0.08, rev: 0.16, dly: 0.05, mono: true, legato: true, glide: 70, vel: 0.76, push: 10, eq: [['pk', 2600, 1, -2.5]] },
      xyl: { inst: 'xylo', vol: 1.5, pan: 0.2, rev: 0.1, vel: 0.8 },
      box: { inst: 'musicbox', vol: 0, pan: 0.05, rev: 0.4, dly: 0.12, vel: 0.7 },
      tub: { inst: 'tuba', vol: -3, reg: 'E2', rev: 0.06, mono: true, vel: 0.74, eq: [['pk', 420, 0.8, 5]] },
      bass: { inst: 'upright', vol: -3, reg: 'B1', rev: 0.04, mono: true, vel: 0.76, drive: 0.15, eq: [['pk', 700, 0.7, 4]] },
      squ: { inst: 'accordion', vol: -9, pan: -0.38, rev: 0.12, reg: ['B3', 'B4'], voices: 3, vel: 0.68 },
      dot: { inst: 'pizz', vol: -3, pan: 0.18, rev: 0.12, vel: 0.85, eq: [['hs', 2200, 0.7, 3]] },
      jab: { inst: 'pizz', vol: -4, pan: -0.34, rev: 0.12, reg: ['D4', 'E5'], voices: 2, vel: 0.66 },
      things: { inst: 'school', vol: -4, pan: 0.05, rev: 0.16, vel: 0.85 },
      feet: { inst: 'jazz', vol: -9, pan: -0.15, rev: 0.08, vel: 0.6 },
      harp: { inst: 'harp', vol: -5, pan: -0.3, rev: 0.36, reg: ['C#4', 'C#5'], voices: 4, vel: 0.6, gate: 2 },
      peep: { inst: 'flute', vol: -3, pan: 0.4, rev: 0.2, vel: 0.72 },
    },
    sections: {
      nurse: { bars: 16, chords: 'nurse', play: { ask: 'ask', low: 'ask', dot: 'all', things: kit('kpsbzL'), tub: 'bass', jab: 'oom*6 oomL' } },
      coat: { bars: 16, chords: 'coat', play: { coat: 'askE', dot: 'allE', things: kit('cynrew'), bass: 'tango*6 tangoL', squ: 'bando*6 bandoL' } },
      bones: { bars: 16, chords: 'bones', play: { xyl: 'askC', low: 'askC', dot: 'allC', things: kit('mqtfkB'), bass: 'toes*6 toesL', feet: 'click*6 ~*2 click' } },
      capsule: { bars: 16, beats: 3, bpm: 96, chords: 'capsule', play: { box: 'ask3', dot: 'all3', harp: 'harp*6 ~*2 harp', bass: 'deep*6 ~*2 deep' } },
      closet: { bars: 16, chords: 'closet', vol: { low: 2.5 }, play: { tub: 'askD', low: 'askDb', peep: 'allD&peep', dot: 'allD', things: kit('ysLbrB'), jab: 'oom*6 oomL' } },
    },
    form: 'nurse coat bones capsule closet', loop: 'nurse', starts: 'nurse coat bones capsule closet', voice: 'ask coat xyl box',
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
