"""Racines - outils communs aux scenes : matieres, maillages en tableaux, feuilles, lumiere.
Une regle pour toute la direction artistique : la ville morte est bleue et froide, la foret apporte le soleil."""
import bpy, math, numpy as np
RNG = np.random.default_rng(1)
SUN = (-.70, -.34, .60)                                                      # direction vers le soleil, repere ecran : rasant, de gauche, un peu devant
def srgb(h): v = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(v < .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)

_G = {}
def vnoise(p, f=1.0, seed=0, oc=3):
    """bruit de valeur, p : (n, 2 ou 3) -> (n,) entre 0 et 1"""
    p = np.asarray(p, float)[:, :2] * f + seed * 17.3; o = np.zeros(len(p)); a = .5; t = 0
    if seed not in _G: _G[seed] = np.random.default_rng(seed + 99).random((256, 256))
    g = _G[seed]
    for _ in range(oc):
        i = np.floor(p).astype(int); q = p - i; q = q * q * (3 - 2 * q); x, y = i[:, 0] & 255, i[:, 1] & 255; X, Y = (x + 1) & 255, (y + 1) & 255
        o += a * ((g[x, y] * (1 - q[:, 0]) + g[X, y] * q[:, 0]) * (1 - q[:, 1]) + (g[x, Y] * (1 - q[:, 0]) + g[X, Y] * q[:, 0]) * q[:, 1]); t += a; a *= .5; p = p * 2.03 + 5.1
    return o / t

class Geo:
    """accumule des faces par matiere, puis cree un seul objet par matiere"""
    def __init__(s): s.v, s.f, s.c, s.n = {}, {}, {}, {}
    def add(s, m, V, F, C):
        """V (n,3), F (k,4) indices (triangle : dernier repete), C couleur (3,) ou (k,3) par face"""
        V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 4); C = np.broadcast_to(np.asarray(C, float), (len(F), 3)); o = s.n.get(m, 0)
        s.v.setdefault(m, []).append(V); s.f.setdefault(m, []).append(F + o); s.c.setdefault(m, []).append(C); s.n[m] = o + len(V)
    def build(s, mats, smooth=()):
        out = []
        for m in s.v:
            V, F, C = np.concatenate(s.v[m]), np.concatenate(s.f[m]), np.concatenate(s.c[m]); tri = F[:, 2] == F[:, 3]; L = np.where(tri, 3, 4); st = np.concatenate([[0], np.cumsum(L)[:-1]]); keep = np.ones(F.shape, bool); keep[tri, 3] = False; li = F[keep]
            me = bpy.data.meshes.new(m); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.astype(np.float32).ravel()); me.loops.add(len(li)); me.loops.foreach_set("vertex_index", li.astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", st.astype(np.int32)); me.polygons.foreach_set("loop_total", L.astype(np.int32))
            if m in smooth: me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
            a = me.attributes.new("col", "FLOAT_COLOR", "FACE"); a.data.foreach_set("color", np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel()); me.update(calc_edges=True); me.validate()
            o = bpy.data.objects.new(m, me); bpy.context.collection.objects.link(o); me.materials.append(mats(m)); out.append(o)
        return out
    # ---- formes
    def box(s, m, x, y, z, a, b, c, col, rz=0, top=None, taper=0):
        """centre x,y ; base z ; taille a,b,c ; tout peut etre un tableau"""
        x, y, z, a, b, c, rz = np.broadcast_arrays(*[np.atleast_1d(np.asarray(q, float)) for q in (x, y, z, a, b, c, rz)]); n = len(x); sx = np.array([-1, 1, 1, -1, -1, 1, 1, -1]) / 2; sy = np.array([-1, -1, 1, 1, -1, -1, 1, 1]) / 2; sz = np.array([0, 0, 0, 0, 1, 1, 1, 1]); k = np.where(sz > 0, 1 - taper, 1)
        px, py = a[:, None] * sx * k, b[:, None] * sy * k; co, si = np.cos(rz)[:, None], np.sin(rz)[:, None]; V = np.stack([x[:, None] + px * co - py * si, y[:, None] + px * si + py * co, z[:, None] + c[:, None] * sz], 2)
        f = np.array([[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]); F = (f[None] + np.arange(n)[:, None, None] * 8); C = np.broadcast_to(np.asarray(col, float), (n, 3))[:, None].repeat(5, 1).copy()
        if top is not None: C[:, 0] = top
        s.add(m, V, F, C.reshape(-1, 3))
    def cyl(s, m, x, y, z, r, h, col, r2=None, n=16, top=None, ax=2, cap=True):
        r2 = r if r2 is None else r2; a = np.arange(n) / n * 2 * np.pi; V = np.concatenate([np.stack([r * np.cos(a), r * np.sin(a), 0 * a], 1), np.stack([r2 * np.cos(a), r2 * np.sin(a), 0 * a + h], 1), [[0, 0, h]]])
        if ax == 0: V = V[:, [2, 0, 1]]
        if ax == 1: V = V[:, [0, 2, 1]]
        i = np.arange(n); j = (i + 1) % n; s.add(m, V + [x, y, z], np.stack([i, j, n + j, n + i], 1), col)
        if cap: s.add(m, V + [x, y, z], np.stack([n + i, n + j, 0 * i + 2 * n, 0 * i + 2 * n], 1), col if top is None else top)
    def ball(s, m, x, y, z, a, b, c, col, nu=20, nv=12, dis=0, seed=0):
        u, v = np.meshgrid(np.arange(nu) / nu * 2 * np.pi, np.linspace(-np.pi / 2, np.pi / 2, nv), indexing="ij"); P = np.stack([np.cos(u) * np.cos(v), np.sin(u) * np.cos(v), np.sin(v)], 2).reshape(-1, 3)
        k = 1 + dis * (vnoise(P[:, :2] * 1.7 + P[:, 2:] * 1.3, 1, seed) - .5) * 2 if dis else 1; V = P * [a, b, c] * (k[:, None] if dis else 1) + [x, y, z]; I = np.arange(nu)[:, None] * nv + np.arange(nv - 1); J = ((np.arange(nu) + 1) % nu)[:, None] * nv + np.arange(nv - 1); s.add(m, V, np.stack([I, J, J + 1, I + 1], 2).reshape(-1, 4), col)
    def tube(s, m, P, R, col, n=10):
        P = np.asarray(P, float); R = np.broadcast_to(R, len(P)); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1)[:, None] + 1e-9; A = np.cross(D, [.31, .22, 1.0]); A /= np.linalg.norm(A, axis=1)[:, None] + 1e-9; B = np.cross(D, A); t = np.arange(n) / n * 2 * np.pi
        V = P[:, None] + (A[:, None] * np.cos(t)[None, :, None] + B[:, None] * np.sin(t)[None, :, None]) * R[:, None, None]; I = np.arange(len(P) - 1)[:, None] * n + np.arange(n); J = np.arange(len(P) - 1)[:, None] * n + (np.arange(n) + 1) % n; s.add(m, V.reshape(-1, 3), np.stack([I, J, J + n, I + n], 2).reshape(-1, 4), col)
    def leaves(s, m, P, N, size, pal, jit=.7, asp=.6, fold=.25):
        """petites feuilles pliees : P positions, N normales, pal : (k,3) palette"""
        n = len(P)
        if not n: return
        N = N + RNG.normal(0, jit, (n, 3)) * .6; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; A = np.cross(N, RNG.normal(0, 1, (n, 3))); A /= np.linalg.norm(A, axis=1)[:, None] + 1e-9; B = np.cross(N, A); z = (np.asarray(size) * RNG.uniform(.6, 1.35, n))[:, None]
        V = np.stack([P - A * z, P + B * z * asp + N * z * fold, P + A * z, P - B * z * asp + N * z * fold], 1).reshape(-1, 3); i = np.arange(n) * 4; pal = np.asarray(pal); C = pal[RNG.integers(0, len(pal), n)] * RNG.uniform(.8, 1.2, (n, 1))
        s.add(m, V, np.concatenate([np.stack([i, i + 1, i + 2, i + 2], 1), np.stack([i, i + 2, i + 3, i + 3], 1)]), np.concatenate([C, C]))
    def blades(s, m, P, h, w, pal, lean=.45):
        """brins d'herbe : un triangle chacun"""
        n = len(P)
        if not n: return
        a = RNG.uniform(0, 6.283, n); d = np.stack([np.cos(a), np.sin(a), 0 * a], 1); q = RNG.normal(0, lean, (n, 2)) + [.12, .05]; h = np.asarray(h) * RNG.uniform(.55, 1.3, n); t = np.concatenate([q * h[:, None], h[:, None]], 1); V = np.stack([P - d * w, P + d * w, P + t], 1).reshape(-1, 3); i = np.arange(n) * 3; pal = np.asarray(pal)
        s.add(m, V, np.stack([i, i + 1, i + 2, i + 2], 1), pal)

def cloud(P, r, n, flat=.8, up=.25, inner=.55):
    """points sur une boule de feuillage : (positions, normales)"""
    d = RNG.normal(0, 1, (n, 3)); d[:, 2] += up; d /= np.linalg.norm(d, axis=1)[:, None]; k = r * (1 - (1 - inner) * RNG.random(n) ** 2.2)[:, None]; return np.asarray(P) + d * k * [1, 1, flat], d

MATS = {}
def mats(n):
    """une matiere par famille ; la couleur vient des faces"""
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; MATS[n] = m; N = lambda t, **k: _node(nt, t, k); L = nt.links.new
    at = N("ShaderNodeAttribute"); at.attribute_name = "col"; tc = N("ShaderNodeTexCoord"); col = at.outputs["Color"]; b.inputs["Roughness"].default_value = dict(verre=.12, metal=.42, rue=.62, eau=.06, tole=.5, ecorce=.8, peau=.7).get(n, .85)
    def noise(sc, d=5, out="Fac"): t = N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = sc; t.inputs["Detail"].default_value = d; L(tc.outputs["Object"], t.inputs["Vector"]); return t.outputs[out]
    def ramp(f, a, c, lo=.35, hi=.65): r = N("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position, e[1].position = lo, hi; e[0].color = (a, a, a, 1); e[1].color = (c, c, c, 1); L(f, r.inputs["Fac"]); return r.outputs["Color"]
    def mul(a, c, f=1.0, t="MULTIPLY"): x = N("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = t; x.inputs["Factor"].default_value = f; L(a, x.inputs[6]); L(c, x.inputs[7]); return x.outputs[2]
    def bump(h, s, d=.03): p = N("ShaderNodeBump"); p.inputs["Strength"].default_value = s; p.inputs["Distance"].default_value = d; L(h, p.inputs["Height"]); L(p.outputs["Normal"], b.inputs["Normal"])
    if n in ("feuille", "herbe"):
        col = mul(col, ramp(noise(.55, 2), .62, 1.25)); tr = N("ShaderNodeBsdfTranslucent"); L(mul(col, col, .0), tr.inputs["Color"]); mx = N("ShaderNodeMixShader"); mx.inputs[0].default_value = .38; L(col, b.inputs["Base Color"]); L(b.outputs[0], mx.inputs[1]); L(tr.outputs[0], mx.inputs[2]); L(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"]); b.inputs["Roughness"].default_value = .55; b.inputs["Specular IOR Level"].default_value = .3; return m
    if n == "lampe": b.inputs["Emission Strength"].default_value = 9; L(col, b.inputs["Emission Color"]); L(col, b.inputs["Base Color"]); return m
    if n == "braise": b.inputs["Emission Strength"].default_value = 3.2; L(col, b.inputs["Emission Color"]); L(col, b.inputs["Base Color"]); return m
    col = mul(col, ramp(noise(1.1, 4), .72, 1.18)); col = mul(col, ramp(noise(9, 6), .78, 1.14, .3, .7))
    if n in ("mur", "beton", "pierre", "rue", "brique"): bump(noise(26 if n != "rue" else 60, 6), .35 if n != "rue" else .5, .02)
    if n in ("ecorce",): w = N("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = 9; w.inputs["Detail"].default_value = 8; w.inputs["Distortion"].default_value = 1.4; L(tc.outputs["Object"], w.inputs["Vector"]); bump(w.outputs["Fac"], .9, .05); col = mul(col, ramp(w.outputs["Fac"], .5, 1.35, .3, .7))
    if n in ("peau",): bump(noise(38, 5), .5, .02)
    if n == "metal": b.inputs["Metallic"].default_value = .25; bump(noise(18, 5), .12, .02)
    if n == "tole": b.inputs["Metallic"].default_value = .35
    if n == "verre": b.inputs["Specular IOR Level"].default_value = .8
    ao = N("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = .35; ao.samples = 4; col = mul(col, ramp(ao.outputs["AO"], .30, 1.0, .1, .85))
    L(col, b.inputs["Base Color"]); return m
def _node(nt, t, k): return nt.nodes.new(t)

def scene(samples=48, threads=0, sun=5.0, suncol=(1, .74, .44), sky=(.36, .52, .86), amb=.55, soft=.035, transp=False, expo=0.0, look="AgX - Medium High Contrast"):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; c.device = "CPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 4; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    if threads: s.render.threads_mode = "FIXED"; s.render.threads = threads
    s.render.film_transparent = transp; s.render.image_settings.color_mode = "RGBA" if transp else "RGB"; s.view_settings.view_transform = "AgX"; s.view_settings.look = look; s.view_settings.exposure = expo
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (*sky, 1); bg.inputs[1].default_value = amb
    from mathutils import Vector
    l = bpy.data.lights.new("s", "SUN"); l.color, l.energy, l.angle = suncol, sun, soft; o = bpy.data.objects.new("s", l); o.rotation_euler = Vector(SUN).to_track_quat("Z", "Y").to_euler(); bpy.context.collection.objects.link(o); return s
