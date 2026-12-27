"""Un atlas par souvenir (personnages, objets, caches) + fonds en WebP, chacun dans un petit script (marche en file://, dans l'APK et en ligne).
python3 art/pack.py <sprites> <fonds bruts> <fonds finis> game [pièces...]"""
import sys, json, base64, io, os, re
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from epoque import tirage
O, F, B, G = sys.argv[1:5]; ONLY = sys.argv[5:]
def put(n, im, q):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=88); s = base64.b64encode(b.getvalue()).decode(); open(f"{G}/img/{n}.js", "w").write(f"IMG.{n}='{s}';\n"); print(n, im.size, len(s) // 1024, "ko")
PIECE = ['']
def grade(a, sat=1.02, con=1.03):
    c = a[..., :3]; l = (c @ np.array([.3, .59, .11], np.float32))[..., None]; a[..., :3] = np.clip((l + (c - l) * sat - .45) * con + .46, 0, 1); a[..., :3] = tirage(PIECE[0], a[..., :3]); return a
def propre(im):
    """Retire le voile du sol, garde l'ombre ; fond le bord du cadre."""
    a = np.asarray(im.convert("RGBA")).astype(np.float32) / 255; al = a[..., 3]; h, w = al.shape; bord = np.concatenate([al[:, :3].ravel(), al[:, -3:].ravel(), al[:3].ravel(), al[-3:].ravel()]); v = float(np.percentile(bord, 35)); dark = a[..., :3].max(-1) < .16
    n = np.clip((al - v - .012) / max(.2, 1 - v), 0, 1); m = np.minimum(np.minimum(np.arange(w)[None, :], np.arange(w)[::-1][None, :]), np.minimum(np.arange(h)[:, None], np.arange(h)[::-1][:, None])); a[..., 3] = np.where(al > .93, al, np.where(dark, n * np.clip(m / 16, 0, 1), al)); r_, c_ = np.flatnonzero((a[..., 3] > .012).any(1)), np.flatnonzero((a[..., 3] > .012).any(0)); Y, X = np.arange(h), np.arange(w); f = np.minimum(np.minimum(X - c_[0], c_[-1] - X)[None, :], np.minimum(Y - r_[0], r_[-1] - Y)[:, None]) / (40 if h > 1500 else 14); a[..., 3] = np.where(al > .93, a[..., 3], a[..., 3] * np.clip(f, 0, 1)); a = grade(a); a[a[..., 3] < .02] = 0; return a
def im8(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("uint8"))
def boite(a): r, c = np.flatnonzero((a[..., 3] > .02).any(1)), np.flatnonzero((a[..., 3] > .02).any(0)); return c[0], r[0], c[-1] + 1, r[-1] + 1
def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; X, Y = x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1; d = np.hypot(X, Y); v = np.clip(f(d, X, Y), 0, 1) * (d < 1); a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = v * 255; return Image.fromarray(a)
def ranger(nom, R, W, q):
    R.sort(key=lambda r: -r[1].height); x = y = 4; rh = 0; pos = []
    for n, im, m in R:
        if x + im.width + 6 > W: x, y, rh = 4, y + rh + 6, 0
        pos.append((x, y)); x += im.width + 6; rh = max(rh, im.height)
    H = 2 ** int(np.ceil(np.log2(y + rh + 8)));   # puissances de deux : mipmaps en WebGL 1
    at = Image.new("RGBA", (W, H)); A = {}
    if H > 2048: sys.exit(f"atlas trop haut : {nom} {H}")
    for (n, im, m), (x, y) in zip(R, pos): at.paste(im, (x, y)); A[n] = {k: round(float(v), 5) for k, v in dict(u0=(x + .5) / W, u1=(x + im.width - .5) / W, v0=(y + .5) / H, v1=(y + im.height - .5) / H, **m).items()}
    put('s_' + nom, at, q); return A
try: AT = json.loads(open(f"{G}/atlas.js").read().split('=', 1)[1].rstrip().rstrip(';'))
except Exception: AT = {}
if 'fx' not in AT or 'cuisine' not in AT: AT = {k: v for k, v in AT.items() if isinstance(v, dict) and 'u0' not in v}
R = []
def fx(n, im, px): w, h = im.size; R.append([n, im, dict(x0=-w / 2 / px, x1=w / 2 / px, y0=-h / 2 / px, y1=h / 2 / px, h=h / px)])
fx("glow", rad(128, lambda d, x, y: (1 - d) ** 2 * .9), 64); fx("dot", rad(48, lambda d, x, y: (1 - d) * 6), 24)
fx("ring", rad(128, lambda d, x, y: np.exp(-((d - .8) * 16) ** 2)), 64); fx("disc", rad(128, lambda d, x, y: .30 * (d < .82) + np.exp(-((d - .82) * 22) ** 2)), 64)
fx("eclat", rad(96, lambda d, x, y: np.exp(-np.abs(x) * 20) * (1 - np.abs(y)) ** 2 + np.exp(-np.abs(y) * 20) * (1 - np.abs(x)) ** 2 + np.exp(-d * 8)), 48)
fx("onde", rad(96, lambda d, x, y: sum(np.exp(-((d - r) * 26) ** 2) for r in (.28, .56, .84)) * (np.abs(np.arctan2(y, x)) < .8)), 48)
fx("volute", rad(96, lambda d, x, y: np.exp(-((x - .22 * np.sin(y * 5.5)) * 13) ** 2) * (1 - np.abs(y) ** 3)), 48)
R.append(["px", Image.new("RGBA", (12, 12), (255,) * 4), dict(x0=0, x1=1, y0=0, y1=1, h=1)]); AT['fx'] = ranger('fx', R, 512, 90)
for r in sorted(os.listdir(O)):
    if ONLY and r not in ONLY: continue
    R = []; PIECE[0] = r
    if r == 'parole':
        L = {f[:-4]: np.asarray(Image.open(f"{O}/{r}/{f}").convert("RGBA")).astype(np.float32) / 255 for f in os.listdir(f"{O}/{r}")}; base = dict(suz82='suz82', camille='camille+a', claire59='claire59')
        for n, b in base.items():
            if b not in L: continue
            a = propre(im8(L[b])); H_, W_ = a.shape[:2]; x0, y0, x1, y1 = boite(a); R.append([n, im8(a[y0:y1, x0:x1]), dict(x=x0 / W_, y=y0 / H_, w=(x1 - x0) / W_, h=(y1 - y0) / H_)])
            for v in ('p', 'c', 't', 'tp', 'tc'):
                k = b + v if '+' in b else b + '+' + v
                if k not in L: continue
                d = np.abs(L[k][..., :3] * L[k][..., 3:] - L[b][..., :3] * L[b][..., 3:]).max(-1) * (L[k][..., 3] > .98) * (L[b][..., 3] > .98); d = np.asarray(im8(np.repeat(d[..., None], 3, -1)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)[..., 0]; t = d > 14; c, w_ = np.flatnonzero(t.any(0)), np.flatnonzero(t.any(1)); X0, X1, Y0, Y1 = max(0, c[0] - 14), c[-1] + 15, max(0, w_[0] - 14), w_[-1] + 15
                p = grade(L[k][Y0:Y1, X0:X1].copy()); h, w = p.shape[:2]; m = np.minimum(np.minimum(np.arange(w)[None, :], np.arange(w)[::-1][None, :]), np.minimum(np.arange(h)[:, None], np.arange(h)[::-1][:, None])); p[..., 3] *= np.clip(m / 9, 0, 1); R.append([n + ':' + v, im8(p), dict(x=X0 / W_, y=Y0 / H_, w=(X1 - X0) / W_, h=(Y1 - Y0) / H_)])
    else:
        for f in sorted(os.listdir(f"{O}/{r}")):
            if not f.endswith('.png'): continue
            n = f[:-4].replace('+', ':'); px, ox, oy = json.load(open(f"{O}/{r}/{f[:-4]}.json")); a = propre(Image.open(f"{O}/{r}/{f}")); x0, y0, x1, y1 = boite(a); s = np.flatnonzero((a[..., 3] > .8).any(1)); R.append([n, im8(a[y0:y1, x0:x1]), dict(x0=(x0 - ox) / px, x1=(x1 - ox) / px, y1=(oy - y0) / px, y0=(oy - y1) / px, h=(oy - s[0]) / px)])
        occ = json.load(open(f"{F}/{r}.json")) if os.path.exists(f"{F}/{r}.json") else []; par = {}
        for n, z in occ: a = np.asarray(Image.open(f"{F}/{r}@{n}.png").convert("RGBA")).astype(np.float32) / 255; par[(n, z)] = np.maximum(par.get((n, z), 0), a[..., 3])
        for (n, z), al in par.items():
            H_, W_ = al.shape; a = np.ones((H_, W_, 4), np.float32); a[..., 3] = al; x0, y0, x1, y1 = boite(a); x0, y0, x1, y1 = max(0, x0 - 2), max(0, y0 - 2), min(W_, x1 + 2), min(H_, y1 + 2); R.append(['@' + n, im8(a[y0:y1, x0:x1]), dict(x=x0 / W_, y=y0 / H_, w=(x1 - x0) / W_, h=(y1 - y0) / H_, z=z)])
    AT[r] = ranger(r, R, 2048 if len(R) > 9 or r == 'parole' else 1024, 88)
open(f"{G}/atlas.js", "w").write("'use strict';\nvar ATLAS = " + json.dumps(AT).replace("}, ", "},\n") + ";\n")
for f in sorted(os.listdir(B)):
    n = f[:-4]
    if f.endswith(".png") and not n.startswith('maison') and (not ONLY or n in ONLY): put(n, Image.open(f"{B}/{f}").convert("RGB").resize((1024, 2048), Image.LANCZOS), 80)
# la maison : les fenêtres allumées se fondent dans la façade éteinte
M = os.path.join(os.path.dirname(B.rstrip('/')), 'M')
if not ONLY and os.path.exists(M + '/maison_allumee.png'):
    a, e = [np.asarray(Image.open(f"{M}/maison_{k}.png").convert("RGB").resize((1024, 2048), Image.LANCZOS)).astype(np.float32) for k in ('allumee', 'eteinte')]; u = 1024 / 8.3; v = 2048 / (8.3 * 1976 / 910); m = np.zeros((2048, 1024), np.float32); yy, xx = np.mgrid[0:2048, 0:1024]
    for x0, y0, w, h in [(-3.42 + 2.32 * c, (r * 1.84 + .1) * .99 - .1, 2.2, 1.72) for c in range(3) for r in range(4)] + [(-1., 7.5, 2., 1.9)]:
        px, py = (xx - 512) / u, 4.72 - (yy - 1024) / v; d = np.minimum(np.minimum(px - x0, x0 + w - px) / .22, np.minimum(py - y0, y0 + h - py) / .16); m = np.maximum(m, np.clip(d, 0, 1))
    d = np.hypot((xx - 512) / u, 4.72 - (yy - 1024) / v - 8.20); m = np.where((yy - 1024) / v < 4.72 - 7.5, np.minimum(m, np.clip((.66 - d) / .06, 0, 1)), m)
    m = (m * m * (3 - 2 * m))[..., None]; put('maison_allumee', Image.fromarray((a * m + e * (1 - m)).astype('uint8')), 80); put('maison_eteinte', Image.fromarray(e.astype('uint8')), 80)
