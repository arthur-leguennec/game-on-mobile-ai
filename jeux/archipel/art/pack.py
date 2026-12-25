"""Assemble les rendus en un atlas unique, prépare chiffres, polices et scènes.
python3 art/pack.py <rendus> <dossier des paquets fontsource> game"""
import sys, json, base64, io, glob, subprocess, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
src, fonts, out = sys.argv[1:4]
W = 2048; ims = {}
FR = {"i": (3.5, .12), "v": (3.5, .12), "t": (1.8, .02), "c": (3.0, .1), "b": (1.0, 0), "l": (.5, 0), "p": (.62, .02)}
for f in sorted(glob.glob(src + "/[!s]*.png")):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert("RGBA"); size, cz = FR[n[0]]
    if n[0] == "c":                                   # nuages : bords doux
        im = im.filter(ImageFilter.GaussianBlur(3))
    ims[n] = (im, im.width / size)
def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; u, v = x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1; d = np.hypot(u, v)
    a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = np.clip(f(d, u, v), 0, 1) * 255; return Image.fromarray(a)
ims["glow"] = (rad(128, lambda d, x, y: np.clip(1 - d, 0, 1) ** 2), 64)
ims["dot"] = (rad(40, lambda d, x, y: np.clip((1 - d) * 9, 0, 1)), 20)
ims["ring"] = (rad(128, lambda d, x, y: np.exp(-((d - .85) * 16) ** 2)), 64)
ims["puff"] = (rad(96, lambda d, x, y: np.clip(1 - d, 0, 1) ** .9 * .8), 48)
ims["drop"] = (rad(40, lambda d, x, y: np.clip((.62 - np.hypot(x / np.clip((y + 1) * .62, .05, 1), np.maximum(0, y - .2))) * 8, 0, 1) * (y > -.95)), 20)
ims["px"] = (Image.new("RGBA", (8, 8), (255,) * 4), 8)
b = Image.new("RGBA", (64, 32), (255, 255, 255, 0)); ImageDraw.Draw(b).rounded_rectangle((0, 0, 63, 31), 15, fill=(255,) * 4); ims["pill"] = (b, 32)
# coeur de la fumée d'ombre sous chaque île
ims["shade"] = (rad(96, lambda d, x, y: np.clip(1 - d, 0, 1) ** 1.6 * .8), 48)

os.makedirs(src + "/../fonts", exist_ok=True); css = []
CH = "".join(chr(c) for c in range(32, 127)) + "àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŒÆ«»’‘“”–—…·×→←↑↓•°\u00a0\u202f−"
for fam, pat, lim, wr in (("Fraunces", "fraunces*/files/*latin-full-normal.woff2", {"opsz": 60, "SOFT": 100, "WONK": 0}, "400 900"), ("Atkinson", "atkinson*/files/*latin-wght-normal.woff2", {}, "200 800")):
    f = TTFont(glob.glob(f"{fonts}/{pat}")[0]); f.flavor = None
    if lim: f = instantiateVariableFont(f, {k: v for k, v in lim.items() if k in {a.axisTag for a in f["fvar"].axes}})
    o = subset.Options(); o.layout_features = ["kern", "liga", "mark", "mkmk", "ccmp", "lnum"]; s = subset.Subsetter(o); s.populate(text=CH); s.subset(f)
    p = f"{src}/../fonts/{fam}.ttf"; f.save(p); f.flavor = "woff2"; q = io.BytesIO(); f.save(q)
    css.append(f"@font-face{{font-family:{fam};font-weight:{wr};font-display:block;src:url(data:font/woff2;base64,{base64.b64encode(q.getvalue()).decode()})}}")
open(out + "/fonts.css", "w").write("/* Fraunces et Atkinson Hyperlegible Next, licence SIL OFL 1.1 */\n" + "\n".join(css) + "\n")
ft = ImageFont.truetype(f"{src}/../fonts/Atkinson.ttf", 40); ft.set_variation_by_axes([800])
for i, c in enumerate("0123456789+−?→!"):
    w = round(ft.getlength(c)) + 4; g = Image.new("RGBA", (w, 48), (255, 255, 255, 0)); ImageDraw.Draw(g).text((2, 24), c, font=ft, fill=(255,) * 4, anchor="lm"); ims["n" + str(i)] = (g, 40)

items = []
for n, (im, px) in ims.items():
    bb = im.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox()
    if n[0] == "n": bb = (0, 0) + im.size
    c = im.crop(bb); w, h = im.size
    items.append((n, c, dict(x0=(bb[0] - w / 2) / px, x1=(bb[2] - w / 2) / px, y0=(bb[1] - h / 2) / px, y1=(bb[3] - h / 2) / px)))
items.sort(key=lambda r: -r[1].height); atlas = np.zeros((1024, W, 4), "uint8"); sky = np.zeros(W, int); meta = {}
for n, c, m in items:
    w, h = c.width + 4, c.height + 4; best = min(((sky[x:x + w].max(), x) for x in range(0, W - w + 1, 4)))
    y, x = best; assert y + h <= 1024, n; sky[x:x + w] = y + h; atlas[y + 2:y + 2 + c.height, x + 2:x + 2 + c.width] = np.asarray(c)
    m.update(u0=(x + 2) / W, u1=(x + 2 + c.width) / W, v0=(y + 2) / 1024, v1=(y + 2 + c.height) / 1024); meta[n] = {k: round(float(v), 5) for k, v in m.items()}
print("hauteur atlas", sky.max()); im = Image.fromarray(atlas); im.save(src + "/../atlas.png")
def uri(im, q): b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=90); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
u = uri(im, 87); sc = {}
for f in sorted(glob.glob(src + "/s_*.png")): sc[os.path.basename(f)[2:-4]] = uri(Image.open(f).convert("RGBA"), 84)
open(out + "/atlas.js", "w").write("/* généré par art/pack.py */\nconst ATLAS=" + json.dumps(meta, separators=(",", ":")) + f";\nconst ATLAS_SRC='{u}';\n")
open(out + "/scenes.js", "w").write("/* généré par art/pack.py */\nconst SCENES=" + json.dumps(sc, separators=(",", ":")) + ";\n")
print("atlas", len(u) // 1024, "Ko ; scènes", sum(map(len, sc.values())) // 1024, "Ko")
