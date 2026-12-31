# Jägarna och monstren. Läses in av units.py.
N3 = lambda *v: Vector(v).normalized()
STEEL, STEELD, ORG, ORGD, LTH, SLV = '#676d73', '#474c51', '#b04a20', '#7c3018', '#4e382b', '#3f322c'
def sheet(rows, col, col2=None, lay=PLAIN): # tyg eller segel: rader av punkter, syns från båda håll
    n = len(rows[0]); V3 = [[Vector(p) for p in r] for r in rows]
    NV = [[Vector() for _ in r] for r in rows]
    for i in range(len(rows) - 1):
        for j in range(n - 1):
            m = (V3[i][j + 1] - V3[i + 1][j]).cross(V3[i + 1][j + 1] - V3[i][j])
            for y, x in ((i, j), (i, j + 1), (i + 1, j), (i + 1, j + 1)): NV[y][x] += m
    NV = [[v.normalized() for v in r] for r in NV]
    for i in range(len(rows) - 1):
        for j in range(n - 1):
            a, b, c, d = V3[i][j], V3[i][j + 1], V3[i + 1][j + 1], V3[i + 1][j]; o = (NV[i][j], NV[i][j + 1], NV[i + 1][j + 1], NV[i + 1][j]); m = (b - a).cross(d - a); m = m if m.length > 1e-6 else (c - b).cross(d - b); m.normalize(); k = mixc(col, col2 or col, (i + (j % 2) * .6) / max(1, len(rows) - 1)) if col2 else col
            for s in (1, -1): poly([p + v * .012 * s for p, v in zip((a, b, c, d), o)], mixc(k, '#000000', 0 if s > 0 else .12), lay, None, m * s)
def horse(chief):
    hc, dk = '#4a4442', '#2c2727'; s = Sculpt()
    s.tube([(0, 1.44, -1.0, .47), (0, 1.36, -.4, .5), (0, 1.36, .25, .51), (0, 1.5, .72, .5)]); s.tube([(0, 1.62, .78, .5), (0, 2.02, 1.12, .41), (0, 2.38, 1.3, .31), (0, 2.56, 1.42, .24)], n=14); s.tube([(0, 2.52, 1.44, .27), (0, 2.36, 1.74, .22), (0, 2.16, 2.02, .165), (0, 2.08, 2.1, .16)]); s.blob((0, 2.36, 1.6), (.19, .3, .22)); s.blob((0, 1.52, -1.0), (.54, .5, .46)); s.blob((.25, 1.15, .72), (.22, .4, .28), both=True); s.blob((.27, 1.2, -1.0), (.23, .42, .34), both=True)
    mold(s, .085, 620, lambda c, n: mixc(hc, dk, .75 if c.y < 1.1 or c.z > 1.98 else .25 * (n.y < 0)), soft=.75)
    for x, z, k in ((.27, .72, 1), (-.27, .72, -1), (.28, -1.0, -1), (-.28, -1.0, 1)):
        with limb(k, 1.3, z): lat([(.0, .15, .18, 0, .03), (.12, .12, .14)], '#171416', PLAIN, 7, x, z); lat([(.11, .19, .2, 0, -.01), (.38, .1, .11)], dk, PLAIN, 7, x, z); lat([(.34, .1, .11), (.68, .125, .13), (.95, .15, .18), (1.35, .2, .27)], hc, PLAIN, 7, x, z)
    if not chief:
        s = Sculpt(); s.tube([(0, 2.72, 1.5, .1), (0, 2.68, 1.24, .15), (.1, 2.38, .96, .19), (.13, 2.02, .72, .17), (.1, 1.85, .55, .08)]); s.tube([(.24, 2.5, 1.2, .1), (.35, 2.15, 1.05, .12), (.36, 1.85, .9, .06)]); s.tube([(0, 2.74, 1.42, .1), (0, 2.58, 1.72, .07), (.02, 2.42, 1.86, .03)]); mold(s, .07, 200, lambda c, n: mixc(dk, '#4c4543', .5 * (n.y > .4)), soft=.35)
    else:
        for i in range(5): t = i / 4; c = Vector((0, 2.44 - t * .62, 1.24 - t * .5)); R = .36 + t * .15; a = N3(0, .72, .69); u = N3(0, .69, -.72); path([c + Vector((math.sin(q) * R, 0, 0)) + u * math.cos(q) * R for q in (-1.9, -1.1, -.4, .4, 1.1, 1.9)], .07, .25, STEEL if i % 2 else STEELD)
    s = Sculpt(); s.tube([(0, 1.75, -1.38, .12), (0, 1.72, -1.62, .17), (.03, 1.3, -1.82, .2), (.05, .8, -1.86, .17), (.02, .42, -1.8, .04)]); mold(s, .08, 130, lambda c, n: mixc(dk, '#4c4543', .5 * (n.x > .3)), soft=.35)
    for q in (.12, -.12): spike((q, 2.68, 1.4), (q * .8, 1, .15), .24, .075, hc)
    sheet([[(-.13, 2.74, 1.66), (0, 2.8, 1.74), (.13, 2.74, 1.66)], [(-.15, 2.55, 1.87), (0, 2.61, 1.96), (.15, 2.55, 1.87)], [(-.11, 2.34, 2.1), (0, 2.38, 2.18), (.11, 2.34, 2.1)]], STEEL, STEELD); [spike((0, y, z), (0, .75, 1), .07, .1, ORG, 3) for y, z in ((2.68, 1.84), (2.48, 2.06))]
    for q in (1, -1): ell((q * .2, 2.45, 1.68), (.035, .045, .05), '#0c0909', PLAIN, 5, 3); path([(q * .17, 2.18, 1.98), (q * .25, 2.05, 1.7), (q * .5, 1.88, 1.0), (q * .45, 2.0, .5), (.33 if q > 0 else -.3, 2.14, .36)], .04, .055, '#6a4430'); path([(q * .19, 2.2, 1.96), (q * .24, 2.6, 1.52)], .035, .05, '#6a4430')
    drape([(1.72, .54, .5, 0, .72), (1.45, .57, .56, 0, .72), (1.24, .46, .54, 0, .72)], -1.05, 1.05, STEEL, STEELD, 6, .1)
    if not chief: kite((0, 1.64, 1.33), (0, -1, .1), .32, .15, (0, .1, 1), ORG, .04)
    for q in (0, .3, -.3) if chief else (.3, -.3): spike((q, 1.45, 1.27 - abs(q) * .35), (q * .8, .05, 1), .09, .08, '#8a9097', 4)
    if chief: [poly([(q - .055, 1.24 + abs(q) * .3, 1.29 - abs(q) * .42), (q + .055, 1.24 + abs(q) * .3, 1.29 - abs(q) * .42), (q + .045, .9 + abs(q) * .3, 1.24 - abs(q) * .42), (q - .045, .9 + abs(q) * .3, 1.24 - abs(q) * .42)], '#7d4527', PLAIN, None, Vector((0, .1, 1))) for q in (-.36, -.18, 0, .18, .36)]
    lat([(1.42, .56, .66), (1.7, .54, .6), (1.92, .4, .48)], '#5d3c2a', PLAIN, 11, 0, -.15); lat([(1.38, .575, .68), (1.47, .575, .68)], '#8f5a30', PLAIN, 11, 0, -.15, cap=False); lat([(.86, .54, .1), (1.4, .545, .1)], '#4b3022', PLAIN, 10, 0, .1, cap=False) if 0 else None
    with at(0, 2.02, -.98, 0, 0, pi / 2): lat([(-.48, .19, .19), (.48, .19, .19)], '#8b7048', PLAIN, 9); [lat([(y, .205, .205), (y + .07, .205, .205)], LTH, PLAIN, 9) for y in (-.32, .25)]
    for q in (1, -1): box(q * .56, 1.5, -.88, .24, .46, .5, '#69432c', PLAIN, .05); box(q * .575, 1.64, -.88, .26, .16, .54, '#573624', PLAIN, .03); box(q * .7, 1.5, -.88, .03, .1, .1, '#a8842f', PLAIN, 0)
    if chief: ell((.6, 1.02, -1.0), (.27, .31, .29), '#4a3f30', PLAIN, 7, 5); [path([(.6 + math.cos(a) * .24, 1.02 + math.sin(a) * .28, -1.0 + (k - .5) * .28) for a in [i * 2 * pi / 7 for i in range(8)]], .025, .025, '#6f5f45') for k in (0, 1)]; path([(.6, 1.3, -1), (.58, 1.6, -1)], .04, .04, '#6f5f45'); ell((-.62, 1.15, -.98), (.1, .26, .26), '#a08a5c', PLAIN, 8, 4)
def rider(chief):
    with at(0, 1.05, -.18):
        for q in (1, -1): seg((q * .28, .92, 0), (q * .6, .7, .34), .2, .165, SLV, n=7); ell((q * .5, .82, .2), (.17, .13, .24), ORG, PLAIN, 7, 4, rot=(.4, 0, -q * .5)); seg((q * .6, .72, .34), (q * .63, .12, .2), .15, .12, '#5f3d29', n=7); lat([(.44, .17, .18), (.56, .175, .185)], '#8f6340', PLAIN, 7, q * .615, .29); box(q * .63, .04, .27, .19, .15, .4, '#4a2e1f', PLAIN, .03); ell((q * .62, .72, .42), (.15, .16, .11), STEEL, PLAIN, 7, 4)
        lat([(.82, .42, .35), (1.08, .35, .29), (1.45, .44, .34), (1.72, .42, .31), (1.86, .22, .22)], SLV, PLAIN, 10); drape([(1.06, .37, .31), (.7, .46, .4)], .3, 2 * pi - .3, LTH, SLV, 9, .06)
        for r in range(4): # drakfjäll på bröst och rygg
            y = 1.7 - r * .15; w = .44 - abs(y - 1.5) * .22
            for b in (0, pi):
                for i in range(5): a = b + (i - 2 + (r % 2) * .5) * .36; kite((math.sin(a) * w, y, math.cos(a) * w * .8), (math.sin(a) * .1, -1, math.cos(a) * .1), .23, .1, (math.sin(a), .2, math.cos(a)), ORG if (i + r) % 2 else ORGD, .03, None, .45)
        lat([(.98, .395, .33), (1.11, .395, .33)], LTH, PLAIN, 10, cap=False); box(0, 1.045, .34, .16, .14, .06, '#a8842f', PLAIN, .02); path([(-.36, 1.8, .24), (-.12, 1.55, .37), (.12, 1.32, .37), (.32, 1.12, .24)], .1, .05, LTH); path([(-.36, 1.8, -.24), (0, 1.45, -.36), (.32, 1.12, -.24)], .1, .05, LTH)
        drape([(1.98, .24, .23), (1.84, .36, .31), (1.74, .42, .35)], 0, 2 * pi, '#8a3a20', '#6e2c18', 11, .05)
        with head(.94, 1.9):
            face(2.17, .02); st = STEEL; ell((0, 2.34, -.02), (.3, .36, .32), st, PLAIN, 11, 4, 0, 1.6); path([(0, 2.35 + math.sin(a) * .36, -.02 + math.cos(a) * .33) for a in [.3 + i * .5 for i in range(6)]], .05, .07, STEELD); lat([(2.31, .31, .33), (2.38, .305, .325)], STEELD, PLAIN, 11, 0, -.02, cap=False)
            for q in (1, -1): box(q * .25, 2.14, -.03, .045, .36, .26, st, PLAIN, .015)
            box(0, 2.12, -.25, .42, .38, .06, STEELD, PLAIN, .02)
            if chief: drape([(2.37, .3, .32), (2.29, .46, .48)], 0, 2 * pi, st, STEELD, 12); s = Sculpt(); s.blob((0, 1.98, .2), (.17, .12, .1)); s.tube([(0, 1.96, .22, .13), (0, 1.82, .27, .1), (0, 1.7, .28, .03)]); s.tube([(.2, 2.14, .1, .06), (.17, 1.98, .16, .08)], both=True); mold(s, .05, 110, lambda c, n: '#8a8178', soft=.35); box(0, 2.095, .28, .2, .05, .07, '#8a8178', PLAIN, 0)
        seg((.43, 1.68, 0), (.64, 1.36, .08), .155, .135, SLV, n=7); ell((.64, 1.36, .08), (.14, .14, .14), SLV, PLAIN, 6, 4); seg((.64, 1.36, .08), (.36, 1.14, .5), .125, .1, LTH, n=7); seg((.58, 1.3, .18), (.42, 1.18, .42), .15, .13, STEEL, n=7); mitt(Vector((.33, 1.12, .54)), N3(-.5, -.4, .7), 1, '#3a2820')
        with at(.49, 1.8, 0, 0, 0, -.5):
            for i, c in enumerate((ORG, ORGD)): ell((i * .05, -i * .1, 0), (.28 + i * .02, .19, .32 + i * .02), c, PLAIN, 9, 3, 0, 1.65)
            lat([(-.15, .325, .365, .05), (-.09, .315, .355, .05)], STEELD, PLAIN, 9, cap=False)
            if not chief: [spike((.1, .1, z), (.3, 1, z), .26 if z == 0 else .18, .075, '#565b61', 5) for z in (0, .17, -.17)]
        if chief:
            b = '#d9cca6'; s = Sculpt(); s.blob((.52, 2.0, .06), (.22, .16, .24)); s.tube([(.54, 1.98, .2, .18), (.57, 1.93, .42, .14), (.58, 1.91, .56, .12)]); mold(s, .055, 130, lambda c, n: mixc(b, '#a08a62', .6 * (n.y < 0)), soft=.4); [ell((.52 + q * .13, 2.03, .22), (.055, .06, .06), '#1a120e', PLAIN, 6, 4) for q in (1, -1)]; [tube([(.52 + q * .12, 2.12, -.06), (.52 + q * .24, 2.26, -.24), (.52 + q * .3, 2.36, -.52)], .085, .012, '#a08a62', PLAIN, 6) for q in (1, -1)]; [spike((.58 + q * .08, 1.84, z), (0, -1, 0), .12, .032, '#f0e8cc') for q in (1, -1) for z in (.36, .48, .6)]
            rows = []
            for i in range(5): t = i / 4; w = .5 + t * .55; rows.append([(.02 + t * .3 + (j / 6 - .5) * 2 * w, 1.9 - t * (.95 + (.62 if j % 2 and i == 4 else 0)) + (.05 * math.sin(j * 2 + i)), -.27 - t * 1.15 - (.05 + .16 * t) * math.sin(j * 1.9 + i * 1.3) + (.15 if j in (0, 6) else 0) * (1 - t)) for j in range(7)])
            sheet([r[::-1] for r in rows], '#cf4a20', '#a23417')
        else:
            with at(.52, .98, -.76, 0, -.3, -.2):
                lat([(-.45, .1, .1), (.32, .14, .14)], '#69432c', PLAIN, 7)
                for i in range(4): x, z = ((-.06, .04), (.06, .05), (0, -.06), (.07, -.05))[i]; beam((x, .25, z), (x * 1.6, .68, z * 1.6), .03, None, '#a98456', 0, PLAIN); [box(x * 1.5, .6, z * 1.5, *k, '#a8a29a' if i % 2 else ORGD, PLAIN, 0) for k in ((.11, .17, .015), (.015, .17, .11))]
    with limb(2, 2.7, -.18): # höger arm med lyft armborst
        with at(0, 1.05, -.18):
            seg((-.43, 1.68, 0), (-.78, 1.44, .04), .155, .135, SLV, n=7); ell((-.78, 1.44, .04), (.14, .14, .14), SLV, PLAIN, 6, 4); g = Vector((-.92, 1.62, .42)); seg((-.78, 1.44, .04), g, .125, .1, LTH, n=7); seg(Vector((-.8, 1.47, .12)), Vector((-.89, 1.58, .34)), .15, .13, STEEL, n=7); mitt(g, N3(0, .4, 1), -1, '#3a2820', 1.1)
            with at(-.49, 1.8, 0, 0, 0, .5): [ell((-i * .06, -i * .1, 0), (.27 + i * .015, .17, .31 + i * .01), c, PLAIN, 9, 3, 0, 1.65) for i, c in enumerate((ORG, ORGD))]
            d = N3(-.3, .88, .36); X = N3(.8, .15, .3); X = (X - d * X.dot(d)).normalized(); u = X.cross(d).normalized(); w = '#6d4229'; b = g + d * .82; beam(g - d * .5, b, .12, .15, w, 0, PLAIN); beam(g - d * .62, g - d * .3, .13, .24, w, .02, PLAIN)
            f = b - d * .05; L = .85 if chief else .72; pt = [f + X * L * x - d * z for x, z in ((-1, .42), (-.62, .14), (0, 0), (.62, .14), (1, .42))]; path(pt, .085, .1, '#5f646a')
            for q in (pt[0], pt[-1]): beam(q, g + d * .2 + u * .1, .028, None, '#d8c9a0', 0, PLAIN)
            if chief:
                beam(g + u * .11, f + d * .5 + u * .11, .065, None, '#8a6440', 0, PLAIN); e = f + d * .85 + u * .11
                for s in (1, -1):
                    for k in (1, -1): poly([e, e - d * .55 + X * .17 * k, e - d * .4 + u * .05 * s], STEEL if k > 0 else '#8e979f', PLAIN, None, (u * s + X * k * .3).normalized())
                q0, q1 = g + d * .1, Vector((-.36, 1.12, .36)); [box(*(q0.lerp(q1, i / 9) - Vector((0, math.sin(i / 9 * pi) * .3, 0))), .05 + .04 * (i % 2), .1, .09 - .04 * (i % 2), '#565b61', PLAIN, 0) for i in range(10)]
            else: beam(g + u * .1, f + d * .25 + u * .1, .035, None, '#a98456', 0, PLAIN); spike(f + d * .2 + u * .1, d, .2, .06, '#8e979f')
def hunter(chief=False): horse(chief); rider(chief)
MOSS, MOSL = '#46531f', '#586728'
def spider():
    bk, bd, bl = '#634d38', '#463423', '#765d42'
    def bark(q, n):
        k = math.sin(math.atan2(q.x, q.y - 1.5) * 9 + math.sin(q.z * 2.5) * .7); m = math.sin(q.x * 5.3 + q.z * 2 + 1) + math.cos(q.z * 5.1 - q.x * 2) + n.y * 1.2
        return mixc(MOSS, MOSL, rnd.random()) if m > 1.6 and n.y > .15 else bd if k < -.72 else bl if k > .85 else bk
    s = Sculpt(); s.blob((0, 1.75, -1.15), (.95, .88, 1.08)); s.blob((0, 2.05, -1.35), (.72, .72, .7)); s.tube([(0, 1.2, -.3, .28), (0, 1.0, .1, .3)])
    for i in range(7): a = -1.5 + i * .5; s.tube([(math.sin(a) * .6, 1.75 + math.cos(a) * .7, -.42, .06), (math.sin(a) * .97, 1.8 + math.cos(a) * .95, -1.05, .1), (math.sin(a) * .7, 1.85 + math.cos(a) * .75, -1.85, .06)])
    mold(s, .085, 760, bark, soft=.3)
    s = Sculpt(); s.blob((0, .98, .15), (.56, .38, .55)); s.blob((0, 1.0, .62), (.52, .38, .4)); s.tube([(-.42, 1.22, .72, .13), (0, 1.3, .9, .13), (.42, 1.22, .72, .13)]); s.blob((.2, .72, .85), (.2, .24, .2), both=True); mold(s, .075, 330, lambda q, n: mixc(MOSS, MOSL, rnd.random()) if n.y > .75 and math.sin(q.x * 8 + q.z * 5) > .2 else bd if n.y < -.2 else mixc(bk, bl, .5 * rnd.random()), soft=.3)
    for x, y, z in ((.55, 2.45, -1.0), (-.45, 2.6, -1.1), (.15, 2.68, -1.6), (-.8, 2.1, -1.4), (.85, 2.0, -1.7)): tube([(x * .9, y - .15, z), (x * 1.15, y + .14, z - .1), (x * 1.5, y + .2, z + .1)], .045, .012, bd, PLAIN, 4); [spike((x * .8 + k, y - .05, z + .25 + k), (k, 1, .2), .2, .05, MOSL, 3) for k in (-.1, .05, .15)]
    for x, y, z, r in ((.14, 1.02, 1.0, .085), (.35, 1.04, .92, .06), (.12, 1.2, 1.0, .045), (.3, 1.2, .93, .045)):
        for q in (1, -1): ell((x * q, y, z), (r, r, r), '#1f9a1a', GLOW, 7, 4); ell((x * q - .02, y + r * .4, z + r * .75), (r * .3, r * .3, r * .3), '#c8ffb8', GLOW, 4, 2)
    for q in (1, -1): tube([(q * .2, .72, .98), (q * .24, .5, 1.12), (q * .18, .28, 1.08), (q * .08, .16, .96)], .13, .012, '#2a1e16', PLAIN, 6); seg((q * .42, .84, .72), (q * .58, .92, 1.12), .09, .075, bk, n=5); seg((q * .58, .92, 1.12), (q * .5, .5, 1.32), .075, .05, bk, n=5); ell((q * .58, .92, 1.12), (.09, .09, .09), bd, PLAIN, 6, 4); ell((q * .5, .5, 1.32), (.055, .055, .055), bd, PLAIN, 5, 3); spike((q * .5, .52, 1.32), (-q * .1, -1, .1), .22, .05, bd, 4)
    for i, (z, dz, L) in enumerate(((.42, 1.35, 1.02), (.18, .45, 1.14), (-.08, -.5, 1.14), (-.3, -1.45, 1.02))):
        for q in (1, -1):
            with limb((1 if (i + (q > 0)) % 2 else -1) * .8, 1.05, z):
                p = [Vector((q * .4, .95, z)), Vector((q * .88 * L, 1.72, z + dz * .42)), Vector((q * 1.4 * L, 1.3, z + dz * .8)), Vector((q * 1.62 * L, .52, z + dz)), Vector((q * 1.7 * L, 0, z + dz * 1.08))]
                for j, (r0, r1) in enumerate(((.1, .135), (.13, .1), (.095, .07))):
                    seg(p[j], p[j + 1], r0, r1, (bk, mixc(bk, bl, .4))[j % 2], n=6); d = (p[j + 1] - p[j]).normalized(); o = N3(q * .5, 1, 0); o = (o - d * o.dot(d)).normalized(); r2 = d.cross(o)
                    for k, t in enumerate((.12, .4, .68)): c = p[j].lerp(p[j + 1], t) + o * r0 * .35 + r2 * (.05 if k % 2 else -.05); kite(c, d + o * .16, .27, .085, o, mixc(MOSS, MOSL, rnd.random()) if j == 0 and k == 1 or (j == 1 and k == 0) else (bl, bd, bk)[k], .06)
                for j, r in ((1, .15), (2, .115), (3, .08)): ell(p[j], (r, r, r), bd, PLAIN, 6, 4)
                spike(p[3], p[4] - p[3], .54, .072, '#3a2a1e', 5)
def harpy():
    fe, fd, fl = '#7d6d61', '#5a4f49', '#a29180'
    s = Sculpt(); s.tube([(0, 1.0, -.4, .28), (0, 1.25, -.16, .33), (0, 1.62, .12, .5), (0, 1.92, .3, .42), (0, 2.16, .5, .3)]); s.blob((.2, 1.62, .3), (.27, .34, .26), both=True); s.blob((0, 2.34, .72), (.32, .3, .38)); s.tube([(.3, 1.78, .1, .24), (.55, 1.88, .12, .2)], both=True); s.blob((.32, .92, -.08), (.24, .36, .28), both=True)
    mold(s, .08, 460, lambda q, n: mixc(fl, fe, .3 * rnd.random()) if n.z > .25 and 1.15 < q.y < 2.1 else mixc(fe, fd, rnd.random() * .5), soft=.4)
    for r in range(4):
        for i in range(7): a = (i - 3 + (r % 2) * .5) * .5; y = 2.02 - r * .22; w = (.36, .46, .47, .36)[r]; zc = (.36, .22, .1, -.08)[r]; kite((math.sin(a) * w, y, zc + math.cos(a) * w * .9), (math.sin(a) * .2, -1, -.15), .32, .11, (math.sin(a), .25, math.cos(a)), mixc(fl, fe, .7 * rnd.random()), .03)
        for i in range(5): a = pi + (i - 2) * .5; y = 2.1 - r * .24; kite((math.sin(a) * .36, y, (.3, .1, -.1, -.3)[r] + math.cos(a) * .3), (math.sin(a) * .2, -.8, -.6), .45, .16, (math.sin(a) * .5, .7, -.6), mixc(fe, fd, .8 * rnd.random()), .03)
    # huvud: krökt, öppen näbb och bistra bryn
    tube([(0, 2.36, .98), (0, 2.39, 1.18), (0, 2.31, 1.36), (0, 2.13, 1.4)], .15, .012, '#4a4540', PLAIN, 6); tube([(0, 2.36, .92), (0, 2.4, 1.1), (0, 2.38, 1.2)], .18, .135, '#d0a440', PLAIN, 6); tube([(0, 2.18, .92), (0, 1.99, 1.12), (0, 1.92, 1.25)], .11, .015, '#b58c36', PLAIN, 5); box(0, 2.17, 1.05, .13, .12, .2, '#8a2a22', PLAIN, 0)
    for q in (1, -1): ell((q * .205, 2.43, .94), (.04, .036, .045), '#d09a1e', GLOW, 6, 4); kite((q * .06, 2.5, 1.06), (q * .75, .3, -1), .5, .11, (q * .3, 1, .4), '#433b37', .06)
    for i in range(10): a = (i % 5 - 2) * .36; k = i // 5; kite((math.sin(a) * .2, 2.52 - k * .1, .74 - k * .2), (math.sin(a) * 1.0, .7 - k * .3, -1), .55, .1, (math.sin(a) * .4, 1, .5), (fd, fe, fl)[i % 3], .04)
    for i in range(7): a = (i - 3) * .2; kite((math.sin(a) * .15, 1.02, -.5), (math.sin(a) * .8, -.3, -1), 1.15 - abs(a) * .3, .16, (0, 1, -.2), fd if i % 2 else fe, .025, None, .78)
    for q, zz in ((1, .16), (-1, -.1)):
        for i in range(6): a = i * 1.05; kite((q * .33 + math.sin(a) * .18, .98, -.04 + math.cos(a) * .2), (math.sin(a) * .12 + q * .1, -1, math.cos(a) * .1 + zz), .5, .12, (math.sin(a), .2, math.cos(a)), mixc(fe, fd, rnd.random() * .7), .03)
        k = Vector((q * .42, .6, .06 + zz)); f = Vector((q * .46, .22, -.06 + zz)); seg((q * .36, .85, 0), k, .13, .08, fe, n=6); seg(k, f, .075, .065, '#b98d38', n=6)
        for x, z in ((0, .34), (.2, .24), (-.2, .24), (0, -.22)): e = f + Vector((x, -.12, z)); seg(f, e, .06, .048, '#b98d38', n=5); spike(e - N3(x * 1.5, -.8, z * 1.5) * .06, (x * 1.5, -.8, z * 1.5), .26, .055, '#1f1915', 4)
    for q in (1, -1):
        with limb(3 * q, 1.86):
            sh, el, wr, tp = Vector((q * .35, 1.86, .12)), Vector((q * 1.0, 2.0, .4)), Vector((q * 1.75, 2.08, .36)), Vector((q * 2.15, 2.1, .12)); tube([sh, sh.lerp(el, .5), el, wr, tp], .19, .04, fe, PLAIN, 7)
            Q = lambda k: sh.lerp(el, k / .34) if k < .34 else el.lerp(wr, (k - .34) / .42) if k < .76 else wr.lerp(tp, (k - .76) / .24)
            def row(n, len_, wd, dy, c0, c1, k0=0, th=.02, lift=0):
                for i in range(n): k = k0 + (1 - k0) * i / (n - 1); g = max(0, k - .15) ** 1.6 * 1.55; kite(Q(k) + Vector((0, lift, 0)), (q * math.sin(g), -1.0 * (1 - .55 * k), -math.cos(g) * .8 - .15), len_(k), wd, (q * -.1, .8, -.75), mixc(c0, c1, .55 * (i % 2)), th, mixc(mixc(c0, c1, .55 * (i % 2)), fl, .3), .8)
            for r in range(2): # täckfjädrar över hela armen, fram och ovanpå
                for i in range(12):
                    k = (i + r * .5) / 12; w = 1 - .55 * k; c = mixc(fl, fe, .8 * rnd.random()); g = q * (.35 + .7 * k)
                    kite(Q(k) + Vector((0, .13 * w - .1 * r * w, .17 * w)), (g, -.75, -.35), .34 * w + .08, .15 * w + .02, (0, .3, 1), c, .03); kite(Q(k) + Vector((0, .17 * w, .1 * w - .16 * r * w)), (g, -.12, -1), .36 * w + .08, .15 * w + .02, (0, 1, .1), c, .03)
            row(13, lambda k: 1.15 + .6 * math.sin(k * 2.4), .2, 0, fd, fe); row(11, lambda k: .85 + .2 * math.sin(k * 2.4), .2, 0, fe, fd, .02, .025, .045); row(9, lambda k: .5, .18, 0, fl, fe, .04, .035, .1)
def wraith():
    with at(0, .42, 0, k=.96): wraith0()
    for d in cur: d[1] = d[1] * .96 + .42; d[2] *= .96
def wraith0(): # smal kropp som rinner av bakåt i trasiga flikar
    dk, md, lt = '#2c2d38', '#3b3d4a', '#4f5160'; n = 14
    ring = lambda y, rx, rz, z: [Vector((math.sin(j / n * 2 * pi) * rx, y + .03 * math.sin(j * 3), math.cos(j / n * 2 * pi) * rz + z)) for j in range(n + 1)]
    R = [ring(*r) for r in ((2.2, .24, .22, .02), (2.02, .38, .29, 0), (1.7, .38, .3, -.01), (1.3, .32, .26, -.05), (.92, .265, .22, -.13), (.6, .22, .19, -.23))]; sheet([r[::-1] for r in R], md, dk)
    def tail(e, tip, c, bow, k1=.85, N=6):
        rows = []
        for k in range(N + 1): t = k / N; m = e[1].lerp(tip, t) + Vector((.06 * math.sin(k * 1.7 + tip.x * 9) * t, -bow * math.sin(t * pi), bow * .5 * math.sin(t * pi))); rows.append([m + (p - e[1]) * (1 - t) ** k1 * (1.15 if k % 2 else 1) for p in e][::-1])
        sheet(rows, c, '#22232b')
    for i in range(7): e = [R[-1][(i * 2 + k) % n] for k in range(3)]; q = (i * 3 % 7) / 6; tail(e, e[1] + Vector((e[1].x * .6 + .3 * q + .08 * math.sin(i * 2.3), -.7 - .55 * q, -.35 - .5 * q)), dk if i % 2 else md, .1)
    for i in range(6): e = [R[3][(i * 2 + 3 + k) % n] + Vector((0, .1, 0)) for k in range(3)]; e = [p + Vector((p.x, 0, p.z)) * .12 for p in e]; q = (i * 5 % 6) / 5; tail(e, e[1] + Vector((e[1].x * .95 + .12, -.85 - .6 * q, -.3 - .5 * q)), (md, lt, dk)[i % 3], .08, .7)
    with at(0, .26, 0, k=.88):
        s = Sculpt(); s.blob((0, 2.62, -.04), (.42, .46, .44)); s.tube([(0, 2.9, -.12, .28), (0, 3.08, -.34, .17), (0, 3.08, -.6, .1), (0, 2.94, -.78, .04)]); s.tube([(0, 3.02, .3, .1), (.28, 2.84, .32, .09), (.34, 2.5, .3, .09), (.2, 2.2, .3, .09)], both=True); s.blob((0, 2.1, -.02), (.46, .2, .36))
        mold(s, .06, 440, lambda q, n: '#0b1616' if (q.x / .28) ** 2 + ((q.y - 2.56) / .4) ** 2 < 1 and q.z > .12 and n.z > .05 else mixc(md, lt if n.y > .5 else dk, .5), soft=.45)
        for i in range(6): t = i / 5; ell((0, 2.56 - .1 * t, .34 + .07 * t), (.275 - .19 * t, .4 - .26 * t, .07), mixc('#0c2a28', '#3cb8a2', t ** 1.3), GLOW, 16, 8)
        drape([(2.24, .3, .28), (2.1, .5, .4), (1.78, .6, .46)], 0, 2 * pi, lt, md, 13, .28)
    bn = '#aaa28c'
    for q in (1, -1):
        with limb(-2 * q, 2.0):
            a, e, w = Vector((q * .4, 2.0, .02)), Vector((q * .82, 1.72, .32)), Vector((q * .84, 1.7, .98)); cf = e.lerp(w, .42); d = (w - e).normalized(); tube([a, e, cf], .17, .2, md, PLAIN, 9); ell(cf - d * .02, (.185, .185, .05), '#1c1a22', PLAIN, 9, 4); seg(e, w + Vector((0, 0, .08)), .085, .07, bn, n=6)
            for i in range(6): # trasig ärmkant som hänger ut över öppningen
                t0 = -1.9 + i * .76; e3 = [cf + Vector((math.sin(t0 + u) * .215, math.cos(t0 + u) * .215, -.06)) for u in (0, .4, .8)]; tail(e3, e3[1] + Vector((q * .04, -.3 - .22 * (i % 2) - .1 * math.cos(t0), .16 * math.cos(t0) + .02)), md if i % 2 else dk, -.05 * max(0, math.cos(t0 + .4)), .8, 3)
            box(*(w + Vector((0, 0, .1))), .22, .1, .24, bn, PLAIN, .03)
            for i in range(4): x = (i - 1.5) * .07; k0 = w + Vector((x, .01, .2)); k1 = k0 + Vector((x * .9, .1, .16)); k2 = k1 + Vector((x * .7, -.04, .18)); seg(k0, k1, .036, .032, bn, n=4); seg(k1, k2, .032, .026, bn, n=4); spike(k2, (x, -.8, .7), .16, .026, '#d6d0ba', 4)
            k0 = w + Vector((-q * .12, 0, .06)); k1 = k0 + Vector((-q * .14, .02, .16)); seg(k0, k1, .036, .03, bn, n=4); spike(k1, (-q * .3, -.6, .8), .18, .028, '#d6d0ba', 4)
def cast(n0): # träffar på det som byggts sedan hörn n0
    from mathutils import bvhtree
    fs = [f for f in M.F if f[0] >= n0]; return bvhtree.BVHTree.FromPolygons(M.P, fs) if fs else None
def crack(tree, pts, d, w=.034, col='#d84a0c', under='#3d2c22'): # tunn glödande spricka längs ytan: punkter [x, y] eller 3D, stråle längs d
    d = Vector(d).normalized(); hit = []
    for i in range(len(pts) - 1):
        for k in range(4):
            q = Vector(pts[i]).lerp(Vector(pts[i + 1]), k / 4) + Vector((0, (rnd.random() - .5) * .1, 0)); q.x += (rnd.random() - .5) * .1; h = tree.ray_cast(q - d * 4, d)
            hit.append((h[0], h[1]) if h[0] else None)
    run = []; runs = []
    for h in hit + [None]:
        if h and run and (h[0] - run[-1][0]).length < .02: continue
        if h and (not run or (h[0] - run[-1][0]).length < .5): run.append(h)
        else: runs.append(run); run = [h] if h else []
    for r in runs:
        n = len(r)
        if n < 3: continue
        X = []
        for i in range(n): t = (r[min(i + 1, n - 1)][0] - r[max(i - 1, 0)][0]).normalized(); m = (sum((h[1] for h in r[max(0, i - 1):i + 2]), Vector()) - Vector(d) * 2).normalized(); r[i] = (r[i][0], m); X.append(m.cross(t).normalized())
        for ww, up, c, l in ((w * 2.1, .012, under, PLAIN), (w, .028, col, GLOW)):
            for i in range(n - 1): f = lambda k: ww * max(.04, math.sin(pi * k / (n - 1))); a, b = r[i][0] + r[i][1] * up, r[i + 1][0] + r[i + 1][1] * up; poly([a - X[i] * f(i), a + X[i] * f(i), b + X[i + 1] * f(i + 1), b - X[i + 1] * f(i + 1)], c, l, None, (r[i][1] + r[i + 1][1]).normalized())
def seam(c, r, tilt=0, roll=0): r = [v * (.82 if v > .1 else .9) for v in r]; ell(c, r, '#b8380a', GLOW, 12, 4, rot=(tilt, 0, roll)) # glöd inne i en fog
def golem(ice=False):
    a, b, d = ('#808e9a', '#6b7985', '#4d5863') if ice else ('#7d786e', '#6a655c', '#524e47'); G1, G2 = ('#dfeaf2', '#c4d8e6') if ice else (MOSS, MOSL); seam = (lambda *a: None) if ice else globals()['seam']; crack = (lambda *a: None) if ice else globals()['crack']
    def H(c, r, col, sd, moss=9, **k):
        n0, col = len(M.P), hexc(col); hull(c, r, col, sd, lay=PLAIN, **k)
        for i in range(n0, len(M.P)):
            n = M.N[i]; M.K[i] = mixc(G1, G2, (sd * 7 + i // 3) % 5 / 5) if n.y > moss and (sd * 13 + i // 3 * 7) % 10 > 2 else [v * (1.12 if n.y > .6 else .82 if n.y < -.3 else 1) for v in M.K[i]]
    n0 = len(M.P); ell((0, 2.3, 0), (.75, .72, .5), '#2a1c16', PLAIN, 8, 5)
    for q in (1, -1): H((q * .5, 2.42, .36), (.72, .62, .56), a, 3 + q, n=17); H((q * .3, 1.9, .34), (.5, .4, .42), b, 13 + q, n=13); H((q * .46, 1.55, .04), (.46, .42, .52), d, 17 + q, n=13); H((q * .6, 2.95, -.32), (.75, .62, .7), b, 8 + q, .55, n=17, sq=.8)
    H((0, 3.24, -.45), (.95, .68, .82), a, 24, .5, n=19, sq=.8); H((0, 1.5, .1), (.5, .44, .56), a, 21, n=13); H((0, 2.2, -.35), (.95, .8, .6), d, 25, n=14); H((.28, 3.5, -.5), (.32, .36, .3), b, 26, .6, n=10); H((-.45, 3.42, -.55), (.34, .32, .32), a, 27, .5, n=10)
    H((0, 2.88, .62), (.46, .46, .46), a, 31, n=19, jit=.1); H((0, 2.62, .82), (.44, .22, .3), b, 34, n=13, jit=.1); H((0, 2.88, 1.02), (.12, .16, .12), b, 36, n=9)
    for q in (1, -1): H((q * .17, 3.08, .92), (.3, .13, .2), d, 33 + q, n=11, jit=.1, rot=0); beam((q * .06, 2.93, .985), (q * .24, 2.99, .93), .075, .06, '#35d8e8' if ice else '#ff8a1e', 0, GLOW)
    t = cast(n0); F_ = (0, 0, -1)
    for pts in (((0, 2.6, 0), (0, 2.3, 0), (0, 1.95, 0)),): crack(t, pts, F_)
    for pts in (((-.7, 3.4, 0), (0, 2.9, 0), (.3, 2.3, 0)), ((.7, 3.2, 0), (.2, 2.8, 0))): crack(t, pts, (0, 0, 1))
    seam((0, 2.12, .16), (.88, .05, .6), .1); seam((0, 1.72, .12), (.72, .05, .5)); seam((0, 2.62, .5), (.62, .05, .5), -.25)
    for x, y, z in ((.5, 3.5, -.3), (-.6, 3.55, -.3), (.9, 3.3, -.2), (-.1, 3.62, -.4), (.1, 3.6, -.7)): [spike((x + k * .1, y - .08, z + k * .07), (k * .4, 1, .1), .2, .045, G2, 3) for k in (-1, 0, 1)]
    for q in (1, -1):
        with limb(q, 1.45):
            n1 = len(M.P); H((q * .62, 1.2, .1), (.6, .56, .6), a, 41 + q, n=16); H((q * .7, .72, .22), (.46, .42, .48), b, 45 + q, n=13); H((q * .74, .38, .08), (.52, .42, .52), a, 49 + q, n=14); [H((q * .74 + x, .15, .42), (.24, .22, .36), d, 53 + i + q, n=10) for i, x in enumerate((-.28, .0, .28))]; seam((q * .67, .95, .18), (.45, .045, .46))
        with limb(-2 * q, 2.85):
            n1 = len(M.P); H((q * 1.15, 2.82, -.06), (.76, .7, .74), a, 61 + q, .5, n=22, sq=.85); H((q * 1.42, 2.35, .06), (.54, .56, .56), b, 65 + q, n=14); H((q * 1.66, 1.7, .2), (.62, .72, .62), a, 69 + q, n=17); H((q * 1.4, 1.75, .45), (.36, .5, .36), d, 73 + q, n=11); H((q * 1.95, 1.95, .1), (.3, .5, .4), b, 75 + q, .6, n=11); H((q * 1.62, 1.05, .32), (.6, .52, .56), b, 77 + q, n=15)
            for i in range(3): H((q * 1.42 + (i - 1) * .29, .82, .66), (.23, .36, .28), (a, d, a)[i], 81 + i + q, n=11)
            H((q * 1.18, 1.05, .48), (.24, .32, .28), d, 85, n=10); seam((q * 1.3, 2.62, .0), (.52, .05, .54), 0, q * .4); seam((q * 1.54, 2.04, .14), (.5, .05, .54), .1, q * .3); seam((q * 1.64, 1.33, .28), (.5, .045, .48))
TG, TD, TL = '#7b8469', '#565f49', '#989a7c'; HC, HD, HL, EY = '#4a3b2e', '#33281f', '#5c4a3a', '#c98a1e'
def tcol(q, n): return mixc(TG, TL if n.z > .3 and n.y > -.3 and abs(q.x) < 2.2 and q.y < 9 else TD, .6 if n.z > .3 or n.y < -.2 else .15)
def warts(p, r): [ell(c, (r * k, r * k, r * k), mixc(TG, '#8a6a58', .5), PLAIN, 5, 3) for c, k in p]
def tbody(): # framåtlutad, huvudet i axelhöjd
    s = Sculpt(); s.blob((0, 5.0, -.4), (2.1, 1.6, 1.8)); s.blob((0, 6.2, .3), (2.35, 1.8, 2.0)); s.blob((0, 8.4, .4), (3.1, 2.1, 2.1)); s.blob((0, 9.9, -.3), (3.0, 1.8, 2.0)); s.blob((1.3, 8.0, 1.75), (1.45, 1.0, .85), both=True); s.blob((2.9, 9.5, .5), (1.4, 1.3, 1.4), both=True); s.tube([(0, 9.7, 1.0, 1.5), (0, 9.7, 2.6, 1.15)]); s.blob((.6, 6.6, 2.0), (.55, .4, .35), both=True); mold(s, .3, 900, tcol, soft=.6, uvs=8)
    s = Sculpt(); s.blob((0, 9.95, 3.1), (1.2, 1.25, 1.15)); s.blob((0, 9.1, 3.65), (1.12, .72, .9)); s.tube([(-.85, 10.55, 3.75, .3), (0, 10.3, 4.25, .3), (.85, 10.55, 3.75, .3)]); s.tube([(0, 10.2, 4.2, .26), (0, 9.75, 4.6, .36)]); s.blob((.28, 9.68, 4.45), (.26, .22, .26), both=True); s.blob((.78, 9.65, 3.85), (.38, .36, .36), both=True); mold(s, .13, 760, lambda q, n: '#8f6d5b' if q.z > 4.3 and q.y < 10.05 and q.y > 9.45 else tcol(q, n) if q.y > 10.6 else mixc(TG, TL, .4 if n.y > -.3 else 0), soft=.5, uvs=8)
    path([(-.62, 9.12, 4.28), (-.3, 9.26, 4.5), (.3, 9.26, 4.5), (.62, 9.12, 4.28)], .15, .2, '#241513')
    for q in (1, -1):
        ell((q * .42, 10.12, 4.12), (.15, .1, .12), EY, GLOW, 6, 4); spike((q * .5, 9.0, 4.42), (q * .2, 1, .15), .85, .17, '#e0d4b0', 6); [spike((q * x, 9.05, 4.5), (0, 1, .1), .26, .08, '#d4c8a4', 4) for x in (.12, .28)]
        s0 = Vector((q * .95, 9.95, 3.0)); e = s0 + Vector((q * 1.35, .5, -.65)); up = Vector((0, .75, -.1)); sheet([[s0 - up * .55, s0 + Vector((0, 0, .18)), s0 + up * .55], [s0.lerp(e, .45) - up * .5, s0.lerp(e, .45) + Vector((0, 0, .3)), s0.lerp(e, .45) + up * .6], [e, e, e]][::1], TG, TD)
    hc, hd = HC, HD; s = Sculpt(); s.tube([(0, 10.85, 3.2, .3), (0, 10.75, 2.2, .5), (0, 11.2, 1.0, .55), (0, 11.25, -.4, .6), (0, 10.0, -1.9, .4)]); s.tube([(.95, 10.35, 3.0, .28), (1.05, 9.5, 3.15, .35), (.75, 8.75, 3.6, .4), (0, 8.35, 3.95, .45)], both=True); s.tube([(0, 8.4, 3.95, .5), (0, 7.7, 3.95, .35), (0, 7.0, 3.8, .08)]); mold(s, .2, 420, lambda q, n: mixc(hc, hd, rnd.random()), soft=.25, uvs=8)
    for r in range(3):
        for i in range(8): t = i / 7; x = (r - 1) * .42; z = 3.5 - t * 5.4; hy = lambda z: max(11.12 if z > 1.7 else 0, 9.9 + 1.8 * math.sqrt(max(0, 1 - ((z + .3) / 2) ** 2))) - .02; kite((x, hy(z) - abs(x) * .2, z), (x * .4, hy(z - .8) - hy(z) + .12, -.8), 1.25, .32, (x, 1, .2), (hc, hd, HL)[(i + r) % 3], .16)
    for i in range(9): a = (i - 4) * .38; kite((math.sin(a) * .95, 8.6 + abs(a) * .3, 3.2 + math.cos(a) * .95), (math.sin(a) * .3, -1, .05), 1.15 - abs(a) * .2, .24, (math.sin(a), .1, math.cos(a)), (hc, hd)[i % 2], .12)
    warts((((1.9, 10.7, 1.3), 1), ((2.8, 8.9, 1.9), .8), ((-2.3, 10.9, .8), 1), ((-1.7, 7.6, 2.45), .7), ((1.0, 6.4, 2.3), .6), ((-2.9, 9.4, 1.9), .9), ((2.2, 10.4, -1.2), 1), ((-1.6, 10.8, -1.2), .8)), .26); f, g = '#523a28', '#38281d'
    drape([(5.9, 2.3, 2.15), (4.9, 2.45, 2.3), (3.5, 2.65, 2.45)], pi, 3 * pi, f, g, 17, 1.1, seed=3, z=-.1); drape([(5.95, 2.36, 2.2), (4.6, 2.6, 2.42)], pi, 3 * pi, '#5f4631', f, 15, .5, seed=8, z=-.1); [kite((math.sin(a) * 2.42, 5.75, math.cos(a) * 2.27 - .1), (math.sin(a) * .16, -1, math.cos(a) * .16), l, .55, (math.sin(a), .1, math.cos(a)), (f, '#64492f', g)[i % 3], .12, None, .6) for i, (a, l) in enumerate(((-1.1, 1.9), (-.65, 2.6), (-.25, 2.2), (.15, 3.0), (.55, 2.1), (.95, 2.6), (1.4, 1.8), (2.3, 2.4), (3.14, 2.9), (3.9, 2.4)))]
    lat([(5.6, 2.45, 2.3), (5.95, 2.42, 2.27)], '#8a7048', PLAIN, 14, 0, -.1, cap=False); M.bone((-.55, 5.3, 2.42), (.1, 4.4, 2.6), .14, '#cfc3a0'); M.bone((.85, 5.35, 2.3), (.5, 4.5, 2.55), .11, '#cfc3a0')
def tleg(): # böjt knä, foten utåt
    s = Sculpt(); s.blob((.25, -.7, .25), (1.25, 1.5, 1.35)); s.tube([(.4, -1.2, .6, 1.0), (.65, -2.2, .85, .82), (.7, -3.2, .25, .74), (.7, -3.7, .2, .72)]); s.blob((.6, -1.95, 1.4), (.55, .55, .45)); s.blob((.85, -3.8, .95), (.95, .42, 1.4)); mold(s, .24, 330, lambda q, n: mixc(TG, TD, .6 if q.y < -3.4 or n.y < -.2 else .15), soft=.55, uvs=8)
    for x in (-.5, .1, .7): ell((.9 + x, -3.85, 2.15), (.33, .34, .42), TG, PLAIN, 6, 4); spike((.9 + x * 1.05, -3.85, 2.42), (.1, -.25, 1), .4, .16, '#b8ac8a', 4)
    warts((((1.1, -1.3, 1.4), 1), ((.2, -2.7, 1.0), .7)), .22)
def tarm(club): # armen hålls ut från kroppen med böjd armbåge
    s = Sculpt(); s.blob((0, 0, 0), (1.4, 1.4, 1.4)); s.blob((.55, -1.5, 0), (1.05, 1.5, 1.1)); s.tube([(.95, -2.6, .1, .88), (1.05, -3.5, .7, 1.12), (.85, -4.6, 1.7, .95), (.7, -5.2, 2.25, .72)]); s.blob((.6, -5.75, 2.75), (.95, .95, .95)); mold(s, .26, 430, lambda q, n: mixc(TG, TD if n.y < 0 else TL, .4 if n.y < 0 else .15), soft=.6, uvs=8)
    warts((((.9, .5, .8), 1), ((1.35, -1.2, .7), .8), ((.2, -.4, 1.35), .7)), .26); d = N3(-.2, -.72, .7); c0 = Vector((.9, -4.4, 1.55)); X = d.orthogonal().normalized(); Y = d.cross(X)
    for k in (-.35, .35): R = 1.0 - k * .22; path([c0 + d * k * 1.3 + (X * math.cos(i * pi / 5) + Y * math.sin(i * pi / 5)) * R for i in range(11)], .22, .16, '#7d5f3c')
    for i in range(6): a = i / 6 * 2 * pi + .3; o = X * math.cos(a) + Y * math.sin(a); M.bone(c0 + o * .98 - d * .75, c0 + o * .87 + d * .65, .12, '#cfc3a0')
    h = Vector((.6, -5.75, 2.75))
    if not club:
        for i in range(4): x = (i - 1.5) * .42; a = h + Vector((x, -.55, .45)); b = a + Vector((x * .3, -.6, .3)); c = b + Vector((-x * .1, -.45, -.25)); seg(a, b, .27, .23, TG, n=6); seg(b, c, .23, .17, TG, n=6); ell(b, (.23, .23, .23), TG, PLAIN, 6, 4); ell(c, (.18, .18, .18), TG, PLAIN, 6, 4); spike(c + (c - b) * .1, c - b, .42, .15, '#b8ac8a', 4)
        a = h + Vector((-.75, -.1, .4)); b = a + Vector((-.35, -.5, .35)); seg(a, b, .28, .2, TG, n=6); spike(b, b - a, .28, .13, '#b8ac8a', 4); return
    d = N3(-.62, -.3, .72); a, b = h - d * 2.2 + Vector((0, -.25, .1)), h + d * 5.4 + Vector((0, -.25, .1)); w = '#6e4f34'; tube([a, a.lerp(b, .3), a.lerp(b, .55), a.lerp(b, .8), a.lerp(b, .93), b], .36, 1.12, w, WOOD, 9); X = d.orthogonal().normalized(); Y = d.cross(X)
    for r, c, k in ((1.12, '#8a6844', 0), (.8, '#a9845a', .02), (.42, '#c29c6c', .04)): poly([b + d * k + (X * math.cos(i * pi / 5) + Y * math.sin(i * pi / 5)) * r for i in range(10)], c, PLAIN, None, d)
    for i in range(9): t = .62 + .1 * (i % 4); o = X * math.cos(i * 2.4) + Y * math.sin(i * 2.4); spike(a.lerp(b, t) + o * (.36 + t * .6), o + d * .15, .62, .24, '#b3a98e', 5)
    for t in (.46, .52, .6): c = a.lerp(b, t); path([c + (X * math.cos(i * pi / 5) + Y * math.sin(i * pi / 5)) * (.4 + t * .74) for i in range(11)], .14, .14, '#a08a5c')
    f = h + Vector((0, -.25, .1)); [tube([f + d * (k - .5) * .85 + (X * math.cos(q) + Y * math.sin(q)) * .78 for q in (-2.2, -1.1, 0, 1.1, 2.0)], .26, .2, TG, PLAIN, 6) for k in (0, .33, .67, 1)]
def chiefbig():
    with at(0, 0, 0, k=1.14): hunter(True)
    for d in cur: d[1] *= 1.14; d[2] *= 1.14
BEASTS = dict(hunter=hunter, chief=chiefbig, spider=spider, harpy=harpy, wraith=wraith, golem=golem, trollbody=tbody, trollleg=tleg, trollarm=lambda: tarm(False), trollclub=lambda: tarm(True))
