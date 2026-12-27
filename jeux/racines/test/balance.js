/* Equilibrage sans navigateur. node test/balance.js [parties] [ameliorations 0-5 ou "progres"] [quartier] [reaction] [adresse 0-1] */
const p = require('path'), g = f => require(p.resolve(__dirname, '../game', f)); g('data.js'); g('map.js'); g('sim.js'); const Bot = require('./bot.js');
if (process.env.ESSAI) (0, eval)(process.env.ESSAI);
const [n = 12, up = 0, only = -1, rea = 1.25, skill = 1] = process.argv.slice(2).map(Number), S = Sim;
if (only < 0) { const { spawn } = require('child_process'); const f = [...QRT.keys()], go = () => { if (f.length) spawn(process.execPath, [__filename, n, up, f.shift(), rea, skill], { stdio: 'inherit' }).on('exit', go); }; for (let i = 0; i < 4; i++) go(); }
for (let q = only; q === only && q >= 0; q++) {
  const o = [];
  for (let k = 0; k < n; k++) {
    const Q = QRT[q], U = up < 0 ? Math.min(5, Math.round(q * .24)) : up; S.nAni = ANI.filter(a => a.at <= q).length; S.fx = () => { }; S.start(Q, 7 + q + k * 997, UPS.map(() => U), {}); const b = Bot.make({ rea, skill, ani: S.nAni }); let t = 0, idle = 0, mx = 0, bas = 1; const c0 = process.hrtime.bigint();
    while (!S.over && t < 60 * 600) { Bot.tick(b, S); S.step(false); t++; if (S.sap > 60) idle++; if (S.mob.length > mx) mx = S.mob.length; if (S.mo.hp / S.mo.mhp < bas) bas = S.mo.hp / S.mo.mhp; if (!isFinite(S.sap + S.mo.hp)) { console.log('NaN'); break; } }
    o.push({ victoire: S.win, feuilles: S.leaf, coeurs: S.heartsDead / Q.hearts, duree: S.t, vert: S.green * 100, coupes: S.lost, epaves: S.kill, plantes: S.planted, traces: S.drawn, fendus: S.crackN, pv: S.mo.hp / S.mo.mhp * 100, bas: bas * 100, but: S.but()[0], noy: S.noy, feux: S.eteints, brul: S.brules, lamp: S.couches, ann: S.anneaux, seve: S.sap, oisif: idle / t * 100, foule: mx, ms: Number(process.hrtime.bigint() - c0) / 1e6 / t });
  }
  console.log(q + 1, Object.keys(o[0]).map(k => k + ' ' + (o.reduce((a, x) => a + x[k], 0) / n).toFixed(k === 'ms' ? 3 : k === 'victoire' || k === 'coeurs' || k === 'feuilles' ? 2 : 0)).join('  '));
}
