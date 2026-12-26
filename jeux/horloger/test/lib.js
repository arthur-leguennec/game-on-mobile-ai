const { chromium } = require('playwright'), path = require('path');
/* ouvre le jeu ; expose les fonctions internes par eval dans la page */
exports.open = async (o = {}) => {
  const b = await chromium.launch({ args: o.args || [] }), c = await b.newContext({ viewport: { width: o.w || 360, height: o.h || 800 }, deviceScaleFactor: o.d || 1, hasTouch: true, isMobile: true }), p = await c.newPage(), err = [];
  p.on('pageerror', e => err.push(e.message + '\n' + (e.stack || '').split('\n').slice(1, 3).join('\n'))); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); });
  if (o.init) await p.addInitScript(o.init); if (o.save) await p.addInitScript(s => { if (!localStorage.getItem('horloger1')) localStorage.setItem('horloger1', s); }, JSON.stringify(o.save));
  await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 30000 }).catch(e => err.push('pas pret : ' + e.message));
  return { b, p, err, wait: t => p.waitForTimeout(t), ev: (f, a) => p.evaluate(f, a), shot: n => p.screenshot({ path: n }) };
};
/* robot de construction injecte dans la page : glouton */
exports.BOT = `window.autoBuild=(n=12)=>{for(let k=0;k<n;k++){advise();if(!hint||hint.i<0)break;const i=hint.i,u=stacks[sel].u[0];place(i,u);sel=-1;changed(true);}hint=null;tell();}`;
/* robot complet : joue une partie entiere par l'interface, sans dessiner ; o : { refus, seed } */
exports.PLAYER = `window.playStep=(o)=>{const q=s=>[...document.querySelectorAll(s)],rnd=Math.random;
  if($('app').dataset.s){const li=q('#sB li.lk:not(.no)');if(li.length){li[li.length-1].click();return 'kit'}closeS();return 'ferme'}
  if($('veil').classList.contains('on'))return 'voile';
  if(mode==='title'){if(o.fini)return 'fini';$('tGo').click();return 'titre'}
  if(mode==='intro'){introT=0;introEnd();return 'intro'}
  if(mode==='hub'){const l=q('#hL li');if(l.length)l[rnd()*l.length|0].click();else $('hE').click();return 'hub'}
  if(mode==='talk'){const b=q('#kA button');if(!b.length)return 'attend';const last=b[b.length-1];if(/Construire/.test(last.textContent)&&(R.h<4||rnd()<o.refus))b[0].click();else if($('kA').className==='col')b[rnd()*b.length|0].click();else last.click();return 'parle'}
  if(mode==='build'){o.n=(o.n||0)+1;if(way!=='rendre'){turns=Math.min(C.max,Math.max(1,Math.min(o.tours||3,R.h-2)));changed()}autoBuild(14);if($('cG').disabled){const id=C.id,w=way;if(w){\$('cB').click();return 'recul'}$('cB').click();$('kA').firstElementChild.click();return 'renonce'}launch();let k=0;while(mode==='run'&&run.st!=='end'&&k++<4000)tickRun(.03);if(k>=4000)throw Error('machine sans fin');return 'tourne'}
  if(mode==='gift'){const l=q('#gL li');(rnd()<.1?$('gS'):l[rnd()*l.length|0]).click();return 'cadeau'}
  if(mode==='dawn'){const l=q('#dL li');l[rnd()*l.length|0].click();return 'matin'}
  if(mode==='polish'){const l=q('#pL li');l[0]&&l[0].click();l[l.length-1]&&l[l.length-1].click();$('pG').click();return 'polit'}
  if(mode==='end'){o.fini=1;o.fin=R.over;$('eG').click();return 'fin'}return mode};`;
