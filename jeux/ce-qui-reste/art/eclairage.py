"""Une lumière par souvenir, commune au décor et aux personnages qu'on y pose.
cle : (gauche° dans le décor, hauteur°, couleur, force décor, force objets, douceur). 90 = de la gauche, 135 = perpendiculaire au mur gauche."""
from lib import *
RIG = {
 'cuisine': dict(cy=1.3, l=6.3, nuit=(.026, .012, .008), rais=[('g', -.65, 1.42, 1.15, 1.15, .34)], monde=(1, .80, .58), ciel=.34, cle=(117, 40, (1, .76, .46), 34, 3.6, .02), appoint=((1, .82, .64), 110), contre=((.55, .66, 1), 26)),
 'octobre': dict(cy=1.3, l=6.3, nuit=(.011, .012, .017), rais=[('g', -.65, 1.42, 1.15, 1.15, .14)], monde=(.72, .82, 1), ciel=.46, cle=(117, 40, (.80, .88, 1), 17, 2.4, .10), appoint=((1, .76, .54), 95), contre=((.60, .74, 1), 40), sat=1.02),
 'ecluse': dict(cy=.75, l=6.3, nuit=(.016, .030, .020), ext=(3.6, 6.4), monde=(.70, .84, 1), ciel=.50, cle=(62, 40, (1, .86, .60), 4.6, 4.0, .02), appoint=((1, .9, .8), 12), contre=((.6, .8, 1), 14)),
 'bal': dict(cy=.9, l=6.8, nuit=(.010, .009, .030), ext=(3.7, 6.4), monde=(.30, .36, .85), ciel=.42, cle=(130, 50, (.45, .55, 1), 1.0, 1.4, .1), appoint=((1, .60, .30), 34), contre=((1, .46, .22), 60), expo=.95),
 'noel': dict(cy=1.95, l=7.0, az=0, nuit=(.024, .007, .009), mur=(4.0, 5.6), monde=(1, .62, .42), ciel=.24, cle=(35, 48, (1, .70, .42), 1.0, 2.0, .3), appoint=((1, .66, .38), 46), contre=((1, .58, .28), 50), sol=(-1.0, -3.4), expo=.5),
 'atelier': dict(cy=1.0, l=6.5, nuit=(.012, .010, .024), rais=[('g', -.55, 1.0, 1.1, 1.35, .16)], monde=(.62, .62, 1), ciel=.24, cle=(124, 38, (.52, .66, 1), 9, 1.5, .03), appoint=((1, .62, .34), 48), contre=((1, .48, .20), 60), expo=.5, sol=(-2.9, -5.2)),
 'quai': dict(cy=1.1, l=6.3, nuit=(.012, .016, .026), ext=(4.0, 6.3), monde=(.62, .74, 1), ciel=.46, cle=(65, 46, (.78, .86, 1), 1.7, 2.2, .3), appoint=((1, .74, .48), 34), contre=((1, .66, .36), 44), sat=1.12, expo=.65),
 'tournee': dict(cy=.15, l=7.4, az=0, el=50, nuit=(.016, .030, .014), ext=(3.7, 6.2), monde=(.74, .86, 1), ciel=.46, cle=(58, 36, (1, .84, .56), 4.8, 4.2, .02), appoint=((1, .9, .8), 10), contre=((.6, .8, 1), 12), sol=(-3.0, -5.4)),
 'panne': dict(cy=1.3, l=6.3, nuit=(.010, .009, .016), monde=(.95, .88, 1), ciel=.42, cle=(60, 48, (1, .88, .72), 1.6, 2.4, .3), appoint=((1, .82, .62), 60), contre=((.7, .8, 1), 26)),
 'bureau': dict(cy=.1, l=6.9, az=0, el=62, nuit=(.014, .010, .009), ext=(6.5, 9), monde=(.70, .74, 1), ciel=.16, cle=(105, 44, (1, .72, .40), 3.4, 3.2, .10), appoint=((1, .80, .55), 20), contre=((.6, .7, 1), 14), sol=(-3.4, -7.0)),
 'grenier': dict(cy=1.25, l=6.3, nuit=(.016, .009, .006), rais=[('d', -.1, 1.25, .80, .80, .55)], monde=(.70, .74, 1), ciel=.26, cle=(212, 40, (1, .74, .40), 24, 2.6, .02), appoint=((1, .74, .48), 46), contre=((1, .72, .40), 70), expo=1.0),
 'salon': dict(cy=1.3, l=6.3, nuit=(.020, .010, .014), rais=[('g', -.3, .55, 1.7, 1.85, .30)], monde=(1, .80, .74), ciel=.30, cle=(121, 27, (1, .62, .32), 13, 3.2, .02), appoint=((1, .82, .70), 70), contre=((.66, .60, 1), 34)),
 'parole': dict(cy=0, nuit=(.020, .010, .014), monde=(1, .80, .74), ciel=.30, cle=(121, 24, (1, .62, .32), 13, 3.0, .02), appoint=((1, .80, .66), 60), contre=((1, .60, .34), 60)),
}
def eclairer(n, decor):
    r = RIG[n]; az = r.get('az', 45); g, h, c, p0, p1, d = r['cle']; sun(az, g if decor else (g if g < 80 else 62), h, c, p0 if decor else p1, d if decor else .22); a = math.radians(az)
    def E(x, y, z): return (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z)     # repère de l'écran (y : profondeur)
    ca, pa = r['appoint']; area(E(3.5, -7, 6), E(0, 0, .6), 5, ca, pa * (4 if decor else 1.5)); cc, pc = r['contre']
    area(E(4.5, -1.5, 5), E(0, 0, .6), 3, cc, pc * 3) if decor else area(E(3.2, 2.6, 2.6), E(0, 0, .8), 2, cc, pc * 1.8)
