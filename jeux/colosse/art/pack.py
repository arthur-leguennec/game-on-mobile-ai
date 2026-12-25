"""Assemble les rendus en atlas + grains haute definition repetables.
python3 art/pack.py geants <dossier_geants> game/ [n...]   -> game/g0.js ... g4.js
python3 art/pack.py objets <dossier_objets> game/          -> game/atlas.js"""
import sys, io, json, base64, glob, os
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
W = 2048


def uri(im, q):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=92)
    return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()


def load(d, n):
    im = Image.open(f"{d}/{n}.png").convert("RGBA")
    x0, y0, px = map(float, open(f"{d}/{n}.txt").read().split())
    return im, x0, y0, px


def bleed(im):
    """etend la couleur sous les pixels transparents : pas de lisere au filtrage"""
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; c = a[..., :3] * al
    out = a[..., :3].copy(); acc, w = c.copy(), al.copy()
    for r in (2, 6, 16):
        def f(z):                                            # flou en boite, par sommes cumulees
            for ax in (0, 1):
                p = [(0, 0)] * 3; p[ax] = (r + 1, r); s = np.cumsum(np.pad(z, p), ax, dtype=np.float64); n = s.shape[ax]
                z = (np.take(s, range(2 * r + 1, n), ax) - np.take(s, range(0, n - 2 * r - 1), ax)) / (2 * r + 1)
            return z
        cc, ww = f(c), f(al); m = (w < .02) & (ww > .001); m3 = np.repeat(m, 3, -1)
        out[m3] = (cc / np.maximum(ww, 1e-4))[m3]; w = np.where(m, 1, w)
    a[..., :3] = np.where(al > .98, a[..., :3], np.where(al > .02, a[..., :3], out)); return Image.fromarray(a.clip(0, 255).astype("uint8"))


def pack(items, w, h, gap=4):
    """items : [(nom, image)] ; rend {nom: (x, y)} ou None si ca deborde"""
    sky = np.zeros(w, int); pos = {}
    for n, im in sorted(items, key=lambda r: -r[1].height):
        a, b = im.width + gap, im.height + gap; best = None
        for x in range(0, w - a + 1, 4):
            y = sky[x:x + a].max()
            if y + b <= h and (best is None or y < best[0]): best = (y, x)
        if not best: return None
        y, x = best; sky[x:x + a] = y + b; pos[n] = (x + 2, y + 2)
    print("  hauteur", sky.max(), "/", h); return pos


# ------------------------------------------------------------ grains periodiques
N = 512


def fbm(rng, lo, hi, sx=1, sy=1, p=1.0):
    fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing="ij")
    f = np.hypot(fx / sx, fy / sy); amp = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** (1 + p * .5), 0)
    z = np.fft.ifft2(amp * np.exp(2j * np.pi * rng.random((N, N)))).real
    return z / z.std()


def voro(rng, n, sy=1):
    pts = rng.random((n, 2)); y, x = np.mgrid[0:N, 0:N] / N; d1 = np.full((N, N), 9.); d2 = d1.copy(); idx = np.zeros((N, N), int)
    for i, (px, py) in enumerate(pts):
        dx = np.abs(x - px); dx = np.minimum(dx, 1 - dx); dy = np.abs(y - py); dy = np.minimum(dy, 1 - dy) * sy
        d = np.hypot(dx, dy); c = d < d1; d2 = np.where(c, d1, np.minimum(d2, d)); idx = np.where(c, i, idx); d1 = np.where(c, d, d1)
    return d1 * np.sqrt(n), (d2 - d1) * np.sqrt(n), idx


def blur(z, s):                                              # flou periodique
    f = np.fft.fftfreq(N); return np.fft.ifft2(np.fft.fft2(z) * np.exp(-2 * (np.pi * s) ** 2 * (f[None] ** 2 + f[:, None] ** 2))).real


def lit(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    return .5 + k * (gx * .62 + gy * .78)                      # soleil en haut a gauche


def grain(g):
    r = np.random.default_rng(g + 5); hf = fbm(r, 24, 200, p=.6)
    if g == 0:
        _, e, i = voro(r, 26); _, e2, _ = voro(r, 150); h = np.minimum(e * 3, 1) * 6 + np.minimum(e2 * 3, 1) * 2.2 + fbm(r, 3, 120, p=1.6) * 3.4
        A = lit(h, .15) - .10 * np.exp(-(e * 12) ** 2) - .05 * np.exp(-(e2 * 9) ** 2) + .05 * hf
        d, e, i = voro(r, 1500); B = lit((1 - d) * 5 + fbm(r, 4, 60) * 2, .17) + .10 * (r.random(1500)[i] - .5) + .10 * fbm(r, 2, 12) * .5
    if g == 1:
        _, e, i = voro(r, 34); t = r.random((34, 2)) - .5; y, x = np.mgrid[0:N, 0:N]
        h = np.minimum(e * 4, 1) * 8 + fbm(r, 6, 160, p=1.4) * 2; A = lit(h, .19) + (r.random(34)[i] - .5) * .28 - .28 * np.exp(-(e * 10) ** 2) + .04 * hf
        B = lit(fbm(r, 5, 200, p=1.2) * 3, .16)
    if g == 2:
        h = fbm(r, 5, 220, 1, .13, .7) * 3; A = lit(h, .16) + .06 * fbm(r, 3, 30, 1, .2)
        s = (r.random((N, N)) > .9975).astype(float); B = lit(fbm(r, 3, 60, p=1.8) * 5, .13) + .6 * blur(s, .8) * 2
    if g == 3:
        d, _, _ = voro(r, 420); h = (d ** 2) * 2.6; y, x = np.mgrid[0:N, 0:N]
        L = np.zeros((N, N)); 
        for c in (0, 256): L += np.exp(-((((y - c + 256) % 512) - 256) / 2.4) ** 2)
        for c, a in ((90, 0), (330, 1)): L += np.exp(-((((x - c + 256) % 512) - 256) / 2.4) ** 2) * (((y // 256) % 2) == a)
        A = lit(h, .22) - .38 * L + .03 * hf + .04 * fbm(r, 3, 20)
        for yy in (14, 242, 270, 498):
            for xx in range(16, 512, 48): q = np.hypot(x - xx, y - yy); A += np.where(q < 5, .22 * (-(x - xx) - (y - yy)) / 5, 0) - .14 * np.exp(-((q - 6) / 1.4) ** 2)
        B = lit(fbm(r, 4, 200, p=1.0) * 3.4, .16) + .08 * fbm(r, 2, 16)
    if g == 4:
        y, x = np.mgrid[0:N, 0:N] / N * 2 * np.pi; h = np.sin(y * 9 + 2.2 * np.sin(x + fbm(r, 1, 6) * .5) + 1.1 * fbm(r, 2, 7)) * 5; A = lit(h, .10) + .03 * hf
        s = np.zeros((N, N), "float32")
        for _ in range(130): s[r.integers(N), r.integers(N)] = r.random() ** 2
        B = blur(s, .7) * 5 + blur(s, 3) * 16
    H = .5 + .16 * fbm(r, 5, 120, p=1.1)
    return Image.fromarray((np.dstack([A, B, H]).clip(0, 1) * 255).astype("uint8"))


PARTS = "torso head thigh shin foot arm fore hand eye lid".split()


def giants(src, out, which):
    for g in which:
        k = 1.0
        while True:
            it, info = [], {}
            for n in PARTS:
                im, x0, y0, px = load(src, f"g{g}_{n}"); f = k * (.6 if n in ("eye", "lid") else 1)
                bb = im.getbbox(); H = im.height; im = im.crop(bb); x0 += bb[0] / px; y0 += (H - bb[3]) / px
                w, h = im.size; r = bleed(im).resize((max(1, round(w * f)), max(1, round(h * f))), Image.LANCZOS) if f < 1 else bleed(im)
                it.append((n, r)); info[n] = (x0, y0, x0 + w / px, y0 + h / px, im)
            pos = pack(it, W, W)
            if pos: break
            k *= .96
        at = Image.new("RGBA", (W, W)); meta = {}
        for n, im in it:
            x, y = pos[n]; at.paste(im, (x, y)); x0, y0, x1, y1, full = info[n]
            m = dict(x0=round(x0, 3), y0=round(y0, 3), x1=round(x1, 3), y1=round(y1, 3), u0=x / W, v0=y / W, u1=(x + im.width) / W, v1=(y + im.height) / W)
            if n not in ("eye", "lid"):                         # masque de matiere, une case par metre
                mw, mh = int(np.ceil(x1 - x0)), int(np.ceil(y1 - y0)); al = np.asarray(full.getchannel("A").resize((mw, mh), Image.BOX))[::-1] > 200
                m["mw"], m["mask"] = mw, base64.b64encode(np.packbits(al)).decode()
            meta[n] = m
        a, d = uri(at, 88), uri(grain(g), 90)
        open(f"{out}/g{g}.js", "w").write(f"/* genere par art/pack.py */\nGEANT({g},{json.dumps(meta, separators=(',', ':'))},\n'{a}',\n'{d}');\n")
        at.save(f"{src}/atlas{g}.png"); print("geant", g, "echelle %.2f" % k, (len(a) + len(d)) // 1024, "Ko")


def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; X, Y = x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1; d = np.hypot(X, Y)
    v = np.clip(f(np.clip(d, 0, 1), X, Y), 0, 1) * (d < 1.0); a = np.full((n, n, 4), 255, "uint8"); a[..., 3] = v * 255; return Image.fromarray(a)


def objects(src, out, mini=None):
    it, info = [], {}
    for f in sorted(glob.glob(src + "/*.png")):
        n = os.path.basename(f)[:-4]; im, x0, y0, px = load(src, n); bb = im.getbbox(); H = im.height; im = im.crop(bb); x0 += bb[0] / px; y0 += (H - bb[3]) / px
        if n.startswith("cloud"): im = im.filter(ImageFilter.GaussianBlur(1.6))
        if n.startswith(("mount", "forest")):                    # la base se fond dans la brume
            a = np.asarray(im).copy(); im = Image.fromarray(a)
        it.append((n, bleed(im))); info[n] = (x0, y0, px)
    for n, im, s in (("glow", rad(128, lambda d, x, y: (1 - d) ** 2 * (1 + .6 * np.exp(-d * 8)) * .85), 2), ("dot", rad(48, lambda d, x, y: (1 - d) * 5), 1), ("circ", rad(256, lambda d, x, y: np.exp(-((d - .90) / .035) ** 2)), 2),
                     ("puff", rad(96, lambda d, x, y: (1 - d ** 2) ** 1.5 * .8), 2), ("ray", rad(128, lambda d, x, y: np.exp(-(x * 9) ** 2) * (1 - d) * 1.2 + np.exp(-(y * 9) ** 2) * (1 - d) * 1.2), 2)):
        it.append((n, im)); info[n] = (-s / 2, -s / 2, im.width / s)
    ar = np.zeros((64, 64, 4), "uint8"); ar[..., :3] = 255; y, x = np.mgrid[0:64, 0:64] / 63; ar[..., 3] = (np.clip((1 - x - np.abs(y - .5) * 2) * 24, 0, 1) * 255); it.append(("tri", Image.fromarray(ar))); info["tri"] = (0, -.5, 64)
    it.append(("px", Image.new("RGBA", (8, 8), (255,) * 4))); info["px"] = (-.5, -.5, 8)
    for f in sorted(glob.glob((mini or "/nul") + "/mini*.png")):
        n = os.path.basename(f)[:-4]; im = Image.open(f); it.append((n, bleed(im))); info[n] = tuple(map(float, open(f[:-3] + "txt").read().split()))
    pos = pack(it, W, W); assert pos, "atlas plein"
    at = Image.new("RGBA", (W, W)); meta = {}
    for n, im in it:
        x, y = pos[n]; at.paste(im, (x, y)); x0, y0, px = info[n]
        meta[n] = dict(x0=round(x0, 4), y0=round(y0, 4), x1=round(x0 + im.width / px, 4), y1=round(y0 + im.height / px, 4), u0=x / W, v0=y / W, u1=(x + im.width) / W, v1=(y + im.height) / W)
    m = meta["px"]; m["u0"] = m["u1"] = (m["u0"] + m["u1"]) / 2; m["v0"] = m["v1"] = (m["v0"] + m["v1"]) / 2
    a = uri(at, 90); open(out + "/atlas.js", "w").write(f"/* genere par art/pack.py */\nconst ATLAS={json.dumps(meta, separators=(',', ':'))};\nconst ATLAS_SRC='{a}';\n"); at.save(src + "/../atlas_objets.png"); print("atlas.js", len(a) // 1024, "Ko")


if sys.argv[1] == "geants": giants(sys.argv[2], sys.argv[3], [int(x) for x in sys.argv[4:]] or range(5))
else: objects(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else None)
