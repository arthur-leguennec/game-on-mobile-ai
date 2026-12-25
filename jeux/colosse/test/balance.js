/* Fait jouer le pilote N fois par geant, sans dessiner. node test/balance.js [geants 01234] [niveau 0-5, ou neuf chiffres] [parties] [adresse .6-1.5] [lenteur 1-3] */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), url = 'file://' + path.resolve(__dirname, '../game/index.html'), bot = fs.readFileSync(__dirname + '/bot.js', 'utf8'), [gs, up, n, sk, lent] = [process.argv[2] || '01234', process.argv[3] || "0", +process.argv[4] || 8, +process.argv[5] || 1, +process.argv[6] || 1];
  await Promise.all([...gs].map(async g => {
    const p = await b.newPage({ viewport: { width: 360, height: 800 } }); p.on('pageerror', e => console.log('ERREUR', g, e.message, e.stack.split('\n')[1]));
    await p.addInitScript(() => { const q = WebGLRenderingContext.prototype; q.drawArrays = q.drawElements = () => { }; }); await p.addInitScript(bot);
    await p.goto(url); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.evaluate(() => M.bot = true);
    const r = await p.evaluate(async ([g, up, n, sk, lent]) => {
      const o = []; M.save.tut = 1; up.length > 1 ? M.save.up.splice(0, 9, ...[...up].map(Number)) : M.save.up.fill(+up); M.save.runs = 5; window.requestAnimationFrame = () => 0;
      for (let k = 0; k < n; k++) {
        await M.begin(+g, 0); document.getElementById('iG').click(); const pilot = BOT(sk, lent); let t = 0, bad = '', lastP = 0, lastT = 0, stuck = 0, stuckAt = '';
        while (t < 600 && M.mode !== 'over' && M.mode !== 'outro') { if (M.mode === 'camp') { M.take(Math.random() * 3 | 0); } pilot(); M.step(); t += 1 / 120; if (!isFinite(M.P.y + M.P.x + M.P.en)) { bad = 'NaN'; break; } if (M.R.prog > lastP) { if (t - lastT > stuck) { stuck = t - lastT; stuckAt = lastP + ':' + M.mains[lastP].t + '>' + M.mains[Math.min(lastP + 1, M.mains.length - 1)].t; } lastP = M.R.prog; lastT = t; } }
        o.push({ win: M.mode === 'outro' ? 1 : 0, t, prog: M.R.prog / M.mains.length, falls: M.R.falls, jumps: M.R.jumps, coins: M.R.coins, aw: M.R.aw, ev: Object.keys(STATS.ev).length, flow: M.R.flow, stuck, stuckAt, bad });
      }
      const a = (k, f = 1) => (o.reduce((x, q) => x + q[k], 0) / o.length).toFixed(f); return `gagne=${a('win', 2)} t=${a('t', 0)}s (${o.map(q => q.t | 0).join(',')}) avancee=${o.map(q => (q.prog * 100 | 0) + (q.win ? '*' : '')).join(',')} chutes=${a('falls')} bonds=${a('jumps')} lucioles=${a('coins', 0)} evenements=${a('ev')} fleurs=${a('flow')} blocage max=${o.map(q => (q.stuck | 0) + 's@' + q.stuckAt).join(' ')} ${o.map(q => q.bad).join('')}`;
    }, [g, up, n, sk, lent]); console.log('geant', g, r); await p.close();
  })); await b.close();
})();
