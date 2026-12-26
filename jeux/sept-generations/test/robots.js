/* Robots : des centaines de parties entières, stratégies différentes. node test/robots.js [parties par stratégie] */
const S = require('./noyau')(), N = +process.argv[2] || 120, K = S.K;
let seed = 1; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pk = a => a[R() * a.length | 0];
/* tire un tracé d'une source vers ce que le robot désire */
function stroke(want, okTo, max) {
  const st = S.ST, src = []; for (let i = 0; i < S.NT; i++) if (S.srcOf(i) === want) src.push(i);
  let best = null, bv = 0;
  for (const s of src) { const path = [s]; let v = 0; while (path.length <= max) { const c = path[path.length - 1]; let b = -1, bs = -9; for (const j of S.NB[c]) { if (path.includes(j)) continue; const k = S.stepCost(want, c, j); if (k < 0) continue; const q = okTo(j) - k * .1; const p = S.pathCost(path.concat(j)); if (p.c > st.arms || p.b > st.res.b + p.g) continue; if (q > bs) { bs = q; b = j; } } if (b < 0 || bs <= 0) break; path.push(b); v += bs; } if (v > bv) { bv = v; best = path; } }
  return best ? S.trace(best) : null;
}
const food = () => S.forecast().p + S.ST.res.p * .35;
const champ = (n = 4) => { let g = 6; while (food() < n && g-- && stroke('champ', j => S.T(j).s / 60 - (S.PENTE[j] === 2 ? .8 : 0) - (S.T(j).k === K.FORET && S.PENTE[j] ? .5 : 0) - (S.T(j).k === K.PRE ? .3 : 0) + (S.wet(j) ? .3 : 0), 2)); };
const plante = max => { let g = 3; while (g-- && stroke('foret', j => S.PENTE[j] && [K.LANDE, K.EBOULIS].includes(S.T(j).k) ? 1.5 : S.PENTE[j] === 2 ? .8 : -1, max)); };
const STR = {
  passif: { g() { }, c: () => R() },
  hasard: { g() { for (let i = 0; i < 4; i++) stroke(pk(['foret', 'champ', 'pre', 'eau', 'maison']), () => R(), 3); }, c: () => R() },
  forestier: { g() { champ(3); plante(6); }, c: (c, t) => score(c, t, { arbre: 3, table: .3 }) },
  laboureur: { g() { champ(16); stroke('eau', j => S.T(j).k === K.LANDE ? 1 : -1, 2); champ(20); }, c: (c, t) => score(c, t, { p: .4 }) },
  berger: { g() { champ(3); for (let i = 0; i < 3; i++) stroke('pre', j => S.PENTE[j] < 2 ? 1 : .4, 3); }, c: (c, t) => score(c, t, { bete: 2, e: .1 }) },
  batisseur: { g() { champ(8); stroke('maison', j => S.DIST[j] > 1 ? 1 : .6, 3); champ(8); }, c: (c, t) => score(c, t, { pierre: 2, table: 1 }) },
  avide: { g() { champ(2); for (let i = 0; i < 2; i++) stroke('pre', j => S.T(j).k === K.FORET ? 1.2 : 1, 4); }, c: (c, t) => score(c, t, { e: .4, or: 2 }) },
  conciliant: { g() { champ(5); plante(2); if (S.count(K.MAISON) < 6) stroke('maison', j => 1, 1); }, c: (c, t) => score(c, t, { rel: 1, pardon: 1.5, table: 1.5, parole: .6 }) },
  secret: { g() { champ(5); stroke('pre', j => 1, 1); }, c: (c, t) => score(c, t, { silence: 2, enterre: 2, sang: .3 }) },
  prudent: { g() { champ(6); if (S.cover() < .66) plante(5); else stroke(pk(['pre', 'maison']), j => S.PENTE[j] === 2 ? -1 : 1, 2); stroke('eau', j => S.T(j).k === K.LANDE && S.near(j, K.CHAMP) ? 1 : -1, 1); champ(6); }, c: (c, t) => score(c, t, { rel: .5, arbre: 1, eau: 1, p: .1, e: .1 }) },
};
/* lit les effets déclarés dans le texte de la fonction d'effet : le robot « sent » la direction d'un choix */
function score(c, s, w) { const f = String(s.c[c.i][2] || '') , o = s.c[c.i][3]?.r || {}; let v = R() * .8; for (const k in w) { if (k === 'rel') { for (const m of f.matchAll(/v\.rel\([^,]+, (-?\d+)\)/g)) v += +m[1] * w.rel; continue; } if (k === 'e' || k === 'p' || k === 'b') { v += (o[k] || 0) * w[k]; for (const m of f.matchAll(new RegExp('\\b' + k + ': (-?\\d+)', 'g'))) v += +m[1] * w[k]; continue; } for (const m of f.matchAll(new RegExp("tag\\('" + k + "'(?:, (-?\\d+))?", 'g'))) v += (+(m[1] || 1)) * w[k]; } return v; }
function play(str, sd, o = {}) {
  seed = sd * 7919 + 13; S.newGame({ seed: sd * 104729 + 7, ...o }); const st = () => S.ST, B = STR[str], log = o.log || (() => { }), txt = o.txt;
  const card = l => { const r = S.read(l), cs = r.c.filter(c => c.ok); if (txt) txt(r, l); const c = cs.map(c => [B.c(c, S.SIT[l.id]), c]).sort((a, b) => b[0] - a[0])[0][1]; const z = S.choose(l, c.i); if (txt) txt({ t: '', x: z.x, c: [] }, l); log('   ? ' + r.t + ' : ' + r.x + '\n     > ' + c.l + '\n     = ' + z.x); };
  while (st().ph !== 'fin') {
    if (st().ph === 'epoque') { log(`\n=== ${S.roman(st().gen)} ${S.chef().n} (${S.chef().tr}) - ${S.EPOQUES[st().era].n}`); st().ph = 'jeu'; }
    if (st().cand.length) { S.marry(R() < .985 ? (S.ST.cand.findIndex(c => c.am) >= 0 && R() < .5 ? S.ST.cand.findIndex(c => c.am) : R() * 3 | 0) : -1); }
    while (st().q.length) card(st().q[0]);
    if (st().ph === 'passage') { const L = S.heirs(), h = pk(L.slice(0, 2)), sec = S.secretsOpen().filter(() => str === 'secret' ? 0 : str === 'conciliant' ? 1 : R() < .5).map(s => s.i); const of = st().offre; S.transmit(h.i, sec, pk(of), st().prec.length > 2 ? st().prec[0] : null); continue; }
    log(` -- an ${st().year}, saison ${st().sea} | pain ${st().res.p} bois ${st().res.b} écus ${st().res.e} | bras ${st().arms} | F${S.count(1)} C${S.count(2)} P${S.count(3)} M${S.count(6)} couv ${S.cover().toFixed(2)}`);
    B.g(); let g = 3; while (st().lan.length && st().ec > 0 && g--) card(pk(st().lan));
    for (const v of S.pass()) { if (v.t === 'crue' && v.old && v.old.length > 1) S.sauve(v, pk(v.old)[0]); log(`   * [${v.t}] ${v.x}`); }
  }
  return st();
}
module.exports = { play, STR, S };
if (require.main === module) {
  const seen = {}, fins = {}, legs = {}, off = {}, sets = []; console.log('stratégie    survie  sang  gens  forêt couv  champ pré mais  écus  rel  crues ébou faim  morts<15  fins');
  for (const k in STR) {
    const a = {}, F = {}; const add = (n, v) => a[n] = (a[n] || 0) + v;
    for (let i = 0; i < N; i++) {
      const s = play(k, i + 1, { known: i % 2 ? Object.keys(S.LEGENDES) : [] }), m = s.end.m, c = t => s.facts.filter(f => f.k === t).length;
      for (const x in s.seen) seen[x] = (seen[x] || 0) + 1; for (const x in s.off || {}) off[x] = (off[x] || 0) + 1; F[s.end.k] = (F[s.end.k] || 0) + 1; fins[s.end.k] = (fins[s.end.k] || 0) + 1; legs[s.end.leg.k] = (legs[s.end.leg.k] || 0) + 1;
      add('blood', m.blood ? 1 : 0); add('home', S.home().length); for (const q of ['foret', 'cv', 'champ', 'pre', 'maison', 'e', 'rel']) add(q, m[q]); add('crue', c('crue')); add('ebo', c('eboulement')); add('faim', c('faim')); add('jeune', s.ppl.filter(p => p.d && p.d - p.b < 15).length); if (k !== 'hasard') sets.push(new Set(Object.keys(s.seen)));
    }
    const q = (n, d = 1) => (a[n] / N).toFixed(d).padStart(5); console.log(k.padEnd(12), q('blood', 2), q('home'), q('foret'), q('cv', 2), q('champ'), q('pre'), q('maison'), q('e'), q('rel'), q('crue'), q('ebo'), q('faim'), q('jeune'), ' ', Object.entries(F).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v / N * 100)).join(', '));
  }
  const T = N * Object.keys(STR).length; console.log('\nfins', fins, '\nlégendes', legs); const L = S.SITL.map(s => [s.id, Math.round((seen[s.id] || 0) / T * 100)]).sort((a, b) => a[1] - b[1]);
  console.log('situations', S.SITL.length, '| jamais vues :', S.SITL.filter(s => !seen[s.id]).map(s => s.id).join(' ') || 'aucune'); console.log('rares :', L.slice(0, 22).map(x => x.join(' ')).join(', ')); console.log('fréquentes :', L.slice(-22).map(x => x.join(' ')).join(', '));
  let ov = 0, n = 0; for (let i = 0; i < 4000; i++) { const a = pk(sets), b = pk(sets); if (a === b) continue; let c = 0; for (const x of a) if (b.has(x)) c++; ov += c / Math.min(a.size, b.size); n++; } console.log('situations par partie', (sets.reduce((s, x) => s + x.size, 0) / sets.length).toFixed(1), '| recouvrement moyen entre deux parties', (ov / n * 100).toFixed(0) + ' %');
}
