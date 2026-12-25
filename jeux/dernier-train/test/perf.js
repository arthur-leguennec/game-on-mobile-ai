/* Cout processeur par image, CPU bride x6, sur le train le plus charge. Le GPU n'est pas mesure : pas de vrai telephone. node test/perf.js */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--enable-precise-memory-info'] }), p = await b.newPage({ viewport: { width: 360, height: 800 } });
  await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; });
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready'));
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await p.evaluate(() => { M.save.tut = 1; M.save.nights = 6; M.save.train = ['voiture', 'cuisine', 'serre', 'theatre']; for (const u of UPS) M.save.up[u.k] = 3; for (const k in INC) M.save.inc[k] = 1; for (const d of DUOS) M.save.duo[d[0] + d[1]] = 1;
    M.start({ nuit: 'neige' }); const R = M.R; for (let i = 0; i < 14; i++) R.S[i] = { d: PAX[i], f: 80, cd: 2, faded: 0, nl: 0, nd: 0, meet: 0 }; M.C.depart(R); M.C.go(R, M.C.next(R)[0]); M.phase(); R.w = .2; });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(async () => {
    M.prof = true; const d = []; let l = 0, gc = 0, pm = 0, k = 0;
    await new Promise(ok => { const t0 = performance.now(); (function f(t) { if (l) d.push(t - l); l = t; const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; pm = m; const R = M.R; if (R && R.phase === 'route') { R.w = Math.min(R.w, .3); R.wt = 0; R.S.forEach(q => q && (q.f = Math.max(q.f, 50))); if (++k % 200 === 0 && !R.inc) M.C.startInc(R, ['etoiles', 'mites', 'feu', 'neige'][k / 200 % 4 | 0]); if (R.p < 60) { R.coal = 9; M.C.feed(R); } if (R.prog > R.len * .9) R.prog = 1; } t - t0 < 25000 ? requestAnimationFrame(f) : ok(); })(t0); });
    d.sort((a, b) => a - b); return { images: d.length, cpu_moyen_ms: +(M.perf.cpu / M.perf.n).toFixed(2), cpu_pire_ms: +M.perf.worst.toFixed(2), intervalle_median: +d[d.length >> 1].toFixed(1), p99: +d[d.length * .99 | 0].toFixed(1), pire: +d[d.length - 1].toFixed(1), au_dela_33ms: d.filter(x => x > 34).length, gc, qualite: M.V.q };
  }); console.log(r); await b.close();
})();
