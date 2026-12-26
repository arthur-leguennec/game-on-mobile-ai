"""La Langue des Autres - maquettes d'argile et de feutre, rendues sous Blender (Cycles, processeur).
  blender -b -t 1 -P art/render.py -- <sortie> <nom> [<nom> ...]     noms : perso_pose | o_objet | d_decor
  blender -b -P art/render.py -- - liste                              affiche tous les noms
"""
import bpy, sys, math, random
from mathutils import Vector, noise
args = sys.argv[sys.argv.index("--") + 1:]
OUT, NAMES = args[0], args[1:]
SAMP = 28
POSES = ["repos", "moi", "toi", "offre", "refus", "colere", "peine", "joie"]
C = dict(rouille=(.52, .13, .045), safran=(.85, .42, .06), charbon=(.05, .035, .04), brique=(.50, .23, .14), terre=(.30, .13, .08),
         jade=(.05, .34, .27), eau=(.12, .46, .45), os=(.80, .72, .58), lilas=(.42, .33, .58), ardoise=(.38, .47, .50), prune=(.16, .06, .16), blanc=(.86, .83, .78), roseau=(.55, .47, .20), bois=(.22, .10, .05), mousse=(.20, .26, .09), pierre=(.33, .27, .27))
PERSO = {
    "orda": dict(p="A", h=1.0, skin="brique", robe="rouille", cape="charbon", trim="safran", hat="mitre", hair="blanc", age=1),
    "kesh": dict(p="A", h=1.06, skin="brique", robe="charbon", cape="rouille", trim="safran", hat="bandeau", hair="charbon", w=1.12),
    "tam": dict(p="A", h=.66, skin="brique", robe="safran", cape="rouille", trim="charbon", hat="pointe", hair="terre", kid=1),
    "brum": dict(p="A", h=.94, skin="brique", robe="terre", cape="safran", trim="os", hat="carre", hair="charbon", w=1.3, beard=1),
    "ilve": dict(p="B", h=1.04, skin="ardoise", robe="jade", cape="os", trim="eau", hat="disque", hair="prune"),
    "dovan": dict(p="B", h=1.03, skin="ardoise", robe="eau", cape="jade", trim="os", hat="calotte", hair="prune", w=1.08),
    "lio": dict(p="B", h=.64, skin="ardoise", robe="os", cape="eau", trim="jade", hat="bol", hair="prune", kid=1),
    "maoue": dict(p="B", h=.92, skin="ardoise", robe="lilas", cape="os", trim="jade", hat="spirale", hair="blanc", age=1),
    "nahe": dict(p="C", h=1.0, skin="terre", robe="rouille", cape="jade", trim="os", hat="tresse", hair="charbon"),
}
OBJ = ["eau", "braise", "grain", "pierre", "barque", "parole", "lanterne", "torche", "soupe", "farine", "brume", "larme", "corde", "rame", "lampe", "cadeau", "bol", "k1", "k2", "k3", "i1", "i2", "i3", "tente"]
DECOR = ["foyer", "marche", "rite", "conseil", "camp", "hameau", "chant", "nuit", "pont"]
if NAMES[0] == "liste":
    print("NOMS", *[f"{p}_{q}" for p in PERSO for q in POSES], *["o_" + o for o in OBJ], *["d_" + d for d in DECOR]); sys.exit()


def reset(samples=SAMP):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.cycles.max_bounces = 4; s.cycles.sample_clamp_indirect = 3
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True
    MATS.clear()


def ciel(col, k):
    b = bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = k


def light(kind, loc, col, power, size=.3, rot=None):
    l = bpy.data.lights.new("l", kind); l.color, l.energy = col, power
    if kind == "SUN": l.angle = size
    elif kind == "AREA": l.size = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new("l", l); o.location = loc
    if rot: o.rotation_euler = [math.radians(a) for a in rot]
    bpy.context.collection.objects.link(o); return o


MATS = {}
def mat(col, rough=.85, emit=0, felt=0, bump=.25, scale=9, metal=0, alpha=1, var=.22):
    """argile (bump) ou feutre (felt) : teinte irreguliere, traces d'outil"""
    if isinstance(col, str): col = C[col]
    k = (col, rough, emit, felt, bump, scale, metal, alpha)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new("m"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Alpha"].default_value = alpha
    if emit:
        b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emit
    else:
        if felt: b.inputs["Sheen Weight"].default_value = .5; b.inputs["Sheen Roughness"].default_value = .4; b.inputs["Sheen Tint"].default_value = (*[min(1, c * 1.6 + .1) for c in col], 1)
        tc = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 2.3; n.inputs["Detail"].default_value = 5
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"]); r = nt.nodes.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .3, .7
        r.color_ramp.elements[0].color = (*[c * (1 - var) for c in col], 1); r.color_ramp.elements[1].color = (*[min(1, c * (1 + var) + .01) for c in col], 1)
        nt.links.new(n.outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
        n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 60 if felt else scale; n2.inputs["Detail"].default_value = 6
        nt.links.new(tc.outputs["Object"], n2.inputs["Vector"]); bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .5 if felt else bump; bp.inputs["Distance"].default_value = .02 if felt else .05
        nt.links.new(n2.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    MATS[k] = m; return m


def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
    return o


def prim(kind, loc, scale, m, rot=(0, 0, 0), sm=True, bev=0, par=None, **k):
    getattr(bpy.ops.mesh, f"primitive_{kind}_add")(location=loc, rotation=[math.radians(a) for a in rot], **k)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m)
    if bev:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 3
    if sm: smooth(o)
    if par: o.parent = par
    return o


def bloc(loc, dim, m, rot=(0, 0, 0), bev=.04, wob=.02, par=None):
    """pave d'argile aux aretes molles"""
    o = prim("cube", loc, [d / 2 for d in dim], m, rot, False, bev, par, size=2)
    for v in o.data.vertices: v.co += Vector([random.uniform(-wob, wob) for _ in range(3)])
    return smooth(o)


def tube(pts, r, m, taper=None, par=None, cyc=False):
    cu = bpy.data.curves.new("t", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth, cu.bevel_resolution = r, 5; cu.use_fill_caps = True; cu.resolution_u = 8
    sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 3; sp.use_cyclic_u = cyc
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        if taper: sp.points[i].radius = taper(i / (len(pts) - 1))
    o = bpy.data.objects.new("t", cu); o.data.materials.append(m); bpy.context.collection.objects.link(o)
    if par: o.parent = par
    return o


def tour(prof, m, par=None, n=64, plis=0, np=9, loc=(0, 0, 0), sx=1, sy=1, carre=0, ph=0):
    """solide de revolution (rayon, z), plis de tissu, ou section carree"""
    vs, fs = [], []
    for j, (r, z) in enumerate(prof):
        k = 1 - j / (len(prof) - 1)
        for i in range(n):
            a = i / n * math.tau
            rr = r * (1 + plis * k * math.sin(a * np + ph + 1.3 * math.sin(a * 2)))
            if carre: q = max(abs(math.cos(a)), abs(math.sin(a))); rr *= 1 + carre * (1 / q / 1.12 - 1)
            vs.append((rr * math.cos(a) * sx, rr * math.sin(a) * sy, z))
    for j in range(len(prof) - 1):
        for i in range(n): fs.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    me = bpy.data.meshes.new("r"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("r", me); bpy.context.collection.objects.link(o)
    me.materials.append(m); o.location = loc
    s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .025
    if par: o.parent = par
    return smooth(o)


def ortho(w, h, cz, px, tilt=7):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); o = bpy.data.objects.new("c", c); t = math.radians(tilt)
    o.location = (0, -20 * math.cos(t), cz + 20 * math.sin(t)); o.rotation_euler = (math.radians(90 - tilt), 0, 0); bpy.context.collection.objects.link(o)
    s.camera = o; s.render.resolution_x, s.render.resolution_y = round(w * px), round(h * px); s.render.film_transparent = True


def studio():
    ciel((.42, .34, .55), .75)
    light("SUN", (0, 0, 5), (1, .80, .55), 4.2, .25, (52, 0, 48)); light("SUN", (0, 0, 5), (.55, .62, 1), 1.1, .8, (62, 0, -60)); light("SUN", (0, 0, 5), (1, .72, .5), 2.6, .3, (-55, 20, 0))


# ------------------------------------------------------------------ personnages
def perso(nom, pose):
    P = PERSO[nom]; reset(); studio(); random.seed(nom)
    A = P["p"] == "A"; kid = P.get("kid"); w = P.get("w", 1)
    root = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(root)
    skin, robe, cape, trim, hair, noir = mat(P["skin"], .6, bump=.12), mat(P["robe"], felt=1), mat(P["cape"], felt=1), mat(P["trim"], felt=1), mat(P["hair"], .9, bump=.6, scale=22), mat((.018, .012, .02), .25, bump=0)
    lean, tete, sour, bou, yeux = dict(repos=(0, 0, 0, .3, 1), moi=(0, 3, .1, .3, 1), toi=(4, 2, .1, 0, 1), offre=(6, 0, .1, .7, 1), refus=(-6, -9, -.5, -.5, .8), colere=(9, 5, -1, -1, .75), peine=(5, 17, 1, -.7, .35), joie=(-5, -9, .5, 1, .5))[pose]
    # robe : massive et a pans pour les Kaorn, coulante pour les Ilme
    prof = [(.40, 0), (.385, .12), (.33, .5), (.27, .85), (.235, 1.05), (.20, 1.2), (.10, 1.29)] if A else [(.42, 0), (.33, .10), (.25, .42), (.215, .75), (.225, 1.0), (.18, 1.2), (.08, 1.3)]
    if kid: prof = [(r * 1.12, z * .86) for r, z in prof]
    nk = prof[-1][1]
    tour(prof, robe, root, plis=.035 if A else .075, np=6 if A else 11, sx=w, sy=.86, carre=.55 if A else 0)
    if P["p"] == "C":                                          # moitie-moitie
        o = tour([(r * 1.03, z + .004) for r, z in prof], cape, root, plis=.05, np=8, sx=w, sy=.86)
        me = o.data; import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().x < .01], context="FACES"); bm.to_mesh(me); bm.free()
        tube([(.0, -.30, .02), (.01, -.29, .5), (0, -.21, .9), (0, -.17, nk - .05)], .018, trim, par=root)
    elif A:                                                    # cape a epaules carrees
        tour([(.36, nk - .52), (.35, nk - .3), (.325, nk - .1), (.2, nk), (.12, nk + .03)], cape, root, sx=w * 1.05, sy=.82, carre=.9, plis=.02, np=4)
        tour([(.372, nk - .53), (.366, nk - .47)], trim, root, sx=w * 1.05, sy=.82, carre=.9)
    else:                                                      # etole ronde en vagues
        tour([(.30, nk - .42), (.285, nk - .25), (.24, nk - .1), (.15, nk), (.09, nk + .05)], cape, root, sx=w, sy=.9, plis=.09, np=9)
        for z, r in ((nk + .02, .125), (nk + .055, .105)): prim("torus", (0, 0, z), (1, 1, 1), trim, par=root, major_radius=r, minor_radius=.022)
    tour([(prof[0][0] * 1.02, .015), (prof[0][0] * 1.0, .085)], trim, root, plis=.035 if A else .075, np=6 if A else 11, sx=w, sy=.86, carre=.55 if A else 0)
    # ceinture et objet du peuple
    if A: bloc((.09, -.27 * (1 if not kid else 1.1), nk - .68 if not kid else nk - .6), (.10, .05, .13), mat("charbon", .5), bev=.015, par=root); prim("uv_sphere", (.09, -.30, nk - .68 if not kid else nk - .6), (.032, .02, .04), mat((1, .42, .08), emit=5), par=root)
    elif P["p"] == "B":
        for i in range(3): prim("uv_sphere", (-.07 + i * .035, -.25, nk - .5 - i * .05), (.022, .02, .03), mat("eau", .25), par=root)
    # tete
    H = bpy.data.objects.new("H", None); bpy.context.collection.objects.link(H); H.parent = root; ks = 1.5 if kid else 1.34
    H.location = (0, -.03, nk + .005); H.rotation_euler = (math.radians(tete), math.radians(dict(refus=8, peine=6, moi=-3, joie=-4).get(pose, 0)), math.radians(dict(refus=24, toi=-6, peine=-10).get(pose, 0))); H.scale = (ks,) * 3
    prim("cylinder", (0, .01, .03), (.065, .065, .08), skin, par=H)
    prim("uv_sphere", (0, 0, .20), (.155, .148, .185) if A else (.142, .142, .195), skin, par=H, segments=48, ring_count=32)
    prim("uv_sphere", (0, -.15, .185), (.026, .032, .04) if A else (.019, .028, .05), skin, par=H)
    for s in (-1, 1):
        prim("uv_sphere", (s * .058, -.137, .215), (.023, .014, .031 * yeux), noir, par=H); prim("uv_sphere", (s * .058 + .006, -.149, .222), (.005, .004, .005 * yeux), mat((1, 1, 1), emit=2), par=H)
        prim("uv_sphere", (s * .09, -.112, .155), (.028, .012, .02), mat((.60, .22, .15) if A or P["p"] == "C" else (.46, .38, .50), .8), par=H)
        i_, o_ = (.262 + sour * .021, .262 - sour * .021)
        tube([(s * .032, -.150, i_), (s * .06, -.152, .274), (s * .096, -.128, o_)], .0115, hair if P["hair"] != "blanc" else mat("os"), par=H)
        prim("uv_sphere", (s * .15, .01, .2), (.025, .03, .045), skin, par=H)
        if P.get("age"): tube([(s * .05, -.146, .165), (s * .062, -.135, .135)], .003, mat("terre"), par=H)
    b = bou * .02; mz = .118
    if pose in ("joie", "colere"): prim("uv_sphere", (0, -.136, mz), (.036, .014, .022 if pose == "joie" else .015), noir, par=H)
    else: tube([(-.042, -.135, mz + b * 1.2), (0, -.146, mz - b * 1.2), (.042, -.135, mz + b * 1.2)], .0085, noir, par=H)
    h = P["hat"]
    if h != "bandeau": prim("uv_sphere", (0, .035, .235), (.163, .15, .172), hair, par=H)
    if h == "mitre":
        o = tour([(.172, .27), (.175, .33), (.15, .50), (.09, .64), (.01, .67)], cape, H, sy=.85, carre=1); tour([(.18, .265), (.183, .325)], trim, H, sy=.86, carre=1); bloc((0, -.15, .43), (.06, .03, .11), trim, (10, 0, 45), .01, par=H)
        for s in (-1, 1): tube([(s * .15, -.03, .22), (s * .19, -.09, .05), (s * .17, -.17, -.12), (s * .16, -.18, -.26)], .032, hair, lambda t: 1 - .4 * t, H)
    elif h == "bandeau":
        prim("uv_sphere", (0, .03, .25), (.158, .148, .16), hair, par=H); prim("torus", (0, .005, .285), (1, .98, 1.4), trim, (-8, 0, 0), par=H, major_radius=.15, minor_radius=.016); tube([(0, .02, .38), (0, .06, .48), (.02, .14, .52), (.03, .2, .42)], .04, hair, lambda t: 1.1 - .7 * t, H)
    elif h == "pointe": tour([(.185, .29), (.19, .33), (.175, .38), (.11, .50), (.045, .62), (.005, .70)], cape, H, sy=.98, carre=.5, loc=(0, .02, 0)); tour([(.195, .275), (.198, .32)], trim, H, sy=.98, carre=.5, loc=(0, .02, 0)); [tube([(s * .15, .0, .28), (s * .17, -.02, .12), (s * .155, -.05, 0)], .03, cape, par=H) for s in (-1, 1)]
    elif h == "carre": bloc((0, .01, .385), (.38, .33, .09), cape, (-5, 0, 0), .025, par=H); bloc((0, .01, .335), (.33, .30, .05), trim, (-5, 0, 0), .02, par=H)
    elif h == "disque":
        o = tour([(.40, .30), (.385, .335), (.2, .40), (.07, .47), (.005, .48)], cape, H, loc=(0, .02, 0)); o.rotation_euler = (math.radians(-10), 0, 0); prim("torus", (0, .0, .315), (1, 1, .6), trim, (-10, 0, 0), par=H, major_radius=.392, minor_radius=.02)
        for s in (-1, 1): tube([(s * .14, .0, .25), (s * .17, .02, .05), (s * .15, -.02, -.2)], .045, hair, lambda t: 1 - .5 * t, H)
    elif h == "calotte": prim("uv_sphere", (0, .015, .28), (.165, .16, .135), cape, par=H); prim("torus", (0, .01, .285), (1, 1, 1.2), trim, (-6, 0, 0), par=H, major_radius=.158, minor_radius=.022); tube([(.14, .06, .1), (.2, .0, -.05), (.24, -.02, -.22)], .035, trim, lambda t: 1 - .3 * t, H)
    elif h == "bol": prim("uv_sphere", (0, .02, .265), (.18, .175, .15), hair, par=H); prim("uv_sphere", (0, 0, .43), (.045, .045, .04), cape, par=H)
    elif h == "spirale":
        tube([(math.cos(a) * r, .02 + math.sin(a) * r, .30 + a * .022) for a, r in [(i * .5, .165 * (1 - i / 34) + .005) for i in range(32)]], .042, cape, lambda t: 1.15 - .6 * t, H)
        for s in (-1, 1): tube([(s * .14, 0, .25), (s * .2, -.05, 0), (s * .2, -.12, -.25), (s * .23, -.14, -.42)], .05, hair, lambda t: 1 - .55 * t, H)
    elif h == "tresse":
        prim("uv_sphere", (0, .02, .27), (.166, .16, .155), hair, par=H)
        for i in range(8): prim("uv_sphere", (.10 + .012 * i, -.06 - .012 * i, .10 - .062 * i), (.04 - .002 * i, .038, .042), hair, par=H)
        tube([(-.15, -.03, .30), (0, -.15, .335), (.15, -.03, .30)], .016, trim, par=H)
    if P.get("beard"): prim("uv_sphere", (0, -.09, .07), (.125, .085, .105), hair, par=H); prim("uv_sphere", (0, -.175, .108), (.032, .012, .010), noir, par=H)
    # bras
    sh = nk - .10; k = .86 if kid else 1; S = lambda s: Vector((s * .235 * w * (1.05 if A else .92), -.02, sh))
    T = dict(repos=((-.07, -.33, sh - .40), (.07, -.33, sh - .42)), moi=((.03, -.30, sh - .13), (.27, -.12, sh - .56)), toi=((-.40, -.52, sh - .12), (.26, -.12, sh - .56)), offre=((-.15, -.50, sh - .30), (.15, -.50, sh - .30)),
             refus=((-.33, -.42, sh + .13), (.33, -.36, sh + .02)), colere=((-.50, -.22, sh + .16), (.46, -.25, sh - .28)), peine=((-.02, -.31, sh - .10), (.05, -.31, sh - .30)), joie=((-.48, -.16, sh + .34), (.48, -.16, sh + .34)))[pose]
    for s, t in ((-1, T[0]), (1, T[1])):
        a = S(s); t = Vector(t); mid = (a + t) / 2 + Vector((s * (.12 if pose not in ("joie",) else .06), .02, -.09)); d = (t - mid).normalized(); wr = t - d * .06
        tube([a, a * .5 + mid * .5 + Vector((s * .03, 0, 0)), mid, wr], .082 * (1 if A else .9), robe if P["p"] != "C" or s < 0 else cape, (lambda q: 1.05 - .25 * q) if A else (lambda q: .85 + .45 * q * q), root)
        prim("torus", wr, (1, 1, 1), trim, par=root, major_radius=.058 if A else .078, minor_radius=.016).rotation_mode = "QUATERNION"; bpy.context.object.rotation_quaternion = d.to_track_quat("Z", "Y")
        h_ = prim("uv_sphere", t, (.066, .058, .074), skin, par=root)
        if pose == "toi" and s < 0: tube([t, t + Vector((-.09, -.10, .0)), t + Vector((-.17, -.17, -.01))], .025, skin, par=root)
        elif pose in ("refus", "joie") or (pose == "offre"):
            for i in range(4):
                up = Vector((0, -.02, .125)) if pose != "offre" else Vector((0, -.10, .02)); tube([t + Vector(((i - 1.5) * .030, 0, .02)), t + Vector(((i - 1.5) * .044, 0, .02)) + up], .020, skin, par=root)
        if pose != "colere": tube([t, t + Vector((-s * .08, -.01, .055))], .022, skin, par=root)
    root.rotation_euler = (math.radians(lean), 0, 0); root.scale = (P["h"],) * 3
    ortho(1.6, 2.3, 1.03, 215)


# ------------------------------------------------------------------ objets
def feu(loc, k=1, e=9):
    for i in range(6):
        a = i * 1.05; r = .05 * k * (i > 0); hh = k * (.17 if i == 0 else .10)
        tour([(.038 * k, 0), (.045 * k, .25 * hh), (.026 * k, .6 * hh), (.002, hh)], mat((1, .20 + .12 * (i % 2), .02), emit=min(e, 5) * .42 + (.5 if i % 2 else 0)), loc=(loc[0] + r * math.cos(a), loc[1] + r * math.sin(a), loc[2]), n=16)


def bol(m, r=.2, z=0): return tour([(r * .4, z), (r * .85, z + r * .25), (r, z + r * .7)], m, n=48)


def lanterne(loc, k=1):
    tour([(.05 * k, 0), (.10 * k, .05 * k), (.11 * k, .13 * k), (.05 * k, .22 * k)], mat((1, .72, .36), emit=2.6), loc=loc, n=24); prim("torus", loc, (1, 1, 1), mat("bois"), major_radius=.06 * k, minor_radius=.014 * k); prim("torus", (loc[0], loc[1], loc[2] + .22 * k), (1, 1, 1), mat("bois"), major_radius=.05 * k, minor_radius=.012 * k)


def barque(loc=(0, 0, 0), k=1, m=None, rot=0):
    n, vs, fs = 24, [], []
    for i in range(n + 1):
        t = i / n * 2 - 1; hw = .5 * (1 - abs(t) ** 2.4) * .42 + .004; z = .10 + .26 * t ** 4
        for j in range(9): a = j / 8 * math.pi; vs.append((t * .62, -math.cos(a) * hw, z + .02 - math.sin(a) * (.17 * (1 - t ** 4) + .02)))
    for i in range(n):
        for j in range(8): q = i * 9 + j; fs.append((q, q + 1, q + 10, q + 9))
    me = bpy.data.meshes.new("b"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("b", me); bpy.context.collection.objects.link(o); me.materials.append(m or mat("bois")); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .035; smooth(o)
    o.location = loc; o.scale = (k,) * 3; o.rotation_euler = (0, 0, math.radians(rot))
    for t in (-.25, .1): b = bloc((0, 0, 0), (.06, .36, .025), mat("roseau"), bev=.008, wob=0, par=o); b.location = (t, 0, .09)
    return o


def objet(n):
    reset(); studio(); random.seed(n); W, H, cz, px = .72, .72, .17, 230
    if n in ("eau", "bol", "soupe", "farine"):
        bol(mat("os" if n != "soupe" else "brique", .5), .27)
        if n != "bol": prim("cylinder", (0, 0, .15), (.245, .245, .01), mat((.10, .50, .62), .06, bump=.1) if n == "eau" else mat((.62, .30, .08), .3) if n == "soupe" else mat("blanc"), vertices=48)
        if n == "eau": prim("torus", (.03, -.03, .162), (1, 1, .3), mat((.6, .9, .95), .1), major_radius=.10, minor_radius=.006)
        if n == "soupe":
            for i in range(7): a = i * .9; prim("uv_sphere", (.13 * math.cos(a), .13 * math.sin(a), .165), (.03, .03, .018), mat("mousse" if i % 2 else "safran"))
            for i in (-1, 0, 1): tube([(i * .09, 0, .24), (i * .09 + .03, 0, .32), (i * .09 - .02, 0, .40), (i * .09 + .02, 0, .47)], .012, mat((.9, .86, .9), emit=.6), lambda t: 1 - .7 * t)
        if n == "farine": tour([(.21, .15), (.12, .24), (.01, .30)], mat("blanc"))
    elif n == "braise":
        tour([(.12, 0), (.2, .1), (.21, .2), (.17, .26)], mat("charbon", .6), carre=.6)
        for i in range(12): a = i * 2.4; r = .028 * i ** .7; prim("ico_sphere", (r * math.cos(a), r * math.sin(a), .23), (.042, .042, .035), mat((1, .22, .02), emit=5 if i % 3 else 1.5), subdivisions=1)
        feu((0, 0, .25), .9, 7)
    elif n == "grain":
        tour([(.17, 0), (.23, .12), (.2, .24), (.215, .30)], mat("roseau", felt=1), plis=.05, np=8)
        for i in range(90): a = i * 2.4; r = .021 * i ** .5; prim("uv_sphere", (r * math.cos(a), r * math.sin(a), .33 - r * .35), (.017, .012, .012), mat("safran", .5), (0, 0, a * 57), segments=8, ring_count=6)
    elif n == "pierre":
        prim("ico_sphere", (0, 0, .15), (.25, .2, .17), mat("pierre", .8, bump=.9, scale=5), subdivisions=5)
        for v in bpy.context.object.data.vertices: v.co *= 1 + .16 * noise.noise(v.co * 1.7)
    elif n == "barque": barque((0, 0, .02), .55, rot=24)
    elif n == "parole":
        bloc((0, 0, .2), (.42, .035, .36), mat("os", .7), (-14, 0, 6), .02, .008)
        for i, (x, z) in enumerate([(-.12, .28), (0, .285), (.12, .29), (-.12, .15), (0, .155)]): prim("torus", (x, -.03 - (z - .2) * -.25, z), (1, 1, 1), mat("rouille"), (76, 0, 0), major_radius=.035, minor_radius=.008); prim("uv_sphere", (x, -.04 - (z - .2) * -.25, z), (.01, .006, .016), mat("rouille"))
    elif n == "lanterne": lanterne((0, 0, .03), 1.5); tour([(.2, 0), (.24, .05)], mat("roseau"))
    elif n == "torche": tube([(0, 0, -.12), (.02, 0, .2)], .03, mat("bois")); prim("cylinder", (.02, 0, .22), (.05, .05, .05), mat("charbon")); feu((.02, 0, .25), 1.5, 9)
    elif n == "brume":
        for i in range(9): prim("uv_sphere", (-.24 + .06 * i, .02 * (i % 3), .16 + .05 * math.sin(i * 1.7)), (.09, .06, .05), mat((.75, .74, .85), emit=.25))
    elif n == "larme": tour([(.002, .0), (.10, .06), (.125, .14), (.08, .25), (.03, .36), (.002, .42)], mat((.25, .70, .85), .05, bump=0))
    elif n == "corde":
        for i in range(5): prim("torus", (0, 0, .03 + i * .042), (1, 1, 1), mat("roseau", bump=.9, scale=30), major_radius=.18 - .008 * i, minor_radius=.024)
        tube([(.17, 0, .2), (.26, -.05, .1), (.31, -.1, .02)], .022, mat("roseau"))
    elif n == "rame": tube([(-.26, 0, .02), (.1, 0, .28)], .024, mat("bois")); prim("uv_sphere", (.2, 0, .35), (.12, .03, .06), mat("bois"), (0, -36, 0)); prim("cone", (-.29, 0, .0), (.03, .03, .05), mat("roseau"), (0, 230, 0))
    elif n == "lampe": bloc((0, 0, .15), (.26, .2, .28), mat("charbon", .5), (0, 24, 0), .02); prim("uv_sphere", (0, -.1, .15), (.05, .02, .06), mat("ardoise", .1)); tube([(-.02, 0, .3), (.06, 0, .40), (.15, 0, .27)], .012, mat("charbon"))
    elif n == "cadeau": bloc((0, 0, .13), (.34, .26, .22), mat("jade", felt=1), bev=.05); tube([(-.18, -.14, .13), (0, -.15, .14), (.18, -.14, .13)], .016, mat("os")); tube([(0, -.15, .02), (0, -.15, .25), (0, 0, .26)], .016, mat("os")); [prim("torus", (s * .05, -.05, .29), (1, .5, .8), mat("os"), (70, s * 30, 0), major_radius=.05, minor_radius=.014) for s in (-1, 1)]
    else:
        W, H, cz, px = 2.2, 2.2, .95, 145
        if n == "k1":
            for i in range(9): a = i * .7; prim("ico_sphere", (.38 * math.cos(a), .3 * math.sin(a), .07), (.13, .11, .10), mat("pierre", bump=.6), subdivisions=2)
            for i in range(4): tube([(.2 * math.cos(i * 1.6), .2 * math.sin(i * 1.6), .05), (0, 0, .34)], .045, mat("bois"))
            feu((0, 0, .12), 3, 6); light("POINT", (0, -.4, .4), (1, .5, .2), 14, .2)
        elif n == "k2":
            for s in (-1, 1): tube([(s * .55, 0, 0), (s * .55, 0, 1.75)], .035, mat("bois"))
            tube([(-.66, 0, 1.68), (.66, 0, 1.68)], .032, mat("bois")); bloc((0, 0, 1.02), (.96, .03, 1.25), mat("rouille", felt=1), bev=.01)
            for z, c in ((1.45, "safran"), (.55, "charbon")): bloc((0, -.03, z), (.96, .02, .09), mat(c, felt=1), bev=.005)
            for i in range(3): bloc((-.28 + .28 * i, -.03, 1.0), (.17, .02, .17), mat("safran", felt=1), (0, 45, 0), .005)
        elif n == "k3": tour([(.55, 0), (.56, .3), (.48, .6), (.3, .82), (.16, .9), (.15, 1.35)], mat("brique", bump=.6), carre=.5); prim("uv_sphere", (0, -.52, .25), (.2, .1, .22), mat("charbon")); feu((0, -.6, .1), 1.7, 6); bloc((0, -.6, .04), (.6, .25, .08), mat("pierre"))
        elif n == "i1":
            for s in (-1, 1): tube([(s * .85, 0, 0), (s * .8, 0, 1.0), (s * .74, 0, 1.6)], .03, mat("roseau"))
            tube([(-.74, 0, 1.58), (-.3, 0, 1.25), (0, 0, 1.18), (.3, 0, 1.25), (.74, 0, 1.58)], .012, mat("os"))
            for x, z in ((-.5, 1.1), (-.17, .92), (.17, .92), (.5, 1.1)): lanterne((x, 0, z), 1.15)
        elif n == "i2":
            for i in range(23): x = -.7 + i * .064; tube([(x, .1 * math.sin(i * .5), 0), (x + .01, .1 * math.sin(i * .5), .7), (x + random.uniform(-.03, .03), .1 * math.sin(i * .5), 1.25 + .12 * math.sin(i * .9))], .027, mat("roseau" if i % 5 else "mousse"))
            for z in (.3, .95): tube([(-.72 + .24 * i, .1 * math.sin(i * 1.9) - .05, z) for i in range(7)], .02, mat("jade", felt=1))
        elif n == "i3": barque((0, 0, .1), 1.35, mat("jade", .7), 12); tube([(.25, 0, .2), (.27, 0, 1.5)], .025, mat("bois")); tour([(.02, 1.45), (.24, 1.1), (.30, .8), (.2, .55)], mat("os", felt=1), loc=(.24, .05, 0), sy=.3); lanterne((-.6, -.05, .45), 1)
        elif n == "tente":
            tour([(.9, 0), (.62, .55), (.25, 1.2), (.04, 1.55)], mat("os", felt=1), plis=.05, np=7, carre=.4); prim("cone", (0, -.72, .36), (.3, .16, .42), mat("prune", felt=1)); tube([(0, 0, 1.45), (.02, 0, 1.8)], .02, mat("bois")); bloc((.16, 0, 1.72), (.28, .02, .15), mat("lilas", felt=1), bev=.005)
    ortho(W, H, cz, px, 16)


# ------------------------------------------------------------------ decors
def cam(loc, vise, lens=35, fstop=1.6, foc=None):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.lens = lens; c.sensor_fit = "VERTICAL"; o = bpy.data.objects.new("c", c); o.location = loc
    d = Vector(vise) - Vector(loc); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); s.camera = o
    c.dof.use_dof = True; c.dof.aperture_fstop = fstop / 10; c.dof.focus_distance = foc or d.length
    s.render.resolution_x, s.render.resolution_y = 720, 1040


def voile(y, z0, z1, col, k, w=60):
    """nappe de brume : plan degrade"""
    m = bpy.data.materials.new("v"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new("ShaderNodeOutputMaterial"); mx = nt.nodes.new("ShaderNodeMixShader"); t = nt.nodes.new("ShaderNodeBsdfTransparent"); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "EASE"; r.color_ramp.elements[0].color = (k, k, k, 1); r.color_ramp.elements[1].color = (0, 0, 0, 1)
    nt.links.new(tc.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs["Y"], r.inputs[0]); nt.links.new(r.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y, (z0 + z1) / 2), rotation=(math.pi / 2, 0, 0)); p = bpy.context.object; p.scale = (w, z1 - z0, 1); p.data.materials.append(m); p.visible_shadow = False; p.visible_diffuse = False; p.visible_glossy = False


def fond(haut, bas, y=60, z0=-6, z1=19):
    m = bpy.data.materials.new("f"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new("ShaderNodeOutputMaterial"); e = nt.nodes.new("ShaderNodeEmission"); tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].color = (*bas, 1); r.color_ramp.elements[0].position = .12; r.color_ramp.elements[1].color = (*haut, 1); r.color_ramp.elements[1].position = .85
    nt.links.new(tc.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs["Y"], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y, (z0 + z1) / 2), rotation=(math.pi / 2, 0, 0)); p = bpy.context.object; p.scale = (140, z1 - z0, 1); p.data.materials.append(m); p.visible_shadow = False; p.visible_diffuse = False


def sol(m, amp=.12, n=90, size=40, z=0, cy=12, f=lambda x, y: 0):
    vs = [((i / n - .5) * size, (j / n - .5) * size + cy, 0) for j in range(n + 1) for i in range(n + 1)]
    vs = [(x, y, z + f(x, y) + amp * noise.noise(Vector((x * .5, y * .5, 1))) + amp * .3 * noise.noise(Vector((x * 2, y * 2, 4)))) for x, y, _ in vs]
    me = bpy.data.meshes.new("s"); me.from_pydata(vs, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]); o = bpy.data.objects.new("s", me); bpy.context.collection.objects.link(o); me.materials.append(m); return smooth(o)


def eauplan(z, col=(.05, .22, .25), rough=.12):
    m = mat(col, rough, bump=.5, scale=3.2, var=.1); bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 25, z)); bpy.context.object.data.materials.append(m)


def maisonK(x, y, z, k=1, lum=4, a=0):
    c = random.choice(["brique", "terre", "rouille"]); w, h = k * random.uniform(1.0, 1.5), k * random.uniform(1.0, 1.7)
    bloc((x, y, z + h / 2), (w, w * .9, h), mat(c, bump=.5), (0, 0, a), .07 * k, .03 * k); bloc((x, y, z + h + .05 * k), (w * 1.12, w * 1.02, .12 * k), mat("charbon"), (0, 0, a), .03 * k)
    if random.random() < .6: bloc((x + .25 * w, y, z + h + .3 * k), (.2 * k, .2 * k, .5 * k), mat("terre"), (0, 0, a), .03)
    for s in (-1, 1):
        if random.random() < .8: bloc((x + s * w * .24, y - w * .46, z + h * .62), (.17 * k, .05, .22 * k), mat((1, .50, .13), emit=lum), (0, 0, a), .01, 0)
    bloc((x, y - w * .46, z + h * .18), (.24 * k, .05, .38 * k), mat("charbon"), (0, 0, a), .02, 0)


def maisonI(x, y, z, k=1, lum=4, pil=1):
    w = k * random.uniform(.55, .75)
    for i in range(5): a = i * 1.256; tube([(x + w * .7 * math.cos(a), y + w * .7 * math.sin(a), z - .3), (x + w * .7 * math.cos(a), y + w * .7 * math.sin(a), z + pil * k)], .035 * k, mat("bois"))
    zz = z + pil * k; tour([(w * 1.15, zz), (w * 1.15, zz + .06 * k)], mat("bois"), loc=(x, y, 0)); prim("cylinder", (x, y, zz + .03), (w * 1.1, w * 1.1, .03), mat("bois"), vertices=32)
    tour([(w * .85, zz), (w * .92, zz + .35 * k), (w * .8, zz + .72 * k)], mat("os", bump=.5), loc=(x, y, 0)); tour([(w * 1.25, zz + .62 * k), (w * .8, zz + 1.05 * k), (w * .25, zz + 1.42 * k), (.02, zz + 1.6 * k)], mat(random.choice(["roseau", "jade", "mousse"]), felt=1), loc=(x, y, 0), plis=.03, np=14)
    for a in (-1.15, -1.95): prim("uv_sphere", (x + w * .9 * math.cos(a), y + w * .9 * math.sin(a), zz + .38 * k), (.09 * k, .09 * k, .12 * k), mat((1, .68, .32), emit=lum))


def roseaux(x, y, z, n=24, h=1.3, r=.6):
    for _ in range(n):
        a, d = random.random() * 6.28, random.random() ** .5 * r; px, py = x + d * math.cos(a), y + d * math.sin(a); hh = h * random.uniform(.6, 1.2); q = random.uniform(-.25, .25)
        tube([(px, py, z), (px + q * .3, py, z + hh * .6), (px + q, py, z + hh)], .016, mat(random.choice(["roseau", "mousse", "mousse"])), lambda t: 1.2 - .8 * t)
        if random.random() < .35: prim("uv_sphere", (px + q, py, z + hh), (.03, .03, .10), mat("bois"))


def pont(z=0, y0=-3, y1=16, W=2.3):
    """le pont-frontiere : moitie pierre (gauche), moitie bois et roseau (droite)"""
    y = y0
    while y < y1:
        d = random.uniform(.5, .8)
        for i in range(4): bloc((-W + (i + .5) * W / 4 + random.uniform(-.02, .02), y, z - .1), (W / 4 - .03, d - .04, .22), mat(random.choice(["pierre", "brique", "terre"]), bump=.5), bev=.035)
        y += d
    y = y0
    while y < y1: bloc((W / 2 + .02, y, z - .1), (W - .02, .26, .16), mat(random.choice(["bois", "bois", "roseau"]), bump=.5), (0, 0, random.uniform(-1, 1)), .025); y += .30
    y = y0
    while y < y1:
        bloc((-W - .12, y, z + .25), (.3, .8, .72), mat("pierre", bump=.6), bev=.05); tube([(W + .12, y, z - .5), (W + .12, y, z + .75)], .06, mat("bois")); y += 1.25
    for zz in (.35, .68): tube([(W + .12, y0 + i * 1.25, z + zz - .08 * (i % 2)) for i in range(16)], .035, mat("roseau"))


def collines(c1, c2, y=26, n=7):
    for i in range(n): x = -18 + i * 6 + random.uniform(-1, 1); prim("uv_sphere", (x, y + random.uniform(0, 14), -1), (random.uniform(5, 8), 4, random.uniform(3, 7.5)), mat(c1 if i % 2 else c2, bump=.6, scale=2))


def decor(n):
    reset(48); random.seed(n); S = lambda *a: light("SUN", (0, 0, 9), *a)
    if n == "foyer":
        fond((.05, .03, .13), (.95, .30, .12)); ciel((.36, .25, .48), .6); S((1, .55, .28), 2.6, .15, (72, 0, 58)); terr = lambda x, y: .9 * math.floor(max(0, (y - 5.5)) / 2.6 + .0) + (.3 if y > 5.5 else 0)
        sol(mat("terre", bump=.6, scale=4), .08, 140, 40, f=terr)
        for r in range(6):
            y = 6.6 + r * 2.6; z = .3 + .9 * r
            for i in range(24): bloc((-14 + i * 1.2, y - 1.15, z - .35), (1.15, .3, .95), mat("pierre", bump=.6), bev=.06)
            for i in range(9): maisonK(-9 + i * 2.3 + random.uniform(-.4, .4), y + .5, z, random.uniform(.8, 1.15), 5, random.uniform(-8, 8)) if random.random() < .8 else None
        for i in range(10): a = i * .628; prim("ico_sphere", (-0 + .85 * math.cos(a), 2.6 + .6 * math.sin(a), .1), (.2, .17, .16), mat("pierre", bump=.6), subdivisions=2)
        feu((0, 2.6, .05), 4.2, 7); light("POINT", (0, 2.0, 1.0), (1, .45, .15), 170, .4)
        for s in (-1, 1): bloc((s * 2.5, 3.6, .9), (.28, .28, 1.9), mat("charbon"), bev=.04); feu((s * 2.5, 3.6, 1.85), 1.8, 7); light("POINT", (s * 2.3, 3.2, 2.2), (1, .5, .2), 40, .2)
        voile(9, 0, 4, (.8, .3, .16), .35); voile(16, 1, 9, (.8, .3, .16), .45); cam((0, -7.5, 2.7), (0, 4, 1.55), 34)
    elif n in ("marche", "pont", "nuit"):
        nt = n == "nuit"
        if nt: fond((.012, .018, .05), (.07, .10, .17)); ciel((.12, .16, .34), .5); S((.5, .62, 1), .9, .2, (50, 0, -35))
        elif n == "pont": fond((.32, .22, .42), (1, .60, .38)); ciel((.6, .45, .55), .7); S((1, .68, .42), 3.2, .1, (76, 0, 12))
        else: fond((.22, .46, .56), (.95, .82, .58)); ciel((.55, .62, .72), .8); S((1, .86, .62), 4, .08, (48, 0, 42))
        eauplan(-2.2, (.02, .05, .09) if nt else (.05, .24, .26)); pont()
        for i in range(8): maisonK(-5.5 - random.random() * 6, 9 + i * 1.8, -1.6 + i * .35, 1.3, 6 if nt else .6, random.uniform(-9, 9))
        bloc((-9, 16, -1.8), (9.5, 22, 1.3), mat("terre", bump=.6), bev=.2); [maisonI(4.6 + random.random() * 6, 8 + i * 2, -2.1, 1.4, 6 if nt else .6) for i in range(7)]
        for i in range(12): roseaux(3.8 + random.random() * 5, 3 + i, -2.2, 12, 1.8)
        collines("prune" if n != "marche" else "mousse", "ardoise" if not nt else "prune", 30)
        if n == "marche":
            for s, y, c in ((-1, 3.7, "rouille"), (-1, 7, "safran")):
                for a in (0, 1.3):
                    for b in (0, 1): tube([(-2.15 + a, y + b, 0), (-2.15 + a, y + b, 2.1)], .04, mat("bois"))
                for i in range(4): bloc((-2.1 + i * .42, y + .5, 2.15 + .02 * i), (.42, 1.35, .05), mat(c if i % 2 else "os", felt=1), (12, 0, 0), .01)
                bloc((-1.5, y + .2, .4), (1.4, .6, .8), mat("terre")); [prim("uv_sphere", (-2 + i * .24, y + .1, .88), (.09, .09, .1), mat(random.choice(["brique", "os", "charbon"]), .4)) for i in range(5)]
            for y, c in ((3.9, "jade"), (7.2, "lilas")):
                tube([(1.5, y + .3, 0), (1.5, y + .3, 2.4)], .045, mat("roseau")); tour([(1.05, 1.95), (.6, 2.3), (.02, 2.5)], mat(c, felt=1), loc=(1.5, y + .3, 0), plis=.06, np=9); tour([(.6, 0), (.68, .5), (.7, .7)], mat("roseau", bump=.8), loc=(1.5, y + .2, 0)); prim("cylinder", (1.5, y + .2, .68), (.68, .68, .03), mat("bois"))
                for i in range(6): prim("uv_sphere", (1.2 + i * .12, y - .1, .78), (.05, .16, .05), mat("eau", .3), (0, 0, 20))
            tube([(-2.2, 5.6, 2.9), (-.8, 5.5, 2.35), (.8, 5.5, 2.35), (2.2, 5.6, 2.9)], .012, mat("os"))
            for i in range(9): bloc((-1.8 + i * .45, 5.5, 2.33 + .05 * abs(i - 4) ** 1.3), (.2, .02, .24), mat(["rouille", "jade", "safran", "lilas", "os"][i % 5], felt=1), (0, 45 if i % 2 else 0, 0), .005)
            voile(20, -2, 8, (.9, .82, .66), .5)
        elif n == "pont":
            for s in (-1, 1): bloc((s * 2.45, 6.5, 1.3), (.45, .45, 2.9), mat("pierre" if s < 0 else "bois"), bev=.05)
            feu((-2.45, 6.5, 2.75), 2.2, 6); lanterne((2.45, 6.5, 2.75), 2.2); tube([(-2.4, 6.5, 2.6), (0, 6.5, 2.2), (2.4, 6.5, 2.6)], .03, mat("os"))
            voile(11, -2.2, 3.5, (1, .72, .52), .5); voile(20, -2, 9, (1, .66, .5), .55)
        else:
            for s, y in ((-1, 5), (1, 7), (-1, 11), (1, 12)):
                tube([(s * 2.3, y, 0), (s * 2.3, y, 1.7)], .05, mat("bois")); (feu((s * 2.3, y, 1.7), 1.8, 8) if s < 0 else lanterne((s * 2.3, y, 1.6), 1.7)); light("POINT", (s * 2.0, y - .3, 1.9), (1, .55, .25), 45, .2)
            voile(9, -2.2, 2.4, (.10, .14, .26), .5); voile(18, -2, 6, (.10, .14, .26), .6)
        cam((0, -6.5, 2.7), (0, 4, 1.5), 34)
    elif n in ("rite", "chant"):
        ch = n == "chant"
        if ch: fond((.40, .30, .50), (1, .74, .52)); ciel((.62, .52, .66), .7); S((1, .75, .52), 3, .1, (70, 0, -30))
        else: fond((.018, .03, .07), (.10, .20, .25)); ciel((.12, .24, .34), .6); S((.45, .70, .95), 1.0, .3, (45, 0, 40))
        eauplan(-.05, (.08, .27, .30) if ch else (.015, .07, .09), .07)
        for i in range(5): bloc((-1.7 + i * .85, -.6, 0), (.8, 4.6, .14), mat("bois", bump=.7), (0, 0, random.uniform(-.6, .6)), .03)
        for s in (-1, 1): [roseaux(s * (3 + random.random() * 2.6), 1 + i * 1.2, -.1, 22, 1.9) for i in range(8)]
        for x, y, k in ((-5, 13, 1.6), (4.6, 12, 1.7), (-1.6, 18, 1.7), (7.5, 17, 1.9), (2, 22, 2)): maisonI(x, y, 0, k, .8 if ch else 6)
        for i in range(9 if ch else 26): x, y = random.uniform(-4, 4), random.uniform(3.2, 15); tour([(.12, 0), (.16, .04)], mat("roseau"), loc=(x, y, -.05)); lanterne((x, y, -.02), .95)
        if not ch: [light("POINT", (random.uniform(-3, 3), 3 + i * 2, .5), (1, .6, .3), 26, .3) for i in range(5)]
        if ch:                                                 # grande harpe de roseaux
            for i in range(9): x = -1.6 + i * .4; tube([(x, 3.4, 0), (x * 1.18, 3.4, 1.9 + .75 * math.sin(i / 8 * math.pi))], .045, mat("roseau" if i % 2 else "jade"))
            tube([(-2.0, 3.4, 1.85), (-1, 3.4, 2.65), (0, 3.4, 2.85), (1, 3.4, 2.65), (2.0, 3.4, 1.85)], .08, mat("bois")); bloc((0, 3.4, .05), (4.1, .7, .3), mat("bois"), bev=.06)
        c = (.95, .72, .6) if ch else (.10, .22, .27); voile(8, -.1, 2.4, c, .45); voile(15, -.1, 6, c, .6); cam((0, -6.8, 2.6), (0, 4, 1.45), 34)
    elif n == "conseil":
        fond((.30, .16, .22), (.9, .6, .4)); ciel((.42, .30, .42), .55); sol(mat("prune", felt=1), .03)
        for i in range(-8, 9):
            c = ["rouille", "safran", "terre"][i % 3] if i < 0 else ["jade", "eau", "ardoise"][i % 3] if i > 0 else "os"
            tube([(i * .62, 7, 0), (i * .60, 6.8, 2.2), (i * .34, 6.2, 4.1), (0, 4, 5.4)], .36, mat(c, felt=1), lambda t: 1 - .55 * t)
        for s, c in ((-1, "rouille"), (1, "jade")): [bloc((s * 2.05, y, .1), (1.1, 1.0, .2), mat(c, felt=1), (0, 0, s * 8), .09) for y in (2.6, 4.2)]; tube([(s * 3.4, 3, 0), (s * 3.1, 3, 4)], .11, mat("bois"))
        prim("cylinder", (0, 3.6, .22), (.85, .6, .22), mat("bois", bump=.6), vertices=48); prim("cylinder", (0, 3.6, .45), (.92, .66, .03), mat("os"), vertices=48); feu((-.3, 3.6, .47), 1.1, 6); bol(mat("os"), .2).location = (.3, 3.6, .47)
        light("AREA", (1.5, 1, 6), (1, .78, .52), 420, 1.2, (12, 14, 0)); light("POINT", (-.3, 3.2, .9), (1, .55, .25), 60, .2); cam((0, -6.5, 2.7), (0, 4, 1.5), 34)
    elif n == "camp":
        fond((.20, .16, .36), (.92, .52, .42)); ciel((.50, .38, .52), .65); S((1, .66, .42), 2.8, .12, (68, 0, -52)); sol(mat("mousse", bump=.8, scale=5), .16, 100, 40, f=lambda x, y: -2.0 * max(0, min(1, (y - 7) / 2)))
        eauplan(-1.2, (.10, .22, .30), .08)
        for i in range(8): maisonK(-4.5 - random.random() * 5, 17 + i * 1.3, -.8 + i * .4, 1.5, 3); maisonI(4 + random.random() * 6, 15 + i * 1.6, -1.2, 1.7, 3)
        for i in range(9): bloc((-7 + i * 1.7, 13, .55 + .75 * math.sin((i + .5) / 9 * math.pi)), (1.75, 1.2, .3), mat("pierre" if i < 5 else "bois"), (0, -14 * math.cos((i + .5) / 9 * math.pi), 0), .05); bloc((-7 + i * 1.7, 13, -.4), (.4, 1, 1.9), mat("pierre" if i < 5 else "bois")) if i % 2 else None
        collines("prune", "lilas", 34); [roseaux(3.6 + i * .6, 6.4 + .3 * i, -.6, 14, 1.5) for i in range(5)]
        for i in range(9): prim("ico_sphere", (random.uniform(-4, 4), random.uniform(1, 6), 0), (.14, .12, .1), mat("pierre", bump=.6), subdivisions=2)
        voile(11, -1.2, 2, (.85, .5, .46), .45); voile(24, -1, 9, (.85, .5, .46), .55); cam((0, -7, 2.8), (0, 4, 1.5), 34)
    elif n == "hameau":
        fond((.52, .54, .62), (.86, .80, .78)); ciel((.72, .72, .80), .95); S((1, .90, .78), 1.7, .5, (50, 0, 30)); sol(mat("mousse", bump=.8), .22, 100, 40, f=lambda x, y: .16 * max(0, y - 5)); prim("cylinder", (0, 5.2, .1), (1.7, 1.0, .06), mat((.25, .55, .58), .05), vertices=48)
        for i in range(16): a = i * .393; prim("ico_sphere", (1.8 * math.cos(a), 5.2 + 1.1 * math.sin(a), .1), (.28, .22, .2), mat("pierre", bump=.7), subdivisions=2)
        for i, (x, y) in enumerate(((-3.2, 7.4), (3.2, 7.8), (-1.2, 10.5), (2, 12), (-5, 12), (5.2, 13), (-2.5, 15), (.5, 17))):
            z = .16 * (y - 5); maisonK(x, y, z, 1.15, 2.5, random.uniform(-14, 14)) if i % 2 else maisonI(x, y, z, 1.3, 2.5, .25)
            tour([(1.0, z + 1.7), (.5, z + 2.2), (.02, z + 2.6)], mat("jade", felt=1), loc=(x, y, 0)) if i % 2 else None
        for y, k in ((6.5, .35), (9, .5), (11.5, .5), (14, .6), (19, .7)): voile(y, 0, 3 + y * .3, (.80, .77, .80), k)
        cam((0, -6.8, 2.7), (0, 4, 1.5), 34)


def icone(n):
    """icone de l'application : i_fond (deux feutres cousus) et i_signe (le signe « pardon »)"""
    reset(64); studio(); ortho(1.08, 1.08, 0, 800, 0); bpy.context.scene.render.film_transparent = n == "signe"
    if n == "fond":
        for s, c in ((-1, "rouille"), (1, "jade")): bloc((s * .5, .5, 0), (1.0, .2, 1.6), mat(c, felt=1), bev=.03, wob=0)
        for i in range(-8, 9, 1): tube([(-.045, .385, i * .075 - .012), (0, .37, i * .075), (.045, .385, i * .075 + .012)], .008, mat("os", felt=1))
    else:
        m = mat("os", bump=.3, scale=14); T = lambda P, r, tp=None: tube([(x, 0, z) for x, z in P], r, m, tp)
        T([(.262 * math.cos(a / 40 * 6.2832 + 1.2), .262 * math.sin(a / 40 * 6.2832 + 1.2)) for a in range(41)], .030, lambda t: .8 + .35 * math.sin(t * math.pi))
        for z in (.135, .055): T([(-.13 + .26 * k / 14, z + .026 * math.sin(k / 14 * 6.2832)) for k in range(15)], .0225, lambda t: .7 + .45 * math.sin(t * math.pi))
        T([(-.095, -.165), (-.07, -.10), (-.03, -.04), (0, -.012), (.03, -.04), (.07, -.10), (.095, -.165)], .024); T([(0, -.165), (0, -.14), (0, -.105)], .024, lambda t: 1.1 - .5 * t)


for nm in NAMES:
    a, b = nm.split("_")
    {"i": lambda: icone(b), "o": lambda: objet(b), "d": lambda: decor(b)}.get(a, lambda: perso(a, b))()
    bpy.context.scene.render.filepath = f"{OUT}/{nm}.png"; bpy.ops.render.render(write_still=True); print("FAIT", nm, flush=True)
