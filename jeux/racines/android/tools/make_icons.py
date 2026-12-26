"""Icone : l'arbre au soleil, ses racines pleines de seve dans la terre. android/tools/make_icons.py <dossier_accueil> <android/res>"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
h, res = sys.argv[1:3]; C = json.load(open(h + "/coupe.json")); px = C["px"]; N = 864      # 108 dp x 8, zone sure : 576 au centre
hx = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32); im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("uint8"))
y, x = np.mgrid[0:N, 0:N].astype(np.float32); SOL = 500; t = np.clip(y / SOL, 0, 1)[..., None]
ciel = np.where(t < .5, hx("16405c") * (1 - t * 2) + hx("e9a94e") * t * 2, hx("e9a94e") * (2 - t * 2) + hx("ffc866") * (t * 2 - 1)); ciel = ciel + (np.exp(-(np.hypot(x - 432, y - 330) / 250) ** 2) * .75)[..., None] * np.array([.75, .52, .16])
f = im(ciel).convert("RGBA"); s = Image.open(h + "/sol.png").convert("RGBA"); k = .95; s = s.resize((int(s.width * k), int(s.height * k)), Image.LANCZOS); v0 = int(C["haut"] * px * k)
terre = im(np.broadcast_to((hx("3a2415") * (1 - np.clip((y - SOL) / 340, 0, 1)[..., None]) + hx("150d09") * np.clip((y - SOL) / 340, 0, 1)[..., None]), (N, N, 3))).convert("RGBA")
f.paste(terre.crop((0, SOL, N, N)), (0, SOL)); f.alpha_composite(s.crop((s.width // 2 - 432, v0 - SOL + 0, s.width // 2 + 432, v0 - SOL + N)))
o = np.asarray(f).astype(np.float32) / 255; o[SOL:, :, :3] = o[SOL:, :, :3] * .62; f = im(o)
arb = Image.open(h + "/arbre3.png").convert("RGBA"); arb = arb.crop(arb.getchannel("A").getbbox()); z = 350 / arb.width; arb = arb.resize((350, int(arb.height * z)), Image.LANCZOS); f.alpha_composite(arb, (432 - 178, SOL - 18 - arb.height + 10)); L = Image.new("L", (N * 2, N * 2)); d = ImageDraw.Draw(L)
rng = np.random.default_rng(8)
def racine(p, a, l, w, n):                                       # une racine qui ondule, s'affine et se divise
    for i in range(230):
        q = i / 230; r = w * (1 - q * .86); d.ellipse([2 * p[0] - r, 2 * p[1] - r, 2 * p[0] + r, 2 * p[1] + r], fill=255); a += .009 * np.sin(q * 9 + w) + (1.57 - a) * .0024; p = (p[0] + np.cos(a) * l / 230, p[1] + np.sin(a) * l / 230)
        if n and i in (85, 145): racine(p, a + (.62 if i == 85 else -.55) * (1 if w % 2 < 1 else -1), l * .5, r * .72, n - 1)
for a, l, w in ((.30, 285, 19), (.92, 270, 22), (1.55, 262, 25), (2.22, 270, 23), (2.84, 285, 20)): racine((432 + np.cos(a) * 14, SOL - 12), a, l, w, 1)
L = L.resize((N, N), Image.LANCZOS); m = np.asarray(L).astype(np.float32)[..., None] / 255; g = sum(np.asarray(L.filter(ImageFilter.GaussianBlur(r))).astype(np.float32)[..., None] / 255 * w for r, w in ((14, .55), (46, .75))); c = np.asarray(L.filter(ImageFilter.GaussianBlur(9))).astype(np.float32)[..., None] / 255; seve = hx("e07c12") * (1 - c) + hx("ffd884") * c
o = np.asarray(f).astype(np.float32)[..., :3] / 255; bas = np.clip((y - SOL + 26) / 30, 0, 1)[..., None]; o = o + g * hx("ff9a2c") * .55 * bas; o = o * (1 - m * bas) + seve * m * bas; full = im(o).convert("RGB")
for n, q in (("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)):
    os.makedirs(f"{res}/mipmap-{n}", exist_ok=True); full.resize((int(108 * q),) * 2, Image.LANCZOS).save(f"{res}/mipmap-{n}/ic_launcher_bg.png"); c = full.crop((144, 144, 720, 720)).resize((int(48 * q),) * 2, Image.LANCZOS); M = Image.new("L", (int(48 * q) * 4,) * 2); ImageDraw.Draw(M).rounded_rectangle([0, 0, M.width - 1, M.width - 1], M.width * .24, fill=255); c.putalpha(M.resize(c.size, Image.LANCZOS)); c.save(f"{res}/mipmap-{n}/ic_launcher.png")
full.crop((144, 144, 720, 720)).save(h + "/icone.png")
