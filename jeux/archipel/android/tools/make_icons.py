#!/usr/bin/env python3
"""Icônes : make_icons.py <dossier de rendus ECHELLE=300 i32 i12 i02> [aperçu.png]"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res'); N, U = 1296, 12       # 108 dp, zone sûre 66 dp
y = np.linspace(0, 1, N)[:, None, None]; a, b, c = (np.array(v, float) for v in ((26, 110, 124), (150, 200, 190), (255, 150, 104)))
g = np.where(y < .55, a + (b - a) * y / .55, b + (c - b) * (y - .55) / .45) * np.ones((N, N, 1)); bg = Image.fromarray(g.astype('uint8')); d = ImageDraw.Draw(bg); d.ellipse((770, 300, 1010, 540), fill=(255, 240, 205))
fg = Image.new('RGBA', (N, N))
def isle(n, x, yy, w):
    im = Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA'); im = im.crop(im.getbbox()); im = im.resize((w * U, round(w * U * im.height / im.width)), Image.LANCZOS); fg.alpha_composite(im, (round(x * U - im.width / 2), round(yy * U - im.height / 2)))
isle('i12', 41, 43, 31); isle('i32', 62, 63, 39)
def save(im, d, n): p = os.path.join(RES, 'mipmap-' + d); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, n + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg); vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U)); m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((6, 6, vis.width - 7, vis.height - 7), fill=255); vis.putalpha(m)
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items(): s, l = round(108 * k), round(48 * k); save(bg.resize((s, s), Image.LANCZOS), d, 'ic_launcher_bg'); save(fg.resize((s, s), Image.LANCZOS), d, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), d, 'ic_launcher')
if len(sys.argv) > 2:
    o = Image.new('RGB', (900, 440), (60, 60, 60)); v = vis.resize((432, 432)); o.paste(v, (4, 4), v)
    for i, z in enumerate((192, 96, 48)): t = vis.resize((z, z), Image.LANCZOS); o.paste(t, (460 + (0, 210, 320)[i], 20), t)
    o.save(sys.argv[2])
