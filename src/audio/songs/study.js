/* STUDY — "Just Resting My Eyes". Study Hall, four songs in one file: study, study2, study3, study4, one for every period, so that it is always the tune you
 * have been hearing all morning that nods off.
 *
 * awake (he is still listening) | nod (later, lower, less of it) | jolt (his forehead meets the desk: "I was listening!") | sink | dream, for ever.
 * That is half a minute, and it gets slower all the way, until the clock on the wall ticks once a second, as clocks do.
 * The odd idea is the dream. In every one of the four periods there is something that does not work out, for as long as the period lasts. Asleep it works out:
 *   1  roll call. The last name never gets an answer. In the dream everybody is here, one more voice every time.
 *   2  "Is it lunch yet?" No. In the dream the trombone says yes.
 *   3  the heavy shoes behind you. In the dream they walk away, and what you were humming under your breath is allowed to be the whole tune of the game, strike and all.
 *   4  somebody down the hall practises Fur Elise and gets stuck on E D# E D#, where they all get stuck. In the dream it goes on.
 * Intensity is how far your eyes are open. .2: as told above. Under .1 only the music box is left, and somebody breathing. From .45 on he sits up and writes.
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  /* what all four have in common: a clock, a pencil, a music box, somebody breathing, somebody snoring */
  const tracks = {
    clock: { inst: 'school', vol: -4, pan: 0.55, rev: 0.35, vel: 0.55, hp: 700, lp: 5000 },
    desk: { inst: 'school', vol: -5, pan: -0.3, rev: 0.12, vel: 0.62 },
    bass: { inst: 'upright', vol: -5, reg: 'F1', mono: true, vel: 0.62, rev: 0.06, drive: 0.15, eq: [['pk', 700, 0.7, 4]] },
    box: { inst: 'musicbox', vol: -4, pan: 0.12, rev: 0.45, dly: 0.12, vel: 0.62, hum: { t: 10 } },
    oo: { inst: 'choiroo', vol: -9, pan: -0.1, rev: 0.5, mono: true, legato: true, glide: 120, vel: 0.6, hp: 220 },
    air: { inst: 'pad', vol: -13.5, rev: 0.4, reg: ['D4', 'D5'], voices: 2, att: 1.3, rel: 1.5, expr: 0.7, hp: 200 },
    snore: { inst: 'bassoon', vol: -13, pan: 0.65, rev: 0.4, mono: true, legato: true, glide: 500, vel: 0.62, trem: { rate: 24, depth: 0.85 } },
    phew: { inst: 'whistle', vol: -24, pan: 0.65, rev: 0.5, mono: true, vel: 0.5 },
  };
  const pat = {
    tick: { q: 'x...x...', p: '..x...x.' }, hold: 'x@5 .@3', write: { p: 'x.oxo.xo|x.ox.xoo', c: '........|......o.' },
    snore: '[. F2]@2 C3/@3 .@3 | . | . | .', phew: '.@4 [. C6>@3]@4 | . | . | .', bump: { k: 'X.......', p: '..xxxxx.' },
  };
  /* a part for open eyes only, and what is there instead when they are shut */
  const shut = (closed, open) => ({ 0: closed, 0.1: open });
  const song = (o) => Object.assign({ name: 'Just Resting My Eyes', beats: 4, space: 'class', gain: 12, delay: { time: 1.5, fb: 0.3, lp: 2600, hp: 500 }, form: 'awake nod jolt sink dream', loop: 'dream', voice: 'lead box oo' }, o, { tracks: Object.assign({}, tracks, o.tracks), pat: Object.assign({}, pat, o.pat) });

  /* ---- first period: "Here". C minor, and E flat major with your eyes shut */
  BT.Songs.study = song({
    bpm: 92, key: 'C minor', swing: 0.63,
    chords: { awake: 'Cm7 | % | Fm9 | %', nod: 'Ab9 | G7b9', jolt: 'Cm7', sink: 'Fm9 | Bb13', dream: 'Ebmaj7 | % | Abmaj7 | % | Ebmaj7/G | Cm7 | Fm9 . Bb13 . | Eb6 | Ebmaj7 | Cm7 | Fm9 | Bb13 | Gm7 | C7b9 | Fm9 . Bb13 . | Eb6' },
    pat: {
      call: '. . G4 C5/ - - - . | . | . . Ab4 Eb5/ - - - . | .', here: ". | . . Eb5' . . . . . | . | . . . . F5' . . .", box1: '. . G4 C5 - - - . | . . Eb5 . . . . . | . . Ab4 Eb5 - - - . | . . F5 . . . . .',
      callN: '. . Ab4 Gb5/~ - - - - | - - - . . . . .', hereN: '. | . . . . . . Eb5?> -', hereJ: "Eb5'! . Eb5'! . Eb5'! . . .",
      hum: 'Eb5 C5? Eb5 C5? Eb5 - - - | - . . . . . . .',
      stairs: "C2 - Eb2' . F2' Gb2 G2 . | . | F2 - Ab2' . Bb2' B2 C3 . | .", stairsN: 'Ab1 - - - - - . . | G1? - - - - - . .', stairsS: 'F2 - - - - - . . | Bb1 - - - - - . .',
      /* everybody is here: one, two, three */
      all: '. . Bb4 Eb5 - - - . | . . G5 . . . . . | . . C5 G5 - - - . | . . Ab5 . C6 . . . | . . Bb4 G5 - - - . | . . Eb5 . G5 . Bb5 . | . . C5 Ab5 - G5 F5 - | Eb5 - - - . . . .',
      yawn: 'G5/ - - - F5 Eb5 D5 Eb5 | Bb4 - - - - . . . | Ab5/ - - - G5 F5 E5 F5 | D5 - - - - . . . | Bb5/ - - - A5 G5 F#5 G5 | Db5 - - . E5 - G5 - | Ab5 - G5 F5 D5 - F5 - | Eb5 - - - . . . .',
      drops: '. | . . . . . . x4 x5 | . | . . . . . . x5 x4 | . | . . . . . . x4 x6 | . | . . x4 x5 x6 . . .', low: 'R - - - - - . . | . . . . 5v - . .',
    },
    tracks: { lead: { inst: 'mute', vol: -4, pan: 0.12, rev: 0.26, mono: true, legato: true, glide: 160, vel: 0.66, push: 10, lp: 3000, in: 0.1 }, mar: { inst: 'marimba', vol: -3, pan: 0.24, rev: 0.2, vel: 0.62, in: 0.1 } },
    sections: {
      awake: { bars: 4, bpm: 92, chords: 'awake', play: { lead: 'call', mar: 'here', bass: 'stairs', desk: { p: 'x.oo..x.|..o.....|x..o....|........' }, clock: 'tick', box: shut('box1', '~*4'), air: shut('hold', '~*4') } },
      nod: { bars: 2, bpm: 74, chords: 'nod', play: { lead: 'callN', mar: 'hereN', bass: 'stairsN', clock: 'tick', air: 'hold' } },
      jolt: { bars: 1, bpm: 92, chords: 'jolt', play: { desk: 'bump', mar: 'hereJ', bass: "C2'! . . . . . . .", clock: 'tick' } },
      sink: { bars: 2, bpm: 62, chords: 'sink', play: { oo: 'hum', bass: 'stairsS', air: 'hold', clock: 'tick' } },
      dream: { bars: 16, bpm: 60, chords: 'dream', vol: { bass: -7, box: 1 }, play: { box: 'all drops', oo: '~*8 yawn', bass: 'low', air: 'hold', clock: 'tick', snore: '~*3 snore snore snore ~', phew: '~*3 phew phew phew ~', desk: { 0: '~*16', 0.45: 'write' } } },
    },
  });

  /* ---- second period: "Is It Lunch Yet". F major with blue notes, and without them */
  BT.Songs.study2 = song({
    bpm: 104, key: 'F major', swing: 0.56, swingUnit: 16,
    chords: { awake: 'F9', nod: 'F9 | F7', jolt: 'F7', sink: 'Gm9 | C13sus', dream: 'Fmaj9 | Dm9 | Bbmaj7 | C13sus . C9 . | Fmaj9/A | Bb6 | Gm9 . C9 . | F6/9 | Dm9 | Am7 | Bbmaj7 | F/A . Dm7 . | Gm9 | C13sus | F6/9 | %' },
    pat: {
      ask: '.@14 C5 D5 | [Ab5 A5@5]@3 F5@2 Ab5? .@10 | .@14 C5 D5 | [Ab5 A5@5]@3 F5@2 Ab5? .@10', no: '. | .@8 F3@2 .@6 | . | .@10 F3@2 .@4', box2: '.@14 C5 D5 | A5@3 F5@3 A5 .@9 | .@14 C5 D5 | A5@3 F5@3 A5 .@9',
      askN: '.@12 C5@2 D5@2 | A5@5 F5@4 Ab5?>@5 .@2', noN: '. | .@13 F3?>@3', hop: ".@10 C5'@2 D5'@2 A5'!@2",
      riff: "R@3 5' . . 7' . . . 5' . 7' . R^' . | R@3 .@13", riffN: 'R@5 .@11 | R?@5 .@11', low: 'R@6 .@2 | .@4 5v@3 .',
      belly: '.@2 A2 C3/~@4 G2/~@5 .@4', mm: 'D5@6 .@2 | C5@4 . . . [C5? D5?]',
      /* the same question, and it answers itself */
      yet: 'A5@3 F5@3 C5 D5 | A5@3 F5@3 C5 D5 | A5@2 D5 F5 Bb5@2 D5 F5 | C6@5 .@3 | .@6 C5 D5 | Bb5@3 G5@3 D5 E5 | F5@2 A5@2 G5@2 E5@2 | F5@4 .@4 | . | . | . | . | .@6 A4 Bb4 | D5@3 Bb4@3 C5 D5 | A5@5 .@3 | .',
      /* ye-es. It is the first thing he has said all day that takes longer than a cough */
      yes: '. | . | . | .@4 G3@2 C4/@2 | A3@6 .@2 | . | . | .@4 G3@2 C4/@2 | A3@6 .@2 | . | . | . | . | . | .@2 F3@2 C4/@4 | A3@5 .@3',
      sing: 'F5@3 A5 C6@3 A5 | . G5 E5@4 .@2 | D5@3 F5 Bb5@3 A5 | . C5 F5@4 .@2 | Bb4@3 D5 G5@3 Bb5 | . A5 G5@4 .@2 | F5@6 .@2 | .',
      /* and the clock agrees: twelve */
      noon: '. | . | . | . | x4 . x5 . x4 . x5 . | x4 . x5 . x4 . x5 . | x4 . x5 . x4 . x5 . | x6 . . . . . . .',
    },
    tracks: { lead: { inst: 'organ', vol: -4, pan: -0.06, rev: 0.2, mono: true, legato: true, glide: 60, vel: 0.62, trem: { rate: 5.6, depth: 0.3 }, chorus: 0.5, in: 0.1 }, tell: { inst: 'trombone', vol: -4, pan: 0.14, rev: 0.16, mono: true, legato: true, glide: 260, vel: 0.62 }, belly: { inst: 'bassoon', vol: -4, rev: 0.14, mono: true, legato: true, glide: 190, vel: 0.8, trem: { rate: 23, depth: 0.9 } }, bell: { inst: 'celesta', vol: -13, pan: 0.45, rev: 0.4, reg: ['C5', 'C6'], voices: 3, vel: 0.55 } },
    sections: {
      awake: { bars: 4, bpm: 104, chords: 'awake', play: { lead: 'ask', tell: 'no', bass: 'riff', clock: 'tick', desk: { p: 'x..o..x.o..o....|................' }, box: shut('box2', '~*4'), air: shut('hold', '~*4') } },
      nod: { bars: 2, bpm: 80, chords: 'nod', play: { lead: 'askN', tell: 'noN', bass: 'riffN', clock: 'tick', air: 'hold' } },
      jolt: { bars: 1, bpm: 96, chords: 'jolt', play: { belly: 'belly', lead: 'hop', bass: "R'@2 .@14", clock: 'tick', desk: { p: '..........xxxxx.' } } },
      sink: { bars: 2, bpm: 62, chords: 'sink', play: { oo: 'mm', bass: 'R@6 .@2 | R@4 .@4', air: 'hold', clock: 'tick' } },
      dream: { bars: 16, bpm: 60, chords: 'dream', vol: { bass: -7, box: 1, tell: -5 }, play: { box: 'yet', tell: 'yes', oo: '~*8 sing', bell: '~*8 noon', bass: 'low', air: 'hold', clock: 'tick', snore: '~*3 snore snore snore ~', phew: '~*3 phew phew phew ~', desk: { 0: '~*16', 0.45: 'write' } } },
    },
  });

  /* ---- third period: "Right Behind You". B flat minor, and D flat major when he has gone */
  BT.Songs.study3 = song({
    bpm: 88, key: 'Bb minor', swing: 0.62,
    chords: { awake: 'Bbm6@3 Bbdim7 | . Bbm6@3 | Ebm6@3 Ebdim7 | . Ebm6@3', nod: 'Gb7 | F7', jolt: 'Bbm6', sink: 'Ebm9 | Ab13', dream: 'Db | % | Gb6 | Ab7 | Db | Gbmaj7 | Eb9 . Ab7 . | Db6 | Gb | Gb6 | Fm7 | Bb7 | Ebm7 . Ab7 . | Ab9 | Db6 | Ab7sus' },
    pat: {
      ask: "F4 - - Db4 F4 Db4 E4< - | - . . . . . [E4 F4'@2] . | Bb4 - - Gb4 Bb4 Gb4 A4< - | - . . . . . . .", high: 'F5 - - Db5 F5 Db5 E5< - | - . . . . . . . | Bb5 - - Gb5 Bb5 Gb5 A5< - | - . . . . . . .', box3: 'F5 - - Db5 F5 Db5 E5 - | F5 . . . . . . . | Bb5 - - Gb5 Bb5 Gb5 A5 - | Bb5 . . . . . . .',
      askN: 'Db5/ - - - - Bb4 Ab4 Gb4 | F4 - - - Eb4? - C4?> -', askJ: "F4' Db4' F4' Db4' F4' Db4' F4'! .",
      walk: "R - 5 - 3 - 5 - | . . 5 - . . . nb' | R - 5 - 3 - 5 - | . . 5v - . . . .", walkD: 'R - . . 5 - . . | R - . . 5v - . .',
      hum: '[Gb4 Bb4 Db5]@2 Bb4@2 | C5@2 . .',
      /* X o X o X, hold, and it strikes, and nobody turns round */
      three: 'F5 Db5? F5 Db5? F5 . . Ab5 | - - G5 Gb5 F5 Db5 . . | F5 Db5? F5 Db5? F5 . . Bb5 | - - Ab5 Gb5 Eb5 C5 . . | F5 Db5? F5 Ab5 - - F5 Db5? | F5 Bb5 - - F5 Db5? F5 Db6 | - - C6 Bb5 G5 F5 Eb5 C5 | Db5 - - - . . . .',
      doze: '[Bb4 Db5 F5]@2 Eb5@2 | Db5@2 . . | [Ab4 C5 Eb5]@2 C5@2 | D5@2 . . | [Gb4 Bb4 Db5]@2 [Eb5 Db5 C5]@2 | Bb4@2 . . | [F4 Ab4 Db5]@2 [F5 Eb5 Db5]@2 | Ab4@2 . .',
      drops: '. | . . . . x4 . x5 . | . | . . . . x5 . x4 . | . | . . . . x4 . x6 . | . | . . x4 . x5 . . .',
      /* two shoes and a bunch of keys. Gone; coming; behind you */
      near: { k: 'x...x...|..x.....|x...x...|..x.....' }, jingle: { m: '........|..xo....' }, nearN: { k: 'o...x...|x...X...' }, jingleN: { m: '..o...x.|..x...X.' }, away: { k: 'x...o...|o...,...' },
    },
    tracks: { lead: { inst: 'surf', vol: 0, pan: -0.16, rev: 0.2, mono: true, glide: 160, vel: 0.72, in: 0.1 }, reed: { inst: 'bassoon', vol: -7, pan: -0.06, rev: 0.2, mono: true, legato: true, glide: 240, vel: 0.68, in: 0.1 }, clar: { inst: 'clarinet', vol: -10, pan: 0.16, rev: 0.3, mono: true, legato: true, glide: 200, vel: 0.62, in: 0.1 }, boots: { inst: 'school', vol: -5, rev: 0.3, vel: 0.7 }, keys: { inst: 'perc', vol: -8, rev: 0.3, vel: 0.6 } },
    sections: {
      awake: { bars: 4, bpm: 88, chords: 'awake', play: { lead: 'ask', reed: 'ask', clar: 'high', bass: 'walk', boots: 'near', keys: 'jingle', clock: 'tick', box: shut('box3', '~*4'), air: shut('hold', '~*4') }, auto: { boots: { pan: [0.2, 0.8], vol: [0, -8] }, keys: { pan: [0.2, 0.8], vol: [0, -8] } } },
      nod: { bars: 2, bpm: 72, chords: 'nod', play: { lead: 'askN', reed: 'askN', bass: 'R - . . 5? - . . | R? - . . . . . .', clock: 'tick', boots: 'nearN', keys: 'jingleN', air: 'hold' }, auto: { boots: { pan: [0.9, 0], vol: [-12, 3], rev: [0.6, 0.12] }, keys: { pan: [0.9, 0], vol: [-12, 3], rev: [0.6, 0.12] } } },
      jolt: { bars: 1, bpm: 92, chords: 'jolt', play: { lead: 'askJ', bass: "R'! . . . . . . .", clock: 'tick', desk: { p: 'xxxxxxx.' } } },
      sink: { bars: 2, bpm: 62, chords: 'sink', play: { oo: 'hum', bass: 'walkD', air: 'hold', clock: 'tick', boots: 'away' }, auto: { boots: { pan: [0, 0.9], vol: [-2, -14], rev: [0.2, 0.6] } } },
      dream: { bars: 16, bpm: 60, chords: 'dream', vol: { bass: -7, box: 1 }, play: { box: 'three drops', oo: '~*8 doze', bass: 'walkD', air: 'hold', clock: 'tick', snore: '~*3 snore snore snore ~', phew: '~*3 phew phew phew ~', desk: { 0: '~*16', 0.45: 'write' } } },
    },
  });

  /* ---- last period: "Two Fifty-Nine". A minor. The two notes it twitches on are the two notes everybody gets stuck on */
  BT.Songs.study4 = song({
    bpm: 112, key: 'A minor', swing: 0.5, swingUnit: 16,
    chords: { awake: 'Am | % | F | %', nod: 'F | E7', jolt: 'E7', sink: 'Am/E | E7', elise: 'E7 | Am | E7 | Am | E7 | Am | E7 | Am', major: 'C | G/B | Am | E7 | E7 | E7' },
    pat: {
      up: '.@8 A4@2 . C5@2 . E5 D#5 | E5!@6 .@10 | .@8 A4@2 . C5@2 . F5 E5 | F5!@6 .@10', old: ". | .@8 E5' . D#5' E5' . . C5' . | . | .@8 F5' . E5' F5' . . D5' .",
      /* on the third climb he forgets where he was going */
      upN: '.@8 A4@3 C5@3 .@2 | E5@3 D#5@3 E5?@3 D#5?@3 .@4', upJ: "E5' D#5' E5' D#5' E5' D#5' E5'! .@9", stuck: '. | E5@4 D#5@4 E5?@4 D#5?@4',
      root: 'R@3 .@5 5v@3 .@5 | R@3 .@13',
      /* six sixteenths a bar from here on */
      elise: 'E5 D#5 E5 B4 D5 C5 | A4@3 C4? E4 A4 | B4@3 E4? G#4 B4 | C5@3 E4? E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4@3 C4? E4 A4 | B4@3 E4? C5 B4 | A4@4 E5 D#5',
      elise2: 'E5 D#5 E5 B4 D5 C5 | A4@3 C4? E4 A4 | B4@3 E4? G#4 B4 | C5@3 E4? E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4@3 C4? E4 A4 | B4@3 E4? C5 B4 | A4@3 B4 C5 D5',
      major: 'E5@3 G4 F5 E5 | D5@3 F4 E5 D5 | C5@3 E4 D5 C5 | B4@2 . E4 E5 . | E5 E6? . D#5 E5 . | . D#5 E5 D#5 E5? D#5?',
      hand: '. . . . . . | R 5 R^ . . . | R 5 R^ . . . | R 5 R^ . . . | . . . . . . | R 5 R^ . . . | R 5 R^ . . . | R 5 R^ . . .', handM: 'R 5 R^ . . . | R 5 R^ . . . | R 5 R^ . . . | R 5 R^ . . . | . | .',
      far: '. | A4@3 | B4@3 | C5@3 | - - . | A4@3 | G#4@3 | A4@3', farM: 'G5@3 | F5@3 | E5@3 | E5@3 | - - - | - - .', tock: { q: 'x.....', p: '......|x.....' }, breath: '. . . | x - -', breathM: 'x - - | . . .', snoreW: 'F2/@2 C3/ | - . . | . | . | . | . | . | .', phewW: '. | . . C6>? | - . . | . | . | . | . | .', writeW: { p: 'x.oxo.|x.ox.o' },
    },
    tracks: { lead: { inst: 'surf', vol: 0, pan: -0.08, rev: 0.24, dly: 0.1, mono: true, vel: 0.68, eq: [['pk', 2700, 0.8, -5]], in: 0.1 }, piz: { inst: 'pizz', vol: -4, pan: 0.2, rev: 0.2, vel: 0.62, in: 0.1 }, far: { inst: 'piano', vol: -3, pan: 0.35, rev: 0.5, vel: 0.5, hp: 280, lp: 2600 }, harp: { inst: 'harp', vol: -13, pan: -0.25, rev: 0.4, reg: 'E3', vel: 0.55, gate: 2 } },
    sections: {
      awake: { bars: 4, bpm: 112, chords: 'awake', play: { lead: 'up', piz: 'old', bass: 'root', clock: 'tick', desk: { p: 'x.xxx.x.x.o.....|x.o.....o.......' }, box: shut('up', '~*4'), air: shut('hold', '~*4') } },
      nod: { bars: 2, bpm: 84, chords: 'nod', play: { lead: 'upN', bass: 'R@5 .@11 | R@5 .@11', clock: 'tick', air: 'hold' } },
      jolt: { bars: 1, bpm: 112, chords: 'jolt', play: { lead: 'upJ', bass: "R'!@2 .@14", clock: 'tick', desk: { L: 'x...............', p: '........xxxxxx..' } } },
      sink: { bars: 2, bpm: 62, chords: 'sink', play: { far: 'stuck', bass: 'R@8 .@8', air: 'hold', clock: 'tick' } },
      dream: { bars: 8, beats: 3, bpm: 100, chords: 'elise', vol: { box: -5 }, play: { box: 'elise', harp: 'hand', air: 'breath', clock: 'tock', snore: 'snoreW', phew: 'phewW', desk: { 0: '~*8', 0.45: 'writeW' } } },
      dream2: { bars: 8, beats: 3, bpm: 100, chords: 'elise', vol: { box: -5 }, play: { box: 'elise2', oo: 'far', harp: 'hand', air: 'breath', clock: 'tock', desk: { 0: '~*8', 0.45: 'writeW' } } },
      major: { bars: 6, beats: 3, bpm: 100, chords: 'major', vol: { box: -5 }, play: { box: 'major', oo: 'farM', harp: 'handM', air: 'breathM', clock: 'tock' } },
      dream3: { bars: 8, beats: 3, bpm: 100, chords: 'elise', vol: { box: -5 }, play: { box: 'elise', oo: 'far', harp: 'hand', air: 'breath', clock: 'tock', snore: 'snoreW', phew: 'phewW' } },
    },
    form: 'awake nod jolt sink dream dream2 major dream3',
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
