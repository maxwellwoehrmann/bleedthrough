/* Only for the sketch of a wide screen: where everything lies, in pixels of a 1280x800 window. try.py puts it in front of a copy of the game. The game itself does not know it */
(function () {
  const Z = 1.25, ink = '#120d16', u = (v) => v / Z, box = (x, y, w, h) => ({ x: u(x), y: u(y), w: u(w), h: u(h) });
  const poly = (P) => P.map(([x, y]) => [u(x), u(y)]), fill = (g, P, c) => { g.beginPath(); P.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = c; g.fill(); };
  window.wide = function (o) {      // hero [x, y, w, h], cx, desk, s; page [x, y, w, h], grid
    window.WIDE = {
      first: o.first,
      view(W, H) { const [hx, hy, hw, hh] = o.hero, [px, py, pw, ph] = o.page, g = o.grid, p = pw / 412; return {
        W, H, left: 0, wide: true, tall: true, z: Z, top: hy + (o.head || 0), strip: H - py - ph, stripY: py + ph - 26, desk: o.desk, ptop: py, grid: g, x0: Math.round(px + (pw - g) / 2), y0: Math.round(py + (ph - g) / 2), s: o.s, p, pageH: (ph - 26) / p, cx: o.cx, pcx: px + pw / 2, pl: px, pr: px + pw, pageY: py + (ph - 26) / 2,
        l: (hx - o.cx) / o.s, r: (hx + hw - o.cx) / o.s, t: (hy - o.desk) / o.s, b: (hy + hh - o.desk) / o.s, hero: o.hero, corner: o.corner }; },
      ground(g, v) { o.under(g, fill, v); },
      place(S, v, round, max, min) {
        const L = { W: v.W / Z, H: v.H / Z, z: Z, py: u(o.py || 0), end: v.H / Z, tall: true, flip: false, top: u(40), safe: 0, desk: u(o.desk), right: 0, r: u(o.go[2]), gx: u(o.go[0]), gy: u(o.go[1]), side: 0, c: u(o.slots[0][1]), ink: box(...o.ink), press: box(...o.press), INK: box(...o.ink), PRESS: box(...o.press), heart: box(...o.heart), hold: box(...o.hold), at: o.slots.map((q) => box(...q)), pocket: o.pockets.map((q) => box(...q)), z0: o.z0 };
        L.bar = box(...o.bar); L.talk = o.talk && u(o.talk); L.times = o.times && o.times.map(u); L.menuX = u(o.menu[0]); L.menuY = u(o.menu[1]); L.tab = o.tab.map(u); L.purse = o.purse.map(u); L.ground = poly(o.ground); L.headGround = (q, area, C) => { if (o.headGround) area(q, poly(o.headGround), C.ink); }; L.shelf = (g, area, C, S1, text, icon, wide) => o.shelf(g, { area, C, S: S1, text, wide, poly, u }); return L;
      },
    };
  };
})();
wide({ hero: [0, 0, 1280, 672], cx: 372, desk: 664, s: 1.62, head: 60, talk: 700, corner: { x: -196, y: 0 },
  page: [712, 70, 552, 574], grid: 484,
  bar: [14, 12, 1150, 46], tab: [0, 58], menu: [1246, 34], purse: [396, 677], headGround: [[-4, -4], [1284, -4], [1284, 60], [700, 66], [-4, 61]],
  ink: [618, 688, 168, 96], press: [826, 688, 126, 96], go: [1190, 706, 90], hold: [968, 702, 128, 68], z0: 56,
  ground: [[606, 662], [900, 667], [1284, 659], [1284, 804], [592, 804]],
  heart: [8, 680, 104, 104], slots: [0, 1, 2, 3, 4].map((i) => [138 + i * 70, 714, 64, 68]), pockets: [[496, 712, 42, 68], [544, 712, 42, 68]],
  under(g, fill) { fill(g, [[-4, 667], [500, 659], [900, 665], [1284, 657], [1284, 804], [-4, 804]], '#120d16'); fill(g, [[722, 80], [1282, 74], [1282, 660], [716, 662]], '#120d16'); }, 
  shelf() {} });
