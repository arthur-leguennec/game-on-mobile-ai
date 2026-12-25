"""L'Horloger des Morts - rouages, vus de dessus.
blender -b -t 2 -P art/gears.py -- <dossier> <debut> <pas>
Deux images par rouage : <nom>_a.png (couleur + occlusion) et <nom>_n.png (normale x,y ; bleu = metal).
La lumiere est calculee dans le jeu : le reflet reste en place pendant que le rouage tourne.
Tous ont 12 dents au meme pas : une dent par coup, un tour par heure."""
import bpy, sys, math, random
from math import pi, sin, cos, tau
A = sys.argv[sys.argv.index("--") + 1:]
OUT, I0, STEP = A[0], int(A[1]), int(A[2])
FRAME, PX = 1.22, 200
MODE = ["a"]
MATS = []

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = 48; s.cycles.use_denoising = False; s.cycles.max_bounces = 2
    s.cycles.transparent_max_bounces = 8
    s.render.film_transparent = True; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = FRAME; o = bpy.data.objects.new("c", c); o.location = (0, 0, 5)
    bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x = s.render.resolution_y = PX

def mat(col, metal=1., brush=0.0, col2=None, scale=9, alpha=1., bump=0., glow=0.):
    m = bpy.data.materials.new("m"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    out = nt.nodes.new("ShaderNodeOutputMaterial"); em = nt.nodes.new("ShaderNodeEmission"); em2 = nt.nodes.new("ShaderNodeEmission")
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = .16; ao.samples = 12
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 0 if glow else .92
    tc = nt.nodes.new("ShaderNodeTexCoord"); nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 6
    L(tc.outputs["Object"], nz.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
    c2 = col2 or tuple(c * .72 for c in col); r.color_ramp.elements[0].color = (*c2, 1); r.color_ramp.elements[1].color = (*col, 1)
    L(nz.outputs["Fac"], r.inputs["Fac"]); L(r.outputs["Color"], mx.inputs[6]); L(ao.outputs["Color"], mx.inputs[7]); L(mx.outputs[2], em.inputs["Color"])
    # normale -> couleur
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = max(bump, brush); bp.inputs["Distance"].default_value = .02
    n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 38 if not bump else 14; n2.inputs["Detail"].default_value = 3
    L(tc.outputs["Object"], n2.inputs["Vector"]); L(n2.outputs["Fac"], bp.inputs["Height"])
    sx = nt.nodes.new("ShaderNodeSeparateXYZ"); L(bp.outputs["Normal"], sx.inputs[0]); cb = nt.nodes.new("ShaderNodeCombineColor")
    for i, k in enumerate("XY"):
        ma = nt.nodes.new("ShaderNodeMath"); ma.operation = "MULTIPLY_ADD"; ma.inputs[1].default_value = .5; ma.inputs[2].default_value = .5; L(sx.outputs[k], ma.inputs[0]); L(ma.outputs[0], cb.inputs[i])
    cb.inputs[2].default_value = metal; L(cb.outputs[0], em2.inputs["Color"])
    def wrap(e):
        if alpha >= 1: return e.outputs[0]
        t = nt.nodes.new("ShaderNodeBsdfTransparent"); x = nt.nodes.new("ShaderNodeMixShader"); x.inputs[0].default_value = alpha; L(t.outputs[0], x.inputs[1]); L(e.outputs[0], x.inputs[2]); return x.outputs[0]
    MATS.append((nt, out, wrap(em), em2.outputs[0])); return m

def mode(k):
    for nt, out, a, n in MATS: nt.links.new(a if k == "a" else n, out.inputs["Surface"])
    s = bpy.context.scene; s.view_settings.view_transform = "Standard" if k == "a" else "Raw"

def shape(polys, z0, z1, m, bev=.012, smooth=False):
    """polygones 2D (les suivants percent le premier), extrudes et chanfreines"""
    cu = bpy.data.curves.new("s", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"
    cu.extrude = max((z1 - z0) / 2 - bev, .001); cu.bevel_depth = bev; cu.bevel_resolution = 2; cu.offset = -bev
    for p in polys:
        sp = cu.splines.new("POLY"); sp.points.add(len(p) - 1); sp.use_cyclic_u = True
        for i, (x, y) in enumerate(p): sp.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new("s", cu); o.location.z = (z0 + z1) / 2; o.data.materials.append(m); bpy.context.collection.objects.link(o); return o

circ = lambda r, n=64, x=0, y=0, a=0: [(x + r * cos(a + tau * i / n), y + r * sin(a + tau * i / n)) for i in range(n)]
def teeth(n=12, r0=.425, r1=.572):
    p = []
    for i in range(n):
        c = tau * i / n; w = tau / n
        for a, r in ((-.33, r0), (-.29, r0 + .012), (-.235, .5), (-.17, r1 - .02), (-.12, r1), (.12, r1), (.17, r1 - .02), (.235, .5), (.29, r0 + .012), (.33, r0)): p.append((r * cos(c + a * w), r * sin(c + a * w)))
        p.append((r0 * cos(c + w / 2), r0 * sin(c + w / 2)))
    return p
def sector(r0, r1, a0, a1, n=14): return [(r0 * cos(a0 + (a1 - a0) * i / n), r0 * sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)] + [(r1 * cos(a1 + (a0 - a1) * i / n), r1 * sin(a1 + (a0 - a1) * i / n)) for i in range(n + 1)]
def rot(p, a, x=0, y=0): return [(x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)) for u, v in p]
def spokes(n, r0=.13, r1=.335, w=.045):
    """fenetres entre les bras"""
    h = []
    for i in range(n):
        a = tau * i / n; b = tau * (i + 1) / n
        k = 12; q = [(r1 * cos(t), r1 * sin(t)) for t in [a + w / r1 + (b - a - 2 * w / r1) * j / k for j in range(k + 1)]]
        s = min(w / r0, (b - a) * .46); q += [(r0 * cos(t), r0 * sin(t)) for t in [b - s - (b - a - 2 * s) * j / k for j in range(k + 1)]]
        h.append(q[::-1])
    return h
def swirl(n, r0=.12, r1=.34, w=.03, tw=.9):
    h = []
    for i in range(n):
        q = []
        for j in range(13): r = r0 + (r1 - r0) * j / 12; a = tau * i / n + tw * j / 12 + w / r; q.append((r * cos(a), r * sin(a)))
        for j in range(12, -1, -1): r = r0 + (r1 - r0) * j / 12; a = tau * (i + 1) / n + tw * j / 12 - w / r; q.append((r * cos(a), r * sin(a)))
        h.append(q[::-1])
    return h
def sph(x, y, z, r, m, sz=1, sx=1, sy=1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, z), segments=40, ring_count=24); o = bpy.context.object; o.scale = (r * sx, r * sy, r * sz); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def tor(R, r, z, m, x=0, y=0):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=(x, y, z), major_segments=72, minor_segments=14); o = bpy.context.object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def wire(pts, r, m, flat=1):
    cu = bpy.data.curves.new("w", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4; sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    o = bpy.data.objects.new("w", cu); o.data.materials.append(m); bpy.context.collection.objects.link(o); return o
def cone(r1, r2, z0, z1, m, x=0, y=0, n=64):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=z1 - z0, location=(x, y, (z0 + z1) / 2), vertices=n); o = bpy.context.object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o

BR, GO, CO, ST, SI, BZ = (.80, .52, .17), (.95, .68, .20), (.78, .34, .16), (.36, .42, .50), (.78, .80, .82), (.50, .32, .14)
def wheel(m, holes=(), z=.10, rim=True, m2=None):
    o = shape([teeth()] + list(holes), 0, z, m, .014)
    if rim: shape([circ(.415), circ(.355)], z - .01, z + .022, m2 or m, .01)
def hub(m, r=.105, z=.10, screw=True):
    shape([circ(r)], z - .02, z + .05, m, .014)
    if screw:
        s = mat(ST); shape([circ(r * .55, 32)], z + .04, z + .075, s, .008); shape([[(-r * .5, -.009), (r * .5, -.009), (r * .5, .009), (-r * .5, .009)]], z + .074, z + .078, mat((.05, .05, .06), .2), .001)

def g_ressort():
    m = mat(BZ); wheel(m, z=.09); shape([circ(.40), circ(.36)], .08, .17, mat(BR), .012)
    b = mat((.10, .20, .52), 1); pts = [((.05 + .31 * t) * cos(t * tau * 4.2), (.05 + .31 * t) * sin(t * tau * 4.2), .13) for t in [i / 260 for i in range(261)]]
    wire(pts, .013, b); shape([rot([(-.055, -.055), (.055, -.055), (.055, .055), (-.055, .055)], .4)], .10, .24, mat(SI), .01)
def g_ami():
    wheel(mat(SI), z=.10); e = mat((.93, .91, .84), .25, col2=(.88, .85, .76)); shape([circ(.35)], .09, .135, e, .012); k = mat((.05, .07, .16), .3)
    for i in range(12): a = tau * i / 12; w = .012 if i % 3 else .02; shape([rot([(.255, -w), (.315, -w), (.315, w), (.255, w)], a)], .134, .14, k, .001)
    shape([rot([(-.05, -.014), (.24, -.006), (.24, .006), (-.05, .014)], pi / 2)], .145, .16, k, .003); shape([rot([(-.05, -.018), (.16, -.009), (.16, .009), (-.05, .018)], .5)], .16, .175, k, .003); sph(0, 0, .18, .03, mat(GO))
def g_laiton(): m = mat(BR, brush=.03); wheel(m, spokes(5)); hub(m)
def g_pignon():
    m = mat(BZ, brush=.05); wheel(m, [circ(.062, 24, .235 * cos(tau * i / 6 + .52), .235 * sin(tau * i / 6 + .52))[::-1] for i in range(6)], z=.13, m2=mat(BR)); hub(mat(BR), .12, .13)
def g_tige():
    m = mat(ST); wheel(m, spokes(3, w=.03, r0=.1)); b = mat(GO)
    shape([[(-.40, -.035), (-.10, -.06), (.10, -.06), (.40, -.035), (.40, .035), (.10, .06), (-.10, .06), (-.40, .035)]], .10, .16, b, .012); hub(b, .08, .16)
    for s in (-1, 1): shape([circ(.045, 24, .37 * s)], .15, .19, b, .008)
def g_balancier():
    m = mat(BR); wheel(m, spokes(2, w=.05, r0=.09), z=.08); s = mat(SI)
    for i in range(8): a = tau * i / 8 + .39; shape([circ(.034, 20, .385 * cos(a), .385 * sin(a))], .09, .16, s, .006)
    shape([sector(.17, .335, -1.15, 1.15)], .06, .16, mat(BZ), .014); hub(m, .1, .09)
def ruby(z=.12, r=.17):
    c = mat((.80, .02, .05), .85, col2=(.62, .0, .03)); cone(r, r * .62, z, z + .09, c, n=10); bpy.context.object.data.polygons.foreach_set("use_smooth", [False] * len(bpy.context.object.data.polygons)); tor(r + .012, .022, z, mat(GO))
def g_rubis(): m = mat(SI); wheel(m, spokes(6, r0=.20, w=.028)); shape([circ(.215)], .09, .125, m); ruby()
def g_verre():
    m = mat((.55, .88, .92), .75, col2=(.42, .78, .86), alpha=.62); shape([teeth()] + swirl(5, r0=.15, r1=.325, w=.04, tw=.5), 0, .11, m, .02); w = mat((.88, 1, 1), .8, alpha=.8); tor(.385, .018, .12, w); shape([circ(.12)], .1, .16, w, .02)
def g_plume():
    m = mat((.90, .88, .84), .55); shape([teeth()] + [circ(.35)[::-1]], 0, .08, m, .014); v = mat((.97, .95, .90), .2, col2=(.80, .84, .88))
    for i in range(7):
        a = tau * i / 7; q = [(.05 + .31 * t, .062 * sin(pi * t ** .75) * (1 if k == 0 else -1)) for k in (0, 1) for t in ([j / 14 for j in range(15)] if k == 0 else [1 - j / 14 for j in range(15)])]
        o = shape([rot([(x, y + .5 * (x - .05) ** 2) for x, y in q], a)], .05, .09, v, .006); wire([(x * cos(a) - .5 * (x - .05) ** 2 * sin(a), x * sin(a) + .5 * (x - .05) ** 2 * cos(a), .092) for x in [.05 + .03 * j for j in range(11)]], .006, mat(GO))
    hub(mat(GO), .075, .08)
def g_courroie():
    m = mat((.10, .085, .08), .25, bump=.2, col2=(.16, .11, .08)); wheel(m, z=.12, rim=False); l = mat((.42, .20, .08), .15, bump=.25, col2=(.30, .13, .05)); tor(.36, .038, .125, l); tor(.27, .038, .125, l)
    shape([circ(.20)], .1, .15, mat(BR)); k = mat((.09, .07, .06), .2)
    for s in (0, pi): shape([rot([(-.10, .035), (.04, .035), (.04, .01), (.12, .06), (.04, .11), (.04, .085), (-.10, .085)], s)], .149, .156, k, .001)
def g_escargot():
    m = mat(BR); wheel(m, spokes(4, w=.03)); c = mat(CO); p = [((.10 + .24 * t) * cos(t * tau), (.10 + .24 * t) * sin(t * tau)) for t in [i / 80 for i in range(81)]]; shape([p], .10, .17, c, .014)
    wire([((.05 + .20 * t) * cos(t * tau * 1.9 + .6), (.05 + .20 * t) * sin(t * tau * 1.9 + .6), .172) for t in [i / 90 for i in range(91)]], .012, mat(GO)); hub(mat(GO), .055, .17)
def g_timbre():
    wheel(mat(BZ), spokes(8, r0=.3, w=.03)); sph(0, 0, .08, .335, mat(GO), .62); tor(.325, .02, .1, mat(BR)); hub(mat(ST), .06, .28)
def g_miroir():
    wheel(mat(ST)); shape([circ(.345), circ(.30)], .09, .15, mat(SI), .016); sph(0, 0, .06, .31, mat((.86, .93, .98), 1, col2=(.80, .88, .95), scale=2), .28)
def g_couronne():
    m = mat(GO); shape([teeth(), circ(.30)[::-1]], 0, .1, m, .014); r = mat((.75, .05, .08), .8)
    for i in range(6):
        a = tau * i / 6; shape([rot([(.36, -.13), (.36, .13), (.31, .13), (.14, 0), (.31, -.13)], a)], .06, .15, m, .014); sph(.335 * cos(a), .335 * sin(a), .15, .036, r)
        sph(.145 * cos(a), .145 * sin(a), .13, .035, mat(SI))
def g_jumeau():
    m = mat(CO); wheel(m)
    for s in (-1, 1):
        x = .165 * s; b = mat(GO if s > 0 else SI); shape([[(x + (.125 + .03 * (i % 2)) * cos(tau * i / 20), (.125 + .03 * (i % 2)) * sin(tau * i / 20)) for i in range(20)]], .09, .15, b, .012); shape([circ(.05, 24, x)], .14, .18, mat(BZ), .01)
def g_contrepoids():
    m = mat(ST); wheel(m, [sector(.13, .335, .25, pi - .25)[::-1]], z=.09); shape([sector(.12, .33, pi + .12, tau - .12)], .08, .19, mat((.20, .30, .42), 1), .02); hub(mat(BR), .09, .1)
    for a in (-2.2, -.94): shape([circ(.03, 20, .235 * cos(a), .235 * sin(a))], .18, .2, mat(BR), .005)
def g_email():
    wheel(mat(GO)); shape([circ(.345)], .09, .14, mat((.95, .94, .89), .3, col2=(.92, .90, .84)), .016); b = mat((.06, .16, .55), .4)
    for i in range(12):
        a = tau * i / 12
        for d in ((-.018, .018) if i % 3 == 0 else (0,)): shape([rot([(.22, d - .008), (.30, d - .008), (.30, d + .008), (.22, d + .008)], a)], .139, .145, b, .001)
    for i in range(6): a = tau * i / 6; shape([rot([(.03 + .11 * t, .042 * sin(pi * t) * k) for k, R in ((1, range(11)), (-1, range(10, -1, -1))) for t in [j / 10 for j in R]], a)], .139, .147, b, .002)
    hub(mat(GO), .045, .14, False)
def heart(s, y0=0):
    p = heart0(s, y0)
    for _ in range(5): p = [((p[i - 1][0] + 2 * p[i][0] + p[(i + 1) % len(p)][0]) / 4, (p[i - 1][1] + 2 * p[i][1] + p[(i + 1) % len(p)][1]) / 4) for i in range(len(p))]
    return p
def heart0(s, y0=0): return [(s * .0625 * 16 * sin(t) ** 3 / 1.0, y0 + s * .0625 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in [tau * i / 70 for i in range(70)]][::-1]
def g_coeur():
    wheel(mat((.90, .50, .38)), spokes(12, r0=.27, w=.02)); shape([circ(.28)], .08, .11, mat((.90, .50, .38)))
    h = mat((.86, .05, .09), .7, col2=(.70, .02, .06)); shape([heart(.235, .015)], .10, .20, h, .04); shape([heart(.26, .015), heart(.235, .015)[::-1]], .10, .14, mat(GO), .006)
def g_echappement():
    m = mat(GO); wheel(m, [circ(.35)[::-1]]); q = []
    for i in range(10): a = tau * i / 10; q += [(.33 * cos(a), .33 * sin(a)), (.22 * cos(a + .10), .22 * sin(a + .10)), (.21 * cos(a + .5), .21 * sin(a + .5))]
    s = mat(SI); shape([q] + spokes(5, r0=.08, r1=.175, w=.02), .03, .1, s, .008)
    shape([[(-.27, .10), (-.21, .06), (-.10, .20), (0, .23), (.10, .20), (.21, .06), (.27, .10), (.14, .27), (.04, .31), (-.04, .31), (-.14, .27)]], .12, .17, mat((.12, .20, .50)), .01); hub(m, .06, .1); shape([circ(.035, 20, 0, .27)], .16, .2, mat((.8, .05, .08), .8), .008)
def g_boussole():
    wheel(mat(BR)); shape([circ(.345), circ(.31)], .09, .17, mat(GO), .014); shape([circ(.315)], .08, .11, mat((.90, .86, .74), .2, col2=(.80, .74, .60))); k = mat((.16, .13, .10), .2)
    for i in range(8): a = tau * i / 8; r = .28 if i % 2 == 0 else .2; shape([[(r * cos(a), r * sin(a)), (.05 * cos(a + .4), .05 * sin(a + .4)), (0, 0), (.05 * cos(a - .4), .05 * sin(a - .4))]], .109, .114, mat((.55, .45, .30), .2), .001)
    shape([rot([(0, -.045), (.27, 0), (0, .045)], .9)], .13, .155, mat((.85, .07, .07), .5), .005); shape([rot([(0, -.045), (.27, 0), (0, .045)], .9 + pi)], .13, .155, mat((.12, .20, .42), .6), .005); sph(0, 0, .16, .035, mat(GO))
def g_bague():
    wheel(mat(SI), [circ(.33)[::-1]]); m = mat(GO)
    for a in (0, tau / 3, 2 * tau / 3): shape([rot([(.21, -.02), (.36, -.02), (.36, .02), (.21, .02)], a + .52)], .03, .08, mat(SI), .006)
    tor(.21, .045, .1, m); d = mat((.82, .95, 1), 1, col2=(.55, .78, .95), scale=18); cone(.085, .045, .12, .2, d, 0, .21, 8); [setattr(p, "use_smooth", False) for p in bpy.context.object.data.polygons]; tor(.08, .016, .13, m, 0, .21)
def g_de():
    wheel(mat(BZ)); m = mat(SI); sph(0, 0, .06, .30, m, .85); tor(.30, .025, .1, mat(GO)); d = mat((.30, .31, .34), .5)
    for r, n in ((.0, 1), (.075, 6), (.145, 12), (.21, 16)):
        for i in range(n): a = tau * i / n + r * 9; z = .06 + .255 * math.sqrt(max(0, 1 - (r / .30) ** 2)); sph(r * cos(a), r * sin(a), z, .018, d, .5)
def g_toupie():
    wheel(mat((.72, .52, .30), .15, col2=(.55, .36, .18))); C = [(.80, .08, .07), (.95, .72, .12), (.08, .36, .62), (.93, .90, .80), (.80, .08, .07)]
    for i, c in enumerate(C): cone(.345 - i * .06, .285 - i * .06, .09 + i * .05, .14 + i * .05, mat(c, .4, col2=tuple(x * .85 for x in c)))
    cone(.035, .03, .3, .42, mat((.72, .52, .30), .2))
def g_metronome():
    wheel(mat(BR)); w = mat((.34, .13, .05), .35, col2=(.20, .07, .02), scale=5); shape([[(-.19, -.27), (.19, -.27), (.085, .29), (-.085, .29)]], .09, .2, w, .02); shape([[(-.12, -.21), (.12, -.21), (.055, .23), (-.055, .23)]], .195, .206, mat((.90, .84, .68), .2), .004)
    wire([(0, -.2, .23), (.075, .25, .23)], .010, mat(SI)); shape([rot([(-.045, -.03), (.045, -.03), (.03, .03), (-.03, .03)], -.17, .042, .07)], .22, .26, mat(GO), .006)
def g_lentille():
    wheel(mat(BR), z=.12); shape([circ(.35), circ(.29)], .1, .2, mat(GO), .02); sph(0, 0, .08, .30, mat((.10, .24, .52), .95, col2=(.05, .13, .36), scale=3), .4)
    for x, y, r in ((.07, .10, .016), (-.12, .03, .012), (.03, -.12, .013), (-.05, .15, .009), (.15, -.04, .01), (-.09, -.1, .008)): sph(x, y, .08 + .12 * math.sqrt(1 - (x * x + y * y) / .09), r, mat((1, .98, .85), 0, glow=1), .4)
def g_lettre():
    wheel(mat((.42, .20, .08), .15, bump=.2)); p = mat((.93, .87, .72), .05, col2=(.86, .78, .60)); shape([[(-.29, -.19), (.29, -.19), (.29, .19), (-.29, .19)]], .10, .14, p, .008); shape([[(-.285, .185), (0, -.05), (.285, .185)]], .138, .16, mat((.88, .80, .63), .05), .008)
    shape([[(.078 * (1 + .1 * sin(i * 2.4)) * cos(tau * i / 24), -.03 + .078 * (1 + .1 * sin(i * 2.4)) * sin(tau * i / 24)) for i in range(24)]], .15, .19, mat((.72, .04, .05), .55), .016); shape([heart(.035, -.03)], .185, .2, mat((.88, .12, .10), .5), .004)
def g_veilleuse():
    wheel(mat(BR)); shape([circ(.30), circ(.26)], .09, .16, mat(GO), .014); sph(0, 0, .08, .265, mat((1, .84, .48), .15, glow=1, col2=(1, .72, .32), scale=3), .8)
    for i in range(4): a = tau * i / 4 + .78; wire([((.29 - .29 * t) * cos(a), (.29 - .29 * t) * sin(a), .1 + .24 * sin(t * pi / 2)) for t in [j / 12 for j in range(13)]], .014, mat(BZ))
    hub(mat(GO), .05, .32, False)
def g_sceau():
    wheel(mat(GO)); r = mat((.66, .03, .04), .6, col2=(.52, .01, .02)); random.seed(4); shape([[(.33 * (1 + .05 * sin(i * 1.7) + .03 * sin(i * .6)) * cos(tau * i / 40), .33 * (1 + .05 * sin(i * 1.7)) * sin(tau * i / 40)) for i in range(40)]], .09, .16, r, .03); shape([circ(.235), circ(.21)], .15, .175, r, .008)
    shape([[(-.07, -.14), (-.02, -.14), (-.02, -.02), (.07, -.02), (.07, .03), (-.02, .03), (-.02, .09), (.10, .09), (.10, .14), (-.07, .14)]], .15, .185, mat((.80, .10, .08), .6), .008)
def g_coffre():
    wheel(mat((.12, .13, .15), 1)); shape([[(-.27, -.27), (.27, -.27), (.27, .27), (-.27, .27)]], .09, .18, mat((.10, .15, .14), .9), .025); shape([circ(.17)], .17, .21, mat(SI), .012); g = mat(GO)
    for i in range(3): a = tau * i / 3 + .3; wire([(0, 0, .23), (.15 * cos(a), .15 * sin(a), .23)], .017, g); sph(.15 * cos(a), .15 * sin(a), .23, .03, g)
    sph(0, 0, .23, .045, g)
    for x in (-1, 1):
        for y in (-1, 1): sph(.22 * x, .22 * y, .18, .022, g)
def g_bulbe():
    wheel(mat((.26, .14, .07), .1, bump=.5, col2=(.16, .08, .04))); sph(0, -.04, .1, .20, mat((.70, .40, .20), .2, col2=(.52, .24, .10), scale=6), .8); g = mat((.30, .55, .16), .15, col2=(.20, .42, .10))
    for a, l in ((1.57, .33), (2.25, .25), (.9, .25)): shape([rot([(l * t, .055 * sin(pi * t ** .7) * k) for k, R in ((1, range(11)), (-1, range(10, -1, -1))) for t in [j / 10 for j in R]], a, 0, -.02)], .24, .28, g, .012)
def g_masque():
    wheel(mat((.55, .06, .10), .3)); w = mat((.94, .91, .84), .35, col2=(.88, .84, .76)); f = [(.255 * sin(t) * (1 - .22 * (1 - cos(t)) / 2 * 1.2), .03 + .31 * cos(t) - (.03 if abs(t - pi) < .4 else 0)) for t in [tau * i / 60 for i in range(60)]][::-1]
    shape([f], .09, .18, w, .04); k = mat((.04, .03, .05), .1)
    for s in (-1, 1):
        wire([(.10 * s + .062 * cos(t), .075 - .035 * sin(t), .185) for t in [pi * i / 12 for i in range(13)]], .012, k); wire([(.10 * s + .065 * cos(t), .135 + .03 * sin(t), .185) for t in [pi * i / 12 for i in range(13)]], .010, mat((.60, .42, .12), .8)); sph(.15 * s, -.01, .172, .035, mat((.90, .50, .45), .1), .3)
    wire([(.075 * cos(t), -.10 - .035 * sin(t), .185) for t in [pi * i / 12 for i in range(13)]], .012, mat((.62, .08, .08), .3)); sph(0, .0, .175, .028, w, 1, .8, 1.5)
def g_collier():
    wheel(mat(BR), spokes(4, r0=.1, r1=.2, w=.02)); l = mat((.72, .06, .05), .3, bump=.2, col2=(.55, .03, .03)); tor(.27, .055, .11, l); s = mat(SI)
    for i in range(9): a = tau * i / 10 - 1.1; sph(.27 * cos(a), .27 * sin(a), .16, .024, s)
    y = -.20; shape([[(-.10, y - .02), (-.13, y - .055), (-.10, y - .085), (-.07, y - .06), (.07, y - .06), (.10, y - .085), (.13, y - .055), (.10, y - .02), (.13, y + .015), (.10, y + .045), (.07, y + .02), (-.07, y + .02), (-.10, y + .045), (-.13, y + .015)]], .17, .21, mat(GO), .01)
def g_tampon():
    wheel(mat(ST)); w = mat((.42, .20, .08), .35, col2=(.28, .11, .04), scale=5); shape([circ(.30)], .09, .13, mat((.26, .10, .42), .2), .01); cone(.26, .13, .13, .2, w); sph(0, 0, .26, .15, w, .8); tor(.13, .018, .2, mat(GO))
    k = mat((.95, .92, .85), .1); shape([[(-.07, .0), (-.02, -.055), (.085, .055), (.065, .075), (-.02, -.015), (-.05, .02)]], .375, .385, k, .001)
def g_montre():
    wheel(mat(SI)); shape([circ(.35), circ(.30)], .09, .17, mat(GO), .018); shape([circ(.305)], .08, .12, mat((.94, .93, .88), .2, col2=(.88, .87, .80))); k = mat((.08, .10, .20), .3)
    for i in range(12): a = tau * i / 12; shape([circ(.014 if i % 3 else .024, 16, .255 * cos(a), .255 * sin(a))], .119, .125, k, .001)
    b = mat((.12, .36, .70), .8); shape([heart(.11, .01)], .118, .15, b, .016)

NAMES = [k[2:] for k in list(globals()) if k.startswith("g_")]
for n in NAMES[I0::STEP]:
    if len(A) > 3 and n not in A[3:]: continue
    reset(); globals()["g_" + n]()
    for k in "an":
        mode(k); bpy.context.scene.cycles.samples = 48 if k == "a" else 24; bpy.context.scene.render.filepath = f"{OUT}/{n}_{k}.png"; bpy.ops.render.render(write_still=True)
print("OK", len(NAMES))
