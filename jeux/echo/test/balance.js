/* Équilibrage : fait jouer le robot de nombreuses parties, sans affichage.
   node test/balance.js [parties] [retard en pas, 15 = 250 ms]   -> par chapitre et niveau d'atelier : réussite, durée, salles, or, dégâts par type de salle */
const B = require('./bot.js'), { S, D } = B, { G, R, H } = S, N = +process.argv[2] || 20, lag = +(process.argv[3] || 15);
const UPSET = [[0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1, 1, 1, 0], [2, 2, 2, 2, 2, 2, 1, 2, 2], [3, 3, 3, 3, 3, 3, 2, 3, 3], [5, 5, 5, 5, 5, 5, 3, 5, 5]];
const memo = [];
function play(ch, up, seed, opt = {}) {
  S.start({ seed, ch, up, mem: memo, tut: opt.tut, endless: opt.endless }); B.reset(seed); S.ev.n = 0; const log = []; let t = 0, hp = H.hp, rt = 0;
  const flush = () => { log.push({ k: R.type, mod: R.mod, t: rt / 60, d: hp - H.hp, bk: R.bk, fail: R.fail }); };
  while (t < 60 * 60 * 25 && !G.over) {
    if (R.phase === 3) { flush(); B.choose(); rt = 0; }
    if (G.win && R.phase === 2) { flush(); break; }
    const p = R.phase; B.tick({ lag }); if (p === 0) hp = H.hp; S.step(); S.ev.n = 0; t++; rt++; if (rt === 60 * 240 && R.phase === 1) { log.stuck = [R.type, R.mod, R.bk]; break; }
    if (!isFinite(H.x + H.hp)) throw Error('NaN');
  }
  if (G.over) flush(); if (memo.length < 12) memo.push(S.unpack(S.pack(S.cur.r)));
  return { win: G.win, t: t / 60, room: G.room, gold: G.gold, log, stuck: log.stuck, hits: G.hits, depth: G.depth };
}
module.exports = { play, S, D, B, UPSET };
const abs = Math.abs;
function chapter(ch) {
  const T = {}; let line = D.CH[ch].n.padEnd(17); const bad = [];
  for (let u = 0; u < 5; u++) { let w = 0, r = 0, g = 0, t = 0; for (let i = 0; i < N; i++) { const o = play(ch, UPSET[u], 1000 * ch + 77 * i + u + 5); w += o.win; r += o.room; g += o.gold; t += o.t; if (o.stuck) bad.push(`BLOQUÉ chapitre ${ch + 1} atelier ${u} ${o.stuck}`); if (abs(u - ch) < 2) for (const l of o.log) { const k = l.k === 9 ? 'gardien ' + (l.bk + 1) : D.ROOMS[l.k].n; const q = T[k] = T[k] || { n: 0, t: 0, d: 0, f: 0 }; q.n++; q.t += l.t; q.d += l.d; q.f += l.fail; } } line += ` | ${(w / N * 100).toFixed(0).padStart(3)}% ${(r / N).toFixed(1)}s ${(g / N).toFixed(0).padStart(3)}or ${(t / N / 60).toFixed(1)}mn`; }
  return { line, T, bad };
}
if (require.main === module) {                         // un processus par chapitre
  if (process.argv[4]) { console.log(JSON.stringify(chapter(+process.argv[4] - 1))); process.exit(); }
  const { execFile } = require('child_process'), T = {}; console.log('colonnes : atelier vide, niveau 1, 2, 3, complet');
  Promise.all([0, 1, 2, 3, 4].map(c => new Promise((ok, no) => execFile(process.execPath, [__filename, N, lag, c + 1], (e, o) => e ? no(e) : ok(JSON.parse(o)))))).then(l => {
    for (const r of l) { r.bad.forEach(b => console.log(b)); console.log(r.line); for (const k in r.T) { const q = T[k] = T[k] || { n: 0, t: 0, d: 0, f: 0 }; for (const j in q) q[j] += r.T[k][j]; } }
    for (const k in T) console.log(k.padEnd(14), 'n', T[k].n, 'durée', (T[k].t / T[k].n).toFixed(0) + 's', 'dégâts', (T[k].d / T[k].n).toFixed(0), 'échecs', T[k].f);
  });
}
