# Drakens fasta delar efter skisserna: huvud, käke, ben och fötter. Skulpteras av mjuka former som smälts ihop i Blender och täcks med fjällplåtar.
# Kör: python tools/drake.py [del ...]   och sedan python tools/models.py pack
# Hörnens lager säger vilken av drakens färger de får: 0 hud, 1 rygg, 2 buk, 3 horn, 4 gap, 6 mörkt
import bpy, sys, os, math, random, struct, numpy as np
from mathutils import Vector as V, bvhtree, Matrix
SKIN, BACK, BELLY, HORN, MOUTH, DARK = 0, 1, 2, 3, 4, 6; RAW = os.environ.get('RAW', '/tmp/cinder-models'); os.makedirs(RAW, exist_ok=True); rnd = random.Random(3)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))

class Sculpt:
    def __init__(s): s.v, s.f = [], []
    def grid(s, rows, close=True):  # slutet skal av ringar
        b = len(s.v); n = len(rows[0]); [s.v.extend(r) for r in rows]
        for i in range(len(rows) - 1):
            for j in range(n): a, c = b + i * n + j, b + i * n + (j + 1) % n; s.f.append((a, c, c + n, a + n))
        s.f.append(tuple(range(b + n - 1, b - 1, -1))); s.f.append(tuple(range(b + (len(rows) - 1) * n, b + len(rows) * n)))
    def loft(s, sec, n=28):  # [z, y, bredd, höjd, fyrkantighet]
        pw = lambda v, k: math.copysign(abs(v) ** k, v); s.grid([[V((pw(math.sin(j / n * 6.2832), k) * w, y + pw(math.cos(j / n * 6.2832), k) * h, z)) for j in range(n)] for z, y, w, h, k in sec])
    def blob(s, c, r, rot=None, both=False):
        for q in ((1, -1) if both else (1,)):
            C = V((c[0] * q, c[1], c[2])); s.grid([[C + V((math.sin(a) * math.cos(t) * r[0], math.cos(a) * r[1], math.sin(a) * math.sin(t) * r[2])) for t in [j / 14 * 6.2832 for j in range(14)]] for a in [.12 + i / 9 * 2.9 for i in range(10)]])
    def tube(s, pts, both=False, n=12):  # [(x, y, z, r)]
        for q in ((1, -1) if both else (1,)):
            p = [V((a[0] * q, a[1], a[2])) for a in pts]; R = [a[3] for a in pts]; T = [(p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized() for i in range(len(p))]
            p = [p[0] - T[0] * R[0] * .6] + p + [p[-1] + T[-1] * R[-1] * .6]; R = [R[0] * .55] + R + [R[-1] * .55]; T = [T[0]] + T + [T[-1]]; X = T[0].orthogonal().normalized(); rows = []
            for a, t, r in zip(p, T, R): X = (X - t * X.dot(t)).normalized(); Y = t.cross(X); rows.append([a + (X * math.cos(k / n * 6.2832) + Y * math.sin(k / n * 6.2832)) * r for k in range(n)])
            s.grid(rows)
    def melt(s, voxel, tris, smooth=2):
        bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(s.v, [], s.f); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
        import bmesh; b = bmesh.new(); b.from_mesh(me); isl = set(b.faces)
        while isl:  # varje skal ska vända utåt
            g = [isl.pop()]; q = list(g)
            while q:
                for e in q.pop().edges:
                    for f in e.link_faces:
                        if f in isl: isl.discard(f); q.append(f); g.append(f)
            c = sum((f.calc_center_median() for f in g), V()) / len(g)
            if sum((f.calc_center_median() - c).dot(f.normal) * f.calc_area() for f in g) < 0: bmesh.ops.reverse_faces(b, faces=g)
        b.to_mesh(me); b.free()
        m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth; bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get(); n = sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / n); m.use_symmetry = True; m.symmetry_axis = 'X'
        dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); return [v.co.copy() for v in e.vertices], [tuple(t.vertices) for t in e.loop_triangles]

class Out:
    def __init__(s, v, f, region, soft=.42):
        s.v0, s.f0 = v, f; s.tree = bvhtree.BVHTree.FromPolygons(v, f); nv = [V() for _ in v]; s.t = []
        for t in f:
            n = (v[t[1]] - v[t[0]]).cross(v[t[2]] - v[t[0]])
            for i in t: nv[i] += n
        nv = [n.normalized() for n in nv]
        for t in f:
            n = (v[t[1]] - v[t[0]]).cross(v[t[2]] - v[t[0]])
            if n.length < 1e-9: continue
            n.normalize(); c = (v[t[0]] + v[t[1]] + v[t[2]]) / 3; r = region(c, n); k = .97 + rnd.random() * .05; s.t.append(([v[i] for i in t], [(n * (1 - soft) + nv[i] * soft).normalized() for i in t], r, [k] * 3))
    def face(s, ps, r, k):
        n = (ps[1] - ps[0]).cross(ps[2] - ps[0]).normalized(); s.t.append((ps, [n] * 3, r, k))
    def hit(s, o, d): h = s.tree.ray_cast(V(o), V(d).normalized()); return (h[0], h[1]) if h[0] else (None, None)
    def plate(s, p, n, back, l, w, up, r, k=1):  # spetsigt fjäll med ås i mitten, pekar åt back och reser sig baktill
        B = (V(back) - n * V(back).dot(n)).normalized(); X = n.cross(B); a = p - B * l * .42 - n * .02; m = p + n * up * .55; L, R_ = p - B * l * .05 + X * w - n * .015, p - B * l * .05 - X * w - n * .015; e = p + B * l * .6 + n * up; u = p + B * l * .1 - n * .02
        for q in ((a, L, m), (R_, a, m), (L, e, m), (e, R_, m)):
            if (q[1] - q[0]).cross(q[2] - q[0]).dot(n) < 0: q = (q[0], q[2], q[1])
            s.face(list(q), r, [k * (1.12 if v is m or v is e else .72) for v in q])
        for q in ((L, e, u), (e, R_, u)):
            if (q[1] - q[0]).cross(q[2] - q[0]).dot(n) > 0: q = (q[0], q[2], q[1])
            s.face(list(q), r, [k * .5] * 3)
    def horn(s, pts, r0, r=HORN, seg=5, ring=6, flat=1, k=1):  # horn i tydliga led
        p = [V(a) for a in pts]; c = lambda t: (lambda i, f: p[i].lerp(p[i + 1], f))(min(int(t * (len(p) - 1)), len(p) - 2), t * (len(p) - 1) - min(int(t * (len(p) - 1)), len(p) - 2)); cen = sum(p, V()) / len(p); rows = []
        for i in range(seg):
            for q, g, sh in ((0, 1.1, .8), (1, .97, 1.05)): t = (i + q * .94) / seg; T = (c(min(1, t + .05)) - c(max(0, t - .05))).normalized(); X = T.orthogonal().normalized() if not rows else (rows[-1][1] - T * rows[-1][1].dot(T)).normalized(); Y = T.cross(X); R = r0 * (1 - t) ** .8 * g + .004; rows.append(([c(t) + (X * math.cos(a / ring * 6.2832) + Y * math.sin(a / ring * 6.2832) * flat) * R for a in range(ring)], X, sh * k * (.7 + .4 * t), c(t)))
        for A, B in zip(rows, rows[1:]):
            for j in range(ring):
                q = [A[0][j], A[0][(j + 1) % ring], B[0][(j + 1) % ring], B[0][j]]; m = sum(q, V()) / 4 - (A[3] + B[3]) / 2
                for t, h in (((0, 1, 2), (A[2], A[2], B[2])), ((0, 2, 3), (A[2], B[2], B[2]))):
                    z = [q[i] for i in t]
                    if (z[1] - z[0]).cross(z[2] - z[0]).length < 1e-8: continue
                    if (z[1] - z[0]).cross(z[2] - z[0]).dot(m) < 0: z = [z[0], z[2], z[1]]; h = (h[0], h[2], h[1])
                    s.face(z, r, list(h))
    def save(s, name, dist=.9, rays=44, scale=1.0):
        P = [p for t in s.t for p in t[0]]; N = [n for t in s.t for n in t[1]]; K = [k for t in s.t for k in t[3]]; L = [t[2] for t in s.t for _ in range(3)]; F = [(i, i + 1, i + 2) for i in range(0, len(P), 3)]; tree = bvhtree.BVHTree.FromPolygons(P, F); g = {}
        dirs = [V((math.cos(i * 2.4) * math.sqrt((i + .5) / rays), math.sin(i * 2.4) * math.sqrt((i + .5) / rays), math.sqrt(1 - (i + .5) / rays))) for i in range(rays)]
        for i, (p, n) in enumerate(zip(P, N)):
            key = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key not in g:
                c = (P[i // 3 * 3] + P[i // 3 * 3 + 1] + P[i // 3 * 3 + 2]) / 3; o = p.lerp(c, .2) + n * .012; X = n.orthogonal().normalized(); Y = n.cross(X); a = 0
                for d in dirs:
                    h = tree.ray_cast(o, X * d.x + Y * d.y + n * d.z, dist)
                    if h[0]: a += 1 - h[3] / dist * .7
                g[key] = .4 + .6 * (1 - a / rays) ** .9
            K[i] *= g[key]
        uv = []; # fjällen läggs från den sida ytan vetter mot
        for i, p in enumerate(P):
            n = (N[i // 3 * 3] + N[i // 3 * 3 + 1] + N[i // 3 * 3 + 2]); a = max(range(3), key=lambda q: abs(n[q])); uv.append((p.y, p.z) if a == 0 else (p.x, p.z) if a == 1 else (p.x, p.y))
        # slå ihop lika hörn
        ix, un, out = {}, [], []
        for i in range(len(P)):
            k = (tuple(round(c, 4) for c in P[i]), tuple(round(c * 40) for c in N[i]), round(K[i] * 60), L[i], tuple(round(c, 3) for c in uv[i]))
            if k not in ix: ix[k] = len(un); un.append(i)
            out.append(ix[k])
        n = len(un); assert n < 65536; a = np.array([list(P[i]) for i in un], 'f4'); h = float(np.abs(a).max()) * 1.0001; col = np.clip(np.array([K[i] for i in un]) * 200, 0, 255).round().astype('u1')
        with open(f'{RAW}/{name}.bin', 'wb') as o: o.write(struct.pack('<IIf', n, len(out), h)); o.write((a / h * 32767).round().astype('<i2').tobytes()); o.write((np.array([uv[i] for i in un], 'f4') * 1024).round().astype('<i2').tobytes()); o.write(np.array(out, '<u2').tobytes()); o.write((np.array([list(N[i]) for i in un]) * 127).round().astype('i1').tobytes()); o.write(np.repeat(col[:, None], 3, 1).tobytes()); o.write(np.array([L[i] for i in un], 'u1').tobytes())
        print(f'{name:9} hörn {n:6} trianglar {len(out) // 3:6}')

def head(lod=False):
    s = Sculpt()
    s.loft([[-.95, .02, .3, .34, .9], [-.7, .08, .56, .5, .85], [-.3, .13, .66, .58, .8], [.1, .17, .62, .54, .75], [.42, .2, .5, .44, .7], [.8, .19, .45, .39, .55], [1.25, .12, .39, .31, .5], [1.7, .1, .35, .27, .45], [2.05, .1, .31, .26, .45], [2.26, .02, .24, .2, .5], [2.36, -.06, .14, .1, .6]])
    s.tube([(.3, .56, -.45, .12), (.5, .57, -.05, .16), (.6, .48, .32, .16), (.53, .34, .78, .12), (.33, .33, 1.05, .07)], True)  # bryn
    s.tube([(.52, .44, .2, .07), (.59, .39, .44, .085), (.53, .27, .78, .065)], True, 10)
    s.blob((.52, .04, .12), (.17, .17, .5), both=True); s.blob((.5, -.08, -.35), (.24, .38, .42), both=True)  # kindben och käkmuskel
    s.tube([(.19, .33, 1.6, .07), (.23, .37, 1.92, .11), (.2, .27, 2.15, .07)], True); s.tube([(0, .62, .2, .13), (0, .54, .8, .1), (0, .41, 1.3, .07), (0, .34, 1.8, .05)])
    s.tube([(.44, -.13, .35, .08), (.39, -.12, .9, .08), (.36, -.13, 1.4, .075), (.35, -.13, 1.85, .08), (.24, -.12, 2.18, .075)], True)  # läpp
    v, f = s.melt(.045 if not lod else .07, 520 if lod else 1500)
    reg = lambda c, n: DARK if (V((abs(c.x), c.y, c.z)) - V((.5, .24, .5))).length < .19 or c.y < -.13 and n.y > -.6 and n.y < -.1 and c.z > .2 and abs(c.x) > .2 else MOUTH if n.y < -.6 and c.y < -.02 and c.z > .35 and c.z < 2.1 and abs(c.x) < .31 else BELLY if n.y < -.5 and c.z < .1 else SKIN
    o = Out(v, f, reg)
    if not lod:
        eye = V((.5, .27, .46))
        for i in range(8):  # rader av fjäll bakåt över hjässa, nos och kinder
            z = 1.95 - i * .37
            for j in range(-7, 8):
                a = (j + (i % 2) * .5) * .36
                if abs(a) > 1.95: continue
                d = V((math.sin(a), math.cos(a), 0)); p, n = o.hit(V((0, .1, z)) + d * 2, -d)
                if not p or (V((abs(p.x), p.y, p.z)) - eye).length < .3 or n.y < -.35 or abs(a) > .9 and z > .6 or p.y < -.03 and z > .3 or z > 1.9 and abs(p.x) > .1: continue
                sz = .78 + .3 * sm(1.6, -.4, z); o.plate(p, n, (0, .1, -1), (.5 if z < .9 else .42) * sz, .23 * sz, .035 + .09 * sm(1.2, -.6, z), BACK if abs(a) < .5 else SKIN, .92 + rnd.random() * .14)
    for q in (1, -1):  # näsborre, taggar över brynet och bakåt från kinden
        for t in ([(.3, .31, 2.02), (.32, .3, 1.98), (.33, .24, 2.12)], ): p = [V((a * q, b, c + .06)) for a, b, c in t]; o.horn([p[0] + V((-.1 * q, 0, -.06)), p[1] + V((.05 * q, .03, .04))], .085, DARK, 1, 6)
        for i in range(4): o.horn([(q * (.5 + (i == 1) * .05 - i * .012), .56 + i * .01, .42 - i * .24), (q * (.6 + (i == 1) * .04), .68 + i * .02, .24 - i * .24), (q * .62, .75 + i * .03, .0 - i * .26)], .105, HORN, 2, 5)
        for i in range(3 if lod else 5): l = (.75, .95, .8, .62, .45)[i]; y = .3 - i * .17; z = -.55 + i * .07; o.horn([(q * .5, y, z), (q * (.74), y + .02, z - l * .45), (q * (.86 - i * .02), y + .1 - i * .05, z - l)], .15 - i * .012, HORN, 3, 6, .75)
    if not lod:
        for i in range(5): o.horn([(0, .62 - i * .045 - (i > 2) * .03, .15 + i * .36), (0, .78 - i * .06, .0 + i * .36), (0, .82 - i * .07, -.16 + i * .36)], .085 - i * .008, HORN, 2, 5, .6)
    return o
def jaw(lod=False):  # i käkledens rymd: led i origo
    s = Sculpt()
    s.loft([[-.42, .03, .3, .16, .9], [-.1, -.08, .47, .22, .8], [.3, -.1, .43, .18, .75], [.8, -.09, .33, .14, .72], [1.3, -.08, .3, .14, .72], [1.68, -.13, .29, .23, .55], [1.98, -.12, .24, .21, .55], [2.12, -.08, .14, .12, .7]])
    s.tube([(.4, .02, .4, .06), (.32, .03, .9, .06), (.29, .03, 1.4, .06), (.26, .03, 1.75, .06), (.14, .03, 2.02, .06)], True); v, f = s.melt(.045 if not lod else .07, 260 if lod else 620)
    o = Out(v, f, lambda c, n: MOUTH if n.y > .6 and c.z > .05 and abs(c.x) < .27 and c.y > -.08 and c.z < 1.95 else BELLY if n.y < -.55 else SKIN)
    if not lod:
        for i in range(6):
            z = 1.75 - i * .3
            for q in (1, -1):
                for y in (-.1, -.2): p, n = o.hit((q * 2, y + (i % 2) * .05, z), (-q, 0, 0)); p and n.y > -.5 and o.plate(p, n, (0, 0, -1), .32, .1, .05, SKIN, .85 + rnd.random() * .25)
        s2 = [((-.0, -.02, .8), (.0, .02, 1.3), (0, .0, 1.7))]; o.horn(s2[0], .13, MOUTH, 2, 6, .4, 1.5)
    for q in (1, -1): o.horn([(q * .3, -.2, .75), (q * .36, -.32, .6), (q * .38, -.38, .38)], .085, HORN, 2, 5); o.horn([(q * .38, -.22, .25), (q * .47, -.34, .06), (q * .5, -.38, -.2)], .1, HORN, 2, 5)
    o.horn([(0, -.2, 1.95), (0, -.4, 1.92), (0, -.54, 1.76)], .15, HORN, 2, 5); return o
def scaled(o, zs, a0, a1, na, back, l, w, up, reg=SKIN, axis=(0, 0)):
    for i, y in enumerate(zs):
        for j in range(na):
            a = a0 + (a1 - a0) * (j + (i % 2) * .5) / na; d = V((math.sin(a), 0, math.cos(a))); p, n = o.hit(V((axis[0], y, axis[1])) + d * 3, -d)
            if p: o.plate(p, n, back, l, w, up, reg, .9 + rnd.random() * .12)
def upper(lod=False):  # lår och överarm: 1.2 lång längs y, tjock ände uppåt, framsidan mot +z
    s = Sculpt(); s.blob((0, .22, -.02), (.5, .6, .62)); s.tube([(0, .1, 0, .38), (0, -.3, .03, .3), (0, -.58, .02, .25)]); s.blob((0, -.1, .2), (.3, .42, .3)); v, f = s.melt(.05, 160 if lod else 380); o = Out(v, f, lambda c, n: SKIN)
    if not lod: scaled(o, [.52, .3, .08, -.14, -.34], 0, 6.28, 8, (0, -1, 0), .42, .19, .035)
    return o
def lower(lod=False):  # vad och underarm med taggar baktill
    s = Sculpt(); s.tube([(0, .58, 0, .24), (0, .3, -.03, .28), (0, -.1, -.01, .22), (0, -.55, 0, .17)]); s.blob((0, .26, -.13), (.22, .34, .24)); v, f = s.melt(.05, 120 if lod else 300); o = Out(v, f, lambda c, n: SKIN)
    if not lod: scaled(o, [.42, .22, .02, -.18, -.38], 0, 6.28, 6, (0, -1, 0), .38, .16, .03)
    for i in range(2 if lod else 3): y = .5 - i * .27; o.horn([(0, y - .1, -.16 + i * .02), (0, y + .05, -.38 + i * .04), (0, y + .28, -.54 + i * .08)], .13 - i * .02, HORN, 2, 5, .7)
    return o
def foot(lod=False):  # fotleden i origo, sulan vid -.24, tårna framåt
    s = Sculpt(); s.tube([(0, .1, -.04, .17), (0, -.04, .06, .19)]); s.blob((0, -.07, .12), (.27, .15, .27)); T = [(-.36, .54), (0, .66), (.36, .54)]
    for x, z in T: s.tube([(x * .4, -.06, .18, .12), (x * .75, .02, z * .6, .125), (x, -.09, z * .86, .105), (x * 1.06, -.14, z, .09)], n=10)
    s.tube([(0, -.05, -.1, .1), (0, -.09, -.34, .09)]); v, f = s.melt(.04, 180 if lod else 480); o = Out(v, f, lambda c, n: BELLY if n.y < -.8 else SKIN)
    for x, z in T: o.horn([(x * 1.02, -.09, z - .02), (x * 1.13, -.06, z + .16), (x * 1.18, -.23, z + .34)], .088, HORN, 3, 6)
    o.horn([(0, -.08, -.32), (0, -.06, -.46), (0, -.22, -.6)], .075, HORN, 2, 6)
    if not lod:
        for x, z in T:
            for k in (.35, .62, .86): p, n = o.hit((x * (.3 + k * .75), 2, z * k + .06), (0, -1, 0)); p and o.plate(p, n, (x * .5, 0, 1), .2, .1, .04, BACK, 1)
    return o
PARTS = {n + e: (lambda f, l: lambda: f(l))(f, bool(e)) for n, f in (('dhead', head), ('djaw', jaw), ('dupper', upper), ('dlower', lower), ('dfoot', foot)) for e in ('', '_')}
if __name__ == '__main__':
    for n in sys.argv[1:] or PARTS: rnd.seed(3); PARTS[n]().save(n)
