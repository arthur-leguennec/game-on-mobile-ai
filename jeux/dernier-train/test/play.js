/* Partie jouee dans la vraie page, uniquement par des gestes (glisser, toucher), depuis une sauvegarde vide.
   node test/play.js [nuits] [vitesse] ; H=hauteur, OUT=dossier de captures */
const { chromium } = require('playwright'), path = require('path');
const N = +process.argv[2] || 1, V = +process.argv[3] || 1, OUT = process.env.OUT;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 360, height: +process.env.H || 800 }, hasTouch: false });
  const err = []; p.on('pageerror', e => { err.push(e.stack); console.log('ERREUR', e.stack.slice(0, 400)); });
  if (!OUT || process.env.VITE) await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; });   // sans dessin : bien plus rapide
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.evaluate(v => { M.speed = v; if (localStorage.length === 0) return; }, V);
  if (process.env.START) await p.evaluate(s => { new Function('M', s)(M); M.go('titre'); }, process.env.START);
  const tap = (x, y) => p.mouse.click(x, y), log = {}; let shot = 0, last = '', idle = 0; const snap = async n => { if (OUT) await p.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}_${n}.png` }); };
  for (let nuit = 0; nuit < N;) {
    const s = await p.evaluate(() => {
      const R = M.R, S = M.S, k = M.V.s, app = document.getElementById('app').dataset, v = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
      if (M.modal) { const o = [...document.querySelectorAll('#sh button')].filter(b => !b.disabled); return { m: 1, t: document.getElementById('sh').innerText.slice(0, 60).replace(/\n/g, ' | '), fin: !!document.querySelector('#sh [data-k=d]'), b: v(o[Math.random() * Math.min(o.length, document.querySelector('#sh .ok') ? 1 : 9) | 0]) }; }
      if (!R) return { scr: app.m, go: v(document.getElementById('bGo')), dep: v(document.getElementById('bDep')) };
      const o = { ph: R.phase, st: R.stage, p: R.p, coal: R.coal, w: R.w, wh: R.wh, inc: R.inc && R.inc.k, pan: S.pan, F: v(document.getElementById('bF')), W: v(document.getElementById('bW')), D: v(document.getElementById('bD')) };
      if (R.phase === 'carte') { const c = [...document.querySelectorAll('#map .ok')]; const n = c.map(e => e.querySelectorAll('.fs .atl').length); o.map = v(c[n.indexOf(Math.max(...n))].querySelector('.hb')); return o; }
      const seat = i => [M.X.seatX(i % 4) * k, (S.yR[i >> 2] - 26) * k], C = M.C, val = (d, j, ex) => { let x = -(j >> 2) * .3; for (const q of [-1, 1]) { const c = j % 4 + q; if (c < 0 || c > 3 || j + q === ex) continue; const n = R.S[j + q]; if (n) x += C.rel({ d }, n) + C.rel(n, { d }); } return x; };
      const best = (d, ex) => { let bj = -1, bv = -99; for (let j = 0; j < R.S.length; j++) if (!R.S[j] && !(R.inc && R.inc.s === j)) { const x = val(d, j, ex); if (x > bv) { bv = x; bj = j; } } return [bj, bv]; };
      if (R.phase === 'quai') { if (R.Q.length && R.S.filter(Boolean).length < R.S.length * .65) { const [j] = best(R.Q[0].d); o.drag = [[M.X.qx(0) * k, (M.X.qy() - 30) * k], seat(j)]; } return o; }
      if (R.inc && R.inc.k === 'feu') { const f = R.inc.list.find(f => f && f.hp !== 0); if (f) o.tap = seat(f.s); } if (R.inc && R.inc.k === 'neige') o.tap = [200 * k, (S.yG - 40) * k];
      if (R.inc && ['etoiles', 'mites'].includes(R.inc.k)) for (let y = 40; y < M.V.h - 110 && !o.tap; y += 12) for (let x = 10; x < 355; x += 12) if (R.inc.k === 'etoiles' ? M.X.starAt(x, y) : M.X.mothAt(x, y) >= 0) { o.tap = [x * k, y * k]; break; }
      let g = .9; for (let i = 0; i < R.S.length; i++) if (R.S[i]) { const [j, x] = best(R.S[i].d, i), y = val(R.S[i].d, i, -1); if (j >= 0 && x - y > g) { g = x - y; o.drag = [seat(i), seat(j)]; } } return o;
    });
    const key = JSON.stringify([s.m, s.t, s.scr, s.ph, s.st, s.inc]); if (key !== last) { last = key; idle = 0; if (s.t && s.m) await p.waitForTimeout(350); await snap((s.t || s.scr || s.ph + s.st + (s.inc || '')).slice(0, 24).replace(/[^\w]+/g, '-')); } else if (++idle > 250) { console.log('BLOQUE', key); await snap('BLOQUE'); break; }
    if (s.m) { if (s.fin || /Le Dernier Train/.test(s.t)) { console.log('nuit', ++nuit, s.t); } log[s.t.slice(0, 40)] = 1; await tap(...s.b); await p.waitForTimeout(450); continue; }
    if (s.scr) { if (s.scr === 'depot') { await p.waitForTimeout(400); for (let i = 0; i < 8; i++) { const q = await p.evaluate(() => { const b = [...document.querySelectorAll('#depot [data-u]:not(:disabled)')][0]; if (b) { const r = b.getBoundingClientRect(); return [r.x + 30, r.y + 20]; } const t = [...document.querySelectorAll('#dT button')], n = t[(t.findIndex(e => e.classList.contains('s')) + 1) % 3].getBoundingClientRect(); return [n.x + 20, n.y + 20]; }); await tap(...q); await p.waitForTimeout(120); } await p.evaluate(() => goBack()); await p.waitForTimeout(400); } else { await tap(...s.go); await p.waitForTimeout(500); } continue; }
    if (s.ph === 'carte') { await p.waitForTimeout(350); await tap(...s.map); await p.waitForTimeout(300); continue; }
    if (s.ph === 'quai' && s.pan < .97) { await p.waitForTimeout(150); continue; }
    if (s.tap) await tap(...s.tap);
    if (s.ph === 'route' && s.p < 62 && s.coal > 0) await tap(...s.F); if (s.ph === 'route' && s.w > -.2 && !(s.wh > 0)) await tap(...s.W);
    if (s.drag) { await p.mouse.move(...s.drag[0]); await p.mouse.down(); await p.mouse.move(...s.drag[1], { steps: 4 }); await p.waitForTimeout(40); await p.mouse.up(); } else if (s.ph === 'quai') await tap(...s.D);
    await p.waitForTimeout(V > 4 ? 60 : 160);
  }
  console.log(err.length, 'erreur(s)', await p.evaluate(() => ({ nuits: M.save.nights, rentres: M.C.nHome(M.save), duos: Object.keys(M.save.duo).length, inc: Object.keys(M.save.inc).length, up: M.save.up, fin: M.save.end, memo: M.save.memo }))); await b.close();
})();
