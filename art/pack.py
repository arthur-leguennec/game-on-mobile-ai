"""Assemble les rendus Blender en un atlas unique + profils de collision exacts.
Usage : python3 art/pack.py <dossier_rendus> game/atlas.js"""
import sys, json, base64, io
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]
W = 2048
# nom : (centre x, centre z, px/m) du cadre de rendu
B = (0, 1.45, 72)
R = (0, -3.6, 48)
FR = {**{f"boat{i}": B for i in range(6)}, "reef0": R, "reef1": R, "reef2": R, "arch0": (0, -.7, 42), "arch1": (0, -.7, 42),
      "ice0": (0, -.35, 60), "ice1": (0, -.35, 60), "buoy": (0, .1, 64), "floe": (0, -.7, 42), "whale": (-.2, -1.4, 44), "star": (0, 0, 72), "lantern": (0, 0, 64),
      "isle0": (0, 3.5, 42), "isle1": (0, 3.5, 42), "isle2": (0, 3.5, 42), "far0": (0, 3.1, 26), "far1": (0, 3.1, 26), "jelly": (0, -.55, 52),
      "cloud0": (0, 1.3, 34), "cloud1": (0, 1.3, 34), "storm": (0, 2.1, 46)}
ims = {}
for n, (cx, cz, px) in FR.items():
    im = Image.open(f"{src}/{n}.png").convert("RGBA")
    if n.startswith(("cloud", "storm")):
        im = im.filter(ImageFilter.GaussianBlur(1.6 if n == "storm" else 2.2))
        a = np.asarray(im).astype(float)
        h = np.linspace(1, 0, a.shape[0])[:, None]
        if n != "storm":                       # base fondue dans l'air
            zz = cz + (h - .5) * a.shape[0] / px
            a[..., 3] *= np.clip(zz / 1.1, 0, 1)[...]
        im = Image.fromarray(a.astype("uint8"))
    if n.startswith("far"):
        a = np.asarray(im).copy(); a[:, :, 3] = np.where(a[:, :, 3] > 0, a[:, :, 3], 0); im = Image.fromarray(a)
    ims[n] = (im, cx, cz, px)

def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]
    d = np.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / (n / 2)
    v = np.clip(f(np.clip(d, 0, 1), x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1), 0, 1) * (d < 1)
    a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = v * 255
    return Image.fromarray(a)
ims["glow"] = (rad(128, lambda d, x, y: (1 - d) ** 2 * (1 + .6 * np.exp(-d * 8)) * .8), 0, 0, 64)
ims["dot"] = (rad(32, lambda d, x, y: np.clip((1 - d) * 3, 0, 1)), 0, 0, 16)
ims["ring"] = (rad(128, lambda d, x, y: np.exp(-((d - .82) * 14) ** 2)), 0, 0, 64)
ims["spark"] = (rad(64, lambda d, x, y: np.exp(-np.abs(x) * 22) * (1 - np.abs(y)) ** 2 + np.exp(-np.abs(y) * 22) * (1 - np.abs(x)) ** 2 + np.exp(-d * 9)), 0, 0, 32)
ims["px"] = (Image.new("RGBA", (8, 8), (255,) * 4), 0, 0, 8)

rects = []
for n, (im, cx, cz, px) in ims.items():
    w, h = im.size
    x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox()
    c = im.crop((x0, y0, x1, y1))
    m = dict(x0=cx + (x0 - w / 2) / px, x1=cx + (x1 - w / 2) / px, y1=cz + (h / 2 - y0) / px, y0=cz + (h / 2 - y1) / px)
    if n.startswith(("reef", "arch", "ice", "buoy", "whale", "storm", "floe")):
        a = np.asarray(c)[..., 3] > 110; K = 32
        top, bot = [], []
        for k in range(K):
            col = a[:, int((k + .5) / K * a.shape[1])]
            on = np.flatnonzero(col)
            if not len(on): top.append(-99); bot.append(99); continue
            t = on[0]; e = np.flatnonzero(~col[t:]); b = t + (e[0] if len(e) else len(col) - t)
            top.append(round(m["y1"] - t / px, 2)); bot.append(round(m["y1"] - b / px, 2))
        m["top"], m["bot"] = top, bot
    rects.append((n, c, m))
rects.sort(key=lambda r: -r[1].height)
atlas = np.zeros((2048, W, 4), "uint8")
# placement en lignes de ciel ("skyline")
sky = np.zeros(W, int); G = 4; meta = {}
for n, c, m in rects:
    w, h = c.width + G, c.height + G
    best = None
    for x in range(0, W - w + 1, 4):
        y = sky[x:x + w].max()
        if y + h <= 2048 and (best is None or y < best[0]): best = (y, x)
    assert best, "atlas plein : " + n
    y, x = best; sky[x:x + w] = y + h
    atlas[y + 2:y + 2 + c.height, x + 2:x + 2 + c.width] = np.asarray(c)
    m.update(u0=(x + 2) / W, u1=(x + 2 + c.width) / W, v0=(y + 2) / 2048, v1=(y + 2 + c.height) / 2048)
    meta[n] = {k: (round(v, 5) if isinstance(v, float) else v) for k, v in m.items()}
print("hauteur atlas", sky.max())
Image.fromarray(atlas).save(src + "/../atlas.png")

# ------------------------------------------------ lune : mers + crateres
rng = np.random.default_rng(11); N = 256
y, x = np.mgrid[0:N, 0:N] / (N / 2) - 1
def fbm(s, o=5):
    r = np.zeros((N, N)); am = .5
    for k in range(o):
        g = Image.fromarray(rng.random((s * 2 ** k + 1,) * 2).astype("float32"))
        r += am * np.asarray(g.resize((N, N), Image.BICUBIC)); am *= .5
    return r
A = .74 + .34 * (fbm(5) - .5)
maria = np.zeros((N, N))
for cx, cy, r in ((-.32, -.30, .36), (.18, -.36, .27), (.42, -.10, .24), (-.48, .10, .30), (-.18, .28, .22), (.52, .22, .16), (.05, .02, .16)):
    maria = np.maximum(maria, np.clip(1.25 - np.hypot(x - cx, y - cy) / r + (fbm(6) - .5) * 1.1, 0, 1))
A -= .33 * np.clip(maria * 1.6, 0, 1)
for i in range(150):
    r = .012 + .09 * rng.random() ** 3.2; a = rng.random() * 6.283; q = rng.random() ** .5 * .94
    cx, cy = np.cos(a) * q, np.sin(a) * q; d = np.hypot(x - cx, y - cy) / r
    A += np.where(d < 1, -.13 * (1 - d ** 4) + .10 * np.clip(-(y - cy) / r, -1, 1) * (d ** 2), 0) + .045 * np.exp(-((d - 1.05) * 5) ** 2)
for cx, cy, k in ((-.1, .66, .22), (-.55, -.12, .12)):
    d = np.hypot(x - cx, y - cy); th = np.arctan2(y - cy, x - cx)
    A += k * np.exp(-d * 4.2) * (.35 + .65 * (np.sin(th * 13 + 2 * np.sin(th * 5)) > .35))
moon = Image.fromarray((np.clip(A, 0, 1) * 255).astype("uint8")).convert("RGB")
def uri(im, q):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=90)
    return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
a, mo = uri(Image.fromarray(atlas), 86), uri(moon, 88)
open(out, "w").write(f"/* genere par art/pack.py */\nconst ATLAS={json.dumps(meta, separators=(',', ':'))};\nconst ATLAS_SRC='{a}';\nconst MOON_SRC='{mo}';\n")
print("atlas.js", (len(a) + len(mo)) // 1024, "Ko")
moon.save(src + "/../moon.png")
