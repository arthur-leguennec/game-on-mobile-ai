"""Sept Générations - outils Blender communs : relief, camera, lumiere, matieres.
Tout est rendu en orthographique, meme angle (58 degres) et meme soleil, pour que les pieces s'assemblent."""
import bpy, sys, math, random
from mathutils import Vector, noise

ROWS, COLS, HX = 11, 6, 1.6
HY = HX * .8660254
RIV = [3, 2, 3, 3, 3, 2, 2, 1, 2, 2, 3]
TILT, PX = 58, 88                       # hauteur de camera, pixels par unite
W, H, CY = 10.9, 20.4, 1.1             # cadre de la vallee ; CY = centre vertical
S58, C58 = math.sin(math.radians(TILT)), math.cos(math.radians(TILT))


def tile(r, c):
    return (c - 2.5 + (.5 if r & 1 else 0) - .25) * HX, (5 - r) * HY


RP = [(tile(0, 3)[0] + .5, 9.6), (tile(0, 3)[0] + .3, 8.2)] + [tile(r, RIV[r]) for r in range(ROWS)] + [(tile(10, 3)[0] + .15, -8.6)]


def catmull(p, n=14):
    o = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for k in range(n):
            t = k / n
            o.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return o + [p[-1]]


def lisse(p, n=110):
    """adoucit le trace en gardant les extremites : meandres au lieu de zigzags"""
    for _ in range(n):
        p = [p[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(p, p[1:], p[2:])] + [p[-1]]
    return p


RC = lisse(catmull(RP))


def rz(y):
    """niveau de l'eau : pente douce, puis cascade dans la montagne"""
    return -.095 + .085 * (y + 7.5) + sm(7.4, 8.2, y) * .8 + sm(8.0, 9.0, y) * .7


def rdist(x, y):
    return min(math.hypot(x - a, (y - b) * 1.0) for a, b in RC)


def sm(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def height(x, y, detail=True):
    d = rdist(x, y)
    z = -.16 + .16 * sm(.22, .5, d) + .60 * max(0, d - .9) ** 1.12 * .52 + .085 * (y + 7.5)
    m = sm(7.0, 8.9, y)
    if m > 0:
        r = 1 - abs(noise.noise(Vector((x * .62 + 3, y * .5, 1.7)))) * 2
        r2 = 1 - abs(noise.noise(Vector((x * 1.7, y * 1.3, 5.1)))) * 2
        pic = .9 + 1.7 * r * r + .4 * r2 + .16 * abs(x)
        z = z * (1 - m) + (rz(y) - .07 + (pic * m * 1.15) * sm(.25, 1.7, d) + .1 * m) * m + (.25 * d * m * (1 - m))
    if detail:
        z += .10 * noise.noise(Vector((x * .8, y * .8, 0))) * sm(.5, 1.4, d) + .025 * noise.noise(Vector((x * 4, y * 4, 3)))
    return z


def screen(x, y, z):
    return x, y * S58 + z * C58 


def reset(samples=32, transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 4
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value, b.inputs[1].default_value = (.62, .74, 1, 1), .62
    return s


def light(season=1):
    """soleil a gauche, assez bas : ombres douces vers la droite"""
    l = bpy.data.lights.new("s", "SUN")
    l.color = [(1, .93, .80), (1, .90, .72), (1, .82, .60), (.92, .94, 1)][season]
    l.energy, l.angle = [3.5, 3.9, 3.7, 3.0][season], .09
    o = bpy.data.objects.new("s", l)
    o.rotation_euler = (math.radians(26), math.radians(-44), math.radians(-14))
    bpy.context.collection.objects.link(o)


def camera(w, h, cx=0, cs=0, px=PX, tilt=TILT):
    """cadre w x h centre sur (cx, cs) en coordonnees ecran"""
    s = bpy.context.scene
    c = bpy.data.cameras.new("c")
    c.type, c.ortho_scale, c.clip_end = "ORTHO", max(w, h), 400
    o = bpy.data.objects.new("c", c)
    t = math.radians(tilt)
    up = Vector((0, math.sin(t), math.cos(t)))
    back = Vector((0, -math.cos(t), math.sin(t)))
    o.location = Vector((cx, 0, 0)) + up * cs + back * 90
    o.rotation_euler = (math.radians(90 - tilt), 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = round(w * px), round(h * px)


def srgb(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)


def mat(col, rough=.8, col2=None, nscale=3, bump=0, bscale=9, snow=0, emit=0, name="m"):
    """couleur avec variation ; snow : neige posee sur ce qui regarde le ciel"""
    col = srgb(col) if isinstance(col, str) else col
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt, L = m.node_tree, m.node_tree.links
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Base Color"].default_value = (*col, 1)
    if "Specular IOR Level" in b.inputs:
        b.inputs["Specular IOR Level"].default_value = .25
    out = None
    tc = nt.nodes.new("ShaderNodeTexCoord")
    if col2:
        col2 = srgb(col2) if isinstance(col2, str) else col2
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = nscale, 5
        L.new(tc.outputs["Object"], n.inputs["Vector"])
        r = nt.nodes.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .36, .64
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*col, 1), (*col2, 1)
        L.new(n.outputs["Fac"], r.inputs["Fac"])
        out = r.outputs["Color"]
    if snow:
        g = nt.nodes.new("ShaderNodeNewGeometry")
        x = nt.nodes.new("ShaderNodeSeparateXYZ")
        L.new(g.outputs["Normal"], x.inputs["Vector"])
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = .62 - .4 * snow, .80 - .4 * snow
        L.new(x.outputs["Z"], mr.inputs["Value"])
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        L.new(mr.outputs["Result"], mx.inputs["Factor"])
        if out:
            L.new(out, mx.inputs[6])
        else:
            mx.inputs[6].default_value = (*col, 1)
        mx.inputs[7].default_value = (.86, .90, .97, 1)
        out = mx.outputs[2]
    if out:
        L.new(out, b.inputs["Base Color"])
    if emit:
        b.inputs["Emission Color"].default_value = (*col, 1)
        b.inputs["Emission Strength"].default_value = emit
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = bscale, 4
        L.new(tc.outputs["Object"], n.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = bump, .05
        L.new(n.outputs["Fac"], bp.inputs["Height"])
        L.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def mesh(v, f, m, smooth=True):
    me = bpy.data.meshes.new("o")
    me.from_pydata(v, [], f)
    me.update()
    o = bpy.data.objects.new("o", me)
    bpy.context.collection.objects.link(o)
    if m:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    return o


def prim(kind, loc, scale, m, rot=(0, 0, 0), smooth=True, bevel=0, **k):
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=loc, rotation=[math.radians(a) for a in rot], **k)
    o = bpy.context.object
    o.scale = scale
    if m:
        o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = smooth
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 2
    return o


def box(x, y, z, w, d, h, m, rz=0, bevel=.012):
    """boite posee sur z"""
    o = prim("cube", (x, y, z + h / 2), (1, 1, 1), m, (0, 0, rz), False, 0, size=1)
    o.dimensions = (w, d, h)
    bpy.context.view_layer.update()
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 2
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return o


def blob(loc, scale, m, seed, rough=.25, f=1.4, sub=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = bpy.context.object
    off = Vector((seed * 7.13, seed * 3.7, seed * 1.9))
    for v in o.data.vertices:
        p = v.co.copy()
        q = p * (1 + noise.fractal(p * f + off, .9, 2.1, 3) * rough)
        v.co = Vector((q.x * scale[0], q.y * scale[1], q.z * scale[2]))
    o.location = loc
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def catcher(size=8, z=0):
    o = prim("plane", (0, 0, z), (1, 1, 1), mat("#808080"), size=size)
    o.is_shadow_catcher = True
    return o


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
