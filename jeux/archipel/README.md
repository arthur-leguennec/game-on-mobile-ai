# Archipel Intérieur

Jeu mobile à un doigt, en français. Une année de Maud Kerleau, menuisière, vue de l'intérieur : chaque île flottante est une de ses émotions.

| Geste | Effet |
|---|---|
| Glisser vers une île plus basse | **cascade** : porte 2 et vide l'île d'autant |
| Glisser vers une île plus haute | **vent** : porte 1, ne vide rien |
| Glisser à plat | **pont** : porte 1 dans les deux sens |
| Glisser vers une place libre | déplace l'île |
| Toucher une île / un nuage | voir ce qui va changer et pourquoi / explorer |

Quatre émotions de base (Colère, Tristesse, Peur, Joie) et six nées de leurs mélanges. Une île qui grandit contient davantage : on ne supprime pas une émotion, on lui fait de la place. Cinq chapitres avec chacun sa règle de saison et son objectif, 48 semaines, 15 scènes dont les réponses possibles dépendent des îles vives, 8 fins, 9 défis, un mode libre.

## Organisation

- `game/` : le jeu, sans dépendance ni construction ; ouvrir `game/index.html`.
  `sim.js` (règles pures), `story.js` (textes et situations), `run.js` (déroulé), `gfx.js` (WebGL), `sound.js` (musique : chaque émotion est un instrument), `main.js` (écran).
- `art/` : `blender -b -t 1 -P art/iles.py -- <dossier> i01 i02…`, `art/scenes.py` de même, puis `python3 art/pack.py <dossier> <paquets fontsource> game`.
- `android/build.sh` : APK hors ligne. La clé de signature n'est pas dans le dépôt.
- `test/` : `bots.js` (équilibrage, 16 stratégies), `play.js` (années entières dans la vraie page), `perf.js` (processeur bridé x6), `shots.js` (captures).

Polices : Fraunces et Atkinson Hyperlegible Next, licence SIL OFL 1.1.
