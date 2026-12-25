"""L'Horloger des Morts - visiteurs. blender -b -t 1 -P art/ghosts.py -- <dossier> <debut> <pas> [noms]
<nom>_0.png : visage au repos ; <nom>_1.png : yeux clos, sourire (heure exaucee)."""
import bpy, sys, math, random
from math import pi, sin, cos, tau, radians as rad
A = sys.argv[sys.argv.index("--") + 1:]
OUT, I0, STEP = A[0], int(A[1]), int(A[2])
W, H, PX = 1.42, 1.66, 240
EX = []          # objets propres a une expression : (objet, 0|1)

def reset(warm=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); EX.clear(); s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 3; s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (.62, .60, .55, 1) if warm else (.30, .42, .52, 1); b.inputs[1].default_value = .55
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(W, H); o = bpy.data.objects.new("c", c); o.location = (0, -8, H / 2 - .02 + .55); o.rotation_euler = (rad(86), 0, 0)
    bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y = round(W * PX), round(H * PX)
    def area(loc, size, col, e):
        l = bpy.data.lights.new("a", "AREA"); l.size = size; l.color = col; l.energy = e; q = bpy.data.objects.new("a", l); q.location = loc
        from mathutils import Vector
        q.rotation_euler = (Vector((0, 0, .9)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(q)
    if warm: area((-2.2, -3, 3), 2, (1, .93, .82), 95); area((2.4, 1.5, 2.2), 1.5, (1, .85, .6), 110); area((2, -3, .5), 3, (.8, .88, 1), 30)
    else: area((-2.0, -3, 2.8), 2, (.95, .97, 1), 78); area((2.2, 1.8, 2.0), 1.2, (.45, .90, 1), 190); area((-2.4, 1.6, 1.4), 1.2, (.55, .85, 1), 130); area((1.4, -3, .2), 2, (1, .72, .42), 26)

def mat(c, r=.75, sheen=.25, metal=0, emit=0, noise=0, c2=None, scale=8):
    m = bpy.data.materials.new("m"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = metal
    b.inputs["Sheen Weight"].default_value = sheen
    if emit: b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = emit
    if noise or c2:
        tc = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 5; nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        if c2:
            x = nt.nodes.new("ShaderNodeValToRGB"); x.color_ramp.elements[0].position = .4; x.color_ramp.elements[1].position = .6; x.color_ramp.elements[0].color = (*c, 1); x.color_ramp.elements[1].color = (*c2, 1); nt.links.new(n.outputs["Fac"], x.inputs[0]); nt.links.new(x.outputs[0], b.inputs["Base Color"])
        if noise: bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = noise; bp.inputs["Distance"].default_value = .02; nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
def ell(x, y, z, rx, ry, rz, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, z), segments=36, ring_count=20, rotation=[rad(a) for a in rot]); o = bpy.context.object; o.scale = (rx, ry, rz); o.data.materials.append(m); smooth(o); return o
def lathe(p, m, x=0, y=0, sy=1, rot=(0, 0, 0), n=48, z=0):
    v, f = [], []
    for r, h in p: v += [(r * cos(tau * i / n), r * sin(tau * i / n) * sy, h) for i in range(n)]
    for j in range(len(p) - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    f += [tuple(range(n))[::-1], tuple(range((len(p) - 1) * n, len(p) * n))]
    me = bpy.data.meshes.new("l"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("l", me); o.location = (x, y, z); o.rotation_euler = [rad(a) for a in rot]; me.materials.append(m); bpy.context.collection.objects.link(o)
    for q in me.polygons: q.use_smooth = len(q.vertices) == 4
    return o
def tube(p, r, m, tap=None):
    cu = bpy.data.curves.new("w", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; sp = cu.splines.new("POLY"); sp.points.add(len(p) - 1)
    for i, q in enumerate(p):
        sp.points[i].co = (*q, 1)
        if tap: sp.points[i].radius = tap(i / (len(p) - 1))
    o = bpy.data.objects.new("w", cu); o.data.materials.append(m); bpy.context.collection.objects.link(o); return o
def tor(R, r, x, y, z, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=(x, y, z), rotation=[rad(a) for a in rot], major_segments=48, minor_segments=12); o = bpy.context.object; o.data.materials.append(m); smooth(o); return o
def box(x, y, z, a, b, c, m, rot=(0, 0, 0), bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=[rad(q) for q in rot]); o = bpy.context.object; o.scale = (a, b, c); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev: k = o.modifiers.new("b", "BEVEL"); k.width = bev; k.segments = 3
    o.data.materials.append(m); smooth(o) if bev else None; return o
arc = lambda x, y, z, rx, rz, a0, a1, n=12: [(x + rx * cos(rad(a0 + (a1 - a0) * i / n)), y, z + rz * sin(rad(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

SK = (.93, .72, .60); INK = (.03, .035, .06); WH = (.93, .93, .90); GR = (.62, .64, .66)
HZ = 1.13        # centre de la tete
def head(skin=SK, w=.245, h=.285, brow=GR, blush=.5, eye=.09, ez=.0, nose=.045, sad=0, bz=0, mouth=1, x=0, s=1, z=HZ, look=0, my=0):
    m = mat(skin, .62, .4); X = lambda v: x + v * s; Z = lambda v: z + v * s; R = lambda v: v * s
    lathe([(R(.085), z - R(.52)), (R(.08), z - R(.2))], m, x, .02); ell(x, 0, z, R(w), R(w * .95), R(h), m); ell(x, -R(.03), Z(-.11), R(w * .86), R(w * .82), R(h * .60), m)
    for k in (-1, 1): ell(X(k * w * .98), .01, Z(-.03), R(.04), R(.03), R(.06), m)
    fy = lambda ax, az: -w * .95 * math.sqrt(max(.05, 1 - (ax / w) ** 2 - (az / h) ** 2)) * s
    ell(x, fy(0, -.05) - R(.012), Z(-.05), R(nose * .8), R(nose), R(nose * .85), m); k0 = mat(INK, .2, 0); wh = mat((1, 1, 1), .3, 0, emit=1); ck = mat((.95, .42, .36), .9, .2); br = mat(brow, .9)
    for k in (-1, 1):
        ex, ey = k * eye, fy(eye, ez) - R(.004)
        for o in (ell(X(ex + look), ey, Z(ez), R(.025), R(.018), R(.034), k0), ell(X(ex + look - .008), ey - R(.017), Z(ez + .013), R(.008), R(.005), R(.009), wh)): EX.append((o, 0))
        EX.append((tube(arc(X(ex), ey - R(.008), Z(ez + .012), R(.036), R(.026), 200, 340), R(.0095), k0), 1))
        if brow: tube([(X(ex + q * .05), fy(eye, .075) - R(.008), Z(ez + .083 + bz - .016 * (q * q) - k * q * .016 * (1 if sad else -.3))) for q in [-1 + j / 4 for j in range(9)]], R(.013), br, lambda t: .5 + sin(pi * t) * .6)
        if blush: ell(X(k * .135), fy(.135, -.085) + R(.012), Z(-.085), R(.042), R(.016), R(.028), mat(tuple(skin[i] * (1 - blush * .4) + (.95, .38, .32)[i] * blush * .4 for i in range(3)), .9, .2))
    if mouth:
        lip = mat((.55, .20, .18), .7, 0); yy = -R(.03 + w * .82 * .985) - R(.004)
        EX.append((tube(arc(x, yy, Z(-.135 + my), R(.034), R(.012), 200, 340, 8), R(.0075), lip), 0)); EX.append((tube(arc(x, yy, Z(-.122 + my), R(.062), R(.040), 200, 340, 10), R(.0085), lip), 1))
def spline(p, k=5):
    o = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for j in range(k): t = j / k; o.append(tuple(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in range(len(b))))
    return o + [p[-1]]
def body(m, w=.44, slope=.12, top=.80, dep=.55, arms=1):
    p = [(w * 1.0, -.1), (w * .93, .25), (w * .90, .46), (w * .86, .60), (w * .66, .715), (w * .36, top - .02), (.10, top + .02)]
    lathe(spline(p), m, 0, .03, dep)
    if arms:
        for k in (-1, 1): tube(spline([(k * w * .70, .02, .625), (k * w * .93, -.02, .50), (k * w * 1.05, -.07, .28), (k * w * 1.06, -.12, .02), (k * w * 1.04, -.14, -.12)]), .092, m, lambda t: .80 + .35 * sin(pi * min(1, t * 1.3)))
def lapel(m, sh=None, tie=None, w=.13, bow=None):
    if sh: shirt = mat(sh, .8); ell(0, -.12, .62, w, .13, .22, shirt)
    for k in (-1, 1): tube([(k * .10, -.12, .82), (k * .15, -.215, .70), (k * .05, -.262, .36), (k * .01, -.262, .30)], .042, m, lambda t: .6 + .8 * sin(pi * min(1, t * 1.2)))
    if tie: t = mat(tie, .6); ell(0, -.245, .735, .028, .022, .026, t); tube([(0, -.25, .72), (0, -.27, .55), (0, -.265, .38)], .034, t, lambda q: .5 + q * .7)
    if bow:
        t = mat(bow, .6); ell(0, -.235, .75, .022, .022, .024, t)
        for k in (-1, 1): ell(k * .062, -.23, .75, .052, .022, .038, t, (0, k * 14, 0))
def glasses(m, r=.062, eye=.09, z=HZ):
    for k in (-1, 1): tor(r, .0085, k * eye, -.252, z - .005, m, (90, 0, 0)); tube([(k * (eye + r), -.25, z), (k * .245, -.06, z + .01)], .007, m)
    tube(arc(0, -.256, z + .0, .032, .014, 20, 160, 6), .008, m)
def hair_cap(m, w=.262, h=.30, y=.045, cut=0): ell(0, y, HZ + .035, w, w * .97, h, m)
def bun(m, z=HZ + .33, r=.10, y=.06): ell(0, y, z, r * 1.1, r, r * .85, m)
def moustache(m, w=.10, z=-.115, th=.026, up=.02):
    for k in (-1, 1): tube([(k * w * t, -.238 + .05 * t * t, HZ + z + up * t * t - .018 * sin(pi * t)) for t in [i / 8 for i in range(9)]], th, m, lambda t: 1.05 - t * .8)

def g_theodule():
    body(mat((.20, .30, .27), .9, noise=.4)); lapel(mat((.15, .24, .21), .9), (.80, .76, .66), (.55, .16, .12)); head(brow=WH, bz=.005, nose=.058); w = mat(WH, .95, .5, noise=.5)
    for k in (-1, 1):
        for j, (z, r) in enumerate(((.02, .075), (.10, .085), (.18, .07), (-.06, .06))): ell(k * (.245 - .02 * j), .05, HZ + z, r, r, r, w)
    moustache(w, .13, th=.034, up=.03); g = mat((.80, .58, .22), .3, 0, 1); glasses(g); tor(.05, .012, .19, -.20, HZ + .16, g, (70, 0, 20)); lathe([(.045, 0), (.05, .06), (.04, .07)], mat((.05, .05, .05), .4), .19, -.2, 1, (70, 0, 20), z=HZ + .16)
    tube([(-.12, -.24, .40), (-.2, -.26, .33), (-.29, -.2, .42)], .008, g)
def g_honorine():
    body(mat((.32, .20, .36), .9, noise=.3), .40); lathe([(.20, .76), (.15, .80), (.11, .86)], mat(WH, .8), 0, -.02, .8); head(brow=GR, w=.225, h=.27); g = mat((.72, .73, .74), .9, .5, noise=.6, scale=14); hair_cap(g, .245, .28, .055); bun(g); y = mat((.95, .78, .15), .5)
    tube([(.13, -.23, .74), (.16, -.29, .5), (.13, -.29, .30)], .016, y); tube([(-.13, -.23, .74), (-.16, -.29, .5), (-.14, -.29, .26)], .016, y); glasses(mat((.10, .10, .13), .4), .055)
    r = mat((.80, .10, .12), .7); ell(-.24, -.2, .60, .06, .05, .05, r)
    for i in range(5): a = i * 1.3; tube([(-.24, -.23, .62), (-.24 + .05 * cos(a), -.28, .66 + .03 * sin(a))], .004, mat((.9, .9, .92), .3, 0, 1)); ell(-.24 + .05 * cos(a), -.28, .66 + .03 * sin(a), .010, .01, .01, mat(((.95, .8, .2), (.2, .5, .8), (.9, .9, .9))[i % 3], .4))
def g_barnabe():
    c = mat((.10, .16, .30), .9, noise=.4); body(c, .48); lathe([(.17, .74), (.18, .80), (.16, .88), (.14, .90)], mat((.82, .80, .72), .95, noise=.6, scale=22), 0, -.01, .95); head(skin=(.86, .58, .46), w=.255, brow=WH, blush=.8, nose=.062, mouth=0, sad=1)
    w = mat(WH, .95, .5, noise=.6)
    for i in range(11): a = pi + pi * i / 10; ell(.225 * cos(a), -.10 - .10 * abs(sin(a)), HZ - .13 + .15 * sin(a), .075, .07, .085, w)
    moustache(w, .12, -.11, .034); lathe([(.255, HZ + .13), (.265, HZ + .16), (.262, HZ + .22)], c, 0, .0, .98); lathe([(.262, HZ + .21), (.32, HZ + .27), (.31, HZ + .33), (.10, HZ + .36)], mat((.90, .90, .86), .8), 0, .02, .98); ell(0, -.2, HZ + .14, .20, .13, .022, mat((.04, .05, .09), .3), (18, 0, 0)); ell(0, -.265, HZ + .20, .035, .02, .035, mat((.9, .66, .2), .3, 0, 1))
    for k in (-1, 1):
        for j in range(3): ell(k * .12, -.285 + j * .004, .60 - j * .13, .024, .012, .024, mat((.9, .66, .2), .3, 0, 1))
def g_jeanne():
    body(mat((.42, .22, .20), .9, noise=.3), .40); s = mat((.30, .48, .58), .95, noise=.5, scale=16); head(brow=(.45, .38, .34), w=.225, h=.265, sad=1, blush=.7); hair_cap(mat((.55, .47, .42), .9, noise=.5), .235, .272, .035)
    ell(0, .07, HZ + .03, .275, .25, .325, s); lathe([(.36, .66), (.30, .78), (.20, .86), (.15, .88)], s, 0, -.02, .75); ell(0, -.21, .80, .05, .04, .045, s)
    for k in (-1, 1): ell(k * .06, -.23, .72, .05, .03, .11, s, (0, k * 22, 0))
    for k in (-1, 1): ell(k * .11, -.17, HZ + .205, .13, .05, .05, mat((.55, .47, .42), .9, noise=.5), (0, k * 22, 0))
def g_emile():
    body(mat((.72, .24, .18), .9, noise=.4), .32, top=.80); head(w=.25, h=.27, brow=(.42, .24, .12), blush=.95, eye=.098, nose=.036); h = mat((.42, .22, .10), .85, .5, noise=.6, scale=12); hair_cap(h, .268, .275, .05)
    for i in range(9): a = rad(25 + i * 16); ell(.235 * cos(a), -.10, HZ + .10 + .165 * sin(a), .065, .07, .06, h, (0, -math.degrees(a) + 90, 0))
    tube([(.02, 0, HZ + .29), (.05, -.01, HZ + .37), (.11, 0, HZ + .39)], .025, h, lambda t: 1 - t * .7); lathe([(.14, .77), (.12, .83)], mat(WH, .8), 0, -.03, .9)
    for k in (-1, 1): tube([(k * .15, -.16, .76), (k * .15, -.235, .55), (k * .16, -.25, .25)], .022, mat((.18, .24, .38), .8))
    t = lambda z0, r0, z1, r1, c: lathe([(r0, z0), (r1, z1)], mat(c, .4), .0, -.33); t(.36, .012, .44, .075, (.95, .75, .15)); t(.44, .078, .50, .078, (.1, .4, .7)); t(.50, .075, .56, .02, (.95, .75, .15)); t(.56, .012, .62, .012, (.6, .4, .2)); ell(-.09, -.30, .44, .06, .055, .06, mat(SK, .7)); ell(.09, -.30, .44, .06, .055, .06, mat(SK, .7))
    ell(.045, -.262, HZ - .06, .006, .004, .006, mat((.7, .4, .3)))
def g_filou():
    f = mat((.86, .80, .70), .95, .6, noise=.7, scale=16); b = mat((.40, .22, .11), .95, .6, noise=.7, scale=16); z = .92
    lathe([(.36, 0), (.35, .2), (.28, .42), (.20, .62), (.16, .74)], f, 0, .10, .85); ell(0, 0, z, .23, .22, .215, f); ell(0, -.20, z - .075, .115, .15, .09, f); ell(0, -.345, z - .035, .045, .035, .034, mat(INK, .15, 0)); ell(.10, -.03, z + .06, .14, .175, .155, b)
    for k in (-1, 1): ell(k * .235, .0, z - .01, .065, .05, .17, b, (0, k * -20, 0)); ell(k * .10, -.12, .10, .075, .12, .22, f); ell(k * .10, -.23, -.02, .08, .09, .06, f)
    k0 = mat(INK, .15, 0)
    for k in (-1, 1): EX.append((ell(k * .095, -.198, z + .035, .031, .02, .036, k0), 0)); EX.append((ell(k * .095 - .01, -.218, z + .048, .009, .006, .01, mat((1, 1, 1), emit=1)), 0)); EX.append((tube(arc(k * .095, -.212, z + .03, .036, .026, 200, 340), .009, k0), 1)); tube([(k * (.06 + .06 * t), -.19, z + .105 + .02 * sin(pi * t) - k * 0) for t in (0, .5, 1)], .012, b)
    EX.append((tube(arc(-.035, -.315, z - .095, .035, .022, 200, 340), .007, k0), 0)); EX.append((tube(arc(.035, -.315, z - .095, .035, .022, 200, 340), .007, k0), 0)); EX.append((ell(0, -.30, z - .125, .04, .03, .05, mat((.90, .40, .42), .5)), 1)); tor(.19, .032, 0, .04, .70, mat((.75, .08, .07), .5), (12, 0, 0)); ell(0, -.17, .62, .045, .015, .045, mat((.9, .66, .2), .3, 0, 1))
def g_notaire():
    c = mat((.07, .07, .09), .8); body(c, .43); lapel(c, (.92, .92, .92), None, bow=(.35, .05, .10)); head(w=.215, h=.30, brow=(.20, .20, .22), sad=1, blush=.15, nose=.05, skin=(.88, .74, .66)); h = mat((.16, .16, .18), .5, noise=.3)
    for k in (-1, 1): ell(k * .175, .05, HZ + .06, .065, .15, .17, h)
    ell(.0, .10, HZ + .13, .19, .15, .15, h); tube([(k * .1, -.10 + abs(k) * .05, HZ + .275 - abs(k) * .04) for k in (-1.4, -.7, 0, .7, 1.4)], .016, h); g = mat((.80, .62, .26), .3, 0, 1); tor(.055, .008, .09, -.25, HZ, g, (90, 0, 0)); tube([(.14, -.24, HZ - .02), (.17, -.22, .88), (.13, -.26, .60)], .005, g)
    box(-.24, -.29, .34, .22, .03, .30, mat((.90, .86, .74), .9), (0, 8, 10)); [box(-.24, -.308, .42 - i * .05, .15, .005, .010, mat((.25, .22, .25)), (0, 8, 10), 0) for i in range(4)]
def g_anatole():
    c = mat((.12, .10, .17), .85); body(c, .40); lapel(c, (.92, .91, .88), bow=(.08, .08, .10)); head(w=.22, h=.29, brow=(.30, .22, .18), sad=1, blush=.35); h = mat((.30, .21, .16), .8, .5, noise=.6, scale=12)
    hair_cap(h, .238, .285, .06)
    for k, z, r in ((-1, .10, .08), (1, .10, .08), (-1, -.02, .06), (1, -.02, .06), (-1, .2, .09), (1, .2, .09), (-.4, .27, .10), (.4, .27, .10), (0, .28, .10)): ell(k * .215, -.02, HZ + z, r, r, r, h)
    tube([(-.10, -.18, HZ + .22), (.02, -.24, HZ + .17), (.09, -.235, HZ + .10)], .032, h, lambda t: 1.2 - t)
    s = mat(SK, .7)
    for k in (-1, 1): [tube([(k * .15 + j * .024, -.30, .40), (k * .15 + j * .032, -.35, .30 - .02 * (j % 2)), (k * .15 + j * .034, -.36, .22)], .014, s) for j in (-1.5, -.5, .5, 1.5)]; ell(k * .15, -.29, .42, .06, .05, .05, s)
    box(0, -.40, .16, .72, .10, .05, mat((.95, .95, .92), .3), bev=.008); [box(-.30 + i * .10, -.38, .20, .035, .09, .04, mat((.03, .03, .04), .3), bev=.005) for i in range(7) if i % 4 != 2]
def g_adelaide():
    c = mat((.12, .20, .38), .9); body(c, .40); lathe([(.36, .60), (.30, .74), (.17, .84)], mat((.20, .32, .55), .95, noise=.5), 0, -.02, .72); random.seed(2); y = mat((.98, .90, .55), .4, 0, emit=.7); [ell(-.26 + .52 * random.random(), -.27, .42 + .28 * random.random(), .009, .006, .009, y) for _ in range(16)]
    head(w=.22, h=.275, brow=WH, blush=.5, bz=.012); h = mat((.90, .91, .92), .95, .5, noise=.6)
    hair_cap(h, .25, .285, .055); [ell(.245 * cos(a), .02, HZ + .06 + .24 * sin(a), .085, .09, .085, h) for a in [rad(-15 + i * 21) for i in range(11)]]; glasses(mat((.85, .65, .25), .3, 0, 1), .072, .092)
    b = mat((.75, .54, .20), .3, 0, 1); tube([(.14, -.36, .22), (.32, -.30, .56)], .042, b); tube([(.32, -.30, .56), (.40, -.27, .72)], .055, mat((.15, .10, .08), .4)); ell(.20, -.36, .34, .055, .05, .055, mat(SK, .7))
def g_iris():
    c = mat((.88, .91, .94), .85); body(c, .39); lathe([(.12, .80), (.14, .86)], c, 0, -.02, .9); lathe([(.40, .5), (.385, .62), (.27, .74), (.14, .82)], mat((.10, .16, .34), .9), 0, .05, .6); head(w=.22, h=.27, brow=(.20, .13, .10), sad=1, blush=.4, skin=(.62, .40, .28)); h = mat((.10, .07, .07), .7, .4, noise=.4); hair_cap(h, .24, .275, .055); bun(h, HZ + .10, .13, .2)
    lathe([(.20, HZ + .22), (.215, HZ + .33), (.19, HZ + .36)], c, 0, .02, .72); r = mat((.80, .08, .10), .6); box(0, -.145, HZ + .285, .075, .02, .022, r, (8, 0, 0), .003); box(0, -.145, HZ + .285, .022, .02, .075, r, (8, 0, 0), .003)
    g = mat((.85, .65, .25), .3, 0, 1); lathe([(.05, .22), (.055, .25), (.05, .27)], g, .20, -.33); ell(.20, -.33, .33, .05, .05, .075, mat((1, .75, .35), .3, 0, emit=2.2)); tor(.055, .008, .20, -.33, .43, g, (90, 0, 0)); ell(.20, -.32, .20, .06, .05, .05, mat((.62, .40, .28), .7))
def g_celestin():
    c = mat((.14, .24, .42), .85); body(c, .42); lathe([(.14, .78), (.13, .84)], mat((.75, .14, .10), .8), 0, -.03, .9); head(w=.235, brow=(.35, .20, .10), blush=.85, nose=.05); h = mat((.42, .24, .12), .8, noise=.5); hair_cap(h, .25, .26, .06); moustache(h, .11, -.11, .022, .05)
    lathe([(.258, HZ + .13), (.262, HZ + .22), (.27, HZ + .28), (.22, HZ + .31), (.05, HZ + .32)], c, 0, .01, .98); ell(0, -.21, HZ + .135, .185, .12, .02, mat((.03, .03, .05), .25), (14, 0, 0)); tor(.262, .012, 0, .01, HZ + .16, mat((.75, .14, .10), .8)); ell(0, -.255, HZ + .22, .04, .02, .03, mat((.9, .66, .2), .3, 0, 1))
    l = mat((.40, .20, .09), .6, noise=.3); tube([(-.26, -.14, .72), (.0, -.28, .52), (.22, -.30, .36)], .022, l); box(.24, -.30, .20, .34, .12, .26, l, (0, 0, -8)); box(.24, -.365, .27, .35, .02, .14, mat((.48, .25, .12), .6), (0, 0, -8)); box(-.20, -.32, .42, .20, .012, .13, mat((.95, .90, .76), .8), (0, 14, 6), .004); ell(-.20, -.335, .42, .02, .01, .02, mat((.8, .08, .08), .5)); ell(-.27, -.29, .36, .055, .05, .055, mat(SK, .7))
def g_hector():
    c = mat((.17, .13, .12), .7); body(c, .52, dep=.62); lapel(c, (.90, .88, .84), (.60, .44, .12), .16); head(w=.275, h=.275, brow=(.24, .20, .18), blush=.7, nose=.055, bz=-.012); h = mat((.26, .22, .20), .6, noise=.3); moustache(h, .16, -.105, .034, .085)
    for k in (-1, 1): ell(k * .255, .03, HZ - .01, .05, .10, .13, h)
    k = mat((.05, .05, .06), .35); lathe([(.37, HZ + .155), (.38, HZ + .165), (.37, HZ + .18), (.24, HZ + .175), (.235, HZ + .20), (.235, HZ + .355), (.225, HZ + .37)], k, 0, .0, .95); lathe([(.242, HZ + .18), (.244, HZ + .235)], mat((.55, .10, .10), .6), 0, 0, .955)
    g = mat((.92, .68, .2), .25, 0, 1); tube([(-.17, -.325, .42), (-.05, -.36, .34), (.08, -.35, .42)], .009, g); tor(.05, .009, .10, -.255, HZ, g, (90, 0, 0)); f = mat((.30, .20, .14), .95, .6, noise=.8, scale=20)
    for q in (-1, 1): tube([(q * .16, .0, .86), (q * .26, -.17, .72), (q * .25, -.30, .40), (q * .24, -.31, .10)], .075, f)
def twin(dress, bowc, side, br):
    body(mat(dress, .9, noise=.3), .37); lathe([(.17, .75), (.15, .80), (.12, .84)], mat(WH, .8), 0, -.03, .85); ell(0, -.2, .80, .03, .02, .03, mat((.9, .66, .2), .3, 0, 1)); head(w=.215, h=.27, brow=GR, blush=.6, bz=br, sad=0 if br < 0 else 1); h = mat((.80, .81, .82), .9, .5, noise=.5, scale=14)
    hair_cap(h, .236, .275, .05); ell(side * .10, -.16, HZ + .215, .14, .07, .065, h, (0, side * 24, 0)); ell(-side * .14, -.14, HZ + .20, .10, .06, .06, h, (0, -side * 34, 0)); bun(h, HZ + .30, .085, .08)
    b = mat(bowc, .6)
    for k in (-1, 1): ell(side * .20 + k * .055, -.06, HZ + .25, .055, .025, .042, b, (0, k * 20, 0))
    ell(side * .20, -.075, HZ + .25, .022, .022, .022, b)
def g_solange(): twin((.20, .36, .30), (.16, .46, .36), 1, -.012)
def g_blanche(): twin((.52, .30, .44), (.80, .30, .50), -1, .014); lathe(spline([(.36, -.01), (.37, .0), (.24, .03), (.225, .10), (.21, .17), (.10, .20)]), mat((.86, .74, .50), .9, noise=.5), .0, .02, .95, (-8, 6, 0), z=HZ + .21); tor(.232, .022, .01, .02, HZ + .255, mat((.80, .30, .50), .6), (-8, 6, 0))
def g_victor():
    c = mat((.45, .06, .10), .8, .6); body(c, .44); r = mat(WH, .8); [ell(.19 * cos(a), -.05 + .17 * sin(a), .81 + .012 * (i % 2), .05, .05, .045, r) for i, a in enumerate([tau * j / 16 for j in range(16)])]; head(w=.225, h=.29, brow=(.12, .08, .07), blush=.3, bz=.016); h = mat((.14, .09, .08), .5, .4, noise=.3); hair_cap(h, .245, .285, .06)
    tube([(.13, -.15, HZ + .20), (0, -.20, HZ + .29), (-.13, -.16, HZ + .24), (-.2, -.08, HZ + .12)], .06, h, lambda t: .6 + sin(pi * t) * .8); moustache(h, .085, -.115, .014, .03); ell(0, -.215, HZ - .235, .022, .018, .04, h)
    g = mat((.92, .68, .2), .3, 0, 1); [ell(k * .30, -.10, .70, .075, .06, .03, g, (0, k * 25, 0)) for k in (-1, 1)]; m = mat((.95, .93, .87), .5); ell(.28, -.36, .38, .10, .05, .13, m, (0, 14, 0)); k = mat(INK, .5)
    [ell(.28 + q * .042, -.408, .40 + q * -.01, .018, .012, .012, k) for q in (-1, 1)]; tube(arc(.29, -.408, .335, .035, .022, 200, 340), .007, k)
def g_rose():
    body(mat((.36, .44, .22), .9, noise=.3), .43); head(skin=(.80, .52, .38), w=.245, h=.265, brow=(.40, .26, .16), blush=.95, nose=.05); h = mat((.50, .32, .18), .85, .5, noise=.6, scale=12); hair_cap(h, .258, .26, .05); [tube([(k * .22, .0, HZ - .05), (k * .27, -.06, .90), (k * .24, -.17, .74)], .05, h, lambda t: 1 - .35 * t) for k in (-1, 1)]
    s = mat((.85, .70, .40), .95, noise=.7, scale=20); lathe([(.44, HZ + .12), (.45, HZ + .135), (.30, HZ + .17), (.235, HZ + .20), (.21, HZ + .33), (.10, HZ + .37)], s, 0, .02, .92, (-6, 0, 0)); tor(.24, .02, 0, .0, HZ + .215, mat((.75, .20, .16), .7), (-6, 0, 0))
    a = mat((.28, .34, .44), .9); box(0, -.27, .34, .40, .06, .44, a, (-4, 0, 0), .03); [tube([(k * .17, -.27, .54), (k * .15, -.18, .77)], .024, a) for k in (-1, 1)]
    for x, c in ((-.10, (.90, .16, .18)), (.03, (.96, .74, .16)), (.14, (.92, .42, .52))): tube([(x * .5, -.33, .30), (x, -.35, .56)], .010, mat((.25, .48, .16))); ell(x, -.35, .60, .042, .04, .058, mat(c, .6)); ell(x * .8 + .02, -.345, .45, .016, .01, .07, mat((.28, .52, .18)), (0, 25, 0))
    ell(.02, -.35, .30, .075, .06, .06, mat((.80, .52, .38), .7))
def mini(x, y, s, coat, hat, brow, skin=SK, beard=None):
    z = .30 + s * .62; m = mat(coat, .85); lathe([(.24 * s, -.1), (.24 * s, z - s * .42), (.17 * s, z - s * .30), (.06 * s, z - s * .22)], m, x, y + .04, .7); n = len(EX)
    head(skin, brow=brow, x=x, s=s * .72, z=z, blush=.8)
    for o in [o for o in bpy.context.collection.objects if o.type in ("MESH", "CURVE") and not o.get("k")]:
        if o.get("mv") is None and o.name not in SEEN: o.location.y += y; SEEN.add(o.name)
    if hat: lathe([(.185 * s, z + .09 * s), (.19 * s, z + .15 * s), (.21 * s, z + .20 * s), (.06 * s, z + .225 * s)], m, x, y, .98); ell(x, y - .15 * s, z + .09 * s, .13 * s, .08 * s, .014 * s, mat((.03, .03, .05), .3), (14, 0, 0))
    else: ell(x, y + .04, z + .05 * s, .19 * s, .18 * s, .19 * s, mat(brow, .9, noise=.5))
SEEN = set()
def g_fanfare():
    SEEN.clear(); R = (.62, .13, .11)
    for a in ((-.40, .35, .80, R, 0, (.25, .15, .1)), (.38, .35, .86, R, 0, (.7, .7, .7)), (0, .30, 1.02, R, 0, (.12, .09, .08)), (-.22, -.05, .70, R, 1, (.5, .3, .15)), (.26, -.05, .66, R, 0, (.8, .6, .25))):
        for o in bpy.context.collection.objects: SEEN.add(o.name)
        mini(*a)
    g = mat((.95, .70, .22), .22, 0, 1); lathe([(.03, 0), (.05, .14), (.10, .24), (.21, .33), (.225, .34), (.20, .33), (.05, .2)], g, .43, .02, 1, (18, 14, 0), z=1.12); tor(.11, .04, .42, -.02, .98, g, (90, 0, 0)); tor(.07, .03, .40, -.05, .82, g, (90, 0, 0))
    d = lathe([(.17, -.08), (.17, .08)], mat((.90, .88, .80), .6), -.22, -.28, 1, (62, 0, 0), z=.34); tor(.172, .014, -.22, -.315, .405, mat((.7, .1, .1), .5), (62, 0, 0)); lathe([(.012, 0), (.02, .2), (.07, .28), (.075, .285)], g, .26, -.22, 1, (100, 0, 0), z=.55); tube([(-.44, .05, .62), (-.40, .04, .74), (-.36, .05, .62), (-.44, .05, .62)], .008, mat((.85, .87, .9), .2, 0, 1))
def g_comptable():
    c = mat((.30, .31, .34), .85); body(c, .38, dep=.5); lapel(c, (.90, .92, .92), (.12, .13, .16)); head(w=.205, h=.30, skin=(.80, .78, .76), brow=(.22, .22, .25), blush=.12, nose=.042, bz=.012); h = mat((.13, .13, .15), .35, 0, noise=.15); hair_cap(h, .216, .28, .07); ell(0, -.05, HZ + .245, .16, .13, .06, h)
    k = mat((.04, .04, .05), .3); glasses(k, .058, .085); lathe([(.29, HZ + .18), (.30, HZ + .19), (.235, HZ + .20), (.232, HZ + .235), (.235, HZ + .27), (.20, HZ + .37), (.10, HZ + .405)], mat((.12, .12, .14), .7), 0, .02, .95)
    box(.10, -.33, .33, .42, .05, .32, mat((.14, .28, .24), .6), (-12, 0, 4)); box(.10, -.362, .34, .37, .02, .27, mat((.93, .91, .84), .9), (-12, 0, 4), .004); [box(.10, -.38 + i * .009, .43 - i * .045, .30, .004, .008, mat((.3, .35, .45)), (-12, 0, 4), 0) for i in range(5)]; [ell(k2 * .13 + .10, -.36, .19, .05, .045, .05, mat((.80, .78, .76), .7)) for k2 in (-1.5, 1.5)]; tube([(.30, -.38, .22), (.24, -.42, .36)], .010, mat((.7, .1, .1), .4))
def g_camille():
    body(mat((.62, .46, .30), .95, noise=.4), .39); s = mat((.80, .30, .18), .95, .6, noise=.7, scale=18); lathe([(.19, .72), (.215, .77), (.20, .84), (.15, .89)], s, 0, -.02, .92); tube([(.08, -.20, .80), (.12, -.275, .62), (.10, -.28, .38)], .055, s); head(w=.225, h=.28, brow=(.34, .20, .12), blush=.7, bz=.006); h = mat((.40, .23, .13), .8, .6, noise=.6, scale=10); hair_cap(h, .245, .285, .06)
    [ell(.232 * cos(a), .01 - .05 * sin(a), HZ + .07 + .215 * sin(a), .075, .085, .07, h) for a in [rad(-22 + i * 22.4) for i in range(11)]]; tube([(.14, -.15, HZ + .22), (.03, -.215, HZ + .21), (-.09, -.21, HZ + .15), (-.17, -.15, HZ + .08)], .045, h, lambda t: 1.1 - .5 * t)
def g_p1():
    body(mat((.30, .27, .22), .9, noise=.4), .43); lathe([(.14, .77), (.12, .83)], mat((.80, .78, .70), .8), 0, -.03, .9); head(w=.24, brow=(.5, .48, .45), blush=.7, nose=.058, sad=1); moustache(mat((.60, .58, .54), .9, noise=.5), .12, -.115, .034, -.03); c = mat((.34, .32, .28), .95, noise=.5, scale=20); ell(0, .0, HZ + .19, .28, .27, .10, c, (-6, 0, 0)); ell(0, -.24, HZ + .15, .16, .10, .022, c, (12, 0, 0)); hair_cap(mat((.60, .58, .54), .9), .248, .24, .06)
def g_p2():
    body(mat((.28, .34, .46), .9, noise=.3), .40); head(w=.23, h=.265, brow=(.50, .30, .18), blush=.8, bz=-.008); h = mat((.55, .30, .16), .85, .5, noise=.5); hair_cap(h, .245, .27, .045); [ell(.24 * cos(a), .0, HZ + .02 + .23 * sin(a), .075, .08, .075, h) for a in [rad(-30 + i * 24) for i in range(11)]]; lathe([(.34, .62), (.28, .75), (.16, .85)], mat((.70, .56, .36), .95, noise=.6), 0, -.02, .75); a = mat((.90, .88, .82), .9); box(0, -.265, .30, .36, .05, .44, a, (-4, 0, 0), .03)
def g_p3():
    c = mat((.11, .13, .20), .8); body(c, .42); lapel(c, (.90, .90, .88), (.12, .12, .16)); head(w=.235, brow=WH, blush=.6, nose=.05); w = mat(WH, .9, noise=.5); moustache(w, .125, -.11, .026, .055); hair_cap(w, .25, .24, .06); lathe([(.255, HZ + .13), (.26, HZ + .27), (.24, HZ + .29), (.05, HZ + .30)], c, 0, .01, .98); ell(0, -.21, HZ + .135, .185, .12, .02, mat((.03, .03, .05), .25), (14, 0, 0)); g = mat((.95, .72, .22), .25, 0, 1); [tor(.260, .009, 0, .01, HZ + z, g) for z in (.16, .20)]
    tube([(-.08, -.23, .78), (-.03, -.28, .58), (.06, -.28, .60), (.10, -.24, .78)], .007, g); tube([(-.02, -.30, .55), (.05, -.30, .555)], .022, g)
def g_p4():
    body(mat((.55, .10, .16), .7, .6), .35); sk = (.80, .54, .40); lathe([(.24, .70), (.16, .78), (.10, .83)], mat(sk, .6), 0, -.02, .8); head(skin=sk, w=.215, h=.275, brow=(.10, .07, .07), blush=.6, bz=.012); h = mat((.09, .06, .07), .4, .4, noise=.2); hair_cap(h, .232, .28, .05); bun(h, HZ + .05, .12, .22); [ell(k * .11, -.14, HZ + .21, .135, .07, .06, h, (0, k * 26, 0)) for k in (-1, 1)]; ell(-.20, -.10, HZ + .15, .06, .045, .06, mat((.90, .14, .16), .6)); ell(-.20, -.14, HZ + .15, .03, .03, .03, mat((.70, .06, .10), .6)); g = mat((.95, .72, .22), .25, 0, 1); [tor(.034, .007, k * .225, -.03, HZ - .12, g, (90, 0, 30)) for k in (-1, 1)]
def g_odile():
    body(mat((.86, .82, .74), .9), .46, dep=.6); head(skin=(.92, .66, .54), w=.255, h=.265, brow=(.42, .22, .12), blush=1, nose=.046); h = mat((.58, .28, .13), .8, .5, noise=.5); hair_cap(h, .268, .265, .05); s = mat((.26, .46, .52), .9); lathe([(.262, HZ + .10), (.275, HZ + .18), (.25, HZ + .27), (.12, HZ + .33)], s, 0, .02, .98, (-8, 0, 0)); ell(.05, -.23, HZ + .23, .05, .03, .04, s); [ell(.05 + k * .06, -.23, HZ + .27, .055, .02, .035, s, (0, -k * 35, 0)) for k in (-1, 1)]
    a = mat((.26, .46, .52), .9); box(0, -.31, .34, .42, .05, .46, a, (-4, 0, 0), .03); b = mat((.80, .50, .20), .7, 0, c2=(.66, .34, .11), scale=9); [tube([(-.34 + i * .06, -.40, .22 + i * .05), (.10 + i * .06, -.40, .42 + i * .05)], .045, b) for i in range(3)]; ell(-.22, -.40, .32, .07, .06, .06, mat((.92, .66, .54), .7))
def g_basile():
    body(mat((.88, .66, .18), .9, noise=.4), .31); head(skin=(.60, .38, .26), w=.235, h=.265, brow=(.07, .05, .05), blush=.4, eye=.092, nose=.038, bz=.01); h = mat((.06, .045, .045), .8, .5, noise=1, scale=26); [ell(.20 * cos(a) * sin(b), .06 - .13 * cos(b) * .6, HZ + .13 + .19 * sin(a), .085, .085, .08, h) for a in [rad(8 + i * 20.5) for i in range(9)] for b in (1.57, .8)]
    r = mat((.75, .16, .12), .35, 0, .3); lathe([(.10, -.05), (.10, .05)], r, .0, -.33, 1, (90, 0, 0), z=.42); lathe([(.085, 0), (.085, .008)], mat((.95, .94, .88), .5), 0, -.385, 1, (90, 0, 0), z=.42); [ell(k * .06, -.33, .54, .04, .03, .03, mat((.9, .7, .25), .25, 0, 1), (0, k * 35, 0)) for k in (-1, 1)]; k = mat(INK, .4); tube([(0, -.397, .42), (0, -.397, .48)], .006, k); tube([(0, -.397, .42), (.04, -.397, .44)], .006, k); [ell(k2 * .11, -.33, .40, .05, .045, .05, mat((.60, .38, .26), .7)) for k2 in (-1, 1)]

NAMES = [k[2:] for k in list(globals()) if k.startswith("g_")]
for n in NAMES[I0::STEP]:
    if len(A) > 3 and n not in A[3:]: continue
    reset(n in ("odile", "basile")); globals()["g_" + n]()
    for e in (0, 1):
        for o, k in EX: o.hide_render = k != e
        bpy.context.scene.render.filepath = f"{OUT}/{n}_{e}.png"; bpy.ops.render.render(write_still=True)
print("OK", NAMES)
