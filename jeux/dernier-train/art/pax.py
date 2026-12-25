"""Figurines de bois peint. Usage : blender -b -t 1 -P pax.py -- <dossier> <nom>...  (cadre 1.0 x 1.55, pieds a z=0)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
SK = ["#f0c6a0", "#d99e74", "#a86d48", "#74472e", "#f3d3b8"]
def paint(c, g=.12): return mat(c, .38, grain=g, scale=(3, 3, 3))
def eyes(z, r, y, sleepy=0, dx=.38, e=.12):
    k = mat("#1c1517", .2)
    for s in (-1, 1): ball((s * r * dx, y - r * .9, z + r * .04), r * e, k, (1, .6, .35 if sleepy else 1.25), 16); ball((s * r * dx - r * .03, y - r * 1.0, z + r * .1), r * .035, glow("#ffffff", 1.2), seg=8)
def person(coat, skin=0, coat2=None, hair=None, hc="#4a2f22", hat=None, hatc="#7a2f2a", ex=(), k=1.0, hem=None, fat=1.0, sleepy=0, band="#e8c56a"):
    """k : taille ; ex : accessoires"""
    c = paint(coat); c2 = paint(coat2 or coat); sk = mat(SK[skin], .45); R = .22 * (1 + (1 - k) * .35); zb = .74 * k; zh = zb + R * .78
    body = [(0, 0), (.27 * fat, 0), (.29 * fat, .03), (.285 * fat, .1), (.245 * fat, .34 * k), (.205 * fat, .56 * k), (.165 * fat, .68 * k), (.09, .75 * k), (0, .76 * k)]
    lathe(body, c); lathe([(.292 * fat, .025), (.3 * fat, .05), (.292 * fat, .085)], paint(hem or coat2 or "#2b2230"))
    for s in (-1, 1): tube([(s * .16 * fat, -.02, .64 * k), (s * .27 * fat, -.07, .48 * k), (s * .2 * fat, -.22, .36 * k)], .062 * k, c2 if "manches" in ex else c); ball((s * .19 * fat, -.24, .35 * k), .058 * k, sk, seg=20)
    ball((0, 0, zh), R, sk, (1, .96, 1.02)); eyes(zh, R, 0, sleepy)
    ball((0, -R * 1.0, zh - R * .12), R * .11, sk, seg=16)
    for s in (-1, 1): ball((s * R * .62, -R * .74, zh - R * .22), R * .17, mat("#e08a72" if skin < 2 else "#b8583f", .7), (1, .35, .75), 16)
    m = [(-R * .16, -R * .93, zh - R * .38), (0, -R * .95, zh - R * .45), (R * .16, -R * .93, zh - R * .38)]; tube(m, R * .028, mat("#7a2f28", .6))
    h = mat(hc, .6, grain=.35, scale=(8, 8, 2), bump=.3)
    if hair:
        cap = lambda q=1.07, cut=.12: _cap((0, R * .1, zh + R * .06), R * q, h, cut)
        if hair == "court": cap()
        if hair == "long": cap(); [tube([(s * R * .85, .02, zh + R * .3), (s * R * 1.05, .04, zh - R * .5), (s * R * .85, 0, zh - R * 1.5)], R * .3, h, lambda t: 1 - .4 * t) for s in (-1, 1)]; ball((0, R * .6, zh - R * .5), R * .8, h, (1.1, .6, 1.4))
        if hair == "chignon": cap(); ball((0, R * .3, zh + R * 1.12), R * .42, h)
        if hair == "couettes": cap(); [(ball((s * R * 1.18, 0, zh - R * .1), R * .36, h, (.8, .8, 1.3)), ball((s * R * 1.02, 0, zh + R * .28), R * .14, paint(band))) for s in (-1, 1)]
        if hair == "tresses": cap(); [[ball((s * R * (1.0 + .04 * i), -.03, zh - R * (.2 + i * .36)), R * (.24 - .02 * i), h) for i in range(5)] + [ball((s * R * 1.18, -.03, zh - R * 1.95), R * .13, paint(band))] for s in (-1, 1)]
        if hair == "boucles": random.seed(3); [ball((R * 1.0 * math.cos(a) * math.cos(b), R * .15 + R * .9 * math.sin(a) * math.cos(b), zh + R * .12 + R * 1.0 * math.sin(b)), R * .32, h, seg=16) for a, b in [(random.uniform(0, 6.28), random.uniform(.15, 1.5)) for _ in range(46)] if not (math.sin(a) < -.35 and b < .75)]
        if hair == "couronne": [ball((R * .98 * math.cos(a), R * .98 * math.sin(a), zh + R * .02), R * .27, h, seg=16) for a in [math.pi * (-.12 + 1.24 * i / 13) for i in range(14)]]
        if hair == "epis": cap(); [cone((R * .55 * math.cos(a), R * .2 + R * .4 * math.sin(a), zh + R * 1.02), R * .2, 0, R * .5, h, (20 * math.sin(a), 24 * math.cos(a), 0)) for a in [i * 1.05 for i in range(6)]]
    t = paint(hatc, .2); zt = zh + R * .45
    if hat == "casquette": ball((0, R * .1, zt), R * 1.1, t, (1, 1, .62)); ball((0, -R * .85, zt - R * .02), R * .7, t, (1, .75, .14)); 
    if hat == "marin": cyl((0, .02, zt + R * .2), R * .95, R * .42, paint("#eee8da"), bev=.03); cyl((0, .02, zt), R * 1.0, R * .16, paint("#26365c")); ball((0, 0, zt + R * .48), R * .16, paint("#c23b2e"))
    if hat == "ciré": ball((0, .02, zt + R * .1), R * 1.16, t, (1, 1, .78)); lathe([(R * .8, 0), (R * 1.62, -R * .32), (R * 1.6, -R * .38), (R * .8, -R * .1)], t, (0, .03, zt))
    if hat == "beret": ball((R * .18, .02, zt + R * .22), R * 1.18, t, (1.05, 1, .42)); ball((R * .18, 0, zt + R * .72), R * .1, t)
    if hat == "bonnet": ball((0, .02, zt + R * .1), R * 1.08, t, (1, 1, .8)); lathe([(R * .96, -.03), (R * 1.13, 0), (R * 1.1, .05), (R * .98, .06)], paint(band), (0, .02, zt + R * .06)); ball((0, 0, zt + R * 1.0), R * .28, paint(band))
    if hat == "chapeau": lathe([(R * .9, 0), (R * 1.6, -.005), (R * 1.62, .02), (R * .9, .03)], t, (0, .01, zt)); lathe([(R * .98, 0), (R * .93, R * .55), (R * .75, R * .75), (0, R * .68)], t, (0, .01, zt)); lathe([(R * 1.0, .015), (R * .98, .055)], paint(band), (0, .01, zt))
    if hat == "paille": m = mat("#dcb25e", .8, grain=.35, scale=(20, 20, 20), bump=.5); lathe([(R * .9, 0), (R * 1.75, -.02), (R * 1.75, .0), (R * .9, .03)], m, (0, .01, zt)); ball((0, .01, zt), R * 1.0, m, (1, 1, .75)); lathe([(R * 1.02, .02), (R * .98, .06)], paint(hatc), (0, .01, zt))
    if hat == "haut": cyl((0, .01, zt + R * .7), R * .82, R * 1.4, t, bev=.015); cyl((0, .01, zt), R * 1.35, .025, t); cyl((0, .01, zt + R * .2), R * .84, R * .26, paint(band))
    if hat == "melon": ball((0, .01, zt + .01), R * 1.03, t, (1, 1, .88)); cyl((0, .01, zt - .01), R * 1.42, .03, t, bev=.015); cyl((0, .01, zt + .025), R * 1.05, .045, paint(band))
    if hat == "foulard": ball((0, R * .1, zh + R * .1), R * 1.13, t, (1, .98, 1.03)) if False else _cap((0, R * .1, zh + R * .06), R * 1.14, t, .1); ball((0, -R * .72, zh - R * .98), R * .22, t, (1.3, .7, .7)); [ball((s * R * .78, -R * .1, zh - R * .55), R * .42, t, (.6, .9, 1.2)) for s in (-1, 1)]
    if hat == "pointu": cone((R * .1, .02, zt + R * .75), R * 1.05, R * .06, R * 1.8, t, (0, 8, 0), bev=.02); lathe([(R * .9, 0), (R * 1.5, -.01), (R * 1.5, .015), (R * .9, .02)], t, (0, .01, zt))
    if hat == "couronne": [cone((R * .75 * math.cos(a), R * .75 * math.sin(a), zt + R * .42), R * .2, 0, R * .45, paint("#e0b04a")) for a in [i * .785 for i in range(8)]]; lathe([(R * .88, 0), (R * .86, R * .3)], paint("#e0b04a"), (0, 0, zt))
    z = zb
    if "echarpe" in ex: s = paint(band, .3); ring((0, 0, z - .01), .15 * fat, .062, s, (0, 0, 0)); tube([(.1, -.15, z - .02), (.13, -.25, z - .14), (.12, -.27, z - .3)], .05, s)
    if "fourrure" in ex: [ball((.17 * fat * math.cos(i * .57), .17 * fat * math.sin(i * .57), z - .02), .07, mat("#efe6d6", .95, bump=.8, grain=.1, scale=(14, 14, 14)), seg=16) for i in range(11)]
    if "tablier" in ex: prism([(-.13, .1), (.13, .1), (.1, .55 * k), (-.1, .55 * k)], -.31 * fat, -.24 * fat, paint("#efe7d3"), .02)
    if "boutons" in ex: [ball((0, -.17 * fat - .1 * (1 - i / 4) * fat, .2 * k + i * .11 * k), .022, brass(), seg=12) for i in range(5)]
    if "col" in ex: lathe([(.1, .03), (.21 * fat, -.06), (.2 * fat, -.09), (.12, 0)], paint(coat2 or "#efe7d3"), (0, 0, z))
    if "barbe" in ex: b = mat(ex[-1] if ex[-1][0] == "#" else hc, .8, grain=.3, scale=(9, 9, 3), bump=.5); ball((0, -R * .5, zh - R * .75), R * .72, b, (1, .7, 1.05)); [ball((s * R * .26, -R * .95, zh - R * .3), R * .24, b, (1.25, .6, .55)) for s in (-1, 1)]
    if "moustache" in ex: [ball((s * R * .26, -R * .98, zh - R * .3), R * .2, h, (1.5, .6, .5)) for s in (-1, 1)]
    if "lunettes" in ex:
        for s in (-1, 1): ring((s * R * .38, -R * 1.04, zh + R * .04), R * .24, R * .035, brass())
        tube([(-R * .14, -R * 1.06, zh + R * .06), (R * .14, -R * 1.06, zh + R * .06)], R * .03, brass())
    return R, zh, k
def _cap(p, r, m, cut):
    """calotte de cheveux : degage le visage"""
    o = ball((0, 0, 0), r, m, seg=40); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.location = p; me = o.data
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.y < -r * .05 and v.co.z < r * (.42 + cut + .25 * abs(v.co.x) / r * -1.2) or v.co.z < -r * .55], context="VERTS"); b.to_mesh(me); b.free(); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = r * .16; s.offset = -1; return o
# --- objets tenus
def lantern(x, y, z, s=1): ir = brass(); cyl((x, y, z), .07 * s, .02, ir); cyl((x, y, z + .15 * s), .05 * s, .03, ir); cyl((x, y, z + .08 * s), .052 * s, .12 * s, glow("#ffc766", 5)); ring((x, y, z + .2 * s), .04 * s, .008, ir); lamp((x, y - .15, z + .1), (1, .7, .3), 3)
def basket(x, y, z, top): m = mat("#b98545", .8, grain=.4, scale=(18, 18, 18), bump=.7); lathe([(0, 0), (.09, 0), (.13, .12), (.12, .125), (.08, .01)], m, (x, y, z)); ring((x, y, z + .1), .11, .012, m, (90, 0, 20)); [ball((x + .06 * math.cos(i * 2), y + .04 * math.sin(i * 2), z + .12), .05, paint(c), seg=16) for i, c in enumerate(top)]
def book(x, y, z, c, r=0): box(x - .1, x + .1, y - .02, y + .02, z - .07, z + .07, paint(c), .01, (0, r, 0)); box(x - .09, x + .09, y - .015, y + .025, z - .065, z + .078, paint("#f1e8cf"), .005, (0, r, 0))
P = {}
def d(n): 
    def f(g): P[n] = g; return g
    return f
A = lambda **k: (lambda: person(**k))
def mk(n, extra=None, **k):
    def g():
        r = person(**k)
        if extra: extra(*r)
    P[n] = g
mk("odile", lambda R, z, k: lantern(.24, -.3, .2, 1.3), coat="#d9a32c", coat2="#b9821c", skin=0, hair="chignon", hc="#d8d4cc", hat="ciré", hatc="#d9a32c", ex=("boutons",))
mk("malo", lambda R, z, k: tube([(-.05, -.27, .1), (.1, -.3, .14), (.2, -.28, .3)], .02, wood("#8a5a34")), coat="#e9e4d6", coat2="#2b4a78", skin=0, hair="court", hc="#b5652f", hat="marin", ex=("col", "manches"), k=.78, hem="#2b4a78")
def acc(R, z, k):
    for s in (-1, 1): box(s * .1, s * .2, -.36, -.22, .26, .54, paint("#a8232e"), .02)
    for i in range(6): box(-.09 + i * .032, -.075 + i * .032, -.345, -.23, .27, .53, paint("#efe4cb"), 0)
    for i in range(5): ball((.2, -.37, .3 + i * .05), .014, brass(), seg=8)
mk("baptiste", acc, coat="#2f5d7a", skin=1, hair="boucles", hc="#2c1e18", hat="beret", hatc="#22304a", ex=("moustache", "echarpe"), band="#c8452f")
mk("irene", lambda R, z, k: basket(.2, -.32, .22, ["#efe7d3", "#c9d4dc"]), coat="#33465a", coat2="#7d8f9c", skin=4, hair="couronne", hc="#b9b4ac", hat="foulard", hatc="#5d8196", sleepy=1)
def net(R, z, k):
    m = mat("#cdbb8a", .8)
    for i in range(7): tube([(-.24 + i * .08, -.29, .42), (-.27 + i * .09, -.33, .25), (-.24 + i * .08, -.31, .06)], .009, m)
    for j in range(5): tube([(-.26, -.29, .1 + j * .08), (0, -.35, .07 + j * .08), (.26, -.29, .1 + j * .08)], .009, m)
mk("josephe", net, coat="#b4563a", coat2="#7d3326", skin=2, hair="long", hc="#221814", hat="foulard", hatc="#e2b04a", ex=("manches",))
mk("azur", lambda R, z, k: book(.0, -.33, .36, "#1f6f78"), coat="#1f7d86", coat2="#d8ede6", skin=3, hair="chignon", hc="#1d1514", ex=("lunettes", "col"))
def kite(R, z, k): prism([(.22, .62), (.38, .82), (.3, 1.12), (.12, .86)], -.12, -.1, paint("#e2583e"), 0); tube([(.2, -.26, .3), (.3, -.2, .5), (.24, -.12, .66)], .006, mat("#eeeeee", .8)); prism([(.22, .62), (.25, .87), (.12, .86)], -.13, -.11, paint("#f0c04a"), 0)
mk("theo", kite, coat="#5f9a4e", coat2="#f0c04a", skin=1, hair="epis", hc="#5a3520", ex=("echarpe",), band="#e2583e", k=.8)
def dive(R, z, k): cop = mat("#c97f45", .3, .85); ring((0, 0, z - R * .95), .2, .05, cop, (0, 0, 0)); [ball((.2 * math.cos(i), .2 * math.sin(i), z - R * .85), .02, brass(), seg=8) for i in range(7)]; _cap((0, .03, z + .01), R * 1.25, cop, .28); ball((0, -.02, z + R * 1.22), .05, cop)
mk("nerea", dive, coat="#7c8a6a", coat2="#4e5d4a", skin=3, hem="#2b2b2b", ex=("boutons",))
mk("aubin", lambda R, z, k: [ball((.17 + .06 * math.cos(i * 1.7), -.3 + .04 * math.sin(i * 1.7), .2 + .035 * (i % 3)), .05, mat("#17161a", .35, bump=1), seg=12) for i in range(8)], coat="#3a3538", coat2="#5b5048", skin=1, hair="court", hc="#2a2320", hat="casquette", hatc="#4d4340", ex=("barbe",), fat=1.12)
mk("lison", None, coat="#e8dcc0", coat2="#c8322b", skin=4, hair="tresses", hc="#a4562a", hat="pointu", hatc="#c8322b", hem="#c8322b", band="#c8322b", k=.76, ex=("manches",))
mk("sureau", lambda R, z, k: (plantlet(.2, -.3, .28)), coat="#6b4a7a", coat2="#4a3158", skin=0, hair="chignon", hc="#e6e2da", ex=("tablier", "lunettes"), fat=1.12, sleepy=1)
def plantlet(x, y, z):
    cyl((x, y, z), .06, .1, mat("#b4623c", .7))
    for i in range(9): a = i * .7; ball((x + .06 * math.cos(a), y + .04 * math.sin(a), z + .12 + .03 * (i % 3)), .035, mat(["#5f9a4e", "#7fb85e"][i % 2], .5), (1, .6, 1.5), 12)
def violin(R, z, k): m = mat("#a8501f", .25, grain=.3); ball((.17, -.33, .3), .1, m, (1, .3, 1.1)); ball((.17, -.33, .43), .078, m, (1, .3, 1.0)); box(.155, .185, -.36, -.33, .45, .74, wood("#2a1a14"), .005, (0, 6, 0)); box(.165, .19, -.38, -.35, .22, .6, wood("#1c1310"), .003)
mk("elias", violin, coat="#4e6b45", coat2="#c9a25a", skin=2, hair="long", hc="#3a241a", ex=("moustache", "col"))
mk("fougere", lambda R, z, k: plantlet(-.2, -.3, .28), coat="#dfe6da", coat2="#4e8a5a", skin=3, hair="boucles", hc="#241a18", ex=("lunettes", "echarpe"), band="#4e8a5a")
def axe(R, z, k): tube([(-.3, -.22, .02), (-.3, -.24, .78)], .024, wood("#9a6b3e", None, "z")); prism([(-.31, .8), (-.46, .87), (-.46, .63), (-.31, .69)], -.27, -.21, mat("#b9c0cc", .3, .9), .01)
mk("gaspard", axe, coat="#a8332c", coat2="#1f1a1c", skin=0, hair="court", hc="#8a4a22", hat="bonnet", hatc="#3f5d45", band="#d9c9a0", ex=("barbe",), fat=1.2)
mk("colombe", lambda R, z, k: book(0, -.34, .34, "#8a2f4a"), coat="#c98aa0", coat2="#8a3f5c", skin=1, hair="long", hc="#7a3520", hat="chapeau", hatc="#5c2a40", ex=("echarpe",), band="#f0d9a0")
def crook(R, z, k): tube([(-.27, -.22, .0), (-.27, -.24, .95), (-.24, -.24, 1.12), (-.14, -.24, 1.14), (-.12, -.24, 1.02)], .024, wood("#8a5f38", None, "z"))
mk("anselme", crook, coat="#8d7a5c", coat2="#e9e0cc", skin=0, hair="court", hc="#dcd6ca", hat="chapeau", hatc="#4b3a2a", band="#a8332c", ex=("fourrure", "barbe", "#e6e0d4"), sleepy=1, fat=1.1)
def scope(R, z, k): cyl((.1, -.34, .4), .05, .42, brass(), (62, 0, 60)); cyl((.24, -.42, .5), .065, .06, mat("#7a2f2a", .4), (62, 0, 60))
mk("ilse", scope, coat="#2b2f66", coat2="#8f9be0", skin=4, hair="boucles", hc="#e3c98a", ex=("lunettes", "echarpe"), band="#e9c55a")
def hammer(R, z, k): tube([(.2, -.28, .12), (.22, -.3, .56)], .022, wood("#8a5f38", None, "z")); box(.1, .34, -.35, -.25, .54, .66, iron("#555b68"), .02)
mk("tomas", hammer, coat="#5b4636", coat2="#b0793f", skin=2, hair="court", hc="#1f1715", hat="casquette", hatc="#6b3a2a", ex=("tablier", "moustache"), fat=1.18)
def bag(R, z, k): box(-.24, .24, .12, .32, .24, .6, paint("#b5702c"), .05); [tube([(s * .13, .1, .6), (s * .15, -.16, .52), (s * .16, -.14, .3)], .022, paint("#7a4a1c")) for s in (-1, 1)]; book(.0, -.3, .3, "#c8452f")
mk("noe", bag, coat="#3f6a9a", coat2="#e6dcc4", skin=3, hair="court", hc="#1c1514", hat="casquette", hatc="#3f6a9a", ex=("col",), k=.8)
def horn(R, z, k): b = brass(); ring((.16, -.32, .34), .14, .028, b); ring((.16, -.33, .34), .1, .022, b); cone((.3, -.32, .2), .13, .03, .2, b, (0, 215, 0)); 
mk("ygor", horn, coat="#5a2f2a", coat2="#d9b46a", skin=4, hair="long", hc="#c9a05a", hat="bonnet", hatc="#7f95a8", band="#efe7d6", ex=("barbe", "fourrure"), fat=1.15)
mk("sansnom", None, coat="#d5d2de", coat2="#a8a4bc", skin=4, hair="long", hc="#efeef2", hat=None, ex=("echarpe",), band="#8e88b8", sleepy=1)
def watch(R, z, k): cyl((0, -.32, .34), .12, .03, brass(), (90, 0, 0)); cyl((0, -.34, .34), .1, .02, paint("#f6efda", 0), (90, 0, 0)); box(-.008, .008, -.365, -.35, .34, .42, iron(), 0); box(0, .055, -.365, -.35, .334, .346, iron(), 0)
mk("martial", watch, coat="#3b3f52", coat2="#8a6f3a", skin=1, hair="couronne", hc="#cfcac0", ex=("lunettes", "moustache", "col"), sleepy=0)
def luge(R, z, k): [tube([(-.34 + i * .16, .2, .02), (-.34 + i * .16, .2, .78), (-.34 + i * .16, .1, .9)], .022, wood("#b5793f", None, "z")) for i in (0, 4)]; [box(-.36, .32, .16, .2, .15 + j * .16, .22 + j * .16, paint("#c8322b"), .01) for j in range(4)]
mk("nine", luge, coat="#e07a3a", coat2="#f4ecd8", skin=1, hair="couettes", hc="#2a1c18", hat="bonnet", hatc="#2f7d8a", band="#f4ecd8", ex=("fourrure",), k=.8)
def loaf(R, z, k): [ball((-.12 + i * .11, -.3, .36 + .03 * (i % 2)), .06, mat("#c98a42", .6, grain=.3), (.9, .8, 2.6), 20) for i in range(3)]
mk("suzanne", loaf, coat="#c75c4a", coat2="#f1e8d6", skin=4, hair="chignon", hc="#8a4522", hat="foulard", hatc="#f1e8d6", ex=("tablier",), fat=1.2)
def satchel(R, z, k): box(.05, .3, -.34, -.24, .16, .38, paint("#7a4a24"), .02); tube([(.24, -.26, .36), (.0, -.24, .6), (-.16, -.12, .7)], .02, paint("#7a4a24")); box(-.2, -.02, -.34, -.32, .3, .42, paint("#f6efdc", 0), .005, (0, -8, 0)); ball((-.11, -.345, .36), .018, paint("#b8232c"), seg=10)
mk("emile", satchel, coat="#23407a", coat2="#e0b04a", skin=2, hair="court", hc="#2a1f1b", hat="casquette", hatc="#23407a", ex=("moustache", "boutons"))
def keys(R, z, k): box(-.3, .3, -.33, -.26, .32, .37, paint("#f4eedd", 0), .008); [box(-.27 + i * .06, -.24 + i * .06, -.335, -.28, .35, .385, paint("#1a1518", 0), 0) for i in range(10)]
mk("vadim", keys, coat="#1d1b24", coat2="#f1ecdf", skin=4, hair="long", hc="#3a3036", ex=("col",))
def spark(R, z, k): basket(-.18, -.3, .2, ["#c8322b"]); ball((.2, -.3, .5), .035, glow("#ffd76a", 14), seg=12); tube([(.19, -.26, .32), (.2, -.3, .48)], .01, wood("#d9b97a")); lamp((.2, -.42, .52), (1, .75, .35), 4); [ball((.2 + .09 * math.cos(i * 1.05), -.3, .5 + .09 * math.sin(i * 1.05)), .012, glow("#ffb347", 10), seg=8) for i in range(6)]
mk("zoe", spark, coat="#8a4a6a", coat2="#e6b85a", skin=2, hair="boucles", hc="#3a1f18", hat="foulard" if False else None, ex=("echarpe",), band="#e6b85a", k=.78)
def scroll(R, z, k): cyl((0, -.32, .36), .035, .4, paint("#f4ead0"), (0, 90, 0)); ball((.02, -.36, .35), .035, paint("#b8232c"), seg=14)
mk("corbin", scroll, coat="#26262e", coat2="#e8e2d2", skin=0, hair="couronne", hc="#8a8580", hat="haut", hatc="#1c1c24", band="#7a2430", ex=("lunettes", "col"), sleepy=1)
def ring_keys(R, z, k): ring((.2, -.3, .28), .06, .012, brass()); [tube([(.2 + .02 * i, -.31, .22), (.2 + .05 * i, -.31, .08)], .012, brass()) for i in (-1, 0, 1)]
mk("rose", ring_keys, coat="#d08a98", coat2="#fff0ea", skin=0, hair="boucles", hc="#cfa8c0", ex=("tablier", "lunettes"), fat=1.18)
def brush(R, z, k): tube([(-.26, .1, .1), (-.28, .1, 1.2)], .018, wood("#6b4a2f", None, "z")); [tube([(-.28, .1, 1.18), (-.28 + .13 * math.cos(i * .52), .1 + .05 * math.sin(i * .52), 1.18 + .13 * math.sin(i * .52))], .012, mat("#1a1a1e", .8)) for i in range(12)]
mk("samir", brush, coat="#2a2a30", coat2="#c9b48a", skin=2, hair="court", hc="#17110f", hat="haut", hatc="#232328", band="#c8322b", ex=("echarpe",))
def mask(R, z, k): ball((.15, -.33, .36), .1, paint("#f4ead0"), (1, .4, 1.2)); [ball((.15 + s * .035, -.375, .39), .016, mat("#1c1517", .4), (1.4, 1, .6), 10) for s in (-1, 1)]; tube([(.1, -.375, .31), (.15, -.38, .285), (.2, -.375, .31)], .008, mat("#7a2f28", .6))
mk("lucie", mask, coat="#6a2348", coat2="#e6c06a", skin=1, hair="chignon", hc="#231713", ex=("echarpe", "boutons"), band="#e6c06a")
# --- betes
def fur(c, c2=None): return mat(c, .85, grain=.22, col2=c2, scale=(9, 9, 5), bump=.4, sheen=.4)
def snout(z, y, R, m, nose="#1c1517"): ball((0, y, z), R, m, (1, 1.1, .8)); ball((0, y - R * 1.05, z + R * .35), R * .36, mat(nose, .3), seg=14)
def bosco():
    f = fur("#a8713c", "#8a5628"); w = fur("#efe4cd"); ball((0, .05, .32), .25, f, (1, 1, 1.3)); ball((0, -.13, .36), .16, w, (1, .8, 1.35)); [cyl((s * .12, -.16, .12), .065, .26, f, bev=.03) for s in (-1, 1)]; [ball((s * .12, -.2, .04), .08, w, (1, 1.3, .6)) for s in (-1, 1)]
    ball((0, -.03, .8), .23, f); snout(.72, -.22, .11, w); eyes(.82, .23, -.03, dx=.42); [ball((s * .23, .0, .76), .11, fur("#6b3f1e"), (.5, .8, 1.6)) for s in (-1, 1)]; ring((0, 0, .6), .17, .035, paint("#c8322b"), (0, 0, 0)); ball((0, -.19, .56), .035, brass()); tube([(.2, .15, .15), (.34, .1, .3), (.32, .05, .48)], .05, f, lambda t: 1 - .5 * t)
def renarde():
    f = fur("#d5672a", "#b84e1c"); w = fur("#f4ead8"); k = fur("#2a1d1a"); lathe([(0, 0), (.2, 0), (.22, .1), (.17, .4), (.1, .58), (0, .62)], f); ball((0, -.1, .4), .12, w, (1, .8, 1.5)); [cyl((s * .09, -.17, .12), .05, .24, k, bev=.02) for s in (-1, 1)]
    ball((0, -.02, .74), .2, f, (1.1, 1, .92)); cone((0, -.24, .69), .1, .03, .2, w, (90, 0, 0)); ball((0, -.35, .7), .035, mat("#1c1517", .3)); eyes(.77, .2, -.02, dx=.45); [(cone((s * .13, 0, .97), .09, .01, .24, f, (0, s * 12, 0)), cone((s * .13, -.03, .965), .05, .01, .17, k, (0, s * 12, 0))) for s in (-1, 1)]
    tube([(.12, .15, .1), (.36, .12, .12), (.4, .05, .36), (.34, .02, .55)], .1, f, lambda t: .5 + 1.0 * math.sin(t * 2.6)); ball((.345, .02, .56), .065, w, (1, 1, 1.4)); box(-.07, .07, -.4, -.39, .56, .64, paint("#e8c56a"), 0)
def hulotte():
    f = fur("#8a6b4a", "#5f452e"); w = fur("#e6d6b8", "#b89a70"); ball((0, 0, .4), .27, f, (1, .9, 1.45)); ball((0, -.1, .34), .2, w, (1, .9, 1.4)); ball((0, -.01, .82), .25, f, (1.1, .95, .9))
    for s in (-1, 1): cyl((s * .11, -.21, .83), .12, .03, w, (90, 0, 0), bev=.012); ball((s * .1, -.235, .83), .07, glow("#ffc23c", 2.4), (1, .4, 1)); ball((s * .1, -.262, .83), .035, mat("#14100f", .2), (1, .4, 1)); cone((s * .19, .02, 1.05), .07, .0, .2, f, (0, s * 20, 0)); ball((s * .26, .03, .42), .15, f, (.45, .9, 1.7)); [ball((s * .08 + i * .03, -.2, .02), .03, mat("#d9a040", .5), seg=10) for i in (-1, 0, 1)]
    cone((0, -.27, .77), .035, .0, .09, mat("#d9a040", .4), (200, 0, 0)); lamp((0, -.7, .85), (1, .75, .3), 4)
def praline():
    f = fur("#f1e9da", "#d8cbb4"); h = mat("#8f7a5e", .5, grain=.4, scale=(3, 3, 20)); ball((0, .06, .38), .26, f, (1, 1, 1.15)); [cyl((s * .12, -.12, .13), .055, .28, f, bev=.02) for s in (-1, 1)]; [cyl((s * .12, -.13, .03), .06, .07, mat("#3a2f2a", .5)) for s in (-1, 1)]
    ball((0, -.06, .8), .18, f, (.95, 1, 1.15)); ball((0, -.2, .7), .12, fur("#e6cdbb"), (1, .9, .85)); eyes(.83, .19, -.05, dx=.5); [ball((s * .045, -.31, .73), .014, mat("#5a3a34", .6), seg=8) for s in (-1, 1)]; [tube([(s * .08, 0, .96), (s * .14, .05, 1.14), (s * .24, .12, 1.18)], .04, h, lambda t: 1 - .7 * t) for s in (-1, 1)]; [ball((s * .24, 0, .84), .09, f, (1.5, .5, .6)) for s in (-1, 1)]
    ball((0, -.2, .54), .06, f, (.7, .7, 1.8)); ring((0, .0, .58), .15, .025, paint("#2f7d8a"), (0, 0, 0)); cone((.06, -.17, .5), .05, .03, .08, brass()); box(.02, .14, -.33, -.32, .62, .68, paint("#e8c56a"), 0)
def minuit():
    f = mat("#1b1922", .45, sheen=.6, bump=.2, grain=.2, scale=(8, 8, 8)); lathe([(0, 0), (.2, 0), (.22, .1), (.16, .4), (.1, .56), (0, .6)], f); [cyl((s * .08, -.17, .12), .045, .24, f, bev=.02) for s in (-1, 1)]; ball((0, -.02, .74), .2, f, (1.08, .95, .92)); [cone((s * .12, 0, .94), .08, .01, .19, f, (0, s * 10, 0)) for s in (-1, 1)]
    for s in (-1, 1): ball((s * .085, -.18, .76), .048, glow("#c8e84a", 2.6), (1, .5, 1.1)); ball((s * .085, -.202, .76), .016, mat("#0a0a0a", .2), (.7, .5, 2.2), 10); [tube([(s * .06, -.2, .68), (s * .25, -.2, .67 + .04 * q)], .004, mat("#d8d6e0", .6)) for q in (-1, 0, 1)]
    ball((0, -.215, .695), .018, mat("#d98a94", .5), seg=10); tube([(.14, .12, .06), (.36, .08, .12), (.36, .02, .42), (.26, 0, .56), (.32, 0, .68)], .04, f, lambda t: 1 - .3 * t); ring((0, 0, .57), .12, .022, paint("#a8232e"), (0, 0, 0)); ball((0, -.13, .54), .028, brass())
P.update(bosco=bosco, mousse=renarde, hulotte=hulotte, praline=praline, minuit=minuit)
# --- conducteur (4 allures) et Controleur
def chef(t):
    c = ["#5a5a62", "#2f4a58", "#1f3b57", "#1a2a48"][t]; person(coat=c, coat2="#d9b46a" if t > 1 else "#8a8a92", skin=1, hair="court", hc="#6b5a50", hat="casquette", hatc=c if t else "#6b5a48", ex=("echarpe",) + (("boutons",) if t > 0 else ()) + (("col",) if t > 2 else ()), band=["#8a7a66", "#c8452f", "#c8322b", "#d9a32c"][t], hem="#2b2230")
    if t > 0: ball((0, -.24, .74 + .172 + .13), .035, brass())
    if t > 1: [ball((s * .19, -.02, .67), .075, brass(), (1, 1, .5)) for s in (-1, 1)]
    if t > 0: lantern(.24, -.3, .2, 1 + .15 * t)
for t in range(4): P["chef%d" % t] = lambda t=t: chef(t)
def ombre():
    m = mat("#cfcac2", .9, emit=.05); lathe([(0, .02), (.24, .0), (.26, .06), (.22, .4), (.16, .7), (.08, .78), (0, .79)], m); ball((0, 0, .93), .2, m, (.95, .95, 1.1)); cyl((0, .0, 1.13), .19, .14, m, bev=.03); ball((0, -.18, 1.07), .16, m, (1, .7, .13)); [tube([(s * .15, 0, .66), (s * .26, -.06, .46), (s * .18, -.2, .36)], .055, m) for s in (-1, 1)]
    box(-.09, .09, -.27, -.25, .3, .42, mat("#c9c4b8", .8), 0)
P["ombre"] = ombre
if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    for n in a[1:] or P:
        reset(125, 1.0, 1.5, 0, .69, 6, 48, (.42, .40, .50), .75); sun((-52, -30, 0), (.70, .78, 1), 2.2); area((-1.2, -3, 2.4), (52, 0, -22), (1, .84, .66), 120, 2, 2); area((2, -2, .8), (80, 0, 45), (1, .6, .4), 22, 1, 1)
        P[n](); save("%s/%s.png" % (a[0], n))
