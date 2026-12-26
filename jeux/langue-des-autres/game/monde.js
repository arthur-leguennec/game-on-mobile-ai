'use strict';
/* Le monde : confiance, tension, registre de ce que tu as dit, reactions calculees sur le SENS recu par l'auditeur. */
const Monde = (() => {
  const L = typeof Langue !== 'undefined' ? Langue : require('./langue.js');
  const PEUPLE = { orda: 'A', kesh: 'A', tam: 'A', brum: 'A', ilve: 'B', dovan: 'B', lio: 'B', maoue: 'B', nahe: 'C' };
  const NOM = { orda: 'Orda', kesh: 'Kesh', tam: 'Tam', brum: 'Brum', ilve: 'Ilvé', dovan: 'Dovan', lio: 'Lio', maoue: 'Maoué', nahe: 'Nahé' };
  const GENS = { A: 'feux', B: 'eaux', C: 'milieu' };
  const neuf = () => ({ v: 1, i: 0, A: 40, B: 40, tension: 45, reg: [], faits: {}, hyp: { A: {}, B: {}, C: {} }, part: {}, encre: { A: {}, B: {}, C: {} }, vus: [], aide: 0, ans: null, base: null, t: 0, fins: [] });
  const borne = v => Math.max(0, Math.min(100, v));
  /* moi/toi remplaces par les vrais gens : « moi » est celui dont tu portes la voix */
  function norme(f, moi, toi) {
    if (!f) return null; if (f.a) return { a: norme(f.a, moi, toi), b: norme(f.b, moi, toi) };
    const g = { ...f }; for (const k of ['s', 'o', 'r']) g[k] = f[k] === 'moi' ? moi : f[k] === 'toi' ? toi : f[k] || null;
    if (g.p === 'retenir') g.p = 'proteger';                       // le meme acte, deux regards
    return g;
  }
  const BON = { eau: 1, grain: 1, braise: 1, barque: 1, cadeau: 1.5, parole: 1, pierre: .4, soupe: 1, farine: 1, riviere: 1.4 };
  /* ce que la phrase fait a celui qui l'entend, de -4 a +4 */
  function valeur(f, l, moi) {
    if (!f) return 0;
    if (f.a) return (valeur(f.a, l, moi) + valeur(f.b, l, moi)) * .8;
    const nous = GENS[l], g = norme(f, moi || 'passeur', nous), eux = g.s !== nous, n = g.neg ? -1 : 1, B = l === 'B', eau = g.o === 'riviere' || g.o === 'eau'; let v = 0;
    switch (g.p) {
      case 'donner': v = (BON[g.o] || .3) * (eux ? 1.8 : -.5); if (g.o === 'dette') v = B ? 1 : -.5; if (g.r && g.r !== nous && g.r !== 'enfant' && eux) v *= .4; if (g.neg) v = eux ? -1.6 : .3; break;
      case 'couler': v = (B ? 3 : -.4) * n; break;
      case 'bruler': v = g.neg ? 2 : -3.2; break;
      case 'proteger': v = f.p === 'proteger' ? (eau ? 1.2 : 2) * n : (eau || !g.o ? -3 : -2) * n; break;
      case 'cacher': v = g.neg ? 2 : g.s === 'passeur' ? -1 : -2; break;
      case 'colere': v = g.neg ? 1.8 : eux ? -2 : .2; break;
      case 'peine': v = g.neg ? -.6 : B ? 2 : 1; break;
      case 'confiance': v = 3 * n; break;
      case 'peur': v = g.neg ? .4 : eux ? .7 : -.6; break;
      case 'espoir': v = 1.6 * n; break;
      case 'vouloir': v = g.neg ? .2 : eau && !B && eux ? -.2 : g.o && (L.SENS[g.o].cat === 'P') ? .3 : -.4; break;
      case 'pardon': v = 4 * n; break;
      case 'aller': v = g.o === 'foyer' && eux ? -1 : g.neg ? -.2 : .2; break;
      case 'dire': case 'voir': v = .3 * n; break;
      default: {
        const o = g.o || g.s;
        if (o === 'ami') v = 2.4 * n; else if (o === 'inconnu') v = -1 * n; else if (o === 'dette') v = g.s === nous ? -.6 * n : .8 * n; else if (o === 'cadeau') v = 2 * n; else if (o === 'mort') v = -1.2 * n; else if (o === 'pardon') v = 3 * n; else if (o === 'milieu') v = .6 * n; else if (o === 'digue') v = B ? -1.5 * n : .4 * n; else v = 0;
      }
    }
    if (g.q) v *= .5; if (g.t < 0) v *= .8; if (g.soft) v += .8;
    return Math.max(-4, Math.min(4, v));
  }
  const pose = v => v >= 1.8 ? 'joie' : v > -.5 ? 'repos' : v > -2 ? 'peine' : 'colere';
  /* fidelite : compare ce qui devait passer et ce qui est passe, du point de vue de l'auditeur */
  function fidele(src, dit, l, pour) {
    if (!dit) return 'muet';
    const de = pour === 'A' ? 'feux' : pour === 'B' ? 'eaux' : 'passeur', a = norme(src, de, GENS[l]), b = norme(dit, de, GENS[l]);
    if (L.eq(a, b)) return 'fidele';
    const tr = f => !f ? f : f.a ? { a: tr(f.a), b: tr(f.b) } : { ...f, p: f.p === 'proteger' || f.p === 'retenir' ? (l === 'A' ? 'proteger' : 'retenir') : f.p };
    const d = valeur(dit, l, de) - valeur(tr(src), l, de);
    return d > .7 ? 'doux' : d < -.7 ? 'dur' : 'proche';
  }
  const ACTES = ['donner', 'couler', 'proteger', 'retenir', 'bruler', 'aller', 'cacher'];
  const plat = f => !f ? [] : f.a ? [f.a, f.b] : [f];
  function dire(E, o) {                                             // enregistre et applique une phrase dite par le joueur
    const v = valeur(o.f, o.l, o.pour === 'A' ? 'feux' : o.pour === 'B' ? 'eaux' : 'passeur'), k = o.src ? fidele(o.src, o.f, o.l, o.pour) : null;
    if (o.l !== 'C') { E[o.l] = borne(E[o.l] + v * (o.k || 1.6) - (o.f && o.f.gauche ? .5 : 0)); E.tension = borne(E.tension - v * (o.kt || 1.1)); }
    if (k === 'doux' || k === 'dur') E.reg.push({ l: o.l, pour: o.pour, dit: o.f, vrai: o.src, k, i: E.i, acte: plat(o.f).some(x => ACTES.includes(x.p)) ? 1 : 0, su: 0 });
    if (k) { E.faits.nTrad = (E.faits.nTrad || 0) + 1; if (k === 'fidele') E.faits.nFid = (E.faits.nFid || 0) + 1; }
    return { v, k, pose: pose(v) };
  }
  const adj = (E, a, b, t) => { E.A = borne(E.A + a); E.B = borne(E.B + b); E.tension = borne(E.tension + t); };
  const mensonge = (E, l, acte) => E.reg.find(r => !r.su && r.k === 'doux' && (!l || r.l === l) && (!acte || r.acte));
  /* contient(f, {p:'donner',o:'eau'}) : une des propositions correspond */
  const contient = (f, m) => plat(f).some(x => Object.keys(m).every(k => m[k] === null ? !x[k] : Array.isArray(m[k]) ? m[k].includes(x[k]) : (x[k] || 0) === m[k]));
  const parle = (f, s) => plat(f).some(x => x.p === s || x.s === s || x.o === s || x.r === s);

  /* ---------- conversations libres au camp : chacun sait des choses, et repond a ce que tu demandes vraiment */
  const F = (p, s, o, x = {}) => ({ p, s, o, r: null, neg: 0, t: 0, q: 0, n: 1, ...x });
  const SAIT = {
    tam: E => [F('vouloir', 'moi', 'barque'), F(null, 'moi', 'enfant'), F('peur', 'moi', 'riviere'), F('aller', 'ancien', 'riviere', { t: -1 }), F('peine', 'feux', null), F('colere', 'feux', 'eaux'), F('peur', 'feux', 'inconnu'), F('voir', 'moi', 'ancien', { t: -1 }), F('donner', 'enfant', 'barque', { r: 'moi', t: -1 }), F('proteger', 'feux', 'riviere'), F('vouloir', 'feux', 'eau'), F('confiance', 'moi', 'toi'), F('cacher', 'moi', 'pierre'), F(null, 'toi', 'passeur'), F('aller', 'moi', 'foyer')],
    lio: E => [F(null, 'moi', 'enfant'), F('vouloir', 'moi', 'braise'), F('aller', 'mort', 'riviere'), F('retenir', 'feux', 'riviere'), F('peur', 'eaux', 'digue'), F('voir', 'moi', 'riviere'), F('donner', 'moi', 'barque', { r: 'enfant', t: -1 }), F('colere', 'eaux', 'feux'), F('vouloir', 'eaux', 'riviere'), F('confiance', 'moi', 'toi'), F(null, 'toi', 'mort', { neg: 1 }), F('peine', 'eaux', null), F('couler', 'eaux', 'riviere')],
    nahe: E => [F(null, 'moi', 'milieu'), F('cacher', 'passeur', 'parole', { t: -1 }), F('pardon', 'moi', 'passeur'), F('espoir', 'moi', null), F('donner', 'milieu', 'soupe'), F('peur', 'milieu', 'colere'), F('voir', 'moi', 'larme', { t: -1 }), F('aller', 'mort', 'riviere')],
  };
  const vu = (E, qui) => E.faits['ami_' + qui];
  function repond(E, qui, f) {
    const l = PEUPLE[qui]; if (!f) return { pose: 'refus', txt: 'n’a rien compris et te le fait savoir.' };
    if (f.a) return { pose: 'repos', txt: 'compte sur ses doigts et trouve que ça fait trop.', f: F('vouloir', 'moi', null, { neg: 1 }) };
    const swap = x => x === 'moi' ? 'toi' : x === 'toi' ? 'moi' : x, g = { ...f, s: swap(f.s), o: swap(f.o), r: swap(f.r) };
    const faits = SAIT[qui](E).filter(x => { try { L.gen(x, l); return true; } catch (e) { return false; } });
    if (f.q) {
      const m = faits.find(x => (!g.p || g.p === x.p) && (!g.s || g.s === x.s) && (!g.o || g.o === x.o) && (!g.r || g.r === x.r) && (g.p || !x.p || !g.o || !g.s));
      if (m) return !!m.neg === !!f.neg && (!f.t || f.t === m.t) ? { pose: 'joie', txt: 'hoche la tête.', f: m } : { pose: 'refus', txt: 'secoue la tête.', f: m };
      const pr = g.p && faits.find(x => x.p === g.p && (!g.s || x.s === g.s)); if (pr) return { pose: 'refus', txt: 'secoue la tête et corrige.', f: pr };
      return { pose: 'refus', txt: 'hausse les épaules. Aucune idée.' };
    }
    const v = valeur(f, l, 'passeur');
    if (f.p === 'confiance' || f.o === 'ami') return { pose: 'joie', txt: 'sourit.', f: F(f.p, f.p ? 'moi' : 'toi', f.p ? 'toi' : 'ami'), v };
    if (f.p === 'vouloir' && f.o && !f.neg) return { pose: 'offre', txt: 'retourne ses poches et te tend ce qu’il y avait dedans.', f: F('donner', 'moi', f.o), v: .5 };
    const m = faits.find(x => x.p && x.p === f.p && x.o === g.o); if (m) return { pose: 'repos', txt: 'réfléchit en regardant le feu, puis répond.', f: m, v: .3 };
    return v > .5 ? { pose: 'joie', txt: 'sourit.', v } : v < -.5 ? { pose: 'peine', txt: 'se renfrogne et recule son caillou d’un cran.', v, f: F(v < -2 ? 'colere' : 'peine', 'moi', null) } : { pose: 'repos', txt: 't’écoute en épluchant un oignon.', v };
  }
  return { PEUPLE, NOM, GENS, F, neuf, norme, valeur, pose, fidele, dire, adj, mensonge, contient, parle, plat, repond, borne };
})();
if (typeof module !== 'undefined') module.exports = Monde;
