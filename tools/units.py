# Trupper, jägare och monster efter skisserna. Fötterna i origo, blicken mot +z, figurens högra hand mot -x.
# Kör: python tools/units.py [modell ...]   och sedan python tools/models.py pack
# Lederna: lagret + 20 * led. LIMBS säger hur varje led rör sig: [sort, höjd, djup], sort 1/-1 ben, 2 slagarm, -2 andra armen, 3/-3 vinge.
import sys, math, random, json, os
import models as M
from models import Vector, at, box, beam, poly, tube, add, hexc, PLAIN, STONE, TILES, THATCH, WOOD, GLOW, TEAM, pi
from drake import Sculpt
import bpy, bmesh
rnd = random.Random(5); CLOTH = PLAIN + TEAM; LIMBS = {}; cur = []
class limb:
    def __init__(s, kind, y, z=0): s.d = [kind, y, z]
    def __enter__(s): s.n = len(M.P); cur.append(s.d); s.i = len(cur)
    def __exit__(s, *a):
        for i in range(s.n, len(M.P)): M.L[i] += 20 * s.i
def mixc(a, b, k): a, b = [hexc(q) if isinstance(q, str) else q for q in (a, b)]; return [a[i] + (b[i] - a[i]) * k for i in range(3)]
def lat(sec, col, lay=PLAIN, n=8, x=0, z=0, cap=True, col2=None, off=0, flat=0): # rör längs y av ellipser: [y, rx, rz, dx, dz]
    ps, ns, ts, fs = [], [], [], []; S = [(list(s) + [0, 0])[:5] for s in sec]; c1 = hexc(col) if isinstance(col, str) else col; c2 = mixc(col2, col2, 0) if col2 else c1; b0 = len(M.P)
    for i, (y, rx, rz, dx, dz) in enumerate(S):
        a, b = S[max(i - 1, 0)], S[min(i + 1, len(S) - 1)]; sl = ((a[1] + a[2]) - (b[1] + b[2])) / 2 / ((b[0] - a[0]) or 1e-3)
        for j in range(n + 1): t = off + j / n * 2 * pi; ps.append((x + dx + math.sin(t) * rx, y, z + dz + math.cos(t) * rz)); ns.append(Vector((math.sin(t) / max(rx, .02) * .3, sl * .3 / max((rx + rz) / 2, .02), math.cos(t) / max(rz, .02) * .3)).normalized()); ts.append((j / n * 1.2, y / 2.2))
    m = n + 1; fs = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(len(S) - 1) for j in range(n)]; add(ps, ns, ts, fs, c1, lay)
    if col2:
        for i in range(len(S)):
            for j in range(m): M.K[b0 + i * m + j] = mixc(c1, c2, i / (len(S) - 1))
    if cap:
        for i, s in ((0, -1), (len(S) - 1, 1)):
            if S[i][1] > .03: poly([ps[i * m + j] for j in range(n)], c2 if i else c1, lay, None, Vector((0, s, 0)))
def seg(p, q, r0, r1, col, lay=PLAIN, n=7, col2=None, mid=None): # lem mellan två punkter
    p, q = Vector(p), Vector(q); pts = [p, p.lerp(q, .5), q]; b = len(M.P); tube(pts if mid else [p, q], r0, r1, col, lay, n)
    if mid:
        m = n + 1; c = pts[1]
        for j in range(m): i = b + m + j; w = M.stack[-1] @ c; M.P[i] = w + (M.P[i] - w) * (mid / ((r0 + r1) / 2))
def ell(c, r, col, lay=PLAIN, n=8, m=5, a0=0, a1=pi, rot=(0, 0, 0)): # ellipsoid, a0..a1 från toppen
    ps, ns, ts, fs = [], [], [], []
    for i in range(m + 1):
        a = a0 + (a1 - a0) * i / m
        for j in range(n + 1): t = j / n * 2 * pi; d = (math.sin(a) * math.sin(t), math.cos(a), math.sin(a) * math.cos(t)); ps.append([d[k] * r[k] for k in range(3)]); ns.append(Vector([d[k] / r[k] for k in range(3)]).normalized()); ts.append((j / n, i / m))
    fs = [[i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1] for i in range(m) for j in range(n)]
    with at(*c, rot[1], rot[0], rot[2]): add(ps, ns, ts, fs, col, lay)
def spike(p, d, l, r, col='#54535a', n=4, lay=PLAIN):
    p, d = Vector(p), Vector(d).normalized(); u = d.orthogonal().normalized(); v = d.cross(u); a = [p + (u * math.cos(k / n * 2 * pi) + v * math.sin(k / n * 2 * pi)) * r for k in range(n)]
    for i in range(n): q = [a[i], a[(i + 1) % n], p + d * l]; poly(q, col, lay, None, ((sum(q, Vector()) / 3) - (p + d * l * .3)).normalized())
def disc(c, r, d, col, lay=PLAIN, n=12, ry=0, rx=0, rim=None, rw=.1): # rund skiva mot +z
    with at(*c, ry, rx):
        A = [(math.sin(i / n * 2 * pi), math.cos(i / n * 2 * pi)) for i in range(n)]
        poly([(x * r, y * r, d) for x, y in A], col, lay, [(x * r / 1.5, y * r / 1.5) for x, y in A], Vector((0, 0, 1))); poly([(x * r, y * r, 0) for x, y in A], '#4a3424', WOOD, None, Vector((0, 0, -1)))
        for i in range(n):
            a, b = A[i], A[(i + 1) % n]; m = Vector((a[0] + b[0], a[1] + b[1], 0)).normalized(); R = r + .03; e = d + .05; c2 = rim or col
            poly([(a[0] * R, a[1] * R, -.02), (b[0] * R, b[1] * R, -.02), (b[0] * R, b[1] * R, e), (a[0] * R, a[1] * R, e)], c2, PLAIN, None, m); poly([(a[0] * R, a[1] * R, e), (b[0] * R, b[1] * R, e), (b[0] * (R - rw), b[1] * (R - rw), d), (a[0] * (R - rw), a[1] * (R - rw), d)], c2, PLAIN, None, (Vector((0, 0, 1)) * 1.6 - m * .3).normalized())
def hull(c, r, col, seed, n=15, jit=.25, lay=STONE, sq=.55, rot=0): # kantigt stenblock: konvext hölje av punkter
    q = random.Random(seed); b = bmesh.new(); R = [r] * 3 if isinstance(r, (int, float)) else r
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; a = i * 2.39996 + seed; h = math.sqrt(1 - y * y); d = [h * math.cos(a), y, h * math.sin(a)]; k = 1 - q.random() * jit; d = [math.copysign(abs(v) ** sq, v) * k * .8 for v in d]; b.verts.new([d[j] * R[j] for j in range(3)])
    bmesh.ops.convex_hull(b, input=b.verts); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS'); b.normal_update()
    with at(*c, rot):
        for f in b.faces: p = [v.co.copy() for v in f.verts]; k = .9 + q.random() * .16; poly(p, [min(1, v * k) for v in hexc(col)], lay, [((v.x + v.z) / 3 + seed * .3, (v.y + v.z * .5) / 3) for v in p], f.normal.copy())
    b.free()
def mold(s, voxel, tris, col, lay=PLAIN, soft=.5, smooth=2, uvs=2.4): # skulptur till ytor; col(mitt, normal) ger färg eller (färg, lager)
    v, f = s.melt(voxel, tris, smooth); nv = [Vector() for _ in v]
    for t in f:
        n = (v[t[1]] - v[t[0]]).cross(v[t[2]] - v[t[0]])
        for i in t: nv[i] += n
    for t in f:
        a = [v[i] for i in t]; n = (a[1] - a[0]).cross(a[2] - a[0])
        if n.length < 1e-9: continue
        n.normalize(); c = sum(a, Vector()) / 3; r = col(c, n); r, l = r if isinstance(r, tuple) else (r, lay); k = .95 + rnd.random() * .1; r = [min(1, q * k) for q in (hexc(r) if isinstance(r, str) else r)]
        add(a, [(n * (1 - soft) + nv[i].normalized() * soft).normalized() for i in t], [((p.x if abs(n.x) < .7 else p.z) / uvs, (p.y if abs(n.y) < .7 else p.z) / uvs) for p in a], [[0, 1, 2]], r, l)
def kite(p, d, l, w, up, col, th=.02, col2=None, mid=.55): # fjäder eller tygflik med ås, syns från båda håll
    p, d, up = Vector(p), Vector(d).normalized(), Vector(up); x = d.cross(up).normalized(); up = x.cross(d).normalized(); m = p + d * l * mid; a, b, e = m + x * w, m - x * w, p + d * l
    for s, c in ((1, col), (-1, col2 or mixc(col, '#000000', .25))): r = up * th * s; [poly(q, c, PLAIN, None, (up * s + k * .35).normalized()) for q, k in (([p + r, a, e + r * .4], x), ([p + r, e + r * .4, b], -x))]

# ---- trupper ----
SKINC, HAIR = '#e2a37c', '#5b3b28'; LEA, LEAD = '#8b5a38', '#5d3c27'
def pal(evil): return dict(st='#6f6b70', sd='#4a474c', tr='#8a7a62', le='#5a4840', ld='#3f322d', bo='#4f4640', gold='#6b6468') if evil else dict(st='#a3abb3', sd='#737c86', tr='#c9b07a', le=LEA, ld=LEAD, bo='#8f5f3c', gold='#d8a93c')
def boots(p, evil, pants=.55):
    for s, k in ((1, -1), (-1, 1)):
        with limb(k, .95):
            x = s * .23; lat([(.95, .19, .2), (.62, .17, .19)][::-1], [pants] * 3, CLOTH, 7, x); lat([(.08, .16, .2, 0, .02), (.3, .15, .17), (.58, .19, .21), (.7, .23, .25)], p['bo'], PLAIN, 8, x); lat([(.0, .18, .32, 0, .13), (.1, .18, .32, 0, .13), (.24, .12, .2, 0, .08)], mixc(p['bo'], '#000000', .15), PLAIN, 8, x)
            if evil: spike((x, .2, .4), (0, .4, 1), .14, .06)
def body(p, evil, chest=None): # vadderad jacka med bälten
    lat([(.66, .5, .42), (.74, .5, .42), (1.18, .39, .32)], [.82] * 3, CLOTH, 10, col2=[.9] * 3); lat([(.63, .515, .435), (.7, .515, .435)], p['tr'], PLAIN, 10, cap=False)
    lat([(1.18, .4, .33), (1.5, .46, .36), (1.8, .46, .33), (1.95, .24, .22)], chest or [1] * 3, PLAIN if chest else CLOTH, 10); lat([(1.12, .43, .36), (1.27, .43, .36)], p['le'], PLAIN, 10, cap=False); box(0, 1.195, .37, .2, .18, .06, p['sd'], PLAIN, .02)
    beam((-.4, 1.84, .2), (.32, 1.28, .37), .1, .05, p['ld'], 0, PLAIN); beam((-.4, 1.84, -.2), (.32, 1.28, -.37), .1, .05, p['ld'], 0, PLAIN); box(.42, 1.08, .2, .16, .24, .24, p['le'], PLAIN, .03); box(-.42, 1.1, .16, .12, .18, .2, p['le'], PLAIN, .03); box(0, .98, .4, .035, .55, .03, p['tr'], PLAIN, 0)
def face(y=2.2, z=.02): # stort huvud med näsa och bryn
    ell((0, y, z), (.27, .31, .27), SKINC, PLAIN, 9, 6); box(0, y - .02, z + .29, .08, .13, .1, mixc(SKINC, '#c0603c', .2), PLAIN, .02, .6)
    for s in (1, -1): box(s * .11, y + .1, z + .245, .12, .035, .05, HAIR, PLAIN, 0); box(s * .1, y + .04, z + .25, .055, .05, .03, '#20140f', PLAIN, 0)
    box(0, y - .16, z + .235, .15, .025, .04, '#8a4a3a', PLAIN, 0)
def arm(s, p, evil, hand, sleeve=None, col=None): # axel till hand
    a, e, h = Vector((s * .46, 1.8, 0)), Vector((s * .66, 1.5, -.02)), Vector(hand); seg(a, e, .16, .15, col or [.95] * 3, CLOTH, 7); seg(e, h, .13, .12, sleeve or p['le'], PLAIN, 7, mid=.15); w = e.lerp(h, .55); seg(e.lerp(h, .3), e.lerp(h, .85), .165, .15, p['ld'] if not evil else p['sd'], PLAIN, 7); box(*h, .2, .2, .22, p['ld'] if evil else p['le'], PLAIN, .05)
def pauldron(s, col, evil, k=1):
    with at(s * .53, 1.86, 0, 0, 0, s * -.42): ell((0, -.04, 0), (.27 * k, .24 * k, .3 * k), col, PLAIN, 9, 3, 0, 1.6); lat([(-.16, .29 * k, .32 * k), (-.05, .28 * k, .31 * k)], mixc(col, '#000000', .28), PLAIN, 9)
    if evil: [spike((s * (.6 + .06 * q), 2.04 - .05 * q, z), (s * (.5 + q * .3), 1, z), .2, .06, '#8c8a90') for q, z in ((0, .14), (0, -.14), (1.6, 0))]
def soldier(evil):
    p = pal(evil); boots(p, evil); body(p, evil); lat([(1.9, .2, .19), (2.05, .19, .18)], [.8] * 3, CLOTH, 8); face()
    ell((0, 2.34, 0), (.34, .4, .36), p['st'], PLAIN, 10, 4, 0, 1.6); lat([(2.24, .53, .55), (2.36, .35, .37)], p['st'], PLAIN, 12, cap=False); lat([(2.235, .33, .35), (2.24, .53, .55)], p['sd'], PLAIN, 12, cap=False); lat([(2.33, .365, .385), (2.41, .355, .375)], p['sd'], PLAIN, 10, cap=False)
    for i in range(4): a = .5 + i * .72; box(0, 2.34 + math.sin(a) * .42, -math.cos(a) * .38, .11, .16, .3, [1.0] * 3, CLOTH, .03) if 0 < a < 3 else 0
    for s in (1, -1): box(s * .29, 2.1, .02, .05, .3, .22, p['sd'], PLAIN, .02)
    for s in (1, -1):
        with limb(2 if s < 0 else -2, 1.8):
            pauldron(s, p['st'], evil); arm(s, p, evil, (s * .78, 1.12, .16))
            if s < 0:
                d = Vector((-.1, -.18, 1)).normalized(); h = Vector((-.78, 1.12, .2)); beam(h - d * .24, h + d * .1, .07, .07, p['ld'], .0, PLAIN); beam(h + d * .1 + Vector((-.2, 0, 0)), h + d * .1 + Vector((.2, 0, 0)), .08, .08, p['gold'], .0, PLAIN); e = h + d * 1.25; u = Vector((1, 0, 0)); w = d.cross(u)
                for q in (1, -1): poly([h + d * .12 + u * .085, e + u * .075, e + d * .22, e - u * .075, h + d * .12 - u * .085], p['st'], PLAIN, None, w * q)
                for q in (1, -1): poly([h + d * .12 + u * .085 * q - w * .02, h + d * .12 + u * .085 * q + w * .02, e + u * .075 * q + w * .02, e + u * .075 * q - w * .02], '#c3cad0' if not evil else '#8d8a92', PLAIN, None, u * q)
            else:
                c = (.93, 1.22, .3); disc(c, .55, .06, '#a06a42', WOOD, 12, .45, -.06, p['st'], .09)
                with at(*c, .45, -.06):
                    ell((0, 0, .07), (.16, .16, .13), p['st'], PLAIN, 8, 4)
                    for a in (0, pi / 2):
                        with at(0, 0, .075, 0, 0, a): box(0, 0, 0, 1.04, .1, .04, p['sd'], PLAIN, 0)
                    for a in (0, 1, 2, 3): t = pi / 4 + a * pi / 2; poly([(math.sin(t + q) * r, math.cos(t + q) * r, .068) for q, r in ((-.42, .2), (-.55, .43), (0, .46), (.55, .43), (.42, .2))], [1.0] * 3, WOOD + TEAM, None, Vector((0, 0, 1)))
                    if evil: [spike((math.sin(a) * .57, math.cos(a) * .57, .03), (math.sin(a), math.cos(a), .1), .17, .06, '#8c8a90') for a in [i / 8 * 2 * pi for i in range(8)]]
def hood(tip=.25, trim=None): # huva med öppning framåt
    s = Sculpt(); s.blob((0, 2.27, -.04), (.37, .4, .38)); s.tube([(0, 2.5, -.05, .24), (0, 2.66, -.2, .13), (0, 2.68, -.2 - tip, .05)]); v = len(M.P)
    def c(q, n):
        o = (q.x / .25) ** 2 + ((q.y - 2.2) / .32) ** 2 < 1 and n.z > .3 and q.z > .1; return ('#1a1216', PLAIN) if o else ([1.0] * 3, CLOTH)
    mold(s, .06, 260, c, soft=.6)
    lat([(1.78, .47, .4), (1.92, .36, .33), (2.02, .27, .27)], [.86] * 3, CLOTH, 10, cap=False)
    if trim:
        for i in range(9): a0, a1 = [-2.5 + 5 * (i + q) / 9 for q in (0, 1)]; beam((math.sin(a0) * .25, 2.2 + math.cos(a0) * .33, .31 - abs(math.sin(a0)) * .05), (math.sin(a1) * .25, 2.2 + math.cos(a1) * .33, .31 - abs(math.sin(a1)) * .05), .05, .06, trim, 0, PLAIN)
def archer(evil):
    p = pal(evil); boots(p, evil); body(p, evil, p['le']); hood(); face(2.17, .13)
    with at(.3, 1.72, -.36, 0, .15, -.4):
        lat([(-.55, .13, .13), (.4, .17, .17)], p['le'], PLAIN, 8); lat([(.3, .185, .185), (.42, .185, .185)], p['ld'], PLAIN, 8)
        for i in range(4): x, z = ((-.07, .05), (.07, .06), (0, -.07), (.09, -.05))[i]; beam((x, .3, z), (x * 1.4, .85, z * 1.4), .035, None, '#c9a070', 0, PLAIN); [box(x * 1.35, .76, z * 1.35, *q, [1.0] * 3 if i != 1 else '#efe6d2', CLOTH if i != 1 else PLAIN, 0) for q in ((.14, .22, .02), (.02, .22, .14))]
    cp = p['le'] if not evil else p['sd']
    for s in (1, -1):
        with limb(-2 if s < 0 else 2, 1.8):
            pauldron(s, cp, evil, .92); arm(s, p, evil, (s * .8, 1.2, .3 if s < 0 else .12), '#d8c6a4' if not evil else '#6a5a50')
            if s < 0:
                b = [(-.82, 1.2 + y, .34 + z) for y, z in ((-1.05, -.12), (-.98, -.02), (-.6, .16), (0, .1), (.6, .16), (.98, -.02), (1.05, -.12))]; tube(b, .055, .055, '#8a5c34' if not evil else '#5b4434', PLAIN, 5); beam(b[2], b[4], .09, .1, '#8a5c34' if not evil else '#5b4434', 0, PLAIN); beam(b[0], b[-1], .018, None, '#efe8d8', 0, PLAIN); lat([(1.05, .075, .075), (1.35, .075, .075)], p['tr'], PLAIN, 6, -.82, .44)
def mage(evil):
    p = pal(evil); boots(p, evil); tr = '#d9c48e' if not evil else '#8a4668'
    lat([(.42, .62, .54), (.8, .5, .43), (1.2, .38, .31)], [.85] * 3, CLOTH, 11, col2=[.95] * 3); lat([(.4, .63, .55), (.48, .62, .54)], tr, PLAIN, 11, cap=False); [box(x, .8, .49 - abs(x) * .3, .06, .78, .05, tr, PLAIN, 0) for x in (.16, -.16)]
    lat([(1.18, .39, .32), (1.5, .45, .35), (1.85, .44, .32)], [.95] * 3, CLOTH, 10); lat([(1.12, .42, .35), (1.26, .42, .35)], p['le'], PLAIN, 10, cap=False); box(0, 1.19, .36, .19, .17, .06, p['gold'], PLAIN, .02); beam((-.4, 1.82, .2), (.32, 1.28, .36), .1, .05, p['ld'], 0, PLAIN)
    lat([(1.52, .66, .5), (1.75, .56, .43), (1.98, .3, .28)], [1] * 3, CLOTH, 11, cap=False); lat([(1.5, .675, .515), (1.58, .655, .5)], tr, PLAIN, 11, cap=False); hood(.34, tr); face(2.17, .13); box(.5, 1.0, .12, .15, .36, .32, p['le'], PLAIN, .03); lat([(.92, .08, .08), (1.24, .08, .08)], '#e6d7b2', PLAIN, 7, -.46, .16)
    if evil: [spike((math.sin(a) * .56, 1.72, math.cos(a) * .42), (math.sin(a), .8, math.cos(a)), .16, .05, '#8c8a90') for a in (1.1, 1.57, 2.1, -1.1, -1.57, -2.1)]
    for s in (1, -1):
        with limb(2 if s < 0 else -2, 1.75):
            arm(s, p, evil, (s * .82, 1.2, .3 if s < 0 else .12), mixc('#4a6a96', '#4a6a96', 0) if not evil else '#4d3560')
            if s < 0:
                w = '#7a5030' if not evil else '#3a3038'; g = '#eaf6ff' if not evil else '#c44dff'; tube([(-.8, .05, .36), (-.86, .9, .4), (-.8, 1.7, .36), (-.84, 2.5, .38)], .06, .085, w, WOOD, 6)
                for i in range(4): a = i * pi / 2 + .4; tube([(-.84, 2.42, .38), (-.84 + math.sin(a) * .2, 2.62, .38 + math.cos(a) * .2), (-.84 + math.sin(a) * .17, 2.92, .38 + math.cos(a) * .17)], .07, .02, w, WOOD, 4)
                with at(-.84, 2.88, .38):
                    q = [(math.sin(i * pi / 3) * .15, 0, math.cos(i * pi / 3) * .15) for i in range(6)]
                    for i in range(6): a, b = q[i], q[(i + 1) % 6]; c = mixc(g, '#ffffff', .25 * (i % 2)); poly([a, b, (b[0] * .9, .22, b[2] * .9), (a[0] * .9, .22, a[2] * .9)], c, GLOW); poly([(a[0] * .9, .22, a[2] * .9), (b[0] * .9, .22, b[2] * .9), (0, .48, 0)], c, GLOW); poly([a, b, (0, -.22, 0)], c, GLOW)
def wheel(x, z, r, wood, iron, evil): # hjul i planet y-z
    with at(x, r, z, pi / 2):
        n = 14; A = [(math.sin(i / n * 2 * pi), math.cos(i / n * 2 * pi)) for i in range(n)]
        for i in range(n):
            a, b = A[i], A[(i + 1) % n]; m = Vector((a[0] + b[0], a[1] + b[1], 0)).normalized(); q = lambda k, z: [(a[0] * k, a[1] * k, z), (b[0] * k, b[1] * k, z)]; poly([*q(r, -.11), *q(r, .11)[::-1]], iron, PLAIN, None, m); poly([*q(r * .78, -.09), *q(r * .78, .09)[::-1]], wood, WOOD, None, -m)
            for s in (1, -1): poly([*q(r, .11 * s), *q(r * .9, .1 * s)[::-1]], iron, PLAIN, None, Vector((0, 0, s))); poly([*q(r * .9, .1 * s), *q(r * .78, .09 * s)[::-1]], wood, WOOD, None, Vector((0, 0, s)))
        for i in range(8):
            with at(0, 0, 0, 0, 0, i * pi / 4): box(0, r * .47, 0, .11, r * .72, .1, wood, WOOD, 0)
        for s in (1, -1): ell((0, 0, .06 * s), (.17, .17, .16), iron, PLAIN, 7, 3)
        spike((0, 0, .18 * (1 if x > 0 else -1)), (0, 0, 1 if x > 0 else -1), .25, .09, iron)
        if evil: [spike((A[i][0] * r, A[i][1] * r, 0), (A[i][0], A[i][1], 0), .15, .06, '#8c8a90') for i in range(0, n, 2)]
def ballista(evil):
    p = pal(evil); w = '#96643c' if not evil else '#5e4a42'; ir = p['sd'] if evil else '#848c95'
    for s in (1, -1): wheel(s * 1.3, .15, .78, w, ir, evil); beam((s * .6, .72, .95), (s * .6, .72, -1.4), .24, .24, w); beam((s * .6, .8, .85), (s * .34, 1.75, .1), .22, .2, w); beam((s * .6, .8, -.75), (s * .34, 1.75, .0), .22, .2, w); box(s * .6, .74, .9, .3, .32, .2, ir, PLAIN, .03); box(s * .36, 1.75, .05, .16, .42, .42, ir, PLAIN, .05); box(s * .49, 1.2, .5, .25, .22, .22, [1.0] * 3, CLOTH, 0)
    beam((-1.25, .78, .15), (1.25, .78, .15), .2, None, '#5b3d28'); beam((-.65, .72, .95), (.65, .72, .95), .24, .24, w); beam((-.65, .72, -1.1), (.65, .72, -1.1), .24, .24, w); beam((0, .7, -1.1), (0, .2, -2.3), .3, .3, w); box(0, .2, -2.35, .5, .3, .4, w, WOOD, .04)
    d = Vector((0, .5, .87)); c = Vector((0, 1.85, .1)); a, b = c - d * 1.45, c + d * 1.5; beam(a, b, .36, .3, w); u = Vector((0, .87, -.5))
    for k in (-.9, .55): beam(c + d * k - d * .1, c + d * k + d * .1, .44, .4, ir, .02, PLAIN)
    f = c + d * 1.2 + u * .22; bow = [f + Vector((x, 0, 0)) - d * (abs(x) / 1.75) ** 2 * .8 for x in (-1.75, -1.1, -.45, .45, 1.1, 1.75)]
    for q, r in zip(bow, bow[1:]): beam(q, r, .2, .2, w)
    for x in (-1.15, 1.15): z = f - d * .35 + Vector((x, 0, 0)); beam(z - Vector((.09, 0, 0)), z + Vector((.09, 0, 0)), .27, .27, ir, 0, PLAIN)
    for s in (1, -1): box(s * .38, f.y, f.z, .24, .5, .34, ir, PLAIN, .05); lat([(f.y - .2, .16, .16), (f.y + .2, .16, .16)], '#cdb283', PLAIN, 7, s * .62, f.z)
    st = a + d * .75 + u * .25
    for q in (bow[0], bow[-1]): beam(q, st, .05, None, '#d9c8a0', 0, PLAIN)
    beam(st, b + d * .35 + u * .27, .1, None, '#a9764a', 0); t = b + d * .3 + u * .27
    for s in (0, 1): spike(t, d, .95, .2 - .05 * s, p['st'], 4)
    for s in (1, -1): poly([t + d * .1, t + d * .45 + Vector((s * .1, 0, 0)), t - d * .15 + Vector((s * .4, 0, 0))], p['st'], PLAIN, None, u); poly([t + d * .1, t + d * .45 + Vector((s * .1, 0, 0)), t - d * .15 + Vector((s * .4, 0, 0))], p['sd'], PLAIN, None, -u)
    lat([(-.3, .2, .2), (.3, .2, .2)], w, WOOD, 8) if 0 else None
    with at(0, 1.05, -1.25, 0, 0, pi / 2): lat([(-.55, .17, .17), (.55, .17, .17)], '#c9ae7c', PLAIN, 8); lat([(.55, .3, .3), (.65, .3, .3)], p['gold'], PLAIN, 8)
    beam((-.6, .8, -1.35), (-.7, 3.1, -1.6), .08, None, '#5b3d28', 0)
    with at(-.7, 2.95, -1.6, pi * 0): beam((-.5, 0, 0), (.5, 0, 0), .07, None, '#5b3d28', 0); [poly([(-.42, 0, .02 * s), (.42, 0, .02 * s), (.42, -1.1, .02 * s), (.2, -.95, .02 * s), (0, -1.3, .02 * s), (-.2, -.95, .02 * s), (-.42, -1.15, .02 * s)], [1.0] * 3, CLOTH, None, Vector((0, 0, s))) for s in (1, -1)]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'beasts.py')).read()) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'beasts.py')) else None
UNITS = dict(soldier=lambda: soldier(0), esoldier=lambda: soldier(1), archer=lambda: archer(0), earcher=lambda: archer(1), mage=lambda: mage(0), emage=lambda: mage(1), ballista=lambda: ballista(0), eballista=lambda: ballista(1), **globals().get('BEASTS', {}))
if __name__ == '__main__':
    for n, f in UNITS.items():
        if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
        M.start(); cur.clear(); rnd.seed(5); f(); lay = M.L[:]; M.L[:] = [l % 20 for l in lay]; M.bake(False, 40, 1.1 if n[:5] != 'troll' else 5); M.L[:] = lay; M.write(n); json.dump(cur, open(f'{M.RAW}/{n}.json', 'w'))
