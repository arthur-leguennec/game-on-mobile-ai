"""Personnages et objets d'un souvenir, sous la même lumière que son décor.
blender -b -P art/sprites.py -- <sortie> <pièce> [part/total] [échantillons]"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gens import *
from eclairage import RIG, eclairer
import objets
A = sys.argv[sys.argv.index("--") + 1:]; OUT, ROOM = A[0], A[1]; K, N = map(int, A[2].split('/')) if len(A) > 2 else (0, 1); SP = int(A[3]) if len(A) > 3 else 40
LISTE = dict(
 cuisine="henri henri:a claire claire:a claireb claireb:a helene helene:a suz35 | tarte oie carton",
 ecluse="marcel suz11 suz11:e suz11:c luc6 luc6:e luc6:c | oie caisse soulier pigeon",
 bal="suzbleu lucrouge henri23 joris | oie limonade parapluie disque alliance unetasse pigeon",
 noel="marcel62 marcel62:a helene helene:a henri henri:a claire claire:a claireb claireb:a | assiette tablier carton rond",
 atelier="suz23 suz23:a lucchemise lucchemise:a henri23 henri23:a perrin | coussin berceau",
 quai="henri27 suzquai suzquai:b lucmanteau lucmanteau:b lucdos lucdos:b | valise h1740 h1720",
 tournee="henri |", panne="helene:a | edf impots catalogue dentiste lucie", grenier="| soulier plume ruban rond coussin ticket photo carton medaille",
 octobre="suz50 suz50:a henri54 henri54:a henri54m | manteau caf3 caf2 caf1 sucre deuxtasses unetasse eclats mot telephone",
 salon="suz82 camille claire59 | lettres carton tarte soulier medaille coussin berceau ticket valise factures lunettes mot bouquet rond photo plume ruban",
 parole="suz82:t suz82:tp suz82:tc suz82 suz82:p suz82:c camille:a camille:ap camille:ac claire59 claire59:p claire59:c |")
SC = dict(pigeon=1.5, edf=1.55, impots=1.55, catalogue=1.45, dentiste=1.65, lucie=1.55, soulier=1.45, plume=1.25, ruban=1.45, rond=1.6, ticket=1.55, photo=1.35, medaille=1.4, carton=1.15, coussin=1.1, alliance=1.5, limonade=1.2, tarte=1.15, mot=1.5, lunettes=1.4, factures=1.2, sucre=1.1, valise=1.1)
PLAT = ('h1740', 'h1720', 'manteau')
r = RIG[ROOM]; az, el, l = r.get('az', 45), r.get('el', 30), r.get('l', 6.3); a, e = math.radians(az), math.radians(el)
right = Vector((math.cos(a), math.sin(a), 0)); back = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); up = back.cross(right)
def cadre(marge, ombre):
    bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT') and not o.is_shadow_catcher for c in o.bound_box]; X, Y = [p.dot(right) for p in P], [p.dot(up) for p in P]
    return min(X) - marge, max(X) + marge + ombre, min(Y) - marge - ombre * .3, max(Y) + marge
def prepare():
    reset(SP, r['monde'], r['ciel']); bpy.context.scene.view_settings.exposure = r.get('expo', .3)
def rendre(nom, px, ombre):
    x0, x1, y0, y1 = cadre(.06, ombre); w, h = x1 - x0, y1 - y0; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'CAMERA']; camera(az, el, w, h, (x0 + x1) / 2, (y0 + y1) / 2, px); save(f"{OUT}/{ROOM}/{nom.replace(':', '+')}.png"); json.dump([px, -x0 * px, y1 * px], open(f"{OUT}/{ROOM}/{nom.replace(':', '+')}.json", "w"))
gens_, objs = [p.split() for p in LISTE[ROOM].split('|')]; PROFIL = dict(cuisine={'henri:a': 'hk', 'claire:a': 'hk', 'claireb:a': 'hk', 'helene:a': 'hk'}, octobre={'suz50:a': 'h', 'henri54:a': 'k'}, atelier={'suz23:a': 'k', 'henri23': 'h', 'perrin': 'b'}, quai={'suzquai': 'h', 'suzquai:b': 'h', 'lucmanteau': 'k', 'lucmanteau:b': 'k', 'henri27': 'h'}).get(ROOM, {}); TOUR = dict(h=65, k=-78, b=128)   # profils droit, gauche, de dos
if os.environ.get('PROFILS'): gens_, objs = list(PROFIL), []
T = [(n, 1) for n in gens_] + [(n, 0) for n in objs]; os.makedirs(f"{OUT}/{ROOM}", exist_ok=True)
if ROOM == 'parole':
    POS = dict(suz82=((-.62, .30, 0), 26), camille=((.95, -.62, .46), 6), claire59=((-1.45, -.85, 0), 52))
    for n in gens_[K::N]:
        prepare(); nm, _, v = n.partition(':'); p, q = POS[nm]; batir(nm, v, p, q)
        if nm == 'camille': f = tissu((.40, .10, .13), sheen=.7, bump=.5); blob([cyl((p[0], p[1] + .03, .02), .33, .42, f, bev=.08)], f, .016, 4, .012, .1)
        eclairer(ROOM, False); catcher(); c = bpy.data.cameras.new('c'); c.lens = 50; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 24; o = link(bpy.data.objects.new('c', c)); o.location = (3.6, -4.6, 1.95); o.rotation_euler = (Vector((-.35, .15, .70)) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; s.render.resolution_x, s.render.resolution_y = 910, 1976; bpy.context.view_layer.update()
        from bpy_extras.object_utils import world_to_camera_view as wv; q = [wv(s, o, b.matrix_world @ Vector(k)) for b in bpy.data.objects if b.type in ('MESH', 'CURVE') and not b.is_shadow_catcher for k in b.bound_box]; x0, x1, y0, y1 = min(k.x for k in q) - .02, max(k.x for k in q) + .10, min(k.y for k in q) - .02, max(k.y for k in q) + .01
        if v[-1:] in ('p', 'c', 't'): y0 = y1 - (y1 - y0) * .42; x1 -= .08
        s.render.use_border = True; s.render.use_crop_to_border = False; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = max(0, x0), min(1, x1), max(0, y0), min(1, y1); save(f"{OUT}/parole/{n.replace(':', '+')}.png"); print("OK", n)
    sys.exit()
for n, pers in T[K::N]:
    prepare(); nm, _, v = n.partition(':'); px = 830 / l * (1 if pers else SC.get(n, 1))
    if pers:
        o = batir(nm, v); eclairer(ROOM, False); catcher(-.5 if v == 'a' else 0); b = 5 if nm == 'suz82' else 0
        for s, d in (() if os.environ.get('PROFILS') else (('', 27), ('_g', -27)) if not b else (('', 6),)) + tuple(('_' + k, TOUR[k]) for k in PROFIL.get(n, '')): o.rotation_euler = (0, 0, math.radians(az + d + (180 if nm == 'lucdos' and 0 else 0))); rendre(n + s, px, .25)
    else:
        f, _, _, _, sh = objets.OBJ[n]; g = groupe_(f) if 0 else None; av = set(bpy.data.objects); f(); e_ = link(bpy.data.objects.new('g', None)); bpy.context.view_layer.update()
        for q in set(bpy.data.objects) - av - {e_}:
            if not q.parent: q.parent = e_
        e_.rotation_euler = (0, 0, a); eclairer(ROOM, False)
        if sh: catcher()
        rendre(n, px, .15 if sh else 0)
    print("OK", n)
