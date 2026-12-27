# Ce qui reste

Jeu mobile d'enquête et de mémoire, en français, vertical, à un doigt, hors ligne.

Suzanne, quatre-vingt-deux ans, déménage lundi et oublie. Tu entres dans ses souvenirs, des pièces miniatures sculptées, et tu retrouves la vraie scène par déduction. Chaque souvenir a sa propre règle. Chaque correction change les autres. Six souvenirs sont faux parce que la vérité lui faisait trop mal : une scène montre cette blessure, puis tu choisis ce que tu lui répéteras, la vérité ou sa version.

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
| `art/` | décors, personnages et objets Blender, puis finition et assemblage |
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

Mesuré ici, processeur bridé x6 : environ 0,5 ms de JavaScript par image au plus, 2 à 6 appels de dessin. La puce graphique n'est pas mesurée, et le jeu n'a pas été essayé sur un vrai téléphone.

## Images

Tout est sculpté et éclairé dans Blender 4.5 (Cycles, processeur, sans écran). Chaque souvenir est étalonné comme la pellicule de son année (`art/epoque.py`).

    blender -b -P art/pieces.py  -- /tmp/F cuisine 40 1     # décor pleine page et caches (13 pièces)
    blender -b -P art/sprites.py -- /tmp/s cuisine 0/1 32   # personnages et objets, éclairés comme la pièce
    python3 art/finir.py /tmp/F /tmp/G                      # lumière, halo, étalonnage, grain
    blender -b -P art/maison.py  -- /tmp/M allumee /tmp/G   # la maison ; aussi : eteinte, icone
    python3 art/pack.py /tmp/s /tmp/F /tmp/G game           # un atlas par pièce, fonds 1024 x 2048
    node test/vignettes.js                                  # les photos du souvenir d'octobre

## APK

    KEYSTORE=/chemin/prive/cle.keystore KEY_ALIAS=cequireste KEYSTORE_PASS=... android/build.sh

La clé de signature n'est pas dans ce dépôt et ne doit jamais y entrer. Il faut garder la même d'une version à l'autre.

Polices : Young Serif, Atkinson Hyperlegible, Caveat (licence OFL).

## Style gouache (en cours)

`art/gouache/` contient le nouveau style peint, pour l'instant deux scènes d'essai (`parole`, `cuisine`), pas encore branchées dans le jeu.
`node art/gouache/rendu.js sortie.png cuisine` peint une scène ; `pinceau.js` porte la matière, les visages et les cheveux.
