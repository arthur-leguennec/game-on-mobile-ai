"""Icones : Tam et Lio nez a nez sur le drap de nuit, avec les vraies pieces du jeu.  python3 make_icons.py <dossier des rendus> [apercu.png]"""
import json, os, sys
from PIL import Image, ImageDraw
SRC, RES = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'res')
N = 864; U = N / 108
def tete(q):
    im = Image.open(f'{SRC}/p_{q}.png').convert('RGBA'); J = json.load(open(f'{SRC}/p_{q}.json')); R = J['r']; o = Image.new('RGBA', (700, 700))
    for n, (dx, dy) in (('mach', J['mach']), ('tete', (0, 0))): a, b, w, h, x, y = R[n][:6]; o.alpha_composite(im.crop((x, y, x + w, y + h)), (int(350 + dx + a), int(450 + dy + b)))
    return o.crop(o.getbbox())
bg = Image.open(f'{SRC}/d_nuit.png').convert('RGB'); bg = bg.crop((60, 60, 480, 480)).resize((N, N), Image.LANCZOS)
fg = Image.new('RGBA', (N, N))
def pose(q, x, sens, haut):
    t = tete(q); k = haut / t.height; t = t.resize((round(t.width * k), round(haut)), Image.LANCZOS); t = t.transpose(Image.FLIP_LEFT_RIGHT) if sens < 0 else t
    fg.alpha_composite(t, (int(x if sens > 0 else x - t.width), int(80 * U - haut)))
pose('tam', 18 * U, 1, 53 * U); pose('lio', 90 * U, -1, 43 * U)
def save(im, d, n): p = os.path.join(RES, 'mipmap-' + d); os.makedirs(p, exist_ok=True); im.save(os.path.join(p, n + '.png'), optimize=True)
full = bg.convert('RGBA'); full.alpha_composite(fg); c = int(18 * U); vis = full.crop((c, c, N - c, N - c))
m = Image.new('L', vis.size); ImageDraw.Draw(m).ellipse((8, 8, vis.width - 9, vis.height - 9), fill=255); vis.putalpha(m)
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    a, l = round(108 * k), round(48 * k); save(bg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_bg'); save(fg.resize((a, a), Image.LANCZOS), d, 'ic_launcher_fg'); save(vis.resize((l, l), Image.LANCZOS), d, 'ic_launcher')
if len(sys.argv) > 2:
    o = Image.new('RGB', (900, 440), (130, 130, 130)); v = vis.resize((432, 432)); o.paste(v, (4, 4), v)
    for i, z in enumerate((192, 96, 48)): t = vis.resize((z, z), Image.LANCZOS); o.paste(t, (450 + (0, 200, 310)[i], 20), t)
    o.save(sys.argv[2])
