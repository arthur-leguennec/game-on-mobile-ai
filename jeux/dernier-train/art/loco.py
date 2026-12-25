"""Locomotives (4 ages), roues, bielle, tas de charbon. x vers l'avant. blender -b -t 1 -P loco.py -- <dossier> <nom>..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
def wheel(r, n, m, rim, hub, cw=False):
    ring((0, 0, 0), r * .9, r * .1, rim); ring((0, 0, 0), r * .8, r * .05, m); cyl((0, 0, 0), r * .2, .14, hub, (90, 0, 0))
    for i in range(n): a = i * math.tau / n; tube([(r * .15 * math.cos(a), 0, r * .15 * math.sin(a)), (r * .84 * math.cos(a), 0, r * .84 * math.sin(a))], r * .05, m)
    if cw: prism([(r * .78 * math.cos(a), r * .78 * math.sin(a)) for a in [math.pi * (1.22 + .56 * i / 10) for i in range(11)]], -.05, .03, m, .01); cyl((0, -.06, r * .5), r * .12, .1, hub, (90, 0, 0))
def cabin(x0, x1, z0, z1, m, tr, rf, y=-.6):
    """cabine : montants et bas ; l'ouverture est transparente (le conducteur est un autre dessin)"""
    zm = z0 + (z1 - z0) * .46; box(x0, x1, y, .5, z0, zm, m, .03); box(x0, x0 + .1, y, .5, zm, z1, m); box(x1 - .13, x1, y, .5, zm, z1, m); box(x0, x1, y, .5, z1 - .1, z1, m)
    box(x0 - .02, x1 + .02, y - .03, y + .02, zm - .03, zm + .03, tr); n = 12; pr = [(x0 - .22 + (x1 - x0 + .4) * i / n, z1 + .16 * math.sin(math.pi * i / n)) for i in range(n + 1)]; prism(pr + [(x1 + .18, z1 - .03), (x0 - .22, z1 - .03)], y - .12, .6, rf, .02)
    box(x0 + .16, x1 - .2, y - .012, y, z0 + .1, zm - .1, tr, .004); box(x0 + .185, x1 - .225, y - .02, y - .005, z0 + .125, zm - .125, m, .004)
def loco(t):
    ir = iron("#2b2f38"); b = brass(); c = [mat("#5b5f55", .6, .2, grain=.4, col2="#6e4a34"), mat("#8e3526", .4, .1, grain=.12), mat("#1f5a52", .32, .1, grain=.08), mat("#1d3a5c", .22, .2, grain=.06)][t]; tr = [iron("#6b6e72"), b, b, b][t]; rf = [mat("#4a4b4c", .7, grain=.4), mat("#2f2c33", .5), mat("#2c2a30", .5), mat("#142338", .3)][t]
    r = [.44, .5, .55, .58][t]; z = 1.02 + .05 * t; x0, x1 = -.95, 1.95 + .1 * t
    box(-2.75, 2.35 + .1 * t, -.35, .4, .34, .46, ir); box(-2.75, 2.35 + .1 * t, -.38, -.33, .36, .4, tr if t else ir)
    if t < 3:
        cyl(((x0 + x1) / 2, 0, z), r, x1 - x0, c, (0, 90, 0), bev=.02)
        for i in range(4 + t): x = x0 + .3 + i * (x1 - x0 - .5) / (3 + t); cyl((x, 0, z), r + .015, .05, tr if t else ir, (0, 90, 0), bev=.01)
        cyl((x1 + .25, 0, z), r + .03, .56, ir, (0, 90, 0), bev=.04); cyl((x1 + .55, 0, z), r * .8, .06, iron("#444a56"), (0, 90, 0), bev=.02); ball((x1 + .58, 0, z), .06, tr)
    else:
        cyl(((x0 + x1) / 2, 0, z), r, x1 - x0, c, (0, 90, 0)); ball((x1, 0, z), r, c, (1.75, 1, 1)); prism([(x1 - .2, .32), (x1 + 1.35, .02), (x1 + 1.3, .3), (x1 + .5, .9), (x1 - .2, 1.0)], -.5, .4, c, .06)
        for k in range(3): tube([(-.9, -.6, .74 + k * .1), (x1 + .1, -.6, .74 + k * .1), (x1 + .75, -.4, .7 + k * .09), (x1 + 1.05, -.1, .66 + k * .09)], .018, b)
        box(-.9, x1 + .2, -.62, -.5, .42, .66, c, .04)
    zt = z + r
    xc = x1 + .22 if t < 3 else x1 - .05
    if t == 0: lathe([(.12, 0), (.11, .3), (.2, .42), (.19, .46), (.09, .44)], ir, (xc, 0, zt - .05)); tube([(xc - .02, -.12, zt + .1), (xc + .1, -.14, zt + .26)], .02, iron("#7a5a44"))
    elif t < 3: lathe([(.16, -.03), (.13, .05), (.12, .34), (.2, .44), (.21, .5), (.13, .5)], ir, (xc, 0, zt)); lathe([(.205, .43), (.225, .47), (.205, .51)], b, (xc, 0, zt))
    else: lathe([(.2, -.1), (.17, .1), (.2, .16), (.12, .16)], b, (xc, 0, zt))
    for i, x in enumerate([.9, -.2][:1 + (t > 0)]): lathe([(.26, -.05), (.23, .1), (.2, .24), (.1, .31), (0, .33)], b if t else c, (x, 0, zt - .02)) if t < 3 or i == 0 else box(x - .3, x + .3, -.2, .2, zt - .05, zt + .1, c, .06)
    if t > 1: tube([(.35, 0, zt - .05), (.35, 0, zt + .16)], .03, b); cone((.35, 0, zt + .2), .1, .03, .12, b); cyl((.55, -.05, zt + .1), .03, .24, b)
    # phare
    lx, lz, lr = (x1 + .5, zt + .08, .12 + .02 * t) if t < 3 else (x1 + .78, z + .22, .17); cyl((lx, 0, lz), lr, .2, b if t else iron("#6b5a48"), (0, 90, 0), bev=.02); cyl((lx + .11, 0, lz), lr * .82, .03, glow("#ffe6a8", 4 + 2 * t), (0, 90, 0)); ball((lx + .06, -lr * .8, lz), lr * .55, glow("#ffe6a8", 3 + t))
    # cabine et tender
    cz = 1.86 + .06 * t; cabin(-1.95, -.85, .42, cz, c, tr, rf)
    if t > 0: cyl((-1.4, -.63, .62), .0 + .13, .03, b, (90, 0, 0)); cyl((-1.4, -.65, .62), .1, .03, c, (90, 0, 0))
    box(-3.72, -2.1, -.55, .45, .4, 1.12 + .04 * t, c, .05); box(-3.76, -2.06, -.58, .48, 1.08 + .04 * t, 1.15 + .04 * t, tr, .02); box(-3.72, -2.1, -.45, .4, .3, .4, ir); box(-3.6, -2.22, -.57, -.54, .5, .54, tr, .005); box(-3.6, -2.22, -.57, -.54, .97, 1.0, tr, .005)
    if t > 1: 
        for k in range(3): ball((-2.91 + (k - 1) * .28, -.56, .76), .07 if k != 1 else .1, b, (1, .3, 1))
    # avant : chasse-pierres, cylindre, tuyaux
    if t < 3:
        xf = x1 + .55; prism([(xf - .3, .42), (xf + .1, .42), (xf + .62, -.02), (xf - .3, -.02)], -.42, -.36, ir, .01)
        for k in range(6): tube([(xf - .22 + k * .06, -.44, .4), (xf - .22 + k * .15, -.46, .0)], .022, tr if t else iron("#6b5a48"))
        box(xf - .3, xf + .12, -.5, .3, .4, .5, mat("#a8322a", .5) if t else iron("#5a4a40"))
    cyl((1.72, -.42, .28), .17, .56, c if t else iron("#5a5f68"), (0, 90, 0), bev=.03); [cyl((1.72 + s * .26, -.42, .28), .185, .05, tr, (0, 90, 0)) for s in (-1, 1)]
    tube([(1.72, -.42, .42), (1.8, -.45, .7), (xc if t < 3 else 1.9, -.3, z)], .05, b if t else ir); tube([(-.8, -r - .02, z + .1), (x1, -r - .02, z + .1)], .018, tr)
    for x in (-.7, -.45): cyl((x, -r - .0, z - .08), .055, .05, b if t else iron("#6b6e72"), (90, 0, 0))
    if t == 0: tube([(.2, -r - .01, z - .15), (.35, -r - .02, z - .32)], .015, mat("#8a5a34", .8)); box(.55, .95, -r - .02, -r + .1, z - .16, z + .14, mat("#7a5a44", .8, grain=.5), .01)
    if t > 1: box(.05, .75, -r - .05, -r + .06, z - .13, z + .11, b, .02); box(.09, .71, -r - .06, -r, z - .09, z + .07, mat("#7a1f28", .4), .01); [ball((.2 + .2 * k, -r - .065, z - .01), .035, b, (1, .3, 1), 12) for k in range(3)]
def coal():
    random.seed(2); m = mat("#1b1b22", .3, .15, bump=1.0, grain=.4, scale=(6, 6, 6))
    for i in range(90): a = random.uniform(-.74, .74); h = (1 - abs(a / .78) ** 2.2) * .42; o = add("ico_sphere", (a, random.uniform(-.3, .3), random.uniform(0, h)), [random.uniform(.05, .1) for _ in range(3)], m, [random.uniform(0, 180) for _ in range(3)], smooth=False, subdivisions=1)
def rod(): b = brass(); box(-.82, .82, -.03, .03, -.035, .035, mat("#cfd3dc", .3, .9), .015); [cyl((x, 0, 0), .075, .08, b, (90, 0, 0)) for x in (-.8, 0, .8)]
def lump(): m = mat("#24242c", .25, .2, bump=1.0, grain=.4, scale=(5, 5, 5)); random.seed(5); [add("ico_sphere", (random.uniform(-.1, .1), random.uniform(-.1, .1), random.uniform(-.08, .1)), (.2, .18, .17), m, [random.uniform(0, 180) for _ in range(3)], smooth=False, subdivisions=1) for _ in range(5)]
def sack():
    m = mat("#b08a56", .9, grain=.3, scale=(14, 14, 14), bump=.6); lathe([(0, 0), (.26, 0), (.31, .1), (.3, .32), (.22, .48), (.15, .53), (.2, .62), (.12, .58)], m)
    random.seed(1); [add("ico_sphere", (random.uniform(-.13, .13), random.uniform(-.12, .1), .57 + random.uniform(0, .07)), (.08, .07, .07), mat("#1b1b22", .3, .15, bump=1.0), [random.uniform(0, 180) for _ in range(3)], smooth=False, subdivisions=1) for _ in range(12)]; ring((0, 0, .53), .16, .018, mat("#7a5a34", .9), (0, 0, 0))
def lit():
    sun((-48, -26, 0), (.68, .76, 1), 3.0); area((0, -5, 3), (58, 0, 0), (1, .80, .62), 190, 6, 2.5); area((-3, -3, 0), (90, 0, -40), (1, .45, .2), 40, 1, 1)
ST = iron("#4a505e")
SPR = {**{"loco%d" % i: (lambda i=i: loco(i), (80, 7.6, 2.75, -.1, .93)) for i in range(4)},
       "roue0": (lambda: wheel(.42, 12, mat("#7a3228", .5), iron("#8b91a0"), iron("#8b91a0"), True), (110, .94, .94, 0, 0)), "roue1": (lambda: wheel(.42, 14, mat("#b8322b", .4), mat("#c9cdd8", .3, .9), brass(), True), (110, .94, .94, 0, 0)),
       "roulette": (lambda: wheel(.3, 8, iron("#5a606e"), iron("#8b91a0"), iron("#a0a6b4")), (110, .68, .68, 0, 0)), "bielle": (rod, (90, 1.9, .3, 0, 0)), "tas": (coal, (80, 1.8, .7, 0, .2)), "boulet": (lump, (90, .7, .7, 0, 0)), "sac": (sack, (110, .72, .78, 0, .32))}
if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    for n in a[1:] or SPR: f, c = SPR[n]; reset(*c, 4 if n[0] == "l" else 6, 56, (.30, .32, .46), .8); lit(); f(); save("%s/%s.png" % (a[0], n))
