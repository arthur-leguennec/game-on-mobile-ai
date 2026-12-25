'use strict';
/* Colosse - regles du jeu. Unite : le metre et la seconde. Pas fixe de 1/120 s, rendu interpole par la camera. */
{
const { sin, cos, abs, min, max, hypot, sqrt, floor, random, PI, atan2, exp } = Math, TAU = PI * 2, DT = 1 / 120;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = x => x * x * (3 - 2 * x), rnd = (a, b) => a + random() * (b - a);
const $ = id => document.getElementById(id), V = G.V, A = ATLAS, col = G.col, body = document.body, B = K.B, S = K.S;

/* ===================================================================== sauvegarde */
const save = { v: 1, up: [0, 0, 0, 0, 0, 0, 0, 0, 0], coins: 0, done: [0, 0, 0, 0, 0], open: 1, tut: 0, end: 0, snd: 1, vib: 1, best: [0, 0, 0, 0, 0], runs: 0, met: 0, march: 0 };
try { const s = JSON.parse(localStorage.getItem('colosse')); if (s && s.v === 1) Object.assign(save, s); } catch (e) { }
const store = () => { try { localStorage.setItem('colosse', JSON.stringify(save)); } catch (e) { } };
const buzz = p => { if (save.vib && navigator.vibrate && !M.bot) try { navigator.vibrate(p); } catch (e) { } };
const up = i => save.up[i], tier = b => { const s = up(b * 3) + up(b * 3 + 1) + up(b * 3 + 2); return s >= 13 ? 4 : s >= 9 ? 3 : s >= 5 ? 2 : s >= 1 ? 1 : 0; };

/* ===================================================================== etat */
const H = [], NH = 300; for (let i = 0; i < NH; i++) H.push({ on: false, t: 0, b: null, lx: 0, ly: 0, x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0, ph: 0, r: 0, st: 0, off: 0, res: 0, fl: 1, main: -1, c: 0, id: 0, pom: 0, done: 0, slip: 0, rot: 0 });
const T_ = { STONE: 0, REST: 1, CAMP: 2, PEINE: 3, FRONT: 4, SHROOM: 5, VINE: 6, CRUMB: 7, HOT: 8, GEYSER: 9, ICE: 10, GEAR: 11, BELL: 12, STAR: 13, BIRD: 14, BALLO: 15, GROUND: 16 };
const stand = t => t === 1 || t === 2 || t === 3 || t === 4 || t === 15 || t === 16;
const Q = []; for (let i = 0; i < 170; i++) Q.push({ on: false, b: null, lx: 0, ly: 0, x: 0, y: 0, vx: 0, vy: 0, ph: 0, mag: 0 });      // lucioles
const D = []; let nD = 0; for (let i = 0; i < 80; i++) D.push({ s: null, b: null, lx: 0, ly: 0, k: 1, f: 1, r: 0 });                      // decor accroche
const FX = []; for (let i = 0; i < 200; i++) FX.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, d: 1, s: 1, s1: 0, r: 0, g_: 0, b: 0, a: 1, k: null, add: false, rot: 0, vr: 0 });
const RK = []; for (let i = 0; i < 8; i++) RK.push({ on: false, x: 0, y: 0, v: 0, w: 0, r: 0 });
const DOT = new Float32Array(120); let nDot = 0;
const P = { st: 'stand', x: 30, y: 0, vx: 0, vy: 0, h: null, from: null, fromT: 0, safe: null, last: null, en: 100, enM: 100, ch: 1, dir: 1, rot: 0, y0: 0, tgt: null, eta: 0, rx: 0, ry: 0, rT: 0, dbl: 0, sw: 0, swv: 0, air: 0, ax: 0, sq: 0, hurt: 0, ox: 0, tx: 0, ty: 0 };
const AIM = { on: false, dx: 0, dy: 0, p: 0, a: 0, t: 0, hit: null, down: false, sx: 0, sy: 0, x: 0, y: 0, t0: 0, moved: false, hold: 0 };
const R = { gi: 0, t: 0, coins: 0, cf: 0, pw: [], camp: 0, prog: 0, alt: 0, aw: 0, over: 0, flow: 0, ts: 1, tsT: 1, grav: 1, wind: 0, windT: 0, gust: 0, gustT: 6, sh: 0, shT: 20, evT: 14, ev: null, evt: 0, seen: {}, deck: [], col: -1, gd: 1, ga: 0, gT: 12, best: 0, chain: 0, chainT: 0, combo: 0, bal: 30, hum: 0, march: 0, falls: 0, calm: 0, calmT: 0, fl: 0, hic: 0, perf: false, phen: 0, night: 0, dream: 0, front: 0, won: false, tipT: 0, jumps: 0, mainN: 0, fail: '' };
let mode = 'home', paused = false, nH = 0, mains = [], heal = null, song = null, outro = null, pano = 0, panoZ = 1, intro = 0, camS = 0;

const V0 = 14;
const pw = id => { let n = 0; for (let i = 0; i < R.pw.length; i++) if (R.pw[i] === id) n++; return n; };
/* valeurs derivees des ameliorations et pouvoirs */
const vMax = () => V0 * sqrt((1 + .06 * up(1)) * (1 + .25 * pw('ressort'))), reach = () => (.82 + .10 * up(2)) * (pw('lierre') ? 1.55 : 1);
const ropeLen = () => 6 + 1.1 * up(4), ropeMax = () => [1, 2, 2, 3, 3, 4][up(3)] + 2 * pw('croc'), fallCost = () => 24 - 3 * up(5);
const drain = () => 1.45 * GEANTS[R.gi].fat * (pw('souffle') ? .5 : 1) * (1 + .5 * R.aw);

/* ===================================================================== construction d'une ascension */
let seed = 1; const rr = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, rs = (a, b) => a + rr() * (b - a);
const ok = (b, x, y, m) => K.inside(b, x, y) && K.inside(b, x + m, y) && K.inside(b, x - m, y) && K.inside(b, x, y + m) && K.inside(b, x, y - m);
function nudge(p, m) { if (ok(p.b, p.x, p.y, m)) return; for (let r = .6; r < 11; r += .6) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = p.x + cos(a) * r, y = p.y + sin(a) * r; if (ok(p.b, x, y, m)) { p.x = x; p.y = y; return; } } }
const need = (a, b) => (b.y - a.y) + hypot(b.x - a.x, b.y - a.y) + (a.b !== b.b ? .5 : 0);
function path(pts, start) {
  const o = [start], LIM = V0 * V0 / GEANTS[R.gi].g * .79, stp = R.gi === 4 ? 3.9 : 2.9; let sd = rr() * TAU;
  for (let k = 0; k < pts.length; k++) {
    const a = k ? pts[k - 1] : [pts[0][0], start.x, start.y], b = pts[k], L = hypot(b[1] - a[1], b[2] - a[2]), n = max(1, Math.round(L / stp)), nx = -(b[2] - a[2]) / (L || 1), ny = (b[1] - a[1]) / (L || 1);
    for (let j = 1; j <= n; j++) {
      const t = j / n, kind = j === n ? b[3] || '' : '', w = kind ? 0 : sin(sd) * 2.7 + rs(-.6, .6); sd += rs(.7, 1.1);     // le chemin serpente
      const p = { b: t < .5 ? a[0] : b[0], x: lerp(a[1], b[1], t) + nx * w, y: lerp(a[2], b[2], t) + ny * w, kind }; nudge(p, kind ? .9 : .7); o.push(p);
    }
  }
  for (let it = 0; it < 5; it++) for (let i = 0; i < o.length - 1; i++) if (need(o[i], o[i + 1]) > LIM) {     // aucun trou infranchissable
    const a = o[i], b = o[i + 1], p = { b: b.b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, kind: '' }; nudge(p, .5); if (hypot(p.x - a.x, p.y - a.y) < .9 || hypot(p.x - b.x, p.y - b.y) < .9) { p.x = (a.x + b.x) / 2; p.y = (a.y + b.y) / 2; } o.splice(++i, 0, p);
  }
  return o;
}
let nS = 0;                                             // au-dela : prises passageres (oies, ballons), recyclees
function hold(t, b, x, y) { let k = -1; if (t === 14 || t === 15) { for (let i = nS; i < nH; i++) if (!H[i].on && H[i] !== P.h && H[i] !== P.last) { k = i; break; } } if (k < 0) k = nH < NH ? nH++ : NH - 1; const h = H[k]; h.on = true; h.t = t; h.b = b ? B[b] : null; h.lx = x; h.ly = y; h.ph = rr() * TAU; h.r = 0; h.st = h.off = h.slip = h.pom = h.done = h.c = 0; h.res = 1; h.fl = rr() < .5 ? -1 : 1; h.rot = rs(-.25, .25); h.main = -1; h.id = nH; h.vx = h.vy = 0; h.x = x; h.y = y; return h; }
function lay(o, main) {
  const pr = GEANTS[R.gi].prises, dry = HUMEURS[R.hum].k === 'sec'; let sc = 0, since = 0, rest = 0;
  for (let i = main ? 0 : 1; i < o.length; i++) {
    const p = o[i], n = o[i + 1]; let t = { rest: 1, camp: 2, peine: 3, front: 4 }[p.kind] || 0, u = rr(), late = i > (main ? 7 : 1); since++;
    rest++; if (!t && rest > 8 && n && n.kind !== 'rest' && n.kind !== 'camp' && (!o[i + 2] || !o[i + 2].kind)) t = 1; if (t) rest = 0;     // jamais plus de huit prises sans replat
    if (i === 0 && main) t = 16;
    else if (!t && late) {
      const dy = n ? n.y - p.y : 0;
      if (pr.star && u < pr.star) t = 13; else if (pr.ice && u < pr.ice) t = 10; else if (pr.hot && u < pr.hot) t = 8;
      const v = rr();
      if (since > 3 && dy > 1.6) { if (pr.gear && v < pr.gear) t = 11; else if (pr.shroom && v < pr.shroom) t = 5; else if (pr.geyser && v < pr.geyser) t = 9; else if (pr.vine && v > 1 - pr.vine) t = 6; }
      if (!t && (rr() < (pr.crumb || 0) || dry && rr() < .4)) t = 7; if (!t && pr.bell && rr() < pr.bell) t = 12;
      if (t === 11 || t === 5 || t === 9 || t === 6) since = 0;
    }
    let h;
    if (t === 11) { for (let q = 0; q < 3; q++) { h = hold(11, p.b, p.x, p.y); h.ph = q / 3 * TAU; h.r = 1.95; h.main = main ? i : -2; h.c = q; } }
    else { h = hold(t, p.b, p.x, p.y); h.main = main ? i : -2; }
    if (t === 13) { h.c = sc; sc = 1 - sc; } else sc = rr() < .5 ? 0 : 1;
    if (main) mains.push(h);
    // prises de cote : raccourcis, detours, fruits
    if (i > 1 && n && rr() < .40) { const s = rr() < .5 ? -1 : 1, q = { b: p.b, x: p.x + s * rs(3, 4.6), y: p.y + rs(-.4, 2.2) }; nudge(q, .7); let near = false; for (let j = 0; j < nH; j++) if (H[j].on && hypot(H[j].lx - q.x, H[j].ly - q.y) < 1.9) near = true; for (const m of o) if (hypot(m.x - q.x, m.y - q.y) < 1.9) near = true; if (!near) { const e = hold(pr.star && rr() < .6 ? 13 : pr.ice && rr() < .4 ? 10 : dry && rr() < .5 ? 7 : 0, q.b, q.x, q.y); e.c = rr() < .5 ? 0 : 1; e.main = -3; if (rr() < .30) e.pom = 1; for (let j = 0; j < 3; j++) fly(q.b, q.x + rs(-.8, .8), q.y + 1 + j * .7); } }
    if (n && i > 1 && rr() < .5 && !main | rr() < .42) for (let j = 1; j < 4; j++) fly(j < 2 ? p.b : n.b, lerp(p.x, n.x, j / 4), lerp(p.y, n.y, j / 4) + sin(j / 4 * PI) * 1.3);
  }
}
let nQ = 0; function fly(b, x, y) { if (nQ >= Q.length - 20) return; const q = Q[nQ++]; q.on = true; q.b = B[b]; q.lx = x; q.ly = y; q.ph = rr() * TAU; q.mag = 0; }
function decorate(g) {
  nD = 0; const put = (s, b, x, y, k, r) => { if (nD >= D.length) return; const d = D[nD++]; d.s = A[s]; d.b = B[b]; d.lx = x; d.ly = y; d.k = k; d.f = rr() < .5 ? -1 : 1; d.r = r || 0; };
  const c = 1; for (const [b, n] of [['torso', 20], ['head', 9], ['thigh', 6], ['shin', 4], ['foot', 4], ['arm', 5], ['fore', 3], ['footF', 3], ['armF', 4]]) {
    const m = K.defs[R.gi].meta[b.replace('F', '')]; for (let i = 0, q = 0; q < n && i < n * 14; i++) {
      const s = g.decor[rr() * g.decor.length | 0], ic = s === 'icic0', x = rs(m.x0 + 3, m.x1 - 3), y = rs(m.y0 + 2, m.y1);
      if (ic ? K.inside(b, x, y) && !K.inside(b, x, y - 1.2) && y > m.y0 + 6 : ok(b, x, y - .5, .8) && !K.inside(b, x, y + 1.4)) { if (b === 'torso' && y > g.top - 5 && x > g.J.pelvis[0] - 31 && x < g.J.pelvis[0] + 9) continue; if (b === 'head' && x > g.brow[0] - 7) continue; put(s, b, x, y + (ic ? 0 : .2), rs(.75, 1.35) * (s === 'ruin0' ? 1.3 : 1), rs(-.07, .07)); q++; }
    }
  }
}
function build(gi, hum) {
  R.gi = gi; R.hum = hum || 0; const g = GEANTS[gi]; seed = floor(random() * 1e9); K.use(gi); for (const h of H) h.on = false; for (const q of Q) q.on = false; for (const f of FX) f.on = false; for (const k of RK) k.on = false; nH = nQ = 0; mains = [];
  const st = { b: 'foot', x: g.route[0][1] + 6.5, y: 0, kind: '' }, o = path(g.route, st); lay(o, true); H[0].b = null; H[0].ly = 0; R.mainN = o.length;
  const a0 = { b: g.bras[0][0], x: g.bras[0][1], y: g.bras[0][2], kind: '' }; const near = o.reduce((m, p) => hypot(p.x - a0.x, p.y - a0.y) < hypot(m.x - a0.x, m.y - a0.y) ? p : m), br = path(g.bras, near); R.armY = near.y; lay(br, false);
  { const J = g.J; for (const [x, y] of [[-3, -5], [4, -9], [0, -14]]) { const p = { b: 'hand', x: J.wrist[0] + 3 + x, y: J.wrist[1] + y }; nudge(p, .6); let free = true; for (let i = 0; i < nH; i++) if (H[i].b === B.hand && hypot(H[i].lx - p.x, H[i].ly - p.y) < 2) free = false; if (free) hold(0, 'hand', p.x, p.y).main = -2; } }
  nS = nH; decorate(g); K.step(DT); pos(1);
}
const o2 = { x: 0, y: 0 };
/* position des prises : portees par les os, plus leur mouvement propre */
function pos(first) {
  const t = S.t; for (let i = 0; i < nH; i++) {
    const h = H[i]; if (!h.on) continue; if (h.t === 14 || h.t === 15) { h.x += h.vx * DT; h.y += h.vy * DT; continue; }
    const px = h.x, py = h.y; if (h.b) K.at(h.b, h.lx, h.ly, o2); else { o2.x = h.lx; o2.y = h.ly; }
    let x = o2.x, y = o2.y;
    if (h.t === 11) { const a = h.ph + R.ga; h.ox = x; h.oy = y; x += cos(a) * h.r; y += sin(a) * h.r; }
    else if (h.t === 6) { const a = .55 * sin(R.t * 1.55 + h.ph) + (P.h === h ? P.sw * .15 : 0); h.ox = x; h.oy = y + 2.6; x += sin(a) * 2.6; y += 2.6 - cos(a) * 2.6; h.rot = a; }
    else if (h.t === 10) y -= h.slip;
    h.x = x; h.y = y; if (first) h.vx = h.vy = 0; else { h.vx += ((x - px) / DT - h.vx) * .12; h.vy += ((y - py) / DT - h.vy) * .12; }
  }
}
const hot = h => sin(h.y * .16 - S.t * 1.5);        // meme vague que dans le shader ; > .5 : brulant
const geyser = h => ((R.t + h.ph) % 4.2);           // < 1.1 : jaillit ; > 3.2 : gargouille

/* ===================================================================== effets */
let fi = 0;
function fx(k, x, y, vx, vy, d, s, s1, r, g, b, a, add, gr) { const f = FX[fi = (fi + 1) % FX.length]; f.on = true; f.k = k; f.x = x; f.y = y; f.vx = vx; f.vy = vy; f.t = 0; f.d = d; f.s = s; f.s1 = s1; f.r = r; f.g_ = g; f.b = b; f.a = a; f.add = !!add; f.g = gr || 0; f.rot = random() * TAU; f.vr = 0; return f; }
function burst(x, y, n, r, g, b, sp, add) { for (let i = 0; i < n; i++) { const a = random() * TAU, v = rnd(.3, 1) * sp; fx(A.dot, x, y, cos(a) * v, sin(a) * v, rnd(.3, .7), rnd(.08, .2), 0, r, g, b, 1, add, -4); } }
function dust(x, y, n, k = 1) { const c = GEANTS[R.gi].fog; for (let i = 0; i < n; i++) fx(A.puff, x + rnd(-.5, .5) * k, y, rnd(-1.4, 1.4) * k, rnd(-.2, 1), rnd(.4, .9), .3 * k, 1.1 * k, c[0], c[1], c[2], .5); }
function ringFx(x, y, s, r, g, b, d = .7) { fx(A.circ, x, y, 0, 0, d, .4, s, r, g, b, .9, true).rot = 0; }
let sayT = 0; const nb = t => t.replace(/ ([:!?;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
/* Braise, Givre et Veilleuse sont des geantes */
const gen = t => GEANTS[R.gi].f ? t.replace(/\bIl\b/g, 'Elle').replace(/\bil\b/g, 'elle').replace('content ', 'contente ') : t;
function say(t, s = 2.2, c = '') { if (mode === 'over' || mode === 'home') return; const e = $('say'); e.textContent = nb(gen(t)); e.className = 'on ' + c; sayT = s; }
const once = (k, t, s) => { if (R.seen[k]) return false; R.seen[k] = 1; say(t, s || 3.2); return true; };
function shake(v) { camS = max(camS, v); }

/* ===================================================================== grimpeur */
function energy(v) { P.en = clamp(P.en + v, 0, P.enM); }
function coin(n, x, y) { R.cf += n * (1 + .15 * up(8)); const k = floor(R.cf); R.cf -= k; R.coins += k; }
function attach(h, quiet) {
  P.h = h; P.last = h; P.dbl = 0; P.tgt = null; P.swv = clamp(P.vx * .16, -2.6, 2.6); P.sq = 1; P.air = 0; P.sw = 0; h.st = 0;
  const s = stand(h.t); P.st = s ? 'stand' : 'hang'; P.ox = s ? clamp(P.x - h.x, -1.1, 1.1) : 0; if (h.t === 15) P.ox = 0; R.col = h.t === 13 ? 1 - h.c : -1;
  P.x = h.x + P.ox; P.y = h.y; P.y0 = h.y; P.vx = P.vy = 0; R.combo++;
  if (h.main > 0) R.prog = max(R.prog, h.main);
  if (quiet) return;
  Snd.play(h.t === 12 ? 'bell' : h.t === 10 ? 'ice' : 'grab', h.t === 12 ? Snd.deg(h.id % 5) : rnd(-2, 2), h.t === 12 ? .5 : .55); buzz(8); if (h.t !== 14 && h.t !== 15) for (let i = 0; i < 4; i++) fx(A.dot, h.x + rnd(-.4, .4), h.y, rnd(-1, 1), rnd(-1, .5), .5, .09, 0, .75, .68, .58, 1, false, -9);
  if (R.chainT > 0) { R.chain++; if (pw('elan') && R.chain % 3 === 0) { energy(12); ringFx(P.x, P.y, 2.4, .5, 1, .6); } } else R.chain = 0; R.chainT = 1.9;
  if (h.pom) { h.pom = 0; energy(24); Snd.play('fly', 5, .6, 1); burst(h.x, h.y, 12, 1, .5, .2, 4); say('Fruit : endurance rendue', 1.2); }
  if (h.t === 12 && !h.done) { h.done = 1; coin(3); R.aw = max(0, R.aw - .02); ringFx(h.x, h.y - .4, 4, 1, .85, .4); }
  if (s) { P.ch = ropeMax(); if (h.t !== 15) P.safe = h; if (h.t === 2) camp(h); if (h.t === 3 && !h.done) startHeal(h); if (h.t === 4) startSong(h); if (h.t === 15) energy(26); }
  if (h.goat) { h.goat = 0; coin(15); energy(20); Snd.play('goat', 0, .9, 1); burst(h.x, h.y + 1, 16, 1, .9, .7, 5); say('Chevrette sauvée ! +15 lucioles', 2.2, 'good'); }
  if (h.t === 5 || h.t === 9 && geyser(h) < 1.1) spring(h);
  else if (h.t === 9) once('gey', 'Un évent ! Son jet te propulse.');
  if (h.t === 7) once('crumb', 'Prise fendue : elle va céder !'); if (h.t === 6) once('vine', 'La liane se balance : lâche au bon moment.');
}
/* le ballon et les oies deposent toujours sur une vraie prise de la route */
function lift(h, vy) {
  let n = null; const g = GEANTS[R.gi].g * R.grav; for (let i = min(mains.length - 1, R.prog + 4); i > max(0, R.prog - 2) && !n; i--) { const m = mains[i], d = m.y - P.y; if (usable(m, null) && abs(m.x - P.x) < 8 && d < 5 && d > -4) n = m; }
  P.st = 'air'; P.h = null; P.from = h; P.fromT = 2; P.y0 = P.y; P.air = 0; P.tgt = null; P.vx = 0; P.vy = vy; if (!n) return;
  const d = n.y - P.y; P.vy = max(vy, sqrt(2 * g * max(.1, d + 1.2))); const T = (P.vy + sqrt(max(0, P.vy * P.vy - 2 * g * d))) / g; P.vx = (n.x - P.x) / T; P.tgt = n; P.eta = T; if (abs(P.vx) > .4) P.dir = P.vx > 0 ? 1 : -1;
}
function spring(h) { P.st = 'air'; P.h = null; P.from = h; P.fromT = .35; P.vy = sqrt(2 * GEANTS[R.gi].g * R.grav * 7.4); const n = mains[min(mains.length - 1, max(0, h.main) + 2)]; P.vx = clamp(n ? (n.x - h.x) * .8 : 0, -4.5, 4.5); P.tgt = null; P.y0 = h.y; P.sq = -1; Snd.play(h.t === 5 ? 'boing' : 'fire', 0, .8); shake(.12); if (h.t === 5) h.st = 1; else for (let i = 0; i < 12; i++) fx(A.glow, h.x + rnd(-.4, .4), h.y, rnd(-1, 1), rnd(5, 14), .7, .7, .2, 1, .5, .12, .9, true); }
const boost = () => (R.gi === 0 && S.inh > .15 ? 1.13 : 1) * (R.hic > 0 ? 1.18 : 1);
function launch(dx, dy, p, hitH, eta) {                 // dx,dy unitaires
  const h = P.h, v = (5 + (vMax() - 5) * p) * boost() * sqrt(R.grav > .9 ? 1 : .86); P.from = h; P.fromT = .5; P.st = 'air'; P.h = null; P.y0 = P.y; P.air = 0;
  P.vx = dx * v + (h ? clamp(h.vx, -3, 3) * .35 : 0); P.vy = dy * v + (h ? clamp(h.vy, -2, 2) * .3 : 0); P.tgt = hitH; P.eta = eta; if (abs(P.vx) > .4) P.dir = P.vx > 0 ? 1 : -1; R.jumps++;
  energy(-(1.5 + 3.1 * p) * (.6 + .4 * GEANTS[R.gi].fat)); P.sq = -1; Snd.play('jump', p * 5 - 2, .5); dust(P.x, P.y - .8, 3, .7); if (boost() > 1.05) { ringFx(P.x, P.y, 3, .7, 1, .7); if (R.gi === 0 && !R.seen.insp) once('insp', 'Son souffle te porte !', 1.6); }
  if (h && h.t === 7) h.st = max(h.st, 1.2);
}
const grav = () => GEANTS[R.gi].g * R.grav;
const usable = (h, from) => h.on && h.off <= 0 && h !== from && !(h.t === 13 && R.col >= 0 && h.c !== R.col);
/* une prise attrape-t-elle ce point ? meme regle en vol et dans la prevision */
function catches(h, x, y, vy, r) {
  const dx = x - h.x, dy = y - h.y; if (stand(h.t)) return h.t === 15 ? abs(dx) < 1.2 && dy < 1 && dy > -.8 : abs(dx) < 1.75 + (r - .82) * .5 && (vy <= .5 ? dy < .55 && dy > -.75 : dy < .3 && dy > -.45 && abs(dx) < 1);
  const k = h.t === 14 ? r + .35 : vy > 5 ? r * .72 : r; return dx * dx + dy * dy < k * k;
}
function predict() {
  const v = (5 + (vMax() - 5) * AIM.p) * boost() * sqrt(R.grav > .9 ? 1 : .86), h = P.h, r = reach(), g = grav(); let x = P.x, y = P.y, vx = AIM.dx * v + clamp(h.vx, -3, 3) * .35, vy = AIM.dy * v + clamp(h.vy, -2, 2) * .3; const c = R.col; AIM.hit = null; nDot = 0; const d = 1 / 45;
  for (let i = 0; i < 90; i++) {
    vy -= g * d * (pw('plume') && vy < 0 ? .5 : 1); vx += R.wind * d; x += vx * d; y += vy * d; if (i % 2 === 0 && nDot < 40) { DOT[nDot * 2] = x; DOT[nDot++ * 2 + 1] = y; }
    if (i > 5) for (let j = 0; j < nH; j++) { const q = H[j]; if (usable(q, h) && abs(q.x - x) < 3 && catches(q, x, y, vy, r)) { AIM.hit = q; AIM.eta = i * d; DOT[nDot * 2] = q.x; DOT[nDot++ * 2 + 1] = q.y; return; } }
    if (y < P.y - 9) return;
  }
}
function aimUpdate() {
  const f = min(innerWidth, innerHeight * .62) * .34, dx = AIM.sx - AIM.x, dy = -(AIM.sy - AIM.y), l = hypot(dx, dy); AIM.on = l > f * .14; if (!AIM.on) return; AIM.moved = true;
  AIM.p = clamp((l - f * .14) / (f * .86), 0, 1); AIM.dx = dx / l; AIM.dy = dy / l;
}
function bestRope() {
  let b = null, s = -1e9; const L = ropeLen(); for (let i = 0; i < nH; i++) { const h = H[i]; if (!usable(h, null) || h === P.from && P.fromT > 0) continue; const dx = h.x - P.x, dy = h.y - P.y, d = hypot(dx, dy); if (d > L || d < .8 || dy < -1.5) continue; const q = dy * 1.0 - abs(dx) * .45 + (h.main >= 0 ? 1.3 : 0) + (stand(h.t) ? .6 : 0) + (dx * P.dir > 0 ? .4 : 0); if (q > s) { s = q; b = h; } }
  return b;
}
function rope() {
  if (P.st !== 'air') return false;
  if (P.ch > 0) { const h = bestRope(); if (h) { P.ch--; P.st = 'rope'; P.tgt = h; P.rT = 0; P.rx = P.x; P.ry = P.y; Snd.play('rope', 0, .8); buzz(12); R.roped = 1; return true; } }
  if (pw('dble') && !P.dbl) { P.dbl = 1; P.vy = max(P.vy, 0) * .3 + vMax() * .72; P.vx += P.dir * 1.5; P.tgt = null; P.y0 = max(P.y0, P.y); Snd.play('jump', 7, .7); ringFx(P.x, P.y - .5, 2, 1, 1, 1, .4); return true; }
  return false;
}
function knock(c, vx) { if (P.h && (P.h.t === 3 || P.h.t === 4 || P.h.t === 2)) return; energy(-c); P.hurt = .5; Snd.play('hurt', 0, .8); buzz([20, 30, 40]); shake(.35); P.from = P.h; P.fromT = .6; P.h = null; P.st = 'air'; P.vx = vx; P.vy = 5.5; P.tgt = null; P.y0 = P.y; AIM.on = false; R.chain = 0; }
function recall() { P.st = 'recall'; P.rT = 0; P.rx = P.x; P.ry = P.y; P.tgt = P.last && P.last.t !== 14 && P.last.t !== 15 ? P.last : P.safe; P.tgt.off = 0; P.tgt.st = 0; P.tgt.slip = 0; energy(-fallCost()); R.falls++; R.combo = 0; Snd.play('rope', -7, .9); buzz(30); if (P.en > 0) say(R.falls === 1 ? 'La corde te rattrape, mais elle te coûte cher' : 'Rattrapé !', 1.6, 'bad'); }

function stepP() {
  const g = grav(); P.fromT -= DT; P.hurt = max(0, P.hurt - DT); P.sq *= .93; R.chainT -= DT; let h = P.h;
  if (P.st === 'hang' || P.st === 'stand') {
    P.x = h.x + P.ox; P.y = h.y; P.swv += (-P.sw * 26 - P.swv * 2.6 - (R.wind + h.vx * 1.5) * .12) * DT; P.sw += P.swv * DT; h.st += DT;
    if (P.st === 'hang') {
      energy(-drain() * DT * (AIM.down ? 1 : 1));
      if (h.t === 7) { if (h.st > 1.9) { h.off = 5; dust(h.x, h.y, 6); for (let i = 0; i < 7; i++) fx(A.dot, h.x + rnd(-.5, .5), h.y, rnd(-2, 2), rnd(-1, 2), .9, .22, .1, .6, .5, .38, 1, false, -20); Snd.play('hurt', 6, .5); P.st = 'air'; P.from = h; P.fromT = 1; P.h = null; P.vy = 1; P.vx = 0; P.y0 = P.y; } }
      else if (h.t === 10) { h.slip += DT * (.5 + h.slip * .35); if (h.slip > 1.9) { P.st = 'air'; P.from = h; P.fromT = .6; P.h = null; P.vy = -1; P.vx = 0; P.y0 = P.y; Snd.play('ice', -5, .8); } }
      else if (h.t === 8) { if (hot(h) > .5) { energy(-15 * DT); P.hurt = max(P.hurt, .15); if (random() < .25) fx(A.puff, P.x + rnd(-.3, .3), P.y + .2, rnd(-.4, .4), 2, .6, .2, .7, .9, .85, .8, .35); if (!R.hotS || R.t - R.hotS > .45) { R.hotS = R.t; Snd.play('fire', 3, .5); buzz(10); } } }
      else if (h.t === 9 && geyser(h) < 1.0 && h.st > .1) spring(h);
      else if (h.t === 14) { h.st += 0; if (h.st > 5.2 || h.st > 2 && h.y > mains[min(mains.length - 1, R.prog + 4)].y) { h.off = 9; lift(h, 6); say('Merci, les oies !', 1.2); } }
      if (P.en <= 0) exhausted();
    } else if (h.t === 16 || h.res > 0 && P.en < P.enM && !heal && !song) { const k = 22 * (1 + .15 * up(6)) * DT; energy(k); if (h.t !== 16) h.res -= k / (h.t === 2 ? 90 : 48) / (1 + .15 * up(6)); }
    if (h.t === 15) { const n = mains[min(mains.length - 1, R.prog + 3)]; h.vx += (clamp((n.x - 1.5 - h.x) * .9, -2.2, 2.2) - h.vx) * .012; h.vy += (clamp((n.y + 1 - h.y) * .9, -1, 2.6) - h.vy) * .012; } if (h.t === 15 && (h.st > 5 || h.st > 2.6 && abs(h.vy) < .5) || !h.on) { h.life = -1; h.off = 9; h.vy = 5; lift(h, 6); }
  } else if (P.st === 'air') {
    P.air += DT; P.vy = max(-19, P.vy - g * DT * (pw('plume') && P.vy < 0 ? .5 : 1)); P.vx += R.wind * DT;
    if (P.tgt) { const T = P.eta - P.air; if (!usable(P.tgt, null) || T < -.5) P.tgt = null; else if (T > .03) { const ex = P.tgt.x - (P.x + P.vx * T), ey = P.tgt.y - (P.y + P.vy * T - .5 * g * T * T); P.vx += clamp(2 * ex / (T * T), -26, 26) * DT; P.vy += clamp(2 * ey / (T * T), -22, 22) * DT; } }     // la prevision tient sa promesse meme si la prise bouge
    P.x += P.vx * DT; P.y += P.vy * DT; P.rot += (clamp(-P.vx * .05, -.5, .5) - P.rot) * .08;
    const r = reach(); let b = null, bd = 9; for (let i = 0; i < nH; i++) { const q = H[i]; if (abs(q.x - P.x) > 3 || abs(q.y - P.y) > 2 || !usable(q, P.fromT > 0 || P.tgt ? P.from : null)) continue; if (P.air < .1 && q !== P.tgt) continue; if (catches(q, P.x, P.y, P.vy, r)) { const d = hypot(q.x - P.x, q.y - P.y) - (q === P.tgt ? .5 : 0); if (d < bd) { bd = d; b = q; } } }
    if (b) attach(b); else if (P.y < P.y0 - 12 || P.y < -3 || abs(P.x - (P.last ? P.last.x : 0)) > 16) { if (P.en - fallCost() <= 0 && !pw('phenix') && !M.god) { P.en = 0; exhausted(); } else recall(); }
  } else if (P.st === 'rope') {
    P.rT += DT; const q = P.tgt; if (P.rT > .11) { const dx = q.x - P.x, dy = q.y - P.y, d = hypot(dx, dy), v = 25 * DT; if (d < .6 || P.rT > 1.4) { P.x = q.x; P.vx = dx * 2; attach(q); } else { P.x += dx / d * v; P.y += dy / d * v; P.dir = dx > 0 ? 1 : -1; P.rot = clamp(-dx / d, -.7, .7); } }
  } else if (P.st === 'recall') { P.rT += DT / .75; const t = smooth(min(1, P.rT)); P.x = lerp(P.rx, P.tgt.x, t) + sin(t * PI) * 1.2; P.y = lerp(P.ry, P.tgt.y, t); if (P.rT >= 1) { P.vx = 0; const q = P.tgt; attach(q, true); if (P.en <= 0) exhausted(); } }
  else if (P.st === 'lost') { P.vy = max(-7, P.vy - 12 * DT); P.y += P.vy * DT; P.x += sin(R.t * 2) * DT; P.rot = sin(R.t * 3) * .3; }
  for (let i = 0; i < nH; i++) { const q = H[i]; if (q.off > 0) { q.off -= DT; if (q.off <= 0) { q.st = 0; } } if (q.t === 10 && q !== P.h) q.slip = max(0, q.slip - DT * .8); if (q.t === 5 && q.st > 0) q.st -= DT * 3; }
}
function exhausted() {
  if (R.over || M.god) { P.en = max(P.en, 1); return; }
  if (pw('phenix') && !R.phen) { R.phen = 1; P.en = P.enM * .55; say('Seconde chance !', 2, 'good'); ringFx(P.x, P.y, 6, 1, .7, .3, 1); Snd.play('ok', 0, .7, 1); if (P.st === 'air') { P.tgt = P.last; recall(); P.en = P.enM * .55; } return; }
  P.st = 'lost'; P.h = null; P.vy = 2; AIM.on = false; R.over = 1; R.overT = 2.1; R.fail = R.falls > 3 ? 'chutes' : 'souffle'; Snd.play('sigh', -4, .7); Snd.play('hurt', -5, .6); say('À bout de forces…', 2, 'bad'); shake(.3);
}

/* ===================================================================== campement : panorama puis choix */
let campH = null;
function camp(h) { if (h.done) return; h.done = 1; R.camp++; h.ci = h.b === B.shin ? 0 : h.b === B.torso ? 1 : 2; R.ci = h.ci; P.en = min(P.enM, P.en + 30); AIM.on = AIM.down = false; campH = h; pano = 3.0; Snd.play('ok', 0, .5, 1); say(['Le genou de ' + GEANTS[R.gi].nom, GEANTS[R.gi].village, 'Au sommet du crâne'][h.ci], 2.8); if (h.ci === 1) for (let i = 0; i < 14; i++) setTimeout(() => fx(A.dot, h.x + rnd(-14, 14), h.y + 8, rnd(-1, 1), rnd(2, 6), 2.2, .3, .1, rnd(.6, 1), rnd(.3, .9), rnd(.2, .5), 1, false, -3), i * 40); }
function cards() {
  const l = POUVOIRS.filter(p => !R.pw.includes(p.id)), o = []; while (o.length < 3) o.push(l.splice(random() * l.length | 0, 1)[0]); R.offer = o; mode = 'camp'; show('camp'); $('say').className = ''; sayT = 0;
  $('cT').textContent = ['Premier repos', 'Le village t’acclame', 'Dernier repos'][R.ci]; $('cL').innerHTML = o.map((p, i) => `<button data-i="${i}">${ico(p)}<b>${p.n}</b><span>${nb(p.d)}</span></button>`).join('');
}
const ico = p => `<svg viewBox="0 0 24 24" class="${p.s ? 's' : ''}"><path d="${p.i}"/></svg>`;
function take(i) { const p = R.offer[i]; R.pw.push(p.id); if (p.id === 'miel') { P.enM *= 1.25; P.en = P.enM; } if (p.id === 'croc') P.ch = ropeMax(); mode = 'play'; show('play'); R.shT = max(R.shT, 7); R.evT = max(R.evT, 5); Snd.play('ok', 5, .4, 1); say(p.n, 1.4, 'good'); if (p.id === 'dble') setTimeout(() => mode === 'play' && say('Grappin vide ? Touche encore : second élan', 2.4), 1500); }

/* ===================================================================== peines : cinq gestes */
function startHeal(h) { heal = { h, k: R.gi, p: 0, t: 0, n: 0, pull: 0, g: 0, gt: 2, ok: 0, a: 0, bad: 0 }; AIM.on = AIM.down = false; say(['Tire vers l’extérieur, d’un coup sec', 'Frotte vite, de gauche à droite', 'Garde le doigt posé. Lâche quand le givre revient', 'Touche quand l’aiguille passe sur la clé', 'Appuie quand elle inspire, lâche quand elle souffle'][heal.k], 60, 'low'); Snd.play('sigh', -3, .6); }
function healGesture(e) {                                // e : 'down' | 'move' | 'up'
  const w = heal; if (!w || w.ok) return;
  if (w.k === 0) { if (e === 'move') w.pull = clamp(hypot(AIM.x - AIM.sx, AIM.y - AIM.sy) / (innerWidth * .36), 0, 1); if (e === 'up') { if (w.pull > .72) { w.n++; w.p = w.n / 3; Snd.play('hurt', 4, .7); Snd.play('roar', 7, .35); shake(.4); buzz(35); dust(w.h.x + 1.5, w.h.y + 1.5, 6); S.sh = max(S.sh, .5); } w.pull = 0; } }
  if (w.k === 1 && e === 'move') { const d = abs(AIM.x - (w.lx ?? AIM.x)); w.lx = AIM.x; w.p += d / innerWidth * .19; if (random() < .4) { fx(A.puff, w.h.x + 2 + rnd(-1, 1), w.h.y + 1.5, rnd(-2, 2), rnd(1, 4), .9, .4, 1.5, .5, .42, .42, .6); if (random() < .2) Snd.play('fire', rnd(-3, 3), .4); } }
  if (w.k === 3 && e === 'down') { const d = abs(((w.a - w.g + PI * 3) % TAU) - PI); if (d < .42) { w.n++; w.p = w.n / 4; w.g = random() * TAU; Snd.play('bell', w.n * 3, .5); buzz(20); burst(w.h.x + 1.8, w.h.y + 1.6, 12, 1, .8, .3, 6, true); } else { w.bad = .3; Snd.play('hurt', 0, .4); } }
}
function stepHeal() {
  const w = heal; w.t += DT; w.bad = max(0, w.bad - DT);
  if (w.ok) { w.ok += DT; if (w.ok > 1.5) { heal = null; $('say').className = ''; } return; }
  if (w.k === 1) w.p = max(0, w.p - DT * .05);
  if (w.k === 2) { w.gt -= DT; if (w.gt < 0) { w.g = w.g ? 0 : 1; w.gt = w.g ? .95 : rnd(1.3, 2.1); if (w.g) { Snd.play('ice', 0, .8); buzz(15); } } if (AIM.down) { if (w.g && w.gt < .58) { w.p = max(0, w.p - DT * .8); w.bad = .1; } else if (!w.g) w.p += DT * .27; } }
  if (w.k === 3) w.a += DT * (2.9 + w.n * .45);
  if (w.k === 4) { const c = w.t % 4 / 4, inh = c < .5; if (AIM.down === inh) w.p += DT * .135; else w.p = max(0, w.p - DT * .06); w.a = inh ? c * 2 : 2 - c * 2; }
  if (w.p >= 1) {
    w.ok = .01; w.h.done = 1; R.flow++; R.aw = max(0, R.aw - .30); energy(P.enM); R.calmT = 3; const g = GEANTS[R.gi]; say(R.flow === 1 ? 'Il soupire. Il a moins mal.' : 'Encore un poids en moins.', 2.4, 'good'); ringFx(w.h.x + 1.8, w.h.y + 1.6, 22, .8, 1, .7, 1.6); burst(w.h.x + 1.8, w.h.y + 1.6, 26, 1, .8, .6, 9); Snd.play('sigh', 0, .9, 1); Snd.play('ok', 0, .7, 1); buzz([15, 40, 15]); S.sh = 0; R.shT = rnd(16, 22); coin(8);
    for (let i = 0; i < 18; i++) fx(A.dot, w.h.x + rnd(-6, 6), w.h.y + rnd(-6, 6), rnd(-1, 1), rnd(.5, 3), 2, .22, .05, 1, .75, .55, 1);
  }
}

/* ===================================================================== berceuse, sur le front */
function startSong(h) { AIM.on = AIM.down = false; const m = Snd.MEL[R.gi]; const n = []; let t = 2.6; const b = .56; for (const [d, l] of m) { n.push({ t, d, l, st: 0 }); t += l * b; } song = { h, n, t: 0, i: 0, hit: 0, end: t + .8, ok: 0, f: 0, all: n.length, tries: song ? song.tries + 1 : 1, miss: 0 }; say('Chante la berceuse : touche quand le cercle se referme', 3.4, 'low'); S.sh = 0; R.ev = null; R.sh = 0; R.gust = 0; }
function songTap() { const s = song; if (!s || s.ok) return; let b = null; for (const n of s.n) if (!n.st) { b = n; break; } if (!b) return; const e = abs(s.t - b.t); if (e > .42) return; if (e < .24) { b.st = 1; s.hit++; s.f = 1; Snd.play('flu', Snd.deg(b.d) , .85, 1); Snd.play('mar', Snd.deg(b.d), .4, 1); buzz(12); ringFx(s.h.x + 1.5, s.h.y + 2, e < .11 ? 7 : 4, 1, .85, .6, .8); if (e < .11) burst(s.h.x + 1.5, s.h.y + 2, 8, 1, .9, .6, 5, true); } else songMiss(b); }
function songMiss(b) { b.st = 2; song.miss++; Snd.play('hurt', -4, .35); S.sh = max(S.sh, .5); shake(.15); energy(-3); if (P.en < 4) P.en = 4; }
function stepSong() {
  const s = song; s.t += DT; s.f = max(0, s.f - DT * 2); for (const n of s.n) if (!n.st && s.t > n.t + .26) songMiss(n);
  if (!s.ok && s.t > s.end) { if (s.hit >= s.all * .6) { s.ok = 1; R.perf = s.miss === 0; if (R.perf) R.flow++; win(); } else { say('Il n’a pas tout entendu. Reprends doucement.', 2.6); Snd.play('roar', 3, .5); energy(-6); if (P.en < 8) P.en = 8; startSong(s.h); song.t = -.6; } }
}
function win() {
  R.won = true; R.over = 0; mode = 'outro'; show('outro'); const g = GEANTS[R.gi], last = R.gi === 4 && !R.march; outro = { t: 0, last, i: -1, lines: last ? [[5, g.mot.join(' ')], [10.5, 'Alors tu ne l’endors pas.'], [15, 'Tu lui demandes : « Où veux-tu aller ? »'], [20.5, 'Elle fait un pas. Puis un autre.'], [26, 'Derrière elle, les autres se lèvent.'], [31.5, 'Depuis ce matin-là, les villages voyagent.'], [37, 'Fin']] : [[3.4, g.mot[0]], [6.6, g.mot[1]]], end: last ? 43 : 10.5 };
  Snd.play('ok', 0, .8, 1); Snd.play('sigh', -2, .9, 1); $('say').className = ''; R.aw = 0; R.calmT = 99; const gain = 30 + R.gi * 12 + R.flow * 15; coin(gain); R.gain = gain;
  const f = (heal ? 0 : 0) | (R.peines | 0); save.met = max(save.met, R.gi + 1); if (!R.march) { save.done[R.gi] = max(save.done[R.gi], 1 + R.flow); save.best[R.gi] = save.best[R.gi] ? min(save.best[R.gi], R.t) : R.t; save.open = max(save.open, min(5, R.gi + 2)); if (R.gi === 4) save.end = 1; } store();
}

/* ===================================================================== secousses et surprises */
const WEIGHT = [['main', 'oies', 'chevre', 'hoquet', 'chute', 'reve'], ['chute', 'main', 'hoquet', 'oies', 'chevre', 'reve'], ['oies', 'chute', 'main', 'chevre', 'reve', 'hoquet'], ['hoquet', 'main', 'chute', 'oies', 'chevre', 'reve'], ['reve', 'oies', 'main', 'chute', 'chevre', 'hoquet']];
function deck() { const d = WEIGHT[R.gi].slice(), f = save.runs < 2 ? [d.shift()] : []; while (d.length) f.push(d.splice(random() * d.length | 0, 1)[0]); return f; }
function event(k) {
  const e = R.ev = { k, t: 0, n: 0, s: 0 }; R.evN = (R.evN || 0) + 1;
  if (k === 'main') { const J = GEANTS[R.gi].J; K.at(B.torso, J.sh[0], J.sh[1], o2); const wx = P.x + 1.5, wy = P.y + 14; if (hypot(wx - o2.x, wy - o2.y) > 60 || P.h && (P.h.b === B.arm || P.h.b === B.fore || P.h.b === B.hand)) return event(R.deck.length ? R.deck.shift() : 'oies'); S.hx = wx; S.hy = wy; S.hkT = 1; const n = mains[min(mains.length - 6, R.prog + 9)]; e.x = n.x; e.y = n.y + 12; say('Il se gratte. Monte sur sa main !', 3); Snd.play('roar', 5, .5); }
  if (k === 'oies') { const s = random() < .5 ? -1 : 1; for (let i = 0; i < 5; i++) { const h = hold(14, null, 0, 0); h.x = P.x - s * (10 + i * 2.6); h.y = P.y + 1.5 + (i % 3) * 1.7; h.vx = s * 3.6; h.vy = .5; h.fl = s; h.main = -4; } say('Des oies ! Attrape-les au vol', 2.6); Snd.play('goat', 9, .5, 1); }
  if (k === 'chute') { say('Chute ' + (GEANTS[R.gi].debris[0] === 'é' ? 'd’' : 'de ') + GEANTS[R.gi].debris + ' ! Écarte-toi des traits', 2.4, 'bad'); Snd.play('roar', 9, .5); }
  if (k === 'reve') { say('Il rêve qu’il vole…', 3); Snd.play('flu', 12, .5, 1); }
  if (k === 'chevre') { let b = null, bd = 99; for (let i = 0; i < nH; i++) { const h = H[i]; if (h.t !== 0 && h.t !== 13 && h.t !== 10 || h.main >= 0 || h.main === -4) continue; const d = hypot(h.x - P.x, h.y - P.y - 5); if (h.y > P.y + 1 && d < bd) { bd = d; b = h; } } if (!b || bd > 9) return event('oies'); b.goat = 1; e.h = b; say('Une chevrette est coincée, là-haut !', 2.6); Snd.play('goat', 0, .8, 1); }
  if (k === 'hoquet') say('Il a le hoquet ! Bondis en même temps', 2.6);
}
function stepEv() {
  const e = R.ev; e.t += DT;
  if (e.k === 'main') { if (e.t > 5 && e.s === 0) { e.s = 1; } if (e.s === 1) { const d = hypot(e.x - S.hx, e.y - S.hy); if (d > .6 && e.t < 12) { const v = min(9, 2 + (e.t - 5) * 4) * DT; S.hx += (e.x - S.hx) / d * v; S.hy += (e.y - S.hy) / d * v; } else e.s = 2, e.t = 12; } if (e.t > 16.5 || e.s === 2 && e.t > 14 && !(P.h && (P.h.b === B.hand || P.h.b === B.fore))) { S.hkT = 0; R.ev = null; } }
  else if (e.k === 'oies') { let n = 0; for (let i = 0; i < nH; i++) { const h = H[i]; if (h.t !== 14 || !h.on) continue; n++; if (P.h === h) { h.vx += (clamp((mains[min(mains.length - 1, R.prog + 4)].x - h.x) * .6, -2.4, 2.4) - h.vx) * .01; h.vy += (3.2 - h.vy) * .01; } else if (abs(h.x - P.x) > 26) h.on = false; } if (!n || e.t > 16) { for (let i = 0; i < nH; i++) if (H[i].t === 14 && P.h !== H[i]) H[i].on = false; R.ev = null; } }
  else if (e.k === 'chute') { if (e.n < 7 && e.t > .8 + e.n * .75) { e.n++; const k = RK[e.n]; k.on = true; k.x = P.x + rnd(-4.5, 4.5) * (e.n % 3 ? 1 : .3); k.w = 1.05; k.y = V.y + V.h * .5 + 2; k.v = 0; k.r = 0; } if (e.t > 8.5) R.ev = null; }
  else if (e.k === 'reve') { R.dream = min(1, R.dream + DT); if (e.t > 11) { R.ev = null; say('Il se rendort, tout redevient lourd', 1.8); } }
  else if (e.k === 'chevre') { if (!e.h.goat) R.ev = null; else if (e.t > 20) { e.h.goat = 0; R.ev = null; } }
  else if (e.k === 'hoquet') { const p = e.t % 1.9; if (p > 1.2 && e.n === floor(e.t / 1.9)) { e.n++; R.hic = .55; S.hop = 1.1; Snd.play('boing', -9, .6); shake(.22); ringFx(P.x, P.y, 3.2, 1, .95, .6, .5); } if (e.t > 10) R.ev = null; }
}
function stepWorld() {
  const g = GEANTS[R.gi], rate = 1 / 290 * (pw('chant') ? .5 : 1) * (HUMEURS[R.hum].k === 'leger' ? 1.6 : 1); if (!heal && !song) R.aw = min(1, R.aw + DT * rate); S.aw += ((R.over === 0 && R.won ? 0 : R.aw) - S.aw) * DT * .5;
  S.walkT = R.gi === 0 && R.prog < R.mainN * .22 ? 0 : (R.prog > 6 ? .45 + .55 * R.aw : 0) * (heal || song ? 0 : 1);
  R.hic = max(0, R.hic - DT); S.hop *= .985; const dr = R.ev && R.ev.k === 'reve'; if (!dr) R.dream = max(0, R.dream - DT); R.grav = lerp(1, .52, R.dream) * (HUMEURS[R.hum].k === 'plume' ? .72 : 1);
  // roues : elles changent de sens a chaque heure
  if (R.gi === 3) { R.gT -= DT; if (R.gT < 0) { R.gT = 11; R.gd = -R.gd; Snd.play('bell', -12, .7, 1); S.sh = max(S.sh, .25); ringFx(P.x, P.y, 9, 1, .8, .4, 1); if (!R.seen.heure) once('heure', 'L’heure sonne : les roues changent de sens', 2.4); } } R.gs = lerp(R.gs ?? 1, R.gd, .02); R.ga += R.gs * DT * 1.15;
  // vent
  const windy = R.gi === 2 || HUMEURS[R.hum].k === 'vent'; if (windy && R.prog > 7 && !heal && !song) { R.gustT -= DT; if (R.gustT < 0) { if (R.gust === 0) { R.gust = .001; R.gdir = random() < .5 ? -1 : 1; R.gustT = 4.6; once('vent', 'Rafale ! Vise contre le vent', 2.4); } else { R.gust = 0; R.gustT = rnd(5, 9); } } } const tw = R.gust ? R.gdir * 6.5 * min(1, (4.6 - R.gustT) / 1.1) * min(1, R.gustT) : 0; R.wind += (tw - R.wind) * .03;
  if (heal || song || pano > 0 || R.over) return;
  if (R.prog < 6) return;
  // secousse : prevenue, puis il faut serrer
  if (R.sh === 0) { R.shT -= DT * (1 + R.aw * .8); if (R.shT < 0 && !(R.ev && (R.ev.k === 'main' || R.ev.k === 'chute')) && P.h && P.h.t !== 14) { R.sh = 1; R.shT = 1.5; say('Serre ! Garde le doigt posé', 3.2, 'bad'); Snd.play('roar', 0, .9); buzz([60, 40, 60]); } }
  else { R.shT -= DT; if (R.sh === 1) { S.sh = max(S.sh, .22); shake(.05); if (R.shT < 0) { R.sh = 2; R.shT = 1.5; } } else { S.sh = 1; shake(.22); if (P.st === 'hang' && !AIM.down && !pw('ancre') && R.shT < 1.3) { knock(9, rnd(-3, 3)); say('Lâché ! Garde le doigt posé quand il secoue', 2.2, 'bad'); } if (R.shT < 0) { R.sh = 0; R.shT = rnd(19, 27); if (P.h) { say('Bien tenu', 1, 'good'); } } } }
  if (R.ev) stepEv(); else { R.evT -= DT; if (R.evT < 0 && R.sh === 0 && R.prog < R.mainN - 8 && (P.st === 'hang' || P.st === 'stand')) { if (!R.deck.length) R.deck = deck(); event(R.deck.shift()); R.evT = rnd(13, 20); } }
  if (up(7)) { R.bal -= DT; if (R.bal < 0 && P.st !== 'air' && !R.ev) { R.bal = 75 - 9 * up(7); const h = hold(15, null, 0, 0); h.x = clamp(P.x + (P.x > 0 ? -3.4 : 3.4), -60, 60); h.y = P.y + 4; h.vy = -.5; h.vx = 0; h.main = -4; h.life = 14; say(g.village + ' t’envoie un ballon', 2.4, 'good'); } }
  for (let i = 0; i < nH; i++) { const h = H[i]; if (h.t !== 15 || !h.on) continue; h.life -= DT; if (P.h !== h) { h.vy += ((h.y > P.y + 1.6 ? -.7 : 0) - h.vy) * .02; h.vx *= .98; } if (h.life < 0 && P.h !== h) { h.vy = 5; if (h.life < -4) h.on = false; } }
  for (const k of RK) if (k.on) { if (k.w > 0) { k.w -= DT; k.y = V.y + V.h * .55; } else { k.v = min(19, k.v + 26 * DT); k.y -= k.v * DT; k.r += DT * 4; if (hypot(k.x - P.x, k.y - (P.y - .3)) < 1.15 && P.hurt <= 0 && P.st !== 'recall') { k.on = false; dust(k.x, k.y, 6); if (P.st === 'stand') { energy(-10); P.hurt = .6; Snd.play('hurt', 0, .7); shake(.3); buzz(40); } else knock(12, k.x > P.x ? -3 : 3); } if (k.y < V.y - V.h) k.on = false; } }
}
function step() {
  R.t += DT; K.step(DT); pos();
  if (mode === 'play') {
    if (pano > 0) { pano -= DT; if (pano <= 0) cards(); }
    stepWorld(); stepP(); if (heal) stepHeal(); if (song) stepSong();
    if (P.h && AIM.down && !heal && !song) { aimUpdate(); if (AIM.on) predict(); AIM.t += DT; } else { AIM.on = false; }
    if (AIM.down) AIM.hold += DT; R.tsT = R.over ? .6 : AIM.on ? (AIM.t < 1.6 ? .5 : .8) : 1;
    // lucioles
    const mg = pw('luciole') ? 5.5 : 1.35; for (let i = 0; i < nQ; i++) { const q = Q[i]; if (!q.on) continue; K.at(q.b, q.lx, q.ly, o2); let x = o2.x + sin(R.t * 1.3 + q.ph) * .25, y = o2.y + cos(R.t * 1.7 + q.ph) * .25; if (q.mag > 0) { q.mag += DT * 2.6; x = lerp(x, P.x, min(1, q.mag)); y = lerp(y, P.y - .4, min(1, q.mag)); if (q.mag >= 1) { q.on = false; coin(HUMEURS[R.hum].k === 'nuit' ? 2 : 1); if (pw('luciole')) energy(1.2); R.nf = R.t - (R.lf || -9) < .8 ? (R.nf || 0) + 1 : 0; R.lf = R.t; Snd.play('fly', Snd.deg(min(9, R.nf)), .5, 1); } } else if (abs(x - P.x) < mg && abs(y - P.y + .3) < mg && P.st !== 'lost') q.mag = .01; q.x = x; q.y = y; }
    R.alt = max(R.alt, P.y);
    if (R.over) { R.overT -= DT; if (R.overT < 0 && R.overT > -9) { R.overT = -10; finish(false); } }
    tutorial();
  } else if (mode === 'outro') stepOutro();
  R.calm += ((R.calmT > 0 ? 1 : 0) - R.calm) * DT * 1.2; R.calmT -= DT;
  for (let i = 0; i < FX.length; i++) { const f = FX[i]; if (!f.on) continue; f.t += DT; if (f.t >= f.d) { f.on = false; continue; } f.vy += f.g * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.rot += f.vr * DT; }
  camS = max(0, camS - DT * .9); R.lid = clamp(mode === 'outro' && !(outro && outro.last) ? 1 - outro.t / 2.5 : outro && outro.last ? 1 : mode === 'home' ? (save.done[R.gi] ? 0 : .12) : .10 + R.aw * 1.15 + R.sh * .15, 0, 1); S.lid += (R.lid - S.lid) * DT * 3;
}
function stepOutro() {
  const o = outro; o.t += DT; P.x = P.h.x + P.ox; P.y = P.h.y; if (o.last) { S.walkT = o.t > 20 ? .9 : 0; R.dawn = clamp((o.t - 12) / 16, 0, 1); } else { S.sit += (1 - S.sit) * DT * .45; S.walkT = 0; }
  for (let i = o.lines.length - 1; i >= 0; i--) if (o.t > o.lines[i][0]) { if (o.i !== i) { o.i = i; const e = $('oL'); e.className = ''; void e.offsetWidth; e.textContent = nb(o.lines[i][1]); e.className = 'on' + (o.last && i === o.lines.length - 1 ? ' fin' : ''); Snd.play('flu', Snd.deg(Snd.MEL[R.gi][i % 8][0]), .4, 1); } break; }
  if (o.t > o.end) { outro.t = -1e9; finish(true); }
}
/* premiers gestes, montres et non expliques */
function tutorial() {
  if (save.tut) return; R.tipT += DT;
  if (R.jumps < 3) { $('ghost').className = AIM.down || P.st === 'air' ? '' : 'on'; if (R.tipT < .1 || sayT <= 0 && R.jumps < 1) say('Tire vers le bas, puis relâche', 3); } else $('ghost').className = '';
  if (R.jumps >= 3 && R.prog >= 4 && !R.roped && P.st === 'air' && P.vy < 2 && P.vy > -3 && P.ch > 0 && bestRope() && !AIM.down) { R.tsT = .12; say('Touche en plein vol : grappin !', .5); }
  if (R.roped && R.prog > 7) { save.tut = 1; store(); }
}

/* ===================================================================== rendu */
const E = { c0: [0, 0, 0], c1: [0, 0, 0], c2: [0, 0, 0], sc: [0, 0, 0], su: [0, 0, 0], fog: [0, 0, 0], li: [0, 0, 0], mk: null, he: [0, 0, 0, 0], mist: .4, hz: .2, t: 0, ni: 0, cx: 0, calm: 0 }, DAWN = { c0: [.24, .40, .62], c1: [.80, .58, .56], c2: [1, .82, .52], sc: [1, .74, .40] };
const mix3 = (o, a, b, t) => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * t; };
function ambience(g) {
  const w = (R.dawn || 0), a = S.aw * .5 * (R.gi === 1 ? .3 : 1), nu = HUMEURS[R.hum].k === 'nuit' && mode !== 'home' ? .72 : 0;
  for (const k of ['c0', 'c1', 'c2', 'sc']) { mix3(E[k], g[k], DAWN[k], w); const e = E[k]; if (k !== 'sc') { e[0] = lerp(e[0], e[0] * 1.15 + .10, a); e[1] *= 1 - .28 * a; e[2] *= 1 - .34 * a; e[0] = lerp(e[0], e[0] * .35 + .10, R.dream * .4); e[2] = lerp(e[2], min(1, e[2] + .25), R.dream * .7); e[0] = lerp(e[0], min(1, e[0] + .22), R.dream * .7); } if (nu) { e[0] *= 1 - nu; e[1] *= 1 - nu * .92; e[2] *= 1 - nu * .72; } }
  E.su[0] = g.su[0]; E.su[1] = g.su[1] - .25 * (w ? 1 - w : 0) + (V.y - 80) * -.0009; E.su[2] = g.su[2]; mix3(E.fog, g.fog, E.c2, .45 + .3 * w); mix3(E.li, g.li, [1.5, 1.35, 1.2], w); if (nu) for (let i = 0; i < 3; i++) { E.li[i] *= [.42, .50, .66][i]; E.fog[i] *= [.3, .34, .46][i]; }
  if (R.calm > .01) { E.li[0] *= 1 + .12 * R.calm; E.li[1] *= 1 + .10 * R.calm; }
  E.mk = g.mk; E.gs = g.gs || 1; E.he[0] = g.he[0]; E.he[1] = g.he[1]; E.he[2] = g.he[2]; E.he[3] = g.he[3]; E.calm = R.calm; E.t = S.t; E.ni = max(g.ni * (1 - w), nu ? .8 : 0); E.cx = S.sc * .0004 + V.x * .0016; E.mist = .16;
}
/* couche lointaine : f = 0 tres loin, 1 au premier plan. Sa taille a l'ecran change peu avec le recul : c'est ce qui donne l'echelle. */
function far(S_, bx, by, f, sx, sy, c, c2) { const k = Math.pow(V.z, 1 - f); G.spr(S_, V.x + (bx - (V.x + S.sc) * f) * k, V.y - V.h * V.z * .5 + (by + 4 - (V.y - V.h * .5) * f) * k, sx * k, sy * k, 0, c, 1, c2); }
function backdrop(g) {
  const h = g.hills, w = E.fog, nu = HUMEURS[R.hum].k === 'nuit' && mode !== 'home' ? .4 : 1, dw = R.dawn || 0; 
  for (let l = 0; l < 3; l++) {
    const f = [.02, .06, .13][l], S_ = A['mount' + l], sc = [.34, .42, .56][l], W = (S_.x1 - S_.x0) * sc * .96, off = (V.x + S.sc) * f, n0 = floor((off - V.w * V.z / Math.pow(V.z, 1 - f) * .5) / W); let r = h[l][0] * nu, gg = h[l][1] * nu, b = h[l][2] * nu; if (dw) { r = lerp(r, E.c2[0] * [.8, .6, .35][l], dw); gg = lerp(gg, E.c2[1] * [.72, .5, .28][l], dw); b = lerp(b, E.c2[2] * [.8, .6, .4][l], dw); }
    const c = col(r, gg, b), c2 = col(lerp(r, w[0], .75), lerp(gg, w[1], .75), lerp(b, w[2], .75)); for (let i = n0; i < n0 + 5; i++) { const x = i * W + W * .5; if ((x - off - W) > V.w * Math.pow(V.z, f) * .5) break; far(S_, x + l * 7, [4.6, 2.4, .4][l], f, sc, sc * [1.3, 1.15, 1][l], c, c2); }
    if (l === 1 && A.mini0) for (let j = 0; j < 5; j++) { if (j === R.gi) continue; if (mode !== 'home' && !(outro && outro.last)) { if (j !== (R.gi + 1) % 5 && j !== (R.gi + 3) % 5) continue; } const awk = save.done[j] || outro && outro.last, m = A['mini' + j], x = ((j * 5.3 - R.gi * 5.3 + 40.5) % 26.5) - 13 + (outro && outro.last ? max(0, outro.t - 26) * .22 - 5 : 0); far(m, x + (V.x + S.sc) * .045, 1.2 + (outro && outro.last && outro.t > 24 ? abs(sin(outro.t * 1.6 + j)) * .12 : 0), .045, .030, .030, col(lerp(r, h[2][0] * nu, .5), lerp(gg, h[2][1] * nu, .5), lerp(b, h[2][2] * nu, .5)), c2); }
  }
  // sol et foret au pied
  const yb = V.y - V.h * V.z * .5 - 1, L = V.x - V.w * V.z * .5 - 1, Rr = V.x + V.w * V.z * .5 + 1; const d = h[2];
  if (yb < 6) { for (let q = 0; q < 2; q++) { const sc = [1.5, .9][q], W = 58 * sc, f = [.55, .85][q], off = S.sc * f, s = [.78, .55][q] * nu; for (let i = floor((L + off) / W); i <= (Rr + off) / W + 1; i++) G.spr(A.forest0, i * W - off + q * 20, [2.4, .3][q], sc * (i & 1 ? -1 : 1), sc * 1.15, 0, col(d[0] * s + w[0] * (.34 - q * .2), d[1] * s + w[1] * (.34 - q * .2), d[2] * s + w[2] * (.34 - q * .2)), 1); } for (let i = floor((L + S.sc) / 4.1); i <= (Rr + S.sc) / 4.1 + 1; i++) { const q = ((i * 37) % 11 + 11) % 11; G.spr(q % 3 ? A.bush0 : R.gi === 2 ? A.tree2 : R.gi === 1 ? A.shard0 : A.tree0, i * 4.1 - S.sc + q * .2, .7, .7 + q * .06, .6 + q * .05, 0, col(d[0] * 1.15 * nu + w[0] * .1, d[1] * 1.15 * nu + w[1] * .1, d[2] * 1.15 * nu + w[2] * .1), .72); } G.quad(L, 1.2, Rr, 1.2, L, yb - 4, Rr, yb - 4, col(d[0] * .95 * nu + w[0] * .08, d[1] * .95 * nu + w[1] * .08, d[2] * .95 * nu + w[2] * .08), col(d[0] * .3 * nu, d[1] * .3 * nu, d[2] * .3 * nu)); }
  if (yb < 1 && V.z < 3.5) for (let i = floor((L + S.sc) / 1.7); i <= (Rr + S.sc) / 1.7 + 1; i++) { const q = ((i * 53) % 17 + 17) % 17, y = -.5 - (q % 7) * .95, k = 1 - (q % 7) * .05, x = i * 1.7 - S.sc + q * .13; if (q % 3) G.spr(A.bush0, x, y, .34 + q * .012, .30, 0, col(d[0] * 2.1 * nu * k + w[0] * .2, d[1] * 2.1 * nu * k + w[1] * .2, d[2] * 2.1 * nu * k + w[2] * .2), .6); else G.spr(A['deb' + R.gi], x, y, .5 + q * .03, .36, 0, col(.62 * k * nu, .62 * k * nu, .66 * k * nu), 0); }
  // mers de nuages a mi-hauteur
  for (let i = 0; i < 9; i++) { const y = 46 + (i * 37 % 120), f = .5, s = 1.6 + (i * 7 % 5) * .35, W = 150, x = ((i * 61.7 - (S.sc + S.t * 1.2) * .4) % W + W) % W - 75; if (abs(y - V.y) > V.h * V.z * .5 + 9 || abs(x - V.x) > V.w * V.z * .5 + 12 * s) continue; G.spr(A['cloud' + (i & 1)], x, y, s, s, 0, col(lerp(1, w[0], .35) * nu, lerp(1, w[1], .35) * nu, lerp(1, w[2], .35) * nu, .62), 0, col(w[0], w[1], w[2], .3)); }
}
const dr = (S_, b, lx, ly, sx, sy, rot, c, f) => { K.at(b, lx, ly, o2); const m = (S_.y1 - S_.y0) * sy + (S_.x1 - S_.x0) * abs(sx); if (abs(o2.x - V.x) > V.w * V.z * .5 + m || abs(o2.y - V.y) > V.h * V.z * .5 + m) return false; G.spr(S_, o2.x, o2.y, sx, sy, rot + b.a, c, f || 0); return true; };
let LI = G.WHITE, LIF = G.WHITE;
function decor(b, far_) { for (let i = 0; i < nD; i++) { const d = D[i]; if (d.b === b) dr(d.s, b, d.lx, d.ly, d.k * d.f, d.k * (1 + .02 * sin(S.t * 1.3 + i)), d.r, far_ ? LIF : LI, 0); } }
/* le village grandit avec les ameliorations ; il est bati sur le replat du dos */
const VIL = [['tent0', 2, 1, 0], ['house0', -4, .95, 0], ['tent0', -11, .9, 0], ['lamp0', -.6, 1, 0], ['house3', -15, .95, 1], ['flag0', 7.6, .9, 0], ['house1', 6, 1, 1], ['lamp0', -8, 1, 0], ['house2', -9.4, .92, 1], ['mill0', -19, 1.05, 1], ['lamp0', 9.4, 1, 0], ['house0', 1.4, .85, 1], ['tower0', 11.4, 1, 1], ['house1', -23, .9, 1], ['flag0', -13.4, 1, 0], ['house3', 15, .8, 1]];
const VK = 1.5, vilN = () => min(VIL.length, 3 + (up(6) + up(7) + up(8)));
function village(g, front) {
  const n = vilN(), cx = g.J.pelvis[0] - 7, T = B.torso, nt = E.ni > .3 || R.gi === 1; if (!front) for (let row = 1; row >= 0; row--) for (let i = 0; i < n; i++) { const v = VIL[i]; if (v[3] !== row) continue; const x = cx + v[1] * 1.12, y = g.top - .7 + row * .5; if (dr(A[v[0]], T, x, y, VK * v[2] * (i % 3 === 1 ? -1 : 1), VK * v[2], 0, LI, 0) && v[0] === 'mill0') { K.at(T, x, y + 4.3 * VK * v[2], o2); G.spr(A.blade0, o2.x, o2.y, VK, VK, S.t * .9, LI, 0); } if (v[0] === 'lamp0' || nt && v[0] !== 'flag0') { K.at(T, x + (v[0] === 'lamp0' ? .6 * VK * (i % 3 === 1 ? -1 : 1) : .4), y + (v[0] === 'lamp0' ? 2.05 : 1.1) * VK, o2); G.spr(A.glow, o2.x, o2.y, 1.7, 1.7, 0, col(1, .62, .25, .75, true), 0); } }
  if (front) { const k = 3 + min(6, n / 2 | 0); for (let i = 0; i < k; i++) { const x = cx - 14 + i * 4.3 + sin(S.t * .3 + i * 2) * 1.2, j = max(0, sin(S.t * (3 + i * .3) + i * 1.7)) * (R.ci === 1 || R.won || mode === 'home' ? .5 : .08); K.at(T, x, g.top - .55, o2); if (abs(o2.y - V.y) < V.h * V.z * .5 + 3 && abs(o2.x - V.x) < V.w * V.z * .5 + 3) G.spr(A['folk' + i % 3], o2.x, o2.y + j, i & 1 ? -1.35 : 1.35, 1.35, sin(S.t * 4 + i) * .05, LI, 0); } }
  if (!front && tier(2) >= 3) { K.at(T, cx + 4, g.top + 11 + sin(S.t * .7) * .6, o2); G.spr(A.ballo0, o2.x, o2.y, 1.3, 1.3, sin(S.t * .5) * .04, LI, 0); }
}
const RED = [1, .34, .2];
function holdsOf(b) {
  const g = GEANTS[R.gi], rb = g.rib, hw = V.w * V.z * .5 + 3, hh = V.h * V.z * .5 + 3, far_ = V.z > 2.6; if (mode === 'home' || far_ && V.z > 4) return;
  const rc = col(rb[0], rb[1], rb[2]), H_ = A['h' + R.gi], L_ = A['ledge' + R.gi];
  for (let i = 0; i < nH; i++) {
    const h = H[i]; if (!h.on || h.b !== b || h.off > 0 || abs(h.x - V.x) > hw || abs(h.y - V.y) > hh) continue; const x = h.x, y = h.y, a = h.b ? h.b.a : 0; let c = LI, nr = false;
    if (h.t === 16) continue;
    if (stand(h.t)) {
      G.spr(L_, x, y, 1.02 * h.fl, 1, a, LI, 0); if (h.t === 2) { G.spr(A.lamp0, x - 1.1, y - .1, .8, .8, a, LI, 0); G.spr(A.glow, x - .62, y + 1.55, 1.8, 1.8, 0, col(1, .62, .25, .8, true), 0); if (!h.done) G.spr(A.flag0, x + 1.25, y - .1, .55, .6, a, LI, 0); }
      if (h.t === 1) { const r = max(0, h.res); G.spr(A.glow, x, y + .1, 1.7, .55, 0, col(.5, 1, .45, .55 * r, true), 0); G.spr(A.rib0, x + 1.1, y - .1, .6, .6, a, rc, 0); }
      if (h.t === 3) wound(h, a); if (h.t === 4) { const p = .6 + .4 * sin(S.t * 2.4); G.spr(A.glow, x + 1.5, y + 2, 2.6, 2.6, 0, col(1, .85, .5, .6 * p, true), 0); G.spr(A.circ, x + 1.5, y + 2, 1.3, 1.3, 0, col(1, .92, .7, .8), 0); }
      continue;
    }
    if (h.t === 5) { const q = h.st > 0 ? sin(h.st * 9) * .22 * h.st : 0; G.spr(A.shroom0, x, y - .45, 1 + q, 1 - q, a, LI, 0); continue; }
    if (h.t === 6) { G.line(h.ox, h.oy + .3, x, y + .3, .10, col(.32, .24, .12)); G.line(h.ox + .06, h.oy + .3, x + .06, y + .3, .04, col(.70, .56, .28)); G.spr(H_, h.ox, h.oy + .2, .55, .55, a, LI, 0); G.spr(A.ring0, x, y, 1.05, 1.05, h.rot, LI, 0); continue; }
    if (h.t === 11) { if (h.c === 0) G.spr(A.gear0, h.ox, h.oy, 1.18, 1.18, R.ga, LI, 0); G.spr(A.h3, x, y, .82, .82, 0, LI, 0); G.spr(A.rib0, x, y - .1, .62, .62, 0, rc, 0); continue; }
    if (h.t === 12) { G.spr(A.bell0, x, y - .5, 1.05, 1.05, P.h === h ? P.sw * .4 : sin(S.t * 1.2 + h.ph) * .07, LI, 0); G.spr(A.rib0, x, y + .1, .5, .5, 0, rc, 0); continue; }
    if (h.t === 13) { const on = R.col < 0 || h.c === R.col, w = P.h === h, k = 1 + .06 * sin(S.t * 3 + h.ph); const cc = h.c ? [1, .74, .30] : [.42, .86, 1]; if (on || w) { G.spr(A.glow, x, y, 1.7, 1.7, 0, col(cc[0], cc[1], cc[2], .75, true), 0); G.spr(A.star0, x, y, 1.15 * k, 1.15 * k, h.rot, col(cc[0], cc[1], cc[2]), 0); } else { G.spr(A.star0, x, y, .85, .85, h.rot, col(cc[0], cc[1], cc[2], .22), .5); G.spr(A.circ, x, y, .62, .62, 0, col(cc[0], cc[1], cc[2], .5), 0); } continue; }
    if (h.t === 7) { const q = P.h === h ? min(1, h.st / 1.9) : 0; G.spr(A.hc0, x + (q ? sin(R.t * 60) * .05 * q : 0), y - q * .12, 1.2, 1.2, a, LI, 0); G.line(x - .5, y + .12, x + .1, y - .1, .05, col(.12, .07, .05)); G.line(x + .1, y - .1, x + .5, y + .16, .05, col(.12, .07, .05)); continue; }
    if (h.t === 8) { const q = hot(h), k = clamp((q + .15) / .65, 0, 1); G.spr(H_, x, y, 1.22 * h.fl, 1.22, a + h.rot, k > .02 ? col(lerp(1, 1, k), lerp(1, .55, k), lerp(1, .40, k)) : LI, 0); if (k > .02) G.spr(A.glow, x, y, 1.2 + k * .5, 1.2 + k * .5, 0, col(1, .32, .06, k * (q > .5 ? 1.0 : .6), true), 0); if (k < .5) G.spr(A.rib0, x, y, .88, .88, a, rc, 0); continue; }
    if (h.t === 9) { const q = geyser(h); G.spr(A.deb1, x, y - .1, 1.3, .8, a, LI, 0); G.spr(A.glow, x, y + .2, 1.3, .8, 0, col(1, .4, .1, q > 3.2 ? (q - 3.2) : q < 1.1 ? 1 : .25, true), 0); if (q < 1.1) for (let j = 0; j < 4; j++) G.spr(A.puff, x + sin(q * 30 + j) * .25, y + .6 + j * 1.1 + q * 1.4, .7 + j * .25, .9 + j * .3, 0, col(1, .62 + .08 * j, .35 + .12 * j, .55 * (1.1 - q)), 0); else if (q > 3.2) G.spr(A.puff, x, y + .5 + (q - 3.2) * .5, .6, .6, 0, col(.9, .8, .75, .4), 0); continue; }
    if (h.t === 10) { G.spr(A.h2, x, y, 1.22 * h.fl, 1.22, a, LI, 0); G.spr(A.rib0, x, y, .88, .88, a, rc, 0); if (h.slip > .1) G.line(h.x, h.y + h.slip, h.x, h.y + .2, .22, col(.8, .95, 1, .4)); }
    else { G.spr(R.gi === 2 ? A.deb2 : H_, x, y, h.fl * 1.22, 1.22, a + h.rot, LI, 0); G.spr(A.rib0, x, y, .88, .88, a, rc, 0); }
    if (h.pom) { G.spr(A.pom0, x + .1, y + .62, 1.1, 1.1, sin(S.t * 2 + i) * .15, LI, 0); }
    if (h.goat) { const j = abs(sin(S.t * 5)) * .12; G.spr(A.glow, x, y + .9, 2.2, 2.2, 0, col(1, .9, .6, .5, true), 0); G.spr(A.goat0, x, y + .3 + j, .95 * h.fl, .95, 0, LI, 0); }
  }
}
function wound(h, a) {
  const w = heal && heal.h === h ? heal : null, x = h.x + 1.8, y = h.y + 1.5, k = R.gi, ok_ = h.done; if (k === 0) { const pl = w ? w.pull * .5 + w.n * .9 : 0, r = .72, ex = -sin(r) * pl * -1, ey = cos(r) * pl; if (!ok_) { G.spr(A.glow, x, y, 1.9, 1.9, 0, col(1, .22, .12, .7, true), 0); G.spr(A.w0, x + ex + (w && w.pull ? sin(R.t * 70) * .03 : 0), y + ey, .95, .95, -r, LI, 0); } }
  if (k === 1 && !ok_) { const p = w ? w.p : 0; G.spr(A.w1, x, y, 1, 1, 0, LI, 0); G.spr(A.glow, x, y, 2.6 + p, 2.6 + p, 0, col(1, .4, .1, .5 + .4 * p, true), 0); G.spr(A.deb1, x - .4, y + .1, 1.35 * (1 - p), 1.25 * (1 - p), p * 2, LI, 0); G.spr(A.deb1, x + .5, y - .2, 1.2 * (1 - p), 1.2 * (1 - p), -p * 2, LI, 0); }
  if (k === 2 && !ok_) { const p = w ? w.p : 0, q = 1 - p * .6 + (w && w.g ? .12 : 0); G.spr(A.glow, x, y, 1.6 + p * 2, 1.6 + p * 2, 0, col(1, .35, .4, .3 + .6 * p, true), 0); G.spr(A.w2, x, y, q, q, w && w.g ? sin(R.t * 40) * .02 : 0, LI, 0); }
  if (k === 3 && !ok_) { G.spr(A.w3, x, y + .3, 1.05, 1.05, w && w.bad ? sin(R.t * 60) * .08 : 0, LI, 0); }
  if (k === 4 && !ok_) { const s = w ? .85 + w.a * .3 : .9 + .05 * S.br; G.spr(A.glow, x, y, 2 * s, 2 * s, 0, col(.8, .5, 1, .6, true), 0); G.spr(A.w4, x, y, s, s, 0, LI, 0); }
  if (ok_) { const s = w && w.ok ? smooth(min(1, w.ok)) * (1 + .25 * sin(w.ok * 6) * max(0, 1 - w.ok)) : 1; G.spr(A.glow, x, y, 2.4, 2.4, 0, col(1, .8, .55, .4, true), 0); G.spr(A['flo' + k], x, y, .95 * s, .95 * s, S.t * .05, LI, 0); }
  if (!w || w.ok) return;
  // jauge du geste
  const N = 26; for (let i = 0; i < N; i++) { const q = i / N, an = PI / 2 - q * TAU; G.spr(A.dot, x + cos(an) * 2.35, y + sin(an) * 2.35, .22, .22, 0, q < w.p ? col(1, .93, .6) : col(0, 0, 0, .35), 0); }
  if (w.k === 3) { for (let i = -3; i <= 3; i++) { const an = w.g + i * .13; G.spr(A.dot, x + cos(an) * 1.75, y + sin(an) * 1.75, .42, .42, 0, col(1, .82, .3), 0); } G.line(x, y, x + cos(w.a) * 2, y + sin(w.a) * 2, .16, col(1, 1, 1)); }
  if (w.k === 2) G.spr(A.circ, x, y, 1.5, 1.5, 0, w.g ? col(.4, .8, 1) : col(1, .6, .4, AIM.down ? 1 : .5), 0);
  if (w.k === 4) G.spr(A.circ, x, y, .9 + w.a * 1.2, .9 + w.a * 1.2, 0, col(1, .85, .6), 0);
}
/* echarpe : une corde de points, sa couleur dit l'endurance */
const SC = new Float32Array(32), SN = 8; let scI = false;
function scarf(x, y, d, c, dt) { if (!scI) { for (let i = 0; i < SN; i++) { SC[i * 4] = SC[i * 4 + 2] = x; SC[i * 4 + 1] = SC[i * 4 + 3] = y - i * .16; } scI = true; } const L = .17 + .02 * tier(0); SC[0] = x; SC[1] = y; if (abs(SC[4] - x) + abs(SC[5] - y) > 5) scI = false; for (let i = 1; i < SN; i++) { const o = i * 4, vx = (SC[o] - SC[o + 2]) * .93, vy = (SC[o + 1] - SC[o + 3]) * .93; SC[o + 2] = SC[o]; SC[o + 3] = SC[o + 1]; SC[o] += vx + (-d * .012 + R.wind * .003 + sin(S.t * 5 + i) * .004) * min(2, dt * 60); SC[o + 1] += vy - .009 * min(2, dt * 60); } for (let k = 0; k < 3; k++) for (let i = 1; i < SN; i++) { const o = i * 4, dx = SC[o] - SC[o - 4], dy = SC[o + 1] - SC[o - 3], l = hypot(dx, dy) || 1, e = (l - L) / l; if (l > L) { SC[o] -= dx * e; SC[o + 1] -= dy * e; } } for (let i = 1; i < SN; i++) { const o = i * 4; G.line(SC[o - 4], SC[o - 3], SC[o], SC[o + 1], .20 - i * .008, c); G.spr(A.dot, SC[o], SC[o + 1], .2, .2, 0, c, 0); } }
const KS = 1.45;
function climber(dt, x, y, st, home) {
  const t = tier(0), k = KS, d = P.dir, en = home ? 1 : P.en / P.enM, L = P.hurt > 0 && sin(R.t * 50) > 0 ? col(1, .55, .5) : LI; let bx, by, rot, a1, a2, l1, l2, hr = 0; const w = S.t;
  if (st === 'stand') { bx = x; by = y + .60 * k; rot = 0; const b = .03 * sin(w * 3); by += b * .5; a1 = -1.35 + b; a2 = -1.75 - b; l1 = .08; l2 = -.10; if (AIM.on) { rot = -AIM.dx * .25 * d * d; by -= .22 * AIM.p * k; l1 = .5; l2 = -.4; a1 = atan2(AIM.dy, AIM.dx * d); a2 = a1 - .3; } if (heal && !heal.ok) { a1 = .5 + .2 * sin(R.t * 20) * (AIM.down ? 1 : 0); a2 = .3; } if (song || home && random() < 0) { a1 = 1.1 + .1 * sin(w * 3); a2 = .9; hr = .12; } }
  else if (st === 'hang') { const s = P.sw + (AIM.on ? -AIM.dx * .0 : 0); let px = AIM.on ? -AIM.dx * .62 * AIM.p : 0, py = AIM.on ? -AIM.dy * .62 * AIM.p : 0; const q = P.sq * .15; bx = x + sin(s) * 1.0 * k + px; by = y - (cos(s) * .98 + q) * k + py * .8; rot = clamp(atan2(x - bx, y - by) * -1, -1.1, 1.1); a1 = 1.45; a2 = 1.72; l1 = .35 + .2 * sin(w * 2) + s * .4 + AIM.p * (AIM.on ? .5 : 0); l2 = -.25 - s * .4; }
  else if (st === 'rope') { bx = x; by = y - .3; rot = P.rot; a1 = 1.4; a2 = 1.2; l1 = -.5; l2 = -.8; }
  else if (st === 'lost') { bx = x; by = y; rot = P.rot; a1 = 1.9 + .3 * sin(w * 9); a2 = 1.2 + .3 * sin(w * 8); l1 = .5; l2 = -.5; }
  else { bx = x; by = y - .35 * k; rot = P.rot; const u = clamp(P.vy / 12, -1, 1); a1 = .9 + u * .6; a2 = 1.3 + u * .4; l1 = -.3 - u * .7; l2 = .5 - u * .5; if (P.vy < -3) { a1 = 1.6 + .2 * sin(w * 14); a2 = 1.1; } }
  const c = cos(rot), s = sin(rot), X = (lx, ly) => bx + (lx * d * c - ly * s) * k, Y = (lx, ly) => by + (lx * d * s + ly * c) * k; const cA = A['cA' + t], cL = A['cL' + t], cT = A['cT' + t], cH = A['cH' + t];
  const arm = (lx, ly, a, sh) => { const px = X(lx, ly), py = Y(lx, ly); let an = d > 0 ? a : PI - a, ln = 1; if (st === 'hang') { const hx = x + d * (sh ? -.14 : .16) * k, hy = y + .06; an = atan2(hy - py, hx - px); ln = clamp(hypot(hx - px, hy - py) / (.53 * k), .7, 1.9); G.spr(cA, px, py, k * ln, k * (1.05 - .12 * (ln - 1)), an, L, 0); return; } G.spr(cA, px, py, k * ln, k, an + rot, L, 0); };
  const sc = en > .5 ? col(lerp(1, .98, 1), lerp(.62, .30, (en - .5) * 2), .16) : en > .25 ? col(lerp(.72, 1, (en - .25) * 4), .60, lerp(.55, .16, (en - .25) * 4)) : col(.62 + .3 * sin(R.t * 14), .58, .56);
  G.spr(A.glow, bx, by + .3, 3.4, 3.4, 0, col(1, .93, .78, home ? .15 : .30, true), 0);
  arm(-.03, .42, a2, true); G.spr(cL, X(-.07, -.02), Y(-.07, -.02), k * d, k, rot + l2 * d, L, 0); if (!home || true) scarf(X(-.02, .50), Y(-.02, .50), d, sc, dt);
  G.spr(cL, X(.07, -.02), Y(.07, -.02), k * d, k, rot + l1 * d, L, 0); G.spr(cT, bx, by, k * d, k, rot, L, 0); if (tier(1) > 0 || true) G.spr(A['hook' + tier(1)], X(-.12, .02), Y(-.12, .02), .62, .62, rot + 1.9, L, 0);
  const look = AIM.on ? clamp(atan2(AIM.dy, abs(AIM.dx) + .3) * .4, -.2, .45) : st === 'hang' ? .30 : hr; G.spr(cH, X(.01, .52), Y(.01, .52), k * d, k, rot * .5 + look * d, L, 0); G.spr(A.rib0, X(-.02, .50), Y(-.02, .50), .4, .34, rot, sc, 0); arm(.05, .40, a1, false);
}
function aimDraw() {
  if (!AIM.on || !P.h) return; const hit = AIM.hit, c = hit ? 1 : .55; for (let i = 1; i < nDot; i++) { const k = 1 - i / nDot * .5, s = .20 * k + .07; G.spr(A.dot, DOT[i * 2], DOT[i * 2 + 1], s * 1.6, s * 1.6, 0, col(.05, .04, .08, .45), 0); G.spr(A.dot, DOT[i * 2], DOT[i * 2 + 1], s, s, 0, hit ? col(1, .97, .82) : col(1, .55, .45, .9), 0); }
  if (hit) { const q = 1.15 + .12 * sin(R.t * 16); G.spr(A.circ, hit.x, hit.y, stand(hit.t) ? 1.9 : q, stand(hit.t) ? .7 : q, 0, col(1, .97, .82), 0); }
}
let camX = 0, camY = 0, camZ = 1, fall = 0;
function camera(dt) {
  const g = GEANTS[R.gi], e = x => 1 - exp(-dt * x); let tx, ty, tz, sp = 5; const fullZ = max((g.top + 42) / V.h, 112 / V.w), fy = (g.top + 30) / 2 - 2;
  if (mode === 'home' || mode === 'intro') { tx = 9; tz = mode === 'home' ? homeZ(g) : fullZ; ty = V.h * tz * (mode === 'home' ? .215 : .20); if (body.dataset.sheet === 'up') { const b = +body.dataset.b || 0; if (b < 2) { tx = P.x; ty = P.y - V.h * .55 * .145; tz = .55; } else { K.at(B.torso, g.J.pelvis[0] - 7, g.top, o2); tx = o2.x; ty = o2.y - V.h * 3.0 * .17; tz = 3.0; } } sp = 2.6; }
  else if (mode === 'outro') { const z = smooth(clamp((outro.t < -1e8 ? 9 : outro.t) / 5, 0, 1)); tx = lerp(P.x, 9, z); ty = lerp(P.y + 3, fy - 3, z); tz = lerp(1, fullZ * 1.05, z); sp = 3; }
  else if (pano > 0 || mode === 'camp') { const z = mode === 'camp' ? .0 : smooth(clamp((3 - pano) / .9, 0, 1)) * smooth(clamp(pano / .8, 0, 1)); tx = lerp(P.x, 9, z * .9); ty = lerp(P.y + V.h * .1, fy, z * .9); tz = lerp(1, fullZ * .98, z); sp = 9; }
  else { let nx = P.x; const n = mains[min(mains.length - 1, R.prog + 2)]; if (n) nx = lerp(P.x, n.x, .28); tx = nx + (AIM.on ? AIM.dx * 1.2 * AIM.p : 0); ty = P.y + V.h * (P.st === 'air' && P.vy < -8 ? .02 : .13); tz = R.ev && R.ev.k === 'main' ? (P.h && P.h.b === B.hand ? 1.7 : 2.5) : R.ev && R.ev.k === 'oies' ? 1.2 : song ? 1.25 : heal ? .88 : P.h && P.h.b && (P.h.b === B.hand || P.h.b === B.fore) ? 1.25 : 1.04; if (song) ty = P.y + V.h * .06; if (heal) { tx = P.x + 1.2; ty = P.y + 1.6; } if (P.st === 'lost') { ty = camY; sp = 1; } sp = P.st === 'recall' ? 7 : 4.6; if (intro > 0) { intro -= dt; sp = 2.2; } }
  camX += (tx - camX) * e(sp); camY += (ty - camY) * e(sp); camZ += (tz - camZ) * e(mode === 'play' && !(pano > 0) ? (intro > 0 ? 2.2 : 2.4) : sp);
  const k = camS * camS * camZ * 1.4; V.x = camX + sin(R.t * 57) * k + sin(R.t * 91) * k * .5; V.y = camY + cos(R.t * 63) * k; V.z = camZ; if (mode === 'play' && V.y < V.h * V.z * .5 - 6.5) V.y = V.h * V.z * .5 - 6.5;
}
function draw(dt) {
  const g = GEANTS[R.gi]; camera(dt); ambience(g); const nu = HUMEURS[R.hum].k === 'nuit' && mode !== 'home', lx = [min(1, E.li[0] * .96), min(1, E.li[1] * .96), min(1, E.li[2] * .97)]; LI = R.gi === 4 && !R.dawn ? col(.80, .78, .98) : nu ? col(.55, .60, .78) : col(lx[0], lx[1], lx[2]); LIF = col(lerp(lx[0] * .55, E.fog[0], .4), lerp(lx[1] * .55, E.fog[1], .4), lerp(lx[2] * .55, E.fog[2], .4));
  E.hz = clamp(.20 - (V.y - V.h * V.z * .5) * .0011, .02, .3); G.sky(E); backdrop(g); G.flush();
  const af = clamp((V.z - 1) / 6, 0, 1) * .16, ff = .30 + af, p = (b, fr, r, gg, bb) => { const t = b === B.torso; G.part(b.m, b, S.bx, S.by, S.bR, t ? S.bA : 0, r, gg, bb, fr, 0, 0, 0); }, shd = (b, a) => G.part(b.m, b, 0, 0, 1, 0, 0, 0, 0, 0, a, 1.7, -1.5);
  const vis = b => { const m = b.m, cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2, r = hypot(m.x1 - m.x0, m.y1 - m.y0) / 2 + 3, x = b.c * cx - b.s * cy + b.tx, y = b.s * cx + b.c * cy + b.ty; return abs(x - V.x) < V.w * V.z * .5 + r && abs(y - V.y) < V.h * V.z * .5 + r; };
  const DARK = [.50, .52, .60];
  for (const n of FARS) { const b = B[n]; if (!vis(b)) continue; decor(b, true); G.flush(); G.parts(E); p(b, ff, DARK[0], DARK[1], DARK[2]); }
  if (vis(B.torso)) { village(g, false); decor(B.torso); G.flush(); G.parts(E); p(B.torso, af, 1, 1, 1); }
  holdsOf(B.torso); village(g, true); G.flush();
  for (const n of NEARL) { const b = B[n]; if (!vis(b)) continue; decor(b); G.flush(); G.parts(E); if (n === 'thigh') { shd(b, .42); } p(b, af, 1, 1, 1); holdsOf(b); }
  if (vis(B.head)) { decor(B.head); G.flush(); G.parts(E); p(B.head, af, 1, 1, 1); eye(g, af); holdsOf(B.head); }
  for (const n of NEARA) { const b = B[n]; if (!vis(b)) continue; decor(b); G.flush(); G.parts(E); if (n !== 'hand') shd(b, .42); p(b, af, 1, 1, 1); holdsOf(b); }
  // objets libres
  for (let i = 0; i < nH; i++) { const h = H[i]; if (!h.on) continue; if (h.t === 14) { const f = sin(R.t * 9 + h.ph); G.spr(A.wing0, h.x - .2 * h.fl, h.y + .35, .9 * h.fl, .9 * f, 0, col(.7, .7, .74), 0); G.spr(A.bird0, h.x, h.y + .1, 1.0 * h.fl, 1, h.vy * .05 * h.fl, LI, 0); G.spr(A.wing0, h.x, h.y + .3, h.fl, f, 0, LI, 0); } if (h.t === 15) G.spr(A.ballo0, h.x, h.y - .55, 1.15, 1.15, sin(R.t * 1.4) * .04, LI, 0); }
  if (V.z < 4) for (let i = 0; i < nQ; i++) { const q = Q[i]; if (!q.on || !q.x || abs(q.x - V.x) > V.w * V.z * .5 + 1 || abs(q.y - V.y) > V.h * V.z * .5 + 1) continue; const k = .8 + .25 * sin(R.t * 4 + q.ph); G.spr(A.glow, q.x, q.y, .75 * k, .75 * k, 0, col(1, .86, .35, .95, true), 0); G.spr(A.dot, q.x, q.y, .16, .16, 0, col(1, .98, .8), 0); }
  for (const k of RK) if (k.on) { if (k.w > 0) { const a = .35 + .3 * sin(R.t * 26); G.line(k.x, V.y + V.h * V.z * .5, k.x, V.y - V.h * V.z * .5, .9, col(1, .30, .16, a * .45)); G.spr(A.tri, k.x, V.y + V.h * V.z * .5 - 4.4, 1.1, 1.1, -PI / 2, col(1, .4, .25), 0); } else { G.line(k.x, k.y, k.x, k.y + 2.6, .5, col(1, .8, .6, .22)); G.spr(A['deb' + R.gi], k.x, k.y, 1.35, 1.35, k.r, LI, 0); } }
  if (P.st === 'rope' && P.tgt) { const t = min(1, P.rT / .11), hx = lerp(P.x, P.tgt.x, t), hy = lerp(P.y, P.tgt.y, t); G.line(P.x, P.y + .3, hx, hy, .10, col(.92, .82, .58)); G.spr(A['hook' + tier(1)], hx, hy, .9, .9, atan2(hy - P.y, hx - P.x), LI, 0); }
  if (P.st === 'recall') G.line(P.x, P.y, P.tgt.x, P.tgt.y + 1, .08, col(.92, .82, .58));
  if (P.st === 'air' && P.ch > 0 && mode === 'play') { const h = bestRope(); if (h) { G.spr(A.circ, h.x, h.y, 1 + .1 * sin(R.t * 12), 1 + .1 * sin(R.t * 12), 0, col(.55, 1, .85, .9), 0); } }
  if (V.z < 5 || mode === 'home') climber(dt, P.x, P.y, P.st === 'recall' ? 'rope' : P.st, mode === 'home'); if (mode === 'home' && body.dataset.sheet === 'up' && +body.dataset.b === 1) { const x = P.x + 2.5, y = P.y + 1.7, a = -PI / 2 + .13 * sin(performance.now() * .0017); G.spr(A.glow, x, y, 4.2, 4.2, 0, col(1, .85, .5, .4, true), 0); G.line(x, y, x - cos(a) * 8, y - sin(a) * 8, .09, col(.92, .82, .58)); G.spr(A['hook' + tier(1)], x, y, 2.6, 2.6, a, LI, 0); } aimDraw();
  if (mode === 'play' && P.st !== 'lost') { const n = 22, r = 1.35, f = P.en / P.enM, y = P.y - (P.st === 'stand' ? -1 : .9), low = f < .3 ? .6 + .4 * sin(R.t * 12) : 1; if (f < .985 && P.st !== 'recall' && !song && !heal) for (let i = 0; i < n; i++) { const q = i / (n - 1), a = PI * .5 + (P.dir > 0 ? 1 : -1) * (.35 + q * 2.2), x = P.x + cos(a) * r; G.spr(A.dot, x, y + sin(a) * r, .19, .19, 0, 1 - q < f ? (f < .3 ? col(1, .35, .25, low) : f < .55 ? col(1, .78, .3) : col(.75, 1, .5)) : col(0, 0, 0, .3), 0); } }
  if (song && !song.ok) songDraw();
  for (let i = 0; i < FX.length; i++) { const f = FX[i]; if (!f.on) continue; const q = f.t / f.d, s = lerp(f.s, f.s1, f.k === A.circ ? 1 - (1 - q) * (1 - q) : q); G.spr(f.k, f.x, f.y, s, s, f.rot, col(f.r, f.g_, f.b, f.a * (1 - q * q), f.add), 0); }
  if (abs(R.wind) > .6 && V.z < 3) for (let i = 0; i < 16; i++) { const u = (R.t * (1.1 + i % 3 * .3) * (R.wind > 0 ? 1 : -1) + i * .37) % 1.2, x = V.x + ((u + 1.2) % 1.2 - .6) * V.w * V.z * 1.1, y = V.y + ((i * .618 % 1) - .5) * V.h * V.z; G.line(x, y, x - R.wind * .28, y + .1, .05, col(1, 1, 1, .5 * min(1, abs(R.wind) / 4))); if (R.gi === 2) G.spr(A.dot, x + 1, y + .7, .16, .16, 0, G.WHITE, 0); }
  weather(g); if (mode === 'play' && V.z < 2.4 && !heal && !song) pointer(); G.flush();
}
/* fleche doree vers un campement ou une peine hors de l'ecran, tout proche */
function pointer() { const hw = V.w * V.z * .5, hh = V.h * V.z * .5; for (let i = 0; i < mains.length; i++) { const h = mains[i]; if (h.t !== 2 && h.t !== 3 || h.done) continue; const dx = h.x - V.x, dy = h.y - V.y; if (abs(h.x - P.x) > 20 || h.y - P.y > 22 || h.y - P.y < -9 || abs(dx) < hw - .6 && abs(dy) < hh - 1) continue; const k = max(abs(dx) / (hw - .9), abs(dy) / (hh - 3.8)), x = V.x + dx / k, y = V.y + dy / k, a = atan2(dy, dx), q = 1 + .12 * sin(R.t * 6); G.spr(A.tri, x - cos(a) * .3, y - sin(a) * .3, 1.0 * q, 1.0 * q, a, col(.1, .08, .14), 0); G.spr(A.tri, x - cos(a) * .22, y - sin(a) * .22, .72 * q, .72 * q, a, h.t === 3 ? col(1, .82, .4) : col(1, .95, .86), 0); } }
const FARS = ['armF', 'foreF', 'handF', 'thighF', 'shinF', 'footF'], NEARL = ['thigh', 'shin', 'foot'], NEARA = ['arm', 'fore', 'hand'];
/* particules d'ambiance, une par geant : pollen, braises, neige, etincelles, poussiere d'astre */
function weather(g) { if (V.z > 4.5) return; const k = R.gi, W = V.w * V.z + 4, Hh = V.h * V.z + 4; for (let i = 0; i < 20; i++) { const sp = [.35, 1.6, -1.8, .5, .2][k] * (1 + i % 4 * .3), wx = i * 7.13 + sin(R.t * .7 + i) * 1.1 + R.t * (k === 2 ? .5 + R.wind * .4 : .2), wy = i * 11.7 + R.t * sp, x = V.x + (((wx - V.x) % W + W) % W) - W / 2, y = V.y + (((wy - V.y) % Hh + Hh) % Hh) - Hh / 2, s = .10 + (i % 5) * .035; if (k === 2) G.spr(A.dot, x, y, s * 1.4, s * 1.4, 0, col(1, 1, 1, .9), 0); else G.spr(A.glow, x, y, s * 3, s * 3, 0, k === 0 ? col(1, .95, .6, .5, true) : k === 1 ? col(1, .45, .12, .9, true) : k === 3 ? col(1, .85, .45, .4, true) : col(.8, .75, 1, .6, true), 0); } if (R.dream > .02) for (let i = 0; i < 9; i++) { const x = V.x + sin(i * 2.4 + R.t * .3) * V.w * .5, y = V.y + ((i * .137 + R.t * .05) % 1 - .5) * V.h; G.spr(A.circ, x, y, .5 + i % 3 * .3, .5 + i % 3 * .3, 0, col(1, .8, 1, .5 * R.dream), 0); } }
function eye(g, af) { const b = B.head, ex = g.eye[0], ey = g.eye[1], l = S.lid; G.flush(); G.parts(E); EB.c = b.c; EB.s = b.s; K.at(b, ex, ey, o2); EB.tx = o2.x; EB.ty = o2.y; if (l > .03) G.part(S.eyeM, EB, 0, 0, 1, 0, 1.1, 1.1, 1.1, af * .5, 0, 0, 0); for (const q in S.lidM) LM[q] = S.lidM[q]; LM.y0 = lerp(S.lidM.y0, S.lidM.y1 - 1.6, l); LM.y1 = S.lidM.y1 + l * .7; G.part(LM, EB, 0, 0, 1, 0, .92, .92, .92, af, 0, 0, 0); if (l > .06) G.spr(A.glow, o2.x, o2.y, 6 * l + 2, 6 * l + 2, 0, col(...(EYEC[R.gi]), .34 * l, true), 0); }
const LM = {}, EB = { c: 1, s: 0, tx: 0, ty: 0, a: 0 }, EYEC = [[1, .8, .35], [1, .4, .12], [.5, .9, 1], [1, .85, .4], [.9, .65, 1]];
function songDraw() { const s = song, x = s.h.x + 1.5, y = s.h.y + 2; let k = 0; G.spr(A.glow, x, y, 3 + s.f * 2, 3 + s.f * 2, 0, col(1, .8, .45, .5 + .5 * s.f, true), 0); G.spr(A.circ, x, y, 1.25 + s.f * .2, 1.25 + s.f * .2, 0, col(1, .95, .75), 0); for (const n of s.n) { if (n.st) continue; const d = n.t - s.t; if (d > 1.25) break; const q = 1.12 + max(0, d) * 3.6, a = clamp((1.25 - d) * 3, 0, 1) * (k ? .45 : 1); G.spr(A.circ, x, y, q, q, 0, d < .24 ? col(.7, 1, .6, a) : col(1, .82, .5, a), 0); k++; } const m = s.n.length; for (let i = 0; i < m; i++) { const n = s.n[i]; G.spr(A.dot, x + (i - (m - 1) / 2) * .62, y + 4.7 + n.d * .16, .42, .42, 0, n.st === 1 ? col(1, .9, .5) : n.st === 2 ? col(.35, .25, .3) : col(1, 1, 1, .5), 0); } }

/* ===================================================================== boucle */
let last = 0, acc = 0, nf = 0, sumT = 0, slow = 0, hudT = 0; const perf = { n: 0, cpu: 0, worst: 0 };
function frame(now) {
  requestAnimationFrame(frame); if (paused || G.lost || document.hidden || M.freeze === 2) { last = 0; return; } if (!last) { last = now; return; } let dt = (now - last) / 1000; last = now; adapt(dt); if (dt > .05) dt = .05; const t0 = M.prof ? performance.now() : 0;
  R.ts += (R.tsT - R.ts) * min(1, dt * 14); if (mode !== 'play') R.ts = 1; if (mode !== 'camp') { acc += M.freeze ? 0 : dt * R.ts; while (acc >= DT) { if (M.pilot && mode === 'play') M.pilot(); step(); acc -= DT; } } draw(dt); if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('say').className = ''; } hudT += dt; if (hudT > .08 && mode === 'play') { hudT = 0; hud(); }
  Snd.tick(mode === 'home' ? .35 : clamp(P.y / GEANTS[R.gi].brow[1], 0, 1), mode === 'home' ? 0 : clamp(R.aw * .6 + (R.sh ? .5 : 0) + (P.en < 30 ? .3 : 0), 0, 1), !!song || mode === 'outro', min(1, abs(R.wind) / 6)); if (t0) { const c = performance.now() - t0; perf.n++; perf.cpu += c; perf.worst = max(perf.worst, c); }
}
/* resolution adaptative : si l'appareil ne tient pas ~55 i/s, on allege une fois pour toutes */
function adapt(dt) { if (dt > .2) return; nf++; sumT += dt; if (nf < 75) return; const m = sumT / nf; nf = sumT = 0; if (m > .0195) { if (++slow >= 2 && V.q > .56) { V.q *= .85; slow = 0; G.size(); } } else slow = 0; }
const setT = (e, t) => { if (e._t !== t) e.textContent = e._t = t; }, setS = (e, p, v) => { if (e['_' + p] !== v) { e.style[p] = v; e['_' + p] = v; } };
function hud() {
  setT($('hC'), String(R.coins)); setS($('enF'), 'transform', `scaleX(${(P.en / P.enM).toFixed(3)})`); const lo = P.en / P.enM < .3 ? 'low' : ''; if ($('en').className !== lo) $('en').className = lo;
  setS($('lidT'), 'transform', `translateY(${(-(R.aw * 12)).toFixed(1)}px)`); setS($('lidB'), 'transform', `translateY(${(R.aw * 11).toFixed(1)}px)`); const m = ropeMax(), k = '●'.repeat(max(0, P.ch)) + '○'.repeat(max(0, m - P.ch)); setT($('hG'), k); setS($('alM'), 'bottom', (clamp(P.y / GEANTS[R.gi].brow[1], 0, 1) * 100).toFixed(1) + '%');
}

/* ===================================================================== doigt */
const pad = $('pad'); let pid = null;
pad.addEventListener('pointerdown', e => { if (pid !== null) return; pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (_) { } Snd.init(); e.preventDefault(); down(e.clientX, e.clientY); });
pad.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e.clientX, e.clientY); });
const upp = e => { if (e.pointerId === pid) { pid = null; release(); } }; pad.addEventListener('pointerup', upp); pad.addEventListener('pointercancel', upp);
pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); addEventListener('contextmenu', e => e.preventDefault());
function down(x, y) { AIM.down = true; AIM.sx = AIM.x = x; AIM.sy = AIM.y = y; AIM.t = 0; AIM.hold = 0; AIM.moved = false; AIM.used = false; if (mode === 'outro' && outro.t > 1) { const l = outro.lines[outro.i + 1]; if (l && outro.t < l[0] - .3 && outro.t > (outro.i < 0 ? 3 : outro.lines[outro.i][0] + 1)) outro.t = l[0]; else if (!l && outro.t > outro.lines[outro.i][0] + 1.5) outro.t = outro.end; return; } if (mode !== 'play' || pano > 0) return; if (heal) return healGesture('down'); if (song) return songTap(); if (P.st === 'air') AIM.used = rope(); }
function move(x, y) { AIM.x = x; AIM.y = y; if (heal && mode === 'play' && AIM.down) healGesture('move'); }
function release() { const on = AIM.on; AIM.down = false; if (heal && mode === 'play') healGesture('up'); if (on && P.h && mode === 'play' && !heal && !song && !(pano > 0)) { predict(); launch(AIM.dx, AIM.dy, AIM.p, AIM.hit, AIM.hit ? AIM.eta : 0); } AIM.on = false; }

/* ===================================================================== ecrans */
const click = (id, f) => $(id).addEventListener('click', () => { Snd.init(); Snd.play('mar', 5, .35, 1); f(); });
function show(m) { body.dataset.m = m; }
const loaded = {}; let busy = false;
function fetchG(i) { return K.defs[i] ? Promise.resolve() : loaded[i] ||= new Promise((ok_, no) => { const s = document.createElement('script'); s.src = 'g' + i + '.js'; s.onload = ok_; s.onerror = () => { delete loaded[i]; no(Error('fichier g' + i + '.js introuvable')); }; document.head.append(s); }); }
let onGpu = -1; async function giant(i, hum) { if (onGpu !== i) { await fetchG(i); await G.giant(K.defs[i]); onGpu = i; } build(i, hum); Snd.giant(i); }
const veil = v => body.classList.toggle('veil', v), wait = t => new Promise(r => setTimeout(r, t));
async function swap(f) { if (busy) return; busy = true; veil(true); await wait(M.bot ? 0 : 320); try { await f(); } catch (e) { $('err').textContent = e.message; } draw(.016); await wait(30); veil(false); busy = false; }
let sel = 0;
function reset() {
  Object.assign(R, { t: 0, coins: 0, cf: 0, pw: [], camp: 0, prog: 0, alt: 0, aw: 0, over: 0, flow: 0, ts: 1, tsT: 1, grav: 1, wind: 0, gust: 0, gustT: 6, sh: 0, shT: 15, evT: 9, ev: null, seen: {}, deck: [], col: -1, gd: 1, ga: 0, gT: 11, chain: 0, bal: 22, falls: 0, calm: 0, calmT: 0, hic: 0, phen: 0, dream: 0, won: false, tipT: 0, jumps: 0, perf: false, dawn: 0, roped: 0, fail: '', evN: 0 }); S.hkT = S.hk = 0; heal = song = outro = null; pano = 0; AIM.on = AIM.down = false; scI = false;
  P.enM = P.en = 100 + 14 * up(0); P.ch = ropeMax(); P.dir = -1; P.rot = 0; P.vx = P.vy = 0; P.hurt = 0; P.safe = H[0]; attach(H[0], true); P.x = H[0].x; R.combo = 0; $('say').className = ''; $('ghost').className = ''; sayT = 0;
}
/* le geant tient entre le titre et son nom */
const homeZ = g => max((g.top + 6) / (V.h * .55), 112 / V.w);
function homeCam(g) { camX = 9; camZ = homeZ(g); camY = V.h * camZ * .215; }
function home(i = sel) { return swap(async () => { sel = i; await giant(i, 0); reset(); mode = 'home'; R.march = 0; const g = GEANTS[i]; camX = 9; homeCam(g); refresh(); show('home'); }); }
const FLO = n => '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(3 - n);
function refresh() {
  const g = GEANTS[sel], lock = sel >= save.open; $('gN').textContent = g.nom; $('gT').textContent = lock ? 'Apaise d’abord ' + GEANTS[sel - 1].nom : g.titre; $('gF').innerHTML = FLO(max(0, save.done[sel] - 1)); $('gF').style.visibility = save.done[sel] ? '' : 'hidden'; $('go').disabled = lock; $('go').textContent = lock ? 'Encore endormi' : save.done[sel] ? 'Y retourner' : 'Grimper'; $('pv').disabled = sel === 0; $('nx').disabled = sel === 4;
  $('dots').innerHTML = GEANTS.map((_, i) => `<i class="${i === sel ? 'on' : ''} ${save.done[i] ? 'ok' : ''}"></i>`).join(''); $('hP').textContent = save.coins; $('mar').hidden = !save.end; const n = AMELIO.filter((_, i) => up(i) < 5 && PRIX[up(i)] <= save.coins).length; $('bU').dataset.n = n || ''; $('oU').dataset.n = n || '';
}
let choice = 0; async function begin(i, hum) {
  await swap(async () => { choice = hum ?? (save.done[i] ? 1 + (random() * 5 | 0) : 0); await giant(i, choice); reset(); mode = 'intro'; const g = GEANTS[i]; $('iN').textContent = g.nom; $('iT').textContent = g.titre; $('iS').textContent = nb(save.done[i] ? gen(HUMEURS[choice].n + '. ' + HUMEURS[choice].d) : g.intro); $('iR').textContent = g.regle; $('iA').textContent = nb(g.aide); camX = 9; camY = g.top / 2 + 14; camZ = max((g.top + 42) / V.h, 112 / V.w); show('intro'); });
}
function start() { mode = 'play'; show('play'); intro = 2.2; save.runs++; store(); hud(); if (save.tut) say('Grimpe jusqu’à son front', 2.6); Snd.play('roar', 0, .5); const g = GEANTS[R.gi], k = g.brow[1]; $('alT').innerHTML = mains.filter(h => h.t === 3 || h.t === 2).map(h => `<i class="${h.t === 3 ? 'p' : 'c'}" style="bottom:${(h.y / k * 100).toFixed(1)}%"></i>`).join(''); }
function finish(ok_) {
  mode = 'over'; $('say').className = ''; sayT = 0; save.coins += R.coins; store(); if (R.march && ok_) { nextMarch(); return; } const g = GEANTS[R.gi]; $('oT').textContent = ok_ ? (R.gi === 4 && !R.march ? 'Et ils marchent' : g.nom + ' est apaisé' + (g.f ? 'e' : '')) : 'Tu as lâché prise'; const pc = min(99, R.alt / g.brow[1] * 100 | 0);
  if (R.march) { save.march = max(save.march, R.march - 1); store(); $('oP').textContent = `${R.march - 1} géant${R.march > 2 ? 's' : ''} d’affilée. Record : ${save.march}.`; } else $('oP').textContent = nb(ok_ ? (R.flow < 3 ? ['Il reste des peines à guérir sur son corps.', 'Une peine guérie sur deux, et une berceuse à chanter sans faute.', R.perf ? 'Il reste une peine à guérir.' : 'Chante la berceuse sans faute pour la dernière fleur.'][R.flow] : 'Les trois fleurs ont éclos.') : `Tu étais à ${floor(R.alt)} m, ${pc} % du chemin. ${R.fail === 'chutes' ? `Tes ${R.falls} chutes t’ont épuisé : vise les replats verts pour souffler.` : 'Repose-toi sur les replats avant d’être à bout.'}`);
  $('oF').innerHTML = ok_ ? FLO(R.flow) : ''; $('oC').textContent = '+' + R.coins; $('oM').textContent = `${floor(R.t / 60)} min ${String(floor(R.t % 60)).padStart(2, '0')}`; $('oA').textContent = ok_ && R.gi < 4 && !R.march ? 'Géant suivant' : 'Regrimper'; $('oA').dataset.nx = ok_ && R.gi < 4 && !R.march ? 1 : ''; refresh(); show('over');
}
/* la longue marche : geants et humeurs au hasard, l'endurance et les pouvoirs se gardent */
async function march() { R.march = 1; await begin(random() * 5 | 0, 1 + (random() * 5 | 0)); R.march = 1; }
async function nextMarch() { const n = R.march + 1, pws = R.pw.slice(-5), en = P.en / P.enM, c = 0; let i = random() * 4 | 0; if (i >= R.gi) i++; await begin(i, 1 + (random() * 5 | 0)); R.march = n; R.pw = pws; P.en = min(P.enM, P.enM * (en + .4)); $('iS').textContent = `Géant n° ${n}. ` + $('iS').textContent; save.march = max(save.march, n - 1); store(); }
let br = 0; function atelier(b = br) { br = b; body.dataset.b = b; body.dataset.sheet = 'up'; $('uC').textContent = save.coins; $('uB').innerHTML = BRANCHES.map((n, i) => `<button data-b="${i}" class="${i === b ? 'on' : ''}">${n}</button>`).join(''); $('uL').innerHTML = AMELIO.map((a, i) => { if (a.b !== b) return ''; const v = up(i), mx = v >= 5, p = PRIX[v]; return `<li><div><b>${a.n}</b><em>${'<i class="on"></i>'.repeat(v)}${'<i></i>'.repeat(5 - v)}</em><span>${mx ? a.d(v) : a.d(v) + ' → ' + a.d(v + 1).replace(/^(Endurance|Bonds|Portée des mains|Une chute coûte|Repos|Récolte|Vivres tous les) /, '')}</span></div><button data-u="${i}" ${mx || p > save.coins ? 'disabled' : ''}>${mx ? 'Max' : p}</button></li>`; }).join(''); }
function buy(i) { const v = up(i), p = PRIX[v]; if (v >= 5 || p > save.coins) return; const t = tier(floor(i / 3)); save.coins -= p; save.up[i]++; store(); P.enM = P.en = 100 + 14 * up(0); Snd.play('ok', v * 2, .6, 1); buzz(20); atelier(); refresh(); const b = floor(i / 3); if (b < 2) { ringFx(P.x, P.y + 1, 3, 1, .85, .4, .7); burst(P.x, P.y + 1.2, 18, 1, .8, .4, 4); } else { const g = GEANTS[R.gi], v2 = VIL[vilN() - 1]; K.at(B.torso, g.J.pelvis[0] - 7 + v2[1] * 1.12, g.top + 3, o2); ringFx(o2.x, o2.y, 9, 1, .85, .4, .9); for (let k = 0; k < 14; k++) fx(A.dot, o2.x, o2.y, rnd(-7, 7), rnd(2, 10), 1, .6, .1, 1, .8, .5, 1, false, -12); } if (tier(b) !== t) say(['Nouvelle tenue !', 'Nouveau grappin !', 'Le village grandit !'][b], 1.6, 'good'); }
$('uB').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Snd.play('tic', 0, .8); atelier(+b.dataset.b); } }); $('uL').addEventListener('click', e => { const b = e.target.closest('button'); if (b) buy(+b.dataset.u); }); $('cL').addEventListener('click', e => { const b = e.target.closest('button'); if (b && mode === 'camp') take(+b.dataset.i); });
click('go', () => begin(sel)); click('pv', () => home(sel - 1)); click('nx', () => home(sel + 1)); click('bU', () => atelier()); click('uX', () => { body.dataset.sheet = ''; if (mode === 'over') home(sel); }); click('iG', start); click('mar', march);
click('oA', () => { const n = $('oA').dataset.nx ? R.gi + 1 : R.gi; if (R.march) return march(); if ($('oA').dataset.nx) home(n); else { sel = n; begin(n); } }); click('oH', () => home(R.gi)); click('oU', async () => { await home(R.gi); atelier(); });
const opt = () => { $('sSnd').textContent = 'Son : ' + (save.snd ? 'oui' : 'non'); $('sVib').textContent = 'Vibrations : ' + (save.vib ? 'oui' : 'non'); }; click('sSnd', () => { save.snd ^= 1; Snd.set(!!save.snd); store(); opt(); }); click('sVib', () => { save.vib ^= 1; store(); opt(); buzz(20); });
function pause(v) { if (v && mode !== 'play') return; paused = v; body.classList.toggle('paused', v); Snd.pause(v); if (v) opt(); AIM.on = AIM.down = false; }
click('pa', () => pause(true)); click('pR', () => pause(false)); click('pQ', () => { pause(false); save.coins += R.coins; R.coins = 0; store(); home(R.gi); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { store(); if (mode === 'play' && !M.bot) pause(true); else Snd.pause(true); } else if (!paused) Snd.pause(false); });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(G.size, 60); }); addEventListener('keydown', e => { if (e.key === 'Escape') goBack(); });
/* bouton retour Android : true = gere par le jeu */
window.goBack = () => { if (busy || mode === 'camp' || mode === 'outro') return true; if (body.dataset.sheet) { body.dataset.sheet = ''; return true; } if (paused) { pause(false); return true; } if (mode === 'play') { pause(true); return true; } if (mode === 'intro' || mode === 'over') { home(R.gi); return true; } return false; };
const M = window.M = { bot: false, prof: false, god: false, pilot: null, R, P, H, AIM, S, V, save, perf, step, start, begin, home, take, down, move, release, event, draw, atelier, giant, reset, reach, vMax, usable, boost, grav, startHeal, startSong, win, finish, cards, stand, T_, hot, geyser, bestRope, get mains() { return mains; }, get mode() { return mode; }, get heal() { return heal; }, get song() { return song; }, get outro() { return outro; }, get pano() { return pano; }, get nH() { return nH; }, tickPos() { K.step(DT); pos(); }, settle(n) { for (let i = 0; i < n; i++) { camera(.03); } } };
(async () => { Snd.set(!!save.snd); await G.load(); sel = min(save.open - 1, 4); await giant(sel, 0); reset(); mode = 'home'; const g = GEANTS[sel]; homeCam(g); refresh(); show('home'); for (let i = 0; i < 60; i++) step(); draw(.016); if (document.fonts) await Promise.race([document.fonts.ready, wait(1500)]); requestAnimationFrame(frame); body.classList.add('ready'); for (let i = 0; i < 5; i++) if (i !== sel && i <= save.open) await fetchG(i).catch(() => { }); })().catch(e => { $('load').textContent = 'Le jeu n’a pas pu démarrer : ' + e.message; });
}
