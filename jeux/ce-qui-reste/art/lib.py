"""Ce qui reste - outils Blender communs. Bois peint, tissu, lumière douce, caméra orthographique."""
import bpy, sys, math, random
from mathutils import Vector
R2 = math.sqrt(.5)
W = 7.0            # largeur du cadre, en unités
PX = 130           # pixels par unité, identique pour les pièces et les objets
HAUT, BAS = 6.6, 8.6   # le décor déborde : unités au-dessus et au-dessous du centre


def reset(samples=48, world=(1, .95, .9), strength=.55):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"
    s.cycles.samples = samples; s.cycles.use_denoising = True
    s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 3
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Punchy"; s.view_settings.exposure = .35
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (*world, 1); b.inputs[1].default_value = strength


NB = [0]
def nom():
    NB[0] += 1; return f"o{NB[0]}"
def link(o): bpy.context.collection.objects.link(o); return o


def camera(az=45, el=30, w=W, h=W, cx=0, cy=0, px=PX):
    s = bpy.context.scene; a, e = math.radians(az), math.radians(el)
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); c.clip_end = 200
    o = link(bpy.data.objects.new("c", c))
    right = Vector((math.cos(a), math.sin(a), 0)); back = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    up = back.cross(right)
    o.location = right * cx + up * cy + back * 60
    o.rotation_euler = (math.pi / 2 - e, 0, a)
    s.camera = o; s.render.resolution_x, s.render.resolution_y = round(w * px), round(h * px)
    return a


def sun(az, left=50, high=48, col=(1, .93, .82), power=3.2, angle=.25):
    """Soleil placé dans le repère de l'écran : vient de la gauche, de devant et d'en haut."""
    l = bpy.data.lights.new("s", "SUN"); l.color, l.energy, l.angle = col, power, angle
    o = link(bpy.data.objects.new("s", l)); o.rotation_euler = (math.radians(90 - high), 0, math.radians(az - left))


def area(loc, tgt, size, col, power):
    l = bpy.data.lights.new("a", "AREA"); l.color, l.energy, l.size = col, power, size
    o = link(bpy.data.objects.new("a", l)); o.location = loc; o.visible_camera = False; o.visible_glossy = False
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def point(loc, col, power, r=.12):
    l = bpy.data.lights.new("p", "POINT"); l.color, l.energy, l.shadow_soft_size = col, power, r
    link(bpy.data.objects.new("p", l)).location = loc


MC = {}
def mat(col, rough=.55, emit=0, bump=.12, bscale=22, col2=None, pat=None, metal=0, alpha=1, scale=3, coat=0):
    """col2 + pat : 'raie', 'pois', 'bruit', 'bois', 'carreau'."""
    k = (col, rough, emit, bump, bscale, col2, pat, metal, alpha, scale, coat)
    if k in MC:
        try: MC[k].name; return MC[k]
        except ReferenceError: pass
    m = bpy.data.materials.new("m"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; I = b.inputs
    I["Base Color"].default_value = (*col, 1); I["Roughness"].default_value = rough; I["Metallic"].default_value = metal
    I["Alpha"].default_value = alpha; I["Coat Weight"].default_value = coat; I["Coat Roughness"].default_value = .3
    if emit: I["Emission Color"].default_value = (*col, 1); I["Emission Strength"].default_value = emit
    tc = nt.nodes.new("ShaderNodeTexCoord"); N = lambda t: nt.nodes.new(t); L = nt.links.new
    if col2:
        r = N("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = (*col, 1); r.color_ramp.elements[1].color = (*col2, 1); e = r.color_ramp.elements
        if pat == 'raie':
            t = N("ShaderNodeTexWave"); t.bands_direction = 'DIAGONAL' if False else 'X'; t.inputs["Scale"].default_value = scale; e[0].position, e[1].position = .46, .54
            mp = N("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, .7854); L(tc.outputs["Object"], mp.inputs[0]); L(mp.outputs[0], t.inputs["Vector"]); out = t.outputs["Fac"]
        elif pat == 'pois':
            t = N("ShaderNodeTexVoronoi"); t.inputs["Scale"].default_value = scale; t.inputs["Randomness"].default_value = .0; e[0].color, e[1].color = (*col2, 1), (*col, 1); e[0].position, e[1].position = .22, .27
            L(tc.outputs["Object"], t.inputs["Vector"]); out = t.outputs["Distance"]
        elif pat == 'carreau':
            t = N("ShaderNodeTexChecker"); t.inputs["Scale"].default_value = scale; L(tc.outputs["Object"], t.inputs["Vector"]); out = t.outputs["Fac"]
        elif pat == 'bois':
            t = N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; t.inputs["Detail"].default_value = 5; mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.35, 5, 5)
            L(tc.outputs["Object"], mp.inputs[0]); L(mp.outputs[0], t.inputs["Vector"]); e[0].position, e[1].position = .35, .68; out = t.outputs["Fac"]
        else:
            t = N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; t.inputs["Detail"].default_value = 5; L(tc.outputs["Object"], t.inputs["Vector"]); e[0].position, e[1].position = .38, .62; out = t.outputs["Fac"]
        L(out, r.inputs["Fac"]); L(r.outputs["Color"], I["Base Color"])
    if bump:
        n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = bscale; n.inputs["Detail"].default_value = 4; L(tc.outputs["Object"], n.inputs["Vector"])
        bp = N("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .05; L(n.outputs["Fac"], bp.inputs["Height"]); L(bp.outputs["Normal"], I["Normal"])
    if not emit and alpha == 1 and not metal:
        ao = N("ShaderNodeAmbientOcclusion"); ao.samples = 4; ao.inputs["Distance"].default_value = .22; mr = N("ShaderNodeMapRange"); mr.inputs[1].default_value = .15; mr.inputs[2].default_value = .85; mr.inputs[3].default_value = .42; mr.inputs[4].default_value = 1; L(ao.outputs["AO"], mr.inputs[0])
        g = N("ShaderNodeTexNoise"); g.inputs["Scale"].default_value = 1.3; g.inputs["Detail"].default_value = 6; L(tc.outputs["Object"], g.inputs["Vector"]); m2 = N("ShaderNodeMapRange"); m2.inputs[1].default_value = .3; m2.inputs[2].default_value = .7; m2.inputs[3].default_value = .84; m2.inputs[4].default_value = 1.12; L(g.outputs["Fac"], m2.inputs[0]); mu = N("ShaderNodeMath"); mu.operation = 'MULTIPLY'; L(mr.outputs[0], mu.inputs[0]); L(m2.outputs[0], mu.inputs[1])
        vs = N("ShaderNodeVectorMath"); vs.operation = 'SCALE'; src = I["Base Color"].links[0].from_socket if I["Base Color"].is_linked else None
        if src: L(src, vs.inputs[0])
        else: vs.inputs[0].default_value = col
        L(mu.outputs[0], vs.inputs["Scale"]); L(vs.outputs[0], I["Base Color"])
    MC[k] = m; return m


def fin(o, m, bev=0, smooth=True, seg=3):
    o.data.materials.append(m)
    if smooth:
        o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    if bev:
        b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .7
        n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = False
    return o


def box(c, s, m, bev=.03, rot=(0, 0, 0)):
    """c = centre du bas, s = dimensions."""
    x, y, z = (v / 2 for v in s)
    V = [(a * x, b * y, h * s[2]) for h in (0, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = bpy.data.meshes.new(nom()); me.from_pydata(V, [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    o = link(bpy.data.objects.new(nom(), me)); o.location = c; o.rotation_euler = [math.radians(a) for a in rot]
    return fin(o, m, min(bev, min(s) * .45) if max(s) > .14 else 0, max(s) > .14)


def lathe(c, prof, m, seg=40, rot=(0, 0, 0), sc=(1, 1, 1)):
    """prof = [(rayon, hauteur), ...] de bas en haut."""
    V, F, n = [], [], len(prof)
    for r, z in prof:
        for i in range(seg): a = i / seg * math.tau; V.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(n - 1):
        for i in range(seg): k = (i + 1) % seg; F.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    F.append(tuple(reversed(range(seg)))); F.append(tuple(range((n - 1) * seg, n * seg)))
    me = bpy.data.meshes.new(nom()); me.from_pydata(V, [], F); o = link(bpy.data.objects.new(nom(), me)); o.location = c; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = sc
    fin(o, m); s = o.modifiers.new("e", "EDGE_SPLIT"); s.split_angle = math.radians(50); return o


def cyl(c, r, h, m, r2=None, bev=.02, rot=(0, 0, 0), seg=40):
    r2 = r if r2 is None else r2; b = min(bev, h * .4, r * .4 if r else 1)
    return lathe(c, [(max(r - b, .001), 0), (r, b), (r2, h - b), (max(r2 - b, .001), h)], m, seg, rot)


SPH = {}
def ball(c, r, m, sc=(1, 1, 1), rot=(0, 0, 0), seg=28):
    k = (seg, seg // 2)
    if k not in SPH:
        a, b = k; V = [(0, 0, 1)] + [(math.sin(math.pi * j / b) * math.cos(math.tau * i / a), math.sin(math.pi * j / b) * math.sin(math.tau * i / a), math.cos(math.pi * j / b)) for j in range(1, b) for i in range(a)] + [(0, 0, -1)]
        F = [(0, 1 + i, 1 + (i + 1) % a) for i in range(a)] + [(1 + j * a + i, 1 + (j + 1) * a + i, 1 + (j + 1) * a + (i + 1) % a, 1 + j * a + (i + 1) % a) for j in range(b - 2) for i in range(a)] + [(len(V) - 1, 1 + (b - 2) * a + (i + 1) % a, 1 + (b - 2) * a + i) for i in range(a)]; SPH[k] = (V, F)
    V, F = SPH[k]; me = bpy.data.meshes.new(nom()); me.from_pydata([(x * r, y * r, z * r) for x, y, z in V], [], F); o = link(bpy.data.objects.new(nom(), me)); o.location = c; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = sc; return fin(o, m)


def torus(c, R, r, m, rot=(0, 0, 0), sc=(1, 1, 1)):
    a, b = (48, 12) if R > .06 else (28, 8); V = [((R + r * math.cos(math.tau * j / b)) * math.cos(math.tau * i / a), (R + r * math.cos(math.tau * j / b)) * math.sin(math.tau * i / a), r * math.sin(math.tau * j / b)) for i in range(a) for j in range(b)]; F = [(i * b + j, ((i + 1) % a) * b + j, ((i + 1) % a) * b + (j + 1) % b, i * b + (j + 1) % b) for i in range(a) for j in range(b)]
    me = bpy.data.meshes.new(nom()); me.from_pydata(V, [], F); o = link(bpy.data.objects.new(nom(), me)); o.location = c; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = sc; return fin(o, m)


def tube(pts, r, m, smooth=True, taper=None):
    cu = bpy.data.curves.new(nom(), "CURVE"); cu.dimensions = "3D"; cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = r, 4, True
    sp = cu.splines.new("BEZIER" if smooth else "POLY"); P = sp.bezier_points if smooth else sp.points; P.add(len(pts) - 1)
    for i, p in enumerate(pts):
        P[i].co = p if smooth else (*p, 1)
        if smooth: P[i].handle_left_type = P[i].handle_right_type = "AUTO"
        if taper: P[i].radius = taper[i]
    o = link(bpy.data.objects.new(nom(), cu)); o.data.materials.append(m); return o


def panel(verts, m, thick=0):
    me = bpy.data.meshes.new("p"); me.from_pydata(verts, [], [tuple(range(len(verts)))]); o = link(bpy.data.objects.new("p", me)); o.data.materials.append(m)
    if thick: s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = thick
    return o


def text(s, c, size, m, rot=(90, 0, 0), depth=.01):
    cu = bpy.data.curves.new("x", "FONT"); cu.body = s; cu.size = size; cu.extrude = depth; cu.align_x = "CENTER"; cu.align_y = "CENTER"
    o = link(bpy.data.objects.new("x", cu)); o.location = c; o.rotation_euler = [math.radians(a) for a in rot]; o.data.materials.append(m); return o


def catcher(z=0, size=30):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z)); o = bpy.context.object; o.is_shadow_catcher = True; return o


def save(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)


# --- bois, murs, sols
def planks(x0, x1, y0, y1, z, cols, w=.42, along='x', th=.06):
    random.seed(4); a, b = (y0, y1) if along == 'x' else (x0, x1); n = round((b - a) / w); w = (b - a) / n
    for i in range(n):
        c = cols[i % len(cols)]; k = .88 + .2 * random.random(); c = tuple(v * k for v in c); m = mat(c, .5, col2=tuple(v * .72 for v in c), pat='bois', scale=2.2, bump=.1)
        t0, t1 = (x0, x1) if along == 'x' else (y0, y1); cut = t0 + (t1 - t0) * (.25 + .5 * random.random())
        for u, v in ((t0, cut), (cut, t1)):
            ce = ((u + v) / 2, a + (i + .5) * w, z - th) if along == 'x' else (a + (i + .5) * w, (u + v) / 2, z - th)
            o = box(ce, ((v - u) - .012, w - .012, th) if along == 'x' else (w - .012, (v - u) - .012, th), m, .012)


def tiles(x0, x1, y0, y1, z, c1, c2, n=8):
    dx, dy = (x1 - x0) / n, (y1 - y0) / n
    for i in range(n):
        for j in range(n): box((x0 + (i + .5) * dx, y0 + (j + .5) * dy, z - .05), (dx - .015, dy - .015, .05), mat(c1 if (i + j) % 2 else c2, .3, bump=.04, coat=.3), .012)


S = 2.6   # demi-côté d'une pièce
def wall(side, holes, m, h=3.0, skirt=None, th=.16, top=None):
    """side 'g' : mur gauche (x=-S) ; 'd' : mur droit (y=S). holes = [(centre, bas, largeur, hauteur)]"""
    def b(u0, u1, z0, z1, mm, t=th, off=0):
        if u1 - u0 < .01 or z1 - z0 < .01: return
        if side == 'g': box((-S - t / 2 + off, (u0 + u1) / 2, z0), (t, u1 - u0, z1 - z0), mm, .006)
        else: box(((u0 + u1) / 2, S + t / 2 - off, z0), (u1 - u0, t, z1 - z0), mm, .006)
    u = -S if side == 'g' else -S - th
    end = S
    for c, z, w, hh in sorted(holes):
        b(u, c - w / 2, 0, h, m); b(c - w / 2, c + w / 2, 0, z, m); b(c - w / 2, c + w / 2, z + hh, h, m); u = c + w / 2
    b(u, end, 0, h, m)
    if skirt:
        u = -S
        for c, z, w, hh in sorted(holes):
            if z < .1: b(u, c - w / 2, 0, .22, skirt, .05, .05); u = c + w / 2
        b(u, end, 0, .22, skirt, .05, .05)
    b(-S - (th if side == 'd' else 0), end, h, h + .07, top or skirt or m, th + .06, .03)


def slab(m, x0=-S - .16, x1=S, y0=-S, y1=S + .16, z=-.06, th=.26): box(((x0 + x1) / 2, (y0 + y1) / 2, z - th), (x1 - x0, y1 - y0, th), m, .05)


def window(side, c, z, w, h, frame, sky=(.75, .88, 1), glow=2.2, curt=None):
    P = (lambda a, u, zz: (-S + a, u, zz)) if side == 'g' else (lambda a, u, zz: (u, S - a, zz))
    D = (lambda t, u, zz: (t, u, zz)) if side == 'g' else (lambda t, u, zz: (u, t, zz))
    box(P(-.2, c, z), D(.02, w, h), mat(sky, 1, emit=glow, bump=0), .001)
    for d in (-w / 2, w / 2, 0): box(P(-.04, c + d, z), D(.1, .07 if d else .05, h), frame, .015)
    for zz in (z - .03, z + h - .04, z + h * .55): box(P(-.04, c, zz), D(.1, w + .07, .06), frame, .015)
    box(P(.06, c, z - .08), D(.34, w + .2, .07), frame, .02)
    if curt:
        for sgn in (-1, 1):
            for i in range(4): cyl(P(.1, c + sgn * (w / 2 + .02 - i * .075), z - .02), .055, h + .18, curt, bev=.03, seg=16)
        tube([P(.1, c - w / 2 - .2, z + h + .18), P(.1, c + w / 2 + .2, z + h + .18)], .022, mat((.45, .3, .14), .4), False)


def door(side, c, w, h, m, knob=(.8, .6, .2)):
    P = (lambda a, u, zz: (-S + a, u, zz)) if side == 'g' else (lambda a, u, zz: (u, S - a, zz)); D = (lambda t, u, zz: (t, u, zz)) if side == 'g' else (lambda t, u, zz: (u, t, zz))
    box(P(-.03, c, 0), D(.09, w, h), m, .015)
    for z0, z1 in ((.18, h * .45), (h * .52, h - .16)): box(P(.02, c, z0), D(.05, w - .3, z1 - z0), m, .03)
    for d in (-1, 1): box(P(.03, c + d * (w / 2 + .05), 0), D(.1, .1, h), m, .015)
    box(P(.032, c, h - .005), D(.115, w + .22, .12), m, .015); ball(P(.1, c + w * .36, h * .47), .05, mat(knob, .25, metal=1, bump=0))


def stool(x, y, m, h=.5, r=.36):
    cyl((x, y, h - .09), r, .09, m, bev=.03)
    for a in (45, 135, 225, 315): t = math.radians(a); tube([(x + r * .6 * math.cos(t), y + r * .6 * math.sin(t), h - .08), (x + r * .9 * math.cos(t), y + r * .9 * math.sin(t), 0)], .04, m, False)
