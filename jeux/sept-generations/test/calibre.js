/* Mesure moyenne et écart-type de l'affinité brute de chaque fin et légende sur les parties des robots ; à recopier dans data.js (NORME). */
const { play, STR, S } = require('./robots'), A = {}, L = {}; const push = (o, k, v) => (o[k] = o[k] || []).push(v);
for (const k in STR) for (let i = 0; i < 50; i++) { const s = play(k, i + 500, { known: i % 2 ? Object.keys(S.LEGENDES) : [] }), m = S.metrics(); for (const f in S.FINS) push(A, f, S.FINS[f].s(m, s)); for (const l in S.LEGENDES) push(L, l, s.tags[S.LEGENDES[l].g] || 0); }
const st = a => { const m = a.reduce((x, y) => x + y) / a.length; return [+m.toFixed(2), +Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length).toFixed(2)]; };
const o = {}; for (const [n, X] of [['fins', A], ['leg', L]]) { o[n] = {}; for (const k in X) o[n][k] = st(X[k]); } console.log('const NORME = ' + JSON.stringify(o) + ';');
