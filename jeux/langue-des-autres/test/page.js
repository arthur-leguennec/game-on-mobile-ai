/* Ouvre le jeu dans Chromium (serveur local minuscule). */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'), R = path.resolve(__dirname, '../game');
const TY = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
exports.ouvre = async ({ w = 360, h = 800, dpr = 1.5, args = [], init } = {}) => {
  const s = http.createServer((q, r) => { const f = path.join(R, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TY[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...args] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true }), err = []; p.setDefaultTimeout(5000);
  p.on('pageerror', e => { if (err.includes(e.message)) return; err.push(e.message); console.log('ERREUR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { err.push(m.text()); console.log('CONSOLE', m.text()); } }); if (init) await p.addInitScript(init);
  await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction(() => document.getElementById('app').dataset.pret); await p.waitForTimeout(900); return { p, err, fin: async () => { await b.close(); s.close(); } };
};
