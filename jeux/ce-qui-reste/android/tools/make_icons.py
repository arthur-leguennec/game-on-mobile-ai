#!/usr/bin/env python3
"""Icônes de l'APK. Usage : make_icons.py maison.png [apercu.png] (maison.png vient de art/icone.py)."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res'); N, U = 1296, 12     # 108 dp, zone sûre : cercle de 66 dp
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); d = np.hypot(xx - N / 2, yy - N * .56) / N; t = np.clip(yy / N, 0, 1)[..., None]; h = np.exp(-(d / .27) ** 2)[..., None]
sky = np.array((58, 44, 84), np.float32) * (1 - t) + np.array((120, 72, 104), np.float32) * t; sky = sky * (1 - h * .75) + np.array((255, 176, 104), np.float32) * h * .75
bg = Image.fromarray(sky.clip(0, 255).astype('uint8')); m = Image.open(sys.argv[1]).convert('RGBA'); m = m.crop(m.getbbox()); w = 53 * U; m = m.resize((w, round(w * m.height / m.width)), Image.LANCZOS)
fg = Image.new('RGBA', (N, N)); fg.alpha_composite(m, ((N - m.width) // 2, (N - m.height) // 2 + 1 * U))
def save(im, k, n): p = os.path.join(RES, 'mipmap-' + k); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, n + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg); vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U)); q = Image.new('L', vis.size); ImageDraw.Draw(q).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255); vis.putalpha(q)
for k, s in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    a, l = round(108 * s), round(48 * s); save(bg.resize((a, a), Image.LANCZOS), k, 'ic_launcher_bg'); save(fg.resize((a, a), Image.LANCZOS), k, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), k, 'ic_launcher')
if len(sys.argv) > 2: full.convert('RGB').resize((432, 432)).save(sys.argv[2])
