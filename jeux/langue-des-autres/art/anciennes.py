"""Polices reduites aux signes utiles et supports (calcaire, argile, argile cuite, bronze, bois, papier) du mode Langues disparues.
python3 anciennes.py <dossier des paquets npm @expo-google-fonts/noto-sans-*, decompresses>   ->  ../game/anciennes.css"""
import sys, os, io, re, glob, base64
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from fontTools import subset
from fontTools.ttLib import TTFont
from cuir import bruit
ICI = os.path.dirname(os.path.abspath(__file__)); T = open(ICI + '/../game/anciennes.js').read(); b64 = lambda b: base64.b64encode(b).decode(); O = ['/* genere par art/anciennes.py. Polices Noto Sans (Google), licence SIL Open Font 1.1 : art/OFL-noto.txt */']
POL = dict(eg=('egyptian', 0x13000, 0x1345f), su=('cuneiform', 0x12000, 0x1254f), lb=('linear-b', 0x10000, 0x1013f), et=('old-italic', 0x10300, 0x1032f), ru=('runic', 0x16a0, 0x16ff), ch=('cherokee', 0x13a0, 0x13ff))
for k, (n, a, b) in POL.items():
    f = glob.glob(f'{sys.argv[1]}/*{n}*/**/*400Regular.ttf', recursive=True)[0]; ch = {ord(c) for c in T if a <= ord(c) <= b}; F = TTFont(f); miss = ch - set(F.getBestCmap()); assert not miss, (k, [hex(c) for c in miss])
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; s = subset.Subsetter(o); s.populate(unicodes=ch | {32}); s.subset(F); F.flavor = 'woff2'; B = io.BytesIO(); F.save(B)
    O.append(f"@font-face{{font-family:'A{k}';font-display:block;src:url(data:font/woff2;base64,{b64(B.getvalue())}) format('woff2')}}"); print(k, len(ch), 'signes', len(B.getvalue()), 'octets')
W, H = 480, 200
SUP = dict(eg=((214, 190, 148), 5, 7, .10, .05), su=((176, 134, 92), 26, 3, .09, .02), lb=((150, 84, 58), 18, 6, .13, .03), et=((112, 128, 92), 8, 2, .16, .03), ru=((186, 148, 98), 6, 5, .06, .02), ch=((222, 212, 186), 2, 1.2, .035, .02))
for j, (k, (c, ray, dech, g1, g2)) in enumerate(SUP.items()):
    y, x = np.mgrid[0:H, 0:W].astype(float); m = 7; d = np.minimum.reduce([x - m, W - m - x, y - m, H - m - y]); qx, qy = np.maximum(ray - (x - m), 0) + np.maximum(ray - (W - m - x), 0), np.maximum(ray - (y - m), 0) + np.maximum(ray - (H - m - y), 0)
    d = np.where((qx > 0) & (qy > 0), ray - np.hypot(qx, qy), d) + dech * .5 * bruit(50 + j, 22, 200)[:H, :W]; al = np.clip(d + .5, 0, 1)
    asp = dict(ru=.06).get(k, 1); a_, b_ = bruit(60 + j, 20, 160, asp)[:H, :W], bruit(70 + j, 1.2, 5, asp)[:H, :W]; h = np.clip(d, 0, 9 if k != 'ch' else 1) * (.55 if k in ('su', 'lb') else .4) + a_ * (.5 if k != 'ch' else .3) + b_ * .05; gx, gy = np.gradient(h)[1], np.gradient(h)[0]
    v = 1 + g1 * a_ + g2 * b_ - .30 * (gx + gy) * (.35 if k == 'ch' else 1); I = np.stack([c[i] * v for i in range(3)], -1)
    if k == 'et': u = np.clip(bruit(80, 6, 40)[:H, :W] * .7 - .2, 0, 1)[..., None] * .7; I = I * (1 - u) + np.array([98, 150, 126]) * u
    if k == 'eg': I *= (1 - .10 * np.clip(bruit(81, 3, 12)[:H, :W] - 1.2, 0, 1))[..., None]
    im = Image.fromarray(np.dstack([np.clip(I, 0, 255), al * 255]).astype('uint8'), 'RGBA'); B = io.BytesIO(); im.save(B, 'WEBP', quality=62, alpha_quality=70, method=6); O.append(f':root{{--a-{k}:url(data:image/webp;base64,{b64(B.getvalue())})}}')
open(ICI + '/../game/anciennes.css', 'w').write('\n'.join(O) + '\n'); print('anciennes.css', os.path.getsize(ICI + '/../game/anciennes.css'))
