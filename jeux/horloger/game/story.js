'use strict';
/* L'Horloger des Morts - les visiteurs, leurs voeux et ce qui en decoule.
   Une visite : { id, who, n:[premiere nuit, derniere], w: voeu, b: plateau, f: difficulte, if, t: arrivee, a: demande,
                  P/J/F/M/R : pleine, juste, fragile, manquee, refus ; gift: relique ; ep: epilogue }
   F(id) rend le resultat d'une visite : 3,2,1,0, -1 (refus) ou undefined. ok(id) = au moins une heure juste. */
const STORY = (() => {
  const WHO = {
    theodule: ['Théodule', 'ton maître horloger'], honorine: ['Honorine', 'couturière'], barnabe: ['Barnabé', 'capitaine de cabotage'],
    jeanne: ['Jeanne', 'femme de marin'], emile: ['Émile', 'sept ans, ou quatre-vingt-un'], filou: ['Filou', 'chien'],
    notaire: ['Maître Ferrand', 'notaire'], anatole: ['Anatole', 'pianiste de cinéma'], adelaide: ['Adélaïde', 'astronome'],
    iris: ['Iris', 'infirmière de nuit'], celestin: ['Célestin', 'facteur'], hector: ['Hector Dumas-Roy', 'fortune personnelle'],
    solange: ['Solange', 'l’aînée de sept minutes'], blanche: ['Blanche', 'la cadette de sept minutes'], victor: ['Victor Sand', 'acteur'],
    rose: ['Rose', 'jardinière'], fanfare: ['La Fanfare', 'cinq musiciens, un seul képi'], comptable: ['Le Comptable', 'Bureau des heures'],
    camille: ['Camille', ''], passant: ['Quelqu’un', 'de passage'], couple: ['Barnabé et Jeanne', 'ensemble'],
  };

  const B = {                                       // plateaux
    ruelle: ['.oo.', 'ooo.', '.oo.', '.S..'],
    table: ['ooo', 'oo.', 'ooo', '.S.'],
    pont: ['A...', 'oo..', '.oo.', '.oo.', '..oS'],
    quai: ['A.oo.', 'oooo', '..oo.', '.oo.', '..S..'],
    phare: ['..A..', '.oo.', '.ooo.', '.oo.', '.ooo.', '..S.'],
    robe: ['..o..', '.oo.', '.ooo.', 'oooo', 'ooSoo'],
    piano: ['ooooo', 'oooo', 'ooooo', '.S..'],
    lit: ['ooooo', 'o..o', 'ooooo', '..S.'],
    lune: ['.oo..', 'oo..', 'oL...', 'oo..', '.ooo.', '..S.'],
    etoile: ['..o..', 'oooo', '.oLo.', 'oooo', '..S..'],
    coeur: ['.o.o.', 'oooo', '.ooo.', '.oo.', '..S..'],
    ronde: ['.ooo.', 'oooo', 'oo.oo', 'oooo', '.oSo.'],
    toupie: ['.ooo.', 'oooo', '.ooo.', '.oo.', '..S..'],
    jardin: ['o.o.o', 'oooo', 'ooNoo', 'oooo', '..S..'],
    coffre: ['ooooo', 'oNNo', 'ooooo', '.oS.'],
    scene: ['ooooo', 'oooo', 'NoooN', '.oo.', '..S..'],
    miroirs: ['oo.oo', 'oooo', '.oLo.', 'oooo', 'oo.oo', '..S.'],
    kiosque: ['ooooo', 'oooo', 'ooooo', 'oooo', 'S.o.D'],
    nid: ['.oo.', 'ooo.', 'oSo.', '.oo.'],
    grand: ['.ooo.', 'oooo', 'ooooo', 'oooo', '.ooo.', '..S.'],
    camille: ['.oLo.', 'oooo', 'ooooo', 'oooo', 'ooooo', '.oSo'],
    montreA: ['ooo..', 'oooo', '.ooo.', '.oo.', '..S..'],
    montreB: ['ooooo', 'oooo', 'ooooo', 'oooo', '..S..'],
  };

  const V = [
    /* ---------------------------------------------------------------- Théodule, ton maître */
    { id: 'theodule1', who: 'theodule', arc: 0, n: [1, 1], w: 'offrir', b: 'ruelle', f: .6,
      t: ['Ferme la porte, il neige sur les rouages.', 'Oui, je suis mort. Mardi. Ne fais pas cette tête, j’ai eu quatre-vingt-dix ans pour m’y préparer.', 'De Noël aux Rois, les morts viennent demander une heure de plus. C’est dans le bail. J’avais oublié de te le dire.'],
      a: 'Fabrique-moi une heure. Une petite. Que je voie si tu m’écoutais.',
      P: 'Bon. À ton âge, je faisais moins bien. Je ne le répéterai pas.', J: 'Ça tourne. Un peu bruyant sur la gauche, mais ça tourne.', F: 'Une demi-heure. J’aurai juste le temps de critiquer.', M: 'Ça n’a pas pris. La première montre que j’ai réparée sonnait dans la soupe. Recommence demain.', R: 'Tu refuses ton maître ? Tu apprends plus vite que moi, finalement.' },
    { id: 'theodule2', who: 'theodule', arc: 0, n: [6, 7], w: 'epure', b: 'ronde', f: 1,
      t: ['J’ai regardé tes machines par la fenêtre. Tu en mets partout. On dirait une vitrine.', 'Quand Camille est partie, moi aussi je t’ai dit de travailler. J’aurais dû te dire de t’asseoir.'],
      a: 'Une heure avec cinq rouages. Pas six. Montre-moi que tu sais t’arrêter.',
      P: 'Cinq rouages, et il reste du silence autour. C’est ça, le métier. Tout le reste, c’est du laiton.', J: 'Voilà. Tu vois bien qu’on respire mieux.', F: 'Presque. Il manque quelque chose. Ce n’est pas un rouage.', M: 'Trop peu, trop vite. Ce n’est pas grave. S’arrêter, ça s’apprend aussi.', R: 'Tu t’arrêtes avant même de commencer. Techniquement, c’est réussi.',
      ep: { ok: 'Théodule n’a plus rien trouvé à redire. Il paraît que ça l’a beaucoup vexé.' } },
    { id: 'theodule3', who: 'theodule', arc: 0, n: [10, 11], w: 'dormir', b: 'grand', f: 1, if: F => F('theodule2') !== undefined,
      t: ['C’est la dernière fois que je passe. Je n’ai pas de conseil. J’ai cherché, pourtant.', 'J’ai donné beaucoup d’heures, tu sais. Je croyais que c’était de la bonté. Parfois c’était pour ne pas rentrer chez moi.'],
      a: 'Je voudrais m’endormir dans l’atelier, avec le bruit. Sans rien vérifier.',
      P: 'Il dort sur l’établi, la joue sur un chiffon. Il n’a rien vérifié.', J: 'Il s’assoupit au milieu d’une remarque sur tes pignons.', F: 'Il somnole, un œil ouvert sur la machine. On ne se refait pas.', M: 'Ça l’a réveillé. « Ce n’est rien. J’écoutais. »', R: 'Il hoche la tête, enfile son manteau, essuie ton établi du plat de la main. Puis sort.',
      ep: { ok: 'Sur le tabouret de Théodule, tu as posé un coussin. Personne ne s’y assoit. Tout le monde sait pourquoi.' } },

    /* ---------------------------------------------------------------- Le Comptable */
    { id: 'comptable1', who: 'comptable', arc: 0, n: [4, 4], w: 'reparer', b: 'montreA', f: .8, fix: { 1: 'laiton', 5: 'rubis', 8: 'pignon' },
      t: ['Bureau des heures, contrôle de routine. Ne vous levez pas. Ah, vous étiez debout.', 'Vous distribuez du temps sans formulaire. C’est charmant et c’est irrégulier.'],
      a: 'Ma montre retarde. Remettez-la en marche sans rien démonter, et je n’aurai rien vu.',
      P: '« Elle avance de deux minutes. » Il rougit, ce qui n’est pas prévu au règlement.', J: '« Conforme. » Il la porte à l’oreille un peu plus longtemps que nécessaire.', F: '« Elle boite. Moi aussi, notez. »', M: '« Je noterai : a essayé. Il y a une case pour ça. »', R: '« Refus de coopérer. Je n’ai pas de tampon pour ça. On n’en a jamais eu besoin. »', gift: 'tampon' },
    { id: 'comptable2', who: 'comptable', arc: 0, n: [8, 8], w: 'reparer', b: 'montreB', f: 1, fix: { 2: 'laiton', 9: 'balancier', 12: 'courroie', 5: 'laiton' },
      t: ['Deuxième contrôle. J’ai fait le total de ce que vous avez donné. Je l’ai refait. J’ai mal dormi.', 'Personne ne vous le demandera, alors je le demande : combien en gardez-vous ?'],
      a: 'Ma montre s’est encore arrêtée. Je crois qu’elle s’arrête exprès pour que je vienne.',
      P: '« Elle marche. » Il hésite. « Au bureau, il n’y a pas de fenêtre. Ici, il y a de la neige. »', J: '« Merci. » Il regarde le mot sortir de sa bouche comme un oiseau.', F: '« Elle tiendra jusqu’au bureau. C’est tout près. C’est partout. »', M: '« Laissez. Je dirai que c’est l’humidité. »', R: '« Très bien. Vous gardez votre soirée. » Il a presque l’air content.', gift: 'tampon',
      ep: { ok: 'Le Bureau des heures a reçu une demande de fenêtre, en trois exemplaires. Elle a été accordée.' } },

    /* ---------------------------------------------------------------- Barnabé et Jeanne */
    { id: 'barnabe1', who: 'barnabe', arc: 'mer', n: [2, 2], w: 'revoir', b: 'pont', f: .8,
      t: ['Pardon pour les bottes. Quarante ans que je mouille les planchers.', 'Ma femme m’attend. Je lui avais dit : je rentre pour la soupe. C’était un jeudi.'],
      a: 'Une heure pour remonter la rue du Port et pousser la porte. Elle sera debout, elle est toujours debout.',
      P: 'Il court presque. Au matin, il a laissé sa boussole : « La maison est vide. Il y a une photo de moi sur le buffet. Et une de Jeanne, avec le même ruban noir. »', J: 'Il a poussé la porte. Personne. Sur le buffet, deux photos avec un ruban noir. La sienne, et celle de Jeanne.', F: 'Il a vu la rue, la porte, pas la clé. Il jurerait que les volets sont clos depuis longtemps.', M: 'Il est resté sur le pas de la porte à regarder la neige. « Ce n’est rien. Elle a l’habitude. »', R: '« Je comprends. » Il essuie l’eau sous ses bottes avant de partir.', gift: 'boussole' },
    { id: 'jeanne1', who: 'jeanne', arc: 'mer', n: [5, 6], w: 'revoir', b: 'quai', f: 1, if: F => F('barnabe1') !== undefined,
      t: ['Je ne reste pas, j’ai quelque chose sur le feu. Enfin. J’avais.', 'Mon mari est en mer. Je l’attends au bout du quai, c’est là qu’il regarde en premier.'],
      t2: [F => F('barnabe1') >= 2, ['Je ne reste pas, j’ai quelque chose sur le feu. Enfin. J’avais.', 'Mon mari est en mer. Je l’attends au bout du quai. Chez nous, quelqu’un a laissé de l’eau de mer dans l’entrée. C’est bête, ça m’a fait plaisir.']],
      a: 'Une heure sur le quai. S’il arrive et que je n’y suis pas, il va croire que je boude.',
      P: 'Elle a attendu, bien droite. Au bout du quai, une lanterne a répondu. Elle te laisse sa bague : « Gardez-la-moi. J’ai les doigts qui gonflent quand je suis contente. »', J: 'Au bout d’une demi-heure, une silhouette, trop loin, qui agite un bonnet. L’heure a sonné. Mais elle l’a vu.', F: 'Elle a eu le temps de recoiffer une mèche. Le brouillard ne s’est pas levé.', M: 'Le quai n’est pas venu. « Demain », dit-elle. Elle a beaucoup dit ce mot-là.', R: '« Vous avez raison, il fait froid. » Elle remonte ton col avant de sortir. Le tien, pas le sien.', gift: 'bague' },
    { id: 'bal', who: 'couple', arc: 'mer', n: [9, 10], w: 'danser', b: 'kiosque', f: 1, if: F => F('jeanne1') >= 1 && F('barnabe1') >= 1,
      t: ['« C’est ici. » « Je sais que c’est ici, Barnabé, c’est moi qui te l’ai dit. »', 'Ils se tiennent par la manche, comme si l’autre était un manteau qu’on pourrait oublier.'],
      a: 'Une heure pour deux, c’est la moitié du prix, non ? On n’a pas dansé à nos noces. Il avait le mal de terre.',
      P: 'Ils ont dansé mal, longtemps. À la fin elle menait. Il dit que c’est elle qui a toujours mené, qu’il fallait bien un cap.', J: 'Trois danses. À la quatrième, ils sont restés debout sans bouger, et c’était la meilleure.', F: 'Une danse. Il a compté à voix haute. Elle a dit qu’il n’avait jamais si bien compté.', M: 'La musique n’est pas venue. Ils ont dansé quand même, un peu, sur le bruit de tes pendules.', R: '« On marchera, alors. » Tu les entends se chamailler jusqu’au coin de la rue. Ils prennent le chemin long.',
      ep: { ok: 'Rue du Port, la soupe des nouveaux locataires ne brûle jamais. Ils disent que la maison est bien tenue.', no: 'Les soirs de brume, deux silhouettes font le tour du quai par le chemin long.' } },

    /* ---------------------------------------------------------------- Honorine et le notaire */
    { id: 'honorine1', who: 'honorine', arc: 'robe', n: [2, 3], w: 'terminer', b: 'robe', f: .85,
      t: ['Vous avez de la lumière ? Bien. J’ai besoin de lumière, pas de compliments.', 'Ma petite-fille Lise se marie samedi. Il reste l’ourlet et vingt-deux boutons. J’ai eu la mauvaise idée de mourir au dix-neuvième.'],
      a: 'Une heure pour finir la robe. Régulière, l’heure. Un fil, ça ne pardonne pas les à-coups.',
      P: 'Vingt-deux boutons. Et dans l’ourlet, brodé très petit : « Tiens-toi droite ». Elle te laisse son dé.', J: 'La robe est finie. Le dernier bouton est un peu de travers. « C’est la signature », dit-elle.', F: 'Dix boutons. « Les autres, qu’elle les perde en dansant. »', M: 'Le fil a cassé. Elle l’a rembobiné autour de ton doigt. « Pour vos boutons à vous. »', R: '« Vous avez du travail, je vois ça. » Elle recoud quand même ta manche en partant. Tu n’avais rien senti.', gift: 'de' },
    { id: 'notaire1', who: 'notaire', arc: 'robe', n: [5, 6], w: 'avouer', b: 'piano', f: 1, if: F => F('honorine1') !== undefined,
      t: ['Maître Ferrand. J’ai rédigé la moitié des testaments de cette ville. J’en ai modifié un.', 'La maison de la couturière Vasseur. Elle revenait à sa petite-fille. J’ai écrit un autre nom. C’était une virgule, à peine.'],
      a: 'Il me faut une seconde de courage. Une seule. Je n’en ai jamais eu besoin de plus et je ne l’ai jamais eue.',
      P: 'Il a tout dit à son clerc, debout, d’une traite. Puis il t’a laissé son sceau : « Je ne veux plus rien signer. »', J: 'Il l’a dit. À voix basse, mais il l’a dit. Le clerc a écrit. Il a vérifié la virgule.', F: 'Il a dit : « J’ai commis une erreur. » Pas laquelle. Le clerc cherchera, ou pas.', M: 'Il a parlé du temps qu’il faisait. Cinq minutes. C’était très juste, sur la neige.', R: '« Vous me rendez service, en un sens. » C’est exactement ce qui te dérange.', gift: 'sceau',
      ep: { ok: 'Le clerc a retrouvé la virgule. Lise a les clés de la maison.', no: 'La maison de la couturière a été vendue. Lise passe parfois devant, à pied, sans raison.' } },
    { id: 'honorine2', who: 'honorine', arc: 'robe', n: [8, 9], w: 'souvenir', b: 'miroirs', f: 1, if: F => F('honorine1') >= 1,
      t: ['Le mariage a eu lieu. J’étais au fond, derrière le pilier. On me voit très mal, en ce moment.', 'Je n’arrive plus à me rappeler ma robe à moi. La mienne, en quarante-six. Je sais qu’elle piquait.'],
      a: 'Aidez-moi à me souvenir. Pas de musique, pas de lumière. Seulement le tissu.',
      P: '« Du crêpe ! Du crêpe de parachute ! » Elle rit tellement qu’elle doit s’asseoir. « Évidemment que ça piquait. »', J: 'Elle frotte un tissu entre deux doigts, dans le vide. « Voilà. C’est ça. »', F: '« Blanche, je crois. Ou alors c’était la neige. »', M: '« Ça ne fait rien. J’ai vu celle de Lise. »', R: '« Vous avez raison. À force de tirer sur un souvenir, on le découd. »',
      ep: { ok: 'Lise a trouvé l’inscription dans l’ourlet. Elle se tient droite. Pas toujours, mais quand il faut.' } },

    /* ---------------------------------------------------------------- Émile et Filou */
    { id: 'emile1', who: 'emile', arc: 'jeu', n: [3, 4], w: 'danser', b: 'toupie', f: .85,
      t: ['C’est haut, ton établi. J’ai quatre-vingt-un ans, mais on m’a dit que je pouvais choisir. J’ai pris sept.', 'À sept ans, j’avais les genoux écorchés et un chien. Après, j’ai surtout eu des réunions.'],
      a: 'Je veux jouer une heure. Pas toujours au même jeu, sinon ce n’est pas jouer.',
      P: 'Il a gagné à cache-cache contre ton ombre. Il te laisse sa toupie. « Elle tombe toujours, c’est normal. C’est après qu’on relance. »', J: 'Il a joué jusqu’à avoir les joues rouges, ce qui pour un mort demande de l’entraînement.', F: 'Une demi-heure. « C’était la durée de la récré. Ça va. »', M: 'Rien n’a bougé. « Mon train électrique non plus, il ne marchait jamais. On imaginait. »', R: '« D’accord. » Il compte jusqu’à cent contre ton mur, puis s’en va sans chercher personne.', gift: 'toupie' },
    { id: 'filou1', who: 'filou', arc: 'jeu', n: [6, 8], w: 'revoir', b: 'phare', f: .95, if: F => F('emile1') !== undefined,
      t: ['Il gratte à la porte. Il entre, tourne trois fois, se couche. Il n’a rien demandé. C’est un chien.', 'Sur le collier : « Filou, chez Émile, 4 rue des Lavoirs ». La plaque a soixante-quatorze ans.'],
      a: 'Il regarde la porte. Puis toi. Puis la porte. Puis toi.',
      P: 'Dans la rue, un enfant siffle deux notes. Le chien part comme une balle. Il revient seulement te laisser son collier.', J: 'Deux notes, au loin. Il a filé. La neige garde quatre pattes, puis deux souliers en plus.', F: 'Il a dressé l’oreille. Trop court. Il s’est recouché la truffe vers la rue.', M: 'Il soupire, très fort, comme seuls les chiens savent soupirer. Puis il pose la tête sur ton pied.', R: 'Il ne t’en veut pas. Il ne sait pas faire. Il attend dehors, devant la porte, pour que tu ne sois pas seul dans la rue.', gift: 'collier',
      ep: { ok: 'Rue des Lavoirs, on retrouve des empreintes : quatre pattes, deux souliers. Jamais de porte forcée.', no: 'Un chien que personne ne voit garde ta porte. Le facteur le contourne.' } },
    { id: 'emile2', who: 'emile', arc: 'jeu', n: [9, 11], w: 'dormir', b: 'lit', f: .95, if: F => F('emile1') >= 1,
      t: ['J’ai bien joué. Maintenant j’ai sommeil, et c’est la première fois que je le dis avant qu’on me le demande.'],
      t2: [F => F('filou1') >= 2, ['J’ai retrouvé Filou ! Il m’attendait. Il m’attendait depuis soixante-quatorze ans et il a juste fait la fête, comme si j’étais allé au pain.', 'Maintenant j’ai sommeil. C’est la première fois que je le dis avant qu’on me le demande.']],
      a: 'Tu laisses la porte entrouverte ? Pas trop de bruit. Mais un peu.',
      P: 'Il dort. Tu remontes la couverture. Dans son sommeil il a tous les âges, l’un après l’autre, et puis sept.', J: 'Il s’endort en plein milieu d’une phrase sur les trains.', F: 'Il s’est réveillé une fois, a demandé l’heure, a ri, s’est rendormi.', M: '« J’ai fait un bruit ? » « Non, c’est la machine. » « Ah. Elle a fait un cauchemar. »', R: 'Il se couche sur le tapis de l’entrée. Après tout, il a la permission de minuit.',
      ep: { ok: 'Dans une salle de réunion, quelqu’un a trouvé une toupie. La réunion a fini plus tôt.' } },

    /* ---------------------------------------------------------------- Anatole */
    { id: 'anatole1', who: 'anatole', arc: 'valse', n: [3, 5], w: 'terminer', b: 'piano', f: .95,
      t: ['J’ai joué douze ans sous un écran. Les gens regardaient Charlot, et moi je regardais les gens.', 'J’ai une valse inachevée. Il manque la fin. Chaque fois que j’approchais, le film s’arrêtait.'],
      a: 'Une heure bien égale, s’il vous plaît. Trois temps. Le premier plus lourd, comme quelqu’un qui s’assoit.',
      P: 'Il a trouvé la fin. Elle ne conclut pas : elle ouvre une fenêtre. Il te laisse le métronome. « Je le connais par cœur. »', J: 'La valse a une fin. Un peu triste. « C’est la neige », dit-il.', F: 'Il a trouvé les trois quarts. « Schubert aussi s’est arrêté en route, et on ne lui dit rien. »', M: 'La mesure boitait. Il a ri : « On dirait mon premier public. »', R: '« Une valse sans fin, au moins, ça peut durer. » Il ferme doucement un piano qui n’est pas là.', gift: 'metronome',
      ep: { ok: 'La valse d’Anatole a été retrouvée sur un ticket de cinéma. On la joue au kiosque, le dimanche.', no: 'Une valse sans fin traîne en ville. Les gens la sifflent et s’arrêtent tous au même endroit.' } },
    { id: 'anatole2', who: 'anatole', arc: 'valse', n: [7, 9], w: 'avouer', b: 'scene', f: 1, if: F => F('anatole1') >= 1,
      t: ['La valse était pour quelqu’un. Troisième rang, manteau vert, tous les vendredis.', 'Douze ans. Je ne me suis jamais retourné. J’avais les mains prises.'],
      a: 'Je veux me retourner. C’est tout. Se retourner, ça tient en une seconde.',
      P: 'Il s’est retourné. Le manteau vert s’est levé et a applaudi le piano, pas le film. « Depuis le début », dit-il. « Depuis le début ! »', J: 'Il s’est retourné. Il ne raconte pas. Il a l’air de quelqu’un à qui on a gardé une place.', F: 'Il a vu le manteau. Le visage était dans l’ombre du projecteur.', M: 'Ses mains ont continué toutes seules. « Elles sont consciencieuses. »', R: '« C’est vrai que le film était bon. »',
      ep: { ok: 'Au cinéma, troisième rang, quelqu’un laisse chaque vendredi un manteau vert sur le siège d’à côté.' } },

    /* ---------------------------------------------------------------- Adélaïde */
    { id: 'adelaide1', who: 'adelaide', arc: 'ciel', n: [4, 7], w: 'avouer', b: 'etoile', f: .95,
      t: ['J’ai calculé le retour d’une comète. Elle passe dans la nuit du sept. Je suis morte le trois.', 'Soixante ans d’attente, et je la rate de quatre jours. Mes confrères parleront d’erreur de mesure.'],
      a: 'Je n’ai pas besoin d’une heure. Il me faut un instant, mais qu’il soit grand.',
      P: 'Elle n’a pas pris de notes. Elle a dit « oh », comme tout le monde. Elle te laisse la lentille.', J: 'Elle l’a vue. « Deux minutes de retard. » Elle parlait de la comète, avec beaucoup d’indulgence.', F: 'Des nuages. Une lueur, derrière. « C’est elle. Elle est timide. J’aurais dû le prévoir. »', M: 'Le ciel est resté fermé. « Soixante-seize ans, et je recommence. J’ai déjà fait le plus dur. »', R: '« Elle passera quand même. C’est ce que j’aime chez elle. »', gift: 'lentille',
      ep: { ok: 'La comète porte un nom de femme. Une faute d’orthographe, mais un nom.', no: 'La comète est passée. Quelqu’un, quelque part, a dit « oh ».' } },

    /* ---------------------------------------------------------------- Iris et Célestin : la piste de Camille */
    { id: 'iris1', who: 'iris', arc: 0, n: [3, 4], w: 'dormir', b: 'lit', f: .85,
      t: ['Quarante ans de nuits à l’hôpital. Je connais tous les plafonds.', 'Je ne veux voir personne. Je les ai tous vus. Je voudrais dormir, et que quelqu’un d’autre fasse la ronde.'],
      a: 'Une heure sans sonnette. Si ça fait du bruit, je me lève, c’est plus fort que moi.',
      P: 'Elle a dormi une heure entière, la bouche ouverte, sans dignité. Elle te laisse sa veilleuse : « Au cas où ce serait vous qui ne dormez pas. »', J: 'Elle a dormi. Elle s’est réveillée en disant « chambre douze », puis « non », puis elle a souri.', F: 'Elle a fermé les yeux. Une fois ou deux, elle a tendu la main vers une sonnette.', M: 'La machine a sonné. Elle était debout avant toi, avec un verre d’eau. « Tenez. Vous avez l’air fatigué. »', R: '« Vous non plus, vous ne dormez pas. » Ce n’est pas une question.', gift: 'veilleuse' },
    { id: 'iris2', who: 'iris', arc: 0, n: [9, 11], w: 'souvenir', b: 'lune', f: 1, if: F => F('iris1') >= 0,
      t: ['Chambre douze. J’ai mis du temps à vous reconnaître. Vous dormiez sur la chaise.', 'Camille parlait de vous la nuit. J’ai noté quelque part. Je note tout, c’est le métier, et je ne retrouve rien.'],
      a: 'Aidez-moi à me souvenir de cette nuit-là. Pas de la fin. D’avant, quand on riait.',
      P: '« Voilà. Camille a dit : ne le laissez pas compter. Quand il compte, il ne regarde pas. » Elle te tend le carnet, et la page.', J: '« Camille a dit que vous aviez réparé la pendule du couloir. Sans qu’on vous le demande. Que ça voulait dire que vous aviez peur. »', F: '« Il y avait une histoire de confiture. Je suis désolée. Je n’ai que la confiture. »', M: '« Ça ne revient pas. Mais on riait. Ça, j’en suis sûre. »', R: '« Je comprends. Quand vous voudrez. Moi, maintenant, j’ai mes nuits. »', clue: 3,
      ep: { ok: 'Dans le carnet d’Iris, à la page de la chambre douze, il est écrit : « A bien ri. »' } },
    { id: 'celestin1', who: 'celestin', arc: 0, n: [5, 6], w: 'revoir', b: 'quai', f: .95,
      t: ['Courrier ! Pardon. Réflexe.', 'J’ai une lettre au fond de la sacoche. Je l’ai gardée, l’adresse avait pris la pluie. Trente ans de métier et une seule lettre perdue. Elle me gratte.'],
      a: 'Une heure pour finir ma tournée. Je sens que ce n’est pas loin. Je sens même que c’est tout près.',
      P: 'Il fait le tour du quartier, revient, regarde ta plaque, regarde l’enveloppe. « Mais c’est vous. » C’est l’écriture de Camille.', J: 'Il revient essoufflé. « C’est ici. Ça fait une heure que je tourne et c’est ici. » L’encre a coulé, sauf la signature. Camille.', F: 'Il a fait la moitié de la tournée. « Ce n’est pas le 6, ce n’est pas le 8. Ça se resserre. »', M: '« Le vélo est crevé. Même le fantôme du vélo. »', R: '« Je la garde, alors. » Il tapote la sacoche. Tu ne sais pas pourquoi, tu voudrais le rappeler.', gift: 'lettre', clue: 2,
      ep: { ok: 'Célestin a rendu sa sacoche. Vide. Il paraît qu’elle pesait surtout par cette lettre-là.' } },

    /* ---------------------------------------------------------------- Hector */
    { id: 'hector1', who: 'hector', arc: 'or', n: [4, 6], w: 'offrir', b: 'coffre', f: 1.05,
      t: ['Dumas-Roy. Vous connaissez. Les filatures, le barrage, la statue.', 'Mon frère hérite. Je veux une heure pour vider le coffre avant lui. Je paie bien. J’ai toujours payé bien.'],
      a: 'Faites-moi une heure et le coffre est à vous. Ne me regardez pas comme ça. Tout le monde a un prix, je les connais, j’en ai fait la liste.',
      P: 'Le coffre est là, ouvert, sur ton établi. Il est lourd et il pèse. Ce n’est pas la même chose.', J: 'Il a vidé le coffre. Dedans il y avait surtout des listes.', F: 'Il a eu le temps d’ouvrir. Pas celui de prendre. Il t’en veut comme à un guichetier.', M: '« Je me plaindrai. » À qui ? Il cherche encore.', R: '« Vous refusez ? » Il recompte, comme si c’était une erreur d’addition. « Personne n’est sur la liste à zéro. »', gift: 'coffre', dark: 1 },
    { id: 'hector2', who: 'hector', arc: 'or', n: [8, 11], w: 'terminer', b: 'coffre', f: .95, if: F => F('hector1') !== undefined,
      t: ['C’est encore moi. Je n’ai rien à offrir, cette fois. J’ai cherché.'],
      t2: [F => F('hector1') === -1, ['Vous m’avez dit non. J’y ai pensé toute la semaine. On ne m’avait pas dit non depuis mon frère, quand on avait dix ans, pour une bille.', 'Je l’avais prise quand même.']],
      a: 'Je voudrais écrire à mon frère. Une lettre correcte. Pas de chiffres dedans.',
      P: 'Deux pages. Pas un chiffre, sauf « dix ans » et « une bille ». Il la relit en suivant du doigt.', J: 'La lettre est courte. Elle commence par « Paul », barré, puis « Mon petit Paul ».', F: 'Il a écrit « Paul ». Il l’a bien écrit.', M: '« Ça ne vient pas. J’ai toujours eu quelqu’un pour les lettres. »', R: '« C’est juste. » Il ne parle pas du prix, pour une fois.',
      ep: { ok: 'Paul Dumas-Roy a rendu le barrage à la rivière. Dans sa poche, on dit qu’il garde une bille.', no: 'La statue Dumas-Roy a été déplacée derrière la gare. Les pigeons l’ont suivie.' } },

    /* ---------------------------------------------------------------- Solange, Blanche, Victor */
    { id: 'solange1', who: 'solange', arc: 'soeurs', n: [2, 4], w: 'offrir', b: 'table', f: .95,
      t: ['Je suis l’aînée. De sept minutes. J’ai eu raison pendant sept minutes de plus qu’elle.', 'Avec ma sœur, on ne se parle plus depuis 1961. C’est elle qui a commencé. Je ne sais plus par quoi.'],
      a: 'Une heure tranquille, assise. Et si une autre comme moi vient ici, vous ne m’avez pas vue.',
      P: 'Elle a passé l’heure à regarder la chaise vide en face. À la fin elle l’a repoussée sous la table, soigneusement.', J: 'Elle a bu un thé imaginaire. Elle en avait servi deux.', F: '« C’est toujours pareil, à la fin il manque sept minutes. »', M: '« Ce n’est pas votre faute. C’est sûrement la sienne. »', R: '« Voilà. Tout à fait ce que Blanche aurait dit. »' },
    { id: 'blanche1', who: 'blanche', arc: 'soeurs', n: [5, 7], w: 'souvenir', b: 'miroirs', f: .95, if: F => F('solange1') !== undefined,
      t: ['On a dû vous dire du mal de moi. Une dame qui me ressemble, en plus pincée.', 'Je suis sûre qu’elle a dit que j’avais commencé. J’avais commencé quoi ?'],
      a: 'Aidez-moi à retrouver par quoi ça a commencé. Si c’est idiot, je veux le savoir.',
      P: '« Un chapeau ! C’était pour un chapeau ! » Silence. « Il était à elle. Oh, zut. »', J: '« Un chapeau, je crois. Et un homme, dessous. Un acteur. »', F: '« Quelque chose de rond. »', M: '« Rien. Vous voyez ? Il n’y avait rien. C’est encore pire. »', R: '« Au fond, vous protégez Solange. Tout le monde protège Solange. »', },
    { id: 'victor1', who: 'victor', arc: 'soeurs', n: [7, 9], w: 'avouer', b: 'scene', f: 1, if: F => F('blanche1') !== undefined,
      t: ['Victor Sand. Je suis mort quatre cents fois sur scène. La quatre cent unième, j’ai manqué d’inspiration.', 'J’ai été fiancé à deux sœurs. Le même hiver. Je confondais les prénoms, alors je disais « ma lumière ».'],
      a: 'Je voudrais une vraie réplique. Une. Ce serait : « Tout est ma faute ». Je n’ai jamais eu le rôle.',
      P: 'Il l’a dit sans la voix, sans la main, sans le profil. Il te laisse le masque. « J’étais bon ? » Il était bon.', J: 'Il l’a dit. Il a salué, par habitude. Puis il s’est redressé, gêné, et il l’a redit.', F: 'Il a dit : « Tout est un peu la faute de l’époque. »', M: 'Il a eu un trou. Quatre cents morts, et pas un trou jusque-là.', R: '« Vous me sauvez d’un four. » Il sort côté jardin. C’est un mur.', gift: 'masque' },
    { id: 'soeurs', who: 'solange', arc: 'soeurs', n: [10, 11], w: 'revoir', b: 'phare', f: 1, if: F => F('blanche1') >= 1 && F('solange1') >= 0,
      t: ['Il paraît que c’était un chapeau.', 'Soixante ans. Pour un chapeau. J’en ai porté d’autres, vous savez. Ils ne m’allaient pas.'],
      t2: [F => F('victor1') >= 2, ['Victor est passé. Il a dit que tout était sa faute. Nous avons été d’accord toutes les deux, en même temps. C’était la première fois depuis 1961.', 'Seulement je ne sais plus comment on s’assoit à côté d’elle.']],
      a: 'Une heure avec ma sœur. Mettez deux chaises. Rapprochées. Non. Oui.',
      P: 'Elles ont parlé en même temps pendant une heure. À la fin, plus moyen de savoir laquelle avait sept minutes d’avance.', J: 'Elles ont peu parlé. Blanche avait apporté le chapeau. Elles l’ont essayé chacune son tour.', F: '« Tu as vieilli. » « Toi aussi. » C’est tout. C’est énorme.', M: 'Elle s’est assise, elle a attendu, elle a laissé la chaise tirée.', R: '« On est têtues dans la famille. Je reviendrai par une autre porte. »',
      ep: { ok: 'Au cimetière, deux tombes voisines ont le même numéro. L’employé jure que ce n’est pas lui.', no: 'Dans un salon de la ville, deux chaises se tournent encore le dos.' } },

    /* ---------------------------------------------------------------- Rose */
    { id: 'rose1', who: 'rose', arc: 'jardin', n: [6, 8], w: 'terminer', b: 'jardin', f: .95,
      t: ['J’ai de la terre partout, je ne m’assois pas. J’ai un sac de bulbes au frais.', 'Des tulipes. Ça se plante avant les grands froids. On les met la tête en l’air et on n’en parle plus jusqu’en avril.'],
      a: 'Une heure pour les mettre en terre au square. Je ne les verrai pas. Ce n’est pas le sujet.',
      P: 'Tout le sac. Elle en a gardé un, qu’elle pose sur l’établi. « Celui-là est lent. Ne le bousculez pas. »', J: 'Quarante bulbes en rang. Un hors du rang. « Il en faut toujours un pour discuter. »', F: 'La moitié du sac. Les écureuils sauront faire quelque chose du reste.', M: 'La terre était trop dure. Elle lui a parlé un peu, avant de partir.', R: '« Alors plantez-les, vous. » Elle laisse le sac. Il est très léger.', gift: 'bulbe',
      ep: { ok: 'En avril, quarante et une tulipes au square. Le gardien a renoncé à comprendre.', no: 'En avril, tu as retrouvé un sac de bulbes derrière la porte. Il n’était pas trop tard pour un.' } },

    /* ---------------------------------------------------------------- La Fanfare */
    { id: 'fanfare1', who: 'fanfare', arc: 'bruit', n: [7, 10], w: 'offrir', b: 'kiosque', f: 1.1,
      t: ['Ils entrent tous les cinq. Le tuba reste coincé. On discute. On pousse. Le tuba entre.', '« Fanfare municipale. Il nous manque un morceau. On l’a répété trente ans, on ne l’a jamais joué, il y avait toujours un discours. »'],
      a: 'Une heure pour cinq. On a deux ressorts, ils ne sont pas d’accord. Nous non plus.',
      P: 'La ville entière a rêvé d’une fanfare. Au matin, les gens fredonnaient, chacun une note différente.', J: 'Ils ont joué. C’était faux. C’était faux ensemble, et ça, trente ans de répétitions ne l’avaient jamais donné.', F: 'Ils ont joué l’introduction. Le triangle a eu son solo.', M: 'Le tuba est tombé dans la pendule. On n’a pas pu faire mieux comme bruit.', R: '« Il y a un discours, c’est ça ? » Ils ont l’habitude. Le tuba reste coincé en sortant.',
      ep: { ok: 'Le conseil municipal a voté la suppression des discours. Personne ne se souvient de l’avoir proposé.' } },

    /* ---------------------------------------------------------------- gens de passage : une phrase, un service */
    { id: 'p_souliers', who: 'passant', arc: 'p', n: [1, 5], w: 'offrir', b: 'table', f: .8, t: ['On m’a enterré avec mes souliers du dimanche. Ils me serrent depuis onze ans.'], a: 'Une heure pour les enlever, et rester un moment les pieds dans l’herbe.', P: 'Il a laissé les souliers devant ta porte. Ils brillent.', J: 'L’herbe était gelée. Il a dit que c’était parfait.', F: 'Un seul soulier. « Le gauche. C’était le pire. »', M: 'Le lacet a cassé. On a ri, c’est déjà ça.', R: '« Onze ans, douze ans… » Il repart en boitant un peu, par politesse.' },
    { id: 'p_soupe', who: 'passant', arc: 'p', n: [1, 7], w: 'offrir', b: 'nid', f: .85, t: ['J’ai une recette de soupe dans la tête. Je ne l’ai donnée à personne, j’étais fâchée avec tout le monde.'], a: 'Une heure pour l’écrire. Le secret, c’est qu’il n’y a pas de secret. Il faut quand même le noter.', P: 'La recette est sur ton carnet. À la fin : « Inviter quelqu’un. »', J: 'Elle a tout noté. Sauf le sel. « Qu’ils cherchent. »', F: 'Il y a la liste des légumes. C’est presque un poème.', M: 'L’encre a gelé. Elle te l’a dite à l’oreille.', R: '« Je m’en doutais. J’ai pris l’habitude d’être fâchée. »' },
    { id: 'p_sieste', who: 'passant', arc: 'p', n: [4, 11], w: 'dormir', b: 'nid', f: .9, t: ['J’étais veilleur de nuit. Quand les gens disaient « bonne nuit », je répondais « bon courage ».'], a: 'Je voudrais m’entendre dire bonne nuit. Et que ce soit vrai.', P: '« Bonne nuit. » Il n’a pas entendu la fin. C’était le but.', J: '« Bonne nuit. » « Bon cour… » Il ronflait.', F: 'Il a dormi d’un œil. L’autre avait trop l’habitude.', M: 'Il a fait ta ronde avec toi. Les verrous tiennent.', R: '« Bon courage », dit-il. Et il le pense.' },
    { id: 'p_blague', who: 'passant', arc: 'p', n: [4, 10], w: 'avouer', b: 'table', f: .9, t: ['Je suis mort au milieu d’une blague. Mes amis attendent la chute depuis trois ans. Ils se voient encore tous les jeudis, exprès.'], a: 'Il me faut une seconde. Tout est dans le rythme.', P: 'On a entendu le rire jusqu’ici. Une table est tombée. Quelqu’un a dit : « Trois ans pour ça ! »', J: 'Un silence. Puis un seul rire, puis tous.', F: 'Il l’a dite trop vite. Ils ont ri de lui, c’est mieux que rien.', M: 'Il a oublié la chute. « Je la retrouverai. J’ai le temps. »', R: '« Dommage. Elle était nulle, mais dommage. »' },
    { id: 'p_tango', who: 'passant', arc: 'p', n: [5, 11], w: 'danser', b: 'toupie', f: .92, t: ['Professeur de tango. Quarante ans à compter pour les autres : un, deux, un, deux.'], a: 'Une heure sans compter. Surprenez-moi.', P: 'Elle a dansé comme on tombe dans un escalier et qu’on retombe debout.', J: 'Elle s’est surprise deux fois. La seconde, elle a crié.', F: '« Un, deux… zut. » L’habitude.', M: 'Elle a compté les rouages de ton établi. Tous. Tu en as un de moins que tu crois.', R: '« Un, deux », dit-elle en descendant les marches. Il y en a deux.' },
    { id: 'p_gare', who: 'passant', arc: 'p', n: [5, 11], w: 'revoir', b: 'quai', f: .92, t: ['J’étais chef de gare. J’ai dit au revoir à toute la ville. À moi, personne : j’avais le sifflet.'], a: 'Une heure sur le quai, de l’autre côté. Dans le train, si possible.', P: 'Tout le quai agitait des mouchoirs. Il est sûr d’avoir reconnu les voyageurs de 1974.', J: 'Il s’est assis côté fenêtre. Une vieille dame lui a dit au revoir. Elle s’était trompée de train. C’était très bien.', F: 'Il a eu le quai, pas le train. « Trois minutes de retard. Je note. »', M: 'Le signal est resté rouge. Il a respecté le signal.', R: 'Il siffle, un coup bref, se dit au revoir à lui-même et monte dans la neige.' },
    { id: 'p_cle', who: 'passant', arc: 'p', n: [6, 11], w: 'souvenir', b: 'coeur', f: .92, t: ['J’ai une clé dans la poche. Je ne sais plus ce qu’elle ouvre. J’ai essayé partout, même chez vous, pardon.'], a: 'Aidez-moi à me rappeler la porte.', P: '« Le cabanon ! La mer ! Je l’avais fermé pour l’hiver ! » Il a couru. Il est toujours temps d’aérer.', J: 'Une porte bleue. Il la voit. Il ne sait plus où, mais bleue.', F: '« Il y avait du sable dans la serrure. »', M: 'Il a accroché la clé à ton tableau, avec les autres. « Au cas où elle vous serve. »', R: 'Il repart en tâtant sa poche. Elle est toujours là.' },
    { id: 'p_mots', who: 'passant', arc: 'p', n: [3, 11], w: 'terminer', b: 'coeur', f: .92, t: ['Mots croisés du dimanche. Il me reste le sept vertical. « Se perd quand on le cherche », cinq lettres.'], a: 'Une heure bien calme. Je l’ai au bout de la langue.', P: '« Temps ! » Elle l’écrit à l’encre. Puis elle regarde ta vitrine et éclate de rire.', J: '« Temps. » Elle plie le journal. « C’était facile, une fois assise. »', F: 'Elle a le T et le S. Elle s’en contente.', M: '« Ne me dites rien ! » Tu n’allais rien dire.', R: '« Vous savez, vous. Ça se voit. Ne me dites rien. »' },

    /* ---------------------------------------------------------------- Camille */
    { id: 'camille', who: 'camille', arc: 0, n: [12, 12], w: 'offrir', b: 'camille', f: 1.1, last: 1,
      t: ['Bonsoir. Tu as laissé pousser la barbe de la pendule.', 'Je suis dehors depuis la première nuit. Je regardais. Je savais que si j’entrais, tu donnerais tout d’un coup.'],
      a: 'Je ne suis pas là pour prendre une heure. Je suis là pour que ce soit toi qui choisisses, pour une fois.' },
  ];
  // « ne le laissez pas compter » : le joueur n'a pas de genre impose, voir fix() plus bas
  for (const v of V) if (v.id === 'iris2') v.P = '« Voilà. Camille a dit : empêchez cette tête de mule de compter. Quand on compte, on ne regarde pas. » Elle te tend le carnet, et la page.';
  for (const v of V) if (v.id === 'filou1') v.R = 'Il ne t’en veut pas. Il ne sait pas faire. Il se couche dehors, devant ta porte, et la garde.';

  /* ------------------------------------------------------------------ garder du temps pour soi */
  const LIFE = [
    { t: 'Un café chez Odile', x: 'Odile, la boulangère, te trouve mauvaise mine et te le dit devant tout le monde. Tu restes boire un café. Il y a des gens, dans cette ville, avec des joues.', p: 'Chaque matin : 1 heure de plus.' },
    { t: 'Le réveil de Basile', x: 'Basile, douze ans, le neveu d’Odile, démonte ton réveil en te racontant un film. Il remet tout, sauf une vis. Le réveil marche mieux.', p: 'Chaque nuit, ton premier tour de clé est offert.' },
    { t: 'La canne à pêche', x: 'Tu retrouves ta canne à pêche derrière les cartons. La rivière, trois heures, rien. Pas une touche. C’était une très bonne pêche.', p: 'Chaque matin : encore 1 heure de plus.' },
    { t: 'La salle des fêtes', x: 'Odile ferme tôt et t’emmène danser. Tu marches sur trois pieds, dont un à toi. On te redemande pour la suivante.', p: 'Basile te rapporte chaque nuit les rouages prêtés au premier visiteur.' },
    { t: 'Le tiroir de Camille', x: 'Tu ouvres le tiroir que tu n’ouvrais pas. Des lunettes, un ticket de cinéma, une montre sans aiguilles. Tu gardes la montre. Le reste, tu le regardes, puis tu refermes. Ça ne fait pas le bruit que tu craignais.', p: 'Tu reçois la montre de Camille.', gear: 'montre' },
    { t: 'Dimanche', x: 'Une table, une soupe, trois assiettes. Basile imite le Comptable, qu’il n’a pourtant jamais vu. Quelqu’un rit très fort, et c’est toi.', p: 'Chaque matin : encore 1 heure de plus.' },
  ];
  /* ------------------------------------------------------------------ rencontres de jour, liees aux nuits */
  const DAY = [
    { id: 'd_lise', if: F => F('honorine1') >= 2, t: 'Livrer la robe à Lise', x: 'Lise t’ouvre. Elle passe la main dans l’ourlet, trouve quelque chose, se tourne vers la fenêtre. Elle te donne la boîte à couture de sa grand-mère. « Elle disait que tout peut resservir. »', gear: 2 },
    { id: 'd_quai', if: F => F('barnabe1') >= 1, t: 'Marcher jusqu’au quai', x: 'Au bout du quai, deux clous dans le bois, côte à côte. À l’un pend un vieux bonnet. Tu respires un moment. L’air est gratuit.', h: 4 },
    { id: 'd_paul', if: F => F('hector1') >= 1, t: 'Rendre visite à Paul', x: 'Paul Dumas-Roy regarde le coffre vide. « Il n’y avait que ça, hein ? Des listes. » Il te demande si son frère avait l’air content. Tu réponds la vérité. Il te sert à manger.', h: 4 },
    { id: 'd_cine', if: F => F('anatole1') >= 1, t: 'Aller au cinéma', x: 'Un film muet. Le piano joue tout seul une valse que tu connais. Au troisième rang, une dame très âgée, en vert, bat la mesure sur ton accoudoir.', h: 4 },
    { id: 'd_banc', if: F => F('emile1') >= 1, t: 'S’asseoir au square', x: 'Des enfants jouent à cache-cache. L’un d’eux compte contre un arbre, très lentement, en trichant. Tu ne dis rien. Tu fermes les yeux aussi.', h: 4 },
  ];

  /* ------------------------------------------------------------------ les nuits */
  const NIGHTS = {
    calme: ['Nuit calme', 'La neige tombe droit.'],
    gel: ['Nuit de gel', 'Le premier coup de chaque machine ne compte pas.'],
    pleine: ['Pleine lune', 'Sur chaque plateau, deux cases au clair de lune comptent double.'],
    chandelle: ['Panne de chandelle', 'Sur chaque plateau, deux cases dans l’ombre ne donnent rien. Elles entraînent quand même.'],
    orage: ['Nuit d’orage', 'Un coup sur trois est frappé par la foudre : il compte triple.'],
    pressee: ['Nuit pressée', 'Un tour de clé donne 3 coups au lieu de 2. Quatre tours au plus.'],
    envers: ['Nuit à l’envers', 'Le ressort tourne à gauche : Présent et Passé échangent leurs places.'],
    clemente: ['Nuit clémente', 'Les rouages prêtés te reviennent aussitôt.'],
    rois: ['La nuit des Rois', 'La dernière. On frappe une seule fois.'],
  };

  /* ------------------------------------------------------------------ Camille, trois voies */
  const FINAL = [
    { k: 'offrir', b: 'Offrir une heure, pour nous deux', x: 'Tu remontes la clé. L’heure vient de toi.' },
    { k: 'rendre', b: 'Laisser Camille remonter la clé', x: 'La machine tourne à l’envers du don : ses heures te reviennent.' },
    { k: 'partir', b: 'Dire au revoir, sans machine', x: 'Rien à construire. Seulement une porte à ouvrir.' },
  ];
  const FINAL_TXT = {
    offrir: ['Camille s’assoit sur l’établi, là où c’est interdit. Vous parlez de la fuite du toit, du voisin, de la confiture. Rien d’important. Tout l’est.', 'L’heure est courte. Camille en rit : « Tu vois, tu n’as pas tout donné. Il était temps. »'],
    rendre: ['Camille prend la clé. « Pousse-toi. Tu forces toujours vers la fin. » Et chaque tour te rend quelque chose : un matin, un appétit, une chanson idiote.', 'Camille remonte la clé comme on borde un lit. Ça suffit pour quelques matins. Ça suffit.'],
    partir: ['Tu ouvres la porte. Il ne neige plus. Camille remet ton col droit, dit « couvre-toi », et prend la rue qui descend. Tu regardes jusqu’au bout. Tu ne comptes pas.'],
  };
  const ENDINGS = {
    fermee: ['La boutique fermée', 'La clé a glissé. Tu t’es assis un instant sur le tabouret, et l’instant a duré jusqu’à midi. Odile a fait ouvrir la porte. Elle a posé une couverture, puis une soupe, puis une pancarte : « Fermé ».', 'Ce n’était pas de l’héroïsme. « C’était une erreur de calcul », écrit le Comptable, et l’encre a un peu bavé. Tu vas te reposer longtemps. Les morts attendront, ils savent faire.'],
    bureau: ['Le Bureau des heures', 'Tu as beaucoup refusé. Souvent avec raison. Le Comptable pose un contrat sur l’établi : un poste, une chaise, des tampons.', 'Tu demandes s’il y a une fenêtre. Il y en a une, depuis peu. Tu réponds que tu vas réfléchir. Et tu vas marcher, au soleil, avec toutes tes heures dans les poches et personne à qui les raconter. Pas encore.'],
    deux: ['L’heure à deux', 'Au matin, l’établi porte la trace de quelqu’un qui s’est assis là. Tu ne l’essuies pas.', 'Tu gardes l’atelier. Tu gardes aussi des heures, assez pour voir la neige fondre. Maintenant, quand on frappe, tu sais ce que vaut ce que tu donnes : tu en as reçu une.'],
    trop: ['L’heure de trop', 'L’heure était belle. En te levant, tu as dû te tenir à la table. Camille l’a vu. C’est la seule chose qui a gâché la soirée.', '« Je t’avais demandé de choisir, pas de te ruiner. » L’atelier dort. Toi aussi, beaucoup. Basile passe remonter les pendules, et te raconte des films. Il te reste de quoi écouter la fin.'],
    presque: ['Presque une heure', 'Il manquait quelque chose à la machine. Camille a dit que c’était très bien comme ça, qu’une heure entière aurait eu l’air d’un adieu.', 'Tu es sur le pas de la porte. Le jour se lève pour tout le monde, sans supplément. Tu as froid, puis faim. Ce sont de bonnes nouvelles.'],
    matin: ['Le matin', 'Il fait grand jour dans l’atelier. Tu n’avais jamais vu la poussière danser là-dedans, c’est assez joli.', 'Tu changes la pancarte : « Ouvert le jour ». Basile vient les mercredis. Odile garde une place à table. Tu répares des réveils pour des gens qui ont encore à se lever. Un tour de clé, et ça repart. Ça ne te coûte rien, sinon du temps, et tu en as.'],
    rendues: ['Les heures rendues', 'Te voilà avec des heures plein les mains, et personne ne t’a appris à t’en servir.', 'Tu en dépenses une à regarder par la fenêtre. Une autre à marcher. La troisième sent le pain chaud. Tu pousses la porte. « Ah », dit Odile. « Quand même. »'],
    releve: ['La relève', 'Tu n’as rien construit, cette nuit. C’est la plus belle chose que tu aies faite dans cette pièce.', 'Tu ranges la clé des nuits dans le tiroir, avec les lunettes. L’hiver prochain, on frappera. Quelqu’un ira ouvrir. Peut-être toi, peut-être Basile, quand il sera grand et qu’il aura bien compris la règle : on en garde toujours.'],
    treize: ['La treizième nuit', 'La nuit suivante, tu laisses la lampe allumée. Personne ne frappe : les douze nuits sont finies.', 'Tu attends quand même. Vers deux heures, on gratte à la porte. C’est la boulangère d’en face, bien vivante, qui a vu la lumière. « Vous ne dormez donc jamais ? » Tu ne sais pas quoi répondre. Elle a apporté du pain.'],
    cle: ['La clé rendue', '« Tu as lu ma lettre », dit Camille. Tu l’as lue. Elle disait : « Quand on frappera, ouvre. Mais ouvre aussi les volets. »', 'Camille remonte ta montre, celle qui n’avait pas d’aiguilles, et te la rend. Elle ne donne pas l’heure. Elle bat, c’est tout. Le matin entre dans l’atelier. En bas, Basile siffle deux notes, un chien qu’on ne voit pas aboie, et la table est mise. Tu descends. Tu as le temps.'],
  };
  ENDINGS.fermee[1] = 'La clé a glissé. Tu as fermé les yeux un instant sur le tabouret, et l’instant a duré jusqu’à midi. Odile a fait ouvrir la porte. Elle a posé une couverture, puis une soupe, puis une pancarte : « Fermé ».';
  return { WHO, B, V, LIFE, DAY, NIGHTS, FINAL, FINAL_TXT, ENDINGS };
})();
if (typeof module !== 'undefined') module.exports = STORY;
