/* Moteur de langue : tout ce qui est genere se relit a l'identique, dans les trois parlers. node test/langue.js */
const L = require('../game/langue.js'), assert = require('assert');
const by = c => l => Object.values(L.LEX[l]).filter(s => L.SENS[s].cat === c);
let n = 0, amb = {}; const glyphs = {};
for (const l of 'ABC') {
  const P = by('P')(l), O = [...by('C')(l), ...by('L')(l)], A = [...by('A')(l), ...by('K')(l)];
  for (const p of A) for (const s of P) for (const o of [null, ...O, ...P.slice(0, 5)]) for (const x of [{}, { neg: 1 }, { t: -1 }, { t: 1, q: 1 }, { soft: 1, neg: 1 }, { r: 'enfant' }, { n: 2 }]) {
    const f = { p, s, o, r: null, neg: 0, t: 0, q: 0, soft: 0, n: 1, ...x }; if (f.n > 1 && !o) continue;
    const t = L.gen(f, l), g = L.comprend(t, l); assert(L.eq(f, g) && !g.gauche && (f.soft || 0) === g.soft, l + JSON.stringify([f, t, g]));
    const fr = L.francais(t, l, L.vrai(l)); assert(!/undefined|null|▢|  /.test(fr), fr); n++;
  }
  for (const s of P) for (const o of [...O, ...P]) for (const neg of [0, 1]) { const f = { p: null, s, o, neg }, g = L.comprend(L.gen(f, l), l); if (P.includes(o) || 1) assert(L.eq(f, g), l + JSON.stringify([f, g])); n++; }
  const seen = new Set(); for (const g in L.LEX[l]) if (g.length > 1) { const d = L.chemin(g, l); assert(!seen.has(d)); seen.add(d); const so = L.sonne(g, l); assert(!glyphs[l + so], 'homophone ' + so); glyphs[l + so] = 1; }
}
console.log(n, 'phrases relues a l\'identique');
const F = (f, l) => console.log(l, L.dit(L.gen(f, l), l).padEnd(38), L.francais(L.gen(f, l), l, L.vrai(l)));
F({ p: 'donner', s: 'moi', o: 'eau' }, 'A'); F({ p: 'vouloir', s: 'toi', o: 'grain', q: 1 }, 'A'); F({ p: 'vouloir', s: 'toi', o: 'grain', neg: 1 }, 'A');
F({ p: 'aller', s: 'mort', o: 'riviere' }, 'B'); console.log('  lu par un Kaorn :', L.francais(L.gen({ p: 'aller', s: 'ancien', o: 'riviere' }, 'A'), 'A', L.vrai('A')));
F({ p: 'proteger', s: 'feux', o: 'riviere', t: 1 }, 'A'); F({ p: 'retenir', s: 'feux', o: 'riviere', t: 1 }, 'B'); F({ s: 'toi', o: 'dette', neg: 1 }, 'A'); F({ s: 'moi', o: 'ancien' }, 'A');
F({ a: { p: 'donner', s: 'toi', o: 'grain', n: 2 }, b: { p: 'donner', s: 'moi', o: 'braise' } }, 'A'); F({ p: 'peur', s: 'eaux', o: 'digue' }, 'B'); F({ p: 'confiance', s: 'moi', o: 'passeur', t: -1, neg: 1 }, 'B'); F({ p: 'donner', s: 'eaux', o: 'parole', r: 'moi', t: -1 }, 'A'); F({ p: 'pardon', s: 'enfant', o: 'feux', t: 1 }, 'C'); F({ p: 'colere', s: 'moi', o: 'eaux' }, 'A'); F({ p: 'aller', s: 'moi', o: 'pont', t: -1 }, 'A');
F({ p: 'peine', s: 'moi', neg: 1 }, 'B'); F({ p: 'colere', s: 'feux', neg: 1, t: 1 }, 'A'); F({ p: 'voir', s: 'moi', o: 'toi', t: -1 }, 'A');
