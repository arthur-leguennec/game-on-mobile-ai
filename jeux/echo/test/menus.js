/* Captures des menus, du tutoriel, des fins de partie et de la fin, sur plusieurs formats d'écran.  node test/menus.js <dossier> [filtre] */
const { launch, open } = require('./page.js'), O = process.argv[2] + '/', F = process.argv[3] || '';
const rich = 'Object.assign(M.save,{gold:640,up:[3,2,4,1,2,2,1,2,0],ch:2,tut:2,falls:7,loops:412,runs:12,wins:3});M.home()';
const J = {
  accueil: {}, accueil2: { e: rich }, atelier: { e: rich + ';M.sheet("up")' }, lieux: { e: rich + ';M.sheet("ch")' }, reglages: { e: 'M.sheet("opt")' },
  carte: { e: 'M.save.tut=2;M.seed=3;M.start(1,0)', t: 700 }, tuto1: { e: 'M.seed=3;M.start(0,0)', t: 2200 }, tuto2: { e: 'M.seed=3;M.save.tut=1;M.start(0,0);S.G.tut=true;S.G.room=1;S.enter(1,0,0);M.roomCard()', t: 3600 },
  pause: { e: rich + ';M.seed=3;M.start(1,0);S.G.p[1]=2;S.G.p[4]=1;S.G.p[7]=1;goBack()', t: 400 },
  perdu: { e: rich + ';M.seed=3;M.start(1,0);S.G.gold=87;S.G.kills=54;S.G.room=3;M.finish(false)' }, gagne: { e: rich + ';M.seed=3;M.start(2,0);S.G.gold=287;S.G.kills=154;S.G.room=6;M.finish(true)' },
  double: { e: rich + ';M.seed=4;M.start(1,0);S.R.bonus=3;S.G.p[PW.fil]=1;S.G.p[PW.foudre]=1;M.power(false)' },
  fin1: { e: rich + ';M.save.up=[5,5,5,5,5,4,3,5,5];M.replayEnd()', t: 3500, mem: 1 }, fin2: { e: rich + ';M.save.up=[5,5,5,5,5,4,3,5,5];M.replayEnd()', t: 47000, mem: 1 },
};
const SZ = { '': [360, 800], '-petit': [320, 568], '-large': [600, 900], '-paysage': [844, 390] };
(async () => {
  const b = await launch(), l = []; for (const k in J) for (const z in SZ) if (F ? (k + z).match(new RegExp('^(' + F + ')$')) : !z) l.push([k, z]);
  const run = async () => { for (let q; (q = l.shift());) { const [k, z] = q, p = await open(b, { name: k + z, d: 1.5, w: SZ[z][0], h: SZ[z][1] });
    if (J[k].mem) await p.evaluate(() => { const l = []; for (let i = 0; i < 14; i++) { const r = { x: new Float32Array(600), y: new Float32Array(600), w: new Uint8Array(600), ft: new Int16Array(4), fn: 0, len: 600 }; for (let j = 0; j < 600; j++) { r.x[j] = 3.4 * Math.sin(j / 95.5 + i * .9); r.y[j] = -1 + 5 * Math.cos(j / 95.5 * (1 + i % 3) + i * 1.7) * .8; } l.push({ s: S.pack(r), f: i % 2 }); } M.save.mem = l; });
    if (J[k].e) await p.evaluate(J[k].e); await p.waitForTimeout(J[k].t || 700); await p.screenshot({ path: O + k + z + '.png' }); await p.close(); } };
  await Promise.all([run(), run(), run(), run()]); await b.close();
})();
