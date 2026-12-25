/* Appli tuee en pleine nuit : la nuit reprend au dernier quai, a l'identique. node test/reprise.js */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 800 } }), u = 'file://' + path.resolve(__dirname, '../game/index.html'); let p, bad = 0; const err = [];
  const open = async () => { p = await c.newPage(); p.on('pageerror', e => err.push(e.stack)); await p.goto(u); await p.waitForFunction(() => document.body.classList.contains('ready')); };
  const st = () => p.evaluate(() => { const R = M.R; return JSON.stringify([R.stage, R.node.n, R.S.map(q => q && [q.d.id, Math.round(q.f)]), R.coal, R.lu, R.phase]); }), ok = (n, v) => { console.log(v ? 'ok ' : 'NON', n); if (!v) bad++; };
  await open(); await p.evaluate(() => { M.save.tut = 1; M.save.nights = 3; for (const k in INC) M.save.inc[k] = 1; M.go('titre'); }); await p.click('#bGo'); await p.waitForTimeout(500);
  await p.evaluate(() => { const R = M.R; M.C.move(R, -1, 0); M.C.move(R, -1, 2); M.C.depart(R); M.phase(); M.C.go(R, M.C.next(R)[0]); M.phase(); R.sched = []; R.prog = R.len - .1; }); await p.waitForFunction(() => M.R.stage === 1);
  await p.waitForTimeout(200); const a = await st(); await p.close(); await open(); ok('bouton Reprendre', /Reprendre/.test(await p.textContent('#bGo'))); await p.click('#bGo'); await p.waitForTimeout(400); const z = await st(); ok('meme etat', a === z); if (a !== z) console.log(a, '\n', z);
  await p.evaluate(() => { while (M.modal) document.querySelector('#sh button').click(); const R = M.R; if (R.phase !== 'quai') R.phase = 'quai'; M.C.depart(R); M.phase(); M.C.go(R, M.C.next(R)[0]); M.phase(); }); await p.waitForTimeout(1500); ok('ca roule', await p.evaluate(() => M.R.phase === 'route' && M.R.prog > 0));
  await p.evaluate(() => goBack()); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/pause.png' }); await p.click('[data-k=t]'); await p.waitForTimeout(400); ok('finir plus tard', /Reprendre/.test(await p.textContent('#bGo')));
  await p.click('#bGo'); await p.waitForTimeout(300); await p.evaluate(() => { while (M.modal) document.querySelector('#sh button').click(); goBack(); }); await p.waitForTimeout(300); await p.click('[data-k=q]'); await p.waitForTimeout(400); ok('abandon', /Départ/.test(await p.textContent('#bGo')));
  console.log(err.length ? err : 'aucune erreur'); await b.close(); process.exit(bad || err.length ? 1 : 0);
})();
