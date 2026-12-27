# Racines

Jeu mobile de stratégie en temps réel, en français, en portrait. On joue le platane n° 1407, qui reprend Corvelle, une ville évacuée en 2041. L'histoire tient en cinq saisons et vingt quartiers, un par an de 2044 à 2063, racontés par le carnet d'une jardinière municipale. Une partie dure environ 3 à 7 minutes.

## Principe

- **Tracer** : le doigt part d'un arbre ou d'une racine et va vers l'eau, la terre ou un moteur. Chaque racine coûte de la sève.
- **Vieillir** : une racine jeune se coupe d'un coup de lame. Une racine ancienne ne se coupe plus, barre la rue et arrête même un train.
- **Planter** : ronce (défend), saule (abreuve), pleurote (durcit les racines voisines, digère les épaves).
- **Tenir** : quatre saisons à heure fixe, puis l'hiver, où l'eau manque et où les machines visent le tronc.
- **Varier** : vingt quartiers dans sept décors, neuf événements, seize bonus à choisir, quatre machines, un objectif propre à chaque quartier, puis des « Années sans fin » qui mélangent les mécaniques.
- **Faire grandir** : le platane, les espèces et les animaux s'améliorent sous l'arbre, dans neuf chambres reliées par ses racines, et changent d'aspect.

| Saison | Mécanique |
| --- | --- |
| 1. Le platane 1407 | Racines qui durcissent avec l'âge |
| 2. L'eau de la ville | Vannes à relier puis à toucher : la rue est inondée dix secondes. Crues, fioul à rincer |
| 3. Pas de pluie | Le feu remonte les racines : on coupe devant les flammes. Vent, épaves qui brûlent |
| 4. Les lampadaires | La nuit, les machines ne voient que ce qui est éclairé. On couche les lampadaires, elles sortent toutes à l'aube |
| 5. Le mur | Moteurs derrière un mur de béton : il faut les entourer d'un anneau de racines |

Le gros moteur de la centrale ne se fend pas : il faut lever le doigt pendant l'hiver, jusqu'à ce que son gazole fige.

## Commandes

- Un doigt depuis le platane ou une racine : tracer. Un doigt sur le sol : déplacer la carte.
- Deux doigts : zoomer et déplacer. Deux appuis sur le sol : zoom, puis retour à la vue entière. Un bouton à côté de la pause recentre.
- En traçant près d'un bord en vue rapprochée, la carte suit le doigt.
- Tous les messages s'affichent dans une bande fixe sous le calendrier. Rien ne se pose sur la carte.

## Direction artistique

Tout part de choses qui existent. La ville morte est vue en février, ciel couvert, à neuf heures ; la ville reprise fin avril, à dix-huit heures. L'arbre est un platane commun (écorce en plaques, fruits en boules), entouré de ronce commune, de saule pleureur et de pleurote en huître. L'accueil est une fosse de pédologue : terre noire, remblai de briques, limon à silex, argile tachée de rouille, craie.

Pas de halo, pas de particules décoratives. L'interface est en aplats à angles vifs ; les noms de lieux sont des plaques de rue émaillées.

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
node art/plans.js <dossier>                                  # plans des vingt quartiers
art/villes.sh <blender> <dossier> 1 20 q0a_a q0a_b q0a_c q0a_x
python3 art/cartes.py <dossier> game/maps q0a
art/all.sh <blender> <sprites> && python3 art/pack.py <sprites> game/atlas.js
<blender> -b -P art/accueil.py -- <accueil> sol              # puis haut_a, haut_b, arbre0..4, fin, icone (à renommer icone_sol.png)
<blender> -b -P art/scenes.py -- <dossier> <scenes> 0 .8 24    # une image par saison, de 0 à 4
python3 art/emballe.py <accueil> <dossier> game/accueil.js <scenes> <sprites>
python3 android/tools/make_icons.py <accueil> android/res
```

## Vérifier

```
node test/balance.js 6 0        # 6 parties par quartier, sans amélioration (-1 : améliorations au rythme de l'histoire)
node test/touch.js <dossier>    # première partie au doigt
node test/carte.js <dossier>    # déplacer, pincer, recentrer, vannes, feu, messages hors de la carte
node test/divers.js <dossier>   # contexte perdu, années sans fin, anciennes parties, défaite, retour
node test/shots.js <dossier>    # captures de chaque écran et mécanique
node test/perf.js 15            # coût processeur par image, bridé x6
```

`perf.js` ne mesure que le processeur. La carte graphique d'un vrai téléphone n'a pas été mesurée.

## APK

```
ANDROID_SDK_ROOT=... KEYSTORE=... KEYSTORE_PASS=... android/build.sh
```

La clé de signature ne va jamais dans le dépôt. Il faut garder la même pour que les mises à jour s'installent.

## Polices

Bricolage Grotesque, licence SIL Open Font License 1.1.
