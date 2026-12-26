# Sept Générations

Jeu de stratégie et de dynastie, en français, pour téléphone, en portrait, à un doigt.
Tu guides une famille et sa vallée pendant deux cents ans. Tu n'es personne : tu es ce qui se transmet.

## Jouer

- `game/index.html` : le jeu entier, sans dépendance ni réseau (à servir par `python3 -m http.server -d game`).
- APK hors ligne : `android/build.sh` (voir plus bas).

## Le principe

- **Le geste.** On pose le doigt sur une parcelle et on tire : sa nature s'étend. Une forêt plante, un champ laboure, la rivière creuse un canal, la maison bâtit. Chaque case coûte des bras. Chaque saison rend un travail deux fois moins cher.
- **Les voix.** Des lanternes s'allument là où quelqu'un veut parler. On n'a pas le temps de toutes les écouter.
- **Sept générations**, quatre saisons de sept ans chacune. À la fin de chaque vie : qui hérite, quoi dire, quoi taire, quelle phrase garder.
- **Les conséquences** arrivent une à trois générations plus tard. « D'où ça vient » remonte à la cause, jusqu'au choix d'origine.
- **Douze fins, dix légendes.** Une légende gagnée peut fonder la partie suivante et y ouvre de nouvelles situations.

## Comment c'est fait

| Dossier | Contenu |
|---|---|
| `game/sim.js`, `data.js`, `sit1-4.js` | simulation pure : terre, eau, racines, gens, traits, rancunes, secrets ; 198 situations nées de l'état |
| `game/gfx.js`, `vue.js` | rendu WebGL : trois appels de dessin, un atlas, réserves préallouées, résolution adaptative |
| `game/portrait.js` | portraits assemblés à partir de 54 pièces, d'après les gènes de chacun |
| `game/sound.js` | musique et bruits synthétisés ; la mélodie de la famille gagne des notes à chaque génération |
| `game/main.js` | écrans, sauvegarde automatique |
| `art/` | tout est modelé et rendu sous Blender 4.5 sans écran : `vallee.py`, `objets.py`, `portraits.py`, `icone.py`, puis `pack.py` |
| `android/` | APK sans gradle, paquet `fr.septgenerations.jeu` |

Polices embarquées : Grenze et Alegreya Sans (licence SIL Open Font License).

## Vérifier

```
node test/robots.js 40       # dix stratégies, fins, légendes, situations jamais vues, recouvrement
node test/textes.js          # tous les textes, cherchés en contradiction avec l'état
node test/calibre.js         # recalcule l'équilibre des fins (NORME dans data.js)
node test/chronique.js conciliant 77 1   # une partie entière, à lire
node test/captures.js /tmp/c 360 800 7   # joue au doigt et photographie chaque écran
node test/fin.js /tmp/f      # reprise, retour, crue, fin de partie, légende
node test/perf.js            # coût par image, processeur bridé x6
sh test/noms.sh              # noms globaux en double
```

`perf.js` ne mesure que le processeur. La fluidité sur un vrai téléphone reste à vérifier à la main.

## Refaire les images

```
blender -b -t 4 -P art/vallee.py -- /tmp/r 0      # puis 1, 2, 3, masque
blender -b -t 4 -P art/objets.py -- /tmp/r/o
blender -b -t 4 -P art/portraits.py -- /tmp/r/p
python3 art/pack.py /tmp/r game
```

## APK

```
KEYSTORE=/chemin/cle.keystore KEY_ALIAS=sept KEYSTORE_PASS=... android/build.sh
```

La clé de signature n'est pas dans ce dépôt, et ne doit jamais y entrer. Il faut garder la même d'une version à l'autre.
