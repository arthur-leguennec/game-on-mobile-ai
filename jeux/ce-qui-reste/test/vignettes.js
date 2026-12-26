/* Les sept moments d'octobre en petites photos. node test/vignettes.js -> game/img/vignettes.js */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), D = require('../game/story.js');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 1 }); await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('pret'));
  await p.evaluate(() => { const S = CQR.VIDE(); S.pro = 1; S.vuL = { vue: 1, odeur: 1, voix: 1, lettre: 1 }; for (const x of ROOMS) if (x.id !== 'octobre') S.d[x.id] = 1; S.c.octobre0 = ['o1', 'o2', 'o3', 'o4', 'o5']; CQR.S = S; CQR.ouvrir('octobre'); });
  await p.waitForFunction(() => CQR.room && CQR.room.id === 'octobre' && !CQR.busy); await p.addStyleTag({ content: '#marques,#tete{display:none}canvas{filter:brightness(1.5)}' }); await p.waitForTimeout(1800); const o = {};
  for (const m of D.ROOM.octobre.steps[0].moments) { await p.evaluate(id => CQR.voirMoment(id), m.id); await p.waitForTimeout(400); const png = await p.screenshot({ clip: { x: 84, y: 205, width: 164, height: 250 }, type: 'jpeg', quality: 78 }); o[m.id] = 'data:image/jpeg;base64,' + png.toString('base64'); }
  fs.writeFileSync(path.resolve(__dirname, '../game/img/vignettes.js'), 'var VIGNETTES = ' + JSON.stringify(o) + ';\n'); await b.close(); console.log('ok');
})();
