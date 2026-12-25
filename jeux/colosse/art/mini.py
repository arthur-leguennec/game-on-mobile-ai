"""Silhouettes des geants entiers, pour l'horizon et la marche finale. python3 art/mini.py <dossier_geants> <dossier_sortie>"""
import sys, os
from PIL import Image
S = 2.4; src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
for g in range(5):
    im = Image.new("RGBA", (round(130 * S), round(205 * S)))
    def put(n, dx=0, dy=0, k=1):
        a = Image.open(f"{src}/g{g}_{n}.png").convert("RGBA"); x0, z0, px = map(float, open(f"{src}/g{g}_{n}.txt").read().split())
        w, h = round(a.width / px * S), round(a.height / px * S); a = a.resize((w, h), Image.LANCZOS)
        if k < 1: r, gg, b, al = a.split(); a = Image.merge("RGBA", [c.point(lambda v: int(v * k)) for c in (r, gg, b)] + [al])
        im.alpha_composite(a, (max(0, round((x0 + 50 + dx) * S)), max(0, round((203 - z0 - dy) * S) - h)))
    for n in ("arm", "fore", "hand"): put(n, 11, 1, .6)
    for n in ("thigh", "shin", "foot"): put(n, 14, 2, .6)
    for n in ("torso", "thigh", "shin", "foot", "head", "arm", "fore", "hand"): put(n)
    x0, y0, x1, y1 = im.getbbox(); im.crop((x0, y0, x1, y1)).save(f"{out}/mini{g}.png")
    open(f"{out}/mini{g}.txt", "w").write(f"{x0 / S - 50 - 4} {203 - y1 / S} {S}")
