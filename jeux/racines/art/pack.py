"""Assemble les rendus : un atlas unique (2048), la tuile d'herbe et les petites images dessinees ici.
Usage : python3 art/pack.py <dossier_rendus> game/atlas.js   (cadres.json vient de : blender -b -P art/render.py -- <dossier> cadres)"""
import sys, json, base64, io, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1:3]
C = json.load(open(src + "/cadres.json")); W = 2048; ims = {}
SC = {"mere0": .8, "loco": .9, "wagon": .9, "centrale_a": .92, "centrale_b": .92, "imm1_a": .95, "imm1_b": .95, "tour1_a": .95, "tour1_b": .95}
def sc(im, k): return im if k == 1 else im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
for n, (w, h, cy, px) in C.items():
    if n == "herbe": continue
    k = SC.get(n, 1); ims[n] = (sc(Image.open(f"{src}/{n}.png").convert("RGBA"), k), 0, cy, px * k)
    try: o = Image.open(f"{src}/{n}_o.png").convert("RGBA")
    except FileNotFoundError: continue
    if n.startswith(("sang", "cerf")) and n[4:] not in ("00", "10", "20", "30", "40", "50", "60", "70") or n.startswith(("gens", "banc")): continue
    a = np.asarray(o).astype(float); al = np.clip(a[..., 3] - 6, 0, 255) * .60; r = np.zeros_like(a); r[..., 0] = 26; r[..., 1] = 30; r[..., 2] = 58; r[..., 3] = al
    q = .72 if max(w, h) > 2.2 else .85; ims[n + "_o"] = (sc(Image.fromarray(r.clip(0, 255).astype("uint8")), q), 0, cy, px / 2 * q)
def rad(n, f):
    y, x = np.mgrid[0:n, 0:n]; d = np.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / (n / 2); v = np.clip(f(np.clip(d, 0, 1), x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1), 0, 1) * (d < 1)
    a = np.zeros((n, n, 4), "uint8"); a[..., :3] = 255; a[..., 3] = v * 255; return Image.fromarray(a)
ims["glow"] = (rad(96, lambda d, x, y: (1 - d) ** 2), 0, 0, 48); ims["dot"] = (rad(24, lambda d, x, y: np.clip((1 - d) * 3, 0, 1)), 0, 0, 12)
ims["ring"] = (rad(160, lambda d, x, y: np.exp(-((d - .90) * 26) ** 2) + .10 * (d < .9) * d * d), 0, 0, 80); ims["puff"] = (rad(64, lambda d, x, y: np.clip((1 - d) * 1.6, 0, 1) ** 1.4 * (.72 + .28 * np.sin(x * 5 + 2) * np.cos(y * 6))), 0, 0, 32)
ims["px"] = (Image.new("RGBA", (8, 8), (255,) * 4), 0, 0, 8)
def draw(n, px, f, sz=2.0):
    k = 4; N = int(sz * px); im = Image.new("RGBA", (N * k, N * k), (255, 255, 255, 0)); d = ImageDraw.Draw(im); s = px * k; o = N * k / 2
    f(d, lambda *p: [(o + x * s, o - y * s) for x, y in p], s); ims[n] = (im.resize((N, N), Image.LANCZOS), 0, 0, px)
def goutte(d, P, s, c=(255, 255, 255, 255)): pts = [(0, .85)] + [(.55 * math.cos(a), -.22 + .55 * math.sin(a)) for a in [math.radians(t) for t in range(25, -206, -8)]]; d.polygon(P(*pts), fill=c)
draw("goutte", 36, goutte)
def feuille(d, P, s): t = [i / 20 for i in range(21)]; up = [(-.8 + 1.6 * u, .42 * math.sin(u * math.pi) ** .8) for u in t]; dn = [(x, -y) for x, y in up[::-1]]; d.polygon(P(*(up + dn)), fill=(255,) * 4); d.line(P((-.7, 0), (.7, 0)), fill=(0, 0, 0, 90), width=int(s * .06))
draw("feuille", 18, feuille)
def flocon(d, P, s):
    for i in range(6): a = i * math.pi / 3; x, y = math.cos(a), math.sin(a); d.line(P((0, 0), (x * .85, y * .85)), fill=(255,) * 4, width=int(s * .13)); [d.line(P((x * .5, y * .5), (x * .5 + .3 * math.cos(a + b), y * .5 + .3 * math.sin(a + b))), fill=(255,) * 4, width=int(s * .1)) for b in (-1, 1)]
draw("flocon", 18, flocon)
def ciseau(d, P, s):                                         # coupure : racine rompue
    d.ellipse(P((-.92, .92))[0] + P((.92, -.92))[0], fill=(226, 60, 34, 255), outline=(255, 255, 255, 255), width=int(s * .09)); w = int(s * .17)
    d.line(P((-.62, -.10), (-.18, .06)), fill=(255,) * 4, width=w); d.line(P((.18, -.06), (.62, .10)), fill=(255,) * 4, width=w); [d.line(P(a, b), fill=(255,) * 4, width=int(s * .1)) for a, b in (((-.02, .30), (.06, .58)), ((-.26, .34), (-.38, .56)), ((.02, -.30), (-.06, -.58)), ((.26, -.34), (.38, -.56)))]
draw("coupe", 34, ciseau)
def pousse(d, P, s):                                          # planter ici
    d.ellipse(P((-.92, .92))[0] + P((.92, -.92))[0], fill=(38, 120, 60, 255), outline=(255, 255, 255, 255), width=int(s * .09)); d.line(P((0, -.55), (0, .1)), fill=(255,) * 4, width=int(s * .13))
    for q in (-1, 1): t = [i / 12 for i in range(13)]; a = [(q * .62 * u, .02 + .36 * u + .24 * math.sin(u * 3.14)) for u in t]; b = [(q * .62 * u, .02 + .36 * u - .16 * math.sin(u * 3.14)) for u in t[::-1]]; d.polygon(P(*(a + b)), fill=(255,) * 4)
draw("pousse", 34, pousse)
draw("eclair", 34, lambda d, P, s: d.polygon(P((.15, .9), (-.5, -.1), (-.05, -.1), (-.2, -.9), (.5, .18), (.05, .18)), fill=(255,) * 4))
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
used = int(sky.max()); H = next(h for h in (2048, 3072, 4096) if h >= used); at = at[:H]; print("atlas", W, "x", H, "utilise", used)
for m in meta.values(): x, y, w, h = m.pop("r"); m.update(u0=x / W, u1=(x + w) / W, v0=y / H, v1=(y + h) / H); [m.__setitem__(k, round(v, 5)) for k, v in m.items()]
def uri(im, q): b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, alpha_quality=90); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
g = Image.open(src + "/herbe.png").convert("RGB").resize((512, 512), Image.LANCZOS); im = Image.fromarray(at); im.save(src + "/atlas.png"); a, b = uri(im, 84), uri(g, 80)
open(out, "w").write(f"/* genere par art/pack.py */\nconst ATLAS={json.dumps(meta, separators=(',', ':'))};\nconst ATLAS_W={W},ATLAS_H={H};\nconst ATLAS_SRC='{a}';\nconst GRASS_SRC='{b}';\n"); print("atlas.js", (len(a) + len(b)) // 1024, "Ko")
