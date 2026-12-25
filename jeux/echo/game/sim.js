'use strict';
/* Écho - simulation pure : pas fixe (60 Hz), hasard à graine, aucune allocation pendant une salle.
   Ni affichage ni horloge ici : la même graine et les mêmes gestes donnent toujours la même partie.
   Repère : x de -HX à HX, y de -HY (bas) à HY (haut). */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'), { VAG: 0, PLA: 1, LEU: 2, GAR: 3, CHA: 4, CRO: 5, ORA: 6, MIR: 7, VOL: 8, BOSS: 9, MNUIT: 1, MREB: 2, MCOURT: 3, MDOUB: 4, MOR: 5, MGEANT: 6, MSOUV: 7, GRO: 0, CRA: 1, GAD: 2, BEL: 3, BOU: 4, MOR_: 5, TIS: 6, THI: 7, BET: 8, TOT: 9, REG: 10, B1: 11, B2: 12, B3: 13, B4: 14, B5: 15 });

const S = (() => {
  const HX = 4.8, HY = 9, PI = Math.PI, TAU = PI * 2;
  const { sin, cos, abs, min, max, atan2, sqrt, floor, hypot } = Math;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
  const turn = (a, b, m) => a + clamp(wrap(b - a), -m, m);

  /* ------------------------------------------------------------ hasard à graine */
  let sd = 1;
  const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd(), ri = n => rnd() * n | 0;

  /* ------------------------------------------------------------ événements pour le son et les effets */
  const EVN = 256, ev = { n: 0, t: new Uint8Array(EVN), x: new Float32Array(EVN), y: new Float32Array(EVN), a: new Float32Array(EVN), b: new Float32Array(EVN) };
  const E_SHOT = 1, E_HIT = 2, E_BLOCK = 3, E_KILL = 4, E_HURT = 5, E_BREAK = 6, E_LOOP = 7, E_BOOM = 8, E_FAULT = 9, E_PLATE = 10, E_STEP = 11, E_CLEAR = 12, E_GOLD = 13, E_PEARL = 14, E_HEAL = 15, E_WEAP = 16, E_CHAIN = 17, E_NOVA = 18, E_WARN = 19, E_BSHOT = 20, E_VASE = 21, E_GUARD = 22, E_SPAWN = 23, E_PHASE = 24, E_DEAD = 25, E_LINK = 26, E_EAT = 27, E_OPEN = 28, E_CALL = 29, E_REV = 30, E_THERM = 31;
  function emit(t, x, y, a = 0, b = 0) { const i = ev.n; if (i >= EVN) return; ev.t[i] = t; ev.x[i] = x; ev.y[i] = y; ev.a[i] = a; ev.b[i] = b; ev.n++; }

  /* ------------------------------------------------------------ réserves */
  const mkRec = () => ({ x: new Float32Array(LOOP), y: new Float32Array(LOOP), w: new Uint8Array(LOOP), ft: new Int16Array(4), fn: 0, len: LOOP });
  const NB = 22, body = []; for (let i = 0; i < NB; i++) body.push({ on: false, i, x: 0, y: 0, px: 0, py: 0, dir: PI / 2, hp: 0, max: 1, broken: false, cool: 0, inv: 0, rec: null, rev: false, mir: false, mem: false, n: 0, w: 0, tk: 0, uni: 0, fl: 0, aim: PI / 2, gone: 0, gift: 0 });
  const recs = []; for (let i = 0; i < 9; i++) recs.push(mkRec());
  const cur = { r: recs[0] }, H = body[0];
  const NE = 46, foe = []; for (let i = 0; i < NE; i++) foe.push({ on: false, t: 0, F: null, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, dir: 0, sh: 0, hp: 0, max: 1, r: .4, sp: 0, st: 0, tm: 0, cd: 0, k: 0, big: 1, burn: 0, bt: 0, slow: 0, slt: 0, imm: 0, ls: -1, lt: 0, hitT: 0, stun: 0, tgt: 0, rt: 0, thc: 0, open: 0, down: 0, ax: 0, ay: 0, rec: null, tk: 0, nf: 0, ph: 0, kx: 0, ky: 0, id: 0, av: 0, nt: 0, k2: 0 });
  const NS = 170, shot = []; for (let i = 0; i < NS; i++) shot.push({ on: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, d: 0, own: 0, w: 0, life: 0, pc: 0, bn: 0, last: -1, l2: -1, back: false, r: .2 });
  const NO = 170, orb = []; for (let i = 0; i < NO; i++) orb.push({ on: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: .2, d: 10, life: 0, k: 0 });
  const NZ = 48, haz = []; for (let i = 0; i < NZ; i++) haz.push({ on: false, x: 0, y: 0, r: 1, tele: 0, t0: 1, d: 0, k: 0 });
  const NL = 10, beam = []; for (let i = 0; i < NL; i++) beam.push({ on: false, x: 0, y: 0, a: 0, va: 0, vx: 0, vy: 0, len: 10, w: .4, tele: 0, life: 0, d: 14, own: 0 });
  const NK = 70, pick = []; for (let i = 0; i < NK; i++) pick.push({ on: false, t: 0, x: 0, y: 0, k: 0, life: 0, age: 0 });
  const obs = []; for (let i = 0; i < 10; i++) obs.push({ on: false, t: 0, x: 0, y: 0, hw: .6, hh: .6 });
  const plate = []; for (let i = 0; i < 4; i++) plate.push({ on: false, x: 0, y: 0, down: false, was: false });
  const door = []; for (let i = 0; i < 2; i++) door.push({ on: false, x: 0, y: HY - .7, t: 0, mod: 0, bonus: 0, boss: false });
  const regRec = [mkRec(), mkRec(), mkRec(), mkRec()];
  let mem = [];                                               // boucles d'autres parties, fournies par le jeu

  const R = { type: 0, mod: 0, bonus: 0, phase: 0, t: 0, tick: 0, len: LOOP, loops: 0, round: 0, rounds: 0, prog: 0, need: 1, wave: 0, waves: 0, left: 0, budget: 0, heart: 100, hx: 0, hy: 0, sx: 0, sy: 0, dx: 0, dy: 0, link: 0, rng: 3.4, boss: null, boss2: null, fail: false, swT: 0, time: 0, got: 0, obj: 0, end: 0, hitN: 0, night: 0, wait: 0, fin: 0, chain: new Int8Array(NB), pat: [], finT: 0, nm: 0, lk: -1, bk: -1 };
  const G = { ch: 0, room: 0, p: new Int8Array(NP), up: new Int8Array(9), gold: 0, kills: 0, w: 0, over: false, win: false, rev: false, endless: false, depth: 0, prev: -1, seed: 1, tut: false, hits: 0, loops: 0, broke: 0, soin: 0, guard: 0, shots: 0, fus: 0 };
  const input = { x: 0, y: 0 };                               // déplacement restant demandé par le doigt

  /* ------------------------------------------------------------ valeurs dérivées des améliorations */
  const P = k => G.p[k], has = (a, b) => G.p[a] > 0 && G.p[b] > 0;
  const D = { max: 100, spd: 5.3, heal: .1, dmg: 1, cad: 1, eDmg: .45, eHp: 30, nE: 2 };
  function derive() {
    const u = G.up;
    D.max = 100 + 20 * u[0]; D.spd = 5.3 * (1 + .05 * u[1]) * (1 + .12 * P(PW.elan)); D.heal = u[2] > 4 ? .3 : .1 + .04 * u[2];
    D.dmg = (1 + .15 * u[3]) * (1 + .2 * P(PW.force)) * (u[5] > 3 ? 1.15 : 1); D.cad = (1 + .08 * u[4]) * (1 + .15 * P(PW.cad));
    D.eDmg = has(PW.unis, PW.crois) ? 1 : .45 + .11 * u[7]; D.eHp = 30 + 16 * u[8]; D.nE = min(7, 2 + u[6] + P(PW.plus));
    G.fus = 0; for (let i = 0; i < FUS.length; i++) if (has(FUS[i].a, FUS[i].b)) G.fus |= 1 << i;
    H.max = D.max;
  }
  const lvl = () => G.endless ? G.depth * .16 : [0, 1, 1.95, 2.8, 3.5][G.ch] + G.room * .1;                       // difficulté continue
  const hpMul = () => { const l = lvl(); return (1 + .42 * l + .06 * l * l) * (G.endless ? 1 + G.depth * .02 : 1); };
  const dmMul = () => 1 + .14 * lvl();

  /* ------------------------------------------------------------ géométrie */
  function solid(o, r) {                                      // repousse un corps hors des murs et obstacles
    o.x = clamp(o.x, -HX + r, HX - r); o.y = clamp(o.y, -HY + r, HY - r);
    for (let i = 0; i < obs.length; i++) {
      const b = obs[i]; if (!b.on) continue;
      if (b.t === 0) { const dx = o.x - b.x, dy = o.y - b.y, d = hypot(dx, dy), m = b.hw + r; if (d < m) { const k = d > .001 ? m / d : 1; o.x = b.x + (d > .001 ? dx : m) * k; o.y = b.y + dy * k; } }
      else {
        const nx = clamp(o.x, b.x - b.hw, b.x + b.hw), ny = clamp(o.y, b.y - b.hh, b.y + b.hh), dx = o.x - nx, dy = o.y - ny, d = hypot(dx, dy);
        if (d < .0001) { const px = b.hw - abs(o.x - b.x), py = b.hh - abs(o.y - b.y); if (px < py) o.x = b.x + (o.x < b.x ? -1 : 1) * (b.hw + r); else o.y = b.y + (o.y < b.y ? -1 : 1) * (b.hh + r); }
        else if (d < r) { o.x = nx + dx / d * r; o.y = ny + dy / d * r; }
      }
    }
  }
  function inObs(x, y, r) { for (let i = 0; i < obs.length; i++) { const b = obs[i]; if (!b.on) continue; if (b.t === 0 ? hypot(x - b.x, y - b.y) < b.hw + r : abs(x - b.x) < b.hw + r && abs(y - b.y) < b.hh + r) return true; } return false; }
  function sees(x, y, u, v) {                                 // ligne de vue
    const dx = u - x, dy = v - y, L = dx * dx + dy * dy || 1;
    for (let i = 0; i < obs.length; i++) { const b = obs[i]; if (!b.on) continue;
      if (b.t === 0) { const t = clamp(((b.x - x) * dx + (b.y - y) * dy) / L, 0, 1); if (hypot(x + dx * t - b.x, y + dy * t - b.y) < b.hw) return false; }
      else { let t0 = 0, t1 = 1; const ax = (b.x - b.hw - x) / (dx || 1e-6), bx = (b.x + b.hw - x) / (dx || 1e-6), ay = (b.y - b.hh - y) / (dy || 1e-6), by = (b.y + b.hh - y) / (dy || 1e-6);
        t0 = max(t0, min(ax, bx), min(ay, by)); t1 = min(t1, max(ax, bx), max(ay, by)); if (t0 < t1) return false; } }
    return true;
  }
  const WP = { x: 0, y: 0 };
  function via(x, y, tx, ty, r) {                              // point de passage : contourne le premier obstacle qui bloque
    WP.x = tx; WP.y = ty; let nb = null, nd = 1e9;
    for (let i = 0; i < obs.length; i++) { const b = obs[i]; if (!b.on) continue; const w = b.hw + r * .8, h = b.hh + r * .8, d = hypot(b.x - x, b.y - y); if (d < nd && cross(x, y, tx, ty, b.x, b.y, w, h)) { nd = d; nb = b; } }
    if (!nb) return false;
    const w = nb.hw + r + .12, h = nb.hh + r + .12; let bd = 1e9;
    for (let k = 0; k < 4; k++) { const cx = nb.x + (k & 1 ? w : -w), cy = nb.y + (k & 2 ? h : -h); if (abs(cx) > HX - r * .9 || cross(x, y, cx, cy, nb.x, nb.y, nb.hw + r * .75, nb.hh + r * .75)) continue; const d = hypot(cx - x, cy - y) + hypot(tx - cx, ty - cy); if (d < bd) { bd = d; WP.x = cx; WP.y = cy; } }
    return true;
  }
  function cross(x, y, u, v, bx, by, w, h) { const dx = u - x || 1e-6, dy = v - y || 1e-6, ax = (bx - w - x) / dx, cx = (bx + w - x) / dx, ay = (by - h - y) / dy, cy = (by + h - y) / dy; return max(0, min(ax, cx), min(ay, cy)) < min(1, max(ax, cx), max(ay, cy)); }
  const segD = (px, py, x, y, u, v) => { const dx = u - x, dy = v - y, t = clamp(((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hypot(px - x - dx * t, py - y - dy * t); };
  const FP = { x: 0, y: 0 };
  function free(x0, x1, y0, y1, r, far) {                     // point libre, si possible loin du héros
    for (let i = 0; i < 40; i++) { FP.x = rr(x0, x1); FP.y = rr(y0, y1); if (inObs(FP.x, FP.y, r)) continue; if (far && hypot(FP.x - H.x, FP.y - H.y) < far * (1 - i / 60)) continue; return FP; }
    FP.x = 0; FP.y = 0; return FP;
  }
  const alive = b => b.on && !b.broken;
  function near(x, y) {                                       // corps le plus proche : les ennemis ne distinguent pas toi de tes échos
    let k = 0, bd = 1e9;
    for (let i = 0; i < NB; i++) { const b = body[i]; if (!alive(b) || b.mem) continue; const d = hypot(b.x - x, b.y - y); if (d < bd) { bd = d; k = i; } }
    return k;
  }
  let nearN = 0;
  function nearFoe(x, y, rg, skip, skip2, los) {
    let k = null, bd = rg;
    for (let i = 0; i < NE; i++) { const e = foe[i]; if (!e.on || e.sp > 0 || e.down > 0 || e.t === BET || i === skip || i === skip2) continue; let d = hypot(e.x - x, e.y - y) - e.r; if (e.t === B3 && !e.open) d += 3; if (e.imm > 0) d += 1.5; if (d < bd && (!los || sees(x, y, e.x, e.y))) { bd = d; k = e; nearN = i; } }
    return k;
  }

  /* ------------------------------------------------------------ création */
  function spawn(t, x, y, big) {
    for (let i = 0; i < NE; i++) { const e = foe[i]; if (e.on) continue;
      const F = FOE[t]; e.on = true; e.t = t; e.F = F; e.x = e.px = x; e.y = e.py = y; e.vx = e.vy = 0; e.big = big || 1; e.r = F.r * (big ? 1.7 : 1);
      e.max = e.hp = F.hp * hpMul() * (big ? 6 : 1) * (t >= B1 ? .86 : 1); e.sp = 45; e.st = 0; e.tm = 30 + ri(60); e.cd = 0; e.k = 0; e.burn = e.bt = e.slow = e.slt = e.imm = e.lt = e.hitT = e.stun = e.rt = e.thc = e.open = e.down = e.ph = e.k2 = e.nt = e.nf = e.ax = e.ay = 0; e.ls = -1; e.dir = e.sh = -PI / 2; e.kx = e.ky = 0; e.rec = null; e.tk = 0; e.id = i; e.av = rnd() < .5 ? -1 : 1; e.tgt = 0;
      emit(E_SPAWN, x, y, t); return e; }
    return null;
  }
  function spawnFar(t, big) { const f = free(-HX + .8, HX - .8, -HY + 1, HY - 1, .7, 4.6); return spawn(t, f.x, f.y, big); }
  function eb(x, y, a, sp, r, d, k) { for (let i = 0; i < NO; i++) { const b = orb[i]; if (b.on) continue; b.on = true; b.x = b.px = x; b.y = b.py = y; b.vx = cos(a) * sp; b.vy = sin(a) * sp; b.r = r; b.d = d; b.life = 420; b.k = k || 0; return b; } return null; }
  function hz(x, y, r, tele, d, k) { for (let i = 0; i < NZ; i++) { const h = haz[i]; if (h.on) continue; h.on = true; h.x = x; h.y = y; h.r = r; h.tele = h.t0 = tele; h.d = d; h.k = k; return h; } return null; }
  function bm(x, y, a, len, w, tele, life, d) { for (let i = 0; i < NL; i++) { const b = beam[i]; if (b.on) continue; b.on = true; b.x = x; b.y = y; b.a = a; b.va = b.vx = b.vy = b.own = 0; b.len = len; b.w = w; b.tele = tele; b.life = life; b.d = d; emit(E_WARN, x, y); return b; } return null; }
  function drop(t, x, y, k, life) { for (let i = 0; i < NK; i++) { const p = pick[i]; if (p.on) continue; p.on = true; p.t = t; p.x = clamp(x, -HX + .3, HX - .3); p.y = clamp(y, -HY + .3, HY - .3); p.k = k || 0; p.life = life || 0; p.age = 0; return p; } return null; }

  /* ------------------------------------------------------------ dégâts */
  function kill(e) {
    e.on = false; G.kills++; const g = e.F.g * (e.big > 1 ? 5 : 1); G.gold += g; emit(E_KILL, e.x, e.y, e.t, g);
    if (P(PW.soin) && ++G.soin >= 6) { G.soin = 0; heal(.03 * P(PW.soin) + .01); }
    if (e.t === BOU) for (let i = 0; i < 3; i++) { const s = spawn(GRO, e.x + cos(i * 2.1) * .5, e.y + sin(i * 2.1) * .5); if (s) { s.sp = 12; s.kx = cos(i * 2.1) * 5; s.ky = sin(i * 2.1) * 5; } }
    if (e.big > 1) for (let i = 0; i < 6; i++) drop(0, e.x + rr(-1, 1), e.y + rr(-1, 1), 2, 700);
    if (e.t >= B1) bossDown(e);
  }
  function heal(f) { if (H.hp <= 0) return; H.hp = min(D.max, H.hp + D.max * f); emit(E_HEAL, H.x, H.y); }
  function hurtFoe(e, d, own, kind) {                         // kind : 0 tir, 1 autre
    if (!e.on || e.sp > 0 || e.down > 0 || e.t === BET) return;
    if (P(PW.crois)) { if (e.lt > 0 && e.ls !== own && own >= 0) { d *= 1.1 + .25 * P(PW.crois); } }
    if (own >= 0) { if (e.lt <= 0 || e.ls !== own) { e.ls = own; } e.lt = 60; }
    if (e.imm > 0) d *= .2;
    if (e.t === B3 && !e.open) d = 0; if (e.t === B4) d *= e.open ? 1.9 : .22; if (e.t === B5 && e.st === 9) d = kind === 3 ? d : 0;
    if (kind === 0 && d > 0) {
      const f = P(PW.feu), v = P(PW.givre); if (f) { e.burn = 7 * f * D.dmg; e.bt = 170; } if (v) { e.slow = .15 + .15 * v; if (v > 2) e.slow = .55; e.slt = 120; }
      if (f && v && e.thc <= 0) { e.thc = 75; emit(E_THERM, e.x, e.y); e.hp -= 24 * D.dmg; blast(e.x, e.y, 1.7, 24 * D.dmg, -1, e.id); }
      const c = P(PW.foudre); if (c && ++G.shots % 5 === 0) { let a = e, s1 = e.id, s2 = -1; for (let i = 0; i < 3; i++) { const b = nearFoe(a.x, a.y, 4.2, s1, s2); if (!b) break; emit(E_CHAIN, a.x, a.y, b.x, b.y); s2 = s1; s1 = nearN; hurtFoe(b, 13 * c * D.dmg, -1, 1); a = b; } }
    }
    e.hp -= d; e.hitT = 6; if (d <= 0) emit(E_BLOCK, e.x, e.y); else if (kind !== 2) emit(E_HIT, e.x, e.y, d, own);
    if (e.t === THI && rnd() < .35) drop(0, e.x + rr(-.6, .6), e.y + rr(-.6, .6), 1, 500);
    if (e.hp <= 0) {
      if (e.t === B2) { e.down = LOOP; e.hp = 0; emit(E_BREAK, e.x, e.y, 9); const o = R.boss === e ? R.boss2 : R.boss; if (!o.on || o.down > 0) { e.down = o.down = 0; if (o.on) { o.hp = 0; o.on = false; G.gold += o.F.g; emit(E_KILL, o.x, o.y, o.t, o.F.g); } kill(e); } return; }
      if (e.t === B5) { if (e.st !== 9) finale(e); else e.hp = e.max * .03; return; }
      kill(e);
    }
  }
  function blast(x, y, r, d, own, skip) { for (let i = 0; i < NE; i++) { const e = foe[i]; if (e.on && i !== skip && e.sp <= 0 && hypot(e.x - x, e.y - y) < r + e.r) hurtFoe(e, d, own, 1); } }
  function hurtBody(b, d) {
    if (!alive(b) || b.inv > 0 || b.mem || R.phase !== 1) return false;
    if (b !== H) { b.inv = 24; b.hp -= d; b.fl = 8; if (b.hp <= 0) breakEcho(b); return true; }
    if (G.guard > 0) { G.guard--; b.inv = 45; emit(E_GUARD, b.x, b.y); return true; }
    d *= dmMul(); b.hp -= d; b.inv = 54; b.fl = 10; G.hits++; R.hitN++; emit(E_HURT, b.x, b.y, d);
    const r = cur.r; if (r.fn < 3 && (!r.fn || R.tick - r.ft[r.fn - 1] > 60)) r.ft[r.fn++] = R.tick;     // l'erreur est gravée dans la boucle
    if (b.hp <= 0) { if (G.up[2] > 4 && !G.rev) { G.rev = true; b.hp = D.max * .5; b.inv = 150; for (let i = 0; i < NO; i++) orb[i].on = false; blast(b.x, b.y, 4, 60 * D.dmg, 0, -1); emit(E_REV, b.x, b.y); } else { b.hp = 0; G.over = true; emit(E_DEAD, b.x, b.y); } }
    return true;
  }
  function breakEcho(b) {
    b.broken = true; b.gone = 0; G.broke++; emit(E_BREAK, b.x, b.y);
    const k = P(PW.bris); if (k) { blast(b.x, b.y, 2.4, 45 * k * D.dmg, b.i, -1); emit(E_NOVA, b.x, b.y, 2.4, 1); }
  }

  /* ------------------------------------------------------------ boucles et échos */
  function echoes() { let n = 0; for (let i = 1; i < 8; i++) if (body[i].on && !body[i].mir) n++; return n; }
  function setEcho(b, rec, mir, isMem) { b.on = true; b.rec = rec; b.mir = mir; b.mem = isMem; b.broken = false; b.max = b.hp = D.eHp * (mir ? .6 : 1); b.cool = 20; b.inv = 0; b.fl = 0; b.gone = 0; b.dir = PI / 2; place(b, 0); b.px = b.x; b.py = b.y; }
  const idx = (b, t) => { const l = b.rec.len; t = t % l; return R.mod === MREB ? l - 1 - t : t; };
  function place(b, t) { const k = idx(b, t); b.x = b.rec.x[k] * (b.mir ? -1 : 1); b.y = b.rec.y[k]; b.w = b.rec.w[k]; }
  function restart() {                                        // le temps recommence
    const r = cur.r; r.len = R.len; G.loops++; R.loops++;
    const cap = R.mod === MDOUB ? min(3, D.nE) : R.mod === MSOUV ? min(6, D.nE) : D.nE;
    // décale : 1 = le plus récent
    let last = null, n = 0; const list = QU; for (let i = 1; i < 8; i++) if (body[i].on && !body[i].mir && !body[i].gift) list[n++] = body[i].rec;
    if (n >= cap) { last = list[--n]; }
    for (let i = n; i > 0; i--) list[i] = list[i - 1]; list[0] = r; n++;
    for (let i = 1; i < 8; i++) if (body[i].gift) setEcho(body[i], body[i].rec, false, false); else body[i].on = false;
    for (let i = 0; i < n; i++) { setEcho(body[i + 1], list[i], false, false); body[i + 1].n = i; }
    if (R.mod === MDOUB) for (let i = 0; i < n && i + n + 1 < 8; i++) { setEcho(body[i + n + 1], list[i], true, false); body[i + n + 1].n = i; }
    let nr = last; if (!nr) for (const q of recs) { let used = false; for (let i = 0; i < n; i++) if (list[i] === q) used = true; if (!used) { nr = q; break; } }
    cur.r = nr; nr.fn = 0; R.tick = 0; G.guard = P(PW.garde);
    for (let i = 8; i < NB; i++) if (body[i].on) { body[i].broken = false; place(body[i], 0); body[i].px = body[i].x; body[i].py = body[i].y; }
    emit(E_LOOP, H.x, H.y, n);
    const c = P(PW.caril); if (c && R.phase === 1) { for (let i = 0; i < NB; i++) if (alive(body[i])) { blast(body[i].x, body[i].y, 2.8, (14 + 14 * c) * D.dmg * (i ? max(.6, D.eDmg) : 1), i, -1); emit(E_NOVA, body[i].x, body[i].y, 2.8, 0); } }
    if (has(PW.cica, PW.caril)) heal(.035);
    if (R.type === MIR || (R.type === BOSS && R.bk === 4)) regret(r);
  }
  const QU = new Array(10);
  function regret(r) {
    if (R.phase !== 1 || (R.boss && R.boss.st === 9)) return; let n = 0, fr = null;
    for (const e of foe) if (e.on && e.t === REG) { n++; e.tk = 0; }
    if (n >= (R.type === MIR ? 3 : 2) || (R.type === MIR && R.left <= n)) return;
    for (const q of regRec) { let u = false; for (const e of foe) if (e.on && e.rec === q) u = true; if (!u) { fr = q; break; } }
    if (!fr) return; fr.x.set(r.x); fr.y.set(r.y); fr.len = r.len; fr.fn = 0;
    const e = spawn(REG, fr.x[0], fr.y[0]); if (e) { e.rec = fr; e.sp = 40; e.tm = 60; }
  }

  /* ------------------------------------------------------------ attaque automatique */
  function fire(b, own) {
    if (b.cool > 0) { b.cool -= D.cad * (b.uni > 0 ? 1.1 + .4 * P(PW.unis) : 1) * (own >= 8 ? .8 : 1); return; }
    if (R.phase !== 1) return;
    const W = WEAP[b.w], e = nearFoe(b.x, b.y, W.rng, -1, -1, b.w !== 3);
    if (!e) return;
    b.cool += W.cd; const a = atan2(e.y - b.y, e.x - b.x), d = W.dmg * D.dmg * (own ? (own >= 8 ? .8 : D.eDmg) * (b.mir ? .5 : 1) : 1), m = P(PW.multi);
    b.aim = a; emit(E_SHOT, b.x, b.y, b.w, own);
    if (b.w === 3) {
      const r = W.rng * (1 + .22 * m); emit(E_NOVA, b.x, b.y, r, 2);
      for (let i = 0; i < NE; i++) { const f = foe[i]; if (!f.on || f.sp > 0 || hypot(f.x - b.x, f.y - b.y) > r + f.r) continue; if (shielded(f, b.x, b.y)) { emit(E_BLOCK, f.x, f.y); continue; } hurtFoe(f, d, own, 0); if (f.F.v && f.t < THI) { const q = atan2(f.y - b.y, f.x - b.x); f.kx += cos(q) * 3; f.ky += sin(q) * 3; } }
      return;
    }
    const n = 1 + m, sp = b.w === 1 ? .10 : .17;
    for (let i = 0; i < n; i++) shoot(b.x, b.y, a + (i - (n - 1) / 2) * sp, W, b.w, d * (n > 1 ? .78 : 1), own);
  }
  function shoot(x, y, a, W, w, d, own) {
    for (let i = 0; i < NS; i++) { const s = shot[i]; if (s.on) continue; s.on = true; s.x = s.px = x + cos(a) * .35; s.y = s.py = y + sin(a) * .35; s.vx = cos(a) * W.v; s.vy = sin(a) * W.v; s.d = d; s.own = own; s.w = w; s.life = w === 2 ? 70 : (W.rng + 1.2) / W.v * 60 | 0; s.pc = w ? 99 : P(PW.perce); s.bn = w === 0 ? P(PW.rico) : w === 1 ? 0 : 0; s.last = s.l2 = -1; s.back = false; s.r = w === 2 ? .42 : w === 1 ? .22 : .17; return s; }
    return null;
  }
  const shielded = (e, x, y) => (e.t === GAD || e.t === TOT || e.t === B1) && e.stun <= 0 && abs(wrap(atan2(y - e.y, x - e.x) - e.sh)) < (e.t === GAD ? 1.1 : 1.3);

  /* ------------------------------------------------------------ corps */
  function stepHero() {
    const b = H, sp = D.spd * DT; b.px = b.x; b.py = b.y;
    let ix = input.x, iy = input.y; const l = hypot(ix, iy);
    if (l > 1.6) { ix *= 1.6 / l; iy *= 1.6 / l; }
    const L = min(l, 1.6); let mx = 0, my = 0;
    if (L > .004) { const st = min(L * .34, sp); mx = ix / L * st; my = iy / L * st; }
    input.x = ix - mx; input.y = iy - my;
    b.x += mx; b.y += my; solid(b, .34);
    if (L > .03) b.dir = turn(b.dir, atan2(my, mx), .3);
    b.w = G.w; if (b.inv > 0) b.inv--; if (b.fl > 0) b.fl--;
    const r = cur.r; r.x[R.tick] = b.x; r.y[R.tick] = b.y; r.w[R.tick] = b.w;
  }
  function stepEcho(b) {
    b.px = b.x; b.py = b.y; if (b.inv > 0) b.inv--; if (b.fl > 0) b.fl--; if (b.broken) { b.gone++; return; }
    place(b, R.tick); const mx = b.x - b.px, my = b.y - b.py; if (mx * mx + my * my > 2e-5) b.dir = turn(b.dir, atan2(my, mx), .3);
    if (b.mem || R.phase !== 1) return;
    const r = b.rec; for (let k = 0; k < r.fn; k++) {         // une faille : l'erreur se rejoue, annoncée 0,8 s avant
      const f = R.mod === MREB ? r.len - 1 - r.ft[k] : r.ft[k]; if (R.tick === max(0, f - 48)) { const q = R.mod === MREB ? r.ft[k] : f; hz(r.x[q] * (b.mir ? -1 : 1), r.y[q], 1.35, 48, 9, 1); }
    }
  }
  let orbA = 0;
  function passives() {
    const f = P(PW.fil), u = P(PW.unis), o = P(PW.orbe), t = P(PW.train);
    for (let i = 0; i < 8; i++) body[i].uni = 0;
    if (u) for (let i = 1; i < 8; i++) if (alive(body[i]) && hypot(body[i].x - H.x, body[i].y - H.y) < 1.7) { body[i].uni = 1; H.uni = 1; }
    if (f && R.t % 6 === 0) {
      const d = (f > 2 ? 40 : 22) * D.dmg * (has(PW.fil, PW.foudre) ? 2 : 1) * .1; let a = H;
      for (let i = 1; i < 8; i++) { const b = body[i]; if (!b.on || b.mir) continue; if (!b.broken && !a.broken) for (let k = 0; k < NE; k++) { const e = foe[k]; if (e.on && e.sp <= 0 && segD(e.x, e.y, a.x, a.y, b.x, b.y) < e.r + .12) { hurtFoe(e, d, -1, 2); if (has(PW.fil, PW.foudre) && R.t % 60 === 0) emit(E_CHAIN, e.x, e.y, b.x, b.y); } } if (f < 2) break; a = b; }
    }
    orbA += .062;
    if (o && R.t % 3 === 0) { const nb = has(PW.orbe, PW.rico) ? 8 : 1; for (let i = 0; i < nb; i++) { const b = body[i]; if (!alive(b)) continue; for (let k = 0; k < o; k++) { const a = orbA + k * TAU / o + i, x = b.x + cos(a) * 1.25, y = b.y + sin(a) * 1.25;
      for (let j = 0; j < NE; j++) { const e = foe[j]; if (e.on && e.sp <= 0 && hypot(e.x - x, e.y - y) < e.r + .3 && (e.nf < R.t || e.nf > R.t + 60)) { e.nf = R.t + 14; hurtFoe(e, 11 * D.dmg * (i ? .6 : 1), i, 1); } } } } }
    if (t && R.t % 10 === 0) for (let i = 0; i < (t > 1 ? 8 : 1); i++) { const b = body[i]; if (!alive(b)) continue; const r = i ? b.rec : cur.r; for (let k = 6; k < 72; k += 6) { if (R.tick < k) break; const q = i ? idx(b, R.tick - k) : R.tick - k, x = r.x[q] * (b.mir ? -1 : 1), y = r.y[q]; if (hypot(x - b.x, y - b.y) < .3) continue;
      for (let j = 0; j < NE; j++) { const e = foe[j]; if (e.on && e.sp <= 0 && (e.nt | 0) !== R.t && hypot(e.x - x, e.y - y) < e.r + .3) { e.nt = R.t; hurtFoe(e, 5 * D.dmg * (i ? .7 : 1), -1, 2); } } } }
  }

  /* ------------------------------------------------------------ ennemis */
  function go(e, ax, ay, sp, k = .12) { const s = e.slt > 0 ? 1 - e.slow : 1; e.vx += (ax * sp * s - e.vx) * k; e.vy += (ay * sp * s - e.vy) * k; }
  function toward(e, x, y, sp, k) { const d = hypot(x - e.x, y - e.y) || 1; via(e.x, e.y, x, y, e.r); const dx = WP.x - e.x, dy = WP.y - e.y, q = hypot(dx, dy) || 1; go(e, dx / q, dy / q, sp, k); return d; }
  function touch(e, r, d) { for (let i = 0; i < NB; i++) { const b = body[i]; if (alive(b) && !b.mem && hypot(b.x - e.x, b.y - e.y) < e.r + r) { if (e.cd <= 0 && hurtBody(b, d)) { e.cd = 45; const a = atan2(e.y - b.y, e.x - b.x); if (e.t < THI) { e.kx = cos(a) * 5; e.ky = sin(a) * 5; } return b; } } } return null; }
  function think(e) {
    const F = e.F, ch = G.endless ? min(4, G.depth / 6 | 0) : G.ch;
    e.px = e.x; e.py = e.y;
    if (e.hitT > 0) e.hitT--; if (e.cd > 0) e.cd--; if (e.lt > 0) e.lt--; if (e.thc > 0) e.thc--; if (e.imm > 0) e.imm--;
    if (e.sp > 0) { e.sp--; return; }
    if (e.slt > 0) e.slt--; if (e.bt > 0) { e.bt--; if (e.bt % 15 === 0) { hurtFoe(e, e.burn * .25, -1, 2); if (!e.on) return; } }
    if (e.down > 0) { e.down--; if (e.down === 0) { e.hp = e.max * .45; e.sp = 20; emit(E_REV, e.x, e.y); } return; }
    if (e.stun > 0) { e.stun--; go(e, 0, 0, 0, .2); move(e); return; }
    if (--e.rt <= 0) { e.rt = 14; e.tgt = near(e.x, e.y); }
    let T = body[e.tgt]; if (!alive(T)) { e.tgt = near(e.x, e.y); T = body[e.tgt]; }
    let tx = T.x, ty = T.y; const g = R.type === GAR && (e.t === GRO || e.t === GAD || e.t === BOU) && hypot(tx - e.x, ty - e.y) > 1.8; if (g) { tx = R.hx; ty = R.hy; }
    const dx = tx - e.x, dy = ty - e.y, d = hypot(dx, dy) || 1, a = atan2(dy, dx);
    switch (e.t) {
      case GRO: toward(e, tx + sin(R.t * .05 + e.id) * .5, ty, F.v * (1 + .05 * ch) * (e.big > 1 ? .7 : 1)); touch(e, .3, F.dmg * (e.big > 1 ? 1.6 : 1)); e.dir = turn(e.dir, atan2(e.vy, e.vx), .15); break;
      case CRA: {
        e.dir = turn(e.dir, a, .12);
        if (e.st === 0) { if (d > 5.2 || !sees(e.x, e.y, tx, ty)) toward(e, tx, ty, F.v); else if (d < 3.4) go(e, -dx / d, -dy / d, F.v); else go(e, -dy / d * e.av, dx / d * e.av, F.v * .6); if (--e.tm <= 0 && d < 8) { e.st = 1; e.tm = 34; emit(E_WARN, e.x, e.y); } }
        else { go(e, 0, 0, 0); if (--e.tm <= 0) { const n = ch >= 2 || e.big > 1 ? 3 : 1; for (let i = 0; i < n; i++) eb(e.x + cos(a) * .4, e.y + sin(a) * .4, a + (i - (n - 1) / 2) * .28, 4.3 + .2 * ch, .2, F.dmg); emit(E_BSHOT, e.x, e.y); e.st = 0; e.tm = 120 + ri(40); } }
        touch(e, .25, F.dmg * .7); break; }
      case GAD: e.sh = turn(e.sh, atan2(T.y - e.y, T.x - e.x), .026); e.dir = e.sh; toward(e, tx, ty, F.v * (e.big > 1 ? .8 : 1)); touch(e, .3, F.dmg); break;
      case BEL:
        if (e.st === 0) { toward(e, tx, ty, F.v); e.dir = turn(e.dir, a, .1); if (--e.tm <= 0 && d < 6 && sees(e.x, e.y, tx, ty)) { e.st = 1; e.tm = 48; emit(E_WARN, e.x, e.y); } }
        else if (e.st === 1) { go(e, 0, 0, 0, .3); if (e.tm > 14) e.dir = turn(e.dir, a, .09); if (--e.tm <= 0) { e.st = 2; e.tm = 30; } }
        else { e.vx = cos(e.dir) * 11.5; e.vy = sin(e.dir) * 11.5; if (touch(e, .35, F.dmg) || --e.tm <= 0 || abs(e.x) > HX - e.r - .02 || abs(e.y) > HY - e.r - .02) { if (e.tm > 0) emit(E_BLOCK, e.x, e.y); e.st = 0; e.tm = 90 + ri(50); e.stun = 45; e.vx *= .1; e.vy *= .1; } }
        break;
      case BOU: toward(e, tx, ty, F.v); e.dir = turn(e.dir, atan2(e.vy, e.vx), .1); touch(e, .3, F.dmg); break;
      case MOR_: e.dir = turn(e.dir, a, .06); if (d < 3) go(e, -dx / d, -dy / d, F.v); else go(e, 0, 0, 0); if (--e.tm <= 0) { e.tm = 150 + ri(50); const n = ch >= 3 ? 2 : 1; for (let i = 0; i < n; i++) hz(tx + (i ? rr(-1.6, 1.6) : 0), ty + (i ? rr(-1.6, 1.6) : 0), 1.25, 70, F.dmg, 0); emit(E_BSHOT, e.x, e.y); } break;
      case TIS: { const o = d < 4 ? -1 : .2; go(e, dx / d * o, dy / d * o, F.v); let n = 0; for (let i = 0; i < NE && n < 3; i++) { const f = foe[i]; if (f.on && f !== e && f.t !== TIS && f.sp <= 0 && f.t < THI && hypot(f.x - e.x, f.y - e.y) < 3.8) { f.imm = 2; f.ax = e.x; f.ay = e.y; n++; } } e.k = n; break; }
      case THI: {
        let fx = 0, fy = 0; for (let i = 0; i < NB; i++) { const b = body[i]; if (!alive(b)) continue; const ux = e.x - b.x, uy = e.y - b.y, q = ux * ux + uy * uy + .1; if (q < 30) { fx += ux / q; fy += uy / q; } }
        for (let s = -1; s <= 1; s += 2) { const wx = HX * s - e.x, wy = HY * s - e.y; fx -= .55 * s / (abs(wx) + .2); fy -= .55 * s / (abs(wy) + .2); } fx += -e.y * .012 * e.av; fy += e.x * .012 * e.av;
        const q = hypot(fx, fy) || 1; go(e, fx / q, fy / q, F.v * (d < 3 ? 1 : .55), .09); e.dir = turn(e.dir, atan2(e.vy, e.vx), .2); break; }
      case BET: {
        if (e.st === 0) { const v = F.v * (1 + .07 * ch) * min(1, .7 + R.t / 2400);
          
          if (++e.k2 >= 80) { if (hypot(e.x - e.ax, e.y - e.ay) < .5) e.nt = 50; e.k2 = 0; e.ax = e.x; e.ay = e.y; }   // coincée contre un mur : elle repasse par le milieu
          if (e.nt > 0) { e.nt--; toward(e, e.x * .2, e.y > 0 ? e.y - 2.5 : e.y + 2.5, v, .07); } else toward(e, T.x, T.y, v, .07); e.dir = turn(e.dir, a, .1); for (let i = 0; i < NB; i++) { const b = body[i]; if (alive(b) && !b.mem && hypot(b.x - e.x, b.y - e.y) < e.r + .25 && b.inv <= 0) { if (b === H) hurtBody(b, F.dmg); else breakEcho(b); emit(E_EAT, e.x, e.y); e.st = 1; e.tm = b === H ? 80 : 120; break; } } }
        else { go(e, 0, 0, 0, .2); if (--e.tm <= 0) e.st = 0; } break; }
      case TOT: e.sh = turn(e.sh, a, .024); e.dir = e.sh; if (--e.tm <= 0) { e.st = (e.st + 1) % 4; e.tm = e.st ? 12 : 100; if (e.st) { eb(e.x + cos(e.sh) * .9, e.y + sin(e.sh) * .9, e.sh, 4.6, .2, F.dmg); if (e.st === 1) emit(E_BSHOT, e.x, e.y); } } break;
      case REG: { const r = e.rec; e.tk++; if (e.tk < r.len) { e.x = r.x[e.tk]; e.y = r.y[e.tk]; } const mx = e.x - e.px, my = e.y - e.py; if (mx * mx + my * my > 1e-5) e.dir = turn(e.dir, atan2(my, mx), .25);
        const q = atan2(H.y - e.y, H.x - e.x); if (--e.tm <= 0 && sees(e.x, e.y, H.x, H.y)) { e.tm = 84; eb(e.x, e.y, q, 4.6, .19, F.dmg); emit(E_BSHOT, e.x, e.y); } touch(e, .2, F.dmg); return; }
      case B1: boss1(e, T, a, d); break; case B2: boss2(e, T, a, d); break; case B3: boss3(e, T, a, d); break; case B4: boss4(e, T, a, d); break; case B5: boss5(e, a, d); break;
    }
    move(e);
  }
  function move(e) {
    if (e.F.v) for (let i = 0; i < NE; i++) { const o = foe[i]; if (o === e || !o.on || o.sp > 0 || o.t === REG) continue; const dx = e.x - o.x, dy = e.y - o.y, m = (e.r + o.r) * .95; if (abs(dx) < m && abs(dy) < m) { const d = hypot(dx, dy); if (d < m && d > .001) { const k = (m - d) / d * (e.r > o.r * 1.5 ? .04 : .3); e.x += dx * k; e.y += dy * k; } } }
    e.x += (e.vx + e.kx) * DT; e.y += (e.vy + e.ky) * DT; e.kx *= .88; e.ky *= .88; if (e.F.v || e.kx) solid(e, e.r * .9);
    if (R.type === GAR && e.t < THI) { const dx = e.x - R.hx, dy = e.y - R.hy, d = hypot(dx, dy), m = e.r + .6; if (d < m) { e.x = R.hx + dx / (d || 1) * m; e.y = R.hy + dy / (d || 1) * m; if (e.cd <= 0) { e.cd = 50; R.heart -= e.F.dmg * .15 * (1 + .06 * lvl()); emit(E_HURT, R.hx, R.hy, 0, 1); } } }
  }

  /* ------------------------------------------------------------ gardiens */
  const ring = (e, n, sp, gap, o, d) => { for (let i = 0; i < n; i++) { const a = o + i / n * TAU; if (gap !== null && abs(wrap(a - gap)) < .42) continue; eb(e.x + cos(a) * e.r, e.y + sin(a) * e.r, a, sp, .21, d); } emit(E_BSHOT, e.x, e.y, 1); };
  function phase(e, f) { if (!e.ph && e.hp < e.max * f) { e.ph = 1; emit(E_PHASE, e.x, e.y); return true; } return false; }
  function adds(t, n) { for (let i = 0; i < n; i++) spawnFar(t); }
  function boss1(e, T, a, d) {
    if (phase(e, .5)) adds(GRO, 4);
    e.sh = turn(e.sh, atan2(T.y - e.y, T.x - e.x), .021); e.dir = e.sh; e.tm--;
    if (e.st === 0) { toward(e, T.x, T.y, e.F.v * (e.ph ? 1.35 : 1), .06); touch(e, .3, e.F.dmg); if (e.tm <= 0) { e.k++; e.st = e.k % 3 === 0 ? 3 : 1; e.tm = 50; emit(E_WARN, e.x, e.y); } }
    else if (e.st === 1) { go(e, 0, 0, 0, .1); if (e.tm <= 0) { ring(e, e.ph ? 20 : 16, 3.3, rnd() * TAU, rnd(), e.F.dmg * .7); if (e.ph) { e.st = 2; e.tm = 34; } else { e.st = 0; e.tm = 120; } } }
    else if (e.st === 2) { if (e.tm <= 0) { ring(e, 20, 3.3, rnd() * TAU, rnd(), e.F.dmg * .7); e.st = 0; e.tm = 110; } }
    else if (e.st === 3) { go(e, 0, 0, 0, .1); if (e.tm <= 0) { e.st = 4; e.tm = 36; e.ax = cos(e.sh) * 9; e.ay = sin(e.sh) * 9; } }
    else { e.vx = e.ax; e.vy = e.ay; touch(e, .3, e.F.dmg); if (e.tm <= 0) { e.st = 0; e.tm = 130; e.stun = 80; emit(E_BOOM, e.x, e.y, 1.6); } }
  }
  function boss2(e, T, a, d) {
    const o = e === R.boss ? R.boss2 : R.boss; e.tm--; if (phase(e, .5)) adds(e.k ? GRO : CRA, 2);
    if (e.k === 0) {
      e.dir = turn(e.dir, a, .1);
      if (e.st === 0) { if (d > 6) toward(e, T.x, T.y, e.F.v); else if (d < 3.6) go(e, -cos(a), -sin(a), e.F.v * 1.2); else go(e, -sin(a) * e.av, cos(a) * e.av, e.F.v); if (R.t % 150 === 0) e.av = -e.av; if (e.tm <= 0) { e.st = 1; e.tm = 34; emit(E_WARN, e.x, e.y); } }
      else { go(e, 0, 0, 0); if (e.tm <= 0) { const n = e.ph ? 7 : 5; for (let i = 0; i < n; i++) eb(e.x, e.y, a + (i - (n - 1) / 2) * .24, 4.2, .2, e.F.dmg * .75); emit(E_BSHOT, e.x, e.y); e.st = 0; e.tm = o.down > 0 ? 70 : 105; } }
      touch(e, .3, e.F.dmg * .7);
    } else {
      if (e.st === 0) { toward(e, T.x, T.y, e.F.v * .9); e.dir = turn(e.dir, a, .1); touch(e, .3, e.F.dmg * .7); if (e.tm <= 0) { e.st = 1; e.tm = 46; emit(E_WARN, e.x, e.y); } }
      else if (e.st === 1) { go(e, 0, 0, 0, .3); if (e.tm > 14) e.dir = turn(e.dir, a, .1); if (e.tm <= 0) { e.st = 2; e.tm = 34; } }
      else { e.vx = cos(e.dir) * 12; e.vy = sin(e.dir) * 12; if (touch(e, .35, e.F.dmg) || e.tm <= 0 || abs(e.x) > HX - e.r - .02 || abs(e.y) > HY - e.r - .02) { e.stun = o.down > 0 ? 30 : 60; e.vx = e.vy = 0; e.k2 = (e.k2 | 0) + 1; e.st = 0; e.tm = e.ph && e.k2 % 2 ? 10 : 100; ring(e, 8, 3.2, null, rnd(), e.F.dmg * .6); } }
    }
    if (e.k === 0 && (e.ph || o.ph) && !o.down && R.t % 420 === 0) { const b = bm(e.x, e.y, 0, 1, .3, 50, 150, 12); if (b) b.own = 1; }
  }
  const HANDS = [null, null], PL3 = [[-3.4, -5.5], [3.4, -5.5], [-3.6, 6], [3.6, 6], [0, -7], [-3.8, -1.5], [3.8, -1.5]];
  function setPlates(n, l) { for (let i = 0; i < 4; i++) plate[i].on = false; const o = ri(l.length); for (let i = 0; i < n; i++) { const q = l[(o + i * (n > 2 ? 2 : 1 + ri(2) * 0 + 1)) % l.length]; plate[i].on = true; plate[i].down = plate[i].was = false; plate[i].x = q[0]; plate[i].y = q[1]; } }
  const platesOn = () => { let n = 0, k = 0; for (const p of plate) if (p.on) { n++; if (p.down) k++; } return n && k === n; };
  function boss3(e, T, a, d) {
    if (phase(e, .5)) { adds(CRA, 2); e.k2 = 0; if (e.st === 1) e.st = 0; }
    for (let i = 0; i < 2; i++) { const b = HANDS[i]; if (!b || !b.on) { HANDS[i] = bm(e.x, e.y, i ? 0 : PI / 2, i ? 3.3 : 5.4, .34, 70, 1e9, e.F.dmg); } else { b.va = (i ? -2 : 1) * TAU / LOOP * (e.open ? .35 : e.ph ? 1.25 : 1); } }
    e.dir += .01; if (e.st === 0) { if (e.k2) for (let i = 0; i < 4; i++) plate[i].on = i < e.k2; else setPlates(e.k2 = e.ph && D.nE > 3 ? 3 : 2, PL3); e.st = 1; R.prog = 0; }
    if (e.st === 1) { if (platesOn()) { R.prog += 1 / 45; if (R.prog >= 1) { e.st = 2; e.open = 420; R.prog = 0; for (const p of plate) p.on = false; emit(E_OPEN, e.x, e.y); } } else R.prog = max(0, R.prog - .003); }
    else if (--e.open <= 0) { e.st = 0; ring(e, 18, 3.4, null, rnd(), e.F.dmg * .7); }
    if (R.t % (e.ph ? 85 : 110) === 0) { const b = body[rnd() < .8 ? 0 : near(e.x, e.y)]; hz(b.x, b.y, 1.3, 66, e.F.dmg, 0); }
    if (R.t % 600 === 300 && !e.open) adds(GRO, 3);
  }
  function boss4(e, T, a, d) {
    if (phase(e, .5)) adds(GRO, 5);
    e.tm--;
    if (e.open > 0) { e.open--; go(e, 0, 0, 0, .1); if (e.open === 0) { ring(e, e.ph ? 22 : 16, 3.4, a, rnd(), e.F.dmg * .7); e.st = 0; e.tm = 100; } return; }
    if (e.st === 0) { toward(e, T.x, T.y, e.F.v * (e.ph ? 1.2 : 1), .06); e.dir = turn(e.dir, a, .07); if (d < 2.1) { e.st = 1; e.tm = 30; emit(E_WARN, e.x, e.y); } else if (e.tm <= 0) { e.st = 2; e.tm = 40; emit(E_WARN, e.x, e.y); } }
    else if (e.st === 1) { go(e, cos(e.dir), sin(e.dir), 2, .1); if (e.tm <= 0) { let ate = false; const x = e.x + cos(e.dir) * 1.1, y = e.y + sin(e.dir) * 1.1; for (let i = 0; i < NB; i++) { const b = body[i]; if (!alive(b) || b.mem || hypot(b.x - x, b.y - y) > 1.45) continue; if (b === H) hurtBody(b, e.F.dmg); else { breakEcho(b); ate = true; } } emit(E_EAT, x, y); if (ate) { e.open = 270; emit(E_OPEN, e.x, e.y); } else { e.st = 0; e.tm = max(e.tm, 60); } } }
    else { go(e, 0, 0, 0, .1); e.dir = turn(e.dir, atan2(H.y - e.y, H.x - e.x), .05); if (e.tm <= 0) { const n = e.ph ? 9 : 7; for (let i = 0; i < n; i++) eb(e.x + cos(e.dir), e.y + sin(e.dir), e.dir + (i - (n - 1) / 2) * .2, 3.8 + (i % 2) * .8, .22, e.F.dmg * .6); emit(E_BSHOT, e.x, e.y); e.st = 0; e.tm = 200; if (rnd() < .6) adds(BOU, 1); } }
  }
  function boss5(e, a, d) {
    if (e.st === 9) { finaleStep(e); return; }
    if (phase(e, .55)) adds(TIS, 1);
    e.dir = turn(e.dir, a, .12); e.tm--;
    if (e.st === 0) { if (d > 5) toward(e, H.x, H.y, e.F.v); else if (d < 3.2) toward(e, -H.x, -H.y, e.F.v * .9); else go(e, -sin(a) * e.av, cos(a) * e.av, e.F.v * .8); if (R.t % 95 === 0 && rnd() < .5) e.av = -e.av;
      if (R.t % (e.ph ? 34 : 42) === 0) { eb(e.x, e.y, a + rr(-.08, .08), 5, .19, e.F.dmg * .7); emit(E_BSHOT, e.x, e.y); }
      if (e.tm <= 0) { e.k++; e.st = 1 + e.k % 3; e.tm = 48; emit(E_WARN, e.x, e.y); } }
    else if (e.st === 1) { go(e, 0, 0, 0, .3); if (e.tm > 14) e.ax = atan2(H.y - e.y, H.x - e.x); e.dir = e.ax; if (e.tm <= 0) { e.vx = cos(e.ax) * 13; e.vy = sin(e.ax) * 13; e.st = 4; e.tm = 28; } }
    else if (e.st === 2) { go(e, 0, 0, 0, .2); if (e.tm <= 0) { ring(e, 18, 3.6, a + (rnd() < .5 ? .7 : -.7), rnd(), e.F.dmg * .7); e.st = 0; e.tm = 130; } }
    else if (e.st === 3) { go(e, 0, 0, 0, .2); if (e.tm === 30) for (let i = 0; i < (e.ph ? 5 : 3); i++) hz(H.x + (i ? rr(-2, 2) : 0), H.y + (i ? rr(-2, 2) : 0), 1.2, 60, e.F.dmg, 0); if (e.tm <= 0) { e.st = 0; e.tm = 130; } }
    else { e.vx = cos(e.ax) * 13; e.vy = sin(e.ax) * 13; if (touch(e, .3, e.F.dmg) || e.tm <= 0) { e.st = 0; e.tm = 120; e.stun = 40; } }
  }
  /* fin : on ne bat pas celui qu'on était. D'autres boucles, venues d'autres parties, arrivent ; puis il faut le rejoindre. */
  function finale(e) { e.st = 9; e.hp = e.max; e.tm = 0; e.k = 0; e.slt = e.bt = 0; R.fin = 1; R.finT = 0; for (const o of foe) if (o.on && o !== e) { o.on = false; emit(E_KILL, o.x, o.y, o.t, 0); } for (const o of orb) o.on = false; for (const b of beam) b.on = false; for (const h of haz) h.on = false; emit(E_PHASE, e.x, e.y, 9); }
  function finaleStep(e) {
    R.finT++; const t = R.finT, a = atan2(H.y - e.y, H.x - e.x); e.dir = turn(e.dir, a, .1);
    if (R.fin === 1) {                                        // il est redevenu entier, et trop fort
      toward(e, 0, 2.5, 3); if (t > 110 && t % 26 === 0) { e.k++; const n = 4; for (let i = 0; i < n; i++) eb(e.x, e.y, e.k * .31 + i * TAU / n, 2.9, .2, 9); emit(E_BSHOT, e.x, e.y); }
      if (t === 420) { R.fin = 2; emit(E_CALL, H.x, H.y); let n = 0; for (let i = 8; i < NB; i++) { if (n >= mem.length) break; setEcho(body[i], mem[n++], false, true); body[i].n = 0; } R.nm = n; }
    } else if (R.fin === 2) {
      go(e, 0, 0, 0, .1); if (t % 40 === 0) { e.k++; for (let i = 0; i < 4; i++) eb(e.x, e.y, e.k * .37 + i * TAU / 4, 2.8, .2, 8); }
      if (t % 12 === 0) { let n = 0; for (let i = 0; i < NB; i++) if (alive(body[i])) { n++; } hurtFoe(e, e.max * min(.02, .0035 * n + .004), 0, 3); if (e.hp < 40 || e.hp < e.max * .03) { e.hp = e.max * .03; } }
      if (e.hp <= e.max * .031) { R.fin = 3; R.finT = 0; for (const o of orb) o.on = false; emit(E_PHASE, e.x, e.y, 10); }
    } else { go(e, 0, 0, 0, .2); if (hypot(H.x - e.x, H.y - e.y) < .95) { e.on = false; R.fin = 4; G.win = true; emit(E_REV, e.x, e.y, 1); done(); } }
  }
  function bossDown(e) { if (e.t === B2) { const o = R.boss === e ? R.boss2 : R.boss; if (o.on) return; } done(); }

  /* ------------------------------------------------------------ déroulement d'une salle */
  const LAY = [[], [[0, -2.5, 3.4], [0, 2.5, 3.4], [0, -2.5, -2.8], [0, 2.5, -2.8]], [[1, -2.3, 2.8], [1, 2.3, 2.8], [1, -2.3, -2.6], [1, 2.3, -2.6]], [[0, -2.6, 4], [0, .2, .4], [0, 2.6, -3.2]], [[1, 0, 3.6], [1, 0, -3]], [[2, -2.3, .6], [2, 2.3, .6], [0, 0, 5], [0, 0, -3.8]], [[0, 0, 4], [0, 3, 2], [0, 3, -1.8], [0, 0, -3.8], [0, -3, -1.8], [0, -3, 2]], [[1, -2.6, 4.2], [1, 2.6, 1], [1, -2.6, -2.4]], [[2, -1.7, 3.6], [2, 1.7, -2.6], [0, 3, 3.6], [0, -3, -2.6]]];
  function layout(k) { const l = LAY[k], fx = rnd() < .5 ? -1 : 1, fy = rnd() < .5 ? -1 : 1; for (let i = 0; i < obs.length; i++) { const o = obs[i], q = l[i]; o.on = !!q; if (!q) continue; o.t = q[0]; o.x = q[1] * fx; o.y = q[2] * fy; o.hw = [.55, 1.2, .38][o.t]; o.hh = [.55, .38, 1.2][o.t]; } }
  function clearAll() { for (const l of [foe, shot, orb, haz, beam, pick, plate, door, obs]) for (const o of l) o.on = false; for (let i = 1; i < NB; i++) { body[i].on = false; body[i].gift = 0; } HANDS[0] = HANDS[1] = null; }

  function start(o) {                                         // nouvelle partie
    sd = o.seed | 0; G.seed = o.seed; G.ch = o.ch | 0; G.endless = !!o.endless; G.room = 0; G.depth = 0; G.p.fill(0); G.up.set(o.up || []); G.gold = 0; G.kills = 0; G.w = 0; G.over = G.win = G.rev = false; G.prev = -1; G.tut = !!o.tut; G.hits = G.loops = G.broke = G.soin = G.shots = 0; mem = o.mem || []; recs.forEach(r => { r.fn = 0; r.len = LOOP; }); carry.has = false; orbA = 0;
    derive(); H.on = true; H.hp = D.max; H.i = 0; H.broken = false; H.mem = H.mir = false;
    enter(G.tut ? VAG : G.endless ? VAG : POOL[G.ch][ri(3)], 0, 0);
  }
  const carry = { has: false, r: mkRec() };
  function enter(type, mod, bonus) {
    clearAll(); R.type = type; R.mod = mod; R.bonus = bonus; R.phase = 0; R.t = 0; R.tick = 0; R.len = mod === MCOURT ? LOOP / 2 : LOOP; R.loops = 0; R.round = 0; R.prog = 0; R.wave = 0; R.fail = false; R.time = 0; R.got = 0; R.end = 0; R.hitN = 0; R.link = 0; R.boss = R.boss2 = null; R.fin = 0; R.wait = 0; R.swT = 60; R.bk = -1; R.left = 0;
    H.x = H.px = 0; H.y = H.py = -7.2; H.dir = PI / 2; H.inv = 60; H.cool = 0; input.x = input.y = 0; cur.r = recs[0]; cur.r.fn = 0; G.guard = P(PW.garde); derive();
    const l = lvl(), ne = D.nE;
    layout(type === BOSS || type === GAR ? 0 : type === LEU || type === VOL ? [1, 3, 6, 8][ri(4)] : type === CRO || type === CHA ? [0, 3, 1][ri(3)] : ri(LAY.length));
    if (type === GAR) { for (let i = 0; i < 4; i++) { const o = obs[i]; o.on = true; o.t = 0; o.hw = o.hh = .55; o.x = i % 2 ? 2.9 : -2.9; o.y = i < 2 ? 3.6 : -3.6; } }
    switch (type) {
      case VAG: R.waves = 3 + (l > 1.5 ? 1 : 0); R.budget = 5 + 2.6 * l; if (G.tut && !G.room) { R.waves = 3; R.budget = 4; } break;
      case PLA: R.rounds = G.tut && G.room < 2 ? 1 : l > 2 ? 3 : 2; R.need = 1; newPlates(); break;
      case LEU: R.need = 7; { const f = free(-3, 3, 3, 7, 1.2); const b = spawn(BET, f.x, f.y); b.sp = 80; } pearl(); pearl(); break;
      case GAR: R.hx = 0; R.hy = 0; R.heart = 100; R.time = 40 * 60; break;
      case CHA: R.rounds = 2; R.need = 1; newChain(); break;
      case CRO: R.need = 3; totem(); break;
      case ORA: R.time = 32 * 60; pattern(); break;
      case MIR: R.left = 4; break;
      case VOL: R.time = 28 * 60; { const e = spawn(THI, 0, 4); e.sp = 30; } break;
      case BOSS: { const k = R.bk = G.endless ? ri(4) : CH[G.ch].boss; R.boss = spawn(B1 + k, 0, k === 2 ? 1 : 4.5); R.boss.sp = 70; R.boss.tm = 60; if (k === 1) { R.boss.x = -2; R.boss.k = 0; R.boss2 = spawn(B2, 2, 4.5); R.boss2.k = 1; R.boss2.sp = 70; } if (k === 0) obsSet(3.3, -3.5); if (k === 3) obsSet(3.2, 3.2); break; }
    }
    if (type !== BOSS) for (let i = 0, n = 2 + ri(3); i < n; i++) { const f = free(-4, 4, -7, 7.5, .6, 2.5); if (type === GAR && hypot(f.x, f.y) < 1.5) continue; drop(4, f.x, f.y, 0, 0); }
    const wm = min(3, G.up[5]); if (wm && (rnd() < .45 || (type === BOSS && rnd() < .7))) { let k = ri(wm + 1); if (k === G.w) k = (k + 1) % (wm + 1); const f = free(-3.6, 3.6, -5, -1, .8); drop(3, f.x, f.y, k, 0); }
    if (mod === MGEANT) { const e = spawnFar([GRO, CRA, GAD][ri(3)], 1.7); if (e) e.sp = 90; }
    if (mod === MSOUV && mem.length) { setEcho(body[7], mem[ri(mem.length)], false, false); body[7].n = 6; body[7].gift = 1; }
    if (P(PW.souv) && carry.has && type !== MIR) { const q = recs[1]; q.x.set(carry.r.x); q.y.set(carry.r.y); q.w.set(carry.r.w); q.fn = 0; q.len = R.len; setEcho(body[1], q, false, false); body[1].n = 0; }
  }
  const obsSet = (x, y) => { for (let i = 0; i < 2; i++) { const o = obs[i]; o.on = true; o.t = 0; o.hw = o.hh = .55; o.x = i ? x : -x; o.y = i ? y : -y * (y > 0 ? 1 : -1); } };
  const pearl = () => { const b = foe.find(e => e.on && e.t === BET); let bx = 0, by = 0, bd = -1; for (let i = 0; i < 8; i++) { const f = free(-4, 4, -7.6, 7.6, .7, 3), d = b ? hypot(f.x - b.x, f.y - b.y) : 1; if (d > bd) { bd = d; bx = f.x; by = f.y; } } drop(1, bx, by, 0, 0); };
  function newPlates() {
    const n = min(D.nE + 1, 4, 2 + (lvl() > 1 && R.round ? 1 : 0) + (lvl() > 3 && R.round > 1 && D.nE > 3 ? 1 : 0)); R.prog = 0;
    for (let i = 0; i < 4; i++) { const p = plate[i]; p.on = i < n; p.down = p.was = false; if (i >= n) continue; for (let q = 0; q < 30; q++) { const f = free(-3.8, 3.8, -6.5, 7, .75); let ok = true; for (let j = 0; j < i; j++) if (hypot(plate[j].x - f.x, plate[j].y - f.y) < 4.4 - q * .06) ok = false; p.x = f.x; p.y = f.y; if (ok) break; } }
  }
  function newChain() { const s = R.round % 2 ? 1 : -1, v = rr(-1.5, 1.5), D2 = min(4.1, 3.4 + .12 * D.nE); R.rng = 3.5; R.prog = 0; R.sx = s * 4.1; R.sy = v + rr(-2, 0) * s; R.dx = -s * D2; R.dy = v + rr(1, 3) * s; if (lvl() > 2.4 && D.nE > 2) { R.sy = -5 * s; R.dy = 3.6 * s; } }
  function totem() { const f = free(-2.8, 2.8, -2.5, 5.5, 1.1, 4); const e = spawn(TOT, f.x, f.y); if (e) { e.sp = 60; R.boss = null; } }
  function pattern() {                                        // identique à chaque boucle : la salle aussi se répète
    const n = 6 + min(4, lvl() | 0); R.pat.length = 0;
    for (let i = 0; i < n; i++) R.pat.push({ t: 40 + (i * 540 / n | 0), k: ri(4), a: rnd(), b: rnd(), s: rnd() < .5 ? -1 : 1 });
  }
  function storm(q) {
    const d = 13, y = -7 + q.a * 14, x = -3.8 + q.a * 7.6;
    if (q.k === 0) { const b = bm(-HX, y, 0, HX * 2, .5, 66, 40, d); const c = bm(-HX, y + (y > 0 ? -5 : 5), 0, HX * 2, .5, 66, 40, d); }
    else if (q.k === 1) { bm(x, -HY, PI / 2, HY * 2, .5, 66, 40, d); bm(x > 0 ? x - 3.6 : x + 3.6, -HY, PI / 2, HY * 2, .5, 66, 40, d); }
    else if (q.k === 2) { const b = bm(-HX, q.s * HY * .95, 0, HX * (1.0 + q.b * .25), .4, 60, 190, d); if (b) { b.vy = -q.s * 5.2; if (q.a > .5) { b.x = HX; b.a = PI; } } }
    else for (let i = 0; i < 5; i++) { const a = q.a * TAU + i * TAU / 5; hz(q.b * 5 - 2.5 + cos(a) * 2.3, y * .6 + sin(a) * 2.3, 1.15, 72 + i * 7, d, 0); }
  }
  function count(all) { let n = 0; for (const e of foe) if (e.on && (all || e.t < THI)) n++; return n; }
  function wave(bud) { const pool = FPOOL[G.endless ? min(4, G.depth / 5 | 0) : G.ch], tut = G.tut && G.room < 2; let g = 0; while (bud > 0 && g++ < 14 && count() < 22) { let t = pool[ri(pool.length)]; if (tut) t = GRO; if (FOE[t].c > bud + 1) t = GRO; bud -= FOE[t].c; spawnFar(t); } }
  function trickle(n, every, c) { if (R.t % every === 0 && count() < n) wave(c); }

  function done() {
    if (R.phase !== 1) return; R.phase = 2; R.end = 0;
    for (const e of foe) if (e.on) { e.on = false; emit(E_KILL, e.x, e.y, e.t, 0); } for (const o of orb) o.on = false; for (const b of beam) b.on = false; for (const h of haz) h.on = false; for (const p of plate) p.on = false;
    for (const p of pick) if (p.on && p.t === 0) { p.on = false; G.gold += p.k; }
    emit(E_CLEAR, H.x, H.y, R.fail ? 1 : 0); if (G.win && R.fin) return;
    heal(D.heal + (R.bonus === 2 ? .15 : 0)); if (!R.fail) G.gold += 8 + 4 * G.ch + (R.bonus === 1 ? 18 + 8 * G.ch : 0) + (R.hitN === 0 ? 5 : 0);
    const last = body[1]; if (last.on && last.rec) { carry.has = true; carry.r.x.set(last.rec.x); carry.r.y.set(last.rec.y); carry.r.w.set(last.rec.w); if (last.rec.len < LOOP) for (let i = LOOP / 2; i < LOOP; i++) { carry.r.x[i] = carry.r.x[i - LOOP / 2]; carry.r.y[i] = carry.r.y[i - LOOP / 2]; carry.r.w[i] = carry.r.w[i - LOOP / 2]; } }
    if (R.type === BOSS && !G.endless) G.win = true;
  }
  function objective() {
    const t = R.t; let n = 0;
    switch (R.type) {
      case VAG: n = count(); if (R.wave < R.waves && (n <= 1 || t - R.wait > 840) && t - R.wait > 50) { R.wave++; R.wait = t; wave(R.budget * (.8 + .2 * R.wave)); } else if (R.wave >= R.waves && !n && t - R.wait > 60) done(); break;
      case PLA: if (!(G.tut && G.room < 2) || R.loops > 0) trickle(3 + lvl() * .6, 170, 2 + lvl() * .8); if (platesOn()) { R.prog += 1 / 66; if (R.prog >= 1) { emit(E_OPEN, 0, 0); if (++R.round >= R.rounds) done(); else newPlates(); } } break;
      case LEU: trickle(2 + lvl() * .5, 260, 2 + lvl() * .6); if (R.got >= R.need) done(); break;
      case GAR: trickle(5 + lvl(), 140, 2.6 + lvl() * .9); if (R.heart <= 0) { R.fail = true; R.heart = 0; const h = H.inv; H.inv = 0; const g = G.guard; G.guard = 0; hurtBody(H, 14); G.guard = g; if (!G.over) done(); } else if (--R.time <= 0) done(); break;
      case CHA: trickle(3 + lvl() * .7, 170, 2.5 + lvl()); chain(); if (R.link) { R.prog += 1 / 96; if (R.prog >= 1) { emit(E_OPEN, R.dx, R.dy); if (++R.round >= R.rounds) done(); else newChain(); } } break;
      case CRO: trickle(2 + lvl() * .6, 200, 2 + lvl() * .8); n = 0; for (const e of foe) if (e.on && e.t === TOT) n++; if (!n) { R.got++; if (R.got >= R.need) done(); else totem(); } break;
      case ORA: trickle(2 + lvl() * .7, 180, 2 + lvl()); for (const q of R.pat) if (q.t === R.tick || (R.len < LOOP && q.t === R.tick + R.len * (R.loops % 2))) storm(q); if (--R.time <= 0) done(); break;
      case MIR: if (R.loops < 1) { if (t % 120 === 5) wave(2 + lvl() * .5); } else trickle(1 + lvl() * .3, 240, 2); break;
      case VOL: n = 0; for (const e of foe) if (e.on && e.t === THI) n++; if (!n) done(); else if (--R.time <= 0) { R.fail = true; done(); } break;
      case BOSS: if (R.boss && R.boss.t === B2 && !R.boss.on && !R.boss2.on) done(); break;
    }
    if (R.mod === MOR && t % 24 === 0 && t < 2400) { const f = free(-4.4, 4.4, -8, 8, .3); drop(0, f.x, f.y, 1, 420); }
  }
  function chain() {                                          // la lumière part de la première lanterne et saute de corps en corps
    const c = R.chain; c.fill(-2); let ok = false, grow = true;
    for (let i = 0; i < NB; i++) if (alive(body[i]) && hypot(body[i].x - R.sx, body[i].y - R.sy) < R.rng) c[i] = -1;
    while (grow) { grow = false; for (let i = 0; i < NB; i++) if (c[i] === -2 && alive(body[i])) for (let j = 0; j < NB; j++) if (c[j] !== -2 && hypot(body[i].x - body[j].x, body[i].y - body[j].y) < R.rng) { c[i] = j; grow = true; break; } }
    R.lk = -1; for (let i = 0; i < NB; i++) if (c[i] !== -2 && hypot(body[i].x - R.dx, body[i].y - R.dy) < R.rng) { ok = true; R.lk = i; break; }
    if (ok && !R.link) emit(E_LINK, R.dx, R.dy); R.link = ok ? 1 : 0;
  }

  /* ------------------------------------------------------------ un pas */
  function step() {
    if (G.over) return;
    R.t++;
    if (R.phase === 0) { H.px = H.x; H.py = H.y; if (R.t >= 40) { R.phase = 1; R.t = 0; } return; }
    stepHero(); for (let i = 1; i < NB; i++) if (body[i].on) stepEcho(body[i]);
    if (R.phase === 1) {
      for (const p of plate) if (p.on) { p.down = false; for (let i = 0; i < NB; i++) if (alive(body[i]) && hypot(body[i].x - p.x, body[i].y - p.y) < 1.02) { p.down = true; break; } if (p.down !== p.was) { emit(E_PLATE, p.x, p.y, p.down ? 1 : 0); p.was = p.down; } }
      for (let i = 0; i < NE; i++) if (foe[i].on) think(foe[i]);
      for (let i = 0; i < NB; i++) if (alive(body[i])) fire(body[i], i);
      passives(); bullets(); hazards(); if (!G.over) objective();
      R.killT = 0;
    } else if (R.phase === 2) { bullets(); if (++R.end === 50 && !(G.win)) { R.phase = 3; } }
    else if (R.phase === 4) for (const o of door) if (o.on && hypot(H.x - o.x, H.y - o.y) < .9) { if (!G.endless) G.room++; else { G.room = (G.room + 1); G.depth++; } G.prev = R.type; enter(o.t, o.mod, o.bonus); return; }
    pickups();
    if (R.phase === 1 && R.type === MIR && R.left <= 0) done();
    if (++R.tick >= R.len) restart();
  }
  function bullets() {
    for (let i = 0; i < NS; i++) { const s = shot[i]; if (!s.on) continue; s.px = s.x; s.py = s.y; if (--s.life <= 0) { s.on = false; continue; }
      if (s.w === 2) { if (s.life === 38) { s.back = true; s.last = s.l2 = -1; } if (s.back) { const b = body[s.own], dx = b.x - s.x, dy = b.y - s.y, d = hypot(dx, dy) || 1; if (d < .5) { s.on = false; continue; } s.vx += (dx / d * 12 - s.vx) * .16; s.vy += (dy / d * 12 - s.vy) * .16; } else { s.vx *= .965; s.vy *= .965; } }
      s.x += s.vx * DT; s.y += s.vy * DT; if (abs(s.x) > HX || abs(s.y) > HY || (s.w !== 2 && inObs(s.x, s.y, -.05))) { if (s.w !== 2) { s.on = false; emit(E_STEP, s.x, s.y); continue; } }
      for (let k = 0; k < NE; k++) { const e = foe[k]; if (!e.on || e.sp > 0 || e.down > 0 || k === s.last || k === s.l2) continue; const dx = e.x - s.x, dy = e.y - s.y, m = e.r + s.r + .06; if (abs(dx) > m || abs(dy) > m || dx * dx + dy * dy > m * m) continue;
        if (e.t === BET) { s.on = false; emit(E_BLOCK, s.x, s.y); break; }
        if (shielded(e, s.x - s.vx * .03, s.y - s.vy * .03)) { emit(E_BLOCK, s.x, s.y); s.on = false; break; }
        s.l2 = s.last; s.last = k; hurtFoe(e, s.d, s.own, 0);
        if (s.bn > 0) { const o = nearFoe(s.x, s.y, 4.2, k, s.l2, true); if (o) { s.bn--; const q = atan2(o.y - s.y, o.x - s.x), v = hypot(s.vx, s.vy); s.vx = cos(q) * v; s.vy = sin(q) * v; s.life = 30; s.d *= .8; break; } }
        if (s.pc-- <= 0) { s.on = false; break; } } }
    for (let i = 0; i < NO; i++) { const b = orb[i]; if (!b.on) continue; b.px = b.x; b.py = b.y; b.x += b.vx * DT; b.y += b.vy * DT; if (--b.life <= 0 || abs(b.x) > HX || abs(b.y) > HY || inObs(b.x, b.y, 0)) { b.on = false; continue; }
      for (let k = 0; k < NB; k++) { const o = body[k]; if (!alive(o) || o.mem) continue; if (hypot(o.x - b.x, o.y - b.y) < b.r + (k ? .3 : .22)) { hurtBody(o, b.d); b.on = false; break; } } }
  }
  function hazards() {
    for (let i = 0; i < NZ; i++) { const h = haz[i]; if (!h.on || --h.tele > 0) continue; h.on = false; const c = h.k === 1 && P(PW.cica); emit(h.k === 1 ? E_FAULT : E_BOOM, h.x, h.y, h.r, c);
      if (c) blast(h.x, h.y, h.r + .5, 45 * c * D.dmg, -1, -1); else for (let k = 0; k < (h.k === 1 ? 1 : NB); k++) { const b = body[k]; if (alive(b) && hypot(b.x - h.x, b.y - h.y) < h.r + .12) hurtBody(b, h.d); } }
    for (let i = 0; i < NL; i++) { const b = beam[i]; if (!b.on) continue;
      if (b.own) { const p = R.boss, q = R.boss2; if (!p.on || !q.on || p.down || q.down) { b.on = false; b.own = 0; continue; } b.x = p.x; b.y = p.y; b.a = atan2(q.y - p.y, q.x - p.x); b.len = hypot(q.x - p.x, q.y - p.y); }
      if (b.tele > 0) { b.tele--; continue; } if (--b.life <= 0) { b.on = false; b.own = 0; continue; } b.a += b.va; b.x += b.vx * DT; b.y += b.vy * DT; if (abs(b.y) > HY + .1) { b.on = false; continue; }
      const u = b.x + cos(b.a) * b.len, v = b.y + sin(b.a) * b.len; for (let k = 0; k < NB; k++) { const o = body[k]; if (alive(o) && segD(o.x, o.y, b.x, b.y, u, v) < b.w / 2 + .2) hurtBody(o, b.d); } }
  }
  function pickups() {
    for (let i = 0; i < NK; i++) { const p = pick[i]; if (!p.on) continue; p.age++; if (p.life && --p.life <= 0) { p.on = false; continue; }
      const d = hypot(H.x - p.x, H.y - p.y);
      if (p.t === 0) { if (d < 1.5) { p.x += (H.x - p.x) * .16; p.y += (H.y - p.y) * .16; } if (d < .5) { p.on = false; G.gold += p.k; emit(E_GOLD, p.x, p.y, p.k); } }
      else if (p.t === 1) { let c = 0; for (let k = 0; k < 8; k++) if (alive(body[k]) && hypot(body[k].x - p.x, body[k].y - p.y) < .95) c++; if (c) p.k += min(c, 2); else if (p.k > 0 && R.t % 3 === 0) p.k--; if (p.k >= 60) { p.on = false; R.got++; emit(E_PEARL, p.x, p.y, R.got); if (R.got < R.need - 1) pearl(); } }
      else if (p.t === 2) { if (d < .7) { p.on = false; heal(.12); } }
      else if (p.t === 3) { if (d < .7 && p.age > 60) { const o = G.w; G.w = p.k; p.k = o; p.age = 0; emit(E_WEAP, p.x, p.y, G.w); } else if (d < 1.1 && p.age > 0 && p.age <= 60) p.age = 1; }
      else { let hit = false; for (let k = 0; k < 8; k++) if (alive(body[k]) && hypot(body[k].x - p.x, body[k].y - p.y) < .62) hit = true; if (hit) { p.on = false; emit(E_VASE, p.x, p.y); const q = rnd(); if (q < .28) drop(2, p.x, p.y, 0, 600); else for (let k = 0; k < 2 + ri(2); k++) drop(0, p.x + rr(-.5, .5), p.y + rr(-.5, .5), 1, 600); } } }
  }

  /* ------------------------------------------------------------ choix entre deux salles */
  const offer = [0, 0, 0];
  function deal() {                                           // trois pouvoirs différents
    const hurt = H.hp < D.max * .55; let n = 0;
    for (let c = 0; c < 3; c++) { let tot = 0; for (let i = 0; i < NP; i++) tot += wt(i, n, hurt); if (tot <= 0) { offer[c] = -1; continue; } let r = rnd() * tot; for (let i = 0; i < NP; i++) { r -= wt(i, n, hurt); if (r <= 0) { offer[n++] = i; break; } } }
    return offer;
  }
  function wt(i, n, hurt) { for (let k = 0; k < n; k++) if (offer[k] === i) return 0; if (i === PW.rep) return hurt ? 9 : 0; const p = POWERS[i]; if (G.p[i] >= p.m) return 0; let w = p.w; for (const f of FUS) if ((f.a === i && G.p[f.b]) || (f.b === i && G.p[f.a])) w *= 1.9; if (G.p[i]) w *= 1.4; return w; }
  function take(i) { if (i === PW.rep) heal(.4); else if (i >= 0) { G.p[i] = min(POWERS[i].m, G.p[i] + (R.bonus === 3 ? 2 : 1)); } R.bonus = 0; const m = D.max; derive(); if (R.phase === 3) doors(); }
  function doors() {
    R.phase = 4; const next = G.endless ? G.depth + 1 : G.room + 1, pool = POOL[G.endless ? min(4, G.depth / 4 | 0) : G.ch];
    if (G.endless ? next % 6 === 0 : next >= NROOMS) { const d = door[0]; d.on = true; d.x = 0; d.y = HY - 1; d.t = BOSS; d.mod = 0; d.bonus = 0; return; }
    if (G.tut && G.room === 0) { const d = door[0]; d.on = true; d.x = 0; d.y = HY - 1; d.t = PLA; d.mod = 0; d.bonus = 0; return; }
    let a = R.type; for (let i = 0; i < 2; i++) { const d = door[i]; d.on = true; d.x = i ? 2.6 : -2.6; d.y = HY - 1; let t, g = 0; do { t = pool[ri(pool.length)]; } while ((t === R.type || t === a || (t === G.prev && g < 6)) && g++ < 30); if (i && rnd() < .22 && R.type !== VOL) t = VOL; a = t; d.t = t; d.bonus = 1 + ri(3); if (d.bonus === 3 && rnd() < .5) d.bonus = 1;
      d.mod = 0; if (next > (G.ch || G.endless ? 0 : 2) && t !== VOL && rnd() < .48) { do { d.mod = 1 + ri(7); } while ((d.mod === MSOUV && !mem.length) || (d.mod === MREB && (t === MIR)) || (d.mod === MCOURT && (t === CHA || t === PLA)) || (d.mod === MDOUB && t === PLA && 0)); } }
  }
  /* boucles gardées d'une partie à l'autre : 100 points, 2 caractères chacun */
  const pack = r => { let s = ''; for (let i = 0; i < 100; i++) { const k = min(LOOP - 1, i * 6) % r.len; s += String.fromCharCode(48 + clamp((r.x[k] + HX) / (HX * 2) * 74 | 0, 0, 74), 48 + clamp((r.y[k] + HY) / (HY * 2) * 74 | 0, 0, 74)); } return s; };
  const unpack = s => { const r = mkRec(), g = i => [(s.charCodeAt(i * 2) - 48 + .5) / 74 * HX * 2 - HX, (s.charCodeAt(i * 2 + 1) - 48 + .5) / 74 * HY * 2 - HY]; for (let i = 0; i < LOOP; i++) { const q = i / 6, a = min(99, q | 0), b = min(99, a + 1), f = q - a, A = g(a), B = g(b); r.x[i] = A[0] + (B[0] - A[0]) * f; r.y[i] = A[1] + (B[1] - A[1]) * f; } for (let k = 0; k < 3; k++) for (let i = 4; i < LOOP - 4; i++) { r.x[i] = (r.x[i - 4] + r.x[i] + r.x[i + 4]) / 3; r.y[i] = (r.y[i - 4] + r.y[i] + r.y[i + 4]) / 3; } return r; };
  const onReg = e => { if (e.t === REG && R.type === MIR) R.left--; };
  const kill0 = kill; kill = function (e) { onReg(e); kill0(e); };

  return { via, WP, HX, HY, G, R, D, H, body, foe, shot, orb, haz, beam, pick, obs, plate, door, ev, input, cur, start, step, enter, deal, take, doors, derive, sees, near, inObs, segD, wrap, hypot, alive, idx, pack, unpack, spawn, spawnFar, restart, done, shielded, echoes, hurtFoe, offer, get orbA() { return orbA; }, set mem(m) { mem = m; }, get mem() { return mem; },
    E: { SHOT: 1, HIT: 2, BLOCK: 3, KILL: 4, HURT: 5, BREAK: 6, LOOP: 7, BOOM: 8, FAULT: 9, PLATE: 10, STEP: 11, CLEAR: 12, GOLD: 13, PEARL: 14, HEAL: 15, WEAP: 16, CHAIN: 17, NOVA: 18, WARN: 19, BSHOT: 20, VASE: 21, GUARD: 22, SPAWN: 23, PHASE: 24, DEAD: 25, LINK: 26, EAT: 27, OPEN: 28, CALL: 29, REV: 30, THERM: 31 } };
})();
if (typeof module !== 'undefined') module.exports = S;
