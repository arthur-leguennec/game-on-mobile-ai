"""Emballe l'accueil et les vignettes : art/emballe.py <dossier_accueil> <dossier_quartiers> game/accueil.js <dossier_scenes> <dossier_sprites>"""
import sys, json, io, base64, os
import numpy as np
from PIL import Image, ImageFilter
h, q, out = sys.argv[1:4]; C = json.load(open(h + "/coupe.json")); px = C["px"]
def uri(im, k=82): b = io.BytesIO(); im.save(b, "WEBP", quality=k, method=6, alpha_quality=88); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
F = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("uint8")); lire = lambda f: np.asarray(Image.open(f).convert("RGBA")).astype(np.float32) / 255; rng = np.random.default_rng(3); hx = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
flou = lambda a, r: np.stack([np.asarray(F(a[..., i]).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255 for i in range(a.shape[2])], 2)
def nuages(H, W, f, s):
    r = np.random.default_rng(s); o = np.zeros((H, W), np.float32); a = 1
    for k in range(5): n = f * 2 ** k; g = r.random((max(2, int(n * 1.6)), max(2, n // 2))).astype(np.float32); o += a * np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC)); a *= .55
    return (o - o.min()) / (o.max() - o.min())
def haut(n, ciel, brume, k, clair):
    """ciel couvert de fevrier, ou eclaircie de fin avril ; la brume eloigne les barres"""
    a = lire(f"{h}/{n}.png"); H, W = a.shape[:2]; t = np.linspace(0, 1, H)[:, None, None]; K = [hx(c) for c in ciel]; s = np.stack([np.interp(t[:, 0, 0], np.linspace(0, 1, len(K)), [c[i] for c in K]) for i in range(3)], 1)[:, None].repeat(W, 1); nu = nuages(H, W, 4, 7)[..., None]; nu = np.clip((nu - (.50 if clair else .25)) * (3.2 if clair else 1.4), 0, 1); s = s * (1 - nu * .75) + (hx("eceae2") if clair else hx("c2c5c4")) * nu * .75
    c = a[..., :3]; al = a[..., 3:]; l = (c @ np.array([.3, .55, .15], np.float32))[..., None]; c = l + (c - l) * (.92 if clair else .45); f = np.clip(k * (1.15 - t * .9), 0, .85); c = c * (1 - f) + hx(brume) * f; o = s * (1 - al) + c * al
    top = np.clip(t * 9, 0, 1); o = K[0] * (1 - top) + o * top; return F(o + rng.normal(0, .010, (H, W, 1)))
R = dict(larg=C["larg"], bas=C["bas"], haut=C["haut"], rc=C["rc"], ch=C["ch"], chem=C["chem"])
R["haut_a"] = uri(haut("haut_a", ("9aa0a2", "a4a9aa", "b2b5b3", "bdbeb9"), "b0b3b0", .62, 0), 80); R["haut_b"] = uri(haut("haut_b", ("8fb0c4", "a6c0cc", "c3d0d0", "d6d9d0"), "cfd4cd", .52, 1), 80)
a = lire(h + "/sol.png"); H, W = a.shape[:2]; v = C["haut"] - np.arange(H) / px; c = a[..., :3]; k = np.clip((v + 12.3) / 2.6, 0, 1)[:, None, None]; c = hx("15130f") * (1 - k) + c * k; m = (v < 0)[:, None, None]; al = np.where(m, 1, a[..., 3:]); R["sol"] = uri(F(np.concatenate([c, al], 2)), 82)
R["arbre"] = []
for i in range(5):
    a = lire(f"{h}/arbre{i}.png"); R["arbre"].append(dict(w=round(a.shape[1] / px, 3), b=-.45, s=uri(F(a), 84)))
def pose(fond, f, x, y, k, chaud=1.0):                              # pose un rendu detoure sur le tableau
    a = lire(f"{h}/{f}.png"); im = F(a).resize((int(a.shape[1] * k), int(a.shape[0] * k)), Image.LANCZOS); a = np.asarray(im).astype(np.float32) / 255; c, al = a[..., :3], a[..., 3:]
    H, W = fond.shape[:2]; y0, x0 = max(0, y), max(0, x); y1, x1 = min(H, y + a.shape[0]), min(W, x + a.shape[1]); q = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x)); fond[y0:y1, x0:x1] = fond[y0:y1, x0:x1] * (1 - al[q]) + c[q] * al[q]
if os.path.exists(h + "/fin.png"):
    t = np.asarray(haut("haut_b", ("8fb0c4", "a6c0cc", "c3d0d0", "d6d9d0"), "cfd4cd", .52, 1).convert("RGB")).astype(np.float32) / 255; T = np.concatenate([t[150:], np.repeat(t[-1:], 40, 0)], 0)[:688]; pose(T, "arbre4", -60, -40, 1.0); pose(T, "fin", 0, 212, 1.0)
    R["fin"] = uri(F(T), 84)
V = {}
for n in ["q%d%s" % (i, p) for i in range(10) for p in "ab"]:
    for k in "ab":
        f = f"{q}/{n}_{k}_g.png"
        if os.path.exists(f): im = Image.open(f).convert("RGB"); z = im.width / 1216; b = (110, 800, 1106, 1630) if k == 'a' else (200, 860, 1016, 1540); V[n + k] = uri(im.crop(tuple(int(v * z) for v in b)).resize((560, 467) if k == 'a' else (228, 190), Image.LANCZOS), 64)
# les cinq images de saison (art/scenes.py) : la brume vient de la passe d'eloignement, le ciel est couvert ou charge
SC = []; CIEL = [("8d959a", "b0b6b6", "b9bcb8", .10), ("7f8a92", "a3abab", "a9b0ac", .13), ("9c8f7b", "c7ad85", "c4a981", .20), ("141b2a", "2b3448", "2a3346", .10), ("93897f", "cba98a", "bda58f", .11)]
def flammes(c, k, sp):
    for x, y, d, t in json.load(open(f"{sys.argv[4]}/sc{k}.json")):
        h, w = c.shape[:2]; H_ = int(t * h * .82 / d); a = np.asarray(Image.open(f"{sys.argv[5]}/feu{sp % 3}.png").convert("RGBA") if os.path.exists(f"{sys.argv[5]}/feu{sp % 3}.png") else FLAM(sp % 3)); sp += 1
        a = np.asarray(Image.fromarray(a).resize((int(H_ * .72), H_), Image.LANCZOS)).astype(np.float32) / 255; x0, y0 = int(x * w - a.shape[1] / 2), int((1 - y) * h - H_ * .94); y1, x1 = min(h, y0 + H_), min(w, x0 + a.shape[1]); a = a[:y1 - y0, :x1 - x0]; b = c[y0:y1, x0:x1]; c[y0:y1, x0:x1] = b * (1 - a[..., 3:] * .86) + a[..., :3] * a[..., 3:] * .90
def FLAM(k):
    s = open(os.path.dirname(os.path.abspath(__file__)) + "/pack.py").read(); s = s[s.index("def flamme("):s.index("for k in range(3): ims")]; e = dict(np=np, Image=Image); exec(s, e); return e["flamme"](k, 168, 224)
for k in range(5):
    if len(sys.argv) < 5 or not os.path.exists(f"{sys.argv[4]}/sc{k}_d.png"): break
    a = np.asarray(Image.open(f"{sys.argv[4]}/sc{k}.png").convert("RGB")).astype(np.float32) / 255; d = np.asarray(Image.open(f"{sys.argv[4]}/sc{k}_d.png").convert("RGB")).astype(np.float32)[..., :1] / 255; H, W = a.shape[:2]; h0, h1, br, u = CIEL[k]
    loin = np.asarray(Image.fromarray((np.clip((d[..., 0] - .93) * 20, 0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)[..., None] / 255; hz = np.argmax(d[:, W // 2, 0] < .97) or H // 4; t = np.clip(np.arange(H) / hz, 0, 1)[:, None, None]; nu = nuages(H, W, 3, 20 + k)[..., None]; ci = hx(h0) * (1 - t) + hx(h1) * t; ci = ci * (1 + (nu - .5) * (.42 if k != 3 else .7) * (1 - t * .6))
    f = 1 - np.exp(-np.maximum(d * 50 - 5, 0) * u); l = lum = (a @ np.array([.3, .55, .15], np.float32))[..., None]; c = l + (a - l) * (.66, .74, .72, .9, .8)[k]; feu = np.clip((a.max(2, keepdims=True) - .8) * 4, 0, 1) * (k == 3); c = c * (1 - f * (1 - feu * .6)) + hx(br) * f * (1 - feu * .6)
    if k == 2:                                                       # la fumee penche au vent d'est, puis les flammes
        c = c.copy(); Y_, X_ = np.mgrid[0:H, 0:W].astype(np.float32); P_ = json.load(open(f"{sys.argv[4]}/sc2.json"))[2]; hh = np.clip((1 - P_[1]) * H - Y_, 0, None) / H; ax = P_[0] * W - hh ** 1.5 * W * .55; la = (.035 + hh * .30) * W; fu = np.exp(-((X_ - ax) / la) ** 2) * np.clip(hh * 9, 0, 1) * np.clip(1.25 - hh * 1.3, 0, 1); fu = np.clip(fu * (.35 + 1.1 * nuages(H, W, 7, 41)), 0, .86)[..., None]; c = c * (1 - fu * (1 - loin)) + hx("4a4038") * fu * (1 - loin); ci = ci * (1 - fu) + hx("5a4d42") * fu; flammes(c, k, 0)
    c = c * (1 - loin) + ci * loin; c = c + .16 * (c - .5) * (1 - np.abs(c - .5)); SC.append(uri(F(c + rng.normal(0, .012, (H, W, 1))), 76)); F(c).save(f"{sys.argv[4]}/fin{k}.png")
open(out, "w").write("/* genere par art/emballe.py */\nconst ACCUEIL=" + json.dumps(R, separators=(",", ":")) + ";\nconst VIG=" + json.dumps(V, separators=(",", ":")) + ";\nconst SCE=" + json.dumps(SC, separators=(",", ":")) + ";\n"); print("accueil.js", os.path.getsize(out) // 1024, "Ko", {k: len(v) // 1024 for k, v in R.items() if isinstance(v, str)}, len(V))
