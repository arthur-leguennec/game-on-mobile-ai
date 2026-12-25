'use strict';
/* Le Dernier Train - voyageurs, rencontres, incidents, objets, textes. Aucun calcul ici. */
const HOMES = {
  mer: { n: 'la Mer', de: 'de la Mer', a: 'Bord de mer' }, foret: { n: 'la Forêt', de: 'de la Forêt', a: 'Forêt' },
  hauts: { n: 'les Hauteurs', de: 'des Hauteurs', a: 'Hauteurs' }, ville: { n: 'la Ville', de: 'de la Ville', a: 'Ville' },
};
const TAGS = { enfant: 'Enfant', ancien: 'Ancien', artiste: 'Artiste', artisan: 'Artisan', savant: 'Savant', bete: 'Bête' };
const TAGSP = { enfant: 'les enfants', ancien: 'les anciens', artiste: 'les artistes', artisan: 'les artisans', savant: 'les savants', bete: 'les bêtes' };
/* pouvoirs : p = periode en s (0 : permanent) */
const POW = {
  charbon: { p: 19, n: 'Ajoute du charbon', i: 'coal' },
  braise: { p: 8, n: 'Attise le feu', i: 'fire' },
  chaleur: { p: 5, n: 'Réchauffe ses voisins', i: 'flame' },
  salon: { p: 7, n: 'Réchauffe toute sa voiture', i: 'flame' },
  souffle: { p: 9, n: 'Fait reculer le Blanc', i: 'wind' },
  lueur: { p: 13, n: 'Trouve des lueurs', i: 'glow' },
  entrain: { p: 0, n: 'Ses voisins agissent plus vite', i: 'fast' },
  lumiere: { p: 0, n: 'Éclaire sa voiture, protège ses voisins du froid', i: 'lamp' },
  soin: { p: 0, n: 'Répare sa voiture, éteint et chasse', i: 'tool' },
  echo: { p: 9, n: 'Imite son voisin de gauche', i: 'echo' },
  don: { p: 4, n: 'Donne sa flamme au plus faible', i: 'gift' },
};
/* id, nom, metier, chez, genre, pouvoir, aime, fuit, sur le quai, une fois rentre, nuit d'apparition */
const PAX = [
  ['odile', 'Odile', 'gardienne de phare', 'mer', 'ancien', 'lumiere', 'artisan', 'artiste', 'Son phare s’est éteint pendant qu’elle achetait des ampoules.', 'Elle a rallumé le phare. Au large, un bateau a répondu.', 0],
  ['malo', 'Malo', 'petit mousse', 'mer', 'enfant', 'souffle', 'bete', 'savant', 'Il a promis d’être rentré avant la marée. Il ne sait plus laquelle.', 'La marée l’avait attendu.', 0],
  ['baptiste', 'Baptiste', 'accordéoniste', 'mer', 'artiste', 'salon', 'enfant', 'savant', 'Il joue pour ne pas entendre le silence derrière le train.', 'Le port danse. Mal, mais il danse.', 0],
  ['bosco', 'Bosco', 'chien de digue', 'mer', 'bete', 'chaleur', 'ancien', 'artisan', 'Il attend quelqu’un. Il a oublié qui, pas qu’il l’aimait.', 'Il dort sur le bon paillasson.', 1],
  ['irene', 'Irène', 'femme de pêcheur', 'mer', 'ancien', 'don', 'enfant', 'bete', 'Elle garde une assiette de trop dans son panier.', 'Elle a mis deux couverts, et n’a pas pleuré.', 2],
  ['josephe', 'Josèphe', 'ramendeuse de filets', 'mer', 'artisan', 'soin', 'artiste', 'enfant', '« Un trou, ce n’est rien. Il suffit de savoir où est le bord. »', 'Elle a recousu un morceau de l’horizon.', 0],
  ['azur', 'Nour', 'lectrice de vagues', 'mer', 'savant', 'souffle', 'savant', 'enfant', 'D’après ses calculs, le Blanc hésite quand on lui parle.', 'Elle note : « Ici, la mer continue. »', 3],
  ['theo', 'Théo', 'garçon au cerf-volant', 'mer', 'enfant', 'entrain', 'artiste', 'ancien', 'Son fil monte dans le noir. Quelque chose tire encore au bout.', 'Il a ramené le ciel au bout de sa ficelle.', 4],
  ['nerea', 'Néréa', 'plongeuse', 'mer', 'artisan', 'lueur', 'ancien', 'savant', 'Elle remonte ce que les autres laissent couler.', 'Elle a posé une lampe au fond du port.', 6],

  ['aubin', 'Aubin', 'charbonnier', 'foret', 'artisan', 'charbon', 'bete', 'artiste', 'Il a les mains noires. « Au moins, ça, ça ne s’efface pas. »', 'Sa meule fume de nouveau entre les hêtres.', 0],
  ['mousse', 'Mousse', 'renarde', 'foret', 'bete', 'lueur', 'enfant', 'ancien', 'Elle a son billet entre les dents.', 'Un terrier, trois petits, une lumière.', 0],
  ['lison', 'Lison', 'fillette aux bottes rouges', 'foret', 'enfant', 'braise', 'ancien', 'bete', 'Elle a semé des cailloux. Ils ont disparu derrière elle.', 'Elle a retrouvé la porte à cause de l’odeur de soupe.', 0],
  ['sureau', 'Mamie Sureau', 'herboriste', 'foret', 'ancien', 'chaleur', 'savant', 'artisan', 'Une tisane pour chaque chagrin, et une autre pour la route.', 'Le jardin l’a reconnue avant elle.', 0],
  ['elias', 'Elias', 'luthier', 'foret', 'artiste', 'entrain', 'artisan', 'bete', 'Il n’a pas fini son violon. Il manque une seule corde.', 'La forêt entière tient dans la dernière corde.', 3],
  ['fougere', 'Dr Fougère', 'botaniste', 'foret', 'savant', 'chaleur', 'enfant', 'artisan', 'Dans sa poche, la dernière graine d’un arbre sans nom.', 'Elle a planté l’arbre. Il lui faut un nom.', 1],
  ['gaspard', 'Gaspard', 'bûcheron', 'foret', 'artisan', 'charbon', 'ancien', 'savant', 'Il ne coupe plus que le bois tombé.', 'Il compte les arbres chaque soir. Le compte est bon.', 4],
  ['hulotte', 'Hulotte', 'chouette', 'foret', 'bete', 'lumiere', 'savant', 'enfant', 'Elle voit encore ce qui n’est plus là.', 'Elle a gardé la nuit à sa place.', 2],
  ['colombe', 'Colombe', 'conteuse', 'foret', 'artiste', 'salon', 'enfant', 'artisan', '« Il était une fois. » Elle cherche la suite.', 'La suite, c’était rentrer.', 5],

  ['anselme', 'Anselme', 'berger', 'hauts', 'ancien', 'don', 'bete', 'artiste', 'Il compte ses moutons à voix haute, pour qu’ils restent.', 'Cent douze moutons. Il en a trouvé un de plus.', 0],
  ['praline', 'Praline', 'chèvre', 'hauts', 'bete', 'braise', 'artisan', 'savant', 'Elle a mangé son billet, et celui du voisin.', 'Elle est sur le toit. Tout va bien.', 0],
  ['ilse', 'Ilse', 'astronome', 'hauts', 'savant', 'lueur', 'artiste', 'bete', 'Chaque nuit, il manque des étoiles. Elle en tient la liste.', 'Elle a barré la liste, et levé les yeux.', 0],
  ['tomas', 'Tomas', 'ferronnier', 'hauts', 'artisan', 'soin', 'enfant', 'artiste', 'Il a réparé tous les ponts, sauf celui avec son frère.', 'Le frère tenait l’autre bout.', 2],
  ['noe', 'Noé', 'écolier', 'hauts', 'enfant', 'echo', 'savant', 'ancien', 'Dernier jour d’école. Vraiment le dernier.', 'Il a refait l’école, avec deux chaises et une chèvre.', 0],
  ['ygor', 'Ygor', 'joueur de cor', 'hauts', 'artiste', 'souffle', 'ancien', 'enfant', 'Il souffle dans la vallée. La vallée répond moins.', 'Cette fois, l’écho a répondu en premier.', 1],
  ['sansnom', 'La dame', 'sans nom', 'hauts', 'savant', 'don', 'ancien', 'bete', 'Elle sait encore tout, sauf comment on l’appelle.', 'Sur la boîte aux lettres : « Hélène ». Elle a ri.', 6],
  ['martial', 'Martial', 'horloger', 'hauts', 'ancien', 'entrain', 'artisan', 'enfant', 'Ses montres s’arrêtent toutes à la même minute.', 'Il a remonté le clocher. Il est l’heure qu’il est.', 3],
  ['nine', 'Nine', 'championne de luge', 'hauts', 'enfant', 'braise', 'bete', 'savant', 'Elle n’a jamais freiné de sa vie.', 'Pour une fois, elle a freiné. Devant chez elle.', 5],

  ['suzanne', 'Suzanne', 'boulangère', 'ville', 'artisan', 'chaleur', 'enfant', 'bete', 'Elle a emporté le levain. Il a cent ans et il a faim.', 'À quatre heures, la rue sentait le pain.', 0],
  ['emile', 'Émile', 'facteur', 'ville', 'artisan', 'lueur', 'ancien', 'bete', 'Il reste une lettre dans sa sacoche. L’adresse s’efface.', 'Lettre remise. En mains propres.', 0],
  ['vadim', 'Vadim', 'pianiste', 'ville', 'artiste', 'salon', 'artiste', 'artisan', 'Il joue sur ses genoux. Penche-toi, on entend presque.', 'Les voisins ont ouvert leurs fenêtres.', 1],
  ['zoe', 'Zoé', 'marchande d’étincelles', 'ville', 'enfant', 'braise', 'artisan', 'ancien', 'Une étincelle, un sou. Pour toi, ce sera gratuit.', 'Elle a rallumé les réverbères un par un.', 0],
  ['corbin', 'Maître Corbin', 'notaire', 'ville', 'savant', 'echo', 'savant', 'artiste', 'Il a la preuve écrite que le monde existe.', 'Il a signé : « Bon pour réalité. »', 4],
  ['minuit', 'Minuit', 'chat noir', 'ville', 'bete', 'souffle', 'ancien', 'artisan', 'Il fixe le Blanc. Le Blanc baisse les yeux.', 'Il est rentré comme s’il n’était jamais parti.', 0],
  ['rose', 'Madame Rose', 'concierge', 'ville', 'ancien', 'soin', 'bete', 'enfant', 'Elle connaît le nom de chaque locataire. Elle les récite.', 'Troisième gauche : présent. Quatrième droite : présent.', 2],
  ['samir', 'Samir', 'ramoneur', 'ville', 'artisan', 'charbon', 'artiste', 'ancien', 'Vue d’en haut, la ville a déjà perdu trois rues.', 'Il fait de la fumée exprès, pour qu’on la voie.', 1],
  ['lucie', 'Lucie', 'souffleuse de théâtre', 'ville', 'artiste', 'echo', 'enfant', 'savant', 'Quand quelqu’un oublie son texte, c’est elle qu’on regarde.', 'Le rideau s’est levé. Personne n’avait rien oublié.', 4],
].map(a => ({ id: a[0], n: a[1], m: a[2], h: a[3], t: a[4], p: a[5], l: a[6], d: a[7], q: a[8], r: a[9], nuit: a[10] }));
const PX = {}; PAX.forEach((p, i) => { p.i = i; PX[p.id] = p; });

/* rencontres : a, b, titre, replique a, replique b, effet */
const DUOS = [
  ['irene', 'emile', 'La lettre', '« C’est l’écriture de mon fils. »', '« Alors ce n’était pas la dernière. »', 'lueur'],
  ['bosco', 'odile', 'Le retour du chien', 'Il pose la tête sur ses genoux, sans hésiter.', '« Te voilà, toi. »', 'flamme'],
  ['malo', 'nerea', 'Ce qui coule', '« Il y a quoi, tout au fond ? »', '« Tout ce qu’on a cru perdu. »', 'lueur'],
  ['baptiste', 'vadim', 'À quatre mains', '« Tu connais celle-là ? »', '« Je l’ai écrite. »', 'blanc'],
  ['theo', 'ilse', 'Le fil', '« Mon fil est accroché à celle-ci. »', '« Alors je ne la barre pas. »', 'lueur'],
  ['josephe', 'tomas', 'Les bords', '« Un pont, c’est un filet pour les gens. »', '« Et mon frère est de l’autre côté. »', 'flamme'],
  ['azur', 'minuit', 'Protocole', '« Tu fais comment, pour qu’il recule ? »', 'Il bâille. Elle prend des notes.', 'blanc'],
  ['aubin', 'samir', 'Mains noires', '« Le mien vient de la forêt. »', '« Le mien, des cheminées. On partage ? »', 'charbon'],
  ['mousse', 'lison', 'Les cailloux', 'Elle recrache un caillou blanc à ses pieds.', '« C’est toi qui les gardais ! »', 'lueur'],
  ['sureau', 'suzanne', 'Quatre heures du matin', '« Du thym dans le pain, ma petite. »', '« Du pain avec la tisane, alors. »', 'flamme'],
  ['elias', 'praline', 'La corde', '« Elle a mangé ma dernière corde. »', 'Elle bêle. En la, parfaitement juste.', 'blanc'],
  ['fougere', 'noe', 'Le nom de l’arbre', '« Tu l’appellerais comment, toi ? »', '« Demain. »', 'flamme'],
  ['gaspard', 'hulotte', 'Le vieux chêne', '« Je n’ai jamais touché au tien. »', 'Elle ferme un œil. Elle le savait.', 'charbon'],
  ['colombe', 'lucie', 'La suite', '« Il était une fois… et je ne sais plus. »', '« …un train qui rentrait. »', 'blanc'],
  ['anselme', 'nine', 'Cent douze', '« Tu m’aides à compter ? »', '« Cent treize, avec toi. »', 'flamme'],
  ['ygor', 'martial', 'La minute exacte', '« Je souffle à quelle heure ? »', '« Maintenant. Toujours maintenant. »', 'blanc'],
  ['sansnom', 'rose', 'Troisième gauche', '« Vous dites tous les noms, sauf le mien. »', '« Hélène. Troisième gauche. Évidemment. »', 'flamme'],
  ['corbin', 'zoe', 'Pièce à conviction', '« Prouvez-moi que ceci brûle. »', 'Elle allume. Il retire son chapeau.', 'charbon'],
  ['malo', 'bosco', 'La marée', '« On rentre ensemble, d’accord ? »', 'Une patte dans la main. D’accord.', 'flamme'],
  ['odile', 'ygor', 'Corne de brume', '« Vous feriez une belle corne de brume. »', '« On ne m’a jamais rien dit d’aussi doux. »', 'blanc'],
  ['emile', 'sansnom', 'Poste restante', '« J’ai peut-être quelque chose pour vous. »', '« Pour moi ? Lisez-moi l’enveloppe. »', 'lueur'],
  ['suzanne', 'zoe', 'Le four', '« Il me faudrait une étincelle. »', '« Et moi, un croissant. »', 'charbon'],
  ['ilse', 'noe', 'Leçon du soir', '« Combien en reste-t-il ? »', '« Assez pour rentrer. »', 'lueur'],
  ['minuit', 'mousse', 'Pacte', 'Il pousse vers elle une moitié de sardine.', 'Elle laisse la meilleure moitié.', 'lueur'],
];
const DUOFX = { lueur: '+10 lueurs', flamme: 'leurs flammes au plus haut', blanc: 'le Blanc recule', charbon: '+4 charbon' };

/* incidents : nom, consigne, biomes */
const INC = {
  tunnel: ['Tunnel', 'Rassemble-les près d’une lumière', ['hauts', 'ville']],
  vitre: ['Vitre brisée', 'Libère ce siège, ou mets-y un artisan', ['mer', 'hauts']],
  feu: ['Départ de feu', 'Tape vite sur les flammes', ['foret', 'ville']],
  mites: ['Mites blanches', 'Tape-les, elles mangent les flammes', ['foret', 'mer']],
  dispute: ['Dispute', 'Sépare ces deux-là', ['ville', 'foret']],
  lampe: ['Lampe morte', 'Vide cette voiture, ou amènes-y une lumière', ['foret', 'ville']],
  etoiles: ['Pluie d’étoiles', 'Attrape-les ! Tous les pouvoirs s’emballent', ['mer', 'hauts']],
  pont: ['Pont fragile', 'Pas plus de {n} par voiture', ['mer', 'hauts']],
  cote: ['Côte raide', 'Du poids à l’avant : {n} en tête', ['hauts', 'foret']],
  ombre: ['Le Contrôleur', 'Éloigne tout le monde de lui', ['mer', 'ville']],
  berceuse: ['Quelqu’un s’endort', 'Chut. Ne touche plus à rien', ['mer', 'foret']],
  neige: ['Voie barrée', 'Tape sur la locomotive pour charger !', ['hauts', 'foret']],
};
/* objets trouves : valables toute la nuit */
const OBJ = {
  thermos: ['Thermos cabossé', 'Les nouveaux montent la flamme haute.'],
  vitrage: ['Rideaux épais', 'Le froid mord un quart de moins.'],
  sac: ['Sac de jute', 'Chaque sac contient 1 charbon de plus.'],
  metronome: ['Métronome', 'Tous les pouvoirs vont plus vite.'],
  journal: ['Journal de demain', 'Le Blanc avance un peu moins vite.'],
  plaid: ['Grand plaid', 'La voiture de queue n’est plus la plus froide.'],
  harmonica: ['Harmonica', 'Les artistes agissent deux fois plus.'],
  billes: ['Sac de billes', 'Les enfants n’ont plus jamais froid.'],
  gants: ['Gants de cuir', 'Les artisans agissent deux fois plus.'],
  gamelle: ['Gamelle', 'Tout le monde aime les bêtes.'],
  album: ['Album de photos', 'Chaque retour rapporte moitié plus de lueurs.'],
  sablier: ['Sablier couché', 'À chaque gare, deux chargements gratuits.'],
  tisonnier: ['Tisonnier', 'Chaque charbon brûle plus longtemps.'],
  lanterne: ['Lanterne sourde', 'Tunnels et lampes mortes ne font plus rien.'],
  loupe: ['Loupe fêlée', 'Les savants agissent deux fois plus.'],
  canne: ['Canne sculptée', 'Les anciens réchauffent aussi leurs voisins.'],
};
/* haltes : une scene, deux reponses. effets : c charbon, w blanc, f flammes de tous, l lueurs, o objet, p voyageur */
const SCENES = [
  ['Une femme court le long du quai. Le train roule déjà.', ['Freiner', 'Elle monte. Le Blanc gagne du terrain.', { p: 1, w: .22 }], ['Garder l’allure', 'Elle rapetisse, puis il n’y a plus de quai.', { w: -.2, f: -6 }]],
  ['La réserve de la halte est pleine. Le chef de gare dort debout, presque transparent.', ['Prendre le charbon', '+5 charbon. Il n’a pas bougé.', { c: 5 }], ['Le réveiller', 'Il cligne des yeux, et te serre la main longtemps.', { f: 14, l: 6 }]],
  ['Un piano, seul dans un champ. Il joue encore un peu.', ['S’arrêter pour écouter', 'Tout le monde se souvient d’un air.', { f: 22, w: .2 }], ['Le brûler', '+6 charbon. Personne ne parle.', { c: 6, f: -12 }]],
  ['Sur le banc, une valise sans étiquette.', ['L’ouvrir', 'À l’intérieur, un objet, et un mot : « Pour la suite. »', { o: 1 }], ['La poser au bureau', 'Quelqu’un viendra. On fait comme si.', { l: 10 }]],
  ['Un enfant demande si le train peut attendre son père.', ['Attendre un peu', 'Le père arrive en courant. Ils montent la lanterne au passage.', { w: .3, l: 14, f: 8 }], ['Dire la vérité', 'L’enfant hoche la tête, et reste sur le banc.', { w: -.1, f: -8 }]],
  ['L’horloge de la halte tourne à l’envers.', ['La laisser faire', 'Le Blanc recule d’une heure.', { w: -.45, f: -8 }], ['L’arrêter', 'L’instant dure. Il est doux.', { f: 16 }]],
  ['Un vieil aiguilleur te propose un raccourci par le viaduc.', ['Lui faire confiance', 'Le viaduc tient. De justesse.', { w: -.5, c: -2 }], ['Rester sur la grande voie', 'Il te donne sa pelle, « au cas où ».', { c: 3 }]],
  ['Quelqu’un a écrit des noms sur le mur, du sol au plafond.', ['Les lire à voix haute', 'Ça prend du temps. Ils sont tous là.', { w: .25, l: 18 }], ['Ajouter ceux du train', 'Tes voyageurs signent, l’un après l’autre.', { f: 18 }]],
  ['Un marchand vend des souvenirs. Les siens.', ['Lui en acheter un', 'Il sourit. Il ne sait déjà plus pourquoi.', { l: -8, o: 1 }], ['Lui en raconter un', 'Il le garde contre lui.', { f: 10, l: 4 }]],
  ['Le puits de la halte est plein de lumière.', ['En puiser un seau', 'Les visages reprennent des couleurs.', { f: 24 }], ['En jeter sur la voie', 'Derrière le train, le Blanc hésite.', { w: -.35 }]],
];
/* nuits particulieres */
const NUITS = {
  calme: ['Nuit claire', 'Rien à signaler. C’est déjà beaucoup.'],
  neige: ['Nuit de neige', 'Il fait plus froid, mais chaque sac pèse lourd.'],
  brume: ['Nuit de brume', 'On ne voit qu’une gare à la fois. Le Blanc non plus.'],
  fete: ['Nuit de fête', 'Les pouvoirs s’emballent, et les incidents aussi.'],
  exode: ['Nuit d’exode', 'Les quais débordent. Le train n’a pas grandi.'],
  vent: ['Nuit de grand vent', 'Le Blanc court, mais le feu tire mieux.'],
};
const GARES = {
  mer: ['Port-Vieux', 'Les Sables-Gris', 'Anse-au-Nom', 'Pointe-Perdue', 'Quai des Brisants', 'Saint-Large'],
  foret: ['Haute-Futaie', 'Bois-Dormant', 'Les Trois-Hêtres', 'Clairière', 'Vert-Silence', 'Le Gué-aux-Loups'],
  hauts: ['Col du Vent', 'Roche-Écho', 'La Combe', 'Belvédère', 'Pierre-Haute', 'Les Neiges'],
  ville: ['Faubourg-Nord', 'Pont-aux-Lampes', 'Les Ateliers', 'Grand-Rue', 'Vieux-Théâtre', 'Sainte-Suie'],
};
/* ameliorations : cle, groupe, nom, effet par niveau, prix de base */
const UPS = [
  ['chaudiere', 'loco', 'Chaudière', ['Le feu tient plus longtemps', 6, '%'], 26],
  ['tender', 'loco', 'Tender', ['Charbon au départ', 2, ''], 20],
  ['phare', 'loco', 'Phare', ['Le Blanc ralentit', 2.5, '%'], 34],
  ['voiture', 'wagon', 'Voitures', ['Le froid mord moins', 9, '%'], 24],
  ['cuisine', 'wagon', 'Cuisine', ['Un repas chaud ranime toute la tablée', 0, ''], 40],
  ['serre', 'wagon', 'Serre', ['Pas de froid ici, et du bois à brûler', 0, ''], 60],
  ['theatre', 'wagon', 'Théâtre', ['Pouvoirs amplifiés, brouilles oubliées', 0, ''], 80],
  ['sifflet', 'chef', 'Sifflet', ['Il revient plus vite et repousse mieux', 0, ''], 22],
  ['montre', 'chef', 'Montre', ['Charger prend moins de temps', 12, '%'], 28],
  ['manteau', 'chef', 'Bonne parole', ['Flamme de ceux qui montent', 6, ''], 22],
].map(a => ({ k: a[0], g: a[1], n: a[2], e: a[3], c: a[4] }));
const MAXUP = 5;
const upCost = (u, lv) => Math.round(u.c * (1 + lv * .75 + lv * lv * .22));

/* memoire du conducteur : nombre de personnes rentrees -> fragment */
const MEMO = [
  [7, 'Au fond de ta poche, un billet composté. Le nom est illisible. La destination aussi. C’est pourtant ton écriture.'],
  [14, 'Tu te souviens d’une table, d’une nappe à carreaux. De quelqu’un qui disait : « Tu rentres tard. » Tu ne sais plus qui.'],
  [21, 'Tu ne conduis pas ce train parce que c’est ton métier. Tu l’as pris un soir, pour rentrer chez toi. Il n’y avait personne aux commandes.'],
  [28, 'Le billet est lisible, maintenant. C’est le tien. Un aller simple. Il est encore valable cette nuit.'],
];
const FINAL_AT = 28;
/* derniere nuit : ceux que tu as ramenes reviennent te chercher */
const RETOURS = ['« C’est notre tour. »', '« On a gardé ta place au chaud. »', '« Tu croyais rentrer sans nous ? »', '« On a entendu ton sifflet. »', '« Assieds-toi. On connaît la route. »', '« Tu m’avais dit : on y est presque. »', '« Cette fois, c’est nous qui comptons. »', '« J’ai laissé la lumière allumée. »'];
const FIN = [
  'Le Blanc a rattrapé le train un peu avant le bout de la voie.',
  'Alors, dans la vallée, une fenêtre s’est allumée. Puis {n}.',
  'On ne fait pas reculer l’oubli avec du charbon. On le fait reculer avec des gens qui sont rentrés, et qui se souviennent de toi.',
  'Sur le quai, il y a une table, une nappe à carreaux. Quelqu’un dit : « Tu rentres tard. »',
  'Et tu sais qui c’est.',
];
const PERDU = ['Le Blanc est passé. Demain soir, un train partira quand même.', 'Plus de voie derrière, plus de voie devant. Mais ceux qui sont rentrés le sont pour de bon.', 'La nuit s’est refermée. Il reste des fenêtres allumées : elles sont à toi.'];
if (typeof module !== 'undefined') module.exports = { HOMES, TAGS, POW, PAX, PX, DUOS, INC, OBJ, SCENES, NUITS, GARES, UPS, MAXUP, upCost, MEMO, FINAL_AT };
