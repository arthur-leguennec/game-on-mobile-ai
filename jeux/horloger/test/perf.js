/* Cout processeur par image, bride x6. Les appels de dessin sont neutralises : ici pas de vrai GPU, on mesure le script. */
const { open, BOT } = require('./lib.js'), scene = process.argv[2] || 'build';
(async () => {
  const g = await open({ args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'], init: 'WebGLRenderingContext.prototype.drawElements=function(){}' }), { p, ev, wait } = g; await ev(b => (0, eval)(b), BOT);
  await ev(sc => { S.tut = 1; Snd.init(); S.R = R = RULES.newRun(7, 'apprenti', {}); for (const k of ['courroie', 'verre', 'lentille', 'miroir', 'pignon', 'escargot', 'timbre', 'coeur', 'boussole', 'bulbe', 'emeraude', 'rubis', 'echappement']) if (ID[k] !== undefined) RULES.add(R, ID[k]); R.granted = 20; R.life = 6; R.night = 9; R.res.barnabe1 = R.res.jeanne1 = 3; R.mods[10] = 'orage'; R.plan[10] = ['bal', 'fanfare1', 'hector1']; $('app').dataset.s = ''; if (sc !== 'titre') { nightIntro(); introT = 0; introEnd(); } }, scene);
  if (scene === 'build' || scene === 'run') await ev(() => { openBuild('fanfare1'); turns = 6; changed(true); autoBuild(18); });
  if (scene === 'fin') await ev(() => ending('deux')); await wait(1500);
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await wait(700);
  const et = () => { const t = performance.now(); let x = 0; for (let i = 0; i < 3e7; i++) x += i % 7; return performance.now() - t; }, lent = await ev(et); await c.send('Emulation.setCPUThrottlingRate', { rate: 1 }); const vif = await ev(et); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await wait(300);
  await ev(sc => { if (sc === 'run') launch(); if (sc === 'build') { sel = 1; D.on = true; D.k = 'drag'; D.u = R.inv[0].u; D.g = 0; D.from = -1; D.x = 180; D.y = 500; } M.prof = true; M.perf.n = M.perf.cpu = M.perf.worst = 0; window.IV = []; let l = performance.now(); (function f(t) { IV.push(t - l); l = t; requestAnimationFrame(f); })(l); window.H0 = performance.memory.usedJSHeapSize; }, scene);
  await wait(scene === 'run' ? 9000 : 5000);
  const r = await ev(() => { const v = IV.slice(2).sort((a, b) => a - b); return { images: M.perf.n, script_moyen_ms: +(M.perf.cpu / M.perf.n).toFixed(2), script_pire_ms: +M.perf.worst.toFixed(1), intervalle_median: +v[v.length >> 1].toFixed(1), p99: +v[v.length * .99 | 0].toFixed(1), pire: +v[v.length - 1].toFixed(1), tas_ko: Math.round((performance.memory.usedJSHeapSize - H0) / 1024) }; });
  console.log(scene.padEnd(6), JSON.stringify(r), 'bride mesuree x' + (lent / vif).toFixed(1), g.err.slice(0, 2)); await g.b.close();
})();
