/* Cout processeur par image, CPU bride x6 (ordre de grandeur d'un telephone d'entree de gamme), et pauses du ramasse-miettes.
   Le GPU n'est pas mesure ici : pas de vrai telephone. node test/perf.js */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--enable-precise-memory-info'] }), p = await b.newPage({ viewport: { width: 360, height: 800 } });
  // GPU logiciel exclu : les appels WebGL de dessin deviennent vides
  await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; });
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready'));
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await p.evaluate(() => { M.save.tut = 1; M.bot = true; M.start(0, 1); }); await p.waitForTimeout(3000);
  const r = await p.evaluate(async () => {
    M.prof = true; const d = [], w0 = performance.memory.usedJSHeapSize; let l = 0, gc = 0, pm = w0;
    await new Promise(ok => { const t0 = performance.now(); (function f(t) { if (l) d.push(t - l); l = t; const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; pm = m; t - t0 < 25000 ? requestAnimationFrame(f) : ok(); })(t0); });
    d.sort((a, b) => a - b); return { images: d.length, cpu_moyen_ms: +(M.perf.cpu / M.perf.n).toFixed(2), cpu_pire_ms: +M.perf.worst.toFixed(2), intervalle_median: +d[d.length >> 1].toFixed(1), p99: +d[d.length * .99 | 0].toFixed(1), pire: +d[d.length - 1].toFixed(1), au_dela_33ms: d.filter(x => x > 34).length, gc, qualite: M.V.q };
  }); console.log(r); await b.close();
})();
