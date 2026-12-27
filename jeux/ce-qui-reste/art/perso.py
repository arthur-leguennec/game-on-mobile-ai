"""Personnages : marionnettes sculptées (peau, mèches, étoffes, mains), posables. Regardent vers -y."""
from lib import *
import mathutils
SKIN = (.80, .47, .33); PALE = (.84, .56, .43); INK = (.02, .014, .014)
BRUN = (.075, .032, .018); ROUX = (.52, .13, .025); AUBURN = (.30, .085, .025); GRIS = (.42, .40, .40); BLANC = (.80, .79, .77); BLOND = (.58, .33, .10); NOIR = (.022, .014, .012); CENDRE = (.44, .33, .22)
V3 = Vector


def blob(parts, m, vox=.014, it=6, disp=0, dscale=.2):
    """Fond plusieurs volumes en une seule matière lisse."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new("r", "REMESH"); r.mode = 'VOXEL'; r.voxel_size = vox; r.use_smooth_shade = True
    s = o.modifiers.new("s", "SMOOTH"); s.iterations = it; s.factor = .5
    if disp:
        t = bpy.data.textures.new("t", "CLOUDS"); t.noise_scale = dscale; d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = disp; d.mid_level = .5
    o.data.materials.clear(); o.data.materials.append(m); return o


def tissu(col, col2=None, pat=None, scale=5, sheen=.35, rough=.85, bump=.25, fils=130):
    """Étoffe : trame, léger velours aux bords, nuances."""
    k = ('tissu', col, col2, pat, scale, sheen, rough, bump, fils)
    if k in MC:
        try: MC[k].name; return MC[k]
        except ReferenceError: pass
    m = bpy.data.materials.new("t"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; I = b.inputs; N = nt.nodes.new; L = nt.links.new
    I["Roughness"].default_value = rough; I["Sheen Weight"].default_value = sheen; I["Sheen Roughness"].default_value = .4
    tc = N("ShaderNodeTexCoord"); no = N("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 5; no.inputs["Detail"].default_value = 6; L(tc.outputs["Object"], no.inputs["Vector"])
    ma = N("ShaderNodeMapRange"); ma.inputs[3].default_value = .72; ma.inputs[4].default_value = 1.2; L(no.outputs["Fac"], ma.inputs[0])
    mx = N("ShaderNodeVectorMath"); mx.operation = 'SCALE'; L(ma.outputs[0], mx.inputs["Scale"])
    if pat:
        r = N("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].color, e[1].color = (*col, 1), (*col2, 1)
        if pat == 'raie': t = N("ShaderNodeTexWave"); t.bands_direction = 'Z'; t.inputs["Scale"].default_value = scale; e[0].position, e[1].position = .5, .56; L(tc.outputs["Object"], t.inputs["Vector"]); L(t.outputs["Fac"], r.inputs[0])
        elif pat == 'pois': t = N("ShaderNodeTexVoronoi"); t.inputs["Scale"].default_value = scale; t.inputs["Randomness"].default_value = .35; e[0].color, e[1].color = (*col2, 1), (*col, 1); e[0].position, e[1].position = .20, .24; L(tc.outputs["Object"], t.inputs["Vector"]); L(t.outputs["Distance"], r.inputs[0])
        else:
            a = N("ShaderNodeTexWave"); a.bands_direction = 'X'; a.inputs["Scale"].default_value = scale; c = N("ShaderNodeTexWave"); c.bands_direction = 'Z'; c.inputs["Scale"].default_value = scale; ad = N("ShaderNodeMath"); ad.operation = 'ADD'; L(tc.outputs["Object"], a.inputs["Vector"]); L(tc.outputs["Object"], c.inputs["Vector"]); L(a.outputs["Fac"], ad.inputs[0]); L(c.outputs["Fac"], ad.inputs[1]); h = N("ShaderNodeMath"); h.operation = 'MULTIPLY'; h.inputs[1].default_value = .5; L(ad.outputs[0], h.inputs[0]); L(h.outputs[0], r.inputs[0]); e[0].position, e[1].position = .35, .85
        L(r.outputs[0], mx.inputs[0])
    else: mx.inputs[0].default_value = col
    L(mx.outputs[0], I["Base Color"])
    w = N("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = fils; w.inputs["Detail"].default_value = 2; L(tc.outputs["Object"], w.inputs["Vector"]); f = N("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = 7; L(tc.outputs["Object"], f.inputs["Vector"])
    ad2 = N("ShaderNodeMath"); ad2.operation = 'MULTIPLY_ADD'; ad2.inputs[1].default_value = .12; L(w.outputs["Fac"], ad2.inputs[0]); L(f.outputs["Fac"], ad2.inputs[2])
    bp = N("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump * 1.6; bp.inputs["Distance"].default_value = .05; L(ad2.outputs[0], bp.inputs["Height"]); L(bp.outputs["Normal"], I["Normal"])
    MC[k] = m; return m


def peau(col, joues=None, r=.26, fard=.55):
    """Peau translucide ; joues = centres des rougeurs."""
    m = bpy.data.materials.new("p"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; I = b.inputs; N = nt.nodes.new; L = nt.links.new
    I["Roughness"].default_value = .48; I["Subsurface Weight"].default_value = .28; I["Subsurface Radius"].default_value = (.10, .035, .02); I["Subsurface Scale"].default_value = .35; I["Coat Weight"].default_value = .06
    prev = N("ShaderNodeRGB"); prev.outputs[0].default_value = (*col, 1); prev = prev.outputs[0]
    g = N("ShaderNodeNewGeometry")
    for p, k, c in joues or ():
        d = N("ShaderNodeVectorMath"); d.operation = 'DISTANCE'; d.inputs[1].default_value = p; L(N("ShaderNodeTexCoord").outputs["Object"], d.inputs[0])
        mr = N("ShaderNodeMapRange"); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs[1].default_value = r * k; mr.inputs[2].default_value = 0; mr.inputs[3].default_value = 0; mr.inputs[4].default_value = fard; L(d.outputs["Value"], mr.inputs[0])
        x = N("ShaderNodeMix"); x.data_type = 'RGBA'; L(mr.outputs[0], x.inputs[0]); L(prev, x.inputs[6]); x.inputs[7].default_value = (*c, 1); prev = x.outputs[2]
    L(prev, I["Base Color"]); return m


def poil(col, k=0):
    key = ('poil', col, k)
    if key in MC:
        try: MC[key].name; return MC[key]
        except ReferenceError: pass
    f = (1, .78, 1.28, .9)[k]; m = mat(tuple(min(1, v * f) for v in col), .42, bump=.0); m = m.copy(); b = m.node_tree.nodes["Principled BSDF"].inputs; b["Specular IOR Level"].default_value = .45; b["Sheen Weight"].default_value = .15; MC[key] = m; return m


def meche(P, r, col, i=0, tap=(1, 1.05, .9, .55, .12)):
    n = len(P); t = [tap[min(len(tap) - 1, round(j / (n - 1) * (len(tap) - 1)))] for j in range(n)]
    o = tube(P, r, poil(col, i % 4), taper=t); o.data.bevel_resolution = 3; o.data.resolution_u = 6; return o


def cheveux(c, r, col, style='court', seed=1, chapeau=False):
    """Mèches couchées sur le crâne puis tombantes. c = centre de la tête."""
    rd = random.Random(seed); cx, cy, cz = c
    def P(th, ph, k=1.08):   # th : 0 = face, ph : 0 = sommet
        return V3((cx + math.sin(th) * math.sin(ph) * r * k * .97, cy - math.cos(th) * math.sin(ph) * r * k + r * .03, cz + math.cos(ph) * r * k * 1.04))
    D = math.radians
    lim = dict(court=(50, 92, 128, 0), gomina=(46, 88, 126, 0), chignon=(33, 84, 120, 0), carre=(50, 100, 118, .62), long=(50, 100, 120, 1.35), tresses=(42, 90, 125, 0), couettes=(43, 90, 125, 0), boucles=(50, 105, 130, 0), frange=(72, 100, 118, .62), rare=(20, 0, 0, 0))[style]
    if chapeau: r *= .985
    base = ball((cx, cy + r * .10, cz + r * .11), r * 1.015, poil(col, 1), (.99, .985, 1.0))
    # la calotte ne descend pas sur le visage
    me = base.data; import bmesh; bm = bmesh.new(); bm.from_mesh(me)
    kill = [v for v in bm.verts if (v.co.y < 0 and v.co.z < r * (.70 if style in ('chignon', 'tresses', 'couettes') else .56) + (.10 * r if 0 else 0) - max(0, abs(v.co.x) - r * .5) * 1.5) or (v.co.z < -r * .75)]
    bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(me); bm.free()
    if style == 'boucles':
        for k in range(150):
            th = rd.uniform(-math.pi, math.pi); a = abs(th) / math.pi; mx = 50 + 78 * min(1, a * 1.9); ph = D(rd.uniform(0, 1) ** .6 * mx); p = P(th, ph, 1.10 + rd.uniform(0, .13)); q = rd.uniform(.055, .085) * r / .26
            n = (p - V3(c)).normalized(); t = n.cross(V3((rd.random(), rd.random(), rd.random()))).normalized(); u = n.cross(t)
            meche([p + (t * math.cos(w) + u * math.sin(w)) * q * (1 - .1 * j) + n * (j * .008) for j, w in enumerate([j * 1.15 for j in range(7)])], .021 * r / .26, col, k, (.8, 1, 1, .8, .3))
        return
    if style == 'rare':
        return
    if style in ('tresses', 'couettes'):   # raie au milieu : mèches du sommet vers les côtés
        for i in range(30):
            sg = 1 if i % 2 else -1; f0 = (i // 2 + .5) / 15; an = D(-46 + 150 * f0); d0 = V3((sg * .035, -math.cos(math.pi / 2 - an) * 1.0 if 0 else -math.sin(-an + 0) * 1.0, math.cos(an))) if 0 else V3((sg * .04, math.sin(an), math.cos(an)))
            b_ = V3((sg * .98, math.sin(an) * .30 + .08, -.10 if style == 'tresses' else .38)).normalized(); L_ = [V3((cx, cy + r * .06, cz + r * .08)) + d0.normalized().lerp(b_, j / 5).normalized() * r * (1.03 + .05 * math.sin(j / 5 * 3.14)) for j in range(6)]; meche(L_, .036 * r / .26, col, 200 + i, (.8, 1.1, 1.15, 1, .7))
    fr, sd, bk, hang = lim; n = 84; part = -.38 if style in ('court', 'gomina', 'carre', 'long', 'frange') else 0
    for i in range(n):
        th = -math.pi + (i + .5) / n * math.tau; a = abs(th) / math.pi
        mx = fr + (sd - fr) * min(1, a / .42) if a < .42 else sd + (bk - sd) * (a - .42) / .58
        k = rd.uniform(-1, 1); q = 1.07 + .035 * rd.random()
        if style in ('chignon', 'tresses', 'couettes'):   # tirés vers l'arrière
            if style == 'chignon': but = P(math.pi, D(38), 1.12)
            elif style == 'couettes': but = P((1 if th > 0 else -1) * 1.75, D(64), 1.12)
            else: but = P((1 if th > 0 else -1) * 1.72, D(104), 1.08)
            s = P(th, D(mx + 2 * k), 1.035); L_ = []
            for j in range(6): f = j / 5; m_ = s.lerp(but, f) - V3((cx, cy, cz)); L_.append(V3((cx, cy, cz)) + m_.normalized() * r * (1.045 + .07 * math.sin(f * 3.14)))
            meche(L_, .031 * r / .26, col, i, (.25, .85, 1.1, .95, .7)); continue
        if chapeau and a < .22: continue
        # raie de côté : départ décalé, balayage
        s0 = part * r; tw = (.55 if style in ('court', 'gomina') else .16) * (1 if math.sin(th) * 1 + .25 > 0 else -1) * (1 - a * .6); L_ = []; m = 6
        for j in range(m):
            f = j / (m - 1); p0 = 2 if not chapeau else min(62, mx - 12); ph = D(p0 + (mx + 5 * k - p0) * f); t2 = th - tw * (1 - f); p = P(t2, ph, q + (.05 * math.sin(f * 3.14) if style != 'gomina' else .01)); p.x += s0 * (1 - f) ** 2 * (not chapeau); L_.append(p)
        if style == 'court' and a < .25: L_[-1] += V3((.02 * k, -.015, .015)); 
        if hang and a > .2:
            e = L_[-1]; ho = hang * r * (1 + .05 * k); nn = 4 if hang < 1 else 6; w = rd.uniform(0, 6)
            for j in range(1, nn + 1):
                f = j / nn; out = .06 * math.sin(f * 2.6) * (1 if hang < 1 else .6); d = V3((math.sin(th), -math.cos(th), 0)); wave = .022 * math.sin(f * 7 + w) if hang > 1 else 0
                L_.append(e + d * (out - (.055 * f * f if hang < 1 else .02 * f)) + V3((wave, wave, -ho * f)))
        meche(L_, (.034 if style != 'long' else .036) * r / .26, col, i, (.45, 1.15, 1, .6, .12))
    S = r / .26
    if style == 'chignon':
        b = P(math.pi, D(36), 1.3)
        for k in range(16): a0 = k * .4; R = .105 * S; meche([b + V3((R * math.cos(a0 + w) * (1 - w * .12), .03 * math.sin(w * 2), R * math.sin(a0 + w) * (1 - w * .12))) + V3((0, .02 * (k % 3), .012 * (k % 2))) for w in (0, .6, 1.2, 1.8, 2.4)], .036 * S, col, k, (.4, 1, 1, .8, .3))
        ball(b, .085 * S, poil(col, 1))
    if style == 'couettes':
        for d in (-1, 1):
            b = P(d * 1.75, D(62), 1.12); ball(b, .05 * S, mat((.70, .05, .04), .5), (1.1, 1, 1))
            for k in range(13): a0 = k * .48; o = V3((d * .11 + .03 * math.cos(a0), .05 * math.sin(a0), .015)) * S; meche([b, b + o * .8 + V3((0, 0, .03)) * S, b + o * 1.25 + V3((d * .02, 0, -.08)) * S, b + o * 1.15 + V3((d * .03 * math.cos(k), .02 * math.sin(k), -.22)) * S], .036 * S, col, k, (.7, 1.1, 1, .6, .12))
    if style == 'tresses':
        for d in (-1, 1):
            b = P(d * 1.45, D(100), 1.10); 
            for k in range(9): z = -k * .062 * S; x = .022 * S * (1 if k % 2 else -1); w = 1 - k * .035; ball((b.x + d * .02 * k * .3 + x, b.y - .04 - .012 * k * (1 if k < 5 else .4), b.z + z), .052 * S * w, poil(col, k % 3), (1.0, .85, 1.05), (0, 28 if k % 2 else -28, 0), seg=16)
            e = V3((b.x + d * .06, b.y - .10, b.z - .60 * S)); ball(e, .038 * S, mat((.12, .28, .60), .5)); [meche([e, e + V3((.02 * math.cos(q), .02 * math.sin(q), -.05)) * S, e + V3((.015 * math.cos(q), .015 * math.sin(q), -.11)) * S], .018 * S, col, q) for q in range(5)]
            for q in (-1, 1): torus(e + V3((q * .034, -.02, .0)), .024, .012, mat((.12, .28, .60), .5), (70, 0, q * 20), (1.2, 1, .7))


def tete(c, r, col=SKIN, age=0, homme=False, yeux='ouvert', bouche=.4, sourcil=0, must=None, lunettes=None, levres=None, hairc=BRUN, regard=0, joue=1.0, nez=1.0, incl=0, parle=0, barbe=None, enfant=0, larme=0):
    """incl : inclinaison de la tête en degrés (repris par l'appelant)."""
    x, y, z = c; S = r / .26; J = [((x + d * r * .52, y - r * .80, z - r * .30), .52, (.72, .20, .14)) for d in (-1, 1)] + [((x, y - r * 1.12, z - r * .14), .30, (.74, .24, .17))]
    m = peau(col, J, r, .55 if not homme else .42)
    A = [ball(c, r, m, (.93, .95, 1.0)), ball((x, y - r * .12, z - r * .34), r * .72, m, (.98 * joue, .96, .84)), ball((x, y - r * .50, z - r * .70), r * (.30 if homme else .24), m, (1.15 if homme else 1, .9, .7))]
    for d in (-1, 1):
        A.append(ball((x + d * r * .46, y - r * .52, z - r * .30), r * (.31 if homme else .345), m, (1, .92, .9)))              # pommettes
        A.append(ball((x + d * r * .95, y + r * .06, z - r * .06), r * .21, m, (.45, .8, 1.15), (0, d * 8, d * 18)))    # oreilles
    A += [ball((x, y - r * (1.0 if not enfant else .97), z - r * .15), r * .155 * nez, m, (1, 1.0, .88)), ball((x, y - r * .92, z + r * .02), r * .10 * nez, m, (.75, .9, 2.0))]
    if homme: A.append(ball((x, y - r * .74, z + r * .26), r * .26, m, (1.7, .7, .45)))
    blob(A, m, .011 * S, 7)
    i = mat(INK, .12, bump=0, coat=1); wh = mat((1, 1, 1), 1, emit=2.2, bump=0); ex, ez = r * .34, z + r * .075; ey = y - r * .885; lid = mat(tuple(v * k for v, k in zip(col, (.52, .36, .33))), .6, bump=0); cil = mat((.03, .014, .012), .6, bump=0)
    for d in (-1, 1):
        X = x + d * ex
        if yeux == 'ouvert' or yeux == 'bas':
            h = 1.35 if yeux == 'ouvert' else .85; ball((X + regard * .012, ey, ez - (.0 if h > 1 else .012)), r * .098 * (1.18 if enfant else 1), i, (.88, .55, h), seg=20)
            ball((X + .022 * S * .7 + regard * .012, ey - r * .065, ez + r * .055), r * .023, wh, seg=8)
            tube([(X - r * .13, ey + r * .035, ez + r * .055), (X, ey - r * .035, ez + r * .145 * (1 if h > 1 else .6)), (X + r * .13, ey + r * .035, ez + r * .055)], r * .021, cil)
            if age: tube([(X - r * .12, ey + r * .02, ez - r * .15), (X, ey - r * .03, ez - r * .19), (X + r * .12, ey + r * .02, ez - r * .15)], r * .012, lid)
        else:
            s = 1 if yeux == 'rire' else -1; tube([(X - r * .13, ey + r * .03, ez - s * r * .02), (X, ey - r * .03, ez + s * r * .055), (X + r * .13, ey + r * .03, ez - s * r * .02)], r * .024, cil)
        if larme:                                                          # une larme sur la joue, l'autre au bord de l'oeil
            eau = mat((.86, .93, 1), .04, bump=0, coat=1, emit=.35); q = -.44 if d < 0 else -.17
            ball((X + d * r * .05, y - r * (.90 if d > 0 else .87), z + r * q), r * .034, eau, (.9, .55, 1.35)); tube([(X + d * r * .04, y - r * .915, ez - r * .10), (X + d * r * .05, y - r * .905, z + r * q)], r * .010, eau)
        b0, b1 = (sourcil * r * .10, -sourcil * r * .02) ; zz = z + r * (.33 if not enfant else .30)
        bc = tuple(v * .8 for v in hairc) if sum(hairc) < 1.6 else (.55, .54, .53)
        tube([(X - d * r * .15, y - r * .90, zz + b0), (X, y - r * .915, zz + r * .055), (X + d * r * .18, y - r * .80, zz + b1)], r * (.038 if homme else .024), poil(bc), taper=[.9, 1.1, .3])
        if age:
            for q in range(2): tube([(X + d * r * .20, y - r * .76, ez - r * (.02 + .07 * q)), (X + d * r * .32, y - r * .66, ez + r * (.03 - .11 * q))], r * .010, lid)
            tube([(x + d * r * .18, y - r * .95, z - r * .24), (x + d * r * .30, y - r * .90, z - r * .38), (x + d * r * .32, y - r * .84, z - r * .50)], r * .013, lid)
    if age > 1:
        for q in range(2): tube([(x - r * .3, y - r * .86, z + r * (.50 + .09 * q)), (x, y - r * .93, z + r * (.52 + .09 * q)), (x + r * .3, y - r * .86, z + r * (.50 + .09 * q))], r * .009, lid)
    lv = mat(levres or tuple(v * k for v, k in zip(col, (.72, .42, .38))), .4, bump=0); mz = z - r * .50; w = r * (.20 if not enfant else .16)
    if parle: ball((x, y - r * .82, mz), r * .10, mat((.13, .02, .02), .5, bump=0), (1.25, .6, .8 * parle)); torus((x, y - r * .865, mz), r * .10, r * .022, lv, (90, 0, 0), (1.25, .9 * parle, 1))
    elif not must or bouche: tube([(x - w, y - r * .80, mz + bouche * r * .09), (x - w * .4, y - r * .875, mz - bouche * r * .02), (x + w * .4, y - r * .875, mz - bouche * r * .02), (x + w, y - r * .80, mz + bouche * r * .09)], r * .026, lv, taper=[.6, 1.1, 1.1, .6])
    if must:
        for d in (-1, 1):
            for k in range(6): meche([V3((x + d * r * .03, y - r * .93, z - r * (.29 + .012 * k))), V3((x + d * r * (.18 + .012 * k), y - r * (.98 - .01 * k), z - r * (.31 + .022 * k))), V3((x + d * r * (.36 + .01 * k), y - r * .80, z - r * (.36 + .03 * k)))], r * .062, must, k, (.8, 1.2, .3))
    if barbe:
        pass
    if lunettes:
        g = mat(lunettes, .25, bump=0, coat=.6)
        for d in (-1, 1): torus((x + d * ex * 1.03, y - r * 1.0, ez), r * .225, r * .026, g, (90, 0, 0)); tube([(x + d * (ex + r * .24), y - r * .96, ez + r * .03), (x + d * r * .88, y - r * .3, ez + r * .05), (x + d * r * .96, y + r * .05, ez + r * .02)], r * .02, g); cyl((x + d * ex * 1.03, y - r * 1.0, ez), r * .21, .004, mat((.9, .95, 1), .03, alpha=.03, bump=0), rot=(90, 0, 0))
        tube([(x - r * .11, y - r * 1.02, ez + r * .03), (x, y - r * 1.05, ez + r * .07), (x + r * .11, y - r * 1.02, ez + r * .03)], r * .022, g)
    return m


def main_(p, dirv, m, s=1, cote=1):
    """Main : paume, doigts réunis, pouce. dirv = direction des doigts."""
    p = V3(p); d = V3(dirv).normalized(); u = d.cross(V3((0, 0, 1))); u = u.normalized() if u.length > .1 else V3((1, 0, 0)); A = [ball(p, .052 * s, m, seg=16)]
    for k in range(4): o = u * (k - 1.5) * .021 * s; A.append(tube([p + o, p + o + d * .055 * s, p + o * .9 + d * (.100 - .008 * abs(k - 1.3)) * s + V3((0, 0, -.012))], .0155 * s, m))
    A.append(tube([p - u * cote * .03 * s, p - u * cote * .065 * s + d * .035 * s, p - u * cote * .062 * s + d * .072 * s], .017 * s, m)); return blob(A, m, .008, 3)


def manche(P, r, m, tap=(1.15, 1, .82), mp=None, poignet=None, court=False):
    P = [V3(p) for p in P]; o = tube(P, r, m, taper=list(tap)); o.data.resolution_u = 10; o.data.bevel_resolution = 6; TOR.setdefault(m.name, [m, []])[1].append(o)
    if poignet: torus(P[-1], r * tap[-1] * .92, .014, poignet, tuple(math.degrees(a) for a in (P[-1] - P[-2]).to_track_quat('Z', 'Y').to_euler()))


def jupe_(z0, z1, r0, r1, m, plis=14, amp=.07, sy=.86, c=(0, 0), ourlet=None):
    """Jupe plissée : r0 en haut (z1), r1 en bas (z0)."""
    n, k = 128, 16; V, F = [], []
    for j in range(k + 1):
        f = j / k; z = z1 + (z0 - z1) * f; R = r0 + (r1 - r0) * (f ** .8) + .012 * math.sin(f * 3.1)
        for i in range(n):
            a = i / n * math.tau; w = 1 + amp * f * math.sin(a * plis + .8 * math.sin(a * 3)) + .012 * f * math.sin(a * 5 + 1); V.append((c[0] + R * w * math.cos(a), c[1] + R * w * math.sin(a) * sy, z + .012 * f * math.sin(a * plis)))
    for j in range(k):
        for i in range(n): q = (i + 1) % n; F.append((j * n + i, (j + 1) * n + i, (j + 1) * n + q, j * n + q))
    me = bpy.data.meshes.new("j"); me.from_pydata(V, [], F); o = link(bpy.data.objects.new("j", me)); fin(o, m); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .018; return o


TOR = {}
def torse(z0, z1, R, m, sy=.72, c=(0, 0), disp=.012):
    """R = rayons de bas en haut."""
    n = len(R); o = lathe((c[0], c[1], 0), [(.001, z0)] + [(r, z0 + (z1 - z0) * i / (n - 1)) for i, r in enumerate(R)] + [(.001, z1 + .02)], m, 48, sc=(1, sy, 1)); TOR.setdefault(m.name, [m, []])[1].append(o); return o
def coudre():
    """Réunit torse et manches d'une même étoffe, plis compris."""
    for m, L_ in TOR.values(): blob(L_, m, .012, 7, .014, .11)
    TOR.clear()


def soulier_(x, y, m, s=1, talon=.0, rot=0, semelle=(.03, .02, .015), z0=0):
    a = math.radians(rot); f = lambda dx, dy, z: (x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a), z + z0)
    blob([ball(f(0, -.095 * s, .055), .072 * s, m, (.86, 1.35, .72), (0, 0, rot)), ball(f(0, .03 * s, .07 + talon), .062 * s, m, (.86, 1.2, .95), (0, 0, rot)), ball(f(0, -.03 * s, .065 + talon * .5), .06 * s, m, (.86, 1.3, .8), (0, 0, rot))], m, .010, 4); ball(f(0, -.05 * s, .012), .15 * s, mat(semelle, .6), (.43, 1.0, .09), (0, 0, rot))


class Perso:
    """Construit un corps complet. Les dimensions découlent de la taille et du rayon de la tête."""
    def __init__(s, h=1.75, r=.25, homme=False, gros=1.0, ep=None, assis=False, z0=0):
        s.h, s.r, s.homme, s.g, s.assis = h, r, homme, gros, assis; s.nk = h - r * 2.06; s.hip = s.nk * (.50 if homme else .52); s.ep = (ep or (.225 if homme else .175)) * gros; s.cz = h - r * 1.03
        s.sol = max(-s.hip, -.50) + .02
        if assis: d = s.hip - .06; s.nk -= d; s.cz -= d; s.hz = .06
        else: s.hz = s.hip
    def tete(s, cheve=None, hc=BRUN, incl=0, tourne=0, baisse=0, col=SKIN, chapeau=None, dec=(0, 0), **k):
        av = set(bpy.data.objects); s.c = V3((0, -.02, s.cz)); s.mp = tete(s.c, s.r, col, homme=s.homme, hairc=hc, **k)
        if cheve: cheveux(s.c, s.r, hc, cheve, chapeau=bool(chapeau))
        if chapeau: chapeau(s.c, s.r)
        e = bpy.data.objects.new("pivot", None); link(e); e.location = (0, 0, s.nk); bpy.context.view_layer.update()
        for o in set(bpy.data.objects) - av - {e}: o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
        e.rotation_euler = [math.radians(a) for a in (baisse, incl, tourne)]; e.location = (dec[0], dec[1], s.nk)
        n = s.nk; blob([tube([(0, .01, n - .12), (0, 0, n + .02), (dec[0] * .7, -.01 + dec[1] * .7, n + s.r * .45)], .066 if s.homme else .052, s.mp)], s.mp, .012, 2)
    def jambes(s, m, chauss, ecart=.105, bouffe=1.0, bas=None, court=0, pieds=(0, 0), talon=0, sch=1.0):
        """pantalon : m ; bas : jambes nues ou bas jusqu'à la hauteur court"""
        A = []; hz = s.hip; e = ecart * s.g
        if s.assis:
            hz = .06
            for d in (-1, 1): A.append(tube([(d * e, .0, hz + .04), (d * e * 1.15, -.20, hz + .055), (d * e * 1.15, -.36, hz + .03), (d * e * 1.1, -.40, hz - .10), (d * e, -.40, s.sol + .09)], .088 * bouffe, m, taper=[1.15, 1.08, .98, .9, .78]))
        else:
            for d in (-1, 1): A.append(tube([(d * e * .85, .0, hz + .03), (d * e, -.012, hz * .55), (d * e * 1.05, 0, .09)], .092 * bouffe * (s.g * .5 + .5), m, taper=[1.15, .98, .84]))
        A.append(ball((0, .01, hz + .06), .165 * s.g, m, (1.1, .82, .72))); blob(A, m, .014, 4, .016, .09)
        for i, d in enumerate((-1, 1)):
            if s.assis: soulier_(d * e, -.40, mat(chauss, .3, coat=.4), sch, talon, d * 9, z0=s.sol)
            else: soulier_(d * (e + .01) , -.01, mat(chauss, .3, coat=.4), sch, talon, d * 9 + pieds[i])
    def mollets(s, m, chauss, ecart=.075, z1=.5, talon=.03, sch=.86, sock=None):
        for d in (-1, 1):
            e = ecart * s.g
            if s.assis: b = s.sol; tube([(d * e, -.40, .02), (d * e, -.40, b * .5), (d * e, -.39, b + .07)], .05, m, taper=[1, 1.02, .68]); soulier_(d * e, -.39, mat(chauss, .28, coat=.5), sch, talon, d * 10, z0=b)
            else: tube([(d * e, .0, z1), (d * e, .012, z1 * .55), (d * e, .0, .07)], .052 * sch / .86, m, taper=[1, 1.08, .68]); soulier_(d * e, .0, mat(chauss, .28, coat=.5), sch, talon, d * 10)
            if sock and not s.assis: tube([(d * e, .008, .17), (d * e, .0, .07)], .05, sock, False)
    def bras(s, g, d_, m, r=.062, poignet=None, nu=0, doigts=((0, -1, -.3), (0, -1, -.3)), main=1.0):
        """g, d_ : (coude, main) pour le bras gauche (x<0) et droit."""
        for (el, ha), sg, dg in ((g, -1, doigts[0]), (d_, 1, doigts[1])):
            sh = V3((sg * (s.ep - .028), .0, s.nk - .118)); el, ha = V3(el), V3(ha); q = el.lerp(ha, .86); k = s.g * .5 + .5
            if nu:   # manche courte puis bras nu
                mm = sh.lerp(el, .55); tube([sh, sh.lerp(el, .5), el, q], .044 * k, s.mp, taper=[1, 1, .95, .75]); manche([sh, sh.lerp(mm, .5), mm + V3((sg * .01, 0, 0))], r * 1.12 * k, m, (1.05, 1.15, 1.12))
            else: manche([sh, sh.lerp(el, .55) + V3((sg * .012, 0, 0)), el, el.lerp(ha, .5), q], r * k, m, (1.15, 1.1, 1.0, .92, .80), poignet=poignet)
            main_(ha, dg, s.mp, main * (1.06 if s.homme else .92), sg); TOR[m.name][1].append(ball(sh + V3((-sg * .012, 0, -.004)), r * 1.12 * k, m, (1, .95, 1)))
    # poses courantes : points relatifs à la taille
    def pose(s, n):
        e, k, h = s.ep, s.nk, s.hz
        return {'long': lambda d: ((d * (e + .055), .02, k * .72 if not s.assis else k - .40), (d * (e + .045), -.05, h - .02 if not s.assis else .14)),
                'hanche': lambda d: ((d * (e + .15), .03, k - .36), (d * (e - .015), -.12, h + .10)),
                'ventre': lambda d: ((d * (e + .07), .0, k - .38), (d * .055, -.20, k - .42)),
                'offre': lambda d: ((d * (e + .05), -.03, k - .36), (d * .10, -.33, k - .34)),
                'leve': lambda d: ((d * (e + .16), -.06, k - .16), (d * (e + .20), -.12, k + .16)),
                'poche': lambda d: ((d * (e + .09), .04, k - .34), (d * (e + .0), -.06, h + .04)),
                'dos': lambda d: ((d * (e + .10), .06, k - .34), (d * .06, .17, k - .42)),
                'menton': lambda d: ((d * (e + .02), -.12, k - .32), (d * .06, -.25, k - .04)),
                'genou': lambda d: ((d * (e + .07), -.06, k - .36), (d * .10, -.30, .17)),
                'coeur': lambda d: ((d * (e + .08), -.05, k - .33), (d * .02, -.19, k - .16))}[n]
def poser(s, g, d, m, **k): s.bras(s.pose(g)(-1), s.pose(d)(1), m, **k)


def col_v(s, m, w=.10, l=.20, c2=None, y=-.135):
    """Revers de veste et chemise."""
    k = s.nk; g = s.ep * .72; f = -s.ep * .74
    if c2: panel([(-w * .62, f - .004, k - .03), (w * .62, f - .004, k - .03), (0, f - .022, k - l - .06)], c2, .012)
    for d in (-1, 1): panel([(d * w * .35, f + .035, k + .015), (d * w * 1.25, f + .02, k - .06), (d * w * .95, f - .012, k - .13), (d * .012, f - .028, k - l - .05)][:: d], m, .02)
def boutons(s, n, col, z0, z1, y=None, x=0, r=.014):
    for i in range(n): z = z0 + (z1 - z0) * i / max(1, n - 1); cyl((x, (y if y is not None else -s.ep * .80), z), r, .012, mat(col, .3), rot=(90, 0, 0), seg=14)
def col_claudine(s, m, r=.09):
    for d in (-1, 1): ball((d * .062, -.075, s.nk - .025), r * .75, m, (1, .62, .28), (24, 0, -d * 22))
    torus((0, 0, s.nk - .005), .070, .020, m)
def casquette(c, r, col, vis=None):
    x, y, z = c; m = tissu(col, bump=.3); blob([ball((x, y + r * .06, z + r * .66), r * 1.03, m, (1.05, 1.08, .42)), ball((x, y + r * .1, z + r * .50), r * .99, m, (1.02, 1.04, .34))], m, .013, 4, .01); ball((x, y - r * .92, z + r * .50), r * .62, m if not vis else mat(vis, .3, coat=.8), (1.1, .8, .10), (-10, 0, 0)); ball((x, y + .03, z + r * 1.10), .018, m)
def kepi(c, r):
    x, y, z = c; m = tissu((.035, .055, .15), bump=.15); lathe((x, y + .01, z + r * .46), [(r * 1.0, 0), (r * 1.01, .03), (r * .97, r * .62), (r * .92, r * .70), (r * .5, r * .71), (.001, r * .71)], m); torus((x, y + .01, z + r * .55), r * 1.0, .018, mat((.62, .05, .04), .5)); torus((x, y + .01, z + r * 1.08), r * .97, .009, mat((.62, .05, .04), .5)); ball((x, y - r * .86, z + r * .43), r * .60, mat((.012, .012, .015), .12, coat=1), (1.05, .72, .10), (-12, 0, 0)); ball((x, y - r * .97, z + r * .83), .032, mat((.85, .55, .16), .2, metal=1), (1, .5, 1.15))
def beret(c, r, col): x, y, z = c; m = tissu(col, sheen=.6); blob([ball((x + .03, y + .03, z + r * .78), r * 1.12, m, (1.08, 1.05, .34), (0, 8, 0)), torus((x, y + .015, z + r * .52), r * .92, .03, m)], m, .012, 5); tube([(x + .03, y + .03, z + r * 1.1), (x + .04, y + .02, z + r * 1.26)], .01, m)
def echarpe(s, m, l=.34): torus((0, -.005, s.nk + .02), .098, .048, m, (6, 0, 0), (1, .95, 1)); torus((0, -.01, s.nk - .03), .11, .042, m, (-6, 4, 0), (1, .95, 1)); o = box((.07, -s.ep * .80, s.nk - l), (.11, .035, l), m, .012, (5, 3, 0)); [tube([(.07 + d * .018, -s.ep * .82 + .03, s.nk - l + .02), (.07 + d * .02, -s.ep * .83 + .03, s.nk - l - .035)], .006, m, False) for d in (-2, -1, 0, 1, 2)]
