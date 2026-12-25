"""Atlas des objets + fonds en WebP, chacun dans un petit script (marche en file://, dans l'APK et en ligne).
python3 art/pack.py <objets> <fonds> game"""
import sys, json, base64, io, os
import numpy as np
from PIL import Image
O, B, G = sys.argv[1:4]; PX = 1024 / 7.8
def grade(im, sat=1.22, con=1.06):
    a = np.asarray(im.convert("RGBA")).astype(np.float32) / 255; c = a[..., :3]; l = (c @ np.array([.3, .59, .11], np.float32))[..., None]
    a[..., :3] = np.clip((l + (c - l) * sat - .5) * con + .515, 0, 1); return Image.fromarray((a * 255 + .5).astype("uint8"))
def put(n, im, q):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=90); s = base64.b64encode(b.getvalue()).decode(); open(f"{G}/img/{n}.js", "w").write(f"IMG.{n}='{s}';\n"); print(n, im.size, len(s) // 1024, "ko")
def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; X, Y = x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1; d = np.hypot(X, Y); v = np.clip(f(d, X, Y), 0, 1) * (d < 1); a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = v * 255; return Image.fromarray(a)
R = []; meta = json.load(open(f"{O}/objets.json"))
for n, (w, h, base, dx) in meta.items():
    im = grade(Image.open(f"{O}/{n}.png")); a = np.asarray(im).copy(); W_, H_ = im.size
    m = np.minimum(np.minimum(np.arange(W_)[None, :], np.arange(W_)[::-1][None, :]), np.minimum(np.arange(H_)[:, None], np.arange(H_)[::-1][:, None])); dark = a[..., :3].max(-1) < 40
    f = np.where(dark, np.clip(m / 14, 0, 1), 1); a[..., 3] = a[..., 3] * f          # ombres fondues au bord du cadre
    a[a[..., 3] < 5] = 0; im = Image.fromarray(a); x0, y0, x1, y1 = im.getchannel("A").getbbox()
    # l'origine (0,0) de l'objet est à dx à gauche du centre et à base au-dessus du bas
    ox, oy = W_ / 2 - dx * PX, H_ - base * PX
    s = np.flatnonzero((a[..., 3] > 200).any(1)); R.append([n, im.crop((x0, y0, x1, y1)), dict(x0=(x0 - ox) / PX, x1=(x1 - ox) / PX, y1=(oy - y0) / PX, y0=(oy - y1) / PX, h=(oy - s[0]) / PX)])
def fx(n, im, px): w, h = im.size; R.append([n, im, dict(x0=-w / 2 / px, x1=w / 2 / px, y0=-h / 2 / px, y1=h / 2 / px, h=h / px)])
fx("glow", rad(128, lambda d, x, y: (1 - d) ** 2 * .9), 64); fx("dot", rad(48, lambda d, x, y: (1 - d) * 6), 24)
fx("ring", rad(128, lambda d, x, y: np.exp(-((d - .8) * 16) ** 2)), 64); fx("disc", rad(128, lambda d, x, y: .30 * (d < .82) + np.exp(-((d - .82) * 22) ** 2)), 64)
fx("eclat", rad(96, lambda d, x, y: np.exp(-np.abs(x) * 20) * (1 - np.abs(y)) ** 2 + np.exp(-np.abs(y) * 20) * (1 - np.abs(x)) ** 2 + np.exp(-d * 8)), 48)
fx("onde", rad(96, lambda d, x, y: sum(np.exp(-((d - r) * 26) ** 2) for r in (.28, .56, .84)) * (np.abs(np.arctan2(y, x)) < .8)), 48)
fx("volute", rad(96, lambda d, x, y: np.exp(-((x - .22 * np.sin(y * 5.5)) * 13) ** 2) * (1 - np.abs(y) ** 3)), 48)
R.append(["px", Image.new("RGBA", (12, 12), (255,) * 4), dict(x0=0, x1=1, y0=0, y1=1, h=1)])
R.sort(key=lambda r: -r[1].height); W, H = 2048, 2048; at = Image.new("RGBA", (W, H)); x = y = 4; rh = 0; A = {}
for n, im, m in R:
    if x + im.width + 6 > W: x, y, rh = 4, y + rh + 6, 0
    if y + im.height > H: sys.exit("atlas plein : " + n)
    at.paste(im, (x, y)); A[n] = dict(u0=(x + .5) / W, u1=(x + im.width - .5) / W, v0=(y + .5) / H, v1=(y + im.height - .5) / H, **m); x += im.width + 6; rh = max(rh, im.height)
print("hauteur utilisée", y + rh); 
for k in A: A[k] = {q: round(float(v), 5) for q, v in A[k].items()}
open(f"{G}/atlas.js", "w").write("'use strict';\nvar ATLAS = " + json.dumps(A).replace("}, ", "},\n") + ";\n"); put("atlas", at, 90)
for f in sorted(os.listdir(B)):
    if f.endswith(".png"): im = grade(Image.open(f"{B}/{f}"), 1.2 if "maison" not in f else 1.12); put(f[:-4], im, 84)
