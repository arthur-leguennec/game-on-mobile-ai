"""Assemble les rendus en deux fichiers : les images du theatre et les matieres de l'interface.
  python3 art/pack.py <rendus> game"""
import sys, json, base64, io
from PIL import Image
d, out = sys.argv[1:3]; P = 'orda kesh tam brum ilve dovan lio maoue nahe'.split(); D = 'titre foyer marche rite conseil camp hameau chant nuit pont'.split()
def uri(im, q, a=90): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=a); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
M, U = {}, {}
for p in P:
    m = json.load(open(f'{d}/p_{p}.json')); im = Image.open(f'{d}/p_{p}.png'); h = max(r[5] + r[3] for r in m['r'].values()) + 2; assert h <= 512, (p, h); M[p] = m; U[p] = uri(im.crop((0, 0, 1024, 512)), 82)
M['objets'] = {k: v[:4] + v[4:] for k, v in json.load(open(f'{d}/objets.json')).items()}; U['objets'] = uri(Image.open(f'{d}/objets.png'), 84)
for n in D: U['d_' + n] = uri(Image.open(f'{d}/d_{n}.png').convert('RGB'), 70)
open(out + '/images.js', 'w').write('/* genere par art/pack.py */\nconst PLANCHES=' + json.dumps(M, separators=(',', ':')) + ';\nconst IMAGES={\n' + ',\n'.join(f'"{k}":"{v}"' for k, v in U.items()) + '};\n')
C = {n: uri(Image.open(f'{d}/u_{n}.png' if n != 'etabli' else f'{d}/u_etabli.jpg.png'), 74) for n in 'etabli argile feuille ardoise but but2 lacet'.split()}
open(out + '/matieres.css', 'w').write('/* genere par art/pack.py */\n:root{' + ';\n'.join(f'--i-{k}:url({v})' for k, v in C.items()) + '}\n')
print('images', sum(map(len, U.values())) // 1024, 'Ko ; matieres', sum(map(len, C.values())) // 1024, 'Ko')
