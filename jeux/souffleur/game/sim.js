'use strict';
/* Le Souffleur - physique du verre et déroulé d'une nuit. Aucun affichage : le même code tourne dans le jeu et dans le robot (node).
   Unités : l'écran fait 22,2 de haut. Le verre pend sous la canne ; indice 0 = côté canne. Rien n'est alloué pendant une image. */
const Sim = D => {
  const { SPECIES, COLORS, CLIENTS, ART, NIGHTS } = D, N = 30, PR = .34, Y0 = 16.3, OFF = 1.6, FIRE = 4.7, TIER = [1, 1.17, 1.36, 1.58], PASS = [.80, .83, .855, .87], NS = 13;
  const { min, max, abs, sqrt, exp, sin, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let rnd = Math.random;
  /* ------------------------------------------------------------ gabarits */
  const gR = SPECIES.map(() => new Float32Array(65));
  const cap = (u, L, rt, rb) => { const y = u * L, a = min(rt * .92, L * .42), b = min(rb * .95, L * .45); let k = 1; if (y < a) { const q = 1 - y / a; k = sqrt(max(0, 1 - q * q)); } if (L - y < b) { const q = 1 - (L - y) / b; k *= sqrt(max(0, 1 - q * q)); } return k; };
  SPECIES.forEach((s, i) => {
    if (!s.b) return; const raw = u => { let r = s.base; for (const [c, w, h] of s.b) { const q = (u - c) / w; if (abs(q) < 1) r = max(r, s.base * .55 + (h - s.base * .55) * sqrt(1 - q * q)); } return r; };
    const t = []; for (let j = 0; j <= 64; j++) { let a = 0, n = 0; for (let k = -3; k <= 3; k++) { const u = clamp((j + k) / 64, .02, .98); a += raw(u); n++; } t.push(a / n); }
    for (let j = 0; j <= 64; j++) { const k = cap(j / 64, s.l, t[6], t[57]); gR[i][j] = j < 12 ? PR + (max(t[j], PR) - PR) * k : t[j] * k; }
  });
  const ghost = (sp, u) => { u = clamp(u, 0, 1) * 64; const i = min(63, u | 0), f = u - i, g = gR[sp]; return g[i] * (1 - f) + g[i + 1] * f; };

  /* ------------------------------------------------------------ état */
  const R = new Float32Array(N), H = new Float32Array(N), Ma = new Float32Array(N), W = new Float32Array(N), rr = new Float32Array(N + 1), yy = new Float32Array(N + 1);
  const g = { R, H, Ma, rr, yy, N, L: 2, T: 1, w: 0, ang: 0, lean: 0, lv: 0, dip: 0, dan: 0, thin: 1, fit: 0, tier: 0, col: 0, age: 0, alive: false, bp: 0, blow: 0, area: 1, crack: 0, neck: 0, mass: 1 };
  const inp = { down: false, x: 0, y: 0, dx: 0 };
  const n = { on: false, i: 0, free: 0, t: 0, len: 130, order: null, happy: 0, coins: 0, combo: 0, best: 0, made: 0, broke: 0, st: 'idle', wait: 0, inc: '', it: 0, incAt: 0, ix: 0, iy: 0, ash: 0, life: 0, rule: '', goal: 0, last: -1, lastC: -1, time: 0, found: [], tiers: 0, perfect: 0, over: false, up: [0, 0, 0, 0], own: [0], comp: -1, end: 0, endk: 0, list: [] };
  const order = { sp: 0, cl: 0, w: '', txt: '', free: false, t: 0, lim: 0, chg: false };
  const P = {};                                                       // réglages dérivés des améliorations et du compagnon
  let ev = () => { };
  function params() {
    const [f, c, o, a] = n.up, k = n.comp >= 0 ? SPECIES[n.comp].k : '';
    P.calm = .05 * (n.rule === 'gel' ? 1.3 : 1); P.safe = .2 * f; P.cool = .054 * (1 - .085 * f) * (k === 'cool' ? .8 : 1) * (n.rule === 'gel' ? 1.4 : 1); P.heat = .30 * (1 + .16 * f) * (k === 'heat' ? 1.4 : 1) * (n.rule === 'braise' ? 1.4 : 1);
    P.blow = (1 + .10 * c) * (k === 'blow' ? 1.2 : 1); P.lim = 6.5 * (1 + .13 * c) * (k === 'fin' ? 1.15 : 1);
    P.snap = .05 + .16 * o; P.win = .075 + .014 * o + (k === 'win' ? .03 : 0); P.len = (n.i === 0 && !n.free ? 85 : 125) + 7 * a + (k === 'time' ? 20 : 0); P.coin = (1 + .15 * a) * (k === 'coin' ? 1.25 : 1) * (n.rule === 'fete' ? 1.25 : 1);
    P.spin = k === 'spin' ? 1.4 : 1; P.sag = (k === 'sag' ? .6 : 1) * (n.rule === 'lune' ? .55 : 1); P.k = k;
  }
  /* ------------------------------------------------------------ paraison (nouvelle boule de verre) */
  function gather(col) {
    const m = order.w === 'gros' ? 1.7 : 1, s = Math.cbrt(m); g.mass = m;
    for (let i = 0; i < N; i++) { R[i] = .92 * s; H[i] = 2.05 * s / N; Ma[i] = 1; }
    g.T = .97; g.w = 5; g.lean = g.lv = 0; g.dip = 1; g.dan = 0; g.tier = 0; g.fit = 0; g.col = col; g.age = 0; g.alive = true; g.crack = 0; g.blow = 0; g.neck = 0; shape();
  }
  function shape() {
    let y = 0; for (let i = 0; i < N; i++) { yy[i] = y; y += H[i]; } yy[N] = y; g.L = y;
    const rt = R[3], rb = R[N - 4]; let ar = 0, th = 0;
    for (let i = 0; i <= N; i++) {
      const j = min(i, N - 1), q = i ? (R[j] + R[i - 1]) / 2 : R[0], k = cap(yy[i] / y, y, rt, rb), a = min(rt * .92, y * .42);
      rr[i] = yy[i] < a ? PR + (max(q, PR) - PR) * k : q * k;
    }
    for (let i = 0; i < N; i++) { const a = (rr[i] + rr[i + 1]) / 2 * H[i] / (.92 * 2.05 / N) / (Ma[i] * g.mass); W[i] = a; ar += a; if (a > th) th = a; }
    g.area = ar / N; g.thin = th;
  }
  const radius = y => { if (y <= 0) return PR; if (y >= g.L) return 0; let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; yy[m] <= y ? a = m : b = m; } const f = (y - yy[a]) / (yy[b] - yy[a]); return rr[a] * (1 - f) + rr[b] * f; };
  /* recouvrement des silhouettes (aire commune / aire totale), à l'échelle k */
  function iou(sp, k) {
    const Lg = SPECIES[sp].l * k, m = max(Lg, g.L); let a = 0, b = 0; for (let i = 0; i < 48; i++) { const y = (i + .5) / 48 * m, r1 = radius(y), r2 = y < Lg ? ghost(sp, y / Lg) * k : 0; a += min(r1, r2); b += max(r1, r2); } return a / b;
  }
  /* espèce la plus proche, sans tenir compte de la taille */
  function nearest() { let b = 0, bf = -1; for (let s = 0; s < NS; s++) { let A = 0; for (let i = 0; i < 24; i++) A += ghost(s, (i + .5) / 24); let B = 0; for (let i = 0; i < 24; i++) B += radius((i + .5) / 24 * g.L); const k = sqrt(B * g.L / (A * SPECIES[s].l)), f = iou(s, k); if (f > bf) { bf = f; b = s; } } g.nf = bf; return b; }
  const target = () => TIER[min(3, g.tier)] * (order.w === 'gros' ? 1.18 : 1);

  /* ------------------------------------------------------------ une étape (1/120 s) */
  function glass(dt) {
    const fl = ss(.2, 1, g.T), hot = ss(.55, 1.05, g.T), water = order.w === 'eau';
    g.age += dt;
    // le doigt : le bas de l'écran descend le verre dans le four, ailleurs on souffle à la hauteur du doigt
    const fire = inp.down && inp.y < FIRE, wantDip = fire ? 1 : 0; g.dip += (wantDip - g.dip) * (1 - exp(-dt * 7)); g.fire = fire && g.dip > .6;
    let blowing = inp.down && !fire && g.dip < .4;
    if (inp.down && inp.dx) { g.w += inp.dx * 1.9 * P.spin; g.w = clamp(g.w, -26, 26); } inp.dx = 0;
    g.w *= exp(-dt * 1.5); g.ang += (g.w + (g.w < 0 ? -1.2 : 1.2)) * dt;
    const spin = min(1, abs(g.w) / 20), spun = ss(.34, .85, spin), hold = ss(.05, .3, spin);
    // caprices qui changent le souffle
    let power = P.blow * (1 - ss(.16, .42, spin));                     // qui tourne ne souffle pas
    if (order.w === 'beat') { n.beat = (n.beat + dt / .86) % 1; power *= n.beat < .5 ? 1.9 * sin(n.beat * 2 * PI) + .15 : 0; }
    if (order.w === 'chut') { if (n.hush > 0) { n.hush -= dt; blowing = false; } n.noise = clamp(n.noise + (blowing ? dt / 1.15 : -dt * 1.5), 0, 1); if (n.noise >= 1) { n.noise = 0; n.hush = 1.1; ev('chut'); } }
    g.blow += ((blowing ? 1 : 0) - g.blow) * (1 - exp(-dt * 14));
    const top = Y0; g.bp = clamp(top - (inp.y + OFF), 0, g.L);
    const soft = ss(.16, .5, g.T), Lg = order.free ? 6.5 : SPECIES[order.sp].l * target(), room = clamp((Lg * 1.02 - g.L) / (Lg * .12), 0, 1);
    if (blowing) {
      const s = .56 * (order.w === 'gros' ? 1.2 : 1); let y = 0; const rate = .95 * power * soft * dt;
      for (let i = 0; i < N; i++) {
        const c = y + H[i] / 2, q = (c - clamp(g.bp, .3, g.L - .3)) / s, w = exp(-q * q); y += H[i];
        const thick = 1 / (1 + W[i] * .09); let k = rate * w * (.55 + thick);
        if (!order.free && P.snap) { const gh = c < Lg ? ghost(order.sp, c / Lg) * target() : .3, over = R[i] - gh; if (over > 0) k *= max(1 - P.snap, 1 - over * (1 + P.snap * 5)); }   // les outils retiennent ce qui dépasse
        R[i] += k; H[i] *= 1 + k * .2 * room;
      }
      g.T -= dt * .012;
    }
    // la pesanteur allonge le verre chaud ; tourner l'aplatit et l'élargit
    // (sous l'eau tout s'inverse : lâcher ramasse le verre, tourner l'allonge)
    let sg = .36 * hot * hot * P.sag * (1 - spun) + .022 * fl * (1 - spun) * P.sag, sq = .34 * spun * fl; if (water) { sg = g.L > 2.6 ? -.07 * hot : 0; sq = -.42 * spun * fl; } else sg *= max(room, ss(.86, 1.02, g.T) * .8, .12);   // seul le verre vraiment trop chaud coule au-delà du gabarit
    if (g.fire) sg *= .5;
    for (let i = 0; i < N; i++) { const below = 1 - i / N, k = (sg * (.35 + below) - sq) * dt; H[i] *= 1 + k; R[i] *= 1 - k * (k > 0 ? .55 : .62); if (R[i] < .3) R[i] = .3; }
    // le four pardonne : la chaleur rétracte ce qui dépasse du gabarit
    if (g.fire) { let y = 0; const pull = dt * fl * (1 + P.snap), t = target(), lo = order.free ? 1.2 : 0; for (let i = 0; i < N; i++) { const c = y + H[i] / 2; y += H[i]; const gh = order.free ? lo : c < Lg ? ghost(order.sp, c / Lg) * t : R[i] * .8, o = R[i] - gh; if (o > 0) R[i] -= o * pull * (order.free ? .12 : 1.1); } if (!order.free && g.L > Lg) { const k = 1 - .7 * pull * min(1, (g.L / Lg - 1) * 8); for (let i = 0; i < N; i++) H[i] *= k; } }
    // tension de surface : le verre chaud lisse ses bosses et répartit son épaisseur
    const df = .5 * fl * fl * dt * 8, dm = fl * dt * (g.fire ? 9 : 1.6); let pr = R[0], pm = Ma[0];
    for (let i = 1; i < N - 1; i++) { const r = R[i], m = Ma[i]; R[i] += df * ((pr + R[i + 1]) / 2 - r); if (W[i] > W[i - 1]) { const q = min(.02, dm * .012) * Ma[i - 1]; Ma[i] += q; Ma[i - 1] -= q; } if (W[i] > W[i + 1]) { const q = min(.02, dm * .012) * Ma[i + 1]; Ma[i] += q; Ma[i + 1] -= q; } pr = r; }
    R[0] += (R[1] - R[0]) * .1; R[N - 1] += (R[N - 2] - R[N - 1]) * .1;
    // température
    if (g.fire) g.T += P.heat * dt * (1.15 - .3 * g.T) * (1 - P.safe * ss(.78, .95, g.T)); else g.T -= (inp.down ? P.cool : P.calm) * dt * (.75 + .06 * min(8, g.area)) * (.55 + .75 * g.T) * (water ? 1.25 : 1) * (g.mass > 1 ? .8 : 1);
    if (n.inc === 'flamme') g.T += .12 * dt; if (n.inc === 'froid') g.T -= .075 * dt; g.T = clamp(g.T, 0, 1.12);
    // penchant
    let push = 0; if (order.w === 'vent') push += sin(n.t * .9) * 5.2 + sin(n.t * 2.3) * 1.6; if (n.inc === 'chat') push += 7;
    g.lv += (push * .16 * (.35 + fl) * (1 - .85 * hold) - g.lean * (1.2 + 9 * hold)) * dt; g.lv *= exp(-dt * 2.2); g.lean = clamp(g.lean + g.lv * dt, -1.5, 1.5);
    shape();
    // danger : souffler trop fin ou trop froid. Relâcher suffit toujours à le faire retomber
    let dg = 0; const cold = ss(.36, .16, g.T);
    if (blowing && power > .2) { dg = cold * 1.15 * (P.k === 'cold' ? .5 : 1); if (g.thin > P.lim) dg += min(1.3, .42 + (g.thin / P.lim - 1) * 2.4); }
    if (n.inc === 'bulle' && n.it > 3.4) dg += .5;
    g.dan += dg > 0 ? dg * dt : -dt * (g.fire ? 1.2 : .45); g.dan = clamp(g.dan, 0, 1); g.risk = dg;
    const cr = g.dan >= .66 ? 2 : g.dan >= .33 ? 1 : 0; if (cr > g.crack) ev('crack', cr); g.crack = cr;
    if (g.dan >= 1) { if (P.k === 'life' && !n.life) { n.life = 1; g.dan = 0; g.T = max(g.T, .6); ev('life'); } else return shatter('casse'); }
    if (g.L > max(9, Lg * 1.24)) return shatter('coule');
    // accord avec la commande
    if (!order.free) {
      const t = target(); g.fit = iou(order.sp, t) * (1 - .22 * min(1, max(0, abs(g.lean) - .12)));
      if (g.tier < 4 && g.fit >= PASS[g.tier] && g.age > 1.2 && g.dip < .5) { g.tier++; ev('tier', g.tier); }
    } else { const a = g.area; g.fit = min(1, a / 4.2); const t = a > 8 ? 3 : a > 6 ? 2 : a > 4.2 ? 1 : 0; if (t > g.tier) { g.tier = t; ev('tier', t); } }
  }
  function shatter(why) {
    g.alive = false; n.broke++; n.combo = P.k === 'combo' ? n.combo >> 1 : 0; n.ash = 1; const c = Math.round(1 + g.area * .6); n.coins += c; n.st = 'broken'; n.wait = 1.7; n.inc = ''; ev('break', why, c);
  }
  /* bande idéale pour détacher : le verre vient de cesser de rougeoyer */
  const CUT = .47, inWin = () => abs(g.T - CUT) < P.win;
  const res = { sp: 0, tier: 0, pay: 0, perfect: false, ok: false, isNew: false, fit: 0, col: 0, secret: false, big: 0 };
  function cut() {
    if (n.st !== 'blow' || !g.alive || g.age < 1.2 || g.dip > .5) return false;
    const pf = inWin(), t = g.tier; let ok = t > 0, sp = order.free ? nearest() : ok ? order.sp : nearest();
    if (!order.free && !ok && sp === order.sp) sp = order.sp;
    res.secret = false;
    if (t >= 2 && g.T > .82) sp = 13; else if (t >= 2 && g.T < .24) sp = 14; else if (n.ash && t >= 3) sp = 15; if (sp >= 12) res.secret = true;
    const mult = [.3, 1, 1.9, 3.1, 5.6][t] * (P.k === 'big' && t >= 3 ? 1.33 : 1), whim = order.w ? (P.k === 'whim' ? 1.95 : 1.3) : 1;
    let pay = 7 * mult * COLORS[g.col].v * whim * P.coin * (pf ? 1.5 : 1) * (1 + .12 * min(n.combo, 8)) * (n.ash && P.k === 'ash' ? 2 : 1) * (order.free ? 1.2 : 1);
    if (order.w === 'vite' && order.t < 12) pay *= 1.3;
    pay = max(1, Math.round(pay)); n.coins += pay; n.made++; n.tiers = max(n.tiers, t); if (ok) { n.happy++; n.combo++; n.best = max(n.best, n.combo); } else n.combo = 0; if (pf) n.perfect++;
    res.sp = sp; res.tier = t; res.pay = pay; res.perfect = pf; res.ok = ok; res.fit = g.fit; res.col = g.col; n.ash = 0; n.st = 'born'; n.wait = 2.6; n.inc = ''; ev('born', res); return true;
  }
  /* ------------------------------------------------------------ commandes */
  const pick = a => a[rnd() * a.length | 0];
  function newOrder() {
    const nt = n.free ? null : NIGHTS[n.i], sp = nt ? nt.sp : n.pool, cl = nt ? nt.cl : n.pcl; let s, c, k = 0;
    do s = pick(sp); while (s === n.last && ++k < 9); k = 0;
    if (nt && nt.star && n.made + n.broke === 1) c = nt.star; else do c = pick(cl); while (c === n.lastC && cl.length > 1 && ++k < 9);
    if (n.i === 0 && !n.free) s = n.made === 0 ? 0 : 1;
    order.free = (n.free || n.i > 2) && c === 0 && rnd() < .45; order.sp = s; order.cl = c; order.w = CLIENTS[c].w; order.t = 0; order.chg = false; order.lim = order.w === 'vite' ? 24 : 0; n.last = s; n.lastC = c; n.beat = 0; n.noise = 0; n.hush = 0;
    if (!n.free && n.i === 10) order.lim = order.lim || 34;
    const a = ART[s]; order.txt = order.free ? pick(['Surprends-moi.', 'Je ne sais pas ce que je veux. Fais-le quand même.', 'Quelque chose qui n’existe pas encore.']) : pick(CLIENTS[c].t).replace('{Un}', a[0].toUpperCase() + a.slice(1)).replace('{un}', a);
    // teinte : une au hasard parmi celles de la palette, les rares plus souvent à la pleine lune
    let col = pick(n.own); if (n.rule === 'lune' && rnd() < .5) col = max(col, 3 + (rnd() * 5 | 0));
    const lvl = n.free ? 5 : n.i; n.incAt = lvl >= 2 && !order.w && rnd() < .72 || lvl >= 5 && rnd() < .3 ? 4.5 + rnd() * 5 : 0; n.inc = ''; n.it = 0;
    n.st = 'gather'; n.wait = n.made + n.broke ? 1.0 : 1.5; n.col = col; g.tier = 0; g.fit = 0; ev('order', order);
  }
  function incident() {
    const pool = order.w === 'noir' || order.w === 'eau' ? ['flamme', 'pepite', 'bulle'] : ['flamme', 'froid', 'chat', 'pepite', 'panne', 'bulle', order.cl === 0 && !order.free && g.tier === 0 ? 'change' : 'pepite'];
    let k; do k = pick(pool); while (k === n.lastInc); n.lastInc = k; n.inc = k; n.it = 0; n.ix = 5 + (rnd() - .5) * 5; n.iy = 8 + rnd() * 5;
    if (k === 'bulle') { n.ix = 0; n.iy = g.L * (.35 + .3 * rnd()); }
    if (k === 'change') { let s; do s = pick(n.free ? n.pool : NIGHTS[n.i].sp); while (s === order.sp); order.sp = s; order.chg = true; n.last = s; n.inc = ''; }
    ev('inc', k);
  }
  function start(i, free, seed) {
    if (seed) { let s = seed; rnd = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; } else rnd = Math.random;
    Object.assign(n, { on: true, i, free, t: 0, happy: 0, coins: 0, combo: 0, best: 0, made: 0, broke: 0, st: 'idle', wait: 0, inc: '', it: 0, ash: 0, life: 0, last: -1, lastC: -1, lastInc: '', tiers: 0, perfect: 0, over: false, end: 0, endk: 0, beat: 0, noise: 0, hush: 0 });
    if (free) { n.rule = pick(['', 'gel', 'lune', 'fete', 'braise']); n.goal = 0; n.pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; const a = [1, 2, 3, 4, 5, 6, 7]; while (a.length > 4) a.splice(rnd() * a.length | 0, 1); n.pcl = [0, ...a]; }
    else { n.rule = NIGHTS[i].rule || ''; n.goal = NIGHTS[i].goal; n.end = NIGHTS[i].end || 0; }
    params(); n.len = P.len; inp.down = false; inp.dx = 0; g.alive = false;
    if (n.end) { order.free = false; order.sp = 0; order.w = 'fin'; order.lim = 0; order.t = 0; order.cl = -1; n.st = 'gather'; n.wait = 2.5; n.col = 6; n.incAt = 0; n.inc = ''; ev('order', order); } else newOrder();
  }
  /* dernière nuit : le verre ne peut plus casser par erreur ; il s'ouvre quand on ose souffler jusqu'au bout */
  function finale(dt) {
    const b = inp.down && inp.y >= FIRE; g.blow += ((b ? 1 : 0) - g.blow) * (1 - exp(-dt * 8)); g.ang += (1.4 + g.w) * dt; g.w *= exp(-dt); if (inp.down) g.w += inp.dx * .8; inp.dx = 0; g.dip += (0 - g.dip) * dt * 3; g.age += dt;
    n.endk = clamp(n.endk + (b ? dt / 34 : -dt / 160), 0, 1); const e = n.endk, L = 2.05 + 4.6 * e, r = .92 + 2.35 * e; g.bp = L * .5;
    for (let i = 0; i < N; i++) { const u = (i + .5) / N; H[i] = L / N; R[i] = r * (.90 + .10 * sin(PI * u)) * (1 + .012 * sin(g.age * 3 + u * 9) * g.blow); }
    shape(); g.T = .5 + .28 * g.blow * (1 - e * .6); g.dan = e > .8 ? (e - .8) * 5 : 0; g.lean *= .98; const c = (e * 8 | 0); if (c > n.endc) { n.endc = c; ev('endstep', c); } if (e >= 1) { g.alive = false; n.st = 'open'; n.wait = 9; ev('open'); }
  }
  function step(dt) {
    if (!n.on || n.over) return; n.time += dt;
    if (n.st === 'gather') { n.wait -= dt; inp.dx = 0; if (n.wait <= 0) { gather(n.col); n.st = 'blow'; n.endc = 0; if (n.end) g.dip = 0; ev('gather'); } return; }
    if (n.st === 'open') { n.wait -= dt; if (n.wait <= 0) { n.over = true; n.happy = 1; ev('over'); } return; }
    if (n.end) { finale(dt); return; }
    if (n.st === 'broken' || n.st === 'born') { inp.dx = 0; n.wait -= dt; if (n.wait <= 0) { if (n.t >= n.len) { n.over = true; ev('over'); } else newOrder(); } return; }
    n.t += dt; order.t += dt;                                          // la bougie ne brûle que lorsqu'on travaille
    if (order.lim && order.t > order.lim && g.tier === 0) { g.alive = false; n.combo = 0; n.st = 'broken'; n.wait = 1.5; n.inc = ''; ev('left'); return; }
    if (order.lim && order.t > order.lim && g.tier > 0) order.lim = 0;
    if (n.t > n.len + 14) { if (g.tier) { g.dip = 0; if (cut()) return; } else { g.alive = false; n.st = 'broken'; n.wait = 1.4; ev('candle'); return; } }
    if (n.incAt && order.t > n.incAt) { n.incAt = 0; incident(); }
    if (n.inc) { n.it += dt; const d = { flamme: 3.2, froid: 3.6, chat: 5, pepite: 5, panne: 7, bulle: 6 }[n.inc];
      if (n.inc === 'pepite') { const px = n.ix + sin(n.it * 1.7) * 1.6; n.px = px; if (inp.down && abs(inp.x - px) < 1.1 && abs(inp.y - n.iy) < 1.3) { let c; do c = 2 + (rnd() * 6 | 0); while (c === g.col); g.col = c; ev('got', c); n.inc = ''; } }
      if (n.inc === 'bulle' && inp.tap && abs(inp.y - (Y0 - n.iy)) < 1.6) { ev('pop'); n.inc = ''; }
      if (n.inc === 'chat' && abs(g.w) > 11) { ev('shoo'); n.inc = ''; }
      if (n.inc && n.it > d) { n.inc = ''; ev('incEnd'); } }
    inp.tap = false; glass(dt);
  }
  return { g, n, P, inp, order, res, step, start, cut, ghost, radius, iou, nearest, target, inWin, params, TIER, PASS, CUT, Y0, OFF, FIRE, PR, set ev(f) { ev = f; }, N };
};
if (typeof module !== 'undefined') module.exports = Sim;
