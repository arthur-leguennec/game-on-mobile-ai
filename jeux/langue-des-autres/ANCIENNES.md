# Langues disparues : sources et limites

Six langues, 32 étapes, accessibles depuis l'accueil. La progression est gardée à part (`langue-autres-1-anc`) et ne touche pas à l'histoire.

| Langue | Vérifié dans | Objets cités |
|---|---|---|
| Égyptien | Wiktionnaire anglais (Faulkner), Wikipédia : Tutankhamun, Philae obelisk, Decipherment of ancient Egyptian scripts | cartouches de Ptolémée et de Cléopâtre |
| Sumérien | Wiktionnaire anglais (ePSD2), Wikipédia : Ama-gi (Kramer) | |
| Grec mycénien | Wiktionnaire anglais (DMic), Wikipédia : Linear B, PY Ta 641 | tablette des trépieds de Pylos (extrait, coupé) |
| Étrusque | Wiktionnaire anglais (Bonfante, Cristofani), Wikipédia : Etruscan language, Etruscan numerals, Pyrgi Tablets | feuilles d'or de Pyrgi, dés de Toscanella |
| Vieux norrois primitif | Wiktionnaire anglais, Wikipédia : Vimose inscriptions, Golden Horns of Gallehus, Einang stone | peigne de Vimose, corne de Gallehus, pierre d'Einang |
| Cherokee | Wiktionnaire anglais (Feeling), Wikipédia : Cherokee language, Cherokee syllabary | |

Ce qui n'est pas une citation :
- Les formules de tombes étrusques (Larth, Ramtha, Vel) sont des modèles, pas une inscription précise.
- Les prononciations sont des conventions adaptées au français. Celles de l'égyptien et du sumérien sont en partie inconnues.
- Les signes sont dessinés par les polices Noto : ce sont des formes types. Les originaux varient d'une main à l'autre.
- « Vieux norrois primitif » traduit « Proto-Norse ».

Points discutés entre savants, et dits comme tels dans le jeu : huth et sha (4 ou 6), harja, l'emploi de laukaz, l'image derrière ama-gi, holtijaz.

Refaire les polices et les supports : `cd art && python3 anciennes.py <dossier des paquets @expo-google-fonts/noto-sans-*>`.

## Langues disparues dans l'histoire

Au début d'une partie, on peut choisir de jouer l'histoire avec de vrais mots : le four écrit en **sumérien**, le marais en **égyptien**. Le gué emprunte aux deux. Les tracés viennent de `art/reelles.py`, les sens ont été relus dans l'export du Wiktionnaire anglais (kaikki.org).

Trois mots portent l'intrigue, et leur double sens existe vraiment :
- 𒁁 se lit *sumun*, « vieux », et *uš₂*, « mort ». Dans le jeu, chaque peuple n'en connaît qu'un.
- *ḫwj* veut dire « protéger », et aussi « garder quelqu'un pour le retenir ».
- *jnw* désigne ce qu'on apporte. Les spécialistes débattent encore : cadeau, livraison ou tribut (Bleiberg, Hallmann). « Dette » force un peu le trait.

Ce qui n'est pas réel :
- La grammaire. Les mots gardent l'ordre et les petites marques du jeu. Ce n'est pas une phrase correcte en sumérien ni en égyptien.
- Le partage de ces trois mots entre deux peuples voisins, et tous les mots du gué, assemblés pour l'histoire.
- Les mots notés **(approché)** : sens voisin, ou deux vrais signes assemblés faute de mot trouvé.
- *ꜥḫ* (brasier) repose sur la valeur du signe Q7 donnée par Wikipédia, pas sur une entrée de dictionnaire.

### Le four : sumérien

| Dans le jeu | Signes | Lecture | Sens réel |
|---|---|---|---|
| moi | 𒂷𒂊 | g̃a₂-e | moi |
| toi | 𒍝𒂊 | za-e | toi |
| gens du marais | 𒇽𒄀 | lu₂ gi | homme + roseau **(approché)** |
| gens du four | 𒇽𒌋𒀜 | lu₂ gir₄ | homme + four **(approché)** |
| enfant | 𒌉 | dumu | enfant |
| ami | 𒆪𒇷 | gu₅-li | ami |
| passeur | 𒈣𒁻 | ma₂-laḫ₄ | marin, batelier |
| inconnu | 𒉽 | kur₂ | étranger, différent |
| ancien | 𒁁 | sumun | vieux. Le même signe se lit aussi uš₂, « mort » |
| eau | 𒀀 | a | eau |
| braise | 𒉈 | izi | feu, brasier |
| grain | 𒊺 | še | orge, grain |
| pierre | 𒎎 | na₄ | pierre |
| parole | 𒅗 | inim | parole (le signe montre une bouche) |
| barque | 𒈣 | ma₂ | bateau |
| trace | 𒄊 | g̃iri₃ | pied, chemin **(approché)** |
| dette | 𓏎𓏌𓏥 | jnw | ce qu’on apporte : cadeau pour les uns, tribut pour les autres |
| donner | 𒋧 | šum₂ | donner |
| dire | 𒅗𒌤 | gu₃ de₂ | parler : « verser la voix » |
| voir | 𒅆𒁇 | igi bar | regarder (le premier signe est un œil) |
| aller | 𒁺 | du | aller (le signe est un pied) |
| laisser couler | 𒌤 | de₂ | verser **(approché)** |
| brûler | 𒉋 | bil₂ | brûler |
| cacher | 𒋙 | šuš₂ | couvrir **(approché)** |
| protéger | 𓐍𓂤𓅱𓏜 | ḫwj | protéger, mais aussi garder quelqu’un pour le retenir |
| colère | 𒂇 | mir | colère |
| peine | 𒄿𒋛𒅖 | i-si-iš | larmes, chagrin |
| confiance | 𒉪𒅅 | nir g̃al₂ | faire confiance |
| peur | 𒉎 | ni₂ | peur |
| espoir | 𒀉𒀾 | a₂-aš₂ | souhait **(approché)** |
| vouloir | 𒀠𒅗 | al dug₄ | désirer |
| foyer | 𒌋𒀜 | gir₄ | four |
| rivière | 𒀀𒇉 | i₇ | rivière |
| pont | 𒄯𒊏𒀭 | ḫar-ra-an | route, passage **(approché)** |
| digue | 𒂊 | eg₂ | levée de terre, digue |
| deux | 𒈫 | min | deux |
| trois | 𒐈 | eš₅ | trois |
| non | 𒉡 | nu | non |
| hier | 𒁳 | dib | passer : le temps passé **(approché)** |
| demain | 𒂕 | egir | après **(approché)** |
| question | 𒀀𒈾 | a-na | quoi ? |
| s’il te plaît | 𒄭 | dug₃ | bon, agréable **(approché)** |
| vers | 𒂠 | še₃ | vers |
| en échange | 𒁄 | bala | échanger |

### Le marais : égyptien

| Dans le jeu | Signes | Lecture | Sens réel |
|---|---|---|---|
| moi | 𓏌𓎡𓀀 | jnk | moi |
| toi | 𓈖𓏏𓎡 | ntk | toi |
| gens du marais | 𓇏𓏏𓏭𓀀𓏥 | sḫtjw | paysans, gens des champs et des marais |
| gens du four | 𓊮𓀀𓁐𓏥 | — | brasier + gens **(approché)** |
| enfant | 𓄡𓂋𓂧𓀔 | ẖrd | enfant |
| ami | 𓐍𓈖𓅓𓅓𓀀 | ḫnm | ami |
| passeur | 𓅓𓂙𓈖𓏏𓊛𓀀 | mẖnt | bac + homme **(approché)** |
| inconnu | 𓐍𓊪𓊪𓀏 | ḫpp | étranger |
| morts | 𒁁 | uš₂ | mort. Le même signe se lit aussi sumun, « vieux » |
| eau | 𓈗 | mw | eau |
| braise | 𓏴𓏏𓊮 | sḏt | feu, flamme |
| grain | 𓇠𓏥 | jt | orge, grain |
| pierre | 𓇋𓈖𓂋𓊌 | jnr | pierre |
| parole | 𓌃𓂧𓅱𓀁 | mdw | parole |
| barque | 𓂧𓊪𓏏𓊛 | dpt | bateau |
| trace | 𓅓𓍿𓈖𓈐 | mṯn | chemin **(approché)** |
| cadeau | 𓏎𓏌𓏥 | jnw | ce qu’on apporte : cadeau pour les uns, tribut pour les autres |
| donner | 𓂋𓏙 | rḏj | donner |
| dire | 𓆓𓂧 | ḏd | dire |
| voir | 𓌴𓁹𓄿𓄿 | mꜣꜣ | voir |
| aller | 𓈝𓅓𓂻 | šmj | aller, marcher |
| laisser couler | 𓄝𓏏𓇋𓇋𓈗 | stj | verser de l’eau **(approché)** |
| brûler | 𓄿𓅓𓊮 | ꜣm | brûler |
| cacher | 𓇋𓏠𓈖𓀃 | jmn | cacher |
| retenir | 𓐍𓂤𓅱𓏜 | ḫwj | protéger, mais aussi garder quelqu’un pour le retenir |
| colère | 𓆓𓈖𓂧𓄀 | ḏnd | être furieux |
| peine | 𓇋𓄿𓂋𓁸 | jꜣr | chagrin |
| confiance | 𓅘𓎛𓏏𓏭𓀁 | nḥtj | croire, faire confiance |
| peur | 𓅾𓀁 | snḏ | avoir peur |
| espoir | 𓐍𓂋𓏏𓏛𓄣𓏤 | ḫrt-jb | souhait du cœur **(approché)** |
| vouloir | 𓌻𓂋𓀁 | mrj | aimer, vouloir |
| foyer | 𓊮𓏤 | ꜥḫ | brasier |
| rivière | 𓇋𓏏𓂋𓅱𓈗 | jtrw | le fleuve |
| pont | 𓍑𓄿𓏴𓊛 | ḏꜣj | traverser l’eau **(approché)** |
| digue | 𓂧𓈖𓇋𓏏𓍸𓈇𓏤 | dnjt | digue |
| deux | 𓏤𓏤 | snwj | deux |
| trois | 𓏤𓏤𓏤 | ḫmtw | trois |
| non | 𓂜 | nj | ne pas |
| hier | 𓋴𓆑𓇳 | sf | hier |
| demain | 𓇼𓄿𓅱𓇳 | dwꜣw | demain |
| question | 𓇋𓐍𓏛 | jḫ | quoi ? |
| s’il te plaît | 𓄤 | nfr | bon, beau **(approché)** |
| vers | 𓈖 | n | à, vers |
| en échange | 𓌥𓃀𓏛 | ḏbꜣ | remplacer, payer en retour |

### Le gué : mots inventés avec de vrais signes

| Dans le jeu | Signes | Lecture | Sens réel |
|---|---|---|---|
| gens du gué | 𒀀𓊮𓀀𓁐𓏥 | — | eau + feu + des gens **(approché)** |
| soupe | 𒀀𓊮𓎺 | — | eau + feu + un bol **(approché)** |
| source chaude | 𒀀𓊮𓈇 | — | eau + feu + un bout de terre **(approché)** |
| pardon | 𒀀𓊮𓄣 | — | eau + feu + un cœur **(approché)** |
| farine | 𒊺𓊌 | — | grain + pierre **(approché)** |
| brume | 𒀀𓇰 | — | eau + nuit **(approché)** |
| larme | 𒀀𓁹 | — | eau + œil. En sumérien aussi, « larmes » s’écrit eau + œil **(approché)** |

## Objets du sac de Pell

Chaque soir au camp, un objet facultatif reprend une étape des langues disparues : éclat de calcaire (égyptien), tablette (sumérien), miroir (étrusque), peigne et corne (runes), tablette noircie (linéaire B). Rien dans l'histoire n'en dépend.
