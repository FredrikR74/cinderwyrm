# Byggnaderna efter skisserna. Former med fasade kanter, skuggor inbakade per hörn med Blenders strålföljning.
# Kör: python tools/models.py            (bygger alla modeller)
#      python tools/models.py <modell>...  (bygger bara några)
#      python tools/models.py pack         (packar allt till docs/models/kit.bin)
import math, random, struct, sys, os, json, numpy as np
import bpy
from mathutils import Matrix, Vector, bvhtree
PLAIN, STONE, TILES, THATCH, WOOD, GLOW = 0, 1, 2, 3, 4, 7; TEAM = 10  # +10: färgas efter sidan
rnd = random.Random(7); pi = math.pi
P = N = T = K = L = None; stack = [Matrix()]
def start(): global P, N, T, K, L, F; P, N, T, K, L, F = [], [], [], [], [], []; stack[:] = [Matrix()]; rnd.seed(7)
F = []
class at:  # flytta och vrid allt som byggs inuti
    def __init__(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1): s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(k, 4)
    def __enter__(s): stack.append(stack[-1] @ s.m)
    def __exit__(s, *a): stack.pop()
def hexc(h): return list(h) if not isinstance(h, str) else [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
def add(ps, ns, uvs, fs, col, lay):
    M = stack[-1]; R = M.to_3x3(); b = len(P); c = hexc(col) if isinstance(col, str) else col
    for p, n, t in zip(ps, ns, uvs): P.append(M @ Vector(p)); N.append((R @ Vector(n)).normalized()); T.append(t); K.append(list(c)); L.append(lay)
    for f in fs:
        g = [b + i for i in f]
        for i in range(1, len(g) - 1):
            a, q, r = g[0], g[i], g[i + 1]; w = (P[q] - P[a]).cross(P[r] - P[a])
            if w.length < 1e-7: continue
            F.append((a, q, r) if w.dot(N[a] + N[q] + N[r]) >= 0 else (a, r, q))
def poly(ps, col, lay, uv=None, n=None):
    ps = [Vector(p) for p in ps]; n = n or (ps[1] - ps[0]).cross(ps[2] - ps[0]).normalized(); add(ps, [n] * len(ps), uv or [(p.x / 4 + p.z / 4, p.y / 4) for p in ps], [list(range(len(ps)))], col, lay)
def box(x, y, z, sx, sy, sz, col, lay=PLAIN, bv=.06, tx=1, tz=1, cell=0, jit=0, uvs=4.0, along=None):
    # fasad låda: varje hörn hör till en sida och har dess normal, så att kanterna ser mjuka ut utan fler hörn
    h = [sx / 2, sy / 2, sz / 2]; bv = min(bv, min(h) * .45); bv = bv if bv >= .045 else 0; o = rnd.random(), rnd.random(); big = lay % TEAM == STONE and max(sx, sz) > 1.6
    if big or lay % TEAM == TILES: o = (0, 0)
    J = {k: (rnd.uniform(-jit, jit), rnd.uniform(-jit, jit), rnd.uniform(-jit, jit)) for k in range(8)} if jit else None
    def pt(v):
        f = (v[1] + h[1]) / (2 * h[1]) if h[1] else 0; q = [v[0] * (1 + (tx - 1) * f), v[1], v[2] * (1 + (tz - 1) * f)]
        if J: j = J[(v[0] > 0) * 4 + (v[1] > 0) * 2 + (v[2] > 0)]; q = [q[i] + j[i] for i in range(3)]
        return (q[0] + x, q[1] + y, q[2] + z)
    ps, ns, ts, fs, cor = [], [], [], [], {}
    for a in range(3):
        u, w = (a + 1) % 3, (a + 2) % 3
        if a == 0: u, w = 2, 1
        if a == 2: u, w = 0, 1
        if a == 1: u, w = 0, 2
        for s in (-1, 1):
            if a == 1 and s < 0 and y - h[1] <= .05 and stack[-1].translation.y < .05 and not J: skip = True
            else: skip = False
            nu = max(1, round(h[u] * 2 / cell)) if cell else 1; nw = max(1, round(h[w] * 2 / cell)) if cell else 1; b = len(ps); n = [0, 0, 0]; n[a] = s
            for i in range(nu + 1):
                for j in range(nw + 1):
                    v = [0, 0, 0]; v[a] = s * h[a]; v[u] = (h[u] - bv) * (i / nu * 2 - 1); v[w] = (h[w] - bv) * (j / nw * 2 - 1); ps.append(pt(v)); ns.append(n)
                    gu, gw = v[u] + (x if u == 0 else z if u == 2 else y), v[w] + (y if w == 1 else z)
                    if along == u: gu, gw = gw, gu
                    ts.append((gu / uvs + o[0], gw / uvs + o[1]))
                    if i in (0, nu) and j in (0, nw): k = [0, 0, 0]; k[a] = s; k[u] = 1 if i else -1; k[w] = 1 if j else -1; cor[(a, tuple(k))] = b + i * (nw + 1) + j
            if not skip: fs += [[b + i * (nw + 1) + j, b + (i + 1) * (nw + 1) + j, b + (i + 1) * (nw + 1) + j + 1, b + i * (nw + 1) + j + 1] for i in range(nu) for j in range(nw)]
    if bv > .01:
        for a in range(3):
            u, w = [q for q in range(3) if q != a]
            for s in (-1, 1):
                for t in (-1, 1):
                    k0, k1 = [0] * 3, [0] * 3; k0[u] = k1[u] = s; k0[w] = k1[w] = t; k0[a], k1[a] = -1, 1; fs.append([cor[(u, tuple(k0))], cor[(u, tuple(k1))], cor[(w, tuple(k1))], cor[(w, tuple(k0))]])
        for k in [(a, b, c) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]: fs.append([cor[(0, k)], cor[(1, k)], cor[(2, k)]])
    add(ps, ns, ts, fs, col, lay)
def beam(p, q, w=.16, d=None, col='#6b4a30', bv=.03, lay=WOOD, tx=1):
    p, q = Vector(p), Vector(q); v = q - p; up = Vector((0, 0, 1)) if abs(v.normalized().z) < .9 else Vector((1, 0, 0)); X = v.cross(up).normalized(); Z = X.cross(v).normalized(); Y = v.normalized()
    m = Matrix((X, Y, Z)).transposed().to_4x4(); m.translation = (p + q) / 2; stack.append(stack[-1] @ m); box(0, 0, 0, w, v.length, d or w, col, lay, bv, tx, tx, uvs=2.2); stack.pop()
def ring(rows, side, col, lay, cap='#2a2024', uo=0): # tak runt en axel: rows = [(radie, höjd)] nerifrån, varje rad kliver ut över den under
    off = pi / side
    for i in range(len(rows) - 1):
        (r0, y0), (r1, y1) = rows[i], rows[i + 1]; r1 = max(r1 - .0, .01); st = .07 if i else 0
        for s in range(side):
            a, b = off + s / side * 2 * pi, off + (s + 1) / side * 2 * pi; c = 1 / math.cos(pi / side); A = [(math.sin(t) * r * c, y, math.cos(t) * r * c) for t, r, y in ((a, r0 + st, y0), (b, r0 + st, y0), (b, r1, y1), (a, r1, y1))]
            W = 2 * r0 * math.tan(pi / side); W1 = 2 * r1 * math.tan(pi / side); l = math.hypot(r0 - r1, y1 - y0); v = i / 7 * 1.0 + .02
            va = Vector(A[1]) - Vector(A[0]); n = va.cross(Vector(A[3]) - Vector(A[0])); n = n if n.y > 0 else -n
            poly(A, col, lay, [(-W / 8 + s * .37, v), (W / 8 + s * .37, v), (W1 / 8 + s * .37, v + 1 / 7 - .01), (-W1 / 8 + s * .37, v + 1 / 7 - .01)], n.normalized())
            if st or not i: d = .07 if i else .14; m = (a + b) / 2; poly([A[0], A[1], (A[1][0] * .985, A[1][1] - d, A[1][2] * .985), (A[0][0] * .985, A[0][1] - d, A[0][2] * .985)], [q * .45 for q in hexc(col)], lay, None, Vector((math.sin(m), -.2, math.cos(m))).normalized())
    r0, y0 = rows[0]; c = 1 / math.cos(pi / side); poly([(math.sin(off + s / side * 2 * pi) * r0 * c * .985, y0 - .14, math.cos(off + s / side * 2 * pi) * r0 * c * .985) for s in range(side)], cap, PLAIN, None, Vector((0, -1, 0)))
def pyr(x, y, z, half, h, n=6, side=4, col='#ffffff', flare=1.45, ry=0, hips=True):
    rows = [(half * (1 - i / n) ** flare * (1 if i < n else 0) + .0, y + h * i / n) for i in range(n + 1)]
    with at(x, 0, z, ry):
        ring(rows, side, col, TILES + TEAM)
        if hips and side == 4:
            for s in range(4):
                a = pi / 4 + s * pi / 2; q = math.sqrt(2)
                for i in range(n - 1): beam((math.sin(a) * (rows[i][0] + .05) * q, rows[i][1] + .03, math.cos(a) * (rows[i][0] + .05) * q), (math.sin(a) * rows[i + 1][0] * q, rows[i + 1][1] + .05, math.cos(a) * rows[i + 1][0] * q), .16, .12, [.62] * 3, .02, PLAIN + TEAM)
        box(0, y + h * .985, 0, half * .13 + .05, h * .13, half * .13 + .05, [.55] * 3, PLAIN + TEAM, .02, .15, .15)
def crown(x, y, z, sx, sz, col, k=.62, h=.75, t=.42, gap=1.15): # tinnar runt en fyrkant
    for (len_, off, ry) in ((sx, sz / 2, 0), (sx, sz / 2, pi), (sz, sx / 2, pi / 2), (sz, sx / 2, -pi / 2)):
        n = max(2, round(len_ / gap)); 
        with at(x, y, z, ry):
            for i in range(n):
                if i == n - 1: continue
                w = k * (1.35 if i == 0 else 1); box(-len_ / 2 + t * .5 + (len_ - t) * i / (n - 1), h / 2, off - t / 2, w, h * rnd.uniform(.93, 1.05), t, col, PLAIN, .07, jit=.015)
def corbels(x, y, z, sx, sz, n=4, col='#6b4a30'):
    for (len_, off, ry) in ((sx, sz / 2, 0), (sx, sz / 2, pi), (sz, sx / 2, pi / 2), (sz, sx / 2, -pi / 2)):
        with at(x, y, z, ry):
            for i in range(n): box(-len_ / 2 + len_ * (i + .5) / n, 0, off + .1, .17, .34, .3, col, WOOD, .03)
def arch(w, h, col, stone, d=.22, bars=True, glow=None, wood='#8a5a34', n=7): # dörr eller fönster i väggen z=0, mot +z
    r = w / 2; y0 = h - r; pts = [(-r, 0, d * .35), (r, 0, d * .35)] + [(math.cos(a) * r, y0 + math.sin(a) * r, d * .35) for a in [pi * i / 8 for i in range(9)]]
    poly(pts, glow or wood, GLOW if glow else WOOD, [(p[0] / 2, p[1] / 2) for p in pts], Vector((0, 0, 1)))
    if stone:
        e = .2 * min(1.4, max(.6, w))
        for s in (-1, 1):
            m = max(1, round(y0 / .5))
            for i in range(m): box(s * (r + e / 2), y0 * (i + .5) / m, d / 2, e, y0 / m - .02, d, stone, PLAIN, .04, jit=.012)
        for i in range(n): a = pi * (i + .5) / n; 
        for i in range(n):
            a = pi * (i + .5) / n
            with at(math.cos(a) * (r + e / 2), y0 + math.sin(a) * (r + e / 2), d / 2, 0, 0, a - pi / 2): box(0, 0, 0, pi * (r + e / 2) / n - .02, e, d, stone, PLAIN, .04)
    if bars:
        for y in (.18, .5, .8): box(0, h * y, d * .5, w * (1 if y < .7 else .82), .13, .1, '#3b3d42', PLAIN, .02)
        box(0, h * .48, d * .55, .07, h * .9, .08, '#2c2a2c', PLAIN, .01)
def slit(w=.2, h=.9, stone='#8b8b86', glow=None):
    for s in (-1, 1): box(s * (w / 2 + .09), 0, .05, .18, h + .3, .16, stone, PLAIN, .03)
    for s in (-1, 1): box(0, s * (h / 2 + .1), .05, w + .4, .2, .18, stone, PLAIN, .03)
    poly([(-w / 2, -h / 2, .03), (w / 2, -h / 2, .03), (w / 2, h / 2, .03), (-w / 2, h / 2, .03)], glow or '#15131a', GLOW if glow else PLAIN, None, Vector((0, 0, 1)))
def banner(w=1, h=2, torn=.35, pole=True): # hänger från origo mot +z
    if pole: beam((-w * .65, 0, .12), (w * .65, 0, .12), .09, None, '#5b4632', .02)
    n = 6
    for q in range(n):
        x0, x1 = -w / 2 + w * q / n, -w / 2 + w * (q + 1) / n; f = lambda x: .1 + .05 * math.sin(x * 9); a, b = h - torn * rnd.random() * (1 + (q % 2)), h - torn * rnd.random() * (1 + (q % 2 == 0)); nn = Vector((-math.cos(x0 * 9) * .4, 0, 1)).normalized()
        for z, sg in ((0, 1), (-.02, -1)):
            for y0, y1, c in ((0, h * .45, 1), (h * .45, None, .8)): poly([(x0, -y0, f(x0) + z), (x1, -y0, f(x1) + z), (x1, -(y1 or b), f(x1) + z), (x0, -(y1 or a), f(x0) + z)], [c * .85] * 3, PLAIN + TEAM, None, nn * sg)
def pennant(x, y, z, h=1.8, k=1, bk='#4c3a2c'):
    beam((x, y, z), (x, y + h * k, z), .09 * k, None, bk, .02); box(x, y + h * k + .12 * k, z, .1 * k, .34 * k, .1 * k, '#8a8c90', PLAIN, .02, .2, .2)
    pr = [(0, .0), (.5, .07), (1, -.03), (1.55, .05)]
    for i in range(3):
        (a, b), (c, d) = pr[i], pr[i + 1]; w0, w1 = .36 - i * .02, .34 - i * .02
        for s in (1, -1):
            top = y + h * k * .97; ps = [(x + a * k, top - (.02 + b * .3) * k, z + b * k), (x + c * k, top - (.02 + d * .3) * k, z + d * k), (x + c * k, top - (w1 * 2 - (.0 if i < 2 else 0)) * k, z + d * k), (x + a * k, top - w0 * 2 * k, z + b * k)]
            if i == 2: ps.insert(2, (x + 1.15 * k, top - .36 * k, z + .02 * k))
            poly(ps, [.95 if i % 2 else .8] * 3, PLAIN + TEAM, None, Vector((-.3 * (d - b) * 8, 0, 1)).normalized() * s)
def frise(x, z, ry, n=4, k=1):
    with at(x, 0, z, ry, k=k):
        beam((-n * .22, .42, 0), (n * .22, .42, 0), .1, None, '#5b4632')
        for i in range(n): X = (i - (n - 1) / 2) * .42; s = 1 if i % 2 else -1; beam((X, 0, -.38 * s), (X, .95, .42 * s), .11, None, '#7d5230', .02, WOOD); beam((X, .95, .42 * s), (X, 1.2, .63 * s), .1, None, '#c79a66', .0, PLAIN, .1)
def barrel(x, z, k=1, y=0):
    with at(x, y, z, k=k):
        for (r0, r1, y0, y1) in ((.3, .38, 0, .3), (.38, .38, .3, .6), (.38, .3, .6, .9)):
            for i in range(9): a, b = i / 9 * 2 * pi, (i + 1) / 9 * 2 * pi; m = (a + b) / 2; poly([(math.sin(a) * r0, y0, math.cos(a) * r0), (math.sin(b) * r0, y0, math.cos(b) * r0), (math.sin(b) * r1, y1, math.cos(b) * r1), (math.sin(a) * r1, y1, math.cos(a) * r1)], '#96653a', WOOD, [(i / 8, y0 / 2), (i / 8 + .12, y0 / 2), (i / 8 + .12, y1 / 2), (i / 8, y1 / 2)], Vector((math.sin(m), 0, math.cos(m))))
        poly([(math.sin(i / 9 * 2 * pi) * .3, .87, math.cos(i / 9 * 2 * pi) * .3) for i in range(9)], '#7a5230', WOOD, None, Vector((0, 1, 0)))
        for y in (.22, .68):
            for i in range(9): a, b = i / 9 * 2 * pi, (i + 1) / 9 * 2 * pi; m = (a + b) / 2; poly([(math.sin(t) * .395, v, math.cos(t) * .395) for t, v in ((a, y - .05), (b, y - .05), (b, y + .05), (a, y + .05))], '#4a4c50', PLAIN, None, Vector((math.sin(m), .2, math.cos(m))))
def crate(x, z, s=.6, ry=0):
    with at(x, s / 2, z, ry): box(0, 0, 0, s, s, s, '#9a6b3e', WOOD, .02); [box(a * s / 2, b * s / 2, 0, .09, .09, s + .05, '#6b4a30', WOOD, .02) for a in (-1, 1) for b in (-1, 1)]; [box(a * s / 2, 0, b * s / 2, .09, s, .09, '#6b4a30', WOOD, .02) for a in (-1, 1) for b in (-1, 1)]
def logs(x, z, ry=0, n=4):
    with at(x, 0, z, ry):
        for r in range(n):
            for i in range(n - r): box((i - (n - r - 1) / 2) * .29, .14 + r * .25, rnd.uniform(-.05, .05), .27, .27, 1, '#8a5a34', WOOD, .08, along=2); box((i - (n - r - 1) / 2) * .29, .14 + r * .25, .51, .2, .2, .08, '#d9b27c', PLAIN, .06)
def cart(x, z, ry=0):
    with at(x, 0, z, ry):
        box(0, .52, 0, .9, .1, 1.3, '#8a5a34', WOOD, .02); [box(s * .45, .72, 0, .08, .4, 1.3, '#9a6b3e', WOOD, .02) for s in (-1, 1)]; [box(0, .72, s * .65, .9, .4, .08, '#9a6b3e', WOOD, .02) for s in (-1, 1)]; [beam((s * .35, .5, .6), (s * .3, .1, 1.7), .08) for s in (-1, 1)]
        for s in (-1, 1):
            for i in range(8): a = i / 8 * 2 * pi; beam((s * .56, .38 + math.sin(a) * .36, -.25 + math.cos(a) * .36), (s * .56, .38 + math.sin(a + .8) * .36, -.25 + math.cos(a + .8) * .36), .09, .08, '#5b3d26', .01)
            box(s * .56, .38, -.25, .08, .62, .07, '#6b4a30', WOOD, .01); box(s * .56, .38, -.25, .08, .07, .62, '#6b4a30', WOOD, .01)
def wall(x, z, ry, w, h, t, st, lo, walk=True, slits=2): # mur med tinnar, utsidan mot +z
    with at(x, 0, z, ry):
        box(0, h / 2, 0, w, h, t, st, STONE, .04, cell=1.3); box(0, .35, t / 2 + .08, w, .7, .3, lo, STONE, .08); n = round(w / 1.05); box(0, h + .1, t / 2 - .16, w, .24, .5, lo, PLAIN, .05)
        for i in range(n): box(-w / 2 + w * (i + .5) / n, h + .52, t / 2 - .16, w / n * .56, .72, .42, lo, PLAIN, .08, jit=.02)
        for i in range(n): box(-w / 2 + w * (i + .5) / n, h - .2, t / 2 + .1, .15, .28, .24, '#6b4a30', WOOD, .03)
        if walk:
            box(0, h - .25, -t / 2 - .45, w, .14, .95, '#8a5a34', WOOD, .02, along=0)
            for i in range(round(w / 1.4) + 1): X = -w / 2 + .1 + (w - .2) * i / round(w / 1.4); beam((X, h - .2, -t / 2 - .88), (X, h + .55, -t / 2 - .88), .12)
            for y in (.25, .52): beam((-w / 2, h + y, -t / 2 - .88), (w / 2, h + y, -t / 2 - .88), .09)
        for i in range(slits):
            with at(w * ((i + .5) / slits - .5), h * .5, t / 2): slit(.16, .7, lo)
def tower(x, z, s, h, st, lo, roof=True, top=1, rh=2.6, ov=.55, banners=(0,), flag=False, n=5, rows=6):
    with at(x, 0, z):
        box(0, h / 2, 0, s, h, s, st, STONE, .06, .94, .94, cell=1.2)
        for i in range(4): # sockel av stora block
            with at(ry=i * pi / 2):
                m = max(2, round(s / .95)); [box(-s / 2 - .12 + (s + .24) * (j + .5) / m, .42, s / 2 + .02, (s + .24) / m - .03, .84 + (j % 2) * .1, .42, lo, PLAIN, .1, jit=.03) for j in range(m)]
        a = s * .94 + .5; corbels(0, h - .35, 0, a - .5, a - .5, 4 if s > 2.4 else 3); box(0, h + .1, 0, a, .6, a, lo, PLAIN, .09); box(0, h + .42, 0, a - .5, .08, a - .5, '#8a5a34', WOOD, 0); crown(0, h + .38, 0, a, a, lo, .56 * a / 3, .78, .4, .92)
        for b in banners:
            with at(0, h * .72, 0, b): 
                with at(0, 0, s / 2 * .97): banner(s * .36, h * .42)
        for i in range(4):
            with at(0, h * .5, 0, i * pi / 2):
                if i * pi / 2 not in banners:
                    with at(0, 0, s / 2 * .97): slit(.18, .8, lo)
        if roof:
            p = a / 2 - .6
            for i in (-1, 1):
                for j in (-1, 1): beam((i * p, h + .4, j * p), (i * p, h + 2.1, j * p), .2); beam((i * p, h + 1.6, j * p), (i * (p - .5), h + 2.05, j * p), .11); beam((i * p, h + 1.6, j * p), (i * p, h + 2.05, j * (p - .5)), .11)
            for i in (-1, 1): beam((i * p, h + 2.05, -p), (i * p, h + 2.05, p), .18); beam((-p, h + 2.05, i * p), (p, h + 2.05, i * p), .18)
            pyr(0, h + 2.1, 0, a / 2 + ov, rh, rows)
            if flag: pennant(0, h + 2 + rh, 0, 1.7)
def gate(z, w, h, st, lo, roof=False, spikes=True, hang=True):
    with at(0, 0, z):
        for s in (-1, 1):
            box(s * (w / 2 + .32), h * .55, .05, .55, h * 1.1, .62, '#5d4029' if spikes else lo, WOOD if spikes else PLAIN, .06); [box(s * (w / 2 + .32), y, .1, .66, .3, .72, '#3b3d42', PLAIN, .04) for y in (.2, h * .5, h * 1.05)]
            if spikes: [beam((s * (w / 2 + .32), y, .4), (s * (w / 2 + .32), y + .05, .82), .15, None, '#8f9298', 0, PLAIN, .08) for y in (h * .28, h * .75)]
        with at(0, 0, .1): arch(w, h, None, lo, .3)
        for i in range(7): beam((-w / 2 + w * (i + .5) / 7, .34, .28), (-w / 2 + w * (i + .5) / 7, .02, .28), .13, None, '#55575c', 0, PLAIN, .05)
        if roof:
            for s in (-1, 1):
                for q in (-1, 1): beam((s * (w / 2 + .35), h, q * .7), (s * (w / 2 + .35), h + 1.55, q * .7), .18)
            box(0, h + .28, 0, w + 1.1, .16, 1.9, '#8a5a34', WOOD, .02); [box(0, h + .62, q * .85, w + 1, .6, .1, '#7d5230', WOOD, .02) for q in (-1, 1)]
            with at(0, h + 1.72, .1, 0, .3): box(0, 0, 0, w + 1.7, .16, 2.6, '#a5713f', WOOD, .03, cell=1)
        if hang:
            with at(0, h + (.35 if roof else .55), 1.0 if roof else .45): banner(w * .42, 1.4)
def gable(x, y, z, W, D, h, rows=5, lay=THATCH, col='#d8b45a', over=.45, ry=0, team=0, thick=.16, ridge='#6b4a30', sag=0): # sadeltak med nocken längs z
    with at(x, y, z, ry):
        hw = W / 2 + over; dr = h * over / (W / 2)
        for s in (-1, 1):
            for i in range(rows):
                f0, f1 = i / rows, (i + 1) / rows + (.03 if i < rows - 1 else 0); X0, X1 = s * hw * (1 - f0), s * hw * (1 - f1); Y0, Y1 = -dr + (h + dr) * f0 + .1, -dr + (h + dr) * f1 + .02; e = D / 2 + over * .8 + .05 * (i % 2); n = Vector((s * (h + dr), hw, 0)).normalized(); m = 5
                for j in range(m):
                    z0, z1 = -e + 2 * e * j / m, -e + 2 * e * (j + 1) / m; g = lambda q: -sag * (1 - (q / e) ** 2); wob = [rnd.uniform(-.05, .05) for _ in range(2)] if lay == THATCH else (0, 0)
                    q = [(X0 + s * .02, Y0 + g(z0) + wob[0], z0), (X0 + s * .02, Y0 + g(z1) + wob[1], z1), (X1, Y1 + g(z1), z1), (X1, Y1 + g(z0), z0)]; vv = .2 if lay == THATCH else 1 / 7; poly(q, col, lay + team, [(z0 / 4, i * vv + .02), (z1 / 4, i * vv + .02), (z1 / 4, (i + 1) * vv), (z0 / 4, (i + 1) * vv)], n)
                    poly([q[0], q[1], (q[1][0] - s * .04, q[1][1] - thick, z1), (q[0][0] - s * .04, q[0][1] - thick, z0)], [c * .5 for c in (hexc(col) if isinstance(col, str) else col)], lay + team, [(z0 / 4, .1), (z1 / 4, .1), (z1 / 4, .04), (z0 / 4, .04)], Vector((s, -.2, 0)).normalized())
            for q in (-1, 1): e = q * (D / 2 + over * .8); beam((s * hw, -dr - .02, e), (0, h - .02, e), .13, .2, ridge); poly([(s * hw, -dr - .06, -e), (s * hw, -dr - .06, e), (0, h - .14 - sag, e), (0, h - .14 - sag, -e)], '#4a3524', WOOD, None, Vector((-s * h, -W / 2, 0)).normalized()) if q > 0 else None
        k = D / 2 + over + .1
        if sag: beam((0, h + .12, -k), (0, h + .1 - sag, 0), .24, .22, ridge); beam((0, h + .1 - sag, 0), (0, h + .12, k), .24, .22, ridge)
        else: beam((0, h + .1, -k), (0, h + .1, k), .22, .2, ridge if not team else [.55] * 3, .04, WOOD if not team else PLAIN + TEAM)
        for i in range(3):
            zz = (i - 1) * D * .36
            for s in (-1, 1):
                if lay == THATCH: beam((0, h + .14 - sag * .6, zz), (s * hw * .32, h * .68 + .22 - sag * .6, zz + .05), .12, .08, ridge)
def tri_wall(W, h, z, col, lay=PLAIN): [poly([(-W / 2, 0, z * s), (W / 2, 0, z * s), (0, h, z * s)], col, lay, None, Vector((0, 0, s))) for s in (-1, 1)]
def chimney(x, z, y0, y1, s=.75):
    box(x, (y0 + y1) / 2, z, s, y1 - y0, s, '#8f8d88', STONE, .05, uvs=2.4); [box(x + a, y1 + .12, z + b, w, .3, d, '#9b9994', PLAIN, .06) for a, b, w, d in ((0, s / 2, s + .3, .3), (0, -s / 2, s + .3, .3), (s / 2, 0, .3, s - .2), (-s / 2, 0, .3, s - .2))]; poly([(x - s / 2, y1 + .06, z - s / 2), (x + s / 2, y1 + .06, z - s / 2), (x + s / 2, y1 + .06, z + s / 2), (x - s / 2, y1 + .06, z + s / 2)], '#15110f', PLAIN, None, Vector((0, 1, 0)))
def window(w=.6, h=.7, glow='#ffc56b', shut=True):
    poly([(-w / 2, -h / 2, .03), (w / 2, -h / 2, .03), (w / 2, h / 2, .03), (-w / 2, h / 2, .03)], glow, GLOW, None, Vector((0, 0, 1)))
    for s in (-1, 1): box(s * w / 2, 0, .06, .1, h + .1, .12, '#5d4029', WOOD, .02); box(0, s * h / 2, .06, w + .2, .1, .14, '#5d4029', WOOD, .02)
    box(0, 0, .05, .05, h, .06, '#3d2b1e', PLAIN, 0); box(0, 0, .05, w, .05, .06, '#3d2b1e', PLAIN, 0)
    if shut: [box(s * (w * .82 + .06), 0, .08, w * .5, h * 1.05, .07, '#8a5a34', WOOD, .02) for s in (-1, 1)]
def lantern(): beam((0, .2, 0), (0, .2, .3), .05); box(0, 0, .3, .16, .24, .16, '#ffb44a', GLOW, .02); box(0, .16, .3, .22, .07, .22, '#3b3d42', PLAIN, .02)
def torch(): beam((0, -.25, .05), (0, .12, .22), .08, None, '#3b3d42', .01, PLAIN); box(0, .28, .24, .17, .3, .17, '#ffa035', GLOW, .04, .3, .3)
def timber(W, h, z, y, col='#6b4a30', pat='XX'): # korsvirke på väggen z mot +z
    n = len(pat); [beam((-W / 2 + W * i / n, y, z), (-W / 2 + W * i / n, y + h, z), .17, .1, col) for i in range(n + 1)]; [beam((-W / 2, y + v * h, z + .01), (W / 2, y + v * h, z + .01), .18, .12, col) for v in (0, 1)]
    for i, c in enumerate(pat):
        a, b = -W / 2 + W * i / n + .08, -W / 2 + W * (i + 1) / n - .08
        if c in 'X/': beam((a, y, z), (b, y + h, z), .12, .08, col)
        if c in 'X\\': beam((b, y, z), (a, y + h, z), .12, .08, col)
# ---------------------------------------------------------------- modellerna
def fort():
    st, lo = '#93938c', '#a3a39b'; q, h = 4.6, 3.3
    for i, r in enumerate((pi / 2, pi, -pi / 2)):
        with at(ry=r): wall(0, q, 0, 6.6, h, .8, st, lo, True, 2)
    for s in (-1, 1): wall(s * 2.7, q, 0, 1.7, h, .8, st, lo, False, 1)
    with at(0, 0, q - .15): gate(.45, 2.3, 3, st, lo, True)
    for x in (-1, 1):
        for z in (-1, 1): tower(x * q, z * q, 2.5, 5.1, st, lo, True, rh=2.7, banners=(0,) if z > 0 else (pi / 2 * x,), rows=6)
    box(0, .06, 0, 8.4, .12, 8.4, '#8c7a5c', PLAIN, 0, cell=1.4); crate(-1.8, .5); barrel(1.9, .2); barrel(2.4, -.5); logs(1.4, -2.4, 1.2, 3)
    with at(-1.6, 0, -1.8): box(0, .9, 0, 2.2, 1.8, 1.9, '#8a5a34', WOOD, .04); gable(0, 1.8, 0, 2.2, 1.9, 1, 3, WOOD, '#a5713f', .3)
    frise(-2.9, 7, .25); frise(2.9, 7, -.25)
def castle(evil):
    st, lo = ('#6d6b6c', '#7d7b7b') if evil else ('#bdb39c', '#cfc6b0'); q, h, gl = 9, 6.2, '#b04aff' if evil else '#ffc56b'
    for r in (pi / 2, pi, -pi / 2):
        with at(ry=r): wall(0, q, 0, 14, h, 1.2, st, lo, True, 3)
        with at(ry=r):
            for s in (-3.4, 0, 3.4): box(s, 1.9, q + .75, .7, 3.8, .8, lo, STONE, .08, 1, .3)
    for s in (-1, 1): wall(s * 4.6, q, 0, 5, h, 1.2, st, lo, True, 2)
    with at(0, 0, q): box(0, h * .5, 0, 4.4, h, 1.3, st, STONE, .05, cell=1.3); gate(.75, 3.2, 4.6, st, lo, False, evil); [box(s, h + .5, .3, 1, .9, .7, lo, PLAIN, .09, jit=.03) for s in (-1.6, 0, 1.6)]
    for x in (-1, 1):
        for z in (-1, 1): tower(x * q, z * q, 4.2, 9.4, st, lo, not evil, rh=3.6, ov=.7, banners=(0,) if z > 0 else (pi / 2 * x,), flag=z > 0, rows=7)
    box(0, .06, 0, 17, .12, 17, '#7a746c' if evil else '#a89d86', PLAIN, 0, cell=2)
    K_ = 7; H = 15.5; box(0, H / 2, -1.5, K_, H, K_, st, STONE, .08, .95, .95, cell=1.6); box(0, .7, -1.5, K_ + .7, 1.4, K_ + .7, lo, STONE, .12); a = K_ * .95 + .7; corbels(0, H - .4, -1.5, a - .7, a - .7, 7, lo); box(0, H + .15, -1.5, a, .7, a, lo, PLAIN, .1); crown(0, H + .5, -1.5, a, a, lo, .75, 1, .5, 1.3)
    for i in range(4):
        with at(0, 0, -1.5, i * pi / 2):
            for x in (-2, 0, 2):
                with at(x, H * .69, K_ / 2 * .965): arch(.75, 2, None, lo, .2, False, gl, n=5)
    for x in (-1, 1):
        for z in (-1, 1):
            X, Z = x * a * .5, -1.5 + z * a * .5
            with at(X, 0, Z): [box(0, y0 + hh / 2, 0, w, hh, w, c, l, .1, t, t) for y0, hh, w, c, l, t in ((H - 2.6, 1.2, .8, lo, PLAIN, 2), (H - 1.4, 4.2, 1.65, st, STONE, 1), (H + 2.7, .35, 1.95, lo, PLAIN, 1))]; pyr(0, H + 3.05, 0, 1.2, 4.6 if evil else 3.8, 6, 8, flare=1.2, hips=False); box(0, H + (7.7 if evil else 7), 0, .1, .8, .1, '#55575c', PLAIN, .01, .2, .2)
            with at(X, H + 1.2, Z): [slitat(x, z, lo) for _ in (0,)]
    for x, r in ((-3.4, 0), (4.6, pi / 2)): # två hallar mot gården
        with at(x if r == 0 else 3.8, 0, 3.4 if r == 0 else -.5, r):
            box(0, 2.2, 0, 3.8, 4.4, 5.2, st, STONE, .06, cell=1.5)
            with at(0, 4.4, 0): tri_wall(3.8, 2.4, 2.6, lo, STONE)
            gable(0, 4.4, 0, 3.8, 5.2, 2.4, 5, TILES, '#ffffff', .35, team=TEAM)
            with at(0, 0, 2.62): arch(1.5, 2.9, None, lo, .25, not evil, gl if evil else None)
            with at(0, 4.5, 2.62): arch(.6, 1.2, None, lo, .15, False, gl, n=5)
    for x in (-1, 1):
        with at(x * 6, 0, -5.6): [box(0, 5.5, 0, 2.2, 11, 2.2, st, STONE, .3, .9, .9, cell=1.6), box(0, 11, 0, 2.5, .5, 2.5, lo, PLAIN, .2)]; pyr(0, 11.2, 0, 1.75, 4.6, 6, 8, flare=1.25, hips=False); (not evil) and pennant(0, 15.6, 0, 1.6, .9)
    frise(-4.4, 12, .25, 5, 1.3); frise(4.4, 12, -.25, 5, 1.3)
    if evil:
        for i in range(9): box(rnd.uniform(-7, -5), rnd.uniform(.2, .5), rnd.uniform(3, 7), rnd.uniform(.4, .9), rnd.uniform(.4, .7), rnd.uniform(.4, .8), lo, PLAIN, .1, jit=.08)
def slitat(x, z, lo):
    with at(0, 0, 0, math.atan2(x, z)):
        for r in (-pi / 4, pi / 4):
            with at(ry=r):
                with at(0, 0, .83): slit(.16, .8, lo)
def watch(evil):
    st, lo = ('#8d9090', '#9c9e9c') if evil else ('#c0b8a2', '#d0c8b2'); s, h = 4.1, 8.4 if evil else 8.8; box(0, h / 2, 0, s, h, s, st, STONE, .06, .82, .82, cell=1.1)
    for i in range(4):
        with at(ry=i * pi / 2):
            for j in range(4): box(-1.65 + j * 1.1, .5, s / 2 + .05, 1.06, 1 + (j % 2) * .16, .5, lo, PLAIN, .12, jit=.04)
            for y in range(6): f = 1 - .18 * (1.6 + y * 1.1) / h; [box(e * (s / 2 * f - (.3 if (y + (e > 0)) % 2 else .18)), 1.6 + y * 1.1, s / 2 * f - .02, .75 if (y + (e > 0)) % 2 else .5, .6, .2, lo, PLAIN, .06, jit=.02) for e in (-1, 1)]
    with at(0, .1, s / 2 + .02): arch(1.35, 2.5, None, lo, .4)
    if evil:
        for e in (-1, 1):
            with at(e * 1.25, 2.4, s / 2 - .02): torch()
        g = 4.6; corbels(0, h - .3, 0, 3.4, 3.4, 4); box(0, h + .12, 0, g, .28, g, '#7d5230', WOOD, .04)
        for i in range(4):
            with at(0, h, 0, i * pi / 2): box(0, .85, g / 2 - .1, g - .2, 1.2, .14, '#8a5a34', WOOD, .02); [box(x, .95, g / 2 - .02, .24, .34, .06, '#191316', PLAIN, 0) for x in (-1.3, 0, 1.3)]; [box(x, .9, g / 2 - .04, .2, 1.45, .14, '#6b4a30', WOOD, .03) for x in (-.7, .7)]; beam((-g / 2 + .1, .2, g / 2 - .1), (-g / 2 + .1, 3.1, g / 2 - .1), .28); beam((-g / 2 + .1, 2.3, g / 2 - .1), (-g / 2 + .9, 3, g / 2 - .1), .14); beam((g / 2 - .1, 2.3, g / 2 - .1), (g / 2 - .9, 3, g / 2 - .1), .14); beam((-g / 2, 3.05, g / 2 - .1), (g / 2, 3.05, g / 2 - .1), .22)
        pyr(0, h + 3.1, 0, 3.0, 4.4, 8, flare=1.5)
        with at(0, 5.4, 0, -pi / 2):
            with at(-.8, 0, 1.9): beam((0, 0, -.2), (0, .1, 1.7), .12); 
            with at(-.8, .05, 2.9, pi / 2): banner(1.1, 2.6, .6)
        with at(0, 0, 0, pi / 2):
            with at(.5, 4.3, 1.82): arch(.8, 1.7, None, lo, .25, False, None, '#191316', 5)
            for i in range(5): box(1.35 - i * .42, 4.05 - i * .4, 2.25, .5, .12, .85, '#8a5a34', WOOD, .02)
            box(.4, 4.2, 2.3, 1.5, .14, 1, '#8a5a34', WOOD, .02)
        with at(0, 5.2, 1.9): slit(.2, .9, lo)
        [frise(x, z, r, 3) for x, z, r in ((-2.4, 3, .5), (2.4, 3, -.5), (3.4, -.6, 1.5))]
    else:
        a = 4.4; corbels(0, h - .45, 0, 3.6, 3.6, 4); box(0, h + .1, 0, a, .75, a, lo, PLAIN, .1); box(0, h + .5, 0, a - .6, .08, a - .6, '#8a5a34', WOOD, 0); crown(0, h + .45, 0, a, a, lo, .75, .95, .5, 1.1); p = 1.35
        for i in (-1, 1):
            for j in (-1, 1): beam((i * p, h + .5, j * p), (i * p, h + 2.5, j * p), .24); beam((i * p, h + 1.9, j * p), (i * (p - .6), h + 2.45, j * p), .13)
            beam((i * p, h + 2.45, -p), (i * p, h + 2.45, p), .2); beam((-p, h + 2.45, i * p), (p, h + 2.45, i * p), .2)
        pyr(0, h + 2.5, 0, 2.55, 3.4, 7); pennant(0, h + 5.7, 0, 1.6)
        for x in (-.95, .95):
            with at(x, h - .1, 2.2): banner(.8, 1.7, .4)
        with at(0, 4.6, 1.85): arch(1, 1.9, None, lo, .2)
        box(0, 4.45, 2.5, 3.2, .18, 1.4, '#8a5a34', WOOD, .03); [beam((x, 4.4, 2.9), (x, 3.5, 2), .16) for x in (-1.3, 0, 1.3)]; box(0, 4.95, 3.15, 3.2, .8, .1, '#9a6b3e', WOOD, .02); [box(e * 1.55, 4.95, 2.5, .1, .8, 1.35, '#9a6b3e', WOOD, .02) for e in (-1, 1)]; [beam((e * 1.55, 4.45, 3.15), (e * 1.55, 5.5, 3.15), .17) for e in (-1, 1)]; 
        with at(-1.55, 5.6, 2.9): torch()
        for i in range(3): box(0, .15 + i * .22, 3.5 - i * .35, 2, .3 , .7, lo, PLAIN, .06)
        for r in (pi / 2, -pi / 2):
            with at(0, 5.6, 0, r):
                with at(0, 0, 1.75): arch(.5, 1.2, None, lo, .15, False, '#ffc56b', n=5)
        for i in range(9): b = i / 9 * 6.28 + .5; box(math.sin(b) * 3, .2, math.cos(b) * 3, rnd.uniform(.6, 1.1), rnd.uniform(.5, .9), rnd.uniform(.6, 1), '#9d9a90', PLAIN, .16, jit=.12)
def house():
    pl, W, D = '#e6d8b8', 3.4, 4.4; box(0, .85, 0, W, 1.7, D, '#a09d95', STONE, .05, cell=1.1, uvs=3); box(0, 1.8, 0, W + .35, .2, D + .35, '#6b4a30', WOOD, .03); box(0, 2.65, 0, W + .2, 1.6, D + .2, pl, PLAIN, .02, cell=1.1)
    with at(0, 3.45, 0): tri_wall(W + .2, 2.35, D / 2 + .1, pl)
    for r, w, z, pat in ((0, W + .2, D / 2 + .12, '\\ /'), (pi, W + .2, D / 2 + .12, 'X X'), (pi / 2, D + .2, W / 2 + .12, '/ X \\'.replace(' ', ' ')), (-pi / 2, D + .2, W / 2 + .12, 'X / X')):
        with at(ry=r): timber(w, 1.5, z, 1.92, pat=pat)
    for s in (-1, 1): z = s * (D / 2 + .13); beam((0, 3.45, z), (0, 5.6, z), .16, .1); [beam((e * .95, 3.45, z), (e * .1, 4.6, z), .13, .08) for e in (-1, 1)]; beam((-.95, 4.5, z), (.95, 4.5, z), .13, .08)
    gable(0, 3.45, 0, W + .2, D + .2, 2.35, 5, THATCH, '#b08a4a', .5, sag=.16)
    for z in (-1.1, 1.1): # kupor
        with at(1.35, 4.05, z, pi / 2): box(0, .35, .15, .9, .9, 1, pl, PLAIN, .02); gable(0, .8, .1, .9, 1, .55, 2, THATCH, '#b98d44', .2); 
        with at(1.87, 4.4, z, pi / 2): window(.45, .5, '#ffc56b', False)
    chimney(-.75, -1, 3.6, 6.6); 
    with at(.0, 0, D / 2 + .02): arch(.95, 1.6, None, '#a8a59d', .22, True)
    with at(1.05, 1.15, D / 2 + .03): lantern()
    for x in (-1.1, 1.1):
        with at(x, 2.7, D / 2 + .12): window(.5, .65)
    for r, zs in ((pi / 2, (-1.4, .4)), (-pi / 2, (-1.2, 1.2))):
        with at(ry=r):
            for z in zs:
                with at(z, 2.7, W / 2 + .12): window(.5, .65)
    with at(-W / 2 - .65, 0, .9): [beam((x, 0, z), (x, 1.35, z), .13) for x in (-.5, .5) for z in (-.8, .8)]; logs(0, 0, 0, 3)
    with at(-W / 2 - .65, 1.5, .9, 0, 0, .28): box(0, 0, 0, 1.5, .1, 2.1, '#a5713f', WOOD, .02, along=0)
    with at(W / 2 + .1, 0, -.9): box(.6, 1.75, 0, 1.2, .12, 1.4, '#8a5a34', WOOD, .02); [beam((1.1, 0, z), (1.1, 2.4, z), .13) for z in (-.65, .65)]; beam((1.1, 2.3, -.65), (1.1, 2.3, .65), .1); [box(.6, 1.5 - i * .32, -.9 - i * .28, .95, .1, .34, '#8a5a34', WOOD, .02) for i in range(5)]
    barrel(W / 2 + .45, .75); crate(W / 2 + .5, .1); cart(1.9, 2.9, .9); pennant(0, 5.7, D / 2 + .3, 1.5, .85)
def cottage():
    pl = '#d9cdb2'; st = '#9c9990'
    def wing(W, D, h, rh):
        box(0, h / 2, 0, W, h, D, pl, PLAIN, .03, cell=1); box(0, .3, 0, W + .16, .6, D + .16, st, STONE, .06, uvs=2.6)
        with at(0, h, 0): tri_wall(W, rh, D / 2, pl)
        gable(0, h, 0, W, D, rh, 5, THATCH, '#c2994e', .5, sag=.05); [box(a * W / 2, h / 2, b * D / 2, .22, h, .22, '#6b4a30', WOOD, .04) for a in (-1, 1) for b in (-1, 1)]; [box(a * W / 2, .25, b * D / 2, .5, .55, .5, st, PLAIN, .1, jit=.03) for a in (-1, 1) for b in (-1, 1)]
        for b in (-1, 1): z = b * (D / 2 + .03); beam((-W / 2, h, z), (W / 2, h, z), .2, .12); [beam((e * W * .32, h, z), (e * .1, h + rh * .6, z), .12, .08) for e in (-1, 1)]
    wing(3, 4.2, 1.9, 1.9)
    with at(1.5, 0, -.3, pi / 2): wing(2.4, 3, 1.8, 1.55)
    chimney(-.2, -.9, 3, 4.7, .7)
    with at(-.55, 0, 2.12): box(0, .75, .02, .9, 1.5, .12, '#8a5a34', WOOD, .02); [box(e * .5, .8, .05, .14, 1.65, .16, '#5d4029', WOOD, .02) for e in (-1, 1)]; box(0, 1.62, .06, 1.25, .16, .2, '#5d4029', WOOD, .03); [box(-.05, y, .1, .7, .07, .04, '#3b3d42', PLAIN, 0) for y in (.4, 1.15)]; box(0, .08, .35, 1.1, .16, .5, st, PLAIN, .05)
    with at(.75, 1.15, 2.12): window(.5, .55)
    with at(0, 2.6, 2.12): window(.4, .45, '#ffc56b', False)
    with at(3.02, 1.1, -.3, pi / 2): window(.55, .55)
    with at(2.2, 1.05, .92): window(.45, .5)
    with at(-1.52, 1.1, .6, -pi / 2): window(.5, .55)
    with at(-1.52, 1.1, -1, -pi / 2): window(.5, .55)
    barrel(1.85, 1.35, .95); logs(-1.75, 2.5, .3, 3); crate(-2, -1.6, .55); pennant(0, 3.8, 2.4, 1.3, .8)
def mill():
    st, lo = '#a4a39a', '#aeaca3'
    def drum(y0, y1, r0, r1, n=8, lay=STONE, col=st):
        for i in range(n):
            a, b = pi / n + i / n * 2 * pi, pi / n + (i + 1) / n * 2 * pi; m = (a + b) / 2; k = 3
            for j in range(k): f0, f1 = j / k, (j + 1) / k; ra, rb = r0 + (r1 - r0) * f0, r0 + (r1 - r0) * f1; ya, yb = y0 + (y1 - y0) * f0, y0 + (y1 - y0) * f1; w = r0 * .77; poly([(math.sin(a) * ra, ya, math.cos(a) * ra), (math.sin(b) * ra, ya, math.cos(b) * ra), (math.sin(b) * rb, yb, math.cos(b) * rb), (math.sin(a) * rb, yb, math.cos(a) * rb)], col, lay, [(i * w / 3, ya / 3), ((i + 1) * w / 3, ya / 3), ((i + 1) * w / 3, yb / 3), (i * w / 3, yb / 3)], Vector((math.sin(m), (r0 - r1) / (y1 - y0), math.cos(m))).normalized())
            beam((math.sin(a) * r0 * 1.01, y0, math.cos(a) * r0 * 1.01), (math.sin(a) * r1 * 1.01, y1, math.cos(a) * r1 * 1.01), .2)
    drum(0, 2.6, 2.3, 2.15); drum(2.6, 6.6, 2, 1.55); [box(math.sin(i / 16 * 6.283) * 2.35, .3, math.cos(i / 16 * 6.283) * 2.35, .8, .6, .8, lo, PLAIN, .12, jit=.05) for i in range(16)]
    for i in range(8):
        a, b = pi / 8 + i * pi / 4, pi / 8 + (i + 1) * pi / 4; m = (a + b) / 2; pt = lambda t, r, y: (math.sin(t) * r, y, math.cos(t) * r)
        poly([pt(a, 1.9, 2.75), pt(b, 1.9, 2.75), pt(b, 3.2, 2.75), pt(a, 3.2, 2.75)], '#9a6b3e', WOOD, [(math.sin(t) * r / 4, math.cos(t) * r / 4) for t, r in ((a, 1.9), (b, 1.9), (b, 3.2), (a, 3.2))], Vector((0, 1, 0))); beam(pt(a, 3.18, 2.66), pt(b, 3.18, 2.66), .2); beam(pt(a, 3.1, 2.6), pt(a, 3.1, 3.55), .15); beam(pt(m, 3.0, 2.6), pt(m, 3.0, 3.5), .12); [beam(pt(a, 3.1, y), pt(b, 3.1, y), .1) for y in (3.15, 3.5)]; beam(pt(a, 3, 2.6), pt(a, 2.15, 1.7), .15)
    with at(0, 0, 2.05): arch(1.05, 2, None, lo, .3)
    with at(0, 2.75, 1.72, 0): arch(.8, 1.5, None, lo, .25)
    for r in (pi / 4, -pi / 4, pi / 2, -pi / 2):
        with at(0, 5, 0, r):
            with at(0, 0, 1.6): slit(.3, .7, lo, '#ffc56b')
    pyr(0, 6.6, 0, 2.25, 2.9, 7, 8, '#7a4a34', 1.15, hips=False); 
    for i in range(len(L)):
        if L[i] == TILES + TEAM: L[i] = TILES
        elif L[i] == PLAIN + TEAM: L[i] = PLAIN; K[i] = [.35, .36, .38]
    box(0, 9.7, 0, .5, .5, .5, '#55575c', PLAIN, .04, .3, .3); beam((0, 6.9, 0), (0, 7, 2.75), .3, None, '#5d4029'); [beam((-2.6 + i * 0, 0, 1.4), (-2.75, 2.7, 1.1), .1) for i in (0,)]; beam((-2.2, 0, 2), (-2.35, 2.7, 1.7), .1); [beam((-2.62 - i * .02, .3 + i * .4, 1.4 - i * .045), (-2.22 - i * .02, .3 + i * .4, 2 - i * .045), .07) for i in range(6)]
    barrel(2.7, 1.2); barrel(2.95, .5, .9); cart(2.4, 2.6, -.8); [box(.9 + i * .55, .25 + (i == 2) * .3, 2.9 + (i % 2) * .2, .65, .4, .45, '#d6c39a', PLAIN, .14, jit=.04) for i in range(3)]; pennant(0, 9.8, 0, 1.4, .9)
def sails():
    box(0, 0, .1, .6, .6, .5, '#4a4c50', PLAIN, .12)
    for i in range(4):
        with at(0, 0, .15, 0, 0, i * pi / 2 + .5):
            beam((0, 0, 0), (0, 4.3, 0), .22, .2, '#7d5230'); beam((.85, 1.1, 0), (.85, 4.2, 0), .11, .1); [beam((-.1, y, .03), (.9, y, .03), .09) for y in (1.1, 1.9, 2.7, 3.5, 4.2)]
            for s in (1, -1): [poly([(.1, y0, .06 * s), (.8, y0, .06 * s), (.8, y1, .06 * s), (.1, y1, .06 * s)], c, PLAIN, None, Vector((.15 * q, 0, s)).normalized()) for y0, y1, c, q in ((1.15, 1.9, '#e6d9b8', 1), (1.9, 2.7, '#dccda6', -1), (2.7, 3.5, '#e9dfc4', 1), (3.5, 4.15, '#d6c79e', -1))]
def rock(x, y, z, r, h, col, seed, ry=0): # kantig klippa: ojämn flerhörning med avfasad topp
    q = random.Random(seed); n = 7; A = [(i + q.uniform(-.25, .25)) / n * 2 * pi for i in range(n)]; R = [r * q.uniform(.82, 1.1) for _ in A]
    with at(x, y, z, ry):
        lv = [(1.12, 0), (1.02, h * .62), (.9, h * .93), (.7, h)]
        for a in range(3):
            for i in range(n):
                j = (i + 1) % n; (k0, y0), (k1, y1) = lv[a], lv[a + 1]; t = q.uniform(.82, 1.12); w = lambda i, k, yy: (math.sin(A[i]) * R[i] * k, yy + (math.sin(i * 2.4 + seed) * .06 * h if yy > 0 else 0), math.cos(A[i]) * R[i] * k); m = (A[i] + A[j] + (2 * pi if j == 0 else 0)) / 2; ps = [w(i, k0, y0), w(j, k0, y0), w(j, k1, y1), w(i, k1, y1)]; n_ = (Vector(ps[1]) - Vector(ps[0])).cross(Vector(ps[3]) - Vector(ps[0])).normalized(); n_ = n_ if n_.dot(Vector((math.sin(m), .3, math.cos(m)))) > 0 else -n_; poly(ps, [c * t * (1.12 if a else 1) for c in hexc(col)], PLAIN, [((p[0] + p[2]) / 3, p[1] / 3) for p in ps], n_)
        poly([(math.sin(A[i]) * R[i] * .7, h + math.sin(i * 2.4 + seed) * .06 * h, math.cos(A[i]) * R[i] * .7) for i in range(n)], [c * 1.25 for c in hexc(col)], PLAIN, [(math.sin(a) * r / 3, math.cos(a) * r / 3) for a in A], Vector((0, 1, 0)))
def tube(pts, r0, r1, col, lay=WOOD, n=6, glow=0): # böjd gren eller ben
    pts = [Vector(p) for p in pts]; b = [];  ps, ns, ts, fs = [], [], [], []; l = 0
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = d.cross(Vector((0, 1, .01))).normalized(); v = d.cross(u); r = r0 + (r1 - r0) * i / (len(pts) - 1); l += (p - pts[i - 1]).length if i else 0
        for j in range(n + 1): a = j / n * 2 * pi; q = u * math.cos(a) + v * math.sin(a); ps.append(p + q * r); ns.append(q); ts.append((j / n * .5, l / 2.2))
    m = n + 1
    for i in range(len(pts) - 1): fs += [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for j in range(n)]
    add(ps, ns, ts, fs, col, lay)
def bone(p, q, r=.14, col='#e2d5b4'):
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); s = d.cross(Vector((0, 1, .02))).normalized(); tube([p, p.lerp(q, .15), p.lerp(q, .5), p.lerp(q, .85), q], r, r, col, PLAIN)
    for e in (p, q):
        for k in (-1, 1): c = e + s * r * .9 * k; box(c.x, c.y, c.z, r * 2.3, r * 2.1, r * 2.3, col, PLAIN, r * .9)
def nest():
    q = random.Random(3); g = '#6b6964'
    for i in range(17): a = i / 17 * 2 * pi; r = 8 + q.uniform(-.4, .6); rock(math.sin(a) * r, -.6, math.cos(a) * r, 1.9 * q.uniform(.85, 1.15), q.uniform(1.1, 1.7), g, i)
    for i in range(13): a = (i + .4) / 13 * 2 * pi; rock(math.sin(a) * 10, -.6, math.cos(a) * 10, q.uniform(1.1, 1.7), q.uniform(.8, 1.2), '#62605c', 40 + i)
    for x, z, r, h in ((5.6, -6.6, 2.2, 5.2), (8, -4.4, 1.8, 3.6), (2.9, -8.3, 1.8, 3.2), (9, -1.8, 1.4, 2.3), (6.2, -8.6, 1.7, 2.8)): rock(x, -.4, z, r, h, g, int(x * 10))
    n = 28; poly([(math.sin(i / n * 2 * pi) * 7.6, .12, math.cos(i / n * 2 * pi) * 7.6) for i in range(n)], '#4a4038', PLAIN, [(math.sin(i / n * 2 * pi) * 1.8, math.cos(i / n * 2 * pi) * 1.8) for i in range(n)], Vector((0, 1, 0)))
    for i in range(54): # flätade brända grenar
        a = i / 54 * 2 * pi * 5.2 + q.uniform(-.1, .1); l = q.uniform(.75, 1.15); r = 5.7 + q.uniform(-.6, .7); y = .35 + (i % 5) * .32; dr = q.uniform(-.6, .6); w = q.uniform(.14, .27)
        tube([(math.sin(a + l * (t - .5)) * (r + dr * (t - .5)), y + math.sin(t * 3 + i) * .18, math.cos(a + l * (t - .5)) * (r + dr * (t - .5))) for t in (0, .25, .5, .75, 1)], w, w * .55, ('#4a3a30', '#3b2e28', '#5a4536', '#2f2623')[i % 4])
        if i % 4 == 0: t = a + l * .2; box(math.sin(t) * r, y + w * .9, math.cos(t) * r, .3, .06, .16, '#ff6a1a', GLOW, .02)
    for a, s in ((-2.4, 1), (-1.75, 1.2), (-2.05, .8), (2.2, 1), (1.3, .9), (.6, .7), (-1, .75)): # grenar som spretar uppåt
        with at(math.sin(a) * 6.1, .9, math.cos(a) * 6.1, a, k=s): tube([(0, 0, 0), (.1, .9, .4), (-.05, 1.9, .7), (.25, 2.9, 1)], .24, .07, '#3b2e28'); tube([(0, 1.6, .6), (-.5, 2.2, .8), (-.6, 2.9, 1.1)], .13, .04, '#3b2e28'); tube([(.1, .8, .35), (.7, 1.3, .7), (1, 2, .8)], .13, .04, '#4a3a30')
    bone((-5.6, 1.7, 2.6), (-2.6, 1.6, 5.4), .27); bone((-5.9, .9, 3.6), (-4.4, .7, 6.3), .2); bone((.4, 1.5, 6), (3.4, 1.5, 5.2), .19); bone((5.4, 1.9, .4), (6, 2.1, -2.2), .2); bone((-3.6, 1.8, -4.8), (-5, 2, -3), .18); bone((1.6, 1.2, 8), (2.9, 1.2, 7.5), .1)
    for ang, y in ((.45, 1.9), (2.55, 1.9)): # ryggrad med revben längs kanten
        for i in range(8):
            t = ang + i * .13 if ang < 1 else ang - i * .13; x, z = math.sin(t) * 5.9, math.cos(t) * 5.9; h = y + math.sin(i / 7 * pi) * .5; box(x, h, z, .42, .4, .42, '#e2d5b4', PLAIN, .1); box(x, h + .35, z, .12, .5, .14, '#e2d5b4', PLAIN, .03, .5, .5)
            if 0 < i < 7: f = lambda r, yy: (math.sin(t) * r, yy, math.cos(t) * r); tube([f(5.9, h), f(5.3, h - .1), f(4.7, h - .6), f(4.6, h - 1.4)], .1, .03, '#e9dec2', PLAIN, 5)
    for x, z, r in ((-7.6, 3.2, -.6), (7.6, 3.4, .7)): # sköldar och svärd
        with at(x, 1.25, z, r, -1.2): poly([(math.sin(i / 10 * 2 * pi) * .75, math.cos(i / 10 * 2 * pi) * .75, .05) for i in range(10)], '#7a4a34', WOOD, None, Vector((0, 0, 1))); [box(math.sin(i / 10 * 2 * pi) * .75, math.cos(i / 10 * 2 * pi) * .75, .05, .3, .3, .14, '#80838a', PLAIN, .05) for i in range(10)]; box(0, 0, .12, .3, .3, .16, '#9a9da4', PLAIN, .08)
        with at(x * .93, 1.2, z + 2, r * 2, 0): box(0, 0, 0, .12, .05, 1.5, '#a5a8ae', PLAIN, .01); box(0, 0, -.75, .5, .08, .1, '#8a6a30', PLAIN, .02); box(0, 0, -.95, .09, .09, .35, '#5b3d26', PLAIN, .02)

# ---------------------------------------------------------------- ruinerna
CH = ('#3a2b22', '#4a3424', '#5d4029', '#2b211c')
def rwall(w, h0, h1, t, st, lo, seed, b=.55, hole=None): # trasig mur längs x: blockbreda pelare med ojämn topp, utsidan mot +z
    w -= .08; q = random.Random(seed); n = max(2, round(w / b)); hs = []
    for i in range(n): f = (i + .5) / n; hs.append(max(.4, round((h0 + (h1 - h0) * f + q.uniform(-.7, .5)) / .42) * .42))
    if hole: hs = [hole[2] if hole[0] < (i + .5) / n < hole[1] else v for i, v in enumerate(hs)]
    i = 0
    while i < n:
        j = i
        while j + 1 < n and hs[j + 1] == hs[i]: j += 1
        x0, x1 = -w / 2 + w * i / n, -w / 2 + w * (j + 1) / n; box((x0 + x1) / 2, hs[i] / 2, 0, x1 - x0, hs[i], t, st, STONE, 0, cell=1.4); box((x0 + x1) / 2 + q.uniform(-.05, .05), hs[i] - .12, 0, x1 - x0 + .05, .4, t + .1, lo, PLAIN, .07, jit=.05); i = j + 1
def rubble(r0, r1, n, col, seed, planks=8, big=.75):
    q = random.Random(seed)
    for i in range(n):
        a, r = q.uniform(0, 6.283), q.uniform(r0, r1); k = q.uniform(.3, big)
        with at(math.sin(a) * r, k * .3, math.cos(a) * r, q.uniform(0, 3), q.uniform(-.3, .3), q.uniform(-.3, .3)): box(0, 0, 0, k * 1.4, k * .8, k, col, PLAIN, .07, jit=.04)
    for i in range(planks):
        a, r, l = q.uniform(0, 6.283), q.uniform(r0 * .8, r1 + .4), q.uniform(.9, 2.2); b = q.uniform(0, 6.283); x, z = math.sin(a) * r, math.cos(a) * r; beam((x, .1, z), (x + math.sin(b) * l, q.uniform(.1, .7), z + math.cos(b) * l), .2, .09, CH[i % 4])
def ember(r, n, seed, y=.12):
    q = random.Random(seed); poly([(math.sin(i / 14 * 6.283) * r * q.uniform(.85, 1.1), .05, math.cos(i / 14 * 6.283) * r * q.uniform(.85, 1.1)) for i in range(14)], '#2c2622', PLAIN, None, Vector((0, 1, 0)))
    for i in range(n): a, d = q.uniform(0, 6.283), q.uniform(0, r * .75); box(math.sin(a) * d, y, math.cos(a) * d, q.uniform(.12, .34), .1, q.uniform(.1, .22), '#ff5a14' if i % 3 else '#ffa03a', GLOW, 0)
def burnt(x0, z0, x1, z1, h, seed, n=7): # nedfallna bjälkar
    q = random.Random(seed)
    for i in range(n): a = q.uniform(0, 6.283); beam((q.uniform(x0, x1), .15, q.uniform(z0, z1)), (q.uniform(x0, x1), q.uniform(.5, h), q.uniform(z0, z1)), .19, None, CH[i % 4])
def patch(x, y, z, w, rows, ry, rx, lay=TILES + TEAM, col='#ffffff'): # avbruten takbit
    with at(x, y, z, ry, rx):
        for i in range(rows):
            k = w * (1 - i / rows * .55); o = rnd.uniform(-.1, .1) * w; box(o, .05 * (i % 2), -i * .42, k, .1, .5, (lambda t: [c * t for c in hexc(col)])(rnd.uniform(.75, 1)), lay, 0, uvs=3.5)
        for e in (-.35, 0, .3): beam((e * w, -.08, .3), (e * w, -.08, -rows * .42 - .5), .12, None, CH[1])
def rtower(evil):
    st, lo = ('#7f8080', '#8e908e') if evil else ('#aaa38f', '#b9b29d'); s = 3.9
    for i, (a, b, hole) in enumerate(((3.2, 1.6, (.32, .68, .5)), (1.6, 3.6, None), (3.6, 5.6, None), (5.6, 3.2, (.3, .6, 2.6)))):
        with at(ry=(0, pi / 2, pi, -pi / 2)[i]):
            with at(0, 0, s / 2 - .3): rwall(s, b if i in () else a, b, .6, st, lo, 20 + i, hole=hole)
            for j in range(4):
                if i or j not in (1, 2): box(-1.6 + j * 1.07, .4, s / 2 + .08, 1.03, .85, .5, lo, PLAIN, .12, jit=.06)
    box(-1.2, 3.3, -1.1, 2, .14, 1.5, CH[2], WOOD, 0); beam((-1.75, 3.2, -1.75), (-1.75, 6.2, -1.75), .28, None, CH[2]); beam((-1.75, 5.9, -1.75), (.2, 5.4, -1.8), .2, None, CH[0]); beam((-1.75, 5.5, -1.75), (-1.9, 4.9, .3), .2, None, CH[1]); patch(-1.5, 5.75, -.9, 2.3, 4, -.7, .55)
    patch(3, .75, 1.4, 2.2, 4, .9, .3); burnt(-1.3, -1.3, 1.3, 1.6, 3, 5); ember(1.6, 12, 3); rubble(2.4, 4.4, 20, lo, 8 + evil, 9)
def rhouse(W, D, h, rh, stone, seed, thatch='#7d6236'):
    pl, st = '#b7ab8e', '#85827b'
    for i, (w, r, a, b, hole) in enumerate(((W, 0, h, h * .9, (.38, .66, .3)), (D, pi / 2, h * .5, h * .35, None), (W, pi, h, h, None), (D, -pi / 2, h, h * .7, (.35, .5, 1)))):
        with at(ry=r):
            with at(0, 0, (D if i % 2 == 0 else W) / 2 - .16): rwall(w, a, b, .32, st if stone else pl, st if stone else '#cfc4a6', seed + i, .45, hole)
    for a in (-1, 1):
        for b in (-1, 1): k = h if (a, b) != (1, 1) else h * .6; beam((a * W / 2, 0, b * D / 2), (a * W / 2, k + .1, b * D / 2), .26, None, CH[1])
    for z, k in ((-D / 2, 1), (-D / 4, .95), (D / 2, .9), (D / 5, .62)): # takstolar
        for e in (-1, 1):
            if (e, z) == (1, D / 2): continue
            beam((e * W / 2 * 1.1, h, z), (e * W / 2 * (1 - k), h + rh * k, z), .19, None, CH[int(z * 7) % 3])
    beam((-W / 2, h, -D / 2), (W / 2, h, -D / 2), .22, None, CH[1]); beam((0, h + rh, -D / 2 - .5), (.05, h + rh * .97, -D / 6), .24, None, CH[2]); beam((-W / 2, h, -D / 2), (-W / 2, h, D / 2), .22, None, CH[0]); beam((-W / 2 * .55, h + rh * .45, -D / 2 - .3), (-W / 2 * .55, h + rh * .45, D / 2 * .7), .13, None, CH[1])
    a = math.atan2(rh, W / 2); L_ = math.hypot(rh, W / 2)
    for e, z, w, n in ((-1, -D * .3, D * .45, 5), (1, -D * .36, D * .3, 4), (-1, D * .38, D * .2, 3)): # halm som blev kvar
        with at(e * W / 2 * 1.12, h - .1, z, e * pi / 2, 0):
            with at(rx=0): 
                for i in range(n): k = i / 5; zz = -k * W / 2 * 1.1; box(rnd.uniform(-.1, .1), k * rh * 1.1 + .16, zz, w * (1 - i * .1), .16, .62, (lambda t: [c * t for c in hexc(thatch)])(rnd.uniform(.75, 1)), THATCH, 0, uvs=3)
    chimney(-W * .2, -D * .24, 0, h + rh * .95, .7); burnt(-W * .35, -D * .35, W * .4, D * .4, h * 1.1, seed, 9); ember(W * .42, 14, seed); rubble(W * .6, W * .95 + .5, 13, '#8f8d86', seed, 10, .6); barrel(W / 2 + .5, D * .3, .9)
def rmill():
    st, lo = '#8c8b83', '#97958c'
    for i in range(8):
        with at(ry=i * pi / 4):
            with at(0, 0, 1.95): rwall(1.66, *((1.2, 1.6), (1.6, 2.6), (2.6, 4.4), (4.4, 5.2), (5.2, 4.8), (4.8, 3), (3, 2.2), (2.2, 1.2))[i], .42, st, lo, 60 + i, .5, (.3, .7, .4) if i == 0 else None)
    for i in range(3, 6): a = (i + .5) * pi / 4; beam((math.sin(a) * 1.9, 3.8, math.cos(a) * 1.9), (math.sin(a) * .5, 6.4, math.cos(a) * .5), .2, None, CH[i % 3])
    patch(-.2, 5, -1.5, 2.4, 4, pi, .7, TILES, '#6b4334'); beam((0, .6, 1), (.2, 6.9, -.6), .26, None, CH[1])
    with at(1.3, 2.6, 2.2, .5, -.5, .5): beam((0, -2.9, 0), (0, 3.2, 0), .24, .2, CH[2]); [beam((-.1, y, 0), (1, y, 0), .1, None, CH[1]) for y in (-2.4, -1.4, -.4, .6, 1.6, 2.6)]; poly([(.1, -2.3, .06), (.9, -2.2, .06), (.8, -.9, .06), (.1, -.4, .06)], '#b5a784', PLAIN); poly([(.1, .7, .06), (.7, .8, .06), (.9, 2.2, .06), (.1, 2.5, .06)], '#b5a784', PLAIN)
    with at(-3.3, .3, .8, 1, 1.4): beam((0, -1.8, 0), (0, 1.8, 0), .2, .16, CH[1]); [beam((0, y, 0), (.9, y, 0), .09, None, CH[2]) for y in (-1.4, -.6, .3, 1.2)]
    burnt(-1.2, -1.2, 1.2, 1.2, 2.6, 4); ember(1.6, 14, 6); rubble(2.5, 4.2, 18, lo, 31, 9)
def rfort():
    st, lo = '#7f7f79', '#8c8c85'; q = 4.6
    for i, (a, b, hole) in enumerate(((1.8, 1.4, (.28, .72, .45)), (1.2, 2.8, None), (2.8, 2.6, (.6, .8, .8)), (2.4, 1.4, None))):
        with at(ry=(0, pi / 2, pi, -pi / 2)[i]):
            with at(0, 0, q): rwall(7, a, b, .8, st, lo, 70 + i, .6, hole)
    for k, (x, z, h) in enumerate(((-1, 1, 2.4), (1, 1, 1.6), (-1, -1, 5), (1, -1, 3.4))):
        with at(x * q, 0, z * q):
            for i in range(4):
                with at(ry=i * pi / 2):
                    with at(0, 0, 1): rwall(2.5, h * rnd.uniform(.7, 1.1), h * rnd.uniform(.7, 1.1), .5, st, lo, 80 + k * 4 + i, .5)
            [box(a * 1.25, .4, b * 1.25, .7, .85, .7, lo, PLAIN, .12, jit=.06) for a in (-1, 1) for b in (-1, 1)]; ember(1.1, 4, k, .3)
    beam((-5.6, 4.4, -5.6), (-5.6, 7, -5.6), .24, None, CH[2]); beam((-3.6, 4, -5.6), (-3.8, 6.2, -5.5), .24, None, CH[1]); beam((-5.7, 6.6, -5.6), (-3.4, 6, -5.5), .2, None, CH[0]); patch(-4.6, 6.2, -4.7, 2.8, 5, 0, .5); patch(5.8, .9, 2.4, 2.6, 5, 1.2, .35); patch(-2.2, .7, 6.2, 2.4, 4, -.3, .3)
    burnt(-3, -3, 3, 3, 2.4, 9, 12); ember(3.4, 26, 9); rubble(1.5, 7.4, 34, lo, 41, 18, .9); frise(3, 6.9, -.4, 3)
def rcastle(evil):
    st, lo = ('#5c5a5b', '#6a6868') if evil else ('#a39a85', '#b2a994'); q = 9
    for i, (a, b, hole) in enumerate(((3, 2.4, (.38, .62, .5)), (2, 5, None), (5, 4.6, (.55, .7, 1.2)), (4.4, 2.2, None))):
        with at(ry=(0, pi / 2, pi, -pi / 2)[i]):
            with at(0, 0, q): rwall(14.4, a, b, 1.2, st, lo, 170 + i, .8, hole)
    for k, (x, z, h) in enumerate(((-1, 1, 4), (1, 1, 2.6), (-1, -1, 7.5), (1, -1, 5.4))):
        with at(x * q, 0, z * q):
            for i in range(4):
                with at(ry=i * pi / 2):
                    with at(0, 0, 1.75): rwall(4.2, h * rnd.uniform(.7, 1.1), h * rnd.uniform(.7, 1.1), .7, st, lo, 180 + k * 4 + i, .7)
            [box(a * 2.1, .5, b * 2.1, 1, 1.1, 1, lo, PLAIN, .14, jit=.08) for a in (-1, 1) for b in (-1, 1)]
    with at(0, 0, -1.5):
        for i, (a, b) in enumerate(((3, 4.5), (4.5, 7), (7, 9), (9, 3))):
            with at(ry=i * pi / 2):
                with at(0, 0, 3.1): rwall(7, a, b, .8, st, lo, 200 + i, .75)
        burnt(-2.5, -2.5, 2.5, 2.5, 5, 21, 10)
    with at(-3.6, .6, 5.2, .5, 1.35): pyr(0, 0, 0, 1.3, 4.2, 6, 8, flare=1.2, hips=False)
    patch(-8, 7.6, -8, 4, 7, .4, .5); patch(9.5, 1.3, 5, 3.6, 7, 1.3, .4); patch(3.4, .9, 4.6, 3, 6, -.8, .3); ember(6.4, 46, 19); rubble(3, 13, 64, lo, 141, 26, 1.3)
# ---------------------------------------------------------------- uppdragens platser
def rope(p, q, sag=.3, w=.05, col='#b59a68', n=5): p, q = Vector(p), Vector(q); tube([p.lerp(q, i / n) - Vector((0, sag * 4 * (i / n) * (1 - i / n), 0)) for i in range(n + 1)], w, w, col, PLAIN, 4)
def depot():
    lo = '#8f938f'; box(0, .3, 0, 6.6, .6, 5.6, '#8a5f3c', WOOD, .03, along=0)
    for r, w, d in ((0, 6.6, 2.8), (pi, 6.6, 2.8), (pi / 2, 5.6, 3.3), (-pi / 2, 5.6, 3.3)):
        with at(ry=r): n = round(w / .8); [box(-w / 2 + w * (i + .5) / n, .33, d, w / n - .03, .7 + (i % 2) * .08, .55, lo, PLAIN, .12, jit=.05) for i in range(n) if not (r == 0 and i in (2, 3))]
    for i in range(2): box(-1.1, .16 + i * .22, 3.4 - i * .3, 1.7, .1, .36, '#8a5a34', WOOD, 0)
    with at(-.4, .6, -.3):
        for x in (-2.3, 0, 2.3):
            for z in (-1.6, 1.6): beam((x, 0, z), (x, 2.6, z), .28); box(x, .2, z, .5, .45, .5, lo, PLAIN, .08); [beam((x, 1.9, z), (x + e * .6, 2.6, z), .13) for e in ((-1, 1) if x == 0 else (1 if x < 0 else -1,))]
        for z in (-1.6, 1.6): beam((-2.6, 2.6, z), (2.6, 2.6, z), .24)
        for x in (-2.3, 2.3): beam((x, 2.6, -1.9), (x, 2.6, 1.9), .24); beam((x, 2.6, 0), (x, 3.9, 0), .18); [beam((x, 2.7, 0), (x, 3.4, e * .8), .12) for e in (-1, 1)]
        gable(0, 2.6, 0, 3.6, 4.8, 1.5, 5, WOOD, '#7d5636', .5, pi / 2, 0, .1, '#6b4a30', .14); [box(x, y, z, .95, .05, .8, c, PLAIN, 0) for x, y, z, c in ()]
        for x, k, c in ((-1.3, .5, '#a48a5c'), (.9, .35, '#9c8256'), (1.7, .7, '#8f7a55')): 
            with at(x, 2.62 + 1.5 * (1 - k) + .2, 1.8 * k * 1.05 + .06, 0, math.atan2(1.5, 1.8)): box(0, 0, 0, .9, .05, .8, c, PLAIN, 0)
        for x, z in ((-1.9, -1), (-1.2, -1.1), (-.5, -1)): barrel(x, z)
        barrel(-1.55, -1.05, 1, .9); barrel(-.85, -1.05, .95, .9); crate(1, -1, .8); crate(1.8, -.9, .8, .2); 
        with at(0, .8, 0): crate(1.35, -1, .7, .1)
        box(.4, .4, .6, 1, .8, .8, '#b3a886', PLAIN, .14); beam((.4, .82, .2), (.4, .82, 1), .06, None, '#7a6540'); beam((-.1, .82, .6), (.9, .82, .6), .06, None, '#7a6540')
    with at(0, .6, 0): crate(-2.7, 2, .7, .2); crate(-2, 2.1, .7); crate(1.5, 2.1, .7, .3); barrel(-2.9, .9); barrel(2.75, 1.9)
    with at(0, 1.3, 0): crate(-2.35, 2.05, .65, .1)
    for x in (.9, 3): beam((x, .5, 2.5), (x, 1.4, 2.5), .16)
    beam((.8, 1.25, 2.5), (3.1, 1.25, 2.5), .12); beam((2.9, .5, -2.3), (2.9, 2.9, -2.3), .16); beam((2.9, 2.75, -2.3), (3.6, 2.75, -2.3), .12)
    with at(3.5, 2.35, -2.6): lantern()
    for i in range(4): beam((2.9, .6, -1.4 + i * .3), (2.8, 2 + (i % 2) * .25, -1.4 + i * .3), .06); box(2.8, 2.25 + (i % 2) * .25, -1.4 + i * .3, .12, .4, .1, '#8f9298', PLAIN, 0, .1, .1)
    for y, n in ((0, 3), (1, 2), (2, 1)): [box(2.4 + (i - (n - 1) / 2) * .24, .72 + y * .19, .3 + (j - (n - 1) / 2) * .24, .24, .24, .24, '#33363b', PLAIN, .1) for i in range(n) for j in range(n)]
    barrel(1.6, 3.6); barrel(2.4, 3.5, 1.05); cart(3.6, 2.4, -.6); [box(-3.4 + i * .5, .25, 3.4, .6, .5, .45, '#c6b189', PLAIN, .16, jit=.05) for i in range(2)]; pennant(-2.7, 3.2, -.3, 2.4, .9)
def web(pts, c, col='#d9d6cf', rings=3): # spindelväv: trådar från mitten till fästena och bågar emellan
    c = Vector(c); pts = [Vector(p) for p in pts]
    for p in pts: tube([c, c.lerp(p, .5) - Vector((0, .06, 0)), p], .05, .09, col, PLAIN, 4)
    for a, b in zip(pts, pts[1:]):
        for r in range(1, rings + 1): f = r / (rings + .4); m = (c.lerp(a, f) + c.lerp(b, f)) / 2; tube([c.lerp(a, f), m.lerp(c, .16), c.lerp(b, f)], .035, .035, col, PLAIN, 3)
def egg(x, y, z, r, col='#d8d1bf', k=1.1):
    with at(x, y, z):
        n, m = 9, 6; ps, ns, fs = [], [], []
        for i in range(m + 1):
            for j in range(n): t, a = pi * i / m, 2 * pi * j / n; v = Vector((math.sin(t) * math.cos(a), math.cos(t) * k, math.sin(t) * math.sin(a))); ps.append(v * r); ns.append(v.normalized())
        for i in range(m): fs += [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for j in range(n)]
        add(ps, ns, [(p.x, p.y) for p in ps], fs, col, PLAIN)
def den():
    g, d = '#57575b', '#4b4b50'
    for x, z, r, h in ((-2.5, .9, 1.35, 2.4), (2.5, .9, 1.35, 2.5), (-2.6, -1.4, 1.6, 3), (2.7, -1.5, 1.6, 3.2), (0, -2.8, 2, 3), (-3.7, .1, 1, 1.5), (3.8, 0, 1, 1.7), (-3.3, 2.1, .95, 1.1), (3.2, 2.3, 1, 1.2), (-1.7, 3.1, .8, .45), (1.7, 3.2, .85, .5), (0, 3.5, 1, .3), (-3.6, -2.2, 1, 1.3), (3.7, -2.4, 1, 1.4)): rock(x, 0, z, r, h, g if h > 2 else d, int(x * 7 + z * 3) + 50)
    for x, y, z, r, h in ((-1.3, 2.7, .3, 1.7, 1), (1.1, 2.9, .5, 1.7, 1.1), (-.9, 3.1, -1.5, 1.8, 1.1), (1.3, 3.5, -1.3, 1.8, 1.2), (.3, 3.9, -2, 1.3, .9)): rock(x, y, z, r, h, g, int(x * 9) + 90)
    poly([(math.cos(pi * i / 8) * 1.5, .1 + math.sin(pi * i / 8) * 2.5, .3) for i in range(9)], '#0b0f0e', PLAIN, None, Vector((0, 0, 1))); poly([(math.cos(i / 10 * 6.283) * .75, .9 + math.sin(i / 10 * 6.283) * .6, .33) for i in range(10)], '#123a2c', GLOW, None, Vector((0, 0, 1)))
    web([(-1.7, 3.2, 1.9), (-2.6, 2.4, 1.6), (-2.5, 1.2, 2), (-1.8, .2, 2.4)], (-1.1, 1.8, 1.5)); web([(1.6, 3.4, 2), (2.5, 2.6, 1.7), (2.6, 1.2, 2.1), (1.7, .2, 2.5)], (1.1, 1.9, 1.5)); web([(3.1, 1.3, 2.9), (2.4, .1, 3.9), (3.8, .1, 3.2), (4.3, .6, 1.8)], (3.2, .8, 2.9)); web([(-3.2, 1.3, 2.7), (-4.2, .2, 2.9), (-3, .1, 3.5), (-2.3, .1, 3.2)], (-3.1, .7, 2.9)); web([(-2, 3.9, 1.6), (-.4, 3.9, 1.9), (.2, 3.95, .6), (-1.2, 4.3, -.4), (-2.6, 3.85, .4), (-2, 3.9, 1.6)], (-1.2, 3.95, .7)); web([(2.4, 4.6, -1), (3.6, 3.3, -1), (3.9, 1.8, .3), (2.6, 2.7, 1.2)], (3, 3.4, .1))
    for x, y, z, r in ((-1.7, .45, 2.2, .42), (-1.1, .35, 2.6, .34), (1.6, .45, 2.5, .48), (2.5, 2.85, .8, .42), (2.9, 3.6, -1.3, .5), (2.2, 3.6, -.7, .38), (-2.6, 2.75, 1, .36), (.8, .3, 3.1, .3)): egg(x, y, z, r)
    for x, y, z in ((-1.5, 2.2, 1.7), (-.6, 2.4, 1.9), (2, 2.1, 1.9)): egg(x, y, z, .2, '#cfc5ab', 1.9); beam((x, y + .3, z), (x, y + .9, z), .03, None, '#d9d6cf')
    bone((-.4, .25, 2.6), (.3, .22, 2.9), .07); bone((2.9, 1.3, 2.1), (3.5, 1.32, 2.4), .08); bone((-.2, .2, 3.1), (.4, .2, 2.6), .07)
def rune(k, col='#b56bff', w=.09): # en runa i rutan -0,5..0,5
    R = (((0, .5), (.35, .2), (0, -.1), (-.35, .2), (0, .5)), ((-.35, .4), (.35, -.4), (.35, .4), (-.35, -.4), (-.35, .4)), ((-.35, -.3), (0, .3), (.35, -.3)), ((0, -.5), (0, 0), (-.35, .45)), ((0, 0), (.35, .45)), ((-.35, .1), (-.35, -.3), (0, -.5), (.35, -.3), (.35, .1)))[k % 6]
    for a, b in zip(R, R[1:]): beam((*a, .02), (*b, .02), w, .05, col, 0, GLOW)
def obelisk(broken=False):
    st, lo = '#5a5860', '#68666c'; g = '#b56bff'
    for i, (s, y, h) in enumerate(((5, 0, .35), (3.9, .35, .4), (3, .75, .4), (2.4, 1.15, .75), (2.8, 1.9, .3), (2.3, 2.2, .3))): box(0, y + h / 2, 0, s, h, s, st if i % 2 else lo, STONE if i < 2 else PLAIN, .07)
    for r in range(4):
        with at(ry=r * pi / 2):
            for i in range(4): box(0, .12 + i * .25, 2.65 - i * .32, 1.5, .26, .4, lo, PLAIN, .05, jit=.02)
            for e in (-1, 1): beam((e * .92, .3, 2.75), (e * .92, 1.35, 1.35), .3, .34, st, .06, PLAIN)
            box(0, 1.55, 1.28, .8, 1.1, .2, lo, PLAIN, .05)
            if not broken:
                with at(0, 1.55, 1.4, k=.62): rune(r)
                [box(e * (.35 + .5), 1.5, 1.21, .12, .45, .06, g, GLOW, 0) for e in (-1, 1)]
    for x, z in ((-2.3, 2.3), (2.3, 2.3), (2.3, -2.3), (-2.3, -2.3)):
        box(x, .35, z, .9, .5, .9, lo, PLAIN, .08)
        if (x, z) == (-2.3, -2.3): box(x, 1.2, z, .6, 1.4, .6, st, PLAIN, .1, .7, .7, jit=.05)
        elif not broken: box(x, .95, z, .55, .25, .55, '#37313d', PLAIN, .05); [beam((x + a * .24, .8, z + b * .24), (x + a * .34, 1.4, z + b * .34), .08, None, '#37313d') for a in (-1, 1) for b in (-1, 1)]; box(x, 1.3, z, .3, .6, .3, '#c98bff', GLOW, .06, .2, .2)
    if broken:
        box(0, 3.3, 0, 1.6, 1.6, 1.6, st, STONE, .1, .97, .97); [box(rnd.uniform(-.5, .5), 4.1 + i * .1, rnd.uniform(-.5, .5), .8, .5, .7, lo, PLAIN, .1, jit=.12) for i in range(4)]
        with at(2.9, .75, .8, .7, 1.45): box(0, 0, 0, 1.4, 3.6, 1.4, st, STONE, .1, .85, .85); [at.__enter__ for _ in ()]
        with at(-2.6, .6, 1.8, -.6, 1.2): box(0, 0, 0, 1.2, 1.6, 1.2, lo, PLAIN, .1, .1, .1)
        rubble(2, 4.4, 22, lo, 77, 0); return
    box(0, 6, 0, 1.95, 7, 1.95, st, STONE, .1, .72, .72, cell=1.2); box(0, 10.2, 0, 1.55, 1.5, 1.55, lo, PLAIN, .06, .04, .04)
    for r in range(4):
        with at(ry=r * pi / 2):
            for i in range(6): f = i / 6; y = 3.2 + i * 1.05; z = .975 * (1 - .28 * (y - 2.5) / 7) + .02; [at(0, y, z, 0, -.04, 0, .85)] and None
            for i in range(6):
                y = 3.2 + i * 1.05; z = .975 * (1 - .28 * (y - 2.5) / 7) + .02
                with at(0, y, z, 0, -.04, 0, .86 - i * .04): rune(i + r)
            for e in (-1, 1):
                for i in range(5): y = 3 + i * 1.4; w = .975 * (1 - .28 * (y - 2.5) / 7); box(e * (w - .06), y, w - .06, .3, 1.25, .3, lo, PLAIN, .07, jit=.03)
def beacon(lit):
    st, lo = '#b3ad9b', '#c1bba8'; s, h = 3, 3.4; box(0, h / 2, 0, s, h, s, st, STONE, .06, .88, .88, cell=1.1)
    for i in range(4):
        with at(ry=i * pi / 2):
            [box(-1.15 + j * 1.15, .3, s / 2 + .05, 1.1, .65, .4, lo, PLAIN, .1, jit=.04) for j in range(3)]; [box(1.45 - y * .06, .5 + y * .75, 1.45 - y * .06, .85 - y * .1, .74, .85 - y * .1, lo, PLAIN, .09, jit=.03) for y in range(4)]
    corbels(0, h - .25, 0, 2.6, 2.6, 3); box(0, h + .1, 0, 3.3, .5, 3.3, lo, PLAIN, .08); crown(0, h + .3, 0, 3.3, 3.3, lo, .62, .65, .4, .8); box(0, h + .4, 0, 1.5, .25, 1.5, lo, PLAIN, .08)
    for i in range(9):
        a = i / 9 * 6.283; q = lambda r, y: (math.sin(a) * r, h + y, math.cos(a) * r); beam(q(.4, .55), q(.85, .95), .08, None, '#3a3634', lay=PLAIN); beam(q(.85, .95), q(1.02, 1.65), .08, None, '#3a3634', lay=PLAIN); b = a + 6.283 / 9; w = lambda r, y: (math.sin(b) * r, h + y, math.cos(b) * r); [beam(q(r, y), w(r, y), .08, None, '#3a3634', lay=PLAIN) for r, y in ((.86, .95), (.97, 1.4))]
    for i in range(6): a = i * 1.05; beam((math.sin(a) * .7, h + .75, math.cos(a) * .7), (-math.sin(a) * .45, h + 1.5, -math.cos(a) * .45), .24, None, '#5a3a24' if not lit else '#2f211a')
    if lit: ember_(h + 1.1)
    with at(-1.1, 0, 1.95): box(0, .7, 0, 1.4, .1, .8, '#8a5a34', WOOD, 0); [beam((a * .6, 0, b * .3), (a * .6, .7, b * .3), .12) for a in (-1, 1) for b in (-1, 1)]
    with at(-1.1, .72, 1.95, pi / 2, k=.75): logs(0, 0, 0, 3)
    for i in range(3): box(.7, .13 + i * .24, 2.4 - i * .3, 1.2, .26, .4, lo, PLAIN, .05)
    for e in (-.22, .22): beam((.7 + e, .7, 1.85), (.7 + e, h + .7, 1.6), .08)
    [beam((.45, 1 + i * .36, 1.84 - i * .03), (.95, 1 + i * .36, 1.84 - i * .03), .07) for i in range(8)]; beam((1.2, h + .3, -1.2), (1.2, h + 1.9, -1.2), .2); beam((1.2, h + 1.75, -1.2), (2.4, h + 1.95, -1.2), .15); beam((2.3, h + 1.9, -1.2), (2.3, h + .3, -1.2), .04, None, '#b59a68'); 
    with at(2.3, h - .1, -1.2, k=.45): logs(0, 0, .4, 3)
    frise(-2.1, -1.7, 1.2, 3, .8); frise(2.3, 2, -.7, 3, .8)
def ember_(y):
    for i in range(7): a = i * 2.4; r = .1 * i; box(math.sin(a) * r, y + .55 - i * .03, math.cos(a) * r, .5, 1.5 - i * .13, .5, '#ffb03a' if i % 2 else '#ff7a1e', GLOW, .08, .1, .1)
def stripes(pts0, pts1, col='#ffffff', n=None): # tältduk i ränder: lagfärg och krämvitt
    n = len(pts0) - 1; c = Vector((0, 1.2, 0))
    for i in range(n):
        q = [Vector(p) for p in (pts0[i], pts0[i + 1], pts1[i + 1], pts1[i])]; k = (q[1] - q[0]).cross(q[3] - q[0]).normalized(); k = k if k.dot(sum(q, Vector()) / 4 - c) > 0 else -k; t = i % 2; [poly([p + k * e * .025 for p in q], [1] * 3 if t else '#efe4c6', PLAIN + (TEAM if t else 0), None, k * e) for e in (1, -1)]
def tent(x, z, ry, k=1, w=2.1, l=2.8, h=1.9):
    with at(x, 0, z, ry, k=k):
        for e in (-1, 1): n = 6; stripes([(e * w / 2, .25, -l / 2 + l * i / n) for i in range(n + 1)], [(0, h, -l / 2 + l * i / n) for i in range(n + 1)]); poly([(e * w / 2, .25, -l / 2), (e * w / 2, .25, l / 2), (e * w * .56, 0, l / 2), (e * w * .56, 0, -l / 2)], '#c6b994', PLAIN, None, Vector((e, .1, 0)))
        poly([(-w * .5, 0, -l / 2 + .02), (w * .5, 0, -l / 2 + .02), (0, h, -l / 2 + .02)], '#b9ac88', PLAIN, None, Vector((0, 0, -1))); poly([(-w * .5, 0, l / 2 - .25), (w * .5, 0, l / 2 - .25), (0, h, l / 2 - .25)], '#1d1612', PLAIN, None, Vector((0, 0, 1)))
        for e in (-1, 1): poly([(e * w * .52, 0, l / 2), (e * w * .3, 0, l / 2 + .12), (0, h, l / 2 - .02)], '#cbbd97', PLAIN, None, Vector((0, .1, 1))); beam((e * -.2, h - .1, l / 2), (e * .16, h + .35, l / 2), .08); beam((e * w * .56, .05, l / 2 + .5), (0, h, l / 2), .04, None, '#b59a68')
        beam((0, h + .02, -l / 2 - .1), (0, h + .02, l / 2 + .1), .09); box(w * .26, h * .52, 0, .06, .5, .5, '#b89a68', PLAIN, 0)
def camp(big):
    R_ = 5.4 if big else 4.2; q = random.Random(4); n = 22; pt = [(math.sin(i / n * 6.283) * R_ * q.uniform(.95, 1.04), .14, math.cos(i / n * 6.283) * R_ * q.uniform(.95, 1.04)) for i in range(n)]
    poly(pt, '#7d6a4c', PLAIN, [(p[0] / 4, p[2] / 4) for p in pt], Vector((0, 1, 0)))
    for i in range(n): a = pt[i]; b = pt[(i + 1) % n]; m = (i + .5) / n * 6.283; beam((a[0], .08, a[2]), (b[0], .08, b[2]), .5, .28, '#7f8080', .06, PLAIN)
    with at(0, .1, 0):
        if big:
            n = 14; ang = [i / n * 6.283 + pi / n for i in range(n + 1)]; c = lambda r, y: [(math.sin(a) * r, y, math.cos(a) * r - 1.7) for a in ang]; r0, r1 = c(2.3, 0), c(2.2, 2)
            stripes(r0[:-1], r1[:-1]); stripes(c(2.45, 1.95), c(1, 3.1)); stripes(c(1, 3.1), c(.05, 4.4)); [poly([p, o, (o[0], o[1] - .4, o[2]), (p[0], p[1] - .28, p[2])], [.7] * 3, PLAIN + TEAM, None, Vector((math.sin(ang[i]), 0, math.cos(ang[i])))) for i, (p, o) in enumerate(zip(c(2.48, 1.97), c(2.48, 1.97)[1:]))]
            poly([(-.55, .02, .66), (.55, .02, .66), (.35, 1.7, .6), (-.35, 1.7, .6)], '#1d1612', PLAIN, None, Vector((0, 0, 1))); beam((0, 4.2, -1.7), (0, 5.1, -1.7), .12); [beam((math.sin(a) * 2.45, .3, math.cos(a) * 2.45 - 1.7), (math.sin(a) * 2.45, 2.4, math.cos(a) * 2.45 - 1.7), .1) for a in ang[1:-1:2]]; [beam((math.sin(a) * 2.45, 2.2, math.cos(a) * 2.45 - 1.7), (math.sin(a) * 3.3, .05, math.cos(a) * 3.3 - 1.7), .04, None, '#b59a68') for a in ang[1:-1:2]]
            tent(-3, 1.3, .9, 1.05); tent(3, 1.3, -.9, 1.05); fx, fz = 0, 2.4; crate(1.9, .5, .6); crate(2.3, .3, .55, .4); barrel(2.1, 3.3)
        else: tent(-2.1, -.9, .8, 1.05); tent(2.1, -1, -.8, 1.05); tent(0, -2.4, 0, 1.15); fx, fz = 0, .9; crate(2.7, 1.3, .6); barrel(2.4, 2)
        for i in range(9): a = i / 9 * 6.283; box(fx + math.sin(a) * .62, .1, fz + math.cos(a) * .62, .34, .3, .3, '#83868a', PLAIN, .08, jit=.03)
        for i in range(5): a = i * 1.257; beam((fx + math.sin(a) * .4, .08, fz + math.cos(a) * .4), (fx, .55, fz), .12, None, '#3b271b')
        for i in range(4): a = i * 1.6; box(fx + math.sin(a) * .13, .5, fz + math.cos(a) * .13, .26, .75 - i * .1, .26, '#ffb03a' if i % 2 else '#ff7a1e', GLOW, 0, .1, .1)
        for e in (-1, 1): [beam((fx + e * .95 + k * .2, 0, fz), (fx + e * .95 - k * .1, 1.35, fz), .08) for k in (-1, 1)]
        beam((fx - 1.1, 1.2, fz), (fx + 1.1, 1.2, fz), .07); egg(fx, .95, fz, .24, '#2b2d31', .85); logs(-1.6, 3 if big else 2.4, 1.2, 2); box(1.2, .22, 3.6 if big else 2.7, .5, .45, .5, '#8a5a34', WOOD, .08)
        m = 14 if big else 11; ps = [(math.sin(a) * (R_ - .35), math.cos(a) * (R_ - .35)) for a in [.35 + i / (m - 1) * 5.58 for i in range(m)]]
        for i, (x, z) in enumerate(ps):
            beam((x, 0, z), (x, 1.1, z), .17); box(x, 1.25, z, .17, .35, .17, '#c79a66', PLAIN, 0, .1, .1)
            if i: rope((ps[i - 1][0], .95, ps[i - 1][1]), (x, .95, z), .12, .035)
            if i % 3 == 1: 
                with at((x + ps[i - 1][0]) / 2, .85, (z + ps[i - 1][1]) / 2, math.atan2(x, z)): [poly([(-.45, 0, 0), (.45, 0, 0), (.38, -.6, .05), (0, -.72, .03), (-.4, -.55, .05)], '#7a5232', PLAIN, None, Vector((0, 0, e))) for e in (1, -1)]
        pennant(-1.4 if big else 1.2, 0, -3.9 if big else -2.8, 3.4 if big else 3, 1.1)
def ship():
    # skrovet: tvärsnitt från akter (-z) till för (+z)
    S_ = [(-5.6, 1.25, 2.9, .9), (-4.6, 1.5, 2.8, .4), (-3, 1.75, 2.2, .1), (-1, 1.85, 1.75, 0), (1.2, 1.8, 1.7, 0), (3.2, 1.45, 1.95, .15), (4.6, .85, 2.3, .6), (5.5, .08, 2.6, 1.3)]; m = 5; R_ = []
    for z, w, top, bot in S_: R_.append([(w * math.sin(min(1, j / m * 1.15) * pi / 2) ** .7 * (1 - .06 * (j == m)), bot + (top - bot) * (j / m) ** 1.15, z) for j in range(m + 1)])
    for e in (-1, 1):
        for i in range(len(S_) - 1):
            for j in range(m):
                a, b, c, d = R_[i][j], R_[i + 1][j], R_[i + 1][j + 1], R_[i][j + 1]; q = [(p[0] * e, p[1], p[2]) for p in (a, b, c, d)]; n = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[3]) - Vector(q[0])); n = n.normalized() if n.length > 1e-6 else Vector((e, 0, 0)); n = n if n.x * e > 0 else -n; poly(q, ('#6b4a32', '#76523a')[j % 2], WOOD, [(p[2] / 2.2, p[1] / 2.2) for p in q], n)
            t = lambda k, up=0: (R_[i + k][m][0] * e, R_[i + k][m][1] + up, S_[i + k][0]); beam(t(0, .05), t(1, .05), .2, .22, '#4a4d54', .05, PLAIN); f = lambda k: ((R_[i + k][3][0] + .04) * e, R_[i + k][3][1], S_[i + k][0]); beam(f(0), f(1), .12, .16, '#4a4d54', 0, PLAIN)
        for i in range(1, 6): [beam((R_[i][j][0] * e * 1.01, R_[i][j][1], S_[i][0]), (R_[i][j + 1][0] * e * 1.01, R_[i][j + 1][1], S_[i][0]), .14, .12, '#4a4d54', 0, PLAIN) for j in range(1, m)]
        for i in range(5): z = -2.4 + i * 1.15; box(e * 1.78, 1.15, z, .14, .5, .5, '#2a201b', PLAIN, 0); beam((e * 1.7, 1.15, z), (e * 2.3, 1.18, z), .24, None, '#34373d', .05, PLAIN); [box(e * 1.86, 1.15 + k * .3, z, .1, .08, .66, '#8a5f3c', WOOD, 0) for k in (-1, 1)]
        for i in range(3): box(e * 1.84, 1.62, -1.8 + i * 1.7, .1, .5, .4, [.8] * 3, PLAIN + TEAM, .05); box(e * 1.9, 1.62, -1.8 + i * 1.7, .1, .16, .14, '#8f9298', PLAIN, 0)
    poly([(R_[0][j][0] * e, R_[0][j][1], -5.6) for e, js in ((1, range(m + 1)), (-1, range(m, -1, -1))) for j in js], '#6b4a32', WOOD, None, Vector((0, 0, -1)))
    box(0, 1.4, .8, 3.3, .1, 6.4, '#96683f', WOOD, 0, along=2); box(0, 1.55, 4, 2, .1, 1.4, '#96683f', WOOD, 0, along=2)
    box(0, 2.6, -4.1, 3, 1.5, 2.7, '#7d5636', WOOD, .05); box(0, 3.4, -4.1, 3.3, .12, 3, '#96683f', WOOD, 0, along=2); [box(e * 1.62, 3.7, -4.1, .1, .5, 3, '#6b4a30', WOOD, 0) for e in (-1, 1)]; box(0, 3.7, -5.58, 3.3, .5, .1, '#6b4a30', WOOD, 0); [box(x, 2.6, -5.5, .5, .6, .1, '#ffc56b', GLOW, 0) for x in (-.8, 0, .8)]; [box(e * 1.53, 2.6, z, .08, .55, .4, '#ffc56b', GLOW, 0) for e in (-1, 1) for z in (-4.6, -3.7)]; [beam((x, 3.4, -5.6), (x, 4.3, -5.6), .1, None, '#4a4d54', lay=PLAIN) for x in (-1.6, 1.6)]; [box(x, 4.4, -5.6, .24, .34, .24, '#ffb44a', GLOW, 0) for x in (-1.6, 1.6)]
    with at(0, 1.45, -2.72): arch(.7, 1.3, None, None, .1)
    [beam((x, 3.45, -2.62), (x, 3.95, -2.62), .08) for x in (-1.4, -.9, -.4, .1, .6, 1.1, 1.5)]; beam((-1.6, 3.95, -2.62), (1.6, 3.95, -2.62), .1); box(0, 1.5, 1.7, 1, .08, 1, '#3a2b20', PLAIN, 0); 
    with at(0, 1.45, 0): barrel(-1, .6, .8); barrel(1.1, 2.3, .8); crate(1, -.9, .6); 
    for z, h, sails_ in ((-4.1, 6.4, ()), (-.1, 10, ((2.7, 5.9, 4.4), (6.3, 8.5, 3.2))), (3.3, 7.8, ((2.7, 5, 3.6), (5.3, 7, 2.6)))):
        beam((0, 1.4 if z > -4 else 3.4, z), (0, h, z), .3 if z == -.1 else .24, None, '#7d5636', .06); [box(0, y, z, .4, .14, .4, '#4a4d54', PLAIN, .05) for y in (h * .35, h * .62)]
        for y0, y1, w in sails_:
            beam((-w / 2 - .25, y1, z + .22), (w / 2 + .25, y1, z + .22), .15); n, k = 4, 4; f = lambda u, v: (u * w * (.5 + .05 * v), y1 - (y1 - y0) * v - (.14 * (1 - u * u) if v == 1 else 0) * -1, z + .25 + .85 * math.sin(v * 2.6) * (1 - u * u * .45))
            for i in range(n):
                for j in range(k):
                    u0, u1, v0, v1 = i / n * 2 - 1, (i + 1) / n * 2 - 1, j / k, (j + 1) / k; q = [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)]; nn = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[2]) - Vector(q[0])).normalized(); nn = nn if nn.z > 0 else -nn
                    for e in (1, -1): poly([Vector(p) + Vector((0, 0, .03 * e)) for p in q], [.95 if i % 2 else .78] * 3, PLAIN + TEAM, None, nn * e)
        for e in (-1, 1):
            for k in (-.5, .5): tube([(0, h * .72, z), (e * (1.75 if abs(z) < 3 else 1.4), 1.9 if z > -4 else 3.6, z + k)], .035, .035, '#a88d5c', PLAIN, 3)
            if z > -4: [beam((e * 1.72 * (1 - t) , 1.9 + (h * .72 - 1.9) * t, z - .5 * (1 - t)), (e * 1.72 * (1 - t), 1.9 + (h * .72 - 1.9) * t, z + .5 * (1 - t)), .03, None, '#a88d5c') for t in (.12, .24, .36, .48, .6)]
        pennant(0, h - .3, z, .9, 1)
    [poly([(0, 6, -4.1 + .1 * e), (0, 3.9, -5.7), (0, 4.1, -2.7)], [.8] * 3, PLAIN + TEAM, None, Vector((e, 0, 0))) for e in (1, -1)]; box(0, 9, -.1, .8, .35, .8, '#7d5636', WOOD, 0); beam((0, 2.2, 4.6), (0, 3.5, 7.6), .22, None, '#7d5636', .05); [[poly([(0, a, 3.5), (0, 2.9, 4.6 + b), (0, 3.2 , 6 + b)], [.85] * 3, PLAIN + TEAM, None, Vector((e, 0, 0))) for e in (1, -1)] for a, b in ((6.6, .9), (4.8, 0))]; rope((0, 7.6, 3.3), (0, 3.5, 7.5), .1); rope((0, 9.7, -.1), (0, 7.6, 3.3), .3); rope((0, 9.7, -.1), (0, 6.2, -4.1), .4)
    with at(0, 2.75, 5.75, 0, .15): box(0, 0, .1, .6, .6, .9, '#8f8a7a', PLAIN, .12); box(0, -.05, .75, .42, .34, .7, '#8f8a7a', PLAIN, .08); box(0, -.32, .6, .34, .12, .7, '#6f6a5c', PLAIN, 0); [box(e * .24, .14, .5, .1, .1, .16, '#ff5a2a', GLOW, 0) for e in (-1, 1)]; [beam((e * .2, .2, -.1), (e * .5, .7, -.7), .13, None, '#b8b19c', .0, PLAIN, .2) for e in (-1, 1)]
    [beam((0, 2 - i * .4, 5.4 - i * .25), (0, 1.95 - i * .4, 6 - i * .25), .16, None, '#8f9298', 0, PLAIN, .05) for i in range(4)]
def wagon():
    def wheel(x, z, r):
        n = 10
        for i in range(n):
            a, b = i / n * 6.283, (i + 1) / n * 6.283; beam((x, r + math.cos(a) * r * .9, z + math.sin(a) * r * .9), (x, r + math.cos(b) * r * .9, z + math.sin(b) * r * .9), .2, .16, '#4a4d54' if i % 2 else '#6b4a30', 0, PLAIN if i % 2 else WOOD)
            if i % 2 == 0: beam((x, r, z), (x, r + math.cos(a) * r * .9, z + math.sin(a) * r * .9), .07)
        box(x, r, z, .34, .24, .24, '#8f9298', PLAIN, .05)
    [wheel(e * 1.02, z, r) for e in (-1, 1) for z, r in ((1.15, .55), (-1.15, .66))]; [beam((-1, y, z), (1, y, z), .14) for y, z in ((.55, 1.15), (.66, -1.15))]; box(0, .85, 0, 1.5, .16, 3.6, '#7d5636', WOOD, 0, along=2)
    for e in (-1, 1):
        with at(e * .82, 1.3, 0, 0, 0, -e * .12): box(0, 0, 0, .1, .85, 3.5, '#8a5f3c', WOOD, 0, along=2); [box(e * .05, y, 0, .06, .12, 3.55, '#4a4d54', PLAIN, 0) for y in (-.38, .42)]; [box(e * .06, 0, z, .07, .9, .13, '#5d4029', WOOD, 0) for z in (-1.6, -.5, .6, 1.6)]; box(e * .08, .05, .1, .06, .5, .42, [.9] * 3, PLAIN + TEAM, .03); box(e * .13, .05, .1, .08, .14, .14, '#8f9298', PLAIN, 0)
    [box(0, 1.3, z, 1.6, .8, .1, '#8a5f3c', WOOD, 0) for z in (-1.72, 1.72)]; box(0, 1.15, 2, 1.3, .1, .5, '#96683f', WOOD, 0); box(0, .85, 2.3, 1.4, .08, .5, '#7d5636', WOOD, 0); 
    for z in (.75, 1.6): [beam((math.cos(pi * i / 6) * .95, 1.65 + math.sin(pi * i / 6) * .6, z), (math.cos(pi * (i + 1) / 6) * .95, 1.65 + math.sin(pi * (i + 1) / 6) * .6, z), .12, .1, '#6b4a30') for i in range(6)]
    [beam((math.cos(pi * i / 6) * .95, 1.65 + math.sin(pi * i / 6) * .6, .65), (math.cos(pi * i / 6) * .95, 1.65 + math.sin(pi * i / 6) * .6, 1.7), .1, .06, '#4a4d54', lay=PLAIN) for i in range(1, 6)]
    with at(0, .95, 0): crate(-.35, .9, .7); crate(.4, 1, .6, .2); crate(-.3, -.2, .8); crate(.4, -.2, .75); barrel(.4, -1.2, .95, .1); barrel(-.38, -1.2, .95, .1)
    box(0, 1.95, -.2, 1.45, .5, 1.15, '#bfb187', PLAIN, .14, jit=.05); [beam((-.74, 2.22, z), (.74, 2.22, z), .06, None, '#8a7040') for z in (-.5, .1)]; beam((0, 2.23, -.8), (0, 2.23, .4), .06, None, '#8a7040')
    [beam((e * .35, .7, 1.9), (e * .35, .55, 3.6), .11) for e in (-1, 1)]; beam((-.6, .56, 3.4), (.6, .56, 3.4), .1); beam((-.75, 1.75, 1.75), (-1.1, 1.75, 1.9), .06, None, '#3b3d42', lay=PLAIN); box(-1.1, 1.5, 1.9, .18, .28, .18, '#ffb44a', GLOW, 0); pennant(.75, 1.6, -1.7, 1.3, .75)

def rsite():
    ember(2.6, 26, 5); burnt(-2, -2, 2, 2, 1.9, 15, 13); rubble(1.4, 3.7, 16, '#83827c', 55, 12, .7); patch(-1.6, .7, 1.2, 1.8, 3, .7, .35, WOOD, '#5d4029'); barrel(1.9, -1.5, .9); crate(-2.4, -1.4, .6, .4); beam((-2, 0, -2), (-2.1, 2.4, -2), .24, None, CH[2]); beam((2, 0, -1.9), (2.2, 1.7, -1.9), .24, None, CH[1])
def rden():
    q = random.Random(6); [rock(math.sin(i * 2.4) * (.9 + i * .22), 0, math.cos(i * 2.4) * (.9 + i * .22), q.uniform(.8, 1.4), q.uniform(.7, 2) * (1.3 - i * .06), '#4f4f54', 130 + i) for i in range(14)]; web([(-2.4, .9, 2), (-1, 1.8, 1.4), (.6, 1.4, 1.9), (.2, .1, 3)], (-.8, 1, 2.1)); [egg(x, .2, z, .3, '#8f8a7c', .7) for x, z in ((1.9, 2.6), (-2.2, 3), (.6, 3.2))]
# ---------------------------------------------------------------- naturen
LEAF = PLAIN + TEAM # bladen färgas per träd i spelet
def leaves(x, y, z, r, rows, seed, l=.62, flat=.82): # rosett av blad över en mörk kärna
    q = random.Random(seed); ps, ns, fs = [], [], []; n, m = 6, 3
    for i in range(m + 1):
        for j in range(n): t, a = pi * i / m, 2 * pi * (j + i * .5) / n; v = Vector((math.sin(t) * math.cos(a), math.cos(t) * flat, math.sin(t) * math.sin(a))); ps.append(v * r * .78 + Vector((x, y, z))); ns.append(v.normalized())
    for i in range(m): fs += [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for j in range(n)]
    add(ps, ns, [(0, 0)] * len(ps), fs, [.62] * 3, LEAF)
    for k in range(rows):
        t = .12 + k / rows * 2.0; c = max(3, round(2 * pi * math.sin(t) * 1.45)) if k else 4
        for i in range(c):
            a = i / c * 6.283 + k * .7 + q.uniform(-.15, .15); d = Vector((math.sin(t) * math.sin(a), math.cos(t) * flat, math.sin(t) * math.cos(a))); o = Vector((x, y, z)) + d * r * .86; dn = Vector((math.cos(t) * math.sin(a), -math.sin(t), math.cos(t) * math.cos(a))); tip = (dn * .8 + d * .55).normalized() * r * l * q.uniform(.85, 1.15); sd = d.cross(dn).normalized() * r * l * .5; mid = o + tip * .5 + d * r * .1; b = (1.05 - k / rows * .42) * q.uniform(.86, 1.1); nn = (d + Vector((0, .35, 0))).normalized()
            ps = [o - tip * .12, mid - sd, o + tip, mid + sd]; add(ps, [(nn - sd * .6).normalized() if j == 1 else (nn + sd * .6).normalized() if j == 3 else nn for j in range(4)], [(0, 0)] * 4, [[0, 1, 2], [0, 2, 3]], [min(1, b)] * 3, LEAF)
def roots(n, r, w, col, seed):
    q = random.Random(seed)
    for i in range(n): a = i / n * 6.283 + q.uniform(-.3, .3); l = r * q.uniform(.8, 1.2); f = lambda k, y: (math.sin(a + k * .2) * l * k, y, math.cos(a + k * .2) * l * k); tube([f(.12, w * 1.7), f(.4, w * .75), f(.75, .08), f(1.1, -.12)], w * .62, w * .2, col, WOOD, 5)
def oak():
    b = '#74563c'; tube([(0, -.2, 0), (.03, .6, .02), (-.04, 1.3, 0), (.03, 2, .02)], .42, .27, b, WOOD, 8); roots(6, .95, .3, b, 2); B = [(-1.35, 2.75, .35, .78), (1.4, 2.7, .3, .76), (-.75, 3.45, -.3, .82), (.75, 3.5, -.25, .84), (0, 4.05, .05, .82), (.05, 2.95, 1.0, .84), (-.35, 2.75, -1.25, .74), (.95, 2.6, -1.1, .7), (-1.05, 2.35, 1.05, .56), (1.15, 2.35, 1.1, .56)]
    for i, (x, y, z, r) in enumerate(B):
        if i not in (4, 5): tube([(0, 1.15 + (i % 3) * .28, 0), (x * .45, 1.75 + (i % 2) * .2, z * .45), (x * .9, y - r * .5, z * .9)], .15, .06, b, WOOD, 4)
        leaves(x, y, z, r, 4, i)
    tube([(.6, 1.9, .3), (1.2, 1.75, .8), (1.7, 1.9, 1.1)], .06, .02, b, WOOD, 3)
def pine():
    b = '#6b4b34'; tube([(0, -.2, 0), (.02, 1.2, 0), (0, 5, 0)], .3, .05, b, WOOD, 7); roots(5, .7, .22, b, 5); q = random.Random(8); T_ = 8
    for k in range(T_):
        f = k / T_; y = 1.55 + f * 4; r = 1.62 * (1 - f) ** .9 + .12; c = 7 if k < 5 else 5
        for i in range(c):
            a = i / c * 6.283 + k * .45 + q.uniform(-.08, .08); rr = r * q.uniform(.9, 1.1); u, w = Vector((math.sin(a), 0, math.cos(a))), Vector((math.cos(a), 0, -math.sin(a))); dr = .55 * rr; Q = lambda t, s: u * rr * t + w * s * rr + Vector((0, y + .28 * (1 - f) - dr * t ** 1.35 - abs(s) * .35 * rr, 0)); e = 1.05
            pts = [Q(0, 0), Q(.36, -.36 * e), Q(.42, -.24 * e), Q(.68, -.4 * e), Q(.7, -.22 * e), Q(.93, -.27 * e), Q(.9, -.11), Q(1.08, 0), Q(.9, .11), Q(.93, .27 * e), Q(.7, .22 * e), Q(.68, .4 * e), Q(.42, .24 * e), Q(.36, .36 * e)]; n = (u * .55 + Vector((0, 1, 0))).normalized(); N_ = [(n + w * (.5 if j > 7 else -.5 if 0 < j < 7 else 0)).normalized() for j in range(len(pts))]; g = q.uniform(.82, 1.05)
            m = Q(.55, 0); add(pts + [m], N_ + [n], [(0, 0)] * (len(pts) + 1), [[len(pts), j, (j + 1) % len(pts)] for j in range(len(pts))], [g] * 3, LEAF)
            for j in range(len(pts)): K[len(K) - len(pts) - 1 + j] = [g * (.62 if j == 0 else 1.0 if j % 2 else .84)] * 3
def tuft(x, z, k, seed, y=0, col='#6d7d34'):
    q = random.Random(seed)
    for i in range(6): a = i * 1.05; p = Vector((x + math.sin(a) * .06, y, z + math.cos(a) * .06)); t = p + Vector((math.sin(a) * k * .5, k * q.uniform(.7, 1.1), math.cos(a) * k * .5)); w = Vector((math.cos(a), 0, -math.sin(a))) * k * .09; [add([p - w, p + w, t], [Vector((0, 1, 0))] * 3, [(0, 0)] * 3, [[0, 1, 2]], col, PLAIN) for w in (w, -w)]
def bush():
    b = '#5f4430'; [tube([(0, 0, 0), (x * .4, .3, z * .4), (x, .7, z)], .1, .04, b, WOOD, 4) for x, z in ((-.7, .1), (.6, -.3), (.1, .6), (-.2, -.6))]
    for i, (x, y, z, r) in enumerate(((0, 1.05, -.1, .62), (-.75, .72, .1, .55), (.75, .75, -.15, .55), (.15, .6, .65, .56), (-.35, .62, -.7, .5), (-.5, .42, .7, .42), (.75, .45, .55, .42))): leaves(x, y, z, r, 4, 20 + i, .6)
    [tuft(x, z, .4, i) for i, (x, z) in enumerate(((1.2, .7), (-1.2, .8), (.2, 1.4)))]
def mossy(x, z, r, h, seed, y=0): # klippa med mossa på toppen
    i0 = len(P); rock(x, y, z, r, h, '#7f8080', seed); q = random.Random(seed); m = [c for c in hexc('#67743a')]
    for i in range(i0, len(P)):
        k = 1 if N[i].y > .8 else .55 if N[i].y > .3 and q.random() < .7 else 0
        if k: v = q.uniform(.85, 1.15); K[i] = [K[i][j] * (1 - k) + m[j] * k * v for j in range(3)]
def loak(): # enklare träd som ritas på håll
    b = '#74563c'; tube([(0, -.2, 0), (0, 2, 0)], .4, .2, b, WOOD, 5)
    for i, (x, y, z, r) in enumerate(((-1.15, 2.8, .4, .9), (1.2, 2.75, .35, .9), (0, 3.85, 0, .98), (.1, 2.85, 1.0, .85), (.2, 2.75, -1.15, .9))): leaves(x, y, z, r, 3, i, .78)
def lpine():
    b = '#6b4b34'; tube([(0, -.2, 0), (0, 2, 0)], .28, .16, b, WOOD, 5); T_ = 6
    for k in range(T_):
        f = k / T_; y = 1.5 + f * 3.9; r = 1.68 * (1 - f) ** .9 + .16; c = 7; top = Vector((0, y + .75 * (1 - f * .5), 0)); q = [(math.sin(i / c / 2 * 6.283 + k) * r * (1.06 if i % 2 else .62), y - (.5 * r if i % 2 else .28 * r), math.cos(i / c / 2 * 6.283 + k) * r * (1.06 if i % 2 else .62)) for i in range(c * 2)]
        for i in range(c * 2): a, d = Vector(q[i]), Vector(q[(i + 1) % (c * 2)]); n = (a + d).normalized() * .6 + Vector((0, .9, 0)); add([top, a, d], [n.normalized()] * 3, [(0, 0)] * 3, [[0, 1, 2]], [.86] * 3, LEAF); K[-3] = [.62] * 3; K[-2 if i % 2 else -1] = [1] * 3
def lbush(): [leaves(x, y, z, r, 3, 20 + i, .78) for i, (x, y, z, r) in enumerate(((0, 1, -.1, .68), (-.72, .65, .1, .6), (.72, .68, 0, .6), (.05, .5, .65, .55)))]
def boulder(): [mossy(*a, i) for i, a in enumerate(((-.7, -.2, 1.25, 1.9), (-1.2, .7, .75, 1.1), (.95, .1, .95, 1.25), (.3, .8, .7, .8), (-.4, -1.1, .9, 1.2), (1.5, .9, .4, .45), (-1.7, 1.35, .4, .5), (1.5, -.8, .5, .6)))]; [tuft(x, z, .55, i) for i, (x, z) in enumerate(((2, .4), (-2.1, .4), (.2, 1.6)))]
def stone(): # stenblocket man griper och kastar, slutet runt om
    rock(0, -.95, 0, 1.25, 1.95, '#8d8c88', 5); poly([(math.cos(i / 9 * 6.283) * 1.3, -.95, math.sin(i / 9 * 6.283) * 1.3) for i in range(9)], '#5c5b58', PLAIN, None, Vector((0, -1, 0)))
def cliff():
    q = random.Random(12)
    for i in range(12): a = i / 12 * 6.283; mossy(math.sin(a) * 2.6, math.cos(a) * 2, 1.15 * q.uniform(.85, 1.15), 4.4 - (i in (0, 1, 2)) * 2.2 + q.uniform(-.3, .3), 160 + i)
    mossy(0, -.4, 2.3, 4.4, 175)
    for i in range(15): a = i / 15 * 6.283 + .2; rock(math.sin(a) * 3.7, 0, math.cos(a) * 3, q.uniform(.7, 1.1), q.uniform(.8, 2.1), '#74767a', 180 + i)
    [tuft(x, z, .7, i, 4.3) for i, (x, z) in enumerate(((-1.4, -.6), (.8, -1), (.2, -.3)))]
# ---------------------------------------------------------------- skuggor och fil
def bake(ground=True, rays=56, dist=4.5):
    vs, fs = list(P), list(F); r = max(max(abs(p.x), abs(p.z)) for p in P) + 6; b = len(vs)
    if ground: vs += [Vector((-r, 0, -r)), Vector((r, 0, -r)), Vector((r, 0, r)), Vector((-r, 0, r))]; fs += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    t = bvhtree.BVHTree.FromPolygons(vs, fs); q = random.Random(1); dirs = []
    for i in range(rays): u = (i + .5) / rays; a = i * 2.39996; z = math.sqrt(1 - u); dirs.append(Vector((math.cos(a) * math.sqrt(u), math.sin(a) * math.sqrt(u), z)))
    top = max(p.y for p in P); cen = {}
    for f in F: # flytta strålens start in mot ytan, så att hörn inuti andra former inte blir svarta
        c = (P[f[0]] + P[f[1]] + P[f[2]]) / 3
        for i in f: cen.setdefault(i, []).append(c)
    for i, (p, n) in enumerate(zip(P, N)):
        if L[i] % TEAM == GLOW: continue
        c = cen.get(i); o = p + n * .03
        if c:
            m = sum(c, Vector()) / len(c)
            for k in (.12, .35, .6): # hörn som ligger inne i en stolpe får skuggan från en bit in på ytan
                o = p.lerp(m, k) + n * .03
                if not t.ray_cast(o, n, .4)[0]: break
        X = n.orthogonal().normalized(); Y = n.cross(X); k = 0
        for d in dirs:
            h = t.ray_cast(o, X * d.x + Y * d.y + n * d.z, dist)
            if h[0]: k += 1 - (h[3] / dist) * .6
        ao = 1 - k / rays; ao = .34 + .66 * ao ** .8; base = min(1, .68 + .32 * min(1, max(0, p.y) / 1.8)); lift = 1.06 if n.y > .7 and p.y > 1 else 1
        K[i] = [min(1, c * ao * base * lift) for c in K[i]]
        if L[i] in (STONE, PLAIN) and p.y < 1 and ground: g = (1 - p.y) * .3; K[i] = [K[i][0] * (1 - g * .35), K[i][1], K[i][2] * (1 - g * .6)]
def write(name):
    n = len(P); assert n < 65536, (name, n); a = np.array([list(p) for p in P], 'f4'); h = np.abs(a).max() * 1.0001; f = np.array(F, 'u2')
    with open(f'{RAW}/{name}.bin', 'wb') as o:
        o.write(struct.pack('<IIf', n, len(F) * 3, h)); o.write((a / h * 32767).round().astype('<i2').tobytes()); o.write((np.array(T, 'f4') * 1024).round().clip(-32768, 32767).astype('<i2').tobytes()); o.write(f.astype('<u2').tobytes()); o.write((np.array([list(v) for v in N]) * 127).round().astype('i1').tobytes()); o.write((np.array([[*c, 0] for c in K]) * 255).round().clip(0, 255).astype('u1')[:, :3].tobytes()); o.write(np.array(L, 'u1').tobytes())
    print(f'{name:9} hörn {n:6} trianglar {len(F):6}  höjd {a[:, 1].max():.1f} bredd {np.abs(a[:, [0, 2]]).max():.1f}')
def pack(): # allt i en fil: namn och längder först, sedan modellerna, komprimerat
    import gzip; import drake; from units import UNITS; d = {n: open(f'{RAW}/{n}.bin', 'rb').read() for n in [*MODELS, *drake.PARTS, *UNITS]}; o = 0; h = {}
    for n, b in d.items(): h[n] = [o, len(b)] + ([json.load(open(f'{RAW}/{n}.json'))] if n in UNITS else []); o += len(b) + (-len(b)) % 4
    j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); z = gzip.compress(struct.pack('<I', len(j)) + j + b''.join(b + bytes(-len(b) % 4) for b in d.values()), 9, mtime=0); open('docs/models/kit.bin', 'wb').write(z); print('kit.bin', len(z) // 1024, 'kB')
RAW = os.environ.get('RAW', '/tmp/cinder-models'); os.makedirs(RAW, exist_ok=True)
MODELS = dict(fort=fort, keep=lambda: castle(True), home=lambda: castle(False), watch=lambda: watch(True), guard=lambda: watch(False), house=house, cottage=cottage, mill=mill, sails=sails, nest=nest, rwatch=lambda: rtower(True), rguard=lambda: rtower(False), rhouse=lambda: rhouse(3.4, 4.4, 2.6, 2, True, 11), rcottage=lambda: rhouse(3.2, 4.2, 1.9, 1.8, False, 31, '#9c7a40'), rmill=rmill, rfort=rfort, rkeep=lambda: rcastle(True), rhome=lambda: rcastle(False), depot=depot, den=den, obelisk=obelisk, robelisk=lambda: obelisk(True), beacon=lambda: beacon(False), lit=lambda: beacon(True), camp=lambda: camp(False), lair=lambda: camp(True), ship=ship, wagon=wagon, rsite=rsite, rden=rden, oak=oak, pine=pine, bush=bush, boulder=boulder, cliff=cliff, stone=stone, loak=loak, lpine=lpine, lbush=lbush)
if __name__ == '__main__':
    if sys.argv[1:] == ['pack']: pack(); sys.exit()
    for n, f in MODELS.items():
        if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
        start(); f(); bake(n not in ('sails', 'ship', 'wagon', 'stone')); write(n)
