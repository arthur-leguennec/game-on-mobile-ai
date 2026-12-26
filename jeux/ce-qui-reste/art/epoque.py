"""Chaque souvenir a la pellicule de son année : autochrome passé, Kodachrome, Agfa qui vire au magenta, tirage de 1989, numérique neutre d'aujourd'hui."""
import numpy as np
# ombres (ajout), hautes lumières (gain), saturation, contraste
E = dict(
    ecluse=((.020, .034, .030), (1.03, 1.00, .88), .74, .04), bal=((.004, .000, .018), (1.05, .98, .94), 1.10, .16),
    atelier=((.034, .014, .034), (1.01, .97, .93), .74, .02), quai=((.014, .024, .040), (.97, 1.00, 1.03), .56, .08),
    noel=((.016, .000, .006), (1.04, .97, .90), 1.02, .12), tournee=((.044, .026, .012), (1.04, 1.01, .84), .84, .00),
    cuisine=((.040, .016, .020), (1.05, 1.00, .85), .90, .02), panne=((.000, .004, .012), (1., 1., 1.), .90, .06),
    bureau=((.010, .014, .020), (1.00, 1.00, .97), .82, .06), octobre=((.010, .030, .036), (.98, 1.02, .98), .72, .08),
    grenier=((.030, .018, .008), (1.02, .99, .90), .66, .06), salon=((.000, .002, .006), (.98, 1.00, 1.05), .84, .06), parole=((.000, .002, .006), (.98, 1.00, 1.05), .84, .06))
def tirage(n, a):
    """a : rgb sRGB 0-1, modifié selon l'époque du souvenir n."""
    if n not in E: return a
    o, g, s, c = E[n]; o, g = np.array(o, np.float32), np.array(g, np.float32); l = (a @ np.array([.3, .59, .11], np.float32))[..., None]
    a = l + (a - l) * s; a = a + c * (a - .5) * (1 - np.abs(2 * a - 1)) * 2; a = a * (1 + (g - 1) * np.clip(l * 1.6, 0, 1)) + o * (1 - np.clip(l, 0, 1)) ** 2; return np.clip(a, 0, 1)
