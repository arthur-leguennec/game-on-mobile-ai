"""Toutes les pieces posees sur la vallee, meme camera et meme soleil que le socle, avec leur ombre.
blender -b -P art/objets.py -- <dossier> <debut de nom,...|k/n>   (k/n : une part sur n, pour paralleliser)"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
OUT, WHAT = sys.argv[sys.argv.index("--") + 1:][:2]
R = random.Random(1)
sin, cos, pi = math.sin, math.cos, math.pi
SN = 0                      # neige en cours
SE = 1
def M(c, r=.85, c2=None, ns=3, b=0, bs=9, sn=.7): return mat(c, r, c2, ns, b, bs, sn if SN else 0)

# ---------------------------------------------------------------- vegetation
def tronc(h, r, c="#6b4a33", x=0, y=0, tilt=0):
    prim("cone", (x + tilt * h / 2, y, h / 2), (1, 1, 1), M(c, .95, "#4d3527", 8, .5, 12), (0, math.degrees(tilt), 0), vertices=9, radius1=r, radius2=r * .6, depth=h)
def sapin(h, sd):
    R.seed(sd); tronc(h * .3, .05)
    m = [M(c, .9, d, 6, .8, 16, .75) for c, d in (("#33593f", "#24432f"), ("#3c6646", "#2a4c36"), ("#4a7650", "#335a3f"))]
    n = 5
    for i in range(n):
        t = i / (n - 1); z = h * (.2 + .62 * t); r = .36 * (1 - t * .78) * h / 1.2
        vv, ff = [(0, 0, z + h * .3 * (1 - t * .35))], []
        k = 18
        for j in range(k):
            a = j * 2 * pi / k + i; q = r * (1.08 if j % 2 else .74) * R.uniform(.9, 1.1)
            vv.append((cos(a) * q, sin(a) * q, z - (.07 if j % 2 else 0) * h + R.uniform(-.02, .02)))
        for j in range(k): ff.append((0, 1 + j, 1 + (j + 1) % k))
        mesh(vv, ff, m[min(2, i // 2)], True)
FEU = [[("#93b04c", "#6f9540"), ("#a9bf5a", "#7fa348")], [("#5f8a3c", "#456e34"), ("#769a42", "#567c38")], [("#c97b2c", "#a9502a"), ("#d9a03a", "#c06a2c")], None]
def branches(h, sd, n=9, c="#5a4335"):
    R.seed(sd); m = M(c, .95, sn=.55)
    for i in range(n):
        a, z = i * 2.4, h * R.uniform(.36, .62); l = h * R.uniform(.3, .46); up = R.uniform(.5, 1.1)
        for (s, da, l2) in ((0, 0, l), (.5, .7, l * .5), (.6, -.6, l * .5)):
            bx, by, bz = cos(a) * cos(up) * l * s, sin(a) * cos(up) * l * s, z + sin(up) * l * s
            d = Vector((cos(a + da) * cos(up), sin(a + da) * cos(up), sin(up))) * l2
            o = prim("cone", (bx + d.x / 2, by + d.y / 2, bz + d.z / 2), (1, 1, 1), m, vertices=5, radius1=.02 if s else .03, radius2=.005, depth=l2)
            o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
def feuillu(h, sd, large=1.0, tr=.055, cols=None, n=8):
    tronc(h * .5, tr, "#74533a")
    if SE == 3: return branches(h, sd, 9 if large < 1.3 else 15)
    R.seed(sd); C = (cols or FEU[SE]); ms = [M(c, .9, d, 7, 1.0, 15) for c, d in C]
    blob((0, 0, h * .66), (.30 * h * large, .30 * h * large, .27 * h), ms[0], sd, .34, 2.1)
    for i in range(n):
        a = i * 2.4; q = .24 * h * large * R.uniform(.7, 1.1)
        blob((cos(a) * q, sin(a) * q, h * R.uniform(.48, .82)), (.17 * h * large, .17 * h * large, .15 * h), ms[i % 2], sd + i, .36, 2.4, 3)
def souche(x=0, y=0, k=1):
    prim("cone", (x, y, .06 * k), (1, 1, 1), M("#6b4a33", .95, "#4d3527", 9, .6), vertices=11, radius1=.105 * k, radius2=.075 * k, depth=.12 * k)
    prim("cylinder", (x, y, .122 * k), (1, 1, 1), M("#d2a873", .8, "#b98a58", 16, sn=.9), vertices=11, radius=.07 * k, depth=.008)
    for i in range(4):
        a = i * 1.6 + .5; prim("cone", (x + cos(a) * .11 * k, y + sin(a) * .11 * k, .02), (1, .5, .5), M("#5b3f2d"), (0, 90, math.degrees(a)), vertices=6, radius1=.04 * k, radius2=.005, depth=.16 * k)
# ---------------------------------------------------------------- parcelles
def hexa(r, m, z=.012, irr=.06, sd=1, sy=1.0):
    R.seed(sd); n = 42; vv = [(0, 0, z)]
    for i in range(n):
        a = i * 2 * pi / n; h = r * cos(pi / 6) / cos((a % (pi / 3)) - pi / 6)
        q = h * .7 + r * .93 * .3 + R.uniform(-irr, irr) * .5; vv.append((cos(a) * q, sin(a) * q * sy, 0))
    return mesh(vv, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], m)
def inside(x, y, r=.74): return abs(x) < r * .98 and abs(y) + abs(x) * .5 < r * 1.02
def champ(v):
    a = [.35, -.5][v]; ca, sa = cos(a), sin(a)
    terre = [("#7a563b", "#694730"), ("#8f6a40", "#7b5836"), ("#6b4631", "#583827"), ("#e4e9f1", "#cbd5e2")][SE]
    hexa(.84, M(terre[0], .95, terre[1], 9, .6, 20), sd=v)
    R.seed(5 + v); ms = M(terre[1], .95, bs=20, b=.6)
    ble = [[M(c, .8) for c in cs] for cs in (("#8fb54a", "#6f9b3f"), ("#e0b545", "#c9972f", "#efcf6a"), ("#c9a75c", "#a98848"), ("#a08f6e", "#8a7a5c"))][SE]
    vv, ff = [[] for _ in ble], [[] for _ in ble]
    for i in range(-7, 8):
        o = i * .115; pts = [(t * .06 * ca - o * sa, t * .06 * sa + o * ca) for t in range(-15, 16)]; pts = [p for p in pts if inside(*p, .72)]
        if len(pts) < 3: continue
        A, B = pts[0], pts[-1]; l = math.hypot(B[0] - A[0], B[1] - A[1])
        prim("cylinder", ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, .012), (1, .55, 1), ms, (90, 0, math.degrees(a) + 90), vertices=8, radius=.045, depth=l)
        n = [5, 13, 1, 1][SE]; hh = [.09, .24, .05, .07][SE]
        for p in pts:
            for _ in range(n):
                if SE > 1 and R.random() < .5: continue
                x, y = p[0] + R.uniform(-.035, .035), p[1] + R.uniform(-.035, .035); k = R.randrange(len(ble)); w = [.012, .012, .009, .008][SE]; b = R.uniform(0, 3.14); h = hh * R.uniform(.7, 1.1); q = len(vv[k])
                vv[k] += [(x - cos(b) * w, y - sin(b) * w, .02), (x + cos(b) * w, y + sin(b) * w, .02), (x + cos(b) * w * 1.6 + h * .15, y + sin(b) * w * 1.6, h), (x - cos(b) * w * 1.6 + h * .15, y - sin(b) * w * 1.6, h)]; ff[k].append((q, q + 1, q + 2, q + 3))
    for k in range(len(ble)):
        if ff[k]: mesh(vv[k], ff[k], ble[k], False)
def barriere(pts, m, h=.12):
    for i, p in enumerate(pts):
        prim("cylinder", (p[0], p[1], h / 2), (1, 1, 1), m, vertices=6, radius=.016, depth=h)
        if i:
            q = pts[i - 1]; d = Vector((p[0] - q[0], p[1] - q[1], 0)); 
            for z in (.45, .85):
                o = prim("cube", ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h * z), (1, 1, 1), m, (0, 0, math.degrees(math.atan2(d.y, d.x))), False, 0, size=1); o.dimensions = (d.length, .012, .02)
def pre():
    g = [("#9dbb55", "#83a94a"), ("#a7b252", "#8ba048"), ("#b7a04c", "#9c8a44"), ("#dfe6ef", "#c8d3e1")][SE]
    hexa(.83, M(g[0], .95, g[1], 4, .5, 24), sd=3); m = M("#94785a", .9, sn=.6)
    P = [(cos(i * pi / 9 + .3) * .74 * (.94 + .05 * cos(6 * (i * pi / 9 + .3))), sin(i * pi / 9 + .3) * .70) for i in range(16)]
    barriere(P, m)
    R.seed(2); fl = [M(c) for c in ("#f4ecd8", "#e2b73f", "#c96f86")]
    if SE < 2:
        for i in range(34):
            x, y = R.uniform(-.6, .6), R.uniform(-.55, .55); prim("ico_sphere", (x, y, .03), (.016, .016, .012), R.choice(fl), subdivisions=1)
def lande():
    R.seed(7); c = [("#7f8f4a", "#a65f86"), ("#7d8446", "#a86a92"), ("#8a6a3c", "#a5502e"), ("#8a7f6c", "#b7ab96")][SE]
    for i in range(9):
        a, q = i * 2.4, .16 * math.sqrt(i) + .05; s = R.uniform(.06, .11); blob((cos(a) * q * 1.25, sin(a) * q, s * .5), (s * 1.3, s * 1.2, s), M(c[0], .95, c[1], 14, 1, 24, .55), i, .4, 3, 3)
def eboulis():
    hexa(.8, M("#8b7460", .95, "#6b5848", 6, .9, 14), sd=8, irr=.2); R.seed(4)
    for i in range(34):
        a, q = i * 2.4, .118 * math.sqrt(i); s = R.uniform(.04, .15) * (1 if i % 7 else 1.5); blob((cos(a) * q, sin(a) * q, s * .4), (s, s * .85, s * .8), M(R.choice(["#a19484", "#8a7d70", "#b3a590"]), .9, bs=12, b=.5), i, .35, 1.3, 2)
    prim("cone", (.1, -.25, .1), (1, 1, 1), M("#6b4a33"), (75, 0, 60), vertices=8, radius1=.05, radius2=.02, depth=.7)
def labour_cut():
    R.seed(6)
    for x, y in ((-.42, .25), (.1, .42), (.48, .1), (-.12, -.05), (-.5, -.28), (.3, -.38)): souche(x + R.uniform(-.05, .05), y, R.uniform(.8, 1.15))
# ---------------------------------------------------------------- maisons
MURS = ["#e7d9bd", "#dcc4a0", "#c9b8a4", "#e3cfc0", "#d6cdb6"]
def toit(x, y, z, w, d, h, m, rz=0, over=.05):
    a = math.radians(rz); W2, D2 = w / 2 + over, d / 2 + over
    v = [(-W2, -D2, 0), (W2, -D2, 0), (W2, D2, 0), (-W2, D2, 0), (-W2, 0, h), (W2, 0, h)]
    v += [(p[0], p[1], p[2] - .035) for p in v]
    v = [(x + p[0] * cos(a) - p[1] * sin(a), y + p[0] * sin(a) + p[1] * cos(a), z + p[2]) for p in v]
    f = [(0, 1, 5, 4), (2, 3, 4, 5), (6, 10, 11, 7), (8, 11, 10, 9), (0, 6, 7, 1), (2, 8, 9, 3), (0, 4, 10, 6), (4, 3, 9, 10), (1, 7, 11, 5), (5, 11, 8, 2)]
    return mesh(v, f, m, False)
def tuiles(c, c2): 
    m = M(c, .85, c2, 14, .7, 26, .85); return m
def pignon(x, y, z, w, d, h, m, rz=0):
    a = math.radians(rz); v = [(-w / 2, -d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, 0, h), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (w / 2, 0, h)]
    v = [(x + p[0] * cos(a) - p[1] * sin(a), y + p[0] * sin(a) + p[1] * cos(a), z + p[2]) for p in v]; mesh(v, [(0, 2, 1), (3, 4, 5)], m, False)
def maison(x, y, w, d, h, rh, mur="#e7d9bd", tu=("#a5523a", "#8a4030"), rz=0, fen=2, porte="#7a3b34", vol="#5d7f86", etages=1, chem=1, lum=1):
    mm = M(mur, .9, tuple(k * .84 for k in srgb(mur)), 5, .3, 14, sn=0); box(x, y, 0, w, d, h, mm, rz); pignon(x, y, h, w, d, rh, mm, rz); toit(x, y, h, w, d, rh, tuiles(*tu), rz)
    a = math.radians(rz)
    def L(px, py): return x + px * cos(a) - py * sin(a), y + px * sin(a) + py * cos(a)
    gl = mat("#ffd98a", .3, emit=.55) if lum else M("#3d4650", .2, sn=0); 
    px, py = L(-w * .5 + w * .5 / (fen + 1) if fen > 1 else 0, -d / 2 - .006); 
    n = fen + 1
    for e_ in range(etages):
        hz = h / etages; 
        for i in range(n):
            q = -w / 2 + w * (i + .5) / n; X, Y = L(q, -d / 2 - .004)
            if e_ == 0 and i == n // 2: box(X, Y, 0, .10, .02, min(.2, h * .62), M(porte, .7, sn=0), rz, 0); continue
            box(X, Y, hz * e_ + hz * .38, .075, .012, .095, gl, rz, 0)
            for s in (-1, 1): X2, Y2 = L(q + s * .062, -d / 2 - .008); box(X2, Y2, hz * e_ + hz * .38 - .006, .036, .016, .107, M(vol, .7, sn=0), rz, 0)
    if chem: X, Y = L(w * .28, d * .12); box(X, Y, h + rh * .35, .085, .085, rh * .75 + .08, M("#a98f7c", .9, b=.4), rz)
    return L
def village(v):
    T = [("#a5523a", "#8a4030"), ("#8f4a3c", "#6e3a33"), ("#6f6a70", "#57535b"), ("#b2673f", "#94502f"), ("#7d5a48", "#614437")]
    R.seed(20 + v)
    for i, (x, y, rz, k) in enumerate([[(-.32, .2, 12, 1), (.32, .02, -14, .92), (-.2, -.36, 4, .85)], [(.02, .24, -6, 1.12), (-.42, -.2, 16, .8), (.38, -.3, -10, .86)], [(-.36, .1, 80, .92), (.26, .26, -4, 1), (.12, -.34, 9, .88)]][v]):
        c = (i + v * 2) % 5; maison(x, y, .46 * k, .32 * k, .25 * k, .2 * k, MURS[c], T[c], rz, 2, ["#7a3b34", "#4c6b5a", "#6a5a86"][i % 3], ["#5d7f86", "#8a4a3c", "#6d8a5a"][(i + v) % 3])
def nous(n):
    """notre maison, quatre ages : cabane, maison, ferme, grande maison"""
    st = "#cbbba4"
    if n == 1:
        maison(0, .06, .62, .42, .24, .26, "#a98a64", ("#b89a5e", "#957a48"), -6, 2, "#6b4a33", "#7a5b40"); tas(-.48, -.12); 
    elif n == 2:
        maison(0, .08, .78, .5, .32, .3, "#e8dcc3", ("#a33a34", "#872e2c"), -6, 2, "#5b3a6a", "#3f6f78"); tas(-.56, -.1); maison(.55, .2, .3, .3, .2, .16, "#b69a74", ("#8b5a44", "#6b4436"), -6, 1, chem=0, lum=0)
    elif n == 3:
        maison(-.1, .1, .84, .54, .46, .32, "#eadfc8", ("#a8322f", "#8a2828"), -6, 3, "#5b3a6a", "#3f6f78", 2); maison(.56, .02, .5, .38, .3, .22, "#b69a74", ("#8b5a44", "#6b4436"), 74, 1, chem=0, lum=0); tas(-.66, -.14)
        box(-.1, -.3, 0, .7, .1, .05, M(st, .9, b=.4), -6)
    else:
        maison(-.12, .14, .92, .58, .62, .36, "#eee3cd", ("#a8322f", "#862626"), -6, 4, "#5b3a6a", "#3f6f78", 2); maison(.56, .0, .56, .4, .42, .24, "#dccbb0", ("#9a4038", "#7c332e"), 74, 2, "#5b3a6a", "#3f6f78", 2, 1)
        prim("cylinder", (-.68, .1, .4), (1, 1, 1), M("#d9c8ae", .9, b=.4, sn=0), vertices=16, radius=.17, depth=.8); prim("cone", (-.68, .1, .96), (1, 1, 1), tuiles("#a8322f", "#862626"), vertices=16, radius1=.22, radius2=.01, depth=.34)
        for i in range(8): blob((-.56 + i * .13, -.36, .05), (.07, .06, .06), M("#5d7f42", .9, "#48693a", 9, 1), i, .3, 2, 2)
def tas(x, y):
    m, c = M("#7a573c", .9), M("#d2a873", .8)
    for r in range(3):
        for i in range(4 - r):
            X = x + (i - (3 - r) / 2) * .066; Z = .034 + r * .058; prim("cylinder", (X, y, Z), (1, 1, 1), m, (90, 0, 0), vertices=8, radius=.033, depth=.2); prim("cylinder", (X, y - .101, Z), (1, 1, 1), c, (90, 0, 0), vertices=8, radius=.027, depth=.004)
def moulin():
    maison(.06, .14, .56, .44, .44, .28, "#cdbda3", ("#6f6a70", "#57535b"), 8, 2, etages=2); m = M("#7a573c", .85, sn=.4)
    for x in (-.31, -.23):
        prim("torus", (x, -.02, .26), (1, 1, 1), m, (0, 90, 0), major_radius=.27, minor_radius=.018, major_segments=24, minor_segments=6)
    for i in range(12):
        a = i * pi / 6; o = box(-.27, -.02 + cos(a) * .24, .26 + sin(a) * .24 - .04, .11, .015, .08, m, 0, 0); o.rotation_euler[0] = a
    prim("cylinder", (-.2, -.02, .26), (1, 1, 1), m, (0, 90, 0), vertices=8, radius=.03, depth=.3)
def scierie():
    m = M("#8e6e4e", .9, "#75573c", 9, .5, 20, 0); t = tuiles("#7a6a5c", "#5f5248")
    for x in (-.42, .0, .42):
        for y in (.32, -.08): box(x, y, 0, .05, .05, .36, m)
    toit(0, .12, .36, .92, .46, .2, t); box(0, .12, 0, .7, .14, .12, m); prim("cylinder", (.05, .12, .16), (1, 1, 1), M("#cfd3d6", .3, sn=0), (90, 0, 0), vertices=24, radius=.13, depth=.01)
    c = M("#d2a873", .8)
    for r in range(3):
        for i in range(5 - r): X = -.3 + (i - (4 - r) / 2) * .09; prim("cylinder", (X, -.42, .045 + r * .078), (1, 1, 1), M("#7a573c", .9), (90, 0, 0), vertices=9, radius=.044, depth=.36); prim("cylinder", (X, -.601, .045 + r * .078), (1, 1, 1), c, (90, 0, 0), vertices=9, radius=.036, depth=.004)
    for k in range(4): box(.4, -.42, k * .045, .3, .3, .03, c, k * 3)
def chapelle():
    maison(.06, .06, .44, .66, .36, .3, "#ece3d0", ("#6f6a70", "#57535b"), 90, 1, chem=0, lum=0); w = M("#ece3d0", .9, "#d2c5ac", 5, .3, sn=0)
    box(-.34, .06, 0, .24, .24, .74, w); prim("cone", (-.34, .06, .92), (1, 1, 1), tuiles("#6f6a70", "#57535b"), (0, 0, 45), False, vertices=4, radius1=.21, radius2=0, depth=.4)
    box(-.34, -.062, .5, .1, .02, .14, M("#3a3236", sn=0), 0, 0); o = M("#d8a93c", .3, sn=0); box(-.34, .06, 1.1, .018, .018, .17, o); box(-.34, .06, 1.2, .09, .018, .018, o)
    box(.1, -.17, 0, .1, .02, .2, M("#7a3b34", sn=0), 0, 0); prim("cylinder", (.1, -.172, .3), (1, 1, 1), mat("#ffd98a", emit=.6), (90, 0, 0), vertices=14, radius=.05, depth=.01)
def ecole():
    maison(0, .1, .86, .42, .34, .24, "#ead9b6", ("#a5523a", "#8a4030"), 0, 4, "#3f6f78", "#8a4a3c", chem=0); w = M("#ead9b6", sn=0); box(0, .1, .5, .13, .13, .22, w); prim("cone", (0, .1, .81), (1, 1, 1), tuiles("#a5523a", "#8a4030"), (0, 0, 45), False, vertices=4, radius1=.13, radius2=0, depth=.2)
    prim("uv_sphere", (0, .03, .62), (.035, .035, .045), M("#d8a93c", .3, sn=0)); barriere([(-.5, -.42), (-.25, -.44), (.0, -.44), (.25, -.44), (.5, -.42)], M("#e8e0cc", sn=.4), .1)
def auberge():
    maison(-.04, .12, .74, .48, .5, .3, "#d9a066", ("#7d4a3c", "#61382f"), -4, 3, "#4c6b5a", "#4c6b5a", 2); box(.42, -.2, .34, .02, .2, .02, M("#3a3236", sn=0)); box(.42, -.25, .2, .02, .13, .13, M("#a8322f", sn=0)); m = M("#9a7550")
    for x in (-.3, .18): box(x, -.36, .09, .26, .1, .02, m); box(x, -.36, 0, .04, .04, .09, m); box(x, -.45, .05, .26, .05, .016, m)
    for i in range(3): prim("cylinder", (-.52, -.08 - i * .0 + i * .0, .07 + i * .0), (1, 1, 1), M("#7a573c"), vertices=12, radius=.06, depth=.14)
def rail():
    maison(-.1, .22, .7, .34, .36, .2, "#e2cdb2", ("#7a4238", "#5e322c"), 0, 3, "#3f6f78", "#3f6f78"); box(-.1, -.06, 0, 1.0, .18, .05, M("#b3a794", .9, b=.4)); g = M("#7b7068", .95, "#5f554e", 12, 1, 24)
    box(0, -.32, 0, 1.6, .26, .03, g, bevel=.02); m, a = M("#5e4636", sn=.4), M("#a9adb0", .35, sn=0)
    for i in range(14): box(-.75 + i * .115, -.32, .03, .045, .22, .018, m)
    for y in (-.38, -.26): box(0, y, .048, 1.6, .016, .018, a, bevel=0)
    prim("cylinder", (.32, .0, .3), (1, 1, 1), M("#3a3236"), vertices=8, radius=.012, depth=.5); prim("cylinder", (.32, -.02, .5), (1, 1, 1), M("#f3ead6", sn=0), (90, 0, 0), vertices=16, radius=.06, depth=.03)
def train():
    n, r = M("#2f3a40", .4), M("#a8322f", .5); w = M("#1f2427", .5)
    prim("cylinder", (.36, 0, .15), (1, 1, 1), n, (0, 90, 0), vertices=16, radius=.075, depth=.34); box(.14, 0, .07, .16, .17, .22, r); box(.14, 0, .29, .2, .2, .02, n); prim("cone", (.47, 0, .27), (1, 1, 1), n, (180, 0, 0), vertices=10, radius1=.045, radius2=.025, depth=.12); prim("uv_sphere", (.33, 0, .24), (.04, .04, .04), M("#d8a93c", .3))
    for k, c in ((-.2, "#8a5a3c"), (-.6, "#3f6f78")): box(k, 0, .06, .36, .16, .18, M(c, .6)); box(k, 0, .24, .38, .18, .02, n); [box(k + d, -.082, .13, .06, .01, .07, mat("#ffe2a0", emit=.5), 0, 0) for d in (-.1, 0, .1)]
    for x in (.46, .34, .22, .1, -.08, -.32, -.48, -.72):
        prim("cylinder", (x, -.08, .04), (1, 1, 1), w, (90, 0, 0), vertices=12, radius=.04, depth=.02)
def mine():
    blob((0, .28, .1), (.72, .4, .62), M("#7d756c", .95, "#5f5852", 4, 1, 7), 3, .4, 1.3); b = M("#7a573c", .9)
    box(0, -.12, 0, .3, .1, .3, M("#17120f", sn=0)); box(-.17, -.17, 0, .05, .06, .34, b); box(.17, -.17, 0, .05, .06, .34, b); box(0, -.17, .33, .46, .07, .05, b); box(0, -.45, 0, .16, .6, .015, M("#5e4636")); 
    box(.0, -.5, .03, .15, .2, .11, M("#6a6f73", .5)); blob((0, -.5, .14), (.07, .09, .05), M("#3a3236"), 1); prim("cone", (.42, -.28, .1), (1, 1, 1), M("#6a5f58", .95, "#4a423e", 9, 1), vertices=16, radius1=.26, radius2=.02, depth=.26)
def ruine():
    m = M("#b3a48e", .95, "#8f826f", 6, .8, 14); box(-.3, .1, 0, .08, .5, .34, m); box(-.05, .33, 0, .5, .08, .46, m); box(.24, .2, 0, .08, .3, .2, m); box(-.2, -.18, 0, .2, .07, .14, m); R.seed(3); L = M("#5d7f42", .9, "#48693a", 9, 1)
    for i in range(14): s = R.uniform(.03, .07); blob((R.uniform(-.3, .5), R.uniform(-.4, .2), s * .4), (s, s, s * .7), m, i, .3, 1.4, 2)
    for x, y, z in ((-.3, .0, .3), (0, .3, .42), (.2, .32, .3), (.1, 0, .03)): blob((x, y, z), (.12, .08, .08), L, int(x * 9) + 5, .4, 2.6, 3)
def ruches():
    for i, (x, y) in enumerate(((-.38, .1), (-.12, .2), (.15, .12), (.4, .2), (-.2, -.2), (.12, -.24))):
        box(x, y, 0, .16, .14, .05, M("#7a573c")); 
        for k in range(4): prim("torus", (x, y, .08 + k * .042), (1, 1, 1), M("#d9b15c", .9), major_radius=.062 * (1 - (k / 4.6) ** 2), minor_radius=.027, major_segments=16, minor_segments=6)
        prim("uv_sphere", (x, y, .22), (.04, .04, .03), M("#d9b15c", .9)); prim("cylinder", (x, y - .088, .085), (1, 1, 1), M("#2c211c", sn=0), (90, 0, 0), vertices=8, radius=.015, depth=.01)
def verger():
    hexa(.8, M(*[("#93b450", .95, "#7fa748"), ("#9fae50", .95, "#87a048"), ("#b39a4a", .95, "#9c8a44"), ("#dfe6ef", .95, "#c8d3e1")][SE], 4, .5, 24), sd=3); R.seed(3); C = [[("#f3dfe0", "#e6b4bd"), ("#fbf1ec", "#eec7cc")], None, None, None][SE]
    for j, (x, y) in enumerate((x * .46 + (.12 if y else -.1), y * .42 - .02) for y in (1, 0, -1) for x in (-1, 0, 1)):
        o0 = set(bpy.data.objects); feuillu(.42, j, 1.15, .028, C, 4)
        if SE in (1, 2):
            for k in range(7): a = k * .9; prim("ico_sphere", (cos(a) * .12, sin(a) * .12 - .03, .27 + .05 * (k % 3)), (.02, .02, .02), M("#c4382e", .4), subdivisions=2)
        for o in set(bpy.data.objects) - o0: o.location.x += x; o.location.y += y
def tombes():
    m = M("#b6aea2", .9, "#938b80", 6, .5); R.seed(4)
    for i, (x, y) in enumerate(((-.42, .22), (-.14, .28), (.16, .22), (.44, .28), (-.3, -.08), (.0, -.05), (.32, -.1), (-.12, -.36), (.2, -.38))):
        t = R.uniform(-7, 7)
        if i % 3 == 1: box(x, y, 0, .035, .035, .26, m, t); box(x, y, .15, .15, .03, .035, m, t)
        else: box(x, y, 0, .12, .04, .15, m, t); prim("cylinder", (x, y, .15), (1, 1, 1), m, (90, 0, t), vertices=20, radius=.06, depth=.04)
        blob((x, y - .13, 0), (.07, .13, .03), M("#7d8f4e" if SE < 3 else "#dfe6ef", .95), i, .2, 2, 2)
def muret():
    m = [M(c, .95, b=.5) for c in ("#b3a690", "#998c79", "#c4b8a2")]; R.seed(9)
    for r in range(3):
        y0 = .34 - r * .36
        for k in range(3):
            for i in range(13): s = R.uniform(.05, .066); blob((-.72 + i * .12 + (k % 2) * .06, y0 + .05 * sin(i * .5), .035 + k * .06), (s * 1.2, s * .8, s * .7), R.choice(m), i + k * 20, .22, 1.3, 2)
def digue():
    m = M("#8f7d5e", .95, "#75654b", 7, .8, 16); 
    prim("cylinder", (0, 0, -.02), (1, .62, 1), m, (0, 90, 25), vertices=20, radius=.22, depth=1.5); w = M("#6b4a33", .9)
    for i in range(12): t = -.68 + i * .124; prim("cylinder", (t * .9 + .09, t * .42 - .2, .12), (1, 1, 1), w, vertices=7, radius=.026, depth=.26)
def saules():
    for j, (x, y, h) in enumerate(((-.36, .16, .72), (.3, .24, .8), (.05, -.26, .66))):
        tronc(h * .5, .06, "#7a6147", x, y); R.seed(j); c = [("#a3bd5e", "#86a84e"), ("#8aa552", "#6d8f46"), ("#d0aa48", "#b38a3a"), ("#8f7a50", "#a48c5c")][SE]; m = M(c[0], .9, c[1], 8, .6, 16, .3)
        if SE < 3: blob((x, y, h * .68), (.2, .2, .15), m, j, .3, 2.2, 3)
        for i in range(34 if SE < 3 else 22):
            a = i * 2.4; q = .1 + .13 * R.random(); l = h * R.uniform(.35, .6); prim("cone", (x + cos(a) * q * 1.2, y + sin(a) * q * 1.2, h * .74 - l / 2), (1, 1, 1), m, (R.uniform(-6, 6) + 180, R.uniform(-6, 6), 0), vertices=5, radius1=.026 if SE < 3 else .01, radius2=.006, depth=l)
def bache():
    p = mat("#dfeae6", .15, snow=.7 if SN else 0)
    for y in (.32, 0, -.32):
        prim("cylinder", (0, y, .0), (1, 1, .9), p, (0, 90, 0), vertices=24, radius=.15, depth=1.0)
        for i in range(6): prim("torus", (-.5 + i * .2, y, 0), (1, 1, .9), M("#9aa3a0", .4), (0, 90, 0), major_radius=.152, minor_radius=.007, major_segments=24, minor_segments=5)
def chene():
    global R
    feuillu(1.75, 5, 1.3, .15, None, 16); m = M("#74533a", .95, "#553b2a", 8, .6)
    for i in range(6): a = i * 1.05; prim("cone", (cos(a) * .2, sin(a) * .2, .03), (1, .6, .6), m, (0, 90, math.degrees(a)), vertices=7, radius1=.08, radius2=.01, depth=.34)
# ---------------------------------------------------------------- vivant et petites choses
def mouton():
    w = M("#efe6d4", .95, "#d8ccb6", 12, 1, 22); d = M("#4a3b36"); blob((0, 0, .1), (.1, .062, .066), w, 2, .25, 3, 3); prim("uv_sphere", (.11, 0, .12), (.036, .026, .03), d)
    for x in (-.05, .05):
        for y in (-.03, .03): prim("cylinder", (x, y, .025), (1, 1, 1), d, vertices=6, radius=.01, depth=.06)
def vache():
    w = M("#a2653c", .8, "#efe0c8", 5, sn=0); d = M("#5b3a2a"); prim("cube", (0, 0, .15), (.13, .065, .07), w, size=2, bevel=.05); box(.17, 0, .14, .08, .07, .08, w); box(.215, 0, .14, .03, .055, .045, M("#e8c7ae"))
    for x in (-.09, .09):
        for y in (-.045, .045): box(x, y, 0, .03, .03, .1, w)
    for y in (-.04, .04): prim("cone", (.17, y, .24), (1, 1, 1), M("#efe6d4"), vertices=6, radius1=.01, radius2=.002, depth=.05)
def santon(c, c2, h):
    """une silhouette de villageois"""
    prim("cone", (0, 0, .09), (1, .8, 1), M(c, .8), vertices=14, radius1=.06, radius2=.032, depth=.18); prim("uv_sphere", (0, 0, .205), (.032, .032, .036), M("#e2b48e", sn=0)); 
    if h: prim("cylinder", (0, 0, .232), (1, 1, 1), M(c2), vertices=14, radius=.052, depth=.01); prim("cylinder", (0, 0, .247), (1, 1, 1), M(c2), vertices=12, radius=.03, depth=.035)
    else: blob((0, .008, .215), (.039, .038, .036), M(c2), 1, .05, 2, 2)
    for s in (-1, 1): o = prim("cylinder", (s * .046, -.005, .115), (1, 1, 1), M(c, .8), (0, s * 14, 0), vertices=7, radius=.014, depth=.1)
def foin():
    m = M("#d9b15c", .95, "#b98f42", 14, 1, 24); prim("cone", (0, 0, .14), (1, 1, 1), m, vertices=18, radius1=.13, radius2=.09, depth=.28); prim("cone", (0, 0, .35), (1, 1, 1), m, vertices=18, radius1=.13, radius2=.01, depth=.16)
def charrette():
    m = M("#8e6a48", .9); box(0, 0, .1, .28, .17, .08, m); [prim("torus", (0, y, .08), (1, 1, 1), m, (90, 0, 0), major_radius=.075, minor_radius=.012, major_segments=18, minor_segments=5) for y in (-.1, .1)]; [box(.24, y, .11, .24, .015, .015, m) for y in (-.06, .06)]; blob((0, 0, .2), (.13, .08, .07), M("#d9b15c", .95, "#b98f42", 14, 1, 24), 1, .3)
def tracteur():
    r, n = M("#b5352c", .4), M("#22201f", .7); box(.08, 0, .09, .24, .1, .09, r); box(-.09, 0, .07, .1, .13, .06, r); box(-.08, 0, .22, .13, .13, .015, r); [box(-.08 + dx, dy, .1, .012, .012, .12, n) for dx in (-.05, .05) for dy in (-.05, .05)]; prim("cylinder", (.1, .03, .22), (1, 1, 1), n, vertices=8, radius=.01, depth=.1)
    for x, q in ((-.1, .085), (.15, .05)):
        for y in (-.085, .085): prim("cylinder", (x, y, q), (1, 1, 1), n, (90, 0, 0), vertices=18, radius=q, depth=.04); prim("cylinder", (x, y - .021, q), (1, 1, 1), M("#d8a93c"), (90, 0, 0), vertices=12, radius=q * .5, depth=.004)
def voiture():
    c, n = M("#7f9fae", .3), M("#22201f", .7); prim("cube", (0, 0, .085), (.15, .07, .04), c, size=2, bevel=.03); prim("cube", (-.01, 0, .14), (.085, .06, .035), M("#cfe0e4", .1), size=2, bevel=.025); box(-.01, 0, .17, .12, .1, .012, c)
    for x in (-.09, .09):
        for y in (-.065, .065): prim("cylinder", (x, y, .04), (1, 1, 1), n, (90, 0, 0), vertices=14, radius=.038, depth=.03)
def poteau():
    m = M("#7a6250", .9); prim("cylinder", (0, 0, .42), (1, 1, 1), m, vertices=8, radius=.02, depth=.84); box(0, 0, .74, .26, .025, .025, m); [prim("cylinder", (x, 0, .78), (1, 1, 1), M("#e8efe8", .2), vertices=8, radius=.012, depth=.04) for x in (-.11, 0, .11)]
def eolienne():
    m = M("#eef0ee", .4); prim("cone", (0, 0, .8), (1, 1, 1), m, vertices=14, radius1=.045, radius2=.025, depth=1.6); prim("uv_sphere", (0, -.03, 1.6), (.045, .07, .045), m)
def pont():
    m = M("#b9aa94", .95, "#988b77", 6, .7, 14); n = 16; vv, ff = [], []
    for i in range(n + 1):
        t = i / n; x = -.78 + 1.56 * t; z = .06 + .24 * sin(pi * t); b = max(-.05, .02 + .24 * sin(pi * clampf((t - .2) / .6)) - .05) if .2 < t < .8 else -.05
        for y in (-.17, .17): vv += [(x, y, z), (x, y, b)]
        if i: k = i * 4; ff += [(k - 4, k, k + 2, k - 2), (k - 4, k - 3, k + 1, k), (k - 2, k + 2, k + 3, k - 1), (k - 3, k - 1, k + 3, k + 1)]
    mesh(vv, ff, m, False)
    for y in (-.17, .17):
        for i in range(15): t = (i + .5) / 15; box(-.78 + 1.56 * t, y, .05 + .24 * sin(pi * t), .1, .045, .075, m, 0, .01)
def clampf(v): return max(0, min(1, v))
def barrage():
    m = M("#b9b4aa", .9, "#a39e94", 4, .3); n = 24; vv, ff = [], []
    for i in range(n + 1):
        a = pi * (.18 + .64 * i / n); x, y = -cos(a) * 1.5, .9 - sin(a) * .9; vv += [(x, y, 1.0), (x, y + .12, 1.0), (x * .92, y - .16, 0), (x, y + .12, 0)]
        if i: k = i * 4; ff += [(k - 4, k, k + 1, k - 3), (k - 4, k - 2, k + 2, k)]
    mesh(vv, ff, m)
def lanterne():
    n = M("#4a2b22", .5); g = mat("#ffcf6a", .3, emit=1.6); prim("cylinder", (0, 0, .30), (1, 1, 1), n, vertices=8, radius=.015, depth=.6); box(.05, 0, .59, .14, .02, .02, n, 0, 0)
    prim("cylinder", (.1, 0, .47), (1, 1, 1), g, vertices=6, radius=.06, depth=.13, smooth=False); prim("cone", (.1, 0, .565), (1, 1, 1), n, vertices=6, radius1=.085, radius2=.012, depth=.07, smooth=False); prim("cylinder", (.1, 0, .40), (1, 1, 1), n, vertices=6, radius=.07, depth=.02)
# ---------------------------------------------------------------- objets retrouves dans la terre : legendes, chronique, ressources
def rel_arbre(): 
    tronc(.5, .13); m = M("#74533a", .95, "#553b2a", 8, .6)
    for i in range(7): a = i * .9; o = prim("cone", (cos(a) * .2, sin(a) * .2, .04), (1, 1, 1), m, (0, 100, math.degrees(a)), vertices=8, radius1=.07, radius2=.008, depth=.42)
    blob((.1, 0, .56), (.1, .1, .09), M("#93b04c", .9, "#6f9540", 7, 1), 1, .3, 2.4)
def rel_eau(): 
    m = M("#5b8f98", .3, "#8a5a3c", 3); prim("cone", (0, 0, .12), (1, 1, 1), m, vertices=28, radius1=.12, radius2=.24, depth=.24); prim("cone", (0, 0, .34), (1, 1, 1), m, vertices=28, radius1=.24, radius2=.11, depth=.2); prim("torus", (0, 0, .45), (1, 1, 1), m, major_radius=.12, minor_radius=.022); prim("torus", (.22, 0, .34), (1, 1, 1), m, (90, 0, 0), major_radius=.1, minor_radius=.022)
def rel_pierre():
    m = M("#b9aa94", .95, "#988b77", 6, .7, 14); v = [(-.24, 0, .42), (.24, 0, .42), (.15, 0, 0), (-.15, 0, 0)]; v = [(x, y0, z) for y0 in (-.12, .14) for x, y, z in v]; mesh(v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], m, False); prim("torus", (0, -.13, .24), (1, 1, 1), M("#7d7262"), (90, 0, 0), major_radius=.07, minor_radius=.014)
def rel_or():
    b = M("#8a5a3c", .7, "#6e452e", 5); blob((0, 0, .17), (.24, .2, .19), b, 1, .12); prim("torus", (0, 0, .33), (1, 1, 1), M("#d9b15c"), major_radius=.09, minor_radius=.022); prim("cone", (0, 0, .4), (1, 1, 1), b, (180, 0, 0), vertices=12, radius1=.14, radius2=.08, depth=.12)
    for x, y, a in ((.26, -.18, 0), (.14, -.27, 14), (-.16, -.25, 0)): prim("cylinder", (x, y, .02), (1, 1, 1), M("#e2b23c", .25), (a, 0, 0), False, vertices=28, radius=.08, depth=.022)
def rel_sang():
    prim("cube", (.0, 0, .30), (.055, .012, .2), M("#c3c9cc", .2), (0, 24, 0), size=2, bevel=.01); prim("cylinder", (-.12, 0, .05), (1, 1, 1), M("#5b2f2a", .6), (0, 24, 0), vertices=12, radius=.045, depth=.24); prim("cylinder", (-.065, 0, .155), (1, .6, 1), M("#d8a93c", .3), (0, 24, 0), vertices=12, radius=.08, depth=.03)
def rel_silence():
    b = M("#7a4a35", .7, "#5f3829", 7, .3); box(0, 0, 0, .46, .3, .2, b, 0, .02); prim("cylinder", (0, 0, .2), (1, 1, .55), b, (0, 90, 0), vertices=24, radius=.15, depth=.46); d = M("#d8a93c", .3)
    for x in (-.17, .17): box(x, 0, .0, .035, .31, .2, d); 
    box(0, -.155, .12, .08, .02, .1, d)
def rel_pardon():
    m = M("#c58a48", .8, "#9c6330", 5, .6, 12); blob((0, 0, .13), (.28, .22, .15), m, 2, .08); [box(x, -.03, .235, .025, .22, .02, M("#efd9a8"), 20, .008) for x in (-.13, 0, .13)]
def rel_exil():
    m, d = M("#7b4f36", .7, "#5c3927", 6, .4), M("#3b2820")
    blob((.1, 0, .075), (.19, .09, .085), m, 1, .06, 1.4); prim("cone", (-.07, 0, .23), (1, .85, 1), m, vertices=22, radius1=.095, radius2=.12, depth=.34); prim("torus", (-.07, 0, .4), (1, .85, 1), M("#a9784c", .8), major_radius=.112, minor_radius=.018)
    prim("cylinder", (-.07, 0, .398), (1, .85, 1), M("#1d1410"), vertices=22, radius=.1, depth=.012); box(.05, 0, 0, .46, .17, .03, d, 0, .02); [prim("cylinder", (.06 + i * .055, 0, .15 - .012 * i * i), (1, 1, 1), M("#e8dcc3"), (90, 0, 0), vertices=8, radius=.011, depth=.12) for i in range(3)]
def rel_table():
    m = M("#a9784c", .7, "#8a5d38", 5, .3); box(0, 0, .3, .62, .34, .045, m); [box(x, y, 0, .05, .05, .3, m) for x in (-.25, .25) for y in (-.12, .12)]; prim("cylinder", (-.1, 0, .355), (1, 1, 1), M("#efe6d4"), vertices=20, radius=.075, depth=.014); prim("cylinder", (.12, .02, .38), (1, 1, 1), M("#3f6f78"), vertices=14, radius=.035, depth=.08)
def rel_bete():
    m = M("#d8a93c", .3, "#b88a2c", 5); prim("cone", (0, 0, .17), (1, 1, 1), m, vertices=26, radius1=.2, radius2=.1, depth=.26); prim("uv_sphere", (0, 0, .29), (.105, .105, .08), m); prim("torus", (0, 0, .05), (1, 1, 1), m, major_radius=.2, minor_radius=.025); prim("torus", (0, 0, .4), (1, 1, 1), M("#5b3a2a"), (90, 0, 0), major_radius=.055, minor_radius=.018); prim("uv_sphere", (0, -.02, .02), (.045, .045, .045), M("#8a6424"))
def ic_pain(): rel_pardon()
def ic_bois(): tas(0, 0)
def ic_ecu():
    for i in range(4): prim("cylinder", (.012 * (i % 2), 0, .03 + i * .05), (1, 1, 1), M("#e2b23c", .3), smooth=False, vertices=32, radius=.17, depth=.042)
    prim("cylinder", (.2, -.2, .13), (1, 1, 1), M("#f0c552", .3), (62, 0, 20), False, vertices=32, radius=.15, depth=.035)
def ic_bras():
    m = M("#8e6a48", .7); prim("cylinder", (0, 0, .28), (1, 1, 1), m, (0, 35, 0), vertices=10, radius=.025, depth=.66); prim("cylinder", (0, 0.02, .28), (1, 1, 1), m, (0, -35, 0), vertices=10, radius=.025, depth=.66); f = M("#b9c0c3", .25)
    box(.2, 0, .46, .16, .04, .13, f, 0); box(-.2, .02, .48, .13, .03, .17, f)

S4, NG = (0, 1, 2, 3), (1, 3)
# nom : (fonction, saisons, largeur, bas, haut du cadre en unites ecran, ombre)
D = {}
def add(n, f, ss, w, b, t, sh=1): 
    for s in ss: D[n + (str(s) if len(ss) > 1 else "")] = (f, s, w, b, t, sh)
for i in (0, 1): add("sapin%d_" % i, lambda i=i: sapin([1.15, 1.0][i], i + 3), NG, 1.5, -.35, .95)
for i in (0, 1): add("feu%d_" % i, lambda i=i: feuillu([.95, .82][i], i * 7 + 1, [1, 1.2][i]), S4, 1.5, -.35, .85)
add("souches", labour_cut, (1,), 1.7, -.55, .6)
for v in (0, 1): add("champ%d_" % v, lambda v=v: champ(v), S4, 1.9, -.85, .9)
add("pre", pre, S4, 1.9, -.85, .9); add("lande", lande, S4, 1.5, -.55, .6); add("eboulis", eboulis, (1,), 1.9, -.85, .9)
for v in (0, 1, 2): add("village%d_" % v, lambda v=v: village(v), NG, 1.9, -.65, .85)
for v in (1, 2, 3, 4): add("nous%d_" % v, lambda v=v: nous(v), NG, 2.2, -.65, 1.05)
for f, h in ((moulin, .8), (scierie, .8), (chapelle, 1.0), (ecole, .85), (auberge, .8), (rail, .7), (mine, .8), (ruine, .7), (ruches, .5), (tombes, .55), (muret, .55), (digue, .5), (bache, .55), (pont, .5)): add(f.__name__, f, NG, 2.0, -.7, h)
for f, h in ((verger, .9), (saules, .85), (chene, 1.35)): add(f.__name__, f, S4, 2.3 if f is chene else 2.0, -.75, h)
for f, w, h in ((mouton, .5, .25), (vache, .7, .3), (foin, .6, .4), (charrette, .9, .35), (tracteur, .7, .35), (voiture, .6, .3), (poteau, 1.0, .6), (eolienne, 1.6, 1.0), (train, 2.1, .4), (lanterne, .8, .5)): add(f.__name__, f, (1,), w, -.25, h)
for i, a in enumerate((("#a8322f", "#5b3a2a", 0), ("#3f6f78", "#3a3236", 1), ("#d8a93c", "#efe6d4", 0), ("#5d7a4a", "#6b4a33", 1), ("#6a5a86", "#8a5a34", 0))): add("gens%d" % i, lambda a=a: santon(*a), (1,), .5, -.15, .3)
add("barrage", barrage, (1,), 3.4, -.4, 1.4)
for f in list(globals().values()):
    if callable(f) and getattr(f, "__name__", "").startswith(("rel_", "ic_")): add(f.__name__, f, (1,), .9, -.3, .55, 0)
if __name__ == "__main__" and WHAT != "aucun_":
    names = sorted(D)
    if "/" in WHAT: k, n = map(int, WHAT.split("/")); names = names[k::n]
    else: names = [n for n in names if n.startswith(tuple(WHAT.split(",")))]
    META = {}
    for n in names:
        f, SE, w, b, t, sh = D[n]; SN = SE == 3; R = random.Random(1)
        s = reset(int(os.environ.get("SPP", 40))); light(SE); px = 150 if n.startswith(("rel_", "ic_")) else PX
        camera(w, t - b, 0, (t + b) / 2, px); f()
        if sh: catcher(9)
        render("%s/%s.png" % (OUT, n))
        print("FAIT", n)
    if "/" not in WHAT or WHAT.startswith("0/"): json.dump({n: [(D[n][3] + D[n][4]) / 2, 150 if n.startswith(("rel_", "ic_")) else PX] for n in D}, open(OUT + "/obj.json", "w"))
