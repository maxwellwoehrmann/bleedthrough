/* CLASS 4 — "Two Fifty-Nine". A minor, 138, sixteenths that hardly limp any more. The last period: orange light, and everybody wants out.
 *
 * It is the tune of the game, the one the third row hums in the first period, turned round. There X and O take turns, everybody holds their breath, and then the strike falls
 * down the stairs: Eb c Eb c Eb . . G~ | Gb F Eb C. Here it begins at the bottom of those stairs and runs up them, A . . C . . D D# | E~, and X and O come last: C a C a C.
 * Every climb lands on the one, a step higher than the one before (E, F, G, A), and from the A the strike goes off as it does in the title, in its own key, and tumbles home.
 * Nobody sings the words, but there are some. This morning they had to say "here". Now it is
 *   Get . . me . . out of | HERE.          and the pizzicato, always on the same two notes, whatever the question was:   No, you don't, sit down.
 * A2 does not wait for that: seven strikes in a row, one on every step of the stairs (walk, don't run, please). In B the trumpet is out of the door, in his head, in C major.
 * In A3 the light changes, F minor, C minor, and the last A comes too low; it turns out to be a G sharp, everybody has got up too early, and the ruler comes down.
 * hide: the clock. Two rooms away somebody practises Fur Elise and gets stuck where they all get stuck, on E and D#. So are we. The minute hand goes clack.
 * run: up the stairs and down the stairs, and half a bar behind somebody who does it the other way round. B2: the door is open.
 * A4: back in C minor, and at last the right way round. Where everybody used to hold their breath the climb goes in, and it fits: it was the missing piece.
 *   0.0  bass, pencils at a canter, a guitar that goes boom chicka      0.1 surf guitar, pizzicato, somebody whistles      0.19 trumpet      0.3 small kit
 *   0.42 celesta      0.47 claps, tambourine      0.55 horn, a snare like a train      0.6 short strings      0.66 strings      0.7 timpani, brass, the whole class
 * Form as in class.js, bar for bar: intro 2 | A 8 | A2 8 | B 8 | A3 8 | hide 8 | run 8 | B2 8 | A4 8 | turn 4, back to A (68 bars).
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.class4 = {
    name: 'Two Fifty-Nine', bpm: 138, beats: 4, key: 'A minor', swing: 0.53, swingUnit: 16, space: 'class', gain: 4.5,
    delay: { time: 0.75, fb: 0.24, lp: 2800, hp: 500 }, tone: [7500, 19000], lift: 'kit:c',
    chords: {
      vamp: 'Am | %',
      A: 'Am | % | F | F . G . | C | F . A7/C# . | Dm . E7b9 . | Am . Am/E .',
      A2: 'Am . F . | F . G . | C . A7/C# . | Dm . C . | Bdim . Am . | G . F . | E7 . Am . | F . G7sus4 .',
      B: 'C | Am7 . Dm7 . | F | G7 . C/E . | F | D7/F# | G | E7/G# . Am/E .',
      A3: 'Am | Am . C7 . | Fm7 | Fm7 . G7 . | Cm | Cm . Ab . | Ab . E7 . | E7',
      clock: 'E | % | Am/E . . E | E | % | Am/E . . E | E | %',
      run: 'Am | Bb | G/B | C | A7/C# | Dm | D7/F# | G7 . G7sus4 .',
      B2: 'C | Am7 . Dm7 . | F | G7 . C/E . | F | D7/F# | G | Ab . Cm/G .',
      A4: 'Cm | Cm/Bb | Ab6 | G7b9 | Cm | Fm7 | Ab9 . G7b9 . | Cm',
      turn: 'Ab | F | Dm7 . E7 . | Am/E',
    },
    pat: {
      /* ---- the climb: the stairs of the title from the bottom to the top. The long notes stand on the bar lines */
      up: '. | . . . . . . . . A4:6 - . C5:7 - . D5:7 D#5:8',
      ask: 'E5! - - - - - . . . . . . . . . . | . . . . . . . . A4 - . C5 - . Eb5 E5 | F5! - - - - - . . . . . . . . . . | . . . . . . . . B4 - . D5 - . F5 F#5 | G5!~ - - - - - . . . . . . . . . . | . . . . . . . . C#5 - . E5 - . G5 G#5 | A5! - - - Ab5 - G5 - F5 - D5 - B4 - G#4 - | A4! - - - . . . . A4 - . C5 - . D5 D#5',
      ask2: "E5! - - - - . . . A4 - . C5 - . Eb5 E5 | F5! - - - - . . . B4 - . D5 - . F5 F#5 | G5! - - - - . . . C#5 - . E5 - . G5 G#5 | A5! - Ab5 G5 F5 - D5 . G5! - Gb5 F5 E5 - C5 . | F5! - E5 Eb5 D5 - B4 . E5! - Eb5 D5 C5 - A4 . | D5! - Db5 C5 B4 - G4 . C5! - B4 Bb4 A4 - F4 . | B4! - Bb4 A4 G#4 - E4 . A4! - - - - . . . | C5' . F5' . A5' . C6'! . . . . . . . . .",
      ask3: 'E5! - - - - - . . . . . . . . . . | . . . . . . . . G4 - . C5 - . Eb5 E5 | F5! - - - - - . . . . . . . . . . | . . . . . . . . B4 - . D5 - . F5 F#5 | G5! - - - - - . . . . . . . . . . | . . . . . . . . C5 - . Eb5 - . Gb5 G5 | Ab5!~ - - - - - - - G#5 - - - - - . . | G#5 - . G#5 - . G#5! - . G#5! - . G#5! . G#5! .',
      flee: "A4 . C5 . D5 D#5 E5 . E5! D#5 D5 . C5 . A4 . | Bb4 . D5 . Eb5 E5 F5 . F5! E5 Eb5 . D5 . Bb4 . | B4 . D5 . F5 F#5 G5 . G5! F#5 F5 . D5 . B4 . | C5 . E5 . F5 F#5 G5 . G5! F#5 F5 . E5 . C5 . | C#5 . E5 . G5 G#5 A5 . A5! G#5 G5 . E5 . C#5 . | D5 . F5 . G5 G#5 A5 . A5! G#5 G5 . F5 . D5 . | F#5 . A5 . Bb5 B5 C6 . C6! B5 Bb5 . A5 . F#5 . | B5! . . B5! . . G5! . . . . . . . . .",
      ask4: 'G5! - - - . . C5 - . Eb5 - . F5 F#5 G5! - | - - - - . . . . . . . . . . . . | . . . . . . C5 - . Eb5 - . Gb5 G5 Ab5! - | - - - - . . . . . . . . . . . . | Eb5 - C5 - Eb5 . G5!/ - - - - - Eb5 - C5 - | Eb5 . Ab5!/ - - - - - Eb5 - C5 - Eb5 . C6!/ - | - - - - Bb5 - Ab5 - Gb5 - Eb5 - D5 - B4 - | C5! - - - - - . . . . . . . . . .',
      again: '. | . | . | . . . . . . . . A4:6 - . C5:7 - . D5:7 D#5:8', upB: '. . . . . . . . A4 - . C5 - . D5 D#5', upC: '. . . . . . . . C5 C5 . Eb5 Eb5 . F5 F#5',
      /* ---- X and O on the pizzicato. In the intro they begin, as they always do, and the climb is the answer. After that they have the last word */
      old0: "C5! . A4 . C5! . A4 . C5'! . . . . . . . | .",
      old: ". . . . . . . . C5! . A4 . C5! . A4 . | C5'! . . . . . . . . . . . . . . . | . . . . . . . . C5! . A4 . C5! . A4 . | C5'! . . . . . . . . . . . . . . . | . . . . . . . . C5! . A4 . C5! . A4 . | C5'! . . . . . . . . . . . . . . . | . | .",
      old3: ". . . . . . . . C5! . A4 . C5! . A4 . | C5'! . . . . . . . . . . . . . . . | . . . . . . . . Eb5! . C5 . Eb5! . C5 . | Eb5'! . . . . . . . . . . . . . . . | . . . . . . . . Eb5! . C5 . Eb5! . C5 . | Eb5'! . . . . . . . . . . . . . . . | . | .",
      old4: "Eb5' . Eb5' . Eb5' . . G5' | . | Eb5' . Eb5' . Eb5' . . Ab5' | . | Eb5' . Eb5' G5' . . Eb5' . | Eb5' Ab5' . . Eb5' . Eb5' C6' | . . Bb5' Ab5' Gb5' Eb5' D5' B4' | C5' . . . . . . .",
      oldT: ". . . . . . . . C5! . Ab4 . C5! . Ab4 . | C5'! . . . . . . . C5! . A4 . C5! . A4 . | C5'! . . . . . . . . . . . . . . . | .", peek: ". . . . . . E4? . . D#4'? . . . . . . | . | . | . . . . . . . . . . . . E4? . . D#4'? | . | . | . | .",
      behind: "E4! D#4 D4 . C4 . A3 . A3 . C4 . D4 D#4 E4 . | F4! E4 Eb4 . D4 . Bb3 . Bb3 . D4 . Eb4 E4 F4 . | G4! F#4 F4 . D4 . B3 . B3 . D4 . F4 F#4 G4 . | G4! F#4 F4 . E4 . C4 . C4 . E4 . F4 F#4 G4 . | A4! G#4 G4 . E4 . C#4 . C#4 . E4 . G4 G#4 A4 . | A4! G#4 G4 . F4 . D4 . D4 . F4 . G4 G#4 A4 . | C5! B4 Bb4 . A4 . F#4 . F#4 . A4 . Bb4 B4 C5 . | B4! . . B4! . . G4! . . . . . . . . .",
      /* ---- somebody whistles along. At first only the word that matters (here), then the same words with vowels in them, and in A4 the tune as everybody knows it */
      hum1: 'E5:7 - - - - - - - - . . . . . . . | . | F5:7 - - - - - - - - . . . . . . . | . | G5:7 - - - - - - - - . . . . . . . | . | A5:7 - - - - - - - . . . . . . . . | A4:6 - - - - - . . . . . . . . . .',
      hum2: 'E5 - - - - - . . A4 - - C5 - - Eb5 E5 | F5 - - - - - . . B4 - - D5 - - F5 F#5 | G5 - - - - - . . C#5 - - E5 - - G5 G#5 | A5 - - - - - - - G5 - - - - - - - | F5 - - - - - - - E5 - - - - - - - | D5 - - - - - - - C5 - - - - - - - | B4 - - - - - G#4 - A4 - - - - - . . | .',
      hum3: 'E5 - - - - - . . . . . . . . . . | . . . . . . . . G4 - - C5 - - Eb5 E5 | F5 - - - - - . . . . . . . . . . | . . . . . . . . B4 - - D5 - - F5 F#5 | G5 - - - - - . . . . . . . . . . | . . . . . . . . C5 - - Eb5 - - Gb5 G5 | Ab5 - - - - - - - - - - - - - - - | - - - - - - - - - - - - - - - .',
      humR: 'E5:4@16 | F5:4@16 | G5:5@16 | G5:5@16 | A5:6@16 | A5:6@16 | C6:7@16 | B5:7 - - - - - - . . . . . . . . .',
      hum5: 'E5 - - - - - - - - - - - - - . . | C5 - - - - - . . F5 - - - - - . . | C5 - - - - - - - - - - - - - . . | D5 - - - - - . . G5 - - - - - . . | A5 - - - - - - - - - - - - - . . | F#5 - - - - - - - - - - - - - . . | G5 - - - - - - - B5 - - - - - . . | Ab5 - - - - - . . . . . . . . . .',
      hum4: "Eb5 C5? Eb5 C5? Eb5' . . G5/ | - - Gb5 F5 Eb5 C5' . . | Eb5 C5? Eb5 C5? Eb5' . . Ab5/ | - - G5 F5 D5 B4' . . | Eb5 C5? Eb5' G5/ - - Eb5 C5? | Eb5' Ab5/ - - Eb5 C5? Eb5' C6/ | - - Bb5 Ab5 Gb5 Eb5 D5 B4 | C5 - - - . . . .",
      /* ---- the trumpet. The second time he tongues everything twice, and gets to the D */
      pick: '. . . . . . . . C5:7 - . E5:7 - . F5:7 F#5:8', pick2: '. . . . . . . . C5 C5 . E5 E5 . F5 F#5',
      sing: 'G5! - - - - - - - E5 - - C5 - - D5 - | E5 - - - - - . . D5 - . F5 - . G5 G#5 | A5! - - - - - - - F5 - - D5 - - E5 - | F5 - - - - - . . E5 - . G5 - . Bb5 B5 | C6! - - - - - B5 - A5 - - - G5 - - - | A5! - - - - - G5 - F#5 - - - D5 - - - | G5 - - - - - - - A5 - - - B5 - - - | B5 - - - - - . . . . . . . . . .',
      sing2: 'G5! - - - - - - - E5 - - C5 - - D5 - | E5 - - - G5 - . . D5 D5 . F5 F5 . G5 G#5 | A5! - - - - - - - F5 - - D5 - - E5 - | F5 - - - A5 - . . E5 E5 . G5 G5 . Bb5 B5 | C6! - - - - - B5 - A5 - - - G5 - - - | A5! - - - - - B5 - C6 - - - D6 - - - | D6! - - - - - - - - - - - B5 - G5 - | C6! - - - - - . . . . . . . . . .',
      /* ---- two rooms away. He knows eleven notes of it, and the twelfth is wrong */
      elise: '. | E5 D#5 E5 D#5 E5 B4 D5 C5 | A4 E3 A3 C4 E4 A4 B4 - | - E4 G#4 B4 A#4! . . . | E5 D#5 E5 D#5 E5 B4 D5 C5 | A4 E3 A3 C4 E4 A4 B4 - | E5 D#5 E5 D#5 E5 D#5 E5 D#5 | E5 D#5 E5 D#5 E5! D#5! . .',
      /* ---- bass: a train that is two minutes late. A muted guitar plays the same an octave higher (tac), because small loudspeakers have always been small */
      bI: 'A1 A1? E2 E2? A1 A1? E2 E2? | A1 A1? E2 E2? E1 - - .',
      bA: 'A1 A1? E2 E2? A1 A1? E2 E2? | A1 A1? E2 E2? A1 A1? G1 F#1 | F1 F1? C2 C2? F1 F1? C2 C2? | F1 F1? C2 C2? G1 G1? A1 B1 | C2 C2? G1 G1? C2 C2? G1 G1? | F1 F1? C2 C2? C#2 C#2? A1 C#2 | D2 D2? A1 A1? E2 E2? E1 G#1 | A1 A1? E2 E2? E1 - - .',
      bA2: 'A1 . A1 E2 F1 . F1 C2 | F1 . F1 C2 G1 . G1 B1 | C2 . C2 G1 C#2 . C#2 A1 | D2 . . A1 C2 . . G1 | B1 . . F1 A1 . . E1 | G1 . . D2 F1 . . C2 | E1 . E2 G#1 A1 . G1 F#1 | F1 . F1 C2 G1 G1 A1 B1',
      bB: 'C2 - . C2 - . G1 - C2 - . C2 - . B1 - | A1 - . A1 - . E2 - D2 - . D2 - . E2 - | F2 - . F2 - . C2 - F1 - . F1 - . A1 - | G1 - . G1 - . D2 - E2 - . E2 - . E2 - | F2 - . F2 - . C2 - F1 - . F1 - . F1 - | F#1 - . F#1 - . A1 - D2 - . D2 - . F#1 - | G1 - . G1 - . B1 - D2 - . D2 - . G1 -', endB: 'G#1 - . G#1 - . B1 - E1 - - - - - . .', endB2: 'Ab1 - . Ab1 - . C2 - G1 - - - - - . .',
      bA3: 'A1 . E2 . A1 . E2 . | A1 . E2 . C2 . Bb1 G1 | F1 . C2 . F1 . C2 . | F1 . C2 . G1 . A1 B1 | C2 C2? G1 G1? C2 C2? G1 G1? | C2 C2? G1 G1? Ab1 Ab1? Eb2 Eb2? | Ab1 Ab1? Eb2 Eb2? E2 E2? B1 B1? | E1 - . E1 - . E1 - . E1 - . E1 . E1 .',
      bA4: 'C2 C2? C2 C2? C2 . . Bb1! | - - G2 G2? Eb2 Eb2? A1 A1? | Ab1 Ab1? Ab1 Ab1? Ab1 . . G1! | - - D2 D2? F2 F2? B1 B1? | C2 C2? Eb2 Eb2? G2 G2? E2 E2? | F2 F2? C2 C2? Eb2 Eb2? G2 G2? | Ab2 Ab2? Eb2 Eb2? G1 G1? B1 B1? | C2! - - - C2 . . Bb1',
      pend: "R^' . . . R' . . .", swell: 'R^? . R^? . R^ . R^ . | R^ R^ R^ R^ R^! R^! . .', dash: "R R^' R R^' R R^' 5 nb", dashE: 'R! . . R! . . R! . R - - - . . . .', bT: 'Ab1 Ab1? Eb2 Eb2? Ab1 Ab1? Ab1 G1 | F1 F1? C2 C2? F1 F1? C2 C#2 | D2 . . . E2 . . . | E1 - - - - - . .',
      /* ---- chicka. knows, now, says: the band learns the rhythm of the climb, of the knocking, of the old words */
      chick: ". . x' . . . x' . . . x' . . . x' x'?", chick2: ". . x' . . . x' x'? . . x' . . . x' .", steps: "x'! . . . . . x' . x'! . . . . . x' .", tres: "x'! . . x' . . x' . x'! . . x' . . x' x'?", tres2: "x'! . . x' . . x' . x'! . . . . . x' .", hits: "x'! . . . . . . . x'! . . . . . . . | . . . . . . . . . . . . . . x'? .",
      knows: "x'! . . . x' . . . x' . . x' . . x' x'", nowG: "x' . . x' . . x' . . x' . . x'! . x'! .", says: "x' . x' . x' . . x! | - - . . x' . x' . | x' . x' . x' . . x! | - - . . x' . x' . | x' . x' x! - - x' . | x' x! - - x' . x' x! | - - . . . . . . | x'! . . . . . . .",
      /* ---- sun on the blackboard, short strings, horn */
      drip: '. . . . x5 . . . . . . . . . x4 . | . . . . . . x6 . . . x4 . . . . .', icicle: 'x4 . . x5 . . x6 . . x5 . . x7 . x6 .', dust: 'x5 . . x6 . . x4 . . . . . . . . .',
      gall: "x1' . x2'? x3'? x4' . x3'? x2'? x1' . x2'? x3'? x5' . x4'? x3'?", hold: 'x', half: 'x x', late: 'x@3 x',
      hornA: '. . . . A3 - - - E4 - - - - - - - | C4 - - - - - - - . . . . . . . . | . . . . F3 - - - C4 - - - - - - - | A3@8 B3@8 | . . . . G3 - - - E4 - - - - - - - | C4@8 C#4@8 | D4@16 | C4@8 .@8',
      hornA2: 'C4@8 A3@8 | A3@8 B3@8 | C4@8 C#4@8 | D4@8 C4@8 | B3@8 A3@8 | B3@8 A3@8 | G#3@8 A3@8 | A3@8 C4@8', hornA3: '. . . . A3 - - - E4 - - - - - - - | C4@8 Bb3@8 | . . . . F3 - - - C4 - - - - - - - | Ab3@8 B3@8 | . . . . G3 - - - Eb4 - - - - - - - | C4@16 | Eb4@8 D4@8 | D4@8 E4@6 . .',
      hornB: 'E4@8 G4@8 | C4@8 F4@8 | C4@8 A3@8 | D4@8 C4@8 | A3@8 C4@8 | D4@8 C4@8 | B3@8 D4@8 | E4@8 .@8', hornB2: 'E4@8 G4@8 | C4@8 F4@8 | C4@8 A3@8 | D4@8 C4@8 | A3@8 C4@8 | F#4@8 A4@8 | D4@8 G4@8 | Eb4@8 .@8', hornA4: 'Eb4@14 D4@2 | D4@8 C4@8 | C4@14 B3@2 | B3@8 D4@8 | Eb4@6 G4@6 Eb4@4 | C4@2 F4@6 Eb4@6 G4@2 | Gb4@8 F4@8 | Eb4@6 .@10', hornC: 'E3:4@16 | E3:7@12 . . . .',
      land: "x'! . . . . . . . . . . . . . . . | . . . . . . . . . . . x' . . x' x'", land1: "x'! . . . . . . . . . . x' . . x' x'", stabB: "x'! . . . . . . . . . . x' . . x' .", stabS: "x'! . . . . . . . x'! . . . . . . .", strikes: ". . . . . . . x! | - . . . . . . . | . . . . . . . x! | - . . . . . . . | . . . x! - . . . | . x! - . . . . x! | - - . . . . . . | x'! . . . . . . .",
      thump: 'R! . . . . . . . . . . . . . . . | . . . . . . . . . . . . R:5 . R:6 R:7', thump1: 'R! . . . . . . . . . . . R:5 . R:6 R:7', thump4: '. . . . . . . R! | . . . . . . . . | . . . . . . . R! | . | . . . R! . . . . | . R! . . . . . R! | . . . . . . . . | R! . . . . . . .', thumpE: 'R:3 . R:3 . R:3 . R:4 . R:4 . R:4 . R:5 . R:5 . | R:5 R:5 R:6 R:6 R:6 R:7 R:7 R:7 R:8 R:8 R:9 . . . . .',
      /* the whole class: get . . me . . out of | here */
      get: ". . . . . . . . x' . . x' . . x' x'", here: "x'! . . . . . . . . . . . . . . . | . . . . . . . . x' . . x' . . x' x'", there: "x'! . . . . . . . . . . . . . . . | .", xox: "x' . x' . x' . . x'! | . | x' . x' . x' . . x'! | . | x' . x' x'! . . x' . | x' x'! . . x' . x' x'! | . | x'! . . . . . . .",
      /* ---- pencils, desks, feet */
      canter: { p: 'x...x.oox...x.oo', t: '....X.......X...' }, gallop: { p: 'x.oox.oox.oox.oo|x.oox.oox.ooxxoo', t: '....X.......X...|....X.......X..o' }, trot: { p: '..x...x...x...x.', t: '....x.......x...', m: 'x.o.x.o.x.o.x.o.' }, tap: { p: '..x...x...x...x.', t: '....x.......x...' }, snap: { p: 'x...x.oox...x.oo|x...x.oox...x...', t: '....X.......X...|....X...........', n: '................|............X...' }, chainD: { p: 'x...x.X...x.x...|x.X.....x...x.X.|....x.x.x.x.x.x.|x.......x..x..xx' },
      ruler: { r: 'X...............', L: 'X...............', k: '...X............' }, tick: { p: 'x...............', q: '........x.......' }, oops: { p: 'x...............', q: '........x.......', e: '............x...' }, fuss: { p: 'x.o...o...o.o.o.|x.o.x.o.xxxx....', q: '........x.......|................', t: 'o.......o.......|x...x...x.x.....', k: '................|............X...', s: '................|............X...' },
      feet: { k: 'x...x...x...x...', p: 'x.oox.oox.oox.oo' }, slam: { L: 'X...............' }, stopD: { p: 'x..x..x.........', t: 'x..x..x.........' }, turnD: { p: 'x.......x.......|x...o...x...o...' },
      soft: { k: 'x.......x.......', x: '....X.......X...', h: '..o...o...o...o.' }, beat: { k: 'x.......x.......|x.......x.....o.', x: '....X.......X...|....X.......X..o', h: '..o...o...o...o.|..o...o...o...oo' }, beatB: { k: 'x..o..o.x..o..o.', x: '....X.......X...', h: '..o...o...o...o.' },
      full: { k: 'x.....x.x.......|x.....x.x.....x.', s: '....x.......x...|....x.......x..o', g: 'o.oo..ooo.oo..oo', h: '..x...x...x...x.' }, full1: { k: 'x.....x.x.....x.', s: '....x.......x...', g: 'o.oo..ooo.oo..oo', h: '..x...x...x...x.' },
      big: { k: 'x...x...x...x...|x...x...x...x.x.', s: 'o.ooX.ooo.ooX.oo|o.ooX.ooo.ooX.xx', h: '..x...x...x...x.' }, big1: { k: 'x...x...x...x...', s: 'o.ooX.ooo.ooX.oo', h: '..x...x...x...x.' }, open: { o: '..x...x...x...x.' }, hitc: { c: 'x...............|................' },
      learnt: { k: 'x...............', x: '....X...........', t3: '........x.......', t2: '...........x....', t1: '..............xx' }, learnt2: { k: 'x...............', x: '....X...........', t3: '........xx......', t2: '...........xx...', t1: '..............xx' }, learntF: { k: 'x.......x..x..x.', s: '....x..........x', t3: '........xx......', t2: '...........xx...', t1: '..............x.' },
      stair: { k: 'x.......x.......', x: '......x.......x.', h: '..o...o...o...o.' }, stairF: { k: 'x.....x.x.....x.', s: 'x.....x.x.....x.', h: 'x.o.x.o.x.o.x.o.' }, now: { k: 'x..x..x..x..x.x.', x: 'x..x..x..x..x.x.' }, nowF: { k: 'x..x..x..x..x.x.', s: 'x..x..X..X..X.X.', c: '........X.......' },
      runk: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.oox.oox.oox.oo' }, runb: { k: 'x...x...x...x...', s: 'o.ooX.ooo.ooX.oo', o: '..x...x...x...x.' }, stop: { k: 'x..x..x.........', s: 'x..x..x.........', t3: '........xx......', t2: '...........xx...', t1: '..............xx' },
      brk: { k: 'x...............' }, roll: { g: 'o...o...o.o.o.o.|o.o.o.o.xxxx....' }, rollS: { g: 'o...o...o.o.o.o.|o.o.o.o.xxxx....', s: '........,.,.,,,,|,,,,oooooxxx....' }, theme: { k: 'x.......x.....X.|........x.....o.', x: '....X.......X...|....X.......X...', h: '..o...o...o.....|......o...o...o.', o: '..............x.|................' }, chain: { k: 'x.....X...x...x.|..X.....x.....X.|....x...x...x...|X.......o..o..o.', x: '....X.......X...|....X.......X...|......x...x...x.|....X.......X...', h: '..o...o...o...o.|..o...o...o...o.|................|..o...o...o...o.' },
      themeF: { k: 'x...x...x.....X.|......x.x.....x.', s: '....x.......x.X.|....x.......x..o', g: 'o.oo..ooo.oo....|......ooo.oo..oo', h: '..x...x...x.....|..x...x...x...x.', c: '..............x.|................' }, chainF: { k: 'x.....X...x...x.|..X.....x.....X.|....x...x...x...|X.......x..x..x.', s: '....x.X.....x...|..X.x.......x.X.|....x.x.x.xxXxXx|X...........x.oo', c: '......x.........|..x...........x.|................|x...............', h: '..x.......x...x.|......x...x.....|................|..x...x...x...x.' },
      clap: { l: '....x.......x...' }, jingle: { m: 'x.o.X.o.x.o.X.o.', l: '....x.......x...' },
    },
    tracks: {
      bass: { inst: 'upright', vol: -3.5, reg: 'E1', mono: true, vel: 0.8, rev: 0.03, gate: 0.9 },
      tac: { inst: 'gtr', oct: 1, reg: 'E2', vol: -3, pan: -0.25, rev: 0.05, mono: true, vel: 0.7, gate: 0.55, hp: 120 },
      desk: { inst: 'school', vol: -1, pan: -0.36, rev: 0.12, vel: 0.68 },
      mar: { inst: 'gtr', vol: -1.5, pan: 0.45, rev: 0.1, reg: ['G3', 'B4'], voices: 3, vel: 0.62, strum: 5, hp: 180, eq: [['pk', 330, 0.8, -3], ['hs', 2400, 0.7, 2]] },
      far: { inst: 'piano', vol: -5, pan: 0.35, rev: 0.5, vel: 0.55, hp: 280, lp: 2600 },
      ask: { inst: 'surf', vol: 2.5, ivol: [0, 1.5], pan: -0.08, rev: 0.18, dly: 0.12, mono: true, vel: 0.8, in: 0.1, enter: 4, eq: [['pk', 2700, 0.8, -4]] },
      hum: { inst: 'whistle', vol: -4, oct: 1, pan: -0.34, rev: 0.26, dly: 0.05, mono: true, legato: true, vel: 0.62, in: 0.1, enter: 4, push: 10, hum: { t: 8 }, expr: 0.25 },
      tell: { inst: 'pizz', vol: 1, pan: 0.34, rev: 0.16, dly: 0.04, vel: 0.76, in: 0.1, enter: 4, eq: [['pk', 330, 0.8, -4], ['hs', 2200, 0.7, 4]] },
      clar: { inst: 'trumpet', vol: 0, ivol: [-0.5, 3], pan: 0.12, rev: 0.22, dly: 0.05, mono: true, legato: true, vel: 0.74, in: 0.19, enter: 4, push: 4, eq: [['pk', 2900, 1, -3]] },
      kit: { inst: 'rock', vol: 1.5, rev: 0.07, vel: 0.68, in: 0.3 },
      cel: { inst: 'celesta', vol: -4.5, pan: 0.42, rev: 0.26, dly: 0.1, reg: ['G4', 'A5'], voices: 4, vel: 0.62, in: 0.42, ivol: [-3, 1], enter: 2 },
      clap: { inst: 'perc', vol: -2.5, rev: 0.16, in: 0.47 },
      bsn: { inst: 'horn', vol: -2, pan: -0.26, rev: 0.22, mono: true, legato: true, vel: 0.74, in: 0.55, enter: 2, eq: [['pk', 380, 0.9, -2]] },
      chop: { inst: 'spicc', vol: 2.5, pan: -0.38, rev: 0.16, reg: ['A3', 'B4'], voices: 3, vel: 0.66, in: 0.6, ilp: [1800, 9000], enter: 2 },
      pad: { inst: 'strings', vol: -5.5, rev: 0.3, reg: ['G3', 'A4'], voices: 3, vel: 0.5, att: 0.3, rel: 0.5, in: 0.66, enter: 4 },
      timp: { inst: 'timp', vol: -7, pan: 0.08, rev: 0.2, reg: 'E2', vel: 0.75, in: 0.7, enter: 2 },
      brass: { inst: 'stab', vol: -7, rev: 0.2, reg: ['G3', 'A4'], voices: 3, vel: 0.72, in: 0.72, enter: 2 },
      gang: { inst: 'chant', vol: -7, rev: 0.26, reg: ['A3', 'A4'], voices: 3, vel: 0.8, in: 0.7 },
    },
    sections: {
      intro: { bars: 2, chords: 'vamp', play: { bass: 'bI', tac: 'bI', desk: 'canter', mar: 'chick', ask: 'up', tell: 'old0', kit: 'beat', gang: '~ get' } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.2, -0.8] } }, play: { bass: 'bA', tac: 'bA', desk: 'canter', mar: 'chick*7 knows', ask: 'ask', hum: 'hum1', tell: 'old', kit: { 0: 'beat*3 soft learnt', 0.55: 'full*3 full1 learntF', 0.75: 'big*3 big1 learntF' }, cel: 'drip', clap: 'clap', bsn: 'hornA', chop: 'gall', timp: 'thump', brass: 'land', pad: 'half', gang: 'here*3 ~ get' } },
      A2: { bars: 8, chords: 'A2', auto: { all: { vol: [-0.8, -0.4] } }, play: { bass: 'bA2', tac: 'bA2', desk: 'gallop canter*6', mar: 'chick*3 steps*4 knows', ask: 'ask2', hum: 'hum2', clar: '~*7 pick', kit: { 0: 'beat soft stair*4 learnt', 0.55: 'full&hitc full1 stairF*4 learntF', 0.75: 'big&hitc big1 stairF*4 learntF' }, cel: 'icicle*3 dust*4 icicle', clap: 'jingle*3 clap*4 jingle', bsn: 'hornA2', chop: 'gall', timp: 'thump1*3 ~*4 thump1', brass: 'land1*3 stabS*4 ~', pad: 'half' } },
      B: { bars: 8, chords: 'B', key: 'C major', play: { bass: 'bB endB', tac: 'bB endB', desk: { 0: 'trot', 0.6: 'tap' }, mar: { 0: 'tres*7 knows', 0.6: 'tres2*7 knows' }, clar: 'sing', ask: '~*7 upB', kit: { 0: 'beatB*7 learnt', 0.55: 'full&hitc full*2 full1 learntF', 0.75: 'big&hitc&open big&open*2 big1 learntF' }, cel: 'icicle', clap: { 0: 'jingle', 0.7: 'clap' }, bsn: 'hornB', chop: 'gall', timp: 'thump1', brass: 'stabB', pad: 'half' } },
      A3: { bars: 8, chords: 'A3', auto: { all: { vol: [-2, 0.5] } }, play: { bass: 'bA3', tac: 'bA3', desk: 'canter', mar: 'chick2*7 nowG', ask: 'ask3', hum: 'hum3', tell: 'old3', kit: { 0: 'beat*3 soft now', 0.55: 'full&hitc full*2 full1 nowF', 0.75: 'big&hitc big*2 big1 nowF' }, cel: 'drip', clap: 'clap', bsn: 'hornA3', chop: 'gall', timp: 'thump', brass: 'land', pad: 'half' } },
      hide: { bars: 8, chords: 'clock', play: { bass: 'pend*6 swell', desk: 'ruler&tick tick*2 oops tick*2 fuss', far: 'elise', tell: 'peek', kit: { 0: 'brk ~*5 roll', 0.55: 'brk ~*5 rollS' }, cel: 'dust*6 ~*2', bsn: '~*6 hornC', pad: 'hold*2 late hold*2 late hold ~', timp: '~*6 thumpE' } },
      run: { bars: 8, chords: 'run', auto: { all: { vol: [-1.5, 0] } }, play: { bass: 'dash*7 dashE', tac: 'dash*7 dashE', desk: 'feet&slam feet*6 stopD', ask: 'flee', hum: 'humR', tell: 'behind', clar: '~*7 pick2', kit: { 0: 'soft*7 stop', 0.45: 'runk&hitc runk*5 stop', 0.72: 'runb&hitc runb*5 stop' }, cel: 'icicle*7 ~', clap: { 0: 'jingle*7 ~', 0.7: 'clap*7 ~' }, chop: 'gall*7 ~', brass: 'stabB*7 ~', timp: 'thump1*7 ~', pad: 'hold*7 ~' } },
      B2: { bars: 8, chords: 'B2', key: 'C major', play: { bass: 'bB endB2', tac: 'bB endB2', desk: { 0: 'gallop', 0.55: 'canter', 0.7: 'tap' }, mar: { 0: 'tres*7 knows', 0.6: 'tres2*7 knows' }, clar: 'sing2', hum: 'hum5', ask: '~*7 upC', kit: { 0: 'beatB*7 learnt2', 0.55: 'full&hitc full*2 full1 learntF', 0.72: 'big&hitc&open big&open*2 big1 learntF' }, cel: 'icicle', clap: { 0: 'jingle', 0.7: 'clap' }, bsn: 'hornB2', chop: 'gall', timp: 'thump1', brass: 'stabB', pad: 'half', gang: 'there' } },
      A4: { bars: 8, chords: 'A4', key: 'C minor', vol: { clar: -2, hum: 3 }, play: { bass: 'bA4', tac: 'bA4', desk: 'snap*2 chainD', mar: 'says', ask: 'ask4', hum: 'hum4', tell: 'old4', clar: 'hum4', kit: { 0: 'theme*2 chain', 0.5: 'themeF*2 chainF' }, cel: 'drip*2 ~*4', clap: { 0: 'jingle*6 ~ clap', 0.7: 'clap*6 ~ clap' }, chop: 'gall*6 ~*2', timp: 'thump4', brass: 'strikes', pad: 'half', gang: 'xox', bsn: 'hornA4' } },
      turn: { bars: 4, chords: 'turn', auto: { all: { vol: [0, -1.2] } }, play: { bass: 'bT', tac: 'bT', desk: 'canter*2 turnD', mar: 'chick*2 hits', ask: 'again', tell: 'oldT', kit: 'beat soft learnt', cel: 'drip' } },
    },
    form: 'intro A A2 B A3 hide run B2 A4 turn', loop: 'A', starts: 'intro run hide turn', count: 'celesta', voice: 'ask tell clar hum',
    /* what the whistling sounds like in whose classroom. A.music('class', {period: 4, flavour: 'history'}) */
    flavour: { track: 'hum', myth: 'flute', history: { inst: 'trumpet', vol: -1.5, vel: 0.5, oct: 0 }, biology: { inst: 'kalimba', vol: 3, oct: 0 }, physics: { inst: 'vibes', vol: 0, oct: 0 }, chemistry: { inst: 'saw', vol: -3, oct: 0 }, math: { inst: 'harpsi', vol: 4, oct: 0 }, art: { inst: 'oboe', vol: -5, oct: 0 }, music: { inst: 'strings', vol: -2 }, gym: 'whistle', lunch: { inst: 'kazoo', oct: 0 },
      geography: { inst: 'accordion', oct: 0 }, astronomy: { inst: 'theremin', oct: 0 }, literature: { inst: 'choiroo', vol: 0, oct: 0 }, drama: { inst: 'organ', oct: 0 }, computers: { inst: 'square', vol: -3, oct: 0 }, principal: { inst: 'mute', vol: -4.5, oct: 0 } },
    sting: {
      score: { q: 4, len: 1, play: [['surf', 'x1:6 x2:6 x3:7 x4:9', -3, { reg: ['A4', 'A5'] }], ['pizz', 'x2:7 . x4:8 .', -5, { reg: ['G3', 'A4'] }]] },
      /* the best thing that can happen: up the stairs on the open trumpet, and down them on the muted one, as after every strike */
      combo: { q: 2, len: 4, play: [['trumpet', 'R:7 - . 3:7 - . 4:7 #4:8 5:9 - - - . . . .', -3, { reg: 'F4', mono: 1 }], ['stab', 'x:7 . . . . . . . x:9 - - . . . . .', -8, { reg: ['G3', 'E5'] }], ['glock', '. . . . . . x3 x4 x5 . . . . . . .', -9], ['mute', '. . . . . . . . 5:7 b5:6 4:6 3:6 R:8 - - .', -7, { reg: 'F4', mono: 1 }]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
