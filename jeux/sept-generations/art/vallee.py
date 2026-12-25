"""Le socle du diorama, une image par saison + masque de la riviere + positions des parcelles.
blender -b -P art/vallee.py -- <dossier> <0|1|2|3|masque>"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
OUT, WHAT = sys.argv[sys.argv.index("--") + 1:][:2]
mask = WHAT == "masque"
se = 1 if mask else int(WHAT)
s = reset(8 if mask else 72)
light(se)
camera(W, H, 0, CY)
X0, X1, Y0, Y1, BOT = -5.2, 5.2, -7.75, 9.0, -4.25
GRASS = [("#7fae4a", "#5f9440"), ("#8aa844", "#6b9140"), ("#b8963e", "#93803a"), ("#e6edf6", "#cfdbea")][se]
g = bpy.data.materials.new("sol")
g.use_nodes = True
nt, L = g.node_tree, g.node_tree.links
b = nt.nodes["Principled BSDF"]
b.inputs["Roughness"].default_value = .95
b.inputs["Specular IOR Level"].default_value = .1
at = nt.nodes.new("ShaderNodeVertexColor")
at.layer_name = "col"
n = nt.nodes.new("ShaderNodeTexNoise")
n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 9, 8
mx = nt.nodes.new("ShaderNodeMix")
mx.data_type, mx.blend_type = "RGBA", "OVERLAY"
mx.inputs["Factor"].default_value = .38
L.new(at.outputs["Color"], mx.inputs[6]); L.new(n.outputs["Color"], mx.inputs[7]); 
hs = nt.nodes.new("ShaderNodeRGBToBW"); L.new(n.outputs["Color"], hs.inputs[0]); L.new(hs.outputs[0], mx.inputs[7])
L.new(mx.outputs[2], b.inputs["Base Color"])
bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = .55, .06
n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value, n2.inputs["Detail"].default_value = 22, 6
L.new(n2.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
NX, NY = 260, 420
A, B_ = Vector(srgb(GRASS[0])), Vector(srgb(GRASS[1]))
ROCK, ROCK2, SAND, SNOW, HIGH = Vector(srgb("#8d8478")), Vector(srgb("#6a625e")), Vector(srgb("#b79f74")), Vector((.86, .9, .97)), Vector(srgb(["#7f9a55", "#8b9650", "#a07c3f", "#dfe7f2"][se]))
v, f, col = [], [], []
Z = {}
for j in range(NY + 1):
    for i in range(NX + 1):
        x, y = X0 + (X1 - X0) * i / NX, Y0 + (Y1 - Y0) * j / NY
        z = height(x, y)
        Z[i, j] = z
        v.append((x, y, z))
for j in range(NY + 1):
    for i in range(NX + 1):
        x, y = X0 + (X1 - X0) * i / NX, Y0 + (Y1 - Y0) * j / NY
        z = Z[i, j]
        gx = (Z[min(NX, i + 1), j] - Z[max(0, i - 1), j]) / (2 * (X1 - X0) / NX)
        gy = (Z[i, min(NY, j + 1)] - Z[i, max(0, j - 1)]) / (2 * (Y1 - Y0) / NY)
        sl = math.hypot(gx, gy)
        q = noise.fractal(Vector((x * .55, y * .55, 9)), .9, 2, 4)
        c = A.lerp(B_, sm(-.35, .35, q))
        c = c.lerp(HIGH, sm(3.5, 7, y) * .7)
        d = rdist(x, y)
        c = c.lerp(SAND if se < 3 else SNOW * .9, (1 - sm(.36, .62, d + q * .12)) * .9)
        r = sm(.75, 1.5, sl + q * .3) * sm(6.6, 8.2, y + q)
        c = c.lerp(ROCK.lerp(ROCK2, sm(-.2, .3, q)), r)
        sn = sm(*([(1.9, 2.7), (2.5, 3.4), (2.0, 2.9), (-9, -8)][se]), z + q * .4) * (1 - sm(1.4, 2.4, sl) * .8)
        c = c.lerp(SNOW, sn * (1 if se < 3 else .55))
        col.append((*c, 1))
    if j < NY:
        for i in range(NX):
            k = j * (NX + 1) + i
            f.append((k, k + 1, k + NX + 2, k + NX + 1))
o = mesh(v, f, g)
a = o.data.color_attributes.new("col", "FLOAT_COLOR", "POINT")
for i, c in enumerate(col):
    a.data[i].color = c
# ------------------------------------------------ la coupe de terre : sept couches, une par generation
STR = ["#7a4a35", "#93603f", "#6d3f34", "#a37a4e", "#5d3a38", "#8a6a55", "#4a3236"]
em = [mat(h, .95, tuple(k * .72 for k in srgb(h)), 7, .5, 14) for h in STR]
def coupe(line, out):
    """line : bord superieur ; bandes ondulees dessous"""
    n = len(line)
    for k in range(7):
        vv, ff = [], []
        for i, (x, y, z) in enumerate(line):
            for e in (k, k + 1):
                w = .07 * noise.noise(Vector((x * .7 + y, e * 3.1, 2))) if 0 < e < 7 else 0
                t0 = z if e == 0 else None
                zz = z if e == 0 else (-.28 + (BOT + .28) * e / 7 + w)
                vv.append((x + out[0] * .004 * k, y + out[1] * .004 * k, min(zz, z)))
        for i in range(n - 1):
            ff.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
        mesh(vv, ff, em[k])
if not mask:
    coupe([v[i] for i in range(NX + 1)], (0, -1))
    # pierres prises dans la coupe
    random.seed(4)
    st = [mat(h, .9, bump=.4) for h in ("#b7a892", "#8f8577", "#5f5350")]
    for i in range(46):
        x, z = random.uniform(X0 + .2, X1 - .2), random.uniform(BOT + .2, -.6)
        r = random.uniform(.03, .11)
        blob((x, Y0 - .005, z), (r * 1.4, r * .5, r), random.choice(st), i, .2, 1.5, 2)
# ------------------------------------------------ riviere
wm = mat("#ffffff", emit=3) if mask else mat(["#3f97a8", "#3b93a5", "#3d8293", "#b9d3e2"][se], .12 if se < 3 else .45, ["#2c7f95", "#2a7a90", "#2f6f82", "#d9e8f2"][se], 2.2, .25, 7)
vv, ff = [], []
for i, (x, y) in enumerate(RC):
    a0, b0 = RC[max(0, i - 1)], RC[min(len(RC) - 1, i + 1)]
    t = Vector((b0[0] - a0[0], b0[1] - a0[1])).normalized()
    w = .50 + .05 * noise.noise(Vector((y, 0, 0)))
    y = max(y, Y0 + .002)
    z = -.095 + .085 * (y + 7.5) + (sm(7.3, 9, y) * 1.1)
    vv += [(x - t.y * w, max(Y0 + .002, y + t.x * w), z), (x + t.y * w, max(Y0 + .002, y - t.x * w), z)]
    if i:
        k = i * 2
        ff.append((k - 2, k - 1, k + 1, k))
mesh(vv, ff, wm)
# chute dans la coupe
x, y = RC[-1]
yy = Y0 - .012
cw = .46
xs = [p for p in RC if p[1] > Y0][-1][0]
mesh([(xs - cw, yy, -.12), (xs + cw, yy, -.12), (xs + cw * .8, yy, BOT * .97), (xs - cw * .8, yy, BOT * .97)], [(0, 1, 2, 3)], wm)
if mask:
    m0 = mat("#000000")
    o.data.materials.clear(); o.data.materials.append(m0)
    mesh([(X0, Y0, -.1), (X1, Y0, -.1), (X1, Y0, BOT), (X0, Y0, BOT)], [(0, 1, 2, 3)], m0)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    for l in [q for q in bpy.data.objects if q.type == "LIGHT"]:
        bpy.data.objects.remove(l)
    s.cycles.use_denoising = False
    s.render.resolution_percentage = 50
    J = []
    for r in range(ROWS):
        for c in range(COLS):
            tx, ty = tile(r, c)
            sx, sy = screen(tx, ty, height(tx, ty, False) if c != RIV[r] else -.095 + .085 * (ty + 7.5))
            J.append([round(sx, 3), round(sy, 3)])
    fr = [screen(0, Y0, -.28 + (BOT + .28) * (k + .5) / 7)[1] for k in range(7)]
    json.dump(dict(W=W, H=H, tiles=J, strates=[round(q, 3) for q in fr], haut=round((-.28 - BOT) / 7 * C58, 3), riv=[[round(q, 3) for q in screen(x, y, -.095 + .085 * (y + 7.5) + sm(7.3, 9, y) * 1.1)] for x, y in RC[::5]]), open(OUT + "/geo.json", "w"))
render("%s/sol_%s.png" % (OUT, WHAT))
