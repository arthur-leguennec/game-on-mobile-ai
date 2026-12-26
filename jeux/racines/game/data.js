'use strict';
/* Racines - textes et reglages. Tout ce qui s'equilibre est ici. */
const SPS = [                                   // les trois especes que l'on plante
  { n: 'Ronce', d: 'Griffe et ralentit les machines', c: 34, r: 2.0 },
  { n: 'Saule', d: 'Boit pour deux et abreuve ses voisins', c: 38, r: 2.7 },
  { n: 'Pleurote', d: 'Durcit les racines voisines, digère les épaves', c: 30, r: 2.7 },
];
const ANI = [                                   // les allies : un geste, un delai
  { n: 'Sangliers', d: 'Chargent et renversent les machines', cd: 32, at: 1 },
  { n: 'Corneilles', d: 'Aveuglent les machines, abattent les drones', cd: 38, at: 2 },
  { n: 'Cerf', d: 'Vieillit et soigne tout sur son passage', cd: 42, at: 4 },
];
/* dur : durees printemps, ete, automne, hiver ; mix : poids bulldozer, bucheron, toupie, drone */
const QRT = [
  { n: 'Square du Lavoir', r: 'Un platane, un moteur, des bulldozers.', dur: [75, 75, 70, 40], hearts: 1, hp: 165, every: 25, k: .9, mix: [1, 0, 0, 0], plans: [15, 21], sc: 'faub' },
  { n: 'Rue des Jardiniers', r: 'Les abatteuses visent tes arbres. Tu peux appeler les sangliers.', dur: [95, 105, 105, 55], hearts: 2, hp: 320, every: 20, k: 1.05, mix: [3, 2, 0, 0], plans: [14, 27], sc: 'faub' },
  { n: 'Quai aux Charbons', r: 'Le canal ne tarit pas. Les machines n’ont que deux ponts.', dur: [100, 110, 110, 60], hearts: 2, hp: 370, every: 18, k: 1.2, mix: [3, 2, 0, 1.4], plans: [36, 54], sc: 'canal' },
  { n: 'Gare de triage', r: 'Le train coupe les racines jeunes. Une racine ancienne le fait dérailler.', dur: [100, 110, 110, 60], hearts: 2, hp: 400, every: 16, k: 1.45, mix: [3, 2, 1.2, 1], plans: [22, 63], sc: 'gare' },
  { n: 'Cité des Tilleuls', r: 'Peu de terre libre. Chaque tour fendue rend une parcelle.', dur: [105, 120, 120, 65], hearts: 3, hp: 375, every: 17, k: 1.75, mix: [2.5, 2, 1.6, 1.8], plans: [107, 68], sc: 'tours' },
  { n: 'Centrale à charbon', r: 'Deux moteurs. Le gros alimente toutes les machines de la ville.', dur: [110, 125, 125, 65], hearts: 2, hp: 420, every: 15, k: 1.95, mix: [2.5, 2, 1.8, 1.8], plans: [103, 67], sc: 'usine' },
];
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
