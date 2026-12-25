"""Assemble tous les rendus dans un atlas unique 2048x2048. python3 art/pack.py <dossier_rendus> game/atlas.js"""
import sys, json, base64, io, glob, os
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; W = 2048; ims = {}
def get(p, u, cx, cz, k=1.0):
    """u : unites d'affichage par pixel ; (cx, cz) centre du cadre en unites de modele, z vers le haut ; k : reduction"""
    n = os.path.basename(p)[:-4]; im = Image.open(p).convert("RGBA")
    if k != 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    ims[n] = (im, u / k, cx, cz)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import re
def frames(f):                                      # relit les cadres dans les scripts Blender
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f)).read(); return t
for p in glob.glob(src + "/*.png"):
    n = os.path.basename(p)[:-4]
    if n[:-1] in ("voiture", "cuisine", "serre", "theatre"): get(p, .5, 0, .62)                # 100 px = 1 unite = 50 u
L = {"loco": (80, -.1, .93), "roue0": (110, 0, 0), "roue1": (110, 0, 0), "roulette": (110, 0, 0), "bielle": (90, 0, 0), "tas": (80, 0, .2), "boulet": (90, 0, 0), "sac": (110, 0, .32)}
for n in ["loco0", "loco1", "loco2", "loco3", *list(L)[1:]]: px, cx, cz = L.get(n) or L["loco"]; get(f"{src}/{n}.png", 50 / px, cx, cz)
for p in glob.glob(src + "/p/*.png"): get(p, 50 / 125, 0, .69)
t = frames("decor.py"); D = {}
for m in re.finditer(r'"?(\w+)"?\s*[:=]\s*\([^()]*(?:\([^()]*\))?[^()]*,\s*\((\d+), ([\d.]+), ([\d.]+), (-?[\d.]+), (-?[\d.]+)\)', t): D[m[1]] = (int(m[2]), float(m[5]), float(m[6]))
for p in sorted(glob.glob(src + "/d/*.png")):
    n = os.path.basename(p)[:-4]; q = D.get(n) or D.get(n[:-1]); assert q, n; get(p, 50 / q[0], q[1], q[2])
for p in glob.glob(src + "/i/*.png"): get(p, 24 / 44, 0, 0); ims["i_" + os.path.basename(p)[:-4]] = ims.pop(os.path.basename(p)[:-4])
def rad(n, f, u=1):
    y, x = np.mgrid[0:n, 0:n]; x = x / (n - 1) * 2 - 1; y = y / (n - 1) * 2 - 1; d = np.hypot(x, y); v = np.clip(f(np.clip(d, 0, 1), x, y), 0, 1) * (d < 1)
    a = np.full((n, n, 4), 255, "uint8"); a[..., 3] = v * 255; return Image.fromarray(a)
G = {"glow": (128, lambda d, x, y: (1 - d) ** 2 * (.8 + .5 * np.exp(-d * 8))), "dot": (32, lambda d, x, y: np.clip((1 - d) * 5, 0, 1)), "ring": (128, lambda d, x, y: np.exp(-((d - .84) * 18) ** 2)), "disc": (64, lambda d, x, y: np.clip((1 - d) * 24, 0, 1)),
     "spark": (64, lambda d, x, y: np.exp(-np.abs(x) * 22) * (1 - np.abs(y)) ** 2 + np.exp(-np.abs(y) * 22) * (1 - np.abs(x)) ** 2 + np.exp(-d * 9))}
for k, (n, f) in G.items(): ims[k] = (rad(n, f), 2 / n, 0, 0)         # rayon = 1
rng = np.random.default_rng(3); n = 128; y, x = np.mgrid[0:n, 0:n] / (n / 2) - 1; a = np.zeros((n, n))   # bouffee de fumee
for i in range(26): q = rng.random() ** .6 * .55; t = rng.random() * 6.28; r = rng.uniform(.2, .42); d = np.hypot(x - q * np.cos(t), y - q * np.sin(t)) / r; a = np.maximum(a, np.clip(1 - d, 0, 1) ** .7 * rng.uniform(.6, 1))
sh = np.clip(.62 - .38 * y - .2 * x, .35, 1); im = np.zeros((n, n, 4), "uint8"); im[..., :3] = (sh * 255)[..., None]; im[..., 3] = np.clip(a * 1.2, 0, 1) * 230; ims["puff"] = (Image.fromarray(im), 2 / n, 0, 0)
ims["px"] = (Image.new("RGBA", (8, 8), (255,) * 4), 1 / 8, 0, 0)
fl = np.zeros((96, 64, 4), "uint8"); yy, xx = np.mgrid[0:96, 0:64]; t = (95 - yy) / 95; w = np.sin(np.clip(t * 1.05 + .08, 0, 1) ** .72 * np.pi) * 26 + .01; e = 1 - np.abs(xx - 32) / w; c = np.clip(e, 0, 1); fl[..., 0] = 255; fl[..., 1] = np.clip(90 + 170 * c * (1.15 - t), 0, 255); fl[..., 2] = np.clip(20 + 170 * (c - .45) * (1 - t) * 1.6, 0, 200); fl[..., 3] = np.clip(e * 4, 0, 1) * 255; ims["feu"] = (Image.fromarray(fl), 1 / 48, 0, 1)
R = []
for n, (im, u, cx, cz) in ims.items():
    w, h = im.size; x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox(); c = im.crop((x0, y0, x1, y1))
    k = 1 if n in G or n in ("puff", "px", "feu") or n.startswith("i_") else 50
    R.append((n, c, dict(x0=cx * k + (x0 - w / 2) * u, x1=cx * k + (x1 - w / 2) * u, y0=-cz * k + (y0 - h / 2) * u, y1=-cz * k + (y1 - h / 2) * u)))   # y vers le bas, origine au sol
R.sort(key=lambda r: (-r[1].height, -r[1].width)); A = np.zeros((W, W, 4), "uint8"); sky = np.zeros(W, int); G2 = 4; meta = {}
free = []
for n, c, m in R:
    w, h = c.width + G2, c.height + G2; best = None
    for i, (fx, fy, fw, fh) in enumerate(free):                   # trous laisses sous la ligne de ciel
        if w <= fw and h <= fh and (best is None or fh - h < best[0]): best = (fh - h, i)
    if best: fx, fy, fw, fh = free.pop(best[1]); x, y = fx, fy; free += [(fx + w, fy, fw - w, h), (fx, fy + h, fw, fh - h)]
    else:
        for x in range(0, W - w + 1, 2):
            y = sky[x:x + w].max()
            if y + h <= W and (best is None or y < best[0]): best = (y, x)
        assert best, "atlas plein : " + n
        y, x = best; q = x
        while q < x + w:                                          # recupere les trous
            e = q
            while e < x + w and sky[e] == sky[q]: e += 1
            if y - sky[q] > 20 and e - q > 20: free.append((q, int(sky[q]), e - q, int(y - sky[q])))
            q = e
        sky[x:x + w] = y + h
    A[y + 2:y + 2 + c.height, x + 2:x + 2 + c.width] = np.asarray(c)
    m.update(u0=(x + 2) / W, u1=(x + 2 + c.width) / W, v0=(y + 2) / W, v1=(y + 2 + c.height) / W); meta[n] = {k: round(float(v), 5) for k, v in m.items()}
print("hauteur", sky.max(), "sprites", len(meta)); im = Image.fromarray(A); im.save(src + "/../atlas.png")
b = io.BytesIO(); im.save(b, "WEBP", quality=84, method=6, alpha_quality=88); d = base64.b64encode(b.getvalue()).decode()
open(out, "w").write(f"/* genere par art/pack.py */\nconst ATLAS={json.dumps(meta, separators=(',', ':'))};\nconst ATLAS_SRC='data:image/webp;base64,{d}';\n"); print("atlas.js", len(d) // 1024, "Ko")
