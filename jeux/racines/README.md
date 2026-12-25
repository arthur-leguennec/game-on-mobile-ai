# Racines

Jeu mobile de stratégie en temps réel, en français, en portrait, à un doigt. On joue une forêt qui reprend une ville abandonnée. Une partie dure environ 4 à 7 minutes.

## Principe

- **Tracer** : le doigt part d'un arbre ou d'une racine et va vers l'eau, la terre ou un moteur. Chaque racine coûte de la sève.
- **Vieillir** : une racine jeune se coupe d'un coup de lame. Une racine ancienne ne se coupe plus, barre la rue et arrête même un train.
- **Planter** : ronce (défend), saule (abreuve), champignon (vieillit les racines, digère les épaves).
- **Tenir** : quatre saisons à heure fixe, puis l'hiver, où l'eau manque et où les machines marchent sur l'arbre-mère.
- **Varier** : quartiers générés, six décors, neuf événements, seize dons à choisir, quatre machines, cinq règles pour les « Saisons sans fin ».
- **Faire grandir** : arbre-mère, espèces et animaux s'améliorent dans la clairière et changent d'aspect.

La dernière machine ne cède pas à la force : il faut lever le doigt et attendre.

## Dossiers

| Dossier | Contenu |
| --- | --- |
| `game/` | Le jeu, sans dépendance. Ouvrir `game/index.html`. Réglages dans `data.js`, simulation sans affichage dans `sim.js`. |
| `art/` | Scènes Blender 4.5 et fabrication de l'atlas |
| `android/` | APK sans gradle, paquet `fr.racines.jeu` |
| `test/` | Robot, équilibrage, captures, essais tactiles, performances |

## Refaire les images

```
art/all.sh <blender> <dossier>
<blender> -b -P art/render.py -- <dossier> cadres
python3 art/pack.py <dossier> game/atlas.js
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

Barlow et Barlow Condensed, licence SIL Open Font License 1.1.
