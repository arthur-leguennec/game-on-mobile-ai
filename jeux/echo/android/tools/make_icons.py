#!/usr/bin/env python3
"""Icônes d'Écho (Pillow + numpy). Usage : make_icons.py big1.png [aperçu.png]
La figurine et ses deux échos bleus, dans le cadran de 10 secondes. Les PNG produits sont versionnés dans res/."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res')
N, U = 1296, 12                      # 108 dp à 12 px/dp ; zone sûre = cercle de 66 dp
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); c = N / 2
d = np.hypot(xx - c, yy - c * .95) / (N * .62)
t = np.clip(d, 0, 1)[..., None]
bg = Image.fromarray((np.array((74, 116, 240)) * (1 - t) + np.array((26, 40, 140)) * t).astype('uint8')).convert('RGBA')
ring = Image.new('RGBA', (N, N)); r = 31 * U; w = int(2.2 * U); q = ImageDraw.Draw(ring); box = (c - r, c - r, c + r, c + r)
q.arc(box, 0, 360, fill=(20, 28, 96, 150), width=w); q.arc(box, -90, 180, fill=(255, 196, 92, 255), width=w)
for a in (-90, 180): x, y = c + (r - w / 2) * math.cos(math.radians(a)), c + (r - w / 2) * math.sin(math.radians(a)); q.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=(255, 196, 92, 255))
bg.alpha_composite(ring)
h = Image.open(sys.argv[1]).convert('RGBA'); h = h.crop(h.getbbox()); H = 50 * U; h = h.resize((round(h.width * H / h.height), H), Image.LANCZOS)
g = np.asarray(h.convert('L'), np.float32)[..., None] / 255; al = np.asarray(h.getchannel('A'), np.float32)
e = np.dstack([np.array((40, 110, 235)) * (1 - g) + np.array((190, 226, 255)) * g, al * .72]).clip(0, 255).astype('uint8'); e = Image.fromarray(e, 'RGBA')
fg = Image.new('RGBA', (N, N)); es = e.resize((round(e.width * .84), round(e.height * .84)), Image.LANCZOS); by = 80 * U
for k in (-1, 1): fg.alpha_composite(es, (round(c - es.width / 2 + k * 14 * U), by - 3 * U - es.height))
s = Image.new('L', (N, N)); x0 = round(c - h.width / 2); s.paste(h.getchannel('A'), (x0, by - h.height + 10)); s = s.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .5))
fg.paste(Image.new('RGBA', (N, N), (14, 22, 84, 255)), (0, 0), s); fg.alpha_composite(h, (x0, by - h.height))
def save(im, k, n): p = os.path.join(RES, 'mipmap-' + k); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, n + '.png'), optimize=True)
full = bg.copy(); full.alpha_composite(fg); vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U)); m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255); vis.putalpha(m)
for k, z in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    a, l = round(108 * z), round(48 * z); save(bg.resize((a, a), Image.LANCZOS), k, 'ic_launcher_bg'); save(fg.resize((a, a), Image.LANCZOS), k, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), k, 'ic_launcher')
if len(sys.argv) > 2:
    o = Image.new('RGB', (760, 440), (230, 230, 230)); v = vis.resize((432, 432)); o.paste(v, (4, 4), v); v = vis.resize((144, 144), Image.LANCZOS); o.paste(v, (460, 20), v); v = vis.resize((72, 72), Image.LANCZOS); o.paste(v, (640, 20), v); o.save(sys.argv[2])
