/* Joue toute l'histoire dans le navigateur, avec de vrais gestes (appuyer, glisser, lâcher), jusqu'à une fin.
   node test/parcours.js <choix 6 lettres r|t> <geste 0-3> <fin attendue> [aide] ; LARG, HAUT pour l'écran.
   « aide » : le robot ne connaît aucune solution, il ne fait qu'explorer et toucher « Aide ». */
const { chromium } = require('playwright'), path = require('path'), L = require('../game/logic.js'), D = require('../game/story.js'), { sol } = require('./captures.js');
const [choix = 'rrrrrr', geste = '0', attendu = 'allumee', mode] = process.argv.slice(2), W = +(process.env.LARG || 360), H = +(process.env.HAUT || 800), cles = Object.keys(D.MENSONGES);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), pb = [], T0 = Date.now(); let min = 99, minN = '', gestes = 0, aides = 0;
  const err = m => { pb.push(m); console.log('PROBLEME', m); }; p.on('pageerror', e => err('page : ' + e.message)); p.on('console', m => m.type() === 'error' && err('console : ' + m.text()));
  p.setDefaultTimeout(5000); await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; const T = setTimeout, R = requestAnimationFrame; window.setTimeout = (f, ms, ...a) => T(f, (ms || 0) / 3, ...a); window.requestAnimationFrame = f => R(t => f(t * 3)); });
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('pret'));
  const ev = (f, a) => p.evaluate(f, a), M = p.mouse, tap = async (x, y) => { gestes++; await M.move(x, y); await M.down(); await M.up(); };
  const glisse = async (A, B, n = 5) => { gestes++; await M.move(A[0], A[1]); await M.down(); await M.move(A[0] + 3, A[1] - 14); await M.move(B[0], B[1], { steps: n }); await M.up(); };
  const calme = () => p.waitForFunction(() => !CQR.busy && document.getElementById('voile').classList.contains('off'), null, { timeout: 20000 });
  const pose = () => p.waitForTimeout(170);
  /* taille des boutons visibles */
  const boutons = async n => { const r = await ev(() => { let m = [999, '']; for (const e of document.querySelectorAll('#bas button,#tete button,#maison button,.dest div')) { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue; const v = Math.min(r.width, r.height); if (v < m[0]) m = [v, e.textContent || e.id]; if (r.bottom > innerHeight + 1 && !e.closest('.cartes') || r.right > innerWidth + 1 || r.left < -1) m = [0, 'hors écran ' + e.textContent]; } const f = document.querySelector('#bas footer').getBoundingClientRect(), z = document.getElementById('zone'); if (document.body.dataset.e === 'piece' && z.children.length && z.lastElementChild.getBoundingClientRect().height && z.getBoundingClientRect().bottom > f.top + 1) m = [0, 'zone sous les boutons']; return m; }); if (r[0] < min) { min = r[0]; minN = n + ' ' + r[1]; } if (r[0] < 32) err('bouton trop petit ' + n + ' : ' + r.join(' ')); };
  async function indices() { for (let g = 0; g < 40; g++) { const L = await ev(() => CQR.points().map(o => [o.x, o.y])); if (!L.length) return; const n = L.length; for (const q of L) { await tap(q[0], q[1]); if ((await ev(() => CQR.points().length)) < n) break; } await p.waitForTimeout(30); if (g > 36) err(global.OU + ' indice intouchable'); } }
  /* la fiche « but du souvenir » : elle doit s'ouvrir une seule fois, à la première entrée */
  const fiches = {}; const fiche = async id => { await calme(); if (!await ev(() => document.getElementById('feuille').classList.contains('vu'))) { if (!fiches[id]) err('pas de fiche ' + id); return; } if (fiches[id]) err('fiche montrée deux fois ' + id); fiches[id] = 1; if (await p.locator('#fIn dd').count() !== 3) err('fiche incomplète ' + id); await p.locator('#fX').click(); await p.waitForTimeout(60); };
  /* revenir en arrière dans un dialogue : bouton, balayage, et butée au début */
  const retour = async () => { await calme(); const T = () => p.locator('#dT').textContent(), t0 = await T(); await p.waitForTimeout(350); if (!await p.locator('#dArr').isDisabled()) err('retour actif sur la première réplique'); await tap(W / 2, H * .8); await p.waitForTimeout(120); const t1 = await T(); await tap(W / 2, H * .8); await p.waitForTimeout(120); if (t1 === t0) err('la réplique n\'avance pas'); await p.locator('#dArr').click(); await p.waitForTimeout(120); if (await T() !== t1) err('bouton Revenir'); await glisse([W * .3, H * .8], [W * .8, H * .8]); await p.waitForTimeout(120); if (await T() !== t0) err('balayage arrière : ' + await T()); await glisse([W * .3, H * .3], [W * .8, H * .3]); await p.waitForTimeout(120); if (await T() !== t0) err('dépasse le début'); };
  const lire = async () => { await calme(); for (let i = 0; i < 60 && await ev(() => CQR.etat === 'parole'); i++) { await tap(W / 2, H * .8); await p.waitForTimeout(90); if (await ev(() => CQR.busy)) await calme(); } };
  async function resoudre(st, S, n) {
    const A = () => ev(() => JSON.parse(JSON.stringify(CQR.a))), s = sol(st, S); await pose();
    if (['place', 'temoin', 'scinde', 'grenier', 'garde'].includes(st.type)) {
      const veut = st.type === 'garde' ? Object.fromEntries(Object.entries(s).map(([k, v]) => [v, k])) : s;
      const P = Object.keys(veut).filter(k => st.type !== 'grenier' || k !== 'medaille');
      for (let g = 0; g < 45; g++) {
        const a = await A(), ou = x => st.type === 'garde' ? st.places.find(q => a[q] === x) : a[x], reste = P.filter(x => ou(x) !== veut[x]); if (!reste.length) break; if (g > 43) { err(n + ' : pas réussi à placer ' + reste); break; }
        const x = reste[g % reste.length], v = veut[x]; const r = await ev(({ x, v, t }) => { const q = CQR.P.find(o => t === 'temoin' && x === 'temoin' ? o.temoin : o.n === x && !o.fixe), c = CQR.corps(q), s = CQR.st; let B; if (t === 'scinde') B = [innerWidth * (v === 'A' ? .25 : .75), CQR.V.y]; else if (t === 'grenier') { if (v === 'grenier') B = [CQR.V.x, CQR.V.y]; else { const r = document.querySelector('[data-d="' + v + '"]').getBoundingClientRect(); B = [r.left + r.width / 2, r.top + r.height / 2]; } } else { const p = x === 'temoin' ? s.postes[v].p : t === 'garde' ? s.slots[v] : s.slots[v].hors ? null : s.slots[v].p; B = p ? [CQR.X(p), CQR.Y(p) + 2] : [innerWidth / 2, CQR.V.bas + 60]; } return [c, B]; }, { x, v, t: st.type });
        await glisse(r[0], r[1]); await pose();
      }
    } else if (st.type === 'echelle') { for (let g = 0; g < 14; g++) { const a = await A(), k = Object.keys(s).find(k => a[k] !== s[k]); if (!k) break; const c = await ev(k => CQR.corps(CQR.P.find(o => o.n === k)), k); await M.move(c[0], c[1]); await M.down(); const y = c[1] - (s[k] - a[k]) * 17; await M.move(c[0], c[1] + (y < c[1] ? -10 : 10)); await M.move(c[0], y, { steps: 3 }); await M.up(); gestes++; await pose(); } }
    else if (st.type === 'chemin') { const N = await ev(P => P.map(k => { const p = CQR.st.noeuds[k].p; return [CQR.X(p), CQR.Y(p) - 4]; }), s.path); await M.move(N[0][0], N[0][1]); await M.down(); for (const q of N.slice(1)) await M.move(q[0], q[1], { steps: 1 }); await M.up(); gestes++; const a = await A(); if (a.path.join() !== s.path.join()) { for (const q of N) await tap(q[0], q[1]); } }
    else if (st.type === 'boucle') { for (const [i, t] of st.traits.entries()) for (let g = 0; g < 4; g++) { if ((await A())[t.id] === s[t.id]) break; await p.locator('.case.vrai').nth(i).click(); gestes++; } }
    else if (st.type === 'ordre') { for (const m of st.moments.slice().sort((x, y) => s[x.id] - s[y.id])) { if ((await A())[m.id] === s[m.id]) continue; await p.waitForTimeout(200); const r = await ev(([m, v]) => { const f = document.querySelector('.file').getBoundingClientRect(), b = document.querySelector('.file [data-m="' + m + '"]').getBoundingClientRect(); return [[b.left + b.width / 2, b.top + 20], [f.left + f.width * (v + .5) / 7, b.top + 20]]; }, [m.id, s[m.id]]); await glisse(r[0], r[1], 8); } }
    else if (st.type === 'grille') { for (let g = 0; g < 4; g++) { const o = (await A()).o ^ s.o; if (!o) break; const c = await ev(() => [CQR.V.x, CQR.V.y]); await glisse(c, o & 1 ? [c[0] + 70, c[1] - 14] : [c[0], c[1] - 80]); } }
  }
  await tap(W / 2, H - 100); await p.waitForTimeout(100); await retour(); await lire(); await calme();
  for (let tour = 0; tour < 16; tour++) {
    await calme(); await boutons('maison'); const R0 = await ev(() => { const x = ROOMS.find(x => !CQR.S.d[x.id] && x.need.every(n => CQR.S.d[n])); return x && x.id; }); if (!R0) break; const R = D.ROOM[R0];
    await p.locator('#bGo').click(); await p.waitForTimeout(80); await lire(); await p.waitForFunction(() => CQR.etat === 'piece' && !CQR.busy, null, { timeout: 20000 }); await fiche(R.id);
    if (tour === 0) { await p.locator('#ret').click(); await p.waitForTimeout(80); await calme(); await p.locator('#bGo').click(); await p.waitForTimeout(80); await lire(); await p.waitForFunction(() => CQR.etat === 'piece' && !CQR.busy); } // sortir et revenir
    for (let i = 0; i < R.steps.length; i++) {
      const st = R.steps[i], n = R.id + '#' + i; global.OU = n; if (st.type === 'choix') { await p.waitForTimeout(80); await calme(); if (await ev(() => CQR.etat) !== 'parole') err('pas de scène avant le choix ' + n); if (R.id === 'cuisine') { await p.reload(); await p.waitForFunction(() => document.body.classList.contains('pret')); await calme(); await p.locator('#bGo').click(); await p.waitForTimeout(80); await calme(); if (await ev(() => CQR.etat) !== 'parole') err('reprise avant le choix'); } await lire(); } const S = await ev(() => CQR.S); await p.waitForFunction(i => CQR.si === i, i); await p.waitForTimeout(300); await boutons(n);
      if (st.type === 'choix') { await p.locator(choix[cles.indexOf(st.lie)] === 'r' ? '.rendre' : '.taire').click(); continue; }
      if (st.type === 'geste') { await p.locator('.rendre').nth(+geste).click(); continue; }
      if (st.type === 'paire') { if (mode) for (let g = 0; g < 3; g++) { await p.locator('#aide').click(); aides++; } for (const x of st.bon[0]) await p.locator('.cartes button').nth(st.cartes.findIndex(c => c.id === x)).click(); await p.locator('#ok').click(); }
      else {
        await pose(); await indices();
        if (mode && st.type !== 'garde' || mode === 'aide' && st.type === 'garde') { for (let g = 0; g < 120; g++) { if (await ev(() => Logic.complete(CQR.st, CQR.a) && !Logic.failing(CQR.st, CQR.a, CQR.S).length)) break; await p.locator('#aide').click(); aides++; if (g > 118) err('aide sans issue ' + n); } }
        else await resoudre(st, S, n);
        if (await p.locator('#ok').isDisabled()) { err(n + ' : bouton éteint alors que tout est placé ' + JSON.stringify(await ev(() => CQR.a))); break; } await p.locator('#ok').click();
      }
      await p.waitForFunction(() => document.getElementById('ok').textContent === 'Continuer', null, { timeout: 2500 }).catch(async () => err(n + ' refusé ' + await p.locator('#mot').textContent())); await p.waitForTimeout(40); if (st.appris && !await p.locator('.appris').isVisible()) err('rien appris ' + n); await boutons(n + ' fin'); await p.locator('#ok').click();
    }
    await p.waitForTimeout(150); await lire(); await p.waitForFunction(() => CQR.etat === 'maison' && !CQR.busy, null, { timeout: 20000 });
    if (R.id === 'cuisine') { await p.waitForTimeout(100); await p.reload(); await p.waitForFunction(() => document.body.classList.contains('pret')); if (!await ev(() => CQR.S.d.cuisine)) err('sauvegarde perdue'); }
  }
  const f = await ev(() => Object.keys(CQR.S.f)), n = await ev(() => Object.keys(CQR.S.d).length); if (n !== D.ROOMS.length) err('pièces faites ' + n); if (f.join() !== attendu) err('fin ' + f + ' au lieu de ' + attendu);
  // revisiter chaque pièce, ramasser les éclats, puis rejouer la fin
  if (await ev(() => document.getElementById('feuille').classList.contains('vu'))) await p.locator('#fX').click(); else err('pas de page de fin');
  for (const id of D.ROOMS.map(r => r.id)) { await ev(id => CQR.revoirPiece(ROOM[id]), id); await p.waitForTimeout(80); await p.waitForFunction(() => CQR.etat === 'revoir' && !CQR.busy); await pose(); await indices(); await p.locator('#ok').click(); await p.waitForTimeout(80); await p.waitForFunction(() => CQR.etat === 'maison' && !CQR.busy); }
  const e = await ev(() => Object.keys(CQR.S.e).length); if (e !== D.ECLATS.length) err('éclats ' + e);
  console.log(choix, geste, mode || '', W + 'x' + H, ': fin', f.join(), '| pièces', n, '| éclats', e, '| gestes', gestes, aides ? '| aides ' + aides : '', '| plus petit bouton', Math.round(min), 'px (' + minN + ') |', Math.round((Date.now() - T0) / 1000), 's |', pb.length ? pb.length + ' PROBLEMES' : 'BON'); await b.close(); process.exit(pb.length ? 1 : 0);
})().catch(e => { console.log('ARRET', global.OU, process.argv.slice(2).join(' '), e.stack.slice(0, 900)); process.exit(1); });
