"""Voitures en coupe. Seuil du plancher z=0, places a x = +-.85 et +-2.55. Usage : blender -b -t 1 -P wagon.py -- <dossier> <nom>..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
L, H, D = 3.52, 1.56, 1.35                       # demi-longueur, hauteur interieure, profondeur
SEATS = (-2.55, -.85, .85, 2.55)

def shell(wall, frame, body, roofc, floorc, wins, trim=None, glassroof=False, dado=None, low=.62, top=1.3):
    """plancher, pignons, toit, chassis, paroi du fond percee de fenetres [(x0,x1)]"""
    box(-L, L, 0, D, -.09, 0, wood(floorc)); box(-L - .02, L + .02, -.05, D, -.2, -.09, body)
    if trim: box(-L - .03, L + .03, -.07, -.04, -.165, -.125, trim)
    for s in (-1, 1): box(s * (L - .13), s * L, 0, D, 0, H, wall); box(s * (L - .16), s * (L + .015), -.03, .05, -.02, H, frame)
    xs = [-L + .1] + [v for w in wins for v in w] + [L - .1]
    if wins:
        box(-L + .1, L - .1, D, D + .08, 0, low, dado or wall); box(-L + .1, L - .1, D, D + .08, top, H, wall)
        for i in range(0, len(xs), 2): box(xs[i], xs[i + 1], D, D + .08, low - .01, top + .01, wall, bev=0)
        for a, b in wins:
            for z in (low, top): box(a - .05, b + .05, D - .05, D + .02, z - .03, z + .03, frame)
            for x in (a, b): box(x - .03, x + .03, D - .05, D + .02, low, top, frame)
            box((a + b) / 2 - .012, (a + b) / 2 + .012, D, D + .03, low, top, frame, bev=0)
    if not glassroof:
        box(-L - .1, L + .1, -.02, D + .1, H, H + .09, roofc, bev=.04); box(-L + .35, L - .35, .2, D, H + .09, H + .19, roofc, bev=.05)
        box(-L - .12, L + .12, -.06, 0, H + .01, H + .07, trim or frame)
    ir = iron(); box(-L + .05, L - .05, .1, .3, -.3, -.2, ir)
    for s in (-1, 1):
        x = s * 2.5; prism([(x - .78, -.24), (x + .78, -.24), (x + .62, -.38), (x + .22, -.36), (x - .22, -.36), (x - .62, -.38)], -.06, .06, iron("#3d414c"))
        for d in (-.43, .43): cyl((x + d, -.09, -.42), .085, .1, brass() if trim else iron("#565b68"), (90, 0, 0)); box(x + d - .11, x + d + .11, -.07, 0, -.5, -.3, iron("#3d414c"))
        for k in range(4): box(x - .17 + k * .02, x + .17 - k * .02, -.1, -.05, -.31 - k * .028, -.29 - k * .028, iron("#6a6f7e"), bev=.004)
        tube([(s * L, .1, -.2), (s * (L + .1), .1, -.24), (s * (L + .17), .1, -.2)], .035, ir)
    box(-.95, -.25, -.02, .3, -.46, -.2, iron("#4a4640")); box(.2, 1.0, 0, .3, -.4, -.2, iron("#3a3f4a"))
    for x in (.4, .6, .8): box(x - .02, x + .02, -.03, 0, -.39, -.21, brass() if trim else iron("#6a6f7e"))
def bulb(x, z=1.27, y=.55, e=9, w=46, c="#ffcf8a", shade=None):
    tube([(x, y, H), (x, y, z + .1)], .012, iron()); ball((x, y, z), .062, glow(c, e))
    if shade: cone((x, y, z + .07), .17, .05, .12, shade)
    lamp((x, y - .12, z - .12), (1, .70, .38), w, .1)
def rack(x0, x1, m, stuff=0):
    for y in (.95, 1.08, 1.21): tube([(x0, y, 1.36), (x1, y, 1.36)], .012, m)
    for x in (x0, x1): box(x - .015, x + .015, .92, D, 1.33, 1.37, m)
    random.seed(stuff); x = x0 + .04; cs = ["#7a4a2c", "#4f5d3f", "#8c6a3a", "#5b3140", "#3f5566", "#a5703c"]
    while x < x1 - .28:
        w = random.uniform(.24, .42); h = random.uniform(.1, .16); w = min(w, x1 - x); c = random.choice(cs)
        box(x, x + w, .95, 1.25, 1.375, 1.375 + h, mat(c, .6, grain=.2), .03)
        for q in (.25, .75): box(x + w * q - .012, x + w * q + .012, .94, 1.0, 1.37, 1.38 + h, mat("#2c1c14", .5), 0)
        x += w + random.uniform(.03, .2)
def armchair(x, c, legs, hi=.86, w=.56, piping=None, y=.72):
    v = velvet(c); box(x - w, x + w, y, y + .5, .14, .36, v, .06); box(x - w + .03, x + w - .03, y + .34, y + .5, .3, hi, v, .1)
    for s in (-1, 1): box(x + s * w, x + s * (w - .13), y - .02, y + .46, .16, .52, v, .055); cyl((x + s * (w - .06), y - .02, .05), .025, .12, legs)
    if piping: tube([(x - w + .06, y + .33, .42), (x - w + .1, y + .32, hi - .05), (x, y + .32, hi + .01), (x + w - .1, y + .32, hi - .05), (x + w - .06, y + .33, .42)], .014, piping)
def bench(x, c="#9a6b3e"):
    m = wood(c); box(x - .56, x + .56, .72, 1.12, .3, .35, m)
    for k in range(4): box(x - .56, x + .56, 1.08, 1.12, .42 + k * .115, .5 + k * .115, m)
    for s in (-1, 1): box(x + s * .5, x + s * .56, .72, 1.14, 0, .86, wood("#6f4a2a", None, "z"))
def picture(x, z, w, h, c1, c2, fr):
    box(x - w, x + w, D - .03, D, z - h, z + h, fr); box(x - w + .025, x + w - .025, D - .04, D - .02, z - h + .025, z + h - .025, mat(c1, .7), 0); ball((x - w * .3, D - .04, z + h * .2), h * .25, mat(c2, .7), (1, .1, 1)); 
def common(warm=1.0):
    sun((-50, -22, 0), (.62, .72, 1), 1.6); area((0, -5, 2.2), (68, 0, 0), (1, .80, .60), 95 * warm, 7, 2.5)

W4 = [(-3.1, -2.0), (-1.4, -.3), (.3, 1.4), (2.0, 3.1)]
def voiture(t):
    if t == 0:
        shell(wood("#8a6a48"), wood("#5e4229", None, "z"), mat("#4d5a4a", .6, grain=.35), mat("#5b5a55", .7, grain=.35), "#7d5a38", W4, dado=wood("#755433"))
        for x in SEATS: bench(x)
        bulb(-1.7); bulb(1.7); rack(-1.45, -.25, iron(), 2); rack(2.0, 3.1, iron(), 5)
        box(-.14, .14, D - .03, D, .8, 1.16, mat("#d8caa2", .8)); box(-3.05, -2.7, -.02, .02, H - .16, H + .04, wood("#6f4a2a"), rot=(0, 7, 0))
    elif t == 1:
        shell(mat("#2f5d57", .6, grain=.15), wood("#7b4a28", None, "z"), mat("#8e3b2c", .45, grain=.15), mat("#3c4a55", .6, grain=.2), "#8a5c36", W4, brass(), dado=wood("#7b4a28"))
        for x in SEATS: armchair(x, "#c98a2e", wood("#4a2c1a"))
        for x in (-1.7, 0, 1.7): bulb(x, w=34, shade=mat("#e8d5a8", .6, emit=.5))
        for a, b in W4:
            for s, q in ((0, -.55), (1, .55)): w = .34; curtain(a if not s else b - w, a + w if not s else b, D - .09, .55, 1.32, velvet("#b8452f"), 3, .03, q)
        rack(-3.1, -2.0, brass(), 3); rack(.3, 1.4, brass(), 8); picture(1.7, .98, .15, .12, "#7fa8a0", "#f0dca0", brass()); picture(-1.7, .98, .15, .12, "#c98a5a", "#f4e4b8", brass())
        box(-3.3, 3.3, .1, .62, 0, .012, mat("#9c3f35", .9, grain=.3, col2="#7a2d2a"), 0)
    else:
        shell(wood("#5a2f22"), brass(), mat("#1f3f55", .35), mat("#24323f", .4), "#5b3420", W4, brass(), dado=wood("#4a2318"))
        for x in SEATS: armchair(x, "#7d1a30", brass(), .94, .58, brass())
        for a, b in W4:
            for s, q in ((0, -.6), (1, .6)): w = .4; curtain(a - .06 if not s else b - w + .06, a + w - .06 if not s else b + .06, D - .1, .5, 1.36, velvet("#1f6b63"), 4, .035, q)
            curtain(a - .06, b + .06, D - .14, 1.2, 1.4, velvet("#d39a3a"), 8, .03)
        for x in (-1.7, 1.7):
            tube([(x, .55, H), (x, .55, 1.36)], .014, brass()); ring((x, .55, 1.3), .2, .016, brass(), (0, 0, 0))
            for k in range(6): a = k * math.tau / 6; ball((x + .2 * math.cos(a), .55 + .2 * math.sin(a), 1.35), .038, glow("#ffd79a", 9))
            lamp((x, .45, 1.12), (1, .72, .42), 52, .15)
        bulb(0, 1.3, w=22, shade=mat("#2f7a6d", .3, emit=.4))
        for x in (-1.7, 0, 1.7): picture(x, .98, .13, .16, "#d9b46a", "#fff0c8", brass()); cyl((x, .9, .3), .16, .03, wood("#6b3a24")); cyl((x, .9, .15), .025, .3, brass()); ball((x, .9, .36), .05, glow("#ffb870", 3))
        box(-3.3, 3.3, .1, .62, 0, .014, mat("#7d1f35", .9, grain=.35, col2="#b3763a", scale=(6, 6, 1)), 0)
        for s in (-1, 1): box(s * 3.2, s * 3.36, D - .12, D - .05, .1, 1.42, brass())
    common()
def cuisine(t):
    wins = [(-3.1, -2.2), (-1.35, -.45), (2.15, 3.1)]
    tile = mat("#dfe4d6" if t > 1 else "#c9bfa4", .35, grain=.1); wd = wood("#8a5430" if t > 1 else "#80603f")
    shell(tile, wood("#6a3d22", None, "z"), mat("#b5652a" if t > 1 else "#7b6540", .5, grain=.15), mat("#4b3a34", .6, grain=.2), "#6b5a4c", wins, brass() if t > 1 else None, dado=wd)
    for i in range(14): x = -3.3 + i * .5; box(x - .008, x + .008, D - .012, D + .01, .62, 1.3, mat("#a9b0a2", .6), 0)
    ir = iron("#23252c"); box(.42, 1.5, .85, D, 0, .62, ir, .03); box(.36, 1.56, .8, D, .62, .67, iron("#3c404a"))
    box(.56, .98, .82, .86, .12, .44, iron("#4a4e5a")); box(.62, .92, .8, .84, .2, .36, glow("#ff7a2a", 6), .01); lamp((.77, .6, .3), (1, .45, .15), 14); cyl((1.25, .84, .3), .05, .04, brass(), (90, 0, 0))
    tube([(1.35, 1.15, .66), (1.35, 1.15, 1.6)], .07, iron("#3c404a"))
    cop = mat("#d5773f", .3, .9)
    for x, r, h in ((.6, .15, .2), (1.02, .19, .27)): cyl((x, 1.03, .67 + h / 2), r, h, cop); cyl((x, 1.03, .68 + h), r + .01, .02, cop); ball((x, 1.03, .71 + h), .025, brass())
    tube([(-.35, .9, 1.42), (2.0, .9, 1.42)], .014, brass())
    random.seed(4)
    for i, x in enumerate((-.25, .0, .24, .5, .78, 1.66, 1.9)):
        z = 1.42; tube([(x, .9, z), (x, .9, z - .1)], .007, ir)
        if i % 3 == 0: cyl((x, .9, z - .2), .1, .03, cop, (90, 0, 0)); 
        elif i % 3 == 1: tube([(x, .9, z - .08), (x + .02, .9, z - .2), (x, .9, z - .3)], .032, mat("#8c2f22", .5))
        else: [ball((x + .03 * (k % 2), .9, z - .12 - k * .055), .04, mat("#ece3cf", .5)) for k in range(4)]
    box(-3.2, .3, 1.0, D, .5, .55, wd); box(1.6, 3.3, 1.0, D, .5, .55, wd)
    for i, x in enumerate((-3.0, -2.75, -1.95, -1.7, -1.5, -.2, .05, 1.8, 2.05)):
        c = ["#c9a13b", "#6e8b4c", "#b7472e", "#e6d8b2", "#7a5a8a"][i % 5]; h = .14 + .05 * (i % 3); cyl((x, 1.15, .55 + h / 2), .07, h, mat(c, .3)); cyl((x, 1.15, .56 + h), .072, .02, wood("#7b5a38"))
    for x in (-1.0, -.7, 2.5): ball((x, 1.12, .62), .1, mat("#c98b45", .6, grain=.3), (1.4, 1, .75))
    for x in SEATS:
        cyl((x, .86, .33), .36, .1, velvet("#c4552d" if t > 1 else "#7b8a55"), bev=.04); cyl((x, .86, .16), .05, .32, brass() if t > 1 else ir); cyl((x, .86, .02), .2, .04, ir)
    bulb(-1.7, w=40, shade=mat("#b7472e", .4)); bulb(2.0, w=38, shade=mat("#b7472e", .4)); bulb(-.02, 1.2, w=20)
    if t > 1:
        for x in (-2.65, -.9, 2.62): curtain(x - .5, x + .5, D - .08, 1.14, 1.32, mat("#e9dcc0", .8), 7, .02)
        for i in range(7): x = -3.2 + i * .28; cyl((x + 1.4, D - .1, 1.0), .11, .02, mat("#f3efe2", .3), (90, 0, 0)); cyl((x + 1.4, D - .115, 1.0), .06, .02, mat("#4f7f9a", .4), (90, 0, 0))
        box(1.62, 2.05, .95, D, .55, 1.0, wood("#7b4326")); cyl((1.83, .93, .8), .12, .02, mat("#f7f0da", .4), (90, 0, 0))
    common(1.05)
def leaf(p, a, b, l, m, w=.3):
    n = 5; v, f = [], []
    for i in range(n + 1):
        t = i / n; q = Vector((math.cos(a) * math.cos(b - t * .9), math.sin(a) * math.cos(b - t * .9), math.sin(b - t * 1.1))) * l * t; s = Vector((-math.sin(a), math.cos(a), 0)) * w * l * math.sin(min(1, t + .12) * math.pi) * .5
        v += [tuple(q - s), tuple(q + s)]
    for i in range(n): k = i * 2; f.append((k, k + 1, k + 3, k + 2))
    return mesh(v, f, m, p)
def plant(x, y, z, r, cs, n=16, w=.3, up=.9):
    for i in range(n): leaf((x, y, z), random.uniform(0, math.tau), random.uniform(.15, up * 1.5), r * random.uniform(.7, 1.15), mat(random.choice(cs), .45), w)
G = ["#3f8a4a", "#2f6e42", "#6aa84f", "#8cbf5a", "#2b5a45"]
def serre(t):
    fr = mat("#e8e6da", .5) if t > 1 else mat("#6d8f7a", .55, grain=.2)
    shell(fr, fr, mat("#2f5b45" if t > 1 else "#5a6b4c", .5, grain=.2), fr, "#7b6a52", [], brass() if t > 1 else None, glassroof=True)
    box(-L + .1, L - .1, D, D + .08, 0, .5, wood("#6b5136") if t < 2 else mat("#2f5b45", .5))
    n = 14
    for i in range(n + 1): x = -L + .1 + (2 * L - .2) * i / n; w = .025 if i % 2 else .045; tube([(x, D, .48), (x, D, 1.3), (x, D - .35, 1.62), (x, .1, 1.74)], w * .6, fr)
    for y, z, r in ((D, .52, .04), (D, .92, .02), (D, 1.3, .03), (D - .36, 1.62, .03), (.08, 1.74, .045)): tube([(-L, y, z), (L, y, z)], r, fr)
    random.seed(9)
    for i in range(9): x = -3.1 + i * .775; h = random.uniform(.16, .24); box(x - .3, x + .3, 1.02, 1.3, .3, .3 + h, wood("#8b5a34") if i % 2 else mat("#b4623c", .7, grain=.2), .03); plant(x, 1.15, .32 + h, random.uniform(.34, .55), G, 22, random.uniform(.18, .4))
    for i in range(7):
        x = -3.0 + i * 1.0; y = .6; z = 1.42; tube([(x, y, 1.74), (x, y, z)], .008, iron()); cyl((x, y, z - .02), .1, .11, mat("#b4623c", .7)); plant(x, y, z, .26, G, 14, .3, .4)
        for k in range(4): a = random.uniform(0, 6); tube([(x, y, z), (x + .14 * math.cos(a), y - .05, z - .1), (x + .17 * math.cos(a), y - .06, z - random.uniform(.2, .36))], .012, mat("#4f9a55", .5))
    fl = ["#f2b63c", "#e2583e", "#f0ead8", "#d77aa8"] if t > 1 else ["#e8d9a0", "#d98a4a"]
    for i in range(34 if t > 1 else 12): x = random.uniform(-3.2, 3.2); ball((x, random.uniform(.88, 1.0), random.uniform(.55, .95)), random.uniform(.025, .05), mat(random.choice(fl), .5, emit=.15))
    for x in SEATS:
        m = mat("#c9a368" if t < 2 else "#eadfc4", .7, grain=.3, scale=(20, 20, 20), bump=.6); box(x - .5, x + .5, .7, 1.12, .28, .36, m, .03); box(x - .47, x + .47, .72, 1.0, .35, .43, velvet("#7fa05a" if t < 2 else "#d98a3a"), .035)
        for s in (-1, 1): tube([(x + s * .5, .7, 0), (x + s * .52, .7, .5), (x + s * .5, 1.05, .56), (x + s * .45, 1.1, .84)], .028, m)
        for k in range(9): u = -.4 + k * .1; tube([(x + u, 1.1, .36), (x + u, 1.1, .84 + .06 * math.cos(u * 3))], .014, m)
        tube([(x - .46, 1.1, .83), (x, 1.1, .92), (x + .46, 1.1, .83)], .03, m)
    for x in (-1.7, 0, 1.7) if t > 1 else (-1.7, 1.7):
        tube([(x, .55, 1.74), (x, .55, 1.3)], .01, iron()); ball((x, .55, 1.22), .1, glow("#ffe2a0", 4)); ring((x, .55, 1.22), .11, .01, brass() if t > 1 else iron()); lamp((x, .4, 1.1), (1, .82, .5), 40)
    common(1.1); sun((-30, 10, 0), (.6, .8, 1), 1.4)
def theatre(t):
    red = "#a3202c" if t > 1 else "#8a3a35"; gold = brass() if t > 1 else wood("#a8773c")
    shell(wood("#4d2430"), gold, mat("#5b1f3a" if t > 1 else "#5a3a45", .45, grain=.12), mat("#2e2233", .5, grain=.2), "#6a3f26", [(-3.2, -2.45), (2.45, 3.2)], gold, dado=wood("#3f1c28"))
    box(-2.2, 2.2, D - .02, D + .06, .3, 1.5, mat("#1c2a52", .9)); box(-2.25, 2.25, .98, D, 0, .3, wood("#7a4b2a"), .02)
    for i in range(26): random.seed(i); ball((random.uniform(-1.7, 1.7), D - .04, random.uniform(.75, 1.4)), random.uniform(.008, .02), glow("#fff1c4", 6))
    ball((.0, D - .05, 1.12), .2, glow("#ffe9b0", 1.6), (1, .15, 1)); 
    for i in range(5): prism([(-1.7 + i * .7, .3), (-1.2 + i * .7, .52 + .16 * (i % 2)), (-.6 + i * .7, .3)], D - .08 - .01 * i, D - .05 - .01 * i, mat(["#2d4a6e", "#24395c"][i % 2], .9), 0)
    v = velvet(red); curtain(-2.25, -1.15, .95, .28, 1.46, v, 8, .05, -.5); curtain(1.15, 2.25, .95, .28, 1.46, v, 8, .05, .5); curtain(-2.25, 2.25, .9, 1.22, 1.5, v, 22, .045)
    tube([(-2.25 + i * .1875, .86, 1.24 - .06 * abs(math.sin(i * math.pi / 4))) for i in range(25)], .018, gold)
    for s in (-1, 1): box(s * 2.24, s * 2.4, .85, D, 0, 1.52, gold, .03); cyl((s * 2.32, .84, 1.0), .05, .7, gold)
    for i in range(9): x = -1.9 + i * .475; ball((x, .97, .33), .04, glow("#ffca78", 7)); cone((x, .94, .33), .06, .06, .05, gold)
    lamp((-1, .8, .45), (1, .65, .35), 11); lamp((1, .8, .45), (1, .65, .35), 11)
    for x in SEATS: armchair(x, "#c22f3a" if t > 1 else "#7a4a55", gold, .74, .54, gold if t > 1 else None, y=.5)
    for x in (-2.85, 2.85): bulb(x, 1.3, .5, w=30, shade=mat("#d9a04a", .4, emit=.4))
    if t > 1:
        for s in (-1, 1): ball((s * 2.32, .8, 1.44), .08, gold); picture(s * 2.82, .45, .2, .11, "#c9853a", "#f8e6b0", brass())
        for x in (-.16, .16): ball((x, .84, 1.42), .1, mat("#f4ead0" if x < 0 else "#e6c06a", .5), (.8, .4, 1))
    lamp((0, .3, 1.35), (1, .72, .5), 40); common(.9)
SPR = {"voiture0": lambda: voiture(0), "voiture1": lambda: voiture(1), "voiture2": lambda: voiture(2), "cuisine1": lambda: cuisine(1), "cuisine2": lambda: cuisine(2), "serre1": lambda: serre(1), "serre2": lambda: serre(2), "theatre1": lambda: theatre(1), "theatre2": lambda: theatre(2)}
if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    for n in a[1:] or SPR: reset(100, 7.5, 2.5, 0, .62); SPR[n](); save("%s/%s.png" % (a[0], n))
