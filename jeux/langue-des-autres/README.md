# La Langue des Autres

Jeu mobile en portrait, à un doigt, hors ligne. Tu es l'interprète entre deux peuples au bord de la guerre, et tu ne connais aucune des deux langues.

## Le principe
- Les gens parlent en **signes**. Un geste, un objet, une réaction laissent deviner leur sens. Tu notes ce que tu crois ; les phrases s'affichent ensuite avec *tes* mots, même quand tu te trompes.
- Pour noter un sens, on écrit un mot ou on le choisit au doigt. La recherche accepte fautes, accents, pluriels, conjugaisons et synonymes. Si rien ne convient, on ajoute son propre mot : il s'affiche dans les phrases, se corrige et se réutilise, mais le carnet ne prétend jamais savoir s'il est juste.
- Les signes sont construits : une **sorte de mot** (quelqu'un, une chose, un geste, un sentiment, un lieu) et un ou deux **sujets** (eau, feu, main, nuit…). Comprendre les morceaux permet de deviner des signes jamais vus.
- Tu composes tes propres phrases. Tu peux traduire juste, te tromper, adoucir, te taire ou mentir. Les gens réagissent à ce qui a été **réellement** dit ; un mensonge peut être découvert plusieurs jours après.
- Trois parlers, avec leur ordre des mots, leur écriture, leur voix et leurs faux amis. Voir [LANGUE.md](LANGUE.md).
- Six jours, dix-sept étapes, sept fins. Marché, enfants, lanternes, conseil, lettre abîmée, harpe, mots à fabriquer, accusation, nuit au pont.

**Durée** : environ une heure pour une première partie. C'est une estimation (environ 2 500 mots lus, une centaine de phrases à déchiffrer, 30 à 70 phrases à composer), pas une mesure sur des joueurs. On peut ensuite revenir à un matin déjà vécu pour chercher les autres fins.

## Jouer, construire
- Navigateur : ouvrir `game/index.html`.
- APK : `KEYSTORE=/hors/du/depot/cle.keystore KEYSTORE_PASS=… android/build.sh` → `android/build/langue-des-autres.apk`. La clé de signature ne doit **jamais** être versionnée.
- Images : `art/tout.sh <sortie>` (python3, skia-python, numpy, scipy, pillow) dessine tout et remplit `game/images.js` et `game/matieres.css`. Icône : `python3 android/tools/make_icons.py <sortie>`.

## Organisation
| Fichier | Rôle |
|---|---|
| `game/langue.js` | la langue : un seul moteur écrit, relit, traduit, prononce et dessine les signes |
| `game/mots.js` | retrouver un mot de la liste à partir de ce qui est tapé |
| `game/anciennes.js` | mode « Langues disparues » : six vraies écritures à déchiffrer (sources dans `ANCIENNES.md`) |
| `game/reelles.js` | vrais mots sumériens et égyptiens pour jouer l'histoire en langues disparues (généré par `art/reelles.py`) |
| `game/monde.js` | confiance, tension, mensonges, réponses à ce qui a été dit |
| `game/scenes.js` | l'histoire |
| `game/gfx.js`, `ui.js`, `son.js` | WebGL, interface, sons de synthèse |
| `art/` | marionnettes, décors et matières, dessinés par script. Voir [DIRECTION.md](DIRECTION.md) |

## Vérifications
| Commande | Ce qu'elle vérifie |
|---|---|
| `node test/langue.js` | toute phrase générée est relue à l'identique |
| `node test/solveur.js` | chaque signe peut être déduit de ce qui est montré, sans hasard |
| `node test/robots.js 25` | des joueurs fidèles, menteurs, muets, partiaux, au hasard : toutes les fins sont atteintes, aucune impasse |
| `node test/partie.js` | l'histoire jouée dans la vraie page, sur trois tailles d'écran, avec reprises |
| `node test/mots.js` | fautes de frappe, conjugaisons, synonymes, mots inconnus |
| `node test/saisie.js` | noter un mot, clavier ouvert, sur trois tailles d'écran, avec une ancienne sauvegarde |
| `node test/anciennes.js` | les étapes des langues disparues se résolvent toutes, sur trois tailles d'écran |
| `node test/disparues.js` | choix du début, sauvegarde et objets du sac de Pell, sur trois tailles d'écran |
| `node test/relire.js` | revenir en arrière dans les dialogues sans rien changer à l'histoire, avec reprise |
| `node test/perf.js` | coût par image, processeur bridé x6 |
| `node test/captures.js <dossier>` | captures de chaque écran |

`VRAI=1` devant `solveur`, `robots`, `partie`, `perf` ou `captures` lance le même test avec les langues disparues.

La fluidité n'a **pas** été vérifiée sur un vrai téléphone : les mesures viennent de Chromium sous Linux, avec un rendu graphique logiciel.

Polices : Sirin Stencil, Overlock, Playwrite FR Moderne, et Noto Sans pour les écritures anciennes (licence SIL OFL, `art/OFL-noto.txt`).
