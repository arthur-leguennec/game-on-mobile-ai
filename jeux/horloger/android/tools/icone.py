"""Icone : la montre de Camille, eclairee comme dans le jeu. python3 icone.py montre_a.png montre_n.png matcap.png [apercu.png]
Les deux premieres images : art/gears.py avec PX = 1000, rouage « montre ». Le resultat est versionne dans res/."""
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res'); N, U = 1296, 12
a, n = (np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255 for p in sys.argv[1:3]); m = np.asarray(Image.open(sys.argv[3]).convert('RGB').filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
x, y, me = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1, n[..., 2]; o = (me < .5) * 128
u, v = np.clip(64 + x * 58 + o, 0, 255).astype(int), np.clip(64 - y * 58, 0, 127).astype(int); q = m[v, u]
H = a.shape[0]; ry, rx = (np.mgrid[0:H, 0:H] + .5) / H * 1.22 - .61; r = np.hypot(rx, ry)[..., None]                # denture en laiton, coeur plus profond
a[..., :3] *= np.where(r > .352, (.86, .60, .27), np.where(r < .15, np.where(me[..., None] > .5, (.75, .55, .72), 1.), 1.))
c = a[..., :3] * q * np.where(me > .5, 1.3, 1.08)[..., None] + (q ** 3) * .12 * me[..., None]
gear = Image.fromarray((np.dstack([c, a[..., 3]]).clip(0, 1) * 255).astype('uint8'), 'RGBA')
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); d = np.hypot(xx - N * .5, yy - N * .46) / N
g = np.exp(-(d / .30) ** 2)[..., None]; bg = np.array((9, 30, 27), np.float32) * (1 - g) + np.array((66, 104, 72), np.float32) * g
bg += ((xx % 150) < 5)[..., None] * -7.; bg = Image.fromarray(bg.clip(0, 255).astype('uint8'))
fg = Image.new('RGBA', (N, N)); s = 70 * U; gear = gear.resize((s, s), Image.LANCZOS); p = (N - s) // 2
sh = Image.new('L', (N, N)); sh.paste(gear.getchannel('A'), (p + 8, p + 26)); sh = sh.filter(ImageFilter.GaussianBlur(20)).point(lambda v: int(v * .7)); fg.paste(Image.new('RGBA', (N, N), (3, 10, 9, 255)), (0, 0), sh); fg.alpha_composite(gear, (p, p))
def save(im, k, name): q = os.path.join(RES, 'mipmap-' + k); os.makedirs(q, exist_ok=True); im.save(os.path.join(q, name + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg); vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U)); k = Image.new('L', vis.size); ImageDraw.Draw(k).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255); vis.putalpha(k)
for e, z in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    b, l = round(108 * z), round(48 * z); save(bg.resize((b, b), Image.LANCZOS), e, 'ic_launcher_bg'); save(fg.resize((b, b), Image.LANCZOS), e, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), e, 'ic_launcher')
if len(sys.argv) > 4:
    o = Image.new('RGB', (900, 440), (150, 150, 150)); w = vis.resize((432, 432)); o.paste(w, (4, 4), w); w = vis.resize((144, 144), Image.LANCZOS); o.paste(w, (460, 20), w); w = vis.resize((64, 64), Image.LANCZOS); o.paste(w, (640, 20), w); o.save(sys.argv[4])
