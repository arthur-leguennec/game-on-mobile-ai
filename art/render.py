"""Marelune - modeles 3D et rendus des sprites.
Usage : blender -b -t 1 -P art/render.py -- <dossier_sortie> <nom> [<nom> ...]
Chaque sprite est rendu en orthographique, fond transparent, eclaire par la lune.
Echelle commune : la taille du cadre (en metres) est la meme que dans le jeu.
"""
import bpy, sys, math, random
from mathutils import Vector, noise

args = sys.argv[sys.argv.index("--") + 1:]
OUT, NAMES = args[0], args[1:]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = 40
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 4
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.24, 0.5, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.75


def sun(rot, col, power, angle=0.15):
    l = bpy.data.lights.new("s", "SUN")
    l.color, l.energy, l.angle = col, power, angle
    o = bpy.data.objects.new("s", l)
    o.rotation_euler = [math.radians(a) for a in rot]
    bpy.context.collection.objects.link(o)


def point(loc, col, power, r=0.1):
    l = bpy.data.lights.new("p", "POINT")
    l.color, l.energy, l.shadow_soft_size = col, power, r
    o = bpy.data.objects.new("p", l)
    o.location = loc
    bpy.context.collection.objects.link(o)


def moonlight():
    sun((-38, -14, 0), (0.80, 0.88, 1.0), 5.6)        # lune : haut, un peu derriere -> liseres
    sun((55, 18, 0), (0.55, 0.62, 1.0), 0.8, 0.6)     # remplissage face camera


def camera(w, h, cx=0, cz=0, tilt=8, px=48):
    s = bpy.context.scene
    c = bpy.data.cameras.new("c")
    c.type = "ORTHO"
    c.ortho_scale = max(w, h)
    c.clip_end = 300
    o = bpy.data.objects.new("c", c)
    t = math.radians(tilt)
    o.location = (cx, -80 * math.cos(t), cz + 80 * math.sin(t))
    o.rotation_euler = (math.radians(90 - tilt), 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = round(w * px), round(h * px)


def mat(name, col, rough=0.7, emit=0, ecol=None, bump=0, bscale=6, col2=None, metal=0, nscale=1.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*(ecol or col), 1)
        b.inputs["Emission Strength"].default_value = emit
    if col2 or bump:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Detail"].default_value = 6
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        if col2:
            n.inputs["Scale"].default_value = nscale
            r = nt.nodes.new("ShaderNodeValToRGB")
            r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.38, 0.62
            r.color_ramp.elements[0].color = (*col, 1)
            r.color_ramp.elements[1].color = (*col2, 1)
            nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
            nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
        if bump:
            n2 = nt.nodes.new("ShaderNodeTexNoise")
            n2.inputs["Scale"].default_value = bscale
            n2.inputs["Detail"].default_value = 8
            nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
            bp = nt.nodes.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = bump
            bp.inputs["Distance"].default_value = 0.25
            nt.links.new(n2.outputs["Fac"], bp.inputs["Height"])
            nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def mesh(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def prim(kind, loc, scale, m, rot=(0, 0, 0), smooth=True, **k):
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=loc, rotation=[math.radians(a) for a in rot], **k)
    o = bpy.context.object
    o.scale = scale
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def tube(pts, r, m, taper=None):
    cu = bpy.data.curves.new("t", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = r, 4
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        if taper:
            sp.points[i].radius = taper(i / (len(pts) - 1))
    o = bpy.data.objects.new("t", cu)
    o.data.materials.append(m)
    bpy.context.collection.objects.link(o)
    return o


def rock_blob(loc, scale, m, seed, rough=0.35, sub=5, f=1.1, strata=0.0):
    """Icosphere deformee : grandes facettes + detail, pour des rochers sculptes."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = bpy.context.object
    off = Vector((seed * 7.13, seed * 3.7, seed * 1.9))
    for v in o.data.vertices:
        p = v.co.copy()
        d, pts = noise.voronoi(p * f + off)
        n = (d[1] - d[0]) * 0.55 + noise.fractal(p * f * 2 + off, 0.9, 2.1, 4) * 0.22
        q = p * (1 + (n - 0.2) * rough * 2)
        if strata:
            q.z += math.sin(q.z * 9 + noise.noise(p * 2 + off) * 2) * strata
        v.co = Vector((q.x * scale[0], q.y * scale[1], q.z * scale[2]))
    o.location = loc
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    md = o.modifiers.new("e", "EDGE_SPLIT")
    md.split_angle = math.radians(32)
    return o


# ---------------------------------------------------------------- materiaux
def rockmat():
    return mat("rock", (0.075, 0.085, 0.14), 0.75, bump=0.7, bscale=3.5, col2=(0.19, 0.20, 0.29), nscale=0.9)


def mossmat():
    return mat("moss", (0.05, 0.16, 0.14), 0.9, bump=0.8, bscale=9, col2=(0.12, 0.30, 0.22), nscale=2)


WARM = (1.0, 0.56, 0.18)


# ---------------------------------------------------------------- sprites
def child(x, z, y=0):
    coat = mat("coat", (0.62, 0.30, 0.06), 0.8)
    skin = mat("skin", (0.75, 0.42, 0.28), 0.6)
    hair = mat("hair", (0.05, 0.025, 0.02), 0.6)
    boots = mat("boots", (0.08, 0.05, 0.06), 0.5)
    red = mat("red", (0.75, 0.05, 0.06), 0.7)
    prim("cone", (x, y, z + 0.36), (1, 0.9, 1), coat, radius1=0.25, radius2=0.12, depth=0.62, vertices=32)
    prim("uv_sphere", (x, y, z + 0.66), (0.15, 0.15, 0.1), coat)
    prim("torus", (x, y, z + 0.70), (1, 1, 1.3), red, major_radius=0.115, minor_radius=0.05)
    prim("uv_sphere", (x + 0.02, y, z + 0.90), (0.20, 0.19, 0.20), skin, segments=32, ring_count=20)
    h = prim("uv_sphere", (x - 0.035, y + 0.01, z + 0.945), (0.215, 0.205, 0.195), hair, segments=32, ring_count=20)
    for dx, dz, r in ((-0.17, 0.08, .09), (-0.08, 0.17, .1), (0.06, 0.17, .085), (-0.2, -0.05, .08)):
        prim("uv_sphere", (x + dx, y - 0.03, z + 0.93 + dz), (r, r, r), hair)
    prim("uv_sphere", (x + 0.155, y - 0.13, z + 0.885), (0.02, 0.012, 0.03), boots)
    prim("uv_sphere", (x + 0.215, y - 0.02, z + 0.86), (0.028, 0.03, 0.025), skin)
    tube([(x, y - 0.17, z + 0.56), (x + 0.16, y - 0.24, z + 0.44), (x + 0.32, y - 0.18, z + 0.50)], 0.058, coat)
    prim("uv_sphere", (x + 0.35, y - 0.17, z + 0.51), (0.055, 0.055, 0.055), skin)


BOATS = {
    # nom : coque, liseré, voile, voile2, emblème
    "boat0": ((0.36, 0.13, 0.055), (0.70, 0.46, 0.22), (0.86, 0.80, 0.66), (0.72, 0.62, 0.48)),
    "boat1": ((0.07, 0.24, 0.32), (0.85, 0.80, 0.66), (0.90, 0.30, 0.20), (0.92, 0.84, 0.70)),
    "boat2": ((0.42, 0.05, 0.09), (0.92, 0.72, 0.30), (0.98, 0.72, 0.24), (0.86, 0.46, 0.14)),
    "boat3": ((0.86, 0.86, 0.92), (0.45, 0.60, 0.90), (0.42, 0.62, 0.95), (0.86, 0.92, 1.00)),
    "boat4": ((0.10, 0.07, 0.20), (0.62, 0.42, 0.95), (0.46, 0.22, 0.72), (0.24, 0.12, 0.46)),
    "boat5": ((0.72, 0.50, 0.16), (1.00, 0.88, 0.55), (0.97, 0.95, 0.90), (0.98, 0.80, 0.40)),
}


def boat(name):
    hull_c, trim_c, sail_c, sail2_c = BOATS[name]
    moonlight()
    camera(4.4, 4.4, 0, 1.45, 9, 72)
    wood = mat("hull", hull_c, 0.45, bump=0.12, bscale=14)
    trim = mat("trim", trim_c, 0.4)
    deck = mat("deck", (0.30, 0.17, 0.08), 0.7)
    N, M = 40, 14
    v, f = [], []
    L = 1.55
    for i in range(N + 1):
        t = i / N * 2 - 1
        wd = 0.52 * (1 - abs(t) ** 2.6) ** 0.8 + 0.02
        sheer = 0.36 + 0.30 * abs(t) ** 2.4 + (0.14 * max(0, t) ** 3)
        keel = -0.34 + 0.40 * abs(t) ** 4
        xx = t * L
        for j in range(M + 1):
            a = j / M * math.pi
            y = -math.cos(a) * wd
            k = math.sin(a) ** 0.75
            z = sheer + (keel - sheer) * k
            v.append((xx + 0.1 * t * (1 - k), y, z))
    for i in range(N):
        for j in range(M):
            a = i * (M + 1) + j
            f.append((a, a + 1, a + M + 2, a + M + 1))
    h = mesh("hull", v, f, wood)
    md = h.modifiers.new("s", "SOLIDIFY")
    md.thickness = 0.06
    for side in (0, M):
        tube([v[i * (M + 1) + side] for i in range(N + 1)], 0.05, trim)
    # virures
    for jj in (3, 5):
        tube([Vector(v[i * (M + 1) + jj]) + Vector((0, -0.012, 0)) for i in range(1, N)], 0.014, trim)
    prim("cube", (0, 0, 0.12), (1.15, 0.42, 0.03), deck, size=1.9)
    prim("cube", (-0.62, 0, 0.33), (0.12, 0.44, 0.03), trim, size=1.9)
    # mat + voile
    tube([(0.18, 0.05, 0.0), (0.18, 0.05, 3.15)], 0.045, trim, lambda t: 1 - 0.45 * t)
    tube([(0.18, 0.05, 0.92), (-1.18, 0.12, 0.98)], 0.03, trim)
    sail = mat("sail", sail_c, 0.85, bump=0.08, bscale=20)
    sail2 = mat("sail2", sail2_c, 0.85, bump=0.08, bscale=20)
    for mm in (sail, sail2):
        mm.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = mm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
        mm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.12
    K = 24
    v, f = [], []
    for i in range(K + 1):
        u = i / K
        for j in range(K + 1):
            w = j / K
            z = 1.02 + 2.02 * w
            wid = 1.32 * (1 - w) ** 0.9 * (1 + 0.16 * math.sin(math.pi * w))
            x = 0.12 - wid * u
            y = 0.05 - 0.30 * math.sin(math.pi * u) * math.sin(math.pi * min(1, w * 0.9 + 0.12))
            v.append((x, y, z + 0.05 * u * (1 - w)))
    for i in range(K):
        for j in range(K):
            a = i * (K + 1) + j
            f.append((a, a + 1, a + K + 2, a + K + 1))
    o = mesh("sail", v, f, sail)
    o.data.materials.append(sail2)
    for p in o.data.polygons:
        w = (p.index % K) / K
        if 0.30 < w < 0.46 or w > 0.78:
            p.material_index = 1
    # foc
    v, f = [], []
    for i in range(K + 1):
        u = i / K
        for j in range(K + 1):
            w = j / K
            x = 0.26 + (1.28 - 0.0) * u * (1 - w)
            z = 0.86 + 1.75 * w - 0.12 * u * (1 - w)
            v.append((x, 0.02 - 0.2 * math.sin(math.pi * u) * math.sin(math.pi * w), z))
    for i in range(K):
        for j in range(K):
            a = i * (K + 1) + j
            f.append((a, a + 1, a + K + 2, a + K + 1))
    mesh("foc", v, f, sail2)
    child(-0.55, 0.36, -0.12)
    # lanterne de proue
    iron = mat("iron", (0.04, 0.035, 0.04), 0.4)
    tube([(1.42, 0, 0.75), (1.52, 0, 1.12), (1.68, 0, 1.18), (1.76, 0, 1.08)], 0.022, iron)
    prim("uv_sphere", (1.76, 0, 0.92), (0.10, 0.10, 0.125), mat("lamp", WARM, emit=1.7, ecol=(1.0,0.62,0.24)))
    prim("cone", (1.76, 0, 1.06), (1, 1, 1), iron, radius1=0.1, radius2=0.02, depth=0.07)
    prim("cylinder", (1.76, 0, 0.79), (1, 1, 1), iron, radius=0.08, depth=0.03)
    point((1.55, -0.65, 0.95), WARM, 26, 0.2)
    point((0.35, -0.9, 0.75), WARM, 14, 0.3)


def reef(seed, w, h):
    """Recif : le sommet est a z=0, le reste plonge sous l'eau."""
    moonlight()
    camera(w, h + 1, 0, -h / 2 + 0.9, 6, 48)
    r = rockmat()
    random.seed(seed)
    rock_blob((0, 0, -h * 0.42), (w * 0.30, 1.1, h * 0.44), r, seed, 0.30, 6, 1.3)
    rock_blob((-w * 0.17, -0.4, -h * 0.62), (w * 0.25, 1.0, h * 0.36), r, seed + 3, 0.34, 6, 1.5)
    rock_blob((w * 0.19, -0.3, -h * 0.60), (w * 0.24, 1.0, h * 0.33), r, seed + 5, 0.34, 6, 1.5)
    rock_blob((w * 0.02, -0.6, -h * 0.83), (w * 0.42, 1.0, h * 0.24), r, seed + 9, 0.30, 6, 1.6)
    m = mossmat()
    for i in range(5):
        a = random.uniform(-1, 1)
        rock_blob((a * w * 0.24, -1.05, -h * random.uniform(0.35, 0.8)), (0.22, 0.12, 0.16), m, i + seed, 0.5, 3)


def arch(seed):
    """Arche : cadre 9 x 12, ouverture sous z=0 (plafond a 0), sommet vers 4.5."""
    moonlight()
    camera(9, 12, 0, -0.7, 5, 42)
    r = rockmat()
    m = mossmat()
    random.seed(seed)
    n = 13
    for i in range(n):
        a = math.pi * i / (n - 1)
        x, z = math.cos(a) * 3.15, math.sin(a) * 2.0 - 0.3
        s = 1.0 + 0.45 * math.sin(a) + random.uniform(-.1, .12)
        rock_blob((x, random.uniform(-.2, .2), z + 0.62 * math.sin(a) + 0.35), (s * 0.95, 0.95, s * 0.9), r, seed + i, 0.34, 5, 1.3)
    for sx in (-1, 1):
        rock_blob((sx * 3.3, 0, -3.6), (1.0, 1, 4.4), r, seed + sx, 0.30, 6, 1.2)
        rock_blob((sx * 3.55, -0.2, -5.6), (1.05, 1, 3.0), r, seed + 4 + sx, 0.34, 6, 1.3)
        rock_blob((sx * 3.35, -0.1, -0.2), (0.95, 1, 1.9), r, seed + 8 + sx, 0.34, 6, 1.4)
    for i in range(15):
        a = math.pi * random.uniform(0.22, 0.78)
        x = math.cos(a) * 3.0
        rock_blob((x, -0.5, math.sin(a) * 2.0 + 1.5 + 0.45 * math.sin(a)), (0.5, 0.45, 0.17), m, i, 0.5, 4)
    # lierre et petites lanternes suspendues
    iv = mat("ivy", (0.05, 0.20, 0.15), 0.8)
    lamp = mat("lamp", WARM, emit=1.6, ecol=(1.0,0.62,0.24))
    for i in range(9):
        x = random.uniform(-2.0, 2.0)
        top = 1.0 * math.sqrt(max(0.05, 1 - (x / 3.1) ** 2)) + 0.05
        ln = random.uniform(0.25, 0.65)
        tube([(x, -0.95, top + 0.3), (x + 0.03, -1.0, top - ln * 0.5), (x, -0.98, top - ln)], 0.025, iv)
        if i % 3 == 0:
            prim("uv_sphere", (x, -1.0, top - ln - 0.07), (0.09, 0.09, 0.11), lamp)
            point((x, -1.5, top - ln), WARM, 16)


def ice(seed):
    """Iceberg flottant : ligne d'eau a z=0."""
    sun((-38, -14, 0), (0.80, 0.9, 1.0), 3.2)
    sun((55, 18, 0), (0.5, 0.75, 1.0), 1.2, 0.6)
    camera(4, 4, 0, -0.35, 7, 60)
    m = mat("ice", (0.42, 0.72, 0.88), 0.18, bump=0.3, bscale=2.5, col2=(0.80, 0.93, 1.0), nscale=1.2, emit=0.10, ecol=(0.2, 0.6, 0.9))
    s = mat("snow", (0.88, 0.94, 1.0), 0.9, bump=0.2)
    rock_blob((0, 0, -0.55), (1.35, 1.0, 1.35), m, seed, 0.36, 5, 0.9)
    rock_blob((-0.45, -0.1, 0.45), (0.62, 0.6, 0.72), m, seed + 2, 0.4, 5, 1.0)
    rock_blob((0.5, -0.1, 0.18), (0.55, 0.6, 0.55), m, seed + 4, 0.4, 5, 1.0)
    rock_blob((-0.45, -0.15, 0.93), (0.42, 0.4, 0.2), s, seed + 6, 0.3, 4)
    rock_blob((0.5, -0.15, 0.52), (0.38, 0.4, 0.15), s, seed + 7, 0.3, 4)


def floe():
    """Banquise plate : 15 m, dessus vers z=0.7, bords en pente."""
    sun((-38, -14, 0), (0.80, 0.9, 1.0), 3.4)
    sun((55, 18, 0), (0.5, 0.75, 1.0), 1.2, 0.6)
    camera(16, 4, 0, -0.7, 7, 42)
    m = mat("ice", (0.36, 0.68, 0.86), 0.2, bump=0.4, bscale=1.6, col2=(0.78, 0.92, 1.0), nscale=0.7, emit=0.10, ecol=(0.2, 0.6, 0.9))
    s = mat("snow", (0.88, 0.94, 1.0), 0.9, bump=0.2)
    rock_blob((0, 0, -0.75), (7.2, 1.6, 1.25), m, 3, 0.10, 6, 1.6)
    rock_blob((-2.6, 0, -1.2), (3.2, 1.4, 1.2), m, 6, 0.25, 6, 1.3)
    rock_blob((2.8, 0, -1.1), (3.0, 1.4, 1.0), m, 9, 0.25, 6, 1.3)
    rock_blob((0, -0.1, 0.28), (6.3, 1.4, 0.26), s, 12, 0.06, 6, 1.2)


def crate():
    """Tonneau-balise flottant : ligne d'eau a z=0."""
    moonlight()
    camera(3, 3, 0, 0.1, 8, 64)
    w = mat("w", (0.40, 0.07, 0.05), 0.55, bump=0.15, bscale=10)
    wh = mat("wh", (0.85, 0.82, 0.74), 0.5)
    i = mat("i", (0.06, 0.06, 0.08), 0.35, metal=0.7)
    prof = [(0.0, -0.8), (0.55, -0.78), (0.86, -0.3), (0.92, 0.05), (0.74, 0.32), (0.34, 0.86), (0.26, 0.98), (0.0, 0.98)]
    for k in range(len(prof) - 1):
        (r1, z1), (r2, z2) = prof[k], prof[k + 1]
        prim("cone", (0, 0, (z1 + z2) / 2), (1, 1, 1), wh if k in (3, 5) else w, radius1=max(r1, .001), radius2=max(r2, .001), depth=z2 - z1, vertices=40)
    prim("torus", (0, 0, 0.05), (1, 1, 1), i, major_radius=0.93, minor_radius=0.06)
    prim("uv_sphere", (0, 0, 1.13), (0.15, 0.15, 0.17), mat("l", (1, .12, .08), emit=1.4, ecol=(1, .2, .12)))
    point((0, -0.8, 1.2), (1, .2, .1), 20)


def whale():
    """Baleine : 10 m, dos vers z=0."""
    moonlight()
    camera(12.5, 5.5, -0.2, -1.4, 5, 44)
    sk = mat("sk", (0.055, 0.12, 0.24), 0.32, bump=0.12, bscale=3, col2=(0.09, 0.20, 0.36), nscale=0.8)
    be = mat("be", (0.42, 0.52, 0.66), 0.5, bump=0.1)
    N, M = 60, 28
    v, f = [], []
    for i in range(N + 1):
        t = i / N
        x = -5.0 + 9.4 * t
        P = [(0, .10), (.12, .30), (.3, .85), (.5, 1.4), (.68, 1.65), (.82, 1.55), (.92, 1.15), (.97, .7), (1, .06)]
        k = next(q for q in range(len(P) - 1) if t <= P[q + 1][0])
        u = (t - P[k][0]) / (P[k + 1][0] - P[k][0])
        ys = [P[max(0, min(len(P) - 1, k + d))][1] for d in (-1, 0, 1, 2)]
        r = 0.5 * (2 * ys[1] + (ys[2] - ys[0]) * u + (2 * ys[0] - 5 * ys[1] + 4 * ys[2] - ys[3]) * u * u + (3 * ys[1] - ys[0] - 3 * ys[2] + ys[3]) * u ** 3) if k < 7 else P[7][1] * math.sqrt(1 - u * u) + .02
        cz = -1.65 + 0.55 * (1 - t) ** 3
        for j in range(M):
            a = j / M * math.tau
            v.append((x, math.cos(a) * r * 0.95, cz + math.sin(a) * r * (1.0 if math.sin(a) > 0 else 0.92)))
    for i in range(N):
        for j in range(M):
            a, b = i * M + j, i * M + (j + 1) % M
            f.append((a, b, b + M, a + M))
    f.append(tuple(range(M)))
    f.append(tuple(range(N * M, N * M + M)))
    o = mesh("w", v, f, sk)
    o.data.materials.append(be)
    for p in o.data.polygons:
        q, jj = divmod(p.index, M)
        if q < N and 0.60 < (jj + .5) / M < 0.90 and q > 14:
            p.material_index = 1
    for g in range(5):      # sillons ventraux
        an = math.tau * (0.635 + 0.026 * g)
        tube([(v[q * M][0], math.cos(an) * v[q * M][1] * 1.01, -1.65 + math.sin(an) * v[q * M][1] / .95 * .93) for q in range(26, 57)], 0.02, sk)
    for s in (-1, 1):       # caudale
        q = rock_blob((-5.2, s * 0.8, -1.05), (0.6, 1.1, 0.1), sk, 2, 0.05, 4)
        q.rotation_euler = (math.radians(12 * s), math.radians(18), math.radians(-24 * s))
        q = rock_blob((1.9, -1.55 if s < 0 else 1.55, -2.55), (0.95, 0.38, 0.12), sk, 3, 0.05, 4)
        q.rotation_euler = (math.radians(35 * -s), math.radians(-20), math.radians(24))
    rock_blob((-1.8, 0, -0.35), (0.5, 0.07, 0.3), sk, 4, 0.05, 4)
    prim("uv_sphere", (3.1, -1.36, -1.75), (0.13, 0.06, 0.13), mat("eye", (0.9, 0.95, 1), emit=1.2))
    prim("uv_sphere", (3.13, -1.42, -1.75), (0.08, 0.03, 0.09), mat("pu", (0.01, 0.01, 0.02), 0.1))
    dots = mat("dot", (0.35, 0.85, 1.0), emit=2.2)
    random.seed(4)
    for i in range(40):
        t = random.uniform(0.1, 0.8)
        x = -3.8 + 7 * t
        prim("uv_sphere", (x, -1.05 - 0.45 * math.sin(math.pi * t), -1.3 + random.uniform(-.35, .3)), [random.uniform(.018, .045)] * 3, dots)


def star():
    sun((-30, -20, 0), (1, 0.97, 0.9), 2.5)
    sun((60, 20, 0), (1, 0.9, 0.7), 1.6)
    camera(2, 2, 0, 0, 0, 72)
    g = mat("g", (1.0, 0.62, 0.14), 0.25, emit=0.75, ecol=(1.0, 0.55, 0.12))
    v = [(0, -0.36, 0), (0, 0.36, 0)]
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = 0.86 if i % 2 == 0 else 0.42
        v.append((math.cos(a) * r, 0, math.sin(a) * r))
    f = []
    for i in range(10):
        a, b = 2 + i, 2 + (i + 1) % 10
        f += [(0, a, b), (1, b, a)]
    o = mesh("s", v, f, g, False)
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments = 0.06, 4


def lantern():
    """Lanterne celeste en papier."""
    sun((-38, -14, 0), (0.8, 0.88, 1.0), 1.5)
    camera(2.6, 3.0, 0, 0, 4, 64)
    p = mat("p", (1.0, 0.42, 0.14), 0.8, emit=0.55, ecol=(1.0, 0.36, 0.08))
    p2 = mat("p2", (1.0, 0.75, 0.35), 0.8, emit=1.1, ecol=(1.0, 0.62, 0.2))
    d = mat("d", (0.25, 0.05, 0.03), 0.6)
    N, M = 24, 12
    v, f = [], []
    for i in range(N + 1):
        t = i / N
        r = 0.52 + 0.42 * math.sin(t * math.pi * 0.62) if t < 0.86 else 0.92 * math.sqrt(max(0.0, 1 - ((t - 0.80) / 0.2) ** 2)) + 0.02
        for j in range(M * 4):
            a = j / (M * 4) * math.tau
            k = r * (1 - 0.045 * abs(math.sin(a * M / 2)))
            v.append((math.cos(a) * k, math.sin(a) * k, -0.95 + 1.95 * t))
    n = M * 4
    for i in range(N):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            f.append((a, b, b + n, a + n))
    o = mesh("l", v, f, p)
    o.data.materials.append(p2)
    for q in o.data.polygons:
        if q.center.z < -0.35:
            q.material_index = 1
    prim("torus", (0, 0, -0.95), (1, 1, 1), d, major_radius=0.52, minor_radius=0.045)
    for z in (-0.35, 0.3):
        t = (z + 0.95) / 1.95
        prim("torus", (0, 0, z), (1, 1, 1), d, major_radius=0.53 + 0.42 * math.sin(t * math.pi * 0.62), minor_radius=0.016)


def tree(x, y, z, s, m, tr):
    tube([(x, y, z), (x + 0.05 * s, y, z + 0.6 * s)], 0.05 * s, tr)
    for k in range(3):
        prim("cone", (x + 0.03 * s, y, z + (0.65 + k * 0.42) * s), (1, 1, 1), m, radius1=(0.46 - k * 0.11) * s, radius2=0.02, depth=0.72 * s, vertices=9, smooth=False)


def house(x, y, z, s, wall, roof, win, r=0):
    prim("cube", (x, y, z + 0.45 * s), (0.5 * s, 0.45 * s, 0.5 * s), wall, smooth=False, size=2, rot=(0, 0, r))
    prim("cone", (x, y, z + 1.33 * s), (1.18, 1.05, 1), roof, smooth=False, radius1=0.72 * s, radius2=0.05 * s, depth=0.78 * s, vertices=4, rot=(0, 0, 45 + r))
    for dx in (-0.22, 0.2):
        prim("cube", (x + dx * s, y - 0.46 * s, z + 0.5 * s), (0.10 * s, 0.03, 0.14 * s), win, smooth=False, size=2)
    point((x, y - 1.1 * s, z + 0.4 * s), WARM, 14 * s)


def island(kind):
    """Iles d'escale, cadre 16 x 11, ligne d'eau z=0 (a 2 m du bas)."""
    moonlight()
    camera(17, 11, 0, 3.5, 5, 42)
    r, m = rockmat(), mossmat()
    wall = mat("wall", (0.55, 0.52, 0.55), 0.8)
    roof = mat("roof", (0.38, 0.09, 0.07), 0.7)
    win = mat("win", WARM, emit=1.5, ecol=(1, 0.60, 0.2))
    leaf = mat("leaf", (0.03, 0.13, 0.13), 0.9, col2=(0.06, 0.24, 0.20))
    tr = mat("tr", (0.10, 0.06, 0.05), 0.8)
    random.seed(7 + kind)
    rock_blob((0, 0.5, -1.3), (6.6, 3, 2.3), r, 2 + kind, 0.28, 6, 1.5)
    rock_blob((-3.2, 0, -1.2), (3.6, 2.6, 2.0), r, 5 + kind, 0.32, 6, 1.5)
    rock_blob((3.2, 0, -1.4), (3.2, 2.4, 1.8), r, 8 + kind, 0.32, 6, 1.5)
    rock_blob((0, 0.3, 0.55), (4.4, 2.0, 0.62), m, 11 + kind, 0.2, 6, 1.6)
    if kind == 0:       # phare
        white = mat("white", (0.86, 0.84, 0.82), 0.6)
        red = mat("redp", (0.62, 0.07, 0.06), 0.6)
        for k in range(5):
            r1, r2 = 0.95 - k * 0.09, 0.95 - (k + 1) * 0.09
            prim("cone", (1.6, 0.2, 1.4 + k * 1.05), (1, 1, 1), red if k % 2 else white, radius1=r1, radius2=r2, depth=1.05, vertices=40)
        prim("cylinder", (1.6, 0.2, 6.08), (1, 1, 1), tr, radius=0.75, depth=0.12)
        prim("cylinder", (1.6, 0.2, 6.5), (1, 1, 1), mat("lh", WARM, emit=1.6, ecol=(1, 0.75, 0.35)), radius=0.36, depth=0.75)
        prim("cone", (1.6, 0.2, 7.2), (1, 1, 1), red, radius1=0.62, radius2=0.03, depth=0.7, vertices=32)
        house(-0.6, -0.4, 0.85, 0.9, wall, roof, win, 8)
        house(-2.6, -0.2, 0.75, 0.75, wall, roof, win, -10)
        for i in range(8):
            tree(random.uniform(-4.4, -1.2), 0.9, 0.6, random.uniform(0.9, 1.5), leaf, tr)
        tree(3.4, 0, 0.6, 1.3, leaf, tr)
    elif kind == 1:     # village
        for x, s, z in ((-3.4, .8, .6), (-2.1, 1.0, .85), (-0.6, .85, 1.0), (0.8, 1.15, .95), (2.4, .9, .8), (3.6, .7, .5)):
            house(x, random.uniform(-.5, .3), z, s, wall, roof, win, random.uniform(-14, 14))
        rock_blob((-0.2, 1.8, 1.8), (2.6, 1.2, 1.7), r, 31, 0.3, 6, 1.5)
        rock_blob((-0.2, 1.6, 3.1), (1.7, 1.0, 0.45), m, 32, 0.25, 5, 1.5)
        house(-0.2, 1.4, 3.3, 1.0, wall, roof, win, 5)
        prim("cone", (0.75, 1.4, 4.6), (1, 1, 1), wall, radius1=0.34, radius2=0.28, depth=2.6, vertices=20)
        prim("cone", (0.75, 1.4, 6.3), (1, 1, 1), roof, radius1=0.45, radius2=0.02, depth=1.0, vertices=20)
        for i in range(7):
            tree(random.choice([-4.4, -2.7, 1.7, 3.0, 4.3]) + random.uniform(-.3, .3), 1.1, 0.6, random.uniform(0.9, 1.4), leaf, tr)
    else:               # grand arbre-lanterne
        tube([(0, 0, 0.6), (0.2, 0, 1.8), (-0.1, 0, 3.0), (0.1, 0, 4.4)], 0.42, tr, lambda t: 1.3 - 0.75 * t)
        for a in (-1, 1):
            tube([(0, 0, 2.6), (a * 1.0, -.2, 3.7), (a * 2.0, -.2, 4.3)], 0.2, tr, lambda t: 1.1 - 0.7 * t)
        bl = mat("bl", (0.52, 0.13, 0.26), 0.9, bump=1, bscale=7, col2=(0.88, 0.36, 0.46), nscale=2.2)
        for x, z, s in ((0, 5.9, 1.9), (-1.9, 5.0, 1.5), (1.9, 5.1, 1.5), (-0.9, 4.7, 1.2), (1.0, 4.8, 1.2), (-2.9, 4.4, 0.9), (2.9, 4.4, 0.9)):
            rock_blob((x, random.uniform(-.4, .4), z), (s, s * 0.8, s * 0.72), bl, int(x * 7 + 40), 0.45, 6, 2.4)
        for i in range(10):
            x = random.uniform(-2.9, 2.9)
            z = 3.9 - random.uniform(0, 0.9)
            tube([(x, -1.15, 4.6), (x, -1.15, z)], 0.012, tr)
            prim("uv_sphere", (x, -1.15, z), (0.12, 0.12, 0.16), win)
            point((x, -1.7, z), WARM, 14)
        house(-3.4, 0, 0.6, 0.75, wall, roof, win, -8)


def farisle(seed):
    """Relief lointain, cadre 20 x 7, horizon a z=0."""
    sun((-40, -30, 0), (0.85, 0.9, 1.0), 3.4)
    camera(20, 7, 0, 3.1, 3, 26)
    r = mat("fr", (0.13, 0.15, 0.24), 0.9, bump=0.8, bscale=1.4, col2=(0.22, 0.25, 0.36), nscale=0.5)
    random.seed(seed)
    for i in range(9):
        x = -7 + i * 1.75 + random.uniform(-.5, .5)
        h = (1 - abs(x / 9) ** 1.6) * random.uniform(2.0, 5.6)
        rock_blob((x, random.uniform(0, 3), 0), (random.uniform(1.4, 2.6), 1.6, h), r, seed + i, 0.36, 5, 1.7)


def jelly():
    camera(2.4, 3.6, 0, -0.55, 0, 52)
    sun((-38, -14, 0), (0.8, 0.88, 1.0), 1.0)
    a = mat("a", (0.35, 0.75, 1.0), 0.3, emit=0.55, ecol=(0.35, 0.7, 1.0))
    b = mat("b", (0.9, 0.55, 1.0), 0.3, emit=1.4, ecol=(0.85, 0.5, 1.0))
    o = prim("uv_sphere", (0, 0, 0.3), (0.9, 0.9, 0.75), a, segments=48, ring_count=24)
    for v in o.data.vertices:
        if v.co.z < -0.15:
            v.co.z = -0.15 - 0.08 * abs(math.sin(math.atan2(v.co.y, v.co.x) * 6))
    prim("uv_sphere", (0, -0.55, 0.42), (0.42, 0.3, 0.3), b)
    for i in range(7):
        x = -0.6 + i * 0.2
        tube([(x + 0.1 * math.sin(k * 0.7 + i), -0.2, 0.15 - k * 0.2) for k in range(9 + i % 3)], 0.04, b if i % 2 else a, lambda t: 1 - 0.85 * t)


def cloud(seed, storm=False):
    """Nuages sculptes : cadre 9 x 5 (fond) ou 8 x 5 (orage, base a z=0)."""
    random.seed(seed)
    if storm:
        sun((-40, -14, 0), (0.75, 0.82, 1.0), 3.4)
        camera(8.6, 5.4, 0, 2.1, 0, 46)
        m = mat("c", (0.10, 0.11, 0.20), 1.0, bump=0.4, bscale=2)
        point((-1, -2.4, 0.4), (0.55, 0.5, 1), 90, .5)
        point((1.6, -2.4, 0.3), (0.55, 0.5, 1), 70, .5)
    else:
        sun((-46, -18, 0), (0.88, 0.92, 1.0), 4.2)
        camera(10, 5, 0, 1.3, 0, 34)
        m = mat("c", (0.62, 0.66, 0.86), 1.0)
    n = 26
    for i in range(n):
        t = i / (n - 1) * 2 - 1
        x = t * 3.1 + random.uniform(-.3, .3)
        k = (1 - t * t) ** 0.7
        r = 0.42 + 0.75 * k * random.uniform(.6, 1.05)
        z = r * 0.8 + random.uniform(0, 1.0 if storm else 1.2) * k
        rock_blob((x, random.uniform(-.7, .7), z + .12), (r * 1.15, r, r), m, seed + i, 0.10, 5, 1.3)


SPR = {
    **{k: (lambda k=k: boat(k)) for k in BOATS},
    "reef0": lambda: reef(1, 4, 9), "reef1": lambda: reef(4, 4, 9), "reef2": lambda: reef(8, 5.5, 9),
    "arch0": lambda: arch(3), "arch1": lambda: arch(17),
    "ice0": lambda: ice(1), "ice1": lambda: ice(6), "buoy": crate, "floe": floe, "whale": whale, "star": star,
    "lantern": lantern, "isle0": lambda: island(0), "isle1": lambda: island(1), "isle2": lambda: island(2),
    "far0": lambda: farisle(2), "far1": lambda: farisle(30), "jelly": jelly,
    "cloud0": lambda: cloud(1), "cloud1": lambda: cloud(12), "storm": lambda: cloud(5, True),
}
for n in NAMES or SPR:
    reset()
    SPR[n]()
    bpy.context.scene.render.filepath = "%s/%s.png" % (OUT, n)
    bpy.ops.render.render(write_still=True)
