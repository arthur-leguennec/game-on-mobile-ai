'use strict';
/* Racines - textes et reglages. Tout ce qui s'equilibre est ici. */
const SPS = [                                   // les trois especes que l'on plante
  { n: 'Ronce', d: 'Griffe et ralentit les machines', c: 34, r: 2.0 },
  { n: 'Saule', d: 'Boit pour deux et abreuve ses voisins', c: 38, r: 2.7 },
  { n: 'Champignon', d: 'Vieillit les racines, digère les épaves', c: 30, r: 2.7 },
];
const ANI = [                                   // les allies : un geste, un delai
  { n: 'Sangliers', d: 'Chargent et renversent les machines', cd: 32, at: 1 },
  { n: 'Corbeaux', d: 'Aveuglent les machines, abattent les drones', cd: 38, at: 2 },
  { n: 'Cerf', d: 'Vieillit et soigne tout sur son passage', cd: 42, at: 4 },
];
/* dur : durees printemps, ete, automne, hiver ; mix : poids bulldozer, bucheron, toupie, drone */
const QRT = [
  { n: 'Square des Oubliés', r: 'Une cour, un vieil arbre, un seul moteur qui tourne encore.', dur: [75, 75, 70, 40], hearts: 1, hp: 165, every: 25, k: .9, mix: [1, 0, 0, 0], plans: [15, 21], sc: 'faub' },
  { n: 'Rue des Jardiniers', r: 'Des bûcherons visent tes arbres. Les sangliers se réveillent.', dur: [95, 105, 105, 55], hearts: 2, hp: 320, every: 20, k: 1.05, mix: [3, 2, 0, 0], plans: [14, 27], sc: 'faub' },
  { n: 'Quai des Noyés', r: 'Le canal abreuve tout. Les machines n’ont que deux ponts.', dur: [100, 110, 110, 60], hearts: 2, hp: 370, every: 18, k: 1.2, mix: [3, 2, 0, 1.4], plans: [36, 54], sc: 'canal' },
  { n: 'Gare du Silence', r: 'Un train coupe tout, sauf une racine assez vieille pour l’arrêter.', dur: [100, 110, 110, 60], hearts: 2, hp: 400, every: 16, k: 1.45, mix: [3, 2, 1.2, 1], plans: [22, 63], sc: 'gare' },
  { n: 'Cité des Tours', r: 'Du béton partout. Fends les tours, elles deviendront des jardins.', dur: [105, 120, 120, 65], hearts: 3, hp: 375, every: 17, k: 1.75, mix: [2.5, 2, 1.6, 1.8], plans: [107, 68], sc: 'tours' },
  { n: 'La Centrale', r: 'La dernière machine. On dit que la force n’y peut rien.', dur: [110, 125, 125, 65], hearts: 2, hp: 420, every: 15, k: 1.95, mix: [2.5, 2, 1.8, 1.8], plans: [103, 67], sc: 'usine' },
];
const SEASON = ['Printemps', 'Été', 'Automne', 'Hiver'];
const UPC = [30, 60, 110, 180, 280];
/* neuf choses a faire grandir : on les touche dans la clairiere */
const UPS = [
  { n: 'Sève', g: 0, t: v => `Réserve ${150 + 28 * v}, départ ${60 + 14 * v}` },
  { n: 'Radicelles', g: 0, t: v => `Racines ${v * 6} % moins chères, ${v * 10} % plus rapides` },
  { n: 'Écorce', g: 0, t: v => `Arbre-mère ${100 + 30 * v} points de vie, hiver ${v * 9} % plus doux` },
  { n: 'Ronce', g: 1, t: v => `Dégâts +${v * 22} %, portée +${v * 6} %` },
  { n: 'Saule', g: 2, t: v => `Sève +${v * 20} %, portée +${v * 6} %` },
  { n: 'Champignon', g: 3, t: v => `Vieillissement +${v * 24} %, portée +${v * 6} %` },
  { n: 'Sangliers', g: 4, t: v => `Meute de ${2 + (v + 1 >> 1)}, choc +${v * 18} %` },
  { n: 'Corbeaux', g: 5, t: v => `Vol de ${(8 + v * 1.4).toFixed(0)} s, portée +${v * 8} %` },
  { n: 'Cerf', g: 6, t: v => `Racines +${26 + v * 8} s d’âge, soin +${v * 20} %` },
];
/* dons de saison : trois proposes a chaque changement de saison et a chaque coeur brise */
const DONS = [
  { i: 'fleurs1', n: 'Racines vives', d: 'Racines un quart moins chères' },
  { i: 'mere1', n: 'Vieille écorce', d: 'Tes racines vieillissent 45 % plus vite' },
  { i: 'coupe', n: 'Cicatrices', d: 'Les coupures se referment seules en 5 secondes' },
  { i: 'fontaine', n: 'Nappe profonde', d: 'Tes sources ne tarissent plus et donnent 25 % de plus' },
  { i: 'ronce2', n: 'Épines de fer', d: 'Les ronces font 70 % de dégâts en plus' },
  { i: 'champi2', n: 'Rhizome', d: 'Le champignon porte moitié plus loin' },
  { i: 'saule2', n: 'Larmes du saule', d: 'Chaque saule donne moitié plus de sève' },
  { i: 'ep0', n: 'Rouille', d: 'L’herbe ronge les machines deux fois plus vite' },
  { i: 'arbre0', n: 'Grande poussée', d: 'Toutes tes racines prennent 35 secondes d’âge' },
  { i: 'sang70', n: 'Meute', d: 'Tes animaux reviennent deux fois plus vite' },
  { i: 'arbre2', n: 'Graines au vent', d: 'Chaque immeuble fendu fait naître un arbre' },
  { i: 'dalle', n: 'Fissures', d: 'Traverser le béton ne coûte presque plus rien' },
  { i: 'mort', n: 'Sommeil', d: 'En hiver, la forêt consomme moitié moins' },
  { i: 'ep2', n: 'Terreau d’épaves', d: 'Chaque machine arrêtée donne 14 de sève' },
  { i: 'engin', n: 'Coin de bois', d: 'Tes racines fendent les moteurs moitié plus vite' },
  { i: 'citerne', n: 'Grande pluie', d: 'Ta réserve se remplit d’un coup' },
];
const EVT = [
  { n: 'Averse', d: 'Toute l’eau compte double', t: 18 },
  { n: 'Canicule', d: 'Les sources donnent moitié moins, les machines surchauffent', t: 18 },
  { n: 'Conduite éclatée', d: 'De l’eau jaillit, fais vite', t: 40 },
  { n: 'Séisme', d: 'Des immeubles se fendent tout seuls', t: 4 },
  { n: 'Brouillard', d: 'Les machines ne voient plus rien', t: 14 },
  { n: 'Étourneaux', d: 'Ils sèment deux arbres pour toi', t: 6 },
  { n: 'Convoi', d: 'Trois machines entrent en ville', t: 5 },
  { n: 'L’enfant à l’arrosoir', d: 'Quelqu’un se souvient de toi', t: 16 },
  { n: 'Panne de courant', d: 'Un moteur s’arrête, attaque-le', t: 22 },
];
if (typeof module !== 'undefined') Object.assign(globalThis, { SPS, ANI, QRT, SEASON, UPC, UPS, DONS, EVT });
