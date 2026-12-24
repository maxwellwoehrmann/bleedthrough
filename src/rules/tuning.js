/* BLEEDTHROUGH — every balance number that is not printed on a card.
   Change something here, then run: bun tools/sim.js --bot all --n 400        */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});

  /* Whole powers by multiplying. Math.pow and Math.hypot may differ in the last digit from one browser to the next,
     and the daily homework has to be the same homework for everybody. */
  R.power = (x, n) => { let out = 1; for (let i = 0; i < n; i++) out *= x; return out; };

  /* One fight. bite = hearts one of their lines takes, os = O's a turn (1.5: one, two, one, two), wit = 0..1 foreknowledge, lead = O's already on the page when you sit down.
     A careful player can stop one O a turn for ever, however clever it is: what costs hearts is the second one. So os and lead make a fight dangerous, bite only says how much a mistake costs, and wit does next to nothing.
     And ink piles up: every turn a page hits about twice as hard as the turn before. Ten times the health is three turns more, and a bag that is five times better wins two turns earlier. tools/fit.js measures all of this */
  const foe = (size, hp, bite, os, wit, bell, lead) => ({ size, hp, bite, os, wit, bell, lead: lead || 0 });

  R.TUNING = {
    rookie: 431,                                 // the seed of somebody's first day ever (R.ROOKIE). After a change to the maps or the fight: tools/rookie.js

    /* Hold, strike, through: a finished line of yours is loaded and waits for R.strike. null: it goes off by itself, as it used to.
       strikes  so often a turn
       pulls    how many lines the pen can go through without being lifted
       mark     the pen leaves an X on the last square it reaches
       slash    the stroke runs from edge to edge: their O's in that row, column or diagonal go with it
       combo    x press for so many lines in one blow, by number of lines
       best     the press of a blow is that of its longest line, not the sum of all of them
       eraser   over how many squares their eraser hovers while something is loaded. One of them is real. 0: nobody has one
       smear    how many layers an X soaks in that they have rubbed at
       again    (tried and left out) whoever strikes writes this many more X's, anywhere */
    hold: { strikes: 9, pulls: 8, mark: 1, slash: 1, combo: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], best: true, eraser: 3, smear: 1, again: 0 },

    /* ---------- a hit ----------
       "Strike now" has to be right about every other time. These numbers were played out against each other on some million bare pages (24 Dec), and what tips the
       scale is this. soak: what you strike shines afterwards, so a strike is the first half of the next Strike-Through. With one layer it was a loss, and everybody
       waited. A Steal gives ink and not press (moves.js): press piles up while you hold, for nothing. streakPress is the pay for not waiting, and chainPress stays small
       because the ink under a chain grows by itself */
    ink: 10,                                    // per X in a line
    stainInk: 5,                                // per stain level
    stainMax: 9,
    bleedEvery: 3,                              // each time a square soaks up this much, it bleeds through as an X. Ask R.bleedEvery(run): a kit may change it
    soak: 2,                                    // how deep a blow soaks: a dry square shines afterwards. Ask R.soak(run)
    flood: 3,                                   // and how deep from the second link of a chain reaction on
    blot: { n: 4, stain: 2 },                   // a page opens with this many neighbouring squares, three of them in a row, already soaked this deep
    linePress: [0, 0, 0, 1, 3, 6, 10, 15, 21, 28, 36],      // by length, the last one is for everything longer
    chainPress: 1,                              // for every link after the first
    streakPress: 2,                             // for every turn in a row on which you strike
    chainCap: 40,
    damageCap: 1e60,
    moveMax: 9,                                 // how far a cheat sheet can take a move (moves.js has what a level is worth)

    /* ---------- you ---------- */
    /* rest: the share of all of them that a sleep in Study Hall gives back. boss: the share of the MISSING ones that beating a boss gives back,
       detention: the same for whoever wins there. Without it nobody careful goes in from the second period on. Never a fixed
       number: that way 24 and 4 hearts become 29 and 24, and whoever was nearly out is in it again. first: on somebody's first day ever */
    hearts: { start: 30, rest: 0.3, boss: 0.6, detention: 0.3, first: 36 },
    /* what a fight usually costs, by period, as a share of all hearts: the map says so (pageSpec.usual). Measured with the careful bot, and a bit on top for people */
    usual: { class: [0.07, 0.12, 0.17, 0.18], detention: [0.18, 0.25, 0.28, 0.3], boss: [0.3, 0.36, 0.38, 0.4, 0.5] },
    candy: 10,                                  // in your pocket in the morning
    slots: 5, pockets: 2,

    /* ---------- the fights: [period - 1][row] ----------
       A Class grows a little from row to row, Detention is the Class of that row with more of everything, a boss has his own line */
    fights: [
      [foe(3, 400, 2, 1, 0.2, 12, 1), foe(4, 1100, 2, 1.34, 0.3, 14, 1), foe(4, 1600, 3, 1.5, 0.35, 15, 1), foe(4, 2000, 3, 1.67, 0.4, 15, 1)],
      [foe(4, 4500, 3, 2, 0.45, 15, 2), foe(4, 5500, 3, 2, 0.5, 15, 2), foe(4, 7000, 3, 2, 0.55, 15, 2), foe(4, 8500, 3, 2.25, 0.55, 15, 2), foe(4, 10000, 3, 2.34, 0.55, 15, 2)],
      [foe(4, 30000, 3, 2.5, 0.55, 15, 2), foe(5, 36000, 3, 2.5, 0.55, 15, 3), foe(5, 44000, 4, 2.5, 0.6, 15, 3), foe(5, 52000, 4, 2.5, 0.6, 15, 3), foe(5, 60000, 4, 2.67, 0.6, 15, 3)],
      [foe(5, 220000, 4, 2.75, 0.7, 15, 3), foe(5, 260000, 4, 2.75, 0.7, 15, 3), foe(5, 310000, 4, 2.75, 0.75, 15, 3), foe(5, 360000, 5, 2.75, 0.75, 15, 3), foe(5, 420000, 5, 2.75, 0.75, 15, 4)],
    ],
    detention: { hp: 1.5, bite: 1, wit: 0.15, bell: 2, os: 0.34 },
    /* their tricks. interest: what Brick puts on top · crossing: Gwen's closed row, in hearts · nap: so many lines held for a turn wake Moe · awake: his O's · pairs: what Ida and Ada write */
    solo: { interest: 2, crossing: 2, nap: 4, awake: 3, pairs: 2 },
    /* 24 Dec, with the new hit and the second pencil: the careful bot (R.bots.thoughtful) wins about 50 of 100 days, and of the days that get there about 0, 0, 8, 4 and 32 in a hundred end with
       these. The greedy one, who plays like somebody new, usually ends in the second period and wins none. Told to go for one style all day the careful one wins 20 to 50 */
    bosses: [foe(4, 3200, 3, 2, 0.4, 18, 2), foe(4, 18000, 3, 2.5, 0.55, 18, 2), foe(5, 110000, 4, 2.5, 0.65, 19, 3), foe(5, 520000, 5, 2.5, 0.8, 18, 3), foe(5, 850000, 6, 2.67, 0.9, 20, 3)],
    periods: 5,                                 // the fifth is the long hallway, after that it is summer
    gentle: { hp: 0.75, bite: -1 },             // the first period of somebody's first day ever
    rough: { fights: 2, hp: 0.5 },              // yesterday ended in the first period? They have heard about you: so many Classes begin with so much health
    /* Summer School: every period is like the fourth, only more, for ever */
    summer: { hp: 4, growth: 3.4, accel: 1.15, biteEvery: 1, osEvery: 3, bellEvery: 2, bellMin: 6 },

    /* ---------- the floor plans (map.js) ---------- */
    map: {
      rows: [4, 5],                             // stops before the boss: the first period, all others
      three: [0.62, 0.62, 0.62, 0.45],          // by period: how often a row has three rooms and not two
      choice: 0.5,                              // at least so many rooms (share) have two doors at the far end
      miss: 2,                                  // from every start at least so many rooms are out of reach
      /* 11 people have to last all day, and nobody comes twice. By period: fewest fights and most Classes on any way through, and most Classes on the whole map */
      fights: [[2, 3], [2, 3], [2, 2], [2, 2]], most: [6, 5, 5, 3],
      jail: [{ min: 0, max: 1 }, { min: 2, max: 2 }, { min: 2, max: 2 }, { min: 2, max: 3 }],      // Detentions on the map: eight people, eight rooms
      pair: [[1, 3], [1, 3], [1, 3], [2, 4]],   // on which rows the two Detentions lie that can be had on one way. On the last row, right before the boss, it is for show-offs
      different: 4,                             // so many ways that are not just the same stops in another order
      drafts: 3,                                // so many floor plans are drawn, the best one is kept
      /* what a room can be, by row. The first row is Classes, the last one Study Hall, Eddie or a risk, and Detention is dealt out before all of them */
      rooms: { first1: { class: 60, event: 40 }, first2: { class: 40, event: 30, eddie: 20, study: 10 }, 1: { class: 52, event: 48 }, 2: { class: 40, event: 32, eddie: 16, study: 16 }, 3: { class: 42, event: 24, eddie: 20, study: 20 } },
      last: { study: 24, eddie: 40, event: 36 },     // a bed right before the boss is no question: whoever sees one takes it
      pays: { sheet: 32, candy: 16, sticker: 18, contraband: 17, trinket: 17 },
      /* the first day ever: who may sit in the first Classes, and the boss they lead to. One plain trick each, and the page stays a page */
      easy: ['myth', 'history', 'biology', 'lunch', 'art', 'gym', 'chemistry'], firstBoss: ['history', 'biology', 'art'],
      tame: ['history', 'myth', 'biology', 'art', 'lunch', 'math', 'gym', 'computers', 'chemistry'],      // who may be the first boss of a day
    },

    /* ---------- money ---------- */
    pay: {
      class: 5, detention: 9, boss: 14, extra: 8,                   // about 38 a period. extra: a Class that pays in candy
      early: [[10, 2], [6, 1]],                 // [turns the bell still had, candy]
      pass: 2,                                  // for leaving what is on the desk
      crumple: 2,                               // hearts for a page with no room left
      overkill: [],                             // nobody is paid for hitting too hard any more
    },
    picks: { trinket: 3, trophy: 3, sheet: 3, sticker: 3, contraband: 2 },      // how many to choose from
    rarity: ['common', 'uncommon', 'rare', 'mythical'],
    weights: [                                  // by period: what Eddie has in his coat
      [55, 32, 12, 1], [46, 35, 17, 2], [38, 36, 22, 4], [30, 37, 27, 6], [24, 36, 32, 8],
    ],
    better: [[0, 84, 15, 1], [0, 62, 34, 4], [0, 42, 48, 10], [0, 26, 58, 16]],  // Detention, by period: the later, the harder it bites and the better the drawer
    lean: 0.4,                                  // how often one of the things you may pick from goes with what you carry. After two picks in a row where nothing did: always
    /* one wish a visit: a period brings about 38, so a rare thing or a grade and something small, and you always leave wanting the rest */
    price: { common: 9, uncommon: 14, rare: 22, mythical: 32, sheet: 9, sticker: 11, contraband: 7, tape: 20 },
    gradeWorth: [0, 6, 14, 24],                 // what a grade adds to what a knickknack is worth
    learn: 1,                                   // how many levels a move goes up in Study Hall
    sell: 0.5,                                  // share of its worth that you get for it
    upgrade: [13, 19, 27, 37, 49, 63],          // the first, second ... upgrade of the day
    shake: [2, 3, 4, 6, 8],                     // shaking his coat, again and again in one visit
    tapeFrom: [2, 3],                           // the bosses who leave a strip of tape behind

    /* what is not to be found any more: another thing has its name now, or it did something that is gone */
    retired: ['juiceBox', 'highlighter', 'studentId'],

    sticker: { gold: 2, smile: 1, wet: 2 },     // Gold Star x press, Smiley candy, how wet a Wet Spot always is

    /* ---------- bosses ---------- */
    spill: 4,                                   // squares that soak up a hit nobody could feel, because the boss was still standing up
    specialWindup: 2,                           // turns between seeing a special and eating it
    specialFirst: 2,                            // turn of the first telegraph
    enragedFaster: 1,
    phases: { boss: [0.5], principal: [2 / 3, 1 / 3] },
    gravityHp: 0.8,                             // with gravity you can only play where things lie: less health makes up for it

    startCells: 0.3,                            // free X's at page start never fill more than this share
    minSquares: 6,                              // a Fork cannot leave fewer playable squares than this
  };
  R.ROOKIE = { seed: R.TUNING.rookie };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
