'use strict';
/* Sept Générations - situations (1/2) : la famille, la terre, les voisins, les secrets.
   S(id, { cat, q: ce qu'on lit sur la lanterne, t: titre, si: qui / où (faux = impossible), x: texte, c: choix })
   choix : [ce qu'on fait, ce qui s'est passé (devient la chronique), effets, { r: coût visible, tr: trait requis, si }] */
const S = (id, o) => { o.id = id; SIT[id] = o; SITL.push(o); };
const some = a => a.length ? pick(a) : null;
const enf = (a, b, f) => some(kids(chef()).filter(p => alive(p) && p.st === 'ici' && age(p) >= a && age(p) <= b && (!f || f(p))));
const frs = f => some(sibs(chef()).filter(p => alive(p) && p.st === 'ici' && age(p) >= 14 && (!f || f(p))));
const anc = f => some(home().filter(p => p !== chef() && p.ge < ST.gen && age(p) > 48 && (!f || f(p))));
const conj = f => { const p = spouse(chef()); return p && !p.d && p.st === 'ici' && (!f || f(p)) ? p : null; };
const mais = f => { const L = [0, 1, 2].filter(h => !f || f(ST.hou[h], h)); return L.length ? pick(L) : -1; };
const til = (k, f) => some2(tilesOf(k, f)), some2 = a => a.length ? pick(a) : -1;
const passe = (ks, a = 14, b = 90, f) => some(ST.facts.filter(x => ks.includes(x.k) && ST.year - x.y >= a && ST.year - x.y <= b && x.w.length && (!f || f(x))));
const qui = f => P(f.w[0]), dit = v => ST.sec[v.k] && ST.sec[v.k].dit, vu = v => { if (ST.sec[v.k]) ST.sec[v.k].vu = 1; };
const ago = f => { const n = ST.year - f.y; return n < 20 ? `il y a ${n} ans` : n < 40 ? 'il y a une génération' : n < 70 ? 'du temps des grands-parents' : 'il y a si longtemps que personne n\'y était'; };
const B = (o, ...need) => need.every(x => x !== null && x !== undefined && x !== -1 && x !== false) ? o : false;

/* ============================================================ LA FAMILLE */
S('jumeaux_pain', { cat: 'sang', sa: [2, 3], q: v => `${v.a.n} et ${v.b.n} ne se parlent plus.`, t: 'La part du milieu',
  si: () => { const a = enf(8, 22), b = a && enf(8, 22, p => p !== a); return B({ a, b }, a, b); },
  x: v => `${v.a.n} dit que ${v.b.n} a pris le lit près du feu. ${v.b.n} dit que c'était promis. ${duo(v.a, v.b, 'Ils te regardent tous les deux, et chacun croit', 'Elles te regardent toutes les deux, et chacune croit')} déjà savoir ce que tu vas répondre.`,
  c: [[v => `Donner raison à ${v.a.n}`, v => `${v.H.n} a donné le lit du feu à ${v.a.n}. ${v.b.n} a dormi tourné${e(v.b)} vers le mur jusqu'au printemps.`, v => { v.lien(v.a, v.H, 1); v.lien(v.b, v.H, -1); v.lien(v.a, v.b, -2); }],
    [v => `Donner raison à ${v.b.n}`, v => `${v.H.n} a rappelé la promesse faite à ${v.b.n}. ${v.a.n} a retenu qu'une promesse valait mieux qu'une plainte.`, v => { v.lien(v.b, v.H, 1); v.lien(v.a, v.H, -1); v.lien(v.a, v.b, -1); }],
    ['Brûler le lit', v => `${v.H.n} a mis le lit au feu. Les deux ont dormi par terre, côte à côte, et ${duo(v.a, v.b, 'ils', 'elles')} ont ri dans le noir.`, v => { v.lien(v.a, v.b, 3); v.lien(v.a, v.H, -1); v.lien(v.b, v.H, -1); }, { tr: 'colere' }]] });
S('fuite_enfant', { cat: 'sang', sa: [2, 3], q: v => `Le sac ${de(v.a.n)} est prêt derrière la porte.`, t: 'Le sac',
  si: () => { const a = enf(14, 26); return B({ a }, a); },
  x: v => `Une chemise, un couteau, la moitié d'un fromage. ${v.a.n} n'a rien dit à personne. Mais ${il(v.a)} a laissé le sac là où tu passes tous les matins.`,
  c: [['Ajouter l\'autre moitié du fromage', v => `${v.a.n} est parti${e(v.a)} avec un fromage entier. ${Il(v.a)} a compris qu'on ${la(v.a)} laissait revenir.`, v => { v.part(v.a); v.lien(v.a, v.H, 3); v.echo('e_retour', 1.2, { a: v.a }); }],
    ['Défaire le sac', v => `${v.H.n} a rangé la chemise dans l'armoire. ${v.a.n} est resté${e(v.a)}. ${Il(v.a)} regarde la route quand il pleut.`, v => { v.lien(v.a, v.H, -2); v.trait(v.a, 'noir'); }],
    ['Demander où', v => `${v.a.n} ne savait pas où. ${duo(v.a, v.H, 'Ils', 'Elles')} ont regardé la carte ensemble. ${Il(v.a)} est resté${e(v.a)} deux saisons de plus, pour choisir.`, v => { v.lien(v.a, v.H, 2); v.trait(v.a, 'curieux'); }, { tr: 'curieux' }]] });
S('ainee_mains', { cat: 'sang', sa: [2, 3], q: v => `${v.a.n} refait tout derrière toi.`, t: 'Ton travail, refait',
  si: () => { const a = enf(12, 26); return B({ a, t: MAISON0 }, a); },
  x: v => `Tu lies une gerbe, ${v.a.n} la délie et recommence. Ce n'est pas de l'insolence. La sienne tient mieux.`,
  c: [['Lui donner la charrue', v => `${v.H.n} a posé les mains ${de(v.a.n)} sur la charrue et s'est mis${e(v.H)} derrière, à la place de l'enfant.`, v => { v.lien(v.a, v.H, 2); v.trait(v.a, 'main'); }],
    ['Lui dire que ça suffit', v => `${v.a.n} a cessé de refaire les gerbes. Deux se sont ouvertes sous la pluie.`, v => { v.lien(v.a, v.H, -2); v.r({ p: -2 }); }],
    ['Parier une journée de repos', v => `${v.H.n} a perdu le pari, puis trois autres. ${v.a.n} a dormi le dimanche.`, v => { v.lien(v.a, v.H, 2); v.tag('table'); }, { tr: 'jeu' }]] });
S('grandmere_chaise', { cat: 'sang', sa: [0, 1], q: v => `${v.a.n} s'assoit encore au bout de la table.`, t: 'Le bout de la table',
  si: () => { const a = anc(); return B({ a }, a); },
  x: v => `${v.a.n} t'a donné la clé, mais pas la chaise. Les valets ${lui2(v.a)} demandent encore ce qu'il faut faire. ${Il(v.a)} répond, puis te regarde comme pour s'excuser.`,
  c: [['Laisser la chaise', v => `${v.H.n} a commandé la maison depuis le banc. ${v.a.n} a fini par demander son avis.`, v => { v.lien(v.a, v.H, 2); v.bras(-1); }],
    ['Prendre la chaise', v => `${v.H.n} s'est assis${e(v.H)} au bout. ${v.a.n} a mangé près du feu, et a dit que c'était plus chaud.`, v => { v.lien(v.a, v.H, -2); v.bras(2); }],
    ['En fabriquer une deuxième', v => `Il y a maintenant deux bouts à la table. On a mis une planche au milieu.`, v => { v.lien(v.a, v.H, 2); v.tag('table'); }, { r: { b: -3 } }]] });
S('frere_part', { cat: 'sang', sa: [0, 1], q: v => `${v.a.n} veut sa part, en terre.`, t: 'La moitié',
  si: () => { const a = frs(p => p.s && p.ge === ST.gen), t = til(K.CHAMP); return B({ a, t }, a, t); },
  x: v => `« Nous avons eu la même mère. » ${v.a.n} ne crie pas. ${Il(v.a)} a mesuré ${v.L} avec ses pas, et ${il(v.a)} veut ce morceau-là. Celui qui donne.`,
  c: [[v => `Donner ${v.L}`, v => `${v.H.n} a donné ${v.L} à ${v.a.n}. ${duo(v.a, v.H, 'Ils', 'Elles')} ont planté la borne ensemble, sans se regarder.`, v => { v.lien(v.a, v.H, 3); v.kind(v.t, K.LANDE); v.r({ p: -2 }); v.nom(v.t, 'le Champ ' + de(v.a.n)); v.echo('e_champfrere', 1.6, { a: v.a, t: v.t }); }],
    ['Payer sa part en écus', v => `${v.a.n} a compté l'argent deux fois. ${Il(v.a)} n'a pas dit merci : c'était une dette.`, v => { v.lien(v.a, v.H, 0); v.tag('or'); }, { r: { e: -8 } }],
    ['Refuser', v => `${v.H.n} a dit que la terre ne se coupe pas. ${v.a.n} est sorti${e(v.a)}. On a entendu la hache jusqu'à la nuit.`, v => { v.lien(v.a, v.H, -4); v.tag('sang'); v.echo('e_moitie', 1.8, { a: v.a, t: v.t }); }],
    ['Partager la récolte, pas la terre', v => `Une année sur deux, le grain ${du(v.L)} va à ${v.a.n}. Cela oblige à se parler tous les étés.`, v => { v.lien(v.a, v.H, 2); v.r({ p: -3 }); v.tag('table'); }, { tr: 'parole' }]] });
S('soeur_epoux', { cat: 'sang', sa: [0, 1], q: v => `${v.a.n} voit quelqu'un chez les ${v.M.n}.`, t: 'De l\'autre côté de l\'eau',
  si: () => { const a = frs(p => !p.sp.length && age(p) < 40), h = mais(m => m.rel < 2); return B({ a, h }, a, h); },
  x: v => `Le mouchoir ${de(v.a.n)} sèche à la fenêtre des ${v.M.n}. ${v.C.n} ${v.M.n} l'a vu aussi. Il faut que l'un de vous deux parle le premier.`,
  c: [[v => `Aller chez les ${v.M.n} avec du vin`, v => `${v.H.n} a frappé chez les ${v.M.n}. ${v.a.n} s'est marié${e(v.a)} en juin, et on a dansé sur le pont.`, v => { v.rel(v.h, 3); v.lien(v.a, v.H, 2); v.a.st = 'lie'; v.tag('table'); v.echo('e_cousins', 1.6, { h: v.h, a: v.a }); }, { r: { e: -4 } }],
    ['Interdire', v => `${v.H.n} a fermé la porte à clé. ${v.a.n} est passé${e(v.a)} par la fenêtre. On ne l'a revu${e(v.a)} qu'au marché, de dos.`, v => { v.part(v.a); v.lien(v.a, v.H, -4); v.rel(v.h, -2); v.tort(v.h); v.echo('e_branche', 2, { a: v.a }); }],
    ['Faire semblant de ne rien voir', v => `Personne n'a parlé du mouchoir. Il y en a eu un autre, puis un ventre rond, puis une histoire de colporteur.`, v => { v.secret('enfant', `L'enfant ${de(v.a.n)} est aussi celui des ${v.M.n}.`); v.echo('e_enfant', 1.7, { h: v.h, a: v.a, k: v.k }); }]] });
S('conjoint_malle', { cat: 'sang', sa: [0, 1], q: v => `${v.a.n} n'a toujours pas ouvert sa malle.`, t: 'La malle fermée',
  si: () => { const a = conj(); return B({ a }, a); },
  x: v => `Elle est au pied du lit depuis la noce. ${v.a.n} dit qu'il n'y a rien dedans. ${Il(v.a)} pose toujours une chaise devant.`,
  c: [['Déplacer la chaise, sans plus', v => `${v.H.n} a rangé la chaise. Le lendemain, la malle était ouverte. Il y avait un manteau d'enfant. ${v.a.n} a dit un prénom, une seule fois.`, v => { v.lien(v.a, v.H, 2); v.tag('parole'); }],
    ['Ne jamais demander', v => `La malle est devenue un meuble. On y a posé la lampe.`, v => { v.lien(v.a, v.H, 1); v.secret('malle', `${v.a.n} a eu un enfant avant de venir ici. Personne ne sait où il est.`); v.echo('e_malle', 1.4, { a: v.a, k: v.k }); }],
    ['Forcer la serrure', v => `${v.H.n} a ouvert la malle avec un clou. ${v.a.n} n'a rien dit. ${Il(v.a)} a seulement cessé de chanter.`, v => { v.lien(v.a, v.H, -4); v.trait(v.a, 'noir'); }, { tr: 'curieux' }]] });
S('conjoint_retour', { cat: 'sang', sa: [1, 2], q: v => `${v.a.n} compte les jours sur la poutre.`, t: 'Les encoches',
  si: () => { const a = conj(p => p.regret); return B({ a }, a); },
  x: v => `Des encoches, par dizaines, au-dessus de la fenêtre. ${v.a.n} les fait depuis le mariage. ${Il(v.a)} ne sait pas que tu les as vues. Ou bien ${il(v.a)} a choisi cette poutre exprès.`,
  c: [['En faire une à côté des siennes', v => `Le soir, ${v.a.n} a trouvé deux encoches au lieu d'une. Après cela, il n'y en a plus eu.`, v => { v.lien(v.a, v.H, 3); v.a.regret = 0; }],
    ['L\'emmener un mois chez les siens', v => `Ils ont laissé la maison un mois. ${v.a.n} s'y est ennuyé${e(v.a)}, et l'a dit sur le chemin du retour.`, v => { v.lien(v.a, v.H, 3); v.bras(-2); v.a.regret = 0; }, { r: { e: -3 } }],
    ['Raboter la poutre', v => `${v.H.n} a raboté la poutre un matin. Les encoches ont repris dans la grange, plus profondes.`, v => { v.lien(v.a, v.H, -3); v.trait(v.a, 'secret'); }]] });
S('enfant_ne_parle', { cat: 'sang', sa: [1, 2], q: v => `${v.a.n} ne parle qu'à l'âne.`, t: 'Les mots de l\'âne',
  si: () => { const a = enf(4, 13); return B({ a }, a); },
  x: v => `${age(v.a)} ans, et pas un mot à table. Mais dans l'étable, ${v.a.n} raconte des journées entières. L'âne écoute très bien.`,
  c: [['Écouter derrière la cloison', v => `${v.H.n} a écouté une heure, dans la paille. ${v.a.n} savait tout ce que la maison croyait caché.`, v => { v.lien(v.a, v.H, 1); v.trait(v.a, 'oeil'); }],
    ['Faire entrer l\'âne dans la cuisine', v => `L'âne a mangé la nappe. ${v.a.n} a dit : « Pas la nappe. » Tout le monde s'est tu pour garder la phrase.`, v => { v.lien(v.a, v.H, 3); v.tag('table'); }, { tr: 'doux' }],
    ['Vendre l\'âne', v => `L'âne est parti avec le marchand. ${v.a.n} a parlé, ce soir-là. Il aurait mieux valu ne pas entendre.`, v => { v.lien(v.a, v.H, -4); v.trait(v.a, 'parole'); }, { r: { e: 4 } }]] });
S('enfant_dessin', { cat: 'sang', sa: [2, 3], g: [2, 7], q: v => `${v.a.n} dessine sur les murs de la grange.`, t: 'Au charbon',
  si: () => { const a = enf(7, 20), f = passe(['crue', 'eboulement', 'mort', 'exil', 'coupe', 'sang'], 12, 120); return B({ a, f }, a, f); },
  x: v => `Tout un mur. Des gens, des arbres, de l'eau. ${v.a.n} a dessiné l'an ${v.O.y} comme si ${il(v.a)} y était. ${qui(v.O) ? qui(v.O).n + ' a même son vrai nez.' : ''}`,
  c: [['Passer le mur au vernis', v => `Le mur de la grange est resté. Les bêtes dorment devant l'an ${v.O.y}.`, v => { v.lien(v.a, v.H, 2); v.tag('parole'); v.flag('fresque', v.F); }, { r: { e: -2 } }],
    ['Lui montrer comment tenir le charbon', v => `${v.H.n} ne savait pas dessiner non plus. Il y a désormais deux chevaux ratés près de la porte.`, v => { v.lien(v.a, v.H, 3); }],
    ['Blanchir à la chaux', v => `On a blanchi le mur avant la visite du curé. Quand il pleut, les visages reviennent.`, v => { v.lien(v.a, v.H, -3); v.tag('silence'); v.echo('e_mur', 1.5, { f2: v.f }); }]] });
S('bague', { cat: 'sang', sa: [0, 1, 2], q: v => `La bague de la maison a disparu.`, t: 'La bague',
  si: () => { const a = frs() || conj(); return B({ a }, a); },
  x: v => `Elle était dans le pot à sel. ${v.a.n} dit ne rien savoir, un peu trop vite. Tu trouves dans sa poche un reçu du marché, et un flacon de sirop pour la toux.`,
  c: [['Remettre le reçu dans la poche', v => `${v.H.n} a dit que la bague était tombée dans le puits. ${v.a.n} a regardé ses chaussures. Tout le monde a guéri de la toux.`, v => { v.lien(v.a, v.H, 3); v.tag('pardon'); }],
    ['Racheter la bague', v => `La bague est revenue dans le pot à sel. ${v.a.n} a travaillé un été entier sans qu'on le lui demande.`, v => { v.lien(v.a, v.H, 1); v.flag('bague'); }, { r: { e: -5 } }],
    ['Le dire à table', v => `${v.H.n} a posé le reçu sur la table. ${v.a.n} a mangé dans la grange pendant un an.`, v => { v.lien(v.a, v.H, -4); v.tag('sang'); }]] });
S('nom_bebe', { cat: 'sang', sa: [0, 1], g: [2, 7], q: v => `Il faut un second prénom au petit.`, t: 'Un prénom qui a servi',
  si: () => { const a = enf(0, 7), d = some(ST.ppl.filter(p => p.d && p.sg && p.ge < ST.gen && p !== chef())); return B({ a, d }, a, d); },
  x: v => `On propose ${v.d.n}, comme ${parente(v.d, v.H) || 'l\'autre'}. ${FA(v.d.df) ? `Ceux qui savent se rappellent : « ${FA(v.d.df).x} »` : ''} Le bébé attend, les poings fermés.`,
  c: [[v => `L'appeler aussi ${v.d.n}`, v => `${v.a.n} porte aussi le nom ${de(v.d.n)}. On a mis longtemps avant de le crier dans la cour sans se retourner.`, v => { v.trait(v.a, v.d.tr[0]); v.tag('parole'); }],
    ['Un prénom tout neuf', v => `${v.a.n} aura un prénom qui n'a servi à personne. La marraine a trouvé cela triste. ${v.H.n}, non.`, v => { v.trait(v.a, 'curieux'); }]] });
S('chanson', { cat: 'sang', sa: [0, 1, 2], q: v => `${v.a.n} chante un couplet que tu ne connais pas.`, t: 'Le couplet en trop',
  si: () => { const a = anc() || frs() || conj(); return B({ a }, a); },
  x: v => `La chanson de la maison a ${ST.gen + 1} couplets. ${v.a.n} vient d'en chanter un autre, tout bas, en épluchant les raves. Il parle d'une porte, et de quelqu'un qui n'est pas entré.`,
  c: [['Demander qui', v => `${v.a.n} a dit un nom. ${v.H.n} l'a chanté le dimanche suivant, devant tout le monde.`, v => { v.lien(v.a, v.H, 1); v.tag('parole', 2); }],
    ['Apprendre le couplet sans demander', v => `${v.H.n} chante maintenant le couplet de la porte. Les enfants l'apprennent, sans savoir.`, v => { v.lien(v.a, v.H, 2); v.tag('silence'); }],
    ['Le chanter à deux voix', v => `Ils l'ont chanté à deux voix, et les ouvriers ont posé leurs outils. On en parle encore au marché.`, v => { v.lien(v.a, v.H, 3); v.tag('table'); for (const h of [0, 1, 2]) v.rel(h, 1); }, { tr: 'chant' }]] });
S('heritier_faible', { cat: 'sang', sa: [2], q: v => `Le médecin a longtemps écouté le dos ${de(v.a.n)}.`, t: 'Ce que dit le médecin',
  si: () => { const a = enf(6, 22, p => has(p, 'fragile')); return B({ a }, a); },
  x: v => `« Pas de foins, pas de pierres, pas de froid. » C'est-à-dire : pas de vie d'ici. Le médecin parle bas. ${v.a.n} a l'oreille fine.`,
  c: [['L\'envoyer au bord de la mer', v => `${v.a.n} est parti${e(v.a)} tousser au soleil. ${Il(v.a)} a écrit chaque semaine, puis chaque mois.`, v => { v.part(v.a); v.lien(v.a, v.H, 2); v.a.tr = v.a.tr.filter(t => t !== 'fragile'); if (!v.a.tr.length) v.a.tr.push('curieux'); v.echo('e_retour', 1, { a: v.a }); }, { r: { e: -6 } }],
    ['Lui apprendre les comptes', v => `${v.a.n} a tenu les comptes près du poêle. En deux ans, ${il(v.a)} a retrouvé onze écus que personne n'avait vus partir.`, v => { v.trait(v.a, 'avare'); v.lien(v.a, v.H, 2); v.r({ e: 5 }); }],
    ['Lui donner une bêche quand même', v => `${v.a.n} a bêché tout l'été, blanc${g2(v.a, '', 'he')} comme un linge. À l'automne ${il(v.a)} toussait moins que nous.`, v => { v.a.tr = v.a.tr.filter(t => t !== 'fragile'); v.trait(v.a, 'bras'); }, { tr: 'orgueil' }]] });
S('dette_jeu', { cat: 'sang', sa: [1, 2, 3], q: v => `Un inconnu demande ${v.a.n}, et sourit.`, t: 'Le sourire',
  si: () => { const L = home().filter(p => p !== chef() && age(p) > 16 && has(p, 'jeu')), a = some(L); return B({ a }, a); },
  x: v => `Il pose un jeu de cartes sur la table, puis un papier signé ${de(v.a.n)}. Neuf écus. Il n'est pas pressé. Il trouve la maison très belle.`,
  c: [['Payer', v => `${v.H.n} a payé et gardé les cartes. ${v.a.n} les retrouve parfois, posées en évidence.`, v => { v.lien(v.a, v.H, -1); }, { r: { e: -9 } }],
    ['Rejouer la dette', v => rnd() < .5 ? (v.k2 = 1, `${v.H.n} a rejoué les neuf écus, et les a gagnés. L'homme a souri plus longtemps encore.`) : (v.k2 = 0, `${v.H.n} a rejoué la dette. Elle a doublé. L'homme a pris deux vaches et le chien.`), v => { v.k2 ? v.r({ e: 6 }) : v.r({ e: -14 }); v.tag('or'); }, { tr: 'jeu' }],
    [v => `Lui montrer la porte, et ${v.a.n} avec`, v => `${v.a.n} est parti${e(v.a)} avec l'homme au sourire. On n'a pas su qui tenait l'autre par le bras.`, v => { v.part(v.a); v.lien(v.a, v.H, -4); v.echo('e_lettre', 1.5, { a: v.a }); }]] });
S('loup_enfant', { cat: 'sang', sa: [1, 2, 3], g: [1, 4], q: v => `${v.a.n} n'est pas rentré${e(v.a)} des bois.`, t: 'La nuit des lanternes',
  si: () => { const a = enf(5, 14), t = til(K.FORET, i => PENTE[i] > 0); return B({ a, t }, a, t); },
  x: v => `La nuit tombe sur ${v.L}. On a retrouvé un sabot. Il faudrait tous les hommes de la vallée, même ceux à qui tu ne parles plus.`,
  c: [['Frapper à toutes les portes', v => `Trente lanternes sont montées ${au(v.L)}. ${v.a.n} dormait dans un tronc creux. On a bu tous ensemble, ennemis compris.`, v => { for (const h of [0, 1, 2]) v.rel(h, 1); v.tag('table', 2); v.lien(v.a, v.H, 1); }, { r: { e: -3 } }],
    ['Monter seul, tout de suite', v => `${v.H.n} a trouvé ${v.a.n} avant l'aube, dans un tronc creux. ${duo(v.a, v.H, 'Ils', 'Elles')} n'ont jamais raconté ce qu'${duo(v.a, v.H, 'ils', 'elles')} avaient vu.`, v => { v.lien(v.a, v.H, 4); v.secret('loup', `Dans le tronc creux ${du(v.L)}, il y avait des os. Pas ceux d'une bête.`); v.echo('e_os', 1.8, { t: v.t, k: v.k }); v.trait(v.a, 'oeil'); }],
    ['Mettre le feu à la lisière pour qu\'il voie', v => `On a brûlé la lisière ${du(v.L)}. ${v.a.n} est revenu${e(v.a)} vers la lumière. Le bois a brûlé trois jours.`, v => { v.kind(v.t, K.LANDE); v.lien(v.a, v.H, 2); }, { tr: 'froid' }]] });
S('rival_heritier', { cat: 'sang', sa: [3], q: v => `${v.a.n} veut savoir, maintenant.`, t: 'La question',
  si: () => { const a = enf(15, 30), b = a && enf(13, 30, p => p !== a); return B({ a, b }, a, b); },
  x: v => `« Est-ce que ce sera moi ? » ${v.a.n} a posé la question en réparant une roue, sans lever la tête. Derrière la porte, ${v.b.n} a cessé de balayer.`,
  c: [['Dire oui', v => `${v.H.n} a promis la clé à ${v.a.n}. Derrière la porte, le balai n'a pas repris.`, v => { v.lien(v.a, v.H, 2); v.lien(v.b, v.H, -2); v.a.prom = v.F; }],
    [v => `Dire que ce sera ${v.b.n}`, v => `${v.H.n} a dit : ${v.b.n}. ${v.a.n} a fini la roue. Elle n'a jamais aussi bien tourné.`, v => { v.lien(v.a, v.H, -2); v.lien(v.b, v.H, 2); v.b.prom = v.F; }],
    ['Dire que tu ne sais pas', v => `${v.H.n} a dit la vérité : ${il(v.H)} ne savait pas. ${v.a.n} et ${v.b.n} en ont parlé ensemble, longtemps, dans la grange.`, v => { v.lien(v.a, v.b, 2); v.trait(v.a, 'noir'); }]] });
S('orphelin', { cat: 'sang', sa: [0, 1], q: v => `Un panier devant la porte. Il bouge.`, t: 'Le panier', g: [1, 6],
  si: () => ({}),
  x: v => `Un enfant de quelques semaines, un morceau de drap brodé, une initiale. Dans la vallée, trois familles savent broder comme ça. Aucune ne dira que c'est elle.`,
  c: [['Le garder', v => `On a gardé l'enfant du panier. ${v.H.n} a rangé le drap brodé dans l'armoire, sans le montrer.`, v => { const p = person({ b: ST.year, ge: ST.gen + 1, sg: 0, tr: rollTraits(2) }); setLien(p, v.H, 3); v.tag('table'); v.secret('panier', `L'initiale brodée sur le drap ${de(p.n)} est celle des ${ST.hou[0].n}.`); v.echo('e_panier', 1.3, { a: p, h: 0, k: v.k }); fact(`On l'a appelé${e(p)} ${p.n}.`, { w: [p], k: 'berceau', c: [v.F] }); }],
    ['Porter le drap de maison en maison', v => `${v.H.n} a fait le tour des trois maisons avec le drap à la main. À la troisième, une porte s'est ouverte avant même qu'${il(v.H)} frappe.`, v => { v.rel(0, -2); v.rel(1, 1); v.tag('parole'); }],
    ['Le porter à l\'hospice', v => `${v.H.n} a marché deux jours jusqu'à l'hospice. ${Il(v.H)} n'a parlé de rien pendant une semaine.`, v => { v.tag('exil'); v.tag('silence'); v.trait(v.H, 'noir'); }, { r: { e: -2 } }]] });
S('veillee', { cat: 'sang', sa: [3], re: 3, q: v => `Les enfants veulent une histoire vraie.`, t: 'Une histoire vraie', g: [2, 7],
  si: () => { const f = passe(['crue', 'exil', 'sang', 'silence', 'maison', 'ombre', 'faim', 'voisins', 'sang'], 20, 180), a = enf(4, 26); return B({ f, a }, f, a); },
  x: v => `La neige bloque la porte. On te demande de raconter l'an ${v.O.y}. Tu sais ce qui s'est passé : « ${v.O.x} » Tu peux le dire ainsi. Tu peux aussi l'arranger.`,
  c: [['Raconter comme c\'était', v => `${v.H.n} a raconté l'an ${v.O.y} sans rien arranger. ${v.a.n} a posé une question à laquelle personne n'a répondu.`, v => { v.tag('parole', 2); v.lien(v.a, v.H, 1); }],
    ['Arranger un peu', v => `Dans l'histoire ${de(v.H.n)}, tout finit bien. ${v.a.n} s'est endormi${e(v.a)} avant la fin, qui était fausse.`, v => { v.tag('silence'); v.lien(v.a, v.H, 2); }],
    ['La chanter', v => `L'an ${v.O.y} est devenu une chanson. On a dansé dessus, ce qui était étrange, et très bien.`, v => { v.tag('table', 2); v.tag('parole'); v.lien(v.a, v.H, 2); }, { tr: 'chant' }]] });
S('conjoint_rival', { cat: 'sang', sa: [1, 2], q: v => `${v.a.n} range les lettres de ses parents, les ${ST.hou[v.h].n}.`, t: 'Entre deux maisons',
  si: () => { const a = conj(p => p.h >= 0 && ST.hou[p.h].rel < 1); return B({ a, h: a ? a.h : -1 }, a); },
  x: v => `Les ${v.M.n} lui écrivent en cachette. Ils demandent combien de sacs tu as rentrés. ${v.a.n} n'a pas répondu. ${Il(v.a)} n'a pas non plus brûlé la lettre.`,
  c: [['Dicter la réponse, avec le vrai chiffre', v => `${v.H.n} a dicté le vrai nombre de sacs. Les ${v.M.n} ont eu honte, ou bien ils ont cru à une ruse.`, v => { v.lien(v.a, v.H, 2); v.rel(v.h, 1); v.tag('parole'); }],
    ['Dicter un faux chiffre', v => `Les ${v.M.n} ont cru la lettre. Ils ont vendu trop tôt, et nous au bon moment.`, v => { v.r({ e: 7 }); v.lien(v.a, v.H, -2); v.tag('or'); v.echo('e_faux', 1.3, { h: v.h, a: v.a }); }],
    [v => `Dire à ${v.a.n} de choisir`, v => `${v.a.n} a brûlé la lettre, puis les autres, puis le ruban. ${Il(v.a)} n'a pas parlé jusqu'au dimanche.`, v => { v.lien(v.a, v.H, -2); v.rel(v.h, -2); }, { tr: 'orgueil' }]] });

/* ============================================================ LA TERRE */
S('vieux_chene', { cat: 'terre', sa: [0, 1, 2], q: v => `Un arbre plus vieux que tous les noms.`, t: 'Le plus vieux', si: () => { const t = til(K.FORET, (i, x) => x.a > 100); return B({ t }, t); },
  x: v => `${cap(au(v.L))}, un chêne que quatre personnes n'entourent pas. Le charpentier l'a vu aussi. Il en ferait la poutre d'une grange, et le reste paierait la grange.`,
  c: [['L\'abattre', v => `Le grand chêne ${du(v.L)} est tombé un mardi. On a compté les cercles jusqu'à la nuit, sans finir.`, v => { T(v.t).k = K.LANDE; T(v.t).a = 0; T(v.t).ro = 1; T(v.t).cf = v.F; v.tag('coupe', 2); v.tag('or'); v.echo('e_chene', 1.7, { t: v.t }); }, { r: { b: 10, e: 6 } }],
    ['Le laisser, et y pendre une cloche', v => `Il y a une cloche dans le chêne ${du(v.L)}. Le vent la sonne. Les perdus la suivent.`, v => { v.tag('arbre', 3); T(v.t).b = 'chene'; v.nom(v.t, 'le Chêne à la cloche'); }, { r: { e: -2 } }],
    ['N\'en prendre que les branches', v => `${v.H.n} a taillé le chêne ${du(v.L)} comme on coupe les cheveux d'un roi.`, v => { v.tag('arbre'); v.trait(v.H, 'oeil'); }, { r: { b: 3 }, tr: 'oeil' }]] });
S('source_partage', { cat: 'terre', sa: [1, 2], q: v => `Les ${v.M.n} demandent de l'eau.`, t: 'La source', k: 'eau',
  si: () => { const h = mais(), t = some2([...Array(NT).keys()].filter(i => PENTE[i] === 1 && ![K.ROC, K.EAU, K.NOUS].includes(T(i).k))); return B({ h, t }, t); },
  x: v => `Une source est sortie ${au(v.L)} après les pluies. Elle est chez nous de dix pas. ${v.C.n} ${v.M.n} est venu${v.C.s === 'f' ? 'e' : ''} avec un seau vide et l'a posé entre vous deux.`,
  c: [['Remplir le seau', v => `La source ${du(v.L)} coule pour deux maisons. Les ${v.M.n} viennent le matin, nous le soir.`, v => { v.rel(v.h, 3); v.tag('eau', 2); v.nom(v.t, 'la Fontaine aux deux seaux'); v.echo('e_source_ok', 1.8, { h: v.h, t: v.t }); }],
    ['Vendre l\'eau au seau', v => `${v.H.n} a mis un prix sur la source ${du(v.L)}. ${v.C.n} ${v.M.n} a payé, en pièces d'un sou, très lentement.`, v => { v.rel(v.h, -2); v.tag('or', 2); v.echo('e_source_non', 1.7, { h: v.h, t: v.t }); v.tort(v.h); }, { r: { e: 7 } }],
    ['Dire que la source est à nous', v => `${v.C.n} ${v.M.n} est reparti${v.C.s === 'f' ? 'e' : ''} avec le seau vide. On l'a entendu cogner contre sa jambe jusqu'au pont.`, v => { v.rel(v.h, -3); v.tort(v.h); v.tag('eau'); v.echo('e_source_non', 1.7, { h: v.h, t: v.t }); }]] });
S('marecage', { cat: 'terre', sa: [0, 1], q: v => `Les pieds s'enfoncent près de la rivière.`, t: 'Le fond mou', si: () => { const t = some2([...Array(NT).keys()].filter(i => DIST[i] === 1 && i > 18 && T(i).k === K.LANDE)); return B({ t }, t); },
  x: v => `${cap(v.L)} ${sg(v.L) ? 'garde' : 'gardent'} l'eau jusqu'en juin. Asséchée, ce serait la meilleure terre de la vallée. Les enfants y attrapent des grenouilles, et la rivière, en crue, y pose ses bagages.`,
  c: [['Assécher et semer', v => `On a vidé ${v.L} en deux étés. La terre était noire, grasse, et elle sentait le poisson.`, v => { v.kind(v.t, K.CHAMP); T(v.t).s = 100; v.tag('coupe'); v.echo('e_marais', 1.6, { t: v.t }); }, { r: { e: -3 } }],
    ['Laisser l\'eau tranquille', v => `${v.H.n} a planté trois saules autour ${du(v.L)} et a interdit la bêche.`, v => { v.tag('eau', 2); v.flag('digue'); T(v.t).b = 'saules'; T(v.t).k = K.PRE; }],
    ['Y mettre des canards', v => `Les canards ont pris ${v.L}. Ils ont l'air d'avoir toujours été là. On mange des œufs verts.`, v => { v.kind(v.t, K.PRE); v.tag('bete', 2); v.r({ p: 4 }); }, { tr: 'bete' }]] });
S('moulin', { cat: 'terre', sa: [0, 1, 2], g: [1, 5], w: 1.5, q: v => `Un meunier sans moulin cherche une rivière.`, t: 'La roue', si: () => { const t = some2([...Array(NT).keys()].filter(i => DIST[i] === 1 && i > 12 && [K.LANDE, K.PRE].includes(T(i).k) && !T(i).b)); return !ST.fl.moulin && B({ t }, t); },
  x: v => `Il a dessiné une roue sur ta table avec du vin. ${cap(au(v.L))}, l'eau tombe d'un mètre, et un mètre, dit-il, c'est une fortune. Il lui faut du bois et ta parole.`,
  c: [['Bâtir le moulin', v => `La roue a tourné pour la première fois ${au(v.L)}. Le bruit n'a plus cessé. On ne l'entend que lorsqu'il s'arrête.`, v => { v.bat('moulin', v.t); v.tag('pierre', 2); v.nom(v.t, 'le Moulin'); }, { r: { b: -8, e: -3 } }],
    ['Lui laisser bâtir, contre un sac sur dix', v => `Le meunier a bâti seul. Il prend un sac sur dix, puis un sur neuf. Il compte bien.`, v => { v.bat('moulin', v.t); v.nom(v.t, 'le Moulin'); v.r({ p: -4 }); v.echo('e_meunier', 1.5, { t: v.t }); }],
    ['Garder la rivière comme elle est', v => `Le meunier est parti bâtir plus bas. Les truites sont restées ${au(v.L)}.`, v => { v.tag('eau'); v.r({ p: 3 }); }]] });
S('scierie', { cat: 'terre', sa: [0, 1, 2], g: [2, 6], q: v => `On propose une scierie au bord de l'eau.`, t: 'La grande lame', si: () => { const t = some2([...Array(NT).keys()].filter(i => DIST[i] === 1 && i > 12 && [K.LANDE, K.PRE].includes(T(i).k) && !T(i).b)), h = mais(m => m.ty !== 'berger'); return !ST.fl.scierie && count(K.FORET) > 14 && B({ t, h }, t, h); },
  x: v => `Les ${v.M.n} avancent l'argent. Toi, la forêt. Une lame de deux mètres, huit emplois, et du bois plat au lieu du bois rond. Le bruit, disent-ils, on s'y fait.`,
  c: [['Accepter', v => `La scierie des ${v.M.n} et des ${ST.fam} a mangé son premier tronc devant tout le village.`, v => { v.bat('scierie', v.t); v.nom(v.t, 'la Scierie'); v.rel(v.h, 1); v.tag('or', 2); for (const i of tilesOf(K.FORET, i => PENTE[i] > 0).slice(0, 3)) v.kind(i, K.LANDE); v.echo('e_scierie', 1.8, { h: v.h, t: v.t }); }, { r: { b: 8, e: 4 } }],
    ['Accepter, mais compter les arbres', v => `${v.H.n} marque chaque tronc d'un coup de marteau : un sur dix, pas plus. Les ${v.M.n} trouvent la lame bien silencieuse.`, v => { v.bat('scierie', v.t); v.nom(v.t, 'la Scierie'); v.rel(v.h, -1); v.tag('arbre', 2); }, { r: { e: -4 }, tr: 'oeil' }],
    ['Refuser', v => `${v.H.n} a dit non à la lame. Les ${v.M.n} l'ont mal pris, et ont gardé les plans.`, v => { v.rel(v.h, -2); v.tag('arbre', 2); }]] });
S('grele', { cat: 'terre', sa: [1, 2], re: 4, q: v => `Le ciel est vert au-dessus ${du(v.L)}.`, t: 'Vert', si: () => { const t = til(K.CHAMP); return B({ t }, t); },
  x: v => `Dans une heure, la grêle. Le blé ${du(v.L)} n'est pas tout à fait mûr. Dans la cour, on attend un mot de toi, faucilles à la main.`,
  c: [['Couper tout, vert compris', v => `On a rentré ${v.L} avant la grêle. Du pain gris tout l'hiver, mais du pain.`, v => { v.r({ p: 3 }); v.bras(-2); }],
    ['Attendre', v => chanceG(v, .5) ? `La grêle est passée à trente pas ${du(v.L)}. ${v.H.n} n'a pas souri. ${Il(v.H)} s'est assis${e(v.H)}.` : `Il n'est resté ${du(v.L)} que de la paille hachée. On a balayé la glace avec les épis.`, v => { v.g ? v.r({ p: 9 }) : v.r({ p: -5 }); }],
    ['Aller couper d\'abord chez le voisin', v => `Ce soir-là, tout le monde était dans le champ d'à côté, le plus exposé. Puis tout le monde est venu dans le nôtre.`, v => { v.rel(ri(3), 3); v.tag('table'); v.r({ p: 1 }); }, { tr: 'doux' }]] });
const chanceG = (v, p) => v.g = rnd() < p;
S('semence', { cat: 'terre', sa: [0, 1], g: [3, 7], q: v => `Un marchand vend un blé qui ne casse pas.`, t: 'Le blé court', si: () => { const t = til(K.CHAMP); return !ST.fl.ble && B({ t }, t); },
  x: v => `Un blé court, têtu, deux fois plus lourd. Il faut racheter la semence chaque année, et brûler l'ancienne, pour ne pas mélanger. L'ancienne, c'est celle ${de(nomDe(0))}.`,
  c: [['Brûler l\'ancien blé', v => `On a brûlé le blé ${de(nomDe(0))} un soir sans vent. Le nouveau a donné le double, la première année.`, v => { v.flag('ble'); v.r({ p: 10 }); v.tag('coupe'); v.echo('e_ble', 1.4, { t: v.t }); }, { r: { e: -4 } }],
    ['Essayer sur un coin, garder l\'autre', v => `Deux blés poussent ${au(v.L)}, un haut, un court. De loin, on dirait un peigne cassé.`, v => { v.flag('ble'); v.r({ p: 4 }); v.tag('parole'); }, { r: { e: -2 } }],
    ['Garder le blé de la maison', v => `${v.H.n} a mis une poignée du vieux blé dans une bouteille cachetée, au cas où.`, v => { v.flag('ble'); v.tag('arbre'); v.echo('e_bouteille', 1.8, {}); }]] });
S('terrasses', { cat: 'terre', sa: [0, 1, 2], q: v => `La terre descend toute seule ${du(v.L)}.`, t: 'Les murets', si: () => { const t = til(K.CHAMP, i => PENTE[i] > 0); return B({ t }, t); },
  x: v => `Chaque pluie en emporte une assiettée. En bas du champ, tu en as jusqu'aux genoux ; en haut, la roche. Il faudrait des murets. Sept, au moins. Sans mortier.`,
  c: [['Monter les sept murets', v => `Sept murets de pierre sèche ${au(v.L)}. ${v.H.n} a perdu un ongle et gagné un champ.`, v => { T(v.t).s = Math.min(100, T(v.t).s + 35); T(v.t).b = 'muret'; v.tag('pierre', 2); v.bras(-3); }],
    ['Remonter la terre à la hotte', v => `Chaque mars, on remonte la terre ${du(v.L)} sur le dos. Les enfants comptent les voyages.`, v => { T(v.t).s = Math.min(100, T(v.t).s + 15); v.bras(-1); }],
    ['Y mettre des chèvres', v => `Les chèvres ont fini ${v.L} en un été, racines comprises.`, v => { v.kind(v.t, K.PRE); T(v.t).s = Math.max(10, T(v.t).s - 15); v.tag('bete', 2); v.r({ e: 4 }); }]] });
S('incendie', { cat: 'terre', sa: [1, 2], q: v => `De la fumée ${au(v.L)}.`, t: 'Le feu', si: () => { const t = til(K.FORET, (i, x) => x.a > 30 && near(i, K.FORET) > 2); return B({ t }, t); },
  x: v => `Trois foyers déjà. On peut sauver la forêt en abattant une bande, ou sauver les bras en laissant brûler jusqu'à la rivière. Le vent n'a pas encore décidé.`,
  c: [['Abattre une bande', v => `On a coupé une bande ${au(v.L)}, large comme une rue. Le feu est venu jusqu'au bord et s'est assis.`, v => { v.kind(v.t, K.LANDE); v.bras(-3); }, { r: { b: 4 } }],
    ['Laisser brûler jusqu'.concat('\'à l\'eau'), v => `${cap(v.L)} et ce qu'il y avait autour ont brûlé quatre jours. La cendre est tombée dans les bols.`, v => { const L = [v.t, ...NB[v.t].filter(i => T(i).k === K.FORET).slice(0, 3)]; for (const i of L) { v.kind(i, K.LANDE); T(i).ro = .45; T(i).s = Math.min(100, T(i).s + 20); } v.tag('feu'); }],
    ['Demander qui a allumé', v => `${v.H.n} n'a pas regardé le feu, mais les gens. L'un d'eux avait les sourcils brûlés. ${Il(v.H)} l'a gardé pour ${lui(v.H)}.`, v => { v.kind(v.t, K.LANDE); v.secret('feu', `C'est un ${ST.hou[1].n} qui a mis le feu ${au(v.L)}.`); v.echo('e_feu', 1.4, { h: 1, t: v.t, k: v.k }); }, { tr: 'oeil' }]] });
S('ruches', { cat: 'terre', sa: [0, 1], q: v => `Un essaim s'est posé sur la charrue.`, t: 'L\'essaim', si: () => { const t = some2([K.LANDE, K.PRE].flatMap(k => tilesOf(k, (i, x) => !x.b))); return B({ t }, t); },
  x: v => `Gros comme une tête de veau, et il bourdonne sur la même note. Un essaim qui se pose chez toi t'appartient, dit la coutume. La coutume ne dit pas comment le prendre.`,
  c: [['À mains nues', v => `${v.H.n} a pris l'essaim à mains nues et l'a porté ${au(v.L)}. ${Il(v.H)} a compté deux piqûres, et onze chez les spectateurs.`, v => { T(v.t).b = 'ruches'; v.nom(v.t, 'les Ruches'); v.tag('bete', 2); v.r({ e: 3, p: 2 }); }],
    ['Avec de la fumée, et de l\'aide', v => `Il a fallu trois voisins et beaucoup de fumée. On leur a promis du miel. On a tenu parole.`, v => { T(v.t).b = 'ruches'; v.nom(v.t, 'les Ruches'); v.rel(ri(3), 2); v.tag('table'); }],
    ['Labourer ailleurs', v => `On a laissé la charrue aux abeilles tout un printemps. Elle a donné de la rouille et du miel.`, v => { v.bras(-1); v.tag('arbre'); v.r({ p: 2 }); }]] });
S('troupeau_malade', { cat: 'terre', sa: [0, 1, 2], q: v => `Trois brebis boitent.`, t: 'Trois sur quarante', k: 'bete', si: () => { const t = til(K.PRE), h = mais(m => m.ty === 'berger'); return count(K.PRE) > 1 && B({ t, h: h < 0 ? 0 : h }, t); },
  x: v => `Trois sur quarante. Demain, dix. Le troupeau des ${v.M.n} boit au même gué. Ils ne savent pas encore.`,
  c: [['Les prévenir, et abattre les trois', v => `${v.H.n} a prévenu les ${v.M.n} avant midi. On a creusé profond. Les autres bêtes ont tenu.`, v => { v.rel(v.h, 2); v.r({ e: -3 }); v.tag('pardon'); }],
    ['Vendre tout le troupeau à la foire, vite', v => `Le troupeau a été vendu en un matin. ${v.H.n} n'est pas resté${e(v.H)} pour le vin.`, v => { v.kind(v.t, K.LANDE); v.rel(v.h, -1); v.secret('betes', `On a vendu des bêtes malades à la foire.`); v.echo('e_betes', 1.3, { h: v.h, k: v.k }); v.tag('or'); }, { r: { e: 9 } }],
    ['Les soigner une par une', v => `${v.H.n} a dormi quarante nuits avec les brebis. ${Il(v.H)} sentait la poix. Toutes ont marché.`, v => { v.bras(-2); v.tag('bete', 3); v.rel(v.h, 1); }, { tr: 'bete' }]] });
S('chemin_eau', { cat: 'terre', sa: [2, 3], g: [2, 7], q: v => `La berge ronge ${v.L}.`, t: 'Un pas par an', si: () => { const t = some2([...Array(NT).keys()].filter(i => DIST[i] === 1 && i > 18 && [K.CHAMP, K.PRE, K.MAISON].includes(T(i).k))); return !ST.fl.digue && B({ t }, t); },
  x: v => `Un pas par an. ${nomDe(Math.max(0, ST.gen - 2))} disait déjà qu'il fallait faire quelque chose. On peut enfermer la rivière dans la pierre. Elle ira mordre plus bas, chez les ${v.st.hou[0].n}.`,
  c: [['Bâtir la digue', v => `Une digue de pierre protège ${v.L}. La rivière a réfléchi un hiver, puis elle a mordu en face.`, v => { v.flag('digue', 2); T(v.t).b = 'digue'; v.tag('pierre', 3); v.rel(0, -2); v.echo('e_digue', 1.6, { h: 0, t: v.t }); }, { r: { b: -5, e: -4 } }],
    ['Planter des saules, reculer d\'autant', v => `On a rendu douze pas à la rivière et planté des saules. Elle n'en a pas demandé plus.`, v => { v.flag('digue'); T(v.t).b = 'saules'; if (T(v.t).k !== K.MAISON) v.kind(v.t, K.PRE); v.tag('arbre', 2); }],
    ['Laisser faire', v => `« Elle s'arrêtera », a dit ${v.H.n}. On a déplacé la clôture. C'était la quatrième fois.`, v => { T(v.t).s = Math.max(5, T(v.t).s - 12); }]] });
S('tresor_champ', { cat: 'terre', sa: [0, 1, 2], g: [2, 7], q: v => `La charrue a touché du métal.`, t: 'Sous le soc', k: 'or', si: () => { const t = til(K.CHAMP), h = mais(); return B({ t, h }, t); },
  x: v => `Un pot, ${au(v.L)}. Vingt pièces d'un roi que personne ne connaît, et un anneau gravé d'un nom : ${v.M.n}. La terre est à nous depuis toujours. Enfin, depuis ${nomDe(0)}.`,
  c: [[v => `Porter l'anneau aux ${v.M.n}`, v => `${v.H.n} a rendu l'anneau aux ${v.M.n} et gardé la moitié des pièces. On s'est serré la main au-dessus du trou.`, v => { v.rel(v.h, 3); v.tag('pardon'); }, { r: { e: 6 } }],
    ['Fondre l\'anneau, garder tout', v => `Le pot ${du(v.L)} a payé un toit neuf. L'anneau a fondu avec le reste.`, v => { v.secret('anneau', `L'or trouvé ${au(v.L)} portait le nom des ${v.M.n}. Leur terre commençait là.`); v.echo('e_anneau', 1.9, { h: v.h, t: v.t, k: v.k }); v.tag('or', 2); }, { r: { e: 14 } }],
    ['Reboucher le trou', v => `${v.H.n} a rebouché. Le blé pousse un peu plus vert à cet endroit, ou bien c'est ce qu'on veut voir.`, v => { v.echo('e_pot', 1.6, { t: v.t }); v.tag('silence'); }]] });
S('chasse', { cat: 'terre', sa: [2, 3], q: v => `Il y a un cerf dans le potager.`, t: 'Douze cors', si: () => count(K.FORET) > 18 && ({}),
  x: v => `Il mange tes choux sans se presser. La marmite est vide, le fusil est chargé, et toute la maison est à la fenêtre, y compris les petits.`,
  c: [['Tirer', v => `On a mangé du cerf jusqu'à la Chandeleur. ${v.H.n} a gardé les bois. Un petit n'a pas voulu goûter.`, v => { v.tag('bete'); }, { r: { p: 6 } }],
    ['Le laisser finir les choux', v => `Le cerf a fini les choux. Il est revenu chaque automne, et on a planté une rangée pour lui.`, v => { v.tag('arbre', 2); v.tag('bete', 2); for (const k of kids(v.H)) v.lien(k, v.H, 1); }, { r: { p: -2 } }]] });

/* ============================================================ LES VOISINS */
S('borne', { cat: 'voisins', sa: [0, 1, 2], q: v => `La borne ${du(v.L)} a bougé.`, t: 'Six pas', si: () => { const t = some2([K.CHAMP, K.PRE].flatMap(k => tilesOf(k))), h = mais(m => m.rel < 4); return B({ t, h }, t, h); },
  x: v => `De six pas, vers nous. Il y a encore de la terre fraîche sous la mousse. Chez les ${v.M.n}, ${v.C.n} t'attend déjà sur le seuil, comme quelqu'un qui a répété.`,
  c: [['La remettre, de nuit, sans rien dire', v => `La borne ${du(v.L)} est revenue à sa place. Les ${v.M.n} ont su, nous avons su, et on a parlé du temps.`, v => { v.tag('silence'); v.rel(v.h, 0); }],
    ['La remettre, en plein jour, à deux', v => `${v.H.n} et ${v.C.n} ${v.M.n} ont porté la borne ensemble. Elle pesait le poids d'un âne. ${duo(v.H, v.C, 'Ils', 'Elles')} ont ri au même moment.`, v => { v.rel(v.h, 2); v.tag('pardon'); }, { tr: 'froid' }],
    ['Leur laisser les six pas', v => `On a labouré six pas de moins ${au(v.L)}. ${v.H.n} a dit que la terre n'avait pas remarqué.`, v => { v.rel(v.h, 1); v.r({ p: -2 }); v.echo('e_borne', 1.8, { h: v.h, t: v.t }); }],
    ['Prendre la hache', v => `${v.H.n} est allé${e(v.H)} chez les ${v.M.n} avec la hache. Personne n'est mort. Le chien, oui.`, v => { v.rel(v.h, -4); v.tort(v.h); v.tag('sang', 2); v.echo('e_chien', 1.6, { h: v.h }); }, { tr: 'colere' }]] });
S('pain_voisin', { cat: 'voisins', sa: [3, 2], q: v => `Pas de fumée chez les ${v.M.n} depuis trois jours.`, t: 'La cheminée froide', si: () => { const h = mais(); return { h }; },
  x: v => `${v.C.n} ${v.M.n} ne demandera rien. ${v.M.rel < -1 ? 'Surtout pas à nous. ' : ''}Il y a ${ST.res.p > 12 ? 'du grain au grenier' : 'à peine de quoi tenir'}. Le chien, lui, a déjà traversé.`,
  c: [['Porter un sac, frapper, partir', v => `Un sac de grain devant la porte des ${v.M.n}. Au printemps, le sac est revenu, vide, lavé, repassé.`, v => { v.rel(v.h, 3); v.tag('table'); v.tag('pardon'); v.echo('e_sac', 1.7, { h: v.h }); }, { r: { p: -5 } }],
    ['Prêter, et l\'écrire', v => `Cinq sacs, écrits dans le livre, signés ${v.C.n} ${v.M.n}. L'encre a gelé pendant qu'${v.C.s === 'f' ? 'elle' : 'il'} signait.`, v => { v.rel(v.h, 0); v.tag('or'); v.echo('e_livre', 1.6, { h: v.h }); }, { r: { p: -4 } }],
    ['Nourrir le chien', v => `Le chien des ${v.M.n} a passé l'hiver chez nous. Eux ont tenu, on ne sait pas comment. Ils le savent, eux.`, v => { v.rel(v.h, -2); v.tort(v.h); v.echo('e_froide', 1.7, { h: v.h }); }]] });
S('foire', { cat: 'voisins', sa: [1, 2], re: 3, q: v => `C'est la foire. Tout le monde y sera.`, t: 'La foire', si: () => { const h = mais(); return { h }; },
  x: v => `Des chevaux, du ruban, un ours fatigué. ${v.C.n} ${v.M.n} te cherche des yeux depuis ce matin. Tu as un jour, une bourse, et une réputation.`,
  c: [['Vendre tout ce qui peut se vendre', v => `${v.H.n} a bien vendu à la foire, et trop vite serré les mains.`, v => { v.tag('or'); }, { r: { b: -4, e: 9 } }],
    [v => `Boire avec ${v.C.n} ${v.M.n}`, v => `${v.H.n} et ${v.C.n} ${v.M.n} ont fini la foire sous une charrette. Il en est sorti un accord dont ${duo(v.H, v.C, 'aucun', 'aucune')} ne se souvient bien.`, v => { v.rel(v.h, 2); v.tag('table'); }, { r: { e: -2 } }],
    ['Jouer la bourse', v => chanceG(v, .52) ? `${v.H.n} est rentré${e(v.H)} avec un cheval qu'${il(v.H)} n'avait pas en partant.` : `${v.H.n} est rentré${e(v.H)} à pied, sans la bourse, sans le chapeau.`, v => { v.g ? v.r({ e: 13 }) : v.r({ e: -8 }); v.tag('or'); }, { tr: 'jeu' }],
    ['Chanter sur l\'estrade', v => `${v.H.n} a chanté. L'ours s'est couché. On a passé un chapeau, puis un deuxième.`, v => { v.r({ e: 6 }); for (const h of [0, 1, 2]) v.rel(h, 1); }, { tr: 'chant' }]] });
S('chapelle', { cat: 'voisins', sa: [0, 1, 2], g: [1, 5], q: v => `Le village veut une cloche.`, t: 'La cloche', si: () => { const t = some2(tilesOf(K.LANDE, i => PENTE[i] < 2 && !T(i).b)); return !ST.fl.chapelle && count(K.MAISON) > 1 && B({ t }, t); },
  x: v => `Pour les mariages, les incendies, les morts. Pour savoir l'heure. Chacun donnera ce qu'il peut, et chacun regarde ce que tu vas donner.`,
  c: [['Donner le bois et la place', v => `La chapelle est ${au(v.L)}. La cloche porte le nom ${de(v.H.n)}, un peu de travers.`, v => { v.bat('chapelle', v.t); v.nom(v.t, 'la Chapelle'); for (const h of [0, 1, 2]) v.rel(h, 1); v.tag('pierre', 2); v.tag('table'); }, { r: { b: -8, e: -2 } }],
    ['Donner autant que les autres, pas plus', v => `La chapelle s'est faite avec six bois différents. Quand le vent tourne, chacun reconnaît sa planche.`, v => { v.bat('chapelle', v.t); v.nom(v.t, 'la Chapelle'); v.tag('table', 2); }, { r: { b: -4 } }],
    ['Dire qu\'on a déjà un coq', v => `Il n'y a pas eu de cloche. Le coq a pris la chose très à cœur.`, v => { for (const h of [0, 1, 2]) v.rel(h, -1); v.r({ e: 1 }); }]] });
S('etranger', { cat: 'voisins', sa: [2, 3], q: v => `Un homme dort dans la grange, et ne dit pas d'où il vient.`, t: 'L\'homme de la grange', si: () => ({}),
  x: v => `Des mains fines, une brûlure à l'épaule. Il a réparé la serrure de la grange pour pouvoir y dormir. Deux gendarmes sont au pont et demandent à boire.`,
  c: [['Donner à boire aux gendarmes, et rien d\'autre', v => `Les gendarmes ont bu et sont repartis. Au matin, l'homme aussi. Toutes les serrures de la maison marchaient.`, v => { v.secret('forcat', `On a caché un homme marqué au fer. ${v.H.n} a menti aux gendarmes.`); v.echo('e_forcat', 1.5, { k: v.k }); v.tag('table'); }],
    ['Montrer la grange', v => `Ils l'ont emmené par les poignets. Il a regardé la serrure en passant, puis ${v.H.n}.`, v => { v.tag('sang'); v.r({ e: 5 }); v.trait(v.H, 'noir'); }],
    ['Demander ce qu\'il a fait', v => `Il a répondu en une phrase. ${v.H.n} l'a fait asseoir à table, et c'est l'homme qui a servi les gendarmes.`, v => { const p = person({ s: 'm', b: ST.year - 28, ge: ST.gen, sg: 0, tr: ['batir', 'secret'] }); setLien(p, v.H, 4); v.tag('table', 2); fact(`${p.n} est resté${e(p)}. On n'a jamais su son vrai nom.`, { w: [p], c: [v.F], k: 'table' }); }, { tr: 'curieux' }]] });
S('pont', { cat: 'voisins', sa: [0, 1, 2], g: [2, 6], q: v => `Les ${v.M.n} voudraient un pont.`, t: 'Le gué', si: () => { const h = mais(m => m.rel > -4); return !ST.fl.pont && B({ h }, h); },
  x: v => `Jusqu'ici, on passe à gué, et on a une bonne excuse quand on ne veut pas se voir. ${v.C.n} ${v.M.n} apporte les pierres si tu apportes les poutres.`,
  c: [['Bâtir le pont', v => `Un pont relie les deux rives. La première à le traverser fut une oie, contre l'avis de tous.`, v => { v.flag('pont'); v.rel(v.h, 3); v.tag('table'); v.tag('pierre', 2); }, { r: { b: -7 } }],
    ['Un pont, avec un péage', v => `Un sou par bête, deux par charrette. ${v.H.n} a mis une chaise à l'entrée du pont, et quelqu'un dessus.`, v => { v.flag('pont'); v.tag('or', 2); v.rel(v.h, -1); v.r({ e: 5 }); v.echo('e_peage', 1.5, { h: v.h }); }, { r: { b: -7 } }],
    ['Garder le gué', v => `« Qui veut venir se mouille », a dit ${v.H.n}. C'est resté comme proverbe, puis comme insulte.`, v => { v.rel(v.h, -2); }]] });
S('ecole', { cat: 'voisins', sa: [0, 1, 2], g: [3, 7], q: v => `Une institutrice cherche un toit.`, t: 'Les ardoises', si: () => { const t = some2(tilesOf(K.LANDE, i => PENTE[i] < 2 && !T(i).b)); return !ST.fl.ecole && count(K.MAISON) > 1 && B({ t }, t); },
  x: v => `Vingt ardoises, un globe, une toux. Elle ne demande qu'une pièce chauffée. Les ${ST.hou[1].n} disent qu'un enfant qui lit, c'est un enfant qui part.`,
  c: [['Bâtir l\'école', v => `L'école est ${au(v.L)}. En octobre, douze enfants savaient écrire leur nom, et trois grands-pères aussi.`, v => { v.bat('ecole', v.t); v.nom(v.t, 'l\'École'); v.tag('parole', 3); v.tag('pierre'); v.rel(1, -1); for (const k of kids(v.H)) if (rnd() < .5) v.trait(k, 'curieux'); v.echo('e_ecole', 1.3, { t: v.t }); }, { r: { b: -6, e: -3 } }],
    ['La loger dans l\'étable, l\'hiver', v => `On a fait la classe entre deux vaches. Les enfants comptaient en litres.`, v => { v.flag('etable'); v.tag('parole'); v.tag('table'); }],
    ['Dire qu\'on verra au printemps', v => `Au printemps, elle était partie, avec le globe. Un enfant avait gardé une ardoise.`, v => { v.tag('exil'); }]] });
S('mariage_rival', { cat: 'voisins', sa: [2, 3], q: v => `${v.C.n} ${v.M.n} vient parler d'un mariage.`, t: 'Le chapeau à la main', si: () => { const a = enf(16, 30, p => !p.sp.length), h = mais(m => m.rel > -3); return B({ a, h }, a, h); },
  x: v => `Son chapeau tourne entre ses doigts. Les ${v.M.n} voudraient ${v.a.n}. ${v.a.n}, à qui personne n'a rien demandé, coupe du bois très fort derrière la maison.`,
  c: [['Dire oui', v => `${v.H.n} a dit oui. ${v.a.n} a posé la hache. ${Il(v.a)} vit chez les ${v.M.n}, à portée de voix.`, v => { v.rel(v.h, 3); v.lien(v.a, v.H, -2); v.a.st = 'lie'; v.r({ e: 8 }); v.echo('e_cousins', 1.6, { h: v.h, a: v.a }); }],
    [v => `Appeler ${v.a.n}`, v => rnd() < .5 ? `${v.a.n} a dit non, poliment, la hache encore à la main. ${v.C.n} ${v.M.n} a trouvé qu'${il(v.a)} avait du caractère.` : `${v.a.n} a dit : « Pas ${g2(v.a, 'l\'aînée. La cadette', 'l\'aîné. Le cadet')}. » On a dû resservir du vin.`, v => { v.lien(v.a, v.H, 3); v.rel(v.h, 1); }],
    ['Le raccompagner', v => `${v.C.n} ${v.M.n} a remis son chapeau avant d'être dehors. Cela se fait, quand on est offensé.`, v => { v.rel(v.h, -2); v.lien(v.a, v.H, 1); v.tort(v.h); }]] });
S('vol_bois', { cat: 'voisins', sa: [3], q: v => `Des traces de luge partent de notre bois.`, t: 'Dans la neige', si: () => { const h = mais(), t = til(K.FORET); return B({ h, t }, t); },
  x: v => `Elles vont droit chez les ${v.M.n}. Une petite luge, chargée trop lourd. À côté, des pas d'enfant.`,
  c: [['Suivre les traces, avec une bûche de plus', v => `${v.H.n} a déposé un fagot au bout des traces. Un rideau a bougé chez les ${v.M.n}.`, v => { v.rel(v.h, 3); v.tag('pardon'); }, { r: { b: -3 } }],
    ['Aller se plaindre', v => `Les ${v.M.n} ont rendu le bois, bûche par bûche, devant tout le monde. C'est l'enfant qui portait.`, v => { v.rel(v.h, -3); v.tort(v.h); v.echo('e_luge', 1.5, { h: v.h }); }, { r: { b: 2 } }],
    ['Laisser neiger', v => `Au matin il n'y avait plus de traces. ${v.H.n} n'en a parlé qu'au feu.`, v => { v.tag('silence'); }, { r: { b: -2 } }]] });
S('proces', { cat: 'voisins', sa: [1, 2], g: [2, 7], q: v => `Les ${v.M.n} portent l'affaire devant le juge.`, t: 'Le papier timbré', si: () => { const h = mais(m => m.gr.length && FA(m.gr[m.gr.length - 1]).y < ST.year - 5); if (h < 0) return false; return { h, f: FA(ST.hou[h].gr[ST.hou[h].gr.length - 1]) }; },
  x: v => `Ils n'ont pas oublié l'an ${v.O.y}. « ${v.O.x} » C'est écrit ainsi sur le papier, avec un timbre. Le juge est à une journée de marche, et il prend cher.`,
  c: [['Reconnaître le tort', v => `${v.H.n} a dit devant tous : pour l'an ${v.O.y}, c'était nous. On a entendu une chaise craquer.`, v => { v.rel(v.h, 5); v.M.gr = []; v.tag('pardon', 2); v.tag('parole'); }, { r: { e: -4 } }],
    ['Prendre un meilleur avocat', v => `Le procès a duré quatre ans. Nous avons gagné. Les deux familles mangeaient des raves.`, v => { v.rel(v.h, -3); v.tag('sang'); v.tag('or'); }, { r: { e: -8 } }],
    ['Déchirer le papier', v => `${v.H.n} a déchiré le papier timbré et l'a mis dans le poêle. Il a brûlé vert.`, v => { v.rel(v.h, -4); v.tag('sang', 2); v.echo('e_chien', 1.3, { h: v.h }); }, { tr: 'colere' }]] });
S('auberge', { cat: 'voisins', sa: [0, 1, 2], g: [3, 7], q: v => `Trois voyageurs ont dormi dans la cuisine.`, t: 'Trois lits', si: () => { const t = some2(tilesOf(K.LANDE, i => PENTE[i] < 2 && !T(i).b)); return !ST.fl.auberge && (ST.fl.pont || era('route') || era('rail')) && B({ t }, t); },
  x: v => `Ils ont payé sans discuter, et laissé un journal. Il y a de quoi faire trois lits, un comptoir, une enseigne. Il y a aussi de quoi ne plus jamais être tranquille.`,
  c: [['Ouvrir l\'auberge', v => `L'auberge est ouverte ${au(v.L)}. On y parle quatre patois et on y triche dans tous.`, v => { v.bat('auberge', v.t); v.nom(v.t, 'l\'Auberge'); v.tag('or'); v.tag('table', 2); }, { r: { b: -6, e: -4 } }],
    ['Garder la cuisine ouverte, gratis', v => `On laisse une lampe à la fenêtre. Qui la voit peut entrer. Il manque parfois une cuillère.`, v => { v.tag('table', 3); v.r({ p: -3 }); v.echo('e_lampe', 1.5, {}); }],
    ['Mettre un loquet', v => `${v.H.n} a posé un loquet. Les voyageurs dorment plus bas, chez d'autres, qui ont refait leur toit.`, v => { v.tag('silence'); v.r({ e: 2 }); }]] });

/* ============================================================ L'OMBRE : ce qu'on tait */
S('testament', { cat: 'ombre', sa: [0], g: [2, 7], q: v => `Il y a une lettre dans la doublure du manteau.`, t: 'La doublure', si: () => { const d = P(ST.heads[ST.gen - 2]); return B({ d }, d && ST.gen > 1); },
  x: v => `C'est l'écriture ${de(v.d.n)}. « Une part de la maison revient à celui que j'ai chassé. » Pas de nom. Tu es seul${e(v.H)} dans la pièce, et le poêle est allumé.`,
  c: [['La lire à table', v => `${v.H.n} a lu la lettre ${de(v.d.n)} entre la soupe et le pain. Trois personnes ont baissé les yeux. Pas les mêmes qu'on croyait.`, v => { v.tag('parole', 2); const L = ST.ppl.filter(p => p.st === 'parti' && !p.d); if (L.length) { v.lien(L[0], v.H, 3); v.echo('e_retour', .8, { a: L[0] }); } v.r({ e: -3 }); }],
    ['La mettre au feu', v => `La lettre a brûlé en trois secondes. ${v.H.n} porte le manteau ${de(v.d.n)}, et la doublure ${lui2(v.H)} tient chaud.`, v => { v.secret('testament', `${v.d.n} avait laissé une part à celui qu'${il(v.d)} avait chassé. ${v.H.n} a brûlé la lettre.`); v.echo('e_testament', 1.8, { k: v.k, d: v.d }); }],
    ['La recoudre dans la doublure', v => `${v.H.n} a recousu la lettre à sa place, à petits points. Le manteau est solide. Il servira encore.`, v => { v.secret('doublure', `Il y a une lettre dans la doublure du manteau ${de(v.d.n)}.`); v.echo('e_testament', 1.4, { k: v.k, d: v.d }); }]] });
const lui2 = p => 'lui';
S('os_cave', { cat: 'ombre', sa: [0, 1, 2], g: [2, 6], q: v => `En creusant la cave, on a trouvé quelqu'un.`, t: 'Sous la cave', si: () => ({ h: mais() }),
  x: v => `Un crâne, une boucle de ceinture, un couteau. La boucle porte la marque des ${v.M.n}. Le couteau, c'est un des nôtres : il en manque un dans la série depuis ${nomDe(0)}.`,
  c: [[v => `Porter la boucle aux ${v.M.n}`, v => `Les ${v.M.n} cherchaient leur oncle depuis ${ST.year - 10 > 30 ? 'trois générations' : 'trente ans'}. Ils n'ont pas crié. Ils ont demandé où, et on leur a montré.`, v => { v.rel(v.h, 1); v.tag('parole', 3); v.tag('pardon'); v.tag('sang'); }],
    ['Reboucher, daller par-dessus', v => `La cave a un beau sol, très droit. ${v.H.n} n'y descend jamais sans lampe.`, v => { v.secret('cave', `Sous les dalles de la cave dort un ${v.M.n}, tué par un couteau de chez nous.`); v.echo('e_cave', 1.8, { h: v.h, k: v.k }); }],
    ['L\'enterrer dignement, sans dire qui', v => `Il y a une croix sans nom derrière la maison. Quand on demande, on répond : un voyageur.`, v => { v.secret('croix', `La croix sans nom est celle d'un ${v.M.n}.`); v.echo('e_cave', 1.6, { h: v.h, k: v.k }); v.tag('pardon'); }, { r: { e: -1 } }]] });
S('faux_pere', { cat: 'ombre', sa: [1, 2], q: v => `Les yeux ${de(v.a.n)} ne sont à personne d'ici.`, t: 'Les yeux', si: () => { const a = enf(3, 16), b = conj(); return B({ a, b }, a, b); },
  x: v => `On te l'a dit en riant à la foire, puis on a cessé de rire. ${v.a.n} a les yeux du colporteur qui passait au printemps, il y a ${age(v.a) + 1} ans. ${v.b.n} a entendu aussi.`,
  c: [[v => `Dire que ce sont les yeux ${de(nomDe(0))}`, v => `${v.H.n} a répondu que c'étaient les yeux ${de(nomDe(0))}. Personne n'avait connu ${nomDe(0)}. L'affaire était close.`, v => { v.lien(v.b, v.H, 3); v.secret('yeux', `${v.a.n} n'est peut-être pas l'enfant ${de(v.H.s === 'm' ? v.H.n : v.b.n)}.`); v.echo('e_yeux', 1.3, { a: v.a, k: v.k }); }],
    [v => `Demander à ${v.b.n}`, v => `${v.H.n} a demandé. ${v.b.n} a répondu. ${duo(v.H, v.b, 'Ils', 'Elles')} ont éteint la lampe et parlé jusqu'au jour. ${v.a.n} est resté${e(v.a)} ${fils(v.a)} de la maison.`, v => { v.lien(v.b, v.H, 1); v.tag('parole', 2); v.tag('pardon'); v.lien(v.a, v.H, 1); }, { tr: 'doux' }],
    [v => `Ne plus regarder ${v.a.n} en face`, v => `${v.a.n} a compris qu'il y avait quelque chose dans son visage. ${Il(v.a)} s'est mis${e(v.a)} à marcher tête baissée.`, v => { v.lien(v.a, v.H, -4); v.lien(v.b, v.H, -2); v.trait(v.a, 'noir'); }]] });
S('accident', { cat: 'ombre', sa: [1, 2, 3], q: v => `${v.a.n} rentre du bois, seul${e(v.a)}, et se lave les mains longtemps.`, t: 'L\'eau du seau', si: () => { const a = frs() || enf(15, 40), t = til(K.FORET), h = mais(); return B({ a, t, h }, a, t); },
  x: v => `L'eau du seau est rose. « L'arbre est tombé du mauvais côté. » Dessous, il y a ${['un garçon', 'un valet', 'un neveu'][v.a.i % 3]} des ${v.M.n}. Il respire encore, dit ${v.a.n}. Ou il respirait.`,
  c: [['Courir au bois', v => chanceG(v, .5) ? `On a dégagé le blessé des ${v.M.n} à la force des reins. Il a perdu une jambe et gardé la vie.` : `On a couru. Trop tard. ${v.H.n} l'a porté dans ses bras jusque chez les ${v.M.n}, en travers du village.`, v => { v.tag('parole', 2); v.rel(v.h, v.g ? 0 : -2); v.lien(v.a, v.H, 1); v.tag('sang'); if (v.g) v.echo('e_jambe', 1.5, { h: v.h }); }],
    ['Vider le seau', v => `${v.H.n} a vidé le seau dans la rivière. Au matin, on a « découvert » l'accident. Toute la maison est allée à l'enterrement.`, v => { v.secret('seau', `Le blessé des ${v.M.n} respirait encore quand ${v.a.n} est rentré${e(v.a)}.`); v.lien(v.a, v.H, 2); v.trait(v.a, 'noir'); v.tag('sang'); v.echo('e_seau', 1.8, { h: v.h, a: v.a, k: v.k }); }]] });
S('fausse_piece', { cat: 'ombre', sa: [0, 1, 2], g: [2, 7], q: v => `Une des pièces ne sonne pas.`, t: 'Le son du plomb', si: () => ST.res.e > 8 && ({ h: mais() }),
  x: v => `Tu les fais tomber une par une sur la pierre. Une sur trois est fausse. Elles viennent de la dernière vente. Demain, tu dois payer les ${v.M.n}.`,
  c: [['Payer avec les bonnes, garder les fausses', v => `${v.H.n} a payé les ${v.M.n} en bon argent. Les fausses pièces servent à caler l'armoire.`, v => { v.rel(v.h, 1); }, { r: { e: -6 } }],
    ['Payer avec les fausses', v => `Les ${v.M.n} ont été payés en plomb. Ils ont remercié.`, v => { v.secret('plomb', `On a payé les ${v.M.n} en fausse monnaie.`); v.tag('or', 2); v.echo('e_plomb', 1.3, { h: v.h, k: v.k }); }],
    ['Remonter jusqu\'au faussaire', v => `Le faussaire était un vieux graveur, dans une cave, avec six enfants. ${v.H.n} est revenu${e(v.H)} avec un portrait de la famille, en cuivre, très ressemblant.`, v => { v.r({ e: -3 }); v.flag('cuivre', v.F); v.tag('pardon'); }, { tr: 'curieux' }]] });
