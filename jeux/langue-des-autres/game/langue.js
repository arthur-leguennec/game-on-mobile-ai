'use strict';
/* La langue : lexique, grammaire, generation, analyse, mise en francais, trace des signes.
   Aucune phrase du jeu n'existe ailleurs que comme structure {p,s,o,r,...} passee par ce moteur. */
const Langue = (() => {
  // cat : P quelqu'un, C chose, A geste, K coeur, L lieu, M marque
  const V = (inf, pr, fut, pp, x = {}) => ({ inf, pr: pr.split(','), fut, pp, ...x });
  const SENS = {
    moi: { cat: 'P', fr: 'moi', pr: 0 }, toi: { cat: 'P', fr: 'toi', pr: 1 },
    eaux: { cat: 'P', fr: 'gens de l’eau', def: 'les gens de l’eau', pl: 1 }, feux: { cat: 'P', fr: 'gens du feu', def: 'les gens du feu', pl: 1 },
    enfant: { cat: 'P', fr: 'enfant', def: 'l’enfant' }, ami: { cat: 'P', fr: 'ami', def: 'l’ami' },
    ancien: { cat: 'P', fr: 'ancien', def: 'l’ancien' }, mort: { cat: 'P', fr: 'morts', def: 'les morts', pl: 1 },
    passeur: { cat: 'P', fr: 'passeur', def: 'le passeur' }, inconnu: { cat: 'P', fr: 'inconnu', def: 'l’inconnu' },
    milieu: { cat: 'P', fr: 'gens du milieu', def: 'les gens du milieu', pl: 1 },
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

  /* ---------- trace : squelettes 100x100, transformes en pleins et delies. Anguleux (A) ou courbe (B) */
  const F_ = {
    P: [[16, 92, 15, 42, 50, 8, 85, 42, 84, 92]], C: [[9, 14, 14, 66, 50, 92, 86, 66, 91, 14]],
    A: [[25, 6, 8, 50, 25, 94], [94, 6, 77, 50, 94, 94]], K: [[50, 6, 14, 24, 6, 58, 30, 88, 70, 88, 94, 58, 86, 24, 50, 6]], L: [[6, 32, 50, 6, 94, 32], [8, 92, 50, 90, 92, 92]],
  };
  const R_ = {
    e: [[0, 24, 25, 8, 50, 26, 75, 42, 100, 24], [0, 74, 25, 58, 50, 76, 75, 92, 100, 74]], f: [[8, 98, 26, 50, 50, 0, 74, 50, 92, 98], [50, 100, 50, 56]],
    m: [[6, 12, 12, 54, 50, 60, 88, 54, 94, 12], [50, 0, 50, 100]], b: [[0, 26, 50, 18, 100, 26], [0, 26, 18, 76, 50, 90, 82, 76, 100, 26]],
    o: [[0, 50, 50, 14, 100, 50, 50, 86, 0, 50], ['.', 50, 50, 13]], c: [[82, 0, 20, 26, 80, 52, 20, 78, 78, 100]],
    g: [['.', 50, 80, 19], [50, 68, 50, 34, 88, 4], [50, 40, 14, 14]], p: [[22, 10, 78, 10, 98, 86, 2, 86, 22, 10], [26, 50, 74, 50]],
    n: [[74, 2, 26, 14, 10, 52, 30, 90, 80, 96], ['.', 76, 48, 13]],
  };
  const BOITE = { P: [32, 36, 36, 48], C: [31, 16, 38, 46], A: [30, 24, 38, 52], K: [32, 28, 36, 40], L: [31, 36, 38, 42] };
  function catmull(p) { const o = [], n = p.length / 2, P = i => { const fer = p[0] === p[2 * n - 2] && p[1] === p[2 * n - 1]; if (i < 0) i = fer ? n - 2 : 0; if (i >= n) i = fer ? 1 : n - 1; return [p[2 * i], p[2 * i + 1]]; };
    for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; for (let k = 0; k < 9; k++) { const t = k / 9, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push(q(0), q(1)); } }
    o.push(p[2 * n - 2], p[2 * n - 1]); return o; }
  function angle(p) { const o = []; for (let i = 0; i < p.length - 2; i += 2) for (let k = 0; k < 8; k++) o.push(p[i] + (p[i + 2] - p[i]) * k / 8, p[i + 1] + (p[i + 3] - p[i + 1]) * k / 8); o.push(p[p.length - 2], p[p.length - 1]); return o; }
  const f1 = v => Math.round(v * 10) / 10;
  function plume(p, w, rond) {                                            // contour d'un trait a epaisseur variable
    const q = rond ? catmull(p) : angle(p), n = q.length / 2, L = [], Rr = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = q[2 * b] - q[2 * a], dy = q[2 * b + 1] - q[2 * a + 1], d = Math.hypot(dx, dy) || 1, t = i / (n - 1);
      const e = w * (rond ? .42 + .78 * Math.sin(Math.PI * (.12 + .8 * t)) : 1.12 - .5 * t) * (.86 + .28 * Math.abs(dx / d * .5 - dy / d * .86)) / 2;
      const nx = -dy / d * e, ny = dx / d * e; L.push(f1(q[2 * i] + nx) + ' ' + f1(q[2 * i + 1] + ny)); Rr.unshift(f1(q[2 * i] - nx) + ' ' + f1(q[2 * i + 1] - ny));
    }
    return 'M' + L.join('L') + 'L' + Rr.join('L') + 'Z';
  }
  const rondP = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;
  const losange = (x, y, r) => `M${f1(x - r * 1.15)} ${f1(y)}L${f1(x)} ${f1(y - r * 1.15)}L${f1(x + r * 1.15)} ${f1(y)}L${f1(x)} ${f1(y + r * 1.15)}Z`;
  const trait = (segs, bx, w, rond) => segs.map(s => s[0] === '.' ? (rond ? rondP : losange)(bx[0] + s[1] * bx[2] / 100, bx[1] + s[2] * bx[3] / 100, s[3] * Math.min(bx[2], bx[3]) / 100) : plume(s.map((v, i) => bx[i & 1] + v * bx[2 + (i & 1)] / 100), w, rond)).join('');
  const MQ = { // marques, autour du signe (cadre -14..114)
    '!': r => trait([[-8, 108, 108, 100]], [0, 0, 100, 100], 11, r), '-': r => (r ? rondP : losange)(-9, 50, 7), '+': r => (r ? rondP : losange)(109, 50, 7),
    '?': r => trait([[34, -6, 38, -20, 56, -24, 66, -12, 54, -4]], [0, 0, 100, 100], 7, r), '~': r => trait([[20, -8, 36, -18, 50, -9, 64, 0, 80, -10]], [0, 0, 100, 100], 6, r),
    '>': r => trait([[36, 104, 50, 118, 64, 104]], [0, 0, 100, 100], 8, r), 2: r => trait([[38, -5, 38, -21], [60, -5, 60, -21]], [0, 0, 100, 100], 7, r), 3: r => trait([[28, -5, 28, -21], [49, -5, 49, -21], [70, -5, 70, -21]], [0, 0, 100, 100], 7, r),
  };
  const cache = {};
  /* part : 'f' forme seule, 'r' racine seule */
  function chemin(g, l, part) {
    const k = g + l + (part || ''); if (cache[k]) return cache[k];
    const rf = l !== 'A', rr = l === 'B'; let d = '';
    if (g === '=') d = trait([[8, 40, 40, 20, 92, 34], [92, 34, 72, 16], [92, 64, 60, 82, 8, 68], [8, 68, 28, 86]], [0, 0, 100, 100], 10, rf);
    else if (isMark(g)) d = MQ[g](rf);
    else { if (part !== 'r') d += trait(F_[g[0]], [0, 0, 100, 100], 11, rf);
      if (part !== 'f') { const b = BOITE[g[0]], rs = g.slice(1); if (rs.length === 1) d += trait(R_[rs], b, 8.5, rr); else { d += trait(R_[rs[0]], [b[0] + 2, b[1] - 3, b[2] - 4, b[3] * .46], 7, rr) + trait(R_[rs[1]], [b[0] + 2, b[1] + b[3] * .56, b[2] - 4, b[3] * .46], 7, rr); } } }
    return cache[k] = d;
  }
  const marque = (m, l) => chemin(m, l);
  const eq = (a, b) => { if (!a || !b) return a === b; if (a.a || b.a) return !!(a.a && b.a) && eq(a.a, b.a) && eq(a.b, b.b); return ['p', 's', 'o', 'r'].every(k => (a[k] || null) === (b[k] || null)) && ['neg', 't', 'q'].every(k => (a[k] || 0) === (b[k] || 0)) && (a.n || 1) === (b.n || 1); };
  return { SENS, LEX, INV, COMP, FORMES, RACINES, MARQ, gen, parse, sens, comprend, francais, vrai, sonne, dit, chemin, marque, isPred, isMark, eq, SON, SONB, TETE };
})();
if (typeof module !== 'undefined') module.exports = Langue;
