# Bossarna i landskapen och slutbossarna. Läses in av units.py.
BONE_, BONED = '#a4947a', '#6e6050'
def chain(p, q, sag=.1, w=.05, col='#5a5658', n=9):
    p, q = Vector(p), Vector(q)
    for i in range(n):
        c = p.lerp(q, (i + .5) / n) - Vector((0, sag * 4 * ((i + .5) / n) * (1 - (i + .5) / n), 0)); k = i % 2; box(*c, w * (1 if k else 2), w * 1.9, w * (2 if k else 1), col, PLAIN, 0)
def ice(c, d, l, r, n=5, seed=0): # iskristall: kantigt prisma med sned spets
    c, d = Vector(c), Vector(d).normalized(); u = d.orthogonal().normalized(); v = d.cross(u); R = [u * math.cos(i / n * 2 * pi + seed) + v * math.sin(i / n * 2 * pi + seed) for i in range(n)]; e = c + d * l + u * r * .25; C = ('#a9dcf0', '#7fc0dd', '#d8f3fb', '#8fcde6', '#bfe8f5')
    for i in range(n):
        a, b = R[i], R[(i + 1) % n]; m = (a + b).normalized(); poly([c + a * r, c + b * r, c + b * r * .86 + d * l * .62, c + a * r * .86 + d * l * .62], C[(i + seed) % 5], PLAIN, None, m); poly([c + a * r * .86 + d * l * .62, c + b * r * .86 + d * l * .62, e], C[(i + seed + 2) % 5], PLAIN, None, (m + d * .7).normalized())
def flap(e, tip, c, c2, bow=.1, k1=.85, N=6): # trasig tygflik från en kant av tre punkter till en spets
    rows = []
    for k in range(N + 1): t = k / N; m = e[1].lerp(tip, t) + Vector((.06 * math.sin(k * 1.7 + tip.x * 9) * t, -bow * math.sin(t * pi), bow * .5 * math.sin(t * pi))); rows.append([m + (p - e[1]) * (1 - t) ** k1 * (1.15 if k % 2 else 1) for p in e][::-1])
    sheet(rows, c, c2)
def capeof(col, col2, y=1.98, w0=.42, w1=1.05, l=1.75, z=-.36, jag=.55, n=9, back=.7):
    rows = []
    for i in range(6): t = i / 5; w = w0 + (w1 - w0) * t; rows.append([((j / (n - 1) - .5) * 2 * w, y - t * (l + (jag * (.6 + .4 * math.sin(j * 5)) if j % 2 and i == 5 else 0)), z - t * back - (.05 + .13 * t) * math.sin(j * 1.9 + i * 1.1) + (.16 if j in (0, n - 1) else 0) * (1 - t)) for j in range(n)][::-1])
    sheet(rows, col, col2)
# ---- Ser Brannoc och The Ash Prince ----
def knight(ash):
    knight0(ash)
    if ash: # glödande sprickor uppåt, dit kameran ser
        for s in (1, -1):
            with limb(2 if s < 0 else -2, 1.85): [tube(p, .05, .02, '#ff6a14', GLOW, 4) for p in (([(s * .45, 2.16, .05), (s * .62, 2.24, .12), (s * .72, 2.21, .02), (s * .9, 2.1, .1)]), ([(s * .72, 2.21, .02), (s * .78, 2.16, -.18), (s * .74, 2.05, -.34)]), ([(s * .62, 2.24, .12), (s * .66, 2.12, .32)]))]
        for x in (-.55, -.2, .2, .55): tube([(x * .8, 1.3, -.72), (x + .06, 1.0, -.86), (x - .04, .7, -.98), (x + .03, .42, -1.12)], .045, .02, '#e8500a', GLOW, 4)
    f = lambda y: y * 1.8 if y < .95 else y * 1.05 + .7125
    for i, p in enumerate(M.P): M.P[i] = Vector((p.x * (1.2 if p.y < .9 else 1.08), f(p.y), p.z * 1.05))
    for d in cur: d[1] = f(d[1])
def knight0(ash):
    st, sd, hi = ('#544945', '#2f2827', '#776860') if ash else ('#514e5a', '#2e2c35', '#74717f'); cl, cl2 = ('#4a3f3c', '#2a2322') if ash else ('#5a3078', '#381d4c'); gl = '#e85a0c' if ash else '#8a35e0'; un = '#2a1410' if ash else '#24182e'; ho = '#5a5058'; lt = '#5c3b28'
    for s, k in ((1, -1), (-1, 1)):
        with limb(k, 1.05), at(s * .31, 0, .02, s * .24):
            lat([(.7, .19, .2), (1.12, .26, .27)], sd, PLAIN, 8); [lat([(y, .225 + i * .02, .24 + i * .02, 0, .02), (y + .13, .215 + i * .02, .23 + i * .02, 0, .02)], st if i else hi, PLAIN, 8) for i, y in enumerate((.76, .9))]; lat([(.12, .155, .19), (.42, .215, .24), (.64, .18, .19)], st, PLAIN, 8); ell((0, .7, .1), (.2, .19, .2), hi, PLAIN, 7, 4); spike((0, .7, .26), (0, .15, 1), .2, .1, ho); kite((0, .62, .21), (0, -1, .05), .46, .11, (0, 0, 1), hi, .05)
            lat([(0, .18, .34, 0, .13), (.13, .17, .31, 0, .12), (.27, .13, .17, 0, .02)], sd, PLAIN, 8); [box(0, .15 - i * .04, .16 + i * .14, .3 - i * .05, .07, .12, st, PLAIN, .02, .3) for i in range(2)]; spike((0, .06, .4), (0, 0, 1), .22, .13, st)
    n0 = len(M.P); lat([(.98, .37, .31), (1.2, .345, .29), (1.5, .47, .37), (1.8, .57, .42), (1.96, .44, .34), (2.06, .25, .23)], st, PLAIN, 12)
    for i in range(3): y = 1.08 + i * .13; lat([(y, .385 + i * .025, .335 + i * .022), (y + .1, .36 + i * .035, .31 + i * .028)], (hi, sd, hi)[i], PLAIN, 12, cap=False)
    for s in (1, -1): poly([(0, 1.98, .37), (s * .4, 1.88, .3), (s * .47, 1.62, .33), (s * .2, 1.44, .43), (0, 1.42, .47)], hi if s > 0 else st, PLAIN, None, Vector((s * .35, .1, 1)).normalized())
    kite((0, 1.96, .4), (0, -1, .08), .62, .1, (0, 0, 1), sd, .05)
    t = cast(n0); F_ = (0, 0, -1)
    for p in (((-.44, 1.88, 0), (-.3, 1.7, 0), (-.27, 1.52, 0)), ((.44, 1.88, 0), (.32, 1.68, 0), (.2, 1.6, 0), (.12, 1.4, 0)), ((.32, 1.68, 0), (.36, 1.46, 0)), ((-.3, 1.3, 0), (-.16, 1.12, 0))): crack(t, p, F_, .03, gl, un)
    crack(t, ((-.3, 1.8, 0), (.1, 1.5, 0), (-.1, 1.2, 0)), (0, 0, 1), .03, gl, un)
    drape([(1.14, .43, .37), (.92, .56, .47), (.7, .64, .54)], .34, 2 * pi - .34, st, sd, 9, .05, hem=hi); drape([(1.12, .4, .34), (.8, .5, .42), (.52, .56, .47)], .4, 2 * pi - .4, sd, '#29262e', 9, .05)
    lat([(1.02, .42, .36), (1.16, .425, .365)], lt if ash else sd, PLAIN, 12, cap=False); ell((0, 1.09, .38), (.13, .13, .07), hi, PLAIN, 6, 4); spike((0, 1.09, .43), (0, 0, 1), .08, .07, hi); drape([(1.02, .43, .4), (.7, .46, .5), (.34, .5, .6)], -.34, .34, cl, cl2, 6, .32)
    if not ash: chain((-.4, 1.86, .33), (.4, 1.86, .33), .13, .032, '#77727c', 13); chain((-.42, 1.1, .3), (.42, 1.1, .3), .16, .036, '#77727c', 13); chain((.34, 1.08, .34), (.36, .55, .5), 0, .036, '#77727c', 8)
    capeof(cl, cl2, back=.75, jag=.6); lat([(1.92, .33, .3), (2.12, .27, .26)], sd, PLAIN, 10, cap=False)
    # hjälm med krona
    ell((0, 2.34, 0), (.27, .32, .3), st, PLAIN, 10, 5); ell((0, 2.2, .14), (.2, .24, .2), '#0b080c', PLAIN, 8, 5)
    for s in (1, -1):
        poly([(s * .03, 2.3, .385), (s * .25, 2.33, .24), (s * .275, 2.06, .14), (s * .05, 1.95, .37)][:4], hi, PLAIN, None, Vector((s * .55, 0, .85))); poly([(s * .25, 2.33, .24), (s * .29, 2.33, -.02), (s * .28, 2.04, -.02), (s * .275, 2.06, .14)], st, PLAIN, None, Vector((s, 0, .2)).normalized())
        beam((s * .045, 2.325, .375), (s * .215, 2.385, .28), .07, .04, gl if not ash else '#ff8a1e', 0, GLOW); beam((0, 2.4, .37), (s * .28, 2.5, .22), .085, .1, hi, 0, PLAIN); beam((s * .28, 2.5, .22), (s * .3, 2.46, -.12), .08, .1, st, 0, PLAIN)
        if ash: [spike((math.sin(a) * .29, 2.48, math.cos(a) * .3), (math.sin(a) * .25, 1, math.cos(a) * .2), l, .06, hi) for a, l in ((s * .55, .3), (s * 1.1, .38), (s * 1.8, .3), (s * 2.6, .28))]
        else: tube([(s * .24, 2.48, .06), (s * .4, 2.62, .06), (s * .37, 2.8, .04), (s * .45, 3.0, 0)], .085, .012, ho, PLAIN, 5); spike((s * .16, 2.5, .24), (s * .2, 1, .1), .26, .05, hi); spike((s * .28, 2.46, -.14), (s * .5, 1, -.3), .3, .06, ho)
    spike((0, 2.44, .34), (0, 1, -.08), .56, .085, hi); kite((0, 2.44, .39), (0, -1, 0), .22, .06, (0, 0, 1), hi, .04)
    for s in (1, -1):
        with limb(2 if s < 0 else -2, 1.85):
            c = Vector((s * .68, 1.9, 0))
            with at(*c, 0, 0, s * -.35):
                ell((0, .02, 0), (.37, .29, .39), st, PLAIN, 10, 4, 0, 1.6); lat([(-.02, .4, .42, 0), (.05, .37, .39, 0)], hi, PLAIN, 10, cap=False)
                for i in range(2): lat([(-.2 - i * .13, .35 - i * .04, .37 - i * .04, s * .04), (-.05 - i * .13, .37 - i * .03, .39 - i * .03, s * .03)], (sd, st)[i], PLAIN, 10, cap=False)
                for d, l, r in (((s * .35, 1, 0), .46, .1), ((s * 1, .5, .5), .24, .07), ((s * 1, .4, -.5), .24, .07), ((-s * .3, 1, .45), .22, .06)): v = N3(*d); spike((v.x * .33, v.y * .25, v.z * .34), v, l, r, ho, 5)
            ell(c + Vector((-s * .26, -.12, .36)), (.11, .11, .05), hi, PLAIN, 6, 4)
            e = Vector((s * .86, 1.42, -.02)); h = Vector((-.98, 1.08, .28)) if s < 0 else Vector((.92, .98, .18)); seg(c - Vector((0, .1, 0)), e, .17, .14, sd, n=7); lat([(1.5, .165, .165), (1.57, .17, .17)], lt, PLAIN, 7, s * .82, -.01, cap=False); ell(e, (.17, .16, .17), hi, PLAIN, 7, 4); d = (h - e).normalized(); seg(e + d * .06, e + d * .4, .165, .19, st, n=7); seg(e + d * .38, h, .2, .13, hi, n=7); spike(e + Vector((s * .1, 0, -.08)), (s, .5, -.4), .24, .08, ho); spike(e + d * .3 + Vector((s * .13, 0, 0)), (s, .7, 0), .2, .07, ho); mitt(h + d * .06, d, s, sd, 1.3)
            if s < 0:
                h = h + d * .1; d = N3(-.5, -.42, .72); u = d.cross(Vector((0, 1, 0))).normalized(); w = d.cross(u).normalized(); beam(h - d * .42, h + d * .2, .07, .07, lt, 0, PLAIN); ell(h - d * .46, (.08, .08, .08), st, PLAIN, 6, 4); g = h + d * .2
                for q in (1, -1): tube([g, g + u * q * .2 + d * .02, g + u * q * .3 + d * .1, g + u * q * .27 + d * .24], .07, .012, st, PLAIN, 5)
                ell(g, (.1, .1, .1), '#ff7a1a' if ash else hi, GLOW if ash else PLAIN, 6, 4)
                if not ash: [path([g + d * k + (u * math.cos(a) * .15 + w * math.sin(a) * .08) for a in [i * pi / 3 for i in range(7)]], .035, .045, '#77727c') for k in (.08, .16)]
                L = 1.9; W = [(.0, .13), (.12, .17), (.3, .15), (.36, .19), (.62, .17), (.68, .2), (.84, .19), (1, 0)]
                for q in (1, -1):
                    for k in (1, -1):
                        for (a, x), (b, y) in zip(W, W[1:]): poly([g + d * L * a + w * .045 * q, g + d * L * a + u * x * k, g + d * L * b + u * y * k, g + d * L * b + w * (.045 if b < 1 else 0) * q], mixc(hi, '#ffffff', .22 if k > 0 else 0) if not ash else mixc('#7a5a4c', '#4a2a22', .5 * (k > 0)), PLAIN, None, (w * q + u * k * .5).normalized())
                    if ash: [beam(g + d * L * a + w * .05 * q + u * x, g + d * L * b + w * .05 * q + u * y, .05, .03, '#ff7a14', 0, GLOW) for a, x, b, y in ((.05, 0, .25, .05), (.25, .05, .4, -.05), (.4, -.05, .6, .04), (.6, .04, .88, 0), (.4, -.05, .45, -.14), (.6, .04, .66, .14))]
                if ash:
                    for i in range(9): t = .3 + i * .075; q = 1 if i % 2 else -1; f = g + d * L * t + u * q * .13; kite(f, Vector((-.1, 1, -.15)) + d * .35 + u * q * .25, .3 + .2 * math.sin(i * 2.1) ** 2, .075, w, ('#e8480a', '#ff8a14', '#ffb52a')[i % 3], .03)
                    for i in range(len(M.P)): pass
# ---- The Broodmother ----
def broodmother():
    spider()
    for i, p in enumerate(M.P): k = max(0, abs(p.x) - .75); kk = min(1, k); M.P[i] = Vector((p.x + math.copysign(k * .32, p.x), p.y * (1 + .3 * kk * min(1, p.y)), p.z + (p.z + .1) * .22 * kk))
    r = random.Random(4); c = Vector((0, 1.95, -1.3))
    for i in range(26): # äggsäckar i väv över bakkroppen
        y = 1 - i / 26 * 1.05; a = i * 2.39996 + .4; h = math.sqrt(max(0, 1 - y * y)); d = Vector((h * math.sin(a), y, h * math.cos(a) * 1.05)); R = r.uniform(.15, .34)
        if d.z > .75 and d.y < .4: continue
        p = c + Vector((d.x * .9, d.y * .82, d.z * 1.0)); k = r.random(); ell(p, (R, R, R), mixc('#5f6f2c', '#81903f', k), PLAIN, 9, 6); ell(p + d * R * .3 + Vector((0, R * .25, 0)), (R * .76, R * .76, R * .76), mixc('#8d9b48', '#aab660', k), PLAIN, 8, 5)
        q = c + Vector((math.sin(a + 1.9) * h * 1.05, y * .95 - .25, math.cos(a + 1.9) * h * 1.12)); poly([p + d * R * .9, p + d * R * .55 + Vector((R * .8, -.1, 0)), p - Vector((d.x * -.12, .5, d.z * -.12)) + d * R * .2, p + d * R * .55 - Vector((R * .8, .1, 0))], '#d9d8cc', PLAIN, None, d) if i % 4 == 0 and abs(d.x) < .6 else None
    for x, y, z, l, dx in ((.75, 2.7, -.75, .75, .5), (-.75, 2.7, -.75, .75, -.5), (.1, 2.95, -1.5, .6, 0), (1.05, 2.1, -1.6, .55, 1), (-1.05, 2.1, -1.6, .55, -1), (.6, 2.3, -2.2, .5, .6), (-.6, 2.3, -2.2, .5, -.6)): tube([(x, y - .25, z), (x + dx * .2, y + l * .4, z), (x + dx * .22, y + l, z + .22)], .14, .015, '#c3ad84', PLAIN, 6)
    for x, y, z, l in ((0, 1.36, .72, .75), (.33, 1.32, .42, .6), (-.33, 1.32, .42, .6), (.5, 1.18, .8, .36), (-.5, 1.18, .8, .36), (.2, 1.38, .05, .42), (-.2, 1.38, .05, .42)): tube([(x, y - .12, z), (x * 1.25, y + l * .5, z - .04), (x * 1.35, y + l, z + .12)], .1, .012, '#c3ad84', PLAIN, 6)
    for q in (1, -1): [ell((q * x, y, z), (R, R, R), '#1f9a1a', GLOW, 6, 4) for x, y, z, R in ((.46, 1.16, .82, .045), (.22, .93, 1.04, .04))]
# ---- The Mist Queen ----
def mistqueen():
    dk, md, lt, sk = '#2b2b38', '#413f50', '#57566a', '#b9cfc0'; n = 16; ring = lambda y, rx, rz, z: [Vector((math.sin(j / n * 2 * pi) * rx * (1 + .05 * (j % 2)), y, math.cos(j / n * 2 * pi) * rz * (1 + .05 * (j % 2)) + z)) for j in range(n + 1)]
    R = [ring(*r) for r in ((1.98, .3, .25, .05), (1.72, .24, .21, .05), (1.5, .3, .26, .03), (1.15, .37, .33, 0), (.8, .43, .4, -.06))]; sheet([r[::-1] for r in R], md, dk); lat([(1.98, .33, .27, 0, .05), (2.2, .43, .29, 0, .04), (2.44, .42, .27, 0, .02), (2.58, .2, .19, 0, .03)], md, PLAIN, 11)
    for i in range(8): e = [R[-1][(i * 2 + k) % n] for k in range(3)]; q = (i * 3 % 8) / 7; flap(e, e[1] + Vector((e[1].x * .7 + .25 * q, -.55 - .5 * q, -.25 - .75 * q)), dk if i % 2 else md, '#3f8d88', .08)
    for i in range(7): e = [p + Vector((p.x, 0, p.z)) * .16 for p in [R[2][(i * 2 + 1 + k) % n] for k in range(3)]]; q = (i * 5 % 7) / 6; flap(e, e[1] + Vector((e[1].x * 1.3 + .15, -1.0 - .5 * q, -.3 - .8 * q)), (md, lt, dk)[i % 3], '#2f5558', .1, .6)
    # snörliv, halsduk och kedjor
    lat([(1.6, .275, .235, 0, .05), (1.75, .255, .225, 0, .055), (2.0, .335, .29, 0, .055), (2.2, .42, .3, 0, .05)], '#4b424a', PLAIN, 11, cap=False)
    for y, z in ((2.24, .355), (1.98, .355), (1.62, .3)): kite((0, y + .1, z), (0, -1, 0), .24, .09, (0, 0, 1), '#8a8478', .05); [beam((0, y, z), (s * .3, y + .08, z - .14), .035, .04, '#6e685f', 0, PLAIN) for s in (1, -1)]
    chain((-.34, 1.62, .2), (.36, 1.55, .16), .12, .03, '#6e685f', 11); ell((0, 2.56, .06), (.25, .15, .24), dk, PLAIN, 9, 4)
    with at(0, 0, .05):
        s = Sculpt(); s.blob((0, 2.93, .08), (.18, .24, .2)); s.tube([(0, 2.84, .14, .12), (0, 2.72, .19, .06)]); s.tube([(0, 2.98, .27, .03), (0, 2.88, .31, .035)]); mold(s, .04, 230, lambda c, n: mixc(sk, '#8fae9f', .5 * (n.y < -.2)), soft=.6)
        for s in (1, -1): beam((s * .045, 2.945, .275), (s * .13, 2.97, .225), .045, .03, '#3fe0c0', 0, GLOW); beam((s * .03, 2.99, .285), (s * .16, 3.03, .215), .025, .05, '#56645f', 0, PLAIN)
        box(0, 2.795, .275, .08, .02, .03, '#5a4a50', PLAIN, 0)
        s = Sculpt(); s.blob((0, 3.02, -.1), (.27, .3, .28)); s.tube([(0, 3.27, .08, .06), (.2, 3.14, .15, .07), (.25, 2.9, .13, .07), (.25, 2.55, .13, .08), (.27, 2.2, .2, .05)], both=True); s.tube([(0, 2.9, -.25, .24), (0, 2.5, -.32, .26), (0, 2.1, -.42, .2)]); mold(s, .05, 480, lambda c, n: mixc(lt, dk, rnd.random() * .6), soft=.5)
        for i in range(5): x = (i - 2) * .15; flap([Vector((x - .1, 2.5, -.5)), Vector((x, 2.5, -.56)), Vector((x + .1, 2.5, -.5))], Vector((x * 3, 1.6 - .2 * (i % 2), -1.25)), md if i % 2 else lt, '#3f6a70', .1)
        for i in range(7): a = (i - 3) * .42; spike((math.sin(a) * .245, 3.17, math.cos(a) * .24), (math.sin(a) * .2, 1, .05), .4 if i == 3 else .2, .05, '#8a8478')
        path([(math.sin(a) * .25, 3.17, math.cos(a) * .25) for a in [(i - 4) * .4 for i in range(9)]], .075, .04, '#6e685f'); kite((0, 3.24, .27), (0, -1, 0), .16, .05, (0, 0, 1), '#4fd8c0', .04)
        for s in (1, -1):
            b = '#7a5a40'; tube([(s * .18, 3.2, 0), (s * .42, 3.32, 0), (s * .62, 3.62, -.04), (s * .56, 3.98, 0), (s * .66, 4.2, .04)], .075, .014, b, PLAIN, 6); [tube([(s * x, y, 0), (s * (x + dx * .6), y + dy * .4, .05), (s * (x + dx), y + dy, .08)], .045, .01, b, PLAIN, 5) for x, y, dx, dy in ((.42, 3.32, -.02, .4), (.52, 3.45, .42, .2), (.6, 3.7, .32, .32), (.57, 3.9, -.2, .22), (.86, 3.62, .1, .24))]
            [flap([Vector((s * x - .06, y, 0)), Vector((s * x, y, .02)), Vector((s * x + .06, y, 0))], Vector((s * (x + .05), y - l, -.05)), '#5d7a7c', '#35504f', 0, .7, 4) for x, y, l in ((.62, 3.58, .5), (.82, 3.58, .62), (.42, 3.3, .4))]
    for q in (1, -1):
        with limb(-2 * q, 2.34):
            a, e, w = Vector((q * .42, 2.36, .04)), Vector((q * .74, 1.98, .18)), Vector((q * .86, 1.76, .82)); tube([a, a.lerp(e, .6), e, e.lerp(w, .35)], .15, .22, md, PLAIN, 9); d = (w - e).normalized(); c = e.lerp(w, .35); ell(c, (.19, .19, .05), '#1a1922', PLAIN, 9, 4); seg(e, w, .075, .06, sk, n=6)
            for i in range(7): t0 = -2.2 + i * .74; e3 = [c + Vector((math.sin(t0 + u) * .22, math.cos(t0 + u) * .22, -.04)) for u in (0, .4, .8)]; lo = -math.cos(t0 + .4); flap(e3, e3[1] + Vector((q * .12, -.25 - .55 * max(0, lo) - .12 * (i % 2), -.1 - .2 * max(0, lo))), md if i % 2 else lt, '#2f5558', 0, .8, 4)
            with at(q * .5, 2.42, .02, 0, 0, q * -.5): [ell((q * i * .05, .02 - i * .08, 0), (.2 + i * .025, .13, .24 + i * .02), '#6a6260' if i else '#837a74', PLAIN, 8, 3, 0, 1.6) for i in range(2)]; spike((q * .1, .1, 0), (q * .8, 1, 0), .24, .06, '#6a6260')
            box(*(w + d * .07), .17, .08, .2, sk, PLAIN, .03, 0) if 0 else ell(w + d * .1, (.1, .06, .14), sk, PLAIN, 7, 4)
            for i in range(4): x = (i - 1.5) * .06; k0 = w + d * .18 + Vector((x, 0, 0)); k1 = k0 + Vector((x * 1.6, .02, .2)); k2 = k1 + Vector((x * .9, -.12, .13)); seg(k0, k1, .03, .028, sk, n=5); seg(k1, k2, .028, .022, sk, n=5); spike(k2, (x, -.9, .4), .13, .022, '#46504c', 4)
            k0 = w + Vector((-q * .08, 0, .06)); k1 = k0 + Vector((-q * .15, -.04, .12)); seg(k0, k1, .03, .025, sk, n=5); spike(k1, (-q * .3, -.8, .5), .12, .024, '#46504c', 4)
            for i in range(3): p = w + Vector((q * (.02 + i * .05), .04 + i * .02, .1 - i * .1)); tube([p, p + Vector((q * .1, .2, -.06)), p + Vector((-q * .02, .38 + i * .08, -.12)), p + Vector((q * .1, .55 + i * .12, -.2))], .05, .008, '#1f8f80', GLOW, 5)
# ---- The Grinder och Frostjätten ----
def vein(t, pts): # glödande åder som ligger utanpå blocken
    o = []
    for a, b in zip(pts, pts[1:] + (pts[-1],)):
        for k in range(3 if a is not b else 1): v = Vector(a).lerp(Vector(b), k / 3); h = t.ray_cast(Vector((v.x, v.y, 4)), Vector((0, 0, -1)))[0]; o.append((v.x + .03 * math.sin(k * 5 + v.y * 9), v.y, h.z if h else 0))
    m = max(p[2] for p in o); o = [(x, y, max(z, m - .16) + .015) for x, y, z in o]; tube(o, .085, .025, '#e04a08', GLOW, 5)
def grinder():
    golem()
    for i, p in enumerate(M.P): # huvudet fram och upp
        if abs(p.x) < .5 and p.y > 2.6 and p.z > .55: M.P[i] = Vector((p.x * 1.3, 2.95 + (p.y - 2.95) * 1.3 + .22, .7 + (p.z - .7) * 1.3 + .22))
    ir, ird = '#6b4636', '#46301f'; t = cast(0); c0 = Vector((0, 2.45, 0))
    for pts in (((0, 2.75, 0), (.12, 2.5, 0), (-.04, 2.3, 0), (.1, 2.02, 0)), ((.12, 2.5, 0), (.36, 2.6, 0), (.5, 2.85, 0)), ((-.04, 2.3, 0), (-.34, 2.36, 0), (-.52, 2.62, 0)), ((-.04, 2.3, 0), (-.28, 2.05, 0)), ((.12, 2.5, 0), (.4, 2.25, 0)), ((0, 2.75, 0), (-.2, 2.95, 0))): vein(t, pts)
    def band(c, r, tilt=0, roll=0, h=.16, n=12):
        with at(*c, 0, tilt, roll): lat([(-h / 2, *r), (h / 2, *r)], ir, PLAIN, n, cap=False); [ell((math.sin(a) * r[0], 0, math.cos(a) * r[1]), (.05, .05, .05), '#a07a62', PLAIN, 5, 3) for a in [i / 7 * 2 * pi for i in range(7)]]
    for x, y, z, r in ((.55, 3.42, -.35, .28), (-.7, 3.4, -.4, .3), (0, 3.72, -.5, .22), (1.1, 3.28, -.1, .2)): [spike((x + math.sin(i * 2.4) * r, y - .12, z + math.cos(i * 2.4) * r), (math.sin(i * 2.4) * .5, 1, math.cos(i * 2.4) * .4), .24, .07, MOSL if i % 2 else '#6d8030', 3) for i in range(7)]
    chain((-.75, 3.35, .5), (-.55, 2.1, .95), -.03, .06, ird, 12); chain((1.15, 3.35, .45), (.55, 2.75, .92), .1, .06, ird, 9); chain((.62, 2.4, .98), (1.0, 1.95, .7), .2, .06, ird, 9)
    with at(.62, 2.62, .95, .35):
        disc((0, 0, 0), .26, .1, ir, PLAIN, 12, rim=ir); [box(math.sin(a) * .31, math.cos(a) * .31, .05, .1, .1, .12, ir, PLAIN, 0) for a in [i / 9 * 2 * pi for i in range(9)]]; ell((0, 0, .12), (.1, .1, .08), '#a07a62', PLAIN, 8, 4)
    for q in (1, -1):
        with limb(q, 1.45): chain((q * .1, 1.45, .55), (q * 1.2, 1.2, .4), .22, .055, ird, 11)
        with limb(-2 * q, 2.85):
            band((q * 1.18, 2.84, -.05), (.64, .64), .1, q * .5, .2); band((q * 1.43, 2.33, .06), (.47, .49), 0, q * .35, .14); band((q * 1.65, 1.86, .2), (.54, .54), 0, q * .1); band((q * 1.65, 1.52, .22), (.54, .54), 0, q * .1, .2); [spike((q * 1.2 + q * k * .2, 3.3 - k * .1, z), (q * .35, 1, z), .26, .1, ir) for k, z in ((-.6, .25), (.4, 0), (-.4, -.35))]
            if q > 0: # kvarnstenen
                with at(1.78, .72, .42, pi / 2):
                    R = .84
                    for k in (-.23, .23): lat_ = None; poly([(math.sin(a) * R, math.cos(a) * R, k * 1.6) for a in [i / 14 * 2 * pi for i in range(14)]], '#948f84', STONE, [(math.sin(a) * .4, math.cos(a) * .4) for a in [i / 14 * 2 * pi for i in range(14)]], Vector((0, 0, 1 if k > 0 else -1)))
                    for i in range(14): a, b = [j / 14 * 2 * pi for j in (i, i + 1)]; [poly([(math.sin(a) * r0, math.cos(a) * r0, z0), (math.sin(b) * r0, math.cos(b) * r0, z0), (math.sin(b) * r1, math.cos(b) * r1, z1), (math.sin(a) * r1, math.cos(a) * r1, z1)], c, PLAIN, None, Vector((math.sin((a + b) / 2), math.cos((a + b) / 2), 0))) for r0, z0, r1, z1, c in ((R, -.37, R * 1.04, -.05, '#7d786d'), (R * 1.04, .05, R, .37, '#8a8579'), (R * .9, -.05, R * .9, .05, '#3a3630'))]
                    for i in range(9): a = i / 9 * 2 * pi; [spike((math.sin(a + o) * R, math.cos(a + o) * R, z), (math.sin(a + o), math.cos(a + o), z * .6), .24, .09, ir) for z, o in ((-.22, 0), (.22, .35))]
                    ell((0, 0, .4), (.2, .2, .12), ir, PLAIN, 9, 4); ell((0, 0, .5), (.1, .1, .08), '#a07a62', PLAIN, 7, 4); beam((0, 0, .44), (0, 1.0, .44), .2, .1, ir, .02, PLAIN); beam((0, 0, -.44), (0, 1.0, -.44), .2, .1, ir, .02, PLAIN)
def frostgiant():
    golem(True)
    for x, y, z, l, r, dx in ((.95, 3.3, -.45, 1.3, .36, .25), (.55, 3.5, -.65, .7, .26, 0), (-.35, 3.55, -.6, .8, .28, -.1), (-1.0, 3.35, -.4, .95, .3, -.35), (.1, 3.6, -.8, .55, .22, .1)): ice((x, y - .1, z), (dx, 1, -.12), l, r, 6, int(abs(x) * 10))
    b = lambda i: ('#dcebf2', '#b4cfdd', '#c9e0ea')[i % 3]
    for r in range(3):
        for i in range(7): a = (i - 3 + r % 2 * .5) * .33; kite((math.sin(a) * .43, 2.7 - r * .13 + abs(a) * .16, .7 + math.cos(a) * .38 - r * .03), (math.sin(a) * .15, -1, .02), .62 - abs(a) * .22 - r * .06, .12, (math.sin(a), .1, math.cos(a)), b(i + r), .05)
    for q in (1, -1):
        with limb(-2 * q, 2.85):
            ice((q * 1.45, 3.25, -.1), (q * .55, 1, 0), .8, .28, 6, 3 + q); ice((q * 1.2, 3.35, .25), (q * .2, 1, .25), .45, .18, 5, 1); ice((q * 2.05, 2.2, .1), (q * .4, 1, 0), .7, .2, 5, 2); chain((q * .95, 2.75, .62), (q * 1.35, 1.95, .6), .02, .05, '#5f6b76', 9)
            for i in range(9): a = i * .7; p = Vector((q * 1.15 + math.sin(a) * .66, 2.72 + .12 * math.sin(i * 3), math.cos(a) * .66)); kite(p, (0, -1, 0), .3 + .2 * (i % 3), .09, (math.sin(a), 0, math.cos(a)), '#cfe6f2', .05)
            [kite((q * 1.6 + math.sin(a) * .56, 1.6, .25 + math.cos(a) * .56), (0, -1, 0), .32, .1, (math.sin(a), 0, math.cos(a)), '#cfe6f2', .05) for a in (q * .4, q * 1.2, q * 2.1)]
            if q < 0:
                h = Vector((-1.5, .98, .6)); d = N3(.05, -.12, 1); p, e = h - d * 1.3, h + d * 2.6; tube([p, h, h.lerp(e, .5), e], .2, .42, '#76543a', WOOD, 9); X = d.orthogonal().normalized(); Y = d.cross(X); [poly([e + d * k + (X * math.cos(i * pi / 5) + Y * math.sin(i * pi / 5)) * r for i in range(10)], c, PLAIN, None, d) for r, c, k in ((.42, '#8f6d48', 0), (.3, '#b08c60', .01), (.15, '#c8a678', .02))]
                for t in (.35, .5, .62): c = h.lerp(e, t); path([c + (X * math.cos(i * pi / 5) + Y * math.sin(i * pi / 5)) * (.22 + .22 * t + .06) for i in range(11)], .07, .07, '#a88a5c')
                ice(h.lerp(e, .85) + Vector((.1, .3, 0)), (.3, 1, .2), .5, .17, 5, 1); ice(h.lerp(e, .93) + Vector((-.25, .1, 0)), (-1, .5, .2), .42, .14, 5, 2); [spike(h.lerp(e, t) - Vector((0, .32, 0)), (0, -1, 0), .4, .07, '#cfe6f2', 4) for t in (.5, .7, .9)]
# ---- Old Rimejaw: trollet i frost ----
class rime:
    def __enter__(s): g = globals(); s.o = {k: g[k] for k in ('TG', 'TD', 'TL', 'HC', 'HD', 'HL', 'EY')}; g.update(TG='#8b9ca0', TD='#5f7079', TL='#adbcbb', HC='#dbe8ee', HD='#b2cad6', HL='#eef6fa', EY='#2f9fe0')
    def __exit__(s, *a): globals().update(s.o)
def fur(c, r, y, n, l, w, seed=1, dn=-1): [kite((c[0] + math.sin(a) * r, y + .12 * math.sin(i * 2.3), c[1] + math.cos(a) * r), (math.sin(a) * .35, dn, math.cos(a) * .35), l * (.8 + .4 * ((i * 7) % 5) / 5), w, (math.sin(a), .2, math.cos(a)), (HC, HD, HL)[i % 3], .12) for i, a in enumerate([j / n * 2 * pi for j in range(n)])]
def rimebody():
    with rime():
        tbody()
        for q in (1, -1):
            for i in range(12): a = i * .52; kite((q * 2.5 + math.sin(a) * 1.0, 10.55 + .3 * math.cos(a * 2), .2 + math.cos(a) * 1.2), (math.sin(a) + q * .3, -.55, math.cos(a)), 1.3, .42, (math.sin(a) * .5, 1, math.cos(a) * .5), (HC, HD, HL)[i % 3], .15)
            ice((q * 2.6, 10.6, -.3), (q * .45, 1, -.1), 1.9, .5, 6, 2 + q); ice((q * 1.6, 11.0, -1.0), (q * .2, 1, -.4), 1.5, .45, 6, 4); ice((q * 3.1, 10.3, .8), (q * .8, 1, .3), 1.1, .32, 5, 1); ice((q * 1.9, 10.9, .9), (q * .2, 1, .3), .8, .26, 5, 3)
        [spike((x, 7.0 + abs(x) * .6, 4.2 - abs(x) * .3), (0, -1, 0), 1.0 - abs(x) * .5, .16, '#bfe4f3', 5) for x in (-.4, 0, .4)]; [spike((math.sin(a) * 2.5, 5.5, math.cos(a) * 2.35), (0, -1, 0), .7, .13, '#cfeaf6', 4) for a in (-.9, -.4, .3, .8, 1.5, -1.7)]
def rimeleg():
    with rime(): tleg(); fur((.7, .3), .78, -2.55, 11, 1.25, .32)
def rimearm(club):
    with rime():
        tarm(club); fur((1.05, .55), 1.05, -3.0, 11, .95, .36); fur((.75, 2.1), .85, -4.75, 9, .8, .32); [ice((1.75, y, z), (.75, 1, -.1), l, .27, 5, i) for i, (y, z, l) in enumerate(((-3.3, .3, 1.5), (-3.5, .95, 1.1), (-3.0, -.2, .9)))]
        if club:
            h = Vector((.6, -5.75, 2.75)); d = N3(-.62, -.3, .72); b = h + d * 5.4 + Vector((0, -.25, .1)); ice(b - d * 1.6, d, 3.1, 1.35, 7, 2); X = d.orthogonal().normalized(); Y = d.cross(X); [ice(b - d * (1.3 - .5 * (i % 2)) + (X * math.cos(i * 1.05) + Y * math.sin(i * 1.05)) * 1.0, X * math.cos(i * 1.05) + Y * math.sin(i * 1.05) + d * .3, 1.2, .32, 5, i) for i in range(6)]; [spike(h + d * t - Vector((0, 1.0, 0)), (0, -1, 0), .9, .14, '#cfeaf6', 4) for t in (2, 3.1, 4.4)]
# ---- Jägarkungen ----
def hunterking():
    gd, gdd, sv, svd, hd, hdd, red = '#b8862e', '#71501f', '#767d84', '#50565d', '#77604f', '#4a3a31', '#7c2420'
    s = Sculpt(); s.tube([(0, 1.35, -1.45, .42), (0, 1.42, -.8, .6), (0, 1.42, .1, .62), (0, 1.5, .85, .55)]); s.tube([(0, 1.6, .9, .5), (0, 1.75, 1.4, .43), (0, 1.75, 1.75, .37)]); s.tube([(0, 1.4, -1.5, .4), (0, 1.1, -2.1, .3), (.08, .8, -2.7, .2), (.25, .72, -3.3, .11), (.45, .85, -3.75, .04)]); s.blob((.45, 1.25, .75), (.3, .48, .4), both=True); s.blob((.45, 1.2, -1.05), (.32, .5, .46), both=True)
    mold(s, .09, 760, lambda c, n: mixc(hd, hdd, .8 if n.y < -.3 else .4 * rnd.random()), soft=.4)
    for x, z, k in ((.5, .85, 1), (-.5, .85, -1), (.5, -1.1, -1), (-.5, -1.1, 1)):
        with limb(k * .8, 1.2, z):
            q = 1 if x > 0 else -1; seg((x, 1.15, z), (x + q * .1, .62, z + .1), .27, .19, hd, n=7); seg((x + q * .1, .62, z + .1), (x + q * .1, .16, z), .19, .16, hd, n=7); ell((x + q * .1, .12, z + .12), (.24, .14, .3), hdd, PLAIN, 8, 4); [spike((x + q * .1 + o, .1, z + .34), (o, -.35, 1), .26, .075, '#c9b890', 4) for o in (-.15, 0, .15)]; [spike((x + q * .22, y, z - .1), (q, .3, -.6), .2, .07, hdd) for y in (.5, .7)]
            if z > 0: lat([(.22, .2, .2), (.62, .25, .25)], gd, PLAIN, 8, x + q * .1, z + .04, cap=False); lat([(.6, .27, .27), (.68, .27, .27)], gdd, PLAIN, 8, x + q * .1, z + .05, cap=False)
    s = Sculpt(); s.blob((0, 1.8, 2.0), (.36, .34, .4)); s.tube([(0, 1.72, 2.1, .3), (0, 1.58, 2.5, .24), (0, 1.52, 2.72, .2)]); s.tube([(0, 1.45, 2.0, .2), (0, 1.27, 2.4, .16), (0, 1.22, 2.6, .13)]); mold(s, .06, 420, lambda c, n: mixc(hd, hdd, .5 * rnd.random() + .3 * (n.y < 0)), soft=.35); beam((0, 1.36, 2.2), (0, 1.36, 2.76), .3, .09, '#3a1512', 0, PLAIN)
    for q in (1, -1):
        for i in range(5): spike((q * (.2 - .015 * i), 1.42, 2.3 + i * .1), (q * .1, -1, .1), .13, .035, '#e6dcc0', 4); spike((q * (.15 - .01 * i), 1.3, 2.28 + i * .09), (q * .1, 1, .1), .12, .035, '#e6dcc0', 4)
        poly([(0, 2.2, 2.05), (q * .36, 2.1, 1.95), (q * .42, 1.9, 2.1), (q * .3, 1.86, 2.45), (0, 1.96, 2.62)], sv if q > 0 else mixc(sv, '#ffffff', .12), PLAIN, None, Vector((q * .5, .8, .35)).normalized()); poly([(0, 2.2, 2.05), (0, 2.22, 1.7), (q * .38, 2.1, 1.65), (q * .36, 2.1, 1.95)], svd, PLAIN, None, Vector((q * .3, 1, 0)).normalized()); ell((q * .33, 1.8, 2.24), (.07, .055, .08), '#e08a1a', GLOW, 6, 4)
        tube([(q * .24, 2.05, 1.85), (q * .5, 2.2, 1.75), (q * .6, 2.5, 1.85), (q * .5, 2.75, 2.0)], .11, .015, '#a08a68', PLAIN, 6); tube([(q * .32, 1.9, 1.75), (q * .6, 1.9, 1.6), (q * .72, 2.05, 1.6)], .07, .012, '#a08a68', PLAIN, 5); [spike((q * .3, 1.62 - i * .12, 1.8), (q, .2, -.5), .26, .07, hdd) for i in range(3)]
        path([(q * .22, 1.5, 2.55), (q * .42, 1.6, 1.9), (q * .55, 1.95, 1.0), (q * .3, 2.3, .4)], .05, .06, '#5a3826')
    tube([(0, 1.9, 2.5), (0, 2.06, 2.7), (0, 2.25, 2.76)], .09, .012, '#a08a68', PLAIN, 6); spike((0, 2.08, 2.2), (0, 1, .1), .2, .07, svd); spike((0, 1.18, 2.6), (0, -1, .3), .16, .06, hdd)
    for i, p in enumerate(M.P): k = 1.28 if p.z > 1.7 else 1.15; M.P[i] = Vector((p.x * k, 1.7 + (p.y - 1.7) * k if p.z > 1.7 else p.y, p.z * 1.15 if p.z < 1.7 else 1.95 + (p.z - 1.7) * 1.28))
    for i in range(5): t = i / 4; y, z, R = 1.93 - t * .02, 1.65 - t * .75, .42 + t * .16; path([(math.sin(a) * R, y - .42 + math.cos(a) * .46, z) for a in (-1.6, -.9, -.3, .3, .9, 1.6)], .06, .24, svd if i % 2 else sv); spike((0, y + .06, z), (0, 1, -.3), .3 if i % 2 else .2, .09, '#a08a68'); [spike((q * R * .7, y - .1, z), (q, .8, 0), .16, .05, sv) for q in (1, -1)]
    [spike((.0, 1.72 - i * .22, -1.75 - i * .3), (0, 1, -.4), .26 - i * .03, .09, hdd) for i in range(6)]
    drape([(1.5, .62, .6, 0, .8), (1.2, .64, .64, 0, .8), (1.0, .55, .6, 0, .8)], -.9, .9, gd, gdd, 6, .06); drape([(1.1, .52, .62, 0, .8), (.7, .4, .55, 0, .85)], -.5, .5, red, '#501512', 5, .2)
    for q in (1, -1): # fjälltäcke och guldplåtar längs sidorna
        for r in range(3):
            for i in range(9): kite((q * (.66 + r * .025), 1.45 - r * .17, .42 - i * .2 + (r % 2) * .1), (q * .12, -1, 0), .27, .11, (q, .15, 0), sv if (i + r) % 2 else svd, .03)
        poly([(q * .7, 1.75, .75), (q * .72, 1.75, .15), (q * .74, 1.4, .1), (q * .76, 1.28, .45), (q * .74, 1.42, .8)], gd, PLAIN, None, Vector((q, .2, .1)).normalized()); box(q * .74, 1.45, -1.0, .26, .5, .5, '#6d4530', PLAIN, .05); box(q * .76, 1.62, -1.0, .28, .16, .54, '#573624', PLAIN, .03)
    lat([(1.7, .62, .72), (2.0, .44, .55)], '#5d3c2a', PLAIN, 11, 0, -.2)
    with at(0, 2.15, -1.05, 0, 0, pi / 2): lat([(-.5, .2, .2), (.5, .2, .2)], '#8b7048', PLAIN, 9)
    s = Sculpt(); s.blob((.72, 2.0, -1.35), (.17, .2, .17)); s.tube([(.74, 1.9, -1.3, .13), (.78, 1.66, -1.22, .08)]); mold(s, .05, 110, lambda c, n: '#d9cca6', soft=.3); [tube([(.72, 2.12, -1.35 + k * .1), (.75, 2.3, -1.35 + k * .3), (.72, 2.5, -1.35 + k * .32)], .06, .01, '#a08a68', PLAIN, 5) for k in (1, -1)]
    with at(0, 1.2, -.18): # ryttaren
        for q in (1, -1): seg((q * .3, .9, 0), (q * .66, .66, .32), .2, .16, red, n=7); seg((q * .66, .68, .32), (q * .72, .06, .2), .15, .13, gd, n=7); ell((q * .66, .7, .36), (.17, .17, .15), gd, PLAIN, 7, 4); box(q * .72, -.02, .28, .19, .15, .4, '#5a3826', PLAIN, .03); [kite((q * (.42 + i * .1), .98 - i * .06, .28 - i * .05), (q * .5, -.8, .25), .36, .16, (q * .4, .5, .8), gd if i % 2 else gdd, .04) for i in range(3)]
        lat([(.82, .42, .35), (1.08, .36, .3), (1.45, .46, .36), (1.72, .44, .33), (1.86, .24, .24)], red, PLAIN, 10)
        for r in range(6):
            y = 1.76 - r * .13; w = .46 - abs(y - 1.55) * .2
            for b in (0, pi):
                for i in range(5): a = b + (i - 2 + (r % 2) * .5) * .36; kite((math.sin(a) * w, y, math.cos(a) * w * .8), (math.sin(a) * .1, -1, math.cos(a) * .1), .22, .1, (math.sin(a), .2, math.cos(a)), gd if (i + r) % 2 else gdd, .03, None, .45)
        lat([(.96, .42, .35), (1.1, .42, .35)], '#5a3826', PLAIN, 10, cap=False); box(0, 1.03, .37, .18, .15, .06, gd, PLAIN, .02); [path([(-.36 * k, 1.8, .27), (0, 1.5, .42), (.34 * k, 1.16, .32)], .08, .05, '#5a3826') for k in (1, -1)]; drape([(2.0, .25, .24), (1.88, .36, .32), (1.76, .4, .34)], 0, 2 * pi, '#96302a', red, 11, .04)
        with head(.96, 1.9):
            face(2.16, .02); [kite((x, 2.08 - abs(x) * .3, .26 - abs(x) * .3), (x * .3, -1, .15), .34 - abs(x) * .4, .08, (x, .1, 1), '#b8b0a4' if i % 2 else '#968e82', .04) for i, x in enumerate((-.2, -.13, -.06, 0, .06, .13, .2))]; ell((0, 2.34, -.02), (.31, .36, .33), gd, PLAIN, 11, 4, 0, 1.6); lat([(2.27, .325, .345), (2.37, .32, .34)], gdd, PLAIN, 11, 0, -.02, cap=False); kite((0, 2.3, .33), (0, 1, -.1), .5, .1, (0, 0, 1), gd, .05)
            for q in (1, -1): box(q * .27, 2.12, -.02, .05, .36, .3, gd, PLAIN, .015); poly([(q * .28, 2.24, .14), (q * .2, 2.2, .27), (q * .2, 1.98, .24), (q * .28, 1.94, .1)], gd, PLAIN, None, Vector((q, 0, .6)).normalized()); tube([(q * .2, 2.5, .05), (q * .4, 2.62, 0), (q * .44, 2.86, .04), (q * .34, 3.08, .1)], .09, .012, '#a08a68', PLAIN, 6); tube([(q * .28, 2.36, -.05), (q * .5, 2.42, -.08), (q * .62, 2.6, -.05)], .06, .01, '#a08a68', PLAIN, 5); spike((q * .13, 2.62, .1), (q * .2, 1, 0), .2, .05, gd)
            box(0, 2.1, -.26, .44, .4, .06, gdd, PLAIN, .02)
        rows = []
        for i in range(5): t = i / 4; w = .46 + t * .5; rows.append([((j / 6 - .5) * 2 * w, 1.88 - t * (1.15 + (.3 if j % 2 and i == 4 else 0)), -.3 - t * .95 - (.04 + .12 * t) * math.sin(j * 1.9 + i)) for j in range(7)][::-1])
        sheet(rows, '#96302a', '#5f1b18')
        for q in (1, -1):
            with (limb(2, 2.95, -.18) if q < 0 else at()):
                with at(q * .52, 1.82, 0, 0, 0, -q * .45):
                    for i in range(3): ell((q * i * .05, -i * .1, 0), (.31, .2, .35), gd if i % 2 == 0 else gdd, PLAIN, 9, 3, 0, 1.65)
                    [spike((q * .08, .14, z), (q * .45, 1, z), l, .08, '#a08a68', 5) for z, l in ((0, .36), (.2, .22), (-.2, .22))]
                e = Vector((q * .8, 1.42, .04)); h = Vector((-.86, 1.42, .52)) if q < 0 else Vector((.38, 1.12, .52)); seg((q * .46, 1.7, 0), e, .16, .14, red, n=7); ell(e, (.15, .15, .15), gd, PLAIN, 7, 4); seg(e, h, .15, .12, gd, n=7); seg(e.lerp(h, .55), h, .15, .125, '#5a3826', n=7); mitt(h, (h - e).normalized(), q, '#4a2e1f', 1.15)
                if q < 0:
                    d = N3(-.3, .93, .12); u = N3(.6, .15, .8); u = (u - d * u.dot(d)).normalized(); X = d.cross(u); beam(h - d * 1.0, h + d * 1.3, .075, None, '#6d4530', 0, PLAIN); g = h + d * 1.3; beam(g - d * .45, g, .11, None, gd, 0, PLAIN); [beam(h + d * k, h + d * (k + .06), .1, None, '#a88a5c', 0, PLAIN) for k in (.3, .42, .54, .66)]
                    for k in (1, -1):
                        [poly([g + u * .05 * s, g + X * .15 * k + d * .1, g + X * .1 * k + d * .5, g + d * .95], mixc(sv, '#ffffff', .3 if k > 0 else 0), PLAIN, None, (u * s + X * k * .5).normalized()) for s in (1, -1)]; tube([g - d * .1, g - d * .05 + X * k * .18, g - d * .22 + X * k * .3], .06, .008, sv, PLAIN, 5)
                    chain(g - d * .2, h - d * .4 + Vector((.3, 0, .15)), .35, .04, '#5f646a', 16)
        with at(.55, .95, -.1, 0, .9, -.25): beam((0, .25, 0), (0, -.9, 0), .13, .06, '#5a3826', 0, PLAIN); beam((0, .28, 0), (0, .55, 0), .06, None, '#4a2e1f', 0, PLAIN); beam((0, .28, -.16), (0, .28, .16), .06, None, gd, 0, PLAIN); spike((0, -.88, 0), (0, -1, 0), .3, .08, sv)
# ---- Sjöormens huvud: nacken fäster i origo ----
def serphead():
    a, b, c_, fi, fd = '#2f7a72', '#1d504f', '#4fa08c', '#9ab8a0', '#2a5f5a'; s = Sculpt(); s.blob((0, .35, .3), (1.25, 1.05, 1.35)); s.tube([(0, .0, -.8, 1.15), (0, .2, .2, 1.1)]); s.tube([(0, .55, 1.0, .95), (0, .42, 2.2, .72), (0, .38, 3.2, .56)]); s.tube([(-.75, 1.05, .9, .35), (-.55, 1.0, 1.7, .28), (-.3, .85, 2.6, .22)]); s.tube([(.75, 1.05, .9, .35), (.55, 1.0, 1.7, .28), (.3, .85, 2.6, .22)]); s.blob((.28, .75, 3.35), (.2, .16, .25), both=True)
    mold(s, .13, 700, lambda c, n: mixc(a, c_, .7 * (n.y > .5)) if n.y > -.35 else '#b9c4a4', soft=.35, uvs=3)
    s = Sculpt(); s.tube([(.55, -.5, .5, .42), (.45, -1.1, 1.5, .3), (.25, -1.45, 2.5, .24)], both=True); s.tube([(0, -.6, .5, .6), (0, -1.3, 1.6, .38), (0, -1.55, 2.6, .28)]); mold(s, .11, 380, lambda c, n: '#8d3a3c' if n.y > .5 and abs(c.x) < .42 else mixc(a, b, .5) if abs(n.x) > .5 else '#b9c4a4', soft=.35, uvs=3)
    poly([(-.6, -.05, .8), (.6, -.05, .8), (.42, -.1, 2.9), (-.42, -.1, 2.9)], '#6e2a30', PLAIN, None, Vector((0, -1, 0))); tube([(0, -.6, .8), (0, -.85, 1.7), (0, -.95, 2.3)], .32, .12, '#b8545c', PLAIN, 7)
    for q in (1, -1):
        ell((q * .78, .82, 1.45), (.17, .15, .2), '#ff9a1a', GLOW, 8, 5); ell((q * .9, .83, 1.55), (.045, .12, .06), '#120a06', PLAIN, 5, 4)
        for i in range(7): z = 1.2 + i * .33; spike((q * (.62 - i * .035), -.02, z), (q * .1, -1, .05), .55 if i in (3, 6) else .3, .09, '#e8dcb8', 5); spike((q * (.46 - i * .03), -.72 - i * .1, 1.1 + i * .23), (q * .15, 1, .15), .5 if i in (4, 6) else .28, .08, '#e8dcb8', 5)
        tube([(q * .6, 1.15, .4), (q * 1.05, 1.75, -.1), (q * 1.15, 2.5, -.45), (q * .95, 3.1, -.5)], .27, .03, '#a08a5e', PLAIN, 7); [spike((q * (1.0 - i * .1), .9 - i * .45, -.1 + i * .2), (q, .1, -.7), .7, .16, '#a08a5e' if i else c_, 5) for i in range(3)]
        rays = [Vector((q * (1.2 + .35 * math.cos(t)) * 1.35, .3 + math.sin(t) * 1.7, -1.1 - .9 * math.cos(t))) for t in (-1.1, -.5, .1, .7, 1.2)]; o = Vector((q * .95, .25, .1))
        for i in range(4): m = (rays[i] + rays[i + 1]) / 2; m = o.lerp(m, .74); n = (rays[i] - o).cross(m - o).normalized(); [(poly([o + n * .015 * s, rays[i], m], fi, PLAIN, None, n * s), poly([o + n * .015 * s, m, rays[i + 1]], mixc(fi, fd, .35), PLAIN, None, n * s)) for s in (1, -1)]
        [beam(o, r, .1, None, b, 0, PLAIN) for r in rays]
    for i in range(5): z = 1.0 - i * .45; spike((0, 1.3 - .03 * i * i, z), (0, 1, -.9), .75 + .1 * i, .2, b, 4); [spike((q * .42, 1.15, z - .1), (q * .4, 1, -.9), .45, .15, a, 4) for q in (1, -1)]
LORDS = dict(brannoc=lambda: knight(False), ashprince=lambda: knight(True), broodmother=broodmother, mistqueen=mistqueen, grinder=grinder, frostgiant=frostgiant, rimebody=rimebody, rimeleg=rimeleg, rimearm=lambda: rimearm(False), rimeclub=lambda: rimearm(True), hunterking=hunterking, serphead=serphead)

# ---- platser ----
def coins(n, r0, r1, y=.06, seed=1, z=0):
    q = random.Random(seed)
    for i in range(n): a, d = q.random() * 6.28, r0 + (r1 - r0) * q.random(); ell((math.sin(a) * d, y + q.random() * .05, math.cos(a) * d + z), (.13, .035, .13), mixc('#d9a02c', '#a8741c', q.random()), PLAIN, 6, 2, 0, 1.6, (q.random() * .5, 0, q.random() * .5))
def skull(c, k=1, ry=0):
    with at(*c, ry, k=k): ell((0, .3, 0), (.26, .28, .3), '#d9cdb0', PLAIN, 9, 6); box(0, .1, .16, .28, .18, .2, '#c9bb9a', PLAIN, .03); [ell((q * .1, .27, .24), (.075, .085, .06), '#1a120e', PLAIN, 6, 4) for q in (1, -1)]; kite((0, .22, .29), (0, -1, 0), .1, .04, (0, 0, 1), '#1a120e', .01)
def trove(): # benhögen som kistan står i
    q = random.Random(3); n = 18; ps = [(math.sin(i / n * 2 * pi) * (3.0 + q.random() * .7), .1, math.cos(i / n * 2 * pi) * (2.6 + q.random() * .6)) for i in range(n)]
    for i in range(n): a, b = ps[i], ps[(i + 1) % n]; poly([(0, .3, 0), a, b], mixc('#8f795a', '#786248', q.random()), PLAIN, None, Vector((a[0] * .1, 1, a[2] * .1)).normalized()); poly([a, (a[0] * 1.3, -.16, a[2] * 1.3), (b[0] * 1.3, -.16, b[2] * 1.3), b], '#6b573f', PLAIN, None, Vector((a[0], 1.5, a[2])).normalized())
    for i in range(7): a = i * .95 + .3; hull((math.sin(a) * 3.0, .22, math.cos(a) * 2.6), .35 + .25 * q.random(), '#7d7a74', 40 + i, 11)
    skull((1.75, .22, 1.1), 1.25, .4); skull((-1.9, .2, 1.35), .9, -.7); skull((2.2, .2, -.6), .8, 1.6)
    for i in range(6): t = i / 5; path([(-2.35 + t * .9 + .02 * k, .2 + math.sin(k / 5 * pi) * .5, .1 + (k / 5 - .5) * .9) for k in range(6)], .06, .06, '#d0c4a6')
    for i in range(9): a = i * 2.4; c = Vector((math.sin(a) * (1.9 + (i % 3) * .4), .25, math.cos(a) * (1.7 + (i % 3) * .3))); M.bone(c, c + Vector((math.cos(a * 2) * .7, .05, math.sin(a * 2) * .7)), .07, '#d9cdb0')
    for x, z, r in ((.9, 1.35, .8), (-1.0, 1.25, .7), (1.75, -.1, .6), (-1.8, -.2, .55), (0, 1.8, .7)): ell((x, .18, z), (r, .22, r * .8), '#b98228', PLAIN, 10, 3, 0, 1.6)
    coins(150, .9, 2.5, .3, 9)
def chest():
    wd, ir, gd = '#6b4228', '#5e646b', '#b98a30'; W, D, H_ = 2.5, 1.5, 1.05
    box(0, .2 + H_ / 2, 0, W, H_, D, wd, WOOD, .03)
    for x in (-1.2, -.42, .42, 1.2): [box(x, .2 + H_ / 2, s * D / 2, .14, H_ + .06, .1, ir, PLAIN, .02) for s in (1, -1)]
    for y in (.27, 1.2): [box(0, y, s * D / 2, W + .1, .12, .1, ir, PLAIN, .02) for s in (1, -1)]; [box(s * W / 2, y, 0, .1, .12, D + .08, ir, PLAIN, .02) for s in (1, -1)]
    for x in (-1, 1):
        for z in (-1, 1): [box(x * W / 2, y, z * D / 2, .24, .22, .24, gd, PLAIN, .05) for y in (.3, 1.17)]
    box(0, .95, D / 2 + .08, .42, .5, .1, gd, PLAIN, .04); ell((0, .95, D / 2 + .13), (.06, .09, .03), '#1c120c', PLAIN, 6, 3)
    box(0, 1.2, 0, W - .1, .14, D - .1, '#c08c26', PLAIN, .02); ell((0, 1.15, 0), (1.22, .48, .72), '#c98f28', PLAIN, 14, 4, 0, 1.6); q = random.Random(5)
    for i in range(46): a = q.random() * 6.28; d = math.sqrt(q.random()); x, z = math.sin(a) * d * 1.1, math.cos(a) * d * .62; ell((x, 1.2 + .38 * math.sqrt(max(0, 1 - d * d)), z), (.13, .035, .13), mixc('#e2ab34', '#a8741c', q.random()), PLAIN, 6, 2, 0, 1.6, (q.random() - .5, 0, q.random() - .5))
    for x, z, c in ((-.5, .2, '#c62a3a'), (.55, -.1, '#28a08c'), (.1, .35, '#c62a3a')): ell((x, 1.62, z), (.12, .1, .12), c, PLAIN, 5, 3)
    for x, t in (-.7, .5), (.75, -.6):
        with at(x, 1.4, .05, 0, t * .6, t): lat([(0, .13, .13), (.05, .05, .05), (.25, .05, .05), (.33, .16, .16), (.6, .2, .2)], '#d9a02c', PLAIN, 8)
    with at(0, 1.28, -D / 2, 0, -1.35): # öppet välvt lock med gångjärn bak
        n = 7; R = D / 2 + .04
        for i in range(n):
            a, b = i / n * pi, (i + 1) / n * pi; A, B = [(math.sin(t) * R * .85, R - math.cos(t) * R) for t in (a, b)]; m = Vector((0, math.sin((a + b) / 2), -math.cos((a + b) / 2))); poly([(-W / 2, A[0], A[1]), (W / 2, A[0], A[1]), (W / 2, B[0], B[1]), (-W / 2, B[0], B[1])], wd, WOOD, None, m); poly([(-W / 2, A[0], A[1]), (W / 2, A[0], A[1]), (W / 2, B[0], B[1]), (-W / 2, B[0], B[1])], '#3a2417', PLAIN, None, -m)
            for x in (-1.2, -.42, .42, 1.2): beam((x, A[0] * 1.03, A[1]), (x, B[0] * 1.03, B[1]), .19, .08, ir, 0, PLAIN)
        for s in (1, -1): poly([(s * W / 2, math.sin(i / n * pi) * R * .85, R - math.cos(i / n * pi) * R) for i in range(n + 1)], wd, WOOD, None, Vector((s, 0, 0)))
        box(0, .08, D + .08, W + .08, .13, .1, ir, PLAIN, .02); box(0, .12, D + .14, .4, .4, .1, gd, PLAIN, .03)
def shrine(): # rund helgedom: kupolen är rasad framtill så att kristallen syns från luften
    st, sd, ms = '#989b90', '#73776f', '#6d7d3c'; q = random.Random(2)
    for a in (-.42, .3, 1.15): path([(math.sin(a) * 3.0 * math.cos(t), 5.15 + 2.0 * math.sin(t), math.cos(a) * 3.0 * math.cos(t)) for t in [i / 7 * 1.5 for i in range(8)]], .34, .3, st if a > 0 else sd)
    ell((0, 7.08, 0), (.95, .3, .95), st, PLAIN, 10, 4); lat([(7.25, .3, .3), (7.6, .22, .22), (7.95, .04, .04)], sd, PLAIN, 6)
    path([(math.sin(a) * 3.05, 5.0, math.cos(a) * 3.05) for a in [-.5 + i / 9 * 2.1 for i in range(10)]], .42, .42, st)
    for i in range(3): box(0, .1 + i * .24, 4.55 - i * .42, 2.0, .26, .5, mixc(st, sd, i * .4), PLAIN, .04)
    for s in (1, -1): box(s * 1.3, .35, 4.2, .55, .95, 1.1, st, PLAIN, .06)
    for i, (r, y) in enumerate(((4.0, 0), (3.6, .26), (3.2, .52))):
        n = 16
        for j in range(n): a, b = [(k + i * .5) / n * 2 * pi for k in (j + .02, j + .98)]; c = mixc(st, sd, q.random() * .8); P4 = [(math.sin(t) * r, math.cos(t) * r) for t in (a, b)]; y1 = y + .27; poly([(P4[0][0], y - .3 * (i == 0), P4[0][1]), (P4[1][0], y - .3 * (i == 0), P4[1][1]), (P4[1][0], y1, P4[1][1]), (P4[0][0], y1, P4[0][1])], mixc(c, '#000000', .12), PLAIN, None, Vector((math.sin((a + b) / 2), 0, math.cos((a + b) / 2)))); k = (r - .75) / r if i < 2 else .5; poly([(P4[0][0], y1, P4[0][1]), (P4[1][0], y1, P4[1][1]), (P4[1][0] * k, y1, P4[1][1] * k), (P4[0][0] * k, y1, P4[0][1] * k)], ms if q.random() < .1 else c, PLAIN, None, Vector((0, 1, 0)))
    poly([(math.sin(i / 14 * 2 * pi) * 1.7, .78, math.cos(i / 14 * 2 * pi) * 1.7) for i in range(14)], '#8c9c98', PLAIN, None, Vector((0, 1, 0)))
    lat([(.75, .72, .72), (.95, .6, .6), (1.35, .55, .55), (1.45, .78, .78), (1.62, .78, .78)], st, PLAIN, 6); poly([(math.sin(i / 6 * 2 * pi) * .55, 1.64, math.cos(i / 6 * 2 * pi) * .55) for i in range(6)], '#3fc8dc', GLOW, None, Vector((0, 1, 0)))
    for i in range(6):
        a = i / 6 * 2 * pi + pi / 6; x, z = math.sin(a) * 2.75, math.cos(a) * 2.75; box(x, .92, z, .85, .3, .85, st, PLAIN, .05, along=None) ; h = 4.3 if z < 1 else (4.3 if x < 0 else 2.3)
        for k in range(4 if h > 3 else 2): y = 1.05 + k * .75; lat([(y, .33, .33), (y + .7, .31, .31)], mixc(st, sd, q.random() * .7), PLAIN, 9, x, z)
        if h > 3: lat([(4.0, .3, .3), (4.2, .42, .42)], st, PLAIN, 9, x, z); box(x, 4.32, z, .95, .22, .95, st, PLAIN, .04)
    n = 24 # bjälklaget och kupolen, öppna framåt höger
    for i in range(n):
        a, b = [k / n * 2 * pi + pi / 6 for k in (i + .02, i + .98)]; m = (a + b) / 2; dz, dx = math.cos(m), math.sin(m)
        if dz > .35 and dx > -.45: continue
        c = mixc(st, sd, q.random() * .6)
        def quad(r0, y0, r1, y1, col, s=1, lay=PLAIN): p = [(math.sin(a) * r0, y0, math.cos(a) * r0), (math.sin(b) * r0, y0, math.cos(b) * r0), (math.sin(b) * r1, y1, math.cos(b) * r1), (math.sin(a) * r1, y1, math.cos(a) * r1)]; u = Vector((dx * (y1 - y0), r0 - r1, dz * (y1 - y0))).normalized(); poly(p, col, lay, None, u * s)
        quad(3.2, 4.4, 3.2, 5.05, c); quad(3.35, 5.05, 3.35, 5.25, st); quad(3.2, 5.05, 3.35, 5.05, sd, 1); quad(2.4, 4.4, 2.4, 5.2, mixc(sd, '#2a8a94', .35), -1); quad(3.2, 4.4, 2.4, 4.4, sd, -1); quad(3.35, 5.25, 2.4, 5.25, st, 1); beam((math.sin(m) * 3.22, 4.62, math.cos(m) * 3.22), (math.sin(m + .04) * 3.22, 4.88, math.cos(m + .04) * 3.22), .06, .04, '#47c6d8', 0, GLOW)
        if dz < .1:
            rows = 4 if dz < -.35 else 2 if i % 2 else 1
            for k in range(rows): t0, t1 = k * .3, (k + 1) * .3 - .02; quad(3.1 * math.cos(t0), 5.2 + 2.0 * math.sin(t0), 3.1 * math.cos(t1), 5.2 + 2.0 * math.sin(t1), ms if q.random() < .2 else mixc(st, sd, q.random()), 1); quad(2.8 * math.cos(t0), 5.2 + 1.8 * math.sin(t0), 2.8 * math.cos(t1), 5.2 + 1.8 * math.sin(t1), mixc(sd, '#2a8a94', .4), -1)
    for i, (x, z) in enumerate(((2.9, 3.2), (3.8, 2.2), (2.3, 4.0), (-3.6, 3.0), (4.1, 1.0))): hull((x, .2, z), .5 - i * .05, st, 60 + i, 11)
    for x, z in ((-1.6, 2.2), (-1.9, 1.7), (1.9, 1.6)): lat([(.78, .11, .11), (1.15, .1, .1)], '#e6dcc0', PLAIN, 6, x, z); ell((x, 1.27, z), (.055, .12, .055), '#ffb43a', GLOW, 5, 3)
    [M.tuft(x, z, .9, i, -.1) for i, (x, z) in enumerate(((-4.1, 1.2), (3.6, -2.3), (-2.9, -3.2), (.8, 4.3)))]
def egg(): # drakägg: överlappande spetsiga fjäll, färgas i spelet
    w = lambda t: math.sin(t) * (1 + .13 * math.cos(t)) * .97; lat([(-math.cos(k / 9 * pi) * .95, max(.01, w(k / 9 * pi) * .945), max(.01, w(k / 9 * pi) * .945)) for k in range(10)], '#a8a39d', PLAIN, 16); q = random.Random(4); R = 10
    for r in range(R):
        t = .26 + r / (R - 1) * 2.55; n = max(5, round(13 * math.sin(t)))
        for i in range(n):
            a = (i + (r % 2) * .5) / n * 2 * pi; d = Vector((math.sin(a), 0, math.cos(a))); p = d * w(t) * .93 + Vector((0, -math.cos(t) * .95, 0)); up = Vector((d.x * math.cos(t), math.sin(t), d.z * math.cos(t))); out = Vector((d.x * math.sin(t), -math.cos(t), d.z * math.sin(t)))
            X = up.cross(out).normalized(); wd = w(t) * pi / n * 1.62; l = .33; k = .78 + q.random() * .22; T_, B_, L_, R_ = p + up * l * 1.15 - out * .5 * l * l + out * .03, p - up * l * .8 - out * .5 * l * l, p + X * wd, p - X * wd; C = p + out * .1 + up * .04
            for (u, v), g in (((B_, L_), .84), ((L_, T_), 1), ((T_, R_), .9), ((R_, B_), .74)): m = (v - u).cross(C - u); m = m if m.dot(out) > 0 else -m; poly([u, v, C], [k * g] * 3, PLAIN, None, (m.normalized() + out * .4).normalized())
def bridge():
    wd, wl, st = '#7a5334', '#8d6440', '#8b8d88'; Y = lambda z: .12 + .42 * (1 - (z / 6.8) ** 2)
    for i in range(20): z = (i - 9.5) * .7; box(0, Y(z), z, 6.7, .18, .64, wl if i % 3 else wd, WOOD, .03, jit=.02, tx=1)
    for s in (1, -1):
        for a, b in zip(range(-6, 6, 3), range(-3, 9, 3)): beam((s * 3.35, Y(a) - .2, a), (s * 3.35, Y(b) - .2, b), .32, .3, wd); beam((s * 3.4, Y(a) + 1.3, a), (s * 3.4, Y(b) + 1.3, b), .22, .22, wl); beam((s * 3.4, Y(a) + .75, a), (s * 3.4, Y(b) + .75, b), .13, .13, wd); beam((s * 3.4, Y(a) + .15, a), (s * 3.4, Y(b) + 1.2, b), .12, .12, wd)
        for z in (-6, -3, 0, 3, 6): beam((s * 3.4, Y(z) - .5, z), (s * 3.4, Y(z) + 1.62, z), .34, .34, wd); box(s * 3.4, Y(z) + 1.66, z, .42, .12, .42, wl, PLAIN, .03); box(s * 3.6, Y(z) + .1, z, .1, .5, .3, '#4a4644', PLAIN, .02)
        for z in (-2.6, 2.6): box(s * 2.6, -1.9, z, 1.3, 2.6, 1.3, st, STONE, .08, uvs=2.4); beam((s * 2.6, -.6, z), (s * 3.2, .1, z * .5), .22, .22, wd); beam((s * 2.6, -.6, z), (s * 3.2, .1, z * 1.6), .22, .22, wd)
        for z in (-1, 1): box(s * 3.75, .1, z * 7.0, 1.0, 1.7, 1.5, st, STONE, .08, uvs=2.4); box(s * 3.75, 1.02, z * 7.0, 1.15, .22, 1.65, '#a3a49e', PLAIN, .05); M.tuft(s * 4.5, z * 6.6, .7, int(s + z * 2) + 5, 0)
def rockball(): # rund sprucken sten: oregelbundna block (voronoi på en boll) med smala skarvar
    q = random.Random(8); D = []
    while len(D) < 15:
        v = Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1))).normalized()
        if all((v - w).length > .42 for w in D): D.append(v)
    ell((0, 0, 0), (1.09, 1.06, 1.09), '#565450', PLAIN, 12, 8)
    for i, d in enumerate(D):
        u = d.orthogonal().normalized(); v = d.cross(u); o = []; H_ = 1.17 + q.random() * .09
        for k in range(28): # sprängs utåt tills en granne ligger närmare
            a = k / 28 * 2 * pi; w = u * math.cos(a) + v * math.sin(a); t = 1.15
            while t > .05 and any((d * math.cos(t) + w * math.sin(t) - x).length < (d * math.cos(t) + w * math.sin(t) - d).length + .035 for x in D if x is not d): t -= .03
            o.append(d * math.cos(t) + w * math.sin(t))
        keep = [k for k in range(28) if (o[k] - o[k - 1]).normalized().dot((o[(k + 1) % 28] - o[k]).normalized()) < .93]; o = [o[k] for k in keep] if len(keep) > 3 else o[::4]
        c = mixc('#8f8d84', '#716f68', q.random()); c = mixc(c, '#7c7a4e', .7) if i in (3, 9) else c; m = len(o); e = [(p.lerp(d, .16)).normalized() * H_ * (1 - .03 * (p - d).length) for p in o]; top = d * (H_ + .05)
        for k in range(m): p, r, g, f = o[k] * 1.04, o[(k + 1) % m] * 1.04, e[(k + 1) % m], e[k]; n = (g - f).cross(top - f); n = n if n.dot(d) > 0 else -n; poly([f, g, top], mixc(c, '#ffffff', .06 * (k % 3)), PLAIN, None, n.normalized()); poly([p, r, g, f], [w * .8 for w in c], PLAIN, None, ((p + r) / 2 - d * .6).normalized())
    for i, p in enumerate(M.P): M.P[i] = p * .82
# ---- hus för snö och öken ----
def snowy(f): # samma hus med tjockt snötak, istappar och timmerväggar
    g0 = M.gable; roof = []; q = random.Random(6)
    def gable(x, y, z, W, D, h, rows=5, lay=None, col=None, over=.45, ry=0, team=0, thick=.16, ridge='#6b4a30', sag=0):
        g0(x, y, z, W, D, h, rows, THATCH, '#6b5138', over, ry, team, thick, ridge, sag); b = len(M.P)
        with at(x, y, z, ry):
            L = D / 2 + over + .12; E = W / 2 + over + .1; dy = over * h / (W / 2); n = 7
            for s in (1, -1):
                pr = [(0, h + .52), (s * E * .35, h * .66 + .5), (s * E * .75, h * .3 + .3 - dy * .2), (s * (E + .06), -dy + .16), (s * (E - .05), -dy - .1)]; nm = [Vector((0, 1, 0)), Vector((s * .5, .8, 0)), Vector((s * .55, .8, 0)), Vector((s * .9, .3, 0)), Vector((s * .5, -.8, 0))]
                J = [[(px, py + .06 * math.sin(k * 2.1 + i * 1.7), -L + 2 * L * k / n) for k in range(n + 1)] for i, (px, py) in enumerate(pr)]
                for i in range(4):
                    for k in range(n): a = [J[i][k], J[i][k + 1], J[i + 1][k + 1], J[i + 1][k]]; m = ((nm[i] + nm[i + 1]) / 2).normalized(); poly(a, mixc('#eef4f8', '#d3e2ec', q.random() * .5 + .3 * (i > 2)), PLAIN, None, m)
                for i, k, k2 in ((2, 2, 4), (2, 5, 6)): # snön har glidit av: bara takspån syns
                    if k >= n: continue
                    m = ((nm[i] + nm[i + 1]) / 2).normalized(); A, B = [Vector(J[i][k]).lerp(Vector(J[i + 1][k]), t) for t in (.25, .95)], [Vector(J[i][min(k2, n)]).lerp(Vector(J[i + 1][min(k2, n)]), t) for t in (.1, .8)]
                    for r in range(3): u, v = r / 3, (r + 1) / 3; poly([A[0].lerp(A[1], u) + m * .03, B[0].lerp(B[1], u) + m * .03, B[0].lerp(B[1], v) + m * .09, A[0].lerp(A[1], v) + m * .09], mixc('#5a4030', '#443022', r % 2 * .6 + .3 * q.random()), PLAIN, None, m)
                for e in (0, n): poly([J[i][e] for i in range(5)] + [(0, h + .05, J[0][e][2])], '#c6d8e4', PLAIN, None, Vector((0, 0, 1 if e else -1)))
                for k in range(int(L * 3.2)): zz = -L + .2 + k * 2 * L / int(L * 3.2); spike((s * E, -dy - .02, zz), (0, -1, 0), .3 + q.random() * .55, .075, '#bfe0f0', 4)
        roof.append((b, len(M.P)))
    M.gable = gable
    try: f()
    finally: M.gable = g0
    keep = set(); [keep.update(range(a, b)) for a, b in roof]
    for i, c in enumerate(M.K):
        if M.L[i] % 20 == TILES and i not in keep and M.N[i].y > .25: M.K[i] = mixc('#eef4f8', '#d3e2ec', (i // 4 % 3) / 3); M.L[i] = PLAIN; continue
        if i not in keep and M.L[i] % 20 == PLAIN and c[0] > .72 and c[1] > .68 and c[2] > .55 and abs(M.N[i].y) < .5: M.K[i] = mixc('#74543a', '#5e432e', (i // 4 % 5) / 5); M.L[i] = WOOD
    N_ = 22; ri = [[(math.sin(i / N_ * 2 * pi) * (r + .5 * math.sin(i * 1.9) * r / 4), y, math.cos(i / N_ * 2 * pi) * (r * 1.1 + .5 * math.sin(i * 2.7) * r / 4)) for i in range(N_)] for r, y in ((2.2, .2), (3.3, .22), (4.2, -.15))]
    for a, b in zip(ri, ri[1:]):
        for i in range(N_): j = (i + 1) % N_; poly([a[i], b[i], b[j], a[j]], mixc('#eef4f8', '#d6e4ed', q.random() * .5), PLAIN, None, Vector((0, 1, 0)))
AD, ADD = '#d0a468', '#b58850'
def adobe(x, z, W, D, h, y=0, beams=True): # lerhus med platt tak och ojämn kant
    box(x, y + h / 2, z, W, h, D, AD, PLAIN, .12, cell=1.1, jit=.03); poly([(x - W / 2 + .2, y + h + .02, z + D / 2 - .2), (x + W / 2 - .2, y + h + .02, z + D / 2 - .2), (x + W / 2 - .2, y + h + .02, z - D / 2 + .2), (x - W / 2 + .2, y + h + .02, z - D / 2 + .2)], '#c49a62', PLAIN, None, Vector((0, 1, 0)))
    for s in (1, -1): box(x, y + h + .2, z + s * (D / 2 - .12), W, .45, .26, AD, PLAIN, .1, cell=.9, jit=.05); box(x + s * (W / 2 - .12), y + h + .2, z, .26, .45, D, AD, PLAIN, .1, cell=.9, jit=.05)
    if beams:
        for i in range(max(3, int(W / .8))): n = max(3, int(W / .8)); q = x - W / 2 + W * (i + .5) / n; beam((q, y + h - .35, z - D / 2 - .32), (q, y + h - .35, z + D / 2 + .32), .17, None, '#6b4a30', 0, PLAIN)
def awning(p, col='#cdbd98'): # segelduk mellan fyra punkter, buktar ner
    a, b, c, d = map(Vector, p); rows = [[a.lerp(b, i / 4).lerp(d.lerp(c, i / 4), j / 3) - Vector((0, .28 * math.sin(i / 4 * pi) * math.sin(j / 3 * pi), 0)) for i in range(5)] for j in range(4)]; sheet(rows, col, mixc(col, '#8a7a5a', .5))
def pot(x, z, k=1, c='#a85a34'): lat([(0, .14 * k, .14 * k), (.25 * k, .25 * k, .25 * k), (.5 * k, .15 * k, .15 * k), (.62 * k, .18 * k, .18 * k)], c, PLAIN, 8, x, z)
def ladder(a, b): a, b = Vector(a), Vector(b); X = (b - a).cross(Vector((0, 0, 1))); X = Vector((.25, 0, 0)) if abs((b - a).x) < .3 else Vector((0, 0, .25)); [beam(a + X * s, b + X * s, .08, None, '#6b4a30', 0, PLAIN) for s in (1, -1)]; [beam(a.lerp(b, i / 6) - X, a.lerp(b, i / 6) + X, .06, None, '#7d5a3a', 0, PLAIN) for i in range(1, 6)]
def adoor(x, z, ry=0, y=0):
    with at(x, y, z, ry): box(0, .75, 0, .85, 1.5, .1, '#6b4a30', WOOD, .02); box(0, 1.58, .03, 1.15, .18, .18, '#53371f', PLAIN, .03); box(0, .06, .2, 1.0, .12, .4, '#a59478', PLAIN, .03)
def awin(x, y, z, ry=0):
    with at(x, y, z, ry): box(0, 0, 0, .5, .55, .08, '#2a1c14', PLAIN, 0); box(0, .33, .03, .72, .12, .12, '#6b4a30', PLAIN, .02); [box(s * .38, 0, .06, .26, .55, .06, '#7d5a3a', PLAIN, .02) for s in (1, -1)]
def dcottage():
    adobe(-.3, 0, 3.3, 3.5, 2.8); adobe(1.95, -.3, 1.5, 2.3, 1.7, 0, False); adoor(.1, 1.8); awin(1.0, 1.5, 1.78); awin(-1.97, 1.5, .2, -pi / 2); awin(-1.1, 1.5, 1.78)
    awning(((-.65, 2.15, 1.8), (.85, 2.15, 1.8), (.85, 1.75, 2.9), (-.65, 1.75, 2.9))); [beam((x, 1.9, 1.8), (x, 1.75, 2.9), .07, None, '#6b4a30', 0, PLAIN) for x in (-.62, .82)]
    awning(((-1.95, 2.0, -1.3), (-1.95, 2.0, 1.4), (-3.6, 1.7, 1.4), (-3.6, 1.7, -1.3))); [beam((-3.55, 0, z), (-3.55, 1.9, z), .11, None, '#6b4a30', 0, PLAIN) for z in (-1.25, 1.35)]
    awning(((1.3, 1.9, .9), (2.8, 1.9, .9), (2.9, 1.6, 2.4), (1.4, 1.6, 2.4)), '#a87c52'); [beam((x, 0, 2.35), (x, 1.75, 2.35), .1, None, '#6b4a30', 0, PLAIN) for x in (1.45, 2.85)]; ell((2.2, .3, 1.4), (.55, .75, .5), '#c08a58', PLAIN, 9, 5); ell((2.2, .4, 1.8), (.2, .22, .14), '#2a1610', PLAIN, 7, 4)
    ladder((2.0, 1.7, -1.2), (1.4, 3.4, -1.2)); pot(-1.3, 2.3, 1.2); pot(-.85, 2.55, .85, '#c9a56c'); pot(-1.7, 2.1, .9, '#b9824e'); pot(-2.6, .6, 1.0, '#6e4a34'); pot(-2.8, -.3, .9, '#8a5236'); M.crate(1.0, 2.4, .6); M.pennant(-.3, 3.1, 1.5, 1.3, .8)
def dhouse():
    adobe(0, -.6, 3.0, 3.0, 4.3); adobe(-2.0, .2, 2.0, 2.6, 2.5); adobe(2.1, -.1, 1.9, 3.0, 2.3); adoor(.2, .93); awin(-.6, 3.3, .93); awin(.7, 3.3, .93); awin(-2.0, 1.4, 1.53); adoor(1.53, -.4, pi / 2, 2.3)
    for i in range(9): beam((-3.4 + i * .3, 1.95, 1.4), (-3.4 + i * .3, 1.85, 3.1), .1, None, '#7d5a3a', 0, PLAIN)
    [beam((x, 0, 3.0), (x, 1.9, 3.0), .13, None, '#6b4a30', 0, PLAIN) for x in (-3.35, -1.0)]; [beam((-3.4, y, 3.0), (-1.0, y, 3.0), .08, None, '#6b4a30', 0, PLAIN) for y in (.35, .7)]
    awning(((1.2, 2.0, 1.4), (3.0, 2.0, 1.4), (3.1, 1.6, 3.1), (1.4, 1.6, 3.1))); [beam((x, 0, 3.05), (x, 1.75, 3.05), .1, None, '#6b4a30', 0, PLAIN) for x in (1.45, 3.05)]; awning(((1.6, 3.9, -1.2), (1.6, 3.9, .2), (2.9, 3.5, .2), (2.9, 3.5, -1.2)), '#a87c52'); [beam((2.88, 2.3, z), (2.88, 3.6, z), .08, None, '#6b4a30', 0, PLAIN) for z in (-1.15, .15)]
    ell((-.85, .35, 1.45), (.45, .7, .45), '#c08a58', PLAIN, 9, 5); lat([(.9, .22, .22), (1.35, .13, .13)], '#c08a58', PLAIN, 8, -.85, 1.45); ell((-.85, .4, 1.82), (.18, .2, .12), '#2a1610', PLAIN, 7, 4); ladder((1.15, 0, 1.75), (1.15, 2.8, 1.35)); ladder((1.65, 2.3, -.9), (1.45, 4.7, -.9)); pot(-.3, 1.7, 1); pot(1.9, 1.9, .9, '#c9a56c'); M.crate(.6, 2.2, .6)
    for i in range(12): a = Vector((.2 + i * .25, 0, 3.7)); beam(a, a + Vector((0, .75 + .1 * (i % 2), 0)), .08, None, '#6b4a30', 0, PLAIN)
    [beam((.1, y, 3.7), (3.1, y, 3.7), .06, None, '#7d5a3a', 0, PLAIN) for y in (.25, .55)]; M.pennant(0, 4.6, .8, 1.4, .85)
def rdhouse(W, D, h, seed):
    for i, (w, r, a, b) in enumerate(((W, 0, h * .9, h * .4), (D, pi / 2, h * .4, h * .25), (W, pi, h, h * .8), (D, -pi / 2, h * .9, h * .5))):
        with at(ry=r):
            with at(0, 0, (D if i % 2 == 0 else W) / 2 - .16): M.rwall(w, a, b, .34, '#b48a58', '#c49a62', seed + i, .5, None)
    for i in range(5): beam((-W / 2 + i * W / 5, h * .8 - i * .3, -D / 2), (-W / 2 + i * W / 5 + .3, .2, D * .3), .16, None, '#33241a', 0, PLAIN)
    M.ember(W * .4, 10, seed); M.rubble(W * .55, W * .9 + .4, 14, '#b48a58', seed, 5, .6); pot(W / 2 + .5, .8, .9)
# ---- djur ----
def beastlegs(col, dk, zf, zb, x, h, r, hoof, paw=0):
    for sx, z, k in ((x, zf, 1), (-x, zf, -1), (x, zb, -1), (-x, zb, 1)):
        with limb(k, h, z): b = 1 if z < 0 else 0; kn = Vector((sx, h * .48, z - .1 * b + .04 * (1 - b))); seg((sx * .85, h + .14, z), kn, r * 2.1, r, col, n=7); seg(kn, (sx, .12, z + .02), r * .95, r * .7, dk, n=6); lat([(0, r * (1.15 + paw * .5), r * (1.6 + paw * .7), 0, r * (.5 + paw * .5)), (.12, r * (.85 + paw * .3), r * (1.0 + paw * .3), 0, r * paw * .3)], hoof, PLAIN, 6, sx, z + .02); [spike((sx + o, .04, z + r * 3), (0, -.2, 1), .08, .025, '#2a2422', 3) for o in ((-.06, 0, .06) if paw else ())]
def deer():
    c, d, w = '#985a2e', '#6f4122', '#e3d3b6'; s = Sculpt(); s.tube([(0, 1.35, -.75, .36), (0, 1.3, -.2, .36), (0, 1.34, .4, .38)]); s.tube([(0, 1.45, .5, .32), (0, 1.85, .85, .2), (0, 2.15, 1.0, .17)]); s.blob((.22, 1.2, -.75), (.2, .34, .28), both=True); s.blob((.2, 1.15, .45), (.17, .3, .22), both=True)
    s.blob((0, 2.3, 1.08), (.17, .18, .2)); s.tube([(0, 2.26, 1.2, .14), (0, 2.14, 1.48, .09)]); mold(s, .06, 620, lambda q, n: w if (n.y < -.55 and q.y < 1.25) or (n.z > .5 and 1.5 < q.y < 2.05) or (q.z > 1.3 and n.y < -.2) else mixc(c, d, .5 * (n.y > .5) + .3 * rnd.random()), soft=.45)
    beastlegs(c, d, .48, -.8, .2, 1.1, .075, '#2a1c16'); ell((0, 2.16, 1.53), (.075, .06, .07), '#1c1210', PLAIN, 6, 4); ell((0, 1.48, -1.04), (.09, .16, .1), w, PLAIN, 6, 4); kite((0, 1.55, -1.03), (0, -.8, -.4), .35, .12, (0, .5, -1), w, .05)
    for q in (1, -1):
        ell((q * .135, 2.33, 1.2), (.035, .045, .045), '#120c0a', PLAIN, 5, 4); kite((q * .13, 2.42, 1.0), (q * 1, .35, -.15), .42, .13, (0, .3, 1), c, .04, d); [ell((q * .37, 1.5 - .16 * (i % 2), .3 - i * .22), (.035, .035, .05), w, PLAIN, 5, 3) for i in range(5)]; b = '#c9ab7a'
        tube([(q * .08, 2.45, 1.02), (q * .25, 2.7, .9), (q * .55, 2.95, .85), (q * .65, 3.3, .95), (q * .5, 3.6, 1.1)], .05, .012, b, PLAIN, 5); [tube([a, Vector(a) + Vector(v) * .5 + Vector((0, .04, 0)), Vector(a) + Vector(v)], .035, .008, b, PLAIN, 4) for a, v in (((q * .22, 2.65, .92), (-q * .02, .3, .22)), ((q * .5, 2.9, .85), (q * .02, .45, .1)), ((q * .63, 3.15, .9), (q * .3, .28, -.02)))]
def wolf():
    c, d, l = '#6b6d70', '#3c3e43', '#c0b7a8'; s = Sculpt(); s.tube([(0, 1.12, -.8, .28), (0, 1.12, -.2, .31), (0, 1.18, .4, .38)]); s.blob((0, 1.25, .55), (.38, .42, .36)); s.tube([(0, 1.4, .7, .33), (0, 1.55, 1.0, .25)]); s.blob((0, 1.64, 1.1), (.31, .28, .27)); s.blob((0, 1.42, .72), (.44, .44, .3)); s.tube([(0, 1.56, 1.25, .18), (0, 1.5, 1.56, .13)]); s.blob((.2, 1.0, -.78), (.16, .3, .24), both=True); s.tube([(0, 1.2, -1.05, .11), (0, .98, -1.4, .21), (0, .7, -1.68, .18), (0, .5, -1.9, .05)])
    mold(s, .06, 640, lambda q, n: l if (n.y < -.4 and q.z > -1) or (q.z > 1.28 and n.y < .5) or (n.z > .55 and q.y < 1.4) else mixc(d, c, .4 * rnd.random()) if n.y > .55 or q.z < -1.6 else mixc(c, l, .25 * rnd.random()), soft=.35)
    for r in range(3):
        for i in range(8): a = (i - 3.5) * .5; kite((math.sin(a) * .4, 1.38 + math.cos(a) * .36, .9 - r * .3), (math.sin(a) * .5, -.35 + .3 * math.cos(a), -1), .46, .15, (math.sin(a), math.cos(a), .2), (c, d, l)[(i + r) % 3] if abs(a) < 1.4 else l, .05)
    beastlegs(l, l, .5, -.8, .2, 1.0, .085, '#a79c8b', 1.35); ell((0, 1.57, 1.655), (.08, .065, .06), '#120c0c', PLAIN, 6, 4)
    for q in (1, -1): ell((q * .15, 1.72, 1.32), (.045, .035, .04), '#e0a020', GLOW, 5, 3); spike((q * .18, 1.8, 1.02), (q * .25, 1, -.05), .36, .13, d, 4)
def crow():
    b, bl, bk = '#2b2d3a', '#3f4763', '#1b1c24'; s = Sculpt(); s.tube([(0, 0, -.35, .1), (0, .02, 0, .17), (0, .06, .28, .14)]); s.blob((0, .14, .46), (.15, .15, .16)); mold(s, .04, 150, lambda q, n: mixc(b, bl, rnd.random()), soft=.4); tube([(0, .14, .56), (0, .13, .7), (0, .05, .8)], .075, .01, '#4a4a50', PLAIN, 5); [ell((q * .09, .18, .53), (.02, .02, .02), '#0a0a0c', PLAIN, 4, 3) for q in (1, -1)]
    for i in range(5): a = (i - 2) * .16; kite((0, 0, -.38), (math.sin(a), 0, -1), .48, .07, (0, 1, 0), bk if i % 2 else b, .01)
    for q in (1, -1):
        with limb(3 * q, .08):
            [kite((q * (.1 + i * .1), .09, .16 - i * .012), (q * (.12 + i * .13), 0, -1 + i * .06), .56 + i * .04, .1, (0, 1, 0), (b, bl, bk)[i % 3], .01) for i in range(9)]; [kite((q * (.1 + i * .13), .115, .2), (q * .3, 0, -1), .26, .1, (0, 1, 0), bl, .012) for i in range(6)]
LORDS.update(deer=deer, wolf=wolf, crow=crow)
PROPS = dict(trove=trove, chest=chest, shrine=shrine, egg=egg, bridge=bridge, stone=rockball, scottage=lambda: snowy(M.cottage), shouse=lambda: snowy(M.house), smill=lambda: snowy(M.mill), dcottage=dcottage, dhouse=dhouse, rdcottage=lambda: rdhouse(3.3, 3.5, 2.6, 51), rdhouse=lambda: rdhouse(4.6, 3.4, 3.0, 57)); FLOAT = {'egg', 'bridge', 'stone', 'chest', 'scottage', 'shouse', 'smill', 'trove'}
