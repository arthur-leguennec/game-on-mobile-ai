"""Decors : grandes feuilles de peau decoupee tendues devant la lampe, plus ou moins loin du drap (donc plus ou moins nettes).
python3 decors.py <dossier> [nom ...]     feuille de 720 x 1040 ; les pieds des marionnettes sont a y = 842"""
import sys
from cuir import *
from pantins import contour, points, triangles, losanges, gouttes, ligne, droite, frange
W, H, SOL = 720, 1040, 842
R = random.Random(3)
def u(a, b): return R.uniform(a, b)

def ciel(S, teinte, y0=-10, y1=700, e0=.5, e1=.1, flou=0): S.peau(rect(-20, y0, W + 40, y1 - y0), teinte, None, None, bord=0, degr=(y0, y1, e0, e1), flou=flou)
def crete(y, amp, n, seed, pointu=False):
    q = random.Random(seed); P = [(-40, y + q.uniform(-amp, amp))]; P += [(-40 + (W + 80) * (i + q.uniform(.2, .8)) / n, y + (q.uniform(-amp, amp) if not pointu else (-amp if i % 2 else amp) * q.uniform(.5, 1.1))) + ((1,) if pointu and q.random() < .6 else ()) for i in range(n)] + [(W + 40, y + q.uniform(-amp, amp))]; return P
def colline(S, y, amp, n, seed, teinte, ep, flou, trous=None, pointu=False, bas=1100):
    P = cr(crete(y, amp, n, seed, pointu) + [(W + 60, bas, 1), (-60, bas, 1)]); S.peau(P, teinte, trous, None, flou=flou, ep=ep, bord=.35, bl=10); return P
def terrasses(S, x0, x1, y0, y1, n, teinte, ep=.7, flou=.8, seed=1, vers=1, plantes='vert'):
    """murets de pierre seche en gradins, un rang de plants sur chacun"""
    q = random.Random(seed)
    for i in range(n):
        t = i / (n - 1); y = y0 + (y1 - y0) * t; xa, xb = (x0, x0 + (x1 - x0) * (.35 + .65 * t)) if vers > 0 else (x1 - (x1 - x0) * (.35 + .65 * t), x1); h = (y1 - y0) / n * 1.25
        top = [(xa, y + q.uniform(-2, 2))] + [(xa + (xb - xa) * k / 6, y + 5 * math.sin(k + i) + q.uniform(-2, 2)) for k in range(1, 6)] + [(xb, y + 6)]
        P = cr(top + [(xb + 10 * vers, y + h, 1), (xa, y + h, 1)]); trous = []
        for r in range(max(1, int(h / 11))):
            x = xa + (r % 2) * 7
            while x < xb - 8: w = q.uniform(11, 24); trous.append(trait(droite((x, y + 13 + r * 11), (x + w - 5, y + 13 + r * 11 + q.uniform(-1, 1))), 1.5)); x += w
        pl = [feuille(x, y + 4 + 5 * math.sin((x - xa) / max(1, xb - xa) * 6 + i), q.uniform(9, 17) * (.6 + .5 * t), 5, q.uniform(-30, 30)) for x in np.arange(xa + 4, xb - 4, 6.5)]
        S.peau(un(*pl), plantes, flou=flou, ep=ep, bord=.2); S.peau(P, teinte, tas(trous), None, flou=flou, ep=ep * (.8 + .4 * t), bord=.4, bl=5)
def maison_four(S, x, y, k=1, teinte='brique', flou=0, ep=.9, feu=1, m=1, seed=1):
    """maison du bourg : cube de brique, four en bosse, cheminee a etages, linteaux droits"""
    q = random.Random(seed); X = lambda a: x + a * k * m; Y = lambda b: y - b * k; Q = lambda *p: poly([(X(a), Y(b)) for a, b in p])
    corps = un(Q((-60, 0), (62, 0), (58, 104), (-55, 108)), Q((22, 90), (46, 90), (42, 176), (26, 176)), Q((19, 176), (49, 176), (47, 188), (21, 188)), Q((-66, 104), (66, 100), (66, 113), (-66, 118)), tr(cr([(-1, 0, 1), (-.96, -.7), (-.5, -1), (.5, -1), (.96, -.7), (1, 0, 1)]), X(-72), Y(0), 0, 38 * k, 56 * k))
    f = [Q((-34, 48), (-10, 48), (-10, 82), (-34, 82)), Q((8, 0), (36, 0), (36, 58), (8, 58))]; bar = [Q((-24, 46), (-20, 46), (-20, 84), (-24, 84)), Q((-36, 63), (-8, 63), (-8, 67), (-36, 67))]; tr_ = [moins(f[0], bar), tr(cr([(-1, 0, 1), (-.8, -.9), (0, -1.3), (.8, -.9), (1, 0, 1)]), X(-74), Y(2), 0, 13 * k, 17 * k)]
    for r in range(9):
        b = 8 + r * 11
        for a in np.arange(-54 + (r % 2) * 9, 52, 18):
            if q.random() < .62 and not any(p.contains(X(a + 6), Y(b)) for p in f): tr_.append(trait(droite((X(a), Y(b)), (X(a + 11), Y(b))), 1.5 * max(.7, k)))
    for r in range(6): tr_.append(trait(droite((X(27), Y(98 + r * 13)), (X(42), Y(98 + r * 13))), 1.4 * max(.7, k)))
    S.peau(corps, teinte, tas(tr_), contour(corps, 1.8 * k) if not flou else None, flou=flou, ep=ep); S.peau(f[1], 'noyer', tas([trait(droite((X(a), Y(4)), (X(a), Y(54))), 1.4) for a in (15, 22, 29)]), None, flou=flou, ep=ep)
    if feu: S.peau(f[0], 'gaude', None, None, bord=0, ep=.8, flou=flou)
def fumee(S, x, y, k=1, seed=1, teinte='cendre', flou=3):
    q = random.Random(seed); S.peau(effile([(x, y), (x + 8 * k, y - 40 * k), (x - 10 * k, y - 90 * k), (x + 22 * k, y - 150 * k), (x + 10 * k, y - 210 * k)], 7 * k, 34 * k), teinte, tas([effile([(x + 4 * k, y - 60 * k), (x - 4 * k, y - 100 * k), (x + 16 * k, y - 150 * k)], 1, 6 * k)]), None, flou=flou, ep=.35, bord=.1)
def maison_marais(S, x, y, k=1, teinte='olive', flou=0, ep=.9, m=1, seed=1, eau=None, haut=70):
    """maison du marais : natte ronde sur pilotis, toit de roseau, echelle"""
    q = random.Random(seed); X = lambda a: x + a * k * m; Y = lambda b: y - b * k; C = lambda *p: cr([(X(a[0]), Y(a[1])) + tuple(a[2:]) for a in p]); h = haut
    pil = [effile([(X(a + q.uniform(-3, 3)), Y(h + 6)), (X(a), Y(-14))], 5.5 * k, 4.4 * k) for a in (-44, -16, 14, 42)] + [trait(droite((X(-46), Y(h * .3)), (X(44), Y(h * .62))), 3 * k), trait(droite((X(-44), Y(h * .66)), (X(44), Y(h * .28))), 3 * k)]; S.peau(un(*pil), 'noyer', flou=flou, ep=ep * .9)
    c = C((-50, h, 1), (50, h, 1), (54, h + 30), (46, h + 60), (-46, h + 60), (-54, h + 30)); fen = [tr(rond(0, 0, 12), X(-22), Y(h + 32), 0, k), C((8, h + 2, 1), (32, h + 2, 1), (32, h + 36), (20, h + 48), (8, h + 36))]; nat = [fente(X(a + (r % 2) * 6), Y(h + 8 + r * 9), 8 * k, 2.2 * k, 60 if r % 2 else -60) for r in range(6) for a in range(-46, 48, 12) if not any(p.contains(X(a + (r % 2) * 6), Y(h + 8 + r * 9)) for p in fen)]
    S.peau(c, 'sable', tas(nat + [moins(fen[0], tas([trait(droite((X(-22), Y(h + 18)), (X(-22), Y(h + 46))), 2 * k)]))]), contour(c, 1.8 * k) if not flou else None, flou=flou, ep=ep); S.peau(fen[1], 'noyer', flou=flou, ep=ep); S.peau(fen[0], 'gaude', bord=0, flou=flou, ep=.7)
    t = C((-78, h + 46, 1), (-60, h + 70), (-26, h + 108), (0, h + 124, 1), (26, h + 108), (60, h + 70), (78, h + 46, 1), (50, h + 54), (0, h + 58), (-50, h + 54)); S.peau(un(t, *[effile([(X(a), Y(h + 54)), (X(a + q.uniform(-2, 2)), Y(h + 54 - q.uniform(7, 16)))], 5 * k, 1) for a in range(-74, 76, 5)]), teinte, tas([effile([(X(a * .12), Y(h + 114)), (X(a * .6), Y(h + 86)), (X(a), Y(h + 60))], .8 * k, 3 * k) for a in range(-66, 70, 11)]), None, flou=flou, ep=ep); S.peau(tr(rect(-1, -1, 2, 2), X(0), Y(h + 122), 0, 9 * k, 4 * k), 'garance', flou=flou)
    e = [trait(droite((X(50), Y(h)), (X(72), Y(-10))), 2.6 * k), trait(droite((X(62), Y(h)), (X(84), Y(-10))), 2.6 * k)] + [trait(droite((X(51 + i * 3.4), Y(h - 4 - i * 12)), (X(64 + i * 3.4), Y(h - 4 - i * 12))), 2.2 * k) for i in range(int(h / 13) + 1)]; S.peau(un(*e), 'noyer', flou=flou, ep=ep)
def roseaux(S, x0, x1, y, h, n, teinte='olive', ep=.9, flou=0, seed=1, massettes=.4):
    q = random.Random(seed); T, M = [], []
    for i in range(n):
        x = q.uniform(x0, x1); hh = h * q.uniform(.6, 1.1); d = q.uniform(-.16, .16) * hh; T.append(effile([(x, y), (x + d * .3, y - hh * .5), (x + d, y - hh)], 4.5 * h / 200 + 1.5, 1.2)); 
        for s in (.35, .6): L = hh * q.uniform(.3, .5); v = q.choice((-1, 1)); T.append(effile([(x + d * s * .7, y - hh * s), (x + d * s + v * L * .3, y - hh * s - L * .7), (x + d * s + v * L * .62, y - hh * s - L * .55)], 6 * h / 200, .6))
        if q.random() < massettes: M.append(tr(cr([(0, -20), (5, -10), (5, 12), (0, 18), (-5, 12), (-5, -10)]), x + d, y - hh - 6, math.degrees(math.atan2(d, hh)), h / 200 * 1.1))
    S.peau(un(*T), teinte, None, None, flou=flou, ep=ep, bord=.25, bl=3)
    if M: S.peau(un(*M), 'noyer', flou=flou, ep=ep)
def arbre(S, x, y, h, teinte='vert', flou=0, ep=.9, seed=1, m=1, feuilles=1.0):
    """un arbre dont chaque feuille est decoupee"""
    q = random.Random(seed); B, F = [], []
    def br(x, y, a, l, w, n):
        x2, y2 = x + math.cos(a) * l, y + math.sin(a) * l; mx, my = (x + x2) / 2 + q.uniform(-.1, .1) * l, (y + y2) / 2 + q.uniform(-.1, .1) * l; B.append(effile([(x, y), (mx, my), (x2, y2)], w, w * .66))
        if n: [br(x2, y2, a + q.uniform(-.75, .75) + .5 * (k - .5) * 1.3, l * q.uniform(.66, .84), w * .64, n - 1) for k in range(2)] + ([br(mx, my, a + q.choice((-1, 1)) * .9, l * .55, w * .45, n - 1)] if n > 1 else [])
        if n < 3:
            for k in range(int(7 * feuilles)): t = q.random(); F.append(feuille(x + (x2 - x) * t + q.uniform(-4, 4), y + (y2 - y) * t + q.uniform(-4, 4), h * q.uniform(.045, .08), h * .026, q.uniform(0, 360)))
    br(x, y, -math.pi / 2 + .08 * m, h * .34, h * .07, 4); S.peau(un(*B), 'noyer', flou=flou, ep=ep); S.peau(un(*F[::2]), teinte, tas([trait(p, .8) for p in ()]), None, flou=flou, ep=ep * .7, bord=.3, bl=2); S.peau(un(*F[1::2]), teinte, None, None, flou=flou, ep=ep * .9, bord=.3, bl=2)
def eau(S, y0, y1, teinte='indigo', ep=.7, flou=0, seed=1, pas=17, reflets=True):
    q = random.Random(seed); n = max(2, int((y1 - y0) / pas))
    for i in range(n):
        y = y0 + (y1 - y0) * i / n; a = 3 + 5 * i / n; l = 46 + 34 * i / n; P = [(-40, y)]; x = -40 - q.uniform(0, l)
        P = [];
        while x < W + 60: P += [(x, y + a * .6), (x + l * .5, y - a, 1)]; x += l
        c = cr(P + [(W + 60, y + pas * 1.7, 1), (-60, y + pas * 1.7, 1)]); tr_ = [effile([(px, y + a + 5), (px + q.uniform(14, 34), y + a + 4)], 2.6, .8) for px in [q.uniform(0, W) for _ in range(9)]] if reflets else None
        S.peau(c, teinte, tas(tr_) if tr_ else None, None, flou=flou, ep=ep * (.5 + .5 * i / n), bord=.35, bl=4)
def paves(S, y0, y1, teinte='noyer', ep=.9, seed=1, x0=-20, x1=W + 20, joint='sable'):
    """dallage taille un par un, en legere fuite"""
    q = random.Random(seed); D = []; y = y0; h = 13
    while y < y1:
        x = x0 - q.uniform(0, 40)
        while x < x1: w = h * q.uniform(1.8, 3.4); D.append(cr([(max(x0, x) + 2 + q.uniform(0, 2), y + 2, 1), (min(x1, x + w) - 2 - q.uniform(0, 2), y + 2 + q.uniform(-1, 1), 1), (min(x1, x + w) - 2, y + h - 2, 1), (max(x0, x) + 2, y + h - 1.5 + q.uniform(-1, 1), 1)])); x += w
        y += h; h *= 1.22
    S.peau(rect(x0, y0, x1 - x0, y1 - y0), joint, bord=0, ep=.9, net=.9); S.peau(tas(D), teinte, None, None, ep=ep, bord=.35, bl=5)
def planches(S, y0, y1, teinte='noyer', ep=.8, seed=1, x0=-20, x1=W + 20):
    q = random.Random(seed); y = y0; h = 12; D, C = [], []
    while y < y1:
        x = x0 - q.uniform(0, 260)
        while x < x1: w = q.uniform(180, 380); a_, b_ = max(x0, x) + 1.5, min(x1, x + w) - 1.5; D.append(rect(a_, y + 1.6, max(1, b_ - a_), h - 2.6)); C += [rond(x + 8, y + h * .32, 1.6), rond(x + 8, y + h * .7, 1.6), effile([(x + 30, y + h * .5), (x + w * .5, y + h * .4), (x + w - 24, y + h * .55)], 1.6, .6)]; x += w
        y += h; h *= 1.24
    S.peau(rect(x0, y0, x1 - x0, y1 - y0), 'sable', bord=0, ep=.8, net=.9); S.peau(tas(D), teinte, inter(tas(C), rect(x0 + 3, y0, x1 - x0 - 6, y1 - y0)), None, ep=ep, bord=.3, bl=4)
def etal(S, x, y, k=1, m=1, teinte='garance', t2='os', objets='pots', seed=1):
    q = random.Random(seed); X = lambda a: x + a * k * m; Y = lambda b: y - b * k; Q = lambda *p: poly([(X(a), Y(b)) for a, b in p])
    S.peau(un(Q((-104, 0), (-96, 0), (-94, 300), (-101, 300)), Q((92, 0), (100, 0), (98, 268), (92, 268))), 'noyer', net=.7)
    n = 9
    for i in range(n): a0, a1 = -118 + 236 * i / n, -118 + 236 * (i + 1) / n; f = lambda a: 306 - (a + 118) * .13; S.peau(cr([(X(a0), Y(f(a0)), 1), (X(a1), Y(f(a1)), 1), (X(a1 + 4), Y(f(a1) - 62), 1), (X((a0 + a1) / 2 + 4), Y(f(a0) - 84)), (X(a0 + 4), Y(f(a0) - 62), 1)]), teinte if i % 2 else t2, tas([rond(X((a0 + a1) / 2 + 3), Y(f(a0) - 66), 3 * k)]), None, net=.85)
    S.peau(Q((-108, 84), (108, 84), (108, 96), (-108, 96)), 'noyer', None, None, net=.8); d = Q((-102, 6), (102, 6), (104, 84), (-104, 84)); S.peau(d, 'noyer', tas([trait(droite((X(-100), Y(b)), (X(100), Y(b))), 1.8) for b in (28, 52)] + [losange(X(a), Y(40), 4 * k) for a in range(-80, 90, 32)]), contour(d, 2), ep=.7, net=.8)
    for i in range(6):
        a = -84 + i * 33; s = q.uniform(.8, 1.15)
        if objets == 'pots': P = tr(cr([(-9, 0, 1), (-16, -14), (-13, -30), (-6, -38), (-9, -45, 1), (9, -45, 1), (6, -38), (13, -30), (16, -14), (9, 0, 1)]), X(a), Y(96), 0, s * k); S.peau(P, q.choice(('brique', 'garance', 'noyer', 'gaude')), tas([tr(triangles(droite((-12, -20), (12, -20)), 8, 6), X(a), Y(96), 0, s * k)]) if i % 2 else None, contour(P, 1.8), net=.9)
        else: P = tr(cr([(-14, 0, 1), (-18, -20), (-10, -36), (-13, -46, 1), (0, -40), (12, -47, 1), (9, -36), (18, -20), (14, 0, 1)]), X(a), Y(96), 0, s * k); S.peau(P, q.choice(('os', 'sable', 'olive')), tas([tr(fente(0, -16, 18, 2, 0), X(a), Y(96), 0, s * k)]), contour(P, 1.8), net=.9); S.peau(tr(rect(-11, -39, 22, 4), X(a), Y(96), 0, s * k), 'garance')
def guirlande(S, x0, y0, x1, y1, creux, n, teintes, k=1, forme='fanion', flou=0):
    c = ligne((x0, y0), ((x0 + x1) / 2, (y0 + y1) / 2 + creux), (x1, y1)); S.peau(trait(c, 1.8), 'noir', flou=flou)
    for i, (x, y, a) in enumerate(marche_sur(c, skia.PathMeasure(c, False).getLength() / n)):
        P = poly([(-9, 0), (9, 0), (0, 24)]) if forme == 'fanion' else cr([(-7, 0), (7, 0), (12, 14), (7, 28), (-7, 28), (-12, 14)]); t = tas([losange(0, 8, 2.6)]) if forme == 'fanion' else tas([rond(0, 14, 4)] + [fente(q, 14, 14, 2.4, 90) for q in (-7, 7)]); S.peau(tr(P, x, y, a * .6, k), teintes[i % len(teintes)], tr(t, x, y, a * .6, k), None, flou=flou)
def rideau(S, m=1, teinte='garance', larg=92, y1=700, seed=1):
    """coulisse : bande de tissu a fleurs qui borde le drap"""
    X = lambda a: a if m > 0 else W - a; P = cr([(X(-20), -20, 1), (X(larg), -20, 1), (X(larg * .8), y1 * .4), (X(larg * .46), y1 * .8), (X(larg * .5), y1, 1), (X(-20), y1, 1)]); S.peau(P, teinte, tas([tr(tas([goutte(0, -9, 11, 6, k * 72) if 0 else tr(goutte(0, -8, 10, 6), 0, 0, k * 72) for k in range(5)]), X(larg * .34 + (j % 2) * larg * .2), 40 + j * 62) for j in range(int(y1 / 62))]), contour(P), ep=1.1)

# ================================================================= les lieux
def marche(S):
    ciel(S, 'pastel', 0, 470, .55, .05); S.peau(rond(498, 246, 50), 'gaude', None, None, ep=.45, flou=4, bord=0)
    colline(S, 356, 44, 7, 5, 'pastel', .55, 5); colline(S, 420, 34, 6, 8, 'olive', .45, 3)
    terrasses(S, -20, 300, 372, 560, 8, 'brique', .55, 1.6, 4, 1, 'vert')
    for x, y, k, s in ((40, 372, .62, 1), (126, 412, .56, 2), (210, 466, .6, 3)): maison_four(S, x, y, k, 'brique', 1.3, .7, 1, 1, s); fumee(S, x + 34 * k, y - 188 * k, .7, s)
    eau(S, 536, 700, 'pastel', .8, 1.4, 3)
    for x, y, k, s in ((676, 560, .74, 1), (574, 566, .58, 2), (468, 562, .46, 3)): maison_marais(S, x, y, k, 'olive', 1.2, .75, -1, s)
    roseaux(S, 420, 730, 600, 80, 40, 'olive', .7, 1.2, 6)
    etal(S, 118, 720, 1.0, 1, 'garance', 'os', 'pots', 2); etal(S, 604, 720, 1.0, -1, 'indigo', 'sable', 'sacs', 5)
    guirlande(S, -10, 300, 730, 330, 60, 26, ['garance', 'gaude', 'indigo', 'os', 'vert'], 1.0)
    # le pont : pierre taillee a gauche, bois a droite, une rainure au milieu
    m = rect(-20, 716, 380, 24); S.peau(m, 'brique', tas([trait(droite((x, 718), (x, 738)), 1.8) for x in range(10, 360, 38)]), contour(m, 2)); b = rect(360, 716, 380, 24); S.peau(b, 'noyer', tas([trait(droite((366, y), (730, y)), 1.6) for y in (724, 732)]), contour(b, 2), ep=.7)
    paves(S, 740, 1040, 'brique', 1.0, 4, -20, 357); planches(S, 740, 1040, 'noyer', .8, 5, 363, 740)
    S.peau(rect(356, 740, 8, 300), 'os', None, None, bord=0, ep=.6)


def nuit_(S, k=.32): S.peau(rect(-20, -20, W + 40, H + 40), 'nuit', None, None, bord=0, ep=k)
def pierreries(S, x0, x1, y, n, seed=1, t='cendre', s=1, net=.8):
    q = random.Random(seed)
    for i in range(n): x = q.uniform(x0, x1); r = q.uniform(8, 20) * s; P = cr([(x - r, y), (x - r * .8, y - r * .7), (x, y - r * q.uniform(.8, 1.1)), (x + r * .9, y - r * .6), (x + r, y)]); S.peau(P, t, tas([fente(x, y - r * .4, r * .9, 1.8, q.uniform(-30, 30))]), None, net=net)
def herbe(S, x0, x1, y, h, n, teinte='vert', seed=1, ep=.9, net=0):
    q = random.Random(seed); S.peau(un(*[effile([(x, y), (x + q.uniform(-4, 4), y - h * .5), (x + q.uniform(-14, 14), y - h * q.uniform(.6, 1.2))], 4, .5) for x in [q.uniform(x0, x1) for _ in range(n)]]), teinte, None, None, bord=.2, ep=ep, net=net)
def terre(S, y, teinte='noyer', ep=.8, seed=1, amp=5, net=.75):
    q = random.Random(seed); P = cr([(-30, y + 3)] + [(i * 72, y + q.uniform(-amp, amp)) for i in range(11)] + [(W + 30, H + 20, 1), (-30, H + 20, 1)]); tr_ = [fente(q.uniform(0, W), y + 14 + q.random() ** .8 * (H - y), q.uniform(12, 40), q.uniform(1.6, 3), q.uniform(-7, 7), .06) for _ in range(120)] + [rond(q.uniform(0, W), y + 10 + q.random() * (H - y), q.uniform(1, 2.2)) for _ in range(110)]; S.peau(P, teinte, tas(tr_), None, ep=ep, net=net, bl=8)

def foyer(S):
    """cour de four, le soir : le grand four en brique, la bouche ouverte est la seule lumiere vive"""
    ciel(S, 'indigo', 0, 640, .62, .16); colline(S, 330, 50, 6, 21, 'indigo', .35, 5, None, True); terrasses(S, 330, 740, 330, 560, 8, 'noyer', .5, 1.8, 22, -1, 'olive')
    for x, y, k, s in ((690, 330, .5, 1), (600, 372, .5, 2), (520, 430, .56, 3), (655, 470, .62, 8)): maison_four(S, x, y, k, 'noyer', 1.4, .65, 1, -1, s)
    fumee(S, 210, 128, 1.2, 4, 'cendre', 4)
    # le grand four
    F_ = cr([(-60, 742, 1), (-60, 470), (-10, 350), (90, 270), (150, 262, 1), (158, 118, 1), (250, 118, 1), (256, 262, 1), (330, 290), (420, 380), (454, 520), (460, 742, 1)]); bo = cr([(128, 742, 1), (124, 610), (160, 540), (212, 520), (264, 540), (300, 610), (296, 742, 1)]); tr_ = []; q = random.Random(9)
    for r in range(42):
        y = 734 - r * 14
        for a in range(-60, 470, 26):
            x = a + (r % 2) * 13
            if F_.contains(x + 10, y) and F_.contains(x - 6, y - 6) and F_.contains(x + 26, y - 6) and not tr(bo, -212 * .32, -650 * .3, 0, 1.32, 1.3).contains(x + 10, y) and q.random() < .72: tr_.append(trait(droite((x, y), (x + 18, y + q.uniform(-1, 1))), 1.7))
    tr_ += [triangles(droite((160, 142), (250, 142)), 14, 12), triangles(droite((160, 246), (252, 246)), 14, 12)]
    S.peau(F_, 'brique', tas(tr_), contour(F_, 2), ep=.95, net=.85); arc = moins(tr(bo, -212 * .14, -742 * .12, 0, 1.14, 1.12), bo); S.peau(arc, 'noyer', perles(cr([(112, 742, 1), (110, 610), (150, 530), (212, 508), (274, 530), (314, 610), (312, 742, 1)], False), 30, lambda x, y, a: tr(rect(-1, -14, 2, 28), x, y, a)), None)
    S.peau(bo, 'gaude', None, None, bord=0, ep=1.0, net=1); fl = [effile([(x, 742), (x + 12 * math.sin(x), 742 - h * .5), (x - 8 * math.sin(x), 742 - h)], 34, 1) for x, h in ((156, 90), (182, 150), (210, 190), (240, 140), (268, 96))]; S.peau(un(*fl), (.93, .40, .12), None, None, bord=0, ep=1.0); S.peau(un(*[tr(f, 0, 742 * .45, 0, 1, .55) for f in fl]), 'gaude', None, None, bord=0, ep=.0, net=1); S.peau(tas([trait(droite((x, 742), (x + 6, 706)), 13) for x in (150, 176, 204, 232, 262)]), 'noir', bord=0, ep=.6)
    for i, (x, k) in enumerate(((506, 1.5), (560, 1.1), (604, 1.7), (668, 1.3))): P = tr(cr([(-14, 0, 1), (-22, -20), (-18, -42), (-8, -52), (-12, -60, 1), (12, -60, 1), (8, -52), (18, -42), (22, -20), (14, 0, 1)]), x, 752, 0, k); S.peau(P, ('brique', 'noyer', 'garance', 'noyer')[i], tr(tas([triangles(droite((-18, -34), (18, -34)), 9, 8), points(droite((-18, -22), (18, -22)), 7, 1.6)]), x, 752, 0, k), contour(P, 2), net=.8)
    terre(S, 742, 'noyer', .75, 5, 4); pierreries(S, -10, 90, 760, 6, 3, 'gris'); S.peau(tas([trait(droite((40 + i * 15, 770 - (i % 3) * 13), (110 + i * 15, 772 - (i % 3) * 13)), 11) for i in range(4)]), 'noyer', net=.4)
def rite(S):
    """ponton du marais, nuit : chaque lanterne est un trou dans la nuit"""
    ciel(S, 'nuit', -10, 1100, .62, .36); q = random.Random(4); S.peau(rond(168, 150, 40), 'pastel', None, None, net=.85, ep=.3, flou=2, bord=0); S.peau(rond(186, 140, 36), 'nuit', bord=0, ep=.55, flou=2)
    colline(S, 392, 18, 7, 6, 'nuit', .45, 4)
    for x, y, k, s in ((90, 500, .78, 1), (236, 486, .56, 2), (380, 478, .46, 4), (520, 486, .58, 3), (650, 502, .8, 5)): maison_marais(S, x, y, k, 'indigo', 1.3, .7, -1 if x > 360 else 1, s)
    eau(S, 488, 742, 'indigo', .5, .8, 7, 20)
    L = [(q.uniform(20, 700), 520 + q.random() ** 1.3 * 200) for _ in range(34)]
    for x, y in sorted(L, key=lambda p: p[1]):
        k = .35 + (y - 520) / 200 * .75; P = tr(cr([(-11, 0, 1), (-13, -18), (-8, -28, 1), (8, -28, 1), (13, -18), (11, 0, 1)]), x, y, 0, k); S.peau(P, 'gaude', tr(tas([fente(-3.5, -14, 5, 2, 0), fente(4, -14, 5, 2, 0)]), x, y, 0, k), None, net=1, ep=.55, bord=.6, bl=2.5)
        for i in range(4): S.peau(fente(x + q.uniform(-2, 2), y + (6 + i * 7) * k, (16 - i * 2.5) * k, 3 * k, 0, 0), 'gaude', None, None, net=.75 - i * .15, ep=.4, bord=0)
        S.peau(rect(x - 14 * k, y - 1, 28 * k, 3.4 * k), 'noyer')
    roseaux(S, -20, 130, 760, 330, 26, 'nuit', .8, .8, 8); roseaux(S, 610, 740, 760, 290, 22, 'nuit', .8, .8, 9)
    planches(S, 742, 1060, 'noyer', 1.0, 6); nuit_(S, .10)
    for x in (30, 690): S.peau(rect(x - 12, 640, 24, 230), 'noyer', tas([trait(droite((x - 5, 660), (x - 4, 850)), 1.6)]), contour(rect(x - 12, 640, 24, 230), 2), net=.5); S.peau(un(*[rect(x - 16, 664 + i * 9, 32, 7) for i in range(4)]), 'sable', net=.6)
def conseil(S):
    """halle du pont : moitie brique, moitie natte ; une table qui n'est a personne"""
    S.peau(rect(-20, -20, W + 40, H), 'claire', bord=0, ep=.7)
    for x in range(-10, 360, 60):                                    # mur de brique a gauche
        for y in range(20, 740, 24): S.peau(rect(x + (y // 24 % 2) * 30 + 1.5, y + 1.5, 57, 21), 'brique', bord=.3, bl=3, ep=.52)
    nat = []                                                          # natte tressee a droite
    for i in range(14):
        for j in range(31): x, y = 362 + i * 26, 14 + j * 24; nat.append(tr(rect(-12, -9.5, 24, 19), x + 12, y + 12)); S.peau(nat[-1], 'olive' if (i + j) % 2 else 'sable', tas([trait(droite((x + 2, y + t), (x + 22, y + t)) if (i + j) % 2 else droite((x + 4 + t, y + 3), (x + 4 + t, y + 21)), 1.3) for t in (6, 12, 17)]), None, bord=.4, bl=3, ep=.5)
    f = rect(64, 250, 150, 190); S.peau(f, 'pastel', None, None, net=.95, ep=.5, bord=0); S.peau(moins(rect(52, 238, 174, 214), tas([rect(64 + a * 52, 250 + b * 66, 46, 58) for a in range(3) for b in range(3)])), 'noyer', None, None, net=.3)
    o = rond(560, 344, 92); S.peau(o, 'pastel', None, None, net=.95, ep=.5, bord=0); S.peau(moins(rond(560, 344, 104), rond(560, 344, 92)), 'noyer', points(rond(560, 344, 98), 14, 2)); S.peau(un(*[trait(droite((560 + 92 * math.cos(a), 344 + 92 * math.sin(a)), (560 - 92 * math.cos(a), 344 - 92 * math.sin(a))), 5) for a in (.5, 1.55, 2.6)]), 'noyer')
    for i in range(13): x0, x1 = i * 60 - 24, i * 60 + 36; t = ('garance', 'noyer')[i % 2] if i < 6 else 'os' if i == 6 else ('indigo', 'vert')[i % 2]; P = cr([(x0, -10, 1), (x1, -10, 1), (x1, 92 + 26 * math.sin(i / 12 * math.pi), 1), ((x0 + x1) / 2, 132 + 26 * math.sin(i / 12 * math.pi)), (x0, 92 + 26 * math.sin(i / 12 * math.pi), 1)]); y = 92 + 26 * math.sin(i / 12 * math.pi); S.peau(P, t, tas([losange((x0 + x1) / 2, 60, 7, 16), losange((x0 + x1) / 2, 96, 4, 8)] if i < 6 else [goutte((x0 + x1) / 2, 60, 24, 12), rond((x0 + x1) / 2, 96, 4)]), contour(P, 1.8), net=.85)
    S.peau(rect(346, -10, 28, 760), 'noyer', tas([losange(360, y, 5, 12) for y in range(180, 640, 44)]), contour(rect(346, -10, 28, 760), 2), net=.7)
    planches(S, 742, 1060, 'noyer', .75, 8)
    T = un(rect(150, 640, 420, 22), poly([(190, 660), (214, 660), (204, 770), (184, 770)]), poly([(506, 660), (530, 660), (536, 770), (516, 770)]), rect(196, 712, 330, 9)); S.peau(T, 'sable', tas([trait(droite((162, 651), (556, 650)), 1.8), *[rond(x, 645, 1.8) for x in range(166, 560, 26)]]), contour(T, 2), net=.95)
    for x, t in ((300, 'brique'), (420, 'pastel')): P = tr(cr([(-20, -22, 1), (20, -22, 1), (15, -6), (7, 0, 1), (-7, 0, 1), (-15, -6)]), x, 640, 0, 1.15); S.peau(P, t, None, contour(P, 1.8), net=1)
def camp(S):
    """la berge ou tu dors : terre a gauche, vase et roseaux a droite, le pont au fond"""
    ciel(S, 'gaude', 0, 520, .10, .42); ciel(S, 'pastel', -10, 330, .45, .0); colline(S, 340, 34, 6, 31, 'lie', .30, 5); colline(S, 392, 26, 7, 33, 'olive', .45, 3)
    terrasses(S, -20, 220, 392, 540, 5, 'brique', .5, 1.6, 14, 1)
    for x, y, k, s in ((44, 392, .5, 4), (120, 424, .48, 5)): maison_four(S, x, y, k, 'brique', 1.3, .65, 1, 1, s); fumee(S, x + 16, y - 92, .5, s)
    eau(S, 536, 660, 'pastel', .7, 1.2, 9)
    for x, y, k, s in ((676, 556, .62, 1), (590, 552, .48, 6)): maison_marais(S, x, y, k, 'olive', 1.2, .7, -1, s)
    a = cr([(196, 546), (300, 488), (380, 474), (470, 486), (560, 538), (560, 556, 1), (196, 562, 1)]); ar = [cr([(230 + i * 66, 566, 1), (232 + i * 66, 524 - 16 * math.sin((i + .5) / 5 * math.pi)), (258 + i * 66, 508 - 22 * math.sin((i + .5) / 5 * math.pi)), (282 + i * 66, 524 - 16 * math.sin((i + .5) / 5 * math.pi)), (284 + i * 66, 566, 1)]) for i in range(5)]; S.peau(a, 'noyer', tas(ar), None, flou=1.2, ep=.6)
    arbre(S, 668, 770, 420, 'vert', .5, .8, 12, -1, 1.0); roseaux(S, 470, 640, 740, 190, 34, 'olive', .8, .6, 13)
    terre(S, 726, 'olive', .85, 15, 6); herbe(S, -10, 730, 738, 24, 170, 'vert', 16, .9)
    pierreries(S, 300, 420, 776, 9, 17, 'gris', .8)
def hameau(S):
    """le hameau du gue : murs carres, toits ronds, vapeur des sources"""
    ciel(S, 'cendre', 0, 620, .46, .05); colline(S, 300, 60, 6, 41, 'pastel', .35, 7, None, True); colline(S, 380, 40, 7, 43, 'vert', .28, 5)
    for x, y, k, s in ((90, 470, .7, 1), (640, 462, .72, 2), (230, 500, .62, 3), (500, 506, .64, 4), (360, 476, .5, 5), (40, 640, 1.15, 6), (690, 640, 1.15, 7)):
        fl = 1.6 if k < 1 else .4; q = random.Random(s); w = rect(x - 54 * k, y - 92 * k, 108 * k, 92 * k); g, d = inter(w, rect(x - 60 * k, y - 100 * k, 60 * k, 110 * k)), inter(w, rect(x, y - 100 * k, 60 * k, 110 * k)); po = cr([(x - 14 * k, y, 1), (x - 14 * k, y - 44 * k), (x, y - 58 * k), (x + 14 * k, y - 44 * k), (x + 14 * k, y, 1)]); fe = [rect(x - 44 * k, y - 70 * k, 18 * k, 20 * k), rond(x + 36 * k, y - 60 * k, 10 * k)]
        S.peau(g, 'brique', tas([trait(droite((x - 50 * k + (r % 2) * 8 * k + c * 17 * k, y - 8 * k - r * 11 * k), (x - 40 * k + (r % 2) * 8 * k + c * 17 * k, y - 8 * k - r * 11 * k)), 1.4) for r in range(8) for c in range(3)] + [fe[0]]), None, flou=fl, ep=.75, net=.7 if k > 1 else .3); S.peau(d, 'sable', tas([fente(x + (8 + c * 13) * k, y - (12 + r * 12) * k, 9 * k, 2, 60 * (-1) ** r) for r in range(7) for c in range(4)] + [fe[1]]), None, flou=fl, ep=.8, net=.7 if k > 1 else .3)
        S.peau(po, 'noyer', None, None, flou=fl); t = cr([(x - 76 * k, y - 84 * k, 1), (x - 58 * k, y - 116 * k), (x - 26 * k, y - 146 * k), (x, y - 154 * k), (x + 26 * k, y - 146 * k), (x + 58 * k, y - 116 * k), (x + 76 * k, y - 84 * k, 1), (x, y - 76 * k)]); S.peau(t, 'vert' if s % 2 else 'garance', tas([cr([(x + (-62 + c * 18 + (r % 2) * 9) * k * (1 - r * .16), y - (92 + r * 15) * k), (x + (-55 + c * 18 + (r % 2) * 9) * k * (1 - r * .16), y - (87 + r * 15) * k), (x + (-48 + c * 18 + (r % 2) * 9) * k * (1 - r * .16), y - (92 + r * 15) * k)], False) if 0 else trait(cr([(x + (-62 + c * 18 + (r % 2) * 9) * k * (1 - r * .16), y - (93 + r * 15) * k), (x + (-55 + c * 18 + (r % 2) * 9) * k * (1 - r * .16), y - (87 + r * 15) * k), (x + (-48 + c * 18 + (r % 2) * 9) * k * (1 - r * .16), y - (93 + r * 15) * k)], False), 1.7 * k) for r in range(4) for c in range(7)]), None, flou=fl, ep=.8, net=.7 if k > 1 else .3)
    for x, s in ((300, 1), (380, 2), (452, 3), (180, 4), (560, 5)): fumee(S, x, 660, 1.5, s, 'cendre', 6)
    terre(S, 660, 'olive', .8, 44, 6); B = rond(360, 716, 190, 34); S.peau(B, 'pastel', tas([fente(360 + a, 716 + b, 60, 3, 0, .05) for a, b in ((-90, -8), (20, -14), (90, 4), (-30, 10), (60, 18))]), None, net=.9, ep=1.0)
    q = random.Random(5); [S.peau(tr(cr([(-20, 6), (-18, -8), (-4, -15), (12, -12), (20, 0), (14, 9)]), 360 + 200 * math.cos(a / 24 * 6.283), 718 + 40 * math.sin(a / 24 * 6.283), q.uniform(-14, 14), q.uniform(.7, 1.1)), q.choice(('gris', 'cendre', 'noyer')), None, None, net=.9) for a in range(24)]; herbe(S, -10, 730, 800, 16, 120, 'vert', 46, .8)
def chant(S):
    """la grande harpe de roseaux, a l'aube"""
    ciel(S, 'gaude', 60, 560, .02, .7); ciel(S, 'lie', -10, 380, .42, .0); S.peau(rond(360, 470, 74), 'gaude', None, None, net=.6, ep=.5, flou=3, bord=0); colline(S, 456, 14, 8, 51, 'lie', .4, 4)
    for x, y, k, s in ((70, 520, .5, 1), (650, 520, .52, 2), (560, 510, .4, 3)): maison_marais(S, x, y, k, 'noyer', 1.6, .6, 1, s)
    eau(S, 500, 760, 'pastel', .75, .6, 52, 20)
    c = [(-0, 748), (40, 520), (130, 330), (270, 214), (420, 190), (560, 250), (650, 380), (700, 560), (716, 748)]; A = un(effile(c[:5], 20, 26), effile(c[4:], 26, 20)); M = skia.PathMeasure(cr(c, False), False); L = M.getLength()
    for i in range(17):
        t = .13 + .74 * i / 16; p, _ = M.getPosTan(L * t); x1 = 90 + 540 * i / 16; S.peau(effile([(x1, 750), ((x1 + p.x()) / 2 + 3, (750 + p.y()) / 2), (p.x(), p.y())], 9, 5.5), ('olive', 'sable', 'vert')[i % 3], tas([rect((x1 * (1 - k) + p.x() * k) - 6, 750 * (1 - k) + p.y() * k, 12, 1.8) for k in (.16, .33, .5, .67, .84)]), None, net=.5)
    S.peau(A, 'noyer', tas([gouttes(cr(c, False), 30, 14, 6)]), contour(A, 2), net=.6)
    for i in range(1, 16, 2): t = .06 + .88 * i / 16; p, tt = M.getPosTan(L * t); S.peau(tas([rect(p.x() - 15, p.y() - 13 + j * 7, 30, 5) for j in range(4)]), 'garance', net=.5)
    roseaux(S, -30, 70, 770, 300, 18, 'vert', .9, 0, 54); roseaux(S, 656, 750, 770, 260, 16, 'vert', .9, 0, 55); planches(S, 748, 1060, 'noyer', .7, 56)
def ponton(S, y=742, seed=1):
    paves(S, y, 1060, 'brique', 1.0, seed, -20, 357); planches(S, y, 1060, 'noyer', .8, seed + 1, 363, 740); S.peau(rect(356, y, 8, 320), 'os', bord=0, ep=.6)
def piles(S, y0, m, feu=1):
    for i, (x, h, w) in enumerate(((22, 380, 40), (104, 270, 28), (166, 200, 20), (212, 156, 14))):
        X = x if m > 0 else W - x; k = w / 40
        if m > 0: P = poly([(X - w * .6, y0 + 40 * k), (X + w * .6, y0 + 40 * k), (X + w * .5, y0 - h), (X - w * .5, y0 - h)]); S.peau(P, 'brique', tas([trait(droite((X - w * .42, y0 - h + 20 + r * 22 * k), (X + w * .42, y0 - h + 20 + r * 22 * k)), 1.8) for r in range(int((h - 10) / 22 / k))]), contour(P, 2 * k), net=.6); C = rect(X - w * .72, y0 - h - 12 * k, w * 1.44, 14 * k); S.peau(C, 'noyer', None, None, net=.5); fl = effile([(X, y0 - h - 12 * k), (X + 7 * k, y0 - h - 40 * k), (X - 3 * k, y0 - h - 74 * k)], 34 * k, 1)
        else: P = effile([(X, y0 + 40 * k), (X + 4 * k, y0 - h * .5), (X, y0 - h)], w * .7, w * .5); S.peau(P, 'noyer', tas([trait(droite((X - 3 * k, y0 - h * .9), (X - 2 * k, y0)), 1.6)]), contour(P, 2 * k), net=.6); S.peau(tas([rect(X - w * .5, y0 - h + 18 * k + j * 9 * k, w, 6 * k) for j in range(4)]), 'sable', net=.6)
        if feu and m > 0: S.peau(fl, 'gaude', None, None, net=1, ep=.8, bord=.4)
        elif feu: O = tr(cr([(-14, 0), (-22, 20), (-14, 42), (14, 42), (22, 20), (14, 0)]), X - w * .5, y0 - h + 6 * k, 0, k * 1.1); S.peau(O, 'os', tr(tas([fente(-8, 21, 34, 2.6, 90), fente(8, 21, 34, 2.6, 90)]), X - w * .5, y0 - h + 6 * k, 0, k * 1.1), None, net=1, ep=1)
def pont(S):
    """le milieu du pont, au lever du jour : on voit les deux rives"""
    ciel(S, 'gaude', 100, 600, .0, .55); ciel(S, 'pastel', -10, 440, .55, .0); S.peau(rond(360, 520, 62), 'gaude', None, None, net=.5, ep=.6, flou=3, bord=0); colline(S, 470, 30, 7, 61, 'pastel', .45, 5)
    terrasses(S, -20, 250, 440, 640, 7, 'brique', .55, 1.5, 62, 1); terr = 1
    for x, y, k, s in ((60, 440, .52, 4), (140, 476, .5, 5), (206, 530, .5, 6)): maison_four(S, x, y, k, 'brique', 1.2, .7, 1, 1, s); fumee(S, x + 14 * k * 2, y - 95, .5, s)
    eau(S, 606, 760, 'pastel', .8, 1, 63)
    for x, y, k, s in ((560, 640, .6, 1), (648, 648, .74, 2), (490, 630, .42, 3)): maison_marais(S, x, y, k, 'olive', 1.1, .75, -1, s)
    roseaux(S, 440, 640, 690, 90, 40, 'olive', .7, 1, 64)
    for y, d in ((560, 26), (640, 40)): S.peau(un(trait(ligne((22, y - 60), (104, y - 30 + d * .3), (166, y - 6), (212, y + 14)), 5)), 'noyer', net=.3); S.peau(un(trait(ligne((698, y - 60), (616, y - 20), (554, y - 6), (508, y + 14)), 5)), 'sable', tas([]), None, net=.5)
    ponton(S, 742, 65); piles(S, 742, 1); piles(S, 742, -1)
def nuit(S):
    ciel(S, 'nuit', -10, 1000, .75, .36); colline(S, 430, 40, 7, 71, 'nuit', .5, 4, None, True); S.peau(rond(520, 180, 34), 'os', None, None, net=.7, ep=.6, flou=1.5, bord=0)
    for x, y, k, s in ((40, 520, .6, 4), (130, 560, .55, 5)): maison_four(S, x, y, k, 'nuit', 1.2, .8, 1, 1, s)
    for x, y, k, s in ((580, 620, .62, 1), (672, 628, .78, 2)): maison_marais(S, x, y, k, 'nuit', 1.1, .85, -1, s)
    eau(S, 590, 760, 'nuit', .5, 1, 73); roseaux(S, 420, 620, 690, 100, 34, 'nuit', .8, .8, 74); ponton(S, 742, 75); piles(S, 742, 1); piles(S, 742, -1); nuit_(S, .34)
def titre(S):
    """gostermelik : l'image posee sur le drap avant que la piece commence. Un pont, un arbre plante au milieu, une maison a chaque bout."""
    S.peau(rect(-20, -20, W + 40, H + 40), 'claire', bord=0, ep=.32); rideau(S, 1, 'garance', 74, 1060); rideau(S, -1, 'indigo', 74, 1060)
    A = cr([(96, 700), (200, 636), (360, 606), (520, 636), (624, 700), (640, 764, 1), (560, 764, 1), (548, 720), (508, 686), (466, 720), (456, 764, 1), (430, 764, 1), (416, 708), (360, 664), (304, 708), (290, 764, 1), (264, 764, 1), (254, 720), (212, 686), (172, 720), (160, 764, 1), (80, 764, 1)]); g = inter(A, rect(0, 500, 360, 300)); d = inter(A, rect(360, 500, 360, 300)); up = ligne((104, 706), (204, 650), (358, 620)); S.peau(g, 'brique', tas([perles(ligne((104, 712), (204, 656), (356, 624)), 21, lambda x, y, a: tr(rect(-1, -11, 2, 22), x, y + 4, a)), triangles(ligne((112, 742), (150, 742)), 12, 9)]), contour(g, 2)); S.peau(d, 'noyer', tas([trait(ligne((364, 618), (518, 648), (616, 704)), 2), trait(ligne((364, 630), (516, 662), (610, 716)), 2), gouttes(ligne((566, 744), (630, 744)), 13, 10, 5)]), contour(d, 2))
    maison_four(S, 156, 676, .86, 'garance', 0, .9, 1, 1, 3); maison_marais(S, 566, 676, .82, 'vert', 0, .9, -1, 4, None, 26); arbre(S, 360, 622, 330, 'vert', 0, .9, 31, 1, 1.15)
    for x, y, m, t in ((262, 330, 1, 'indigo'), (470, 300, -1, 'garance'), (408, 226, -1, 'gaude')): b = tr(cr([(-26, 2, 1), (-8, -8), (8, -12), (18, -8), (30, -4, 1), (18, 0), (8, 10), (-6, 8), (-30, 16, 1)]), x, y, 0, 1 if m > 0 else 1); b = b if m > 0 else tr(tr(b, -x, -y, 0, -1, 1), x, y); S.peau(b, t, tas([rond(x + 17 * m, y - 5, 1.8), fente(x - 4 * m, y, 16, 3, -12 * m)]), contour(b, 1.8))
    for i, (x, y) in enumerate(((180, 806), (330, 822), (500, 808))): f = tr(cr([(-24, 0), (-6, -9), (16, 0), (30, -10, 1), (26, 0), (30, 10, 1), (16, 2), (-6, 9)]), x, y, 0, 1 if i % 2 else -1, 1); S.peau(f, ('pastel', 'gaude', 'indigo')[i], tas([rond(x + (16 if i % 2 == 0 else -16), y - 2, 2), *[fente(x + a, y, 8, 2, 80) for a in (-4, 4)]]), contour(f, 1.8))
    for y in (790, 842): S.peau(trait(cr([(80 + i * 35, y + (6 if i % 2 else -6)) for i in range(17)], False), 5), 'pastel')

LIEUX = dict(marche=marche, foyer=foyer, rite=rite, conseil=conseil, camp=camp, hameau=hameau, chant=chant, pont=pont, nuit=nuit, titre=titre)
def rends(n, d, k=1.25):
    S = Scene(W, H, k); LIEUX[n](S); S.drap(.032); S.png(f'{d}/d_{n}.png'); print(n, S.T.shape, S.n, flush=True)
if __name__ == '__main__':
    for n in sys.argv[2:] or LIEUX: rends(n, sys.argv[1])
