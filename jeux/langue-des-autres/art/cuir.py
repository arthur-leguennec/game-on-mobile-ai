"""Peau grattee, teinte et decoupee, eclairee par une lampe derriere un drap (theatre d'ombres, tradition du Karagoz).
Tout passe par la transmittance : une peau laisse passer T = exp(-absorption x epaisseur) ; deux peaux superposees se multiplient."""
import math, random, zlib
import numpy as np, skia
from scipy import ndimage as nd

# teintures : ce qui traverse une peau d'epaisseur 1
T_ = dict(garance=(.74, .17, .10), brique=(.70, .33, .19), indigo=(.13, .25, .47), pastel=(.42, .58, .66), vert=(.24, .40, .17), olive=(.50, .52, .24), noyer=(.33, .19, .10), gaude=(.93, .70, .24),
          nue=(.90, .67, .43), claire=(.95, .83, .63), os=(.97, .92, .80), noir=(.045, .035, .035), lie=(.40, .13, .22), cendre=(.60, .57, .52), sable=(.86, .72, .50), nuit=(.10, .13, .24), gris=(.36, .36, .36))
N = 1024
def bruit(seed, a, b, asp=1.0, rot=0):
    """champ aleatoire carrelable, filtre entre les longueurs d'onde a et b (pixels) ; asp etire dans une direction (grattage)"""
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((N, N))); y, x = np.meshgrid(np.fft.fftfreq(N), np.fft.fftfreq(N), indexing='ij')
    c, s = math.cos(rot), math.sin(rot); u, v = (x * c + y * s) * asp, (-x * s + y * c); k = np.sqrt(u * u + v * v) + 1e-9
    g = np.fft.ifft2(f * np.exp(-(k * a) ** 2) * (1 - np.exp(-(k * b) ** 2))).real; return (g / g.std()).astype(np.float32)
_ch = {}
def grain_():
    if not _ch:
        large, moyen, fin, grat = bruit(1, 60, 400), bruit(2, 14, 60), bruit(3, 1.1, 5), bruit(4, 1.6, 30, .07, .5)
        v = np.abs(bruit(5, 16, 90)); veine = np.exp(-(v / .045) ** 2) * (bruit(6, 40, 200) > .1); veine = nd.gaussian_filter(veine, 1.0)
        por = bruit(7, 1.0, 3.2); pores = np.clip(por - 1.7, 0, 2)
        _ch['t'] = 1 + .17 * large + .09 * moyen + .035 * fin + .055 * grat + .26 * veine + .16 * pores
    return _ch['t']
def fenetre(ch, x, y, w, h, s):
    r = random.Random(s); ox, oy = r.randrange(N), r.randrange(N); return ch[np.ix_((np.arange(y, y + h) + oy) % N, (np.arange(x, x + w) + ox) % N)]

# ---------------------------------------------------------------- traces
def cr(p, ferme=True, k=.5):
    """courbe lisse par des points ; un point (x, y, 1) est un angle vif"""
    P = skia.Path(); n = len(p); P.moveTo(p[0][0], p[0][1]); m = n if ferme else n - 1
    def tan(i):
        if len(p[i % n]) > 2: return 0, 0
        if not ferme and i in (0, n - 1): return 0, 0
        a, b = p[(i - 1) % n], p[(i + 1) % n]; return (b[0] - a[0]) * k / 3 * 1.0, (b[1] - a[1]) * k / 3 * 1.0
    for i in range(m):
        a, b = p[i % n], p[(i + 1) % n]; ta, tb = tan(i), tan((i + 1) % n if ferme else i + 1); d = math.hypot(b[0] - a[0], b[1] - a[1])
        def lim(t): q = math.hypot(*t); s = min(1, d * .42 / q) if q > 1e-6 else 0; return t[0] * s * 1.35, t[1] * s * 1.35
        ta, tb = lim(ta), lim(tb); P.cubicTo(a[0] + ta[0], a[1] + ta[1], b[0] - tb[0], b[1] - tb[1], b[0], b[1])
    if ferme: P.close()
    return P
def poly(p, ferme=True):
    P = skia.Path(); P.moveTo(*p[0][:2]); [P.lineTo(*q[:2]) for q in p[1:]]
    if ferme: P.close()
    return P
def rond(x, y, r, ry=None): P = skia.Path(); P.addOval(skia.Rect.MakeLTRB(x - r, y - (ry or r), x + r, y + (ry or r))); return P
def rect(x, y, w, h): return poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)])
def losange(x, y, r, ry=None): ry = ry or r * 1.5; return poly([(x, y - ry), (x + r, y), (x, y + ry), (x - r, y)])
def goutte(x, y, l, w, a=0): return tr(cr([(0, -l / 2, 1), (w / 2, l * .12), (0, l / 2), (-w / 2, l * .12)]), x, y, a)
def feuille(x, y, l, w, a=0): return tr(cr([(0, 0, 1), (w / 2, -l * .4), (0, -l, 1), (-w / 2, -l * .4)]), x, y, a)
def fente(x, y, l, w, a=0, c=.25): return tr(cr([(-l / 2, 0, 1), (0, -w / 2 - l * c * .5), (l / 2, 0, 1), (0, w / 2 - l * c * .5)]), x, y, a)
def tr(P, x=0, y=0, a=0, s=1, sy=None):
    m = skia.Matrix(); m.setScale(s, sy if sy is not None else s); m.postRotate(a); m.postTranslate(x, y); Q = skia.Path(P); Q.transform(m); return Q
def un(*L):
    b = skia.OpBuilder()
    for p in L:
        for q in (p if isinstance(p, (list, tuple)) else [p]): b.add(q, skia.PathOp.kUnion_PathOp)
    return b.resolve()
def moins(a, b): return skia.Op(a, b if isinstance(b, skia.Path) else un(b), skia.PathOp.kDifference_PathOp)
def inter(a, b): return skia.Op(a, b, skia.PathOp.kIntersect_PathOp)
def tas(L):
    L = list(L); EO = skia.PathFillType.kEvenOdd
    if any(q.getFillType() == EO for q in L): return un(*L)
    P = skia.Path(); [P.addPath(q) for q in L]; return P
def trait(P, w, rondi=True):
    pt = skia.Paint(Style=skia.Paint.kStroke_Style, StrokeWidth=w, StrokeCap=skia.Paint.kRound_Cap if rondi else skia.Paint.kButt_Cap, StrokeJoin=skia.Paint.kRound_Join); Q = skia.Path(); pt.getFillPath(P, Q); return Q
def rentre(P, d): return moins(P, skia.Simplify(trait(P, 2 * d)))
def marche_sur(P, pas, dec=0):
    """points regulierement espaces le long d'un trace : (x, y, angle)"""
    o = []; c = skia.PathMeasure(P, False)
    while True:
        L = c.getLength()
        if L > .5:
            n = max(1, round(L / pas))
            for i in range(n): p, t = c.getPosTan((i + .5 + dec) * L / n % L); o.append((p.x(), p.y(), math.degrees(math.atan2(t.y(), t.x()))))
        if not c.nextContour(): return o
def perles(P, pas, f): return tas([f(x, y, a) for x, y, a in marche_sur(P, pas)])
def effile(p, w0, w1=0, k=1.0, n=22):
    """trait plein qui s'amincit"""
    c = cr(p, False); M = skia.PathMeasure(c, False); L = M.getLength(); g, d = [], []
    for i in range(n + 1):
        t = i / n; q, tt = M.getPosTan(min(L - .01, t * L)); w = (w0 + (w1 - w0) * t ** k) / 2; nx, ny = -tt.y() * w, tt.x() * w; g.append((q.x() + nx, q.y() + ny)); d.append((q.x() - nx, q.y() - ny))
    return poly(g + d[::-1])

# ---------------------------------------------------------------- feuille de transmittance
class Scene:
    def __init__(s, w, h, k=1.0, fond=(1, 1, 1)):
        s.w, s.h, s.k = w, h, k; s.W, s.H = round(w * k), round(h * k); s.T = np.ones((s.H, s.W, 3), np.float32) * np.array(fond, np.float32); s.A = np.zeros((s.H, s.W), np.float32); s.n = 0; s.jour = np.ones(3, np.float32)
    def masque(s, P, marge=0):
        b = P.getBounds(); k = s.k; x0, y0, x1, y1 = [int(v) for v in (max(0, math.floor(b.left() * k) - marge), max(0, math.floor(b.top() * k) - marge), min(s.W, math.ceil(b.right() * k) + marge), min(s.H, math.ceil(b.bottom() * k) + marge))]
        if x1 <= x0 or y1 <= y0: return None
        a = np.zeros((y1 - y0, x1 - x0), np.uint8); sf = skia.Surface.MakeRasterDirect(skia.ImageInfo.MakeA8(x1 - x0, y1 - y0), a, a.strides[0]); c = sf.getCanvas(); c.translate(-x0, -y0); c.scale(k, k); c.drawPath(P, skia.Paint(AntiAlias=True)); sf.flushAndSubmit() if hasattr(sf, 'flushAndSubmit') else None
        return a.astype(np.float32) / 255, x0, y0
    def peau(s, P, teinte, trous=None, encre=None, flou=0, ep=1.0, bord=.55, bl=7, net=.0, degr=None):
        """P : contour ; trous : ajours ; encre : traits noirs dans la peau ; flou : distance au drap (penombre) ; ep : epaisseur ; degr : (y0, y1, ep0, ep1) ; net : les peaux de derriere sont ajourees a cet endroit"""
        if isinstance(P, (list, tuple)): P = un(P)
        if trous is not None: P = moins(P, trous) if isinstance(trous, skia.Path) and trous.countVerbs() < 9000 else P
        mg = int(flou * 3 * s.k + 2); r = s.masque(P, mg); s.n += 1
        if r is None: return P
        m, x0, y0 = r; h, w = m.shape; g = fenetre(grain_(), x0, y0, w, h, s.n * 7919 + 13); t = ep * g
        if bord: d = nd.distance_transform_edt(m > .5); t = t + bord * np.exp(-d / (bl * s.k)) * ep
        if degr: yy = np.clip((np.arange(y0, y0 + h) / s.k - degr[0]) / (degr[1] - degr[0]), 0, 1)[:, None]; t = t * (degr[2] + (degr[3] - degr[2]) * yy)
        ab = -np.log(np.array(T_[teinte] if isinstance(teinte, str) else teinte, np.float32)); T = np.exp(-t[..., None] * ab)
        if encre is not None:
            e = s.masque(encre if isinstance(encre, skia.Path) else tas(encre), mg)
            if e is not None:
                E = np.zeros_like(m); ex, ey = e[1] - x0, e[2] - y0; hh, ww = e[0].shape; ya, xa = max(0, ey), max(0, ex); yb, xb = min(h, ey + hh), min(w, ex + ww)
                if yb > ya and xb > xa: E[ya:yb, xa:xb] = e[0][ya - ey:yb - ey, xa - ex:xb - ex]
                E = E * (.86 + .1 * np.clip(g - 1, -1, 1)); T = T * (1 - E[..., None]) + np.array(T_['noir'], np.float32) * E[..., None]
        if flou: m = nd.gaussian_filter(m, flou * s.k)
        m3 = m[..., None]; z = s.T[y0:y0 + h, x0:x0 + w]; z += (s.jour - z) * (m3 * net); z *= 1 - m3 + m3 * T; a = s.A[y0:y0 + h, x0:x0 + w]; a[...] = np.maximum(a, m); return P
    def floute(s, r, f=1.0): s.T = nd.gaussian_filter(s.T, (r * s.k, r * s.k, 0))
    def drap(s, force=.05):
        """tissage du drap et plis tres legers"""
        y, x = np.mgrid[0:s.H, 0:s.W].astype(np.float32); f = fenetre(bruit(11, 3, 40, .05), 0, 0, s.W, s.H, 1); f2 = fenetre(bruit(12, 3, 40, .05, math.pi / 2), 0, 0, s.W, s.H, 2)
        t = np.sin(x * math.pi * 2 / 3.0) * np.sin(y * math.pi * 2 / 3.0) * .35 + .5 * f * .6 + .5 * f2 * .6; s.T *= np.clip(1 + force * t, 0, 1.3)[..., None]
    def png(s, chemin, alpha=False, lum=(1, 1, 1), op=1.0):
        from PIL import Image
        c = np.clip(s.T * np.array(lum, np.float32), 0, 1) ** (1 / 1.12)
        if alpha: Image.fromarray(np.dstack([c, s.A * op]).__mul__(255).astype('uint8'), 'RGBA').save(chemin)
        else: Image.fromarray((c * 255).astype('uint8')).save(chemin)
