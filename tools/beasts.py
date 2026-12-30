# Jägarna och monstren. Läses in av units.py.
N3 = lambda *v: Vector(v).normalized()
def horse(chief):
    hc, dk = '#3a3436', '#1c191c'; st, og = '#7d848d', '#e0662a'; s = Sculpt()
    s.tube([(0, 1.42, -.95, .46), (0, 1.38, -.4, .5), (0, 1.36, .2, .5), (0, 1.45, .72, .47)]); s.tube([(0, 1.6, .8, .4), (0, 2.0, 1.12, .3), (0, 2.36, 1.38, .22)], n=12); s.tube([(0, 2.42, 1.4, .23), (0, 2.26, 1.72, .17), (0, 2.08, 1.98, .15)]); s.blob((0, 1.5, -.95), (.5, .46, .42))
    mold(s, .1, 460, lambda c, n: mixc(hc, dk, .5 if c.y < 1.2 or c.z > 1.85 else 0), soft=.7)
    for x, z, k in ((.27, .68, 1), (-.27, .68, -1), (.27, -.95, -1), (-.27, -.95, 1)):
        with limb(k, 1.3, z): lat([(.0, .15, .17, 0, .02), (.13, .13, .14)], '#141215', PLAIN, 7, x, z); lat([(.13, .18, .18), (.4, .1, .1), (.7, .115, .12), (1.3, .2, .26)], hc, PLAIN, 7, x, z)
    for i in range(6): t = i / 5; p = Vector((0, 2.62 - t * .85, 1.28 - t * .62)); kite(p, (.55 if i % 2 else -.55, -.75, -.35), .62, .15, (.8 if i % 2 else -.8, .5, .2), dk, .04); box(0, p.y, p.z, .1, .3, .24, dk, PLAIN, 0)
    kite((0, 2.62, 1.42), (0, -.5, 1), .34, .09, (0, 1, .4), dk)
    for a in (-.25, 0, .25): kite((a * .3, 1.75, -1.32), (a, -1, -.42), 1.35 - abs(a), .19, (a * 2, .3, -1), mixc(dk, hc, .5 if a else 0), .06)
    for q in (.1, -.1): spike((q, 2.56, 1.36), (q, 1, .1), .24, .07, hc)
    # ansiktsplåt, bröstplåt, sadel och packning
    for a, b, w in (((0, 2.6, 1.6), (0, 2.42, 1.82), .27), ((0, 2.42, 1.82), (0, 2.2, 2.08), .2)): beam(a, b, w, .07, st, 0, PLAIN)
    for y, z in ((2.52, 1.74), (2.36, 1.93)): spike((0, y, z), (0, .7, 1), .15, .1, og, 3)
    for q in (.225, -.225): box(q, 2.36, 1.56, .04, .22, .3, st, PLAIN, 0); beam((q * .85, 2.2, 1.85), (q * 2, 1.95, .55), .045, .06, '#7a4a30', 0, PLAIN)
    lat([(1.05, .3, .2), (1.35, .47, .3), (1.62, .44, .28)], st if chief else '#7b4a34', PLAIN, 8, 0, .95, cap=False)
    for q in (0, .26, -.26): spike((q, 1.42 if q else 1.3, 1.24 - abs(q) * .5), (q, .1, 1), .13 if chief else .06, .11, st if chief else og, 4)
    if chief:
        for i in range(4): t = i / 3; beam((-.24 - t * .06, 2.35 - t * .5, 1.2 - t * .4), (.24 + t * .06, 2.35 - t * .5, 1.2 - t * .4), .24, .2, '#8d939b' if i % 2 else '#747a83', .04, PLAIN)
        for q in (-.32, -.11, .11, .32): kite((q, 1.12, 1.16 - abs(q) * .3), (0, -1, .1), .4, .08, (0, 0, 1), '#8a4a2c')
    lat([(1.45, .56, .62), (1.88, .5, .5)], '#6b4230', PLAIN, 10, 0, -.15); lat([(1.44, .575, .64), (1.52, .57, .63)], '#b9743c', PLAIN, 10, 0, -.15, cap=False)
    with at(0, 1.98, -.92, 0, 0, pi / 2): lat([(-.45, .2, .2), (.45, .2, .2)], '#a98457', PLAIN, 8); [lat([(y, .215, .215), (y + .08, .215, .215)], '#5d3c27', PLAIN, 8) for y in (-.3, .22)]
    for q in (1, -1): box(q * .55, 1.45, -.85, .24, .5, .5, '#7d4d30', PLAIN, .05); box(q * .57, 1.6, -.85, .26, .18, .54, '#6b4028', PLAIN, .03)
    if chief:
        for i in range(7): a = i * 2 * pi / 7; beam((.76, 1.15, -1.0), (.76 + .04, 1.15 + math.cos(a) * .32, -1.0 + math.sin(a) * .28), .035, None, '#c9b083', 0, PLAIN); spike((.8, 1.15 + math.cos(a) * .32, -1.0 + math.sin(a) * .28), (0, math.cos(a), math.sin(a)), .1, .06, '#6b7079')
def rider(chief):
    og, od, st, lt = '#e2632a', '#a63e18', '#7d848d', '#5b4034'
    with at(0, 1.02, -.18):
        for q in (1, -1): seg((q * .3, .95, 0), (q * .62, .72, .34), .2, .17, '#63422f', n=7); seg((q * .62, .74, .34), (q * .66, .12, .2), .15, .13, '#7c4e33', n=7); box(q * .66, .04, .28, .2, .16, .42, '#5a3724', PLAIN, .03); ell((q * .64, .72, .42), (.16, .17, .13), st, PLAIN, 7, 4); lat([(.55, .23, .24), (1.0, .2, .2)], og, PLAIN, 7, q * .44, .12)
        lat([(.85, .44, .36), (1.1, .37, .31), (1.5, .44, .35), (1.72, .4, .3), (1.84, .2, .2)], og, PLAIN, 10)
        for r in range(5): # drakfjäll
            y = 1.68 - r * .15; w = .43 - abs(y - 1.45) * .14
            for i in range(7): a = (i - 3 + (r % 2) * .5) * .42; kite((math.sin(a) * w, y, math.cos(a) * w * .82), (math.sin(a) * .25, -1, math.cos(a) * .25), .23, .1, (math.sin(a), .25, math.cos(a)), mixc(og, od, rnd.random() * .8), .03)
        lat([(1.0, .42, .35), (1.13, .42, .35)], lt, PLAIN, 10, cap=False); box(0, 1.06, .36, .17, .15, .06, '#d8a93c', PLAIN, .02); beam((-.36, 1.76, .2), (.3, 1.15, .37), .09, .05, lt, 0, PLAIN)
        lat([(1.68, .36, .32), (1.86, .27, .26)], '#a8482a', PLAIN, 9, cap=False); ell((0, 2.08, .02), (.23, .27, .24), SKINC, PLAIN, 9, 5); box(0, 2.07, .27, .07, .12, .1, mixc(SKINC, '#c0603c', .25), PLAIN, .02, .6); box(0, 2.17, .24, .3, .045, .06, '#4a382c' if not chief else '#8f8a86', PLAIN, 0)
        for q in (1, -1): box(q * .09, 2.115, .245, .055, .045, .03, '#20140f', PLAIN, 0)
        if chief: lat([(1.74, .08, .06), (1.92, .2, .13), (2.02, .22, .2)], '#8f8a86', PLAIN, 8, 0, .1)
        ell((0, 2.22, 0), (.29, .33, .31), st, PLAIN, 10, 4, 0, 1.6); box(0, 2.42, .05, .06, .24, .46, '#646a73', PLAIN, .02); lat([(1.84, .3, .28, 0, -.05), (2.22, .285, .3, 0, -.03)], '#646a73', PLAIN, 10, cap=False) if 0 else None
        lat([(2.17, .3, .32), (2.25, .3, .32)], '#646a73', PLAIN, 10, cap=False); [box(q * .255, 2.05, -.03, .05, .3, .28, '#646a73', PLAIN, .0) for q in (1, -1)]; box(0, 2.0, -.24, .42, .4, .06, '#646a73', PLAIN, .02)
        if chief: lat([(2.14, .44, .47), (2.23, .3, .32)], st, PLAIN, 11, cap=False); lat([(2.135, .29, .31), (2.14, .44, .47)], '#6b7079', PLAIN, 11, cap=False)
        # vänster arm håller tygeln
        seg((.42, 1.66, 0), (.62, 1.34, .05), .15, .14, od, n=7); seg((.62, 1.34, .05), (.36, 1.16, .5), .125, .11, lt, n=7); box(.33, 1.14, .54, .17, .16, .18, '#4a3024', PLAIN, .04)
        with at(.47, 1.74, 0, 0, 0, -.4):
            for i, c in enumerate((og, od, og)): ell((.02 + i * .05, -.02 - i * .11, 0), (.29 - i * .02, .2, .31 - i * .03), c, PLAIN, 9, 3, 0, 1.6)
            if not chief: [spike((.08, .14, z), (.35, 1, z), .3, .08, st, 5) for z in (0, .16, -.16)]
        if chief: # drakskalle på axeln och trasig mantel
            b = '#e4d8b8'; ell((.5, 1.98, .06), (.2, .18, .22), b, PLAIN, 8, 5); beam((.5, 1.93, .2), (.56, 1.84, .52), .2, .13, b, .03, PLAIN, .8); [box(.5 + q * .1, 1.99, .24, .09, .09, .07, '#1d1512', PLAIN, 0) for q in (1, -1)]; [tube([(.5 + q * .1, 2.1, 0), (.5 + q * .22, 2.25, -.1), (.5 + q * .22, 2.45, -.08)], .06, .012, '#a58a62', PLAIN, 5) for q in (1, -1)]; [spike((.5 + q, 1.79, .42 + abs(q)), (0, -1, 0), .1, .025, '#fff6dd') for q in (-.05, .06, .12)]
            c = '#d14a22'
            for i in range(5): x = -.36 + i * .2; kite((x * .8, 1.76, -.26), (.12 + x * .35, -.62 - .12 * (i % 2), -.8), 1.65 - .22 * (i % 3), .23, (0, .8, -.6), mixc(c, od, .5 * (i % 2)), .05, mixc(c, '#000000', .45))
        else:
            with at(.55, .95, -.72, 0, -.35, -.2):
                lat([(-.4, .1, .1), (.3, .14, .14)], '#7d4d30', PLAIN, 7)
                for i in range(4): x, z = ((-.06, .04), (.06, .05), (0, -.06), (.07, -.05))[i]; beam((x, .2, z), (x * 1.6, .66, z * 1.6), .03, None, '#c9a070', 0, PLAIN); box(x * 1.5, .58, z * 1.5, .11, .18, .02, '#cfc9c0' if i % 2 else og, PLAIN, 0)
    with limb(2, 2.68, -.18): # höger arm med armborst
        with at(0, 1.02, -.18):
            seg((-.42, 1.66, 0), (-.66, 1.38, .12), .15, .14, od, n=7); seg((-.66, 1.38, .12), (-.62, 1.5, .52), .125, .11, lt, n=7); box(-.62, 1.52, .56, .18, .18, .18, '#4a3024', PLAIN, .04); ell((-.47, 1.72, 0), (.25, .2, .27), og, PLAIN, 9, 3, 0, 1.6)
            d = N3(-.05, .82, .6); g = Vector((-.62, 1.52, .56)); a, b = g - d * .55, g + d * .85; u = N3(0, -.6, .82); w = '#8a5230'; beam(a, b, .13, .16, w, 0); beam(a - d * .05, a + d * .28, .15, .25, w, .02)
            f = b - d * .06; X = Vector((1, 0, 0)); L = 1.0 if chief else .85; pt = [f - X * L - d * .38, f - X * L * .6 - d * .1, f, f + X * L * .6 - d * .1, f + X * L - d * .38]
            for q, r in zip(pt, pt[1:]): beam(q, r, .09, .1, st, 0, PLAIN)
            for q in (pt[0], pt[-1]): beam(q, g + d * .15 + u * .1, .025, None, '#e8dcc0', 0, PLAIN)
            if chief:
                beam(g + u * .12, f + d * .35 + u * .12, .06, None, '#c9a070', 0, PLAIN); spike(f + d * .3 + u * .12, d, .5, .13, '#cfd6dc'); [spike(f + d * .42 + u * .12 + X * q * .05, X * q - d * .7, .24, .05, '#cfd6dc') for q in (1, -1)]
                for i in range(6): t = i / 5; c = (f - d * .2).lerp(Vector((-.4, 1.2, .5)), t) - Vector((.12, math.sin(t * pi) * .4, -.1)); box(*c, .07, .12, .05, '#6b7079', PLAIN, 0)
            else: beam(g + u * .11, f + d * .2 + u * .11, .035, None, '#c9a070', 0, PLAIN); spike(f + d * .16 + u * .11, d, .2, .06, '#cfd6dc')
def hunter(chief=False): horse(chief); rider(chief)
MOSS = '#56682f'
def spider():
    bk, bd = '#7a5c40', '#4d3a2a'; s = Sculpt(); s.blob((0, 1.35, -1.0), (.82, .74, .95)); s.blob((0, 1.5, -1.25), (.62, .66, .6))
    def c(q, n): k = math.sin(math.atan2(q.x, q.y - 1.3) * 9 + math.sin(q.z * 5) * .8); return (MOSS, PLAIN) if n.y > .55 and math.sin(q.x * 6 + q.z * 4) + math.cos(q.z * 7) > .1 else (mixc(bk, bd, .85 if k < -.45 else .15), PLAIN)
    mold(s, .13, 420, c, soft=.35); s = Sculpt(); s.blob((0, .92, .1), (.48, .36, .5)); s.blob((0, .92, .52), (.38, .31, .32)); mold(s, .1, 200, lambda q, n: mixc(bk, bd, .1 + .5 * (n.y < .2)), soft=.35)
    for i in range(6): a = -1.2 + i * .48; r = .74; tube([(math.sin(a) * .5, 1.35 + math.cos(a) * .62, -.35 - .1 * (i % 2)), (math.sin(a * 1.15) * r, 1.42 + math.cos(a) * r, -.95), (math.sin(a * .9) * r * .9, 1.5 + math.cos(a) * r * .75, -1.6)], .06, .03, bd, PLAIN, 4)
    for x, y, z in ((.5, 1.95, -1.1), (-.35, 2.12, -.9), (.1, 2.1, -1.5), (-.6, 1.8, -1.35)): tube([(x * .9, y - .1, z), (x * 1.15, y + .2, z - .1), (x * 1.5, y + .28, z + .05)], .04, .012, bd, PLAIN, 4)
    for x, y, z, r in ((.13, .97, .82, .1), (.31, 1.0, .72, .075), (.1, 1.15, .74, .055), (.24, 1.15, .66, .05)):
        for q in (1, -1): ell((x * q, y, z), (r, r, r * .7), '#58e04a', GLOW, 7, 4)
    for q in (1, -1): seg((q * .15, .82, .72), (q * .18, .55, .92), .13, .11, bk, n=6); spike((q * .18, .58, .92), (-q * .1, -1, -.05), .36, .08, '#1d1613', 5); tube([(q * .32, .8, .6), (q * .46, .82, 1.0), (q * .4, .45, 1.12)], .085, .04, bk, PLAIN, 5)
    for i, (z, dz, L) in enumerate(((.38, 1.35, 1.02), (.14, .42, 1.12), (-.12, -.5, 1.12), (-.32, -1.45, 1.0))):
        for q in (1, -1):
            with limb((1 if (i + (q > 0)) % 2 else -1) * .8, 1.05, z):
                p = [Vector((q * .34, .92, z)), Vector((q * .85 * L, 1.72, z + dz * .42)), Vector((q * 1.4 * L, 1.18, z + dz * .82)), Vector((q * 1.62 * L, .42, z + dz)), Vector((q * 1.7 * L, 0, z + dz * 1.08))]
                for j, (r0, r1) in enumerate(((.13, .17), (.18, .13), (.14, .09))): seg(p[j], p[j + 1], r0, r1, mixc(bk, bd, .25 * (j % 2)), n=6, mid=.17 - .03 * j); d = (p[j + 1] - p[j]).normalized(); spike(p[j].lerp(p[j + 1], .55), N3(q * .8, 1, 0) + d * .5, .24, .07, bd, 3)
                [ell(p[j], (r, r, r), bd, PLAIN, 6, 4) for j, r in ((1, .19), (2, .15), (3, .1))]; spike(p[3], p[4] - p[3], .47, .1, '#241b16', 5); spike(p[1] - Vector((0, .04, 0)), (q * -.1, 1, 0), .22, .12, MOSS if (i + q) % 2 else bd, 4)
def harpy():
    fe, fd, fl = '#8d7865', '#594a40', '#b09b84'; s = Sculpt(); s.tube([(0, 1.12, -.45, .36), (0, 1.4, -.1, .5), (0, 1.74, .2, .46), (0, 2.02, .42, .31), (0, 2.22, .55, .3)]); s.blob((0, 2.26, .62), (.29, .28, .33))
    mold(s, .09, 280, lambda q, n: mixc(fe, fl if n.z > .3 and q.y < 1.95 else fd, .55 if n.z > .3 or n.y > .6 else .1), soft=.4)
    for r in range(4): # fjällande fjädrar på bröst och rygg
        for i in range(6): a = i / 6 * 2 * pi + r * .5; y = 1.95 - r * .23; w = .33 + min(r, 2) * .09; kite((math.sin(a) * w, y, .36 - r * .15 + math.cos(a) * w), (math.sin(a) * .5, -1, math.cos(a) * .5 - .3), .42, .17, (math.sin(a), .3, math.cos(a)), mixc(fe, (fl, fd)[(i + r) % 2], .4), .03)
    b = '#4d4741'; tube([(0, 2.26, .82), (0, 2.27, 1.08), (0, 2.15, 1.27), (0, 1.97, 1.27)], .16, .015, b, PLAIN, 6); tube([(0, 2.12, .85), (0, 2.03, 1.1)], .09, .02, '#403a35', PLAIN, 5)
    for q in (1, -1): ell((q * .22, 2.33, .83), (.06, .06, .06), '#ffc83a', GLOW, 6, 4); beam((q * .08, 2.38, .98), (q * .28, 2.47, .74), .05, .06, fd, 0, PLAIN)
    for i in range(9): a = (i % 5 - 2) * .33; k = i // 5; kite((math.sin(a) * .14, 2.36 - k * .14, .5 - k * .16), (math.sin(a) * 1.1, 1.05 - k * .5, -1), .5, .11, (0, 1, .8), (fd, fe, fl)[i % 3], .03)
    for i in range(5): a = (i - 2) * .24; kite((math.sin(a) * .15, 1.15, -.5), (math.sin(a), -.38, -1), 1.1 - abs(a) * .3, .2, (0, 1, -.3), (fd, fe)[i % 2], .03)
    for q in (1, -1):
        seg((q * .24, 1.2, -.1), (q * .33, .78, .16), .3, .16, fe, n=7); [kite((q * .28 + math.sin(a) * .14, 1.05, .06 + math.cos(a) * .14), (math.sin(a) * .3, -1, math.cos(a) * .3), .46, .15, (math.sin(a), .2, math.cos(a)), (fd, fl)[i % 2], .03) for i, a in enumerate((0, 1.57, 3.14, 4.71))]
        seg((q * .33, .78, .16), (q * .34, .42, 0), .095, .08, '#d9a33c', n=5); [(seg((q * .34, .42, 0), (q * .34 + x, .26, z), .05, .04, '#d9a33c', n=4), spike((q * .34 + x, .27, z), (x, -.7, z), .2, .05, '#1c1614', 4)) for x, z in ((0, .24), (.14, .16), (-.14, .16), (0, -.17))]
        with limb(3 * q, 1.75):
            a, e, h, t = Vector((q * .25, 1.75, .12)), Vector((q * .95, 2.05, .3)), Vector((q * 1.75, 2.1, .2)), Vector((q * 2.1, 2.08, .08)); seg(a, e, .24, .16, fe, n=6); seg(e, h, .16, .08, fe, n=6); up = Vector((q * -.1, 1, 0))
            for i in range(11): # handpennor och armpennor
                k = i / 10; o = (a.lerp(e, k / .35) if k < .35 else e.lerp(h, (k - .35) / .4) if k < .75 else h.lerp(t, (k - .75) / .25)); g = k ** 1.8 * 1.35; kite(o, (q * math.sin(g), -.06 - .1 * (1 - k), -math.cos(g)), 1.1 + .5 * math.sin(k * 2.2), .2, up, mixc(fd, fe, .4 * (i % 2)), .025, None, .74)
            for i in range(8): k = i / 7; o = a.lerp(e, k / .45) if k < .45 else e.lerp(h, (k - .45) / .55); g = k ** 1.8 * 1.0; kite(o + Vector((0, .05, .03)), (q * math.sin(g), .02, -math.cos(g)), .72, .2, up, mixc(fe, fl, .6 * (i % 2)), .03, None, .7)
def wraith():
    dk, md, lt = '#23242e', '#343644', '#4a4d5e'; tl = '#7dffe0'
    lat([(.45, .34, .3, 0, -.1), (1.0, .52, .42), (1.6, .46, .36), (2.0, .5, .34), (2.18, .26, .24)], dk, PLAIN, 11, col2=md)
    for r in range(3): # trasor i lager
        n = 8 - r
        for i in range(n): a = i / n * 2 * pi + r * .4; y = 1.75 - r * .38; w = .42 + .06 * r; kite((math.sin(a) * w, y, math.cos(a) * w * .8), (math.sin(a) * .22, -1, math.cos(a) * .2 - .15 * r), 1.0 + .35 * ((i * 7 + r) % 3) * .6, .24, (math.sin(a), .1, math.cos(a)), (dk, md, lt)[(i + r) % 3], .05, '#15161d')
    for i in range(5): a = i * 1.26; tube([(math.sin(a) * .3, .7, math.cos(a) * .25 - .1), (math.sin(a) * .42, .3, math.cos(a) * .3 - .25), (math.sin(a + .5) * .3, .0, math.cos(a) * .3 - .5), (math.sin(a + 1) * .42, -.12, math.cos(a) * .3 - .8)], .12, .01, md, PLAIN, 5)
    lat([(1.86, .62, .46), (2.05, .5, .38), (2.25, .26, .26)], lt, PLAIN, 10, cap=False)
    for i in range(8): a = i / 8 * 2 * pi; kite((math.sin(a) * .55, 1.92, math.cos(a) * .4), (math.sin(a) * .5, -1, math.cos(a) * .4), .42, .18, (math.sin(a), .4, math.cos(a)), md if i % 2 else lt, .03)
    s = Sculpt(); s.blob((0, 2.58, .02), (.4, .48, .44)); s.tube([(0, 2.92, -.12, .24), (0, 3.1, -.35, .13), (.05, 3.08, -.6, .05)])
    def c(q, n):
        d = (q.x / .26) ** 2 + ((q.y - 2.52) / .33) ** 2; return (mixc('#1f9c86', '#0b1a1e', min(1, d * 1.1)), PLAIN) if d < 1 and q.z > .12 and n.z > .2 else (mixc(md, dk, .5 * (n.y < .1)), PLAIN)
    mold(s, .065, 280, c, soft=.45); ell((0, 2.5, .36), (.13, .2, .1), '#2fd6b4', GLOW, 7, 4)
    for q in (1, -1): ell((q * .1, 2.6, .43), (.055, .035, .04), '#d8fff4', GLOW, 6, 4)
    for q in (1, -1):
        with limb(-2 * q, 2.0):
            a, e, h = Vector((q * .45, 1.98, 0)), Vector((q * .82, 1.62, .4)), Vector((q * .72, 1.72, .95)); seg(a, e, .19, .2, md, n=7); seg(e, h, .2, .24, dk, n=7, mid=.23); [kite(e.lerp(h, k), (q * .15, -1, -.12), .75 - k * .15, .17, (q, 0, .2), (md, dk)[i % 2], .04, '#15161d') for i, k in enumerate((.1, .4, .7, .95))]
            b = '#b9c4b4'; w = h + Vector((0, .04, .26)); seg(h, w, .08, .07, b, n=5); box(*w, .2, .1, .16, b, PLAIN, .02)
            for i in range(4): x = (i - 1.5) * .065; k = w + Vector((x * 1.5, .06, .2)); seg(w + Vector((x, 0, .05)), k, .032, .028, b, n=4); spike(k, (x, -.75, .7), .24, .03, '#d8e0cc', 4)
            spike(w - Vector((q * .1, 0, 0)), (-q, -.3, .6), .22, .035, b, 4)
def golem():
    a, b, d = '#9a968c', '#837f76', '#6d6a63'; la = '#d0400a'; cr = lambda c, r: ell(c, r, la, GLOW, 7, 4)
    cr((0, 2.35, .03), (.72, .52, .52)); cr((0, 1.62, .02), (.42, .36, .36)); H = lambda c, r, col, sd, **k: hull(c, r, col, sd, **k)
    for q in (1, -1): H((q * .46, 2.5, .38), (.52, .46, .42), a, 3 + q, n=14); H((q * .5, 2.5, -.36), (.58, .6, .5), b, 8 + q, n=13); H((q * .32, 1.95, .34), (.36, .26, .3), b, 13 + q, n=11); H((q * .4, 1.62, .06), (.32, .3, .42), d, 17 + q, n=11)
    H((0, 1.5, .1), (.5, .38, .5), a, 21, n=12); H((0, 2.98, -.32), (.72, .42, .5), a, 24, n=14); H((0, 2.2, .5), (.24, .2, .2), d, 25, n=9); H((.3, 3.3, -.45), (.24, .3, .22), b, 26, n=9); H((-.42, 3.25, -.4), (.26, .26, .24), d, 27, n=9)
    H((0, 2.98, .46), (.37, .4, .36), a, 31, n=16, jit=.12); H((0, 3.16, .68), (.36, .12, .16), d, 33, n=10, jit=.1); H((0, 2.74, .66), (.3, .15, .19), b, 34, n=10, jit=.1); box(0, 2.95, .8, .1, .16, .1, b, PLAIN, .03)
    for q in (1, -1): box(q * .14, 3.03, .775, .13, .07, .05, '#ffa02c', GLOW, .0)
    for x, y, z, r in ((.95, 3.2, -.05, .42), (-.95, 3.22, -.05, .42), (0, 3.34, -.35, .42), (-.4, 2.93, .55, .16), (.72, 2.55, .66, .15)):
        hull((x, y - r * .1, z), (r * 1.15, r * .42, r), mixc(MOSS, '#4f6630', rnd.random() * .5), int(x * 9 + 90), n=13, lay=PLAIN); [spike((x + math.sin(i * 2.1) * r * .5, y + r * .12, z + math.cos(i * 2.1) * r * .5), (math.sin(i * 2.1) * .4, 1, math.cos(i * 2.1) * .4), .22, .06, '#66803a', 3) for i in range(5)]
    for q in (1, -1):
        with limb(q, 1.45): cr((q * .48, 1.1, .02), (.2, .4, .2)); H((q * .48, 1.2, .06), (.4, .42, .42), a, 41 + q, n=13); H((q * .5, .7, .12), (.38, .36, .38), b, 45 + q, n=11); H((q * .52, .4, .06), (.36, .3, .38), a, 49 + q, n=12); [H((q * .52 + x, .14, .34), (.24, .24, .36), d, 53 + i + q, n=9) for i, x in enumerate((-.2, .0, .2))]
        with limb(-2 * q, 2.75):
            cr((q * 1.1, 2.6, 0), (.3, .36, .3)); cr((q * 1.42, 1.75, .12), (.24, .7, .24)); H((q * 1.08, 2.82, -.02), (.56, .5, .56), a, 61 + q, n=15); H((q * 1.25, 2.3, .06), (.44, .42, .46), b, 65 + q, n=12); H((q * 1.52, 1.72, .14), (.4, .52, .4), a, 69 + q, n=14); H((q * 1.3, 1.6, .36), (.26, .4, .26), d, 73 + q, n=10); H((q * 1.46, 1.05, .2), (.44, .36, .42), b, 77 + q, n=13)
            for i in range(3): H((q * 1.32 + (i - 1) * .24, .88, .5), (.22, .32, .26), (a, d, a)[i], 81 + i + q, n=9)
            H((q * 1.08, 1.02, .28), (.18, .24, .2), d, 85, n=9)
TG, TD, TL = '#8f9a72', '#6a7552', '#b3b08a'
def tcol(q, n): return mixc(TG, TL if n.z > .35 and q.y < 9.5 else TD, .5 if (n.z > .35 or n.y < -.1) else .12)
def warts(p, r): [ell(c, (r * k, r * k, r * k), mixc(TG, '#9a7a5c', .45), PLAIN, 5, 3) for c, k in p]
def tbody():
    s = Sculpt(); s.blob((0, 5.2, -.1), (2.2, 1.6, 1.8)); s.blob((0, 6.6, .3), (2.4, 1.9, 2.0)); s.blob((0, 9, -.3), (3.3, 2.1, 2.2)); s.blob((0, 10.3, -.7), (2.6, 1.6, 1.8)); s.blob((1.35, 8.9, 1.05), (1.5, 1.1, .95), both=True); s.blob((3.1, 9.9, -.1), (1.3, 1.25, 1.3), both=True); s.tube([(0, 10.2, .4, 1.3), (0, 10.5, 1.6, 1.15)]); mold(s, .34, 700, tcol, soft=.55, uvs=8)
    s = Sculpt(); s.blob((0, 10.8, 2.4), (1.2, 1.3, 1.2)); s.blob((0, 10.0, 2.9), (1.05, .7, .95)); s.blob((0, 11.25, 3.25), (1.0, .3, .45)); s.blob((0, 10.6, 3.6), (.36, .42, .4)); s.blob((.28, 10.45, 3.55), (.24, .2, .24), both=True); s.blob((.75, 10.45, 3.0), (.4, .35, .4), both=True); mold(s, .15, 620, lambda q, n: mixc(TG, TL, .55) if q.z > 3.4 and q.y < 11 else tcol(q, n), soft=.5, uvs=8)
    box(0, 10.0, 3.72, 1.25, .17, .3, '#2b1a18', PLAIN, 0)
    for q in (1, -1):
        ell((q * .42, 10.95, 3.5), (.2, .15, .13), '#ffb52e', GLOW, 6, 4); spike((q * .52, 9.9, 3.75), (q * .15, 1, .25), .75, .16, '#efe4c4', 5); spike((q * .22, 9.95, 3.85), (0, 1, .2), .32, .1, '#efe4c4', 4); kite((q * 1.0, 10.8, 2.3), (q, .25, -.35), 1.5, .42, (0, .5, 1), TG, .18, TD)
    hc, hd = '#6b4c32', '#4a3423'
    for i in range(16): t = i / 15; x = math.sin(i * 2.4) * .8; kite((x, 11.9 - t * 1.0 + .35 * math.sin(t * 3), 2.6 - t * 4.6), (x * .5, .75 - t * .5, -1), 1.5, .5, (x * .6, 1, .4), (hc, hd)[i % 2], .16)
    for i in range(11): a = -1.75 + i * .35; kite((math.sin(a) * 1.05, 9.95 + abs(a) * .35, 2.65 + math.cos(a) * .85), (math.sin(a) * .35, -1, .1), 1.5 - abs(a) * .3, .36, (math.sin(a), .1, math.cos(a)), (hc, hd)[i % 2], .14)
    warts((((1.9, 10.7, 1.2), 1), ((2.5, 9.0, 1.4), .8), ((-2.2, 10.9, .8), 1), ((-1.5, 8.2, 2.0), .7), ((.9, 6.6, 2.25), .6), ((-2.9, 9.6, 1.1), .9)), .26); f, g = '#7b5a3c', '#553c28'
    for i in range(16): a = i / 16 * 2 * pi; kite((math.sin(a) * 2.35, 5.75, math.cos(a) * 2.05), (math.sin(a) * .25, -1, math.cos(a) * .25), 2.3 + .8 * (i % 3) * .5, .62, (math.sin(a), .1, math.cos(a)), (f, g, '#8d6a48')[i % 3], .16)
    lat([(5.5, 2.45, 2.15), (6.0, 2.4, 2.12)], '#8a6840', PLAIN, 14, cap=False); M_bone = M.bone; M_bone((-.5, 5.3, 2.3), (.15, 4.5, 2.4), .13); M_bone((.8, 5.4, 2.2), (.5, 4.7, 2.35), .1)
def tleg():
    s = Sculpt(); s.blob((.1, -.6, 0), (1.25, 1.5, 1.35)); s.tube([(.15, -1.2, .2, .95), (.2, -2.4, .1, .8), (.2, -3.4, 0, .75)]); s.blob((.2, -1.9, .7), (.6, .6, .5)); s.blob((.25, -3.7, .6), (1.0, .45, 1.5)); mold(s, .26, 260, lambda q, n: mixc(TG, TD, .5 if q.y < -3.3 else .15), soft=.5, uvs=8)
    for x in (-.55, 0, .55): ell((.25 + x, -3.72, 1.95), (.34, .36, .42), TG, PLAIN, 6, 4); spike((.25 + x, -3.7, 2.2), (0, -.25, 1), .45, .18, '#d8cba8', 4)
    warts((((.6, -1.3, 1.1), 1), ((-.3, -2.6, .85), .7)), .22)
def tarm(club):
    s = Sculpt(); s.blob((0, 0, 0), (1.35, 1.4, 1.35)); s.blob((.25, -1.7, .05), (1.05, 1.55, 1.1)); s.tube([(.4, -2.8, .1, .85), (.55, -4.0, .35, 1.1), (.55, -5.6, .65, .75)]); s.blob((.5, -6.4, .85), (.85, .9, .8)); mold(s, .28, 330, lambda q, n: mixc(TG, TD, .1 + .4 * (n.y < 0)), soft=.55, uvs=8)
    warts((((.9, .5, .7), 1), ((1.05, -1.4, .7), .8), ((.2, -.4, 1.3), .7)), .26); lat([(-5.6, 1.0, 1.0, .55, .6), (-4.7, 1.2, 1.2, .55, .48)], '#7a5636', PLAIN, 9, cap=False)
    for i in range(7): a = i / 7 * 2 * pi; spike((.55 + math.sin(a) * 1.12, -5.3, .55 + math.cos(a) * 1.12), (math.sin(a) * .35, 1, math.cos(a) * .35), 1.6, .19, '#e6dabb', 5)
    for i in range(4):
        x = (i - 1.5) * .36; h = Vector((.45 + x, -6.95, 1.3)); seg(h - Vector((0, -.3, .25)), h + Vector((0, -.35, -.1)), .24, .2, TG, n=5); seg(h + Vector((0, -.35, -.1)), h + Vector((0, -.45, -.65)), .2, .15, TG, n=5)
    if club:
        a, b = Vector((-.3, -6.4, -1.4)), Vector((.8, -7.2, 5.6)); a, b = Vector((.45, -6.6, -1.6)), Vector((.3, -8.2, 5.2)); d = (b - a).normalized(); tube([a, a.lerp(b, .3), a.lerp(b, .6), a.lerp(b, .85), b], .36, .95, '#96683e', WOOD, 8); X = d.orthogonal().normalized(); Y = d.cross(X); poly([b + (X * math.cos(i * pi / 4) + Y * math.sin(i * pi / 4)) * .95 for i in range(8)], '#d8b07a', WOOD, None, d)
        for i in range(8): t = .68 + .09 * (i % 4); w = i * 2.4; r = X * math.cos(w) + Y * math.sin(w); spike(a.lerp(b, t) + r * .62, r + d * .1, .95, .26, '#b9b4a8', 5)
        for t in (.42, .56): c = a.lerp(b, t); tube([c + (X * math.cos(i * pi / 4) + Y * math.sin(i * pi / 4)) * (.4 + t * .52) for i in range(9)], .1, .1, '#c9ae7c', PLAIN, 4)
BEASTS = dict(hunter=hunter, chief=lambda: hunter(True), spider=spider, harpy=harpy, wraith=wraith, golem=golem, trollbody=tbody, trollleg=tleg, trollarm=lambda: tarm(False), trollclub=lambda: tarm(True))
