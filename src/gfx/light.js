/* TIC TAC GO — BT.Light: how bright the page is. There is one thing to look at in every moment, and the page is what gives way: whoever sits there is always in full colour.

   Light.set(moment)    'write' your turn     'choose' GO! or HOLD     'go' it is counted     'hit' it lands     'them' they write     'theirs' three O's of theirs     'boss' something is announced     'flat' everything as it is: entrances, menus
   Light.lit            something is lit (the board says so, nobody else has to): then the page keeps its evening in 'write' and 'them' as well
   Light.step(dt)       once a frame, the director does it. 0.14 s into the evening, 0.2 s out of it         Light.snap()   at once
   Light.page           0 white paper .. 1 evening          Light.marks   how far marks that do not matter now step back: the same, they stand on it
   Light.on(name, ..)   true while that moment lasts        Light.since   seconds that it has lasted         Light.still    nothing is on its way
   Light.shade(what, k) the colour to multiply with, so that ink stays ink. k: how far (left out: as far as it is now). Only 'page' is ever anything but white
   Light.lamp(g, x, y, r)   and what really lies over the page then: a lamp hangs above x, y. Warm where it shines, and darker the further one gets from it: at r the night begins. To be multiplied as well, with globalAlpha for how far
   Light.C              the colours that mean something. Yellow is GO! and nothing else, blue is you and INK, red is them */
(function (BT) {
  'use strict';
  const L = (BT.Look && BT.Look.C) || {}, C = { ink: L.ink || '#14100f', cream: L.cream || '#fffaf0', paper: L.paper || '#f7f1e3', yellow: L.yellow || '#ffc914', red: L.red || '#d3231b', redDeep: '#8d0f10', blue: L.blue || '#1729b4', blueDeep: L.deep || '#0b1470', dusk: L.dusk || '#c8a97c' };
  const EVENING = { flat: 0, write: null, them: null, choose: 1, go: 1, hit: 1, theirs: 1, boss: 1 }, INTO = 0.14, OUT = 0.2;      // null: only if something is lit
  const Light = (BT.Light = { C, moment: 'flat', since: 0, still: true, lit: false, page: 0, marks: 0, room: 0, foe: 0 }), goal = () => { const e = EVENING[Light.moment]; return e === null ? (Light.lit ? 1 : 0) : e; }, calm = () => !!(BT.Stage && BT.Stage.calm);
  Light.set = (moment) => { if (moment in EVENING && moment !== Light.moment) { Light.moment = moment; Light.since = 0; if (calm()) Light.snap(); } return Light; };
  Light.snap = () => { Light.page = Light.marks = goal(); Light.still = true; };
  Light.on = (...names) => names.includes(Light.moment);
  Light.step = (dt) => { Light.since += dt; const to = goal(), d = to - Light.page; if (!d) { Light.still = true; return; } if (calm()) return Light.snap(); Light.page += Math.max(-dt / OUT, Math.min(dt / INTO, d)); if (Math.abs(to - Light.page) < 1e-3) Light.page = to; Light.marks = Light.page; Light.still = Light.page === to; };
  const dusk = [1, 3, 5].map((i) => parseInt(C.dusk.substr(i, 2), 16));
  Light.shade = (what, k) => { if (what !== 'page') return '#ffffff'; if (k === undefined) k = Light.page; return `rgb(${dusk.map((v) => Math.round(255 + (v - 255) * k)).join()})`; };
  const LAMP = [[0, '#f8ebd0'], [0.3, '#eedbb6'], [0.62, '#d6b98b'], [0.86, '#b08b5e'], [1, '#886544']];
  Light.lamp = (g, x, y, r) => { const q = g.createRadialGradient(x, y, 0, x, y, r); LAMP.forEach(([k, c]) => q.addColorStop(k, c)); return q; };
})(window.BT = window.BT || {});
