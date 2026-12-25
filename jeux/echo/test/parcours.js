/* Parcours réel : vrai doigt (événements tactiles), clics sur les boutons, chapitre 1 puis la fin de l'histoire.  node test/parcours.js */
const { launch, open } = require('./page.js'), ok = (n, c, x = '') => { console.log(c ? 'OK   ' : 'ÉCHEC', n, x); if (!c) process.exitCode = 1; };
const drive = async (p, stop, max = 400) => { for (let i = 0; i < max; i++) { const m = await p.evaluate(() => { for (let k = 0; k < 500 && M.mode === 'play' && S.R.phase !== 3 && !S.G.over && !(S.G.win && S.R.phase === 2); k++) { if (window.god) S.H.hp = S.H.max; M.step(); } return M.mode; }); if (m === 'power') { await p.waitForTimeout(380); await p.locator('#pL button').first().tap(); await p.waitForTimeout(60); } else if (stop.includes(m)) return m; else await p.waitForTimeout(120); } return 'temps dépassé'; };
(async () => {
  const b = await launch(); await Promise.all([(async () => {
    const p = await open(b, { name: 'chapitre 1' }), c = await p.context().newCDPSession(p); await p.locator('#go').tap(); await p.waitForTimeout(1000);
    const h0 = await p.evaluate(() => [S.H.x, S.H.y]), t = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await t('touchStart', 180, 600); for (let i = 1; i <= 15; i++) { await t('touchMove', 180 + i * 6, 600 - i * 10); await p.waitForTimeout(16); } await p.waitForTimeout(500); await t('touchEnd');
    const h1 = await p.evaluate(() => [S.H.x, S.H.y]); ok('le doigt déplace le héros', h1[0] > h0[0] + 1.5 && h1[1] > h0[1] + 2, h1.map(v => v.toFixed(1)).join(' '));
    await p.locator('#pa').tap(); ok('pause', await p.evaluate(() => M.mode) === 'pause'); await p.locator('#re').tap(); ok('reprise', await p.evaluate(() => M.mode) === 'play');
    await p.evaluate(() => { M.bot = () => BOT.tick({}); window.god = 1; }); const m = await drive(p, ['over']); ok('chapitre 1 fini', m === 'over' && (await p.textContent('#vT')).includes('à toi'), m);
    const g = await p.evaluate(() => [M.save.gold, M.save.ch, M.save.tut, M.save.mem.length]); ok('or, lieu suivant, tutoriel, boucles gardées', g[0] > 0 && g[1] === 1 && g[2] === 2 && g[3] > 0, g.join(' '));
    if (await p.locator('#vU').isVisible()) { await p.locator('#vU').tap(); ok('achat à la fin de partie', await p.evaluate(() => M.save.up.reduce((a, b) => a + b)) === 1); }
    await p.reload(); await p.waitForFunction(() => window.M && M.mode === 'title'); ok('progression relue après rechargement', await p.evaluate(() => M.save.ch) === 1);
  })(), (async () => {
    const p = await open(b, { name: 'fin' }); await p.evaluate(() => { M.save.tut = 2; M.save.ch = 4; M.save.up = [5, 5, 5, 5, 5, 4, 3, 5, 5]; M.save.falls = 4; M.seed = 21; M.home(); }); await p.locator('#go').tap(); await p.waitForTimeout(300);
    await p.evaluate(() => { M.bot = () => BOT.tick({}); window.god = 1; }); const m = await drive(p, ['end', 'over']); ok('la fin se déclenche', m === 'end', m);
    if (m === 'end') { await p.waitForSelector('#eB:not([hidden])', { timeout: 90000 }); await p.locator('#eB').tap(); ok('boucle sans fin ouverte', (await p.textContent('#go')).includes('sans fin')); await p.evaluate(() => { M.bot = null; }); await p.locator('#go').tap(); await p.waitForTimeout(500); ok('boucle sans fin lancée', await p.evaluate(() => S.G.endless && M.mode !== 'title')); }
  })()]); await b.close();
})();
