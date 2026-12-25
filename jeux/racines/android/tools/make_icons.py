#!/usr/bin/env python3
"""Icone de Racines : une plaque de rue que l'arbre a fendue. Usage : make_icons.py mere3.png [apercu.png]"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res'); N, U = 1296, 12          # 108 dp a 12 px/dp ; zone sure = cercle de 66 dp
bg = Image.new('RGB', (N, N), (28, 69, 149)); d = ImageDraw.Draw(bg)
for y in range(N): k = y / N; d.line((0, y, N, y), fill=(int(38 - 16 * k), int(88 - 32 * k), int(178 - 52 * k)))
for r, c, w in ((35.5, (29, 122, 74), 4.2), (31.6, (255, 255, 255), 1.3)): d.ellipse([(54 - r) * U, (54 - r) * U, (54 + r) * U, (54 + r) * U], outline=c, width=int(w * U))
fg = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(fg); random.seed(4)
def root(a, L, w):
    x, y = 54 * U, 64 * U; P = [(x, y)]
    for i in range(40): a += .06 * math.sin(i * .5 + L) ; x += math.cos(a) * L * U / 40; y += math.sin(a) * L * U / 40; P.append((x, y))
    return P, w
R = [root(a, L, w) for a, L, w in ((.35, 24, 4.4), (1.05, 21, 4.6), (1.75, 21, 5), (2.35, 22, 4.4), (2.95, 23, 4), (.0, 20, 3.2))]
for col, e, off in (((14, 34, 80), 1.4, .7), ((74, 44, 24), 0, 0), ((150, 100, 58), -1.9, -.55)):
    for P, w in R:
        for i, (x, y) in enumerate(P): r = max(.25, (w + e) * (1 - i / 46) / 2) * U; d.ellipse((x - r + off * U, y - r + off * U, x + r + off * U, y + r + off * U), fill=col + (255,))
t = Image.open(sys.argv[1]).convert('RGBA'); t = t.crop(t.getbbox()); w = 41 * U; t = t.resize((w, round(w * t.height / t.width)), Image.LANCZOS); x, y = (N - w) // 2, 69 * U - t.height
sh = Image.new('L', (N, N)); sh.paste(t.getchannel('A'), (x + 10, y + 16)); fg.paste(Image.new('RGBA', (N, N), (12, 28, 70, 255)), (0, 0), sh.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .6))); fg.alpha_composite(t, (x, y))
def save(im, d, n): p = os.path.join(RES, 'mipmap-' + d); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, n + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg); vis = full.crop((18 * U, 18 * U, 90 * U, 90 * U)); m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255); vis.putalpha(m)
for q, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items(): a, l = round(108 * k), round(48 * k); save(bg.resize((a, a), Image.LANCZOS), q, 'ic_launcher_bg'); save(fg.resize((a, a), Image.LANCZOS), q, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), q, 'ic_launcher')
if len(sys.argv) > 2: vis.resize((432, 432)).save(sys.argv[2])
