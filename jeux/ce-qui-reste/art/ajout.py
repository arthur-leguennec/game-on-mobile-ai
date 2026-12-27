"""Ajoute un objet à un atlas déjà fait, sans refaire toute la pièce.
python3 art/ajout.py <sprites> game <pièce> <objet> [objet...]"""
import sys, os, json, re, io, base64
O, G, r = sys.argv[1:4]; NOMS = sys.argv[4:]; sys.argv = ['pack', O, O, O, G]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack.py')).read(); __file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack.py'); exec(src[:src.index("try: AT =")])
AT = json.loads(open(f"{G}/atlas.js").read().split('=', 1)[1].rstrip().rstrip(';')); PIECE[0] = r
at = Image.open(io.BytesIO(base64.b64decode(re.search(r"'(.*)'", open(f"{G}/img/s_{r}.js").read()).group(1)))).convert("RGBA"); W, H = at.size
for n in NOMS:
    px, ox, oy = json.load(open(f"{O}/{r}/{n}.json")); a = propre(Image.open(f"{O}/{r}/{n}.png")); x0, y0, x1, y1 = boite(a); s = np.flatnonzero((a[..., 3] > .8).any(1)); im = im8(a[y0:y1, x0:x1]); w, h = im.size
    while True:
        W, H = at.size; al = np.asarray(at)[..., 3] > 0; c = np.pad(al.cumsum(0).cumsum(1), ((1, 0), (1, 0))); m = 6
        P = [(x, y) for y in range(8, H - h - 8, 6) for x in range(8, W - w - 8, 6) if c[y + h + m, x + w + m] - c[y - m, x + w + m] - c[y + h + m, x - m] + c[y - m, x - m] == 0]
        if P: break
        if H >= 2048: sys.exit("atlas plein")
        b = Image.new("RGBA", (W, H * 2)); b.paste(at, (0, 0)); at = b
        for v in AT[r].values(): v['v0'] = round(v['v0'] / 2, 6); v['v1'] = round(v['v1'] / 2, 6)
    x, y = P[0]; at.paste(im, (x, y)); AT[r][n.replace('+', ':')] = {k: round(float(v), 5) for k, v in dict(u0=(x + .5) / W, u1=(x + w - .5) / W, v0=(y + .5) / H, v1=(y + h - .5) / H, x0=(x0 - ox) / px, x1=(x1 - ox) / px, y1=(oy - y0) / px, y0=(oy - y1) / px, h=(oy - s[0]) / px).items()}
put('s_' + r, at, 90); open(f"{G}/atlas.js", "w").write("'use strict';\nvar ATLAS = " + json.dumps(AT).replace("}, ", "},\n") + ";\n")
