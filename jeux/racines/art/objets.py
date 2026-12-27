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
VERT = [hx(c) for c in ("4c6b2c", "66803a", "3f5c28", "7d9148", "566f33")]; CLAIR = [hx(c) for c in ("8a9a4e", "9ba65c", "74893f", "a9ad68")]; SOMBRE = [hx(c) for c in ("34502b", "42602f", "2c4526", "4c6538")]; OR = [hx(c) for c in ("b79a4a", "c4ab62", "a3863c")]
PLAT = [hx(c) for c in ("6f8a38", "83994a", "5a7530", "94a557", "4b6529")]; SAULE = [hx(c) for c in ("93a35a", "a9b56e", "7d8f4c", "bac384", "8b9c62")]; RONCE = [hx(c) for c in ("3c5a2c", "4e6c36", "2f4824", "6a7c44", "7a5a3e")]; FL = [hx(c) for c in ("ece7d6", "cdb24a", "d9d2bc", "8d7fa6", "b9605a", "e9e6dc")]; ECO = hx("5e4a3a"); ACIER, NOIR = hx("6d757b"), hx("25282c")
def touffe(x, y, z, r, pal=VERT, n=None, flat=.8, size=.05, coeur=True):
    P, N = cloud((x, y, z), r, n or int(1100 * (r / .3) ** 1.8) + 60, flat); G.leaves("feuille", P, N, size, pal)
    if coeur: G.ball("feuille", x, y, z, r * .6, r * .6, r * .55 * flat, np.array(pal[2]) * .45, 14, 9)
def petales(P, col, r=.03, m="mousse"): P = np.asarray(P, float).reshape(-1, 3); [G.leaves(m, P + base.RNG.normal(0, r * .35, P.shape), np.tile([0, 0, 1.0], (len(P), 1)), r, np.atleast_2d(col), .5, .9, .1) for _ in range(4)]
def pied(r, n=8, pal=VERT):
    for i in range(n): a = i / n * 6.283 + U(-.2, .2); e = r * U(.8, 1.1); touffe(math.cos(a) * e, math.sin(a) * e, .04, U(.05, .10), pal, None, .8, .036)
def herbes(r, n, h=.12, pal=None): a, e = U(0, 6.283) + base.RNG.random(n) * 6.283, r * np.sqrt(base.RNG.random(n)); pal = np.array(pal or VERT + CLAIR); G.blades("herbe", np.stack([np.cos(a) * e, np.sin(a) * e, 0 * a], 1), h, .009, pal[base.RNG.integers(0, len(pal), n)])
def branche(P, r0, r1, col=ECO, n=10, m="ecorce"):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, 14); i = np.clip(t.astype(int), 0, len(P) - 2); f = (t - i)[:, None]; a, b = P[i], P[i + 1]; pa, pb = P[np.maximum(i - 1, 0)], P[np.minimum(i + 2, len(P) - 1)]; Q = .5 * (2 * a + (b - pa) * f + (2 * pa - 5 * a + 4 * b - pb) * f ** 2 + (3 * a - pa - 3 * b + pb) * f ** 3); s = np.linspace(0, 1, 14); G.tube(m, Q, r0 + (r1 - r0) * s ** .8, col, n); return Q

FIN = False
def ecailles(Q, r0, r1):
    """tronc de platane vu de pres : ecorce olive qui tombe en plaques et laisse voir le bois creme"""
    m, k = (150, 420) if r1 > .06 else (40, 120); t = np.linspace(0, len(Q) - 1, k); X = np.stack([np.interp(t, np.arange(len(Q)), Q[:, i]) for i in range(3)], 1); a = np.arange(m) / m * 6.283; s = t / (len(Q) - 1); R = (r0 + (r1 - r0) * s ** .8) * 1.03
    P = (X[:, None] + np.stack([np.cos(a)[None] * R[:, None], np.sin(a)[None] * R[:, None], 0 * R[:, None] * a[None]], 2)); q = P.reshape(-1, 3); v = vnoise(q[:, [0, 2]] * [1, .7] + q[:, 1:2] * [.9, .3] + 20, 1.05 / max(r0, .09), 5, 5); P = P + (np.stack([np.cos(a), np.sin(a), 0 * a], 1)[None] * ((v > .5) * .012 * min(1, r0 / .15)).reshape(k, m)[..., None])
    I = (np.arange(k - 1)[:, None] * m + np.arange(m)).ravel(); J = (np.arange(k - 1)[:, None] * m + (np.arange(m) + 1) % m).ravel(); L = np.array([hx(c) for c in ("c2ba9c", "aaa383", "8d8a69", "6b6a50", "57523f")]); G.add("peau", P.reshape(-1, 3), np.stack([I, J, J + m, I + m], 1), L[np.clip(((v[I] - .30) / .40 * 5).astype(int), 0, 4)])
def mere(k):
    """platane commun : ecorce qui se detache en plaques creme et olive, grandes feuilles, fruits en boules pendantes, houppier de travers"""
    r = (.72, .90, 1.10, 1.30, 1.48)[k]; h = (.66, .84, 1.04, 1.24, 1.42)[k]; tr = (.10, .135, .17, .205, .24)[k]; cadre(r * 2.9 + .5, r * 2.5 + h * .7 + .7, h * .40 + .1, om=1.5); BL = hx("827d66"); PL = [hx(c) for c in ("aaa386", "66654c", "545440", "938c70")]
    def bois(P, r0, r1, n):
        Q = branche(P, r0, r1, BL, 12, "peau")
        if FIN: ecailles(Q, r0, r1); return
        for i in range(n): q = base.RNG.integers(0, len(Q) - 3); a = U(0, 6.283); w = (r0 + (r1 - r0) * (q / 13) ** .8); G.ball("peau", Q[q][0] + math.cos(a) * w * .86, Q[q][1] + math.sin(a) * w * .86, Q[q][2] + U(-.03, .03), w * U(.22, .42), w * U(.22, .42), w * U(.35, .8), PL[i % 4], 9, 6)
    bois([(0, 0, 0), (.02, .01, h * .5), (-.02, 0, h)], tr * 1.15, tr * .8, 34)
    for i in range(7 + k): a = i / (7 + k) * 6.283 + U(-.3, .3); L = (.50 + .13 * k) * U(.5, 1.3); branche([(math.cos(a) * tr * .4, math.sin(a) * tr * .4, h * .22), (math.cos(a) * tr * 1.5, math.sin(a) * tr * 1.5, .08), (math.cos(a + .25) * L * .7, math.sin(a + .25) * L * .7, .035), (math.cos(a + .1) * L * 1.1, math.sin(a + .1) * L * 1.1, -.03)], tr * .5, .014, hx("5f5646"))
    n = 6 + 2 * k; C = [(r * .10, -r * .05, h + r * .62, r * .36)]
    for i in range(n): a = i / n * 6.283 + U(-.35, .35); f = 1 + .24 * math.cos(a - .8); e = r * U(.50, .80) * f; C.append((math.cos(a) * e, math.sin(a) * e, h + r * U(-.02, .34), r * U(.20, .33) * f))
    for i in range(n // 2): a = U(0, 6.283); e = r * U(.2, .5); C.append((math.cos(a) * e, math.sin(a) * e, h + r * U(.36, .62), r * U(.20, .32)))
    lg = .058 + .003 * k                                        # feuilles larges, on doit les compter
    for j, (x, y, z, q) in enumerate(C):
        bois([(0, 0, h * .72), (x * .45, y * .45, h * .98), (x * .92, y * .92, z)], tr * .42, .02, 7); pal = (PLAT, PLAT[1:4], PLAT + SOMBRE[:1])[j % 3]; touffe(x, y, z, q, pal, int(1500 * q ** 1.5) + 130, .62, lg, False)
        for i in range(9): d = base.RNG.normal(0, 1, 3); d[2] = abs(d[2]) * .7 - .1; d /= np.linalg.norm(d); f = q * U(.30, .55); touffe(x + d[0] * q * U(.75, 1.25), y + d[1] * q * U(.75, 1.25), z + d[2] * q * .7, f, pal, int(1150 * f ** 1.4) + 50, U(.4, .7), lg, False)
    for i in range((0, 14, 22, 32, 44)[k]):                      # fruits : deux ou trois boules sur le meme fil
        c = C[base.RNG.integers(0, len(C))]; a = U(0, 6.283); x, y, z = c[0] + math.cos(a) * c[3] * 1.05, c[1] + math.sin(a) * c[3] * 1.05, c[2] + c[3] * U(-.2, .4); G.tube("ecorce", [(x, y, z), (x + .01, y, z - .16)], .004, hx("8a7a50"), 4); [G.ball("mousse", x + .01 * m, y, z - .06 - .075 * m, .030, .030, .030, hx("8f8048"), 9, 7) for m in range(1 + i % 2)]

def ronce(k):
    """ronce commune : longues tiges arquees qui se reenracinent, folioles par trois, fleurs blanches, mures rouges puis noires"""
    s = (.52, .66, .80)[k]; cadre(s * 2.9 + .3, s * 2.4 + .6, .2); n = (10, 14, 19)[k]
    for i in range(n):
        a = i / n * 6.283 + U(-.35, .35); L, H = s * U(.75, 1.30), s * U(.45, .95); t = np.linspace(0, 1, 18); P = np.stack([np.cos(a + t * U(-.5, .7)) * L * t, np.sin(a + t * .3) * L * t, H * np.sin(t * 3.0) + .02], 1); G.tube("ecorce", P, .019 * (1.25 - .8 * t), (hx("6b4038"), hx("5c6338"))[i % 2], 7)
        for j in range(1, 17): q = U(0, 6.28); d = np.array([math.cos(q), math.sin(q), U(-.6, .3)]); G.tube("ecorce", [P[j], P[j] + d * .045], [.007, .001], hx("8a5a48"), 4)
        for j in range(2, 18):
            for m in range(2):
                q = a + (1.57 if (j + m) % 2 else -1.57) + U(-.4, .4); c = P[j] + [math.cos(q) * .07, math.sin(q) * .07, .02]; F = np.array([c + [math.cos(q + v) * .05, math.sin(q + v) * .05, U(-.01, .015)] for v in (-1.1, 0, 1.1)]); G.leaves("feuille", F, np.tile([.1, -.2, 1.0], (3, 1)), .046, RONCE[:4] if U(0, 1) < .9 else RONCE[4:], .62, .25)
        if k or i % 3 == 0:
            e = P[14] + [0, 0, .03]
            if i % 2: petales(e + base.RNG.normal(0, .035, (5, 3)), [hx("efeade")], .026)
            else:
                for m in range(7): b = e + base.RNG.normal(0, .036, 3); G.ball("peau", *b, .021, .021, .023, (hx("17131b"), hx("17131b"), hx("7c2028"), hx("8f9a58"))[m % 4], 8, 6)
    herbes(.24, 160, .10, SOMBRE)
def saule(k):
    """saule pleureur : tronc fendu, rameaux jaunes qui touchent le sol, feuilles etroites a revers pale"""
    h = (.80, .98, 1.18)[k]; r = (.46, .60, .74)[k]; cadre(r * 2.9 + .4, r * 2 + h + .6, .42); B = hx("6d6250"); branche([(0, 0, 0), (.07, 0, h * .4), (-.04, .02, h * .75), (.02, 0, h)], .085 + .02 * k, .05, B); branche([(.03, -.02, 0), (.12, -.04, h * .4), (.20, .0, h * .85)], .05 + .01 * k, .03, B); Q = []; NQ = []
    m = (70, 105, 150)[k]; nb = 9 + k
    for i in range(m):
        b = i % nb; a = b / nb * 6.283 + base.RNG.normal(0, .17); e = r * U(.22, 1.10) * (.80 + .30 * math.sin(b * 2.3 + 1)); L = h * U(.50, 1.06); t = np.linspace(0, 1, 34); z0 = h + .30 * r * (1 - (e / r) ** 2) + .05; P = np.stack([math.cos(a) * e * (.55 + .55 * np.minimum(1, t * 3.2)), math.sin(a) * e * (.55 + .55 * np.minimum(1, t * 3.2)), np.maximum(z0 + .10 * np.sin(np.minimum(t * 4, 3.1)) - L * t ** 1.25, .02)], 1); P[:, :2] += .018 * np.sin(t * 7 + i)[:, None]; G.tube("ecorce", P, .0045, hx("a99a52"), 4); Q.append(P)
    Q = np.concatenate(Q); Q = Q + base.RNG.normal(0, .011, Q.shape); NN = Q * [1, 1, 0] + [0, 0, .18]
    for w in range(2): G.leaves("feuille", Q + base.RNG.normal(0, .010, Q.shape), NN, .040, SAULE, .20, .3)
    for i in range(nb): a = i / nb * 6.283; f = .80 + .30 * math.sin(i * 2.3 + 1); branche([(0, 0, h * .72), (math.cos(a) * r * .35 * f, math.sin(a) * r * .35 * f, h * 1.08), (math.cos(a) * r * .8 * f, math.sin(a) * r * .8 * f, h * 1.02)], .036, .010, B)
    herbes(.3, 160, .10)
def champi(k):
    """pleurote en huitre : consoles gris brun etagees sur une souche de peuplier ; il digere le bois et les hydrocarbures"""
    f = (.86, 1.06, 1.26)[k]; cadre(1.6 * f + .5, 1.6 * f + .5, .25); a = np.arange(40) / 40 * 6.283; q = .27 + .025 * np.sin(a * 7) + .018 * np.sin(a * 13 + 1); V = np.concatenate([np.stack([np.cos(a) * q * w, np.sin(a) * q * w, 0 * a + z + .03 * np.sin(a * 3) * (z > .1)], 1) for z, w in ((0, 1.25), (.12, 1.02), (.40, .96))]) * f; i = np.arange(40); j = (i + 1) % 40; [G.add("ecorce", V, np.stack([i + b, j + b, j + b + 40, i + b + 40], 1), hx("6f6654")) for b in (0, 40)]; G.cyl("bois", 0, 0, .375 * f, .245 * f, .02, hx("a08a64"), n=40); [G.cyl("bois", .02, .01, (.396 + .002 * w) * f, (.21 - .05 * w) * f, .002, (hx("7d6746"), hx("a48d66"))[w % 2], n=36) for w in range(4)]
    CH = [hx(c) for c in ("6a6057", "82766a", "524a44", "94877a", "746656")]
    for b in range((9, 15, 22)[k]):
        t = (b * 2.4 + U(-.3, .3)) % 6.283; z = (.08 + .30 * ((b * .37) % 1)) * f; R = f * U(.12, .21) * (1.15 if b % 3 == 0 else .9); o = np.array([math.cos(t) * .24 * f, math.sin(t) * .24 * f, z]); u = np.linspace(-1.35, 1.35, 17); w = np.linspace(0, 1, 7); pt = []
        for ww in w:                                             # un eventail : le bord retombe, ondule, plus pale
            e = R * ww * (1 + .10 * np.sin(u * 5 + b)); pt.append(np.stack([o[0] + np.cos(t + u * .9) * e, o[1] + np.sin(t + u * .9) * e, o[2] + .05 * f + R * (.42 * ww - .50 * ww ** 3) + .010 * np.sin(u * 6 + b) * ww], 1))
        P = np.concatenate(pt); I = (np.arange(6)[:, None] * 17 + np.arange(16)).ravel(); c = CH[b % 5]; G.add("peau", P, np.stack([I, I + 17, I + 18, I + 1], 1), np.repeat(c[None] * np.linspace(.55, 1.35, 6)[:, None], 16, 0).reshape(-1, 3))
    herbes(.5 * f, 200, .10); G.leaves("mousse", np.stack([base.RNG.uniform(-.4, .4, 26) * f, base.RNG.uniform(-.4, .4, 26) * f, 0 * np.arange(26) + .02], 1), np.tile([0, 0, 1.0], (26, 1)), .05, [hx("8a6d42"), hx("6f5534")], .8, .2, .1)

# ------------------------------------------------------------ machines : phares, vitres, verins. Avant vers +x
def phare(x, y, z): G.box("verre", x, y, z, .02, .05, .045, hx("d6d2c2"))
def gyro(x, y, z): G.cyl("verre", x, y, z, .018, .04, hx("c06a1c"), n=10)
def chenille(y, L=.78): 
    for i in range(16): a = i / 16 * 6.283; 
    G.box("metal", 0, y, .04, L * .82, .15, .17, NOIR); [G.cyl("metal", x, y - .075, .125, .105, .15, NOIR, n=16, ax=1) for x in (-L * .40, L * .40)]; [G.box("metal", np.linspace(-L * .42, L * .42, 15), y, z, .03, .17, .018, hx("3b4046")) for z in (.215, .012)]; [G.cyl("metal", x, y + s * .076, .11, .05, .012 * s, hx("8b8f90"), n=12, ax=1) for x in np.linspace(-L * .32, L * .32, 4) for s in (-1, 1)]
def cabine(x, y, z, a, b, h, col): G.box("metal", x, y, z, a, b, .06, col); G.box("verre", x, y, z + .05, a * .92, b * .92, h, hx("1d2b38")); [G.box("metal", x + i * a * .46, y + j * b * .46, z + .05, .025, .025, h, col) for i in (-1, 1) for j in (-1, 1)]; G.box("metal", x, y, z + .05 + h, a * 1.08, b * 1.08, .035, col)
def salir():
    """boue seche en bas, rouille et peinture passee au-dessus : aucune machine n'est neuve"""
    import bpy
    m = bpy.data.materials.get("metal") or base.MATS.get("metal")
    if not m: return
    nt = m.node_tree; b = next(x for x in nt.nodes if x.type == "BSDF_PRINCIPLED"); e = b.inputs["Base Color"]; src = e.links[0].from_socket if e.links else None
    if not src: return
    N = nt.nodes.new; L = nt.links.new; g = N("ShaderNodeNewGeometry"); z = N("ShaderNodeSeparateXYZ"); L(g.outputs["Position"], z.inputs[0])
    def bruit(k, a, c): t = N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = k; t.inputs["Detail"].default_value = 8; L(g.outputs["Position"], t.inputs["Vector"]); r = N("ShaderNodeMapRange"); r.inputs[1].default_value, r.inputs[2].default_value = a, c; L(t.outputs["Fac"], r.inputs[0]); return r.outputs[0]
    def op(k, x, y): q = N("ShaderNodeMath"); q.operation = k; q.use_clamp = True; [L(v, q.inputs[i]) if hasattr(v, "node") else setattr(q.inputs[i], "default_value", v) for i, v in enumerate((x, y))]; return q.outputs[0]
    def mix(a, c, f): x = N("ShaderNodeMix"); x.data_type = "RGBA"; L(f, x.inputs["Factor"]); L(a, x.inputs[6]); x.inputs[7].default_value = (*c, 1); return x.outputs[2]
    h = N("ShaderNodeMapRange"); h.inputs[1].default_value, h.inputs[2].default_value, h.inputs[3].default_value, h.inputs[4].default_value = .02, .34, .9, .06; L(z.outputs[2], h.inputs[0]); boue = op("MULTIPLY", op("ADD", bruit(9, .35, .65), .25), h.outputs[0])
    c = mix(src, tuple(hx("5b3a26")), op("MULTIPLY", bruit(7, .57, .66), .85)); c = mix(c, tuple(hx("8b8069")), boue); L(c, e); [e2.links and nt.links.remove(e2.links[0]) for e2 in (b.inputs["Metallic"],)]; b.inputs["Metallic"].default_value = .05; b.inputs["Roughness"].default_value = .62
def dozer(d):
    cadre(1.9, 1.8, .15, YAW + 90 * d); J = hx("b98a2e"); [chenille(s * .27) for s in (-1, 1)]; G.box("metal", -.04, 0, .15, .80, .38, .20, J, taper=.04); G.box("metal", .20, 0, .35, .34, .30, .12, J * .95, taper=.1); G.box("metal", np.linspace(.08, .32, 5), 0, .475, .02, .22, .012, NOIR); cabine(-.16, 0, .34, .30, .34, .23, J); G.cyl("metal", .10, .11, .46, .025, .20, NOIR, n=10); gyro(-.16, .08, .67)
    for s in (-1, 1): G.box("metal", .34, s * .30, .12, .36, .05, .06, hx("8f6c26")); G.tube("metal", [(.12, s * .2, .34), (.46, s * .2, .20)], .022, hx("c9ccc8"), 8); phare(.375, s * .11, .40)
    t = np.linspace(-.5, .5, 9); 
    for i in range(8): z0, z1 = .02 + i * .045, .02 + (i + 1) * .045; x0, x1 = .50 + .25 * (z0 - .2) ** 2 * 4, .50 + .25 * (z1 - .2) ** 2 * 4; G.add("metal", [[x0, -.48, z0], [x0, .48, z0], [x1, .48, z1], [x1, -.48, z1], [x0 + .035, -.48, z0], [x0 + .035, .48, z0], [x1 + .035, .48, z1], [x1 + .035, -.48, z1]], [[0, 1, 2, 3], [4, 5, 6, 7], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]], hx("9aa0a0") * (1.15 if i > 5 else .9 if i > 1 else 1.4))
def buche(d):
    """abatteuse forestiere : huit roues, cabine, grue repliee et tete d'abattage au bout"""
    cadre(2.2, 2.0, .2, YAW + 90 * d); J = hx("7a8a52"); g = hx("4d5046")
    [G.cyl("metal", x, s * .25 - .06, .125, .125, .12, NOIR, n=22, ax=1) or G.cyl("metal", x, s * .25 + s * .062, .125, .055, .010 * s, hx("8d8566"), n=12, ax=1) for x in (-.50, -.24, .16, .42) for s in (-1, 1)]; a = np.arange(16) / 16 * 6.283
    [G.box("metal", x + np.cos(a) * .125, s * .25, .125 + np.sin(a) * .125 - .012, .030, .125, .024, hx("1b1c1c")) for x in (-.50, -.24, .16, .42) for s in (-1, 1)]
    G.box("metal", -.37, 0, .16, .56, .30, .24, J, taper=.06); G.box("metal", np.linspace(-.58, -.42, 5), 0, .40, .02, .20, .012, NOIR); G.box("metal", .29, 0, .15, .50, .26, .10, g); G.cyl("metal", -.04, 0, .16, .06, .14, g, n=14); cabine(.12, .07, .26, .24, .22, .27, J); G.cyl("metal", -.52, .11, .40, .018, .16, NOIR, n=8); [phare(.25, y, .555) for y in (.01, .13)]
    B = hx("a59a4a"); G.cyl("metal", .30, -.07, .25, .055, .12, g, n=14); P = [(.30, -.07, .36), (.18, -.10, .78), (.58, -.08, .74), (.74, -.05, .46)]; [G.tube("metal", [P[i], P[i + 1]], [.034, .028], B, 6) for i in range(3)]; G.tube("metal", [(.29, -.05, .42), (.22, -.08, .62)], .014, hx("a9acaa"), 6); G.tube("metal", [(.22, -.10, .83), (.50, -.08, .80)], .013, hx("a9acaa"), 6); G.tube("metal", [(.20, -.13, .80), (.44, -.14, .70), (.70, -.09, .50)], .008, NOIR, 5)
    G.box("metal", .75, -.05, .16, .11, .15, .30, B); [G.tube("metal", [(.78, -.05 + s * .07, .20 + z), (.88, -.05 + s * .10, .20 + z), (.93, -.05 + s * .03, .20 + z)], .014, hx("33352f"), 6) for s in (-1, 1) for z in (0, .19)]; G.box("metal", .84, -.05, .13, .20, .03, .02, hx("a9acaa"))
def toupie(d):
    cadre(2.4, 2.1, .2, YAW + 90 * d); J = hx("a9a596"); O = hx("55707a"); [G.cyl("metal", x, s * .25 - .055, .14, .14, .11, NOIR, n=20, ax=1) or G.cyl("metal", x, s * .25 + s * .057, .14, .065, .012 * s, hx("b0a898"), n=12, ax=1) for x in (-.44, -.16, .40) for s in (-1, 1)]; G.box("metal", -.06, 0, .15, 1.12, .32, .08, NOIR); G.box("metal", .42, 0, .20, .28, .42, .16, O, taper=.03); cabine(.42, 0, .34, .26, .40, .17, O); [phare(.565, s * .14, .25) for s in (-1, 1)]; gyro(.40, 0, .60)
    t = np.linspace(0, 1, 24); a = np.arange(30) / 30 * 6.283; R = .11 + .19 * np.sin(np.clip(t * 1.12, 0, 1) * np.pi) ** .7 * (1 - .25 * t); X, Z = .20 - .78 * t, .46 + .17 * t; P = np.stack([X[:, None] + .2 * R[:, None] * np.sin(a), R[:, None] * np.cos(a), Z[:, None] + R[:, None] * np.sin(a)], 2).reshape(-1, 3); I = np.arange(23)[:, None] * 30 + np.arange(30); K = np.arange(23)[:, None] * 30 + (np.arange(30) + 1) % 30; s = ((np.arange(23)[:, None] * 1.3 + np.arange(30)) % 30) < .8; G.add("metal", P, np.stack([K, I, I + 30, K + 30], 2).reshape(-1, 4), np.where(s.ravel()[:, None], O, J)); G.tube("metal", [(-.60, 0, .60), (-.74, 0, .42), (-.80, 0, .2)], [.07, .055, .05], ACIER, 12); G.box("metal", -.52, 0, .2, .05, .3, .34, ACIER)
def drone(d=0):
    cadre(1.5, 1.3, 0, YAW); G.ball("metal", 0, 0, 0, .19, .15, .09, hx("e2ddd0"), 22, 12); G.ball("metal", 0, 0, .03, .12, .10, .08, NOIR, 18, 10); G.ball("braise", .0, -.13, -.03, .06, .05, .05, hx("c02a18") * .4, 14, 9); G.cyl("braise", 0, 0, -.20, .075, .12, hx("b9ae6a"), n=16); G.cyl("metal", 0, 0, -.09, .085, .02, NOIR, n=16)
    for i in range(4): q = i * 1.5708 + .785; x, y = .36 * math.cos(q), .36 * math.sin(q); G.tube("metal", [(0, 0, .02), (x, y, .06)], .022, NOIR, 8); G.cyl("verre", x, y, .09, .17, .006, hx("8c98a2"), n=26); G.cyl("metal", x, y, .02, .035, .08, NOIR, n=10); th = np.arange(20) / 20 * 6.283; G.box("metal", x + np.cos(th) * .185, y + np.sin(th) * .185, .06, .012, .062, .04, hx("e2ddd0"), rz=th)
def epave(f, k):
    """un an d'abandon : rouille, tiges de ronce qui passent par-dessus, herbe haute"""
    f(0 if k != 1 else 3); g = G.c.get("metal", []); r = np.array(hx("6a4630")); G.c["metal"] = [np.asarray(c) * .45 + r * .42 for c in g]
    for i in range(9):
        a = U(0, 6.283); b = a + U(1.7, 3.4); h = U(.42, .72); Q = branche([(math.cos(a) * .62, math.sin(a) * .5, 0), (math.cos(a) * .34, math.sin(a) * .26, h), (math.cos(b) * .24, math.sin(b) * .20, h * .92), (math.cos(b) * .52, math.sin(b) * .44, U(.08, .3))], .011, .005, hx("6a4a3c"), 5); m = 26; P = Q[base.RNG.integers(1, 14, m)] + base.RNG.normal(0, .028, (m, 3)); G.leaves("feuille", P, np.tile([0, -.2, 1.0], (m, 1)), .050, RONCE[:4])
    for i in range(6): a = U(0, 6.283); touffe(math.cos(a) * .42, math.sin(a) * .34, U(.03, .14), U(.07, .13), (VERT, SOMBRE)[i % 2], None, .7, .04, False)
    herbes(.62, 620, .19, VERT + CLAIR[2:] + [hx("a08e5c")])
def roue(x, y, r, w): G.cyl("metal", x, y - w / 2, r, r, w, NOIR, n=16, ax=1)
def voiture(g):
    cadre(1.6, 1.4, .1, YAW + 8); c = [hx("5f7d86"), hx("8a4a3c")][0]; G.box("metal", 0, 0, .08, .74, .34, .13, c, taper=.03); G.box("verre", -.04, 0, .20, .42, .30, .13, hx("1c2935"), taper=.18); G.box("metal", -.04, 0, .325, .32, .24, .015, c); [roue(x, s * .16, .075, .06) for x in (-.23, .23) for s in (-1, 1)]; G.box("metal", .37, 0, .10, .02, .3, .04, hx("b9bab4")); [G.box("verre", .375, s * .12, .14, .01, .05, .035, hx("e8e4d4")) for s in (-1, 1)]
    if g:
        G.c["metal"] = [np.asarray(q) * .5 + np.array(hx("6a4630")) * .4 for q in G.c["metal"]]; [touffe(U(-.30, .30), U(-.10, .10), U(.10, .24), U(.05, .10), (VERT, SOMBRE)[i % 2], None, .7, .034, False) for i in range(6)]; herbes(.5, 420, .16, VERT + CLAIR[2:] + [hx("a08e5c")])
def poils(c, a, n, pal, L=.05): d = base.RNG.normal(0, 1, (n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; P = np.asarray(c) + d * np.asarray(a); N = d * .4 + [-.5, 0, .55]; T = np.cross(N, d); G.leaves("mousse", P, np.cross(d, [0, 1, .2]) + d * .3, L, pal, .35, .22, .0)
def bete(d, fr, kind):
    s = 1 if fr else -1
    if kind == "sang":
        cadre(1.5, 1.35, .1, YAW * 0 + 45 * d + YAW); m = hx("382c24"); pal = [hx("3f322a"), hx("55453a"), hx("2a211c"), hx("6d5a4a")]
        G.ball("peau", 0, 0, .29, .36, .19, .21, m, 24, 14); G.ball("peau", .14, 0, .33, .22, .17, .20, m, 20, 12); G.ball("peau", .34, 0, .28, .17, .125, .13, m * 1.1, 20, 12); branche([(.38, 0, .27), (.54, 0, .22), (.68, 0, .19)], .10, .062, hx("40332b"), 12, "peau"); G.cyl("peau", .675, 0, .19, .064, .03, hx("5d4a44"), n=14, ax=0); poils((-.02, 0, .29), (.355, .185, .205), 5200, pal, .024); poils((.14, 0, .34), (.22, .165, .19), 2600, pal, .024); poils((.35, 0, .285), (.165, .125, .13), 1500, pal, .020)
        for y in (-1, 1): G.tube("peau", [(.26, y * .10, .38), (.23, y * .13, .46), (.20, y * .14, .50)], [.045, .032, .004], m, 8); G.tube("metal", [(.56, y * .06, .17), (.60, y * .12, .21), (.57, y * .13, .30)], [.018, .015, .003], hx("cfc5a8"), 7); G.ball("metal", .41, y * .085, .33, .016, .016, .016, NOIR, 8, 6)
        x = np.linspace(-.28, .26, 26); G.blades("mousse", np.stack([x, 0 * x, .47 + .05 * np.sin((x + .3) * 4)], 1).repeat(5, 0), .10, .012, pal[2]); L = [(-.20, .10), (-.20, -.10), (.18, .10), (.18, -.10)]; lz, lr, am = .22, .045, .11
    else:
        cadre(1.9, 2.3, .4, 45 * d + YAW); m = hx("6b4a34"); pal = [hx("73503a"), hx("86624a"), hx("4a3527"), hx("8f7052")]
        G.ball("peau", 0, 0, .62, .38, .15, .18, m, 24, 14); G.ball("peau", .22, 0, .66, .17, .14, .18, m, 18, 12); G.ball("peau", -.26, 0, .64, .17, .15, .17, m, 18, 12); G.ball("peau", -.42, 0, .68, .06, .055, .08, hx("b89c74"), 12, 8); branche([(.26, 0, .68), (.40, 0, .88), (.48, 0, 1.06)], .11, .065, m, 12, "peau"); G.ball("peau", .53, 0, 1.10, .11, .065, .07, m, 16, 10); branche([(.56, 0, 1.09), (.66, 0, 1.05)], .05, .032, hx("4a372a"), 10, "peau"); poils((0, 0, .62), (.375, .147, .177), 6000, pal[:2], .017); poils((.24, 0, .67), (.168, .138, .178), 2400, pal[:2], .017); [poils(np.array([.28, 0, .72]) + np.array([.17, 0, .30]) * q, (.13 - .05 * q, .11 - .04 * q, .12), 900, pal[2:3] + pal[:1], .034) for q in (0, .25, .5, .75)]; poils((-.26, 0, .64), (.168, .148, .168), 1800, pal[:2], .017); B = hx("8f7c60")
        for y in (-1, 1): G.tube("peau", [(.48, y * .05, 1.13), (.42, y * .14, 1.18)], [.03, .006], m, 7); Q = branche([(.48, y * .04, 1.15), (.40, y * .16, 1.32), (.46, y * .30, 1.50), (.60, y * .32, 1.68)], .026, .008, B, 8, "peau"); [G.tube("peau", [Q[j], Q[j] + np.array(v) * [1, y, 1]], [.017, .003], B, 6) for j, v in ((3, (.16, .02, .10)), (6, (-.10, .10, .14)), (9, (.16, .06, .10)), (11, (-.08, .08, .12)))]
        L = [(-.24, .08), (-.24, -.08), (.24, .08), (.24, -.08)]; lz, lr, am = .56, .036, .17
    for i, (x, y) in enumerate(L): k = s * (1 if i in (0, 3) else -1) * am; branche([(x, y, lz), (x + k * .35 - .02, y, lz * .5), (x + k, y, 0)], lr * 1.5, lr * .7, m, 8, "peau"); G.ball("metal", x + k, y, .02, .035, .03, .025, NOIR, 8, 6)
def corb(fr):
    cadre(1.1, 1.0, 0, 30); m = hx("20222c"); G.ball("metal", 0, 0, 0, .19, .07, .07, m, 16, 10); G.ball("metal", .19, 0, .03, .06, .055, .055, m, 12, 8); G.tube("metal", [(.23, 0, .03), (.33, 0, .02)], [.025, .003], hx("c08a2c"), 6); z = (.20, -.14)[fr]
    for s in (-1, 1):
        for i in range(8): t = i / 7; x = .10 - .20 * t; e = .22 + .26 * math.sin(.5 + t * 1.6); G.add("metal", [[x + .05, s * .04, .02], [x - .05, s * .04, .02], [x - .06 - .05 * t, s * e, z], [x + .02 - .05 * t, s * (e + .03), z]], [[0, 1, 2, 3]], m * (.8 + .4 * (i % 2)))
    [G.add("metal", [[-.14, s * .02, 0], [-.12, s * .05, 0], [-.36, s * .10, .01], [-.34, s * .02, .01]], [[0, 1, 2, 3]], m) for s in (-1, 1)]
def gens(k):
    """proportions reelles (sept tetes et demie), vetements de travail ; 0 : enfant avec un arrosoir en zinc"""
    cadre(1.0, 1.4, .3, 0); h = (.70, 1.0, .96, 1.02)[k]; c = [hx(x) for x in ("9a7a34", "5b6a72", "7d4038", "8b8672")][k]; p = [hx(x) for x in ("3a4250", "4a4438", "2e3440", "5a5548")][k]; sk = [hx(x) for x in ("c99a78", "6b4531", "d3a888", "946444")][k]; ch = [hx(x) for x in ("3e2a1c", "191614", "77706a", "2a1e18")][k]; tt = .066 if k else .070
    [G.tube("mur", [(s * .045 * h, s * .03, .03 * h), (s * .048 * h, 0, .25 * h), (s * .040 * h, 0, .48 * h)], [.026 * h, .034 * h, .046 * h], p, 10) for s in (-1, 1)]; [G.box("mur", s * .045 * h, s * .03 - .02, 0, .045 * h, .10 * h, .035 * h, hx("26221e")) for s in (-1, 1)]
    t = np.linspace(0, 1, 7); G.tube("mur", np.stack([0 * t, .012 * t, (.45 + .37 * t) * h], 1), np.array([.078, .080, .078, .084, .092, .080, .034]) * h, c, 14); [G.tube("mur", [(s * .085 * h, .01, .79 * h), (s * .125 * h, 0, .62 * h), (s * .12 * h, -.05 * h, .49 * h)], [.030 * h, .027 * h, .022 * h], c * .94, 8) for s in (-1, 1)]; [G.ball("peau", s * .12 * h, -.06 * h, .465 * h, .02 * h, .02 * h, .028 * h, sk, 8, 6) for s in (-1, 1)]; G.tube("peau", [(0, .012, .80 * h), (0, .005, .88 * h)], .026 * h, sk, 8); G.ball("peau", 0, 0, .925 * h, tt * .86 * h, tt * h, tt * 1.18 * h, sk, 14, 10); G.ball("mousse", 0, .014, .945 * h, tt * .95 * h, tt * h, tt * 1.10 * h, ch, 14, 10)
    if k == 0: G.cyl("metal", .13, -.06, .14, .05, .10, hx("8c9292"), n=16); G.tube("metal", [(.17, -.07, .17), (.27, -.10, .26)], .010, hx("8c9292"), 6)
    if k == 3: G.tube("bois", [(.13, -.10, .02), (.12, -.06, .95)], .010, hx("7a6248"), 6)
def loco():
    cadre(3.7, 3.0, .2, YAW); B = hx("3d5560"); G.box("metal", 0, 0, .10, 2.0, .52, .12, NOIR); G.box("metal", -.12, 0, .21, 1.72, .54, .40, B, taper=.03); G.box("metal", -.12, 0, .34, 1.73, .55, .07, hx("a8a492")); G.box("metal", .86, 0, .18, .26, .52, .28, hx("8a5a34"), taper=.05); G.box("verre", .70, 0, .44, .20, .46, .14, hx("1c2935"), taper=.1); [G.box("metal", -.75 + i * .38, 0, .605, .24, .34, .05, hx("3c464e")) for i in range(4)]; [G.box("metal", -.75 + i * .38 + j * .045, 0, .655, .012, .28, .01, NOIR) for i in range(4) for j in (-2, -1, 0, 1, 2)]; [phare(1.0, y, .26) for y in (-.18, .18)]; phare(.80, 0, .52); [roue(x, s * .24, .11, .06) for x in (-.8, -.5, .45, .75) for s in (-1, 1)]
def wagon():
    cadre(3.5, 2.8, .2, YAW); c = hx("5e4335"); G.box("metal", 0, 0, .10, 1.82, .48, .10, NOIR); G.box("tole", 0, 0, .20, 1.74, .54, .40, c); [G.box("tole", -.80 + i * .2, 0, .20, .035, .57, .41, c * .75) for i in range(9)]; n = 260; G.box("pierre", base.RNG.uniform(-.80, .80, n), base.RNG.uniform(-.21, .21, n), .55, base.RNG.uniform(.04, .1, n), base.RNG.uniform(.04, .1, n), base.RNG.uniform(.04, .12, n), hx("3a3634") * base.RNG.uniform(.5, 1.4, (n, 1)), rz=base.RNG.uniform(0, 3, n)); [roue(x, s * .24, .11, .06) for x in (-.65, -.4, .4, .65) for s in (-1, 1)]
def signal(): cadre(1.1, 1.7, .4, YAW); G.cyl("metal", 0, 0, 0, .028, .82, hx("d8d4c8"), n=10); [G.box("metal", 0, -.03, .72, .26, .05, .11, NOIR)]; [G.ball("verre", x, -.06, .775, .04, .03, .04, hx("8a1f14"), 12, 8) for x in (-.07, .07)]; [G.add("metal", [[-.22, -.03, .52 + .13 * s], [-.22, -.03, .58 + .13 * s], [.22, -.03, .58 + .13 * (1 - s)], [.22, -.03, .52 + .13 * (1 - s)]], [[0, 1, 2, 3]], (hx("e6e0d0"), hx("8a3a2c"))[s]) for s in (0, 1)]
def fleurs(k): cadre(1.7, 1.5, .05); C = [[hx("e9e5d8"), hx("e0c9c4")], [hx("d9bd3c"), hx("cda92e")], [hx("7d8fb4"), hx("93a2c0")]][k]; herbes(.55, 700, .15, CLAIR + VERT); n = 60; a, e = base.RNG.random(n) * 6.283, .55 * np.sqrt(base.RNG.random(n)); P = np.stack([np.cos(a) * e, np.sin(a) * e, base.RNG.uniform(.10, .22, n)], 1); petales(P[:40], C, .04); petales(P[40:], [hx("fff6e0")], .034)
def sauvage(k):
    """jeunes arbres venus seuls : robinier, saule marsault, erable sycomore. Trois ou quatre tiges, du ciel entre les branches"""
    h, r, lg, pal = ((.72, .46, .034, CLAIR[:3] + VERT[1:2]), (.58, .42, .046, SAULE[:3] + VERT[3:4]), (.84, .46, .062, PLAT))[k]; cadre(1.9, 2.0, .42)
    for i in range(4):
        a = i * 1.7 + k; x, y = math.cos(a) * r * U(.35, .8), math.sin(a) * r * U(.35, .8); z = h * U(.75, 1.15); branche([(math.cos(a) * .04, math.sin(a) * .04, 0), (x * .4, y * .4, z * .5), (x, y, z)], .032, .008, hx("6b6152"), 7)
        for j in range(6): f = r * U(.20, .36); touffe(x * U(.6, 1.2) + U(-.12, .12), y * U(.6, 1.2) + U(-.12, .12), z * U(.62, 1.15), f, pal, int(620 * f ** 1.25) + 40, U(.45, .8), lg, False)
    herbes(.26, 120, .12)
def mort():
    cadre(1.6, 1.8, .42); c = hx("6e655c"); branche([(0, 0, 0), (.04, 0, .34), (-.03, 0, .74)], .055, .02, c)
    for i in range(9): a = i * 2.4; z = .28 + .05 * i; Q = branche([(0, 0, z), (math.cos(a) * .2, math.sin(a) * .2, z + .16), (math.cos(a + .3) * .36, math.sin(a + .3) * .36, z + .2 + .1 * (i % 2))], .024, .004, c, 7); G.tube("ecorce", [Q[7], Q[7] + [math.cos(a + 1.2) * .13, math.sin(a + 1.2) * .13, .11]], [.010, .002], c, 5)
def banc(): cadre(1.2, 1.1, .1, YAW); w = hx("8a5c38"); [G.box("bois", 0, -.06 + i * .075, .16, .62, .06, .022, w) for i in range(3)]; [G.box("bois", 0, .15, .22 + i * .075, .62, .022, .055, w) for i in range(3)]; [G.box("metal", x, .03, 0, .03, .24, .16, NOIR) for x in (-.24, .24)]; G.cyl("metal", .46, .05, 0, .07, .2, hx("35584a"), n=14)
def fontaine():
    cadre(1.8, 1.8, .15, om=1.1); s = hx("9d978a"); th = np.arange(30) / 30 * 6.283; G.cyl("pierre", 0, 0, 0, .56, .05, s * .8, n=44); G.box("pierre", np.cos(th) * .50, np.sin(th) * .50, .03, .10, .108, .16, s * base.RNG.uniform(.82, 1.1, (30, 1)), rz=th); G.cyl("eau", 0, 0, .02, .47, .12, hx("41585a"), n=40); t = np.linspace(0, 1, 9); G.tube("pierre", np.stack([0 * t, 0 * t, .1 + .36 * t], 1), [.13, .11, .07, .06, .07, .06, .05, .07, .10], s, 18); G.cyl("pierre", 0, 0, .43, .10, .07, s, .26, 32); G.cyl("eau", 0, 0, .49, .235, .02, hx("5a7270"), n=32); G.tube("pierre", [(0, 0, .5), (0, 0, .60), (0, 0, .66)], [.05, .03, .045], s, 12)
    for i in range(10): a = i * .628; q = np.linspace(0, 1, 8); G.tube("eau", np.stack([np.cos(a) * (.25 + .14 * q), np.sin(a) * (.25 + .14 * q), .50 + .05 * q - .42 * q ** 2], 1), .011, hx("b9c6c6"), 6)
def citerne():
    cadre(1.8, 2.5, .55); s = hx("8c6a50"); m = hx("5b6468"); [G.tube("metal", [(x, y, 0), (x * .82, y * .82, .62)], .024, m, 8) for x in (-.31, .31) for y in (-.31, .31)]; [G.tube("metal", [(x * .95, y * .95, .1), (u * .86, v * .86, .5)], .010, m, 6) for (x, y), (u, v) in (((-.31, -.31), (.31, -.31)), ((.31, -.31), (-.31, -.31)), ((.31, -.31), (.31, .31)), ((.31, .31), (.31, -.31)))]; th = np.arange(26) / 26 * 6.283; G.cyl("bois", 0, 0, .60, .38, .5, s * .7, n=26); G.box("bois", np.cos(th) * .39, np.sin(th) * .39, .60, .03, .088, .52, s * base.RNG.uniform(.75, 1.2, (26, 1)), rz=th); [G.cyl("metal", 0, 0, z, .415, .022, m, n=30) for z in (.68, .86, 1.02)]; G.cyl("tole", 0, 0, 1.12, .46, .28, hx("77756c"), .02, 30); G.ball("tole", 0, 0, 1.41, .035, .035, .04, m, 10, 8); G.tube("metal", [(0, 0, .6), (0, 0, .02)], .04, m, 10); G.cyl("eau", 0, -.03, -.004, .30, .016, hx("41585a"), n=26)
def flaque():
    cadre(2.1, 1.9, .05); a = np.arange(40) / 40 * 6.283; r = .58 + .10 * np.sin(a * 3 + 1) + .05 * np.sin(a * 5); P = np.stack([np.cos(a) * r * 1.15, np.sin(a) * r, 0 * a + .012], 1); i = np.arange(40); G.add("terre", np.concatenate([P * [1.14, 1.14, 0] + [0, 0, .004], [[0, 0, .004]]]), np.stack([i, (i + 1) % 40, 0 * i + 40, 0 * i + 40], 1), hx("4c4334")); G.add("eau", np.concatenate([P, [[0, 0, .012]]]), np.stack([i, (i + 1) % 40, 0 * i + 40, 0 * i + 40], 1), hx("3c5148"))
    for j in range(30): t = U(0, 6.283); k = int(t / 6.283 * 40) % 40; q = 1.10 + U(-.04, .10); s = U(.03, .075); G.ball("pierre", P[k, 0] * q, P[k, 1] * q, .01, s, s * .8, s * .6, hx("a39c8c") * U(.6, 1.15), 9, 6)
    for t in (.6, 2.3, 4.0): k = int(t / 6.283 * 40); b = base.RNG.normal(0, .06, (40, 3)) * [1, 1, 0] + P[k] * [1.05, 1.05, 0]; G.blades("herbe", b, .26, .010, np.array(VERT)[base.RNG.integers(0, 5, 40)], .22)
    for x, y in ((.25, .1), (-.2, .22), (-.3, -.12)): G.cyl("feuille", x, y, .014, .04, .004, SOMBRE[3], n=9)
def terre():
    cadre(1.7, 1.6, .02); h = .56; G.box("terre", 0, 0, 0, h * 2, h * 2, .03, hx("4a3220")); y = np.linspace(-h + .12, h - .12, 5)
    for v in y: t = np.linspace(-h + .06, h - .06, 16); G.tube("terre", np.stack([t, 0 * t + v, .03 + .012 * np.sin(t * 9 + v * 7)], 1), .075, hx("6b472a"), 10)
    n = 220; G.box("terre", base.RNG.uniform(-h, h, n), base.RNG.uniform(-h, h, n), .05, .03, .03, .04, hx("7c5636") * base.RNG.uniform(.6, 1.3, (n, 1)), rz=base.RNG.uniform(0, 3, n)); t = np.arange(9) * .14 - .56
    for s in (-1, 1): G.box("bois", 0, s * (h + .03), 0, h * 2 + .12 + .05 * s, .05, .10, hx("77695a")); G.box("bois", s * (h + .03), 0, 0, .05, h * 2 + .08 - .04 * s, .09, hx("6b5e50"))
    for x, v in ((-.3, y[1]), (.2, y[3]), (.34, y[0])): G.leaves("feuille", np.tile([x, v, .12], (7, 1)) + base.RNG.normal(0, .02, (7, 3)), np.tile([0, 0, 1.0], (7, 1)), .05, CLAIR)

def dalle():
    """beton fendu ou perce un arbre : image du don Fissures"""
    cadre(1.8, 1.9, .3); c = hx("8f8d88")
    for i, (x, y, a, b, rz, z) in enumerate(((-.34, .30, .62, .56, .08, 0), (.36, .34, .60, .50, -.12, .04), (-.38, -.32, .56, .60, -.10, .05), (.32, -.34, .64, .56, .16, 0))): G.box("beton", x, y, z, a, b, .16, c * (.9 + .07 * i), rz=rz)
    [branche([(0, 0, .05), (math.cos(a) * .3, math.sin(a) * .3, .22), (math.cos(a) * .62, math.sin(a) * .62, .06)], .05, .015) for a in (.2, 1.7, 3.3, 4.8)]; branche([(0, 0, 0), (.03, 0, .3), (0, 0, .55)], .06, .03); touffe(0, 0, .72, .27, CLAIR + VERT, 1500); touffe(.18, -.06, .60, .17, VERT, 600); touffe(-.17, .04, .62, .18, CLAIR, 600); herbes(.6, 260, .1)
def engin():
    """moteur fendu par une racine : image du don Coin de bois"""
    cadre(1.9, 1.9, .3); G.box("metal", 0, 0, 0, 1.0, .9, .42, hx("4c545b"), taper=.06); G.box("metal", np.linspace(-.38, .38, 6), -.455, .12, .07, .02, .22, hx("1c1a18")); G.cyl("metal", 0, 0, .42, .36, .10, hx("5f666c"), n=32); G.cyl("metal", 0, 0, .52, .26, .03, hx("2b2926"), n=32); G.box("metal", 0, np.linspace(-.18, .18, 5), .55, .40, .03, .02, hx("4c4a44"))
    [branche(P, .085, .03) for P in ([(-.75, -.5, 0), (-.5, -.35, .34), (-.1, -.12, .66), (.2, .15, .62), (.55, .3, .40), (.8, .5, 0)], [(-.7, .4, 0), (-.42, .3, .42), (.05, .05, .74), (.35, -.3, .5), (.6, -.62, 0)])]; [touffe(x, y, z, r, p) for x, y, z, r, p in ((-.45, -.3, .45, .13, VERT), (.15, .1, .72, .13, CLAIR), (.5, .26, .46, .15, VERT), (.36, -.34, .5, .10, CLAIR))]; pied(.62, 7)

# ---- ce que l'on ameliore dans l'arbre-mere
def seve():
    cadre(1.5, 1.5, .35, 20); a = np.arange(64) / 64 * 6.283; r = .44 + .035 * np.sin(a * 11) + .02 * np.sin(a * 23 + 1); n = 64; V = np.concatenate([np.stack([np.cos(a) * r, np.sin(a) * r, 0 * a + z], 1) for z in (0, .28, .56)]); i = np.arange(n); j = (i + 1) % n; [G.add("ecorce", V, np.stack([i + k, j + k, j + k + n, i + k + n], 1), hx("6a4a32")) for k in (0, n)]
    for e, q in enumerate((.94, .89, .85, .78, .74, .66, .61, .57, .47, .43, .33, .28, .20, .13, .07)): G.cyl("bois", .07 * (.94 - q), .05 * (.94 - q), .555 + e * .0016, .43 * q, .004, (hx("8f744e"), hx("745a3a"))[e % 2] * (1 if e < 6 else .82), n=48)
    G.add("bois", [[.06, .03, .584], [.40, .16, .584], [.41, .13, .584]], [[0, 2, 1, 1]], hx("2c2118"))
    pied(.46, 8); touffe(.30, -.30, .14, .12, CLAIR)
def radicelle():
    cadre(1.7, 1.6, .4, 0)
    for i in range(11): a = i / 11 * 3.4 - .13; L = U(.6, .95); Q = branche([(0, 0, .92), (math.cos(a) * L * .35, -.1, .92 - .28 * L), (math.cos(a + .25) * L * .75, -.12, .55 - .35 * L * math.sin(a)), (math.cos(a) * L * .95, -.1, .28 - .30 * math.sin(a) * L)], .062, .012, hx("b98a54")); [branche([Q[j], Q[j] + [U(-.14, .14), -.04, -.10], Q[j] + [U(-.22, .22), -.05, -.2]], .020, .005, hx("d6ab70"), 6) for j in (6, 8, 10, 12)]
    touffe(0, 0, 1.0, .17, CLAIR, 420)
def ecorce():
    """plaque d'ecorce de platane, comme on en ramasse au pied de l'arbre en juillet"""
    cadre(1.5, 1.6, .05, 0); base.RNG = np.random.default_rng(12); n = 46; m = 60; u = np.linspace(-1, 1, n); v = np.linspace(-1, 1, m); X, Y = np.meshgrid(u, v); bx = .42 * (1 + .10 * np.sin(Y * 5 + 1) + .07 * np.sin(Y * 11)); by = .60 * (1 + .06 * np.sin(X * 6)); Z = .22 * (1 - X ** 2) + .02 * vnoise(np.stack([X.ravel(), Y.ravel()], 1) * 3 + 9, 1.2, 4).reshape(X.shape); P = np.stack([X * bx + .10 * Y, Y * by, Z], 2).reshape(-1, 3); I = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel(); q = vnoise(np.stack([X.ravel() * 1.6 + 4, Y.ravel() * 2.2], 1), 1.0, 4)[I]; pal = np.array([hx(c) for c in ("4a4a38", "66654a", "857f64", "a69f82", "6e5a3e")]); lv = np.clip(((q - q.min()) / np.ptp(q) * 5.4).astype(int), 0, 4); G.add("ecorce", P, np.stack([I, I + 1, I + n + 1, I + n], 1), pal[lv]); G.add("ecorce", P - [0, 0, .03], np.stack([I + n, I + n + 1, I + 1, I], 1), hx("5a4630"))

def vanne():
    """vanne de rue : deux brides, un corps en fonte, un volant rouge ecaille, sur son regard ouvert"""
    cadre(1.7, 1.9, .28, YAW); f_, r_ = hx("4d5a5e"), hx("9c3a2a"); G.box("beton", 0, 0, 0, 1.02, .78, .05, hx("8b877c")); G.box("metal", .30, -.18, .05, .32, .30, .014, hx("3a3d3e"), rz=.2)
    G.tube("metal", [(-.62, 0, .02), (-.52, 0, .16), (-.38, 0, .20), (.38, 0, .20), (.52, 0, .16), (.62, 0, .02)], .085, f_, 16); [G.cyl("metal", x, 0, .20, .15, .035, f_ * .85, n=20, ax=0) for x in (-.27, -.225, .19, .235)]
    [G.box("metal", x, .13 * math.cos(a), .20 + .13 * math.sin(a) - .012, .13, .026, .026, hx("b5a98e")) for x in (-.23, .23) for a in (.6, 1.9, 3.1, 4.4, 5.6)]
    G.ball("metal", 0, 0, .22, .17, .15, .17, f_ * 1.1, 20, 12); G.cyl("metal", 0, 0, .33, .105, .05, f_ * .8, n=18); G.cyl("metal", 0, 0, .38, .032, .24, hx("a7a294"), n=10); th = np.linspace(0, 6.283, 33); G.tube("metal", np.stack([np.cos(th) * .25, np.sin(th) * .25, 0 * th + .60], 1), .030, r_, 10)
    [G.tube("metal", [(0, 0, .61), (math.cos(a) * .12, math.sin(a) * .12, .605), (math.cos(a) * .25, math.sin(a) * .25, .60)], .020, r_ * .9, 8) for a in (.3, 1.557, 2.81, 4.07, 5.33)]; G.ball("metal", 0, 0, .62, .045, .045, .035, r_ * .8, 12, 8); pied(.52, 5)
def lampe(c):
    """candelabre routier des annees 70 : mat acier galvanise, crosse, tete vapeur de sodium. c : couche au sol, tordu"""
    g = hx("8d9492"); mv = hx("5f6b52")
    if not c:
        cadre(1.7, 2.9, .85, YAW); G.cyl("beton", 0, 0, 0, .14, .06, hx("918d84"), n=16); G.cyl("metal", 0, 0, .05, .075, .30, g * .85, .068, 14); G.box("metal", 0, -.072, .12, .06, .012, .15, g * .6); G.cyl("metal", 0, 0, .35, .045, 1.35, g, .028, 12); G.tube("metal", [(0, 0, 1.68), (.03, -.02, 1.84), (.14, -.10, 1.94), (.34, -.24, 1.97)], .024, g, 10); G.box("metal", .43, -.31, 1.95, .30, .13, .055, g * .75, rz=-.62, taper=.2); G.box("verre", .44, -.315, 1.935, .20, .09, .018, hx("c9b48a"), rz=-.62); herbes(.24, 70, .15)
    else:
        cadre(2.4, 1.7, .12, YAW); G.cyl("beton", -.75, 0, 0, .15, .10, hx("918d84"), n=16); G.tube("metal", [(-.75, 0, .08), (-.74, 0, .24), (-.62, -.01, .30), (-.3, -.02, .20), (.2, -.03, .08), (.72, -.04, .05)], [.075, .07, .052, .044, .036, .030], g * .9, 12); G.tube("metal", [(.72, -.04, .05), (.86, -.08, .06), (.94, -.22, .05)], .024, g * .8, 8); G.box("metal", .98, -.31, .02, .13, .26, .06, g * .6, rz=.2)
        branche([(-1.05, -.35, 0), (-.85, -.18, .12), (-.72, -.02, .30), (-.5, .12, .24), (-.25, .30, 0)], .055, .02); [touffe(x, y, z, r, p) for x, y, z, r, p in ((-.72, 0, .30, .12, VERT), (-.2, -.02, .20, .10, CLAIR), (.35, -.02, .10, .11, VERT), (.8, -.1, .08, .08, CLAIR))]; herbes(.8, 160, .10)
def mur(c):
    """murs en T coules autour d'un moteur : huit elements, traces de banches, coulures de rouille. c : fendus par une racine"""
    cadre(4.4, 3.9, .15, YAW); b = hx("a19d93"); L = 1.32; k = 3
    for s in range(4):
        for i in range(k):
            u = (i - 1) * 2 * L / k; h = .74 * U(.96, 1.04); w = 2 * L / k - .035; x, y = ((u, -L), (L, u), (u, L), (-L, u))[s]; q = s % 2; rz = U(-.02, .02); co = b * U(.84, 1.08)
            if c and (s, i) in ((0, 1), (1, 0), (2, 2), (3, 1)): h *= .34; rz += U(-.3, .3)
            if c and (s, i) in ((0, 0), (3, 2)): rz += .16; x *= 1.07; y *= 1.06
            G.box("beton", x, y, 0, .34 if q else w, w if q else .34, .12, co * .8, rz=rz); G.box("beton", x, y, .12, .13 if q else w, w if q else .13, h, co, rz=rz, top=co * 1.1)
            if not (c and h < .4): [G.cyl("metal", x + (0 if q else d), y + (d if q else 0), .12 + h - .02, .016, .05, hx("5f3a26"), n=6) for d in (-.22, .22)]
    if c:
        n = 70; a = base.RNG.random(n) * 6.283; e = base.RNG.uniform(1.15, 1.62, n); G.box("beton", np.cos(a) * e, np.sin(a) * e, 0, base.RNG.uniform(.04, .16, n), base.RNG.uniform(.04, .14, n), base.RNG.uniform(.03, .11, n), b * base.RNG.uniform(.7, 1.1, (n, 1)), rz=a)
        for P in ([(-1.7, -1.35, 0), (-.9, -1.36, .30), (-.2, -1.34, .42), (.5, -1.42, .16), (1.3, -1.45, .10), (1.55, -.9, .22), (1.42, -.2, .10)], [(1.5, .5, 0), (1.36, 1.0, .5), (1.05, 1.42, .30), (.3, 1.5, .1), (-.6, 1.45, .3), (-1.4, 1.35, .15), (-1.5, .4, .32), (-1.45, -.4, .1)]): branche(P, .085, .05, hx("6b5a48"), 10)
        [touffe(x, y, z, r, p) for x, y, z, r, p in ((-.2, -1.34, .45, .16, VERT), (.8, -1.42, .16, .15, CLAIR), (1.5, -.7, .22, .14, VERT), (1.1, 1.3, .40, .17, VERT), (-1.4, 1.2, .3, .17, CLAIR), (-1.48, .3, .32, .14, VERT))]

S = {}
for i in range(5): S["mere%d" % i] = lambda i=i: mere(i)
for i in range(3): S["ronce%d" % i] = lambda i=i: ronce(i); S["saule%d" % i] = lambda i=i: saule(i); S["champi%d" % i] = lambda i=i: champi(i); S["arbre%d" % i] = lambda i=i: sauvage(i); S["fleurs%d" % i] = lambda i=i: fleurs(i)
for d in range(4): S["doz%d" % d] = lambda d=d: dozer(d); S["buc%d" % d] = lambda d=d: buche(d); S["tou%d" % d] = lambda d=d: toupie(d); S["gens%d" % d] = lambda d=d: gens(d)
for d in range(8):
    for f in range(2): S["sang%d%d" % (d, f)] = lambda d=d, f=f: bete(d, f, "sang"); S["cerf%d%d" % (d, f)] = lambda d=d, f=f: bete(d, f, "cerf")
for i in range(2): S["corb%d" % i] = lambda i=i: corb(i)
S.update(vanne=vanne, lampe=lambda: lampe(0), lampe_c=lambda: lampe(1), mur=lambda: mur(0), mur_c=lambda: mur(1), drone=drone, ep0=lambda: epave(dozer, 0), ep1=lambda: epave(buche, 1), ep2=lambda: epave(toupie, 2), ep3=lambda: epave(drone, 3), car_a=lambda: voiture(0), car_b=lambda: voiture(1), mort=mort, banc=banc, fontaine=fontaine, citerne=citerne, flaque=flaque, terre=terre, loco=loco, wagon=wagon, signal=signal, dalle=dalle, engin=engin, seve=seve, radicelle=radicelle, ecorce=ecorce)
SANS = ("corb", "fleurs", "drone", "terre", "flaque", "car_b", "ep"); C = {}
def go(n):
    global G; base.RNG = np.random.default_rng(sum(map(ord, n[:4])) * 7 + 3); s = scene(40, 1, 5.4, (1, .90, .74), (.62, .68, .76), .78, .05, True, .55); G = Geo(); S[n](); w, h, cy, rz, px, om = CAD[0]
    B = G.build(mats, ("ecorce", "peau", "terre", "eau"))
    if n.startswith(("doz", "buc", "tou", "ep", "car", "loco", "wagon")): salir()
    for o in B: o.rotation_euler[2] = math.radians(rz)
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
