'use strict';
/* La langue : lexique, grammaire, generation, analyse, mise en francais, trace des signes.
   Aucune phrase du jeu n'existe ailleurs que comme structure {p,s,o,r,...} passee par ce moteur. */
const Langue = (() => {
  // cat : P quelqu'un, C chose, A geste, K coeur, L lieu, M marque
  const V = (inf, pr, fut, pp, x = {}) => ({ inf, pr: pr.split(','), fut, pp, ...x });
  const SENS = {
    moi: { cat: 'P', fr: 'moi', pr: 0 }, toi: { cat: 'P', fr: 'toi', pr: 1 },
    eaux: { cat: 'P', fr: 'gens du marais', def: 'les gens du marais', pl: 1 }, feux: { cat: 'P', fr: 'gens du four', def: 'les gens du four', pl: 1 },
    enfant: { cat: 'P', fr: 'enfant', def: 'l’enfant' }, ami: { cat: 'P', fr: 'ami', def: 'l’ami' },
    ancien: { cat: 'P', fr: 'ancien', def: 'l’ancien' }, mort: { cat: 'P', fr: 'morts', def: 'les morts', pl: 1 },
    passeur: { cat: 'P', fr: 'passeur', def: 'le passeur' }, inconnu: { cat: 'P', fr: 'inconnu', def: 'l’inconnu' },
    milieu: { cat: 'P', fr: 'gens du gué', def: 'les gens du gué', pl: 1 },
    eau: { cat: 'C', fr: 'eau', def: 'l’eau', par: 'de l’eau', u: 'mesures d’eau' }, braise: { cat: 'C', fr: 'braise', def: 'la braise', par: 'de la braise', u: 'braises' },
    grain: { cat: 'C', fr: 'grain', def: 'le grain', par: 'du grain', u: 'mesures de grain' }, pierre: { cat: 'C', fr: 'pierre', def: 'la pierre', par: 'une pierre', u: 'pierres' },
    parole: { cat: 'C', fr: 'parole', def: 'la parole', par: 'une parole', u: 'paroles' }, barque: { cat: 'C', fr: 'barque', def: 'la barque', par: 'une barque', u: 'barques' },
    dette: { cat: 'C', fr: 'dette', def: 'la dette', par: 'une dette', u: 'dettes' }, cadeau: { cat: 'C', fr: 'cadeau', def: 'le cadeau', par: 'un cadeau', u: 'cadeaux' },
    trace: { cat: 'C', fr: 'trace', def: 'la trace', par: 'une trace', u: 'traces' }, soupe: { cat: 'C', fr: 'soupe', def: 'la soupe', par: 'de la soupe', u: 'soupes' },
    farine: { cat: 'C', fr: 'farine', def: 'la farine', par: 'de la farine', u: 'mesures de farine' }, brume: { cat: 'C', fr: 'brume', def: 'la brume', par: 'de la brume', u: 'brumes' }, larme: { cat: 'C', fr: 'larme', def: 'la larme', par: 'une larme', u: 'larmes' },
    riviere: { cat: 'L', fr: 'rivière', def: 'la rivière', par: 'la rivière', u: 'rivières' }, foyer: { cat: 'L', fr: 'foyer', def: 'le foyer', par: 'un foyer', u: 'foyers' },
    pont: { cat: 'L', fr: 'pont', def: 'le pont', par: 'un pont', u: 'ponts' }, digue: { cat: 'L', fr: 'digue', def: 'la digue', par: 'une digue', u: 'digues' }, source: { cat: 'L', fr: 'source chaude', def: 'la source chaude', par: 'une source chaude', u: 'sources' },
    donner: { cat: 'A', fr: 'donner', v: V('donner', 'donne,donnes,donne,donnent', 'donner', 'donné', { part: 1 }) },
    dire: { cat: 'A', fr: 'dire', v: V('dire', 'dis,dis,dit,disent', 'dir', 'dit', { part: 1 }) },
    voir: { cat: 'A', fr: 'voir', v: V('voir', 'vois,vois,voit,voient', 'verr', 'vu') },
    aller: { cat: 'A', fr: 'aller', v: V('aller', 'vais,vas,va,vont', 'ir', 'allé', { etre: 1, prep: 'à' }) },
    couler: { cat: 'A', fr: 'laisser couler', v: V('laisser couler', 'laisse couler,laisses couler,laisse couler,laissent couler', 'laisser~ couler', 'laissé couler') },
    bruler: { cat: 'A', fr: 'brûler', v: V('brûler', 'brûle,brûles,brûle,brûlent', 'brûler', 'brûlé') },
    proteger: { cat: 'A', fr: 'protéger', v: V('protéger', 'protège,protèges,protège,protègent', 'protéger', 'protégé') },
    retenir: { cat: 'A', fr: 'retenir', v: V('retenir', 'retiens,retiens,retient,retiennent', 'retiendr', 'retenu') },
    cacher: { cat: 'A', fr: 'cacher', v: V('cacher', 'cache,caches,cache,cachent', 'cacher', 'caché') },
    colere: { cat: 'K', fr: 'colère', v: V('être en colère', 'suis en colère,es en colère,est en colère,sont en colère', 'ser~ en colère', 'été en colère', { prep: 'contre' }) },
    peine: { cat: 'K', fr: 'peine', v: V('avoir de la peine', 'ai de la peine,as de la peine,a de la peine,ont de la peine', 'aur~ de la peine', 'eu de la peine', { prep: 'pour' }) },
    confiance: { cat: 'K', fr: 'confiance', v: V('faire confiance', 'fais confiance,fais confiance,fait confiance,font confiance', 'fer~ confiance', 'fait confiance', { prep: 'à' }) },
    peur: { cat: 'K', fr: 'peur', v: V('avoir peur', 'ai peur,as peur,a peur,ont peur', 'aur~ peur', 'eu peur', { prep: 'de' }) },
    espoir: { cat: 'K', fr: 'espoir', v: V('espérer', 'espère,espères,espère,espèrent', 'espérer', 'espéré') },
    vouloir: { cat: 'K', fr: 'vouloir', v: V('vouloir', 'veux,veux,veut,veulent', 'voudr', 'voulu', { part: 1 }) },
    pardon: { cat: 'K', fr: 'pardon', v: V('pardonner', 'pardonne,pardonnes,pardonne,pardonnent', 'pardonner', 'pardonné', { prep: 'à' }) },
    // leurres : proposes dans le carnet, jamais vrais
    acheter: { cat: 'A', fr: 'acheter', lure: 1, v: V('acheter', 'achète,achètes,achète,achètent', 'achèter', 'acheté', { part: 1 }) },
    dormir: { cat: 'A', fr: 'dormir', lure: 1, v: V('dormir', 'dors,dors,dort,dorment', 'dormir', 'dormi') },
    froid: { cat: 'K', fr: 'froid', lure: 1, v: V('avoir froid', 'ai froid,as froid,a froid,ont froid', 'aur~ froid', 'eu froid', { prep: 'pour' }) },
    chef: { cat: 'P', fr: 'chef', def: 'le chef', lure: 1 }, arme: { cat: 'C', fr: 'arme', def: 'l’arme', par: 'une arme', u: 'armes', lure: 1 },
    montagne: { cat: 'L', fr: 'montagne', def: 'la montagne', par: 'la montagne', u: 'montagnes', lure: 1 },
    non: { cat: 'M', fr: 'non' }, hier: { cat: 'M', fr: 'hier' }, demain: { cat: 'M', fr: 'demain' }, question: { cat: 'M', fr: 'question' },
    doux: { cat: 'M', fr: 's’il te plaît' }, vers: { cat: 'M', fr: 'vers' }, deux: { cat: 'M', fr: 'deux' }, trois: { cat: 'M', fr: 'trois' }, echange: { cat: 'M', fr: 'en échange' },
  };
  const COMMUN = { Pb: 'moi', Po: 'toi', Pe: 'eaux', Pf: 'feux', Pg: 'enfant', Pm: 'ami', Pc: 'passeur', Pn: 'inconnu', Ce: 'eau', Cf: 'braise', Cg: 'grain', Cp: 'pierre', Cb: 'parole', Cc: 'barque', Co: 'trace',
    Am: 'donner', Ab: 'dire', Ao: 'voir', Ac: 'aller', Ae: 'couler', Af: 'bruler', An: 'cacher', Kf: 'colere', Ke: 'peine', Km: 'confiance', Kn: 'peur', Kg: 'espoir', Ko: 'vouloir', Lf: 'foyer', Le: 'riviere', Lc: 'pont', Lp: 'digue',
    '!': 'non', '-': 'hier', '+': 'demain', '?': 'question', '~': 'doux', '>': 'vers', '2': 'deux', '3': 'trois', '=': 'echange' };
  const COMP = { Pef: 'milieu', Cef: 'soupe', Cgp: 'farine', Cen: 'brume', Ceo: 'larme', Lef: 'source', Kef: 'pardon' };
  const LEX = { A: { ...COMMUN, Pp: 'ancien', Cm: 'dette', Ap: 'proteger' }, B: { ...COMMUN, Pp: 'mort', Cm: 'cadeau', Ap: 'retenir' } };
  LEX.C = { ...LEX.B, ...COMP, Pp: 'mort' };
  // les deux peuples decodent un compose inconnu par ses racines : seul « pardon » passe ainsi la frontiere
  LEX.A.Kef = LEX.B.Kef = 'pardon'; LEX.A.Pef = LEX.B.Pef = 'milieu';
  const INV = {}; for (const l in LEX) { INV[l] = {}; for (const g in LEX[l]) INV[l][LEX[l][g]] = g; }
  const FORMES = { P: 'quelqu’un', C: 'une chose', A: 'un geste', K: 'un cœur', L: 'un lieu' };
  const RACINES = { e: 'eau', f: 'feu', m: 'main', b: 'bouche', o: 'œil', c: 'chemin', g: 'graine', p: 'pierre', n: 'nuit' };
  const MARQ = ['!', '-', '+', '?', '~'];
  const hull = g => g[0], isPred = g => g[0] === 'A' || g[0] === 'K', isMark = g => !!LEX.A[g] && g.length === 1;

  /* ---------- generation : structure de sens -> suite de signes */
  const inv = (l, s) => { const g = INV[l][s]; if (!g) throw Error(`« ${s} » n'existe pas en ${l}`); return g; };
  function gen(f, l) {
    if (f.a) return [...gen(f.a, l), { g: '=', m: [] }, ...gen(f.b, l)];
    const T = (s, m = []) => s ? { g: inv(l, s), m } : null;
    const fl = []; if (f.neg) fl.push('!'); if (f.t < 0) fl.push('-'); if (f.t > 0) fl.push('+'); if (f.q) fl.push('?'); if (f.soft) fl.push('~');
    const nm = f.n > 1 ? [String(f.n)] : [];
    if (!f.p) { const s = T(f.s), o = T(f.o, [...nm, ...fl]); if (!o) s.m = fl; return (l === 'B' ? [o, s] : [s, o]).filter(Boolean); }
    const p = T(f.p, fl), s = T(f.s), o = T(f.o, nm), r = T(f.r, ['>']);
    return (l === 'A' ? [s, o, r, p] : l === 'B' ? [p, s, o, r] : [s, p, o, r]).filter(Boolean);
  }
  /* ---------- analyse : suite de signes -> structure (en signes). null si l'auditeur ne peut rien en faire */
  function parse(toks, l) {
    if (!toks.length) return null;
    const i = toks.findIndex(t => t.g === '=');
    if (i >= 0) { const a = parse(toks.slice(0, i), l), b = parse(toks.slice(i + 1), l); return a && b && !b.a ? { a, b, gauche: a.gauche || b.gauche } : null; }
    const pr = toks.filter(t => isPred(t.g)); if (pr.length > 1) return null;
    const P = pr[0], f = { p: P ? P.g : null, s: null, o: null, r: null, neg: 0, t: 0, q: 0, soft: 0, n: 1 };
    const rest = toks.filter(t => t !== P), rec = P ? rest.filter(t => t.m.includes('>')) : []; if (rec.length > 1) return null;
    if (rec[0]) f.r = rec[0].g;
    const x = rest.filter(t => t !== rec[0]); if (x.length > 2) return null;
    if (P) {
      if (x.length === 2) { f.s = x[0].g; f.o = x[1].g; if (hull(f.s) !== 'P' && hull(f.o) === 'P') { [f.s, f.o] = [f.o, f.s]; } }
      else if (x.length === 1) { if (hull(x[0].g) === 'P' || (P.g === 'Ac' && hull(x[0].g) === 'C')) f.s = x[0].g; else f.o = x[0].g; }
      else if (!f.r && !x.length && P.g[0] === 'A' && toks.length === 1) { /* geste seul : une consigne */ }
    } else {
      if (x.length === 2) { const [u, v] = l === 'B' ? [x[1], x[0]] : [x[0], x[1]]; f.s = u.g; f.o = v.g; if (hull(f.s) !== 'P' && hull(f.o) === 'P') [f.s, f.o] = [f.o, f.s]; }
      else if (hull(x[0].g) === 'P') f.s = x[0].g; else f.o = x[0].g;
    }
    for (const t of toks) for (const m of t.m) {
      if (m === '!') f.neg = 1; if (m === '-') f.t = -1; if (m === '+') f.t = 1; if (m === '?') f.q = 1; if (m === '~') f.soft = 1; if (m === '2' || m === '3') f.n = +m;
    }
    // « gauche » : compris, mais dans un ordre d'etranger
    const lx = {}; for (const k of ['p', 's', 'o', 'r']) lx[k] = f[k] && LEX[l][f[k]];
    let std = null; try { std = gen({ ...f, ...lx }, l).map(t => t.g).join(); } catch (e) { return null; }
    f.gauche = std !== toks.map(t => t.g).join() ? 1 : 0;
    return f;
  }
  /* ce que l'auditeur comprend vraiment ; look : signe -> sens (le lexique d'un peuple, ou les hypotheses du joueur) */
  function sens(f, look) {
    if (!f) return null; if (f.a) return { a: sens(f.a, look), b: sens(f.b, look), gauche: f.gauche };
    const g = { ...f }; for (const k of ['p', 's', 'o', 'r']) g[k] = f[k] ? look(f[k]) || null : null;
    return g;
  }
  const comprend = (toks, l) => { const f = parse(toks, l); return f && sens(f, g => LEX[l][g]); };

  /* ---------- mise en francais */
  const FUT = ['ai', 'as', 'a', 'ont'], AV = ['ai', 'as', 'a', 'ont'], ET = ['suis', 'es', 'est', 'sont'], SUJ = ['je', 'tu', '', ''], TR = '▢';
  const vow = s => /^[aeiouyéèêhà]/i.test(s);
  const contr = s => s.replace(/(^| )à les /, '$1aux ').replace(/(^| )à le /, '$1au ').replace(/(^| )de les /, '$1des ').replace(/(^| )de le /, '$1du ').replace(/(^| )de l’/, '$1de l’');
  const ton = s => !s ? TR : s.pr !== undefined ? s.fr : (s.def || s.fr);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function clause(f, look, raw) {
    const g = k => raw[k] ? SENS[look(raw[k])] || null : undefined;      // undefined : absent ; null : inconnu
    const mk = { non: 0, hier: 0, demain: 0, question: 0, doux: 0, deux: 0, trois: 0 }, inc = [];
    for (const [on, m] of [[raw.neg, '!'], [raw.t < 0, '-'], [raw.t > 0, '+'], [raw.q, '?'], [raw.soft, '~'], [raw.n === 2, '2'], [raw.n === 3, '3']]) if (on) { const h = look(m); if (h) mk[h] = 1; else inc.push(m); }
    const s = g('s'), o = g('o'), r = g('r'), p = g('p');
    const nb = mk.trois ? 'trois ' : mk.deux ? 'deux ' : '';
    const obj = (x, part, neg) => x === null ? TR : nb && x.u ? nb + x.u : x.pr !== undefined ? x.fr : x.cat === 'C' && part ? (neg ? (vow(x.fr) ? 'd’' : 'de ') + x.fr : x.par) : (x.def || x.fr);
    let out;
    if (raw.p) {
      const i = s && s.pr !== undefined ? s.pr : s && s.pl ? 3 : 2;
      if (p && p.v) {
        const v = p.v, tail = [];
        const fut = v.fut.includes('~') ? v.fut.split('~') : [v.fut, ''];
        let a, b = '';                                                    // a : conjugue, b : suite
        if (raw.s === null) { a = v.inf; }
        else if (mk.demain) { a = fut[0] + FUT[i]; b = fut[1]; }
        else if (mk.hier) { a = v.etre ? ET[i] : AV[i]; b = ' ' + v.pp + (v.etre && i === 3 ? 's' : ''); }
        else { const w = v.pr[i].split(' '); a = w[0]; b = w.length > 1 ? ' ' + w.slice(1).join(' ') : ''; }
        if (mk.non) b = b.replace(/^ de la /, ' de ');
        // pronoms : me / te
        let pro = '';
        const pron = x => x && x.pr === 0 ? 'me' : x && x.pr === 1 ? 'te' : '';
        if (raw.r && pron(r) && raw.s !== null) pro = pron(r); else if (raw.r) tail.push(contr('à ' + ton(r)));
        if (raw.o) {
          if (!v.prep && pron(o) && !pro && raw.s !== null) pro = pron(o);
          else tail.unshift(v.prep ? contr(v.prep + ' ' + (o === null ? TR : v.prep === 'à' && o.cat === 'P' && o.pr === undefined || o.pr === undefined ? (o.def || o.fr) : o.fr)) : obj(o, v.part, mk.non));
        }
        const el = (w, n) => vow(n) && /^(je|ne|me|te)$/.test(w) ? w[0] + '’' : w + ' ';
        let vb = (pro ? el(pro, a) : '') + a;
        if (raw.s === null) vb = mk.non ? 'ne pas ' + vb : vb;
        else if (mk.non) vb = el('ne', vb) + vb + ' pas';
        const sj = raw.s === null ? '' : s === null ? TR + ' ' : s.pr === 0 ? el('je', vb) : s.pr === 1 ? 'tu ' : (s.def || s.par || s.fr) + ' ';
        out = sj + vb + b + (tail.length ? ' ' + tail.join(' ') : '');
      } else {
        out = [s === undefined ? '' : ton(s), mk.non ? 'pas' : '', p ? p.fr : TR, o === undefined ? '' : obj(o, 1), r === undefined ? '' : contr('à ' + ton(r)), mk.hier ? '(hier)' : mk.demain ? '(demain)' : ''].filter(Boolean).join(' ');
      }
    } else {
      const no = mk.non ? 'pas ' : '';
      if (o && s && o.cat === 'P' && s.pr !== undefined) out = ['je ', 'tu '][s.pr] + (mk.non ? (s.pr ? 'n’es pas ' : 'ne suis pas ') : ['suis ', 'es '][s.pr]) + (o.def || o.fr);
      else { const oo = o === undefined ? '' : o === null ? no + TR : nb && o.u ? no + nb + o.u : mk.non ? 'pas ' + (vow(o.fr) ? 'd’' : 'de ') + o.fr : (o.par || o.def || o.fr); out = s === undefined ? oo : oo ? ton(s) + ' : ' + oo : (mk.non ? 'pas ' : '') + ton(s); }
      if (mk.demain) out += ', demain'; if (mk.hier) out += ', hier';
    }
    if (mk.doux) out += ', s’il te plaît';
    return { t: out, q: mk.question };
  }
  /* toks : signes ; look : signe -> sens ou null */
  function francais(toks, l, look) {
    const f = parse(toks, l);
    if (!f) return cap(toks.map(t => { const s = SENS[look(t.g)]; return s ? s.fr : TR; }).join(' · ')) + '…';
    if (f.a) { const a = clause(f.a, look, f.a), b = clause(f.b, look, f.b), e = look('='); return cap(a.t) + (e === 'echange' ? ' ; en échange, ' : e ? ' ; ' + SENS[e].fr + ', ' : ' ▢ ') + b.t + (a.q || b.q ? ' ?' : '.'); }
    const c = clause(f, look, f); return cap(c.t) + (c.q ? ' ?' : '.');
  }
  const vrai = l => g => LEX[l][g] || null;

  /* ---------- prononciation */
  const SON = { e: 'lou', f: 'ra', m: 'mo', b: 'ka', o: 'si', c: 'vé', g: 'ni', p: 'do', n: 'hun' }, SONB = { ...SON, f: 'la', b: 'ga', o: 'chi', p: 'zo' }, TETE = { P: 'a', C: 'é', A: 'i', K: 'ou', L: 'o' };
  const sonne = (g, l) => g === '=' ? 'hem' : TETE[g[0]] ? TETE[g[0]] + [...g.slice(1)].map(r => (l === 'A' ? SON : SONB)[r]).join('') : { '!': 'ma', '-': 'té', '+': 'ta', '?': 'hé', '~': 'chou', '>': 'na', 2: 'dja', 3: 'tri' }[g];
  const dit = (toks, l) => toks.map(t => sonne(t.g, l) + t.m.map(m => '-' + sonne(m, l)).join('')).join(' ');

  /* ---------- trace. Une meme idee des deux cotes, deux mains opposees. Chaque signe = la SORTE de mot + le SUJET, et chacun des deux est un dessin :
       sorte   quelqu'un : une tete (sur des epaules)   chose : posee sur un plateau   geste : va vers l'avant   coeur : garde au fond   lieu : sous un toit
       sujet   eau, feu, main, bouche (dents), oeil, chemin, graine qui leve, pierres empilees, nuit
     A, le four. Des tampons presses dans l'argile : des masses pleines, des angles, le sujet tantot en creux, tantot en relief. Jamais de courbe : elle s'ecaille a la cuisson.
     B, le marais. Au stylet sur une feuille : un seul trait souple, d'epaisseur constante. Jamais de droite : elle couperait les nervures.
     Trois signes du marais sont passes au four (EMPRUNT) : meme squelette, redresse, mais le sens a derive. Ce sont les faux amis.
     C, le gue. A la craie : le cadre du four, le trait du marais dedans. */
  const SORTE = {                                                           // m : masses ; b : la place du sujet ; s : -1 en creux, 1 en relief
    P: { m: [[36, -8, 64, -8, 64, 18, 36, 18], [16, 25, 84, 25, 98, 103, 2, 103]], b: [20, 36, 60, 58], s: -1 }, C: { m: [[0, 84, 100, 84, 84, 103, 16, 103]], b: [11, 0, 78, 76], s: 1 }, A: { m: [[-4, 2, 64, 2, 108, 50, 64, 98, -4, 98]], b: [6, 17, 70, 66], s: -1 },
    K: { m: [[-4, 42, 13, 42, 50, 82, 87, 42, 104, 42, 104, 54, 50, 108, -4, 54]], b: [21, -4, 58, 62], s: 1 }, L: { m: [[50, -10, 108, 31, -8, 31]], b: [11, 40, 78, 62], s: 1 },
  };
  const ZZ = y => ['~', 21, 0, y + 28, 18, y, 34, y + 28, 50, y, 66, y + 28, 82, y, 100, y + 28];
  const SUJET = {                                                           // polygone ; '~', largeur, points : bande ; '-' : retire de la masse
    e: [ZZ(12), ZZ(60)], f: [[50, -2, 68, 34, 84, 16, 102, 62, 80, 101, 20, 101, -2, 62, 16, 16, 32, 34], ['-', 50, 50, 67, 77, 50, 93, 33, 77]],
    m: [[0, 16, 17, 16, 17, 52, 27, 52, 27, 0, 45, 0, 45, 52, 55, 52, 55, 0, 73, 0, 73, 52, 83, 52, 83, 16, 100, 16, 100, 76, 74, 101, 26, 101, 0, 76]],
    b: [[0, 8, 100, 8, 100, 26, 83, 52, 67, 28, 50, 52, 33, 28, 17, 52, 0, 26], [0, 58, 18, 74, 82, 74, 100, 58, 100, 78, 80, 98, 20, 98, 0, 78]], o: [[-6, 50, 50, 4, 106, 50, 50, 96], ['-', 20, 50, 50, 25, 80, 50, 50, 75], [36, 50, 50, 38, 64, 50, 50, 62]],
    c: [[0, 72, 28, 72, 28, 38, 60, 38, 60, 4, 100, 4, 100, 30, 84, 30, 84, 64, 52, 64, 52, 98, 0, 98]], g: [[50, 42, 78, 71, 50, 101, 22, 71], [45, 38, 6, 32, -4, 0, 38, 8], [55, 38, 94, 32, 104, 0, 62, 8]],
    p: [[24, 2, 80, 6, 76, 44, 18, 44], [0, 56, 98, 54, 102, 98, 4, 100]], n: [[22, 2, 44, 26, 22, 50, 0, 26], [78, 2, 100, 26, 78, 50, 56, 26], [50, 52, 72, 76, 50, 100, 28, 76]],
  };
  const EMPRUNT = {                                                         // les signes du marais, redresses au tampon
    Pp: [[50, -14, 65, 0, 50, 14, 35, 0], ['-', 50, -5, 55, 0, 50, 5, 45, 0], [50, 14, 77, 36, 50, 58, 23, 36], ['-', 50, 27, 61, 36, 50, 45, 39, 36], [50, 56, 101, 80, 50, 105, -1, 80], ['-', 50, 69, 74, 80, 50, 92, 26, 80]],
    Cm: [['~', 15, 6, 62, 24, 18, 38, 52, 51, 6, 64, 52, 78, 18, 96, 62], ['~', 14, -2, 74, 24, 98, 76, 98, 102, 74]],
    Ap: [[36, 2, 63, 24, 36, 46, 9, 24], ['-', 36, 15, 47, 24, 36, 33, 25, 24], [36, 44, 80, 72, 36, 101, -8, 72], ['-', 36, 58, 57, 72, 36, 87, 15, 72], ['~', 15, 76, 0, 103, 50, 78, 102]],
  };
  const MQA = { '!': [[-2, 107, 102, 110, 102, 120, -2, 118]], '?': [[32, -27, 68, -27, 50, -12]], '~': [[-2, -12, 14, -27, 30, -12], [70, -12, 86, -27, 102, -12]], '>': [[34, 108, 66, 108, 50, 122]], 2: [[30, -27, 44, -27, 44, -13, 30, -13], [56, -27, 70, -27, 70, -13, 56, -13]], 3: [[17, -27, 31, -27, 31, -13, 17, -13], [43, -27, 57, -27, 57, -13, 43, -13], [69, -27, 83, -27, 83, -13, 69, -13]],
    '=': [[-2, 4, 74, 4, 74, 62, 32, 62, 32, 42, 54, 42, 54, 24, -2, 24], [102, 98, 26, 98, 26, 74, 88, 74, 88, 20, 102, 20]], '-': [[-15, 43, -2, 43, -2, 57, -15, 57]], '+': [[102, 43, 115, 43, 115, 57, 102, 57]] };
  const CADRE = {                                                           // le cadre du four, a la craie
    P: [[37, -8, 63, -8], [63, -8, 62, 14], [62, 14, 38, 15], [38, 15, 37, -8], [16, 26, 84, 25], [16, 26, 0, 100], [84, 25, 100, 100]], C: [[-2, 84, 102, 83], [-2, 84, 16, 102], [16, 102, 84, 102], [84, 102, 102, 83]], A: [[-4, 4, 66, 2], [66, 2, 106, 50], [106, 50, 66, 98], [66, 98, -4, 97]],
    K: [[-4, 48, 50, 106], [50, 106, 104, 48]], L: [[-8, 30, 50, -10], [50, -10, 108, 30]] }, DEDANS = { P: [20, 38, 60, 60], C: [12, 2, 76, 70], A: [2, 20, 76, 60], K: [18, -2, 64, 66], L: [12, 34, 76, 66] };
  const NOEUD = {
    e: [[2, 34, 12, 12, 28, 14, 42, 40, 58, 52, 74, 30, 88, 14, 98, 32], [14, 78, 28, 62, 46, 74, 62, 90, 84, 76, 88, 62]], f: [[48, 60, 58, 52, 52, 38, 36, 42, 28, 62, 42, 84, 68, 84, 84, 60, 74, 30, 54, 16, 58, 0]],
    m: [[4, 74, 4, 36, 16, 22, 27, 38, 30, 72, 34, 24, 50, 2, 65, 24, 67, 72, 73, 38, 86, 22, 97, 40, 90, 72]], b: [[22, 32, 8, 12, 4, 44, 22, 84, 56, 96, 90, 72, 96, 28, 80, 8, 74, 26], [54, 26, 42, 42, 54, 60]],
    o: [[56, 4, 84, 14, 98, 46, 80, 84, 46, 96, 12, 80, 3, 46, 20, 14, 50, 12, 70, 32], ['.', 48, 54, 12]], c: [[92, 22, 78, 2, 44, 2, 24, 22, 38, 44, 66, 54, 78, 76, 56, 98, 22, 96, 6, 76]],
    g: [[50, 98, 50, 66, 34, 34, 12, 26, 3, 46, 18, 58, 27, 44], [51, 74, 60, 34, 80, 6, 97, 18, 90, 38, 76, 30]], p: [[54, 44, 32, 36, 26, 16, 46, 2, 72, 10, 74, 32, 50, 46, 16, 58, 4, 80, 30, 98, 72, 96, 96, 76, 84, 54, 60, 48]],
    n: [[84, 4, 38, 4, 6, 36, 14, 76, 50, 98, 92, 84], [90, 34, 62, 26, 42, 44, 54, 66, 78, 62]],
  };
  const QUEUE = {
    P: [[50, -4, 60, 4, 56, 17, 44, 17, 40, 4, 50, -4]], C: [[4, 78, 20, 93, 52, 99, 82, 92, 97, 76]], A: [[78, 4, 98, 22, 101, 56, 88, 86, 58, 98]], K: [[50, 76, 63, 88, 58, 101, 42, 101, 37, 88, 50, 76]], L: [[6, 24, 2, 12, 26, 2, 62, 0, 96, 10, 100, 24]],
  }, CORPS = { P: [4, 28, 92, 70], C: [6, 0, 88, 66], A: [2, 14, 70, 70], K: [7, 0, 86, 68], L: [10, 28, 80, 70] };
  const f1 = v => Math.round(v * 10) / 10;
  const bande = (w, p) => { const n = p.length / 2, g = [], d = []; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), u = (q, r) => { const x = p[2 * r] - p[2 * q], y = p[2 * r + 1] - p[2 * q + 1], h = Math.hypot(x, y) || 1; return [-y / h, x / h]; }, n1 = i ? u(a, i) : u(i, b), n2 = i < n - 1 ? u(i, b) : n1; let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const k = w / Math.max(.7, mx * n1[0] + my * n1[1]) / 2; mx *= k; my *= k; g.push(p[2 * i] + mx, p[2 * i + 1] + my); d.unshift(p[2 * i] - mx, p[2 * i + 1] - my); } return g.concat(d); };
  /* une masse tourne dans un sens, un creux dans l'autre : le remplissage fait le reste. Un rien de travers a chaque coin : c'est taille a la main */
  const masse = (L_, bx, s) => L_.map(q => { let v = s; if (q[0] === '-') { v = -s; q = q.slice(1); } else if (q[0] === '~') q = bande(q[1], q.slice(2)); let ar = 0; const P = []; for (let i = 0; i < q.length; i += 2) { const h = Math.sin(q[i] * 12.9 + q[i + 1] * 7.3 + i) * 1.1; P.push([bx[0] + q[i] * bx[2] / 100 + h, bx[1] + q[i + 1] * bx[3] / 100 - h * .7]); } P.forEach((a, i) => { const b = P[(i + 1) % P.length]; ar += a[0] * b[1] - b[0] * a[1]; }); if (ar * v < 0) P.reverse(); return 'M' + P.map(a => f1(a[0]) + ' ' + f1(a[1])).join('L') + 'Z'; }).join('');
  function catmull(p) { const o = [], n = p.length / 2, fer = p[0] === p[2 * n - 2] && p[1] === p[2 * n - 1], P = i => { if (i < 0) i = fer ? n - 2 : 0; if (i >= n) i = fer ? 1 : n - 1; return [p[2 * i], p[2 * i + 1]]; };
    for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; for (let k = 0; k < 7; k++) { const t = k / 7, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push(q(0), q(1)); } }
    o.push(p[2 * n - 2], p[2 * n - 1]); return o; }
  const rondP = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;
  const alea = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5; return s - Math.floor(s) - .5; };
  function sillon(p, w, craie) {                                          // trait d'epaisseur egale ; la craie bave et saute
    const q = p.length === 4 ? catmull([p[0], p[1], (p[0] + p[2]) / 2, (p[1] + p[3]) / 2, p[2], p[3]]) : catmull(p), n = q.length / 2, a = [], b = [], s = Math.round(p[0] * 7 + p[1] * 3 + p[2]);
    for (let i = 0; i < n; i++) { const u = Math.max(0, i - 1), v = Math.min(n - 1, i + 1), dx = q[2 * v] - q[2 * u], dy = q[2 * v + 1] - q[2 * u + 1], d = Math.hypot(dx, dy) || 1, e1 = w / 2 * (craie ? 1 + .3 * alea(s + i * 2) : 1), e2 = w / 2 * (craie ? 1 + .3 * alea(s + i * 2 + 1) : 1); a.push(f1(q[2 * i] - dy / d * e1) + ' ' + f1(q[2 * i + 1] + dx / d * e1)); b.unshift(f1(q[2 * i] + dy / d * e2) + ' ' + f1(q[2 * i + 1] - dx / d * e2)); }
    const c = 'M' + a.join('L') + 'L' + b.join('L') + 'Z', L = 2 * n - 2; return craie ? c : c + (q[0] === q[L] && q[1] === q[L + 1] ? '' : rondP(q[0], q[1], w * .78) + rondP(q[L], q[L + 1], w * .62));
  }
  /* m : 1 stylet, 2 craie */
  const trait = (segs, bx, w, m) => segs.map(s => { const X = v => bx[0] + v * bx[2] / 100, Y = v => bx[1] + v * bx[3] / 100, ec = Math.min(bx[2], bx[3]) / 100; if (s[0] === '.') return rondP(X(s[1]), Y(s[2]), s[3] * Math.max(.62, ec)); const p = s.map((v, i) => i & 1 ? Y(v) : X(v)); return sillon(p, m === 2 ? w * .86 : w * .74, m === 2); }).join('');
  const PL = [0, 0, 100, 100],
    MQB = { '!': [[2, 110, 22, 102, 48, 111, 74, 117, 98, 106]], '?': [[36, -8, 38, -22, 52, -25, 62, -15, 52, -6]], '~': [[2, -8, 14, -20, 28, -10], [72, -8, 84, -20, 98, -10]], '>': [[34, 102, 40, 116, 52, 119, 62, 114, 66, 102]], 2: [[37, -5, 41, -14, 37, -23], [60, -5, 64, -14, 60, -23]], 3: [[26, -5, 30, -14, 26, -23], [48, -5, 52, -14, 48, -23], [70, -5, 74, -14, 70, -23]], '=': [[8, 74, 34, 84, 50, 50, 66, 18, 93, 30], [8, 30, 34, 18, 50, 50, 66, 84, 93, 74]] };
  const cache = {};
  /* part : 'f' sorte de mot seule, 'r' sujet seul */
  function chemin(g, l, part) {
    const k = g + l + (part || ''); if (cache[k]) return cache[k]; const m = l === 'B' ? 1 : 2, r = g.slice(1); let d = '';
    const noeud = (b, w) => r.length > 1 ? trait(NOEUD[r[0]], [b[0], b[1], b[2], b[3] * .46], w * .8, m) + trait(NOEUD[r[1]], [b[0] + b[2] * .16, b[1] + b[3] * .56, b[2] * .68, b[3] * .46], w * .8, m) : trait(NOEUD[r], b, w, m);
    if (l === 'A') {
      if (isMark(g)) d = masse(MQA[g], PL, 1); else if (!part && EMPRUNT[g]) d = masse(EMPRUNT[g], PL, 1);
      else { const o = SORTE[g[0]], b = part === 'r' ? [8, 8, 84, 84] : o.b, v = part === 'r' ? 1 : o.s; if (part !== 'r') d += masse(o.m, PL, 1); if (part !== 'f') d += r.length > 1 ? masse(SUJET[r[0]], [b[0] + 4, b[1] - 1, b[2] - 8, b[3] * .46], v) + masse(SUJET[r[1]], [b[0] + 4, b[1] + b[3] * .54, b[2] - 8, b[3] * .46], v) : masse(SUJET[r], b, v); }
    } else if (g === '-' || g === '+') d = rondP(g === '-' ? -8 : 108, 50, 7); else if (isMark(g)) d = trait(MQB[g], PL, g === '=' ? 14 : 10, m);
    else if (l === 'B' || EMPRUNT[g]) { if (part !== 'r') d += trait(QUEUE[g[0]], PL, 10, m); if (part !== 'f') d += noeud(CORPS[g[0]], 10.5); }
    else { if (part !== 'r') d += trait(CADRE[g[0]], PL, 9.5, 2); if (part !== 'f') d += noeud(part ? [14, 14, 72, 72] : DEDANS[g[0]], 9.5); }
    return cache[k] = d;
  }
  /* ce qu'on sait lire en l parce qu'on l'a appris en m : les marques, les emprunts, les composes du gue ; le gue lui-meme melange les deux */
  const passe = (g, l, m) => l === m || g.length === 1 || !!EMPRUNT[g] || !!COMP[g] || l === 'C';
  const marque = (m, l) => chemin(m, l);
  const eq = (a, b) => { if (!a || !b) return a === b; if (a.a || b.a) return !!(a.a && b.a) && eq(a.a, b.a) && eq(a.b, b.b); return ['p', 's', 'o', 'r'].every(k => (a[k] || null) === (b[k] || null)) && ['neg', 't', 'q'].every(k => (a[k] || 0) === (b[k] || 0)) && (a.n || 1) === (b.n || 1); };
  return { EMPRUNT, passe, SENS, LEX, INV, COMP, FORMES, RACINES, MARQ, gen, parse, sens, comprend, francais, vrai, sonne, dit, chemin, marque, isPred, isMark, eq, SON, SONB, TETE };
})();
if (typeof module !== 'undefined') module.exports = Langue;
