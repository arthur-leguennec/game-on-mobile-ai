"""Colosse - petits objets nets : grimpeur, prises, village, betes, decors, montagnes.
Usage : blender -b -t 1 -P art/props.py -- <dossier> <nom> [<nom> ...]     (art/runprops.sh lance tout)
Reprend l'outillage de art/giant.py (volumes, matieres). Chaque sprite est cale sur son origine (0,0).
"""
import sys, os, math
_o = sys.argv
NAMES = _o[_o.index("--") + 2:]
_dir = _o[_o.index("--") + 1]
sys.argv = _o[:_o.index("--") + 1] + [_dir, "0"]
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(HERE + "/giant.py").read().split("# ------------------------------------------------------------------ les cinq corps")[0])

F = mat_flat
MATS = [mat_moss, mat_lava, mat_ice, mat_bronze, mat_night]
LX = [((1, .88, .66), 3.1, (.46, .56, .74), .48, (.9, .95, 1), 1.5)]


def P(kind, c, r, m, rot=(0, 0, 0), smooth=True, **k):
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=c, rotation=[math.radians(a) for a in rot], **k)
    o = bpy.context.object
    o.scale = r
    add([o], m, smooth)
    return o


def S(c, r, m):
    return P("uv_sphere", c, (r, r, r) if isinstance(r, (int, float)) else r, m, segments=28, ring_count=18)


def B(c, r, m, rot=0, bev=.12):
    o = box(c, r, rot, bev); add(o, m, False); return o[0]


def T(pts, rs, m, n=8, flat=1, v=.03):
    """tige souple (courbe) ; aplatie si flat < 1"""
    if flat == 1:
        cu = bpy.data.curves.new("t", "CURVE"); cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", 1, 4, True
        sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1); sp.use_endpoint_u, sp.order_u, sp.resolution_u = True, 3, 8
        for q, c, r in zip(sp.points, pts, rs): q.co = (*c, 1); q.radius = r
        o = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(o)
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.convert(target="MESH"); o = bpy.context.object; add([o], m); return o
    n = max(n, 14); o = []
    for i in range(len(pts) - 1):
        o += cap(pts[i], pts[i + 1], rs[i], rs[i + 1], n, flat)
    o = fuse(o, v, 2); add([o], m); return o


def rocky(c, r, m, amp=.18, f=1.5, seed=0, v=.05):
    o = fuse(ell(c, r), v, 1)
    off = Vector((seed * 3.1, seed * 1.7, seed))

    def g(p, n):
        d, _ = noise.voronoi(p * f + off)
        return p + n * amp * (min((d[1] - d[0]) * 2.4, 1) - .6 + .7 * noise.fractal(p * f * 1.6 + off, .9, 2, 3))
    sculpt(o, g); add([o], m); return o


def smallmat(k):
    """matiere du geant k, a l'echelle d'un objet d'un metre : couleur claire pour rester lisible"""
    m = Mat("sm%d" % k)
    up = m.up()
    a, b, t = [((.42, .34, .24), (.74, .64, .47), (.30, .42, .09)), ((.12, .09, .12), (.34, .27, .31), (.55, .47, .46)), ((.38, .58, .74), (.86, .94, 1), (1, 1, 1)),
               ((.46, .25, .08), (.92, .62, .26), (.30, .58, .48)), ((.17, .13, .38), (.44, .34, .72), (.86, .62, .80))][k]
    c = m.ramp(m.noise(2.2), (.34, a), (.68, b))
    c = m.mix(.6, c, m.ramp(m.point, (.42, .35), (.56, 1.4)), "MULTIPLY")
    f = m.ramp(m.math("ADD", up, m.math("MULTIPLY", m.math("SUBTRACT", m.noise(3), .5), 1.2)), (.55, 0.0), (.72, 1.0))
    m.color(m.mix(f, c, t))
    if k == 3: m.b.inputs["Metallic"].default_value = .3; m.b.inputs["Roughness"].default_value = .4
    m.bump(m.noise(6, 5), .4, .1)
    return m.m


# ------------------------------------------------------------------ grimpeur, 5 tenues
SKIN, HAIR = (.62, .33, .20), (.045, .022, .02)
COAT = [(.80, .70, .50), (.10, .36, .40), (.70, .15, .09), (.92, .52, .10), (.90, .88, .80)]
PANT = [(.18, .14, .12), (.16, .13, .16), (.10, .11, .19), (.16, .08, .16), (.18, .20, .42)]
BOOT = [(.17, .09, .05), (.26, .12, .05), (.34, .15, .05), (.10, .10, .14), (.86, .56, .16)]
TRIM = [(.30, .24, .17), (.85, .72, .45), (.95, .80, .45), (.98, .92, .75), (1, .72, .24)]


def cT(t):
    c, tr = F("coat", COAT[t]), F("trim", TRIM[t], .5)
    o = fuse(ell((0, 0, .04), (.195, .16, .12)) + ell((.01, 0, .20), (.185, .16, .20)) + ell((.0, 0, .40), (.145, .14, .12)), .025, 5); add([o], c)
    P("torus", (0, 0, .06), (1, .9, 1), F("belt", BOOT[t]), (0, 4, 0), major_radius=.178, minor_radius=.03)
    P("torus", (0, 0, .47), (1, 1, 1), tr, major_radius=.105, minor_radius=.05)
    if t >= 1:
        k = [0, .8, 1, 1.1, 1.15][t]
        b = F("bag", [(0, 0, 0), (.40, .22, .10), (.16, .26, .15), (.12, .24, .34), (.72, .46, .16)][t])
        B((-.20 - .05 * k, 0, .27), (.10 * k, .14, .17 * k), b, 4, .5)
        P("cylinder", (-.2 - .05 * k, 0, .27 + .21 * k), (.07, .07, .17), tr, (90, 0, 0), vertices=24, radius=1, depth=2)
    if t >= 2:
        T([(.12, -.13, .43), (.0, -.17, .26), (-.12, -.14, .08)], [.025, .025, .025], tr)
    if t >= 3:
        S((.02, -.17, .22), .045, F("gem", TRIM[t], .2, 1.5))


def cH(t):
    sk, ha, tr, c = F("skin", SKIN, .6), F("hair", HAIR, .6), F("trim", TRIM[t], .5), F("coat", COAT[t])
    S((.02, 0, .23), (.225, .21, .225), sk)
    S((.235, 0, .20), (.035, .035, .03), sk)
    S((.155, -.135, .23), (.022, .015, .038), F("oeil", (.02, .012, .02), .2))
    S((.160, -.151, .245), (.007, .007, .010), F("refl", (1, 1, 1), .2, 2))
    S((.13, -.165, .165), (.035, .012, .022), F("joue", (.80, .30, .20)))
    S((-.02, .01, .27), (.245, .235, .225), ha)
    for x, z, r in ((-.2, .15, .1), (-.16, .06, .085), (.10, .40, .085), (.18, .36, .05)):
        S((x, -.05, z), r, ha)
    if t == 0:
        P("torus", (.0, 0, .33), (1, 1, 1), F("band", (.72, .22, .12)), (0, -10, 0), major_radius=.232, minor_radius=.028)
    if t in (1, 2):
        P("uv_sphere", (-.02, 0, .33), (.262, .25, .20), c, segments=28, ring_count=18)
        P("torus", (.0, 0, .32), (1, .96, 1), tr, (0, -8, 0), major_radius=.245, minor_radius=.042)
        if t == 2: S((-.05, 0, .55), .07, tr)
    if t >= 3:
        o = fuse(ell((-.10, 0, .27), (.25, .255, .27)) + ell((-.27, 0, .36), (.12, .1, .09)) + ell((-.40, 0, .30), (.06, .05, .05)), .025, 3); add([o], c)
        P("torus", (.045, 0, .26), (1, 1, 1), tr, (0, 80, 0), major_radius=.215, minor_radius=.034)
    if t == 4:
        for a in (-.20, -.04): T([(a, -.05, .48), (a - .05, -.08, .62), (a + .03, -.08, .74)], [.03, .024, .008], F("or", TRIM[4], .3, 1))


def cA(t):
    c, g = F("coat", COAT[t]), F("glove", BOOT[t] if t else SKIN, .7)
    T([(0, 0, 0), (.22, 0, -.02), (.42, 0, 0)], [.075, .066, .056], c, 6, 1, .02)
    S((.50, 0, 0), (.075, .06, .068), g)
    S((.50, -.03, .06), (.028, .028, .035), g)
    if t: P("torus", (.415, 0, 0), (1, 1, 1), F("trim", TRIM[t]), (0, 90, 0), major_radius=.058, minor_radius=.022)


def cL(t):
    T([(0, 0, 0), (.02, 0, -.26), (0, 0, -.46)], [.095, .08, .062], F("pant", PANT[t]), 6, 1, .02)
    b = F("boot", BOOT[t], .5)
    S((.0, 0, -.50), (.082, .08, .10), b); S((.06, 0, -.565), (.125, .08, .055), b)
    if t: P("torus", (0, 0, -.43), (1, 1, 1), F("trim", TRIM[t]), major_radius=.072, minor_radius=.025)


def hook(t):
    c = [(.34, .22, .12), (.42, .44, .48), (.80, .45, .16), (.95, .72, .24), (.75, .90, 1)][t]
    m = F("met", c, .35, .8 if t == 4 else .1)
    T([(-.3, 0, 0), (.12, 0, 0)], [.045, .045], m, 6, 1, .02)
    n = 2 if t < 2 else 3
    for a in ((-1, 1) if n == 2 else (-1, 0, 1)):
        T([(.12, 0, 0), (.22, 0, .15 * a), (.10, 0, .30 * a), (-.04, 0, .30 * a)] if a else [(.12, 0, 0), (.4, 0, 0)], [.045, .045, .038, .008] if a else [.045, .008], m, 6, 1, .02)
    P("torus", (-.36, 0, 0), (1, 1, 1), m, (90, 0, 0), major_radius=.075, minor_radius=.028)
    if t >= 3: S((.12, -.05, 0), .06, F("gem", [(1, .3, .1), (.5, .8, 1)][t - 3], .2, 2))


# ------------------------------------------------------------------ prises
def h(k):
    m = smallmat(k)
    if k == 3:
        T([(-.42, -.1, -.02), (-.30, -.4, .10), (.30, -.4, .10), (.42, -.1, -.02)], [.13, .13, .13, .13], m)
        for x in (-.42, .42): P("cylinder", (x, 0, -.02), (.22, .22, .12), m, (90, 0, 0), vertices=24, radius=1, depth=1)
    elif k == 2:
        rocky((0, 0, 0), (.52, .4, .34), m, .10, 1.8, 3)
        for x, a in ((-.3, 118), (.02, 92), (.32, 66)): add(cone((x, -.1, .1), (x + math.cos(math.radians(a)) * .42, -.2, .1 + math.sin(math.radians(a)) * .42), .13, .05), mat_crystal(), False)
    else:
        rocky((-.05, 0, 0), (.55, .42, .36), m, .14, 1.7, k); rocky((.28, -.12, .06), (.27, .3, .25), m, .1, 2, k + 5)


def hc(k):
    m = smallmat(0)
    for x, z, r, s in ((-.27, .02, .26, 1), (.05, .1, .25, 2), (.33, .0, .24, 3), (.06, -.17, .2, 4)): rocky((x, 0, z), (r, r, r * .82), F("fri", (.62, .50, .38)), .07, 3, s)


def ledge(k):
    m = smallmat(k)
    o = fuse(ell((0, 0, -.28), (1.65, .9, .42)) + ell((-.9, 0, -.42), (.7, .7, .45)) + ell((.7, 0, -.5), (.75, .7, .5)), .06, 1)
    off = Vector((k * 5, 1, 2))

    def g(p, n):
        d, _ = noise.voronoi(p * 1.4 + off)
        q = p + n * (.16 * (min((d[1] - d[0]) * 2.4, 1) - .5) + .12 * noise.fractal(p * 2 + off, .9, 2, 3))
        if q.z > .0: q.z = q.z * .15
        return q
    if k != 3:
        sculpt(o, g); add([o], m)
    else:
        bpy.data.objects.remove(o)
        B((0, 0, -.14), (1.65, .7, .14), m, 0, .3); B((0, .1, -.5), (.9, .5, .26), m, 0, .4)
        for x in (-1.3, -.45, .45, 1.3): S((x, -.72, -.14), .08, m)
    if k == 0:
        for i in range(70):
            x = rng.uniform(-1.5, 1.5); y = rng.uniform(-.7, .2)
            add(cone((x, y, -.02), (x + rng.uniform(-.09, .09), y, rng.uniform(.1, .26)), .035, 0, 4), F("herbe", (rng.uniform(.2, .4), rng.uniform(.4, .58), .07)), False)


def shroom(k):
    T([(0, 0, -.7), (.03, 0, -.3), (0, 0, .02)], [.24, .2, .26], F("pied", (.90, .80, .62)))
    o = fuse(ell((0, 0, .1), (.95, .8, .5)), .04, 2)
    sculpt(o, lambda p, n: Vector((p.x, p.y, max(p.z, .02 + .1 * (1 - (p.x ** 2 + p.y ** 2) / .9)))))
    add([o], F("chapeau", (.86, .20, .12), .45))
    for x, y, r in ((-.5, -.42, .12), (-.1, -.6, .16), (.35, -.5, .13), (.66, -.25, .1), (.1, -.3, .1), (-.75, -.15, .08)):
        z = .1 + .5 * math.sqrt(max(0, 1 - (x / .95) ** 2 - (y / .8) ** 2)); S((x, y, z), (r, r, r * .5), F("pt", (1, .92, .78)))


def ring(k):
    m = F("liane", (.80, .58, .24), .7)
    P("torus", (0, 0, 0), (1, 1, 1), m, (90, 0, 0), major_radius=.36, minor_radius=.085)
    for a in range(0, 360, 30): P("torus", (math.cos(math.radians(a)) * .36, 0, math.sin(math.radians(a)) * .36), (1, 1, 1), F("l2", (.62, .16, .10)) if a % 60 else m, (90, 90 - a, 0) if 0 else (0, -a + 90, 0), major_radius=.095, minor_radius=.025)


def gear(k):
    m, d = mat_bronze(0), mat_bronze(1)
    s = smallmat(3)
    o = fuse(disc((0, 0, 0), 1.75, .5, 64, 14), .05, 0); add([o], s)
    add(disc((0, -.22, 0), 1.35, .2, 48), F("creux", (.10, .055, .03)))
    for a in range(0, 360, 60):
        c = math.radians(a); T([(0, -.3, 0), (math.cos(c) * 1.45, -.3, math.sin(c) * 1.45)], [.14, .14], s, 6, 1, .05)
    add(disc((0, -.4, 0), .42, .3, 32), s); S((0, -.56, 0), .16, F("axe", (.25, .62, .54), .3))


def bell(k):
    s = smallmat(3)
    o = fuse(chain([(0, 0, .38), (0, 0, .1), (0, 0, -.4), (0, 0, -.55)], [.2, .42, .5, .66], 6), .04, 2)
    sculpt(o, lambda p, n: Vector((p.x, p.y, max(p.z, -.72)))); add([o], s)
    P("torus", (0, 0, -.66), (1, 1, 1), s, major_radius=.68, minor_radius=.07); P("torus", (0, 0, .62), (1, 1, 1), s, (90, 0, 0), major_radius=.16, minor_radius=.055)
    S((0, 0, -.84), .17, F("bat", (.2, .11, .05)))
    P("torus", (0, 0, .02), (1, 1, 1), F("ruban", (.25, .62, .54)), major_radius=.46, minor_radius=.05)


def star(k):
    pts = []
    m = F("etoile", (.92, .90, 1), .3, .55)
    o = []
    for i in range(5):
        a = math.radians(90 + i * 72); o += cap((0, 0, 0), (math.cos(a) * .52, 0, math.sin(a) * .52), .26, .07, 7, .8)
    add([fuse(o, .03, 3)], m)


def rib(k):
    m = F("ruban", (.95, .95, .95), .8)
    T([(-.02, -.5, .06), (-.10, -.55, -.22), (-.03, -.5, -.44), (-.12, -.5, -.66)], [.09, .1, .09, .05], m, 6, .4)
    T([(.02, -.5, .06), (.14, -.55, -.16), (.12, -.5, -.36), (.21, -.5, -.52)], [.09, .1, .08, .05], m, 6, .4)
    T([(-.30, -.42, .10), (0, -.52, .04), (.30, -.42, .10)], [.09, .11, .09], m, 6, .6); S((0, -.56, .05), .12, m)


# ------------------------------------------------------------------ peines
def w(k):
    if k == 0:                                          # harpon de chasseur, fiche dans la mousse
        ru, wo = F("rouille", (.36, .13, .06), .8), F("bois", (.30, .17, .08))
        T([(0, 0, -.3), (0, 0, 1.6)], [.14, .11], ru); T([(0, 0, 1.5), (0, 0, 5)], [.15, .17], wo)
        P("torus", (0, 0, 1.6), (1, 1, 1.3), ru, major_radius=.17, minor_radius=.08); P("torus", (0, 0, 5.1), (1, 1, 1), ru, (90, 0, 0), major_radius=.26, minor_radius=.08)
        for z in (2.2, 2.45, 2.7): P("torus", (0, 0, z), (1, 1, 1), F("corde", (.75, .6, .4)), major_radius=.17, minor_radius=.07)
        T([(.2, -.1, 5), (.7, -.2, 4.2), (.5, -.2, 3.2), (.75, -.2, 2.6)], [.05, .05, .05, .05], F("corde", (.75, .6, .4)))
    if k == 1:                                          # bouche de braise
        for i in range(11):
            a = i / 11 * math.tau; rocky((math.cos(a) * 1.25, 0, math.sin(a) * 1.1), (.52, .5, .46), smallmat(1), .12, 1.8, i)
        S((0, .3, 0), (1.1, .5, .95), F("braise", (1, .22, .03), .5, 2.4)); S((0, -.05, -.1), (.6, .4, .5), F("coeur", (1, .72, .25), .5, 3))
    if k == 2:                                          # coeur de gel
        S((0, .2, 0), (.95, .6, .9), F("coeur", (.90, .25, .35), .4, .7))
        for i in range(13):
            a = i / 13 * math.tau + .2; r = .35 + .55 * (i % 2); l = .9 + .5 * ((i * 7) % 5) / 5
            add(cone((math.cos(a) * r * .8, -.3, math.sin(a) * r * .8), (math.cos(a) * (r + l), -.9, math.sin(a) * (r + l)), .36, .04), mat_crystal(), False)
    if k == 3:                                          # chaine et cadenas
        ir = F("fer", (.13, .13, .16), .45)
        for i in range(-3, 4):
            P("torus", (i * .62, -.1 * (i % 2), abs(i) * .22), (1, .62, 1) if 0 else (1.25, .8, 1), ir, (90 if i % 2 else 20, 0, 0), major_radius=.30, minor_radius=.1)
        B((0, -.5, -.55), (.72, .28, .6), F("cadenas", (.80, .50, .16), .35), 0, .3); P("torus", (0, -.5, .1), (1, 1, 1.2), ir, (90, 0, 0), major_radius=.42, minor_radius=.11)
        S((0, -.82, -.45), .16, F("trou", (.03, .02, .02))); B((0, -.8, -.72), (.06, .05, .2), F("trou", (.03, .02, .02)))
    if k == 4:                                          # fleur d'ecoute, fermee
        for i in range(9):
            a = i / 9 * math.tau; T([(0, .1, -.9), (math.cos(a) * .62, -.3 * abs(math.sin(a)), -.1), (math.cos(a) * .16, -.1, 1.05)], [.1, .33, .05], F("petale", (.55 + .1 * (i % 2), .30, .72), .5, .15), 8, .7)
        S((0, 0, 1.05), .16, F("pistil", (1, .75, .4), .3, 3)); T([(0, 0, -1.4), (0, 0, -.8)], [.16, .2], F("tige", (.16, .30, .30)))


def flo(k):                                             # fleur ouverte, la ou la peine est guerie
    cols = [((1, .42, .30), (1, .86, .4)), ((1, .80, .50), (1, .4, .2)), ((1, .55, .62), (1, .95, .8)), ((.35, .85, .75), (1, .8, .35)), ((.95, .70, 1), (1, .85, .5))][k]
    for q, (n, r, s, y) in enumerate(((8, 1.35, .55, 0), (8, .85, .42, -.25))):
        for i in range(n):
            a = (i + q * .5) / n * math.tau
            T([(0, y, 0), (math.cos(a) * r * .6, y - .15, math.sin(a) * r * .6), (math.cos(a) * r * 1.05, y + .05, math.sin(a) * r * 1.05)], [.14, s * .62, .12], F("pet", tuple(c * (1 - .12 * q) for c in cols[0]), .6, .12), 7, .35, .04)
    S((0, -.4, 0), (.36, .25, .36), F("coeur", cols[1], .5, .8))


# ------------------------------------------------------------------ betes et objets
def bird(k):
    w_, b_ = F("plume", (.93, .90, .84)), F("noir", (.10, .10, .14))
    o = fuse(chain([(-1.3, 0, .05), (-.6, 0, 0), (.4, 0, .0), (.95, 0, .28), (1.35, 0, .62), (1.62, 0, .66)], [.08, .36, .42, .2, .15, .16], 7), .03, 3); add([o], w_)
    T([(-1.0, 0, .02), (-1.75, 0, .0)], [.2, .05], b_, 6, .6); T([(1.7, 0, .66), (2.05, 0, .60)], [.09, .02], F("bec", (.95, .52, .12)))
    S((1.62, -.13, .72), .035, b_); P("torus", (.95, 0, .22), (1, 1, 1), F("col", (.85, .22, .14)), (0, 40, 0), major_radius=.2, minor_radius=.05)


def wing(k):
    w_, b_ = F("plume", (.86, .82, .76)), F("noir", (.14, .13, .18))
    for i in range(9):
        t = i / 8; T([(-.35 + t * .5, -.1 * i * .1, 0), (-1.0 + t * .75, 0, 1.0 + 1.2 * t)], [.16, .06], b_ if t > .6 else w_, 8, .3)
    T([(-.4, -.05, 0), (.25, -.05, .5), (.1, -.05, 1.5)], [.2, .18, .08], w_, 8, .4)


def goat(k):
    w_, d = F("poil", (.92, .88, .80)), F("corne", (.25, .18, .13))
    o = fuse(ell((0, 0, .55), (.42, .24, .26)) + cap((.3, 0, .62), (.48, 0, .92), .15, .12, 4) + ell((.56, 0, .95), (.17, .12, .12)) + ell((-.42, 0, .68), (.1, .07, .1)), .025, 2); add([o], w_)
    for x in (-.28, -.14, .18, .30): T([(x, -.08, .4), (x + .02, -.08, .03)], [.075, .05], w_ if x in (-.28, .3) else F("p2", (.74, .68, .60)), 5, 1, .02)
    T([(.50, -.05, 1.04), (.42, -.06, 1.24), (.28, -.06, 1.26)], [.045, .035, .01], d); S((.62, -.1, .98), .024, d); T([(.62, 0, .84), (.6, 0, .70)], [.04, .01], w_)
    P("torus", (.4, 0, .80), (1, 1, 1), F("col", (.85, .22, .14)), (0, 35, 0), major_radius=.145, minor_radius=.03); S((.48, -.12, .70), .05, F("or", (1, .7, .2), .3))


def ballo(k):
    cols = [(.84, .22, .12), (.96, .86, .66)]
    for i in range(12):
        a = i / 12 * math.tau
        o = ell((math.cos(a) * .55, math.sin(a) * .55, 3.7), (1.15, 1.15, 1.55)); add(o, F("toile%d" % (i % 2), cols[i % 2]))
    B((0, 0, .25), (.52, .42, .32), F("osier", (.50, .30, .12)), 0, .2); P("torus", (0, 0, .6), (1.15, .95, 1), F("bord", (.68, .44, .2)), major_radius=.48, minor_radius=.07)
    for x in (-.45, .45): T([(x, -.2, .6), (x * 1.6, -.2, 2.5)], [.03, .03], F("corde", (.8, .66, .45)))


def deb(k):
    rocky((0, 0, 0), (.62, .55, .55), smallmat(k), .16, 1.6, k + 2)


def pom(k):
    S((0, 0, 0), (.27, .27, .26), F("fruit", (1, .30, .10), .3, .25)); T([(0, 0, .22), (.03, 0, .36)], [.03, .02], F("t", (.2, .1, .04)))
    S((.13, -.03, .33), (.13, .05, .06), F("feuille", (.35, .6, .1))); S((-.09, -.22, .1), .045, F("r", (1, 1, 1), .1, 1.5))


# ------------------------------------------------------------------ village
WALL, ROOF = (.88, .78, .60), [(.80, .20, .10), (.10, .42, .44), (.92, .56, .12), (.40, .16, .30)]


def win(x, y, z, s=.32):
    B((x, y, z), (s * .8, .06, s), F("cadre", (.24, .13, .07))); B((x, y - .05, z), (s * .55, .05, s * .75), F("feu", (1, .66, .25), .5, 2.6))


def house(k):
    w_, ti, ro = F("mur", WALL), F("bois", (.26, .14, .07)), Mat("toit")
    ro.color(ro.ramp(ro.noise(3), (.3, tuple(c * .7 for c in ROOF[k])), (.7, ROOF[k]))); ro = ro.m
    W, H = [(1.5, 1.5), (1.15, 2.6), (2.1, 1.7), (1.0, 1.4)][k]
    B((0, 0, H / 2 - .2), (W, 1.1, H / 2 + .2), w_, 0, .06)
    for x in (-W, 0, W): B((x, -1.12, H / 2), (.09, .06, H / 2), ti)
    B((0, -1.12, H * .98), (W + .1, .07, .09), ti)
    v = [(-W - .4, -1.6, H - .15), (W + .4, -1.6, H - .15), (W * .75, 0, H + 1.7), (-W * .75, 0, H + 1.7), (-W - .4, 1.6, H - .15), (W + .4, 1.6, H - .15)]
    me = bpy.data.meshes.new("t"); me.from_pydata(v, [], [(0, 1, 2, 3), (4, 3, 2, 5), (0, 3, 4), (1, 5, 2)]); o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o)
    s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .22; add([o], ro, False)
    for i in range(5):
        t = i / 4; z = H - .1 + 1.65 * t; hw = (W + .42) * (1 - t) + W * .75 * t; B((0, -1.62 + 1.6 * t, z + .06), (hw, .09, .07), ro)
    B((W * .45, .1, H + 1.7), (.24, .24, .6), F("pierre", (.45, .40, .36)))
    B((-W * .45, -1.15, .62), (.36, .06, .62), ti); win(W * .42, -1.16, .95)
    if k == 1: win(-.42, -1.16, 2.0); win(.42, -1.16, 2.0, .26)
    if k == 2: win(0, -1.16, .95); win(W * .85, -1.16, .95, .22)


def mill(k):
    o = fuse(cap((0, 0, 0), (0, 0, 4.2), 1.5, .95, 9), .08, 3); add([o], F("mur", WALL))
    add(cone((0, 0, 4.4), (0, 0, 6.4), 1.5, .05, 24), F("toit", ROOF[1])); win(0, -1.25, 2.6); B((0, -1.45, .6), (.4, .1, .7), F("bois", (.26, .14, .07)))
    P("cylinder", (0, -1.4, 4.3), (.2, .2, .5), F("axe", (.3, .16, .08)), (90, 0, 0), vertices=20, radius=1, depth=2)


def blade(k):
    wo, t = F("bois", (.34, .19, .09)), F("toile", (.95, .88, .72))
    for i in range(4):
        a = math.radians(i * 90 + 20); c, s = math.cos(a), math.sin(a)
        T([(0, 0, 0), (c * 3, 0, s * 3)], [.09, .06], wo, 8, 1, .04)
        o = B((c * 1.85 - s * .34, .05, s * 1.85 + c * .34), (1.1, .03, .32), t, math.degrees(a), .02)
    S((0, -.1, 0), .22, wo)


def tower(k):
    ti = F("bois", (.38, .22, .11))
    for x in (-.9, .9): T([(x * 1.2, -.5, 0), (x * .8, -.5, 5)], [.13, .12], ti); T([(x * 1.2, .5, 0), (x * .8, .5, 5)], [.12, .12], ti)
    for z in (1.2, 2.9): T([(-1.05, -.55, z), (.95, -.55, z + 1.5)], [.07, .07], ti); T([(1.05, -.5, z), (-.95, -.5, z + 1.5)], [.07, .07], ti)
    B((0, 0, 5.05), (1.25, .9, .12), ti); B((0, -.85, 5.5), (1.2, .06, .07), ti)
    for x in (-1.1, 1.1): T([(x, -.6, 5.1), (x, -.6, 6.7)], [.08, .08], ti)
    add(cone((0, 0, 6.6), (0, 0, 8.0), 1.75, .05, 4), F("toit", ROOF[2]), False)
    o = fuse(chain([(0, -.3, 6.4), (0, -.3, 6.0), (0, -.3, 5.8)], [.16, .28, .4], 5), .03); add([o], F("cloche", (.95, .64, .2), .3))


def lamp(k):
    T([(0, 0, 0), (.02, 0, 2.2), (.35, 0, 2.6), (.6, 0, 2.45)], [.09, .06, .05, .04], F("bois", (.26, .14, .07)))
    S((.6, 0, 2.05), (.27, .27, .33), F("lanterne", (1, .50, .15), .5, 2.6)); P("torus", (.6, 0, 2.36), (1, 1, 1), F("b", (.2, .1, .05)), major_radius=.13, minor_radius=.05)


def folk(k):
    c = [(.80, .25, .15), (.15, .42, .46), (.92, .62, .18)][k]; s = [1, .92, .74][k]
    o = fuse(cap((0, 0, .12 * s), (0, 0, .72 * s), .26 * s, .14 * s, 6), .03, 2); add([o], F("robe", c))
    S((.02, 0, .98 * s), .22 * s, F("peau", [(.70, .42, .28), (.36, .19, .12), (.80, .52, .36)][k]))
    S((-.03, .02, 1.05 * s), (.235 * s, .23 * s, .2 * s), F("chev", [(.75, .72, .68), (.04, .02, .02), (.55, .25, .08)][k]))
    for x in (.09, .17): S((x * s, -.19 * s, .98 * s), .022, F("o", (.02, .01, .01)))
    for x, z in ((.32, 1.0), (-.32, 1.0)): T([(x * .5 * s, -.05, .6 * s), (x * s, -.08, z * s)], [.06 * s, .05 * s], F("robe", c), 5, 1, .02)


def flag(k):
    T([(0, 0, 0), (0, 0, 4.6)], [.09, .06], F("bois", (.30, .17, .08)))
    o = fuse(cap((.1, 0, 3.9), (2.3, 0, 3.6), .62, .34, 14, .08), .04, 1); sculpt(o, lambda p, n: p + Vector((0, .15 * math.sin(p.x * 4), .12 * math.sin(p.x * 3.2)))); add([o], F("drap", (.86, .24, .13)))
    S((.9, -.12, 3.75), (.22, .05, .22), F("sol", (1, .84, .5)))


def tent(k):
    v = [(-1.3, -.9, 0), (1.3, -.9, 0), (0, 0, 2), (-1.3, .9, 0), (1.3, .9, 0)]
    me = bpy.data.meshes.new("t"); me.from_pydata(v, [], [(0, 1, 2), (3, 2, 4), (0, 2, 3), (1, 4, 2)]); o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o); add([o], F("toile", (.90, .76, .50)), False)
    B((.1, -.62, .45), (.28, .1, .5), F("ombre", (.28, .13, .07)), 0)


# ------------------------------------------------------------------ vegetation et decor accroches aux geants
def leafy(c, r, col, seed):
    m = Mat("feuilles"); up = m.up(); m.color(m.mix(m.ramp(up, (.1, 0.0), (.8, 1.0)), m.ramp(m.noise(1.5), (.3, tuple(x * .45 for x in col)), (.7, tuple(x * .8 for x in col))), tuple(min(1, x * 1.35) for x in col)))
    o = fuse(ell(c, r), .11, 0); off = Vector((seed * 4.1, 0, 0))
    sculpt(o, lambda p, n: p + n * (.42 * noise.fractal(p * 1.1 + off, .8, 2.2, 5) + .22 * noise.noise(p * 4 + off))); add([o], m.m)


def tree(k):
    ba = F("ecorce", (.22, .13, .08) if k != 3 else (.16, .11, .13))
    if k == 0:
        T([(0, 0, -.4), (.15, 0, 1.6), (-.1, 0, 3)], [.32, .22, .16], ba)
        for i, (x, z, r) in enumerate(((-.9, 3.3, 1.0), (.8, 3.5, 1.1), (0, 4.4, 1.25), (-.1, 3.2, .9))): leafy((x, 0, z), (r * 1.1, r, r * .9), (.30, .46, .10), i)
    if k == 1:
        T([(0, 0, -.4), (-.25, 0, 1.2), (.1, 0, 2.3)], [.26, .2, .12], ba)
        for i, (x, z, r) in enumerate(((-.5, 2.5, .8), (.6, 2.8, .9), (.05, 3.4, .75))): leafy((x, 0, z), (r * 1.15, r, r * .85), (.86, .42, .12), i + 9)
    if k == 2:
        T([(0, 0, -.3), (0, 0, 1)], [.2, .16], ba)
        for i in range(5):
            r = 1.25 - i * .22; add(cone((0, 0, .6 + i * .78), (0, 0, 2.0 + i * .82), r, .1, 9), F("sapin", (.10, .24, .26)), False); add(cone((0, -.03, .95 + i * .78), (0, -.03, 2.08 + i * .82), r * .72, .06, 9), F("neige", (.95, .97, 1)), False)
    if k == 3:
        T([(0, 0, -.4), (.2, 0, 1.4), (-.1, 0, 2.6)], [.28, .18, .1], ba)
        for a, z, l in ((35, 1.6, 1.5), (140, 1.9, 1.4), (70, 2.5, 1.2), (110, 2.4, .9), (20, 1.0, .9)):
            c = math.radians(a); T([(.1, 0, z), (.1 + math.cos(c) * l * .6, -.1, z + math.sin(c) * l * .5), (.1 + math.cos(c) * l, 0, z + math.sin(c) * l)], [.1, .07, .02], ba, 6, 1, .04)


def bush(k):
    for i, (x, z, r) in enumerate(((-.6, .3, .55), (.55, .35, .6), (0, .55, .65))): leafy((x, 0, z), (r * 1.1, r, r * .8), (.24, .42, .12), i + 4)
    for i in range(16): S((rng.uniform(-1, 1), -.6, rng.uniform(.1, 1)), .07, F("baie", (1, .45, .35), .5, .3))


def ruin(k):
    m = smallmat(0)
    for x in (-1.5, 1.5):
        for i in range(4): B((x + rng.uniform(-.06, .06), 0, .4 + i * .78), (.42, .45, .38), m, rng.uniform(-3, 3), .15)
    for a in (150, 118, 90, 62): B((math.cos(math.radians(a)) * 1.55, 0, 3.0 + math.sin(math.radians(a)) * 1.3), (.42, .45, .40), m, a - 90, .15)


def shard(k):
    m = F("obsi", (.05, .035, .07), .12)
    for x, a, l, r in ((-.5, 112, 1.8, .4), (.1, 92, 2.9, .5), (.65, 66, 1.9, .36)): c = math.radians(a); add(cone((x, 0, -.3), (x + math.cos(c) * l, -.2, math.sin(c) * l), r, r * .15, 5), m, False)


def icic(k):
    for x, l, r in ((-.8, 1.3, .2), (-.35, 2.3, .28), (.15, 1.7, .22), (.55, 2.7, .3), (.95, 1.1, .18)): add(cone((x, 0, .2), (x + .03, 0, -l), r, .01, 7), mat_crystal(), True)


def pipe(k):
    s = smallmat(3)
    T([(-.6, 0, -1), (-.6, 0, 1), (0, 0, 1.7), (.7, 0, 1.7), (.8, 0, 2.6)], [.24] * 5, s, 8, 1, .05)
    for p, r in (((-.6, 0, .1), 0), ((.8, 0, 2.6), 0)): P("torus", p, (1, 1, 1.4), F("bride", (.25, .55, .48), .4), major_radius=.27, minor_radius=.09)


def bloom(k):
    for x, z, s in ((-.6, 1.5, .8), (.1, 2.3, 1), (.7, 1.3, .7)):
        T([(x * .3, 0, -.2), (x * .7, 0, z * .6), (x, 0, z)], [.06, .05, .035], F("tige", (.12, .26, .32)), 7, 1, .03)
        for i in range(5):
            a = math.radians(20 + i * 35); T([(x, 0, z), (x + math.cos(a) * .42 * s, -.1, z + math.sin(a) * .42 * s)], [.06, .13 * s], F("petale", (.72, .42, .95), .5, .5), 5, .5)
        S((x, -.15, z + .1), .13 * s, F("coeur", (1, .78, .4), .4, 4))


# ------------------------------------------------------------------ lointains (gris : teintes par le jeu)
def mount(k):
    W, D = 100, 26
    nx, ny = 380, 90
    vs = []
    off = Vector((k * 31.7, k * 5.2, 0))
    for j in range(ny):
        for i in range(nx):
            x, y = (i / (nx - 1) - .5) * W, j / (ny - 1) * D
            e = math.sin(math.pi * min(1, max(0, i / (nx - 1)))) ** .5
            p = Vector((x / 17, y / 17, 0)) + off
            rd = 1 - abs(noise.fractal(p, 1, 2.1, 5)) * 1.5
            zz = (.2 + .8 * math.exp(-((y - 15) / 8) ** 2)) * (14 * max(0, rd) ** 1.6 + 5 * noise.noise(p * .8) + 3) * e
            vs.append((x, y, zz - 1))
    fs = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    me = bpy.data.meshes.new("m"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("m", me); bpy.context.collection.objects.link(o)
    m = Mat("m"); up = m.up(); m.color(m.ramp(up, (.35, (.30, .30, .34)), (.75, (.72, .72, .74)))); m.bump(m.noise(.5, 5), .5, 1)
    add([o], m.m)


def forest(k):
    for i in range(70):
        x = -30 + i * .87 + rng.uniform(-.4, .4); hh = rng.uniform(3.5, 7.5) * (1 - .3 * abs(x) / 30); y = rng.uniform(0, 5)
        g = rng.uniform(.35, .7)
        for q in range(3): add(cone((x, y, hh * (.1 + .27 * q)), (x, y, hh * (.5 + .27 * q)), 1.25 - q * .28, .05, 8), F("f%d" % (g * 6), (g, g, g)), False)
    P("uv_sphere", (0, 4, -2.6), (33, 8, 3.6), F("sol", (.5, .5, .5)), segments=40, ring_count=20)


def cloud(k):
    m = F("nuage", (.95, .95, .95), 1); o = []
    r = np.random.default_rng(k + 3)
    for i in range(15):
        t = r.uniform(-1, 1); q = r.uniform(.8, 1.9) * (1.25 - abs(t)); o += ell((t * 5.2, r.uniform(-1, 1), q * .55 + .3), (q * 1.25, q, q * .9))
    o = fuse(o, .12, 3); off = Vector((k * 7, 0, 0))
    sculpt(o, lambda p, n: Vector((lambda v: (v.x, v.y, max(v.z, .0 + .25 * noise.noise(v))))(p + n * .6 * noise.fractal(p * .8 + off, .9, 2.1, 5)))); add([o], m)


FAM = dict(cT=cT, cH=cH, cA=cA, cL=cL, hook=hook, h=h, hc=hc, ledge=ledge, shroom=shroom, ring=ring, gear=gear, bell=bell, star=star, rib=rib, w=w, flo=flo, bird=bird, wing=wing, goat=goat, ballo=ballo,
           deb=deb, pom=pom, house=house, mill=mill, blade=blade, tower=tower, lamp=lamp, folk=folk, flag=flag, tent=tent, tree=tree, bush=bush, ruin=ruin, shard=shard, icic=icic, pipe=pipe, bloom=bloom, mount=mount, forest=forest, cloud=cloud)
# nombre de variantes, pixels par metre
LIST = dict(cT=(5, 150), cH=(5, 150), cA=(5, 150), cL=(5, 150), hook=(5, 110), h=(5, 92), hc=(1, 92), ledge=(5, 64), shroom=(1, 76), ring=(1, 90), gear=(1, 64), bell=(1, 76), star=(1, 96), rib=(1, 80), w=(5, 50), flo=(5, 50),
            bird=(1, 56), wing=(1, 56), goat=(1, 90), ballo=(1, 56), deb=(5, 62), pom=(1, 90), house=(4, 42), mill=(1, 42), blade=(1, 42), tower=(1, 42), lamp=(1, 42), folk=(3, 60), flag=(1, 42), tent=(1, 42),
            tree=(4, 42), bush=(1, 42), ruin=(1, 42), shard=(1, 42), icic=(1, 42), pipe=(1, 42), bloom=(1, 46), mount=(3, 6.4), forest=(1, 11), cloud=(2, 24))
if __name__ == "__main__":
    LIGHT = LX[0]
    for n in NAMES:
        f = n.rstrip("0123456789"); k = int(n[len(f):] or 0)
        GI = k if f in ("h", "ledge", "w", "flo", "deb") else 0
        reset(); t0 = time.time()
        FAM[f](k)
        s = bpy.context.scene; px = LIST[f][1]
        x0 = z0 = 1e9; x1 = z1 = -1e9; dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update()
        for o in s.objects:
            if o.type == "MESH":
                for v in o.evaluated_get(dg).data.vertices:
                    q = o.matrix_world @ v.co; x0, x1, z0, z1 = min(x0, q.x), max(x1, q.x), min(z0, q.z), max(z1, q.z)
        e = 2 / px; x0 -= e; z0 -= e; W, H = math.ceil((x1 + e - x0) * px), math.ceil((z1 + e - z0) * px)
        c = bpy.data.cameras.new("c"); c.type, c.ortho_scale, c.clip_end = "ORTHO", max(W, H) / px, 900
        o = bpy.data.objects.new("c", c); o.location = (x0 + W / px / 2, -300, z0 + H / px / 2); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.collection.objects.link(o)
        s.camera = o; s.render.resolution_x, s.render.resolution_y = W, H; s.cycles.samples = 24
        s.render.filepath = f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True)
        open(f"{OUT}/{n}.txt", "w").write(f"{x0} {z0} {px}"); print("temps", n, "%.0f s" % (time.time() - t0))
