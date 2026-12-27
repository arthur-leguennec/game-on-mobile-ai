'use strict';
/* Racines - la simulation, sans aucun affichage (le robot de test la fait tourner dans node).
   Une foret = un graphe : des racines (lignes brisees) reliees entre elles et aux noeuds (arbres, eau, terre, coeurs). */
const Sim = (() => {
  const { min, max, hypot, floor, abs, exp, sqrt, PI, sin, cos } = Math, Q = City.Q;
  const { vx, vy, wx, wy, GW, GH, LX0, LY0, LW, LH, PX, PY0, PY1 } = City;
  const STEP = .28, MAXP = 170, DT = 1 / 60;
  const WOOD = 24, OLD = 66, WITHER = 15;                     // ages : racine ligneuse, racine ancienne ; delai de fletrissure
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const COST = [1, .95, 2.5, 1.5, 1];                         // cour, rue, immeuble, canal, voie
  const S = { q: null, m: null, roots: [], links: [], N: [], mob: [], life: new Float32Array(GW * GH), goal: new Float32Array(GW * GH), tox: new Float32Array(GW * GH), cuts: [], cross: [], wild: [], fires: [], lum: new Float32Array(GW * GH), lumV: 0, ring: new Uint8Array(GW * GH), ev: null, fx: () => { }, up: UPS.map(() => 0), dons: DONS.map(() => 0) };
  const P = { n: 0, x: new Float32Array(MAXP), y: new Float32Array(MAXP), c: new Float32Array(MAXP), cost: 0, m: 0, end: null, ok: false };   // trace en cours
  const rx = new Float32Array(600), ry = new Float32Array(600); let rn = 0, from = null;
  let rnd = Math.random, dirty = true, ringD = false, tNet = 0, tCross = 0, tLife = 0, uid = 0;

  const newRoot = () => ({ on: false, id: 0, x: new Float32Array(MAXP), y: new Float32Array(MAXP), n: 0, g: 0, age: 0, alive: true, w: 0, flow: 0, d0: 0, seen: 0, end: null, rev: 0, sick: 0, buf: -1, col: 0 });
  const LV = i => S.up[i];
  const cellL = (x, y) => { const i = (vx(x, y) - LX0) / LW * GW | 0, j = (vy(x, y) - LY0) / LH * GH | 0; return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
  const terAt = (x, y) => { const k = S.m.cell(x, y); return k < 0 ? Q.OUT : S.m.ter[k]; };
  const lifeAt = (x, y) => { const k = cellL(x, y); return k < 0 ? 0 : S.life[k]; };
  const stage = a => a >= OLD ? 2 : a >= WOOD ? 1 : 0;

  /* ------------------------------------------------------------ depart */
  function start(q, seed, up, o = {}) {
    S.q = q; S.up = up; rnd = City.RNG(seed * 7 + 5 | 0); S.m = City.make(q.plan, q, seed);
    for (const r of S.roots) r.on = false; S.links.length = 0; S.mob.length = 0; S.cuts.length = 0; S.cross.length = 0; S.wild.length = 0; S.ani = [];
    S.life.fill(0); S.goal.fill(0); S.tox.fill(0); S.dons.fill(0);
    S.hard = o.hard || 1; S.mods = o.mods || 0;
    S.N = S.m.nodes; S.t = 0; S.season = 0; S.ts = 0; S.over = 0; S.zen = 0; S.win = 0; S.sap = 60 + 14 * LV(0); S.cap = 150 + 28 * LV(0); S.inc = 0; S.len = 0; S.green = 0; S.kill = 0; S.lost = 0; S.crackN = 0; S.heartsDead = 0; S.trees = 0; S.pick = null; S.offers = 0; S.evs = []; S.ev = null; S.evT = 0; S.cd = [0, 0, 0]; S.train = null; S.stopTrain = 0; S.planted = 0; S.drawn = 0; S.hurt = 0; S.last = 0; S.kid = null; S.starve = 0; from = null;
    S.flood = null; S.crue = q.crue ? { t: 52, on: 0 } : null; S.fires = []; S.fireT = q.feu ? q.feu * .8 : 0; S.nuit = 0; S.nt = q.nuit ? q.nuit[0] : 0; S.noire = false; S.lum.fill(0); S.lumV++; S.ring.fill(0); S.ringN = 0; ringD = false; S.noy = S.eteints = S.brules = S.couches = S.anneaux = S.trainD = 0;
    S.N.forEach((n, i) => { n.i = i; n.alive = n.k === 'mere'; n.seen = 0; n.sp = -1; n.age = 0; n.hp = 1; n.mhp = 1; n.w = n.w || 0; n.feu = 0; n.cd = 0; n.arm = 0; n.wi = 0; n.att = 0; n.dead = 0; n.wat = 1; n.from = null; n.shake = 0; n.fr = 0; });
    const mo = S.mo = S.N[0]; mo.hp = mo.mhp = 100 + 30 * LV(2); mo.age = 99;
    for (const n of S.N) {
      if (n.k === 'eau') { n.res = n.w === 0 ? 70 : n.w === 4 ? 90 : 1e9; n.rate = [1.0, .75, .95, .8, 2.6][n.w]; }
      if (n.k === 'coeur') { n.hp = n.mhp = q.hp * (n.big ? q.zen ? 1.7 : 1.25 : 1) * S.hard; n.arm = q.ann ? 1 : 0; n.t = n.big ? 14 : 9 + rnd() * 6 + (o.calm ? 24 : 0); n.on = 1; n.rip = 0; }
    }
    if (q.fioul) for (const n of S.N) if (n.k === 'coeur') spill(n.x, n.y, n.big ? 3.6 : 2.4, .52); S.tox0 = fioul(); relum();
    // evenements : deux ou trois par partie, jamais deux fois le meme
    S.evs = []; const D = q.dur, tot = D[0] + D[1] + D[2], pool = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    if (!o.calm) for (let k = 0, t = 46; k < 4; k++) { t += (tot - 60) / 4 * (.75 + rnd() * .4); if (t < tot - 8) S.evs.push([t, pool.splice(rnd() * pool.length | 0, 1)[0]]); }
    if (S.m.kind === 'rail') S.train = { t: 38, on: 0, x: 0, y: S.m.Y[S.m.sp], warn: 0, dead: 0 };
    zoom(0); dirty = true; net(); lifeGoals(); for (let i = 0; i < GW * GH; i++) S.life[i] = S.goal[i];
  }
  /* la zone visible grandit avec les saisons */
  const VW = [8.6, 10, 11.1];
  function zoom(k) {
    const w = VW[min(2, k)], h = w * (PY1 - PY0) / (PX * 2), a = vx(S.mo.x, S.mo.y), b = vy(S.mo.x, S.mo.y);
    S.view = { x0: clamp(a - w / 2, -PX, PX - w), y0: clamp(b - h * .27, PY0, PY1 - h), w, h }; S.view.x1 = S.view.x0 + w; S.view.y1 = S.view.y0 + h;
  }
  const seen = (x, y, k = .3) => { const a = vx(x, y), b = vy(x, y), v = S.view; return a > v.x0 - k && a < v.x1 + k && b > v.y0 - k && b < v.y1 + k; };
  function spill(x, y, r, v) { for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const a = LX0 + (i + .5) / GW * LW, b = LY0 + (j + .5) / GH * LH, d = hypot(a - vx(x, y), b - vy(x, y)) / r; if (d < 1) { const k = j * GW + i; S.tox[k] = max(S.tox[k], v * min(1, (1 - d) * 2.2)); } } }

  /* ------------------------------------------------------------ tracer une racine */
  function grab(x, y, rad = .95) {
    let b = null, bd = rad;
    for (const n of S.N) if (n.alive && !n.wi && (n.k !== 'coeur' || n.dead)) { const d = hypot(n.x - x, n.y - y) - n.r * .5; if (d < bd) { bd = d; b = { n, r: null, i: 0, x: n.x, y: n.y }; } }
    for (const r of S.roots) if (r.on && r.alive) for (let i = 0, g = floor(r.g); i <= g && i < r.n; i++) { const d = hypot(r.x[i] - x, r.y[i] - y) + .12; if (d < bd) { bd = d; b = { n: null, r, i, x: r.x[i], y: r.y[i] }; } }
    return b;
  }
  const costK = () => (1 + S.len / 78) * (1 - .06 * LV(1)) * (S.dons[0] ? Math.pow(.75, S.dons[0]) : 1) * 3.7 * STEP * (S.mods & 1 ? 1.25 : 1);
  function begin(x, y, rad) { from = grab(x, y, rad); if (!from) return null; rn = 1; rx[0] = from.x; ry[0] = from.y; P.n = 0; P.end = null; P.ok = false; return from; }
  function drag(x, y) {
    if (!from) return P;
    // revenir en arriere efface
    for (let i = max(0, rn - 40); i < rn - 6; i++) if (hypot(rx[i] - x, ry[i] - y) < .16) { rn = i + 1; break; }
    const lx = rx[rn - 1], ly = ry[rn - 1], d = hypot(x - lx, y - ly), k = floor(d / .12);
    for (let i = 1; i <= k && rn < 590; i++) { rx[rn] = lx + (x - lx) * i / k; ry[rn] = ly + (y - ly) * i / k; rn++; }
    plan(x, y); return P;
  }
  function target(x, y) {
    let b = null, bd = .9;
    for (const n of S.N) if (n !== from.n && !(n.k === 'eau' && n.res <= 0) && seen(n.x, n.y)) { const d = hypot(n.x - x, n.y - y) - n.r * .55; if (d < bd) { bd = d; b = { n, r: null, i: 0, x: n.x, y: n.y }; } }
    if (!b) { bd = .42; for (const r of S.roots) if (r.on) for (let i = 0, g = min(r.n - 1, floor(r.g)); i <= g; i++) { if (from.r === r && abs(i - from.i) < 10 && rn < 45) continue; const d = hypot(r.x[i] - x, r.y[i] - y); if (d < bd) { bd = d; b = { n: null, r, i, x: r.x[i], y: r.y[i] }; } } }
    return b;
  }
  function plan(x, y) {
    let e = target(x, y); if (e && rn < 6 && hypot(e.x - from.x, e.y - from.y) < .5 && !(e.n && !e.n.lnk)) e = null;
    // reechantillonnage puis lissage
    let n = 0, acc = 0, px = rx[0], py = ry[0]; P.x[0] = px; P.y[0] = py; n = 1;
    const m = rn + (e ? 1 : 0);
    for (let i = 1; i < m; i++) {
      const qx = i < rn ? rx[i] : e.x, qy = i < rn ? ry[i] : e.y; let d = hypot(qx - px, qy - py);
      while (acc + d >= STEP && n < MAXP - 2) { const t = (STEP - acc) / d; px += (qx - px) * t; py += (qy - py) * t; d = hypot(qx - px, qy - py); acc = 0; P.x[n] = px; P.y[n] = py; n++; }
      acc += d; px = qx; py = qy;
    }
    if (e) { if (n > 2 && hypot(P.x[n - 1] - e.x, P.y[n - 1] - e.y) < STEP * .6) n--; P.x[n] = e.x; P.y[n] = e.y; n++; }
    for (let k = 0; k < 4; k++) for (let i = 1; i < n - 1; i++) { P.x[i] = P.x[i] * .5 + (P.x[i - 1] + P.x[i + 1]) * .25; P.y[i] = P.y[i] * .5 + (P.y[i - 1] + P.y[i + 1]) * .25; }
    P.n = n; P.end = e; P.c[0] = 0; P.m = n; P.free = false;
    const ck = costK(), tc = S.dons[11] ? 1.25 : COST[2]; let c = 0, out = false;
    for (let i = 1; i < n; i++) {
      const t = terAt(P.x[i], P.y[i]), k = cellL(P.x[i], P.y[i]);
      if ((t === Q.OUT && !S.q.ann) || !seen(P.x[i], P.y[i], S.q.ann ? 1.9 : .1)) out = true;
      let w = t === Q.BLD ? tc : COST[t] || 1; if (k >= 0) { if (S.life[k] > .5) w *= .6; if (S.tox[k] > .35) w *= 1.7; if (S.noire && S.lum[k] < .3) w *= .6; }
      c += ck * w; P.c[i] = c; if ((c > S.sap || out) && P.m === n) P.m = i;
    }
    P.cost = c; if (P.m < n) P.end = null; P.ok = P.m >= 3 || (P.m === n && n >= 2 && !!e);
  }
  function commit() {
    const f = from; from = null; if (!f || !P.ok) return null;
    if (f.r && (!f.r.on || !f.r.alive)) return null; if (f.n && !f.n.alive) return null;
    const n = P.m, r = alloc(); if (!r) return null;
    for (let i = 0; i < n; i++) { r.x[i] = P.x[i]; r.y[i] = P.y[i]; }
    r.n = n; r.g = 0; r.age = 0; r.end = P.end && n === P.n ? P.end : null; if (r.end && r.end.r) r.end.id = r.end.r.id;
    S.sap -= P.c[n - 1]; S.drawn++; link(r, 0, f.r, f.i, f.n); dirty = true; S.fx('trace', r.x[0], r.y[0]); return r;
  }
  function alloc() { let r = S.roots.find(q => !q.on); if (!r) { if (S.roots.length >= 190) return null; r = newRoot(); r.buf = S.roots.length; S.roots.push(r); } r.on = true; r.alive = true; r.w = 0; r.id = ++uid; r.flow = 0; r.sick = 0; r.rev++; r.end = null; r.d0 = 0; r.seen = 0; return r; }
  function link(r, i, r2, i2, n) { S.links.push({ r, i, r2, i2, n }); }

  /* ------------------------------------------------------------ reseau vivant */
  let mark = 0; const stack = [];
  function net() {
    dirty = false; ringD = !!S.q.ann; mark++; stack.length = 0; S.mo.seen = mark; stack.push(S.mo);
    for (const r of S.roots) if (r.on) { r.flow = 0; r.par = null; }
    while (stack.length) {
      const q = stack.pop(), isR = q.x.length !== undefined;
      for (const l of S.links) {
        if (isR) {
          if (l.r === q) { if (l.n && l.n.seen !== mark && l.n.k !== 'x') { l.n.seen = mark; l.n.from = q; stack.push(l.n); } if (l.r2 && l.r2.seen !== mark) enter(l.r2, l.i2, q); }
          if (l.r2 === q && l.r.seen !== mark) enter(l.r, l.i, q);
        } else if (l.n === q && l.r.seen !== mark) enter(l.r, l.i, q);
      }
    }
    for (const r of S.roots) if (r.on) { const a = r.seen === mark; if (a && !r.alive) { r.alive = true; r.w = 0; S.fx('relink', r.x[0], r.y[0]); } else if (!a) r.alive = false; }
    let tr = 0;
    for (const n of S.N) { n.lnk = n.seen === mark; if (n.k === 'mere') continue; if (n.lnk) { if (!n.alive) { n.alive = true; n.wi = 0; if (n.k !== 'coeur') S.fx('touch', n.x, n.y, n); if (n.k === 'vanne' || n.k === 'lampe') S.fx('prise', n.x, n.y, n); } n.wi = 0; } if (n.sp >= 0) tr++; }
    S.trees = tr;
    for (const n of S.N) if (n.k === 'eau' && n.lnk && n.res > 0) for (let r = n.from, k = 0; r && r.x.length !== undefined && k < 60; r = r.par, k++) r.flow++;
    for (const n of S.N) if (n.k === 'coeur') { n.att = 0; for (const l of S.links) if (l.n === n && l.r.alive) n.att += [1, 1.7, 2.6][stage(l.r.age)]; }
  }
  function enter(r, i, by) { r.seen = mark; if (abs(r.d0 - i) > 1) { r.d0 = i; r.rev++; } r.par = by; stack.push(r); }

  /* coupe une racine en deux au point i */
  function cut(r, i, quiet) {
    if (!r.on) return; const g = min(r.n - 1, floor(r.g)); i = clamp(i, 0, g);
    const lo = i - 1, hi = i + 1; let b = null;
    if (!quiet) S.fx('cut', r.x[i], r.y[i]);
    if (g - hi >= 1) {
      b = alloc(); if (b) { b.n = g - hi + 1; for (let k = 0; k < b.n; k++) { b.x[k] = r.x[hi + k]; b.y[k] = r.y[hi + k]; } b.g = b.n - 1; b.age = r.age; b.alive = r.alive; }
    }
    for (let k = S.links.length - 1; k >= 0; k--) {
      const l = S.links[k];
      for (const [a, ia] of [['r', 'i'], ['r2', 'i2']]) if (l[a] === r) { if (l[ia] <= lo || (l[ia] === 0 && lo >= 0)) continue; if (b && l[ia] >= hi) { l[a] = b; l[ia] -= hi; } else { S.links.splice(k, 1); break; } }
    }
    const x = r.x[i], y = r.y[i];
    if (lo >= 1) { r.n = lo + 1; r.g = lo; r.end = null; r.rev++; } else kill(r);
    if (!quiet) { S.lost++; S.cuts.push({ x, y, a: lo >= 1 ? r : null, ai: lo, aid: r.id, b, bid: b ? b.id : 0, t: 0 }); if (S.cuts.length > 14) S.cuts.shift(); }
    dirty = true; return b;
  }
  function kill(r) { r.on = false; r.rev++; for (let k = S.links.length - 1; k >= 0; k--) if (S.links[k].r === r || S.links[k].r2 === r) S.links.splice(k, 1); dirty = true; }
  const mendCost = () => 4;
  /* recoud une coupure : bout du morceau A -> debut du morceau B */
  function mend(c, free) {
    const a = c.a && c.a.on && c.a.id === c.aid ? c.a : null, b = c.b && c.b.on && c.b.id === c.bid ? c.b : null;
    const k = S.cuts.indexOf(c); if (!a || !b) { if (k >= 0) S.cuts.splice(k, 1); return false; } if (S.fires.some(f => f.r === b || f.r === a)) return false;
    if (!free) { if (S.sap < mendCost()) return false; S.sap -= mendCost(); }
    if (k >= 0) S.cuts.splice(k, 1);
    const r = alloc(); if (!r) return false; const ax = a.x[a.n - 1], ay = a.y[a.n - 1], bx = b.x[0], by = b.y[0]; r.n = 3;
    for (let i = 0; i < 3; i++) { r.x[i] = ax + (bx - ax) * i / 2; r.y[i] = ay + (by - ay) * i / 2; }
    r.g = 2; r.age = free ? a.age * .5 : 0; link(r, 0, a, a.n - 1, null); link(r, 2, b, 0, null); dirty = true; S.fx('mend', c.x, c.y); return true;
  }

  /* ------------------------------------------------------------ planter */
  const plantCost = s => Math.round(SPS[s].c * (1 + .17 * S.trees) * (S.mods & 1 ? 1.15 : 1));
  function plant(n, s, free) {
    if (n.k !== 'terre' || n.sp >= 0 || (!free && (!n.lnk || S.sap < plantCost(s)))) return false;
    if (!free) S.sap -= plantCost(s); n.sp = s; n.age = 0; n.mhp = n.hp = 34; n.wi = 0; if (!free) S.planted++; dirty = true; S.fx('plant', n.x, n.y, s); return true;
  }
  /* nourrir un arbre : on paie pour gagner du temps, que l'attente donne gratis */
  const feedCost = n => Math.round(22 + 14 * (n.fed || 0));
  function feed(n) { if (n.sp < 0 || !n.lnk || n.age > 62 || S.sap < feedCost(n)) return false; S.sap -= feedCost(n); n.fed = (n.fed || 0) + 1; n.age += 25; n.hp = min(n.mhp + 20, n.hp + 25); S.fx('age', n.x, n.y); S.fx('join', n.x, n.y, null); return true; }
  const pow = n => n.age > 62 ? 1.45 : n.age > 22 ? 1 : .6;                                 // jeune, adulte, venerable
  const reach = n => SPS[n.sp].r * (1 + .06 * LV(3 + n.sp)) * (.85 + .15 * pow(n)) * (n.sp === 2 && S.dons[5] ? 1.5 : 1);

  /* ------------------------------------------------------------ croisements racines / rues */
  function crossings() {
    const C = S.cross; C.length = 0; for (const e of S.m.edges) e.block = 0;
    for (const r of S.roots) {
      if (!r.on) continue; const g = min(r.n - 1, floor(r.g)); let run = -1, re = -1, hit = false;
      for (let i = 0; i <= g + 1; i++) {
        let e = -1; if (i <= g) { const k = S.m.cell(r.x[i], r.y[i]); if (k >= 0 && S.m.ter[k] === Q.STREET) e = S.m.ref[k]; }
        if (e !== re) { if (re >= 0 && !hit && i - run > 5) add(r, (i + run) >> 1, re); run = i; re = e; hit = false; }
        if (e >= 0 && i > 0 && i <= g) { const E = S.m.edges[e], a = E.hor ? r.y[i - 1] - E.y0 : r.x[i - 1] - E.x0, b = E.hor ? r.y[i] - E.y0 : r.x[i] - E.x0; if (a * b <= 0 && a !== b) { add(r, i, e); hit = true; } }
      }
    }
    function add(r, i, e) { const E = S.m.edges[e], t = clamp(E.hor ? (r.x[i] - E.x0) / E.len : (r.y[i] - E.y0) / E.len, .02, .98); if (C.length < 160) C.push({ r, id: r.id, i, e, t, x: E.x0 + (E.x1 - E.x0) * t, y: E.y0 + (E.y1 - E.y0) * t }); if (r.alive && r.age >= OLD) E.block++; }
  }
  /* plus court chemin entre deux points de rue */
  const D = new Float32Array(900), PV = new Int16Array(900), DN = new Uint8Array(900);
  function route(e0, t0, e1, t1) {
    const E = S.m.edges, A = E[e0], B = E[e1], pts = [];
    const out = () => { pts.push({ x: B.x0 + (B.x1 - B.x0) * t1, y: B.y0 + (B.y1 - B.y0) * t1, e: e1, t: t1 }); return pts; };
    if (e0 === e1) return out();
    const n = S.m.P.length; D.fill(1e9, 0, n); DN.fill(0, 0, n); D[A.a] = A.len * t0; D[A.b] = A.len * (1 - t0); PV[A.a] = PV[A.b] = -1;
    for (; ;) {
      let u = -1, b = 1e9; for (let i = 0; i < n; i++) if (!DN[i] && D[i] < b) { b = D[i]; u = i; } if (u < 0) break; DN[u] = 1; if (DN[B.a] && DN[B.b]) break;
      for (const k of S.m.P[u].e) { const e = E[k], v = e.a === u ? e.b : e.a, d = b + e.len + e.block * 9; if (d < D[v]) { D[v] = d; PV[v] = u; } }
    }
    let u = D[B.a] + B.len * t1 < D[B.b] + B.len * (1 - t1) ? B.a : B.b; if (D[u] > 1e8) return null;
    const back = []; for (; u >= 0; u = PV[u]) back.push(u);
    for (let i = back.length - 1; i >= 0; i--) { const q = S.m.P[back[i]], nx = i > 0 ? back[i - 1] : -1; let e = e1; if (nx >= 0) for (const k of q.e) if (E[k].a === nx || E[k].b === nx) e = k; pts.push({ x: q.x, y: q.y, e, t: E[e].a === back[i] ? 0 : 1 }); }
    return out();
  }

  /* ------------------------------------------------------------ machines : 0 bulldozer, 1 bucheron, 2 toupie, 3 drone */
  const MT = [{ hp: 62, v: .92 }, { hp: 52, v: .8 }, { hp: 135, v: .55 }, { hp: 26, v: 1.5 }];
  function spawn(ty, h, x, y) {
    if (S.mob.length > 26) return null;
    const g = h ? h.gate : S.m.street(x, y), b = MT[ty], hp = b.hp * S.hard * S.q.k * (1 + .14 * S.season);
    const m = { ty, x: h && ty === 3 ? h.x : g.x, y: h && ty === 3 ? h.y : g.y, px: 0, py: 0, e: g.e, et: g.t, path: null, pi: 0, hp, mhp: hp, st: 0, t: 0, fuel: 95, tg: null, dir: 0, dx: 0, dy: -1, slow: 0, blind: 0, wreck: 0, home: h, w: 0, z: ty === 3 ? 1.5 : 0, bump: 0, wrk: 0 };
    m.px = m.x; m.py = m.y; S.mob.push(m); S.fx('spawn', m.x, m.y, ty); return m;
  }
  function aim(m) {
    m.path = null; m.tg = null; let b = null, bd = 1e9; if (m.as === undefined) m.as = rnd(); const N = S.noire, vu = (x, y) => !N || lumAt(x, y) > .3 || hypot(x - m.x, y - m.y) < 2.6;
    if (m.as < [0, .18, .30, .75][S.season] * (S.q.as || 1) && !S.zen && vu(S.mo.x, S.mo.y)) { }                                         // l'hiver, elles marchent sur le tronc
    else if (m.ty === 1) for (const n of S.N) { if ((n.sp < 0 && n.k !== 'mere') || n.dead || !n.alive || !vu(n.x, n.y)) continue; const g = n.st || (n.st = S.m.street(n.x, n.y)); const d = hypot(g.x - m.x, g.y - m.y) + (n.k === 'mere' ? 5 : 0) + g.d + rnd() * 2; if (d < bd) { bd = d; b = { e: g.e, t: g.t, n }; } }
    else for (const c of S.cross) { if (!c.r.alive || !c.r.on || (m.ty === 2 && c.r.age < 8) || !vu(c.x, c.y)) continue; const s = stage(c.r.age), d = abs(c.x - m.x) + abs(c.y - m.y) + (m.ty === 2 ? [3, 0, 2][s] : [0, 5, 15][s]) + rnd() * 1.5; if (d < bd) { bd = d; b = c; } }
    if (!b && N) { m.perdu = 1; for (const n of S.N) if (n.k === 'lampe' && !n.dead) { const g = n.st || (n.st = S.m.street(n.x, n.y)), d = hypot(n.x - m.x, n.y - m.y); if (d > 1.2 && d < bd) { bd = d; b = { e: g.e, t: g.t, n }; } } if (!b) return; }
    if (!b) { const g = S.mo.st || (S.mo.st = S.m.street(S.mo.x, S.mo.y)); b = { e: g.e, t: g.t, n: S.mo }; }
    m.path = route(m.e, m.et, b.e, b.t); m.pi = 0; m.tg = b; if (!m.path) m.fuel = min(m.fuel, 8);
  }
  function hurt(m, d) { m.hp -= d; if (m.hp <= 0 && !m.wreck) wreck(m); }
  function wreck(m) { m.wreck = 1; m.w = 0; m.hp = 0; S.kill++; if (m.eau > S.t - 1.5) S.noy++; m.ep = S.q.ep && m.ty !== 3 && rnd() < .5 ? 2.5 : 0; if (S.dons[13]) S.sap = min(S.cap, S.sap + 14 * S.dons[13]); S.fx('wreck', m.x, m.y, m.ty); }
  function moveMob(m, dt) {
    m.px = m.x; m.py = m.y;
    if (m.wreck) {
      if (m.z > 0) m.z = max(0, m.z - dt * 3); let k = lifeAt(m.x, m.y) > .4 ? 1 : .25;
      for (const n of S.N) if (n.sp === 2 && n.lnk && hypot(n.x - m.x, n.y - m.y) < reach(n)) k += 2 * pow(n);
      if (m.ep > 0) { m.ep -= dt; if (m.ep <= 0) allume(m.x, m.y, 1.3); } m.w += dt * k; if (m.w > 26 && m.wreck === 1) { m.wreck = 2; S.sap = min(S.cap, S.sap + 9); S.fx('digest', m.x, m.y); } return m.w < 75;
    }
    m.fuel -= dt * (S.ev && S.ev.k === 1 ? 2.2 : 1) * (S.season === 3 ? 1.6 : 1); if (m.fuel <= 0) { m.hp = 0; wreck(m); return true; }
    const L = lifeAt(m.x, m.y), old = 1;
    if (L > .5 && m.ty !== 3) hurt(m, dt * 1.5 * (S.dons[7] ? 2 : 1) * old);
    m.slow = 0; if (m.blind > 0) m.blind -= dt;
    if (m.ty !== 3) { if (wet(m.x, m.y) > .35) { m.blind = max(m.blind, .5); m.eau = S.t; hurt(m, dt * 11); } if (S.ringN && ringAt(m.x, m.y)) { m.slow = .5; hurt(m, dt * 8); } for (const f of S.fires) if (f.r.on && hypot(f.x - m.x, f.y - m.y) < .8) hurt(m, dt * 14); }
    if (m.nu !== S.noire) { m.nu = S.noire; m.perdu = 0; if (m.ty !== 3) { m.path = null; m.t = rnd() * .6; } }
    for (const n of S.N) if (n.sp === 0 && n.lnk && hypot(n.x - m.x, n.y - m.y) < reach(n)) { m.slow = max(m.slow, m.ty === 3 ? .15 : .42); hurt(m, dt * 7.5 * pow(n) * (1 + .22 * LV(3)) * (1 + .7 * S.dons[4]) * (m.ty === 3 ? .45 : 1)); }
    if (hypot(S.mo.x - m.x, S.mo.y - m.y) < 2.6) hurt(m, dt * (4 + LV(2)));                       // l'arbre-mere se defend un peu seul
    if (m.wreck) return true;
    if (m.blind > 0 || (S.ev && S.ev.k === 4)) { m.bump = 0; return true; }
    const sp = MT[m.ty].v * (1 - m.slow) * (S.season === 3 ? .8 : 1) * (S.ev && S.ev.k === 1 ? .8 : 1);
    if (m.ty === 3) return drone(m, sp, dt);
    // une racine en travers ?
    let hit = null; for (const c of S.cross) if (c.r.on && c.r.id === c.id && abs(c.x - m.x) + abs(c.y - m.y) < .42 && c.i <= c.r.g) { const s = stage(c.r.age); if (!hit || s > hit.s) hit = { c, s }; }
    if (hit && m.ty !== 1) {
      const c = hit.c; m.bump = 1; face(m, c.x - m.x, c.y - m.y);
      if (m.ty === 2) { m.wrk += dt / 3.2; if (m.wrk > 1) { m.wrk = 0; pave(m, c); aimSoon(m, .4); } return true; }
      if (hit.s === 2) { hurt(m, dt * 5); m.stk = (m.stk || 0) + dt; if (m.stk > 5) { m.stk = 0; aim(m); if (m.path) { m.jump = 1.2; } } if (!(m.jump > 0)) return true; }
      else { m.wrk += dt / (hit.s ? 4.2 : .8); if (hit.s) hurt(m, dt * 2.5); if (m.wrk > 1) { m.wrk = 0; cut(c.r, c.i); m.jump = .5; aimSoon(m, .3); } return true; }
    } else if (hit && m.ty === 1 && hit.s === 2 && !(m.jump > 0)) { hurt(m, dt * 4); m.stk = (m.stk || 0) + dt; m.bump = 1; if (m.stk > 3.5) { m.stk = 0; m.jump = 1.2; } return true; }
    m.bump = 0; if (m.jump > 0) m.jump -= dt; m.t -= dt;
    if (!m.path && m.perdu && S.noire && m.t > 0) return true;
    if (!m.path || (m.t <= 0 && m.path && m.pi === 0 && !m.fix)) { aim(m); m.t = 2.5; if (!m.path) return true; }
    let d = sp * dt;
    while (d > 0 && m.pi < m.path.length) {
      const p = m.path[m.pi], ex = p.x - m.x, ey = p.y - m.y, l = hypot(ex, ey);
      if (l <= d) { m.x = p.x; m.y = p.y; m.e = p.e; m.et = p.t; m.pi++; d -= l; } else { m.x += ex / l * d; m.y += ey / l * d; face(m, ex, ey); const E = S.m.edges[m.e]; const on = E.hor ? abs(m.y - E.y0) < .02 && m.x >= E.x0 - .01 && m.x <= E.x1 + .01 : abs(m.x - E.x0) < .02 && m.y >= E.y0 - .01 && m.y <= E.y1 + .01; if (on) m.et = clamp(E.hor ? (m.x - E.x0) / E.len : (m.y - E.y0) / E.len, 0, 1); else { const g = S.m.street(m.x, m.y); m.e = g.e; m.et = g.t; } d = 0; }
    }
    if (m.pi >= m.path.length) {
      const n = m.tg && m.tg.n;
      if (n && (n.k === 'mere' || n.sp >= 0) && !n.dead) { m.bump = 1; face(m, n.x - m.x, n.y - m.y); n.shake = .2; harm(n, dt * (m.ty === 1 ? 4.6 : 3) * (1 + .1 * S.season)); if (n.k !== 'mere' && n.sp < 0) aimSoon(m, .2); }
      else if (n && n.k === 'lampe') { m.path = null; m.t = 1.6; }
      else { m.path = null; m.t = .4; aim(m); if (m.path && m.path.length === 1 && hypot(m.path[0].x - m.x, m.path[0].y - m.y) < .1) { m.path = null; } }
    }
    return true;
  }
  const aimSoon = (m, t) => { m.path = null; m.t = t; m.wrk = 0; };
  const face = (m, x, y) => { const l = hypot(x, y); if (l > .001) { m.dx = x / l; m.dy = y / l; } };
  function harm(n, d) {
    n.hp -= d; n.hit = 1.2; if (n.k === 'mere') { S.hurt += d; if (n.hp <= 0) { n.hp = 0; finish(false); } } else if (n.hp <= 0) fell(n);
  }
  function fell(n) { S.fx('fell', n.x, n.y, n.sp); n.sp = -1; n.age = 0; n.fed = 0; n.hp = 1; dirty = true; }
  /* la toupie coule du beton : tout redevient gris, meme les racines ligneuses */
  function pave(m, c) {
    const x = c.x, y = c.y; S.fx('pave', x, y); if (c.r.age >= OLD) { c.r.age = WOOD + 4; c.r.rev++; } else cut(c.r, c.i);
    disc(x, y, 1.5, k => { S.life[k] *= .15; });
  }
  function disc(x, y, r, f) { const a = vx(x, y), b = vy(x, y), sx = LW / GW, sy = LH / GH; for (let j = max(0, floor((b - r - LY0) / sy)), je = min(GH - 1, floor((b + r - LY0) / sy)); j <= je; j++) for (let i = max(0, floor((a - r - LX0) / sx)), ie = min(GW - 1, floor((a + r - LX0) / sx)); i <= ie; i++) { const dx = LX0 + (i + .5) * sx - a, dy = LY0 + (j + .5) * sy - b, d = sqrt(dx * dx + dy * dy) / r; if (d < 1) f(j * GW + i, 1 - d); } }
  function drone(m, sp, dt) {
    m.t -= dt; m.bump = 0;
    if (m.st === 0) { let b = null, bd = 1e9; for (const n of S.N) if (n.alive && !n.dead && n.k !== 'coeur' && !(S.noire && n.k !== 'mere' && lumAt(n.x, n.y) < .3)) { const d = hypot(n.x - m.x, n.y - m.y) * (n.sp >= 0 ? .7 : 1) + rnd() * 5; if (d < bd) { bd = d; b = n; } } m.tg = b || S.mo; m.st = 1; m.ox = (rnd() - .5) * 1.6; m.oy = (rnd() - .5) * 1.6; }
    const x = m.st === 3 ? m.home ? m.home.x : 0 : m.tg.x + m.ox, y = m.st === 3 ? m.home ? m.home.y : 0 : m.tg.y + m.oy, ex = x - m.x, ey = y - m.y, l = hypot(ex, ey);
    if (l > .08 && m.st !== 2) { m.x += ex / l * min(l, sp * dt); m.y += ey / l * min(l, sp * dt); face(m, ex, ey); }
    else if (m.st === 1) { m.st = 2; m.t = 3.4; } else if (m.st === 3) m.st = 0;
    if (m.st === 2) { m.bump = 1; disc(m.x, m.y, 1.35, (k, w) => { S.tox[k] = min(1, S.tox[k] + dt * .5 * w * (S.dons[1] ? .8 : 1)); }); if (m.t <= 0) m.st = 3; }
    return true;
  }

  /* ------------------------------------------------------------ allies */
  function cast(k, x, y) {
    if (S.cd[k] > 0 || S.over || S.zen) return false; const v = LV(6 + k), mo = S.mo; S.cd[k] = ANI[k].cd * Math.pow(.5, S.dons[9]);
    if (k === 0) { const n = 2 + (v + 1 >> 1); for (let i = 0; i < n; i++) S.ani.push({ k: 0, x: mo.x + (i - n / 2) * .4, y: mo.y - .4 - i * .15, px: mo.x, py: mo.y, tx: x, ty: y, t: -i * .16, hit: 0, dx: 0, dy: 1, ph: rnd() * 6 }); }
    if (k === 1) S.ani.push({ k: 1, x: mo.x, y: mo.y, px: mo.x, py: mo.y, tx: x, ty: y, t: 0, life: 8 + v * 1.4, r: 2.3 * (1 + .08 * v), dx: 0, dy: 1, ph: 0 });
    if (k === 2) S.ani.push({ k: 2, x: mo.x, y: mo.y - .5, px: mo.x, py: mo.y, tx: x, ty: y, t: 0, dx: 0, dy: 1, ph: 0, back: 0, done: new Set() });
    S.fx('cast', x, y, k); return true;
  }
  function moveAni(a, dt) {
    a.px = a.x; a.py = a.y; a.t += dt; if (a.t < 0) return true; const v = LV(6 + a.k);
    const go = (x, y, s) => { const ex = x - a.x, ey = y - a.y, l = hypot(ex, ey); if (l > .001) { a.dx = ex / l; a.dy = ey / l; const d = min(l, s * dt); a.x += a.dx * d; a.y += a.dy * d; } return l; };
    if (a.k === 0) {
      let b = null, bd = a.hit ? 2.6 : 3; if (a.hit < 2) for (const m of S.mob) if (!m.wreck && m.ty !== 3) { const d = hypot(m.x - (a.hit ? a.x : a.tx), m.y - (a.hit ? a.y : a.ty)); if (d < bd) { bd = d; b = m; } }
      const l = b ? go(b.x, b.y, 4.6) : go(a.tx, a.ty, 4.6);
      if (b && hypot(b.x - a.x, b.y - a.y) < .4) { hurt(b, 34 * (1 + .18 * v)); b.blind = max(b.blind, 1.6); a.hit++; S.fx('ram', b.x, b.y); a.tx = a.x + a.dx * 2; a.ty = a.y + a.dy * 2; } else if (!b && l < .1) return false;
      return a.t < 9;
    }
    if (a.k === 1) { const l = go(a.tx, a.ty, 6); if (l < .3) { a.life -= dt; for (const m of S.mob) if (!m.wreck && hypot(m.x - a.x, m.y - a.y) < a.r) { m.blind = max(m.blind, .4); hurt(m, dt * (m.ty === 3 ? 15 : 3) * (1 + .1 * v)); } } return a.life > 0; }
    const l = go(a.tx, a.ty, 3.1);
    for (const r of S.roots) if (r.on && !a.done.has(r.id)) for (let i = 0, g = min(r.n - 1, r.g); i <= g; i += 2) if (abs(r.x[i] - a.x) + abs(r.y[i] - a.y) < 1.5) { a.done.add(r.id); r.age += 26 + v * 8; r.w = 0; r.rev++; S.fx('age', r.x[i], r.y[i]); break; }
    for (const n of S.N) if ((n.sp >= 0 || n.k === 'mere') && !a.done.has(n) && hypot(n.x - a.x, n.y - a.y) < 1.7) { a.done.add(n); n.hp = min(n.mhp, n.hp + n.mhp * .5 * (1 + .2 * v)); if (n.sp >= 0) n.age += 20; n.wi = 0; S.fx('age', n.x, n.y); }
    disc(a.x, a.y, 1.3, (k, w) => { S.tox[k] = max(0, S.tox[k] - dt * 3 * w); S.life[k] = min(1, S.life[k] + dt * 1.5 * w); });
    return l > .1;
  }

  /* ------------------------------------------------------------ vie du sol (carte 64 x 128) */
  let lr = 0, lc = 0;
  function put(x, y, r, v) { disc(x, y, r, (k, w) => { const q = min(1, w * 1.9) * v; if (q > S.goal[k]) S.goal[k] = q; }); }
  function lifeGoals() {
    const G = S.goal; G.fill(0); put(S.mo.x, S.mo.y, 2.3 + min(1.4, S.t * .006), 1);
    for (const r of S.roots) if (r.on && r.alive) { const s = min(1, r.age / OLD), R = .62 + .75 * s; for (let i = 0, g = min(r.n - 1, floor(r.g)); i <= g; i += 2) put(r.x[i], r.y[i], R, .62 + .38 * s); }
    for (const n of S.N) if (n.sp >= 0) put(n.x, n.y, 1.1 + 1.25 * min(1, n.age / 60), 1);
    for (const w of S.wild) put(w.x, w.y, min(w.r, w.t * w.v), 1); if (S.ringN) for (let i = 0; i < G.length; i++) if (S.ring[i]) G[i] = 1;
  }
  function lifeStep(dt) {
    const L = S.life, G = S.goal, X = S.tox, n = GW * GH / 4, a = lc * n, b = a + n, k = dt * 4, w = S.season === 3 ? .5 : 1;
    for (let i = a; i < b; i++) { let g = G[i]; if (X[i] > .3) g *= max(0, 1 - X[i] * 1.2); const l = L[i]; L[i] = l < g ? min(g, l + k * .3 * w) : max(g, l - k * (X[i] > .3 ? .25 : .012)); if (X[i] > 0 && !S.q.fioul) X[i] = max(0, X[i] - k * .012); }
    if (++lc > 3) { lc = 0; let c = 0, t = 0; for (let j = 0; j < GH; j++) { const y = LY0 + (j + .5) / GH * LH; if (y < PY0 || y > PY1) continue; for (let i = 0; i < GW; i++) { const x = LX0 + (i + .5) / GW * LW; if (x < -PX || x > PX) continue; t++; if (L[j * GW + i] > .45) c++; } } S.green = c / t; }
  }

  /* ------------------------------------------------------------ saisons, dons, evenements */
  function offer() {
    const o = [], pool = DONS.map((_, i) => i).filter(i => !(S.dons[i] && [2, 3, 5, 7, 11, 12].includes(i)) && !(i === 12 && S.season > 2) && !(i === 9 && S.nAni < 1) && !(i === 14 && S.heartsDead >= S.q.hearts - 0) && !(i === 15 && S.sap > S.cap * .6));
    while (o.length < 3) o.push(pool.splice(rnd() * pool.length | 0, 1)[0]); S.pick = o; S.offers++; S.fx('offer', 0, 0);
  }
  function choose(i) {
    const d = S.pick[i]; S.pick = null; S.dons[d]++;
    if (d === 8) for (const r of S.roots) if (r.on) { r.age += 35; r.rev++; } if (d === 15) S.sap = S.cap; if (d === 3) for (const n of S.N) if (n.k === 'eau' && n.res <= 0) n.res = 1e9;
    dirty = true; S.fx('don', S.mo.x, S.mo.y, d); return d;
  }
  function event(k) {
    S.ev = { k, t: EVT[k].t }; S.fx('event', 0, 0, k); const v = S.view;
    if (k === 2) { for (let t = 0; t < 80; t++) { const a = v.x0 + 1 + rnd() * (v.w - 2), b = v.y0 + 1 + rnd() * (v.h - 2), x = wx(a, b), y = wy(a, b); if (terAt(x, y) > 1 || S.N.some(n => hypot(n.x - x, n.y - y) < 1.6)) continue; const dm = hypot(x - S.mo.x, y - S.mo.y); if (dm > 9 || dm < 2.5) continue; S.N.push({ k: 'eau', x, y, r: .6, w: 4, i: S.N.length, res: 90, rate: 3.4, sp: -1, alive: false, seen: 0, wi: 0, hp: 1, mhp: 1, age: 0, att: 0, dead: 0, from: null, shake: 0, wat: 1, fr: S.t }); break; } }
    if (k === 3) { let c = 0; for (const b of S.m.bld.slice().sort((a, b) => hypot(a.x - S.mo.x, a.y - S.mo.y) - hypot(b.x - S.mo.x, b.y - S.mo.y))) if (!b.dead && b.in && seen(b.x, b.y, 0) && c < 4 && rnd() < .5) { collapse(b); c++; } }
    if (k === 5) { let c = 0; for (const n of S.N) if (n.k === 'terre' && n.sp < 0 && seen(n.x, n.y) && c < 2) { plant(n, rnd() * 3 | 0, true); c++; } }
    if (k === 6) { const hs = S.N.filter(n => n.k === 'coeur' && !n.dead && seen(n.x, n.y)); for (let i = 0; i < 3; i++) { const m = hs.length ? spawn(i === 2 && S.q.mix[1] ? 1 : 0, hs[i % hs.length]) : null; if (m) m.lag = i * .8; } }
    if (k === 7) S.kid = { t: 0, r: null, x: 0, y: 0 };
    if (k === 0) for (const f of S.fires) if (!f.bas) eteint(f);
    if (k === 8) for (const n of S.N) if (n.k === 'coeur' && !n.dead) n.t += 22;
  }
  function collapse(b) {
    b.dead = 1; b.crack = 1; b.at = S.t; S.crackN++; S.sap = min(S.cap, S.sap + 7 * b.hard); S.fx('crack', b.x, b.y, b); const T = S.m.ter, R = S.m.ref; for (let i = 0; i < T.length; i++) if (T[i] === Q.BLD && R[i] === b.i) T[i] = Q.YARD;
    if (b.z * b.hx > .35 && !S.N.some(n => hypot(n.x - b.x, n.y - b.y) < 1.2)) { const n = { k: 'terre', x: b.x, y: b.y, r: .55, i: S.N.length, sp: -1, alive: false, seen: 0, wi: 0, hp: 1, mhp: 1, age: 0, att: 0, dead: 0, from: null, shake: 0, wat: 1, w: 0, fr: S.t }; S.N.push(n); for (const r of S.roots) if (r.on) for (let i = 1, g = min(r.n - 1, floor(r.g)); i <= g; i++) if (hypot(r.x[i] - b.x, r.y[i] - b.y) < .75) { link(r, i, null, 0, n); dirty = true; break; } if (S.dons[10]) plant(n, rnd() * 3 | 0, true); }
    put(b.x, b.y, 1.2, 1);
  }
  function breakHeart(n) {
    n.dead = 1; n.hp = 0; n.at = S.t; S.heartsDead++; if (S.q.lamp) { for (const l of S.N) if (l.k === 'lampe' && !l.dead && hypot(l.x - n.x, l.y - n.y) < 3.4) couche(l); } S.wild.push({ x: n.x, y: n.y, r: n.big ? 9 : 5.2, t: 0, v: 2.4 }); S.fx('heart', n.x, n.y, n); disc(n.x, n.y, 5, k => { S.tox[k] = 0; });
    for (const m of S.mob) if (!m.wreck && (m.home === n || hypot(m.x - n.x, m.y - n.y) < 3)) { m.hp = 0; wreck(m); }
    S.sap = min(S.cap, S.sap + 30); dirty = true;
    if (S.heartsDead >= S.q.hearts) { S.last = 3.5; } else offer();
  }
  function finish(w) { if (S.over) return; S.over = w ? 1 : 2; S.win = w ? 1 : 0; S.leaf = w ? 1 + (S.heartsDead >= S.q.hearts ? 1 : 0) + (butOk() ? 1 : 0) : 0; S.fx('over', 0, 0, S.over); }
  const bossOf = () => S.N.find(n => n.big && !n.dead);

  /* ------------------------------------------------------------ un pas de temps */
  function step(touching) {
    if (S.over || S.pick) return; const dt = DT; S.t += dt; S.ts += dt;
    if (S.zen) { zen(dt, touching); }
    if (S.last > 0) { S.last -= dt; if (S.last <= 0) { finish(true); return; } }
    if (S.ts >= S.q.dur[S.season] && !S.zen && !(S.last > 0)) {
      // a la Centrale, un hiver tenu avec une machine deja bien entamee mene aussi a la fin
      if (S.season === 3) { const b = S.q.zen ? bossOf() : null; if (b && b.hp < b.mhp * .5) { beginZen(b); return; } finish(true); return; }
      S.season++; S.ts = 0; zoom(S.season); S.fx('season', 0, 0, S.season); if (S.season === 3) for (const n of S.N) if (n.k === 'coeur' && !n.dead) n.t = min(n.t, 3); offer(); return;
    }
    if (S.ev) { S.ev.t -= dt; if (S.ev.t <= 0) S.ev = null; }
    if (S.evs.length && S.t > S.evs[0][0] && !S.ev && !S.zen && S.season < 3) event(S.evs.shift()[1]);
    for (let i = 0; i < 3; i++) if (S.cd[i] > 0) S.cd[i] -= dt;
    economy(dt); growth(dt); hearts(dt); eaux(dt); feux(dt); nuits(dt); trainStep(dt); kidStep(dt);
    for (let i = S.mob.length - 1; i >= 0; i--) if (!moveMob(S.mob[i], dt)) S.mob.splice(i, 1);
    for (let i = S.ani.length - 1; i >= 0; i--) if (!moveAni(S.ani[i], dt)) S.ani.splice(i, 1);
    for (const w of S.wild) w.t += dt;
    for (let i = S.cuts.length - 1; i >= 0; i--) { const c = S.cuts[i]; c.t += dt; if (S.dons[2] && c.t > 5) { mend(c, true); continue; } if (c.t > WITHER || !c.b || !c.b.on || c.b.id !== c.bid || !c.a || !c.a.on || c.a.id !== c.aid) S.cuts.splice(i, 1); }
    // un seul gros calcul par pas, pour ne jamais les empiler dans la meme image
    tNet -= dt; tCross -= dt; tLife -= dt; if (dirty || tNet <= 0) { tNet = .5; net(); } else if (tCross <= 0) { tCross = .25; crossings(); } else if (ringD) { ringD = false; anneaux(); } else if (tLife <= 0) { tLife = .4; lifeGoals(); } lifeStep(dt);
  }
  function economy(dt) {
    let inc = 1.35 * (S.season === 3 ? .35 : 1), wk = (S.ev && S.ev.k === 0 ? 2 : S.ev && S.ev.k === 1 ? .5 : 1) * (S.dons[3] ? 1.25 : 1) * (S.season === 3 ? .15 : 1);
    const sl = 1 + .2 * LV(4);
    for (const n of S.N) if (n.sp === 1 && n.lnk) { const p = (S.ringN && ringAt(n.x, n.y) ? 1.5 : 1) * .32 * pow(n) * sl * (1 + .5 * S.dons[6]) * (S.season === 3 ? .55 : 1); inc += p; }
    for (const n of S.N) if (n.k === 'eau' && n.lnk && n.res > 0) {
      let r = n.rate * wk; for (const s of S.N) if (s.sp === 1 && s.lnk && hypot(s.x - n.x, s.y - n.y) < reach(s)) r *= 1 + .22 * pow(s) * (1 + .5 * S.dons[6]);
      inc += r; if (n.res < 1e8 && !S.dons[3]) { n.res -= r * dt; if (n.res <= 0) { S.fx('dry', n.x, n.y, n); dirty = true; } }
    }
    let up = 0; if (S.season === 3) { let t = 0; for (const n of S.N) if (n.sp >= 0) t++; up = (t * .24 + S.len * .016) * (1 - .09 * LV(2)) * (S.dons[12] ? .5 : 1) * S.hard; }
    S.inc = inc * (S.q.se || 1) - up; S.sap = min(S.cap, S.sap + S.inc * dt);
    if (S.sap <= 0) { S.sap = 0; S.starve = (S.starve || 0) + dt; harm(S.mo, dt * 2.2); if (S.starve > 3) { S.starve = 0; let b = null; for (const n of S.N) if (n.sp >= 0 && (!b || n.age < b.age)) b = n; if (b) fell(b); } } else S.starve = 0;
    const mo = S.mo; if (mo.hit > 0) mo.hit -= dt; else mo.hp = min(mo.mhp, mo.hp + dt * 1.2); if (mo.shake > 0) mo.shake -= dt;
    for (const n of S.N) {
      if (n.sp < 0) { if (n.k !== 'mere' && n.k !== 'coeur' && n.alive && !n.lnk) { n.wi += dt; if (n.wi > WITHER) { n.alive = false; n.wi = 0; } } continue; }
      const h = 34 + min(1, n.age / 60) * 60; if (h > n.mhp) { n.hp += h - n.mhp; n.mhp = h; } if (n.shake > 0) n.shake -= dt; if (n.hit > 0) n.hit -= dt; else n.hp = min(n.mhp, n.hp + dt * 1.5);
      if (n.lnk) n.age += dt; else if (n.alive) { n.wi += dt; if (n.wi > WITHER * 1.6) { n.alive = false; fell(n); } }
      const k = cellL(n.x, n.y); if (k >= 0 && S.tox[k] > .3) { if (n.sp !== 2) harm(n, dt * 3.2 * S.tox[k]); }
      if (n.feu > 0) { n.feu -= dt; n.shake = .1; const v = n.sp; harm(n, dt * 13); if (n.sp < 0 && v >= 0) { S.brules++; n.feu = 0; S.fx('brule', n.x, n.y); } else if (wet(n.x, n.y) > .3) n.feu = 0; }
      if (n.sp === 2 && n.lnk) disc(n.x, n.y, reach(n), (k, w) => { if (S.tox[k] > 0) S.tox[k] = max(0, S.tox[k] - dt * .09 * pow(n)); });
    }
  }
  function growth(dt) {
    let len = 0; const sp = 2.4 * (1 + .1 * LV(1)) / STEP, ak = 1 + .45 * S.dons[1];
    for (const r of S.roots) {
      if (!r.on) continue;
      if (!r.alive) { r.w += dt; if (r.w > WITHER) { S.fx('die', r.x[r.n >> 1], r.y[r.n >> 1]); kill(r); } continue; }
      len += r.g * STEP;
      if (r.g < r.n - 1) {
        const i = min(r.n - 1, floor(r.g) + 1), k = S.m.cell(r.x[i], r.y[i]), t = k < 0 ? 0 : S.m.ter[k]; let v = sp; if (t === Q.BLD) v *= S.dons[11] ? .6 : .34; if (t === Q.CANAL) v *= .7;
        r.g = min(r.n - 1, r.g + v * dt); if (r.g >= r.n - 1) { dirty = true; if (r.end) { const e = r.end; if (e.n) link(r, r.n - 1, null, 0, e.n); else if (e.r.on && e.r.id === e.id && e.i < e.r.n) link(r, r.n - 1, e.r, e.i, null); S.fx('join', r.x[r.n - 1], r.y[r.n - 1], e.n); } touchAll(r); r.end = null; }
      }
      const i = floor(rnd() * r.n); let a = 1; for (const n of S.N) if (n.sp === 2 && n.lnk && hypot(n.x - r.x[r.n >> 1], n.y - r.y[r.n >> 1]) < reach(n)) a += .85 * pow(n) * (1 + .24 * LV(5)); if (wet(r.x[r.n >> 1], r.y[r.n >> 1]) > .3 || wet(r.x[r.n - 1], r.y[r.n - 1]) > .3) a += 2;
      const o = stage(r.age); r.age += dt * a * ak * (S.season === 3 ? .6 : 1); if (stage(r.age) !== o) { r.rev++; if (stage(r.age) === 2) S.fx('old', r.x[r.n >> 1], r.y[r.n >> 1]); }
      if (i <= r.g) { const k = cellL(r.x[i], r.y[i]); if (k >= 0 && S.tox[k] > .4) { r.sick = min(1, r.sick + dt * 6); r.age -= dt * (S.tox[k] > .6 ? 6 * S.tox[k] : 1); if (r.age < -2) { cut(r, i); r.age = 0; } } else r.sick = max(0, r.sick - dt); }
    }
    S.len = len;
    // immeubles traverses
    for (const b of S.m.bld) b.sh = 0; const ck = dt / 15;
    for (const r of S.roots) if (r.on && r.alive) { let lb = -1; for (let i = 0, g = min(r.n - 1, floor(r.g)); i <= g; i++) { const k = S.m.cell(r.x[i], r.y[i]); if (k >= 0 && S.m.ter[k] === Q.BLD) { const b = S.m.ref[k]; if (b !== lb) { lb = b; S.m.bld[b].sh = max(S.m.bld[b].sh, [1, 1.7, 2.6][stage(r.age)]); } } } }
    for (const b of S.m.bld) if (b.sh > 0 && !b.dead) { b.crack += ck * b.sh / b.hard * (S.dons[11] ? 1.5 : 1); if (b.crack >= 1) collapse(b); }
  }
  /* une racine qui longe une source ou une parcelle s'y accroche d'elle-meme */
  function touchAll(r) { for (const n of S.N) if ((n.k === 'eau' || n.k === 'terre' || n.k === 'vanne' || n.k === 'lampe' && !n.dead) && !(r.end && r.end.n === n) && !S.links.some(l => l.r === r && l.n === n)) for (let i = 1; i < r.n; i++) if (hypot(r.x[i] - n.x, r.y[i] - n.y) < n.r + .08) { link(r, i, null, 0, n); break; } }
  function hearts(dt) {
    for (const n of S.N) {
      if (n.k !== 'coeur' || n.dead || n.asleep) continue; if (!seen(n.x, n.y, -.4)) { continue; }
      if (S.q.ann && !S.zen) { const c = cerne(n) ? 0 : 1; if (c !== n.arm) { n.arm = c; S.fx(c ? 'remure' : 'demure', n.x, n.y, n); } if (n.arm && n.att > 0 && !n.dit) { n.dit = 1; S.fx('mure', n.x, n.y); } }
      const atk = n.arm ? 0 : n.att + (S.q.ann ? 3 : 0); if (atk > 0 && !S.zen) { n.hp -= dt * atk * (1 + .5 * S.dons[14]) * (S.ev && S.ev.k === 8 ? 1.8 : 1); if (n.hp < n.mhp * .5 && !n.rip) { n.rip = 1; S.fx('riposte', n.x, n.y); const w = [0, S.q.mix[1] ? 1 : 0, 0, S.q.mix[2] ? 2 : 0], c = S.q === QRT[0] ? 2 : S.season < 1 ? 2 : 3 + (S.season > 1 ? 1 : 0); for (let i = 0; i < c; i++) { const m = spawn(w[i], n); if (m) m.blind = i * .9; } }
        if (n.hp <= 0) { if (n.big && S.q.zen) { beginZen(n); return; } breakHeart(n); return; } } else if (!S.zen && n.hp < n.mhp) n.hp = min(n.mhp, n.hp + dt * .8);
      n.t -= dt * (S.q.ann && !n.arm ? .5 : 1) * (S.noire ? 1.3 : 1) * (1 + min(.5, n.att * .16)) * (S.ev && S.ev.k === 8 ? 0 : 1);
      if (n.t <= 0) {
        n.t = S.q.every * [1, .82, .68, .6][S.season] * (.85 + rnd() * .3) / S.hard * (S.q.hearts > 1 ? 1.3 : 1) * (1 - .18 * S.heartsDead); const x = S.q.mix; let w = 0; for (let i = 0; i < 4; i++) w += x[i] * mw(i); let r = rnd() * w, ty = 0; for (; ty < 3; ty++) { r -= x[ty] * mw(ty); if (r < 0) break; } if (!x[ty]) ty = 0; spawn(ty, n); if (S.season >= 2 && rnd() < .3) spawn(0, n);
      }
    }
  }
  const mw = i => S.season === 0 ? (i === 0 ? 1 : i === 1 ? .35 : 0) : 1;
  /* la voie ferree */
  function trainStep(dt) {
    const t = S.train; if (!t || t.dead) return; t.t -= dt; if (!t.on && t.t < 5 && !t.warn) { t.warn = 1; S.fx('bell', 0, 0); }
    if (!t.on && t.t <= 0) { t.on = 1; t.x = -13; t.px = -13; t.warn = 0; S.fx('train', 0, 0); }
    if (!t.on) return; t.px = t.x; t.x += dt * 9;
    for (const r of S.roots) { if (!r.on) continue; for (let i = 1, g = min(r.n - 1, floor(r.g)); i <= g; i++) if ((r.y[i - 1] - t.y) * (r.y[i] - t.y) <= 0 && r.x[i] > t.px - .1 && r.x[i] <= t.x + .1) { if (r.age >= OLD && r.alive) { t.dead = 1; S.trainD = 1; t.on = 1; S.sap = min(S.cap, S.sap + 60); S.stopTrain = 1; S.fx('derail', t.x, t.y); S.wild.push({ x: t.x - 1.5, y: t.y, r: 2.6, t: 0, v: .6 }); return; } cut(r, i); break; } }
    if (t.x > 24) { t.on = 0; t.t = 27; }
  }
  /* l'enfant arrose la racine la plus jeune : elle devient ancienne */
  function kidStep(dt) {
    const k = S.kid; if (!k) return; k.t += dt;
    if (!k.r) { let b = null; for (const r of S.roots) if (r.on && r.alive && r.age < OLD && r.n > 5 && seen(r.x[r.n >> 1], r.y[r.n >> 1], -.5) && (!b || r.n > b.n)) b = r; if (!b) { S.kid = null; return; } k.r = b; k.id = b.id; k.x = b.x[b.n >> 1] + .3; k.y = b.y[b.n >> 1] - .25; }
    if (k.t > 5 && !k.ok) { k.ok = 1; if (k.r.on && k.r.id === k.id) { k.r.age = OLD + 5; k.r.rev++; S.fx('old', k.x, k.y); S.fx('kid', k.x, k.y); } S.sap = min(S.cap, S.sap + 25); } if (k.t > 11) S.kid = null;
  }
  /* la fin : la derniere machine ne cede pas a la force. Il faut lever le doigt et attendre. */
  function beginZen(n) { S.zen = 1; S.zt = 0; S.zn = n; n.hp = 1; S.season = 3; S.ts = 0; S.ev = null; S.evs.length = 0; S.fx('zen', n.x, n.y); for (let i = 0; i < 5; i++) spawn([0, 1, 0, 2, 0][i], n); for (const m of S.mob) if (!m.wreck) m.fuel = min(m.fuel, 7 + rnd() * 14); zoom(2); }
  function zen(dt, touching) {
    if (touching) { if (S.zt > .5) S.fx('zentouch', 0, 0); S.zt = max(0, S.zt - dt * 6); } else S.zt += dt; S.sap = max(S.sap, 30); S.mo.hp = max(S.mo.hp, S.mo.mhp * .3);
    if (S.zt > 22) { S.zen = 0; const n = S.zn; for (const m of S.mob) if (!m.wreck) { m.hp = 0; wreck(m); } n.dead = 1; n.at = S.t; S.heartsDead++; for (const o of S.N) if (o.k === 'coeur' && !o.dead) { o.dead = 1; o.at = S.t; S.heartsDead++; S.wild.push({ x: o.x, y: o.y, r: 6, t: 0, v: 2 }); } S.wild.push({ x: n.x, y: n.y, r: 26, t: 0, v: 3.4 }); S.fx('heart', n.x, n.y, n); S.fx('spring', 0, 0); S.last = 8; S.season = 0; S.ts = -999; S.tox.fill(0); }
  }

  /* ------------------------------------------------------------ saison 2 : vannes et crue */
  const CRUE = 2.3, FR = 3.3;
  function wet(x, y) {
    let w = 0; const f = S.flood; if (f) { const d = hypot(x - f.x, y - f.y); if (d < FR) w = f.k * min(1, (FR - d) * 1.6); }
    const c = S.crue; if (c && c.k > 0) { const d = abs(y - S.m.Y[S.m.sp]); if (d < CRUE) w = max(w, c.k * min(1, (CRUE - d) * 1.6)); } return w;
  }
  function ouvre(n) { if (n.k !== 'vanne' || !n.lnk || n.cd > 0 || S.over || S.zen) return false; n.cd = 27; S.flood = { x: n.x, y: n.y, t: 0, k: 0 }; S.fx('vanne', n.x, n.y); return true; }
  function eaux(dt) {
    const f = S.flood, c = S.crue; if (f) { f.t += dt; f.k = min(1, f.t / 1.4, (10.5 - f.t) / 2.2); if (f.t > 10.5) S.flood = null; else { disc(f.x, f.y, FR, (k, w) => { if (S.tox[k] > 0) S.tox[k] = max(0, S.tox[k] - dt * .16 * f.k * min(1, w * 3)); }); } }
    if (c && !S.zen && S.season < 3) { c.t -= dt; if (c.on) { c.k = min(1, (11 - c.t) / 1.6, c.t / 2.4); if (c.t <= 0) { c.on = 0; c.k = 0; c.t = 40 + rnd() * 12; } } else { c.k = 0; if (c.t < 6 && !c.av) { c.av = 1; S.fx('monte', 0, 0); } if (c.t <= 0) { c.on = 1; c.av = 0; c.t = 11; S.fx('crue', 0, 0); } } } else if (c) c.k = 0;
    for (const n of S.N) if (n.cd > 0) n.cd -= dt;
  }
  function fioul() { let s = 0; for (let i = 0; i < S.tox.length; i++) if (S.tox[i] > .3) s++; return s; }

  /* ------------------------------------------------------------ saison 3 : le feu remonte les racines comme une meche */
  const bois = r => r.on && r.alive && r.g > 9;
  function abri(x, y) { if (wet(x, y) > .3) return true; for (const n of S.N) if (n.sp === 1 && n.lnk && n.age > 5 && !(n.feu > 0) && hypot(n.x - x, n.y - y) < reach(n) * .62) return true; return false; }
  /* retourne une racine : le debut devient la fin */
  function flip(r) { const n = r.n; for (let i = 0, j = n - 1; i < j; i++, j--) { let t = r.x[i]; r.x[i] = r.x[j]; r.x[j] = t; t = r.y[i]; r.y[i] = r.y[j]; r.y[j] = t; } for (const l of S.links) { if (l.r === r) l.i = n - 1 - l.i; if (l.r2 === r) l.i2 = n - 1 - l.i2; } r.d0 = n - 1 - r.d0; r.rev++; }
  function feu(r, i) {
    if (!r.on || S.fires.length > 9) return false; const g = min(r.n - 1, floor(r.g)); if (r.g < r.n - 1) { r.n = g + 1; r.end = null; } let up = null, bas = null; i = clamp(i, 1, g - 1); if (g < 3) return false;
    if (r.d0 <= i) { bas = cut(r, i, true); up = r.on ? r : null; } else { up = cut(r, i, true); bas = r.on ? r : null; if (up) flip(up); if (bas) flip(bas); }
    if (up) S.fires.push({ r: up, id: up.id, p: up.n - 1, bas: 0, x: up.x[up.n - 1], y: up.y[up.n - 1], t: 0 });
    if (bas) S.fires.push({ r: bas, id: bas.id, p: 0, bas: 1, x: bas.x[0], y: bas.y[0], t: 0 });
    dirty = true; return !!up;
  }
  /* depart de feu : pres d'un point donne, ou n'importe ou loin du tronc */
  function allume(x, y, rad) {
    let b = null, bi = 0, bd = 1e9; const nb = S.fires.reduce((a, f) => a + (f.bas ? 0 : 1), 0); if (nb > 2 || S.season === 3 || (S.ev && S.ev.k === 0)) return false;
    for (const r of S.roots) if (bois(r) && !S.fires.some(f => f.r === r)) { const g = min(r.n - 1, floor(r.g)); for (let k = 0; k < (x === undefined ? 1 : 99); k++) { const i = x === undefined ? 3 + rnd() * (g - 5) | 0 : k * 2 + 2; if (i > g - 2) break; const px = r.x[i], py = r.y[i]; if (hypot(px - S.mo.x, py - S.mo.y) < 3.6 || abri(px, py) || !seen(px, py, -.4)) continue; const d = x === undefined ? rnd() : hypot(px - x, py - y); if (d < bd && (x === undefined || d < rad)) { bd = d; b = r; bi = i; } } }
    if (!b) return false; const fx_ = b.x[bi], fy = b.y[bi]; if (!feu(b, bi)) return false; S.fx('feu', fx_, fy); return true;
  }
  function eteint(f, sec) { const i = S.fires.indexOf(f); if (i >= 0) S.fires.splice(i, 1); if (!f.bas && !sec) { S.eteints++; S.fx('eteint', f.x, f.y); } }
  function tranche(x, y, rad) {
    let b = null, bi = 0, bd = rad; for (const f of S.fires) if (!f.bas && f.r.on && f.r.id === f.id) for (let i = 0; i <= f.p; i++) { const d = hypot(f.r.x[i] - x, f.r.y[i] - y); if (d < bd) { bd = d; b = f; bi = i; } }
    if (!b) return false; const r = b.r; bi = clamp(min(bi, floor(b.p) - 3), 1, 999); if (b.p < 4) { eteint(b); return true; }
    const q = cut(r, bi, false); if (q) { b.r = q; b.id = q.id; b.p -= bi + 1; b.coupe = 1; } else eteint(b); S.fx('tranche', x, y); return true;
  }
  function feux(dt) {
    if (S.q.feu && S.season < 3 && !S.zen && !(S.last > 0)) { S.fireT -= dt; if (S.fireT <= 0) S.fireT = allume() ? S.q.feu * [1, .85, .9][S.season] * (.8 + rnd() * .4) : 4; }
    for (let k = S.fires.length - 1; k >= 0; k--) {
      const f = S.fires[k], r = f.r; f.t += dt; if (!f || !r.on || r.id !== f.id) { S.fires.splice(k, 1); continue; }
      const v = dt / STEP * (S.q.vent ? 1.15 : .8) * (r.age > OLD ? .7 : 1);
      if (f.bas) { f.p += v * 2; const i = min(r.n - 1, floor(f.p)); f.x = r.x[i]; f.y = r.y[i]; brul(f.x, f.y); if (f.p >= r.n - 1 || abri(f.x, f.y)) { if (f.p >= r.n - 1) kill(r); S.fires.splice(k, 1); } continue; }
      f.p -= v; const i = max(0, floor(f.p)); f.x = r.x[i]; f.y = r.y[i]; if (!f.coupe && abri(f.x, f.y)) { eteint(f); continue; } brul(f.x, f.y);
      if (i < r.n - 1) { r.n = i + 1; r.g = min(r.g, r.n - 1); r.end = null; r.rev++; dirty = true;
        for (let j = S.links.length - 1; j >= 0; j--) { const l = S.links[j]; if ((l.r === r && l.i >= r.n) || (l.r2 === r && l.i2 >= r.n)) { if (l.r === r && l.n && l.n.sp >= 0) l.n.feu = max(l.n.feu, 4); S.links.splice(j, 1); } } }
      if (r.n <= 2) {                                                              // bout de la racine : le feu passe a celle qui la nourrit
        let p = null, pi = 0, n = null; for (const l of S.links) if (l.r === r) { if (l.r2 && l.r2.on) { p = l.r2; pi = l.i2; } if (l.n) n = l.n; } for (const l of S.links) if (l.r2 === r && l.r.on && l.r.alive && !p && l.r.d0 !== l.i) { p = l.r; pi = l.i; }
        kill(r); S.fires.splice(k, 1); if (f.coupe) { S.eteints++; S.fx('eteint', f.x, f.y); continue; }
        if (n && n.k === 'mere') { harm(n, 24 * (1 - .08 * LV(2))); S.fx('brulemere', n.x, n.y); } else if (n && n.sp >= 0) n.feu = 5; else if (p) { if (p.n - 1 - pi < 2 || abs(pi - p.d0) < 2) { const q = clamp(pi, 1, p.n - 2); if (p.g > 3) feu(p, q); } else feu(p, pi); }
      }
    }
  }
  function brul(x, y) { disc(x, y, .55, k => { S.life[k] *= .93; }); }

  /* ------------------------------------------------------------ saison 4 : la nuit, les lampadaires */
  const LR = 2.5; function lumAt(x, y) { const k = cellL(x, y); return k < 0 ? 0 : S.lum[k]; }
  function relum() { S.lum.fill(0); for (const n of S.N) if (n.k === 'lampe' && !n.dead) disc(n.x, n.y, LR, (k, w) => { S.lum[k] = min(1, S.lum[k] + min(1, w * 1.7)); }); S.lumV++; }
  function couche(n) { n.dead = 1; n.at = S.t; S.couches++; S.sap = min(S.cap, S.sap + 14); relum(); S.fx('couche', n.x, n.y, n); }
  function nuits(dt) {
    if (S.q.lamp) for (const n of S.N) if (n.k === 'lampe' && n.lnk && !n.dead) { n.hp -= dt / 5; n.shake = .2; if (n.hp <= 0) couche(n); } else if (n.k === 'lampe' && !n.dead) n.hp = min(1, n.hp + dt * .1);
    if (!S.q.nuit) return; if (!S.zen) { S.nt -= dt; if (S.nt <= 0) { S.noire = !S.noire; S.nt = S.q.nuit[S.noire ? 1 : 0] + (S.noire && S.season === 3 ? 6 : 0); S.fx(S.noire ? 'nuit' : 'jour', 0, 0); if (!S.noire && S.season < 3) for (const n of S.N) if (n.k === 'coeur' && !n.dead && seen(n.x, n.y, -.4)) for (let i = 0; i < (S.season ? 2 : 1); i++) { const m = spawn(i, n); if (m) { m.as = 0; m.hp = m.mhp *= 1.5; } } } } else S.noire = false;         /* a l'aube, chaque moteur fait une sortie vers le tronc */
    S.nuit = clamp(S.nuit + (S.noire ? dt : -dt) / 2.5, 0, 1);
  }

  /* ------------------------------------------------------------ saison 5 : les anneaux. Tout ce que des racines entourent entierement */
  const MU = new Uint8Array(GW * GH), PI2 = new Int16Array(GW * GH), RI = new Uint8Array(GW * GH), ringAt = (x, y) => { const k = cellL(x, y); return k >= 0 && S.ring[k] > 0; };
  /* une racine d'approche peut traverser l'anneau : on sonde huit points autour du moteur, il en faut six */
  const cerne = n => { let k = ringAt(n.x, n.y) ? 2 : 0; for (let i = 0; i < 8; i++) if (ringAt(n.x + Math.cos(i * .785 + .3) * .95, n.y + Math.sin(i * .785 + .3) * .95)) k++; return k > 5; };
  function anneaux() {
    MU.fill(0); const cx = x => (x - LX0) / LW * GW, cy = y => (y - LY0) / LH * GH;
    for (const r of S.roots) if (r.on && r.alive) { let a = 0, b = 0; for (let i = 0, g = min(r.n - 1, floor(r.g)); i <= g; i++) { const u = cx(vx(r.x[i], r.y[i])), v = cy(vy(r.x[i], r.y[i])); if (i) for (let k = 1; k <= 3; k++) { const p = a + (u - a) * k / 3 | 0, q = b + (v - b) * k / 3 | 0; if (p >= 0 && q >= 0 && p < GW && q < GH) MU[q * GW + p] = 1; } else if (u >= 0 && v >= 0 && u < GW && v < GH) MU[(v | 0) * GW + (u | 0)] = 1; a = u; b = v; } }
    let h = 0, e = 0; const push = k => { if (!MU[k]) { MU[k] = 2; PI2[e++] = k; } }, emplit = () => { while (h < e) { const k = PI2[h++], x = k % GW; if (x > 0) push(k - 1); if (x < GW - 1) push(k + 1); if (k >= GW) push(k - GW); if (k < GW * GH - GW) push(k + GW); } };
    for (let i = 0; i < GW; i++) { push(i); push((GH - 1) * GW + i); } for (let j = 0; j < GH; j++) { push(j * GW); push(j * GW + GW - 1); } emplit(); RI.fill(0);
    let n = 0, neuf = 0, sx = 0, sy = 0; for (let k = 0; k < MU.length; k++) if (!MU[k]) { h = e = 0; push(k); emplit(); if (e < 26) continue; n++; let f = 0; for (let j = 0; j < e; j++) { const c = PI2[j]; RI[c] = 1; if (!S.ring[c]) { f++; sx += c % GW; sy += c / GW | 0; } } if (f > 24) neuf += f; }
    S.ring.set(RI); S.ringN = n;
    if (neuf) { const a = LX0 + sx / neuf / GW * LW, b = LY0 + sy / neuf / GH * LH; S.anneaux++; S.sap = min(S.cap, S.sap + min(30, 8 + neuf * .05)); S.fx('anneau', wx(a, b), wy(a, b)); }
  }

  /* ------------------------------------------------------------ objectif de la troisieme feuille */
  function but() { const b = S.q.but; if (!b) return [S.green * 100, 60]; const k = b[0]; let v = 0; if (k === 'vert') v = S.green * 100; else if (k === 'arbres') { for (const n of S.N) if (n.sp >= 0) v++; } else if (k === 'anc') { for (const r of S.roots) if (r.on && r.alive && r.age >= OLD && r.n > 5) v++; } else if (k === 'noy') v = S.noy; else if (k === 'eteint') v = S.eteints; else if (k === 'brule') v = S.brules; else if (k === 'lamp') v = S.couches; else if (k === 'train') v = S.trainD; else if (k === 'ann') v = S.anneaux; else if (k === 'fioul') v = S.tox0 ? 100 * (1 - fioul() / S.tox0) : 100; return [v, b[1]]; }
  const butOk = () => { const [v, n] = but(); return S.q.but && S.q.but[0] === 'brule' ? v <= n : S.q.but && S.q.but[0] === 'fioul' ? v >= 97 : v >= n; };
  return Object.assign(S, { wet, ouvre, allume, tranche, feu, lumAt, ringAt, but, butOk, CRUE, FR, DT, STEP, MAXP, WOOD, OLD, WITHER, P, start, step, grab, begin, drag, commit, cancel: () => { from = null; P.n = 0; }, plan, mend, mendCost, plant, plantCost, feed, feedCost, cast, choose, stage, pow, reach, lifeAt, terAt, seen, finish, event, cut, spawn, bossOf, zoom, get from() { return from; }, dirtyNet: () => { dirty = true; }, LV });
})();
if (typeof module !== 'undefined') globalThis.Sim = Sim;
