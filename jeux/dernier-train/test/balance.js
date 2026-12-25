/* Equilibrage. node test/balance.js [parties] */
const { POL, play, C, D } = require('./bot.js'), N = +process.argv[2] || 200;
const mk = lv => { const s = C.freshSave(); s.nights = 5; if (lv >= 0) for (const u of D.UPS) if (lv || !['cuisine', 'serre', 'theatre'].includes(u.k)) s.up[u.k] = lv; if (lv > 0) s.train = lv > 1 ? ['voiture', 'cuisine', 'serre', 'theatre'] : ['voiture', 'voiture', 'cuisine']; return s; };
const avg = (a, k) => a.reduce((x, r) => x + r[k], 0) / a.length;
for (const lv of process.argv[3] ? [+process.argv[3]] : [0, 1, 3, 5]) {
  console.log('\n--- ameliorations niveau', lv);
  for (const k in POL) { const a = []; for (let i = 0; i < N; i++) a.push(play(mk(lv), k, { lvl: [0, 2, 5, 9][[0, 1, 3, 5].indexOf(lv)] }));
    console.log(k.padEnd(9), 'terminus', (100 * avg(a, 'win')).toFixed(0).padStart(3) + '%', 'gare', avg(a, 'stage').toFixed(1), 'rentres', avg(a, 'homes').toFixed(1), 'effaces', avg(a, 'lost').toFixed(1), 'lueurs', avg(a, 'lu').toFixed(0).padStart(4), 'minutes', (avg(a, 't') / 60).toFixed(1), 'inc', (a.reduce((x, r) => x + r.R.st.incOk, 0) / a.reduce((x, r) => x + r.R.st.incOk + r.R.st.incKo, 0) * 100).toFixed(0) + '%', 'duos', (a.reduce((x, r) => x + r.R.st.duo, 0) / N).toFixed(1), 'coalMade', (a.reduce((x, r) => x + r.R.st.coalMade, 0) / N).toFixed(1), 'fed', (a.reduce((x, r) => x + r.R.st.fed, 0) / N).toFixed(1)); }
}
