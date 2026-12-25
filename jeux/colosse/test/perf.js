/* Cout processeur par image, processeur bride x6 (ordre de grandeur d'un telephone d'entree de gamme), et ramasse-miettes.
   Le processeur graphique n'est PAS mesure : pas de vrai telephone ici. node test/perf.js [geant] */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const g = +process.argv[2] || 0, b = await chromium.launch({ args: ['--enable-precise-memory-info'] }), p = await b.newPage({ viewport: { width: 360, height: 800 } });
  await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; window.DC = 0; g.drawArrays = g.drawElements = () => { window.DC++; }; }); await p.addInitScript(fs.readFileSync(__dirname + '/bot.js', 'utf8'));
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready')); const c = await p.context().newCDPSession(p);
  await p.evaluate(async g => { M.save.tut = 1; M.save.up.fill(3); M.bot = true; M.god = true; await M.begin(g, 0); document.getElementById('iG').click(); M.pilot = BOT(1.2); setInterval(() => M.mode === 'camp' && M.take(0), 500); }, g); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => { M.prof = true; DC = 0; const d = []; let l = 0, gc = 0, pm = performance.memory.usedJSHeapSize, m0 = pm, up = 0; await new Promise(ok => { const t0 = performance.now(); (function f(t) { if (l) d.push(t - l); l = t; const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; else up += m - pm; pm = m; t - t0 < 25000 ? requestAnimationFrame(f) : ok(); })(t0); }); d.sort((a, b) => a - b); return { images: d.length, cpu_moyen_ms: +(M.perf.cpu / M.perf.n).toFixed(2), cpu_pire_ms: +M.perf.worst.toFixed(2), intervalle_median: +d[d.length >> 1].toFixed(1), p99: +d[d.length * .99 | 0].toFixed(1), pire: +d[d.length - 1].toFixed(1), appels_dessin: +(DC / d.length).toFixed(1), octets_par_image: up / d.length | 0, ramasse_miettes: gc, avancee: M.R.prog }; });
  console.log('geant', g, r); await b.close();
})();
