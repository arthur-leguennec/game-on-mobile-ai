/* Parties entieres jouees par l'interface, avec rechargements au hasard. node test/parties.js [parties] */
const { open, BOT, PLAYER } = require('./lib.js'), N = +process.argv[2] || 2;
(async () => {
  const g = await open({}), { p, ev } = g; let bad = 0; const prep = () => ev(([b, q]) => { (0, eval)(b); (0, eval)(q); draw = () => { }; Snd.init = () => { }; }, [BOT, PLAYER]);
  await prep(); const all = {};
  for (let k = 0; k < N; k++) {
    const o = { refus: [0, .3, .7][k % 3], tours: 2 + k % 3 }, see = {}; let same = 0, lastS = '', t0 = Date.now(), nr = 0;
    for (let s = 0; s < 1500; s++) {
      const r = await ev(o => { try { const r = playStep(o); return { r, o, m: mode, n: R ? R.night : 0, h: R ? R.h : 0, k: R ? JSON.stringify(R).length : 0 }; } catch (e) { return { r: 'ERREUR ' + e.message + e.stack.slice(0, 300), o, m: mode }; } }, o); Object.assign(o, r.o); see[r.r] = (see[r.r] || 0) + 1;
      if (/ERREUR/.test(r.r)) { console.log(r); bad++; break; } if (r.r === 'fini') break; const sig = r.r + r.m + r.n + r.h + r.k; same = sig === lastS ? same + 1 : 0; lastS = sig; if (same > 120) { console.log('BLOQUE', r); bad++; break; }
      if (Math.random() < .03 && r.m !== 'title') { nr++; await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ready')); await prep(); } else await g.wait(r.r === 'voile' || r.r === 'attend' ? 90 : 12);
    }
    all[o.fin] = (all[o.fin] || 0) + 1; console.log(k, 'fin:', o.fin, ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'recharge', nr, JSON.stringify(see));
  }
  console.log(JSON.stringify(all), 'erreurs page', g.err.slice(0, 4)); await g.b.close(); process.exit(bad || g.err.length ? 1 : 0);
})();
