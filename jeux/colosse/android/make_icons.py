"""Icone : la tete de Mousse, oeil mi-clos, devant le soleil.
   python3 android/make_icons.py <dossier des rendus de geants>"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
R = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res'); N = 1024
def bg():
    y = np.linspace(0, 1, N)[:, None, None]; g = (np.array([255, 96, 58.]) * (1 - y) + np.array([255, 196, 96.]) * y) * np.ones((N, N, 1))
    im = Image.fromarray(g.astype('uint8')).convert('RGBA'); ImageDraw.Draw(im).ellipse([232, 190, 792, 750], fill=(255, 243, 214, 255)); return im
def fg():
    h = Image.open(R + '/g0_head.png').convert('RGBA'); e = Image.open(R + '/g0_eye.png').convert('RGBA').resize((190, 165), 1); l = Image.open(R + '/g0_lid.png').convert('RGBA').resize((214, 186), 1)
    cx, cy = 626, 438; c = Image.new('RGBA', h.size); c.alpha_composite(h); c.alpha_composite(e, (cx - 95, cy - 80)); l = l.crop((0, 0, 214, 186)); m = Image.new('L', l.size, 0); ImageDraw.Draw(m).pieslice([0, -130, 214, 88], 0, 180, fill=255); ImageDraw.Draw(m).rectangle([0, 0, 214, 10], fill=255)
    l.putalpha(ImageChops.multiply(l.getchannel('A'), m)); c.alpha_composite(l, (cx - 107, cy - 95)); c = ImageEnhance.Color(ImageEnhance.Brightness(c).enhance(1.18)).enhance(1.25)
    S = 690 / c.width; c = c.resize((690, int(c.height * S)), 1); o = Image.new('RGBA', (N, N)); o.alpha_composite(c, (155, 215)); return o
B, F = bg(), fg(); full = B.copy(); full.alpha_composite(F)
for n, s in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    d = f'{OUT}/mipmap-{n}'; os.makedirs(d, exist_ok=True); a = int(108 * s); B.convert('RGB').resize((a, a), 1).save(d + '/ic_launcher_bg.png'); F.resize((a, a), 1).save(d + '/ic_launcher_fg.png')
    q = int(48 * s); i = full.crop((170, 170, 854, 854)).resize((q * 4, q * 4), 1); m = Image.new('L', i.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, q * 4 - 1, q * 4 - 1], q, fill=255); i.putalpha(m); i.resize((q, q), 1).save(d + '/ic_launcher.png')
if len(sys.argv) > 2: full.crop((170, 170, 854, 854)).save(sys.argv[2])
