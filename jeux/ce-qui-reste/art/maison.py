"""La maison de la mémoire, la nuit, dans son jardin : éteinte puis allumée. Les fenêtres montrent les vraies pièces.
blender -b -P art/maison.py -- <sortie> eteinte|allumee|icone <fonds finis> [éch.] [échelle]"""
import sys, os
A = sys.argv[sys.argv.index("--") + 1:]; OUT, LIT, FD = A[0], A[1] != 'eteinte', A[2]; SP = int(A[3]) if len(A) > 3 else 48; EC = float(A[4]) if len(A) > 4 else 1
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pieces.py')).read(); exec(_src[_src.index("from lib import *"):_src.index("@room", _src.index("def eau("))].replace("A = sys.argv[sys.argv.index(\"--\") + 1:]; OUT, NAME = A[0], A[1]; SP = int(A[2]) if len(A) > 2 else 64; EC = float(A[3]) if len(A) > 3 else 1", ""))
reset(SP, (.10, .15, .34), .75); s = bpy.context.scene; s.render.film_transparent = False; EL = 12; se, ce = math.sin(math.radians(EL)), math.cos(math.radians(EL)); YF = -.75
ZW = lambda v: (v - YF * se) / ce                       # hauteur à l'écran, sur la façade -> hauteur du monde
CW, CH = 2.2, 1.72; CX = [-(CW + .12), 0, CW + .12]; ZC = lambda r: (r * (CH + .12) + .1) * .99 - .1 + CH / 2; X = 3 * CW / 2 + .12
cell = dict(cuisine=(0, 0), salon=(2, 0), ecluse=(0, 1), bal=(1, 1), noel=(2, 1), atelier=(0, 2), quai=(1, 2), tournee=(2, 2), panne=(0, 3), bureau=(1, 3), octobre=(2, 3))
CADRE = dict(cuisine=(0, .18, 4.6), salon=(-.3, .3, 4.2), ecluse=(.2, .9, 4.6), bal=(0, .7, 5.2), noel=(0, .4, 5.4), atelier=(-.2, .2, 4.4), quai=(-.2, .3, 4.6), tournee=(.2, .6, 5.6), panne=(0, .2, 4.4), bureau=(-1.3, 2.4, 3.6), octobre=(0, .3, 4.6), grenier=(0, .5, 4.8))
def vue(n, x, z, w, h, y):
    """La pièce elle-même, derrière la vitre."""
    k = ('v', n); m = bpy.data.materials.new("v"); m.use_nodes = True; N = m.node_tree.nodes; t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{os.path.abspath(FD)}/{n}.png"); b = N["Principled BSDF"].inputs; b["Base Color"].default_value = (.01, .012, .02, 1); b["Roughness"].default_value = .08; m.node_tree.links.new(t.outputs[0], b["Emission Color"]); b["Emission Strength"].default_value = 2.3 if LIT else .04
    l = RIG[n].get('l', 7); a, dy, lw = CADRE[n]; fw = lw / l * .92; fh = fw * (h / w) * (7 / 15.2); cx, cy = .5 + a / l, 1 - 6.6 / 15.2 + dy / l * 7 / 15.2
    me = bpy.data.meshes.new("v"); me.from_pydata([(x - w / 2, y, z - h / 2), (x + w / 2, y, z - h / 2), (x + w / 2, y, z + h / 2), (x - w / 2, y, z + h / 2)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new()
    for i, q in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))): u.data[i].uv = (cx + q[0] * fw / 2, cy + q[1] * fh / 2)
    link(bpy.data.objects.new("v", me)).data.materials.append(m)
crepi = mat((.46, .38, .29), .92, bump=.55, bscale=26, col2=(.36, .29, .22), pat='bruit', scale=2.2); pierre = [mat(c, .88, bump=.6, bscale=9) for c in ((.42, .37, .30), (.34, .30, .25), (.50, .45, .37))]; bo = mat((.62, .58, .49), .55, bump=.12); vo = mat((.075, .17, .165), .6, bump=.12); rd = random.Random(5)
ZT = ZW(4 * (CH + .12) + .06); box((0, 1.0, -.1), (2 * X + .34, 3.5, ZT - .18), crepi, .03); box((0, YF + .31, ZT - .4), (2 * X - .5, .5, .5), crepi, .0)
for sg in (-1, 1):
    for i in range(19): L_ = .46 if i % 2 else .30; box((sg * (X + .17 - L_ / 2 + .02), YF - .02, .02 + i * ZT / 19), (L_, .10, ZT / 19 - .022), pierre[rd.randrange(3)], .025)
for i in range(16): box((-X - .1 + (i + .5) * (2 * X + .2) / 16, YF - .03, -.05), ((2 * X + .2) / 16 - .025, .14, .24 + .04 * rd.random()), pierre[rd.randrange(3)], .03)
fl = ((.60, .05, .035), (.68, .20, .24), (.70, .48, .08))
def fen(n, x, z, w=1.12, h=1.16):
    y = YF; box((x, y + .06, z - h / 2 - .02), (w + .04, .3, h + .04), mat((.02, .018, .02), .9), .0)
    vue(n, x, z, w, h, y - .10); f = .055
    for sx in (-1, 1): box((x + sx * (w / 2 + f / 2), y - .11, z - h / 2 - f), (f, .16, h + 2 * f), bo, .012)
    for zz in (z - h / 2 - f, z + h / 2): box((x, y - .11, zz), (w + 2 * f, .16, f), bo, .012)
    box((x, y - .135, z - h / 2), (.05, .06, h), bo, .008); [box((x, y - .13, z - h / 2 + h * k), (w, .04, .026), bo, .005) for k in (.36, .70)]
    box((x, y - .13, z + h / 2 + f), (w + .26, .12, .11), pierre[2], .02); box((x, y - .20, z - h / 2 - f - .09), (w + .24, .30, .08), pierre[0], .02)
    for sx in (-1, 1):
        a = groupe(lambda: (box((sx * .19, 0, 0), (.37, .045, h + .06), vo, .01), [box((sx * .19, -.03, .08 + k * (h - .1) / 9), (.27, .02, .05), vo, .006, (28, 0, 0)) for k in range(9)])); a.location = (x + sx * (w / 2 + .07), y - .08, z - h / 2 - .03); a.rotation_euler = (0, 0, math.radians(-sx * (rd.choice((9, 14, 20, 34)))))
    box((x, y - .30, z - h / 2 - .10), (w - .04, .17, .15), mat((.30, .11, .05), .85, bump=.3), .02); C = [(x + (k - 3) * w * .145, y - .32 - .02 * (k % 2), z - h / 2 + .09 + .03 * (k % 3), .095) for k in range(7)]; feuillage(C, 5200, .024, ((.03, .09, .03), (.06, .15, .04)), int(x * 9 + z * 7)); c = fl[(int(x * 3 + 20) + int(z)) % 3]; feuillage(C, 2600, .020, (c, tuple(v * .6 for v in c)), 3)
    if LIT: area((x, y - .16, z), (x, y - 3, z - 1.4), .9, (1, .62, .28), 15); point((x, y - .75, z - .1), (1, .60, .26), 7, .25)
for n, (c, r) in cell.items(): fen(n, CX[c], ZW(ZC(r)))
# la porte, la lanterne, le perron
zp = 1.42; d = mat((.24, .035, .03), .42, bump=.1, coat=.4); box((0, YF - .02, 0), (1.12, .16, zp + .14), pierre[1], .02); box((0, YF - .08, 0), (.86, .12, zp), d, .015); [box((sx * .20, YF - .155, .12 + k * .46), (.29, .03, .36), d, .02) for sx in (-1, 1) for k in (0, 1)]
vue('salon', 0, 1.22, .66, .26, YF - .15); ball((.33, YF - .19, .66), .038, laiton()); [box((0, YF - .3 - k * .24, -.06 - k * .10), (1.3 + k * .3, .5, .12), pierre[k % 3], .025) for k in range(3)]; box((0, YF - .42, .062), (.7, .3, .02), mat((.20, .10, .05), .95, bump=.8), .004)
tube([(.72, YF - .02, 1.55), (.72, YF - .28, 1.66), (.72, YF - .30, 1.5)], .016, fer()); cyl((.72, YF - .30, 1.24), .075, .2, mat((1, .72, .35), .4, emit=7, bump=0)); lathe((.72, YF - .30, 1.44), [(.11, 0), (.03, .09), (.001, .1)], fer()); point((.72, YF - .5, 1.32), (1, .62, .28), 9, .08)
# grenier et toit
HT = 2.35; panel([(-X - .17, YF - .0, ZT - .3), (X + .17, YF - .0, ZT - .3), (X + .17, YF, ZT), (-X - .17, YF, ZT)][:2] + [(X + .17, YF, ZT), (0, YF, ZT + HT), (-X - .17, YF, ZT)], crepi, .0); panel([(-.01, YF + .2, ZT), (.01, YF + .2, ZT), (0, YF - .0, ZT + HT)], crepi, .06); tu = mat((.26, .085, .05), .75, bump=.4, bscale=16); TU = [mat(tuple(v * k for v in (.25, .085, .05)), .75, bump=.35, bscale=18) for k in (.7, .9, 1.1, 1.35)]; ha = X + .52; Ln = math.hypot(ha, HT + .25); an = math.atan2(HT + .25, ha)
for sg in (-1, 1):
    for i in range(26):
        t = (i + .5) / 26
        for j in range(4): box((sg * ha * (1 - t), YF - .24 + j * .30, ZT - .22 + (HT + .28) * t + .06), (Ln / 26 * 1.3, .29, .05), TU[rd.randrange(4)], .012, (0, sg * (math.degrees(an) - 5), 0))
    q = groupe(lambda: box((0, 0, -.05), (Ln, .07, .17), bo, .015)); q.location = (sg * ha / 2, YF - .33, ZT - .22 + (HT + .28) / 2 - .03); q.rotation_euler = (0, sg * an, 0)
for j in range(5): cyl((0, YF - .36 + j * .28, ZT + HT + .10), .075, .3, TU[1], rot=(-90, 0, 0), seg=14)
zg = ZT + .84; cyl((0, YF - .02, zg), .62, .10, pierre[2], rot=(90, 0, 0), seg=56); vue('grenier', 0, zg, 1.02, 1.02, YF - .135); torus((0, YF - .13, zg), .56, .075, bo, (90, 0, 0)); 
for k in range(0): a = 0; box((.62 * math.cos(a) , YF - .08, .62 * math.sin(a) + zg - .06), (.12, .12, .12), pierre[k % 3], .02, (0, 0, 0))
box((0, YF - .16, zg - .56), (.045, .05, 1.12), bo, .006); box((0, YF - .16, zg - .02), (1.12, .05, .045), bo, .006)
if LIT: area((0, YF - .2, zg), (0, YF - 3, zg - 1.4), .9, (1, .62, .28), 15); point((0, YF - .8, zg), (1, .60, .26), 7, .25)
br = [mat(c, .85, bump=.5) for c in ((.30, .12, .075), (.24, .095, .06), (.36, .15, .09))]; [box((1.95 + dx, .2, ZT + .9 + k * .105), (.29, .5, .095), br[rd.randrange(3)], .012) for k in range(10) for dx in (-.15 + .04 * (k % 2), .15 - .04 * (k % 2))]; box((1.95, .2, ZT + 1.96), (.74, .64, .09), pierre[2], .02); [cyl((1.95 + dx, .2, ZT + 2.05), .10, .24, br[2], r2=.075) for dx in (-.17, .17)]
# le rosier grimpant
tr = mat((.10, .06, .035), .9, bump=.6); V_ = ((.03, .085, .03), (.055, .14, .045), (.10, .19, .06)); C = []
for sg, hmax in ((-1, 5.9), (1, 3.4)):
    x = sg * (X + .12); p = [(x + sg * .05 * math.sin(k * 1.3), YF - .14, k * hmax / 9) for k in range(10)]; tube(p, .035, tr); C += [(a + rd.uniform(-.09, .09), b - .05, c + .1, .13 + .09 * rd.random()) for a, b, c in p]
C += [(-X + .12 + k * .22, YF - .16, ZW(.02 + 3 * (CH + .12)) + .05 * math.sin(k * 2), .10 + .03 * (k % 2)) for k in range(9)]; feuillage(C, 2600, .032, V_, 7); feuillage(C, 420, .042, ((.62, .22, .28), (.70, .46, .46)), 8)
# jardin
so = mat((.030, .060, .022), .95, bump=.7, bscale=12); box((0, 0, -.4), (60, 80, .3), so); al = lambda y: .55 * math.sin((y + 1) * .16) * min(1, (-1.6 - y) * .2) if y < -1.6 else 0
herbe(lambda x, y: None if abs(x - al(y)) < .62 or (y > -1.0 and abs(x) < 3.8) else -.1, 60000, .20, ((.035, .085, .022), (.06, .125, .035), (.10, .16, .05)), (-5, 5), (-19, 3), 4, .014)
for i in range(46): y = -1.75 - i * .37; box((al(y) + rd.uniform(-.22, .22) + (-.27 if i % 2 else .27), y, -.12), (.44 + .1 * rd.random(), .34, .06), pierre[rd.randrange(3)], .04, (0, 0, rd.uniform(-14, 14)))
for sg in (-1, 1):
    B = [(sg * (.95 + k * .42), -1.2 - .10 * (k % 2), .10 + .04 * (k % 3), .25 + .04 * (k % 2)) for k in range(7)]; [ball(b[:3], b[3] * .8, mat((.012, .03, .012), .9, bump=.8), seg=12) for b in B]; feuillage(B, 1500, .035, V_, 11); feuillage(B, 260, .035, ((.55, .48, .62), (.40, .22, .50), (.70, .62, .50)), 12 + sg)
for i in range(34):
    y = -2.6 - i * .5; sg = -1 if i % 2 else 1; x = al(y) + sg * rd.uniform(.95, 3.2); c = rd.choice(((.62, .30, .38), (.66, .60, .50), (.36, .22, .55), (.66, .44, .10))); feuillage([(x, y, .0, .20)], 1300, .03, V_, i); feuillage([(x, y, .09, .19)], 420, .034, (c,), i + 50)
arbre(-5.0, 1.8, 6.8, SOMBRE, 1.7, seed=3, n=700, t=.07); arbre(5.0, 2.4, 8.2, SOMBRE, 1.6, seed=6, n=700, t=.07); arbre(-4.1, 4.5, 11.5, SOMBRE, .9, seed=2, peuplier=True, n=900, t=.07); arbre(4.6, 5.5, 12.6, SOMBRE, .9, seed=8, peuplier=True, n=900, t=.07)
# ciel : dégradé, étoiles, lune
m = bpy.data.materials.new("ciel"); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; tc = N.new("ShaderNodeTexCoord"); se_ = N.new("ShaderNodeSeparateXYZ"); ra = N.new("ShaderNodeValToRGB"); K.new(tc.outputs["Generated"], se_.inputs[0]); K.new(se_.outputs[2], ra.inputs[0]); e = ra.color_ramp.elements; e[0].position, e[0].color = .22, (.115, .10, .165, 1); e[1].position, e[1].color = .86, (.010, .014, .042, 1); q = e.new(.45); q.color = (.045, .05, .12, 1); em = N.new("ShaderNodeEmission"); K.new(ra.outputs[0], em.inputs[0]); em.inputs[1].default_value = 1.0; K.new(em.outputs[0], N["Material Output"].inputs[0])
me = bpy.data.meshes.new("c"); me.from_pydata([(-14, 14, -8), (14, 14, -8), (14, 14, 22), (-14, 14, 22)], [], [(0, 1, 2, 3)]); o = link(bpy.data.objects.new("c", me)); o.data.materials.append(m); o.visible_diffuse = o.visible_shadow = o.visible_glossy = False
et = mat((1, .95, .85), 1, emit=5, bump=0); [ball((rd.uniform(-5, 5), 13.5, 1 + 17 * rd.random() ** .7), .010 + .020 * rd.random() ** 3, et, seg=6) for _ in range(46)]
if A[1] == 'icone': camera(0, EL, 2.1, 2.1, CX[0], ZC(0) + .06, 512 / 2.1 * EC)
else: camera(0, EL, 8.3, 8.3 * 1976 / 910, 0, 4.72, 1024 / 8.3 * EC)
sun(0, -38, 44, (.52, .64, 1), 1.25, .06); area((-6, -9, 9), (0, 0, 4), 7, (.38, .48, .95), 260); s.view_settings.exposure = .62
if os.environ.get("BANDE"): r = s.render; r.use_border = True; r.border_min_x, r.border_max_x = 0, 1; r.border_min_y, r.border_max_y = map(float, os.environ["BANDE"].split(","))
save(f"{OUT}/maison_{A[1]}.png"); print("OK", A[1])
