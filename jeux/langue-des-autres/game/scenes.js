'use strict';
/* L'histoire. Chaque scene est un generateur : elle demande (yield) une mise en scene, une phrase, un geste ; elle recoit la reponse.
   Rejouer les memes reponses redonne exactement la meme scene : c'est la sauvegarde, et c'est aussi ce que testent les robots. */
const Scenes = (() => {
  const L = typeof Langue !== 'undefined' ? Langue : require('./langue.js'), M = typeof Monde !== 'undefined' ? Monde : require('./monde.js'), F = M.F;
  const nar = t => ({ k: 'narr', t }), decor = (id, amb) => ({ k: 'decor', id, amb }), pers = (id, x, s = 1, p = 'repos') => ({ k: 'perso', id, x, s, pose: p });
  const obj = (id, x, y = 0, s = 1, img = id) => ({ k: 'obj', id, img, x, y, s }), ote = id => ({ k: 'ote', id }), va = (id, x, y) => ({ k: 'va', id, x, y }), po = (id, p) => ({ k: 'pose', id, pose: p });
  /* n : ce que tu VOIS pendant la phrase. montre : les sens visibles a ce moment (verifie par test/solveur.js) */
  const dit = (qui, f, pose, n, montre = [], x = {}) => ({ k: 'dit', qui, f, l: x.l || M.PEUPLE[qui], pose, n, montre, ...x });
  const note = (g, l, t) => ({ k: 'note', g, l, t }), geste = t => ({ k: 'geste', t }), touche = (t, ids) => ({ k: 'touche', t, ids });
  const N = M.NOM;

  /* demande une phrase au joueur ; deux essais incomprehensibles valent un silence */
  function* parler(a, t, x = {}) {
    const l = x.l || M.PEUPLE[a];
    for (let e = 0; ; e++) {
      const r = yield { k: 'compose', a, l, t, src: x.src, ex: x.ex, obl: x.obl };
      if (!r) return null;
      const f = L.comprend(r, l);
      if (f && (f.a || f.p || f.s || f.o)) return f;
      yield po(a, 'refus'); yield nar(`${N[a]} plisse les yeux. Rien compris.`);
      if (e > 0) { yield nar('Tu renonces. ${N[a]} hausse les épaules.'); return null; }
      yield po(a, 'repos');
    }
  }

  /* Langues disparues : les signes n'annoncent plus la sorte de mot, il faut donc plus de gestes. test/solveur.js (VRAI=1) verifie que tout reste deductible. */
  const PLUS = {
    marche: [['dovan', F('donner', 'moi', 'grain'), 'moi', 'Il se montre du pouce, puis verse un sac de grain dans les mains de son voisin.', ['donner', 'grain']], ['dovan', F(null, 'toi', 'passeur'), 'toi', 'Il reconnaît le sac de Pell sur ton épaule. Il montre le sac, puis toi.', ['passeur']], ['dovan', { o: 'pierre', n: 2 }, 'moi', 'Il sort deux cailloux de sa poche et les fait claquer.', ['pierre', 'deux']], ['dovan', { o: 'barque' }, 'moi', 'Il tape du plat de la main sur une coque retournée.', ['barque']],
      ['brum', F(null, 'moi', 'ami'), 'moi', 'Un vieux potier passe. Brum lui coince la tête sous le bras et lui frotte les cheveux.', ['ami']]],
    enfants: [['lio', F(null, 'moi', 'enfant'), 'moi', 'Il mesure sa taille avec la main, le plus haut possible.', ['enfant']], ['tam', { o: 'barque' }, 'moi', 'Tam soulève le bateau par la voile pour te le montrer.', ['barque']]],
    rite: [['ilve', { o: 'braise' }, 'moi', 'Elle allume la mèche de sa lanterne.', ['braise']], ['maoue', F('dire', 'moi', null), 'moi', 'La vieille ouvre et ferme la bouche plusieurs fois, sans un son. Elle attend de voir si tu suis.', ['dire']], ['ilve', F('donner', 'moi', 'braise', { r: 'toi' }), 'offre', 'Ilvé te passe la flamme de sa lanterne.', ['braise', 'vers']], ['ilve', F('voir', 'toi', 'riviere', { t: 1 }), 'toi', 'Elle montre le courant, puis l’endroit où le soleil se lèvera. Il faudra revenir voir.', ['voir', 'riviere', 'demain']]],
    conseil: [['ilve', { o: 'digue' }, 'moi', 'Ilvé renverse un peu d’eau sur la table et pose une rangée de cailloux en travers.', ['digue']], ['orda', { o: 'parole' }, 'moi', 'Orda se touche les lèvres, puis met la main en cornet derrière l’oreille.', ['parole']], ['orda', F('dire', 'toi', 'parole'), 'toi', 'Puis elle te montre du doigt. C’est à toi de parler.', ['dire', 'parole']], ['kesh', F('voir', 'moi', 'digue'), 'moi', 'Kesh pointe deux doigts vers ses yeux, puis vers les cailloux. C’est lui qui surveille.', ['voir', 'digue']], ['kesh', { p: 'colere', s: 'moi' }, 'colere', 'Il tape du poing. Les bols sautent.', ['colere']]],
    chant: [['lio', { o: 'foyer' }, 'moi', 'Lio montre une fenêtre éclairée, en face. Puis une autre.', ['foyer']]],
    hameau: [['nahe', F(null, 'toi', 'passeur'), 'toi', 'Elle a reconnu le sac de Pell. Elle le montre, puis te montre.', ['passeur']], ['nahe', { o: 'soupe' }, 'moi', 'Elle soulève le couvercle de la marmite et se penche au-dessus.', ['soupe']]],
  };
  function* plus(E, id) { if (E.vrai) for (const [q, f, p, n, m] of PLUS[id]) yield dit(q, f, p, n, m); }

  /* ================================================================== 1. LE FEU DU SOIR */
  function* foyer(E) {
    yield decor('foyer'); yield { k: 'titre', t: 'Chez Orda', s: 'Premier soir, au grand four' };
    yield nar('Le vieux Pell traduisait pour les deux rives. Il est mort hier, au bord de la route, d’une fluxion. Tu portais son sac.');
    yield nar('Au pont, un garde a reconnu le sac et t’a fait monter jusqu’ici. Depuis, tout le monde t’appelle par le même mot. Tu crois qu’il veut dire « Pell ».');
    yield pers('orda', .5, 1.12); yield nar('On t’amène à la femme qui commande ici. Elle finit d’enfourner ses pots, s’essuie les mains et te parle. Tu ne comprends rien.');
    yield dit('orda', { s: 'moi' }, 'moi', 'Elle se tape la poitrine du plat de la main, deux fois.', ['moi']);
    yield note('Pb', 'A', 'Touche le signe pour noter ce qu’il veut dire, d’après toi.');
    yield dit('orda', { s: 'toi' }, 'toi', 'Elle tend le doigt vers toi.', ['toi']);
    yield note('Po', 'A', 'Et celui-ci ?');
    yield obj('eau', .2, 0); yield dit('orda', F('donner', 'moi', 'eau'), 'offre', 'Elle pousse vers toi un bol d’eau. Il est ébréché de son côté, pas du tien.', ['donner']);
    yield ote('eau'); yield obj('braise', .8, 0); yield dit('orda', F('donner', 'moi', 'braise'), 'offre', 'Elle reprend le bol et avance un pot plein de braises.', ['donner']);
    yield nar('Presque la même phrase. Un seul signe a changé. Tu peux toucher les autres pour les noter.');
    yield ote('braise'); yield obj('grain', .36, -.02); yield dit('orda', F('vouloir', 'toi', 'grain', { q: 1 }), 'offre', 'Elle secoue un sac de grain devant toi, sourcils levés, et attend.', ['vouloir', 'question']);
    const r1 = yield geste('Tu ne sais pas encore parler. Que fais-tu ?');
    if (r1 === 'oui') yield dit('orda', F('donner', 'moi', 'grain'), 'offre', 'Elle pose le sac à tes pieds.', ['donner']);
    else yield dit('orda', F('vouloir', 'toi', 'grain', { neg: 1 }), 'refus', 'Elle reprend le sac. Tant mieux, il en restera.', ['vouloir', 'non']);
    yield ote('grain'); yield obj('pierre', .64, -.02); yield dit('orda', F('vouloir', 'toi', 'pierre', { q: 1 }), 'offre', 'Elle ramasse un caillou par terre et te le propose avec le même sérieux.', ['vouloir', 'question']);
    const r2 = yield geste('Tu veux le caillou ?');
    yield dit('orda', F('vouloir', 'moi', 'pierre', { neg: 1 }), 'refus', r2 === 'oui' ? 'Tu as dit oui. Elle rit si fort qu’elle tousse, puis jette le caillou derrière elle.' : 'Elle rit et jette le caillou derrière elle.', ['vouloir', 'non']);
    yield obj('grain', .36, -.02); yield obj('eau', .2, 0); yield obj('braise', .8, 0);
    let faute = 0;
    for (const [w, g] of [['eau', 'Elle a tout remis devant toi. Elle tend une main vide.'], ['braise', 'Elle tend l’autre main.']]) {
      yield dit('orda', F('donner', 'toi', w, w === 'braise' ? { soft: 1 } : {}), 'offre', g + (w === 'braise' ? ' Plus doucement, cette fois, tête penchée.' : ''), ['donner', 'doux']);
      for (let e = 0; ; e++) {
        const id = yield touche('Que lui donnes-tu ?', ['eau', 'braise', 'grain', 'pierre']);
        if (id === w) { yield va(id, .5, .06); yield po('orda', 'joie'); yield nar(e ? 'C’était ça. Elle lève les mains au ciel : enfin.' : 'C’était ça. Elle a dit une phrase entière et tu l’as comprise.'); yield ote(id); if (w === 'eau') yield obj('eau', .2, 0); break; }
        faute++; yield dit('orda', F('vouloir', 'moi', id, { neg: 1 }), 'refus', 'Elle secoue la tête et repose l’objet devant toi.', ['vouloir', 'non']);
        if (e > 0) yield nar(`Elle finit par montrer ${w === 'eau' ? 'le bol' : 'le pot de braises'} du menton.`);
      }
    }
    yield obj('braise', .8, 0);
    yield pers('tam', .8, 1); yield va('braise', .62, 0); yield dit('orda', { s: 'enfant' }, 'offre', 'Une fillette en bonnet sort de derrière le four. La femme lui pose la main sur la tête.', ['enfant']);
    yield dit('tam', F(null, 'moi', 'enfant'), 'moi', 'La fillette se redresse et se montre à son tour, vexée qu’on parle à sa place.', ['moi', 'enfant']);
    yield nar(E.vrai ? 'Quand la fillette dit « moi », c’est d’elle qu’elle parle. Les signes sont faits de petits coins enfoncés dans l’argile, et le même dessin revient parfois à l’intérieur de deux mots. Garde un œil là-dessus.' : 'Quand la fillette dit « moi », c’est d’elle qu’elle parle. Et regarde les signes pour les gens : ils ont tous un point au-dessus de la ligne.');
    yield dit('orda', F(null, 'toi', 'passeur'), 'toi', 'La femme montre ton sac, puis le pont en bas, puis toi.', ['toi', 'passeur']);
    yield dit('orda', F('vouloir', 'enfant', 'braise'), 'repos', 'Un vent froid descend des terrasses. La fillette souffle dans ses doigts et lorgne le pot de braises.', ['vouloir', 'enfant']);
    yield po('tam', 'peine');
    let ok = 0;
    for (let e = 0; e < 3 && !ok; e++) {
      const f = yield* parler('orda', e ? 'Elle a toujours froid. Essaie autre chose.' : 'Ta première phrase. Demande quelque chose pour la fillette.', { ex: F('donner', 'toi', 'braise') });
      if (!f) { yield nar('Personne ne bouge. La fillette éternue.'); continue; }
      const pour = f.p === 'vouloir' && !f.neg ? f.s : f.p === 'donner' && !f.neg ? (f.r || (f.s === 'moi' ? 'orda' : 'moi')) : null;
      if (pour && f.o === 'braise') {
        yield po('orda', 'offre'); yield va('braise', pour === 'moi' ? .5 : .78, .02);
        yield nar(pour === 'enfant' ? 'La femme glisse le pot sous les mains de la fillette.' : pour === 'moi' ? 'La femme te tend le pot. Tu le passes à la fillette.' : 'Tu prends le pot et tu le poses devant la fillette.'); ok = 1;
      } else if (pour && f.o) { yield po('orda', 'offre'); yield nar(`La femme fronce le nez, puis ${pour === 'enfant' ? 'pose devant la fillette' : 'te tend'} ${L.SENS[f.o].par || L.SENS[f.o].def}. C’est bien ce que tu as demandé. La fillette a toujours froid.`); }
      else if (f.neg) { yield po('orda', 'refus'); yield nar('La femme éloigne le pot. C’est bien ce que tu as demandé.'); }
      else { yield po('orda', 'repos'); yield nar(`La femme hoche la tête : « ${L.francais(L.gen(f, 'A'), 'A', g => E.hyp.A[g] || null)} » Oui. Et donc ?`); }
    }
    if (!ok) { yield po('orda', 'offre'); yield va('braise', .78, .02); yield nar('La femme lève les yeux au ciel et donne elle-même le pot à la fillette.'); }
    yield po('tam', 'joie'); E.faits.foyer = ok; E.faits.ami_tam = 1; M.adj(E, ok ? 5 : 2, 0, ok ? -2 : 0);
    yield dit('tam', F(null, 'toi', 'ami'), 'joie', 'La fillette coince le pot sous sa cape et te donne un coup de coude, comme à un copain.', ['toi', 'ami']);
    yield nar('Elles s’appellent Orda et Tam. Elles te prennent pour le nouveau passeur, et tu n’as pas les mots pour les détromper. On te donne une couverture.');
  }

  /* ================================================================== 2. LE PONT-MARCHE */
  function* marche(E) {
    yield decor('marche'); yield { k: 'titre', t: 'Le marché du pont', s: 'Le lendemain matin' };
    yield pers('brum', .24, 1.05); yield pers('dovan', .77, 1.05);
    yield nar('À gauche, les potiers d’en haut, les gens du four. À droite, les gens du marais, qui vivent en aval. Le pont est coupé en deux par une rainure et chacun reste de son côté, même pour se rendre la monnaie.');
    yield dit('brum', F(null, 'moi', 'feux'), 'moi', 'Le potier se tape la poitrine, puis montre toutes les cheminées de sa rive.', ['moi', 'feux']);
    yield dit('dovan', F(null, 'moi', 'eaux'), 'moi', 'Le batelier se montre du pouce, puis montre les cabanes sur pilotis derrière lui.', ['moi', 'eaux']);
    yield nar(E.vrai ? 'Lui dessine des oiseaux, des mains et des barques sur une feuille de roseau. Rien ne ressemble aux coins de l’argile d’en face, et même l’ordre des mots est différent. Souvent, le dernier dessin d’un mot montre de quoi on parle.' : 'Lui trace des boucles avec une pointe, sur une feuille, et rien ne ressemble à l’écriture d’en face. Même l’ordre des mots est différent. Il va falloir tout réapprendre.');
    yield dit('dovan', F('donner', 'feux', 'braise', { r: 'eaux', t: -1 }), 'toi', 'Il montre le potier, un pot de braises, puis les siens. Et il fait un grand geste par-dessus son épaule : c’était il y a longtemps.', ['donner', 'feux', 'eaux', 'braise', 'vers', 'hier']);
    yield dit('brum', F('donner', 'eaux', 'eau', { r: 'feux', t: -1 }), 'toi', 'Le potier fait pareil : le marais, une cruche, les siens, et la main par-dessus l’épaule.', ['donner', 'feux', 'eaux', 'eau', 'vers', 'hier']);
    yield dit('brum', F('donner', 'eaux', 'eau', { neg: 1 }), 'refus', 'Puis il retourne la cruche. Une goutte tombe.', ['donner', 'eaux', 'eau', 'non']);
    yield obj('pierre', .3, .02); yield dit('brum', { o: 'pierre', n: 2 }, 'repos', 'Le potier aligne ses pierres et les compte : une, deux.', ['deux']); yield ote('pierre'); yield obj('grain', .7, .02); yield dit('dovan', { o: 'grain', n: 3 }, 'repos', 'Le batelier compte ses sacs : un, deux, trois.', ['trois']); yield ote('grain'); yield obj('eau', .62, .02); yield dit('dovan', F('donner', 'moi', 'eau'), 'offre', 'Il se penche, remplit un bol dans la rivière et te le tend. C’est la maison qui offre.', ['donner', 'moi', 'eau']); yield ote('eau');
    yield* plus(E, 'marche');
    yield nar('Cette nuit, tu dors dehors. Il te faut des braises. Dans le sac de Pell : trois mesures de grain, une pierre, des miettes.');
    const inv = { grain: 3, pierre: 1, braise: 0, eau: 0, barque: 0 }, inventaire = () => ({ k: 'sac', inv: { ...inv } }); yield inventaire();
    const prix = { brum: { braise: ['pierre', 2] }, dovan: { pierre: ['grain', 3], eau: ['grain', 1], barque: ['braise', 3] } }, val = { brum: { pierre: 2, grain: .9, barque: 3 }, dovan: { grain: 1, braise: 3, pierre: 1 } }, vaut = { brum: { braise: 3.6 }, dovan: { pierre: 2, eau: 1, barque: 8 } };
    const offre = (q, w) => ({ a: F('donner', 'toi', prix[q][w][0], { n: prix[q][w][1] }), b: F('donner', 'moi', w) });
    const an = q => [q === 'brum' ? 'Il compte sur ses doigts, puis croise les deux mains : ça contre ça.' : 'Il lève des doigts, montre ton sac, puis son étal, et croise les mains.', ['donner', 'deux', 'trois', 'echange', 'pierre', 'grain', 'braise', 'moi', 'toi']];
    yield dit('brum', offre('brum', 'braise'), 'offre', 'Tu montres le pot de braises. Le potier montre un caillou, lève deux doigts, puis croise les deux mains : ça contre ça.', ['donner', 'deux', 'echange', 'pierre', 'braise', 'moi', 'toi']);
    yield dit('dovan', offre('dovan', 'pierre'), 'offre', 'Le batelier n’a rien perdu de la scène. Il montre un tas de pierres, lève trois doigts et regarde ton grain.', ['donner', 'trois', 'echange', 'pierre', 'grain', 'moi', 'toi']);
    let tours = 0;
    while (!inv.braise && tours++ < 9) {
      const q = yield touche(tours > 1 ? 'À qui parles-tu ?' : 'Touche l’un des deux pour lui parler.', ['brum', 'dovan']);
      const f = yield* parler(q, q === 'brum' ? 'Propose quelque chose au potier.' : 'Propose quelque chose au batelier.', { ex: q === 'brum' ? { a: F('donner', 'moi', 'pierre', { n: 2 }), b: F('donner', 'toi', 'braise') } : { a: F('donner', 'moi', 'grain', { n: 2 }), b: F('donner', 'toi', 'pierre') } });
      if (!f) { yield nar(`${N[q]} attend un peu, puis va servir quelqu’un d’autre.`); continue; }
      const P = M.plat(f), don = P.find(x => x.p === 'donner' && !x.neg && x.s === 'moi'), veut = P.find(x => (x.p === 'donner' && x.s !== 'moi' || x.p === 'vouloir' && x.s === 'moi') && !x.neg);
      if (don && veut && don.o && veut.o) {
        const dn = don.n || 1, vn = veut.n || 1;
        if ((inv[don.o] || 0) < dn) { yield po(q, 'refus'); yield nar(`${N[q]} regarde dans ton sac. ${L.SENS[don.o].u ? dn + ' ' + L.SENS[don.o].u : L.SENS[don.o].fr} ? Tu ne les as pas.`); continue; }
        const mien = (val[q][don.o] || 0) * dn, sien = (vaut[q][veut.o] || 99) * vn;
        if (sien < 99 && mien >= sien) { inv[don.o] -= dn; inv[veut.o] += vn; yield inventaire(); yield { k: 'son', s: 'troc' }; yield po(q, 'joie'); yield nar(mien > sien + .5 ? 'Marché conclu. Vu son sourire, tu as payé trop cher.' : q === 'dovan' && don.o === 'grain' && dn === 2 ? 'Il souffle, recompte, et tope. Tu viens de faire baisser un prix.' : 'Marché conclu.'); M.adj(E, q === 'brum' ? 2 : 0, q === 'dovan' ? 2 : 0, -.5); }
        else if (sien >= 99) { yield po(q, 'refus'); yield nar('Il ouvre les mains : il n’en a pas.'); }
        else { yield dit(q, F('vouloir', 'moi', don.o, { neg: 1 }), 'refus', 'Il secoue la tête et repousse ton offre du doigt.', ['non', 'vouloir', don.o, 'moi']); }
      } else if (don && don.o) {
        const n = don.n || 1;
        if ((inv[don.o] || 0) < n) { yield nar('Tu fouilles ton sac. Tu n’en as pas.'); continue; }
        inv[don.o] -= n; yield inventaire();
        if (q === 'dovan') { yield dit('dovan', { o: 'cadeau' }, 'joie', 'Tu donnes sans rien demander. Il range l’objet dans sa ceinture, à côté de son couteau, et te tape sur l’épaule.', ['cadeau']); M.adj(E, 0, 4, -1); if (!inv.pierre || inv.pierre < 2) { inv.pierre++; yield inventaire(); yield nar('Un peu plus tard, tu trouves une pierre dans ton sac. Le batelier regarde ailleurs en sifflant.'); } }
        else { yield dit('brum', F(null, 'moi', 'dette'), 'peine', 'Tu donnes sans rien demander. Il jure entre ses dents et se noue un fil au poignet.', ['dette', 'moi']); if (don.o === 'pierre' || n > 1) { inv.braise++; yield inventaire(); yield nar('Il te colle un pot de braises dans les bras et arrache le fil. Voilà, vous êtes quittes.'); } }
      } else if (veut && veut.o && prix[q][veut.o]) yield dit(q, offre(q, veut.o), 'offre', an(q)[0], [...an(q)[1], 'eau', 'barque']);
      else if (veut && veut.o) { yield po(q, 'refus'); yield nar('Il ouvre les mains : il n’en a pas.'); }
      else { const v = M.valeur(f, M.PEUPLE[q], 'passeur'); yield po(q, M.pose(v)); yield nar(v > 1 ? `${N[q]} est flatté. Ça ne change pas le prix.` : v < -1 ? `${N[q]} fait la tête.` : `${N[q]} t’écoute, l’air de penser à autre chose, et attend une offre.`); }
      if (tours === 5) yield nar('Le potier veut deux pierres et tu n’en as qu’une. Le batelier en vend.');
    }
    if (!inv.braise) { inv.braise = 1; yield inventaire(); yield po('brum', 'offre'); yield nar('Le marché ferme. Le potier te voit encore là, les mains vides, et te donne un pot de braises pour que tu t’en ailles.'); E.faits.credit = 1; }
    yield obj('bol', .36, .02); yield dit('brum', F(null, 'toi', 'dette'), 'toi', 'Il ajoute un petit bol que tu n’as pas demandé. Avant que tu protestes, il t’a noué un fil au poignet.', ['dette', 'toi']);
    yield ote('bol'); yield dit('brum', F(null, 'toi', 'dette', { neg: 1 }), 'joie', 'Tu lui rends le bol. Il coupe le fil avec les dents. Dommage, disait son sourire.', ['dette', 'toi', 'non']);
    yield obj('cadeau', .62, .02); yield dit('dovan', { o: 'cadeau' }, 'offre', 'Le batelier te lance un paquet avec un nœud rouge. Tu cherches de quoi payer.', ['cadeau']);
    yield dit('dovan', F('vouloir', 'moi', 'grain', { neg: 1 }), 'refus', 'Il repousse ton grain, vexé.', ['vouloir', 'moi', 'grain', 'non']);
    yield nar('C’est le même signe, le premier que tu retrouves des deux côtés. Pour l’un, on t’attache un fil au poignet. L’autre se vexe quand tu veux payer.');
    E.faits.braises = 1; yield { k: 'sac', inv: null };
  }

  /* ================================================================== 3. DEUX ENFANTS */
  function* enfants(E) {
    yield decor('camp', 'jour'); yield { k: 'titre', t: 'Le bateau de Lio', s: 'Deuxième jour, devant ta tente' };
    yield pers('tam', .2, 1.15, 'peine'); yield pers('lio', .8, 1.15, 'colere'); yield obj('barque', .5, .02); yield obj('pierre', .36, .0);
    yield nar('Des cris te réveillent. Tam se dispute avec un garçon du marais. Entre eux, un bateau en bois avec une voile en chemise.');
    yield dit('lio', F('donner', 'moi', 'barque', { r: 'enfant', t: -1 }), 'toi', 'Le garçon se tape la poitrine, montre le bateau, montre Tam, et fait le geste par-dessus l’épaule : c’était hier.', ['donner', 'moi', 'enfant', 'vers', 'hier']);
    yield dit('lio', { s: 'barque', o: 'cadeau' }, 'offre', 'Il repousse le bateau vers elle à deux mains.', ['cadeau']);
    yield dit('tam', F(null, 'moi', 'dette'), 'peine', 'Tam lui montre son poignet. Il y a un fil dessus.', ['dette', 'moi']);
    yield dit('tam', F('donner', 'moi', 'pierre', { r: 'enfant' }), 'offre', 'Elle pousse vers lui un tas de pierres. Ce sont ses plus belles, elle les a lavées.', ['donner', 'moi', 'enfant', 'vers']);
    yield dit('lio', F('vouloir', 'moi', 'pierre', { neg: 1 }), 'colere', 'Il donne un coup de pied dans le tas.', ['vouloir', 'moi', 'non']);
    yield dit('lio', { p: 'colere', s: 'moi' }, 'colere', 'Il tape du pied. Il a les oreilles écarlates.', ['colere', 'moi']);
    yield dit('tam', { p: 'peine', s: 'moi' }, 'peine', 'Tam renifle et regarde ses chaussures.', ['peine', 'moi']);
    yield dit('tam', F('cacher', 'moi', 'pierre'), 'peine', 'Elle récupère la plus belle pierre et la fourre sous sa cape, vite.', ['cacher', 'moi']);
    yield* plus(E, 'enfants');
    yield nar('Il lui a offert un bateau et elle veut le payer. Ils utilisent le même signe et n’y mettent pas la même chose. Tu es la seule personne ici à le savoir.');
    let d = 0, sil = 0; const tete = () => [va('tam', .2 + .045 * Math.max(0, Math.min(4, d)), 0), va('lio', .8 - .045 * Math.max(0, Math.min(4, d)), 0)];
    for (let t = 0; t < 7 && d < 4 && sil < 3; t++) {
      const q = yield touche(t ? 'À qui parles-tu ?' : 'Touche un enfant pour lui parler.', ['tam', 'lio']), au = q === 'tam' ? 'lio' : 'tam';
      const f = yield* parler(q, q === 'tam' ? 'Que dis-tu à Tam ?' : 'Que dis-tu au garçon ?', { ex: q === 'tam' ? F(null, 'toi', 'dette', { neg: 1 }) : F('donner', 'enfant', 'cadeau') });
      if (!f) { sil++; yield nar('Tu te tais. Ils se tournent le dos.'); d -= .3; continue; }
      let v = M.valeur(f, M.PEUPLE[q], 'passeur'), txt = null; const aut = f.s === 'enfant' || f.o === 'enfant';
      if (q === 'tam' && M.parle(f, 'dette')) { if (f.neg) { v = 3; txt = 'Tam regarde son fil, puis le bateau. On ne lui avait jamais dit que ça pouvait ne rien coûter.'; } else { v = -1.5; txt = 'Tam resserre le fil. Tu viens de lui confirmer qu’elle doit payer.'; } }
      if (q === 'lio' && M.parle(f, 'cadeau')) { if (!f.neg) { v = 3; txt = 'Le garçon regarde les pierres dans l’herbe. Un cadeau, ça ? Il en ramasse une et l’essuie sur sa manche.'; } else { v = -2; txt = 'Le garçon ouvre la bouche et la referme.'; } }
      if (f.p === 'colere' && aut) txt = f.neg ? 'Un coup d’œil en coin vers l’autre, pour vérifier.' : 'Un pas en arrière.';
      if (f.p === 'peine' && aut && !f.neg) { v = 1.8; txt = 'Un coup d’œil vers l’autre. Ah bon ?'; }
      if (f.o === 'ami' || f.s === 'ami') v = f.neg ? -2 : 1.6;
      d += v * .75; yield po(q, M.pose(v)); yield* tete();
      yield nar(txt || (v > 1.2 ? `${N[q]} fait un pas vers l’autre, l’air de rien.` : v < -1 ? `${N[q]} recule.` : `${N[q]} hausse les épaules.`));
      if (t === 3 && d < 2) yield nar('Tam pense qu’elle a une dette. Lio pense qu’elle refuse son cadeau.');
    }
    E.faits.enfants = d >= 4 ? 1 : 0; E.faits.ami_lio = 1;
    if (d >= 4) {
      d = 4; yield* tete(); yield po('tam', 'joie'); yield po('lio', 'joie'); M.adj(E, 4, 4, -5);
      yield dit('lio', F(null, 'enfant', 'ami'), 'joie', 'Le garçon met une pierre dans sa poche. Tam prend le bateau. Il lui donne un coup de coude.', ['enfant', 'ami']);
      yield nar('Il s’appelle Lio. Ils vont essayer le bateau dans une flaque. Il coule. Ils recommencent.');
    } else {
      M.adj(E, -1, -1, 3); yield po('tam', 'peine'); yield po('lio', 'peine'); yield nar('Chacun repart de son côté. Le bateau reste dans l’herbe devant ta tente. Tu le mets à l’abri.');
      yield dit('lio', F(null, 'toi', 'ami'), 'offre', 'Le garçon revient sur ses pas et te serre la main, à toi, très officiellement. Il s’appelle Lio.', ['toi', 'ami']);
    }
    yield dit('tam', F('peur', 'moi', 'riviere'), 'peine', 'Lio l’appelle depuis le bord. Une vague arrive sur ses chaussures et Tam saute en arrière.', ['peur', 'moi', 'riviere']);
    yield dit('tam', F('aller', 'moi', 'foyer'), 'toi', 'Tam montre les maisons en haut, où ça sent la soupe, et s’en va.', ['aller', 'moi', 'foyer']);
    yield dit('lio', F('aller', 'moi', 'riviere'), 'toi', 'Lio montre le bord de l’eau et file.', ['aller', 'moi', 'riviere']);
  }

  /* ================================================================== 4. LES LANTERNES */
  function* rite(E) {
    yield decor('rite'); yield { k: 'titre', t: 'Les lanternes', s: 'Le soir, sur le ponton du marais' };
    yield pers('maoue', .3, 1.08); yield pers('ilve', .73, 1.08); yield nar('Lio est revenu te chercher et n’a pas lâché ta manche jusqu’au ponton. Tout le marais est là, assis, pieds nus. On se pousse pour te faire de la place.');
    yield dit('ilve', F('voir', 'toi', 'riviere', { soft: 1 }), 'toi', 'Une femme te fait signe d’approcher, gentiment. Deux doigts vers ses yeux, puis vers le courant.', ['voir', 'toi', 'riviere', 'doux']);
    yield dit('ilve', F('couler', 'eaux', 'riviere'), 'offre', 'Elle prend de l’eau dans ses mains et écarte les doigts. Derrière elle, tout le monde fait pareil. Les manches sont trempées.', ['couler', 'eaux', 'riviere']);
    yield obj('lanterne', .5, .03); yield dit('maoue', F('aller', 'mort', 'riviere'), 'peine', 'Une vieille pose une lanterne sur l’eau. Il y a un visage peint dessus, les yeux fermés. Le courant l’emporte.', ['aller', 'mort', 'riviere']);
    yield dit('ilve', F('voir', 'moi', 'mort'), 'peine', 'La femme garde la sienne sur les genoux. Même genre de visage, yeux fermés. Elle le regarde longtemps.', ['voir', 'moi', 'mort']);
    yield pers('lio', .52, 1); yield dit('lio', F(null, 'toi', 'mort', { neg: 1 }), 'joie', 'Lio te pince pour voir si tu réagis. Tu réagis. Il en conclut quelque chose et se retient de rire.', ['toi', 'mort', 'non']);
    yield nar(E.vrai ? 'Au milieu des oiseaux et des barques, un trait couché avec deux coins au bout. On dirait un signe d’argile. Retiens celui-là.' : 'Trois boucles empilées, comme un tas de cailloux. Retiens ce signe-là.'); yield ote('lio');
    yield dit('maoue', { p: 'peine', s: 'eaux' }, 'moi', 'Chacun pose la main sur l’épaule de son voisin, tête basse. Quelqu’un pose la sienne sur la tienne.', ['peine', 'eaux']);
    yield dit('maoue', F('dire', 'toi', 'parole', { neg: 1 }), 'refus', 'Tu ouvres la bouche. La vieille te la ferme avec un doigt qui sent le poisson.', ['dire', 'toi', 'parole', 'non']);
    yield dit('maoue', F('dire', 'moi', 'parole'), 'joie', 'Puis c’est elle qui parle, toute seule, et assez fort pour qu’on l’entende du pont.', ['dire', 'moi', 'parole']);
    yield* plus(E, 'rite');
    yield nar('Elle s’appelle Maoué et c’est elle qui dirige. On te donne un bol, une pierre et une lanterne. Fais ce qu’elle demande.');
    const r = yield { k: 'jeu', type: 'rite', l: 'B', tours: [
      { f: [F('donner', 'toi', 'braise', { r: 'riviere' })], ok: ['braise'] },
      { f: [F('voir', 'toi', 'riviere'), F('dire', 'toi', 'parole', { neg: 1 })], ok: ['voir', 'taire'] },
      { f: [F('donner', 'toi', 'pierre', { r: 'riviere', neg: 1 }), F('donner', 'toi', 'eau', { r: 'riviere' }), F('dire', 'toi', 'parole')], ok: ['eau', 'dire'] }] };
    E.faits.rite = r.fautes; M.adj(E, 0, r.fautes === 0 ? 7 : r.fautes < 3 ? 4 : 1, r.fautes < 3 ? -2 : 1);
    yield nar(r.fautes === 0 ? 'Pas une erreur. Ton voisin te donne une tape dans le dos et un morceau d’anguille.' : r.fautes < 3 ? 'Deux ou trois ratés. On a ri, mais tout bas.' : 'Tu as fait à peu près tout de travers. Personne ne dit rien. Lio regarde le ciel.');
    yield obj('lanterne', .5, .03); yield nar('Il reste une lanterne sans visage. Maoué montre ton sac.');
    yield dit('maoue', F(null, 'passeur', 'mort', { q: 1 }), 'peine', 'Elle touche le sac de Pell, puis ferme les yeux et penche la tête.', ['passeur', 'mort', 'question']);
    const f = yield* parler('maoue', 'Dis une phrase pour Pell.', { ex: F('aller', 'passeur', 'riviere') });
    if (f) { const v = (M.parle(f, 'passeur') ? 1.2 : 0) + (M.parle(f, 'peine') ? 1.5 : 0) + (M.parle(f, 'mort') || M.parle(f, 'riviere') ? 1 : 0) + M.valeur(f, 'B', 'passeur') * .3; M.adj(E, 0, Math.max(-1, v), 0); E.faits.adieu = v > .9 ? 1 : 0; yield va('lanterne', .5, .2); yield nar(v > .9 ? 'La lanterne se coince contre un pilotis. Lio la décoince avec le pied. Elle s’en va avec les autres.' : 'Personne n’est sûr d’avoir compris. La lanterne part quand même avec les autres.'); }
    else { yield va('lanterne', .5, .2); yield nar('Rien ne te vient. Maoué attend un peu, puis pousse la lanterne à ta place.'); M.adj(E, 0, 1, 0); }
    yield dit('maoue', F('peine', 'eaux', 'toi'), 'moi', 'De nouveau une main sur ton épaule. Puis une autre. Ilvé, la femme de tout à l’heure, te donne sa couverture.', ['peine', 'eaux', 'toi']);
  }

  /* ================================================================== 5. LE CONSEIL */
  function* conseil(E) {
    const reac = (r, a, au) => r.v >= 1.8 ? `${N[a]} se rassoit au fond de sa chaise. ${N[au]} l’a remarqué.` : r.v > .4 ? `${N[a]} hoche la tête.` : r.v > -.5 ? `${N[a]} attend la suite.` : r.v > -2 ? `${N[a]} croise les bras.` : `${N[a]} tape sur la table. Un bol se renverse.`;
    yield decor('conseil'); yield { k: 'titre', t: 'La table', s: 'Conseil des deux rives' };
    yield pers('kesh', .13, 1); yield pers('dovan', .88, 1); yield pers('orda', .34, 1.08); yield pers('ilve', .67, 1.08);
    yield nar('Troisième jour. La halle du pont, une table bancale, quatre personnes qui ne se comprennent pas. On t’a gardé le tabouret du bout.');
    yield nar('Tu répètes à chacun ce que l’autre a dit. Rien ne t’oblige à le répéter exactement. S’ils s’en rendent compte plus tard, ce sera ton problème.');
    yield dit('orda', { p: 'confiance', s: 'moi', o: 'passeur' }, 'moi', 'Orda s’assoit la première, tire ton tabouret à côté du sien et te tapote l’épaule.', ['confiance', 'moi', 'passeur']);
    yield dit('kesh', { o: 'digue' }, 'toi', 'Le plus jeune, Kesh, verse de l’eau sur la table et la bloque avec une rangée de cailloux.', ['digue']);
    yield dit('kesh', F('proteger', 'feux', 'riviere'), 'moi', 'Il entoure la flaque de ses deux bras. Il en est très fier.', ['proteger', 'feux', 'riviere']);
    yield dit('kesh', F('couler', 'feux', 'riviere', { neg: 1 }), 'refus', 'Il retire un caillou. L’eau file. Il le remet aussitôt.', ['couler', 'feux', 'riviere', 'non']);
    yield dit('dovan', F('retenir', 'feux', 'riviere'), 'colere', 'Dovan serre le poing, puis passe le doigt de l’autre côté des cailloux. C’est sec.', ['retenir', 'feux', 'riviere']);
    yield dit('ilve', { p: 'peur', s: 'eaux', o: 'digue' }, 'peine', 'Ilvé recule sa chaise. Elle regarde les cailloux comme on regarde un chien qui a déjà mordu.', ['peur', 'eaux', 'digue']);
    yield* plus(E, 'conseil');
    /* 1 */
    const a1 = F(null, 'moi', 'ancien'); yield dit('orda', a1, 'moi', 'Orda touche sa haute coiffe. Kesh, à côté, se tient tout de suite plus droit.', ['moi', 'ancien']);
    let f = yield* parler('ilve', 'Orda se présente. Dis-le à Ilvé.', { src: a1, ex: F('dire', 'moi', 'parole') });
    if (f && f.o === 'mort' && !f.neg) { M.dire(E, { f, l: 'B', pour: 'A', src: a1, k: .6 }); E.tension = M.borne(E.tension + 3); E.faits.vuMort = 1; yield po('ilve', 'peine'); yield dit('ilve', F(null, 'toi', 'mort', { q: 1 }), 'refus', 'Ilvé fronce les sourcils, se penche par-dessus la table et regarde si Orda respire.', ['toi', 'mort', 'question']); yield nar('Dovan tousse pour ne pas rire. Orda ne voit pas ce qu’il y a de drôle. Ce signe veut dire autre chose chez les gens du marais.'); }
    else if (f) { const r = M.dire(E, { f, l: 'B', pour: 'A' }); yield po('ilve', r.pose); yield nar(M.parle(f, 'parole') || M.parle(f, 'feux') ? 'Ilvé a compris : c’est elle qui décide. Elle la salue.' : reac(r, 'ilve', 'orda')); }
    else { M.adj(E, -1, -1, 2); yield nar('Orda attend que tu la présentes. Ilvé aussi. Quelqu’un se racle la gorge.'); }
    /* 2 */
    const a2 = F('retenir', 'feux', 'riviere'); yield dit('ilve', a2, 'peine', 'Ilvé serre le poing au-dessus du bol, puis montre Orda et Kesh.', ['retenir', 'feux', 'riviere']);
    f = yield* parler('orda', 'Dis à Orda ce qu’Ilvé reproche aux gens du four.', { src: a2, ex: F('peur', 'eaux', 'digue') });
    if (f && f.p === 'proteger' && !f.neg) { M.adj(E, 2, -3, 3); E.faits.vuProteger = 1; yield dit('orda', F('proteger', 'moi', 'riviere'), 'joie', 'Orda sourit, flattée, et entoure la flaque de ses bras.', ['proteger', 'moi', 'riviere']); yield po('ilve', 'colere'); yield nar('Ilvé la voit sourire et devient toute rouge. Son reproche est arrivé en compliment. Le même signe, encore, avec deux sens.'); }
    else if (f) { const r = M.dire(E, { f, l: 'A', pour: 'B', src: a2 }); yield po('orda', r.pose); const juste = M.parle(f, 'peur') || f.p === 'couler' && f.neg || f.p === 'vouloir' && (f.o === 'riviere' || f.o === 'eau'); if (juste) { M.adj(E, 1, 3, -3); E.faits.juste = 1; } yield nar(juste ? 'Orda regarde les cailloux, puis Ilvé. Apparemment, personne ne lui avait raconté ça.' : reac(r, 'orda', 'ilve')); }
    else { M.adj(E, 0, -2, 3); yield nar('Ilvé attend. Tu ne traduis pas. Elle a très bien vu que tu ne traduisais pas.'); }
    /* 3 */
    const a3 = F('cacher', 'eaux', 'ancien', { t: -1 }); yield dit('kesh', a3, 'colere', 'Kesh pose une coiffe sur la table. Il montre Ilvé et Dovan, puis jette un tissu dessus. Et la main par-dessus l’épaule.', ['cacher', 'eaux', 'ancien', 'hier']);
    yield nar('La coiffe est celle de son père. On l’a repêché à l’automne, trois méandres plus bas.');
    f = yield* parler('ilve', 'Kesh les accuse. Que dis-tu à Ilvé ?', { src: a3, ex: F('peine', 'moi', null) });
    if (f) { const r = M.dire(E, { f, l: 'B', pour: 'A', src: a3 }); yield po('ilve', r.pose); yield po('dovan', r.v < -.5 ? 'colere' : 'peine'); yield nar(f.p === 'peine' && !f.neg ? 'Ilvé regarde la coiffe et la remet d’aplomb, comme on fait chez quelqu’un. Kesh la laisse faire.' : f.p === 'cacher' && !f.neg ? 'Dovan se lève à moitié. Ilvé le rassoit par la ceinture.' : reac(r, 'ilve', 'kesh')); if (f.p === 'peine') E.faits.coiffe = 1; }
    else { M.adj(E, -3, 0, 2); yield nar('Kesh te montre du menton : allez, traduis. Tu ne traduis pas.'); }
    /* 4 */
    const a4 = { a: F('proteger', 'feux', 'riviere', { t: 1 }), b: F('donner', 'feux', 'eau', { r: 'eaux', t: 1 }) }; yield dit('orda', a4, 'offre', 'Orda entoure les cailloux de ses bras, puis pousse un bol, un seul, vers Ilvé. Elle montre par la fenêtre où le soleil se lèvera.', ['proteger', 'feux', 'riviere', 'donner', 'eau', 'eaux', 'vers', 'echange', 'demain']);
    f = yield* parler('ilve', 'Orda fait une offre. Que dis-tu à Ilvé ?', { src: a4, ex: F('donner', 'moi', 'eau', { r: 'toi', t: 1 }) });
    if (f) { const r = M.dire(E, { f, l: 'B', pour: 'A', src: a4 }); yield po('ilve', r.pose); if (f.a ? 0 : f.p === 'couler' || f.p === 'retenir' && f.neg) { E.faits.promesse = 1; yield nar('Ilvé se lève et te prend les deux mains. Orda sourit aussi, sans savoir pourquoi. Tu viens de promettre en son nom d’ouvrir le barrage.'); } else yield nar(reac(r, 'ilve', 'orda')); }
    else { M.adj(E, -1, -2, 2); yield nar('Le bol reste au milieu de la table. Une mouche se noie dedans.'); }
    /* 5 */
    const a5 = { p: 'confiance', s: 'eaux', o: 'feux', neg: E.B > 46 ? 0 : 1 }; yield dit('ilve', a5, a5.neg ? 'refus' : 'offre', a5.neg ? 'Orda tend la main. Ilvé met la sienne dans sa poche.' : 'Ilvé hésite, puis pose la main sur la table, paume en l’air, du côté d’Orda.', ['confiance', 'eaux', 'feux', 'non']);
    f = yield* parler('orda', 'Dernière phrase. Que dis-tu à Orda ?', { src: a5, ex: F('confiance', 'eaux', 'passeur') });
    if (f) { const r = M.dire(E, { f, l: 'A', pour: 'B', src: a5 }); yield po('orda', r.pose); yield nar(reac(r, 'orda', 'ilve')); } else yield nar('Tout le monde se lève. Kesh ramasse ses cailloux un par un.');
    yield dit('orda', { p: 'confiance', s: 'moi', o: 'passeur' }, 'moi', 'En sortant, Orda te retient par l’épaule et te regarde bien en face. Tu as l’impression qu’elle vient de te confier quelque chose.', ['confiance', 'moi', 'passeur']);
  }

  /* ================================================================== 6. LA LETTRE */
  function* lettre(E) {
    yield decor('camp', 'nuit'); yield { k: 'titre', t: 'Une lettre mouillée', s: 'La nuit, sous la tente' };
    yield obj('parole', .5, .02, 1.5); yield nar('Au fond du sac de Pell, sous les chaussettes, une feuille gravée, tachée par l’eau. L’écriture est ronde : elle vient du marais. Elle était pour les gens du four et date de l’automne.'.replace(...(E.vrai ? ['gravée, tachée par l’eau. L’écriture est ronde :', 'de roseau, tachée par l’eau. Des oiseaux, des mains, des vagues :'] : ['', ''])));
    const lignes = [F('aller', 'mort', 'riviere'), F('retenir', 'feux', 'riviere', { neg: 1, soft: 1 }), { p: 'peine', s: 'eaux' }];
    const r = yield { k: 'jeu', type: 'lettre', l: 'B', lignes, trous: [{ i: 0, j: 2, part: 'f', choix: ['P', 'C', 'L', 'A'], reel: ['Cc', 'Le', 'Lp', 'Ce'] }, { i: 1, j: 1, part: 'r', choix: ['m', 'p', 'f', 'o'], reel: ['Pf', 'Pe', 'Pg', 'Pb'] }, { i: 2, j: 0, part: 'f', choix: ['C', 'P', 'K', 'L'], reel: ['Kf', 'Kn', 'Ko', 'Ke'] }] };
    yield nar('La lettre est complète. Pell l’a donc eue en main. Tu te demandes s’il l’a livrée.');
    const q = yield { k: 'jeu', type: 'regard', l: 'B', ligne: lignes[0] };
    E.faits.compris = q.ok ? 1 : 0;
    yield nar(q.ok ? 'C’est celui-là. Les gens du marais le peignent sur les lanternes. Pour les gens du four, c’est une personne avec une haute coiffe.' : 'Tu compares encore. C’est celui-là, ' + (E.vrai ? 'le trait couché' : 'le tas de cailloux') + '. Les gens du marais le peignent sur les lanternes. Pour les gens du four, c’est une personne avec une haute coiffe.');
    yield nar('Le marais demandait qu’on laisse passer ses lanternes, une nuit, par une vanne ouverte. Au four, ils ont lu : l’ancien ira à la rivière. Trois jours après, le père de Kesh était dedans.');
    const c = yield { k: 'choix', t: 'Que fais-tu de la lettre ?', o: [['orda', 'La montrer à Orda'], ['garder', 'La garder sous ta chemise'], ['bruler', 'La brûler']] };
    E.faits.lettre = c;
    if (c === 'orda') {
      yield decor('foyer', 'nuit'); yield pers('orda', .5, 1.12, 'refus'); yield obj('parole', .3, .02); yield nar('Orda reconnaît la feuille avant que tu l’aies dépliée. Elle va fermer la porte.');
      yield dit('orda', F('aller', 'ancien', 'riviere'), 'colere', 'Elle suit la première ligne du doigt et la lit à voix haute. Au dernier signe, elle tape sur la feuille.', ['aller', 'ancien', 'riviere']);
      let ok = 0; for (let e = 0; e < 2 && !ok; e++) {
        const f = yield* parler('orda', e ? 'Elle n’a pas suivi. Essaie autrement.' : 'Dans la langue du four, tu n’as aucun signe pour « mort ». Débrouille-toi avec les autres.', { ex: F('cacher', 'eaux', 'ancien', { neg: 1 }) });
        if (!f) continue; const v = M.valeur(f, 'A', 'passeur');
        ok = (f.neg && (M.parle(f, 'ancien') || f.p === 'colere' || f.p === 'cacher')) || (M.parle(f, 'eaux') && ['peine', 'peur', 'espoir'].includes(f.p) && !f.neg) || f.p === 'pardon' ? 1 : 0;
        yield po('orda', ok ? 'peine' : M.pose(v)); yield nar(ok ? 'Orda relit la ligne. Puis elle va chercher la clef du coffre, ne l’ouvre pas, et s’assoit dessus.' : 'Orda secoue la tête. Elle ne voit pas le rapport.');
      }
      E.faits.verite = ok; M.adj(E, ok ? 8 : -2, 0, ok ? -10 : 2);
      if (ok) yield dit('orda', { p: 'peine', s: 'moi' }, 'peine', 'Elle se détourne vers le four, au cas où quelqu’un entrerait. Ses épaules bougent.', ['peine', 'moi']);
      else yield nar('Elle te rend la feuille et rouvre la porte. Il est tard.');
    } else if (c === 'bruler') { yield obj('torche', .5, .05); yield ote('parole'); yield nar('La feuille était sèche, elle prend d’un coup. Tu disperses les cendres avec le pied.'); M.adj(E, 0, 0, 0); }
    else yield nar('Tu la glisses sous ta chemise. Elle gratte.');
  }

  /* ================================================================== 7. LE CHANT */
  function* chant(E) {
    yield decor('chant'); yield { k: 'titre', t: 'La grande harpe', s: 'Quatrième jour, beaucoup trop tôt' };
    yield pers('maoue', .28, 1.08); yield pers('lio', .74, 1.1); yield nar('Maoué est venue taper sur ta gamelle avant l’aube. Les gens du marais ont une harpe haute comme une maison, et elle veut que tu en joues.');
    yield dit('maoue', F('couler', null, 'riviere'), 'joie', 'Elle chante un vers en laissant couler de l’eau entre ses doigts, tournée vers le courant.', ['couler', 'riviere']);
    yield dit('lio', F('bruler', null, 'foyer'), 'joie', 'Lio lui répond. Il mime une flamme, souffle dessus et montre les fenêtres d’en face.', ['bruler', 'foyer']);
    yield dit('maoue', F('voir', 'enfant', 'grain'), 'joie', 'Elle écarquille les yeux, montre Lio, puis un grain dans sa paume.', ['voir', 'enfant', 'grain']);
    yield dit('lio', F('cacher', 'mort', 'pierre'), 'joie', 'Lio ferme les yeux et penche la tête comme sur les lanternes, puis se glisse un caillou dans la manche.', ['cacher', 'mort', 'pierre']);
    yield* plus(E, 'chant');
    yield nar(E.vrai ? 'Écoute bien : il répond chaque fois par le contraire. Pour couler il répond brûler, pour voir il répond cacher, pour un enfant il répond un mort. Et la pierre, pour lui, c’est le contraire du grain. À toi.' : 'Écoute bien : il garde la petite boucle de chaque signe et change le grand trait. Pour l’eau il répond feu, pour l’œil il répond nuit, pour la graine il répond pierre. À toi.');
    if (E.vrai) { yield dit('maoue', F('dire', 'eaux', 'parole'), 'joie', 'Elle montre toutes les cabanes et met ses mains en porte-voix.', ['dire', 'eaux', 'parole']); yield dit('lio', F('cacher', 'feux', 'parole'), 'joie', 'Il montre les cheminées de la rive d’en face, puis se met les deux mains sur la bouche.', ['cacher', 'feux', 'parole']); }
    const r = yield { k: 'jeu', type: 'chant', l: 'B', tours: E.vrai ? [{ a: F('voir', 'enfant', 'riviere'), r: F('cacher', 'mort', 'foyer') }, { a: F('voir', 'eaux', 'grain'), r: F('cacher', 'feux', 'pierre') }, { a: { p: 'peine', s: 'eaux' }, r: { p: 'colere', s: 'feux' } }] : [
      { a: F('voir', 'enfant', 'riviere'), r: F('cacher', 'mort', 'foyer') }, { a: F('dire', 'moi', 'parole'), r: F('donner', 'ami', 'cadeau') }, { a: F('peine', 'toi', 'eaux'), r: F('colere', 'inconnu', 'feux') }] };
    E.faits.chant = r.fautes; M.adj(E, 0, r.fautes < 2 ? 8 : r.fautes < 5 ? 5 : 2, -3);
    yield po('maoue', 'joie'); yield nar(r.fautes < 2 ? 'Des gens chantent avec toi depuis les cabanes. Certains sont encore dans leur lit.' : 'Tu as cherché tes notes, mais tu es allé au bout. Lio applaudit. Maoué dit quelque chose qui le fait rire.');
    yield dit('maoue', { p: 'espoir', s: 'moi' }, 'moi', 'Elle te met dans la main une graine déjà germée, et montre le soleil qui sort.', ['espoir', 'moi']);
    yield nar(E.vrai ? 'Au dernier vers, à « peine » il fallait répondre « colère ». Pour Maoué, l’une est l’envers de l’autre. Tu le notes dans un coin du carnet.' : 'Au dernier vers, à « peine » il fallait répondre « colère ». La même petite boucle, l’eau d’un côté, le feu de l’autre. Tu le notes dans un coin du carnet.');
  }

  /* ================================================================== 8. LE HAMEAU DE BRUME */
  function* hameau(E) {
    yield decor('hameau'); yield { k: 'titre', t: 'Le hameau du gué', s: 'L’après-midi, deux heures de marche en amont' };
    yield pers('nahe', .5, 1.12); yield nar('Au-dessus du barrage, il y a un hameau dont personne ne t’avait parlé, ni au four ni au marais. Murs en brique, toits en roseau. L’eau sort chaude du sol.');
    yield dit('nahe', F(null, 'moi', 'milieu'), 'moi', 'Une femme montre sa manche rouge, sa manche verte, puis les gens derrière elle. Ils sont tous habillés moitié-moitié.', ['moi', 'milieu']);
    yield nar(E.vrai ? 'Des coins et des oiseaux dans la même phrase. Le mot du milieu commence par l’eau du four, continue avec le feu du marais et finit par des gens assis. Ici, on mélange.' : 'La ligne et l’accent viennent du four, le dessin en dessous vient du marais. Et il y en a deux dans un seul signe : l’eau et le feu. Ici, on mélange.');
    yield obj('soupe', .22, .02); yield dit('nahe', F('donner', 'moi', 'soupe'), 'offre', 'Elle te tend un bol de quelque chose de très chaud avec des herbes dedans.', ['donner', 'moi', 'soupe']);
    yield dit('nahe', F('donner', 'milieu', 'soupe'), 'joie', 'Derrière elle, on remplit d’autres bols et on les fait passer. Tu n’as pas le droit de refuser le deuxième.', ['donner', 'milieu', 'soupe']); yield dit('nahe', F('voir', 'toi', 'source'), 'toi', 'Elle montre le bassin qui fume entre les pierres.', ['voir', 'toi', 'source']);
    yield* plus(E, 'hameau');
    yield dit('nahe', F('aller', 'moi', 'source'), 'repos', 'Elle va s’asseoir au bord et y met les pieds.', ['aller', 'moi', 'source']); yield nar('Elle s’appelle Nahé. Quand quelqu’un arrive au hameau, il doit inventer des mots. Les enfants jugent. Ils sont sévères.'); yield ote('soupe');
    const r = yield { k: 'jeu', type: 'forge', l: 'C', tours: [{ img: 'farine', t: 'Ce qu’on obtient en écrasant du grain sous une pierre.', g: 'Cgp' }, { img: 'brume', t: 'Ça monte de l’eau, le soir, et on n’y voit plus rien.', g: 'Cen' }, { img: 'larme', t: 'Nahé se frotte l’œil et te montre son doigt mouillé.', g: 'Ceo' }] };
    E.faits.forge = r.fautes; yield po('nahe', 'joie'); yield nar(r.fautes < 3 ? 'Les enfants les répètent à toute vitesse. Tes trois mots sont acceptés.' : 'Tes premiers essais étaient très drôles, apparemment, et on te les redemande. Les trois derniers sont acceptés.');
    yield dit('nahe', F('cacher', 'passeur', 'parole', { t: -1 }), 'peine', 'Elle montre le sac de Pell, puis se met la main devant la bouche. Et le geste par-dessus l’épaule.', ['cacher', 'passeur', 'parole', 'hier']);
    yield nar('Pell venait ici manger de la soupe. Il racontait ses journées. Pendant vingt ans, il a changé un mot par-ci par-là, des deux côtés, pour éviter les bagarres. À l’automne, il n’a pas osé dire ce que contenait la lettre.');
    yield dit('nahe', F('peine', 'moi', null, { t: -1 }), 'peine', 'La main par-dessus l’épaule, puis elle s’essuie la joue avec le pouce.', ['peine', 'moi', 'hier']);
    yield dit('nahe', F('colere', 'moi', null, { t: -1 }), 'colere', 'Encore la main par-dessus l’épaule, et cette fois le poing.', ['colere', 'moi', 'hier']);
    yield dit('nahe', F('pardon', 'moi', 'passeur'), 'moi', 'Elle ouvre le poing, trempe la main dans la source chaude et la pose à plat sur le sac de Pell.', ['pardon', 'moi', 'passeur']);
    yield dit('nahe', F('pardon', 'milieu', 'passeur'), 'repos', 'Les autres font pareil, chacun son tour. Le sac est trempé.', ['pardon', 'milieu', 'passeur']);
    yield nar(E.vrai ? 'L’eau du four et le feu du marais côte à côte, avec un cœur en dessous. Tu n’as vu ce signe ni sur l’argile ni sur les feuilles.' : 'L’eau et le feu côte à côte, avec la petite coupe des sentiments en dessous. Tu n’as vu ce signe ni au four ni au marais.');
    yield note('Kef', 'C', 'Comment le traduirais-tu ?');
    const f = yield* parler('nahe', 'Réponds à Nahé. Ici, on met les mots dans le même ordre que toi.', { ex: F('confiance', 'moi', 'toi') });
    if (f) { const v = M.valeur(f, 'C', 'passeur'); yield po('nahe', M.pose(v)); yield nar(f.p === 'pardon' && !f.neg ? 'Elle fait non de la tête, en souriant, et montre la vallée. C’est plutôt en bas que ça servirait.' : v > 1 ? 'Elle rit et te ressert de la soupe.' : v < -1 ? 'Elle fait la grimace, puis te ressert quand même.' : 'Elle t’écoute jusqu’au bout, corrige un signe et te ressert de la soupe.'); if (f.p === 'pardon') E.faits.pardonDit = 1; }
    else yield nar('Tu ne trouves rien. Elle te ressert de la soupe.');
    yield dit('nahe', { p: 'espoir', s: 'milieu' }, 'joie', 'Un enfant plante une graine au bord de la source. Les autres s’accroupissent autour et attendent que ça pousse.', ['espoir', 'milieu']);
    E.faits.pardon = 1; E.faits.ami_nahe = 1; M.adj(E, 1, 1, -3);
  }

  /* ================================================================== 9. LE PROCES */
  function* proces(E) {
    yield decor('conseil', 'soir'); yield { k: 'titre', t: 'Kesh accuse', s: 'Conseil des deux rives' };
    yield pers('kesh', .12, 1, 'colere'); yield pers('orda', .33, 1.05); yield pers('ilve', .69, 1.05); yield pers('dovan', .89, 1, 'peine');
    yield nar('Cinquième jour. Kesh a fait venir tout le monde à la halle. D’après lui, c’est Dovan qui a noyé son père.');
    const D = [
      { q: 'kesh', f: F('aller', 'ancien', 'riviere', { t: -1 }), p: 'colere', n: 'Kesh pose la coiffe et fait marcher deux doigts jusqu’au bol d’eau.', m: ['aller', 'ancien', 'riviere', 'hier'] },
      { q: 'kesh', f: F('dire', 'eaux', 'parole', { t: -1, neg: 1 }), p: 'colere', n: 'Il montre Dovan et Ilvé, puis pince ses lèvres entre deux doigts.', m: ['dire', 'eaux', 'parole', 'hier', 'non'] },
      { q: 'dovan', f: F('voir', 'moi', 'inconnu', { t: -1 }), p: 'peine', n: 'Dovan met la main en visière, comme dans le noir, et dessine en l’air quelqu’un sans visage.', m: ['voir', 'moi', 'inconnu', 'hier'] },
      { q: 'dovan', f: F('dire', 'moi', 'parole', { r: 'inconnu', t: -1 }), p: 'toi', n: 'Il met ses mains en porte-voix, tourné vers ce quelqu’un.', m: ['dire', 'moi', 'parole', 'inconnu', 'vers', 'hier'] },
      { q: 'orda', f: F('voir', 'moi', 'trace', { t: -1 }), p: 'toi', n: 'Orda déroule un tissu où elle a relevé des empreintes de pas. Elles s’arrêtent net au bord.', m: ['voir', 'moi', 'trace', 'hier'] }];
    for (const d of D) yield dit(d.q, d.f, d.p, d.n, d.m);
    yield dit('dovan', { o: 'trace' }, 'toi', 'Dovan suit les empreintes du doigt jusqu’à la dernière.', ['trace']);
    yield obj('lampe', .28, .0); yield obj('corde', .5, .0); yield obj('rame', .72, .0);
    const r = yield { k: 'jeu', type: 'proces', dits: D.map(d => ({ q: d.q, l: M.PEUPLE[d.q], f: d.f })), paire: [1, 3], objets: [['lampe', 'La lampe du père de Kesh. Éteinte, pleine d’eau.'], ['corde', 'Une corde de la barque de Dovan. À un bout, des marques de doigts noirs de charbon.'], ['rame', 'Une rame cassée. La cassure est grise, elle date.']], cle: 'corde' };
    yield nar(r.ok ? 'Kesh dit que personne n’a rien dit. Dovan dit qu’il a crié. Et au bout de sa corde, il y a les doigts d’un potier. Dovan l’a lancée, l’autre l’a attrapée.' : 'Tu retournes les trois objets sans être sûr de rien. Tout le monde te regarde.');
    E.faits.enquete = r.ok ? 1 : 0;
    const f = yield* parler('orda', 'Orda va décider. Que lui dis-tu ?', { ex: r.ok ? F('proteger', 'eaux', 'ancien', { t: -1 }) : F('cacher', 'eaux', 'ancien', { neg: 1 }) });
    let s = (r.ok ? 2 : 0) + (E.faits.verite ? 1.5 : 0) + (E.A - 45) / 20;
    if (f) { const v = M.valeur(f, 'A', 'passeur'); M.dire(E, { f, l: 'A', pour: null, k: .8 }); if (M.contient(f, { p: 'cacher', neg: 0 }) && f.s === 'eaux' || M.contient(f, { p: 'bruler' })) s -= 5; else if (f.p === 'proteger' && !f.neg && f.o === 'ancien' || f.p === 'donner' && f.s !== 'moi' && !f.neg || f.p === 'cacher' && f.neg || f.p === 'vouloir' && f.o === 'ancien' || f.p === 'dire' && f.s === 'eaux' && !f.neg) s += 2; else s += v * .5; }
    else { s -= 1; yield nar('Tu ne dis rien. Orda attend un peu, puis décide sans toi.'); }
    if (s >= 1.5) {
      E.faits.dovan = 'libre'; M.adj(E, 1, 8, -10); yield po('orda', 'offre'); yield po('dovan', 'joie'); yield po('kesh', 'peine');
      yield nar('Orda met la corde dans les mains de Kesh et lui montre les marques. Il pose ses doigts dessus. Ils sont plus petits que ceux de son père.');
      yield dit('dovan', F('vouloir', 'moi', 'ancien', { t: -1 }), 'peine', 'Dovan refait le geste. Il tire, il tire, et tombe en arrière avec une corde vide.', ['vouloir', 'moi', 'ancien', 'hier'], { flou: 1, l: 'A' });
      yield nar('Il l’a dit dans la langue du four, avec un accent épouvantable. Quelqu’un a dû la lui apprendre exprès.');
    } else {
      E.faits.dovan = 'banni'; M.adj(E, 2, -12, 10); yield po('orda', 'refus'); yield po('ilve', 'colere'); yield po('dovan', 'peine');
      yield nar('Orda montre la porte à Dovan. Il n’a plus le droit de monter sur le pont. Ilvé te regarde ranger tes affaires.');
    }
  }

  /* ================================================================== 10. LA NUIT DU PONT */
  function* nuit(E) {
    yield decor('nuit'); yield { k: 'titre', t: 'La nuit du pont', s: 'La même nuit' };
    yield pers('tam', .5, 1.2, 'peine'); yield dit('tam', { p: 'peur', s: 'moi' }, 'peine', 'Tam te secoue. Elle a couru en chemise de nuit et elle claque des dents.', ['peur', 'moi']); yield obj('torche', .7, .05); yield dit('tam', { o: 'pont' }, 'toi', 'Elle te montre une torche, fait la tête de son cousin Kesh, et tend le doigt vers les planches, en bas.', ['pont']); yield ote('torche'); yield ote('tam');
    yield nar('Il y a des gardes des deux côtés et tu n’as pas de lampe. Écoute l’accent, trouve de quelle rive ils sont et réponds dans leur langue.');
    const r = yield { k: 'jeu', type: 'nuit', tours: [
      { l: 'A', q: F(null, 'toi', 'passeur', { q: 1 }), o: [['A', F(null, 'moi', 'passeur')], ['B', F(null, 'moi', 'passeur')], ['A', F(null, 'moi', 'inconnu')]], ok: 0 },
      { l: 'B', q: F('aller', 'toi', 'riviere', { q: 1 }), o: [['B', F('aller', 'moi', 'riviere')], ['A', F('aller', 'moi', 'pont')], ['B', F('aller', 'moi', 'pont')]], ok: 2, t: 'Tu vas au pont.' },
      { l: 'B', q: F('colere', 'toi', null, { q: 1 }), o: [['B', F('colere', 'moi', null)], ['B', F('peur', 'moi', null)], ['A', F('peur', 'moi', null)]], ok: 1, t: 'Dis la vérité : tu trembles.' }] };
    E.faits.nuit = r.fautes; if (r.fautes) M.adj(E, -r.fautes, -r.fautes, r.fautes * 2);
    yield nar(r.fautes > 1 ? 'On crie derrière toi. Tu finis en courant.' : 'On te laisse passer. Le dernier garde te souhaite quelque chose, sans doute bonne nuit.');
    yield pers('kesh', .5, 1.15, 'colere'); yield obj('torche', .33, .22);
    yield dit('kesh', F('bruler', 'moi', 'pont', { t: 1 }), 'colere', 'Kesh est seul au milieu du pont, avec une torche. Il montre les cordes, puis l’endroit où le jour va se lever.', ['bruler', 'moi', 'pont', 'demain']);
    let res = 4.5 - (E.faits.dovan === 'libre' ? 1 : 0) - (E.faits.verite ? 1 : 0) - (E.faits.coiffe ? .5 : 0) - (r.fautes ? 0 : .5), dernier = null;
    for (let e = 0; e < 4 && res > 0; e++) {
      const f = yield* parler('kesh', ['Il n’a encore rien allumé. Parle-lui.', 'Il écoute encore.', 'Son bras fatigue.', 'Une dernière phrase.'][e], { ex: F('peine', 'toi', null, { q: 1 }) });
      if (!f) { res += .4; yield nar('La torche crépite. Il renifle.'); continue; }
      let v = M.valeur(f, 'A', 'passeur'), t = null; const cle = JSON.stringify([f.p, f.s, f.o, f.neg]);
      if (f.p === 'pardon' && !f.neg) { v = 3.5; t = 'Il te fait répéter. Il dessine le signe dans sa paume : l’eau, le feu, ' + (E.vrai ? 'le cœur' : 'la coupe') + ' en dessous. Il recommence.'; }
      else if (f.p === 'peine' && !f.neg) { v = f.s === 'toi' || f.s === 'ancien' ? 2.6 : 2; t = f.s === 'toi' ? 'Il répond non, très vite, puis il ne dit plus rien.' : 'Il se tourne enfin vers toi.'; }
      else if (M.parle(f, 'ancien') && (f.neg || ['voir', 'proteger', 'vouloir', 'espoir', 'confiance'].includes(f.p))) { v = 2; t = 'Il était en train de reculer. Il s’arrête.'; }
      else if (f.p === 'bruler' && f.neg) { v = f.soft ? 1.2 : .5; t = f.soft ? 'Il regarde sa torche comme si quelqu’un la lui avait mise dans la main.' : 'On lui donne des ordres toute la journée. Il hausse les épaules.'; }
      else if (M.parle(f, 'enfant') && !f.neg) { v = Math.max(v, 1.5); t = 'Il jette un œil vers les tentes. Tam est cachée derrière une pile du pont. On voit très bien son bonnet.'; }
      if (cle === dernier) { v *= .3; t = 'Tu l’as déjà dit. Il lève les yeux au ciel.'; } dernier = cle;
      res -= v; yield po('kesh', v > 1.4 ? 'peine' : v < -.5 ? 'colere' : 'repos'); yield nar(t || (v > 1 ? 'Il baisse un peu la torche.' : v < -.5 ? 'Il s’approche des cordes.' : 'Il attend la suite.'));
    }
    if (res <= 0) { E.faits.pont = 1; E.faits.kesh = 1; M.adj(E, 6, 6, -12); yield va('torche', .33, -.1); yield ote('torche'); yield dit('kesh', { p: 'peine', s: 'moi' }, 'peine', 'Il lâche la torche par-dessus bord. Elle fait un petit bruit dans l’eau. Il s’assoit sur les planches.', ['peine', 'moi']); yield nar('Vous rentrez dans le noir, avec Tam. C’est lui qui répond aux gardes. Il dit que tu es avec lui.'); }
    else { E.faits.pont = 0; M.adj(E, 0, -10, 16); yield { k: 'fx', t: 'feu' }; yield po('kesh', 'peine'); yield nar('Les cordes prennent feu et la moitié en bois s’affaisse dans l’eau. Kesh recule, regarde ses mains, et se met à appeler à l’aide.'); }
  }

  /* ================================================================== visite d'un mensonge */
  function* visite(E, r, lieu) {
    const q = r.l === 'A' ? 'orda' : 'ilve', l = r.l; r.su = 1; const x = M.plat(r.dit).find(y => y.p) || M.plat(r.dit)[0];
    if (!lieu) yield pers(q, .72, 1.1, 'refus');
    yield nar(`${N[q]} ${lieu ? 'te prend à part' : 'est venue seule, sans lampe'}. Elle a quelque chose à te demander.`);
    yield dit(q, { ...x, q: 0 }, 'toi', 'Elle te montre du doigt, puis répète mot pour mot ce que tu lui avais dit.', [], { flou: 1 });
    yield dit(q, { ...x, q: 0, neg: x.neg ? 0 : 1, soft: 0 }, 'refus', 'Puis elle montre l’autre rive. Elle est allée voir. C’est le contraire.', [], { flou: 1 });
    yield dit(q, F('cacher', 'toi', 'parole', { q: 1, t: -1 }), 'peine', 'Elle attend ta réponse, les mains sur les hanches.', ['cacher', 'toi', 'parole', 'question', 'hier']);
    const f = yield* parler(q, 'Que réponds-tu ?', { ex: F('cacher', 'moi', 'parole', { t: -1 }) });
    const c = l === 'A' ? [1, 0] : [0, 1], a = v => M.adj(E, v * c[0], v * c[1], 0);
    if (f && f.p === 'cacher' && f.s === 'moi' && !f.neg) { a(-4); E.tension = M.borne(E.tension - 2); E.faits.avoue = (E.faits.avoue || 0) + 1; yield po(q, 'peine'); yield nar('Elle s’en doutait. Elle dit un mot que tu ne connais pas, sans doute mérité, et te laisse quand même un fagot en partant.'); }
    else if (f && (f.p === 'pardon' || f.p === 'peine' && f.s === 'moi') && !f.neg) { a(-2); E.faits.avoue = (E.faits.avoue || 0) + 1; yield po(q, 'peine'); yield nar('Ça ne répond pas à la question, et elle le voit bien. Elle s’assoit un moment près de ton feu avant de repartir.'); }
    else if (f && (f.p === 'proteger' || f.p === 'peur' || f.p === 'espoir')) { a(-5); yield po(q, 'repos'); yield nar('Elle réfléchit. Tu avais tes raisons. Elle a l’air de les comprendre et de ne pas les aimer.'); }
    else if (f && f.p === 'cacher' && f.neg) { if (E[l] > 60) { a(-3); yield nar('Elle hoche la tête, soulagée. Elle te croit. Tu gardes les yeux sur le feu.'); } else { a(-12); E.tension = M.borne(E.tension + 5); yield po(q, 'colere'); yield nar('Elle avait la preuve dans sa poche. Elle te la montre et s’en va.'); } }
    else { a(-9); E.tension = M.borne(E.tension + 3); yield po(q, 'colere'); yield nar(f ? 'Ce n’était pas la question. Elle te plante là.' : 'Tu te tais. Elle attend encore un peu, puis te plante là.'); }
    if (!lieu) yield ote(q);
  }

  /* ================================================================== le camp, entre les jours */
  const PAGES = { camp1: [['A', 'Pb', 'Po', 'Pg', 'Pc'], ['A', 'Ce', 'Cf', 'Cg', 'Cp'], ['A', 'Am', 'Ko', '!', '?'], ['A', 'Pf', 'Pe', '-', '>']], camp2: [['B', 'Pp', 'Le', 'Ac', 'Ao'], ['A', 'Cm', 'Kf', 'Ke', 'An'], ['B', 'Cm', 'Ab', 'Cb', 'Ae'], ['A', '2', '3', '=', 'Pm']], camp3: [['A', 'Pp', 'Ap', 'Lp', 'Km'], ['B', 'Ap', 'Kn', 'Lp', 'Pf'], ['A', 'Lf', '+', '~', 'Le']], camp4: [['B', 'Af', 'Lf', 'Kg', 'An'], ['C', 'Pef', 'Cef', 'Lef', 'Kef']], camp5: [['B', 'Pn', 'Ke', 'Kf', 'Km'], ['A', 'Co', 'Lc', 'Af', 'Pn']] };
  const VISIT = { camp1: ['tam'], camp2: ['tam', 'lio'], camp3: ['tam', 'lio'], camp4: ['lio', 'nahe', 'tam'], camp5: ['nahe', 'tam', 'lio'] };
  const SOIR = { camp1: 'Première nuit. Il y a de la place pour une personne et demie.', camp2: 'Deuxième nuit. Quelqu’un a laissé des oignons devant la tente.', camp3: 'Troisième nuit. Il pleut un peu à l’intérieur.', camp4: 'Quatrième nuit. Tu as dit bonjour à un chien dans la langue du marais.', camp5: 'Dernière nuit. Demain, tout le monde sera sur le pont.' };
  /* au fond du sac de Pell, de vrais objets anciens : [langue, etape dans anciennes.js, bouton, ce qu'on voit, une fois lu]. Facultatif : rien dans l'histoire n'en depend. */
  const OBJETS = {
    camp1: ['eg', 0, 'l’éclat de pierre', 'Un éclat de calcaire, plat comme la main. Pell a écrit au dos : « pas trouvé ».', 'Tam veut l’éclat pour faire des ricochets. Tu le remets dans le sac.'],
    camp2: ['su', 4, 'la tablette', 'Un bout de tablette calait une chaussette. Il y a des petits coins dedans, comme des pattes d’oiseau.', 'Tam regarde le fil à son poignet, puis la tablette. Lio la lui met dans la main. Elle a l’air de réfléchir.'],
    camp3: ['et', 0, 'le miroir', 'Un miroir de bronze, tout vert. On ne se voit plus dedans, mais il y a des noms au dos.', 'Lio se regarde quand même dedans et se recoiffe.'],
    camp4: ['ru', 0, 'le peigne', 'Un vieux peigne en os, enroulé dans le dessin d’une corne en or. Il y a des lettres gravées sur les deux.', 'Nahé essaie le peigne. Deux dents de moins.'],
    camp5: ['lb', 4, 'la tablette noire', 'Une tablette noircie. Elle était crue, et c’est l’incendie de sa maison qui l’a cuite. Sans le feu, elle serait redevenue de la boue.', 'Nahé fait tourner la tablette noire entre ses mains, puis regarde du côté du pont.'],
  };
  function* camp(E, id) {
    yield decor('camp', 'soir'); yield { k: 'titre', t: 'Le camp', s: SOIR[id] };
    const AU = VISIT[id], X = [.24, .5, .76]; for (let i = 0; i < AU.length; i++) yield pers(AU[i], AU.length === 1 ? .62 : AU.length === 2 ? [.4, .66][i] : X[i], 1);
    if (id !== 'camp1' && id !== 'camp2') { const r = M.mensonge(E, null, 1); if (r) { for (const q of AU) yield ote(q); yield* visite(E, r); for (let i = 0; i < AU.length; i++) yield pers(AU[i], AU.length === 2 ? [.4, .66][i] : X[i], 1); } }
    if (id !== 'camp1') M.adj(E, 0, 0, 5);                              // chaque jour rapproche la guerre
    const objs = { camp1: ['eau', 'grain', 'pierre'], camp2: ['barque', 'braise', 'cadeau'], camp3: ['parole', 'eau', 'pierre'], camp4: ['soupe', 'farine', 'braise'], camp5: ['corde', 'lanterne', 'grain'] }[id].slice(0, 2); let n = 0;
    for (; ;) {
      const a = yield { k: 'camp', id, amis: AU, pages: PAGES[id], n, objet: E.faits['obj' + id] ? null : id === 'camp1' && E.vrai ? ['eg', 3, 'l’éclat de pierre', ...OBJETS.camp1.slice(3)] : OBJETS[id] };
      if (!a || a === 'dort') break; n++;
      if (a.startsWith('parle:')) {
        const q = a.slice(6); let v = 0;
        for (let e = 0; e < 40; e++) {
          const f0 = yield { k: 'compose', a: q, l: M.PEUPLE[q], t: `Demande ce que tu veux à ${N[q]}, ou raconte-lui quelque chose.`, libre: 1, ex: e % 2 ? F('vouloir', 'toi', null, { q: 1 }) : F('peur', 'toi', null, { q: 1 }) };
          if (!f0) break; const r = M.repond(E, q, L.comprend(f0, M.PEUPLE[q])); v += r.v || 0;
          if (r.f) yield dit(q, r.f, r.pose, `${N[q]} ${r.txt}`, [], { flou: 1 }); else { yield po(q, r.pose); yield nar(`${N[q]} ${r.txt}`); }
        }
        const g = Math.max(-2, Math.min(2, v * .3)); if (!E.faits['parle' + id + q]) { E.faits['parle' + id + q] = 1; M.adj(E, M.PEUPLE[q] === 'A' ? g : 0, M.PEUPLE[q] === 'B' ? g : 0, 0); } yield po(q, 'repos');
      } else if (a === 'objet') { E.faits['obj' + id] = 1; E.faits.objets = (E.faits.objets || 0) + 1; yield nar(OBJETS[id][4]); }
      else if (a.startsWith('page:')) { E.faits.pages = (E.faits.pages || 0) + 1; }
    }
  }

  /* ================================================================== 11. LE PONT */
  function* pont(E) {
    yield decor('pont', E.faits.pont === 0 ? 'cendre' : null); yield { k: 'titre', t: 'Le milieu du pont', s: 'Sixième jour, au lever du soleil' };
    yield pers('kesh', .1, .95, E.faits.kesh ? 'peine' : 'colere'); yield pers('orda', .3, 1.05); yield pers('ilve', .7, 1.05); if (E.faits.dovan !== 'banni') yield pers('dovan', .9, .95);
    yield nar(E.tension > 60 ? 'Les gens du four sont venus avec des pioches et ceux du marais avec des rames. Personne n’a l’air de vouloir creuser ou ramer.' : E.tension > 35 ? 'Ils sont tous là, des deux côtés de la rainure. On tousse beaucoup.' : 'Ils sont tous là. Quelqu’un a apporté des galettes. Les enfants sont devant et mangent tout.');
    if (E.faits.pont === 0) yield nar('La moitié en bois a brûlé cette nuit. Il va falloir se parler par-dessus le trou.');
    const su = [];
    for (const l of ['A', 'B']) { const r = E.reg.find(r => !r.su && r.k === 'doux' && r.l === l); if (r && (E[l] < 58 || r.acte)) { su.push(l); yield* visite(E, r, 1); } }
    yield dit('orda', F('vouloir', 'feux', 'eau'), 'offre', 'Orda retourne une cruche. Rien ne tombe. Derrière elle, les terrasses sont jaunes.', ['vouloir', 'feux', 'eau']);
    yield dit('ilve', F('vouloir', 'eaux', 'riviere'), 'offre', 'Ilvé montre la rivière, qui ne lui arriverait pas aux genoux, et une lanterne coincée dans la vase depuis l’automne.', ['vouloir', 'eaux', 'riviere']);
    yield nar('Les deux ont raison d’avoir soif. Propose un accord : deux phrases, avec le signe de l’échange au milieu. Tu le diras à chacune dans sa langue. Personne ne vérifiera que c’est le même.');
    const acc = {};
    for (const [l, q] of [['A', 'orda'], ['B', 'ilve']]) {
      const f = yield* parler(q, l === 'A' ? 'Dis l’accord à Orda.' : 'Dis l’accord à Ilvé.', { ex: { a: F('couler', 'feux', 'riviere', { t: 1 }), b: F('donner', 'eaux', 'eau', { r: 'feux', t: 1 }) } });
      acc[l] = f; if (!f) { yield po(q, 'refus'); yield nar(`${N[q]} attend. Tu n’as rien à lui proposer.`); continue; }
      const v = M.valeur(f, l, 'passeur'); acc['v' + l] = v;
      yield po(q, M.pose(v)); yield nar(v > 1.6 ? `${N[q]} te fait répéter la fin, pour le plaisir.` : v > .2 ? `${N[q]} se fait répéter chaque signe et compte sur ses doigts.` : `${N[q]} secoue la tête avant même que tu aies fini.`);
    }
    yield nar('Elles vont se décider. Tu peux encore dire une phrase, une seule, et tout le monde l’entendra.');
    const c = yield { k: 'choix', t: 'Dans quelle langue ?', o: [['A', 'Celle du four'], ['B', 'Celle du marais']] };
    const der = yield* parler(c === 'A' ? 'orda' : 'ilve', 'Ta dernière phrase.', { l: c, ex: E.faits.pardon ? F('pardon', 'moi', null) : F('espoir', 'moi', null) });
    const pard = der && der.p === 'pardon' && !der.neg ? 1 : 0, dv = der ? M.valeur(der, c, 'passeur') : 0; E.faits.motFin = pard;
    if (pard) yield nar('Personne ici n’a jamais vu ce signe. Quelqu’un le dessine dans la poussière et on s’attroupe : l’eau, le feu, ' + (E.vrai ? 'un cœur' : 'une petite coupe') + ' en dessous. Orda demande à Ilvé si c’est elle qui a inventé ça. Ilvé allait lui demander la même chose.');
    if (E.faits.lettre === 'garder') { yield obj('parole', .5, .02); yield nar('Tu sors la lettre de ta chemise et tu la poses sur la rainure. Orda la lit. Ilvé la lit. Elles posent le doigt sur le même signe.'); E.faits.verite = E.A + E.B > 80 ? 1 : 0; if (E.faits.verite) { M.adj(E, 6, 6, -10); yield nar('Ilvé ferme les yeux et penche la tête. Orda touche sa coiffe. Elles refont chacune leur geste, plusieurs fois. Kesh a compris avant elles et s’est assis par terre.'); } else yield nar('Orda regarde le dos de la feuille, puis toi, puis Ilvé. Elle pense que vous l’avez fabriquée cette nuit. Ilvé pense la même chose.'); }
    const note = l => (E[l] - 45) / 12 + (acc['v' + l] === undefined ? -3 : Math.min(3, acc['v' + l])) - (E.tension - 45) / 20 + (E.faits.verite ? 1 : 0) + pard * 1.5 + dv * .2 + (E.faits.pont === 0 ? -1 : E.faits.pont ? .5 : 0);
    const oA = note('A') > 2.2, oB = note('B') > 2.2, ident = acc.A && acc.B && L.eq(M.norme(acc.A, 'passeur', 'X'), M.norme(acc.B, 'passeur', 'X')) ? 1 : 0;
    E.faits.fin = oA && oB ? (ident ? (E.faits.verite || pard && E.faits.lettre !== 'bruler' ? 'commune' : 'traite') : 'double') : oB && !oA ? 'digue' : oA && !oB ? 'fleuve' : E.reg.filter(r => r.su).length >= 2 || (E.A < 30 && E.B < 30) ? 'silence' : 'guerre';
    E.faits.accA = acc.A; E.faits.accB = acc.B; E.faits.der = der; E.faits.derL = c; E.faits.notes = [note('A'), note('B')];
    yield po('orda', oA ? 'offre' : 'refus'); yield po('ilve', oB ? 'offre' : 'refus'); yield nar(oA && oB ? 'Orda enjambe la rainure. Ilvé aussi. Elles se retrouvent chacune du mauvais côté et recommencent.' : oA || oB ? 'L’une des deux tend la main. L’autre la regarde et ne bouge pas.' : 'Personne ne tend la main. Au fond, quelqu’un lance un caillou.');
  }

  /* ================================================================== les fins */
  const FINS = {
    commune: ['La vanne', ['On a percé une vanne dans le barrage. Kesh a la clef les jours pairs et Dovan les jours impairs. Ils se plaignent tous les deux du calendrier.', 'Au printemps, on a mis des bancs sur le pont pour apprendre à lire aux enfants. Ceux du four apprennent les ronds, ceux du marais apprennent à tenir un pinceau. Il y a de la barbotine sur tous les bancs.', 'Le mot de Nahé a beaucoup servi. Les enfants le disent quand ils vous marchent sur le pied.', 'On t’appelle encore, pour les gros mots surtout. Personne ne veut les traduire à ta place.']],
    traite: ['Deux copies', ['L’accord a été écrit deux fois, une fois sur une planche, une fois sur une feuille. Tu as relu les deux. C’est bien le même.', 'On compte les cruches qui passent. On recompte. Le jour où il en a manqué une, on l’a retrouvée chez Brum, avec des fleurs dedans.', 'Kesh n’a jamais su ce que disait la lettre. Il te demande parfois pourquoi son père est descendu à la rivière ce soir-là. Tu dis que tu ne sais pas.', 'Tu loges au-dessus de la halle. Le toit est bon. On te paie en pots et en poisson fumé.']],
    double: ['Deux accords', ['Les deux rives ont fait la fête le même soir. Elles ne fêtaient pas la même chose, et tu es la seule personne à le savoir.', 'Alors tu restes. Aux mariages, aux enterrements, aux disputes de clôture, on vient te chercher, et tu changes un mot ici ou là.', 'Tu vas manger la soupe de Nahé une fois par semaine. Elle te fait raconter ta journée. Elle a mis ton sac à côté de celui de Pell.', 'Il n’y a pas eu de bagarre depuis huit mois. Tu tiens une liste de ce que tu as dit à qui. Elle fait quatorze pages.']],
    digue: ['Le barrage', ['Orda n’a pas pris la main d’Ilvé. À l’automne, le barrage avait dix rangs de plus.', 'Les gens du marais ont démonté leurs cabanes et sont partis avec, sur le dos, un matin. Il a fallu trois voyages. Personne du four n’est venu regarder, sauf Tam.', 'Les terrasses ont donné deux récoltes. Brum ne vend plus que des pots, à des gens qui ont déjà des pots.', 'Tam a gardé le bateau. Elle le fait naviguer dans l’abreuvoir.']],
    fleuve: ['La crue', ['Ilvé n’a pas pris la main d’Orda. Une nuit, ils sont montés avec des cordes et ils ont tiré le barrage pierre par pierre.', 'L’eau est partie d’un coup. Elle a emporté trois terrasses et le grand four. Les potiers sont montés plus haut, là où il n’y a pas d’argile.', 'Le marais a de l’eau jusqu’aux échelles. Cette année-là, on a peint beaucoup de lanternes.', 'Lio trouve de belles pierres dans la vase, des pierres d’en haut. Il en fait un tas près du pont, au cas où Tam repasserait.']],
    silence: ['Dehors', ['Orda t’a montré du doigt. Ilvé aussi. C’était la première fois qu’elles étaient d’accord sur quelque chose.', 'On t’a fait la liste de ce que tu avais changé, dans les deux langues. Il y avait même des choses que tu avais traduites correctement. Puis on t’a raccompagné jusqu’au bout du pont.', 'Nahé t’a raconté la suite. Le lendemain, Orda s’est tapé la poitrine devant Ilvé et a dit un signe. Ilvé l’a répété de travers.', 'Il leur faudra des années. Tu leur as laissé le carnet sur la rainure, avec les fautes corrigées.']],
    guerre: ['La guerre', ['Ça a commencé par un caillou lancé du fond. Chaque rive sait qui l’a lancé, et ce n’est pas la même personne.', 'Le pont est tombé le troisième jour. Le marché avait encore ses toiles.', 'À la fin de l’été, il y avait des lanternes plein la rivière et des coiffes vides sur toutes les tables d’en haut.', 'Tu as repris la route avec le sac de Pell. Tu y as remis le carnet, sous les chaussettes.']],
  };
  function* fin(E) {
    const id = E.faits.fin, [t, L4] = FINS[id]; yield decor(id === 'guerre' ? 'nuit' : id === 'digue' ? 'foyer' : id === 'fleuve' ? 'rite' : id === 'double' ? 'camp' : 'pont', id === 'double' ? 'soir' : null);
    yield { k: 'titre', t, s: 'Fin' };
    if (id === 'commune') { yield pers('tam', .36, 1.15, 'joie'); yield pers('lio', .62, 1.15, 'joie'); } else if (id === 'digue') yield pers('tam', .5, 1.15, 'peine'); else if (id === 'fleuve') yield pers('lio', .5, 1.15, 'peine'); else if (id === 'traite') { yield pers('orda', .3, 1.05); yield pers('ilve', .7, 1.05); } else if (id === 'silence') { yield pers('orda', .32, 1.05, 'toi'); yield pers('ilve', .68, 1.05, 'toi'); }
    for (const x of L4) yield nar(E.vrai ? x.replace('apprennent les ronds, ceux du marais apprennent à tenir un pinceau. Il y a de la barbotine', 'apprennent à dessiner les oiseaux, ceux du marais apprennent à enfoncer un coin. Il y a de l’argile') : x);
    if (E.faits.dovan === 'banni' && id !== 'guerre') yield nar('Dovan n’est pas revenu sur le pont. Il pêche plus bas. Il a toujours une corde neuve à bord.');
    if (E.faits.enfants && id !== 'guerre') yield nar('Tam et Lio ont inventé un signe. Ils refusent de te dire ce qu’il signifie. Ils rient quand tu l’écris.');
    if (E.faits.lettre === 'bruler') yield nar('Tu n’as parlé de la lettre à personne. Il t’arrive de la réciter en faisant la vaisselle.');
    if (E.faits.objets >= 5) yield nar('Tu as lu les cinq vieilleries que Pell n’avait pas su lire. Tu as barré « pas trouvé » au dos de l’éclat de pierre.');
    yield { k: 'fin', id, t };
  }
  const LISTE = [['foyer', foyer, 1], ['marche', marche, 1], ['camp1', camp, 1], ['enfants', enfants, 2], ['rite', rite, 2], ['camp2', camp, 2], ['conseil', conseil, 3], ['lettre', lettre, 3], ['camp3', camp, 3], ['chant', chant, 4], ['hameau', hameau, 4], ['camp4', camp, 4], ['proces', proces, 5], ['nuit', nuit, 5], ['camp5', camp, 5], ['pont', pont, 6], ['fin', fin, 6]];
  const NOMS = { foyer: 'Chez Orda', marche: 'Le marché du pont', enfants: 'Le bateau de Lio', rite: 'Les lanternes', conseil: 'La table', lettre: 'Une lettre mouillée', chant: 'La grande harpe', hameau: 'Le hameau du gué', proces: 'Kesh accuse', nuit: 'La nuit du pont', pont: 'Le milieu du pont' };
  return { LISTE, NOMS, FINS, PAGES, OBJETS };
})();
if (typeof module !== 'undefined') module.exports = Scenes;
