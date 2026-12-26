"""Icône : une petite maison dans la nuit, une seule fenêtre allumée. blender -b -P art/icone.py -- <sortie.png>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset(48, (.42, .44, .78), .6); camera(20, 14, 5.2, 5.2, 0, 1.75, 150)
w = mat((.93, .80, .66), .7, bump=.2); rf = mat((.72, .20, .13), .7, bump=.35, bscale=14); bois = mat((.38, .20, .12), .5); lum = mat((1, .66, .22), .5, emit=1.5); vert = mat((.30, .44, .24), .9, bump=.6)
box((0, 0, 0), (2.5, 2.0, 1.9), w, .05); panel([(-1.25, -1.0, 1.9), (1.25, -1.0, 1.9), (0, -1.0, 3.15)], w, .1)
an = math.degrees(math.atan2(1.25, 1.25)); L_ = math.hypot(1.25, 1.25)
for s in (-1, 1):
    for i in range(6): t = (i + .5) / 6; box((s * 1.45 * (1 - t), -.05, 1.74 + 1.45 * t), (L_ / 6 + .12, 2.5, .13), rf, .03, (0, s * (an - 4), 0))
box((.72, .3, 2.5), (.4, .4, .95), mat((.62, .30, .22), .8, bump=.4), .03)
box((0, -1.02, .55), (1.15, .06, 1.15), lum, .02)
box((0, -1.07, .43), (1.42, .16, .14), bois, .03); box((0, -1.07, 1.67), (1.36, .12, .12), bois, .03)
for x in (-.62, 0, .62): box((x, -1.07, .5), (.10, .12, 1.22), bois, .02)
box((0, -1.07, 1.07), (1.2, .1, .09), bois, .02)
box((0, 0, -.22), (3.1, 2.7, .24), vert, .1)
for x, r in ((-1.2, .34), (1.25, .28)): ball((x, -1.0, .2), r, vert)
sun(20, power=2.2, col=(.80, .82, 1)); point((0, -1.9, 1.0), (1, .62, .25), 90, .4)
save(sys.argv[sys.argv.index("--") + 1])
