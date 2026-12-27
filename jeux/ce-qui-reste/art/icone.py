"""Les icônes Android. node art/gouache/rendu.js icone.png DECOR.icone 432 432 2 ; python3 art/icone.py icone.png"""
import sys, os
from PIL import Image
I = Image.open(sys.argv[1]).convert('RGB'); R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../android/res/mipmap-')
for n, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    a, c = int(108 * k), int(48 * k); d = R + n + '/ic_launcher'
    I.resize((a, a), Image.LANCZOS).save(d + '_bg.png'); Image.new('RGBA', (a, a), (0, 0, 0, 0)).save(d + '_fg.png')
    m = I.width // 7; I.crop((m, m, I.width - m, I.height - m)).resize((c, c), Image.LANCZOS).save(d + '.png')
