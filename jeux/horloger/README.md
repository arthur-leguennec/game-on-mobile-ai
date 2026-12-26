# L'Horloger des Morts

Jeu mobile en français, vertical, à un doigt. Douze nuits, de Noël aux Rois. Chaque nuit, des morts demandent une heure de plus. Tu fabriques leur heure avec des rouages, puis tu la remontes avec ton propre temps. Tu n'en auras jamais assez pour tout le monde, et en garder pour toi est aussi une bonne réponse.

## Règles en bref

- Le ressort entraîne les rouages qui se touchent ; deux voisins tournent en sens contraire. À droite : **Présent**. À gauche : **Passé**. Chaque coup vaut Présent × Passé.
- Trois rouages qui se touchent tous se bloquent. Une courroie garde le même sens.
- Un tour de clé donne 2 coups et coûte 1 heure de ta vie. La prévision affichée est exacte.
- Neuf vœux changent le calcul (avouer : seul le coup le plus fort compte ; dormir : ne pas dépasser un plafond ; terminer : tout vaut le coup le plus faible…). Sept météos de nuit changent les règles.
- Les rouages prêtés ne reviennent qu'au matin. Le matin : dormir, polir, chiner, ou vivre un peu.
- 31 rouages, 19 visiteurs, 10 fins, 5 ateliers de départ. Sauvegarde automatique.

## Dossiers

- `game/` : le jeu, sans dépendance ni étape de construction. `sim.js` (mécanisme pur), `rules.js` (partie, seuils, économie), `story.js` (tous les textes), `gfx.js` (WebGL), `sound.js` (sons et musique synthétisés), `main.js` (scène et doigts), `art.js` (images générées).
- `art/` : scripts Blender 4.5 des rouages, fantômes et atelier, puis `pack.py` qui écrit `game/art.js`.
- `android/` : coquille Android hors ligne, paquet `fr.horloger.jeu`.
- `test/` : robots et vérifications (Node, Playwright).

## Commandes

```sh
node test/robots.js 200                 # stratégies comparées sur des centaines de parties
node test/parties.js 2                  # parties entières par l'interface, avec rechargements
node test/doigt.js                      # vrais gestes tactiles
node test/ecrans.js <dossier> a         # captures ; groupes a b c d e f t
node test/perf.js run                   # coût par image, processeur bridé x6 ; titre hub build run
blender -b -t 1 -P art/gears.py -- <rendus>/g 0 1
python3 art/pack.py <rendus> game/art.js
KEYSTORE=<hors du dépôt> KEYSTORE_PASS=... ANDROID_SDK_ROOT=... android/build.sh
```

La clé de signature ne doit jamais entrer dans ce dépôt, qui est public.

## Limites connues

La fluidité a été mesurée sur ordinateur, processeur bridé, sans la puce graphique d'un téléphone. Elle n'a pas été vérifiée sur un vrai Redmi 15C. Le jeu baisse seul sa définition si les images ralentissent.

## Licences

Polices Alegreya, Alegreya Sans, Grenze Gotisch et Fira Sans Condensed : SIL Open Font License 1.1. Images, sons et textes : créés pour ce jeu.
