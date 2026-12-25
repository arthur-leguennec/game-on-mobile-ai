'use strict';
/* Écho - contenu : chapitres, ennemis, pouvoirs, améliorations, textes. Partagé par le jeu et les robots de test (node). */
const LOOP = 600, DT = 1 / 60;                      // une boucle = 10 s = 600 pas de simulation

const CH = [
  { n: 'Le Jardin', s: 'L’éveil', q: 'Tu t’es réveillé en morceaux. Quelqu’un t’avait déjà recollé.', boss: 0, tint: [.80, .93, .86] },
  { n: 'Le Four', s: 'La colère', q: 'Ce qui t’a brûlé t’a aussi durci.', boss: 1, tint: [1, .80, .70] },
  { n: 'Le Cadran', s: 'Le doute', q: 'Et si tu refaisais toujours les mêmes erreurs ?', boss: 2, tint: [.86, .84, 1] },
  { n: 'Le Bassin', s: 'Le manque', q: 'Pour avancer, il faut parfois laisser partir celui que tu étais.', boss: 3, tint: [.70, .92, .93] },
  { n: 'La Pièce blanche', s: 'Le pardon', q: 'Il ne reste ici que toi.', boss: 4, tint: [1, .98, .94] },
];

/* types de salle */
const VAG = 0, PLA = 1, LEU = 2, GAR = 3, CHA = 4, CRO = 5, ORA = 6, MIR = 7, VOL = 8, BOSS = 9;
const ROOMS = [
  { n: 'Assaut', d: 'Élimine toutes les vagues.', i: 'sword' },
  { n: 'Plaques', d: 'Occupe toutes les plaques en même temps, avec tes échos.', i: 'plate' },
  { n: 'Leurre', d: 'Ramasse les perles. La Bête suit le corps le plus proche.', i: 'eye' },
  { n: 'Veille', d: 'Protège la pousse jusqu’au bout.', i: 'sprout' },
  { n: 'Chaîne', d: 'Relie les deux lanternes : la lumière saute de corps en corps.', i: 'link' },
  { n: 'Tirs croisés', d: 'Le bouclier regarde le plus proche. Frappe dans son dos.', i: 'shield' },
  { n: 'Orage', d: 'Survis. La salle aussi se répète toutes les 10 secondes.', i: 'bolt' },
  { n: 'Regrets', d: 'Tes gestes reviennent contre toi. Attends-les là où tu étais.', i: 'mirror' },
  { n: 'Voleur', d: 'Il fuit tous les corps. Coince-le entre toi et tes échos.', i: 'bag' },
  { n: 'Gardien', d: '', i: 'crown' },
];
const BOSSN = [
  { n: 'Le Gong', d: 'Son bouclier suit le plus proche. Laisse un écho l’occuper.' },
  { n: 'Les Jumelles', d: 'Brise-les à moins de 10 secondes d’écart, sinon l’une répare l’autre.' },
  { n: 'L’Horloge', d: 'Occupe les plaques ensemble pour ouvrir sa coque.' },
  { n: 'Le Dévoreur', d: 'Sa coque s’ouvre quand il avale un écho. Offre-lui ton passé.' },
  { n: 'Toi', d: 'Il refait tout ce que tu viens de faire.' },
];
/* salles possibles par chapitre */
const POOL = [[VAG, PLA, LEU, GAR, CRO], [VAG, PLA, CHA, CRO, GAR, ORA], [MIR, PLA, ORA, CHA, LEU, VAG], [LEU, CHA, CRO, MIR, GAR, VAG], [MIR, ORA, PLA, CHA, CRO, VAG]];
const NROOMS = 6;                                   // salles avant le gardien

/* surprises de salle */
const MNUIT = 1, MREB = 2, MCOURT = 3, MDOUB = 4, MOR = 5, MGEANT = 6, MSOUV = 7;
const MODS = [null,
  { n: 'Nuit', d: 'Seuls les corps éclairent.' },
  { n: 'À rebours', d: 'Tes échos rejouent à l’envers.' },
  { n: 'Boucle brisée', d: 'Le temps recommence toutes les 5 secondes.' },
  { n: 'Reflets', d: 'Chaque écho a un jumeau de l’autre côté.' },
  { n: 'Pluie d’or', d: 'De l’or tombe du plafond.' },
  { n: 'Colosse', d: 'Un ennemi géant garde un trésor.' },
  { n: 'Souvenir', d: 'Celui que tu étais dans une autre partie vient t’aider.' },
];

/* ennemis */
const GRO = 0, CRA = 1, GAD = 2, BEL = 3, BOU = 4, MOR_ = 5, TIS = 6, THI = 7, BET = 8, TOT = 9, REG = 10, B1 = 11, B2 = 12, B3 = 13, B4 = 14, B5 = 15;
const FOE = [
  { n: 'gro', hp: 20, r: .36, v: 2.3, dmg: 9, c: 1, g: 1 },
  { n: 'cra', hp: 34, r: .45, v: 1.6, dmg: 9, c: 2, g: 2 },
  { n: 'gad', hp: 62, r: .55, v: 1.35, dmg: 12, c: 3, g: 3 },
  { n: 'bel', hp: 55, r: .55, v: 1.7, dmg: 16, c: 3, g: 3 },
  { n: 'bou', hp: 46, r: .5, v: 1.25, dmg: 10, c: 3, g: 2 },
  { n: 'mor', hp: 44, r: .5, v: .7, dmg: 14, c: 3, g: 3 },
  { n: 'tis', hp: 40, r: .42, v: 1.5, dmg: 6, c: 3, g: 4 },
  { n: 'thi', hp: 150, r: .45, v: 4.3, dmg: 0, c: 9, g: 10 },
  { n: 'bet', hp: 9999, r: .95, v: 3.35, dmg: 22, c: 9, g: 0 },
  { n: 'tot', hp: 130, r: .8, v: 0, dmg: 12, c: 9, g: 8 },
  { n: 'reg', hp: 60, r: .45, v: 0, dmg: 10, c: 9, g: 6 },
  { n: 'b1', hp: 1150, r: 1.35, v: 1.1, dmg: 18, c: 99, g: 60 },
  { n: 'b2', hp: 720, r: .85, v: 2.0, dmg: 14, c: 99, g: 40 },
  { n: 'b3', hp: 1080, r: 1.4, v: 0, dmg: 16, c: 99, g: 90 },
  { n: 'b4', hp: 1900, r: 1.25, v: 2.5, dmg: 20, c: 99, g: 100 },
  { n: 'b5', hp: 2000, r: .45, v: 3.4, dmg: 14, c: 99, g: 150 },
];
const FPOOL = [[GRO, GRO, CRA, GAD], [GRO, CRA, BEL, GAD, BOU], [GRO, CRA, BEL, MOR_, TIS, GAD], [GRO, BOU, BEL, MOR_, GAD, TIS], [CRA, GRO, BEL, GAD, TIS, MOR_, BOU]];

/* armes : un écho garde l'arme que tu tenais quand il est né */
const WEAP = [
  { n: 'Éclats', d: 'Tir rapide sur le plus proche.', dmg: 10, cd: 23, rng: 6.4, v: 13 },
  { n: 'Lance', d: 'Traverse tout, de très loin.', dmg: 23, cd: 52, rng: 9.5, v: 21 },
  { n: 'Anneau', d: 'Part, revient, et coupe deux fois.', dmg: 12, cd: 50, rng: 5.6, v: 10 },
  { n: 'Gong', d: 'Onde autour de toi. Reste au contact.', dmg: 17, cd: 42, rng: 2.5, v: 0 },
];

/* pouvoirs de partie. m = niveaux ; w = poids */
const PW = {}; const POWERS = [
  ['multi', 'Éclat jumeau', ['Un projectile de plus.', 'Encore un projectile de plus.'], 7],
  ['rico', 'Ricochet', ['Chaque tir rebondit sur un autre ennemi.', 'Deux rebonds.'], 7],
  ['feu', 'Émail brûlant', ['Tes tirs enflamment.', 'Le feu brûle deux fois plus fort.', 'Le feu brûle trois fois plus fort.'], 9],
  ['givre', 'Engobe glacé', ['Tes tirs ralentissent de 30 %.', 'Ralentissent de 45 %.', 'Ralentissent de 55 %.'], 9],
  ['foudre', 'Arc', ['Un tir sur cinq lance un éclair sur 3 ennemis.', 'Éclairs deux fois plus forts.', 'Éclairs trois fois plus forts.'], 8],
  ['fil', 'Fil d’or', ['Un fil te relie à ton dernier écho et coupe ce qui le touche.', 'Le fil relie tous tes échos.', 'Le fil coupe bien plus fort.'], 10],
  ['cica', 'Cicatrice', ['Tes failles blessent l’ennemi au lieu de toi.', 'Failles deux fois plus fortes.'], 8],
  ['caril', 'Carillon', ['Quand le temps recommence, chaque corps lance une onde.', 'Ondes plus fortes.', 'Ondes encore plus fortes.'], 9],
  ['plus', 'Un de plus', ['Un écho de plus pour cette partie.'], 5],
  ['bris', 'Porcelaine vive', ['Un écho brisé explose.', 'L’explosion double.'], 8],
  ['unis', 'Unisson', ['Près d’un écho, vous tirez tous deux 50 % plus vite.', '90 % plus vite.'], 8],
  ['crois', 'Tir croisé', ['Un ennemi touché par deux corps subit 35 % de plus.', '60 % de plus.', '85 % de plus.'], 9],
  ['orbe', 'Tessons', ['Un tesson tourne autour de toi.', 'Deux tessons.', 'Trois tessons.'], 8],
  ['train', 'Sillage', ['Ta traînée de lumière brûle.', 'Celle des échos aussi.'], 8],
  ['garde', 'Vernis', ['Un coup annulé à chaque boucle.', 'Deux coups annulés.'], 7],
  ['soin', 'Or liquide', ['6 éliminations te réparent un peu.', 'Répare davantage.', 'Répare encore plus.'], 7],
  ['elan', 'Élan', ['Tu bouges 12 % plus vite.', 'Encore 12 %.'], 6],
  ['force', 'Tranchant', ['Dégâts +20 %.', 'Dégâts +40 %.', 'Dégâts +60 %.'], 8],
  ['cad', 'Cadence', ['Attaque 15 % plus rapide.', '30 % plus rapide.', '45 % plus rapide.'], 8],
  ['souv', 'Mémoire', ['Tu entres dans chaque salle avec un écho de la précédente.'], 6],
  ['perce', 'Pointe', ['Tes tirs traversent un ennemi.', 'Traversent deux ennemis.'], 6],
  ['rep', 'Réparation', ['Rend tout de suite 40 % de ta porcelaine.'], 0],
].map((p, i) => (PW[p[0]] = i, { k: p[0], n: p[1], d: p[2], m: p[2].length, w: p[3] }));
const NP = POWERS.length;
const FUS = [
  { a: PW.feu, b: PW.givre, n: 'Choc thermique', d: 'Un ennemi brûlé et gelé éclate.' },
  { a: PW.fil, b: PW.foudre, n: 'Toile d’orage', d: 'Le fil coupe deux fois plus et foudroie.' },
  { a: PW.cica, b: PW.caril, n: 'Kintsugi', d: 'Chaque nouvelle boucle te répare.' },
  { a: PW.orbe, b: PW.rico, n: 'Constellation', d: 'Tes échos ont aussi des tessons.' },
  { a: PW.unis, b: PW.crois, n: 'Chœur', d: 'Tes échos frappent aussi fort que toi.' },
];

/* améliorations permanentes : groupe, nom, effet par niveau */
const UPS = [
  { g: 0, n: 'Porcelaine', d: v => 100 + 20 * v + ' points de vie', c: [40, 90, 170, 280, 420] },
  { g: 0, n: 'Cape', d: v => 'Vitesse +' + 5 * v + ' %', c: [35, 80, 150, 250, 380] },
  { g: 0, n: 'Joints d’or', d: v => v > 4 ? 'Répare 30 % par salle, et te relève une fois' : 'Répare ' + (10 + 4 * v) + ' % après chaque salle', c: [45, 95, 180, 300, 520] },
  { g: 1, n: 'Tranchant', d: v => 'Dégâts +' + 15 * v + ' %', c: [40, 90, 170, 280, 420] },
  { g: 1, n: 'Cadence', d: v => 'Attaque +' + 8 * v + ' %', c: [40, 90, 170, 280, 420] },
  { g: 1, n: 'Arsenal', d: v => ['Éclats seulement', 'Débloque la Lance', 'Débloque l’Anneau', 'Débloque le Gong', 'Toutes les armes +15 %', 'Choisis un pouvoir en entrant'][v], c: [60, 120, 200, 300, 450] },
  { g: 2, n: 'Nombre', d: v => 2 + v + ' échos', c: [120, 320, 700] },
  { g: 2, n: 'Voix', d: v => 'Les échos frappent à ' + (45 + 11 * v) + ' % de ta force', c: [40, 90, 170, 280, 420] },
  { g: 2, n: 'Présence', d: v => 'Échos : ' + (30 + 16 * v) + ' points de vie', c: [35, 80, 150, 250, 380] },
];
const GRP = ['Toi', 'Tes armes', 'Tes échos'];

if (typeof module !== 'undefined') module.exports = { LOOP, DT, CH, ROOMS, BOSSN, POOL, NROOMS, MODS, FOE, FPOOL, WEAP, POWERS, PW, NP, FUS, UPS, GRP };
