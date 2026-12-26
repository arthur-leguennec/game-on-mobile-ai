"""Les neuf marionnettes. Chacune est decoupee en pieces articulees : jambes, bas, buste, tete, machoire, bras, avant-bras (trois mains).
Repere : pieds en y = 0, vers le haut negatif, regard vers la droite.   python3 pantins.py <dossier> [nom ...]"""
import sys, json, math, random
from cuir import *

def contour(P, w=2.6): return inter(trait(P, w * 2), P)
def triangles(P, pas, s, dedans=0): return perles(P, pas, lambda x, y, a: tr(poly([(-s * .55, s * .35), (s * .55, s * .35), (0, -s * .6)]), x, y, a))
def points(P, pas, r): return perles(P, pas, lambda x, y, a: rond(x, y, r))
def losanges(P, pas, r): return perles(P, pas, lambda x, y, a: tr(losange(0, 0, r), x, y, a))
def gouttes(P, pas, l, w): return perles(P, pas, lambda x, y, a: goutte(x, y, l, w, a))
def ligne(*p): return cr(p, False)
def droite(*p): return poly(p, False)

class Piece:
    """une piece = plusieurs peaux cousues ; pivot dans le repere de la figure"""
    def __init__(s, nom, piv, dessin): s.nom, s.piv, s.dessin = nom, piv, dessin
def oeil(x, y, l=30, h=15, a=0, iris=6.2, dec=3):
    am = tr(cr([(-l / 2, 0, 1), (-l * .1, -h / 2), (l * .3, -h * .38), (l / 2, h * .05, 1), (l * .15, h * .45), (-l * .2, h * .4)]), x, y, a); ir = rond(x + dec, y - .5, iris)
    return moins(am, ir), tas([inter(trait(am, 5), am), trait(am, 3.2), rond(x + dec, y - .5, iris)])
def tete(E, os_, teint='nue', oe=(28, -92), oek={}, sourcil=None, rides=(), oreille=(-14, -80, 1), extra=None, narine=None, joue=None):
    def f(S):
        P = cr(os_); h, e = oeil(*oe, **oek); tr_ = [h] + list(rides); enc = [contour(P, 2.3), e]
        if sourcil: enc.append(effile(sourcil, 8, 3))
        if narine: enc.append(fente(narine[0], narine[1], 9, 4, -35))
        if oreille:
            ox, oy, q = oreille; o = tr(cr([(0, 16, 1), (-12, 4), (-13, -12), (0, -18), (9, -8), (5, 6)]), ox, oy, 0, q); enc += [contour(inter(o, P), 2) if 0 else inter(trait(o, 3), P), effile([(ox - 5 * q, oy + 6 * q), (ox - 6 * q, oy - 8 * q), (ox + 3 * q, oy - 9 * q)], 3, 1.5)]
        S.peau(P, teint, tas(tr_), tas(enc), bl=9)
        if joue: S.peau(rond(*joue), (.86, .42, .30), bord=0, flou=5)
        if extra: extra(S)
    return f
def machoire(pts, teint='nue', extra=None):
    def f(S):
        P = cr(pts); S.peau(P, teint, None, contour(P, 2.3), bl=8)
        if extra: extra(S)
    return f

DOIGTS = {
    'ouverte': [((-9, 14), (-15, 44)), ((-3, 16), (-5, 52)), ((4, 16), (5, 52)), ((10, 14), (15, 46)), ((12, 4), (29, 22))],
    'doigt': [((8, 12), (13, 58)), ((-8, 14), (-11, 26)), ((-2, 15), (-3, 29)), ((4, 14), (4, 28)), ((9, 6), (-2, 22))],
    'poing': [((-8, 12), (-8, 24)), ((-1, 13), (-1, 26)), ((6, 13), (6, 26)), ((11, 10), (12, 22)), ((13, 6), (2, 19))] }
def main(S, x, y, forme, teint, s=1.0, coupe=None):
    s *= 1.14
    D = [(tr(trait(droite(a, b), 9.4 if i < 4 else 10.5), x, y, 0, s)) for i, (a, b) in enumerate(DOIGTS[forme]) if coupe != i]; pa = tr(cr([(-9, -8), (9, -8), (15, 6), (12, 20), (-11, 20), (-14, 6)]), x, y, 0, s)
    P = un(pa, *D); enc = [contour(P, 2)]
    for a, b in ([((-4.5, 14), (-9, 40)), ((1, 15), (1, 46)), ((7.5, 14), (11, 40))] if forme == 'ouverte' else [((-5, 13), (-5, 25)), ((2, 13), (2, 26)), ((8, 12), (8, 24))]): enc.append(trait(tr(droite(a, b), x, y, 0, s), 1.7))
    S.peau(P, teint, None, tas(enc), bl=6)
def bras(l, w0, w1, teinte, deco=None):
    """haut du bras : epaule en (0, 0), coude en (0, l)"""
    def f(S):
        P = cr([(-w0, -4), (0, -w0 * 1.05), (w0, -4), (w1 * 1.05, l * .55), (w1, l + 6), (0, l + w1 * .95), (-w1, l + 6), (-w1 * 1.05, l * .5)]); h = deco(P, l) if deco else []
        S.peau(P, teinte, tas(list(h) + [rond(0, l, 1.6)]), contour(P, 2.4))
    return f
def avant(l, w, teinte, peau, forme, manche=.55, evase=1.25, s=1.0, deco=None, coupe=None, sur=None):
    def f(S):
        B = cr([(-w * .78, 0), (0, -w * .8), (w * .78, 0), (w * .66, l * .7), (w * .52, l), (-w * .52, l), (-w * .66, l * .7)]); main(S, 0, l + 4, forme, peau, s, coupe); S.peau(B, peau, None, contour(B, 2))
        if sur: sur(S, l, w)
        if manche:
            m = l * manche; M = cr([(-w, 0), (0, -w), (w, 0), (w * evase, m, 1), (-w * evase, m, 1)]); h = deco(M, m, w) if deco else []; S.peau(M, teinte, tas(list(h) + [rond(0, 0, 1.6)]), contour(M, 2.4))
    return f
def jambe(l, w, haut, bas, pied, ourlet=.6, bande=None, sabot=0):
    """hanche en (0, -l) ; pied en (0, 0)"""
    def f(S):
        J = cr([(-w * .7, -l), (w * .7, -l), (w * .62, -l * .45), (w * .42, -16), (-w * .42, -16), (-w * .66, -l * .42)]); S.peau(J, bas, None, contour(J, 2.2))
        if bande: S.peau(J, bande, tas([tr(rect(-40, 0, 80, 3.4), 0, -y, 14) for y in range(24, int(l * .6), 13)]), None, bord=0, ep=.6)
        C = cr([(-w * .5, -22, 1), (w * .45, -22, 1), (w * .7, -14), (w * 1.75, -7), (w * 1.95, 0, 1), (-w * .6, 0, 1), (-w * .62, -10)]); S.peau(C, pied, tas([points(ligne((-w * .3, -7), (w * 1.3, -4)), 9, 1.5)]), contour(C, 2.2))
        if sabot: S.peau(tas([rect(-w * .5, -2, w * .6, sabot), rect(w * .9, -2, w * .6, sabot)]), 'noyer')
        if ourlet: y = -l * (1 - ourlet); H = cr([(-w, -l, 1), (w, -l, 1), (w * 1.05, y, 1), (-w * 1.05, y, 1)]); S.peau(H, haut, tas([points(droite((-w * .9, y - 8), (w * .95, y - 8)), 8, 1.7)]), contour(H, 2.4))
    return f
def frange(x0, x1, y, l, n, r=None, seed=1):
    q = random.Random(seed); return tas([effile([(x0 + (x1 - x0) * (i + .5) / n, y), (x0 + (x1 - x0) * (i + .5) / n + q.uniform(-2, 2), y + l * q.uniform(.75, 1.1))], .8, 3.4) for i in range(n)])

G = {}
# ================================================================= ORDA : ancienne des terrasses. Haute coiffe, nez en bec, tablier de four.
def orda():
    def bas(S):
        P = cr([(-44, -322, 1), (46, -322, 1), (66, -200), (84, -62, 1), (-88, -58, 1), (-64, -200)]); z = droite((-86, -70), (80, -74)); S.peau(P, 'garance', tas([triangles(tr(z, 0, -4), 13, 11), points(tr(z, 0, -22), 9, 1.9), triangles(tr(z, 0, -40), 26, 8), *[effile([(x, -290), (x * 1.5, -200), (x * 1.75, -128)], 1.2, 4.5) for x in (-38, -22, 38)]]), contour(P))
        T = cr([(-16, -318, 1), (44, -318, 1), (58, -210), (62, -118, 1), (24, -104, 1), (-20, -116, 1)]); S.peau(T, 'noyer', tas([losanges(droite((-12, -126), (22, -115), (56, -128)), 12, 3), *[losange(14 + 2 * i, -270 + 34 * i, 5 + i * .6, 11) for i in range(4)], *[losange(14 + 2 * i + d, -253 + 34 * i, 2.6) for i in range(4) for d in (-13, 13)]]), contour(T), ep=.8)
    def buste(S):
        P = cr([(-34, -506), (-8, -520), (26, -512), (40, -470), (38, -410), (52, -330), (48, -314, 1), (-48, -314, 1), (-46, -360), (-48, -440)]); S.peau(P, 'noyer', tas([effile([(12, -500), (30, -430), (30, -340)], 3, 1.5), losanges(droite((-42, -326), (44, -326)), 12, 3), *[fente(-22, y, 22, 3, 68) for y in (-470, -446, -422, -398)]]), contour(P), ep=.75)
        C = cr([(-34, -512), (-18, -540, 1), (30, -534, 1), (38, -508), (20, -488), (-14, -486)]); S.peau(C, 'gaude', tas([triangles(ligne((-26, -508), (0, -500), (30, -508)), 11, 8)]), contour(C))
        K = cr([(-50, -352, 1), (52, -350, 1), (54, -330, 1), (-51, -330, 1)]); S.peau(K, 'garance', tas([points(droite((-46, -341), (50, -340)), 9, 2)]), contour(K, 2)); S.peau(rond(20, -341, 13), 'gaude', tas([rond(20, -341, 5)]), contour(rond(20, -341, 13), 2))
    def coiffe(S):
        nat = [tr(cr([(-6, 0), (6, 0), (9, 14), (0, 26), (-9, 14)]), -52 - i * 1.5, -68 + i * 21, 4) for i in range(9)]; S.peau(un(*nat), 'os', tas([fente(-52 - i * 1.5, -56 + i * 21, 11, 2.4, 60) for i in range(9)]), contour(un(*nat), 1.8)); S.peau(rect(-71, 118, 12, 10), 'garance')
        V = cr([(-58, -128, 1), (-46, -60), (-60, 10), (-34, 4), (-26, -70), (-20, -124, 1)]); S.peau(V, 'noyer', tas([fente(-44, y, 14, 2.6, 80) for y in range(-104, -6, 16)]), contour(V), ep=.8)
        H = cr([(-60, -112, 1), (54, -122, 1), (46, -190), (58, -262, 1), (-66, -254, 1), (-52, -190)]); S.peau(H, 'garance', tas([losange(-5 + d, -186, 6, 15) for d in (-36, -18, 0, 18, 36)] + [losange(-5 + d, -186, 2.6) for d in (-27, -9, 9, 27)] + [triangles(droite((-52, -218), (46, -224)), 12, 9)]), contour(H))
        for y0, y1, t in ((-136, -114, 'gaude'), (-262, -240, 'noyer')): B = cr([(-61, y0 + 6, 1), (54, y0 - 3, 1), (56, y1 - 6, 1), (-62, y1 + 3, 1)]); S.peau(B, t, tas([points(droite((-56, (y0 + y1) / 2 + 4), (50, (y0 + y1) / 2 - 4)), 10, 2.3)]), contour(B, 2))
    t = tete(None, [(-30, 14), (-50, -30), (-56, -90), (-36, -136), (10, -146), (44, -130), (49, -108), (47, -94), (66, -78), (80, -54), (74, -45), (52, -46, 1), (55, -38), (46, -32, 1), (24, -24), (12, 14)], 'nue', (24, -90), dict(l=27, h=11, a=6, iris=5.4), [(8, -104), (26, -110), (45, -102)],
        [fente(6, -88, 13, 2, 20), fente(6, -82, 12, 2, -8), effile([(48, -52), (38, -36), (34, -20)], 2.6, 1), effile([(30, -74), (18, -62), (14, -48)], 1, 2.2), fente(34, -118, 26, 1.8, -8)], (-18, -76, 1.05), coiffe, (62, -50))
    m = machoire([(48, -33, 1), (52, -26), (46, -18), (54, -2), (46, 8), (18, 12), (-8, 0), (-16, -26), (14, -40)], 'nue', lambda S: S.peau(effile([(44, 4), (28, 9), (12, 6)], 1, 1), 'noir'))
    d = lambda P, l: [triangles(droite((-13, l * .35), (13, l * .35)), 10, 7), fente(-3, l * .62, 34, 3, 86)]
    a = lambda f: avant(80, 15, 'garance', 'nue', f, .74, 1.7, 1, lambda M, h, w: [triangles(droite((-w * 1.5, h - 8), (w * 1.5, h - 8)), 9, 7), fente(0, h * .4, 26, 3, 88)])
    return dict(h=790, legs=(jambe(150, 17, 'noyer', 'noyer', 'noir', 0), -18, 20, 150), bas=(bas, (0, -322)), buste=(buste, (0, -322)), tete=(t, (2, -528)), mach=(m, (-6, -26)), bras=(bras(98, 23, 17, 'noyer', d), (-6, -486)), av=(a, 98))

# ================================================================= KESH : vingt ans, oreilles decollees, bandeau, tunique courte, brulure au poignet.
def kesh():
    def bas(S):
        P = cr([(-36, -336, 1), (36, -336, 1), (50, -250), (58, -196, 1), (30, -206, 1), (8, -190, 1), (-18, -206, 1), (-52, -192, 1), (-46, -260)]); S.peau(P, 'noir', tas([losanges(ligne((-44, -210), (0, -214), (50, -212)), 13, 3.2), *[effile([(x, -318), (x * 1.3, -236)], 1, 4) for x in (-24, -8, 10, 26)]]), contour(P), ep=.62)
    def buste(S):
        P = cr([(-30, -520), (0, -532), (26, -522), (38, -480), (30, -400), (38, -330, 1), (-38, -330, 1), (-34, -400), (-42, -470)]); S.peau(P, 'brique', tas([triangles(ligne((14, -512), (22, -450), (18, -345)), 13, 9), *[fente(-18, y, 24, 2.6, 60) for y in range(-486, -350, 22)]]), contour(P))
        E = cr([(-40, -520, 1), (-16, -532, 1), (40, -350), (38, -330, 1), (14, -330, 1)]); S.peau(E, 'noir', tas([points(droite((-26, -518), (28, -346)), 12, 2.4)]), contour(E), ep=.6)
        K = cr([(-40, -346, 1), (40, -346, 1), (41, -326, 1), (-40, -326, 1)]); S.peau(K, 'noyer', tas([losanges(droite((-36, -336), (38, -336)), 13, 2.8)]), contour(K, 2)); S.peau(cr([(16, -330, 1), (28, -330, 1), (34, -276), (26, -262), (18, -280)]), 'noyer', tas([fente(25, -290, 22, 3, 80)]), None)
    def ch(S):
        c = cr([(-34, -52), (-58, -78), (-60, -118), (-34, -152), (8, -160), (38, -148), (52, -124, 1), (20, -128), (-8, -112), (-20, -78), (-20, -56)]); S.peau(c, 'noir', tas([effile([(-46 + i * 11, -146 + abs(i - 3) * 5), (-50 + i * 9, -112), (-42 + i * 6, -80)], .6, 2) for i in range(6)]), None, ep=.7)
        for i in range(5): S.peau(effile([(-20 + i * 14, -152), (-26 + i * 16, -168), (-18 + i * 18, -180)], 11, 1), 'noir', ep=.75)
        b = cr([(-60, -118, 1), (54, -136, 1), (54, -118, 1), (-58, -98, 1)]); S.peau(b, 'garance', tas([triangles(droite((-52, -107), (50, -126)), 12, 8)]), contour(b, 2)); q = un(cr([(-56, -112, 1), (-90, -98), (-104, -62, 1), (-88, -70), (-60, -98)]), cr([(-56, -112, 1), (-84, -122), (-112, -106, 1), (-90, -104), (-60, -100)])); S.peau(q, 'garance', tas([fente(-84, -86, 26, 2.4, -50)]), contour(q, 2))
    t = tete(None, [(-24, 14), (-44, -36), (-54, -92), (-34, -138), (10, -148), (44, -134), (50, -110), (46, -96), (58, -76), (70, -60), (64, -50), (50, -50, 1), (54, -42), (47, -35, 1), (22, -26), (14, 14)], 'nue', (25, -92), dict(l=30, h=15, iris=6.6), [(8, -113), (26, -112), (47, -102)], [effile([(22, -62), (14, -50), (16, -38)], 1, 2)], (-20, -80, 1.45), ch, (55, -55))
    m = machoire([(48, -36, 1), (53, -29), (46, -21), (52, -6), (40, 6), (12, 8), (-12, -8), (-16, -32), (14, -44)], 'nue', lambda S: S.peau(tas([rond(random.Random(5 + i).uniform(4, 44), random.Random(50 + i).uniform(-10, 5), 1) for i in range(26)]), 'noir'))
    d = lambda P, l: [fente(4, l * .5, 44, 2.6, 88), points(droite((-13, l * .22), (13, l * .22)), 8, 1.8)]
    brul = lambda S, l, w: S.peau(cr([(-7, l * .5), (4, l * .44), (8, l * .7), (1, l * .92), (-7, l * .8)]), (.62, .26, .18), tas([rond(-1, l * .6, 1.4), rond(3, l * .74, 1.6), rond(-3, l * .8, 1.2)]), None, bord=.2)
    a = lambda f: avant(88, 13, 'brique', 'nue', f, .3, 1.15, 1, lambda M, h, w: [points(droite((-w, h - 5), (w, h - 5)), 7, 1.6)], None, brul)
    return dict(h=760, legs=(jambe(250, 21, 'noyer', 'noyer', 'noir', .52, 'claire'), -15, 14, 250), bas=(bas, (0, -336)), buste=(buste, (0, -336)), tete=(t, (0, -536)), mach=(m, (-8, -28)), bras=(bras(102, 19, 14, 'brique', d), (-6, -496)), av=(a, 102))

# ================================================================= BRUM : potier. Ventre, barbe peignee, toque carree, un doigt en moins.
def brum():
    def bas(S):
        P = cr([(-66, -300, 1), (74, -300, 1), (84, -200), (76, -120, 1), (-72, -116, 1), (-80, -210)]); S.peau(P, 'brique', tas([triangles(droite((-68, -130), (72, -134)), 15, 11), *[effile([(x, -280), (x * 1.08, -170)], 1.4, 5) for x in (-56, -40, 62)]]), contour(P))
        T = cr([(-30, -316, 1), (76, -316, 1), (90, -220), (72, -96), (20, -84), (-28, -100), (-40, -200)]); S.peau(T, 'noyer', tas([points(ligne((-32, -110), (20, -96), (70, -108)), 10, 2.2), rond(24, -196, 15), *[tr(fente(0, -28, 15, 5, 90), 24, -196, i * 30) for i in range(12)], *[tr(rond(0, -46, 2.4), 24, -196, i * 15) for i in range(24)]]), tas([contour(T), rond(24, -196, 6)]), ep=.75)
        S.peau(tas([cr([(-14, -140), (6, -150), (20, -138), (2, -128)]), cr([(48, -250), (60, -258), (66, -244), (54, -240)])]), 'claire', bord=.1, flou=1.2)
    def buste(S):
        P = cr([(-44, -470), (-12, -492), (34, -484), (62, -440), (84, -370), (86, -318), (76, -292, 1), (-68, -292, 1), (-76, -340), (-66, -420)]); S.peau(P, 'gaude', tas([*[tr(tas([triangles(droite((-54, 0), (54, 0)), 12, 8)]), 4 + i * 4, -440 + i * 30, 0) for i in range(4)]]), contour(P))
        for x0, x1 in ((-36, -14), (34, 50)): B = cr([(x0, -484, 1), (x0 + 13, -486, 1), (x1 + 12, -306, 1), (x1 - 4, -306, 1)]); S.peau(B, 'noyer', tas([rond((x0 + x1) / 2 + 9, -330, 3)]), contour(B, 2), ep=.8)
    def ch(S):
        H = cr([(-58, -112, 1), (56, -122, 1), (66, -172, 1), (-2, -164), (-72, -168, 1)]); S.peau(H, 'garance', tas([losange(-2 + d, -140, 6, 12) for d in (-40, -20, 0, 20, 40)]), contour(H)); B = cr([(-60, -122, 1), (57, -132, 1), (58, -112, 1), (-60, -100, 1)]); S.peau(B, 'noir', tas([points(droite((-54, -111), (52, -121)), 11, 2.2)]), None, ep=.6)
    t = tete(None, [(-40, 16), (-58, -30), (-60, -90), (-38, -132), (12, -142), (48, -128), (54, -108), (52, -94), (66, -84), (82, -66), (78, -50), (60, -46), (54, -50, 1), (58, -40), (48, -34, 1), (20, -26), (10, 16)], 'nue', (28, -92), dict(l=26, h=13, iris=6), [(8, -108), (28, -117), (50, -104)], [fente(8, -92, 13, 2, 30), fente(8, -86, 13, 2, 0), fente(9, -80, 12, 2, -30)], (-20, -78, 1.1), ch, (66, -54), (34, -62, 15))
    def barbe(S):
        P = cr([(56, -46, 1), (64, -34), (62, 0), (70, 34), (56, 66, 1), (46, 40), (38, 72, 1), (28, 44), (16, 66, 1), (8, 34), (-8, 46, 1), (-14, 8), (-26, -40), (-14, -58), (4, -36), (26, -30)]); S.peau(P, 'noir', tas([effile([(-12 + i * 9, -20 - (i > 5) * 6), (-8 + i * 9.4, 10), (-6 + i * 9.6 + (i % 2) * 3, 36 + (i % 3) * 8)], 1, 3.4) for i in range(8)] + [fente(50, -34, 14, 3.4, -10)]), None, ep=.75)
    m = machoire([(48, -36, 1), (54, -28), (46, -18), (50, 0), (30, 10), (0, 4), (-14, -24), (14, -44)], 'nue', barbe)
    d = lambda P, l: [triangles(droite((-20, l * .5), (20, l * .5)), 12, 9)]
    a = lambda f: avant(80, 18, 'gaude', 'nue', f, .32, 1.15, 1.18, None, 3 if f == 'ouverte' else None)
    return dict(h=690, legs=(jambe(150, 24, 'noyer', 'noyer', 'noir', .5), -26, 26, 150), bas=(bas, (0, -300)), buste=(buste, (0, -300)), tete=(t, (6, -496)), mach=(m, (-8, -28)), bras=(bras(90, 27, 20, 'gaude', d), (-14, -452)), av=(a, 90))

# ================================================================= TAM : huit ans, capuche pointue rapiecee, genou croûté.
def tam():
    def bas(S):
        P = cr([(-30, -178, 1), (30, -178, 1), (48, -96, 1), (-50, -92, 1)]); S.peau(P, 'gaude', tas([triangles(droite((-46, -103), (45, -107)), 11, 9), effile([(-14, -168), (-20, -120)], 1, 3.6), effile([(14, -168), (18, -122)], 1, 3.6)]), contour(P)); R = poly([(6, -150), (30, -154), (33, -130), (10, -126)]); S.peau(R, 'garance', None, tas([contour(R, 1.4), *[trait(droite((x, -156), (x + 1, -149)), 1.5) for x in (10, 17, 24)], *[trait(droite((x, -130), (x + 1, -123)), 1.5) for x in (14, 21, 28)]]))
    def buste(S):
        P = cr([(-26, -294), (0, -304), (26, -294), (32, -240), (34, -172, 1), (-34, -172, 1), (-34, -240)]); S.peau(P, 'garance', tas([*[losange(4, y, 4.5, 9) for y in (-272, -246, -220, -194)], points(droite((-30, -182), (30, -182)), 9, 1.8)]), contour(P))
    def ch(S):
        H = cr([(-54, 2, 1), (-60, -60), (-50, -112), (-34, -152), (-58, -196, 1), (-6, -160), (34, -124), (50, -96, 1), (22, -108), (-2, -94), (-14, -58), (-14, -10, 1)]); S.peau(H, 'brique', tas([points(ligne((44, -102), (14, -116), (-10, -98), (-23, -58), (-22, -12)), 9, 2), *[fente(-42 + i * 2, -40 - i * 26, 20, 3, 70 + i * 6) for i in range(4)]]), contour(H)); R = poly([(-44, -116), (-22, -126), (-14, -104), (-36, -94)]); S.peau(R, 'vert', None, tas([contour(R, 1.4)] + [trait(droite((-42 + i * 7, -120 - i * 2.6), (-40 + i * 7, -112 - i * 2.6)), 1.4) for i in range(4)])); S.peau(rond(-59, -198, 8), 'gaude', tas([rond(-59, -197, 2.4)]), None)
        for i in range(4): S.peau(effile([(20 + i * 7, -112 + i * 3), (26 + i * 8, -98), (24 + i * 8, -88 + i)], 7, 1), 'noyer', ep=.9)
    t = tete(None, [(-18, 12), (-44, -30), (-50, -80), (-34, -120), (6, -132), (40, -118), (48, -92), (45, -76), (52, -66), (62, -56), (56, -46), (45, -44, 1), (49, -37), (42, -31, 1), (18, -24), (12, 12)], 'nue', (24, -76), dict(l=30, h=19, iris=7.6, dec=4), [(10, -95), (24, -99), (40, -93)], [], None, ch, (49, -50), (22, -48, 13))
    m = machoire([(42, -32, 1), (47, -26), (41, -18), (43, -4), (28, 6), (4, 6), (-12, -10), (-12, -30), (14, -40)], 'nue', None)
    d = lambda P, l: [points(droite((-10, l * .6), (10, l * .6)), 7, 1.6)]
    a = lambda f: avant(46, 11, 'garance', 'nue', f, .5, 1.3, .74, None)
    return dict(h=500, legs=(jambe(120, 13, 'noyer', 'nue', 'noyer', 0), -13, 13, 120), bas=(bas, (0, -178)), buste=(buste, (0, -178)), tete=(t, (0, -304)), mach=(m, (-6, -24)), bras=(bras(56, 15, 11.5, 'garance', d), (-3, -276)), av=(a, 56))

# ================================================================= ILVE : porte-parole du marais. Long cou, chapeau-disque a cordelettes, cape de roseau.
def ilve():
    def bas(S):
        P = cr([(-34, -340, 1), (34, -340, 1), (50, -220), (74, -90), (78, -50, 1), (40, -42), (0, -48), (-40, -42), (-80, -52, 1), (-66, -120), (-46, -230)]); v = [ligne((-74, -78 - d), (-40, -70 - d), (0, -78 - d), (40, -70 - d), (72, -80 - d)) for d in (0, 24, 48)]; S.peau(P, 'indigo', tas([gouttes(v[0], 15, 12, 6), points(v[1], 10, 2.2), *[trait(v[2], 2.6, False)], *[effile([(x, -322), (x * 1.2, -240), (x * 1.8, -146)], 1, 5) for x in (-26, -10, 8, 26)]]), contour(P), ep=.8)
    def buste(S):
        P = cr([(-24, -516), (0, -526), (22, -516), (32, -470), (26, -400), (36, -330, 1), (-36, -330, 1), (-30, -410), (-34, -470)]); S.peau(P, 'pastel', tas([gouttes(ligne((14, -500), (20, -440), (18, -350)), 17, 11, 6)]), contour(P)); K = cr([(-37, -350), (0, -344), (37, -350), (38, -330), (0, -324), (-38, -330)]); S.peau(K, 'os', tas([points(ligne((-34, -340), (0, -334), (34, -340)), 9, 1.8)]), contour(K, 1.8))
        C = cr([(-34, -524), (0, -538), (30, -526), (46, -470), (40, -420, 1), (14, -432), (-20, -404), (-58, -380, 1), (-58, -450)]); fr = [effile([(-26 + i * 7, -508 + abs(i - 3) * 2), (-40 + i * 10.4, -450), (-54 + i * 12.6, -386 - i * 5)], 1, 3.8) for i in range(8)]; S.peau(C, 'olive', tas(fr), contour(C, 2)); S.peau(cr([(-28, -520), (0, -530), (28, -520), (30, -508), (0, -516), (-30, -508)]), 'vert', tas([points(ligne((-24, -515), (0, -523), (26, -515)), 8, 1.7)]), None)
    def ch(S):
        c = cr([(-28, 16, 1), (-48, -20), (-58, -80), (-40, -124), (30, -126), (44, -118, 1), (6, -112), (-14, -80), (-12, -30), (-10, 30, 1), (-22, 60, 1)]); S.peau(c, 'noir', tas([effile([(-30 + i * 5, -112), (-42 + i * 7, -70), (-34 + i * 6, 6)], 1, 2.4) for i in range(4)]), None, ep=.7)
        for x, l in ((-92, 60), (-76, 84), (88, 48), (74, 70)): S.peau(tas([rect(x - .9, -140, 1.8, l)] + [rond(x, -140 + l + 5 - j * 13, 4.2, 5.2) for j in range(3)]), 'garance' if x < 0 and l > 70 else 'os')
        H = cr([(-116, -136), (-60, -164), (-20, -184), (0, -196, 1), (22, -184), (62, -164), (112, -140), (96, -128), (0, -120), (-98, -124)]); ry = [effile([(0 + d * .12, -186), (d * .6, -156), (d, -136)], 1, 4.2) for d in range(-90, 100, 18)]; S.peau(H, 'pastel', tas(ry + [points(ligne((-104, -131), (0, -127), (100, -134)), 9, 1.7)]), contour(H)); S.peau(cr([(-22, -178), (0, -204), (22, -178), (0, -172)]), 'indigo', tas([rond(0, -186, 3)]), None)
    t = tete(None, [(-20, 34), (-26, 6), (-48, -36), (-54, -90), (-34, -134), (8, -142), (38, -130), (46, -108), (45, -92), (54, -74), (64, -57), (57, -50), (46, -49, 1), (50, -42), (43, -35, 1), (22, -26), (16, 6), (14, 34)], 'claire', (24, -88), dict(l=32, h=12, a=-3, iris=5.8), [(6, -106), (24, -112), (43, -104)], [effile([(24, -66), (17, -56), (18, -44)], 1, 1.8)], (-14, -74, .9), ch, (51, -54))
    m = machoire([(44, -36, 1), (48, -30), (41, -23), (45, -8), (33, 3), (8, 2), (-10, -16), (-12, -34), (14, -42)], 'claire')
    d = lambda P, l: [gouttes(droite((-2, l * .2), (0, l * .85)), 16, 10, 6)]
    a = lambda f: avant(90, 13, 'indigo', 'claire', f, .8, 2.0, .95, lambda M, h, w: [gouttes(droite((-w * 1.7, h - 9), (w * 1.7, h - 9)), 11, 9, 5), fente(4, h * .45, 34, 2.8, 84)])
    return dict(h=770, legs=(jambe(150, 15, 'noyer', 'claire', 'olive', 0, None, 10), -16, 18, 150), bas=(bas, (0, -340)), buste=(buste, (0, -340)), tete=(t, (0, -552)), mach=(m, (-6, -26)), bras=(bras(100, 18, 14, 'pastel', d), (-5, -490)), av=(a, 100))

# ================================================================= DOVAN : batelier. Large, nez casse, moustache, jambes nues, corde en bandouliere.
def dovan():
    def bas(S):
        P = cr([(-46, -330, 1), (48, -330, 1), (56, -260), (62, -190), (30, -196, 1), (4, -214, 1), (-24, -194, 1), (-60, -190), (-54, -260)]); S.peau(P, 'vert', tas([gouttes(ligne((-52, -206), (-24, -210), (4, -226), (30, -210), (56, -206)), 14, 10, 5), *[effile([(x, -312), (x * 1.1, -238)], 1, 4) for x in (-34, -16, 22, 40)]]), contour(P))
    def buste(S):
        P = cr([(-42, -508), (-6, -524), (34, -512), (54, -462), (48, -390), (50, -324, 1), (-48, -324, 1), (-50, -390), (-58, -454)]); S.peau(P, 'os', tas([*[gouttes(ligne((-44, y), (0, y + 8), (46, y)), 15, 10, 5) for y in (-440, -404, -368)]]), contour(P))
        G_ = cr([(-46, -506, 1), (-14, -522, 1), (-6, -440), (-14, -322, 1), (-52, -322, 1), (-56, -440)]); S.peau(G_, 'vert', tas([points(ligne((-14, -508), (-12, -440), (-20, -334)), 10, 2), *[fente(-34, y, 24, 3, 70) for y in range(-480, -340, 24)]]), contour(G_))
        co = [ligne((-40 + i * 7, -512 + i * 2), (6 + i * 7, -430), (44 + i * 5, -340 - i * 6)) for i in range(3)]; S.peau(un(*[trait(c, 7) for c in co]), 'gaude', None, tas([perles(c, 7, lambda x, y, a: tr(rect(-.7, -4, 1.4, 8), x, y, a + 35)) for c in co]))
        K = cr([(-51, -344), (0, -338), (51, -344), (52, -322), (0, -316), (-51, -322)]); S.peau(K, 'garance', tas([points(ligne((-46, -333), (0, -327), (46, -333)), 10, 2)]), contour(K, 2)); S.peau(cr([(-30, -328), (-16, -328), (-12, -280), (-26, -262, 1), (-36, -286)]), 'garance', tas([fente(-24, -296, 28, 3, 86)]), contour(cr([(-30, -328), (-16, -328), (-12, -280), (-26, -262, 1), (-36, -286)]), 2))
    def ch(S):
        c = cr([(-30, 2), (-54, -40), (-60, -92), (-46, -124), (20, -132), (-6, -108), (-18, -78), (-22, -40)]); S.peau(c, 'noyer', tas([effile([(-46 + i * 9, -112), (-48 + i * 7, -70), (-38 + i * 4, -22)], 1, 2.6) for i in range(3)]), None)
        H = cr([(-62, -106), (-54, -146), (-14, -172), (28, -164), (50, -132), (52, -114), (0, -110)]); S.peau(H, 'indigo', tas([gouttes(ligne((-52, -122), (0, -126), (44, -126)), 14, 12, 6), points(ligne((-40, -146), (-6, -156), (30, -148)), 10, 2)]), contour(H), ep=.85); S.peau(rond(-12, -174, 8), 'gaude')
        mo = cr([(56, -50, 1), (40, -48), (16, -34), (2, -16, 1), (28, -26), (50, -34), (66, -30, 1), (64, -44)]); S.peau(mo, 'noyer', tas([effile([(50, -44), (30, -36), (14, -26)], 1, 2)]), None, ep=1.3)
    t = tete(None, [(-32, 16), (-52, -30), (-58, -90), (-36, -132), (10, -142), (46, -130), (53, -108), (48, -96), (66, -86), (62, -74), (76, -58), (70, -48), (52, -48, 1), (56, -40), (48, -34, 1), (22, -26), (12, 16)], 'claire', (26, -93), dict(l=28, h=14, a=4, iris=6.2), [(6, -108), (26, -116), (50, -106)], [fente(4, -90, 13, 2, 20), fente(5, -84, 13, 2, -10)], (-20, -76, 1.1), ch, (60, -53))
    m = machoire([(48, -36, 1), (54, -28), (47, -20), (56, -2), (44, 10), (12, 12), (-14, -4), (-16, -30), (14, -44)], 'claire', lambda S: S.peau(tas([rond(random.Random(7 + i).uniform(2, 48), random.Random(70 + i).uniform(-12, 8), 1.1) for i in range(34)]), 'noyer'))
    d = lambda P, l: [points(droite((-15, l * .8), (15, l * .8)), 8, 2), fente(0, l * .4, 40, 3, 86)]
    a = lambda f: avant(88, 16.5, 'os', 'claire', f, .22, 1.1, 1.15, None)
    return dict(h=745, legs=(jambe(250, 24, 'vert', 'claire', 'claire', .42), -20, 20, 250), bas=(bas, (0, -330)), buste=(buste, (0, -330)), tete=(t, (2, -526)), mach=(m, (-8, -28)), bras=(bras(98, 24, 18, 'os', d), (-10, -484)), av=(a, 98))

# ================================================================= LIO : neuf ans, panier retourne sur la tete, bottes trop grandes, taches de son.
def lio():
    def bas(S):
        P = cr([(-28, -190, 1), (28, -190, 1), (40, -130), (44, -100, 1), (20, -94), (0, -100), (-20, -94), (-44, -100, 1), (-38, -140)]); S.peau(P, 'pastel', tas([gouttes(ligne((-38, -110), (-18, -106), (0, -112), (18, -106), (38, -110)), 12, 9, 5), effile([(-12, -180), (-16, -128)], 1, 3.4), effile([(12, -180), (16, -128)], 1, 3.4)]), contour(P))
    def buste(S):
        P = cr([(-24, -304), (0, -314), (24, -304), (31, -250), (31, -184, 1), (-31, -184, 1), (-32, -250)]); S.peau(P, 'os', tas([*[fente(2, y, 40, 3, 0) for y in (-284, -268, -252, -236, -220, -204)]]), contour(P)); S.peau(cr([(-26, -300), (-12, -310), (22, -196), (10, -188)]), 'olive', None, contour(cr([(-26, -300), (-12, -310), (22, -196), (10, -188)]), 1.8)); S.peau(cr([(6, -206), (30, -210), (34, -176), (12, -168)]), 'olive', tas([rond(21, -190, 3)]), contour(cr([(6, -206), (30, -210), (34, -176), (12, -168)]), 1.8))
    def ch(S):
        for i in range(6): S.peau(effile([(-46 + i * 5, -84), (-52 + i * 5, -50), (-46 + i * 4, -22 + (i % 2) * 8)], 9, 2), 'noyer', ep=.9)
        for i in range(4): S.peau(effile([(8 + i * 9, -106), (18 + i * 8, -96), (20 + i * 7, -84)], 8, 1), 'noyer', ep=.9)
        H = cr([(-62, -92), (-58, -128), (-36, -156), (4, -164), (36, -150), (54, -120), (56, -98), (0, -90)]); tr_ = []
        for j in range(4):
            for i in range(10): x = -50 + i * 11 + (j % 2) * 5.5; y = -104 - j * 13; tr_.append(rond(x * (1 - j * .1), y - (1 - (x / 58) ** 2) * 3, 3.6, 2.6))
        S.peau(H, 'gaude', inter(tas(tr_), rentre(H, 5)), contour(H)); B = cr([(-68, -96), (0, -92), (62, -102), (62, -90), (0, -80), (-68, -84)]); S.peau(B, 'noyer', tas([points(ligne((-60, -90), (0, -86), (56, -95)), 9, 1.6)]), None)
    t = tete(None, [(-18, 12), (-42, -28), (-48, -78), (-32, -118), (6, -128), (38, -114), (45, -90), (43, -76), (50, -66), (59, -58), (54, -48), (43, -46, 1), (47, -39), (40, -32, 1), (18, -24), (12, 12)], 'claire', (23, -74), dict(l=28, h=17, iris=7.2, dec=4), [(10, -90), (24, -93), (38, -88)], [rond(x, y, 1.3) for x, y in ((24, -56), (31, -53), (37, -58), (30, -61), (18, -52), (25, -49), (35, -50))], (-14, -66, .95), ch, (47, -51))
    m = machoire([(41, -33, 1), (45, -27), (39, -19), (41, -5), (27, 5), (4, 5), (-12, -10), (-12, -30), (14, -40)], 'claire')
    a = lambda f: avant(48, 10.5, 'os', 'claire', f, .6, 1.3, .72, lambda M, h, w: [fente(0, h * .3, 12, 2, 0), fente(0, h * .6, 14, 2, 0)])
    return dict(h=478, legs=(jambe(128, 13, 'noyer', 'claire', 'noyer', 0), -13, 13, 128), bas=(bas, (0, -190)), buste=(buste, (0, -190)), tete=(t, (0, -314)), mach=(m, (-6, -24)), bras=(bras(56, 14, 11, 'os', lambda P, l: [fente(0, l * k, 15, 2.2, 0) for k in (.2, .42, .64)]), (-3, -286)), av=(a, 56))

# ================================================================= MAOUE : chanteuse, tres vieille, dos rond, chignon en spirale, menton en galoche.
def maoue():
    def bas(S):
        P = cr([(-50, -300, 1), (30, -300, 1), (48, -200), (62, -60), (64, -40, 1), (0, -46), (-72, -40, 1), (-66, -160)]); v = lambda d: ligne((-66, -62 - d), (-20, -68 - d), (20, -62 - d), (58, -68 - d)); S.peau(P, 'lie', tas([gouttes(v(0), 14, 12, 6), points(v(20), 9, 2), gouttes(v(40), 28, 14, 7), *[effile([(x, -286), (x * 1.3 - 2, -190), (x * 1.5, -132)], 1, 5) for x in (-36, -18, 4, 20)]]), contour(P), ep=.85)
    def buste(S):
        P = cr([(-44, -440), (-14, -462), (24, -448), (38, -400), (32, -340), (32, -290, 1), (-52, -290, 1), (-66, -340), (-62, -400)]); S.peau(P, 'indigo', tas([gouttes(ligne((22, -430), (26, -380), (20, -306)), 16, 10, 5)]), contour(P), ep=.85)
        C = cr([(-48, -446), (-10, -472), (30, -452), (46, -404), (30, -372, 1), (-10, -356), (-60, -330, 1), (-80, -384)]); w = [ligne((-66 + i * 6, -346 - i * 24), (-18 + i * 3, -372 - i * 21), (34 - i * 2, -388 - i * 14)) for i in range(4)]; S.peau(C, 'cendre', tas([points(w[0], 9, 2), gouttes(w[1], 14, 11, 5), points(w[2], 9, 2), gouttes(w[3], 14, 10, 5)]), contour(C)); S.peau(tas([effile([(-60 + i * 9.4, -334 - i * 4.4), (-62 + i * 9.4, -306 - i * 4)], 3.4, 1.6) for i in range(11)]), 'cendre')
    def ch(S):
        c = cr([(-22, 6), (-46, -30), (-56, -84), (-40, -128), (4, -140), (38, -126), (46, -108, 1), (16, -112), (-8, -94), (-18, -58)]); S.peau(c, 'cendre', tas([effile([(30 - i * 13, -128 + abs(i - 2)), (6 - i * 11, -112), (-14 - i * 6, -70 + i * 4)], 1, 2.4) for i in range(5)]), contour(c, 1.8))
        sp = []; [sp.append((-30 + (40 - a * 2.0) * math.cos(a * .82 + 1.2) * .98, -158 + (40 - a * 2.0) * math.sin(a * .82 + 1.2) * .82)) for a in range(0, 19)]; B = rond(-30, -158, 42, 35); S.peau(B, 'cendre', None, tas([contour(B, 2), trait(cr(sp, False), 3.6)])); S.peau(tas([effile([(-74, -190), (14, -122)], 4, 3), effile([(-78, -146), (20, -168)], 4, 3)]), 'garance')
    t = tete(None, [(-24, 14), (-48, -30), (-54, -88), (-34, -130), (10, -140), (42, -126), (47, -104), (43, -92), (54, -78), (72, -52), (66, -42), (46, -44, 1), (44, -36), (36, -31, 1), (18, -24), (12, 14)], 'claire', (22, -87), dict(l=26, h=8, a=5, iris=4.6), [(6, -100), (22, -106), (40, -100)], [fente(4, -86, 14, 2, 24), fente(3, -80, 14, 2, 0), fente(5, -74, 13, 2, -22), effile([(40, -50), (28, -40), (26, -24)], 2.4, 1), effile([(24, -72), (12, -60), (8, -42)], 1, 2.4), fente(28, -116, 28, 1.8, 0), fente(28, -121, 24, 1.6, 0)], (-18, -72, 1.1), ch, (55, -48))
    m = machoire([(38, -32, 1), (40, -26), (38, -20), (54, -10), (54, 2), (40, 8), (12, 8), (-12, -6), (-14, -28), (14, -38)], 'claire', lambda S: S.peau(effile([(36, -14), (24, -2), (8, -4)], 1.4, .6), 'noir'))
    a = lambda f: avant(80, 12, 'lie', 'claire', f, .7, 1.9, .95, lambda M, h, w: [gouttes(droite((-w * 1.6, h - 8), (w * 1.6, h - 8)), 11, 9, 5)])
    return dict(h=690, legs=(jambe(140, 14, 'noyer', 'claire', 'olive', 0, None, 9), -18, 14, 140), bas=(bas, (-8, -300)), buste=(buste, (-8, -300)), tete=(t, (14, -462)), mach=(m, (-6, -26)), bras=(bras(90, 18, 14, 'indigo', lambda P, l: [points(droite((0, l * .2), (0, l * .85)), 10, 2)]), (0, -424)), av=(a, 90))

# ================================================================= NAHE : hameau du gue. Vetement mi-parti, longue tresse, manches retroussees.
def nahe():
    def bas(S):
        g = cr([(-40, -330, 1), (0, -330, 1), (4, -46, 1), (-76, -50, 1), (-56, -190)]); d = cr([(0, -330, 1), (40, -330, 1), (54, -190), (74, -50, 1), (4, -46, 1)]); S.peau(g, 'garance', tas([triangles(droite((-70, -64), (0, -60)), 13, 10), points(droite((-66, -84), (0, -80)), 9, 2), *[effile([(x, -310), (x * 1.6, -120)], 1, 5) for x in (-30, -14)]]), contour(g)); S.peau(d, 'vert', tas([gouttes(droite((8, -62), (70, -66)), 13, 12, 6), points(droite((8, -82), (66, -86)), 9, 2), *[effile([(x, -310), (x * 1.5, -120)], 1, 5) for x in (12, 28)]]), contour(d))
    def buste(S):
        P = cr([(-34, -508), (-4, -522), (28, -510), (42, -462), (34, -396), (42, -324, 1), (-42, -324, 1), (-36, -396), (-44, -456)]); m = rect(-90, -560, 92, 300); a, b = inter(P, m), moins(P, m); S.peau(b, 'garance', tas([triangles(ligne((22, -490), (28, -440), (24, -340)), 14, 9)]), contour(b)); S.peau(a, 'vert', tas([gouttes(ligne((-22, -490), (-28, -440), (-24, -340)), 15, 10, 5)]), contour(a)); K = cr([(-43, -346, 1), (43, -346, 1), (44, -322, 1), (-43, -322, 1)]); S.peau(K, 'os', tas([losanges(droite((-38, -334), (0, -334)), 11, 2.6), points(droite((6, -334), (40, -334)), 8, 2.2)]), contour(K, 2))
    def ch(S):
        nat = [tr(cr([(-8, 0), (8, 0), (11, 15), (0, 28), (-11, 15)]), -46 - 10 * math.sin(i / 11 * 3), -44 + i * 21, 6 - i) for i in range(12)]; N_ = un(*nat); S.peau(N_, 'noir', tas([fente(-46 - 10 * math.sin(i / 11 * 3), -30 + i * 21, 14, 2.8, 55 if i % 2 else -55) for i in range(12)]), None, ep=.7); S.peau(tr(rect(-7, 0, 14, 9), -50, 206, -4), 'garance')
        c = cr([(-34, -26), (-56, -62), (-58, -108), (-34, -146), (10, -152), (42, -134), (49, -112, 1), (20, -122), (-4, -102), (-16, -66), (-20, -36)]); S.peau(c, 'noir', tas([effile([(36 - i * 15, -136 - (3 - abs(i - 2)) * 3), (8 - i * 12, -120), (-18 - i * 6, -76 + i * 5)], .8, 2.4) for i in range(5)]), None, ep=.7)
        S.peau(tas([rond(-14, -52, 6), rond(-14, -40, 3.4)]), 'gaude', tas([rond(-14, -52, 2)]))
    t = tete(None, [(-24, 14), (-46, -32), (-54, -90), (-34, -134), (10, -144), (42, -130), (49, -108), (46, -92), (56, -80), (68, -60), (64, -50), (50, -49, 1), (55, -42), (48, -34, 1), (22, -26), (14, 14)], 'nue', (25, -90), dict(l=32, h=15, a=-2, iris=6.6), [(6, -108), (26, -114), (46, -105)], [effile([(24, -64), (16, -54), (18, -42)], 1, 2), fente(5, -88, 12, 1.8, 14)], None, ch, (56, -54))
    m = machoire([(49, -35, 1), (54, -28), (46, -20), (52, -5), (40, 7), (12, 8), (-12, -8), (-14, -32), (14, -42)], 'nue')
    a = lambda f: avant(88, 13.5, 'garance', 'nue', f, .3, 1.35, 1.02, lambda M, h, w: [points(droite((-w * 1.1, h - 6), (w * 1.1, h - 6)), 7, 1.8)])
    return dict(h=720, legs=(jambe(150, 16, 'noyer', 'nue', 'noyer', 0), -17, 17, 150), bas=(bas, (0, -330)), buste=(buste, (0, -330)), tete=(t, (0, -526)), mach=(m, (-8, -28)), bras=(bras(98, 19, 15, 'garance', lambda P, l: [triangles(droite((-13, l * .7), (13, l * .7)), 9, 7)]), (-5, -482)), av=(a, 98))

TOUS = dict(orda=orda, kesh=kesh, brum=brum, tam=tam, ilve=ilve, dovan=dovan, lio=lio, maoue=maoue, nahe=nahe)
FORMES = ['ouverte', 'doigt', 'poing']; K = 1.0
def pieces(nom, k=K):
    """rend chaque piece : {nom: (image RGBA float, x0, y0)} dans un repere ou le pivot est en (0, 0)"""
    D = TOUS[nom](); o = {}
    gt = 1.16 if D['h'] < 600 else 1.24
    def rend(cle, f, piv, seed, e=1.0):
        S = Scene(520, 760, k * 2); S.n = seed; c = S.peau; px, py = 260, 440; S_ = S
        class T:                                       # dessine decale pour que le pivot tombe en (210, 330)
            def peau(s, P, t, trous=None, encre=None, **q): P = un(P) if isinstance(P, (list, tuple)) else P; dx, dy = px - piv[0] * e, py - piv[1] * e; return c(tr(P, dx, dy, 0, e), t, None if trous is None else tr(trous, dx, dy, 0, e), None if encre is None else tr(encre if isinstance(encre, skia.Path) else tas(encre), dx, dy, 0, e), **q)
        f(T()); im = np.dstack([S.T, S.A]); im = im.reshape(im.shape[0] // 2, 2, im.shape[1] // 2, 2, 4); a = im[..., 3:].mean((1, 3)); rgb = (im[..., :3] * im[..., 3:]).sum((1, 3)) / np.maximum(im[..., 3:].sum((1, 3)), 1e-3)
        ys, xs = np.where(a[..., 0] > .01); y0, y1, x0, x1 = ys.min() - 1, ys.max() + 2, xs.min() - 1, xs.max() + 2; o[cle] = (np.dstack([rgb, a])[y0:y1, x0:x1], x0 - px * k, y0 - py * k)
    j, xa, xb, l = D['legs']; s = sum(map(ord, nom)) * 3
    rend('jambe', j, (0, -l), s + 1); rend('bas', D['bas'][0], D['bas'][1], s + 2); rend('buste', D['buste'][0], D['buste'][1], s + 4); rend('tete', D['tete'][0], (0, 0), s + 6, gt); rend('mach', D['mach'][0], D['mach'][1], s + 9, gt); rend('bras', D['bras'][0], (0, 0), s + 11)
    for i, f in enumerate(FORMES): rend('av' + str(i), D['av'][0](f), (0, 0), s + 12 + i * 2)
    b, bb = D['buste'][1], D['bas'][1]
    meta = dict(h=D['h'], hanche=[xa, xb, -l], bas=list(bb), buste=list(b), cou=[D['tete'][1][0] - b[0], D['tete'][1][1] - b[1]], mach=[v * gt for v in D['mach'][1]], epaule=[D['bras'][1][0] - b[0], D['bras'][1][1] - b[1]], coude=D['av'][1])
    return o, meta

def planche(nom, larg=1024):
    """range les pieces sur une planche carree"""
    from PIL import Image
    o, meta = pieces(nom); L = sorted(o.items(), key=lambda q: -q[1][0].shape[0]); A = np.zeros((larg, larg, 4), np.float32); x = y = lh = 2; R = {}
    for c, (im, ox, oy) in L:
        h, w = im.shape[:2]
        if x + w + 4 > larg: x, y, lh = 2, y + lh + 4, 0
        assert y + h < larg, (nom, c); A[y:y + h, x:x + w] = im; R[c] = [round(float(ox), 1), round(float(oy), 1), w, h, x, y]; x += w + 4; lh = max(lh, h)
    # la couleur deborde sous les bords pour que le filtrage ne ramene pas de blanc
    al = A[..., 3]; idx = nd.distance_transform_edt(al < .02, return_distances=False, return_indices=True); A[..., :3] = A[..., :3][idx[0], idx[1]]
    A[..., :3] = np.clip(A[..., :3], 0, 1) ** (1 / 1.12); meta['r'] = R; return Image.fromarray((np.clip(A, 0, 1) * 255).astype('uint8'), 'RGBA'), meta
if __name__ == '__main__':
    d = sys.argv[1]
    for n in sys.argv[2:] or TOUS:
        im, m = planche(n); im.save(f'{d}/p_{n}.png'); json.dump(m, open(f'{d}/p_{n}.json', 'w')); print(n, m['h'], max(r[5] + r[3] for r in m['r'].values()), flush=True)
