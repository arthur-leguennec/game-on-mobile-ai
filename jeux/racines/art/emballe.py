"""Emballe l'accueil et les vignettes : art/emballe.py <dossier_accueil> <dossier_quartiers> game/accueil.js"""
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
def haut(n, ciel, brume, k, soleil):
    a = lire(f"{h}/{n}.png"); H, W = a.shape[:2]; t = np.linspace(0, 1, H)[:, None, None]; K = [hx(c) for c in ciel]; s = np.stack([np.interp(t[:, 0, 0], np.linspace(0, 1, len(K)), [c[i] for c in K]) for i in range(3)], 1)[:, None].repeat(W, 1); nu = nuages(H, W, 5, 7)[..., None]; s = s + np.clip(nu - .52, 0, 1) * (np.array([.55, .38, .20]) if soleil else np.array([.06, .10, .14])) * np.clip(t * 2.2, 0, 1)
    y, x = np.mgrid[0:H, 0:W]; 
    if soleil: d = np.hypot(x - W * .20, y - H * .50) / W; s = s + (np.exp(-(d * 3.2) ** 2) * .55)[..., None] * np.array([1, .76, .40]) + (np.exp(-(d * 13) ** 2) * .8)[..., None] * np.array([1, .92, .7])
    c = a[..., :3]; al = a[..., 3:]; b = hx(brume); f = np.clip(k * (.35 + t * .75), 0, .8); c = c * (1 - f) + b * f; o = s * (1 - al) + c * al; g = np.clip(o - .66, 0, 1); o = o + flou(g, 10) * .5 + flou(g, 34) * .5
    top = np.clip(t * 9, 0, 1); o = K[0] * (1 - top) + o * top; return F(o + rng.normal(0, .008, (H, W, 1)))
R = dict(larg=C["larg"], bas=C["bas"], haut=C["haut"], rc=C["rc"], ch=C["ch"], chem=C["chem"])
R["haut_a"] = uri(haut("haut_a", ("0b1622", "14283a", "2a4a5e", "4d6c78"), "2c4a60", .62, 0), 80); R["haut_b"] = uri(haut("haut_b", ("3d7fa6", "7fb4c4", "f0d9a4", "ffe2a6"), "ffdfa0", .34, 1), 80)
a = lire(h + "/sol.png"); H, W = a.shape[:2]; v = C["haut"] - np.arange(H) / px; c = a[..., :3]; l = (c @ np.array([.3, .55, .15], np.float32))[..., None]; c = c * (np.array([.92, .98, 1.05]) * (1 - l) + np.array([1.12, 1.03, .86]) * l); g = np.clip(c - .60, 0, 1); c = c + flou(g, 12) * .4; k = np.clip((v + 12.2) / 4.2, 0, 1)[:, None, None] ** 1.2; c = hx("120d0b") * (1 - k) + c * k; x = np.abs(np.linspace(-1, 1, W))[None, :, None]; c = c * (1 - .42 * x ** 3); m = (v < 0)[:, None, None]; al = np.where(m, 1, a[..., 3:]); R["sol"] = uri(F(np.concatenate([c, al], 2)), 82)
R["arbre"] = []
for i in range(5):
    a = lire(f"{h}/arbre{i}.png"); c = a[..., :3]; l = (c @ np.array([.3, .55, .15], np.float32))[..., None]; c = l + (c - l) * 1.06; c = c * (np.array([.94, 1, .98]) * (1 - l) + np.array([1.13, 1.03, .84]) * l) * 1.05; im = F(np.concatenate([c, a[..., 3:]], 2)); R["arbre"].append(dict(w=round(a.shape[1] / px, 3), b=-.45, s=uri(im, 84)))
t = Image.open(h + "/titre.png").convert("RGBA"); R["titre"] = uri(t.crop(t.getchannel("A").getbbox()), 88)
def pose(fond, f, x, y, k, chaud=1.0):                              # pose un rendu detoure sur le tableau
    a = lire(f"{h}/{f}.png"); im = F(a).resize((int(a.shape[1] * k), int(a.shape[0] * k)), Image.LANCZOS); a = np.asarray(im).astype(np.float32) / 255; c, al = a[..., :3], a[..., 3:]; l = (c @ np.array([.3, .55, .15], np.float32))[..., None]; c = c * (np.array([.96, .98, .96]) * (1 - l) + np.array([1.14, 1.02, .82]) * l) * chaud
    H, W = fond.shape[:2]; y0, x0 = max(0, y), max(0, x); y1, x1 = min(H, y + a.shape[0]), min(W, x + a.shape[1]); q = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x)); fond[y0:y1, x0:x1] = fond[y0:y1, x0:x1] * (1 - al[q]) + c[q] * al[q]
if os.path.exists(h + "/fin.png"):
    t = np.asarray(haut("haut_b", ("3d7fa6", "7fb4c4", "f0d9a4", "ffe2a6"), "ffdfa0", .55, 1).convert("RGB")).astype(np.float32) / 255; T = np.concatenate([t[150:], np.repeat(t[-1:], 40, 0)], 0)[:688]; T = T * .84; pose(T, "arbre4", 128, 28, 1.0, 1.04); pose(T, "fin", 0, 212, 1.0, 1.03)
    g = np.clip(T - .70, 0, 1); T = T + flou(g, 8) * .35 + flou(g, 30) * .35; y, x = np.mgrid[0:T.shape[0], 0:912]; T = T + (np.exp(-(np.hypot(x - 180, y - 250) / 420) ** 2) * .10)[..., None] * np.array([1, .72, .36]); R["fin"] = uri(F(T), 84)
V = {}
for i in range(6):
    for k in "ab":
        f = next((f"{q}/q{i}{p}_{k}_g.png" for p in "ab" if os.path.exists(f"{q}/q{i}{p}_{k}_g.png")), None)
        if f: im = Image.open(f).convert("RGB"); w = im.width; z = w / 1216; V[f"q{i}{k}"] = uri(im.crop((int(200 * z), int(900 * z), int(1016 * z), int(1240 * z))).resize((680, 283), Image.LANCZOS), 74)
open(out, "w").write("/* genere par art/emballe.py */\nconst ACCUEIL=" + json.dumps(R, separators=(",", ":")) + ";\nconst VIG=" + json.dumps(V, separators=(",", ":")) + ";\n"); print("accueil.js", os.path.getsize(out) // 1024, "Ko", {k: len(v) // 1024 for k, v in R.items() if isinstance(v, str)}, len(V))
