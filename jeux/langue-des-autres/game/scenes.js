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
      yield po(a, 'refus'); yield nar(`${N[a]} plisse les yeux. Ta phrase ne tient pas debout.`);
      if (e > 0) { yield nar('Tu laisses tomber. Le silence fera l’affaire.'); return null; }
      yield po(a, 'repos');
    }
  }

  /* ================================================================== 1. LE FEU DU SOIR */
  function* foyer(E) {
    yield decor('foyer'); yield { k: 'titre', t: 'Le feu du soir', s: 'Terrasses des gens du feu' };
    yield nar('Le vieux passeur est mort en chemin. Tu portais son sac.');
    yield nar('Au poste du pont, ils ont vu le sac et ils t’ont fait entrer. Tu as compris trop tard qu’ils te prenaient pour lui.');
    yield pers('orda', .5, 1.12); yield nar('Une femme t’attend près du feu. Elle parle. Tu ne comprends pas un mot.');
    yield dit('orda', { s: 'moi' }, 'moi', 'Elle pose la main sur sa poitrine.', ['moi']);
    yield note('Pb', 'A', 'Touche le signe et note ce que tu crois.');
    yield dit('orda', { s: 'toi' }, 'toi', 'Elle tend le doigt vers toi.', ['toi']);
    yield note('Po', 'A', 'Et celui-ci ?');
    yield obj('eau', .2, 0); yield dit('orda', F('donner', 'moi', 'eau'), 'offre', 'Elle pousse un bol vers toi. L’eau tremble.', ['donner']);
    yield ote('eau'); yield obj('braise', .8, 0); yield dit('orda', F('donner', 'moi', 'braise'), 'offre', 'Elle retire le bol et avance un pot où rougeoient des braises.', ['donner']);
    yield nar('Deux signes sont revenus. Un seul a changé. Touche-les pour les noter, puis continue.');
    yield ote('braise'); yield obj('grain', .36, -.02); yield dit('orda', F('vouloir', 'toi', 'grain', { q: 1 }), 'offre', 'Elle montre un sac de grain, les sourcils levés, et attend.', ['vouloir', 'question']);
    const r1 = yield geste('Que réponds-tu, sans un mot ?');
    if (r1 === 'oui') yield dit('orda', F('donner', 'moi', 'grain'), 'offre', 'Elle pose le sac devant toi.', ['donner']);
    else yield dit('orda', F('vouloir', 'toi', 'grain', { neg: 1 }), 'refus', 'Elle reprend le sac en haussant les épaules.', ['vouloir', 'non']);
    yield ote('grain'); yield obj('pierre', .64, -.02); yield dit('orda', F('vouloir', 'toi', 'pierre', { q: 1 }), 'offre', 'Elle ramasse un caillou, l’œil rieur.', ['vouloir', 'question']);
    const r2 = yield geste('Un caillou ?');
    yield dit('orda', F('vouloir', 'moi', 'pierre', { neg: 1 }), 'refus', r2 === 'oui' ? 'Elle rit, puis repousse le caillou loin d’elle.' : 'Elle rit avec toi et repousse le caillou.', ['vouloir', 'non']);
    yield obj('grain', .36, -.02); yield obj('eau', .2, 0); yield obj('braise', .8, 0);
    let faute = 0;
    for (const [w, g] of [['eau', 'Elle ouvre la main et attend. À toi.'], ['braise', 'Elle ouvre l’autre main.']]) {
      yield dit('orda', F('donner', 'toi', w, w === 'braise' ? { soft: 1 } : {}), 'offre', g + (w === 'braise' ? ' Sa voix s’est adoucie.' : ''), ['donner', 'doux']);
      for (let e = 0; ; e++) {
        const id = yield touche('Que lui donnes-tu ?', ['eau', 'braise', 'grain', 'pierre']);
        if (id === w) { yield va(id, .5, .06); yield po('orda', 'joie'); yield nar(e ? 'Cette fois, son visage s’éclaire.' : 'Son visage s’éclaire. Tu as compris une phrase entière.'); yield ote(id); if (w === 'eau') yield obj('eau', .2, 0); break; }
        faute++; yield dit('orda', F('vouloir', 'moi', id, { neg: 1 }), 'refus', 'Elle secoue la tête et repose l’objet.', ['vouloir', 'non']);
        if (e > 0) yield nar(`Elle finit par montrer ${w === 'eau' ? 'le bol' : 'le pot rougeoyant'} du doigt.`);
      }
    }
    yield obj('braise', .8, 0);
    yield pers('tam', .8, 1); yield va('braise', .62, 0); yield dit('orda', { s: 'enfant' }, 'offre', 'Une petite silhouette sort de l’ombre. La femme pose la main sur son bonnet.', ['enfant']);
    yield dit('tam', F(null, 'moi', 'enfant'), 'moi', 'La petite se redresse et se désigne à son tour.', ['moi', 'enfant']);
    yield nar('« Moi » change de bouche. Et tous ces signes ont la même arche…');
    yield dit('orda', F(null, 'toi', 'passeur'), 'toi', 'La femme montre ton sac, puis le pont au loin, puis toi.', ['toi', 'passeur']);
    yield dit('orda', F('vouloir', 'enfant', 'braise'), 'repos', 'La petite grelotte. Elle tend les mains vers le pot, sans oser le toucher.', ['vouloir', 'enfant']);
    yield po('tam', 'peine');
    let ok = 0;
    for (let e = 0; e < 3 && !ok; e++) {
      const f = yield* parler('orda', e ? 'La petite grelotte toujours. Essaie autre chose.' : 'Ta première phrase. Dis quelque chose pour la petite.', { ex: F('donner', 'toi', 'braise') });
      if (!f) { yield nar('Le silence s’étire. Le vent passe entre vous.'); continue; }
      const pour = f.p === 'vouloir' && !f.neg ? f.s : f.p === 'donner' && !f.neg ? (f.r || (f.s === 'moi' ? 'orda' : 'moi')) : null;
      if (pour && f.o === 'braise') {
        yield po('orda', 'offre'); yield va('braise', pour === 'moi' ? .5 : .78, .02);
        yield nar(pour === 'enfant' ? 'Orda glisse le pot sous les mains de la petite.' : pour === 'moi' ? 'Orda te tend le pot. Tu le passes à la petite.' : 'Tu prends le pot et tu le poses devant la petite.'); ok = 1;
      } else if (pour && f.o) { yield po('orda', 'offre'); yield nar(`Orda fronce le nez, puis ${pour === 'enfant' ? 'pose devant la petite' : 'te tend'} ${L.SENS[f.o].par || L.SENS[f.o].def}. C’est ce que tu as dit. La petite grelotte encore.`); }
      else if (f.neg) { yield po('orda', 'refus'); yield nar('Orda éloigne le pot. C’est ce que tu as dit.'); }
      else { yield po('orda', 'repos'); yield nar(`Orda hoche la tête : « ${L.francais(L.gen(f, 'A'), 'A', g => E.hyp.A[g] || null)} » Et alors ?`); }
    }
    if (!ok) { yield po('orda', 'offre'); yield va('braise', .78, .02); yield nar('Orda soupire, et donne elle-même le pot à la petite.'); }
    yield po('tam', 'joie'); E.faits.foyer = ok; E.faits.ami_tam = 1; M.adj(E, ok ? 5 : 2, 0, ok ? -2 : 0);
    yield dit('tam', F(null, 'toi', 'ami'), 'joie', 'La petite serre le pot contre elle et te sourit comme à quelqu’un qu’on connaît depuis toujours.', ['toi', 'ami']);
    yield nar('Ils te croient passeur. Il te reste quelques jours pour le devenir.');
  }

  /* ================================================================== 2. LE PONT-MARCHE */
  function* marche(E) {
    yield decor('marche'); yield { k: 'titre', t: 'Le pont-marché', s: 'Entre les deux rives' };
    yield pers('brum', .24, 1.05); yield pers('dovan', .77, 1.05);
    yield nar('À gauche, les gens des terrasses. À droite, ceux des roseaux. On commerce, mais personne ne marche sur la ligne du milieu.');
    yield dit('brum', F(null, 'moi', 'feux'), 'moi', 'Le potier se frappe la poitrine, puis montre toutes les fumées de sa rive.', ['moi', 'feux']);
    yield dit('dovan', F(null, 'moi', 'eaux'), 'moi', 'Le batelier rit. Il se désigne, puis montre toute sa rive, les pieds dans l’eau.', ['moi', 'eaux']);
    yield nar('Même signe pour « moi », mais la main est plus ronde… et l’ordre s’est renversé.');
    yield dit('dovan', F('donner', 'feux', 'braise', { r: 'eaux', t: -1 }), 'toi', 'Il montre le potier, un pot, puis les siens. Et il jette la main loin derrière son épaule.', ['donner', 'feux', 'eaux', 'braise', 'vers', 'hier']);
    yield dit('brum', F('donner', 'eaux', 'eau', { r: 'feux', t: -1 }), 'toi', 'Le potier fait le même geste : l’autre rive, une cruche, les siens, loin derrière.', ['donner', 'feux', 'eaux', 'eau', 'vers', 'hier']);
    yield dit('brum', F('donner', 'eaux', 'eau', { neg: 1 }), 'refus', 'Puis il retourne la cruche. Elle est vide.', ['donner', 'eaux', 'eau', 'non']);
    yield obj('pierre', .3, .02); yield dit('brum', { o: 'pierre', n: 2 }, 'repos', 'Le potier aligne ses pierres et les compte : une, deux.', ['deux']); yield ote('pierre'); yield obj('grain', .7, .02); yield dit('dovan', { o: 'grain', n: 3 }, 'repos', 'Le batelier fait de même avec ses sacs : un, deux, trois.', ['trois']); yield ote('grain');
    yield nar('Ton camp est froid. Il te faut des braises. Dans ton sac : trois mesures de grain et une pierre.');
    const inv = { grain: 3, pierre: 1, braise: 0, eau: 0, barque: 0 }, inventaire = () => ({ k: 'sac', inv: { ...inv } }); yield inventaire();
    const prix = { brum: { braise: ['pierre', 2] }, dovan: { pierre: ['grain', 3], eau: ['grain', 1], barque: ['braise', 3] } }, val = { brum: { pierre: 2, grain: .9, barque: 3 }, dovan: { grain: 1, braise: 3, pierre: 1 } }, vaut = { brum: { braise: 3.6 }, dovan: { pierre: 2, eau: 1, barque: 8 } };
    const offre = (q, w) => ({ a: F('donner', 'toi', prix[q][w][0], { n: prix[q][w][1] }), b: F('donner', 'moi', w) });
    const an = q => [q === 'brum' ? 'Il compte sur ses doigts, puis fait glisser ses paumes l’une contre l’autre.' : 'Il lève des doigts, montre ton sac, puis son étal, d’une main à l’autre.', ['donner', 'deux', 'trois', 'echange', 'pierre', 'grain', 'braise', 'moi', 'toi']];
    yield dit('brum', offre('brum', 'braise'), 'offre', 'Tu montres le pot de braises. Le potier lève deux doigts, puis fait glisser ses paumes l’une contre l’autre.', ['donner', 'deux', 'echange', 'pierre', 'braise', 'moi', 'toi']);
    yield dit('dovan', offre('dovan', 'pierre'), 'offre', 'Le batelier a suivi. Il montre un tas de pierres, lève trois doigts, désigne ton grain.', ['donner', 'trois', 'echange', 'pierre', 'grain', 'moi', 'toi']);
    let tours = 0;
    while (!inv.braise && tours++ < 9) {
      const q = yield touche(tours > 1 ? 'À qui parles-tu ?' : 'Touche quelqu’un pour lui parler.', ['brum', 'dovan']);
      const f = yield* parler(q, q === 'brum' ? 'Propose quelque chose au potier.' : 'Propose quelque chose au batelier.', { ex: q === 'brum' ? { a: F('donner', 'moi', 'pierre', { n: 2 }), b: F('donner', 'toi', 'braise') } : { a: F('donner', 'moi', 'grain', { n: 2 }), b: F('donner', 'toi', 'pierre') } });
      if (!f) { yield nar(`${N[q]} attend, puis retourne à son étal.`); continue; }
      const P = M.plat(f), don = P.find(x => x.p === 'donner' && !x.neg && x.s === 'moi'), veut = P.find(x => (x.p === 'donner' && x.s !== 'moi' || x.p === 'vouloir' && x.s === 'moi') && !x.neg);
      if (don && veut && don.o && veut.o) {
        const dn = don.n || 1, vn = veut.n || 1;
        if ((inv[don.o] || 0) < dn) { yield po(q, 'refus'); yield nar(`${N[q]} regarde ton sac. Tu promets ${L.SENS[don.o].u ? dn + ' ' + L.SENS[don.o].u : L.SENS[don.o].fr} que tu n’as pas.`); continue; }
        const mien = (val[q][don.o] || 0) * dn, sien = (vaut[q][veut.o] || 99) * vn;
        if (sien < 99 && mien >= sien) { inv[don.o] -= dn; inv[veut.o] += vn; yield inventaire(); yield { k: 'son', s: 'troc' }; yield po(q, 'joie'); yield nar(mien > sien + .5 ? 'Marché conclu, à son avantage. Il sourit de toutes ses dents.' : q === 'dovan' && don.o === 'grain' && dn === 2 ? 'Il souffle, compte encore… et tope. Tu viens de marchander dans une langue inconnue.' : 'Marché conclu.'); M.adj(E, q === 'brum' ? 2 : 0, q === 'dovan' ? 2 : 0, -.5); }
        else if (sien >= 99) { yield po(q, 'refus'); yield nar('Il ouvre les mains : il n’en a pas.'); }
        else { yield dit(q, F('vouloir', 'moi', don.o, { neg: 1 }), 'refus', 'Il secoue la tête : pas à ce prix.', ['non', 'vouloir', don.o, 'moi']); }
      } else if (don && don.o) {
        const n = don.n || 1;
        if ((inv[don.o] || 0) < n) { yield nar('Tu fouilles ton sac. Tu n’as pas ça.'); continue; }
        inv[don.o] -= n; yield inventaire();
        if (q === 'dovan') { yield dit('dovan', { o: 'cadeau' }, 'joie', 'Tu donnes sans rien demander. Il reste un instant immobile, puis serre l’objet contre lui.', ['cadeau']); M.adj(E, 0, 4, -1); if (!inv.pierre || inv.pierre < 2) { inv.pierre++; yield inventaire(); yield nar('Et il glisse une pierre dans ton sac, comme si de rien n’était.'); } }
        else { yield dit('brum', F(null, 'moi', 'dette'), 'peine', 'Tu donnes sans rien demander. Il pâlit, et se noue aussitôt un fil au poignet.', ['dette', 'moi']); if (don.o === 'pierre' || n > 1) { inv.braise++; yield inventaire(); yield nar('Il te fourre un pot de braises dans les mains. Il ne dormira pas en te devant quelque chose.'); } }
      } else if (veut && veut.o && prix[q][veut.o]) yield dit(q, offre(q, veut.o), 'offre', an(q)[0], [...an(q)[1], 'eau', 'barque']);
      else if (veut && veut.o) { yield po(q, 'refus'); yield nar('Il ouvre les mains : il n’en a pas.'); }
      else { const v = M.valeur(f, M.PEUPLE[q], 'passeur'); yield po(q, M.pose(v)); yield nar(v > 1 ? `${N[q]} est touché. Mais les affaires sont les affaires.` : v < -1 ? `${N[q]} se renfrogne.` : `${N[q]} t’écoute poliment, et attend une offre.`); }
      if (tours === 5) yield nar('Le potier veut deux pierres. Tu en as une. Le batelier en vend…');
    }
    if (!inv.braise) { inv.braise = 1; yield inventaire(); yield po('brum', 'offre'); yield nar('Le soleil tombe. Le potier te met d’autorité un pot de braises dans les bras.'); E.faits.credit = 1; }
    yield obj('bol', .36, .02); yield dit('brum', F(null, 'toi', 'dette'), 'toi', 'Il ajoute un petit bol que tu n’as pas demandé. Puis il noue un fil à ton poignet, et sourit.', ['dette', 'toi']);
    yield ote('bol'); yield dit('brum', F(null, 'toi', 'dette', { neg: 1 }), 'joie', 'Tu lui rends le bol. Il coupe le fil d’un coup de dents, un peu déçu.', ['dette', 'toi', 'non']);
    yield obj('cadeau', .62, .02); yield dit('dovan', { o: 'cadeau' }, 'offre', 'Le batelier te lance un paquet noué. Tu cherches de quoi payer.', ['cadeau']);
    yield dit('dovan', F('vouloir', 'moi', 'grain', { neg: 1 }), 'refus', 'Il écarte ton grain, presque vexé.', ['vouloir', 'moi', 'grain', 'non']);
    yield nar('Deux signes jumeaux : la coupe, la main. L’un t’a noué un fil. L’autre refuse qu’on le paie.');
    E.faits.braises = 1; yield { k: 'sac', inv: null };
  }

  /* ================================================================== 3. DEUX ENFANTS */
  function* enfants(E) {
    yield decor('camp', 'jour'); yield { k: 'titre', t: 'Le petit bateau', s: 'Devant ta tente' };
    yield pers('tam', .2, 1.15, 'peine'); yield pers('lio', .8, 1.15, 'colere'); yield obj('barque', .5, .02); yield obj('pierre', .36, .0);
    yield nar('Des cris te réveillent. Tam, et un garçon de l’autre rive. Entre eux, un bateau de bois.');
    yield dit('lio', F('donner', 'moi', 'barque', { r: 'enfant', t: -1 }), 'toi', 'Le garçon se frappe la poitrine, montre le bateau, puis Tam, et jette la main derrière son épaule.', ['donner', 'moi', 'enfant', 'vers', 'hier']);
    yield dit('lio', { s: 'barque', o: 'cadeau' }, 'offre', 'Il pousse encore le bateau vers elle, les deux mains ouvertes.', ['cadeau']);
    yield dit('tam', F(null, 'moi', 'dette'), 'peine', 'Tam montre son poignet : un fil noué, trop serré.', ['dette', 'moi']);
    yield dit('tam', F('donner', 'moi', 'pierre', { r: 'enfant' }), 'offre', 'Elle pousse un tas de pierres vers le garçon, les plus belles de sa collection.', ['donner', 'moi', 'enfant', 'vers']);
    yield dit('lio', F('vouloir', 'moi', 'pierre', { neg: 1 }), 'colere', 'Il renverse le tas d’un coup de pied.', ['vouloir', 'moi', 'non']);
    yield dit('lio', { p: 'colere', s: 'moi' }, 'colere', 'Il tape du pied, rouge jusqu’aux oreilles.', ['colere', 'moi']);
    yield dit('tam', { p: 'peine', s: 'moi' }, 'peine', 'Les yeux de Tam se remplissent.', ['peine', 'moi']);
    yield dit('tam', F('cacher', 'moi', 'pierre'), 'peine', 'Elle ramasse sa plus belle pierre et la fourre sous sa cape, hors de vue.', ['cacher', 'moi']);
    yield nar('Ni voleur ni volée. Un seul signe, compris de deux façons. Aide-les à se rapprocher.');
    let d = 0, sil = 0; const tete = () => [va('tam', .2 + .045 * Math.max(0, Math.min(4, d)), 0), va('lio', .8 - .045 * Math.max(0, Math.min(4, d)), 0)];
    for (let t = 0; t < 7 && d < 4 && sil < 3; t++) {
      const q = yield touche(t ? 'À qui parles-tu ?' : 'Touche un enfant pour lui parler.', ['tam', 'lio']), au = q === 'tam' ? 'lio' : 'tam';
      const f = yield* parler(q, q === 'tam' ? 'Que dis-tu à Tam ?' : 'Que dis-tu au garçon ?', { ex: q === 'tam' ? F(null, 'toi', 'dette', { neg: 1 }) : F('donner', 'enfant', 'cadeau') });
      if (!f) { sil++; yield nar('Tu te tais. Ils se tournent un peu plus le dos.'); d -= .3; continue; }
      let v = M.valeur(f, M.PEUPLE[q], 'passeur'), txt = null; const aut = f.s === 'enfant' || f.o === 'enfant';
      if (q === 'tam' && M.parle(f, 'dette')) { if (f.neg) { v = 3; txt = 'Tam regarde son fil. Puis toi. Elle n’avait pas pensé qu’on puisse ne rien devoir.'; } else { v = -1.5; txt = 'Tam serre le fil encore plus fort. Tu viens de lui dire qu’elle doit.'; } }
      if (q === 'lio' && M.parle(f, 'cadeau')) { if (!f.neg) { v = 3; txt = 'Le garçon regarde les pierres renversées. Des cadeaux ? Il en ramasse une, tout doucement.'; } else { v = -2; txt = 'Le garçon ouvre la bouche, blessé.'; } }
      if (f.p === 'colere' && aut) txt = f.neg ? 'Un regard de biais vers l’autre. Vraiment ?' : 'Un pas en arrière.';
      if (f.p === 'peine' && aut && !f.neg) { v = 1.8; txt = 'Un regard vers l’autre. Les épaules retombent.'; }
      if (f.o === 'ami' || f.s === 'ami') v = f.neg ? -2 : 1.6;
      d += v * .75; yield po(q, M.pose(v)); yield* tete();
      yield nar(txt || (v > 1.2 ? `${N[q]} se rapproche d’un pas.` : v < -1 ? `${N[q]} recule.` : `${N[q]} renifle. Rien ne bouge.`));
      if (t === 3 && d < 2) yield nar('Tam croit qu’elle doit. Lio croit qu’on refuse son cadeau.');
    }
    E.faits.enfants = d >= 4 ? 1 : 0; E.faits.ami_lio = 1;
    if (d >= 4) {
      d = 4; yield* tete(); yield po('tam', 'joie'); yield po('lio', 'joie'); M.adj(E, 4, 4, -5);
      yield dit('lio', F(null, 'enfant', 'ami'), 'joie', 'Le garçon prend une pierre. Tam prend le bateau. Il lui tape sur l’épaule.', ['enfant', 'ami']);
      yield nar('Elle garde le fil au poignet, mais desserré. « Ça tient chaud », semblent dire ses yeux.');
    } else {
      M.adj(E, -1, -1, 3); yield po('tam', 'peine'); yield po('lio', 'peine'); yield nar('Chacun repart de son côté. Le bateau reste là, entre deux rives, à personne.');
      yield dit('lio', F(null, 'toi', 'ami'), 'offre', 'Le garçon revient sur ses pas et te tend la main, à toi seulement.', ['toi', 'ami']);
    }
    yield dit('tam', F('aller', 'moi', 'foyer'), 'toi', 'Tam montre les maisons aux fenêtres allumées, et se met en route.', ['aller', 'moi', 'foyer']);
    yield dit('lio', F('aller', 'moi', 'riviere'), 'toi', 'Lio montre le courant, et file en courant.', ['aller', 'moi', 'riviere']);
  }

  /* ================================================================== 4. LES LANTERNES */
  function* rite(E) {
    yield decor('rite'); yield { k: 'titre', t: 'Les lanternes', s: 'Rive des roseaux, la nuit' };
    yield pers('maoue', .3, 1.08); yield pers('ilve', .73, 1.08); yield nar('Lio t’a tiré par la manche jusqu’au ponton. Personne ne parle fort. On t’a fait une place.');
    yield dit('ilve', F('voir', 'toi', 'riviere', { soft: 1 }), 'toi', 'D’une voix très douce, une femme t’invite : deux doigts à ses yeux, puis le courant.', ['voir', 'toi', 'riviere', 'doux']);
    yield dit('ilve', F('couler', 'eaux', 'riviere'), 'offre', 'Elle puise de l’eau et ouvre les doigts. Tout passe, rien ne reste. Derrière elle, les siens font de même.', ['couler', 'eaux', 'riviere']);
    yield obj('lanterne', .5, .03); yield dit('maoue', F('aller', 'mort', 'riviere'), 'peine', 'La vieille chanteuse pose une lanterne sur l’eau. Un visage aux yeux clos y est peint. Le courant l’emporte.', ['aller', 'mort', 'riviere']);
    yield dit('ilve', F('voir', 'moi', 'mort'), 'peine', 'La femme caresse un autre visage aux yeux clos, longtemps.', ['voir', 'moi', 'mort']);
    yield pers('lio', .52, 1); yield dit('lio', F(null, 'toi', 'mort', { neg: 1 }), 'joie', 'Lio te pince le bras, vérifie que tu es bien chaud, et se retient de rire.', ['toi', 'mort', 'non']);
    yield nar('Ce signe-là, tu l’as peut-être déjà vu ailleurs. Mais ici, veut-il dire la même chose ?'); yield ote('lio');
    yield dit('maoue', { p: 'peine', s: 'eaux' }, 'moi', 'Chacun pose la main sur l’épaule de son voisin. Une main se pose aussi sur la tienne.', ['peine', 'eaux']);
    yield dit('maoue', F('dire', 'toi', 'parole', { neg: 1 }), 'refus', 'Tu veux parler. Elle pose un doigt sur tes lèvres.', ['dire', 'toi', 'parole', 'non']);
    yield dit('maoue', F('dire', 'moi', 'parole'), 'joie', 'Alors elle seule ouvre la bouche, et sa voix fait trembler les flammes.', ['dire', 'moi', 'parole']);
    yield nar('On te tend une lanterne. Tu fais partie du rite, maintenant. Suis ce qu’elle demande.');
    const r = yield { k: 'jeu', type: 'rite', l: 'B', tours: [
      { f: [F('donner', 'toi', 'braise', { r: 'riviere' })], ok: ['braise'] },
      { f: [F('voir', 'toi', 'riviere'), F('dire', 'toi', 'parole', { neg: 1 })], ok: ['voir', 'taire'] },
      { f: [F('donner', 'toi', 'pierre', { r: 'riviere', neg: 1 }), F('donner', 'toi', 'eau', { r: 'riviere' }), F('dire', 'toi', 'parole')], ok: ['eau', 'dire'] }] };
    E.faits.rite = r.fautes; M.adj(E, 0, r.fautes === 0 ? 7 : r.fautes < 3 ? 4 : 1, r.fautes < 3 ? -2 : 1);
    yield nar(r.fautes === 0 ? 'Pas une erreur. Une vieille femme que tu ne connais pas t’embrasse le front.' : r.fautes < 3 ? 'Quelques gestes de travers. On te les pardonne, avec des sourires dans le noir.' : 'Tu as troublé l’eau plus d’une fois. On ne te dit rien. C’est pire.');
    yield obj('lanterne', .5, .03); yield nar('Il reste une lanterne sans visage. Maoué regarde ton sac.');
    yield dit('maoue', F(null, 'passeur', 'mort', { q: 1 }), 'peine', 'Elle effleure le sac du vieux passeur. Puis ses propres paupières.', ['passeur', 'mort', 'question']);
    const f = yield* parler('maoue', 'Une phrase pour le vieux passeur.', { ex: F('aller', 'passeur', 'riviere') });
    if (f) { const v = (M.parle(f, 'passeur') ? 1.2 : 0) + (M.parle(f, 'peine') ? 1.5 : 0) + (M.parle(f, 'mort') || M.parle(f, 'riviere') ? 1 : 0) + M.valeur(f, 'B', 'passeur') * .3; M.adj(E, 0, Math.max(-1, v), 0); E.faits.adieu = v > .9 ? 1 : 0; yield va('lanterne', .5, .2); yield nar(v > .9 ? 'La lanterne tourne une fois sur elle-même, comme pour regarder en arrière, puis s’en va.' : 'La lanterne s’éloigne. Personne ne comprend bien ta phrase, mais personne ne la moque.'); }
    else { yield va('lanterne', .5, .2); yield nar('Tu ne dis rien. Ici, c’est aussi une phrase.'); M.adj(E, 0, 1, 0); }
    yield dit('maoue', F('peine', 'eaux', 'toi'), 'moi', 'Les mains reviennent sur tes épaules. Une, puis deux, puis dix.', ['peine', 'eaux', 'toi']);
  }

  /* ================================================================== 5. LE CONSEIL */
  function* conseil(E) {
    const reac = (r, a, au) => r.v >= 1.8 ? `${N[a]} se détend. ${N[au]} l’a vu.` : r.v > .4 ? `${N[a]} hoche lentement la tête.` : r.v > -.5 ? `${N[a]} écoute sans bouger.` : r.v > -2 ? `${N[a]} se raidit.` : `${N[a]} frappe la table. L’eau saute hors du bol.`;
    yield decor('conseil'); yield { k: 'titre', t: 'La table', s: 'Conseil des deux rives' };
    yield pers('kesh', .13, 1); yield pers('dovan', .88, 1); yield pers('orda', .34, 1.08); yield pers('ilve', .67, 1.08);
    yield nar('Une seule table, deux peuples, et toi au bout. Tout ce qu’ils se diront passera par ta bouche.');
    yield nar('Tu peux traduire, adoucir, ou mentir. Ils te croiront. Pour l’instant.');
    yield dit('kesh', { o: 'digue' }, 'toi', 'Le jeune homme verse un filet d’eau sur la table et le barre d’une rangée de pierres.', ['digue']);
    yield dit('kesh', F('proteger', 'feux', 'riviere'), 'moi', 'Il arrondit les bras autour de la petite retenue, comme autour d’un nouveau-né.', ['proteger', 'feux', 'riviere']);
    yield dit('dovan', F('retenir', 'feux', 'riviere'), 'colere', 'Le batelier referme le poing. En aval des pierres, la table est sèche.', ['retenir', 'feux', 'riviere']);
    yield dit('ilve', { p: 'peur', s: 'eaux', o: 'digue' }, 'peine', 'Ilvé recule sa chaise loin des pierres. Ses mains tremblent.', ['peur', 'eaux', 'digue']);
    /* 1 */
    const a1 = F(null, 'moi', 'ancien'); yield dit('orda', a1, 'moi', 'Orda touche sa haute coiffe. Kesh baisse la tête devant elle.', ['moi', 'ancien']);
    let f = yield* parler('ilve', 'Présente Orda à l’autre rive.', { src: a1, ex: F('dire', 'moi', 'parole') });
    if (f && f.o === 'mort' && !f.neg) { M.dire(E, { f, l: 'B', pour: 'A', src: a1, k: .6 }); E.tension = M.borne(E.tension + 3); E.faits.vuMort = 1; yield po('ilve', 'peine'); yield dit('ilve', F(null, 'toi', 'mort', { q: 1 }), 'refus', 'Ilvé cligne des yeux, se penche, et regarde si Orda respire.', ['toi', 'mort', 'question']); yield nar('Dovan étouffe un rire. Orda, vexée, ne comprend pas ce qu’il y a de drôle. Ce signe n’a pas le même sens sur les deux rives.'); }
    else if (f) { const r = M.dire(E, { f, l: 'B', pour: 'A' }); yield po('ilve', r.pose); yield nar(M.parle(f, 'parole') || M.parle(f, 'feux') ? 'Ilvé comprend : celle-ci parle pour les siens. Elle s’incline.' : reac(r, 'ilve', 'orda')); }
    else { M.adj(E, -1, -1, 2); yield nar('Orda attend. Tu n’as rien dit. Ilvé te fixe.'); }
    /* 2 */
    const a2 = F('retenir', 'feux', 'riviere'); yield dit('ilve', a2, 'peine', 'Ilvé serre le poing au-dessus du bol, puis montre l’autre côté de la table.', ['retenir', 'feux', 'riviere']);
    f = yield* parler('orda', 'Dis à Orda ce qu’Ilvé reproche aux siens.', { src: a2, ex: F('peur', 'eaux', 'digue') });
    if (f && f.p === 'proteger' && !f.neg) { M.adj(E, 2, -3, 3); E.faits.vuProteger = 1; yield dit('orda', F('proteger', 'moi', 'riviere'), 'joie', 'Orda sourit, flattée, et arrondit les bras.', ['proteger', 'moi', 'riviere']); yield po('ilve', 'colere'); yield nar('Ilvé voit ce sourire. Son reproche est arrivé en compliment. Le même geste, deux regards.'); }
    else if (f) { const r = M.dire(E, { f, l: 'A', pour: 'B', src: a2 }); yield po('orda', r.pose); const juste = M.parle(f, 'peur') || f.p === 'couler' && f.neg || f.p === 'vouloir' && (f.o === 'riviere' || f.o === 'eau'); if (juste) { M.adj(E, 1, 3, -3); E.faits.juste = 1; } yield nar(juste ? 'Orda regarde les pierres, puis les mains d’Ilvé. Elle n’avait pas vu qu’elles tremblaient.' : reac(r, 'orda', 'ilve')); }
    else { M.adj(E, 0, -2, 3); yield nar('Le reproche reste en l’air. Ilvé comprend que tu l’as gardé pour toi.'); }
    /* 3 */
    const a3 = F('cacher', 'eaux', 'ancien', { t: -1 }); yield dit('kesh', a3, 'colere', 'Kesh pose une coiffe vide sur la table. Il montre l’autre rive, puis tire un tissu dessus, d’un coup.', ['cacher', 'eaux', 'ancien', 'hier']);
    yield nar('La coiffe était celle de son père. On l’a retrouvé dans la rivière, à l’automne.');
    f = yield* parler('ilve', 'Kesh accuse. Que dis-tu à Ilvé ?', { src: a3, ex: F('peine', 'moi', null) });
    if (f) { const r = M.dire(E, { f, l: 'B', pour: 'A', src: a3 }); yield po('ilve', r.pose); yield po('dovan', r.v < -.5 ? 'colere' : 'peine'); yield nar(f.p === 'peine' && !f.neg ? 'Ilvé regarde la coiffe. Très doucement, elle pose la main dessus. Kesh ne la retire pas.' : f.p === 'cacher' && !f.neg ? 'Le visage de Dovan se vide. Il a compris de quoi on l’accuse.' : reac(r, 'ilve', 'kesh')); if (f.p === 'peine') E.faits.coiffe = 1; }
    else { M.adj(E, -3, 0, 2); yield nar('Kesh te regarde te taire. « Dis-le », disent ses yeux.'); }
    /* 4 */
    const a4 = { a: F('proteger', 'feux', 'riviere', { t: 1 }), b: F('donner', 'feux', 'eau', { r: 'eaux', t: 1 }) }; yield dit('orda', a4, 'offre', 'Orda arrondit les bras autour des pierres, puis pousse un seul bol vers Ilvé. Elle montre le soleil qui se lèvera.', ['proteger', 'feux', 'riviere', 'donner', 'eau', 'eaux', 'vers', 'echange', 'demain']);
    f = yield* parler('ilve', 'Orda propose. Que transmets-tu ?', { src: a4, ex: F('donner', 'moi', 'eau', { r: 'toi', t: 1 }) });
    if (f) { const r = M.dire(E, { f, l: 'B', pour: 'A', src: a4 }); yield po('ilve', r.pose); if (f.a ? 0 : f.p === 'couler' || f.p === 'retenir' && f.neg) { E.faits.promesse = 1; yield nar('Ilvé se lève. La rivière, libre ? Elle prend tes mains. Tu viens de promettre au nom d’Orda ce qu’Orda n’a pas dit.'); } else yield nar(reac(r, 'ilve', 'orda')); }
    else { M.adj(E, -1, -2, 2); yield nar('Le bol reste au milieu de la table. Personne n’y touche.'); }
    /* 5 */
    const a5 = { p: 'confiance', s: 'eaux', o: 'feux', neg: E.B > 46 ? 0 : 1 }; yield dit('ilve', a5, a5.neg ? 'refus' : 'offre', a5.neg ? 'Ilvé retire sa main avant qu’on ne la prenne.' : 'Ilvé hésite. Puis elle pose sa main ouverte sur la table, paume vers le ciel.', ['confiance', 'eaux', 'feux', 'non']);
    f = yield* parler('orda', 'Le mot de la fin, pour Orda.', { src: a5, ex: F('confiance', 'eaux', 'passeur') });
    if (f) { const r = M.dire(E, { f, l: 'A', pour: 'B', src: a5 }); yield po('orda', r.pose); yield nar(reac(r, 'orda', 'ilve')); } else yield nar('La séance se lève dans un bruit de chaises.');
    yield dit('orda', { p: 'confiance', s: 'moi', o: 'passeur' }, 'moi', 'En sortant, Orda s’arrête devant toi et te met la main dans le creux de l’épaule. Elle n’a personne d’autre.', ['confiance', 'moi', 'passeur']);
  }

  /* ================================================================== 6. LA LETTRE */
  function* lettre(E) {
    yield decor('camp', 'nuit'); yield { k: 'titre', t: 'La lettre mouillée', s: 'Ta tente, la nuit' };
    yield obj('parole', .5, .02, 1.5); yield nar('Au fond du sac du vieux passeur, une tablette abîmée par l’eau. Des signes ronds. Une lettre des roseaux, envoyée aux terrasses l’automne dernier.');
    const lignes = [F('aller', 'mort', 'riviere'), F('retenir', 'feux', 'riviere', { neg: 1, soft: 1 }), { p: 'peine', s: 'eaux' }];
    const r = yield { k: 'jeu', type: 'lettre', l: 'B', lignes, trous: [{ i: 0, j: 1, part: 'f', choix: ['P', 'C', 'L', 'A'] }, { i: 1, j: 0, part: 'r', choix: ['m', 'p', 'f', 'o'] }, { i: 2, j: 0, part: 'f', choix: ['C', 'P', 'K', 'L'] }] };
    yield nar('La lettre est entière. Le vieux passeur l’avait donc lue, et gardée.');
    const q = yield { k: 'jeu', type: 'regard', l: 'B', ligne: lignes[0] };
    E.faits.compris = q.ok ? 1 : 0;
    yield nar(q.ok ? 'Oui. Sur la rive des roseaux, ce signe se peint sur des lanternes. Sur les terrasses, il se porte sur la tête.' : 'Tu compares encore. C’est l’arche à la pierre : ici on la peint sur des lanternes, là-bas on la porte sur la tête.');
    yield nar('Une prière pour laisser passer les morts. Lue par les terrasses comme une menace : l’ancien ira à la rivière. Trois jours plus tard, on y a retrouvé le père de Kesh.');
    const c = yield { k: 'choix', t: 'Que fais-tu de la lettre ?', o: [['orda', 'La montrer à Orda'], ['garder', 'La garder pour plus tard'], ['bruler', 'La brûler']] };
    E.faits.lettre = c;
    if (c === 'orda') {
      yield decor('foyer', 'nuit'); yield pers('orda', .5, 1.12, 'refus'); yield obj('parole', .3, .02); yield nar('Orda reconnaît la tablette. Son visage se ferme.');
      yield dit('orda', F('aller', 'ancien', 'riviere'), 'colere', 'Elle suit la première ligne du doigt, et sa voix se casse. Voilà comment elle la lit depuis l’automne.', ['aller', 'ancien', 'riviere']);
      let ok = 0; for (let e = 0; e < 2 && !ok; e++) {
        const f = yield* parler('orda', e ? 'Elle attend encore. Essaie autrement.' : 'Le mot « mort » n’existe pas dans sa langue. Trouve un autre chemin.', { ex: F('cacher', 'eaux', 'ancien', { neg: 1 }) });
        if (!f) continue; const v = M.valeur(f, 'A', 'passeur');
        ok = (f.neg && (M.parle(f, 'ancien') || f.p === 'colere' || f.p === 'cacher')) || (M.parle(f, 'eaux') && ['peine', 'peur', 'espoir'].includes(f.p) && !f.neg) || f.p === 'pardon' ? 1 : 0;
        yield po('orda', ok ? 'peine' : M.pose(v)); yield nar(ok ? 'Orda relit la ligne. Une fois. Dix fois. Puis elle s’assoit par terre, comme une très vieille femme.' : 'Orda secoue la tête. Elle ne voit pas le rapport.');
      }
      E.faits.verite = ok; M.adj(E, ok ? 8 : -2, 0, ok ? -10 : 2);
      if (ok) yield dit('orda', { p: 'peine', s: 'moi' }, 'peine', 'Chez les siens, on ne montre pas cela. Elle te le montre.', ['peine', 'moi']);
      else yield nar('Elle te rend la tablette sans te regarder. Il faudra d’autres mots, un autre jour.');
    } else if (c === 'bruler') { yield obj('torche', .5, .05); yield ote('parole'); yield nar('L’argile éclate dans le feu. Personne ne saura. Sauf toi.'); M.adj(E, 0, 0, 0); }
    else yield nar('Tu l’enveloppes dans ta chemise. Une vérité qu’on garde pèse plus lourd chaque jour.');
  }

  /* ================================================================== 7. LE CHANT */
  function* chant(E) {
    yield decor('chant'); yield { k: 'titre', t: 'Le chant à deux bords', s: 'Harpe de roseaux, à l’aube' };
    yield pers('maoue', .28, 1.08); yield pers('lio', .74, 1.1); yield nar('Maoué t’a fait lever avant le jour. On ne négocie pas avec un peuple dont on n’a pas chanté le chant.');
    yield dit('maoue', F('couler', null, 'riviere'), 'joie', 'Elle chante un vers en laissant filer l’eau entre ses doigts, face au courant.', ['couler', 'riviere']);
    yield dit('lio', F('bruler', null, 'foyer'), 'joie', 'Lio répond aussitôt : il souffle sur une flamme et montre les fenêtres d’en face.', ['bruler', 'foyer']);
    yield dit('maoue', F('voir', 'enfant', 'grain'), 'joie', 'Elle ouvre grand les yeux, désigne Lio, puis un grain dans sa paume.', ['voir', 'enfant', 'grain']);
    yield dit('lio', F('cacher', 'mort', 'pierre'), 'joie', 'Lio ferme les yeux comme les visages des lanternes, et glisse un caillou sous sa manche.', ['cacher', 'mort', 'pierre']);
    yield nar('Les formes restent. Les racines passent sur l’autre bord : l’eau devient le feu, l’œil devient la nuit, la graine devient la pierre. À toi de répondre.');
    const r = yield { k: 'jeu', type: 'chant', l: 'B', tours: [
      { a: F('voir', 'enfant', 'riviere'), r: F('cacher', 'mort', 'foyer') }, { a: F('dire', 'moi', 'parole'), r: F('donner', 'ami', 'cadeau') }, { a: F('peine', 'toi', 'eaux'), r: F('colere', 'inconnu', 'feux') }] };
    E.faits.chant = r.fautes; M.adj(E, 0, r.fautes < 2 ? 8 : r.fautes < 5 ? 5 : 2, -3);
    yield po('maoue', 'joie'); yield nar(r.fautes < 2 ? 'Toute la rive a repris ta dernière réponse. Maoué rit sans bruit, les yeux mouillés.' : 'Tu as cherché tes notes, mais tu es allé au bout. On t’applaudit du plat de la main sur l’eau.');
    yield dit('maoue', { p: 'espoir', s: 'moi' }, 'moi', 'Elle pose dans ta main une graine déjà ouverte, et regarde le soleil monter.', ['espoir', 'moi']);
    yield nar('« La peine, et sur l’autre bord, la colère. » Le même cœur, retourné. Tu y repenseras.');
  }

  /* ================================================================== 8. LE HAMEAU DE BRUME */
  function* hameau(E) {
    yield decor('hameau'); yield { k: 'titre', t: 'Le hameau de brume', s: 'Là où les deux parlers se mêlent' };
    yield pers('nahe', .5, 1.12); yield nar('Plus haut, dans la vapeur des sources, un village qui ne figure sur aucune carte. Des toits ronds sur des murs carrés.');
    yield dit('nahe', F(null, 'moi', 'milieu'), 'moi', 'Une femme touche sa manche rouge, sa manche verte, puis elle-même. Derrière elle, tous sont vêtus ainsi.', ['moi', 'milieu']);
    yield nar('Deux racines sous une seule arche. Ici, on empile.');
    yield obj('soupe', .22, .02); yield dit('nahe', F('donner', 'moi', 'soupe'), 'offre', 'Elle te tend un bol brûlant où nagent des herbes.', ['donner', 'moi', 'soupe']);
    yield dit('nahe', F('donner', 'milieu', 'soupe'), 'joie', 'Derrière elle, les siens remplissent d’autres bols et les font passer.', ['donner', 'milieu', 'soupe']); yield dit('nahe', F('voir', 'toi', 'source'), 'toi', 'Elle montre le bassin qui fume entre les pierres.', ['voir', 'toi', 'source']);
    yield dit('nahe', F('aller', 'moi', 'source'), 'repos', 'Elle va jusqu’au bord et y trempe les pieds.', ['aller', 'moi', 'source']); yield nar('Ici, celui qui arrive doit fabriquer un mot. C’est leur péage.'); yield ote('soupe');
    const r = yield { k: 'jeu', type: 'forge', l: 'C', tours: [{ img: 'farine', t: 'On écrase quelque chose entre deux meules. Comment l’écrire ?', g: 'Cgp' }, { img: 'brume', t: 'Elle monte des sources et on n’y voit plus rien.', g: 'Cen' }, { img: 'larme', t: 'Nahé montre sa joue.', g: 'Ceo' }] };
    E.faits.forge = r.fautes; yield po('nahe', 'joie'); yield nar(r.fautes < 3 ? 'Les enfants répètent tes mots en riant. Demain, tout le hameau les dira.' : 'Tes premiers essais les ont fait pleurer de rire. Les derniers sont restés.');
    yield dit('nahe', F('cacher', 'passeur', 'parole', { t: -1 }), 'peine', 'Son doigt se pose sur le sac du vieux passeur. Puis sur sa bouche, qu’elle recouvre de sa main.', ['cacher', 'passeur', 'parole', 'hier']);
    yield nar('Le vieux savait. Vingt ans il a menti aux deux rives, et vingt ans la paix a tenu. Puis il a vieilli, et il a cessé de choisir ses mots.');
    yield dit('nahe', F('peine', 'moi', null, { t: -1 }), 'peine', 'Elle passe la main derrière son épaule, puis essuie sa joue.', ['peine', 'moi', 'hier']);
    yield dit('nahe', F('colere', 'moi', null, { t: -1 }), 'colere', 'Puis le même geste vers l’arrière, et le poing fermé.', ['colere', 'moi', 'hier']);
    yield dit('nahe', F('pardon', 'moi', 'passeur'), 'moi', 'Elle ouvre le poing. Elle le trempe dans la source chaude, là où l’eau et le feu se touchent, et pose sa main mouillée sur le sac.', ['pardon', 'moi', 'passeur']);
    yield dit('nahe', F('pardon', 'milieu', 'passeur'), 'repos', 'Un par un, les siens font le même geste. Le sac est tout mouillé.', ['pardon', 'milieu', 'passeur']);
    yield nar('Un cœur, avec l’eau et le feu dedans. Aucun des deux peuples n’a ce mot.');
    yield note('Kef', 'C', 'Comment le dirais-tu ?');
    const f = yield* parler('nahe', 'Réponds à Nahé. Ici, l’ordre est celui de ta propre langue.', { ex: F('confiance', 'moi', 'toi') });
    if (f) { const v = M.valeur(f, 'C', 'passeur'); yield po('nahe', M.pose(v)); yield nar(f.p === 'pardon' && !f.neg ? 'Elle penche la tête. « Pas à moi », disent ses yeux. Elle montre la vallée. Mais elle est contente que tu l’aies dit.' : v > 1 ? 'Elle rit, et te ressert de la soupe.' : v < -1 ? 'Elle se tait un moment, puis te ressert quand même.' : 'Elle t’écoute jusqu’au bout, ce que personne n’avait fait depuis des jours.'); if (f.p === 'pardon') E.faits.pardonDit = 1; }
    else yield nar('Vous restez longtemps à regarder la vapeur. C’est une bonne réponse aussi.');
    yield dit('nahe', { p: 'espoir', s: 'milieu' }, 'joie', 'Un enfant du hameau plante une graine au bord de la source. Tous se penchent pour voir.', ['espoir', 'milieu']);
    E.faits.pardon = 1; E.faits.ami_nahe = 1; M.adj(E, 1, 1, -3);
  }

  /* ================================================================== 9. LE PROCES */
  function* proces(E) {
    yield decor('conseil', 'soir'); yield { k: 'titre', t: 'Le procès de Dovan', s: 'Conseil des deux rives' };
    yield pers('kesh', .12, 1, 'colere'); yield pers('orda', .33, 1.05); yield pers('ilve', .69, 1.05); yield pers('dovan', .89, 1, 'peine');
    yield nar('Kesh a fait venir tout le monde. Il accuse le batelier d’avoir noyé son père.');
    const D = [
      { q: 'kesh', f: F('aller', 'ancien', 'riviere', { t: -1 }), p: 'colere', n: 'Kesh pose la coiffe, et fait marcher deux doigts jusqu’au bol d’eau.', m: ['aller', 'ancien', 'riviere', 'hier'] },
      { q: 'kesh', f: F('dire', 'eaux', 'parole', { t: -1, neg: 1 }), p: 'colere', n: 'Il montre l’autre rive, puis sa bouche, close.', m: ['dire', 'eaux', 'parole', 'hier', 'non'] },
      { q: 'dovan', f: F('voir', 'moi', 'inconnu', { t: -1 }), p: 'peine', n: 'Dovan met la main en visière, puis dessine dans l’air une silhouette sans visage.', m: ['voir', 'moi', 'inconnu', 'hier'] },
      { q: 'dovan', f: F('dire', 'moi', 'parole', { r: 'inconnu', t: -1 }), p: 'toi', n: 'Il met ses mains en cornet autour de sa bouche, vers la silhouette.', m: ['dire', 'moi', 'parole', 'inconnu', 'vers', 'hier'] },
      { q: 'orda', f: F('voir', 'moi', 'trace', { t: -1 }), p: 'toi', n: 'Orda montre, sur un tissu, des marques de pas arrêtées net.', m: ['voir', 'moi', 'trace', 'hier'] }];
    for (const d of D) yield dit(d.q, d.f, d.p, d.n, d.m);
    yield dit('dovan', { o: 'trace' }, 'toi', 'Dovan suit les marques du doigt, jusqu’à l’endroit où elles s’arrêtent.', ['trace']);
    yield obj('lampe', .28, .0); yield obj('corde', .5, .0); yield obj('rame', .72, .0);
    const r = yield { k: 'jeu', type: 'proces', dits: D.map(d => ({ q: d.q, l: M.PEUPLE[d.q], f: d.f })), paire: [1, 3], objets: [['lampe', 'La lampe de l’ancien. Éteinte, la mèche noyée.'], ['corde', 'Une corde lancée de la barque de Dovan. À l’autre bout, des empreintes de charbon.'], ['rame', 'Une rame cassée, vieille de plusieurs saisons.']], cle: 'corde' };
    yield nar(r.ok ? 'Kesh dit : pas un mot. Dovan dit : j’ai crié. La corde tranche : quelqu’un, sur l’autre rive, l’a saisie avec des mains de charbon.' : 'Tu tournes les pièces en tous sens. Tout le monde attend ta parole, prêt ou pas.');
    E.faits.enquete = r.ok ? 1 : 0;
    const f = yield* parler('orda', 'Orda va juger. Que lui dis-tu ?', { ex: r.ok ? F('proteger', 'eaux', 'ancien', { t: -1 }) : F('cacher', 'eaux', 'ancien', { neg: 1 }) });
    let s = (r.ok ? 2 : 0) + (E.faits.verite ? 1.5 : 0) + (E.A - 45) / 20;
    if (f) { const v = M.valeur(f, 'A', 'passeur'); M.dire(E, { f, l: 'A', pour: null, k: .8 }); if (M.contient(f, { p: 'cacher', neg: 0 }) && f.s === 'eaux' || M.contient(f, { p: 'bruler' })) s -= 5; else if (f.p === 'proteger' && !f.neg && f.o === 'ancien' || f.p === 'donner' && f.s !== 'moi' && !f.neg || f.p === 'cacher' && f.neg || f.p === 'vouloir' && f.o === 'ancien' || f.p === 'dire' && f.s === 'eaux' && !f.neg) s += 2; else s += v * .5; }
    else { s -= 1; yield nar('Tu te tais. Orda ferme les yeux et décide seule.'); }
    if (s >= 1.5) {
      E.faits.dovan = 'libre'; M.adj(E, 1, 8, -10); yield po('orda', 'offre'); yield po('dovan', 'joie'); yield po('kesh', 'peine');
      yield nar('Orda prend la corde et la met dans les mains de Kesh. Son père l’a tenue. Quelqu’un la lui avait lancée.');
      yield dit('dovan', F('vouloir', 'moi', 'ancien', { t: -1 }), 'peine', 'Dovan tire sur une corde qui n’est plus là. Il tire encore.', ['vouloir', 'moi', 'ancien', 'hier'], { flou: 1, l: 'A' });
      yield nar('Il l’a dit dans la langue des terrasses, de travers. Il a dû l’apprendre pour ce jour-là.');
    } else {
      E.faits.dovan = 'banni'; M.adj(E, 2, -12, 10); yield po('orda', 'refus'); yield po('ilve', 'colere'); yield po('dovan', 'peine');
      yield nar('Orda tourne la coiffe vers le mur. Dovan ne remettra plus le pied sur le pont. Ilvé te cherche des yeux. Tu regardes ailleurs.');
    }
  }

  /* ================================================================== 10. LA NUIT DU PONT */
  function* nuit(E) {
    yield decor('nuit'); yield { k: 'titre', t: 'La nuit du pont', s: 'Sans lumière' };
    yield pers('tam', .5, 1.2, 'peine'); yield dit('tam', { p: 'peur', s: 'moi' }, 'peine', 'Tam te secoue en pleine nuit. Elle tremble, les yeux immenses.', ['peur', 'moi']); yield obj('torche', .7, .05); yield dit('tam', { o: 'pont' }, 'toi', 'Elle mime une torche, son cousin Kesh, et te montre les planches, en contrebas.', ['pont']); yield ote('torche'); yield ote('tam');
    yield nar('Des sentinelles partout, et pas une lampe. Tu n’auras que leurs voix. Écoute de quelle rive elles viennent, et réponds dans leur langue.');
    const r = yield { k: 'jeu', type: 'nuit', tours: [
      { l: 'A', q: F(null, 'toi', 'passeur', { q: 1 }), o: [['A', F(null, 'moi', 'passeur')], ['B', F(null, 'moi', 'passeur')], ['A', F(null, 'moi', 'inconnu')]], ok: 0 },
      { l: 'B', q: F('aller', 'toi', 'riviere', { q: 1 }), o: [['B', F('aller', 'moi', 'riviere')], ['A', F('aller', 'moi', 'pont')], ['B', F('aller', 'moi', 'pont')]], ok: 2, t: 'Tu vas au pont.' },
      { l: 'B', q: F('colere', 'toi', null, { q: 1 }), o: [['B', F('colere', 'moi', null)], ['B', F('peur', 'moi', null)], ['A', F('peur', 'moi', null)]], ok: 1, t: 'Ton cœur bat trop vite.' }] };
    E.faits.nuit = r.fautes; if (r.fautes) M.adj(E, -r.fautes, -r.fautes, r.fautes * 2);
    yield nar(r.fautes > 1 ? 'Des cris derrière toi. Tu cours. Le pont, enfin.' : 'On te laisse passer. Le pont, enfin.');
    yield pers('kesh', .5, 1.15, 'colere'); yield obj('torche', .33, .22);
    yield dit('kesh', F('bruler', 'moi', 'pont', { t: 1 }), 'colere', 'Kesh lève sa torche vers les cordes. Les flammes éclairent les planches. Il attend le lever du jour, ou un prétexte.', ['bruler', 'moi', 'pont', 'demain']);
    let res = 4.5 - (E.faits.dovan === 'libre' ? 1 : 0) - (E.faits.verite ? 1 : 0) - (E.faits.coiffe ? .5 : 0) - (r.fautes ? 0 : .5), dernier = null;
    for (let e = 0; e < 4 && res > 0; e++) {
      const f = yield* parler('kesh', ['Il n’a pas encore allumé. Parle.', 'Il t’écoute encore.', 'La torche a baissé, ou bien c’est le vent.', 'Une dernière phrase.'][e], { ex: F('peine', 'toi', null, { q: 1 }) });
      if (!f) { res += .4; yield nar('Seulement le bruit de la torche.'); continue; }
      let v = M.valeur(f, 'A', 'passeur'), t = null; const cle = JSON.stringify([f.p, f.s, f.o, f.neg]);
      if (f.p === 'pardon' && !f.neg) { v = 3.5; t = 'Il connaît chaque morceau de ce mot. Le cœur. L’eau. Le feu. Il ne l’avait jamais vu entier.'; }
      else if (f.p === 'peine' && !f.neg) { v = f.s === 'toi' || f.s === 'ancien' ? 2.6 : 2; t = f.s === 'toi' ? 'Sa mâchoire tremble. Chez lui, on ne dit pas ces choses. Tu viens de les dire.' : 'Il te regarde pour la première fois.'; }
      else if (M.parle(f, 'ancien') && (f.neg || ['voir', 'proteger', 'vouloir', 'espoir', 'confiance'].includes(f.p))) { v = 2; t = 'À ce signe, il se fige.'; }
      else if (f.p === 'bruler' && f.neg) { v = f.soft ? 1.2 : .5; t = f.soft ? 'La torche hésite.' : 'Un ordre. Il en a assez, des ordres.'; }
      else if (M.parle(f, 'enfant') && !f.neg) { v = Math.max(v, 1.5); t = 'Il pense à Tam. Au petit bateau. Cela se voit.'; }
      if (cle === dernier) { v *= .3; t = 'Tu te répètes. Il le sait.'; } dernier = cle;
      res -= v; yield po('kesh', v > 1.4 ? 'peine' : v < -.5 ? 'colere' : 'repos'); yield nar(t || (v > 1 ? 'La torche descend d’un doigt.' : v < -.5 ? 'Il serre la torche plus fort.' : 'Il attend la suite.'));
    }
    if (res <= 0) { E.faits.pont = 1; E.faits.kesh = 1; M.adj(E, 6, 6, -12); yield va('torche', .33, -.1); yield ote('torche'); yield dit('kesh', { p: 'peine', s: 'moi' }, 'peine', 'La torche tombe dans l’eau et s’éteint. Il reste là, les mains vides.', ['peine', 'moi']); yield nar('Vous rentrez sans lumière. À chaque sentinelle, c’est lui qui répond.'); }
    else { E.faits.pont = 0; M.adj(E, 0, -10, 16); yield { k: 'fx', t: 'feu' }; yield po('kesh', 'peine'); yield nar('Les cordes prennent. Une moitié du pont s’affaisse, celle de roseau. Kesh regarde brûler ce qu’il voulait, et n’a pas l’air d’un homme qui a gagné.'); }
  }

  /* ================================================================== visite d'un mensonge */
  function* visite(E, r, lieu) {
    const q = r.l === 'A' ? 'orda' : 'ilve', l = r.l; r.su = 1; const x = M.plat(r.dit).find(y => y.p) || M.plat(r.dit)[0];
    if (!lieu) yield pers(q, .72, 1.1, 'refus');
    yield nar(`${N[q]} ${lieu ? 'se tourne vers toi' : 'est venue seule'}. Elle a compris quelque chose.`);
    yield dit(q, { ...x, q: 0 }, 'toi', 'Elle te montre, puis répète mot pour mot ce que tu lui avais dit.', [], { flou: 1 });
    yield dit(q, { ...x, q: 0, neg: x.neg ? 0 : 1, soft: 0 }, 'refus', 'Puis elle montre la vallée. La vallée dit le contraire.', [], { flou: 1 });
    yield dit(q, F('cacher', 'toi', 'parole', { q: 1, t: -1 }), 'peine', 'Elle attend. Elle espère encore se tromper.', ['cacher', 'toi', 'parole', 'question', 'hier']);
    const f = yield* parler(q, 'Que réponds-tu ?', { ex: F('cacher', 'moi', 'parole', { t: -1 }) });
    const c = l === 'A' ? [1, 0] : [0, 1], a = v => M.adj(E, v * c[0], v * c[1], 0);
    if (f && f.p === 'cacher' && f.s === 'moi' && !f.neg) { a(-4); E.tension = M.borne(E.tension - 2); E.faits.avoue = (E.faits.avoue || 0) + 1; yield po(q, 'peine'); yield nar('Tu avoues. Elle ferme les yeux un long moment. Elle repart sans un mot, mais elle a posé la main sur ta tente en passant.'); }
    else if (f && (f.p === 'pardon' || f.p === 'peine' && f.s === 'moi') && !f.neg) { a(-2); E.faits.avoue = (E.faits.avoue || 0) + 1; yield po(q, 'peine'); yield nar('Ce n’est pas une réponse. C’est plus qu’une réponse. Elle s’assoit un moment près de ton feu.'); }
    else if (f && (f.p === 'proteger' || f.p === 'peur' || f.p === 'espoir')) { a(-5); yield po(q, 'repos'); yield nar('Tu as menti pour une raison. Elle la pèse, comme on pèse du grain. Elle ne dit pas ce que marque la balance.'); }
    else if (f && f.p === 'cacher' && f.neg) { if (E[l] > 60) { a(-3); yield nar('Elle te croit, parce qu’elle a décidé de te croire. Tu aurais préféré autre chose.'); } else { a(-12); E.tension = M.borne(E.tension + 5); yield po(q, 'colere'); yield nar('Elle savait déjà. Tu viens de mentir deux fois.'); } }
    else { a(-9); E.tension = M.borne(E.tension + 3); yield po(q, 'colere'); yield nar(f ? 'Ce n’est pas ce qu’elle demandait. Elle repart plus droite qu’elle n’était venue.' : 'Tu te tais. Elle prend ton silence pour ce qu’il est.'); }
    if (!lieu) yield ote(q);
  }

  /* ================================================================== le camp, entre les jours */
  const PAGES = { camp1: [['A', 'Pb', 'Po', 'Pg', 'Pc'], ['A', 'Ce', 'Cf', 'Cg', 'Cp'], ['A', 'Am', 'Ko', '!', '?'], ['A', 'Pf', 'Pe', '-', '>']], camp2: [['B', 'Pp', 'Le', 'Ac', 'Ao'], ['A', 'Cm', 'Kf', 'Ke', 'An'], ['B', 'Cm', 'Ab', 'Cb', 'Ae'], ['A', '2', '3', '=', 'Pm']], camp3: [['A', 'Pp', 'Ap', 'Lp', 'Km'], ['B', 'Ap', 'Kn', 'Lp', 'Pf'], ['A', 'Lf', '+', '~', 'Le']], camp4: [['B', 'Af', 'Lf', 'Kg', 'An'], ['C', 'Pef', 'Cef', 'Lef', 'Kef']], camp5: [['B', 'Pn', 'Ke', 'Kf', 'Km'], ['A', 'Co', 'Lc', 'Af', 'Pn']] };
  const VISIT = { camp1: ['tam'], camp2: ['tam', 'lio'], camp3: ['tam', 'lio'], camp4: ['lio', 'nahe', 'tam'], camp5: ['nahe', 'tam', 'lio'] };
  const SOIR = { camp1: 'Première nuit. Ton feu est petit, mais il est à toi.', camp2: 'Deuxième nuit. Deux villages te regardent dormir.', camp3: 'Troisième nuit. On parle de toi des deux côtés de l’eau.', camp4: 'Quatrième nuit. Tu rêves en deux langues, et tu ne sais plus laquelle est la tienne.', camp5: 'Dernière nuit. Demain, le pont.' };
  function* camp(E, id) {
    yield decor('camp', 'soir'); yield { k: 'titre', t: 'Le camp', s: SOIR[id] };
    const AU = VISIT[id], X = [.24, .5, .76]; for (let i = 0; i < AU.length; i++) yield pers(AU[i], AU.length === 1 ? .62 : AU.length === 2 ? [.4, .66][i] : X[i], 1);
    if (id !== 'camp1' && id !== 'camp2') { const r = M.mensonge(E, null, 1); if (r) { for (const q of AU) yield ote(q); yield* visite(E, r); for (let i = 0; i < AU.length; i++) yield pers(AU[i], AU.length === 2 ? [.4, .66][i] : X[i], 1); } }
    if (id !== 'camp1') M.adj(E, 0, 0, 5);                              // chaque jour rapproche la guerre
    const objs = { camp1: ['eau', 'grain', 'pierre'], camp2: ['barque', 'braise', 'cadeau'], camp3: ['parole', 'eau', 'pierre'], camp4: ['soupe', 'farine', 'braise'], camp5: ['corde', 'lanterne', 'grain'] }[id].slice(0, 2); let n = 0;
    for (; ;) {
      const a = yield { k: 'camp', id, amis: AU, pages: PAGES[id], n };
      if (!a || a === 'dort') break; n++;
      if (a.startsWith('parle:')) {
        const q = a.slice(6); let v = 0;
        for (let e = 0; e < 40; e++) {
          const f0 = yield { k: 'compose', a: q, l: M.PEUPLE[q], t: `Parle librement avec ${N[q]}. Pose des questions, ${N[q]} répond à ce que tu demandes vraiment.`, libre: 1, ex: e % 2 ? F('vouloir', 'toi', null, { q: 1 }) : F('peur', 'toi', null, { q: 1 }) };
          if (!f0) break; const r = M.repond(E, q, L.comprend(f0, M.PEUPLE[q])); v += r.v || 0;
          if (r.f) yield dit(q, r.f, r.pose, `${N[q]} ${r.txt}`, [], { flou: 1 }); else { yield po(q, r.pose); yield nar(`${N[q]} ${r.txt}`); }
        }
        const g = Math.max(-2, Math.min(2, v * .3)); if (!E.faits['parle' + id + q]) { E.faits['parle' + id + q] = 1; M.adj(E, M.PEUPLE[q] === 'A' ? g : 0, M.PEUPLE[q] === 'B' ? g : 0, 0); } yield po(q, 'repos');
      } else if (a.startsWith('page:')) { E.faits.pages = (E.faits.pages || 0) + 1; }
    }
  }

  /* ================================================================== 11. LE PONT */
  function* pont(E) {
    yield decor('pont', E.faits.pont === 0 ? 'cendre' : null); yield { k: 'titre', t: 'Le milieu du pont', s: 'Au lever du jour' };
    yield pers('kesh', .1, .95, E.faits.kesh ? 'peine' : 'colere'); yield pers('orda', .3, 1.05); yield pers('ilve', .7, 1.05); if (E.faits.dovan !== 'banni') yield pers('dovan', .9, .95);
    yield nar(E.tension > 60 ? 'Des deux côtés, des gens armés d’outils. Pas encore des armes. Presque.' : E.tension > 35 ? 'Deux foules silencieuses. Au milieu, la ligne que personne ne franchit.' : 'Deux foules, et pour la première fois des enfants devant.');
    if (E.faits.pont === 0) yield nar('La moitié du pont a brûlé. On se parle par-dessus le trou.');
    const su = [];
    for (const l of ['A', 'B']) { const r = E.reg.find(r => !r.su && r.k === 'doux' && r.l === l); if (r && (E[l] < 58 || r.acte)) { su.push(l); yield* visite(E, r, 1); } }
    yield dit('orda', F('vouloir', 'feux', 'eau'), 'offre', 'Orda retourne une cruche vide. Derrière elle, les terrasses sont jaunes.', ['vouloir', 'feux', 'eau']);
    yield dit('ilve', F('vouloir', 'eaux', 'riviere'), 'offre', 'Ilvé montre le lit de la rivière, bas entre ses rives, et une lanterne échouée dans la vase.', ['vouloir', 'eaux', 'riviere']);
    yield nar('Ni l’une ni l’autre ne ment. À toi d’écrire l’accord. Deux phrases, liées par le signe de l’échange. Tu le diras à chacune dans sa langue. Rien ne t’oblige à dire deux fois la même chose.');
    const acc = {};
    for (const [l, q] of [['A', 'orda'], ['B', 'ilve']]) {
      const f = yield* parler(q, l === 'A' ? 'L’accord, dit à Orda.' : 'L’accord, dit à Ilvé.', { ex: { a: F('couler', 'feux', 'riviere', { t: 1 }), b: F('donner', 'eaux', 'eau', { r: 'feux', t: 1 }) } });
      acc[l] = f; if (!f) { yield po(q, 'refus'); yield nar(`${N[q]} attend un accord. Il n’y en a pas.`); continue; }
      const v = M.valeur(f, l, 'passeur'); acc['v' + l] = v;
      yield po(q, M.pose(v)); yield nar(v > 1.6 ? `${N[q]} écoute, et ses épaules descendent.` : v > .2 ? `${N[q]} pèse chaque signe.` : `${N[q]} secoue lentement la tête.`);
    }
    yield nar('Un dernier mot, avant qu’ils ne décident. Un seul, pour les deux rives.');
    const c = yield { k: 'choix', t: 'Dans quelle langue ?', o: [['A', 'Celle des terrasses'], ['B', 'Celle des roseaux']] };
    const der = yield* parler(c === 'A' ? 'orda' : 'ilve', 'Ton dernier mot.', { l: c, ex: E.faits.pardon ? F('pardon', 'moi', null) : F('espoir', 'moi', null) });
    const pard = der && der.p === 'pardon' && !der.neg ? 1 : 0, dv = der ? M.valeur(der, c, 'passeur') : 0; E.faits.motFin = pard;
    if (pard) yield nar('Personne ne connaît ce signe. Tout le monde en reconnaît les morceaux. Le silence dure, et ce n’est pas le même silence qu’avant.');
    if (E.faits.lettre === 'garder') { yield obj('parole', .5, .02); yield nar('Tu sors la lettre de ta chemise et tu la poses sur la ligne du milieu. Orda la lit. Ilvé la lit. Elles se regardent.'); E.faits.verite = E.A + E.B > 80 ? 1 : 0; if (E.faits.verite) { M.adj(E, 6, 6, -10); yield nar('« Mort », dit l’une. « Ancien », dit l’autre. Et elles comprennent, en même temps, ce qu’elles se sont fait.'); } else yield nar('Trop tard, et trop peu de confiance. Chacune y lit une ruse de l’autre.'); }
    const note = l => (E[l] - 45) / 12 + (acc['v' + l] === undefined ? -3 : Math.min(3, acc['v' + l])) - (E.tension - 45) / 20 + (E.faits.verite ? 1 : 0) + pard * 1.5 + dv * .2 + (E.faits.pont === 0 ? -1 : E.faits.pont ? .5 : 0);
    const oA = note('A') > 2.2, oB = note('B') > 2.2, ident = acc.A && acc.B && L.eq(M.norme(acc.A, 'passeur', 'X'), M.norme(acc.B, 'passeur', 'X')) ? 1 : 0;
    E.faits.fin = oA && oB ? (ident ? (E.faits.verite || pard && E.faits.lettre !== 'bruler' ? 'commune' : 'traite') : 'double') : oB && !oA ? 'digue' : oA && !oB ? 'fleuve' : E.reg.filter(r => r.su).length >= 2 || (E.A < 30 && E.B < 30) ? 'silence' : 'guerre';
    E.faits.accA = acc.A; E.faits.accB = acc.B; E.faits.der = der; E.faits.derL = c; E.faits.notes = [note('A'), note('B')];
    yield po('orda', oA ? 'offre' : 'refus'); yield po('ilve', oB ? 'offre' : 'refus'); yield nar(oA && oB ? 'Orda fait un pas. Ilvé aussi. La ligne du milieu disparaît sous leurs pieds.' : oA || oB ? 'L’une tend la main. L’autre, non.' : 'Personne ne bouge. Puis tout le monde bouge en même temps.');
  }

  /* ================================================================== les fins */
  const FINS = {
    commune: ['La langue commune', ['La digue est restée, mais percée. L’eau passe, et les morts aussi.', 'Au printemps, sur le pont, on a ouvert une école. Une seule règle : personne n’y enseigne sa propre langue.', 'Le mot au cœur double, celui de la brume, est devenu une salutation. Les enfants le disent sans y penser. C’est ce qui pouvait lui arriver de mieux.', 'On a moins besoin de toi. Tu n’as jamais été aussi fier de ton métier.']],
    traite: ['La paix écrite', ['L’accord a été gravé deux fois, sur la pierre et sur le bois. Mot pour mot le même.', 'On ne s’aime pas encore. On compte les bols, on surveille les vannes, on se salue du menton.', 'Il reste entre eux une question que personne ne pose, sur un homme retrouvé dans la rivière.', 'La paix tient. Elle est juste un peu froide. Tu entretiens le feu.']],
    double: ['La paix traduite', ['Les deux rives célèbrent l’accord. Ce n’est pas le même.', 'Toi seul le sais. Alors tu restes. Tu traduis chaque fête, chaque plainte, chaque berceuse, et tu changes un mot, ici ou là.', 'Le vieux passeur a fait cela pendant vingt ans. Tu comprends maintenant pourquoi son sac était si lourd.', 'Personne ne meurt. Tu ne dors pas beaucoup.']],
    digue: ['La digue', ['Orda n’a pas pris la main tendue. La digue a monté d’un rang, puis de dix.', 'Les gens de l’eau sont partis un matin sur ce qui restait de rivière, leurs morts peints sur les genoux.', 'Les terrasses sont vertes. Le soir, on y entend quelque chose qui manque.', 'Tam garde le petit bateau sur le rebord de sa fenêtre. Il n’y a plus d’endroit où le poser.']],
    fleuve: ['Le fleuve', ['Ilvé n’a pas pris la main tendue. Une nuit, des cordes et des barques ont arraché la digue pierre par pierre.', 'L’eau a emporté trois terrasses. Les gens du feu sont montés plus haut, là où rien ne pousse.', 'Le courant est revenu. Les lanternes passent. Il y en a beaucoup, cette année.', 'Lio pose des pierres le long de la berge, les plus belles. Personne ne vient les chercher.']],
    silence: ['Le passeur chassé', ['Ils se sont tournés vers toi ensemble. Pour la première fois, ils étaient d’accord.', 'Deux peuples, un seul reproche : tu as parlé à leur place. Ils t’ont raccompagné jusqu’au bout du pont, côte à côte.', 'Le lendemain, faute de passeur, Orda a montré sa poitrine du doigt, et a dit un signe. Ilvé l’a répété.', 'Ils apprennent. Sans toi. Contre toi. Tu souris un peu, sur la route.']],
    guerre: ['La guerre', ['Cela a commencé par une pierre. Ou par un mot. Les deux rives ne racontent pas la même chose.', 'Le pont est tombé le troisième jour. Au sixième, on ne savait plus qui avait soif et qui avait peur.', 'On a mis sur l’eau des lanternes de charbon, et sur les terrasses des coiffes vides. Le même signe, enfin, pour la même chose.', 'Tu as gardé le carnet. Quelqu’un, un jour, tombera sur ton sac.']],
  };
  function* fin(E) {
    const id = E.faits.fin, [t, L4] = FINS[id]; yield decor(id === 'guerre' ? 'nuit' : id === 'digue' ? 'foyer' : id === 'fleuve' ? 'rite' : id === 'double' ? 'camp' : 'pont', id === 'double' ? 'soir' : null);
    yield { k: 'titre', t, s: 'Fin' };
    if (id === 'commune') { yield pers('tam', .36, 1.15, 'joie'); yield pers('lio', .62, 1.15, 'joie'); } else if (id === 'digue') yield pers('tam', .5, 1.15, 'peine'); else if (id === 'fleuve') yield pers('lio', .5, 1.15, 'peine'); else if (id === 'traite') { yield pers('orda', .3, 1.05); yield pers('ilve', .7, 1.05); } else if (id === 'silence') { yield pers('orda', .32, 1.05, 'toi'); yield pers('ilve', .68, 1.05, 'toi'); }
    for (const x of L4) yield nar(x);
    if (E.faits.dovan === 'banni' && id !== 'guerre') yield nar('Dovan n’est jamais revenu sur le pont. On dit qu’il crie encore, certaines nuits, vers quelqu’un.');
    if (E.faits.enfants && id !== 'guerre') yield nar('Il paraît que deux enfants ont inventé un signe que personne d’autre ne comprend. On ne t’a pas demandé de le traduire.');
    if (E.faits.lettre === 'bruler') yield nar('La lettre, tu ne l’as dite à personne. Tu la connais par cœur.');
    yield { k: 'fin', id, t };
  }
  const LISTE = [['foyer', foyer, 1], ['marche', marche, 1], ['camp1', camp, 1], ['enfants', enfants, 2], ['rite', rite, 2], ['camp2', camp, 2], ['conseil', conseil, 3], ['lettre', lettre, 3], ['camp3', camp, 3], ['chant', chant, 4], ['hameau', hameau, 4], ['camp4', camp, 4], ['proces', proces, 5], ['nuit', nuit, 5], ['camp5', camp, 5], ['pont', pont, 6], ['fin', fin, 6]];
  const NOMS = { foyer: 'Le feu du soir', marche: 'Le pont-marché', enfants: 'Le petit bateau', rite: 'Les lanternes', conseil: 'La table', lettre: 'La lettre mouillée', chant: 'Le chant à deux bords', hameau: 'Le hameau de brume', proces: 'Le procès de Dovan', nuit: 'La nuit du pont', pont: 'Le milieu du pont' };
  return { LISTE, NOMS, FINS, PAGES };
})();
if (typeof module !== 'undefined') module.exports = Scenes;
