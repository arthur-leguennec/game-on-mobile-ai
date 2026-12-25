/* Robot à la précision humaine : regarde l'état avec un retard, vise avec une erreur, hésite. Même code en node et dans la page. */
const Bot = (S, o = {}) => {
  const { g, n, inp, order } = S, lag = o.lag || .22, err = o.err || .38, greed = o.greed == null ? 2 : o.greed, fear = o.fear || .4, rnd = o.rnd || Math.random; let t = 0, next = 0, act = 'none', ty = 9, dir = 1, sw = 0, hist = [];
  const N0 = () => (rnd() + rnd() + rnd() - 1.5) * 1.15;
  function think() {
    // image retardée de l'état : température, danger
    const s = hist[0] || { T: g.T, dan: 0, L: g.L, lean: 0 }; act = 'none';
    if (n.end) { act = 'blow'; ty = 9; return; }
    if (n.st !== 'blow' || !g.alive) return;
    const want = order.free ? greed : greed;
    if (act !== 'heat' && s.T < .40 || heating && s.T < .74) { heating = true; if (!(g.tier >= want)) { act = 'heat'; return; } } heating = false;
    if (g.tier >= want || (g.tier > 0 && (s.dan > fear + .15 || n.t > n.len))) { if (Math.abs(s.T - .47) < .06 || s.T < .44) { act = 'cut'; } else act = 'none'; return; }
    if (s.dan > fear) { act = s.T < .8 ? 'heat' : 'none'; return; }
    if (n.inc === 'bulle') { act = 'tap'; return; }
    if (Math.abs(s.lean) > .35 || n.inc === 'chat') { act = 'turn'; return; }
    if (order.w === 'chut' && n.noise > .6) return;
    const k = S.target(), sp = order.free ? 0 : order.sp, Lg = o.spec[sp].l * k;
    // trop large quelque part : le four rétracte
    let ex = 0; for (let y = .4; y < g.L - .3; y += .3) ex = Math.max(ex, S.radius(y) - (y < Lg ? S.ghost(sp, y / Lg) * k : .3)); if (!order.free && (ex > .45 || fix && ex > .2)) { fix = true; act = s.T < .84 ? 'heat' : 'turn'; return; } fix = false;
    const water = order.w === 'eau'; if (s.L > Lg * 1.07) { act = water ? 'none' : sp === 5 || sp === 0 || s.T > .8 ? 'spin' : 'heat'; return; }
    if (water && s.L < Lg * .93) { act = s.T > .5 ? 'spin' : 'heat'; return; }
    // où manque-t-il le plus de verre ?
    let best = 0, by = 0; for (let y = .4; y < g.L - .15; y += .3) { const d = S.ghost(sp, y / Math.max(Lg, g.L)) * k - S.radius(y); if (d > best) { best = d; by = y; } }
    if (best < .1 || (s.L < Lg * .8 && best < .3)) { if (s.L < Lg * .97 && water) act = 'spin'; else if (s.L < Lg * .97) { act = s.T > .66 ? 'none' : 'heat'; if (act === 'heat') heating = true; } else { act = 'blow'; by = g.L * .5; } }
    else act = 'blow';
    ty = S.Y0 - by - S.OFF + N0() * err;
  }
  let heating = false, fix = false;
  return dt => {
    t += dt; hist.push({ T: g.T, dan: g.dan, L: g.L, lean: g.lean }); if (hist.length > lag / dt) hist.shift();
    if (t >= next) { next = t + .16 + .14 * rnd(); think(); }
    inp.x = 5; inp.tap = false;
    if (act === 'none') inp.down = false;
    else if (act === 'heat') { inp.down = true; inp.y = 2.6; }
    else if (act === 'blow') { inp.down = true; inp.y += (Math.max(4.9, ty) - inp.y) * Math.min(1, dt * 12); }
    else if (act === 'spin') { inp.down = true; inp.y += (S.Y0 - S.OFF - g.L * .5 - inp.y) * Math.min(1, dt * 12); sw += dt; if (sw > .22) { sw = 0; } inp.dx += 26 * dt * 1; }
    else if (act === 'turn') { inp.down = true; inp.y += (Math.max(4.9, ty) - inp.y) * Math.min(1, dt * 12); inp.dx += (n.inc === 'chat' ? 26 : 7) * dt; }
    else if (act === 'tap') { inp.tap = true; inp.down = true; inp.y = S.Y0 - n.iy; }
    else if (act === 'cut') { inp.down = false; S.cut(); act = 'none'; }
  };
};
if (typeof module !== 'undefined') module.exports = Bot;
