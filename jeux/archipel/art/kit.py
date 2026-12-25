"""Archipel Intérieur - outils communs aux rendus : lumière de jour, matières, formes."""
import bpy, math, random
from mathutils import Vector, noise, Matrix
R = math.radians


def reset(samples=40):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine, s.cycles.device, s.cycles.samples = "CYCLES", "CPU", samples
    s.cycles.use_denoising, s.cycles.max_bounces = True, 5
    s.render.film_transparent = True
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA"
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    b = w.node_tree.nodes["Background"].inputs
    b[0].default_value, b[1].default_value = (0.62, 0.72, 0.95, 1), 0.62


def link(o): bpy.context.collection.objects.link(o); return o


def sun(rot, col, power, angle=.12):
    l = bpy.data.lights.new("s", "SUN"); l.color, l.energy, l.angle = col, power, angle
    o = link(bpy.data.objects.new("s", l)); o.rotation_euler = [R(a) for a in rot]


def point(loc, col, power, r=.1):
    l = bpy.data.lights.new("p", "POINT"); l.color, l.energy, l.shadow_soft_size = col, power, r
    link(bpy.data.objects.new("p", l)).location = loc


def day(): sun((42, 8, 38), (1, .90, .74), 3.6); sun((60, 0, -140), (.6, .7, 1), .5, .8)


def cam(size, px, cz=0, tilt=33, yaw=0, cx=0, ratio=1.0):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.type, c.ortho_scale, c.clip_end = "ORTHO", size, 200
    o = link(bpy.data.objects.new("c", c)); t, y = R(tilt), R(yaw)
    o.location = (cx + 40 * math.cos(t) * math.sin(y), -40 * math.cos(t) * math.cos(y), cz + 40 * math.sin(t))
    o.rotation_euler = (R(90) - t, 0, y); s.camera = o
    s.render.resolution_x, s.render.resolution_y = px, round(px * ratio)


def mat(col, rough=.75, emit=0, ecol=None, col2=None, sc=2.2, bump=0, bs=9, metal=0, trans=0, coat=0):
    m = bpy.data.materials.new("m"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; I = b.inputs
    I["Base Color"].default_value, I["Roughness"].default_value, I["Metallic"].default_value = (*col, 1), rough, metal
    if coat: I["Coat Weight"].default_value = coat
    if trans: I["Transmission Weight"].default_value = trans
    if emit: I["Emission Color"].default_value, I["Emission Strength"].default_value = (*(ecol or col), 1), emit
    if col2 or bump:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        def nz(scale):
            n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, 6
            nt.links.new(tc.outputs["Object"], n.inputs["Vector"]); return n
        if col2:
            r = nt.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
            e[0].position, e[1].position, e[0].color, e[1].color = .4, .6, (*col, 1), (*col2, 1)
            nt.links.new(nz(sc).outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], I["Base Color"])
        if bump:
            p = nt.nodes.new("ShaderNodeBump"); p.inputs["Strength"].default_value, p.inputs["Distance"].default_value = bump, .15
            nt.links.new(nz(bs).outputs["Fac"], p.inputs["Height"]); nt.links.new(p.outputs["Normal"], I["Normal"])
    return m


def wood(c=(.55, .33, .16), d=(.42, .23, .10)): return mat(c, .6, col2=d, sc=1.6, bump=.15, bs=14)


def smooth(o, on=True):
    for p in o.data.polygons: p.use_smooth = on
    return o


def mesh(v, f, m, sm=True):
    me = bpy.data.meshes.new("m"); me.from_pydata(v, [], f); me.update(); me.materials.append(m)
    return smooth(link(bpy.data.objects.new("m", me)), sm)


def prim(kind, loc, sc, m, rot=(0, 0, 0), sm=True, bev=0, **k):
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=loc, rotation=[R(a) for a in rot], **k)
    o = bpy.context.object; o.scale = sc if hasattr(sc, "__len__") else (sc,) * 3; o.data.materials.append(m); smooth(o, sm)
    if bev:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        b = o.modifiers.new("b", "BEVEL"); b.width, b.segments = bev, 3
    return o


def box(x, y, z, w, d, h, m, rz=0, bev=.02, rx=0, ry=0): return prim("cube", (x, y, z + h / 2), (w, d, h), m, (rx, ry, rz), False, bev, size=1)
def ball(x, y, z, r, m, sub=3): return prim("ico_sphere", (x, y, z), r, m, subdivisions=sub)
def cyl(x, y, z, r, h, m, r2=None, n=32, rot=(0, 0, 0), sm=True): return prim("cone", (x, y, z + h / 2), 1, m, rot, sm, radius1=r, radius2=r if r2 is None else r2, depth=h, vertices=n)


def tube(pts, r, m, taper=None):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", r, 3
    s = c.splines.new("POLY"); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = taper(i / (len(pts) - 1)) if taper else 1
    o = link(bpy.data.objects.new("t", c)); o.data.materials.append(m); return o


def land(r, top, under, seed, h=1.05, flat=.05, spikes=0):
    """Île flottante : dessus plat à bord irrégulier, dessous en racine de roche."""
    off = Vector((seed * 3.1, seed * 5.7, 0)); A, K = 72, 16
    edge = [r * (1 + .10 * noise.noise(Vector((math.cos(a * 6.283 / A) * 1.6, math.sin(a * 6.283 / A) * 1.6, 0)) + off)) for a in range(A)]
    v, f = [(0, 0, flat)], []
    for j in range(1, 9):
        for i in range(A):
            a = i * 6.283185 / A; q = edge[i] * j / 8; x, y = math.cos(a) * q, math.sin(a) * q
            v.append((x, y, flat * (1 - (j / 8) ** 6) + .035 * noise.noise(Vector((x * 2.4, y * 2.4, seed)))))
    for i in range(A): a = i * 6.283185 / A; v.append((math.cos(a) * edge[i] * 1.035, math.sin(a) * edge[i] * 1.035, -.075 - .03 * noise.noise(Vector((i * .5, seed, 0)))))      # ourlet : la matière du dessus déborde sur la roche
    for i in range(A): f.append((0, 1 + i, 1 + (i + 1) % A))
    for j in range(8):
        for i in range(A): a, b = 1 + j * A + i, 1 + j * A + (i + 1) % A; f.append((a, a + A, b + A, b))
    mesh(v, f, top)
    v, f = [], []
    for j in range(K + 1):
        t = j / K
        for i in range(A):
            a = i * 6.283185 / A; q = edge[i] * (1.03 if j == 1 else 1) * (1 - t ** 1.25) ** .8 + .01
            p = Vector((math.cos(a) * q, math.sin(a) * q, -.02 - h * r * t ** .9))
            n = noise.fractal(p * 2.6 + off, .8, 2.1, 4) * .22 * r * min(1, t * 3)
            p.x += math.cos(a) * n; p.y += math.sin(a) * n; p.z += noise.noise(p * 3 + off) * .22 * h * t; v.append(p)
    for j in range(K):
        for i in range(A): a, b = j * A + i, j * A + (i + 1) % A; f.append((a, b, b + A, a + A))
    o = mesh(v, f, under); e = o.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = R(28); return edge


def rock(x, y, z, r, m, seed, sq=1.0):
    o = ball(x, y, z, 1, m, 3)
    for v in o.data.vertices: p = v.co.copy(); q = 1 + .5 * noise.noise(p * 1.3 + Vector((seed, 0, seed))); v.co = Vector((p.x * q * r, p.y * q * r, p.z * q * r * sq))
    return smooth(o, False)


def blob(x, y, z, r, m, seed=0, n=7, sq=.8):
    q = random.Random(seed)
    for i in range(n): a = i * 2.4; d = r * .55 * (i / n) ** .5; ball(x + math.cos(a) * d, y + math.sin(a) * d, z + q.uniform(-.2, .35) * r * sq, r * q.uniform(.45, .65), m)


def pine(x, y, z, h, m, tr):
    cyl(x, y, z, .04 * h, .3 * h, tr)
    for i in range(3): cyl(x, y, z + h * (.2 + .24 * i), h * (.27 - .065 * i), h * .36, m, 0, 9, (0, 0, i * 25), False)


def roof(x, y, z, w, d, h, m, rz=0):
    a = R(rz); v = []
    for px, py, pz in ((-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w, 0, h), (w, 0, h)): v.append((x + (px * math.cos(a) - py * math.sin(a)) / 2, y + (px * math.sin(a) + py * math.cos(a)) / 2, z + pz))
    v = [Vector(p) for p in v]; v[4].y, v[5].y = v[4].y, v[5].y
    o = mesh(v, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)], m, False); return o


def flag(x, y, z, h, m, pole, w=.3):
    cyl(x, y, z, .018, h, pole); v = []
    for i in range(9):
        for j in (0, 1): v.append((x + i / 8 * w, y - .05 * math.sin(i * .9), z + h - .03 - j * w * .62 * (1 - i / 8 * .25)))
    mesh(v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(8)], m)


def maud(x, y, z, s=1, rz=0, sit=False, arm=.4, who="maud"):
    """Petites figurines de maquette, sans visage détaillé."""
    C = dict(maud=((.12, .25, .50), (.86, .80, .70), (.10, .05, .04), (.80, .52, .38)), karim=((.10, .48, .46), (.10, .48, .46), (.03, .02, .02), (.52, .30, .18)),
             lucie=((.62, .16, .22), (.62, .16, .22), (.32, .16, .06), (.82, .55, .42)), emile=((.32, .30, .26), (.70, .62, .46), (.85, .85, .84), (.80, .55, .42)))[who]
    pant, shirt, hair, skin = (mat(c, .8) for c in C); shoe = mat((.12, .07, .05)); b = []
    def P(px, py, pz): a = R(rz); return (x + s * (px * math.cos(a) - py * math.sin(a)), y + s * (px * math.sin(a) + py * math.cos(a)), z + s * pz)
    dz = -.22 if sit else 0
    for q in (-.075, .075):
        if sit: tube([P(q, 0, .36 + dz + .1), P(q, -.30, .36 + dz + .1), P(q, -.32, .02)], .062 * s, pant); ball(*P(q, -.36, .03), .06 * s, shoe)
        else: tube([P(q, 0, .42), P(q, 0, .03)], .064 * s, pant); ball(*P(q, -.03, .03), .062 * s, shoe)
    prim("uv_sphere", P(0, 0, .58 + dz), (.15 * s, .115 * s, .24 * s), pant if who == "maud" else shirt); prim("uv_sphere", P(0, 0, .70 + dz), (.155 * s, .11 * s, .13 * s), shirt)
    for q in (-1, 1): tube([P(q * .14, 0, .76 + dz), P(q * .22, -.04, .60 + dz), P(q * .17, -.05 - .22 * arm, .50 + dz + .2 * arm)], .042 * s, shirt); ball(*P(q * .17, -.05 - .24 * arm, .50 + dz + .2 * arm), .044 * s, skin)
    ball(*P(0, -.01, .97 + dz), .135 * s, skin); prim("uv_sphere", P(0, .025, 1.005 + dz), (.15 * s, .145 * s, .135 * s), hair)
    for q in (-.05, .05): ball(*P(q, -.135, .97 + dz), .014 * s, shoe, 2)
    if who == "maud": prim("torus", P(0, .0, 1.03 + dz), (s, s, s), mat((.90, .38, .10), .8), (-14, 0, rz), major_radius=.143, minor_radius=.026); ball(*P(.0, .17, 1.03 + dz), .05 * s, hair)
    if who == "lucie": ball(*P(0, .13, .90 + dz), .10 * s, hair)
