'use strict';
/* Colosse - les geants, leur caractere, leur chemin ; evenements, pouvoirs, ameliorations. */
const GEANTS = [
  {
    nom: 'Mousse', fat: 1, titre: 'le Dormeur des bois', village: 'Hautemousse',
    regle: 'Il respire', aide: 'Bondis quand il inspire : la poussée te porte bien plus haut.',
    intro: 'Mousse portait Hautemousse sans un bruit depuis trois cents ans. Cette nuit, il a gémi.',
    peine: 'Des harpons, plantés là par des chasseurs. Tire-les.',
    mot: ['« Ils cherchaient de l’or sous ma peau.', 'Il n’y avait que des racines. »'],
    J: { hip: [-6, 70], knee: [8, 42], ankle: [2, 11], pelvis: [-4, 72], neck: [20, 126], sh: [11, 120], elbow: [18, 88], wrist: [30, 57] },
    top: 138, eye: [45.5, 138.5], brow: [47, 148],
    // mouvement : souffle (s), balancement, pas (longueur, hauteur, cadence), saccade
    mv: { T: 5.4, br: .055, sw: .020, sa: 6, sl: 4, sf: .55, tick: 0 },
    c0: [.16, .42, .52], c1: [.48, .70, .66], c2: [.98, .88, .66], sc: [1, .82, .48], su: [.20, .80, .055], fog: [.80, .84, .70], li: [1.06, 1.0, .90], ni: 0,
    hills: [[.42, .60, .60], [.28, .46, .42], [.13, .28, .22]], mk: [-6.4, 9.2, -4.4, -.10], he: [0, 0, 0, 0], rib: [1, .34, .20], g: 22,
    prises: { shroom: .10, vine: .10 }, decor: ['tree0', 'tree1', 'bush0', 'ruin0', 'bush0', 'tree0'], bpm: 84, mode: [0, 2, 3, 5, 7, 9, 10], cle: 0, debris: 'pierres',
    route: [['foot', 26, 10], ['foot', 13, 17], ['shin', 9, 24], ['shin', 14, 36], ['shin', 14, 47, 'camp'], ['thigh', 6, 54], ['thigh', -8, 63], ['thigh', -17, 74], ['thigh', -14, 84, 'rest'], ['torso', -21, 92], ['torso', -22, 102, 'peine'], ['torso', -32, 113], ['torso', -35, 124, 'rest'], ['torso', -31, 136], ['torso', -16, 139.2, 'camp'], ['torso', 6, 133], ['torso', 12, 131, 'peine'], ['head', 24, 137], ['head', 21, 148, 'rest'], ['head', 33, 156, 'camp'], ['head', 42, 154], ['head', 47, 148, 'front']],
    bras: [['thigh', 13, 58], ['hand', 25, 52], ['fore', 24, 66], ['fore', 19, 80, 'rest'], ['arm', 17, 95], ['arm', 12, 108], ['arm', 9, 124], ['torso', 3, 134]],
  },
  {
    nom: 'Braise', fat: 0.8, f: 1, titre: 'la Colère des profondeurs', village: 'Cendrelune',
    regle: 'Vagues de chaleur', aide: 'Le feu monte par vagues. Une prise qui rougit brûle : change de main.',
    intro: 'Sous Cendrelune, la lave s’était tue. On a muré ses cheminées pour dormir tranquille. Braise étouffe.',
    peine: 'Des cheminées murées. Frotte pour libérer le souffle.',
    mot: ['« On m’a dit de me taire.', 'Alors j’ai grondé plus fort. »'],
    J: { hip: [-6, 60], knee: [10, 36], ankle: [2, 11], pelvis: [-4, 62], neck: [26, 112], sh: [14, 110], elbow: [22, 78], wrist: [34, 48] },
    top: 124, eye: [51.5, 124.5], brow: [54, 133],
    mv: { T: 3.4, br: .045, sw: .030, sa: 9, sl: 7, sf: .75, tick: 0 },
    c0: [.13, .07, .17], c1: [.46, .17, .22], c2: [1, .50, .24], sc: [1, .46, .20], su: [.80, .60, .075], fog: [.62, .26, .22], li: [1.35, 1.12, 1.10], ni: .25,
    hills: [[.40, .17, .22], [.24, .10, .16], [.10, .05, .09]], mk: [1.6, 1.6, 1.6, -.75], he: [1, .16, 1.5, 0], rib: [.30, .95, .86], g: 22,
    gs: .85, prises: { hot: .62, geyser: .10, crumb: .10 }, decor: ['shard0', 'tree3', 'shard0', 'ruin0'], bpm: 112, mode: [0, 1, 4, 5, 7, 8, 10], cle: -3, debris: 'braises',
    route: [['foot', 26, 10], ['foot', 12, 17], ['shin', 10, 25], ['shin', 17, 38], ['shin', 16, 43, 'camp'], ['thigh', 4, 49], ['thigh', -12, 58], ['thigh', -20, 68, 'rest'], ['torso', -22, 76], ['torso', -26, 86, 'peine'], ['torso', -34, 96], ['torso', -36, 108, 'rest'], ['torso', -31, 121], ['torso', -14, 125.2, 'camp'], ['torso', 8, 121], ['torso', 16, 122, 'peine'], ['head', 30, 124], ['head', 28, 134, 'rest'], ['head', 40, 137, 'camp'], ['head', 48, 137], ['head', 54, 132, 'front']],
    bras: [['thigh', 13, 49], ['hand', 28, 42], ['fore', 28, 57], ['fore', 23, 71, 'rest'], ['arm', 20, 86], ['arm', 14, 100], ['arm', 10, 116], ['torso', 3, 122]],
  },
  {
    nom: 'Givre', fat: 0.8, f: 1, titre: 'la Veuve des neiges', village: 'Blancherive',
    regle: 'Le vent et la glace', aide: 'La glace glisse sous tes doigts et le vent dévie tes bonds : vise contre lui.',
    intro: 'Givre marche en rond depuis l’hiver dernier. Elle cherche quelque chose. Blancherive a le mal de mer.',
    peine: 'Son cœur a gelé par endroits. Pose ta main et réchauffe-le.',
    mot: ['« Mon petit marchait derrière moi.', 'Je n’entends plus ses pas. »'],
    J: { hip: [-6, 78], knee: [7, 46], ankle: [1, 11], pelvis: [-4, 80], neck: [22, 136], sh: [12, 130], elbow: [18, 92], wrist: [27, 56] },
    top: 149, eye: [47.5, 148.5], brow: [50, 158],
    mv: { T: 6.4, br: .050, sw: .034, sa: 10, sl: 6, sf: .42, tick: 0 },
    c0: [.30, .52, .72], c1: [.62, .78, .86], c2: [.96, .94, .92], sc: [1, .92, .80], su: [.24, .74, .05], fog: [.86, .92, .96], li: [.84, .87, .92], ni: 0,
    hills: [[.66, .78, .86], [.50, .65, .76], [.32, .47, .58]], mk: [2, 2, 2, -4.2], he: [0, 0, 0, 0], rib: [.93, .16, .30], g: 22,
    gs: .62, prises: { ice: .55, vine: .08, crumb: .06 }, decor: ['tree2', 'icic0', 'tree2', 'ruin0'], bpm: 72, mode: [0, 2, 4, 7, 9, 11, 7], cle: 2, debris: 'glaçons',
    route: [['foot', 26, 10], ['foot', 12, 17], ['shin', 9, 26], ['shin', 13, 40], ['shin', 13, 51, 'camp'], ['thigh', 4, 59], ['thigh', -10, 70], ['thigh', -18, 82, 'rest'], ['torso', -21, 92], ['torso', -24, 104, 'peine'], ['torso', -31, 118], ['torso', -34, 132, 'rest'], ['torso', -31, 145], ['torso', -14, 150.2, 'camp'], ['torso', 6, 145], ['torso', 14, 142, 'peine'], ['head', 26, 149], ['head', 26, 160, 'rest'], ['head', 38, 166, 'camp'], ['head', 46, 164], ['head', 50, 158, 'front']],
    bras: [['thigh', 12, 60], ['hand', 24, 50], ['fore', 23, 66], ['fore', 19, 82, 'rest'], ['arm', 17, 100], ['arm', 13, 116], ['arm', 10, 134], ['torso', 3, 145]],
  },
  {
    nom: 'Carillon', fat: 1.35, titre: 'le Géant des heures', village: 'Midi-le-Vieux',
    regle: 'La mécanique', aide: 'Accroche les roues au vol. À chaque heure qui sonne, elles changent de sens.',
    intro: 'Bâti pour sonner l’heure exacte, Carillon porte Midi-le-Vieux depuis mille ans. Hier, il a sonné treize coups.',
    peine: 'Des chaînes, pour qu’il ne s’arrête jamais. Brise les cadenas au bon moment.',
    mot: ['« Vous m’avez donné l’heure.', 'Jamais le temps. »'],
    J: { hip: [-5, 70], knee: [7, 42], ankle: [1, 11], pelvis: [-3, 72], neck: [18, 128], sh: [11, 120], elbow: [18, 88], wrist: [30, 58] },
    top: 139, eye: [43.5, 140.5], brow: [46, 151],
    mv: { T: 4, br: .012, sw: .026, sa: 8, sl: 6, sf: .5, tick: 1 },
    c0: [.10, .34, .42], c1: [.60, .62, .50], c2: [1, .74, .36], sc: [1, .74, .34], su: [.76, .70, .065], fog: [.90, .72, .46], li: [1.14, 1.04, .92], ni: 0,
    hills: [[.56, .54, .42], [.38, .38, .32], [.20, .22, .20]], mk: [-3.4, 2.6, 2.4, -.05], he: [0, 0, 0, 0], rib: [.98, .28, .16], g: 22,
    gs: .72, prises: { gear: .16, bell: .10, crumb: .06 }, decor: ['pipe0', 'flag0', 'pipe0', 'lamp0'], bpm: 96, mode: [0, 2, 4, 6, 7, 9, 11], cle: 4, debris: 'boulons',
    route: [['foot', 25, 10], ['foot', 12, 15], ['shin', 9, 24], ['shin', 12, 36], ['shin', 12, 48, 'camp'], ['thigh', 4, 54], ['thigh', -9, 64], ['thigh', -14, 76, 'rest'], ['torso', -16, 88], ['torso', -20, 98, 'peine'], ['torso', -29, 110], ['torso', -32, 122, 'rest'], ['torso', -29, 135], ['torso', -14, 140.2, 'camp'], ['torso', 5, 134], ['torso', 11, 132, 'peine'], ['head', 22, 139], ['head', 23, 149, 'rest'], ['head', 32, 154, 'camp'], ['head', 40, 153], ['head', 46, 150, 'front']],
    bras: [['thigh', 10, 58], ['hand', 25, 52], ['fore', 26, 66], ['fore', 20, 80, 'rest'], ['arm', 16, 94], ['arm', 12, 108], ['arm', 8, 126], ['torso', 3, 135]],
  },
  {
    nom: 'Veilleuse', fat: 1.85, f: 1, titre: 'Celle qui porte ton village', village: 'Berce-la-Nuit',
    regle: 'Les étoiles jumelles', aide: 'À chaque bond, les étoiles s’échangent : vise toujours l’autre couleur.',
    intro: 'La dernière. La plus ancienne. Elle ne souffre pas, elle ne crie pas. Elle a simplement ouvert les yeux.',
    peine: 'Des fleurs d’écoute, fermées. Respire avec elle pour les ouvrir.',
    mot: ['« Tu as fini par me demander', 'où je voulais aller. »'],
    J: { hip: [-6, 80], knee: [7, 48], ankle: [1, 11], pelvis: [-4, 82], neck: [20, 142], sh: [11, 136], elbow: [17, 100], wrist: [27, 66] },
    top: 154, eye: [45.5, 154.5], brow: [47, 163],
    mv: { T: 7, br: .060, sw: .026, sa: 8, sl: 5, sf: .36, tick: 0 },
    c0: [.035, .035, .13], c1: [.15, .11, .33], c2: [.56, .30, .50], sc: [.80, .78, 1], su: [.74, .80, .05], fog: [.36, .24, .48], li: [1.5, 1.4, 1.5], ni: 1,
    hills: [[.24, .17, .38], [.15, .11, .27], [.07, .055, .15]], mk: [2, 2, 2, -.55], he: [0, 0, 0, .5], rib: [1, .76, .36], g: 15,
    prises: { star: .66, vine: .08 }, decor: ['bloom0', 'bloom0', 'tree3', 'bloom0', 'lamp0'], bpm: 66, mode: [0, 2, 3, 7, 8, 10, 7], cle: -5, debris: 'étoiles',
    route: [['foot', 26, 10], ['foot', 12, 16], ['shin', 8, 26], ['shin', 12, 41], ['shin', 12, 54, 'camp'], ['thigh', 4, 61], ['thigh', -8, 72], ['thigh', -15, 84, 'rest'], ['torso', -17, 96], ['torso', -20, 108, 'peine'], ['torso', -27, 122], ['torso', -30, 136, 'rest'], ['torso', -28, 149], ['torso', -14, 155.2, 'camp'], ['torso', 5, 149], ['torso', 11, 147, 'peine'], ['head', 23, 154], ['head', 24, 164, 'rest'], ['head', 33, 169, 'camp'], ['head', 41, 168], ['head', 47, 163, 'front']],
    bras: [['thigh', 11, 64], ['hand', 24, 60], ['fore', 23, 74], ['fore', 18, 90, 'rest'], ['arm', 16, 106], ['arm', 12, 122], ['arm', 9, 140], ['torso', 3, 149]],
  },
];

/* pouvoirs : un choix parmi trois a chaque campement, pour cette ascension */
const POUVOIRS = [
  { id: 'dble', n: 'Second élan', d: 'En l’air, touche l’écran pour bondir une fois de plus.', i: 'M12 3l7 8h-4v4H9v-4H5zM8 18h8v3H8z' },
  { id: 'lierre', n: 'Mains de lierre', d: 'Tu attrapes les prises de bien plus loin.', i: 'M12 21C5 17 3 12 5 5c5 0 7 3 7 7 0-4 2-7 7-7 2 7 0 12-7 16z' },
  { id: 'souffle', n: 'Souffle long', d: 'Rester accroché te fatigue deux fois moins.', i: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8a2.500 2.500 0 1 1-2.500 2.500' , s: 1 },
  { id: 'croc', n: 'Crochet doré', d: 'Deux lancers de grappin en plus, rechargés à chaque repos.', i: 'M12 2v13M12 21c-4 0-7-3-7-7l3 2M12 21c4 0 7-3 7-7l-3 2', s: 1 },
  { id: 'plume', n: 'Plume', d: 'Tu retombes doucement. Le temps de viser une prise.', i: 'M20 3C10 3 5 9 5 17l-2 4 4-3c8 0 13-5 13-15zM7 17l7-8' , s: 1 },
  { id: 'elan', n: 'Cadence', d: 'Trois bonds sans traîner te rendent de l’endurance.', i: 'M13 2L5 14h6l-1 8 8-12h-6z' },
  { id: 'ancre', n: 'Ancre', d: 'Les secousses ne te font plus lâcher.', i: 'M12 7v14M12 7a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM5 13c0 5 3 8 7 8s7-3 7-8M8 11h8', s: 1 },
  { id: 'miel', n: 'Cœur de miel', d: 'Endurance pleine, et un quart de réserve en plus.', i: 'M12 21C4 15 2 11 4 7c2-4 6-3 8 0 2-3 6-4 8 0 2 4 0 8-8 14z' },
  { id: 'ressort', n: 'Jambes de chèvre', d: 'Tes bonds portent un quart plus loin.', i: 'M6 21c0-4 5-4 5-8S7 9 7 5M17 21c0-4-4-4-4-8s5-4 5-8M4 21h5M15 21h5', s: 1 },
  { id: 'luciole', n: 'Lanterne', d: 'Les lucioles viennent à toi et te redonnent des forces.', i: 'M9 2h6v3H9zM7 7h10l-1 11H8zM9 20h6v2H9z' },
  { id: 'phenix', n: 'Seconde chance', d: 'Une fois, à bout de forces, tu repars à moitié reposé.', i: 'M12 3c4 4 7 7 7 11a7 7 0 0 1-14 0c0-2 1-4 3-5 0 2 1 3 2 3 0-3 0-6 2-9z' },
  { id: 'chant', n: 'Fredonner', d: 'Le géant s’éveille deux fois moins vite.', i: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z', s: 1 },
];

/* neuf ameliorations ; le total de chaque branche change la silhouette a l'ecran */
const AMELIO = [
  { b: 0, n: 'Souffle', d: v => 'Endurance ' + (100 + v * 14) },
  { b: 0, n: 'Jambes', d: v => 'Bonds ' + (v ? '+' + v * 6 + ' %' : 'de base') },
  { b: 0, n: 'Mains', d: v => 'Portée des mains ' + (v ? '+' + v * 12 + ' %' : 'de base') },
  { b: 1, n: 'Lancers', d: v => [1, 2, 2, 3, 3, 4][v] + ' par repos' + (v === 2 || v === 4 ? ', retour rapide' : '') },
  { b: 1, n: 'Longueur', d: v => (6 + v * 1.1).toFixed(1).replace('.', ',') + ' m de corde' },
  { b: 1, n: 'Rappel', d: v => 'Une chute coûte ' + (24 - v * 3) },
  { b: 2, n: 'Cuisine', d: v => 'Repos ' + (v ? '+' + v * 15 + ' %' : 'de base') },
  { b: 2, n: 'Ballons', d: v => v ? 'Vivres tous les ' + (75 - v * 9) + ' s' : 'Pas encore de vivres' },
  { b: 2, n: 'Lucioles', d: v => 'Récolte ' + (v ? '+' + v * 15 + ' %' : 'de base') },
];
const BRANCHES = ['Grimpeur', 'Grappin', 'Village'];
const PRIX = [25, 60, 120, 210, 340];

/* humeurs : quand on revient voir un geant apaise, l'ascension change */
const HUMEURS = [
  { n: 'De bonne humeur', d: 'Rien de spécial, il est content de te voir.', k: '' },
  { n: 'Grand vent', d: 'Des rafales dévient tes bonds.', k: 'vent' },
  { n: 'Sommeil léger', d: 'Il s’éveille plus vite.', k: 'leger' },
  { n: 'Rêve d’oiseau', d: 'Tout pèse moins lourd.', k: 'plume' },
  { n: 'Peau sèche', d: 'Beaucoup de prises s’effritent.', k: 'sec' },
  { n: 'Nuit claire', d: 'Deux fois plus de lucioles, mais on y voit mal.', k: 'nuit' },
];
