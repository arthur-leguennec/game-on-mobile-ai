# Marelune

Jeu mobile à un doigt. Tu es la lune : tu ne peux pas toucher l'enfant dans sa barque, seulement soulever la mer.

| Geste | Effet |
|---|---|
| Glisser à gauche / à droite | déplace la lune, donc la vague |
| Lune derrière la barque | la vague la pousse : vitesse |
| Descendre | la mer monte, on passe au-dessus des récifs |
| Descendre d'un coup sec | la barque bondit |
| Lâcher | la mer s'abaisse, on passe sous les arches et les orages |

La couleur du ciel est le chronomètre (à l'aube, la traversée s'arrête) et la phase de la lune est la jauge de pouvoir. Six mers, une fin, puis un mode sans limite.

## Organisation

- `game/` : le jeu, sans dépendance ni étape de construction. Ouvrir `game/index.html`.
- `art/render.py` : modèles 3D et rendus Blender (`blender -b -P art/render.py -- <dossier>`), puis `python3 art/pack.py <dossier> game/atlas.js`.
- `android/build.sh` : APK hors ligne (voir l'en-tête du script). La clé de signature n'est pas dans le dépôt.
- `test/` : équilibrage par robot (`balance.js`), coût par image (`perf.js`), captures (`shots.js`). Nécessite Playwright.

Polices : Yeseva One et Nunito, licence SIL OFL 1.1.
