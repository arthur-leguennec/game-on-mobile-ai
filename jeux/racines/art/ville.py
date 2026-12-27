"""Racines - un quartier entier, rendu d'une piece, en trois etats :
  a : la ville morte, froide ; b : la meme reprise par la foret, au soleil ; c : immeubles et moteurs fendus, jardins dans les ruines ; x : aide (R profondeur du pied, V prise de neige, B eau)
Usage : blender -b -P art/ville.py -- <plan.json> <sortie> <a|b|c|x> [echelle] [echantillons]"""
import bpy, sys, os, math, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import base
A = sys.argv[sys.argv.index("--") + 1:]; M = json.load(open(A[0])); OUT, ST = A[1], A[2]; SC = float(A[3]) if len(A) > 3 else 1; SPP = int(A[4]) if len(A) > 4 else 40
VIE = ST in "bc"; YAW = math.radians(26); CY, SY = math.cos(YAW), math.sin(YAW); PITCH = math.radians(58); B = dict(x0=-7.4, x1=7.4, y0=-6, y1=29); sc = M["sc"]
rot = lambda P: np.stack([P[:, 0] * CY - P[:, 1] * SY, P[:, 0] * SY + P[:, 1] * CY, P[:, 2]], 1); ga = lambda x, y: x * CY - y * SY; gb = lambda x, y: x * SY + y * CY
def dans(x, y, k=1.5): a, b = ga(x, y), gb(x, y); return -7.4 - k < a < 7.4 + k and -6 - k < b < 29 + k
G = Geo(); R = lambda *k: np.random.default_rng([M["seed"], *k]); hx = srgb
MOOD = dict(faub=dict(sky=(.30, .45, .80), amb=.62, sun=1.15, sc=(.62, .76, 1)), canal=dict(sky=(.30, .55, .72), amb=.70, sun=.75, sc=(.60, .85, .95)), gare=dict(sky=(.36, .38, .74), amb=.55, sun=1.3, sc=(.85, .66, .92)), tours=dict(sky=(.20, .30, .72), amb=.62, sun=.85, sc=(.50, .64, 1)), usine=dict(sky=(.44, .42, .56), amb=.62, sun=1.0, sc=(1, .66, .52)), depot=dict(sky=(.40, .44, .58), amb=.62, sun=1.0, sc=(.92, .74, .62)), centre=dict(sky=(.26, .38, .74), amb=.62, sun=.95, sc=(.60, .72, 1)))[sc]
# palettes
MUR = [hx(c) for c in ("d9c6a5", "cfae86", "e2d6c0", "c99f82", "b9b5a8", "d8b98a", "bfa9a0", "e8dcc4")]; TUILE = [hx(c) for c in ("b0573a", "9c4a33", "c06a45", "8d4b3c")]; ZINC = [hx(c) for c in ("6f7f8c", "5e6c7a", "7d8b94")]; BRIQUE = [hx(c) for c in ("9a553f", "8a4a3a", "a9654a")]; VOLET = [hx(c) for c in ("4d7d78", "38596e", "8c3b34", "5b6b45", "c7a24a")]
V1 = [hx(c) for c in ("3f7a22", "5a9a2a", "2f6420", "78b035", "4b8a2c")]; V2 = [hx(c) for c in ("2c5f2a", "3f7d35", "1f4d24", "58933b")]; V3 = [hx(c) for c in ("8fb93a", "a9c94a", "6fa030", "c2d45a")]; HERBE = np.array([hx(c) for c in ("4f8f2a", "78ad35", "3f7a27", "9cc444", "659f34", "b6d058")]); FL = [hx(c) for c in ("fff3d6", "ffd23f", "ff8fa3", "b79bff", "ff6f4f", "ffffff")]
FEU = V1 + V2[:2]
LAMPES = []

def verdure(x, y, z, r, pal=None, n=None, flat=.8, size=.05):
    P, N = cloud((x, y, z), r, n or int(900 * (r / .3) ** 1.7) + 40, flat); G.leaves("feuille", P, N, size, pal or FEU)
    G.ball("feuille", x, y, z, r * .62, r * .62, r * .55 * flat, np.array((pal or FEU)[2]) * .5, 12, 8)
def fleurs(P, r=.026):
    k = RNG.integers(0, len(FL), len(P)); N = np.tile([0, 0, 1.0], (len(P), 1))
    for i in range(3): G.leaves("mousse", P + RNG.normal(0, r * .35, P.shape), N, r, np.array(FL)[k][:1] if len(P) == 1 else np.array(FL), .3, .9, .1)
def arbre(x, y, h, r, pal=None, z=0):
    t = np.linspace(0, 1, 7); w = RNG.normal(0, .05, 2); P = np.stack([x + w[0] * t ** 2 * 2, y + w[1] * t ** 2 * 2, z + h * t], 1); G.tube("ecorce", P, .055 * (1.5 - t) * (r / .4), hx("4a3524"))
    for i in range(6): a = i * 2.4 + RNG.random(); q = r * (.55 if i else 0); verdure(x + math.cos(a) * q, y + math.sin(a) * q, z + h + r * (.25 + .3 * (i % 2)) + (0 if i else r * .4), r * .62, pal, None, .85, .055)
def mort(x, y, h=.8):
    for i in range(9): a = i * 2.4; t = np.linspace(0, 1, 6)[:, None]; e = np.array([math.cos(a) * h * .5, math.sin(a) * h * .5, h * (.7 + .5 * RNG.random())]); s = np.array([0, 0, h * .12 * (i % 4)]); G.tube("ecorce", [x, y, 0] + s + (e - s) * t * [1, 1, 1] + RNG.normal(0, .02, (6, 3)) * t, .035 * (1.1 - t[:, 0]), hx("5d5650"), 6)
def lierre(x, y, a, b, z0, h, dens=1.0, haut=True, pal=None):
    """lierre sur les quatre murs d'un bloc, par plaques"""
    for s in range(4):
        L = a if s % 2 == 0 else b; n = int(1500 * L * h * dens); u = RNG.uniform(-.5, .5, n) * L; z = RNG.random(n) ** 1.2 * h; sg = -1 if s < 2 else 1
        P = np.stack([x + u, 0 * u + y + sg * b / 2, z0 + z], 1) if s % 2 == 0 else np.stack([0 * u + x + sg * a / 2, y + u, z0 + z], 1); N = np.tile([[0, sg, .35], [sg, 0, .35]][s % 2], (n, 1)).astype(float)
        q = vnoise(np.stack([u * 1.0 + x * 3 + s * 7, z * .8 + y * 3], 1), 2.2, 3); k = q > .50 - .10 * (1 - z / h); G.leaves("feuille", P[k] + N[k] * .02, N[k], .038, pal or V2 + V1[:2], .5)
def toit_vert(x, y, a, b, z, dens=1.0):
    n = int(1500 * a * b * dens); P = np.stack([x + RNG.uniform(-.5, .5, n) * a, y + RNG.uniform(-.5, .5, n) * b, 0 * np.zeros(n) + z], 1); k = vnoise(P, 1.6, 5) > .36; P = P[k]; G.blades("herbe", P, .09, .010, HERBE[RNG.integers(0, 6, len(P))])
    for _ in range(int(3 + 4 * a * b)): verdure(x + RNG.uniform(-.42, .42) * a, y + RNG.uniform(-.42, .42) * b, z + .03, RNG.uniform(.07, .17), None if RNG.random() < .6 else V3, None, .7, .036)
    n = int(20 * a * b); fleurs(np.stack([x + RNG.uniform(-.45, .45, n) * a, y + RNG.uniform(-.45, .45, n) * b, np.full(n, z + .09)], 1))

# ------------------------------------------------------------ batiments
def fenetres(x, y, a, b, z0, fl, fh, pas=.24, w=.095, h=.15, vol=None, lit=.0, balc=False, cadre=hx("d8d0be")):
    for s in range(4):
        L = a if s % 2 == 0 else b; n = max(1, int(L / pas)); u = (np.arange(n) + .5) / n * L - L / 2; U, F = np.meshgrid(u, np.arange(fl)); U, F = U.ravel(), F.ravel(); z = z0 + F * fh; sg = -1 if s < 2 else 1; o = sg * (b if s % 2 == 0 else a) / 2
        put = (lambda du, off, dz, ww, dd, hh, m, c: G.box(m, x + U + du, y + o + sg * off, z + dz, ww, dd, hh, c)) if s % 2 == 0 else (lambda du, off, dz, ww, dd, hh, m, c: G.box(m, x + o + sg * off, y + U + du, z + dz, dd, ww, hh, c))
        put(0, 0, -.012, w + .035, .022, h + .03, "pierre", cadre); k = RNG.random(len(U)) < lit
        put(0, .006, 0, w, .02, h, "verre", hx("1c2733")); put(0, .012, h * .48, w, .02, .008, "pierre", cadre)
        if k.any() and not VIE: G.box("lampe", *((x + U[k], y + o + sg * .012) if s % 2 == 0 else (x + o + sg * .012, y + U[k])), z[k], *((w, .012) if s % 2 == 0 else (.012, w)), h, hx("ffb45c") * .5)
        if vol is not None:
            for d in (-1, 1): put(d * (w * .5 + .032), .008, -.005, .045, .022, h + .01, "pierre", vol)
        if balc: put(0, .035, -.02, w + .09, .07, .012, "pierre", cadre * .8); put(0, .065, -.01, w + .09, .008, .055, "metal", hx("23262b"))
def pente(x, y, z, a, b, h, col, ov=.05, axe=0, m="tuile"):
    """toit a deux pans, tuiles rang par rang"""
    L, W = (a, b) if axe == 0 else (b, a); L += ov; W = W / 2 + ov; n = max(5, int(math.hypot(W, h) / .05)); nx = max(6, int(L / .055)); t = (np.arange(n) + .5) / n
    for sg in (-1, 1):
        T, I = np.meshgrid(t, np.arange(nx)); T, I = T.ravel(), I.ravel(); u = (I + .5 + .5 * (np.round(T * n - .5) % 2)) / nx * L - L / 2; k = u < L / 2; T, u = T[k], u[k]; d = sg * W * (1 - T); zz = z + h * T; dy, dz = W / n * .62, h / n * .62; w = L / nx * .47; e = .014; c = col * RNG.uniform(.72, 1.22, (len(u), 1))
        V = np.stack([np.stack([u - w, d + sg * dy, zz - dz + e], 1), np.stack([u + w, d + sg * dy, zz - dz + e], 1), np.stack([u + w, d - sg * dy, zz + dz + e * .2], 1), np.stack([u - w, d - sg * dy, zz + dz + e * .2], 1)], 1)
        lo = V[:, [0, 1]].copy(); lo[:, :, 2] -= .016; V = np.concatenate([V, lo], 1).reshape(-1, 3); i = np.arange(len(u)) * 6; F = np.concatenate([np.stack([i, i + 1, i + 2, i + 3], 1), np.stack([i, i + 1, i + 5, i + 4], 1)])
        if axe: V = V[:, [1, 0, 2]]
        G.add(m, V + [x, y, 0], F, np.concatenate([c, c * .6]))
    P = np.array([[-L / 2 + ov / 2, -W + ov, z], [-L / 2 + ov / 2, W - ov, z], [-L / 2 + ov / 2, 0, z + h * .97], [L / 2 - ov / 2, -W + ov, z], [L / 2 - ov / 2, W - ov, z], [L / 2 - ov / 2, 0, z + h * .97]]); P = P[:, [1, 0, 2]] if axe else P; return P + [x, y, 0], L
def cheminee(x, y, z, h=.2, c=None): G.box("brique", x, y, z, .11, .16, h, BRIQUE[0] if c is None else c); G.box("pierre", x, y, z + h, .14, .19, .02, hx("a8a294")); [G.cyl("brique", x, y + d, z + h + .02, .022, .06, hx("b2683f"), n=8) for d in (-.045, .045)]
def maison(b, r):
    x, y, a, c = b["x"], b["y"], b["hx"] * 2, b["hy"] * 2; jx = min(.18, a * .12); a2, c2 = a - jx, c - .10; h = .46 if r.random() < .55 else .74; col = MUR[r.integers(8)]; G.box("mur", x, y, 0, a2, c2, h, col); G.box("pierre", x, y, 0, a2 + .03, c2 + .03, .07, hx("8f897c")); fenetres(x, y, a2, c2, .17, 1 if h < .5 else 2, .29, vol=VOLET[r.integers(5)], lit=.05); G.box("pierre", x, y, h - .02, a2 + .06, c2 + .06, .03, hx("cfc7b4"))
    ax = 0 if a2 > c2 else 1; rh = min(a2, c2) * (.40 + .12 * r.random()); t = TUILE[r.integers(4)] if r.random() < .7 else ZINC[r.integers(3)]; P, L = pente(x, y, h, a2, c2, rh, t, axe=ax); G.add("mur", P, [[0, 1, 2, 2], [3, 4, 5, 5]], col)
    cheminee(x + a2 * .28 * (1 if r.random() < .5 else -1), y + .05, h + rh * .45, .24)
    G.box("pierre", x + a2 * .1, y - c2 / 2 - .012, 0, .13, .03, .26, VOLET[r.integers(5)]); G.box("pierre", x + a2 * .1, y - c2 / 2 - .06, 0, .2, .12, .03, hx("a59f92"))
    return a2, c2, h, rh, ax
def boutique(b, r):
    x, y, a, c = b["x"], b["y"], b["hx"] * 2, b["hy"] * 2; h = .5 + .28 * (r.random() < .5); col = MUR[r.integers(8)]; G.box("mur", x, y, 0, a, c, h, col, top=hx("77756f")); 
    for d in ((0, -1), (0, 1), (1, 0), (-1, 0)): G.box("pierre", x + d[0] * (a / 2 - .03), y + d[1] * (c / 2 - .03), h, .06 if d[0] else a, .06 if d[1] else c, .07, hx("c4bba7"))
    G.box("verre", x, y - c / 2 - .004, .05, a * .84, .02, .24, hx("22303a")); G.box("pierre", np.linspace(x - a * .42, x + a * .42, 5), y - c / 2 - .01, .05, .022, .024, .25, hx("3d5a52")); e = VOLET[r.integers(5)]; n = max(5, int(a / .11)); k = np.arange(n)
    V = []; 
    for i in k: x0, x1 = x - a * .46 + a * .92 * i / n, x - a * .46 + a * .92 * (i + 1) / n; G.add("toile", [[x0, y - c / 2, .40], [x1, y - c / 2, .40], [x1, y - c / 2 - .22, .31], [x0, y - c / 2 - .22, .31], [x0, y - c / 2 - .22, .27], [x1, y - c / 2 - .22, .27]], [[0, 1, 2, 3], [3, 2, 5, 4]], hx("e9e0cc") if i % 2 else e)
    if h > .6: fenetres(x, y, a, c, .54, 1, .3, h=.13, lit=.08)
    G.box("metal", x + a * .2, y + c * .15, h, .22, .18, .13, hx("9aa0a2")); G.cyl("metal", x + a * .2, y + c * .15, h + .13, .07, .02, hx("565c60")); G.cyl("metal", x - a * .25, y + c * .2, h, .03, .18, hx("8a8f92"), n=8); G.box("verre", x - a * .15, y - c * .1, h, .24, .2, .05, hx("2a3a46")); return a, c, h, 0, 0
def immeuble(b, r):
    x, y, a, c = b["x"], b["y"], b["hx"] * 2, b["hy"] * 2; fl = 3 if a * c < 3.4 else 2 + int(r.integers(2)); h = .14 + fl * .28; col = MUR[[2, 7, 0, 4][r.integers(4)]]; G.box("mur", x, y, 0, a, c, h, col); G.box("pierre", x, y, 0, a + .02, c + .02, .10, col * .7); fenetres(x, y, a, c, .16, fl, .28, .21, .09, .17, None, .10, r.random() < .6)
    for f in range(1, fl + 1): G.box("pierre", x, y, .12 + f * .28, a + .035, c + .035, .018, hx("d9cfba"))
    rh = .22; z = ZINC[r.integers(3)]; G.box("zinc", x, y, h + .02, a + .02, c + .02, rh, z, top=z * 1.15, taper=.16); n = int(a / .075); G.box("zinc", np.linspace(x - a * .41, x + a * .41, n), y, h + rh + .02, .012, c * .83, .012, z * .8)
    for s in (-1, 1):
        k = max(1, int(a / .32)); u = (np.arange(k) + .5) / k * a * .84 - a * .42 + x; G.box("pierre", u, y + s * c * .46, h + .03, .12, .10, .17, hx("cfc6b2")); G.box("verre", u, y + s * (c * .46 + .052), h + .05, .075, .01, .11, hx("22303a")); G.box("zinc", u, y + s * c * .46, h + .20, .15, .13, .02, z * .7)
    for d in (-.36, .12, .4): cheminee(x + a * d, y + c * .1 * (1 if d > 0 else -1), h + rh, .15)
    return a, c, h + rh, 0, 0
def atelier(b, r):
    x, y, a, c = b["x"], b["y"], b["hx"] * 2, b["hy"] * 2; h = .5; col = BRIQUE[r.integers(3)]; G.box("brique", x, y, 0, a, c, h, col); n = max(5, int(1.1 / .05)); G.box("pierre", x, y, h, a + .03, c + .03, .025, hx("b5aa96")); fenetres(x, y, a, c, .15, 1, .3, .3, .19, .22, cadre=hx("6d7478"), lit=.05)
    k = max(2, round(a / .42)); w = a / k
    for i in range(k): u = x - a / 2 + i * w; G.add("tole", [[u, y - c / 2, h + .02], [u, y + c / 2, h + .02], [u, y + c / 2, h + .27], [u, y - c / 2, h + .27], [u + w, y - c / 2, h + .02], [u + w, y + c / 2, h + .02]], [[3, 2, 5, 4], [0, 3, 4, 4], [1, 2, 5, 5]], hx("7f8f98")); G.add("verre", [[u - .001, y - c / 2 + .04, h + .05], [u - .001, y + c / 2 - .04, h + .05], [u - .001, y + c / 2 - .04, h + .25], [u - .001, y - c / 2 + .04, h + .25]], [[0, 1, 2, 3]], hx("2b3d4a")); q = np.linspace(y - c / 2, y + c / 2, int(c / .09)); G.box("tole", u + w / 2, q, h + .145, w * 1.12, .012, .012, hx("66757e"))
    G.cyl("brique", x + a * .36, y + c * .3, 0, .09, 1.35, BRIQUE[1], .065, 14); G.cyl("pierre", x + a * .36, y + c * .3, 1.35, .08, .04, hx("9b9284"), n=14); return a, c, h + .2, 0, 0
def hangar(b, r):
    x, y, a, c = b["x"], b["y"], b["hx"] * 2, b["hy"] * 2; h = .42; ax = a >= c; L, W = (a, c) if ax else (c, a); col = [hx("7c8a8f"), hx("8e7a68"), hx("6b7f7b")][r.integers(3)]; G.box("tole", x, y, 0, a, c, h, col); n = 22; t = np.linspace(0, np.pi, n); q = np.linspace(-L / 2, L / 2, int(L / .045)); H = .34
    for i in range(len(q) - 1):
        k = .012 * (i % 2); u = np.cos(t) * (W / 2 + k); z = h + np.sin(t) * (H + k); V = np.concatenate([np.stack([0 * u + q[i], u, z], 1), np.stack([0 * u + q[i + 1], u, z], 1)]); V = V if ax else V[:, [1, 0, 2]]; j = np.arange(n - 1); G.add("tole", V + [x, y, 0], np.stack([j, j + 1, n + j + 1, n + j], 1), col * (1.1 if i % 2 else .8) * (1.25 if r.random() < .05 else 1))
    for e in (-1, 1): u, z = np.cos(t) * W / 2, h + np.sin(t) * H; V = np.concatenate([np.stack([0 * u + e * L / 2, u, z], 1), [[e * L / 2, 0, h]]]); V = V if ax else V[:, [1, 0, 2]]; j = np.arange(n - 1); G.add("tole", V + [x, y, 0], np.stack([j, j + 1, 0 * j + n, 0 * j + n], 1), col * .8)
    G.box("metal", x, y - c / 2 - .008, 0, min(a * .5, .6), .02, .36, hx("4a5358")); G.box("metal", x, y - c / 2 - .016, np.arange(8) * .045 + .01, min(a * .5, .6), .012, .01, hx("333b40")); return a, c, h + H * .6, 0, 0
def tour(b, r):
    x, y, a, c = b["x"], b["y"], b["hx"] * 2, b["hy"] * 2; a, c = min(a, 1.75), min(c, 1.6); fl = 6 if r.random() < .5 else 5; h = .1 + fl * .25; col = [hx("b9b9b2"), hx("a8adb0"), hx("c2b8a8")][r.integers(3)]; G.box("beton", x, y, 0, a, c, h, col, top=hx("6f7072")); acc = VOLET[r.integers(5)]
    for f in range(fl): G.box("beton", x, y, .06 + f * .25, a + .05, c + .05, .03, col * .82)
    fenetres(x, y, a, c, .13, fl, .25, .2, .13, .13, None, .16, False, col * .7); n = max(2, int(a / .4))
    for f in range(fl):
        for i in range(n): G.box("beton", x - a / 2 + (i + .5) * a / n, y - c / 2 - .07, .09 + f * .25, a / n * .62, .13, .09, acc * .8 if (f + i) % 3 == 0 else col * .92)
    G.box("beton", x, y, h, a * .98, c * .98, .05, col * .8, top=hx("66686b")); G.box("beton", x + a * .2, y + c * .15, h + .05, .4, .34, .2, col * .9); G.cyl("metal", x - a * .25, y, h + .05, .11, .22, hx("8e969b"), n=14); G.cyl("metal", x + a * .2, y + c * .15, h + .25, .008, .34, hx("4a4f55"), n=6); return a, c, h, 0, 0
def cuve(b, r):
    x, y = b["x"], b["y"]; q = min(b["hx"], b["hy"]) * .92; col = [hx("a9a69c"), hx("9c7f69"), hx("88979c")][r.integers(3)]; G.box("beton", x, y, 0, b["hx"] * 2, b["hy"] * 2, .05, hx("8b877f")); h = .62; G.cyl("tole", x, y, .05, q, h, col, n=36); 
    for z in (.18, .34, .5): G.cyl("tole", x, y, z, q + .012, .02, col * .7, n=36)
    G.ball("tole", x, y, .05 + h, q, q, .16, col * 1.05, 36, 12); G.cyl("metal", x, y, .05 + h + .15, .07, .06, hx("5b6165")); t = np.linspace(-1.9, -.7, 16); G.box("metal", x + np.cos(t) * (q + .05), y + np.sin(t) * (q + .05), .05 + (t + 1.9) / 1.2 * h, .09, .09, .014, hx("4b5257")); return q * 1.7, q * 1.7, h, 0, 0
TYPES = dict(maison=maison, boutique=boutique, immeuble=immeuble, atelier=atelier, hangar=hangar, tour=tour, cuve=cuve)

def ruine(b, r):
    """murs casses, gravats, un jardin dedans"""
    x, y, a, c = b["x"], b["y"], b["hx"] * 2, b["hy"] * 2; col = BRIQUE[r.integers(3)] if b["ty"] in ("atelier", "hangar") else hx("a8adb0") if b["ty"] == "tour" else MUR[r.integers(8)]; m = "brique" if b["ty"] == "atelier" else "mur"; top = 1.0 if b["ty"] == "tour" else .55
    for s in range(4):
        L = a if s % 2 == 0 else c; n = int(L / .06); u = (np.arange(n) + .5) / n * L - L / 2; h = np.clip(vnoise(np.stack([u * 1.5 + s * 9 + x * 5, 0 * u + y], 1), 1.3, 7) * 2.3 - .75, 0, 1) * top; h[np.abs(u) > L / 2 - .12] += .16; sg = -1 if s < 2 else 1; k = h > .03; q = h[k] * r.uniform(.86, 1.05, k.sum())
        G.box(m, *((x + u[k], y + sg * c / 2 - sg * .04) if s % 2 == 0 else (x + sg * a / 2 - sg * .04, y + u[k])), 0, *((L / n + .002, .08) if s % 2 == 0 else (.08, L / n + .002)), q, col * r.uniform(.85, 1.05, (k.sum(), 1)), top=col * .75)
    n = int(60 * a * c); G.box(m, x + r.uniform(-.5, .5, n) * a * 1.1, y + r.uniform(-.5, .5, n) * c * 1.1, -.01, r.uniform(.03, .11, n), r.uniform(.03, .11, n), r.uniform(.02, .09, n), np.array([col, hx("8c8579"), TUILE[0]])[r.integers(0, 3, n)] * r.uniform(.7, 1.1, (n, 1)), rz=r.uniform(0, 3, n))
    lierre(x, y, a, c, 0, top * .8, .8); toit_vert(x, y, a * .86, c * .86, .02, 1.5)
    for _ in range(2 if a * c > 2 else 1): arbre(x + r.uniform(-.25, .25) * a, y + r.uniform(-.25, .25) * c, r.uniform(.3, .55), r.uniform(.26, .4), V3 + V1[:2] if r.random() < .5 else None)

def moteur(x, y, big, casse):
    """la machine qui tient le quartier"""
    acier, noir, ja, br = hx("5f666c"), hx("2a2d31"), hx("d08a1e"), hx("ff6a1f"); s = 1.0
    n = 9; G.box("beton", x, y, 0, 2.3 if not big else 2.7, 2.2 if not big else 2.6, .10, hx("6b6a69")); w = 1.12 if not big else 1.32
    for i in range(12): q = -w + i * w * 2 / 11; [G.box("metal", x + q, y + d * w, .10, w * .09, .05, .03, ja if i % 2 else noir) for d in (-1, 1)]; [G.box("metal", x + d * w, y + q, .10, .05, w * .09, .03, ja if i % 2 else noir) for d in (-1, 1)]
    if big:
        for dx in (-.55, .55):
            t = np.linspace(0, 1, 14); r = .52 - .22 * np.sin(t * np.pi * .62) ; a = np.arange(40) / 40 * 2 * np.pi; H = 1.9 if not casse else (1.9 if dx < 0 else 1.0); V = np.stack([np.outer(r, np.cos(a)), np.outer(r, np.sin(a)), np.outer(t * H, np.ones(40))], 2); I = np.arange(13)[:, None] * 40 + np.arange(40); J = np.arange(13)[:, None] * 40 + (np.arange(40) + 1) % 40; c = np.repeat(np.where((np.arange(13) % 6 == 5) & True, 1, 0), 40)[:, None] * (hx("b5402c") - hx("b9b3a8")) + hx("b9b3a8"); G.add("beton", V.reshape(-1, 3) + [x + dx, y + .45, .1], np.stack([I, J, J + 40, I + 40], 2).reshape(-1, 4), c); G.cyl("metal", x + dx, y + .45, .1 + H * .97, r[-1] * .97, .01, noir, n=30)
        G.box("beton", x, y - .55, .1, 1.7, .75, .62, hx("8a8782")); G.box("braise" if not casse else "verre", x + np.linspace(-.65, .65, 6), y - .93, .25, .13, .02, .3, br if not casse else noir); G.box("metal", x, y - .55, .72, 1.75, .8, .05, acier); [G.cyl("metal", x + d, y - .5, .72, .16, .22, acier * .8, n=20) for d in (-.5, 0, .5)]; [G.tube("metal", [[x + d, y - .2, .5], [x + d, y + .1, .62], [x + d * .9, y + .35, .5]], .07, hx("7c5a34"), 12) for d in (-.7, -.3, .3, .7)]
    else:
        G.box("metal", x, y, .10, 1.45, 1.25, .50, hx("4c545b") if not casse else hx("5e5146"), taper=.06); G.box("metal", x, y, .60, 1.5, 1.3, .05, noir); 
        for i in range(9): G.box("metal", x - .64 + i * .16, y - .63, .14, .05, .06, .42, acier); 
        G.box("braise" if not casse else "verre", x + np.linspace(-.56, .56, 8), y - .635, .2, .07, .02, .28, br if not casse else noir); G.cyl("metal", x - .1, y + .02, .65, .47, .14, acier, n=36); G.cyl("metal", x - .1, y + .02, .79, .40, .05, noir, n=36)
        if not casse: G.ball("braise", x - .1, y + .02, .80, .31, .31, .24, hx("ff7a26"), 28, 14)
        for k in range(8): t = k / 8 * 6.283; G.box("metal", x - .1 + math.cos(t) * .38, y + .02 + math.sin(t) * .38, .80, .10, .05, .12, ja, rz=t)
        for i, d in enumerate((.42, .60)): G.cyl("metal", x + .52, y + .52 - i * .34, .3, .085, .95 if not casse else .5, hx("6d5a48"), .07, 16); G.cyl("metal", x + .52, y + .52 - i * .34, 1.2 if not casse else .78, .095, .05, noir, n=16)
        G.tube("metal", [[x + .5, y - .1, .7], [x + .3, y - .2, .86], [x + .1, y - .1, .84]], .05, hx("a8642e"), 12); G.tube("metal", [[x - .74, y + .3, .12], [x - .9, y + .3, .3], [x - .7, y + .3, .52]], .06, hx("a8642e"), 12)
        G.box("metal", x - .5, y + .58, .1, .4, .25, .72, hx("c07f1c")); G.box("metal", x - .5, y + .58, .82, .44, .29, .03, noir)
    if casse: toit_vert(x, y, 1.9, 1.8, .11, 1.3); toit_vert(x, y, 1.3, 1.1, .66, 1.3); lierre(x, y, 1.5, 1.3, .1, .6, 1.3); [arbre(x + p, y + q, .5 + .3 * z, .3, V3 + V1[:2]) for p, q, z in ((-.1, 0, 1), (.7, -.6, 0), (-.8, .5, .5))]
    elif VIE: lierre(x, y, 1.55, 1.35, .1, .5, .45); lierre(x, y, 2.3, 2.2, 0, .12, .9)

# ------------------------------------------------------------ rues, trottoirs, sols
X, Y, sp, kind = M["X"], M["Y"], M["sp"], M["kind"]; half = lambda j: (.85 if kind == "canal" else .62) if j == sp else .5
def sol():
    g = 60; n = 260; u = np.linspace(-22, 34, n); xx, yy = np.meshgrid(u, u + 4, indexing="ij"); P = np.stack([xx.ravel(), yy.ravel()], 1); z = np.zeros(len(P)) - .03 + .02 * vnoise(P, .7, 11)
    if kind == "canal": z[np.abs(P[:, 1] - Y[sp]) < .98] = -.7
    I = np.arange(n - 1)[:, None] * n + np.arange(n - 1); I = I.ravel(); F = np.stack([I, I + n, I + n + 1, I + 1], 1); c = P[F[:, 0]] + .11; q = vnoise(c, .8, 12)[:, None]; asp = hx("3d4148") * (.8 + .5 * q); mous = hx("35501f") * (.75 + .6 * q); k = np.clip((vnoise(c, 1.3, 13) - .30) * 5, 0, 1)[:, None]
    G.add("rue", np.column_stack([P, z]), F, asp * (1 - k) + mous * k if VIE else asp); r = R(1)
    # marquages uses
    def trait(x, y, a, b): m = np.array([dans(p, q) for p, q in zip(np.atleast_1d(x), np.atleast_1d(y))]); k = m & (r.random(len(m)) < (.86 if not VIE else .5)); x, y = np.atleast_1d(x)[k], np.atleast_1d(y)[k]; G.box("rue", x, y, -.02, a, b, .024, hx("cfcabd") * r.uniform(.55, 1, (len(x), 1)))
    t = np.arange(-16, 34, .62)
    for x in X: k = t[[not any(abs(q - y) < .62 or (j == sp and abs(q - y) < 1.2) for j, y in enumerate(Y)) for q in t]]; trait(np.full(len(k), x), k, .045, .30)
    for j, y in enumerate(Y):
        if j == sp: continue
        k = t[[not any(abs(q - x) < .62 for x in X) for q in t]]; trait(k, np.full(len(k), y), .30, .045)
        for x in X:
            if not dans(x, y): continue
            for s in (-1, 1):
                if r.random() < .55: trait(np.full(5, x + s * .66), y - .36 + np.arange(5) * .18, .24, .09)
                if r.random() < .55: trait(x - .36 + np.arange(5) * .18, np.full(5, y + s * .66), .09, .24)
            if r.random() < .5: G.cyl("metal", x + r.uniform(-.2, .2), y + r.uniform(-.2, .2), -.03, .10, .035, hx("2f3236"), n=20)
    for b in M["blocks"]:
        if not dans((b["x0"] + b["x1"]) / 2, (b["y0"] + b["y1"]) / 2, 2.5): continue
        x0, y0, x1, y1 = b["x0"], b["y0"], b["x1"], b["y1"]; a, c = x1 - x0, y1 - y0; G.box("pierre", (x0 + x1) / 2, (y0 + y1) / 2, -.05, a, c, .085, hx("9a968c")); w = .17; pav = hx("8d897f") if sc != "usine" else hx("77746e")
        # dalles du trottoir
        q = .145; nx, ny = int(a / q), int(c / q); I, J = np.meshgrid(np.arange(nx), np.arange(ny)); px, py = x0 + (I.ravel() + .5) * a / nx, y0 + (J.ravel() + .5) * c / ny; e = np.minimum.reduce([px - x0, x1 - px, py - y0, y1 - py]) < w + .06; px, py = px[e], py[e]; G.box("pierre", px, py, .03 + r.uniform(0, .008, len(px)), a / nx - .012, c / ny - .012, .012, pav * r.uniform(.72, 1.25, (len(px), 1)))
        if b["use"] == "mere": cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; G.box("terre", cx, cy, .03, a - .4, c - .4, .03, hx("5a4430")); th = np.arange(34) / 34 * 6.283; G.box("pierre", cx + np.cos(th) * 1.12, cy + np.sin(th) * 1.12, .03, .13, .19, .11, hx("b0a997") * r.uniform(.8, 1.15, (34, 1)), rz=th); G.ball("terre", cx, cy, .0, 1.06, 1.06, .12, hx("4a3422"), 40, 16, .06, 3)
        if b["use"] == "coeur": G.box("beton", (x0 + x1) / 2, (y0 + y1) / 2, .03, a - .4, c - .4, .02, hx("5d5c5c"))
    for l in M["lots"]:
        if not dans((l["x0"] + l["x1"]) / 2, (l["y0"] + l["y1"]) / 2, 1): continue
        a, c = l["x1"] - l["x0"], l["y1"] - l["y0"]; x, y = (l["x0"] + l["x1"]) / 2, (l["y0"] + l["y1"]) / 2
        if l["use"] == "bat": G.box("beton", x, y, .02, a, c, .02, hx("77736a")); continue
        q = .19; nx, ny = max(1, int(a / q)), max(1, int(c / q)); I, J = np.meshgrid(np.arange(nx), np.arange(ny)); px, py = l["x0"] + (I.ravel() + .5) * a / nx, l["y0"] + (J.ravel() + .5) * c / ny; k = r.random(len(px)) < .94; px, py = px[k], py[k]; G.box("terre", x, y, .02, a, c, .015, hx("5b5346")); base_ = [hx("8b8475"), hx("93806a"), hx("7e8079")][r.integers(3)]; G.box("pierre", px, py, .025 + r.uniform(0, .012, len(px)), a / nx - .014, c / ny - .014, .015, base_ * r.uniform(.72, 1.2, (len(px), 1)), rz=r.normal(0, .02, len(px)))
def ligne():
    if sp < 0: return
    y, h = Y[sp], half(sp); L = np.arange(-16, 30, .3); r = R(2)
    if kind == "canal":
        for s in (-1, 1): G.box("pierre", L, y + s * (h + .04), -.7, .285, .2, .76, hx("a09a8b") * r.uniform(.75, 1.15, (len(L), 1))); G.box("pierre", L, y + s * (h - .03), -.7, .285, .06, .45, hx("6f6a5e") * r.uniform(.7, 1.1, (len(L), 1)))
        G.box("eau", 7, y, -.6, 60, h * 2 - .04, .28, hx("0d3a44") if not VIE else hx("0f5558"))
        for x in M["bridges"]:
            G.box("pierre", x, y, -.12, 1.06, h * 2 + .5, .14, hx("8f897c")); q = np.arange(-h - .2, h + .25, .15); G.box("pierre", np.concatenate([x - .5 + 0 * q, x + .5 + 0 * q]), np.concatenate([y + q, y + q]), .02, .06, .05, .17, hx("b8b1a0")); [G.box("pierre", x + d, y, .19, .09, h * 2 + .5, .035, hx("b8b1a0")) for d in (-.5, .5)]
        if VIE: n = 150; px = r.uniform(-12, 24, n); py = y + r.uniform(-h + .12, h - .12, n); k = vnoise(np.stack([px, py], 1), .9, 21) > .5; [G.cyl("feuille", p, q, -.315, r.uniform(.05, .10), .006, V1[r.integers(5)], n=9) for p, q in zip(px[k], py[k])]
    else:
        n = 9000; px, py = r.uniform(-14, 26, n), y + r.uniform(-h, h, n); G.box("pierre", px, py, -.02, r.uniform(.02, .06, n), r.uniform(.02, .06, n), r.uniform(.02, .05, n), hx("6e675f") * r.uniform(.5, 1.3, (n, 1)), rz=r.uniform(0, 3, n)); T = np.arange(-15, 27, .27); G.box("bois", T, y, .01, .11, .86, .05, hx("4d3a2c") * r.uniform(.7, 1.2, (len(T), 1)), rz=r.normal(0, .02, len(T))); [G.box("metal", 6, y + d, .06, 44, .035, .055, hx("7a5b46"), top=hx("b9b4ac")) for d in (-.24, .24)]
        for x in X: G.box("bois", x, y + np.array([-.42, -.12, .0, .12, .42]), .06, 1.0, .10, .045, hx("6e5a46"))
def mobilier():
    r = R(3)
    for x in X:
        for y in Y:
            if not dans(x, y, .5) or (sp >= 0 and abs(y - Y[sp]) < .1): continue
            for sx, sy in ((1, 1), (-1, -1)):
                if r.random() < .55:
                    px, py = x + sx * .6, y + sy * .6; G.cyl("metal", px, py, .03, .018, .82, hx("2c3338"), .012, 8); G.cyl("metal", px, py, .03, .035, .07, hx("2c3338"), n=8); d = -sx; G.tube("metal", [[px, py, .83], [px + d * .05, py, .89], [px + d * .17, py, .9]], .011, hx("2c3338"), 6); on = r.random() < .42 and not VIE; G.box("lampe" if on else "metal", px + d * .19, py, .875, .10, .05, .018, hx("ffb964") if on else hx("3b4248"))
                    if on: LAMPES.append((px + d * .19, py, .8))
                    if VIE: P = np.stack([px + RNG.normal(0, .02, 60), py + RNG.normal(0, .02, 60), RNG.uniform(.03, .8, 60)], 1); G.leaves("feuille", P, RNG.normal(0, 1, (60, 3)), .035, V2)
    for b in M["blocks"]:
        for k in range(3):
            if r.random() < .5: continue
            s = r.integers(4); t = r.uniform(.25, .75); x, y = [(b["x0"] + (b["x1"] - b["x0"]) * t, b["y0"] + .10), (b["x1"] - .10, b["y0"] + (b["y1"] - b["y0"]) * t), (b["x0"] + (b["x1"] - b["x0"]) * t, b["y1"] - .10), (b["x0"] + .10, b["y0"] + (b["y1"] - b["y0"]) * t)][s]
            if not dans(x, y, .5) or (sp >= 0 and abs(y - Y[sp]) < 1.1): continue
            if VIE: arbre(x, y, r.uniform(.35, .55), r.uniform(.20, .30), V3 + V1[:2] if r.random() < .35 else None, .03)
            elif r.random() < .5: mort(x, y, r.uniform(.4, .65))
            G.box("terre", x, y, .035, .2, .2, .012, hx("3c2f24"))

def prairie():
    """herbe partout, plus rase dans les rues : on doit encore lire le quartier"""
    n = 1500000; a, b = RNG.uniform(-8.4, 8.4, n), RNG.uniform(-7, 30, n); x, y = a * CY + b * SY, -a * SY + b * CY; rue = np.zeros(n, bool)
    for v in X: rue |= np.abs(x - v) < .5
    for j, v in enumerate(Y): rue |= np.abs(y - v) < half(j)
    can = np.abs(y - Y[sp]) < half(sp) + .13 if kind == "canal" else np.zeros(n, bool); P = np.stack([x, y], 1); q = vnoise(P, 1.1, 31); q2 = vnoise(P, .35, 32); d = np.where(rue, np.clip((q - .28) * 2.2, .04, .62), .95); occ = np.zeros(n, bool); g = np.zeros((900, 1100), bool); ox, oy = -16, -17
    for l in M["bld"]: i0, i1, j0, j1 = [int(v * 18) for v in (l["x"] - l["hx"] + .04 - ox, l["x"] + l["hx"] - .04 - ox, l["y"] - l["hy"] + .04 - oy, l["y"] + l["hy"] - .04 - oy)]; g[max(0, i0):max(0, i1), max(0, j0):max(0, j1)] = True
    occ = g[np.clip(((x - ox) * 18).astype(int), 0, 899), np.clip(((y - oy) * 18).astype(int), 0, 1099)]
    for h in M["hearts"]: occ |= (np.abs(x - h["x"]) < 1.1) & (np.abs(y - h["y"]) < 1.1)
    m = M["mother"]; dm = np.hypot(x - m["x"], y - m["y"]); k = (RNG.random(n) < d) & ~can & ~occ; x, y, q, q2, rue, dm = x[k], y[k], q[k], q2[k], rue[k], dm[k]; h = np.where(rue, .045, .085) * (.6 + .9 * q); z = np.where(rue, -.02, .035) + np.where(dm < 1.06, .11 * np.sqrt(np.clip(1 - (dm / 1.06) ** 2, 0, 1)), 0)
    i = np.clip((q2 * 6 + RNG.normal(0, 1.1, len(x))).astype(int), 0, 5); c = HERBE[np.array([2, 0, 4, 1, 3, 5])[i]] * RNG.uniform(.78, 1.2, (len(x), 1)) * np.where(rue, .86, 1.0)[:, None]; G.blades("herbe", np.stack([x, y, z], 1), h, .0105, c)
    f = (vnoise(np.stack([x, y], 1), .8, 41) > .56) & (RNG.random(len(x)) < .016) & ~rue; fleurs(np.stack([x[f], y[f], z[f] + h[f] + .01], 1), .024)
    f = np.where((RNG.random(len(x)) < .0011) & ~rue)[0]; [verdure(x[j], y[j], z[j] + .03, RNG.uniform(.07, .16), V3 if RNG.random() < .4 else None, None, .75, .04) for j in f]

def bosquets():
    r = R(8)
    for l in M["lots"]:
        if l["use"] != "cour" or not dans(l["x0"], l["y0"], 1): continue
        for _ in range(2): arbre(r.uniform(l["x0"] + .3, l["x1"] - .3), r.uniform(l["y0"] + .3, l["y1"] - .3), r.uniform(.4, .7), r.uniform(.26, .42), V3 + V1[:2] if r.random() < .4 else None, .03)
def batir():
    for i, b in enumerate(M["bld"]):
        if not dans(b["x"], b["y"], 1.6): continue
        base.RNG = np.random.default_rng([M["seed"], 50, i]); globals()["RNG"] = base.RNG; r = R(5, i)
        if ST == "c": ruine(b, r); continue
        a, c, h, rh, ax = TYPES[b["ty"]](b, r)
        if VIE:
            lierre(b["x"], b["y"], a, c, 0, h * .95, .9)
            if b["ty"] in ("boutique", "tour", "immeuble"): toit_vert(b["x"], b["y"], a * .9, c * .9, h + .03, .9)
            elif b["ty"] == "maison":
                n = int(1700 * a * c); u, v = RNG.uniform(-.5, .5, n), RNG.uniform(-.5, .5, n); z = h + rh * (1 - 2 * np.abs(v if ax == 0 else u)); P = np.stack([b["x"] + u * a, b["y"] + v * c, z + .03], 1); k = vnoise(P, 1.5, 8) > .56; G.leaves("feuille", P[k], np.tile([0, 0, 1.0], (k.sum(), 1)), .036, V1 + V3[:2], .6)
            else:
                n = int(900 * a * c); P = np.stack([b["x"] + RNG.uniform(-.5, .5, n) * a, b["y"] + RNG.uniform(-.5, .5, n) * c, np.full(n, h + .12)], 1); k = vnoise(P, 1.5, 8) > .55; G.leaves("feuille", P[k], np.tile([0, 0, 1.0], (k.sum(), 1)), .04, V1, .6)
            for s in range(int(4 + 3 * a * c)): e = RNG.integers(4); t = RNG.uniform(-.5, .5); verdure(b["x"] + (t * a if e % 2 == 0 else (a / 2 + .03) * (1 if e > 1 else -1)), b["y"] + (t * c if e % 2 else (c / 2 + .03) * (1 if e > 1 else -1)), .08, RNG.uniform(.07, .15), None, None, .8, .038)
    for i, h in enumerate(M["hearts"]): base.RNG = np.random.default_rng([M["seed"], 60, i]); globals()["RNG"] = base.RNG; moteur(h["x"], h["y"], h["big"], ST == "c")

W, H = round(14.8 * 82.2 * SC), round(35 * math.sin(PITCH) * 82.2 * SC)
if VIE: s = scene(SPP, 0, 5.2, (1, .72, .40), (.42, .60, .86), .62, .03, expo=.95)
else: s = scene(SPP, 0, MOOD["sun"], MOOD["sc"], MOOD["sky"], MOOD["amb"], .12, expo=.75)
sol(); ligne(); mobilier(); batir()
if VIE: prairie(); bosquets()
for o in G.build(mats, ("ecorce",)):
    v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get("co", v); o.data.vertices.foreach_set("co", rot(v.reshape(-1, 3)).astype(np.float32).ravel()); o.data.update()
for x, y, z in LAMPES:
    l = bpy.data.lights.new("l", "POINT"); l.color, l.energy, l.shadow_soft_size = (1, .58, .24), 5.5, .05; o = bpy.data.objects.new("l", l); o.location = (ga(x, y), gb(x, y), z); bpy.context.collection.objects.link(o)
if not VIE and ST != "x":
    for h in M["hearts"]: l = bpy.data.lights.new("l", "POINT"); l.color, l.energy, l.shadow_soft_size = (1, .30, .08), 45, .2; o = bpy.data.objects.new("l", l); o.location = (ga(h["x"] - .1, h["y"] - .4), gb(h["x"] - .1, h["y"] - .4), 1.3); bpy.context.collection.objects.link(o)
if ST == "x":
    s.cycles.samples = 1; s.cycles.use_denoising = False; s.cycles.pixel_filter_type = "BOX"; s.cycles.filter_width = .01      # releve net, sans lissage : une seule valeur par pixel
    m = bpy.data.materials.new("x"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new; ge = N("ShaderNodeNewGeometry"); sp1, sp2 = N("ShaderNodeSeparateXYZ"), N("ShaderNodeSeparateXYZ"); L(ge.outputs["Position"], sp1.inputs[0]); L(ge.outputs["Normal"], sp2.inputs[0])
    def ma(op, a, b=0.0, c=None): q = N("ShaderNodeMath"); q.operation = op; [L(v, q.inputs[i]) if hasattr(v, "node") else setattr(q.inputs[i], "default_value", v) for i, v in enumerate((a, b) if c is None else (a, b, c))]; return q.outputs[0]
    haut = ma("GREATER_THAN", sp1.outputs[2], .13); dep = ma("MULTIPLY", ma("DIVIDE", sp1.outputs[2], 4.0), haut); eau = ma("LESS_THAN", sp1.outputs[2], -.27); neige = ma("MULTIPLY", ma("SUBTRACT", sp2.outputs[2], .25), 1.33)
    co = N("ShaderNodeCombineColor"); L(dep, co.inputs[0]); L(ma("MAXIMUM", neige, 0.0), co.inputs[1]); L(eau, co.inputs[2]); e = N("ShaderNodeEmission"); L(co.outputs[0], e.inputs[0]); L(e.outputs[0], N("ShaderNodeOutputMaterial").inputs[0]); s.view_layers[0].material_override = m; s.view_settings.view_transform = "Raw"; s.view_settings.look = "None"; s.view_settings.exposure = 0; s.cycles.samples = 6; s.cycles.use_denoising = False; s.cycles.use_adaptive_sampling = False; s.cycles.filter_width = .6; s.cycles.max_bounces = 0; s.display_settings.display_device = "sRGB"
c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.sensor_fit = "HORIZONTAL"; c.ortho_scale = 14.8; c.clip_end = 200; o = bpy.data.objects.new("c", c); from mathutils import Vector
up = Vector((0, math.sin(PITCH), math.cos(PITCH))); o.location = Vector((0, 11.5, 0)) - Vector((0, math.cos(PITCH), -math.sin(PITCH))) * 60; o.rotation_euler = (math.radians(32), 0, 0); bpy.context.collection.objects.link(o); s.camera = o
s.render.resolution_x, s.render.resolution_y = W, H; s.render.filepath = OUT; s.render.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True)
