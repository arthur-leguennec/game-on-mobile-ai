#!/usr/bin/env python3
"""Icones de Marelune (Pillow + numpy). Usage : make_icons.py boat0.png moon.png
Les PNG produits sont versionnes dans res/ ; a relancer seulement si le dessin change."""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res')
N, U = 1296, 12                      # 108 dp a 12 px/dp ; zone sure = cercle de 66 dp
boat_src, moon_src = (Image.open(p) for p in sys.argv[1:3])
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
mix = lambda a, b, t: np.array(a, np.float32) * (1 - t[..., None]) + np.array(b, np.float32) * t[..., None]

# --- fond : ciel, etoiles, halo, lune
cx, cy, R = N / 2, N / 2 - 3 * U, 29.5 * U
sky = mix((0x0b, 0x12, 0x38), (0x23, 0x37, 0x7e), np.clip(yy / (N * .8), 0, 1))
d = np.hypot(xx - cx, yy - cy)
halo = np.exp(-np.maximum(d - R, 0) / (7 * U)) * .55
sky = sky * (1 - halo[..., None]) + np.array((150, 165, 235), np.float32) * halo[..., None]
bg = Image.fromarray(sky.clip(0, 255).astype('uint8'))
dr = ImageDraw.Draw(bg)
random.seed(7)
for _ in range(46):
    x, y, r = random.uniform(0, N), random.uniform(0, N * .7), random.uniform(2, 5.5)
    if math.hypot(x - cx, y - cy) > R + 40:
        dr.ellipse((x - r, y - r, x + r, y + r), fill=(225, 230, 255))
s = int(R * 2)
tex = np.asarray(moon_src.convert('L').filter(ImageFilter.GaussianBlur(.8)).resize((s, s), Image.LANCZOS), np.float32) / 255
ny, nx = (np.mgrid[0:s, 0:s] + .5) / s * 2 - 1
rr = nx ** 2 + ny ** 2
nz = np.sqrt(np.clip(1 - rr, 0, 1))
light = np.clip((-.38 * nx - .45 * ny + .81 * nz), 0, 1)
val = np.clip((.62 + .5 * tex) * (.5 + .56 * light), 0, 1)
moon = mix((92, 84, 128), (255, 240, 200), val ** 1.25)
moon_im = Image.fromarray(moon.clip(0, 255).astype('uint8'))
mask = Image.fromarray((np.clip((1 - np.sqrt(rr)) * s / 2, 0, 1) * 255).astype('uint8'))
bg.paste(moon_im, (int(cx - R), int(cy - R)), mask)

# --- avant-plan : barque sur la vague
fg = Image.new('RGBA', (N, N))
b = boat_src.convert('RGBA'); b = b.crop(b.getbbox())
bw = 41 * U
b = b.resize((bw, round(bw * b.height / b.width)), Image.LANCZOS).rotate(5, Image.BICUBIC, expand=True)
bx, by = (N - b.width) // 2, 78 * U - b.height
sh = Image.new('L', (N, N)); sh.paste(b.getchannel('A'), (bx, by))
sh = sh.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .75))
fg.paste(Image.new('RGBA', (N, N), (22, 26, 74, 255)), (0, 0), sh)
fg.alpha_composite(b, (bx, by))
X = np.arange(N)
def wave(base, amp, ph, top, bot, crest):
    h = base - amp * np.cos((X - N / 2) / N * 2 * math.pi * 1.15 + ph)
    a = np.clip(yy - h[None, :] + .5, 0, 1)
    col = mix(top, bot, np.clip((yy - h[None, :]) / (26 * U), 0, 1))
    c = np.clip(1 - np.abs(yy - h[None, :] - 5) / 6, 0, 1)[..., None]
    col = col * (1 - c) + np.array(crest, np.float32) * c
    fg.alpha_composite(Image.fromarray(np.dstack([col, a * 255]).clip(0, 255).astype('uint8'), 'RGBA'))
wave(76.5 * U, 3 * U, .35, (66, 112, 190), (24, 44, 112), (214, 230, 255))
wave(85 * U, 2.6 * U, 2.3, (40, 74, 154), (11, 18, 56), (120, 160, 226))

def save(im, d, name):
    p = os.path.join(RES, 'mipmap-' + d); os.makedirs(p, exist_ok=True)
    im.save(os.path.join(p, name + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg)
vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U))       # partie visible : 72 dp
m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255)
vis.putalpha(m)
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    a, l = round(108 * k), round(48 * k)
    save(bg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_bg')
    save(fg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_fg')
    save(vis.resize((l, l), Image.LANCZOS), d, 'ic_launcher')
if len(sys.argv) > 3:                                    # apercu : complet + zone sure, rond, petit
    o = Image.new('RGB', (1240, 440), (120, 120, 120)); f = full.resize((432, 432))
    ImageDraw.Draw(f).ellipse((84, 84, 348, 348), outline=(255, 0, 0)); o.paste(f, (4, 4))
    v = vis.resize((432, 432)); o.paste(v, (440, 4), v)
    for i, z in enumerate((192, 96, 48)): t = vis.resize((z, z), Image.LANCZOS); o.paste(t, (890 + (0, 200, 300)[i], 20), t)
    o.save(sys.argv[3])
