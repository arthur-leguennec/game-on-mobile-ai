"""Racines - une image par saison de l'histoire, prise a hauteur d'homme dans les quartiers de ville.py.
Usage : blender -b -P art/scenes.py -- <dossier des plans> <sortie> <0..4> [echelle] [echantillons]"""
import sys, os, math
D = os.path.dirname(os.path.abspath(__file__)); A0 = sys.argv[sys.argv.index("--") + 1:]; PL, OUTD, K = A0[0], A0[1], int(A0[2]); ECH = float(A0[3]) if len(A0) > 3 else 1; ECN = int(A0[4]) if len(A0) > 4 else 48
P = ["q0a", "q2a", "q7a", "q3a", "q9a"][K]; sys.argv = ["x", "--", f"{PL}/{P}.json", "", "a", "1", "8"]
src = open(D + "/ville.py").read().split("\nW, H = round(")[0].replace("__file__", repr(D + "/ville.py")); exec(compile(src, "ville.py", "exec"))
import objets, bpy; from mathutils import Vector
m = M["mother"]; V2 = np.array
def pres(o, x, y): return min(o, key=lambda q: abs(q["x"] - x) + abs(q["y"] - y))
def rue_x(x): return min(X, key=lambda v: abs(v - x))
def rue_y(y, sauf=-1): return min((v for j, v in enumerate(Y) if j != sauf), key=lambda v: abs(v - y))
POSE, FEUX = [], []
def pose(f, x, y, z=0, rz=0, k=1.0): POSE.append((f, x, y, z, rz, k))
h0 = M["hearts"][0]
# (soleil, teinte, ciel, force du ciel, exposition), camera (x, y, z), vise (x, y, z), focale
if K == 0: LUM = (.9, (1, .95, .88), (.62, .67, .72), 1.0, .65); pose(lambda: objets.mere(2), m["x"], m["y"], .03, 20, 1.25); rx = rue_x(m["x"] - 2); pose(lambda: objets.dozer(0), rx + .05, m["y"] - 1.1, -.02, 62); CAM = (m["x"] - 3.4, m["y"] - 6.2, 2.5), (m["x"] - .5, m["y"] + .2, .85), 42
if K == 1: LUM = (1.6, (1, .93, .82), (.55, .64, .72), .9, .65); y = rue_y(Y[sp] - 4, sp); x = rue_x(1.5); pose(objets.vanne, x + .62, y - 1.05, .0, 14, 1.1); pose(lambda: objets.dozer(2), x - .15, y + .55, -.12, -6); G.box("eau", x, y, -.05, 26, 5.6, .11, hx("5b6a5c")); CAM = (x - .1, y - 4.5, 1.55), (x + .18, y + .5, .35), 38
if K == 2:
    LUM = (6.2, (1, .84, .58), (.72, .66, .52), .85, .35); x, y = rue_x(-.5), rue_y(8); pose(lambda: objets.buche(3), x + .12, y + .5, -.02, 24, 1.05); pose(lambda: objets.saule(2), x - 1.15, y + 1.5, .03, 0, 1.15); pose(objets.mort, x + .95, y - .85, .03, 0, 1.2)
    Q = [(x - 1.1, y - .75, .02), (x - .55, y - .95, .05), (x, y - .7, .06), (x + .5, y - .85, .05), (x + 1.0, y - .55, .03)]; objets.G = G; objets.branche(Q, .055, .035, hx("6b5a48")); FEUX = [(Q[2][0], Q[2][1], .06, .9), (Q[3][0] - .2, Q[3][1] + .02, .06, .62), (x + .12, y + .45, .42, 1.1), (x + .35, y + .75, .5, .8), (x - .1, y + .2, .3, .6)]; CAM = (x - .55, y - 4.7, 1.55), (x + .02, y + .5, .55), 40
if K == 3: LUM = (.10, (.55, .68, 1), (.10, .15, .28), .55, 1.25); y = Y[sp]; x = rue_x(1); pose(objets.loco, x + .55, y, .06, 0, 1.0); pose(objets.wagon, x - 1.42, y, .06, 0, 1.0); L_ = [(x + .72, y - 1.2, 150), (x - .72, y - 3.0, 330), (x - .75, y + 1.5, 330)]; [pose(lambda: objets.lampe(0), a, b, .03, r, 1.1) for a, b, r in L_]; pose(lambda: objets.dozer(3), x + .1, y - 1.9, -.02, 6); CAM = (x - .15, y - 6.4, 2.1), (x + .12, y - .2, .75), 42; LAMPES[:] = []
if K == 4: LUM = (2.6, (1, .80, .60), (.52, .58, .68), .8, .55); pose(lambda: objets.mur(1), h0["x"], h0["y"], .02, 0, 1.0); pose(lambda: objets.sauvage(2), h0["x"] - 2.1, h0["y"] - 1.5, .03, 0, 1.0); CAM = (h0["x"] - 3.6, h0["y"] - 6.4, 3.5), (h0["x"] - .1, h0["y"], .5), 40
s = scene(ECN, 0, LUM[0], LUM[1], LUM[2], LUM[3], .06, expo=LUM[4]); sol(); ligne(); mobilier(); batir(); tout = G.build(mats, ("ecorce",))
for f, x, y, z, rz, k in POSE:
    g = Geo(); objets.G = g; f(); objets.G = g
    for o in g.build(mats, ("ecorce", "peau", "terre", "eau")): o.location = (x, y, z); o.rotation_euler[2] = math.radians(rz); o.scale = (k, k, k)
if K == 3:
    for a, b, r in L_: q = math.radians(r); lx, ly = .44 * 1.15, -.315 * 1.15; l = bpy.data.lights.new("l", "SPOT"); l.spot_size = 2.5; l.spot_blend = .6; l.color, l.energy, l.shadow_soft_size = (1, .56, .20), 210, .06; o = bpy.data.objects.new("l", l); o.location = (a + lx * math.cos(q) - ly * math.sin(q), b + lx * math.sin(q) + ly * math.cos(q), 2.07); bpy.context.collection.objects.link(o)
c = bpy.data.cameras.new("c"); c.lens = CAM[2]; c.clip_end = 200; o = bpy.data.objects.new("c", c); o.location = CAM[0]; o.rotation_euler = (Vector(CAM[1]) - Vector(CAM[0])).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); s.camera = o; s.world.mist_settings.use_mist = False
s.render.resolution_x, s.render.resolution_y = round(900 * ECH), round(760 * ECH); s.render.filepath = f"{OUTD}/sc{K}.png"; s.render.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True)
# deuxieme passe : l'eloignement, pour la brume (emballe.py)
from bpy_extras.object_utils import world_to_camera_view as wc
import json; bpy.context.view_layer.update(); json.dump([[*wc(s, s.camera, Vector(q[:3]))[:3], q[3]] for q in FEUX], open(f"{OUTD}/sc{K}.json", "w"))
n = bpy.data.materials.new("d"); n.use_nodes = True; nt = n.node_tree; nt.nodes.clear(); c_, d_, e_, o_ = [nt.nodes.new(q) for q in ("ShaderNodeCameraData", "ShaderNodeMath", "ShaderNodeEmission", "ShaderNodeOutputMaterial")]; d_.operation = "DIVIDE"; d_.inputs[1].default_value = 50; nt.links.new(c_.outputs["View Distance"], d_.inputs[0]); nt.links.new(d_.outputs[0], e_.inputs[0]); nt.links.new(e_.outputs[0], o_.inputs[0])
s.view_layers[0].material_override = n; bg = s.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1; s.view_settings.view_transform = "Raw"; s.view_settings.look = "None"; s.view_settings.exposure = 0; s.cycles.samples = 4; s.cycles.use_denoising = False; s.render.filepath = f"{OUTD}/sc{K}_d.png"; bpy.ops.render.render(write_still=True)
