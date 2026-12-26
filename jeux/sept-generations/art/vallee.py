"""Le socle du diorama, une image par saison + masque de la riviere + positions des parcelles.
blender -b -P art/vallee.py -- <dossier> <0|1|2|3|masque>"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
OUT, WHAT = sys.argv[sys.argv.index("--") + 1:][:2]
mask = WHAT == "masque"
se = 1 if mask else int(WHAT)
s = reset(8 if mask else int(os.environ.get('SPP', 64)))
light(se)
camera(W, H, 0, CY)
X0, X1, Y0, Y1, BOT = -5.2, 5.2, -7.75, 9.3, -4.25
GRASS = [("#86a04e", "#5d8246"), ("#97984a", "#6b7f3e"), ("#b08a42", "#8a6c38"), ("#c9d2de", "#b3c1d3")][se]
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
ROCK, ROCK2, SAND, SNOW, HIGH = Vector(srgb("#8d8478")), Vector(srgb("#6a625e")), Vector(srgb("#b79f74")), Vector((.66, .70, .78)), Vector(srgb(["#7d8f56", "#8d8a52", "#94703f", "#c4cfdd"][se]))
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
        r = sm(.7, 1.3, sl + q * .3) * sm(6.6, 8.0, y + q)
        c = c.lerp(ROCK.lerp(ROCK2, sm(-.2, .3, q)), r)
        sn = sm(*([(2.4, 3.2), (3.1, 3.9), (2.7, 3.5), (-9, -8)][se]), z + q * .4) * (1 - sm(1.4, 2.4, sl) * .8)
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
    # herbes, fleurs, cailloux semes hors du lit
    rn = random.Random(8)
    def touffe(m, n, h, r, w):
        vv, ff = [], []
        for i in range(n):
            t, q = i * 6.283 / n + rn.random(), r * rn.random()
            x, y, a = math.cos(t) * q, math.sin(t) * q, rn.uniform(0, 3.14)
            k = len(vv); hh = h * rn.uniform(.6, 1.1)
            vv += [(x - math.cos(a) * w, y - math.sin(a) * w, 0), (x + math.cos(a) * w, y + math.sin(a) * w, 0), (x + math.cos(t) * hh * .4, y + math.sin(t) * hh * .4, hh)]
            ff.append((k, k + 1, k + 2))
        o = mesh(vv, ff, m, False); o.location = (0, 0, -60); return o.data
    hb = [["#86a84f", "#638a45", "#9cb25a"], ["#a09f50", "#6f8540", "#b3a75c"], ["#b98d42", "#9a7236", "#c7a052"], ["#a99c80", "#8a8068", "#c4baa0"]][se]
    T = [touffe(mat(h, .9), 11, .075, .09, .013) for h in hb for _ in range(3)]
    FL = [touffe(mat(h, .7), 6, .06, .12, .024) for h in [["#f3ead0", "#e6b83e", "#d98aa0"], ["#d8583c", "#f0e6c8", "#7f86c4"], ["#c65a32", "#8a4a2c", "#d99a3a"], ["#ffffff"] * 3][se]]
    st2 = [mat(h, .9, bump=.4, snow=.6 if se == 3 else 0) for h in ("#9b9284", "#7d766d")]
    PI = []
    for i in range(6):
        o2 = blob((0, 0, -60), (1, .8, .7), st2[i & 1], i, .3, 1.4, 2); PI.append(o2.data)
    def pose(d, x, y, z, k):
        o2 = bpy.data.objects.new("h", d); o2.location = (x, y, z); o2.scale = (k, k, k); o2.rotation_euler = (0, 0, rn.random() * 6.28)
        bpy.context.collection.objects.link(o2)
    for i in range([17000, 17000, 15000, 4000][se]):
        x, y = rn.uniform(X0 + .09, X1 - .09), rn.uniform(Y0 + .06, 7.9)
        d = rdist(x, y)
        if d < .56: continue
        q = noise.noise(Vector((x * .9, y * .9, 4)))
        if q < -.15 and rn.random() < .8: continue
        z = height(x, y)
        if q > .12 and rn.random() < [.3, .16, .1, 0][se]: pose(rn.choice(FL) if rn.random() < .25 else FL[int((q * 9) % 3)], x, y, z, rn.uniform(.6, 1.1))
        else: pose(rn.choice(T), x, y, z, rn.uniform(.6, 1.25))
    for i in range(420):
        x, y = rn.uniform(X0 + .1, X1 - .1), rn.uniform(Y0 + .1, 8.6)
        d = rdist(x, y)
        near = .44 < d < .66
        if d < .44 or (not near and rn.random() < (.75 if y < 6.6 else .25)): continue
        pose(rn.choice(PI), x, y, height(x, y), rn.uniform(.03, .09) * (1 if y < 6.6 else 1.6))
# ------------------------------------------------ riviere
wm = mat("#ffffff", emit=3) if mask else mat(["#5b9d9a", "#4c8f92", "#4f8083", "#93b4c6"][se], .12 if se < 3 else .45, ["#3c7f85", "#33747c", "#3a666e", "#b7cfdd"][se], 2.2, .25, 7)
vv, ff = [], []
RC2 = [p for p in RC if p[1] < 8.75]
for i, (x, y) in enumerate(RC2):
    a0, b0 = RC2[max(0, i - 1)], RC2[min(len(RC2) - 1, i + 1)]
    t = Vector((b0[0] - a0[0], b0[1] - a0[1])).normalized()
    w = .43 + .16 * noise.noise(Vector((y * .9, 0, 0)))
    y = max(y, Y0 + .002)
    z = rz(y)
    vv += [(x - t.y * w, max(Y0 + .002, y + t.x * w), z), (x + t.y * w, max(Y0 + .002, y - t.x * w), z)]
    if i:
        k = i * 2
        ff.append((k - 2, k - 1, k + 1, k))
mesh(vv, ff, wm)
# chute dans la coupe
x, y = RC[-1]
yy = Y0 - .05
cw = .46
xs = [p for p in RC if p[1] > Y0][-1][0]
mesh([(xs - cw, yy, -.12), (xs + cw, yy, -.12), (xs + cw * .8, yy, BOT), (xs - cw * .8, yy, BOT)], [(0, 1, 2, 3)], wm)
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
            sx, sy = screen(tx, ty, height(tx, ty, False) if c != RIV[r] else rz(ty))
            J.append([round(sx, 3), round(sy, 3)])
    fr = [screen(0, Y0, -.28 + (BOT + .28) * (k + .5) / 7)[1] for k in range(7)]
    json.dump(dict(W=W, H=H, tiles=J, strates=[round(q, 3) for q in fr], haut=round((-.28 - BOT) / 7 * C58, 3), riv=[[round(q, 3) for q in screen(x, y, rz(y))] for x, y in RC2[::5]]), open(OUT + "/geo.json", "w"))
render("%s/sol_%s.png" % (OUT, WHAT))
