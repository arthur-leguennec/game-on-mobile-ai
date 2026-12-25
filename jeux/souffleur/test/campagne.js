/* Campagne entière jouée par des profils humains, achats compris : nuits recommencées, durée, casses. node test/campagne.js [campagnes] */
const D = require('../game/data.js'), S = require('../game/sim.js')(D), Bot = require('./bot.js'), dt = 1 / 120, N = +process.argv[2] || 12;
const F = x => x.toFixed(1), prof = { adroit: { lag: .2, err: .35, fear: .4 }, moyen: { lag: .32, err: .8, fear: .55 }, maladroit: { lag: .5, err: 1.4, fear: .75 } };
for (const [nom, p] of Object.entries(prof)) {
  const R = Array.from({ length: 11 }, () => ({ e: 0, h: 0, b: 0, c: 0, m: 0, w: {} })); let mins = 0, left = 0, ups = 0, cols = 0, stuck = 0;
  for (let k = 0; k < N; k++) {
    let coins = 0, up = [0, 0, 0, 0], own = [0];
    for (let i = 0; i < 11; i++) for (let tries = 0; ; tries++) {
      if (tries > 7) { stuck++; break; } let gr = 1 + (Math.random() < .7) + (Math.random() < .3 + .1 * up[1]); S.n.up = up; S.n.own = own; S.n.comp = i ? Math.random() * 12 | 0 : -1;
      const r = R[i]; S.ev = (e, a) => { if (e === 'break' || e === 'left') { const q = e === 'left' ? 'parti' : a; r.w[q] = (r.w[q] || 0) + 1; } }; const b = Bot(S, { ...p, greed: gr, spec: D.SPECIES }); S.start(i, 0); let t = 0; while (!S.n.over && t < 400) { b(dt); S.step(dt); t += dt; } mins += t / 60 + .35;
      r.e++; r.h += S.n.happy; r.b += S.n.broke; r.c += S.n.coins; r.m += S.n.made; coins += S.n.coins; const win = S.n.happy >= S.n.goal; if (win) coins += 15 + i * 6;
      for (let g = 1; g;) { g = 0; let j = -1; up.forEach((l, q) => { if (l < 4 && (j < 0 || D.UPS[q].p[l] < D.UPS[j].p[up[j]])) j = q; }); const cn = D.COLORS.findIndex((c, q) => !own.includes(q)); if (j >= 0 && D.UPS[j].p[up[j]] <= coins && (cn < 0 || D.UPS[j].p[up[j]] <= D.COLORS[cn].p * 1.3)) { coins -= D.UPS[j].p[up[j]]; up[j]++; g = 1; } else if (cn >= 0 && D.COLORS[cn].p <= coins) { coins -= D.COLORS[cn].p; own.push(cn); g = 1; } }
      if (win) break;
    } left += coins; ups += up.reduce((a, b) => a + b); cols += own.length;
  }
  console.log(`\n${nom} : ${F(mins / N)} min de campagne, ${F(ups / N)}/16 améliorations, ${F(cols / N)}/8 couleurs, blocages ${stuck}`); R.forEach((r, i) => console.log(' nuit', String(i + 1).padStart(2), 'essais', F(r.e / N), 'contents', F(r.h / r.e) + '/' + D.NIGHTS[i].goal, 'casses', F(r.b / r.e), 'éclats', Math.round(r.c / r.e), Object.entries(r.w).map(([a, b]) => a + ' ' + F(b / r.e)).join(' ')));
}
