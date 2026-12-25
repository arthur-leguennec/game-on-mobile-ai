'use strict';
/* Marelune - contenu : palettes, traversees, textes, barques, defis */
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const pal = (c0, c1, c2, w0, w1, wb, gl, ac, tint, o) => Object.assign({ c0: hex(c0), c1: hex(c1), c2: hex(c2), w0: hex(w0), w1: hex(w1), wb: hex(wb), gl: hex(gl), ac: hex(ac), tint: hex(tint), mw: 0, au: 0, bio: .5, swell: .4, cloud: .5 }, o);
//          ciel haut  milieu     horizon    eau surf.  eau fond   eau arr.   lune       accent     teinte
const PAL = [
  pal('#0b1238', '#23377e', '#5a7cc0', '#2a63a8', '#081334', '#3d78b4', '#cfdcff', '#8fd0ff', '#ffffff', { bio: .35, swell: .35, cloud: .6 }),
  pal('#06202f', '#0f5560', '#4fae9c', '#168a8c', '#04202c', '#2ba39c', '#d8fff0', '#ff8fd8', '#d8fff6', { bio: 1.5, swell: .3, cloud: .3 }),
  pal('#2b1f4d', '#7b4a86', '#e39aa6', '#8a5a9c', '#231643', '#b678a4', '#ffe6ee', '#ffc6da', '#ffdfee', { bio: .5, swell: .55, cloud: 1 }),
  pal('#04122b', '#0d3358', '#4c93a8', '#2f86ac', '#041a33', '#5aaec4', '#dcfbff', '#8dffd6', '#e6fbff', { au: 1, bio: .6, swell: .45, cloud: .2 }),
  pal('#10121f', '#2b3048', '#66708c', '#37506e', '#0b1120', '#4d6684', '#dfe6ff', '#b7b0ff', '#c4cbe6', { bio: .3, swell: .95, cloud: 1.2 }),
  pal('#070720', '#1d1a55', '#6e5aa8', '#3c3f94', '#08082a', '#5a56ac', '#fff0cf', '#ffe09a', '#f0e8ff', { mw: 1, bio: 1.6, swell: .4, cloud: .15 }),
];
const DAWN = pal('#5b7fc0', '#e79a92', '#ffdf9e', '#e08d7c', '#4b3a76', '#ffbd92', '#fff1d8', '#fff0c0', '#ffe2c4', { bio: .3 });

const SEAS = [
  { n: "La mer d'encre", len: 600, i: 'le Phare', isle: 0, say: ["Tu te souviens ? Tu avais peur de l'eau.", 'Je te tenais sous le ventre, et je te lâchais sans te le dire.'] },
  { n: 'Le lagon des méduses', len: 700, i: "l'île aux Lampions", isle: 2, say: ['Tu as parlé à la mer toute la nuit.', "Elle ne répond pas. C'est moi qui écoute."] },
  { n: 'Les brumes roses', len: 800, i: 'le Village', isle: 1, say: ['Parfois je ne vois plus ta voile.', 'Je tire quand même.'] },
  { n: 'La banquise', len: 900, i: 'le Phare du Nord', isle: 0, say: ["La barque est devenue petite, tu as remarqué ?", "Ce n'est pas elle qui a changé."] },
  { n: 'Le grand orage', len: 1000, i: 'le Village haut', isle: 1, say: ["J'ai fait des vagues trop hautes, parfois.", 'Je voulais seulement t’éviter les rochers.'] },
  { n: "La mer d'étoiles", len: 750, i: "l'autre rive", isle: 2, say: [] },
];
const INTRO = ['Je ne peux plus te prendre la main.', 'Mais je peux soulever la mer.'];
const FINALE = ['Voilà le jour. Regarde.', "Cette fois, je n'y suis pour rien : c'est le vent.", 'Tu sais naviguer.', "Va. Je serai là ce soir."];

const BOATS = [
  { n: 'La Noisette', p: 0, d: 'Celle du premier soir.' },
  { n: 'Le Coquelicot', p: 150, d: 'La nuit dure 12 % plus longtemps.' },
  { n: "L'Abricot", p: 350, d: "Attire les étoiles de plus loin." },
  { n: 'Le Givre', p: 600, d: 'Le premier choc est pardonné.' },
  { n: "L'Améthyste", p: 950, d: 'Bondit plus haut.' },
  { n: "Le Soleil d'or", p: 1500, d: 'La pleine lune dure plus longtemps.' },
];
// r : en une seule traversee ; sinon cumule
const MIS = [
  ['Attrape 40 étoiles', 'star', 40, 0, 20], ['Fais 3 sauts', 'jump', 3, 1, 20], ['Parcours 400 m en une traversée', 'dist', 400, 1, 25],
  ['Passe sous 3 arches ou orages', 'arch', 3, 0, 30], ['Frôle 3 rochers', 'near', 3, 0, 30], ['Atteins la pleine lune', 'full', 1, 1, 35],
  ['Réussis 5 glisses parfaites', 'perfect', 5, 0, 35], ['Enchaîne jusqu’à ×4', 'mult', 4, 1, 40], ['Saute sur le dos d’une baleine', 'whale', 1, 0, 40],
  ['Attrape 2 lanternes en une traversée', 'lantern', 2, 1, 40], ['Attrape 150 étoiles en une traversée', 'star', 150, 1, 45], ['Reste 1,5 s en l’air', 'air', 1.5, 1, 45],
  ['Parcours 500 m sans un choc', 'clean', 500, 1, 50], ['Brise 3 obstacles en pleine lune', 'smash', 3, 0, 50], ['Frôle 4 rochers en une traversée', 'near', 4, 1, 55],
  ['Passe par-dessus une arche', 'over', 1, 0, 60], ['Marque 15 000 points', 'score', 15000, 1, 60], ['Fais 12 sauts en une traversée', 'jump', 12, 1, 60],
  ['Atteins 2 pleines lunes en une traversée', 'full', 2, 1, 70], ['Enchaîne jusqu’à ×7', 'mult', 7, 1, 70], ['Parcours 1 500 m en une traversée', 'dist', 1500, 1, 80],
  ['Glisse sur 5 baleines', 'whale', 5, 0, 80], ['Réussis 10 glisses parfaites en une traversée', 'perfect', 10, 1, 90], ['Marque 50 000 points', 'score', 50000, 1, 120],
];

/* Ameliorations : trois sujets, trois branches chacun, cinq niveaux. [nom, effet au niveau n] */
const WHO = ['Lune', 'Barque', 'Enfant'];
const UPS = [
  ['Haute mer', n => `Vagues ${4 * n} % plus hautes`], ['Plénitude', n => `Pleine lune ${(.8 * n).toFixed(1).replace('.', ',')} s de plus, plus vite remplie`], ['Longue nuit', n => `Nuit ${7 * n} % plus longue`],
  ['Grand-voile', n => `Allure ${4 * n} % plus vive`], ['Coque solide', n => `Chocs ${12 * n} % moins graves`], ['Bois léger', n => `Chute ${6 * n} % plus lente`],
  ['Épuisette', n => `Attire les étoiles ${20 * n} % plus loin`], ['Veilleuse', n => `Lanternes ${20 * n} % plus fortes`], ['Élan', n => `Séries gardées ${(.6 * n).toFixed(1).replace('.', ',')} s de plus`],
];
const UPCOST = [30, 70, 140, 260, 450];

/* Voeux : un choix sur trois a chaque escale, valable jusqu'a l'aube, cumulable */
const VOWS = [
  ['Mer de plume', 'Tes sauts durent plus longtemps.'], ['Lune affamée', 'La pleine lune se remplit deux fois plus vite.'], ["Pacte de l'aube", 'Points +40 %, mais la nuit file plus vite.'],
  ['Nuit entière', 'La nuit redevient noire, tout de suite.'], ['Main tendue', 'Les étoiles viennent de bien plus loin.'], ['Deux ancres', 'Les deux prochains chocs sont pardonnés.'],
  ['Goût du risque', 'Frôler un rocher rallonge la nuit.'], ['Acrobate', 'Chaque long saut rallonge la nuit.'], ['Étoiles jumelles', 'Une étoile sur trois compte double.'], ['Glisse infinie', 'Une glisse parfaite te lance bien plus fort.'],
];
/* Evenements : annonces, puis une zone de mer a la regle differente */
const EVENTS = [
  ["Pluie d'étoiles", 'Attrape-les avant la mer !'], ['Éclipse', "La lune <b>repousse</b> l'eau. Place-toi <b>devant</b> la barque !"], ['Deux lunes', 'Sa jumelle fait tout <b>à l’envers</b>.'],
  ['Déferlantes', 'Trois murs d’eau. Prends-les <b>avec élan</b>.'], ['Marée légère', 'Plus rien ne pèse. <b>Bondis !</b>'],
];
