# Racines

Jeu mobile de stratégie en temps réel, en français, en portrait, à un doigt. On joue une forêt qui reprend une ville abandonnée. Une partie dure environ 4 à 7 minutes.

## Principe

- **Tracer** : le doigt part d'un arbre ou d'une racine et va vers l'eau, la terre ou un moteur. Chaque racine coûte de la sève.
- **Vieillir** : une racine jeune se coupe d'un coup de lame. Une racine ancienne ne se coupe plus, barre la rue et arrête même un train.
- **Planter** : ronce (défend), saule (abreuve), champignon (vieillit les racines, digère les épaves).
- **Tenir** : quatre saisons à heure fixe, puis l'hiver, où l'eau manque et où les machines marchent sur l'arbre-mère.
- **Varier** : quartiers générés, six décors, neuf événements, seize dons à choisir, quatre machines, cinq règles pour les « Saisons sans fin ».
- **Faire grandir** : arbre-mère, espèces et animaux s'améliorent sous l'arbre, dans neuf chambres reliées par ses racines, et changent d'aspect.

La dernière machine ne cède pas à la force : il faut lever le doigt et attendre.

## Direction artistique

« Là où tu vis, il fait jour. » La ville morte est bleue et froide, avec quelques lampes. La forêt apporte un soleil bas et doré. L'interface est faite de terre sombre, et l'ambre y désigne toujours la sève et ce qui est actif.

Chaque quartier est rendu en entier sous Blender, trois fois : mort, repris, effondré. Une quatrième image donne la hauteur de ce que montre chaque pixel. Le jeu passe d'une image à l'autre pixel par pixel, selon la vie du sol. Tout le décor tient donc en un seul appel de dessin.

## Dossiers

| Dossier | Contenu |
| --- | --- |
| `game/` | Le jeu, sans dépendance. Ouvrir `game/index.html`. Réglages dans `data.js`, simulation sans affichage dans `sim.js`, quartiers rendus dans `maps/`. |
| `art/` | Scènes Blender 4.5 et fabrication des images |
| `android/` | APK sans gradle, paquet `fr.racines.jeu` |
| `test/` | Robot, équilibrage, captures, essais tactiles, performances |

## Refaire les images

```
node art/plans.js <dossier>                                  # plans des douze quartiers
art/villes.sh <blender> <dossier> 1 20 q0a_a q0a_b q0a_c q0a_x
python3 art/cartes.py <dossier> game/maps q0a
art/all.sh <blender> <sprites> && python3 art/pack.py <sprites> game/atlas.js
<blender> -b -P art/accueil.py -- <accueil> sol              # puis haut_a, haut_b, arbre0..4, fin, titre
python3 art/emballe.py <accueil> <dossier> game/accueil.js
python3 android/tools/make_icons.py <accueil> android/res
```

## Vérifier

```
node test/balance.js 6 0        # 6 parties par quartier, sans amélioration
node test/touch.js <dossier>    # première partie au doigt
node test/divers.js <dossier>   # contexte perdu, saisons sans fin, défaite, retour
node test/shots.js <dossier>    # captures de chaque écran et mécanique
node test/perf.js 5             # coût processeur par image, bridé x6
```

`perf.js` ne mesure que le processeur. La carte graphique d'un vrai téléphone n'a pas été mesurée.

## APK

```
ANDROID_SDK_ROOT=... KEYSTORE=... KEYSTORE_PASS=... android/build.sh
```

La clé de signature ne va jamais dans le dépôt. Il faut garder la même pour que les mises à jour s'installent.

## Polices

Bricolage Grotesque, licence SIL Open Font License 1.1.
