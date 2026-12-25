"""L'Horloger des Morts - l'atelier. blender -b -t 2 -P art/room.py -- <dossier> <image>
images : nuit0 nuit1 jour0 jour1 (0 : atelier nu, 1 : tout ce que la partie peut y ajouter), etabli, plaque, matcap.
Le jeu decoupe dans l'image 1 les objets gagnes et les pose sur l'image 0 : ombres et lumieres sont donc justes."""
import bpy, sys, math, random
from math import pi, sin, cos, tau, radians as rad
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; OUT, WHAT = A
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
S.render.engine = "CYCLES"; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.image_settings.file_format = "PNG"; S.view_settings.view_transform = "Filmic" if WHAT[:4] in ("nuit", "jour") else "Standard"
W0 = bpy.data.worlds.new("w"); S.world = W0; W0.use_nodes = True; BG = W0.node_tree.nodes["Background"]
def mat(c, r=.6, metal=0, emit=0, c2=None, scale=6, stretch=(1, 1, 1), bump=0, ecol=None):
    m = bpy.data.materials.new("m"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*(ecol or c), 1); b.inputs["Emission Strength"].default_value = emit
    if c2 or bump:
        tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch; n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 7; n.inputs["Roughness"].default_value = .62
        nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs["Vector"])
        if c2: x = nt.nodes.new("ShaderNodeValToRGB"); x.color_ramp.elements[0].position = .36; x.color_ramp.elements[1].position = .64; x.color_ramp.elements[0].color = (*c2, 1); x.color_ramp.elements[1].color = (*c, 1); nt.links.new(n.outputs["Fac"], x.inputs[0]); nt.links.new(x.outputs[0], b.inputs["Base Color"])
        if bump: bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .02; nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m
def sm(o): [setattr(p, "use_smooth", True) for p in o.data.polygons]
def box(x, y, z, a, b, c, m, bev=.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=[rad(q) for q in rot]); o = bpy.context.object; o.scale = (a, b, c); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if bev: k = o.modifiers.new("b", "BEVEL"); k.width = bev; k.segments = 3
    return o
def cyl(x, y, z, r, h, m, rot=(0, 0, 0), r2=None, n=48):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z), rotation=[rad(q) for q in rot], vertices=n); o = bpy.context.object; o.data.materials.append(m); [setattr(p, "use_smooth", len(p.vertices) == 4) for p in o.data.polygons]; return o
def ell(x, y, z, a, b, c, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, z), rotation=[rad(q) for q in rot]); o = bpy.context.object; o.scale = (a, b, c); o.data.materials.append(m); sm(o); return o
def tor(R, r, x, y, z, m, rot=(90, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=(x, y, z), rotation=[rad(q) for q in rot], major_segments=48); o = bpy.context.object; o.data.materials.append(m); sm(o); return o
def tube(p, r, m, tap=None):
    cu = bpy.data.curves.new("w", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; sp = cu.splines.new("POLY"); sp.points.add(len(p) - 1)
    for i, q in enumerate(p):
        sp.points[i].co = (*q, 1)
        if tap: sp.points[i].radius = tap(i / (len(p) - 1))
    o = bpy.data.objects.new("w", cu); o.data.materials.append(m); bpy.context.collection.objects.link(o); return o
def light(kind, loc, col, e, size=.2, to=None):
    l = bpy.data.lights.new("l", kind); l.color = col; l.energy = e
    if kind == "AREA": l.size = size
    elif kind == "SUN": l.angle = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new("l", l); o.location = loc
    if to: o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
BR = lambda: mat((.86, .60, .22), .28, 1, bump=.05, scale=12); IVORY = lambda e=0: mat((.93, .88, .74), .5, 0, e, ecol=(1, .80, .48)); INK = lambda: mat((.03, .03, .05), .5)

def clock(x, z, r, kind, lit, h, mi):
    """horloge murale : une par heure exaucee"""
    e = 1.1 if lit else 0
    if kind == 0: cyl(x, -.03, z, r, .06, mat((.30, .13, .06), .45), (90, 0, 0)); tor(r * .86, r * .09, x, -.06, z, BR())
    elif kind == 1: box(x, -.05, z - r * .15, r * 1.9, .1, r * 2.5, mat((.36, .16, .07), .5, c2=(.24, .09, .04), stretch=(1, 1, .2)), .02); box(x, -.05, z + r * 1.2, r * 2.2, .13, r * .22, mat((.30, .13, .06), .5), .02); tor(r * .84, r * .07, x, -.10, z, BR()); cyl(x, -.11, z - r * 1.1, r * .2, .02, BR(), (90, 0, 0))
    elif kind == 2: tor(r, r * .13, x, -.04, z, BR()); [cyl(x + r * 1.18 * cos(a), -.03, z + r * 1.18 * sin(a), r * .16, .03, BR(), (90, 0, 0), 0) for a in [tau * i / 12 for i in range(12)]]
    else: cyl(x, -.04, z, r, .08, mat((.16, .36, .34), .35), (90, 0, 0)); tor(r * .9, r * .08, x, -.08, z, BR()); [ell(x + k * r * .55, -.05, z + r * 1.02, r * .3, .05, r * .22, BR(), (0, k * 32, 0)) for k in (-1, 1)]
    y = -.115 if kind == 1 else -.09; cyl(x, y + .012, z, r * .80, .02, IVORY(e), (90, 0, 0)); k = INK()
    for i in range(12): a = tau * i / 12; box(x + r * .66 * cos(a), y - .002, z + r * .66 * sin(a), r * .13, .006, r * .035, k, 0, (0, -math.degrees(a), 0))
    for a, l, w in ((h, .36, .055), (mi, .56, .04)): t = pi / 2 - a * tau; box(x + r * l * .45 * cos(t), y - .008, z + r * l * .45 * sin(t), r * l, .006, r * w, k, 0, (0, -math.degrees(t), 0))
# positions partagees avec le jeu (art/pack.py) : metres sur le mur, cadre 4.0 x 3.6 centre en (0, 1.8)
CLOCKS = [(-.42, 2.98, .17, 0), (.62, 2.98, .15, 3), (1.12, 2.86, .19, 1), (-.60, 2.55, .11, 3), (1.62, 3.04, .16, 2), (.10, 3.10, .11, 2), (.36, 2.62, .10, 0), (1.64, 2.60, .13, 0), (-.72, 2.18, .10, 1), (.76, 2.56, .10, 2),
          (1.60, 2.14, .12, 3), (-.02, 2.76, .09, 3), (.76, 2.20, .10, 3), (-1.80, 3.38, .10, 3), (1.18, 2.30, .11, 2), (-1.46, 3.40, .09, 2), (.34, 2.26, .08, 0), (-.36, 2.28, .08, 2), (-1.10, 3.38, .08, 0), (-.28, 2.62, .06, 0)]
def room(day, full):
    S.render.resolution_x, S.render.resolution_y = 840, 756; S.cycles.samples = 80
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = 4.0; o = bpy.data.objects.new("c", c); o.location = (0, -9, 1.8); o.rotation_euler = (rad(90), 0, 0); bpy.context.collection.objects.link(o); S.camera = o
    BG.inputs[0].default_value = (.70, .80, .95, 1) if day else (.10, .20, .28, 1); BG.inputs[1].default_value = .9 if day else .35
    wall = mat((.10, .245, .215), .7, c2=(.07, .19, .17), scale=3, bump=.15); wood = mat((.33, .15, .07), .5, c2=(.20, .08, .035), stretch=(1, 6, 1), scale=4, bump=.2); dk = mat((.17, .075, .04), .5, c2=(.10, .04, .02), scale=5, bump=.2)
    box(0, .1, 1.8, 6, .2, 6, wall, 0)
    [box(-2.1 + i * .30, -.005, 2.0, .012, .02, 6, mat((.05, .14, .125), .8), 0) for i in range(15)]      # lambris
    box(0, -.03, 1.42, 6, .08, .10, dk, .015); box(0, -.02, .7, 6, .06, 1.36, mat((.075, .17, .155), .6, bump=.1), 0); [box(-1.75 + i * .70, -.055, .74, .56, .03, 1.04, mat((.095, .215, .195), .6, bump=.1), .03) for i in range(6)]
    # fenetre
    X, Z = -1.34, 2.44; box(X, -.04, Z, 1.02, .16, 1.42, dk, .02); sky = mat((.05, .12, .26), .3, 0, 1.1 if not day else 3.2, ecol=(.60, .80, 1) if day else (.05, .125, .27)); box(X, -.115, Z, .86, .02, 1.26, sky, 0)
    sn = mat((.75, .85, .95), .9, 0, .9 if day else .10, ecol=(.8, .9, 1)); ho = mat((.10, .14, .22) if not day else (.42, .50, .60), .9, 0, .35 if day else .02)
    for x, w, h in ((-.36, .22, .34), (-.13, .20, .46), (.10, .24, .30), (.33, .22, .42)):
        box(X + x, -.13, Z - .62 + h / 2, w, .01, h, ho, 0); r = box(X + x, -.135, Z - .62 + h, w * .74, .01, w * .74, sn, 0, (0, 45, 0)); r.scale = (1, 1, .6)
        for q in (-1, 1): box(X + x + q * w * .2, -.142, Z - .62 + h * .55, .04, .006, .055, mat((.1, .1, .12) if day else (1, .74, .34), .5, 0, 0 if day else 2.6), 0)
    if not day: ell(X + .22, -.13, Z + .40, .105, .008, .105, mat((1, .97, .86), .5, 0, 2.2))
    else: ell(X - .18, -.13, Z + .30, .12, .008, .12, mat((1, .92, .70), .5, 0, 9))
    for i in (-1, 0, 1): box(X + i * .43, -.15, Z, .055 if i else .035, .06, 1.30, dk, .008)
    for z in (-.63, -.02, .63): box(X, -.15, Z + z, .92, .06, .055 if z != -.02 else .035, dk, .008)
    box(X, -.20, Z - .72, 1.14, .26, .07, wood, .02); box(X, -.22, Z - .675, 1.0, .10, .035, mat((.90, .95, 1), .9), .016)
    # etagere, a droite
    for z in (1.60,): box(1.36, -.16, z, 1.10, .30, .05, wood, .01); [box(1.36 + k * .44, -.12, z - .09, .05, .2, .14, dk, .01) for k in (-1, 1)]
    random.seed(5); x = .88
    for i in range(7): w = random.uniform(.045, .075); h = random.uniform(.20, .30); box(x + w / 2, -.17, 1.625 + h / 2, w, .18, h, mat(random.choice([(.45, .10, .08), (.12, .28, .30), (.55, .40, .16), (.16, .16, .26)]), .7), .006, (0, 0 if i < 6 else 12, 0)); x += w + .004
    g = mat((.75, .90, .90), .08); cyl(1.52, -.18, 1.71, .055, .17, mat((.55, .38, .15), .4, .6)); cyl(1.52, -.18, 1.81, .058, .03, BR()); cyl(1.68, -.18, 1.695, .06, .14, mat((.30, .42, .45), .3, .8)); cyl(1.68, -.18, 1.78, .063, .03, BR())
    # lampe suspendue
    lx, lz = .16, 3.02
    # objets de la vie, gagnes un par un
    if full:
        for i, (x, z, r, k) in enumerate(CLOCKS): clock(x, z, r, k, not day, (i * .37) % 1, (i * .61 + .1) % 1)
        # 1 tasse et pain ; 2 reveil ; 3 canne a peche ; 4 lampions ; 5 cadre ; 6 plante et trois bols
        y = -.24; c = mat((.92, .90, .84), .35); cyl(X - .33, y, Z - .60, .055, .09, c, r2=.065); tor(.03, .010, X - .255, y, Z - .60, c); [ell(X - .12 + i * .012, y - .01 * i, Z - .625 + i * .022, .10 - .01 * i, .05, .032, mat((.80, .50, .20), .7, c2=(.60, .30, .10))) for i in range(2)]
        r = mat((.75, .13, .10), .35, .3); cyl(X + .26, y, Z - .565, .075, .06, r, (90, 0, 0)); cyl(X + .26, y - .035, Z - .565, .062, .008, IVORY(.4), (90, 0, 0)); [ell(X + .26 + k * .045, y, Z - .48, .03, .025, .022, BR(), (0, k * 35, 0)) for k in (-1, 1)]; box(X + .26, y - .042, Z - .545, .006, .004, .045, INK(), 0); box(X + .275, y - .042, Z - .565, .03, .004, .006, INK(), 0)
        tube([(1.95, -.06, 1.70), (1.91, -.08, 2.6), (1.89, -.10, 3.5)], .017, mat((.62, .42, .20), .5), lambda t: 1.2 - t * .8); cyl(1.925, -.10, 1.98, .05, .05, BR(), (90, 0, 0))
        n = 7
        for i in range(n):
            t = i / (n - 1); px, pz = -.70 + 2.1 * t, 3.56 - .12 * sin(pi * t); C = [(.90, .28, .16), (.95, .70, .20), (.20, .55, .55)][i % 3]; ell(px, -.24, pz - .07, .055, .055, .068, mat(C, .6, 0, .9 if not day else .1, ecol=C))
        tube([(-.80 + 2.3 * i / 20, -.24, 3.58 - .12 * sin(pi * i / 20)) for i in range(21)], .005, INK())
        box(.60, -.05, 1.76, .24, .04, .30, BR(), .012, (0, 3, 0)); box(.60, -.075, 1.76, .18, .01, .24, mat((.86, .78, .62), .8), 0, (0, 3, 0)); [(ell(.60 + k * .035, -.085, 1.775 + .012 * k, .028, .004, .034, mat((.45, .32, .22), .8)), ell(.60 + k * .038, -.084, 1.70, .042, .004, .05, mat((.55 - k * .1, .30, .20), .8))) for k in (-1, 1)]
        p = mat((.70, .32, .18), .7); cyl(-.60, -.20, 1.535, .075, .13, p, r2=.095); gr = mat((.20, .42, .16), .6, c2=(.12, .30, .10)); random.seed(3)
        for i in range(13): a = random.uniform(.15, pi - .15); l = random.uniform(.12, .24); tube([(-.60 + l * cos(a) * t * 1.0, -.20 - .05 * sin(i * 2) * t, 1.60 + l * sin(a) * t - .05 * t * t) for t in (0, .35, .7, 1)], .020, gr, lambda t: .35 + 1.1 * sin(pi * min(1, .15 + t * .85)))
        [ell(-.60 + .11 * cos(a), -.25, 1.72 + .05 * sin(a * 2), .024, .02, .024, mat((.95, .55, .55), .6)) for a in (.4, 1.7, 2.7)]
    if day:
        light("AREA", (-3.6, -4.0, 4.4), (1, .90, .72), 330, 1.0, (.3, 0, 1.6)); light("AREA", (2, -5, 3), (.80, .90, 1), 90, 4, (0, 0, 1.6))
    else:
        light("POINT", (.30, -1.15, 3.05), (1, .68, .36), 98, .18); light("AREA", (X, -.6, Z), (.35, .62, 1), 15, 1.0, (X + .3, -2, .6)); light("AREA", (1.6, -3, .2), (1, .60, .30), 16, 1.5, (.8, 0, 1.5))

def bench():
    """l'etabli vu de dessus : 4.0 x 5.0 m, camera a la verticale"""
    S.render.resolution_x, S.render.resolution_y = 840, 1050; S.cycles.samples = 90; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = 5.0; o = bpy.data.objects.new("c", c); o.location = (0, 0, 9); bpy.context.collection.objects.link(o); S.camera = o
    BG.inputs[0].default_value = (.20, .30, .34, 1); BG.inputs[1].default_value = .5; m = [mat(tuple(v * k for v in (.36, .165, .075)), .42, c2=tuple(v * k for v in (.19, .075, .032)), stretch=(.35, 5, 1), scale=3.2, bump=.35) for k in (1, .88, 1.1, .94, 1.04)]
    for i in range(9): box(0, 2.35 - i * .62, -.06, 4.6, .612, .12, m[i % 5], .012).location.x = .2 * (i % 3 - 1)
    b = BR(); box(0, 2.47, .05, 4.6, .13, .10, b, .045); [cyl(-1.8 + i * .6, 2.47, .10, .022, .02, mat((.5, .32, .12), .3, 1)) for i in range(7)]
    box(0, .62, .005, 3.84, 3.36, .03, mat((.028, .075, .068), .85, c2=(.02, .055, .05), scale=40, bump=.3), .06)          # sous-main de feutre
    f = [(-1.86, -1.02), (1.86, -1.02), (1.86, 2.26), (-1.86, 2.26), (-1.86, -1.02)]; tube([(x, y, .025) for x, y in f], .009, b)
    # tiroir a rouages, en bas
    d = mat((.20, .085, .04), .5, c2=(.11, .042, .02), stretch=(.4, 5, 1), scale=4, bump=.3); box(0, -1.80, .004, 3.90, 1.30, .012, mat((.05, .025, .03), .95, bump=.2, scale=50), 0)
    for y in (-1.17, -2.44): box(0, y, .06, 4.0, .07, .16, d, .02)
    for x in (-1.96, 1.96): box(x, -1.80, .06, .07, 1.3, .16, d, .02)
    # menus outils
    s = mat((.62, .64, .66), .25, 1); light("AREA", (-2.2, 3.2, 4.2), (1, .74, .44), 150, .8, (0, .6, 0)); light("AREA", (2.6, .5, 4), (.45, .75, 1), 42, 1.5, (0, 0, 0))

def matcap():
    """gauche : metal poli, droite : satin. Lumieres de l'atelier refletees."""
    S.render.resolution_x, S.render.resolution_y = 256, 128; S.cycles.samples = 256; S.render.film_transparent = False; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = 4; o = bpy.data.objects.new("c", c); o.location = (0, 0, 9); bpy.context.collection.objects.link(o); S.camera = o
    nt = W0.node_tree; tc = nt.nodes.new("ShaderNodeTexCoord"); sx = nt.nodes.new("ShaderNodeSeparateXYZ"); r = nt.nodes.new("ShaderNodeValToRGB"); ma = nt.nodes.new("ShaderNodeMath"); ma.operation = "MULTIPLY_ADD"; ma.inputs[1].default_value = .5; ma.inputs[2].default_value = .5
    nt.links.new(tc.outputs["Generated"], sx.inputs[0]); nt.links.new(sx.outputs["Y"], ma.inputs[0]); nt.links.new(ma.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], BG.inputs[0])
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.05, .045, .05, 1); e[1].position = 1; e[1].color = (.62, .60, .52, 1)
    for q, c in ((.36, (.16, .13, .12, 1)), (.50, (.07, .08, .09, 1)), (.62, (.30, .31, .29, 1))): k = e.new(q); k.color = c
    BG.inputs[1].default_value = 1
    for x, r, me in ((-1, .20, 1), (1, .55, 0)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.03, location=(x, 0, 0), segments=96, ring_count=48); q = bpy.context.object; sm(q); q.data.materials.append(mat((1, 1, 1), r, me))
        q.visible_glossy = False; q.visible_diffuse = False; q.visible_shadow = False
    light("AREA", (-3.0, 3.6, 4.6), (1, .84, .62), 260, 1.6, (0, 0, 0)); light("AREA", (4.2, -1.0, 2.2), (.50, .80, 1), 120, 1.6, (0, 0, 0)); light("AREA", (0, 0, 8), (1, .92, .80), 45, 3.2, (0, 0, 0)); light("AREA", (-2, -4.2, 1.6), (.9, .55, .35), 50, 1, (0, 0, 0))

if WHAT[:4] in ("nuit", "jour"): room(WHAT[:4] == "jour", WHAT[4] == "1")
elif WHAT == "etabli": bench()
elif WHAT == "matcap": matcap()
if __name__ == "__main__": S.render.filepath = f"{OUT}/{WHAT}.png"; bpy.ops.render.render(write_still=True)
