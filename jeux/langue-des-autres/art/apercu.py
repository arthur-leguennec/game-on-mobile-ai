"""Assemble une marionnette dans une pose, comme le fait le jeu.  python3 apercu.py <dossier> <sortie.png> nom:pose ..."""
import sys, json, math
from PIL import Image
POSES = json.load(open(__file__.replace('apercu.py', 'poses.json')))
def fig(d, nom, pose, coul=(238, 226, 200)):
    m = json.load(open(f'{d}/p_{nom}.json')); at = Image.open(f'{d}/p_{nom}.png'); W, H = 460, 960; im = Image.new('RGBA', (W, H), coul + (255,) if coul else (0, 0, 0, 0)); p = POSES[pose]; X0, Y0 = W / 2, H - 60
    def pose_(c, x, y, a):                       # a en degres, positif = vers l'avant (sens trigo a l'ecran, regard a droite)
        ox, oy, w, h, u, v = m['r'][c]; s = at.crop((u, v, u + w, v + h)); r = math.radians(-a); co, si = math.cos(r), math.sin(r)
        # sortie -> entree
        A = (co, si, -co * x - si * y - ox, -si, co, si * x - co * y - oy); L = s.transform((W, H), Image.AFFINE, A, Image.BICUBIC); im.alpha_composite(L)
    def pt(x, y, a, dx, dy): r = math.radians(-a); return x + dx * math.cos(r) - dy * math.sin(r), y + dx * math.sin(r) + dy * math.cos(r)
    b, t, ma, a1, c1, f1, a2, c2, f2, j1, j2 = p; bx, by = X0 + m['buste'][0], Y0 + m['buste'][1]
    ex, ey = pt(bx, by, b, *m['epaule']); nx, ny = pt(bx, by, b, *m['cou'])
    q = pt(ex + 12, ey + 4, a2, 0, m['coude']); pose_('bras', ex + 12, ey + 4, a2); pose_('av%d' % f2, *q, a2 + c2)
    for k, a in ((1, j2), (0, j1)): pose_('jambe', X0 + m['hanche'][k], Y0 + m['hanche'][2], a)
    pose_('bas', X0 + m['bas'][0], Y0 + m['bas'][1], b * .15); pose_('mach', *pt(nx, ny, b + t, *m['mach']), b + t - ma); pose_('tete', nx, ny, b + t); pose_('buste', bx, by, b)
    q = pt(ex, ey, a1, 0, m['coude']); pose_('bras', ex, ey, a1); pose_('av%d' % f1, *q, a1 + c1); return im
if __name__ == '__main__':
    d, o, L = sys.argv[1], sys.argv[2], sys.argv[3:]; F = [fig(d, *q.split(':')) for q in L]; n = min(6, len(F)); R = Image.new('RGB', (460 * n, 960 * math.ceil(len(F) / n))); [R.paste(f.convert('RGB'), (460 * (i % n), 960 * (i // n))) for i, f in enumerate(F)]; R.save(o)
