"""Îles, îles errantes, nuages et petits objets.
blender -b -t 1 -P art/iles.py -- <dossier> <nom>...   (noms : i<émotion 0-9><stade 1-3>, v0 v1 v2, t0..t4, c0 c1 c2, plank, bird, leaf)"""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = sys.argv[sys.argv.index("--") + 1:]; OUT, NAMES = A[0], A[1:]
RAD = {1: .92, 2: 1.14, 3: 1.36}


def ring(n, r, off=0): return [(math.cos(off + i * 6.283185 / n) * r, math.sin(off + i * 6.283185 / n) * r) for i in range(n)]


def colere(s, r):
    lava = mat((1, .25, .03), .4, 7, (1, .26, .03)); stone = mat((.10, .075, .08), .8, col2=(.20, .13, .12), bump=.8, bs=6); brick = mat((.42, .13, .08), .8, col2=(.30, .09, .06), bump=.5, bs=12); iron = mat((.16, .16, .19), .35, metal=.9)
    land(r, mat((.17, .10, .09), .9, col2=(.27, .14, .10), bump=.7, bs=7), stone, 3, 1.1)
    for i, (x, y) in enumerate(ring(5 + s, r * .98, .5)): tube([(x * .45, y * .45, .06), (x * .72 + .06, y * .72, .06), (x * .97, y * .97, .03), (x * .93, y * .93, -.22 - .12 * (i % 3))], .026 + .006 * s, lava)
    h = .55 + .22 * s; cyl(-.12, .22, .02, .34 + .04 * s, h * .62, brick, .26, 10, sm=False); cyl(-.12, .22, h * .6, .17, h * .75, brick, .13, 10, sm=False); prim("torus", (-.12, .22, h * 1.35), 1, iron, major_radius=.14, minor_radius=.035); cyl(-.12, .22, h * 1.33, .11, .03, lava)
    box(-.12, -.10, .06, .26, .12, .24, lava, bev=.03); prim("torus", (-.12, -.14, .18), (1, 1, 1.1), iron, (90, 0, 0), major_radius=.16, minor_radius=.03); point((-.12, -.5, .3), (1, .35, .08), 12)
    box(.42, -.32, .03, .16, .16, .16, wood()); box(.42, -.32, .19, .34, .14, .09, iron, 12); cyl(.60, -.29, .20, .06, .02, iron, 0, 12, (0, 90, 12))
    if s > 1: cyl(.48, .34, .02, .22, .5, brick, .18, 10, sm=False); cyl(.48, .34, .5, .12, .45, brick, .1, 10, sm=False); cyl(.48, .34, .93, .08, .03, lava); [rock(x, y, .06, .13, stone, i) for i, (x, y) in enumerate(ring(5, r * .82, .3))]
    if s > 2: cyl(-.72, .10, .02, .22, .75, brick, .17, 10, sm=False); cyl(-.72, .10, .75, .11, .4, brick, .09, 10, sm=False); cyl(-.72, .10, 1.14, .07, .03, lava); tube([(-.35, -.55, .07), (0, -.75, .07), (.35, -.8, .07), (.5, -1.1, .05), (.5, -1.25, -.4)], .06, lava)


def willow(x, y, h, s, q):
    tr, lf = mat((.20, .15, .14), .8), mat((.16, .40, .42), .8, col2=(.24, .52, .50)); top = (x + .06, y, h)
    tube([(x, y, 0), (x - .05, y, h * .4), (x + .02, y, h * .75), top], .06 * s, tr, lambda t: 1.2 - .7 * t); ball(top[0], top[1], h + .03, .20 * s, lf)
    for i in range(22):
        a = i * 2.4; d = .17 + .22 * (i % 5) / 5; l = h * q.uniform(.45, .85); c, z = math.cos(a), math.sin(a); tube([(top[0], y, h + .10 * s), (top[0] + c * d * .7 * s, y + z * d * .7 * s, h + .12 * s), (top[0] + c * d * s, y + z * d * s, h - .1), (top[0] + c * d * 1.08 * s, y + z * d * 1.08 * s, h - l)], .034 * s, lf, lambda t: 1.1 - .7 * t)


def tristesse(s, r):
    q = random.Random(4); slate = mat((.20, .27, .36), .7, col2=(.30, .38, .47), bump=.6, bs=5); water = mat((.03, .24, .46), .06, col2=(.05, .34, .56), sc=1.2, coat=1)
    land(r, mat((.20, .38, .40), .95, col2=(.26, .47, .44), bump=.9, bs=16), slate, 8, 1.0)
    pr = r * .56; cyl(.12, -.18, .015, pr, .05, water, n=48)
    for i, (x, y) in enumerate(ring(15, pr * 1.04)): rock(x + .12, y - .18, .04, .085 + .03 * (i % 3), slate, i, .7)
    willow(-.42, .30, .78 + .16 * s, .85 + .15 * s, q)
    fall = mat((.45, .72, .9), .15, .15); tube([(.12 + pr * .5, -.18 - pr * .75, .06), (.12 + pr * .62, -.18 - pr * 1.05, .045), (.12 + pr * .68, -.18 - pr * 1.25, .03)], .05, water)
    if s > 1: willow(.62, .46, .75, .8, q)
    fl = mat((.42, .46, .95), .7, .15)
    for i in range(4 + 9 * (s - 1)): a, d = q.uniform(0, 6.28), r * q.uniform(.7, .92); x, y = math.cos(a) * d, math.sin(a) * d; cyl(x, y, .02, .010, .13, slate); ball(x, y, .17, .042, fl, 2)
    if s > 2: cyl(.12, -.10, .04, .10, .22, slate, .07); cyl(.12, -.10, .25, .24, .05, slate, .27); cyl(.12, -.10, .295, .24, .02, water); cyl(.12, -.10, .3, .05, .2, slate); cyl(.12, -.10, .48, .14, .04, slate, .16); ball(.12, -.10, .55, .07, mat((.6, .85, 1), .1, .3))


def peur(s, r):
    rockm = mat((.17, .13, .27), .8, col2=(.26, .20, .40), bump=.6, bs=5); pn = mat((.10, .12, .26), .9, col2=(.15, .18, .34)); tr = mat((.12, .08, .1)); white = mat((.86, .82, .90), .6); vio = mat((.32, .18, .52), .6); q = random.Random(9)
    land(r, mat((.20, .19, .36), .95, col2=(.27, .25, .46), bump=.8, bs=12), rockm, 5, 1.35)
    for i, (x, y) in enumerate(ring(4 + s, r * .55, .9)): cyl(x, y, -r * .75, .10, .7, rockm, .0, 6, (180, 0, 0), False)
    rock(.18, .12, .08, .34 + .05 * s, rockm, 3, .8); z, h = .22 + .04 * s, .62 + .28 * s
    for i in range(5): cyl(.18, .12, z + h * i / 5, .17 - .012 * i, h / 5, white if i % 2 == 0 else vio, .17 - .012 * (i + 1), 24)
    cyl(.18, .12, z + h, .17, .035, vio); cyl(.18, .12, z + h + .03, .085, .16, mat((1, .85, .45), .3, 9, (1, .80, .38))); cyl(.18, .12, z + h + .19, .15, .15, vio, 0, 16); point((.18, -.2, z + h + .1), (1, .8, .4), 6)
    for i in range(5 + 4 * s): a, d = i * 2.4 + 2.2, r * (.62 + .24 * (i % 3) / 2); x, y = math.cos(a) * d, math.sin(a) * d; (x - .18) ** 2 + (y - .12) ** 2 > .12 and not (y < -.3 and abs(x - .1) < .25) and pine(x, y, .02, q.uniform(.34, .52) + .05 * s, pn, tr)
    for i in range(7): tube([(-.05 + .1 * i - .25, -r * .78 + .03 * abs(i - 3), .02), (-.05 + .1 * i - .25, -r * .78 + .03 * abs(i - 3), .16)], .014, white)


def joie(s, r):
    yel, wh, red, gold, pk = mat((.98, .66, .06), .55), mat((.97, .93, .84), .6), mat((.92, .28, .20), .55), mat((.95, .68, .2), .3, metal=.7), mat((.96, .50, .58), .6); q = random.Random(2)
    land(r, mat((.50, .70, .16), .95, col2=(.64, .80, .22), bump=.8, bs=18), mat((.80, .56, .30), .85, col2=(.90, .68, .40), bump=.5, bs=5), 12, .95)
    k = .78 + .13 * s; cyl(0, .08, .03, .56 * k, .09, wh, n=40); cyl(0, .08, .12, .53 * k, .03, red, n=40); cyl(0, .08, .1, .09, .7 * k, gold)
    H, n, rr = .12 + .62 * k, 16, .64 * k; v = [(0, .08, H + .36 * k)] + [(math.cos(i * 6.283 / n) * rr, .08 + math.sin(i * 6.283 / n) * rr, H) for i in range(n)]
    for c, m in ((0, yel), (1, wh)): mesh(v, [(0, 1 + i, 1 + (i + 1) % n) for i in range(c, n, 2)], m, False)
    for i, (x, y) in enumerate(ring(n, rr)): prim("uv_sphere", (x, y + .08, H - .02), (.075, .075, .07), (yel, red)[i % 2])
    ball(0, .08, H + .4 * k, .06, gold)
    for i, (x, y) in enumerate(ring(6, .40 * k, .35)):
        z = .30 + .07 * (i % 2); tube([(x, y + .08, .14), (x, y + .08, H)], .014, gold); m = (pk, wh, mat((.30, .62, .85), .6))[i % 3]; a = i * 60 + 110; prim("uv_sphere", (x, y + .08, z), (.115, .055, .06), m, (0, 0, a)); c, d = math.cos(R(a)), math.sin(R(a)); prim("uv_sphere", (x + c * .11, y + .08 + d * .11, z + .08), (.055, .03, .045), m, (0, 30, a)); [tube([(x + c * t, y + .08 + d * t, z - .02), (x + c * t * 1.3, y + .08 + d * t * 1.3, z - .13)], .015, m) for t in (-.07, .07)]
    for i in range(8 * s): a, d = q.uniform(0, 6.28), r * q.uniform(.76, .94); ball(math.cos(a) * d, math.sin(a) * d, .06, .034, (red, wh, pk, yel)[i % 4], 2)
    if s > 1:
        P = [(x, y) for x, y in ring(5, r * .86, .95)]; cs = (red, yel, pk, wh)
        for i, (x, y) in enumerate(P): cyl(x, y, 0, .02, .55, wh); X, Y = P[(i + 1) % 5]; pts = [(x + (X - x) * t / 8, y + (Y - y) * t / 8, .54 - .16 * math.sin(t / 8 * 3.1416)) for t in range(9)]; tube(pts, .006, wh); [mesh([(a[0], a[1], a[2]), (b[0], b[1], b[2]), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2] - .11)], [(0, 1, 2)], cs[j % 4], False) for j, (a, b) in enumerate(zip(pts, pts[1:])) if j % 2 == 0]
    if s > 2: [(tube([(x, y, .1), (x * 1.04, y * 1.04, .85 + .12 * i)], .007, wh), prim("uv_sphere", (x * 1.04, y * 1.04, .96 + .12 * i), (.10, .10, .125), m)) for i, (x, y, m) in enumerate(((-.95, .3, red), (-1.02, .05, yel), (-.85, .5, pk)))]; box(.86, .2, .03, .3, .24, .3, red, 20); roof(.86, .2, .33, .4, .34, .16, wh, 20)


def courage(s, r):
    wd, dk, red, gold, st = wood((.52, .25, .12), (.40, .17, .08)), wood((.28, .13, .07), (.22, .1, .05)), mat((.80, .10, .18), .6), mat((.95, .66, .2), .3, metal=.8), mat((.40, .30, .32), .8, col2=(.52, .40, .40), bump=.6, bs=5)
    land(r, mat((.55, .38, .34), .9, col2=(.66, .47, .40), bump=.8, bs=9), st, 21, 1.15); L = .75 + .2 * s; v, f = [], []; N, M = 18, 9
    for i in range(N + 1):
        t = i / N
        for j in range(M + 1): a = j / M * math.pi; w = .36 * (1 - t ** 2.2) + .01; v.append((-.55 + L * 1.35 * t, -math.cos(a) * w, .16 + .42 * t ** 1.6 + (1 - math.sin(a)) * (.30 + .14 * t)))
    for i in range(N):
        for j in range(M): a = i * (M + 1) + j; f.append((a, a + 1, a + M + 2, a + M + 1))
    o = mesh(v, f, wd); o.modifiers.new("s", "SOLIDIFY").thickness = .04
    for j in (0, M): tube([v[i * (M + 1) + j] for i in range(N + 1)], .032, gold)
    for j in (2, 3): tube([Vector(v[i * (M + 1) + j]) + Vector((0, -.015, 0)) for i in range(N + 1)], .010, dk)
    e = v[N * (M + 1)]; tube([(e[0] - .1, 0, e[2] - .05), (e[0] + .35, 0, e[2] + .22)], .035, wd, lambda t: 1.2 - .6 * t); ball(e[0] + .02, 0, e[2] - .06, .09, gold); mesh([(-.4, -.3, .44), (.35, -.26, .52), (.35, .26, .52), (-.4, .3, .44)], [(0, 1, 2, 3)], dk)
    h = .85 + .28 * s; tube([(-.1, 0, .3), (-.1, 0, h + .2)], .035, wd); K = 8; v = [(-.42 + .70 * j / K * (1 - .35 * i / K) + .06, -.05 - .16 * math.sin(i / K * 3.14) * math.sin(j / K * 3.14), .62 + (h - .55) * i / K) for i in range(K + 1) for j in range(K + 1)]; mesh(v, [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(K) for j in range(K)], red).modifiers.new("s", "SOLIDIFY").thickness = .015
    flag(-.1, 0, h + .1, .25, gold, wd, .22); [rock(x, y, .05, .17 + .03 * s, st, i, .8) for i, (x, y) in enumerate(ring(6 + s, r * .74, .2)) if abs(y) > .35]
    if s > 1: [flag(x, y, 0, .5, red, wd, .2) for x, y in ((-.8, -.45), (.45, -.85))]
    if s > 2: [(cyl(x, y, .02, .12, .1, st), cyl(x, y, .11, .06, .15, mat((1, .5, .1), .4, 6, (1, .45, .08)), 0, 10)) for x, y in ((-.95, .1), (-.3, -1.0), (.95, -.55))]


def franchise(s, r):
    w, w2, t = mat((.66, .70, .66), .7, col2=(.56, .66, .63), bump=.35, bs=8), mat((.48, .58, .57), .8, col2=(.64, .66, .62), bump=.6, bs=5), mat((.05, .50, .60), .08, .12, coat=1); st = mat((1, 1, 1), 1, .25)
    land(r, w, w2, 31, 1.0)
    for i, (x, y, q, z) in enumerate(((.0, .15, .52, 0), (.42, -.32, .30, 0), (-.42, -.38, .34, 0), (-.05, .22, .34, .16), (.72, .22, .22, 0), (-.80, .15, .24, 0), (.05, -.85, .26, 0))[:3 + 2 * s - (s == 3)]): cyl(x, y, z, q, .17, w, q * .92, 28); cyl(x, y, z + .165, q * .8, .02, t, n=28); prim("torus", (x, y, z + .17), 1, w, major_radius=q * .86, minor_radius=.04)
    if s == 1: cyl(-.05, .22, .1, .3, .16, w, .2)
    h = .5 + .28 * s; tube([(-.05, .22, .2), (-.05, .22, .2 + h * .5), (-.04, .22, .2 + h)], .08, mat((.72, .95, .97), .2, .35), lambda q: .8 + 1.1 * q ** 2); blob(-.03, .22, .25 + h, .24 + .05 * s, st, 3, 9, .7)
    for i in range(5 * s): a = i * 2.4; d = .2 + .05 * (i % 4); ball(-.05 + math.cos(a) * d, .22 + math.sin(a) * d, .35 + h * (.35 + .5 * ((i * 7) % 5) / 5), .028, mat((.7, .95, 1), .1, .3), 2)
    if s > 1: blob(.5, .1, .55 + h * .5, .13, st, 6, 5); [cyl(x, y, 0, .05, .35 + .1 * i, w2, .02, 7, sm=False) for i, (x, y) in enumerate(((.85, -.2), (.95, -.05), (-.9, -.25)))]
    if s > 2: tube([(-.8, .15, .15), (-.8, .15, .6)], .045, mat((.72, .95, .97), .2, .35), lambda q: .8 + q); blob(-.8, .15, .68, .15, st, 8, 6)


def audace(s, r):
    o, wh, bl, wd = mat((.95, .36, .08), .45, coat=.5), mat((.97, .92, .82), .6), mat((.10, .32, .55), .5), wood((.70, .46, .24), (.60, .38, .18))
    land(r, mat((.86, .60, .34), .9, col2=(.94, .72, .44), bump=.6, bs=12), mat((.62, .30, .16), .85, col2=(.76, .42, .22), bump=.6, bs=5), 41, 1.05); H, L, N = .62 + .24 * s, 1.0 + .22 * s, 16; v = []
    for i in range(N + 1): t = i / N; x = -L * .62 + L * 1.25 * t; z = .06 + H * (1 - t) ** 2.2 + .42 * max(0, t - .55) ** 1.6 * 1.6; v += [(x, -.24, z), (x, .24, z)]
    k = mesh(v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)], o); k.modifiers.new("s", "SOLIDIFY").thickness = .05
    for y in (-.24, .24): tube([(p[0], y, p[2] + .03) for p in v[::2]], .025, wh)
    tube([(p[0], 0, p[2] + .012) for p in v[::2]], .03, wh)
    for i in (0, 3, 6, 14, 16): [tube([(v[2 * i][0], y, 0), (v[2 * i][0], y, v[2 * i][2])], .02, wd) for y in (-.2, .2)]
    x0 = v[0][0]; box(x0 - .13, 0, .06 + H - .03, .3, .5, .05, wd); [tube([(x0 - .3 - .05, y, 0), (x0 - .22, y, H + .05)], .02, wd) for y in (-.12, .12)]; [tube([(x0 - .345 + .11 * i / 7, -.12, .08 + H * i / 7), (x0 - .345 + .11 * i / 7, .12, .08 + H * i / 7)], .014, wd) for i in range(7)]; flag(x0 - .2, .22, H + .05, .45, bl, wd, .26)
    e = v[-1]; [ball(e[0] + .14 * i, 0, e[2] + .16 * i - .03 * i * i, .035 + .008 * (3 - i), wh, 2) for i in range(1, 4)]
    if s > 1: tube([(.5, .7, 0), (.5, .7, .5)], .02, wd); prim("torus", (.5, .7, .72), 1, bl, (90, 0, 0), major_radius=.22, minor_radius=.045); tube([(-.3, -.75, 0), (-.1, -.7, .75), (.05, -.72, 1.05)], .006, wh); mesh([(.05, -.72, 1.32), (.22, -.74, 1.1), (.05, -.72, .86), (-.12, -.7, 1.1)], [(0, 1, 2, 3)], bl, False)
    if s > 2: cyl(-.85, -.42, .06, .11, .42, wh, .11); cyl(-.85, -.42, .47, .11, .22, o, 0); [mesh([(-.85 + .1 * c, -.42 + .1 * d, .3), (-.85 + .25 * c, -.42 + .25 * d, .03), (-.85 + .1 * c, -.42 + .1 * d, .1)], [(0, 1, 2)], bl, False) for c, d in ring(4, 1, .6)]; [flag(x, y, 0, .4, o, wd, .18) for x, y in ((.95, -.35), (.7, -.85))]


def nostalgie(s, r):
    wall, rf, wd, win = mat((.80, .64, .44), .85, col2=(.88, .73, .54), bump=.3, bs=12), mat((.40, .16, .10), .8, col2=(.52, .22, .13), bump=.8, bs=14), wood((.45, .28, .15), (.34, .2, .1)), mat((1, .75, .35), .4, 3.5, (1, .66, .26)); q = random.Random(6)
    land(r, mat((.60, .48, .20), .95, col2=(.70, .57, .28), bump=.9, bs=18), mat((.48, .36, .26), .9, col2=(.60, .46, .33), bump=.6, bs=5), 51, 1.0)
    w, d, h = .58 + .12 * s, .5 + .05 * s, .40 + .09 * s; x0 = .12; box(x0, .15, .02, w, d, h, wall); mesh([(x0 + a * w / 2, .15 - d / 2, h + .02) for a in (-1, 1)] + [(x0 + a * w / 2, .15 + d / 2, h + .02) for a in (-1, 1)] + [(x0 - w / 2, .15, h + .36), (x0 + w / 2, .15, h + .36)], [(0, 4, 2), (1, 3, 5)], wall, False)
    for sg in (-1, 1): mesh([(x0 - w * .58, .15 + sg * d * .62, h - .07), (x0 + w * .58, .15 + sg * d * .62, h - .07), (x0 + w * .58, .15, h + .40), (x0 - w * .58, .15, h + .40)], [(0, 1, 2, 3)], rf, False).modifiers.new("s", "SOLIDIFY").thickness = .05
    f = .15 - d / 2 - .005; box(x0 - w * .26, f, .03, .14, .03, .27, wd); [box(x0 + w * a, f, .17, .13, .02, .14, win, bev=0) for a in ((.08, .33) if s > 1 else (.2,))]; box(x0 + w * .3, .25, h + .2, .1, .1, .34, mat((.5, .25, .18)))
    box(x0 + .02, .15 - d * .42, h + .08, .19, .14, .17, wall); box(x0 + .02, .15 - d * .42 - .07, h + .11, .11, .02, .1, win, bev=0); roof(x0 + .02, .15 - d * .42, h + .24, .24, .22, .1, rf)
    blobc = mat((.86, .42, .10), .85, col2=(.92, .58, .16)); x = -.52 - .06 * s; tube([(x, .2, 0), (x + .03, .2, .3), (x, .2, .55)], .05, wd, lambda t: 1.3 - .6 * t); blob(x, .2, .62 + .06 * s, .26 + .05 * s, blobc, 5, 9)
    for i in range(10 + 6 * s): a, dd = q.uniform(0, 6.28), r * q.uniform(.45, .93); ball(math.cos(a) * dd, math.sin(a) * dd, .055, .026, blobc, 1)
    if s > 1: [tube([(X, -.62, 0), (X, -.62, .42)], .018, wd) for X in (-.55, .35)]; tube([(-.55 + .9 * i / 8, -.62, .41 - .04 * math.sin(i / 8 * 3.14)) for i in range(9)], .006, wd); [mesh([(X, -.62, .38), (X + .17, -.62, .375), (X + .16, -.66, .14), (X + .01, -.65, .15)], [(0, 1, 2, 3)], m, False) for X, m in ((-.46, mat((.95, .92, .85))), (-.22, mat((.45, .58, .72))), (.06, mat((.90, .55, .45))))]
    if s > 2: blob(.95, .35, .55, .26, mat((.75, .30, .10), .85), 9, 8); tube([(.95, .35, 0), (.95, .35, .5)], .04, wd); box(-.95, -.2, .03, .26, .12, .03, wd); [tube([(-1.05 + .2 * i, -.2, 0), (-1.05 + .2 * i, -.2, .06)], .015, wd) for i in (0, 1)]


def curiosite(s, r):
    g, cr, wd, br = mat((.22, .58, .20), .6), mat((.96, .90, .70), .6), wood(), mat((.90, .62, .22), .25, metal=.85)
    land(r, mat((.34, .58, .24), .95, col2=(.44, .68, .30), bump=.9, bs=17), mat((.46, .42, .30), .85, col2=(.58, .54, .38), bump=.6, bs=5), 61, 1.0); k = .30 + .055 * s; z = .66 + .12 * s; x0, y0 = -.12, .2; n, K = 16, 12
    prof = [(math.sin(j / K * 3.0 + .02) ** .9 * (1 - .28 * (j / K) ** 2) if j < K else .12, math.cos(j / K * 2.9)) for j in range(K + 1)]
    for i in range(n): v = [(x0 + math.cos((i + a) * 6.283 / n) * p * k * 1.25, y0 + math.sin((i + a) * 6.283 / n) * p * k * 1.25, z + q * k * 1.35 + .22) for p, q in prof for a in (0, 1)]; mesh(v, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(K)], (g, cr)[i % 2])
    zb = z - k * 1.35 + .02; box(x0, y0, zb - .14, .22, .22, .17, wood((.62, .42, .2), (.5, .32, .14))); [tube([(x0 + a * .1, y0 + b * .1, zb), (x0 + a * k * .28, y0 + b * k * .28, z - k * 1.02 + .2)], .007, wd) for a in (-1, 1) for b in (-1, 1)]; [tube([(x0, y0, zb - .1), (x, y, .03)], .006, wd) for x, y in ((-.6, -.1), (.35, -.1))]
    tube([(.45, -.45, 0), (.5, -.42, .3)], .015, wd); tube([(.58, -.35, 0), (.5, -.42, .3)], .015, wd); tube([(.42, -.32, 0), (.5, -.42, .3)], .015, wd); cyl(.5, -.42, .22, .045, .36, br, .065, 20, (62, 0, 35)); q = random.Random(3)
    for i in range(4 + 3 * s): a, d = i * 2.4 + .4, r * (.72 + .15 * (i % 2)); x, y = math.cos(a) * d, math.sin(a) * d; blob(x, y, .06, .10 + .02 * (i % 3), mat((.16, .44, .18), .9), i, 4)
    if s > 1: [(cyl(x, y, 0, .035, .16, cr), prim("uv_sphere", (x, y, .17), (.12, .12, .075), m)) for x, y, m in ((-.72, -.3, mat((.85, .3, .2))), (-.52, -.52, mat((.9, .55, .2))), (.75, .1, mat((.85, .3, .2))))]
    if s > 2: box(.72, .5, .03, .07, .07, .5, wd); [box(.72 + a, .5, .32 + .11 * i, .34, .03, .08, m, 0) for i, (a, m) in enumerate(((.12, cr), (-.12, g)))]; prim("uv_sphere", (-.95, .15, .16), (.16, .16, .16), br); prim("torus", (-.95, .15, .16), 1, wd, (70, 0, 20), major_radius=.22, minor_radius=.018)


def tendresse(s, r):
    pk, wo, cr, br = mat((.92, .55, .62), .95, col2=(.96, .68, .72), bump=.6, bs=20), wood((.52, .34, .20), (.40, .25, .13)), mat((.97, .92, .84), .9, bump=.3, bs=20), mat((.80, .58, .40), .9); q = random.Random(8)
    land(r, mat((.72, .66, .46), .95, col2=(.62, .70, .44), bump=.9, bs=17), mat((.66, .46, .44), .9, col2=(.78, .58, .54), bump=.6, bs=5), 71, .95); k = .40 + .07 * s; y0 = -.12
    for i in range(70): a, b = q.uniform(0, 6.28), q.uniform(.5, .9); z = q.uniform(.05, .27); rr = k * (1 + .55 * z); tube([(math.cos(a + t * b) * rr * q.uniform(.95, 1.05), y0 + math.sin(a + t * b) * rr * q.uniform(.95, 1.05), z + q.uniform(-.02, .03)) for t in (-.5, 0, .5)], .020, (wo, br)[i % 2])
    cyl(0, y0, .03, k * .98, .12, br); cyl(0, y0, .13, k * .92, .05, pk, k * .8)
    for i, (x, y) in enumerate(((-.12, -.05), (.13, .02), (.0, .14))[:s]): prim("uv_sphere", (x * 1.1, y0 + y, .27), (.13, .13, .17), (cr, mat((.62, .80, .82), .7), mat((.96, .82, .60), .7))[i], (12, 8 * i - 8, 0))
    x, y = -.42, .48; tube([(x, y, 0), (x + .04, y, .35), (x + .16, y, .62)], .055, wo, lambda t: 1.3 - .6 * t); blob(x + .16, y, .74 + .05 * s, .30 + .05 * s, mat((.95, .62, .70), .9, col2=(.99, .78, .82)), 4, 10)
    for i in range(8 * s): a, d = q.uniform(0, 6.28), r * q.uniform(.62, .93); ball(math.cos(a) * d, math.sin(a) * d, .05, .024, pk, 1)
    if s > 1: [ball(x, y, .11, .11, m) for x, y, m in ((.62, -.42, mat((.86, .36, .42), .95, bump=1, bs=30)), (.78, -.22, cr))]; tube([(.62, -.42, .03), (.4, -.75, .04), (.1, -.72, .04), (-.05, -.9, .04)], .014, mat((.86, .36, .42)))
    if s > 2: blob(.72, .5, .62, .27, mat((.97, .70, .76), .9), 7, 9); tube([(.72, .5, 0), (.7, .5, .55)], .045, wo); box(-.85, -.2, .02, .24, .2, .2, cr, 15); roof(-.85, -.2, .22, .32, .28, .14, pk, 15); point((0, -.4, .6), (1, .7, .55), 5)


def visite(k):
    if k == 0:
        c = mat((.42, .43, .45), .9, col2=(.50, .51, .52), bump=.3, bs=9); land(.8, c, c, 80, .9); box(0, .22, .02, .8, .34, .62, c); [box(-.24 + .24 * i, .045, .14 + .22 * j, .13, .02, .13, mat((.22, .24, .27), .3), bev=0) for i in range(3) for j in range(2)]; w = mat((.6, .6, .58)); box(.2, -.35, .16, .2, .2, .03, w); box(.2, -.26, .18, .2, .025, .22, w); [tube([(.2 + a, -.35 + b, 0), (.2 + a, -.35 + b, .17)], .013, w) for a in (-.08, .08) for b in (-.08, .08)]; tube([(-.4, -.4, 0), (-.4, -.4, .7), (-.3, -.4, .76)], .016, w)
    if k == 1:
        g = mat((.36, .46, .06), .7, col2=(.50, .60, .10), bump=.5, bs=8); d = mat((.18, .24, .06), .8); land(.8, g, mat((.25, .28, .12), .85, bump=.7, bs=5), 82, 1.2)
        for i in range(9): a = i * 2.4; x, y = math.cos(a) * .55, math.sin(a) * .5; tube([(x, y, 0), (x * .9, y * .9, .3), (x * .45, y * .45, .55 + .05 * (i % 3))], .035, d, lambda t: 1.3 - 1.1 * t)
        cyl(0, 0, 0, .06, .45, d); prim("uv_sphere", (0, 0, .66), (.30, .24, .24), mat((.93, .92, .80), .3, coat=1)); prim("uv_sphere", (-.09, -.18, .66), (.13, .09, .14), mat((.45, .62, .05), .3)); ball(-.11, -.25, .66, .06, mat((.02, .02, .02), .2))
    if k == 2:
        p = mat((.96, .45, .66), .25, .1, coat=1); land(.8, mat((.98, .66, .78), .6), mat((.95, .52, .70), .5, bump=.3, bs=4), 84, .9); q = (mat((.98, .8, .2), .3), mat((.35, .75, .9), .3), p, mat((.98, .5, .3), .3), mat((.6, .85, .4), .3))
        for i in range(9): a = i * 2.4; d = .12 + .055 * i; ball(math.cos(a) * d, math.sin(a) * d * .9, .22 + .28 * ((9 - i) / 9) + .05 * (i % 2), .19, q[i % 5])


def terrain(k):
    g, s = mat((.62, .60, .56), .95, col2=(.72, .70, .64), bump=.6, bs=10), mat((.55, .52, .52), .85, col2=(.66, .63, .60), bump=.6, bs=6)
    if k == 1: g = mat((.72, .78, .30), .95, col2=(.84, .86, .40), bump=.8, bs=16)
    if k == 2: g = mat((.30, .56, .42), .95, col2=(.36, .64, .48), bump=.8, bs=16)
    land(.62, g, s, 90 + k, .7)
    if k == 1: [(cyl(x, y, 0, .012, .2, mat((.3, .5, .1))), cyl(x, y - .01, .2, .085, .02, mat((1, .78, .1), .6, .2), n=9, rot=(35, 0, 0)), ball(x, y - .03, .215, .035, mat((.35, .18, .05)))) for x, y in ((-.25, .1), (.0, .25), (.22, .02), (-.05, -.18), (.3, .28))]
    if k == 2: cyl(0, 0, .03, .27, .03, mat((.05, .45, .65), .05, .1, coat=1)); [rock(x, y, .05, .07, s, i) for i, (x, y) in enumerate(ring(10, .29))]; tube([(0, 0, .05), (0, 0, .25)], .03, mat((.6, .88, 1), .1, .3), lambda t: .7 + t); ball(0, 0, .28, .07, mat((.7, .92, 1), .1, .3))
    if k == 3: [rock(x, y, z, q, s, i, z2) for i, (x, y, z, q, z2) in enumerate(((-.3, .1, .15, .17, 1.5), (.3, .1, .15, .17, 1.5), (0, .1, .42, .34, .35)))]
    if k == 4: w = mat((.95, .95, .95)); o = mat((.95, .35, .15)); cyl(-.1, .1, 0, .02, .55, w); [cyl(-.05 + .09 * i, .1, .49 - .012 * i, .10 - .012 * i, .09, (o, w)[i % 2], .088 - .012 * i, 16, (0, 90 + 5 * i, 0)) for i in range(5)]


def cloud(k):
    m = mat((1, .985, .96), 1, .32, (1, .93, .86)); q = random.Random(20 + k)
    for i in range(15): a = i * 2.4; d = (i / 15) ** .6; ball(math.cos(a) * d * .95, math.sin(a) * d * .45, .05 + q.uniform(0, .30) * (1.2 - d), q.uniform(.24, .40) * (1.15 - .45 * d), m)


F = [colere, tristesse, peur, joie, courage, franchise, audace, nostalgie, curiosite, tendresse]
for n in NAMES:
    if os.path.exists(f"{OUT}/{n}.png"): continue
    reset(); day(); random.seed(1)
    if n[0] == "i": s = int(n[2]); cam(3.5, 300, .12); F[int(n[1])](s, RAD[s])
    elif n[0] == "v": cam(3.5, 300, .12); visite(int(n[1]))
    elif n[0] == "t": cam(1.8, 160, .02); terrain(int(n[1]))
    elif n[0] == "c": cam(3.0, 240, .1); cloud(int(n[1]))
    elif n == "plank": cam(.62, 56, .02, 40); box(0, 0, 0, .16, .52, .05, wood((.74, .50, .27), (.60, .38, .19)), bev=.015)
    elif n == "bird":
        cam(1.0, 64, 0, 20); m = mat((.98, .97, .94)); prim("uv_sphere", (0, 0, 0), (.26, .08, .08), m); [mesh([(-.08, 0, .03), (.12, 0, .03), (-.05, s * .5, .28), (-.16, s * .42, .24)], [(0, 1, 2, 3)], m) for s in (-1, 1)]; cyl(.27, 0, -.02, .03, .1, mat((.95, .5, .1)), 0, 8, (0, 90, 0))
    elif n == "leaf": cam(.5, 40, 0, 60); mesh([(-.2, 0, 0), (-.05, -.1, .03), (.2, 0, 0), (-.05, .1, .03)], [(0, 1, 2, 3)], mat((1, 1, 1)))
    bpy.context.scene.render.resolution_percentage = int(os.environ.get("ECHELLE", 100))      # icône : ECHELLE=300
    bpy.context.scene.render.filepath = f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True)
