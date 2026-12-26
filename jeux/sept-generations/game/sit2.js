'use strict';
/* Sept Générations - situations (2/2) : les époques, les légendes, et les échos (ce qui revient). */

/* ============================================================ LES COMMENCEMENTS */
S('premier_loup', { cat: 'epoque', ep: 'commencements', q: v => `Des yeux, la nuit, au bord du pré.`, t: 'Les yeux jaunes', si: () => { const t = til(K.FORET); return B({ t }, t); },
  x: v => `Une louve. Elle vient chaque soir ${de(v.L)}, elle s'assoit, elle regarde la maison. Elle était ici avant. Elle a l'air d'attendre des explications.`,
  c: [['Tendre un piège', v => `La louve a laissé une patte dans le piège, et elle est partie avec les trois autres.`, v => { v.r({ e: 4 }); v.tag('bete'); v.echo('e_louve', 2, { t: v.t }); }],
    ['Lui laisser le bord du pré', v => `On a clôturé vingt pas plus court. La louve a gardé le bord, et les autres loups à distance.`, v => { v.tag('arbre', 2); v.echo('e_louve_ok', 2, { t: v.t }); }],
    ['Lui parler', v => `${v.H.n} lui a parlé tous les soirs d'un hiver. On ne sait pas de quoi. Elle a fini par bâiller.`, v => { v.tag('bete', 3); v.trait(v.H, 'bete'); }, { tr: 'bete' }]] });
S('premier_mort', { cat: 'epoque', ep: 'commencements', sa: [1, 2, 3], q: v => `Il faut choisir où on enterrera les nôtres.`, t: 'Le premier trou', si: () => { const t = some2(tilesOf(K.LANDE, i => !T(i).b)); return B({ t }, t); },
  x: v => `Le vieux valet est mort cette nuit. Il était le premier. Où tu le mets, on mettra tous les autres, et toi avec.`,
  c: [['Sous les arbres', v => `Les morts de la maison dorment ${au(v.L)}, sous les arbres qu'on a laissés exprès.`, v => { T(v.t).b = 'tombes'; T(v.t).k = K.PRE; v.tag('arbre', 2); v.nom(v.t, 'le Repos'); v.flag('repos', v.F); }],
    ['Près de la porte', v => `On passe devant les morts pour entrer. On leur dit bonsoir, d'abord par politesse, puis par habitude.`, v => { const t = NB[MAISON0].find(i => [K.LANDE, K.PRE].includes(T(i).k) && !T(i).b) ?? v.t; T(t).b = 'tombes'; T(t).k = K.PRE; v.nom(t, 'le Repos'); v.tag('table', 2); v.flag('repos', v.F); }],
    ['Dans le champ, sans marque', v => `On l'a mis dans le champ, sans croix. Le blé est venu très beau à cet endroit, et personne n'a su quoi en penser.`, v => { v.tag('silence', 2); v.r({ p: 3 }); }]] });
S('premiere_porte', { cat: 'epoque', ep: 'commencements', sa: [0, 1, 2], q: v => `Les ${v.M.n} sont arrivés avec tout ce qu'ils ont.`, t: 'La deuxième fumée', si: () => ({ h: mais() }),
  x: v => `Une charrette, une chèvre, ${v.C.n} et les siens. Ils voudraient s'installer en face. Jusqu'ici, la vallée, c'était nous. Ils attendent près du gué, le temps qu'on décide si c'est encore vrai.`,
  c: [['Leur prêter les outils', v => `Les ${v.M.n} ont bâti avec nos outils. La scie est revenue affûtée. Il y a deux fumées dans la vallée.`, v => { v.rel(v.h, 4); v.tag('table', 2); v.echo('e_outils', 2.2, { h: v.h }); }, { r: { b: -4 } }],
    ['Leur vendre le bois', v => `Les ${v.M.n} ont payé chaque planche. Leur maison est petite. Ils savent au clou près ce qu'elle nous doit.`, v => { v.tag('or'); v.rel(v.h, 0); }, { r: { b: -3, e: 7 } }],
    ['Montrer l\'autre versant', v => `« Là-haut, c'est libre », a dit ${v.H.n}. Là-haut, il n'y a pas de soleil de novembre à février. Ils y sont allés.`, v => { v.rel(v.h, -4); v.tort(v.h); v.echo('e_versant', 2, { h: v.h }); }]] });

/* ============================================================ LES LONGS HIVERS */
S('froid_livres', { cat: 'epoque', ep: 'froid', q: v => `Il ne reste à brûler que l'escalier.`, t: 'Ce qui brûle encore', si: () => ({}),
  x: v => `Le bois est fini, la neige est à la fenêtre. Il y a l'escalier, le berceau, la grande table, ou la porte des ${ST.hou[0].n}, de l'autre côté de la rivière gelée, où il fait peut-être chaud.`,
  c: [['Brûler la table', v => `On a mangé debout jusqu'en mai. La table a tenu neuf jours.`, v => { v.tag('feu'); v.tag('table', -1); v.r({ b: 4 }); }],
    ['Brûler l\'escalier', v => `On monte aux chambres par une échelle. Les vieux dorment en bas, avec les bêtes, et s'en trouvent bien.`, v => { v.r({ b: 4 }); v.bras(-1); v.tag('feu'); }],
    [v => `Traverser jusque chez les ${ST.hou[0].n}`, v => `Deux familles ont tenu l'hiver dans une seule pièce. On connaît maintenant tous leurs ronflements.`, v => { v.rel(0, 4); v.tag('table', 3); }]] });
S('froid_loups', { cat: 'epoque', ep: 'froid', q: v => `Les loups traversent la rivière gelée.`, t: 'La glace', si: () => { const t = til(K.PRE); return B({ t }, t); },
  x: v => `Huit. Maigres. Ils vont vers ${v.L}. On peut casser la glace : ils n'auront plus de passage, et nous non plus, jusqu'au dégel.`,
  c: [['Casser la glace', v => `On a cassé la glace à la masse. Les loups ont attendu en face. Nous aussi, onze semaines.`, v => { v.bras(-2); for (const h of [0, 1, 2]) v.rel(h, -1); }],
    ['Leur laisser les plus vieilles bêtes', v => `${v.H.n} a attaché deux vieilles brebis au bord. Personne n'a demandé pourquoi elles criaient.`, v => { v.r({ e: -3 }); v.tag('bete'); v.tag('silence'); }],
    ['Dormir avec le troupeau', v => `Toute la maison a dormi ${au(v.L)}, collée aux bêtes. On n'a perdu qu'un chapeau.`, v => { v.tag('bete', 2); v.tag('table'); for (const k of kids(v.H)) v.lien(k, v.H, 1); }]] });
S('froid_ancien', { cat: 'epoque', ep: 'froid', q: v => `${v.a.n} a donné son manteau. On ne sait pas à qui.`, t: 'Le manteau', si: () => { const a = anc() || conj(); return B({ a }, a); },
  x: v => `${v.a.n} grelotte et refuse d'en parler. Il gèle à fendre les pierres. Derrière la bergerie des ${ST.hou[2].n}, quelqu'un porte ce manteau.`,
  c: [['Donner le tien', v => `${v.H.n} a posé son manteau sur les épaules ${de(v.a.n)}. Cet hiver-là, ${il(v.H)} a coupé beaucoup de bois.`, v => { v.lien(v.a, v.H, 3); v.rel(2, 2); v.tag('pardon'); }],
    ['Aller reprendre le manteau', v => `C'était une petite des ${ST.hou[2].n}. Elle l'a rendu tout de suite, plié en quatre. ${v.a.n} ne l'a plus jamais mis.`, v => { v.lien(v.a, v.H, -3); v.rel(2, -3); v.tort(2); }]] });

/* ============================================================ LES MARCHANDS DE BOIS */
S('marine_chef', { cat: 'epoque', ep: 'marine', q: v => `L'homme au manteau bleu a sorti sa bourse.`, t: 'Le prix des hauts', si: () => { const L = tilesOf(K.FORET, i => PENTE[i] === 2); return L.length > 5 && ({ t: L[0] }); },
  x: v => `Il veut les hauts. Tous. Il a posé quarante écus sur la table avant qu'on parle. « Ça repousse », dit-il. Il est né dans un port.`,
  c: [['Prendre les quarante écus', v => `Les hauts sont partis en bateau, et le roi avec, on suppose. ${v.H.n} a vu le ciel à un endroit où il n'y en avait pas.`, v => { let n = 0; for (const i of tilesOf(K.FORET, i => PENTE[i] === 2)) if (n++ < 9) v.kind(i, K.LANDE); v.r({ e: 40 }); v.tag('coupe', 9); v.tag('or', 4); ST.cut += 9; }],
    ['En vendre le quart', v => `${v.H.n} a vendu un arbre sur quatre, en choisissant. L'homme au manteau bleu a dit que c'était bien compliqué.`, v => { let n = 0; for (const i of tilesOf(K.FORET, i => PENTE[i] === 2)) if (n++ < 2) v.kind(i, K.LANDE); v.r({ e: 11 }); v.tag('arbre', 1); v.tag('or'); }],
    ['Repousser la bourse', v => `La bourse a traversé la table dans les deux sens. L'homme en bleu a trouvé une autre vallée, sans peine.`, v => { v.tag('arbre', 4); v.trait(v.H, 'orgueil'); }]] });
S('marine_flotteurs', { cat: 'epoque', ep: 'marine', q: v => `On cherche des bras pour descendre les troncs.`, t: 'Les flotteurs', si: () => { const a = frs() || enf(15, 30); return B({ a }, a); },
  x: v => `Debout sur les troncs, une perche à la main, jusqu'à la mer. Ça paie trois fois les foins. ${v.a.n} a déjà les bottes. Un sur huit ne revient pas, dit-on, mais on dit aussi qu'ils restent là-bas exprès.`,
  c: [[v => `Laisser partir ${v.a.n}`, v => chanceG(v, .65) ? `${v.a.n} est revenu${e(v.a)} avec quinze écus et une boucle d'oreille.` : `${v.a.n} n'est pas revenu${e(v.a)}. La perche, si, trois semaines plus tard, au barrage du moulin d'en bas.`, v => { if (v.g) { v.r({ e: 15 }); v.lien(v.a, v.H, 2); } else { v.mort(v.a); v.r({ e: 5 }); v.tag('exil'); } }],
    ['Cacher les bottes', v => `${v.a.n} a cherché ses bottes une semaine. Quand on les a retrouvées, la rivière avait baissé.`, v => { v.lien(v.a, v.H, -2); }]] });
S('marine_souches', { cat: 'epoque', ep: 'marine', q: v => `Que faire des souches ${du(v.L)} ?`, t: 'Les souches', si: () => { const t = some2([...Array(NT).keys()].filter(i => T(i).ro > .4 && T(i).k === K.LANDE)); return B({ t }, t); },
  x: v => `Elles font mal aux charrues et aux yeux. On peut les arracher et labourer. Les vieux disent qu'une souche tient la terre encore quarante ans, même morte. Les vieux disent beaucoup de choses.`,
  c: [['Les arracher', v => `On a arraché les souches ${du(v.L)} avec quatre bœufs. La terre s'est ouverte comme un pain.`, v => { T(v.t).ro = 0; T(v.t).cf = v.F; v.kind(v.t, K.CHAMP); T(v.t).ro = 0; T(v.t).s = Math.min(100, T(v.t).s + 15); v.tag('coupe', 2); v.r({ b: 5 }); }],
    ['Les laisser, et semer des glands entre', v => `Entre les souches ${du(v.L)}, on a semé des glands. Les sangliers en ont eu la moitié. L'autre moitié suffit.`, v => { T(v.t).k = K.FORET; T(v.t).a = 3; v.tag('arbre', 3); }]] });

/* ============================================================ LA FIÈVRE */
S('fievre_porte', { cat: 'epoque', ep: 'fievre', q: v => `On a peint une croix chez les ${v.M.n}.`, t: 'La croix blanche', si: () => ({ h: mais() }),
  x: v => `Personne n'entre, personne ne sort. ${v.C.n} ${v.M.n} est à la fenêtre et ne demande que de l'eau. Tes enfants sont dans la cour. La cruche est pleine.`,
  c: [['Porter l\'eau tous les jours', v => { const L = home().filter(p => p !== v.H); return chanceG(v, .35) && L.length ? (v.z = pick(L), `${v.H.n} a porté l'eau aux ${v.M.n} pendant quarante jours. Ils ont guéri. ${v.z.n} a pris la fièvre et n'a pas guéri.`) : `${v.H.n} a porté l'eau aux ${v.M.n} pendant quarante jours. Ils ont guéri, presque tous. Nous n'avons rien eu.`; }, v => { v.rel(v.h, 5); v.tag('pardon', 2); if (v.g && v.z) v.mort(v.z); }],
    ['Poser la cruche au milieu du pont', v => `Une cruche pleine, puis une vide, au milieu du pont, chaque jour. Personne ne s'est vu. Tout le monde a compté.`, v => { v.rel(v.h, 2); v.tag('table'); }],
    ['Rentrer les enfants', v => `On a fermé les volets de ce côté-là. ${v.C.n} ${v.M.n} est mort${v.C.s === 'f' ? 'e' : ''} un jeudi. On a su le jour, pas l'heure.`, v => { v.rel(v.h, -4); v.tort(v.h); v.echo('e_volets', 1.6, { h: v.h }); }]] });
S('fievre_remede', { cat: 'epoque', ep: 'fievre', q: v => `${v.a.n} a la fièvre. Un colporteur vend un flacon.`, t: 'Le flacon', si: () => { const a = enf(1, 30) || conj() || frs(); return B({ a }, a); },
  x: v => `Dix écus. L'étiquette est belle. ${v.a.n} voit des poissons au plafond. Il y a aussi la vieille des ${ST.hou[2].n}, qui soigne pour rien, avec des choses qu'elle ne nomme pas.`,
  c: [['Acheter le flacon', v => chanceG(v, .6) ? `C'était de l'eau-de-vie et du miel. ${v.a.n} a dormi deux jours et réclamé de la soupe.` : `C'était de l'eau et du miel. ${v.a.n} est mort${e(v.a)} la troisième nuit. Le flacon est toujours sur l'étagère.`, v => { if (!v.g) v.mort(v.a); }, { r: { e: -10 } }],
    ['Aller chercher la vieille', v => chanceG(v, .7) ? `La vieille des ${ST.hou[2].n} a soufflé, craché, chanté. ${v.a.n} s'est levé${e(v.a)} le dimanche. Elle n'a voulu qu'une poule.` : `La vieille des ${ST.hou[2].n} est restée jusqu'au bout. C'est elle qui a fermé les yeux ${de(v.a.n)}. Elle n'a voulu qu'une poule.`, v => { v.rel(2, 2); if (!v.g) v.mort(v.a); v.tag('table'); }],
    ['Veiller, simplement', v => chanceG(v, .5) ? `${v.H.n} a changé les linges pendant neuf nuits. La dixième, ${v.a.n} a demandé pourquoi il faisait si clair.` : `${v.H.n} tenait la main ${de(v.a.n)}. À un moment, ${il(v.H)} a été ${g2(v.H, 'seul', 'seule')} à tenir.`, v => { v.lien(v.a, v.H, 3); if (!v.g) v.mort(v.a); }]] });
S('fievre_puits', { cat: 'epoque', ep: 'fievre', q: v => `Et si c'était l'eau du village ?`, t: 'Le puits', si: () => { const t = til(K.MAISON); return B({ t }, t); },
  x: v => `Tous les malades boivent au puits ${du(v.L)}. ${v.H.n} l'a remarqué en comptant les cercueils. Le puits, ce sont les ${ST.hou[1].n} qui l'ont creusé, et ils en sont fiers.`,
  c: [['Le dire sur la place', v => `On a condamné le puits ${du(v.L)}. La fièvre est tombée en deux semaines. Les ${ST.hou[1].n} n'ont jamais remercié.`, v => { v.rel(1, -3); v.tag('parole', 2); v.r({ e: 2 }); ST.fl.saufF = 1; v.trait(v.H, 'oeil'); }],
    ['Casser la margelle, la nuit', v => `Quelqu'un a comblé le puits ${du(v.L)} pendant la nuit. On a cherché qui. La fièvre est tombée. On a cessé de chercher.`, v => { v.secret('puits', `C'est ${v.H.n} qui a comblé le puits des ${ST.hou[1].n}.`); v.echo('e_puits', 1.5, { h: 1, k: v.k }); }],
    ['Ne pas s\'en mêler', v => `${v.H.n} a interdit aux siens de boire au village. Aux siens seulement. Cela s'est remarqué plus tard.`, v => { for (const h of [0, 1, 2]) v.rel(h, -1); v.tag('silence', 2); }]] });

/* ============================================================ LA LEVÉE */
S('guerre_tirage', { cat: 'epoque', ep: 'guerre', w: 2, q: v => `Il faut un nom par maison.`, t: 'La liste', si: () => { const a = frs(p => p.s === 'm' && age(p) < 45) || enf(16, 40, p => p.s === 'm'); return B({ a }, a); },
  x: v => `Le sergent attend, la plume en l'air. ${v.a.n} a l'âge. Pour vingt écus, le fils d'un autre irait à sa place : les ${ST.hou[2].n} en ont cinq, et pas de pain.`,
  c: [[v => `Laisser partir ${v.a.n}`, v => chanceG(v, .5) ? `${v.a.n} est revenu${e(v.a)} au bout de quatre ans. ${Il(v.a)} dort assis${e(v.a)}, et ne supporte plus les volailles.` : `${v.a.n} n'est pas revenu${e(v.a)}. Un papier est venu à sa place, avec une faute dans son nom.`, v => { if (v.g) { v.trait(v.a, 'noir'); v.trait(v.a, 'froid'); } else v.mort(v.a); v.tag('sang'); }],
    ['Payer un remplaçant', v => `Un ${ST.hou[2].n} est parti sous le nom ${de(v.a.n)}. Il avait dix-neuf ans, et il a dit merci pour les écus.`, v => { v.tag('or'); v.tag('sang'); v.rel(2, -1); v.echo('e_remplacant', 1.5, { h: 2, a: v.a }); }, { r: { e: -14 } }],
    ['Le cacher dans les hauts', v => `${v.a.n} a passé trois ans dans les bois, là-haut. ${Il(v.a)} en est redescendu${e(v.a)} avec une barbe et la parole courte.`, v => { v.secret('deserteur', `${v.a.n} a fui la levée. On l'a caché${e(v.a)} dans les hauts.`); v.trait(v.a, 'secret'); v.lien(v.a, v.H, 3); v.echo('e_deserteur', 1.3, { a: v.a, k: v.k }); }]] });
S('guerre_requisition', { cat: 'epoque', ep: 'guerre', q: v => `Des soldats comptent les sacs.`, t: 'Pour l\'armée', si: () => ST.res.p > 6 && ({}),
  x: v => `Ils prennent un sac sur deux, contre un papier. Il y a un faux mur au fond de la grange. Un seul coup d'œil de quelqu'un, et tout se sait. ${ST.hou[1].c.n} ${ST.hou[1].n} est là, justement, qui regarde le faux mur.`,
  c: [['Donner un sac sur deux', v => `L'armée a pris la moitié du grain et laissé un papier. Le papier n'a jamais rien valu, sauf comme souvenir.`, v => { v.flag('papier', v.F); }, { r: { p: -7 } }],
    ['Compter sur son silence', v => ST.hou[1].rel >= 0 ? `${ST.hou[1].c.n} ${ST.hou[1].n} a regardé le mur, puis le sergent, et a parlé du temps. On lui doit cela.` : `${ST.hou[1].c.n} ${ST.hou[1].n} n'a rien dit. ${ST.hou[1].c.s === 'f' ? 'Elle' : 'Il'} a seulement toussé, en direction du mur. Ils ont tout pris.`, v => { if (ST.hou[1].rel >= 0) { v.rel(1, 1); v.echo('e_toux', 1.5, { h: 1 }); } else { v.r({ p: -12 }); v.rel(1, -2); v.tag('sang'); } }]] });
S('guerre_blesse', { cat: 'epoque', ep: 'guerre', q: v => `Un soldat ennemi dort dans le foin.`, t: 'L\'autre uniforme', si: () => ({}),
  x: v => `Dix-huit ans, une balle dans la cuisse, un mot qu'il répète et qui veut sûrement dire maman. Au village, une veuve de guerre cherche quelqu'un à haïr.`,
  c: [['Enlever la balle', v => `${v.H.n} a retiré la balle avec un couteau à greffer. Il est resté jusqu'aux moissons. Il fauchait bien, mais dans l'autre sens.`, v => { v.tag('pardon', 3); v.r({ p: 3 }); v.echo('e_soldat', 1.5, {}); }],
    ['Le livrer', v => `On l'a emmené au village. ${v.H.n} n'a pas suivi. On entend très bien, de la maison.`, v => { v.tag('sang', 2); for (const h of [0, 1, 2]) v.rel(h, 1); v.trait(v.H, 'noir'); }],
    ['Lui indiquer le col', v => `${v.H.n} a montré le col du doigt, et donné un bâton. Le bâton est revenu au printemps, posé contre la porte.`, v => { v.tag('table'); }]] });

/* ============================================================ LA LAINE */
S('laine_communaux', { cat: 'epoque', ep: 'laine', q: v => `On veut clore les communaux.`, t: 'La haie', si: () => { const t = some2([K.LANDE, K.PRE].flatMap(k => tilesOf(k, (i, x) => !x.b))); return B({ t, h: 1 }, t); },
  x: v => `L'herbe ${du(v.L)} est à tous depuis toujours. Les ${ST.hou[1].n} proposent de la partager en deux : eux, nous. Une haie, un papier. Les pauvres ont trois chèvres et pas de papier.`,
  c: [['Signer', v => `On a planté la haie en un jour. ${cap(v.L)} ${sg(v.L) ? 'est' : 'sont'} à nous. Les chèvres des autres ont fini à la marmite.`, v => { v.kind(v.t, K.PRE); const n = NB[v.t].find(i => T(i).k === K.LANDE && !T(i).b); if (n !== undefined) v.kind(n, K.PRE); v.rel(1, 2); v.rel(0, -3); v.rel(2, -3); v.tag('or', 3); v.echo('e_haie', 1.6, { t: v.t }); }, { r: { e: 6 } }],
    ['Refuser de signer', v => `${v.H.n} a posé la plume. Les ${ST.hou[1].n} ont clos tout seuls de leur côté. La moitié de l'herbe, c'est encore de l'herbe.`, v => { v.rel(1, -2); v.rel(0, 2); v.rel(2, 2); v.tag('table', 2); }],
    ['Arracher les piquets, la nuit', v => `Trois nuits de suite, les piquets sont repartis à la rivière. La quatrième, on n'en a plus planté.`, v => { v.rel(1, -4); v.tag('sang'); v.tag('table', 2); v.rel(0, 3); }, { tr: 'colere' }]] });
S('laine_fileuse', { cat: 'epoque', ep: 'laine', q: v => `${v.a.n} file plus vite que la machine.`, t: 'Le rouet', si: () => { const a = conj() || frs() || enf(12, 30); return B({ a }, a); },
  x: v => `Un homme de la filature a chronométré ${v.a.n}, à la fenêtre, avec une montre. Il offre une place en ville, un salaire, une chambre. Il parle des doigts ${de(v.a.n)} comme d'un cheval.`,
  c: [['Laisser choisir', v => rnd() < .5 ? `${v.a.n} a demandé à tenir la montre, l'a remontée, et l'a rendue. ${Il(v.a)} est resté${e(v.a)}. On vend son fil sous son nom.` : `${v.a.n} a compté la chambre, le salaire, et les fenêtres. ${Il(v.a)} est resté${e(v.a)}, à cause des fenêtres.`, v => { v.lien(v.a, v.H, 3); v.r({ e: 6 }); }],
    ['Demander le double', v => `L'homme a payé le double, pour un an. ${v.a.n} est revenu${e(v.a)} avec de l'argent et des doigts qui tremblent.`, v => { v.lien(v.a, v.H, -2); v.trait(v.a, 'fragile'); v.tag('or', 2); }, { r: { e: 14 } }]] });
S('laine_brebis', { cat: 'epoque', ep: 'laine', q: v => `L'herbe ${du(v.L)} ne repousse plus.`, t: 'Ras', si: () => { const t = til(K.PRE, i => near(i, K.PRE) > 1); return B({ t, h: 0 }, t); },
  x: v => `Les brebis ont mangé l'herbe, puis les racines. On voit des pierres. Il faudrait vendre la moitié du troupeau, l'année où il vaut le plus. Ou monter plus haut, dans les bois.`,
  c: [['Vendre la moitié', v => `${v.H.n} a vendu la moitié des brebis au plus haut. L'herbe a mis trois ans à y croire.`, v => { v.kind(v.t, K.LANDE); T(v.t).s = Math.min(100, T(v.t).s + 20); }, { r: { e: 12 } }],
    ['Monter dans les bois', v => `Les brebis sont montées dans les bois. Elles aiment surtout les jeunes arbres.`, v => { let n = 0; for (const i of shuffle(tilesOf(K.FORET, i => PENTE[i] === 2))) if (n++ < 2) v.kind(i, K.PRE); v.r({ e: 8 }); v.tag('bete', 2); v.tag('coupe', 2); }],
    ['Marcher jusqu\'aux alpages, l\'été', v => `Vingt jours de marche, huit cents pattes. ${v.H.n} a inventé une route que d'autres suivront.`, v => { v.bras(-3); v.tag('bete', 4); v.r({ e: 7 }); }, { tr: 'bras' }]] });

/* ============================================================ LA ROUTE */
S('route_trace', { cat: 'epoque', ep: 'route', q: v => `La route passera par ${v.L}.`, t: 'Le cordeau', si: () => { const t = some2([K.CHAMP, K.PRE].flatMap(k => tilesOf(k))); return B({ t, h: mais() }, t); },
  x: v => `Un cordeau rouge traverse ${v.L} de part en part. On peut le déplacer de cent pas, chez les ${v.M.n}, contre une bouteille et un sourire. L'homme au cordeau a soif.`,
  c: [['Laisser passer la route', v => `La route coupe ${v.L} en deux. ${v.H.n} vend du cidre au bord, par pure vengeance, puis par goût.`, v => { v.kind(v.t, K.LANDE); v.r({ e: 9 }); v.tag('table'); }],
    ['Offrir la bouteille', v => `La route passe chez les ${v.M.n}. Ils n'ont pas compris pourquoi elle fait un coude.`, v => { v.secret('coude', `Le coude de la route chez les ${v.M.n} a coûté une bouteille.`); v.echo('e_coude', 1.3, { h: v.h, k: v.k }); }, { r: { e: -2 } }],
    ['Offrir un tracé meilleur que le sien', v => `${v.H.n} a dessiné un tracé le long de l'eau, sans toucher un champ. L'homme au cordeau l'a signé de son propre nom.`, v => { for (const h of [0, 1, 2]) v.rel(h, 1); v.tag('pierre', 2); v.r({ e: 3 }); }, { tr: 'oeil' }]] });
S('route_marchand', { cat: 'epoque', ep: 'route', q: v => `Quelqu'un veut acheter l'armoire.`, t: 'L\'armoire', si: () => ({}),
  x: v => `Un monsieur de la ville. Il trouve « authentique » l'armoire ${de(nomDe(0))}. Il en donne vingt écus, le prix d'un cheval. Il propose même de laisser le linge.`,
  c: [['Vendre', v => `L'armoire est partie sur la nouvelle route. Il reste sur le mur un rectangle plus clair, haut comme un homme.`, v => { v.tag('or', 2); v.echo('e_armoire', 1.4, {}); }, { r: { e: 20 } }],
    ['Lui en vendre une autre, « encore plus vieille »', v => `${v.H.n} a vendu une armoire de l'an dernier, vieillie à la chaîne et au purin. Le monsieur a pleuré de joie.`, v => { v.tag('or', 2); v.trait(v.H, 'parole'); }, { r: { e: 14 }, tr: 'parole' }],
    ['Refermer l\'armoire', v => `« Il y a des gens dedans », a dit ${v.H.n}. Le monsieur a ri. Pas ${v.H.n}.`, v => { v.tag('parole'); v.tag('table'); }]] });
S('route_nouveaux', { cat: 'epoque', ep: 'route', q: v => `Une famille s'est installée au bord de la route.`, t: 'Ceux de la route', si: () => { const t = some2(tilesOf(K.LANDE, i => PENTE[i] < 2 && !T(i).b)); return B({ t }, t); },
  x: v => `Ils ont mis une bâche ${au(v.L)}. Ils cuisinent avec de l'ail et parlent avec les mains. On dit au village que des poules disparaissent. On le disait déjà avant.`,
  c: [['Leur vendre la parcelle', v => `La bâche ${du(v.L)} est devenue un mur, puis un toit. On cuisine à l'ail dans toute la vallée.`, v => { v.kind(v.t, K.MAISON); v.tag('table', 2); v.tag('pierre'); v.r({ e: 5 }); v.echo('e_ail', 1.3, { t: v.t }); }],
    ['Les laisser, sans papier', v => `Ils sont restés ${au(v.L)} sans rien demander. C'est vrai qu'on ne leur a rien dit non plus.`, v => { T(v.t).b = 'bache'; v.tag('silence'); v.r({ p: 2 }); }],
    ['Les faire partir avant l\'hiver', v => `Un matin il n'y avait plus que le rond du feu ${au(v.L)}. Les poules ont continué de disparaître.`, v => { v.tag('exil', 2); for (const h of [0, 1]) v.rel(h, 1); }]] });

/* ============================================================ LES ÉTÉS SECS */
S('sec_puits', { cat: 'epoque', ep: 'sec', q: v => `Un sourcier s'arrête net ${au(v.L)}.`, t: 'La baguette', si: () => { const t = some2([...Array(NT).keys()].filter(i => PENTE[i] === 1 && [K.CHAMP, K.PRE, K.LANDE].includes(T(i).k) && !wet(i))); return B({ t }, t); },
  x: v => `Sa baguette tremble, ou ses mains. « Trente pieds. » Creuser prendra l'été, tous les bras, et peut-être rien. Il se paie d'avance, ce qui n'est jamais bon signe.`,
  c: [['Creuser', v => chanceG(v, .62) ? `À trente et un pieds, ${v.H.n} a eu les genoux mouillés. On a crié si fort que les ${ST.hou[0].n} ont cru à un malheur.` : `À quarante pieds, il n'y avait que de la pierre, et l'écho. On s'en sert pour garder le beurre.`, v => { if (v.g) { v.kind(v.t, K.CANAL); v.nom(v.t, 'le Puits'); v.tag('eau', 4); } v.bras(-3); }, { r: { e: -3 } }],
    ['Le payer pour qu\'il se taise', v => `Le sourcier est reparti payé, et muet. ${v.H.n} a planté un bâton ${au(v.L)}, pour le jour où.`, v => { v.echo('e_baton', 1.2, { t: v.t }); }, { r: { e: -2 } }]] });
S('sec_vanne', { cat: 'epoque', ep: 'sec', q: v => `Quelqu'un ferme la vanne la nuit.`, t: 'La vanne', si: () => ({ h: mais() }),
  x: v => `L'eau passe chez les ${v.M.n} avant de passer chez nous. Le jour elle coule. La nuit elle s'arrête. Tu es allongé${e(v.H)} dans l'herbe, et tu vois une lampe approcher. C'est ${v.C.n}, en chemise.`,
  c: [['Se lever et tenir la lampe', v => `${v.H.n} a tenu la lampe pendant que ${v.C.n} ${v.M.n} tournait la vanne. ${duo(v.H, v.C, 'Ils', 'Elles')} ont fini par la laisser à moitié, et par s'asseoir.`, v => { v.rel(v.h, 4); v.tag('pardon', 2); v.tag('eau', 2); }],
    ['Attendre, puis rouvrir', v => `Tout l'été, ${v.C.n} a fermé, ${v.H.n} a rouvert. ${duo(v.H, v.C, 'Ni l\'un', 'Ni l\'une')} ni l'autre n'a dormi. Les poissons sont morts quand même.`, v => { v.rel(v.h, -1); v.tag('silence', 2); v.r({ p: 3 }); }],
    ['Casser la vanne', v => `La vanne est cassée, ouverte pour toujours. Le blé des ${v.M.n} a séché sur pied.`, v => { v.rel(v.h, -4); v.tort(v.h); v.r({ p: 6 }); v.tag('sang', 2); v.echo('e_chien', 1.5, { h: v.h }); }, { tr: 'colere' }]] });
S('sec_pierre', { cat: 'epoque', ep: 'sec', q: v => `La rivière a baissé. Il y a une pierre gravée.`, t: 'La pierre de faim', si: () => { const f = passe(['crue', 'faim', 'secheresse', 'eau', 'coupe', 'eboulement'], 20, 200); return ({ f: f || FA(0) }); },
  x: v => `« Si tu me vois, pleure. » Dessous, des années gravées par des gens qui ont eu soif avant nous. Il reste de la place. Quelqu'un a déjà écrit, plus petit : ${ST.fam}, an ${v.O.y}.`,
  c: [['Graver l\'année', v => `${v.H.n} a gravé l'an ${ST.year} sous l'an ${v.O.y}. Le lendemain, il a plu trois gouttes, par politesse.`, v => { v.tag('parole', 3); v.tag('eau'); }],
    ['Graver autre chose', v => `Sous les années, ${v.H.n} a gravé : « On est encore là. » L'eau est revenue en octobre et a tout caché.`, v => { v.tag('eau', 2); v.tag('pierre', 2); v.trait(v.H, 'orgueil'); }],
    ['En faire un seuil', v => `La pierre est devenue la marche de la maison. Il faut dire que c'était une très belle pierre.`, v => { v.tag('pierre', 2); v.tag('silence'); }]] });

/* ============================================================ LE FILON */
S('mine_offre', { cat: 'epoque', ep: 'mine', w: 3, sa: [0, 1, 2], q: v => `Une compagnie veut la montagne.`, t: 'Le plomb', si: () => { const t = 17; return !ST.fl.mine && ({ t }); },
  x: v => `Trente ans de loyer, une route, du travail. Un ouvrier crache noir derrière le monsieur qui parle. ${ST.fl.moulin ? 'Le meunier demande' : 'On demande'} où ira l'eau qui sort des galeries. « Dans la rivière », dit le monsieur, surpris.`,
  c: [['Signer', v => `La mine s'est ouverte. Le soir, une file de lampes descend de la montagne, comme si elle avait perdu quelque chose.`, v => { v.bat('mine', 17, K.ROC); v.flag('mine'); v.tag('or', 5); v.r({ e: 10 }); v.echo('e_plombeau', 1.5, { t: 17 }); }],
    ['Signer, avec un bassin pour l\'eau', v => `${v.H.n} a exigé un bassin. Le monsieur a trouvé cela charmant, et l'a déduit du loyer.`, v => { v.bat('mine', 17, K.ROC); v.flag('mine'); v.flag('bassin'); v.tag('or', 2); v.tag('eau', 3); v.r({ e: 2 }); v.echo('e_minevide', 1.8, { t: 17 }); }, { r: { b: -5 } }],
    ['Refuser la montagne', v => `La compagnie a percé de l'autre côté. Certaines nuits, on sent la table vibrer. Le loyer, lui, va ailleurs.`, v => { v.tag('arbre', 2); v.rel(1, -2); v.rel(2, -1); }]] });
S('mine_fils', { cat: 'epoque', ep: 'mine', q: v => `${v.a.n} veut descendre à la mine.`, t: 'La lampe au front', si: () => { const a = enf(12, 30) || frs(); return B({ a }, a); },
  x: v => `« On y gagne en un jour ce que tu gagnes en dix. » ${v.a.n} a raison, c'est ce qui t'agace. Au village, les mineurs ont trente ans et l'air d'en avoir soixante.`,
  c: [['Dire oui', v => `${v.a.n} descend six jours sur sept. ${Il(v.a)} pose l'argent sur la table avec des doigts gris.`, v => { v.r({ e: 12 }); v.trait(v.a, 'fragile'); v.lien(v.a, v.H, 1); }],
    ['Descendre une fois, tous les deux', v => `Ils sont descendus ensemble. On n'entend rien, là-dessous, sauf son propre sang. ${v.a.n} n'en a plus reparlé.`, v => { v.lien(v.a, v.H, 3); v.trait(v.a, 'froid'); }],
    ['Dire non', v => `${v.a.n} est descendu${e(v.a)} quand même, sous un autre nom. On l'a su par les bottes.`, v => { v.lien(v.a, v.H, -3); v.r({ e: 3 }); v.trait(v.a, 'fuite'); }]] });
S('mine_greve', { cat: 'epoque', ep: 'mine', sa: [2, 3], q: v => `Les mineurs ont posé leurs lampes.`, t: 'Le tas de lampes', si: () => ({}),
  x: v => `Deux cents lampes éteintes devant la grille. Ils demandent une heure de moins et de l'eau propre. Leurs enfants sont dans ta cour : ici, il y a de la soupe.`,
  c: [['Faire plus de soupe', v => `La soupe a duré sept semaines. Les mineurs ont eu leur heure. L'eau, on verrait.`, v => { v.tag('table', 4); v.rel(2, 2); v.rel(0, 1); v.rel(1, -2); }, { r: { p: -7 } }],
    ['Louer la cour aux gendarmes', v => `Les gendarmes ont payé la cour et le foin. Il y a eu des coups de feu un mardi. On a lavé les pavés le mercredi.`, v => { v.tag('sang', 2); v.tag('or', 2); v.rel(2, -4); v.tort(2); v.echo('e_paves', 1.3, {}); }, { r: { e: 10 } }],
    ['Fermer la cour', v => `${v.H.n} a fermé la grille de la cour. Les enfants sont restés devant, sans bruit, jusqu'au soir.`, v => { v.tag('silence', 2); }]] });

/* ============================================================ LES GÉOMÈTRES */
S('papier_borne', { cat: 'epoque', ep: 'papier', w: 2, q: v => `« À qui est ${v.L} ? » demande le géomètre.`, t: 'À qui', si: () => { const t = some2([K.CHAMP, K.PRE].flatMap(k => tilesOf(k))); return B({ t, h: mais(m => m.rel < 4) }, t); },
  x: v => `Tu as toujours labouré ${v.L}. ${v.C.n} ${v.M.n} dit que son arrière-grand-père aussi. ${T(v.t).f >= 0 ? `Tout ce qu'on sait, c'est ceci : « ${FA(T(v.t).f).x} »` : 'Rien n\'est écrit nulle part.'} Le géomètre trempe sa plume.`,
  c: [['Dire : à nous', v => `Sur la carte, ${v.L} ${sg(v.L) ? 'porte' : 'portent'} le nom des ${ST.fam}. ${v.C.n} ${v.M.n} a regardé sécher l'encre.`, v => { v.rel(v.h, -2); v.tort(v.h); v.r({ e: 3 }); v.tag('or'); }],
    ['Dire : aux deux', v => `Le géomètre n'avait pas de couleur pour « aux deux ». Il a fait des rayures.`, v => { v.rel(v.h, 3); v.tag('table', 2); v.r({ p: -2 }); }],
    [v => `Dire : aux ${v.M.n}`, v => `${v.H.n} a donné ${v.L} d'un mot. ${v.C.n} ${v.M.n} a cherché le piège pendant des mois.`, v => { v.rel(v.h, 5); v.kind(v.t, K.LANDE); v.tag('pardon', 2); }]] });
S('papier_registre', { cat: 'epoque', ep: 'papier', q: v => `Le registre n'a pas le bon nom.`, t: 'Le registre', si: () => ({ a: chef() }),
  x: v => `Le commis a remonté les actes jusqu'à ${nomDe(0)}. À la naissance ${de(nomDe(1))}, une ligne est grattée. Dessous, on lit encore trois lettres, et ce ne sont pas les nôtres.`,
  c: [['Faire écrire la vérité', v => `Le registre dit maintenant ce qu'il disait avant qu'on le gratte. Les ${ST.fam} ne sont pas tout à fait les ${ST.fam}.`, v => { v.tag('parole', 4); v.r({ e: -2 }); }],
    ['Payer le commis', v => `Le commis a trouvé la page très abîmée. Il l'a recopiée au propre.`, v => { v.secret('registre', `${nomDe(1)} ne portait pas le nom des ${ST.fam} à sa naissance.`); v.tag('or'); v.echo('e_registre', 1, { k: v.k }); }, { r: { e: -5 } }],
    ['Demander la page', v => `${v.H.n} garde la page grattée dans un cadre, à l'envers. Les visiteurs croient à une plaisanterie.`, v => { v.tag('parole', 2); v.tag('silence'); }, { tr: 'curieux' }]] });
S('papier_vente', { cat: 'epoque', ep: 'papier', q: v => `La carte est belle. La banque la trouve belle aussi.`, t: 'La signature', si: () => ({}),
  x: v => `Maintenant que la terre est sur du papier, on peut prêter dessus. Trente écus ce soir, contre une signature, et rien d'autre. Le monsieur dit « rien d'autre » deux fois.`,
  c: [['Signer', v => `${v.H.n} a signé. Pour la première fois, la maison était à quelqu'un d'autre, un petit peu.`, v => { v.r({ e: 30 }); v.tag('or', 3); v.echo('e_banque', .9, {}); }],
    ['Rendre la plume', v => `« Nous devons déjà tellement », a dit ${v.H.n}. Le monsieur a demandé à qui. ${v.H.n} a montré les tombes.`, v => { v.tag('parole', 2); }]] });

/* ============================================================ LES DÉPARTS */
S('exode_gare', { cat: 'epoque', ep: 'exode', w: 2, q: v => `${v.a.n} a reçu une lettre de la ville.`, t: 'Une place', si: () => { const a = enf(14, 30) || frs(p => age(p) < 45); return B({ a }, a); },
  x: v => `Une place aux tramways, une chambre avec l'eau. ${v.a.n} a lu la lettre à voix haute, vite, puis l'a posée au milieu de la table. Tout le monde fixe la lettre. Elle ne bouge pas.`,
  c: [['Aller lui acheter une valise', v => `${v.H.n} a choisi une valise solide, trop grande. ${v.a.n} y a mis une pierre du chemin.`, v => { v.part(v.a); v.lien(v.a, v.H, 4); v.echo('e_retour', .9, { a: v.a }); }, { r: { e: -3 } }],
    ['Parler de la maison, de tout ce qu\'il faut faire', v => `${v.a.n} est resté${e(v.a)}, pour le toit, puis pour les foins, puis parce que c'était trop tard.`, v => { v.lien(v.a, v.H, -2); v.trait(v.a, 'noir'); v.bras(1); }],
    ['Dire que tu partirais, à sa place', v => `${v.H.n} a dit : moi, je partirais. ${v.a.n} est resté${e(v.a)} deux ans de plus, vexé${e(v.a)}.`, v => { v.lien(v.a, v.H, 2); v.trait(v.a, 'orgueil'); }, { tr: 'fuite' }]] });
S('exode_maisons', { cat: 'epoque', ep: 'exode', q: v => `Les derniers ${du(v.L)} te donnent leur clé.`, t: 'Le trousseau', si: () => { const t = til(K.MAISON); return B({ t }, t); },
  x: v => `« On reviendra l'été. » Ils ont laissé le chat, le poêle, un calendrier. C'est la quatrième clé cette année. Une maison sans feu tient sept hivers, pas plus.`,
  c: [['Allumer un feu chez eux, le dimanche', v => `Chaque dimanche, ${v.H.n} allume les poêles des absents. De loin, on dirait un village.`, v => { v.bras(-2); v.tag('table', 2); v.r({ b: -3 }); v.echo('e_cles', .9, { t: v.t }); }],
    ['Prendre les pierres et les tuiles', v => `Les pierres ${du(v.L)} ont fait un beau mur. Le chat a suivi les pierres.`, v => { v.kind(v.t, K.LANDE); v.tag('pierre'); v.r({ b: 6, e: 4 }); }],
    ['Laisser entrer les arbres', v => `Un sureau est sorti par la fenêtre ${du(v.L)}. ${v.H.n} a mis la clé au clou, avec les autres.`, v => { v.kind(v.t, K.FORET); T(v.t).a = 5; v.tag('arbre', 2); v.tag('exil'); }]] });
S('exode_photo', { cat: 'epoque', ep: 'exode', q: v => `Un photographe veut toute la famille.`, t: 'Ne bougez plus', si: () => { const L = ST.ppl.filter(p => p.sg && !p.d && p.st === 'parti'); return ({ h: 0, n: L.length }); },
  x: v => `Il plante son trépied devant la porte. « Tout le monde est là ? » ${v.n ? `Il manque ${v.n} personne${v.n > 1 ? 's' : ''}, et tout le monde y pense.` : 'Tout le monde est là, ce qui n\'arrive jamais.'}`,
  c: [['Laisser la place des absents', v => `Sur la photo, il y a des trous entre les gens. C'est la plus ressemblante qu'on ait.`, v => { v.tag('parole', 2); v.tag('table'); for (const p of ST.ppl.filter(p => p.st === 'parti' && !p.d)) v.lien(p, v.H, 1); }, { r: { e: -2 } }],
    ['Demander aux voisins de compléter', v => `Trois voisins ont pris la pose, très droits. Dans cent ans, on leur cherchera une ressemblance.`, v => { v.tag('table', 3); for (const h of [0, 1, 2]) v.rel(h, 1); }, { r: { e: -2 } }],
    ['Photographier la vallée, sans personne', v => `La photo montre la vallée, un mardi, sans personne. On la regarde plus que les autres.`, v => { v.tag('arbre', 2); v.tag('exil'); }, { r: { e: -2 } }]] });

/* ============================================================ LE RAIL */
S('rail_gare', { cat: 'epoque', ep: 'rail', w: 2, q: v => `Où mettre la gare ?`, t: 'La gare', si: () => { const t = some2([K.LANDE, K.PRE, K.CHAMP].flatMap(k => tilesOf(k, (i, x) => PENTE[i] < 2 && !x.b))); return !ST.fl.rail && B({ t }, t); },
  x: v => `L'ingénieur hésite entre notre vallée et celle d'à côté. Il a une montre dans chaque poche. ${cap(v.L)}, dit-il, ce serait parfait. Il faudrait juste que ce soit plat, et à lui.`,
  c: [[v => `Donner ${v.L}`, v => `La gare est ${au(v.L)}. L'horloge avance de quatre minutes, et toute la vallée avec.`, v => { v.bat('rail', v.t); v.nom(v.t, 'la Gare'); v.tag('pierre', 2); v.tag('or', 2); v.r({ e: 8 }); v.echo('e_quai', .9, { t: v.t }); }],
    ['Vendre très cher', v => chanceG(v, .5) ? `L'ingénieur a payé ${v.L} le prix d'une rue de Paris. Il a dit que ce n'était pas son argent.` : `L'ingénieur a rangé ses deux montres. On voit la fumée du train au-dessus de la crête, chez les autres.`, v => { if (v.g) { v.bat('rail', v.t); v.nom(v.t, 'la Gare'); v.r({ e: 24 }); v.tag('or', 4); } else { for (const h of [0, 1, 2]) v.rel(h, -1); } }],
    ['Lui vanter la vallée d\'à côté', v => `${v.H.n} a si bien vanté l'autre vallée que la gare y est. Ici, on se couche encore avec les poules.`, v => { v.tag('arbre', 3); v.rel(1, -2); }]] });
S('rail_vaches', { cat: 'epoque', ep: 'rail', q: v => `Le train a tué deux vaches des ${v.M.n}.`, t: 'Le passage', si: () => ({ h: mais() }),
  x: v => `La barrière était ouverte. C'est la nôtre. ${v.C.n} ${v.M.n} est debout sur la voie, avec une cloche dans chaque main, et le prochain train est dans une heure.`,
  c: [['Donner deux des tiennes', v => `Deux de nos vaches ont changé de rive. Elles ont mis un an à répondre à d'autres noms.`, v => { v.rel(v.h, 3); v.tag('pardon', 2); v.r({ e: -5 }); }],
    ['Accuser la compagnie, ensemble', v => `Les deux familles ont attaqué la compagnie, qui a payé quatre vaches pour ne plus en entendre parler.`, v => { v.rel(v.h, 2); v.r({ e: 5 }); v.tag('parole'); }, { tr: 'parole' }],
    ['Dire que la barrière était fermée', v => `« Elle était fermée », a dit ${v.H.n}. ${v.C.n} ${v.M.n} a posé les deux cloches devant notre porte. Elles y sont encore.`, v => { v.rel(v.h, -4); v.tort(v.h); v.tag('silence', 2); }]] });
S('rail_touriste', { cat: 'epoque', ep: 'rail', q: v => `Des gens en chapeau regardent la vallée.`, t: 'Le point de vue', si: () => { const t = some2([K.LANDE, K.PRE, K.FORET].flatMap(k => tilesOf(k, (i, x) => PENTE[i] === 1 && !x.b))); return B({ t }, t); },
  x: v => `Ils descendent du train pour voir ${v.L}. Juste voir. Ils disent « sublime » et laissent des papiers gras. L'un d'eux demande si on peut dormir dans du vrai foin.`,
  c: [['Vendre une nuit dans du vrai foin', v => `Le vrai foin se loue plus cher qu'un lit. ${v.H.n} met de la lavande dedans, ce qui n'est pas vrai du tout.`, v => { v.r({ e: 9 }); v.tag('or', 2); v.tag('table'); }],
    ['Leur montrer comment on fauche', v => `Quatre notaires ont fauché ${v.L} en gilet. C'était de travers, mais c'était fait.`, v => { v.r({ e: 3, p: 3 }); v.tag('table', 2); }],
    ['Mettre un taureau', v => `Il y a un taureau ${au(v.L)}. Le sublime se regarde maintenant depuis le train.`, v => { v.kind(v.t, T(v.t).k === K.FORET ? K.FORET : K.PRE); v.tag('bete', 2); v.tag('arbre'); }]] });

/* ============================================================ L'INGÉNIEUR */
S('barrage_offre', { cat: 'epoque', ep: 'barrage', w: 9, sa: [1, 2], q: v => `Il attend une réponse. Il a laissé la carte.`, t: 'Le bleu', si: () => ({}),
  x: v => `Le lac couvrirait les champs, le village, la maison, les tombes. Il éclairerait trois villes. ${ST.gen * 28 - 28} ans de ${ST.fam}, et une somme que tu dois relire. Les autres maisons signeront si tu signes.`,
  c: [['Signer', v => `${v.H.n} a signé. L'ingénieur a dit merci au nom des villes. Il restait une génération pour partir.`, v => { v.flag('noyee'); v.r({ e: 60 }); v.tag('or', 4); v.tag('exil', 4); v.tag('eau', 6); }],
    ['Faire signer un refus par toute la vallée', v => ST.hou.reduce((s, h) => s + h.rel, 0) >= 0 ? `Les trois maisons ont signé le refus, l'une sous l'autre, et ${ST.hou[0].c.n} ${ST.hou[0].n} a fait une tache. L'ingénieur a roulé sa carte.` : `Une seule maison a signé avec nous. Les autres se souvenaient. L'ingénieur a compté les signatures, et il a commandé le ciment.`, v => { if (ST.hou.reduce((s, h) => s + h.rel, 0) >= 0) { v.tag('table', 4); v.flag('refus'); } else { v.flag('noyee'); v.r({ e: 25 }); v.tag('eau', 6); v.tag('sang', 2); } }],
    ['Lui montrer les pentes qui glissent', v => cover() < .45 ? `L'ingénieur a regardé les versants nus, la boue, la rivière brune. Un barrage se comblerait en dix ans. Il est parti très vite.` : `L'ingénieur a regardé la forêt, la roche saine, l'eau claire. Il a dit que c'était parfait, justement.`, v => { if (cover() < .45) v.flag('refus'); else { v.rel(0, -1); ST.seen.barrage_offre = 0; ST.last.barrage_offre = -99; ST.fl.insiste = 1; v.echo('e_ingenieur', .3, {}); } }]] });
S('barrage_tombes', { cat: 'epoque', ep: 'barrage', sa: [2, 3], q: v => `On propose de déplacer les morts.`, t: 'Les morts', si: () => ({}),
  x: v => `Au cas où. Une caisse par personne, numérotée. ${v.H.n} a compté : ${ST.ppl.filter(p => p.d && p.st === 'ici').length} des nôtres. Le menuisier demande si on veut les noms, ou si les numéros suffisent.`,
  c: [['Les noms, tous', v => `On a écrit les noms, même ceux des petits. Il a fallu demander à trois familles pour les retrouver tous.`, v => { v.tag('parole', 4); v.tag('table'); }, { r: { e: -6 } }],
    ['Ne pas y toucher', v => `« Ils savent nager », a dit ${v.H.n}. On a ri, parce qu'il fallait bien.`, v => { v.tag('silence'); v.tag('eau', 2); }]] });
S('barrage_lampe', { cat: 'epoque', ep: 'barrage', q: v => `On peut avoir la lumière, tout de suite.`, t: 'L\'interrupteur', si: () => ({ h: 1 }),
  x: v => `L'ingénieur a tiré un fil jusqu'à la cuisine, en cadeau. Une seule ampoule. On voit la poussière, les fissures, les visages. Tout le village est à la fenêtre.`,
  c: [['Ouvrir la porte', v => `Cinquante personnes ont tenu dans la cuisine pour voir l'ampoule. On a joué aux cartes jusqu'à ce qu'elle meure.`, v => { v.tag('table', 3); for (const h of [0, 1, 2]) v.rel(h, 1); }],
    ['Couper le fil', v => `${v.H.n} a coupé le fil et rallumé la lampe. Tout le monde avait l'air plus jeune.`, v => { v.tag('feu'); v.tag('arbre'); v.rel(1, -1); }],
    ['L\'éteindre, la rallumer, l\'éteindre', v => `${v.H.n} a joué avec l'interrupteur jusqu'à minuit. Au matin, ${il(v.H)} dessinait une roue à aubes.`, v => { v.flag('scierie'); v.tag('pierre', 3); }, { tr: 'curieux' }]] });

/* ============================================================ LES LÉGENDES : ouvertes par les parties précédentes */
S('leg_arbre', { cat: 'legende', leg: 'arbre', q: v => `Un enfant demande où est le premier arbre.`, t: 'Le premier arbre', si: () => { const t = til(K.FORET); return B({ t }, t); },
  x: v => `Il parle de l'arbre de la légende, celui qui parle quand on se tait. On t'a dit la même chose à son âge. Tu n'as jamais su lequel c'était. ${cap(v.L)}, peut-être.`,
  c: [['En montrer un au hasard', v => `${v.H.n} a montré un arbre ${au(v.L)}. L'enfant a écouté une heure. Il est revenu avec un message.`, v => { v.tag('arbre', 3); v.nom(v.t, 'l\'Arbre qui parle'); v.trait(v.H, 'oeil'); }],
    ['En planter un', v => `« Le premier, c'est toujours le prochain », a dit ${v.H.n}. L'enfant a trouvé cela un peu facile, mais il a creusé.`, v => { const t = some2(tilesOf(K.LANDE, i => !T(i).b)); if (t >= 0) { v.kind(t, K.FORET); T(t).a = 7; } v.tag('arbre', 4); }]] });
S('leg_eau', { cat: 'legende', leg: 'eau', q: v => `On jette encore du sel dans la rivière.`, t: 'La permission', si: () => ({ h: 2 }),
  x: v => `Une poignée avant de traverser, à cause d'une vieille histoire. Le curé dit que c'est païen. Le sel coûte cher. ${ST.fl.crue ? 'La rivière, elle, a déjà montré qu\'elle comptait.' : 'La rivière n\'a rien fait depuis longtemps. C\'est bien la preuve, disent les vieux.'}`,
  c: [['Continuer', v => `On jette toujours du sel. Les truites de la vallée ont un goût que d'autres nous envient.`, v => { v.tag('eau', 4); v.rel(2, 1); }, { r: { e: -2 } }],
    ['Bâtir un vrai bassin à la place', v => `Avec le prix du sel, on a creusé un bassin. L'eau s'y repose avant de repartir.`, v => { v.flag('digue'); v.tag('eau', 3); v.tag('pierre', 2); }, { r: { b: -5, e: -3 } }],
    ['Interdire', v => `Plus personne ne jette de sel. Devant ${v.H.n}, du moins.`, v => { v.tag('silence'); v.r({ e: 3 }); }]] });
S('leg_pierre', { cat: 'legende', leg: 'pierre', q: v => `Quelqu'un frappe à la maison vide.`, t: 'La maison de trop', si: () => { const t = til(K.MAISON); return B({ t }, t); },
  x: v => `On garde toujours une maison de trop, c'est la règle d'une vieille légende. Ce soir, on y frappe pour de bon : onze personnes, un piano, pas de bagages.`,
  c: [['Donner la maison', v => `Les onze sont restés. Le piano n'est jamais passé par la porte. On l'écoute de dehors.`, v => { v.tag('table', 3); v.tag('pierre', 2); const n = NB[v.t].find(i => T(i).k === K.LANDE && !T(i).b); if (n !== undefined) v.kind(n, K.MAISON); }],
    ['Une nuit, pas plus', v => `Ils sont repartis à l'aube. Le piano est resté dans l'herbe, et il a joué la pluie jusqu'à l'automne.`, v => { v.tag('exil', 2); v.r({ b: 3 }); }]] });
S('leg_or', { cat: 'legende', leg: 'or', q: v => `On creuse la nuit, partout dans la vallée.`, t: 'Les trous', k: 'or', si: () => ({ h: mais() }),
  x: v => `La légende du trésor est revenue. Il y a des trous dans les prés, dans la cave, sous le chien. ${v.C.n} ${v.M.n} t'accuse d'avoir trouvé. Tu n'as rien trouvé. Tu as bien cherché, pourtant.`,
  c: [['Vendre une carte', v => `${v.H.n} a vendu onze cartes, toutes différentes. Un acheteur est revenu dire merci, ce qui a gâché beaucoup de nuits.`, v => { v.r({ e: 12 }); v.tag('or', 3); v.rel(v.h, -1); }],
    ['Semer dans les trous', v => `On a mis un noyer dans chaque trou. Cela fait une drôle d'allée, qui ne va nulle part.`, v => { v.tag('arbre', 4); v.tag('or'); }],
    ['Montrer la marmite, vide', v => `La marmite existait donc. Vide. Les ${v.M.n} ont eu l'air plus tristes que nous.`, v => { v.rel(v.h, 3); v.tag('parole', 2); }]] });
S('leg_sang', { cat: 'legende', leg: 'sang', q: v => `La lame est toujours dans la porte.`, t: 'La lame', k: 'sang', si: () => ({ h: mais() }),
  x: v => `Un couteau planté dans le bois, si vieux qu'on y accroche les chapeaux. ${v.C.n} ${v.M.n} vient de demander, en riant à moitié, s'il est à eux ou à nous.`,
  c: [['Le retirer, à deux', v => `Il a fallu quatre mains pour retirer la lame. Le trou, dans la porte, laisse passer un peu de vent.`, v => { v.rel(v.h, 4); v.M.gr = []; v.tag('pardon', 3); }],
    ['Dire qu\'il tient la porte', v => `« Sans lui, elle tombe », a dit ${v.H.n}. C'était vrai aussi pour autre chose.`, v => { v.tag('sang'); v.tag('silence'); }],
    ['L\'aiguiser', v => `${v.H.n} a aiguisé la lame sans la retirer. On n'y accroche plus les chapeaux.`, v => { v.rel(v.h, -3); v.tag('sang', 3); }, { tr: 'colere' }]] });
S('leg_silence', { cat: 'legende', leg: 'silence', q: v => `La troisième marche sonne creux.`, t: 'La boîte', k: 'ombre', si: () => ({}),
  x: v => `La boîte existe. Elle est légère. Il y a dessus l'écriture d'une autre famille, d'un autre temps : « pas maintenant ». Toute la maison retient son souffle, y compris la maison.`,
  c: [['Ouvrir', v => `Il y avait une dent de lait, un ticket, une mèche blanche, et de la place. ${v.H.n} a ajouté quelque chose avant de refermer.`, v => { v.tag('parole', 3); ST.sec.forEach(s => s.dit = 1); v.trait(v.H, 'curieux'); }],
    ['Pas maintenant', v => `${v.H.n} a remis la boîte sous la marche. ${Il(v.H)} a écrit dessous, plus petit : « moi non plus ».`, v => { v.tag('silence', 3); }]] });
S('leg_pardon', { cat: 'legende', leg: 'pardon', q: v => `Les ${v.M.n} ont apporté un pain.`, t: 'Le pain sur la pierre', k: 'pardon', si: () => { const h = mais(m => m.rel < 1); return B({ h }, h); },
  x: v => `Personne n'a frappé. Le pain est sur la pierre, encore chaud, comme dans la vieille histoire. ${v.M.gr.length ? `Depuis l'an ${FA(v.M.gr[0]).y}, on ne s'est pas dit dix mots.` : 'On se dit à peine bonjour.'} Il est entamé : ils en ont mangé la moitié.`,
  c: [['Manger l\'autre moitié', v => `On a mangé l'autre moitié, sans parler. Il était trop salé. Personne ne l'a dit, d'un côté ni de l'autre.`, v => { v.rel(v.h, 5); v.M.gr = []; v.tag('pardon', 3); }],
    ['Le donner aux poules', v => `Les poules ont eu le pain. ${v.H.n} n'a pas mangé ce soir-là non plus.`, v => { v.rel(v.h, -3); v.tag('sang'); v.trait(v.H, 'orgueil'); }]] });
S('leg_exil', { cat: 'legende', leg: 'exil', q: v => `L'assiette de l'absent a servi.`, t: 'L\'assiette', k: 'exil', si: () => ({}),
  x: v => `On la met à chaque repas, à cause d'une histoire de soupe. Ce matin, elle est sale. La porte était fermée. Le chien n'a pas aboyé, il a l'air content.`,
  c: [['La laver et la remettre', v => `L'assiette sert une fois par an, à peu près. On fait un peu plus de soupe, ces semaines-là.`, v => { v.tag('table', 3); v.tag('exil'); v.r({ p: -2 }); }],
    ['Veiller toute la nuit', v => `${v.H.n} a veillé, et a vu. ${Il(v.H)} n'a rien raconté. ${Il(v.H)} a seulement ajouté une chaise.`, v => { const L = ST.ppl.filter(p => p.st === 'parti' && !p.d && p.sg); if (L.length) { L[0].st = 'ici'; v.lien(L[0], v.H, 3); fact(`${L[0].n} dort de nouveau sous le toit.`, { w: [L[0]], c: [v.F, L[0].pf ?? -1], k: 'exil' }); } v.tag('silence'); v.tag('table'); }]] });
S('leg_table', { cat: 'legende', leg: 'table', q: v => `La table est trop longue pour la pièce.`, t: 'Trop longue', k: 'table', si: () => ({ h: mais() }),
  x: v => `Elle est comme dans la légende : taillée exprès trop grande. Un bout dépasse par la porte. On peut la scier. On peut aussi abattre le mur.`,
  c: [['Abattre le mur', v => `On a abattu le mur. Le bout de table qui dépassait s'est trouvé au milieu, avec des ${v.M.n} autour.`, v => { v.rel(v.h, 3); v.tag('table', 4); v.tag('pierre'); }, { r: { b: -4 } }],
    ['Scier', v => `Avec le morceau scié, on a fait un banc. Il est dehors, il est toujours pris.`, v => { v.r({ b: 2 }); v.tag('table'); }]] });
S('leg_bete', { cat: 'legende', leg: 'bete', q: v => `La pouliche grise ne veut que ${v.a.n}.`, t: 'La pouliche', k: 'bete', si: () => { const a = enf(4, 26) || frs() || conj(); return B({ a }, a); },
  x: v => `Elle porte le nom de la jument de la légende, comme toutes les premières pouliches. Un officier en offre quinze écus. ${v.a.n} s'est couché${e(v.a)} dans la paille, entre ses pattes, et fait semblant de dormir.`,
  c: [['Refuser l\'officier', v => `La pouliche grise est restée. ${v.a.n} et elle ont vieilli de la même façon, par les genoux.`, v => { v.lien(v.a, v.H, 4); v.tag('bete', 4); v.trait(v.a, 'bete'); }],
    ['Vendre', v => `La pouliche est partie à la guerre. Elle est revenue seule, un soir de neige, avec une selle qui n'était pas de chez nous.`, v => { v.lien(v.a, v.H, -3); v.tag('bete', 3); }, { r: { e: 15 } }]] });
