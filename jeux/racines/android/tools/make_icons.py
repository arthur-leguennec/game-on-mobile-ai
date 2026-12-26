"""Icone : le platane sur son profil de sol. android/tools/make_icons.py <dossier_accueil> <android/res>"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
h, res = sys.argv[1:3]; C = json.load(open(h + "/coupe.json")); px = C["px"]; N = 864      # 108 dp x 8, zone sure : 576 au centre
hx = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32); im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("uint8"))
SOL = 470; t = np.linspace(0, 1, N)[:, None, None]; f = im((hx("a9bcc4") * (1 - t) + hx("d5d9d0") * t) * np.ones((N, N, 1), np.float32)).convert("RGBA")
s = Image.open(h + "/icone_sol.png").convert("RGBA"); k = 1.62; s = s.resize((int(s.width * k), int(s.height * k)), Image.LANCZOS); v0 = int(C["haut"] * px * k); u = s.width // 2 - 432; sol = s.crop((u, v0 - SOL, u + N, v0 - SOL + N)); f.alpha_composite(sol)
arb = Image.open(h + "/arbre1.png").convert("RGBA"); arb = arb.crop(arb.getchannel("A").getbbox()); w = 430; arb = arb.resize((w, int(arb.height * w / arb.width)), Image.LANCZOS); f.alpha_composite(arb, (432 - w // 2 - 6, SOL - arb.height + 14)); full = f.convert("RGB")
for n, q in (("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)):
    os.makedirs(f"{res}/mipmap-{n}", exist_ok=True); full.resize((int(108 * q),) * 2, Image.LANCZOS).save(f"{res}/mipmap-{n}/ic_launcher_bg.png"); c = full.crop((144, 144, 720, 720)).resize((int(48 * q),) * 2, Image.LANCZOS); M = Image.new("L", (int(48 * q) * 4,) * 2); ImageDraw.Draw(M).rounded_rectangle([0, 0, M.width - 1, M.width - 1], M.width * .24, fill=255); c.putalpha(M.resize(c.size, Image.LANCZOS)); c.save(f"{res}/mipmap-{n}/ic_launcher.png")
full.crop((144, 144, 720, 720)).save(h + "/icone.png")
