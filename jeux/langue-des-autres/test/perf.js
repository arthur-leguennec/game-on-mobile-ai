/* Cout par image avec un processeur bride x6 (mesure DevTools), par scene. Le rendu GPU est ici logiciel : on ne mesure que le travail du fil principal.
   node test/perf.js */
const { ouvre } = require('./page.js'), { va, pas, SC } = require('./captures.js');
const L = ['rite', 'hameau', 'marche', 'conseil', 'pont', 'camp5'];
(async () => { let ko = 0; const F = async nom => {
  const { p, err, fin } = await ouvre({ init: () => { const R = window.requestAnimationFrame.bind(window); window.__c = []; window.requestAnimationFrame = f => R(t => { const a = performance.now(); f(t); window.__c.push(performance.now() - a); }); window.__l = []; new PerformanceObserver(o => o.getEntries().forEach(e => window.__l.push(Math.round(e.duration)))).observe({ type: 'longtask' }); } });
  await va(p, SC[nom], { A: 55, B: 55 }); await p.waitForTimeout(1500); const s = await p.context().newCDPSession(p); await s.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await s.send('Performance.enable'); const M = async () => Object.fromEntries((await s.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  for (let i = 0; i < 4; i++) { await p.evaluate(pas); await p.waitForTimeout(500); } // en situation : personnages, bulle
  await p.evaluate(() => { __c.length = 0; __l.length = 0; }); const a = await M(); await p.waitForTimeout(5000); const b = await M(), r = await p.evaluate(() => ({ c: __c.slice().sort((x, y) => x - y), l: __l.slice() }));
  const n = r.c.length, q = f => r.c[Math.min(n - 1, n * f | 0)].toFixed(1), tot = (b.TaskDuration - a.TaskDuration) * 1000 / n;
  await p.evaluate(() => { __l.length = 0; }); for (let i = 0; i < 6; i++) { await p.evaluate(pas); await p.waitForTimeout(350); } const act = await p.evaluate(() => __l.slice());
  if (+q(.95) > 8 || err.length) ko = 1; console.log(`${nom.padEnd(8)} ${n} images | script par image : median ${q(.5)} ms, 95 % ${q(.95)} ms, max ${q(1)} ms | toutes taches ${tot.toFixed(1)} ms/image | mises en page ${b.LayoutCount - a.LayoutCount} | tas ${((b.JSHeapUsedSize - a.JSHeapUsedSize) / 1024).toFixed(0)} ko | taches longues au repos ${JSON.stringify(r.l)} en jouant ${JSON.stringify(act)}`); await fin(); };
  for (let i = 0; i < L.length; i += 2) await Promise.all(L.slice(i, i + 2).map(F)); console.log(ko ? 'FAIL' : 'PASS'); process.exit(ko); })();
