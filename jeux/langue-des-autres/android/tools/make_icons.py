"""Icones a partir de i_fond.png et i_signe.png (art/render.py).  python3 make_icons.py <dossier des rendus> [apercu.png]"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
SRC, RES = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res')
N = 864; U = N / 108
bg = Image.open(os.path.join(SRC, 'i_fond.png')).convert('RGB').resize((N, N), Image.LANCZOS)
g = Image.open(os.path.join(SRC, 'i_signe.png')).convert('RGBA').resize((N, N), Image.LANCZOS)
sh = Image.new('L', (N, N)); sh.paste(g.getchannel('A'), (5, 12)); sh = sh.filter(ImageFilter.GaussianBlur(11)).point(lambda v: int(v * .8))
fg = Image.new('RGBA', (N, N)); fg.paste(Image.new('RGBA', (N, N), (36, 16, 34, 255)), (0, 0), sh); fg.alpha_composite(g)
def save(im, d, n): p = os.path.join(RES, 'mipmap-' + d); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, n + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg); c = int(18 * U); vis = full.crop((c, c, N - c, N - c))
m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255); vis.putalpha(m)
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    a, l = round(108 * k), round(48 * k); save(bg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_bg'); save(fg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), d, 'ic_launcher')
if len(sys.argv) > 2:
    o = Image.new('RGB', (900, 440), (130, 130, 130)); v = vis.resize((432, 432)); o.paste(v, (4, 4), v)
    for i, z in enumerate((192, 96, 48)): t = vis.resize((z, z), Image.LANCZOS); o.paste(t, (450 + (0, 200, 310)[i], 20), t)
    o.save(sys.argv[2])
