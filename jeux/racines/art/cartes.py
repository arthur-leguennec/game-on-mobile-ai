"""Etalonne et emballe les quartiers rendus : art/cartes.py <dossier_rendus> <dossier_jeu/maps> <nom...>
Quatre images par plan (a morte, b reprise, c moteurs et immeubles brises, x releve) -> un fichier .js + deux vignettes."""
import sys, os, base64, io, json, math
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]; W, H = 1216, 2440; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(5); CO, SI = math.cos(math.radians(26)), math.sin(math.radians(26))
TON = {'canal': (.96, 1.0, .99), 'gare': (1.0, .98, .96), 'tours': (.97, .99, 1.02), 'usine': (1.04, 1.0, .93), 'faub': (1, 1, 1), 'depot': (1.02, 1.0, .95), 'centre': (.98, .99, 1.01)}      # poussiere du lieu
lire = lambda f, m="RGB": np.asarray(Image.open(f).convert(m).resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
def flou(a, r): return np.stack([np.asarray(Image.fromarray((a[..., i].clip(0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255 for i in range(a.shape[2])], 2)
lum = lambda a: (a @ np.array([.3, .55, .15], np.float32))[..., None]
cou = lambda a, k: a + k * (a - .5) * (1 - np.abs(a - .5) * 1.2)                      # contraste doux
def eau(a, t=(.97, 1.03, .95)):                                                     # canal et bassins : vert-brun de Seine, pas turquoise
    e = np.clip((np.minimum(a[..., 1:2], a[..., 2:]) - a[..., :1] - .05) * 7, 0, 1); l = lum(a); return a * (1 - e * .8) + l * np.array(t, np.float32) * e * .8
def mort(a):                                                    # fevrier, ciel couvert, neuf heures : beton gris, tuiles ternes, rares lampes restees allumees
    a = eau(a, (1, 1, 1)); l = lum(a); a = l + (a - l) * .62; a = np.clip(a, 0, 1) ** .70 * 1.02; l = lum(a); a = a * (np.array([1.10, 1.01, .84]) * (1 - l) + np.array([1.04, 1.0, .93]) * l); return cou(a, .20)
def vif(a):                                                     # fin avril, dix-huit heures : vert olive, pas de halo
    a = eau(a); l = lum(a); a = l + (a - l) * .72; v = np.clip((a[..., 1:2] - np.maximum(a[..., :1], a[..., 2:])) * 5, 0, 1); a = a * (1 - v * np.array([-.06, .10, -.10])); l = lum(a); a = a * (np.array([.97, .98, 1.0]) * (1 - l) + np.array([1.05, 1.01, .93]) * l); a = np.clip(a, 0, 1) ** .86 * 1.03; return cou(a, .16)
def uri(a, q): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("uint8")).save(b, "WEBP", quality=q, method=5); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
for n in sys.argv[3:]:
    o = {}
    ton = np.array(TON[json.load(open(f"{src}/{n}.json"))["sc"]], np.float32); v = {k: f(lire(f"{src}/{n}_{k}.png")) for k, f in (("a", lambda z: mort(z) * ton), ("b", vif), ("c", vif))}; [Image.fromarray((v[k].clip(0, 1) * 255).astype("uint8")).save(f"{src}/{n}_{k}_g.png") for k in "ab"]
    M = json.load(open(f"{src}/{n}.json")); R = np.asarray(Image.open(f"{src}/{n}_x.png").convert("RGB").resize((W, H), Image.NEAREST))[..., 0].astype(np.float32) / 255; py = 29 - (np.arange(H)[:, None] + .5) / H * 35; px = (np.arange(W)[None] + .5) / W * 14.8 - 7.4; f = py - R * 4 * .6249; wx, wy = px * CO + f * SI, -px * SI + f * CO; m = np.zeros((H, W), bool)      # brisee : utile seulement sur les emprises qui peuvent tomber
    for q in M["bld"]: m |= (np.abs(wx - q["x"]) < q["hx"] + .42) & (np.abs(wy - q["y"]) < q["hy"] + .48) if abs(q["x"] * CO - q["y"] * SI) < 6.2 and -1 < q["x"] * SI + q["y"] * CO < 24.5 else False
    for q in M["hearts"]: m |= (np.abs(wx - q["x"]) < 1.8) & (np.abs(wy - q["y"]) < 1.9)
    m = np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[..., None] / 255
    v["c"] = v["c"] * m + np.array([.24, .30, .12]) * (1 - m); [o.__setitem__(k, uri(v[k], q)) for k, q in (("a", 78), ("b", 66), ("c", 62))]; print("  c utile", round(float(m.mean()), 2))
    x = Image.open(f"{src}/{n}_x.png").convert("RGB").resize((W, H), Image.NEAREST); z = np.asarray(x).astype(int).copy(); z[..., 0] = (z[..., 0] + 2) // 4 * 4; z[..., 1] = np.where(z[..., 1] > 110, 255, 0); z[..., 1] = np.asarray(Image.fromarray(z[..., 1].astype("uint8")).filter(ImageFilter.MedianFilter(5))); z[..., 2] = np.where(z[..., 2] > 127, 255, 0)
    x = Image.fromarray(z.astype("uint8")); b = io.BytesIO(); x.save(b, "WEBP", lossless=True, method=5); o["x"] = "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
    open(f"{out}/{n}.js", "w").write("CARTE('%s',{%s});\n" % (n, ",".join("%s:'%s'" % (k, v) for k, v in o.items()))); print(n, {k: len(v) // 1024 for k, v in o.items()})
