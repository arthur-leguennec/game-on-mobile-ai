/* Joue l'histoire entiere dans la vraie page, en trois tranches paralleles, sur trois tailles d'ecran, avec rechargement de la page en cours de route.
   node test/partie.js */
const { ouvre } = require('./page.js'), { pas, va } = require('./captures.js');
const T = [[0, 4, { width: 360, height: 640 }, { vide: 1 }], [4, 8, { width: 360, height: 800 }, { perso: 1 }], [8, 12, { width: 412, height: 915 }, {}], [12, 17, { width: 360, height: 640 }, { perso: 1 }]];
const etat = p => p.evaluate(() => { const E = Jeu.E; return { i: E.i, n: E.ans.length, fini: !!E.fini, s: JSON.stringify([E.A, E.B, E.faits]) }; });
(async () => { let ko = 0; await Promise.all(T.map(async ([a, b, vp, x]) => {
  const { p, err, fin } = await ouvre({ w: vp.width, h: vp.height, dpr: 1 }), hors = new Set(), vus = new Set(); await va(p, a, { A: 55, B: 55, ...x }); await p.waitForTimeout(1200); let n = 0, rel = 0, fige = 0, dern = '', t0 = Date.now(), e;
  while (Date.now() - t0 < 100000) { e = await etat(p); if (e.i >= b || e.fini) break; const k = e.i + '/' + e.n; vus.add(k + e.s); if (k === dern) fige++; else fige = 0, dern = k; if (fige > 150) { err.push('fige en ' + k); break; }
    if (n && n % 90 === 0 && e.n > 0) { await p.reload(); await p.waitForFunction(() => document.getElementById('app').dataset.pret); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('go').click()); await p.waitForTimeout(900); const f = await etat(p); rel++; /* on reprend a la derniere reponse : l'etat doit etre l'un de ceux deja traverses a cet endroit */ if (!vus.has(f.i + '/' + f.n + f.s)) err.push(`reprise differente : ${JSON.stringify(e)} puis ${JSON.stringify(f)}`); }
    // rien ne doit sortir de l'ecran ni deborder du panneau
    (await p.evaluate(() => { const r = [], H = innerHeight, W = innerWidth; document.querySelectorAll('#bas button,#bas p,#bas .cons,#bulle .l').forEach(z => { if (z.closest('#pal,#mq') || !z.offsetParent || z.closest('#bulle') && z.getAnimations().some(a => a.playState === 'running')) return; const q = z.getBoundingClientRect(); if (q.bottom > H + 1 || q.right > W + 1 || q.left < -1 || q.top < 0) r.push(Jeu.E.i + ' : ' + (z.textContent || z.className).slice(0, 40)); }); return r; })).forEach(z => hors.add(z));
    await p.evaluate(pas); n++; await p.waitForTimeout(110); }
  e = await etat(p); const ok = !err.length && !hors.size && (e.i >= b || e.fini); if (!ok) ko = 1; console.log(`${vp.width}x${vp.height} scenes ${a} a ${b} : arrive en ${e.i}${e.fini ? ' (fin)' : ''}, ${n} gestes, ${rel} reprises, ${(Date.now() - t0) / 1000 | 0} s`, ok ? 'PASS' : 'FAIL', err.length ? err : '', [...hors]); await fin(); }));
  process.exit(ko); })();
