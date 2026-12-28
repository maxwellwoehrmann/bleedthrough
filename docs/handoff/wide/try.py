"""Shows the sketch of the wide fight in a copy of the game, never in the game itself.
     python3 docs/handoff/wide/try.py /some/empty/dir
     cd /some/empty/dir && node tools/film.mjs out.jpg "2 snap" --view 1280x800 --cols 1 --wide 1280 --subject history --boss --period 3
It replaces lines word for word as they stood on December 28. A line it no longer finds is printed with !!"""
import os, shutil, sys
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..') + '/'; G = os.path.join(sys.argv[1], '')
if os.path.isdir(G) and os.listdir(G): sys.exit('that directory is not empty')
shutil.copytree(SRC, G, ignore=shutil.ignore_patterns('.git'), dirs_exist_ok=True); shutil.copy(SRC + 'docs/handoff/wide/sketch-3.js', G + 'src/wide.js')
def edit(f, pairs):
    s=open(SRC+f).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',f,n,a[:70])
        s=s.replace(a,b)
    open(G+f,'w').write(s)
edit('index.html',[('<script type="text/late" src="src/core/util.js"></script>','<script type="text/late" src="src/wide.js"></script>\n<script type="text/late" src="src/core/util.js"></script>')])
edit('src/gfx/stage.js',[
 ("function layout(winW, winH, safe = { top: 0, bottom: 0 }) {","function layout(winW, winH, safe = { top: 0, bottom: 0 }) {\n    if (window.WIDE) return Object.assign(window.WIDE.view(winW, winH, clamp), { dpr: Math.min(2, window.devicePixelRatio || 1), safe });"),
 ("function page(c = g) { screen(c); c.translate(view.cx +","function page(c = g) { screen(c); c.translate((view.pcx || view.cx) +"),
 ("return { x: view.cx + a, y: view.pageY + b }; }","return { x: (view.pcx || view.cx) + a, y: view.pageY + b }; }"),
 ("rot(x - view.cx, y - view.pageY, -TILT)","rot(x - (view.pcx || view.cx), y - view.pageY, -TILT)"),
])
edit('src/gfx/figure.js',[("function corner(dx, dy) { const S = BT.Stage,","function corner(dx, dy) { if (window.WIDE && BT.Stage.view.corner) { const c = BT.Stage.view.corner; return { x: c.x + dx, y: c.y + dy - LIFT }; } const S = BT.Stage,")])
edit('src/gfx/board.js',[
 ("left: 6 * u, right: v.W - 7 * u, top: v.desk + 1, bottom: v.stripY, cy: v.desk - 4 }","left: (v.pl || 0) + 6 * u, right: (v.pr || v.W) - 7 * u, top: (v.ptop || v.desk) + 1, bottom: v.stripY, cy: (v.ptop || v.desk) - 4 }"),
 ("g.translate(-v.cx, -v.pageY)","g.translate(-(v.pcx || v.cx), -v.pageY)"),
 ("Stage.screen(g); g.fillStyle = C.ink; const top = v.desk - 1.5, high","Stage.screen(g); g.fillStyle = C.ink; if (window.WIDE) g.fillStyle = 'rgba(0,0,0,0)'; const top = v.desk - 1.5, high"),
])
edit('src/game.js',[
 ("const cut = () => { g.beginPath(); g.rect(0, 0, v.W, v.desk + 40); g.clip(); Stage.scene(g); };","const cut = () => { g.beginPath(); if (v.hero) g.rect(...v.hero); else g.rect(0, 0, v.W, v.desk + 40); g.clip(); Stage.scene(g); };"),
 ("if (!Go.covers) { drawFar(g, t); findFace(); Board.draw(g, t, dt); if (!Go.hand) drawHand(g, t); Board.over(g, t); }","if (!Go.covers) { drawFar(g, t); findFace(); if (window.WIDE) { Stage.screen(g); if (window.WIDE.first) { drawHand(g, t); Stage.screen(g); } window.WIDE.ground(g, Stage.view); } Board.draw(g, t, dt); if (!Go.hand && !(window.WIDE && window.WIDE.first)) drawHand(g, t); Board.over(g, t); }"),
])
edit('src/ui/hud.js',[
 ("function place() {\n","function place() {\n    if (window.WIDE) return window.WIDE.place(S, Stage.view, round, max, min);\n"),
 ("const barAt = (L) => { ","const barAt = (L) => { if (L.bar) return Object.assign({}, L.bar, { z: round(L.bar.h * 0.72), num: widest(round(L.bar.h * 0.72)) + 20 + 11 * toCome() }); "),
 ("].join('~'), 0, L.top + 30, (q) => {\n","].join('~'), 0, L.bar ? L.H : L.top + 30, (q) => {\n      if (L.bar) L.headGround(q, area, C); else\n"),
 ("{ const x = L.flip ? 23 : L.W - 22, y = b.y + b.h / 2, c = menu","{ const x = L.flip ? 23 : L.menuX || L.W - 22, y = L.menuY || b.y + b.h / 2, c = menu"),
 ("paintMap(q, L.flip ? 62 : L.W - 61, b.y + b.h / 2 +","paintMap(q, L.flip ? 62 : L.menuX ? L.menuX - 40 : L.W - 61, (L.menuY || b.y + b.h / 2) +"),
 ("if (said) tab(q, L, said);","if (said) { q.save(); if (L.tab) q.translate(L.tab[0], L.tab[1] - L.top); tab(q, L, said); q.restore(); }"),
 ("P = [[X(l - 5), y - 4], [X(L.W + 4), y - 4], [X(L.W + 4), y + h], [X(l + 2), y + h - 0.6]]; if (L.flip) P.reverse(); area(g, P, C.ink);","P = [[X(l - 5), y - 4], [X(L.W + 4), y - 4], [X(L.W + 4), y + h], [X(l + 2), y + h - 0.6]]; if (L.flip) P.reverse(); g.save(); if (L.purse) g.translate(L.purse[0] - l, L.purse[1] - y); else area(g, P, C.ink);"),
 ("S.candy ? C.card : C.rose, 'center'));\n  }","S.candy ? C.card : C.rose, 'center')); g.restore();\n  }"),
 ("const ground = [[-3, L.py + 1],","const ground = L.ground || [[-3, L.py + 1],"),
 ("if (flat) { keep(g, 'day',","if (flat && !L.bar) { keep(g, 'day',"),
 ("L.py - 8, L.H - L.py + 8, (q) => {\n","L.bar ? 0 : L.py - 8, L.bar ? L.H : L.H - L.py + 8, (q) => {\n"),
 ("if (open > 0) area(g, shelf, C.ink);","if (L.shelf) L.shelf(g, area, C, S, text, icon, wide); else if (open > 0) area(g, shelf, C.ink);"),
 ("keep(g, 'case', key, L.c - 8, L.H - L.c + 8,","keep(g, 'case', key, L.bar ? 0 : L.c - 8, L.bar ? L.H : L.H - L.c + 8,"),
 ("one(A, 0, SAY.ink, num.ink, C.blue, 'KeyInk', 1.2); one(B, 1, SAY.press, num.press, C.ink, 'KeyPress', 0.92); times(g, (A.x + A.w + B.x) / 2 + lerp(1.4, 2.2, u), mid(A).y + 1,","one(A, 0, SAY.ink, num.ink, C.blue, 'KeyInk', 1.2); one(B, 1, SAY.press, num.press, C.ink, 'KeyPress', 0.92); if (L.times) times(g, L.times[0], L.times[1], 1.1, C.ink); else times(g, (A.x + A.w + B.x) / 2 + lerp(1.4, 2.2, u), mid(A).y + 1,"),
 ("times(q, (L.ink.x + L.ink.w + L.press.x) / 2, L.ink.y + L.ink.h / 2, 0.95, C.sleep);","if (L.times) times(q, L.times[0], L.times[1], 1.1, C.sleep); else times(q, (L.ink.x + L.ink.w + L.press.x) / 2, L.ink.y + L.ink.h / 2, 0.95, C.sleep);"),
 ("s.W = L.W; lay(s, L, z, row);","s.W = L.W; lay(s, L.talk ? Object.assign({}, L, { W: L.talk }) : L, z, row);"),
 ("z0 = L.tall ? 47 : 37,","z0 = L.z0 || (L.tall ? 47 : 37),"),
])
