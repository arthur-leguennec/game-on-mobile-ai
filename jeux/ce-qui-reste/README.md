# Ce qui reste

Jeu mobile d'enquête et de mémoire, en français, vertical, à un doigt, hors ligne.

Suzanne, quatre-vingt-deux ans, déménage lundi et oublie. Tu entres dans ses souvenirs, des pièces miniatures en bois peint, et tu retrouves la vraie scène par déduction. Chaque souvenir a sa propre règle. Chaque correction change les autres. Certains souvenirs sont faux parce qu'elle l'a voulu : à toi de rendre la vérité ou de laisser le mensonge.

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
| `art/` | dioramas et objets Blender, puis `pack.py` pour l'atlas et les fonds |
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

Mesuré ici, processeur bridé x6 : moins de 0,3 ms de JavaScript par image, 3 à 5 appels de dessin. La puce graphique n'est pas mesurée, et le jeu n'a pas été essayé sur un vrai téléphone.

## Images

    blender -b -P art/objets.py -- /tmp/obj
    blender -b -P art/pieces.py -- /tmp/fonds cuisine 64
    blender -b -P art/maison.py -- /tmp/fonds allumee 64
    python3 art/pack.py /tmp/obj /tmp/fonds game

## APK

    KEYSTORE=/chemin/prive/cle.keystore KEY_ALIAS=cequireste KEYSTORE_PASS=... android/build.sh

La clé de signature n'est pas dans ce dépôt et ne doit jamais y entrer. Il faut garder la même d'une version à l'autre.

Polices : Young Serif, Atkinson Hyperlegible, Caveat (licence OFL).
