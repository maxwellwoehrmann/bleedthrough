"""TIC TAC GO: makes the two pencil faces out of Schoolbell (Apache 2.0, assets/fonts/schoolbell-LICENSE.txt).

     python tools/pencil.py SCHOOLBELL.woff2 assets/fonts        needs fonttools, brotli, shapely

   Pencil  what is written once: every sentence. A soft pencil: the edge of a line is never clean, and here and there the paper shows through
   Thick   gone over a few times: names, headings, buttons, numbers. As high as the heavy type it stands in for
   Every letter has a second shape, of the same width, and the two take turns (calt), so that no two n's beside each other are the same. Everything else about the letters is as it was."""
import sys, math, random
from fontTools.ttLib import TTFont, newTable
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from shapely import affinity

KEEP = [chr(i) for i in range(32, 127)] + list('\u00a0\u00d7\u00b0\u00b7\u00b1\u00e9\u00e4\u00f6\u00fc\u00c4\u00d6\u00dc\u00df\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u2212')

# Two figures of our own: its 5 is an S, and its 1 is any stroke at all. The strokes a hand makes, on a square of 1024, as wide as its own (72): [points, bent or straight], and how far to the next one
OWN = {'1': ([([(52, 566), (120, 640), (196, 738), (190, 370), (194, 4)], 0)], 320),
       '5': ([([(412, 730), (290, 722), (124, 728)], 0), ([(128, 726), (112, 580), (98, 418)], 0), ([(98, 418), (210, 456), (330, 432), (410, 330), (408, 196), (330, 72), (200, 6), (92, 22), (36, 72)], 1)], 496)}

def strokes(L, w=72):
    def bend(P, n=8):
        out = []; Q = [P[0]] + P + [P[-1]]
        for i in range(1, len(Q) - 2):
            a, b, c, d = Q[i - 1:i + 3]
            for k in range(n): t = k / n; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
        return out + [P[-1]]
    return unary_union([LineString(bend(p) if curved else p).buffer(w / 2, join_style=1) for p, curved in L])

def contours(gs, name, n=7):
    pen = DecomposingRecordingPen(gs); gs[name].draw(pen); out, cur, at = [], [], None
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]; at = a[0]
        elif op == 'lineTo': cur.append(a[0]); at = a[0]
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None: pts = pts[:-1]; s = ((pts[-1][0] + pts[0][0]) / 2, (pts[-1][1] + pts[0][1]) / 2); cur = [s]; at = s; pts.append(s)
            for i in range(len(pts) - 1):
                c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                for k in range(1, n + 1): t = k / n; cur.append(((1 - t) ** 2 * at[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * at[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]))
                at = e
        elif op in ('closePath', 'endPath'):
            if len(cur) > 2: out.append(cur)
            cur = []
    return out

def shape(cs):
    """nonzero winding, as good as: what turns the other way round is a hole"""
    area = lambda q: sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q))) / 2
    if not cs: return Polygon()
    sign = math.copysign(1, area(max(cs, key=lambda q: abs(area(q)))))
    solid = unary_union([Polygon(q).buffer(0) for q in cs if area(q) * sign > 0]); hole = [Polygon(q).buffer(0) for q in cs if area(q) * sign < 0]
    return solid.difference(unary_union(hole)) if hole else solid

def noise(seed):
    R = random.Random(seed); T = [R.uniform(-1, 1) for _ in range(512)]
    def f(x):
        i = math.floor(x); t = x - i; t = t * t * (3 - 2 * t); return T[i & 511] * (1 - t) + T[(i + 1) & 511] * t
    return f

def rough(ring, step, amp, seed):
    """walks along the edge and pushes it in and out: long waves (the hand) and short ones (the grain of the paper)"""
    L = LineString(ring); n = max(8, int(L.length / step)); N = noise(seed); out = []
    P = [L.interpolate(i / n, normalized=True) for i in range(n)]
    for i in range(n):
        a, b = P[i - 1], P[(i + 1) % n]; dx, dy = b.x - a.x, b.y - a.y; l = math.hypot(dx, dy) or 1; s = i * step
        d = amp * (0.55 * N(s / 95) + 1.0 * N(s / 17 + 40)); out.append((P[i].x + dy / l * d, P[i].y - dx / l * d))
    return out

def pencil(g, o, seed):
    if g.is_empty: return g
    R = random.Random(seed); g = g.buffer(o['fat'], join_style=1, resolution=6)
    if seed % 2 == 0: c = g.centroid; g = affinity.rotate(affinity.scale(g, 1 + R.uniform(-.02, .02), 1 + R.uniform(-.025, .025), origin=c), R.uniform(-1.6, 1.6), origin=c); g = affinity.translate(g, 0, R.uniform(-9, 9))
    out = []
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        q = Polygon(rough(p.exterior.coords, o['step'], o['amp'], seed + 1), [rough(h.coords, o['step'], o['amp'], seed + 9 + i) for i, h in enumerate(p.interiors) if Polygon(h).area > 300]); out.append(q.buffer(0))
    g = unary_union(out); x0, y0, x1, y1 = g.bounds; bits = []
    # the grain: little slanted holes, more of them where the pencil only brushed over the paper
    n = int(g.area / 1000 * o['grain'])
    for _ in range(n):
        x, y = R.uniform(x0, x1), R.uniform(y0, y1)
        if not g.contains(Point(x, y)): continue
        a = math.radians(R.gauss(38, 16)); l = R.uniform(.5, 1.5) * o['hole']; w = R.uniform(.28, .5) * o['hole']; ux, uy = math.cos(a) * l, math.sin(a) * l; vx, vy = -math.sin(a) * w, math.cos(a) * w
        bits.append(Polygon([(x - ux, y - uy), (x + vx * R.uniform(.5, 1), y + vy), (x + ux, y + uy), (x - vx, y - vy * R.uniform(.5, 1))]))
    if bits: g = g.difference(unary_union(bits))
    return g

def draw(g):
    pen = TTGlyphPen(None)
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        if p.is_empty or p.area < 60: continue
        for k, r in enumerate([p.exterior] + list(p.interiors)):
            if k and Polygon(r).area < 40: continue
            q = [(round(x), round(y)) for x, y in list(r.simplify(1.1).coords)[:-1]]; q = [a for i, a in enumerate(q) if a != q[i - 1]]
            if len(q) < 3: continue
            if (sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q))) > 0) == (k == 0): q.reverse()
            pen.moveTo(q[0]); [pen.lineTo(a) for a in q[1:]]; pen.closePath()
    return pen.glyph()

def make(src, dst, family, o):
    f = TTFont(src); cmap = f.getBestCmap(); gs = f.getGlyphSet(); hm = f['hmtx']; U = 1000; k = U / f['head'].unitsPerEm * o['size']; order, glyf, adv, table = ['.notdef'], {}, {'.notdef': (500, 0)}, {}
    e = TTGlyphPen(None); glyf['.notdef'] = e.glyph()
    letters = []
    for ch in KEEP:
        old = cmap.get(ord(ch)) or cmap.get(ord({'\u00a0': ' '}.get(ch, ch)))
        if not old: print('has no', ch); continue
        name = f'u{ord(ch):04X}'; s = strokes(OWN[ch][0]) if ch in OWN else shape(contours(gs, old)); far = OWN[ch][1] if ch in OWN else hm[old][0]; s = affinity.scale(s, k * o.get('wide', 1), k, origin=(0, 0)); w = round(far * k * o.get('wide', 1) + o['fat'] * 1.4 + o.get('air', 0))
        s = affinity.translate(s, o['fat'] * .7 + o.get('air', 0) / 2, o.get('up', 0)); table[ord(ch)] = name
        for v, end in enumerate(['', '.b'] if not s.is_empty and (ch.isalnum()) else ['']):
            g = pencil(s, o, ord(ch) * 10 + 1 + v); glyf[name + end] = draw(g); order.append(name + end); adv[name + end] = (w, round(g.bounds[0]) if not g.is_empty else 0)
        if ch.isalnum(): letters.append(name)
    from fontTools.fontBuilder import FontBuilder
    b = FontBuilder(U, isTTF=True); b.setupGlyphOrder(order); b.setupCharacterMap(table); b.setupGlyf(glyf); b.setupHorizontalMetrics(adv); b.setupHorizontalHeader(ascent=o['asc'], descent=-o['desc']); b.setupNameTable({'familyName': family, 'styleName': 'Regular', 'copyright': 'After Schoolbell by Font Diner, Inc., Apache License 2.0. Changed: heavier, roughened, second shapes'}); b.setupOS2(sTypoAscender=o['asc'], sTypoDescender=-o['desc'], sTypoLineGap=0, usWinAscent=o['asc'] + 200, usWinDescent=o['desc'] + 100, sCapHeight=round(740 * k), sxHeight=round(472 * k)); b.setupPost()
    A = ' '.join(letters); B = ' '.join(n + '.b' for n in letters)
    addOpenTypeFeaturesFromString(b.font, f"@A = [{A}]; @B = [{B}]; @gap = [{' '.join(n for n in order if n not in letters and n != '.notdef' and not n.endswith('.b'))}];\nfeature calt {{ lookup turn {{ sub @A @A' by @B; sub @A @gap @A' by @B; }} turn; }} calt;")
    b.font.flavor = 'woff2'; b.font.save(dst); print(family, len(order), 'letters')

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2].rstrip('/')
    make(src, out + '/pencil.woff2', 'Pencil', dict(size=.97, fat=9, step=9, amp=5.5, grain=1.5, hole=11, asc=860, desc=280))
    make(src, out + '/pencil-thick.woff2', 'Thick', dict(size=.93, wide=1.06, fat=34, step=10, amp=8, grain=1.15, hole=14, asc=800, desc=230, air=6, up=0))
