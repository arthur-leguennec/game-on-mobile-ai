/* Coût processeur par image, processeur bridé x6, dans le pire cas : 40 ennemis, 7 échos, tous les pouvoirs, nuit.
   Les appels de dessin sont vidés : le processeur graphique n'est PAS mesuré ici (pas de vrai téléphone).   node test/perf.js [secondes] */
const { launch, open } = require('./page.js'), sec = +process.argv[2] || 14;
(async () => {
  const b = await launch(false);
  await Promise.all([['normal', 0], ['pire cas', 1]].map(async ([name, hard]) => {
    const p = await open(b, { init: () => { const g = WebGLRenderingContext.prototype; window.DC = 0; g.drawArrays = g.drawElements = () => { window.DC++; }; } });
    const c = await p.context().newCDPSession(p);
    await p.evaluate(h => { M.save.tut = 2; M.save.hint = {}; M.save.up = h ? [5, 5, 5, 5, 5, 4, 3, 5, 5] : [1, 1, 1, 1, 1, 1, 1, 1, 1]; M.seed = 4; M.start(h ? 4 : 0, 0);
      const top = () => { if (h) { for (let i = 0; i < 20; i++) S.G.p[i] = POWERS[i].m; S.derive(); S.H.w = S.G.w; let n = 0; for (const e of S.foe) if (e.on) { n++; e.hp = e.max; } while (n++ < 40) { const e = S.spawnFar([0, 1, 2, 3, 4, 5, 6][n % 7]); if (e) e.sp = Math.min(e.sp, 20); } } S.H.hp = S.H.max; };
      if (h) { S.enter(3, 1, 0); M.roomCard(); } BOT.reset(3); let k = 0; M.bot = () => { if (h || k++ % 6 === 0) BOT.input = 1; BOT.tick({}); top(); if (h) { S.R.heart = 100; S.R.time = 2000; } else if (S.R.phase === 3) S.take(S.deal()[0]); }; }, hard);
    await p.waitForTimeout(500); if (hard) await p.evaluate(() => { for (let i = 0; i < 4500; i++) M.step(); });
    // le robot coûte du temps : on ne le compte pas, il joue une fois sur dix images
    await p.evaluate(() => { const f = M.bot; let t = 0; M.bot = () => { const a = performance.now(); f(); M.perf.q += performance.now() - a; }; });
    await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.waitForTimeout(1200);
    const r = await p.evaluate(async sec => { M.prof = true; M.perf.cpu = M.perf.n = M.perf.worst = M.perf.q = 0; DC = 0; const d = []; let l = 0, gc = 0, pm = 0; await new Promise(ok => { const t0 = performance.now(); (function f(t) { if (l) d.push(t - l); l = t; const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; pm = m; t - t0 < sec * 1000 ? requestAnimationFrame(f) : ok(); })(t0); }); d.sort((a, b) => a - b);
      return { images: d.length, 'ms par image (sans le robot)': +((M.perf.cpu - M.perf.q) / M.perf.n).toFixed(2), 'pire image, robot compris': +M.perf.worst.toFixed(1), 'intervalle médian': +d[d.length >> 1].toFixed(1), p99: +d[d.length * .99 | 0].toFixed(1), 'ramasse-miettes': gc, 'sprites au pic': Gfx.peak, 'appels de dessin': +(DC / M.perf.n).toFixed(1), ennemis: S.foe.filter(e => e.on).length, échos: S.echoes() }; }, sec);
    console.log(name, r);
  })); await b.close();
})();
