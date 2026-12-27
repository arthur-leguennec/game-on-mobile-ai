/* Cout processeur par image, CPU bride x6 (ordre de grandeur d'un telephone d'entree de gamme), et pauses du ramasse-miettes.
   Le GPU n'est pas mesure : les appels de dessin sont vides, et il n'y a pas de vrai telephone ici. node test/perf.js [quartier ...] */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), BOT = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8').replace(/if \(typeof module[^\n]*/, '');
(async () => {
  const b = await chromium.launch({ args: ['--enable-precise-memory-info'] });
  for (const [q, av] of (process.argv.length > 2 ? process.argv.slice(2).map(Number) : [7, 9, 15, 19]).flatMap(q => [[q, 0], [q, 230]])) {
    const p = await b.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 }); await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; localStorage.racines1 = JSON.stringify({ v: 3, runs: 3, q: 19, up: Array(9).fill(3) }); });
    await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => window.M && M.mode === 'home' && document.body.classList.contains('ready')); await p.evaluate(BOT + ';window.Bot=Bot'); await p.evaluate(q => M.start(q, 0, 7 + q, 0), q); await p.waitForFunction(() => M.mode === 'play');
    await p.evaluate(s => { const S = M.S, bt = Bot.make({ ani: S.nAni }), f = S.fx; S.fx = () => { }; for (let i = 0; i < s * 60 && !S.over; i++) { for (const n of S.N) if (n.k === 'coeur') n.hp = n.mhp; Bot.tick(bt, S); S.step(false); } S.fx = f; S.pick = null; M.setLast(); M.bot = () => { for (const n of S.N) if (n.k === 'coeur') n.hp = n.mhp; S.mo.hp = S.mo.mhp; if (!S.pick) { const t = performance.now(); Bot.tick(bt, S); M.perf.cpu -= performance.now() - t; } }; }, av);
    const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.waitForTimeout(2500);
    const r = await p.evaluate(async () => {
      M.prof = true; const S = M.S, P = M.perf, d = [], cp = []; P.n = P.cpu = P.worst = 0; let l = 0, gc = 0, pm = 0, pc = 0;
      await new Promise(ok => { const t0 = performance.now(); (function f(t) { if (l) d.push(t - l); l = t; cp.push(P.cpu - pc); pc = P.cpu; const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; pm = m; t - t0 < 11000 ? requestAnimationFrame(f) : ok(); })(t0); });
      const s = a => a.sort((x, y) => x - y), D = s(d), C = s(cp); return { images: d.length, cpu_moyen: +(P.cpu / P.n).toFixed(2), cpu_median: +C[C.length >> 1].toFixed(2), cpu_p95: +C[C.length * .95 | 0].toFixed(2), cpu_p99: +C[C.length * .99 | 0].toFixed(2), cpu_pire: +C[C.length - 1].toFixed(2), intervalle_p99: +D[D.length * .99 | 0].toFixed(1), plus_de_33ms: D.filter(x => x > 34).length, gc, machines: S.mob.length, racines: S.roots.filter(r => r.on).length, mode: M.mode };
    }); console.log('quartier', q + 1, 'a', av, 's', JSON.stringify(r)); await p.close();
  } await b.close();
})();
