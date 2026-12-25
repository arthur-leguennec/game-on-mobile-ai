"""Colosse - sculpture et rendu des pieces articulees des geants.
Usage : blender -b -t 2 -P art/giant.py -- <dossier> <geant 0-4> [<piece> ...]
Unite : le metre. Chaque piece est modelee dans la pose de repos du geant (sol a z = 0, visage vers +x),
puis rendue seule, en orthographique, a basse definition (PX par metre) : le jeu y ajoute un grain
haute definition repetable (art/pack.py) pour que la matiere tienne de tres pres comme de tres loin.
"""
import bpy, sys, math, os, time
import numpy as np
from mathutils import Vector, noise

args = sys.argv[sys.argv.index("--") + 1:]
OUT, GI = args[0], int(args[1])
ONLY = args[2:]
PX = 15
rng = np.random.default_rng(40 + GI)

# lumiere : (couleur soleil, force, couleur ciel, force ciel, contre-jour couleur, force)
LIGHT = [
    ((1, .86, .60), 5.2, (.36, .52, .72), .46, (.75, .95, .85), 1.4),
    ((1, .62, .42), 3.6, (.42, .30, .46), .60, (1, .45, .25), 2.4),
    ((1, .95, .88), 3.6, (.55, .72, .95), .80, (.75, .9, 1), 1.6),
    ((1, .84, .55), 4.2, (.50, .62, .66), .60, (1, .75, .45), 1.8),
    ((.70, .76, 1), 2.9, (.20, .18, .46), .62, (1, .62, .72), 2.6),
][GI]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = 12
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 2
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value = (*LIGHT[2], 1)
    b.inputs[1].default_value = LIGHT[3]
    sun((50, -46, 0), LIGHT[0], LIGHT[1], .12)      # haut-gauche, cote camera
    sun((-62, 44, 0), LIGHT[4], LIGHT[5], .3)       # contre-jour a droite


def sun(rot, col, power, angle):
    l = bpy.data.lights.new("s", "SUN")
    l.color, l.energy, l.angle = col, power, angle
    o = bpy.data.objects.new("s", l)
    o.rotation_euler = [math.radians(a) for a in rot]
    bpy.context.collection.objects.link(o)


# ------------------------------------------------------------------ volumes
def ell(c, r, rot=0):
    """ellipsoide (centre x,y,z ; rayons ; rotation dans le plan de l'ecran en degres)"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1, location=c, rotation=(0, -math.radians(rot), 0))
    o = bpy.context.object
    o.scale = r
    return [o]


def cap(a, b, r0, r1, n=9, flat=.85):
    """membre effile de a vers b"""
    out = []
    for i in range(n + 1):
        t = i / n
        r = r0 + (r1 - r0) * t
        p = [a[k] + (b[k] - a[k]) * t for k in range(3)]
        out += ell(p, (r, r * flat, r))
    return out


def chain(pts, rs, n=5):
    o = []
    for i in range(len(pts) - 1):
        o += cap(pts[i], pts[i + 1], rs[i], rs[i + 1], n)
    return o


def box(c, r, rot=0, bev=.18):
    bpy.ops.mesh.primitive_cube_add(size=2, location=c, rotation=(0, -math.radians(rot), 0))
    o = bpy.context.object
    o.scale = r
    m = o.modifiers.new("b", "BEVEL")
    m.width, m.segments = bev * min(r), 3
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return [o]


def cone(a, b, r0, r1=0, v=6):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r0, radius2=r1, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return [o]


def disc(c, r, h, v=48, teeth=0):
    """roue dentee vue de face (axe y)"""
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h, location=c, rotation=(math.pi / 2, 0, 0))
    o = [bpy.context.object]
    for i in range(teeth):
        a = i / teeth * math.tau
        o += box((c[0] + math.cos(a) * r, c[1], c[2] + math.sin(a) * r), (r * .1, h * .5, r * .13), math.degrees(a), .1)
    return o


def fuse(obs, voxel=.55, smooth=2):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.convert(target="MESH")
    if len(obs) > 1:
        bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m = o.modifiers.new("r", "REMESH")
    m.mode, m.voxel_size = "VOXEL", voxel
    if smooth:
        s = o.modifiers.new("s", "SMOOTH")
        s.iterations, s.factor = smooth, .5
    bpy.ops.object.convert(target="MESH")
    return bpy.context.object


def sculpt(o, fn):
    """deplace chaque sommet : fn(p, normale) -> nouvelle position"""
    me = o.data
    ns = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, ns):
        v.co = fn(v.co, n)
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    return o


# ------------------------------------------------------------------ matieres
class Mat:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.b = s.t.nodes["Principled BSDF"]
        s.tc = s.n("ShaderNodeTexCoord").outputs["Object"]
        s.b.inputs["Roughness"].default_value = .85

    def n(s, kind, **inp):
        n = s.t.nodes.new(kind)
        for k, v in inp.items():
            (n.inputs[k.replace("_", " ")] if k.replace("_", " ") in n.inputs else n.inputs[int(k[1:])]).default_value = v
        return n

    def l(s, a, b):
        s.t.links.new(a, b)

    def noise(s, scale, det=4, stretch=None):
        n = s.n("ShaderNodeTexNoise", Scale=scale, Detail=det)
        v = s.tc
        if stretch:
            mp = s.n("ShaderNodeMapping", Scale=stretch)
            s.l(v, mp.inputs[0]); v = mp.outputs[0]
        s.l(v, n.inputs["Vector"])
        return n.outputs["Fac"]

    def voro(s, scale, feat="DISTANCE_TO_EDGE", rnd=1):
        n = s.n("ShaderNodeTexVoronoi", Scale=scale, Randomness=rnd)
        n.feature = feat
        s.l(s.tc, n.inputs["Vector"])
        return n.outputs["Distance"]

    def ramp(s, fac, *stops):
        r = s.n("ShaderNodeValToRGB")
        e = r.color_ramp.elements
        while len(e) < len(stops):
            e.new(.5)
        for x, (p, c) in zip(e, stops):
            x.position = p
            x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        s.l(fac, r.inputs["Fac"])
        return r.outputs["Color"]

    def mix(s, f, a, b, mode="MIX"):
        n = s.t.nodes.new("ShaderNodeMixRGB")
        n.blend_type = mode
        for i, v in ((0, f), (1, a), (2, b)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v if i == 0 else (v, v, v, 1)
            elif isinstance(v, tuple):
                n.inputs[i].default_value = (*v, 1)
            else:
                s.l(v, n.inputs[i])
        return n.outputs[0]

    def math(s, op, a, b=0.0, clamp=False):
        n = s.t.nodes.new("ShaderNodeMath")
        n.operation, n.use_clamp = op, clamp
        for i, v in ((0, a), (1, b)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                s.l(v, n.inputs[i])
        return n.outputs[0]

    def up(s):
        g = s.n("ShaderNodeNewGeometry")
        x = s.n("ShaderNodeSeparateXYZ")
        s.l(g.outputs["Normal"], x.inputs[0])
        s.point = g.outputs["Pointiness"]
        return x.outputs["Z"]

    def bump(s, h, strength=.6, dist=1.0):
        b = s.n("ShaderNodeBump", Strength=strength, Distance=dist)
        s.l(h, b.inputs["Height"]); s.l(b.outputs[0], s.b.inputs["Normal"])

    def color(s, c):
        s.l(c, s.b.inputs["Base Color"])

    def glow(s, col, fac, power):
        s.b.inputs["Emission Color"].default_value = (*col, 1)
        s.l(s.math("MULTIPLY", fac, power), s.b.inputs["Emission Strength"])


def ao(m, c, dist=6, dark=.35):
    n = m.n("ShaderNodeAmbientOcclusion", Distance=dist)
    n.samples = 2
    return m.mix(1, c, m.ramp(n.outputs["AO"], (0, dark), (.85, 1.0)), "MULTIPLY")


def mat_moss():
    m = Mat("moss")
    up = m.up()
    st = m.ramp(m.noise(.09), (.32, (.085, .080, .085)), (.5, (.20, .17, .14)), (.70, (.40, .32, .22)))
    st = m.mix(.5, st, m.ramp(m.point, (.44, .32), (.54, 1.25)), "MULTIPLY")
    cr = m.ramp(m.voro(.16), (0, .3), (.06, 1.0))
    st = m.mix(.6, st, cr, "MULTIPLY")
    mo = m.ramp(m.noise(.35), (.30, (.022, .070, .035)), (.52, (.060, .145, .040)), (.72, (.20, .245, .045)))
    f = m.math("ADD", up, m.math("MULTIPLY", m.math("SUBTRACT", m.noise(.13), .5), 2.1))
    f = m.ramp(f, (.30, 0.0), (.52, 1.0))
    m.color(ao(m, m.mix(f, st, mo)))
    m.bump(m.noise(.7, 5), .55, 1.2)
    return m.m


def mat_lava():
    m = Mat("lava")
    up = m.up()
    st = m.ramp(m.noise(.12), (.32, (.040, .030, .044)), (.55, (.105, .080, .102)), (.72, (.21, .16, .175)))
    st = m.mix(.55, st, m.ramp(m.point, (.45, .4), (.54, 1.5)), "MULTIPLY")
    ash = m.ramp(m.noise(.4), (.3, (.20, .165, .18)), (.7, (.36, .31, .31)))
    f = m.ramp(m.math("ADD", up, m.math("MULTIPLY", m.math("SUBTRACT", m.noise(.2), .5), 1.2)), (.62, 0.0), (.82, .75))
    m.color(m.mix(f, st, ash))
    big = m.ramp(m.voro(.085), (.0, 1.0), (.035, .75), (.07, 0.0))
    sm = m.ramp(m.voro(.26), (.0, .45), (.02, .0))
    hot = m.math("MULTIPLY", m.math("ADD", big, sm, True), m.ramp(m.noise(.055, 3), (.53, 0.0), (.66, 1.0)))
    m.glow((1, .20, .02), hot, 3.4)
    m.bump(m.noise(.9, 5), .7, 1.0)
    return m.m


def mat_ice():
    m = Mat("ice")
    up = m.up()
    fur = m.noise(.55, 7, (1.6, 1.6, .16))
    st = m.ramp(fur, (.32, (.16, .27, .40)), (.46, (.48, .62, .74)), (.60, (.86, .92, .96)))
    dk = m.ramp(m.noise(.05, 3), (.38, (.50, .56, .70)), (.6, (1, 1, 1)))
    st = m.mix(1, st, dk, "MULTIPLY")
    f = m.ramp(m.math("ADD", up, m.math("MULTIPLY", m.math("SUBTRACT", m.noise(.2), .5), .8)), (.35, 0.0), (.6, 1.0))
    m.color(ao(m, m.mix(f, st, (.93, .96, 1.0)), 7, .4))
    m.bump(fur, .9, 1.6)
    return m.m


def mat_crystal():
    m = Mat("crystal")
    m.color(m.ramp(m.noise(.2), (.3, (.05, .34, .52)), (.7, (.34, .80, .90))))
    m.b.inputs["Roughness"].default_value = .15
    m.glow((.10, .62, .85), m.ramp(m.noise(.15), (.3, .1), (.7, 1.0)), .35)
    return m.m


def mat_bronze(k=0):
    m = Mat("bronze%d" % k)
    up = m.up()
    base = [((.20, .095, .035), (.42, .22, .07), (.70, .42, .15)), ((.10, .06, .04), (.20, .12, .07), (.36, .22, .12))][k]
    st = m.ramp(m.noise(.18), (.3, base[0]), (.52, base[1]), (.74, base[2]))
    st = m.mix(.6, st, m.ramp(m.point, (.46, .35), (.53, 1.5)), "MULTIPLY")
    pat = m.ramp(m.noise(.45), (.3, (.045, .20, .18)), (.65, (.20, .46, .38)))
    f = m.ramp(m.math("ADD", m.math("MULTIPLY", up, .45), m.noise(.10, 7)), (.52, 0.0), (.66, .92))
    br = m.n("ShaderNodeTexBrick", Scale=.042)
    br.inputs["Mortar Size"].default_value = .008
    mp = m.n("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (math.pi / 2, 0, 0)
    m.l(m.tc, mp.inputs[0]); m.l(mp.outputs[0], br.inputs["Vector"])
    seam = m.ramp(br.outputs["Fac"], (0, 1.0), (1, .25))
    m.color(ao(m, m.mix(1, m.mix(f, st, pat), seam, "MULTIPLY"), 6, .3))
    m.b.inputs["Metallic"].default_value = .25
    m.b.inputs["Roughness"].default_value = .5
    m.bump(m.mix(.8, m.noise(.5, 6), seam), .5, .7)
    return m.m


def mat_night():
    m = Mat("night")
    up = m.up()
    nb = m.noise(.035, 6)
    c = m.ramp(nb, (.34, (.012, .016, .070)), (.48, (.040, .034, .150)), (.60, (.150, .060, .240)), (.72, (.42, .16, .32)))
    c = m.mix(.5, c, m.ramp(m.point, (.46, .5), (.54, 1.4)), "MULTIPLY")
    m.color(ao(m, c, 8, .4))
    g = m.n("ShaderNodeLayerWeight", Blend=.28)
    rim = m.ramp(g.outputs["Facing"], (.45, 0.0), (1, .55))
    neb = m.ramp(nb, (.50, 0.0), (.78, .28))
    m.glow((.52, .40, 1.0), m.math("ADD", rim, neb), .75)
    m.bump(m.noise(.4, 7), .35, 1)
    return m.m


def mat_gold(em=3.0):
    m = Mat("gold")
    m.color(m.ramp(m.noise(.3), (.3, (.8, .5, .2)), (.7, (1, .8, .45))))
    m.glow((1, .70, .32), m.ramp(m.noise(.12), (.35, .15), (.65, 1.0)), em)
    return m.m


def mat_flat(name, col, rough=.8, em=0):
    m = Mat(name)
    m.b.inputs["Base Color"].default_value = (*col, 1)
    m.b.inputs["Roughness"].default_value = rough
    if em:
        m.b.inputs["Emission Color"].default_value = (*col, 1)
        m.b.inputs["Emission Strength"].default_value = em
    return m.m


# ------------------------------------------------------------------ surfaces
def surf(kind):
    off = Vector((GI * 17.3, 4.1, 9.7))

    def stone(p, n):
        q = p / 13 + off
        d, _ = noise.voronoi(q)
        e = d[1] - d[0]
        h = 2.1 * min(e * 2.6, 1) - 1.3 + 1.5 * noise.fractal(p / 9 + off, .9, 2.1, 4)
        h += .55 * min((lambda f: f[1] - f[0])(noise.voronoi(p / 4.6 + off)[0]) * 3, 1)
        return p + n * h

    def basalt(p, n):
        d, pt = noise.voronoi(p / 11 + off)
        c = noise.cell(pt[0] * 5)
        h = 3.0 * (c - .4) + 1.6 * min((d[1] - d[0]) * 3.5, 1) - 1.2
        d2, pt2 = noise.voronoi(p / 4.4 + off)
        h += 1.1 * noise.cell(pt2[0] * 7) + .9 * min((d2[1] - d2[0]) * 3, 1)
        return p + n * h

    def fur(p, n):
        q = Vector((p.x / 4.2, p.y / 4.2, p.z / 19)) + off
        h = 2.3 * noise.fractal(q, .8, 2.2, 5) + 1.2 * noise.noise(p / 16 + off)
        s = p + n * h
        s.z -= max(0, .4 - n.z) * 1.7 * max(0, noise.noise(Vector((p.x / 1.7, p.y / 1.7, p.z / 14)) + off) + .25)
        return s

    def plate(p, n):
        return p + n * (.35 * noise.fractal(p / 14 + off, 1, 2, 3))

    def silk(p, n):
        w = math.sin(p.z * .42 + p.x * .20 + 3 * noise.noise(p / 17 + off))
        return p + n * (1.3 * noise.fractal(p / 13 + off, 1, 2, 4) + .85 * w + .8 * noise.fractal(p / 5 + off, .9, 2, 4))

    return dict(stone=stone, basalt=basalt, fur=fur, plate=plate, silk=silk)[kind]


KIND = ["stone", "basalt", "fur", "plate", "silk"][GI]
SURF = surf(KIND)


def main_mat():
    return [mat_moss, mat_lava, mat_ice, mat_bronze, mat_night][GI]()


def body(obs, extra=None, flat=None, voxel=.55):
    o = fuse(obs, voxel)

    def f(p, n):
        q = SURF(p, n)
        if extra:
            q = extra(q, n)
        if flat:                                    # plateau : le replat ou est bati le village
            x0, x1, z = flat
            k = max(0, min(1, (q.x - x0) / 5)) * max(0, min(1, (x1 - q.x) / 5))
            lim = z + .5 * noise.noise(q / 5)
            if q.z > lim:
                q.z = lim + (q.z - lim) * (1 - k * .93)
        return q
    sculpt(o, f)
    o.data.materials.clear()
    o.data.materials.append(main_mat())
    o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
    return o


def dent(c, r, depth):
    c = Vector(c)

    def f(p, n):
        d = math.hypot(p.x - c.x, p.z - c.z) / r
        if d < 1.6 and p.y < -4:
            p = p + Vector((0, depth * math.exp(-(d * 1.15) ** 4), 0))
            p = p + Vector((0, -depth * .35 * math.exp(-((d - 1.25) * 3.2) ** 2), 0))
        return p
    return f


def seq(*fs):
    def f(p, n):
        for g in fs:
            p = g(p, n)
        return p
    return f


def add(obs, m, smooth=True, warp=None):
    for o in obs:
        bpy.context.view_layer.objects.active = o
        o.data.materials.clear()
        o.data.materials.append(m)
        for p in o.data.polygons:
            p.use_smooth = smooth


# ------------------------------------------------------------------ les cinq corps
# articulations partagees avec le jeu (game/data.js)
def J(k):
    return JOINTS[GI][k]


JOINTS = [
    dict(hip=(-6, 70), knee=(8, 42), ankle=(2, 11), pelvis=(-4, 72), neck=(20, 126), sh=(11, 120), elbow=(18, 88), wrist=(30, 57)),
    dict(hip=(-6, 60), knee=(10, 36), ankle=(2, 11), pelvis=(-4, 62), neck=(26, 112), sh=(14, 110), elbow=(22, 78), wrist=(34, 48)),
    dict(hip=(-6, 78), knee=(7, 46), ankle=(1, 11), pelvis=(-4, 80), neck=(22, 136), sh=(12, 130), elbow=(18, 92), wrist=(27, 56)),
    dict(hip=(-5, 70), knee=(7, 42), ankle=(1, 11), pelvis=(-3, 72), neck=(18, 128), sh=(11, 120), elbow=(18, 88), wrist=(30, 58)),
    dict(hip=(-6, 80), knee=(7, 48), ankle=(1, 11), pelvis=(-4, 82), neck=(20, 142), sh=(11, 136), elbow=(17, 100), wrist=(27, 66)),
]


def v3(k, y):
    x, z = J(k)
    return (x, y, z)


def torso():
    px, pz = J("pelvis"); nx, nz = J("neck"); sx, sz = J("sh")
    W = [1, 1.16, 1, .96, .86][GI]
    h = nz - pz
    obs = ell((px, 0, pz + 1), (20 * W, 16, 14)) + ell((px + 6, 0, pz + h * .34), (23 * W, 20, h * .42)) \
        + ell((px + 4, 0, pz + h * .74), (29 * W, 22, h * .42)) + ell((px - 11, 0, pz + h * .90), (25 * W, 20, h * .37)) \
        + ell((sx, -7, sz), (15 * W, 13, 14)) + cap((px + 8, 0, nz - 8), (nx + 2, 0, nz + 1), 15, 12, 4)
    top = {0: 138, 1: 124, 2: 149, 3: 139, 4: 154}[GI]
    if GI == 3:
        obs += box((px - 9, 0, top - 9), (24, 17, 8), 0, .3) + disc((px + 6, -15, pz + h * .42), 13, 14, 48, 0)
    o = body(obs, None, (px - 34, px + 10, top))
    if GI == 0:
        pass
    if GI == 1:
        for x, z, l, a in ((-33, 92, 13, 160), (-35, 104, 15, 150), (-31, 80, 10, 175)):
            c = math.radians(a)
            add([body(cone((x + 6, -4, z), (x + 6 + math.cos(c) * l, -8, z + math.sin(c) * l), 5.5, .6, 7), None, None, .5)], main_mat())
    if GI == 2:
        cr = mat_crystal()
        for x, z, l, a, r in ((-25, 122, 15, 140, 2.8), (-29, 128, 13, 160, 2.2), (-22, 134, 13, 122, 2.2), (-22, 104, 12, 172, 2.0)):
            c = math.radians(a)
            add(cone((x + 2, -6, z), (x + 2 + math.cos(c) * l, -11, z + math.sin(c) * l), r, r * .5, 6), cr, False)
    if GI == 3:
        g, dk = mat_bronze(0), mat_bronze(1)
        c = (px + 6, -21, pz + h * .42)
        add(disc((c[0], -20.5, c[2]), 11.5, 3, 48, 0), dk)
        add(disc((c[0] - 1, -22.5, c[2] + 1), 7.5, 2, 48, 14), g)
        add(disc((c[0] + 6.5, -22, c[2] - 5), 3.6, 2, 32, 9), g)
        for i in range(26):                                                  # rivets
            a = i / 26 * math.tau
            add(ell((c[0] + math.cos(a) * 13, -20.6, c[2] + math.sin(a) * 13), (.7, .7, .7)), g)
        gl = mat_flat("fen", (1, .62, .2), .5, 2.2)
        for i in range(5):
            add(disc((px - 22 + i * 4.4, -20.5 + abs(i - 2) * .6, pz + h * .80), 1.25, 2.2, 24), gl)
    if GI == 4:
        g = mat_gold(1.6)
        for i in range(7):
            t = i / 6
            add(ell((px - 20 + t * 34, -20 + 4 * abs(t - .5), pz + h * (.70 + .12 * math.sin(t * 3.1))), (.9, .9, .9)), g)
    return o


def head():
    nx, nz = J("neck")
    x, z = nx + 16, nz + 12
    eye = (x + 9.5, 0, z + .5)
    if GI == 0:
        obs = cap((nx - 2, 0, nz + 1), (x, 0, z), 12, 15, 4) + ell((x, 0, z), (19, 15, 17)) + ell((x + 8, 0, z - 10), (15, 13, 9)) \
            + ell((x + 12, -6, z + 6.5), (9, 9, 4), -8) + ell((x + 19, 0, z - 3.5), (5.2, 5, 7), 12) + ell((x - 8, -13, z - 1), (4, 4, 7), 14) \
            + ell((x + 15, -2, z - 12), (8, 9, 3.5))
        body(obs, dent(eye, 5.2, 7))
        add([body(cone((x - 9, -3, z + 13), (x - 17, -5, z + 29), 4.6, 1.6, 8), None, None, .4)], main_mat())
        add([body(cone((x + 4, -6, z + 14), (x + 1, -9, z + 27), 3.8, 1.2, 8), None, None, .4)], main_mat())
    if GI == 1:
        obs = cap((nx - 2, 0, nz + 1), (x, 0, z), 13, 15, 4) + ell((x, 0, z), (19, 17, 14)) + ell((x + 9, 0, z - 9), (18, 15, 9)) \
            + ell((x + 12, -7, z + 5.5), (12, 9, 4), -14) + ell((x + 21, 0, z - 4), (6, 6, 5))
        body(obs, dent(eye, 4.8, 7))
        for dx, dy, s in ((-4, -11, 1), (6, 6, .8)):
            pts = [(x + dx, dy, z + 9), (x + dx - 3, dy - 4, z + 20), (x + dx + 6, dy - 6, z + 30), (x + dx + 17, dy - 6, z + 34)]
            add([body(chain([tuple(p) for p in pts], [6 * s, 4.6 * s, 3 * s, 1 * s], 7), None, None, .5)], main_mat())
        for i in range(4):
            add([body(cone((x + 10 + i * 4.2, -9, z - 12), (x + 10.6 + i * 4.4, -11, z - 5.5), 1.7, .3, 6), None, None, .3)], main_mat())
    if GI == 2:
        obs = cap((nx - 2, 0, nz + 1), (x, 0, z), 13, 15, 4) + ell((x, 0, z + 1), (18, 15, 18)) + ell((x + 7, 0, z - 10), (13, 12, 13)) \
            + chain([(x + 9, 0, z - 14), (x + 11, 0, z - 26), (x + 7, 0, z - 40)], [11, 8.5, 2.5], 6) + ell((x + 13, -6, z + 7), (9, 9, 4.5), -6) \
            + ell((x + 18, 0, z - 4), (5, 5, 6))
        body(obs, dent(eye, 4.8, 6))
        iv = mat_flat("ivoire", (.60, .50, .34), .5)
        for dy, s in ((-13, 1), (4, .8)):
            pts = [(x + 5, dy, z - 9), (x + 8, dy - 4, z - 16), (x + 14, dy - 6, z - 21), (x + 21, dy - 7, z - 22), (x + 27, dy - 6, z - 18), (x + 30, dy - 5, z - 11)]
            o = fuse(chain(pts, [3.2 * s, 3.1 * s, 2.8 * s, 2.3 * s, 1.6 * s, .5 * s], 9), .4, 4)
            add([o], iv)
        cr = mat_crystal()
        for dx, a, l in ((-12, 118, 10), (-5, 102, 14), (3, 88, 12)):
            c = math.radians(a)
            add(cone((x + dx, -4, z + 13), (x + dx + math.cos(c) * l, -6, z + 14 + math.sin(c) * l), 2.4, 1.1, 6), cr, False)
    if GI == 3:
        obs = cap((nx - 2, 0, nz + 1), (x - 2, 0, z), 10, 13, 4) + box((x, 0, z), (16, 13, 14), 0, .45) + box((x + 6, 0, z - 13), (13, 11, 5), 4, .4) \
            + box((x + 9, -4, z + 8), (11, 11, 3), -6, .4) + box((x + 17, 0, z - 3), (3, 4, 7), 8, .5) + ell((x - 1, 0, z + 13), (13, 12, 7))
        body(obs, dent(eye, 5, 6), None, .5)
        g, dk = mat_bronze(0), mat_bronze(1)
        add(disc((x - 6, -14.5, z - 1), 5, 3, 32, 12), g)
        add(disc((x - 6, -16.4, z - 1), 2.2, 1, 24), dk)
        add([fuse(cap((x - 3, 0, z + 18), (x - 3, 0, z + 27), 1.6, 1.3, 4), .3)], g)          # couronne : une cloche
        bell = chain([(x - 3, 0, z + 36), (x - 3, 0, z + 32), (x - 3, 0, z + 27), (x - 3, 0, z + 25)], [2, 4.5, 5.6, 7], 6)
        o = fuse(bell, .35, 3); add([o], g)
        for i in range(6):
            add(ell((x + 1 + i * 2.8, -10.8 + i * .25, z - 12), (.7, .7, .7)), g)
    if GI == 4:
        obs = cap((nx - 3, 0, nz), (x - 2, 0, z), 10, 12, 4) + ell((x, 0, z), (16, 14, 16)) + ell((x + 7, 0, z - 8), (11, 11, 9)) \
            + ell((x + 11, -5, z + 6), (8, 8, 3.4), -10) + ell((x + 15.5, 0, z - 3), (3.6, 4, 5.4), 10) \
            + chain([(x - 8, 0, z + 9), (x - 20, 0, z + 2), (x - 27, 0, z - 14), (x - 30, 0, z - 32)], [11, 9.5, 7, 2], 7)
        body(obs, dent(eye, 4.6, 5.5))
        for s, dy in ((1, -8), (.86, 5)):                                                   # ramure-lanterne
            bx, bz = x - 1, z + 12
            br = [[(0, 0), (-5, 10), (-3, 21), (4, 31)], [(-5, 10), (-15, 17), (-19, 28)], [(-3, 21), (-10, 30), (-11, 39)], [(-1, 24), (10, 27), (16, 36)]]
            for j, p in enumerate(br):
                pts = [(bx + a * s, dy - 3 * k, bz + b * s) for k, (a, b) in enumerate(p)]
                rs = [2.7, 2.1, 1.5, .7][j > 0:][:len(pts)]
                add([body(chain(pts, rs, 6), None, None, .4)], main_mat())
                add(ell(pts[-1], (1.7, 1.7, 1.7)), mat_gold(5))


def thigh():
    a, b = v3("hip", -6), v3("knee", -8)
    r = [(15, 11.5), (17, 13), (15, 12), (13, 10), (13, 9.5)][GI]
    obs = cap(a, b, *r)
    if GI == 3:
        obs = cap(a, b, 11, 9) + disc((a[0], -10, a[2]), 13, 14) + disc((b[0], -10, b[2]), 10.5, 12)
    body(obs)
    if GI == 3:
        for c, r in ((a, 7), (b, 5.4)):
            add(disc((c[0], -20 if c is a else -19, c[2]), r, 5, 40, 12), mat_bronze(0))


def shin():
    a, b = v3("knee", -8), v3("ankle", -8)
    r = [(11.5, 10), (12.5, 11.5), (12, 12.5), (9, 9), (9.5, 8.5)][GI]
    obs = cap(a, b, *r) + ell((a[0] + 5, -12, a[2] + 1), (8, 8, 8)) + ell((a[0] - 7, -8, (a[2] + b[2]) / 2 + 3), (8.5, 9, 13), 8)
    if GI == 3:
        obs = cap(a, b, 8, 9.5) + box(((a[0] + b[0]) / 2 + 2, -10, (a[2] + b[2]) / 2 - 2), (8.5, 9, 11), 80 - 90, .35)
    body(obs)


def foot():
    x, z = J("ankle")
    obs = ell((x + 6, -8, 6), (20, 13, 8.5)) + ell((x, -8, 10), (11, 11, 10))
    for i in range(3):
        obs += ell((x + 21 + i * 1.8, -16 + i * 7, 4), (6.2, 4.4, 5))
    if GI == 3:
        obs = box((x + 6, -8, 5), (19, 12, 5.5), 0, .5) + ell((x, -8, 10), (11, 11, 9)) + box((x + 24, -8, 4), (5, 11, 3.5), 0, .5)

    def fl(p, n):
        if p.z < .3:
            p.z = .3 - (.3 - p.z) * .1
        return p
    body(obs, fl)


def arm():
    a, b = v3("sh", -20), v3("elbow", -22)
    r = [(12.5, 9), (14.5, 10), (12.5, 10), (10, 8), (10.5, 7.5)][GI]
    obs = cap(a, b, *r)
    if GI == 3:
        obs = cap(a, b, 8.5, 7.5) + ell(a, (13, 12, 13)) + disc((b[0], -22, b[2]), 9, 12)
    body(obs)
    if GI == 1:
        for t in (.0, .24):
            p = (a[0] - 8 + t * 8, -26, a[2] + 6 - t * 26)
            add([body(cone(p, (p[0] - 9, -31, p[2] + 9), 4, .5, 7), None, None, .45)], main_mat())
    if GI == 3:
        add(disc((a[0], -33, a[2]), 7, 3, 40, 12), mat_bronze(0))
        add(disc((b[0], -29, b[2]), 5, 3, 40, 10), mat_bronze(0))


def fore():
    a, b = v3("elbow", -22), v3("wrist", -24)
    r = [(9, 11.5), (10, 14), (10, 12), (7, 10), (7.5, 8.5)][GI]
    body(cap(a, b, *r) if GI != 3 else cap(a, b, 7, 9) + box(((a[0] + b[0] * 2) / 3, -24, (a[2] + b[2] * 2) / 3), (9, 9, 9), -70, .4))


def hand():
    x, z = J("wrist")
    y = -24
    k = [1, 1.18, 1.05, 1, .92][GI]
    obs = cap((x, y, z), (x + 2, y, z - 7), 9 * k, 9 * k, 3)
    for i, (dx, l) in enumerate(((-5.5, 12), (.5, 14), (6.5, 12.5))):
        p = [(x + 2 + dx * k, y - 2, z - 11), (x + 4 + dx * 1.12 * k, y - 5, z - 11 - l * .5 * k), (x + 1 + dx * 1.05 * k, y - 9, z - 11 - l * k)]
        obs += chain(p, [4.1 * k, 3.7 * k, 2.9 * k], 4)
    obs += chain([(x + 8 * k, y - 2, z - 3), (x + 14 * k, y - 5, z - 10 * k), (x + 12.5 * k, y - 8, z - 17 * k)], [4.2 * k, 3.6 * k, 2.8 * k], 4)
    body(obs, None, None, .45)


def eye():                                         # oeil ouvert, rendu plus fin
    cols = [((.95, .72, .22), (.36, .60, .16)), ((1, .60, .15), (1, .22, .02)), ((.60, .92, 1), (.08, .42, .72)), ((1, .86, .5), (.18, .62, .55)), ((1, .85, .75), (.62, .40, 1))][GI]
    add(ell((0, 0, 0), (4.6, 2.5, 3.9)), mat_flat("blanc", cols[0], .3, 1.1))
    add(ell((1.2, -1.6, -.1), (2.5, 1.6, 2.7)), mat_flat("iris", cols[1], .2, 1.2))
    add(ell((1.4, -2.9, -.1), (.95, .8, 1.7)), mat_flat("pupille", (.01, .008, .015), .1))
    add(ell((.3, -3.5, 1.3), (.55, .3, .5)), mat_flat("reflet", (1, 1, 1), .1, 3))


def lid():
    o = fuse(ell((0, -3, .3), (5.9, 3.2, 5.0)), .25)
    s = SURF

    def f(p, n):
        q = p + n * (.35 * noise.fractal(p / 2.5, 1, 2, 4) - .25 * math.exp(-((p.z + 1.6 + .08 * p.x * p.x) * 2.2) ** 2))
        return q
    sculpt(o, f)
    o.data.materials.clear(); o.data.materials.append(main_mat())


PARTS = dict(torso=torso, head=head, thigh=thigh, shin=shin, foot=foot, arm=arm, fore=fore, hand=hand, eye=eye, lid=lid)


def shoot(name, px):
    """cadre automatiquement la piece et note son emprise en metres"""
    s = bpy.context.scene
    for o in list(s.objects):                      # volumes d'essai remplaces par une variante
        if o.type == "MESH" and not o.data.materials:
            bpy.data.objects.remove(o)
    x0 = z0 = 1e9; x1 = z1 = -1e9
    dg = bpy.context.evaluated_depsgraph_get()
    for o in s.objects:
        if o.type == "MESH":
            for v in o.evaluated_get(dg).data.vertices:
                w = o.matrix_world @ v.co
                x0, x1, z0, z1 = min(x0, w.x), max(x1, w.x), min(z0, w.z), max(z1, w.z)
    x0 -= .6; z0 -= .6
    w, h = math.ceil((x1 + .6 - x0) * px), math.ceil((z1 + .6 - z0) * px)
    c = bpy.data.cameras.new("c")
    c.type, c.ortho_scale, c.clip_end = "ORTHO", max(w, h) / px, 900
    o = bpy.data.objects.new("c", c)
    o.location = (x0 + w / px / 2, -300, z0 + h / px / 2)
    o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = f"{OUT}/g{GI}_{name}.png"
    bpy.ops.render.render(write_still=True)
    open(f"{OUT}/g{GI}_{name}.txt", "w").write(f"{x0} {z0} {px}")


os.makedirs(OUT, exist_ok=True)
for n in (ONLY or PARTS):
    reset(); t0 = time.time()
    PARTS[n](); t1 = time.time()
    shoot(n, 40 if n in ("eye", "lid") else PX)
    print("temps", GI, n, "modele %.0f s, rendu %.0f s" % (t1 - t0, time.time() - t1))
