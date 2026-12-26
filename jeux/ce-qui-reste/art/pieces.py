"""Décors pleine page. blender -b -P art/pieces.py -- <sortie> <nom> [échantillons] [échelle]
Le sol et les murs débordent du cadre ; la lumière décide de ce qu'on voit."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from eclairage import RIG, eclairer
A = sys.argv[sys.argv.index("--") + 1:]; OUT, NAME = A[0], A[1]; SP = int(A[2]) if len(A) > 2 else 64; EC = float(A[3]) if len(A) > 3 else 1
OAK = [(.40, .215, .095), (.34, .175, .075), (.45, .25, .115)]; WAL = [(.15, .066, .03), (.19, .085, .037), (.125, .055, .025)]
oak = lambda c=(.42, .22, .095): mat(c, .48, col2=tuple(v * .58 for v in c), pat='bois', bump=.16, scale=3.4, coat=.12); wal = lambda: mat((.17, .075, .032), .4, col2=(.085, .036, .016), pat='bois', bump=.14, coat=.35, scale=3.2)
white = lambda: mat((.72, .69, .61), .5, bump=.1); laiton = lambda: mat((.78, .50, .17), .24, metal=1, bump=.03); fer = lambda: mat((.022, .024, .028), .42, bump=.08, coat=.25)
R = {}; OCC = []
def room(**k):
    def d(f): R[f.__name__] = f; return f
    return d
def occ(nom, z, f):
    """Tout ce que f construit pourra passer devant un personnage. z = profondeur (x - y) / racine 2."""
    av = set(bpy.data.objects); f(); OCC.append((nom, z, set(bpy.data.objects) - av))
def P_(side, off=0): return (lambda a, u, z: (-S + a, u, z)) if side == 'g' else (lambda a, u, z: (u, S - a, z))
def D_(side): return (lambda t, u, z: (t, u, z)) if side == 'g' else (lambda t, u, z: (u, t, z))
def mur(side, holes, m, lam=None, hl=1.0, m2=None, rail=None, h=13, plinthe=None):
    """Mur jusqu'au noir. lam = lambris de hauteur hl, rail = cimaise."""
    P, D = P_(side), D_(side); a0, a1 = (-15, S + .2) if side == 'g' else (-S, 15)
    def b(u0, u1, z0, z1, mm, t=.2, a=-.1, bev=.004):
        if u1 - u0 > .01 and z1 - z0 > .01: box(P(a, (u0 + u1) / 2, z0), D(t, u1 - u0, z1 - z0), mm, bev)
    u = a0
    for c, z, w, hh in sorted(holes): b(u, c - w / 2, 0, h, m); b(c - w / 2, c + w / 2, 0, z, m); b(c - w / 2, c + w / 2, z + hh, h, m); u = c + w / 2
    b(u, a1, 0, h, m)
    def bande(z0, z1, mm, t, bev=.008):
        u = a0
        for c, z, w, hh in sorted(holes):
            if z < z1 and z + hh > z0: b(u, c - w / 2 - .09, z0, z1, mm, t, t / 2, bev); u = c + w / 2 + .09
        b(u, a1, z0, z1, mm, t, t / 2, bev)
    if lam:
        bande(0, hl, lam, .025); bande(hl, hl + .06, rail or lam, .06, .012); n = 0; u = a0 + .3
        while u < a1 - .1:
            if not any(z < hl and abs(u - c) < w / 2 + .14 for c, z, w, hh in holes): box(P(.03, u, .2), D(.018, .012, hl - .2), mat((.10, .07, .05), .9), .001)
            u += .30
    bande(0, .20, plinthe or rail or lam or m, .05, .012); 
    if rail: bande(2.72, 2.80, rail, .055, .015)
    if m2: bande(2.80, h, m2, .012, .001)
def planches(x0=-S - .25, x1=11, y0=-11, y1=S + .25, cols=OAK, w=.36, along='x', z=0):
    rd = random.Random(4); a, b = (y0, y1) if along == 'x' else (x0, x1); n = round((b - a) / w); w = (b - a) / n; t0, t1 = (x0, x1) if along == 'x' else (y0, y1); M = []
    for c in cols:
        for k in (.80, 1.0, 1.18): cc = tuple(v * k for v in c); M.append(mat(cc, .42, col2=tuple(v * .55 for v in cc), pat='bois', scale=2.6, bump=.18, coat=.16))
    for i in range(n):
        t = t0 - rd.random() * 1.5
        while t < t1:
            L_ = rd.uniform(1.3, 2.6); u, v = max(t, t0), min(t + L_, t1); t += L_
            if v - u < .05: continue
            dz = rd.uniform(-.004, .003); ce = ((u + v) / 2, a + (i + .5) * w, z - .06 + dz) if along == 'x' else (a + (i + .5) * w, (u + v) / 2, z - .06 + dz); o = box(ce, (v - u - .008, w - .010, .06) if along == 'x' else (w - .010, v - u - .008, .06), rd.choice(M), .008)
            for q in ((u + .06), (v - .06)): cyl((q, a + (i + .25) * w, z - .003) if along == 'x' else (a + (i + .25) * w, q, z - .003), .009, .004, fer(), seg=8)
    box(((x0 + x1) / 2, (y0 + y1) / 2, z - .16), (x1 - x0, y1 - y0, .08), mat((.02, .012, .008), .9), .001)
def carreaux(c1, c2, w=.42, x0=-S, x1=11, y0=-11, y1=S):
    rd = random.Random(7); M = {0: [mat(tuple(v * k for v in c1), .28, bump=.10, bscale=9, coat=.35) for k in (.85, 1, 1.12)], 1: [mat(tuple(v * k for v in c2), .30, bump=.10, bscale=9, coat=.3) for k in (.88, 1, 1.06)]}
    for i in range(int((x1 - x0) / w)):
        for j in range(int((y1 - y0) / w)):
            x, y = x0 + (i + .5) * w, y1 - (j + .5) * w
            if abs((x + y) * R2) > 4.2 or (y - x) * R2 * .5 < -8.4: continue
            box((x, y, -.05 + rd.uniform(-.003, .003)), (w - .014, w - .014, .05), rd.choice(M[(i + j) % 2]), .010, (rd.uniform(-.3, .3), rd.uniform(-.3, .3), 0))
    box(((x0 + x1) / 2, (y0 + y1) / 2, -.12), (x1 - x0, y1 - y0, .10), mat((.16, .13, .10), .95), .001)
def fenetre(side, c, z, w, h, frame, ciel=(.70, .85, 1), glow=1.6, rideau=None, tringle=None, petits=2):
    P, D = P_(side), D_(side)
    if glow: box(P(-1.6, c, z - 3), D(.02, w + 5, h + 6), mat(ciel, 1, emit=glow, bump=0), .001).visible_shadow = False
    for d in (-1, 1): box(P(-.10, c + d * (w / 2 - .03), z), D(.10, .07, h), frame, .014); box(P(.03, c + d * (w / 2 + .05), z - .02), D(.05, .12, h + .06), frame, .014)
    box(P(-.10, c, z), D(.08, .055, h), frame, .012)
    for zz in (z, z + h - .06): box(P(-.10, c, zz), D(.10, w, .07), frame, .014)
    for k in range(1, petits + 1): box(P(-.10, c, z + h * k / (petits + 1) - .015), D(.05, w, .03), frame, .008)
    box(P(.03, c, z + h), D(.055, w + .24, .13), frame, .016); box(P(.09, c, z - .085), D(.38, w + .26, .075), frame, .022); box(P(.03, c, z - .22), D(.05, w + .1, .13), frame, .014); ball(P(-.03, c + .05, z + h * .45), .025, laiton())
    if rideau:
        for sg in (-1, 1): voilage(P, c + sg * (w / 2 + .10), z - .10, z + h + .26, rideau, sg, .34, side)
        tube([P(.13, c - w / 2 - .34, z + h + .28), P(.13, c + w / 2 + .34, z + h + .28)], .020, tringle or laiton(), False); [ball(P(.13, c + sg * (w / 2 + .36), z + h + .28), .04, tringle or laiton()) for sg in (-1, 1)]
def voilage(P, c, z0, z1, m, sg, w=.34, side='g', serre=True):
    n, k = 60, 18; V, F = [], []
    for j in range(k + 1):
        f = j / k; z = z1 + (z0 - z1) * f; q = 1 - (.50 * math.exp(-((f - .66) / .17) ** 2) if serre else 0); 
        for i in range(n + 1): t = i / n; V.append(P(.13 + .045 * math.sin(t * 26 + .7 * f) * (.6 + .5 * f), c + sg * (w * .5 - w * t * q) + 0 * f, z))
    for j in range(k):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new("v"); me.from_pydata(V, [], F); o = link(bpy.data.objects.new("v", me)); fin(o, m); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .012
def porte(side, c, w, h, m, pan=3, entre=0):
    P, D = P_(side), D_(side); box(P(-.05, c, 0), D(.07, w, h), m, .012); H_ = [(.14, h * .36), (h * .40, h * .66), (h * .70, h - .12)][:pan]
    for z0, z1 in H_:
        for d in (-1, 1): u = c + d * w * .235; box(P(-.012, u, z0), D(.02, w * .36, z1 - z0), mat((.05, .04, .03), .9), .002); box(P(.0, u, z0 + .035), D(.03, w * .36 - .07, z1 - z0 - .07), m, .022)
    for d in (-1, 1): box(P(.03, c + d * (w / 2 + .055), 0), D(.07, .13, h + .02), m, .018)
    box(P(.035, c, h), D(.08, w + .26, .14), m, .02); box(P(.045, c, h + .14), D(.12, w + .32, .035), m, .012); lathe(P(.03, c + w * .40, h * .47), [(.03, 0), (.012, .02), (.012, .05), (.036, .07), (.03, .10), (.001, .105)], laiton(), 20, (90, 0, 0) if side == 'd' else (0, 90, 0)); box(P(-.008, c + w * .40, h * .42), D(.012, .06, .20), laiton(), .004)
def cadre(side, c, z, w, h, col, dans=(.50, .43, .30), art=None, inc=0):
    P, D = P_(side), D_(side); m = mat(col, .38, coat=.4, bump=.2, bscale=30)
    for d in (-1, 1): box(P(.035, c + d * (w / 2 - .03), z), D(.05, .06, h), m, .014); box(P(.035, c, z + (h - .06 if d > 0 else 0)), D(.05, w, .06), m, .014)
    box(P(.012, c, z + .03), D(.02, w - .08, h - .06), mat(dans, .8), .002)
    if art: art(P, D, c, z)
def pot(x, y, z, c=(.42, .15, .07), leaf=(.07, .19, .05), n=26, s=1, port=1.0, fleur=None):
    lathe((x, y, z), [(.09 * s, 0), (.10 * s, .01), (.135 * s, .19 * s), (.155 * s, .19 * s), (.158 * s, .25 * s), (.14 * s, .25 * s), (.135 * s, .22 * s), (.001, .22 * s)], mat(c, .8, bump=.25)); rd = random.Random(int(x * 90 + y * 31))
    M = [mat(tuple(v * k for v in leaf), .45, bump=.12, coat=.15) for k in (.7, 1, 1.4)]
    for i in range(n):
        a = i * 2.4 + rd.random() * .5; r = (.10 + .20 * rd.random()) * s * port; h = (.22 + .42 * rd.random()) * s; b = (x + r * .25 * math.cos(a), y + r * .25 * math.sin(a), z + .22 * s); e = (x + r * math.cos(a), y + r * math.sin(a), z + .22 * s + h); mi = (x + r * .5 * math.cos(a), y + r * .5 * math.sin(a), z + .22 * s + h * .75); tube([b, mi, e], .006 * s, M[0]); feuille(e, (math.cos(a), math.sin(a), .25 - rd.random() * .5), .13 * s * rd.uniform(.8, 1.3), M[rd.randrange(3)])
        if fleur and i % 3 == 0: ball((e[0], e[1], e[2] + .03), .045 * s, mat(fleur, .6, bump=.5), (1, 1, .7), seg=10)
def feuille(p, d, l, m, w=.42):
    d = Vector(d).normalized(); u = d.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .05 else Vector((1, 0, 0)); n = u.cross(d); p = Vector(p); V = []; F = []; K = 6
    for i in range(K + 1): f = i / K; q = p + d * l * f + n * (.16 * l * math.sin(f * 3.14) - .22 * l * f * f); ww = w * l * math.sin(3.14 * f ** .8) * .5 + .001; V += [tuple(q - u * ww + n * ww * .35), tuple(q), tuple(q + u * ww + n * ww * .35)]
    for i in range(K): a = i * 3; F += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    me = bpy.data.meshes.new("f"); me.from_pydata(V, [], F); fin(link(bpy.data.objects.new("f", me)), m)
def chaise(x, y, a, m, assise=None, h=.50):
    """Dossier du côté opposé au regard a (degrés, 0 = vers -y)."""
    e = groupe(lambda: [box((0, 0, h - .06), (.44, .44, .05), m, .02), assise and blob_([box((0, 0, h - .02), (.40, .40, .05), assise, .02)], assise)] + [tube([(sx * .18, sy * .18, h - .04), (sx * .205, sy * .205, 0)], .024, m, False) for sx in (-1, 1) for sy in (-1, 1)] + [tube([(sx * .19, .19, h - .03), (sx * .195, .24, h + .58)], .024, m, False) for sx in (-1, 1)] + [tube([(-.19, .22, h + z), (0, .255, h + z + .015), (.19, .22, h + z)], .022, m) for z in (.28, .42, .56)] + [tube([(sx * .195, -.195, .20), (sx * .195, .195, .20)], .015, m, False) for sx in (-1, 1)]); e.location = (x, y, 0); e.rotation_euler = (0, 0, math.radians(a)); return e
def groupe(f):
    av = set(bpy.data.objects); f(); e = link(bpy.data.objects.new("g", None)); bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - av - {e}:
        if not o.parent: o.parent = e
    return e
from perso import blob as blob_, tissu, jupe_
def table_ronde(x, y, r, h, m, nappe=None, tombe=.34):
    cyl((x, y, h - .06), r, .06, m, bev=.02, seg=64); lathe((x, y, 0), [(.30, 0), (.31, .03), (.16, .09), (.10, .16), (.085, .30), (.13, .42), (.10, .52), (.16, h - .12), (.22, h - .06)], m); [tube([(x + .1 * math.cos(q), y + .1 * math.sin(q), .16), (x + .42 * math.cos(q), y + .42 * math.sin(q), .03)], .045, m) for q in (.6, 2.17, 3.74, 5.31)]
    if nappe:
        n, k = 160, 14; V, F = [(x, y, h + .012)], []; pl = lambda a: math.sin(a * 9 + 1.3 * math.sin(a * 2)) 
        for j in range(1, k + 1):
            f = j / k; t = max(0, (f - .62) / .38)
            for i in range(n): a = i / n * math.tau; R_ = r * min(1, f / .62) + .015 + t * (.05 + .055 * pl(a)); V.append((x + R_ * math.cos(a), y + R_ * math.sin(a), h + .012 - (tombe + .02 * pl(a)) * t ** 1.15 - (.012 if f >= .6 else 0)))
        for i in range(n): F.append((0, 1 + i, 1 + (i + 1) % n))
        for j in range(k - 1):
            for i in range(n): q = (i + 1) % n; F.append((1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + q, 1 + j * n + q))
        me = bpy.data.meshes.new("n"); me.from_pydata(V, [], F); o = link(bpy.data.objects.new("n", me)); fin(o, nappe); s_ = o.modifiers.new("s", "SOLIDIFY"); s_.thickness = .012
def suspension(x, y, z, col, r=.40, force=26, haut=7):
    tube([(x, y, z + .3), (x, y, haut)], .010, mat((.02, .015, .012)), False); o = lathe((x, y, z), [(r, 0), (r * .96, .03), (r * .62, .20), (r * .20, .30), (.03, .33), (.03, .36)], mat(col, .35, coat=.6)); lathe((x, y, z - .004), [(r * .93, 0), (r * .58, .18), (.02, .27)], mat((.85, .76, .58), .6)); ball((x, y, z + .06), .075, mat((1, .72, .36), 1, emit=14, bump=0)); point((x, y, z - .06), (1, .66, .34), force, .10); return o
def tapis(x, y, r, c1, c2, c3, rect=None, a=0):
    if rect:
        def f():
            w, h = rect
            for k, c in enumerate((c1, c2, c3, c1)): q = 1 - k * .16; box((0, 0, 0), (w - k * .30, h - k * .30, .018 + k * .004), tissu(c, bump=.7, fils=45, sheen=.5), .008)
            [tube([(-w / 2 + .03 + i * .06, s_ * h / 2, .01), (-w / 2 + .03 + i * .06, s_ * (h / 2 + .07), .006)], .008, tissu(c2), False) for i in range(int(w / .06)) for s_ in (-1, 1)]
            for i in range(-3, 4): blob_([box((i * (w - 1.2) / 7, 0, .015), (.16, .16, .02), tissu(c1), .01, (0, 0, 45))], tissu(c2 if i % 2 else c1), .012, 2)
        e = groupe(f); e.location = (x, y, 0); e.rotation_euler = (0, 0, math.radians(a)); return
    for k in range(int(r / .055)):
        R_ = r - k * .055
        if R_ > .03: torus((x, y, .012), R_, .032, tissu((c1, c1, c2, c3, c2)[k % 5], bump=.9, fils=40, sheen=.5), sc=(1, 1, .55))
def livres(P, x0, n, z, h=.24, prof=.18, seed=1):
    rd = random.Random(seed); x = x0
    for i in range(n): w = rd.uniform(.03, .065); hh = h * rd.uniform(.75, 1.05); box(P(.16, x + w / 2, z), (w - .004, prof, hh) if P(0, 1, 0)[0] == 1 else (prof, w - .004, hh), mat(rd.choice([(.28, .05, .04), (.06, .12, .20), (.32, .22, .08), (.08, .17, .09), (.45, .38, .26), (.16, .07, .14)]), .6, bump=.2), .005); x += w
def bocal(x, y, z, r=.10, h=.26, dedans=(.35, .01, .02), n=22, niv=.6, co=(.45, .30, .10)):
    lathe((x, y, z), [(r * .9, 0), (r, .015), (r, h * .78), (r * .75, h * .92), (r * .75, h)], mat((.85, .95, .95), .03, alpha=.16, bump=0, coat=1), 28); cyl((x, y, z + h), r * .82, .03, mat(co, .4)); rd = random.Random(3)
    for i in range(n): a = i * 2.4; q = r * .78 * math.sqrt((i % 7 + .5) / 7); ball((x + q * math.cos(a), y + q * math.sin(a), z + .03 + (i // 7) * h * niv * .30), r * .27, mat(dedans, .12, coat=1, bump=0), seg=12)
def commode(P, D, c, w, h, prof, m, cols=2, rangs=3, pieds=.10, bouton=None):
    box(P(prof / 2, c, pieds), D(prof, w, h - pieds), m, .018); box(P(prof / 2 + .02, c, h), D(prof + .06, w + .08, .045), m, .014); 
    for d in (-1, 1): box(P(prof - .06, c + d * (w / 2 - .06), 0), D(.08, .08, pieds + .02), m, .012)
    cw, rh = (w - .06) / cols, (h - pieds - .05) / rangs
    for i in range(cols):
        for j in range(rangs): u, z = c - w / 2 + .03 + (i + .5) * cw, pieds + .025 + j * rh; box(P(prof + .004, u, z + .012), D(.03, cw - .03, rh - .024), m, .012); ball(P(prof + .035, u, z + rh * .55), .024, bouton or laiton())

def cuisine_base(vieux=True):
    if vieux: carreaux((.36, .105, .045), (.62, .52, .36)); wm = mat((.66, .43, .13), .85, bump=.30, bscale=5); lam = mat((.60, .56, .44), .5, bump=.12); rl = mat((.52, .47, .35), .5); gr = mat((.105, .20, .125), .42, bump=.14, coat=.2)
    else: carreaux((.24, .085, .05), (.42, .33, .22)); wm = mat((.36, .20, .115), .88, bump=.30, bscale=5); lam = mat((.42, .34, .24), .55, bump=.12); rl = mat((.34, .26, .17), .5); gr = mat((.15, .085, .05), .42, bump=.14, coat=.2)
    mur('g', [(-.65, 1.42, 1.15, 1.15)], wm, lam, 1.02, None, rl); mur('d', [(1.3, 0, .95, 2.05)], wm, lam, 1.02, None, rl)
    nap = tissu((.52, .07, .045), (.72, .66, .54), 'vichy', 8) if vieux else tissu((.42, .27, .11), bump=.4)
    fenetre('g', -.65, 1.42, 1.15, 1.15, white() if vieux else mat((.52, .43, .31), .5), (.62, .80, 1) if vieux else (.42, .47, .54), 2.2 if vieux else .9, nap); porte('d', 1.3, .95, 2.05, gr)
    # évier, robinet, crédence
    box((-2.27, 1.15, .06), (.62, 1.0, .82), gr, .02); box((-2.25, 1.15, .88), (.70, 1.06, .07), mat((.50, .45, .38), .25, coat=.5, bump=.2, col2=(.42, .37, .31), pat='bruit', scale=6), .02); box((-2.27, 1.12, .915), (.42, .60, .05), mat((.02, .02, .02), .3), .02); box((-2.27, 1.12, .93), (.46, .64, .03), white(), .02); box((-2.27, 1.12, .905), (.38, .56, .06), mat((.45, .44, .40), .2, coat=1), .05)
    ci = mat((.62, .63, .65), .16, metal=1, bump=.02); tube([(-2.50, 1.12, 1.0), (-2.48, 1.12, 1.28), (-2.36, 1.12, 1.36), (-2.26, 1.12, 1.27)], .022, ci); [cyl((-2.50, 1.12 + d * .12, 1.0), .03, .06, ci) for d in (-1, 1)]
    for i in range(4):
        for j in range(2): box((-2.565, .72 + i * .25, 1.00 + j * .23), (.02, .24, .22), mat((.66, .62, .52) if (i + j) % 2 else (.12, .24, .30), .18, coat=.8), .006)
    for d in (-.24, .24): box((-1.955, 1.15 + d, .12), (.025, .44, .68), gr, .014); ball((-1.925, 1.15 + d * .25, .62), .022, laiton())
    tor = tissu((.66, .62, .52), (.40, .06, .05), 'raie', 14); blob_([box((-1.925, .86, .46), (.03, .22, .42), tor, .01)], tor, .012, 3, .02, .06); [box((-2.4, .70 + .03 * i, .95), (.16, .012, .16), white(), .004, (0, 0, 0)) for i in range(5)]
    # cuisinière émaillée
    e = mat((.62, .59, .51) if vieux else (.15, .155, .16), .2, coat=.8, bump=.04); no = fer(); box((-2.24, 2.18, .05), (.68, .72, .88), e, .05); box((-2.24, 2.18, .93), (.70, .74, .03), no, .01); box((-1.90, 2.18, .20), (.03, .54, .42), e, .03); box((-1.885, 2.18, .28), (.02, .36, .22), mat((.03, .012, .008), .08, coat=1), .02); tube([(-1.86, 1.98, .68), (-1.86, 2.38, .68)], .017, ci, False)
    for a, b in ((-.16, -.17), (-.16, .17), (.15, -.17), (.15, .17)): torus((-2.24 + a, 2.18 + b, .965), .10, .010, no); torus((-2.24 + a, 2.18 + b, .965), .05, .010, no)
    for i in range(4): cyl((-1.89, 1.94 + i * .16, .80), .032, .035, mat((.35, .02, .02) if i == 0 else (.04, .04, .04), .3), rot=(0, 90, 0), seg=18)
    cu = mat((.55, .20, .08), .22, metal=1, bump=.06); lathe((-2.39, 2.02, .98), [(.11, 0), (.125, .02), (.125, .15), (.13, .155)], cu if vieux else ci, 30); lathe((-2.39, 2.02, 1.13), [(.13, 0), (.08, .03), (.02, .05), (.022, .075), (.001, .08)], cu if vieux else ci, 30); tube([(-2.28, 2.0, 1.09), (-2.02, 1.92, 1.10)], .013, no, False)
    [(tube([(-2.52, 1.86 + i * .20, 2.12), (-2.52, 1.86 + i * .20, 1.98)], .008, no, False), lathe((-2.53, 1.86 + i * .20, 1.76), [(.10 - .012 * i, 0), (.10 - .012 * i, .05)], cu, 26, (0, 90, 0)), tube([(-2.52, 1.86 + i * .20, 1.84), (-2.52, 1.86 + i * .20, 2.03)], .010, cu, False)) for i in range(3)]; tube([(-2.52, 1.70, 2.12), (-2.52, 2.40, 2.12)], .012, no, False)
    # buffet
    b = oak((.36, .17, .065) if vieux else (.24, .11, .045)); P, D = P_('d'), D_('d'); box(P(.27, -.8, .06), D(.50, 1.35, .86), b, .02); box(P(.29, -.8, .92), D(.58, 1.44, .05), b, .014); 
    for d in (-.66, .66): box(P(.15, -.8 + d, .97), D(.28, .045, 1.16), b, .01)
    for z in (1.42, 1.80, 2.13): box(P(.15, -.8, z), D(.30, 1.36, .035), b, .008)
    box(P(.17, -.8, 2.165), D(.36, 1.48, .05), b, .018); box(P(.02, -.8, .97), D(.02, 1.32, 1.17), mat((.20, .095, .04) if vieux else (.12, .055, .025), .6), .002)
    for d in (-.45, 0, .45): box(P(.53, -.8 + d, .13), D(.026, .42, .52), b, .016); box(P(.545, -.8 + d, .19), D(.02, .30, .40), b, .02); box(P(.53, -.8 + d, .69), D(.026, .42, .18), b, .014); ball(P(.565, -.8 + d, .78), .020, laiton()); ball(P(.565, -.8 + d + .15, .42), .018, laiton())
    for i in range(5): lathe(P(.10, -1.30 + i * .25, 1.585), [(.05, 0), (.125, .022), (.12, .03), (.07, .012), (.001, .012)], mat((.62, .63, .62), .12, coat=1, bump=0), 30, (80, 0, 0)); torus(P(.115, -1.30 + i * .25, 1.585), .095, .006, mat((.05, .12, .32), .3), (80, 0, 0))
    for i in range(6): x = -1.35 + i * .215; lathe(P(.16, x, 1.835), [(.055, 0), (.065, .01), (.065, .13 + .04 * (i % 2)), (.045, .15 + .04 * (i % 2))], mat([(.38, .05, .03), (.62, .42, .09), (.09, .18, .10), (.55, .24, .05), (.64, .60, .48), (.07, .13, .22)][i], .25, coat=.7), 24); cyl(P(.16, x, 1.985 + .04 * (i % 2)), .055, .025, b, seg=20)
    [lathe(P(.16, -1.32 + i * .16, 1.455), [(.03, 0), (.045, .02), (.052, .10), (.045, .10)], mat((.62, .60, .54), .15, coat=1), 20) for i in range(4)]; [lathe(P(.16, -.60 + i * .13, 1.455), [(.026, 0), (.032, .005), (.036, .14), (.032, .14)], mat((.8, .92, .95), .04, alpha=.25, bump=0, coat=1), 20) for i in range(5)]
@room()
def cuisine():
    cuisine_base(True); m = oak((.38, .185, .07)); nap = tissu((.70, .64, .52), (.46, .055, .035), 'vichy', 6)
    occ('table', .14, lambda: table_ronde(.1, -.1, .80, .92, m, nap))
    for x, y, a in ((-1.5, -.7, 60), (1.35, 1.35, -38), (-.75, 1.45, 24)): chaise(x, y, a, m, tissu((.42, .06, .04), (.70, .62, .48), 'vichy', 12))
    P, D = P_('d'), D_('d'); bocal(-.8, 2.12, .97, .13, .32, niv=.36); [ball((-.62 + .07 * i, 2.02 - .03 * i, .99), .028, mat((.35, .01, .02), .12, coat=1, bump=0), seg=12) for i in range(3)]; lathe((-1.22, 2.18, .97), [(.05, 0), (.10, .06), (.13, .09), (.12, .09), (.001, .04)], mat((.10, .20, .30), .15, coat=1)); [ball((-1.22 + .055 * math.cos(q), 2.18 + .055 * math.sin(q), 1.07), .055, mat((.50, .13, .03), .5, bump=.3)) for q in (0, 2.1, 4.2)]; lathe((-.38, 2.2, .97), [(.07, 0), (.08, .02), (.075, .16), (.05, .22), (.055, .26)], mat((.60, .56, .46), .2, coat=1)); [tube([(-.38, 2.2, 1.2), (-.38 + .06 * math.cos(q), 2.2 + .05 * math.sin(q), 1.42)], .008, oak()) for q in range(6)]
    goose = lambda P, D, c, z: (ball(P(.035, c + .02, z + .22), .105, mat((.75, .73, .66)), (.12, 1.25, .8)), tube([P(.035, c - .07, z + .26), P(.035, c - .10, z + .36), P(.035, c - .10, z + .42)], .028, mat((.75, .73, .66))), ball(P(.035, c - .11, z + .44), .042, mat((.75, .73, .66)), (.4, 1, 1)), ball(P(.04, c - .16, z + .43), .025, mat((.75, .26, .02)), (.4, 1.5, .7)))
    cadre('g', 1.4, 1.70, .50, .62, (.46, .25, .07), (.24, .33, .36), goose); cadre('d', .33, 1.62, .40, .58, (.60, .57, .50), (.66, .63, .55), lambda P, D, c, z: (box(P(.03, c, z + .36), D(.01, .28, .15), mat((.42, .05, .04)), .001), [box(P(.03, c - .12 + .048 * i, z + .10 + .045 * j), D(.01, .028, .022), mat((.12, .12, .12)), .001) for i in range(6) for j in range(5)]))
    pot(2.15, 2.2, 0, s=1.5); suspension(.1, -.1, 3.35, (.40, .07, .025), .36, 14); cg = oak((.25, .12, .05)); box((2.05, -1.55, 0), (.5, .42, .28), cg, .02); [box((2.05, -1.55 + d * .20, .02), (.52, .02, .30), cg, .006) for d in (-1, 1)]; [ball((1.92 + .12 * (i % 3), -1.65 + .14 * (i // 3), .30), .075, mat((.30, .20, .09), .85, bump=.4), (1.2, 1, .8), seg=14) for i in range(8)]
    # TSF sur la tablette, torchon, ail
    ra = oak((.25, .10, .035)); box((-2.42, .50, 1.18), (.24, .52, .05), ra, .01); [box((-2.48, .50 + d * .18, 1.06), (.12, .03, .13), ra, .008) for d in (-1, 1)]; box((-2.41, .50, 1.23), (.20, .46, .27), ra, .045); box((-2.305, .42, 1.27), (.01, .24, .19), tissu((.42, .30, .13), bump=.9, fils=50), .006); cyl((-2.31, .63, 1.38), .045, .012, mat((.75, .62, .32), .3, emit=.5), rot=(0, 90, 0)); [cyl((-2.31, .63 + d * .035, 1.28), .015, .02, laiton(), rot=(0, 90, 0), seg=12) for d in (-1, 1)]
    [ball((-2.50, -1.62 + .03 * (i % 2), 2.0 - i * .075), .05, mat((.66, .58, .48), .5), (.9, .9, .85), seg=14) for i in range(7)]; [pot(-2.36, -1.02, 1.42, s=.42, n=16)]; [pot(-2.36, -.26, 1.42, c=(.10, .20, .28), s=.40, n=14, fleur=(.60, .06, .05))]
    P, D = P_('g'), D_('g'); commode(P, D, -2.35, 1.0, .92, .48, oak((.33, .15, .055)), 1, 3); lathe(P(.25, -2.35, .965), [(.10, 0), (.16, .03), (.21, .13), (.20, .13), (.001, .03)], mat((.55, .50, .40), .25, coat=.8)); [ball(P(.25 + .07 * math.cos(q), -2.35 + .07 * math.sin(q), 1.09), .06, mat(c, .4, coat=.3)) for q, c in ((0, (.42, .05, .03)), (1.6, (.50, .30, .05)), (3.1, (.42, .05, .03)), (4.6, (.25, .32, .06)))]
    box((3.2, 2.33, 0), (.9, .46, 1.75), mat((.62, .58, .48), .25, coat=.7, bump=.03), .06); tube([(2.86, 2.07, .95), (2.86, 2.07, 1.3)], .016, mat((.6, .6, .6), .2, metal=1), False); tapis(.35, -2.0, .9, (.36, .10, .06), (.55, .46, .32), (.10, .16, .17), (1.7, 1.0), 45)

@room()
def octobre():
    cuisine_base(False); m = wal(); nap = tissu((.40, .29, .15), (.50, .40, .24), 'vichy', 4)
    occ('table', .14, lambda: table_ronde(.1, -.1, .80, .92, m, nap)); chaise(-1.2, -.7, 62, m, tissu((.28, .10, .06))); chaise(1.2, .7, -62, m, tissu((.28, .10, .06))); chaise(2.05, -2.6, -100, m, tissu((.28, .10, .06)))
    P, D = P_('d'), D_('d'); lathe(P(.0, .35, 1.92), [(.25, 0), (.26, .02), (.25, .055), (.21, .06)], wal(), 48, (90, 0, 0)); lathe(P(.05, .35, 1.92), [(.21, 0), (.001, .004)], mat((.60, .56, .44), .4), 48, (90, 0, 0)); [box(P(.066, .35 + .17 * math.sin(q), 1.92 + .17 * math.cos(q) - .015), D(.01, .014, .03), fer(), .001) for q in [k / 12 * 6.283 for k in range(12)]]; tube([P(.075, .35, 1.92), P(.075, .35, 2.06)], .010, fer(), False); tube([P(.075, .35, 1.92), P(.075, .44, 1.87)], .013, fer(), False)
    suspension(.1, -.1, 3.35, (.10, .15, .13), .36, 16); box((-2.56, -1.95, 1.98), (.05, .80, .13), m, .012); [tube([(-2.53, -1.95 + d, 2.03), (-2.43, -1.95 + d, 2.03), (-2.40, -1.95 + d, 2.10)], .016, laiton()) for d in (-.26, 0, .26)]
    pot(-2.36, -.95, 1.42, s=.40, leaf=(.22, .14, .04), n=9); cadre('g', 1.4, 1.70, .50, .62, (.36, .20, .07), (.36, .33, .27)); P2, D2 = P_('g'), D_('g'); commode(P2, D2, -2.9, 1.0, .92, .48, oak((.20, .09, .035)), 1, 3); box((2.1, 2.30, 0), (.56, .5, .62), m, .02); box((3.2, 2.33, 0), (.9, .46, 1.75), mat((.46, .43, .37), .3, coat=.6), .05)
    lathe((-2.42, .30, .955) if 0 else (-2.36, -.35, 1.42), [(.05, 0), (.07, .10), (.035, .16), (.05, .20)], mat((.16, .22, .25), .2, coat=.8), 24); tapis(.35, -2.0, .9, (.22, .08, .05), (.40, .32, .22), (.09, .11, .12), (1.7, 1.0), 45); [feuille((-1.0 + .8 * i, -1.9 - .4 * (i % 2), .02), (math.cos(i * 2), math.sin(i * 2), .1), .16, mat((.36, .14, .03), .6)) for i in range(3)]

# --- dehors
def herbe(f, n, h=.12, cols=((.10, .20, .035), (.15, .27, .05), (.24, .32, .08)), x=(-9, 9), y=(-9, 9), seed=2, large=.011):
    """Brins : f(x, y) -> hauteur du sol ou None."""
    rd = random.Random(seed)
    for c in cols:
        V, F = [], []; k = 0
        while k < n // len(cols):
            a, b = rd.uniform(*x), rd.uniform(*y); k += 1; z = f(a, b)
            if z is None: continue
            hh = h * rd.uniform(.45, 1.25); t = rd.uniform(0, 6.28); dx, dy = math.cos(t) * large, math.sin(t) * large; lx, ly = rd.uniform(-.5, .5) * hh, rd.uniform(-.5, .5) * hh; i = len(V)
            V += [(a - dx, b - dy, z), (a + dx, b + dy, z), (a + lx * .4 + dx * .7, b + ly * .4 + dy * .7, z + hh * .6), (a + lx * .4 - dx * .7, b + ly * .4 - dy * .7, z + hh * .6), (a + lx, b + ly, z + hh)]; F += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4)]
        me = bpy.data.meshes.new("h"); me.from_pydata(V, [], F); o = link(bpy.data.objects.new("h", me)); o.data.materials.append(feuil(c))
def feuil(c):
    k = ('feuil', c)
    if k in MC:
        try: MC[k].name; return MC[k]
        except ReferenceError: pass
    m = bpy.data.materials.new("f"); m.use_nodes = True; I = m.node_tree.nodes["Principled BSDF"].inputs; I["Base Color"].default_value = (*c, 1); I["Roughness"].default_value = .55; I["Subsurface Weight"].default_value = .0; I["Sheen Weight"].default_value = .2; I["Transmission Weight"].default_value = .0; MC[k] = m; return m
def feuillage(centres, n, t, cols, seed=1):
    """Nuages de feuilles : [(x, y, z, rayon)]."""
    rd = random.Random(seed)
    for c in cols:
        V, F = [], []
        for x, y, z, r in centres:
            for i in range(int(n * r * r)):
                u, q = rd.uniform(-1, 1), rd.uniform(0, 6.28); k = math.sqrt(1 - u * u); R_ = r * rd.uniform(.72, 1.04); p = Vector((x + R_ * k * math.cos(q), y + R_ * k * math.sin(q), z + R_ * u * .85)); a = Vector((rd.gauss(0, 1), rd.gauss(0, 1), rd.gauss(0, .6))).normalized(); b = a.cross(Vector((rd.gauss(0, 1), rd.gauss(0, 1), rd.gauss(0, 1)))).normalized(); tt = t * rd.uniform(.7, 1.3); j = len(V)
                V += [tuple(p - a * tt), tuple(p + b * tt * .5), tuple(p + a * tt), tuple(p - b * tt * .5)]; F.append((j, j + 1, j + 2, j + 3))
        me = bpy.data.meshes.new("f"); me.from_pydata(V, [], F); link(bpy.data.objects.new("f", me)).data.materials.append(feuil(c))
VERT = ((.055, .13, .025), (.10, .20, .035), (.19, .28, .055)); ROUSS = ((.34, .12, .02), (.45, .22, .03), (.22, .12, .03)); FLEUR = ((.62, .34, .40), (.72, .50, .55), (.20, .26, .08)); SOMBRE = ((.02, .05, .035), (.03, .075, .045), (.05, .10, .05))
def arbre(x, y, h, cols=VERT, r=.5, z=0, seed=1, peuplier=False, n=1500, t=.035):
    tr = mat((.13, .085, .05), .9, bump=.6, bscale=14); tube([(x, y, z), (x + .03 * h, y, z + h * .35), (x - .02 * h, y + .02, z + h * .7)], .07 * r * 2, tr, taper=[1.3, .9, .45]); rd = random.Random(seed + int(x * 10))
    if peuplier: C = [(x + rd.uniform(-.06, .06), y + rd.uniform(-.06, .06), z + h * (.22 + .10 * k), r * (.42 + .30 * math.sin(.5 + k * .36))) for k in range(8)]
    else: C = [(x, y, z + h * .82, r * .8)] + [(x + r * .62 * math.cos(a), y + r * .62 * math.sin(a), z + h * (.62 + .16 * rd.random()), r * rd.uniform(.45, .62)) for a in [k * 1.05 + rd.random() for k in range(6)]]; [tube([(x, y, z + h * .35), (c[0], c[1], c[2] - .05)], .025 * r * 2, tr, taper=[1, .4]) for c in C[1:]]
    for c in C: ball(c[:3], c[3] * .80, mat(tuple(v * .45 for v in cols[0]), .9, bump=.9, bscale=9), (1, 1, .9), seg=14)
    feuillage(C, n, t, cols, seed)
def toit(x, y, z, w, d, h, c, rot=0, az=0, tuile=.13):
    """Deux pans de vraies tuiles ; faîtage le long de x."""
    rd = random.Random(int(w * 100)); M = [mat(tuple(v * k for v in c), .7, bump=.3, bscale=20) for k in (.72, .9, 1.05, 1.25)]; L_ = math.hypot(d / 2, h); an = math.degrees(math.atan2(h, d / 2))
    def f():
        for sg in (-1, 1):
            nl, nc = max(3, int(L_ / tuile)), max(4, int(w / tuile)); 
            for i in range(nl):
                t = (i + .5) / nl
                for j in range(nc): box((-w / 2 + (j + .5) * w / nc + (.25 * w / nc if i % 2 else 0), sg * (d / 2) * (1 - t), h * t + .01), (w / nc * .94, L_ / nl * 1.25, .022), M[rd.randrange(4)], .005, (sg * -(an - 4) if sg > 0 else an - 4, 0, 0))
        me = bpy.data.meshes.new("t"); me.from_pydata([(-w / 2 + .04, -d / 2 + .06, 0), (w / 2 - .04, -d / 2 + .06, 0), (w / 2 - .04, d / 2 - .06, 0), (-w / 2 + .04, d / 2 - .06, 0), (-w / 2 + .04, 0, h - .03), (w / 2 - .04, 0, h - .03)], [], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (0, 3, 2, 1)]); o = link(bpy.data.objects.new("t", me)); fin(o, mat((.60, .53, .40), .85, bump=.3), 0, False)
        for j in range(max(4, int(w / .2))): cyl((-w / 2 + (j + .5) * w / max(4, int(w / .2)) - .1, 0, h + .015), .045, .2, M[1], rot=(0, 90, 0), seg=12)
    e = groupe(f); e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(az)); return e
def pierres(pts, m2, w=.3, h=.10, rd=random.Random(3), cols=((.36, .33, .28), (.30, .28, .25), (.42, .38, .31))):
    M = [mat(c, .85, bump=.6, bscale=9) for c in cols]
    for x, y, sx, sy in pts: box((x, y, -.06 + rd.uniform(-.006, .006)), (sx, sy, h), M[rd.randrange(len(M))], .022, (rd.uniform(-.6, .6), rd.uniform(-.6, .6), rd.uniform(-.8, .8)))
def eau(cx, cy, sx, sy, z, c=(.010, .055, .050), ride=.35, ech=5):
    m = mat(c, .05, bump=ride, bscale=ech, coat=1); box((cx, cy, z - .05), (sx, sy, .05), m, .001)

@room()
def ecluse():
    X0, X1 = .02, 1.22; D = -1.55; te = mat((.085, .125, .035), .95, bump=.8, bscale=11, col2=(.12, .10, .045), pat='bruit', scale=1.6); st = mat((.27, .245, .20), .85, bump=.7, bscale=7, col2=(.17, .16, .13), pat='bruit', scale=2.2); wd = mat((.045, .075, .06), .55, bump=.3)
    for a, b in ((-15, X0), (X1, 15)): box(((a + b) / 2, 0, D), (b - a, 60, -D - .02), te, .02)
    for sg, x in ((-1, X0), (1, X1)):
        pierres([(x + sg * .19, -12 + j * .52, .38, .50) for j in range(48)], st); [box((x + sg * .02, -6 + j * .62 + (.3 if k % 2 else 0), D + .1 + k * .29), (.05, .60, .27), mat([(.23, .21, .17), (.18, .17, .14), (.13, .15, .11)][min(2, (j * 7 + k * 5) % 3)], .85, bump=.6, bscale=9), .015) for j in range(16) for k in range(5)]
        [box((x + sg * .035, -.9, -1.1 + k * .16), (.03, .26, .03), fer(), .008) for k in range(7)] if sg > 0 else None
    eau((X0 + X1) / 2, -4, X1 - X0, 11.3, -.93); eau((X0 + X1) / 2, 8, X1 - X0, 13, -.40)
    for sx in (-1, 1): box(((X0 + X1) / 2 + sx * .31, 1.62, D + .1), (.62, .15, 1.62), wd, .02, (0, 0, sx * 8)); [box(((X0 + X1) / 2 + sx * .31, 1.53, D + .3 + k * .32), (.58, .06, .08), mat((.09, .13, .11), .5), .01, (0, 0, sx * 8)) for k in range(4)]; box(((X0 + X1) / 2 + sx * 1.0, 1.75, .10), (1.35, .14, .14), white(), .03, (0, 0, sx * 8)); tube([((X0 + X1) / 2 + sx * .35, 1.60, .05), ((X0 + X1) / 2 + sx * .35, 1.60, .55)], .018, fer(), False)
    [box((X0 - .08 + .19 * i, 1.78, .15), (.17, .44, .045), oak((.26, .16, .08)), .008) for i in range(8)]; [tube([(X0 - .1, 1.98, .15), (X0 - .1, 1.98, .62), (X1 + .1, 1.98, .62), (X1 + .1, 1.98, .15)], .018, white(), False)]
    # maison éclusière
    hx, hy = -1.80, 2.0; hm = mat((.62, .54, .38), .88, bump=.6, bscale=7, col2=(.52, .44, .30), pat='bruit', scale=1.8); box((hx, hy + .1, 0), (1.55, 1.0, 2.0), hm, .02); toit(hx, hy + .1, 1.98, 1.95, 1.45, .66, (.38, .115, .05), tuile=.12); box((-2.15, 2.25, 2.3), (.24, .24, .62), mat((.36, .15, .08), .85, bump=.5), .02); box((-2.15, 2.25, 2.90), (.30, .30, .05), st, .01); [cyl((-2.15 + d, 2.25, 2.95), .045, .12, mat((.38, .14, .07))) for d in (-.06, .06)]
    dm = mat((.05, .17, .17), .45, bump=.15, coat=.2); box((hx, hy - .42, 0), (.60, .06, 1.66), dm, .012); [box((hx - .2 + .133 * i, hy - .455, .06), (.008, .012, 1.55), mat((.01, .04, .04)), .001) for i in range(4)]; [box((hx + d, hy - .43, 0), (.09, .09, 1.74), white(), .012) for d in (-.35, .35)]; box((hx, hy - .43, 1.70), (.84, .12, .11), white(), .014); ball((hx + .20, hy - .48, .8), .032, laiton()); box((hx, hy - .62, -.02), (.8, .36, .09), st, .02)
    for i in range(6): box((hx + .782, 1.76, .28 + i * .26), (.012, .24 if i in (2, 3) else .12, .024), mat((.08, .04, .03)), .002)
    box((hx + .78, 2.25, .85), (.03, .44, .60), mat((.10, .18, .22), .06, coat=1), .006); box((hx + .795, 2.25, .85), (.02, .03, .60), white(), .003); box((hx + .795, 2.25, 1.13), (.02, .44, .03), white(), .003); [box((hx + .81, 2.25 + d * .33, .82), (.04, .20, .66), dm, .01) for d in (-1, 1)]; box((hx + .84, 2.25, .76), (.12, .56, .10), mat((.32, .14, .07), .8), .012); feuillage([(hx + .86, 2.05 + .1 * i, .92, .09) for i in range(5)], 9000, .02, ((.06, .14, .03), (.55, .05, .05)), 4); text("14", (hx + .60, hy - .42, 1.45), .20, mat((.06, .10, .18)), (90, 0, 0))
    feuillage([(hx - .55 + .02 * i, hy - .48, .15 + i * .16, .16) for i in range(11)] + [(hx - .4 + .1 * i, hy - .50, 1.86, .12) for i in range(7)], 5200, .028, ((.05, .12, .03), (.09, .18, .04), (.62, .28, .32)), 6)
    # cloche
    p = wal(); box((-.98, -1.95, -.02), (.15, .15, 2.5), p, .02); box((-.62, -1.93, 2.34), (.92, .12, .12), p, .02); tube([(-.96, -1.95, 1.90), (-.58, -1.93, 2.34)], .045, p, False); bz = mat((.62, .36, .10), .24, metal=1, bump=.08)
    lathe((-.55, -1.92, 1.86), [(.24, 0), (.245, .015), (.205, .05), (.15, .20), (.13, .32), (.06, .39), (.001, .40)], bz); ball((-.55, -1.92, 1.88), .055, fer()); tube([(-.55, -1.92, 1.88), (-.535, -1.9, 1.5), (-.55, -1.9, 1.12)], .020, mat((.55, .45, .28), .95, bump=.8, bscale=60)); ball((-.55, -1.9, 1.1), .05, mat((.48, .05, .04), .7)); toit(-.62, -1.93, 2.46, 1.05, .42, .16, (.16, .10, .06), tuile=.10)
    # jardin, linge, barque, clôture
    for i in range(3): box((-3.6, 1.2 - i * .55, -.01), (1.3, .34, .06), mat((.10, .055, .03), .95, bump=.9), .03); feuillage([(-4.1 + .22 * k, 1.2 - i * .55, .12, .11) for k in range(6)], 9000, .03, VERT, i)
    ln = mat((.30, .19, .10), .8); [tube([(x, y, 0), (x, y, 1.35)], .03, ln, False) for x, y in ((-3.3, -1.2), (-2.2, -3.4))]; tube([(-3.3, -1.2, 1.32), (-2.75, -2.3, 1.22), (-2.2, -3.4, 1.32)], .006, mat((.5, .45, .35)))
    for i, c in enumerate(((.66, .63, .55), (.10, .20, .42), (.66, .63, .55), (.45, .08, .06))): 
        t = .16 + i * .21; x, y = -3.3 + 1.1 * t, -1.2 - 2.2 * t; o = groupe(lambda: blob_([box((0, 0, -.52), (.36, .012, .52), tissu(c), .003)], tissu(c), .014, 2, .05, .16)); o.location = (x, y, 1.25); o.rotation_euler = (0, 0, math.radians(-63.4))
    [box((3.0, -5.6 + i * .30, 0), (.05, .07, .55), white(), .012) for i in range(34)]; [box((3.04, 0, z), (.03, 11, .05), white(), .006) for z in (.18, .40)]
    [feuillage([(1.62 + .1 * (i % 3), 2.3 + .28 * i, .18, .15)], 4000, .05, ((.09, .18, .04), (.20, .24, .07)), i) for i in range(8)]
    def sol(x, y): return None if X0 - .40 < x < X1 + .40 or (hx - .85 < x < hx + .9 and hy - .8 < y < hy + .7) or (-4.3 < x < -2.9 and -.1 < y < 1.5) or (abs(x + 1.35 - .25 * math.sin(y)) < .28 and y < 1.5) or abs((x + y) * R2) > 3.7 or (y - x) * R2 * .5 < -5.6 else -.025
    herbe(sol, 190000, .10, x=(-9, 9), y=(-9, 12)); rd = random.Random(6)
    for c in ((.70, .66, .56), (.66, .46, .06), (.60, .12, .16), (.30, .22, .55)):
        for i in range(46):
            x, y = rd.uniform(-5, 5), rd.uniform(-5, 6)
            if sol(x, y) is not None: ball((x, y, .07 + rd.random() * .04), .024, mat(c, .6), (1, 1, .6), seg=8)
    [arbre(-.62 - .2 * (i % 2), 4.0 + i * 1.35, 3.6, VERT, .55, peuplier=True, seed=i) for i in range(6)]; [arbre(2.0 + .2 * (i % 2), 3.6 + i * 1.4, 3.4, VERT, .5, peuplier=True, seed=i + 9) for i in range(6)]; arbre(-4.3, 2.8, 2.5, VERT, .95, seed=3); arbre(-3.4, 4.8, 2.7, VERT, 1.0, seed=5); arbre(4.0, 1.7, 2.3, VERT, .9, seed=8); arbre(3.9, -3.3, 1.5, FLEUR, .55, seed=2)
    [box((-7 + i * .9, 8.6 + i * .35, -.02), (.5, 5, .05), mat((.42, .32, .10), .95, bump=.9), .02) for i in range(7)]
@room()
def bal():
    box((0, 0, -.30), (30, 30, .24), mat((.030, .055, .030), .95, bump=.8, bscale=11), .02); planches(-2.55, 2.55, -2.55, 2.15, [(.30, .17, .09), (.25, .14, .075), (.34, .20, .11)], .24); box((0, -2.58, -.24), (5.2, .08, .24), wal(), .01); box((2.58, -.2, -.24), (.08, 4.8, .24), wal(), .01)
    eau(0, 5.2, 30, 5.6, -.05, (.008, .018, .050), .5, 4)
    # estrade, rideau rayé, accordéon
    box((-1.75, 1.35, 0), (1.45, 1.35, .30), wal(), .02); rn = tissu((.045, .075, .24), (.62, .58, .48), 'raie', 5); [cyl((-2.42 + i * .092, 1.98, .30), .052, 1.45, tissu((.045, .075, .24)) if i % 2 else tissu((.60, .56, .46)), bev=.01, seg=14) for i in range(16)]; box((-1.75, 1.98, 1.74), (1.62, .12, .10), wal(), .02)
    chaise(-1.75, 1.45, 30, oak()); ac = mat((.36, .02, .03), .18, coat=1, bump=.03); a = groupe(lambda: [box((d * .19, 0, 0), (.12, .20, .36), ac, .03) for d in (-1, 1)] + [box((-.115 + i * .023, 0, .02), (.014, .18, .32), mat((.62, .58, .48) if i % 2 else (.05, .03, .03)), .003) for i in range(11)] + [box((.26, -.02 + .0 * i, .04 + i * .036), (.03, .08, .026), white(), .004) for i in range(8)]); a.location = (-1.75, 1.40, .80); a.rotation_euler = (0, 0, .5)
    a.location.z = .82; [lathe((-1.30, 1.05, .30), [(.10, 0), (.012, .02), (.012, .75), (.03, .76)], fer(), 16), ball((-1.30, 1.05, 1.10), .05, fer())]
    # péniche illuminée
    hu = mat((.025, .075, .065), .4, coat=.4); blob_([box((2.2, 3.2, -.15), (4.6, .85, .50), hu, .1), ball((-.05, 3.2, .1), .42, hu, (1.4, 1, .6))], hu, .03, 4); box((2.2, 3.2, .36), (4.6, .92, .05), mat((.50, .36, .12), .4), .015); box((3.2, 3.2, .40), (1.5, .62, .50), white(), .04); box((3.2, 3.2, .90), (1.65, .74, .05), mat((.40, .05, .04), .5), .02)
    for i in range(3): box((2.72 + i * .46, 2.88, .54), (.26, .02, .22), mat((1, .62, .26), 1, emit=5, bump=0), .004); point((2.72 + i * .46, 2.6, .6), (1, .58, .26), 5)
    tube([(.45, 3.2, .3), (.45, 3.2, 2.2)], .03, wal(), False); tube([(.45, 3.2, 2.15), (3.9, 3.2, .95)], .006, fer()); [ball((.45 + 3.45 * t, 3.2, 2.15 - 1.2 * t - .25 * math.sin(3.14 * t)), .035, mat((1, .72, .36), 1, emit=9, bump=0), seg=10) for t in [i / 12 for i in range(1, 12)]]; panel([(.45, 3.2, 2.2), (.45, 3.2, 1.95), (.95, 3.15, 2.05)], tissu((.5, .05, .04)), .01)
    # la guirlande : la frontière entre les deux soirs
    for x, y in ((-2.35, 2.35), (2.35, -2.35)): tube([(x, y, -.2), (x, y, 3.0)], .045, wal(), False); ball((x, y, 3.03), .075, laiton())
    P = [(-2.35 + 4.7 * t, 2.35 - 4.7 * t, 3.0 - .95 * 4 * t * (1 - t)) for t in [i / 12 for i in range(13)]]; tube(P, .010, fer()); C = [(1, .26, .06), (1, .56, .12), (.80, .10, .12), (.16, .50, .28), (1, .36, .44)]
    def lampion(p, c, k=1):
        x, y, z = p; m = mat(c, .9, emit=1.5, bump=0); lathe((x, y, z - .38 * k), [(.05 * k, 0), (.13 * k, .05 * k), (.165 * k, .15 * k), (.165 * k, .19 * k), (.13 * k, .29 * k), (.05 * k, .34 * k)], m, 24); [torus((x, y, z - .38 * k + q * k), rr * k, .005, fer()) for q, rr in ((.0, .05), (.09, .15), (.17, .168), (.25, .15), (.34, .05))]; point((x, y, z - .5 * k), c, 11 * k)
    [lampion(P[i], C[i % 5]) for i in range(1, 12)]
    for a0, b0, n in (((-2.35, 2.35, 3.0), (-4.6, -1.2, 2.7), 6), ((2.35, -2.35, 3.0), (-1.6, -5.0, 2.3), 6), ((-2.35, 2.35, 3.0), (3.6, 2.1, 3.1), 9)):
        a0, b0 = Vector(a0), Vector(b0); q = [a0.lerp(b0, i / n) - Vector((0, 0, .55 * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; tube(q, .008, fer()); [lampion(q[i], C[(i * 2) % 5], .72) for i in range(1, n)]
    # tables, bancs, verres au bord de la piste
    def tablee(x, y, a):
        def f():
            box((0, 0, .52), (1.3, .55, .04), oak((.30, .17, .08)), .01); [box((d * .5, 0, 0), (.06, .45, .52), oak((.24, .13, .06)), .01) for d in (-1, 1)]; [box((0, s_ * .52, .28), (1.3, .22, .04), oak((.26, .15, .07)), .01) for s_ in (-1, 1)]; [box((d * .5, s_ * .52, 0), (.05, .18, .28), oak((.22, .12, .05)), .01) for d in (-1, 1) for s_ in (-1, 1)]
            blob_([box((0, 0, .56), (1.34, .59, .012), tissu((.62, .58, .48), (.40, .05, .04), 'vichy', 8), .004)], tissu((.62, .58, .48), (.40, .05, .04), 'vichy', 8), .012, 1); [cyl((-.4 + .27 * i, .1 * (-1) ** i, .57), .035, .13, mat((.75, .55, .16) if i % 2 else (.42, .03, .05), .05, alpha=.75, bump=0, coat=1), seg=18) for i in range(4)]; cyl((.45, -.1, .57), .045, .22, mat((.03, .12, .05), .08, alpha=.8, bump=0, coat=1)); ball((0, .05, .60), .05, mat((1, .7, .35), 1, emit=6, bump=0))
        e = groupe(f); e.location = (x, y, -.06); e.rotation_euler = (0, 0, math.radians(a)); point((x, y, .85), (1, .6, .28), 6)
    tablee(-3.3, .1, 78); tablee(-3.0, -2.3, 60); tablee(3.6, .8, 10); tablee(.9, -3.7, 20); tablee(3.4, -1.6, 70)
    [arbre(-4.2 + i * 1.5, 7.6 + .5 * (i % 3), 2.8, SOMBRE, .95, seed=i, n=900) for i in range(9)]; [arbre(-4.4 - .3 * i, 2.6 + 1.1 * i, 3.0, SOMBRE, .95, seed=20 + i, n=1100) for i in range(3)]; arbre(5.0, 2.4, 2.6, SOMBRE, .9, seed=31, n=1100)
    herbe(lambda x, y: None if (-2.7 < x < 2.7 and -2.7 < y < 2.3) or y > 2.35 or abs((x + y) * R2) > 3.9 or (y - x) * R2 * .5 < -4 else -.06, 90000, .10, ((.03, .07, .03), (.05, .10, .04), (.08, .12, .05)))
@room()
def noel():
    X = 6; planches(-X, X, -7, 2.1, WAL, .34); wm = mat((.21, .020, .032), .85, col2=(.27, .035, .045), pat='raie', scale=1.1, bump=.12); box((0, 2.12, 0), (X * 2, .2, 9), wm, .005); lb = mat((.30, .17, .085), .45, bump=.14, col2=(.20, .10, .05), pat='bois', coat=.2)
    box((0, 1.99, 0), (X * 2, .06, .95), lb, .006); box((0, 1.96, .95), (X * 2, .10, .06), lb, .015); [box((-5.6 + i * .56, 1.95, .16), (.44, .03, .68), lb, .02) for i in range(21)]; box((0, 1.96, 0), (X * 2, .09, .14), lb, .012)
    # miroir au mur : cadre doré, une salle sombre dedans
    g = mat((.62, .36, .08), .26, metal=1, bump=.35, bscale=16); zc = lambda s_: (s_ - 1.9 * .5) / .8660254; z0, z1 = zc(3.0 - 0) , zc(3.0 + 2.12); 
    box((0, 1.985, z0), (6.1, .02, z1 - z0), mat((.050, .014, .017), .5, bump=0, col2=(.075, .02, .024), pat='raie', scale=1.1), .001)
    def cadre_():
        for z in (z0 - .02, z1 - .14): box((0, 1.93, z), (6.5, .12, .17), g, .05); box((0, 1.90, z + .05), (6.4, .10, .07), g, .03)
        for x in (-3.17, 3.17): box((x, 1.93, z0), (.17, .12, z1 - z0), g, .05)
        for x in (-3.17, 3.17):
            for z in (z0 + .05, z1 - .06): ball((x, 1.88, z), .15, g, (1, .6, 1)); [ball((x + .16 * math.cos(q), 1.87, z + .16 * math.sin(q)), .06, g, (1, .6, 1), seg=12) for q in [k * .9 for k in range(7)]]
        ball((0, 1.88, z1), .24, g, (1.9, .5, .7)); [ball((d * (.40 + .24 * k), 1.89, z1 - .01), .13 - .02 * k, g, (1.4, .5, .7), (0, d * 14, 0), seg=16) for d in (-1, 1) for k in range(4)]
    occ('cadre', -9, cadre_)
    # table dressée
    cl = mat((.70, .66, .57), .85, bump=.22, bscale=9); m = wal()
    def tab():
        box((0, .1, .86), (6.75, .95, .08), m, .02); [lathe((x, y, 0), [(.05, 0), (.07, .1), (.045, .25), (.075, .5), (.05, .86)], m, 20) for x in (-3.1, 3.1) for y in (-.22, .42)]
        n, k = 240, 10; V, F = [], []; wv = lambda i: math.sin(i * .42 + 1.1 * math.sin(i * .11))
        for j in range(k + 1):
            f = j / k
            for i in range(n + 1): V.append((-3.42 + 6.84 * i / n, -.405 - .02 - .045 * f * wv(i) - .03 * f, .955 - .50 * f + .008 * f * wv(i * 1.7)))
        for j in range(k):
            for i in range(n): a = j * (n + 1) + i; F.append((a, a + n + 1, a + n + 2, a + 1))
        me = bpy.data.meshes.new("n"); me.from_pydata(V, [], F); fin(link(bpy.data.objects.new("n", me)), cl); box((0, .08, .945), (6.84, 1.02, .015), cl, .006); [box((-3.35 + .09 * i, -.468 - .045 * wv(int(i * .09 / 6.84 * 240)), .487), (.045, .006, .045), mat((.42, .03, .035)), .001, (0, 45, 0)) for i in range(75)]
        ct = tissu((.36, .02, .03), sheen=.7); box((0, .10, .962), (6.6, .26, .006), ct, .002)
        for i in range(6):
            x = -3 + i * 1.2; lathe((x, -.13, .965), [(.12, 0), (.22, .018), (.225, .028), (.14, .012), (.001, .012)], mat((.66, .67, .66), .1, coat=1, bump=0), 40); torus((x, -.13, .988), .195, .004, laiton()); blob_([box((x, -.13, .985), (.15, .15, .02), tissu((.60, .56, .48)), .008, (0, 0, 45)), ball((x, -.13, 1.03), .045, tissu((.60, .56, .48)), (1, 1, 1.3))], tissu((.60, .56, .48)), .01, 2)
            ar = mat((.72, .70, .66), .16, metal=1, bump=0); [tube([(x + d, -.24, .972), (x + d, -.02, .972)], .008, ar, False) for d in (.28, .32, -.28)]; lathe((x + .26, .30, .965), [(.055, 0), (.05, .006), (.008, .02), (.008, .11), (.05, .16), (.058, .24)], mat((.9, .95, 1), .03, alpha=.28, coat=1, bump=0), 24); cyl((x + .26, .30, 1.10), .045, .06, mat((.25, .01, .02), .05, coat=1, bump=0), seg=20)
    occ('table', -.10, tab)
    def dessus():
        for x in (-2.4, -1.2, 1.2, 2.4): lathe((x, .22, .965), [(.09, 0), (.095, .015), (.03, .03), (.02, .10), (.045, .13), (.045, .15)], laiton(), 24); cyl((x, .22, 1.10), .028, .30, mat((.62, .56, .42), .5)); ball((x, .22, 1.455), .026, mat((1, .56, .18), 1, emit=34, bump=0), (1, 1, 2.0)); point((x, .16, 1.55), (1, .55, .22), 11, .05)
        bu = mat((.13, .05, .02), .75, bump=.9, bscale=30); lathe((-.42, .16, .985), [(.34, 0), (.34, .012), (.001, .012)], mat((.6, .6, .58), .1, coat=1), 40, sc=(1.7, .55, 1)) if 0 else box((0, .14, .966), (1.0, .32, .02), mat((.55, .50, .40), .3, coat=.6), .01); tube([(-.40, .14, 1.08), (.40, .14, 1.08)], .10, bu); [torus((d * .405, .14, 1.08), .05, .02, mat((.45, .30, .15), .6), (0, 90, 0)) for d in (-1, 1)]; [ball((d, .10, 1.19), .028, mat((.45, .02, .03), .15, coat=1), seg=10) for d in (-.22, -.16, .05, .11, .3)]; [feuille((d, .10, 1.18), (q, -.4, .3), .12, mat((.03, .12, .04), .3, coat=.5)) for d, q in ((-.2, 1), (-.2, -1), (.08, 1), (.08, -1), (.3, 1))]
        feuillage([(-2.95 + i * .2, .24, .99, .07) for i in range(31) if abs(-2.95 + i * .2) > .55], 14000, .022, SOMBRE, 3); [ball((-2.9 + i * .37, .20, 1.02), .03, mat((.50, .02, .03), .12, coat=1), seg=10) for i in range(17) if abs(-2.9 + i * .37) > .55]
    occ('table', -.10, dessus)
    ta = tissu((.24, .02, .03), sheen=.7); [chaise(-3 + i * 1.2, .72, 0, m, ta) for i in range(6)]
    # sapin, porte de la cuisine, guirlandes
    T = (3.05, 1.35)
    porte_ = mat((.42, .34, .24), .5, bump=.12); e = groupe(lambda: [box((0, 0, 0), (.95, .08, 1.95), porte_, .02)] + [box((0, -.05, z), (.68, .03, h), porte_, .02) for z, h in ((.15, .75), (1.05, .75))] + [box((d * .53, -.03, 0), (.12, .10, 2.05), porte_, .015) for d in (-1, 1)] + [ball((.36, -.10, .95), .04, laiton())]); e.location = (-4.2, 1.94, 0)
    tube([(*T, 0), (*T, .5)], .07, wal(), False); lathe((*T, 0), [(.20, 0), (.24, .22), (.20, .24)], tissu((.42, .03, .03))); rd = random.Random(3); CT = [(T[0], T[1], .45 + k * .30, .62 - k * .10) for k in range(6)]
    [lathe((x, y, z - .10), [(r * .92, 0), (r * .35, .36), (.001, .44)], mat((.012, .045, .022), .95, bump=.9), 20) for x, y, z, r in CT]; V, F = [], []
    for x, y, z, r in CT:
        for i in range(int(3400 * r)): q = rd.uniform(0, 6.28); t = rd.random() ** .6; R_ = r * t; p = Vector((x + R_ * math.cos(q), y + R_ * math.sin(q), z + .30 * (1 - t) - .10)); d = Vector((math.cos(q), math.sin(q), -.25 + rd.gauss(0, .5))).normalized() * .085; n = Vector((-math.sin(q), math.cos(q), rd.random())) * .006; j = len(V); V += [tuple(p - n), tuple(p + n), tuple(p + d)]; F.append((j, j + 1, j + 2))
    me = bpy.data.meshes.new("s"); me.from_pydata(V, [], F); link(bpy.data.objects.new("s", me)).data.materials.append(feuil((.025, .085, .035)))
    for x, y, z, r in CT:
        for k in range(7): q = k * .9 + z * 7; ball((x + r * .92 * math.cos(q), y + r * .92 * math.sin(q), z - .08), .045, mat(rd.choice([(.62, .36, .08), (.46, .02, .03), (.60, .60, .62), (.05, .14, .30)]), .10, coat=1, bump=0, metal=.4), seg=14); q += .45; ball((x + r * .86 * math.cos(q), y + r * .86 * math.sin(q), z + .02), .018, mat((1, .66, .28), 1, emit=22, bump=0), seg=8)
    ball((*T, 2.25), .075, mat((1, .62, .18), .3, emit=4, bump=0)); point((T[0] - .5, T[1] - .9, 1.2), (1, .60, .28), 14)
    [(box((x, y, 0), (w, w * .8, h), mat(c, .5), .01, (0, 0, a)), box((x, y, 0), (.05, w * .82, h + .006), mat((.6, .5, .3), .3), .002, (0, 0, a))) for x, y, w, h, c, a in ((2.55, .95, .34, .22, (.42, .03, .03), 20), (2.95, .75, .28, .30, (.05, .12, .22), -12), (3.35, .85, .3, .16, (.50, .42, .26), 30))]
    [feuillage([(-3.15 + i * .21, 1.90, 5.35 - 1.1 * .0 + .10 * math.sin(i * .8), .10)], 9000, .03, SOMBRE, i) for i in range(0)]
@room()
def atelier():
    planches(cols=[(.30, .16, .075), (.26, .135, .06), (.34, .19, .09)]); wm = mat((.52, .27, .23), .88, col2=(.60, .37, .31), pat='pois', scale=5.5, bump=.12); lam = mat((.50, .42, .33), .5, bump=.12)
    mur('g', [(-.55, 1.0, 1.1, 1.35)], wm, lam, .82, None, lam); mur('d', [], wm, lam, .82, None, lam); fenetre('g', -.55, 1.0, 1.1, 1.35, white(), (.10, .17, .42), 1.2, tissu((.50, .44, .36)))
    # lit de fer, édredon
    q1 = tissu((.42, .15, .13), (.62, .52, .42), 'vichy', 4.5, bump=.6, sheen=.6); w = tissu((.66, .62, .54), bump=.4); lt = laiton()
    box((-1.55, 1.70, .20), (1.15, 1.55, .12), wal(), .02); blob_([box((-1.55, 1.70, .32), (1.12, 1.52, .20), w, .07)], w, .018, 4); blob_([box((-1.55, 1.42, .46), (1.18, 1.02, .16), q1, .07), ball((-1.55, 1.42, .56), .46, q1, (1.0, .95, .22)), box((-.99, 1.42, .22), (.07, 1.0, .34), q1, .03), box((-1.55, .90, .22), (1.18, .07, .34), q1, .03)], q1, .018, 7, .05, .22); blob_([ball((-1.82, 2.20, .62), .26, w, (1.0, .72, .42), (18, 0, 6)), ball((-1.30, 2.20, .62), .26, w, (1.0, .72, .42), (18, 0, -6))], w, .014, 4, .02, .1)
    for y, h in ((2.50, 1.25), (.90, .72)): [tube([(-1.55 + d * .58, y, 0), (-1.55 + d * .58, y, h - .12)], .028, lt, False) for d in (-1, 1)]; tube([(-2.13, y, h - .12), (-1.9, y, h), (-1.2, y, h), (-.97, y, h - .12)], .028, lt); [tube([(-2.0 + i * .18, y, .3), (-2.0 + i * .18, y, h - .03)], .011, lt, False) for i in range(6)]; [ball((-1.55 + d * .58, y, h - .08), .045, lt) for d in (-1, 1)]
    # paravent
    pv = tissu((.10, .20, .19), (.50, .44, .32), 'pois', 6)
    for x, y, r_ in ((-.66, 1.98, 74), (-.56, 1.42, 100), (-.62, .90, 80)): box((x, y, .06), (.54, .035, 1.55), pv, .008, (0, 0, r_)); a = math.radians(r_); [tube([(x + d * .28 * math.cos(a), y + d * .28 * math.sin(a), 0), (x + d * .28 * math.cos(a), y + d * .28 * math.sin(a), 1.70)], .022, wal(), False) for d in (-1, 1)]; [box((x, y, z), (.56, .045, .05), wal(), .01, (0, 0, r_)) for z in (.05, 1.60)]
    # poêle
    cs = fer(); X, Y_ = 1.95, 2.15; cyl((X, Y_, .14), .34, .05, cs); lathe((X, Y_, .18), [(.30, 0), (.34, .06), (.30, .14), (.31, .60), (.35, .68), (.36, .74), (.20, .78), (.001, .78)], cs, 40); [torus((X, Y_, z), .325, .012, cs) for z in (.34, .78)]; tube([(X, Y_ + .08, .95), (X, Y_ + .08, 6)], .075, cs, False); torus((X, Y_ + .08, 1.6), .08, .015, cs); box((X - .13, Y_ - .305, .38), (.28, .05, .30), cs, .02, (0, 0, -23)); box((X - .14, Y_ - .335, .43), (.20, .02, .19), mat((1, .30, .05), 1, emit=9, bump=0), .008, (0, 0, -23)); [box((X - .21 + .045 * i, Y_ - .345 - .019 * i + .03, .43), (.01, .02, .19), cs, .002, (0, 0, -23)) for i in range(4)]; [tube([(X + .24 * math.cos(q), Y_ + .24 * math.sin(q), .16), (X + .32 * math.cos(q), Y_ + .32 * math.sin(q), 0)], .025, cs) for q in (.8, 2.4, 3.9, 5.4)]; point((1.62, 1.55, .55), (1, .36, .09), 34, .12); box((X, Y_, -.0), (1.0, .8, .02), mat((.12, .11, .10), .5), .01)
    lathe((X + .02, Y_ - .05, .96), [(.10, 0), (.12, .04), (.10, .14), (.04, .17), (.001, .19)], mat((.10, .22, .33), .2, coat=1), 28); [tube([(2.40, 1.62 + .10 * i, .06 + .07 * (j % 2)), (2.40 - .0, 1.62 + .10 * i + .02, .06)], .05, mat((.20, .11, .055), .9, bump=.7)) for i in range(0) for j in range(2)]; [cyl((2.10 + .11 * (i % 4), 1.30 + .05 * (i // 4), .05 + .095 * (i // 4)), .05, .42, mat((.20, .115, .06), .9, bump=.7), rot=(90, 0, 0), seg=14) for i in range(7)]; tapis(1.40, 1.45, .62, (.34, .09, .06), (.50, .40, .26), (.12, .10, .12))
    # machine à coudre
    o_ = oak((.33, .16, .06)); it = fer()
    def machine():
        box((.1, .1, .84), (1.10, .56, .05), o_, .012); box((.1, .1, .74), (.95, .46, .10), o_, .01)
        for d in (-1, 1): x = .1 + d * .42; [tube([(x, .1 + s_ * .20, .74), (x, .1 + s_ * .06, .42), (x, .1 + s_ * .24, .02)], .022, it) for s_ in (-1, 1)]; torus((x, .1, .42), .10, .014, it, (0, 90, 0)); tube([(x, -.14, .03), (x, .34, .03)], .02, it, False)
        box((.1, .1, .10), (.42, .26, .02), it, .006, (12, 0, 0)); torus((.60, .1, .36), .20, .014, it, (0, 90, 0)); [tube([(.60, .1, .36), (.60, .1 + .20 * math.cos(q), .36 + .20 * math.sin(q))], .007, it, False) for q in range(6)]
    occ('machine', 0, machine)
    def tete_():
        mk = mat((.012, .012, .015), .12, coat=1, bump=0); blob_([box((.14, .16, .90), (.60, .22, .05), mk, .02), box((.38, .16, .93), (.14, .15, .30), mk, .05), tube([(.40, .16, 1.17), (.10, .16, 1.20), (-.10, .16, 1.16)], .062, mk), box((-.12, .16, 1.0), (.10, .11, .20), mk, .03)], mk, .011, 4); tube([(-.12, .16, 1.02), (-.12, .16, .92)], .010, laiton(), False); torus((.49, .16, 1.13), .095, .015, laiton(), (0, 90, 0)); [box((.10, .09, 1.19), (.24, .004, .03), laiton(), .001)]; cyl((.22, .16, 1.25), .025, .09, tissu((.42, .05, .05)))
    tete_()
    # fauteuil
    v = tissu((.13, .20, .09), sheen=.8, bump=.4); blob_([box((1.72, -.75, .10), (.86, .84, .34), v, .08), box((2.10, -.75, .20), (.24, .90, .98), v, .09), ball((2.10, -.75, 1.16), .36, v, (.30, 1.1, .45))] + [box((1.70, -.75 + d * .43, .15), (.84, .17, .44), v, .07) for d in (-1, 1)], v, .018, 6, .014, .1); blob_([box((1.66, -.75, .40), (.70, .66, .12), v, .05)], v, .014, 4); [cyl((1.72 + a * .33, -.75 + b * .36, 0), .035, .12, wal()) for a in (-1, 1) for b in (-1, 1)]
    # mannequin, étagère, tissus, lampe
    lathe((2.28, .70, .78), [(.17, 0), (.20, .10), (.145, .32), (.205, .54), (.18, .66), (.06, .74), (.055, .82), (.001, .83)], tissu((.50, .40, .28), bump=.4), sc=(1, .8, 1)); tube([(2.28, .70, .05), (2.28, .70, .8)], .022, wal(), False); [tube([(2.28, .70, .10), (2.28 + .25 * math.cos(q), .70 + .25 * math.sin(q), .02)], .02, wal()) for q in (.5, 2.6, 4.7)]; ball((2.28, .70, 1.62), .035, wal())
    P, D = P_('d'), D_('d'); [box(P(.15, .72, z), D(.28, 1.25, .035), wal(), .008) for z in (1.42, 1.80)]; [box(P(.08, .72 + d * .5, 1.22 + .38 * k), D(.14, .03, .20), wal(), .008) for d in (-1, 1) for k in (0, 1)]
    CO = [(.42, .05, .05), (.07, .14, .32), (.55, .36, .08), (.12, .24, .15), (.36, .16, .30), (.58, .52, .42), (.05, .22, .24)]
    [lathe(P(.15, .20 + i * .155, 1.455), [(.045, 0), (.045, .012), (.026, .02), (.05, .035), (.05, .12), (.026, .135), (.045, .145), (.045, .155)], tissu(CO[i % 7], bump=.5), 20) for i in range(7)]; [cyl(P(.15, .17 + i * .11, 1.885), .055, .30, tissu(CO[(i * 3) % 7], bump=.4), rot=(90, 0, 0) if 0 else (0, 90, 90), seg=18) for i in range(0)]; [box(P(.15, .28 + .30 * i, 1.835 + .065 * j), D(.24, .26, .06), tissu(CO[(i * 2 + j) % 7], bump=.4), .02) for i in range(4) for j in range(3 - i % 2)]
    lathe((-.28, .16, .90), [(.07, 0), (.075, .015), (.02, .04), (.018, .22)], laiton(), 24); lathe((-.28, .16, 1.10), [(.14, 0), (.09, .13), (.085, .13)], mat((.75, .52, .26), .8, emit=1.6), 28); point((-.28, .05, 1.15), (1, .60, .28), 16, .08)
    blob_([box((.0, -.02, .895), (.30, .22, .012), tissu((.62, .52, .30)), .004), box((-.02, -.20, .70), (.26, .015, .20), tissu((.62, .52, .30)), .004)], tissu((.62, .52, .30)), .011, 3, .03, .08); tapis(.10, -1.05, 1, (.12, .10, .15), (.46, .34, .24), (.34, .08, .07), (1.9, 1.1), 45)
    cadre('g', .52, 1.70, .36, .46, (.40, .24, .08), (.42, .36, .26)); cadre('d', -.40, 1.62, .34, .42, (.40, .24, .08), (.30, .32, .30)); [ball((-.35 + i * .27, -.62 - .11 * (i % 2), .03), .05, tissu(CO[i], bump=.9)) for i in range(4)]
    # palier, vu à travers la cloison coupée
    lb = mat((.40, .31, .22), .6, bump=.15, coat=.2); cl = mat((.24, .15, .11), .9, bump=.3); box((3.0, -2.62, 0), (11.4, .12, .34), lb, .012); box((3.0, -2.62, .34), (11.5, .18, .05), lb, .012); [box((x, -2.62, 0), (.17, .20, .62), lb, .02) for x in (-2.5, -.95, 1.15, 2.55)]; [ball((x, -2.62, .68), .09, lb) for x in (-2.5, -.95, 1.15, 2.55)]
    ba = oak((.30, .15, .06)); box((.55, -3.35, .24), (1.1, .34, .05), ba, .012); [box((.55 + d * .42, -3.35, 0), (.06, .28, .24), ba, .01) for d in (-1, 1)]; [box((-1.7, -3.02 - i * .28, -.0), (.95, .30, .30 - i * .10), wal(), .012) for i in range(0)]; [box((-1.28 - i * .30, -3.05, 0), (.30, .80, .10 + i * .14), wal(), .012) for i in range(4)]; tapis(2.05, -3.05, .42, (.30, .07, .06), (.46, .36, .24), (.12, .10, .12)); tapis(.2, -3.02, 1, (.30, .07, .06), (.46, .34, .20), (.10, .12, .16), (6.2, .5), 0)
@room()
def quai():
    pv = lambda c: mat(c, .30, bump=.35, bscale=7, coat=.5); M = [pv(c) for c in ((.17, .175, .18), (.14, .145, .155), (.20, .20, .20), (.12, .125, .14))]; rd = random.Random(3); y = 1.18
    while y > -8:
        x = -7 - rd.random() * .5
        while x < 11:
            w = rd.uniform(.42, .74); xx, yy = x + w / 2, y - .24
            if abs((xx + yy) * R2) < 3.8 and (yy - xx) * R2 * .5 > -5: box((xx, yy, -.06 + rd.uniform(-.004, .004)), (w - .014, .466, .06), M[rd.randrange(4)], .010, (rd.uniform(-.4, .4), rd.uniform(-.4, .4), 0))
            x += w
        y -= .48
    [box((-6 + i * .62, 1.30, -.06), (.60, .24, .07), mat((.40, .39, .36), .6, bump=.3), .015) for i in range(26)]; box((2, 1.10, .001), (18, .07, .006), mat((.60, .50, .14), .6), .001); box((2, 1.42, -.60), (18, .06, .60), mat((.10, .10, .10), .8, bump=.5), .01)
    [cyl((x, y_, -.004 + .001 * i), r_, .006, mat((.05, .06, .075), .02, bump=0, coat=1), seg=40).__setattr__('scale', (1.5, 1, 1)) for i, (x, y_, r_) in enumerate(((.4, -2.2, .34), (-1.4, -2.5, .25), (2.5, -.2, .22), (1.2, -3.2, .40), (-2.6, -1.0, .22), (-.6, .55, .20)))]
    box((2, 5, -.66), (30, 8, .10), mat((.085, .078, .072), .95, bump=1, bscale=16), .01); 
    for y0 in (2.05, 4.1):
        [box((-7 + i * .42, y0, -.58), (.20, 1.35, .08), mat((.075, .05, .035), .9, bump=.5), .015) for i in range(44)]; [box((2, y0 + d * .48, -.50), (18, .06, .10), mat((.38, .36, .35), .22, metal=1), .01) for d in (-1, 1)]
    # voiture de voyageurs
    c = mat((.018, .085, .065), .22, coat=.9, bump=.05); cr = mat((.60, .50, .30), .25, coat=.8, bump=.05); gr = mat((.055, .058, .065), .45, bump=.12, coat=.3); L0, L1 = -4.35, 7.5; lx, cx = L1 - L0, (L0 + L1) / 2
    box((cx, 2.06, -.05), (lx, .98, .56), c, .05); box((cx, 2.06, .51), (lx, .98, .88), cr, .05); blob_([box((cx, 2.06, 1.36), (lx + .1, 1.06, .10), gr, .03), tube([(L0, 2.06, 1.36), (L1, 2.06, 1.36)], .46, gr)], gr, .04, 5); [box((L0 + .6 + i * 1.6, 2.06, 1.76), (.36, .20, .14), gr, .03) for i in range(8)]; [box((cx, 1.565, z), (lx, .02, .022), laiton(), .003) for z in (.51, 1.33)]
    for i in range(13):
        x = L0 + .55 + i * .86
        if i % 5 == 3: box((x, 1.56, .0), (.56, .035, 1.30), c, .02); box((x, 1.54, .72), (.36, .02, .44), mat((1, .60, .26), .3, emit=1.5, bump=0), .02); tube([(x + .22, 1.50, .50), (x + .22, 1.50, .85)], .014, laiton(), False); box((x, 1.40, -.12), (.62, .24, .05), fer(), .01); box((x, 1.36, -.32), (.62, .20, .05), fer(), .01)
        else: box((x, 1.565, .66), (.62, .02, .54), mat((.32, .22, .10), .3, coat=.6), .03); box((x, 1.550, .70), (.53, .02, .46), mat((1, .60, .26), .15, emit=1.15, bump=0), .03); box((x, 1.540, 1.00), (.53, .012, .016), laiton(), .002); [cyl((x + d * .235, 1.535, .71), .035, .44, tissu((.30, .06, .04)), bev=.01, seg=12) for d in (-1, 1)]
    text("PARIS - LE HAVRE", (.35, 1.548, .32), .15, mat((.62, .46, .16), .3), (90, 0, 0)); [cyl((x, 1.66, -.42), .22, .07, fer(), rot=(90, 0, 0)) for x in (-3.4, -2.8, -.6, 0, 2.6, 3.2)]; [point((x, 1.15, .9), (1, .60, .26), 7, .2) for x in (-2.9, -1.2, .5, 2.2, 3.8)]
    # marquise
    it = mat((.025, .065, .075), .35, coat=.5, bump=.1)
    for x in (-2.7, 1.0, 4.7):
        lathe((x, .72, 0), [(.14, 0), (.14, .06), (.09, .12), (.075, .40), (.05, .46), (.045, 2.5), (.08, 2.62), (.10, 2.66)], it, 24); [tube([(x, .72, 2.0), (x + dx * .28, .72 + dy * .28, 2.42), (x + dx * .62, .72 + dy * .62, 2.68)], .020, it) for dx, dy in ((1, 0), (-1, 0), (0, -1), (0, 1))]; [torus((x + dx * .24, .72, 2.56), .085, .010, it, (90, 0, 0)) for dx in (-1, 1)]
    gl = mat((.48, .60, .64), .1, alpha=.22, bump=0, coat=1); [box((-6.0 + i * .74, .72, 2.74), (.70, 1.7, .02), gl, .002) for i in range(18)]; [box((-6.37 + i * .74, .72, 2.72), (.03, 1.75, .06), it, .004) for i in range(19)]; [box((1, .72 + d * .87, 2.68), (15, .05, .12), it, .01) for d in (-1, 1)]; [panel([(-6.3 + i * .22, -.17, 2.68), (-6.08 + i * .22, -.17, 2.68), (-6.19 + i * .22, -.17, 2.54)], it, .01) for i in range(66)]
    tube([(1.0, .72, 2.12), (1.0, .34, 2.12)], .026, it); [tube([(x, .10, 2.7), (x, .10, 2.42)], .012, it, False) or lathe((x, .10, 2.26), [(.16, 0), (.12, .10), (.03, .16)], it, 24) or ball((x, .10, 2.28), .07, mat((1, .66, .32), 1, emit=16, bump=0)) or point((x, .10, 2.15), (1, .62, .30), 26, .1) for x in (-1.0, 2.9)]
    e_ = mat((.018, .05, .17), .3, coat=.8, bump=.04); box((-1.75, -.17, 2.02), (1.7, .05, .36), e_, .02); box((-1.75, -.20, 2.05), (1.62, .01, .30), white(), .01) if 0 else None; text("VAUBRUNE", (-1.75, -.205, 2.20), .25, mat((.72, .69, .60), .4), (90, 0, 0)); [tube([(-1.75 + d, -.17, 2.38), (-1.75 + d, -.17, 2.68)], .010, it, False) for d in (-.7, .7)]
    # banc, chariot, affiches
    b = oak((.24, .12, .055)); [box((-2.35, .02 + .11 * i, .42), (1.3, .095, .035), b, .010) for i in range(4)]; [box((-2.35, .44 + .02 * i, .54 + .13 * i), (1.3, .03, .11), b, .010, (-10, 0, 0)) for i in range(3)]; [tube([(-2.35 + d, 0, 0), (-2.35 + d, .02, .42), (-2.35 + d, .42, .42), (-2.35 + d, .50, .90)], .022, it) or tube([(-2.35 + d, .42, .42), (-2.35 + d, .50, 0)], .022, it) for d in (-.52, .52)]
    box((2.35, .55, .20), (.95, .58, .05), b, .01); [torus((2.35 + a * .34, .55 + s_ * .30, .13), .11, .025, fer(), (90, 0, 0)) for a in (-1, 1) for s_ in (-1, 1)]; tube([(2.82, .33, .22), (2.95, .33, .85), (2.95, .77, .85), (2.82, .77, .22)], .018, it); v_ = lambda x, y, z, w, d, h, c_, a: (box((x, y, z), (w, d, h), mat(c_, .5, coat=.3, bump=.2), .03, (0, 0, a)), [box((x + q * w * .3, y, z - .002), (.03, d + .012, h + .006), mat((.08, .04, .02), .4), .004, (0, 0, a)) for q in (-1, 1)])
    v_(2.35, .55, .25, .72, .46, .28, (.17, .075, .03), 6); v_(2.30, .58, .53, .56, .36, .22, (.10, .13, .07), -8); v_(2.42, .55, .75, .34, .26, .16, (.32, .08, .05), 15); box((1.9, -1.2, .004), (.20, .12, .004), mat((.72, .52, .22)), .001, (0, 0, 20)); lathe((3.0, -1.5, 0), [(.19, 0), (.17, .04), (.20, .55), (.22, .56), (.22, .62), (.001, .60)], it)
    # au-delà : palissade et toits
    [box((-9 + i * .22, 6.0, -.6), (.19, .04, 1.5), mat((.10, .075, .055), .9, bump=.4), .008) for i in range(90)]; [box((-7 + i * 1.9, 8.2 + .5 * (i % 2), -.6), (1.7, 1.4, 1.6 + .5 * (i % 3)), mat([(.20, .17, .14), (.16, .12, .11), (.22, .20, .18)][i % 3], .9, bump=.3), .02) for i in range(9)]; [toit(-7 + i * 1.9, 8.2 + .5 * (i % 2), 1.0 + .5 * (i % 3), 1.9, 1.7, .7, (.10, .10, .13), tuile=.22) for i in range(9)]; [box((-7.3 + i * 1.9 + .5 * k, 7.48 + .5 * (i % 2), .1 + .5 * (i % 3)), (.26, .02, .34), mat((1, .60, .26), 1, emit=1.6 if (i * 3 + k) % 3 else .02, bump=0), .004) for i in range(9) for k in range(2)]
N_ = dict(poste=(-2.6, -1.9), boulangerie=(-2.7, .3), cafe=(-1.6, 2.4), mairie=(-.6, .1), ecole=(.6, 2.5), photo=(1.4, .5), gare=(2.8, 2.2), ecluse=(.4, -2.0), maison=(2.7, -1.6))
E_ = "poste-boulangerie poste-mairie boulangerie-cafe boulangerie-mairie cafe-mairie cafe-ecole mairie-ecole mairie-photo ecole-photo photo-gare photo-ecluse gare-maison ecluse-maison gare-ecluse".split()
@room()
def tournee():
    rd = random.Random(12); P = [tuple(N_[k] for k in e.split('-')) for e in E_]; box((0, 0, -.4), (24, 24, .38), mat((.10, .15, .045), .95, bump=.8, bscale=8, col2=(.15, .17, .05), pat='bruit', scale=.8), .02)
    # rues pavées
    M = [mat(c, .7, bump=.4, bscale=20) for c in ((.46, .37, .25), (.40, .32, .21), (.52, .43, .30), (.36, .29, .20))]
    for a, b in P:
        a, b = Vector((*a, 0)), Vector((*b, 0)); d = (b - a); L_ = d.length; d /= L_; n = Vector((-d.y, d.x, 0)); an = math.degrees(math.atan2(d.y, d.x)); c = (a + b) / 2; box((c.x, c.y, -.03), (L_, .40, .034 + rd.random() * .002), mat((.20, .155, .10), .95, bump=.5), .004, (0, 0, an)); k = int(L_ / .085)
        for i in range(k):
            for j in range(4): p = a + d * ((i + .5 + .5 * (j % 2)) * L_ / k) + n * (-.135 + .09 * j); box((p.x, p.y, -.012), (.076, .080, .022 + rd.random() * .004), M[rd.randrange(4)], .010, (0, 0, an + rd.uniform(-4, 4)))
        for s_ in (-1, 1): box((c.x + n.x * s_ * .215, c.y + n.y * s_ * .215, -.02), (L_, .030, .045), mat((.42, .40, .36), .8, bump=.3), .006, (0, 0, an))
    for x, y in N_.values(): cyl((x, y, -.02), .40, .036, mat((.42, .34, .23), .8, bump=.4, bscale=20)); [box((x + R_ * math.cos(q), y + R_ * math.sin(q), .006), (.07, .06, .018), M[rd.randrange(4)], .008, (0, 0, math.degrees(q))) for R_, kk in ((.10, 6), (.19, 13), (.28, 20), (.36, 26)) for q in [i / kk * 6.283 for i in range(kk)]]
    def maison(x, y, w, d, h, c, rc, volet=(.10, .20, .24), face=None, th=.42, chem=True, vit=False):
        m = mat(c, .85, bump=.35, bscale=12); box((x, y, 0), (w, d, h), m, .012); box((x, y, 0), (w + .03, d + .03, .10), mat((.28, .26, .22), .9, bump=.5), .01); toit(x, y, h, w + .16, d + .20, th * d * 1.05, rc, tuile=.062); f = y - d / 2; wh = white()
        if chem: box((x + w * .30, y + .06, h + .02), (.10, .12, th * d + .16), mat((.30, .13, .08), .85, bump=.5), .008); cyl((x + w * .30, y + .06, h + th * d + .18), .025, .06, mat((.34, .14, .08)))
        n = max(2, int(w / .30)); 
        for i in range(n):
            u = x - w / 2 + (i + .5) * w / n; 
            for z in ([h - .30] + ([h - .62] if h > .8 and not vit else [])):
                if z < .32 and abs(u - x) < .14: continue
                box((u, f - .004, z), (.11, .014, .17), mat((.09, .13, .16) if rd.random() < .6 else (.75, .42, .16), .08, coat=1, bump=0), .003); box((u, f - .012, z), (.008, .012, .17), wh, .001); box((u, f - .012, z + .085), (.11, .012, .008), wh, .001); [box((u + s_ * .088, f - .012, z - .005), (.052, .014, .18), mat(volet, .55), .003) for s_ in (-1, 1)]; box((u, f - .02, z - .022), (.14, .04, .014), wh, .003)
        if not vit: box((x, f - .006, .0), (.15, .02, .32), mat(volet, .45), .004); box((x, f - .012, .32), (.20, .035, .025), wh, .004)
        if face: face(x, f, h)
    RO, AR, TU = (.36, .105, .05), (.085, .10, .14), (.42, .17, .07)
    def boutique(c, nom, store=None):
        def g(x, y, h):
            box((x, y - .015, .0), (.72, .03, .36), mat(c, .4, coat=.4), .006); [box((x + s_ * .22, y - .034, .08), (.24, .012, .22), mat((.75, .46, .20), .1, emit=.35, bump=0), .003) for s_ in (-1, 1)]; box((x, y - .034, .01), (.12, .012, .30), mat((.10, .14, .15), .1, coat=1), .003); box((x, y - .04, .33), (.74, .03, .075), mat(c, .4), .004); text(nom, (x, y - .058, .368), .062, mat((.75, .62, .34), .4), (90, 0, 0), .003)
            if store: [box((x - .32 + i * .08, y - .115, .30), (.08, .17, .012), tissu(store if i % 2 else (.66, .62, .52)), .002, (28, 0, 0)) for i in range(9)]
        return g
    maison(-2.75, -1.35, .98, .50, .82, (.58, .43, .18), AR, (.05, .10, .24), lambda x, y, h: (boutique((.05, .10, .26), "POSTES")(x, y, h), box((x + .42, y - .07, .06), (.10, .08, .20), mat((.70, .46, .03), .3, coat=.5), .012), box((x + .42, y - .07, 0), (.03, .03, .08), fer())))
    maison(-2.95, .92, .86, .50, .86, (.58, .38, .26), RO, (.36, .10, .06), boutique((.36, .06, .04), "PAIN", (.50, .07, .05))); maison(-1.95, 2.98, 1.0, .52, .88, (.36, .46, .40), AR, (.60, .57, .48), boutique((.05, .17, .12), "CAFE", (.08, .24, .17)))
    [(cyl((-1.18 + i * .24, 2.86 - .10 * (i % 2), .16), .065, .012, mat((.52, .50, .44), .3), seg=20), tube([(-1.18 + i * .24, 2.86 - .10 * (i % 2), 0), (-1.18 + i * .24, 2.86 - .10 * (i % 2), .16)], .008, fer(), False)) for i in range(3)]
    def mairie_(x, y, h):
        [cyl((x + d, y - .10, .05), .026, .62, white(), seg=14) for d in (-.30, -.10, .10, .30)]; box((x, y - .10, .0), (.78, .20, .05), mat((.40, .38, .34), .8), .008); box((x, y - .10, .67), (.80, .20, .06), white(), .008); tube([(x, y - .16, .74), (x, y - .36, 1.02)], .010, white(), False); [box((x - .05 + .05 * i, y - .30, .86), (.05, .006, .12), mat(c), .001) for i, c in enumerate(((.03, .06, .35), (.68, .66, .60), (.50, .04, .04)))]; text("MAIRIE", (x, y - .215, .70), .055, fer(), (90, 0, 0), .003)
    maison(-.6, .78, 1.15, .60, 1.05, (.58, .54, .44), AR, (.34, .38, .40), mairie_, chem=False); box((-.6, .80, 1.30), (.22, .22, .26), white(), .01); cyl((-.6, .68, 1.44), .075, .02, mat((.70, .67, .58), .4), rot=(90, 0, 0), seg=24); lathe((-.6, .80, 1.56), [(.17, 0), (.10, .10), (.03, .24), (.001, .34)], mat(AR, .5), 4)
    maison(.72, 3.12, 1.45, .52, .80, (.52, .28, .16), RO, (.60, .57, .48), lambda x, y, h: (text("ECOLE", (x, y - .02, .66), .07, white(), (90, 0, 0), .003), [(box((x - .55 + i * .14, y - .24 - .03 * (i % 2), 0), (.018, .018, .13), white(), .002)) for i in range(9)], [(ball((x - .35 + i * .22, y - .13, .085), .030, mat(c), (1, 1, 1.5), seg=10), ball((x - .35 + i * .22, y - .13, .15), .026, mat((.62, .36, .25)), seg=10)) for i, c in enumerate(((.06, .12, .36), (.60, .32, .04), (.42, .05, .05)))]))
    maison(1.58, 1.12, .86, .50, .88, (.34, .34, .42), AR, (.60, .57, .48), boutique((.22, .10, .26), "PHOTO")); maison(-1.55, 1.05, .42, .42, .62, (.60, .50, .34), TU); maison(.45, 1.32, .46, .42, .66, (.56, .44, .34), RO)
    def gare_(x, y, h): boutique((.06, .16, .18), "GARE")(x, y, h); [box((x, y - .15, .42), (1.4, .30, .02), mat((.07, .16, .18), .4, coat=.4), .004)]; [cyl((x + d, y - .28, 0), .014, .42, fer(), seg=10) for d in (-.62, 0, .62)]; cyl((x, y - .02, h - .02), .10, .03, white(), rot=(90, 0, 0))
    maison(2.85, 2.90, 1.35, .55, .95, (.58, .50, .34), RO, (.08, .20, .22), gare_)
    [box((2.0, 3.55 + d * .06, .02), (5.4, .018, .022), mat((.40, .38, .36), .25, metal=1), .002) for d in (-1, 1)]; [box((-.6 + i * .13, 3.55, 0), (.05, .24, .02), mat((.10, .06, .035), .9), .004) for i in range(40)]; tr = mat((.02, .09, .07), .3, coat=.7); [(box((1.0 + i * .74, 3.55, .06), (.70, .20, .26), tr, .02), box((1.0 + i * .74, 3.448, .18), (.60, .01, .08), mat((.80, .52, .24), .2, emit=.5, bump=0), .002), box((1.0 + i * .74, 3.55, .32), (.72, .22, .03), fer(), .01)) for i in range(3)]
    # rivière, écluse, maison d'Henri
    WY = lambda x: -2.98 + .16 * math.sin(x * 1.1 + .6)
    me = bpy.data.meshes.new('riv'); xs = [-6 + i * .1 for i in range(121)]; me.from_pydata([(x, WY(x) + q * .27, -.006) for x in xs for q in (-1, 1)], [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(120)]); fin(link(bpy.data.objects.new('riv', me)), mat((.012, .085, .085), .04, coat=1, bump=.35, bscale=9), 0)
    for i in range(48): x = -6 + i * .25; [ball((x + rd.uniform(-.1, .1), WY(x) + s_ * rd.uniform(.26, .30), -.0), rd.uniform(.03, .055), mat((.30, .28, .24), .9, bump=.4), (1, 1, .6), seg=8) for s_ in (-1, 1)]
    maison(-.25, -2.32, .52, .40, .60, (.60, .53, .38), RO, (.05, .20, .20)); [box((.75 + d * .12, WY(.75), -.02), (.05, .54, .17), mat((.05, .08, .07), .6), .006) for d in (-1, 1)]; box((1.35, WY(1.35), .02), (.40, .15, .07), mat((.16, .05, .03), .5), .03); box((1.42, WY(1.35), .09), (.16, .10, .07), white(), .008)
    maison(2.98, -1.05, 1.0, .55, .98, (.60, .36, .30), AR, (.60, .57, .48), lambda x, y, h: ([box((x - .52 + i * .10, y - .34, 0), (.016, .016, .14), white(), .002) for i in range(11)], box((x, y - .34, .10), (1.05, .010, .014), white(), .001), feuillage([(x - .4 + .1 * i, y - .10, .06, .06) for i in range(9)], 22000, .014, ((.05, .13, .03), (.62, .10, .14)), 3)))
    # église au fond, champs, murets
    maison(-3.0, 4.35, .9, .62, 1.0, (.40, .37, .31), AR, chem=False, vit=True); box((-3.55, 4.35, 0), (.42, .42, 1.7), mat((.38, .35, .29), .9, bump=.5), .012); lathe((-3.55, 4.35, 1.70), [(.31, 0), (.12, .45), (.001, 1.05)], mat(AR, .5), 4)
    for i, (x, y, w, h, c, a) in enumerate(((-1.0, 5.6, 2.2, 1.5, (.42, .31, .08), 8), (1.6, 5.4, 2.4, 1.3, (.17, .22, .05), -4), (4.0, 5.2, 2, 1.6, (.34, .22, .10), 5), (-1.8, -4.6, 2.6, 1.5, (.34, .27, .08), -6), (1.4, -4.7, 2.8, 1.4, (.13, .20, .05), 4), (4.2, -4.2, 2, 1.6, (.38, .28, .09), 12))): [box((x + (k - 5) * w / 11 * math.cos(math.radians(a)), y + (k - 5) * w / 11 * math.sin(math.radians(a)), 0), (w / 11 * .62, h, .05), mat(c, .95, bump=1, bscale=16), .02, (0, 0, a)) for k in range(11)]
    H = []; 
    def libre(x, y, r_):
        for a, b in P:
            t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)))
            if math.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])) < r_: return False
        return all(abs(x - u) > .80 or abs(y - v - .55) > .62 for u, v in N_.values()) and all(math.hypot(x - u, y - v) > .42 + r_ * .4 for u, v in N_.values()) and abs(y - WY(x)) > .36 and not (y > 3.3 and y < 3.8) and all(math.hypot(x - u, y - v) > .45 for u, v in ((-1.55, 1.05), (.45, 1.32), (-.25, -2.32)))
    k = 0; T_ = []
    while k < 700 and len(T_) < 64:
        k += 1; x, y = rd.uniform(-4, 4), rd.uniform(-3.7, 6)
        if libre(x, y, .30) and all(math.hypot(x - a, y - b) > .34 for a, b in T_): T_.append((x, y)); q = rd.random(); r_ = rd.uniform(.15, .25); arbre(x, y, r_ * 2.4, FLEUR if q < .22 else VERT, r_, seed=k, n=11000, t=.017)
    herbe(lambda x, y: -.02 if libre(x, y, .25) else None, 80000, .045, x=(-4, 4), y=(-5, 6), large=.006)
@room()
def panne():
    planches(cols=[(.30, .16, .07), (.25, .13, .06), (.35, .195, .09)]); wm = mat((.24, .27, .15), .88, col2=(.31, .34, .20), pat='raie', scale=1.5, bump=.12); lam = mat((.36, .28, .18), .5, bump=.12); mur('g', [], wm, lam, .95, None, lam); mur('d', [], wm, lam, .95, None, lam)
    vo = mat((.12, .17, .16), .55, bump=.15); P, D = P_('g'), D_('g'); [box(P(.03, -.6 + d * .30, 1.12), D(.05, .58, 1.30), vo, .012) for d in (-1, 1)]; [box(P(.062, -.6 + d * .30, 1.17 + i * .085), D(.02, .46, .05), vo, .006, (0, 0, 0)) for d in (-1, 1) for i in range(14)]; [box(P(.05, -.6 + d * .66, 1.05), D(.08, .10, 1.45), lam, .012) for d in (-1, 1)]; box(P(.05, -.6, 2.45), D(.08, 1.46, .12), lam, .014); rid = tissu((.26, .10, .09), sheen=.7); [voilage(P, -.6 + sg * .68, .35, 2.62, rid, sg, .36) for sg in (-1, 1)]; tube([P(.13, -1.6, 2.64), P(.13, .4, 2.64)], .02, laiton(), False)
    m = wal(); P, D = P_('d'), D_('d')
    # console de lecture
    box((.22, 1.60, .92), (4.4, .66, .06), m, .014); box((.22, 1.60, .80), (4.2, .56, .12), m, .01); [lathe((x, y, 0), [(.04, 0), (.055, .06), (.03, .14), (.055, .42), (.03, .70), (.05, .80)], m, 20) for x in (-1.80, .22, 2.25) for y in (1.36, 1.84)]; box((.22, 1.60, .20), (4.1, .46, .04), m, .01); [box((-1.35 + i * 1.05, 1.285, .815), (.62, .02, .09), m, .01) or ball((-1.35 + i * 1.05, 1.265, .86), .018, laiton()) for i in range(4)]
    na = tissu((.62, .58, .48), bump=.4)
    for i in range(4): x = -1.35 + i * 1.05; lathe((x, 1.58, .983), [(.40, 0), (.40, .004), (.001, .004)], na, 40, sc=(1, .66, 1)); [torus((x + .385 * math.cos(q), 1.58 + .254 * math.sin(q), .985), .022, .006, na) for q in [k / 26 * 6.283 for k in range(26)]]; cadre('d', x, 1.72, .46, .56, (.30, .17, .06), [(.34, .26, .20), (.18, .24, .22), (.40, .31, .16), (.24, .19, .26)][i], lambda P, D, c, z: (ball(P(.03, c, z + .34), .085, mat((.60, .42, .32)), (.8, .2, 1)), ball(P(.028, c, z + .16), .13, mat((.07, .06, .08)), (1.1, .15, .9)), ball(P(.032, c, z + .40), .085, mat((.10, .06, .04)), (.9, .2, .6))))
    livres(lambda a, u, z: (u, 1.60 + a - .16, z), -1.6, 14, .24, .26); livres(lambda a, u, z: (u, 1.60 + a - .16, z), .5, 18, .24, .28, seed=5); [box((1.75, 1.6, .24), (.5, .34, .26), mat((.28, .20, .12), .8, bump=.4), .02)]
    # chaise au tablier
    b = oak((.32, .16, .06)); chaise(1.58, -1.30, 118, b, tissu((.42, .10, .07))); ta = tissu((.64, .60, .52), bump=.4); e = groupe(lambda: [blob_([box((0, .20, .55), (.36, .05, .46), ta, .015), box((0, .28, .60), (.34, .04, .42), ta, .012), ball((0, .24, 1.03), .10, ta, (1.8, .7, .5))], ta, .012, 5, .035, .11), blob_([box((.0, .155, .62), (.22, .03, .18), tissu((.44, .10, .08), (.62, .55, .42), 'vichy', 14), .01)], tissu((.44, .10, .08), (.62, .55, .42), 'vichy', 14), .011, 2)]); e.location = (1.58, -1.30, 0); e.rotation_euler = (0, 0, math.radians(-62))
    # coin lecture : fauteuil d'Hélène, guéridon, chat
    v = tissu((.26, .075, .085), sheen=.9, bump=.4); blob_([box((-1.15, -.55, .10), (.90, .86, .32), v, .08), box((-1.52, -.55, .20), (.24, .92, .98), v, .09), ball((-1.52, -.55, 1.16), .36, v, (.30, 1.15, .45))] + [box((-1.13, -.55 + d * .44, .15), (.86, .17, .44), v, .07) for d in (-1, 1)], v, .018, 6, .014, .1); blob_([box((-1.08, -.55, .38), (.72, .68, .12), v, .05)], v, .014, 4)
    lathe((-1.85, -1.75, 0), [(.20, 0), (.20, .03), (.04, .08), (.035, .48), (.28, .52), (.28, .55)], m, 36); cyl((-1.85, -1.75, .55), .055, .26, mat((.62, .56, .42), .5)); ball((-1.85, -1.75, .86), .022, mat((1, .6, .25), 1, emit=12, bump=0), (1, 1, 1.9)); lathe((-1.72, -1.65, .55), [(.04, 0), (.055, .07), (.05, .07)], mat((.55, .5, .42), .2, coat=1), 20)
    ch = tissu((.10, .085, .08), bump=.9, sheen=.9, fils=80); blob_([ball((.75, -.55, .13), .20, ch, (1.35, 1, .62)), ball((.52, -.66, .17), .105, ch), ball((.46, -.70, .27), .035, ch, (.6, .5, 1.4)), ball((.57, -.72, .27), .035, ch, (.6, .5, 1.4)), tube([(.98, -.50, .08), (.95, -.75, .05), (.70, -.80, .05)], .035, ch)], ch, .012, 4, .01, .04)
    tapis(.15, -.45, 1, (.20, .055, .06), (.46, .34, .20), (.06, .10, .16), (2.6, 1.7), 45); pot(2.25, 2.25, 0, s=1.4); lathe((-2.2, 1.6, 0), [(.16, 0), (.16, .03), (.025, .06), (.022, 1.35)], m, 30); lathe((-2.2, 1.6, 1.32), [(.30, 0), (.19, .32), (.18, .32)], tissu((.52, .36, .18))); po = mat((.16, .12, .09), .5); box(P_('g')(.14, 1.0, 1.45), (.10, .34, .62), wal(), .02); lathe(P_('g')(.20, 1.0, 1.86), [(.10, 0), (.10, .02)], mat((.62, .58, .46), .3), 30, (0, 90, 0))
@room()
def bureau():
    M = [mat(c, .38, col2=tuple(v * .5 for v in c), pat='bois', bump=.12, scale=1.6, coat=.35) for c in ((.24, .115, .045), (.21, .10, .04), (.27, .13, .052))]; [box((0, -9 + i * .86, -.2), (16, .852, .2), M[i % 3], .008) for i in range(24)]
    cu = mat((.025, .075, .075), .55, bump=.35, bscale=40); box((0, .1, 0), (5.7, 6.3, .025), mat((.10, .045, .02), .45, bump=.3, coat=.3), .03); box((0, .1, .02), (5.3, 5.9, .012), cu, .01); [box((a * 2.55, .1 + b * 2.85, .02), (.55, .55, .03), mat((.12, .05, .02), .4, coat=.4), .01, (0, 0, 45)) for a in (-1, 1) for b in (-1, 1)] if 0 else None
    # lampe, boîte aux lettres, encrier
    lt = laiton(); lathe((-3.0, 4.6, 0), [(.42, 0), (.44, .03), (.20, .08), (.05, .14), (.04, .9)], lt, 40); lathe((-3.0, 4.6, .9), [(.62, 0), (.60, .04), (.36, .34), (.34, .34)], mat((.02, .15, .09), .15, coat=1), 48); point((-2.7, 4.0, 1.2), (1, .66, .32), 160, .2); area((-2.4, 4.0, 3.2), (0, 1.2, 0), 1.4, (1, .68, .36), 130)
    b = mat((.05, .13, .17), .35, coat=.6, bump=.1); box((2.6, 4.5, 0), (1.5, 1.05, .42), b, .04, (0, 0, -10)); box((2.6, 4.5, .40), (1.38, .93, .03), mat((.02, .02, .02)), .01, (0, 0, -10)); rd = random.Random(4); [box((2.05 + i * .085, 4.60 - i * .015, .08), (.035, .84, .55), mat((.66, .62 - .05 * (i % 3), .50 - .04 * (i % 2)), .85), .003, (0, rd.uniform(-5, 5), -10 + rd.uniform(-2, 2))) for i in range(13)]
    def pli(x, y, a, z, tb=(.50, .06, .05), ouvert=False):
        def f():
            box((0, 0, 0), (1.35, .86, .014), mat((.66, .62, .52), .85, bump=.15), .003)
            for i in range(17): [box((-.62 + i * .0775, s_ * .415, .012), (.045, .028, .004), mat((.05, .10, .34) if i % 2 else (.46, .04, .05)), .001) for s_ in (-1, 1)]
            box((.50, .24, .014), (.22, .27, .004), mat((.62, .60, .55)), .001); box((.50, .24, .017), (.18, .23, .003), mat(tb), .001); [torus((.30, .24, .016), r_, .005, mat((.05, .05, .07)), sc=(1, 1, .3)) for r_ in (.10, .14)]; [tube([(-.35 + .02 * j, -.02 - .10 * k, .016), (-.15, -.0 - .10 * k, .016), (.05, -.03 - .10 * k, .016), (.25 - .05 * k, -.01 - .10 * k, .016)], .006, mat((.03, .05, .20))) for k in range(3) for j in (0,)]
        e = groupe(f); e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(a))
    pli(3.05, 2.9, -16, .01); pli(2.85, 3.15, 9, .03, (.06, .16, .34)); pli(-3.05, 3.05, 14, .01, (.12, .28, .14)); pli(3.1, -3.3, 22, .01, (.46, .28, .06)); pli(-3.0, -3.4, -18, .01, (.40, .06, .16)); pli(-2.7, -3.75, 6, .03)
    tube([(3.05, .9, .07), (3.35, -.7, .07)], .055, mat((.02, .03, .10), .12, coat=1, bump=0), False); tube([(3.35, -.7, .07), (3.40, -.95, .05)], .03, lt, False, None); lathe((-3.15, 1.5, 0), [(.27, 0), (.27, .24), (.15, .30), (.13, .36), (.15, .38)], mat((.04, .07, .12), .05, alpha=.75, coat=1, bump=0), 8); cyl((-3.15, 1.5, .02), .22, .16, mat((.01, .012, .05), .1), seg=8)
    lathe((-3.1, -.6, 0), [(.40, 0), (.46, .03), (.45, .05), (.001, .03)], mat((.58, .55, .48), .12, coat=1), 48); lathe((-3.1, -.6, .03), [(.17, 0), (.27, .10), (.29, .32), (.265, .32), (.24, .12), (.001, .06)], mat((.58, .55, .48), .12, coat=1), 48); cyl((-3.1, -.6, .26), .258, .012, mat((.045, .015, .006), .05, coat=1, bump=0)); torus((-2.80, -.6, .20), .10, .026, mat((.58, .55, .48), .12, coat=1), (90, 0, 0)); tube([(-2.72, -.95, .06), (-3.2, -1.02, .05)], .018, mat((.7, .7, .7), .15, metal=1)); 
    e = groupe(lambda: [box((0, 0, 0), (.95, .72, .012), white(), .003), box((0, .02, .012), (.85, .60, .004), mat((.17, .15, .13), .4, col2=(.40, .36, .30), pat='bruit', scale=3), .001)] + [ball((-.15 + .3 * i, .0, .018), .09, mat((.46, .42, .36)), (1, 1, .1)) for i in range(2)] + [ball((-.15 + .3 * i, -.20, .018), .15, mat((.12, .11, .10)), (1, .8, .06)) for i in range(2)]); e.location = (3.15, -2.0, .01); e.rotation_euler = (0, 0, -.2)
    [feuille((-2.6 + .3 * i, -2.3 - .25 * i, .04), (math.cos(i), math.sin(i), .1), .35, mat((.38, .14, .03), .6, bump=.3)) for i in range(2)]
@room()
def grenier():
    planches(cols=[(.24, .135, .065), (.20, .11, .05), (.28, .16, .08)], w=.46); pl = [mat(c, .85, bump=.45, col2=tuple(v * .55 for v in c), pat='bois', scale=2.4) for c in ((.27, .155, .078), (.23, .13, .065), (.31, .18, .092))]; po = mat((.17, .095, .045), .8, col2=(.09, .05, .022), pat='bois', bump=.5, scale=2.6); rd = random.Random(2)
    for i in range(34): z = i * .30; box((-S - .1, -5, z), (.16, 20.0, .292), pl[rd.randrange(3)], .012)
    for i in range(44):
        x = -S + (i + .5) * .36
        if abs(x + .1) < .46: box((x, S + .1, 0), (.352, .16, 1.17), pl[rd.randrange(3)], .012); box((x, S + .1, 2.13), (.352, .16, 9), pl[rd.randrange(3)], .012)
        else: box((x, S + .1, 0), (.352, .16, 11), pl[rd.randrange(3)], .012)
    wh = white(); torus((-.1, S - .02, 1.65), .47, .07, wh, (90, 0, 0)); V_ = [( -.1 + r_ * math.cos(q), S + .02, 1.65 + r_ * math.sin(q)) for q in [k / 48 * 6.283 for k in range(48)] for r_ in (.44, .80)]; me = bpy.data.meshes.new("o"); me.from_pydata(V_, [], [(2 * k, 2 * k + 1, (2 * k + 3) % 96, (2 * k + 2) % 96) for k in range(48)]); fin(link(bpy.data.objects.new("o", me)), pl[0], 0, False); box((-.1, S - .02, 1.22), (.04, .05, .86), wh, .008); box((-.1, S - .02, 1.63), (.86, .05, .04), wh, .008); box((-.1, S + 1.0, 0), (5, .02, 4), mat((1, .82, .54), 1, emit=2.6, bump=0), .001).visible_shadow = False
    [box((-S + .10, y, 0), (.17, .17, 9), po, .02) for y in (-4.4, -2.45, -.55, 1.35)]; box((-S + .12, -4, 2.92), (.20, 13, .19), po, .02); box((3, S - .12, 2.92), (11, .20, .19), po, .02); [tube([(-S + .12, y, 2.1), (-S + .75, y, 2.92)], .055, po, False) for y in (-2.45, -.55)]; [box((x, S - .10, 0), (.17, .17, 9), po, .02) for x in (1.25, 3.3)]
    # malle, accordéon, cartons, vélo
    tk = mat((.055, .11, .115), .5, bump=.35, coat=.2); cb = mat((.34, .19, .07), .5, bump=.3, coat=.2); box((-1.95, 1.95, 0), (1.0, .70, .50), tk, .03); blob_([box((-1.95, 1.95, .50), (1.02, .72, .12), tk, .03), ball((-1.95, 1.95, .56), .50, tk, (1.0, .70, .28))], tk, .018, 4); [box((-1.95 + d, 1.59, .0), (.07, .02, .62), cb, .006) for d in (-.32, .32)]; [box((-1.95 + d, 1.95, .68), (.07, .55, .02), cb, .006) for d in (-.32, .32)]; box((-1.95, 1.575, .40), (.14, .03, .13), laiton(), .01); [ball((-1.95 + a * .47, 1.60, z), .03, laiton()) for a in (-1, 1) for z in (.05, .45)]
    ac = mat((.36, .02, .03), .2, coat=.9, bump=.05); a = groupe(lambda: [box((d * .19, 0, 0), (.12, .20, .36), ac, .03) for d in (-1, 1)] + [box((-.115 + i * .023, 0, .02), (.014, .18, .32), mat((.62, .58, .48) if i % 2 else (.05, .03, .03)), .003) for i in range(11)] + [box((.26, -.02, .04 + i * .036), (.03, .08, .026), white(), .004) for i in range(8)]); a.location = (-1.92, 1.92, .70); a.rotation_euler = (0, 0, .15)
    def cart(x, y, z, w, d, h, a, ouvert=False):
        c = mat((.40, .245, .12), .9, bump=.25, bscale=30); e = groupe(lambda: [box((0, 0, 0), (w, d, h), c, .012), box((0, 0, .01), (.07, d + .006, h), mat((.50, .38, .20), .5), .002)] + ([box((0, s_ * d * .62, h - .02), (w * .96, d * .42, .014), c, .004, (s_ * -28, 0, 0)) for s_ in (-1, 1)] if ouvert else [])); e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(a))
    cart(-.30, .90, 0, .84, .66, .46, 6); cart(2.2, 2.05, 0, .72, .66, .56, 10); cart(2.15, 2.10, .56, .56, .50, .42, -9); cart(3.0, 1.75, 0, .6, .6, .46, 24, True); cart(-2.1, -3.2, 0, .8, .7, .55, 14); cart(-2.1, -3.2, .55, .6, .5, .36, -5); cart(1.35, 2.25, 0, .5, .46, .38, -12)
    fe = fer(); vb = mat((.05, .16, .24), .35, coat=.5); X = -2.25; [torus((X, -.75 + d * .55, .42), .38, .022, fe, (0, 82, 0)) or [tube([(X, -.75 + d * .55, .42), (X - .05 * math.sin(q), -.75 + d * .55 + .37 * math.cos(q), .42 + .37 * math.sin(q))], .004, mat((.6, .6, .6), .2, metal=1), False) for q in [k * .45 for k in range(14)]] for d in (-1, 1)]; [tube(p, .020, vb, False) for p in ([(X, -1.30, .42), (X, -.98, .82), (X, -.42, .84), (X, -.20, .42)], [(X, -.98, .82), (X, -.75, .36), (X, -.42, .84)], [(X, -1.30, .42), (X, -.75, .36)], [(X, -.42, .84), (X, -.36, 1.0)])]; tube([(X - .22, -.36, 1.0), (X + .18, -.36, 1.02)], .016, fe); ball((X, -1.0, .92), .09, mat((.14, .06, .025), .4), (.8, 1.5, .4))
    ma = lathe((-1.25, -2.35, .72), [(.17, 0), (.20, .10), (.145, .32), (.205, .54), (.18, .66), (.06, .74), (.055, .82), (.001, .83)], tissu((.42, .33, .22), bump=.4), sc=(1, .8, 1)) if 0 else None; blob_([box((2.75, .75, .25), (.62, .60, .12), tissu((.42, .38, .30)), .04), box((2.98, .75, .3), (.12, .62, .75), tissu((.42, .38, .30)), .05), ball((2.75, .45, .15), .25, tissu((.42, .38, .30)), (1.2, .5, 1)), box((2.75, .75, 0), (.66, .66, .3), tissu((.42, .38, .30)), .05)], tissu((.42, .38, .30)), .02, 6, .08, .2)
    lathe((2.9, -.9, 0), [(.14, 0), (.10, .1), (.02, .2), (.02, 1.3)], laiton(), 24); lathe((2.9, -.9, 1.25), [(.28, 0), (.16, .30)], tissu((.44, .34, .22), bump=.3)); tapis(.35, -.45, 1, (.27, .055, .04), (.46, .34, .19), (.06, .10, .13), (2.9, 2.0), 45); [tube([(-2.42, 1.0 - .06 * i, 2.86), (-2.38, .4 - .5 * i, 2.35 + .1 * i), (-2.45, -.4 - .4 * i, 2.8)], .003, mat((.6, .6, .6), .9)) for i in range(4)]; livres(lambda a, u, z: (u, 1.2 + a, z), .75, 6, 0, .30); box((-.05, .92, .46), (.26, .20, .05), mat((.10, .14, .20), .7), .008, (0, 0, 14))
def salon_base():
    planches(cols=[(.36, .20, .095), (.31, .17, .08), (.41, .235, .115)]); wm = mat((.42, .32, .40), .88, col2=(.49, .39, .46), pat='pois', scale=3.6, bump=.12); lam = mat((.60, .56, .52), .5, bump=.12); mur('g', [(-.3, .55, 1.7, 1.85)], wm, lam, .52, None, lam); mur('d', [(1.75, 0, .95, 2.1)], wm, lam, .52, None, lam)
    fenetre('g', -.3, .55, 1.7, 1.85, white(), (1.0, .58, .28), 2.2, tissu((.56, .46, .46), sheen=.6)); porte('d', 1.75, .95, 2.1, lam); P, D = P_('d'), D_('d'); commode(P, D, -.35, 2.1, .86, .46, oak((.26, .12, .05)), 3, 2)
    for i, (c, w_, h_, k) in enumerate((((.42, .26, .08), .30, .40, 0), ((.22, .10, .05), .38, .30, 1), ((.60, .56, .50), .27, .36, 2), ((.14, .20, .17), .34, .44, 3))):
        x = -1.12 + i * .50; e = groupe(lambda: [box((0, 0, 0), (w_, .035, h_), mat(c, .35, coat=.4), .012), box((0, -.019, .035), (w_ - .07, .01, h_ - .07), mat((.52, .46, .36), .7), .002), ball((0, -.03, h_ * .58), .058, mat((.60, .38, .28)), (.85, .25, 1)), ball((0, -.028, h_ * .66), .062, mat([(.44, .11, .02), (.10, .05, .03), (.44, .11, .02), (.50, .30, .10)][k]), (.95, .25, .7)), ball((0, -.026, h_ * .26), .10, mat([(.58, .32, .05), (.05, .09, .2), (.4, .06, .05), (.10, .20, .16)][k]), (1.1, .2, .9))]); e.location = (x, 2.33, .905); e.rotation_euler = (-.17, 0, .12 - .08 * i)
    lathe((.55, 2.36, .905), [(.07, 0), (.10, .05), (.09, .16), (.05, .22), (.065, .26)], mat((.10, .22, .32), .15, coat=1), 32); feuillage([(.55 + .10 * math.cos(q), 2.36 + .08 * math.sin(q), 1.30 + .06 * (q % 2), .09) for q in range(6)], 9000, .03, ((.42, .12, .05), (.55, .26, .05), (.12, .17, .05)), 2)
    c = mat((.40, .245, .12), .9, bump=.25, bscale=30)
    def cart(x, y, z, w, d, h, a, mot=None):
        def f():
            box((0, 0, 0), (w, d, h), c, .012); box((0, 0, .01), (w + .006, .07, h), mat((.50, .38, .20), .5), .002)
            if mot: text(mot, (0, -d / 2 - .004, h * .55), .11, mat((.05, .04, .06)), (90, 0, 0), .002)
        e = groupe(f); e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(a))
    cart(-2.12, 2.05, 0, .76, .72, .56, 6, "VAISSELLE"); cart(-2.10, 2.08, .56, .60, .56, .44, -9, "LIVRES"); cart(-2.15, 2.1, 1.0, .46, .42, .30, 14); cart(-2.1, -2.2, 0, .74, .66, .50, 80, "LINGE"); cart(-2.12, -2.15, .5, .52, .46, .34, 96); cart(3.05, 1.3, 0, .8, .7, .58, -14, "FRAGILE")
    [box((x, 2.585, z), (w, .012, h), mat((.50, .41, .47), .88), .002) for x, z, w, h in ((-.75, 1.55, .5, .62), (-.05, 1.65, .42, .5), (.62, 1.58, .36, .46))]; [box((x, 2.57, z), (.012, .03, .012), fer(), .001) for x, z in ((-.75, 2.22), (-.05, 2.2), (.62, 2.1))]
    lathe((2.6, .9, 0), [(.17, 0), (.17, .03), (.03, .07), (.024, 1.5)], laiton(), 30) if 0 else None
@room()
def salon():
    salon_base(); r_ = (.24, .09, .15), (.52, .40, .32), (.10, .12, .20); tapis(0, 0, 1.28, *r_)
    for x, y in ((-1.5, 1.35), (.35, 1.75), (1.75, .55), (1.55, -1.45), (-.35, -1.8), (-1.75, -.55)): lathe((x, y, 0), [(.42, 0), (.42, .02), (.40, .035), (.001, .035)], tissu((.58, .50, .40), bump=.7, fils=60), 48); [torus((x + .42 * math.cos(q), y + .42 * math.sin(q), .018), .028, .009, tissu((.58, .50, .40))) for q in [k / 30 * 6.283 for k in range(30)]]; torus((x, y, .036), .30, .008, tissu((.34, .12, .14)))
    lathe((-2.25, .95, 0), [(.16, 0), (.16, .03), (.025, .07), (.022, 1.40)], laiton(), 30); lathe((-2.25, .95, 1.34), [(.29, 0), (.18, .32), (.17, .32)], mat((.80, .56, .30), .9, emit=.9), 36); point((-2.1, .8, 1.35), (1, .62, .32), 22, .15)
@room()
def parole():
    salon_base(); tapis(.1, -.3, 1.6, (.24, .09, .15), (.52, .40, .32), (.10, .12, .20)); lathe((-2.05, -1.75, 0), [(.18, 0), (.18, .03), (.03, .07), (.026, 1.50)], laiton(), 30); lathe((-2.05, -1.75, 1.44), [(.30, 0), (.18, .33), (.17, .33)], mat((.80, .56, .30), .9, emit=1.1), 36); point((-1.95, -1.65, 1.45), (1, .62, .32), 26, .15)

if __name__ == '__main__':
    r = RIG[NAME]; reset(SP, r['monde'], r['ciel']); bpy.context.scene.view_settings.exposure = r.get('expo', .3); R[NAME](); cam_ = dict(az=r.get('az', 45), el=r.get('el', 30)); w_ = r.get('l', W); k_ = w_ / W; h_ = (HAUT + BAS) * k_
    eclairer(NAME, True)
    if NAME == 'parole':
        c = bpy.data.cameras.new('c'); c.lens = 50; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 24; o = link(bpy.data.objects.new('c', c)); o.location = (3.6, -4.6, 1.95); o.rotation_euler = (Vector((-.35, .15, .70)) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; s.render.resolution_x, s.render.resolution_y = round(910 * EC), round(1976 * EC)
    else: camera(cam_['az'], cam_['el'], w_, h_, 0, r['cy'] + (HAUT - BAS) / 2 * k_, PX / k_ * EC); s = bpy.context.scene; s.render.film_transparent = False
    if not os.environ.get("MASQUES"): save(f"{OUT}/{NAME}.png")      # MASQUES=1 : seulement les caches
    import json; meta = []
    if EC == 1:
        s.render.film_transparent = True; s.cycles.samples = 6; s.cycles.use_denoising = False; s.cycles.max_bounces = 0
        U = {}                                           # deux caches du même nom n'en font qu'un
        for nom, z, obs in OCC: U.setdefault((nom, z), []).extend(obs)
        for (nom, z), obs in U.items():
            for o in bpy.data.objects:
                if o.type != 'LIGHT': o.is_holdout = o not in obs
            save(f"{OUT}/{NAME}@{nom}.png"); meta.append([nom, z])
        json.dump(meta, open(f"{OUT}/{NAME}.json", "w"))
    print("OK", NAME)
