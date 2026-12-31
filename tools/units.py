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

def drape(sec, a0, a1, col, col2=None, n=8, jag=0, lay=PLAIN, seed=1, z=0, hem=None): # öppet tygstycke runt y-axeln, syns från båda håll: [y, rx, rz, dx, dz], a = 0 är framåt
    q = random.Random(seed); S = [(list(r) + [0, 0])[:5] for r in sec]; c1, c2 = mixc(col, col, 0), mixc(col2 or col, col2 or col, 0); J = [q.random() if k % 2 else -.35 * q.random() for k in range(n + 1)]; m = n + 1
    for s in (1, -1):
        ps, ns, ts, b = [], [], [], len(M.P)
        for i, (y, rx, rz, dx, dz) in enumerate(S):
            a, c = S[max(i - 1, 0)], S[min(i + 1, len(S) - 1)]; sl = ((c[1] + c[2]) - (a[1] + a[2])) / 2 / ((a[0] - c[0]) or 1e-3)
            for k in range(m):
                t = a0 + (a1 - a0) * k / n; g = jag * J[k] if i == len(S) - 1 else 0; w = .012 * s + (.03 if k % 2 else -.03) * (i > 0) * (i / len(S)); ps.append((math.sin(t) * (rx + w) + dx, y - g, math.cos(t) * (rz + w) + dz + z)); ns.append(Vector((math.sin(t) / rx * .4 * s, sl * .8 * s, math.cos(t) / rz * .4 * s)).normalized()); ts.append((k / n * 1.3, y / 2))
        add(ps, ns, ts, [[i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k] for i in range(len(S) - 1) for k in range(n)], c1, lay)
        for i in range(len(S)):
            for k in range(m): M.K[b + i * m + k] = [v * (1 if s > 0 else .45) for v in mixc(c1, c2, i / (len(S) - 1))]
        if hem and s > 0: # kant som följer tyget
            u, w = ps[-2 * m:-m], ps[-m:]; A = [Vector(w[k]).lerp(Vector(u[k]), .2) + ns[-m + k] * .022 for k in range(m)]; B = [Vector(w[k]) + ns[-m + k] * .022 for k in range(m)]
            for k in range(n): poly([A[k], A[k + 1], B[k + 1], B[k]], hem, PLAIN, None, (ns[-m + k] + ns[-m + k + 1]).normalized())
def path(pts, w, d, col, lay=PLAIN): [beam(a, b, w, d, col, 0, lay) for a, b in zip(pts, pts[1:])]
# ---- trupper ----
SKINC, HAIR = '#c98f68', '#4a3022'; LEA, LEAD = '#7a4d30', '#4e3422'
def pal(evil): return dict(st='#5f5866', sd='#403b48', tr='#7f6c88', le='#594640', ld='#3c2f2c', bo='#46393a', gold='#5a5254', cu='#5a493f', wd='#54433a') if evil else dict(st='#747c84', sd='#565d64', tr='#b09a68', le=LEA, ld=LEAD, bo='#6e472d', gold='#b88d34', cu='#8f6340', wd='#694a32')
CL, CD = [.98] * 3, [.74] * 3
class head: # krymper och flyttar allt från halsen och uppåt
    def __init__(s, k=.86, y=1.95, z=0): s.a = at(0, y * (1 - k), z, k=k)
    def __enter__(s): s.a.__enter__()
    def __exit__(s, *a): s.a.__exit__()
def boots(p, evil):
    for s, k in ((1, -1), (-1, 1)):
        with limb(k, .95), at(s * .27, 0, .02, s * .26):
            lat([(.36, .17, .18), (.62, .19, .2), (.95, .2, .21, -s * .03)], [.6] * 3, CLOTH, 8); lat([(.05, .16, .19, 0, .02), (.28, .135, .155), (.42, .17, .185), (.48, .175, .19)], p['bo'], PLAIN, 8); lat([(.4, .195, .21), (.51, .22, .235)], p['cu'], PLAIN, 8); lat([(.0, .17, .31, 0, .13), (.11, .17, .3, 0, .13), (.25, .11, .19, 0, .07)], mixc(p['bo'], '#000000', .12), PLAIN, 8); beam((-.17, .3, .1), (.17, .34, .13), .05, .14, p['ld'], 0, PLAIN)
def strap(p, rx=.47, rz=.375, i0=0): # bröstrem som följer kroppen
    pts = []
    for i in range(6): x = -.36 + .7 * i / 5; pts.append((x, 1.87 - .62 * i / 5, math.sqrt(max(0, 1 - (x / rx) ** 2)) * rz + .015))
    path(pts[i0:], .11, .05, p['ld']); path([(x, y, -z) for x, y, z in pts[i0:]], .11, .05, p['ld']); box(pts[2][0] + .04, pts[2][1] - .04, pts[2][2] + .035, .14, .12, .04, p['gold'], PLAIN, 0)
def body(p, evil, chest=None): # vadderad jacka som smalnar i midjan, kjol öppen framtill med mörk ringbrynja under
    lat([(.72, .4, .33), (1.18, .35, .29)], '#33302f', PLAIN, 8); drape([(1.2, .37, .31), (.95, .45, .37), (.66, .53, .43)], .26, 2 * pi - .26, CL, CD, 11, .09 if evil else .02, CLOTH, hem=None if evil else p['tr'])
    lat([(1.16, .37, .3), (1.45, .43, .34), (1.75, .47, .345), (1.93, .3, .25)], CL, CLOTH, 11)
    if chest: lat([(1.42, .44, .355), (1.72, .475, .355), (1.86, .4, .31)], chest, PLAIN, 11, cap=False)
    lat([(1.09, .425, .355), (1.25, .425, .355)], p['le'], PLAIN, 11, cap=False); box(0, 1.175, .365, .2, .17, .06, p['gold'], PLAIN, .02); strap(p, .49 if chest else .47, .4 if chest else .375)
    for x, z, w in ((.4, .12, .2), (-.39, .14, .16)): box(x, 1.02, z, .15, .24, w, p['le'], PLAIN, .03); box(x * 1.03, 1.1, z, .15, .1, w + .03, p['ld'], PLAIN, .02)
def face(y=2.2, z=.02, beard=None): # kantigt ansikte med sneda bryn och smala ögon
    ell((0, y + .02, z), (.26, .3, .26), SKINC, PLAIN, 9, 6); lat([(y - .3, .13, .12, 0, .06), (y - .22, .2, .17, 0, .06), (y - .08, .24, .2, 0, .05)], SKINC, PLAIN, 8, 0, z); box(0, y - .03, z + .28, .075, .15, .12, mixc(SKINC, '#a05a3c', .25), PLAIN, .02, .6)
    for s in (1, -1): beam((s * .025, y + .035, z + .275), (s * .18, y + .095, z + .21), .036, .05, HAIR, 0, PLAIN); box(s * .1, y + .02, z + .235, .07, .035, .04, '#17100c', PLAIN, 0)
    box(0, y - .155, z + .235, .14, .022, .04, '#7a4a3a', PLAIN, 0)
def mitt(h, d, s, col, k=1): # näve med tumme
    ell(h + d * .03, (.085 * k, .1 * k, .1 * k), col, PLAIN, 7, 5); seg(h + d * .02 + Vector((0, .02, .08)) * k, h + d * .12 * k + Vector((-s * .05, .01, .1)) * k, .04 * k, .03 * k, col, n=5)
def arm(s, p, evil, hand, elbow=None, sleeve=None): # axel till hand
    a, e, h = Vector((s * .45, 1.78, 0)), Vector(elbow or (s * .68, 1.48, -.02)), Vector(hand); seg(a, e, .165, .14, CL, CLOTH, 7); ell(e, (.145, .145, .145), CL, CLOTH, 7, 4); seg(e, h, .125, .105, sleeve or p['le'], PLAIN, 7); seg(e.lerp(h, .3), e.lerp(h, .86), .16, .135, p['ld'] if not evil else p['sd'], PLAIN, 7); mitt(h, (h - e).normalized(), s, p['le'])
def pauldron(s, col, evil, k=1): # två överlappande plåtar
    with at(s * .5, 1.86, 0, 0, 0, s * -.5):
        for i, (r, y) in enumerate(((.25, .0), (.285, -.1))): ell((s * i * .05, y, 0), (r * k, .17 * k, (r + .03) * k), col if not i else mixc(col, '#000000', .18), PLAIN, 9, 3, 0, 1.65)
        lat([(-.13, .3 * k, .33 * k, s * .05), (-.09, .295 * k, .325 * k, s * .05)], mixc(col, '#000000', .4), PLAIN, 9, cap=False)
        if evil: [spike((s * .06 + s * q * .12, .13 - q * .05, z), (s * .35, 1, z), .14, .06, '#6a6462') for q, z in ((0, 0), (.3, .15), (.3, -.15))]
def soldier(evil):
    p = pal(evil); boots(p, evil); body(p, evil); lat([(1.84, .27, .25), (2.0, .2, .2)], CD, CLOTH, 9)
    with head(.92):
        face(); st, sd = p['st'], p['sd']; ell((0, 2.38, -.02), (.31, .36, .33), st, PLAIN, 11, 4, 0, 1.6); drape([(2.45, .31, .33), (2.37, .44, .46)], 0, 2 * pi, st, st, 13); lat([(2.42, .325, .345), (2.49, .315, .335)], sd, PLAIN, 11, 0, -.02, cap=False)
        path([(0, 2.38 + math.sin(a) * .37, -.02 + math.cos(a) * .34) for a in [.35 + i * .49 for i in range(6)]], .06, .07, CL, CLOTH)
        for s in (1, -1): box(s * .265, 2.2, -.02, .045, .32, .24, st, PLAIN, .015)
        box(0, 2.2, -.24, .42, .34, .06, sd, PLAIN, .02)
    for s in (1, -1):
        with limb(2 if s < 0 else -2, 1.8):
            pauldron(s, p['st'], evil)
            if s < 0:
                h = Vector((-.92, 1.18, .3)); arm(s, p, evil, h); d = Vector((-.42, -.38, .82)).normalized(); u = d.cross(Vector((0, 1, 0))).normalized(); w = d.cross(u); beam(h - d * .26, h + d * .12, .065, .065, p['ld'], 0, PLAIN); beam(h + d * .12 - u * .2, h + d * .12 + u * .2, .07, .07, p['gold'], 0, PLAIN); ell(h - d * .3, (.06, .06, .06), p['gold'], PLAIN, 5, 3); g = h + d * .14; L = 1.45
                for q in (1, -1):
                    for k in (1, -1): poly([g + w * .03 * q, g + u * .075 * k, g + d * L * .84 + u * .055 * k, g + d * L, g + d * L * .84 + w * .02 * q], mixc(p['st'], '#ffffff', .18 if k > 0 else -.12), PLAIN, None, (w * q + u * k * .6).normalized())
            else:
                c = Vector((.93, 1.24, .36)); arm(s, p, evil, (.78, 1.22, .2)); R = .64
                with at(*c, .4, -.08):
                    disc((0, 0, 0), R, .06, p['wd'], WOOD, 13, 0, 0, p['st'], .09)
                    for i in range(5): # plankor i lagfärg och trä
                        x0, x1 = [-(R - .1) + 2 * (R - .1) * (i + q) / 5 for q in (.03, .97)]; Y = lambda x: math.sqrt(max(0, (R - .1) ** 2 - x * x)); 
                        if i % 2 == 0: poly([(x0, -Y(x0), .068), (x1, -Y(x1), .068), ((x0 + x1) / 2, -Y((x0 + x1) / 2), .068), (x1, Y(x1), .068), ((x0 + x1) / 2, Y((x0 + x1) / 2), .068), (x0, Y(x0), .068)][:2] + [(x1, Y(x1), .068), ((x0 + x1) / 2, Y((x0 + x1) / 2), .068), (x0, Y(x0), .068)], CL, WOOD + TEAM, None, Vector((0, 0, 1)))
                    ell((0, 0, .07), (.17, .17, .14), p['st'], PLAIN, 9, 4); [box(*(q + (.09, .035) if 0 else q)) if 0 else None for q in ()]
                    for a in (0, pi / 2):
                        with at(0, 0, .08, 0, 0, a): box(0, 0, 0, R * 1.86, .085, .035, p['sd'], PLAIN, 0)
                    if evil: [spike((math.sin(a) * (R + .02), math.cos(a) * (R + .02), .03), (math.sin(a), math.cos(a), .1), .13, .06, '#6a6462') for a in [i / 8 * 2 * pi for i in range(8)]]
def hood(trim=None, tip=1): # huva med spetsig öppning och mörkt foder
    s = Sculpt(); s.blob((0, 2.27, -.05), (.33, .37, .35)); s.tube([(0, 2.46, -.06, .25), (0, 2.6, -.2, .15), (0, 2.62, -.38, .07), (0, 2.56, -.48 * tip, .03)]); s.tube([(.0, 2.56, .16, .1), (.2, 2.4, .2, .08), (.24, 2.15, .2, .08), (.16, 1.98, .2, .08)], both=True)
    mold(s, .055, 340, lambda q, n: ([.32] * 3, CLOTH) if (q.x / .2) ** 2 + ((q.y - 2.22) / .3) ** 2 < 1 and q.z > .08 and n.z > .1 else (CL if n.y > -.2 else CD, CLOTH), soft=.6)
    if trim: path([(x, y, z + .06) for x, y, z in ((-.17, 1.98, .24), (-.245, 2.15, .24), (-.2, 2.4, .24), (0, 2.57, .22), (.2, 2.4, .24), (.245, 2.15, .24), (.17, 1.98, .24))], .05, .05, trim)
def archer(evil):
    p = pal(evil); boots(p, evil); body(p, evil, p['le']); drape([(1.98, .27, .27), (1.9, .4, .35), (1.77, .47, .4)], 0, 2 * pi, CL, CD, 12, .08, CLOTH)
    with head(.84): hood(); face(2.18, .13)
    with at(.26, 1.72, -.38, 0, .12, -.42):
        lat([(-.6, .11, .11), (.4, .16, .16)], p['le'], PLAIN, 8); lat([(.28, .175, .175), (.4, .175, .175)], p['ld'], PLAIN, 8); lat([(-.3, .145, .145), (-.2, .15, .15)], p['ld'], PLAIN, 8, cap=False)
        for i in range(5): x, z = ((-.07, .05), (.07, .06), (0, -.07), (.09, -.05), (0, .03))[i]; beam((x, .3, z), (x * 1.6, .8, z * 1.6), .03, None, '#a98456', 0, PLAIN); [box(x * 1.5, .72, z * 1.5, *q, CL if i % 2 else '#c9bfa8', CLOTH if i % 2 else PLAIN, 0) for q in ((.13, .22, .015), (.015, .22, .13))]
    cp = p['cu'] if not evil else p['sd']
    for s in (1, -1):
        with limb(-2 if s < 0 else 2, 1.8):
            pauldron(s, cp, evil, .88)
            if s < 0:
                g = Vector((-1.0, 1.36, .42)); arm(s, p, evil, g, (-.72, 1.46, .02)); f = Vector((-.62, 0, .78)).normalized(); U = Vector((0, 1, .06)).normalized(); w = '#8f6236' if not evil else '#8a6248'
                b = [g + U * y + f * z for y, z in ((-1.32, -.46), (-1.15, -.42), (-.85, -.24), (-.45, -.05), (0, .03), (.45, -.05), (.85, -.24), (1.15, -.42), (1.32, -.46))]
                tube(b[4:], .085, .04, w, PLAIN, 6); tube(b[4::-1], .085, .04, w, PLAIN, 6)
                beam(b[4] - U * .16, b[4] + U * .16, .1, .1, p['ld'], 0, PLAIN); beam(b[0], b[8], .022, None, '#d8c9a0', 0, PLAIN)
            else: arm(s, p, evil, (.86, 1.12, .16))
def mage(evil):
    p = pal(evil); boots(p, evil); tr = '#bfa873' if not evil else '#8a4a70'; un = '#55738f' if not evil else '#6a4a7c'
    lat([(.62, .4, .33), (1.2, .33, .28)], un, PLAIN, 9); drape([(1.22, .37, .31), (.85, .5, .42), (.36, .64, .54)], .36, 2 * pi - .36, [.9] * 3, CD, 12, .05, CLOTH, hem=tr)
    [path([(s * .13, 1.18, .32), (s * .175, .85, .4), (s * .23, .42, .52)], .06, .04, tr) for s in (1, -1)]
    lat([(1.16, .37, .3), (1.5, .44, .34), (1.85, .42, .32)], CL, CLOTH, 11); lat([(1.09, .425, .355), (1.25, .425, .355)], p['le'], PLAIN, 11, cap=False); box(0, 1.175, .365, .18, .16, .06, p['gold'], PLAIN, .02); strap(p, i0=2)
    drape([(2.06, .22, .24), (1.88, .5, .4), (1.6, .68, .52)], .2, 2 * pi - .2, [.86] * 3, [.7] * 3, 12, 0, CLOTH, hem=tr)
    with head(.84): hood(tr, 1.25); face(2.18, .13)
    box(.44, .98, .1, .14, .34, .28, p['ld'], PLAIN, .03); box(.45, .98, .1, .15, .26, .2, '#c9b889', PLAIN, 0)
    with at(-.42, 1.05, .16, 0, 0, .15): lat([(-.18, .07, .07), (.18, .07, .07)], '#c9b889', PLAIN, 7)
    for s in (1, -1):
        with limb(2 if s < 0 else -2, 1.7):
            if s > 0: arm(s, p, evil, (.84, 1.1, .16)); continue
            h = Vector((-1.02, 1.3, .5)); arm(s, p, evil, h, (-.74, 1.42, .06)); w = '#5e3f28' if not evil else '#332a30'; X, Z = h.x, h.z; tube([(X + .06, .03, Z), (X - .04, .7, Z + .05), (X + .02, 1.3, Z), (X - .05, 1.9, Z + .03), (X, 2.4, Z)], .055, .085, w, WOOD, 6)
            for i in range(4): a = i * pi / 2 + .4; tube([(X, 2.32, Z), (X + math.sin(a) * .25, 2.52, Z + math.cos(a) * .25), (X + math.sin(a) * .29, 2.75, Z + math.cos(a) * .29), (X + math.sin(a) * .22, 2.98, Z + math.cos(a) * .22)], .065, .018, w, WOOD, 4)
            g = ('#8cc8e8', '#ddf4ff', '#5fa3d0') if not evil else ('#8a2ad8', '#c65cff', '#6414b8')
            with at(X, 2.78, Z, k=1.65):
                q = [(math.sin(i * pi / 3) * .15, math.cos(i * pi / 3) * .15) for i in range(6)]
                for i in range(6): (ax, az), (bx, bz) = q[i], q[(i + 1) % 6]; c = [v * .62 for v in hexc(g[i % 3])]; poly([(ax, 0, az), (bx, 0, bz), (bx * .9, .16, bz * .9), (ax * .9, .16, az * .9)], c, GLOW); poly([(ax * .9, .16, az * .9), (bx * .9, .16, bz * .9), (0, .42, 0)], [v * .62 for v in hexc(g[(i + 1) % 3])], GLOW); poly([(ax, 0, az), (bx, 0, bz), (0, -.2, 0)], c, GLOW)
def wheel(x, z, r, wood, iron, evil): # hjul i planet y-z
    with at(x, r, z, pi / 2):
        n = 14; A = [(math.sin(i / n * 2 * pi), math.cos(i / n * 2 * pi)) for i in range(n)]
        for i in range(n):
            a, b = A[i], A[(i + 1) % n]; m = Vector((a[0] + b[0], a[1] + b[1], 0)).normalized(); q = lambda k, z: [(a[0] * k, a[1] * k, z), (b[0] * k, b[1] * k, z)]; poly([*q(r, -.1), *q(r, .1)[::-1]], iron, PLAIN, None, m); poly([*q(r * .8, -.08), *q(r * .8, .08)[::-1]], wood, PLAIN, None, -m)
            for s in (1, -1): poly([*q(r, .1 * s), *q(r * .92, .09 * s)[::-1]], iron, PLAIN, None, Vector((0, 0, s))); poly([*q(r * .92, .09 * s), *q(r * .8, .08 * s)[::-1]], wood, PLAIN, None, Vector((0, 0, s)))
        for i in range(5):
            with at(0, 0, 0, 0, 0, i * pi / 5): box(0, 0, 0, .1, r * 1.64, .09, wood, PLAIN, 0)
        for s in (1, -1): ell((0, 0, .06 * s), (.17, .17, .16), iron, PLAIN, 7, 3)
        if evil: [spike((A[i][0] * r, A[i][1] * r, 0), (A[i][0], A[i][1], 0), .13, .06, '#6a6462') for i in range(0, n, 2)]
def ballista(evil):
    p = pal(evil); w = p['wd']; wl = mixc(w, '#ffffff', .1); ir = '#484347' if evil else '#6c747c'; X = Vector((1, 0, 0))
    for s in (1, -1): wheel(s * 1.2, .1, .82, w, ir, evil); beam((s * .55, .72, 1.0), (s * .5, .6, -1.5), .24, .24, w, .03, PLAIN); beam((s * .55, .8, .85), (s * .3, 2.0, .2), .24, .2, wl, .03, PLAIN); beam((s * .55, .8, -.75), (s * .3, 2.0, .05), .22, .2, wl, .03, PLAIN); box(s * .32, 2.0, .12, .16, .4, .44, ir, PLAIN, .04); box(s * .55, .74, .95, .3, .32, .2, ir, PLAIN, .03); lat([(1.2, .17, .16), (1.42, .17, .16)], CL, CLOTH, 7, s * .46, .62)
    beam((-1.15, .82, .1), (1.15, .82, .1), .19, None, ir, 0, PLAIN); beam((-.6, .72, 1.0), (.6, .72, 1.0), .24, .24, w, .03, PLAIN); beam((-.55, .62, -1.35), (.55, .62, -1.35), .24, .24, w, .03, PLAIN); beam((0, .75, -.9), (0, .16, -2.7), .3, .28, w, .03, PLAIN); box(0, .16, -2.75, .55, .3, .4, ir, PLAIN, .05)
    d = Vector((0, .6, .8)); u = Vector((0, .8, -.6)); c = Vector((0, 2.1, .12)); a, b = c - d * 1.9, c + d * 1.75; beam(a, b, .36, .3, wl, .03, PLAIN)
    for k in (-1.3, -.4, .7, 1.5): beam(c + d * k - d * .08, c + d * k + d * .08, .43, .38, ir, 0, PLAIN)
    f = c + d * 1.25 + u * .24; bow = [f + X * x - d * z for x, z in ((-2.15, 1.05), (-1.65, .6), (-1.0, .2), (-.35, 0), (.35, 0), (1.0, .2), (1.65, .6), (2.15, 1.05))]
    for i, (q, r) in enumerate(zip(bow, bow[1:])): k = .24 - .035 * abs(i - 3); beam(q, r, k, k, w, .03, PLAIN)
    for i in (1, 2, 5, 6): v = (bow[i + 1] - bow[i - 1]).normalized(); beam(bow[i] - v * .1, bow[i] + v * .1, .26, .26, ir, 0, PLAIN)
    for s in (1, -1): beam(f + X * s * .33 - u * .28, f + X * s * .33 + u * .3, .24, .3, ir, .04, PLAIN)
    st = c - d * .65 + u * .24
    for q in (bow[0], bow[-1]): beam(q, st, .055, None, '#c9b27c', 0, PLAIN)
    t = b + d * .75 + u * .25; beam(st, t, .1, None, '#8a6440', 0, PLAIN)
    for s in (1, -1):
        spike(t + X * s * .12, X * s * .8 - d * .7, .34, .12, p['st'], 4)
        if s > 0: spike(t - d * .08, d, .95, .25, p['st'], 4)
        kite(st + d * .1, -d * .8 + X * s * .5, .4, .1, u, CL if 0 else '#c9bfa8', .02)
    br = '#a8842f' if not evil else '#5a5254'
    with at(.0, 1.0, -1.2, pi / 2):
        lat([(-.02, .01, .01), (0, .02, .02)], w, PLAIN, 3); 
        for z in (.33, -.4): disc((0, 0, z), .3, .07, br, PLAIN, 10, 0, 0, mixc(br, '#000000', .3), .07)
    beam((-.45, 1.0, -1.2), (.7, 1.0, -1.2), .16, None, '#a98d62', 0, PLAIN); beam((.68, 1.0, -1.2), (.68, 1.32, -1.05), .07, None, ir, 0, PLAIN); beam((.6, 1.32, -1.05), (.92, 1.32, -1.05), .09, None, w, 0, PLAIN)
    pz = -1.5; beam((-.62, .7, pz), (-.68, 3.0, pz), .08, None, w, 0, PLAIN); beam((-1.12, 2.92, pz), (-.24, 2.92, pz), .07, None, w, 0, PLAIN)
    for s in (1, -1):
        z = pz + .06 * s; poly([(-1.06, 2.9, z), (-.3, 2.9, z), (-.3, 1.75, z), (-.45, 1.92, z), (-.58, 1.6, z), (-.72, 1.86, z), (-.9, 1.62, z), (-1.06, 1.85, z)], CL, CLOTH, None, Vector((0, 0, s))); e = '#c9a94e' if not evil else '#a77bc4'; [poly([(-.68 + math.sin(a) * r, 2.42 + math.cos(a) * r * 1.2, z + .015 * s) for a, r in ((k, .22), (k + .5, .07), (k - .5, .07))], e, PLAIN, None, Vector((0, 0, s))) for k in (0, 1.57, 3.14, 4.71)]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'beasts.py')).read()) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'beasts.py')) else None
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lords.py')).read())
UNITS = dict(soldier=lambda: soldier(0), esoldier=lambda: soldier(1), archer=lambda: archer(0), earcher=lambda: archer(1), mage=lambda: mage(0), emage=lambda: mage(1), ballista=lambda: ballista(0), eballista=lambda: ballista(1), **BEASTS, **LORDS, **PROPS)
if __name__ == '__main__':
    for n, f in UNITS.items():
        if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
        M.start(); cur.clear(); rnd.seed(5); f()
        if n in PROPS: M.bake(n not in FLOAT); M.write(n); json.dump([], open(f'{M.RAW}/{n}.json', 'w')); continue
        lay = M.L[:]; M.L[:] = [l % 20 for l in lay]; K0 = [list(k) for k in M.K]; M.bake(False, 40, 1.1 if n[:5] not in ('troll', 'rimeb', 'rimel', 'rimea', 'rimec') else 5); soft = dict(wraith=.45, harpy=.45, hunter=.75, chief=.75).get(n, .88); M.K[:] = [[a + (b - a) * soft for a, b in zip(q, k)] for q, k in zip(K0, M.K)]; M.L[:] = lay; M.write(n); json.dump(cur, open(f'{M.RAW}/{n}.json', 'w'))
