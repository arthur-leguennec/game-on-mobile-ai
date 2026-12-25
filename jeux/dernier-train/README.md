# Le Dernier Train

Un train de nuit ramène des gens chez eux, dans un monde qui s'efface. Portrait, un doigt, des nuits d'environ dix minutes.

## Le jeu

- **Glisser** un voyageur vers une place, à quai comme en route. Ses voisins comptent : un cœur ravive sa flamme et accélère son pouvoir, un éclair la mange.
- **Le Blanc** monte derrière le train. Il avale la voiture de queue. Le feu tient la distance ; le charbon manque ; plus on emmène de monde, plus le train est lourd.
- **À chaque gare**, il faut choisir : qui monte, combien de charbon, quelle voie. On ne ramène quelqu'un que si la voie passe chez lui et que sa flamme tient encore.
- **Rien ne se ressemble** : 36 voyageurs, 24 rencontres entre voisins à découvrir, 12 incidents, 16 objets, 10 haltes, 6 sortes de nuits, une carte à embranchements.
- **Le dépôt** : 10 améliorations de 5 niveaux. La locomotive, les voitures (cuisine, serre, théâtre) et la conduite changent à l'écran.
- **La fin** : à 28 fenêtres rallumées, un billet attend le conducteur.
- Une nuit interrompue reprend au dernier quai.

## Dossiers

- `game/` : le jeu, sans dépendance. `data.js` textes et contenu, `core.js` règles (sans écran), `scene.js` dessin, `gfx.js` WebGL, `main.js` interface, `sound.js` musique et bruitages synthétisés, `atlas.js` images (généré).
- `art/` : modèles Blender. `BLENDER=... art/run.sh <rendus> wagon.py <noms>`, puis `node art/icons.js <rendus>/i` et `python3 art/pack.py <rendus> game/atlas.js`.
- `android/` : `KEYSTORE=/hors/du/depot.keystore KEYSTORE_PASS=... android/build.sh`. La clé ne doit jamais entrer dans le dépôt.
- `test/` : voir ci-dessous. Playwright doit être accessible (`NODE_PATH=$(npm root -g)`).

## Vérifications

- `test/data.js` : chaque voyageur a son image, chaque rencontre existe.
- `test/bal.sh`, `test/career.js` : robots aux stratégies différentes, nuit par nuit puis sur toute une histoire.
- `test/play.js` : parties dans la vraie page, par gestes seulement, du tutoriel à la fin.
- `test/reprise.js` : nuit interrompue puis reprise.
- `test/shots.js` : captures de chaque écran et de chaque incident.
- `test/perf.js` : coût processeur par image, processeur bridé six fois.

La fluidité n'a pas été mesurée sur un vrai téléphone : seul le coût processeur l'a été, pas celui du circuit graphique.

Polices : Barlow Condensed et Alegreya (licence SIL OFL).
