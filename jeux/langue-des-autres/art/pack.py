"""Assemble les rendus : une planche par personnage, une planche d'objets + effets, un decor par lieu.
  python3 art/pack.py <rendus> game/images.js"""
import sys, json, base64, io
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
P = "orda kesh tam brum ilve dovan lio maoue nahe".split(); Q = "repos moi toi offre refus colere peine joie".split()
O = "eau braise grain pierre barque parole lanterne torche soupe farine brume larme corde rame lampe cadeau bol k1 k2 k3 i1 i2 i3 tente".split()
D = "foyer marche rite conseil camp hameau chant nuit pont".split()

def pack(ims, W, H, G=3):
    """lignes de ciel ; ims : nom -> (image, cx, cz, px)"""
    at = np.zeros((H, W, 4), "uint8"); sky = np.zeros(W, int); meta = {}; L = []
    for n, (im, cx, cz, px) in ims.items():
        w, h = im.size; x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 5 else 0).getbbox()
        L.append((n, im.crop((x0, y0, x1, y1)), [cx + (x0 - w / 2) / px, cz + (h / 2 - y1) / px, cx + (x1 - w / 2) / px, cz + (h / 2 - y0) / px]))
    for n, c, m in sorted(L, key=lambda t: -t[1].height):
        w, h = c.width + G, c.height + G; best = None
        for x in range(0, W - w + 1, 2):
            y = sky[x:x + w].max()
            if y + h <= H and (best is None or y < best[0]): best = (y, x)
        if not best: return None
        y, x = best; sky[x:x + w] = y + h; at[y + 1:y + 1 + c.height, x + 1:x + 1 + c.width] = np.asarray(c)
        meta[n] = [round(v, 4) for v in m] + [round((x + 1) / W, 5), round((y + 1) / H, 5), round((x + 1 + c.width) / W, 5), round((y + 1 + c.height) / H, 5)]
    return Image.fromarray(at), meta

def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; X = x / (n - 1) * 2 - 1; Y = y / (n - 1) * 2 - 1; d = np.clip(np.hypot(X, Y), 0, 1)
    a = np.full((n, n, 4), 255, "uint8"); a[..., 3] = np.clip(f(d, X, Y), 0, 1) * (d < 1) * 255; return Image.fromarray(a), 0, 0, n / 2

def uri(im, q):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=88); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()

U, M, tot = {}, {}, 0
for p in P:
    ims = {q: (Image.open(f"{src}/{p}_{q}.png").convert("RGBA"), 0, 1.03, 215) for q in Q}
    for k in (1, .96, .92, .88, .84, .8, .76):
        r = pack({q: (i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS), 0, 1.03, 215 * k) for q, (i, *_) in ims.items()}, 1024, 512 if p in ("tam", "lio") else 1024)
        if r: break
    U[p], M[p] = uri(r[0], 84), r[1]; print(p, k, len(U[p]) // 1024, "Ko")
o = {}
for n in O:
    im = Image.open(f"{src}/o_{n}.png").convert("RGBA"); big = n[0] in "ki" and len(n) == 2 or n == "tente"; k = 1 if not big else .8
    o[n] = (im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), 0, .95 if big else .17, (145 if big else 230) * k)
o["halo"] = rad(96, lambda d, x, y: (1 - d) ** 2 * .9); o["point"] = rad(24, lambda d, x, y: (1 - d) * 2.5); o["fumee"] = rad(96, lambda d, x, y: (1 - d ** 1.6) * .5); o["ombre"] = rad(64, lambda d, x, y: (1 - d) ** 1.3)
o["anneau"] = rad(96, lambda d, x, y: np.exp(-((d - .84) * 13) ** 2))
im, m = pack(o, 1024, 1024); U["objets"], M["objets"] = uri(im, 86), m
for d in D: U["d_" + d] = uri(Image.open(f"{src}/d_{d}.png").convert("RGB"), 80)
open(out, "w").write("/* genere par art/pack.py */\nconst PLANCHES=" + json.dumps(M, separators=(",", ":")) + ";\nconst IMAGES={\n" + ",\n".join(f'"{k}":"{v}"' for k, v in U.items()) + "};\n")
print("total", sum(map(len, U.values())) // 1024, "Ko")
