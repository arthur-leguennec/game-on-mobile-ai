const { chromium } = require('playwright'), path = require('path');
/* ouvre le jeu ; expose les fonctions internes par eval dans la page */
exports.open = async (o = {}) => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: o.w || 360, height: o.h || 800 }, deviceScaleFactor: o.d || 1, hasTouch: true, isMobile: true }), p = await c.newPage(), err = [];
  p.on('pageerror', e => err.push(e.message + '\n' + (e.stack || '').split('\n').slice(1, 3).join('\n'))); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); });
  if (o.init) await p.addInitScript(o.init); if (o.save) await p.addInitScript(s => { if (!localStorage.getItem('horloger1')) localStorage.setItem('horloger1', s); }, JSON.stringify(o.save));
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 30000 }).catch(e => err.push('pas pret : ' + e.message));
  return { b, p, err, wait: t => p.waitForTimeout(t), ev: (f, a) => p.evaluate(f, a), shot: n => p.screenshot({ path: n }) };
};
/* robot de construction injecte dans la page : glouton */
exports.BOT = `window.autoBuild=(n=12)=>{for(let k=0;k<n;k++){advise();if(!hint||hint.i<0)break;const i=hint.i,u=stacks[sel].u[0];place(i,u);sel=-1;changed(true);}hint=null;tell();}`;
