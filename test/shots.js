/* Captures d'ecran et parcours tactile. node test/shots.js <dossier> */
const { chromium } = require('playwright'), path = require('path'), S = process.argv[2] + '/';
const url = 'file://' + path.resolve(__dirname, '../game/index.html');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async () => { const p = await b.newPage({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1.5, hasTouch: true }); p.on('pageerror', e => console.log('ERREUR', e.message)); await p.goto(url); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.waitForTimeout(900); return p; };
  await Promise.all([
    (async () => { const p = await open(); await p.screenshot({ path: S + 'a0.png' }); await p.click('#go'); await p.waitForTimeout(6500);
      await p.mouse.move(180, 600); await p.mouse.down(); await p.mouse.move(150, 660, { steps: 5 }); await p.waitForTimeout(2500); await p.screenshot({ path: S + 'a1.png' });
      console.log('lune apres glisse', JSON.stringify(await p.evaluate(() => [M.L.fx, M.L.p, M.R.dist, M.save.tut]))); await p.mouse.up(); await p.waitForTimeout(800); console.log('relache', await p.evaluate(() => M.L.p));
      await p.click('#pa'); await p.waitForTimeout(500); await p.screenshot({ path: S + 'a2.png' }); await p.click('#re'); await p.evaluate(() => { M.bot = true; for (let i = 0; i < 6000 && !M.save.tut; i++) M.step(); }); console.log('tuto fini', await p.evaluate(() => [M.save.tut, M.R.dist, M.st.arch])); })(),
    (async () => { const p = await open(); await p.evaluate(() => { M.save.tut = 1; M.bot = true; M.start(5, 0); for (let i = 0; i < 12000 && !M.R.end; i++) { M.step(); M.R.night = 1; } for (let i = 0; i < 1100; i++) M.step(); }); await p.waitForTimeout(5000); await p.screenshot({ path: S + 'a3.png' }); await p.evaluate(() => { for (let i = 0; i < 1000; i++) M.step(); }); await p.waitForTimeout(4500); await p.screenshot({ path: S + 'a4.png' }); console.log('fin', await p.evaluate(() => [M.mode, M.save.end])); })(),
    (async () => { const p = await open(); await p.evaluate(() => { M.save.coins = 700; M.save.sea = 3; M.home(); }); for (const [i, id] of [[5, 'bB'], [6, 'bS'], [7, 'bM']]) { await p.click('#' + id); await p.waitForTimeout(600); await p.screenshot({ path: S + 'a' + i + '.png' }); await p.click('#close'); await p.waitForTimeout(500); } })(),
    (async () => { const p = await open(); await p.evaluate(() => { M.save.tut = 1; M.bot = true; M.start(4, 0); for (let i = 0; i < 9000; i++) { M.step(); const s = M.E.find(e => e.on && e.t === 6); if (s && s.x - M.B.x < 6 && s.x > M.B.x && M.B.y < 2) break; } M.bot = false; }); await p.waitForTimeout(130); await p.screenshot({ path: S + 'a8.png' }); await p.evaluate(() => { M.bot = true; M.start(1, 0); for (let i = 0; i < 9000; i++) { M.step(); if (M.B.wh) break; } for (let i = 0; i < 20; i++) M.step(); }); await p.waitForTimeout(80); await p.screenshot({ path: S + 'a9.png' }); })(),
  ]); await b.close();
})();
