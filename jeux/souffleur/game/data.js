'use strict';
/* Le Souffleur - contenu : créatures, clients, nuits, améliorations. Aucune logique ici. */
/* l : longueur du premier gabarit ; b : bosses [position 0-1 depuis la canne, demi-hauteur, rayon] ; base : rayon entre les bosses */
const SPECIES = [
  { n: 'Poisson-lune', l: 3.9, base: .8, b: [[.52, .50, 1.95]], p: 'Le verre résiste 15 % de plus avant de rompre.', d: 'Il se gonfle de fierté, et parfois un peu trop.', k: 'fin' },
  { n: 'Hibou', l: 4.7, base: .9, b: [[.58, .56, 1.6]], p: 'La fenêtre du détachement parfait est plus large.', d: 'Il te regarde travailler et ne dit rien. C’est déjà beaucoup.', k: 'win' },
  { n: 'Manchot', l: 5.0, base: .75, b: [[.74, .34, 1.85]], p: 'Le verre refroidit 20 % moins vite.', d: 'Frileux. Il dort contre le four.', k: 'cool' },
  { n: 'Libellule', l: 6.3, base: .82, b: [[.5, .7, .92]], p: 'La canne tourne 40 % plus fort.', d: 'Si légère que ton souffle suffit à la perdre.', k: 'spin' },
  { n: 'Méduse', l: 4.4, base: .7, b: [[.3, .34, 2.0]], p: 'Elle éclaire : le gabarit reste visible dans le noir.', d: 'Elle flotte dans l’air comme si elle n’avait rien remarqué.', k: 'lamp' },
  { n: 'Tortue', l: 2.7, base: .9, b: [[.52, .52, 2.55]], p: 'La bougie dure 20 secondes de plus.', d: 'Elle a tout son temps et t’en prête un peu.', k: 'time' },
  { n: 'Abeille', l: 5.0, base: .72, b: [[.27, .24, 1.42], [.74, .25, 1.5]], p: 'Un quart d’éclats en plus.', d: 'Elle butine les étincelles.', k: 'coin' },
  { n: 'Chat', l: 5.0, base: .74, b: [[.24, .19, 1.1], [.69, .32, 1.8]], p: 'La première casse de la nuit est rattrapée.', d: 'Il pousse les autres du bord de l’étagère. Avec soin.', k: 'life' },
  { n: 'Poulpe', l: 4.9, base: .72, b: [[.31, .3, 1.85], [.8, .19, 1.05]], p: 'Ton souffle est 20 % plus fort.', d: 'Huit bras, aucune patience.', k: 'blow' },
  { n: 'Chenille', l: 6.2, base: .74, b: [[.18, .16, 1.2], [.5, .16, 1.3], [.82, .16, 1.2]], p: 'Une casse ne coupe la série que de moitié.', d: 'Elle attend de devenir autre chose. Toi aussi.', k: 'combo' },
  { n: 'Clochette', l: 4.7, base: .78, b: [[.88, .32, 1.95], [.45, .5, 1.15]], p: 'Les caprices rapportent moitié plus.', d: 'Elle tinte quand quelqu’un pense à toi.', k: 'whim' },
  { n: 'Baleine', l: 6.0, base: .62, b: [[.46, .36, 1.7]], p: 'Le four réchauffe 40 % plus vite.', d: 'La plus petite baleine du monde. Elle ne le sait pas.', k: 'heat' },
  // secrètes : dues à la manière, pas à la commande
  { n: 'Cygne', l: 6.6, base: .62, b: [[.8, .2, 1.75]], p: 'Le verre trop chaud coule moins.', d: 'Tout en cou.', k: 'sag', s: 'Un très long col, un ventre tout en bas.' },
  { n: 'Dragon', s: 'Détache une pièce encore blanche de chaleur, au moins en ×2.', p: 'Les pièces ×3 rapportent un tiers de plus.', d: 'Il est né trop chaud et ne s’est pas excusé.', k: 'big' },
  { n: 'Renard de givre', s: 'Détache une pièce presque froide, au moins en ×2.', p: 'Souffler froid fend le verre moitié moins vite.', d: 'Il est né juste avant qu’il ne soit trop tard.', k: 'cold' },
  { n: 'Phénix', s: 'Juste après une casse, réussis une pièce ×3.', p: 'Chaque casse double la valeur de la pièce suivante.', d: 'Il se souvient d’avoir été brisé. C’est de là que vient sa lumière.', k: 'ash' },
];
/* couleurs : teinte du verre, poids de tirage, valeur, prix */
const COLORS = [
  { n: 'Eau', c: [.66, .93, .95], v: 1, p: 0 },
  { n: 'Ambre', c: [1, .70, .26], v: 1.15, p: 90 },
  { n: 'Cobalt', c: [.27, .47, 1], v: 1.3, p: 250 },
  { n: 'Émeraude', c: [.22, .88, .52], v: 1.45, p: 520 },
  { n: 'Rubis', c: [1, .25, .32], v: 1.65, p: 950 },
  { n: 'Améthyste', c: [.72, .42, 1], v: 1.85, p: 1500 },
  { n: 'Or blanc', c: [1, .90, .62], v: 2.2, p: 2300 },
  { n: 'Aurore', c: [.95, .62, .86], v: 2.6, p: 3300 },
];
/* clients : w = caprice */
const CLIENTS = [
  { n: 'L’Enfant au bonnet', w: '', t: ['Je veux {un}. Je lui ai déjà trouvé un nom.', 'Tu peux faire {un} ? Il fait noir dans ma chambre.', '{Un}, mais gentil.'] },
  { n: 'La Comtesse de Porcelaine', w: 'vite', c: 'Elle n’attend que 24 secondes', t: ['{Un}. Mon carrosse chauffe.', 'Vite, {un}, avant que mon thé refroidisse.'] },
  { n: 'Le Scaphandrier', w: 'eau', c: 'Sous l’eau, le verre remonte', t: ['{Un} pour ma cabine. Il faut le souffler dans la mer.', 'En bas, il n’y a personne. Alors {un}.'] },
  { n: 'Le Fantôme', w: 'noir', c: 'Dans le noir, fie-toi à la lueur', t: ['{Un}. Éteins, s’il te plaît. Je suis timide.', 'J’avais {un}, de mon vivant.'] },
  { n: 'Le Nuage', w: 'vent', c: 'Le vent penche le verre : fais tourner', t: ['{Un} ! Pardon pour le courant d’air.', 'J’ai soufflé sur {un}. Il m’en faut un autre.'] },
  { n: 'L’Horloger', w: 'beat', c: 'Ton souffle ne porte que sur le battement', t: ['{Un}. En mesure, je vous prie.', 'Il me manque {un} pour que midi sonne.'] },
  { n: 'La Bibliothécaire', w: 'chut', c: 'Souffle par petites bouffées', t: ['{Un}. Et sans bruit.', 'Page 212, il devrait y avoir {un}.'] },
  { n: 'Le Géant', w: 'gros', c: 'Deux fois plus de verre', t: ['{Un}. Taille normale. La mienne.', 'J’ai marché sur {un}. Je m’en veux.'] },
];
const ART = ['un poisson-lune', 'un hibou', 'un manchot', 'une libellule', 'une méduse', 'une tortue', 'une abeille', 'un chat', 'un poulpe', 'une chenille', 'une clochette', 'une baleine'];
/* nuits : but = clients contentés ; sp = créatures commandées ; cl = clients ; new = client vedette */
const NIGHTS = [
  { n: 'Premier souffle', t: 'Le vieux maître est parti ce matin. Il a laissé le four allumé et un mot : « Souffle. »', goal: 2, sp: [0, 1], cl: [0] },
  { n: 'Le verre coule', t: 'Chaud, le verre s’allonge tout seul. Laisse-le faire quand il le faut.', goal: 4, sp: [0, 1, 2, 3], cl: [0] },
  { n: 'La porte s’ouvre', t: 'On a vu de la lumière. Les premiers vrais clients arrivent, avec leurs caprices.', goal: 6, sp: [0, 1, 2, 3, 4], cl: [0, 1], star: 1 },
  { n: 'Nuit de gel', t: 'Il gèle jusque dans l’atelier. Le verre refroidit vite, ne t’éloigne pas du four.', goal: 6, sp: [0, 2, 3, 4, 5], cl: [0, 1], rule: 'gel' },
  { n: 'Celui d’en bas', t: 'Des traces d’eau mènent à ta porte. Quelqu’un est venu de très loin, à pied.', goal: 5, sp: [1, 3, 4, 5, 6], cl: [0, 1, 2], star: 2 },
  { n: 'Lanternes éteintes', t: 'Les lanternes baissent quand il entre. Le verre chaud, lui, éclaire encore.', goal: 6, sp: [0, 2, 5, 6, 7], cl: [0, 2, 3], star: 3 },
  { n: 'Grand vent', t: 'La fenêtre ne ferme plus. Tourne la canne, ou tout penchera.', goal: 7, sp: [2, 4, 6, 7, 8], cl: [1, 3, 4], star: 4 },
  { n: 'En mesure', t: 'Son cœur fait tic, le tien fait tac. Il faudra vous accorder.', goal: 7, sp: [3, 5, 7, 8, 9], cl: [0, 4, 5], star: 5 },
  { n: 'Pleine lune', t: 'Les nuits de pleine lune, le verre pèse à peine et les couleurs rares sortent.', goal: 6, sp: [1, 4, 6, 9, 10], cl: [2, 5, 6], star: 6, rule: 'lune' },
  { n: 'Des pas énormes', t: 'Les pots tremblent sur l’étagère. Il a dû se baisser pour entrer.', goal: 7, sp: [0, 5, 7, 8, 11], cl: [3, 6, 7], star: 7 },
  { n: 'Tout le monde est là', t: 'La queue fait le tour de la place. Demain, le four s’éteindra : ils l’ont tous appris.', goal: 8, sp: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], cl: [0, 1, 2, 3, 4, 5, 6, 7], rule: 'fete' },
  { n: 'La dernière commande', t: 'Il ne reste qu’un peu de feu, un peu de verre, et ton souffle.', goal: 1, sp: [0], cl: [0], end: 1 },
];
const RULES = { gel: 'Nuit de gel : le verre refroidit plus vite', lune: 'Pleine lune : le verre est léger, les couleurs rares', fete: 'Jour de fête : clients pressés, éclats en plus', braise: 'Four ardent : tout chauffe plus fort', '': '' };
const UPS = [
  { n: 'Four', p: [60, 240, 700, 1700], v: ['Pierre froide', 'Fer forgé', 'Cuivre battu', 'Faïence bleue', 'Four solaire'], e: 'Le verre garde sa chaleur et la reprend plus vite' },
  { n: 'Canne', p: [45, 200, 620, 1500], v: ['Tuyau rouillé', 'Acier', 'Cuivre', 'Laiton gravé', 'Or et nacre'], e: 'Souffle plus fort, verre plus fin avant la rupture' },
  { n: 'Outils', p: [55, 220, 660, 1600], v: ['Mains nues', 'Pinces', 'Mailloche', 'Cisailles d’argent', 'Trousse du maître'], e: 'La forme s’ajuste seule au gabarit, le geste final est plus large' },
  { n: 'Atelier', p: [75, 280, 820, 2000], v: ['Remise', 'Atelier', 'Belle échoppe', 'Verrière', 'Palais de verre'], e: 'Bougie plus longue, clients plus généreux' },
];
const INCIDENTS = {
  flamme: 'Retour de flamme ! Le verre chauffe', froid: 'Courant d’air glacé', chat: 'Le chat a sauté sur la canne : fais tourner',
  pepite: 'Une pépite rare ! Glisse le doigt dessus', panne: 'Les lanternes s’éteignent', bulle: 'Une bulle d’air : touche-la vite', change: 'Il a changé d’avis',
};
if (typeof module !== 'undefined') module.exports = { SPECIES, COLORS, CLIENTS, ART, NIGHTS, RULES, UPS, INCIDENTS };
