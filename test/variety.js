/* Captures des evenements, mecaniques de mer, voeux et fin de partie. node test/variety.js <dossier> */
const { chromium } = require('playwright'), path = require('path'), S = process.argv[2] + '/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const jobs = [];
  for (let k = 0; k < 5; k++) jobs.push(['e' + k, k => { M.ev = k; M.start([0, 3, 2, 4, 5][k], 0); for (let i = 0; i < 9000; i++) { M.step(); M.R.night = 1; if (M.EV.on && M.B.x > M.EV.x0 + (k === 3 ? 38 : 44)) break; } }, k, 0]);
  for (const [s, t] of [[1, 8], [2, 9], [3, 10]]) jobs.push(['m' + t, ([s, t]) => { M.start(s, 0); for (let i = 0; i < 9000; i++) { M.step(); M.R.night = 1; const e = M.E.find(e => e.on && e.t === t); if (e && e.x - M.B.x < (t === 10 ? 2 : 4)) break; } }, [s, t], 0]);
  jobs.push(['v', () => { M.start(0, 0); for (let i = 0; i < 9000 && M.R.sea === 0; i++) { M.R.night = 1; M.bot = M.R.dist < 590; M.step(); } }, 0, 900]);
  jobs.push(['o', () => { M.start(0, 0); for (let i = 0; i < 2600; i++) M.step(); M.R.night = 0; for (let i = 0; i < 40; i++) M.step(); }, 0, 5500, 640]);
  const run = async () => {
    for (let j; (j = jobs.shift());) {
      const p = await b.newPage({ viewport: { width: 360, height: j[4] || 780 } }); p.on('pageerror', e => console.log('ERREUR', j[0], e.message));
      await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready'));
      await p.evaluate(() => { M.save.tut = 1; M.bot = true; }); await p.evaluate(j[1], j[2]); await p.waitForTimeout(j[3] || 260); await p.screenshot({ path: S + j[0] + '.png' });
      if (j[0] === 'v') { await p.click('#vL button'); await p.waitForTimeout(1500); console.log('voeu', await p.evaluate(() => [M.R.w.join(''), document.body.dataset.m, M.R.dist > 600])); }
      if (j[0] === 'o') { const a = await p.evaluate(() => [M.save.coins, M.save.up.join('')]); await p.click('#oU'); console.log('amelioration', a, await p.evaluate(() => [M.save.coins, M.save.up.join('')])); }
      await p.close();
    }
  };
  await Promise.all([run(), run(), run()]); await b.close();
})();
