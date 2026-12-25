'use strict';
/* Archipel Intérieur - une année de Maud Kerleau. Tout le texte et toutes les situations sont ici, en données.
   fx : effets sur l'intensité (0 Colère, 1 Tristesse, 2 Peur, 3 Joie, 4 Courage, 5 Franchise, 6 Audace, 7 Nostalgie, 8 Curiosité, 9 Tendresse).
   Réactions d'une scène : need = intensité minimale, low = intensité maximale, hot = imposée quand l'île est au bord de déborder.
   rel : L Lucie, K Karim, M métier, E Émile. */
const Story = (() => {
  const EMO = [
    { n: 'Colère', a: 'la Colère', c: '#e8552d', lieu: 'La forge', r: 'Chauffe tout ce qu’elle touche, et monte seule de 1 par semaine. Brûlante, elle brûle ses liens.', don: '+1 geste par semaine', trop: 'Éruption : ses liens brûlent, les voisines perdent leurs pousses.' },
    { n: 'Tristesse', a: 'la Tristesse', c: '#3f7fb5', lieu: 'Le bassin', r: 'Fait pousser ce qu’elle arrose. Refroidit la Colère.', don: 'Fait grandir les îles', trop: 'Inondation : les îles en dessous perdent 3.' },
    { n: 'Peur', a: 'la Peur', c: '#6c5aa8', lieu: 'Le phare', r: 'Retient ce qui dépasse 5. Monte de 1 quand la vie frappe.', don: 'Voit venir les événements', trop: 'Brouillard : plus rien ne circule pendant une semaine.' },
    { n: 'Joie', a: 'la Joie', c: '#f2b01e', lieu: 'Le manège', r: 'Relève ce qui est sous 5, fait fuir la Peur, fait pousser la Tristesse. S’use de 1 par semaine.', don: '+1 souffle par semaine', trop: 'Éblouissement : la Peur perd 3, la Joie retombe à 2.' },
    { n: 'Courage', a: 'le Courage', c: '#c23a5a', lieu: 'La proue', r: 'L’île qu’il touche ne reçoit que la moitié des coups de la vie. Ses liens ne brûlent pas.', don: 'Permet d’oser', mix: 'Colère + Peur' },
    { n: 'Franchise', a: 'la Franchise', c: '#2f9e9a', lieu: 'Le geyser', r: 'Si l’île qu’elle touche va déborder, elle la soulage de 3.', don: 'Permet de dire', mix: 'Colère + Tristesse' },
    { n: 'Audace', a: 'l’Audace', c: '#f07a3c', lieu: 'La rampe', r: 'Ajoute 1 à tout ce qu’elle touche, même à ce qui n’en a pas besoin.', don: '+1 geste par semaine', mix: 'Colère + Joie' },
    { n: 'Nostalgie', a: 'la Nostalgie', c: '#b58553', lieu: 'Le grenier', r: 'L’île qu’elle touche ne descend jamais sous 3. Fait pousser la Tristesse.', don: 'Garde la trace', mix: 'Tristesse + Joie' },
    { n: 'Curiosité', a: 'la Curiosité', c: '#5aa845', lieu: 'Le ballon', r: 'Fait pousser ce qu’elle touche. Dissipe un nuage par semaine.', don: 'Voit une semaine plus loin', mix: 'Peur + Joie' },
    { n: 'Tendresse', a: 'la Tendresse', c: '#e58aa0', lieu: 'Le nid', r: 'Ramène vers 5 ce qu’elle touche. Fait pousser la Tristesse.', don: 'Permet d’être là', mix: 'Tristesse + Peur' },
    { n: 'L’Ennui', a: 'l’Ennui', c: '#8a8f98', lieu: 'Île errante', r: 'Ses voisines perdent 1 par semaine. Relie-lui la Joie, l’Audace ou la Curiosité pour qu’il reparte.' },
    { n: 'La Jalousie', a: 'la Jalousie', c: '#7d9a2c', lieu: 'Île errante', r: 'Prend 1 à la Joie et le donne à la Colère. Relie-lui la Tristesse, la Franchise ou la Tendresse.' },
    { n: 'Le Fou rire', a: 'le Fou rire', c: '#f59bc0', lieu: 'Île errante', r: 'Tous les liens portent 1 de plus. Relié à la Joie, il lui donne 2.' }];

  const RULES = {
    vent: { n: 'Grand vent', t: 'Les vents portent 2 au lieu de 1.' },
    brume: { n: 'Brume', t: 'Chaque semaine, un nuage recouvre une place vide.' },
    gel: { n: 'Gel', t: 'Les cascades portent 1 et ne vident plus leur île.' },
    crue: { n: 'Crue', t: 'Les cascades portent 3.' },
    sec: { n: 'Sécheresse', t: 'La Tristesse perd 1 par semaine. La Colère brûle ses liens 2 points plus tôt.' }
  };

  const CH = [
    { n: 'Les cartons', d: 'Septembre – octobre', rule: 'vent', len: 8, sky: 0, art: 'cartons',
      intro: ['Maud Kerleau a trente-quatre ans. Elle est menuisière.', 'Elle quitte Varzelles et la maison de son grand-père pour un poste en ville, chez Odile Ferrand. Dans la camionnette : quatorze cartons, un établi démonté, une bouilloire.', 'Ce qu’elle ressent, elle ne le dit à personne. Ici, tu peux le voir.'],
      goal: { n: 'Faire de la place', t: 'Fais grandir deux îles.', f: S => S.isl.filter(q => q && q.s > 1).length, m: 2 },
      win: 'Les cartons sont ouverts. Il en reste un, marqué « divers », qu’elle garde fermé.', lose: 'Six cartons sont encore fermés contre le mur. Elle a fini par poser une lampe dessus.',
      put: [[3, 6, 6], [1, 4, 5]], keep: 6, add: { 1: 0, 3: 2 },
      wx: { 0: { t: 'Dernier carton', x: 'La camionnette repart. La rue est très calme.', fx: { 1: 1 }, sure: 1 }, 1: { t: 'Coincé dans l’escalier', x: 'Le canapé ne passe pas. Le voisin du dessous crie plus fort que le canapé.', fx: { 3: -1 }, sure: 1, isle: 'La Colère vient d’apparaître.' }, 3: { t: 'Bruits de nuit', x: 'Trois heures du matin. Quelqu’un marche sur le palier, puis plus rien.', fx: {}, sure: 1, isle: 'La Peur vient d’apparaître.' } },
      pool: [['Un marché sous la pluie', 'Elle achète trop de poires. Le vendeur en ajoute deux.', { 3: 3 }], ['La fuite', 'L’évier fuit sur le seul carton de livres.', { 0: 3 }], ['Une odeur de cire', 'Dans un carton, le tablier d’Émile. Il sent encore l’atelier.', { 1: 3 }], ['Le bus 14', 'Elle se trompe de sens et découvre la rivière.', { 3: 2, 2: 1 }], ['Le facteur', 'Le courrier de Varzelles arrive encore au nom d’Émile.', { 1: 2 }], ['Amende', 'Trente-cinq euros pour la camionnette. Elle est garée devant chez elle.', { 0: 2 }]],
      sc: {
        2: { t: 'Chez Odile Ferrand', art: 'atelier', x: 'Premier jour. On lui donne l’établi à côté des toilettes. À midi, Odile pose un tiroir devant elle : « De travers. Refais-le. » Le tiroir est droit.', o: [
          { hot: 0, b: 'Elle repousse le tiroir', r: 'Le tiroir tombe. Il est toujours droit, mais fendu. Odile dit seulement : « Celui-là, tu le paieras. »', fx: { 0: -3, 1: 1 }, rel: { M: -1 } },
          { need: { 0: 3 }, b: 'Prendre l’équerre', r: 'Maud pose l’équerre dans l’angle, sans un mot. Odile regarde longtemps. « Bon. C’est l’établi qui penche. »', fx: { 0: -1, 3: 1 }, rel: { M: 2 }, fl: 'equerre' },
          { need: { 3: 4 }, b: 'Rire de l’établi', r: '« Au moins, je saurai qui se lave les mains. » Un apprenti s’étouffe avec son café. Odile sourit presque.', fx: { 3: 1 }, rel: { M: 1 } },
          { b: 'Refaire le tiroir', r: 'Elle le refait à l’identique. Odile le trouve bien mieux. Maud ne dit rien, et rentre à pied.', fx: { 0: 2 }, rel: { M: 1 } }] },
        5: { t: 'Dimanche, dix-huit heures', art: 'telephone', x: 'Émile appelle. Il a quatre-vingt-six ans et déteste le téléphone. « Alors, la ville ? » Derrière lui, on entend Lucie faire la vaisselle.', o: [
          { need: { 1: 3 }, b: 'Dire que la maison manque', r: 'Un silence. « Elle grince moins, sans toi », dit-il. Puis il lui explique, pendant vingt minutes, comment aiguiser un ciseau qu’elle sait aiguiser depuis vingt ans.', fx: { 1: 1, 3: 2 }, rel: { E: 2 } },
          { need: { 3: 3 }, b: 'Décrire la fenêtre', r: 'Elle raconte les toits, le linge, une fille qui répète la même phrase au violon. Émile veut savoir de quel bois sont les fenêtres.', fx: { 3: 1 }, rel: { E: 1 } },
          { b: 'Dire que tout va bien', r: '« Tant mieux », dit Émile. Aucun des deux ne raccroche tout de suite.', fx: { 1: 1 }, rel: {} }] },
        7: { t: 'Première soirée', art: 'palier', x: 'Tout est à peu près rangé. Elle a fait trop de soupe. Il y a deux portes sur le palier, et de la lumière sous celle d’en face.', o: [
          { low: { 2: 5 }, need: { 3: 3 }, b: 'Frapper en face', r: 'Un homme ouvre, en blouse d’hôpital, une chaussure à la main. « Je pars travailler. » Il goûte quand même. « Karim », dit-il, la bouche pleine.', fx: { 3: 2 }, rel: { K: 2 }, fl: 'soupe' },
          { need: { 2: 3 }, b: 'Écouter à la porte', r: 'Une clé, un miaulement, des pas qui descendent. Il part travailler la nuit : c’était lui, les bruits. Elle dort mieux.', fx: { 2: -2 }, rel: { K: 1 } },
          { b: 'Congeler la soupe', r: 'Six pots, datés au crayon de menuisier.', fx: { 1: 1 } }] } } },

    { n: 'Le palier', d: 'Novembre – décembre', rule: 'brume', len: 10, sky: 1, art: 'palier',
      intro: ['Novembre. Il fait nuit quand elle part, nuit quand elle rentre.', 'En face vit Karim, infirmier de nuit, avec un chat nommé Boulon. Le chat ne respecte pas les portes.'],
      goal: { n: 'Quelque chose de nouveau', t: 'Aie deux émotions mêlées. Il en naît une quand deux îles vives restent reliées trois semaines.', f: S => S.isl.filter(q => q && q.k > 3 && q.k < 10).length, m: 2 },
      win: 'Il y a maintenant une clé de plus à son trousseau. Elle ouvre chez Karim.', lose: 'Ils se disent bonsoir. C’est déjà plus que dans le reste de l’immeuble.',
      keep: 4, wander: [5, 10],
      wx: { 0: { t: 'Un chat dans l’évier', x: 'Boulon dort dans l’évier de Maud. Personne ne sait comment il est entré.', fx: { 3: 2, 2: 1 }, sure: 1 } },
      pool: [['Échéance', 'Le loyer passe avant la paie. Il reste onze euros.', { 2: 4 }], ['Bois mouillé', 'La livraison a pris la pluie. Toute l’équipe attend, les bras croisés.', { 0: 3 }], ['Vin chaud', 'Les apprentis l’emmènent au marché de Noël. Elle rentre avec un bonnet qui n’est pas à elle.', { 3: 3 }], ['Une photo de Tom', 'Lucie envoie son fils, sept ans, sans dents de devant. Sans message.', { 1: 3, 3: 1 }], ['Panne de chauffage', 'Neuf degrés dans la chambre. Le syndic « prend note ».', { 0: 3, 3: -1 }], ['Le miroir du couloir', 'Elle se surprend à dire bonsoir toute seule.', { 1: 3 }], ['Sirène', 'Une ambulance s’arrête en bas. Elle repart lentement.', { 2: 3 }]],
      sc: {
        2: { t: 'Trois heures dix', art: 'palier', x: 'On frappe. Karim est là, trempé. Un tuyau a lâché chez lui, l’eau court déjà sous sa porte. Il dit : « Tu as des outils, toi. »', o: [
          { hot: 2, b: 'Elle n’ouvre pas', r: 'Elle reste derrière la porte, la main sur le verrou. Le lendemain, il y a des serviettes à sécher dans toute la cage d’escalier.', fx: { 2: -2, 1: 1 }, rel: { K: -1 } },
          { need: { 0: 3 }, b: 'Prendre la grosse clé', r: 'Le robinet général est grippé depuis trente ans. Pas après elle. À quatre heures, ils boivent du thé, assis sur des bassines.', fx: { 0: -2, 3: 2 }, rel: { K: 2 } },
          { need: { 2: 3 }, b: 'Couper d’abord le courant', r: 'Elle pense à la prise au ras du sol avant de penser à l’eau. Karim regarde la prise. « Ah oui », dit-il, un peu pâle.', fx: { 2: 1 }, rel: { K: 2 } },
          { b: 'Prêter la caisse', r: 'Il la rapporte au matin, chaque outil à la mauvaise place.', rel: { K: 1 } }] },
        6: { t: 'Le thé de sept heures', art: 'telephone', x: 'Karim rentre quand elle part. Ce matin il ne parle pas. Il a perdu quelqu’un cette nuit, un monsieur qui aimait les mots croisés. Il tourne sa tasse.', o: [
          { need: { 9: 3 }, b: 'Rester', r: 'Elle appelle l’atelier : elle sera en retard. Elle ne dit rien de spécial. Il finit par dormir sur le canapé, le chat sur les pieds.', fx: { 9: 1 }, rel: { K: 3 }, fl: 'reste' },
          { need: { 1: 4 }, b: 'Demander son nom', r: '« Monsieur Aubin. » Karim raconte. Sept lettres, « qui ne ferme pas ». Il n’avait pas trouvé. Maud non plus.', fx: { 1: 1 }, rel: { K: 2 } },
          { need: { 3: 4 }, b: 'Parler d’autre chose', r: 'Elle lui montre une vidéo de Boulon coincé dans une manche. Il rit, puis s’excuse d’avoir ri. Elle dit qu’il n’y a pas de quoi.', fx: { 3: -1 }, rel: { K: 1 } },
          { b: 'Regarder l’heure', r: 'Elle dit : « Courage. » Dans l’escalier, elle trouve le mot un peu court.', fx: { 1: 1 } }] },
        9: { t: 'Le vingt-quatre', art: 'maison', x: 'Lucie, au téléphone : « Tu viens, au moins ? » Il y a un train à midi. Karim travaille cette nuit-là et le chat sera seul.', o: [
          { need: { 7: 3 }, b: 'Venir avec la soupe d’Émile', r: 'Elle a refait sa recette. « Trop de poireau », dit Émile, et il se ressert deux fois. Lucie photographie l’assiette vide.', fx: { 7: 1, 3: 1 }, rel: { E: 2, L: 1 } },
          { need: { 1: 3 }, b: 'Prendre le train', r: 'Émile a mis sa cravate. Il s’endort avant le dessert. Lucie et Maud débarrassent sans bruit, comme quand elles étaient petites.', fx: { 1: 1 }, rel: { E: 2, L: 1 } },
          { need: { 6: 3 }, b: 'Venir avec le chat', r: 'Boulon grimpe dans le sapin d’Émile. Le sapin tombe. Tom dira longtemps que c’était le meilleur Noël du monde.', fx: { 3: 2 }, rel: { E: 1, L: 2, K: 1 }, fl: 'sapin' },
          { b: 'Rester en ville', r: 'Elle dit qu’elle a du travail. À minuit, Karim passe entre deux chambres, avec deux clémentines.', fx: { 1: 2 }, rel: { K: 1, L: -1 } }] } } },

    { n: 'La maison d’Émile', d: 'Janvier – février', rule: 'gel', len: 10, sky: 2, art: 'maison',
      intro: ['Janvier. Émile est tombé sur le verglas, devant le bûcher. Rien de cassé, dit Lucie. Rien de cassé cette fois.', 'Lucie habite à dix minutes de chez lui. Maud, à trois heures. Elles ne comptent pas les kilomètres de la même façon.'],
      goal: { n: 'Traverser l’hiver', t: 'Trois débordements au plus, et aucune émotion éteinte à la fin.', f: S => S.cnt.over <= 3 && [0, 1, 2, 3].every(k => Sim.at(S, k) < 0 || Sim.lvl(S, k) > 0) ? 1 : 0, m: 1, live: S => 'Débordements : ' + S.cnt.over + ' / 3' },
      win: 'La rivière dégèle. Le téléphone aussi, un peu.', lose: 'L’hiver a laissé des traces. Dans le mur, une fissure de l’épaisseur d’un ongle.',
      keep: 4, wander: [3, 11],
      wx: { 0: { t: 'Verglas', x: 'Lucie appelle à six heures du matin. Émile est tombé.', fx: { 2: 3, 1: 1 }, sure: 1 } },
      pool: [['« Toi, tu es partie »', 'Lucie le dit doucement. C’est pire.', { 0: 4 }], ['Deux trains supprimés', 'Quatre heures sur un quai, avec un sandwich gelé.', { 0: 3, 3: -1 }], ['La main d’Émile', 'Il n’arrive plus à tenir un crayon le matin. L’après-midi, si.', { 1: 3 }], ['Neige sur l’atelier', 'Odile renvoie tout le monde. Bataille de boules de neige sur le parking.', { 3: 4 }], ['Un appel manqué', 'C’est Lucie. À deux heures du matin. Elle ne rappelle pas.', { 2: 4 }], ['Les devis', 'La maison de retraite coûte deux salaires. Lucie a tout mis dans un tableau.', { 2: 3, 0: 1 }], ['Un compliment', 'Odile passe la main sur un assemblage de Maud. « Hm », dit-elle. C’est énorme.', { 3: 3 }]],
      sc: {
        2: { t: 'Le tableau de Lucie', art: 'telephone', x: 'Vendre la maison d’Émile paierait six ans de résidence. Lucie a fait les comptes trois fois. « Dis quelque chose, Maud. »', o: [
          { hot: 0, b: 'Elle crie', r: '« Tu vends mon enfance pour un tableau ! » Lucie raccroche. Tom, derrière, demandait qui c’était.', fx: { 0: -4, 1: 2 }, rel: { L: -2 }, fl: 'cri' },
          { need: { 5: 3 }, b: 'Dire ce qui fait mal', r: '« Je suis en colère, et ce n’est pas contre toi. C’est d’être loin. » Long silence. « Moi, c’est d’être près », dit Lucie.', fx: { 5: 1, 0: -1 }, rel: { L: 3 }, fl: 'vrai' },
          { need: { 2: 4 }, b: 'Demander ce qui lui fait peur', r: 'Lucie parle du bûcher, de la nuit, du téléphone qu’elle garde sous l’oreiller. Maud ne savait pas, pour l’oreiller.', fx: { 2: 1 }, rel: { L: 2 } },
          { b: 'Dire « je réfléchis »', r: '« Tu réfléchis », répète Lucie. Elle envoie le tableau par courriel, sans objet.', fx: { 0: 1 }, rel: { L: -1 } }] },
        6: { t: 'Personne n’appelle', art: 'chaise', x: 'Dix-huit jours sans nouvelles de Lucie. Le téléphone est posé sur l’établi, écran vers le haut.', o: [
          { need: { 4: 3 }, b: 'Prendre le train sans prévenir', r: 'Elle arrive à la nuit. Lucie ouvre, en pyjama, un torchon sur l’épaule. « Tu as mangé ? » C’est tout. C’est beaucoup.', fx: { 4: 1, 3: 2 }, rel: { L: 3 } },
          { need: { 9: 3 }, b: 'Envoyer un paquet pour Tom', r: 'Une boîte à trésors, queues d’aronde, sans une vis. Une photo arrive le soir : Tom dort avec.', fx: { 9: 1 }, rel: { L: 2 } },
          { need: { 1: 4 }, b: 'Écrire une vraie lettre', r: 'Quatre pages. Elle en jette trois. La dernière dit : « Tu fais tout là-bas et je ne t’ai jamais dit merci. »', fx: { 1: -1 }, rel: { L: 2 } },
          { b: 'Retourner le téléphone', r: 'Elle le pose écran vers le bas et ponce jusqu’à vingt heures.', fx: { 0: 2 }, rel: { L: -1 } }] },
        9: { t: 'La leçon du limon', art: 'atelier', x: 'Février, un samedi. Émile a sorti ses gabarits. Il veut lui montrer comment tracer un escalier tournant. Il s’arrête souvent pour respirer.', o: [
          { need: { 8: 3 }, b: 'Poser toutes les questions', r: 'Pourquoi ce trait, et pas celui-là ? Il s’anime, se lève, dessine sur la table elle-même. Lucie ne dira rien pour la table.', fx: { 8: 1, 3: 2 }, rel: { E: 2, M: 2 }, fl: 'limon' },
          { need: { 3: 3 }, b: 'Tracer avec lui', r: 'Quatre mains sur un carton. « Un escalier, dit-il, c’est quelqu’un qui te laisse passer. » Il rit de sa phrase.', fx: { 3: 2 }, rel: { E: 2, M: 1 }, fl: 'limon' },
          { need: { 2: 3 }, b: 'Regarder ses mains', r: 'Elle n’écoute pas tout. Elle regarde ses mains. Elle fait bien.', fx: { 1: 2 }, rel: { E: 2 }, fl: 'mains' },
          { b: 'Dire « on finira plus tard »', r: 'Il range les gabarits, un par un, dans l’ordre. « Plus tard », dit-il.', fx: { 1: 1 }, fl: 'tard' }] } } },

    { n: 'Mars', d: 'Mars – mai', rule: 'crue', len: 10, sky: 3, art: 'chaise', grief: 7,
      intro: ['Émile est mort un mardi, dans son lit, au petit matin. La radio était allumée.', 'La Tristesse va monter, et elle ne redescendra pas de sitôt. Il ne s’agit pas de la vider. Il s’agit d’agrandir son île.'],
      goal: { n: 'Porter', t: 'Finis avec une Tristesse à 7 ou plus, sur une île qui a grandi.', f: S => { const q = Sim.get(S, 1); return q && q.i >= 7 && q.s > 1 ? 1 : 0; }, m: 1, live: S => { const q = Sim.get(S, 1); return q ? 'Tristesse ' + q.i + ' / 7, ' + (q.s > 1 ? 'île agrandie' : 'île encore petite') : ''; } },
      win: 'Elle peut dire « Émile disait » sans que sa voix change. Presque.', lose: 'Il y a des jours où elle prend le téléphone, le dimanche à dix-huit heures. Puis elle le repose.',
      keep: 4, wander: [3, 12],
      wx: { 0: { t: 'Mardi', x: 'Lucie appelle. Elle dit seulement : « Maud. »', fx: { 1: 5, 3: -2 }, sure: 1 }, 3: { t: 'Au repas d’après', x: 'Le cousin Gérard s’assoit sur la chaise réparée par Émile. Elle cède. Toute la table explose de rire, et s’en veut, et recommence.', fx: { 3: 2 }, sure: 1 } },
      pool: [['Sa voix sur le répondeur', '« C’est Émile. Bon. Rien d’urgent. » Onze secondes.', { 1: 4 }], ['Les papiers', 'Quarante-deux enveloppes. Il faut prouver qu’il est mort, plusieurs fois.', { 0: 4 }], ['Quelqu’un au marché', 'De dos, même casquette. Elle marche derrière lui jusqu’à la boulangerie.', { 1: 3, 2: 1 }], ['Trois heures du matin', 'Et si Lucie tombait, elle aussi ? Et Karim ? Et elle ?', { 2: 4 }], ['Le lilas', 'Il a fleuri devant l’atelier d’Émile. Personne ne l’a prévenu.', { 1: 2, 3: 3 }], ['« Il a bien vécu »', 'C’est la neuvième personne qui le dit.', { 0: 4 }], ['Un plat devant la porte', 'Gratin de Karim. Un mot : « Ça se congèle. »', { 3: 3 }]],
      sc: {
        1: { t: 'La salle communale', art: 'maison', x: 'Il y a plus de monde que de chaises. Lucie a préparé un texte et n’arrive pas à l’ouvrir. Elle regarde Maud.', o: [
          { hot: 1, b: 'Elle ne peut pas parler', r: 'Rien ne vient. Lucie lui prend la main et personne ne parle, longtemps. Le facteur dira que c’était le plus bel éloge.', fx: { 1: -2 }, rel: { L: 2 }, fl: 'silence' },
          { need: { 4: 3 }, b: 'Lire à sa place', r: 'Elle lit. À « il réparait même ce qui n’était pas cassé », sa voix tient. Lucie, non.', fx: { 4: 1 }, rel: { L: 2 } },
          { need: { 7: 3 }, b: 'Raconter le tabouret', r: 'Le premier tabouret de Maud avait trois pieds de trois longueurs. Il s’est assis dessus pendant vingt ans. La salle rit, les yeux rouges.', fx: { 7: 1, 3: 1 }, rel: { L: 2, E: 1 } },
          { b: 'Mettre la radio', r: 'Elle allume son poste, sur la station qu’il écoutait. C’est la météo marine. Tout le monde écoute jusqu’au bout.', fx: { 1: 1 }, rel: { L: 1 } }] },
        5: { t: 'Vider l’atelier', art: 'atelier', x: 'Lucie tient les sacs. Maud tient les outils. Il y a trois tas : garder, donner, jeter. Le tas « garder » touche le plafond.', o: [
          { hot: 0, b: 'Elle renverse le tas', r: '« Alors on garde tout ou on brûle tout ! » Lucie s’assoit par terre. Elles trient jusqu’à la nuit sans se parler, mais elles trient.', fx: { 0: -4 }, rel: { L: -1 } },
          { need: { 9: 3 }, b: 'Laisser Lucie choisir d’abord', r: 'Lucie prend le mètre pliant. Il manque un segment, elle sait lequel et pourquoi. Elle ne l’avait jamais raconté.', fx: { 9: 1, 1: -1 }, rel: { L: 3 } },
          { need: { 5: 3 }, b: 'Dire qu’on ne veut pas jeter', r: '« Moi non plus », dit Lucie. Elles referment la porte et vont manger une crêpe.', fx: { 5: 1 }, rel: { L: 2 } },
          { need: { 1: 6 }, b: 'S’asseoir au milieu', r: 'Elle s’assoit sur le tabouret à trois pieds. Lucie s’assoit contre elle. Les tas attendront dimanche.', fx: { 1: 1 }, rel: { L: 2 } },
          { b: 'Trier vite', r: 'En deux heures, c’est fait. Dans la camionnette, elle se rend compte qu’elle a jeté les gabarits.', fx: { 1: 2 }, fl: 'gabarits' }] },
        9: { t: 'Ce qu’on fait de la maison', art: 'maison', x: 'Le notaire veut une réponse. Lucie a posé les clés sur la table, entre elles deux.', o: [
          { need: { 5: 3 }, b: 'Dire : « Et si on la partageait ? »', r: 'Lucie en bas, l’atelier pour Maud, un week-end sur deux. Lucie compte sur ses doigts. « Il faudra refaire le toit. » C’est un oui.', fx: { 3: 2 }, rel: { L: 2 }, fl: 'partage' },
          { need: { 4: 3 }, b: 'Garder l’atelier, vendre le reste', r: 'Elle signe un emprunt, quinze ans. Elle lit chaque ligne. Sa main ne tremble que sur la dernière.', fx: { 2: 2 }, rel: { M: 2 }, fl: 'atelier' },
          { need: { 9: 3 }, b: 'La laisser à Lucie', r: '« Tu y es déjà tous les jours. » Lucie pleure, dit merci, pleure encore. Tom choisit sa chambre.', fx: { 1: 1 }, rel: { L: 3 }, fl: 'lucie' },
          { b: 'Vendre', r: 'Un couple avec un bébé et un chien. Ils adorent l’atelier. Ils vont en faire une salle de jeux.', fx: { 1: 2, 2: -1 }, fl: 'vendue' }] } } },

    { n: 'L’escalier', d: 'Juin – août', rule: 'sec', len: 10, sky: 4, art: 'escalier',
      intro: ['Juin. La médiathèque du quartier veut un escalier. Odile a posé les plans sur l’établi de Maud, et elle est partie déjeuner.', 'Vingt-deux marches, un quart tournant, aucune colonne. Émile aurait dit : « Commence par le bas. »'],
      goal: { n: 'Un escalier', t: 'À la fin, relie le bas du ciel au sommet : une chaîne d’îles sur les cinq rangées.', f: S => Sim.stairs(S), m: 5 },
      win: 'La dernière marche est posée à dix-sept heures quarante. Elle monte, redescend, remonte.', lose: 'L’escalier est livré avec trois semaines de retard. Il tient. La quatrième marche grince, et elle sait pourquoi.',
      keep: 4, wander: [4, 11],
      wx: { 0: { t: 'Les plans', x: 'Vingt-deux marches. Elle les compte dans le bus, puis dans son lit.', fx: { 2: 3, 3: 1 }, sure: 1 } },
      pool: [['Canicule', 'Trente-huit degrés à l’atelier. Le chêne travaille, les gens aussi.', { 0: 4 }], ['L’apprentie', 'Inès, seize ans, demande comment on tient un rabot. Maud se cherche une voix, et trouve celle d’Émile.', { 3: 3, 1: 2 }], ['Erreur de deux millimètres', 'Sur vingt-deux marches, cela fait quatre centimètres quatre.', { 2: 4 }], ['Le client passe', 'Il trouve ça « très bois ».', { 0: 4 }], ['Baignade', 'La rivière, à vingt heures, avec toute l’équipe. Odile nage très bien.', { 3: 4 }], ['Fête des grands-pères', 'La publicité arrive quand même.', { 1: 5 }], ['Insomnie', 'Elle monte et descend l’escalier de l’immeuble, un mètre à la main.', { 2: 3, 0: 1 }]],
      sc: {
        2: { t: 'La quatrième marche', art: 'escalier', x: 'Un trait mal reporté. Il faut refaire le limon : douze jours de travail. Odile demande qui a tracé. C’est Inès, l’apprentie. Elle fixe ses chaussures.', o: [
          { hot: 0, b: 'Elle jette le crayon', r: '« On ne trace pas quand on ne sait pas ! » Inès sort. Le soir, Maud retrouve le crayon et reste assise à côté.', fx: { 0: -4, 1: 2 }, rel: { M: -1 } },
          { need: { 4: 3 }, b: 'Dire : « C’est moi »', r: 'Odile sait très bien que non. « Alors tu recommences avec elle », dit-elle. Inès n’oubliera jamais ça.', fx: { 4: 1 }, rel: { M: 2 }, fl: 'ines' },
          { need: { 1: 4 }, b: 'Raconter le tabouret', r: 'Trois pieds, trois longueurs. Inès rit, puis reprend l’équerre. Le deuxième trait est le bon.', fx: { 1: -1, 3: 1 }, rel: { M: 2 }, fl: 'ines' },
          { need: { 2: 4 }, b: 'Tout revérifier', r: 'Elle trouve une deuxième erreur. La sienne, celle-là. Elles les corrigent toutes les deux.', fx: { 2: -1 }, rel: { M: 2 } },
          { b: 'Refaire seule, la nuit', r: 'Douze jours en neuf. Personne ne lui a demandé. Personne ne la remercie vraiment.', fx: { 0: 2, 3: -1 }, rel: { M: 1 } }] },
        6: { t: 'Karim change d’équipe', art: 'palier', x: 'À partir de septembre, il travaillera de jour. Il le dit en regardant le chat. « On va se croiser le soir, du coup. »', o: [
          { need: { 6: 3 }, b: 'Proposer de percer le mur', r: 'Il croit à une blague. Elle sort le détecteur de montants. Le mur n’est pas porteur. Il cesse de croire à une blague.', fx: { 3: 2 }, rel: { K: 3 }, fl: 'mur' },
          { need: { 9: 3 }, b: 'Mettre deux assiettes', r: 'Elle met deux assiettes, comme si c’était déjà le cas. Il pose la sienne à gauche. Il restera à gauche.', fx: { 9: 1, 3: 1 }, rel: { K: 3 }, fl: 'assiettes' },
          { need: { 5: 3 }, b: 'Dire ce que c’est', r: '« Je crois que tu es mon meilleur ami. » Il réfléchit. « Je crois que c’est le mot. » Boulon demande à sortir.', fx: { 3: 2 }, rel: { K: 3 }, fl: 'ami' },
          { b: 'Dire que c’est bien', r: '« C’est bien », dit-elle. Il attend un peu. Puis il dit que oui, c’est bien.', fx: { 1: 1 }, rel: { K: -1 } }] },
        9: { t: 'L’inauguration', art: 'escalier', x: 'Août. Il y a un ruban, des chips, un adjoint au maire. Un enfant s’est déjà assis sur la troisième marche avec un livre. On demande à Maud de dire un mot.', o: [
          { need: { 7: 3 }, b: 'Parler d’Émile', r: '« Il disait qu’un escalier, c’est quelqu’un qui te laisse passer. » L’adjoint note la phrase. Il la dira partout.', fx: { 7: 1 }, rel: { E: 2, M: 1 }, fl: 'mot' },
          { need: { 6: 3 }, b: 'Glisser sur la rampe', r: 'De tout en haut. Personne n’a le temps de dire non. L’enfant lève les yeux de son livre pour la première fois.', fx: { 3: 2 }, rel: { M: 2 }, fl: 'rampe' },
          { need: { 3: 4 }, b: 'Faire monter tout le monde', r: 'Quarante-trois personnes sur vingt-deux marches. Pas un craquement. Odile compte les gens à voix basse, blanche comme un linge.', fx: { 3: 1 }, rel: { M: 2 } },
          { need: { 2: 3 }, b: 'Vérifier une dernière vis', r: 'Pendant les discours, elle est à genoux sous la septième marche. La vis était serrée.', fx: { 2: -1 }, rel: { M: 1 } },
          { b: 'Dire merci', r: '« Merci. Voilà. C’est du chêne. »', rel: { M: 1 } }] } } }];

  /* ce que Maud fait dans la semaine, selon l'émotion la plus présente */
  const DO = [
    ['Maud ponce trop fort. La planche est fichue, le placard sera impeccable.', 'Elle répond « non » à un courriel. Un seul mot. Elle relit le mot avec plaisir.', 'Elle démonte la poignée qui grince depuis des semaines. Et la porte avec.', 'Elle double un cycliste, à pied.', 'Elle rend le mauvais café au comptoir. On lui en refait un. Il est bon.', 'Elle scie droit, vite, sans mètre.'],
    ['Elle arrose la plante du palier. Ce n’est pas la sienne.', 'Elle garde ses chaussures jusqu’au soir et mange des tartines devant la fenêtre.', 'Elle réécoute un vieux message, juste pour le bruit de fond.', 'Elle ralentit devant les écoles. Les bruits de récréation.', 'Elle ponce doucement, dans le sens du fil, pendant tout l’après-midi.', 'Elle met un pull trop grand et ne parle presque pas. Elle écoute bien.'],
    ['Elle vérifie le gaz deux fois. La deuxième, il était ouvert.', 'Elle prend un parapluie. Il ne pleut pas. Le lendemain, si.', 'Elle mesure trois fois et coupe une fois. Odile approuve.', 'Elle écrit son numéro sur un papier, dans son portefeuille.', 'Elle change de trottoir, puis se demande pourquoi.', 'Elle relit le contrat en entier. Page quatre, il y avait une erreur.'],
    ['Elle siffle en rabotant. L’apprenti lui demande d’arrêter. Elle siffle moins fort.', 'Elle achète des fraises hors de prix et les mange dans la rue.', 'Elle fait un détour pour passer par la rivière.', 'Elle danse avec une planche de deux mètres. La planche mène.', 'Elle dit oui à une invitation avant de savoir à quoi.', 'Elle laisse un copeau très long sur l’établi d’Odile, comme un cadeau.'],
    ['Elle demande une augmentation. Sa voix tremble, le chiffre non.', 'Elle monte au dernier étage de l’échafaudage et garde les yeux ouverts.', 'Elle ouvre l’enveloppe qui attendait depuis lundi.'],
    ['« Ça ne me va pas », dit-elle en réunion. On attend la suite. Il n’y en a pas.', 'Elle dit à un collègue qu’il parle trop près. Il recule. Ils s’entendent mieux.', 'Elle avoue qu’elle n’a jamais aimé les huîtres.'],
    ['Elle repeint l’entrée en rouge, un mardi soir.', 'Elle s’inscrit à un cours de trapèze. Elle y va.', 'Elle propose à Odile une table sans pieds. Odile demande à voir.'],
    ['Elle retrouve la chanson que chantait sa mère. Il manque un couplet.', 'Elle taille un crayon au couteau, comme on le lui a appris.', 'Elle garde un copeau de cerisier dans sa poche. Il sent la cuisine d’Émile.'],
    ['Elle demande au boulanger comment il fait. Elle repart à six heures, couverte de farine.', 'Elle prend une rue parce qu’elle ne la connaît pas.', 'Elle démonte une serrure pour voir. Puis elle la remonte. Il reste une pièce.'],
    ['Elle répare la chaise du voisin du dessous, celui qui crie.', 'Elle appelle Lucie pour rien. Elles parlent de rien, quarante minutes.', 'Elle laisse la lumière du palier allumée pour Karim.']];
  const SPE = {
    fear0: ['Elle traverse sans regarder. Une voiture freine. Elle ne se retourne pas.', 'Elle signe sans lire.', 'Elle travaille sans gants. Le soir, trois pansements.', 'Elle prête la moitié de sa paie à quelqu’un rencontré le matin même.'],
    joy0: ['Boulon vient se frotter à sa jambe. Elle met un moment à le remarquer.', 'Elle éteint la radio au milieu d’une chanson qu’elle aimait.'],
    sad0: ['Elle raconte la chute d’Émile comme une anecdote. Lucie ne rit pas.', 'Quelqu’un pleure dans le bus. Elle regarde ailleurs, et ne sait pas pourquoi.'],
    ang0: ['On lui prend sa place dans la file. Elle dit pardon.', 'Elle accepte de travailler samedi. Et dimanche.'],
    calm: ['Une semaine ordinaire. Elle s’en rend compte le dimanche, et trouve ça bien.', 'Elle dort huit heures. Trois fois.', 'Elle mange à table.']
  };

  const MEM = ['Émile lui apprend à tenir un marteau par le bout du manche. Elle a six ans.', 'Lucie et elle, sur le toit du bûcher, à compter les voitures. Il en passe deux.', 'La première fois qu’elle a gagné sa vie : quarante francs, un nichoir.', 'Sa mère, de dos, qui étend des draps. Il y a du vent.', 'Un copeau si long qu’elle l’a mis en collier.', 'Le jour où Lucie lui a coupé la frange. Trop court. Elles ont juré que c’était voulu.', 'L’odeur de la colle d’os dans la casserole interdite.', 'Émile qui parle aux planches. « Toi, tu vas te tenir. »', 'Un bal, à Varzelles. Elle a dansé avec le mauvais garçon et ri toute la nuit.', 'Le pansement au pouce, chaque été, du même pouce.', 'La nuit où la rivière est montée jusqu’à la troisième marche.', 'Lucie qui ment pour elle à l’école, sans une hésitation.', 'Le tabouret à trois pieds de trois longueurs.', 'Émile au volant, qui chante faux, exprès.', 'Le bruit de la pluie sur la tôle de l’atelier.', 'Une dispute pour une paire de bottes jaunes. Elle ne sait plus qui a gagné.', 'La bouilloire qu’on entend depuis le jardin.', 'Le jour du diplôme. Émile avait mis deux montres, au cas où.', 'Tom, une heure de vie, qui serre son doigt.', 'La première porte qu’elle a posée. Elle ferme encore.'];

  const PERK = {
    rabot: ['Le rabot d’Émile', 'La Tristesse fait pousser 1 de plus à chaque arrosage.'], bouilloire: ['La bouilloire', 'Deux attentions par semaine au lieu d’une.'],
    niveau: ['Le niveau à bulle', 'Le premier lien de chaque semaine est gratuit.'], echarpe: ['L’écharpe de Lucie', 'Chaque coup dur de la vie frappe 1 de moins.'],
    cle: ['Le double des clés', 'Les ponts ne brûlent plus.'], radio: ['La petite radio', 'La Joie ne s’use plus tant qu’elle est reliée.'],
    lampe: ['La lampe de poche', 'Tu vois toujours une semaine plus loin, même sans la Peur.'], carnet: ['Le carnet à spirale', 'Souffle maximal +4, et +4 tout de suite.'],
    gants: ['Les gants de cuir', 'La Colère brûle ses liens 2 points plus tard.'], carte: ['La carte postale', 'La Joie ne descend jamais sous 2.'], velo: ['Le vélo de Karim', 'Le premier nuage de chaque semaine est gratuit.']
  };
  const TER = [null, ['Clairière', 'Une île posée ici remonte de 1 par semaine tant qu’elle est sous 5.'], ['Source', 'Une île posée ici pousse de 1 par semaine.'], ['Abri', 'Une île posée ici ne reçoit que la moitié des coups de la vie.'], ['Couloir de vent', 'Les vents qui partent d’ici portent 1 de plus.']];

  /* fins : la première dont la condition est vraie ; puis quatre paragraphes selon toute l'année */
  const END = [
    { id: 'decouvert', n: 'À découvert', art: 'gare', f: R => R.tot.fear0 >= 5, x: ['Sans la Peur, l’année a filé comme une descente sans freins.', 'Elle a signé trop vite, prêté trop, travaillé sans gants. Le vingt-huit août, assise sur un quai, elle sent son cœur battre un peu fort en pensant à demain. Cela faisait longtemps. Elle ne déteste pas.'] },
    { id: 'maison', n: 'Un week-end sur deux', art: 'maison', f: R => R.fl.partage && R.rel.L >= 7, x: ['Le toit est refait à moitié. Lucie en bas, l’atelier au fond du jardin.', 'Elles se disputent pour la couleur des volets, depuis juin, avec beaucoup de sérieux. Tom a tranché : « jaune bottes ».'] },
    { id: 'kerleau', n: 'Kerleau, menuiserie', art: 'atelier', f: R => (R.fl.atelier || R.fl.limon && R.rel.M >= 9) && R.rel.M >= 7, x: ['Elle a dit à Odile qu’elle partait. Odile a dit : « Il était temps. » Puis elle lui a commandé six portes.', 'Sur la boîte aux lettres, elle a gravé le nom elle-même. Le K penche un peu. L’équerre dit que non.'] },
    { id: 'palier', n: 'Le mur du palier', art: 'palier', f: R => R.rel.K >= 9, x: ['Dans le mur entre les deux appartements, il y a maintenant une porte. Elle ne ferme pas à clé, elle n’a pas de serrure.', 'Le chat ne s’en sert pas. Il préfère qu’on lui ouvre l’autre.'] },
    { id: 'soeurs', n: 'Dimanche, dix-huit heures', art: 'telephone', f: R => R.rel.L >= 9, x: ['Lucie appelle tous les dimanches, à l’heure d’Émile. Aucune des deux n’a décidé que ce serait cette heure-là.', 'Elles commencent toujours par la météo. Elles ne finissent jamais.'] },
    { id: 'blanche', n: 'Une année lente', art: 'cartons', f: R => R.tot.stop >= 2, x: ['Elle s’est arrêtée plusieurs fois cette année. Des semaines sans rien, volets mi-clos, le téléphone dans un tiroir.', 'Le carton « divers » est toujours là. En août elle l’ouvre. Dedans : une rallonge, trois bougies, un nichoir. Elle pose le nichoir à la fenêtre.'] },
    { id: 'route', n: 'Le train de midi', art: 'gare', f: R => R.rel.L <= 3 && R.rel.K <= 4, x: ['Un chantier de six mois, loin, dans un endroit dont elle prononce mal le nom. Elle a dit oui.', 'Une caisse d’outils, un sac. Elle n’a prévenu que le chat. Par la vitre, la ville est très belle, vue de dos.'] },
    { id: 'marches', n: 'Vingt-deux marches', art: 'escalier', f: () => true, x: ['Elle passe parfois à la médiathèque, le samedi, sans raison. Elle s’assoit sur la troisième marche.', 'Personne ne sait que c’est elle. Des gens montent, des gens descendent. Ça tient.'] }];
  const EPI = {
    L: R => R.fl.lucie ? 'Lucie habite la maison d’Émile. Elle a gardé la table avec le dessin de l’escalier.' : R.rel.L >= 5 ? 'Avec Lucie, elles ont appris à se fâcher sans raccrocher.' : R.rel.L >= 2 ? 'Lucie et elle s’écrivent. Des messages courts, des photos de Tom, parfois une vraie phrase.' : R.fl.cri ? 'Lucie n’a pas oublié la phrase de janvier. Maud non plus. Elles s’envoient leurs vœux.' : 'Lucie et elle se parlent peu. Aucune n’a claqué la porte. Personne ne l’a repoussée non plus.',
    K: R => R.fl.mur ? 'Karim a fait encadrer le premier morceau du mur.' : R.fl.ami ? 'Karim la présente comme « ma meilleure amie, avec des outils ».' : R.fl.assiettes ? 'Il y a deux assiettes dans l’égouttoir, presque tous les soirs.' : R.rel.K >= 4 ? 'Karim a une clé de chez elle, et le chat a les deux.' : 'Karim et elle se saluent dans l’escalier. Il lui rapporte encore, parfois, un tournevis.',
    M: R => R.fl.rampe ? 'À la médiathèque, un panneau interdit désormais de glisser sur la rampe. Il est très poli, elle l’a fabriqué.' : R.fl.ines ? 'Inès a tracé son premier limon seule. Elle a mesuré quatre fois.' : R.rel.M >= 7 ? 'Odile lui a donné l’établi près de la fenêtre. Sans commentaire.' : R.rel.M >= 4 ? 'À l’atelier, on lui demande son avis. Elle le donne, en général.' : 'À l’atelier, elle a toujours l’établi près des toilettes. Elle a calé le pied qui penche.',
    E: R => R.fl.mot ? 'La phrase d’Émile est peinte au bas de l’escalier. Avec une faute, qu’il aurait adorée.' : R.fl.tard ? 'Elle a fini par comprendre le tracé d’Émile, seule, dans un livre. Il manquait juste sa voix.' : R.fl.gabarits ? 'Elle a redessiné de mémoire les gabarits jetés. Ils sont presque justes.' : R.rel.E >= 5 ? 'Quand un trait lui résiste, elle demande à Émile. Elle connaît assez ses réponses pour les entendre.' : 'Elle repense à des questions qu’elle aurait pu poser à Émile. Il y en a une nouvelle chaque semaine.'
  };

  /* défis : une seule règle change à chaque fois */
  const TRY = [
    { n: 'Le toboggan', t: 'Sans ponts ni vents : seulement des cascades. Fais grandir trois îles en 10 semaines.', len: 10, ban: 'vp', f: S => S.isl.filter(q => q && q.s > 1).length, m: 3 },
    { n: 'Tout le monde à table', t: 'Relie sept îles en un seul archipel, en 14 semaines.', len: 14, f: S => Sim.comps(S), m: 7, all: 1 },
    { n: 'Sans phare', t: 'La Peur est éteinte, et ne peut pas revenir. Tiens 5 semaines, si tu peux. Regarde surtout ce qui arrive.', len: 5, nofear: 1, end: 1, f: S => S.week, m: 5 },
    { n: 'La grande famille', t: 'Fais naître trois émotions en 14 semaines.', len: 14, f: S => S.cnt.born, m: 3, all: 1 },
    { n: 'Deux gestes', t: 'Deux gestes par semaine, un de plus si la Colère est vive. Finis 12 semaines avec 6 de souffle.', len: 12, dact: -1, end: 1, f: S => S.breath, m: 6 },
    { n: 'Le vieux chagrin', t: 'La Tristesse revient toujours à 8. Fais grandir son île deux fois en 14 semaines.', len: 14, grief: 8, f: S => { const q = Sim.get(S, 1); return q ? q.s : 0; }, m: 3 },
    { n: 'Plein été', t: 'Sécheresse. Finis 12 semaines avec les quatre émotions à 3 ou plus.', len: 12, rule: 'sec', end: 1, f: S => [0, 1, 2, 3].filter(k => Sim.lvl(S, k) >= 3).length, m: 4 },
    { n: 'Rien qui dépasse', t: 'Coups durs doublés. Deux débordements au plus en 10 semaines.', len: 10, dur: 2, end: 1, f: S => S.cnt.over <= 2 ? 1 : 0, m: 1, live: S => 'Débordements : ' + S.cnt.over + ' / 2' },
    { n: 'Le grand escalier', t: 'En plein gel, relie le bas au sommet et tiens la chaîne à la fin des 9 semaines.', len: 9, rule: 'gel', end: 1, f: S => Sim.stairs(S), m: 5 }];

  /* mode libre : la vie de n'importe qui */
  const FREE = [['Un vieil ami appelle', 'Il a la même voix.', { 3: 3 }], ['Le voisin perce', 'Un dimanche. À huit heures.', { 0: 3 }], ['Une photo tombe d’un livre', 'Personne ne sait qui l’a prise.', { 1: 3 }], ['Un courrier recommandé', 'Il faut aller le chercher demain.', { 2: 3 }], ['Première neige', 'Tout le monde se tait dans le bus.', { 3: 3, 1: 1 }], ['Une promesse oubliée', 'Ce n’est pas la première.', { 0: 3, 1: 1 }], ['Une prise de sang', 'Résultats jeudi.', { 2: 4 }], ['Fête chez les autres', 'La musique traverse le mur.', { 1: 2, 3: 1 }], ['Un compliment', 'Il lui faut deux jours pour le croire.', { 3: 4 }], ['On lui coupe la parole', 'Trois fois.', { 0: 4 }], ['Anniversaire de quelqu’un qui n’est plus là', 'Le téléphone le rappelle quand même.', { 1: 4 }], ['Un bruit dans le moteur', 'Seulement en montée.', { 2: 3 }], ['Un déjeuner trop long', 'Personne ne regarde sa montre.', { 3: 3 }], ['Rien', 'Une semaine où il ne se passe rien.', {}]];
  return { EMO, RULES, CH, DO, SPE, MEM, PERK, TER, END, EPI, TRY, FREE };
})();
if (typeof module !== 'undefined') module.exports = Story;
