'use strict';
/* Ce qui reste - récit et énigmes. S = état du joueur : S.l (mensonges : 'r' rendu, 't' tu), S.d (souvenirs réparés), S.h (hypothèse de l'écluse).
   Caméra des dioramas : projection orthographique, x vers la droite-avant, y vers la droite-arrière, z vers le haut. */
const REGARD = 'vue', NEZ = 'odeur', VOIX = 'voix', LETTRE = 'lettre';
const LECTURES = {
  vue: { n: 'Regarder', d: "Touche ce qui brille. Chaque chose vue devient un indice." },
  odeur: { n: 'Sentir', d: "Suis les volutes. Une odeur suffit parfois à dater une soirée." },
  voix: { n: 'Écouter', d: "Quelqu'un raconte. Demande-toi toujours d'où il parle." },
  lettre: { n: 'Lire', d: "Une lettre dit deux choses : ce qui est écrit, et à qui." },
};
/* chaque mensonge de Suzanne cache une blessure. faux : ce qu'elle raconte ; vrai ; mal : ce qui lui fait mal ; r / t : dire la vérité ou garder sa version ; rE / tE : ce que ça change pour elle */
const MENSONGES = {
  tarte: { n: "La tarte du dimanche", faux: "Elle faisait cette tarte elle-même, de tête.", vrai: "Elle l'achetait chez Bertin. La vraie recette était celle de Lucie, et Lucie est partie avec.", mal: "Elle a menti pour ne pas avoir à parler de Lucie. Chaque dimanche, il fallait sourire.", r: "Lui parler du carton Bertin", rE: "Elle pourra parler de Lucie. Elle perdra la recette dont elle est si fière.", t: "Lui laisser sa recette", tE: "Elle restera fière. Lucie restera un nom qu'on ne dit pas à table." },
  ecluse: { n: "L'écluse", faux: "Lucie se noyait. Suzanne a sonné la cloche et l'a sauvée.", vrai: "C'est Suzanne qui se noyait. Lucie, six ans, a sonné la cloche.", mal: "Lucie lui a sauvé la vie, et Suzanne lui a dit de ne jamais revenir. C'était trop lourd : elle a inversé les rôles.", r: "Lui dire que Lucie l'a sauvée", rE: "Elle comprendra pourquoi l'eau lui fait peur. Elle saura aussi qu'elle a chassé celle qui l'avait sauvée.", t: "Lui laisser le beau rôle", tE: "Elle gardera son plus beau souvenir, le jour où elle a été courageuse. L'eau lui fera toujours peur." },
  atelier: { n: "La naissance de Claire", faux: "Elle a mis Claire au monde.", vrai: "C'est Lucie qui a mis Claire au monde. Suzanne et Henri l'ont élevée comme leur fille.", mal: "Depuis soixante ans, elle a peur que Claire l'apprenne et ne l'appelle plus maman.", r: "Lui dire que tu sais, et que tu l'aimes pareil", rE: "Elle ne portera plus ce secret toute seule. Mais elle saura, chaque jour, que quelqu'un pourrait le dire à Claire.", t: "Lui laisser son accouchement", tE: "Elle restera la seule mère de Claire. La peur reviendra la nuit, et elle n'aura personne à qui en parler." },
  quai: { n: "Le départ de Lucie", faux: "Lucie est partie sans se retourner.", vrai: "Lucie devait revenir au bout d'un an. Suzanne lui a dit : « Ne reviens pas. »", mal: "Elle a chassé sa sœur pour garder l'enfant. Elle ne se l'est jamais pardonné.", r: "Lui rappeler ce qu'elle a dit", rE: "Elle pourra enfin le regretter tout haut. Mais elle réentendra sa phrase, et ça lui fera mal.", t: "Dire que Lucie est partie d'elle-même", tE: "Elle n'aura plus à réentendre sa phrase. Mais elle en voudra toujours à Lucie, qui n'a rien fait." },
  factures: { n: "Les fausses lettres", faux: "Sa mère a cru, jusqu'au bout, qu'elle lui lisait les lettres de Lucie.", vrai: "Hélène avait tout deviné. Elle n'a rien dit, pour ne pas blesser Suzanne.", mal: "Elle croit que sa mère est morte trompée, par sa faute.", r: "Lui montrer le ruban d'Hélène", rE: "Elle saura que sa mère ne lui en voulait pas. Elle saura aussi qu'Hélène a attendu une vraie lettre jusqu'à sa mort.", t: "Ranger le ruban sans rien dire", tE: "Elle gardera ces soirées où sa mère s'endormait contente. Elle gardera aussi sa honte." },
  octobre: { n: "La mort d'Henri", faux: "Henri est mort en allant au marché.", vrai: "Henri partait chercher Lucie. Il rentrait une semaine plus tard.", mal: "Ils venaient de se disputer. Elle croit qu'il la quittait, et que sa colère l'a tué.", r: "Lui donner le mot d'Henri", rE: "Elle saura qu'il l'aimait et qu'il revenait. Elle saura aussi qu'il est mort en réparant ce qu'elle avait fait.", t: "Lui laisser le marché et les dahlias", tE: "Elle gardera un mari parti lui chercher des fleurs. Tout au fond, elle croira toujours qu'il la quittait." },
};
const r = (S, k) => S.l[k] === 'r';

/* ------------------------------------------------------------------ les souvenirs */
const ROOMS = [
{ id: 'cuisine', but: ["« C'était l'été 74. À table, il y avait Claire, et Général, l'oie. »", "Une oie assise à table, c'est peu probable. Et sous son portrait, il est écrit : 1948 - 1958. On était en 1974.", "La cuisine n'a pas changé. Devant un objet, un détail juste revient à Suzanne. Et parfois à toi : tu as grandi ici.", "Touche ce qui brille pour récolter les indices. Puis remets chacun à la place qu'il avait vraiment."],
  q: "Que cache la tarte du dimanche ?", win: 0, bg: 'cuisine', an: '16 juin 1974', t: 'La cuisine, un dimanche', need: [], fond: ['#f7d98b', '#e9a55c'], sombre: 0, regle: "L'oie n'a rien à faire là. Et les autres, où étaient-ils ?", mode: 'Remettre en place',
  intro: [["C", "Raconte-moi un dimanche ici."], ["S", "L'été 74. Tout le monde venait pour ma tarte. Henri, maman, et Claire, ta mère. Elle avait douze ans."], ["S", "Et Général, sur le tabouret, qui attendait sa part."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Henri venait manger le dimanche.", "C'est son mari. Il habitait là."], ["Une oie attendait sa part sur un tabouret.", 1], ["Claire avait douze ans.", "Elle est née en 1962. En 1974, douze ans : le compte est bon."]]], ["N", "Général, c'est son oie. Enfant, tu adorais cette histoire. L'oie grandissait à chaque fois."], ["C", "Une oie, assise à table ? Ça m'étonnerait, mamie."], ["S", "Elle se tenait très bien."], ["N", "Au mur, il y a un dessin d'enfant : une très grosse oie. Dessous, à l'encre : « Général, 1948 - Noël 1958 ». Seize ans avant ce dimanche-là."], ["S", "Ah. Alors qui était sur le tabouret ?"], ["N", "Elle ne ment pas, elle mélange. Montre-lui la cuisine, objet par objet : un détail juste lui reviendra. Et à toi aussi, car tu as grandi ici."]],
  steps: [
    { vif: 1, type: 'place', pieces: ['henri', 'claire', 'helene', 'tarte', 'oie'], lecture: 'vue', consigne: "Fais glisser chacun à la place qu'il avait vraiment.",
      slots: { fen: { o: 'h', p: [-1.5, -.7, .52], n: 'le tabouret de la fenêtre' }, porte: { o: 'k', p: [1.35, 1.35, .52], n: 'le tabouret de la porte' }, buffet: { p: [-.75, 1.45, .52], n: 'le tabouret du buffet' }, table: { p: [.1, -.1, .98], n: 'la table' }, rebord: { p: [-2.36, -.65, 1.42], n: 'le rebord de la fenêtre' }, hors: { hors: 1, n: 'hors du souvenir', cap: 5 } },
      init: { oie: 'fen', tarte: 'table', henri: 'buffet', claire: 'hors', helene: 'hors' },
      clues: [
        { id: 'k1', k: REGARD, p: [-2.4, -.65, 2.3], d: "Suzanne, devant la fenêtre", t: "« Maman voyait déjà mal. Elle disait : mets-moi au soleil, que j'aie au moins ça. »", test: a => a.helene === 'fen', why: "Le soleil n'entre que par la fenêtre. Hélène était assise juste dessous.", rep: "« Au soleil, elle s'endormait avant le fromage. »" },
        { id: 'k2', k: REGARD, p: [1.3, 2.4, 1.6], d: "Suzanne, devant la porte", t: "« Un facteur, ça part tôt. Henri s'asseyait toujours contre la porte. »", test: a => a.henri === 'porte', why: "Henri va sur le tabouret de la porte.", rep: "« Toujours prêt à partir, celui-là. »" },
        { id: 'k3', k: REGARD, p: [-.8, 2.2, 1.5], d: "Ton souvenir", t: "Ta mère te donnait des cerises de ce bocal, sans se lever. « C'était déjà ma place quand j'étais petite. »", test: a => a.claire === 'buffet', why: "Le bocal est sur le buffet : Claire était assise à portée de main.", rep: "« Et les noyaux dans le tiroir. Je les ai comptés. »" },
        { id: 'k4', k: REGARD, piece: 'tarte', d: "Suzanne, devant la tarte", t: "« Une tarte, ça refroidit à l'air. Jamais sur la table. »", test: a => a.tarte === 'rebord', why: "De l'air, il y en a au rebord de la fenêtre.", rep: "« Voilà. Et on n'y touche pas avant le café. »" },
        { id: 'k5', k: REGARD, p: [-2.45, 1.4, 2.1], d: "Écrit sous le dessin", t: "« Général, 1948 - Noël 1958. » Ce dimanche-là, c'était en 1974.", test: a => a.oie === 'hors', why: "L'oie était morte depuis seize ans. Fais-la glisser hors du souvenir, sur l'étagère du bas.", rep: "« Pauvre Général. Il n'aimait même pas la tarte. »" },
      ],
      ok: "La lumière revient. Hélène ferme les yeux, face au soleil. L'oie s'en va, vexée." },
    { type: 'paire', consigne: "Suzanne parle de sa tarte. Touche ce qu'elle dit, puis l'objet qui prouve le contraire.",
      cartes: [{ id: 'a', t: "Suzanne dit : « Ma tarte ? Elle sort du four ! »" }, { id: 'b', t: "Les cerises viennent du jardin d'Hélène." }, { id: 'c', t: "Ton souvenir : enfant, tu rangeais les poêles dans ce four. Tu ne l'as jamais vu allumé." }, { id: 'd', t: "Suzanne a mis la table dès le matin." }, { id: 'e', t: "Une ficelle dorée de pâtissier, nouée au placard." }],
      bon: [['a', 'c'], ['a', 'e']], aide: ["Une tarte qui sort du four suppose un four qui a servi.", "Regarde ce que contient le four."],
      appris: "Suzanne achetait sa tarte, et elle l'a caché à tout le monde pendant des années.",
      ok: "Dans le placard, un carton plié en quatre. « Pâtisserie Bertin, rue du Port. »" },
    { type: 'choix', lie: 'tarte',
      avant: [["N", "Tu poses le carton sur ses genoux. Suzanne arrête de sourire."], ["S", "Où tu as trouvé ça ?", "t"], ["C", "Dans le placard. La tarte venait de chez Bertin."], ["S", "Avant, c'est Lucie qui la faisait. Quand elle est partie, j'ai essayé. Trois fois. Ce n'était jamais la sienne."], ["C", "Et tu n'as rien dit à personne."], ["S", "Il aurait fallu dire pourquoi. Il aurait fallu parler d'elle."], ["N", "Dans dix minutes, elle aura oublié cette conversation. Il lui restera ce que tu vas lui répéter : la vérité, ou sa version à elle."]] },
  ],
  apres: S => (r(S, 'tarte') ? [["S", "Bertin. Vingt-deux francs. Le secret, c'était d'enlever l'étiquette."], ["C", "Et celle de Lucie, elle était comment ?"], ["S", "Meilleure."], ["N", "Elle a dit ça très vite, puis elle a souri. On dirait que ça lui a fait du bien."]] : [["S", "Le secret, c'est la pointe de cannelle."], ["C", "Tu me donneras la recette ?"], ["S", "Jamais. Il faut bien que vous reveniez."], ["N", "Elle sourit, toute fière. Tu glisses le carton au fond d'un sac."]]).concat([["C", "Mais c'est qui, Lucie ?"], ["N", "Elle ne répond pas. Elle regarde par la fenêtre, du côté du canal."]]) },

{ id: 'ecluse', but: ["« Lucie se noyait. J'ai sonné la cloche. Elle était grande comme un pouce. »", "Sur une photo du même été, Lucie est bien plus grande qu'un pouce. Et Général n'est pas une oie : c'est un pigeon. Suzanne, enfant, voyait tout trop grand ou trop petit.", "Les photos de 1950, les marques au crayon sur le mur, et le journal de l'époque.", "Rends à chacun sa vraie taille. Tu sauras alors qui pouvait attraper la corde de la cloche."],
  q: "Qui est Lucie ?", win: 1, bg: 'ecluse', an: '20 août 1950', t: "L'écluse, vue d'en bas", need: ['cuisine'], fond: ['#a9dcc6', '#4f9f98'], regle: "Suzanne avait onze ans. Dans son souvenir, plus personne n'a la bonne taille.", mode: 'Remettre à l\'échelle',
  intro: [["N", "Au bout du jardin, il y a le canal. Suzanne a grandi à l'écluse. Son père, Marcel, était l'éclusier."], ["C", "Lucie, c'est qui ?"], ["S", "Ma petite sœur. Elle est tombée dans l'écluse. J'ai sonné la cloche, papa l'a repêchée."], ["S", "Elle était grande comme un pouce. Papa, comme une maison. Et l'oie me regardait dans les yeux."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Son père l'a repêchée.", "Marcel était éclusier. L'eau, c'était son métier."], ["Suzanne habitait au bord du canal.", "La maison de l'éclusier est toujours là, au bout du jardin."], ["Une petite fille grande comme un pouce.", 1]]], ["N", "Dans l'album, une photo de cet été-là. Deux filles, une caisse. Et à leurs pieds, un pigeon blanc."], ["C", "Mamie, Général, c'était un pigeon ?"], ["S", "C'était une oie. Enfin, il était très grand."], ["N", "Elle avait onze ans. À cet âge-là, on voit tout trop grand ou trop petit, et le souvenir reste comme ça."], ["N", "Rends à chacun sa vraie taille, avec les photos et les marques sur le mur. Tu sauras alors qui pouvait attraper la corde de la cloche."]],
  steps: [
    { vif: 1, type: 'echelle', pieces: ['marcel', 'suz11', 'luc6', 'oie', 'caisse'], consigne: "Fais glisser quelqu'un vers le haut ou vers le bas pour changer sa taille.",
      pos: { marcel: [-1.2, .75, 0], suz11: [2.05, -.7, 0], luc6: [2.05, .75, 0], oie: [-1.75, -1.55, 0], caisse: [-.55, -.55, 0] }, init: { marcel: 6, suz11: 6, luc6: 1, oie: 5, caisse: 4 }, 
      clues: [
        { id: 'e1', k: REGARD, p: [-1.75, 1.9, 1.75], d: "Sur place, la porte de la maison", t: "Le haut de la porte est à 6 traits. La casquette de Marcel le touchait.", test: a => a.marcel === 6, why: "Marcel mesure 6 traits, comme la porte.", rep: "« Papa se cognait à cette porte tous les matins. »" },
        { id: 'e2', k: REGARD, p: [-.9, 1.9, .8], d: "Au crayon, sur le mur", t: "« Suzanne, août 50 : deux traits de moins que papa. »", test: a => a.suz11 === a.marcel - 2, why: "6 moins 2. Suzanne mesure 4 traits.", rep: "« J'étais grande pour mon âge. »" },
        { id: 'e3', k: REGARD, piece: 'caisse', d: "Sur la photo de 1950", t: "Lucie est debout sur la caisse. Elle est exactement aussi haute que sa sœur.", test: a => a.luc6 + a.caisse === a.suz11, why: "La taille de Lucie plus celle de la caisse font la taille de Suzanne.", rep: "« Elle trichait. Elle montait sur la caisse. »" },
        { id: 'e4', k: REGARD, piece: 'oie', d: "Sur une autre photo de 1950", t: "Général est perché sur la caisse. Il arrive au menton de Lucie : un trait de moins qu'elle.", test: a => a.oie + a.caisse === a.luc6 - 1, why: "Général plus la caisse font un trait de moins que Lucie. Et avec la caisse, Lucie fait 4. Donc la caisse mesure 1 trait, et Lucie 3.", rep: "« Il se prenait pour un guetteur. »" },
        { id: 'e5', k: REGARD, p: [-1.75, .1, .5], d: "Au dos de la photo", t: "« Les filles, et Général, le pigeon de Marcel. » Un pigeon, c'est haut d'un trait.", test: a => a.oie === 1, why: "Fais rapetisser l'oie jusqu'à 1 trait : c'est un pigeon.", rep: "« C'est tout ? Il m'avait paru plus imposant. »" },
      ],
      ok: "Chacun a repris sa taille. L'oie n'était qu'un pigeon. Marcel remet sa casquette et se cogne à la porte." },
    { type: 'place', pieces: ['suz11', 'luc6', 'caisse'], fixe: { marcel: [-1.2, .75, 0], oie: [-1.75, -1.55, 0] }, mesures: { marcel: 6, suz11: 4, luc6: 3, oie: 1, caisse: 1 }, consigne: "L'une des sœurs était dans l'eau, l'autre a sonné la cloche. Qui, et comment ?",
      slotsOf: p => p === 'caisse' ? ['cloche0', 'berge0'] : ['eau', 'cloche'],
      slots: { eau: { p: [.62, -.8, -.75], n: "dans l'eau", eau: 1 }, cloche: { p: [-.55, -1.75, 0], n: 'sous la cloche' }, cloche0: { p: [-.55, -1.75, 0], n: 'sous la cloche', sol: 1 }, berge0: { p: [2.05, -.7, 0], n: 'sur la berge', sol: 1 } },
      init: { suz11: null, luc6: null, caisse: 'berge0' },
      clues: [
        { id: 'h1', k: REGARD, p: [-.55, -1.75, 2.1], d: "Sur place, la cloche", t: "La corde pend à 4 traits du sol. Il faut mesurer 4 traits pour l'attraper.", test: a => a.suz11 === 'cloche' || a.caisse === 'cloche0', why: "Suzanne attrape la corde debout. Lucie, seulement si la caisse est sous la cloche." },
        { id: 'h2', k: REGARD, p: [.62, .4, 0], d: "Dans le journal d'août 1950", t: "« Une des sœurs Aubry tombe à l'écluse. L'autre sonne la cloche, leur père accourt. » Aucun prénom.", test: a => (a.suz11 === 'eau') !== (a.luc6 === 'eau') && [a.suz11, a.luc6].includes('cloche'), why: "Place l'une dans l'eau, l'autre à la cloche. Deux versions tiennent : à toi de choisir la tienne." },
      ],
      hyp: a => a.suz11 === 'eau' ? 'L' : 'S',
      appris: "Suzanne avait une petite sœur, Lucie. En 1950, l'une des deux a failli se noyer et l'autre a donné l'alerte. On ne sait pas encore laquelle.",
      ok: (S, a) => a.suz11 === 'eau' ? "La scène tient. Mais rien ne dit que ça s'est passé comme ça. Il te manque une preuve." : "La scène tient, comme elle l'a toujours racontée. Mais il te manque une preuve." },
  ],
  apres: S => ( [['S', "J'ai eu une médaille."], ['C', "Maman ne m'a jamais dit que tu avais une sœur."], ['S', "Partie au Canada. Sans se retourner. Pas une lettre."], ['N', "Elle lisse sa jupe, deux fois. Elle fait ça quand elle récite."]]).concat([['N', "Une sœur, et personne ne t'en a rien dit. Pourquoi ?"]]) },

{ id: 'bal', but: ["« Le soir où j'ai rencontré Henri, il pleuvait et il faisait beau. J'étais en rouge. Non, en bleu. »", "Au fond de l'armoire, deux billets de bal : 14 juillet 1958 et 14 juillet 1961. Elle raconte deux soirs comme un seul.", "Les affaires gardées dans l'armoire. Certaines portent une date, d'autres rappellent un détail à Suzanne.", "Range chaque chose dans le bon soir. Tu verras qui portait la robe rouge."],
  q: "À qui est la robe rouge ?", win: 2, bg: 'bal', an: '14 juillet 1958 et 1961', t: 'Le bal du 14 juillet', need: ['ecluse'], fond: ['#e7a3b4', '#6d4a86'], sombre: 0, regle: "Deux soirs se sont mélangés. Sépare-les.", mode: 'Démêler',
  intro: [["N", "Dans l'armoire, deux robes sur le même cintre. Une bleue, une rouge."], ["C", "Elles sont à toi ?"], ["S", "Le soir où j'ai rencontré Henri, j'étais en rouge. Non, en bleu."], ["S", "Il pleuvait. Il faisait un temps splendide."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Il pleuvait et il faisait beau, le même soir.", 1], ["Elle a rencontré Henri au bal.", "C'est là qu'on rencontrait les gens, à l'époque."], ["Elle a gardé sa robe de bal.", "Elle est couturière. Elle garde tout."]]], ["N", "Sous les robes, deux billets de bal. « 14 juillet 1958 ». « 14 juillet 1961 »."], ["C", "Il y a eu deux bals, mamie. Tu les racontes comme un seul."], ["S", "C'est pour ça que j'avais si mal aux pieds."], ["N", "Henri, c'est ton grand-père. Sors les affaires de l'armoire, une par une, et regarde de quel soir elles viennent."]],
  steps: [
    { vif: 1, type: 'scinde', pieces: ['suzbleu', 'lucrouge', 'henri23', 'joris', 'oie', 'limonade', 'parapluie', 'disque', 'alliance'], A: '1958', B: '1961', lecture: 'odeur', consigne: "À gauche de la guirlande, 1958. À droite, 1961.",
      clues: [
        { id: 'b1', k: REGARD, piece: 'oie', d: "Écrit sous le dessin de la cuisine", t: "« Général, 1948 - Noël 1958. » En 1961, il n'était plus là.", test: a => a.oie === 'A', why: "Le pigeon est mort à Noël 1958. Il n'a pu venir qu'au premier bal.", rep: "« Il est venu à pied, derrière nous. »" },
        { id: 'b2', k: REGARD, piece: 'suzbleu', d: "Suzanne, devant la robe bleue", t: "« Général m'avait suivie. Il m'a volé un bouton pendant la valse ! »", test: a => a.suzbleu === a.oie, why: "La robe bleue et le pigeon étaient là le même soir.", rep: "« On n'a jamais retrouvé le bouton. »" },
        { id: 'b3', k: REGARD, piece: 'lucrouge', d: "Cousu dans l'ourlet, comme sur tes déguisements", t: "« Cousue par S. Morel. » Morel, c'est le nom de Suzanne depuis son mariage.", test: a => a.lucrouge === 'B', why: "Suzanne s'est mariée en mai 1959. Avant, elle signait Aubry. La robe rouge est donc de 1961.", rep: "« Lucie a tenu à ce que ce soit rouge. »" },
        { id: 'b4', k: REGARD, piece: 'alliance', d: "Gravé dans l'anneau", t: "« 2 mai 1959. » Le jour du mariage.", test: a => a.alliance === 'B', why: "Une alliance gravée en 1959 n'a pas pu danser en 1958.", rep: "« Elle est un peu serrée, maintenant. »" },
        { id: 'b5', k: NEZ, piece: 'henri23', d: "Suzanne, en sentant la gomina", t: "« Henri ! Il m'a marché sur les pieds. Je n'avais pas encore d'alliance. »", test: a => a.henri23 !== a.alliance, why: "Henri et l'alliance ne sont pas du même soir.", rep: "« Il comptait ses pas à voix haute. »" },
        { id: 'b6', k: NEZ, piece: 'parapluie', d: "Suzanne, en ouvrant le parapluie", t: "« Il a plu d'un coup. La robe rouge a déteint sur les planches. »", test: a => a.parapluie === a.lucrouge, why: "Il a plu le soir de la robe rouge.", rep: "« On a dansé quand même. »" },
        { id: 'b7', k: REGARD, piece: 'disque', d: "Suzanne, un disque à la main", t: "« À la première goutte, l'accordéoniste a filé. On a mis des disques. »", test: a => a.disque === a.parapluie, why: "Le tourne-disque va avec la pluie.", rep: "« Un disque rayé. Trois fois le même refrain. »" },
        { id: 'b8', k: REGARD, piece: 'limonade', d: "Suzanne, devant la limonade", t: "« Lucie avait quatorze ans. Limonade, point final. » Lucie est née en juin 1944.", test: a => a.limonade === 'A', why: "1944 plus 14 : la limonade est de 1958.", rep: "« Elle a fini mon verre en cachette. »" },
        { id: 'b9', k: NEZ, piece: 'joris', d: "Suzanne, en sentant le tabac", t: "« Joris, le marinier. Il n'a jamais vu Général. Un pigeon au bal, il s'en serait souvenu. »", test: a => a.joris !== a.oie, why: "Joris et le pigeon ne sont pas du même soir.", rep: "« Il sentait le voyage, celui-là. »" },
      ],
      appris: "La robe rouge était celle de Lucie. À dix-sept ans, elle a rencontré Joris, un marinier de passage.",
      ok: "La guirlande se dénoue. D'un côté, Suzanne en bleu, un garçon sur les pieds. De l'autre, Lucie en rouge, dix-sept ans, qui danse avec un marinier roux." },
  ],
  apres: S => [['S', "Un marinier. La péniche s'appelait l'Hirondelle."], ['C', "Il dansait avec Lucie ?"], ['S', "Elle dansait bien, Lucie. Trop."], ['C', "Et après ?"], ['S', "Après, la péniche est repartie. C'est leur métier."], ['N', "Elle fredonne une valse. Il manque des notes. Elle ne s'en rend pas compte."]] },

{ id: 'noel', but: ["« À Noël, papa était tout à gauche. La porte de la cuisine, tout à droite. »", "La porte de la cuisine est à gauche. Elle n'a jamais bougé. Suzanne regardait dans la glace : elle a tout retenu à l'envers.", "Ce que Suzanne revoit dans la glace, et ce dont ta mère se souvient.", "Remets chacun à la vraie table. Tu verras où était l'assiette en trop."],
  q: "Pour qui est l'assiette en trop ?", win: 3, bg: 'noel', cam: 'face', an: '24 décembre 1970', t: 'Noël dans la glace', need: ['bal'], fond: ['#d98b76', '#7c2f3c'], sombre: 1, regle: "En haut, ce qu'elle voit dans la glace. En bas, la table quand elle se retourne.", mode: 'Retourner',
  intro: [["N", "Dans le buffet, cinq assiettes tenues par une ficelle, et une sixième, à part."], ["S", "À Noël, je ne m'asseyais jamais. Papa était tout à gauche. La porte de la cuisine, tout à droite."], ["N", "Tu as fêté tous tes Noëls dans cette pièce. La porte de la cuisine est à gauche. Elle l'a toujours été."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Suzanne ne s'asseyait jamais.", "Ça, tu l'as toujours vu. Elle mange debout."], ["La porte de la cuisine était à droite.", 1], ["Son père était là.", "Marcel a vécu jusqu'en 1971. Il était bien là."]]], ["C", "Elle est de l'autre côté, mamie."], ["S", "Pas dans la glace. Je surveillais tout le monde dans la glace."], ["N", "Un miroir échange la gauche et la droite. Elle revoit bien cette table, mais à l'envers. Remets-la à l'endroit, et tu sauras où était la sixième assiette."]],
  steps: [
    { type: 'place', miroir: 1, pieces: ['marcel62', 'helene', 'henri', 'claire', 'assiette', 'tablier'], consigne: "Place chacun à la vraie table. Le miroir échange gauche et droite.",
      slots: { 1: { p: [-3.0, .55, .5], n: 'la 1re place' }, 2: { p: [-1.8, .55, .5], n: 'la 2e place' }, 3: { p: [-.6, .55, .5], n: 'la 3e place' }, 4: { p: [.6, .55, .5], n: 'la 4e place' }, 5: { p: [1.8, .55, .5], n: 'la 5e place' }, 6: { p: [3.0, .55, .5], n: 'la 6e place' } },
      init: { marcel62: 1, helene: 3, henri: 5, claire: 4, assiette: 6, tablier: 2 },
      clues: [
        { id: 'n1', k: REGARD, m: [-2.4, 3.6], d: "Suzanne, face à la glace", t: "« Dans la glace, papa était tout à gauche. »", test: a => +a.marcel62 === 6, why: "Tout à gauche dans le miroir, donc tout à droite à la vraie table." },
        { id: 'n2', k: REGARD, m: [2.4, 3.6], d: "Suzanne, face à la glace", t: "« Dans la glace, la porte de la cuisine est tout à droite. Ma chaise était contre la porte. Toujours vide. »", test: a => +a.tablier === 1, why: "À droite dans le miroir, donc à gauche à la vraie table : la chaise au tablier." },
        { id: 'n3', k: REGARD, piece: 'assiette', d: "Suzanne, la 6e assiette en main", t: "« Une de trop. Papa la mettait entre maman et lui. »", test: a => Math.abs(a.marcel62 - a.helene) === 2 && +a.assiette === (+a.marcel62 + +a.helene) / 2, why: "Marcel, l'assiette, Hélène : trois places qui se suivent." },
        { id: 'n4', k: VOIX, piece: 'claire', d: "Ta mère, qui passe avec un carton", t: "« Noël 70 ? J'avais huit ans. Mon papa était assis à ma main gauche. »", test: a => +a.henri === +a.claire + 1, why: "Claire est assise face à toi. Sa main gauche est à ta droite." },
      ],
      appris: "L'assiette en trop était pour Lucie. Depuis son départ, son père en mettait une à chaque Noël, au cas où elle rentrerait.",
      ok: "Dans la glace, six couverts pour cinq personnes. Personne ne parle de l'assiette vide." },
  ],
  apres: S => [["C", "L'assiette de trop, c'était pour qui ?"], ["S", "L'assiette du pauvre. Ça se fait."], ["C", "Et quelqu'un est venu ?"], ["S", "Papa la mettait. Moi, je la rangeais. On n'en a jamais parlé."], ["N", "Ce Noël-là, Lucie était partie depuis huit ans."], ["N", "Pour savoir pourquoi elle est partie, il faut remonter à 1962. L'année où ta mère est née."]] },

{ id: 'atelier', but: ["« Ta mère est née ici. Demande à la voisine, elle a tout vu. »", "Mlle Perrin était sur le palier. De là, on ne voit que deux coins de la pièce à la fois. Le reste, elle l'a deviné.", "Le récit de Mlle Perrin : juste pour ce qu'elle voyait, faux pour tout le reste. Et un détail que Suzanne tient du boulanger.", "Trouve d'où elle regardait. Garde ce qu'elle a pu voir, change le reste."],
  q: "Que s'est-il passé l'année où Claire est née ?", win: 4, bg: 'atelier', an: '9 avril 1962', t: "L'atelier, derrière la porte", need: ['noel'], fond: ['#efc0b4', '#b86a6e'], sombre: 0, regle: "Raconté par Mlle Perrin, la voisine. Ce qu'elle voit est vrai. Ce qu'elle ne voit pas est faux.", mode: 'Trouver le témoin',
  intro: [["C", "Et maman, elle est née ici ?"], ["S", "Dans l'atelier. Demande à Mlle Perrin, la voisine. Elle a tout vu."], ["N", "Mlle Perrin a quatre-vingt-dix ans et habite trois rues plus loin. Elle est ravie qu'on lui demande."], ["N", "« J'ai tout vu, du palier ! Suzanne au lit, Henri dans le fauteuil, Lucie à la fenêtre. »"], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Claire est née à la maison.", "En 1962, ça arrivait encore."], ["Mlle Perrin s'en souvient encore.", "Un bébé chez les voisins, ça ne s'oublie pas."], ["Du palier, elle a tout vu.", 1]]], ["N", "Enfant, tu jouais sous la machine à coudre. Tu t'en souviens : du palier, on ne voit que deux coins de la pièce. Jamais le lit et la fenêtre à la fois."], ["C", "Elle n'a pas pu tout voir, mamie."], ["S", "Ce qu'elle ne voit pas, elle le devine. Elle devine toujours de travers."], ["N", "Trouve l'endroit d'où elle regardait. Ce qu'elle voyait de là est vrai. Tout le reste est faux."]],
  steps: [
    { type: 'temoin', pieces: ['suz23', 'lucchemise', 'henri23', 'coussin', 'berceau'], lecture: 'voix', consigne: "Place Mlle Perrin sur le palier, puis chacun dans la pièce.",
      slots: { lit: { p: [-1.55, 1.5, .72], n: 'le lit' }, poele: { p: [1.45, 1.55, .06], n: 'devant le poêle' }, fenetre: { o: 'h', p: [-1.75, -.55, .06], n: 'la fenêtre' }, machine: { p: [.1, .1, 1.02], n: 'la machine à coudre' }, fauteuil: { o: 'k', p: [1.7, -.75, .5], n: 'le fauteuil' } },
      postes: { banc: { p: [.55, -3.05, 0], n: 'le banc', voit: ['machine', 'poele'] }, marches: { p: [-.72, -3.05, 0], n: "l'escalier", voit: ['fauteuil', 'lit'] }, serrure: { p: [2.05, -3.05, 0], n: 'la serrure', voit: ['fenetre', 'machine'] } },
      init: { temoin: 'marches', suz23: 'lit', henri23: 'fauteuil', lucchemise: 'fenetre', coussin: null, berceau: null },
      dits: [['suz23', 'lit', "« Suzanne au lit, la pauvre ! On ne voyait que ses cheveux. »"], ['henri23', 'fauteuil', "« Henri dans le fauteuil, blanc comme un linge. »"], ['berceau', 'poele', "« Le berceau devant le poêle, bien au chaud. »"], ['coussin', 'machine', "« Un gros coussin sur la machine. Drôle d'heure pour coudre. »"], ['lucchemise', 'fenetre', "« Et la Lucie à la fenêtre, à bayer aux corneilles ! »"]],
      clues: S => { const st = ROOM.atelier.steps[0]; return st.dits.map((d, i) => ({ id: 'd' + i, k: VOIX, d: 'Mlle Perrin', perrin: d[1], t: d[2], test: a => st.postes[a.temoin].voit.includes(d[1]) ? a[d[0]] === d[1] : a[d[0]] !== d[1],
          why: ["Si Perrin voit le lit, Suzanne y est. Si elle ne le voit pas, Suzanne n'y est pas.", "Même raisonnement pour le fauteuil : vu, donc vrai ; pas vu, donc faux.", "Le berceau dépend de ce que Perrin voit du poêle.", "Le coussin dépend de ce qu'elle voit de la machine.", "Lucie n'est à la fenêtre que si Perrin voit la fenêtre."][i] }))
        .concat([{ id: 'v1', k: REGARD, p: [-2.45, -.6, 1.7], d: "Suzanne, devant la fenêtre", t: "« Le boulanger d'en face m'en parlait encore l'été suivant. La moustache d'Henri à cette fenêtre, toute la matinée ! »", test: a => a.henri23 === 'fenetre', why: "Henri est à la fenêtre. Donc Perrin se trompe sur lui et sur Lucie : elle ne voit ni le fauteuil, ni la fenêtre. Il ne reste que le banc." }]); },
      appris: "Claire est l'enfant de Lucie et de Joris. Suzanne et Henri l'ont élevée comme leur fille. Pendant des mois, Suzanne a caché un coussin sous sa robe pour faire croire à un bébé.",
      ok: "Le paravent s'écarte. Dans le lit, c'est Lucie. Suzanne lui tient la main depuis le fauteuil. Le coussin posé sur la machine a deux rubans, pour le nouer à la taille." },
    { type: 'choix', lie: 'atelier',
      avant: [["N", "Tu lui dis ce que tu as compris. Elle regarde vers la porte, puis elle baisse la voix."], ["C", "Dans le lit, c'était Lucie."], ["S", "Dix-sept ans, pas mariée. À l'époque, on l'aurait montrée du doigt toute sa vie. Et l'enfant avec.", "t"], ["S", "Avec Henri, on n'arrivait pas à en avoir. Alors on a dit que le bébé était à moi."], ["C", "Et maman ?"], ["S", "Il ne faut pas lui dire. Elle ne m'appellerait plus maman."], ["N", "Ses mains tremblent. La nuit, elle se lève encore pour vérifier que l'atelier est fermé à clé."]] },
  ],
  apres: S => (r(S, 'atelier') ? [["S", "Elle me l'a mise dans les bras. Elle a dit : « Garde-la bien. »"], ["C", "Tu l'as bien gardée."], ["S", "Moi, je n'avais qu'un coussin. Trente-deux semaines de coussin.", "j"], ["N", "Elle rit et elle s'essuie les yeux. Depuis la mort d'Henri, elle ne pouvait en parler à personne."], ["N", "Dans ses souvenirs, Suzanne voyait Claire brune, comme Henri. La voilà rousse, comme Joris. Comme en vrai."]] : [["S", "Un accouchement facile. Henri a tourné de l'œil."], ["C", "Et Lucie ?"], ["S", "Lucie regardait par la fenêtre."], ["N", "Elle respire mieux. Cette nuit, elle se lèvera encore pour vérifier la porte."], ["N", "Dans ses souvenirs, Suzanne voit Claire brune, comme Henri. Ta mère est rousse depuis toujours."]]) },

{ id: 'quai', but: ["« Lucie est partie sans se retourner. » Puis elle recommence, et ce n'est plus pareil.", "Il pleut, puis il fait beau. L'horloge change d'heure. Ses quatre versions ne peuvent pas être vraies toutes les quatre.", "Ses quatre versions. Elle avoue changer deux détails à chaque fois. Et un ticket de quai, avec l'heure imprimée.", "Retrouve la vraie scène : celle qui diffère de chaque version par deux détails, exactement."],
  q: "Pourquoi Lucie est-elle partie ?", win: 5, bg: 'quai', an: '3 septembre 1962', t: 'Le quai, encore et encore', need: ['atelier'], fond: ['#b9c9dc', '#5d7490'], sombre: 0, regle: "Suzanne le raconte de quatre façons. Aucune des quatre n'est la bonne.", mode: 'Arrêter la boucle',
  intro: [["N", "Dans la poche d'un vieux manteau, un ticket de quai : 3 septembre 1962. Ta mère avait cinq mois."], ["N", "Tu te souviens des fins de vacances : elle ne t'accompagnait jamais sur le quai. Elle restait dans la voiture."], ["S", "Lucie est partie de la gare. Il faisait soleil."], ["C", "Et après ?"], ["S", "Lucie est partie de la gare. Il pleuvait."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Lucie est partie en train.", "Tu as le ticket de quai dans la main."], ["Les deux versions sont vraies.", 1], ["Suzanne était à la gare.", "Le ticket était dans la poche de son manteau."]]], ["S", "Quand je raconte, j'arrange toujours deux choses. Pas une de plus, ça se verrait."], ["N", "Elle recommence quatre fois. Dans chaque version, deux détails sont faux et trois sont vrais. En les comparant, tu peux retrouver ce qui s'est passé entre les deux sœurs."]],
  steps: [
    { type: 'boucle', lecture: null, consigne: "Remplis « Vrai ». Chaque version compte deux erreurs, pas une de plus.",
      traits: [{ id: 'heure', n: "L'horloge", opts: ['17 h 40', '17 h 20'] }, { id: 'temps', n: 'Le ciel', opts: ['Pluie', 'Soleil'] }, { id: 'bebe', n: 'Avant le départ, Claire est dans les bras de', opts: ['Lucie', 'Suzanne'] }, { id: 'lucie', n: 'Lucie', opts: ['Se retourne', 'Ne se retourne pas'] }, { id: 'mots', n: 'Suzanne dit', opts: ["« Ne reviens pas. »", "« Reviens vite. »", "« Écris-moi. »"] }],
      tours: [[0, 1, 0, 0, 1], [0, 0, 1, 1, 0], [1, 0, 0, 0, 2], [0, 0, 0, 1, 1]],
      clues: S => { const st = ROOM.quai.steps[0], ids = st.traits.map(t => t.id); return st.tours.map((t, i) => ({ id: 't' + i, tour: i, t: `Version ${i + 1} : deux détails faux exactement.`, test: a => ids.filter((x, j) => a[x] !== t[j]).length === 2, why: `Compare ta colonne à la version ${i + 1} : il doit y avoir deux différences, ni plus ni moins.` }))
        .concat([{ id: 'bil', k: REGARD, p: [.35, -.45, .1], d: "Imprimé sur le ticket de quai", t: "« 3 septembre 1962, 17 h 40. »", test: a => a.heure === 0, why: "L'heure est sûre : 17 h 40. La version 3 ment donc déjà une fois sur l'heure." }]); },
      appris: "Lucie partait un an au Canada, le temps que les gens arrêtent de parler. Suzanne lui a dit de ne jamais revenir. Elle avait peur qu'elle reprenne Claire.",
      ok: "Lucie a rendu Claire, puis elle est montée. Elle s'est retournée. Suzanne a dit : « Ne reviens pas. »" },
    { type: 'choix', lie: 'quai',
      avant: [["N", "Au loin, un train siffle. Suzanne se bouche les oreilles.", "t"], ["C", "Lucie s'est retournée, mamie. Et tu lui as parlé."], ["S", "Il y avait du bruit."], ["C", "Tu lui as dit : « Ne reviens pas. »"], ["S", "Elle partait pour un an, le temps que les gens se taisent. Mais elle serrait la petite si fort. J'ai cru qu'elle allait monter dans le train avec."], ["S", "J'ai gardé ma fille. Et je n'ai plus jamais eu de sœur."]] },
  ],
  apres: S => (r(S, 'quai') ? [["S", "Je l'ai dit tout bas. J'espérais que le train couvrirait.", "t"], ["C", "Et le train ?"], ["S", "Il a sifflé après."], ["N", "Elle pleure longtemps, sa main dans la tienne. Puis elle demande :"], ["S", "Tu crois qu'elle m'en veut ?", "j"]] : [["S", "Elle ne s'est même pas retournée."], ["C", "C'est long, soixante ans."], ["S", "On s'habitue à tout. Tu veux un biscuit ?"], ["N", "Elle ne tremble plus. C'est plus facile d'en vouloir à Lucie qu'à soi-même."]]) },

{ id: 'tournee', but: ["« Henri faisait la même tournée tous les jours. On réglait la pendule dessus. »", "Dans sa sacoche, un reçu du photographe, daté du 9 avril 1973. Le photographe n'était pas sur sa tournée.", "Bébert, son ancien collègue, au téléphone. Il l'a suivi ce jour-là.", "Trace le trajet d'Henri, rue par rue. Tu verras où il s'arrêtait, et pourquoi."],
  q: "Que faisait Henri le 9 avril ?", win: 6, bg: 'tournee', cam: 'haut', an: '9 avril 1973', t: 'La tournée du facteur', need: ['quai'], fond: ['#cfe3a0', '#7fae6a'], sombre: 0, regle: "Raconté au téléphone par Bébert, son ancien collègue. Trace la route d'Henri.", mode: 'Tracer',
  intro: [["N", "Au fond du placard, une sacoche de facteur. Celle d'Henri, ton grand-père, mort en 1989."], ["S", "La même tournée tous les jours. On réglait la pendule dessus."], ["N", "Dans la sacoche, un reçu du photographe. « 9 avril 1973 ». C'est le jour des onze ans de ta mère."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Henri était facteur.", "La sacoche est à son nom."], ["Il ne changeait jamais de route.", 1], ["On réglait la pendule sur lui.", "Un facteur ponctuel, ça existe."]]], ["C", "Et le photographe, il était sur sa tournée ?"], ["S", "Jamais de la vie. Demande à Bébert, son collègue. Il m'en a parlé une heure, à l'enterrement. Je regardais ses chaussures."], ["N", "Son numéro est encore dans le répertoire. Bébert décroche tout de suite. « Le 9 avril ? Il changeait de route tous les ans. En 73, je l'ai suivi ! »"], ["N", "Note ce qu'il te raconte et retrace le trajet. Tu sauras ce qu'Henri cachait."]],
  steps: [
    { vif: 1, type: 'chemin', noeudsN: 9, consigne: "Pars de la poste. Passe partout une seule fois, sans quitter les rues.",
      noeuds: { poste: { p: [-2.6, -1.9, 0], n: 'la poste' }, boulangerie: { p: [-2.7, .3, 0], n: 'la boulangerie' }, cafe: { p: [-1.6, 2.4, 0], n: 'le café' }, mairie: { p: [-.9, .1, 0], n: 'la mairie' }, ecole: { p: [.7, 2.5, 0], n: "l'école" }, photo: { p: [.8, .55, 0], n: 'le photographe' }, gare: { p: [3, 2, 0], n: 'la gare' }, ecluse: { p: [.5, -2, 0], n: "l'écluse" }, maison: { p: [2.7, -1.6, 0], n: 'la maison' } },
      rues: [['poste', 'boulangerie'], ['poste', 'mairie'], ['boulangerie', 'cafe'], ['boulangerie', 'mairie'], ['cafe', 'mairie'], ['cafe', 'ecole'], ['mairie', 'ecole'], ['mairie', 'photo'], ['ecole', 'photo'], ['photo', 'gare'], ['photo', 'ecluse'], ['gare', 'maison'], ['ecluse', 'maison'], ['gare', 'ecluse']],
      clues: [
        { id: 'r1', k: VOIX, p: [-2.6, -1.9, 1.2], d: "Bébert, au téléphone", t: "« On prenait le sac à la poste. Et le soir, chacun chez soi. »", test: a => a.path[0] === 'poste' && a.path[8] === 'maison', why: "La poste en premier, la maison en dernier.", rep: "Bébert : « Ça, c'est tous les jours pareil. »" },
        { id: 'r2', k: NEZ, p: [-2.7, .3, 1.2], d: "Bébert, au téléphone", t: "« Il commençait par les croissants. La mairie attendait. »", test: a => a.path.indexOf('boulangerie') < a.path.indexOf('mairie'), why: "La boulangerie passe avant la mairie.", rep: "Bébert : « Il en gardait un pour Claire. »" },
        { id: 'r3', k: VOIX, p: [-1.6, 2.4, 1.2], d: "Bébert, au téléphone", t: "« Le petit noir, seulement une fois les plis de la mairie signés. »", test: a => a.path.indexOf('mairie') < a.path.indexOf('cafe'), why: "La mairie passe avant le café.", rep: "Bébert : « Moi, c'était l'inverse. »" },
        { id: 'r4', k: VOIX, p: [.7, 2.5, 1.2], d: "Bébert, au téléphone", t: "« Il sortait de l'école avec une enveloppe et filait droit chez le photographe. »", test: a => a.path.indexOf('photo') === a.path.indexOf('ecole') + 1, why: "Le photographe vient juste après l'école, sans détour.", rep: "Bébert : « Là, j'ai commencé à me poser des questions. »" },
        { id: 'r5', k: VOIX, p: [3, 2, 1.2], d: "Bébert, au téléphone", t: "« Le tirage encore humide, il courait le poster au train. Un facteur qui poste une lettre ! »", test: a => a.path.indexOf('gare') === a.path.indexOf('photo') + 1, why: "La gare vient juste après le photographe.", rep: "Bébert : « Il courait ! Lui, il ne courait jamais. »" },
      ],
      appris: "Chaque année, en cachette de Suzanne, Henri envoyait à Lucie une photo de sa fille.",
      ok: "Chaque 9 avril, Henri faisait tirer en double une photo de Claire. Il l'envoyait à Montréal, à Lucie." },
  ],
  apres: S => [["S", "Bébert avait un lacet défait. Je n'ai retenu que ça."], ["C", "Il t'a parlé du Canada ?"], ["S", "Il m'a parlé d'un train. Tout le monde me parle de trains."], ["N", "Henri écrivait donc à Lucie. Il ne l'a jamais dit à Suzanne. Lui aussi gardait un secret."]] },

{ id: 'panne', but: ["« Maman était aveugle. Je lui lisais les lettres de Lucie. »", "Elle t'a juré que Lucie n'écrivait jamais. Et dans le tiroir, il n'y a que des factures et une lettre jamais ouverte.", "Suzanne récite encore ses lectures par cœur. Les papiers, eux, sont dans le tiroir : approche la bougie pour les lire.", "Compare les chiffres et les mots. Retrouve quel papier elle tenait à chaque lecture."],
  q: "Lucie n'a-t-elle vraiment jamais écrit ?", win: 7, bg: 'panne', an: '19 décembre 1978', t: 'La grande panne', need: ['quai'], fond: ['#3a2f45', '#15101f'], nuit: 1, regle: "Toute la France est dans le noir. Seule Hélène, aveugle, n'est pas gênée. Ton doigt est la bougie.", mode: 'Éclairer',
  intro: [["N", "Hélène, ton arrière-grand-mère, était devenue aveugle."], ["S", "Maman réclamait des nouvelles de Lucie. Alors je lui lisais ses lettres."], ["C", "Tu m'as dit que Lucie n'avait jamais écrit."], ["S", "Jamais. Pas une ligne."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Hélène demandait des nouvelles de Lucie.", "C'était sa fille. Bien sûr qu'elle en demandait."], ["Hélène ne pouvait pas lire elle-même.", "Elle était aveugle. Quelqu'un devait lire pour elle."], ["Suzanne lui lisait des lettres de Lucie.", 1]]], ["C", "Mais alors, tu lisais quoi ?"], ["N", "Tu ouvres le tiroir. L'électricité, les impôts, un catalogue, le dentiste. Et une enveloppe du Canada, jamais ouverte."], ["N", "Enfant, tu l'écoutais te lire des histoires. Elle inventait la moitié, en regardant les images."], ["S", "Je mettais le ton. Je les sais encore par cœur. Écoute."], ["N", "Elle récite quatre lectures, celles d'un soir de panne, en 1978. Compare-les aux papiers du tiroir : elle prenait ses idées dedans."]],
  steps: [
    { type: 'place', nuit: 1, pieces: ['edf', 'impots', 'catalogue', 'dentiste', 'lucie'], lecture: 'voix', consigne: "Quel papier tenait-elle pendant qu'elle « lisait » ? Range chaque enveloppe.",
      slots: { L1: { p: [-1.35, 1.55, 1.05], n: 'la 1re lecture', voix: 1 }, L2: { p: [-.3, 1.55, 1.05], n: 'la 2e lecture', voix: 2 }, L3: { p: [.75, 1.55, 1.05], n: 'la 3e lecture', voix: 3 }, L4: { p: [1.8, 1.55, 1.05], n: 'la 4e lecture', voix: 4 }, poche: { p: [1.55, -1.3, .9], n: 'la poche du tablier' } },
      init: { edf: null, impots: null, catalogue: null, dentiste: null, lucie: null },
      clues: [
        { id: 'l1', k: VOIX, slot: 'L1', d: "Suzanne récite la 1re lecture", t: "« J'ai cent quarante-deux marches à monter. J'habite là depuis le neuf. »", test: a => a.edf === 'L1', why: "142 et 9 : la facture d'électricité dit 142 kWh, à payer avant le 9." },
        { id: 'l2', k: VOIX, slot: 'L2', d: "Suzanne récite la 2e lecture", t: "« On m'a demandée trois fois en mariage. Le dernier avait 142 francs en poche. »", test: a => a.impots === 'L2', why: "Trois fois et 142 francs : le troisième rappel des impôts." },
        { id: 'l3', k: VOIX, slot: 'L3', d: "Suzanne récite la 3e lecture", t: "« Je me suis offert un manteau rouge. Neuf autres filles ont le même. »", test: a => a.catalogue === 'L3', why: "Le manteau rouge est page 9 du catalogue." },
        { id: 'l4', k: VOIX, slot: 'L4', d: "Suzanne récite la 4e lecture", t: "« J'habite au troisième, et je souris de toutes mes dents. »", test: a => a.dentiste === 'L4', why: "Troisième étage et dents : la carte du dentiste." },
        { id: 'l5', k: NEZ, slot: 'poche', d: "Dans la poche du tablier", t: "Une odeur de lavande. C'est là que Suzanne cachait ce qu'elle ne lisait pas.", test: a => a.lucie === 'poche', why: "La vraie lettre, au timbre canadien, est restée dans la poche." },
      ],
      fiches: { edf: "EDF. 142 kWh. À payer avant le 9 janvier.", impots: "Impôts. 3e rappel : 142 francs.", catalogue: "Catalogue. Page 9 : manteau, existe en rouge.", dentiste: "Dentiste. 3e étage. Mardi 9.", lucie: "Timbre du Canada. Cachetée. Sent la lavande." },
      ok: "Les voix se taisent. Aucun de ces papiers n'était de Lucie. Sa vraie lettre est restée au fond de la poche." },
    { type: 'paire', consigne: "Hélène savait-elle ? Touche ce que dit Suzanne, puis l'objet qui prouve le contraire.",
      cartes: [{ id: 'a', t: "Suzanne dit : « Maman a tout cru, jusqu'au bout. »" }, { id: 'b', t: "Toute la France était dans le noir." }, { id: 'c', t: "Un ruban d'Hélène, brodé de sa main, noue les papiers : « Factures lues par Suzanne »." }, { id: 'd', t: "Hélène s'endormait souvent avant la fin." }, { id: 'e', t: "Une facture a une fenêtre lisse. Une lettre, non." }],
      bon: [['a', 'c'], ['a', 'e']], aide: ["Qu'est-ce qu'une aveugle sent très bien sous ses doigts ?", "« Maman a tout cru » ne tient pas devant ce qui est brodé sur le ruban."],
      appris: "Suzanne avait caché les vraies lettres de Lucie. À sa mère, elle lisait des factures en inventant. Hélène l'avait deviné et n'a rien dit.",
      ok: "Hélène savait depuis la première facture. Elle a laissé sa fille lire." },
    { type: 'choix', lie: 'factures',
      avant: [["N", "Chaque soir, Suzanne dit bonne nuit à une photo de sa mère. Elle ajoute toujours : « Pardon. »"], ["C", "Pardon de quoi ?"], ["S", "Je lui lisais la note d'électricité, et elle me disait : quelle belle lettre.", "t"], ["S", "Les vraies, je les avais cachées. J'avais peur que Lucie demande à revenir."], ["S", "Maman est morte sans savoir. C'est moi qui lui ai fait ça."], ["N", "Dans ta poche, tu as le ruban d'Hélène. Suzanne ne l'a jamais vu."]] },
  ],
  apres: S => (r(S, 'factures') ? [["S", "Elle savait.", "t"], ["C", "Depuis la première. Et elle te demandait de continuer."], ["S", "Elle me faisait relire le manteau rouge. Trois fois."], ["C", "Elle aimait ta voix, mamie."], ["S", "Alors j'ai bien fait de mettre le ton.", "j"], ["N", "Ce soir, devant la photo, elle dit juste : « Bonne nuit. »"]] : [["S", "Elle s'endormait contente. C'est le principal."], ["C", "Tu lisais bien ?"], ["S", "Même les majorations."], ["N", "Ce soir, devant la photo, elle dit encore : « Pardon. »"]]) },

{ id: 'grenier', but: ["« Au grenier, il y a ce dont je ne sais plus quoi faire. »", "Neuf objets, pour huit souvenirs. Suzanne reconnaît qu'elle s'en est fabriqué un elle-même.", "Les objets, et tout ce que tu as déjà appris dans les autres pièces. Le Carnet peut t'aider.", "Rends chaque objet à son souvenir. Laisse le faux au grenier."],
  q: "Qu'est-ce que Suzanne a raconté de travers ?", win: 8, bg: 'grenier', an: 'Sans date', t: 'Le grenier', need: ['quai', 'tournee'], fond: ['#e6c27a', '#8a5a34'], sombre: 0, regle: "Tout ce qui a perdu sa date a fini ici. Rends chaque chose à sa fenêtre.", mode: 'Rendre à chacun',
  intro: [["N", "Il ne reste que le grenier à vider."], ["S", "Au grenier, il y a ce dont je ne sais plus quoi faire."], ["C", "Ça vient d'où, tout ça ?"], ["S", "De partout. Il y en a huit de vrais. Le neuvième, je me le suis donné toute seule."], ["C", "Lequel ?"], ["S", "Tu verras bien. Moi, j'ai fini par y croire."], ["N", "Tu connais ses souvenirs, maintenant. Examine chaque objet et retrouve la pièce d'où il vient."]],
  steps: [
    { type: 'grenier', dest: ['cuisine', 'ecluse', 'bal58', 'bal61', 'noel', 'atelier', 'quai', 'tournee'], consigne: "Un objet par souvenir. L'un des neuf est un faux : laisse-le ici.",
      destN: { cuisine: ['Cuisine', '1974'], ecluse: ['Écluse', '1950'], bal58: ['Bal', '1958'], bal61: ['Bal', '1961'], noel: ['Noël', '1970'], atelier: ['Atelier', '1962'], quai: ['Quai', '1962'], tournee: ['Tournée', '1973'] },
      pieces: ['soulier', 'plume', 'ruban', 'rond', 'coussin', 'ticket', 'photo', 'carton', 'medaille'],
      pos: { soulier: [-1.7, -.2, 0], plume: [-.3, .9, .5], ruban: [1.1, 1.3, 0], rond: [.2, -.4, 0], coussin: [-1.2, 1.3, 0], ticket: [1.6, -.1, 0], photo: [-.7, -1.6, 0], carton: [.9, -1.5, 0], medaille: [2.2, .8, 0] },
      clues: [
        { id: 'g1', k: REGARD, piece: 'soulier', d: "Tu regardes", t: "Un soulier d'enfant, pointure 35, plein de vase.", test: a => a.soulier === 'ecluse', why: "De la vase et un enfant : l'écluse, 1950." },
        { id: 'g2', k: NEZ, piece: 'plume', d: "Tu sens", t: "Une plume blanche. Elle sent la gomina.", test: a => a.plume === 'bal58', why: "La plume est à Général, la gomina à Henri. Tous les deux ensemble : le bal de 1958." },
        { id: 'g3', k: REGARD, piece: 'ruban', d: "Tu regardes", t: "Un ruban rouge, encore humide, qui déteint sur les doigts.", test: a => a.ruban === 'bal61', why: "Rouge et pluie : le bal de 1961." },
        { id: 'g4', k: REGARD, piece: 'rond', d: "Tu regardes", t: "Un rond de serviette en bois, gravé « L ». Il n'a jamais servi.", test: a => a.rond === 'noel', why: "Il attendait devant une assiette vide, à Noël." },
        { id: 'g5', k: REGARD, piece: 'coussin', d: "Tu regardes", t: "Un coussin à rubans, usé à l'endroit du nombril.", test: a => a.coussin === 'atelier', why: "Il a servi tout l'hiver, jusqu'à la naissance : l'atelier." },
        { id: 'g6', k: REGARD, piece: 'ticket', d: "Tu regardes", t: "Un ticket de quai. Au dos : « Ne reviens pas », rayé trois fois.", test: a => a.ticket === 'quai', why: "On n'achète un ticket de quai qu'à la gare." },
        { id: 'g7', k: REGARD, piece: 'photo', d: "Tu regardes", t: "Une photo de classe, CM2. La petite du premier rang est rousse. Tampon de la poste.", test: a => a.photo === 'tournee', why: "Henri portait cette photo dans sa tournée." },
        { id: 'g8', k: NEZ, piece: 'carton', d: "Tu sens", t: "Un carton plié. Beurre et cannelle, d'une cuisine qui n'est pas la nôtre.", test: a => a.carton === 'cuisine', why: "Le carton Bertin, caché dans la cuisine." },
        { id: 'g9', k: NEZ, piece: 'medaille', d: "Ton souvenir", t: "Une médaille de sauvetage. Enfant, tu as croqué dedans. C'était du chocolat.", test: a => a.medaille === 'grenier', why: "Une médaille en chocolat, ce n'est pas une vraie médaille. Laisse-la au grenier." },
      ],
      appris: "La médaille de Suzanne est en chocolat : elle ne prouve rien. Mais un soulier d'enfant est resté longtemps dans la vase de l'écluse.",
      ok: "Une à une, les fenêtres reprennent ce qui leur appartient. À l'écluse, quelque chose vient de bouger." },
  ],
  apres: S => [['S', "Du trente-cinq ! C'était ma pointure, à onze ans."], ['C', "Le soulier était plein de vase, mamie."], ['N', "Que faisait son soulier au fond de l'écluse ? Il faut y retourner."]] },

{ id: 'ecluse2', but: ["« C'est moi qui ai sauvé Lucie. »", "Tu as retrouvé son soulier, plein de vase. Si elle était restée au bord, il serait propre.", "Le soulier, les pointures au crayon sur le mur, et la suite de l'article du journal.", "Rejoue l'accident avec cette preuve. Cette fois, une seule version tient."],
  q: "Qui a sonné la cloche ?", win: 1, bg: 'ecluse', an: '20 août 1950', t: "L'écluse, à nouveau", need: ['grenier'], fond: ['#8fd0c0', '#2f7f80'], sombre: 0, regle: "Un indice nouveau est entré ici. La première version tient-elle encore ?", mode: 'Reprendre',
  intro: [["N", "La première fois, tu avais deux versions possibles et aucune preuve."], ["N", "Et puis, enfant, tu n'avais pas le droit d'aller au canal. Elle-même restait toujours très loin du bord."], ["N", "Maintenant, tu as un soulier. Il a passé des semaines au fond de l'écluse."], ["C", "Si tu étais au bord, à sonner la cloche, que faisait ton soulier dans l'eau ?"], ["S", "Il est tombé tout seul. J'ai eu une médaille."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Lucie était là aussi.", "Le journal parle bien des deux sœurs."], ["Le soulier est tombé tout seul dans l'eau.", 1], ["L'écluse est dangereuse.", "L'eau y est profonde et les murs sont lisses."]]], ["N", "Elle lisse sa jupe, deux fois. Retourne à l'écluse, et relis l'article du journal jusqu'au bout."]],
  steps: [
    { type: 'place', pieces: ['suz11', 'luc6', 'caisse', 'marcel'], fixe: { oie: [-1.75, -1.55, 0], soulier: [2.15, .55, 0] }, mesures: { marcel: 6, suz11: 4, luc6: 3, oie: 1, caisse: 1 }, consigne: "Reconstitue l'instant exact où la cloche sonne.",
      slotsOf: p => p === 'caisse' ? ['cloche0', 'berge0'] : ['eau', 'cloche', 'porte', 'passerelle'],
      slots: { eau: { p: [.62, -.8, -.75], n: "dans l'eau", eau: 1 }, cloche: { p: [-.55, -1.75, 0], n: 'sous la cloche' }, porte: { p: [-1.2, .75, 0], n: 'la porte de la maison' }, passerelle: { p: [.62, 1.7, .25], n: 'sur la passerelle' }, cloche0: { p: [-.55, -1.75, 0], n: 'sous la cloche', sol: 1 }, berge0: { p: [2.05, -.7, 0], n: 'sur la berge', sol: 1 } },
      init: S => S.h === 'L' ? { suz11: 'eau', luc6: 'cloche', caisse: 'cloche0', marcel: null } : { suz11: 'cloche', luc6: 'eau', caisse: 'berge0', marcel: null },
      clues: [
        { id: 'x1', k: REGARD, p: [2.15, .55, .15], d: "Le soulier, et le crayon sur le mur", t: "Le soulier est du 35. Sur le mur : « Août 50. Suzanne, 35. Lucie, 28. »", test: a => a.suz11 === 'eau', why: "Le soulier dans la vase est celui de Suzanne. C'est elle qui était dans l'eau." },
        { id: 'x2', k: REGARD, p: [-.55, -1.75, 2.1], d: "Sur place, la cloche", t: "La corde pend à 4 traits du sol. Lucie en mesure 3, la caisse 1.", test: a => ['suz11', 'luc6', 'marcel'].every(q => a[q] !== 'cloche' || { suz11: 4, luc6: 3, marcel: 6 }[q] + (a.caisse === 'cloche0' ? 1 : 0) >= 4), why: "Lucie n'atteint la corde que debout sur la caisse." },
        { id: 'x3', k: VOIX, p: [-1.75, 1.9, 1.75], d: "Dans le journal d'août 1950", t: "« Je dormais, dit l'éclusier. C'est la cloche qui m'a jeté dehors. »", test: a => a.marcel === 'porte', why: "Quand la cloche sonne, Marcel est encore à la porte. Il n'a pas pu sonner lui-même." },
        { id: 'x4', k: REGARD, p: [.62, .4, 0], d: "Dans le journal d'août 1950", t: "« Sans la cloche, il arrivait trop tard. » Quelqu'un tenait donc la corde.", test: a => ['suz11', 'luc6', 'marcel'].some(q => a[q] === 'cloche'), why: "Il ne reste que Lucie pour tenir la corde." },
      ],
      appris: "C'est Suzanne qui se noyait. Lucie, six ans, l'a sauvée.",
      ok: "Une petite de six ans pousse une caisse presque aussi lourde qu'elle. Elle grimpe. Elle sonne jusqu'à ce que son père sorte." },
    { type: 'choix', lie: 'ecluse',
      avant: [["N", "Tu lui fais couler un bain. Suzanne recule jusqu'au mur.", "t"], ["S", "Non. Pas l'eau."], ["C", "C'est à cause de l'écluse ?"], ["S", "J'ai onze ans et je ne touche pas le fond."], ["C", "C'est toi qui te noyais. C'est Lucie qui a sonné."], ["S", "Elle avait six ans, elle m'a sauvé la vie. Et douze ans après, moi, je lui ai dit de ne pas revenir."], ["N", "C'était trop lourd à porter. Alors un jour, dans sa tête, elle a échangé les rôles."]] },
  ],
  apres: S => (r(S, 'ecluse') ? [["S", "Elle a sonné si fort que Général s'est envolé."], ["S", "Je lui devais la vie. C'est très encombrant, comme cadeau."], ["N", "Elle réclame une bassine d'eau tiède. Elle y trempe un pied, puis l'autre."]] : [["S", "J'ai sonné à m'en arracher les bras."], ["C", "Et tes chaussures, elles étaient où ?"], ["S", "Quelles chaussures ?"], ["N", "Elle a retrouvé son aplomb. Elle se lave au gant, loin de la baignoire."]]).concat([["N", "Dans la boîte à couture, tu trouves une carte percée de sept trous. Un code, entre les deux sœurs."]]) },

{ id: 'lettres', but: ["« C'est du courrier. Je n'ouvre pas le courrier. »", "Vingt-sept lettres qui ne parlent que de neige. Mais sur chacune, une hirondelle est dessinée. La même que sur la carte percée.", "Les lettres de Lucie, et la carte percée trouvée dans la boîte à couture.", "Pose la carte sur la lettre, hirondelle sur hirondelle. Lis les mots qui apparaissent dans les trous."],
  q: "Qu'écrivait Lucie ?", win: 9, bg: 'bureau', an: '1963 - 1989', t: 'Vingt-sept lettres', need: ['ecluse2', 'panne'], fond: ['#dfe6ee', '#a8bccf'], sombre: 0, regle: "Les deux sœurs avaient un code : une carte percée. Il faut savoir dans quel sens la poser.", mode: 'Déchiffrer',
  intro: [["C", "Il y a une boîte sous ton lit. Vingt-sept lettres, timbrées du Canada."], ["S", "Du courrier. Je n'ouvre pas le courrier des autres."], ["C", "C'est ton nom, dessus."], ["S", "C'est bien ce que je dis."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Une sœur qui écrit vingt-sept fois pour parler de la neige.", 1], ["Des lettres venues du Canada.", "Les timbres le disent."], ["Suzanne ne les a pas ouvertes.", "Presque toutes sont encore collées."]]], ["N", "Lucie y raconte la neige, le poêle, la logeuse. Mais dans un coin, une petite hirondelle. Enfant, tu voyais Suzanne dessiner la même dans la buée."], ["N", "La carte percée de la boîte à couture a la même hirondelle, et la taille exacte des feuilles. Pose-la dessus : dans les trous, il restera sept mots."]],
  steps: ['1963', '1974', '1989'].map((an, i) => ({ type: 'grille', lecture: i ? null : 'lettre', an, consigne: ["Glisse la carte sur le côté pour la retourner, vers le haut pour la basculer.", "Cherche où est l'hirondelle, puis tourne la carte.", "La dernière lettre. Où est l'hirondelle ?"][i],
    trous: [[0, 1], [1, 3], [2, 0], [3, 4], [4, 1], [5, 3], [6, 0]], bon: [0, 1, 3][i], coin: ['en haut à gauche', 'en haut à droite', 'en bas à droite'][i],
    texte: [
      ["Suzanne, embrasse les parents d'abord.", "Je loge chez ma logeuse,", "fille de marin, très bavarde.", "Le travail est dur pour", "tous ; moi, je tiens bon.", "La neige tombe chaque jour,", "soir et matin. Bons baisers."],
      ["On est gelés, dis donc !", "Dieu merci, le poêle chauffe.", "Je commence lundi prochain à", "Henri Bourassa, un bel atelier.", "Je couds toujours pour vivre,", "chacun ses aiguilles. J'ai rangé", "les miennes avec mes photos."],
      ["Montréal est belle, même si", "Saint- Henri change trop vite.", "Ici le printemps vient tard :", "je garde mes bottes fourrées.", "Le soir, quand je rentre", "seule avec mon vieux chat,", "j'ouvre un livre ; lui ronfle."]][i],
    note: ["Boulevard Henri-Bourassa : une rue de Montréal.", "", "Saint-Henri : un quartier de Montréal."][[1, 0, 2][i]],
    message: ["Embrasse ma fille pour moi chaque soir.", "Dis merci à Henri pour ses photos.", "Si Henri vient, je rentre avec lui."][i],
    clues: [{ id: 'w1', k: LETTRE, d: 'Dessiné sur la lettre', t: ["L'hirondelle est en haut à gauche. La même est percée dans un coin de la carte.", "L'hirondelle a changé de coin : en haut à droite.", "Cette fois, l'hirondelle est en bas à droite."][i], test: a => a.o === [0, 1, 3][i], why: "Fais coïncider les deux hirondelles, puis lis les sept mots visibles de haut en bas." }],
    appris: [null, null, "Lucie n'a jamais oublié sa fille. Et elle n'attendait qu'une chose pour rentrer : qu'on vienne la chercher."][i],
    ok: [null, null, "« Si Henri vient, je rentre avec lui. » C'est écrit en avril 1989. Après, plus rien."][i] })),
  apres: S => ( [['S', "Vingt-sept fois. Toujours le 9 avril."], ['C', "Tu ne les as jamais décodées ?"], ['S', "J'ai ouvert la première, et j'ai vu l'hirondelle. J'ai eu peur de ce qu'il y avait dessous. J'ai tout rangé."], ['C', "Et papi ? C'était lui, le facteur."], ['S', "Il les posait sur la table. Il ne disait rien. Moi non plus."]]).concat([['N', "Voilà comment Henri avait l'adresse. Il a écrit à Lucie en cachette, pendant toutes ces années. Il est mort en octobre 1989."]]) },

{ id: 'octobre', but: ["« Henri est mort en allant au marché. »", "C'était un jeudi. Le marché, c'est le samedi : elle le dit elle-même.", "Suzanne ne sait plus dans quel ordre tout s'est passé, mais elle revoit la table : le café, la tasse, le manteau, le sucre.", "Remets les sept moments dans l'ordre en suivant ces objets. Tu sauras où Henri allait."],
  q: "Où allait Henri, ce matin-là ?", win: 10, bg: 'octobre', an: '12 octobre 1989', t: 'Un matin d\'octobre', need: ['lettres'], fond: ['#e3a779', '#9b4a3a'], sombre: 0, regle: "L'horloge est arrêtée et les moments sont en désordre. Fie-toi aux objets.", mode: 'Remettre dans l\'ordre',
  intro: [["C", "Et papi, mamie ? Il est mort comment ?"], ["S", "En allant au marché. Il voulait des dahlias."], ["N", "Le faire-part est dans le tiroir. Jeudi 12 octobre 1989."], ["C", "C'est quand, le marché ?"], ["S", "Le samedi."], ["?", "Qu'est-ce qui te paraît peu probable ?", [["Il voulait des dahlias.", "À la mi-octobre, il y en a encore."], ["Il allait au marché ce jour-là.", 1], ["Il est mort dehors.", "C'est ce que dit aussi ta mère."]]], ["N", "Elle s'arrête. Elle lisse sa jupe, deux fois."], ["S", "Je ne sais plus dans quel ordre. Mais je revois la table. Le café, sa tasse, le sucre. Et son manteau au clou."], ["N", "Elle te décrit sept moments de ce matin-là, en désordre. Regarde ce qui change sur la table de l'un à l'autre : ça te donnera l'ordre."]],
  steps: [
    { vif: 1, type: 'ordre', consigne: "Touche un moment pour le revoir. Fais-le glisser pour le déplacer.",
      moments: [ // ordre vrai ; caf = niveau du café
        { id: 'm1', caf: 3, mant: 'clou', suc: 'table', pluie: 0, tasse: 'deux', t: "Le café fume." }, { id: 'm2', caf: 2, mant: 'clou', suc: 'table', pluie: 0, tasse: 'deux', t: "Henri parle de Claire." }, { id: 'm3', caf: 2, mant: 'clou', suc: 'table', pluie: 0, tasse: 'casse', t: "Suzanne dit : « Alors pars. »" }, { id: 'm4', caf: 2, mant: 'dos', suc: 'table', pluie: 0, tasse: 'une', t: "Henri écrit quelque chose." }, { id: 'm5', caf: 2, mant: 'parti', suc: 'table', pluie: 1, tasse: 'une', t: "Suzanne est seule." }, { id: 'm6', caf: 1, mant: 'parti', suc: 'buffet', pluie: 1, tasse: 'une', t: "Suzanne range." }, { id: 'm7', caf: 1, mant: 'parti', suc: 'buffet', pluie: 0, tasse: 'une', t: "Le téléphone sonne." }],
      melange: ['m5', 'm2', 'm7', 'm4', 'm1', 'm6', 'm3'],
      clues: [
        { id: 'o1', k: REGARD, obj: 'caf', d: "Suzanne, devant la cafetière", t: "« Je n'en ai fait qu'une. Elle s'est vidée petit à petit. »", test: a => mono(a, m => -m.caf), why: "Classe d'abord par le niveau du café, du plus plein au plus vide.", rep: "« Il en restait un fond. Je ne l'ai pas jeté. »" },
        { id: 'o2', k: REGARD, obj: 'tasse', d: "Suzanne, devant la tasse", t: "« Il y en avait deux. J'en ai cassé une. J'ai balayé après. »", test: a => mono(a, m => ({ deux: 0, casse: 1, une: 2 }[m.tasse])), why: "Deux tasses, puis des éclats, puis une seule.", rep: "« Elle avait un liseré bleu. »" },
        { id: 'o3', k: REGARD, obj: 'mant', d: "Suzanne, devant le clou", t: "« Il a pris son manteau, puis il est sorti. Le clou est resté vide. »", test: a => mono(a, m => ({ clou: 0, dos: 1, parti: 2 }[m.mant])), why: "Au clou, sur le dos d'Henri, puis plus là.", rep: "« Il l'a boutonné de travers. »" },
        { id: 'o4', k: REGARD, obj: 'suc', d: "Ton souvenir", t: "Cette boîte à sucre, tu l'as toujours vue sur le buffet. « N'y touche pas. » Elle a quitté la table ce matin-là, une fois pour toutes.", test: a => mono(a, m => ({ table: 0, buffet: 1 }[m.suc])), why: "Tous les moments où le sucre est sur la table viennent d'abord.", rep: "« Il était lourd, ce matin-là, ce sucre. »" },
        { id: 'o5', k: NEZ, obj: 'pluie', d: "Suzanne, en sentant la pluie", t: "« Il y a eu une seule averse, d'une traite. »", test: a => { const s = seq(a).map(m => m.pluie).join(''); return /^0*1+0*$/.test(s); }, why: "Les moments de pluie doivent se suivre, sans trou.", rep: "« Il est parti sans parapluie. »" },
      ],
      ok: "Voilà la matinée. Quand Suzanne a rangé le sucre, un coin de papier dépassait dessous. Elle l'a vu. Elle ne l'a pas pris." },
    { type: 'paire', consigne: "Suzanne pense qu'il la quittait. Touche ce qu'elle pense, puis ce qui prouve le contraire.",
      cartes: [{ id: 'a', t: "Suzanne dit : « Il est parti pour de bon. »" }, { id: 'b', t: "Il pleuvait quand il est sorti." }, { id: 'c', t: "Le mot sous le sucre : « Je vais chercher Lucie. Je rentre le 19. Garde-moi du café. »" }, { id: 'd', t: "On l'a trouvé à la gare. Le cœur." }, { id: 'e', t: "Dans sa poche : un billet aller, deux billets retour. Suzanne n'a pas voulu les voir." }],
      bon: [['a', 'c'], ['a', 'e']], aide: ["Quelqu'un qui part pour de bon ne prévoit pas de rentrer.", "Regarde les billets, ou lis le mot."],
      appris: "Henri partait chercher Lucie au Canada. Il est mort à la gare, avant de prendre le train pour l'aéroport.",
      ok: "Un aller pour lui, deux retours pour deux personnes. Il allait chercher Lucie." },
    { type: 'choix', lie: 'octobre',
      avant: [["N", "Tous les jeudis, Suzanne pose deux tasses sur la table. Elle en vide une dans l'évier."], ["S", "Ce matin-là, il voulait tout dire à Claire. J'ai cassé sa tasse. Je lui ai dit : « Alors pars. »", "t"], ["S", "Il est parti. On l'a trouvé à la gare, avec des billets dans la poche. Je n'ai pas voulu les regarder."], ["C", "Tu as cru qu'il te quittait."], ["S", "Son cœur a lâché. C'est ma phrase qui l'a tué."], ["N", "Depuis, elle raconte le marché et les dahlias. Le mot d'Henri est resté trente-deux ans sous la boîte à sucre. Maintenant, c'est toi qui l'as."]] },
  ],
  apres: S => (r(S, 'octobre') ? [["S", "« Je rentre le 19. Garde-moi du café. »", "t"], ["N", "Elle relit le mot. Puis elle le relit comme si c'était la première fois."], ["C", "Il rentrait, mamie. Il ne t'a jamais quittée."], ["S", "Il écrivait mal, pour un facteur.", "j"], ["N", "Elle pose deux tasses sur la table. Cette fois, elle ne vide rien dans l'évier."]] : [["S", "Des dahlias. Il se trompait toujours de couleur."], ["C", "Lesquels tu préférais ?"], ["S", "Ceux qu'il ramenait."], ["N", "Elle sourit. Puis elle vide la deuxième tasse dans l'évier."]]) },

{ id: 'reste', but: ["« Qui sont ces gens ? »", "Elle ne vous reconnaît plus. Et à la résidence, elle n'aura de la place que pour six objets.", "Ce que Suzanne dit de chaque objet : touche-le pour savoir à qui il la fait penser.", "Choisis-en six pour que personne ne manque. Deux voisins doivent rappeler une même personne."],
  q: "Que garder, et à qui le dire ?", win: 11, bg: 'salon', an: "Aujourd'hui, octobre 2021", t: 'Ce qui reste', need: ['octobre'], fond: ['#e9d9ea', '#a58fb8'], sombre: 0, regle: "Elle ne pourra garder que six choses. Ensemble, elles doivent rappeler tout le monde.", mode: 'Garder',
  intro: [['N', "Tu connais toute l'histoire, maintenant. En 1962, Lucie a eu un bébé à dix-sept ans. C'était Claire, ta mère. Suzanne et Henri l'ont élevée, et ils ont gardé le secret."], ['N', "Suzanne a chassé Lucie, par peur de perdre l'enfant. Lucie a écrit vingt-sept lettres. Henri est mort en allant la chercher."], ['N', "Claire ne sait rien de tout ça. Et la voilà qui entre."], ['K', "J'ai fini les cartons. Il ne reste que son fauteuil."], ['C', "Maman, assieds-toi cinq minutes."], ['S', "Qui sont ces gens ?"], ['K', "C'est nous, maman."], ['S', "Ah. Tant mieux."], ['S', "Une chose toute seule, je ne sais plus d'où elle vient. Deux qui parlent de la même personne, je m'y retrouve."], ['N', "Dans sa chambre, à la résidence, il y aura de la place pour six objets, autour du fauteuil. Choisis ceux qui lui rappelleront tout le monde."]],
  steps: [
    { type: 'garde', places: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], consigne: "Choisis six choses. Deux voisines doivent parler d'une même personne. Personne ne doit manquer.",
      slots: { p1: [-1.5, 1.35, 0], p2: [.35, 1.75, 0], p3: [1.75, .55, 0], p4: [1.55, -1.45, 0], p5: [-.35, -1.8, 0], p6: [-1.75, -.55, 0] },
      gens: { L: 'Lucie', C: 'Claire', H: 'Henri', M: 'Marcel', E: 'Hélène' },
      objets: S => [
        r(S, 'tarte') ? { id: 'carton', n: 'Le carton Bertin', qui: ['C', 'E'], d: "« Claire en reprenait. Ma mère aussi. Vingt-deux francs. »" } : { id: 'tarte', n: 'La tarte', qui: ['C', 'E'], d: "« Claire en reprenait. Ma mère aussi. »" },
        r(S, 'ecluse') ? { id: 'soulier', n: 'Le soulier de vase', qui: ['L', 'M'], d: "« Lucie a sonné. Mon père a couru. »" } : { id: 'medaille', n: 'La médaille en chocolat', qui: ['L', 'M'], d: "« Pour avoir sauvé Lucie. Mon père l'a accrochée lui-même. »" },
        r(S, 'atelier') ? { id: 'coussin', n: 'Le coussin à rubans', qui: ['L', 'C'], d: "Lucie portait Claire. Suzanne portait ça." } : { id: 'berceau', n: 'Le berceau', qui: ['C', 'H'], d: "« Pour Claire. Henri l'avait monté à l'envers. »" },
        r(S, 'quai') ? { id: 'ticket', n: 'Le ticket de quai', qui: ['L', 'C'], d: "« Lucie a embrassé Claire. Le train a sifflé après. »" } : { id: 'valise', n: 'La valise de Lucie', qui: ['L', 'M'], d: "« Mon père l'a portée à la gare. Lucie n'a rien dit. »" },
        r(S, 'factures') ? { id: 'factures', n: 'Le paquet au ruban', qui: ['L', 'E'], d: "« Les lettres de Lucie à ma mère. Enfin, les factures. »" } : { id: 'lunettes', n: "Les lunettes d'Hélène", qui: ['E', 'M'], d: "« Mon père les avait choisies. Ma mère n'y voyait déjà plus grand-chose. »" },
        r(S, 'octobre') ? { id: 'mot', n: 'Le mot sous le sucre', qui: ['H', 'L'], d: "« Je vais chercher Lucie. » C'est l'écriture d'Henri." } : { id: 'bouquet', n: 'Le bouquet du marché', qui: ['H', 'E'], d: "« Henri en prenait deux. Un pour ma mère. »" },
        { id: 'rond', n: 'Le rond de serviette', qui: ['M', 'L'], d: "« Mon père l'a gravé. L, comme Lucie. »" },
        { id: 'photo', n: 'La photo de classe', qui: ['C', 'H'], d: "« Claire, premier rang. Henri en commandait deux. »" },
        { id: 'plume', n: "La plume de Général", qui: ['M', 'H'], d: "« Général ! Il obéissait à mon père. Il pinçait Henri. »" },
        { id: 'robe', n: 'Le ruban rouge', qui: ['L', 'E'], d: "« Ma mère l'avait noué dans les cheveux de Lucie. »" },
      ],
      clues: S => { const st = ROOM.reste.steps[0], Q = {}, q = i => Q[i] || []; st.objets(S).forEach(x => Q[x.id] = x.qui); return [
        { id: 'z1', d: 'Suzanne', t: "« Deux choses côte à côte qui parlent de la même personne, je m'y retrouve. » Tout autour du fauteuil.", test: a => st.places.every((p, i) => q(a[p]).some(x => q(a[st.places[(i + 1) % 6]]).includes(x))), why: "Regarde les liens qui ne s'allument pas entre deux voisines, et échange l'une des deux." },
        { id: 'z2', d: 'Ton but', t: "Chacun est là au moins une fois : Lucie, Claire, Henri, Marcel, Hélène.", test: a => Object.keys(st.gens).every(g => st.places.some(p => q(a[p]).includes(g))), why: "Vérifie qui manque dans la liste, en bas." }]; },
      ok: "Six choses, autour d'un fauteuil. Le reste s'éloigne sans bruit." },
    { type: 'geste', texte: "Les vingt-sept lettres de Lucie sont sur tes genoux. Qu'est-ce que tu en fais ?",
      opts: [['lucie', "Écrire à Lucie", "Si elle vit encore, elle saura qu'on ne l'a pas oubliée."], ['claire', "Les donner à Claire", "Elle apprendra qui l'a mise au monde."], ['suzanne', "Les lire à Suzanne", "Elle entendra enfin ce que sa sœur lui écrivait."], ['personne', "Refermer la boîte", "Le secret partira avec toi."]] },
  ] },
];
const ROOM = {}; ROOMS.forEach(x => ROOM[x.id] = x);
const seq = a => { const M = ROOM.octobre.steps[0].moments; return M.slice().sort((x, y) => a[x.id] - a[y.id]); };
const mono = (a, f) => { const s = seq(a).map(f); return s.every((v, i) => !i || v >= s[i - 1]); };

/* ------------------------------------------------------------------ échos : ce qu'une correction change ailleurs (visible sur la maison) */
const ECHOS = [
  { si: S => S.d.ecluse, dans: 'bal', t: "Au bal, Lucie n'est plus grande comme un pouce, et Général n'est plus une oie." },
  { si: S => S.d.bal, dans: 'noel', t: "À Noël, une assiette de plus vient d'apparaître." },
  { si: S => S.d.bal, dans: 'atelier', t: "Dans l'atelier, une deuxième femme se dessine derrière le paravent." },
  { si: S => r(S, 'tarte'), dans: 'noel', t: "Chez Bertin, on faisait aussi les bûches. Un carton est apparu sous la table de Noël." },
  { si: S => r(S, 'atelier'), dans: 'cuisine', t: "Dans la cuisine, les cheveux de Claire sont devenus roux." },
  { si: S => r(S, 'atelier'), dans: 'noel', t: "À Noël, Claire est rousse, et Marcel la regarde." },
  { si: S => S.d.grenier, dans: 'ecluse2', t: "Un soulier vient d'apparaître au bord de l'écluse. La première version ne tient peut-être plus." },
  { si: S => S.d.grenier, dans: 'noel', t: "À Noël, un rond de serviette « L » est posé devant l'assiette vide." },
  { si: S => S.d.lettres, dans: 'octobre', t: "En octobre, une boîte à sucre a bougé." },
];

/* éclats : petits souvenirs facultatifs, visibles en revenant avec un nouveau sens */
const ECLATS = [
  { room: 'cuisine', k: NEZ, need: 'bal', p: [1.9, -1.6, .3], t: "Cire et café réchauffé. Henri cirait ses chaussures le dimanche, pour le lundi." },
  { room: 'cuisine', k: VOIX, need: 'atelier', p: [-2.45, .5, 1.1], t: "La radio, tout bas. Suzanne monte le son quand on parle du Canada." },
  { room: 'ecluse', k: NEZ, need: 'bal', p: [2.1, 1.9, .3], t: "Menthe et vase. Lucie faisait des soupes de menthe. Général était seul à les finir." },
  { room: 'ecluse', k: VOIX, need: 'atelier', p: [-1.9, -.5, .4], t: "« Un trait de plus ! » Lucie montait sur la pointe des pieds. Marcel faisait semblant de ne rien voir." },
  { room: 'bal', k: VOIX, need: 'atelier', p: [0, 0, 2.6], t: "La valse entière, une fois. Suzanne la connaissait mieux que l'accordéoniste." },
  { room: 'noel', k: NEZ, need: 'panne', p: [3.1, .8, 2.2], t: "Orange et sapin. Marcel mettait une orange de plus, aussi. On la retrouvait en janvier." },
  { room: 'atelier', k: NEZ, need: 'quai', p: [.1, .1, 1.7], t: "Huile de machine et talc. Il y a encore du talc dans les tiroirs." },
  { room: 'quai', k: NEZ, need: 'grenier', p: [-1.9, .2, .6], t: "Lait tiède. Lucie avait taché son manteau neuf. Elle ne l'a pas nettoyé." },
  { room: 'tournee', k: NEZ, need: 'grenier', p: [2.7, -1.6, 1.2], t: "Colle et papier : Henri collait ses timbres pour le Canada en fermant les yeux." },
  { room: 'panne', k: NEZ, need: 'lettres', p: [-1.7, -1.2, .8], t: "Cire de bougie. À midi, le courant est revenu. Hélène a dit : « Dommage. »" },
  { room: 'grenier', k: VOIX, need: 'lettres', p: [-2.0, 2.0, 1.2], t: "Un accordéon qui se dégonfle tout seul. Il tient la note plus longtemps qu'on ne croit." },
  { room: 'octobre', k: VOIX, need: 'octobre', p: [1.3, 2.4, 1.6], t: "« À jeudi », a dit Henri dans l'escalier. Elle a entendu « adieu »." },
];

/* ------------------------------------------------------------------ prologue, fins */
const PROLOGUE = [
  ["N", "Octobre 2021. Suzanne, ta grand-mère, a quatre-vingt-deux ans. Elle perd la mémoire. Lundi, elle quitte sa maison pour une résidence."],
  ["N", "Toi, c'est Camille. Enfant, tu passais tes mercredis ici, sous sa table à coudre. Tu viens l'aider à faire les cartons."],
  ["S", "Tu es en retard, Lucie."],
  ["C", "C'est Camille, mamie."],
  ["S", "Camille, bien sûr."],
  ["C", "Et Lucie, c'est qui ?"],
  ["S", "Personne. Tiens-moi ce carton.", "t"],
  ["N", "Sa main tremble. Depuis le printemps, elle t'appelle Lucie une fois sur deux. Elle pleure la nuit et ne sait pas dire pourquoi."],
  ["C", "Mamie, qu'est-ce qui te fait mal ?"],
  ["S", "Il y a des choses que j'ai arrangées. Dans ma tête. Les vraies faisaient trop mal."],
  ["S", "Maintenant, je mélange. Je ne sais plus ce qui est vrai."],
  ["C", "Tu veux que je t'aide à retrouver ?"],
  ["S", "Oui. Et si c'est trop dur, tu me laisses ma version. C'est toi qui décideras.", "j"],
  ["N", "Le médecin a prévenu ta mère : au bout de dix minutes, Suzanne oublie une conversation. Il ne lui reste que les histoires qu'on lui répète souvent. Les tiennes, donc."],
  ["N", "Chaque fenêtre de la maison est un de ses souvenirs. Quand elle raconte, elle mélange les gens et les dates, et elle exagère. Si une chose paraît peu probable, méfie-toi."],
  ["N", "Mais devant un objet, un détail précis lui revient, et celui-là est juste. Ajoute ce qui est écrit, les photos, et tes propres souvenirs d'enfance : ce seront tes indices."],
  ["N", "Six fois, tu trouveras une vérité qui fait mal. À toi de choisir ce que tu répéteras à Suzanne : la vérité, ou sa version à elle. La fin de l'histoire en dépend."],
  ["S", "On commence par la cuisine. On commence toujours par la cuisine."]];

function fin(S, g) {
  const n = Object.values(S.l).filter(x => x === 'r').length, R = k => r(S, k), L = [];
  let t, id = g;
  if (g === 'personne' && n === 0) id = 'belle';
  if (g === 'lucie' && n === 6) id = 'allumee';
  const garde = S.garde || [];
  if (g === 'lucie') {
    t = id === 'allumee' ? 'La maison allumée' : 'La voix au téléphone';
    L.push(['N', "Tu écris trois pages, puis une seule. L'adresse date de 1989. Tu postes quand même."], ['N', "Onze jours plus tard, à la résidence, le téléphone sonne. Une vieille dame. Un accent du Québec, et dessous, celui d'ici."]);
    L.push(R('octobre') ? ['X', "Je l'ai attendu tout un jeudi, à l'aéroport. J'ai cru que vous aviez changé d'avis."] : ['X', "Henri devait venir. Personne ne m'a dit. J'ai cru que vous aviez changé d'avis."]);
    L.push(['N', "Tu passes le combiné à Suzanne."]);
    L.push(R('quai') ? ['S', "Il y avait un train. J'ai dit une bêtise, sur le quai. Vous êtes au courant ?"] : ['S', "Ma sœur est partie sans se retourner, vous savez."]);
    L.push(R('quai') ? ['X', "Je suis au courant. Le train a sifflé trop tard."] : ['X', "On m'a raconté. Il paraît qu'elle s'est retournée quand même."]);
    L.push(R('ecluse') ? ['S', "Elle sonnait les cloches, ma sœur."] : ['S', "Elle se noyait. J'ai sonné la cloche."], ['X', R('ecluse') ? "Seulement debout sur une caisse." : "Alors elle vous doit une fière chandelle."]);
    L.push(['N', "Suzanne ne sait pas à qui elle parle. Elle ne raccroche pas. Au bout d'un moment, elle fredonne la valse, et la voix, là-bas, chante les notes qui manquent."]);
    L.push(R('atelier') ? ['N', "Claire a écouté, debout près de la porte. Elle tend la main vers le téléphone."] : ['N', "Claire demande qui c'était. « Quelqu'un de la famille », dis-tu. Il faudra bien finir la phrase."]);
    if (id === 'allumee') L.push(['N', "Le soir, tu repasses à la maison et tu allumes toutes les fenêtres. Quand tu le racontes à Suzanne, elle demande qui va payer l'électricité."]);
  } else if (g === 'claire') {
    t = 'Les cheveux roux';
    L.push(['N', "Tu montres la carte percée à Claire. Elle lit la première lettre debout, la deuxième assise. À la cinquième, elle enlève ses lunettes. Elle pleure."], ['K', "Au collège, un garçon m'a demandé d'où je sortais mes cheveux. Maman a répondu : « De chez Bertin. »"]);
    L.push(R('tarte') ? ['S', "C'était mon meilleur fournisseur."] : ['S', "Bertin ? Connais pas."]);
    L.push(['N', "Claire s'assoit par terre, contre le fauteuil."]);
    L.push(R('atelier') ? ['S', "Elle avait des mains toutes petites. Je t'ai portée trente-deux semaines, moi aussi. À ma façon."] : ['S', "Un accouchement facile. Tu n'as pas pleuré. Henri, si."]);
    L.push(R('atelier') ? ['K', "Je sais, maman. Enfin, maintenant je sais."] : ['K', "Oui, maman. Tu m'as raconté."]);
    L.push(R('quai') ? ['N', "Suzanne parle du quai, une fois. Claire écoute jusqu'au bout. Elle met longtemps à répondre, et elle ne dit pas que ce n'est rien."] : ['N', "Plus tard, dans la cuisine, Claire te demande ce que Lucie avait fait de mal. Tu réponds : rien. Tu lui montres le ticket de quai, et les trois mots rayés."]);
    L.push(R('octobre') ? ['N', "Elle garde une seule phrase du mot d'Henri : « Je rentre le 19. » Elle la plie dans son portefeuille."] : ['N', "Le mot d'Henri, c'est à Claire que tu le donnes. À Suzanne, tu apportes des dahlias."]);
    L.push(['N', "Le soir, Claire brosse les cheveux de sa mère. Elles se disputent sur la raie, à gauche ou à droite. C'est une très vieille dispute."]);
  } else if (g === 'suzanne') {
    t = 'Vingt-sept dimanches';
    L.push(['N', "Tu viens le dimanche. Une lettre à chaque fois. Tu mets le ton."], ['S', "Elle écrit bien, cette petite. Qui est-ce ?"], ['C', "Ta sœur."], ['S', "Ah. Elle a l'air de m'aimer beaucoup."]);
    L.push(R('factures') ? ['S', "Moi aussi, je lisais des lettres à quelqu'un. C'étaient des factures. Elle le savait."] : ['S', "Moi aussi, je lisais des lettres à quelqu'un. J'étais très convaincante."]);
    L.push(R('quai') ? ['N', "À la lettre de 1963, elle pleure un peu. Le dimanche suivant, tu la relis. Elle pleure un peu moins. C'est peut-être le hasard."] : ['N', "À la lettre de 1963, elle demande pourquoi Lucie ne revient pas. Tu réponds que c'est loin. C'est vrai aussi."]);
    L.push(R('octobre') ? ['S', "Et Henri ?"] : ['S', "Et Henri, il est au marché ?"], ['C', R('octobre') ? "Il rentre le 19." : "Il cherche la bonne couleur."]);
    L.push(R('atelier') ? ['N', "Un dimanche, elle dit : « Embrasse ma fille pour moi. » Puis, à Claire qui entre : « C'est de la part de ta mère. »"] : ['N', "« Embrasse ma fille pour moi chaque soir. » Suzanne fronce les sourcils. « Quelle fille ? » Tu passes à la ligne suivante."]);
    L.push(['N', "Après la vingt-septième, tu recommences à la première. Elle la trouve formidable."]);
  } else {
    t = id === 'belle' ? 'La belle version' : 'La boîte refermée';
    L.push(['N', "Tu refermes la boîte. Le couvercle ne ferme pas très bien. Il n'a jamais bien fermé."]);
    if (id === 'belle') L.push(['N', "La tarte est de sa main, la médaille est en or, Henri est au marché. Tout tient. C'est une histoire solide, elle a eu soixante ans pour la construire."], ['S', "On a eu une belle vie, non ?"], ['C', "Oui, mamie."], ['N', "La boîte part dans ton coffre, sous la roue de secours. Personne d'autre ne sait."]);
    else {
      L.push(['N', n >= 4 ? "Suzanne sait presque tout, certains jours. Les autres jours, elle sait que quelqu'un d'autre le sait. Ça a l'air de lui suffire." : "Suzanne connaît quelques vérités. Les autres, c'est toi qui les gardes."]);
      L.push(R('atelier') ? ['S', "Il faudra le dire à ta mère. Mais pas un dimanche."] : ['K', "Il y a quoi, dans cette boîte ?"], R('atelier') ? ['C', "Quel jour, alors ?"] : ['C', "Des vieilles lettres."]);
      L.push(R('atelier') ? ['S', "Un jour où j'aurai oublié que je l'ai demandé."] : ['K', "Garde-les. On aura le temps."]);
      L.push(R('octobre') ? ['N', "Avant de partir, elle fait du café. Elle en met de côté dans une tasse."] : ['N', "Avant de partir, elle change l'eau des dahlias."]);
      L.push(['N', "La boîte est chez toi. De temps en temps, tu vérifies qu'elle ferme mal."]);
    }
  }
  L.push(['N', "Ce qui reste : " + garde.map(x => x[0].toLowerCase() + x.slice(1)).join(', ') + ". Et une valse."]);
  return { id, t, L };
}
const FINS = { lucie: 'La voix au téléphone', allumee: 'La maison allumée', claire: 'Les cheveux roux', suzanne: 'Vingt-sept dimanches', personne: 'La boîte refermée', belle: 'La belle version' };
if (typeof module !== 'undefined') module.exports = { ROOMS, ROOM, MENSONGES, ECHOS, ECLATS, PROLOGUE, fin, FINS, LECTURES, seq };
