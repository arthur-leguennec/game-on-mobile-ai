/* Ouvre le jeu dans Chromium, avec le robot injecté (M.bot). Partagé par shots.js et perf.js. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../game/index.html');
const bot = `window.SIM_=S;(()=>{const module={exports:{}};const require=n=>n.includes('sim')?window.SIM_:{LOOP,DT,CH,ROOMS,BOSSN,POOL,NROOMS,MODS,FOE,FPOOL,WEAP,POWERS,PW,NP,FUS,UPS};` + fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8') + `;window.BOT=module.exports;})()`;
async function launch(gpu = true) { return chromium.launch({ args: ['--enable-precise-memory-info', ...(gpu ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [])] }); }
async function open(b, o = {}) {
  const p = await b.newPage({ viewport: { width: o.w || 360, height: o.h || 800 }, deviceScaleFactor: o.d || 1, hasTouch: true });
  p.on('pageerror', e => console.log('ERREUR', o.name || '', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
  if (o.init) await p.addInitScript(o.init); await p.goto(url); await p.waitForFunction(() => window.M && M.mode === 'title', null, { timeout: 60000 }); await p.addScriptTag({ content: bot }); return p;
}
module.exports = { launch, open };
