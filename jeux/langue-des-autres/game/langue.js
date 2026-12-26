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

  /* ---------- trace. Chaque ecriture obeit a son outil :
     A, au couteau sur une planchette de tilleul : que des entailles droites, larges a l'attaque et pointues en sortie, jamais couchees (elles suivraient le fil et fendraient le bois) ;
     B, au stylet sur une feuille sechee puis frottee de suie : que des courbes d'epaisseur egale, un point pique la ou l'outil se pose et se leve (une droite couperait les nervures) ;
     C, a la craie sur ardoise, par des gens qui ont appris les deux : contour rond, coeur droit, bord baveux. */
  const FA = {
    P: [[50, 3, 14, 40], [50, 3, 86, 40], [14, 34, 14, 97], [86, 34, 86, 97]], C: [[12, 5, 12, 66], [88, 5, 88, 66], [12, 60, 50, 97], [88, 60, 50, 97]],
    A: [[26, 3, 6, 54], [6, 47, 26, 97], [96, 3, 76, 54], [76, 47, 96, 97]], K: [[50, 3, 10, 32], [50, 3, 90, 32], [10, 26, 10, 74], [90, 26, 90, 74], [10, 68, 50, 97], [90, 68, 50, 97]],
    L: [[50, 2, 4, 36], [50, 2, 96, 36], [14, 78, 20, 98], [38, 80, 41, 99], [62, 80, 59, 99], [86, 78, 80, 98]],
  };
  const FB = {
    P: [[20, 94, 8, 76, 10, 40, 28, 12, 52, 5, 76, 14, 91, 42, 90, 78, 76, 92, 70, 80]], C: [[24, 16, 12, 10, 7, 26, 9, 60, 26, 86, 52, 95, 78, 84, 92, 58, 92, 14]],
    A: [[26, 5, 12, 22, 7, 50, 12, 78, 24, 96], [94, 4, 80, 22, 75, 50, 80, 78, 96, 95]], K: [[56, 14, 44, 3, 20, 14, 6, 42, 12, 76, 38, 96, 68, 94, 92, 70, 94, 36, 76, 10, 50, 4]],
    L: [[4, 38, 14, 16, 48, 4, 84, 14, 97, 36, 88, 42], [6, 88, 28, 95, 52, 88, 76, 84, 96, 92]],
  };
  const RA = {
    e: [[4, 2, 26, 44], [50, 4, 26, 44], [50, 4, 74, 44], [97, 2, 74, 44], [4, 54, 26, 98], [50, 56, 26, 98], [50, 56, 74, 98], [97, 54, 74, 98]], f: [[50, 0, 8, 100], [50, 0, 92, 100], [50, 50, 50, 100]],
    m: [[50, 0, 50, 100], [6, 4, 50, 64], [94, 4, 50, 64]], b: [[2, 6, 30, 96], [98, 6, 70, 96], [50, 26, 50, 74]], o: [[50, 4, 0, 52], [50, 4, 100, 52], [0, 48, 50, 98], [100, 48, 50, 98], ['.', 50, 51, 14]],
    c: [[88, 0, 12, 38], [12, 28, 88, 70], [88, 62, 12, 100]], g: [['.', 50, 82, 22], [12, 2, 50, 62], [88, 2, 50, 62]], p: [[8, 2, 92, 98], [92, 2, 8, 98]], n: [[74, 0, 12, 54], [12, 46, 74, 100], ['.', 78, 50, 15]],
  };
  const RB = {
    e: [[0, 26, 18, 8, 38, 20, 62, 36, 82, 26, 98, 8], [2, 78, 20, 60, 40, 72, 64, 88, 84, 78, 100, 60]], f: [[52, 0, 26, 34, 12, 70, 34, 98, 66, 98, 88, 72, 74, 36, 52, 0], [46, 90, 56, 74, 46, 58]],
    m: [[4, 6, 10, 44, 34, 66, 66, 66, 92, 44, 97, 6], [54, 0, 47, 48, 54, 100]], b: [[2, 8, 8, 60, 30, 92, 70, 92, 93, 60, 98, 8], [54, 22, 44, 40, 54, 60]],
    o: [[4, 52, 24, 20, 54, 10, 86, 24, 98, 52, 80, 82, 48, 94, 18, 80, 4, 52], ['.', 51, 52, 15]], c: [[88, 4, 52, 2, 16, 18, 24, 44, 74, 54, 84, 82, 48, 99, 12, 94]],
    g: [['.', 50, 86, 20], [50, 62, 44, 26, 22, 6, 4, 22], [52, 62, 58, 26, 80, 6, 97, 22]], p: [[4, 18, 24, 8, 50, 48, 78, 92, 98, 72, 97, 26, 78, 8, 50, 50, 24, 92, 4, 80]], n: [[80, 6, 40, 4, 10, 32, 10, 70, 42, 97, 82, 92], ['.', 72, 48, 16]],
  };
  const BOITE = { P: [26, 32, 48, 60], C: [26, 6, 48, 60], A: [29, 16, 42, 68], K: [26, 22, 48, 56], L: [25, 30, 50, 44] };
  const f1 = v => Math.round(v * 10) / 10;
  const entaille = ([x0, y0, x1, y1], w) => { const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, a = Math.min(.3 * d, w * .9), nx = -uy * w / 2, ny = ux * w / 2; return `M${f1(x0)} ${f1(y0)}L${f1(x0 + ux * a + nx)} ${f1(y0 + uy * a + ny)}L${f1(x1)} ${f1(y1)}L${f1(x0 + ux * a - nx)} ${f1(y0 + uy * a - ny)}Z`; };
  function catmull(p) { const o = [], n = p.length / 2, fer = p[0] === p[2 * n - 2] && p[1] === p[2 * n - 1], P = i => { if (i < 0) i = fer ? n - 2 : 0; if (i >= n) i = fer ? 1 : n - 1; return [p[2 * i], p[2 * i + 1]]; };
    for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; for (let k = 0; k < 7; k++) { const t = k / 7, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push(q(0), q(1)); } }
    o.push(p[2 * n - 2], p[2 * n - 1]); return o; }
  const rondP = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;
  const losange = (x, y, r) => `M${f1(x - r)} ${f1(y)}L${f1(x)} ${f1(y - r * 1.25)}L${f1(x + r)} ${f1(y)}L${f1(x)} ${f1(y + r * 1.25)}Z`;
  const alea = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5; return s - Math.floor(s) - .5; };
  function sillon(p, w, craie) {                                          // trait d'epaisseur egale ; la craie bave et saute
    const q = p.length === 4 ? catmull([p[0], p[1], (p[0] + p[2]) / 2, (p[1] + p[3]) / 2, p[2], p[3]]) : catmull(p), n = q.length / 2, a = [], b = [], s = Math.round(p[0] * 7 + p[1] * 3 + p[2]);
    for (let i = 0; i < n; i++) { const u = Math.max(0, i - 1), v = Math.min(n - 1, i + 1), dx = q[2 * v] - q[2 * u], dy = q[2 * v + 1] - q[2 * u + 1], d = Math.hypot(dx, dy) || 1, e1 = w / 2 * (craie ? 1 + .3 * alea(s + i * 2) : 1), e2 = w / 2 * (craie ? 1 + .3 * alea(s + i * 2 + 1) : 1); a.push(f1(q[2 * i] - dy / d * e1) + ' ' + f1(q[2 * i + 1] + dx / d * e1)); b.unshift(f1(q[2 * i] + dy / d * e2) + ' ' + f1(q[2 * i + 1] - dx / d * e2)); }
    const c = 'M' + a.join('L') + 'L' + b.join('L') + 'Z', L = 2 * n - 2; return craie ? c : c + (q[0] === q[L] && q[1] === q[L + 1] ? '' : rondP(q[0], q[1], w * .78) + rondP(q[L], q[L + 1], w * .62));
  }
  /* m : 0 couteau, 1 stylet, 2 craie */
  const trait = (segs, bx, w, m) => segs.map(s => { const X = v => bx[0] + v * bx[2] / 100, Y = v => bx[1] + v * bx[3] / 100; if (s[0] === '.') { const r = s[3] * Math.min(bx[2], bx[3]) / 100; return (m ? rondP : losange)(X(s[1]), Y(s[2]), r); } const p = s.map((v, i) => i & 1 ? Y(v) : X(v)); return m ? sillon(p, m === 2 ? w * .86 : w * .74, m === 2) : entaille(p, w); }).join('');
  const PL = [0, 0, 100, 100], MQA = { '!': [[16, 98, 4, 119], [44, 98, 32, 119], [72, 98, 60, 119], [98, 98, 88, 119]], '?': [[50, -26, 34, -4], [50, -26, 66, -4]], '~': [[2, -22, 14, -4], [27, -22, 14, -4], [73, -22, 86, -4], [98, -22, 86, -4]], '>': [[34, 100, 50, 121], [66, 100, 50, 121]], 2: [[38, -25, 38, -4], [62, -25, 62, -4]], 3: [[27, -25, 27, -4], [50, -25, 50, -4], [73, -25, 73, -4]], '=': [[30, 96, 30, 6], [30, 4, 10, 34], [70, 4, 70, 94], [70, 96, 90, 66]] },
    MQB = { '!': [[2, 110, 22, 102, 48, 111, 74, 117, 98, 106]], '?': [[36, -8, 38, -22, 52, -25, 62, -15, 52, -6]], '~': [[2, -8, 14, -20, 28, -10], [72, -8, 84, -20, 98, -10]], '>': [[34, 102, 40, 116, 52, 119, 62, 114, 66, 102]], 2: [[37, -5, 41, -14, 37, -23], [60, -5, 64, -14, 60, -23]], 3: [[26, -5, 30, -14, 26, -23], [48, -5, 52, -14, 48, -23], [70, -5, 74, -14, 70, -23]], '=': [[8, 74, 34, 84, 50, 50, 66, 18, 93, 30], [8, 30, 34, 18, 50, 50, 66, 84, 93, 74]] };
  const cache = {};
  /* part : 'f' forme seule, 'r' racine seule */
  function chemin(g, l, part) {
    const k = g + l + (part || ''); if (cache[k]) return cache[k]; const mf = l === 'A' ? 0 : l === 'B' ? 1 : 2, mr = mf, rond = l === 'B', D = l === 'A' ? MQA : MQB; let d = '';
    if (g === '-' || g === '+') d = (mf ? rondP : losange)(g === '-' ? -8 : 108, 50, 7); else if (isMark(g)) d = trait(D[g], PL, g === '=' ? 14 : 10, mf);
    else { if (part !== 'r') d += trait((l === 'A' ? FA : FB)[g[0]], PL, 14, mf);
      if (part !== 'f') { const b = BOITE[g[0]], rs = g.slice(1), Rr = rond ? RB : RA; if (rs.length === 1) d += trait(Rr[rs], b, 10.5, mr); else d += trait(Rr[rs[0]], [b[0] + 4, b[1] - 3, b[2] - 8, b[3] * .46], 7, mr) + trait(Rr[rs[1]], [b[0] + 4, b[1] + b[3] * .57, b[2] - 8, b[3] * .46], 7, mr); } }
    return cache[k] = d;
  }
  const marque = (m, l) => chemin(m, l);
  const eq = (a, b) => { if (!a || !b) return a === b; if (a.a || b.a) return !!(a.a && b.a) && eq(a.a, b.a) && eq(a.b, b.b); return ['p', 's', 'o', 'r'].every(k => (a[k] || null) === (b[k] || null)) && ['neg', 't', 'q'].every(k => (a[k] || 0) === (b[k] || 0)) && (a.n || 1) === (b.n || 1); };
  return { SENS, LEX, INV, COMP, FORMES, RACINES, MARQ, gen, parse, sens, comprend, francais, vrai, sonne, dit, chemin, marque, isPred, isMark, eq, SON, SONB, TETE };
})();
if (typeof module !== 'undefined') module.exports = Langue;
