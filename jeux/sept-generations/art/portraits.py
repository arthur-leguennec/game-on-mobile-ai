"""Portraits : un buste de santon en terre cuite, decoupe en pieces grises teintees dans le jeu.
Chaque piece est rendue seule, avec l'ombre qu'elle porte sur la tete. blender -b -P art/portraits.py -- <dossier> <k/n>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
OUT, WHAT = sys.argv[sys.argv.index("--") + 1:][:2]
TT, WD, PXP = 12, 2.6, 100          # vue presque de face
# repere : x droite, z haut, -y vers nous ; tete centree en (0,0,0), rayon ~.62
HEADS = [(.56, .60, .71, 0), (.64, .60, .67, .10), (.50, .60, .75, -.06), (.60, .60, .70, .16), (.58, .60, .72, -.14)]   # largeur, prof, hauteur, machoire
def sk(c="#d9d9d9", c2="#c6c6c6"): return mat(c, .62, c2, 3, .06, 18)
def tete(i, m):
    w, d, h, j = HEADS[i]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=72, ring_count=56, radius=1); o = bpy.context.object
    for v in o.data.vertices:
        x, y, z = v.co; k = 1 + (j * .9 if z < 0 else j * .2) * min(1, abs(z) * 1.6) * (1 - max(0, -z - .75) * 1.8) ; t = 1 - .16 * max(0, -z) ** 1.6
        jo = .05 * math.exp(-((abs(x) - .52) ** 2 + (z + .22) ** 2) * 14) if y < 0 else 0
        orb = -.05 * math.exp(-((abs(x) - .40) ** 2 * 9 + (z - .10) ** 2 * 16)) if y < 0 else 0
        v.co = (x * w * k * t, y * d * (1 + jo + orb), z * h)
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def oreilles(i, m):
    w = HEADS[i][0]
    for s in (-1, 1):
        o = blob((s * w * .99, .04, -.02), (.055, .10, .15), m, 3, .05, 1.2, 3); o.rotation_euler = (0, s * .2, 0)
def cou(m):
    prim("cylinder", (0, .08, -.80), (1, .95, 1), m, vertices=32, radius=.25, depth=.6)
def fy(x, z, i=0):                      # surface du visage
    w, d, h, j = HEADS[i]; q = 1 - (x / w) ** 2 - (z / h) ** 2; return -d * math.sqrt(max(.02, q))
def nez(i, m):
    p = [(.085, .13, .24, 0), (.075, .20, .26, .02), (.12, .14, .20, -.02), (.07, .16, .30, -.03), (.10, .22, .27, .05), (.085, .11, .17, -.05)][i]; w, l, h, c = p
    n = 9; vv, ff = [], []; k = 14
    for a in range(n):
        t = a / (n - 1); z = .10 - t * h - .02; r = w * (.42 + .58 * t ** 1.4); out = l * (t ** (.8 if c > 0 else 1.3)) + c * math.sin(t * 3.14)
        for b in range(k): q = b * 2 * math.pi / k; vv.append((math.cos(q) * r, fy(0, z) + .05 - out * .9 + math.sin(q) * r * .7, z))
    for a in range(n - 1):
        for b in range(k): ff.append((a * k + b, a * k + (b + 1) % k, (a + 1) * k + (b + 1) % k, (a + 1) * k + b))
    ff.append(tuple(range((n - 1) * k, n * k))); mesh(vv, ff, m); z = .08 - h
    yy = fy(0, z) + .05 - l * .9; blob((0, yy - .01, z + .015), (w * .92, w * .8, w * .72), m, i, .04, 1.2, 3)
    for s in (-1, 1): blob((s * w * .85, yy + .055, z + .02), (w * .55, w * .62, w * .5), m, i + 2, .04, 1.2, 3)
def yeux(i, bas=None):
    w, h, a, dx = [(.074, .050, 0, .22), (.082, .038, 7, .23), (.070, .056, -4, .212), (.086, .042, -7, .232), (.066, .040, 10, .205)][i]
    bl, iris, noir, lid = mat("#cdc2b0", .35), mat("#ff0000", .2), mat("#0a0606", .1), mat("#00d900", .7)
    for s in (-1, 1):
        x, z = s * dx, .10; y = fy(x, z) + .035
        if bas == "ferme":
            o = prim("torus", (x, y - .035, z), (1, .5, .45), mat("#3a2620", .8), (90, 0, 0), major_radius=w * .85, minor_radius=.010, major_segments=32, minor_segments=8); continue
        o = prim("uv_sphere", (x, y, z), (w, .06, h), bl, (0, 0, 0), segments=32, ring_count=20); o.rotation_euler = (0, math.radians(a * s), 0)
        prim("uv_sphere", (x - s * .004 + .006, y - .042, z - .004), (.043, .026, .045), iris, segments=24, ring_count=14); prim("uv_sphere", (x - s * .004 + .006, y - .060, z - .004), (.022, .014, .025), noir, segments=18, ring_count=10); prim("uv_sphere", (x - .010, y - .070, z + .014), (.009, .006, .009), mat("#ffffff", emit=1.5))
        # paupiere
        k = 15; vv, ff = [], []
        for e_ in range(k):
            t = e_ / (k - 1) * math.pi; X, Z = math.cos(t) * w * 1.12, math.sin(t) * h * 1.02
            for q, (dz, dy) in enumerate(((-.014, -.064), (.016, -.058), (.055, -.005))): vv.append((X * (1 + .10 * q), dy * (1 if 0 < e_ < k - 1 else .4), Z * (.86 if q == 0 else 1) + dz * math.sin(t) ** .5 if math.sin(t) > 0 else Z))
        for e_ in range(k - 1):
            for q in (0, 1): c = e_ * 3 + q; ff.append((c, c + 3, c + 4, c + 1))
        o = mesh(vv, ff, lid); o.location = (x, y, z); o.rotation_euler = (0, math.radians(a * s), 0)
def bouche(i, hum=0):
    w, t, c, z = [(.14, .022, .32, -.365), (.18, .016, .24, -.385), (.11, .030, .26, -.355), (.16, .024, .08, -.385), (.14, .018, .5, -.38)][i]; m, n = mat("#c9c9c9", .5), mat("#3a1f1c", .6)
    for up in (1, -1):
        k = 17; vv, ff = [], []; r = 8
        for a in range(k):
            u = a / (k - 1) * 2 - 1; x = u * w; th = t * (1 - u * u) ** .6 + .002; zz = z + c * .3 * u * u * .5 + up * th * .75 - (up > 0) * .006 * math.exp(-u * u * 40)
            for b in range(r): q = b * 2 * math.pi / r; vv.append((x, fy(x, zz) - .006 + math.sin(q) * th * 1.0, zz + math.cos(q) * th))
        for a in range(k - 1):
            for b in range(r): ff.append((a * r + b, a * r + (b + 1) % r, (a + 1) * r + (b + 1) % r, (a + 1) * r + b))
        mesh(vv, ff, m)
    k = 13; vv = [];
    for a in range(k): u = a / (k - 1) * 2 - 1; x = u * w * 1.05; zz = z + c * .165 * u * u; vv += [(x, fy(x, zz) - .026 * (1 - u * u) - .008, zz + .005), (x, fy(x, zz) - .026 * (1 - u * u) - .008, zz - .005)]
    mesh(vv, [(a * 2, a * 2 + 1, a * 2 + 3, a * 2 + 2) for a in range(k - 1)], n)
def meches(pts, m, r=.03, seed=1, amp=.02, seg=7):
    """pts : liste de (debut, milieu, fin) ; chaque meche est un fuseau courbe"""
    rn = random.Random(seed)
    for A, B, C in pts:
        A, B, C = Vector(A), Vector(B), Vector(C); vv, ff = [], []; k = 7
        for a in range(seg + 1):
            t = a / seg; p = A * (1 - t) ** 2 + B * 2 * t * (1 - t) + C * t * t; d = ((B - A) * (1 - t) + (C - B) * t).normalized(); s = d.cross(Vector((0, 1, .01))).normalized(); u = d.cross(s); rr = r * (math.sin(math.pi * min(1, .25 + t * .75)) ** .7 + .12)
            for b in range(k): q = b * 2 * math.pi / k; vv.append(tuple(p + s * math.cos(q) * rr + u * math.sin(q) * rr * .7))
        for a in range(seg):
            for b in range(k): ff.append((a * k + b, a * k + (b + 1) % k, (a + 1) * k + (b + 1) % k, (a + 1) * k + b))
        mesh(vv, ff, m)
def hm(): return mat("#d2d2d2", .55, "#9c9c9c", 5, .5, 30)
def calotte(m, front=.42, k=1.05, cote=-.05, i=0, sd=1, bump=.05):
    """masse de cheveux : la tete gonflee, coupee au front"""
    o = tete(i, m); w, d, h, j = HEADS[i]; keep = []
    for v in o.data.vertices:
        x, y, z = v.co; q = 1 + bump * noise.noise(Vector((x * 5 + sd, y * 5, z * 2.2))); v.co = (x * k * q, y * k * q + .015, z * k * q + .035 + .05 * max(0, z / h))
    lim = lambda x, y: (front - .32 * (abs(x) / w) ** 2 * 1.0) if y < -.12 else cote if y < .1 else -.45
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); out = []
    for v in bm.verts:
        l = lim(v.co.x, v.co.y)
        if v.co.z < l - .075: out.append(v)
        elif v.co.z < l: v.co.z = l; v.co.x *= .985; v.co.y *= .985
        r2 = math.hypot(v.co.x, v.co.y)
        if v.co.z > h * .9: v.co.z = h * .9 + (v.co.z - h * .9) * .8
    bmesh.ops.delete(bm, geom=out, context="VERTS"); bm.to_mesh(o.data); bm.free()
    s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .05; return o
def arc(x0, z0, x1, z1, x2, z2, l=.05): return ((x0, fy(max(-.5, min(.5, x0)), z0) - l, z0), (x1, fy(max(-.5, min(.5, x1)), z1) - l - .04, z1), (x2, fy(max(-.5, min(.5, x2)), z2) - l + .02, z2))
def cheveux(n, m):
    R = random.Random(n)
    if n == "hm0": calotte(m, .46); meches([arc(-.10 + i * .06, .62, -.02 + i * .075, .66 - i * .01, .12 + i * .075, .44 - i * .035) for i in range(6)] + [arc(-.12 - i * .06, .62, -.24 - i * .06, .62, -.34 - i * .05, .40 - i * .05) for i in range(4)], m, .06)
    if n == "hm1": calotte(m, .52, 1.03, .02, bump=.09); meches([((R.uniform(-.4, .4), -.25, .60), (R.uniform(-.45, .45), -.42, .82), (R.uniform(-.55, .55), -.5, .62)) for i in range(26)], m, .06, 2)
    if n == "hm2": calotte(m, .56, 1.02, -.02, bump=.02); meches([((x * .9, -.30, .58), (x, -.50, .60), (x * 1.05, -.52, .46)) for x in [-.36 + i * .06 for i in range(13)]], m, .035)
    if n == "hm3": calotte(m, .62, 1.02, -.12, bump=.03); meches([((s * .50, -.12, .36 - i * .05), (s * .60, -.16, .22 - i * .05), (s * .58, -.12, .04 - i * .05)) for s in (-1, 1) for i in range(5)], m, .05)
    if n == "hm4": calotte(m, .44, 1.08, -.1, bump=.16); [blob((math.cos(a) * .5 * q, -.30 + .1 * math.sin(a * 3), .50 + .18 * math.sin(a) * q), (.11, .11, .10), m, i, .25, 2, 3) for i, (a, q) in enumerate([(k * .42, 1) for k in range(8)] + [(k * .7 + .3, .6) for k in range(4)])]
    if n == "hm5": calotte(m, .44, 1.05, -.30); meches([((s * .06, -.45, .60), (s * .42, -.52, .52), (s * .60, -.16, .02 - i * .05)) for s in (-1, 1) for i in range(5)] + [((s * .58, -.02, .1), (s * .68, .0, -.2), (s * .60, -.02, -.48 + i * .05)) for s in (-1, 1) for i in range(4)], m, .06)
    if n == "hf0": calotte(m, .46, 1.05, -.1); meches([((s * .02, -.42, .64), (s * .36, -.60, .56), (s * .60, -.10, .08 - i * .03)) for s in (-1, 1) for i in range(5)], m, .07); blob((0, .1, .80), (.22, .22, .19), m, 2, .1, 3)
    if n == "hf1": calotte(m, .46, 1.06, -.3); meches([((s * .02, -.42, .64), (s * .40, -.60, .52), (s * .64, -.08, -.1)) for s in (-1, 1) for i in range(3)], m, .08); [blob((s * (.60 - .02 * k), -.22 - .02 * k, -.22 - k * .13), (.085, .085, .085), m, k, .06, 2, 3) for s in (-1, 1) for k in range(6)]
    if n == "hf2": calotte(m, .44, 1.07, -.45, bump=.06); meches([((s * .08, -.42, .64), (s * .50, -.60, .50), (s * (.62 + .02 * i), -.10 + i * .04, -.62 - .04 * i)) for s in (-1, 1) for i in range(6)], m, .085)
    if n == "hf3": calotte(m, .48, 1.04, -.05, bump=.03); [prim("torus", (0, .0, .52), (1, 1, 1), m, (12, 0, 0), major_radius=.46, minor_radius=.075)]; [blob((math.cos(a) * .46, math.sin(a) * .46 - .02, .52 + .1 * -math.sin(a) * .2 + .03), (.10, .10, .08), m, i, .1, 2, 3) for i, a in enumerate([k * .42 for k in range(15)])]
    if n == "hf4": calotte(m, .40, 1.09, -.42, bump=.14); [blob((s * (.60 + .05 * math.sin(k * 2)), -.10 - .05 * (k % 2), .42 - k * .15), (.13, .13, .12), m, k, .25, 2, 3) for s in (-1, 1) for k in range(7)]; [blob((-.42 + k * .14, -.42, .60 - .10 * abs(k - 3) * .5), (.11, .10, .10), m, k + 9, .25, 2, 3) for k in range(7)]
    if n == "hf5": calotte(m, .42, 1.06, -.42, bump=.03); meches([((x * .8, -.36, .66), (x, -.60, .56), (x * 1.02, -.56, .30)) for x in [-.42 + i * .06 for i in range(15)]], m, .05); meches([((s * .56, -.12, .4), (s * .72, -.12, .0), (s * .56, -.16, -.40)) for s in (-1, 1) for i in range(4)], m, .09)
def barbe(n, m):
    R = random.Random(n + 40)
    if n == 0: meches([((s * .02, fy(.02, -.26) - .05, -.255), (s * .13, fy(.13, -.27) - .10, -.26 - i * .012), (s * .24, fy(.24, -.33) - .03, -.33 - i * .01)) for s in (-1, 1) for i in range(4)], m, .035)
    if n in (1, 2):
        L = [.12, .34][n - 1]
        for i in range([90, 120][n - 1]):
            x = R.uniform(-.52, .52); z = -.40 - .24 * (1 - (x / .56) ** 2) * R.random() + (abs(x) > .38) * R.uniform(.0, .34)
            if abs(x) < .19 and z > -.46: continue
            y = fy(x, z) - .01; meches([((x, y, z), (x * 1.02, y - .06, z - L * .4), (x * .82, y - .03 + .02 * n, z - L * R.uniform(.7, 1.1)))], m, .042, i, seg=5)
        barbe(0, m)
    if n == 3: meches([((x, fy(x, -.50) - .02, -.48), (x * .9, fy(x, -.6) - .09, -.62), (x * .5, -.42, -.80)) for x in [-.13 + i * .037 for i in range(8)]], m, .04); barbe(0, m)
def sourcils(i, m):
    t, a, dz = [(.017, -9, .02), (.028, -4, .015), (.012, -16, .035), (.034, -11, .01)][i]
    meches([((s * .115, fy(.11, .23) - .02, .235 + dz - math.radians(a) * .16), (s * .225, fy(.22, .28) - .035, .275 + dz), (s * .35, fy(.35, .24) - .02, .225 + dz + math.radians(a) * .16)) for s in (-1, 1)], m, t, seg=9)
def buste(m, w=.92, col="ouvert"):
    n = 30; k = 40; vv, ff = [], []
    prof = [(.20, -.70), (.30, -.76), (.46, -.82), (.66, -.90), (.82, -1.02), (.90, -1.20), (.92, -1.45), (.93, -1.9)]
    for r, z in prof:
        for b in range(k): q = b * 2 * math.pi / k; vv.append((math.cos(q) * r * w / .92, .10 + math.sin(q) * r * .52, z))
    for a in range(len(prof) - 1):
        for b in range(k): ff.append((a * k + b, a * k + (b + 1) % k, (a + 1) * k + (b + 1) % k, (a + 1) * k + b))
    return mesh(vv, ff, m)
def habit(n):
    """rouge = couleur principale, vert = couleur claire, bleu = accent"""
    A, B, C = mat("#d6d6d6", .85, "#c8c8c8", 7, .3, 34), mat("#f2ecdf", .85), mat("#8b6a3c", .5)
    yb = lambda x, z: .10 - .52 * math.sqrt(max(.01, .80 - x * x)) 
    if n in (0, 1): buste(A, 1.0 if n == 0 else .86)
    if n == 0:                                     # paysan : gilet et chemise
        v = [(-.17, -.50, -.80), (.17, -.50, -.80), (.10, -.62, -1.45), (-.10, -.62, -1.45)]; mesh(v, [(0, 3, 2, 1)], B); prim("torus", (0, .05, -.74), (1, .85, .7), B, (-14, 0, 0), major_radius=.27, minor_radius=.06); [prim("uv_sphere", (.0, -.63, -1.0 - i * .13), (.026, .02, .026), C) for i in range(3)]
        meches([((s * .2, -.40, -.80), (s * .26, -.55, -1.05), (s * .12, -.63, -1.5)) for s in (-1, 1)], A, .06)
    if n == 1:                                     # paysanne : fichu croise
        meches([((s * .55, -.10, -.84), (s * .30, -.60, -1.0), (-s * .16, -.62, -1.40)) for s in (-1, 1)], B, .20, seg=12); prim("uv_sphere", (0, -.72, -1.13), (.05, .03, .05), C)
    if n == 2:                                     # XIXe : redingote et cravate
        buste(A, 1.0); v = [(-.16, -.50, -.78), (.16, -.50, -.78), (.05, -.66, -1.5), (-.05, -.66, -1.5)]; mesh(v, [(0, 3, 2, 1)], B); prim("cylinder", (0, .05, -.70), (1, .88, 1), B, vertices=30, radius=.275, depth=.16); [blob((s * .10, -.36, -.76), (.10, .05, .065), C, s + 2, .1, 2, 3) for s in (-1, 1)]; blob((0, -.38, -.76), (.04, .04, .05), C, 1, .1, 2, 3)
        meches([((s * .24, -.30, -.74), (s * .36, -.62, -1.0), (s * .10, -.68, -1.55)) for s in (-1, 1)], A, .10, seg=10)
    if n == 3:                                     # XIXe : col montant, broche
        buste(A, .86); prim("cylinder", (0, .05, -.70), (1, .9, 1), A, vertices=30, radius=.26, depth=.22); prim("torus", (0, .05, -.585), (1, .9, .6), B, major_radius=.255, minor_radius=.035); prim("uv_sphere", (0, -.215, -.72), (.05, .03, .06), C); meches([((x * .6, -.38, -.86), (x, -.56, -1.05), (x, -.60, -1.5)) for x in (-.30, -.18, -.06, .06, .18, .30)], A, .022)
    if n == 4:                                     # XXe : veste et col de chemise
        buste(A, .98); v = [(-.17, -.46, -.76), (.17, -.46, -.76), (.0, -.66, -1.34)]; mesh(v, [(0, 2, 1)], B); mesh([(-.24, -.24, -.66), (-.03, -.47, -.84), (-.24, -.44, -.98)], [(0, 1, 2)], B); mesh([(.24, -.24, -.66), (.03, -.47, -.84), (.24, -.44, -.98)], [(2, 1, 0)], B)
        meches([((s * .30, -.18, -.72), (s * .40, -.60, -1.02), (s * .02, -.68, -1.42)) for s in (-1, 1)], A, .11, seg=10); prim("uv_sphere", (0.02, -.68, -1.46), (.03, .02, .03), C)
    if n == 5:                                     # aujourd'hui : pull a col rond
        buste(A, .94); prim("torus", (0, .04, -.76), (1, .85, .8), A, (-14, 0, 0), major_radius=.29, minor_radius=.055); [meches([((x, yb(x, 0) + .10, -1.0), (x, yb(x, 0) - .02, -1.2), (x, yb(x, 0), -1.6))], B, .018) for x in (-.30, -.15, 0, .15, .30)]
def coiffe(n):
    A, B = mat("#d6d6d6", .85, "#c8c8c8", 7, .3, 34), mat("#efe6d4", .8)
    if n == 0: prim("cylinder", (0, .0, .50), (1.0, 1, 1), A, (8, 0, 0), vertices=48, radius=.98, depth=.035); prim("cone", (0, .02, .72), (1, 1, 1), A, (4, 0, 0), vertices=48, radius1=.56, radius2=.46, depth=.42); prim("torus", (0, .01, .56), (1, 1, 1), B, (7, 0, 0), major_radius=.555, minor_radius=.035)
    if n == 1: o = calotte(A, .38, 1.12, -.2, bump=.03); [blob((-.46 + i * .092, -.40 - .2 * math.cos((i - 5) * .3), .40 - .012 * (i - 5) ** 2), (.06, .05, .06), B, i, .1, 2, 3) for i in range(11)]
    if n == 2: blob((0, -.02, .62), (.66, .66, .20), A, 2, .06, 1.2); prim("cylinder", (0, -.50, .47), (1, .8, 1), A, (14, 0, 0), vertices=32, radius=.36, depth=.035)
    if n == 3: calotte(A, .40, 1.10, -.45, bump=.02); meches([((s * .56, -.22, .1), (s * .60, -.34, -.4), (s * .05, -.36, -.78)) for s in (-1, 1)], A, .10, seg=10); blob((0, -.42, -.78), (.09, .07, .08), A, 1, .2, 2, 3)
def rides(n):
    m = mat("#6b4a40", .9)
    if n == 0: L = [((s * .15, -.27, 0), (s * .23, -.33, .01), (s * .25, -.42, 0)) for s in (-1, 1)]
    else: L = [((s * .33, .05, 0), (s * .37, .03, 0), (s * .42, -.0, 0)) for s in (-1, 1)] + [((s * .33, .10, 0), (s * .38, .10, 0), (s * .43, .08, 0)) for s in (-1, 1)] + [((-.22, z, 0), (0, z + .03, 0), (.22, z, 0)) for z in (.40, .47)] + [((s * .16, .0, 0), (s * .22, -.02, 0), (s * .29, .01, 0)) for s in (-1, 1)]
    meches([tuple((p[0], fy(p[0], p[1]) - .002, p[1]) for p in q) for q in L], m, .008)
PA = {}
for i in range(5): PA["tete%d" % i] = lambda i=i: (tete(i, sk()), oreilles(i, sk()), cou(sk()))
for i in range(6): PA["nez%d" % i] = lambda i=i: nez(i, sk())
for i in range(5): PA["oeil%d" % i] = lambda i=i: yeux(i); PA["bou%d" % i] = lambda i=i: bouche(i)
PA["ferme"] = lambda: yeux(0, "ferme")
for i in range(4): PA["sour%d" % i] = lambda i=i: sourcils(i, hm()); PA["barbe%d" % i] = lambda i=i: barbe(i, hm()); PA["chap%d" % i] = lambda i=i: coiffe(i)
for i in range(6): PA["hm%d" % i] = lambda i=i: cheveux("hm%d" % i, hm()); PA["hf%d" % i] = lambda i=i: cheveux("hf%d" % i, hm()); PA["hab%d" % i] = lambda i=i: habit(i)
PA["rides0"], PA["rides1"] = lambda: rides(0), lambda: rides(1)
names = sorted(PA)
if "/" in WHAT: k, n = map(int, WHAT.split("/")); names = names[k::n]
else: names = [n for n in names if n.startswith(tuple(WHAT.split(",")))]
for n in names:
    s = reset(int(os.environ.get("SPP", 24)))
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1); bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = .55
    for e_, rot, a in ((2.6, (62, -38, -14), .35), (.7, (70, 50, 10), .5)):
        l = bpy.data.lights.new("s", "SUN"); l.energy, l.angle = e_, a; o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(q) for q in rot]; bpy.context.collection.objects.link(o)
    camera(WD, WD, 0, -.18, PXP, TT); PA[n]()
    if not n.startswith("tete"):                    # la tete recoit l'ombre sans etre dessinee
        h = tete(0, mat("#808080")); c = [h]; cou(mat("#808080")); c.append(bpy.context.object)
        for o in c: o.is_shadow_catcher = True
        if n.startswith(("h", "chap")) :
            for o in c: o.is_shadow_catcher, o.is_holdout = (False, False) if False else (True, False)
    render("%s/%s.png" % (OUT, n))
