/* Captures de chaque salle, gardien, surprise et écran.  node test/shots.js <dossier> [filtre] */
const { launch, open } = require('./page.js'), S0 = process.argv[2] + '/', F = process.argv[3] || '';
/* avance la partie sans dessiner, puis laisse le jeu tourner un instant pour les effets */
const sc = (o) => { M.save.tut = 2; M.save.hint = { faille: 1, porte: 1, arme0: 1, arme1: 1, arme2: 1, arme3: 1, jum: 1 }; M.save.up = o.up || [2, 2, 2, 2, 2, 2, 1, 2, 2]; M.seed = o.seed || 5; M.start(o.ch || 0, 0); if (o.mem) { M.save.mem = Array.from({ length: 12 }, (_, i) => ({ s: '', f: 1 })); }
  for (const k in o.p || {}) S.G.p[PW[k]] = o.p[k]; S.G.room = o.room || 1; S.derive(); BOT.reset(9);
  if (o.mem) { const l = []; for (let i = 0; i < 12; i++) { const r = { x: new Float32Array(600), y: new Float32Array(600), w: new Uint8Array(600), ft: new Int16Array(4), fn: 0, len: 600 }; for (let k = 0; k < 600; k++) { r.x[k] = 3.6 * Math.sin(k / 95 + i * .9) * (i % 2 ? 1 : .7); r.y[k] = -4.5 + 3 * Math.cos(k / 80 + i * 1.7) + i * .25; } l.push(r); } S.mem = l; }
  S.enter(o.t, o.mod || 0, 0); M.roomCard(); M.hud.key = -1; if (o.w) S.G.w = o.w; if (o.last) { for (let i = 0; i < 60; i++) { M.step(); } }
  for (let i = 0; i < (o.n || 1500); i++) { BOT.tick({}); S.H.hp = Math.max(S.H.hp, S.H.max * .55); M.step(); if (o.u && new Function('S', 'return ' + o.u)(S)) break; if (S.R.phase > 1 && !o.keep) break; } M.bot = () => { BOT.tick({}); S.H.hp = Math.max(S.H.hp, S.H.max * .55); }; document.getElementById('card').classList.remove('go'); };
const J = {
  assaut: { t: 0, n: 1700, ch: 0, u: 'S.R.loops>1&&S.foe.filter(e=>e.on).length>5' }, plaques: { t: 1, ch: 1, n: 1400, u: 'S.R.loops>0&&S.plate.filter(p=>p.on&&p.down).length>1' }, leurre: { t: 2, ch: 3, n: 1300 }, veille: { t: 3, ch: 0, n: 1300 }, chaine: { t: 4, ch: 1, n: 3000, u: 'S.R.link&&S.R.prog>.3' }, tirs: { t: 5, ch: 4, n: 1200 }, orage: { t: 6, ch: 2, n: 1100, u: 'S.R.loops>0&&S.beam.some(b=>b.on&&!b.tele)' }, regrets: { t: 7, ch: 2, n: 1500, u: 'S.foe.filter(e=>e.on&&e.t===10&&e.sp<=0).length>1' }, voleur: { t: 8, ch: 0, n: 750 },
  g1: { t: 9, ch: 0, n: 1000 }, g2: { t: 9, ch: 1, n: 900 }, g3: { t: 9, ch: 2, n: 1300, u: 'S.R.boss.open>300' }, g4: { t: 9, ch: 3, n: 1400, u: 'S.R.boss.open>100' }, g5: { t: 9, ch: 4, n: 1500, mem: 1, u: 'S.foe.filter(e=>e.on&&e.t===10).length>1' },
  fin: { t: 9, ch: 4, n: 9000, mem: 1, up: [5, 5, 5, 5, 5, 4, 3, 5, 5], u: 'S.R.fin===2&&S.R.finT>520' }, nuit: { t: 0, ch: 1, mod: 1, n: 1500 }, reflets: { t: 0, ch: 3, mod: 4, n: 1500 }, colosse: { t: 0, ch: 0, mod: 6, n: 700 },
  combo: { t: 0, ch: 4, n: 2400, up: [5, 5, 5, 5, 5, 4, 3, 5, 5], p: { fil: 3, foudre: 2, orbe: 3, rico: 2, train: 2, feu: 2, givre: 2, garde: 2, multi: 2 }, u: 'S.R.loops>2&&S.foe.filter(e=>e.on).length>9' }, portes: { t: 0, ch: 1, n: 9000, u: 'S.R.phase===3', keep: 1, wait: 700 },
};
(async () => {
  const b = await launch(), jobs = Object.keys(J).filter(k => k.startsWith(F) || F.split(',').includes(k));
  const run = async () => { for (let k; (k = jobs.shift());) { const p = await open(b, { name: k, d: 1.5 }); await p.evaluate(sc, J[k]); await p.waitForTimeout(J[k].wait || 260); await p.screenshot({ path: S0 + k + '.png' }); if (k === 'portes') { await p.click('#pL button'); await p.waitForTimeout(900); await p.screenshot({ path: S0 + 'portes2.png' }); } await p.close(); } };
  await Promise.all([run(), run(), run()]); await b.close();
})();
