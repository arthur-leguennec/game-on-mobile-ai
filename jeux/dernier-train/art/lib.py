"""Outils communs : materiaux, primitives, eclairage. Echelle : 1 unite = une demi-place assise environ (50 px CSS)."""
import bpy, math, random
from mathutils import Vector
S = bpy.data
rad = math.radians
_m = {}

def reset(px, w, h, cx, cz, tilt=5, samples=56, amb=(0.20, 0.22, 0.36), amp=0.7):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear()
    s = bpy.context.scene; r = s.render
    r.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 4
    r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    wd = S.worlds.new("w"); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes["Background"]
    b.inputs[0].default_value = (*amb, 1); b.inputs[1].default_value = amp
    c = S.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); c.clip_end = 200; o = S.objects.new("c", c); t = rad(tilt)
    o.location = (cx, -60 * math.cos(t), cz + 60 * math.sin(t)); o.rotation_euler = (rad(90 - tilt), 0, 0)
    bpy.context.collection.objects.link(o); s.camera = o; r.resolution_x, r.resolution_y = round(w * px), round(h * px)

def link(o): bpy.context.collection.objects.link(o); return o
def sun(rot, col, e, ang=.2):
    l = S.lights.new("s", "SUN"); l.color, l.energy, l.angle = col, e, ang; o = link(S.objects.new("s", l)); o.rotation_euler = [rad(a) for a in rot]
def lamp(p, col, e, r=.12):
    l = S.lights.new("p", "POINT"); l.color, l.energy, l.shadow_soft_size = col, e, r; link(S.objects.new("p", l)).location = p
def area(p, rot, col, e, sx, sy):
    l = S.lights.new("a", "AREA"); l.color, l.energy, l.shape, l.size, l.size_y = col, e, "RECTANGLE", sx, sy; o = link(S.objects.new("a", l)); o.location = p; o.rotation_euler = [rad(a) for a in rot]

def hexc(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)

def mat(col, rough=.6, metal=0, emit=0, grain=0, col2=None, scale=(3, 3, 3), bump=0, sheen=0, alpha=1):
    """col : '#rrggbb'. grain : veines etirees selon scale."""
    k = (col, rough, metal, emit, grain, col2, scale, bump, sheen, alpha)
    if k in _m: return _m[k]
    m = S.materials.new("m"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; c = (*hexc(col), 1)
    b.inputs["Base Color"].default_value = c; b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Alpha"].default_value = alpha
    if emit: b.inputs["Emission Color"].default_value = c; b.inputs["Emission Strength"].default_value = emit
    if grain or bump:
        tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = scale
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Detail"].default_value = 6; n.inputs["Scale"].default_value = 2
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], n.inputs["Vector"])
        if grain:
            r = nt.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position, e[1].position = .5 - .22, .5 + .22
            d = hexc(col2) if col2 else tuple(x * (1 - grain) for x in c[:3]); e[0].color = (*d, 1); e[1].color = c
            nt.links.new(n.outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
        if bump:
            bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .03
            nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    _m[k] = m; return m

wood = lambda c, d=None, ax="x": mat(c, .55, grain=.45, col2=d, scale=(1, 6, 9) if ax == "x" else (9, 6, 1), bump=.25)
brass = lambda: mat("#e0aa4a", .28, .95)
iron = lambda c="#30333c": mat(c, .5, .55, grain=.3, scale=(4, 4, 4))
velvet = lambda c: mat(c, .85, sheen=.6, grain=.18, scale=(5, 5, 5))
glow = lambda c, e: mat(c, .5, emit=e)

def add(kind, loc, scl, m, rot=(0, 0, 0), smooth=True, bev=0, **k):
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=loc, rotation=[rad(a) for a in rot], **k)
    o = bpy.context.object; o.scale = scl; o.data.materials.append(m)
    if smooth and kind != "cube": bpy.ops.object.shade_smooth()
    if bev:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 3; bpy.ops.object.shade_smooth_by_angle(angle=rad(40))
    return o
def box(x0, x1, y0, y1, z0, z1, m, bev=.015, rot=(0, 0, 0)):
    return add("cube", ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2), m, rot, bev=min(bev, abs(x1 - x0) / 3, abs(y1 - y0) / 3, abs(z1 - z0) / 3))
def ball(p, r, m, s=(1, 1, 1), seg=32): return add("uv_sphere", p, [r * a for a in s], m, segments=seg, ring_count=seg // 2)
def cyl(p, r, h, m, rot=(0, 0, 0), bev=.01, v=40): return add("cylinder", p, (r, r, h / 2), m, rot, bev=bev, vertices=v)
def cone(p, r1, r2, h, m, rot=(0, 0, 0), v=40, bev=0): return add("cone", p, (1, 1, 1), m, rot, bev=bev, vertices=v, radius1=r1, radius2=r2, depth=h)
def ring(p, r, t, m, rot=(90, 0, 0)): return add("torus", p, (1, 1, 1), m, rot, major_radius=r, minor_radius=t, major_segments=48, minor_segments=12)
def tube(pts, r, m, taper=None):
    c = S.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True; sp = c.splines.new("NURBS" if len(pts) > 2 else "POLY"); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = taper(i / (len(pts) - 1)) if taper else 1
    if len(pts) > 2: sp.use_endpoint_u = True; sp.order_u = 3
    o = link(S.objects.new("t", c)); c.materials.append(m); return o
def lathe(prof, m, p=(0, 0, 0), n=48):
    """profil [(r,z)...] tourne autour de z"""
    v, f = [], []; k = len(prof)
    for i in range(n):
        a = i / n * math.tau
        for r, z in prof: v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(n):
        for j in range(k - 1): a, b = i * k + j, ((i + 1) % n) * k + j; f.append((a, b, b + 1, a + 1))
    return mesh(v, f, m, p)
def mesh(v, f, m, p=(0, 0, 0), smooth=True):
    me = S.meshes.new("m"); me.from_pydata(v, [], f); me.update(); o = link(S.objects.new("m", me)); o.location = p; me.materials.append(m)
    if smooth: me.shade_smooth()
    return o
def prism(poly, y0, y1, m, bev=.02):
    """polygone (x,z) extrude en y"""
    n = len(poly); v = [(x, y0, z) for x, z in poly] + [(x, y1, z) for x, z in poly]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i + n, (i + 1) % n + n, (i + 1) % n, i) for i in range(n)]
    o = mesh(v, f, m, smooth=False)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 2
    return o
def curtain(x0, x1, y, z0, z1, m, waves=5, amp=.035, sw=0):
    """rideau plisse ; sw : resserre en bas vers x0 (-) ou x1 (+)"""
    n, k = waves * 8, 10; v, f = [], []
    for j in range(k + 1):
        t = j / k; q = 1 - abs(sw) * math.sin(min(1, t * 1.35) * math.pi * .55)
        for i in range(n + 1): u = i / n; x = x0 + (x1 - x0) * (u * q if sw <= 0 else 1 - (1 - u) * q); v.append((x, y + amp * math.sin(u * waves * math.tau), z1 + (z0 - z1) * t))
    for j in range(k):
        for i in range(n): a = j * (n + 1) + i; f.append((a, a + 1, a + n + 2, a + n + 1))
    o = mesh(v, f, m); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .012; return o
def save(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
