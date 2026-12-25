/* Coût processeur par image avec un processeur bridé x6, appels de dessin réels exclus (pas de GPU ici). node test/perf.js */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), botSrc = fs.readFileSync(__dirname + '/bot.js', 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--enable-precise-memory-info'] });
  const one = async (nom, secs, setup) => {
    const p = await b.newPage({ viewport: { width: 360, height: 800 } }); await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; window.calls = 0; g.drawArrays = g.drawElements = () => { calls++; }; });
    p.on('pageerror', e => console.log('ERREUR', e.message)); await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.evaluate(s => { const e = document.createElement('script'); e.textContent = s; document.head.append(e); }, botSrc);
    const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.evaluate(setup); await p.waitForTimeout(2500);
    const r = await p.evaluate(async secs => { M.prof = true; calls = 0; const d = [], h0 = performance.memory.usedJSHeapSize; let l = 0, gc = 0, pm = h0; await new Promise(ok => { const t0 = performance.now(); (function f(t) { if (l) d.push(t - l); l = t; const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; pm = m; t - t0 < secs * 1000 ? requestAnimationFrame(f) : ok(); })(t0); }); d.sort((a, b) => a - b); return { images: d.length, cpu_moyen_ms: +(M.perf.cpu / M.perf.n).toFixed(2), cpu_pire_ms: +M.perf.worst.toFixed(1), median: +d[d.length >> 1].toFixed(1), p99: +d[d.length * .99 | 0].toFixed(1), pire: +d[d.length - 1].toFixed(1), au_dela_34ms: d.filter(x => x > 34).length, dessins_par_image: Math.round(calls / d.length), ramassages: gc }; }, secs); console.log(nom, JSON.stringify(r)); await p.close();
  };
  const full = "{const c={};for(let s=0;s<16;s++){const q=[];for(let i=0;i<20;i++)q.push(1+.5*Math.sin(i/6));c[s]={q,L:4.5,c:s%8,t:2,k:1}}Object.assign(M.save,{col:c,night:6,tut:9,up:[2,2,2,2],own:[0,1,2]})}";
  await one('nuit (16 créatures à l’écran)', 20, `(async()=>{${full};M.pend.i=6;await M.begin();M.bot=Bot(M.S,{spec:SPECIES,greed:3})})()`);
  await one('accueil', 8, `(async()=>{${full};await M.home()})()`); await b.close();
})();
