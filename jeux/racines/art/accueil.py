"""Racines - l'accueil : une coupe du sol. En haut la ville et l'arbre, dessous neuf chambres au bout des racines.
Usage : blender -b -P art/accueil.py -- <dossier> <sol|haut_a|haut_b|arbre0..4|titre> [police.ttf]     puis art/emballe.py"""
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
def lisse(P, m=40):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, m); i = np.clip(t.astype(int), 0, len(P) - 2); f = (t - i)[:, None]; a, b = P[i], P[i + 1]; pa, pb = P[np.maximum(i - 1, 0)], P[np.minimum(i + 2, len(P) - 1)]; return .5 * (2 * a + (b - pa) * f + (2 * pa - 5 * a + 4 * b - pb) * f ** 2 + (3 * a - pa - 3 * b + pb) * f ** 3)
def creux(x, z):
    r = np.min([np.hypot(x - a, z - b) for a, b in CH], 0) / RC; return r
def face(x, z): r = creux(x, z); return .22 * (vnoise(np.stack([x + 20, z + 20], 1), .9, 3) - .5) + .10 * (vnoise(np.stack([x + 20, z + 20], 1), 4, 4) - .5) + np.where(r < 1, 1.15 * np.sqrt(np.clip(1 - r ** 2.6, 0, 1)), 0) - .13 * np.exp(-((r - 1.06) / .09) ** 2)
def cam(v0, v1, px=PX, w=L):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.sensor_fit = "HORIZONTAL"; c.ortho_scale = w; c.clip_end = 200; o = bpy.data.objects.new("c", c); up = Vector((0, math.sin(TH), math.cos(TH))); o.location = up * (v0 + v1) / 2 + Vector((0, -math.cos(TH), math.sin(TH))) * 60; o.rotation_euler = (math.pi / 2 - TH, 0, 0); bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y = round(w * px), round((v1 - v0) * px)
def rendre(n): bpy.context.scene.render.filepath = f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True)
def lampe(x, y, z, e, c, r=.25): l = bpy.data.lights.new("p", "POINT"); l.energy, l.color, l.shadow_soft_size = e, c, r; o = bpy.data.objects.new("p", l); o.location = (x, y, z); bpy.context.collection.objects.link(o)

def sol():
    scene(56, 0, 4.4, (1, .80, .54), (.42, .55, .78), .42, .06, True, .55); G = O.G = Geo(); base.RNG = np.random.default_rng(12); R = base.RNG
    nx, nz = 860, 1120; x, z = np.meshgrid(np.linspace(-5.1, 5.1, nx), np.linspace(.02, -12.9, nz), indexing="ij"); x, z = x.ravel(), z.ravel(); y = face(x, z); V = np.stack([x, y, z], 1); I = (np.arange(nx - 1)[:, None] * nz + np.arange(nz - 1)); F = np.stack([I, I + 1, I + nz + 1, I + nz], 2).reshape(-1, 4)
    fx, fz = x[F[:, 0]], z[F[:, 0]]; p = np.stack([fx + 20, fz + 20], 1); d = -fz + (vnoise(p, .55, 6) - .5) * 1.1 + (vnoise(p, 2.5, 7) - .5) * .25; K = np.array([0, .35, .55, 1.5, 1.7, 3.6, 3.9, 6.4, 6.8, 9.2, 12.9]); H = [hx(c) for c in ("33251a", "3a2a1c", "5a3f28", "69492d", "7a5836", "80603e", "5f4a38", "58463a", "4a3c36", "30292a", "141318")]
    C = np.stack([np.interp(d, K, [h[i] for h in H]) for i in range(3)], 1) * (.72 + .6 * vnoise(p, 6, 8))[:, None]; r = creux(fx, fz); C = np.where(r[:, None] < 1, hx("4a3020") * (.75 + .5 * vnoise(p, 5, 9))[:, None], C); G.add("terre", V, F, C)
    # cailloux, briques, objets oublies
    n = 0
    while n < 460:
        a, b = R.uniform(-4.9, 4.9), -R.uniform(.35, 12.4); 
        if creux(np.array([a]), np.array([b]))[0] < 1.12: continue
        s = R.uniform(.03, .11) * (1.9 if R.random() < .10 else 1); c = [hx("a89a84"), hx("8a8078"), hx("6f675f"), hx("b59a72")][R.integers(4)] * R.uniform(.45, .95) * np.interp(-b, [0, 8, 12.4], [1, .8, .25]); G.ball("pierre", a, face(np.array([a]), np.array([b]))[0] - .01, b, s * R.uniform(.9, 1.5), s, s * R.uniform(.7, 1.05), c, 12, 8, .22, n % 40); n += 1
    for a, b, k in ((-4.1, -3.35, 5), (3.9, -6.1, 6), (.9, -9.0, 5), (-3.9, -9.35, 4)):
        for i in range(k): G.box("brique", a + (i % 3) * .30 + R.uniform(-.04, .04), -.02, b + (i // 3) * .13, .26, .22, .11, hx("8f4a32") * R.uniform(.5, .9), rz=R.uniform(-.08, .08))
    for x0, x1 in ((-5.2, -1.75), (-.75, 5.2)): G.tube("metal", [(x0, .02, -9.95), (x1, .02, -10.02)], .24, hx("5c5a58"), 26); [G.tube("metal", [(q, .02, -9.98), (q + .14, .02, -9.98)], .29, hx("4a4846"), 26) for q in np.arange(x0 + .3, x1, 1.6)]
    G.tube("verre", [(3.7, -.1, -3.6), (4.12, -.1, -3.48), (4.2, -.1, -3.455), (4.42, -.1, -3.40)], [.12, .12, .05, .045], hx("3f7a5a"), 16); a = np.arange(10) / 10 * 6.283; G.cyl("metal", -4.25, -.04, -6.2, .30, .10, hx("8a5a38"), n=30, ax=1); G.box("metal", -4.25 + np.cos(a) * .32, -.0, -6.2 + np.sin(a) * .32 - .05, .10, .10, .10, hx("8a5a38"))
    # racines : une par chambre
    for k, P in enumerate(CHEM):
        Q = lisse(P, 46); w = np.interp(np.linspace(0, 1, 46), [0, .12, 1], [.17, .125, .07]); yy = np.array([face(np.array([a]), np.array([b]))[0] for a, b in Q]); yy = np.convolve(np.pad(yy, 4, "edge"), np.ones(9) / 9, "valid"); X = np.stack([Q[:, 0], yy - .05 - .02 * (k % 3), Q[:, 1]], 1); X[0, 1] = .5; G.tube("ecorce", X, w, hx("7a5236"), 14)
        for i in range(8, 42, 4): s = 1 if (i // 4 + k) % 2 else -1; q = X[i]; e = R.uniform(.25, .6); T = np.array([q, q + [s * e * .5, -.02, -e * .4], q + [s * e * .8, 0, -e * 1.0]]); G.tube("ecorce", lisse(T, 9), np.linspace(.032, .006, 9), hx("8a6040"), 7)
        a, b = CH[k]; t = np.linspace(0, 6.283, 60); q = RC * 1.05 * (1 + .025 * np.sin(t * 5 + k)); [G.tube("ecorce", np.stack([a + np.cos(t + h) * q * (1 + .035 * np.sin(t * 3 + h * 2)), 0 * t - .10 - .05 * np.sin(t * 4 + h), b + np.sin(t + h) * q * (1 + .035 * np.cos(t * 3 + h))], 1), .058 + .018 * np.sin(t * 2 + h), hx("7a5236"), 10) for h in (0, 2.1)]
        G.blades("mousse", np.stack([a + R.uniform(-.62, .62, 260), R.uniform(.05, .6, 260), 0 * R.uniform(size=260) + b - RC * .74], 1), .12, .012, np.array(O.VERT)[R.integers(0, 5, 260)] * .7); lampe(a, -.15, b + .30, 9, (1, .62, .26), .3)
    for i in range(120): a = R.uniform(-5, 5); e = R.uniform(.3, 1.3); T = np.array([[a, -.05, .0], [a + R.uniform(-.15, .15), -.08, -e * .5], [a + R.uniform(-.3, .3), -.05, -e]]); G.tube("ecorce", lisse(T, 9), np.linspace(.018, .004, 9), hx("94704a"), 5)
    # surface
    n = 26000; P = np.stack([R.uniform(-5.1, 5.1, n), R.uniform(-.12, 5.2, n), np.zeros(n)], 1); P[:, 2] = .10 * vnoise(P[:, :2] + 30, .8, 5); G.box("terre", 0, 2.6, -.25, 10.4, 5.4, .27, hx("2c3a18")); pal = np.array(O.VERT + O.CLAIR[:2]); G.blades("herbe", P, .20, .016, pal[np.clip((vnoise(P[:, :2] + 9, 1.1, 2) * 9).astype(int), 0, 6)]); P2 = P[:2600] * [1, 0, 0] + [0, -.10, .02]; G.blades("herbe", P2 - np.stack([0 * P2[:, 0], 0 * P2[:, 0], R.uniform(0, .10, 2600)], 1), .24, .016, pal[R.integers(0, 7, 2600)], .7)
    P = np.stack([R.uniform(-4.9, 4.9, 210), R.uniform(0, 3.2, 210), R.uniform(.16, .26, 210)], 1); [O.petales(P[i::5], c, .045) for i, c in enumerate(O.FL[:5])]
    for i in range(20): a = R.uniform(1.6, 4.9) * (1 if i % 2 else -1); O.touffe(a, R.uniform(.6, 3.6), .16, R.uniform(.16, .36), (O.VERT, O.CLAIR, O.SOMBRE)[i % 3], None, .8, .05)
    G.build(mats, ("ecorce", "terre", "peau", "pierre", "verre")); cam(-12.4, 1.9); rendre("sol"); json.dump(dict(px=PX, larg=L, bas=-12.4, haut=1.9, ch=CH, rc=RC, chem=[[[round(float(v), 3) for v in q] for q in lisse(P, 14)] for P in CHEM]), open(OUT + "/coupe.json", "w"))

def haut(b):
    scene(48, 0, 5.2 if b else 1.5, (1, .74, .44) if b else (.55, .70, 1), (.62, .66, .80) if b else (.20, .32, .56), .8 if b else .55, .05, True, .55 if b else .55); G = O.G = Geo(); base.RNG = np.random.default_rng(31); R = base.RNG; rn = np.random.default_rng(77)
    for y, h0, h1, n in ((9, 3.0, 5.6, 11), (6, 1.5, 3.7, 9)):
        x = -5.4
        while x < 5.4:
            w = rn.uniform(.95, 1.6); h = rn.uniform(h0, h1) * (1.0 if abs(x + w / 2) > 1.6 else .72); tp = rn.random(); cx = x + w / 2; c = [hx("b7a88e"), hx("c9bfa9"), hx("a08a74"), hx("8f959a"), hx("b9806a")][int(rn.integers(5))]; zb = -.2; G.box("mur" if tp < .7 else "beton", cx, y, zb, w, 1.2, h, c); nx_, nz_ = max(2, int(w / .26)), int(h / .34); gx, gz = np.meshgrid(np.arange(nx_), np.arange(nz_)); gx, gz = gx.ravel(), gz.ravel(); X = cx + (gx - (nx_ - 1) / 2) * (w - .12) / nx_; Z = zb + .25 + gz * .34; on = rn.random(len(X)) < (.09 if not b else .16); keep = Z < h - .3
            G.box("verre", X[keep & ~on], y - .605, Z[keep & ~on], .13, .03, .19, hx("222e3a")); G.box("lampe", X[on & keep], y - .605, Z[on & keep], .13, .03, .19, hx("ffc46a") * .5); G.box("beton", cx, y - .02, zb + h, w + .08, 1.28, .07, c * .8); G.box("beton", X[keep], y - .63, Z[keep] - .03, .17, .06, .025, c * 1.1)
            if tp < .4: G.box("tuile", cx, y, zb + h + .07, w * .98, 1.2, .5, hx("9a4a34"), taper=.55)
            elif tp < .7: G.cyl("bois", cx + .1, y, zb + h + .25, .22, .36, hx("7a5a44")); G.cyl("tole", cx + .1, y, zb + h + .61, .26, .16, hx("4a7a86"), .02); [G.box("metal", cx + .1 + s, y - .1, zb + h, .03, .03, .27, O.NOIR) for s in (-.16, .16)]
            else: G.tube("metal", [(cx - .2, y, zb + h), (cx - .2, y, zb + h + .8)], .018, O.NOIR, 6); G.box("metal", cx - .2, y, zb + h + np.array([.4, .55, .7]), np.array([.4, .3, .2]), .02, .02, O.NOIR)
            if b:
                for i in range(int(w * 7)): O.touffe(cx + R.uniform(-.5, .5) * w, y - .5 + R.uniform(0, .5), zb + h + R.uniform(.05, .3), R.uniform(.12, .30), (O.VERT, O.CLAIR, O.SOMBRE)[i % 3], None, .75, .055)
                for i in range(int(w * 9)): a = cx + R.uniform(-.5, .5) * w; Lh = R.uniform(.3, .85) * h; m = int(Lh * 60); t = R.random(m) ** 1.4; P = np.stack([a + .10 * np.sin(t * 6 + i) + R.normal(0, .035, m), 0 * t + y - .66, zb + h - t * Lh], 1); G.leaves("feuille", P, np.tile([0, -1, .5], (m, 1)), .055, O.VERT if i % 3 else O.CLAIR)
                P = np.stack([cx + R.uniform(-.5, .5, 40) * w, 0 * R.uniform(size=40) + y - .72, zb + h - R.uniform(-.2, .6, 40) * h * .5], 1); [O.petales(P[i::4], O.FL[i], .05) for i in range(4)]
            x += w + rn.uniform(.02, .30)
    if b: [O.touffe(R.uniform(-5, 5), 4.4, R.uniform(.0, .5), R.uniform(.35, .7), (O.VERT, O.CLAIR, O.SOMBRE)[i % 3], None, .8, .06) for i in range(26)]
    else: [O.branche([(q, 4.6, 0), (q + .06, 4.6, .6), (q - .03, 4.6, 1.2)], .045, .012, hx("4a4644")) for q in (-4.4, -3.3, 2.7, 4.2)]
    G.build(mats, ("ecorce",)); cam(.2, 9.0); rendre("haut_b" if b else "haut_a")

def arbre(k):
    scene(48, 0, 5.4, (1, .78, .50), (.50, .64, .86), .75, .05, True, .75); G = O.G = Geo(); base.RNG = np.random.default_rng(50 + k); R = base.RNG; H = (2.2, 3.1, 4.1, 5.0, 5.7)[k]; r = H * .40; h = H * .50; tr = (.12, .19, .27, .35, .42)[k]; bk = hx("6f4c33")
    for i in range(6): a = i * 1.047; O.branche([(math.cos(a) * tr * .7, math.sin(a) * tr * .7, -.05), (math.cos(a + .5) * tr * .42, math.sin(a + .5) * tr * .42, h * .45), (math.cos(a + 1) * tr * .5, math.sin(a + 1) * tr * .5, h)], tr * .72, tr * .40, bk, 14)
    for i in range(7 + k): a = i / (7 + k) * 6.283; e = tr * U(2.6, 4.2); O.branche([(math.cos(a) * tr * .5, math.sin(a) * tr * .5, h * .20), (math.cos(a) * tr * 1.4, math.sin(a) * tr * 1.4, .10), (math.cos(a + .2) * e, math.sin(a + .2) * e * .7, -.06)], tr * .5, .03, bk, 12)
    C = [(0, 0, H - r * .55, r * .5)]; n = 8 + 2 * k
    for i in range(n): a = i / n * 6.283 + .2; e = r * U(.62, .98); C.append((math.cos(a) * e, math.sin(a) * e * .7, h + r * U(.0, .42), r * U(.26, .40)))
    for i in range(n // 2 + 2): a = i / (n // 2 + 2) * 6.283; e = r * U(.36, .55); C.append((math.cos(a) * e, math.sin(a) * e * .7, h + r * U(.55, .86), r * U(.28, .40)))
    sz = .070 + .008 * k
    for j, (x, y, z, q) in enumerate(C):
        O.branche([(0, 0, h * .72), (x * .45, y * .45, h + (z - h) * .35), (x, y, z)], tr * .42, .03, bk); pal = (O.VERT, O.CLAIR + O.VERT[1:2], O.VERT + O.SOMBRE[:1])[j % 3]; O.touffe(x, y, z, q * .9, pal, int(1500 * q ** 1.3) + 300, .74, sz)
        for i in range(10): d = R.normal(0, 1, 3); d /= np.linalg.norm(d); f = q * U(.28, .5); O.touffe(x + d[0] * q * U(.7, 1.1), y + d[1] * q * .8, z + d[2] * q * .75, f, (pal, O.CLAIR + O.VERT[1:2], O.VERT)[i % 3], int(1100 * f ** 1.3) + 90, U(.5, .85), sz, False)
    Ca = np.array(C)
    def sur(m): d = R.normal(0, 1, (m, 3)); d[:, 1] = -np.abs(d[:, 1]); d /= np.linalg.norm(d, axis=1)[:, None]; c = Ca[R.integers(0, len(C), m)]; return c[:, :3] + d * c[:, 3:] * [1.05, 1.05, .8]
    if k: O.petales(sur(70 + 50 * k), [hx("fff0dc"), hx("ffd3dc")], .055)
    if k > 1: O.petales(sur(50 + 40 * k), [hx("ff9db4"), hx("ffc2cf")], .06)
    if k > 2: [G.ball("braise", *p, .055, .055, .065, hx("ffb52e"), 10, 8) for p in sur(24)]
    if k > 3:
        for i in range(12): a = -r * .95 + i * r * .172; z = h + r * .1 - U(.1, .7); y = -r * .5; G.tube("ecorce", [(a, y, z + .7), (a, y, z)], .010, bk, 4); G.ball("lampe", a, y, z - .06, .07, .07, .09, hx("ffb84a") * .5, 12, 9)
    G.build(mats, ("ecorce", "peau")); cam(-.45, H + .75, PX, r * 3.1); rendre("arbre%d" % k)

def pose(G, f, x, y, z, k, rz):                                  # un objet du jeu, place dans une scene plus grande
    g = O.G = Geo(); f(); rz += 0; c, s = math.cos(rz), math.sin(rz)
    for m in g.v: V, F, C = np.concatenate(g.v[m]), np.concatenate(g.f[m]), np.concatenate(g.c[m]); G.add(m, np.stack([(V[:, 0] * c - V[:, 1] * s) * k + x, (V[:, 0] * s + V[:, 1] * c) * k + y, V[:, 2] * k + z], 1), F, C)
    O.G = G
def fin():
    """le dernier tableau : les gens reviennent vivre sous les branches"""
    scene(56, 0, 5.6, (1, .72, .42), (.62, .66, .80), .75, .05, True, .6); G = O.G = Geo(); base.RNG = np.random.default_rng(5); R = base.RNG; n = 30000; P = np.stack([R.uniform(-5.2, 5.2, n), R.uniform(-3.4, 6, n), np.zeros(n)], 1); P[:, 2] = .12 * vnoise(P[:, :2] + 30, .7, 5); pal = np.array(O.VERT + O.CLAIR[:2]); G.box("terre", 0, 1.2, -.25, 10.6, 9.8, .27, hx("2c3a18")); G.blades("herbe", P, .17, .015, pal[np.clip((vnoise(P[:, :2] + 9, 1.1, 2) * 9).astype(int), 0, 6)])
    P = np.stack([R.uniform(-5, 5, 420), R.uniform(-3.2, 4, 420), R.uniform(.14, .24, 420)], 1); [O.petales(P[i::5], c, .045) for i, c in enumerate(O.FL[:5])]
    pose(G, lambda: O.epave(O.dozer, 0), -3.15, .6, .06, 1.35, .5); pose(G, lambda: O.bete(4, 0, "cerf"), 3.6, 1.6, .06, .95, .3); pose(G, O.banc, 1.55, .2, .06, 1.35, .15); pose(G, O.fontaine, -.9, 2.7, .06, 1.2, 0)
    for k, x, y, z, a in ((0, -1.75, -.6, 1.25, .4), (1, -.75, -1.2, 1.2, .9), (2, -.05, -1.05, 1.2, -.8), (3, 1.35, .1, 1.1, .1), (1, 1.85, .12, 1.0, -.1), (0, -3.0, -.75, .95, 1.2), (2, 2.9, .5, 1.15, -1.0), (3, .9, 1.9, 1.1, .5), (1, -.2, 2.0, 1.1, -.3), (3, -2.3, 2.2, 1.0, .2), (0, .55, -1.5, .85, -1.1)): pose(G, lambda: O.gens(k), x, y, .06, z, a)
    G.box("bois", -.40, -1.75, .30, 1.15, .55, .05, hx("8a5c38")); [G.box("bois", -.40 + a, -1.75 + b, .05, .05, .05, .27, hx("6e4a2e")) for a in (-.5, .5) for b in (-.2, .2)]; [G.ball("peau", -.40 + a, -1.75 + b, .39, .055, .055, .05, c, 12, 8) for a, b, c in ((-.3, 0, hx("d8432c")), (-.18, .1, hx("e8a01c")), (.1, -.05, hx("d8432c")), (.26, .08, hx("86b83c")), (.0, .12, hx("e8a01c")))]
    t = np.linspace(0, 1, 26); Q = np.stack([-5.2 + 10.4 * t, 0 * t + .9, 3.5 - .55 * np.sin(t * np.pi * 3) ** 2], 1); G.tube("ecorce", Q, .010, hx("4a3626"), 5); [G.ball("lampe", q[0], q[1], q[2] - .08, .06, .06, .08, hx("ffb84a") * .5, 12, 9) for q in Q[1:-1]]
    for i in range(9): a = -4.4 + i * .52; q = np.linspace(0, 1, 2); G.box("mur", a, 3.6, 1.32, .36, .015, .48, (hx("e6dcc4"), hx("c8503c"), hx("5f93b0"), hx("f0b428"))[i % 4]) if i < 4 else 0
    G.tube("ecorce", [(-4.9, 3.6, 1.85), (-2.4, 3.6, 1.82)], .008, hx("4a3626"), 5); [G.tube("bois", [(a, 3.6, 0), (a, 3.6, 1.95)], .035, hx("6e4a2e"), 8) for a in (-4.9, -2.4)]
    for i in range(18): O.touffe(R.uniform(2.6, 5) * (1 if i % 2 else -1), R.uniform(3.5, 5.6), .2, R.uniform(.25, .55), (O.VERT, O.CLAIR, O.SOMBRE)[i % 3], None, .8, .055)
    G.build(mats, ("ecorce", "terre", "peau", "pierre", "verre")); cam(-1.15, 4.4); rendre("fin")

def titre(ttf):
    scene(64, 0, 5.0, (1, .80, .54), (.50, .62, .84), .7, .05, True, .8); G = O.G = Geo(); base.RNG = np.random.default_rng(8); R = base.RNG
    cu = bpy.data.curves.new("t", "FONT"); cu.body = "Racines"; cu.font = bpy.data.fonts.load(ttf); cu.size = 2.0; cu.extrude = .20; cu.resolution_u = 16; cu.align_x = "CENTER"; cu.space_character = 1.06; o = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(o); o.rotation_euler[0] = math.pi / 2; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(rotation=True)
    m = o.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = .020; bpy.ops.object.modifier_apply(modifier="r"); w = o.modifiers.new("w", "SMOOTH"); w.factor = .8; w.iterations = 7; bpy.ops.object.modifier_apply(modifier="w"); me = o.data; n = len(me.vertices); P = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", P); P = P.reshape(-1, 3); N = np.empty(n * 3, np.float32); me.vertices.foreach_get("normal", N); N = N.reshape(-1, 3); q = np.stack([P[:, 0] * 4 + P[:, 2] * .8, P[:, 2] * 1.1 - P[:, 0] * .3], 1) + 30; k = np.abs(vnoise(q, 1.3, 3) - .5) * 2; P2 = P + N * ((k - .35) * .085)[:, None]; me.vertices.foreach_set("co", P2.astype(np.float32).ravel())
    f = len(me.polygons); a = me.attributes.new("col", "FLOAT_COLOR", "FACE"); vi = np.empty(f, np.int32); st = np.empty(f, np.int32); me.polygons.foreach_get("loop_start", st); lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", lv); vi = lv[st]; C = hx("f0cf98") * (.42 + .85 * k[vi])[:, None]; a.data.foreach_set("color", np.concatenate([C, np.ones((f, 1))], 1).astype(np.float32).ravel()); me.materials.clear(); me.materials.append(mats("ecorce")); [setattr(p, "use_smooth", True) for p in me.polygons]
    lo, hi = P2[:, 2].min(), P2[:, 2].max(); front = P2[(P2[:, 1] < -.10)]; bas = front[front[:, 2] < lo + .30]; top = front[front[:, 2] > hi - .75]
    for i in range(46): p = bas[R.integers(len(bas))]; e = U(.25, .8); s = U(-.4, .4); G.tube("ecorce", lisse([p + [0, .06, .05], p + [s * .3, .02, -e * .5], p + [s, .05, -e]], 12), np.linspace(.042, .006, 12), hx("e0b880") * U(.5, .9), 8)
    for i in range(58): p = top[R.integers(len(top))]; O.touffe(p[0], p[1] - .02, p[2] + .02, U(.05, .10), (O.VERT, O.CLAIR)[i % 2], None, .8, .042, False)
    P = top[R.integers(0, len(top), 34)] + [0, -.10, .05]; O.petales(P[::2], hx("fff0dc"), .05); O.petales(P[1::2], hx("ff9db4"), .05); G.build(mats, ("ecorce",)); w = float(P2[:, 0].max() - P2[:, 0].min()) + .7; cam(lo - .75, hi + .35, 100, w); rendre("titre")
if WHAT == "sol": sol()
elif WHAT.startswith("haut"): haut(WHAT[-1] == "b")
elif WHAT == "fin": fin()
elif WHAT == "titre": titre(A[2])
else: arbre(int(WHAT[-1]))
