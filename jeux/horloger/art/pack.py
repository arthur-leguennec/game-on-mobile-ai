"""Assemble les rendus en cinq textures et une table : python3 art/pack.py <dossier> game/art.js
<dossier>/g rouages, v2 visiteurs, room atelier."""
import sys, json, base64, io, subprocess, os, re, glob
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__))
ids = json.loads(subprocess.check_output(["node", "-e", f"console.log(JSON.stringify(require('{here}/../game/sim.js').IDS))"])) + ["ressort", "ami"]
A = {"gears": {}, "ghosts": {}, "clocks": [], "life": []}; ART = {}
def uri(im, fmt, **k):
    b = io.BytesIO(); im.save(b, fmt, **k); print(fmt, im.size, len(b.getvalue()) // 1024, "Ko"); return f"data:image/{fmt.lower()};base64," + base64.b64encode(b.getvalue()).decode()
# ---------------------------------------------------------------- rouages : couleur et normales, meme decoupe
col, nrm = Image.new("RGBA", (2048, 1024)), Image.new("RGB", (2048, 1024), (128, 128, 0)); S = 200
for i, n in enumerate(ids):
    x, y = i % 10 * 204 + 2, i // 10 * 204 + 2; a = Image.open(f"{src}/g/{n}_a.png").convert("RGBA"); m = Image.open(f"{src}/g/{n}_n.png").convert("RGBA")
    col.paste(a, (x, y))
    # la normale deborde sous le bord pour que le filtrage n'assombrisse pas le contour
    p = np.asarray(m).astype(float); w = p[..., 3:] / 255; rgb = np.where(w > .02, p[..., :3], 0)
    B = np.dstack([rgb * w, w * 255]); bl = np.stack([np.asarray(Image.fromarray(B[..., c].astype("uint8")).filter(ImageFilter.GaussianBlur(3))).astype(float) for c in range(4)], -1)
    fill = bl[..., :3] / np.maximum(bl[..., 3:] / 255, .01); f = np.where(w > .6, p[..., :3], np.where(bl[..., 3:] > 3, fill, 128)); nrm.paste(Image.fromarray(f.clip(0, 255).astype("uint8")), (x, y))
    A["gears"][str(i) if n not in ("ressort", "ami") else n] = [round(v, 5) for v in (x / 2048, y / 1024, (x + S) / 2048, (y + S) / 1024)]
nrm.paste(Image.open(f"{src}/room/matcap.png").convert("RGB"), (4, 850)); A["matcap"] = [4, 850]
ART["gears"] = uri(col, "WEBP", quality=88, alpha_quality=92, method=6); ART["norms"] = uri(nrm, "WEBP", lossless=True, method=6)
# ---------------------------------------------------------------- visiteurs
W = 2048; it = []
for f in sorted(glob.glob(f"{src}/v2/*_0.png")):
    n = os.path.basename(f)[:-6]; a = Image.open(f).convert("RGBA"); b = Image.open(f.replace("_0", "_1")).convert("RGBA"); FW, FH = a.size
    x0, y0, x1, y1 = a.getchannel("A").point(lambda v: 255 * (v > 4)).getbbox(); it.append((n, 0, a.crop((x0, y0, x1, y1)), x0, y0))
    d = np.abs(np.asarray(a).astype(int) - np.asarray(b).astype(int))[..., :3].max(-1) > 34; ys, xs = np.where(d); h = FH * .62; ok = ys < h; xs, ys = xs[ok], ys[ok]
    x0, x1, y0, y1 = max(xs.min() - 14, 0), min(xs.max() + 14, FW), max(ys.min() - 14, 0), min(ys.max() + 14, FH); p = np.asarray(b.crop((x0, y0, x1, y1))).astype(float); hh, ww = p.shape[:2]
    ramp = lambda k: np.clip(np.minimum(np.arange(k) + .5, k - np.arange(k) - .5) / 10, 0, 1); p[..., 3] *= np.outer(ramp(hh), ramp(ww)); it.append((n, 1, Image.fromarray(p.astype("uint8")), x0, y0))
it.sort(key=lambda r: -r[2].height); sky = np.zeros(W, int); at = Image.new("RGBA", (W, 2048))
for n, e, im, fx, fy in it:
    w, h = im.width + 6, im.height + 6; best = None
    for x in range(0, W - w + 1, 3):
        y = sky[x:x + w].max()
        if best is None or y < best[0]: best = (y, x)
    y, x = best; assert y + h <= 2048, "atlas plein " + n; sky[x:x + w] = y + h; at.paste(im, (x + 3, y + 3))
    u = [(x + 3) / W, (y + 3) / 2048, (x + 3 + im.width) / W, (y + 3 + im.height) / 2048, fy / FH, (fy + im.height) / FH, fx / FW, im.width / FW]; A["ghosts"].setdefault(n, [0, 0])[e] = [round(v, 5) for v in u]
A["ga"] = round(FH / FW, 4); print("visiteurs", sky.max()); ART["ghosts"] = uri(at, "WEBP", quality=86, alpha_quality=90, method=6)
# ---------------------------------------------------------------- atelier : nuit0 nuit1 / jour0 jour1
t = open(f"{here}/room.py").read(); CL = eval(re.search(r"CLOCKS = (\[.*?\)\])", t, re.S).group(1)); RW, RH = 840, 756; M = 210
LIFE = [(-1.80, -1.33, 1.74, 1.93), (-1.20, -.96, 1.76, 2.03), (1.84, 2.0, 1.64, 3.6), (-.88, 1.58, 3.27, 3.6), (.43, .78, 1.57, 1.95), (-.90, -.32, 1.44, 1.94)]
R = [(x - r * 1.42, x + r * 1.42, z - r * (1.9 if k == 1 else 1.42), z + r * (1.5 if k == 1 else 1.42)) for x, z, r, k in CL]
px = lambda b: (max(0, int((b[0] + 2) * M)), max(0, int((3.6 - b[3]) * M)), min(RW, int((b[1] + 2) * M)), min(RH, int((3.6 - b[2]) * M)))
rm = Image.new("RGB", (2048, 2048))
for j, d in enumerate(("nuit", "jour")):
    a, b = (np.asarray(Image.open(f"{src}/room/{d}{q}.png").convert("RGB")).astype(float) for q in (0, 1)); m = np.zeros((RH, RW))
    for q in R + LIFE:
        x0, y0, x1, y1 = px(q); e = lambda k, lo, hi: np.clip(np.minimum((np.arange(k) + .5) if lo else 99, (k - np.arange(k) - .5) if hi else 99) / 6, 0, 1); m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], np.outer(e(y1 - y0, y0 > 0, y1 < RH), e(x1 - x0, x0 > 0, x1 < RW)))
    b = a * (1 - m[..., None]) + b * m[..., None]; rm.paste(Image.fromarray(a.astype("uint8")), (0, j * RH)); rm.paste(Image.fromarray(b.astype("uint8")), (RW, j * RH))
uv = lambda q: [round(v, 5) for v in (lambda x0, y0, x1, y1: (x0 / M * 90, y0 / M * 90, x1 / M * 90, y1 / M * 90, (RW + x0) / 2048, y0 / 2048, (RW + x1) / 2048, y1 / 2048))(*px(q))]
A["clocks"] = [uv(q) for q in R]; A["life"] = [uv(q) for q in LIFE]; A["cc"] = [[round((x + 2) * 90, 1), round((3.6 - z) * 90, 1), round(r * 90, 1)] for x, z, r, k in CL]; A["room"] = [RW / 2048, RH / 2048]
ART["rooms"] = uri(rm.crop((0, 0, 2048, 2048)), "JPEG", quality=88, optimize=True, progressive=True); ART["bench"] = uri(Image.open(f"{src}/room/etabli.png").convert("RGB"), "JPEG", quality=88, optimize=True)
open(out, "w").write("'use strict';\n/* genere par art/pack.py */\nconst ATLAS=" + json.dumps(A, separators=(",", ":")) + ";\nconst ART=" + json.dumps(ART, separators=(",", ":")) + ";\n"); print(os.path.getsize(out) // 1024, "Ko")
