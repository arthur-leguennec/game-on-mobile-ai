"""Les gens de l'histoire. Chaque fonction bâtit une personne à l'origine, regard vers -y. v = variante de pose."""
from perso import *
G = {}
def gens(f): G[f.__name__] = f; return f
CRE = (.78, .74, .66); 
def robe(s, m, ourlet, plis=14, large=.33, R=None, z=None, amp=.07):
    R = R or [.150, .140, .160, .178, .150, .07]; torse(s.hz + .02, s.nk - .02, [q * s.g for q in R], m)
    if s.assis and s.h < 1.35:
        blob([tube([(d * .055, .02, .07), (d * .07, -.17, .09), (d * .07, -.31, .05), (d * .06, -.33, -.10)], .072, m, taper=[1.3, 1.2, 1.1, 1.0]) for d in (-1, 1)] + [ball((0, -.15, .07), .13, m, (1.05, 1.5, .5)), ball((0, -.33, -.04), .11, m, (1.1, .4, .9)), ball((0, .02, .07), .13, m, (1.1, .9, .7))], m, .012, 6, .018, .08)
    elif s.assis:
        blob([tube([(d * .07, .02, .10), (d * .09, -.20, .125), (d * .09, -.37, .09), (d * .09, -.42, -.05), (d * .08, -.41, ourlet - s.hip + .08)], .105 * s.g, m, taper=[1.3, 1.2, 1.1, 1.0, 1.05]) for d in (-1, 1)] + [ball((0, -.18, .10), .16 * s.g, m, (1.05, 1.5, .55)), ball((0, -.41, -.10), .14, m, (1.05, .45, 1.1)), ball((0, .02, .09), .17 * s.g, m, (1.1, .9, .7))], m, .013, 6, .022, .10)
    else: jupe_(ourlet, s.hz + .09, .148 * s.g, large, m, plis, amp)
def tablier_(s, t, bas=.36):
    if s.assis: blob([ball((0, -.22, .185), .19, t, (.92, 1.15, .16)), ball((0, -.435, .02), .16, t, (1, .12, 1.0))], t, .010, 4, .01)
    else: jupe_(bas, s.hz + .095, .160 * s.g, .345 * s.g, t, 8, .02, .84, (0, -.045))
    blob([box((0, -.128 * s.g, s.hz + .11), (.19, .03, .23), t, .012)], t, .008, 3); torus((0, 0, s.hz + .10), .150 * s.g, .017, t, sc=(1, .76, 1))
    for d in (-1, 1): tube([(d * .085, -.132 * s.g, s.hz + .32), (d * .10, -.09, s.nk - .06), (d * .08, 0, s.nk - .015)], .013, t)
def ceinture(s, c, z=None, r=.150): torus((0, 0, (z or s.hz + .10)), r * s.g, .015, mat(c, .35), sc=(1, .76, 1))
def uni(s, m, R=(.200, .188, .185, .205, .212, .165, .07), bas=-.07): torse(s.hz + bas, s.nk - .02, [q * s.g for q in R], m)
def cardigan(s, m, bout=(.7, .6, .4)):
    for d in (-1, 1): tube([(d * .045, -.10, s.nk - .03), (d * .035, -s.ep * .80, s.nk - .16), (d * .022, -s.ep * .82, s.hz + .08)], .014, m)
    boutons(s, 4, bout, s.hz + .12, s.nk - .20)

@gens
def suz11(v=''):
    s = Perso(1.38, .235); b = tissu((.075, .17, .42)); w = tissu(CRE); s.tete('tresses', BLOND, enfant=1, bouche=.2 if v != 'e' else -.3, sourcil=.35 if v != 'e' else 1.4, incl=-4, parle=1.0 if v == 'e' else 0)
    s.mollets(s.mp, (.12, .05, .03), z1=.42, sock=w, talon=0); jupe_(.27, s.hip + .07, .128, .27, b, 13); torse(s.hip, s.nk - .02, [.128, .125, .138, .148, .125, .06], w)
    if v == 'e': s.bras(s.pose('leve')(-1), s.pose('leve')(1), w, r=.046, nu=1, doigts=((0, -.2, 1), (0, -.2, 1)))
    elif v == 'c': s.bras(((-.18, -.10, s.nk - .02), (-.10, -.18, s.nk + .27)), ((.20, -.06, s.nk - .06), (.02, -.19, s.nk + .14)), w, r=.046, nu=1, doigts=((.1, 0, 1), (-.1, 0, 1)))
    else: poser(s, 'long', 'coeur', w, r=.046, nu=1)
    for d in (-1, 1): tube([(d * .07, -.115, s.hip + .06), (d * .075, -.125, s.nk - .16), (d * .06, 0, s.nk - .03)], .014, b)
    col_claudine(s, w, .08)
@gens
def luc6(v=''):
    s = Perso(1.12, .235); c = tissu((.70, .25, .17), (.80, .62, .48), 'vichy', 15); w = tissu(CRE); s.tete('couettes', AUBURN, enfant=1, bouche=.9 if v != 'e' else -.3, sourcil=.5, incl=7, parle=1.0 if v == 'e' else 0, joue=1.04)
    s.mollets(s.mp, (.45, .06, .04), z1=.34, sock=w, talon=0, sch=.8); jupe_(.19, s.hip + .05, .118, .25, c, 12); torse(s.hip - .02, s.nk - .02, [.120, .118, .128, .134, .115, .06], c)
    if v == 'e': s.bras(s.pose('leve')(-1), s.pose('leve')(1), c, r=.046, nu=1, doigts=((0, -.2, 1), (0, -.2, 1)))
    elif v == 'c': s.bras(((-.16, -.10, s.nk - .02), (-.07, -.17, s.nk + .24)), ((.18, -.06, s.nk - .06), (.03, -.18, s.nk + .13)), c, r=.046, nu=1, doigts=((.1, 0, 1), (-.1, 0, 1)))
    else: poser(s, 'dos', 'leve', c, r=.046, nu=1)
    col_claudine(s, w, .08); ceinture(s, (.75, .70, .6), s.hip + .06, .122)
@gens
def suzbleu(v=''):
    s = Perso(1.62, .245); m = tissu((.022, .085, .42), (.75, .80, .90), 'pois', 10, sheen=.5); s.tete('carre', BLOND, bouche=.8, sourcil=.4, incl=-7, levres=(.60, .06, .06)); s.mollets(s.mp, (.70, .68, .64), z1=.5, talon=.04)
    robe(s, m, .36, 16, .40, amp=.10); s.bras(s.pose('hanche')(-1), ((.26, -.05, s.nk - .30), (.38, -.12, s.nk - .52)), m, nu=1, doigts=((0, -1, -.3), (.5, -.3, -.8))); ceinture(s, (.75, .70, .62), s.hip + .10); torus((0, -.01, s.nk + .015), .066, .010, mat((.9, .88, .82), .2, coat=1))
@gens
def lucrouge(v=''):
    s = Perso(1.60, .245); m = tissu((.56, .012, .012), sheen=.7); s.tete('long', AUBURN, bouche=1.1, sourcil=.5, incl=9, levres=(.62, .03, .03)); s.mollets(s.mp, (.45, .012, .012), z1=.5, talon=.04)
    robe(s, m, .33, 17, .46, amp=.13); s.bras(((-.24, -.02, s.nk - .24), (-.34, -.10, s.nk - .06)), ((.25, -.05, s.nk - .30), (.37, -.10, s.nk - .50)), m, nu=1, doigts=((-.3, -.3, .8), (.6, -.2, -.6))); ceinture(s, (.10, .01, .01), s.hip + .10)
@gens
def lucchemise(v=''):
    s = Perso(1.60, .245, assis=v == 'a'); m = tissu((.72, .69, .63), bump=.35); s.tete('long', AUBURN, bouche=.25, sourcil=.9, incl=6, baisse=8, yeux='bas', col=PALE); s.mollets(s.mp, (.42, .22, .22), z1=.42, talon=0)
    robe(s, m, .17, 9, .30, R=[.158, .152, .160, .172, .150, .07], amp=.05); poser(s, 'ventre', 'ventre', m, r=.066); ch = tissu((.50, .26, .28), sheen=.8, bump=.5); blob([tube([(d * .06, -.12, s.nk - .28), (d * .15, -.08, s.nk - .13), (d * .13, .06, s.nk - .03), (0, .10, s.nk - .02)], .058, ch, taper=[.5, 1, 1.1, 1]) for d in (-1, 1)] + [ball((0, .09, s.nk - .16), .16, ch, (1.1, .4, 1))], ch, .012, 5, .015, .06)
def manteau_luc(s, dos=False, b=False):
    m = tissu((.045, .17, .13), sheen=.6, bump=.35); s.mollets(mat((.30, .19, .13), .6), (.10, .04, .03), z1=.42, talon=.04); robe(s, m, .30, 8, .31, R=[.170, .158, .175, .192, .162, .07], amp=.04)
    if not dos: boutons(s, 4, (.62, .40, .16), s.hip + .02, s.nk - .16); 
    blob([torus((0, 0, s.nk - .005), .088, .034, m, (8, 0, 0))] + [ball((d * .075, -.10, s.nk - .06), .065, m, (1, .5, .8), (20, 0, -d * 25)) for d in (-1, 1)], m, .010, 4); ceinture(s, (.05, .12, .09), s.hip + .10, .160); return m
@gens
def lucmanteau(v=''):
    s = Perso(1.62, .245); s.tete('long', AUBURN, bouche=-.35, sourcil=1.2, incl=5, chapeau=lambda c, r: beret(c, r, (.45, .035, .03)), regard=-1); m = manteau_luc(s)
    if v == 'b': s.bras(((-.23, -.05, s.nk - .32), (.04, -.26, s.nk - .40)), ((.23, -.05, s.nk - .34), (-.02, -.27, s.nk - .33)), m, r=.066); bebe_(s, (.02, -.21, s.nk - .28))
    else: poser(s, 'long', 'ventre', m, r=.066)
@gens
def lucdos(v=''):
    s = Perso(1.62, .245); s.tete('long', AUBURN, chapeau=lambda c, r: beret(c, r, (.45, .035, .03)), baisse=6); m = manteau_luc(s, True)
    if v == 'b': s.bras(((-.23, -.05, s.nk - .32), (.04, -.26, s.nk - .40)), ((.23, -.05, s.nk - .34), (-.02, -.27, s.nk - .33)), m, r=.066); bebe_(s, (.02, -.21, s.nk - .28))
    else: poser(s, 'long', 'ventre', m, r=.066)
    tourner(168)
@gens
def suz23(v=''):
    s = Perso(1.62, .245, assis=v == 'a'); r = tissu((.42, .15, .19)); j = tissu((.22, .08, .11)); s.tete('chignon', BLOND, bouche=.1, sourcil=.9, incl=-5, levres=(.55, .20, .18)); s.mollets(s.mp, (.07, .03, .03)); 
    robe(s, j, .33, 12, .30); torse(s.hz + .04, s.nk - .02, [.156, .152, .168, .186, .156, .07], r, disp=.014); poser(s, 'ventre' if v != 'a' else 'genou', 'coeur' if v != 'a' else 'genou', r); cardigan(s, r); col_claudine(s, tissu(CRE))
    tube([(-.07, -.10, s.nk - .03), (-.10, -.15, s.nk - .20), (-.09, -.15, s.nk - .34)], .008, mat((.85, .68, .12), .5)); 
@gens
def suzquai(v=''):
    s = Perso(1.62, .245); m = tissu((.36, .13, .055), sheen=.6, bump=.35); s.tete('chignon', BLOND, bouche=-.5, sourcil=1.1, incl=-4, levres=(.50, .18, .15), regard=1, parle=.0); s.mollets(mat((.32, .20, .14), .6), (.05, .025, .02), z1=.42, talon=.04)
    robe(s, m, .30, 8, .31, R=[.170, .158, .175, .192, .162, .07], amp=.04); boutons(s, 4, (.10, .05, .03), s.hip + .02, s.nk - .17); echarpe(s, tissu((.62, .52, .36), bump=.5), .30)
    if v == 'b': s.bras(((-.23, -.05, s.nk - .32), (.04, -.26, s.nk - .40)), ((.23, -.05, s.nk - .34), (-.02, -.27, s.nk - .33)), m, r=.066); bebe_(s, (.02, -.21, s.nk - .28))
    else: s.bras(s.pose('long')(-1), ((.24, -.08, s.nk - .26), (.30, -.26, s.nk - .18)), m, r=.066, doigts=((0, -.4, -1), (.4, -.8, .4)))
@gens
def suz35(v=''):
    s = Perso(1.62, .25); r = tissu((.46, .085, .06), (.72, .50, .34), 'pois', 11); s.tete('chignon', (.50, .29, .10), bouche=.75, sourcil=.35, incl=6, levres=(.55, .10, .09)); s.mollets(s.mp, (.10, .04, .03)); robe(s, r, .32, 14, .33); 
    s.bras(((-.24, .0, s.nk - .30), (-.13, -.28, s.nk - .34)), s.pose('hanche')(1), r, nu=1, doigts=((.2, -.8, .4), (0, -1, -.3))); tablier_(s, tissu((.74, .71, .64))); col_claudine(s, tissu(CRE))
    cu = mat((.36, .19, .08), .5); tube([(-.13, -.33, s.nk - .40), (-.13, -.36, s.nk - .14)], .012, cu); ball((-.13, -.365, s.nk - .10), .034, cu, (1, .5, 1.3))
@gens
def suz50(v=''):
    s = Perso(1.62, .25, assis=v == 'a'); r = tissu((.22, .13, .28)); j = tissu((.10, .08, .13)); s.tete('carre', CENDRE, bouche=-.35, sourcil=.9, incl=-3, baisse=7 if v == 'a' else 0, yeux='bas' if v == 'a' else 'ouvert', age=1); s.mollets(mat((.32, .20, .14), .6), (.05, .03, .03)); robe(s, j, .30, 8, .29, amp=.04); torse(s.hz + .02, s.nk - .02, [.164, .158, .172, .188, .158, .07], r)
    s.bras(((-.23, -.06, s.nk - .32), (-.09, -.40, .36)), ((.23, -.06, s.nk - .32), (.09, -.40, .36)), r) if v == 'a' else poser(s, 'coeur', 'ventre', r); cardigan(s, r, (.5, .4, .3)); col_claudine(s, tissu(CRE))
@gens
def helene(v=''):
    s = Perso(1.52, .25, gros=1.10, assis=v == 'a'); r = tissu((.18, .075, .16)); j = tissu((.12, .05, .11)); s.tete('chignon', (.50, .49, .49), bouche=.55, sourcil=.5, incl=5, baisse=-3, yeux='ferme', age=2, col=PALE); s.mollets(mat((.20, .13, .11), .6), (.03, .02, .02)); robe(s, j, .24, 10, .32, amp=.04)
    torse(s.hz + .02, s.nk - .02, [q * 1.1 for q in (.166, .160, .176, .188, .158, .07)], r); poser(s, 'genou' if v == 'a' else 'ventre', 'genou' if v == 'a' else 'ventre', r); ch = tissu((.34, .30, .36), sheen=.8, bump=.6); blob([tube([(d * .02, -.17, s.nk - .33), (d * .15, -.12, s.nk - .17), (d * .17, .04, s.nk - .06), (0, .12, s.nk - .03)], .062, ch, taper=[.4, 1, 1.15, 1]) for d in (-1, 1)] + [ball((0, .10, s.nk - .18), .19, ch, (1.15, .45, 1))], ch, .012, 5, .016, .05); ball((0, -.205, s.nk - .33), .022, mat((.62, .50, .25), .2, metal=1))
def base_homme(h=1.76, r=.245, **k): return Perso(h, r, True, **k)
@gens
def henri(v=''):
    s = base_homme(assis=v == 'a'); n = tissu((.026, .045, .13), bump=.3); s.tete('court', BRUN, must=BRUN, bouche=0, sourcil=.45, incl=-4, chapeau=kepi); s.jambes(n, (.02, .015, .012)); uni(s, n); boutons(s, 5, (.8, .50, .14), s.hz + (.05 if v != 'a' else .12), s.nk - .15)
    if v == 'a': poser(s, 'genou', 'genou', n, r=.068)
    else: poser(s, 'long', 'leve', n, r=.068)
    torus((0, 0, s.nk - .004), .082, .024, tissu((.62, .60, .55))); torus((0, .0, s.nk - .03), .098, .022, n); sac(s) if v != 'a' else None
def sac(s, d=1):
    c = mat((.24, .10, .035), .45, coat=.3, col2=(.15, .06, .02), pat='bruit', scale=5); tube([(-.17, -.05, s.nk - .06), (0, -.175, s.nk - .24), (.22, -.10, s.hz + .06)], .018, c); tube([(-.17, .02, s.nk - .06), (.02, .15, s.nk - .25), (.22, .06, s.hz + .06)], .018, c)
    box((.27, -.02, s.hz - .20), (.11, .32, .26), c, .03, (0, 0, 6)); box((.315, -.02, s.hz - .08), (.05, .33, .15), c, .02, (0, 0, 6)); box((.31, -.06, s.hz + .03), (.02, .15, .09), mat((.85, .80, .68), .8), .003, (0, 8, 6))
@gens
def henri23(v=''):
    s = base_homme(1.74, assis=v == 'a'); w = tissu((.44, .32, .18), sheen=.3); p = tissu((.16, .12, .10)); s.tete('gomina', NOIR, must=NOIR, bouche=.0, sourcil=.7, incl=4); s.jambes(p, (.06, .025, .015)); uni(s, w); poser(s, 'poche' if v != 'a' else 'genou', 'long' if v != 'a' else 'genou', w, r=.066)
    col_v(s, w, c2=tissu((.70, .68, .63))); panel([(-.016, -.185, s.nk - .06), (.016, -.185, s.nk - .06), (.024, -.205, s.nk - .25), (0, -.205, s.nk - .28), (-.024, -.205, s.nk - .25)], tissu((.42, .03, .025)), .012); torus((0, 0, s.nk - .002), .078, .022, tissu((.70, .68, .63))); boutons(s, 2, (.12, .06, .03), s.hz + .06, s.hz + .16)
@gens
def henri27(v=''):   # quai, 1962
    s = base_homme(1.74); w = tissu((.17, .15, .125), sheen=.4, bump=.35); s.tete('gomina', NOIR, must=NOIR, bouche=.0, sourcil=1.1, incl=-5, baisse=4); s.jambes(tissu((.07, .065, .06)), (.03, .02, .015)); uni(s, w, bas=-.20, R=(.225, .205, .190, .190, .208, .214, .165, .07)); poser(s, 'poche', 'poche', w, r=.070); col_v(s, w, c2=tissu((.66, .64, .60))); echarpe(s, tissu((.09, .13, .24), bump=.5), .26); boutons(s, 3, (.05, .03, .02), s.hz - .06, s.hz + .18)
@gens
def henri54(v=''):
    s = base_homme(1.74, gros=1.07, assis=v == 'a'); w = tissu((.21, .13, .075), sheen=.6, bump=.5, fils=60); s.tete('court', GRIS, must=GRIS, bouche=.0, sourcil=.7, incl=5, age=1); s.jambes(tissu((.075, .07, .075)), (.03, .02, .015)); uni(s, w)
    s.bras(((-.25, -.06, s.nk - .32), (-.10, -.40, .36)), ((.25, -.06, s.nk - .32), (.10, -.40, .36)), w, r=.068) if v == 'a' else poser(s, 'long', 'ventre', w, r=.068); torus((0, 0, s.nk - .002), .082, .024, tissu((.60, .62, .66)))
    for d in (-1, 1): tube([(d * .055, -.10, s.nk - .02), (0, -.175, s.nk - .20)], .016, w)
@gens
def henri54m(v=''):   # il remet son manteau, prêt à sortir
    s = base_homme(1.74, gros=1.07); w = tissu((.13, .10, .08), sheen=.6, bump=.4); s.tete('court', GRIS, must=GRIS, bouche=.0, sourcil=.9, incl=4, age=1, baisse=14, yeux='bas'); s.jambes(tissu((.05, .045, .05)), (.03, .02, .015)); uni(s, w, bas=-.24, R=(.235, .212, .196, .190, .208, .214, .165, .07)); s.bras(((-.24, -.04, s.nk - .33), (-.04, -.30, s.nk - .40)), ((.25, -.04, s.nk - .32), (.06, -.32, s.nk - .36)), w, r=.072); echarpe(s, tissu((.40, .09, .04), bump=.5), .28); boutons(s, 3, (.04, .03, .02), s.hz - .08, s.hz + .16)
def claire_(hc, v):
    s = Perso(1.24, .235, assis=v == 'a'); y = tissu((.62, .33, .045)); w = tissu(CRE); s.tete('couettes', hc, enfant=1, bouche=1.0, sourcil=.5, incl=-7); s.mollets(s.mp, (.28, .05, .03), z1=.38, sock=w, talon=0, sch=.8)
    if s.assis: robe(s, y, .30, R=[.125, .122, .135, .145, .12, .06])
    else: jupe_(.22, s.hip + .06, .125, .265, y, 12); torse(s.hip, s.nk - .02, [.13, .125, .138, .148, .12, .06], y)
    poser(s, 'genou' if v == 'a' else 'dos', 'leve' if v != 'a' else 'menton', y, r=.050); col_claudine(s, w, .085); boutons(s, 3, (.75, .72, .65), s.hz + .16, s.nk - .13, -.128, r=.012)
@gens
def claire(v=''): claire_(ROUX, v)
@gens
def claireb(v=''): claire_(BRUN, v)
@gens
def marcel(v=''):
    s = Perso(1.86, .25, True, gros=1.18); m = tissu((.62, .59, .52), (.055, .10, .20), 'raie', 7); p = tissu((.055, .085, .17), bump=.35); s.tete('court', BRUN, must=BRUN, bouche=0, sourcil=.3, incl=3, chapeau=lambda c, r: casquette(c, r, (.045, .05, .07))); s.jambes(p, (.05, .025, .015), bouffe=1.12); uni(s, m)
    poser(s, 'hanche', 'long', m, r=.076, main=1.15) if v != 'c' else s.bras(s.pose('leve')(-1), s.pose('long')(1), m, r=.076, main=1.15); torse(s.hz - .08, s.hz + .13, [.24, .243, .235], p, disp=0)
    for d in (-1, 1): tube([(d * .11, -.165, s.hz + .12), (d * .125, -.175, s.nk - .22), (d * .11, -.02, s.nk - .035)], .021, mat((.14, .055, .02), .5)); cyl((d * .112, -.182, s.hz + .13), .018, .012, mat((.8, .5, .15), .2, metal=1), rot=(90, 0, 0), seg=12)
@gens
def marcel62(v=''):
    s = Perso(1.78, .25, True, gros=1.16, assis=v == 'a'); m = tissu((.12, .15, .10), bump=.5, fils=60); s.tete('court', GRIS, must=GRIS, bouche=0, sourcil=.5, incl=-4, age=1, chapeau=lambda c, r: casquette(c, r, (.12, .095, .065))); s.jambes(tissu((.08, .07, .06)), (.05, .025, .015), bouffe=1.1); uni(s, m); poser(s, 'genou' if v == 'a' else 'poche', 'genou' if v == 'a' else 'long', m, r=.076, main=1.12)
    col_v(s, m, c2=tissu((.64, .61, .54))); torus((0, 0, s.nk - .002), .084, .024, tissu((.64, .61, .54)))
@gens
def joris(v=''):
    s = Perso(1.80, .245, True, gros=1.05); m = tissu((.70, .68, .62), (.025, .05, .16), 'raie', 9); p = tissu((.03, .045, .10)); s.tete('boucles', ROUX, bouche=.9, sourcil=.5, incl=-6, nez=1.05); s.jambes(p, (.04, .02, .015)); uni(s, m); s.bras(s.pose('poche')(-1), ((.30, -.02, s.nk - .28), (.20, -.20, s.nk - .06)), m, r=.068, doigts=((0, -1, -.3), (-.5, -.3, .7))); torus((0, 0, s.nk - .01), .085, .022, m); fo = tissu((.45, .03, .03)); torus((0, -.005, s.nk + .012), .086, .020, fo); [ball((d * .03, -.115, s.nk - .045), .028, fo, (.7, .5, 1.5), (0, d * 24, 0)) for d in (-1, 1)]; ceinture(s, (.10, .05, .03), s.hz + .03, .185)
@gens
def perrin(v=''):
    s = Perso(1.52, .245, gros=1.04); r = tissu((.12, .20, .10), bump=.4); j = tissu((.09, .13, .08)); s.tete('chignon', GRIS, bouche=.1, sourcil=1.0, incl=9, tourne=-10, age=1, lunettes=(.45, .28, .06), nez=1.25, regard=1); s.mollets(mat((.30, .19, .14), .6), (.06, .03, .02)); robe(s, j, .30, 9, .30, amp=.04); torse(s.hz + .02, s.nk - .02, [.170, .164, .178, .190, .158, .07], r); poser(s, 'ventre', 'menton', r); cardigan(s, r, (.6, .45, .2)); col_claudine(s, tissu(CRE)); torus((0, -.01, s.nk - .03), .09, .009, mat((.8, .76, .68), .15, coat=1), (14, 0, 0))
@gens
def bebert(v=''):
    s = base_homme(1.66, gros=1.12); n = tissu((.026, .045, .13), bump=.3); s.tete('court', BLOND, bouche=.8, sourcil=.5, chapeau=kepi); s.jambes(n, (.02, .015, .012)); uni(s, n); poser(s, 'long', 'hanche', n, r=.072); sac(s)
@gens
def camille(v=''):
    s = Perso(1.66, .25, assis='a' in v); y = tissu((.66, .40, .07), bump=.6, fils=55, sheen=.6); s.tete('boucles', (.24, .075, .022), bouche=.5, sourcil=.45, incl=5, tourne=TETE.get('camille', 0), levres=(.58, .20, .17), parle=.9 if 'p' in v else 0, yeux='ferme' if 'c' in v else 'ouvert', regard=-1); s.jambes(tissu((.055, .10, .21), bump=.3), (.55, .53, .49), ecart=.085, bouffe=.86); torse(s.hz - .02, s.nk - .02, [.178, .172, .176, .188, .160, .075], y); poser(s, 'genou' if s.assis else 'poche', 'genou' if s.assis else 'ventre', y, r=.066); torus((0, 0, s.nk), .078, .030, y)
@gens
def claire59(v=''):
    s = Perso(1.63, .25); t = tissu((.045, .15, .16), bump=.35); s.tete('carre', (.42, .15, .055), bouche=.15, sourcil=.8, incl=-4, age=1, lunettes=(.10, .035, .02), levres=(.52, .16, .14), parle=.9 if 'p' in v else 0, yeux='ferme' if 'c' in v else 'ouvert', regard=1); s.jambes(tissu((.05, .05, .065)), (.08, .04, .03), ecart=.085, bouffe=.9); torse(s.hz - .10, s.nk - .02, [.192, .180, .168, .178, .190, .158, .07], t); poser(s, 'coeur', 'ventre', t); echarpe(s, tissu((.62, .33, .10), bump=.5), .30)
@gens
def suz82(v=''):   # dans son fauteuil : origine au sol
    f = tissu((.055, .15, .145), sheen=.7, bump=.35); wd = mat((.13, .055, .022), .35, coat=.4)
    blob([box((0, .10, .20), (.86, .74, .26), f, .08), box((0, .43, .30), (.90, .22, .98), f, .10), ball((0, .43, 1.22), .40, f, (1.08, .28, .55))] + [box((d * .43, .36, .62), (.20, .26, .56), f, .09) for d in (-1, 1)], f, .016, 6, .012, .1)
    for d in (-1, 1): blob([box((d * .47, .04, .22), (.17, .80, .36), f, .07), tube([(d * .475, .40, .60), (d * .475, .0, .60), (d * .475, -.36, .585)], .092, f)], f, .014, 6, .008, .1)
    blob([box((0, .02, .44), (.72, .74, .13), f, .06)], f, .012, 5)
    for x in (-.40, .40): lathe((x, -.27, 0), [(.022, 0), (.04, .10), (.05, .20)], wd, 16)
    [ball((d * .475, -.445, .585), .055, f, (1, .35, 1)) for d in (-1, 1)]; [cyl((x, .305, z), .014, .012, wd, rot=(90, 0, 0), seg=10) for x, z in ((-.2, .95), (.2, .95), (0, 1.12), (0, .82))]
    av = set(bpy.data.objects); s = Perso(1.50, .25, assis=True); r = tissu((.36, .27, .42), bump=.7, fils=50, sheen=.7); tr = 't' in v; s.tete('boucles', BLANC, bouche=0 if 'p' in v else -1.0 if tr else .45, sourcil=2.1 if tr else .6, incl=-6, tourne=TETE.get('suz82', 0), age=2, col=PALE, parle=(.6 if tr else .85) if 'p' in v else 0, yeux='ferme' if 'c' in v else 'bas' if tr else 'ouvert', lunettes=(.34, .20, .07), regard=1, larme=tr)
    s.mollets(mat((.42, .28, .22), .6), (.25, .10, .12), talon=0); robe(s, tissu((.16, .14, .22)), .26, R=[.17, .165, .175, .185, .155, .07]); torse(s.hz + .02, s.nk - .02, [.176, .172, .180, .192, .160, .075], r); poser(s, 'genou', 'genou', r); cardigan(s, r, (.75, .72, .66)); col_claudine(s, tissu(CRE))
    pl = tissu((.50, .10, .07), (.72, .60, .42), 'vichy', 9, bump=.6, sheen=.7); blob([box((0, -.21, .135), (.60, .54, .10), pl, .045), box((0, -.485, -.33), (.58, .09, .54), pl, .04), ball((-.13, -.24, .20), .15, pl, (.9, 1.7, .45)), ball((.13, -.24, .20), .15, pl, (.9, 1.7, .45)), ball((-.13, -.49, -.05), .13, pl, (1, .55, 2.0)), ball((.13, -.49, -.05), .13, pl, (1, .55, 2.0))], pl, .013, 9, .035, .12)
    e = link(bpy.data.objects.new("s", None)); bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - av - {e}:
        if not o.parent: o.parent = e
    coudre_differe.append((e, (0, -.02, .53)))
def bebe_(s, p):
    x, y, z = p; w = tissu((.76, .70, .58), bump=.6, sheen=.8); blob([ball((x + .02, y, z - .02), .105, w, (1.75, .85, .85), (0, -16, 0)), torus((x - .125, y - .012, z + .045), .075, .034, w, (68, 0, 24))], w, .009, 4, .012, .05)
    m = peau(PALE, [((x - .15, y - .08, z + .03), .2, (.75, .25, .18))]); ball((x - .125, y - .02, z + .05), .080, m); ball((x - .125, y - .095, z + .047), .013, m); ball((x - .118, y + .01, z + .085), .070, poil(ROUX), (1, .9, .8)); [tube([(x - .125 + d * .044, y - .082, z + .056), (x - .125 + d * .032, y - .092, z + .050), (x - .125 + d * .018, y - .094, z + .056)], .005, mat(INK)) for d in (-1, 1)]
coudre_differe = []; TOURNE = [0]
TETE = {}   # tête tournée vers l'interlocuteur (degrés)
def tourner(a): TOURNE[0] = a
def batir(nom, v='', pos=(0, 0, 0), az=0, k=1):
    """Construit la personne puis la pose dans la scène."""
    av = set(bpy.data.objects); TOR.clear(); coudre_differe.clear(); TOURNE[0] = 0; G[nom](v); 
    dec = [o for o in ()]
    for m, L_ in list(TOR.values()):
        par = L_[0].parent; blob(L_, m, .012, 7, .014, .11)
        if par:
            o = bpy.context.object; o.parent = par
    TOR.clear()
    for e, p in coudre_differe: e.location = p
    r = link(bpy.data.objects.new(nom, None)); bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - av - {r}:
        if not o.parent: o.parent = r
    r.location = pos; r.rotation_euler = (0, 0, math.radians(az + TOURNE[0])); r.scale = (k,) * 3; return r
