'use strict';
/* Racines - textes et reglages. Tout ce qui s'equilibre est ici. */
const SPS = [                                   // les trois especes que l'on plante
  { n: 'Ronce', d: 'Griffe et ralentit les machines', c: 34, r: 2.0 },
  { n: 'Saule', d: 'Boit pour deux et abreuve ses voisins', c: 38, r: 2.7 },
  { n: 'Pleurote', d: 'Durcit les racines voisines, digère les épaves', c: 30, r: 2.7 },
];
const ANI = [                                   // les allies : un geste, un delai
  { n: 'Sangliers', d: 'Chargent et renversent les machines', cd: 32, at: 1 },
  { n: 'Corneilles', d: 'Aveuglent les machines, abattent les drones', cd: 38, at: 5 },
  { n: 'Cerf', d: 'Vieillit et soigne tout sur son passage', cd: 42, at: 11 },
];
/* L'histoire : cinq saisons de quatre quartiers. Un quartier = une annee, du 21 mars au 20 mars.
   Les quinze premieres annees sont dans le carnet d'Odile Ferrand, jardiniere municipale ; la suite est de la main d'Ines. */
const SAI = [
  { n: 'Le platane 1407', an: '2044-2047', t: 'Corvelle a été évacuée en octobre 2041, après l’incendie d’une cuve de fioul. 31 000 habitants sont partis. Les machines de la Régie des voiries, elles, roulent toujours : l’ordre de travaux 214 leur demande de garder les chaussées dégagées, et personne ne l’a annulé.', i: 'mere1', nn: 'Racines', nd: 'Glisse le doigt depuis le platane pour tracer une racine. Jeune, elle se coupe. Après une minute, plus rien ne la coupe.' },
  { n: 'L’eau de la ville', an: '2048-2051', t: 'Le plan de 1974 est juste. Le réseau d’eau de Corvelle a encore 6 bars de pression, et les vannes de rue n’ont pas grippé.', i: 'vanne', nn: 'Vannes', nd: 'Relie une vanne, puis touche-la : la rue est inondée dix secondes. Les machines calent, tes racines vieillissent trois fois plus vite.' },
  { n: 'Pas de pluie', an: '2052-2055', t: 'Neuf jours de pluie en trois ans. Le canal est à sec sous le pont des Teinturiers. Les lances des pompiers sont à la caserne, avec des trous dedans.', i: 'feu1', nn: 'Feu', nd: 'Le feu remonte une racine vers le platane. Touche la racine devant les flammes pour la couper. Il s’éteint aussi près d’un saule et dans l’eau.' },
  { n: 'Les lampadaires', an: '2056-2059', t: 'C’est moi, Inès, qui écris maintenant. J’ai dix-sept ans. Odile n’y voit plus assez pour tenir le carnet, elle me dicte.', i: 'lampe', nn: 'Nuit', nd: 'La nuit, les machines ne voient que ce qui est éclairé, et tracer dans le noir coûte moins cher. Relie un lampadaire pour le coucher.' },
  { n: 'Le mur', an: '2060-2063', t: 'La Régie a coulé des murs autour de ses derniers moteurs. En mars, avenue Pasteur, j’ai vu une racine de platane qui avait fait le tour d’une borne en fonte. La borne était cassée net.', i: 'mur', nn: 'Anneau', nd: 'Fais le tour d’un moteur avec tes racines et referme la boucle. Le mur cède. Une machine prise dans un anneau s’arrête.' },
];
/* map : image rendue d'avance ; plan : graine du plan ; dur : printemps, ete, automne, hiver ; mix : bulldozer, abatteuse, toupie, drone
   v : vannes ; crue : le canal deborde ; fioul : sol souille ; feu : secondes entre deux departs ; vent ; ep : les epaves prennent feu
   nuit : [jour, nuit] ; lamp : lampadaires ; ann : moteurs mures, anneaux ; zen : fin a mains levees ; but : [cle, seuil, texte] pour la troisieme feuille */
const QRT = [
  { n: 'Square du Lavoir', map: 'q0a', plan: 15, sc: 'faub', hearts: 1, dur: [75, 75, 70, 40], hp: 165, every: 25, k: .9, mix: [1, 0, 0, 0], but: ['vert', 50, 'Verdis 50 % du quartier'],
    a: 'Je suis passée par le trou du grillage, rue Basse. Le platane n° 1407 a des bourgeons. Je l’avais taillé en 2019, avec Marcel, et la mairie le donnait pour mort. Un bulldozer tourne autour du square.', z: 'Le moteur du square s’est arrêté en janvier. J’ai compté quarante et un rejets de platane entre le lavoir et la pharmacie.' },
  { n: 'Rue des Jardiniers', map: 'q1a', plan: 14, sc: 'faub', hearts: 2, dur: [90, 95, 95, 50], hp: 290, every: 21, k: 1, mix: [3, 2, 0, 0], but: ['arbres', 4, 'Garde 4 plants jusqu’au bout'],
    a: 'Les abatteuses sont arrivées au printemps. Elles scient tout ce qui dépasse deux mètres. Une laie et six marcassins dorment dans le garage du 14.', z: 'Le garage du 14 n’a plus de porte. Les sangliers sont passés dans la cuisine.' },
  { n: 'Passage du Four', map: 'q0b', plan: 21, sc: 'faub', hearts: 1, dur: [80, 85, 85, 50], hp: 330, every: 15, k: 1.05, mix: [3, 2, 0, 0], but: ['anc', 6, 'Garde 6 racines anciennes'],
    a: 'Une famille s’est installée au-dessus de la boulangerie. La petite s’appelle Inès, elle a sept ans. Elle arrose le platane avec une bouteille de limonade.', z: 'Inès a écrit dans mon carnet, au feutre rouge : « 9 buldozers en moins ». J’ai laissé la faute.' },
  { n: 'Place du Marché', map: 'q1b', plan: 27, sc: 'faub', hearts: 2, dur: [90, 100, 100, 55], hp: 340, every: 18, k: 1.15, mix: [3, 2, .8, 0], but: ['vert', 60, 'Verdis 60 % du quartier'],
    a: 'Une toupie recoule du béton chaque mardi devant la halle. Le mercredi, l’herbe a déjà repris sur les bords.', z: 'Sous le dernier moteur, il y avait un regard en fonte. Et dedans, dans un sac plastique, le plan du réseau d’eau, daté de 1974.' },
  { n: 'Quai aux Charbons', map: 'q2a', plan: 36, sc: 'canal', hearts: 2, dur: [90, 100, 100, 55], hp: 350, every: 18, k: 1.2, mix: [3, 2, 0, 1], v: 3, but: ['noy', 4, 'Cale 4 machines dans l’eau'],
    a: 'Le père d’Inès était plombier. Il a ouvert la première vanne avec une clé à griffe et un tuyau pour faire levier. L’eau est montée jusqu’aux essieux du bulldozer, et il a calé.', z: 'Deux carpes dans la rue après la dernière ouverture. Remises au canal.' },
  { n: 'Écluse de la Fonte', map: 'q2b', plan: 54, sc: 'canal', hearts: 2, dur: [95, 100, 100, 55], hp: 370, every: 17, k: 1.3, mix: [3, 2, 0, 1.8], v: 3, but: ['vert', 60, 'Verdis 60 % du quartier'],
    a: 'Des drones pulvérisent du désherbant depuis juin. Les corneilles du clocher leur foncent dessus. Inès garde les hélices dans une boîte à chaussures.', z: 'Quarante-trois hélices dans la boîte. Inès a commencé une deuxième boîte.' },
  { n: 'Rue des Teinturiers', map: 'q6a', plan: 162, sc: 'canal', hearts: 2, dur: [95, 105, 105, 55], hp: 400, every: 15, k: 1.4, mix: [3, 2, 1, 1.4], v: 2, crue: 1, but: ['noy', 8, 'Cale 8 machines dans l’eau'],
    a: 'Le canal n’est plus curé depuis dix ans. Il déborde après chaque orage, jusqu’aux boîtes aux lettres. Les machines ne regardent pas la météo.', z: 'La crue d’août a laissé trois bulldozers et une armoire normande sur le pont.' },
  { n: 'Station de pompage', map: 'q6b', plan: 219, sc: 'canal', hearts: 3, dur: [100, 110, 110, 60], hp: 330, every: 17, k: 1.5, mix: [3, 2, 1.2, 0], v: 4, fioul: 1, but: ['fioul', 100, 'Rince tout le fioul'],
    a: 'La station fuit. Du fioul est remonté dans les caves et rien ne pousse dessus. Le père d’Inès dit qu’il faut rincer, et rincer encore.', z: 'L’eau est revenue au robinet du 3, quai aux Charbons. Quatorze personnes sont venues avec des bidons. Je n’avais pas vu quatorze personnes depuis 2041.' },
  { n: 'Rue des Menuisiers', map: 'q7a', plan: 20, sc: 'faub', hearts: 2, dur: [95, 105, 100, 55], hp: 370, every: 19, k: 1.35, mix: [3, 2, .8, .8], feu: 34, but: ['brule', 1, 'Un plant brûlé au plus'],
    a: 'Une abatteuse a pris feu devant le 22. Les flammes ont suivi une racine jusqu’au trottoir d’en face. Inès l’a tranchée avec la bêche.', z: 'J’ai planté six boutures de saule le long du passage. Inès a neuf fois rempli l’arrosoir, elle a tenu le compte.' },
  { n: 'Cité des Tilleuls', map: 'q4a', plan: 107, sc: 'tours', hearts: 3, dur: [100, 110, 105, 60], hp: 330, every: 17, k: 1.5, mix: [2.5, 2, 1.4, 1.2], feu: 36, ep: 1, but: ['vert', 55, 'Verdis 55 % du quartier'],
    a: 'Les épaves ont encore du gazole dans le réservoir. Celle du bâtiment C a pris à midi. On est remontés le soir chercher le chat.', z: 'Le chat s’appelle Gazole, maintenant.' },
  { n: 'Allée des Frênes', map: 'q4b', plan: 68, sc: 'tours', hearts: 3, dur: [100, 110, 105, 60], hp: 340, every: 17, k: 1.55, mix: [2.5, 2, 1.4, 1.4], feu: 30, vent: 1, v: 2, but: ['eteint', 3, 'Arrête 3 feux'],
    a: 'Vent d’est depuis onze jours. Le feu traverse la cour en une minute. Un cerf est sorti de la fumée par le hall de la tour 4.', z: 'Le cerf est resté. Il dort sous le porche et il perd ses bois sur le paillasson.' },
  { n: 'Scierie Vasseur', map: 'q7b', plan: 161, sc: 'depot', hearts: 2, dur: [100, 115, 110, 60], hp: 470, every: 14, k: 1.65, mix: [2.5, 2.4, 1.4, 1.2], feu: 26, ep: 1, v: 2, but: ['brule', 0, 'Aucun plant brûlé'],
    a: 'Il reste huit cents mètres cubes de sciure sous le hangar. Les machines de la Régie se garent dessous, moteur allumé.', z: 'La pluie est arrivée le 2 octobre à 5 h 40. Tout l’immeuble est descendu dans la rue en chaussettes.' },
  { n: 'Gare de triage', map: 'q3a', plan: 22, sc: 'gare', hearts: 2, dur: [100, 110, 105, 60], hp: 420, every: 15, k: 1.55, mix: [3, 2, 1.2, 1], nuit: [34, 26], lamp: 5, but: ['lamp', 3, 'Couche 3 lampadaires'],
    a: 'La Régie a rallumé les lampadaires de la gare et fait sortir ses machines la nuit. Le train de ballast passe toujours, à vide.', z: 'On a dormi dans le wagon de queue. Odile dit qu’elle avait pris ce train en 1998 pour aller voir la mer à Fécamp.' },
  { n: 'La Rotonde', map: 'q3b', plan: 63, sc: 'gare', hearts: 2, dur: [100, 110, 110, 60], hp: 440, every: 14, k: 1.65, mix: [3, 2, 1.4, 1.2], nuit: [30, 30], lamp: 5, but: ['train', 1, 'Fais dérailler le train'],
    a: 'La plaque tournante est bloquée par un érable. Le train ne peut plus faire demi-tour, alors il repasse dans le même sens, toutes les nuits.', z: 'Le train est couché dans les orties. Mon frère a récupéré le klaxon.' },
  { n: 'Halle aux Messageries', map: 'q8a', plan: 174, sc: 'gare', hearts: 3, dur: [105, 115, 110, 60], hp: 360, every: 15, k: 1.75, mix: [2.5, 2, 1.5, 1.8], nuit: [28, 32], lamp: 6, but: ['lamp', 5, 'Couche 5 lampadaires'],
    a: 'Trente-deux tonnes de courrier non distribué, d’octobre 2041. On en lit un peu le soir. Une dame de Dieppe demande si la chambre est toujours à louer.', z: 'J’ai répondu à la dame de Dieppe. La chambre est libre, il y a un pleurote dans le placard.' },
  { n: 'Poste 63 000 volts', map: 'q8b', plan: 141, sc: 'depot', hearts: 3, dur: [105, 115, 115, 65], hp: 380, every: 14, k: 1.85, mix: [2.5, 2, 1.6, 1.8], nuit: [26, 34], lamp: 6, but: ['vert', 55, 'Verdis 55 % du quartier'],
    a: 'Tous les lampadaires de la ville partent d’ici. Odile m’a fait noter les numéros des départs, elle les connaissait par cœur, elle a travaillé trente ans avec le gars de l’éclairage.', z: 'Odile est morte le 9 février, elle avait soixante-quatorze ans. On l’a enterrée square du Lavoir, côté ouest, là où le 1407 fait de l’ombre l’après-midi.' },
  { n: 'Dépôt de la Régie', map: 'q9a', plan: 112, sc: 'depot', hearts: 2, dur: [105, 115, 110, 60], hp: 420, every: 14, k: 1.75, mix: [2.5, 2, 1.5, 1.5], ann: 1, but: ['ann', 2, 'Ferme 2 anneaux'],
    a: 'C’est ici que les machines viennent faire le plein. Il y a deux murs de béton de trois mètres, un par moteur. On a tapé dessus une journée à la masse, pour rien.', z: 'Le mur est fendu sur toute la hauteur. Dans le bureau du dépôt, l’horloge pointeuse marche encore.' },
  { n: 'Cuves du port', map: 'q5a', plan: 103, sc: 'usine', hearts: 2, dur: [110, 120, 115, 60], hp: 250, every: 14, k: 1.85, mix: [2.5, 2, 1.8, 1.8], ann: 1, fioul: 1, v: 3, but: ['noy', 6, 'Cale 6 machines dans l’eau'],
    a: 'C’est la cuve numéro 4 qui a brûlé en 2041. Le fioul est toujours là, sur vingt centimètres. Mon père a apporté sa clé à griffe.', z: 'La dame de Dieppe est arrivée à pied, avec deux valises. Elle s’appelle Colette Aubry. Elle a pris la chambre.' },
  { n: 'Boulevard de la Régie', map: 'q9b', plan: 156, sc: 'centre', hearts: 3, dur: [110, 120, 115, 65], hp: 330, every: 14, k: 1.95, mix: [2.5, 2, 1.8, 1.8], ann: 1, nuit: [32, 28], lamp: 5, but: ['ann', 4, 'Ferme 4 anneaux'],
    a: 'Au siège, tous les bureaux sont allumés et il n’y a personne. L’ordre 214 est punaisé dans le hall. Il est signé d’un adjoint parti à la retraite en 2039.', z: 'Au troisième étage, on a trouvé où part la ligne : salle de commande, centrale à charbon.' },
  { n: 'Centrale à charbon', map: 'q5b', plan: 67, sc: 'usine', hearts: 2, dur: [110, 125, 125, 65], hp: 390, every: 14, k: 2, mix: [2.5, 2, 1.8, 1.8], ann: 1, fioul: 1, v: 3, zen: 1, but: ['vert', 60, 'Verdis 60 % du quartier'],
    a: 'Le gros moteur est au pied des tours. Il tourne au gazole d’hiver, qui fige à moins onze. S’il cale une nuit de grand froid et que rien ne le relance, il ne repartira pas.', z: 'Sur l’écran de la salle de commande, il restait une ligne : « Ordre 214 : en cours ». J’ai appuyé sur « Annuler » le 3 mars 2064 à 10 h 12. Il a demandé confirmation.' },
];
/* la pression monte d'un quartier a l'autre : plus de machines, plus solides, et plus souvent tournees vers le tronc (as) */
QRT.forEach((q, i) => { const d = i / 19; q.as = .4 + 2.2 * d; q.every *= 1 - .3 * d; q.k *= 1 + .35 * d; q.se = 1 - .22 * d; if (q.nuit) { q.as *= 1.35; q.every *= .86; q.k *= q.ann ? 1.1 : 1.4; } });
const SEASON = ['Printemps', 'Été', 'Automne', 'Hiver'];
const UPC = [30, 60, 110, 180, 280];
/* neuf choses a faire grandir : on les touche dans la clairiere */
const UPS = [
  { n: 'Sève', g: 0, t: v => `Réserve ${150 + 28 * v}, départ ${60 + 14 * v}` },
  { n: 'Radicelles', g: 0, t: v => `Racines ${v * 6} % moins chères, ${v * 10} % plus rapides` },
  { n: 'Écorce', g: 0, t: v => `Platane ${100 + 30 * v} points de vie. En hiver, ${v * 9} % de sève consommée en moins` },
  { n: 'Ronce', g: 1, t: v => `Dégâts +${v * 22} %, portée +${v * 6} %` },
  { n: 'Saule', g: 2, t: v => `Sève +${v * 20} %, portée +${v * 6} %` },
  { n: 'Pleurote', g: 3, t: v => `Vieillissement +${v * 24} %, portée +${v * 6} %` },
  { n: 'Sangliers', g: 4, t: v => `${2 + (v + 1 >> 1)} bêtes, choc +${v * 18} %` },
  { n: 'Corneilles', g: 5, t: v => `Vol de ${(8 + v * 1.4).toFixed(0)} s, portée +${v * 8} %` },
  { n: 'Cerf', g: 6, t: v => `Racines +${26 + v * 8} s d’âge, soin +${v * 20} %` },
];
/* dons de saison : trois proposes a chaque changement de saison et a chaque coeur brise */
const DONS = [
  { i: 'fleurs1', n: 'Sol trempé', d: 'Racines un quart moins chères' },
  { i: 'mere1', n: 'Bois dur', d: 'Tes racines vieillissent 45 % plus vite' },
  { i: 'coupe', n: 'Bourrelets', d: 'Les coupures se referment seules en 5 secondes' },
  { i: 'fontaine', n: 'Nappe phréatique', d: 'Tes points d’eau ne tarissent plus et donnent 25 % de plus' },
  { i: 'ronce2', n: 'Aiguillons', d: 'Les ronces font 70 % de dégâts en plus' },
  { i: 'champi2', n: 'Mycélium', d: 'Le pleurote agit moitié plus loin' },
  { i: 'saule2', n: 'Saules têtards', d: 'Chaque saule donne moitié plus de sève' },
  { i: 'ep0', n: 'Rouille', d: 'Les machines s’usent deux fois plus vite dans l’herbe' },
  { i: 'arbre0', n: 'Poussée de mai', d: 'Toutes tes racines vieillissent de 35 secondes' },
  { i: 'sang70', n: 'Bêtes reposées', d: 'Tes animaux reviennent deux fois plus vite' },
  { i: 'arbre2', n: 'Akènes de platane', d: 'Un arbre pousse dans chaque immeuble fendu' },
  { i: 'dalle', n: 'Joints ouverts', d: 'Traverser le béton ne coûte presque plus rien' },
  { i: 'mort', n: 'Dormance', d: 'En hiver, tu consommes moitié moins de sève' },
  { i: 'ep2', n: 'Gazole digéré', d: 'Chaque machine arrêtée donne 14 de sève' },
  { i: 'engin', n: 'Coin de bois', d: 'Tes racines fendent les moteurs moitié plus vite' },
  { i: 'citerne', n: 'Orage', d: 'Ta réserve se remplit d’un coup' },
];
const EVT = [
  { n: 'Averse', d: 'Toute l’eau compte double', t: 18 },
  { n: 'Canicule', d: 'Les sources donnent moitié moins, les machines surchauffent', t: 18 },
  { n: 'Conduite éclatée', d: 'Relie-la dans les 40 secondes', t: 40 },
  { n: 'Séisme', d: 'Des immeubles se fendent', t: 4 },
  { n: 'Brouillard', d: 'Les machines ne voient plus rien', t: 14 },
  { n: 'Étourneaux', d: 'Leurs fientes sèment deux arbres', t: 6 },
  { n: 'Convoi', d: 'Trois machines entrent dans le quartier', t: 5 },
  { n: 'Un enfant', d: 'Il arrose une racine jeune, elle durcit d’un coup', t: 16 },
  { n: 'Panne de courant', d: 'Les moteurs cèdent presque deux fois plus vite', t: 22 },
];
if (typeof module !== 'undefined') Object.assign(globalThis, { SPS, ANI, QRT, SEASON, UPC, UPS, DONS, EVT });
