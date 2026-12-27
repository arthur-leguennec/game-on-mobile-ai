# Ce qui reste

Jeu mobile d'enquête et de mémoire, en français, vertical, à un doigt, hors ligne.

Suzanne, quatre-vingt-deux ans, déménage lundi et oublie. Tu entres dans ses souvenirs, des scènes peintes à la gouache, et tu retrouves la vraie scène par déduction. Chaque souvenir a sa propre règle. Chaque correction change les autres. Six souvenirs sont faux parce que la vérité lui faisait trop mal : une scène montre cette blessure, puis tu choisis ce que tu lui répéteras, la vérité ou sa version.

Chaque souvenir s'ouvre sur son but (ce qu'elle raconte, ce qui cloche, quoi faire), à revoir avec le bouton « ? », et se termine par ce qu'on vient d'apprendre. Le carnet remet toute l'histoire dans l'ordre. Les dialogues se remontent avec « Revenir », en balayant vers la droite ou avec le bouton retour du téléphone.

- 13 souvenirs dans 12 fenêtres, 6 choix, 6 fins, 12 éclats cachés.
- Durée : environ 1 h 15 à 2 h pour une première partie. C'est une estimation, aucun joueur n'a encore été chronométré.
- Sauvegarde automatique, aide graduée (où regarder, quel indice coince, pourquoi, puis un geste fait à ta place).

`HISTOIRE.md` raconte toute l'intrigue : à ne pas lire avant de jouer.

## Lancer

Ouvrir `game/index.html` dans un navigateur. Aucune dépendance, aucun réseau.

## Dossiers

| Dossier | Contenu |
|---|---|
| `game/` | `story.js` (textes et énigmes), `logic.js` (règles pures), `gfx.js` (WebGL), `sound.js` (musique synthétisée), `main.js` (déroulement), `img/` (images, chargées pièce par pièce) |
| `art/` | peinture des décors, des personnages et des objets, puis assemblage |
| `android/` | coquille WebView et `build.sh`, sans gradle |
| `test/` | solveur, robot joueur, captures, performance |

## Tests

Playwright global : `export NODE_PATH=$(npm root -g)`.

    node test/solveur.js                          # toutes les solutions de chaque énigme, ordres, fins, contradictions
    node test/parcours.js rrrrrr 0 allumee        # joue toute l'histoire avec de vrais gestes
    node test/parcours.js rrttrr 2 suzanne aide   # la même, en n'utilisant que le bouton Aide
    node test/captures.js /tmp/cap                # une image de chaque étape, au départ et résolue
    node test/perf.js                             # coût processeur par image, bridé x6

Une scène est acceptée si et seulement si tous les indices montrés au joueur sont vrais : il n'y a pas de solution secrète. Quand plusieurs scènes conviennent, toutes sont acceptées.

Mesuré ici, processeur bridé x6 : environ 0,3 ms de JavaScript par image au plus, 3 à 10 appels de dessin. La puce graphique n'est pas mesurée, et le jeu n'a pas été essayé sur un vrai téléphone.

## Images

Tout est peint par du code, façon gouache d'album illustré : un canevas 2D dans Chromium sans écran, aucune image extérieure. `art/gouache/pinceau.js` porte la matière, les visages et les cheveux ; `gens.js`, `objets.js` et `decors.js` dessinent ; `planches.js` dit ce que contient chaque pièce.

    node art/construire.js                                  # tout repeindre dans game/ (environ 15 s)
    node art/construire.js cuisine bal                      # seulement ces pièces
    node test/vignettes.js                                  # les photos du souvenir d'octobre
    node art/gouache/rendu.js s.png DECOR.bal 720 1563 1    # voir une scène seule
    node art/gouache/rendu.js i.png DECOR.icone 432 432 2 ; python3 art/icone.py i.png   # l'icône

Les positions sont en points de dessin (720 x 1563, le format du décor) ; un troisième nombre donne la profondeur.

## APK

    KEYSTORE=/chemin/prive/cle.keystore KEY_ALIAS=cequireste KEYSTORE_PASS=... android/build.sh

La clé de signature n'est pas dans ce dépôt et ne doit jamais y entrer. Il faut garder la même d'une version à l'autre.

Polices : Young Serif, Atkinson Hyperlegible, Caveat (licence OFL).
