"""Vrais mots sumeriens et egyptiens, mis en page en carres et convertis en traces.
python3 reelles.py <dossier des paquets npm @expo-google-fonts/noto-sans-*, decompresses>   ->  ../game/reelles.js
Egyptien en code de Gardiner / MdC : '-' suite, ':' dessous, '*' a cote, '/' nouvelle ligne. Sumerien : les signes, '/' nouvelle ligne.
Chaque mot : (ecriture, lecture savante, prononciation simplifiee, sens exact, 1 si le sens est seulement voisin ou si le mot est assemble)"""
import sys, os, glob, json, unicodedata
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
class Rel(BasePen):                                                       # trace en coordonnees relatives, au dixieme
    def __init__(s, gs): super().__init__(gs); s.o = ''; s.p = (0, 0)
    def ec(s, c, *P):
        q = [(round(x * 10), round(y * 10)) for x, y in P]; t = ''
        for x, y in q:
            for v in (x - s.p[0], y - s.p[1]): n = ('%.1f' % (v / 10)).replace('.0', ''); n = '0' if n == '-0' else n.replace('-0.', '-.') if n.startswith('-') else n[1:] if n.startswith('0.') else n; t += n if n[0] == '-' or not t else ' ' + n
        s.o += c + t; s.p = q[-1]
    def _moveTo(s, a): s.ec('m', a); s.d = s.p
    def _lineTo(s, a): s.ec('l', a)
    def _curveToOne(s, a, b, c): s.ec('c', a, b, c)
    def _qCurveToOne(s, a, b): s.ec('q', a, b)
    def _closePath(s): s.o += 'z'; s.p = s.d
ICI = os.path.dirname(os.path.abspath(__file__)); f = lambda n: TTFont(glob.glob(f'{sys.argv[1]}/*{n}*/**/*400Regular.ttf', recursive=True)[0])
FE, FS = f('egyptian'), f('cuneiform')
PH = dict(x='Aa1', n='N35', r='D21', d='D46', X='F32', Xrd='A17', m='G17', p='Q3', t='X1', i='M17', A='G1', b='D58', w='G43', D='I10', s='S29', S='N37', k='V31', h='O4', H='V28', q='N29', T='V13', y='Z4', a='D36', f='I9', nw='W24', ini='W25', sxt='M20', sti='F29', Sm='N40', md='S43', DbA='T25', ib='F34', dwA='N14', hrw='N5', ra='N5', rmi='D9', snD='G54', nfr='F35', nH='G21', mn='Y5', DA='U28', di='X8', it='M33', mw='N35A')
def car(k):
    k = PH.get(k, k); i = max(j for j, c in enumerate(k) if c.isalpha() and not (j and k[j - 1].isdigit())) + 1; j = i
    while j < len(k) and k[j].isdigit(): j += 1
    return unicodedata.lookup(f'EGYPTIAN HIEROGLYPH {k[:i].upper()}{int(k[i:j]):03d}{k[j:]}')
JNW, HWJ = ('ini-nw:Z2', 'jnw', 'inou', 'ce qu’on apporte : cadeau pour les uns, tribut pour les autres'), ('x:D43-w-Y1A', 'ḫwj', 'khoui', 'protéger, mais aussi garder quelqu’un pour le retenir')
A = {
 'Pb': ('𒂷𒂊', 'g̃a₂-e', 'gaé', 'moi'), 'Po': ('𒍝𒂊', 'za-e', 'zaé', 'toi'), 'Pe': ('𒇽𒄀', 'lu₂ gi', 'lou gi', 'homme + roseau', 1), 'Pf': ('𒇽/𒌋𒀜', 'lu₂ gir₄', 'lou guir', 'homme + four', 1),
 'Pg': ('𒌉', 'dumu', 'doumou', 'enfant'), 'Pm': ('𒆪𒇷', 'gu₅-li', 'gouli', 'ami'), 'Pc': ('𒈣𒁻', 'ma₂-laḫ₄', 'malakh', 'marin, batelier'), 'Pn': ('𒉽', 'kur₂', 'kour', 'étranger, différent'),
 'Pp': ('𒁁', 'sumun', 'soumoun', 'vieux. Le même signe se lit aussi uš₂, « mort »'), 'Ce': ('𒀀', 'a', 'a', 'eau'), 'Cf': ('𒉈', 'izi', 'izi', 'feu, brasier'), 'Cg': ('𒊺', 'še', 'ché', 'orge, grain'), 'Cp': ('𒎎', 'na₄', 'na', 'pierre'),
 'Cb': ('𒅗', 'inim', 'inim', 'parole (le signe montre une bouche)'), 'Cc': ('𒈣', 'ma₂', 'ma', 'bateau'), 'Co': ('𒄊', 'g̃iri₃', 'guiri', 'pied, chemin', 1), 'Cm': JNW,
 'Am': ('𒋧', 'šum₂', 'choum', 'donner'), 'Ab': ('𒅗𒌤', 'gu₃ de₂', 'gou dé', 'parler : « verser la voix »'), 'Ao': ('𒅆𒁇', 'igi bar', 'igui bar', 'regarder (le premier signe est un œil)'), 'Ac': ('𒁺', 'du', 'dou', 'aller (le signe est un pied)'),
 'Ae': ('𒌤', 'de₂', 'dé', 'verser', 1), 'Af': ('𒉋', 'bil₂', 'bil', 'brûler'), 'An': ('𒋙', 'šuš₂', 'chouch', 'couvrir', 1), 'Ap': HWJ,
 'Kf': ('𒂇', 'mir', 'mir', 'colère'), 'Ke': ('𒄿𒋛/𒅖', 'i-si-iš', 'issich', 'larmes, chagrin'), 'Km': ('𒉪𒅅', 'nir g̃al₂', 'nir gal', 'faire confiance'), 'Kn': ('𒉎', 'ni₂', 'ni', 'peur'), 'Kg': ('𒀉𒀾', 'a₂-aš₂', 'a ach', 'souhait', 1), 'Ko': ('𒀠𒅗', 'al dug₄', 'al doug', 'désirer'),
 'Lf': ('𒌋𒀜', 'gir₄', 'guir', 'four'), 'Le': ('𒀀𒇉', 'i₇', 'id', 'rivière'), 'Lc': ('𒄯𒊏/𒀭', 'ḫar-ra-an', 'kharran', 'route, passage', 1), 'Lp': ('𒂊', 'eg₂', 'ég', 'levée de terre, digue'),
 '!': ('𒉡', 'nu', 'nou', 'non'), '-': ('𒁳', 'dib', 'dib', 'passer : le temps passé', 1), '+': ('𒂕', 'egir', 'éguir', 'après', 1), '?': ('𒀀𒈾', 'a-na', 'ana', 'quoi ?'), '~': ('𒄭', 'dug₃', 'doug', 'bon, agréable', 1), '>': ('𒂠', 'še₃', 'ché', 'vers'), '2': ('𒈫', 'min', 'min', 'deux'), '3': ('𒐈', 'eš₅', 'ech', 'trois'), '=': ('𒁄', 'bala', 'bala', 'échanger'),
}
B = {
 'Pb': ('nw:k-A1', 'jnk', 'inek', 'moi'), 'Po': ('n:t:k', 'ntk', 'entek', 'toi'), 'Pe': ('sxt-t:y-A1:Z2', 'sḫtjw', 'sekhtiou', 'paysans, gens des champs et des marais'), 'Pf': ('Q7-A1*B1:Z2', '—', 'akh', 'brasier + gens', 1),
 'Pg': ('X:r:d-A17', 'ẖrd', 'khered', 'enfant'), 'Pm': ('x:n-m-m-A1', 'ḫnm', 'khenem', 'ami'), 'Pc': ('m-D33/n:t-P1-A1', 'mẖnt', 'mekhenet', 'bac + homme', 1), 'Pn': ('x:p*p-A13', 'ḫpp', 'khepep', 'étranger'),
 'Pp': ('𒁁', 'uš₂', 'ouch', 'mort. Le même signe se lit aussi sumun, « vieux »'), 'Ce': ('mw', 'mw', 'mou', 'eau'), 'Cf': ('Z9:t-Q7', 'sḏt', 'sedjet', 'feu, flamme'), 'Cg': ('it:Z2', 'jt', 'it', 'orge, grain'), 'Cp': ('i-n:r:O39', 'jnr', 'iner', 'pierre'),
 'Cb': ('md-d-w-A2', 'mdw', 'médou', 'parole'), 'Cc': ('d:p*t-P1', 'dpt', 'dépet', 'bateau'), 'Co': ('m-T:n-N31', 'mṯn', 'métjen', 'chemin', 1), 'Cm': JNW,
 'Am': ('r-di', 'rḏj', 'rédi', 'donner'), 'Ab': ('D:d', 'ḏd', 'djed', 'dire'), 'Ao': ('U2:D4-A-A', 'mꜣꜣ', 'maa', 'voir'), 'Ac': ('Sm-m-D54', 'šmj', 'chémi', 'aller, marcher'),
 'Ae': ('sti-t-i-i/mw', 'stj', 'séti', 'verser de l’eau', 1), 'Af': ('A-m-Q7', 'ꜣm', 'am', 'brûler'), 'An': ('i-mn:n-A4', 'jmn', 'imen', 'cacher'), 'Ap': HWJ,
 'Kf': ('D:n-d:F2', 'ḏnd', 'djéned', 'être furieux'), 'Ke': ('i-A-r:D3', 'jꜣr', 'iar', 'chagrin'), 'Km': ('nH-H-t:y-A2', 'nḥtj', 'néhéti', 'croire, faire confiance'), 'Kn': ('snD-A2', 'snḏ', 'sénedj', 'avoir peur'), 'Kg': ('x:r-t:Y1-ib-Z1', 'ḫrt-jb', 'khéret ib', 'souhait du cœur', 1), 'Ko': ('U7:r-A2', 'mrj', 'méri', 'aimer, vouloir'),
 'Lf': ('Q7-Z1', 'ꜥḫ', 'akh', 'brasier'), 'Le': ('i-t:r-w-mw', 'jtrw', 'itérou', 'le fleuve'), 'Lc': ('DA-A-Z9:P1', 'ḏꜣj', 'dja', 'traverser l’eau', 1), 'Lp': ('d:n-i-t:V11-N23*Z1', 'dnjt', 'dénit', 'digue'),
 '!': ('D35', 'nj', 'en', 'ne pas'), '-': ('s-f:ra', 'sf', 'sef', 'hier'), '+': ('dwA-A-w-hrw', 'dwꜣw', 'douaou', 'demain'), '?': ('i-x:Y1', 'jḫ', 'ikh', 'quoi ?'), '~': ('nfr', 'nfr', 'néfer', 'bon, beau', 1), '>': ('n', 'n', 'en', 'à, vers'), '2': ('Z1-Z1', 'snwj', 'sénoui', 'deux'), '3': ('Z1-Z1-Z1', 'ḫmtw', 'khemtou', 'trois'), '=': ('DbA-b-Y1', 'ḏbꜣ', 'djéba', 'remplacer, payer en retour'),
}
C = { # inventes par les gens du gue avec de vrais signes : sumerien + egyptien, et une image de fin qui dit la sorte
 'Pef': ('𒀀-Q7/A1*B1:Z2', '', 'a akh', 'eau + feu + des gens', 1), 'Cef': ('𒀀-Q7/W10', '', 'a akh', 'eau + feu + un bol', 1), 'Lef': ('𒀀-Q7/N23', '', 'a akh', 'eau + feu + un bout de terre', 1), 'Kef': ('𒀀-Q7/ib', '', 'a akh', 'eau + feu + un cœur', 1),
 'Cgp': ('𒊺-O39', '', 'ché iner', 'grain + pierre', 1), 'Cen': ('𒀀-N2', '', 'a kékou', 'eau + nuit', 1), 'Ceo': ('𒀀-D4', '', 'a irt', 'eau + œil. En sumérien aussi, « larmes » s’écrit eau + œil', 1),
}
R = {'e': '𒀀', 'f': 'Q7', 'm': 'd', 'b': '𒅗', 'o': 'D4', 'c': 'N31', 'g': '𒊺', 'p': 'O39', 'n': 'N2'}
CLES = {'A': [('𒇽', 'un homme : quelqu’un', ['Pe', 'Pf']), ('𒀀', 'l’eau', ['Ce', 'Le']), ('𒌋𒀜', 'le four', ['Pf', 'Lf']), ('𒅗', 'la bouche', ['Cb', 'Ab', 'Ko']), ('𒈣', 'le bateau', ['Cc', 'Pc']), ('𒅆', 'l’œil', ['Ao']), ('𒌤', 'verser', ['Ab', 'Ae'])],
 'B': [('A1', 'un homme assis : quelqu’un', ['Pb', 'Pe', 'Pf', 'Pm', 'Pc']), ('A17', 'un doigt à la bouche : un enfant', ['Pg']), ('A2', 'la main à la bouche : ce qui sort de la bouche ou du cœur', ['Cb', 'Km', 'Kn', 'Ko']), ('D54', 'des jambes : un déplacement', ['Ac']), ('mw', 'trois vagues : l’eau', ['Ce', 'Ae', 'Le']), ('Q7', 'une flamme : le feu', ['Cf', 'Pf', 'Af', 'Lf']), ('P1', 'un bateau', ['Cc', 'Pc', 'Lc']), ('Y1', 'un papyrus roulé : une idée', ['Kg', '=']), ('D3', 'des cheveux défaits : le deuil', ['Ke']), ('A4', 'un homme accroupi derrière ses mains : se cacher', ['An'])],
 'C': [('𒀀', 'l’eau, en sumérien', ['Pef', 'Cef', 'Lef', 'Kef', 'Cen', 'Ceo']), ('Q7', 'le feu, en égyptien', ['Pef', 'Cef', 'Lef', 'Kef']), ('ib', 'un cœur : ce qu’on ressent', ['Kef'])]}
class G:
    def __init__(s, c):
        s.F = FS if 0x12000 <= ord(c) < 0x12550 else FE; s.n = s.F.getBestCmap()[ord(c)]; s.gs = s.F.getGlyphSet(); p = BoundsPen(s.gs); s.gs[s.n].draw(p); x0, y0, x1, y1 = p.bounds
        s.b = (x0, y0, x1, y1); p = BoundsPen(s.gs); r = max(y1 - y0, 1); s.k = 1 / HB if s.F is FE else 1 / HS; s.w, s.h = (x1 - x0) * s.k, r * s.k; s.c = c
b = lambda F, c: (lambda p: (F.getGlyphSet()[F.getBestCmap()[ord(c)]].draw(p), p.bounds)[1])(BoundsPen(F.getGlyphSet()))
q = b(FE, car('A1')); HB = q[3] - q[1]; q = b(FS, '𒀭'); HS = (q[3] - q[1]) * 1.05
E_, E2 = .1, .07
def quadrat(t):                                                           # -> largeur, hauteur, [(glyphe, x, y, echelle)]
    rows = [[G(c if ord(c[0]) > 0x3000 else car(c)) for c in r.split('*')] for r in t.split(':')]; ks = []
    H_ = sum(max(g.h for g in r) for r in rows) + E2 * (len(rows) - 1); k = min(1, 1 / H_); Wr = [sum(g.w for g in r) * k + E2 * (len(r) - 1) for r in rows]; W = max(Wr); L_, y = [], 0
    for r, wr in zip(rows, Wr):
        hr = max(g.h for g in r) * k; x = (W - wr) / 2
        for g in r: L_.append((g, x, y + (hr - g.h * k) / 2, k)); x += g.w * k + E2
        y += hr + E2
    return W, y - E2, L_
def ligne(t):
    if ord(t[0]) > 0x3000 and '-' not in t: t = '-'.join(t)
    L_, x = [], 0; Q = [quadrat(z) for z in t.split('-')]; H_ = max(z[1] for z in Q)
    for w, h, g in Q: L_ += [(a, x + X, (H_ - h) / 2 + Y, k) for a, X, Y, k in g]; x += w + E_
    return x - E_, H_, L_
def mot(t, bx):
    C_ = [t]
    if '/' not in t:                                                      # mots larges : on essaie deux puis trois rangs
        z = t.split('-') if ord(t[0]) < 0x3000 or '-' in t else list(t); n = len(z)
        C_ += ['/'.join(['-'.join(z[:a]), '-'.join(z[a:])]) for a in range(1, n)] + ['/'.join(['-'.join(z[:a]), '-'.join(z[a:c]), '-'.join(z[c:])]) for a in range(1, n) for c in range(a + 1, n)]
    def cadre(t): LI = [ligne(z) for z in t.split('/')]; W = max(z[0] for z in LI); H_ = sum(z[1] for z in LI) + .12 * (len(LI) - 1); return min(bx[2] / W, bx[3] / H_), LI, H_
    k, LI, H_ = max((cadre(c) for c in C_), key=lambda z: z[0] * {1: 1.25, 2: 1.05}.get(len(z[1]), .9)); y = bx[1] + (bx[3] - H_ * k) / 2; uni = ''; P = Rel(None)
    for w, h, g in LI:
        x = bx[0] + (bx[2] - w * k) / 2
        for a, X, Y, s in g: e = a.k * s * k; P.glyphSet = a.gs; a.gs[a.n].draw(TransformPen(P, (e, 0, 0, -e, x + X * k - a.b[0] * e, y + Y * k + a.b[3] * e))); uni += a.c
        y += (h + .12) * k
    return 'M0 0' + P.o, uni
MB = {'!': (-14, 97, 46, 24), '>': (64, 97, 48, 24), '~': (-14, -27, 34, 27), '-': (24, -27, 42, 27), '+': (24, -27, 42, 27), '2': (24, -27, 42, 27), '3': (24, -27, 42, 27), '?': (70, -27, 44, 27), '=': (4, 6, 92, 84)}
BOITE = (-10, 4, 120, 88); O = {k: {g: [*mot(v[0], MB.get(g, BOITE)), v[1], v[2], v[3], v[4] if len(v) > 4 else 0] for g, v in T.items()} for k, T in dict(A=A, B=B, C=C).items()}
O['R'] = {r: mot(t, (4, 8, 92, 80))[0] for r, t in R.items()}; O['CLES'] = {l: [[mot(t, (4, 8, 92, 80))[0], fr, cs] for t, fr, cs in T] for l, T in CLES.items()}; O['VB'] = {g: ' '.join(str(v) for v in (x - 3, y - 3, w + 6, h + 6)) for g, (x, y, w, h) in MB.items()}
s = "'use strict';\n/* genere par art/reelles.py : traces tires des polices Noto Sans Cuneiform et Noto Sans Egyptian Hieroglyphs (Google), licence SIL OFL 1.1.\n   mot : [trace, signes, lecture savante, prononciation, sens exact, approche] */\nconst Reelles = " + json.dumps(O, ensure_ascii=False, separators=(',', ':')) + ";\nif (typeof module !== 'undefined') module.exports = Reelles;\n"
open(ICI + '/../game/reelles.js', 'w').write(s); print('reelles.js', len(s.encode()), 'octets,', sum(len(O[k]) for k in 'ABC'), 'mots')
