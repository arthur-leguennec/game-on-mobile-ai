"""Racines - tout ce qui bouge ou change : arbres, machines, animaux, eau, gens. Meme soleil que les quartiers (ville.py).
Usage : blender -b -P art/objets.py -- <dossier> [nom ...]     (image, puis ombre portee nom_o.png)"""
import bpy, sys, os, math, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import base
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; OUT, NAMES = A[0], A[1:]; PX, YAW, PITCH = 100, 26, math.radians(58); hx = srgb; G = None; U = lambda a, b: base.RNG.uniform(a, b)
CAD = [None]
def cadre(w, h, cy=0.0, rz=YAW, px=PX, om=1): CAD[0] = (w, h, cy, rz, px, om)
VERT = [hx(c) for c in ("4f8f2a", "6da432", "3f7a27", "86b83c", "5b9630")]; CLAIR = [hx(c) for c in ("9cc444", "b6d058", "82b238", "cbdc6a")]; SOMBRE = [hx(c) for c in ("2f6a2c", "3f7d35", "26572a", "4d8a3a")]; OR = [hx(c) for c in ("e8c24a", "f4d873", "d6a433")]
SAULE = [hx(c) for c in ("5fa08c", "82bda4", "4a8878", "a6d3b6", "6fb09a")]; RONCE = [hx(c) for c in ("8c2f5e", "a83c6c", "6c2450", "c2557f")]; FL = [hx(c) for c in ("fff3d6", "ffd23f", "ff8fa3", "b79bff", "ff6f4f", "ffffff")]; ECO = hx("6a4a32"); ACIER, NOIR = hx("6d757b"), hx("25282c")
def touffe(x, y, z, r, pal=VERT, n=None, flat=.8, size=.05, coeur=True):
    P, N = cloud((x, y, z), r, n or int(1100 * (r / .3) ** 1.8) + 60, flat); G.leaves("feuille", P, N, size, pal)
    if coeur: G.ball("feuille", x, y, z, r * .6, r * .6, r * .55 * flat, np.array(pal[2]) * .45, 14, 9)
def petales(P, col, r=.03, m="mousse"): P = np.asarray(P, float).reshape(-1, 3); [G.leaves(m, P + base.RNG.normal(0, r * .35, P.shape), np.tile([0, 0, 1.0], (len(P), 1)), r, np.atleast_2d(col), .5, .9, .1) for _ in range(4)]
def pied(r, n=8, pal=VERT):
    for i in range(n): a = i / n * 6.283 + U(-.2, .2); e = r * U(.8, 1.1); touffe(math.cos(a) * e, math.sin(a) * e, .04, U(.05, .10), pal, None, .8, .036)
def herbes(r, n, h=.12, pal=None): a, e = U(0, 6.283) + base.RNG.random(n) * 6.283, r * np.sqrt(base.RNG.random(n)); pal = np.array(pal or VERT + CLAIR); G.blades("herbe", np.stack([np.cos(a) * e, np.sin(a) * e, 0 * a], 1), h, .009, pal[base.RNG.integers(0, len(pal), n)])
def branche(P, r0, r1, col=ECO, n=10, m="ecorce"):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, 14); i = np.clip(t.astype(int), 0, len(P) - 2); f = (t - i)[:, None]; a, b = P[i], P[i + 1]; pa, pb = P[np.maximum(i - 1, 0)], P[np.minimum(i + 2, len(P) - 1)]; Q = .5 * (2 * a + (b - pa) * f + (2 * pa - 5 * a + 4 * b - pb) * f ** 2 + (3 * a - pa - 3 * b + pb) * f ** 3); s = np.linspace(0, 1, 14); G.tube(m, Q, r0 + (r1 - r0) * s ** .8, col, n); return Q

def mere(k):
    r = (.72, .90, 1.10, 1.30, 1.48)[k]; h = (.62, .80, .98, 1.16, 1.32)[k]; tr = (.11, .145, .18, .215, .25)[k]; cadre(r * 2.9 + .5, r * 2.5 + h * .7 + .7, h * .40 + .1, om=1.5)
    for i in range(5): a = i * 1.257; branche([(math.cos(a) * tr * .5, math.sin(a) * tr * .5, 0), (math.cos(a + .5) * tr * .35, math.sin(a + .5) * tr * .35, h * .5), (math.cos(a + 1) * tr * .5, math.sin(a + 1) * tr * .5, h)], tr * .75, tr * .42)
    for i in range(8 + k): a = i / (8 + k) * 6.283 + U(-.2, .2); L = (.62 + .13 * k) * U(.75, 1.2); branche([(math.cos(a) * tr * .4, math.sin(a) * tr * .4, h * .30), (math.cos(a) * tr * 1.5, math.sin(a) * tr * 1.5, .11), (math.cos(a + .25) * L * .7, math.sin(a + .25) * L * .7, .05), (math.cos(a + .1) * L * 1.15, math.sin(a + .1) * L * 1.15, -.03)], tr * .55, .018)
    n = 7 + 2 * k; C = [(0, 0, h + r * .56, r * .46)]
    for i in range(n): a = i / n * 6.283 + .3; e = r * U(.60, .84); C.append((math.cos(a) * e, math.sin(a) * e, h + r * U(-.06, .26), r * U(.25, .37)))
    for i in range(n // 2 + 1): a = i / (n // 2 + 1) * 6.283; e = r * .44; C.append((math.cos(a) * e, math.sin(a) * e, h + r * U(.34, .54), r * U(.25, .36)))
    for j, (x, y, z, q) in enumerate(C):
        branche([(0, 0, h * .7), (x * .5, y * .5, h * .95), (x, y, z)], tr * .4, .02); pal = (VERT, CLAIR + VERT[1:2], VERT + SOMBRE[:1])[j % 3]; touffe(x, y, z, q * .92, pal, int(3200 * q ** 1.5) + 300, .70, .040 + .003 * k)
        for i in range(11):                                   # bouquets plus petits en surface : casse la boule
            d = base.RNG.normal(0, 1, 3); d[2] = abs(d[2]) * .8 - .1; d /= np.linalg.norm(d); f = q * U(.26, .46); touffe(x + d[0] * q * U(.72, 1.06), y + d[1] * q * U(.72, 1.06), z + d[2] * q * .72, f, (pal, CLAIR + VERT[1:2], VERT)[i % 3], int(2600 * f ** 1.4) + 120, U(.5, .85), .038 + .003 * k, False)
    def sur(n): d = base.RNG.normal(0, 1, (n, 3)); d[:, 2] = np.abs(d[:, 2]) + .15; d /= np.linalg.norm(d, axis=1)[:, None]; c = np.array(C)[base.RNG.integers(0, len(C), n)]; return c[:, :3] + d * c[:, 3:] * [1.02, 1.02, .78]
    if k >= 1: petales(sur(60 + 40 * k), [hx("fff0dc"), hx("ffd3dc")], .032)
    if k >= 2: petales(sur(40 + 30 * k), [hx("ff9db4"), hx("ffc2cf")], .036)
    if k >= 3:
        for p in sur(16 + 10 * (k - 3)): G.ball("braise", *p, .034, .034, .04, hx("ffb52e"), 8, 6)
    if k >= 4:
        for i in range(11): a = i / 11 * 6.283; x, y = math.cos(a) * r * .86, math.sin(a) * r * .86; z = h - U(.05, .3); G.tube("ecorce", [(x, y, h + .1), (x, y, z)], .006, ECO, 4); G.ball("lampe", x, y, z - .04, .042, .042, .055, hx("ffb84a") * .5, 10, 8)

def ronce(k):
    s = (.52, .66, .80)[k]; cadre(s * 2.7 + .3, s * 2.4 + .6, .2); n = (11, 15, 20)[k]
    for i in range(n):
        a = i / n * 6.283 * 1.6 + U(-.2, .2); L, H = s * U(.75, 1.15), s * U(.6, 1.05); t = np.linspace(0, 1, 15); P = np.stack([np.cos(a + t * .9) * L * t, np.sin(a + t * .9) * L * t, H * np.sin(t * 2.75) + .02], 1); G.tube("ecorce", P, .034 * (1.2 - .85 * t), hx("6e2a3e"), 8)
        for j in range(1, 14): q = U(0, 6.28); d = np.array([math.cos(q), math.sin(q), U(-.2, .8)]); G.tube("ecorce", [P[j], P[j] + d * .035, P[j] + d * .075], [.013, .008, .001], hx("e8c9a0"), 4)
        f = P[base.RNG.integers(2, 15, 14 + 6 * k)] + base.RNG.normal(0, .03, (14 + 6 * k, 3)); G.leaves("feuille", f, np.tile([0, 0, 1.0], (len(f), 1)), .05, RONCE if i % 3 else RONCE + SOMBRE[:2], .8)
        if k or i % 3 == 0: petales(P[[9, 12]] + [0, 0, .03], [hx("ff8fb0"), hx("ffc4d4")], .042)
        if k > 1: [G.ball("braise", *(P[j] + [0, 0, .035]), .026, .026, .026, hx("ff3f6a"), 8, 6) for j in (7, 11)]
    pied(.2, 6, SOMBRE)
def saule(k):
    h = (.72, .90, 1.08)[k]; r = (.50, .64, .78)[k]; cadre(r * 2.8 + .4, r * 2 + h + .6, .42); branche([(0, 0, 0), (.06, 0, h * .4), (-.05, .02, h * .75), (0, 0, h)], .085 + .02 * k, .05, hx("84705a"))
    for i in range(6): a = i * 1.05; branche([(0, 0, h * .6), (math.cos(a) * r * .4, math.sin(a) * r * .4, h * 1.0), (math.cos(a) * r * .8, math.sin(a) * r * .8, h * .98)], .04, .012, hx("84705a")); a2 = a + .5; branche([(0, 0, .12), (math.cos(a2) * .15, math.sin(a2) * .15, .04), (math.cos(a2) * .34, math.sin(a2) * .34, -.02)], .05, .012, hx("84705a"))
    touffe(0, 0, h + .10, r * .62, SAULE, 1400 + 500 * k, .5, .042); m = (95, 140, 190)[k]; Q = []
    for i in range(m): a = U(0, 6.283); e = r * math.sqrt(U(.12, 1.05)); L = h * U(.55, 1.0) * (.6 + .4 * e / r); t = np.linspace(0, 1, 30); z0 = h + .20 * (1 - (e / r) ** 2) + .02; Q.append(np.stack([math.cos(a) * e * (1 + .14 * np.sin(t * 2)), math.sin(a) * e * (1 + .14 * np.sin(t * 2)), np.maximum(z0 + .05 * np.sin(t * 3) - L * t ** 1.15, .03)], 1))
    Q = np.concatenate(Q) + base.RNG.normal(0, .010, (m * 30, 3)); N = Q * [1, 1, 0] + [0, 0, .15]; G.leaves("feuille", Q, N, .032, SAULE, .5, .4)
    if k: petales(Q[base.RNG.integers(0, len(Q), 50 * k)], [hx("fff2b8"), hx("ffffff")], .024)
    if k > 1: [G.ball("braise", *p, .022, .022, .03, hx("8fe8ff"), 8, 6) for p in Q[base.RNG.integers(0, len(Q), 26)]]
def champi(k):
    f = (.9, 1.12, 1.34)[k]; cadre(1.5 * f + .5, 1.5 * f + .5, .25); cap = [hx("d8701c"), hx("cf4a18"), hx("c02a28")][k] * .8; L = [(0, .04, .58, .34), (.36, -.08, .38, .22), (-.33, -.10, .34, .21), (-.06, -.36, .22, .15), (.24, .32, .44, .19), (-.34, .28, .26, .15), (.46, .20, .2, .11), (.16, -.42, .14, .09), (-.50, .06, .16, .10)][:(5, 7, 9)[k]]
    for x, y, h, r in L:
        x, y, h, r = x * f, y * f, h * f, r * f; branche([(x + .03, y, 0), (x - .02, y, h * .5), (x, y, h)], r * .30, r * .19, hx("f0e2c4"), 14, "peau"); u, v = np.meshgrid(np.arange(36) / 36 * 6.283, np.linspace(0, 1, 14), indexing="ij"); q = r * np.sin(v * 1.62); P = np.stack([np.cos(u) * q, np.sin(u) * q, h + r * .78 * np.cos(v * 1.62) - .10 * r], 2).reshape(-1, 3) + [x, y, 0]; I = np.arange(36)[:, None] * 14 + np.arange(13); J = ((np.arange(36) + 1) % 36)[:, None] * 14 + np.arange(13); c = cap * (1.15 - .45 * np.tile(np.arange(13) / 12, 36))[:, None]; G.add("peau", P, np.stack([J, I, I + 1, J + 1], 2).reshape(-1, 4), c); G.cyl("braise" if k > 1 else "peau", x, y, h - .12 * r, r * .97, .01, hx("ffb060") * (1 if k < 2 else .5), n=36)
        for i in range(12): a = i * 2.4; v = .15 + .105 * i; v = min(v, 1.3); q = r * math.sin(v); G.ball("peau", x + math.cos(a) * q, y + math.sin(a) * q, h + r * .78 * math.cos(v) - .09 * r, r * .10, r * .10, r * .05, hx("fff4dc"), 10, 6)
    herbes(.5 * f, 260, .10); pied(.42 * f, 6)

# ------------------------------------------------------------ machines : phares, vitres, verins. Avant vers +x
def phare(x, y, z): G.box("lampe", x, y, z, .02, .05, .045, hx("ffe2a8") * .8)
def gyro(x, y, z): G.cyl("braise", x, y, z, .03, .05, hx("ff8a1e"), n=10)
def chenille(y, L=.78): 
    for i in range(16): a = i / 16 * 6.283; 
    G.box("metal", 0, y, .04, L * .82, .15, .17, NOIR); [G.cyl("metal", x, y - .075, .125, .105, .15, NOIR, n=16, ax=1) for x in (-L * .40, L * .40)]; [G.box("metal", np.linspace(-L * .42, L * .42, 15), y, z, .03, .17, .018, hx("3b4046")) for z in (.215, .012)]; [G.cyl("metal", x, y + s * .076, .11, .05, .012 * s, hx("8b8f90"), n=12, ax=1) for x in np.linspace(-L * .32, L * .32, 4) for s in (-1, 1)]
def cabine(x, y, z, a, b, h, col): G.box("metal", x, y, z, a, b, .06, col); G.box("verre", x, y, z + .05, a * .92, b * .92, h, hx("1d2b38")); [G.box("metal", x + i * a * .46, y + j * b * .46, z + .05, .025, .025, h, col) for i in (-1, 1) for j in (-1, 1)]; G.box("metal", x, y, z + .05 + h, a * 1.08, b * 1.08, .035, col)
def dozer(d):
    cadre(1.9, 1.8, .15, YAW + 90 * d); J = hx("e8a01c"); [chenille(s * .27) for s in (-1, 1)]; G.box("metal", -.04, 0, .15, .80, .38, .20, J, taper=.04); G.box("metal", .20, 0, .35, .34, .30, .12, J * .95, taper=.1); G.box("metal", np.linspace(.08, .32, 5), 0, .475, .02, .22, .012, NOIR); cabine(-.16, 0, .34, .30, .34, .23, J); G.cyl("metal", .10, .11, .46, .025, .20, NOIR, n=10); gyro(-.16, .08, .67)
    for s in (-1, 1): G.box("metal", .34, s * .30, .12, .36, .05, .06, hx("b87c16")); G.tube("metal", [(.12, s * .2, .34), (.46, s * .2, .20)], .022, hx("c9ccc8"), 8); phare(.375, s * .11, .40)
    t = np.linspace(-.5, .5, 9); 
    for i in range(8): z0, z1 = .02 + i * .045, .02 + (i + 1) * .045; x0, x1 = .50 + .25 * (z0 - .2) ** 2 * 4, .50 + .25 * (z1 - .2) ** 2 * 4; G.add("metal", [[x0, -.48, z0], [x0, .48, z0], [x1, .48, z1], [x1, -.48, z1], [x0 + .035, -.48, z0], [x0 + .035, .48, z0], [x1 + .035, .48, z1], [x1 + .035, -.48, z1]], [[0, 1, 2, 3], [4, 5, 6, 7], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]], hx("9aa0a0") * (1.15 if i > 5 else .9 if i > 1 else 1.4))
def buche(d):
    cadre(2.2, 2.0, .2, YAW + 90 * d); J = hx("b83324"); [G.cyl("metal", x, s * .26 - .06, .15, .15, .12, NOIR, n=22, ax=1) or G.cyl("metal", x, s * .26 + s * .062, .15, .07, .012 * s, hx("b0a898"), n=14, ax=1) for x in (-.32, .10) for s in (-1, 1)]; G.box("metal", -.10, 0, .17, .72, .36, .20, J, taper=.04); G.box("metal", -.32, 0, .37, .30, .32, .13, J * .9, taper=.1); cabine(-.02, .03, .36, .28, .30, .24, J); gyro(-.02, .08, .70); [phare(.265, s * .12, .27) for s in (-1, 1)]
    branche([(.14, -.10, .36), (.26, -.10, .66), (.44, -.05, .60), (.56, -.02, .34)], .045, .035, J, 10, "metal"); G.tube("metal", [(.16, -.02, .42), (.40, -.02, .58)], .018, hx("d0d2cf"), 8); G.cyl("metal", .62, -.02, .27, .235, .022, hx("c9ccc8"), n=40); q = np.arange(20) / 20 * 6.283; G.box("metal", .62 + np.cos(q) * .24, -.02 + np.sin(q) * .24, .268, .06, .035, .026, hx("e4e6e2"), rz=q + .5); G.cyl("metal", .62, -.02, .29, .06, .07, NOIR, n=16)
def toupie(d):
    cadre(2.4, 2.1, .2, YAW + 90 * d); J = hx("dcd6c6"); O = hx("cf5f1e"); [G.cyl("metal", x, s * .25 - .055, .14, .14, .11, NOIR, n=20, ax=1) or G.cyl("metal", x, s * .25 + s * .057, .14, .065, .012 * s, hx("b0a898"), n=12, ax=1) for x in (-.44, -.16, .40) for s in (-1, 1)]; G.box("metal", -.06, 0, .15, 1.12, .32, .08, NOIR); G.box("metal", .42, 0, .20, .28, .42, .16, O, taper=.03); cabine(.42, 0, .34, .26, .40, .17, O); [phare(.565, s * .14, .25) for s in (-1, 1)]; gyro(.40, 0, .60)
    t = np.linspace(0, 1, 24); a = np.arange(30) / 30 * 6.283; R = .11 + .19 * np.sin(np.clip(t * 1.12, 0, 1) * np.pi) ** .7 * (1 - .25 * t); X, Z = .20 - .78 * t, .46 + .17 * t; P = np.stack([X[:, None] + .2 * R[:, None] * np.sin(a), R[:, None] * np.cos(a), Z[:, None] + R[:, None] * np.sin(a)], 2).reshape(-1, 3); I = np.arange(23)[:, None] * 30 + np.arange(30); K = np.arange(23)[:, None] * 30 + (np.arange(30) + 1) % 30; s = ((np.arange(23)[:, None] * 1.3 + np.arange(30)) % 10) < 2.6; G.add("metal", P, np.stack([K, I, I + 30, K + 30], 2).reshape(-1, 4), np.where(s.ravel()[:, None], O, J)); G.tube("metal", [(-.60, 0, .60), (-.74, 0, .42), (-.80, 0, .2)], [.07, .055, .05], ACIER, 12); G.box("metal", -.52, 0, .2, .05, .3, .34, ACIER)
def drone(d=0):
    cadre(1.5, 1.3, 0, YAW); G.ball("metal", 0, 0, 0, .19, .15, .09, hx("e2ddd0"), 22, 12); G.ball("metal", 0, 0, .03, .12, .10, .08, NOIR, 18, 10); G.ball("braise", .0, -.13, -.03, .06, .05, .05, hx("ff2f1a"), 14, 9); G.cyl("braise", 0, 0, -.20, .075, .12, hx("a03cc8"), n=16); G.cyl("metal", 0, 0, -.09, .085, .02, NOIR, n=16)
    for i in range(4): q = i * 1.5708 + .785; x, y = .36 * math.cos(q), .36 * math.sin(q); G.tube("metal", [(0, 0, .02), (x, y, .06)], .022, NOIR, 8); G.cyl("verre", x, y, .09, .17, .006, hx("8c98a2"), n=26); G.cyl("metal", x, y, .02, .035, .08, NOIR, n=10); th = np.arange(20) / 20 * 6.283; G.box("metal", x + np.cos(th) * .185, y + np.sin(th) * .185, .06, .012, .062, .04, hx("e2ddd0"), rz=th)
def epave(f, k):
    f(0 if k != 1 else 3); 
    for i in range(12): touffe(U(-.42, .42), U(-.32, .32), U(.05, .42), U(.08, .19), (VERT, CLAIR, SOMBRE)[i % 3], None, .75, .042)
    P = np.stack([base.RNG.uniform(-.45, .45, 60), base.RNG.uniform(-.36, .36, 60), base.RNG.uniform(.28, .56, 60)], 1); [petales(P[i::4], FL[i], .034) for i in range(4)]; herbes(.6, 500, .13); pied(.52, 9)
def roue(x, y, r, w): G.cyl("metal", x, y - w / 2, r, r, w, NOIR, n=16, ax=1)
def voiture(g):
    cadre(1.6, 1.4, .1, YAW + 8); c = [hx("5f7d86"), hx("8a4a3c")][0]; G.box("metal", 0, 0, .08, .74, .34, .13, c, taper=.03); G.box("verre", -.04, 0, .20, .42, .30, .13, hx("1c2935"), taper=.18); G.box("metal", -.04, 0, .325, .32, .24, .015, c); [roue(x, s * .16, .075, .06) for x in (-.23, .23) for s in (-1, 1)]; G.box("metal", .37, 0, .10, .02, .3, .04, hx("b9bab4")); [G.box("verre", .375, s * .12, .14, .01, .05, .035, hx("e8e4d4")) for s in (-1, 1)]
    if g: [touffe(U(-.36, .36), U(-.18, .18), U(.12, .34), U(.07, .14), (VERT, CLAIR)[i % 2], None, .7, .036) for i in range(10)]; herbes(.5, 260, .11); P = np.stack([base.RNG.uniform(-.34, .34, 24), base.RNG.uniform(-.16, .16, 24), base.RNG.uniform(.3, .42, 24)], 1); [petales(P[i::3], FL[i], .03) for i in range(3)]
def poils(c, a, n, pal, L=.05): d = base.RNG.normal(0, 1, (n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; P = np.asarray(c) + d * np.asarray(a); N = d * .4 + [-.5, 0, .55]; T = np.cross(N, d); G.leaves("mousse", P, np.cross(d, [0, 1, .2]) + d * .3, L, pal, .35, .22, .0)
def bete(d, fr, kind):
    s = 1 if fr else -1
    if kind == "sang":
        cadre(1.5, 1.35, .1, YAW * 0 + 45 * d + YAW); m = hx("5a4030"); pal = [hx("5a4030"), hx("7a5a40"), hx("3c2a20"), hx("94704e")]
        G.ball("peau", 0, 0, .29, .36, .19, .21, m, 24, 14); G.ball("peau", .14, 0, .33, .22, .17, .20, m, 20, 12); G.ball("peau", .34, 0, .28, .17, .125, .13, m * 1.25, 20, 12); branche([(.38, 0, .27), (.54, 0, .22), (.68, 0, .19)], .10, .062, hx("94684e"), 12, "peau"); G.cyl("peau", .675, 0, .19, .064, .03, hx("d09a84"), n=14, ax=0); poils((-.02, 0, .29), (.355, .185, .205), 5200, pal, .024); poils((.14, 0, .34), (.22, .165, .19), 2600, pal, .024)
        for y in (-1, 1): G.tube("peau", [(.26, y * .10, .38), (.23, y * .13, .46), (.20, y * .14, .50)], [.045, .032, .004], m, 8); G.tube("metal", [(.56, y * .06, .17), (.60, y * .12, .21), (.57, y * .13, .30)], [.018, .015, .003], hx("f4ecd4"), 7); G.ball("metal", .41, y * .085, .33, .016, .016, .016, NOIR, 8, 6)
        x = np.linspace(-.28, .26, 26); G.blades("mousse", np.stack([x, 0 * x, .47 + .05 * np.sin((x + .3) * 4)], 1).repeat(5, 0), .10, .012, pal[2]); L = [(-.20, .10), (-.20, -.10), (.18, .10), (.18, -.10)]; lz, lr, am = .22, .045, .11
    else:
        cadre(1.9, 2.3, .4, 45 * d + YAW); m = hx("a8683a"); pal = [hx("a8683a"), hx("c98a52"), hx("8c5430"), hx("dfa86c")]
        G.ball("peau", 0, 0, .62, .38, .15, .18, m, 24, 14); G.ball("peau", .22, 0, .66, .17, .14, .18, m, 18, 12); G.ball("peau", -.26, 0, .64, .17, .15, .17, m, 18, 12); G.ball("peau", -.42, 0, .68, .06, .055, .08, hx("f4e4c6"), 12, 8); branche([(.26, 0, .68), (.40, 0, .88), (.48, 0, 1.06)], .11, .065, m, 12, "peau"); G.ball("peau", .53, 0, 1.10, .11, .065, .07, m, 16, 10); branche([(.56, 0, 1.09), (.66, 0, 1.05)], .05, .032, hx("7c4a2c"), 10, "peau"); poils((0, 0, .62), (.375, .147, .177), 6000, pal[:2], .017); poils((.24, 0, .67), (.168, .138, .178), 2400, pal[:2], .017); B = hx("ecd8a8")
        for y in (-1, 1): G.tube("peau", [(.48, y * .05, 1.13), (.42, y * .14, 1.18)], [.03, .006], m, 7); Q = branche([(.48, y * .04, 1.15), (.40, y * .16, 1.32), (.46, y * .30, 1.50), (.60, y * .32, 1.68)], .026, .008, B, 8, "peau"); [G.tube("peau", [Q[j], Q[j] + np.array(v) * [1, y, 1]], [.017, .003], B, 6) for j, v in ((3, (.16, .02, .10)), (6, (-.10, .10, .14)), (9, (.16, .06, .10)), (11, (-.08, .08, .12)))]; [G.ball("braise", *Q[j], .024, .024, .024, hx("ffc24a"), 8, 6) for j in (6, 9, 13)]
        L = [(-.24, .08), (-.24, -.08), (.24, .08), (.24, -.08)]; lz, lr, am = .56, .036, .17
    for i, (x, y) in enumerate(L): k = s * (1 if i in (0, 3) else -1) * am; branche([(x, y, lz), (x + k * .35 - .02, y, lz * .5), (x + k, y, 0)], lr * 1.5, lr * .7, m, 8, "peau"); G.ball("metal", x + k, y, .02, .035, .03, .025, NOIR, 8, 6)
def corb(fr):
    cadre(1.1, 1.0, 0, 30); m = hx("20222c"); G.ball("metal", 0, 0, 0, .19, .07, .07, m, 16, 10); G.ball("metal", .19, 0, .03, .06, .055, .055, m, 12, 8); G.tube("metal", [(.23, 0, .03), (.33, 0, .02)], [.025, .003], hx("c08a2c"), 6); z = (.20, -.14)[fr]
    for s in (-1, 1):
        for i in range(8): t = i / 7; x = .10 - .20 * t; e = .22 + .26 * math.sin(.5 + t * 1.6); G.add("metal", [[x + .05, s * .04, .02], [x - .05, s * .04, .02], [x - .06 - .05 * t, s * e, z], [x + .02 - .05 * t, s * (e + .03), z]], [[0, 1, 2, 3]], m * (.8 + .4 * (i % 2)))
    [G.add("metal", [[-.14, s * .02, 0], [-.12, s * .05, 0], [-.36, s * .10, .01], [-.34, s * .02, .01]], [[0, 1, 2, 3]], m) for s in (-1, 1)]
def gens(k):
    cadre(1.0, 1.3, .2, 0); c = [hx("f0b428"), hx("c8503c"), hx("3f6f96"), hx("e6dcc4")][k]; h = (.85, 1.05, 1.1, 1.0)[k]; sk = [hx("dba47c"), hx("7a4c34"), hx("e8b894"), hx("a87450")][k]; [G.tube("peau", [(x, 0, 0), (x * .9, 0, .2 * h)], [.038, .045], hx("38455e"), 9) for x in (-.05, .05)]; t = np.linspace(0, 1, 7); G.tube("mur", np.stack([0 * t, 0 * t, (.17 + .27 * t) * h], 1), [.115, .12, .11, .10, .095, .085, .05], c, 16); [G.tube("mur", [(s * .08, 0, .41 * h), (s * .14, -.02, .30 * h), (s * .15, -.06, .20 * h)], [.034, .032, .026], c, 8) for s in (-1, 1)]; G.ball("peau", 0, -.01, .54 * h, .082, .082, .092, sk, 16, 12); G.ball("mousse", 0, .015, .565 * h, .09, .088, .084, [hx("4a2c1a"), hx("1a1614"), hx("9c6a34"), hx("2a1c16")][k], 16, 12)
    if k == 0: G.cyl("metal", .21, -.10, .10, .055, .11, hx("4fa0b8"), n=16); G.tube("metal", [(.25, -.12, .14), (.36, -.16, .23)], .013, hx("4fa0b8"), 6)
def loco():
    cadre(3.7, 3.0, .2, YAW); B = hx("24496a"); G.box("metal", 0, 0, .10, 2.0, .52, .12, NOIR); G.box("metal", -.12, 0, .21, 1.72, .54, .40, B, taper=.03); G.box("metal", -.12, 0, .34, 1.73, .55, .07, hx("e4dcc4")); G.box("metal", .86, 0, .18, .26, .52, .28, hx("c8551e"), taper=.05); G.box("verre", .70, 0, .44, .20, .46, .14, hx("1c2935"), taper=.1); [G.box("metal", -.75 + i * .38, 0, .605, .24, .34, .05, hx("3c464e")) for i in range(4)]; [G.box("metal", -.75 + i * .38 + j * .045, 0, .655, .012, .28, .01, NOIR) for i in range(4) for j in (-2, -1, 0, 1, 2)]; [phare(1.0, y, .26) for y in (-.18, .18)]; phare(.80, 0, .52); [roue(x, s * .24, .11, .06) for x in (-.8, -.5, .45, .75) for s in (-1, 1)]
def wagon():
    cadre(3.5, 2.8, .2, YAW); c = hx("7c3a28"); G.box("metal", 0, 0, .10, 1.82, .48, .10, NOIR); G.box("tole", 0, 0, .20, 1.74, .54, .40, c); [G.box("tole", -.80 + i * .2, 0, .20, .035, .57, .41, c * .75) for i in range(9)]; n = 260; G.box("pierre", base.RNG.uniform(-.80, .80, n), base.RNG.uniform(-.21, .21, n), .55, base.RNG.uniform(.04, .1, n), base.RNG.uniform(.04, .1, n), base.RNG.uniform(.04, .12, n), hx("3a3634") * base.RNG.uniform(.5, 1.4, (n, 1)), rz=base.RNG.uniform(0, 3, n)); [roue(x, s * .24, .11, .06) for x in (-.65, -.4, .4, .65) for s in (-1, 1)]
def signal(): cadre(1.1, 1.7, .4, YAW); G.cyl("metal", 0, 0, 0, .028, .82, hx("d8d4c8"), n=10); [G.box("metal", 0, -.03, .72, .26, .05, .11, NOIR)]; [G.ball("verre", x, -.06, .775, .04, .03, .04, hx("8a1f14"), 12, 8) for x in (-.07, .07)]; [G.add("metal", [[-.22, -.03, .52 + .13 * s], [-.22, -.03, .58 + .13 * s], [.22, -.03, .58 + .13 * (1 - s)], [.22, -.03, .52 + .13 * (1 - s)]], [[0, 1, 2, 3]], (hx("e6e0d0"), hx("b83324"))[s]) for s in (0, 1)]
def fleurs(k): cadre(1.7, 1.5, .05); C = [[hx("ff8fa3"), hx("ffc2cf")], [hx("ffd23f"), hx("fff0a8")], [hx("a88cff"), hx("d4c6ff")]][k]; herbes(.55, 700, .15, CLAIR + VERT); n = 60; a, e = base.RNG.random(n) * 6.283, .55 * np.sqrt(base.RNG.random(n)); P = np.stack([np.cos(a) * e, np.sin(a) * e, base.RNG.uniform(.10, .22, n)], 1); petales(P[:40], C, .04); petales(P[40:], [hx("fff6e0")], .034)
def sauvage(k):
    h, r = (.60, .5, .78)[k], (.44, .38, .42)[k]; cadre(1.9, 2.0, .42); branche([(0, 0, 0), (.04, 0, h * .5), (0, 0, h)], .06, .035); pal = (VERT, CLAIR + VERT[:1], SOMBRE + VERT[:2])[k]; touffe(0, 0, h + r * .45, r * .7, pal, 1700); [touffe(math.cos(i * 1.26) * r * .55, math.sin(i * 1.26) * r * .55, h + r * U(0, .25), r * .55, pal, 900) for i in range(5)]; pied(.12, 5)
def mort():
    cadre(1.6, 1.8, .42); c = hx("6e655c"); branche([(0, 0, 0), (.04, 0, .34), (-.03, 0, .74)], .055, .02, c)
    for i in range(9): a = i * 2.4; z = .28 + .05 * i; Q = branche([(0, 0, z), (math.cos(a) * .2, math.sin(a) * .2, z + .16), (math.cos(a + .3) * .36, math.sin(a + .3) * .36, z + .2 + .1 * (i % 2))], .024, .004, c, 7); G.tube("ecorce", [Q[7], Q[7] + [math.cos(a + 1.2) * .13, math.sin(a + 1.2) * .13, .11]], [.010, .002], c, 5)
def banc(): cadre(1.2, 1.1, .1, YAW); w = hx("8a5c38"); [G.box("bois", 0, -.06 + i * .075, .16, .62, .06, .022, w) for i in range(3)]; [G.box("bois", 0, .15, .22 + i * .075, .62, .022, .055, w) for i in range(3)]; [G.box("metal", x, .03, 0, .03, .24, .16, NOIR) for x in (-.24, .24)]; G.cyl("metal", .46, .05, 0, .07, .2, hx("35584a"), n=14)
def fontaine():
    cadre(1.8, 1.8, .15, om=1.1); s = hx("cfc6ae"); th = np.arange(30) / 30 * 6.283; G.cyl("pierre", 0, 0, 0, .56, .05, s * .8, n=44); G.box("pierre", np.cos(th) * .50, np.sin(th) * .50, .03, .10, .108, .16, s * base.RNG.uniform(.82, 1.1, (30, 1)), rz=th); G.cyl("eau", 0, 0, .02, .47, .12, hx("2f9fc0"), n=40); t = np.linspace(0, 1, 9); G.tube("pierre", np.stack([0 * t, 0 * t, .1 + .36 * t], 1), [.13, .11, .07, .06, .07, .06, .05, .07, .10], s, 18); G.cyl("pierre", 0, 0, .43, .10, .07, s, .26, 32); G.cyl("eau", 0, 0, .49, .235, .02, hx("5cc4dc"), n=32); G.tube("pierre", [(0, 0, .5), (0, 0, .60), (0, 0, .66)], [.05, .03, .045], s, 12)
    for i in range(10): a = i * .628; q = np.linspace(0, 1, 8); G.tube("eau", np.stack([np.cos(a) * (.25 + .14 * q), np.sin(a) * (.25 + .14 * q), .50 + .05 * q - .42 * q ** 2], 1), .011, hx("c8f2ff"), 6)
def citerne():
    cadre(1.8, 2.5, .55); s = hx("8c6a50"); m = hx("5b6468"); [G.tube("metal", [(x, y, 0), (x * .82, y * .82, .62)], .024, m, 8) for x in (-.31, .31) for y in (-.31, .31)]; [G.tube("metal", [(x * .95, y * .95, .1), (u * .86, v * .86, .5)], .010, m, 6) for (x, y), (u, v) in (((-.31, -.31), (.31, -.31)), ((.31, -.31), (-.31, -.31)), ((.31, -.31), (.31, .31)), ((.31, .31), (.31, -.31)))]; th = np.arange(26) / 26 * 6.283; G.cyl("bois", 0, 0, .60, .38, .5, s * .7, n=26); G.box("bois", np.cos(th) * .39, np.sin(th) * .39, .60, .03, .088, .52, s * base.RNG.uniform(.75, 1.2, (26, 1)), rz=th); [G.cyl("metal", 0, 0, z, .415, .022, m, n=30) for z in (.68, .86, 1.02)]; G.cyl("tole", 0, 0, 1.12, .46, .28, hx("4a7a86"), .02, 30); G.ball("tole", 0, 0, 1.41, .035, .035, .04, m, 10, 8); G.tube("metal", [(0, 0, .6), (0, 0, .02)], .04, m, 10); G.cyl("eau", 0, -.03, -.004, .30, .016, hx("2f9fc0"), n=26)
def flaque():
    cadre(2.1, 1.9, .05); a = np.arange(40) / 40 * 6.283; r = .58 + .10 * np.sin(a * 3 + 1) + .05 * np.sin(a * 5); P = np.stack([np.cos(a) * r * 1.15, np.sin(a) * r, 0 * a + .012], 1); i = np.arange(40); G.add("terre", np.concatenate([P * [1.14, 1.14, 0] + [0, 0, .004], [[0, 0, .004]]]), np.stack([i, (i + 1) % 40, 0 * i + 40, 0 * i + 40], 1), hx("4c4334")); G.add("eau", np.concatenate([P, [[0, 0, .012]]]), np.stack([i, (i + 1) % 40, 0 * i + 40, 0 * i + 40], 1), hx("2b93b4"))
    for j in range(30): t = U(0, 6.283); k = int(t / 6.283 * 40) % 40; q = 1.10 + U(-.04, .10); s = U(.03, .075); G.ball("pierre", P[k, 0] * q, P[k, 1] * q, .01, s, s * .8, s * .6, hx("a39c8c") * U(.6, 1.15), 9, 6)
    for t in (.6, 2.3, 4.0): k = int(t / 6.283 * 40); b = base.RNG.normal(0, .06, (40, 3)) * [1, 1, 0] + P[k] * [1.05, 1.05, 0]; G.blades("herbe", b, .26, .010, np.array(VERT)[base.RNG.integers(0, 5, 40)], .22)
    for x, y in ((.25, .1), (-.2, .22), (-.3, -.12)): G.cyl("feuille", x, y, .014, .075, .006, VERT[1], n=12); petales([[x, y, .03]], [hx("ffd9e4")], .035)
def terre():
    cadre(1.7, 1.6, .02); h = .56; G.box("terre", 0, 0, 0, h * 2, h * 2, .03, hx("4a3220")); y = np.linspace(-h + .12, h - .12, 5)
    for v in y: t = np.linspace(-h + .06, h - .06, 16); G.tube("terre", np.stack([t, 0 * t + v, .03 + .012 * np.sin(t * 9 + v * 7)], 1), .075, hx("6b472a"), 10)
    n = 220; G.box("terre", base.RNG.uniform(-h, h, n), base.RNG.uniform(-h, h, n), .05, .03, .03, .04, hx("7c5636") * base.RNG.uniform(.6, 1.3, (n, 1)), rz=base.RNG.uniform(0, 3, n)); t = np.arange(9) * .14 - .56
    for s in (-1, 1): q = base.RNG.uniform(.75, 1.15, (9, 1)); G.box("pierre", t, s * (h + .04), 0, .128, .10, .09, hx("b9b09a") * q); G.box("pierre", s * (h + .04), t, 0, .10, .128, .09, hx("b9b09a") * q)
    for x, v in ((-.3, y[1]), (.2, y[3]), (.34, y[0])): G.leaves("feuille", np.tile([x, v, .12], (7, 1)) + base.RNG.normal(0, .02, (7, 3)), np.tile([0, 0, 1.0], (7, 1)), .05, CLAIR)

def dalle():
    """beton fendu ou perce un arbre : image du don Fissures"""
    cadre(1.8, 1.9, .3); c = hx("8f8d88")
    for i, (x, y, a, b, rz, z) in enumerate(((-.34, .30, .62, .56, .08, 0), (.36, .34, .60, .50, -.12, .04), (-.38, -.32, .56, .60, -.10, .05), (.32, -.34, .64, .56, .16, 0))): G.box("beton", x, y, z, a, b, .16, c * (.9 + .07 * i), rz=rz)
    [branche([(0, 0, .05), (math.cos(a) * .3, math.sin(a) * .3, .22), (math.cos(a) * .62, math.sin(a) * .62, .06)], .05, .015) for a in (.2, 1.7, 3.3, 4.8)]; branche([(0, 0, 0), (.03, 0, .3), (0, 0, .55)], .06, .03); touffe(0, 0, .72, .27, CLAIR + VERT, 1500); touffe(.18, -.06, .60, .17, VERT, 600); touffe(-.17, .04, .62, .18, CLAIR, 600); herbes(.6, 260, .1)
def engin():
    """moteur fendu par une racine : image du don Coin de bois"""
    cadre(1.9, 1.9, .3); G.box("metal", 0, 0, 0, 1.0, .9, .42, hx("4c545b"), taper=.06); G.box("braise", np.linspace(-.38, .38, 6), -.455, .12, .07, .02, .22, hx("ff6a1f")); G.cyl("metal", 0, 0, .42, .36, .10, hx("5f666c"), n=32); G.ball("braise", 0, 0, .52, .24, .24, .16, hx("ff7a26"), 24, 12)
    [branche(P, .085, .03) for P in ([(-.75, -.5, 0), (-.5, -.35, .34), (-.1, -.12, .66), (.2, .15, .62), (.55, .3, .40), (.8, .5, 0)], [(-.7, .4, 0), (-.42, .3, .42), (.05, .05, .74), (.35, -.3, .5), (.6, -.62, 0)])]; [touffe(x, y, z, r, p) for x, y, z, r, p in ((-.45, -.3, .45, .13, VERT), (.15, .1, .72, .13, CLAIR), (.5, .26, .46, .15, VERT), (.36, -.34, .5, .10, CLAIR))]; pied(.62, 7)

# ---- ce que l'on ameliore dans l'arbre-mere
def seve(): cadre(1.3, 1.5, .5, 0); t = np.linspace(0, 1, 26); z = t * 1.22; r = np.where(t < .42, .34 * np.sqrt(np.clip(1 - ((t - .42) / .42) ** 2, 0, 1)), .34 * np.clip(1 - (t - .42) / .58, 0, 1) ** 1.45) + .002; G.tube("peau", np.stack([0 * t, 0 * t, z], 1), r, np.array([.86, .36, .012]), 36); G.ball("braise", -.10, -.27, .52, .07, .03, .11, hx("ffd98a"), 14, 9); pied(.30, 7, CLAIR)
def radicelle():
    cadre(1.7, 1.6, .4, 0)
    for i in range(11): a = i / 11 * 3.4 - .13; L = U(.6, .95); Q = branche([(0, 0, .92), (math.cos(a) * L * .35, -.1, .92 - .28 * L), (math.cos(a + .25) * L * .75, -.12, .55 - .35 * L * math.sin(a)), (math.cos(a) * L * .95, -.1, .28 - .30 * math.sin(a) * L)], .062, .012, hx("b98a54")); [branche([Q[j], Q[j] + [U(-.14, .14), -.04, -.10], Q[j] + [U(-.22, .22), -.05, -.2]], .020, .005, hx("d6ab70"), 6) for j in (6, 8, 10, 12)]
    touffe(0, 0, 1.0, .17, CLAIR, 420)
def ecorce():
    cadre(1.5, 1.5, .35, 20); a = np.arange(64) / 64 * 6.283; r = .44 + .035 * np.sin(a * 11) + .02 * np.sin(a * 23 + 1); n = 64; V = np.concatenate([np.stack([np.cos(a) * r, np.sin(a) * r, 0 * a + z], 1) for z in (0, .28, .56)]); i = np.arange(n); j = (i + 1) % n; [G.add("ecorce", V, np.stack([i + k, j + k, j + k + n, i + k + n], 1), hx("6a4a32")) for k in (0, n)]
    for q, c in zip(np.linspace(.93, .1, 9), [hx("c89a5e"), hx("a87842")] * 5): G.cyl("bois", 0, 0, .555 + (.93 - q) * .012, .43 * q, .006, c, n=48)
    pied(.46, 8); touffe(.30, -.30, .14, .12, CLAIR)

S = {}
for i in range(5): S["mere%d" % i] = lambda i=i: mere(i)
for i in range(3): S["ronce%d" % i] = lambda i=i: ronce(i); S["saule%d" % i] = lambda i=i: saule(i); S["champi%d" % i] = lambda i=i: champi(i); S["arbre%d" % i] = lambda i=i: sauvage(i); S["fleurs%d" % i] = lambda i=i: fleurs(i)
for d in range(4): S["doz%d" % d] = lambda d=d: dozer(d); S["buc%d" % d] = lambda d=d: buche(d); S["tou%d" % d] = lambda d=d: toupie(d); S["gens%d" % d] = lambda d=d: gens(d)
for d in range(8):
    for f in range(2): S["sang%d%d" % (d, f)] = lambda d=d, f=f: bete(d, f, "sang"); S["cerf%d%d" % (d, f)] = lambda d=d, f=f: bete(d, f, "cerf")
for i in range(2): S["corb%d" % i] = lambda i=i: corb(i)
S.update(drone=drone, ep0=lambda: epave(dozer, 0), ep1=lambda: epave(buche, 1), ep2=lambda: epave(toupie, 2), ep3=lambda: epave(drone, 3), car_a=lambda: voiture(0), car_b=lambda: voiture(1), mort=mort, banc=banc, fontaine=fontaine, citerne=citerne, flaque=flaque, terre=terre, loco=loco, wagon=wagon, signal=signal, dalle=dalle, engin=engin, seve=seve, radicelle=radicelle, ecorce=ecorce)
SANS = ("corb", "fleurs", "drone", "terre", "flaque", "car_b", "ep"); C = {}
def go(n):
    global G; base.RNG = np.random.default_rng(sum(map(ord, n[:4])) * 7 + 3); s = scene(40, 1, 5.4, (1, .78, .50), (.46, .62, .86), .72, .05, True, .85); G = Geo(); S[n](); w, h, cy, rz, px, om = CAD[0]
    for o in G.build(mats, ("ecorce", "peau", "terre", "eau")): o.rotation_euler[2] = math.radians(rz)
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.sensor_fit = "HORIZONTAL"; c.ortho_scale = w; c.clip_end = 200; o = bpy.data.objects.new("c", c); up = Vector((0, math.sin(PITCH), math.cos(PITCH))); o.location = up * cy + Vector((0, -math.cos(PITCH), math.sin(PITCH))) * 60; o.rotation_euler = (math.radians(32), 0, 0); bpy.context.collection.objects.link(o); s.camera = o
    r = s.render; r.resolution_x, r.resolution_y = round(w * px), round(h * px); r.filepath = f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True); json.dump([r.resolution_x / px, r.resolution_y / px, cy, px], open(f"{OUT}/{n}.json", "w"))
    if n.startswith(SANS): return
    for q in bpy.data.objects:
        if q.type == "MESH": q.visible_camera = False
    me = bpy.data.meshes.new("p"); me.from_pydata([(-20, -20, -.012), (20, -20, -.012), (20, 20, -.012), (-20, 20, -.012)], [], [(0, 1, 2, 3)]); p = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(p); p.is_shadow_catcher = True; c.ortho_scale = w * 2; r.resolution_percentage = 50; s.cycles.samples = 24; r.filepath = f"{OUT}/{n}_o.png"; bpy.ops.render.render(write_still=True)
if __name__ == "__main__":
    for n in NAMES or S:
        try: go(n)
        except Exception: import traceback; print("ECHEC", n); traceback.print_exc()
