"""Assemble les rendus en un atlas et prépare les sols.
Usage : python3 art/pack.py <dossier_rendus> game        -> game/atlas.js, game/sols.js, game/portraits.js"""
import sys, json, base64, io, glob, os, re
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]
W, H = 4096, 2048
PX = 72
CZ = dict(h0=.62, h1=.62, h2=.62, gro=.3, cra=.5, gad=.5, bel=.4, bou=.5, mor=.45, tis=.65, thi=.45, bet=.7, tot=.85, b1=1.1, b2=1.0, b3=.7, b4c=1.0, b4o=1.0,
          pillar=.75, wallh=.3, wallv=.3, vase0=.4, vase1=.4, plate0=0, plate1=0, lantern0=.95, lantern1=.95, sprout=.75, arch=1.2, coin=0, pearl=0, heart=0, w0=0, w1=0, w2=0, w3=.1)
ims = {}
for n, cz in CZ.items():
    fs = [f"{src}/{n}.png"] if os.path.exists(f"{src}/{n}.png") else sorted(glob.glob(f"{src}/{n}_*.png"), key=lambda f: int(re.search(r"_(\d+)\.png", f)[1]))
    if not fs: print("manque", n)
    for f in fs:
        k = os.path.basename(f)[:-4]
        ims[k] = (Image.open(f).convert("RGBA"), cz, PX)

def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]
    x, y = x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1
    d = np.hypot(x, y)
    v = np.clip(f(np.clip(d, 0, 1), x, y), 0, 1) * (d < 1)
    a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = v * 255
    return Image.fromarray(a)
E = np.exp
ims["glow"] = (rad(128, lambda d, x, y: (1 - d) ** 2 * (1 + .6 * E(-d * 8)) * .8), 0, 64)
ims["dot"] = (rad(48, lambda d, x, y: np.clip((1 - d) * 8, 0, 1)), 0, 24)
ims["blob"] = (rad(96, lambda d, x, y: np.clip(1.15 - d * 1.15, 0, 1) ** 1.2), 0, 48)
ims["ring"] = (rad(256, lambda d, x, y: E(-((d - .94) * 34) ** 2)), 0, 128)
ims["wave"] = (rad(256, lambda d, x, y: E(-((d - .92) * 16) ** 2) + np.where(d < .92, d ** 6 * .45, 0)), 0, 128)
ims["disc"] = (rad(192, lambda d, x, y: np.clip((1 - d) * 40, 0, 1) * (.35 + .65 * d ** 5)), 0, 96)
ims["dash"] = (rad(256, lambda d, x, y: np.clip(1 - np.abs(d - .93) * 26, 0, 1) * (np.sin(np.arctan2(y, x) * 18) > -.1)), 0, 128)
ims["orb"] = (rad(64, lambda d, x, y: np.clip((1 - d) * 9, 0, 1)), 0, 32)                      # balle ennemie : coeur blanc, corps rouge, contour noir
a = np.asarray(ims["orb"][0]).copy(); y, x = np.mgrid[0:64, 0:64] / 31.5 - 1; d = np.hypot(x, y)[..., None]
st = lambda e0, e1: np.clip((d - e0) / (e1 - e0), 0, 1)
a[..., :3] = ((np.array([255, 244, 226]) * (1 - st(.26, .40)) + np.array([255, 38, 48]) * st(.26, .40)) * (1 - st(.70, .80)) + np.array([40, 4, 14]) * st(.70, .80)).astype("uint8")
ims["orb"] = (Image.fromarray(a), 0, 32)
ims["spark"] = (rad(64, lambda d, x, y: E(-np.abs(x) * 22) * (1 - np.abs(y)) ** 2 + E(-np.abs(y) * 22) * (1 - np.abs(x)) ** 2 + E(-d * 9)), 0, 32)
def shape(w, h, f):
    y, x = np.mgrid[0:h, 0:w]; x, y = x / (w - 1) * 2 - 1, y / (h - 1) * 2 - 1
    a = np.zeros((h, w, 4), "uint8"); a[..., :3] = 255; a[..., 3] = np.clip(f(x, y), 0, 1) * 255; return Image.fromarray(a)
ims["bolt"] = (shape(96, 32, lambda x, y: np.clip((1 - np.abs(x)) * 5 * (.5 + .5 * (x + 1) / 2) - np.abs(y) * 2.0 + .3, 0, 1) * np.clip((x + 1.02) * 1.2, 0, 1)), 0, 64)   # tir ami
ims["shard"] = (shape(32, 32, lambda x, y: np.clip((.75 - np.abs(x) * .7 - np.abs(y + x * .3)) * 9, 0, 1)), 0, 32)
ims["chev"] = (shape(48, 48, lambda x, y: np.clip((.26 - np.abs((x - .15) + np.abs(y) * .9 - .1)) * 9, 0, 1) * (np.abs(y) < .92)), 0, 48)
ims["line"] = (shape(8, 32, lambda x, y: np.clip(1 - np.abs(y), 0, 1) ** 1.3), 0, 32)
ims["px"] = (Image.new("RGBA", (8, 8), (255,) * 4), 0, 8)

rects = []
for n, (im, cz, px) in ims.items():
    w, h = im.size
    A = np.asarray(im).copy(); 
    if n in ("pillar", "wallh", "wallv", "vase0", "vase1", "plate0", "plate1", "lantern0", "lantern1", "sprout", "arch"):   # ombre cuite : retire le voile et teinte en encre
        al = A[..., 3].astype(float); lum = A[..., :3].max(-1); sh = (lum < 12) & (al < 250)
        al = np.where(sh, np.clip((al - 26) * 1.1, 0, 255), al); A[..., 3] = al; A[sh, :3] = (22, 16, 34)
    im = Image.fromarray(A)
    bb = im.getchannel("A").point(lambda v: 255 if v > 5 else 0).getbbox()
    if n in ("line", "px"): bb = (0, 0, w, h)
    x0, y0, x1, y1 = bb
    rects.append((n, im.crop(bb), dict(x0=(x0 - w / 2) / px, x1=(x1 - w / 2) / px, y1=cz + (h / 2 - y0) / px, y0=cz + (h / 2 - y1) / px)))
rects.sort(key=lambda r: -r[1].height)
atlas = np.zeros((H, W, 4), "uint8"); sky = np.zeros(W, int); G = 4; meta = {}
for n, c, m in rects:
    w, h = c.width + G, c.height + G; best = None
    for x in range(0, W - w + 1, 8):
        y = sky[x:x + w].max()
        if y + h <= H and (best is None or y < best[0]): best = (y, x)
    assert best, "atlas plein : " + n
    y, x = best; sky[x:x + w] = y + h
    atlas[y + 2:y + 2 + c.height, x + 2:x + 2 + c.width] = np.asarray(c)
    i = .5 if n in ("line", "px") else 0
    m.update(u0=(x + 2 + i * 4) / W, u1=(x + 2 + c.width - i * 4) / W, v0=(y + 2 + (i * 4 if n == "px" else 0)) / H, v1=(y + 2 + c.height - (i * 4 if n == "px" else 0)) / H)
    meta[n] = {k: round(v, 5) for k, v in m.items()}
print("hauteur atlas", sky.max(), "sur", H, len(meta), "images")
im = Image.fromarray(atlas); im.save(src + "/../atlas.png")
def uri(im, q, **k):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, **k)
    return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
a = uri(im, 84, alpha_quality=88)
open(out + "/atlas.js", "w").write(f"/* généré par art/pack.py */\nconst ATLAS={json.dumps(meta, separators=(',', ':'))};\nconst ATLAS_SRC='{a}';\n")
fl = []
for k in range(5):
    f = f"{src}/floor{k}.png"
    im = Image.open(f).convert("RGB") if os.path.exists(f) else Image.new("RGB", (1024, 2048), [(104, 134, 118), (134, 82, 64), (112, 106, 142), (54, 104, 112), (158, 156, 160)][k])
    if k == 3:                                    # feuilles superposées : le rendu laisse de petits trous noirs, on les bouche
        px = np.asarray(im, np.float32); m = Image.fromarray(((px.max(2) < 26) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(5))
        bad = np.asarray(m) > 0; bad[460:1590, 100:925] = False; px = px.copy(); px[bad] = (62, 132, 98); im = Image.fromarray(px.astype("uint8"))
    if k == 4: im = Image.fromarray((np.asarray(im, np.float32) * (.70, .71, .78)).clip(0, 255).astype("uint8"))   # assez sombre pour que la porcelaine ressorte
    fl.append(uri(im, 80))
open(out + "/sols.js", "w").write("/* généré par art/pack.py */\nconst SOLS=" + json.dumps(fl) + ";\n")
po = [uri(Image.open(f"{src}/big{t}.png").convert("RGBA"), 86) if os.path.exists(f"{src}/big{t}.png") else "" for t in range(3)]
open(out + "/portraits.js", "w").write("/* généré par art/pack.py */\nconst PORTRAITS=" + json.dumps(po) + ";\n")
print("atlas", len(a) // 1024, "Ko, sols", sum(map(len, fl)) // 1024, "Ko, portraits", sum(map(len, po)) // 1024, "Ko")
