/* Robot aux réflexes humains : il voit et décide 10 fois par seconde, et ses gestes arrivent 250 ms plus tard, avec un peu d'imprécision. */
const S = require('../game/sim.js'), D = require('../game/data.js');
const { hypot, cos, sin, PI, min, max, abs, atan2 } = Math, TAU = PI * 2;
const { G, R, H, body, foe, orb, haz, beam, pick, plate, door, input, HX, HY } = S;
let last = null, mine = null, q = [], seed = 1, wander = 0, plan = 0, lastLoops = -1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function reset(s) { q = []; seed = s * 7919 % 2147483646 + 1; lastLoops = -1; }
function danger(x, y, t) {
  let d = 0;
  for (const b of orb) if (b.on) { const bx = b.x + b.vx * t, by = b.y + b.vy * t, k = hypot(bx - x, by - y); if (k < 1) d += (1 - k) * 9; }
  for (const h of haz) if (h.on && h.tele < 60 && !(h.k === 1 && G.p[D.PW.cica])) { const k = hypot(h.x - x, h.y - y); if (k < h.r + .5) d += 5 * (1.4 - k / (h.r + .5)); }
  for (const b of beam) if (b.on) { const a = b.a + b.va * (t * 60), X = b.x + b.vx * t, Y = b.y + b.vy * t, k = S.segD(x, y, X, Y, X + cos(a) * b.len, Y + sin(a) * b.len); if (k < 1.15) d += (1.15 - k) * (b.tele > 45 ? 3 : 9); }
  for (const e of foe) if (e.on && e.sp < 20 && !e.down) {
    let ex = e.x + e.vx * t * .8, ey = e.y + e.vy * t * .8, k = hypot(ex - x, ey - y) - e.r;
    const m = e.t === 8 ? 2.4 : e.t >= 11 ? 1.5 : 1.05; if (k < m) d += (m - k) * 5;
    if ((e.t === 3 || e.t === 12) && e.st === 1) { const s = S.segD(x, y, e.x, e.y, e.x + cos(e.dir) * 6, e.y + sin(e.dir) * 6); if (s < 1) d += (1 - s) * 7; }
    if (e.t === 14 && e.st === 1) { const s = hypot(e.x + cos(e.dir) * 1.1 - x, e.y + sin(e.dir) * 1.1 - y); if (s < 2) d += (2 - s) * 8; }
  }
  return d;
}
const goal = { x: 0, y: 0, w: 1 };
function objective() {
  const g = goal; g.w = .5; g.x = wander; g.y = -1;
  const foes = foe.filter(e => e.on && e.sp <= 0 && !e.down && e.t !== 8);
  const nf = foes.sort((a, b) => hypot(a.x - H.x, a.y - H.y) - hypot(b.x - H.x, b.y - H.y))[0];
  const rng = D.WEAP[G.w].rng, stand = G.w === 3 ? 1.9 : min(4.6, rng * .72);
  if (nf) { const a = atan2(H.y - nf.y, H.x - nf.x) + .35, s = stand + nf.r; g.x = nf.x + cos(a) * s; g.y = nf.y + sin(a) * s; if (abs(g.x) > HX - .5 || abs(g.y) > HY - .8) { g.x *= .5; g.y *= .6; } if (!S.sees(H.x, H.y, nf.x, nf.y) || S.inObs(g.x, g.y, .4) || !S.sees(g.x, g.y, nf.x, nf.y)) { g.x = nf.x; g.y = nf.y; } }
  if (R.phase === 4) { const ds = door.filter(d => d.on), d = ds[ds.length > 1 && ds[1].bonus > ds[0].bonus ? 1 : 0]; g.x = d.x; g.y = d.y; g.w = 2; return; }
  const h = pick.find(p => p.on && (p.t === 2 && H.hp < H.max * .8 || p.t === 0 && hypot(p.x - H.x, p.y - H.y) < 3 || p.t === 4 && hypot(p.x - H.x, p.y - H.y) < 2.5));
  const pl = plate.filter(p => p.on);
  if (pl.length) {
    // comme un joueur : on choisit une plaque par boucle, celle que les échos tiennent le moins, et on y reste
    const sig = R.loops * 100 + pl.length + pl[0].x;
    if (sig !== plan || !pl.includes(mine)) { plan = sig; let bd = 1e9; for (const p of pl) { let c = hypot(p.x - H.x, p.y - H.y) * .15; for (let k = 1; k < 8; k++) if (body[k].on) { const b = body[k], r = b.rec; let n = 0; for (let t = 0; t < r.len; t += 30) if (hypot(r.x[S.idx(b, t)] - p.x, r.y[S.idx(b, t)] - p.y) < .8) n++; c += min(n, 12); } if (c < bd) { bd = c; mine = p; } } }
    const best = mine;
    if (!(R.type === 9 && R.boss.open)) { g.x = best.x; g.y = best.y; g.w = 1.6; return; }
  }
  if (R.type === 4) {
    const m = max(1, Math.ceil(hypot(R.dx - R.sx, R.dy - R.sy) / 3.1) - 1); let bi = 0, bd = 1e9;
    for (let i = 0; i < m; i++) { const t = (i + 1) / (m + 1), x = R.sx + (R.dx - R.sx) * t, y = R.sy + (R.dy - R.sy) * t; let c = hypot(x - H.x, y - H.y) * .3; for (let k = 1; k < 8; k++) if (body[k].on && !body[k].broken) { const b = body[k], r = b.rec; let n = 0; for (let u = R.tick; u < r.len; u += 30) if (hypot(r.x[S.idx(b, u)] - x, r.y[S.idx(b, u)] - y) < 1) n++; c += n > 2 ? 10 : 0; } if (c < bd) { bd = c; bi = i; g.x = x; g.y = y; } } g.w = 1.6; return;
  }
  if (R.type === 2) { const ps = pick.filter(p => p.on && p.t === 1), b = foe.find(e => e.on && e.t === 8); let bs = -1e9, bp = null; for (const p of ps) { const s = (b ? min(5, hypot(p.x - b.x, p.y - b.y)) * 1.5 : 0) - hypot(p.x - H.x, p.y - H.y) + p.k * .08 + (p === last ? 2.5 : 0); if (s > bs) { bs = s; bp = p; g.x = p.x; g.y = p.y; } } last = bp; g.w = 1.5; return; }
  if (R.fin === 3) { g.x = R.boss.x; g.y = R.boss.y; g.w = 3; return; }
  const sh = foes.find(e => (e.t === 9 || e.t === 11 || (e.t === 2 && foes.length < 3)));
  if (sh && (sh === nf || sh.t !== 2)) { const a = sh.sh + PI, s = stand * .8 + sh.r; let bx = sh.x + cos(a) * s, by = sh.y + sin(a) * s; g.x = bx; g.y = by; g.w = 1.2; const d = hypot(H.x - sh.x, H.y - sh.y); if (d < s + 1) { const c = atan2(H.y - sh.y, H.x - sh.x), dl = S.wrap(a - c), n = c + max(-.7, min(.7, dl)); if (abs(dl) > .5) { g.x = sh.x + cos(n) * s; g.y = sh.y + sin(n) * s; } } }
  if (h) { g.x = h.x; g.y = h.y; g.w = 1; }
  if (R.type === 3 && hypot(g.x, g.y) > 5) { g.x *= .5; g.y *= .5; }
}
function decide(skill) {
  if (R.loops !== lastLoops) { lastLoops = R.loops; wander = (rnd() - .5) * 5; }
  objective(); if (S.via(H.x, H.y, goal.x, goal.y, .34)) { goal.x = S.WP.x; goal.y = S.WP.y; } let bx = 0, by = 0, bs = 1e9; const sp = S.D.spd;
  for (let i = 0; i < 17; i++) {
    const a = i / 16 * TAU, m = i === 16 ? 0 : 1; let c = 0;
    for (const t of [.3, .55, .8]) { const x = H.x + cos(a) * sp * t * m, y = H.y + sin(a) * sp * t * m, X = max(-HX + .35, min(HX - .35, x)), Y = max(-HY + .35, min(HY - .35, y)); c += danger(X, Y, t) * (t < .5 ? 1 : .6) * skill + hypot(X - x, Y - y) * 1.2 + (S.inObs(X, Y, .3) ? 2.5 : 0); }
    const gd = hypot(goal.x - H.x, goal.y - H.y), x = H.x + cos(a) * min(gd, sp * .4) * m, y = H.y + sin(a) * min(gd, sp * .4) * m;
    c += hypot(goal.x - x, goal.y - y) * goal.w * 1.1 + rnd() * .35; if (c < bs) { bs = c; bx = cos(a) * m * min(1.5, max(.12, gd)); by = sin(a) * m * min(1.5, max(.12, gd)); }
  }
  return [bx, by];
}
/* renvoie true quand il faut choisir un pouvoir */
function tick(o = {}) {
  const lag = o.lag === undefined ? 15 : o.lag;
  if (R.t % 6 === 0) { const d = decide(o.skill || 1); q.push([lag, d[0], d[1]]); }
  for (const c of q) c[0]--; while (q.length && q[0][0] <= 0) { const c = q.shift(); input.x = c[1]; input.y = c[2]; }
}
function choose() { const o = S.deal(); let b = 0; for (let i = 1; i < 3; i++) if (o[i] === D.PW.rep || (o[b] !== D.PW.rep && G.p[o[i]] > G.p[o[b]])) b = i; S.take(o[b]); return o[b]; }
module.exports = { S, D, tick, choose, reset };
