'use strict';
{
/* ===================================================================== etat */
const V = G.V, NC = G.NC, A = ATLAS, $ = id => document.getElementById(id);
const { sin, cos, exp, abs, min, max, PI, random: rnd, sqrt, atan2, floor } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const KEY = 'marelune1';
const save = { coins: 0, best: 0, bestD: 0, sea: 0, boat: 0, own: [0], mi: [0, 1, 2], mp: [0, 0, 0], mn: 3, md: 0, snd: 1, vib: 1, tut: 0, end: 0, runs: 0, up: [0, 0, 0, 0, 0, 0, 0, 0, 0] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
if (!Array.isArray(save.up) || save.up.length !== UPS.length) save.up = UPS.map(() => 0);
const U = save.up, fullT = () => (save.boat === 5 ? 12 : 9) + .8 * U[1], whoLv = w => U[w * 3] + U[w * 3 + 1] + U[w * 3 + 2];
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
const vib = ms => { if (save.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };

const DT = 1 / 120, GRAV = 21;
let mode = 'title', T = 0, acc = 0, paused = false;
const B = { x: 0, y: 0, vx: 7, vy: 0, a: 0, px: 0, py: 0, pa: 0, air: 0, hPrev: 0, inv: 0, onW: false, wh: 0, sq: 0, top: 0 };
const L = { fx: .2, p: .3, sx: .2, sp: .3, down: false, ph: 0, full: 0, x: 0, y: 0 };          // la lune
const R = { sea: 0, d0: 0, dist: 0, night: 1, score: 0, stars: 0, chain: 0, chT: 0, mult: 1, hits: 0, clean: 0, end: 0, over: 0, sh: 0, w: VOWS.map(() => 0), forgiven: 0, free: 0, lastSay: 0, tut: -1 };
const st = {};                                                                                 // compteurs de la traversee
const cam = { x: 0, y: 0, px: 0, py: 0, sh: 0, fr: .33 };
const env = { c0: [0, 0, 0], c1: [0, 0, 0], c2: [0, 0, 0], w0: [0, 0, 0], w1: [0, 0, 0], wb: [0, 0, 0], gl: [0, 0, 0], ac: [0, 0, 0], tint: [1, 1, 1], mw: 0, au: 0, bio: 0, swell: .4, cloud: .5, mx: 0, my: 0, cx: 0, cy: 0, t: 0, dawn: 0, ma: 1, fl: 0 };
const COLK = ['c0', 'c1', 'c2', 'w0', 'w1', 'wb', 'gl', 'ac', 'tint'], NUMK = ['mw', 'au', 'bio', 'swell', 'cloud'];
const base = {}; COLK.forEach(k => base[k] = PAL[0][k].slice()); NUMK.forEach(k => base[k] = PAL[0][k]);

/* ===================================================================== mer */
const N = 144, u = new Float32Array(N), uv = new Float32Array(N), M0 = 5;
let dx = 1;
function swell(x) {
  const s = env.swell;
  let w = 0; if (EV.k === 3) for (let i = 0; i < 3; i++) { const d = (x - EV.w[i]) / 4.6; if (d > -3 && d < 3) w += 4.6 * exp(-d * d); }
  return w + s * (.62 * sin(x * .31 + T * .9) + .38 * sin(x * .57 - T * 1.15 + 1.3) + .16 * sin(x * 1.23 + T * 1.7));
}
function pull(x) {                              // x monde -> deformation due a la lune
  const f = clamp((x - cam.x + M0) / dx, 0, N - 1.001), i = f | 0;
  return u[i] + (u[i + 1] - u[i]) * (f - i);
}
const EV = { k: -1, on: 0, x0: 0, x1: 0, at: 0, w: [0, 0, 0], a: [0, 0, 0, 0, 0], bag: [], c: 0 };
const seaH = x => swell(x) + pull(x);
function whaleTop(x) {
  let h = -99;
  for (const e of E) if (e.on && (e.t === WHALE || e.t === FLOE)) {
    const S = e.S, q = (x - e.x - S.x0) / (S.x1 - S.x0);
    if (q > 0 && q < 1) { const f = q * 31, i = f | 0, a = S.top[i], b = S.top[min(31, i + 1)]; h = max(h, e.y + lerp(a, b, f - i) - .1); }
  }
  return h;
}
function stepSea() {
  dx = (V.w + 2 * M0) / (N - 1);
  const pw = (.35 + 5.4 * L.sp) * (1 + .04 * U[0]) * (L.full > 0 ? 1.18 : 1) * env.ma, mx = L.sx * V.w + M0, m2 = (1 - L.sx) * V.w + M0, tw = EV.a[2] * .8, sg = 1 - 1.85 * EV.a[1], w = 3.3, w2 = 7.5, c = 26 / (dx * dx) * .5;
  let ix = -999; for (const e of E) if (e.on && e.t === FLOE && abs(e.x - B.x) < abs(ix - B.x)) ix = e.x;      // sous la glace, la lune n'a plus prise
  const ic = ix - cam.x + M0;
  for (let i = 0; i < N; i++) {
    const d = i * dx - mx, a = d / w, b = d / w2;
    let tgt = 1.42 * exp(-a * a) - .42 * exp(-b * b);
    if (tw > .01) { const e = (i * dx - m2) / w; tgt += tw * exp(-e * e); }
    tgt *= pw * sg * (.1 + .9 * smooth(6, 8.6, abs(i * dx - ic)));
    const l = i ? u[i - 1] : u[0], r = i < N - 1 ? u[i + 1] : u[N - 1];
    uv[i] += (150 * (tgt - u[i]) - 14.5 * uv[i] + c * (l + r - 2 * u[i])) * DT;
  }
  for (let i = 0; i < N; i++) u[i] += uv[i] * DT;
}
function kick(x, v, w) {
  const c = (x - cam.x + M0) / dx;
  for (let i = max(0, c - 12 | 0); i < min(N, c + 12); i++) { const d = (i - c) * dx / w; uv[i] += v * exp(-d * d); }
}

/* ===================================================================== entites (reserve fixe) */
const STAR = 0, REEF = 1, ARCH = 2, FLOAT = 3, WHALE = 4, LANT = 5, STORM = 6, ISLE = 7, JELLY = 8, FOG = 9, FLOE = 10;
const E = []; for (let i = 0; i < 110; i++) E.push({ on: false, t: 0, x: 0, y: 0, y0: 0, S: null, ph: 0, hit: 0, seen: 0, k: 0, a: 0, n: 0 });
function add(t, x, y, S, k = 0) {
  for (const e of E) if (!e.on) { e.on = true; e.t = t; e.x = x; e.y = e.y0 = y; e.S = S; e.ph = rnd() * 6; e.hit = e.seen = e.a = e.n = 0; e.k = k; return e; }
  return null;
}
let nextX = 0, lastK = '';
const stars = (n, f) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5, p = f(t); add(STAR, p[0], p[1], A.star); } };
for (const S of [A.arch0, A.arch1]) S.lo = min(...S.bot.slice(9, 23));   // plafond de l'arche
const REEFS = [A.reef0, A.reef1, A.reef2];
function reef(x, top) { const S = REEFS[rnd() * 3 | 0]; add(REEF, x, top - S.y1, S); }
function seg(kind, x, d) {                      // pose un motif, renvoie sa longueur
  switch (kind) {
    case 'surf': { const h = 1.4 + rnd() * 2.2; stars(9, t => [x + t * 13, 1.1 + h * sin(t * PI)]); return 15; }
    case 'wave': stars(12, t => [x + t * 20, 1.9 + 1.5 * sin(t * PI * 3)]); return 22;
    case 'reef': { const h = .9 + rnd() * (.8 + 1.6 * d); reef(x + 6, h); stars(7, t => [x + 1.5 + t * 9, h + 1.5 + 1.1 * sin(t * PI)]); return 14; }
    case 'reefs': { const h = 1 + 1.3 * d, h2 = .8 + rnd() * 1.6 * d; reef(x + 5, h); reef(x + 8.2, h2); stars(9, t => [x + 1 + t * 12, max(h, h2) + 1.6 + .8 * sin(t * PI)]); return 17; }
    case 'arch': {
      const S = rnd() < .5 ? A.arch0 : A.arch1, ce = 3.35 - .55 * d, lo = S.lo;
      add(ARCH, x + 7, ce - lo, S); stars(7, t => [x + 2 + t * 10, .9]);
      if (rnd() < .3) add(LANT, x + 7, ce - lo + S.y1 + 2.4, A.lantern);
      return 16;
    }
    case 'storm': { add(STORM, x + 7, 3.5 - .55 * d, A.storm); stars(8, t => [x + 1.5 + t * 11, .8]); return 17; }
    case 'float': { const e = add(FLOAT, x + 6, 0, R.sea === 3 ? (rnd() < .5 ? A.ice0 : A.ice1) : A.buoy); stars(7, t => [x + 1.5 + t * 9.5, 2.2 + 3.0 * sin(t * PI)]); return 15; }
    case 'whale': { add(WHALE, x + 8, -6, A.whale); stars(9, t => [x + 17 + t * 14, 4 + 4 * sin(min(1, t * 1.1 + .12) * PI)]); return 33; }
    case 'sky': { const h = 6.5 + rnd() * 2 + d; stars(9, t => [x + 2 + t * 13, h * (.45 + .55 * sin(t * PI))]); if (rnd() < .55) add(LANT, x + 8.5, h + 2, A.lantern); return 18; }
    case 'jelly': { for (let i = 0; i < 3; i++) { add(JELLY, x + 6 + i * 13, 0, A.jelly); stars(5, t => [x + 8.5 + i * 13 + t * 8, 3.2 + 2.6 * sin(t * PI)]); } return 46; }
    case 'bank': { for (let i = 0; i < 4; i++) add(FOG, x + 6 + i * 5.5, .4 + rnd() * 1.6, i % 2 ? A.cloud0 : A.cloud1, 1.5 + rnd() * .5); reef(x + 17, .8 + .6 * d); stars(10, t => [x + 3 + t * 24, 2.2 + 1.2 * sin(t * PI)]); return 31; }
    case 'floe': { add(FLOE, x + 9, .35, A.floe); stars(9, t => [x + 4 + t * 10, 2.3]); stars(6, t => [x + 17 + t * 8, 2.6 + 2.4 * sin(t * PI)]); return 27; }
    case 'lant': { add(LANT, x + 5, 4.6 + rnd() * 2, A.lantern); return 11; }
  }
  return 10;
}
const MIX = [
  ['surf', 'reef', 'wave', 'reef', 'arch', 'sky', 'reef', 'arch', 'lant'],
  ['surf', 'reef', 'float', 'arch', 'whale', 'jelly', 'reefs', 'jelly', 'lant'],
  ['reef', 'bank', 'arch', 'reefs', 'sky', 'whale', 'bank', 'float', 'lant'],
  ['float', 'floe', 'reefs', 'arch', 'sky', 'floe', 'reef', 'float', 'lant'],
  ['storm', 'reefs', 'float', 'reef', 'arch', 'sky', 'storm', 'wave', 'lant'],
  ['sky', 'whale', 'reefs', 'arch', 'float', 'jelly', 'storm', 'reef', 'lant'],
];
const seaStart = i => { let s = 0; for (let k = 0; k < i; k++) s += SEAS[k].len; return s; };
let seaEnd = 0, isleOut = false, bag = [];
const diff = () => R.free ? min(1.5, .45 + R.dist / 3500) : clamp(R.sea * .17 + (1 - (seaEnd - B.x) / SEAS[R.sea].len) * .25, 0, 1.2);
function spawn() {
  if (mode === 'title') return;
  while (nextX < cam.x + V.w + 16) {
    if (R.tut >= 0) { tutSpawn(); continue; }
    if (!isleOut && nextX > seaEnd - 34) {      // escale : zone calme
      isleOut = true; add(ISLE, seaEnd + 6, 0, A['isle' + SEAS[R.sea].isle]);
      stars(12, t => [seaEnd - 24 + t * 26, 1.6 + sin(t * PI * 2)]);
      nextX = seaEnd + 22; continue;
    }
    if (R.sea === 5 && !R.free && isleOut) { nextX += 999; return; }
    if (nextX > EV.at && EV.x1 < B.x && seaEnd - nextX > 200) { planEvent(); continue; }
    if (!bag.length) { bag = MIX[R.sea].slice(); for (let i = bag.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, t = bag[i]; bag[i] = bag[j]; bag[j] = t; } }
    let k = bag.pop(); if (k === lastK && bag.length) { const q = bag.pop(); bag.push(k); k = q; }
    lastK = k; const d = diff();
    nextX += seg(k, nextX, d) + max(2.5, 8 - 4.5 * d) + rnd() * 3;
  }
}
function planEvent() {                           // une zone dont la regle change, tiree sans repetition
  if (!EV.bag.length) { EV.bag = [0, 1, 2, 3, 4].sort(() => rnd() - .5); if (EV.bag[4] === EV.last) EV.bag.reverse(); }
  const k = M.ev >= 0 ? M.ev : EV.bag.pop(), x = nextX + 6; EV.last = k; EV.next = k; EV.x0 = x; EV.x1 = x + (k === 3 ? 118 : 112); EV.on = 0;
  if (k === 1) for (let i = 0; i < 4; i++) stars(9, t => [x + 14 + i * 25 + t * 16, .9 + .5 * sin(t * PI)]);
  if (k === 2) for (let i = 0; i < 4; i++) seg(i % 2 ? 'wave' : 'surf', x + 12 + i * 25, 0);
  if (k === 3) for (let i = 0; i < 3; i++) { add(LANT, x + 32 + i * 34, 9.5, A.lantern); stars(6, t => [x + 27 + i * 34 + t * 12, 6.5 + 2 * sin(t * PI)]); }
  if (k === 4) for (let i = 0; i < 4; i++) { stars(10, t => [x + 12 + i * 25 + t * 19, 3 + (6 + i) * sin(t * PI)]); if (i % 2) add(LANT, x + 21 + i * 25, 12, A.lantern); }
  nextX = EV.x1 + 8; EV.at = EV.x1 + 150 + rnd() * 110;
}
function stepEvent() {
  const inn = EV.next >= 0 && B.x > EV.x0 && B.x < EV.x1;
  if (inn && !EV.on) {
    EV.on = 1; EV.k = EV.next; EV.c = 0; title(EVENTS[EV.k][0]); hush(); say([EVENTS[EV.k][1]], 3.4, 'tut'); Snd.play('full', [0, -9, 4, -12, 7][EV.k], .7, 1); vib([20, 40, 20]);
    for (let i = 0; i < 3; i++) EV.w[i] = EV.x0 + 62 + i * 52;
  }
  if (!inn && EV.on) { EV.on = 0; EV.next = -1; if (EV.k !== 3) EV.k = -1; st.ev++; bonus('Traversé', 100, true); }
  for (let i = 0; i < 5; i++) EV.a[i] += ((EV.on && EV.k === i ? 1 : 0) - EV.a[i]) * 2.6 * DT;
  if (EV.k === 3) { for (let i = 0; i < 3; i++) EV.w[i] -= 5 * DT; if (!EV.on && EV.w[2] < cam.x - 16) EV.k = -1; }
  if (EV.on && EV.k === 0 && (EV.c -= DT) < 0) { EV.c = .2 + rnd() * .16; const e = add(STAR, cam.x + V.w * (.35 + rnd() * .9), cam.y + V.h - V.sea, A.star, 1); if (e) e.n = 7 + rnd() * 4; }
}
/* apprentissage : quatre gestes, un motif par geste */
const TUT = [
  ['Glisse ton doigt n’importe où. <b>Tu es la lune.</b>', 26, x => stars(8, t => [x + 9 + t * 14, 1.4])],
  ['Reste <b>derrière la barque</b> : la vague la pousse.', 46, x => stars(18, t => [x + t * 38, 1.6 + sin(t * 9) * .4])],
  ['Descends pour <b>soulever la mer</b>, passe au-dessus du rocher.', 46, x => { reef(x + 24, 1.2); stars(9, t => [x + 18 + t * 12, 2.4 + 1.2 * sin(t * PI)]); }],
  ['Lâche tout : la mer <b>s’abaisse</b>. Passe sous l’arche.', 46, x => seg('arch', x + 18, 0)],
  ['D’un <b>coup sec vers le bas</b>, la mer bondit !', 50, x => { seg('sky', x + 16, -1); add(LANT, x + 30, 6, A.lantern); }],
];
function tutSpawn() {
  if (R.tut >= TUT.length) { R.tut = -1; save.tut = 1; store(); return; }
  const q = TUT[R.tut]; q[2](nextX); tutAt.push([nextX - (R.tut ? 2 : 14), q[0]]); nextX += q[1]; R.tut++;
}
const tutAt = [];

/* ===================================================================== particules (reserve fixe) */
const NP = 420, pt = new Float32Array(NP * 13); let pi_ = 0;
const PS = [A.dot, A.glow, A.spark, A.ring, A.star, A.px];
//            x y vx vy vie max taille r g b additif sprite gravite
function part(x, y, vx, vy, life, size, r, g, b, add, s, gr) {
  const o = pi_ * 13; pi_ = (pi_ + 1) % NP;
  pt[o] = x; pt[o + 1] = y; pt[o + 2] = vx; pt[o + 3] = vy; pt[o + 4] = pt[o + 5] = life; pt[o + 6] = size; pt[o + 7] = r; pt[o + 8] = g; pt[o + 9] = b; pt[o + 10] = add; pt[o + 11] = s; pt[o + 12] = gr;
}
function splash(x, y, n, f) {
  const g = env.gl, w = env.wb;
  for (let i = 0; i < n; i++) { const a = (rnd() - .5) * 2.2, v = f * (.35 + rnd() * .75), m = rnd() * .7; part(x + a * .7, y, sin(a) * v + B.vx * .45, cos(a) * v, .5 + rnd() * .5, .06 + rnd() * .13, lerp(w[0], g[0], m), lerp(w[1], g[1], m), lerp(w[2], g[2], m), 0, 0, 17); }
}
function burst(x, y, n, r, g, b, f, sp = 2) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = f * (.3 + rnd() * .8); part(x, y, cos(a) * v + B.vx * .5, sin(a) * v, .4 + rnd() * .5, .18 + rnd() * .3, r, g, b, 1, sp, 3); } }

/* ===================================================================== interface */
const ui = document.body, sayEl = $('say'), pops = [...document.querySelectorAll('.pop')]; let popI = 0;
const setTxt = (el, v) => { if (el._v !== v) { el._v = v; el.textContent = v; } };
function pop(txt, big) {
  const p = pops[popI]; popI = (popI + 1) % pops.length;
  p.textContent = txt; p.className = 'pop'; void p.offsetWidth;
  p.style.top = 27 + popI * 4.8 + '%';
  p.className = 'pop go' + (big ? ' big' : '');
}
let sayQ = [], sayT = 0;
function say(lines, hold = 3.6, cls = '') { for (const l of lines) sayQ.push([l, hold, cls]); }
function sayTick(dt) {
  if (sayT > 0) { sayT -= dt; if (sayT < .5) sayEl.classList.remove('on'); return; }
  if (sayQ.length) { const q = sayQ.shift(); if (q[2]) sayEl.innerHTML = q[0]; else sayEl.textContent = q[0]; sayEl.className = q[2] + ' on'; sayT = q[1]; }
}
const hush = () => { sayQ = []; sayT = 0; sayEl.className = ''; };
const fmt = n => Math.round(n).toLocaleString('fr-FR');
const show = m => { ui.dataset.m = m; };

/* ===================================================================== regles */
function bonus(txt, pts, big) {
  R.chain += big ? 4 : 2; R.chT = 5 + .6 * U[8]; const p = Math.round(pts * mult() * gain()); R.score += p; pop(txt + '  +' + p, big);
}
const gain = () => 1 + .4 * R.w[2];
function mult() { const m = min(8, 1 + floor(R.chain / 9)); if (m > R.mult) { bump(); } R.mult = m; st.mult = max(st.mult, m); return m; }
function bump() { const e = $('mul'); e.classList.remove('b'); void e.offsetWidth; e.classList.add('b'); }
function gotStar(e) {
  e.on = false; R.stars++; st.star++; R.chain++; R.chT = 5 + .6 * U[8]; R.score += 5 * mult() * gain();
  if (R.w[8] && R.stars % 3 === 0) { R.stars += R.w[8]; }
  R.night = min(1, R.night + .0085);
  if (L.full <= 0) { L.ph = min(1, L.ph + (1 + R.w[1]) / (42 - 3 * U[1])); if (L.ph >= 1) fullMoon(); }
  Snd.star(R.chain % 15); vib(8);
  burst(e.x, e.y, 5, 1, .78, .35, 4); part(e.x, e.y, B.vx * .6, 0, .35, 1.1, .9, .65, .3, 1, 1, 0);
}
function fullMoon() {
  L.full = fullT(); st.full++; Snd.play('full', 0, .9, 1); vib([20, 40, 60]);
  bonus('Pleine lune !', 100, true); cam.sh = .4;
  part(cam.x + L.x, L.y - V.sea + cam.y, B.vx, 0, .9, 9, 1, .8, .4, 1, 3, 0);
}
function hit(e, hx, hy) {
  e.hit = 1;
  if (L.full > 0) {
    st.smash++; bonus('Brisé !', 50); burst(hx, hy, 22, 1, .8, .45, 9); Snd.play('thud', 5, .7); vib(25); cam.sh = .5; if (e.t !== STORM) e.on = false; else e.k = 1; return;
  }
  if (B.inv > 0) return;
  B.inv = 1.7; B.vx *= .42 + .06 * U[4]; B.vy = 6.5; B.y += .15; cam.sh = 1; R.clean = 0; R.chain = 0; R.mult = 1; env.fl = .35;
  Snd.play('thud', 0, 1); Snd.play('splash', -4, .6); vib([45, 30, 70]); splash(hx, hy, 22, 9);
  if (save.boat === 3 && !R.forgiven) { R.forgiven = 1; pop('Le Givre te protège'); return; }
  if (R.sh > 0) { R.sh--; pop('L’ancre tient bon'); return; }
  if (R.end || R.tut >= 0 || !save.tut) return;
  R.hits++; R.night -= .20 * (1 - .12 * U[4]); pop('La nuit pâlit…');
}
function collide() {
  const bx = B.x, k = B.y - .22, tp = B.y + 2.15;
  for (const e of E) {
    if (!e.on) continue;
    const ddx = e.x - bx;
    if (e.t === STAR || e.t === LANT) {
      const ddy = e.y - (B.y + 1), r = e.t === LANT ? 2.1 : 1.65;
      const mag = L.full > 0 ? 7 : (save.boat === 2 ? 4.2 : 2.7) * (1 + .2 * U[6]) * (1 + .7 * R.w[4]), d2 = ddx * ddx + ddy * ddy;
      if (d2 < r * r) {
        if (e.t === STAR) gotStar(e);
        else { e.on = false; st.lantern++; R.night = min(1, R.night + .22 * (1 + .2 * U[7])); bonus('Lanterne', 40, true); Snd.play('box', 12, .6, 1); Snd.play('box', 19, .5, 1); vib(30); burst(e.x, e.y, 20, 1, .55, .2, 7); }
      } else if (d2 < mag * mag) { const q = DT * (L.full > 0 ? 9 : 5); e.x -= ddx * q; e.y -= ddy * q; e.x += B.vx * DT * .7; }
      continue;
    }
    if (e.t === JELLY) { if (!e.hit && abs(ddx) < 1.25 && B.y - e.y < .9 && B.vy < 6) { e.hit = 1; e.a = 1; B.y += .35; B.vy = 13.5; B.vx = max(B.vx, 10.5); st.jelly++; bonus('Rebond', 20); Snd.play('pluck', 12, .7, 1); Snd.play('box', 4, .4, 1); vib(20); part(e.x, e.y + .8, 0, 0, .5, 2.6, 1, .55, .9, 1, 3, 0); } continue; }
    if (e.t === FOG || e.t === FLOE || e.hit || abs(ddx) > 7) continue;
    const S = e.S, w = S.x1 - S.x0;
    if (e.t === REEF || e.t === FLOAT) {
      let gap = 99, at = 0;
      for (let o = -1.15; o <= 1.16; o += .23) {
        const q = (bx + o - e.x - S.x0) / w; if (q <= 0 || q >= 1) continue;
        const kl = k + abs(o) * abs(o) * .18 + o * sin(B.a) , g = kl - (e.y + S.top[q * 32 | 0] - .12);
        if (g < gap) { gap = g; at = o; }
      }
      if (gap < 0) { hit(e, bx + at, k); continue; }
      e.n = e.n ? min(e.n, gap) : gap;
      if (!e.seen && ddx < -1.9) { e.seen = 1; if (e.n < .75) { st.near++; R.night = min(1, R.night + .06 * R.w[6]); bonus('Frôlé', 25); Snd.play('whoosh', 4, .5); vib(12); } else if (e.t === FLOAT) bonus('Sauté', 15); }
    } else if (e.t === ARCH || e.t === STORM) {
      const span = e.t === ARCH ? 2.6 : 3.2; let up = false, bad = false;
      for (let o = -.35; o <= .56; o += .3) {
        if (abs(bx + o - e.x) > span) continue;
        const i = clamp((bx + o - e.x - S.x0) / w * 32 | 0, 0, 31), hi = e.y + S.top[i], lo = e.y + (e.t === ARCH ? max(S.bot[i], S.lo) : S.bot[i]);   // les piliers sont en retrait
        if (k > hi - .5) up = true; else if (tp > lo + .15) bad = true;
      }
      if (up) e.n = 1;
      if (bad && !up) { hit(e, bx, tp); continue; }
      if (!e.seen && ddx < -3) { e.seen = 1; if (e.n) { st.over++; bonus('Par-dessus !', 80, true); } else { st.arch++; bonus(e.t === ARCH ? "Sous l'arche" : "Sous l'orage", 25); } }
    }
  }
}

/* ===================================================================== barque */
function stepBoat() {
  const sea = seaH(B.x), wt = whaleTop(B.x), solid = wt > sea, h = solid ? wt : sea;
  const cruise = mode === 'title' ? 5 : (R.end ? 8.5 : (7 + 2.6 * min(1.3, diff())) * (1 + .04 * U[3])) + (L.full > 0 ? 2.5 : 0);
  let vs = clamp((h - B.hPrev) / DT, -26, solid ? 9.5 : 19); B.hPrev = h;
  B.vy -= GRAV * (1 - .48 * EV.a[4]) * (R.sea === 5 && mode === 'play' && !R.end ? .8 : 1) * (1 - min(.45, .16 * R.w[0])) * (B.air > 0 && B.vy < 0 ? 1 - .06 * U[5] : 1) * DT; const ny = B.y + B.vy * DT;
  if (ny > h) {
    B.y = ny; B.onW = B.y - h < .28;
    if (B.y - h > .3) {
      if (!B.air && B.vy > 3) { if (save.boat === 4) B.vy *= 1.13; Snd.play('whoosh', 0, .35); }
      B.air += DT;
    }
  } else {
    if (B.air > .22) land(h, vs);
    B.air = 0; B.onW = true; B.y = h; B.vy = vs;
  }
  B.top = B.air ? max(B.top, B.y) : B.y;
  const sl = ((solid ? max(whaleTop(B.x + .5), seaH(B.x + .5)) : seaH(B.x + .5)) - (solid ? max(whaleTop(B.x - .5), seaH(B.x - .5)) : seaH(B.x - .5)));
  const cs = clamp(sl, -1.5, 1.5);
  if (B.onW) {
    B.vx += clamp(-GRAV * .38 * cs, -8, 8.5) * DT;
    B.vx -= (B.vx - cruise) * .85 * DT;
    if (solid && !B.wh && onIce()) { B.wh = 1; bonus('Glissade', 30); Snd.play('whoosh', 6, .6); }
    if (solid && B.wh && onIce()) { B.vx += 5 * DT; if (rnd() < .12) part(B.x - .6, B.y, B.vx * .3, 1 + rnd() * 3, .5, .06 + rnd() * .08, .9, .97, 1, 0, 0, 9); }
    if (solid && !B.wh) { B.wh = 1; st.whale++; bonus('Dos de baleine', 60, true); Snd.play('whale', 0, .7, 1); }
  } else B.vx -= (B.vx - cruise) * .12 * DT;
  B.vx = clamp(B.vx, 3.6, 15.5 + min(1.5, R.w[9]));
  B.x += B.vx * DT;
  const ta = B.onW ? atan2(cs, 1) * .92 : clamp(atan2(B.vy, B.vx) * .62, -.7, .7);
  B.a += (ta - B.a) * (B.onW ? 13 : 5) * DT;
  B.sq += (0 - B.sq) * 9 * DT; if (B.inv > 0) B.inv -= DT;
}
const onIce = () => { for (const e of E) if (e.on && e.t === FLOE && abs(e.x - B.x) < 7.6) return true; return false; };
function land(h, vs) {
  const s = atan2(seaH(B.x + .5) - seaH(B.x - .5), 1), v = atan2(B.vy - vs * .5, B.vx), imp = vs - B.vy;
  splash(B.x, h, min(26, 6 + imp * 1.3 | 0), min(11, 3 + imp * .5)); kick(B.x, -min(14, imp * .9), 1.5);
  B.sq = min(.3, imp * .018); Snd.play('splash', rnd() * 4 - 2, min(.8, imp * .045)); cam.sh = max(cam.sh, min(.5, imp * .022));
  if (mode !== 'play') return;
  st.air = max(st.air, B.air);
  if (B.air > .55) {
    st.jump++; if (B.air > 1) R.night = min(1, R.night + .035 * R.w[7]);
    if (abs(s - v) < .36 && s < -.06) { st.perfect++; B.vx = min(15.5 + R.w[9], B.vx + 2.6 + 2.5 * R.w[9]); if (R.w[9]) B.vx = min(17, B.vx); bonus('Glisse parfaite', 40, true); vib(22); part(B.x, h, B.vx * .7, 0, .5, 2.4, env.gl[0], env.gl[1], env.gl[2], 1, 3, 0); }
    else { B.vx *= .93; if (B.air > .8) bonus('Envol', 15); }
  }
}

/* ===================================================================== pilote automatique (accueil et tests) */
function bot() {
  if (M.slow && (M.wait = (M.wait || 0) - DT) > 0) { L.fx += clamp(M.f1 - L.fx, -.03, .03); L.p += clamp(M.p1 - L.p, -.05, .05); return; }
  let f = (B.x - cam.x) / V.w, fx = EV.a[1] > .5 ? f + .15 : f - .155, p = .62, best = 99;
  for (const e of E) {
    if (!e.on || e.hit || e.t === STAR || e.t === ISLE || e.t > 7) continue;
    const d = e.x - B.x, t = d / B.vx; if (d < -3.2 || d > 22) continue;
    if (d > best) continue;
    if ((e.t === ARCH || e.t === STORM) && t < .95) { best = d; fx = clamp(f - .3, .02, 1); p = 0; }
    else if (e.t === REEF && t < .75) { best = d; fx = f + (d > 0 ? .015 : -.05); p = clamp((e.y + e.S.y1 + 1.0) / 5.4, .3, 1); }
    else if (e.t === FLOAT && t < .85) { best = d; fx = f; p = t > .42 ? 0 : 1; if (d < 1) p = .3; }
    else if (e.t === LANT && t < .9 && t > 0) { best = d; fx = f; p = t > .45 ? 0 : 1; }
  }
  if (M.slow) { M.wait = M.slow * (.5 + rnd()); M.f1 = fx + (rnd() - .5) * .10; M.p1 = p + (rnd() - .5) * .25; return; }
  L.fx += clamp(fx - L.fx, -.05, .05); L.p += clamp(p - L.p, -.09, .09);
}

/* ===================================================================== pas de simulation */
function step() {
  T += DT;
  B.px = B.x; B.py = B.y; B.pa = B.a; cam.px = cam.x; cam.py = cam.y;
  if (mode === 'title' || M.bot) bot();
  else if (!L.down && !R.over) L.p += (.06 - L.p) * 5 * DT;
  L.fx = clamp(L.fx, .09, .94); L.p = clamp(L.p, 0, 1);
  L.sx += (L.fx - L.sx) * 26 * DT; L.sp += (L.p - L.sp) * 26 * DT;
  if (L.full > 0) { L.full -= DT; L.ph = max(0, L.full / fullT()); if (L.full <= 0) { L.ph = 0; L.full = 0; } }
  const pd = cam.x;
  stepSea(); stepBoat();
  // la camera suit la barque ; plus on va vite, plus on voit loin
  cam.fr += (lerp(.36, .27, smooth(7, 14, B.vx)) - cam.fr) * .9 * DT;
  cam.x = B.x - V.w * cam.fr;
  cam.y += (max(0, (B.y - 7) * .75) - cam.y) * 5 * DT;
  if (cam.sh > 0) cam.sh = max(0, cam.sh - DT * 2.2);
  if (env.fl > 0) env.fl = max(0, env.fl - DT * 1.8);
  for (const e of E) {
    if (!e.on) continue;
    if (e.x < cam.x - 14) { e.on = false; continue; }
    if (e.t === STAR && e.k === 1) { e.y -= e.n * DT; e.x += B.vx * .55 * DT; if (rnd() < .25) part(e.x, e.y, B.vx * .5, 1, .5, .35, 1, .8, .45, 1, 2, 0); if (e.y < seaH(e.x)) { e.on = false; splash(e.x, e.y, 5, 5); } }
    else if (e.t === JELLY) { e.y += (seaH(e.x) - .25 - e.y) * 9 * DT; if (e.a > 0) e.a = max(0, e.a - DT * 2); }
    else if (e.t === FLOE) e.y = e.y0 + .12 * sin(T * .9 + e.ph);
    else if (e.t === FLOAT) { const g = seaH(e.x); e.y += (g - .1 - e.y) * 12 * DT; e.a = (seaH(e.x + .6) - seaH(e.x - .6)) * .5; }
    else if (e.t === WHALE) {
      const near = e.x - B.x < 15 && e.x > cam.x - 9; e.x += 3.4 * DT; e.k += DT;
      const ty = B.x > e.x + 6 ? -6 : near ? .95 : -4.5; e.y += clamp(ty - e.y, -3, 3) * 2.1 * DT;
    } else if (e.t === LANT) e.y = e.y0 + .35 * sin(T * 1.4 + e.ph);
    else if (e.t === STORM && !e.hit && rnd() < .0035 && abs(e.x - B.x) < 16) { e.a = 1; env.fl = max(env.fl, .14); }
    if (e.t === STORM && e.a > 0) e.a = max(0, e.a - DT * 3);
  }
  if (mode === 'play') { collide(); stepEvent(); rules(); }
  else if (B.wh && whaleTop(B.x) < -50) B.wh = 0;
}
function rules() {
  if (B.wh && whaleTop(B.x) < -50) B.wh = 0;
  const d = B.x - R.d0; R.score += (d - R.dist) * R.mult * gain(); R.clean += d - R.dist; R.dist = d; st.dist = d; st.score = R.score; st.clean = max(st.clean, R.clean);
  if (R.chT > 0) { R.chT -= DT; if (R.chT <= 0) { R.chain = 0; R.mult = 1; } }
  const tut = !save.tut || R.tut >= 0;
  if (!R.end && !tut && L.full <= 0) R.night -= DT * (1 + .22 * R.w[2]) / ((R.free ? max(6, 28 - R.dist / 90) : 33 - 2.4 * R.sea) * (save.boat === 1 ? 1.12 : 1) * (1 + .07 * U[2]));
  while (tutAt.length && B.x > tutAt[0][0]) { hush(); say([tutAt.shift()[1]], 5.2, 'tut'); }
  spawn();
  if (B.x > seaEnd && !R.end) arrive();
  if (R.end) finale();
  else if (R.night <= 0 && !R.over) dawn();
}
function arrive() {
  const s = SEAS[R.sea];
  if (R.sea === 5 && !R.free) { R.end = .0001; seaEnd = 1e9; hush(); return; }
  R.night = min(1, R.night + .45); bonus('Escale', 150, true); Snd.play('full', -5, .6, 1); vib(40);
  if (!R.free) { hush(); say(s.say, 4.2); }
  R.sea = (R.sea + 1) % 6; if (!R.free && R.sea > save.sea) { save.sea = R.sea; store(); }
  seaEnd += R.free ? 500 : SEAS[R.sea].len; isleOut = false; bag = [];
  if (M.bot) vow(rnd() * VOWS.length | 0); else openVow();
}
let vowOn = false, ts = 1;
function vow(i) { R.w[i]++; if (i === 3) R.night = 1; if (i === 5) R.sh += 2; }
function openVow() {
  const p = VOWS.map((v, i) => i).sort(() => rnd() - .5).slice(0, 3);
  $('vL').innerHTML = p.map(i => `<button data-v="${i}"><b>${VOWS[i][0]}</b><span>${VOWS[i][1]}</span></button>`).join('');
  vowOn = paused = true; L.down = false; pid = null; show('vow');
}
$('vL').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !vowOn) return;
  vow(+b.dataset.v); vowOn = paused = false; last = 0; ts = .2; show('play'); Snd.play('full', 2, .6, 1); vib(30); title(SEAS[R.sea].n);
});
function title(t) { const e = $('where'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'go'; }
/* le renversement : toute la partie on fuit l'aube ; ici, on l'accueille */
function finale() {
  const b = R.end; R.end += DT;
  R.night = max(0, min(R.night, 1 - R.end / 17));
  for (let i = 0; i < 4; i++) if (b < 1.5 + i * 5 && R.end >= 1.5 + i * 5) say([FINALE[i]], 4.6);
  if (R.end > 23 && !R.over) { R.over = 1; save.end = 1; Snd.play('dawn', 0, .8, 1); finish(true); }
}
function dawn() { R.over = .0001; Snd.play('dawn', 0, .9, 1); vib(60); hush(); finish(false); }

/* ===================================================================== parties */
const KEYS = ['star', 'jump', 'dist', 'arch', 'near', 'full', 'perfect', 'mult', 'whale', 'lantern', 'air', 'clean', 'smash', 'over', 'score', 'ev', 'jelly'];
function reset(sea, free) {
  for (const k of COLK) for (let i = 0; i < 3; i++) env[k][i] = base[k][i] = PAL[sea][k][i];
  for (const k of NUMK) env[k] = base[k] = PAL[sea][k];
  pt.fill(0); dawnS = 0;
  for (const e of E) e.on = false; KEYS.forEach(k => st[k] = 0); tutAt.length = 0; bag = []; lastK = ''; hush();
  R.sea = sea; R.free = free ? 1 : 0; R.dist = R.score = R.stars = R.chain = R.chT = R.hits = R.clean = R.end = R.over = R.forgiven = 0; R.mult = 1; R.night = 1;
  R.w = VOWS.map(() => 0); R.sh = 0; vowOn = false; ts = 1; EV.k = EV.next = -1; EV.on = 0; EV.x1 = 0; EV.a.fill(0); EV.bag = []; EV.at = B.x + 170 + rnd() * 60; R.d0 = B.x; R.tut = -1; L.ph = 0; L.full = 0; B.inv = 0; B.wh = 0; isleOut = false; L.down = false;
  seaEnd = B.x + (free ? 500 : SEAS[sea].len); nextX = B.x + 20;
}
function start(sea, free) {
  Snd.init(); reset(sea, free); mode = 'play'; paused = false; last = 0; save.runs++;
  if (!save.tut && sea === 0 && !free) { R.tut = 0; seaEnd += 230; nextX = B.x + 16; say(INTRO, 3.2); tutAt.length = 0; }
  else title(free ? 'Le large' : SEAS[sea].n);
  store(); show('play');
}
const COINS = () => R.stars + floor(R.score / 200);
function finish(won) {
  const rec = R.score > save.best; save.best = max(save.best, Math.round(R.score)); save.bestD = max(save.bestD, floor(R.dist));
  let gain = COINS(); const rows = [];
  for (let i = 0; i < 3; i++) {
    const [m, goal, rew] = mission(i), v = st[m[1]]; let done = false;
    if (m[3]) { if (v >= goal) done = true; else save.mp[i] = max(save.mp[i], v); } else { save.mp[i] += v; done = save.mp[i] >= goal; }
    rows.push([m[0], done, rew, min(1, save.mp[i] / goal)]);
    if (done) { gain += rew; save.mi[i] = save.mn++; save.mp[i] = 0; save.md++; }
  }
  save.coins += gain; store(); refresh(); nudge();
  $('oT').textContent = won ? 'Le jour est là' : "L'aube s'est levée";
  $('oS').textContent = fmt(R.score); $('oB').textContent = rec ? 'Nouveau record' : 'Record ' + fmt(save.best);
  $('oD').textContent = fmt(R.dist) + ' m'; $('oC').textContent = '+' + gain;
  $('oM').innerHTML = rows.map(r => `<li class="${r[1] ? 'ok' : ''}"><span>${r[0]}</span><i style="--v:${r[1] ? 1 : r[3]}"></i><b>${r[1] ? '+' + r[2] : ''}</b></li>`).join('');
  $('again').textContent = won ? 'Prendre le large' : 'Repartir'; $('again')._free = won || R.free; $('again')._sea = won ? 0 : R.sea;
  $('oN').textContent = won ? 'Fin de l’histoire. Le large est ouvert, sans limite.' : R.free ? 'Le large' : `${fmt(max(1, seaEnd - B.x))} m avant ${SEAS[R.sea].i}`;
  overT = won ? 1.6 : 1.1;
}
let overT = 0;
function mission(i) { const k = save.mi[i], m = MIS[k % MIS.length], c = floor(k / MIS.length), f = m[3] ? 1 + c * .3 : 1 + c; return [m, m[2] * f, m[4] * (1 + c)]; }

/* ===================================================================== dessin */
let dawnS = 0;
const ECL = [.42, .12, .20], ECG = [1, .34, .22], EC1 = [.30, .06, .12], EC2 = [.62, .20, .20];
const ysF = new Float32Array(NC), ysB = new Float32Array(NC), liF = new Float32Array(NC), liB = new Float32Array(NC);
const scarf = []; for (let i = 0; i < 14; i++) scarf.push({ x: 0, y: 0, ox: 0, oy: 0 });
const clouds = []; for (let i = 0; i < 7; i++) clouds.push({ x: i * 7.3 + rnd() * 4, y: rnd(), s: .6 + rnd() * .8, z: .04 + rnd() * .08, S: i % 2 ? A.cloud0 : A.cloud1 });
const jel = []; for (let i = 0; i < 6; i++) jel.push({ x: i * 5 + rnd() * 3, y: 3 + rnd() * 7, s: .3 + rnd() * .55, p: rnd() * 6 });
const tc = (k, a) => G.rgba(env.tint[0] * k * a, env.tint[1] * k * a, env.tint[2] * k * a, a);
const mix = (o, a, b, t) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); };
function draw(al, dt) {
  const f = 1 - exp(-dt * 1.1), P = PAL[R.sea];
  for (const k of COLK) mix(base[k], base[k], P[k], f);
  for (const k of NUMK) base[k] += (P[k] - base[k]) * f;
  const want = mode === 'title' ? 0 : R.over ? 1 : R.end ? smooth(0, 15, R.end) : smooth(.52, 0, R.night) * .72;
  dawnS += (want - dawnS) * (1 - exp(-dt * (R.over ? 1.3 : 2.5)));
  for (const k of COLK) mix(env[k], base[k], DAWN[k], dawnS * (k[0] === 'c' ? 1 : .88));
  for (const k of NUMK) env[k] = base[k];
  env.bio *= 1 - dawnS;
  const ecl = EV.a[1]; if (ecl > .01) { mix(env.gl, env.gl, ECG, ecl * .9); mix(env.c1, env.c1, EC1, ecl * .65); mix(env.c2, env.c2, EC2, ecl * .6); mix(env.w0, env.w0, ECL, ecl * .5); mix(env.wb, env.wb, ECL, ecl * .7); }
  env.dawn = dawnS; env.ma = 1 - .9 * smooth(.72, 1, dawnS);
  const cx = lerp(cam.px, cam.x, al), sh = calm ? 0 : cam.sh * cam.sh * .35, cy = lerp(cam.py, cam.y, al) + (sh ? sin(T * 71) * sh : 0), ox = sh ? sin(T * 93) * sh : 0;
  env.t = T % 1000; env.cx = cx; env.cy = cy;
  const seaY = V.sea - cy, lowY = V.hz + 7.2, hiY = V.h - 7.2;
  L.x = L.sx * V.w; L.y = lerp(max(hiY, lowY + 3), lowY, L.sp) - cy * .2; env.mx = L.x; env.my = L.y;
  G.sky(env);
  const g = env.gl, bx = lerp(B.px, B.x, al) - cx + ox, by = lerp(B.py, B.y, al) + seaY, ba = lerp(B.pa, B.a, al), gold = L.full > 0 ? smooth(0, .6, L.full) : 0;
  /* lune et son halo */
  const lw = whoLv(0), bw = whoLv(1), mr = 2.05 * (1 + .012 * lw) * (1 + .05 * sin(T * 6) * gold + .16 * gold), ma = env.ma;
  G.spr(A.glow, L.x, L.y, 6.5 + gold * 3, 6.5 + gold * 3, 0, G.rgba(.34 * ma * g[0], .32 * ma * g[1], (.36 - .2 * gold) * ma * g[2], 0), 0);
  G.flush(env.c2);
  G.moon(env, mr, lerp(2.45, 0, gold ? 1 : max(L.ph * .93, ecl)), ecl > .3 ? -ecl : gold);
  if (EV.a[2] > .02) { const kx = env.mx, km = env.ma; env.mx = V.w - L.x; env.ma = km * EV.a[2]; G.moon(env, mr * .72, .5, .35); env.mx = kx; env.ma = km; }
  for (let i = 0, n = Math.ceil(lw / 3); i < n; i++) { const a = T * .5 + i * 6.283 / n, z = sin(a), q = (.55 + .45 * z) * ma; G.spr(A.spark, L.x + cos(a) * mr * 1.42, L.y + z * mr * .42 + cos(a) * mr * .22, .62, .62, a, G.rgba(q, .86 * q, .55 * q, 0), 0); }
  /* lointains */
  const hz = V.hz - cy * .25;
  for (const c of clouds) {
    const W = V.w + 14; let x = (c.x - cx * c.z - T * .12 * c.z * 8) % W; if (x < 0) x += W;
    const a = min(1, base.cloud * (.45 + c.s * .4)) * .8; if (a < .1) continue;
    G.spr(c.S, x - 7, hz + 2.5 + c.y * (V.h - hz - 6), c.s, c.s, 0, tc(1, a), .30 + .25 * dawnS, tc(.8, a * .85));
  }
  for (let i = 0; i < 4; i++) { const W = 64, x = ((i * 16 + 6 - cx * .06) % W + W) % W - 14; if (x < V.w + 12) G.spr(i & 1 ? A.far1 : A.far0, x, hz - .15, .62, .5 + .1 * (i % 3), 0, tc(1, 1), .72, tc(1, .7)); }
  for (let i = 0; i < 3; i++) { const W = 84, x = ((i * 28 - cx * .16) % W + W) % W - 14; if (x < V.w + 14) G.spr(i & 1 ? A.far0 : A.far1, x, hz - .5, .8, .75, 0, tc(1, 1), .42, tc(.9, .6)); }
  for (const e of E) if (e.on && e.t === ISLE) {
    const x = (e.x - B.x) * .55 + bx + 2; if (x > V.w + 12 || x < -12) continue;
    G.spr(e.S, x, seaY + 1.2, 1.05, 1.05, 0, tc(1.05, 1), .06);
    if (SEAS[R.sea].isle === 0 || e.S === A.isle0) { const lx = x + 1.7, ly = seaY + 8.1, q = .55 + .45 * sin(T * 1.3); G.spr(A.glow, lx, ly, 3 + 2.4 * q, 3 + 2.4 * q, 0, G.rgba(.7 * q, .5 * q, .2 * q, 0), 0); }
  }
  G.flush(env.c2);
  /* surfaces */
  const xs = V.w / (NC - 1);
  for (let i = 0; i < NC; i++) {
    const x = i * xs, h = swell(cx + x) + pull(cam.x + x);
    ysF[i] = h + seaY; liF[i] = clamp(pull(cam.x + x) * .42, 0, 1.6) * ma;
    ysB[i] = seaY + .62 + .82 * pull(cam.x + x) + env.swell * .55 * sin((cx * .8 + x) * .42 + T * .8 + 2); liB[i] = liF[i] * .6;
  }
  G.water(env, ysB, liB, 0);
  /* obstacles derriere l'eau */
  for (const e of E) {
    if (!e.on) continue; const x = e.x - cx + ox; if (x < -8 || x > V.w + 8) continue;
    const y = e.y + seaY, hl = e.hit ? .6 : 1;
    if (e.t === ARCH) G.spr(e.S, x, y, 1, 1, 0, tc(1.25 * hl, 1), .02, tc(.42, 1));
    else if (e.t === REEF) G.spr(e.S, x, y, 1, 1, 0, tc(1.55 * hl, 1), 0, tc(.5, 1));
    else if (e.t === FLOE) G.spr(e.S, x, y, 1, 1, 0, tc(1, 1), 0);
    else if (e.t === JELLY) { const q = e.a, z = 1.35; G.spr(A.glow, x, y, 3.2 + q * 2, 3.2 + q * 2, 0, G.rgba(.5, .22 + q * .3, .5, 0), 0); G.spr(e.S, x, y, z * (1 + q * .35), z * (1 - q * .4 + .06 * sin(T * 3 + e.ph)), 0, G.rgba(1, .8, 1, .85), 0); }
    else if (e.t === WHALE) G.spr(e.S, x, y, 1, 1, sin(e.k * 1.6) * .03, tc(1.15, 1), 0);
    else if (e.t === FLOAT) { G.spr(e.S, x, y, 1, 1, e.a + sin(T * 2 + e.ph) * .06, tc(hl, 1), 0); if (e.S === A.buoy) { const q = max(0, sin(T * 5 + e.ph)); G.spr(A.glow, x, y + 1.15, 1.6, 1.6, 0, G.rgba(.8 * q, .15 * q, .1 * q, 0), 0); } }
  }
  /* meduses et poissons-lumieres */
  if (base.bio > .8) for (const j of jel) { const W = V.w + 6; let x = (j.x - cx * .8) % W; if (x < 0) x += W; const y = seaY - j.y + .4 * sin(T * 1.1 + j.p), q = 1 + .12 * sin(T * 2.2 + j.p), a = min(1, base.bio - .8); G.spr(A.glow, x - 3, y, j.s * 3, j.s * 3, 0, G.rgba(.14 * a, .22 * a, .32 * a, 0), 0); G.spr(A.jelly, x - 3, y, j.s / q, j.s * q, .1 * sin(T + j.p), G.rgba(.6 * a, .6 * a, .6 * a, .35 * a), 0); }
  /* echarpe + barque */
  const blink = B.inv > 0 && (T * 14 | 0) % 2, si = sin(ba), co = cos(ba), sq = 1 - B.sq, S = A['boat' + (M.show >= 0 ? M.show : save.boat)], wob = sin(T * 2.3) * .025;
  drawScarf(bx - .62 * co - 1.10 * si, by - .62 * si + 1.10 * co, dt, B.vx);
  G.spr(S, bx, by, 1 + B.sq * .6, sq, ba + wob, blink ? G.rgba(.6, .5, .5, .5) : tc(1.12, 1), 0);
  G.flush(env.c2);
  G.water(env, ysF, liF, 1);
  /* fanions et lampions : la barque montre son niveau */
  for (let i = 0; i < bw; i++) {
    const side = i % 2, k = ((i >> 1) + 1) / 9, px_ = side ? lerp(.18, 1.6, k) : lerp(.18, -1.5, k), py_ = lerp(3.1, .72, k) - .28 * sin(k * PI) + .03 * sin(T * 5 + i);
    const qx = bx + px_ * co - py_ * si, qy = by + (px_ * si + py_ * co) * sq, c = i % 3, tw = .8 + .2 * sin(T * 3 + i * 2);
    G.spr(A.dot, qx, qy, .085, .085, 0, G.rgba(1, c === 1 ? .55 : .82, c === 2 ? .75 : .38, 1), 0); G.spr(A.glow, qx, qy, .5 * tw, .5 * tw, 0, G.rgba(.5, c === 1 ? .22 : .36, c === 2 ? .34 : .12, 0), 0);
  }
  /* lumieres au-dessus de l'eau */
  const lx = bx + 1.76 * co - .95 * si, ly = by + 1.76 * si + .95 * co, fl = .9 + .1 * sin(T * 17) * sin(T * 7.3), nl = 1 - .7 * dawnS;
  G.spr(A.glow, lx, ly, 2.6 * fl, 2.6 * fl, 0, G.rgba(.62 * nl, .36 * nl, .13 * nl, 0), 0);
  G.spr(A.glow, lx - .3, by - .7, 2.4, .8, ba, G.rgba(.30 * nl, .17 * nl, .06 * nl, 0), 0);
  if (gold > 0) { G.spr(A.glow, bx, by + 1.1, 5, 5, 0, G.rgba(.5 * gold, .36 * gold, .14 * gold, 0), 0); if (rnd() < dt * 40) part(B.x - 1 + rnd() * 2, B.y + rnd() * 2, 0, .6, .7, .3 + rnd() * .3, 1, .8, .4, 1, 2, 0); }
  if (B.onW && B.vx > 9.5 && rnd() < dt * (B.vx - 8) * 9) part(B.x + 1.2, B.y + .1, B.vx * .5 + rnd() * 2, 1.5 + rnd() * 3, .45, .05 + rnd() * .1, g[0], g[1], g[2], 0, 0, 14);
  /* gouttes aspirees par la lune : la maree montre d'ou vient la force */
  if (L.sp > .25 && ma > .3 && rnd() < dt * 26 * L.sp) { const q = (rnd() - .5) * 3.4, x = L.x + q; part(cx + x, pull(cx + x) + swell(cx + x), B.vx - q * .7, 2 + rnd() * 4 * L.sp, .9, .05 + rnd() * .07, g[0] * .8, g[1] * .8, g[2] * .8, 1, 1 - (rnd() < .5), -4); }
  for (const e of E) {
    if (!e.on) continue; const x = e.x - cx + ox; if (x < -8 || x > V.w + 8) continue; const y = e.y + seaY;
    if (e.t === STAR) { const b = .1 * sin(T * 3 + e.x); G.spr(A.glow, x, y + b, 1.15, 1.15, 0, G.rgba(.42, .28, .10, 0), 0); G.spr(A.star, x, y + b, .54 * (.35 + .65 * abs(cos(T * 1.8 + e.x * .3))), .54, .12 * sin(T * 2 + e.x), G.rgba(1, 1, 1, 1), 0); }
    else if (e.t === FOG) { const a = .80 * (.35 + .65 * smooth(1, 8, abs(e.x - B.x))); G.spr(e.S, x + sin(T * .4 + e.ph) * .6, y - 1.6, e.k * 1.15, e.k * 1.1, 0, tc(1.25 * a > 1 ? 1 : 1.25, a), .35, tc(1, a * .7)); }
    else if (e.t === LANT) { G.spr(A.glow, x, y, 3.2, 3.2, 0, G.rgba(.62, .30, .10, 0), 0); G.spr(A.lantern, x, y, .85, .85, .08 * sin(T * 1.7 + e.ph), G.rgba(1, 1, 1, 1), 0); }
    else if (e.t === STORM && !e.k) {
      const q = e.a, tw = 1.25 + q * 1.4 + .15 * sin(T * 9 + e.ph); G.spr(A.storm, x, y, .82, .95, 0, G.rgba(.85 * tw, .85 * tw, tw, 1), 0, G.rgba(tw, .9 * tw, tw, 1));
      for (let i = 0; i < 3; i++) { const w = (T * 2.3 + i * .33 + e.ph) % 1; G.spr(A.spark, x - 2 + i * 2 + sin(e.ph + i * 9 + floor(T * 2.3 + i * .33) * 5), y + .05, .5 + w * .7, .8, 0, G.rgba(.75 * (1 - w), .7 * (1 - w), 1 - w, 0), 0); }
      if (q > .3) { let px = x + sin(e.ph * 9) * 1.5, py = y + .3; for (let i = 0; i < 6; i++) { const nx = px + sin(e.ph * 7 + i * 17 + floor(T * 30)) * .5, ny = py - .16; G.quad(px - .05, py, px + .05, py, nx - .05, ny, nx + .05, ny, G.rgba(.9 * q, .85 * q, q, 0)); px = nx; py = ny; } }
    }
  }
  for (let i = 0, o = 0; i < NP; i++, o += 13) {
    if (pt[o + 4] <= 0) continue;
    pt[o + 4] -= dt; const k = max(0, pt[o + 4] / pt[o + 5]); pt[o + 3] -= pt[o + 12] * dt; pt[o] += pt[o + 2] * dt; pt[o + 1] += pt[o + 3] * dt;
    const s = pt[o + 11] | 0, z = pt[o + 6] * (s === 3 ? 1.6 - k : s === 0 ? 1 : .4 + .6 * k), a = s === 0 ? min(1, k * 2.5) : k;
    G.spr(PS[s], pt[o] - cx + ox, pt[o + 1] + seaY, z, z, 0, G.rgba(pt[o + 7] * a, pt[o + 8] * a, pt[o + 9] * a, pt[o + 10] ? 0 : a), 0);
  }
  G.flush(env.c2);
}
function drawScarf(x, y, dt, v) {               // echarpe : petite chaine de Verlet
  const s = scarf, n = s.length, q = min(dt, .03) * 60; s[0].x = x; s[0].y = y;
  if (abs(s[8].x - x) > 4 || abs(s[8].y - y) > 4) for (const p of s) { p.x = p.ox = x; p.y = p.oy = y; }
  for (let i = 1; i < n; i++) {
    const p = s[i], vx = (p.x - p.ox) * .9, vy = (p.y - p.oy) * .9; p.ox = p.x; p.oy = p.y;
    p.x += (vx - (.012 + v * .0022)) * q; p.y += (vy - .006 + .016 * sin(T * 9 - i * .9)) * q;
  }
  for (let k = 0; k < 3; k++) for (let i = 1; i < n; i++) { const a = s[i - 1], b = s[i], ex = b.x - a.x, ey = b.y - a.y, d = sqrt(ex * ex + ey * ey) || 1, m = (d - .17) / d; if (i === 1) { b.x -= ex * m; b.y -= ey * m; } else { a.x += ex * m * .5; a.y += ey * m * .5; b.x -= ex * m * .5; b.y -= ey * m * .5; } }
  const ew = whoLv(2), gd = ew >= 15 ? 1 : 0;
  for (let i = 1, m = 5 + floor(ew * .55); i < min(n, m); i++) {
    const a = s[i - 1], b = s[i], w = .085, w2 = .085 + .004 * i, c = .62 + .16 * sin(T * 9 - i * .9);
    G.quad(a.x, a.y - w, a.x, a.y + w, b.x, b.y - w2, b.x, b.y + w2, G.rgba(.95 * c + gd * .2, (gd || (ew > 4 && i % 3 === 0) ? .72 : .16) * c, (gd ? .25 : .15) * c, 1));
  }
}

/* ===================================================================== boucle */
let last = 0, slow = 0, fast = 0, nf = 0, sumT = 0, hudT = 0;
const perf = { n: 0, cpu: 0, worst: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  if (paused || G.lost) { last = 0; return; }
  if (!last) { last = now; return; }
  let dt = (now - last) / 1000; last = now;
  adapt(dt); if (dt > .05) dt = .05;
  const t0 = M.prof ? performance.now() : 0;
  if (ts < 1) ts = min(1, ts + dt * .7);
  acc += dt * ts; while (acc >= DT) { step(); acc -= DT; }
  draw(acc / DT, dt);
  sayTick(dt); hudT += dt;
  if (mode === 'play') {
    if (hudT > .1) { hudT = 0; hud(); }
    if (overT > 0) { overT -= dt; if (overT <= 0) { mode = 'over'; show('over'); } }
  }
  Snd.tick(B.vx, clamp(R.chain / 40 + (L.full > 0 ? .5 : 0), 0, 1), R.sea);
  if (t0) { const c = performance.now() - t0; perf.n++; perf.cpu += c; perf.worst = max(perf.worst, c); }
}
/* resolution adaptative : si l'appareil ne tient pas ~55 i/s, on allege le rendu une fois pour toutes */
function adapt(dt) {
  if (dt > .2) return; nf++; sumT += dt;
  if (nf < 75) return; const m = sumT / nf; nf = sumT = 0;
  if (m > .0195) { if (++slow >= 2 && V.q > .56) { V.q *= .84; slow = 0; G.size(); } } else slow = 0;
}
const elS = $('sc'), elM = $('mul'), elE = $('et'), elP = $('pr');
function hud() {
  setTxt(elS, fmt(R.score)); setTxt(elE, String(R.stars)); setTxt(elM, R.mult > 1 ? '×' + R.mult : '');
  const len = R.free ? 500 : SEAS[R.sea].len, k = R.end ? 1 : clamp(1 - (seaEnd - B.x) / len, 0, 1); elP.style.transform = `scaleX(${k.toFixed(3)})`;
}

/* ===================================================================== doigt */
const pad = $('pad'); var pid = null; let lx = 0, ly = 0;
pad.addEventListener('pointerdown', e => { if (pid !== null) return; pid = e.pointerId; lx = e.clientX; ly = e.clientY; L.down = true; try { pad.setPointerCapture(pid); } catch (_) { } Snd.init(); e.preventDefault(); });
const mv = e => { if (e.pointerId !== pid) return; const W = innerWidth, H = innerHeight; L.fx = clamp(L.fx + (e.clientX - lx) / min(W, H * .62) * 1.35, .09, .94); L.p = clamp(L.p + (e.clientY - ly) / (H * .20), 0, 1); lx = e.clientX; ly = e.clientY; };
pad.addEventListener('pointermove', mv);
const upp = e => { if (e.pointerId === pid) { pid = null; L.down = false; } };
pad.addEventListener('pointerup', upp); pad.addEventListener('pointercancel', upp);
pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
addEventListener('contextmenu', e => e.preventDefault());

/* ===================================================================== menus */
const click = (id, f) => $(id).addEventListener('click', () => { Snd.init(); Snd.play('box', 7, .25, 1); f(); });
function home() { mode = 'title'; reset(min(save.sea, 5), 0); L.fx = .2; M.show = -1; refresh(); show('title'); }
function refresh() {
  const cu = canUp(); for (const id of ['bB', 'oBb']) $(id).dataset.n = cu || '';
  document.querySelectorAll('.coins').forEach(e => e.textContent = fmt(save.coins));
  $('hb').textContent = save.best ? 'Record ' + fmt(save.best) : 'Une histoire de marées';
  $('go').textContent = save.runs ? 'Reprendre la mer' : 'Prendre la mer';
  $('gs').textContent = save.end ? 'Le large, sans limite' : SEAS[save.sea].n;
  $('snd').textContent = save.snd ? 'Son activé' : 'Son coupé'; $('vb').textContent = save.vib ? 'Vibrations activées' : 'Vibrations coupées';
}
const STARSVG = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5-5.8-3.2-5.8 3.2 1.3-6.5L2.6 9.4l6.600-.8z"/></svg>';
let who = 0;
const upRow = i => { const n = U[i], c = UPCOST[n]; return `<li><b>${UPS[i][0]}</b><span>${UPS[i][1](min(5, n + 1))}</span><i>${[0, 1, 2, 3, 4].map(k => `<u class="${k < n ? 'on' : ''}"></u>`).join('')}</i>` + (n > 4 ? '<em>Au max</em>' : `<button data-up="${i}" aria-label="Améliorer ${UPS[i][0]}" ${save.coins < c ? 'disabled' : ''}>${STARSVG}${c}</button>`) + '</li>'; };
function buy(i) {
  const c = UPCOST[U[i]]; if (U[i] > 4 || save.coins < c) return false;
  save.coins -= c; U[i]++; store(); Snd.play('full', U[i] * 2 - 4, .6, 1); vib([15, 30, 40]); refresh(); return true;
}
const canUp = () => { let n = 0; for (let i = 0; i < 9; i++) if (U[i] < 5 && UPCOST[U[i]] <= save.coins) n++; return n; };
/* portraits : on touche ce qu'on veut faire grandir */
function portrait(c, w) {
  const g = c.getContext('2d'), n = whoLv(w), S = A['boat' + save.boat], P = 2048, cx = 100;
  const gl = g.createRadialGradient(cx, 100, 10, cx, 100, 100); gl.addColorStop(0, `rgba(255,215,140,${.18 + n * .025})`); gl.addColorStop(1, 'rgba(255,215,140,0)'); g.fillStyle = gl; g.fillRect(0, 0, 200, 200);
  if (w === 0) {
    const r = 52 + n * 1.7; g.save(); g.beginPath(); g.arc(cx, 100, r, 0, 7); g.clip(); g.fillStyle = '#e9edff'; g.fillRect(0, 0, 200, 200); g.globalCompositeOperation = 'multiply'; g.drawImage(moonT, cx - r, 100 - r, r * 2, r * 2); g.restore();
    g.fillStyle = '#ffd98a'; for (let i = 0, m = Math.ceil(n / 3); i < m; i++) { const a = -.6 + i * 6.283 / m; g.beginPath(); g.arc(cx + cos(a) * (r + 14), 100 + sin(a) * (r + 14), 5, 0, 7); g.fill(); }
    return;
  }
  // cadre en metres : barque entiere, ou gros plan sur l'enfant
  const F = w === 1 ? [-1.75, -.45, 3.75] : [-1.22, .22, 1.42], z = 192 / F[2], ux = (S.u1 - S.u0) * P / (S.x1 - S.x0), uy = (S.v1 - S.v0) * P / (S.y1 - S.y0);
  g.save(); g.beginPath(); g.arc(100, 100, w === 1 ? 150 : 88, 0, 7); g.clip();
  if (w === 2) { g.fillStyle = '#35448f'; g.fillRect(0, 0, 200, 200); }
  g.drawImage(thumb, S.u0 * P, S.v0 * P, (S.x1 - S.x0) * ux, (S.y1 - S.y0) * uy, 4 + (S.x0 - F[0]) * z, 196 - (S.y1 - F[1]) * z, (S.x1 - S.x0) * z, (S.y1 - S.y0) * z);
  g.restore();
  if (w === 1) for (let i = 0; i < n; i++) { const k = ((i >> 1) + 1) / 9, x = i % 2 ? lerp(.18, 1.6, k) : lerp(.18, -1.5, k), y = lerp(3.1, .72, k) - .28 * sin(k * PI); g.fillStyle = ['#ffd561', '#ff8c61', '#ffd1bf'][i % 3]; g.beginPath(); g.arc(4 + (x - F[0]) * z, 196 - (y - F[1]) * z, 5, 0, 7); g.fill(); }
}
/* fin de partie : l'amelioration la plus proche, en un seul geste */
function nudge() {
  let b = -1; for (let i = 0; i < 9; i++) if (U[i] < 5 && (b < 0 || U[i] < U[b] || (U[i] === U[b] && whoLv(i / 3 | 0) < whoLv(b / 3 | 0)))) b = i;
  const e = $('oU'); e.hidden = b < 0; if (b < 0) return; const c = UPCOST[U[b]], ok = save.coins >= c;
  e.dataset.i = b; e.className = ok ? 'ok' : '';
  e.innerHTML = `<span><b>${WHO[b / 3 | 0]} : ${UPS[b][0]}</b>${ok ? UPS[b][1](U[b] + 1) : `Encore ${fmt(c - save.coins)} étoiles`}</span><em>${STARSVG}${c}</em>`; e.style.setProperty('--v', min(1, save.coins / c));
}
function sheet(k) {
  let h = '';
  if (k === 'seas') h = '<h2>Escales</h2><ul class="list">' + SEAS.map((s, i) => `<li><button data-sea="${i}" ${i > save.sea ? 'disabled' : ''}><b>${i > save.sea ? 'Mer inconnue' : s.n}</b><span>${i > save.sea ? 'Atteins l’escale précédente' : fmt(s.len) + ' m, escale : ' + s.i}</span></button></li>`).join('') + `<li><button data-free="1" ${save.end ? '' : 'disabled'}><b>Le large</b><span>${save.end ? 'Sans fin. Jusqu’où iras-tu ?' : 'Termine l’histoire pour l’ouvrir'}</span></button></li></ul>`;
  if (k === 'mis') h = `<h2>Défis</h2><p>${save.md} accompli${save.md > 1 ? 's' : ''}. Trois à la fois, un nouveau dès qu’un est réussi.</p><ul class="mis">` + [0, 1, 2].map(i => { const [m, g, r] = mission(i); const t = g === m[2] ? m[0] : m[0].replace(/[\d\u202f\u00a0 ,]*\d/, ' ' + (g % 1 ? g.toFixed(1).replace('.', ',') : fmt(g))).trim(); return `<li><span>${t}</span><i style="--v:${min(1, save.mp[i] / g)}"></i><b>+${r}</b></li>`; }).join('') + '</ul>';
  if (k === 'boats') h = '<h2>Barques</h2><p class="purse">' + STARSVG + '<span class="coins">' + fmt(save.coins) + '</span></p><ul class="list boats">' + BOATS.map((b, i) => { const o = save.own.includes(i), s = save.boat === i; return `<li><button data-boat="${i}" class="${s ? 'sel' : ''}" ${!o && save.coins < b.p ? 'disabled' : ''}><canvas width="150" height="150" data-b="${i}"></canvas><b>${b.n}</b><span>${b.d}</span><em>${s ? 'À l’eau' : o ? 'Choisir' : STARSVG + fmt(b.p)}</em></button></li>`; }).join('') + '</ul>';
  if (k === 'up') h = `<h2>Améliorer</h2><p class="purse">${STARSVG}<span class="coins">${fmt(save.coins)}</span></p><div class="who">` + WHO.map((w, i) => `<button data-who="${i}" class="${i === who ? 'sel' : ''}"><canvas width="200" height="200" data-w="${i}"></canvas><b>${w}</b><span>Niveau ${whoLv(i) + 1}</span></button>`).join('') + '</div><ul class="ups">' + [0, 1, 2].map(j => upRow(who * 3 + j)).join('') + '</ul>' + (who === 1 ? '<button class="alt" data-fleet="1">Changer de barque</button>' : '');
  if (k === 'opt') h = '<h2>Réglages</h2><p>Le son et les vibrations se règlent ici. La partie est gardée sur ce téléphone.</p>';
  $('sheetIn').innerHTML = h; document.querySelectorAll('canvas[data-w]').forEach(c => portrait(c, +c.dataset.w)); $('opts').hidden = k !== 'opt'; $('sheetIn').scrollTop = 0; ui.dataset.sheet = k;
  document.querySelectorAll('canvas[data-b]').forEach(c => { const S = A['boat' + c.dataset.b], w = (S.u1 - S.u0) * 2048, hh = (S.v1 - S.v0) * 2048, z = 146 / max(w, hh); c.getContext('2d').drawImage(thumb, S.u0 * 2048, S.v0 * 2048, w, hh, (150 - w * z) / 2, (150 - hh * z) / 2, w * z, hh * z); });
}
$('sheetIn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; Snd.init(); Snd.play('box', 12, .3, 1);
  if (b.dataset.sea) { ui.dataset.sheet = ''; start(+b.dataset.sea, 0); }
  if (b.dataset.free) { ui.dataset.sheet = ''; start(0, 1); }
  const keep = f => { const y = $('sheetIn').scrollTop; f(); $('sheetIn').scrollTop = y; };
  if (b.dataset.who) { who = +b.dataset.who; keep(() => sheet('up')); }
  if (b.dataset.up) { if (buy(+b.dataset.up)) { keep(() => sheet('up')); document.querySelector(`[data-who="${who}"]`).classList.add('pulse'); nudge(); } }
  if (b.dataset.fleet) sheet('boats');
  if (b.dataset.boat) { const i = +b.dataset.boat; if (!save.own.includes(i)) { save.coins -= BOATS[i].p; save.own.push(i); Snd.play('full', 0, .7, 1); } save.boat = i; store(); refresh(); const y = $('sheetIn').scrollTop; sheet('boats'); $('sheetIn').scrollTop = y; }
});
click('go', () => save.end ? start(0, 1) : start(save.sea, 0));
click('again', () => start($('again')._sea, $('again')._free)); click('home', home);
click('bS', () => sheet('seas')); click('bB', () => sheet('up')); click('bM', () => sheet('mis')); click('bO', () => sheet('opt')); click('oBb', () => sheet('up'));
click('oU', () => { if (buy(+$('oU').dataset.i)) nudge(); });
click('close', () => { if (ui.dataset.sheet === 'boats') { who = 1; sheet('up'); return; } ui.dataset.sheet = ''; refresh(); });
click('snd', () => { save.snd = +!save.snd; Snd.set(!!save.snd); store(); refresh(); }); click('vb', () => { save.vib = +!save.vib; store(); refresh(); vib(30); });
function pause(p) { if (mode !== 'play' || R.over || vowOn) return; paused = p; last = 0; show(p ? 'pause' : 'play'); Snd.pause(p); }
click('pa', () => pause(true)); click('re', () => { pause(false); }); click('qu', () => { paused = false; Snd.pause(false); home(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(true); Snd.pause(true); } else { last = 0; if (!paused) Snd.pause(false); } });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(G.size, 60); });
addEventListener('keydown', e => { if (e.key === 'Escape') window.goBack(); });
/* bouton retour Android : true = gere par le jeu */
window.goBack = () => { if (vowOn) return true; if (ui.dataset.sheet) { ui.dataset.sheet = ''; return true; } if (mode === 'play' && !paused) { pause(true); return true; } if (paused) { paused = false; Snd.pause(false); home(); return true; } if (mode === 'over') { home(); return true; } return false; };

/* ===================================================================== demarrage */
const M = window.M = { ev: -1, EV, openVow, bot: false, slow: 0, prof: false, show: -1, B, L, R, E, V, st, save, env, perf, step, start, home, get mode() { return mode; } };
let thumb, moonT;
(async () => {
  Snd.set(!!save.snd);
  await G.load(); thumb = new Image(); thumb.src = ATLAS_SRC; moonT = new Image(); moonT.src = MOON_SRC;
  home(); for (let i = 0; i < 240; i++) step(); draw(0, .016);      // compile et chauffe tout avant d'afficher
  if (document.fonts) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  requestAnimationFrame(frame); document.body.classList.add('ready');
})().catch(e => { $('load').textContent = 'Le jeu n’a pas pu démarrer : ' + e.message; });
}
