# Colosse

Jeu mobile d'escalade, en français, en portrait et à un doigt. Des géants portent des villages sur leur dos ; ils se réveillent parce qu'ils ont mal. On grimpe pour les apaiser, jamais pour les abattre.

## Jouer

- **Tirer puis relâcher** : bondir de prise en prise. Les points montrent la trajectoire, le cercle montre la prise visée.
- **Toucher en plein vol** : lancer le grappin.
- **Garder le doigt posé** quand le géant se secoue.
- L'endurance baisse à chaque bond et tant qu'on pend. Les replats verts la rendent.
- Trois campements donnent chacun un pouvoir au choix. Deux peines à guérir et une berceuse sans faute donnent les trois fleurs.

| Géant | Sa règle |
|---|---|
| Mousse | il respire : bondir quand il inspire porte plus haut |
| Braise | la lave chauffe par vagues, les évents propulsent |
| Givre | la glace glisse, le vent pousse |
| Carillon | tout avance par crans, les engrenages tournent |
| Veilleuse | les étoiles s'allument une couleur sur deux |

Après la fin : humeurs (nuit, tempête…) sur les géants apaisés, et la Longue marche, sans limite.

## Dossiers

- `game/` : le jeu, sans dépendance (JavaScript, WebGL 1, sons synthétisés). Ouvrir `index.html`.
- `art/` : sculptures Blender 4.5 et assemblage des atlas. `art/run.sh`, `art/runprops.sh`, `art/mini.py`, `art/pack.py`.
- `android/` : APK sans Gradle. `KEYSTORE=… KEYSTORE_PASS=… android/build.sh`. La clé ne va jamais dans le dépôt.
- `test/` (Playwright) :
  - `possible.js` : chaque passage de chaque montée est franchissable ;
  - `balance.js [géants] [améliorations] [parties] [adresse] [lenteur]` : parties jouées par un pilote à visée humaine ;
  - `perf.js [géant]` : coût processeur par image, processeur bridé ×6 ;
  - `shots.js <dossier> [noms]` : captures de chaque écran.

## Non vérifié

Aucun essai sur un vrai téléphone. `perf.js` mesure le processeur, pas la puce graphique.

Polices : Dela Gothic One et Figtree (licence OFL).
