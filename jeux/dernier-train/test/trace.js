/* Trajectoire moyenne d'une strategie : node test/trace.js adroit 0 */
const { play, C, D } = require('./bot.js'), k = process.argv[2] || 'adroit', lv = +process.argv[3] || 0, st = {};
const go = C.go; C.go = (R, i) => { const o = st[R.stage] || (st[R.stage] = { n: 0, w: 0, c: 0, b: 0, f: 0, l: 0 }); o.n++; o.w += R.w; o.c += R.coal; const s = R.S.filter(Boolean); o.b += s.length; o.f += s.reduce((x, p) => x + p.f, 0) / (s.length || 1); o.l += R.left; return go(R, i); };
for (let i = 0; i < 80; i++) { const s = C.freshSave(); s.nights = 5; for (const u of D.UPS) if (lv || !['cuisine', 'serre', 'theatre'].includes(u.k)) s.up[u.k] = lv; if (lv) s.train = ['voiture', 'cuisine', 'serre', 'theatre']; play(s, k, { lvl: [0, 2, 4, 5, 7, 9][lv] }); }
for (const s in st) { const o = st[s]; console.log('gare', s, 'n', o.n, 'blanc', (o.w / o.n).toFixed(2), 'charbon', (o.c / o.n).toFixed(1), 'a bord', (o.b / o.n).toFixed(1), 'flamme', (o.f / o.n).toFixed(0), 'laisses', (o.l / o.n).toFixed(1)); }
