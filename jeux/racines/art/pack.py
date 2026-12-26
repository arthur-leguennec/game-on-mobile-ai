"""Assemble les objets rendus dans un atlas unique (2048 de large) et y ajoute les petits signes dessines ici.
Usage : python3 art/pack.py <dossier_rendus> game/atlas.js"""
import sys, json, base64, io, math, glob, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1:3]; W = 2048; ims = {}
SC = {"loco": .85, "wagon": .85, "mere0": .9, "mere3": .92, "mere4": .86}
def sc(im, k): return im if k == 1 else im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
def eclat(im):                                                  # meme etalonnage que les quartiers au soleil
    a = np.asarray(im).astype(np.float32) / 255; c, al = a[..., :3], a[..., 3:]; l = (c @ np.array([.3, .55, .15], np.float32))[..., None]; c = l + (c - l) * 1.08; c = c * (np.array([.95, 1, .98]) * (1 - l) + np.array([1.12, 1.03, .85]) * l) * 1.05; c = c + .14 * (c - .5) * (1 - np.abs(c - .5) * 1.2); return Image.fromarray((np.concatenate([c, al], 2).clip(0, 1) * 255).astype("uint8"))
for f in sorted(glob.glob(src + "/*.json")):
    n = os.path.basename(f)[:-5]; w, h, cy, px = json.load(open(f)); k = SC.get(n, .82 if n[:4] in ("cerf", "sang") else .9 if n[:3] in ("doz", "buc", "tou") else .95)
    ims[n] = (sc(eclat(Image.open(f"{src}/{n}.png").convert("RGBA")), k), 0, cy, px * k)
    if not os.path.exists(f"{src}/{n}_o.png") or n[:4] in ("sang", "cerf") and n[5] != "0" or n.startswith(("gens", "banc", "dalle", "engin", "seve", "radicelle", "ecorce")): continue
    a = np.asarray(Image.open(f"{src}/{n}_o.png").convert("RGBA")).astype(float); al = np.clip(a[..., 3] - 5, 0, 255) * .78; r = np.zeros_like(a); r[..., 0] = 8; r[..., 1] = 14; r[..., 2] = 20; r[..., 3] = al
    ims[n + "_o"] = (sc(Image.fromarray(r.clip(0, 255).astype("uint8")), .8), 0, cy, px / 4 * .8 * 1.0)
def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; d = np.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / (n / 2); v = np.clip(f(np.clip(d, 0, 1), x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1), 0, 1) * (d < 1)
    a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = v * 255; return Image.fromarray(a)
ims["glow"] = (rad(96, lambda d, x, y: (1 - d) ** 2), 0, 0, 48); ims["dot"] = (rad(24, lambda d, x, y: np.clip((1 - d) * 3, 0, 1)), 0, 0, 12)
ims["ring"] = (rad(160, lambda d, x, y: np.exp(-((d - .90) * 26) ** 2) + .10 * (d < .9) * d * d), 0, 0, 80)
def fumee(n=96):
    r = np.random.default_rng(4); a = np.zeros((n, n)); y, x = np.mgrid[0:n, 0:n] / (n / 2) - 1
    for _ in range(26): t, e, q = r.uniform(0, 6.28), .52 * math.sqrt(r.random()), r.uniform(.30, .46); a = np.maximum(a, np.clip(1 - np.hypot(x - e * math.cos(t), y - e * math.sin(t)) / q, 0, 1) ** .8) * 1.0
    a = np.clip(a, 0, 1); gy, gx = np.gradient(np.asarray(Image.fromarray((a * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(2))).astype(float)); l = np.clip(.84 + (gx + gy) * .035, .66, 1); o = np.zeros((n, n, 4), "uint8"); o[..., :3] = (l * 255)[..., None]; o[..., 3] = np.clip(a * 1.5, 0, 1) ** 1.3 * 225; return Image.fromarray(o)
ims["puff"] = (fumee(), 0, 0, 48); ims["px"] = (Image.new("RGBA", (8, 8), (255,) * 4), 0, 0, 8)
def draw(n, px, f, sz=2.0):
    k = 4; N = int(sz * px); im = Image.new("RGBA", (N * k, N * k), (255, 255, 255, 0)); d = ImageDraw.Draw(im); s = px * k; o = N * k / 2
    f(d, lambda *p: [(o + x * s, o - y * s) for x, y in p], s); ims[n] = (im.resize((N, N), Image.LANCZOS), 0, 0, px)
def goutte(d, P, s, c=(255, 255, 255, 255)): pts = [(0, .85)] + [(.55 * math.cos(a), -.22 + .55 * math.sin(a)) for a in [math.radians(t) for t in range(25, -206, -8)]]; d.polygon(P(*pts), fill=c)
draw("goutte", 36, goutte)
def feuille(d, P, s): t = [i / 20 for i in range(21)]; up = [(-.8 + 1.6 * u, .42 * math.sin(u * math.pi) ** .8) for u in t]; dn = [(x, -y) for x, y in up[::-1]]; d.polygon(P(*(up + dn)), fill=(255,) * 4); d.line(P((-.7, 0), (.7, 0)), fill=(0, 0, 0, 90), width=int(s * .06))
draw("feuille", 18, feuille)
def petale(d, P, s): t = [i / 20 * 6.283 for i in range(20)]; d.polygon(P(*[(.75 * math.cos(a) * (1 - .22 * math.cos(a)), .5 * math.sin(a)) for a in t]), fill=(255,) * 4)
draw("petale", 12, petale)
def flocon(d, P, s):
    for i in range(6): a = i * math.pi / 3; x, y = math.cos(a), math.sin(a); d.line(P((0, 0), (x * .85, y * .85)), fill=(255,) * 4, width=int(s * .13)); [d.line(P((x * .5, y * .5), (x * .5 + .3 * math.cos(a + b), y * .5 + .3 * math.sin(a + b))), fill=(255,) * 4, width=int(s * .1)) for b in (-1, 1)]
draw("flocon", 18, flocon)
AMB, TER, CLA = (245, 178, 74, 255), (36, 25, 18, 245), (255, 240, 212, 255)
def rond(d, P, s, bord): d.ellipse(P((-.92, .92))[0] + P((.92, -.92))[0], fill=TER, outline=bord, width=int(s * .12))
def coupe(d, P, s):                                             # racine rompue
    rond(d, P, s, (240, 82, 48, 255)); w = int(s * .19); d.line(P((-.60, -.26), (-.36, -.22), (-.14, -.04)), fill=CLA, width=w, joint="curve"); d.line(P((.14, .04), (.36, .22), (.60, .26)), fill=CLA, width=w, joint="curve"); [d.line(P(a, b), fill=(255, 140, 90, 255), width=int(s * .10)) for a, b in (((-.10, .22), (-.18, .52)), ((.10, -.22), (.18, -.52)), ((-.30, .12), (-.52, .34)), ((.30, -.12), (.52, -.34)))]
draw("coupe", 38, coupe)
def pousse(d, P, s):                                            # planter ici
    rond(d, P, s, AMB); d.line(P((0, -.58), (0, .08)), fill=CLA, width=int(s * .13))
    for q in (-1, 1): t = [i / 12 for i in range(13)]; a = [(q * .62 * u, .02 + .36 * u + .24 * math.sin(u * 3.14)) for u in t]; b = [(q * .62 * u, .02 + .36 * u - .16 * math.sin(u * 3.14)) for u in t[::-1]]; d.polygon(P(*(a + b)), fill=(176, 214, 92, 255))
draw("pousse", 38, pousse)
def eau(d, P, s): rond(d, P, s, (120, 206, 232, 255)); goutte(d, lambda *p: P(*[(x * .72, y * .72 + .02) for x, y in p]), s, (150, 226, 248, 255))
draw("eau", 38, eau)
draw("eclair", 34, lambda d, P, s: (rond(d, P, s, AMB), d.polygon(P((.12, .66), (-.38, -.08), (-.04, -.08), (-.15, -.66), (.38, .14), (.04, .14)), fill=(255, 214, 110, 255))))
rects = []
for n, (im, cx, cz, px) in ims.items():
    w, h = im.size; bb = im.getchannel("A").point(lambda v: 255 if v > 4 else 0).getbbox(); x0, y0, x1, y1 = bb; c = im.crop(bb)
    rects.append((n, c, dict(x0=cx + (x0 - w / 2) / px, x1=cx + (x1 - w / 2) / px, y1=cz + (h / 2 - y0) / px, y0=cz + (h / 2 - y1) / px)))
rects.sort(key=lambda r: (-r[1].height, -r[1].width)); H = 4096; at = np.zeros((H, W, 4), "uint8"); sky = np.zeros(W, int); G = 4; meta = {}
for n, c, m in rects:
    w, h = c.width + G, c.height + G; best = None
    for x in range(0, W - w + 1, 4):
        y = sky[x:x + w].max()
        if y + h <= H and (best is None or y < best[0]): best = (y, x)
    y, x = best; sky[x:x + w] = y + h; at[y + 2:y + 2 + c.height, x + 2:x + 2 + c.width] = np.asarray(c); m["r"] = (x + 2, y + 2, c.width, c.height); meta[n] = m
used = int(sky.max()); H = next(h for h in (1024, 2048, 4096) if h >= used); at = at[:H]; print("atlas", W, "x", H, "utilise", used)
for m in meta.values(): x, y, w, h = m.pop("r"); m.update(u0=x / W, u1=(x + w) / W, v0=y / H, v1=(y + h) / H); [m.__setitem__(k, round(v, 5)) for k, v in m.items()]
def uri(im, q): b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=90); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
im = Image.fromarray(at); im.save(src + "/atlas.png"); a = uri(im, 86)
open(out, "w").write(f"/* genere par art/pack.py */\nconst ATLAS={json.dumps(meta, separators=(',', ':'))};\nconst ATLAS_W={W},ATLAS_H={H};\nconst ATLAS_SRC='{a}';\n"); print("atlas.js", len(a) // 1024, "Ko")
