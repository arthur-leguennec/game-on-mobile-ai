/* Même graine + mêmes gestes = même partie, et chaque écho repasse exactement là où tu étais. */
const B = require('./bot.js'), { S, D } = B, { G, R, H, body } = S;
function run(seed, ch, rec) {
  S.start({ seed, ch, up: [2, 2, 2, 2, 2, 3, 2, 2, 2] }); B.reset(seed); let h = 0, bad = 0, n = 0, past = [], now = [];
  for (let t = 0; t < 60 * 240 && !G.over && !G.win; t++) {
    if (R.phase === 3) { B.choose(); }
    const p0 = R.phase, tk = R.tick, lp = R.loops; if (rec.play) { const q = rec.l[t]; S.input.x = q[0]; S.input.y = q[1]; } else { B.tick(); rec.l.push([S.input.x, S.input.y]); }
    S.step(); S.ev.n = 0; h = (h * 31 + Math.fround(H.x * 7 + H.y * 13 + H.hp + G.gold + S.foe.reduce((a, e) => a + (e.on ? e.x + e.y * 3 + e.hp : 0), 0)) * 1000) % 4294967291;
    if (p0 && R.tick === tk + 1) { now[tk] = [H.x, H.y]; const e = body[1]; if (e.on && !e.broken && !e.gift && past[tk] && R.mod !== 2 && lp) { n++; if (Math.abs(e.x - Math.fround(past[tk][0])) + Math.abs(e.y - Math.fround(past[tk][1])) > 1e-6) bad++; } }
    else if (R.loops > lp) { past = now; now = []; } else if (R.t < 2) { past = []; now = []; }
  }
  return { h, bad, n, room: G.room };
}
let ok = true; for (let c = 0; c < 5; c++) { const rec = { l: [], play: false }, a = run(40 + c, c, rec); rec.play = true; const b = run(40 + c, c, rec); if (a.h !== b.h || a.bad || b.bad) ok = false; console.log(D.CH[c].n, 'identiques', a.h === b.h, 'positions d’écho vérifiées', a.n, 'écarts', a.bad); }
console.log(ok ? 'OK' : 'ÉCHEC'); process.exit(ok ? 0 : 1);
