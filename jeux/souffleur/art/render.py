"""Le Souffleur - atelier, four, outils, canne, clients et organes de verre, modelés et rendus sous Blender 4.5.
Usage : blender -b -t N -P art/render.py -- <dossier> <nom> [<nom> ...]
  atelier : bg<niveau>_<lune|feu>   four : four<niveau>_<lune|feu>, bord<niveau>_<lune|feu>   outils<n>_<lune|feu>
  sprites : voir SPR. Même caméra pour tout l'atelier : les calques se superposent au pixel près.
Repère : 1 unité = 1 unité du jeu ; l'écran fait 12,43 x 22,2 ; z = hauteur. Caméra orthographique légèrement plongeante."""
import bpy, sys, math, random, os
VITE = float(os.environ.get('VITE', 1))          # VITE=.35 : aperçu rapide
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; OUT, NAMES = A[0], A[1:]
H, WD = 22.2, 12.4333
rad = math.radians


def reset(w, h, spp, transp):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .03
    s.cycles.max_bounces = 7; s.cycles.transparent_max_bounces = 12; s.cycles.transmission_bounces = 7; s.cycles.sample_clamp_indirect = 4; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = transp; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if transp else "RGB"
    s.view_settings.view_transform = "Filmic" if not transp else "Standard"; s.view_settings.look = "None" if transp else "High Contrast"
    wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0, 0, 0, 1); return bg


def mat(name, col, rough=.6, metal=0, emit=0, noise=0, scale=4, bump=0, trans=0, coat=0, ior=1.45, col2=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; I = b.inputs
    I["Base Color"].default_value = (*col, 1); I["Roughness"].default_value = rough; I["Metallic"].default_value = metal; I["Transmission Weight"].default_value = trans; I["IOR"].default_value = ior; I["Coat Weight"].default_value = coat
    if emit: I["Emission Color"].default_value = (*col, 1); I["Emission Strength"].default_value = emit
    if noise or bump:
        tc = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 7; nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        if noise:
            r = nt.nodes.new("ShaderNodeValToRGB"); c2 = col2 or tuple(c * (1 - noise) for c in col); r.color_ramp.elements[0].color = (*c2, 1); r.color_ramp.elements[1].color = (*col, 1); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
            nt.links.new(n.outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], I["Base Color"])
        if bump: bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .1; nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], I["Normal"])
    return m


def obj(o, m, smooth=False, bev=0, seg=2):
    if m: o.data.materials.append(m)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = seg
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o


def box(x, y, z, sx, sy, sz, m, bev=.04, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=[rad(a) for a in rot]); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False); return obj(o, m, bev=bev)


def ball(x, y, z, r, m, s=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=(x, y, z), rotation=[rad(a) for a in rot]); o = bpy.context.object; o.scale = s; return obj(o, m, True)


def cyl(x, y, z, r, h, m, rot=(0, 0, 0), bev=0, r2=None, v=40):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z), rotation=[rad(a) for a in rot]); o = bpy.context.object; obj(o, m, True, bev)
    e = o.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = rad(40); return o


def torus(x, y, z, R, r, m, rot=(0, 0, 0), s=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=14, location=(x, y, z), rotation=[rad(a) for a in rot]); o = bpy.context.object; o.scale = s; return obj(o, m, True)


def tube(pts, r, m, cyc=False, taper=None):
    c = bpy.data.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new("NURBS"); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = taper(i / (len(pts) - 1)) if taper else 1
    s.order_u = 4; s.use_endpoint_u = True; s.use_cyclic_u = cyc; s.resolution_u = 10; o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); c.materials.append(m); c.use_fill_caps = True; return o


def lathe(x, y, z, prof, m, seg=48, solid=0):
    vs, fs = [], []
    for r, h in prof:
        for k in range(seg): a = 2 * math.pi * k / seg; vs.append((r * math.cos(a), r * math.sin(a), h))
    for i in range(len(prof) - 1):
        for k in range(seg): a, b = i * seg + k, i * seg + (k + 1) % seg; fs.append((a, b, b + seg, a + seg))
    me = bpy.data.meshes.new("l"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("l", me); o.location = (x, y, z); bpy.context.collection.objects.link(o); obj(o, m, True)
    if solid: q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = solid
    ss = o.modifiers.new("ss", "SUBSURF"); ss.levels = ss.render_levels = 1; return o


def poly(pts, y, th, m, bev=.02):
    vs = [(p[0], y, p[1]) for p in pts]; me = bpy.data.meshes.new("p"); me.from_pydata(vs, [], [list(range(len(vs)))]); me.update(); o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o); obj(o, m)
    q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = th; q.offset = 0
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 3
    return o


def light(kind, loc, col, e, size=.3, rot=(0, 0, 0), sy=None):
    l = bpy.data.lights.new("l", kind); l.color = col; l.energy = e
    if kind == "AREA": l.size = size; l.shape = "RECTANGLE" if sy else "SQUARE"; l.size_y = sy or size
    elif kind == "SUN": l.angle = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new("l", l); o.location = loc; o.rotation_euler = [rad(a) for a in rot]; bpy.context.collection.objects.link(o); return o


TILT = 12


def cam_room():
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = H; c.clip_end = 200; o = bpy.data.objects.new("c", c); t = rad(TILT)
    o.location = (0, -60 * math.cos(t), H / 2 / math.cos(t) * 1 + 60 * math.sin(t)); o.rotation_euler = (rad(90) - t, 0, 0); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o


def scr(z, y=0): return (z - H / 2 / math.cos(rad(TILT))) * math.cos(rad(TILT)) + y * math.sin(rad(TILT)) + H / 2   # hauteur écran d'un point


FIRE = (1, .36, .07); MOON = (.30, .50, 1)
WY = 4.0                                      # plan du mur du fond
FY, FR, FZ = -.6, 3.0, 3.35                    # four : centre, rayon de la gueule, hauteur du bord


def arch(cx, hw, z0, z1, n=24):                # contour d'une fenêtre en ogive molle
    p = [(cx - hw, z0), (cx - hw, z1)]
    for i in range(1, n): a = math.pi * (1 - i / n); p.append((cx + hw * math.cos(a), z1 + hw * 1.12 * math.sin(a) ** .9))
    return p + [(cx + hw, z1), (cx + hw, z0)]


COLS = [(.55, .9, .95), (1, .62, .2), (.2, .4, 1), (.15, .8, .45), (1, .2, .28), (.65, .35, 1)]
def vessel(x, y, z, k, h, col, glow=0):
    m = mat("v", tuple(.35 + .65 * c for c in col), .04, trans=1, ior=1.3); q = m.node_tree.nodes["Principled BSDF"].inputs; q["Base Color"].default_value = (*col, 1); q["Emission Color"].default_value = (*col, 1); q["Emission Strength"].default_value = .012
    P = [[(.12, 0), (.42, .02), (.5, .25), (.42, .5), (.16, .68), (.1, .85), (.17, 1)], [(.2, 0), (.24, .02), (.09, .12), (.09, .3), (.36, .5), (.4, .75), (.3, 1)], [(.3, 0), (.34, .02), (.36, .4), (.2, .58), (.09, .7), (.09, 1), (.13, 1.02)], [(.1, 0), (.34, .06), (.46, .36), (.36, .66), (.2, .78), (.26, 1)], [(.25, 0), (.27, .03), (.2, .3), (.28, .55), (.14, .75), (.22, 1)]][k % 5]
    lathe(x, y, z, [(r * h, q * h) for r, q in P], m, solid=.035 * h)


def shell(lv, window=True):
    rnd = random.Random(5)
    wall = mat("mur", [(.20, .145, .115), (.21, .15, .115), (.17, .15, .14), (.10, .15, .17), (.09, .12, .19)][lv], .9, noise=.45, scale=1.3, bump=.35)
    wood = mat("bois", (.16, .08, .04), .65, noise=.55, scale=3, bump=.3); dark = mat("bois2", (.08, .04, .025), .6, noise=.4, scale=3, bump=.2)
    brass = mat("laiton", (.85, .52, .20), .25, 1); iron = mat("fer", (.09, .09, .10), .45, .9, bump=.15, scale=9); lead = iron if lv < 3 else brass
    # mur percé
    hw, z0, z1 = [2.2, 2.35, 2.55, 2.75, 2.95][lv], 8.6, [13.6, 13.9, 14.2, 14.8, 15.1][lv]
    w = box(0, WY + .4, 12, 26, .8, 30, wall, 0); a = arch(0, hw, z0, z1); cut = poly(a, WY + .4, 3, None, 0); cut.hide_render = True; bo = w.modifiers.new("b", "BOOLEAN"); bo.object = cut; bo.operation = "DIFFERENCE"; bo.solver = "EXACT"
    # pierres d'encadrement et appui
    st = mat("pierre", (.30, .23, .19) if lv < 3 else (.24, .30, .33), .85, noise=.35, scale=2.5, bump=.4)
    for i in range(len(a) - 1):
        (x0, h0), (x1, h1) = a[i], a[i + 1]; L = math.hypot(x1 - x0, h1 - h0); n = max(1, round(L / .85)); ang = math.degrees(math.atan2(h1 - h0, x1 - x0))
        for k in range(n):
            f = (k + .5) / n; box(x0 + (x1 - x0) * f - .22 * math.sin(rad(ang)), WY - .04, h0 + (h1 - h0) * f + .22 * math.cos(rad(ang)), L / n - .03, .34 + rnd.random() * .06, .46, st, .05, (0, -ang, 0))
    box(0, WY - .25, z0 - .2, hw * 2 + 1.2, .9, .34, st, .06)
    # résille art nouveau
    def lt(p, r=.055): tube([(x, WY + .32, z) for x, z in p], r, lead)
    top = z1 + hw * 1.12
    for s in (-1, 1):
        lt([(s * hw * .34, z0), (s * hw * .30, z0 + 2), (s * hw * .42, z0 + 3.6), (s * hw * .78, z1 - .2), (s * hw * .98, z1 + .5)]); lt([(0, z0 + 1.6), (s * hw * .2, z0 + 3.4), (s * hw * .1, z1 + .2), (s * hw * .55, z1 + hw * .62), (s * hw * .66, z1 + hw * .86)])
        lt([(s * hw, z0 + 1.5), (s * hw * .7, z0 + 1.9), (s * hw * .36, z0 + 2.2)], .045)
        if lv > 1: lt([(s * hw * .42, z0 + 3.6), (s * hw * .75, z0 + 3.2), (s * hw, z0 + 3.5)], .045); torus(s * hw * .62, WY + .32, z1 + .35, .42, .05, lead, (90, 0, 0))
    lt([(-hw, z0 + .05), (hw, z0 + .05)], .08)
    if lv >= 3:                                # vitraux
        for i in range(9):
            an = math.pi * (i + .5) / 9; c = COLS[i % 6]; m = mat("vit", c, .3, emit=.16); x, z = hw * .8 * math.cos(an), z1 + hw * .88 * math.sin(an); poly([(x + .3 * math.cos(q), z + .42 * math.sin(q)) for q in [j * math.pi / 6 for j in range(12)]], WY + .36, .03, m, 0)
    # charpente
    for z, y in ((20.6, 1.5),): box(0, y, z, 26, .8, .75, wood, .08)
    for x in (-4.75, 4.75): box(x, 2.6, 12, .62, .62, 26, wood, .08); tube([(x, 2.3, 16.6), (x * .84, 2.0, 18.6), (x * .52, 1.6, 20.4)], .19, wood)
    for x in (-2.4, 2.4): box(x, .3, 21.35, .55, 7, .6, dark, .06)
    bk = [mat("bk%d" % i, c, .9, noise=.4, scale=4, bump=.4) for i, c in enumerate([(.34, .15, .09), (.28, .12, .08), (.38, .20, .12)] if lv < 3 else [(.10, .22, .28), (.08, .17, .25), (.16, .27, .30)])]
    for cx, cz, n in ((-3.2, 16.0, 26), (3.4, 7.0, 34), (-2.9, 7.2, 22), (2.9, 17.4, 18), (0, 6.2, 30), (-3.9, 9.6, 16)):
        for k in range(n):
            q = rnd.gauss(0, .95), rnd.gauss(0, .6); j = round((cz + q[1]) / .34); x = (round((cx + q[0]) / .74) + .5 * (j % 2)) * .74
            if abs(x) > hw + .75 or j * .34 < z0 - .7: box(x, WY - .02, j * .34, .69, .12 + rnd.random() * .05, .29, bk[rnd.randrange(3)], .03)
    for x in [-5.6 + .62 * k for k in range(19)]: box(x, WY - .12, 1.6, .58, .16, 3.3 + .1 * rnd.random(), dark, .04)
    box(0, WY - .18, 3.35, 14, .26, .2, wood, .04)
    # sol dallé
    fl = mat("sol", (.15, .11, .095) if lv < 3 else (.10, .13, .15), .5 if lv < 2 else .3, noise=.4, scale=1.5, bump=.25)
    for i in range(-5, 6):
        for j in range(-5, 4): box(i * 1.62 + (j % 2) * .8, j * 1.3 + .4, -.1 + rnd.random() * .03, 1.57, 1.25, .2, fl, .05)
    # étagères
    sh = [[(-1, 11.4), (1, 9.6)], [(-1, 11.6), (1, 11.6), (-1, 8.6)], [(-1, 12.4), (1, 12.4), (-1, 9.3), (1, 9.3)], [(-1, 13.4), (1, 13.4), (-1, 10.7), (1, 10.7), (-1, 8), (1, 8)], [(-1, 14), (1, 14), (-1, 11.3), (1, 11.3), (-1, 8.6), (1, 8.6)]][lv]
    for s, z in sh:
        x = s * 4.25; box(x, 2.1, z, 1.75, 1.15, .14, wood, .04)
        for q in (-.6, .6): tube([(x + q, 2.55, z - .75), (x + q, 2.2, z - .5), (x + q, 1.8, z - .1)], .05, iron if lv < 2 else brass)
        n = [2, 2, 3, 3, 3][lv]
        for k in range(n):
            if rnd.random() < .92: vessel(x - .8 + 1.6 * (k + .5) / n, 2.0 + .25 * rnd.random(), z + .07, rnd.randrange(5), .85 + .75 * rnd.random(), COLS[rnd.randrange([2, 3, 4, 6, 6][lv])])
    # établi et seaux au sol
    box(-4.45, 1.0, 4.9, 2.3, 1.6, .24, wood, .05)
    for x in (-5.4, -3.5): box(x, 1.0, 2.4, .26, 1.3, 4.8, dark, .05)
    vessel(-3.75, .7, 5.02, 0, 1.1, COLS[1]); vessel(-4.55, 1.1, 5.02, 2, 1.5, COLS[2 if lv > 1 else 0])
    cyl(4.35, .3, 1.0, .85, 1.9, wood, r2=1.0)
    for z in (.5, 1.5): torus(4.35, .3, z, .90 + z * .06, .05, iron)
    for k in range(7): a = k * 2.4; tube([(4.35 + .4 * math.cos(a), .3 + .4 * math.sin(a), .6), (4.35 + .55 * math.cos(a), .3 + .5 * math.sin(a), 3), (4.35 + .8 * math.cos(a), .3 + .6 * math.sin(a), 4.6 + .9 * rnd.random())], .055, brass if k % 3 == 0 else iron)
    lamps = [[(-3.6, 17.4)], [(-3.7, 17.2), (3.7, 17.8)], [(-3.8, 17.0), (3.8, 17.0)], [(-3.5, 17.5), (3.5, 17.5), (-4.5, 15.6), (4.5, 15.6)], [(-3.6, 17.6), (3.6, 17.6), (-4.6, 15.8), (4.6, 15.8)]][lv]
    for i, (x, z) in enumerate(lamps):
        tube([(x, 1.2, 20.4), (x, 1.2, z + .6)], .025, iron); g = mat("lan", (1, .60, .22) if lv < 3 else [(1, .6, .22), (1, .5, .3), (.3, .8, .9), (.4, .9, .6)][i], .3, emit=2.0); ball(x, 1.2, z, .34, g, (1, 1, 1.25)); torus(x, 1.2, z + .42, .2, .05, brass if lv > 1 else iron); torus(x, 1.2, z - .42, .16, .04, brass if lv > 1 else iron)
    if lv >= 4:                                # lustre de verre soufflé
        for k in range(14): a = k * math.pi / 7; r = 2.3; x, y = r * math.cos(a), 1.2 + r * .6 * math.sin(a); tube([(0, 1.2, 20.2), (x * .5, y, 19.3), (x, y, 19.9)], .05, brass); ball(x, y, 19.85, .17, mat("b", COLS[k % 6], .1, emit=1.0), (1, 1, 1.4))
    if lv >= 2:                                # lierre en pot
        lf = mat("feuille", (.06, .20, .07), .5)
        for s in (-1, 1):
            for v in range(4):
                x0 = s * (hw + .5 - .3 * v); L = 1.2 + 1.1 * ((v * 7) % 3) / 2; tube([(x0, WY - .7, z0), (x0 + .12, WY - .75, z0 - L * .5), (x0 - .08, WY - .7, z0 - L)], .02, lf)
                for k in range(int(L * 7)): q = k / 7; a = rad(200 + 140 * ((k * 5) % 3) / 2); c, d = math.cos(a), math.sin(a); x1, zz = x0 + .1 * math.sin(k), z0 - q; poly([(x1 + c * u - d * w, zz + d * u + c * w) for u, w in ((0, 0), (.09, .09), (.2, .07), (.3, 0), (.2, -.07), (.09, -.09))], WY - .72 - .06 * (k % 3), .015, lf, 0)
    return hw, z0, z1, lamps


def outside(hw, z0, z1):                        # nuit de neige derrière la vitre
    sky = bpy.data.materials.new("ciel"); sky.use_nodes = True; nt = sky.node_tree; nt.nodes.clear(); o = nt.nodes.new("ShaderNodeOutputMaterial"); e = nt.nodes.new("ShaderNodeEmission"); r = nt.nodes.new("ShaderNodeValToRGB"); t = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(t.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs["Z"], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = .62
    cr = r.color_ramp.elements; cr[0].position = .10; cr[0].color = (.34, .50, .80, 1); cr[1].position = .52; cr[1].color = (.012, .035, .20, 1)
    box(0, 16, 14, 24, .1, 18, sky, 0); ball(.95, 15, z1 - 1.5, .72, mat("lune", (.95, .93, .8), emit=2.6))
    rnd = random.Random(11); star = mat("et", (.8, .9, 1), emit=5)
    for k in range(60): ball(rnd.uniform(-5, 5), 15.5, rnd.uniform(9.5, 16), rnd.uniform(.018, .045), star)
    snow = mat("neige", (.16, .26, .52), .9, emit=.16); house = mat("maison", (.02, .03, .08), .9, emit=.05); lit = mat("lum", (1, .56, .18), emit=5)
    for k in range(9):
        x = -5.4 + k * 1.35; h = rnd.uniform(1.2, 2.7); y = 12 + rnd.random(); b = 6.9; box(x, y, b + h / 2, 1.25, .8, h, house, 0); poly([(x - .8, b + h - .1), (x, b + h + .95), (x + .8, b + h - .1)], y - .3, 1, snow, .05); box(x + .3, y, b + h + .75, .2, .2, .8, house, 0)
        for q in range(2):
            if rnd.random() < .62: box(x - .28 + .5 * q, y - .45, b + h * .62, .2, .06, .3, lit, 0)
    for k in range(5): ball(-5 + k * 2.6, 9.5, 6.1, 2.1, snow, (1.2, .5, .75))


def furnace(lv, part, heat=True):
    rnd = random.Random(3); br = [mat("br%d" % i, c, .8, noise=.4, scale=3, bump=.4) for i, c in enumerate([[(.24, .20, .18), (.28, .22, .19), (.19, .16, .15)], [(.40, .17, .10), (.34, .13, .08), (.46, .22, .13)], [(.44, .17, .09), (.36, .12, .07), (.50, .24, .13)], [(.06, .22, .34), (.10, .34, .44), (.55, .62, .60)], [(.10, .10, .28), (.05, .20, .34), (.60, .44, .22)]][lv])]
    metal = [mat("m", (.10, .10, .11), .5, .9, bump=.2, scale=8), mat("m", (.10, .10, .11), .4, .95), mat("m", (.85, .36, .18), .28, 1), mat("m", (.85, .52, .20), .22, 1), mat("m", (1, .70, .28), .16, 1)][lv]
    rows, n = 7, 26
    for j in range(rows):
        z = .25 + j * .47; R = FR + .62 - .05 * j
        for k in range(n):
            a = 2 * math.pi * (k + .5 * (j % 2)) / n; y = math.sin(a)
            if part == "bord" and y > .02 or part == "four" and False: continue
            o = box(FX + R * math.cos(a), FY + R * y, z, .34 + rnd.random() * .05, 2 * math.pi * R / n - .04, .43, br[rnd.randrange(3) if lv < 3 else (k + j) % 3], .05 if lv < 3 else .03, (0, 0, math.degrees(a)))
    for r, z, t in ((FR + .22, FZ + .05, .27), (FR + .66, .3, .12)) + (((FR + .56, 1.75, .10),) if lv else ()):
        o = torus(FX, FY, z, r, t, metal)
        if part == "bord": cut = box(FX, FY + 5, z, 12, 10, 4, None, 0); cut.hide_render = True; b = o.modifiers.new("b", "BOOLEAN"); b.object = cut; b.operation = "DIFFERENCE"
    if lv >= 2:
        for k in range(12):
            a = math.pi * (1 + (k + .5) / 12); x, y = FX + (FR + .84) * math.cos(a), FY + (FR + .84) * math.sin(a); ball(x, y, 1.75, .13, metal if lv < 4 else mat("gem", COLS[k % 6], .1, emit=.7))
    if lv >= 3:
        for k in range(5): a = math.pi * (1 + (k + .5) / 5); x, y = FX + (FR + .86) * math.cos(a), FY + (FR + .8) * math.sin(a); tube([(x - .5, y, .9), (x - .1, y - .05, 1.3), (x + .35, y, 1.1), (x + .3, y, .7), (x, y, .75), (x + .05, y, 1.0)], .05, metal)
    if part == "four":
        inner = mat("dedans", (.5, .2, .1), .9, bump=.4, scale=3); lathe(FX, FY, 0, [(FR + .1, FZ + .1), (FR, 2.2), (FR - .3, .7)], inner)
        # braises et verre en fusion
        g = bpy.data.materials.new("fusion"); g.use_nodes = True; nt = g.node_tree; nt.nodes.clear(); o = nt.nodes.new("ShaderNodeOutputMaterial"); e = nt.nodes.new("ShaderNodeEmission"); r = nt.nodes.new("ShaderNodeValToRGB"); nn = nt.nodes.new("ShaderNodeTexNoise"); nn.inputs["Scale"].default_value = 1.6; nn.inputs["Detail"].default_value = 6; nn.inputs["Distortion"].default_value = 1.4
        t = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(t.outputs["Object"], nn.inputs[0]); nt.links.new(nn.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = 3.2 + .6 * lv if heat else 0; el = r.color_ramp.elements; el[0].position = .40; el[0].color = (.42, .025, .002, 1); el[1].position = .60; el[1].color = (1, .40, .05, 1)
        bpy.ops.mesh.primitive_circle_add(vertices=64, radius=FR + .05, fill_type="NGON", location=(FX, FY, 1.9)); obj(bpy.context.object, g)


FX = 0


def lights(kind, lamps, room=True):
    if kind == "feu":
        light("AREA", (0, -13, 9), (1, .42, .13), 420, 5, (62, 0, 0)); light("AREA", (-4, -7, 3), (1, .36, .08), 160, 2, (80, 0, -30))
        light("AREA", (0, FY, FZ + .1), FIRE, 1500, 5.2, (180, 0, 0)); light("POINT", (0, FY - .3, FZ + 2.4), (1, .45, .14), 420, 1.2)
        for x, z in lamps: light("POINT", (x, .75, z), (1, .55, .2), 90, .3)
    else:
        light("AREA", (0, WY + 1.2, 13), MOON, 900, 5.5, (-78, 0, 0), 8); light("AREA", (-5, -14, 24), (.35, .5, 1), 1300, 10, (38, -14, 0)); light("AREA", (7, -10, 12), (.3, .42, .9), 160, 6, (70, 0, 32))


def silhouettes(m):                            # rien de la pièce n'apparaît dans les calques, mais elle garde son ombre
    pass


# ---------------------------------------------------------------- sprites
def studio(w, h, px, cx=0, cz=0, warm=1):
    bg = reset(round(w * px), round(h * px), 72, True); bg.inputs[0].default_value = (.30, .36, .55, 1); bg.inputs[1].default_value = .55
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); o = bpy.data.objects.new("c", c); o.location = (cx, -30, cz); o.rotation_euler = (rad(90), 0, 0); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    light("AREA", (-5, -8, 7), (.75, .86, 1), 700, 4, (48, 0, -32)); light("AREA", (3, -5, -6), (1, .5, .2), 620 * warm, 4, (132, 0, 24)); light("AREA", (5, 4, 5), (.6, .75, 1), 500, 3, (-50, 0, 130))


def gl(v=.86, a=.62, rough=.12):               # verre teintable : blanc translucide et brillant
    m = mat("verre", (v, v, v), rough, coat=1); b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Alpha"].default_value = a; b.inputs["Emission Color"].default_value = (1, 1, 1, 1); b.inputs["Emission Strength"].default_value = .10; return m


def rib(pts, r, m): return tube([(x, -.06, z) for x, z in pts], r, m)


def s_oeil(): ball(0, 0, 0, .46, mat("o", (.96, .95, .90), .08, coat=1), (1, .6, 1.08))
def s_pupille(): ball(0, 0, 0, .44, mat("p", (.012, .012, .03), .05, coat=1), (1, .5, 1.05)); ball(-.14, -.3, .17, .12, mat("r", (1, 1, 1), emit=3)); ball(.13, -.3, -.15, .06, mat("r2", (1, .7, .4), emit=2))
def fan(n, a0, a1, L, m, r2, wob=.0):
    pts = [(0, -.1)]
    for i in range(n * 4 + 1): f = i / (n * 4); a = rad(a0 + (a1 - a0) * f); q = L * (1 - .13 * abs(math.sin(f * n * math.pi)) - wob * f); pts.append((q * math.cos(a), q * math.sin(a)))
    poly(pts, 0, .07, m, .03)
    for i in range(n + 1): a = rad(a0 + (a1 - a0) * i / n); rib([(0, 0), (L * .5 * math.cos(a), L * .5 * math.sin(a)), (L * .9 * math.cos(a), L * .9 * math.sin(a))], .028, r2)
def s_nageoire(): fan(4, -38, 48, 1.7, gl(), gl(.98, .95))
def s_queue(): fan(5, -58, 58, 1.9, gl(), gl(.98, .95), .0)
def leafy(p, a=.5, w=.03):
    m = gl(.9, a); poly(p, 0, .05, m, .02); c = [(q[0], q[1]) for q in p]; rib(c + [c[0]], w, gl(.98, .95))
def s_ailelib():
    p = [(0, 0), (.8, .30), (1.9, .52), (2.9, .46), (3.3, .20), (3.0, -.05), (2, -.16), (.8, -.10)]; leafy(p, .38)
    rib([(0, 0), (1.5, .16), (3.1, .22)], .022, gl(1, .95))
    for x in (.9, 1.5, 2.1, 2.6): rib([(x, -.08), (x + .12, .2), (x - .05, .46)], .016, gl(1, .9))
def s_aile():
    for i, (L, a) in enumerate([(2.5, 34), (2.4, 14), (2.1, -8), (1.7, -30), (1.2, -54)]):
        c, s = math.cos(rad(a)), math.sin(rad(a)); poly([(x * c - y * s, x * s + y * c) for x, y in [(0, -.18), (L * .6, -.27), (L * .92, -.18), (L, 0), (L * .9, .2), (L * .5, .26), (0, .2)]], -.05 * i, .06, gl(.9, .62), .03); rib([(0, 0), (L * .5 * c, L * .5 * s), (L * .92 * c, L * .92 * s)], .025, gl(1, .95))
def s_oreille(): poly([(-.55, 0), (-.42, .7), (-.02, 1.35), (.38, .72), (.55, 0)], 0, .2, gl(.9, .85), .08); poly([(-.28, .1), (-.18, .6), (0, .95), (.2, .6), (.28, .1)], -.14, .05, mat("in", (1, .62, .5), .3, emit=.3), .02)
def s_tentacule():
    m = gl(.92, .82); tube([(0, 0, 0), (.25, 0, -.7), (-.2, 0, -1.5), (.15, 0, -2.3), (.55, 0, -2.8), (.85, 0, -2.6), (.75, 0, -2.3)], .24, m, taper=lambda t: 1 - .82 * t)
    for i in range(5): ball([.16, .04, -.08, .02, .22][i], -.2, -.5 - .46 * i, .07 - .008 * i, gl(1, 1))
def s_filament(): m = gl(.95, .75); tube([(0, 0, 0), (.12, 0, -.9), (-.12, 0, -1.8), (.1, 0, -2.8), (-.04, 0, -3.6)], .07, m, taper=lambda t: 1 - .6 * t); ball(-.03, 0, -3.62, .11, gl(1, .95))
def s_antenne(): m = gl(.95, .95); tube([(0, 0, 0), (-.05, 0, .6), (.12, 0, 1.2), (.45, 0, 1.5)], .06, m); ball(.48, 0, 1.52, .16, gl(1, 1))
def s_bec(): lathe(0, 0, 0, [(.0, 0), (.02, 0)], None) if False else None; o = ball(0, 0, 0, .4, mat("bec", (1, .55, .12), .15, coat=1), (.62, .9, 1.0)); ball(0, -.3, -.22, .17, mat("bec2", (.85, .35, .06), .15, coat=1), (.8, .8, 1.1))
def s_patte(): m = mat("pat", (1, .55, .14), .2, coat=1); [ball(x, -.05, -.05, .2, m, (.85, .9, .62)) for x in (-.24, 0, .24)]; ball(0, 0, .06, .26, m, (1.2, .8, .7))
def s_epine(): cyl(0, 0, .35, .17, .8, gl(.95, .9), r2=.02)
def s_corne(): m = gl(.96, .95); tube([(0, 0, 0), (.1, 0, .5), (.42, 0, .95), (.9, 0, 1.15)], .2, m, taper=lambda t: 1 - .85 * t)
def s_dard(): cyl(0, 0, -.35, .2, .8, mat("d", (.10, .06, .05), .15, coat=1), r2=.02, rot=(180, 0, 0))
def s_carapace():
    for x, z, r in [(0, 0, .5), (-.82, .1, .42), (.82, .1, .42), (-.42, .66, .38), (.42, .66, .38), (-.42, -.6, .36), (.42, -.6, .36)]: poly([(x + r * math.cos(k * math.pi / 3 + .52), z + r * math.sin(k * math.pi / 3 + .52)) for k in range(6)], 0, .12, gl(.95, .6), .07)
def s_palme(): poly([(0, .22), (.6, .42), (1.25, .30), (1.6, -.1), (1.35, -.5), (.8, -.42), (.3, -.24), (0, -.2)], 0, .2, gl(.9, .82), .09)
def s_flamme():
    for s, h, c in ((1, 1.7, (1, .30, .05)), (.62, 1.15, (1, .62, .12)), (.34, .7, (1, .92, .5))): poly([(-.42 * s, .12 * s), (-.5 * s, .5 * s), (-.25 * s, .8 * s), (-.3 * s, 1.15 * s), (.02, h), (.1 * s, 1.0 * s), (.34 * s, 1.15 * s), (.5 * s, .55 * s), (.36 * s, .1 * s), (0, 0)], -.1 * (1 - s), .06, mat("fl", c, .4, emit=1.1), .03)
def s_couronne(): m = gl(1, .85); [poly([(x - .16, 0), (x + .02 * x, h), (x + .16, 0)], 0, .1, m, .03) for x, h in ((-.6, .7), (-.3, 1.05), (0, 1.35), (.3, 1.05), (.6, .7))]
def s_moustache():
    for z, d in ((.12, .12), (0, 0), (-.12, -.12)): rib([(0, z), (.5, z * 1.3 + d * .5), (1.1, z * 1.5 + d * 1.6 - .05)], .018, gl(1, 1))
def s_grelot(): ball(0, 0, 0, .3, mat("gr", (1, .72, .28), .15, 1)); box(0, -.28, -.06, .34, .1, .04, mat("n", (.05, .03, .02)), .01); ball(0, -.27, -.14, .06, mat("n", (.05, .03, .02)))
def s_icone():                                 # icône : une goutte de verre brûlant qui ouvre les yeux au bout de la canne
    m = bpy.data.materials.new("ic"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"].inputs; b["Base Color"].default_value = (1, .5, .16, 1); b["Roughness"].default_value = .06; b["Coat Weight"].default_value = 1
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .42; r = nt.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].color = (1, .42, .07, 1); e[1].color = (.75, .05, .01, 1); q = r.color_ramp.elements.new(.25); q.color = (1, .20, .02, 1); nt.links.new(lw.outputs["Facing"], r.inputs[0]); nt.links.new(r.outputs[0], nt.nodes["Principled BSDF"].inputs["Emission Color"]); b["Emission Strength"].default_value = .85
    pr = [(.02, 0), (.5, .06), (1.1, .42), (1.42, 1.05), (1.36, 1.7), (1.0, 2.3), (.58, 2.72), (.42, 3.0)]; pr = [(-.5, .06)] + pr + [(.40, 3.3)]; fin = []
    for i in range(1, len(pr) - 2):                  # Catmull-Rom : un contour sans facettes
        for k in range(10):
            t = k / 10; fin.append(tuple(max(.01, .5 * (2 * pr[i][j] + (pr[i + 1][j] - pr[i - 1][j]) * t + (2 * pr[i - 1][j] - 5 * pr[i][j] + 4 * pr[i + 1][j] - pr[i + 2][j]) * t * t + (3 * pr[i][j] - pr[i - 1][j] - 3 * pr[i + 1][j] + pr[i + 2][j]) * t ** 3)) if j == 0 else .5 * (2 * pr[i][j] + (pr[i + 1][j] - pr[i - 1][j]) * t + (2 * pr[i - 1][j] - 5 * pr[i][j] + 4 * pr[i + 1][j] - pr[i + 2][j]) * t * t + (3 * pr[i][j] - pr[i - 1][j] - 3 * pr[i + 1][j] + pr[i + 2][j]) * t ** 3) for j in (0, 1)))
    lathe(0, 0, -1.55, fin, m, 128)
    c = mat("c", (.92, .52, .22), .18, 1); cyl(0, 0, 2.6, .42, 2.6, c); [torus(0, 0, z, .46, .09, c) for z in (1.5, 1.85)]
    w, p = mat("o", (.97, .96, .92), .08, coat=1), mat("p", (.012, .012, .03), .05, coat=1); h = mat("h", (1, 1, 1), emit=4)
    for s in (-1, 1): ball(s * .56, -1.12, -.02, .43, w, (1, .6, 1.08)); ball(s * .53, -1.38, 0, .28, p, (1, .5, 1.05)); ball(s * .53 - .1, -1.55, .12, .085, h)
    ball(0, -1.40, -.52, .10, p, (1.3, .5, .8))
    ball(-.74, -.80, .52, .15, h, (.62, .3, 1.5)); ball(-.50, -.72, .86, .07, h, (1, .4, 1))
# outils du jeu
def s_canne(lv):
    m = [mat("c", (.30, .15, .09), .75, .5, noise=.6, scale=5, bump=.5, col2=(.10, .08, .08)), mat("c", (.45, .48, .52), .25, 1), mat("c", (.90, .40, .20), .2, 1), mat("c", (.92, .60, .24), .16, 1), mat("c", (1, .74, .34), .12, 1)][lv]
    cyl(0, 0, 3, .30, 9, m); cyl(0, 0, .3, .36, .6, m, bev=.05); cyl(0, 0, 0.05, .40, .16, m, bev=.04)
    if lv >= 2: [torus(0, 0, z, .33, .06, m) for z in (1.0, 1.25, 4.6)]
    if lv == 3: tube([(.36 * math.cos(t * .5), .36 * math.sin(t * .5), 1.5 + t * .07) for t in range(40)], .045, mat("g", (1, .8, .45), .1, 1))
    if lv == 4: n = mat("nacre", (.75, .9, .92), .1, .3, coat=1, emit=.12); [tube([(.36 * math.cos(t * .5 + p), .36 * math.sin(t * .5 + p), 1.5 + t * .07) for t in range(40)], .06, n) for p in (0, 3.14)]; ball(0, -.2, .75, .2, mat("gem", (.2, .9, .85), .05, emit=1))
def s_eclat(k): poly([[(-.4, -.3), (.1, -.5), (.45, .1), (.05, .5)], [(-.2, -.5), (.35, -.2), (.1, .55), (-.3, .2)], [(-.5, 0), (0, -.25), (.5, .05), (-.1, .22)]][k], 0, .12, gl(.95, .8), .04)
def s_pepite(): [ball(x, y, z, r, mat("pp", (.95, .95, 1), .05, coat=1, emit=.25), (1, .8, 1.1), (0, a, 0)) for x, y, z, r, a in ((0, 0, 0, .42, 10), (.28, -.1, .22, .2, 40), (-.3, -.1, -.15, .24, -30), (.1, -.25, -.3, .16, 0))]
def s_chat():
    m = mat("chat", (.030, .024, .034), .55); ball(0, 0, .75, .8, m, (.85, .75, 1.15)); ball(0, -.25, 1.95, .56, m, (1.06, .85, .92))
    for s in (-1, 1): poly([(s * .52, 2.1), (s * .5, 2.72), (s * .12, 2.42)], -.25, .2, m, .05); ball(s * .22, -.70, 2.0, .13, mat("y", (.75, 1, .30), .1, emit=1.6), (1, .5, 1.1)); ball(s * .22, -.78, 2.0, .045, mat("yy", (.01, .01, .01)), (.6, .5, 1.8)); ball(s * .3, -.45, -.02, .22, m, (1, 1.2, .8))
    ball(0, -.76, 1.82, .05, mat("nz", (.9, .4, .4))); tube([(.5, .1, .2), (1.2, .1, .1), (1.5, .1, .8), (1.25, .1, 1.5), (1.5, .1, 1.9)], .13, m)
# clients
SKIN = (.86, .55, .40)
def eyes(x, y, z, r=.15, c=(.02, .02, .03)): [ (ball(s * x, y, z, r, mat("e", c, .08, coat=1), (1, .6, 1.25)), ball(s * x - .05, y - r * .6, z + r * .45, r * .28, mat("w", (1, 1, 1), emit=2))) for s in (-1, 1)]
def cloak(c, m2=None, w=1.0): m = mat("m", c, .85, noise=.25, scale=6, bump=.25); lathe(0, .1, -2.4, [(2.1 * w, 0), (1.95 * w, .5), (1.5 * w, 1.0), (.8 * w, 1.35), (.5, 1.5)], m); return m
def c_enfant():
    cloak((.10, .30, .26)); ball(0, 0, .1, 1.12, mat("s", SKIN, .6), (1, .9, .98)); w = mat("laine", (.85, .22, .12), .95, bump=.8, scale=14); ball(0, .1, .62, 1.22, w, (1, .95, .85)); torus(0, 0, .42, 1.1, .24, mat("l2", (.95, .75, .5), .95, bump=.8, scale=14), s=(1, .92, 1)); ball(0, .1, 1.86, .34, mat("l3", (.95, .85, .65), 1, bump=1, scale=9)); torus(0, 0, -1.0, .82, .28, mat("l4", (.95, .65, .2), .95, bump=.8, scale=14))
    eyes(.42, -.98, .0, .15); [ball(s * .66, -.82, -.3, .2, mat("j", (.95, .35, .28), .7), (1, .3, .7)) for s in (-1, 1)]; ball(0, -1.06, -.2, .12, mat("nz", (.95, .45, .35), .6)); tube([(-.2, -.98, -.48), (0, -1.02, -.58), (.2, -.98, -.48)], .035, mat("b", (.4, .1, .08)))
def c_comtesse():
    p = mat("porc", (.93, .92, .88), .08, coat=1); bl = mat("bleu", (.04, .12, .50), .15, coat=1); go = mat("or", (1, .70, .28), .15, 1); cloak((.05, .10, .36)); lathe(0, 0, -1.2, [(.5, 0), (1.0, .35), (1.2, 1.0), (1.05, 1.65), (.7, 1.95)], p); lathe(0, 0, .72, [(.78, 0), (.72, .18), (.4, .42), (.12, .5)], p); ball(0, 0, 1.36, .19, go); torus(0, 0, .74, .76, .06, go)
    tube([(1.05, 0, -.5), (1.6, 0, -.2), (1.65, 0, .5), (2.0, 0, .8)], .2, p, taper=lambda t: 1 - .35 * t); tube([(-1.0, 0, .3), (-1.75, 0, .4), (-1.75, 0, -.5), (-1.05, 0, -.6)], .12, p); eyes(.36, -1.06, .0, .13, (.03, .05, .3)); [tube([(s * .55, -1.0, .32), (s * .36, -1.1, .36), (s * .2, -1.1, .3)], .03, bl) for s in (-1, 1)]; ball(0, -1.17, -.42, .1, mat("lv", (.8, .08, .12), .1, coat=1), (1.2, .5, .8))
    for a in range(9): q = rad(-80 + a * 20); ball(.95 * math.sin(q) * 1.02, -.95 * math.cos(q) * 1.02, -.86, .06, bl)
    [torus(0, 0, z, r, .1, mat("perle", (.9, .88, .8), .1, coat=1)) for z, r in ((-1.2, .56),)]
def c_scaph():
    b = mat("cu", (.90, .46, .20), .25, 1, bump=.08, scale=5); d = mat("la", (.9, .66, .3), .2, 1); v = mat("vt", (.03, .12, .13), .02, coat=1); ball(0, 0, .15, 1.28, b); lathe(0, 0, -2.3, [(2.0, 0), (1.8, .6), (1.2, 1.1), (1.0, 1.3)], b); torus(0, 0, -1.0, 1.0, .16, d)
    cyl(0, -1.16, .15, .72, .4, d, (90, 0, 0), .06); cyl(0, -1.33, .15, .56, .14, v, (90, 0, 0)); [cyl(s * 1.12, -.35, .3, .34, .3, d, (90, 0, s * 70), .04) for s in (-1, 1)]; ball(0, 0, 1.42, .2, d); [ball(.72 * math.cos(k * .785), -1.36, .15 + .72 * math.sin(k * .785) * 1, .055, b) for k in range(8)]
    [ball(s * .2, -1.42, .2, .1, mat("e", (.6, 1, .9), emit=2), (1, .4, 1.2)) for s in (-1, 1)]; [tube([(x * .4, -1.45, .5 - .1 * abs(x)), (x * .42, -1.45, -.2)], .03, d) for x in (-1, 1)]
def c_fantome():
    m = mat("drap", (.80, .86, .93), .8, emit=.10); n = 72; vs, fs = [], []; rows = [(0.02, 1.5), (.5, 1.4), (.9, 1.05), (1.08, .5), (1.15, -.2), (1.3, -1.1), (1.6, -2.3)]
    for j, (r, z) in enumerate(rows):
        for k in range(n): a = 2 * math.pi * k / n; f = 1 + .11 * max(0, j - 2) / 4 * math.sin(a * 9 + j * .3); vs.append((r * f * math.cos(a), r * f * math.sin(a) * .85, z))
    for j in range(len(rows) - 1):
        for k in range(n): fs.append((j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k))
    me = bpy.data.meshes.new("f"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("f", me); bpy.context.collection.objects.link(o); obj(o, m, True); q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = 2
    [ball(s * .38, -.92, .35, .24, mat("tr", (.02, .02, .06), .5), (.85, .4, 1.4), (0, s * 8, 0)) for s in (-1, 1)]; ball(0, -.98, -.35, .16, mat("tr", (.02, .02, .06), .5), (1, .4, 1.3)); h = mat("ht", (.03, .03, .05), .5); cyl(.25, 0, 1.55, 1.0, .1, h, (0, 14, 0), .03); cyl(.42, 0, 2.05, .6, 1.0, h, (0, 14, 0), .04); torus(.3, 0, 1.75, .61, .07, mat("rb", (.6, .10, .12), .6), (0, 14, 0))
def c_nuage():
    m = mat("nu", (.80, .86, .95), 1, emit=.10); [ball(x, y, z, r, m) for x, y, z, r in ((0, 0, 0, 1.15), (-1.0, .1, -.25, .85), (1.0, .1, -.2, .9), (-.5, .1, .7, .8), (.55, .1, .75, .78), (0, -.2, -.7, .95), (-1.5, .2, -.7, .55), (1.55, .2, -.65, .58))]; eyes(.4, -1.12, .12, .15); [ball(s * .75, -1.0, -.2, .2, mat("j", (.95, .55, .6), .8), (1, .3, .6)) for s in (-1, 1)]; ball(0, -1.2, -.32, .15, mat("bo", (.25, .10, .16)), (.9, .4, 1.1))
    y = mat("ci", (.98, .72, .08), .3, coat=1); lathe(0, .1, .95, [(1.55, 0), (1.05, .22), (.86, .6), (.5, .95), (.02, 1.05)], y); [ball(-1.2 + .8 * k, 0, -1.7 - .3 * (k % 2), .12, mat("go", (.3, .6, 1), .05, coat=1), (.8, .8, 1.5)) for k in range(4)]
def c_horloger():
    cloak((.20, .09, .05)); go = mat("or", (.92, .60, .24), .18, 1); cyl(0, 0, .15, 1.3, .7, go, (90, 0, 0), .1); cyl(0, -.36, .15, 1.12, .1, mat("cad", (.94, .90, .78), .35), (90, 0, 0)); n = mat("no", (.03, .03, .05), .3); [box(.92 * math.sin(k * math.pi / 6), -.43, .15 + .92 * math.cos(k * math.pi / 6), .06, .04, .2, n, .01, (0, math.degrees(k * math.pi / 6), 0)) for k in range(12)]
    eyes(.36, -.46, .3, .15); tube([(0, -.5, .1), (-.3, -.52, -.12), (-.62, -.5, -.02)], .05, n); tube([(0, -.5, .1), (.3, -.52, -.12), (.62, -.5, -.02)], .05, n); ball(0, -.5, .1, .1, go); [ball(s * .6, 0, 1.62, .42, go, (1, 1, .85), (0, s * 25, 0)) for s in (-1, 1)]; cyl(0, 0, 1.6, .07, .5, go); torus(0, 0, -1.15, .5, .12, go); [poly([(0, -1.4), (s * .75, -1.05), (s * .75, -1.75)], -.75, .2, mat("np", (.62, .10, .10), .6), .05) for s in (-1, 1)]
def c_biblio():
    cloak((.17, .08, .20)); r = mat("cv", (.42, .07, .10), .5, bump=.2, scale=20); pg = mat("pg", (.90, .83, .66), .9); go = mat("or", (1, .70, .28), .2, 1); box(0, .08, .2, 1.95, .75, 2.5, pg, .02); [box(0, y, .2, 2.12, .1, 2.66, r, .03) for y in (-.36, .5)]; box(-1.05, .07, .2, .12, .9, 2.66, r, .05)
    [box(0, -.42, z, 1.8, .04, .05, go, .01) for z in (1.35, -.95)]; [ (torus(s * .43, -.52, .35, .36, .05, go, (90, 0, 0)), ball(s * .43, -.44, .35, .30, mat("bl", (.95, .93, .85), .2), (1, .25, 1)), ball(s * .43, -.54, .32, .13, mat("e", (.02, .02, .03), .05, coat=1), (1, .4, 1.1))) for s in (-1, 1)]; tube([(-.08, -.52, .38), (0, -.55, .42), (.08, -.52, .38)], .04, go); tube([(-.22, -.46, -.38), (0, -.48, -.32), (.22, -.46, -.38)], .04, go); poly([(.55, 1.5), (.85, 1.5), (.85, 2.2), (.7, 2.0), (.55, 2.2)], 0, .05, mat("sg", (.95, .7, .2)), .01)
def c_geant():
    st = mat("roc", (.36, .38, .37), .9, noise=.45, scale=2.5, bump=.6); ms = mat("mousse", (.13, .28, .09), 1, bump=1, scale=9); ball(0, .2, .2, 1.6, st, (1.12, .9, 1)); ball(0, .3, -1.9, 2.2, st, (1.2, .8, .7)); rnd = random.Random(4); [ball(rnd.uniform(-1.1, 1.1), -1.05 + rnd.random() * .2, -.75 - rnd.random() * 1.1, rnd.uniform(.25, .42), ms) for k in range(26)]; [ball(-1.3 + k * .33, 0, 1.45 - .05 * (k - 4) ** 2, .36, ms) for k in range(9)]
    ball(0, -1.5, -.05, .42, st, (1.1, .9, .9)); eyes(.55, -1.28, .42, .13, (.02, .02, .03)); [box(s * .55, -1.36, .78, .62, .3, .16, ms, .06, (0, s * 10, 0)) for s in (-1, 1)]; [tube([(.5 + dx * .2, 0, 1.7), (.5 + dx * .5, 0, 2.3)], .04, mat("tg", (.2, .5, .15))) for dx in (0,)]; ball(.5, -.1, 2.35, .17, mat("fl", (1, .5, .6), .5), (1.2, .6, .7)); ball(.5, -.25, 2.35, .08, mat("fl2", (1, .85, .3), .5))
SPR = dict(icone=(4.4, 4.8, 0, .55, s_icone), oeil=(1.1, 1.1, 0, 0, s_oeil), pupille=(1.1, 1.1, 0, 0, s_pupille), nageoire=(2.2, 2.8, .8, .1, s_nageoire), queue=(2.4, 3.6, .85, 0, s_queue), ailelib=(3.6, 1.0, 1.65, .2, s_ailelib), aile=(3.0, 3.0, 1.1, 0, s_aile), oreille=(1.4, 1.6, 0, .65, s_oreille), tentacule=(1.9, 3.3, .3, -1.4, s_tentacule), filament=(.6, 4.0, 0, -1.8, s_filament), antenne=(1.2, 1.9, .3, .82, s_antenne), bec=(.8, 1.0, 0, -.05, s_bec), patte=(1.1, .7, 0, 0, s_patte), epine=(.5, 1.0, 0, .35, s_epine), corne=(1.5, 1.6, .4, .55, s_corne), dard=(.6, 1.0, 0, -.35, s_dard), carapace=(2.8, 2.3, 0, 0, s_carapace), palme=(1.9, 1.2, .8, -.05, s_palme), flamme=(1.3, 1.9, 0, .85, s_flamme), couronne=(1.7, 1.6, 0, .65, s_couronne), moustache=(1.3, .8, .55, 0, s_moustache), grelot=(.8, .8, 0, 0, s_grelot), pepite=(1.3, 1.3, 0, 0, s_pepite), chat=(2.8, 3.4, .4, 1.25, s_chat),
           enfant=(4, 4.5, 0, -.1, c_enfant), comtesse=(4.2, 4.5, .1, -.5, c_comtesse), scaph=(4, 4.5, 0, -.5, c_scaph), fantome=(4, 4.9, 0, .2, c_fantome), nuage=(4.4, 4.5, 0, -.1, c_nuage), horloger=(4, 4.5, 0, -.1, c_horloger), biblio=(4, 4.7, 0, 0, c_biblio), geant=(4.6, 4.9, 0, .2, c_geant))
for i in range(5): SPR["canne%d" % i] = (1.0, 6.4, 0, 3.0, (lambda k: lambda: s_canne(k))(i))
for i in range(3): SPR["eclat%d" % i] = (1.2, 1.2, 0, 0, (lambda k: lambda: s_eclat(k))(i))


def tools(n):
    iron = mat("f", (.35, .36, .40), .3, 1); br = mat("l", (.9, .6, .25), .2, 1); w = mat("b", (.30, .15, .07), .5, noise=.4, scale=6); X, Y = 4.1, -.4 + 1.6; Z = 7.1
    box(X, Y + .3, Z + 1.0, 2.1, .16, .3, w, .05)
    if n >= 1: [tube([(X - .85, Y, Z + 1.0), (X - .85 + s * .28, Y, Z + .1), (X - .85 + s * .06, Y, Z - 1.1)], .05, iron) for s in (-1, 1)]
    if n >= 2: tube([(X - .25, Y, Z + 1), (X - .25, Y, Z - .3)], .07, w); ball(X - .25, Y, Z - .75, .36, w, (1, .5, 1.3))
    if n >= 3: [tube([(X + .35 + s * .12, Y, Z + .75), (X + .35, Y, Z + .1), (X + .35 - s * .16, Y, Z - 1.0)], .06, mat("ag", (.8, .85, .9), .12, 1)) for s in (-1, 1)]; [torus(X + .35 + s * .16, Y, Z + .85, .17, .04, br, (90, 0, 0)) for s in (-1, 1)]
    if n >= 4: tube([(X + .82, Y, Z + 1), (X + .82, Y, Z - .5)], .07, br); torus(X + .82, Y, Z - .8, .32, .06, br, (90, 0, 0)); ball(X + .82, Y, Z - .8, .27, mat("lp", (.4, .95, .9), .05, emit=.8), (1, .3, 1))


for nm in NAMES:
    S = bpy.context.scene
    if nm in SPR:
        w, h, cx, cz, f = SPR[nm]; studio(w, h, 200 if nm == "icone" else 64, cx, cz); f()
    else:
        kind = nm.split("_")[1]; k = nm.split("_")[0]; lv = int(k[-1]); part = k[:-1]; T = part != "bg"
        reset(896, 1600, 90 if not T else 64, T); S = bpy.context.scene; cam_room()
        if T: S.view_settings.view_transform = "Filmic"; S.view_settings.look = "High Contrast"
        if part == "bg":
            hw, z0, z1, lamps = shell(lv); lights(kind, lamps)
            if kind == "lune": outside(hw, z0, z1)
            else:                                  # la nuit reste noire dans la passe du feu
                for o in list(bpy.data.objects):
                    if o.type == "MESH" and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith("vit"): pass
            if kind == "lune":
                for m in bpy.data.materials:
                    if m.name.startswith(("lan", "b.", "b")) and m.use_nodes and "Principled BSDF" in m.node_tree.nodes and m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value > .9: m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = .15
        else:
            if part == "outils": tools(lv)
            else: furnace(lv, part, kind == "feu")
            lights(kind, [(-3.7, 17), (3.7, 17)])
    S = bpy.context.scene; S.render.resolution_percentage = round(100 * VITE); S.cycles.samples = max(16, round(S.cycles.samples * VITE)); S.render.filepath = OUT + "/" + nm + ".png"; bpy.ops.render.render(write_still=True)
print("ECRAN gueule centre %.2f devant %.2f derriere %.2f fusion %.2f" % (scr(FZ, FY), scr(FZ, FY - FR), scr(FZ, FY + FR), scr(1.9, FY)))
