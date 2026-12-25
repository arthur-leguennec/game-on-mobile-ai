#!/usr/bin/env python3
"""Assemble les rendus : un atlas de sprites + les calques de l'atelier recadrés. python3 art/pack.py <rendus> <game/>"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image
R, G = sys.argv[1:3]; PX = 64
SPR = dict(oeil=(0, 0), pupille=(0, 0), nageoire=(.8, .1), queue=(.85, 0), ailelib=(1.65, .2), aile=(1.1, 0), oreille=(0, .65), tentacule=(.3, -1.4), filament=(0, -1.8), antenne=(.3, .82), bec=(0, -.05), patte=(0, 0), epine=(0, .35), corne=(.4, .55), dard=(0, -.35), carapace=(0, 0), palme=(.8, -.05), flamme=(0, .85), couronne=(0, .65), moustache=(.55, 0), grelot=(0, 0), pepite=(0, 0), chat=(.4, 1.25), eclat0=(0, 0), eclat1=(0, 0), eclat2=(0, 0),
           enfant=(0, 0), comtesse=(0, 0), scaph=(0, 0), fantome=(0, 0), nuage=(0, 0), horloger=(0, 0), biblio=(0, 0), geant=(0, 0), **{"canne%d" % i: (0, 3.0) for i in range(5)})
items = []
for n, (cx, cz) in SPR.items():
    im = Image.open(f"{R}/{n}.png").convert("RGBA"); w, h = im.width / PX, im.height / PX; b = im.getbbox(); b = (max(0, b[0] - 1), max(0, b[1] - 1), min(im.width, b[2] + 1), min(im.height, b[3] + 1)); c = im.crop(b)
    items.append((n, c, (cx - w / 2 + b[0] / PX, cz + h / 2 - b[3] / PX, cx - w / 2 + b[2] / PX, cz + h / 2 - b[1] / PX)))
def alpha(n, f, size, box):                    # sprites de lumière dessinés par le calcul
    y, x = (np.mgrid[0:size, 0:size] + .5) / size * 2 - 1; a = np.clip(f(x, y), 0, 1); im = np.zeros((size, size, 4), np.uint8); im[..., :3] = 255; im[..., 3] = a * 255; items.append((n, Image.fromarray(im), box))
hyp = np.hypot
alpha("lueur", lambda x, y: np.exp(-hyp(x, y) ** 2 * 4.2) - .015, 128, (-1, -1, 1, 1)); alpha("point", lambda x, y: np.clip((1 - hyp(x, y)) * 6, 0, 1), 32, (-1, -1, 1, 1)); alpha("anneau", lambda x, y: np.exp(-((hyp(x, y) - .82) * 13) ** 2), 128, (-1, -1, 1, 1))
alpha("etoile", lambda x, y: np.exp(-abs(x) * 16) * np.exp(-abs(y) * 3.4) + np.exp(-abs(y) * 16) * np.exp(-abs(x) * 3.4) + np.exp(-hyp(x, y) ** 2 * 60) - .03, 64, (-1, -1, 1, 1))
alpha("langue", lambda x, y: np.clip(1.25 - hyp(x / (.55 * np.clip(.5 + y * .62, .02, 1) ** .7 + .02), (y - .18) / .8), 0, 1) ** 1.3, 64, (-1, -1, 1, 1))
items.append(("px", Image.new("RGBA", (8, 8), (255, 255, 255, 255)), (0, 0, 1, 1)))
W, H = 1024, 2048; A = Image.new("RGBA", (W, H)); x = y = row = 0; out = {}
for n, im, b in sorted(items, key=lambda t: -t[1].height):
    if x + im.width + 6 > W: x = 0; y += row + 6; row = 0
    A.paste(im, (x + 3, y + 3)); row = max(row, im.height); out[n] = dict(u0=(x + 3) / W, v0=(y + 3) / H, u1=(x + 3 + im.width) / W, v1=(y + 3 + im.height) / H, x0=b[0], y0=b[1], x1=b[2], y1=b[3]); x += im.width + 6
print("atlas utilisé", y + row, "/", H); assert y + row <= H
def b64(im, q): f = io.BytesIO(); im.save(f, "WEBP", quality=q, method=6); return "data:image/webp;base64," + base64.b64encode(f.getvalue()).decode()
rd = lambda v: round(v, 5)
open(f"{G}/atlas.js", "w").write("'use strict';\n/* généré par art/pack.py */\nconst ATLAS = " + json.dumps({k: {a: rd(q) for a, q in v.items()} for k, v in out.items()}) + ";\nconst ATLAS_SRC = '" + b64(A, 88) + "';\n")
src, box = {}, {}
for lv in range(5):
    for k in ("lune", "feu"):
        for part in ("bg", "four", "bord", "outils"):
            n = f"{part}{lv}_{k}"; p = f"{R}/{n}.png"
            if not os.path.exists(p) or n.startswith("bord") and k == "lune": continue
            im = Image.open(p)
            if part == "bg": src[n] = b64(im.convert("RGB"), 82)
            else: im = im.convert("RGBA"); b = im.getbbox(); s = 896 / im.width; src[n] = b64(im.crop(b), 84); box[n] = [round(b[0] * s), round(b[1] * s), round((b[2] - b[0]) * s), round((b[3] - b[1]) * s)]
open(f"{G}/atelier.js", "w").write("'use strict';\n/* généré par art/pack.py : la même pièce éclairée par la lune puis par le feu */\nconst ART_BOX = " + json.dumps(box) + ";\nconst ART_SRC = {\n" + ",\n".join(f"{k}: '{v}'" for k, v in src.items()) + "\n};\n")
print({f: os.path.getsize(f"{G}/{f}") // 1024 for f in ("atlas.js", "atelier.js")}, "Ko")
