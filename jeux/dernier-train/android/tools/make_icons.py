"""Icone : une fenetre de wagon allumee, une voyageuse, le Blanc qui monte. python3 make_icons.py <rendus> [apercu.png]"""
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = sys.argv[1]; RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res'); U = 8; N = 108 * U
rng = np.random.default_rng(7); yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / U
def arr(a): return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def mix(a, b, t): return np.array(a, np.float32) + (np.array(b, np.float32) - np.array(a, np.float32)) * t[..., None]
def rr(d, b, r, f): d.rounded_rectangle([v * U for v in b], r * U, fill=f)
# fond : paroi de wagon vert nuit, lames verticales, lueur
g = np.exp(-(((xx - 54) / 34) ** 2 + ((yy - 50) / 36) ** 2)); bg = mix((14, 40, 40), (52, 84, 66), np.clip(g, 0, 1)); s = np.abs((xx + 2) % 9 - 4.5)
bg *= (1 - .45 * np.clip(1 - np.abs(s - 4.5) / .5, 0, 1))[..., None]; bg += rng.normal(0, 2.2, (N, N, 1)); bg = arr(bg)
fg = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(fg)
sh = Image.new('L', (N, N)); rr(ImageDraw.Draw(sh), (29, 23, 79, 84), 16, 190); fg.paste((4, 10, 12, 255), (0, 0), sh.filter(ImageFilter.GaussianBlur(3 * U)))
d = ImageDraw.Draw(fg); rr(d, (29, 21, 79, 84), 17, (122, 78, 34, 255)); rr(d, (29.8, 21.6, 78.2, 83), 16.4, (232, 178, 84, 255)); rr(d, (32.4, 24.4, 75.6, 81), 14, (112, 66, 30, 255))
# interieur chaud
w = Image.new('L', (N, N)); rr(ImageDraw.Draw(w), (33.6, 25.6, 74.4, 80), 13, 255)
q = np.exp(-(((xx - 54) / 22) ** 2 + ((yy - 40) / 26) ** 2)); inn = arr(mix((150, 62, 20), (255, 214, 128), np.clip(q * 1.15, 0, 1))).convert('RGBA')
doll = Image.open(R + '/p/lison.png').convert('RGBA'); doll = doll.crop(doll.getbbox()); h = 62 * U; doll = doll.resize((round(doll.width * h / doll.height), h), Image.LANCZOS)
gl = Image.new('L', (N, N)); x, y = (N - doll.width) // 2, 29 * U; gl.paste(doll.getchannel('A'), (x + U, y + U)); inn.paste((90, 28, 8, 255), (0, 0), gl.filter(ImageFilter.GaussianBlur(2 * U)).point(lambda v: v * .6)); inn.alpha_composite(doll, (x, y))
fg.paste(inn, (0, 0), w)
# le Blanc
for k, (dy, al) in enumerate(((-3.5, 110), (0, 255))):
    L = Image.new('L', (N, N)); D = ImageDraw.Draw(L); D.rectangle([0, (84 + dy) * U, N, N], fill=al)
    for i in range(12): r = 5 + 3.4 * abs(np.sin(i * 2.3 + k)); cx, cy = i * 9.8 + k * 4, 84 + dy - 1.5 * np.sin(i * 1.7 + k); D.ellipse([(cx - r) * U, (cy - r) * U, (cx + r) * U, (cy + r) * U], fill=al)
    L = L.filter(ImageFilter.GaussianBlur(U * .5)); c = mix((255, 252, 244), (216, 206, 200), np.clip((yy - 78) / 22, 0, 1)); fg.alpha_composite(Image.fromarray(np.dstack([c, np.asarray(L, np.float32)]).clip(0, 255).astype('uint8'), 'RGBA'))
def save(im, k, n): p = os.path.join(RES, 'mipmap-' + k); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, n + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg); vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U)); m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((6, 6, vis.width - 7, vis.height - 7), fill=255); vis.putalpha(m)
for k, z in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    b, l = round(108 * z), round(48 * z); save(bg.resize((b, b), Image.LANCZOS), k, 'ic_launcher_bg'); save(fg.resize((b, b), Image.LANCZOS), k, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), k, 'ic_launcher')
if len(sys.argv) > 2:
    o = Image.new('RGB', (900, 440), (120, 120, 120)); o.paste(full.resize((432, 432)), (4, 4)); v = vis.resize((260, 260)); o.paste(v, (450, 20), v); v = vis.resize((96, 96), Image.LANCZOS); o.paste(v, (740, 20), v); v = vis.resize((48, 48), Image.LANCZOS); o.paste(v, (740, 150), v); o.save(sys.argv[2])
