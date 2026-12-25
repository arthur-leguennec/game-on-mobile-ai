# Le Souffleur

Jeu mobile à un doigt, en portrait. Tu es artisan verrier, la nuit. Tout ce que tu souffles prend vie.

| Geste | Effet |
|---|---|
| Appuyer | souffle : le verre gonfle à la hauteur du doigt |
| Glisser à gauche / à droite | tourne la canne : le verre s'allonge et se redresse |
| Descendre en bas de l'écran | plonge le verre dans le four : il redevient mou |
| Toucher les ciseaux | détache la pièce : elle ouvre les yeux et rejoint son client |

Trop chaud, le verre coule. Trop froid, il casse. Plus on attend et plus on s'approche de la silhouette demandée, plus la pièce vaut cher : c'est à toi de décider quand couper.

- **Douze nuits et une vraie fin** : une nuit dure environ 2 à 3 minutes, puis un mode libre s'ouvre.
- **Seize créatures** nées de la forme du verre, dont quatre secrètes, à retrouver dans le bestiaire.
- **Huit clients** avec chacun sa manie : pressé, silence, noir complet, souffle en rythme, travail sous l'eau…
- **Incidents** : retour de flamme, courant d'air glacé, chat sur la canne, panne de lanternes, bulle d'air, pépite rare, client qui change d'avis.
- **Améliorer** : Four, Canne, Outils, Atelier (4 niveaux chacun) et des couleurs rares. L'atelier change à l'écran.

## Organisation

- `game/` : le jeu, sans dépendance ni étape de construction. Ouvrir `game/index.html`.
- `game/sim.js` : la physique et les règles, sans affichage ; la page et les robots de test utilisent le même fichier.
- `art/render.py` : modèles 3D et rendus Blender (`blender -b -P art/render.py -- <dossier> [noms…]`, `VITE=.35` pour un essai rapide), puis `python3 art/pack.py <dossier> game`, qui produit `game/atlas.js` et `game/atelier.js`.
- `android/build.sh` : APK hors ligne (voir l'en-tête du script). La clé de signature n'est pas dans le dépôt.
- `android/tools/make_icons.py` : icônes, à partir du rendu `icone`.
- `test/` : robot imprécis comme un humain (`bot.js`), équilibrage (`balance.js`, `matrice.js`), campagne entière (`campagne.js`), parcours tactile (`toucher.js`), captures (`shots.js`), coût par image (`perf.js`). Les trois derniers nécessitent Playwright.

## Fluidité

Le verre est un solide de révolution déformé en direct (57 anneaux), dessiné en une passe : la réfraction est simulée avec une texture d'environnement calculée d'avance. Au plus 3 lectures de texture par pixel, et la définition baisse d'elle-même si les images prennent du retard. Le coût processeur est mesuré avec un processeur ralenti ×6 ; le rendu sur un vrai téléphone n'a pas été mesuré.

Polices : Federo et Alegreya Sans, licence SIL OFL 1.1.
