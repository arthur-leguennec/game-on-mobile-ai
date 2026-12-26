"""Objets tenus ou poses, et matieres de l'interface.   python3 objets.py <dossier>"""
import sys, json
from cuir import *
from pantins import contour, points, triangles, losanges, gouttes, ligne, droite
O = {}
def objet(f): O[f.__name__.strip('_')] = f; return f
def cc(S, P, t, tr_=None, w=2.2, **q): S.peau(P, t, tas(tr_) if tr_ else None, contour(P, w), **q); return P
BOL = [(-40, -40, 1), (40, -40, 1), (34, -16), (16, 0, 1), (-16, 0, 1), (-34, -16)]
@objet
def eau(S): P = cr(BOL); cc(S, P, 'pastel', [gouttes(droite((-26, -14), (26, -14)), 11, 9, 5)]); cc(S, cr([(-38, -40, 1), (-20, -47), (0, -41), (20, -48), (38, -40, 1)]), 'indigo', [fente(-8, -43, 16, 2)], ep=.7)
@objet
def bol(S): cc(S, cr(BOL), 'brique', [triangles(droite((-28, -18), (28, -18)), 11, 9)])
@objet
def braise(S):
    P = cr([(-22, 0, 1), (-40, -24), (-36, -46), (-42, -54, 1), (42, -54, 1), (36, -46), (40, -24), (22, 0, 1)]); q = random.Random(2)
    for i in range(9): x = -32 + i * 8; S.peau(rond(x, -57 - q.uniform(0, 9), q.uniform(7, 11), 7), 'garance' if i % 3 else 'gaude', bord=.5, bl=3)
    cc(S, P, 'noyer', [rond(-20, -26, 5), rond(0, -26, 5), rond(20, -26, 5), points(droite((-30, -44), (30, -44)), 8, 1.8)]); S.peau(tas([rond(x, -26, 5) for x in (-20, 0, 20)]), 'gaude', bord=0)
def sac(S, t, t2, motif): P = cr([(-30, 0, 1), (-42, -30), (-34, -62), (-14, -76), (-24, -96, 1), (-6, -88), (6, -98, 1), (24, -92, 1), (14, -76), (34, -62), (42, -30), (30, 0, 1)]); cc(S, P, t, motif); S.peau(cr([(-17, -80), (17, -80), (17, -70), (-17, -70)]), t2)
@objet
def grain(S): sac(S, 'sable', 'garance', [tr(tas([feuille(0, 0, 13, 6, a) for a in (-40, 0, 40)] + [rect(-.9, 0, 1.8, 15)]), x, y) for x, y in ((-16, -34), (16, -34), (0, -16))])
@objet
def farine(S): sac(S, 'os', 'indigo', [fente(-8 + i * 8, -34, 26, 3, 90) for i in range(3)])
@objet
def pierre(S): P = cr([(-44, 0, 1), (-46, -24), (-26, -52), (6, -58), (36, -44), (48, -18), (40, 0, 1)]); cc(S, P, 'gris', [effile([(-28, -40), (-8, -30), (4, -44)], 1, 3), effile([(10, -20), (24, -30), (36, -22)], 1, 3), rond(-20, -16, 2), rond(0, -12, 1.6), rond(22, -10, 1.8)], ep=.8)
@objet
def barque(S): P = cr([(-66, -30, 1), (-40, -14), (0, -10), (40, -14), (68, -34, 1), (52, -6), (24, 4), (-24, 4), (-52, -4)]); S.peau(rect(-2, -84, 4, 76), 'noyer'); cc(S, cr([(4, -82, 1), (44, -40), (38, -26, 1), (4, -22, 1)]), 'os', [fente(18, -44, 18, 2.4, 0), fente(20, -34, 24, 2.4, 0)]); cc(S, P, 'brique', [points(ligne((-50, -10), (0, -3), (52, -12)), 11, 2)])
@objet
def parole(S):                                              # la tablette-lettre : feuille gravee, un coin mange par l'eau
    P = cr([(-58, -4, 1), (-60, -62, 1), (-20, -64), (20, -61), (60, -63, 1), (57, -30), (44, -24), (40, -10), (28, -3, 1)]); cc(S, P, 'olive', [rond(-48, -34, 3), rond(44, -44, 3)]); L = [tr(cr([(-6, 6), (-7, -4), (0, -8), (7, -3), (5, 6)], False), x, y) for y in (-50, -34, -18) for x in range(-34, 34 if y < -20 else 22, 13)]; S.peau(tas([trait(l, 2) for l in L] + [rond(x, -34, 1.6) for x in range(-34, 34, 13)]), 'noir', bord=0)
@objet
def lanterne(S): S.peau(rect(-34, -6, 68, 8), 'noyer'); P = cr([(-26, -6, 1), (-34, -40), (-20, -76, 1), (20, -76, 1), (34, -40), (26, -6, 1)]); cc(S, P, 'gaude', None, ep=.55); S.peau(tas([fente(-11, -46, 14, 3, 8, .4), fente(11, -46, 14, 3, -8, .4), effile([(-7, -26), (0, -23), (7, -26)], 2, 2), effile([(0, -42), (3, -34), (-1, -33)], 1.8, 1.4)]), 'noir', bord=0); S.peau(rect(-22, -82, 44, 7), 'noyer')
@objet
def torche(S): S.peau(effile([(0, 6), (2, -40), (0, -78)], 11, 15), 'noyer', tas([rect(-9, y, 18, 2) for y in (-60, -54, -48)])); S.peau(un(effile([(0, -70), (14, -104), (-6, -150)], 40, 1), effile([(-6, -72), (-20, -98), (-14, -122)], 22, 1), effile([(8, -74), (24, -98), (20, -118)], 20, 1)), 'garance', ep=.8); S.peau(effile([(0, -72), (8, -98), (-2, -126)], 24, 1), 'gaude', net=1, bord=.2)
@objet
def soupe(S): cc(S, cr([(-46, -44, 1), (46, -44, 1), (38, -14), (18, 0, 1), (-18, 0, 1), (-38, -14)]), 'brique', [triangles(droite((-32, -20), (0, -20)), 11, 9), gouttes(droite((4, -20), (34, -20)), 11, 9, 5)]); S.peau(rond(0, -45, 44, 7), 'olive'); S.peau(tas([feuille(x, -44, 14, 6, a) for x, a in ((-18, 70), (4, 110), (22, 60))]), 'vert'); S.peau(tas([effile([(x, -56), (x + 7, -76), (x - 5, -98), (x + 5, -118)], 7, 1) for x in (-18, 2, 22)]), 'cendre', ep=.6, bord=0)
@objet
def brume(S): S.peau(un(*[effile([(-60 + i * 6, -16 - i * 17), (-20, -24 - i * 17), (20, -12 - i * 17), (62 - i * 6, -22 - i * 17)], 13, 5) for i in range(5)]), 'cendre', ep=.7)
@objet
def larme(S): P = cr([(-34, 0, 1), (-40, -40), (-22, -80), (16, -84), (36, -60), (34, -44), (48, -26), (36, -20), (34, 0, 1)]); h = tr(cr([(-14, 0, 1), (0, -8), (14, 0, 1), (0, 7)]), 14, -54); S.peau(P, 'nue', h, tas([contour(P), rond(15, -54, 5), trait(h, 2)])); S.peau(goutte(18, -28, 26, 15, 0), 'indigo', ep=.8)
@objet
def corde(S): sp = cr([(math.cos(a * .7) * (40 - a * 1.5), -28 + math.sin(a * .7) * (24 - a * .9)) for a in range(20)], False); S.peau(trait(sp, 9), 'gaude', None, perles(sp, 8, lambda x, y, a: tr(rect(-.8, -4.5, 1.6, 9), x, y, a + 35))); S.peau(tas([rond(x, y, 5, 3.4) for x, y in ((44, -22), (38, -14), (46, -32), (33, -8))]), 'noir', ep=.6)
@objet
def rame(S): S.peau(trait(droite((-52, -8), (34, -50)), 8), 'noyer'); cc(S, cr([(20, -36, 1), (40, -62), (74, -80), (66, -58), (54, -44, 1), (50, -34, 1), (40, -38, 1), (34, -28, 1)]), 'noyer', [effile([(34, -44), (62, -66)], 1, 3)])
@objet
def lampe(S): cc(S, cr([(-26, 0, 1), (26, 0, 1), (20, -12), (22, -60), (-22, -60), (-20, -12)]), 'gris', [rect(-13, -50, 26, 30)]); S.peau(tas([rect(-28, -4, 56, 7), rect(-25, -66, 50, 8)]), 'noir', ep=.7); S.peau(trait(ligne((-18, -66), (0, -98), (18, -66)), 4), 'noir', ep=.7); S.peau(effile([(0, -20), (2, -32)], 4, 2), 'noir')
@objet
def cadeau(S): P = cr([(-36, 0, 1), (-40, -34), (-28, -52), (28, -52), (40, -34), (36, 0, 1)]); cc(S, P, 'indigo', [rond(x, y, 3.4) for x in (-24, -9, 9, 24) for y in (-12, -34)]); S.peau(un(rect(-5, -53, 10, 54), cr([(0, -52, 1), (-26, -78), (-34, -62)]), cr([(0, -52, 1), (26, -80), (34, -64)])), 'garance')
@objet
def tente(S):
    P = cr([(-92, 0, 1), (-60, -84), (-8, -190, 1), (54, -88), (96, 0, 1)]); S.peau(trait(droite((-16, -206), (2, -176)), 6), 'noyer'); S.peau(trait(droite((4, -208), (-14, -176)), 6), 'noyer'); cc(S, P, 'sable', [effile([(-10, -170), (-44, -90), (-68, -14)], 1, 4), effile([(-4, -170), (34, -90), (62, -14)], 1, 4)]); cc(S, cr([(-22, 0, 1), (-10, -60), (2, -112, 1), (16, -60), (30, 0, 1)]), 'noyer'); R_ = poly([(-58, -34), (-34, -40), (-30, -16), (-54, -10)]); S.peau(R_, 'garance', None, tas([contour(R_, 1.4)])); R2 = poly([(42, -60), (58, -54), (54, -36), (38, -42)]); S.peau(R2, 'pastel', None, contour(R2, 1.4))
@objet
def k1(S): S.peau(rect(-44, -120, 4, 122), 'noyer'); S.peau(rect(40, -120, 4, 122), 'noyer'); cc(S, rect(-52, -118, 104, 66), 'garance', [losanges(droite((-46, -85), (46, -85)), 17, 6), triangles(droite((-48, -64), (48, -64)), 13, 10), points(droite((-46, -108), (46, -108)), 10, 2)])
@objet
def k2(S): cc(S, cr([(-40, 0, 1), (-44, -40), (-34, -70), (-14, -84), (-16, -110, 1), (16, -110, 1), (14, -84), (34, -70), (44, -40), (40, 0, 1)]), 'brique', [cr([(-20, 0, 1), (-20, -26), (0, -42), (20, -26), (20, 0, 1)]), triangles(droite((-34, -56), (34, -56)), 13, 10)]); S.peau(tas([effile([(x, 0), (x + 3, -24)], 12, 1) for x in (-10, 0, 10)]), 'gaude')
@objet
def k3(S):
    for i, (x, t, k) in enumerate(((-30, 'noyer', 1), (30, 'garance', .9), (0, 'gaude', .75))): P = tr(cr([(-12, 0, 1), (-24, -24), (-18, -46), (-9, -56), (-13, -66, 1), (13, -66, 1), (9, -56), (18, -46), (24, -24), (12, 0, 1)]), x, 0 if i < 2 else 2, 0, k); cc(S, P, t, [tr(triangles(droite((-18, -30), (18, -30)), 10, 8), x, 0, 0, k)], net=.9)
@objet
def i1(S): 
    S.peau(un(rect(-52, -150, 4.5, 152), rect(46, -142, 4.5, 144)), 'noyer'); c = ligne((-50, -146), (0, -112), (48, -138)); S.peau(trait(c, 2), 'noir')
    for i, (x, y, a) in enumerate(marche_sur(c, 26)): P = tr(cr([(-6, 2, 1), (-11, 16), (-6, 32, 1), (6, 32, 1), (11, 16), (6, 2, 1)]), x, y); cc(S, P, ('gaude', 'os', 'pastel', 'gaude')[i % 4], [tr(fente(0, 16, 20, 2, 90), x, y)], 1.6)
@objet
def i2(S): S.peau(un(*[rect(-50 + i * 14, -84 + 5 * math.sin(i * 2), 9, 86) for i in range(8)]), 'olive', None, None); S.peau(un(rect(-54, -66, 108, 6), rect(-54, -26, 108, 6)), 'noyer')
@objet
def i3(S): S.peau(trait(ligne((-44, 0), (-40, -60), (0, -84), (40, -60), (44, 0)), 5), 'noyer'); [S.peau(tr(cr([(-20, 0), (-4, -8), (14, 0), (26, -9, 1), (22, 0), (26, 9, 1), (14, 2), (-4, 8)]), x, y, 90), t, tr(rond(-14, -1, 2), x, y, 90), None) for x, y, t in ((-22, -44, 'pastel'), (0, -52, 'cendre'), (22, -44, 'pastel'))]
@objet
def flamme(S): S.peau(un(effile([(0, 0), (22, -70), (-10, -140), (4, -200)], 64, 1), effile([(-18, 0), (-40, -60), (-26, -118)], 36, 1), effile([(18, 0), (44, -50), (34, -104)], 34, 1)), 'garance', ep=.8); S.peau(un(effile([(0, 0), (12, -54), (-4, -116)], 38, 1), effile([(16, 0), (26, -34), (22, -62)], 16, 1)), 'gaude', net=1, bord=.2)
@objet
def fumee(S): S.peau(cr([(-30, 0), (-44, -30), (-20, -62), (20, -66), (44, -36), (28, -4)]), 'os', None, None, flou=11, bord=0, ep=.3)

def matiere_bois(w, h, base, seed, k=1.0, fil=.06, contraste=.22):
    """bois de fil : des veines longues et fines, un peu ondulees, qui se resserrent par endroits ; pas de grain de poussiere"""
    q = np.random.default_rng(seed); f = lambda a: nd.gaussian_filter1d(a, 1); y = np.arange(h)[:, None].astype(np.float32); x = np.arange(w)[None].astype(np.float32); o = nd.gaussian_filter(q.normal(size=(h // 8 + 2, w // 40 + 2)), 1.2); o = nd.zoom(o, (8, 40), order=1)[:h, :w]; o = o / (np.abs(o).max() + 1e-6)
    pos = y + 9 * o + 3 * np.sin(x / w * 5 + seed); n = h * 2 + 80; veine = nd.gaussian_filter1d(q.normal(size=n), .8); large = nd.gaussian_filter1d(q.normal(size=n), 7); veine /= veine.std(); large /= large.std(); i = np.clip(pos + 30, 0, n - 2); i0 = i.astype(int); t = i - i0; g = lambda v: v[i0] * (1 - t) + v[i0 + 1] * t
    pores = nd.gaussian_filter(q.normal(size=(h, w)), (.45, 9)); pores = np.clip(pores / pores.std() - 1.6, 0, 2); return np.array(base, np.float32) * np.clip(1 + contraste * (.42 * g(veine) + .5 * g(large)) - .10 * pores, .3, 1.7)[..., None]
def enreg(a, ch, masque=None):
    from PIL import Image
    a = np.clip(a, 0, 1); Image.fromarray(((np.dstack([a, masque]) if masque is not None else a) * 255).astype('uint8')).save(ch)
def masque_(P, w, h): S = Scene(w, h, 2); m, x, y = S.masque(P, 2); M = np.zeros((h * 2, w * 2), np.float32); M[y:y + m.shape[0], x:x + m.shape[1]] = m; return M.reshape(h, 2, w, 2).mean((1, 3))
def interface(d):
    # l'etabli du montreur : planche noircie par la suie des lampes
    a = matiere_bois(720, 720, (.105, .082, .062), 31, contraste=.26)
    for y in (0, 178, 361, 540): a[y:y + 3] *= .35; a[y + 3:y + 5] *= 1.35          # quatre planches jointes
    for x, y in ((34, 22), (690, 24), (36, 160), (688, 158), (33, 204), (691, 202), (35, 342), (689, 344), (34, 384), (690, 382), (36, 520), (688, 522), (34, 562), (690, 560), (35, 700), (689, 698)): yy, xx = np.mgrid[y - 5:y + 6, x - 5:x + 6]; m = np.clip(4.6 - np.hypot(yy - y, xx - x), 0, 1)[..., None]; a[y - 5:y + 6, x - 5:x + 6] = a[y - 5:y + 6, x - 5:x + 6] * (1 - m) + np.array([.055, .05, .046]) * m
    enreg(a, f'{d}/u_etabli.jpg.png')
    # tuile du four : argile crue lissee au pouce, grains de chamotte, un coin ecorne.
    def plaque(nom, base, seed, P, w, h, bois, encoche=()):
        a = matiere_bois(w, h, base, seed, fil=.05, contraste=.17) if bois else np.array(base, np.float32) * np.clip(1 + .045 * fenetre(bruit(seed, 60, 220), 0, 0, w, h, seed) + .05 * fenetre(bruit(seed + 1, 1, 5), 0, 0, w, h, seed), 0, 2)[..., None]
        m = masque_(P, w, h); dd = nd.distance_transform_edt(m > .5); a = a * (1 - .42 * np.exp(-dd / 4))[..., None]; lum = nd.gaussian_filter(m, 2); gy = np.gradient(lum, axis=0); a = a * (1 + 1.6 * np.clip(gy, -.12, .12))[..., None]; enreg(a, f'{d}/{nom}.png', m)
    q = random.Random(3); W, H = 480, 160
    bord = lambda n, x0, y0, x1, y1, am: [(x0 + (x1 - x0) * i / n + (q.uniform(-am, am) if y0 != y1 else 0), y0 + (y1 - y0) * i / n + (q.uniform(-am, am) if x0 != x1 else 0)) for i in range(n)]
    P = cr([(10, 6, 1), (160, 4), (330, 7), (452, 5, 1), (474, 22, 1), (476, 90), (472, 154, 1), (300, 156), (120, 153), (7, 156, 1), (4, 80)]); plaque('u_argile', (.735, .545, .41), 41, P, W, H, False)
    # feuille du marais : longue feuille sechee, nervure au milieu, bouts ronges, trous de lien
    P = moins(cr([(4, 80), (14, 24), (60, 8), (160, 12), (300, 7), (420, 11), (464, 30), (476, 82), (462, 136), (400, 152), (250, 148), (120, 153), (40, 148), (12, 124)]), [rond(24, 80, 5), rond(456, 80, 5)]); plaque('u_feuille', (.62, .61, .43), 51, P, W, H, True)
    P = poly([(8, 10), (120, 5), (300, 9), (470, 6), (474, 80), (468, 152), (330, 155), (140, 150), (10, 154), (5, 90)]); plaque('u_ardoise', (.205, .225, .235), 61, P, W, H, False)
    # bouton : tasseau use
    P = poly([(3, 4), (100, 2), (237, 4), (238, 40), (236, 76), (120, 78), (4, 76), (2, 40)]); plaque('u_but', (.27, .225, .185), 71, P, 240, 80, True); plaque('u_but2', (.74, .64, .48), 73, P, 240, 80, True); 
    # bas du drap, lace au chassis par une corde
    w, h = 360, 44; S = Scene(w, h, 2); S.jour[:] = 1; S.T[:] = 0; im = np.zeros((h * 2, w * 2, 4), np.float32); bo = matiere_bois(w * 2, 40, (.30, .215, .14), 81, contraste=.3); im[48:88, :, :3] = bo * np.concatenate([np.linspace(1.35, .9, 6), np.full(28, 1), np.linspace(.8, .4, 6)])[:, None, None]; im[48:88, :, 3] = 1
    def pose(P, col, om=0): 
        r = Scene(w, h, 2).masque(P, 0)
        if r is None: return
        m, x, y = r; z = im[y:y + m.shape[0], x:x + m.shape[1]]; c = np.array(col, np.float32); z[..., :3] = z[..., :3] * (1 - m[..., None]) + c * m[..., None]; z[..., 3] = np.maximum(z[..., 3], m)
    ourlet = rect(0, 0, w, 13); pose(ourlet, (.70, .64, .52)); pose(rect(0, 11.5, w, 1.5), (.42, .37, .29)); [pose(rect(x, 5.5, 5, 1.2), (.40, .35, .28)) for x in range(3, w, 10)]
    for x in range(0, w, 40): pose(rond(x + 20, 7, 3.4), (.20, .15, .11)); 
    for dx in (0, w, -w):
        for x in range(0, w, 40): pose(trait(droite((dx + x + 20, 7), (dx + x + 8, 37)), 4.6), (.16, .12, .09)); pose(trait(droite((dx + x + 20, 7), (dx + x + 34, 37)), 4.6), (.16, .12, .09)); pose(trait(droite((dx + x + 20, 7), (dx + x + 8, 37)), 3), (.66, .58, .44)); pose(trait(droite((dx + x + 20, 7), (dx + x + 34, 37)), 3), (.58, .50, .37))
    for x in range(0, w, 40): pose(rond(x + 21, 40, 2.6), (.10, .09, .08)); pose(rond(x + 20.4, 39.4, 1), (.45, .42, .38))
    enreg(im[..., :3], f'{d}/u_lacet.png', im[..., 3])
if __name__ == '__main__':
    from PIL import Image
    d = sys.argv[1]; C, x, y, lh = np.zeros((1024, 1024, 4), np.float32), 2, 2, 0; R = {}; k = 1.7
    L = []
    for n, f in O.items():
        S = Scene(240, 260, k * 2); S.n = zlib.crc32(n.encode()) % 900; c = S.peau
        class T:
            def peau(s, P, t, trous=None, encre=None, **q): P = un(P) if isinstance(P, (list, tuple)) else P; g = lambda p: None if p is None else tr(p, 120, 235); return c(g(P), t, g(trous), g(encre if encre is None or isinstance(encre, skia.Path) else tas(encre)), **q)
        kk = .8 if n == 'tente' else 1; f(T()); im = np.dstack([S.T, S.A]); n_ = 2; im = im[:im.shape[0] // 2 * 2, :im.shape[1] // 2 * 2]; im = im.reshape(im.shape[0] // 2, 2, im.shape[1] // 2, 2, 4); a = im[..., 3:].mean((1, 3)); rgb = (im[..., :3] * im[..., 3:]).sum((1, 3)) / np.maximum(im[..., 3:].sum((1, 3)), 1e-3); ys, xs = np.where(a[..., 0] > .01); y0, y1, x0, x1 = ys.min() - 1, ys.max() + 2, xs.min() - 1, xs.max() + 2; L.append((n, np.dstack([rgb, a])[y0:y1, x0:x1], (x0 - 120 * k) / k, (y0 - 235 * k) / k))
    for n, im, ox, oy in sorted(L, key=lambda q: -q[1].shape[0]):
        h, w = im.shape[:2]
        if x + w + 4 > 1024: x, y, lh = 2, y + lh + 4, 0
        assert y + h < 1024, n; C[y:y + h, x:x + w] = im; R[n] = [round(float(ox), 1), round(float(oy), 1), round(w / k, 1), round(h / k, 1), x, y, w, h]; x += w + 4; lh = max(lh, h)
    i = nd.distance_transform_edt(C[..., 3] < .02, return_distances=False, return_indices=True); C[..., :3] = C[..., :3][i[0], i[1]]; C[..., :3] = np.clip(C[..., :3], 0, 1) ** (1 / 1.12)
    Image.fromarray((np.clip(C, 0, 1) * 255).astype('uint8'), 'RGBA').save(f'{d}/objets.png'); json.dump(R, open(f'{d}/objets.json', 'w')); interface(d); print('objets', y + lh)
