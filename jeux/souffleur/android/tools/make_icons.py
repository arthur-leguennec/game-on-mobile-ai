#!/usr/bin/env python3
"""Icones du Souffleur (Pillow + numpy). Usage : make_icons.py icone.png [apercu.png]
icone.png vient de art/render.py (sprite « icone »). Les PNG produits sont versionnes dans res/."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res')
N, U = 1296, 12                      # 108 dp a 12 px/dp ; zone sure = cercle de 66 dp
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
# fond : la bouche du four, vue de face
d = np.hypot(xx - N / 2, (yy - N * .60) * 1.05) / (N * .60)
stops = [(0, (255, 196, 92)), (.22, (240, 120, 34)), (.48, (150, 40, 20)), (.74, (62, 18, 26)), (1.05, (22, 11, 24))]
bg = np.dstack([np.interp(d, [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)])
rng = np.random.default_rng(3)
im = Image.fromarray(bg.clip(0, 255).astype('uint8')); sp = Image.new('RGB', (N, N)); dr = ImageDraw.Draw(sp)
for _ in range(26):
    a, r, q = rng.uniform(0, 6.28), rng.uniform(.30, .52) * N, rng.uniform(3, 9)
    x, y = N / 2 + np.cos(a) * r, N / 2 + np.sin(a) * r; dr.ellipse((x - q, y - q, x + q, y + q), fill=(255, 170, 70))
sp = Image.blend(sp, sp.filter(ImageFilter.GaussianBlur(9)), .5)
bg = Image.fromarray((np.asarray(im, np.int32) + np.asarray(sp)).clip(0, 255).astype('uint8'))
# avant-plan : la goutte vivante
s = Image.open(sys.argv[1]).convert('RGBA'); a = np.asarray(s, np.float32)
g = a[..., :3].mean(2, keepdims=True); rgb = (g + (a[..., :3] - g) * 1.32)
s = Image.fromarray(np.dstack([rgb, a[..., 3:]]).clip(0, 255).astype('uint8'), 'RGBA')
box = s.getbbox(); s = s.crop((box[0], 0, box[2], box[3])); w = 43 * U; s = s.resize((w, round(w * s.height / s.width)), Image.LANCZOS)
fg = Image.new('RGBA', (N, N)); x, y = (N - w) // 2, 82 * U - s.height
tige = s.crop((0, 0, w, 2)).resize((w, max(1, y + 2))); 
glow = Image.new('L', (N, N)); glow.paste(s.getchannel('A'), (x, y)); glow = glow.filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * .8))
fg.paste(Image.new('RGBA', (N, N), (60, 12, 14, 255)), (0, 0), glow)
fg.alpha_composite(tige, (x, 0)); fg.alpha_composite(s, (x, y))

def save(im, d, name):
    p = os.path.join(RES, 'mipmap-' + d); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, name + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg)
vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U))       # partie visible : 72 dp
m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255); vis.putalpha(m)
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    a, l = round(108 * k), round(48 * k)
    save(bg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_bg'); save(fg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), d, 'ic_launcher')
if len(sys.argv) > 2:                                    # apercu : complet + zone sure, rond, petit
    o = Image.new('RGB', (1240, 440), (120, 120, 120)); f = full.resize((432, 432)); ImageDraw.Draw(f).ellipse((84, 84, 348, 348), outline=(0, 255, 0)); o.paste(f, (4, 4))
    v = vis.resize((432, 432)); o.paste(v, (440, 4), v)
    for i, z in enumerate((192, 96, 48)): t = vis.resize((z, z), Image.LANCZOS); o.paste(t, (890 + (0, 200, 300)[i], 20), t)
    o.save(sys.argv[2])
