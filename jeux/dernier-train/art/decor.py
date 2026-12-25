"""Paysages de nuit et gares. Suffixe 1 : fenetres allumees. blender -b -t 1 -P decor.py -- <dossier> <nom>..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
LIT = 1
def win(x, z, w, h, y, fr=None):
    m = glow("#ffbf5e", 3.2) if LIT else mat("#1b2036", .2, .3); box(x - w, x + w, y - .02, y + .02, z - h, z + h, fr or mat("#e6e0d0", .7), 0); box(x - w + .03, x + w - .03, y - .035, y, z - h + .03, z + h - .03, m, 0)
    box(x - .01, x + .01, y - .045, y, z - h, z + h, fr or mat("#e6e0d0", .7), 0); box(x - w, x + w, y - .045, y, z - .01, z + .01, fr or mat("#e6e0d0", .7), 0)
    if LIT: lamp((x, y - .3, z), (1, .66, .3), 3)
def gable(x0, x1, y0, y1, z0, zt, m, over=.12, snow=None):
    """toit a deux pans, faitage selon x"""
    ym = (y0 + y1) / 2
    v = [(x0 - over, y0 - over, z0), (x1 + over, y0 - over, z0), (x1 + over, ym, zt), (x0 - over, ym, zt), (x0 - over, y1 + over, z0), (x1 + over, y1 + over, z0)]; o = mesh(v, [(0, 1, 2, 3), (3, 2, 5, 4)], m, smooth=False); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .07
def front(x0, x1, y0, y1, z0, zt, m, over=.14):
    xm = (x0 + x1) / 2; v = [(x0 - over, y0 - over, z0 - over * .6), (xm, y0 - over, zt), (xm, y1, zt), (x0 - over, y1, z0 - over * .6), (x1 + over, y0 - over, z0 - over * .6), (x1 + over, y1, z0 - over * .6)]; o = mesh(v, [(0, 1, 2, 3), (1, 4, 5, 2)], m, smooth=False); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .08
slate = lambda c="#3c4458": mat(c, .6, grain=.35, scale=(6, 14, 14), bump=.5)
plast = lambda c: mat(c, .85, grain=.2, scale=(2, 2, 2), bump=.25)
def smoke_stack(x, y, z, h, m): box(x - .09, x + .09, y - .09, y + .09, z, z + h, m, .01); box(x - .12, x + .12, y - .12, y + .12, z + h, z + h + .05, m, .01)
def phare():
    lathe([(.62, 0), (.55, .3), (.42, 1.9), (.36, 2.9), (.46, 2.95), (.46, 3.05), (0, 3.05)], plast("#e4dccb")); [lathe([(r1 + .01, z), (r2 + .01, z + .42)], mat("#a8362c", .7)) for z, r1, r2 in ((.7, .52, .485), (1.5, .455, .42), (2.3, .395, .37))]
    ring((0, 0, 3.22), .46, .02, iron(), (0, 0, 0)); [tube([(.46 * math.cos(a), .46 * math.sin(a), 3.02), (.46 * math.cos(a), .46 * math.sin(a), 3.22)], .014, iron()) for a in [i * .52 for i in range(12)]]
    cyl((0, 0, 3.3), .24, .5, glow("#ffdc8a", 6) if LIT else mat("#20263c", .2, .3)); [tube([(.25 * math.cos(a), .25 * math.sin(a), 3.05), (.25 * math.cos(a), .25 * math.sin(a), 3.55)], .02, iron()) for a in [i * .785 for i in range(8)]]; cone((0, 0, 3.72), .36, .03, .36, mat("#a8362c", .6)); ball((0, 0, 3.92), .05, brass()); win(0, 1.25, .09, .14, -.5); win(.05, 2.1, .08, .12, -.43); box(-.14, .14, -.66, -.5, 0, .5, wood("#5d3a26"))
    if LIT: lamp((0, -.8, 3.3), (1, .8, .45), 30)
def maison():
    m = plast("#d9d3c4"); box(-.95, .95, -.6, .6, 0, 1.0, m); gable(-.95, .95, -.6, .6, 1.0, 1.75, slate("#4a5670")); smoke_stack(.62, .1, 1.35, .6, plast("#b9b09c")); bl = mat("#2f6d8f", .6)
    for x in (-.55, .5): win(x, .56, .15, .19, -.6); [box(x + s * .16, x + s * .29, -.63, -.6, .37, .75, bl, 0) for s in (-1, 1)]
    box(-.15, .11, -.63, -.6, 0, .62, bl); [ball((-.8 + i * .22, -.72, .06), .1, mat("#5a7a5a", .8), seg=12) for i in range(8) if i not in (3, 4)]; tube([(1.15, -.6, 0), (1.15, -.6, .5)], .02, wood("#6b5136")); tube([(1.5, -.6, 0), (1.5, -.6, .5)], .02, wood("#6b5136")); tube([(1.15, -.6, .45), (1.32, -.62, .3), (1.5, -.6, .45)], .012, mat("#c9b98a", .9))
def bateau():
    v = []; f = []; n = 14
    for i in range(n + 1):
        t = i / n * 2 - 1; w = .42 * (1 - abs(t) ** 2.4) + .01; z = .42 + .22 * t * t
        v += [(t * 1.15, -w, z), (t * .95, -w * .5, .06 + .1 * t * t), (t * .95, w * .5, .06 + .1 * t * t), (t * 1.15, w, z)]
    for i in range(n): f += [(i * 4 + k, i * 4 + k + 1, i * 4 + k + 5, i * 4 + k + 4) for k in range(3)]
    o = mesh(v, f, mat("#b5452f", .6, grain=.2)); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .04; tube([(-1.12, -.02, .66), (-.5, -.4, .5), (0, -.43, .44), (.5, -.4, .5), (1.12, -.02, .66)], .03, mat("#efe6d2", .6)); tube([(.1, 0, .2), (.1, 0, 2.3)], .035, wood("#7a5636", None, "z")); mesh([(.16, 0, .7), (.95, .05, .75), (.16, 0, 2.2), (.55, -.12, 1.3)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], mat("#d8c7a0", .9)); box(-.75, -.2, -.2, .2, .4, .85, mat("#e6dcc6", .7)); win(-.48, .68, .12, .1, -.2); lantern = ball((.1, -.05, 2.36), .06, glow("#ffc766", 6))
def sapin(s, n, h):
    random.seed(s); tube([(0, 0, 0), (0, 0, h)], .07, wood("#4a3323", None, "z"), lambda t: 1.2 - t); m = [mat(c, .85, grain=.3, scale=(6, 6, 6)) for c in ("#2a5548", "#326254", "#234a42")]
    for i in range(n):
        t = i / n; r = (1 - t) ** .85 * h * .27 + .06; z = h * (.14 + .84 * t); k = 11; v = [(0, 0, z + h * .17)]; f = []
        for j in range(k * 2): a = j * math.pi / k + i; q = r * (1 if j % 2 else .66) * random.uniform(.85, 1.1); v.append((q * math.cos(a), q * math.sin(a), z - (.09 if j % 2 else 0) * h * .3))
        f = [(0, 1 + j, 1 + (j + 1) % (2 * k)) for j in range(2 * k)]; o = mesh(v, f, random.choice(m), smooth=False); q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = .03
def chene():
    random.seed(5); w = wood("#54402f", None, "z"); tube([(0, 0, 0), (.05, 0, .8), (-.05, 0, 1.5)], .16, w, lambda t: 1.3 - .5 * t); [tube([(0, 0, 1.1), (x * .6, 0, 1.5), (x, 0, 2.0)], .08, w, lambda t: 1.1 - .7 * t) for x in (-.8, -.3, .5, .9)]; m = [mat(c, .9, bump=1, grain=.3, scale=(7, 7, 7)) for c in ("#5f6a34", "#77762f", "#4d5c36")]
    for i in range(44): a = random.uniform(0, 6.28); q = random.uniform(0, 1) ** .6; ball((1.15 * q * math.cos(a), random.uniform(-.5, .5), 2.0 + .72 * q * math.sin(a)), random.uniform(.2, .36), random.choice(m), seg=14)
def cabane():
    m = wood("#7a5232"); 
    for k in range(7): cyl((0, -.6, .1 + k * .15), .085, 1.9, wood("#80573a" if k % 2 else "#6f4a30"), (0, 90, 0)); [cyl((s * .9, 0, .1 + k * .15), .085, 1.3, m, (90, 0, 0)) for s in (-1, 1)]
    box(-.88, .88, -.55, .55, 0, 1.1, m); gable(-.95, .95, -.65, .6, 1.1, 1.95, mat("#4d5e3a", .95, grain=.5, col2="#3a3a34", scale=(4, 4, 4), bump=1), .2); smoke_stack(-.55, .1, 1.5, .6, plast("#77716a")); win(.4, .62, .2, .18, -.68, wood("#4a3020")); box(-.55, -.2, -.71, -.66, 0, .75, wood("#4a3020")); [cyl((1.2 + .16 * (i % 3), -.4, .08 + .15 * (i // 3)), .075, .4, wood("#a5794c"), (90, 0, 0)) for i in range(7)]
def chalet():
    box(-.9, .9, -.6, .6, 0, .55, plast("#cfc8b8")); box(-.98, .98, -.7, .6, .55, 1.15, wood("#7b4c2c")); prism([(-.98, 1.15), (.98, 1.15), (0, 1.95)], -.7, -.62, wood("#7b4c2c")); front(-.98, .98, -.75, .7, 1.1, 2.08, mat("#d5dbe8", .7, grain=.1), .3)
    for x in (-.5, .5): win(x, .85, .15, .15, -.7); win(x, .3, .13, .13, -.6)
    win(0, 1.42, .12, .13, -.7); box(-.15, .15, -.64, -.6, 0, .45, wood("#4a2c1a")); box(-1.0, 1.0, -.95, -.7, .53, .58, wood("#6b4226")); [box(-.98 + i * .15, -.94 + i * .15, -.95, -.92, .58, .76, wood("#6b4226"), 0) for i in range(14)]; box(-1.0, 1.0, -.96, -.91, .75, .79, wood("#6b4226")); [ball((-.8 + i * .2, -.97, .72), .05, mat("#c8452f", .6), seg=8) for i in range(9)]
def moulin():
    lathe([(.72, 0), (.6, .8), (.5, 1.8), (0, 1.8)], plast("#d2cab8")); cone((0, 0, 2.08), .6, .05, .62, slate("#4d4252")); win(0, 1.25, .13, .15, -.6); win(-.2, .62, .1, .12, -.66); box(.1, .38, -.74, -.6, 0, .55, wood("#5d3a26")); cyl((0, -.72, 1.75), .08, .3, wood("#5d3a26"), (90, 0, 0))
    for i in range(4):
        a = i * math.pi / 2 + .5; c, s = math.cos(a), math.sin(a); tube([(0, -.85, 1.75), (1.3 * c, -.85, 1.75 + 1.3 * s)], .03, wood("#7a5636"))
        q = [(.35, 0), (1.28, 0), (1.28, .3), (.35, .22)]; mesh([(x * c - y * s, -.86, 1.75 + x * s + y * c) for x, y in q], [(0, 1, 2, 3)], mat("#e6dcc4", .9))
def immeuble(k):
    c, h, r = [("#b98a6a", 2.9, "#4a4f66"), ("#8d9aa0", 3.5, "#54424e")][k]; w = [.85, .72][k]; box(-w, w, -.55, .55, 0, h, plast(c)); st = plast("#e0d6c0"); box(-w - .05, w + .05, -.6, .55, h - .05, h + .05, st); box(-w - .03, w + .03, -.58, .5, .78, .86, st)
    v = [(-w - .03, -.58, h), (w + .03, -.58, h), (w - .1, -.25, h + .6), (-w + .1, -.25, h + .6), (-w + .1, .5, h + .6), (w - .1, .5, h + .6), (-w - .03, .5, h), (w + .03, .5, h)]; mesh(v, [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4, 6), (1, 7, 5, 2)], slate(r), smooth=False); random.seed(k + 3); n = 3
    for f in range(int((h - 1) / .62)):
        for i in range(n):
            x = (i - 1) * w * .62; z = 1.2 + f * .62; global LIT; q = LIT; LIT = q and random.random() < .72; win(x, z, .12, .19, -.55, st); LIT = q; box(x - .17, x + .17, -.66, -.55, z - .22, z - .19, iron(), 0)
    for x in (-w * .45, w * .45): win(x, h + .27, .1, .13, -.44, st)
    box(-w + .1, w - .1, -.6, -.55, .06, .66, mat(["#2f5b52", "#7a2f2a"][k], .5)); win(-w * .35, .36, .24, .2, -.6); win(w * .5, .33, .13, .25, -.6); box(-w, w, -.95, -.58, .66, .7, mat(["#c8452f", "#d9a33a"][k], .8), 0, (18, 0, 0)); smoke_stack(w - .3, .1, h + .5, .4, plast("#9a6a50")); smoke_stack(-w + .4, .1, h + .5, .3, plast("#9a6a50"))
def horloge():
    m = plast("#c4b8a0"); box(-.5, .5, -.5, .5, 0, 3.0, m); [box(-.56, .56, -.56, .5, z, z + .08, plast("#e0d6c0")) for z in (.9, 2.0, 2.95)]; cyl((0, -.52, 2.5), .36, .06, brass(), (90, 0, 0)); cyl((0, -.55, 2.5), .32, .05, glow("#ffe9b8", 1.8) if LIT else mat("#8f93a8", .5), (90, 0, 0)); box(-.015, .015, -.6, -.58, 2.5, 2.76, iron(), 0); box(0, .17, -.6, -.58, 2.485, 2.515, iron(), 0); cone((0, 0, 3.62), .74, .03, 1.2, slate("#4a3f58"), (0, 0, 45), v=4); ball((0, 0, 4.24), .06, brass()); win(0, 1.45, .12, .26, -.5); win(-.2, .5, .1, .15, -.5); box(.05, .35, -.54, -.5, 0, .6, wood("#4a2c1a"))
def usine():
    b = mat("#8a4a3a", .85, grain=.35, scale=(4, 4, 12), bump=.4); box(-1.1, .5, -.6, .6, 0, 1.1, b); [mesh([(x, -.62, 1.1), (x + .52, -.62, 1.1), (x, -.62, 1.55), (x, .6, 1.1), (x + .52, .6, 1.1), (x, .6, 1.55)], [(0, 1, 2), (1, 4, 5, 2), (0, 2, 5, 3)], slate("#4a4f66"), smooth=False) for x in (-1.1, -.57, -.04)]; lathe([(.3, 0), (.22, 2.6), (.26, 2.62), (.26, 2.8), (.18, 2.8)], b, (.95, 0, 0)); lathe([(.262, 2.64), (.262, 2.72)], mat("#e0d6c0", .8), (.95, 0, 0)); [win(x, .62, .16, .22, -.6, iron()) for x in (-.8, -.3, .2)]
def rocher(s):
    from mathutils import noise; random.seed(s); n = 60; v = []; f = []; off = Vector((s * 7.3, 0, 0))
    for j in range(n):
        for i in range(n):
            x = (i / (n - 1) - .5) * 4.4; y = (j / (n - 1) - .5) * 3; e = max(0, 1 - (x / 2.15) ** 2 - (y / 1.5) ** 2); h = e ** .8 * (1.7 + 1.5 * noise.hetero_terrain(Vector((x * .7, y * .7, 0)) + off, .9, 2.1, 6, .7) * .5); v.append((x, y, h * 1.05 - .03))
    f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]; m = mat("#5f6580", .95, grain=.35, col2="#454a66", scale=(1.5, 1.5, 3), bump=.6); o = mesh(v, f, m); nt = m.node_tree; b = nt.nodes["Principled BSDF"]; g = nt.nodes.new("ShaderNodeNewGeometry"); sx = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(g.outputs["Normal"], sx.inputs[0]); r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .5, .68; nt.links.new(sx.outputs[2], r.inputs[0]); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; src = b.inputs["Base Color"].links[0].from_socket; nt.links.new(r.outputs[0], mx.inputs["Factor"]); nt.links.new(src, mx.inputs[6]); mx.inputs[7].default_value = (.72, .78, .92, 1); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
def falaise():
    rocher(9)
def buisson(): random.seed(8); [ball((random.uniform(-.6, .6), random.uniform(-.2, .2), random.uniform(.05, .3)), random.uniform(.12, .24), mat(random.choice(["#3f5a44", "#4d6a46", "#35503f"]), .9, bump=1, scale=(8, 8, 8)), seg=12) for _ in range(20)]
def poteau(): w = wood("#5a4230", None, "z"); tube([(0, 0, 0), (0, 0, 3.0)], .05, w); [(box(-.42, .42, -.03, .03, z, z + .06, w, 0), [cyl((x, 0, z + .1), .03, .09, mat("#a8d0c0", .2)) for x in (-.36, -.18, .18, .36)]) for z in (2.55, 2.82)]
def reverbere(): i = iron("#2f3542"); tube([(0, 0, 0), (0, 0, 1.7)], .035, i); cyl((0, 0, .1), .08, .2, i); tube([(-.18, 0, 1.55), (.18, 0, 1.55)], .015, i); cone((0, 0, 1.82), .07, .12, .24, glow("#ffc766", 5)); cone((0, 0, 1.98), .15, .02, .12, i)
def signal(): i = iron("#3a4050"); tube([(0, 0, 0), (0, 0, 2.2)], .04, i); box(-.02, .5, -.03, .03, 1.95, 2.12, mat("#c8322b", .5), .01, (0, -18, 0)); box(.32, .4, -.035, .035, 1.95, 2.12, mat("#f4ead8", .6), 0, (0, -18, 0)); ball((-.1, -.02, 1.95), .06, glow("#7dffa0", 5)); tube([(.06, 0, .2), (.06, 0, 2.1)], .012, i)
def quai():
    st = mat("#b7ac98", .85, grain=.25, scale=(3, 3, 3), bump=.4); box(-3.75, 3.75, -.5, 1.3, -.1, 0, mat("#d9cfb8", .8, grain=.15), .02); box(-3.75, 3.75, -.44, 1.3, -.5, -.1, st, .01); [box(-3.75 + i * .6, -3.74 + i * .6, -.46, -.42, -.48, -.12, mat("#6f665a", .9), 0) for i in range(13)]; box(-3.75, 3.75, -.46, -.3, 0, .008, mat("#e2b53c", .7), 0)
def marquise(t=0):
    i = iron("#2f4a4a") if not t else iron("#3a3050"); b = brass()
    for x in (-3.2, 0, 3.2): cyl((x, .4, 1.1), .055, 2.2, i); cyl((x, .4, .08), .1, .16, i); [tube([(x, .4, 1.6), (x + s * .18, .4, 1.95), (x + s * .5, .4, 2.18)], .025, i) for s in (-1, 1)]; ring((x, .4, 1.58), .06, .02, b, (0, 0, 0))
    box(-3.9, 3.9, -.3, 1.2, 2.2, 2.28, mat("#5a3a2a", .7), .01); mesh([(-3.95, -.45, 2.24), (3.95, -.45, 2.24), (3.95, .9, 2.66), (-3.95, .9, 2.66)], [(0, 1, 2, 3)], slate("#4a6a68" if not t else "#5a4a78"), smooth=False)
    for k in range(40): x = -3.9 + k * .2; prism([(x, 2.24), (x + .2, 2.24), (x + .1, 2.08)], -.46, -.44, mat("#e9dfc6", .7), 0)
    for x in (-1.6, 1.6): tube([(x, 0, 2.2), (x, 0, 1.95)], .012, i); cone((x, 0, 1.92), .16, .04, .1, i); ball((x, 0, 1.85), .06, glow("#ffd08a", 9)); lamp((x, -.4, 1.75), (1, .74, .42), 40)
    for x in (-2.4, 2.4): box(x - .42, x + .42, .7, .74, .28, .33, wood("#7a4a2c")); [box(x - .42, x + .42, .98, 1.02, .42 + k * .1, .49 + k * .1, wood("#7a4a2c")) for k in range(3)]; [box(x + s * .38 - .02, x + s * .38 + .02, .7, 1.0, 0, .7, i, 0) for s in (-1, 1)]
    tube([(0, .3, 2.2), (0, .3, 2.0)], .02, i); cyl((0, .2, 1.86), .2, .08, i, (90, 0, 0)); cyl((0, .15, 1.86), .17, .03, glow("#fff3d8", 1.3), (90, 0, 0)); box(-.01, .01, .11, .13, 1.86, 1.99, i, 0); box(-.08, 0, .11, .13, 1.85, 1.87, i, 0)
def night(): sun((-46, -34, 0), (.60, .70, 1), 2.6); sun((58, 24, 0), (.42, .45, .75), .7, .6)
def voie():
    g = mat("#4a4552", .95, grain=.5, col2="#2b2833", scale=(9, 9, 9), bump=1); prism([(-2.2, -.34), (2.2, -.34), (2.2, -.12), (-2.2, -.12)], -.5, .7, g, .01); random.seed(4)
    for i in range(170): ball((random.uniform(-2.2, 2.2), random.uniform(-.52, .5), random.uniform(-.2, -.1)), random.uniform(.03, .055), mat(random.choice(["#575260", "#3f3b49", "#6a6572"]), .9), (1, 1, .7), 8)
    for i in range(12): box(-2.2 + i * .4 + .1, -2.2 + i * .4 + .3, -.56, .6, -.15, -.07, wood("#5f4632"), .01)
    for y in (-.36, .3): box(-2.2, 2.2, y - .035, y + .035, -.07, .0, mat("#aab2c4", .25, .9), .01)
F = {"phare": (phare, (52, 1.7, 4.1, 0, 1.95)), "maison": (maison, (56, 3.0, 2.2, .2, 1.0)), "cabane": (cabane, (56, 3.0, 2.4, .1, 1.05)), "chalet": (chalet, (56, 2.8, 2.4, 0, 1.05)), "moulin": (moulin, (52, 2.9, 3.3, 0, 1.55)), "immeuble": (lambda: immeuble(0), (50, 2.1, 4.3, 0, 2.0)), "maisonv": (lambda: immeuble(1), (50, 1.9, 4.9, 0, 2.3)), "horloge": (horloge, (50, 1.7, 4.6, 0, 2.2))}
SPR = {}
for k, (f, c) in F.items():
    for l in (0, 1): SPR[k + str(l)] = (f, c, l)
SPR.update(voie=(voie, (100, 4.0, .42, 0, -.14), 1), bateau=(bateau, (56, 2.5, 2.6, 0, 1.2), 1), sapin0=(lambda: sapin(1, 7, 3.2), (50, 2.1, 3.7, 0, 1.75), 1), sapin1=(lambda: sapin(4, 6, 2.4), (50, 1.7, 2.8, 0, 1.3), 1), chene=(chene, (50, 3.2, 3.1, 0, 1.45), 1), usine=(usine, (50, 2.8, 3.1, .05, 1.4), 1), rocher0=(lambda: rocher(2), (50, 4.6, 3.9, 0, 1.75), 1), rocher1=(lambda: rocher(5), (50, 4.6, 3.9, 0, 1.75), 1), buisson=(buisson, (50, 1.8, .8, 0, .25), 1), poteau=(poteau, (50, 1.0, 3.1, 0, 1.5), 1), reverbere=(reverbere, (50, .6, 2.2, 0, 1.02), 1), signal=(signal, (50, .9, 2.4, .15, 1.15), 1), quai=(quai, (100, 7.4, .7, 0, -.15), 1), marquise0=(marquise, (100, 7.4, 2.9, 0, 1.35), 1), marquise1=(lambda: marquise(1), (100, 7.4, 2.9, 0, 1.35), 1))
if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    for n in a[1:] or SPR:
        f, c, LIT = SPR[n]; q = n in ("quai", "marquise0", "marquise1"); reset(*c, 4, 40, (.17, .20, .38) if not q else (.26, .27, .40), .8); night()
        if q: area((0, -5, 3), (58, 0, 0), (1, .78, .55), 90, 7, 2)
        f(); save("%s/%s.png" % (a[0], n))
