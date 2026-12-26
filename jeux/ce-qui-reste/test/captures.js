/* Captures de chaque pièce, départ et solution. node test/captures.js <dossier> [pièce#étape ...] */
const { chromium } = require('playwright'), path = require('path'), L = require('../game/logic.js'), D = require('../game/story.js');
const out = process.argv[2] || '/tmp/cap', want = process.argv.slice(3), W = +(process.env.LARG || 360), H = +(process.env.HAUT || 800);
const sol = (st, S) => { if (st.type === 'grenier') { const o = {}; st.clues.forEach(c => { o[c.piece] = [...st.dest, 'grenier'].find(d => c.test({ [c.piece]: d })); }); return o; } const s = L.solve(st, S, 1).out[0]; return st.type === 'chemin' ? { path: s } : s; };
module.exports = { sol };
if (require.main === module) (async () => {
  require('fs').mkdirSync(out, { recursive: true }); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1.5) });
  p.on('pageerror', e => console.log('ERREUR PAGE', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('pret')); await p.waitForTimeout(500);
  const snap = async n => { await p.screenshot({ path: `${out}/${n}.png` }); };
  if (!want.length || want.includes('maison')) await snap('maison');
  if (want.includes('parole')) { await p.click('#bGo'); await p.waitForTimeout(1800); await snap('parole0'); for (let i = 0; i < 2; i++) { await p.mouse.click(180, 700); await p.waitForTimeout(700); } await snap('parole1'); await p.evaluate(() => CQR.dire([['K', "J'ai fini les cartons. Il ne reste que son fauteuil."]], 1)); await p.waitForTimeout(1500); await snap('parole2'); }
  const S = { l: {}, d: {}, h: 'S' }; Object.keys(D.MENSONGES).forEach(k => S.l[k] = 'r');
  for (const R of D.ROOMS) for (let i = 0; i < R.steps.length; i++) {
    const st = R.steps[i], n = R.id + '#' + i; if (want.length && !want.includes(n)) continue;
    await p.evaluate(({ id, i, l, sols }) => { const S = CQR.VIDE(); S.pro = 1; S.h = 'S'; S.l = l; for (const x of ROOMS) { if (x.id === id) break; S.d[x.id] = 1; } S.vuL = { vue: 1, odeur: 1, voix: 1, lettre: 1 }; S.s[id] = i; Object.assign(S.p, sols); CQR.S = S; CQR.ouvrir(id); }, { id: R.id, i, l: S.l, sols: Object.fromEntries(R.steps.slice(0, i).map((s, j) => [R.id + j, ['paire', 'choix', 'geste'].includes(s.type) ? null : sol(s, S)]).filter(x => x[1])) });
    await p.waitForFunction(id => CQR.st && CQR.room && CQR.room.id === id && !CQR.busy, R.id, { timeout: 20000 }); await p.waitForTimeout(1300); await snap(n.replace('#', '_') + 'a');
    if (['paire', 'choix', 'geste'].includes(st.type)) continue;
    await p.evaluate(({ s, st }) => { const C = CQR.st.clues, c = typeof C === 'function' ? C(CQR.S) : C; CQR.S.c[CQR.room.id + CQR.si] = c.map(x => x.id); if (CQR.st.fiches) Object.keys(CQR.st.fiches).forEach(k => CQR.S.c[CQR.room.id + CQR.si].push('f_' + k)); CQR.S.p[CQR.room.id + CQR.si] = s; CQR.etape(CQR.si); }, { s: sol(st, S) });
    await p.waitForTimeout(1200); await snap(n.replace('#', '_') + 'b');
  }
  await b.close();
})();
