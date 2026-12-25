/* Carriere complete : nuits jusqu'a la fin, avec achats. node test/career.js [strategie] [n] */
const { play, C, D } = require('./bot.js'), k = process.argv[2] || 'moyen', N = +process.argv[3] || 25; let tn = 0, tm = 0, fw = 0, fl = 0; const cur = {};
for (let j = 0; j < N; j++) {
  const s = C.freshSave(); let min = 0;
  for (let n = 0; n < 60; n++) {
    const f = C.nHome(s) >= D.FINAL_AT, r = play(s, k, { final: f }); min += r.t / 60; const q = cur[n] || (cur[n] = { n: 0, w: 0, s: 0, h: 0, l: 0, u: 0 }); q.n++; q.w += r.win; q.s += r.stage; q.h += C.nHome(s); q.l += r.lu;
    if (f) { if (r.win) { fw++; tn += n + 1; tm += min; break; } fl++; }
    for (let g = 0; g < 9; g++) { const c = D.UPS.filter(u => (s.up[u.k] || 0) < 5 && D.upCost(u, s.up[u.k] || 0) <= s.lu); if (!c.length) break; c.sort((a, b) => D.upCost(a, s.up[a.k] || 0) - D.upCost(b, s.up[b.k] || 0)); C.buy(s, c[0].k); }
    q.u += Object.values(s.up).reduce((a, b) => a + b, 0);
  }
}
console.log(k, 'fin atteinte', fw + '/' + N, 'nuits', (tn / fw).toFixed(1), 'minutes de trajet', (tm / fw).toFixed(0), 'echecs derniere nuit', fl);
for (const n in cur) if (n < 14) { const q = cur[n]; console.log(' nuit', +n + 1, 'n', q.n, 'terminus', Math.round(q.w / q.n * 100) + '%', 'gare', (q.s / q.n).toFixed(1), 'fenetres', (q.h / q.n).toFixed(1), 'lueurs', (q.l / q.n).toFixed(0), 'niveaux', (q.u / q.n).toFixed(1)); }
