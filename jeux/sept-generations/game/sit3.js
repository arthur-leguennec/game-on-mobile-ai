'use strict';
/* Sept Générations - les échos : ce qui a été fait, tu ou refusé revient une à deux générations plus tard.
   v.O est le fait d'origine ; le joueur peut toujours remonter jusqu'à lui. */
const E_ = (id, o) => S(id, { cat: 'echo', echo: 1, q: () => '', ...o });
const fut = p => p && !p.d;                                                     // encore en vie
const enfDe = (p, o = {}) => { const s = o.s || (chance(.5) ? 'f' : 'm'), sp = { g: mkGenes(), tr: rollTraits(2), s: p.s === 'f' ? 'm' : 'f', i: -1, ma: -1, pa: -1, sg: 0 }; const g = {}; for (const k in GENES) g[k] = chance(.6) ? p.g[k] : sp.g[k]; return person({ s, b: ST.year - 18 - ri(6), pa: p.s === 'm' ? p.i : -1, ma: p.s === 'f' ? p.i : -1, g, tr: [p.tr[0], rollTraits(1, [p.tr[0]])[0]].filter(Boolean), sg: 1, ge: ST.gen, st: 'ici', ...o }); };

/* ---- ceux qui reviennent */
E_('e_retour', { k: 'exil', t: 'Le portail', si: v => v.a.st === 'parti',
  x: v => fut(v.a) ? `Quelqu'un tient le portail sans le pousser. ${age(v.a)} ans, des chaussures de ville. C'est ${v.a.n}. ${Il(v.a)} dit ${que(il(v.a))} passait par là. Personne ne passe par ici.` : `Une malle arrive, avec une étiquette au nom ${de(v.a.n)}, mort${e(v.a)} loin d'ici. Dedans, des outils que personne ne sait nommer, et la terre d'un autre pays dans un mouchoir.`,
  c: [['Ajouter une assiette', v => `${v.a.n} s'est assis${e(v.a)} à son ancienne place. Il y avait quelqu'un dessus. On s'est poussé.`, v => { v.rentre(v.a); v.lien(v.a, v.H, 2); v.tag('table', 2); v.tag('pardon'); v.r({ e: 6 }); }, { si: v => fut(v.a) }],
    ['Demander ce qu\'il reste à demander', v => `${v.a.n} a rapporté des graines, une langue, un peu d'argent, et l'habitude de dormir la fenêtre ouverte. ${Il(v.a)} est reparti${e(v.a)} avec un sac de terre.`, v => { v.lien(v.a, v.H, 2); v.r({ e: 12 }); for (const i of tilesOf(K.CHAMP)) T(i).s = Math.min(100, T(i).s + 6); }, { si: v => fut(v.a) }],
    ['Se servir des outils', v => `On a fini par comprendre à quoi servait le plus petit. Il manquait depuis toujours.`, v => { v.bras(2); v.tag('exil'); v.r({ e: 5 }); }, { si: v => !fut(v.a) }],
    ['Mêler les deux terres', v => `${v.H.n} a versé le mouchoir au pied de la maison. Il y pousse une fleur bleue que le curé ne connaît pas.`, v => { v.tag('parole'); v.tag('table'); }, { si: v => !fut(v.a) }]] });
E_('e_lettre', { k: 'exil', t: 'Le timbre étranger', si: v => v.a.st === 'parti' && fut(v.a),
  x: v => `Une lettre ${de(v.a.n)}, partie en l'an ${v.O.y}. Elle a voyagé plus que nous tous. ${Il(v.a)} a une boutique, deux enfants, et une question : est-ce que la porte grince toujours ?`,
  c: [['Répondre : oui', v => `On a répondu : oui, elle grince. Depuis, une enveloppe arrive chaque Noël, avec des billets et des cheveux d'enfant.`, v => { v.lien(v.a, v.H, 4); v.r({ e: 5 }); v.tag('parole'); }],
    ['Envoyer le gond', v => `${v.H.n} a dévissé le gond et l'a mis dans un paquet. La porte ne grince plus. Elle grince là-bas.`, v => { v.lien(v.a, v.H, 5); v.tag('table'); v.tag('exil'); }],
    ['Ne pas répondre', v => `La lettre est dans le tiroir aux ficelles. Il n'y en a pas eu d'autre.`, v => { v.lien(v.a, v.H, -4); v.tag('silence'); }]] });
E_('e_colis', { k: 'exil', t: 'La liste', si: v => v.a.st === 'parti' && fut(v.a),
  x: v => `Un colis ${de(v.a.n)}, parti${e(v.a)} en l'an ${v.O.y}. Dedans, un bocal de terre rouge et une liste de ce qui lui manque. La soupe est en troisième. Nous sommes en cinquième.`,
  c: [['Envoyer la soupe, séchée', v => `On a séché des raves, du lard et du thym. La réponse tenait en un mot, avec une tache dessus.`, v => { v.lien(v.a, v.H, 4); v.tag('table', 2); }, { r: { p: -5 } }],
    ['Remplir le bocal de notre terre', v => `${v.a.n} a planté un haricot dans notre terre, là-bas. Il pousse penché. ${Il(v.a)} dit que c'est vers nous.`, v => { v.lien(v.a, v.H, 3); v.tag('exil', 2); }],
    ['Lire la liste à table', v => `${v.H.n} a lu la liste tout haut, et s'est arrêté${e(v.H)} après la quatrième ligne.`, v => { v.lien(v.a, v.H, -2); v.tag('silence'); }]] });
E_('e_branche', { k: 'sang', t: 'Le même nez', si: v => ({ a: v.a.i }),
  x: v => `Un${v.a.i % 2 ? 'e jeune femme' : ' jeune homme'} sur le seuil, avec notre nez. « ${g2(v.a, 'Mon père', 'Ma mère')} s'appelait ${v.a.n}. En l'an ${v.O.y}, il y a eu une clé, ou une porte. On m'a toujours dit que la moitié de cette maison était à nous. »`,
  c: [['Ouvrir la moitié de la maison', v => `La branche ${de(v.a.n)} habite l'aile du bas. On se dispute pour le four, comme une vraie famille.`, v => { const p = enfDe(v.a, { s: v.a.i % 2 ? 'f' : 'm', ge: ST.gen + (age(v.H) > 40 ? 1 : 0) }); p.n = p.n; v.lien(p, v.H, 1); v.tag('pardon', 3); v.tag('table', 2); v.r({ p: -4 }); fact(`${p.n}, ${fils(p)} ${de(v.a.n)}, est revenu${e(p)} vivre là d'où l'on était parti.`, { w: [p, v.a], c: [v.F], k: 'exil' }); }],
    ['Payer la moitié', v => `On a compté l'argent sur le seuil. Le nez, exactement le nôtre, est reparti sans entrer.`, v => { v.tag('or', 2); v.tag('sang'); }, { r: { e: -12 } }],
    [v => `Dire que ${v.a.n} n'a jamais existé`, v => `« Connais pas », a dit ${v.H.n}. L'autre a regardé le portrait derrière ${lui(v.H)}, puis son nez, puis ses chaussures.`, v => { v.secret('branche', `Les enfants ${de(v.a.n)} vivent de l'autre côté du col, et savent ce qu'on leur doit.`); v.tag('sang', 2); v.echo('e_feugrange', 1.2, { a: v.a, k: v.k }); }]] });
E_('e_feugrange', { k: 'sang', t: 'La grange', si: v => 1,
  x: v => `La grange a brûlé cette nuit, foin compris. Dans la cendre, un médaillon : le visage ${de(v.a.n)}, ${g2(v.a, 'celui', 'celle')} dont on avait dit, en l'an ${v.O.y}, ${g2(v.a, 'qu\'il', 'qu\'elle')} n'avait jamais existé.`,
  c: [['Aller de l\'autre côté du col', v => `${v.H.n} a passé le col avec le médaillon. Ils étaient neuf, avec le même nez. On a parlé jusqu'à ce que quelqu'un serve à boire.`, v => { v.r({ b: -5, p: -3 }); v.tag('pardon', 3); v.tag('parole', 2); vu(v); }],
    ['Reconstruire, plus haut, avec un chien', v => `La nouvelle grange a une serrure, un chien, et une fenêtre qui donne sur le col.`, v => { v.tag('sang', 2); }, { r: { b: -8, p: -4 } }]] });
E_('e_cousins', { k: 'sang', t: 'Les cousins', si: v => 1,
  x: v => `${v.a.n} est entré${e(v.a)} chez les ${v.M.n} en l'an ${v.O.y}. Cela fait beaucoup de cousins. Ils arrivent ce dimanche, tous, avec un gigot et une idée : faire les moissons ensemble, terres mêlées.`,
  c: [['Mêler les moissons', v => `On a fauché les deux rives comme une seule. Le soir, on ne savait plus à qui était quelle faux.`, v => { v.rel(v.h, 3); v.r({ p: 6 }); v.tag('table', 3); v.bras(2); }],
    ['Manger le gigot, garder les terres', v => `Le gigot était très bon. On s'est quittés contents, chacun de son côté de la haie.`, v => { v.rel(v.h, 1); v.r({ p: 2 }); }]] });
E_('e_panier', { k: 'berceau', t: 'La même broderie', si: v => fut(v.a) && v.a.st === 'ici',
  x: v => `${v.a.n} a ${age(v.a)} ans. Au marché, ${il(v.a)} s'est arrêté${e(v.a)} devant un drap des ${v.M.n}, avec la même broderie que le sien. ${dit(v) ? 'On lui avait tout dit. Cela n\'aide pas autant qu\'on croit.' : 'On ne lui avait jamais rien dit.'} ${Il(v.a)} pose le drap sur la table et attend.`,
  c: [['Dire tout ce que tu sais', v => `${v.a.n} a écouté jusqu'au bout. Puis ${il(v.a)} a dit : « Le poulailler est resté ouvert », et ${il(v.a)} est allé${e(v.a)} le fermer.`, v => { v.lien(v.a, v.H, 3); v.tag('parole', 2); vu(v); }],
    ['L\'accompagner chez eux', v => `Les ${v.M.n} ont pâli tous ensemble. Une femme a dit un prénom qui n'était pas ${v.a.n}. On est restés dîner. C'était affreux, puis moins.`, v => { v.rel(v.h, 2); v.tag('pardon', 2); v.lien(v.a, v.H, 2); vu(v); }],
    ['Dire que toutes les broderies se ressemblent', v => `${v.a.n} a replié le drap. Le lendemain, ${il(v.a)} dormait à l'étable. Par goût, disait-${il(v.a)}.`, v => { v.lien(v.a, v.H, -4); v.trait(v.a, 'fuite'); v.tag('silence', 2); }]] });
/* ---- terre et partage */
E_('e_champfrere', { k: 'terre', t: 'Le champ rendu', si: v => 1,
  x: v => `La terre donnée à ${v.a.n} en l'an ${v.O.y} a prospéré. ${fut(v.a) ? `${Il(v.a)} n'a pas` : `Ses héritiers n'ont pas`} oublié. Un notaire apporte un papier : le champ revient, avec ce qui a poussé dessus.`,
  c: [['Accepter, et changer l\'enseigne', v => `${cap(v.L)} est revenu${v.L.startsWith('la ') ? 'e' : ''} dans la famille, avec un verger qu'on n'avait pas planté.`, v => { v.kind(v.t, K.CHAMP); T(v.t).s = 95; v.r({ p: 5 }); v.tag('table', 2); }],
    ['Le laisser à qui le travaille', v => `On a rendu le papier au notaire. Le valet qui labourait ${v.L} depuis dix ans n'a rien dit. Il a labouré plus droit.`, v => { v.tag('pardon', 2); v.tag('table'); for (const h of [0, 1, 2]) v.rel(h, 1); }]] });
E_('e_moitie', { k: 'sang', t: 'La haie coupée en deux', si: v => 1,
  x: v => `En l'an ${v.O.y}, on avait refusé la moitié à ${v.a.n}. ${fut(v.a) ? Il(v.a) : 'Son petit-fils'} vient de couper toute la haie ${du(v.L)}, exactement au milieu, au cordeau. Une haie de cent ans. La coupe est magnifique.`,
  c: [['Replanter ensemble', v => `La haie a été replantée à quatre mains. Elle est deux fois plus large, et personne ne sait à qui elle est.`, v => { v.tag('pardon', 3); v.tag('arbre', 2); v.lien(v.a, v.H, 3); v.bras(-1); }],
    ['Donner enfin la moitié', v => `La moitié ${du(v.L)} a changé de mains, avec une génération de retard. On a compté les intérêts en silence.`, v => { v.kind(v.t, K.LANDE); v.r({ p: -3 }); v.tag('pardon', 2); v.lien(v.a, v.H, 2); }],
    ['Couper l\'autre haie', v => `${v.H.n} a coupé l'autre haie, au milieu aussi. Le vent traverse maintenant les deux maisons.`, v => { v.tag('sang', 3); T(v.t).s = Math.max(5, T(v.t).s - 15); }, { tr: 'colere' }]] });
E_('e_chene', { k: 'terre', t: 'La place du chêne', si: v => 1,
  x: v => `Le grand chêne ${du(v.L)} est tombé en l'an ${v.O.y}. ${v.O.w.length ? qui(v.O).n + ' disait que ce n\'était qu\'un arbre. ' : ''}Depuis que ses racines ont pourri, la terre s'affaisse, et le puits d'en dessous se trouble. Quelqu'un a gardé un gland dans une boîte.`,
  c: [['Planter le gland', v => `On a planté le gland au même endroit. Il fait la hauteur d'une botte. On retire son chapeau quand même.`, v => { v.kind(v.t, K.FORET); T(v.t).a = 4; v.tag('arbre', 4); v.nom(v.t, 'le Petit Chêne'); }],
    ['Combler avec des pierres', v => `Quarante charrettes de pierres ${au(v.L)}. La terre a cessé de descendre, sans dire pour combien de temps.`, v => { v.bras(-2); v.tag('pierre', 2); T(v.t).ro = .8; }]] });
E_('e_source_ok', { k: 'eau', t: 'Le deuxième seau', si: v => 1,
  x: v => `Notre puits est à sec. En l'an ${v.O.y}, on avait partagé la source avec les ${v.M.n}. Ce matin, deux seaux pleins attendent devant la porte. Personne n'a frappé.`,
  c: [['Boire', v => `On a bu l'eau des ${v.M.n}, qui était aussi la nôtre. Elle avait le goût des seaux.`, v => { v.rel(v.h, 2); v.r({ p: 5 }); v.tag('eau', 2); v.tag('table'); }],
    ['Bâtir une vraie fontaine, pour tous', v => `Il y a une fontaine ${au(v.L)}, avec deux becs. Les enfants des deux maisons se battent pour le même.`, v => { v.rel(v.h, 3); v.tag('eau', 4); v.tag('pierre', 2); for (const h of [0, 1, 2]) v.rel(h, 1); }, { r: { b: -4, e: -2 } }]] });
E_('e_source_non', { k: 'eau', t: 'L\'eau détournée', si: v => 1,
  x: v => `La source ${du(v.L)} ne coule plus. En remontant, on a trouvé un tuyau de bois, neuf, bien posé, qui mène chez les ${v.M.n}. « Demandez donc », a dit ${v.C.n}, « ce que ${qui(v.O).n} nous a répondu en l'an ${v.O.y}. »`,
  c: [['Demander un seau', v => `${v.H.n} a demandé. ${v.C.n} ${v.M.n} a laissé passer un moment, le temps d'un grand-père, puis a rempli le seau.`, v => { v.rel(v.h, 4); v.M.gr = []; v.tag('pardon', 3); v.tag('eau', 2); }],
    ['Couper le tuyau', v => `Le tuyau a été coupé, réparé, coupé. L'eau, pendant ce temps, est allée ailleurs.`, v => { v.rel(v.h, -3); v.tort(v.h); v.tag('sang', 2); for (const i of [v.t, ...NB[v.t]]) T(i).s = Math.max(5, T(i).s - 10); }],
    ['Payer l\'eau', v => `On paie notre propre eau, au seau, au prix que ${qui(v.O).n} avait fixé. Il était élevé.`, v => { v.rel(v.h, 1); v.tag('or'); }, { r: { e: -9 } }]] });
E_('e_marais', { k: 'terre', t: 'Où va l\'eau', si: v => 1,
  x: v => `Depuis qu'on a asséché ${v.L}, en l'an ${v.O.y}, la rivière ne sait plus où poser ses crues. Et la terre noire, à force de sécher, s'envole. On voit ${v.L} passer dans le ciel, les jours de vent.`,
  c: [['Rendre le marais', v => `On a rouvert les fossés. En un hiver, les grenouilles avaient retrouvé l'adresse.`, v => { v.kind(v.t, K.PRE); T(v.t).b = 'saules'; v.flag('digue'); v.tag('eau', 4); v.r({ p: -3 }); }],
    ['Planter une haie, continuer à semer', v => `Une haie d'aulnes retient ce qui reste ${du(v.L)}. C'est encore beaucoup, à condition de ne pas creuser.`, v => { T(v.t).s = Math.max(5, T(v.t).s - 25); v.tag('arbre', 2); v.bras(-1); }]] });
E_('e_meunier', { k: 'or', t: 'Un sac sur six', si: v => T(v.t).b === 'moulin',
  x: v => `Un sac sur dix, avait-on dit en l'an ${v.O.y}. Aujourd'hui c'est un sur six. Le petit-fils du meunier a une montre en or et ne se lève plus quand on entre.`,
  c: [['Bâtir un second moulin, à bras', v => `Une meule à bras dans la grange. Tout le village vient y transpirer. Le meunier a retrouvé l'usage de ses jambes.`, v => { v.tag('table', 2); v.tag('pierre'); v.r({ p: 5 }); }, { r: { b: -5 } }],
    ['Racheter la roue', v => `Le moulin est à nous. Le petit-fils du meunier y travaille encore, à un sac sur dix.`, v => { v.r({ p: 5 }); v.tag('or', 2); }, { r: { e: -12 } }],
    ['Payer', v => `On paie un sac sur six. La montre du meunier donne l'heure à toute la vallée.`, v => { v.r({ p: -5 }); }]] });
E_('e_scierie', { k: 'coupe', t: 'La lame a faim', si: v => T(v.t).b === 'scierie',
  x: v => `La scierie a tout pris à portée de charrette. Les ${v.M.n} veulent le reste, ou fermer. Huit familles vivent de cette lame. ${qui(v.O).n}, en l'an ${v.O.y}, n'avait pas demandé ce qui se passerait après.`,
  c: [['Lui donner encore trois ans de bois', v => `La lame a mangé trois ans de plus. Puis on a entendu le silence, qui était prévu.`, v => { let n = 0; for (const i of shuffle(tilesOf(K.FORET, (i, t) => t.a > 25))) if (n++ < 4) v.kind(i, K.LANDE); v.r({ e: 14, b: 8 }); v.tag('coupe', 4); v.rel(v.h, 1); }],
    ['Fermer, et payer un hiver aux huit familles', v => `La scierie est fermée. On a payé un hiver aux huit familles. Six sont restées, à faire des sabots.`, v => { ST.fl.scierie = 0; T(v.t).b = 'ruine'; v.tag('table', 3); v.tag('arbre', 2); v.rel(v.h, -2); }, { r: { e: -10 } }],
    ['La faire travailler sur les arbres morts', v => `La scierie ne coupe plus que ce qui tombe. Elle fait des violons, un par mois. On les entend moins que la lame, et mieux.`, v => { v.tag('arbre', 4); v.r({ e: 4 }); }, { tr: 'batir' }]] });
E_('e_ble', { k: 'terre', t: 'La rouille', si: v => 1,
  x: v => `Le blé court a rougi en une semaine, partout, du même mal. Le marchand de l'an ${v.O.y} n'existe plus. L'ancien blé résistait, dit-on. On l'a brûlé un soir sans vent.`,
  c: [['Chercher un épi oublié', v => chanceG(v, .5) ? `On a trouvé onze épis de l'ancien blé, sur le talus du cimetière. On les a semés à la main, comme des perles.` : `On a fouillé trois greniers et deux nids de souris. Rien. Il a fallu changer de plante, et de pain.`, v => { v.r({ p: -6 }); if (v.g) { v.tag('parole', 2); for (const i of tilesOf(K.CHAMP)) T(i).s = Math.min(100, T(i).s + 12); } }],
    ['Acheter la nouvelle semence', v => `On a acheté le blé suivant, celui qui résiste à ce qu'avait apporté le précédent.`, v => { v.r({ p: 2 }); v.tag('or'); }, { r: { e: -10 } }]] });
E_('e_bouteille', { k: 'arbre', t: 'La bouteille cachetée', si: v => 1,
  x: v => `Les blés neufs ont tous attrapé la rouille, la vallée est rouge. Sur l'étagère, une bouteille cachetée : « l'an ${v.O.y}, au cas où ». C'est l'écriture ${de(qui(v.O).n)}. C'est le cas.`,
  c: [['La semer, et en donner aux autres', v => `La poignée ${de(qui(v.O).n)} a nourri quatre maisons, au bout de trois ans. On a remis une bouteille sur l'étagère.`, v => { v.r({ p: 4 }); for (const h of [0, 1, 2]) v.rel(h, 2); v.tag('table', 3); v.tag('arbre', 2); }],
    ['La semer, et vendre la récolte', v => `Le seul blé sain de la vallée s'est vendu grain par grain. Les autres ont fait semblant de trouver le prix normal.`, v => { v.r({ e: 20, p: 4 }); v.tag('or', 3); for (const h of [0, 1, 2]) v.rel(h, -1); }]] });
E_('e_digue', { k: 'crue', t: 'L\'autre rive', si: v => 1,
  x: v => `La digue de l'an ${v.O.y} a tenu. L'eau est donc allée en face, chez les ${v.M.n}. Ils ont perdu l'étable et le grand-père. ${v.C.n} ${v.M.n} regarde notre digue, depuis l'eau, jusqu'à la taille.`,
  c: [['Ouvrir la digue', v => `On a ouvert la digue à la pioche. L'eau s'est partagée en deux colères plus petites.`, v => { v.rel(v.h, 5); v.r({ p: -6 }); v.flag('digue', 1); T(v.t).s = Math.max(5, T(v.t).s - 20); v.tag('pardon', 3); v.tag('eau', 2); }],
    ['Les loger, garder la digue', v => `Les ${v.M.n} ont dormi trois mois dans notre grange, à l'abri de notre digue. Ils pliaient leurs couvertures très bien. Trop bien.`, v => { v.rel(v.h, 0); v.r({ p: -4 }); v.tag('table'); }],
    ['Dire que l\'eau va où elle veut', v => `« L'eau va où elle veut », a dit ${v.H.n}. Les ${v.M.n} savaient qui l'avait poussée.`, v => { v.rel(v.h, -5); v.tort(v.h); v.tag('sang', 3); v.echo('e_chien', 1, { h: v.h }); }]] });
E_('e_pot', { k: 'or', t: 'Le blé trop vert', si: v => 1,
  x: v => `Un orage a ouvert ${v.L}. Le pot que ${qui(v.O).n} avait rebouché en l'an ${v.O.y} est là, au grand jour, et trois enfants jouent aux billes avec les pièces d'un roi mort.`,
  c: [['Les laisser jouer', v => `Les enfants ont joué l'or et l'ont perdu contre des agates. Chacun pense avoir fait une bonne affaire.`, v => { v.tag('table', 2); v.r({ e: 3 }); }],
    ['Ramasser l\'or', v => `${v.H.n} a échangé les pièces contre de vraies billes. Les enfants ont trouvé que c'était un très bon marché. ${v.H.n} aussi.`, v => { v.r({ e: 16 }); v.tag('or', 3); }]] });
E_('e_baton', { k: 'eau', t: 'Le bâton a fleuri', si: v => T(v.t).k !== K.MAISON,
  x: v => `Le bâton planté ${au(v.L)} en l'an ${v.O.y}, là où le sourcier s'était arrêté, a fait des feuilles. Un bâton sec. Il y a bien de l'eau, en dessous.`,
  c: [['Creuser à cet endroit', v => `L'eau était à douze pieds. ${qui(v.O).n} avait planté le bâton un peu trop à gauche, mais on ne va pas chipoter.`, v => { v.kind(v.t, K.CANAL); v.nom(v.t, 'le Puits au bâton'); v.tag('eau', 4); }, { r: { b: -3 } }],
    ['Laisser le bâton boire tout seul', v => `C'est un saule, maintenant. On s'assoit dessous et on n'a plus soif, ce qui revient au même.`, v => { v.tag('arbre', 3); T(v.t).b = T(v.t).b || 'saules'; }]] });
/* ---- voisins : dettes et rancunes */
E_('e_borne', { k: 'voisins', t: 'Six pas, encore', si: v => 1,
  x: v => `En l'an ${v.O.y}, on avait laissé six pas aux ${v.M.n}. ${v.C.n} les rend aujourd'hui, et six autres avec. « Mon grand-père n'a jamais bien dormi de ce côté-là », dit-${v.C.s === 'f' ? 'elle' : 'il'}.`,
  c: [['Prendre les douze pas', v => `On laboure douze pas de plus ${au(v.L)}. La borne sert de banc aux deux familles.`, v => { v.r({ p: 4 }); v.rel(v.h, 1); v.tag('table'); }],
    ['En faire un chemin', v => `Les douze pas sont devenus un chemin. Il sert surtout à se rencontrer par hasard, tous les soirs, à la même heure.`, v => { v.rel(v.h, 3); v.tag('table', 3); v.tag('pardon'); }]] });
E_('e_chien', { k: 'sang', t: 'Œil pour œil', si: v => ST.hou[v.h].rel < 3,
  x: v => `Les ${v.M.n} n'ont rien oublié de l'an ${v.O.y}. Cette nuit, on a coupé les jarrets de nos bœufs. Proprement, par quelqu'un qui sait. Tes gens ont déjà sorti les fourches. Ils te regardent.`,
  c: [['Poser la fourche', v => `${v.H.n} est allé${e(v.H)} seul${e(v.H)} chez les ${v.M.n}, les mains vides. Il y a eu un silence, puis une chaise.`, v => { v.rel(v.h, 5); v.M.gr = []; v.tag('pardon', 4); v.r({ e: -5 }); }],
    ['Y aller tous', v => { const L = home().filter(p => p !== v.H && age(p) > 15 && age(p) < 60); return (v.z = L.length && rnd() < .6 ? pick(L) : null) ? `Ce fut court. ${v.z.n} est resté${e(v.z)} dans la neige, et deux des leurs aussi. Au printemps, il y avait un cimetière de chaque côté de l'eau.` : `Ce fut court. Deux des leurs sont restés dans la neige. On a appelé cela un accident, des deux côtés de l'eau.`; }, v => { if (v.z) v.mort(v.z); v.rel(v.h, -6); v.tort(v.h); v.tag('sang', 5); v.echo('e_tombes', 1.4, { h: v.h }); }],
    ['Soigner les bœufs, ne rien dire', v => `On a abattu les bœufs et labouré à bras. Les ${v.M.n} ont attendu une réponse toute l'année. C'était pire.`, v => { v.r({ e: -8 }); v.bras(-2); v.rel(v.h, 0); v.tag('silence', 2); }, { tr: 'froid' }]] });
E_('e_tombes', { k: 'sang', t: 'Le bal du pont', si: v => 1,
  x: v => `Une ${v.M.n} et un de nos valets dansent sur le pont, depuis une heure, sans musique. Ils ont vingt ans. Ils ne savent de l'an ${v.O.y} que ce qu'on leur en a crié. Des deux côtés, on commence à ramasser des pierres.`,
  c: [['Aller chercher un violon', v => `${v.H.n} a ramené un violon, et quelqu'un en face a trouvé un tambour. On a jeté les pierres à l'eau, une par une, en mesure.`, v => { v.rel(v.h, 5); v.M.gr = []; v.tag('pardon', 4); v.tag('table', 3); }],
    ['Rappeler le valet', v => `Le valet est rentré. Le lendemain, son lit était vide, et le leur aussi.`, v => { v.tag('exil', 2); v.rel(v.h, -1); v.tag('sang'); }]] });
E_('e_sac', { k: 'voisins', t: 'Le sac repassé', si: v => 1,
  x: v => `Un sac de grain est devant la porte. Lavé, repassé, plein. Les ${v.M.n} l'avaient reçu de nous en l'an ${v.O.y}. ${ST.res.p < 10 ? 'Il arrive bien.' : 'On n\'en a pas besoin, et ils le savent.'}`,
  c: [['L\'ouvrir', v => `On a mangé le pain des ${v.M.n}. ${v.H.n} a repassé le sac, sans trop savoir comment on repasse un sac.`, v => { v.r({ p: 9 }); v.rel(v.h, 2); v.tag('table', 2); }],
    ['Le porter à quelqu\'un d\'autre', v => `Le sac continue de voyager. On l'a vu l'hiver suivant chez des gens qu'on ne connaissait pas.`, v => { v.tag('table', 3); v.tag('pardon'); for (const h of [0, 1, 2]) v.rel(h, 1); }]] });
E_('e_livre', { k: 'or', t: 'Le livre des dettes', si: v => 1,
  x: v => `« Cinq sacs, l'an ${v.O.y}. » Avec les intérêts, calcule ton comptable de cousin, les ${v.M.n} nous doivent leur maison. La signature est bien celle de leur aïeul. Elle tremble.`,
  c: [['Arracher la page', v => `${v.H.n} a arraché la page et en a fait un cornet à cerises. Les ${v.M.n} l'ont su par les cerises.`, v => { v.rel(v.h, 5); v.tag('pardon', 3); }],
    ['Réclamer les cinq sacs, sans intérêts', v => `Les ${v.M.n} ont rendu cinq sacs, pas un grain de plus. On s'est salué d'un air satisfait.`, v => { v.r({ p: 8 }); v.rel(v.h, 1); }],
    ['Réclamer la maison', v => `La maison des ${v.M.n} est à nous. Elle est vide. On ne sait pas encore quoi en faire. Eux non plus ne savent pas quoi faire, là où ils sont.`, v => { v.rel(v.h, -6); v.r({ e: 18 }); v.tag('or', 4); v.tort(v.h); v.tag('exil'); }]] });
E_('e_froide', { k: 'voisins', t: 'Notre cheminée', si: v => 1,
  x: v => `C'est notre cheminée qui ne fume plus, cette fois. ${v.C.n} ${v.M.n} est passé${v.C.s === 'f' ? 'e' : ''} devant la porte. Le chien ${v.C.s === 'f' ? 'la' : 'le'} suivait. ${v.C.s === 'f' ? 'Elle' : 'Il'} a dit : « Vous avez bien nourri le nôtre, en l'an ${v.O.y}. »`,
  c: [['Demander quand même', v => `${v.H.n} a demandé. On a eu un sac, et la phrase qui allait avec. On a mangé les deux.`, v => { v.r({ p: 6 }); v.rel(v.h, 2); v.tag('pardon'); }],
    ['Fermer la porte', v => `On a tenu l'hiver sur la fierté, qui n'est pas très nourrissante.`, v => { v.r({ p: -5 }); v.rel(v.h, -1); v.trait(v.H, 'orgueil'); }]] });
E_('e_faux', { k: 'or', t: 'Le compte des sacs', si: v => 1,
  x: v => `Les ${v.M.n} ont retrouvé la lettre de l'an ${v.O.y}, avec le faux chiffre. Ils ont mis vingt ans à refaire le calcul. ${v.C.n} arrive avec un boulier.`,
  c: [['Payer la différence', v => `On a payé la différence, à la bille près. ${v.C.n} ${v.M.n} a laissé le boulier, en souvenir.`, v => { v.rel(v.h, 4); v.tag('pardon', 2); }, { r: { e: -8 } }],
    ['Contester le calcul', v => `On a refait le compte jusqu'à la nuit. Chacun a trouvé un chiffre différent, et s'y est tenu.`, v => { v.rel(v.h, -4); v.tort(v.h); v.tag('sang'); }]] });
E_('e_peage', { k: 'or', t: 'La chaise vide', si: v => ST.fl.pont,
  x: v => `Un sou par bête, depuis l'an ${v.O.y}. Hier, tout le village a passé la rivière à la nage, habillé, à côté du pont, en saluant l'homme assis sur la chaise.`,
  c: [['Jeter la chaise à l\'eau', v => `La chaise du péage a descendu la rivière. On l'a applaudie. Le pont est à tout le monde, y compris à nous.`, v => { for (const h of [0, 1, 2]) v.rel(h, 2); v.tag('table', 3); }],
    ['Doubler le tarif', v => `Deux sous. Il y a maintenant un deuxième pont, à cent pas. Il est moche, et tout le monde l'adore.`, v => { v.r({ e: 9 }); for (const h of [0, 1, 2]) v.rel(h, -2); v.tag('or', 2); }]] });
E_('e_luge', { k: 'voisins', t: 'L\'enfant à la luge', si: v => 1,
  x: v => `L'enfant qui avait rapporté le bois, bûche par bûche, en l'an ${v.O.y}, est aujourd'hui le plus gros marchand de bois du pays. Il est assis en face de toi. C'est lui qui fixe les prix.`,
  c: [['Rappeler l\'histoire avant lui', v => `${v.H.n} a parlé de la luge en premier. L'autre a regardé ses mains un moment. Il a fait un prix. Pas un bon prix, un prix.`, v => { v.r({ e: 5 }); v.rel(v.h, 3); v.tag('parole', 2); v.tag('pardon'); }],
    ['Faire comme si de rien n\'était', v => `Il a pris le bois à moitié prix, et compté les bûches à voix haute, une par une.`, v => { v.r({ e: -6 }); v.rel(v.h, -1); v.tag('silence'); }]] });
E_('e_outils', { k: 'voisins', t: 'La scie affûtée', si: v => 1,
  x: v => `Le toit s'est ouvert pendant l'orage. Au matin, ${v.C.n} ${v.M.n} est déjà en haut de l'échelle, avec une scie marquée à nos initiales, prêtée en l'an ${v.O.y}. « On ne l'avait jamais rendue pour de bon. »`,
  c: [['Monter l\'échelle', v => `Le toit a été refait en deux jours. La scie est repartie avec les ${v.M.n}. Il vaut mieux qu'elle circule.`, v => { v.rel(v.h, 3); v.r({ b: 6 }); v.tag('table', 3); v.tag('pierre'); }]] });
E_('e_versant', { k: 'voisins', t: 'Ceux de l\'ombre', si: v => 1,
  x: v => `En l'an ${v.O.y}, on avait montré aux ${v.M.n} le versant sans soleil. Ils y sont restés. Ils sont devenus durs, nombreux, et ils tiennent le col : tout ce qui entre dans la vallée passe entre leurs mains.`,
  c: [['Monter les voir, l\'hiver, sans lumière', v => `${v.H.n} a passé novembre chez les ${v.M.n}. ${Il(v.H)} a compris à trois heures de l'après-midi, quand on a allumé la lampe.`, v => { v.rel(v.h, 6); v.tag('pardon', 3); v.bras(-2); v.M.gr = []; }],
    ['Payer le passage', v => `On paie pour sortir de chez nous. Le tarif s'appelle « ${qui(v.O).n} ».`, v => { v.rel(v.h, 0); v.tag('or'); }, { r: { e: -10 } }],
    ['Ouvrir un autre chemin', v => `Un chemin passe maintenant par le bas. Les ${v.M.n} tiennent toujours leur col. Il n'y passe que le vent.`, v => { v.rel(v.h, -3); v.bras(-3); v.tag('sang', 2); v.tag('pierre', 2); }]] });
E_('e_lampe', { k: 'table', t: 'La lampe à la fenêtre', si: v => 1,
  x: v => `Un monsieur en fourrure descend d'une voiture. Une nuit, après l'an ${v.O.y}, il a dormi dans notre cuisine, et il est parti avec une cuillère. Il vient la rendre. Il est devenu quelqu'un.`,
  c: [['Reprendre la cuillère', v => `La cuillère est revenue. Un mois plus tard, il est arrivé quarante écus sans lettre. On les a acceptés après trois jours de discussion.`, v => { v.r({ e: 25 }); v.tag('table', 2); }],
    ['Lui dire de la garder', v => `Il a gardé la cuillère. À la ville, dans les bureaux, on dit qu'il ne faut pas toucher à notre vallée. On ne sait pas pourquoi.`, v => { v.tag('table', 3); v.flag('ami'); for (const h of [0, 1, 2]) v.rel(h, 1); }]] });
E_('e_louve', { k: 'bete', t: 'Trois pattes', si: v => 1,
  x: v => `On trouve des traces près du pré : trois pattes, puis quatre petites, beaucoup de quatre petites. La lignée de la louve piégée en l'an ${v.O.y} apprend à ses petits où nous habitons.`,
  c: [['Une battue', v => `La battue a duré neuf jours. On a ramené onze peaux et un silence. Les cerfs ont mangé tous les jeunes arbres.`, v => { v.r({ e: 7 }); let n = 0; for (const i of shuffle(tilesOf(K.FORET, (i, t) => t.a < 25))) if (n++ < 3) v.kind(i, K.LANDE); v.tag('bete'); v.tag('sang'); }],
    ['Laisser une bête par an, au bord', v => `Une brebis par an, la nuit de la Saint-Martin. Aucune autre n'a été touchée. On ne sait pas qui a signé, mais c'est respecté.`, v => { v.r({ e: -2 }); v.tag('bete', 2); v.tag('arbre', 2); }]] });
E_('e_louve_ok', { k: 'bete', t: 'Le bord du pré', si: v => ({ a: enf(3, 30) ? enf(3, 30).i : chef().i }),
  x: v => `La neige est tombée en une heure, et ${v.a === v.H ? 'tu ne vois plus' : v.a.n + ' ne voyait plus'} la maison. Des loups marchaient devant, pas trop vite, en se retournant. Depuis l'an ${v.O.y}, on leur laisse le bord du pré.`,
  c: [['Suivre', v => `${v.a.n} est rentré${e(v.a)} derrière les loups. Au portail, il n'y avait plus que des traces, qui repartaient.`, v => { v.tag('bete', 3); v.tag('arbre', 2); v.trait(v.a, 'bete'); }]] });
/* ---- secrets qui remontent */
E_('e_enfant', { k: 'ombre', t: 'Deux fois le même visage', si: v => 1,
  x: v => `À la foire, l'enfant ${de(v.a.n)} et celui ${de(v.C.n)} ${v.M.n} se sont trouvés face à face. Le même menton. Le silence a fait le tour de la place. ${dit(v) ? 'Toi, tu savais. On te l\'avait dit avec la clé.' : 'Tu l\'apprends en même temps que tout le monde.'}`,
  c: [['Traverser la place', v => `${v.H.n} a traversé la place et tendu la main aux ${v.M.n}. « Alors, cousins », ${il(v.H)} a dit. On n'a pas trouvé mieux depuis.`, v => { v.rel(v.h, 5); v.tag('parole', 2); v.tag('table', 2); vu(v); }],
    ['En rire, très fort', v => `On a ri. Les ${v.M.n} aussi. Les deux enfants, non.`, v => { v.rel(v.h, 0); v.tag('silence', 2); }],
    ['Les accuser d\'avoir menti', v => `« Vous le saviez », a dit ${v.H.n}. « Vous aussi », ont répondu les ${v.M.n}. C'était vrai des deux côtés.`, v => { v.rel(v.h, -5); v.tort(v.h); v.tag('sang', 2); vu(v); }]] });
E_('e_malle', { k: 'ombre', t: 'Le manteau d\'enfant', si: v => 1,
  x: v => `Un homme aux tempes grises demande ${v.a.n}. ${fut(v.a) ? '' : `On lui montre la tombe. `}Il cherche ${g2(v.a, 'son père', 'sa mère')} depuis quarante ans. Il décrit un petit manteau. ${dit(v) ? 'Tu montes le chercher sans un mot : tu savais.' : 'La malle est toujours sous la lampe. Tu n\'avais jamais ouvert.'}`,
  c: [['Ouvrir la malle avec lui', v => `Le manteau avait gardé la forme. L'homme a passé trois doigts dans une manche. Il vient tous les étés, maintenant.`, v => { v.tag('parole', 3); v.tag('table', 2); vu(v); v.r({ e: 4 }); }],
    ['Dire que la malle est vide', v => `« Elle est vide », a dit ${v.H.n}. L'homme a remercié. On a entendu ses pas longtemps, parce qu'on écoutait.`, v => { v.tag('silence', 3); v.trait(v.H, 'noir'); v.tag('exil'); }]] });
E_('e_mur', { k: 'ombre', t: 'Le mur transpire', si: v => 1,
  x: v => `La chaux de l'an ${v.O.y} s'écaille. Dessous, des visages au charbon. On reconnaît ${nomDe(Math.max(0, ST.gen - 3))}, et on comprend, au dessin, une chose que personne n'avait racontée.`,
  c: [['Gratter le reste', v => `On a tout gratté. Le mur raconte trois générations. Les enfants le lisent mieux que nous.`, v => { v.tag('parole', 3); v.trait(v.H, 'curieux'); }],
    ['Repasser de la chaux', v => `Deuxième couche. ${v.H.n} l'a passée ${g2(v.H, 'lui-même', 'elle-même')}, la nuit, avec soin, surtout dans un coin.`, v => { v.tag('silence', 3); v.tag('enterre'); }]] });
E_('e_os', { k: 'ombre', t: 'Le tronc creux', si: v => 1,
  x: v => `L'orage a couché le tronc creux ${du(v.L)}. Des os en sont sortis. ${dit(v) ? `On te l'avait dit : ils sont là depuis avant l'an ${v.O.y}.` : 'Personne ne t\'avait prévenu.'} Dans la main, une clé. C'est la nôtre, la même exactement.`,
  c: [['Essayer la clé', v => `La clé ouvre notre porte. Quelqu'un a donc vécu ici avant ${nomDe(0)}. On a mis un nom sur la tombe : « Le premier ».`, v => { v.tag('parole', 3); v.tag('table'); vu(v); v.nom(v.t, 'le Premier'); }],
    ['La remettre dans la main', v => `On a tout enterré ensemble, la main fermée. ${v.H.n} a fait changer la serrure.`, v => { v.tag('silence', 2); v.tag('enterre'); v.r({ e: -2 }); }]] });
E_('e_feu', { k: 'feu', t: 'Les sourcils brûlés', si: v => 1,
  x: v => `Un ${v.M.n}, très vieux, demande à te voir avant de mourir. Il veut parler du feu ${du(v.L)}, en l'an ${v.O.y}. ${dit(v) ? 'Tu sais déjà. Il ne sait pas que tu sais.' : 'Tu ne vois pas de quoi il parle. Lui te regarde comme si tu te moquais.'}`,
  c: [['L\'écouter jusqu\'au bout', v => `Il avait douze ans et froid aux mains. ${v.H.n} a dit : « Les arbres ont repoussé. » C'était presque vrai.`, v => { v.rel(v.h, 5); v.tag('pardon', 3); vu(v); }],
    ['Demander réparation à ses enfants', v => `Ses enfants ont payé sans comprendre. Il est mort le lendemain, moins léger qu'il n'espérait.`, v => { v.rel(v.h, -3); v.r({ e: 10 }); v.tag('or', 2); vu(v); }]] });
E_('e_betes', { k: 'ombre', t: 'La vallée vide', si: v => 1,
  x: v => `La maladie vendue à la foire en l'an ${v.O.y} a fait le tour du pays. Elle revient par le col avec un troupeau maigre. L'éleveur ruiné cherche d'où c'est parti. ${dit(v) ? 'Tu connais la réponse.' : 'Tu lui offres à boire, innocent' + (v.H.s === 'f' ? 'e' : '') + '.'}`,
  c: [['Le lui dire', v => `${v.H.n} a dit : de chez nous. L'homme a posé son verre. Il a fallu lui donner six bêtes, et le regarder les choisir.`, v => { v.tag('parole', 3); v.tag('pardon', 2); vu(v); }, { r: { e: -9 }, si: v => dit(v) }],
    ['Fermer le col', v => `On a mis des troncs en travers du col. La maladie est passée par la rivière.`, v => { const L = shuffle(tilesOf(K.PRE)).slice(0, 2); for (const i of L) v.kind(i, K.LANDE); v.rel(v.h, -2); v.tag('silence'); }],
    ['L\'aider à refaire son troupeau', v => `${v.H.n} a prêté deux béliers et trois ans. L'homme ne sait toujours pas. Il a donné notre nom à son fils.`, v => { v.r({ e: -5 }); v.tag('table', 2); v.tag('silence'); v.bras(-1); }]] });
E_('e_anneau', { k: 'ombre', t: 'Où commence leur terre', si: v => 1,
  x: v => `Un professeur s'intéresse à une vieille famille, les ${v.M.n}. Un acte parle d'un anneau enterré ${au(v.L)}, « à la limite de nos champs ». Il demande si on n'aurait rien trouvé. ${dit(v) ? 'Le toit payé avec l\'anneau est juste au-dessus de vos têtes.' : `Dans les comptes de l'an ${v.O.y}, il y a une somme que personne n'explique.`}`,
  c: [['Rendre la terre', v => `On a rendu ${v.L} aux ${v.M.n}. Ils sont venus voir, ils ont touché la terre, et ils l'ont laissée en herbe.`, v => { v.kind(v.t, K.LANDE); v.rel(v.h, 6); v.tag('pardon', 3); v.tag('parole'); vu(v); }],
    ['Dire qu\'on n\'a rien trouvé', v => `Le professeur a noté : « rien ». ${v.H.n} a relu le mot à l'envers, sur le carnet.`, v => { v.tag('silence', 3); v.tag('enterre'); }]] });
E_('e_forcat', { k: 'ombre', t: 'La serrure', si: v => 1,
  x: v => `Un serrurier célèbre s'arrête chez nous. Il passe la main sur la porte de la grange, trouve la serrure, sourit. En l'an ${v.O.y}, quelqu'un d'ici a menti aux gendarmes pour lui, ou pour son père. Il ne dit pas lequel.`,
  c: [['Demander s\'il veut dormir dans la grange', v => `Il a dormi dans la grange, à soixante ans, avec délice. Au matin, toutes nos clés ouvraient toutes nos portes.`, v => { v.tag('table', 3); v.r({ e: 12 }); vu(v); }],
    ['Lui demander un prix d\'ami', v => `Il a posé onze serrures et une grille. Le prix était très amical. On ferme beaucoup, depuis.`, v => { v.tag('or', 2); v.r({ e: 5 }); }]] });
E_('e_testament', { k: 'ombre', t: 'La part du chassé', si: v => ({ a: enfDe({ ...v.d, i: v.d.i }, { sg: 1, ge: ST.gen + (age(chef()) > 40 ? 1 : 0), st: 'dehors' }).i }),
  x: v => `${v.a.n} a ${age(v.a)} ans, un nom à nous, et la copie d'une lettre ${de(v.d.n)}. Il y avait donc deux lettres. ${dit(v) ? 'On t\'avait transmis cette histoire avec la clé. Tu peux au moins ne pas faire l\'étonné' + e(v.H) + '.' : 'Tu lis, et tu comprends pourquoi on ne parlait jamais de cette année-là.'}`,
  c: [['Donner la part, et une chambre', v => `${v.a.n} a posé son sac dans la chambre du nord. ${Il(v.a)} a dit bonjour à chaque portrait, sauf un.`, v => { v.a.st = 'ici'; v.lien(v.a, v.H, 2); v.tag('pardon', 3); v.tag('table'); v.r({ e: -4 }); vu(v); }],
    ['Racheter la lettre', v => `La copie a brûlé aussi. Il a fallu vingt-cinq ans et douze écus de plus que pour la première.`, v => { v.a.st = 'loin'; v.tag('or'); v.tag('enterre'); v.tag('silence', 2); }, { r: { e: -12 } }],
    ['Dire que c\'est un faux', v => `« Un faux », a dit ${v.H.n}. ${v.a.n} a montré la signature, puis celle du livre de la maison. Il y avait du monde.`, v => { v.a.st = 'loin'; for (const h of [0, 1, 2]) v.rel(h, -2); v.tag('sang', 2); vu(v); }]] });
E_('e_cave', { k: 'ombre', t: 'La dalle', si: v => 1,
  x: v => `Un orage a rempli la cave et soulevé une dalle. ${v.C.n} ${v.M.n}, venu${v.C.s === 'f' ? 'e' : ''} aider à écoper, tient une boucle de ceinture dans la main. C'est la marque de chez eux. ${dit(v) ? `Tu sais ce que c'est, et depuis l'an ${v.O.y}.` : 'Tu découvres en même temps que l\'autre. Personne ne te croira.'}`,
  c: [['Dire tout, là, les pieds dans l\'eau', v => `${duo(v.H, v.C, 'Ils', 'Elles')} ont parlé dans l'eau froide jusqu'aux genoux. ${v.C.n} ${v.M.n} a emporté la boucle, et demandé qu'on laisse le reste où il était.`, v => { v.rel(v.h, dit(v) ? 2 : 0); v.tag('parole', 4); v.tag('pardon', 2); vu(v); }],
    ['Dire qu\'on ne savait pas', v => dit(v) ? `« On ne savait pas », a dit ${v.H.n}. ${v.C.n} a regardé la dalle, bien taillée, posée exprès. ${v.C.s === 'f' ? 'Elle' : 'Il'} a remonté l'escalier.` : `« On ne savait pas », a dit ${v.H.n}. C'était vrai. Cela n'a rien changé du tout.`, v => { v.rel(v.h, -5); v.tort(v.h); v.tag('sang', 3); vu(v); v.echo('e_chien', 1, { h: v.h }); }]] });
E_('e_yeux', { k: 'ombre', t: 'Les yeux du colporteur', si: v => fut(v.a),
  x: v => `Le colporteur est revenu, cassé, presque aveugle. Il vend encore des aiguilles. ${v.a.n} lui en achète, et voit de près des yeux qu'${il(v.a)} connaît par cœur. ${dit(v) ? `Tu savais depuis la clé. Pas ${lui(v.a)}.` : `${Il(v.a)} se tourne vers toi. Tu ne sais rien. On ne t'a rien dit.`}`,
  c: [['Faire asseoir le vieux', v => `Le colporteur a mangé chez nous tous les jeudis, jusqu'à la fin. ${v.a.n} lui enfilait ses aiguilles. Personne n'a dit le mot.`, v => { v.tag('table', 3); v.tag('pardon', 2); v.lien(v.a, v.H, 3); vu(v); }],
    ['Acheter tout le panier, qu\'il s\'en aille', v => `On a des aiguilles pour deux cents ans. ${v.a.n} a suivi la route des yeux, longtemps après.`, v => { v.lien(v.a, v.H, -3); v.trait(v.a, 'fuite'); v.tag('silence', 2); }, { r: { e: -4 } }]] });
E_('e_seau', { k: 'ombre', t: 'Ce qu\'a dit la rivière', si: v => 1,
  x: v => `${fut(v.a) ? `${v.a.n} se lave encore les mains trop longtemps.` : `${v.a.n} est mort${e(v.a)} en demandant un seau d'eau propre.`} Le frère de celui de l'an ${v.O.y} a fini par faire le calcul : l'heure, le bois, la distance. Il est dans la cour des ${ST.fam}, sans arme. ${dit(v) ? '« Vous le saviez ? » Oui.' : '« Vous le saviez ? » Non. Mais tu le sais, maintenant, à la tête des anciens.'}`,
  c: [['Dire oui', v => `${v.H.n} a dit la vérité au frère, debout, dans la cour. Il est resté là jusqu'à ce que son ombre touche le mur. Puis il a demandé à boire.`, v => { v.rel(v.h, 1); v.tag('parole', 4); v.tag('pardon', 2); v.M.gr = []; vu(v); }],
    ['Donner le bois où c\'est arrivé', v => `Le bois est aux ${v.M.n}. Ils n'y coupent rien. Ils y mettent une lampe, une nuit par an.`, v => { v.rel(v.h, 3); v.tag('arbre', 2); v.tag('pardon', 2); const t = til(K.FORET); if (t >= 0) { T(t).b = T(t).b || 'chene'; v.nom(t, 'le Bois à la lampe'); } vu(v); }],
    ['Jurer que non', v => `${v.H.n} a juré, la main sur la table. La table a craqué. Le frère est parti sans se retourner, et la guerre des deux rives a commencé ce soir-là.`, v => { v.rel(v.h, -6); v.tort(v.h); v.tag('sang', 4); v.tag('enterre'); v.echo('e_chien', .8, { h: v.h }); }]] });
E_('e_plomb', { k: 'or', t: 'Le plomb revient', si: v => 1,
  x: v => `Une dot des ${v.M.n} vient d'être refusée : moitié plomb. Ils avaient gardé nos pièces de l'an ${v.O.y} sous le matelas, sans y toucher, pour une grande occasion. C'était celle-là.`,
  c: [['Payer la dot', v => `On a payé la dot, en bon argent, le matin même. On n'a pas été invités, mais on nous a gardé du gâteau.`, v => { v.rel(v.h, 5); v.tag('pardon', 2); vu(v); }, { r: { e: -12 } }],
    ['S\'étonner', v => `« Du plomb ? », a dit ${v.H.n}. Le mariage n'a pas eu lieu. La mariée passe devant chez nous chaque matin.`, v => { v.rel(v.h, -5); v.tort(v.h); v.tag('sang', 2); v.tag('enterre'); }]] });
E_('e_puits', { k: 'ombre', t: 'La margelle', si: v => 1,
  x: v => `On rouvre le puits comblé en l'an ${v.O.y}. Au fond, une masse, marquée à nos initiales. Les ${v.M.n} l'ont posée sur le mur de la place, bien en vue. ${dit(v) ? 'Tu connais l\'histoire, et tu sais aussi combien de gens elle a sauvés.' : 'Tu te demandes ce que tes anciens avaient contre l\'eau.'}`,
  c: [['Raconter la fièvre', v => `${v.H.n} a raconté la fièvre, les cercueils, la nuit de la masse. ${dit(v) ? 'On l\'a cru' + e(v.H) + '.' : 'Un vieux a complété. On les a crus.'} La masse est restée sur le mur, mais avec des fleurs.`, v => { v.rel(v.h, 4); v.tag('parole', 3); v.tag('table'); vu(v); }],
    ['Reprendre la masse, la nuit', v => `La masse a disparu du mur. Tout le monde a compris que c'était nous, puisque c'était nous.`, v => { v.rel(v.h, -3); v.tag('silence', 2); }]] });
E_('e_coude', { k: 'ombre', t: 'Le coude', si: v => 1,
  x: v => `Au coude de la route, chez les ${v.M.n}, une charrette a versé. C'est la troisième. Cette fois, il y avait des enfants dedans. Tout le monde demande qui a eu l'idée d'un coude pareil. ${dit(v) ? `Toi, tu sais : une bouteille, en l'an ${v.O.y}.` : ''}`,
  c: [['Redresser la route, par chez nous', v => `La route est droite. Elle passe dans nos blés, et les enfants des ${v.M.n} rentrent à l'heure.`, v => { v.rel(v.h, 4); v.tag('pardon', 2); v.r({ p: -4 }); vu(v); }],
    ['Mettre une croix et une pancarte', v => `« Ralentir », dit la pancarte. ${v.H.n} l'a peinte ${g2(v.H, 'lui-même', 'elle-même')}, en très grosses lettres.`, v => { v.tag('silence', 2); v.rel(v.h, -1); v.r({ e: -1 }); }]] });
E_('e_deserteur', { k: 'ombre', t: 'La médaille', si: v => 1,
  x: v => `On grave le monument aux morts. Il manque un nom, disent les gens, ou il y en a un de trop chez les vivants. ${fut(v.a) ? `${v.a.n} a ${age(v.a)} ans et baisse la tête.` : `${v.a.n} est mort${e(v.a)}, et son nom circule.`} ${dit(v) ? 'Tu sais ce qui s\'est passé dans les hauts.' : 'Tu demandes, et tout le monde se met à parler du temps.'}`,
  c: [['Faire graver aussi les noms de ceux d\'en face', v => `Sur la pierre, il y a les nôtres, les leurs, et une ligne vide. On a dit que c'était pour l'équilibre.`, v => { v.tag('pardon', 3); v.tag('parole', 2); vu(v); }, { r: { e: -5 } }],
    [v => `Dire que ${v.a.n} a refusé, et que c'était bien`, v => `${v.H.n} l'a dit devant la pierre. La moitié du village est partie. L'autre moitié avait quelqu'un, elle aussi, dans les hauts.`, v => { v.rel(ri(3), 3); v.rel(ri(3), -2); v.tag('parole', 4); v.lien(v.a, v.H, 4); vu(v); }],
    ['Payer le socle, et se taire', v => `Le socle est très beau. Il est écrit dessus : « offert par la famille ${ST.fam} ». Cela a fait parler davantage.`, v => { v.tag('silence', 2); v.tag('enterre'); v.tag('or'); }, { r: { e: -6 } }]] });
E_('e_registre', { k: 'ombre', t: 'La page recopiée', si: v => 1,
  x: v => `Quelqu'un remarque que la page est trop blanche. L'écriture est de l'an ${v.O.y}, l'encre aussi, et la date dessus dit tout autre chose. Un notaire a deux questions. Il pose la première en regardant tes oreilles.`,
  c: [['Répondre aux deux', v => `${v.H.n} a répondu. Nous nous appelons autrement, en principe. En pratique, personne n'a changé la façon de nous appeler à table.`, v => { v.tag('parole', 4); vu(v); }],
    ['Offrir un café au notaire', v => `Le notaire a pris trois cafés et un jambon. La page est blanche, et elle le restera.`, v => { v.tag('or', 2); v.tag('enterre'); v.tag('silence', 2); }, { r: { e: -5 } }]] });
/* ---- suites d'époque */
E_('e_volets', { k: 'voisins', t: 'Les volets fermés', si: v => 1,
  x: v => `La fièvre est revenue, chez nous cette fois. En face, chez les ${v.M.n}, on ferme les volets de notre côté, un par un, sans se presser. On a fait pareil en l'an ${v.O.y}. Quelqu'un doit aller chercher de l'eau.`,
  c: [['Crier merci quand même', v => `« Merci pour la dernière fois ! », a crié ${v.H.n} à travers la rivière. Il y a eu un silence, puis un volet, puis une cruche.`, v => { v.rel(v.h, 5); v.tag('pardon', 2); v.tag('parole'); }],
    ['Se débrouiller', v => { const L = home().filter(p => p !== v.H && (age(p) < 12 || age(p) > 50)); return (v.z = L.length ? pick(L) : null) ? `On s'est débrouillés. ${v.z.n} n'a pas tenu jusqu'au dimanche.` : `On s'est débrouillés. La cour n'a jamais été aussi propre, ni aussi vide.`; }, v => { if (v.z) v.mort(v.z); v.rel(v.h, -1); v.tag('silence'); }]] });
E_('e_remplacant', { k: 'sang', t: 'Celui qui est parti à la place', si: v => 1,
  x: v => `Un homme sans bras gauche demande à voir la maison qu'il a payée. En l'an ${v.O.y}, un ${v.M.n} est parti à la guerre sous le nom ${de(v.a.n)}. Il répond encore quand on dit ce nom-là.`,
  c: [['Lui donner une rente, et une chaise', v => `Il vient chaque soir s'asseoir près du feu. Quand on appelle ${v.a.n}, ils sont deux à se retourner.`, v => { v.tag('pardon', 3); v.tag('table', 2); v.rel(v.h, 3); }, { r: { e: -8 } }],
    ['Lui dire que l\'affaire était réglée', v => `« Vingt écus, c'était le prix. » Il a hoché la tête. Il a dit que c'était à peu près le prix d'un bras, en effet.`, v => { v.tag('sang', 2); v.rel(v.h, -4); v.tort(v.h); v.trait(v.H, 'noir'); }]] });
E_('e_toux', { k: 'voisins', t: 'Le service rendu', si: v => 1,
  x: v => `En l'an ${v.O.y}, un ${v.M.n} a regardé notre faux mur et parlé du temps. Son petit-fils a triché sur le poids d'une vente. Le contrôleur se tourne vers toi : « Vous confirmez ? » Il fait très beau.`,
  c: [['Parler du temps', v => `${v.H.n} a dit qu'il ferait sec jusqu'à la fin du mois. Le contrôleur a noté.`, v => { v.rel(v.h, 4); v.tag('silence', 2); v.tag('table'); }],
    ['Confirmer que c\'est faux', v => `${v.H.n} a dit la vérité au contrôleur. Les ${v.M.n} ont payé l'amende, et changé de trottoir.`, v => { v.rel(v.h, -4); v.tort(v.h); v.tag('parole', 2); v.r({ e: 4 }); }]] });
E_('e_soldat', { k: 'pardon', t: 'L\'autre sens', si: v => 1,
  x: v => `Une caisse de vin étranger, et une photo : un homme, six enfants, tous faux sur l'épaule, dans le mauvais sens. Au dos, l'an ${v.O.y}, et un mot dans notre langue, avec trois fautes.`,
  c: [['Accrocher la photo avec les nôtres', v => `La photo est au mur, entre deux oncles. On a fini par lui trouver un air de famille.`, v => { v.tag('pardon', 2); v.tag('table', 2); }],
    ['Vendre le vin', v => `Le vin s'est très bien vendu. On a gardé une bouteille, pour ne pas avoir l'air.`, v => { v.r({ e: 11 }); v.tag('or'); }]] });
E_('e_haie', { k: 'voisins', t: 'Trois chèvres', si: v => T(v.t).k === K.PRE,
  x: v => `Depuis la haie de l'an ${v.O.y}, il y a ceux de dedans et ceux de dehors. Ce matin, trois cents chèvres et leurs gens sont ${au(v.L)}, assis, sans rien casser. Ils mangent leur pain. Ils ont tout leur temps.`,
  c: [['Ouvrir la haie', v => `On a ouvert une brèche large comme une charrette. L'herbe ${du(v.L)} est redevenue courte, et à tout le monde.`, v => { for (const h of [0, 2]) v.rel(h, 4); v.rel(1, -2); v.tag('table', 4); v.tag('pardon'); }],
    ['Appeler les gendarmes', v => `On a relevé la haie et dix-huit personnes. ${cap(v.L)} ${sg(v.L) ? 'est' : 'sont'} à nous. L'herbe a un goût, disent les brebis.`, v => { v.tag('sang', 3); v.tag('or'); for (const h of [0, 2]) { v.rel(h, -4); v.tort(h); } }]] });
E_('e_armoire', { k: 'or', t: 'Le rectangle clair', si: v => 1,
  x: v => `L'armoire vendue en l'an ${v.O.y} est au musée. Sous une étiquette : « Anonyme. » Dans le fond du tiroir, dit le gardien, il y avait des lettres. Le rectangle est toujours sur le mur.`,
  c: [['Aller lire les lettres', v => `${v.H.n} a lu debout, avec des gants blancs, ce que ${nomDe(0)} écrivait à personne. Le musée a changé l'étiquette.`, v => { v.tag('parole', 4); }, { r: { e: -3 } }],
    ['Peindre le mur', v => `Le mur est blanc. Il faut bien savoir où était le rectangle pour le voir encore. Tout le monde le sait.`, v => { v.tag('silence', 2); }]] });
E_('e_ail', { k: 'table', t: 'Ceux à l\'ail', si: v => 1,
  x: v => `Les gens arrivés sous une bâche, en l'an ${v.O.y}, ont aujourd'hui le meilleur four de la vallée. Leur aînée se présente au conseil. Les ${ST.hou[1].n} disent qu'ils ne sont pas vraiment d'ici.`,
  c: [['Voter pour elle, à main levée', v => `${v.H.n} a levé la main en premier. ${Il(v.H)} l'a gardée levée longtemps. D'autres sont venues.`, v => { v.tag('table', 4); v.rel(1, -2); v.rel(2, 2); const n = NB[v.t].find(i => T(i).k === K.LANDE && !T(i).b); if (n !== undefined) v.kind(n, K.MAISON); }],
    ['Regarder le plafond', v => `Elle a perdu d'une voix. On a recompté les plafonds, et tout le monde savait lequel.`, v => { v.tag('silence', 2); v.tag('exil'); if (T(v.t).k === K.MAISON) v.kind(v.t, K.LANDE); }]] });
E_('e_plombeau', { k: 'eau', t: 'L\'eau est claire, pourtant', si: v => 1,
  x: v => `Les bêtes qui boivent en bas avortent. Les blés du fond jaunissent. L'eau n'a pas de goût, pas d'odeur, elle est très belle. Le loyer de la mine, signé en l'an ${v.O.y}, tombe toujours le premier du mois.`,
  c: [['Fermer la mine', v => `La mine est fermée. Deux cents lampes ont redescendu la montagne pour la dernière fois. L'eau mettra trente ans à oublier.`, v => { ST.fl.mine = 0; T(17).b = 'ruine'; v.flag('poison'); v.tag('eau', 4); v.rel(2, -3); v.echo('e_eauclaire', 1.2, { t: 17 }); }],
    ['Creuser un bassin, garder la mine', v => `Un bassin retient le plomb. Il brille la nuit. On a mis une barrière, et appris aux enfants à la respecter.`, v => { v.flag('bassin'); v.tag('eau', 2); v.tag('pierre', 2); for (const i of tilesOf(K.CHAMP, i => DIST[i] === 1)) T(i).s = Math.max(5, T(i).s - 10); }, { r: { b: -8, e: -10 } }],
    ['Vendre les champs du bas, vite', v => `Les champs du bas ont été vendus à des gens d'ailleurs, un jour de grand soleil.`, v => { v.flag('poison'); let n = 0; for (const i of tilesOf(K.CHAMP, i => DIST[i] === 1)) if (n++ < 2) { v.kind(i, K.LANDE); v.r({ e: 9 }); } v.secret('plombe', `Les champs du bas étaient empoisonnés, et on le savait en les vendant.`); v.tag('or', 3); }]] });
E_('e_eauclaire', { k: 'eau', t: 'La première truite', si: v => 1,
  x: v => `Un enfant est rentré avec une truite. La première depuis que la mine a fermé, en l'an ${v.O.y}. Elle est dans une cuvette au milieu de la table, et toute la vallée défile pour la voir.`,
  c: [['La remettre à l\'eau', v => `La truite est retournée à la rivière, escortée. ${v.H.n} a fait un discours. C'était un bon discours, elle n'a pas attendu la fin.`, v => { ST.fl.poison = 0; v.tag('eau', 4); v.tag('table'); }],
    ['La manger, pour être sûr', v => `On l'a partagée en quarante. Tout le monde a eu mal au ventre, de rire.`, v => { ST.fl.poison = 0; v.tag('table', 4); }]] });
E_('e_minevide', { k: 'or', t: 'Le filon est mort', si: v => ST.fl.mine,
  x: v => `La mine de l'an ${v.O.y} est vide. La compagnie part en laissant la clé, le trou, et le bassin. L'eau est restée propre. Il reste cent vingt personnes qui ne savent faire que creuser.`,
  c: [['Creuser une cave à fromage', v => `Les galeries sentent maintenant le fromage bleu. Les anciens mineurs disent que c'est la même obscurité, en meilleur.`, v => { ST.fl.mine = 0; ST.fl.auberge = 1; v.tag('table', 3); v.tag('bete', 2); }, { r: { b: -4, e: -4 } }],
    ['Leur donner les hauts à planter', v => `Cent vingt mineurs ont planté des arbres. Ils creusaient des trous parfaits.`, v => { ST.fl.mine = 0; let n = 0; for (const i of tilesOf(K.LANDE, i => PENTE[i] > 0 && !T(i).b)) if (n++ < 6) { T(i).k = K.FORET; T(i).a = 5; T(i).f = v.F; } v.tag('arbre', 6); }],
    ['Fermer la grille', v => `On a fermé la grille et gardé la clé. En une saison, il manquait cent vingt voix dans les rues.`, v => { ST.fl.mine = 0; T(17).b = 'ruine'; const L = shuffle(tilesOf(K.MAISON)).slice(0, 2); for (const i of L) v.kind(i, K.LANDE); v.tag('exil', 3); }]] });
E_('e_paves', { k: 'sang', t: 'Les pavés de la cour', si: v => 1,
  x: v => `On refait la cour. Sous un pavé, une balle, et un sabot d'enfant. Les ouvriers ont arrêté de travailler. Ils savent tous ce qui s'est passé ici en l'an ${v.O.y}. Ils attendent de voir si toi aussi.`,
  c: [['Laisser le trou, y mettre une lampe', v => `Il manque un pavé dans la cour, exprès. On fait un détour, et on y pense, au moins le temps du détour.`, v => { v.tag('parole', 3); v.tag('pardon', 2); v.rel(2, 4); }],
    ['Remettre le pavé', v => `Le pavé a été remis. Il bouge. On a beau faire, il bouge.`, v => { v.tag('enterre'); v.tag('silence', 2); v.rel(2, -2); }]] });
E_('e_banque', { k: 'or', t: 'Rien d\'autre', si: v => 1,
  x: v => `Le monsieur de la banque revient avec la signature de l'an ${v.O.y}. Trente écus sont devenus quarante. Ou bien, dit-il en regardant par la fenêtre, on peut s'arranger autrement. Il a une très belle vue, d'où il est.`,
  c: [['Payer les quarante', v => `La dette est payée. ${v.H.n} a demandé à garder la plume.`, v => { v.tag('pierre'); }, { r: { e: -40 } }],
    ['Vendre la forêt des hauts', v => `Les hauts ont payé la dette. ${v.H.n} n'est pas monté${e(v.H)} voir.`, v => { let n = 0; for (const i of tilesOf(K.FORET, i => PENTE[i] === 2)) if (n++ < 6) v.kind(i, K.LANDE); v.tag('coupe', 6); }],
    ['Donner deux champs', v => `Deux champs appartiennent à la banque. Le blé y pousse pareil. On ne sait pas à qui le dire.`, v => { let n = 0; for (const i of tilesOf(K.CHAMP)) if (n++ < 2) v.kind(i, K.LANDE); v.tag('or'); v.tag('exil'); }]] });
E_('e_cles', { k: 'table', t: 'L\'été des absents', si: v => 1,
  x: v => `Ils sont revenus. Tous, le même jour d'août, avec des enfants qui ont peur des vaches. Les poêles étaient chauds. Quelqu'un avait écrit en ville, après l'an ${v.O.y}, que la vallée était allumée.`,
  c: [['Rendre les clés', v => `${v.H.n} a rendu les clés une par une. Il en restait une au clou, sans étiquette. On l'a donnée au plus petit.`, v => { const L = tilesOf(K.LANDE, i => PENTE[i] < 2 && !T(i).b).slice(0, 2); for (const i of L) v.kind(i, K.MAISON); v.tag('table', 5); v.r({ e: 8 }); }]] });
E_('e_quai', { k: 'exil', t: 'Quatre minutes', si: v => ST.fl.rail,
  x: v => `La gare de l'an ${v.O.y} va fermer : pas assez de monde. Il reste un train par jour, dans un seul sens. L'horloge avance toujours de quatre minutes. ${v.H.n} a les clés du hangar.`,
  c: [['Y faire le marché', v => `Le marché est sur le quai. On attend le train avec des fromages. Il s'arrête, du coup.`, v => { v.tag('table', 4); v.r({ e: 6 }); }],
    ['Prendre le dernier train, pour voir', v => `${v.H.n} a pris le train jusqu'au bout, dormi sur un banc, vu la mer, et rapporté un caillou.`, v => { v.trait(v.H, 'curieux'); v.tag('exil', 2); }]] });
E_('e_ecole', { k: 'parole', t: 'Celle qui a lu', si: v => ST.fl.ecole,
  x: v => `Une petite de l'école de l'an ${v.O.y} revient, médecin, avec une sacoche. Elle pourrait s'installer en ville. Elle demande si la pièce chauffée est libre.`,
  c: [['Vider la pièce', v => `Il y a un médecin dans la vallée. Elle fait payer en œufs, et gronde tout le monde de la même façon.`, v => { v.flag('medecin'); v.tag('table', 3); v.tag('parole', 2); for (const p of home()) p.tr = p.tr.length > 1 ? p.tr.filter(t => t !== 'fragile') : p.tr; }],
    ['Lui conseiller la ville', v => `« Va », a dit ${v.H.n}. Elle est partie avec les œufs du voyage. On lit son nom dans le journal, parfois.`, v => { v.tag('exil', 2); v.tag('parole'); }]] });
E_('e_jambe', { k: 'pardon', t: 'Le garçon à une jambe', si: v => 1,
  x: v => `Celui qu'on a sorti de dessous l'arbre, en l'an ${v.O.y}, marche avec une béquille et sculpte des figures. Il en apporte une : c'est toute notre maison, en bois, avec chacun à sa place. Nous y sommes très ressemblants.`,
  c: [['La mettre sur la cheminée', v => `Les figures sont sur la cheminée. Il en ajoute une à chaque naissance, sans qu'on demande.`, v => { v.rel(v.h, 5); v.tag('pardon', 3); v.tag('table'); }]] });
E_('e_ingenieur', { k: 'epoque', t: 'Il est revenu', si: v => !ST.fl.noyee && !ST.fl.refus,
  x: v => `L'ingénieur est revenu avec la même carte et un bleu plus foncé. Il dit que c'est la dernière fois qu'il demande. Il a retenu le prénom de tout le monde.`,
  c: [['Signer', v => `${v.H.n} a signé. L'ingénieur a serré les mains dans l'ordre d'âge.`, v => { v.flag('noyee'); v.r({ e: 50 }); v.tag('eau', 6); v.tag('exil', 4); }],
    ['Dire non, et l\'inviter à dîner', v => ST.fl.ami || cover() > .5 ? `Il a dîné. Il a regardé les arbres. Le mois suivant, on a appris que le barrage se ferait ailleurs, pour des raisons techniques.` : `Il a dîné, remercié, et signé lui-même. On a appris par le journal que nous avions accepté.`, v => { if (ST.fl.ami || cover() > .5) { v.flag('refus'); v.tag('table', 2); } else { v.flag('noyee'); v.r({ e: 25 }); v.tag('eau', 5); } }]] });
