/* Cas a part : perte du contexte WebGL, saisons sans fin, defaite, bouton retour, sauvegarde abimee. node test/divers.js <dossier> */
const { chromium } = require('playwright'), path = require('path'), D = process.argv[2] + '/'; let bad = 0; const ok = (n, v) => { console.log(v ? 'ok   ' : 'RATE ', n); if (!v) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), U = 'file://' + path.resolve(__dirname, '../game/index.html');
  const open = async (sv, mode) => { const p = await b.newPage({ viewport: { width: 360, height: 800 } }); p.on('pageerror', e => ok('erreur ' + e.stack.slice(0, 200), false)); await p.addInitScript(s => { if (!localStorage.racines1) localStorage.racines1 = s; }, sv); await p.goto(U); await p.waitForFunction(m => window.M && M.mode === m, mode, { timeout: 40000 }); return p; };
  const J = o => JSON.stringify({ runs: 4, q: 5, end: 1, up: Array(9).fill(2), ...o });
  await Promise.all([
    (async () => { const p = await open('{cass', 'play'); ok('sauvegarde illisible : le jeu demarre', true); await p.close(); })(),
    (async () => { const p = await open(J({}), 'home'); await p.waitForTimeout(800); for (const n of [0, 1, 2, 3, 4]) { await p.evaluate(n => { M.save.inf = n; M.start(5, true); }, n); await p.waitForFunction(n => M.mode === 'play' && M.S.q.n === 'Saison ' + (n + 1), n); if (n === 3) await p.waitForFunction(() => M.mode === 'pick', null, { timeout: 8000 }); } ok('cinq saisons sans fin', true); await p.waitForTimeout(700); await p.screenshot({ path: D + 'inf.png' }); await p.close(); })(),
    (async () => {
      const p = await open(J({ q: 2, end: 0 }), 'home'); await p.evaluate(() => M.start(2)); await p.waitForFunction(() => M.mode === 'play'); await p.waitForTimeout(800); await p.evaluate(() => { window.X = document.getElementById('c').getContext('webgl').getExtension('WEBGL_lose_context'); X.loseContext(); }); await p.waitForTimeout(400); await p.evaluate(() => X.restoreContext()); await p.waitForTimeout(4500); await p.screenshot({ path: D + 'contexte.png' });
      ok('retour : pause', await p.evaluate(() => goBack() && M.mode === 'pause')); await p.click('#re'); await p.evaluate(() => { M.S.mo.hp = .1; M.S.sap = 0; for (const n of M.S.N) if (n.k === 'eau') n.res = 0; M.S.season = 3; M.S.len = 900; }); await p.evaluate(() => M.S.finish(false)); await p.waitForFunction(() => M.mode === 'over', null, { timeout: 9000 }); await p.waitForTimeout(600); await p.screenshot({ path: D + 'perdu.png' }); ok('defaite', true);
      ok('retour : clairiere', await p.evaluate(() => goBack())); await p.waitForFunction(() => M.mode === 'home'); ok('retour a l’accueil : quitte', await p.evaluate(() => goBack() === false)); await p.close(); })(),
  ]); await b.close(); console.log(bad ? 'ECHEC' : 'tout passe'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e.message); process.exit(1); });
