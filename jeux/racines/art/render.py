"""Racines - maquette de ville : modeles et rendus.
Usage : blender -b -P art/render.py -- <dossier> [nom ...]
Meme camera que le jeu : orthographique, 58 degres au-dessus du sol, ville tournee de 26 degres.
Chaque objet est rendu deux fois : l'image, puis son ombre portee seule (nom_o.png, demi-resolution)."""
import bpy, sys, math, random
from mathutils import Vector, Matrix, noise
A = sys.argv[sys.argv.index("--") + 1:]
OUT, NAMES = A[0], A[1:]
PX, PITCH, YAW = 84, 58, 26
R = random.Random(1)
U = R.uniform
MATS = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = 48; s.cycles.use_denoising = True
    s.cycles.max_bounces = 4; s.cycles.transparent_max_bounces = 4
    s.render.film_transparent = True; s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"; s.view_settings.exposure = -0.32
    s.render.threads_mode = "FIXED"; s.render.threads = 1
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.76, 1.0, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.62
    l = bpy.data.lights.new("s", "SUN"); l.color, l.energy, l.angle = (1.0, 0.90, 0.72), 4.3, 0.06
    o = bpy.data.objects.new("s", l); o.rotation_euler = Vector((.52, -.36, .78)).to_track_quat("Z", "Y").to_euler()   # vient de la droite, devant : les facades sont au soleil
    bpy.context.collection.objects.link(o)
    root = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(root)
    return root

def camera(w, h, cy=0.0, px=PX):
    """cadre w x h en unites ecran, centre sur le pied de l'objet decale de cy vers le haut"""
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); c.clip_end = 200
    o = bpy.data.objects.new("c", c); t = math.radians(PITCH)
    up = Vector((0, math.sin(t), math.cos(t))); o.location = up * cy + Vector((0, -math.cos(t), math.sin(t))) * 60
    o.rotation_euler = (math.radians(90 - PITCH), 0, 0); bpy.context.collection.objects.link(o); s.camera = o
    s.render.resolution_x, s.render.resolution_y = round(w * px), round(h * px)

def mat(n, col, rough=.8, emit=0, col2=None, ns=3, bump=0, bs=14, metal=0, trans=0):
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; MATS[n] = m
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emit
    tc = nt.nodes.new("ShaderNodeTexCoord")
    if col2:
        t = nt.nodes.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = ns; t.inputs["Detail"].default_value = 6
        r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .36, .64
        r.color_ramp.elements[0].color = (*col, 1); r.color_ramp.elements[1].color = (*col2, 1)
        nt.links.new(tc.outputs["Object"], t.inputs["Vector"]); nt.links.new(t.outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    if bump:
        t = nt.nodes.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = bs; t.inputs["Detail"].default_value = 6
        p = nt.nodes.new("ShaderNodeBump"); p.inputs["Strength"].default_value = bump; p.inputs["Distance"].default_value = .05
        nt.links.new(tc.outputs["Object"], t.inputs["Vector"]); nt.links.new(t.outputs["Fac"], p.inputs["Height"]); nt.links.new(p.outputs["Normal"], b.inputs["Normal"])
    if trans: b.inputs["Subsurface Weight"].default_value = trans; b.inputs["Subsurface Radius"].default_value = (.03, .06, .01)
    return m

PAR = [None]
def obj(me, m, smooth=False):
    o = bpy.data.objects.new("o", me); bpy.context.collection.objects.link(o); o.parent = PAR[0]
    for k in (m if isinstance(m, (list, tuple)) else [m]): me.materials.append(k)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o
def mesh(v, f, m, smooth=False, mi=None):
    me = bpy.data.meshes.new("m"); me.from_pydata(v, [], f); me.update()
    if mi:
        for p, i in zip(me.polygons, mi): p.material_index = i
    return obj(me, m, smooth)
def box(x, y, z, a, b, c, m, bev=.015, rz=0, rx=0, ry=0):
    """centre x,y ; base z ; dimensions a,b,c"""
    v = [(i * a / 2, j * b / 2, k * c) for k in (0, 1) for j in (-1, 1) for i in (-1, 1)]
    o = mesh(v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], m)
    o.location = (x, y, z); o.rotation_euler = (rx, ry, rz)
    if bev: d = o.modifiers.new("b", "BEVEL"); d.width = bev; d.segments = 2
    return o
def cyl(x, y, z, r, h, m, r2=None, n=20, rx=0, ry=0, rz=0, cap=True):
    r2 = r if r2 is None else r2
    v = [(r * math.cos(i / n * 6.2832), r * math.sin(i / n * 6.2832), 0) for i in range(n)] + [(r2 * math.cos(i / n * 6.2832), r2 * math.sin(i / n * 6.2832), h) for i in range(n)]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if cap: f += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    o = mesh(v, f, m); o.location = (x, y, z); o.rotation_euler = (rx, ry, rz)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def ball(x, y, z, a, b, c, m, dis=0, seed=0, fr=2.0, sub=3):
    import bmesh
    me = bpy.data.meshes.new("b"); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        k = 1 + (dis * noise.noise(v.co * fr + Vector((seed * 7.1, seed, 0))) if dis else 0); v.co = Vector((v.co.x * a * k, v.co.y * b * k, v.co.z * c * k))
    bm.to_mesh(me); bm.free(); o = obj(me, m, True); o.location = (x, y, z); return o
def tube(pts, rad, m, n=8):
    """tube le long de points ; rad(t) -> rayon"""
    P = [Vector(p) for p in pts]; v, f = [], []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = d.cross(Vector((.31, .22, 1))).normalized(); b = d.cross(a); r = rad(i / (len(P) - 1))
        v += [p + (a * math.cos(k / n * 6.2832) + b * math.sin(k / n * 6.2832)) * r for k in range(n)]
    for i in range(len(P) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    return mesh(v, f, m, True)

# ------------------------------------------------------------ feuillage
LEAF = {"a": ((.10, .34, .05), (.24, .56, .08)), "b": ((.05, .24, .06), (.13, .42, .09)), "c": ((.22, .46, .05), (.45, .70, .10)), "s": ((.20, .50, .34), (.50, .80, .56))}
def leafm(k):
    a, b = LEAF[k]; return [mat("l%s%d" % (k, i), tuple(x + (y - x) * i / 2 for x, y in zip(a, b)), .75, trans=.0) for i in range(3)]
def leaves(centers, m, size=.05, seed=0):
    """nuage de petites feuilles : centers = [(pos, normale, dispersion)]"""
    v, f, mi = [], [], []
    for p, nr, sp in centers:
        p = Vector(p) + Vector((R.gauss(0, sp), R.gauss(0, sp), R.gauss(0, sp))); nr = (Vector(nr) + Vector((U(-.7, .7), U(-.7, .7), U(-.4, .7)))).normalized()
        a = nr.cross(Vector((U(-1, 1), U(-1, 1), U(-1, 1)))).normalized(); b = nr.cross(a); s = size * U(.6, 1.35); i = len(v)
        v += [p - a * s, p + b * s * .55, p + a * s, p - b * s * .55]; f.append((i, i + 1, i + 2, i + 3)); mi.append(R.randrange(3))
    return mesh(v, f, m, False, mi)
def canopy(x, y, z, r, k="a", n=900, flat=.8, size=.055, core=True):
    m = leafm(k)
    if core: ball(x, y, z, r * .86, r * .86, r * flat * .86, m[0], .35, R.random() * 9, 2.4)
    c = []
    for _ in range(n):
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1) + .25)).normalized(); q = r * (.86 + .16 * noise.noise(d * 2.6 + Vector((x * 9, y * 9, z)))) * U(.86, 1.08)
        c.append(((x + d.x * q, y + d.y * q, z + d.z * q * flat), d, .01))
    leaves(c, m, size)
def dots(pts, col, n="f", r=.022, emit=0):
    m = mat(n, col, .6, emit)
    for p in pts: ball(p[0], p[1], p[2], r, r, r, m, sub=1)
def bush(x, y, z, r, k="a"): canopy(x, y, z + r * .5, r, k, int(380 * (r / .25) ** 1.4) + 60, .75, .045)
def tree(x, y, z, h, r, k="a", tr=.05):
    bk = mat("bark", (.20, .12, .07), .9, col2=(.32, .21, .13), ns=9, bump=.5)
    tube([(x, y, z), (x + U(-.03, .03), y, z + h * .5), (x + U(-.05, .05), y + U(-.04, .04), z + h)], lambda t: tr * (1.25 - .6 * t), bk)
    canopy(x, y, z + h, r, k, int(800 * (r / .4) ** 1.6)); canopy(x + r * .5, y - r * .3, z + h * .86, r * .62, k, 300); canopy(x - r * .5, y + r * .1, z + h * .9, r * .6, k, 300)
def ivy(o, n, k="a", seed=0, size=.05, zmax=9, wall=1):
    """lierre et mousse sur un objet : par taches, plus dense en haut et au pied"""
    me = o.data; mw = o.matrix_basis.copy() if o.matrix_basis else Matrix(); mw = Matrix.LocRotScale(o.location, o.rotation_euler, o.scale); T = []; tot = 0
    for p in me.polygons:
        nr = (mw.to_3x3() @ p.normal).normalized()
        if nr.z < -.3: continue
        tot += p.area * (1.0 if nr.z > .4 else .8 * wall); T.append((tot, p, nr))
    c = []
    for _ in range(n * 6):
        if len(c) >= n or not T: break
        t = R.random() * tot; q = next(e for e in T if e[0] >= t); vs = [mw @ me.vertices[i].co for i in q[1].vertices]; i = R.randrange(1, len(vs) - 1) if len(vs) > 3 else 1
        a, b = R.random(), R.random(); (a, b) = (a, b) if a + b < 1 else (1 - a, 1 - b); p = vs[0] + (vs[i] - vs[0]) * a + (vs[i + 1] - vs[0]) * b
        if p.z > zmax: continue
        g = noise.noise(p * 2.3 + Vector((seed * 3.3, 0, seed))) + (.18 if q[2].z > .4 else 0) + (.25 if p.z < .2 else 0)
        if g < .02: continue
        c.append((p + q[2] * .012, q[2] * .8 + Vector((0, 0, .3)), .012))
    leaves(c, leafm(k), size)

# ------------------------------------------------------------ batiments
WIN = lambda g: mat("win", (.10, .13, .17) if not g else (.10, .20, .20), .25)
def windows(x, y, z, a, b, floors, nx, ny, g, fh=.3, w=.1, h=.17, lit=False):
    """fenetres sur les quatre faces d'un bloc a x b"""
    fr = mat("frame", (.80, .77, .70), .7); wm = WIN(g); lm = mat("lit", (1, .72, .30), .5, 1.6)
    for f in range(floors):
        zz = z + .1 + f * fh
        for i in range(nx):
            u = x - a / 2 + a * (i + .5) / nx
            for s in (-1, 1): box(u, y + s * b / 2, zz - .012, w + .03, .02, h + .025, fr, 0); box(u, y + s * (b / 2 + .004), zz, w, .02, h, lm if lit and R.random() < .3 else wm, 0)
        for i in range(ny):
            u = y - b / 2 + b * (i + .5) / ny
            for s in (-1, 1): box(x + s * a / 2, u, zz - .012, .02, w + .03, h + .025, fr, 0); box(x + s * (a / 2 + .004), u, zz, .02, w, h, wm, 0)
def wallm(n, c, g):
    k = 1.0 if g else .93; gr = sum(c) / 3; t = .78 if not g else 1.0
    c = tuple((gr + (v - gr) * t) * k for v in c); return mat("w" + n, c, .9, col2=tuple(v * .80 for v in c), ns=4, bump=.35, bs=22)
def roofm(n, c, g):
    gr = sum(c) / 3; t = .7 if not g else 1; c = tuple(gr + (v - gr) * t for v in c); return mat("r" + n, c, .85, col2=tuple(v * .72 for v in c), ns=7, bump=.5, bs=30)
def gable(x, y, z, a, b, h, m, ov=.06):
    a += ov; b += ov * 2; v = [(-a / 2, -b / 2, 0), (a / 2, -b / 2, 0), (a / 2, b / 2, 0), (-a / 2, b / 2, 0), (-a / 2, 0, h), (a / 2, 0, h)]
    o = mesh(v, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)], m); o.location = (x, y, z); return o
def hip(x, y, z, a, b, h, m, k=.5, ov=.06):
    a += ov; b += ov; p, q = a * k / 2, b * k / 2; v = [(-a / 2, -b / 2, 0), (a / 2, -b / 2, 0), (a / 2, b / 2, 0), (-a / 2, b / 2, 0), (-p, -q, h), (p, -q, h), (p, q, h), (-p, q, h)]
    o = mesh(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (0, 3, 2, 1)], m); o.location = (x, y, z); return o
def slab(a, b): box(0, 0, 0, a + .08, b + .08, .03, mat("dalle", (.56, .54, .50), .95, col2=(.46, .45, .42), ns=5), .01)

def foot(g, a, b, n=9):
    if not g: return
    for i in range(n):
        s = i % 4; t = U(-.5, .5); x, y = ((t * a, -b / 2 - .04) if s == 0 else (a / 2 + .04, t * b) if s == 1 else (t * a, b / 2 + .02) if s == 2 else (-a / 2 - .04, t * b)); bush(x, y, 0, U(.09, .17), R.choice("abc"))
def flo(n, a, b, z, cols=((1, .35, .45), (1, .8, .15), (.95, .93, 1), (.62, .35, .95))):
    for i in range(n): dots([(U(-a, a) / 2, U(-b, b) / 2, z + U(0, .04))], R.choice(cols), "fl%d" % (i % 4), U(.02, .034))

def mais0(g):
    camera(2.3, 2.3, .35); a, b = 1.0, .92; slab(a, b); w = box(0, 0, 0, a - .06, b - .06, .52, wallm("a", (.86, .70, .48), g)); windows(0, 0, .0, a - .06, b - .06, 1, 3, 2, g, h=.2)
    r = gable(0, 0, .52, a, b, .36, roofm("t", (.72, .30, .18), g)); c = box(.26, .2, .62, .13, .13, .34, wallm("br", (.62, .30, .22), g)); box(-.02, -b / 2 + .02, 0, .15, .05, .27, mat("door", (.20, .30, .38), .6))
    if g: ivy(w, 800, "a", 1); ivy(r, 1500, "c", 2); foot(1, a, b); flo(16, .9, .8, .74); tree(-.32, .1, .6, .24, .22, "a", .03)
def mais1(g):
    camera(2.3, 2.3, .3); a = 1.0; slab(a, a); w = box(0, 0, 0, a - .04, a - .08, .58, wallm("b", (.62, .72, .74), g)); box(0, 0, .58, a, a - .03, .05, mat("cor", (.82, .80, .74), .8)); t = box(0, 0, .60, a - .12, a - .16, .035, roofm("g", (.50, .50, .52), g), 0)
    windows(0, 0, .0, a - .04, a - .08, 1, 2, 2, g, w=.26, h=.26); [box(-.42 + i * .14, -.54, .40, .14, .20, .025, mat("aw%d" % (i % 2), ((.80, .22, .20), (.92, .88, .80))[i % 2], .8), 0, 0, .5) for i in range(7)]
    box(.22, .16, .62, .26, .22, .16, mat("ac", (.70, .70, .68), .6)); cyl(.22, .16, .78, .08, .02, mat("fan", (.25, .26, .28), .5)); cyl(-.3, .25, .62, .025, .4, mat("ant", (.4, .4, .42), .5))
    if g: ivy(w, 700, "b", 3); ivy(t, 1300, "c", 5); foot(1, a, a); tree(-.2, -.05, .6, .34, .27, "c", .035); bush(.28, -.2, .6, .16); flo(20, .85, .8, .68)
def mais2(g):
    camera(2.3, 2.3, .35); a = 1.0; slab(a, a); w = box(0, 0, 0, a - .08, a - .08, .66, wallm("c", (.84, .78, .70), g)); windows(0, 0, 0, a - .08, a - .08, 2, 3, 3, g, h=.16)
    r = hip(0, 0, .66, a, a, .34, roofm("s", (.34, .40, .50), g), .34); [box(x, -.33, .72, .15, .16, .18, wallm("c", (.84, .78, .70), g)) for x in (-.2, .2)]; [box(x, -.415, .76, .09, .02, .11, WIN(g), 0) for x in (-.2, .2)]; box(-.3, .22, .8, .12, .16, .3, wallm("br", (.62, .30, .22), g))
    if g: ivy(w, 900, "a", 7); ivy(r, 1400, "a", 9); foot(1, a, a); flo(14, .7, .7, .92); bush(0, .1, .95, .2, "c")
def imm0(g, rot=0):
    camera(3.1, 3.0, .45); PAR[0].rotation_euler[2] += math.radians(90) if rot else 0
    a, b = 1.9, 1.0; slab(a, b); w = box(0, 0, 0, a - .06, b - .06, 1.0, wallm("h", (.90, .83, .68), g)); windows(0, 0, .02, a - .06, b - .06, 3, 7, 3, g, .32, .09, .19)
    [box(0, 0, .31 + i * .32, a - .02, b - .02, .025, mat("cor", (.82, .80, .74), .8), .005) for i in range(3)]; r = hip(0, 0, 1.0, a - .06, b - .06, .24, roofm("z", (.42, .48, .56), g), .82, .02)
    for i in range(5):
        for s in (-1, 1): box(-.68 + i * .34, s * .44, 1.02, .13, .08, .15, wallm("h", (.90, .83, .68), g), .01)
    [box(x, 0, 1.2, .1, .34, .2, wallm("br", (.62, .30, .22), g)) for x in (-.6, .15, .7)]
    if g: ivy(w, 1900, "a", 4); ivy(r, 2200, "c", 6); foot(1, a, b, 14); tree(-.3, 0, 1.2, .3, .3, "a", .04); tree(.45, .05, 1.2, .22, .2, "c", .03); flo(26, 1.6, .7, 1.27)
def atel(g, rot=0):
    camera(3.1, 3.0, .3); PAR[0].rotation_euler[2] += math.radians(90) if rot else 0
    a, b = 1.9, 1.0; slab(a, b); w = box(0, 0, 0, a - .06, b - .06, .5, wallm("k", (.70, .42, .32), g)); windows(0, 0, .02, a - .06, b - .06, 1, 6, 2, g, w=.16, h=.24); gl = mat("glass", (.42, .58, .66), .15); rm = roofm("k", (.46, .44, .43), g); S = []
    for i in range(4):
        x = -.69 + i * .46; o = mesh([(-.23, -.49, 0), (.23, -.49, 0), (-.23, -.49, .28), (-.23, .49, 0), (.23, .49, 0), (-.23, .49, .28)], [(0, 1, 2), (3, 5, 4), (1, 4, 5, 2), (0, 2, 5, 3)], [rm, gl], False, [0, 0, 0, 1]); o.location = (x, 0, .5); S.append(o)
    cyl(.75, .34, .4, .07, .85, wallm("br", (.62, .30, .22), g), .05)
    if g: ivy(w, 1300, "b", 2); [ivy(o, 520, "ca"[i % 2], i) for i, o in enumerate(S)]; foot(1, a, b, 14); tree(-.55, .1, .6, .3, .28); flo(26, 1.7, .8, .72)
def imm1(g):
    camera(3.7, 3.7, .45); a = 1.9; slab(a, a); W = []; wm = wallm("p", (.80, .62, .52), g); rm = roofm("t2", (.62, .32, .22), g)
    for x, y, p, q, h in ((0, .62, 1.86, .6, 1.05), (-.63, -.31, .6, 1.26, .95), (.63, -.31, .6, 1.26, .85)):
        W.append(box(x, y, 0, p, q, h, wm)); windows(x, y, .02, p, q, 3, 6 if p > 1 else 2, 2 if p > 1 else 4, g, .3, .09, .17); W.append(hip(x, y, h, p, q, .22, rm, .55))
    box(0, -.3, .03, .6, 1.2, .02, mat("cour", (.52, .50, .46), .9)); [box(x, y, 1.2, .1, .22, .22, wallm("br", (.62, .30, .22), g)) for x, y in ((-.4, .62), (.5, .62), (-.63, -.4))]
    if g: [ivy(o, 1300 if i % 2 == 0 else 1100, "abc"[i % 3], i) for i, o in enumerate(W)]; tree(0, -.4, 0, .75, .36); foot(1, a, a, 16); tree(-.63, -.5, 1.1, .2, .22, "c", .03); flo(30, 1.7, 1.6, 1.16)
    else: tube([(0, -.4, 0), (.02, -.4, .3), (-.05, -.38, .55)], lambda t: .03 * (1.2 - t), mat("dry", (.35, .30, .25), .9))
def hang(g):
    camera(3.5, 3.3, .25); a, b = 1.9, 1.84; slab(a, b); w = box(0, 0, 0, a - .06, b - .06, .42, wallm("m", (.60, .66, .66), g)); n = 14; v, f = [], []
    for i in range(n + 1):
        t = math.pi * i / n; y, z = -math.cos(t) * .92, math.sin(t) * .42
        v += [(-.94, y, z), (.94, y, z)]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)] + [tuple(range(0, 2 * n + 2, 2)), tuple(range(1, 2 * n + 2, 2))[::-1]]; r = mesh(v, f, roofm("w", (.62, .55, .46), g)); r.location = (0, 0, .42)
    [box(x, 0, .80, .05, .5, .05, mat("rib", (.40, .42, .44), .5)) for x in (-.6, 0, .6)]; box(-.3, -b / 2 + .02, 0, .7, .04, .36, mat("gate", (.30, .38, .42), .6)); [cyl(x, .3, .74, .08, .16, mat("ac", (.70, .70, .68), .6)) for x in (-.3, .3)]
    if g: ivy(w, 1500, "a", 2); ivy(r, 4200, "c", 3); foot(1, a, b, 18); tree(.4, -.2, .7, .34, .34); tree(-.5, .2, .76, .24, .24, "b", .03); flo(40, 1.7, 1.2, .82)
def tour0(g):
    camera(2.3, 3.4, .75); a = .98; slab(a, a); w = box(0, 0, 0, a - .12, a - .12, 1.9, wallm("t0", (.80, .80, .80), g)); windows(0, 0, .05, a - .12, a - .12, 6, 4, 4, g, .3, .13, .16)
    [box(0, 0, .3 * i + .04, a - .06, a - .06, .03, mat("balc", (.88, .62, .40) if g else (.72, .64, .58), .8), .004) for i in range(1, 7)]; t = box(0, 0, 1.9, a - .04, a - .04, .06, mat("cor", (.82, .80, .74), .8)); box(.15, .15, 1.96, .3, .3, .16, wallm("t0", (.80, .80, .80), g))
    if g: ivy(w, 3000, "a", 8); ivy(t, 900, "c", 1); foot(1, a, a, 12); tree(-.15, -.15, 1.96, .28, .26); flo(12, .7, .7, 2.0); [bush(U(-.42, .42), -.44, .3 * i + .06, .08, "c") for i in range(1, 7)]
def tour1(g):
    camera(3.7, 4.0, .75); a = 1.9; slab(a, a); W = []
    for x, y, p, q, h, nx, ny in ((-.05, .52, 1.7, .66, 1.9, 8, 3), (.42, -.5, .84, .7, 1.25, 4, 3)):
        W.append(box(x, y, 0, p, q, h, wallm("t1", (.72, .76, .80), g))); windows(x, y, .05, p, q, int(h / .3), nx, ny, g, .3, .12, .16); W.append(box(x, y, h, p + .04, q + .04, .05, mat("cor", (.82, .80, .74), .8)))
        [box(x, y, .3 * i + .04, p + .04, q + .04, .025, mat("balc2", (.42, .62, .66), .8), .004) for i in range(1, int(h / .3) + 1)]
    box(-.5, .52, 1.95, .34, .34, .18, wallm("t1", (.72, .76, .80), g)); box(-.5, -.5, .03, .8, .7, .02, mat("cour", (.52, .50, .46), .9))
    if g: ivy(W[0], 4200, "a", 8); ivy(W[1], 1300, "c", 1); ivy(W[2], 2200, "b", 5); ivy(W[3], 800, "c", 4); foot(1, a, a, 16); tree(-.5, -.5, 0, .6, .36); tree(.2, .5, 1.95, .28, .28); tree(.45, -.5, 1.3, .24, .24, "c"); flo(26, 1.6, .5, 1.98)
def cuve(g):
    camera(2.3, 2.6, .4); slab(1.0, 1.0); w = cyl(0, 0, 0, .44, .85, wallm("cv", (.78, .74, .66), g), n=36); t = cyl(0, 0, .85, .46, .14, roofm("cv", (.60, .34, .24), g), .1, 36); [cyl(0, 0, z, .452, .03, mat("rib", (.40, .42, .44), .5), n=36) for z in (.25, .55, .82)]; [box(.0, -.47, .06 + i * .08, .14, .02, .015, mat("rib", (.4, .42, .44), .5), 0) for i in range(11)]
    if g: ivy(w, 1700, "a", 2); ivy(t, 900, "c", 3); foot(1, 1, 1, 12); flo(16, .6, .6, .95); bush(0, 0, .95, .2)
def cuve2(g):
    camera(3.6, 3.5, .4); slab(1.9, 1.9)
    for i, (x, y, r, h) in enumerate(((-.45, .42, .46, 1.05), (.5, .5, .38, .8), (.35, -.45, .5, .62), (-.55, -.5, .3, .9))): w = cyl(x, y, 0, r, h, wallm("cv" + str(i % 2), ((.78, .74, .66), (.66, .72, .74))[i % 2], g), n=36); t = cyl(x, y, h, r + .02, .1, roofm("cv", (.60, .34, .24), g), .08, 36); g and (ivy(w, 1100, "ab"[i % 2], i), ivy(t, 700, "c", i))
    pm = mat("pipe", (.80, .52, .18), .5); tube([(-.45, .42, .7), (0, .1, .75), (.35, -.4, .75)], lambda t: .05, pm); tube([(-.55, -.5, .5), (-.1, -.55, .45), (.35, -.45, .4)], lambda t: .045, pm); tube([(.5, .5, .5), (.75, .1, .4), (.5, -.3, .4)], lambda t: .04, pm)
    if g: foot(1, 1.9, 1.9, 16); tree(-.05, -.02, 0, .8, .32); flo(30, 1.7, 1.7, .7)
def ruine(big, seed):
    R.seed(seed); a = 1.9 if big else 1.0; camera(a * 1.9 + .3, a * 1.6 + .6, .22); box(0, 0, 0, a, a, .03, mat("sol", (.20, .15, .09), .95, col2=(.13, .26, .06), ns=4)); wm = wallm("h", (.88, .80, .66), 1)
    for i in range(5 if big else 3):
        s = [(-a / 2 + .05, U(-.3, .3) * a, .07, a * U(.2, .4)), (U(-.3, .3) * a, a / 2 - .05, a * U(.2, .45), .07), (a / 2 - .05, U(-.1, .4) * a, .07, a * U(.15, .3))][i % 3]; o = box(s[0], s[1], 0, s[2], s[3], U(.2, .55), wm, .02); ivy(o, 500, "a", i)
    for i in range(16 if big else 8): box(U(-.4, .4) * a, U(-.4, .4) * a, 0, U(.06, .2), U(.06, .16), U(.05, .12), wm if i % 3 else mat("brk", (.62, .30, .22), .9), .01, U(0, 3), U(-.3, .3), U(-.3, .3))
    for i in range(18 if big else 8): bush(U(-.45, .45) * a, U(-.45, .45) * a, 0, U(.1, .2), R.choice("abc"))
    if big: tree(-.35, .3, 0, .8, .42); tree(.45, .35, 0, .55, .32, "c")
    flo(46 if big else 20, a * .9, a * .9, .1)

# ------------------------------------------------------------ moteurs (coeurs de beton)
def coeur(g):
    camera(3.7, 3.9, .55); OR = mat("or", (.95, .42, .06) if not g else (.70, .34, .12), .5, col2=(.78, .32, .05), ns=5); DK = mat("dk", (.12, .13, .15), .5, metal=.4); GY = mat("gy", (.50, .52, .54), .5, metal=.3); YL = mat("yl", (.98, .78, .10), .6)
    box(0, 0, 0, 1.9, 1.9, .08, mat("dalle2", (.40, .40, .40), .9, col2=(.32, .32, .32)), .02); [box(-.82 + i * .235, s * .9, .08, .12, .1, .012, YL if i % 2 else DK, 0) for i in range(8) for s in (-1, 1)]
    W = [box(-.15, .1, .08, 1.2, 1.1, .62, OR, .05)]; W.append(box(-.15, .1, .70, 1.0, .9, .1, DK, .03)); [box(-.76, -.32 + i * .16, .2, .04, .09, .36, DK, 0) for i in range(6)]; [box(-.5 + i * .2, -.47, .2, .11, .04, .36, DK, 0) for i in range(5)]
    cyl(-.15, .1, .8, .36, .16, GY, n=32); cyl(-.15, .1, .93, .26, .08, mat("coeur", (1, .10, .04) if not g else (.22, .16, .12), .3, 5 if not g else 0), n=32)
    [cyl(x, y, .7, .1, h, GY, .085) for x, y, h in ((.32, .5, .75), (.10, .54, .55))]; [cyl(x, y, .7 + h - .05, .115, .05, YL) for x, y, h in ((.32, .5, .75), (.10, .54, .55))]
    W.append(box(.72, -.55, .08, .4, .5, .42, GY, .03)); tube([(.72, -.4, .3), (.72, 0, .34), (.4, 0, .4)], lambda t: .06, YL); [cyl(.7, .15 + i * .3, .08, .13, .36, mat("br2", (.20, .36, .46), .5)) for i in range(3)]
    # bras de grue
    tl = .32 if g else 0; box(.72, .72, 0, .16, .16, 1.0, YL, .01); [box(.72, .72, .15 + i * .2, .19, .19, .025, DK, 0) for i in range(4)]; box(.38, .72, 1.0 - tl * .6, 1.1, .12, .1, YL, .01, 0, 0, tl); 
    if g: [ivy(o, 1900, "abc"[i % 3], i) for i, o in enumerate(W)]; foot(1, 1.9, 1.9, 18); tree(-.2, .1, .8, .62, .52, "a", .08); tree(.6, -.5, .45, .3, .28, "c"); [tube([(-.2, .1, 1.0), (-.2 + .5 * math.cos(q), .1 + .5 * math.sin(q), .9), (-.2 + .72 * math.cos(q), .1 + .72 * math.sin(q), .45), (-.2 + .8 * math.cos(q), .1 + .8 * math.sin(q), 0)], lambda t: .06 * (1.1 - .6 * t), mat("bark", (.20, .12, .07), .9, col2=(.32, .21, .13), ns=9)) for q in (.3, 1.6, 2.9, 4.0, 5.1)]; flo(60, 1.7, 1.7, .9); flo(30, 1.8, 1.8, .12)
def centrale(g):
    camera(5.0, 5.4, .95); CC = wallm("cc", (.76, .75, .73), g); DK = mat("dk", (.12, .13, .15), .5, metal=.4); RD = mat("rd", (.86, .20, .12), .6); YL = mat("yl", (.98, .78, .10), .6)
    box(0, 0, 0, 2.7, 2.7, .08, mat("dalle2", (.40, .40, .40), .9, col2=(.32, .32, .32)), .02); W = []
    for x, y, s in ((-.62, .55, 1.0), (.68, .72, .86)):
        n, v, f = 40, [], []; H = 13
        for j in range(H + 1):
            t = j / H; r = (.62 - .27 * math.sin(min(1, t * 1.25) * 1.57) + .06 * max(0, t - .8) * 5) * s
            v += [(r * math.cos(i / n * 6.2832), r * math.sin(i / n * 6.2832), t * 1.9 * s) for i in range(n)]
        f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(H) for i in range(n)]; o = mesh(v, f, CC, True); o.location = (x, y, .08); W.append(o); so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .05
        cyl(x, y, 1.45 * s, .30 * s, .02, DK, n=32)
    W.append(box(-.1, -.65, .08, 1.7, .9, .6, wallm("cd", (.62, .66, .70), g), .04)); W.append(cyl(-.45, -.65, .68, .38, .3, CC, .30, 32)); ball(-.45, -.65, .96, .30, .30, .2, CC); [box(-.1 + i * .22, -1.11, .2, .12, .03, .36, mat("alarm", (1, .12, .05), .4, 4) if not g and i % 2 else DK, 0) for i in range(-3, 4)]
    cyl(.55, -.7, .6, .14, 1.0, CC, .11); [cyl(.55, -.7, .9 + i * .24, .142 - .01 * i, .1, RD) for i in range(3)]; box(1.02, -.6, .08, .4, .7, .4, YL, .02); [tube([(.4, -.3, .3), (.2, 0, .5), (x, .3, .4)], lambda t: .06, YL) for x in (-.3, .5)]
    if g: [ivy(o, 4500 if i < 2 else 2200, "acb"[i % 3], i) for i, o in enumerate(W)]; foot(1, 2.7, 2.7, 30); tree(-.62, .55, 1.6, .55, .62, "a", .1); tree(.68, .72, 1.35, .45, .45, "c", .08); tree(.2, -.6, .68, .4, .36); tree(-1.1, -.9, 0, .6, .35, "b"); flo(90, 2.6, 2.6, .1); flo(30, 1.5, .8, .75)

# ------------------------------------------------------------ arbre-mere : cinq ages
def mere(k):
    r = (.62, .78, .95, 1.1, 1.22)[k]; h = (.62, .8, 1.0, 1.18, 1.3)[k]; camera(r * 3.4 + .6, r * 2.6 + h + 1.0, h * .42, 128); tr = .10 + .045 * k; bk = mat("bark", (.20, .12, .07), .9, col2=(.36, .24, .15), ns=7, bump=.7, bs=18)
    tube([(0, 0, 0), (.03, 0, h * .35), (-.03, 0, h * .7), (0, 0, h)], lambda t: tr * (1.5 - .8 * t), bk, 14)
    for i in range(6 + k): q = i / (6 + k) * 6.2832 + U(-.2, .2); L = (.42 + .11 * k) * U(.8, 1.2); tube([(math.cos(q) * tr * .4, math.sin(q) * tr * .4, h * .26), (math.cos(q) * tr * 1.5, math.sin(q) * tr * 1.5, .1), (math.cos(q + .2) * L * .7, math.sin(q + .2) * L * .7, .03), (math.cos(q + .1) * L * 1.2, math.sin(q + .1) * L * 1.2, -.02)], lambda t: tr * .62 * (1.05 - t), bk)
    for i in range(4 + k): q = i / (4 + k) * 6.2832 + .4; e = (math.cos(q) * r * .6, math.sin(q) * r * .6, h + .05); tube([(0, 0, h * .6), (e[0] * .5, e[1] * .5, h * .9), e], lambda t: tr * .5 * (1.1 - .8 * t), bk); canopy(*e, r * U(.5, .62), "abc"[i % 3], int(800 * r), .72)
    canopy(0, 0, h + r * .38, r * .66, "c", int(1300 * r), .75); canopy(-.1 * r, -.15 * r, h + r * .12, r * .74, "a", int(1300 * r), .6)
    def on(n, c, nm, rr, em=0):
        for _ in range(n): d = Vector((R.gauss(0, 1), R.gauss(0, 1) - .4, abs(R.gauss(0, 1)) + .1)).normalized(); dots([(d.x * r * .98, d.y * r * .98, h + .12 * r + d.z * r * .82)], c, nm, rr, em)
    if k >= 1: on(14 + 8 * k, (1, .80, .86), "fa", .03)
    if k >= 2: on(18 + 6 * k, (1, .45, .60), "fb", .034)
    if k >= 3: on(22, (1, .72, .16), "fc", .045, 1.5)
    if k >= 4:
        on(20, (1, .9, .55), "fd", .05, 3)
        for i in range(7): q = i / 7 * 6.2832; x, y = math.cos(q) * r * .85, math.sin(q) * r * .85; tube([(x, y, h), (x, y, h * .55)], lambda t: .008, bk, 4); ball(x, y, h * .5, .05, .05, .065, mat("lamp", (1, .75, .30), .4, 4), sub=2)

# ------------------------------------------------------------ especes, trois paliers
def ronce(k):
    camera(2.3, 2.1, .25); m = mat("cane", (.46, .06, .16), .6, col2=(.30, .05, .20), ns=6); n = (8, 11, 14)[k]; c = []; s = (.50, .60, .70)[k]; TH = mat("thorn", (.96, .74, .62), .5)
    for i in range(n):
        q = i / n * 6.2832 + U(-.25, .25); L = s * U(.8, 1.12); H = s * U(.75, 1.1); P = [(math.cos(q + t * .8) * L * t, math.sin(q + t * .8) * L * t, H * math.sin(t * 2.8) + .02) for t in [j / 9 for j in range(10)]]; tube(P, lambda t: .042 * (1.15 - .7 * t), m, 7)
        for j in range(1, 9):
            p = P[j]
            for w in (-1.1, 1.1): cyl(p[0], p[1], p[2], .018, .085, TH, .001, 5, w, U(-1.2, 1.2))
            if j % 2: c += [((p[0], p[1], p[2] + .02), (0, 0, 1), .03)] * (3 + k)
        if k or i % 2: dots([P[7], P[5]][:1 + (k > 0)], (.38, .02, .30) if k < 2 else (.95, .08, .30), "ber%d" % k, .05)
    leaves(c, leafm("b"), .05); bush(0, 0, 0, .13, "b")
    if k > 1: dots([(math.cos(i * 1.3) * .46, math.sin(i * 1.3) * .46, .5 + .12 * math.sin(i * 3)) for i in range(12)], (1, .55, .75), "rf", .05)
def saule(k):
    camera(2.6, 2.7, .5); h = (.62, .78, .9)[k]; r = (.38, .5, .6)[k]; bk = mat("bark2", (.30, .24, .16), .9, col2=(.44, .37, .26), ns=8, bump=.5); tube([(0, 0, 0), (.05, 0, h * .4), (-.04, 0, h * .75), (0, 0, h)], lambda t: (.07 + .012 * k) * (1.3 - .6 * t), bk); canopy(0, 0, h + .02, r * .74, "s", 700 + 200 * k, .62, .05); c = []
    for i in range((34, 46, 60)[k]):
        q = U(0, 6.2832); e = r * U(.55, 1.05); x, y = math.cos(q) * e, math.sin(q) * e; z0 = h + .1 * r; L = U(.55, .92) * h
        for j in range(20): t = j / 19; c.append(((x * (1 + .16 * t), y * (1 + .16 * t), z0 + .12 * math.sin(t * 3) - L * t), (x, y, .1), .014))
    leaves(c, leafm("s"), .042)
    if k: dots([(math.cos(i * 2.4) * r * (.5 + .05 * (i % 9)), math.sin(i * 2.4) * r * (.5 + .05 * (i % 9)), h * (.5 + .06 * (i % 8))) for i in range(12 * k)], (1, .95, .62) if k < 2 else (.60, .92, 1), "sf%d" % k, .03, 0 if k < 2 else 2)
def champi(k):
    camera(1.9, 1.9, .25); st = mat("stem", (.93, .87, .74), .7); cap = mat("cap", ((.90, .42, .20), (.92, .30, .20), (.88, .16, .30))[k], .45, col2=((.80, .30, .12), (.80, .20, .14), (.70, .08, .26))[k], ns=4); sp = mat("spot", (1, .96, .86), .5, .3 if k < 2 else 1.5)
    L = [(0, 0, .52, .32), (.32, -.12, .34, .2), (-.3, -.1, .30, .19), (-.08, -.36, .2, .14), (.2, .28, .4, .18), (-.34, .24, .24, .14), (.42, .16, .18, .1)][:(4, 6, 7)[k]]; f = (.8, .95, 1.1)[k]
    for x, y, h, r in L:
        x *= f; y *= f; h *= f; r *= f; tube([(x, y, 0), (x + .02, y, h * .6), (x, y, h)], lambda t: r * .24 * (1.25 - .4 * t), st, 12); o = ball(x, y, h - .02, r, r, r * .72, cap, sub=4)
        for v in o.data.vertices: v.co.z = max(v.co.z, -.03 + .02 * math.hypot(v.co.x, v.co.y))
        for i in range(8): q = i * 2.4; e = r * (.15 + .085 * i); z = h - .02 + r * .72 * math.sqrt(max(0, 1 - (e / r) ** 2)); ball(x + math.cos(q) * e, y + math.sin(q) * e, z, r * .12, r * .12, r * .06, sp, sub=2)
    [bush(math.cos(i * 1.3) * .42 * f, math.sin(i * 1.3) * .42 * f, 0, U(.07, .12), "c") for i in range(5)]

# ------------------------------------------------------------ machines (face a +x, quatre directions)
def wheel(x, y, r, w): cyl(x, y + w / 2, r, r, w, mat("tyre", (.05, .05, .06), .8), rx=math.pi / 2, n=18); cyl(x, y + w / 2 + .005, r, r * .5, w + .01, mat("hub", (.75, .72, .66), .5), rx=math.pi / 2, n=12)
def track(y): v = mat("tyre", (.05, .05, .06), .8); box(-.02, y, 0, .62, .15, .19, v, .07); [cyl(-.24 + i * .15, y + .085, .09, .055, .17, mat("hub", (.75, .72, .66), .5), rx=math.pi / 2, n=12) for i in range(4)]
def dozer(d):
    camera(1.7, 1.6, .15); PAR[0].rotation_euler[2] += math.radians(90 * d); Y = mat("Y", (1, .60, .03), .4, col2=(.90, .48, .02), ns=5); D = mat("D", (.10, .11, .13), .5); W = [box(-.05, 0, .16, .56, .32, .18, Y, .03)]; track(-.22); track(.22)
    W.append(box(-.14, 0, .34, .26, .28, .24, D, .03)); box(-.14, 0, .57, .31, .33, .035, Y, .01); box(.14, 0, .3, .24, .22, .1, Y, .02); cyl(.12, .06, .38, .025, .18, D); box(.38, 0, .02, .05, .66, .28, mat("bl", (.72, .72, .70), .35, metal=.6), .02, 0, 0, -.12); [box(.24, s * .22, .1, .3, .05, .05, Y, .01) for s in (-1, 1)]; ball(-.14, 0, .62, .035, .035, .035, mat("gy2", (1, .3, .05), .4, 3), sub=2); return W
def buche(d):
    camera(1.9, 1.7, .2); PAR[0].rotation_euler[2] += math.radians(90 * d); G = mat("RR", (.86, .17, .10), .4, col2=(.72, .12, .07), ns=5); D = mat("D", (.10, .11, .13), .5); M = mat("bl", (.78, .78, .76), .3, metal=.6); [wheel(x, s * .2, .13, .1) for x in (-.26, .02) for s in (-1, 1)]; W = [box(-.12, 0, .16, .52, .32, .2, G, .03)]
    W.append(box(-.06, .02, .36, .24, .26, .24, D, .03)); box(-.06, .02, .59, .28, .3, .03, G, .01); tube([(.08, -.08, .3), (.24, -.08, .52), (.42, -.04, .34)], lambda t: .04, G); cyl(.5, -.04, .24, .2, .025, M, n=26, rx=0); [box(.5 + .2 * math.cos(q), -.04 + .2 * math.sin(q), .238, .05, .03, .03, M, 0, q) for q in [i * .524 for i in range(12)]]; cyl(.5, -.04, .25, .05, .07, D); ball(-.06, .02, .64, .035, .035, .035, mat("gy2", (1, .3, .05), .4, 3), sub=2); return W
def toupie(d):
    camera(2.1, 1.9, .2); PAR[0].rotation_euler[2] += math.radians(90 * d); B = mat("BB", (.93, .93, .90), .4); O = mat("OO", (.95, .45, .06), .45); D = mat("D", (.10, .11, .13), .5); [wheel(x, s * .2, .12, .1) for x in (-.36, -.14, .32) for s in (-1, 1)]; box(-.05, 0, .14, .95, .28, .08, D, .02); W = [box(.33, 0, .2, .24, .34, .3, O, .04)]; box(.45, 0, .34, .02, .28, .12, mat("win", (.10, .13, .17), .25), 0)
    o = tube([(.16, 0, .42), (.06, 0, .46), (-.12, 0, .5), (-.32, 0, .56), (-.46, 0, .60)], lambda t: (.10, .19, .235, .18, .09)[round(t * 4)], B, 20); W.append(o); [tube([(x, .0, z), (x - .04, 0, z + .012)], lambda t: r, O, 20) for x, z, r in ((-.02, .475, .222), (-.24, .535, .215))]; tube([(-.46, 0, .52), (-.58, 0, .3), (-.62, 0, .2)], lambda t: .05, D); return W
def drone(d=0):
    camera(1.5, 1.3, 0); W = mat("BB", (.93, .93, .90), .4); D = mat("D", (.10, .11, .13), .5); b = ball(0, 0, 0, .2, .16, .1, W, sub=3); ball(.0, -.12, -.03, .06, .05, .05, mat("eye", (1, .12, .05), .3, 4), sub=2); cyl(0, 0, -.17, .08, .1, mat("tox", (.72, .92, .10), .4, .8))
    for i in range(4): q = i * 1.5708 + .785; x, y = .34 * math.cos(q), .34 * math.sin(q); tube([(0, 0, .02), (x, y, .05)], lambda t: .025, D, 6); cyl(x, y, .06, .15, .008, mat("rot", (.75, .80, .85), .3), n=24); cyl(x, y, .02, .035, .07, D)
    return [b]
def epave(f, k):
    W = f(0 if k != 1 else 3); [ivy(o, 900, "abc"[i % 3], i + k, .045) for i, o in enumerate(W)]; [bush(U(-.4, .4), U(-.3, .3), 0, U(.08, .16), R.choice("ac")) for _ in range(9)]; [bush(U(-.2, .1), U(-.1, .1), .3, U(.08, .14), "c") for _ in range(3)]
    for i in range(20): dots([(U(-.42, .42), U(-.35, .35), U(.12, .5))], ((1, .35, .45), (1, .8, .15), (.95, .93, 1), (.62, .35, .95))[i % 4], "fl%d" % (i % 4), .03)

# ------------------------------------------------------------ animaux (huit directions, deux poses), silhouettes
def beast(d, fr, kind):
    PAR[0].rotation_euler[2] = math.radians(45 * d); s = 1 if fr else -1
    if kind == "sang":
        camera(1.25, 1.1, .1); m = mat("sg", (.22, .13, .09), .95, col2=(.34, .22, .15), ns=12, bump=.8, bs=30); ball(0, 0, .25, .3, .16, .18, m, .15, 1); ball(.24, 0, .25, .16, .12, .13, m); tube([(.32, 0, .22), (.46, 0, .17)], lambda t: .06 - .015 * t, mat("sn", (.50, .32, .27), .7), 10); [cyl(.22, y, .34, .035, .09, m, .005, 8) for y in (-.08, .08)]; [tube([(.38, y, .16), (.44, y * 1.5, .22)], lambda t: .013, mat("tk", (.95, .92, .82), .5), 5) for y in (-.05, .05)]; [box(-.04 + i * .06, 0, .38 - abs(i) * .012, .05, .03, .06, mat("cr", (.10, .06, .05), .9), 0) for i in range(-3, 4)]
        legs = [(x, y, .1) for x in (-.16, .16) for y in (-.09, .09)]; lz, lr = .16, .032
    else:
        camera(1.6, 1.9, .3); m = mat("cf", (.56, .30, .13), .9, col2=(.68, .40, .20), ns=8); lt = mat("ct", (.86, .74, .56), .9); ball(0, 0, .5, .3, .13, .15, m); ball(-.27, 0, .53, .07, .07, .08, lt); tube([(.2, 0, .52), (.34, 0, .7), (.4, 0, .82)], lambda t: .085 - .03 * t, m, 10); ball(.45, 0, .86, .11, .06, .065, m); bo = mat("bois", (.90, .80, .60), .6)
        for y in (-1, 1): P = [(.4, y * .04, .92), (.36, y * .14, 1.06), (.42, y * .24, 1.2), (.52, y * .26, 1.32)]; tube(P, lambda t: .02 * (1.2 - .6 * t), bo, 6); tube([P[1], (.5, y * .16, 1.16)], lambda t: .014, bo, 5); tube([P[2], (.3, y * .32, 1.3)], lambda t: .014, bo, 5); dots([P[3], (.3, y * .32, 1.3), P[2]], (1, .75, .35), "gl", .028, 2)
        legs = [(x, y, .4) for x in (-.2, .2) for y in (-.07, .07)]; lz, lr = .42, .026
    for i, (x, y, z) in enumerate(legs): k = s * (1 if i in (0, 3) else -1) * (.09 if kind == "sang" else .14); tube([(x, y, lz), (x + k * .5, y, lz * .5), (x + k, y, 0)], lambda t: lr * (1.2 - .5 * t), m, 6)
def corb(fr):
    camera(.9, .8, 0, PX); PAR[0].rotation_euler[2] = math.radians(30); m = mat("cb", (.05, .05, .08), .5); ball(0, 0, 0, .16, .06, .06, m); ball(.16, 0, .02, .05, .045, .045, m); cyl(.2, 0, .02, .02, .08, mat("bec", (.85, .60, .15), .5), .002, 6, 0, 1.5708); z = (.16, 0, -.12)[fr]
    for s in (-1, 1): mesh([(.1, s * .03, .02), (-.1, s * .03, .02), (-.16, s * .3, z), (.02, s * .36, z), (.1, s * .2, z * .5 + .02)], [(0, 1, 2, 3, 4)], m)
    mesh([(-.12, -.03, 0), (-.12, .03, 0), (-.28, .07, .01), (-.28, -.07, .01)], [(0, 1, 2, 3)], m)
def gens(k):
    camera(.9, 1.1, .2); PAR[0].rotation_euler[2] = 0; c = ((.98, .75, .10), (.85, .30, .35), (.25, .45, .75), (.92, .90, .84))[k]; h = (.8, 1, 1.05, .95)[k]; sk = mat("sk", ((.86, .60, .44), (.42, .26, .18), (.90, .70, .55), (.62, .42, .30))[k], .7); cl = mat("cl", c, .8); [cyl(x, 0, 0, .035, .16 * h, mat("jean", (.16, .22, .36), .8)) for x in (-.045, .045)]; cyl(0, 0, .13 * h, .1, .24 * h, cl, .055); ball(0, 0, .43 * h, .075, .075, .085, sk); ball(0, .012, .455 * h, .082, .08, .075, mat("hair", ((.20, .11, .06), (.05, .04, .04), (.55, .35, .15), (.12, .08, .07))[k], .9))
    if k == 0: tube([(.08, -.03, .3 * h), (.16, -.08, .24 * h)], lambda t: .022, cl, 6); cyl(.2, -.1, .14, .055, .1, mat("ars", (.20, .55, .75), .4)); tube([(.24, -.12, .17), (.34, -.17, .24)], lambda t: .014, mat("ars", (.2, .55, .75), .4), 6)

# ------------------------------------------------------------ decor
def sauvage(k): camera(2.0, 2.3, .45); tree(0, 0, 0, (.62, .5, .75)[k], (.42, .36, .38)[k], "acb"[k])
def mort():
    camera(1.5, 1.7, .4); m = mat("dry", (.36, .31, .27), .95, col2=(.46, .41, .36)); tube([(0, 0, 0), (.03, 0, .3), (-.02, 0, .62)], lambda t: .05 * (1.3 - .7 * t), m); [tube([(0, 0, .3 + i * .07), (math.cos(q) * .16, math.sin(q) * .16, .5 + i * .06), (math.cos(q + .3) * .3, math.sin(q + .3) * .3, .62 + i * .05)], lambda t: .022 * (1.1 - .8 * t), m, 6) for i, q in enumerate((.3, 1.9, 3.3, 4.6, 5.6))]
def car(g):
    camera(1.4, 1.2, .1); c = mat("car", (.46, .54, .60), .4); W = [box(0, 0, .07, .62, .28, .13, c, .03), box(-.03, 0, .2, .34, .25, .11, mat("win", (.10, .13, .17), .25), .03)]; box(-.03, 0, .3, .28, .22, .015, c, .005); [wheel(x, s * .12, .065, .05) for x in (-.19, .19) for s in (-1, 1)]
    if g: [ivy(o, 450, "ac"[i], i, .04) for i, o in enumerate(W)]; [bush(U(-.32, .32), U(-.18, .18), .02, U(.07, .12), "c") for _ in range(6)]; [dots([(U(-.3, .3), U(-.15, .15), U(.2, .33))], (1, .8, .15), "fy", .025) for _ in range(9)]
def banc(): camera(1.0, .9, .1); w = mat("bois2", (.46, .30, .18), .8); [box(0, -.05 + i * .07, .14, .5, .05, .02, w, .004) for i in range(3)]; [box(0, .13, .2 + i * .07, .5, .02, .05, w, .004) for i in range(2)]; [box(x, .02, 0, .03, .18, .14, mat("D", (.10, .11, .13), .5), 0) for x in (-.2, .2)]; cyl(.36, .05, 0, .06, .16, mat("pou", (.20, .36, .30), .6))
def fontaine():
    camera(1.7, 1.6, .1); s = mat("pi", (.74, .71, .64), .8, col2=(.62, .59, .53)); w = mat("eau", (.10, .50, .72), .08, .25); o = cyl(0, 0, 0, .5, .14, s, n=40); cyl(0, 0, .13, .43, .02, w, n=40); cyl(0, 0, .12, .1, .26, s, .07); cyl(0, 0, .36, .06, .06, s, .24, 28); cyl(0, 0, .415, .21, .012, w, n=28); cyl(0, 0, .42, .03, .14, s, .02); ball(0, 0, .58, .04, .04, .04, mat("spl", (.8, .95, 1), .2, .8), sub=2); [ball(math.cos(q) * .28, math.sin(q) * .28, .17, .035, .035, .03, mat("spl", (.8, .95, 1), .2, .8), sub=2) for q in [i * .785 for i in range(8)]]
def citerne():
    camera(1.6, 2.1, .45); s = mat("ct2", (.46, .34, .26), .8, col2=(.58, .44, .33), ns=8); m = mat("rib", (.40, .42, .44), .5); [tube([(x, y, 0), (x * .85, y * .85, .5)], lambda t: .022, m, 6) for x in (-.26, .26) for y in (-.26, .26)]; cyl(0, 0, .5, .34, .46, s, n=28); [cyl(0, 0, z, .348, .025, m, n=28) for z in (.56, .74, .9)]; cyl(0, 0, .96, .38, .22, mat("rct", (.24, .46, .60), .6), .02, 28); tube([(0, 0, .5), (0, 0, 0)], lambda t: .04, m); ball(0, -.05, .02, .24, .2, .015, mat("eau", (.10, .50, .72), .08, .25))
def loco():
    camera(3.5, 2.6, .2); PAR[0].rotation_euler[2] = math.radians(YAW); B = mat("LB", (.12, .30, .52), .4); W = mat("LW", (.92, .90, .84), .5); O = mat("OO", (.95, .45, .06), .45); D = mat("D", (.10, .11, .13), .5); box(0, 0, .1, 2.0, .5, .12, D, .02); box(-.1, 0, .2, 1.75, .52, .36, B, .06); box(-.1, 0, .32, 1.77, .53, .08, W, 0); box(.86, 0, .16, .26, .5, .26, O, .06); box(.62, 0, .5, .3, .44, .1, mat("win", (.10, .13, .17), .25), .03); [box(-.7 + i * .35, 0, .56, .2, .3, .05, D, .01) for i in range(4)]; [ball(1.0, y, .24, .03, .05, .05, mat("ph", (1, .9, .5), .3, 5), sub=2) for y in (-.16, .16)]; [wheel(x, s * .2, .1, .06) for x in (-.8, -.5, .45, .75) for s in (-1, 1)]
def wagon():
    camera(3.3, 2.5, .2); PAR[0].rotation_euler[2] = math.radians(YAW); D = mat("D", (.10, .11, .13), .5); box(0, 0, .1, 1.8, .46, .1, D, .02); box(0, 0, .2, 1.72, .52, .38, mat("wg", (.60, .24, .16), .8, col2=(.48, .20, .14), ns=5), .02); [box(-.75 + i * .25, 0, .2, .03, .55, .4, D, 0) for i in range(7)]; box(0, 0, .57, 1.5, .4, .05, mat("coal", (.24, .22, .20), 1, col2=(.12, .11, .10), ns=12, bump=1), .02); [wheel(x, s * .2, .1, .06) for x in (-.65, -.4, .4, .65) for s in (-1, 1)]
def pont():
    camera(2.8, 3.2, 0); s = mat("pi", (.74, .71, .64), .8, col2=(.62, .59, .53)); box(0, 0, 0, 1.06, 2.0, .06, mat("asp", (.30, .30, .32), .95)); [box(x, 0, 0, .1, 2.0, .2, s, .02) for x in (-.55, .55)]; [box(x, y, 0, .16, .16, .3, s, .02) for x in (-.55, .55) for y in (-.95, 0, .95)]
def signal(): camera(.9, 1.5, .35); D = mat("D", (.10, .11, .13), .5); cyl(0, 0, 0, .03, .7, mat("BB", (.93, .93, .90), .4)); [box(0, 0, .55, .4, .02, .07, mat("rw%d" % s, ((.9, .15, .1), (.95, .95, .92))[s], .6), 0, 0, 0, .7 - 1.4 * s) for s in (0, 1)]; box(0, -.02, .72, .24, .06, .1, D, .01); [ball(x, -.06, .77, .035, .03, .035, mat("rf2", (.6, .1, .06), .4), sub=2) for x in (-.07, .07)]
def fleurs(k):
    camera(1.5, 1.3, .05); C = (((1, .35, .45), (1, .75, .80)), ((1, .8, .15), (1, .95, .6)), ((.62, .35, .95), (.80, .70, 1)))[k]; c = []
    for i in range(26): q, e = U(0, 6.28), .52 * math.sqrt(R.random()); x, y = math.cos(q) * e, math.sin(q) * e; h = U(.06, .2); c += [((x, y, h * j / 5), (0, 0, 1), .02) for j in range(5)]; [ball(x + math.cos(p) * .022, y + math.sin(p) * .022, h, .02, .02, .012, mat("pt%d" % (i % 2), C[i % 2], .6), sub=1) for p in (0, 1.25, 2.5, 3.8, 5)]; ball(x, y, h + .01, .012, .012, .012, mat("pc", (1, .75, .1), .5), sub=1)
    leaves(c, leafm("c"), .045)
def herbe():
    """tuile raccordable 6 x 6 d'herbe, trefle, mousse et fleurs"""
    PAR[0].rotation_euler[2] = 0; T = 6.0; t = math.sin(math.radians(PITCH)); camera(T, T * t, 0, 512 / T); box(0, 0, -.06, 9, 9, .05, mat("sol2", (.09, .20, .04), .95, col2=(.15, .28, .05), ns=2.0), 0); c = {"a": [], "b": [], "c": []}; F = []
    for i in range(15000):
        x, y = U(-3, 3), U(-3, 3); ca = lambda f, p: .5 + .5 * math.sin((x * f + p) * math.tau / T) * math.cos((y * f - p) * math.tau / T); g = ca(1, .7) * .5 + ca(2, 2.1) * .3 + ca(3, 4) * .2 + U(-.16, .16); k = "b" if g < .42 else "a" if g < .60 else "c"; h = .02 + .11 * R.random() * (1.4 if k == "a" else .8)
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                if abs(x + dx) < 3.25 and abs(y + dy) < 3.3: c[k].append(((x + dx, y + dy, h), (0, 0, 1), 0))
        if i % 62 == 0: F.append((x, y, .15, i // 62 % 5))
    for k in c: leaves(c[k], leafm(k), .085)
    for x, y, z, i in F:
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                if abs(x + dx) < 3.2 and abs(y + dy) < 3.3: [ball(x + dx + math.cos(p) * .03, y + dy + math.sin(p) * .03, z, .026, .026, .014, mat("hf%d" % i, ((1, .96, .92), (1, .82, .2), (1, .96, .92), (1, .45, .55), (.7, .5, 1))[i], .6), sub=1) for p in (0, 1.57, 3.14, 4.7)]
def icone(): mere(3)

G = dict(mais0=mais0, mais1=mais1, mais2=mais2, imm0=imm0, atel=atel, imm1=imm1, hang=hang, tour0=tour0, tour1=tour1, cuve=cuve, cuve2=cuve2, coeur=coeur, centrale=centrale, car=car)
S = {}
for n, f in G.items(): S[n + "_a"] = lambda f=f: f(0); S[n + "_b"] = lambda f=f: f(1)
for n, f in (("imm0", imm0), ("atel", atel)): S[n + "r_a"] = lambda f=f: f(0, 1); S[n + "r_b"] = lambda f=f: f(1, 1)
for i in range(5): S["mere%d" % i] = lambda i=i: mere(i)
for i in range(3): S["ronce%d" % i] = lambda i=i: ronce(i); S["saule%d" % i] = lambda i=i: saule(i); S["champi%d" % i] = lambda i=i: champi(i); S["arbre%d" % i] = lambda i=i: sauvage(i); S["fleurs%d" % i] = lambda i=i: fleurs(i)
for d in range(4): S["doz%d" % d] = lambda d=d: dozer(d); S["buc%d" % d] = lambda d=d: buche(d); S["tou%d" % d] = lambda d=d: toupie(d); S["gens%d" % d] = lambda d=d: gens(d)
for d in range(8):
    for f in range(2): S["sang%d%d" % (d, f)] = lambda d=d, f=f: beast(d, f, "sang"); S["cerf%d%d" % (d, f)] = lambda d=d, f=f: beast(d, f, "cerf")
for i in range(2): S["corb%d" % i] = lambda i=i: corb(i)
S.update(drone=drone, ep0=lambda: epave(dozer, 0), ep1=lambda: epave(buche, 1), ep2=lambda: epave(toupie, 2), ep3=lambda: epave(drone, 3), ruine0=lambda: ruine(0, 3), ruine1=lambda: ruine(0, 9), ruine2=lambda: ruine(1, 5), mort=mort, banc=banc, fontaine=fontaine, citerne=citerne, loco=loco, wagon=wagon, pont=pont, signal=signal, herbe=herbe)
NOSH = ("herbe", "corb", "fleurs", "drone")
def go(n):
    R.seed(sum(map(ord, n)) if not n[-2:] in ("_a", "_b") else sum(map(ord, n[:-2]))); root = reset(); root.rotation_euler[2] = math.radians(YAW); PAR[0] = root; S[n](); s = bpy.context.scene
    s.render.filepath = "%s/%s.png" % (OUT, n); bpy.ops.render.render(write_still=True)
    if n.startswith(NOSH) or n.endswith("_b") and not n.startswith(("coeur", "centrale")): return
    for o in bpy.data.objects:
        if o.type == "MESH": o.visible_camera = False
    PAR[0] = None; p = box(0, 0, -.012, 30, 30, .01, mat("sh", (1, 1, 1)), 0); p.is_shadow_catcher = True
    w, h, cy = s.render.resolution_x / PX, s.render.resolution_y / PX, 0
    s.camera.data.ortho_scale *= 1.5; s.render.resolution_percentage = 75; s.cycles.samples = 24; s.render.filepath = "%s/%s_o.png" % (OUT, n); bpy.ops.render.render(write_still=True)
class Z:                                                      # faux objet : sert a relever les cadres sans rien construire
    def __getattr__(s, k): return Z()
    def __setattr__(s, k, v): pass
    def __call__(s, *a, **k): return Z()
    def __iter__(s): return iter(())
    def __getitem__(s, k): return Z()
    def __setitem__(s, k, v): pass
    def __iadd__(s, o): return s
    def __float__(s): return 0.0
    def __len__(s): return 0
if NAMES == ["cadres"]:
    import json
    C = {}
    for f in ("mat", "obj", "mesh", "box", "cyl", "ball", "tube", "leaves", "ivy", "canopy", "dots"): globals()[f] = Z()
    PAR[0] = Z(); WIN = Z(); leafm = Z()
    for n in S:
        def camera(w, h, cy=0.0, px=PX, n=n): C[n] = (round(w * px) / px, round(h * px) / px, cy, px)
        S[n]()
    json.dump(C, open(OUT + "/cadres.json", "w")); NAMES = []; S = {}
if __name__ == "__main__":
    for n in NAMES or S:
        try: go(n)
        except Exception as e: import traceback; print("ECHEC", n); traceback.print_exc()
