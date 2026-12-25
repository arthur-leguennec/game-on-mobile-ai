"""Écho - modèles 3D et rendus (Blender 4.5, sans écran).
Usage : blender -b -t 1 -P art/render.py -- <dossier> <nom> [<nom> ...]     (sans nom : tout)
Trois matières, un seul code couleur : porcelaine et safran = toi, laque noire et rouge = ennemis (les échos sont teintés en bleu par le jeu).
Caméra orthographique à 55° ; 1 mètre = 72 pixels ; l'avant d'un modèle est +x, et le nom finit par la direction (0 = droite, sens inverse des aiguilles).
"""
import bpy, sys, math, random
from mathutils import Vector, noise

args = sys.argv[sys.argv.index("--") + 1:]
OUT, NAMES = args[0], args[1:]
EL = math.radians(55)
SY, SZ = math.sin(EL), math.cos(EL)
C = bpy.context
R = math.radians


def reset(samples=36, world=(0.62, 0.68, 0.80), ws=0.75):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = C.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 4
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    n = w.node_tree.nodes["Background"]
    n.inputs[0].default_value, n.inputs[1].default_value = (*world, 1), ws


def light(kind, d, col, power, size=0.1, loc=None):
    """soleil venant de la direction d (vecteur vers la lumière), ou point en loc"""
    l = bpy.data.lights.new("l", kind)
    l.color, l.energy = col, power
    if kind == "SUN":
        l.angle = size
    else:
        l.shadow_soft_size = size
    o = bpy.data.objects.new("l", l)
    if loc:
        o.location = loc
    else:
        o.rotation_euler = Vector(d).to_track_quat("Z", "Y").to_euler()
    C.collection.objects.link(o)
    return o


def key(foe=False):
    light("SUN", (-0.55, 0.35, 1.0), (1.0, 0.93, 0.82), 2.3, 0.12)
    light("SUN", (0.8, -0.9, 0.5), (0.65, 0.75, 1.0), 0.7, 0.8)
    if foe:                                             # liseré : la laque noire doit se détacher de tous les sols
        light("SUN", (0.3, 1.0, 0.35), (1.0, 0.30, 0.34), 5.0, 0.4)
        light("SUN", (-1.0, 0.5, 0.25), (1.0, 0.45, 0.40), 2.6, 0.4)
    else:
        light("SUN", (0.5, 1.0, 0.4), (1.0, 0.95, 0.85), 1.1, 0.3)


def camera(w, h, cz=0.0, px=72, cx=0.0):
    """cz : hauteur (en mètres d'écran) du centre du cadre au-dessus de l'origine au sol"""
    s = C.scene
    c = bpy.data.cameras.new("c")
    c.type, c.ortho_scale, c.clip_end = "ORTHO", max(w, h), 400
    o = bpy.data.objects.new("c", c)
    up = Vector((0, SY, SZ))
    o.location = Vector((cx, 0, 0)) + up * cz + Vector((0, -math.cos(EL), math.sin(EL))) * 120
    o.rotation_euler = (math.pi / 2 - EL, 0, 0)
    C.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = round(w * px), round(h * px)


# ------------------------------------------------------------------ matières
def mat(name, col, rough=0.6, metal=0.0, emit=0.0, ecol=None, coat=0.0, cracks=None, cscale=2.2, cw=0.03, cemit=0.0, bump=0.0, bscale=6, col2=None, nscale=2.0, rand=0.0, sub=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    L = nt.links.new
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    if sub:
        b.inputs["Subsurface Weight"].default_value = sub
        b.inputs["Subsurface Scale"].default_value = 0.1
    if emit:
        b.inputs["Emission Color"].default_value = (*(ecol or col), 1)
        b.inputs["Emission Strength"].default_value = emit
    if not (cracks or bump or col2 or rand):
        return m
    tc = nt.nodes.new("ShaderNodeTexCoord")
    src = None
    if col2:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = nscale, 5
        L(tc.outputs["Object"], n.inputs["Vector"])
        r = nt.nodes.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.35, 0.65
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*col, 1), (*col2, 1)
        L(n.outputs["Fac"], r.inputs["Fac"])
        src = r.outputs["Color"]
    if rand:
        oi = nt.nodes.new("ShaderNodeObjectInfo")
        hs = nt.nodes.new("ShaderNodeHueSaturation")
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 1 - rand, 1 + rand
        L(oi.outputs["Random"], mr.inputs["Value"])
        L(mr.outputs["Result"], hs.inputs["Value"])
        if src:
            L(src, hs.inputs["Color"])
        else:
            hs.inputs["Color"].default_value = (*col, 1)
        src = hs.outputs["Color"]
    if cracks:
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 3
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "VECTOR"
        mx.inputs["Factor"].default_value = 0.12
        L(tc.outputs["Object"], nz.inputs["Vector"])
        L(tc.outputs["Object"], mx.inputs[4])
        L(nz.outputs["Color"], mx.inputs[5])
        v = nt.nodes.new("ShaderNodeTexVoronoi")
        v.feature = "DISTANCE_TO_EDGE"
        v.inputs["Scale"].default_value = cscale
        L(mx.outputs[1], v.inputs["Vector"])
        r = nt.nodes.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = cw * 0.7, cw
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (1, 1, 1, 1), (0, 0, 0, 1)
        L(v.outputs["Distance"], r.inputs["Fac"])
        mc = nt.nodes.new("ShaderNodeMix")
        mc.data_type = "RGBA"
        L(r.outputs["Color"], mc.inputs["Factor"])
        if src:
            L(src, mc.inputs[6])
        else:
            mc.inputs[6].default_value = (*col, 1)
        mc.inputs[7].default_value = (*cracks, 1)
        src = mc.outputs[2]
        if cemit:
            b.inputs["Emission Color"].default_value = (*cracks, 1)
            mu = nt.nodes.new("ShaderNodeMath")
            mu.operation = "MULTIPLY"
            mu.inputs[1].default_value = cemit
            L(r.outputs["Color"], mu.inputs[0])
            L(mu.outputs[0], b.inputs["Emission Strength"])
    if src:
        L(src, b.inputs["Base Color"])
    if bump:
        n2 = nt.nodes.new("ShaderNodeTexNoise")
        n2.inputs["Scale"].default_value, n2.inputs["Detail"].default_value = bscale, 7
        L(tc.outputs["Object"], n2.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = bump, 0.08
        L(n2.outputs["Fac"], bp.inputs["Height"])
        L(bp.outputs["Normal"], b.inputs["Normal"])
    return m


RED, GOLDC = (1.0, 0.025, 0.045), (1.0, 0.46, 0.06)
def gold(e=0.12): return mat("gold", GOLDC, 0.26, 1.0, emit=e, ecol=(1, .5, .1))
def lacquer(k=2.4, w=0.022, e=4): return mat("lac", (0.014, 0.010, 0.016), 0.24, coat=0.8, cracks=RED, cscale=k * .55, cw=w * .8, cemit=.95)
def black(): return mat("blk", (0.014, 0.010, 0.016), 0.24, coat=0.8)
def glow(c=(1.0, 0.10, 0.07), e=6): return mat("glow", (0, 0, 0), 0.9, emit=1.0 + e * .12, ecol=c)
def bronze(): return mat("brz", (0.30, 0.13, 0.07), 0.34, 0.9)


# ------------------------------------------------------------------ formes
def link(o, m=None, smooth=True, bevel=0.0):
    if o.name not in C.collection.objects:
        C.collection.objects.link(o)
    if m:
        o.data.materials.append(m)
    if smooth and hasattr(o.data, "polygons"):
        for p in o.data.polygons:
            p.use_smooth = True
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 3
        b.limit_method = "ANGLE"
    return o


def mesh(v, f, m, smooth=True):
    me = bpy.data.meshes.new("m")
    me.from_pydata(v, [], f)
    me.update()
    return link(bpy.data.objects.new("m", me), m, smooth)


def prim(kind, loc, scale, m, rot=(0, 0, 0), smooth=True, bevel=0.0, **k):
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=loc, rotation=[R(a) for a in rot], **k)
    o = C.object
    o.scale = scale
    return link(o, m, smooth, bevel)


def ball(loc, s, m, rot=(0, 0, 0)): return prim("uv_sphere", loc, s if isinstance(s, tuple) else (s,) * 3, m, rot, segments=40, ring_count=24)
def cone(a, b, r1, r2, m, v=28):
    a, b = Vector(a), Vector(b)
    d = b - a
    o = prim("cone", (a + b) / 2, (1, 1, 1), m, radius1=r1, radius2=r2, depth=d.length, vertices=v)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return o


def lathe(prof, m, a0=0, a1=360, n=64, wob=None, thick=0.0):
    """profil [(rayon, z)] tourné autour de z ; wob(angle, t) module le rayon"""
    full = a1 - a0 >= 360
    v, f = [], []
    k = len(prof)
    c = n if full else n + 1
    for i in range(c):
        a = R(a0 + (a1 - a0) * i / n)
        for j, (r, z) in enumerate(prof):
            q = r * (wob(a, j / (k - 1)) if wob else 1)
            v.append((q * math.cos(a), q * math.sin(a), z))
    for i in range(n):
        for j in range(k - 1):
            a, b = i * k + j, ((i + 1) % c) * k + j
            f.append((a, b, b + 1, a + 1))
    o = mesh(v, f, m)
    if thick:
        s = o.modifiers.new("s", "SOLIDIFY")
        s.thickness = thick
    return o


def tube(pts, r, m, taper=None, res=4):
    cu = bpy.data.curves.new("t", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", r, res
    sp = cu.splines.new("NURBS" if 3 <= len(pts) < 8 else "POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        if taper:
            sp.points[i].radius = taper(i / (len(pts) - 1))
    if sp.type == "NURBS":
        sp.use_endpoint_u, sp.order_u = True, 3
    o = bpy.data.objects.new("t", cu)
    o.data.materials.append(m)
    C.collection.objects.link(o)
    return o


def ringt(loc, r, w, m, rot=(0, 0, 0), sc=(1, 1, 1)): return prim("torus", loc, sc, m, rot, major_radius=r, minor_radius=w, major_segments=64, minor_segments=12)
def rock(loc, s, m, seed, rough=0.3, sub=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = C.object
    off = Vector((seed * 7.1, seed * 3.7, seed * 1.9))
    for v in o.data.vertices:
        p = v.co.copy()
        d, _ = noise.voronoi(p * 1.1 + off)
        q = p * (1 + ((d[1] - d[0]) * .55 + noise.fractal(p * 2 + off, .9, 2.1, 4) * .2 - .2) * rough * 2)
        v.co = Vector((q.x * s[0], q.y * s[1], q.z * s[2]))
    o.location = loc
    link(o, m)
    e = o.modifiers.new("e", "EDGE_SPLIT")
    e.split_angle = R(34)
    return o


def catcher():
    o = prim("plane", (0, 0, 0), (12, 12, 1), None)
    o.is_shadow_catcher = True


def shoot(name):
    C.scene.render.filepath = "%s/%s.png" % (OUT, name)
    bpy.ops.render.render(write_still=True)


def turnaround(name, n):
    import os
    test = os.environ.get("ECHO_TEST")
    """rend le modèle dans n directions ; les lumières ne tournent pas"""
    root = bpy.data.objects.new("root", None)
    C.collection.objects.link(root)
    for o in list(C.scene.objects):
        if o.type in ("MESH", "CURVE") and not o.is_shadow_catcher and o.parent is None:
            o.parent = root
    for i in (range(n) if not test else (n * 7 // 8,)):
        root.rotation_euler = (0, 0, i / n * math.tau)
        shoot("%s_%d" % (name, i))


# ------------------------------------------------------------------ héros
def hero_model(tier):
    white = (0.76, 0.73, 0.68)
    if tier == 0:
        por = mat("por", white, 0.22, coat=0.6, cracks=(0.10, 0.05, 0.05), cscale=1.7, cw=0.022)
    else:
        por = mat("por", white, 0.18, coat=0.8, cracks=GOLDC, cscale=1.7, cw=0.022 + .008 * tier, cemit=.12 * tier)
    g = gold(0.25)
    saf = mat("saf", (0.92, 0.27, 0.015), 0.75, col2=(0.98, 0.40, 0.03), nscale=3)
    dark = mat("eye", (0.02, 0.015, 0.03), 0.2, coat=1)
    lathe([(0.02, .10), (.30, .08), (.37, .20), (.35, .42), (.27, .68), (.19, .90), (.13, 1.02)], por).modifiers.new('s', 'SUBSURF').render_levels = 2
    ball((0.02, 0, 1.26), (0.335, 0.325, 0.33), por)
    for s in (-1, 1):
        ball((0.285, s * 0.115, 1.33), (0.05, 0.048, 0.10), dark, (0, -22, s * 18))
    L = (0.10, 0.02, -0.04)[tier]
    wob = lambda a, t: 1 + t * (0.055 * math.sin(a * 9) + .05 * math.sin(a * 4 + 1))
    lathe([(.20, 1.06), (.28, .98), (.40, .78), (.52, .48), (.63 + .05 * tier, L + .12), (.70 + .07 * tier, L + .03)], saf, 82, 278, 60, wob, 0.03)
    lathe([(.17, 1.02), (.25, 1.05), (.27, .98)], saf, thick=0.03)
    if tier:
        ringt((0, 0, 1.03), .20, .032, g)
        tube([(.60 * math.cos(R(a)) * 1.12, .60 * math.sin(R(a)) * 1.12, L + .07) for a in range(88, 274, 6)], .022, g)
    if tier == 2:
        for s in (-1, 1):
            ball((0, s * .30, .90), (.15, .13, .10), g, (s * -28, 0, 0))
        ringt((-.16, 0, 1.44), .40, .028, g, (0, 74, 0))
        for k in range(7):
            a = R(-60 + k * 20)
            y, z = math.sin(a) * .47, math.cos(a) * .47
            cone((-.17, y * .86, 1.44 + z * .86), (-.21, y * 1.32, 1.44 + z * 1.32), .032, .004, g, 12)


def hero(tier):
    reset()
    key()
    camera(2.3, 2.6, .62)
    hero_model(tier)
    turnaround("h%d" % tier, 16)


def hero_big(tier):
    reset(90)
    light("SUN", (-0.6, -0.7, 0.9), (1.0, 0.92, 0.80), 3.2, 0.2)
    light("SUN", (0.9, -0.2, 0.3), (0.55, 0.68, 1.0), 1.1, 0.8)
    light("SUN", (0.2, 1.0, 0.5), (1.0, 0.9, 0.75), 3.0, 0.3)
    s = C.scene
    c = bpy.data.cameras.new("c")
    c.type, c.ortho_scale = "ORTHO", 2.4
    o = bpy.data.objects.new("c", c)
    o.location, o.rotation_euler = (0, -30 * math.cos(R(12)), .84 + 30 * math.sin(R(12))), (R(78), 0, 0)
    C.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = 420, 480
    hero_model(tier)
    root = bpy.data.objects.new("root", None)
    C.collection.objects.link(root)
    for q in list(s.objects):
        if q.type in ("MESH", "CURVE") and q.parent is None:
            q.parent = root
    root.rotation_euler = (0, 0, R(-68))
    shoot("big%d" % tier)


# ------------------------------------------------------------------ ennemis
def foe(w=2.0, h=2.0, cz=.4):
    reset()
    key(True)
    camera(w, h, cz)


def gro():
    foe(1.7, 1.7, .3)
    l = lacquer(3)
    ball((0, 0, .36), (.36, .34, .33), l)
    tube([(-.2, 0, .36), (-.45, .06, .36), (-.66, -.03, .42), (-.84, .03, .52)], .19, l, lambda t: 1 - .92 * t)
    ball((.27, 0, .44), (.11, .19, .075), glow(e=7), (0, -28, 0))
    for s in (-1, 1):
        cone((.02, s * .2, .60), (.16, s * .33, .90), .075, .005, black())
    turnaround("gro", 8)


def cra():
    foe(1.9, 2.1, .5)
    l = lacquer(2.6)
    ball((-.06, 0, .55), (.42, .42, .42), l)
    cone((.15, 0, .62), (.68, 0, .74), .15, .29, bronze())
    ringt((.68, 0, .74), .28, .045, bronze(), (0, 77, 0))
    cone((.60, 0, .72), (.70, 0, .745), .20, .25, glow(e=8))
    for a in (60, 180, 300):
        x, y = math.cos(R(a)), math.sin(R(a))
        tube([(x * .28, y * .28, .34), (x * .52, y * .52, .36), (x * .60, y * .60, 0.0)], .06, black())
    for k in range(4):
        cone((-.18 - .05 * k, 0, .92 - .13 * k), (-.38 - .09 * k, 0, 1.12 - .19 * k), .07, .005, black())
    turnaround("cra", 8)


def shield(r, h0, h1, half, m, m2, boss=1.0):
    lathe([(r * .92, h0), (r * 1.04, h0 + (h1 - h0) * .3), (r * 1.06, h0 + (h1 - h0) * .7), (r * .97, h1)], m, -half, half, 40, thick=.07)
    for h, q in ((h0, .92), (h1, .97)):
        tube([(r * q * math.cos(R(a)), r * q * math.sin(R(a)), h) for a in range(-half, half + 1, 6)], .04 * boss, m2)
    for s in (-1, 1):
        tube([(r * math.cos(R(s * half)) * .95, r * math.sin(R(s * half)) * .95, h0), (r * 1.05 * math.cos(R(s * half)), r * 1.05 * math.sin(R(s * half)), (h0 + h1) / 2), (r * math.cos(R(s * half)) * .97, r * math.sin(R(s * half)) * .97, h1)], .04 * boss, m2)
    ball((r * 1.08, 0, (h0 + h1) / 2), (.07 * boss, .16 * boss, .16 * boss), m2)


def gad():
    foe(2.4, 2.4, .5)
    l = lacquer(2.2)
    lathe([(.02, 0), (.42, .02), (.48, .3), (.40, .7), (.22, .95), (.02, 1.02)], l)
    ball((.24, 0, .82), (.12, .20, .07), glow(e=7), (0, -30, 0))
    for s in (-1, 1):
        ball((-.05, s * .42, .66), (.2, .17, .17), black())
    shield(.80, .06, .92, 60, mat("sh", (.42, .20, .11), .3, .9), mat("rim", (.9, .45, .22), .25, 1, emit=.2, ecol=(1, .3, .1)))
    turnaround("gad", 16)


def bel():
    foe(2.4, 2.2, .4)
    l = lacquer(2.2)
    ball((-.1, 0, .5), (.62, .42, .42), l)
    ball((.42, 0, .5), (.27, .27, .25), l)
    for s in (-1, 1):
        tube([(.42, s * .18, .62), (.52, s * .44, .74), (.78, s * .50, .80), (1.02, s * .34, .80)], .10, mat("horn", (.75, .55, .42), .35), lambda t: 1 - .85 * t)
        ball((.60, s * .12, .62), (.06, .07, .05), glow(e=9))
        for x in (-.35, .15):
            cone((x, s * .3, .3), (x + .05, s * .38, 0), .11, .07, black())
    for k in range(5):
        cone((-.5 + .2 * k, 0, .84 + .03 * (2 - abs(2 - k))), (-.62 + .2 * k, 0, 1.16), .085, .005, mat("sp", RED, .4, emit=.5))
    turnaround("bel", 16)


def bou():
    foe(2.0, 2.2, .5)
    l = lacquer(1.8, .04, 6)
    ball((0, 0, .55), (.44, .44, .46), l)
    for k in range(3):
        a = R(30 + 120 * k)
        ball((math.cos(a) * .34, math.sin(a) * .34, .36), .30, l)
        ball((math.cos(a) * .52, math.sin(a) * .52, .46), (.09, .09, .07), glow(e=6))
    for k in range(6):
        a = R(60 * k)
        cone((math.cos(a) * .1, math.sin(a) * .1, .95), (math.cos(a) * .36, math.sin(a) * .36, 1.26), .09, .005, mat("pt", (.5, .02, .05), .4, emit=.6, ecol=RED))
    shoot("bou_0")


def mor():
    foe(2.0, 2.2, .45)
    lathe([(.30, 0), (.52, .10), (.58, .38), (.50, .66), (.42, .78), (.50, .88)], lacquer(2.4), thick=.07)
    ringt((0, 0, .88), .47, .06, bronze())
    ball((0, 0, .66), (.38, .38, .12), glow((1, .16, .05), 7))
    for k in range(4):
        a = R(45 + 90 * k)
        tube([(math.cos(a) * .5, math.sin(a) * .5, .3), (math.cos(a) * .74, math.sin(a) * .74, .28), (math.cos(a) * .76, math.sin(a) * .76, 0)], .075, black())
    shoot("mor_0")


def tis():
    foe(1.9, 2.3, .65)
    m = mat("tis", (.05, .01, .05), .2, coat=1, cracks=(1, .04, .40), cscale=1.6, cw=.03, cemit=1)
    o = prim("ico_sphere", (0, 0, .72), (.30, .30, .52), m, smooth=False, subdivisions=1, radius=1)
    p = mat("pk", (.2, 0, .1), .4, emit=1.2, ecol=(1, .06, .42))
    ringt((0, 0, .72), .52, .035, p, (18, 10, 0))
    ringt((0, 0, .72), .60, .022, p, (-24, 14, 0))
    for k in range(5):
        a = R(72 * k)
        ball((math.cos(a) * .55, math.sin(a) * .55, .72 + math.sin(a) * .12), .065, p)
    shoot("tis_0")


def thi():
    foe(1.9, 2.0, .45)
    ball((.02, 0, .42), (.32, .30, .36), black())
    ball((.12, 0, .74), (.25, .24, .22), black())
    ball((.28, 0, .78), (.10, .21, .07), mat("band", (.85, .80, .7), .5), (0, -20, 0))
    for s in (-1, 1):
        ball((.375, s * .09, .80), .045, glow(e=9))
    sac = mat("sac", (.95, .56, .10), .5, .35, col2=(.75, .38, .05), emit=.25, ecol=(1, .6, .1), bump=.4)
    ball((-.36, 0, .66), (.42, .40, .40), sac)
    cone((-.36, 0, 1.0), (-.38, 0, 1.24), .10, .20, sac)
    ringt((-.36, 0, 1.03), .11, .035, bronze())
    turnaround("thi", 8)


def bet():
    foe(3.6, 3.6, .7)
    l = lacquer(1.3, .02, 4)
    ball((-.1, 0, .92), (.98, .95, .86), l)
    ball((.52, 0, 1.12), (.50, .56, .52), mat("sclera", (.78, .62, .50), .15, coat=1, cracks=(.6, .02, .03), cscale=1.8, cw=.02))
    ball((.88, 0, 1.28), (.18, .30, .30), glow(e=5), (0, -28, 0))
    ball((1.01, 0, 1.345), (.10, .08, .20), mat("pup", (0, 0, 0), .1, coat=1), (0, -28, 0))
    for k in range(15):
        a = R(60 + 17.2 * k)
        for z, q in ((.55, 1), (1.25, .8)):
            x, y = math.cos(a) * q, math.sin(a) * q
            cone((x * .85 - .1, y * .85, z), (x * 1.35 - .1, y * 1.35, z + .22), .13, .005, black(), 14)
    turnaround("bet", 8)


def tot():
    foe(3.0, 3.4, .85)
    st = mat("st", (.10, .08, .11), .7, bump=.5, bscale=5, cracks=RED, cscale=1.2, cw=.015, cemit=1)
    lathe([(.02, 0), (.78, 0), (.80, .16), (.60, .22), (.52, .9), (.62, 1.0), (.55, 1.1), (.02, 1.12)], st)
    ball((0, 0, 1.42), (.44, .44, .46), lacquer(2.4))
    ball((.34, 0, 1.52), (.12, .27, .09), glow(e=8), (0, -25, 0))
    shield(1.0, .30, 1.62, 70, mat("sh", (.42, .20, .11), .3, .9), mat("rim", (.95, .5, .25), .25, 1, emit=.25, ecol=(1, .3, .1)), 1.4)
    turnaround("tot", 16)


def b1():
    foe(5.0, 5.0, 1.1)
    br = mat("bell", (.22, .09, .06), .28, .95, cracks=RED, cscale=.7, cw=.012, cemit=1, bump=.15, bscale=5)
    lathe([(.98, .12), (1.22, .10), (1.16, .30), (1.0, .8), (.88, 1.5), (.62, 1.95), (.02, 2.12)], br)
    rim = mat("rim", (1.0, .55, .25), .22, 1, emit=.25, ecol=(1, .35, .1))
    for z, q in ((.30, 1.17), (.62, 1.07), (1.5, .90)):
        ringt((0, 0, z), q, .045, rim)
    ringt((0, 0, 2.28), .22, .07, rim, (90, 0, 90))
    ball((0, 0, .1), (.92, .92, .12), glow(e=6))
    for s in (-1, 1):
        ball((.72, s * .30, 1.62), (.10, .15, .08), glow(e=9), (0, -30, s * 22))
        tube([(0, s * .95, 1.3), (.5, s * 1.35, 1.2), (1.15, s * .95, 1.1)], .12, black())
    d = mat("disc", (.62, .30, .13), .25, 1, bump=.25, bscale=9)      # le gong
    for x, q in ((1.36, 1.08), (1.42, .72), (1.48, .34)):
        o = prim("cylinder", (x, 0, 1.12), (q, q, .06), d, (0, 80, 0), bevel=.03, radius=1, depth=1, vertices=72)
    ringt((1.40, 0, 1.13), 1.08, .07, rim, (0, 80, 0))
    turnaround("b1", 16)


def b2():
    foe(3.4, 3.8, 1.0)
    l = lacquer(1.8, .02, 5)
    lathe([(.02, .10), (.50, .06), (.58, .25), (.42, .8), (.24, 1.25), (.18, 1.45)], l)
    ball((0, 0, 1.76), (.38, .36, .40), mat("mask", (.70, .62, .57), .2, coat=1, cracks=(.6, .02, .03), cscale=1.1, cw=.03))
    ball((-.09, 0, 1.80), (.37, .39, .43), l)
    for s in (-1, 1):
        ball((.33, s * .13, 1.84), (.05, .07, .035), glow(e=9), (0, -22, s * 20))
        tube([(-.05, s * .3, 2.05), (-.2, s * .62, 2.35), (0, s * .82, 2.62), (.25, s * .72, 2.75)], .10, bronze(), lambda t: 1 - .9 * t)
        tube([(0, s * .3, 1.25), (.28, s * .72, 1.05), (.55, s * .75, 1.0)], .085, l)
        pts = [(.55 + .95 * math.sin(R(a)), s * (.75 + .55 * (1 - math.cos(R(a)))), 1.0) for a in range(-40, 95, 9)]
        o = tube(pts, .10, mat("bl", (.5, .12, .10), .15, 1, emit=.8, ecol=(1, .10, .08)), lambda t: max(.05, math.sin(min(1, t * 1.05) * 3.1)) * 1.0)
    turnaround("b2", 16)


def b3(op):
    foe(5.2, 5.2, .7)
    rim = mat("rim", (1.0, .6, .28), .25, 1, emit=.2, ecol=(1, .4, .1))
    prim("cylinder", (0, 0, .35), (1.55, 1.55, .7), lacquer(.9, .012, 4), bevel=.12, radius=1, depth=1, vertices=8, smooth=False)
    ringt((0, 0, .72), 1.40, .07, rim)
    prim("cylinder", (0, 0, .70), (1.34, 1.34, .1), mat("dial", (.16, .055, .05), .4, .4, cracks=RED, cscale=.7, cw=.012, cemit=.9), radius=1, depth=1, vertices=72)
    for k in range(12):
        a = R(30 * k)
        o = prim("cube", (math.cos(a) * 1.13, math.sin(a) * 1.13, .77), (.24 if k % 3 == 0 else .13, .06, .04), rim, (0, 0, 30 * k), size=1)
    for k in range(8):
        a = R(22.5 + 45 * k)
        cone((math.cos(a) * 1.6, math.sin(a) * 1.6, .35), (math.cos(a) * 2.15, math.sin(a) * 2.15, .42), .18, .01, black(), 14)
    if op:
        ball((0, 0, .95), .50, glow((1, .10, .10), 7))
        for k in range(6):
            a = R(60 * k)
            o = lathe([(.02, .62), (.35, .5), (.56, .15), (.58, 0)], black(), -28, 28, 10, thick=.05)
            o.location, o.rotation_euler = (math.cos(a) * .62, math.sin(a) * .62, .75), (0, R(58), a)
    else:
        lathe([(.62, .74), (.60, 1.0), (.42, 1.28), (.02, 1.40)], lacquer(2, .02, 5))
        ringt((0, 0, .78), .64, .06, rim)
    shoot("b3_%d" % op)


def b4(op):
    foe(5.2, 5.0, 1.0)
    l = lacquer(1.0, .016, 4)
    a = 34 if op else 14
    # mâchoires : deux demi-coques qui s'ouvrent vers l'avant
    for s in (1, -1):
        o = lathe([(1.25 * math.sin(R(t)), 1.12 * math.cos(R(t))) for t in range(0, 93, 6)], l, n=56, thick=.1)
        o.scale = (1, 1, s)
        o.location, o.rotation_euler = (-.1, 0, 1.05), (0, R(-a * s), 0)
        for k in range(11):
            q = R(-75 + 15 * k)
            p = Vector((math.cos(q) * 1.18, math.sin(q) * 1.18, 0))
            c = o.rotation_euler.to_matrix()
            cone(c @ p + o.location, c @ (p + Vector((.02, 0, -.36 * s))) + o.location, .10, .005, mat("th", (.92, .82, .72), .3), 12)
        c = o.rotation_euler.to_matrix()
        for k in range(9):
            q = R(75 + 26 * k)
            p = Vector((math.cos(q) * .95, math.sin(q) * .95, .62 * s))
            cone(c @ p + o.location, c @ (p * 1.38) + o.location, .13, .005, black(), 12)
        if s == 1:
            for y in (-1, 1):
                p = c @ Vector((.86, y * .52, .66)) + o.location
                ball(p, (.14, .17, .10), glow(e=9), (0, -30, y * 30))
    ball((-.05, 0, 1.05), (.98, .98, .55 if op else .3), glow((1, .10, .12), 3.2 if op else 1.4))
    if op:
        ball((.35, 0, 1.12), .40, glow((1, .55, .35), 7))
    turnaround("b4%s" % ("o" if op else "c"), 8)


# ------------------------------------------------------------------ décor (neutre : teinté par chapitre dans le jeu)
def prop(w, h, cz, sm=48):
    reset(sm)
    key()
    camera(w, h, cz)
    catcher()


def stone(k=0): return mat("stone", (.53, .51, .48), .6, col2=(.42, .41, .39), nscale=1.6, bump=.35, bscale=6)


def pillar():
    prop(3.0, 3.6, .75)
    s = stone()
    prim("cylinder", (0, 0, .12), (.66, .66, .24), s, bevel=.05, radius=1, depth=1, vertices=40)
    lathe([(.50, .24), (.52, .30), (.45, .36), (.43, 1.35), (.46, 1.55), (.40, 1.62), (.02, 1.52)], s, n=96, wob=lambda a, t: 1 - .05 * abs(math.sin(a * 8)) * (0 < t < .9))
    ringt((0, 0, .34), .48, .05, gold(.05))
    rock((.62, -.42, .08), (.16, .13, .12), s, 3)
    shoot("pillar")


def wall(v):
    prop(4.2, 3.6, .3)
    s = stone()
    n = 4
    for i in range(n):
        t = (i - (n - 1) / 2) * .60
        h = (.86, .98, .92, .80)[i]
        p = (0, t, h / 2) if v else (t, 0, h / 2)
        prim("cube", p, (.70, .57, h) if v else (.57, .70, h), s, (0, 0, (1, -1.5, .5, 1.5)[i]), bevel=.05, size=1)
        prim("cube", (p[0], p[1], h + .03), (.76, .60, .10) if v else (.60, .76, .10), s, bevel=.03, size=1)
    shoot("wallv" if v else "wallh")


def vase(k):
    prop(1.8, 2.0, .4)
    por = mat("por", (.74, .71, .66), .2, coat=.7, col2=None)
    blue = mat("bl", (.30, .52, .62), .2, coat=.7)
    lathe([(.02, .02), (.18, 0), (.30, .20), (.34, .40), (.26, .60), (.13, .72), (.13, .80), (.18, .86)], por if k == 0 else blue, thick=.02)
    for z, r in ((.40, .345), (.60, .265)):
        ringt((0, 0, z), r, .018, gold(.1))
    shoot("vase%d" % k)


def plate(on):
    prop(2.6, 2.4, 0)
    s = stone()
    z = -.02 if on else .08
    prim("cylinder", (0, 0, z), (.98, .98, .10), s, bevel=.03, radius=1, depth=1, vertices=64)
    prim("cylinder", (0, 0, z + (.02 if on else .06)), (.74, .74, .10), s, bevel=.03, radius=1, depth=1, vertices=64)
    m = mat("in", (0, 0, 0), .9, emit=1.5, ecol=(1, .52, .10)) if on else mat("in", (.20, .17, .16), .5)
    ringt((0, 0, z + .08), .84, .045, m, sc=(1, 1, .5))
    ringt((0, 0, z + .115), .42, .035, m, sc=(1, 1, .5))
    for k in range(4):
        prim("cube", (math.cos(R(90 * k + 45)) * .60, math.sin(R(90 * k + 45)) * .60, z + .11), (.18, .05, .03), m, (0, 0, 90 * k + 45), size=1)
    shoot("plate%d" % on)


def lantern(on):
    prop(2.4, 3.6, .95)
    s = stone()
    lathe([(.02, 0), (.42, 0), (.44, .12), (.24, .20), (.16, .7), (.30, .84), (.34, .92)], s)
    ball((0, 0, 1.24), .30, glow((1, .56, .16), 4) if on else mat("g", (.45, .50, .55), .1, coat=1))
    for k in range(4):
        a = R(45 + 90 * k)
        tube([(math.cos(a) * .32, math.sin(a) * .32, .9), (math.cos(a) * .38, math.sin(a) * .38, 1.25), (math.cos(a) * .24, math.sin(a) * .24, 1.56)], .03, gold(.1))
    cone((0, 0, 1.54), (0, 0, 1.86), .36, .03, s)
    ball((0, 0, 1.9), .06, gold(.1))
    shoot("lantern%d" % on)


def sprout():
    prop(2.8, 3.4, .75)
    lathe([(.02, .1), (.44, .02), (.60, .22), (.62, .44), (.56, .56)], mat("por", (.74, .71, .66), .2, coat=.8, cracks=GOLDC, cscale=1.8, cw=.035, cemit=.6), thick=.05)
    ball((0, 0, .46), (.53, .53, .06), mat("soil", (.12, .07, .04), .9, bump=1, bscale=12))
    g = mat("leaf", (.12, .50, .10), .45, col2=(.32, .72, .16), nscale=3, emit=.12)
    tube([(0, 0, .45), (.05, 0, .8), (-.03, 0, 1.15), (.04, 0, 1.5)], .05, mat("tr", (.20, .30, .08), .6), lambda t: 1.1 - .6 * t)
    for k, (z, q) in enumerate(((.8, .42), (.95, .40), (1.12, .36), (1.28, .30), (1.42, .24), (1.5, .2))):
        a = R(137 * k)
        ball((math.cos(a) * q * .8, math.sin(a) * q * .8, z + .08), (q * .62, q * .30, .05), g, (0, -24, math.degrees(a)))
    ball((.04, 0, 1.62), (.12, .12, .15), glow((1, .78, .35), 4))
    shoot("sprout")


def arch():
    prop(3.6, 4.4, 1.2)
    s = stone()
    for x in (-1, 1):
        prim("cube", (x * .92, 0, .10), (.52, .56, .20), s, bevel=.04, size=1)
        prim("cube", (x * .92, 0, .85), (.36, .40, 1.4), s, bevel=.04, size=1)
    tube([(.92 * math.cos(R(a)), 0, 1.5 + .85 * math.sin(R(a))) for a in range(0, 181, 9)], .2, s)
    tube([(.70 * math.cos(R(a)), -.05, 1.5 + .66 * math.sin(R(a))) for a in range(0, 181, 9)], .035, gold(.6))
    for x in (-1, 1):
        tube([(x * .70, -.05, .2), (x * .70, -.05, 1.5)], .035, gold(.6))
    shoot("arch")


def small(name, w=1.0, h=1.0, cz=0.0):
    reset(48)
    key()
    camera(w, h, cz)


def coin():
    small("coin", .8, .8)
    rock((0, 0, 0), (.20, .16, .13), gold(.5), 5, .45, 2)
    shoot("coin")


def pearl():
    small("pearl", 1.3, 1.3)
    ball((0, 0, 0), .36, mat("p", (.75, .74, .76), .12, coat=1, emit=.12, ecol=(1, .9, .75)))
    shoot("pearl")


def heart():
    small("heart", 1.1, 1.1)
    m = mat("h", GOLDC, .2, .8, emit=.7, ecol=(1, .5, .12))
    for s in (-1, 1):
        ball((s * .14, .10, 0), (.19, .19, .15), m)
    o = cone((0, .06, 0), (0, -.34, 0), .30, .01, m)
    o.scale = (1, .55, 1)
    shoot("heart")


def weapons():
    """armes posées à plat, pointe vers +x"""
    por = mat("por", (.76, .74, .68), .16, coat=1)
    g = gold(.3)
    def shard():
        for y, k in ((0, 1), (-.20, .62), (.20, .62)):
            o = prim("ico_sphere", (0.04 * k, y, .05), (.42 * k, .10 * k, .08), por, smooth=False, subdivisions=1, radius=1)
        ringt((-.16, 0, .05), .13, .03, g, (0, 90, 0))
    def lance():
        cone((-.75, 0, 0), (.4, 0, 0), .04, .04, g)
        o = prim("ico_sphere", (.62, 0, 0), (.36, .13, .09), por, smooth=False, subdivisions=1, radius=1)
        ringt((.34, 0, 0), .085, .03, g, (0, 90, 0))
    def disc():
        ringt((0, 0, 0), .36, .075, por, sc=(1, 1, .6))
        ringt((0, 0, .02), .36, .03, g, sc=(1, 1, 1.6))
        for k in range(6):
            a = R(60 * k)
            cone((math.cos(a) * .40, math.sin(a) * .40, 0), (math.cos(a + .35) * .60, math.sin(a + .35) * .60, 0), .07, .005, por, 12)
    def bell():
        lathe([(.36, -.02), (.40, .02), (.30, .10), (.22, .34), (.12, .44), (.02, .46)], por)
        ringt((0, 0, .03), .38, .035, g)
        ringt((0, 0, .54), .09, .025, g, (90, 0, 0))
    for i, f in enumerate((shard, lance, disc, bell)):
        small("w", 2.0, 1.5, .1 if i == 3 else 0)
        por, g = mat("por", (.76, .74, .68), .16, coat=1), gold(.3)
        f()
        shoot("w%d" % i)


# ------------------------------------------------------------------ sols : image complète d'une arène, lumière cuite
AX, AY = 4.95, 9.15


def floor_cam():
    s = C.scene
    s.render.film_transparent = False
    c = bpy.data.cameras.new("c")
    c.type, c.ortho_scale, c.clip_end = "ORTHO", 28.8, 400
    o = bpy.data.objects.new("c", c)
    o.location = Vector((0, -math.cos(EL), math.sin(EL))) * 120
    o.rotation_euler = (math.pi / 2 - EL, 0, 0)
    C.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = 1024, 2048


def border(m, g, h=.34):
    for x in (-1, 1):
        prim("cube", (x * (AX + .19), 0, h / 2), (.38, AY * 2 + .76, h), m, bevel=.05, size=1)
        prim("cube", (0, x * (AY + .19), h / 2), (AX * 2 + .76, .38, h), m, bevel=.05, size=1)
        prim("cube", (x * (AX + .02), 0, .03), (.05, AY * 2, .08), g, size=1)
        prim("cube", (0, x * (AY + .02), .03), (AX * 2, .05, .08), g, size=1)
        for y in (-1, 1):
            prim("cube", (x * (AX + .19), y * (AY + .19), .3), (.72, .72, .6), m, bevel=.07, size=1)
            ball((x * (AX + .19), y * (AY + .19), .74), .20, g)


def tiles(m, sx, sy, gap=.05, off=0.0, seed=1, jit=.02, rot=.5, shape="cube", xr=AX, yr=AY):
    random.seed(seed)
    ny = int(yr * 2 / sy) + 1
    nx = int(xr * 2 / sx) + 2
    sy, sx2 = yr * 2 / ny, xr * 2 / round(xr * 2 / sx)
    bpy.ops.mesh.primitive_cube_add(size=1)
    b = C.object
    b.scale = (sx2 - gap, sy - gap, .3)
    bpy.ops.object.transform_apply(scale=True)
    link(b, m, False, .035)
    for j in range(ny):
        for i in range(-1, nx):
            x = -xr + (i + .5 + (off if j % 2 else 0)) * sx2
            if x > xr + sx2 * .49 or x < -xr - sx2 * .49:
                continue
            o = b.copy()
            C.collection.objects.link(o)
            o.location = (x, -yr + (j + .5) * sy, -.15 + random.uniform(-jit, jit))
            o.rotation_euler = (R(random.uniform(-rot, rot)), R(random.uniform(-rot, rot)), 0)
    b.location.z = -50


def pot(x, y, s, m, g):
    o = lathe([(.02, .02), (.32, 0), (.55, .35), (.60, .70), (.46, 1.05), (.25, 1.25), (.25, 1.38), (.33, 1.46)], m, thick=.03)
    o.location, o.scale = (x, y, 0), (s, s, s)
    r = ringt((x, y, .70 * s), .61 * s, .03 * s, g)


def floor(k):
    W = [((.80, .90, .95), .62), ((.95, .72, .60), .50), ((.78, .78, 1.0), .60), ((.60, .85, .95), .55), ((.95, .95, 1.0), .75)][k]
    reset(80, *W)
    floor_cam()
    sun = [((1, .93, .78), 2.6), ((1, .78, .52), 2.6), ((.98, .88, .92), 2.3), ((.80, .95, 1), 1.8), ((1, .96, .88), 2.3)][k]
    light("SUN", (-0.75, 0.45, 1.0), sun[0], sun[1], 0.10)
    g = gold(.10)
    random.seed(k + 3)
    ends = [(x, y) for y in (-1, 1) for x in (-1, 1)]
    if k == 0:                                          # céladon, mousse et jarres
        prim("plane", (0, 0, -.12), (40, 40, 1), mat("moss", (.07, .13, .06), .95, bump=1, bscale=5, col2=(.13, .20, .08), nscale=1.2))
        tiles(mat("cel", (.255, .40, .335), .32, coat=.35, rand=.13, col2=(.29, .43, .36), nscale=2.5, bump=.05), 1.24, 1.30)
        ringt((0, 0, .0), 2.1, .06, g, sc=(1, 1, .4))
        ringt((0, 0, .0), 2.35, .03, g, sc=(1, 1, .4))
        border(mat("bd", (.46, .50, .44), .6, bump=.3, col2=(.38, .44, .38)), g)
        por, cel = mat("p1", (.80, .78, .72), .2, coat=.7), mat("p2", (.16, .36, .32), .2, coat=.8)
        leaf = mat("lf", (.05, .20, .05), .8, col2=(.16, .34, .08), bump=1, bscale=9, nscale=3)
        for i in range(26):
            y = random.choice((-1, 1)) * random.uniform(10.6, 15.5)
            rock((random.uniform(-7, 7), y, .1), (random.uniform(.5, 1.3), random.uniform(.5, 1.1), random.uniform(.4, 1.1)), leaf, i, .5, 4)
        for x, y, s, m in ((-4.0, 10.5, 1.25, por), (-2.4, 11.0, .9, cel), (3.9, 10.8, 1.1, cel), (4.2, -10.7, 1.1, por), (-4.1, -10.8, 1.3, cel), (-2.7, -11.4, .8, por), (2.6, -11.6, .75, cel)):
            pot(x, y, s, m, g)
    elif k == 1:                                        # briques et braises
        prim("plane", (0, 0, -.25), (40, 40, 1), mat("ash", (.09, .05, .045), .95, bump=1, bscale=4, col2=(.16, .08, .06), cracks=(1, .22, .03), cscale=.8, cw=.02, cemit=4))
        tiles(mat("ter", (.40, .165, .105), .75, rand=.16, col2=(.46, .20, .13), nscale=3, bump=.35, bscale=9), 1.24, .62, .05, .5, 2, .02, .7)
        border(mat("bd", (.22, .11, .09), .7, bump=.5, col2=(.30, .15, .11)), g)
        por = mat("p", (.62, .28, .16), .6, bump=.2)
        blk = mat("pb", (.06, .05, .06), .3, coat=.6, cracks=GOLDC, cscale=1.4, cw=.03, cemit=.5)
        for i in range(30):
            y = random.choice((-1, 1)) * random.uniform(10.8, 15.5)
            rock((random.uniform(-7, 7), y, 0), (random.uniform(.3, .9), random.uniform(.3, .8), random.uniform(.3, .8)), mat("coal", (.04, .03, .03), .8, cracks=(1, .25, .03), cscale=1.6, cw=.03, cemit=5), i, .5, 3)
        for x, y, s, m in ((-3.9, 10.6, 1.25, blk), (-2.2, 10.9, .9, por), (2.6, 10.6, 1.0, por), (4.0, 11.0, 1.3, blk), (4.0, -10.7, 1.15, por), (-4.0, -10.8, 1.25, blk), (-2.3, -11.2, .8, por)):
            pot(x, y, s, m, g)
    elif k == 2:                                        # ardoise mauve, cadran gravé et rouages
        prim("plane", (0, 0, -.5), (40, 40, 1), mat("dk", (.07, .06, .10), .8, bump=.4))
        sl = mat("sl", (.255, .235, .36), .55, rand=.10, col2=(.29, .265, .395), nscale=2, bump=.2, bscale=7)
        tiles(sl, 1.65, 1.65, .045, 0, 3, .012, .3)
        eng = mat("eng", (.62, .52, .62), .35, .5)
        for r, w in ((4.3, .045), (3.0, .03)):
            ringt((0, 0, .02), r, w, eng, sc=(1, 1, .3))
        for i in range(60):
            a = R(6 * i)
            q = 4.02 if i % 5 else 3.86
            prim("cube", (math.cos(a) * q, math.sin(a) * q, .02), (.22 if i % 5 else .5, .035 if i % 5 else .07, .03), eng if i % 5 else g, (0, 0, 6 * i), size=1)
        border(mat("bd", (.30, .27, .40), .5, bump=.2, col2=(.36, .33, .46)), g)
        br = mat("br", (.62, .36, .18), .35, .95, bump=.1)
        st = mat("stl", (.30, .30, .40), .35, .9)
        for x, y, r, m, z in ((-4.0, 12.2, 2.3, br, .1), (.2, 11.5, 1.45, st, .25), (3.7, 12.6, 2.2, br, .1), (-3.8, -12.4, 2.4, st, .1), (.3, -11.6, 1.5, br, .3), (4.1, -12.2, 2.2, br, .1)):
            ringt((x, y, z), r * .82, r * .10, m, sc=(1, 1, .8))
            n = int(r * 9)
            for i in range(n):
                a = i / n * math.tau
                prim("cube", (x + math.cos(a) * r * .97, y + math.sin(a) * r * .97, z), (r * .16, r * .13, .26), m, (0, 0, math.degrees(a)), bevel=.02, size=1)
            for i in range(5):
                a = i / 5 * math.tau
                cone((x, y, z), (x + math.cos(a) * r * .8, y + math.sin(a) * r * .8, z), r * .06, r * .06, m, 12)
            ball((x, y, z), (r * .2, r * .2, r * .16), g)
    elif k == 3:                                        # bassin : dalles hexagonales au ras de l'eau
        wat = mat("wat", (.012, .075, .085), .04, bump=.12, bscale=1.3)
        prim("plane", (0, 0, -.09), (40, 40, 1), wat)
        hx = mat("hx", (.085, .215, .235), .35, coat=.3, rand=.16, col2=(.11, .25, .265), nscale=2, bump=.15)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.80, depth=.3)
        b = link(C.object, hx, False, .04)
        for j in range(17):
            for i in range(-4, 5):
                x, y = i * 1.45 + (.725 if j % 2 else 0), -9.6 + j * 1.2
                if abs(x) > AX + .35 or abs(y) > AY + .2:
                    continue
                o = b.copy()
                C.collection.objects.link(o)
                o.location = (x, y, -.15 + random.uniform(-.025, .012))
                o.rotation_euler = (R(random.uniform(-.5, .5)), R(random.uniform(-.5, .5)), 0)
        b.location.z = -50
        border(mat("bd", (.14, .28, .30), .45, bump=.2, col2=(.18, .33, .34)), g)
        pad = mat("pad", (.05, .24, .12), .45, col2=(.09, .32, .15))
        fl = mat("fl", (.95, .70, .72), .5, emit=.15)
        for i in range(34):
            x, y, r = random.uniform(-7, 7), random.choice((-1, 1)) * random.uniform(10.3, 16), random.uniform(.35, .85)
            a = random.uniform(0, 360)
            o = lathe([(.02, 0), (.7, 0), (1, .05)], pad, 14, 346, 40)
            o.location, o.scale, o.rotation_euler = (x, y, -.06), (r, r, 1), (0, 0, R(a))
            if i % 5 == 0:
                for q in range(8):
                    b2 = R(45 * q)
                    ball((x + math.cos(b2) * .2, y + math.sin(b2) * .2, .14), (.2, .09, .05), fl, (0, -38, 45 * q))
                ball((x, y, .12), .08, g)
        lan = glow((1, .62, .25), 5)
        for x, y in ((-4.2, 11), (4.3, 11.4), (-4, -11.2), (3.8, -11)):
            lathe([(.40, 0), (.44, .3), (.36, .6)], lan).location = (x, y, 0)
            prim("cylinder", (x, y, .0), (.55, .55, .08), black(), radius=1, depth=1)
            light("POINT", None, (1, .6, .25), 60, .3, (x, y, .9))
    else:                                               # porcelaine blanche fendue, recollée à l'or
        prim("plane", (0, 0, -.3), (40, 40, 1), mat("wh", (.46, .45, .46), .5, bump=.1))
        prim("cube", (0, 0, -.15), (AX * 2, AY * 2, .3), mat("sl", (.47, .465, .475), .3, coat=.35, cracks=(1, .56, .14), cscale=.42, cw=.0085, cemit=.35, col2=(.43, .43, .445), nscale=.8), size=1)
        border(mat("bd", (.60, .59, .59), .35, coat=.4), g)
        sh = mat("sh", (.72, .71, .70), .2, coat=.8, cracks=GOLDC, cscale=1.2, cw=.02, cemit=.3)
        for i in range(44):
            x, y = random.uniform(-7, 7), random.choice((-1, 1)) * random.uniform(10.3, 15.5)
            a0 = random.uniform(0, 300)
            r = random.uniform(.5, 1.5)
            o = lathe([(r * math.sin(R(t)), r * math.cos(R(t))) for t in range(25, 95, 8)], sh, a0, a0 + random.uniform(40, 130), 16, thick=.05)
            o.location = (x, y, -r * .25)
            o.rotation_euler = (R(random.uniform(-40, 40)), R(random.uniform(-40, 40)), 0)
    shoot("floor%d" % k)


SPR = {
    **{"h%d" % t: (lambda t=t: hero(t)) for t in range(3)}, **{"big%d" % t: (lambda t=t: hero_big(t)) for t in range(3)},
    "gro": gro, "cra": cra, "gad": gad, "bel": bel, "bou": bou, "mor": mor, "tis": tis, "thi": thi, "bet": bet, "tot": tot,
    "b1": b1, "b2": b2, "b30": lambda: b3(0), "b31": lambda: b3(1), "b40": lambda: b4(0), "b41": lambda: b4(1),
    "pillar": pillar, "wallh": lambda: wall(0), "wallv": lambda: wall(1), "vase0": lambda: vase(0), "vase1": lambda: vase(1),
    "plate0": lambda: plate(0), "plate1": lambda: plate(1), "lantern0": lambda: lantern(0), "lantern1": lambda: lantern(1),
    "sprout": sprout, "arch": arch, "coin": coin, "pearl": pearl, "heart": heart, "weapons": weapons,
    **{"floor%d" % k: (lambda k=k: floor(k)) for k in range(5)},
}
for n in NAMES or SPR:
    SPR[n]()
