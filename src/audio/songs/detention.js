/* DETENTION — "I Will Not Do It Again". E minor, 132, everything in triplets. A work song for people who write lines.
 *
 * The tune is the sentence on the blackboard, one note for every syllable, and nobody lets him finish it:
 *   he      I will NOT do it a-GAIN              B D  G  F# E D  B          the way it should be
 *   they    oh YES you WILL                      G  A  Bb  B                up the back stairs
 *   he      I will  x  do it a-GAIN              B D  -  G F D  B flat      the same sentence. NOT is missing, and a locker slams where it was
 *   they    oh NO you WON'T                      C  B  Bb  A                and down again
 *   he      I will NOT do it a-GAIN and a-GAIN and a-GAIN and a-GAIN ...    a half step higher every time, until it is one too many
 * The first time it ends on F: the ruler comes down, and the room hums the oldest tune there is (nyah nyah, nyah nyah, nyah nyah).
 * The second time he gets past the F and up a whole octave, and out comes the chorus: I WILL (x) do it again and again and again.
 * Each line of it jumps a step higher at the end: G, A, B flat, B.
 * Round two, when they have half their health left and get worse: the F again, the one too many, and this time no ruler comes. It stays, and from
 * there it climbs on, and the chorus is a half step higher, F, and after that another one, F sharp. Then they are caught, and it starts all over.
 * Talking is not allowed, so they hum. The more happens on the page, the more mouths open: hum, shout, everybody.
 * In round two the teacher calls the roll: eight names, seven answers, everybody on his own instrument. The eighth is Moe.
 * The pencils write the sentence from the first bar to the last (sent).
 *   0.0  harmonica, humming, bassoon, bass, pencils, feet      0.15 guitar on the upbeats     0.28 kit
 *   0.4  the gang shouts, honky-tonk      0.5 growl      0.58 trombone      0.64 power chords      0.74 lead guitar, train beat
 * Round one: intro 2 | A 8 | A2 8 | C 8 | window 8 | A3 8 | C4 8, back to A (48 bars).  Round two: up 4 | C2 8 | roll 8 | C3 8 | caught 4, back to up (32 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], pc = (s) => PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
  /* the same bars a few half steps higher: notes, and chords */
  const raise = (n, s) => s.replace(/([A-G][#b]?)(\d)/g, (_, p, o) => { const m = pc(p) + 12 * o + n; return N[(m + 12) % 12] + Math.floor(m / 12); });
  const lift = (n, s) => s.replace(/[A-G][#b]?/g, (p) => N[(pc(p) + n + 12) % 12]);

  /* one word, a half step higher every time */
  const again = "[B4! B4? B4?'] [C5! C5? C5?'] | [C#5! C#5? C#5?'] [D5! D5? D5?'] [D#5! D#5? D#5?'] [E5! E5? E5?'] | [F5! F5? F5?'] [F#5! F#5? F#5?'] [G5! G5? G5?'] [G#5! G#5? G#5?'] | [A5! A5 A5'] [A#5! A#5 A#5']";
  const chorus = 'Em | G | Em | A | Em | C7 | B7', sing = ". [E5 D5 B4'] [Bb4 B4 D5'] [E5 D5 E5'] | G5! - . [B4 - D5'] | . [E5 D5 B4'] [Bb4 B4 D5'] [E5 D5 E5'] | A5! - . [B4 - D5'] | . [E5 D5 B4'] [Bb4 B4 D5'] [E5 D5 E5'] | Bb5! - - [G5 - Bb5'] | B5! - [A5 G5 E5'] [F#5 - D#5']";

  const all = "G5 [F#5 E5 D5'] B4 - | . . . [B4 - D5'] | . [G5 F5 D5'] Bb4 - | . . . [B4 - D5'] | G5 [F#5 E5 D5'] " + again + " B5! [B4 - D5']";

  /* what the band has to say about a score: "a-GAIN", and "again and aGAIN" with the end of the title tune in it (5 b5 4 b3 1), in the voice of whoever sits there.
     And when a line of theirs bites: guess what they sing */
  const says = (inst, reg = 'E4', vol = 0, o = {}) => { const me = Object.assign({ reg, mono: 1 }, o); return {
    score: { q: 3, len: 1, play: [['honky', 'x3:6 x4:7 x5:9', -5, { reg: ['G4', 'A5'] }], [inst, '. . 8:8', -7 + vol, me]] },
    combo: { q: 3, len: 2, play: [[inst, '[5:9 b5:7 4:7] [3:8 R:9 -]', -4 + vol, me], ['honky', '[x3 x4 x5] x6!', -6, { reg: ['G4', 'A5'] }], ['chant', ". x'!", -6, { reg: ['E3', 'E4'], voices: 3 }], ['orch', '[d d d] D!', -5]] },
    ouch: { q: 3, len: 2, play: [['kazoo', "[7' 7' 5'] [8' 7' 5]", -6, { reg: 'E4', mono: 1 }]] }, ouch2: { q: 3, len: 2, play: [['kazoo', "[. . 7'] [5' . 5'<]", -6, { reg: 'E4', mono: 1 }]] },
  }; };

  /* the chorus. What changes is the key, when the train starts, and whether the ruler ends it */
  const refrain = (tune, chords, train, stop, vol = 0) => ({ bars: 8, chords, auto: { all: { vol: [vol, vol] } }, play: { lead: tune, hum: tune, high: tune, low: 'yesC*3 ~*2', mm: 'yesC*3 ~*2', crew: 'YESC*3 ~*2', bone: 'yesC*3 ~*2',
    bass: 'bC*2 bC6', tic: 'bC*2 bC6', growl: 'bC*2 bC6', chank: 'chankC', honky: 'honk', power: 'ring', desk: 'sentX sent sentX sent sentX sent*3', feet: 'stepX step4 stepX step4 stepX step4*' + (stop ? '2 crackX' : 3), clap: 'clapC*3 clapT*2',
    kit: { 0: 'kC&crash kC*6 ' + (stop ? 'kStop' : 'kEnd'), [train]: 'kTrain&crash kTrain*6 ' + (stop ? 'kStop' : 'kEnd') } } });

  const song = (BT.Songs.detention = {
    name: 'I Will Not Do It Again', bpm: 132, beats: 4, key: 'E minor', swing: 0.667, space: 'class', gain: 4,
    delay: { time: 0.667, fb: 0.2, lp: 2400, hp: 450 }, tone: [6500, 19000], lift: 'kit:c',
    chords: {
      vamp: 'Em',
      A: 'Em | % | C9 | B7 | Em@3 C/E | Em6 Em7 B/E Em | F7 . Em . | Em . B7 .',
      A2: 'Em | % | C9 | B7 | Em@3 C/E | Em6 Em7 B/E Em | F7 F#7 G7 G#7 | A7 A#7 B7 .',
      C: chorus + ' | Em . B7 .', C2: lift(1, chorus) + ' | Fm . B7 .', C3: lift(2, chorus) + ' | F#m',
      roll: 'Em | % | Am | Em | Em11 | C7 | B | B7b9',
      window: 'G | % | C6 | D7 | G/B | B7/D# | Em . Am . | B7',
      up: 'F7 | % | F7 F#7 G7 G#7 | A7 A#7 B7 C7', caught: 'C7 B7 A#7 A7 | G#7 G7 F#7 F7 | E7 D#7 D7 C#m7 | C7',
    },
    pat: {
      /* ---- he */
      will: ". | . . . [B4 - D5']",
      v1: "G5< [F#5 E5 D5'] B4 - | . . . [B4 - D5'] | . [G5 F5 D5'] Bb4~ - | . . . [B4 - D5'] | G5< [F#5 E5 D5'] " + again.split('| [F5')[0] + "| F5!> . . . | . . . [B4 - D5']",
      v2: "G5< [F#5 E5 D5'] B4 - | . . . [B4 - D5'] | . [G5 F5 D5'] Bb4~ [A4 - G4] | F#4 - . [B4 - D5'] | G5< [F#5 E5 D5'] " + again + " B5! [B4 - D5']",
      /* the third time they say it for him, he says what they used to say, and it is he who shouts NOT into the hole */
      v3: ". | [. . G5'] [A5 . Bb5'] B5~ . | G6'<! . . . | [. . C6'] [B5 . Bb5'] A5~ [B4 - D5'] | G5< [F#5 E5 D5'] " + again + " B5! [B4 - D5']",
      all, deep: raise(-12, all),
      c1: sing + ' | E5! - . .', c4: sing + " | E5! - . [B4 - D5']", c2: raise(1, sing).replace('.', 'C6!') + ' | F5! - . .', c3: raise(2, sing) + ' | F#5! - . .',
      /* and now the same F that stopped him the first time. Nobody stops him */
      more: 'F5!~ - - - | - - . . | ' + again.split('E5?\'] | ')[1] + " [B5! B5 B5'] [C6! C6 C6']",
      /* out of the window. For eight bars it is a Saturday, and somebody out there whistles the tune of the game (tune) */
      tune: "[B5 . G5?] [B5 . G5?] B5' [. . D6/] | - [C#6 . C6] [B5 . G5'] .",
      win: '. | . . . [D5 - G5] | C6~ - - [B5 A5 G5] | A5 - - [D5 - A5] | D6~ - [C6 - B5] [A5 - G5] | F#5 - - [D#5 - F#5] | G5 - [E5 - D5] C5 | B4 - . .',
      wake: ". . . [C#5 - E5']", pick: ". . . [B4 - D5']", PICK: ". . . [B3 - D4']",
      fall: "[C6 C6 C6'] [B5 B5 B5'] [A#5 A#5 A#5'] [A5 A5 A5'] | [G#5 . G#5'] [G5 . G5'] [F#5 . F#5'] [F5 . F5'] | E5' D#5' D5' C#5' | C5? . . .",
      /* ---- they, with their mouths shut and with their mouths open */
      yes: '. | [. . G3] [A3 . Bb3] B3 .', no: '. | [. . C4] [B3 . Bb3] A3 .', yesC: '. | [. . s0] [s2 . s3] s4 .',
      YES: '. | [. . G3+G4] [A3+A4 . Bb3+Bb4] B3+B4! .', NO: "x'! . . . | [. . C4+C5] [B3+B4 . Bb3+Bb4] A3+A4! .", YESC: "x'! . . . | [. . s0+s12] [s2+s14 . s3+s15] s4+s16! .",
      nyah: ". . [D5' . D5'] [B4' . E5'] | D5 B4 . .", NYAH: ". . [D4' . D4'] [B3' . E4'] | D4! B3 . .", hers: ". . [G4' . G4'] [E4' . A4'] | G4 E4~ . .", yesF: '. | [. . Ab3] [Bb3 . B3] C4 .', HEY: "x'! . . . | . | x' x' x' x' | x' x' x'! x'!",
      /* the roll is called. Eight names, seven answers */
      names: 'G4>! . . . | [G4 . E4] [G4 . E4] . . | A4> . . . | [G4 . G4] E4> . . | E4<~ . . . | [G4 . G4] [Bb4 . G4] . . | [F#4 . D#4] . . . | A4> . C5!> .',
      brick: '. . E2! E2!', ida: '. . [B4 D5 .] [. . B4]', ada: '. . [. . G5] [F#5 D5 .]', gwen: '. . A5! [E5 . A5]', grout: '. . [G3 - F#3] E3>', kyle: '. . [. . E2+A2+D3+G3+B3] -',
      nibbles: ". . [E6 G6 Bb6 C7 Bb6 G6] [E6 C6 E6 G6 Bb6 C7']", percy: '. [. B5 C#6] [D#6 E6 F#6] B6', moe: '. . B1~ -',
      /* ---- the floor under it */
      bI: 'E1! - - . | [E1 . G1] [A1 . Bb1] B1 .',
      b1: '[E1 - .] [. . B1] [E2 - .] [. . D2] | [E1 . G1] [A1 . Bb1] B1 . | [C2 - .] [. . G1] [C2 - .] [. . C2] | [B1 . C2] [B1 . Bb1] A1 . | [E1 - .] [. . B1] [E1 . E1] [E1 . E1] | [E1 . E1]*4 | F1! . E1 [. . E1] | [E1 . E1] [G1 . A1] B1 .',
      b2: '[E1 - .] [. . B1] [E2 - .] [. . D2] | [E1 . G1] [A1 . Bb1] B1 . | [C2 - .] [. . G1] [C2 - .] [. . C2] | [B1 . C2] [B1 . Bb1] A1 . | [E1 - .] [. . B1] [E1 . E1] [E1 . E1] | [E1 . E1]*4 | [R . R]*4 | [R . R]*4',
      bC: 'R! [. . R] [R . R] [5 . R] | R [. . R] [R . R] [R . 5v]', bC6: 'R! [. . R] [R . R] [5 . R] | R [. . R] [R . R] [R . nb] | R [. . R] [R . R] [5v . R] | R . R .',
      bR: 'R . . .', bW: 'R - 5 -', bX: 'R - . .', bF: '[R . R]*4 | [R . R]*4 | R R R R | R . . .', bU: 'R! - - - | . . . [. . R] | [R . R]*4 | [R . R]*4',
      /* ---- chords */
      chank: "[. . x']*4", four: "[x' . x'?]*4", chankS: "x'! . [. . x'] [. . x']", chankC: "x'! [. . x'] [. . x'] [. . x'] | [x' . x'] [. . x'] [. . x'] [. . x']", arp: '[x1 x2 x3] [x4 x3 x2] [x1 x2 x3] [x4 x3 x2]', arpE: '[x1 x2 x3] [x4 x3 x2] . .',
      honk: "x'! . [. x' x'?] [. x' x'?] | x' [. x' x'?] [. x' x'?] [. x' x'?]", padW: 'x | x | x | x | x | x | x@2 x@2 | x@2 . .', rise: 'x:3@3 x:4 | x:4 x:5 x:5 x:6', rise2: 'x:3@3 x:4 | x:4 x:4 x:5 x:5 | x:5 x:6 x:6 x:7 | x:7 x:8 x:9 .', riseU: 'x:7 - - - | . | x:5 x:6 x:6 x:7 | x:7 x:8 x:8 x:9', ring: 'R! - - . | R - - .', ringX: 'R! - - .', hitX: 'R! . . .', ringU: 'R! - - - | . | R! R! R! R! | R! R! R! R!', chankU: "x'! . . . | . | [x' . x'?]*4 | [x' . x'?]*4",
      /* ---- desks, feet, hands */
      sent: { p: 'X..ooox..o.x', t: '...x.....x..', k: 'x.....o.....' }, sentX: { L: 'X...........', p: '...ooox..o.x', t: '...x.....x..', k: '......o.....' }, scrib: { p: 'xooxooxooxoo', t: '...x.....x..', k: 'x.....x.....' }, slam: { p: 'o.....x..o.x', r: '...X........', k: '...X........' }, clock: { t: 'x..o..x..o..' }, back: { t: 'x..o........', r: '......X.....', k: '......X.....' }, door: { L: 'X...........|............' }, bang: { L: 'X...........|............|............|............', p: '............|............|xooxooxooxoo|xooxooxooxoo', t: '............|............|...x.....x..|...x.....x..' },
      run: { t: 'xxxxxxxxxxxx|x.xx.xx.xx.x|x..x..x..x..|x..o........', w: 'X...........|............|............|............' },
      step: { D: 'x...........', d: '......x.....' }, stepX: { D: 'X...........', d: '......x.....' }, step4: { D: 'x...........', d: '...x..x..x..' }, whip: { D: 'X...........', w: '...X........', d: '......x..x..' }, crack: { w: '......X.....' }, crackX: { D: 'X...........', w: '......X.....' }, stepU: { D: 'X...........|............|x...........|x...........', b: 'X...........|............|............|............', d: '............|............|...x..x..x..|...x..x..x..' },
      huh: { D: '......X..X..', b: '......X.....' }, drum: { s: '......xxxX..' },
      kV: { k: 'x.....x.....|x.....x....x', x: '...x.....x..', h: 'x..xxxx..x.x' }, kV5: { k: 'x.....x.....|x.....x..x.x', s: '...X.....X..', h: 'x.xx.xx.xx.x' },
      kUp: { k: 'x.....x..x..|x..x..x..x..|x..x..x..x..|x..x..X.....', s: '...x.....x..|...x.....x..|x..x..x..x..|xxxxxxX..o.o', h: 'x.xx.xx.xx.x|x.xx.xx.xx.x|x.xx.xx.xx.x|............' }, kMore: { k: 'X...........|X..ooox..o.x|x..x..x..x..|x..x..x..x..', s: 'X...........|............|x..x..x..x..|xooxooxxxXXX', c: 'X...........|............|............|............', t3: '............|X..ooox..o.x|............|............', h: '............|............|x.xx.xx.xx.x|............' }, kSlam: { k: 'X.....x..x..|x.....x.....', s: '...X.....X..|...X..X..o.o', h: '......xx.xx.|x.xx.xx.xx.x' },
      kC: { k: 'x..x..x..x..', s: '...X.....X..', h: 'x.xx.xx.xx.x' }, kTrain: { k: 'x..x..x..x..', s: 'o.oX.oo.oX.o', r: 'x.xx.xx.xx.x' }, crash: { c: 'X...........' }, kDark: { k: 'x.....o.....', t3: 'o..o.oo..o.o' }, kRoll: { k: 'x.....x.....', t3: 'o.oo.ox..x..', s: '......ooxxxx' }, kSoft: { k: 'x.....x.....', x: '...x.....x..', h: 'o.oo.oo.oo.o' }, kEnd: { k: 'X.....X.....', s: '...X..X..o.o', c: 'X...........' }, kStop: { k: 'X.....X.....', s: '...X..X.....', c: 'X...........' }, kFall: { k: 'x..x..x..x..|x..x..x..x..|x..x..x..x..|x...........', s: '...X.....X..|...X.....X..|............|............', h: 'x.xx.xx.xx.x|x.xx.xx.xx.x|............|............' },
      clap: { l: '...x.....x..' }, clapT: { l: '...x.....x..', m: 'x.xx.xx.xx.x' }, clapC: { l: '...x.....x..|...x..x.....', m: 'x.xx.xx.xx.x' },
      mop: { b: '......x.....', p: '.........x..' }, bite: { s: '...........X' }, tweet: { w: '......X.....' },
    },
    tracks: {
      desk: { inst: 'school', vol: -4, pan: -0.32, rev: 0.1, vel: 0.72 },
      feet: { inst: 'orch', vol: -5, rev: 0.08, vel: 0.8 },
      bass: { inst: 'upright', vol: -10.5, reg: 'E1', mono: true, vel: 0.85, gate: 0.9, drive: 0.35, eq: [['pk', 750, 0.7, 6]] },
      tic: { inst: 'gtr', vol: -3, pan: 0.18, reg: 'E2', oct: 1, mono: true, vel: 0.8, gate: 0.55, rev: 0.05, eq: [['pk', 900, 0.8, 4]] },
      lead: { inst: 'harmonica', vol: -1.5, pan: 0.05, rev: 0.18, dly: 0.06, mono: true, legato: true, glide: 70, vel: 0.8, drive: 0.15, hp: 260, eq: [['pk', 3000, 0.7, -5.5], ['lp', 5200, 0.7]] },
      low: { inst: 'bassoon', vol: -1, pan: 0.28, rev: 0.12, reg: 'E3', mono: true, vel: 0.8 },
      mm: { inst: 'choiroo', vol: 1.5, pan: -0.2, rev: 0.16, reg: 'E3', mono: true, legato: true, glide: 60, vel: 0.7, out: 0.41 },
      hum: { inst: 'choiroo', vol: 0, pan: -0.24, rev: 0.22, mono: true, legato: true, glide: 60, vel: 0.65, hp: 220 },
      teach: { inst: 'mute', vol: -1, pan: 0.3, rev: 0.24, mono: true, glide: 90, vel: 0.8 },
      tuba: { inst: 'tuba', vol: -4, rev: 0.1, mono: true, vel: 0.9 },
      ida: { inst: 'oboe', vol: 0, pan: -0.6, rev: 0.16, mono: true, vel: 0.8 },
      ada: { inst: 'clarinet', vol: 1, pan: 0.6, rev: 0.16, mono: true, vel: 0.8 },
      whis: { inst: 'whistle', vol: -4, pan: 0.2, rev: 0.24, mono: true, vel: 0.8 },
      cello: { inst: 'cello', vol: 0, pan: -0.2, rev: 0.2, mono: true, glide: 160, vel: 0.75 },
      dist: { inst: 'dist', vol: -11, pan: 0.35, rev: 0.12, vel: 0.8, tune: -32, strum: 34, push: 40 },
      mbox: { inst: 'musicbox', vol: -5, pan: -0.35, rev: 0.24, vel: 0.75 },
      rec: { inst: 'recorder', vol: 0, pan: 0.3, rev: 0.16, mono: true, vel: 0.7 },
      sweep: { inst: 'jazz', vol: 5, pan: -0.3, rev: 0.14, vel: 0.8 },
      chank: { inst: 'gtr', vol: -4, pan: -0.42, rev: 0.08, reg: ['E3', 'B4'], voices: 3, vel: 0.7, in: 0.15 },
      oo: { inst: 'choiroo', vol: -9, rev: 0.3, reg: ['E3', 'B4'], voices: 3, vel: 0.5 },
      clap: { inst: 'perc', vol: -4, pan: 0.14, rev: 0.12, vel: 0.75, in: 0.18 },
      kit: { inst: 'rock', vol: -3, rev: 0.05, vel: 0.8, in: 0.28 },
      crew: { inst: 'chant', vol: -5.5, rev: 0.2, reg: ['E3', 'E4'], voices: 3, vel: 0.85, in: 0.4 },
      honky: { inst: 'honky', vol: -12, drive: 0.15, pan: 0.42, rev: 0.12, reg: ['G3', 'B4'], voices: 3, vel: 0.72, in: 0.42 },
      growl: { inst: 'growl', vol: -6, reg: 'E1', mono: true, vel: 0.85, hp: 170, in: 0.5 },
      bone: { inst: 'trombone', vol: -1, pan: -0.25, rev: 0.16, reg: 'E3', mono: true, glide: 90, vel: 0.85, in: 0.58 },
      power: { inst: 'power', vol: -7, reg: 'E1', mono: true, vel: 0.85, rev: 0.05, hp: 90, in: 0.64 },
      high: { inst: 'lead', vol: -8, pan: 0.15, rev: 0.16, dly: 0.1, harm: 1, vel: 0.85, in: 0.74 },
    },
    sections: {
      intro: { bars: 2, chords: 'vamp', play: { desk: ['sent', 'door'], feet: 'step', bass: 'bI', tic: 'bI', growl: 'bI', lead: 'will', low: 'yes', mm: 'yes', crew: 'YES', bone: 'yes', kit: 'kV' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-2, -1.5] } }, play: { lead: 'v1', low: 'yes no ~*4', mm: 'yes no ~*4', crew: 'YES NO ~*2 NYAH', bone: 'yes no ~*4', hum: '~*6 nyah', oo: '~*4 rise ~*2', bass: 'b1', tic: 'b1', growl: 'b1', chank: 'chank*5 four chankS chank', power: '~*2 ringX ~*3 hitX ~',
        desk: 'sent*2 sentX sent*2 scrib slam sent', feet: 'step*2 stepX step*3 whip step', clap: { 0: '~', 0.34: 'clap*6 ~ clap' }, kit: { 0: 'kV*3 kSlam', 0.55: 'kV5*3 kSlam' } } },
      A2: { bars: 8, chords: 'A2', auto: { all: { vol: [-1.5, 0] } }, play: { lead: 'v2', low: 'yes no ~*4', mm: 'yes no ~*4', crew: 'YES NO ~*4', bone: 'yes no ~*4', oo: '~*4 rise2', bass: 'b2', tic: 'b2', growl: 'b2', chank: 'chank*5 four*3', power: '~*2 ringX ~*5',
        desk: 'sent*2 sentX sent*2 scrib*3', feet: 'step*2 stepX step*2 step4*3', clap: { 0: '~*6 clap*2', 0.34: 'clap*8' }, kit: { 0: 'kV*2 kUp', 0.55: 'kV5*2 kUp' } } },
      C: refrain('c1', 'C', 0.8, true),
      window: { bars: 8, chords: 'window', vol: { whis: -4 }, auto: { all: { vol: [-2, -1] }, whis: { rev: [0.6, 0.6] } }, play: { whis: 'tune ~*6', lead: 'win', bass: 'bW*7 bX', tic: 'bW*7 bX', desk: 'clock*7 back', feet: '~*7 crack', chank: 'arp*7 arpE', oo: 'padW', kit: { 0: '~', 0.5: 'kSoft*7 ~' }, hum: '~*7 pick', low: '~*7 PICK', crew: '~*7 PICK', bone: '~*7 PICK' } },
      A3: { bars: 8, chords: 'A2', auto: { all: { vol: [-1, 0.5] } }, play: { lead: 'v3', hum: 'all', crew: 'deep', bone: 'deep', low: 'deep', oo: '~*4 rise2', bass: 'b2', tic: 'b2', growl: 'b2', chank: 'chank*5 four*3', power: '~*2 ringX ~*5',
        desk: 'sent*2 sentX sent*2 scrib*3', feet: 'step*2 stepX step*2 step4*3', clap: 'clapT*8', kit: { 0: 'kV*2 kUp', 0.5: 'kV5*2 kUp' } } },
      C4: refrain('c4', 'C', 0.7, false),
      /* round two. The first bar belongs to the roar */
      up: { bars: 4, chords: 'up', play: { lead: 'more', high: 'more', low: 'yesF ~*2', mm: 'yesF ~*2', bone: 'yesF ~*2', crew: 'HEY', oo: 'riseU', bass: 'bU', tic: 'bU', growl: 'bU', power: 'ringU', chank: 'chankU', desk: 'bang', feet: 'stepU', clap: '~*2 clap*2', kit: 'kMore' } },
      C2: refrain('c2', 'C2', 0.7, true),
      roll: { bars: 8, chords: 'roll', play: { lead: '~*7 wake', teach: 'names', tuba: 'brick ~*7', ida: '~ ida ~*6', ada: '~ ada ~*6', whis: '~*2 gwen ~*5', cello: '~*3 grout ~*4', dist: '~*4 kyle ~*3', mbox: '~*5 nibbles ~*2', rec: '~*6 percy ~', low: '~*7 moe',
        bass: 'bR', tic: 'bR', growl: 'bR', kit: { 0: '~', 0.5: 'kDark*7 kRoll' }, feet: 'huh ~ drum ~*5', sweep: '~*3 mop ~*4', desk: ['clock', '~*2 tweet ~*2 bite ~*2'] } },
      C3: refrain('c3', 'C3', 0.6, false, 0.8),
      caught: { bars: 4, chords: 'caught', auto: { all: { vol: [0.5, -2] } }, play: { lead: 'fall', bass: 'bF', tic: 'bF', growl: 'bF', desk: 'run', kit: 'kFall', chank: 'four*3 ~', teach: '~*2 hers' } },
    },
    form: 'intro A A2 C window A3 C4 up C2 roll C3 caught', rounds: 'intro:A up:up', loop: 'A', count: 'honky', voice: 'lead hum',
    sting: says('harmonica'),
  });

  /* ---- the eight who are always in there. Everybody sings the same song, with his own voice, his own feet and, if he can not help it, his own notes:
     tracks and patterns that are named here take the place of the ones above. like: { a: 'b' }: a plays what b plays in the song above, every: in all sections.
     A.music('detention', { flavour: 'gwen' }) */
  const mouth = (vol) => ({ inst: 'harmonica', vol, pan: 0.2, rev: 0.2, mono: true, legato: true, glide: 70, vel: 0.65, hp: 260, eq: [['pk', 3000, 0.7, -5], ['lp', 4500, 0.7]] }); // the tune where a small loudspeaker can hear it, behind everybody who plays it lower
  /* how they sing the chorus: the sisters in turns, Kyle only what he can reach, a sleeper in his dream */
  const ida = '. [E5 D5 B4] . [E5 D5 E5] | G5! - . [. . D5] | . . [Bb4 B4 D5] . | E5! - . [B4 - .] | . [E5 D5 B4] . [E5 D5 E5] | Bb5! - - [. . Bb5] | F#5! - [A5 G5 E5] .', ada = '. . [Bb4 B4 D5] . | D5! - . [B4 - .] | . [E5 D5 B4] . [E5 D5 E5] | A5! - . [. . D5] | . . [Bb4 B4 D5] . | G5! - - [G5 - .] | B5! - . [F#5 - D#5]';
  const riff = 'E4+B4! . [Bb4 B4 D5] [E5 D5 E5] | G5!~ - . [B4 - D5] | E4+B4! . . [E5 . E5] | A5!~ - . [. . D5] | E4+B4! [E5 D5 B4] [Bb4 B4 .] . | Bb5!~ - - [G5 - Bb5] | B5!~ - [A5 G5 E5] [F#5 - D#5]', doze = '. E5? Bb4? E5? | G5? - - . | . E5? Bb4? E5? | A5? - - . | . E5? Bb4? E5? | Bb5? - - . | B5? - F#5? D#5?';
  /* a music box can not hold a note, so it runs up and down in it */
  const fill = (s, l = 'B4 D5 F#5') => { const [a, b, c] = l.split(' '), run = `[${a} ${b}? ${c}? ${a}^? ${c}? ${b}?]`; return s + run + ' ' + run; }, spark = (s) => s.replace(/\[(\S+)! (\S+) (\S+)\]/g, '[$1! $2^ $3]');
  /* no scoops and no shakes: a music box can not, and Percy would not */
  const plain = (l) => Object.fromEntries(l.split(' ').map((n) => [n, song.pat[n].replace(/[<~>]/g, '')]));
  const who = {
    /* BRICK, repeating fifth grade. Slow. Trombones, a tuba, and four beats of which two are a wall: BOOM, ba-BOOM, fist on the desk */
    brick: { bpm: 104, like: { top: 'lead' }, sting: says('trombone', 'E3', 3),
      tracks: {
        lead: { inst: 'trombone', vol: 2.5, pan: -0.08, oct: -1, glide: 130, drive: 0, hp: 60, vel: 0.9, eq: [['pk', 320, 0.8, -2]] }, top: mouth(-1), bone: null,
        low: { inst: 'tuba', vol: 2, reg: 'E2', oct: -1 }, feet: { vol: -5.5 }, kit: { in: 0.4 },
      },
      pat: {
        moe: '. . B2~ -', v3: song.pat.v3.replace('G6', 'G5'),
        sent: { p: 'o..ooox..o.o', k: '.........X..' }, sentX: { L: 'X...........', p: '...ooox..o.o', k: '.........X..' }, scrib: { p: 'xooxooxooxoo', k: 'x.....x.....' },
        step: { D: 'X....ox.....', b: 'x...........' }, stepX: { D: 'X....ox.....', b: 'X...........' }, step4: { D: 'X.....X.....', d: '...x.....x..' },
        kV: { k: 'x....xx.....|x....xx.....', s: '.........X..', h: 'x..x..x..x..' }, kV5: { k: 'x....xx.....|x....xx....x', s: '.........X..|...o.....X..', o: 'x..x..x..x..' }, kC: { k: 'x....ox.....', s: '...X.....X..', o: 'x..x..x..x..' }, kTrain: { k: 'x....ox....x', s: '...X.....X..', z: 'x..x..x..x..' },
      } },
    /* IDA AND ADA. An oboe on the left begins every phrase and a clarinet on the right has the rest of it. Next time it is the other way round. They play a clapping game */
    twins: { bpm: 138, sting: says('clarinet', 'E4', 2),
      tracks: {
        lead: null, ida: { vol: 2, pan: -0.55 }, ada: { vol: 2.5, pan: 0.55 }, clap: { in: 0, pan: -0.55, vol: -4 }, cake: { inst: 'perc', vol: -3, pan: 0.55, rev: 0.12, vel: 0.7 }, desk: { pan: -0.6 }, desk2: { inst: 'school', vol: -4, pan: 0.6, rev: 0.1, vel: 0.72 },
      },
      every: { clap: 'patty', cake: 'cake', desk2: 'sent2' },
      pat: {
        patty: { l: 'x.....x.....|x.....x.x...' }, cake: { l: '...x.....x..|...x.....x.x' }, sent: { p: 'X...o.x..o..' }, sentX: { L: 'X...........', p: '....o.x..o..' }, sent2: { p: '...o.o..o..x', t: '...x.....x..' },
        i0: '. | . . . [B4 - .]', a0: '. | . . . [. . D5]',
        i1: 'G5 . B4 - | . . . [. . D5] | . . Bb4~ - | . . . [B4 - .] | G5 . [B4! B4? B4?] . | [C#5! C#5? C#5?] . [D#5! D#5? D#5?] . | F5!> . . . | . . . [. . D5]',
        a1: '. [F#5 E5 D5] G4 - | . . . [B4 - .] | . [G5 F5 D5] G4 - | . . . [. . D5] | . [F#5 E5 D5] . [C5! C5? C5?] | . [D5! D5? D5?] . [E5! E5? E5?] | C5!> . . . | . . . [B4 - .]',
        i2: '. [F#5 E5 D5] G4 - | . . . [B4 - .] | . [G5 F5 D5] G4 . | . . . [. . D5] | . [F#5 E5 D5] . [C5! C5? C5?] | . [D5! D5? D5?] . [E5! E5? E5?] | . [F#5! F#5? F#5?] . [G#5! G#5? G#5?] | . [A#5! A#5 A#5] F#5! [B4 - .]',
        a2: 'G5 . B4 - | . . . [. . D5] | . . Bb4~ [A4 - G4] | F#4 - . [B4 - .] | G5 . [B4! B4? B4?] . | [C#5! C#5? C#5?] . [D#5! D#5? D#5?] . | [F5! F5? F5?] . [G5! G5? G5?] . | [A5! A5 A5] . B5! [. . D5]',
        i3: '. | [. . G5] [A5 . .] B5~ . | G5! . . . | [. . C6] [B5 . .] A5~ [B4 - .] | G5 . [B4! B4? B4?] . | [C#5! C#5? C#5?] . [D#5! D#5? D#5?] . | [F5! F5? F5?] . [G5! G5? G5?] . | [A5! A5 A5] . B5! [B4 - .]',
        a3: '. | . [. . Bb5] G5~ . | E5! . . . | . [. . Bb5] F#5~ [. . D5] | . [F#5 E5 D5] . [C5! C5? C5?] | . [D5! D5? D5?] . [E5! E5? E5?] | . [F#5! F#5? F#5?] . [G#5! G#5? G#5?] | . [A#5! A#5 A#5] F#5! [. . D5]',
        iC: ida + ' | E5! - . .', aC: ada + ' | B4! - . .', iC4: ida + ' | E5! - . [B4 - .]', aC4: ada + ' | B4! - . [. . D5]', iC2: raise(1, ida).replace('.', 'C6!') + ' | F5! - . .', aC2: raise(1, ada).replace('.', 'Ab5!') + ' | C5! - . .', iC3: raise(2, ida) + ' | F#5! - . .', aC3: raise(2, ada) + ' | C#5! - . .',
        iU: 'F5!~ - - - | - - . . | [F5! F5? F5?] . [G5! G5? G5?] . | [A5! A5 A5] . [B5! B5 B5] .', aU: 'C5!~ - - - | - - . . | . [F#5! F#5? F#5?] . [G#5! G#5? G#5?] | . [A#5! A#5 A#5] . [C6! C6 C6]',
        iW: '. | . . . [D5 - .] | E5 - - . | F#5 - - [D5 - .] | D6~ - [C6 - B5] [A5 - G5] | F#5 - - [D#5 - .] | G5 - [E5 - D5] C5 | B4 - . .', aW: '. | . . . [. . G5] | C6~ - - [B5 A5 G5] | A5 - - [. . A5] | G5 - [E5 - D5] [C5 - B4] | D#5 - - [. . F#5] | E5 - [C5 - B4] A4 | F#4 - . .',
        iF: "[C6 C6 C6] . [A#5 A#5 A#5] . | [G#5 . G#5] . [F#5 . F#5] . | E5' . D5' . | C5? . . .", aF: ". [B5 B5 B5] . [A5 A5 A5] | . [G5 . G5] . [F5 . F5] | . D#5' . C#5' | G4? . . .",
        i9: '. . . [C#5 - .]', a9: '. . . [. . E5]',
      },
      play: { intro: { ida: 'i0', ada: 'a0' }, A: { ida: 'i1', ada: 'a1' }, A2: { ida: 'i2', ada: 'a2' }, C: { ida: 'iC', ada: 'aC' }, roll: { ida: '~ ida ~*5 i9', ada: '~ ada ~*5 a9', clap: null, cake: null, desk2: null }, C2: { ida: 'iC2', ada: 'aC2' }, window: { ida: 'iW', ada: 'aW', clap: null, cake: null, desk2: null }, A3: { ida: 'i3', ada: 'a3' }, C4: { ida: 'iC4', ada: 'aC4' }, up: { ida: 'iU', ada: 'aU' }, C3: { ida: 'iC3', ada: 'aC3' }, caught: { ida: 'iF', ada: 'aF' } } },
    /* GWEN, Hall Monitor. She whistles while she marches, and where he swallows the NOT she blows her whistle over it */
    gwen: { bpm: 120, like: { fife: 'lead' }, sting: says('whistle', 'E5', 1),
      tracks: {
        lead: { inst: 'whistle', vol: 2, pan: 0.05, drive: 0, hp: 300, eq: [], vel: 0.8, rev: 0.22, hum: { t: 4 } }, fife: { inst: 'flute', vol: -5, pan: 0.35, rev: 0.16, mono: true, vel: 0.8, harm: 1, in: 0.36 },
        bass: { inst: 'tuba', vol: -1, vel: 0.8, drive: 0, eq: [] }, chank: { inst: 'stab', vol: -7, vel: 0.55 }, kit: { inst: 'orch', vol: -2.5, in: 0.2 }, feet: { vol: -5 },
      },
      pat: {
        door: { w: 'X...........|............' }, sentX: { w: 'X...........', p: '...ooox..o.x', t: '...x.....x..' }, slam: { p: 'o.....x..o.x', w: '...X........', k: '...X........' },
        step: { b: 'x.....x.....', d: 'x..o..x..o..' }, stepX: { b: 'X.....x.....', d: 'x..o..x..o..' }, step4: { b: 'x.....x.....', d: 'x..x..x..x..' },
        kV: { s: 'X..o.oX..o.o|X..o.oXoorrr' }, kV5: { s: 'X.oX.oXooXoo|XooX.oXoorrr', c: '............|.........o..' }, kSlam: { s: 'X.....X..o.o|X..o.oXoorrr' }, kUp: { s: 'X..o.oX..o.o|XooXooXooXoo|XooXooXooXoo|rrrrrrX..o.o', t2: '............|......x..x..|x..x..x..x..|............' }, kMore: { s: 'X...........|X..ooox..o.x|XooXooXooXoo|rrrrrrrrrXXX', b: 'X...........|............|x..x..x..x..|x..x..x..x..', c: 'X...........|............|............|............' },
        kC: { s: 'XooX.oXoorrr', c: '...o.....o..' }, kTrain: { s: 'XooXooXooXrr', c: '...x.....x..' }, kEnd: { s: 'XooX..Xoorrr', c: 'X...........' }, kStop: { s: 'XooX..X.....', c: 'X...........' }, kFall: { s: 'XooXooXooXoo|XooX..XooX..|x..x..x..x..|o...........' }, kSoft: { s: 'o..,.o,..o..' },
      } },
    /* MR. GROUT. A cello that wants to go home, a singing saw, and a mop: there, and back */
    grout: { bpm: 98, gain: 5, like: { saw: 'lead' }, every: { sweep: 'mops' }, sting: says('cello', 'E3', 2),
      tracks: {
        lead: { inst: 'cello', vol: 2, pan: -0.05, oct: -1, glide: 170, drive: 0, hp: 90, eq: [['pk', 320, 0.8, -2.5]], vel: 0.82, push: 18, hum: { t: 14 }, expr: 0.35 }, saw: { inst: 'saw', vol: -3, pan: 0.25, rev: 0.34, mono: true, glide: 150, legato: true, push: 24 },
        sweep: { vol: 8, pan: -0.2 }, kit: { inst: 'jazz', vol: -2.5, in: 0.34 }, feet: { vol: -9 }, chank: { vol: -6 }, clap: { in: 0.5 },
      },
      pat: {
        mops: { b: 'X.....x.....', g: '.....o.....o' }, door: { k: 'X....x......|............', m: '...x.x.xx...|............' }, sent: { p: 'o..,,,o..,.o', f: '.........x..' }, sentX: { k: 'X..,........', p: '...,,,o..,.o', f: '.........x..' }, chank: ". [. . x'] . [. . x']",
        kV: { k: 'x.....o.....|x.....o..o..', x: '...x.....x..', h: 'x.ox.ox.ox.o' }, kV5: { k: 'x.....x..o..|x.....x....x', s: '...x.....x..', r: 'x..x.xx..x.x' }, kC: { k: 'x..x..x..x..', s: '...x.....x..', r: 'x.xx.xx.xx.x' }, kTrain: { k: 'x..x..x..x..', s: 'o.oX.oo.oX.o', r: 'x.xx.xx.xx.x' },
      } },
    /* KYLE. The guitar has been in the attic. He is late, he leaves out what he can not play, and the class helps. By the window, when he thinks nobody listens, he can */
    kyle: { bpm: 124, like: { top: 'lead' }, sting: says('dist', 'E3', -2, { tune: -27 }),
      tracks: {
        lead: { inst: 'dist', vol: -2, pan: -0.12, oct: -1, tune: -27, push: 26, hum: { t: 20, v: 0.12 }, legato: false, glide: 110, strum: 16, drive: 0, hp: 110, eq: [['pk', 2800, 0.9, -3]], vel: 0.85, rev: 0.1 }, top: mouth(-0.5),
        solo: { inst: 'lead', vol: -2, pan: -0.1, rev: 0.24, dly: 0.14, mono: true, glide: 90, vel: 0.85 }, chank: { vol: -6 }, power: { in: 0.3, tune: -14, vol: -9 }, growl: { in: 0.4 }, kit: { hum: { t: 11, v: 0.09 }, in: 0.24 }, high: { in: 0.8 },
      },
      pat: {
        k0: ". | [. E4' E4'] . [. . E4'] [B4 - D5]",
        k1: "G5< [F#5 E5 D5] B4 - | . . . [B4 - D5] | . [G5 F5 D5] [B4 Bb4/ -] - | . . [E4' . E4'] [B4 - D5] | G5< [F#5 E5 .] [. B4! B4?] [C5! C5? .] | [C#5! . C#5?] . [D#5! . .] [. . E5] | F5!> . . . | . [. E4' E4'] . [B4 - D5]",
        k2: "G5< [F#5 E5 D5] B4~ - | . . . [B4 - D5] | . [G5 F5 .] Bb4~ [A4 - G4] | F#4 - . [B4 - D5] | G5< . [B4! . B4?] [C5! . C5?] | [C#5! . C#5?] [D5! . D5?] [D#5! . D#5?] [E5! . E5?] | F5! F#5! G5! G#5! | A5! A#5! B5!~ [B4 - D5]",
        k3: ". | [. . G5] [A5 . Bb5] B5~ . | G5'! . . . | [. . C6] [B5 . Bb5] A5~ [B4 - D5] | G5< . [B4! . B4?] [C5! . C5?] | [C#5! . C#5?] [D5! . D5?] [D#5! . D#5?] [E5! . E5?] | F5! F#5! G5! G#5! | A5! A#5! B5!~ [B4 - D5]",
        kC1: riff + ' | E5!~ - . .', kC4: riff + ' | E5!~ - . [B4 - D5]', kC2: raise(1, riff) + ' | F5!~ - . .', kC3: raise(2, riff) + ' | F#5!~ - . .', kU: 'F4+C5!~ - - - | - - . . | F5! F#5! G5! G#5! | A5! A#5! B5! C6!', kF: "C5! B4! A#4! A4! | G#4! G4! F#4! F4! | E4' D#4' D4' C#4' | C4~ - . .",
      },
      play: { intro: { lead: 'k0' }, A: { lead: 'k1' }, A2: { lead: 'k2' }, C: { lead: 'kC1' }, roll: { lead: '~*7 wake' }, C2: { lead: 'kC2' }, window: { lead: '~*8', solo: 'win' }, A3: { lead: 'k3' }, C4: { lead: 'kC4' }, up: { lead: 'kU' }, C3: { lead: 'kC3' }, caught: { lead: 'kF' } } },
    /* MR. NIBBLES. A music box, a wheel that squeaks once in every round, small teeth, a room that goes aww. And under it something that growls */
    nibbles: { bpm: 152, count: 'musicbox', sting: says('musicbox', 'E5', 1, { mono: false }),
      tracks: {
        lead: { inst: 'musicbox', vol: -1, oct: 1, pan: -0.1, drive: 0, hp: 300, eq: [], legato: false, mono: false, vel: 0.8, rev: 0.2 }, tooth: { inst: 'xylo', vol: -5, pan: 0.3, rev: 0.12, vel: 0.75 }, aww: { inst: 'choiroo', vol: -1, pan: -0.24, rev: 0.24, mono: true, legato: true, glide: 60, vel: 0.65, hp: 220 }, wheel: { inst: 'whistle', vol: 3, pan: 0.5, rev: 0.2, vel: 0.7 },
        bass: { inst: 'pizz', vol: 0, reg: 'E2', oct: 1, vel: 0.85, drive: 0, eq: [] }, tic: null, grr: { inst: 'growl', vol: -9, reg: 'E1', mono: true, glide: 160, hp: 60 }, low: { vol: -3 }, feet: { vol: -7 }, chank: { inst: 'pizz', vol: -8 }, kit: { vol: -5, in: 0.42 }, desk: { vol: 1 },
      },
      every: { wheel: 'squeak' }, like: { tooth: 'lead', aww: 'lead' },
      pat: Object.assign(plain('v1 v2 v3 win'), {
        squeak: ". . . [. . C7'<] | .", door: { s: 'X..X........|............' }, sent: { q: 'xooxooxooxoo' }, sentX: { s: 'X...........', q: '...xooxooxoo' }, scrib: { q: 'xxxxxxxxxxxx', y: 'x..x..x..x..' }, slam: { s: 'X..X........', m: '...x.x......' }, step: { d: 'o.....o.....' }, stepX: { D: 'X...........' }, step4: { d: 'o..o..o..o..' },
        n1: fill('G5 [F#5 E5 D5] ') + ' | . . . [B4 - D5] | ' + fill('. [G5 F5 D5] ', 'Bb4 D5 G5') + ' | . . . [B4 - D5] | G5 [F#5 E5 D5] ' + spark(again.split('| [F5')[0]) + "| F5! . . . | . . . [B4 - D5]",
        n2: fill('G5 [F#5 E5 D5] ') + ' | . . . [B4 - D5] | ' + fill('. [G5 F5 D5] ', 'Bb4 D5 G5') + ' | . . . [B4 - D5] | G5 [F#5 E5 D5] ' + spark(again) + ' B5! [B4 - D5]',
        grrA: '. | . | R!~ - . . | . | . | . | R! . . . | .', grrA2: '. | . | R!~ - . . | . | . | . | . | .', grrC: 'R!~ - . . | .', grrU: 'R!~ - - - | - - . . | . | .', nU: fill('', 'F5 A5 C6') + ' ' + fill('', 'F5 A5 C6') + ' | . . . . | ' + spark(again.split("E5?'] | ")[1]) + " [B5! B5^ B5'] C6!",
      }),
      play: { A: { lead: 'n1', grr: 'grrA' }, A2: { lead: 'n2', grr: 'grrA2' }, C: { grr: 'grrC' }, C4: { grr: 'grrC' }, up: { lead: 'nU', grr: 'grrU' }, C2: { grr: 'grrC' }, C3: { grr: 'grrC' }, A3: { grr: 'grrA2', aww: null } } },
    /* PERCY. Not one mistake, not one hair out of place, and in every gap his arm is up: ooh, me, me */
    percy: { count: 'harpsi', sting: says('recorder', 'E4', 1),
      tracks: {
        lead: { inst: 'recorder', vol: 0, drive: 0, hp: 300, eq: [], rev: 0.16, hum: { t: 0, v: 0 }, glide: 20, legato: true, expr: 0 }, chank: { inst: 'harpsi', vol: -2.5, hum: { t: 0, v: 0 } }, neat: { inst: 'perc', vol: 1, pan: 0.4, rev: 0.12, vel: 0.6, hum: { t: 0, v: 0 } },
        bass: { inst: 'pizz', vol: 0, reg: 'E2', oct: 1, vel: 0.8, drive: 0, eq: [], hum: { t: 1 } }, tic: null, kit: { in: 0.42 }, desk: { hum: { t: 0 } },
      },
      every: { neat: 'neat' },
      pat: Object.assign(plain('v3 win more'), {
        neat: { x: 'x..x..x..x..', e: 'x...........|............' }, will: ". | [. . B5'] E6' E6' [B4 - D5']",
        v1: "G5 [F#5 E5 D5] B4 - | [. . B5'] E6' E6' [B4 - D5] | . [G5 F5 D5] Bb4 - | [. . B5'] D#6' D#6' [B4 - D5] | G5 [F#5 E5 D5] " + again.split('| [F5')[0] + "| F5! . . . | [. . B5'] E6' . [B4 - D5]",
        v2: "G5 [F#5 E5 D5] [B4 C5 B4] [C5 B4 -] | . [B4 D5 E5] [F#5 G5 -] [B4 - D5] | . [G5 F5 D5] [Bb4 C5 Bb4] [A4 - G4] | F#4 - . [B4 - D5] | G5 [F#5 E5 D5] " + again + ' B5! [B4 - D5]',
      }) },
    /* MOE, asleep since October. In round one (and under .3) there is a clock, somebody breathing, and a tune on tiptoe. He should be left like that.
       Round two is everything, and when the roll is called he answers. Round three is the other eye: the same step up, once more */
    moe: { form: 'intro A A2 C up C2 roll over C3 caught', rounds: 'intro:A up:up over:over', chords: { over: lift(1, song.chords.up), roll: song.chords.roll.replace('B7b9', 'B7') }, sections: { over: Object.assign({}, song.sections.up, { chords: 'over', play: Object.assign({}, song.sections.up.play, { lead: 'over', high: 'over', low: 'yesG ~*2', mm: 'yesG ~*2', bone: 'yesG ~*2' }) }) }, sting: says('lead', 'E4'),
      tracks: Object.assign(Object.fromEntries(Object.entries(song.tracks).map(([k, t]) => [k, { in: Math.max(0.3, t.in || 0) }])), {
        lead: { inst: 'lead', vol: 0, drive: 0, eq: [], hp: 120, glide: 90, dly: 0.12, in: 0.3 }, top: Object.assign(mouth(1), { in: 0.3 }), crew: { in: 0.3 }, bone: { in: 0.36, vol: 1 }, growl: { in: 0.3 }, power: { in: 0.4, vol: -5 }, honky: { in: 0.36 }, kit: { in: 0.3, vol: -1 }, feet: { in: 0.3, vol: -3 }, mm: { in: 0.3, out: 0.36 },
        lull: { inst: 'kalimba', vol: -3, pan: 0.12, rev: 0.26, vel: 0.5, out: 0.299 }, tick: { inst: 'school', vol: -7, pan: -0.3, rev: 0.16, vel: 0.6, out: 0.299 }, snore: { inst: 'bassoon', vol: -3, reg: 'Bb1', pan: 0.2, rev: 0.16, vel: 0.5, out: 0.299 }, puff: { inst: 'whistle', vol: -14, reg: 'E5', pan: 0.2, rev: 0.3, vel: 0.5, out: 0.299 }, toe: { inst: 'pizz', vol: -1, reg: 'E2', vel: 0.55, out: 0.299 },
      }),
      every: { tick: 'clock', snore: 'in', puff: 'out', toe: 'toes' }, like: { top: 'lead' },
      pat: {
        in: '. . R~:4 - | .', out: '. | 5>:3@3 .', toes: 'R . . . | . . R? .',
        z1: 'G5? - B4? - | . | . G5? Bb4? - | . | G5? - B4? C5? | C#5? D5? D#5? E5? | F5:6 . . . | .', z2: 'G5? - B4? - | . | . G5? Bb4? - | A4? F#4? . . | G5? - B4? C5? | C#5? D5? D#5? E5? | F5? F#5? G5? G#5? | A5? A#5? B5? .', zC: doze + ' | E5? - - .', over: raise(1, song.pat.more), yesG: raise(1, song.pat.yesF),
        names: song.pat.names.replace(/A4> \. C5!> \.$/, 'A4> . . .'), here: '. B5!~ - -', HERE: ". x'! . .", hereR: '. R! - -', thud: { D: '...X........', b: '...X........' },
        kV: { k: 'x..x..x..x..|x..x..x..x.x', s: '...X.....X..', h: 'x.xx.xx.xx.x' }, kV5: { k: 'x..x..x..x..|x..x..x..x.x', s: 'o.oX.oo.oX.o', o: 'x..x..x..x..' }, kC: { k: 'x..x..x..x..', s: '...X.....X..', o: 'x..x..x..x..' },
      },
      play: { A: { lull: 'z1' }, A2: { lull: 'z2' }, C: { lull: 'zC' }, roll: { lead: '~*7 here', top: '~*8', low: '~*8', crew: '~*7 HERE', power: '~*7 hereR', feet: 'huh ~ drum ~*4 thud' } } },
  };
  const as = (w) => {
    const o = Object.assign({}, song, w), T = (o.tracks = Object.assign({}, song.tracks)); for (const k in w.tracks) T[k] = w.tracks[k] && Object.assign({}, song.tracks[k], w.tracks[k]);
    o.pat = Object.assign({}, song.pat, w.pat); o.chords = Object.assign({}, song.chords, w.chords); o.sections = {}; const S = Object.assign({}, song.sections, w.sections);
    for (const n in S) { const q = S[n].play, p = Object.assign({}, q, w.every); for (const k in w.like) p[k] = q[w.like[k]]; Object.assign(p, w.play && w.play[n]); for (const k in p) if (!T[k]) delete p[k]; o.sections[n] = Object.assign({}, S[n], { play: p }); }
    for (const k in T) if (!T[k]) delete T[k]; return o;
  };
  song.flavour = { track: 'lead' }; for (const k in who) song.flavour[k] = () => as(who[k]);
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
