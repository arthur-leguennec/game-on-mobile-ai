"""Racines - l'accueil : une coupe du sol. En haut la ville et l'arbre, dessous neuf chambres au bout des racines.
Usage : blender -b -P art/accueil.py -- <dossier> <sol|haut_a|haut_b|arbre0..4|fin|icone>     puis art/emballe.py"""
import bpy, sys, os, math, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import base, objets as O
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; OUT, WHAT = A[0], A[1]; hx = srgb; PX, L = 95, 9.6; TH = math.radians(12); U = O.U
CH = [(-2.95, -2.05), (0, -2.35), (2.95, -2.05), (-2.95, -4.75), (0, -5.0), (2.95, -4.75), (-2.95, -7.45), (0, -7.65), (2.95, -7.45)]; RC = .93
CHEM = [[(-.35, 0), (-1.2, -.55), (-2.0, -1.0), (-2.45, -1.32)], [(0, 0), (.06, -.7), (0, -1.45)], [(.35, 0), (1.2, -.5), (2.0, -1.0), (2.45, -1.32)],
        [(-.28, 0), (-1.15, -.95), (-1.62, -2.3), (-1.72, -3.5), (-2.2, -4.18)], [(.16, 0), (1.05, -1.1), (1.38, -2.7), (1.05, -3.75), (.55, -4.24)], [(.28, 0), (1.25, -.95), (1.68, -2.3), (1.72, -3.5), (2.2, -4.18)],
        [(-.2, 0), (-1.05, -1.2), (-1.44, -2.9), (-1.62, -5.1), (-1.78, -6.3), (-2.22, -6.88)], [(-.1, 0), (-.95, -1.3), (-1.26, -3.1), (-1.36, -5.2), (-1.05, -6.4), (-.55, -6.88)], [(.22, 0), (1.18, -1.2), (1.54, -3.0), (1.62, -5.1), (1.78, -6.3), (2.22, -6.88)]]
ICO = WHAT == "icone"
if ICO: CH = [(-40 - i, -40) for i in range(5)]; CHEM = [[(-.35, 0), (-1.1, -.35), (-2.0, -.55), (-2.9, -1.25)], [(-.2, 0), (-.7, -.9), (-1.25, -1.6), (-1.35, -2.9)], [(.02, 0), (.12, -1.0), (-.12, -2.0), (.1, -3.4)], [(.22, 0), (.75, -.8), (1.05, -1.8), (1.6, -2.7)], [(.35, 0), (1.2, -.45), (1.9, -.5), (2.9, -1.05)]]
def lisse(P, m=40):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, m); i = np.clip(t.astype(int), 0, len(P) - 2); f = (t - i)[:, None]; a, b = P[i], P[i + 1]; pa, pb = P[np.maximum(i - 1, 0)], P[np.minimum(i + 2, len(P) - 1)]; return .5 * (2 * a + (b - pa) * f + (2 * pa - 5 * a + 4 * b - pb) * f ** 2 + (3 * a - pa - 3 * b + pb) * f ** 3)
def creux(x, z):
    r = np.min([np.hypot(x - a, (z - b) * (1 + .05 * math.sin(a * 3 + b))) * (1 + .035 * np.sin(np.arctan2(z - b, x - a) * 3 + a * 2 + b) + .02 * np.sin(np.arctan2(z - b, x - a) * 7 + b)) for a, b in CH], 0) / RC; return r
def face(x, z): r = creux(x, z); return .22 * (vnoise(np.stack([x + 20, z + 20], 1), .9, 3) - .5) + .10 * (vnoise(np.stack([x + 20, z + 20], 1), 4, 4) - .5) + np.where(r < 1, 1.15 * np.sqrt(np.clip(1 - r ** 2.6, 0, 1)), 0) - .13 * np.exp(-((r - 1.06) / .09) ** 2)
def cam(v0, v1, px=PX, w=L):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.sensor_fit = "HORIZONTAL"; c.ortho_scale = w; c.clip_end = 200; o = bpy.data.objects.new("c", c); up = Vector((0, math.sin(TH), math.cos(TH))); o.location = up * (v0 + v1) / 2 + Vector((0, -math.cos(TH), math.sin(TH))) * 60; o.rotation_euler = (math.pi / 2 - TH, 0, 0); bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y = round(w * px), round((v1 - v0) * px)
def rendre(n): bpy.context.scene.render.filepath = f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True)
def lampe(x, y, z, e, c, r=.25): l = bpy.data.lights.new("p", "POINT"); l.energy, l.color, l.shadow_soft_size = e, c, r; o = bpy.data.objects.new("p", l); o.location = (x, y, z); bpy.context.collection.objects.link(o)

def sol():
    """profil d'un sol urbain : horizon A noir et grumeleux, remblai de demolition, limon a silex, argile a taches de rouille (gley), craie fissuree"""
    scene(56, 0, 3.6, (1, .95, .88), (.70, .76, .84), .62, .10, True, .35); G = O.G = Geo(); base.RNG = np.random.default_rng(12); R = base.RNG
    nx, nz = 860, 1120; x, z = np.meshgrid(np.linspace(-5.1, 5.1, nx), np.linspace(.02, -12.9, nz), indexing="ij"); x, z = x.ravel(), z.ravel(); y = face(x, z)
    p = np.stack([x + 20, z + 20], 1); y = y + .035 * np.sin((z + .5 * x) * 9 + vnoise(p, 2, 21) * 9) * (vnoise(p, .7, 22) > .52)          # coups de beche
    V = np.stack([x, y, z], 1); I = (np.arange(nx - 1)[:, None] * nz + np.arange(nz - 1)); F = np.stack([I, I + 1, I + nz + 1, I + nz], 2).reshape(-1, 4)
    fx, fz = x[F[:, 0]], z[F[:, 0]]; p = np.stack([fx + 20, fz + 20], 1); d = -fz + (vnoise(p, .45, 6) - .5) * 1.3 + (vnoise(p, 2.5, 7) - .5) * .28
    K = np.array([0, 1.15, 1.28, 3.25, 3.4, 6.2, 6.7, 9.3, 9.6, 12.9]); H = [hx(c) for c in ("2b231b", "352a20", "6d5f4e", "75664f", "94733f", "8a6a3e", "76705c", "6c6a5a", "b5ad97", "c4bda8")]
    C = np.stack([np.interp(d, K, [h[i] for h in H]) for i in range(3)], 1); gl = np.clip((vnoise(p * [1, .45], 2.6, 14) - .56) * 6, 0, 1) * np.clip((d - 6.1) * 2, 0, 1) * np.clip((9.5 - d) * 2, 0, 1); gl = gl * .62; C = C * (1 - gl[:, None]) + hx("7a5636") * gl[:, None]
    fi = np.exp(-(np.abs(vnoise(p, 1.5, 15) - .5) / .012) ** 2) * (d > 9.5); C = C * (1 - .6 * fi[:, None]); C *= (.74 + .52 * vnoise(p, 7, 8))[:, None]; r = creux(fx, fz); C = np.where(r[:, None] < 1, C * (.50 + .25 * vnoise(p, 5, 9))[:, None], C); G.add("terre", V, F, C)
    def libre(a, b, m=1.14): return creux(np.array([a]), np.array([b]))[0] > m
    n = 0
    while n < 620:                                                # gravats en haut, silex dans le limon, blocs de craie en bas
        a, b = R.uniform(-4.95, 4.95), -R.uniform(.5, 12.4)
        if not libre(a, b): continue
        q = -b; s = R.uniform(.025, .085) * (2.3 if R.random() < .10 else 1); c = [hx("9c958a"), hx("8b8378")][n % 2] if q < 3.4 else [hx("4b4640"), hx("d8d2c4"), hx("6b6258")][n % 3] if q < 6.6 else hx("85806c") if q < 9.4 else hx("d4cebc")
        if 6.6 < q < 9.3 and R.random() < .8: n += 1; continue
        G.ball("pierre", a, face(np.array([a]), np.array([b]))[0] - .01, b, s * R.uniform(.9, 1.8), s, s * R.uniform(.55, 1.0), c * R.uniform(.7, 1.05), 10, 7, .30, n % 40); n += 1
    for a, b, k, t in ((-4.3, -3.3, 7, .3), (4.25, -3.35, 4, -.5), (1.5, -3.5, 3, .7), (-1.45, -3.35, 4, -.2)):                            # briques du remblai, dans tous les sens
        for i in range(k): G.box("brique", a + R.uniform(-.38, .38), -.04, b + R.uniform(-.24, .30), .24, .20, .10, hx("8a4a36") * R.uniform(.55, .95), rz=0)
    G.tube("metal", [(-5.2, .02, -9.2), (-1.9, .02, -9.26)], .23, hx("6d5a4a"), 26); G.tube("metal", [(-1.9, .02, -9.26), (-1.78, .02, -9.27)], .29, hx("5b4a3d"), 26); G.tube("metal", [(-1.86, -.02, -9.265), (-1.76, -.02, -9.27)], .18, hx("0d0b0a"), 20)
    G.tube("verre", [(3.95, -.1, -6.2), (4.32, -.1, -6.05), (4.40, -.1, -6.02), (4.60, -.1, -5.95)], [.11, .11, .045, .04], hx("4d6a4c"), 16)
    for a, b, lg in ((-4.6, -1.6, 1.0), (4.0, -4.3, .8), (.85, -6.3, .9)): t = np.linspace(0, 1, 14); G.tube("terre", np.stack([a + np.sin(t * 5) * .10, 0 * t - .05, b - t * lg], 1), .045, hx("231c15"), 8)     # galeries de lombric
    for k, P in enumerate(CHEM):
        Q = lisse(P, 46); w = (1.75 if ICO else 1) * np.interp(np.linspace(0, 1, 46), [0, .12, 1], [.17, .115, .05]) * (1 + .12 * np.sin(np.arange(46) * .9 + k)); yy = np.array([face(np.array([a]), np.array([b]))[0] for a, b in Q]); yy = np.convolve(np.pad(yy, 4, "edge"), np.ones(9) / 9, "valid"); X = np.stack([Q[:, 0], yy - .05 - .02 * (k % 3), Q[:, 1]], 1); X[0, 1] = .5; G.tube("ecorce", X, w, hx("7d6a54"), 14)
        for i in range(6, 44, 2): s = 1 if R.random() < .5 else -1; q = X[i]; e = R.uniform(.15, .7); T = np.array([q, q + [s * e * .5, -.02, -e * R.uniform(0, .5)], q + [s * e * .8, 0, -e * R.uniform(.5, 1.1)]]); G.tube("ecorce", lisse(T, 9), np.linspace(.024, .004, 9), hx("9d8a6e"), 6)
        a, b = CH[k]
        for i in range(16): t = -.2 + R.uniform(-1.3, 1.3) + math.pi / 2; e = R.uniform(.12, .42); q = np.array([a + math.cos(t) * RC, -.02, b + math.sin(t) * RC]); T = np.array([q, q + [R.uniform(-.06, .06), .02, -e * .5], q + [R.uniform(-.1, .1), .03, -e]]); G.tube("ecorce", lisse(T, 9), np.linspace(.016, .003, 9), hx("cfc3a6"), 5)
    for i in range(420): a = R.uniform(-5, 5); b = -R.uniform(0, .9); e = R.uniform(.15, .7) * (1.6 if R.random() < .1 else 1); T = np.array([[a, -.05, b], [a + R.uniform(-.15, .15), -.08, b - e * .5], [a + R.uniform(-.3, .3), -.05, b - e]]); (G.tube("ecorce", lisse(T, 9), np.linspace(.011, .003, 9), hx("b3a386"), 5) if libre(a, b - e, 1.0) else 0)
    n = 24000; P = np.stack([R.uniform(-5.1, 5.1, n), R.uniform(-.12, 5.2, n), np.zeros(n)], 1); P[:, 2] = .10 * vnoise(P[:, :2] + 30, .8, 5); P = P[vnoise(P[:, :2] + 50, .9, 17) > .36]; G.box("terre", 0, 2.6, -.25, 10.4, 5.4, .27, hx("4a4030")); pal = np.array(O.VERT + O.CLAIR[:3]); G.blades("herbe", P, .15, .013, pal[np.clip((vnoise(P[:, :2] + 9, 1.1, 2) * 9).astype(int), 0, 7)])
    for i in range(14): a = R.uniform(-4.9, 4.9); O.touffe(a, R.uniform(.5, 3.6), .12, R.uniform(.10, .26), (O.VERT, O.CLAIR, O.SOMBRE)[i % 3], None, .7, .05)
    for a, h in ((-4.45, .95), (-4.2, .7), (3.3, .8), (4.7, 1.05)):                                                                         # patience et graminees seches de l'an dernier
        for j in range(3): b = a + R.uniform(-.1, .1); T = np.array([[b, .3, 0], [b + .03, .3, h * .5], [b + R.uniform(-.12, .12), .3, h]]); X = lisse(T, 10); G.tube("ecorce", X, .008, hx("8a7350"), 5); q = X[5:]; G.leaves("mousse", np.repeat(q, 6, 0) + R.normal(0, .02, (len(q) * 6, 3)), np.tile([0, -1, .4], (len(q) * 6, 1)), .035, [hx("7a4f30"), hx("8d6238")])
    G.build(mats, ("ecorce", "terre", "peau", "pierre", "verre")); cam(-12.4, 1.9); rendre("icone" if ICO else "sol"); ICO or json.dump(dict(px=PX, larg=L, bas=-12.4, haut=1.9, ch=CH, rc=RC, chem=[[[round(float(v), 3) for v in q] for q in lisse(P, 14)] for P in CHEM]), open(OUT + "/coupe.json", "w"))

def haut(b):
    """le fond : barres d'habitation des annees 60 au loin, immeubles de rapport a toit de zinc devant"""
    scene(48, 0, 4.2 if b else 1.1, (1, .93, .82) if b else (.9, .94, 1), (.68, .76, .88) if b else (.74, .78, .82), .65 if b else .95, .05 if b else .4, True, .40 if b else .1); G = O.G = Geo(); base.RNG = np.random.default_rng(31); R = base.RNG; rn = np.random.default_rng(78); r2 = np.random.default_rng(4)
    def fen(X, Z, y, a, h, col="222b33"): G.box("verre", X, y, Z, a, .03, h, hx(col))
    for x, w, h in ((-4.9, 2.6, 4.3), (-1.4, 1.15, 6.1), (1.55, 1.2, 5.2), (3.9, 2.9, 3.7)):                 # barres : panneaux prefabriques, loggias, edicule d'ascenseur
        c = hx("a7a397") * rn.uniform(.85, 1.05); G.box("beton", x, 9, -.2, w, 1.2, h, c); nz_ = int(h / .27); nx_ = max(3, int(w / .30)); gx, gz = np.meshgrid(np.arange(nx_), np.arange(nz_)); gx, gz = gx.ravel(), gz.ravel(); X = x + (gx - (nx_ - 1) / 2) * (w - .06) / nx_; Z = -.13 + gz * .27; log = gx % 3 == 1
        fen(X[~log], Z[~log] + .03, 8.39, .15, .13); G.box("beton", X[log], 8.42, Z[log], .24, .06, .20, c * .42); G.box("beton", X[log], 8.37, Z[log] - .01, .25, .03, .08, (hx("8f8c80"), hx("7f8a88"), hx("9a8f7c"))[int(rn.integers(3))]); G.box("beton", x, 8.395, -.2 + np.arange(1, nz_) * .27 - .012, w, .012, .012, c * .7); G.box("beton", x + w * .2, 9, h - .2, .5, .6, .22, c * .8); [G.tube("metal", [(x - w * .2 + q, 9, h - .2), (x - w * .2 + q, 9, h + e)], .010, O.NOIR, 5) for q, e in ((0, .45), (.12, .25))]
    x = -5.5
    while x < 5.4:
        w = rn.uniform(1.0, 1.9); e = int(rn.integers(3, 6)); h = e * .40 + .30; cx = x + w / 2; c = [hx(q) for q in ("b3a88f", "a89f8c", "8c6350", "b8b09c", "9c9484")][int(rn.integers(5))]; y = 6; m = "brique" if c[0] < .30 and c[2] < .12 else "mur"; G.box(m, cx, y, -.2, w, 1.2, h, c); n = max(3, int(w / .30)); X = cx + (np.arange(n) - (n - 1) / 2) * (w - .10) / n
        for k in range(e):
            Z = np.full(n, .02 + k * .40); mur = rn.random(n) < .10; fen(X[~mur], Z[~mur], 5.392, .13, .24); mur.any() and G.box("brique", X[mur], 5.39, Z[mur], .13, .03, .24, hx("8a7c6c")); G.box("pierre", X, 5.38, Z - .025, .17, .05, .02, c * 1.12)
            vol = rn.random(n) < .45; vol.any() and [G.box("bois", X[vol] + s * .10, 5.385, Z[vol], .055, .02, .24, (hx("6f7a70"), hx("7b7466"), hx("5d6a74"))[k % 3]) for s in (-1, 1)]
            G.box("pierre", cx, 5.385, .33 + k * .40, w, .03, .018, c * 1.05)
        g = hx("777d80") if rn.random() < .7 else hx("4b4e54"); z = h - .2; G.box("pierre", cx, y - .02, z, w + .05, 1.26, .05, c * 1.05); G.box("tole", cx, y, z + .05, w * .99, 1.2, .34, g, taper=.16); q = cx + (np.arange(n // 2) - (n // 2 - 1) / 2) * w / max(1, n // 2) * .8; G.box("pierre", q, 5.46, z + .07, .17, .12, .22, c); fen(q, 0 * q + z + .10, 5.395, .10, .15)
        for s in (-1, 1): 
            if rn.random() < .8: G.box("brique", x + w / 2 + s * (w / 2 - .09), y, z, .14, .5, .62, hx("80584a")); G.cyl("tuile", np.array(x + w / 2 + s * (w / 2 - .09)), 5.84, z + .62, .035, .09, hx("9a6044"), n=8)
        if rn.random() < .5: a = cx + rn.uniform(-.3, .3); G.tube("metal", [(a, 6, z + .3), (a + .02, 6, z + .85)], .008, O.NOIR, 5); G.box("metal", a, 6, z + np.array([.62, .70, .78]), np.array([.24, .19, .14]), .01, .01, O.NOIR)
        if b and r2.random() < .72:                                 # vigne vierge : part du pied, contourne les fenetres
            a0 = cx + r2.uniform(-.3, .3) * w; hh = h * r2.uniform(.45, 1.05)
            for i in range(int(r2.integers(9, 20))): a = a0 + r2.normal(0, .26) * w; L = hh * r2.uniform(.4, 1); mm = int(L * 110); t = r2.random(mm); P = np.stack([a + (a - a0) * t * .5 + .06 * np.sin(t * 8 + i) + R.normal(0, .045, mm), 0 * t + 5.35, -.2 + t * L], 1); P = P[(P[:, 0] > x) & (P[:, 0] < x + w)]; len(P) and G.leaves("feuille", P, np.tile([0, -1, .5], (len(P), 1)), .055, O.VERT if i % 3 else O.SOMBRE)
        if b and r2.random() < .5: [O.touffe(cx + r2.uniform(-.4, .4) * w, 5.6, z + .35, r2.uniform(.07, .16), O.CLAIR + O.VERT[:2], None, .8, .045, False) for i in range(5)]
        x += w + (rn.uniform(.25, .6) if rn.random() < .25 else 0)
    if b: [O.touffe(R.uniform(-5, 5), 4.4, R.uniform(.0, .35), R.uniform(.20, .55), (O.VERT, O.CLAIR, O.SOMBRE)[i % 3], None, .8, .055, False) for i in range(34)]
    G.build(mats, ("ecorce",)); cam(.2, 9.0); rendre("haut_b" if b else "haut_a")

def arbre(k):                                                    # le platane du jeu, en plus fin
    scene(56, 0, 4.4, (1, .93, .82), (.68, .76, .88), .65, .08, True, .45); G = O.G = Geo(); base.RNG = np.random.default_rng(50 + k); H = (2.3, 3.2, 4.15, 5.0, 5.7)[k]; t0, p0 = O.touffe, O.PLAT
    O.touffe = lambda x, y, z, r, pal=O.VERT, n=None, flat=.8, size=.05, coeur=True: t0(x, y, z, r, pal, int((n or 300) * 1.1), flat * .8, size * .62, coeur); O.FIN = True; O.mere(k); O.FIN = False; O.touffe = t0
    Z = max(float(np.concatenate(v)[:, 2].max()) for v in G.v.values()); f = H / Z; W = 0
    for m in G.v: G.v[m] = [v * np.array([f, f, f]) for v in G.v[m]]; W = max(W, max(float(np.abs(v[:, 0]).max()) for v in G.v[m]))
    G.build(mats, ("ecorce", "peau")); cam(-.45, H + .75, PX, W * 2 + .3); rendre("arbre%d" % k)

def pose(G, f, x, y, z, k, rz):                                  # un objet du jeu, place dans une scene plus grande
    g = O.G = Geo(); f(); rz += 0; c, s = math.cos(rz), math.sin(rz)
    for m in g.v: V, F, C = np.concatenate(g.v[m]), np.concatenate(g.f[m]), np.concatenate(g.c[m]); G.add(m, np.stack([(V[:, 0] * c - V[:, 1] * s) * k + x, (V[:, 0] * s + V[:, 1] * c) * k + y, V[:, 2] * k + z], 1), F, C)
    O.G = G
def fin():
    """19 mai : la cour de la centrale en potager. Buttes, tuteurs, arrosoir, bulldozer rouille, quatre personnes au travail"""
    scene(56, 0, 4.4, (1, .93, .82), (.68, .76, .88), .65, .08, True, .40); G = O.G = Geo(); base.RNG = np.random.default_rng(5); R = base.RNG; n = 26000; P = np.stack([R.uniform(-5.2, 5.2, n), R.uniform(-3.4, 6, n), np.zeros(n)], 1); P[:, 2] = .12 * vnoise(P[:, :2] + 30, .7, 5)
    G.box("terre", 0, 1.2, -.25, 10.6, 9.8, .27, hx("4a4030")); pot = (P[:, 0] > -1.6) & (P[:, 0] < 4.4) & (P[:, 1] < 1.5) & (P[:, 1] > -2.8); P = P[~pot & (vnoise(P[:, :2] + 50, .8, 17) > .34)]; pal = np.array(O.VERT + O.CLAIR[:3]); G.blades("herbe", P, .15, .013, pal[np.clip((vnoise(P[:, :2] + 9, 1.1, 2) * 9).astype(int), 0, 7)])
    for j in range(4):                                            # quatre rangs : tomates tuteurees, pommes de terre, salades, un rang juste seme
        y = -2.3 + j * 1.05; a = np.linspace(-1.5, 4.3, 60); G.tube("terre", np.stack([a, 0 * a + y, .02 + .03 * np.sin(a * 7)], 1), .17, hx("57432f"), 12)
        for i in range(12):
            x = -1.35 + i * .5 + R.uniform(-.05, .05)
            if j == 3 or R.random() < .08: continue
            if j == 1: O.touffe(x, y, .28, R.uniform(.13, .20), O.SOMBRE + O.VERT[:2], None, .7, .06)
            elif j == 0: O.touffe(x, y, .24, R.uniform(.09, .13), O.CLAIR, None, .5, .06)
            else: h = R.uniform(.75, .95); G.tube("ecorce", [(x, y, .1), (x + R.uniform(-.05, .05), y, h)], .014, hx("9a8560"), 5); [O.touffe(x + R.uniform(-.05, .05), y, .25 + q * .16, R.uniform(.07, .11), O.VERT, None, .8, .045) for q in range(int(R.integers(1, 4)))]
    pose(G, lambda: O.epave(O.dozer, 0), -3.3, .2, .02, 1.45, .5); pose(G, O.banc, -2.5, 2.6, .02, 1.25, .1); pose(G, O.citerne, 4.3, 2.7, .02, 1.3, 0)
    for k, x, y, z, a in ((0, .15, -1.75, 1.25, .5), (1, 2.45, -.75, 1.25, -.9), (3, 3.55, 1.35, 1.2, 1.4), (2, -2.3, 2.5, 1.2, .2)): pose(G, lambda: O.gens(k), x, y, .02, z, a)
    G.cyl("metal", 1.0, 1.35, .02, .13, .22, hx("7d8688"), .12, n=18); G.tube("metal", [(1.10, 1.35, .08), (1.34, 1.35, .30)], .022, hx("7d8688"), 7); G.tube("metal", [(.88, 1.35, .22), (.94, 1.35, .36), (1.10, 1.35, .24)], .014, hx("6a7274"), 6)
    for i in range(12): O.touffe(R.uniform(2.8, 5) * (1 if i % 2 else -1), R.uniform(4, 5.6), .15, R.uniform(.20, .45), (O.VERT, O.CLAIR, O.SOMBRE)[i % 3], None, .8, .055)
    G.build(mats, ("ecorce", "terre", "peau", "pierre", "verre")); cam(-1.15, 4.4); rendre("fin")

if WHAT in ("sol", "icone"): sol()
elif WHAT.startswith("haut"): haut(WHAT[-1] == "b")
elif WHAT == "fin": fin()
else: arbre(int(WHAT[-1]))
