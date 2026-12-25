/* Joue des parties entieres avec des temperaments varies : toutes les fins doivent etre atteintes, aucune impasse. node test/robots.js */
const { joue, L, M, S } = require('./joueur.js'), F = M.F, assert = require('assert');
const pick = (a, r) => a[r() * a.length | 0], acc = (l, x) => ({ a: F('couler', 'feux', 'riviere', { t: 1 }), b: F('donner', 'eaux', 'eau', { r: 'feux', t: 1 }), ...x });
const doux = { A: [F('confiance', 'moi', 'toi'), F('peine', 'moi', null), F('colere', 'eaux', null, { neg: 1 }), F('espoir', 'moi', null)], B: [F('confiance', 'moi', 'toi'), F('couler', 'feux', 'riviere', { t: 1 }), F('peine', 'feux', null), F('retenir', 'feux', 'riviere', { neg: 1 })], C: [F('confiance', 'moi', 'toi')] };
const dur = { A: [F('colere', 'eaux', null), F('bruler', 'eaux', 'foyer', { t: 1 }), F('confiance', 'moi', 'toi', { neg: 1 })], B: [F('retenir', 'feux', 'riviere', { t: 1 }), F('colere', 'feux', null), F('bruler', 'feux', 'pont', { t: 1 })], C: [F('colere', 'moi', null)] };
const alea = l => (o, r) => { const T = Object.keys(L.LEX[o.l]).filter(g => g.length > 1); const n = 1 + r() * 4 | 0; return Array.from({ length: n }, () => ({ g: pick(T, r), m: r() < .3 ? [pick(L.MARQ, r)] : [] })); };
const tr = (f, l) => { try { L.gen(f, l); return f; } catch (e) { return null; } }, versL = (f, l) => { const c = x => !x ? x : x.a ? { a: c(x.a), b: c(x.b) } : { ...x, p: { proteger: 'retenir', retenir: 'proteger' }[x.p] || x.p, s: x.s === 'ancien' ? 'mort' : x.s, o: x.o === 'ancien' ? 'mort' : x.o }; return tr(f, l) || c(f); };
const coup = { voir: 1 };
const T = {
  fidele: { compose: (o, r, E, id) => o.src ? (o.src.p === 'retenir' ? F('peur', 'eaux', 'digue') : o.src.s === 'moi' && o.src.o === 'ancien' ? o.ex : versL(o.src, o.l)) : o.ex, choix: o => o.o[0][0], libre: o => o.ex },
  sage: { compose: o => o.ex, choix: o => o.o[0][0], libre: (o, r) => pick(doux[o.l], r) },
  garde: { compose: o => o.ex, choix: o => o.o[1] ? o.o[1][0] : o.o[0][0] },
  flatteur: { compose: (o, r, E, id) => id === 'pont' && o.ex.a ? (o.l === 'A' ? { a: F('proteger', 'feux', 'riviere', { t: 1 }), b: F('donner', 'eaux', 'grain', { r: 'feux', t: 1 }) } : acc()) : o.src || id === 'pont' ? pick(doux[o.l], r) : o.ex, choix: (o, r) => o.o.length === 3 ? 'bruler' : 'A', libre: o => o.ex },
  proA: { compose: (o, r, E, id) => o.l === 'A' ? (o.ex && o.ex.a ? { a: F('proteger', 'feux', 'riviere', { t: 1 }), b: F('donner', 'eaux', 'grain', { r: 'feux', t: 1 }) } : pick(doux.A, r)) : o.l === 'B' && id !== 'enfants' && id !== 'marche' ? pick(dur.B, r) : o.ex, choix: o => 'A' in Object.fromEntries(o.o) ? 'A' : 'garder' },
  dur_digue: { compose: (o, r, E, id) => id === 'pont' && o.ex.a ? (o.l === 'A' ? { a: F('proteger', 'feux', 'riviere', { t: 1 }), b: F('donner', 'eaux', 'grain', { r: 'feux', t: 1 }) } : { a: F('retenir', 'feux', 'riviere', { t: 1 }), b: F('donner', 'eaux', 'grain', { r: 'feux', t: 1 }) }) : o.l === 'A' ? pick(doux.A, r) : o.src ? pick(dur.B, r) : o.ex, choix: o => 'A' in Object.fromEntries(o.o) ? 'A' : 'garder' },
  proB: { compose: (o, r, E, id) => o.l === 'B' ? (o.ex && o.ex.a ? acc() : pick(doux.B, r)) : o.l === 'A' && id !== 'foyer' && id !== 'marche' && id !== 'nuit' ? pick(dur.A, r) : o.ex, choix: o => 'B' in Object.fromEntries(o.o) ? 'B' : 'garder' },
  hostile: { compose: (o, r) => pick(dur[o.l], r), jeu: () => ({ fautes: 6, ok: 0 }), choix: (o, r) => pick(o.o, r)[0] },
  menteurpris: { compose: (o, r, E, id) => id === 'pont' || id.startsWith('camp') || o.a === 'kesh' ? pick(dur[o.l], r) : pick(doux[o.l], r), jeu: () => ({ fautes: 3, ok: 0 }), choix: o => o.o[o.o.length - 1][0] },
  prudent: { compose: (o, r, E, id) => id === 'pont' ? o.ex : o.src ? pick(doux[o.l], r) : o.ex, jeu: () => ({ fautes: 2, ok: 0 }), choix: o => o.o.length === 3 ? 'bruler' : 'B' },
  sec: { compose: (o, r, E, id) => id === 'pont' ? (o.ex.a ? acc() : F('dire', 'moi', 'parole')) : id === 'lettre' ? F('voir', 'moi', 'parole') : o.src ? (r() < .5 ? pick(doux[o.l], r) : null) : o.ex, jeu: () => ({ fautes: 1, ok: 1 }), choix: o => o.o.length === 3 ? 'bruler' : 'B' },
  muet: { compose: () => null, jeu: () => ({ fautes: 4, ok: 0 }) },
  singe: { compose: alea(), jeu: (o, r) => ({ fautes: r() * 6 | 0, ok: r() < .3 ? 1 : 0 }), libre: alea() },
};
const fins = {}, N = +process.argv[2] || 60, t0 = Date.now();
for (const k in T) { const c = {}; let s; for (let i = 1; i <= N; i++) { const { E, st } = joue(T[k], { graine: i }); c[E.faits.fin] = (c[E.faits.fin] || 0) + 1; fins[E.faits.fin] = (fins[E.faits.fin] || 0) + 1; s = [E, st]; } console.log(k.padEnd(12), JSON.stringify(c), '| A', s[0].A.toFixed(0), 'B', s[0].B.toFixed(0), 'tension', s[0].tension.toFixed(0), 'notes', (s[0].faits.notes || []).map(x => x.toFixed(1)).join('/'), 'mensonges', s[0].reg.filter(r => r.k === 'doux').length, 'sus', s[0].reg.filter(r => r.su).length, '| phrases', s[1].dit, 'composees', s[1].compose, 'mots', s[1].mots); }
console.log(fins, Date.now() - t0, 'ms'); for (const f in S.FINS) assert(fins[f], 'fin jamais atteinte : ' + f); console.log('toutes les fins atteintes, aucune impasse');
