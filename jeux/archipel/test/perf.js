/* Coût processeur par image, processeur bridé x6, archipel plein et semaines qui s'enchaînent.
   Le GPU n'est PAS mesuré ici : pas de vrai téléphone. node test/perf.js */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--enable-precise-memory-info'] }), p = await b.newPage({ viewport: { width: 360, height: 800 } }); p.on('pageerror', e => console.log('ERREUR', e.message));
  await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; });
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.dataset.m === 'home');
  await p.evaluate(() => { for (let i = 0; i < 13; i++) M.meta.seen[i] = 1; M.free(); const S = M.S; S.isl.fill(null);[4, 0, 5, 1, 3, 8, 7, 2, 9, 6].forEach((k, p) => { Sim.put(S, k, p, 6); S.isl[p].s = 3; }); for (let a = 0; a < 10; a++) for (const c of Sim.NEAR[a]) if (c < 10 && a < c && (a + c) % 2) S.link.push([a, c]); S.bmax = S.breath = 900; M.play(); });
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.waitForTimeout(1500);
  console.log(await p.evaluate(async () => {
    M.prof = true; const d = [], g = []; let l = 0, gc = 0, pm = 0; Snd.init(); await new Promise(r => setTimeout(r, 1500)); await new Promise(ok => { const t0 = performance.now(); (function f(t) { if (l) d.push(t - l); l = t; const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; pm = m; if (!M.busy) { const a = performance.now(); M.next(); g.push(performance.now() - a); } t - t0 < 20000 ? requestAnimationFrame(f) : ok(); })(t0); });
    d.sort((a, b) => a - b); return { liens: M.S.link.length, images: d.length, cpu_moyen_ms: +(M.perf.cpu / M.perf.n).toFixed(2), cpu_pire_ms: +M.perf.worst.toFixed(1), p99_ms: +d[d.length * .99 | 0].toFixed(1), pire_ms: +d[d.length - 1].toFixed(1), au_dela_33ms: d.filter(x => x > 34).length, semaines: g.length, calcul_semaine_ms: +Math.max(...g).toFixed(1), gc, qualite: M.V.q };
  })); await b.close();
})();
