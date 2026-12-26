"""Finition des décors : la pièce sort du noir, rais de lumière, halo, étalonnage. python3 art/finir.py <fonds bruts> <sortie> [noms]"""
import sys, os, re, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eclairage.py')).read(); RIG = {}; exec(src[src.index("RIG ="):src.index("def eclairer")], globals())
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from epoque import tirage
HAUT, BAS, W = 6.6, 8.6, 7.0
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def flou(a, r):
    k = max(1, int(r / 3)); h, w = a.shape[:2]; o = []
    for i in range(a.shape[2]): im = Image.fromarray(np.clip(a[..., i] * 85, 0, 255).astype("uint8")).resize((w // k, h // k), Image.BOX).filter(ImageFilter.GaussianBlur(r / k)).resize((w, h), Image.BICUBIC); o.append(np.asarray(im).astype("float32") / 85)
    return np.stack(o, -1)
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, None); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def finir(n, B, O):
    r = RIG[n]; im = Image.open(f"{B}/{n}.png").convert("RGB"); w, h = im.size; a = np.asarray(im).astype("float32") / 255; l = r.get('l', W); u = w / l; k = l / W; az, el = [math.radians(v) for v in (r.get('az', 45), r.get('el', 30))]
    yy, xx = np.mgrid[0:h, 0:w].astype("float32"); sx = (xx - w / 2) / u; sy = r['cy'] + HAUT * k - yy / u; lum = (a @ np.array([.3, .59, .11], "float32"))[..., None]
    D = np.array(r['nuit'], "float32"); S = 2.6; P = lambda x, y, z: ((x * math.cos(az) + y * math.sin(az)) * u + w / 2, (r['cy'] + HAUT * k - ((y * math.cos(az) - x * math.sin(az)) * math.sin(el) + z * math.cos(el))) * u)
    if r.get('ext'): lo = ss(r['ext'][0], r['ext'][1], sy)                      # dehors : le lointain se fond
    elif az == 0: z = (sy - 2.02 * math.sin(el)) / math.cos(el); lo = ss(*r.get('mur', (3.4, 5.6)), z)
    else: z = (sy - (S * 2 * R2 - np.abs(sx)) * math.sin(el)) / math.cos(el); lo = ss(*r.get('mur', (2.3, 4.3)), z)
    bas = ss(*r.get('sol', (-1.9, -5.4)), sy); cote = ss(l * .40, l * .56, np.abs(sx)) * .5
    if n == 'parole': lo, bas = ss(.27, .03, yy / h) * .93, ss(.50, .80, yy / h) * .9
    L = lin(a)
    for q in r.get('rais', ()):
        s_, c, z0, ww, hh, f = q[:6]; ray = Image.new("L", (w, h)); dr = ImageDraw.Draw(ray); g, ht = r['cle'][0], r['cle'][1]; an = math.radians(r.get('az', 45) - g); d = (math.sin(an) * -1 if 0 else None); hv = math.radians(ht); dx, dy, dz = -math.cos(hv) * math.sin(-(an)) * -1, math.cos(hv) * math.cos(an), -math.sin(hv)
        dx = -math.sin(an) * math.cos(hv); T = (z0 + hh * .5) / math.sin(hv) * 1.0; pt = lambda e, zz: ((-S, e, zz) if s_ == 'g' else (e, S, zz)); C = [pt(c - ww / 2, z0), pt(c + ww / 2, z0), pt(c + ww / 2, z0 + hh), pt(c - ww / 2, z0 + hh)]
        for i in range(3):
            e0, e1 = c - ww / 2 + ww * (i + .12) / 3, c - ww / 2 + ww * (i + .88) / 3; F = [pt(e0, z0), pt(e1, z0), pt(e1, z0 + hh), pt(e0, z0 + hh)]; G = [(x + dx * zz / math.sin(hv), y + dy * zz / math.sin(hv), 0) for x, y, zz in F]; pts = [P(*p) for p in F] + [P(*p) for p in G]; M = np.array(pts); 
            hull = convexe([tuple(p) for p in M]); t = Image.new("L", (w, h)); ImageDraw.Draw(t).polygon(hull, fill=150); ray = Image.fromarray(np.maximum(np.asarray(ray), np.asarray(t)))
        m = np.asarray(ray.filter(ImageFilter.GaussianBlur(u * .09))).astype("float32") / 255; cx, cy_ = P(*pt(c, z0 + hh / 2)); dist = np.hypot(xx - cx, yy - cy_) / u; m *= np.exp(-dist / 2.6); L += (m * f)[..., None] * np.array(r['cle'][2], "float32")
    ha = np.clip(L - .75, 0, 3); L += flou(ha.astype("float32"), u * .10) * .35 + flou(ha.astype("float32"), u * .45) * .16
    L = L * (1 - .93 * lo[..., None]) + D * lo[..., None] * .9; L = L * (1 - .96 * bas[..., None]) + D * .55 * bas[..., None]; L *= (1 - cote[..., None])
    L *= dict(salon=1.45, parole=1.4, octobre=1.4, grenier=1.4, atelier=1.35, quai=1.2, tournee=1.2, ecluse=1.15, bureau=1.1, panne=1.15).get(n, 1); c = srgb(L); g = (c @ np.array([.3, .59, .11], "float32"))[..., None]; c = g + (c - g) * r.get('sat', 1.03); c = c + r.get('con', .10) * (c - .5) * (1 - np.abs(2 * c - 1)) * 2; c = tirage(n, np.clip(c, 0, 1).astype('float32')); c += np.random.default_rng(1).normal(0, .009, (h, w, 1)).astype("float32")
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype("uint8")).save(f"{O}/{n}.png")
def convexe(p):
    p = sorted(set(p)); 
    def half(q):
        o = []
        for v in q:
            while len(o) > 1 and (o[-1][0] - o[-2][0]) * (v[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (v[0] - o[-2][0]) <= 0: o.pop()
            o.append(v)
        return o[:-1]
    return half(p) + half(p[::-1])
R2 = math.sqrt(.5)
if __name__ == '__main__':
    B, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True)
    for n in sys.argv[3:] or [f[:-4] for f in sorted(os.listdir(B)) if f.endswith('.png') and '@' not in f and f[:-4] in RIG]: finir(n, B, O); print(n)
