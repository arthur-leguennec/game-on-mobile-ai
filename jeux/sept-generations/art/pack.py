"""Assemble les rendus : atlas de la vallee, planche des portraits, petites images d'interface, socles.
python3 art/pack.py /tmp/r game"""
import sys, json, math, glob, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
src, out = sys.argv[1:3]
os.makedirs(out + "/img", exist_ok=True)
OB = json.load(open(src + "/o/obj.json")); geo = json.load(open(src + "/geo.json"))
def save(im, n, q=88): im.save(f"{out}/img/{n}.webp", quality=q, method=6)
def pack(items, W, H0):
    """items : nom -> image ; lignes de ciel"""
    sky = np.zeros(W, int); at = Image.new("RGBA", (W, H0)); pos = {}
    for n, im in sorted(items.items(), key=lambda t: (-t[1].height, -t[1].width)):
        w, h = im.width + 4, im.height + 4; best = None
        for x in range(0, W - w + 1, 2):
            y = sky[x:x + w].max()
            if y + h <= H0 and (best is None or y < best[0]): best = (y, x)
        assert best, "atlas plein : " + n
        y, x = best; sky[x:x + w] = y + h; at.paste(im, (int(x) + 2, int(y) + 2)); pos[n] = (int(x) + 2, int(y) + 2, im.width, im.height)
    return at, pos, sky.max()
def crop(im, th=5):
    b = im.getchannel("A").point(lambda v: 255 if v > th else 0).getbbox(); return im.crop(b), b
K = 1.0
it, meta = {}, {}
for n, (cz, px) in OB.items():
    im = Image.open(f"{src}/o/{n}.png").convert("RGBA")
    if n.startswith(("rel_", "ic_")):
        c, _ = crop(im, 40); s = 132 if n[0] == "r" else 60; k = s / max(c.size); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS); o = Image.new("RGBA", (s, s)); o.paste(c, ((s - c.width) // 2, (s - c.height) // 2)); save(o, n, 90); continue
    A = np.asarray(im).astype(float).copy(); h_, w_ = A.shape[:2]; xx, yy = np.arange(w_)[None, :], np.arange(h_)[:, None]   # l'ombre meurt avant le bord du cadre
    d = .34 if n.startswith(("sapin", "feu")) else .16; f = np.clip((w_ - 1 - xx) / (w_ * d), 0, 1) * np.clip(np.minimum(yy, h_ - 1 - yy) / 7, 0, 1); f = f * f * (3 - 2 * f); om = np.clip(1 - A[..., :3].max(2) / 26, 0, 1)
    A[..., 3] *= 1 - om * (1 - f); A[..., 3] *= np.where(om > .5, .82, 1); im = Image.fromarray(A.astype("uint8"))
    k = K if not n.startswith("gens") else 1.0
    if n == "barrage": k = .6
    W0, H0 = im.size; im = im.resize((round(W0 * k), round(H0 * k)), Image.LANCZOS); c, b = crop(im); it[n] = c; p = px * k
    meta[n] = [(b[0] - im.width / 2) / p, cz + (im.height / 2 - b[3]) / p, (b[2] - im.width / 2) / p, cz + (im.height / 2 - b[1]) / p]
# ------------------------------------------------ pieces dessinees
def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; x, y = (x - (n - 1) / 2) / (n / 2), (y - (n - 1) / 2) / (n / 2); d = np.hypot(x, y)
    a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = np.clip(f(d, x, y), 0, 1) * 255; return Image.fromarray(a)
def put(n, im, w, cy=0): it[n] = im; h = w * im.height / im.width; meta[n] = [-w / 2, cy - h / 2, w / 2, cy + h / 2]
put("halo", rad(96, lambda d, x, y: np.clip(1 - d, 0, 1) ** 2), 1); put("rond", rad(40, lambda d, x, y: (1 - d) * 12), 1); put("anneau", rad(96, lambda d, x, y: np.exp(-((d - .84) * 13) ** 2)), 1)
rng = np.random.default_rng(3)
def smoke(n):
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1; v = np.zeros((n, n))
    for i in range(9): a, r = i * 2.4, .11 * math.sqrt(i) * 1.3; v = np.maximum(v, np.clip(1 - np.hypot(x - math.cos(a) * r, y - math.sin(a) * r) / rng.uniform(.38, .55), 0, 1))
    a = np.full((n, n, 4), 255, "uint8"); a[..., 3] = np.clip(v * 1.5, 0, 1) ** 1.3 * 230; return Image.fromarray(a)
put("fumee", smoke(64), 1)
def dr(w, h, f, s=4): im = Image.new("RGBA", (w * s, h * s), (255, 255, 255, 0)); f(ImageDraw.Draw(im), s); return im.resize((w, h), Image.LANCZOS)
put("oiseau0", dr(28, 16, lambda d, s: d.line([(0, 2 * s), (8 * s, 5 * s), (14 * s, 12 * s), (20 * s, 5 * s), (28 * s, 2 * s)], fill="white", width=3 * s, joint="curve")), 1)
put("oiseau1", dr(28, 16, lambda d, s: d.line([(0, 12 * s), (8 * s, 6 * s), (14 * s, 7 * s), (20 * s, 6 * s), (28 * s, 12 * s)], fill="white", width=3 * s, joint="curve")), 1)
put("feuille", dr(16, 10, lambda d, s: d.ellipse([0, s, 16 * s, 9 * s], fill="white")), 1)
put("px", Image.new("RGBA", (8, 8), "white"), 1)
put("pale", dr(10, 90, lambda d, s: d.polygon([(4 * s, 90 * s), (6 * s, 90 * s), (8 * s, 60 * s), (5.5 * s, 0), (4.5 * s, 0), (3 * s, 60 * s)], fill="#f3f4f2")), .075, .34)
put("croix", dr(36, 36, lambda d, s: (d.line([(5 * s, 5 * s), (31 * s, 31 * s)], fill="white", width=6 * s), d.line([(31 * s, 5 * s), (5 * s, 31 * s)], fill="white", width=6 * s))), 1)      # le point de croix
def hexa(n):
    y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1; q = np.maximum(np.abs(x), np.abs(y) * .866 + np.abs(x) * .5) / .88; a = np.full((n, n, 4), 255, "uint8"); a[..., 3] = np.clip(np.clip((1 - q) * 14, 0, 1) * (.32 + .9 * np.exp(-((q - .93) * 14) ** 2)), 0, 1) * 255; return Image.fromarray(a)
put("hexa", hexa(110), 1.6)
def canal(n, L, ice):                       # bief : deux berges, l'eau au milieu ; tournable
    y, x = np.mgrid[0:n, 0:L].astype(float); v = (y - n / 2) / (n / 2) + .06 * np.sin(x * .35) ; g = rng.normal(0, 1, (n, L)); g = sum(np.roll(g, (a, b), (0, 1)) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9 * 60
    a = np.zeros((n, L, 4)); e = np.abs(v); bank = np.array([150, 118, 78] if not ice else [222, 230, 240.]); wat = np.array([70, 138, 142] if not ice else [160, 192, 208.])
    t = np.clip((e - .50) * 7, 0, 1)[..., None]; a[..., :3] = wat * (1 - t) + bank * t + g[..., None] * .35; a[..., :3] -= (np.exp(-((v + .42) * 7) ** 2) * 55)[..., None]; a[..., 3] = np.clip((.98 - e) * 6, 0, 1) * 255
    f = np.clip(np.minimum(x, L - 1 - x) / 5, 0, 1); a[..., 3] *= f; return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))
put("canal1", canal(30, 124, 0), 1.72); put("canal3", canal(30, 124, 1), 1.72)
def bassin(ice): b = canal(58, 58, ice); y, x = np.mgrid[0:58, 0:58] / 28.5 - 1; d = np.hypot(x, y); a = np.asarray(b).astype(float).copy(); c = [np.array(q, float) for q in (([70, 138, 142], [150, 118, 78]) if not ice else ([160, 192, 208], [222, 230, 240]))]; t = np.clip((d - .62) * 8, 0, 1)[..., None]; a[..., :3] = c[0] * (1 - t) + c[1] * t - (np.exp(-((d - .6) * 9) ** 2) * (y < 0) * 40)[..., None]; a[..., 3] = np.clip((.97 - d) * 9, 0, 1) * 255; return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))
put("bassin1", bassin(0), .74); put("bassin3", bassin(1), .74)
S = 2048
at, pos, h = pack(it, S, S); h = int(h); at = at.crop((0, 0, S, h)); print("atlas :", h, "/", S); save(at, "atlas", 90)
SP = {n: [round(v, 3) for v in meta[n]] + [round(pos[n][0] / S, 5), round((pos[n][1] + pos[n][3]) / h, 5), round((pos[n][0] + pos[n][2]) / S, 5), round(pos[n][1] / h, 5)] for n in it}
# ------------------------------------------------ portraits : pieces rognees, collees a leur place par le canevas
fi, fm = {}, {}
for f in glob.glob(src + "/p/*.png"): n = os.path.basename(f)[:-4]; c, b = crop(Image.open(f).convert("RGBA")); fi[n] = c; fm[n] = b[:2]
at, pos, h = pack(fi, 2048, 2400); at = at.crop((0, 0, 2048, int(h))); print("portraits :", h); save(at, "visages", 90)
FP = {n: [*pos[n], *fm[n]] for n in fi}
for i in range(4): save(Image.open(f"{src}/sol_{i}.png").convert("RGBA"), "sol%d" % i, 84)
m = Image.open(src + "/sol_masque.png").convert("RGBA"); bg = Image.new("RGBA", m.size, "black"); bg.alpha_composite(m); bg.convert("RGB").filter(ImageFilter.GaussianBlur(.7)).save(out + "/img/masque.webp", quality=85)
open(out + "/pieces.js", "w").write("'use strict';\n/* Produit par art/pack.py : ne pas modifier a la main. */\nconst GEO=" + json.dumps(geo, separators=(",", ":")) + ";\nconst SP=" + json.dumps(SP, separators=(",", ":")) + ";\nconst FP=" + json.dumps(FP, separators=(",", ":")) + ";\n")
