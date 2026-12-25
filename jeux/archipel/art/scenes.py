"""La vie de Maud en petits théâtres : blender -b -t 1 -P art/scenes.py -- <dossier> <nom>..."""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = sys.argv[sys.argv.index("--") + 1:]; OUT, NAMES = A[0], A[1:]
RED, OCH, BLU, CRE = (.75, .22, .14), (.90, .58, .16), (.16, .34, .55), (.92, .86, .74)


def room(wall, floor=(.55, .35, .19), w=4.6, d=3.0, h=2.5):
    f = wood(floor, tuple(c * .8 for c in floor)); m = mat(wall, .9, bump=.05, bs=30); sk = mat(CRE, .7)
    for i in range(12): box(-w / 2 + w / 12 * (i + .5), 0, -.08, w / 12 - .012, d, .08, f, bev=.006)
    box(0, d / 2 + .05, -.1, w + .2, .1, h, m); box(-w / 2 - .05, 0, -.1, .1, d, h, m); box(0, d / 2 - .01, 0, w, .03, .12, sk); box(-w / 2 + .01, 0, 0, .03, d, .12, sk); box(0, 0, -.42, w + .3, d + .3, .32, wood((.36, .20, .11), (.28, .15, .08)), bev=.05)


def window(x, y, z, w, h, sky, side=False, power=0):
    fr, gl = mat(CRE, .6), mat(sky, .4, 1.0 if power else .7, sky)
    if side: box(x, y, z, .04, w, h, gl, bev=0); [box(x + .03, y + a * w / 2, z, .05, .06, h, fr) for a in (-1, 0, 1)]; [box(x + .03, y, z + b * h - .03, .05, w, .06, fr) for b in (0, .5, 1)]
    else: box(x, y, z, w, .04, h, gl, bev=0); [box(x + a * w / 2, y - .03, z, .06, .05, h, fr) for a in (-1, 0, 1)]; [box(x, y - .03, z + b * h - .03, w, .05, .06, fr) for b in (0, .5, 1)]
    if power: point((x + (.6 if side else 0), y - (0 if side else .6), z + h / 2), sky, power, .4)


def carton(x, y, z, w, d, h, rz=0, op=False):
    c = mat((.66, .45, .25), .9); box(x, y, z, w, d, h, c, rz); a = R(rz); t = mat((.85, .72, .45), .5); box(x, y, z + .004, .07, d * 1.004, h, t, rz, bev=0)
    if op: [box(x + s * (w / 2 + .07) * math.cos(a), y + s * (w / 2 + .07) * math.sin(a), z + h - .03, .16, d * .96, .012, c, rz, 0, 0, s * 35) for s in (-1, 1)]


def lamp(x, y, z, s=1, on=30):
    cyl(x, y, z, .02 * s, .28 * s, mat((.2, .2, .22), .4)); cyl(x, y, z, .09 * s, .02, mat((.2, .2, .22), .4)); cyl(x, y, z + .26 * s, .15 * s, .16 * s, mat((1, .78, .42), .6, 2.5 if on else 0, (1, .68, .3)), .09 * s); on and point((x, y - .25, z + .3 * s), (1, .68, .34), on, .12)


def door(x, y, col, w=.8, h=1.75, lit=False):
    box(x, y, 0, w + .14, .06, h + .07, mat(CRE, .6)); m = mat(col, .5); box(x, y - .04, .02, w, .05, h, m); d = mat(tuple(c * .72 for c in col), .5); [box(x + a * w * .22, y - .068, .18 + b * h * .5, w * .32, .012, h * .36, d) for a in (-1, 1) for b in (0, 1)]; ball(x + w * .4, y - .1, h * .48, .035, mat((.9, .65, .2), .25, metal=.9))
    if lit: box(x, y - .075, .0, w, .02, .035, mat((1, .75, .35), .5, 9), bev=0); point((x, y - .3, .06), (1, .7, .35), 6, .1)


def cat(x, y, z, rz=0, s=1):
    m = mat((.88, .48, .16), .9); w = mat((.96, .93, .88), .9); a = R(rz); P = lambda p, q, r: (x + s * (p * math.cos(a) - q * math.sin(a)), y + s * (p * math.sin(a) + q * math.cos(a)), z + s * r)
    prim("uv_sphere", P(0, 0, .13), (.11 * s, .17 * s, .13 * s), m, (30, 0, rz)); ball(*P(0, -.13, .27), .09 * s, m); ball(*P(0, -.2, .25), .04 * s, w); [cyl(*P(q, -.12, .33), .032 * s, .07 * s, m, 0, 8) for q in (-.05, .05)]; tube([P(0, .15, .06), P(.14, .22, .06), P(.2, .1, .08), P(.17, .02, .12)], .026 * s, m); [ball(*P(q, -.21, .285), .011 * s, mat((.05, .1, .03), .2), 2) for q in (-.035, .035)]; [ball(*P(q, -.14, .03), .04 * s, w) for q in (-.05, .05)]


def table(x, y, w, d, h, m, rz=0): box(x, y, h - .05, w, d, .05, m, rz); a = R(rz); [box(x + p * math.cos(a) - q * math.sin(a), y + p * math.sin(a) + q * math.cos(a), 0, .06, .06, h - .05, m, rz) for p in (-w / 2 + .06, w / 2 - .06) for q in (-d / 2 + .06, d / 2 - .06)]
def chair(x, y, m, rz=0): table(x, y, .36, .36, .45, m, rz); a = R(rz); [box(x + p * math.cos(a) - .16 * math.sin(a), y + p * math.sin(a) + .16 * math.cos(a), .42, .04, .04, .5, m, rz) for p in (-.15, .15)]; [box(x - .16 * math.sin(a), y + .16 * math.cos(a), z, .34, .03, .08, m, rz) for z in (.62, .80)]


def bench(x, y, w=1.7):
    m = wood((.70, .48, .27), (.58, .37, .19)); box(x, y, .62, w, .56, .10, m); [box(x + a * (w / 2 - .15), y, 0, .12, .46, .62, m) for a in (-1, 1)]; box(x, y, .2, w - .3, .4, .04, m); box(x - w / 2 - .03, y - .1, .5, .07, .3, .2, m)


def tools(x, y, z):
    st, h = mat((.6, .62, .66), .3, metal=.9), wood((.60, .30, .12)); box(x - .75, y, z - .1, .05, .03, .05, h); [(box(x + i * .2, y - .03, z, .03, .02, .3 + .05 * (i % 3), st, bev=.004), box(x + i * .2, y - .03, z + .28 + .05 * (i % 3), .05, .04, .14, h)) for i in range(-3, 4)]; prim("torus", (x + .95, y - .03, z + .18), 1, st, (90, 0, 0), major_radius=.14, minor_radius=.012)


def curls(x, y, z, n, seed=1, sp=.5):
    q = random.Random(seed); m = mat((.92, .72, .42), .8)
    for i in range(n): a, b, r = x + q.uniform(-sp, sp), y + q.uniform(-sp, sp) * .6, q.uniform(.03, .055); t0 = q.uniform(0, 6); tube([(a + math.cos(t0 + t * .7) * r, b + t * .008, z + r + math.sin(t0 + t * .7) * r) for t in range(9)], .008, m)


def treeb(x, y, h, c, s=1): tube([(x, y, 0), (x + .05, y, h * .5), (x, y, h)], .07 * s, wood((.35, .22, .13))); blob(x, y, h + .1, .5 * s, mat(c, .9, col2=tuple(min(1, v * 1.2) for v in c)), int(x * 9) & 63, 11)


def cartons():
    room((.80, .52, .36)); window(-2.28, .1, .8, 1.1, 1.25, (.96, .72, .46), True, 60)
    carton(1.5, 1.0, 0, .75, .62, .58, 6); carton(1.45, .98, .58, .62, .55, .45, -8); carton(1.6, 1.05, 1.03, .45, .42, .36, 14); carton(.72, 1.1, 0, .6, .55, .5, -4); carton(.7, 1.1, .5, .5, .45, .38, 10, True); carton(1.7, .05, 0, .62, .6, .5, 22, True); carton(-1.5, -.95, 0, .6, .5, .42, -14)
    bench(-.9, 1.05, 1.3); k = mat((.75, .14, .10), .35, coat=.6); prim("uv_sphere", (-1.1, 1.0, .85), (.15, .15, .13), k); tube([(-.97, 1.0, .85), (-.88, 1.0, .92), (-.84, 1.0, .97)], .025, k); prim("torus", (-1.1, 1.0, .97), 1, mat((.1, .1, .1)), (90, 0, 0), major_radius=.11, minor_radius=.014)
    maud(.1, -.35, 0, 1.25, 20, arm=1); carton(.0, -.72, .52, .5, .4, .34, 20); lamp(-.5, 1.0, .72, .9, 14); cyl(.55, .2, 0, .06, .02, mat((.3, .2, .1)))


def palier():
    room((.24, .40, .42), (.50, .34, .24)); [box(0, 1.47, .0 + z, 4.6, .02, .05, mat(OCH, .7)) for z in (1.0,)]; door(-1.15, 1.45, (.62, .20, .14)); door(1.05, 1.45, (.14, .34, .52), lit=True); point((0, -.2, 2.1), (1, .78, .5), 70, .2); tube([(0, .6, 2.6), (0, .6, 2.2)], .012, mat((.1, .1, .1))); ball(0, .6, 2.12, .11, mat((1, .85, .6), .4, 6))
    box(-1.15, 1.05, 0, .75, .42, .025, mat((.50, .40, .25), 1, bump=1, bs=40)); box(1.05, 1.05, 0, .75, .42, .025, mat((.55, .25, .2), 1, bump=1, bs=40)); maud(-.45, .15, 0, 1.25, 62, arm=.8); maud(.75, .25, 0, 1.32, -58, arm=.8, who="karim"); cat(.15, -.35, 0, 15, 1.25); rail = wood((.45, .24, .12)); [tube([(-2.2 + .22 * i, -1.35, 0), (-2.2 + .22 * i, -1.35, .55)], .016, mat((.1, .1, .12), .4)) for i in range(9)]; tube([(-2.3, -1.35, .57), (-.38, -1.35, .57)], .035, rail)
    cyl(1.95, .9, 0, .15, .26, mat((.75, .4, .25)), .18); [tube([(1.95, .9, .25), (1.95 + .16 * math.cos(i * 1.3), .9 + .16 * math.sin(i * 1.3), .55), (1.95 + .36 * math.cos(i * 1.3), .9 + .3 * math.sin(i * 1.3), .6 + .05 * (i % 3))], .025, mat((.16, .42, .2)), lambda t: 1.4 - t) for i in range(7)]


def atelier():
    room((.72, .62, .46), (.48, .36, .24)); window(-2.28, .1, .8, 1.3, 1.2, (.98, .84, .58), True, 80); bench(.15, .72, 2.1); tools(-.2, 1.46, 1.3); w = wood((.80, .58, .34), (.70, .46, .24)); [box(1.75 + .09 * i, 1.1 - .03 * i, 0, .06, .3, 2.0 - .16 * i, wood((.62 + .07 * i, .42 + .05 * i, .24), (.5, .3, .16)), 4 * i, rx=-6) for i in range(5)]
    box(.55, .68, .72, .55, .38, .20, w); box(.55, .482, .74, .48, .012, .16, wood((.6, .36, .18))); ball(.55, .46, .82, .025, mat((.9, .65, .2), .25, metal=.9)); box(-.3, .62, .72, .30, .10, .09, wood((.55, .25, .1))); box(-.3, .62, .80, .05, .06, .08, wood((.35, .15, .08))); curls(-.35, .6, .72, 9); curls(.0, -.3, 0, 26, 3, 1.1); maud(-.35, .02, 0, 1.25, 176, arm=1); lamp(1.05, .8, .72, .9, 14); [box(-1.6 + .02 * i, .95, .08 * i, 1.0 - .05 * i, .16, .07, wood((.74, .5, .28)), 80) for i in range(5)]; box(1.6, -.6, 0, .4, .4, .5, wood()); [tube([(1.6, -.6, .5), (1.6, -.6, .53)], .2, w)]


def telephone():
    room((.20, .24, .40), (.40, .27, .20)); window(-.2, 1.46, .95, 1.5, 1.1, (.14, .20, .46)); ym = mat((1, .85, .5), .5, 5); [box(-.75 + .2 * i, 1.43, .98 + .13 * ((i * 5) % 4), .06, .02, .08, ym, bev=0) for i in range(6)]; t = wood((.62, .40, .22)); table(.1, .1, 1.5, .85, .68, t); chair(-.15, .85, t, 0); chair(1.35, .1, t, -90); maud(1.2, .1, 0, 1.25, -90, True, 1); lamp(-.35, .3, .68, 1, 40); red = mat((.72, .12, .1), .35, coat=.6)
    box(.18, .0, .68, .30, .24, .07, red); prim("torus", (.18, -.03, .77), 1, mat(CRE), major_radius=.07, minor_radius=.02); [tube([(.32 + .03 * math.sin(i * 1.7), -.05 + .04 * math.cos(i * 1.7) - .004 * i, .72), (.36 + .03 * i, -.05, .74 + .02 * i)], .009, red) for i in range(6)]; mug = mat((.92, .9, .84), .4); cyl(-.1, -.15, .68, .055, .11, mug); cyl(.52, .3, .68, .055, .11, mat(OCH, .4)); box(-2.0, .9, 0, .55, .9, .85, mat((.72, .64, .5))); box(-2.0, .9, .85, .6, .95, .05, wood()); prim("uv_sphere", (-1.95, .7, 1.02), (.14, .14, .13), red); cat(1.55, -.85, 0, 40, 1.15); box(1.75, 1.42, 1.1, .6, .16, .04, t); [box(1.52 + .09 * i, 1.4, 1.14, .06, .13, .24 + .05 * (i % 3), mat(c)) for i, c in enumerate((RED, OCH, BLU, CRE, RED))]


def maison():
    land(2.4, mat((.40, .52, .20), .95, col2=(.52, .62, .26), bump=.8, bs=9), mat((.45, .33, .24), .9, col2=(.58, .44, .32), bump=.6, bs=3), 15, .30); wall, rf, wd = mat((.82, .74, .60), .9, col2=(.74, .64, .5), bump=.4, bs=10), mat((.44, .19, .12), .85, col2=(.56, .27, .16), bump=.8, bs=9), wood((.42, .26, .15)); win = mat((1, .76, .36), .4, 4, (1, .68, .28))
    box(-.35, .55, .02, 1.7, 1.1, .95, wall); mesh([(-1.2, 0, .95), (.5, 0, .95), (-1.2, 1.1, .95), (.5, 1.1, .95), (-1.2, .55, 1.7), (.5, .55, 1.7)], [(0, 4, 2), (1, 3, 5)], wall, False); [mesh([(-1.38, .55 + s * .70, .84), (.68, .55 + s * .70, .84), (.68, .55, 1.76), (-1.38, .55, 1.76)], [(0, 1, 2, 3)], rf, False).modifiers.new("s", "SOLIDIFY").__setattr__("thickness", .07) for s in (-1, 1)]; box(.15, .75, 1.35, .2, .2, .6, mat((.55, .3, .22)))
    box(-.35, -.01, .04, .32, .05, .66, mat((.16, .36, .42))); [(box(x, -.01, .38, .28, .03, .32, win, bev=0), [box(x + a * .2, -.03, .37, .1, .03, .34, mat((.16, .36, .42))) for a in (-1, 1)]) for x in (-.88, .20)]; box(1.35, .75, .02, .75, .7, .6, wd); roof(1.35, .75, .62, .95, .85, .32, rf); box(1.2, .39, .04, .3, .02, .5, wood((.3, .18, .1))); treeb(-1.65, .3, .8, (.62, .50, .72), .8); [cyl(1.0 + .1 * (i % 5), .15, .05 + .09 * (i // 5), .045, .26, wood((.7, .5, .3)), rot=(90, 0, 0)) for i in range(14)]
    box(-.95, -.38, .2, .6, .18, .04, wd); [box(-.95 + a, -.38, .03, .05, .16, .18, wd) for a in (-.22, .22)]; maud(-.8, -.36, .02, .62, 12, True, who="emile"); maud(-1.08, -.36, .02, .60, -8, True); maud(.35, -.55, .03, .62, -40, who="lucie"); box(1.0, -.7, .05, .3, .2, .13, mat(OCH)); point((-.35, -.7, .9), (1, .75, .45), 10, .3); [tube([(-.35 + .06 * math.sin(i), -.2 - .22 * i, .06), (-.35 + .06 * math.sin(i), -.21 - .22 * i, .065)], .11, mat((.7, .66, .58))) for i in range(6)]


def chaise():
    room((.55, .52, .44), (.46, .33, .22)); window(-2.28, .1, .8, 1.2, 1.3, (.95, .90, .78), True, 90); t = wood((.60, .40, .24)); table(.75, .35, 1.4, .85, .7, t); chair(-.55, .30, wood((.50, .28, .14)), 60); cap = mat((.24, .28, .30), .95); prim("uv_sphere", (-.52, .32, .49), (.15, .14, .06), cap); cyl(-.60, .24, .455, .12, .015, cap); rd = mat((.52, .26, .13), .45); box(.45, .5, .7, .42, .18, .26, rd); box(.38, .405, .74, .2, .012, .18, mat((.85, .74, .5), 1, bump=1, bs=80), bev=0); ball(.56, .40, .86, .025, mat(CRE)); ball(.56, .40, .77, .025, mat(CRE)); tube([(.6, .55, .95), (.75, .6, 1.3)], .006, mat((.7, .7, .7), .2, metal=1)); cyl(.95, .2, .7, .055, .11, mat((.92, .9, .84), .4)); box(1.15, .5, .7, .28, .2, .02, mat((.95, .93, .86)), 12)
    box(.9, 1.42, 1.2, .5, .04, .65, wood((.45, .28, .15))); box(.9, 1.40, 1.25, .4, .03, .55, mat((.62, .56, .46))); box(-.9, 1.3, 0, .9, .3, 1.0, t); [cyl(-1.15 + .25 * i, 1.28, 1.0, .06, .14 + .05 * i, mat(c, .4)) for i, c in enumerate((OCH, BLU, CRE))]; maud(1.75, -.55, 0, 1.25, -72, arm=0)


def escalier():
    room((.86, .78, .66), (.62, .46, .30), h=2.9); window(-2.28, -.1, .7, 1.3, 1.7, (.75, .88, .98), True, 60); w, e = wood((.76, .50, .26), (.66, .40, .19)), wood((.58, .34, .16), (.5, .27, .12)); L = []; n = 14
    for i in range(n):
        t = i / (n - 1); a = t * 1.5; x, y, z = -.75 + 2.35 * math.sin(a), -.95 + 1.75 * (1 - math.cos(a)), .10 + 1.85 * t; g = math.atan2(1.75 * math.sin(a), 2.35 * math.cos(a)); L.append((x, y, z, -math.sin(g), math.cos(g)))
        box(x, y, z, .30, .86, .055, w, math.degrees(g), bev=.012); box(x - .12 * math.cos(g), y - .12 * math.sin(g), z - .13, .025, .80, .14, mat(CRE, .7), math.degrees(g), bev=0)
    for s in (-.42, .42): tube([(x + dx * s, y + dy * s, z - .05) for x, y, z, dx, dy in L], .06, e)
    tube([(x + dx * .42, y + dy * .42, z + .55) for x, y, z, dx, dy in L], .035, e); [tube([(x + dx * .42, y + dy * .42, z), (x + dx * .42, y + dy * .42, z + .55)], .010, mat((.12, .12, .13), .4)) for x, y, z, dx, dy in L]; ball(L[0][0] + L[0][3] * .42, L[0][1] + L[0][4] * .42, .66, .05, e)
    box(1.75, 1.25, 1.98, 1.1, .55, .08, w); q = random.Random(5); [box(-1.75 + .55 * k, 1.36, .32 * r, .5, .22, .03, e) for k in range(2) for r in range(1, 7)]; [box(-1.96 + .55 * k + .055 * i, 1.33, .32 * r + .03, .042, .16, q.uniform(.17, .25), mat(q.choice((RED, OCH, BLU, CRE, (.3, .45, .3))))) for k in range(2) for r in range(1, 7) for i in range(8)]; maud(-1.45, -.45, 0, 1.2, 50, arm=.2); x, y, z, *_ = L[4]; maud(x + .02, y - .12, z + .04, .72, -35, True, 1, "lucie"); box(x - .12, y - .36, z + .30, .2, .13, .02, mat((.95, .4, .2)), -35)


def gare():
    st = mat((.58, .54, .52), .9, bump=.3, bs=10); box(0, -.45, -.3, 4.8, 1.7, .3, st, bev=.04); box(0, .75, -.42, 4.8, .9, .2, mat((.38, .34, .33), .95, col2=(.5, .45, .42), sc=20, bump=1, bs=20)); box(0, .33, 0, 4.8, .1, .012, mat((.95, .8, .3))); [box(-2.3 + .33 * i, .82, -.22, .12, .8, .05, wood((.3, .2, .14))) for i in range(15)]; [box(0, y, -.17, 4.8, .05, .06, mat((.5, .5, .55), .3, metal=.9), bev=.005) for y in (.6, 1.05)]
    tr, gl = mat((.12, .42, .42), .35, coat=.5), mat((1, .84, .5), .3, 2.2); box(.95, .85, -.05, 2.8, .72, 1.15, tr, bev=.1); box(.95, .85, .42, 2.82, .73, .06, mat(CRE)); [box(-.12 + .5 * i, .48, .58, .34, .02, .32, gl, bev=.01) for i in range(5) if i != 2]; box(.88, .48, .02, .4, .02, .92, mat((.9, .55, .15), .4)); [cyl(x, .5, -.12, .15, .05, mat((.12, .12, .14)), rot=(90, 0, 0)) for x in (-.1, .3, 1.6, 2.0)]
    wd = wood(); box(-1.35, -.35, .3, 1.0, .3, .05, wd); [box(-1.35 + a, -.35, 0, .05, .26, .3, mat((.12, .12, .13))) for a in (-.4, .4)]; maud(-1.2, -.38, .0, 1.05, 14, True); box(-.55, -.45, 0, .55, .28, .26, wood((.6, .32, .15))); tube([(-.7, -.45, .27), (-.7, -.45, .34), (-.4, -.45, .34), (-.4, -.45, .27)], .018, mat((.15, .1, .08))); cyl(-1.95, -.1, 0, .025, 1.6, mat((.15, .2, .22))); cyl(-1.95, -.12, 1.55, .20, .07, mat((.95, .93, .86), .5), rot=(90, 0, 0)); [tube([(-1.95, -.17, 1.585), (-1.95 + a, -.17, 1.585 + b)], .012, mat((.1, .1, .1))) for a, b in ((.0, .13), (.08, .02))]; treeb(-1.75, 1.55, .9, (.86, .52, .16), .9); treeb(-.95, 1.75, .7, (.75, .36, .14), .7); treeb(2.1, 1.75, 1.1, (.84, .6, .2), .8)


for n in NAMES:
    reset(56); sun((46, 6, -36) if n in ("maison", "gare") else (50, 0, 30), (1, .86, .68), .9 if n in ("telephone", "palier") else 2.4); cam(5.3, 640, .72 if n in ("maison", "gare") else .92, 24, 14 if n in ("maison", "gare") else 24, ratio=.72)
    if n == "telephone": bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = .28
    globals()[n](); bpy.context.scene.render.filepath = f"{OUT}/s_{n}.png"; bpy.ops.render.render(write_still=True)
