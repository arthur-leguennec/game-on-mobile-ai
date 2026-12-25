/* Joue des années entières dans la vraie page (gestes au hasard, boutons cliqués) pour traquer erreurs et impasses,
   avec rechargement en cours de route. node test/play.js [parties] */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), n = +process.argv[2] || 4;
  await Promise.all(Array.from({ length: n }, async (_, k) => {
    const p = await b.newPage({ viewport: { width: 360, height: 780 } }), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; });
    const go = async () => { await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.dataset.m === 'home'); }; await go();
    let r; for (let part = 0; part < 3; part++) {          // on recharge la page deux fois : la sauvegarde doit reprendre
      r = await p.evaluate(async ([k, part]) => {
        const w = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s), t0 = Date.now(), seen = []; if (k === 3 && !part) M.free(); else $('#hG').click(); let still = 0, last = '';
        while (Date.now() - t0 < 60000) {
          await w(12); if (part < 2 && Date.now() - t0 > 5000) return 'recharge'; if (document.body.dataset.m === 'home') return 'accueil';
          if ($('#sheet').classList.contains('on')) { const h = $('#sh h2').textContent; if (/Un an plus tard/.test($('#sh').textContent)) return { fin: h, objectifs: M.R.tot.goals, arrets: M.R.tot.stop, animation_s_par_semaine: +(M.dur / M.weeks).toFixed(1) }; if (h.includes('semaines')) return h; const l = [...document.querySelectorAll('.op button:not(.no)')].filter(b => !/Recommencer|Relire/.test(b.textContent)); if (!l.length) return 'IMPASSE ' + h; l[Math.random() * l.length | 0].click(); continue; }
          if (M.busy) { M.fast = 60; if (++still > 900) return 'BLOQUÉ ' + M.R.st; continue; } still = 0;
          const S = M.S; for (let i = 0; i < 3; i++) { const a = [], N = 13; for (let x = 0; x < N; x++) { if (S.isl[x]) for (const y of Sim.NEAR[x]) a.push({ t: S.isl[y] ? 'link' : 'move', a: x, b: y }); else a.push({ t: 'see', p: x }); if (S.isl[x]) a.push({ t: 'care', p: x, d: S.isl[x].i > 5 ? -1 : 1 }); } const ok = a.filter(q => !Sim.can(M.S, q)); if (ok.length) M.act(ok[Math.random() * ok.length | 0]); if (i === 1) { M.pick(S.isl.findIndex(q => q)); $('#un').click(); } }
          $('#go').click();
        } return 'TEMPS ' + M.R.st + M.S.week;
      }, [k, part]); if (r !== 'recharge') break; await go();
    } console.log(k, JSON.stringify(r), err.length ? 'ERREURS ' + [...new Set(err)].slice(0, 4).join(' | ') : 'sans erreur');
  })); await b.close();
})();
