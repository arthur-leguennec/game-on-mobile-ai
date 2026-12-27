'use strict'; // node art/gouache/rendu.js <sortie.png> <scène> [largeur hauteur échelle] : peint une scène dans un canevas
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , out, nom, W = 720, H = 1200, E = 2] = process.argv, D = __dirname, js = fs.readdirSync(D).filter(f => f.endsWith('.js') && f !== 'rendu.js' && f !== 'pinceau.js');
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { console.log(String(e)); process.exitCode = 1; });
  await p.setContent(`<style>@font-face{font-family:Main;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(D, '../../game/manuscrit.woff2')).toString('base64')})}</style><canvas id=c width=${W * E} height=${H * E}></canvas>`); await p.evaluate(() => document.fonts.load('20px Main'));
  await p.addScriptTag({ content: ['pinceau.js', ...js].map(f => fs.readFileSync(path.join(D, f), 'utf8')).join('\n') });
  const u = await p.evaluate(`E=${E};C=document.getElementById('c').getContext('2d');C.scale(E,E);${nom}();C.setTransform(1,0,0,1,0,0);papier(${W},${H});document.getElementById('c').toDataURL('image/png')`); fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64')); await b.close(); })();
