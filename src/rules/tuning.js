/* TIC TAC GO — every balance number that is not printed on a card.
   Change something here, then run: bun tools/sim.js --n 40                                                     */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});

  /* Whole powers by multiplying. Math.pow and Math.hypot may differ in the last digit from one browser to the next,
     and the daily homework has to be the same homework for everybody. */
  R.power = (x, n) => { let out = 1; for (let i = 0; i < n; i++) out *= x; return out; };

  /* One fight. n x n squares, hp, bite = hearts three O's in a row cost, os = O's a turn (1.5: one, two, one, two), lead = O's that lie there before you begin, wit = 0..1 how often they write where it hurts you and helps them,
     sees = 0..1 how often they notice that they can finish a line (then it is pencilled in red, a turn before).
     Nobody gets duller from one period to the next: a chance that you see and they do not is a present, and from the second period on there are few of those (the owner's playtesters found the game too easy).
     hp says how long a fight lasts, sees and bite what it costs: they finish something in every fourth or fifth turn if they notice everything. os above 1 is brutal on a big page: use it in small doses */
  const foe = (n, hp, bite, os, lead, wit, sees) => ({ rows: n, cols: n, hp, bite, os, lead, wit, sees });

  R.TUNING = {
    rookie: 431,                                 // the seed of somebody's first day ever (R.ROOKIE)
    /* ---------- INK x PRESS ---------- */
    ink: 10,                                    // for every X that goes off. It counts once, however many lines it is in
    soakInk: 10,                                // and for every layer the square under it is soaked
    soakMax: 2,                                 // damp, soaked right through. The stroke of a line runs over the whole row and is one layer more on every square in it
    soakPress: 2,                               // and so much PRESS for every X on a square that is soaked right through. GO, GO, GO lives on that, HOLD on many lines at once: with these numbers whoever GOes at once, at two lines, at three or only to kill loses about as many hearts, so it depends on the page (tools/try.js)
    linePress: [0, 0, 0, 1, 3, 6, 10, 15],      // by length. All lines of an attack are added up
    chainPress: 1,                              // for every link of a chain after the first
    links: 12,                                  // so long can a chain get
    /* ---------- HOLD ---------- */
    reel: 1,                                    // GO! strikes first: they lose their turn, unless they have just lost the one before (so many turns must lie between). HOLD gives it to them
    focus: 0.5,                                 // and while you hold they pay attention: so much is added to their wit. They block the squares you need, or go for their own line
    sees: 0.5,                                  // how often somebody without wit notices his own chance (only for people without a number of their own)
    full: [1, 2, 3],                            // hearts for the first full page of a fight, for the second, and for every one after that
    cap: 1e60,
    /* ---------- you ---------- */
    marks: 8,                                   // how many marks are in your pencil case
    /* rest: the share of all of them that a sleep in Study Hall gives back. boss, detention: the share of the MISSING ones that beating one gives back. first: on somebody's first day ever, and gentle: what a boss gives back on that day.
       clean: a clean bill of health, in Study Hall or from the nurse: so many more for good, for whoever has not lost one in a fight on this floor (R.bruises). Once a floor */
    hearts: { start: 25, rest: 0.3, boss: 0.25, gentle: 0.5, detention: 0.1, first: 28, clean: 5 },
    /* what a fight usually costs, by period, as a share of all hearts: the map says so (pageSpec.usual) */
    usual: { class: [0.13, 0.14, 0.17, 0.18], detention: [0.2, 0.25, 0.28, 0.3], boss: [0.3, 0.36, 0.38, 0.4, 0.5] },
    candy: 10,                                  // in your pocket in the morning
    slots: 5, pockets: 2,

    /* ---------- the fights: [period - 1][row] ----------
       Every boss unfolds a bigger page, and the next period goes on with it: 3x3, 4x4, 5x5, 6x6, and 7x7 at the end */
    fights: [
      [foe(3, 130, 3, 1, 0, 0.35, 0.55), foe(3, 190, 3, 1, 0, 0.4, 0.6), foe(3, 250, 3, 1, 1, 0.45, 0.6), foe(3, 300, 3, 1, 1, 0.5, 0.65)],
      [foe(4, 1600, 3, 1, 1, 0.55, 0.65), foe(4, 2100, 3, 1, 1, 0.55, 0.65), foe(4, 2650, 3, 1, 1, 0.6, 0.68), foe(4, 3250, 3, 1, 2, 0.6, 0.68), foe(4, 3900, 3, 1, 2, 0.65, 0.7)],
      [foe(5, 8000, 4, 1, 2, 0.65, 0.7), foe(5, 10000, 4, 1, 2, 0.7, 0.7), foe(5, 12500, 4, 1, 2, 0.7, 0.75), foe(5, 16000, 4, 1, 3, 0.75, 0.75), foe(5, 19500, 4, 1, 3, 0.75, 0.75)],
      [foe(6, 38000, 5, 1.2, 3, 0.75, 0.75), foe(6, 48000, 5, 1.2, 3, 0.75, 0.75), foe(6, 60000, 5, 1.25, 3, 0.75, 0.75), foe(6, 75000, 5, 1.25, 4, 0.75, 0.75), foe(6, 95000, 5, 1.34, 4, 0.8, 0.75)],
    ],
    talk: { turns: 11, pull: 0.35, min: 0.5, max: 5 },      // word gets around (run.js): so many turns a fight should last, and how far the next floor goes to meet you
    detention: [1.2, 1.2, 1.2, 1.1].map((hp, i) => ({ hp, bite: 1, wit: i > 2 ? 0.05 : 0.1, sees: i > 2 ? 0 : 0.05, lead: 0 })),      // what is different there, by period
    bosses: [foe(4, 1100, 4, 1, 1, 0.55, 0.65), foe(5, 3900, 4, 1, 2, 0.75, 0.75), foe(6, 20000, 5, 1, 3, 0.8, 0.8), foe(7, 54000, 6, 1.25, 4, 0.8, 0.8), foe(7, 120000, 7, 1.34, 5, 0.9, 0.8)],
    periods: 5,                                 // the fifth is the long hallway, after that it is summer
    gentle: [{ hp: 0.8, bite: -1, wit: -0.15, sees: -0.2 }, { hp: 0.85, bite: -2, wit: -0.25, sees: -0.3 }],      // the first periods of somebody's first day ever: whoever is new meets people who still miss things
    /* and all that anybody offers you in it: plain numbers and rules of one step. The last four are what lies in the drawer in Detention, and in Eddie's coat. The other hundred things come when you know what a page is */
    easy: { knacks: [], marks: ['bold', 'wet', 'dice', 'star', 'twin'] },      // knacks: R.EASY, every file of them adds its own
    rough: { fights: 2, hp: 0.5 },              // yesterday ended in the first period? They have heard about you: so many Classes begin with so much health
    /* Summer School: every period is like the fourth, only more, for ever */
    summer: { hp: 4, growth: 3.4, accel: 1.15, biteEvery: 1, osEvery: 3 },
    rounds: { boss: [0.5], principal: [2 / 3, 1 / 3], corruption: [2 / 3, 1 / 3] },
    omen: { first: 2, every: 3 },               // a boss announces his special on this page, and then every so many turns

    /* ---------- the floor plans (map.js) ---------- */
    map: {
      rows: [4, 5],                             // stops before the boss: the first period, all others
      three: [0.62, 0.62, 0.62, 0.45],          // by period: how often a row has three rooms and not two
      choice: 0.5,                              // at least so many rooms (share) have two doors at the far end
      miss: 2,                                  // from every start at least so many rooms are out of reach
      /* 11 people have to last all day, and nobody comes twice. By period: fewest fights and most Classes on any way through, and most Classes on the whole map */
      fights: [[2, 3], [2, 3], [2, 2], [2, 2]], most: [6, 5, 5, 3],
      jail: [{ min: 2, max: 2 }, { min: 2, max: 2 }, { min: 2, max: 2 }, { min: 2, max: 3 }],      // Detentions on the map: eight people. They are the only rooms that pay a knickknack, so from every start at least one can be reached, and from the second period on two of them lie on one way
      pair: [[1, 3], [1, 3], [1, 3], [2, 4]],   // on which rows the two Detentions lie that can be had on one way. On the last row, right before the boss, it is for show-offs
      different: 4,                             // so many ways that are not just the same stops in another order
      drafts: 3,                                // so many floor plans are drawn, the best one is kept
      /* what a room can be, by row. The first row is Classes, the last one Study Hall, Eddie or a risk, and Detention is dealt out before all of them */
      rooms: { first1: { class: 60, event: 40 }, first2: { class: 40, event: 30, eddie: 20, study: 10 }, 1: { class: 52, event: 48 }, 2: { class: 40, event: 32, eddie: 26, study: 16 }, 3: { class: 42, event: 24, eddie: 30, study: 20 } },
      last: { study: 24, eddie: 54, event: 36 },     // a bed right before the boss is no question: whoever sees one takes it
      pays: { mark: 40, candy: 28, contraband: 32 },      // Classes. Never a knickknack: those are in Detention, with a boss, and in Eddie's coat
      /* the first day ever: who may sit in the first Classes, and the boss they lead to. One plain trick each, and the page stays a page */
      easy: ['myth', 'history', 'biology', 'lunch', 'art', 'gym', 'chemistry'], firstBoss: ['history', 'biology', 'art'],
      tame: ['history', 'myth', 'biology', 'art', 'lunch', 'math', 'gym', 'computers', 'chemistry'],      // who may be the first boss of a day
    },

    /* ---------- money ---------- */
    pay: {
      class: 4, detention: 5, boss: 9, extra: 6,                    // about 25 a period. extra: a Class that pays in candy
      clean: 1,                                 // for a fight in which nobody has bitten you
      pass: 2,                                  // for leaving what is on the desk
    },
    picks: { trinket: 3, trophy: 3, mark: 3, contraband: 2 },      // how many to choose from
    rarity: ['common', 'uncommon', 'rare', 'mythical'],
    weights: [                                  // by period: what Eddie has in his coat
      [62, 32, 6, 0], [46, 35, 17, 2], [38, 36, 22, 4], [30, 37, 27, 6], [24, 36, 32, 8],
    ],
    markWeights: [[70, 26, 4], [55, 35, 10], [42, 40, 18], [32, 42, 26], [25, 42, 33]],
    better: [[0, 84, 16, 0], [0, 62, 34, 4], [0, 42, 48, 10], [0, 26, 58, 16]],  // Detention, by period: the later, the harder it bites and the better the drawer
    lean: 0.4,                                  // how often one of the things you may pick from goes with what you carry. After two picks in a row where nothing did: always
    /* forbidden: nobody wants to be caught with one, not even Eddie. Otherwise the drawer would be a purse */
    /* one wish a visit: a period brings about 25, so a rare thing or a grade and something small, and you always leave wanting the rest */
    price: { common: 9, uncommon: 14, rare: 22, mythical: 32, forbidden: 4, mark_common: 8, mark_uncommon: 12, mark_rare: 17, contraband: 7 },
    gradeWorth: [0, 6, 14, 24],                 // what a grade adds to what a knickknack is worth
    sell: 0.5,                                  // share of its worth that you get for it
    upgrade: [11, 14, 17, 21, 25, 30, 35, 40],  // the first, second ... upgrade of the day
    upgrades: 3,                                // and so many in one visit: that is what somebody with a full bag spends his candy on
    shake: [2, 3, 4, 6, 8],                     // shaking his coat, again and again in one visit
    tapeFrom: [2, 3, 4],                        // the bosses who leave a strip of tape behind. There is no other tape anywhere: exactly three a day
    /* The principal leaves half a key. One more piece of it lies on every floor in `from`, with somebody who is so much tougher for it (hp). All of them and so many strips of tape: that opens the basement */
    key: { from: [2, 3, 4], tape: 3, hp: 1.25 },
    /* who waits down there, from the stairs to the drain, and what they are like. With nobody in foes the key stays broken, whatever you have collected */
    deep: { foes: ['grout', 'eddie', 'corruption'], fights: [foe(7, 80000, 7, 1.5, 4, 0.8, 0.7), foe(7, 70000, 13, 2.5, 4, 0.8, 0.8), foe(7, 200000, 15, 2.5, 6, 0.95, 0.95)] },
    /* what they do down there (basement.js). Eddie: tags [so many price tags, enraged], price [candy, enraged], climb: every one you pay for makes the next so much dearer, broke: hearts if you cannot pay, heart: so much candy he takes instead of a heart
       The Corruption: puddle: so many squares of goo on a fresh page, spread: and so many more every turn, round by round, haste: after so many turns it grows a square a turn faster, and again after so many more, most: the share of the page it can cover.
       Of the bags that beat the principal without any tape 44 in 100 get through all three: a third of the weak ones, two thirds of the strong ones (104 bags, the careful bot; he saves his tape on purpose and beats the principal on one day in five) */
    basement: { tags: [4, 4], price: [2, 2], climb: 1, broke: 2, heart: 2, puddle: 4, spread: [2, 3, 4], haste: 6, most: 0.62 },
    retired: [],
    /* What somebody else has got first. These turn up nowhere until you have beaten that boss once, on whatever day: early days are leaner, later ones have more in them. In the order of the school, one each. Homework, dares and practice have all of it, for they are the same for everybody (R.shutFor, run.shut) */
    locks: {
      straightedge: 'history', stringLights: 'myth', snowball: 'biology', dominoes: 'physics', volcano: 'chemistry', fourSquare: 'math', inkblot: 'art', discoBall: 'music',
      highFive: 'gym', hotPotato: 'lunch', boomerang: 'geography', goldChart: 'astronomy', bookends: 'literature', loveLetter: 'drama', photocopier: 'computers', permanentMarker: 'principal',
    },
  };
  R.ROOKIE = { seed: R.TUNING.rookie };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
