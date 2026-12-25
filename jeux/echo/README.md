# Écho

Jeu mobile à un doigt, en portrait. Toutes les 10 secondes le temps recommence, et ton « toi » d'avant rejoue ses gestes à tes côtés. On glisse pour bouger, l'attaque est automatique : on combat en équipe avec ses propres fantômes.

- **Tes erreurs restent** : là où tu as été touché, une faille s'ouvre à chaque boucle.
- **Dix sortes de salles** : assaut, plaques, leurre, veille, chaîne, tirs croisés, orage, regrets, voleur, gardien. Sept surprises (nuit, à rebours, boucle brisée, reflets, pluie d'or, colosse, souvenir) s'y ajoutent au hasard.
- **Cinq lieux, cinq gardiens**, une fin, puis la Boucle sans fin.
- **22 pouvoirs** à choisir en cours de partie, dont 5 fusions.
- **Atelier** : 9 améliorations permanentes (toi, tes armes, tes échos), visibles sur la figurine.

Code couleur : porcelaine et safran = toi ; bleu = tes échos ; laque noire et rouge = ennemis ; or translucide = souvenirs d'autres parties. Les balles ennemies sont toujours rouges à cœur blanc, dessinées par-dessus tout.

## Organisation

- `game/` : le jeu, sans dépendance. Ouvrir `game/index.html`. `sim.js` est la simulation pure, à pas fixe (60 par seconde) et déterministe ; `data.js` contient tous les réglages.
- `art/` : `blender -b -P art/render.py -- <dossier>` rend les modèles, puis `python3 art/pack.py <dossier> game` fabrique `atlas.js`, `sols.js` et `portraits.js`.
- `android/build.sh` : APK hors ligne (voir l'en-tête). La clé de signature n'est jamais dans le dépôt.
- `test/` (Playwright requis pour les quatre derniers) :
  - `determinisme.js` : deux parties identiques, et chaque écho rejoue exactement ses positions ;
  - `balance.js [parties]` : robot à 250 ms de retard, réussite par lieu et niveau d'atelier ;
  - `parcours.js` : partie complète au doigt, jusqu'à la vraie fin ;
  - `perf.js` : coût par image, processeur bridé x6 (le processeur graphique n'est pas mesuré) ;
  - `shots.js`, `menus.js <dossier>` : captures.

## Mesures

Robot, 20 parties par case, réussite selon l'atelier (vide, niveaux 1, 2, 3, complet) :

| Lieu | vide | 1 | 2 | 3 | complet |
|---|---|---|---|---|---|
| Le Jardin | 85 % | 100 % | 90 % | 90 % | 90 % |
| Le Four | 10 % | 80 % | 95 % | 85 % | 95 % |
| Le Cadran | 0 % | 20 % | 70 % | 60 % | 100 % |
| Le Bassin | 0 % | 0 % | 30 % | 70 % | 100 % |
| La Pièce blanche | 0 % | 0 % | 0 % | 15 % | 95 % |

Le robot reste parfois coincé derrière un mur (8 parties sur 500, comptées comme perdues).
Coût processeur par image, bridé x6 : 1,2 ms en partie normale, 3,2 ms au pire (40 ennemis, 6 échos, tous les pouvoirs). Non vérifié sur un vrai téléphone.

Polices : Unbounded et Figtree, licence SIL OFL 1.1.
