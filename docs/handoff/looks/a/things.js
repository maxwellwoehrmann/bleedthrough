/* TIC TAC GO, look A: what lies in the slots and pockets, only as many as the pictures need. A square of 100 units, 0,0 its middle. Drawn with Ink.knife.form and Figure.line like the people. Nothing here is yellow (that is GO!) and nothing is red (that is danger) */
(function (BT) {
  'use strict';
  const { form, blot, seed } = BT.Ink.knife, { line } = BT.Figure, C = BT.Marx.C, W = { w: [3, 7], shade: 1 }, T = {}, made = {};
  const wood = '#e58a3c', steel = '#c3cfe0', teal = '#1f9d8b', pink = '#ff7fae', carbon = '#2a3a9e';
  const shapes = (id, list) => { made[id] = () => { seed(88000); return (made[id].s = list.map(([kind, str]) => (kind === 'f' ? form(str, W) : blot(str)))); }; };
  const get = (id) => made[id].s || made[id]();
  shapes('ruler', [['f', '-46,22! 26,-46! 46,-24! -26,46!'], ['b', '-32,40! 40,-30! 46,-24! -26,46!']]);
  T.ruler = (g) => { const [a, b] = get('ruler'); a.draw(g, wood, C.ink); b.fill(g, C.ink); for (let i = 0; i < 6; i++) { const x = -34 + i * 12, y = 10.7 - i * 11.3, l = i % 2 ? 9 : 15; line(g, [[x, y, 4.4, true], [x + l * 0.68, y + l * 0.73, 3, true]], C.ink, 1); } line(g, [[-22, 24, 4.4, true], [10, -7, 0.6]], C.cream, 1); };
  shapes('stamp', [['f', '-40,20! -34,8! 34,8! 40,20! 40,40! -40,40!'], ['f', '-10,12! -8,-8 -19,-22 -17,-40 0,-48 17,-40 19,-22 8,-8 10,12!'], ['b', '2,-47 17,-40 19,-22 8,-8 10,12! 1,12! 2,-6 10,-24!'], ['b', '-40,31! 40,29! 40,40! -40,40!']]);
  T.stamp = (g) => { const [a, b, c, d] = get('stamp'); b.draw(g, teal, C.ink); c.fill(g, C.ink); a.draw(g, C.paper, C.ink); d.fill(g, C.blue); line(g, [[-11, -25, 0.8], [-11, -36, 6], [-3, -42, 0.8]], C.cream, 1); };
  shapes('timer', [['f', '-32,-46! 32,-46! 32,-34! -32,-34!'], ['f', '-32,34! 32,34! 32,46! -32,46!'], ['f', '-24,-34! 24,-34! 22,-16 4,0! 22,16 24,34! -24,34! -22,16 -4,0! -22,-16'], ['b', '-15,-16! 16,-19! 3,-2! -3,-2!'], ['b', '-20,34! -14,22 0,13! 14,22 20,34!']]);
  T.timer = (g) => { const [a, b, c, d, e] = get('timer'); c.draw(g, C.cream, C.ink); d.fill(g, C.blue); e.fill(g, C.blue); line(g, [[0, -4, 2.4], [0, 16, 2.4]], C.blue, 1); a.draw(g, wood, C.ink); b.draw(g, wood, C.ink); };
  shapes('carbon', [['f', '-26,-44! 40,-34! 30,44! -36,34!'], ['f', '-40,-36! 24,-44! 32,20! 14,36! -32,42!'], ['f', '32,20! 14,36! 13,17!']]);
  T.carbon = (g) => { const [a, b, c] = get('carbon'); a.draw(g, C.paper, C.ink); b.draw(g, carbon, C.ink); c.draw(g, C.paper, C.ink); g.save(); g.translate(-7, -5); g.rotate(-0.12); line(g, [[-19, -19, 9, true], [18, 18, 1.4]], '#aebaf2', 1); line(g, [[18, -20, 9, true], [-19, 19, 1.4]], '#aebaf2', 1); g.restore(); };
  shapes('sharpener', [['f', '-42,-20! 30,-32! 42,-6! 42,26! -36,36! -46,8!'], ['b', '-36,20! 42,8! 42,26! -36,36!'], ['f', '-30,-9! 22,-19! 30,4! -22,12!'], ['b', '32,-20! 42,-6! 42,26! 36,27!']]);
  T.sharpener = (g) => { const [a, b, c, d] = get('sharpener'); a.draw(g, steel, C.ink); b.fill(g, C.ink); d.fill(g, C.ink); c.draw(g, C.cream, C.ink); BT.Ink.knife.form('-6,-3 0,-9 6,-5 1,2', { w: [2, 4], seed: 88090 }).draw(g, C.ink, C.ink); };
  shapes('candy', [['f', '-22,-4! -46,-24! -42,0! -47,22! -22,6!'], ['f', '22,-6! 46,-22! 42,2! 47,24! 22,4!'], ['f', '-25,0 -18,-20 0,-26 18,-20 25,0 18,20 0,26 -18,20'], ['b', '4,-26 18,-20 25,0 18,20 0,26! 12,10 14,-8!']]);
  T.candy = (g) => { const [a, b, c, d] = get('candy'); a.draw(g, C.paper, C.ink); b.draw(g, C.paper, C.ink); c.draw(g, pink, C.ink); d.fill(g, C.ink); line(g, [[-16, 0, 0.8], [-12, -13, 6.4], [-1, -18, 0.8]], C.cream, 1); };
  shapes('eraser', [['f', '-44,8! 18,-36! 44,-12! 42,8! -18,44! -42,26!'], ['b', '-42,26! -18,30! 43,-8! 42,8! -18,44!'], ['b', '-44,8! -20,-9! 2,14! -18,30! -42,26!']]);
  T.eraser = (g) => { const [a, b, c] = get('eraser'); a.draw(g, carbon, C.ink); c.fill(g, pink); b.fill(g, C.ink); a.within(g, (q) => { line(q, [[-20, -9, 5, true], [4, 15, 5, true]], C.ink, 1); }); line(g, [[-6, -12, 5, true], [14, -27, 0.6]], C.cream, 1); };
  BT.Things = T;
})(window.BT = window.BT || {});
