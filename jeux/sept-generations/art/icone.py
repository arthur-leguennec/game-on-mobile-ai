"""Icône : le chêne et la maison sur leurs sept couches de terre. blender -b -P art/icone.py -- <dossier>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUTI = sys.argv[sys.argv.index("--") + 1]
sys.argv = sys.argv[:sys.argv.index("--") + 1] + [OUTI, "aucun_"]
from objets import *
import objets
objets.SE = 1
s = reset(64); light(1); camera(3.4, 3.4, .02, .02, 200, 32)
STR = ["#7a4a35", "#93603f", "#6d3f34", "#a37a4e", "#5d3a38", "#8a6a55", "#4a3236"]
for k, c in enumerate(STR):
    prim("cylinder", (0, 0, -.09 - k * .155), (1, 1, 1), mat(c, .95, tuple(q * .75 for q in srgb(c)), 7, .5, 14), smooth=False, vertices=6, radius=1.28 - k * .012, depth=.156)
prim("cylinder", (0, 0, .0), (1, 1, 1), mat("#93b04c", .95, "#6f9540", 5, .6, 20), smooth=False, vertices=6, radius=1.30, depth=.07, bevel=.02)
o0 = set(bpy.data.objects); chene(); n = set(bpy.data.objects) - o0
for o in n: o.location.x = o.location.x * .82 - .30; o.location.y = o.location.y * .82 + .15; o.location.z = o.location.z * .82 + .02; o.scale = [q * .82 for q in o.scale]
o0 = set(bpy.data.objects); nous(2); n = set(bpy.data.objects) - o0
for o in n: o.location.x += .52; o.location.y -= .42; o.location.z += .03
render(OUTI + "/icone.png")
