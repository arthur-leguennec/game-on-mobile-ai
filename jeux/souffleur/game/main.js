'use strict';
/* Le Souffleur - boucle, mise en scène, interface, sauvegarde. */
{
const S = Sim({ SPECIES, COLORS, CLIENTS, ART, NIGHTS }), { g, n, inp, order } = S, V = G.V, A = ATLAS, { sin, cos, min, max, abs, PI, random: rnd, exp, sqrt } = Math;
const $ = i => document.getElementById(i), clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, fmt = x => Math.round(x).toLocaleString('fr-FR'), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const KEY = 'souffleur1', blank = () => ({ night: 0, coins: 0, up: [0, 0, 0, 0], own: [0], col: {}, end: 0, snd: 1, vib: 1, tut: 0, comp: -1, nights: 0, best: 0, pal: [], total: 0, broke: 0 });
let save = blank(); try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } }, vib = p => { if (save.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };
const ui = document.body; let mode = 'home', paused = false, T = 0, slowmo = 1, shake = 0, tutStep = 0;
const show = m => { mode = m; ui.dataset.m = m; };
/* ------------------------------------------------------------ ambiance */
const E = { t: 0, m: [.8, .8, .8], f: .9, fg: 1, fb: 1, ray: 1, gx: 5, gy: 13, gi: 0, gc: [1, .45, .12] }, aim = { m: .85, f: .95, dawn: 0 };
let flick = 0, fired = 0, dark = 0, dawn = 0, sea = 0;
function ambience(dt) {
  const play = mode === 'play' && n.on, w = play ? order.w : ''; flick += (rnd() - .5 - flick * .12) * min(1, dt * 60) * .5; const noir = play && (w === 'noir' || n.inc === 'panne') && n.st !== 'born' ? 1 : 0;
  dark += (noir - dark) * min(1, dt * 3); sea += ((play && w === 'eau' ? 1 : 0) - sea) * min(1, dt * 2.5); fired += ((play && (g.fire || n.inc === 'flamme') ? 1 : 0) - fired) * min(1, dt * 5);
  let f = (.92 + flick * .07 + fired * .35) * (1 - .86 * dark) * (1 - .55 * sea), m = .92 * (1 - .88 * dark); if (n.end && (mode === 'play' || mode === 'fin')) f *= max(.0, 1 - n.endk * 1.02) * (n.st === 'open' || mode === 'fin' ? 0 : 1);
  dawn += ((mode === 'fin' || n.st === 'open' && n.end && play ? 1 : 0) - dawn) * min(1, dt * .22);
  E.t = T; E.f = f; E.fg = 1; E.fb = 1; E.ray = .8 + .2 * sin(T * .3) + dawn * 1.5; E.m[0] = lerp(m * (1 - .55 * sea), 1.12, dawn); E.m[1] = lerp(m * (1 + .10 * sea), 1.02, dawn); E.m[2] = lerp(m * (1 + .35 * sea), .98, dawn); E.dawn = dawn;
}
/* ------------------------------------------------------------ particules : tableau fixe */
const NP = 240, pt = Array.from({ length: NP }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, l: 0, m: 1, s: 1, k: 0, c: [1, 1, 1], gr: 0, S: A.point })); let ip = 0;
/* k : 0 additif, 1 opaque teinté */
function P(S0, x, y, vx, vy, life, s, c, k, gr, vr) { const p = pt[ip = (ip + 1) % NP]; p.on = true; p.S = S0; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.l = 0; p.m = life; p.s = s; p.c[0] = c[0]; p.c[1] = c[1]; p.c[2] = c[2]; p.k = k; p.gr = gr || 0; p.vr = vr || 0; p.r = vr ? rnd() * 6.3 : 0; }
const HOT = [1, .55, .16], WHITE = [.9, .95, 1], ICE = [.55, .8, 1], FLK = [1, .42, .10]; let emb = 0, snowT = 0;
function ambient(dt) {
  const cx = V.w / 2; emb += dt * (6 + fired * 40) * (E.f > .1 ? 1 : 0); while (emb > 1) { emb--; P(A.lueur, cx + (rnd() - .5) * 5, 2.7 + rnd() * .5, (rnd() - .5) * .8, 1.6 + rnd() * 2.6 + fired * 3, 1.6 + rnd() * 2, .05 + rnd() * .07, HOT, 0, .1); }
  snowT += dt * (mode === 'play' && order.w === 'vent' ? 42 : 9); while (snowT > 1) { snowT--; const v = mode === 'play' && order.w === 'vent', d = sin(n.t * .9) > 0 ? 1 : -1; v ? P(A.lueur, d > 0 ? -.5 : V.w + .5, 6 + rnd() * 12, d * (9 + rnd() * 9), -1 + rnd() * 2, 1.2, .05 + rnd() * .05, WHITE, 0) : P(A.lueur, cx + (rnd() - .5) * 3.8, 15.6, -.15 + rnd() * .3, -.7 - rnd() * .5, 7.5, .035 + rnd() * .035, WHITE, 2); }
  if (sea > .3 && rnd() < dt * 14) P(A.anneau, rnd() * V.w, 3, (rnd() - .5) * .4, 1.6 + rnd() * 2, 6, .08 + rnd() * .2, ICE, 0);
}
function parts(dt) { for (let i = 0; i < NP; i++) { const p = pt[i]; if (!p.on) continue; p.l += dt; if (p.l >= p.m || p.y < -1 || p.k === 2 && p.y < 9.4) { p.on = false; continue; } p.vy += p.gr * -9 * dt; if (p.k === 0 && p.gr > 0) p.vy += p.gr * 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.k === 1 && p.y < 2.9 && p.vy < 0 && abs(p.x - V.w / 2) > 3.2) { p.vy *= -.35; p.vx *= .6; } } }
function drawParts() { for (let i = 0; i < NP; i++) { const p = pt[i]; if (!p.on) continue; const k = p.l / p.m, a = min(1, k * 8) * (1 - k * k), c = p.c; G.spr(p.S, p.x, p.y, p.s, p.s, p.r, p.k === 1 ? G.rgba(c[0], c[1], c[2], .9 * (1 - k ** 6)) : G.rgba(c[0] * a, c[1] * a, c[2] * a, 0)); } }
/* ------------------------------------------------------------ ménagerie : les verres gardés vivent dans l'atelier */
const D = { x: 0, y: 0, L: 2, sx: 1, sy: 1, rot: 0, bend: 0, c: [1, 1, 1], T: 0, solid: 0, thin: 0, dan: 0, soul: 0, bp: 0, blow: 0, crack: 0, al: 1, ang: 0, st: 0 }, zoo = [], batch = [];
function pose(x, y, L, s, col) { D.x = x; D.y = y; D.L = L; D.sx = D.sy = s; D.rot = 0; D.bend = 0; D.T = 0; D.solid = 0; D.thin = .3; D.dan = 0; D.soul = .5; D.bp = 0; D.blow = 0; D.crack = 0; D.al = 1; D.ang = 0; D.st = 0; const c = COLORS[col].c; D.c[0] = c[0]; D.c[1] = c[1]; D.c[2] = c[2]; }
const SPOT = [[-2.1, 0], [2.1, 0], [-1.26, 0], [1.26, 0], [-.42, 0], [.42, 0], [-3.2, 1], [3.2, 1], [-2.1, 1], [2.1, 1], [-4.2, 1], [4.2, 1], [-1.2, 1], [1.2, 1], [-4.1, 2], [4.3, 3]];
function stock() { zoo.length = 0; let i = 0; for (const k in save.col) { const c = save.col[k]; if (i >= 16) break; const z = { sp: +k, q: Float32Array.from(c.q), L: c.L, c: c.c, i, j: 0, s: 1 }; G.store(i, z); zoo.push(z); i++; } }
function drawZoo(skip) {
  const cx = V.w / 2; for (let i = 0; i < zoo.length; i++) {
    const z = zoo[i]; if (z.sp === skip) continue; const P0 = SPOT[i], hang = P0[1] === 1; let R = 0; for (let k = 0; k < G.SAMP; k++) R = max(R, z.q[k]); const s = min(1.25 / z.L, .52 / R); z.j *= .94;
    let x = cx + P0[0] * min(1, V.w / 10), y = P0[1] === 0 ? 9.45 + z.L * s : P0[1] === 2 ? 6.1 + z.L * s : P0[1] === 3 ? 12.1 : 18.3 - (i % 3) * .85; y += abs(sin(T * 9)) * .3 * z.j;
    if (hang) { const w = sin(T * .8 + i) * .05; G.quad(x - .012, 20.2, x + .012, 20.2, x - .012, y - .05, x + .012, y - .05, G.rgba(.25, .2, .16, .8)); }
    pose(x, y, z.L, s, z.c); D.rot = hang ? sin(T * .8 + i) * .07 : sin(T * 1.1 + i * 2) * .02; D.ang = i + T * .1; D.st = Cre.stripes(z.sp); D.soul = .95 + .35 * E.gi; const tx = mode === 'play' ? cx : E.gx, ty = mode === 'play' ? 12 : E.gy; const dx = tx - x, dy = ty - y, d = sqrt(dx * dx + dy * dy) + 1; Cre.draw(D, z.sp, E, i, z.q, 1, i, dx / d, dy / d);
  }
}
/* ------------------------------------------------------------ verre en cours */
const Q = new Float32Array(G.SAMP), born = { on: false, sp: 0, t: 0, L: 1, q: new Float32Array(G.SAMP), c: 0, isNew: false, tier: 1, tox: 0 };
function sample() { const L = g.L; for (let k = 0, i = 0; k < G.SAMP; k++) { const y = (k + .5) / G.SAMP * L; while (i < S.N - 2 && g.yy[i + 1] + g.H[i + 1] * .5 < y) i++; const a = g.yy[i] + g.H[i] * .5, b = g.yy[i + 1] + g.H[i + 1] * .5; Q[k] = lerp(g.R[i], g.R[i + 1], clamp((y - a) / (b - a), 0, 1)); } }
const tipY = () => S.Y0 - g.dip * max(0, S.Y0 - g.L * .62 - 3.1);
let gT = 0, ghA = 0, rose = 0, lastTip = S.Y0, pipeY = S.Y0;
function drawPlay(dt) {
  const cx = V.w / 2, live = g.alive && n.st === 'blow', gath = n.st === 'gather' && !n.over; let ty = live ? tipY() : gath ? S.Y0 - 13.4 * ss(1.5, .2, n.wait) * (n.wait > 0 ? 1 : 0) : n.st === 'open' ? 24 : S.Y0 + 3; pipeY += (ty - pipeY) * min(1, dt * (live ? 30 : 7)); const y = pipeY;
  // halo de chaleur
  if (live) { const b = ss(.4, 1, g.T); G.spr(A.lueur, cx, y - g.L * .5, 3.4 + g.L * .3, 3 + g.L * .5, 0, G.rgba(.42 * b, .15 * b, .03 * b, 0)); }
  const cat = n.inc === 'chat', ln = live ? g.lean : 0; const pc = A['canne' + save.up[1]], lum = min(1, .35 + E.m[2] * .3 + E.f * .4), cc = G.rgba(lum, lum, lum, 1), ho = live ? ss(.4, 1, g.T) : .3; if (order.w !== 'fin' || n.st !== 'open') { G.spr(pc, cx, y + 5.8, 1, 1, 0, cc); G.spr(pc, cx, y - .12, 1, 1, 0, cc); G.spr(A.lueur, cx, y, .9, .7, 0, G.rgba(.5 * ho, .16 * ho, .03 * ho, 0)); }
  if (live) {
    G.flush(); sample(); pose(cx, y, g.L, 1, g.col); D.T = g.T; D.solid = clamp(1.25 - g.area * .22, 0, 1); D.thin = n.end ? n.endk * 1.15 : g.thin / S.P.lim; D.dan = g.dan; D.soul = n.end ? n.endk * 1.6 : g.tier * .16; D.bp = g.bp; D.blow = g.blow; D.crack = n.end ? max(0, n.endk - .78) * 4.4 : g.dan > .3 ? g.dan : 0; D.bend = ln; D.ang = g.ang; const jit = g.dan * .05; D.x += (rnd() - .5) * jit;
    G.glass(D, E, -1, Q);
    if (g.dip > .03) { G.flush(); G.bg(E, true); const k = g.dip; for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, h = (1.6 + sin(T * 11 + i * 2) * .5 + sin(T * 17 + i) * .3) * (.6 + fired * .7); G.spr(A.langue, cx + u * 2.5, 2.7 + h * .55 - u * u * .1, .8, h, 0, G.rgba(.55 * k, .19 * k, .03 * k, 0)); } }
    if (!order.free && !n.end) ghost(cx, dt);
    // souffle : anneau à la hauteur du doigt
    if (inp.down && g.dip < .4) { const r = S.radius(g.bp) + .25, yy = y - g.bp, a = .35 + .65 * g.blow, w = g.lean * Math.pow(g.bp / g.L, 1.6), c = G.rgba(1 * a, .86 * a, .6 * a, 0); for (let s = -1; s < 2; s += 2) { const x = cx + w + s * r; G.quad(x, yy, x + s * .34, yy + .2, x, yy, x + s * .34, yy - .2, c); } }
    if (n.inc === 'bulle') { const s = .3 + n.it * .06; G.spr(A.anneau, cx, y - n.iy, s, s, 0, G.rgba(1, 1, 1, .2)); G.spr(A.anneau, cx, y - n.iy, s + .3 + .15 * sin(T * 8), s + .3 + .15 * sin(T * 8), 0, G.rgba(.6, .8, 1, 0)); }
    if (order.w === 'beat') { const b = n.beat < .5 ? 1 - n.beat * 2 : 0, s = 3.6 - b * 1.2; G.spr(A.anneau, cx, y - g.L * .5, s, s, 0, G.rgba(.9 * b, .62 * b, .25 * b, 0)); }
    if (!n.end) gauge();
  } else ghA = 0;
  if (cat) { const k = min(1, n.it * 5), w = sin(n.it * 9) * .08; G.spr(A.chat, cx + 1.0 + ln * .2, 15.5 + (1 - k) * 4, .56, .56, w - .2, G.rgba(1, 1, 1, 1)); }
  if (n.inc === 'pepite' && n.px) { const s = .75 + .08 * sin(T * 7), x = n.px, yy = n.iy + S.OFF * 0; G.spr(A.lueur, x, yy, 1.7, 1.7, 0, G.rgba(.5, .45, .6, 0)); G.spr(A.pepite, x, yy, s, s, T, G.rgba(.6 + .4 * sin(T * 5), .7 + .3 * sin(T * 5 + 2), .8 + .2 * sin(T * 5 + 4), 1)); G.spr(A.etoile, x + .3, yy + .35, .5, .5, T, G.rgba(1, 1, 1, 0)); }
  if (born.on) drawBorn(dt);
}
/* gabarit : le contour s'allume là où le verre l'épouse */
let gsp = -1, gsc = 1;
function ghost(cx, dt) {
  const t = S.target(); gsc += (t - gsc) * min(1, dt * 7); const sp = order.sp, L = SPECIES[sp].l * gsc, nt = order.w === 'noir' && S.P.k !== 'lamp'; let a = g.dip > .5 ? .25 : 1; if (nt) a *= max(0, sin(T * 1.7) * 1.4 - .3); if (n.inc === 'panne') a *= .5; ghA += (a - ghA) * min(1, dt * 6); a = ghA; if (a < .02) return;
  const M = 38, y0 = S.Y0; let px = 0, py = 0; for (let i = 0; i <= M; i++) {
    const u = i / M, r = S.ghost(sp, u) * gsc, y = u * L; if (i) {
      const ym = (y + py) / 2, rm = (r + px) / 2, d = abs(S.radius(ym) - rm) + (ym > g.L ? .5 : 0), k = clamp(1.5 - d * 3.4, 0, 1), dash = k > .5 || i % 2 ? 1 : .25, dx = y - py, dr = r - px, l = sqrt(dx * dx + dr * dr) + 1e-4, nx = dx / l * (.035 + .035 * k), ny = dr / l * (.035 + .035 * k), b = a * dash * (.42 + .58 * k), c = G.rgba(lerp(.75, 1, k) * b, lerp(.85, .80, k) * b, lerp(.95, .35, k) * b, (1 - k) * .25 * b);
      for (let s = -1; s < 2; s += 2) G.quad(cx + s * (px + nx), y0 - py + ny, cx + s * (r + nx), y0 - y + ny, cx + s * (px - nx), y0 - py - ny, cx + s * (r - nx), y0 - y - ny, c);
    } px = r; py = y;
  }
}
/* thermomètre : bleu fragile, ambre souple, blanc coulant ; l'encoche verte est le moment de détacher */
function gauge() {
  const x = V.w - .62, y0 = 8.3, h = 6.4, w = .13, Y = t => y0 + h * clamp(t / 1.1, 0, 1), bk = G.rgba(.05, .03, .03, .72); G.spr(A.point, x, y0, .3, .3, 0, bk); G.spr(A.point, x, y0 + h, .3, .3, 0, bk); G.quad(x - .3, y0, x + .3, y0, x - .3, y0 + h, x + .3, y0 + h, bk);
  const st = [[0, .30, .55, 1], [.26, .45, .62, .95], [.46, .85, .20, .06], [.74, 1, .50, .08], [.90, 1, .78, .30], [1.1, 1, 1, .92]]; for (let i = 0; i < 5; i++) { const a = st[i], b = st[i + 1]; G.quad(x - w, Y(a[0]), x + w, Y(a[0]), x - w, Y(b[0]), x + w, Y(b[0]), G.rgba(a[1], a[2], a[3], 1), G.rgba(b[1], b[2], b[3], 1)); }
  const wi = S.P.win, on = S.inWin() && g.tier > 0, k = on ? .75 + .25 * sin(T * 18) : .5, c = G.rgba(.45 * k, 1 * k, .62 * k, k); for (let s = -1; s < 2; s += 2) G.quad(x + s * .19, Y(S.CUT - wi), x + s * .27, Y(S.CUT - wi), x + s * .19, Y(S.CUT + wi), x + s * .27, Y(S.CUT + wi), c);
  const y = Y(g.T), wc = G.rgba(1, 1, 1, 1); G.quad(x - .52, y + .17, x - .20, y, x - .52, y - .17, x - .20, y, wc); G.spr(A.lueur, x - .4, y, .6, .6, 0, G.rgba(.5, .4, .3, 0));
}
/* naissance : la canne se retire, le verre tourne, ouvre les yeux, puis rejoint son client ou l'étagère */
function drawBorn(dt) {
  const b = born, t = b.t += dt, cx = V.w / 2, hold = b.isNew ? 1.9 : 1.35, go = ss(hold, hold + .75, t), hop = sin(min(1, t * 1.6) * PI) * .7, s = lerp(1, .22, go) * (t < .3 ? 1 + .18 * sin(t / .3 * PI) : 1); let R = 0; for (let k = 0; k < G.SAMP; k++) R = max(R, b.q[k]); const fit = min(1, 3.9 / R);
  pose(lerp(cx, 1.3, go * go), lerp(S.Y0 - .4 + hop, 19.8, go) - (1 - fit) * 0, b.L, s * fit, b.c); if (t > hold + .8) { b.on = false; return; }
  D.sy *= 1 + .06 * sin(t * 9) * exp(-t * 1.5); D.sx *= 1 - .06 * sin(t * 9) * exp(-t * 1.5); D.T = max(0, .5 - t * .9); D.soul = min(1, t * 2) * (1 + .3 * sin(t * 5)); D.thin = [.3, .3, .62, .85, 1][b.tier]; D.ang = (1 - exp(-t * 2.4)) * 9; D.rot = sin(t * 5) * .06 + go * .5; D.st = Cre.stripes(b.sp) * ss(.3, .8, t);
  const k = min(1, t * 3) * (1 - go), yy = D.y - b.L * fit * .5; for (let i = 0; i < 2; i++) G.spr(A.etoile, cx, yy, 6.5 + i * 2, 6.5 + i * 2, T * .25 * (i ? -1 : 1) + i * .7, G.rgba(COLORS[b.c].c[0] * .5 * k, COLORS[b.c].c[1] * .42 * k, COLORS[b.c].c[2] * .42 * k, 0)); G.spr(A.lueur, cx, yy, 5.5, 5.5, 0, G.rgba(COLORS[b.c].c[0] * .4 * k, COLORS[b.c].c[1] * .34 * k, COLORS[b.c].c[2] * .34 * k, 0));
  Cre.draw(D, b.sp, E, -1, b.q, clamp((t - .28) * 2.2, 0, 1), 0, t < .8 ? 0 : sin(t * 3) * .8, t < .8 ? -.5 : .3);
}
/* ------------------------------------------------------------ interface pendant la nuit */
let popI = 0; const pops = [...document.querySelectorAll('.pop')];
function pop(txt, cls, y) { for (const q of pops) q.classList.remove('go'); const e = pops[popI = (popI + 1) % pops.length]; e.textContent = txt; e.className = 'pop ' + (cls || ''); e.style.top = (100 - (y || 12) / V.h * 100) + '%'; void e.offsetWidth; e.classList.add('go'); }
let sayT = 0; const say = (h, d) => { const e = $('say'); if (!h) { e.classList.remove('on'); sayT = 0; return; } if (e.innerHTML !== h) e.innerHTML = h; e.classList.add('on'); sayT = d || 3.5; };
const PORT = ['enfant', 'comtesse', 'scaph', 'fantome', 'nuage', 'horloger', 'biblio', 'geant'];
function face(c, name) { const s = A[name], x = c.getContext('2d'), I = G.atlas, w = (s.u1 - s.u0) * I.width, h = (s.v1 - s.v0) * I.height, k = min(c.width / w, c.height / h) * 1.0; x.clearRect(0, 0, c.width, c.height); x.drawImage(I, s.u0 * I.width, s.v0 * I.height, w, h, (c.width - w * k) / 2, c.height - h * k, w * k, h * k); }
/* silhouette commandée, dessinée en petit sur la carte */
function shapeIcon(c, sp) { const x = c.getContext('2d'), W = c.width, H = c.height, L = SPECIES[sp].l; let R = 0; for (let i = 0; i <= 40; i++) R = max(R, S.ghost(sp, i / 40)); const k = min((H - 8) / L, (W - 8) / (2 * R)); x.clearRect(0, 0, W, H); x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(W / 2 + S.ghost(sp, i / 40) * k, 4 + i / 40 * L * k); for (let i = 40; i >= 0; i--) x.lineTo(W / 2 - S.ghost(sp, i / 40) * k, 4 + i / 40 * L * k); x.closePath(); x.fillStyle = '#ffd9912e'; x.fill(); x.strokeStyle = '#ffd991'; x.lineWidth = 3; x.stroke(); }
function card() {
  const c = $('card'); c.className = 'in' + (order.w ? ' whim' : ''); if (order.cl >= 0) { face($('cF'), PORT[order.cl]); $('cN').textContent = CLIENTS[order.cl].n; } $('cT').textContent = order.txt; $('cW').textContent = order.lim && order.w !== 'vite' ? 'Dépêche-toi, il y a foule' : order.w ? CLIENTS[order.cl].c : order.free ? 'La forme est à toi' : ''; $('cS').hidden = order.free; if (!order.free) shapeIcon($('cS'), order.sp); $('cL').style.transform = 'scaleX(1)'; $('cL').parentNode.hidden = !order.lim; sayT = min(sayT, .1);
}
const hud = { coins: -1, cut: '', tier: -1, cd: -1, combo: -1, lim: -1, goal: '' };
function refreshHud() {
  if (hud.coins !== n.coins) { hud.coins = n.coins; $('hC').textContent = fmt(n.coins); } const go = n.free ? 'Veille ' + (save.nights + 1) : n.end ? '' : min(n.happy, n.goal) + '/' + n.goal; if (go !== hud.goal) { hud.goal = go; $('hG').textContent = go; $('hG').className = !n.free && n.happy >= n.goal ? 'ok' : ''; }
  const cd = Math.round((1 - n.t / n.len) * 200) / 200; if (cd !== hud.cd) { hud.cd = cd; $('cd').style.transform = `scaleX(${clamp(cd, 0, 1)})`; $('hud').classList.toggle('late', cd < .16); }
  const live = n.st === 'blow' && g.alive && g.dip < .5 && !n.end, c = !live || !(g.tier || order.free || order.t > 12) ? '' : S.inWin() && g.tier ? 'on best' : g.tier ? 'on' : 'on weak'; if (c !== hud.cut) { hud.cut = c; $('cut').className = c; $('cutS').textContent = c === 'on best' ? 'Maintenant !' : c === 'on weak' ? 'Tel quel' : g.T > S.CUT ? 'Trop chaud' : 'Il refroidit'; if (c === 'on best') { Snd.play('tick', 12, .35); vib(12); } }
  if (hud.tier !== g.tier) { hud.tier = g.tier; $('ti').dataset.t = n.end ? 0 : g.tier; } if (hud.combo !== n.combo) { hud.combo = n.combo; $('hK').textContent = n.combo > 1 ? 'Série ' + n.combo : ''; }
  if (order.lim) { const l = Math.round((1 - order.t / order.lim) * 60) / 60; if (l !== hud.lim) { hud.lim = l; $('cL').style.transform = `scaleX(${clamp(l, 0, 1)})`; } } else if (hud.lim !== -1) { hud.lim = -1; $('cL').parentNode.hidden = true; }
  const no = order.w === 'chut' && n.st === 'blow' ? Math.round(n.noise * 20) / 20 : -1; if (no !== hud.no) { hud.no = no; $('no').hidden = no < 0; $('noB').style.transform = `scaleX(${max(0, no)})`; }
}
/* ------------------------------------------------------------ événements de la simulation */
const TNAME = ['', 'Juste', 'Fin', 'Très fin', 'Souffle pur'];
S.ev = (e, a, b) => {
  if (warm) return; const cx = V.w / 2;
  if (e === 'order') { gsc = S.target(); if (!n.end) { card(); Snd.play('bell', [0, 3, -4, 7, 2, 5, -2, -7][order.cl] || 0, .3, 1); } }
  else if (e === 'gather') { Snd.play('gather', 0, .5); if (!n.end) lesson(); }
  else if (e === 'tier') { Snd.tier(a); vib(20 + a * 10); pop(a > 1 ? '×' + a + '  ' + TNAME[a] : TNAME[a] + ' !', 'big', S.Y0 - g.L * .5); for (let i = 0; i < 16; i++) { const u = rnd(), r = S.radius(u * g.L), s = rnd() < .5 ? -1 : 1; P(A.etoile, cx + s * r, S.Y0 - u * g.L, s * (1 + rnd() * 2.5), rnd() * 2 - .6, .5 + rnd() * .5, .22 + rnd() * .3, [1, .85, .5], 0, 0, 3); } if (a === 1 && save.tut < 3) tutStep = 9; }
  else if (e === 'crack') { Snd.play('crack', a * 3, .55, 1); vib([15, 30, 25]); if (a === 2) shake = .12; }
  else if (e === 'break') { boom(a, b); }
  else if (e === 'life') { pop('Le chat rattrape le coup', 'big', 13); Snd.play('bell', 12, .5, 1); }
  else if (e === 'left') { pop('Trop lent, le client est parti', '', 13); Snd.play('thud', 0, .5); $('card').className = ''; }
  else if (e === 'candle') { pop('La bougie s’éteint', '', 13); $('card').className = ''; }
  else if (e === 'chut') { pop('Chut !', 'big', 15); Snd.play('hush', 0, .6); }
  else if (e === 'inc') { if (a === 'change') { pop('Il a changé d’avis !', 'big', 15); order.txt = 'Non, attends. ' + ART[order.sp].replace(/^./, c => c.toUpperCase()) + ' !'; card(); } else { pop(INCIDENTS[a], 'warn', 15); } Snd.play(a === 'chat' ? 'meow' : a === 'pepite' ? 'bell' : 'whoosh', a === 'pepite' ? 12 : 0, .5, 1); if (a === 'flamme') shake = .15; }
  else if (e === 'got') { pop('Verre ' + COLORS[a].n.toLowerCase() + ' !', 'big', 14); Snd.tier(3); vib(40); for (let i = 0; i < 14; i++) P(A.etoile, n.px, n.iy, (rnd() - .5) * 7, (rnd() - .5) * 7, .7, .3, COLORS[a].c, 0, 0, 4); }
  else if (e === 'pop') { Snd.play('pop', 5, .6); pop('Bulle chassée', '', 14); } else if (e === 'shoo') { Snd.play('meow', 4, .4); pop('Il saute, vexé', '', 15); }
  else if (e === 'born') birth(a);
  else if (e === 'over') n.end ? finale() : over();
  else if (e === 'endstep') { Snd.play('bell', [0, 3, 7, 10, 12, 15, 19, 22][a - 1] || 0, .4, 1); if (ENDTXT[a]) say(ENDTXT[a], 6); if (a > 5) { vib(20); Snd.play('crack', a, .35, 1); } }
  else if (e === 'open') opening();
};
const ENDTXT = ['', 'Souffle. Cette fois, rien ne presse.', 'Le four baisse. Sa chaleur est passée dans le verre.', 'Jamais tu n’en as fait d’aussi fin.', 'Tu reconnais ce tintement. D’habitude, tu t’arrêtes là.', 'Tu peux t’arrêter. Il restera là, entier, dans le noir.', 'Ou continuer.', 'Encore.'];
function boom(why, c) {
  const col = COLORS[g.col].c, cx = V.w / 2, y0 = tipY(), hot = why === 'coule'; for (let i = 0; i < 46; i++) { const u = rnd(), r = S.radius(u * g.L), a = (rnd() - .5) * 2 * r; hot ? P(A.point, cx + a * .6, y0 - u * g.L, a * .3, -rnd() * 2, 1.6, .12 + rnd() * .22, [1, .5, .12], 1, 1.4, 0) : P(A['eclat' + (i % 3)], cx + a, y0 - u * g.L, a * 2.6 + (rnd() - .5) * 3, 1 + rnd() * 6, 1.8, .22 + rnd() * .45, [col[0] * .7 + .3, col[1] * .7 + .3, col[2] * .7 + .3], 1, 1.5, (rnd() - .5) * 14); }
  for (let i = 0; i < 12; i++) P(A.etoile, cx + (rnd() - .5) * 3, y0 - rnd() * g.L, (rnd() - .5) * 5, rnd() * 4, .8, .4, WHITE, 0, 0, 4); Snd.play(hot ? 'plop' : 'smash', 0, .8, .6); vib(hot ? 60 : [40, 40, 90]); shake = hot ? .1 : .35; slowmo = hot ? 1 : .25; save.broke++; $('card').className = 'sad'; pop(hot ? 'Trop chaud, il a coulé' : g.T < .3 ? 'Trop froid, il a cassé' : 'Trop fin, il a rompu', 'warn', 14); setTimeout(() => pop('+' + c + ' éclats pour le four', '', 12), 700);
}
function birth(r) {
  sample(); born.on = true; born.t = 0; born.sp = r.sp; born.L = g.L; born.c = r.col; born.tier = r.tier; born.q.set(Q); const old = save.col[r.sp], key = r.sp * 8 + r.col; born.isNew = !old; r.isNew = !old; const newC = !save.pal.includes(key); if (newC) save.pal.push(key); save.total++;
  if (!old || r.tier >= old.t) save.col[r.sp] = { q: Array.from(Q, v => +v.toFixed(2)), L: +g.L.toFixed(2), c: r.col, t: r.tier, k: (old ? old.k : 0) + 1 }; else old.k++;
  if (r.perfect) { flashT = 1; n.t = max(0, n.t - 3); } const bi = batch.length; if (bi < 7) batch.push({ sp: r.sp, q: Float32Array.from(Q), L: g.L, c: r.col }); store(); g.alive = false; Snd.born(r.sp, r.isNew); vib(r.perfect ? [20, 30, 50] : 25); $('card').className = r.ok ? 'glad' : 'sad';
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, s = 2 + rnd() * 5; P(A.etoile, V.w / 2, S.Y0 - g.L * .5, cos(a) * s, sin(a) * s, .8 + rnd() * .6, .25 + rnd() * .35, COLORS[r.col].c, 0, 0, 3); }
  const nm = SPECIES[r.sp].n + (r.col ? ' ' + COLORS[r.col].n.toLowerCase() : ''); $('bn').innerHTML = `<b>${nm}</b><span>${r.isNew ? 'Nouvelle créature !' : newC ? 'Nouvelle couleur' : r.secret ? 'Créature secrète' : r.ok ? 'Client ravi' : 'Le client est surpris'}</span><i>${r.perfect ? 'Détaché au moment parfait, ' : ''}+${r.pay} éclats</i>`; $('bn').classList.add('on'); setTimeout(() => $('bn').classList.remove('on'), r.isNew ? 2500 : 1900); if (r.isNew) n.wait = 2.9; if (!save.tut || save.tut < 3) save.tut++; say('');
}
let flashT = 0;
/* premières leçons, une phrase à la fois, qui réagissent à ce que fait le joueur */
function lesson() { if (n.i === 0 && !n.free && save.night === 0) { tutStep = n.made === 0 ? 1 : 0; if (n.made) say('Celui-ci est plus long. <b>Relâche</b> : chaud, le verre descend tout seul.', 6); } else if (n.i === 1 && save.night === 1 && n.made === 0) say('<b>Fais glisser le doigt de côté</b> pour tourner : le verre s’élargit et se tasse.', 7); else if (n.i === 2 && save.night === 2 && n.made === 0) say('Après ×1, tu peux viser plus grand et plus fin. <b>Plus fin vaut plus cher, et casse plus vite.</b>', 7); }
let tutT = 0;
function tutor(dt) {
  if (!tutStep || n.st !== 'blow') return; tutT += dt; const T0 = g.T;
  if (tutStep === 1) { say('<b>Appuie et garde le doigt</b> sur l’écran pour souffler. Le verre gonfle là où montrent les flèches.', 1); if (g.area > 2.1) tutStep = 2; }
  else if (tutStep === 2) { say('Remplis le contour lumineux. <b>Monte ou descends le doigt</b> là où il manque du verre.', 1); if (T0 < .42 || n.t > 22) tutStep = 3; }
  else if (tutStep === 3) { say('Il refroidit. <b>Descends le doigt tout en bas</b>, dans le four, pour le réchauffer.', 1); if (g.fire && g.T > .7) tutStep = 2; if (g.T > .75) tutStep = 2; }
  else if (tutStep === 9) { say(S.inWin() ? '<b>Maintenant ! Touche les ciseaux.</b>' : g.T > S.CUT ? 'C’est la bonne forme. <b>Relâche</b> et attends que la flèche entre dans l’encoche verte.' : 'Touche les ciseaux pour le détacher.', 1); }
}
/* ------------------------------------------------------------ entrées */
const pad = $('pad'), toW = e => { inp.x = (e.clientX - V.x0) / V.cw * V.w; inp.y = (1 - e.clientY / V.ch) * V.h; }; let pid = -1, lx = 0;
pad.addEventListener('pointerdown', e => { Snd.init(); if (mode === 'home') { toW(e); E.gx = inp.x; E.gy = inp.y; E.gi = .9; for (const z of zoo) if (rnd() < .5) z.j = 1; Snd.play('bell', [0, 3, 7, 10, 12][rnd() * 5 | 0], .2, 1); return; } if (pid !== -1 || mode !== 'play' || paused) return; pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (x) { } toW(e); lx = inp.x; inp.dx = 0; inp.down = true; inp.tap = true; });
pad.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; toW(e); inp.dx += inp.x - lx; lx = inp.x; });
const up = e => { if (e.pointerId !== pid) return; pid = -1; inp.down = false; inp.dx = 0; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
$('cut').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (mode === 'play' && !paused) { if (S.cut()) { tutStep = 0; } } });
/* ------------------------------------------------------------ boucle */
const DT = 1 / 120, perf = { cpu: 0, n: 0, worst: 0 }; let last = 0, acc = 0, ema = .012, slow = 0, bot = null, prof = false, warm = false;
function step(dt) { T += dt; if (mode === 'play') { slowmo += (1 - slowmo) * min(1, dt * 2.2); if (bot) bot(DT); acc += dt * slowmo; let k = 0; while (acc >= DT && k++ < 12) { S.step(DT); acc -= DT; if (mode !== 'play') break; } if (k >= 12) acc = 0; tutor(dt); refreshHud(); if (sayT > 0) { sayT -= dt; if (sayT <= 0) say(''); } Snd.live(g, n, inp, S); } else if (mode === 'fin') S.step(DT * 0); shake *= exp(-dt * 7); flashT = max(0, flashT - dt * 2.5); if (mode === 'home') E.gi *= exp(-dt * 2); else { const live = mode === 'play' && g.alive; E.gx = V.w / 2; E.gy = live ? tipY() - g.L * .5 : 12; const w = n.end ? n.endk * 1.5 : live ? ss(.35, 1.05, g.T) * .85 : born.on ? .6 : 0; E.gi += ((n.st === 'open' || mode === 'fin' ? .35 : w) + flashT - E.gi) * min(1, dt * 8); const c = n.end || born.on ? [1, .8, .5] : FLK; for (let i = 0; i < 3; i++) E.gc[i] = c[i]; } if (mode === 'home') { E.gc[0] = .9; E.gc[1] = .7; E.gc[2] = .45; } ambience(dt); ambient(dt); parts(dt); }
function draw(dt) {
  if (G.lost || !G.ready) return; const sx = shake > .004 ? (rnd() - .5) * shake : 0; if (sx !== shx) { shx = sx; G.cv.style.transform = sx ? `translate(${(sx * 26).toFixed(1)}px,${(sx * -18).toFixed(1)}px) scale(1.012)` : ''; }
  G.bg(E, false); const pl = mode === 'play' || mode === 'over' || mode === 'fin'; drawZoo(mode === 'home' ? hero : born.on ? born.sp : -1); if (mode === 'home') drawHome(); else if (mode === 'play') drawPlay(dt); else if (mode === 'over') drawBatch(); else if (mode === 'fin') drawFin(dt); drawParts(); G.flush();
}
let shx = 0, hero = -1;
function drawHome() { const z = zoo.find(z => z.sp === hero); if (!z) return; const cx = V.w / 2; let R = 0; for (let k = 0; k < G.SAMP; k++) R = max(R, z.q[k]); const s = min(4.7 / z.L, 2.5 / R), y = 13.2 + z.L * s * .5 + sin(T * .9) * .22; G.spr(A.lueur, cx, 13, 5, 5, 0, G.rgba(.22, .17, .10, 0)); pose(cx, y, z.L, s, z.c); D.rot = sin(T * .7) * .05; D.ang = T * .35; D.soul = .8; D.thin = .75; D.st = Cre.stripes(z.sp); const dx = E.gi > .1 ? E.gx - cx : sin(T * .5) * 3, dy = E.gi > .1 ? E.gy - 13 : sin(T * .33) * 2, d = sqrt(dx * dx + dy * dy) + 1.5; Cre.draw(D, z.sp, E, zoo.indexOf(z), z.q, 1, 3, dx / d, dy / d); }
function drawBatch() { const cx = V.w / 2, m = batch.length; for (let i = 0; i < m; i++) { const z = batch[i]; let R = 0; for (let k = 0; k < G.SAMP; k++) R = max(R, z.q[k]); const row = m > 4 ? i < 4 ? 0 : 1 : 0, c = m > 4 ? row ? m - 4 : 4 : m, j = row ? i - 4 : i, w = min(2.4, 9 / c), s = min((m > 4 ? 2.1 : 2.9) / z.L, w * .40 / R), x = cx + (j - (c - 1) / 2) * w, y = (m > 4 ? row ? 14.0 : 17.4 : 16.4) + abs(sin(T * 2.4 + i * .9)) * .16; pose(x, y, z.L, s, z.c); D.rot = sin(T * 1.2 + i) * .05; D.ang = T * .4 + i; D.st = Cre.stripes(z.sp); D.soul = .8; Cre.draw(D, z.sp, E, -1, z.q, clamp(T - overT - i * .18, 0, 1), i, sin(T + i) * .6, .2); } }
function frame(t) {
  requestAnimationFrame(frame); if (!last) { last = t; return; } let dt = (t - last) / 1000; last = t; if (dt > .5) return; dt = min(dt, .05); if (paused) return; const c0 = prof ? performance.now() : 0; step(dt); draw(dt); if (prof) { const c = performance.now() - c0; perf.cpu += c; perf.n++; perf.worst = max(perf.worst, c); }
  // définition adaptative : une baisse quand la moyenne reste au-dessus de 19 ms, jamais de va-et-vient
  ema += (dt - ema) * .04; if (ema > .0195) { slow += dt; if (slow > 1.4 && V.q > .58) { V.q *= .86; slow = 0; ema = .015; G.size(); } } else slow = 0;
}
/* ------------------------------------------------------------ écrans */
let pend = { i: 0, free: 0 }, overT = 0, comps = [];
async function home() { S.n.on = false; paused = false; born.on = false; say(''); $('card').className = ''; $('bn').classList.remove('on'); stock(); hero = save.hero != null && save.col[save.hero] ? save.hero : zoo.length ? zoo[zoo.length - 1].sp : -1; show('home'); const nt = NIGHTS[min(save.night, 11)]; $('go').textContent = save.end ? 'Rallumer le four' : save.night ? 'Nuit suivante' : 'Allumer le four'; $('gs').textContent = save.end ? 'Veille ' + (save.nights + 1) : `Nuit ${save.night + 1} sur 12 : ${nt.n}`; badge(); G.setRoom(save.up[3], save.up[0], save.up[2]); Snd.mood('home'); }
function badge() { let k = 0; UPS.forEach((u, i) => { if (save.up[i] < 4 && u.p[save.up[i]] <= save.coins) k++; }); for (const b of ['bU', 'oUp']) $(b).dataset.n = k || ''; $('hm').textContent = fmt(save.coins); $('bC').dataset.n = ''; }
function intro(i, free) {
  pend = { i, free }; const nt = NIGHTS[i]; show('intro'); $('iN').textContent = free ? 'Veille ' + (save.nights + 1) : 'Nuit ' + (i + 1); $('iT').textContent = free ? pickRule() : nt.n; $('iP').textContent = free ? 'Le four brûle encore, et la rue le sait.' : nt.t; $('iG').textContent = free ? '' : nt.end ? '' : `Contente ${nt.goal} clients avant que la bougie s’éteigne`;
  const have = Object.keys(save.col).map(Number); comps = have.sort(() => rnd() - .5).slice(0, 3); const box = $('iC'); box.hidden = have.length < 2 || nt.end && !free; box.previousElementSibling.hidden = box.hidden; save.comp = -1; box.innerHTML = comps.map(s => `<button data-c="${s}"><canvas width="150" height="150" data-cre="${s}"></canvas><b>${SPECIES[s].n}</b><span>${SPECIES[s].p}</span></button>`).join(''); portraits(box); if (!box.hidden) pickComp(comps[0]);
}
const TITRES = ['Nuit tranquille', 'Nuit sans lune', 'Nuit bavarde', 'Nuit de brume']; const pickRule = () => TITRES[save.nights % 4];
function pickComp(s) { save.comp = s; document.querySelectorAll('#iC button').forEach(b => b.classList.toggle('sel', +b.dataset.c === s)); }
async function begin() { Snd.init(); S.n.up = save.up; S.n.own = save.own; S.n.comp = save.comp; batch.length = 0; born.on = false; dawn = 0; stock(); tutStep = 0; for (const k in hud) hud[k] = -9; $('hud').classList.toggle('fin', !!NIGHTS[pend.i].end && !pend.free); await G.setRoom(save.up[3], save.up[0], save.up[2]); pipeY = S.Y0; show('play'); last = 0; S.start(pend.i, pend.free); if (n.rule) setTimeout(() => pop(RULES[n.rule], 'warn', 10), 900); Snd.mood(n.end ? 'fin' : n.rule || 'play'); if (n.end) say('Personne n’a commandé cette pièce. Appuie, et souffle.', 7); }
function over() {
  const win = n.free || n.happy >= n.goal; overT = T; show('over'); $('card').className = ''; let bonus = win && !n.free ? 15 + n.i * 6 : 0; if (n.free) { save.nights++; if (n.coins > save.best) { save.best = n.coins; } } const got = n.coins + bonus; save.coins += got; const first = win && !n.free && n.i === save.night; if (first) save.night++; store();
  $('oT').textContent = win ? n.free ? 'La bougie est morte' : 'Nuit réussie' : 'La bougie est morte'; $('oN').textContent = win ? n.free ? `Meilleure veille : ${fmt(save.best)} éclats` : ['Le mot du maître tient toujours sur le four.', 'La rue sent le verre chaud.', 'Quelqu’un a dit ton nom dehors.', 'Le gel a dessiné sur la vitre. Il imite.', 'Une flaque salée reste devant la porte.', 'Une lueur de plus à la fenêtre d’en face.', 'Le vent s’est excusé avant de partir.', 'Tic. Tac. Vous étiez presque ensemble.', 'La lune a regardé jusqu’au bout.', 'Il a remis la porte en place. À peu près.', 'Ils sont tous repartis avec un peu de feu.'][n.i] : n.happy + ' client' + (n.happy > 1 ? 's' : '') + ' sur ' + n.goal + '. Le verre brisé retourne au four, rien n’est perdu.';
  $('oS').textContent = '+' + fmt(got); $('oD').innerHTML = [['Clients', n.happy], ['Plus fin', n.tiers ? '×' + n.tiers : '0'], ['Parfaits', n.perfect], ['Casses', n.broke]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('again').textContent = win ? n.free ? 'Encore une veille' : 'Nuit suivante' : 'Réessayer'; $('again')._g = save.end || n.free ? [0, 1] : [min(save.night, 11), 0]; nudge(); badge(); Snd.mood('home'); Snd.born(win ? 4 : 2, win);
}
/* fin de nuit : l'amélioration la plus proche, en un geste */
function nudge() { let b = -1; UPS.forEach((u, i) => { if (save.up[i] < 4 && (b < 0 || u.p[save.up[i]] < UPS[b].p[save.up[b]])) b = i; }); const e = $('oU'); e.hidden = b < 0; if (b < 0) return; const c = UPS[b].p[save.up[b]], ok = save.coins >= c; e.dataset.i = b; e.className = ok ? 'ok' : ''; e.style.setProperty('--v', min(1, save.coins / c)); e.innerHTML = `<span><b>${UPS[b].n} : ${UPS[b].v[save.up[b] + 1]}</b>${ok ? UPS[b].e : 'Encore ' + fmt(c - save.coins) + ' éclats'}</span><em>${fmt(c)}</em>`; }
function buy(i) { const l = save.up[i], u = UPS[i]; if (l >= 4 || save.coins < u.p[l]) return false; save.coins -= u.p[l]; save.up[i]++; store(); Snd.tier(3); vib([20, 30, 60]); G.setRoom(save.up[3], save.up[0], save.up[2]).then(() => { flashT = 1; for (let k = 0; k < 24; k++) P(A.etoile, V.w / 2 + (rnd() - .5) * 8, i === 3 ? 8 + rnd() * 10 : i === 0 ? 1 + rnd() * 4 : 6 + rnd() * 8, 0, 1 + rnd() * 2, 1, .4, [1, .8, .4], 0, 0, 2); }); badge(); return true; }
/* ------------------------------------------------------------ la fin */
function opening() {
  say(''); Snd.play('smash', -12, .5, 1); Snd.open(); vib([60, 60, 120, 60, 200]); shake = .3; const cx = V.w / 2; for (let i = 0; i < 90; i++) { const u = rnd(), r = S.radius(u * g.L), a = rnd() * 6.3, x = cx + cos(a) * r, c = COLORS[i % 8].c; P(i % 3 ? A['eclat' + i % 3] : A.etoile, x, S.Y0 - u * g.L, cos(a) * (1 + rnd() * 2), .5 + rnd() * 2.2, 5 + rnd() * 4, .2 + rnd() * .35, [c[0] * .5 + .5, c[1] * .5 + .4, c[2] * .5 + .35], i % 3 ? 1 : 0, -.03 - rnd() * .05, (rnd() - .5) * 3); }
  setTimeout(() => say('Il ne s’est pas éteint. Il s’est ouvert.', 5), 2600);
}
let finT = 0;
function finale() { finT = 0; show('fin'); save.end = 1; save.night = 12; save.coins += 150; store(); Snd.mood('dawn'); }
function drawFin(dt) { finT += dt; for (let i = 0; i < zoo.length; i++) if (rnd() < dt * .8) P(A.etoile, V.w * rnd(), 6 + rnd() * 13, 0, .3, 2, .2 + rnd() * .3, [1, .8, .55], 0, 0, 1); }
/* ------------------------------------------------------------ panneaux */
/* portraits : le vrai verre, rendu une fois dans le canevas du jeu puis copié */
function portraits(root) {
  const list = [...root.querySelectorAll('canvas[data-cre]')]; if (!list.length) return; const Z = V.w, cx = V.w / 2, E2 = { t: 2, m: [.5, .5, .55], f: .42, fg: 1, fb: 1, ray: 0, gx: cx, gy: 11, gi: 0, gc: [1, .7, .4] };
  for (const c of list) { const k = +c.dataset.cre, z = save.col[k]; if (!z) continue; const q = Float32Array.from(z.q), x = c.getContext('2d'); let R = 0; for (const v of q) R = max(R, v); const s = min(4.6 / z.L, 2.3 / R); G.bg(E2, false); G.spr(A.lueur, cx, 13, 5, 5, 0, G.rgba(.3, .22, .12, 0)); pose(cx, 13 + z.L * s * .5, z.L, s, z.c); D.soul = .9; D.thin = [.3, .3, .6, .85, 1][z.t]; D.ang = 1; D.st = Cre.stripes(k); Cre.draw(D, k, E2, -1, q, 1, 0, 0, .1); G.flush(); const u = G.cv.height / V.h, w = 6.3 * u; x.clearRect(0, 0, c.width, c.height); x.drawImage(G.cv, cx * u - w / 2, (V.h - 13) * u - w / 2, w, w, 0, 0, c.width, c.height); }
}
let sel = -1;
function sheet(k) {
  let h = ''; const pips = l => '<i>' + [0, 1, 2, 3].map(j => `<u${j < l ? ' class="on"' : ''}></u>`).join('') + '</i>';
  if (k === 'up') h = `<h2>Améliorer</h2><p class="purse">${fmt(save.coins)} éclats</p><ul class="ups">` + UPS.map((u, i) => { const l = save.up[i], c = u.p[l]; return `<li><b>${u.n} <small>${u.v[l]}</small></b>${pips(l)}<span>${u.e}.</span>${l > 3 ? '<em>Complet</em>' : `<button data-up="${i}" ${save.coins < c ? 'disabled' : ''}>${fmt(c)}</button>`}</li>`; }).join('') + `</ul><h3>Couleurs rares</h3><p>Une teinte de plus dans le creuset. Les rares valent plus cher.</p><div class="cols">` + COLORS.map((c, i) => `<button data-col="${i}" class="${save.own.includes(i) ? 'own' : ''}" ${save.own.includes(i) || save.coins < c.p ? 'disabled' : ''} style="--c:rgb(${c.c.map(v => v * 255 | 0)})"><s></s><b>${c.n}</b><span>${save.own.includes(i) ? 'Acquise' : fmt(c.p)}</span></button>`).join('') + '</div>';
  if (k === 'col') { const m = Object.keys(save.col).length; h = `<h2>Bestiaire</h2><p>${m} créature${m > 1 ? 's' : ''} sur 16, ${save.pal.length} teinte${save.pal.length > 1 ? 's' : ''} sur 128. Chacune garde la forme que tu lui as soufflée.</p><div class="zoo">` + SPECIES.map((s, i) => { const c = save.col[i]; return `<button data-z="${i}" class="${c ? '' : 'no'}">${c ? `<canvas width="180" height="180" data-cre="${i}"></canvas>` : i < 12 ? `<canvas width="110" height="150" data-sh="${i}"></canvas>` : '<strong>?</strong>'}<b>${c ? s.n : i < 12 ? 'À souffler' : 'Secrète'}</b>${c ? `<span class="dots">${COLORS.map((q, j) => `<u style="--c:rgb(${q.c.map(v => v * 255 | 0)})" class="${save.pal.includes(i * 8 + j) ? 'on' : ''}"></u>`).join('')}</span>` : ''}</button>`; }).join('') + '</div><div id="zd"></div>'; }
  if (k === 'nui') h = '<h2>Nuits</h2><ul class="list">' + NIGHTS.map((s, i) => { const o = i <= save.night; return `<li><button data-n="${i}" ${o ? '' : 'disabled'}><b>${o ? s.n : 'Nuit ' + (i + 1)}</b><span>${o ? s.end ? 'Le dernier verre' : s.goal + ' clients' + (s.rule ? ', ' + RULES[s.rule].split(' : ')[0].toLowerCase() : '') : 'Pas encore'}</span></button></li>`; }).join('') + '</ul>';
  if (k === 'opt') h = '<h2>Réglages</h2><div class="row"><button id="snd"></button><button id="vb"></button></div><p>La partie est gardée sur ce téléphone.</p>';
  $('sheetIn').innerHTML = h; $('sheetIn').scrollTop = 0; ui.dataset.sheet = k; if (k === 'opt') opts(); portraits($('sheetIn')); document.querySelectorAll('[data-sh]').forEach(c => { shapeIcon(c, +c.dataset.sh); });
}
const opts = () => { $('snd').textContent = 'Son : ' + (save.snd ? 'oui' : 'non'); $('vb').textContent = 'Vibrations : ' + (save.vib ? 'oui' : 'non'); };
$('sheetIn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; Snd.init(); Snd.play('tick', 5, .3); const keep = f => { const y = $('sheetIn').scrollTop; f(); $('sheetIn').scrollTop = y; };
  if (b.dataset.up && buy(+b.dataset.up)) { keep(() => sheet('up')); nudge(); ui.classList.add('peek'); setTimeout(() => ui.classList.remove('peek'), 1500); }
  if (b.dataset.col) { const i = +b.dataset.col; save.coins -= COLORS[i].p; save.own.push(i); store(); Snd.tier(4); keep(() => sheet('up')); badge(); nudge(); }
  if (b.dataset.z) { const i = +b.dataset.z, c = save.col[i], s = SPECIES[i]; document.querySelectorAll('.zoo button').forEach(q => q.classList.toggle('sel', q === b)); $('zd').innerHTML = c ? `<b>${s.n}, ×${c.t || 1}</b><p>${s.d}</p><p>Compagnon : ${s.p}</p>` : `<b>${i < 12 ? 'Pas encore soufflée' : 'Créature secrète'}</b><p>${s.s || 'Un client te la demandera, ou tu la trouveras en soufflant librement.'}</p>`; if (c) { save.hero = i; hero = i; store(); } }
  if (b.dataset.n) { ui.dataset.sheet = ''; intro(+b.dataset.n, 0); }
  if (b.id === 'snd') { save.snd = +!save.snd; Snd.set(!!save.snd); store(); opts(); } if (b.id === 'vb') { save.vib = +!save.vib; store(); opts(); vib(30); }
});
const click = (i, f) => $(i).addEventListener('click', () => { Snd.init(); Snd.play('tick', 0, .3); f(); });
click('go', () => save.end ? intro(0, 1) : intro(min(save.night, 11), 0)); click('st', begin); click('ib', home); $('iC').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Snd.play('tick', 7, .3); pickComp(+b.dataset.c); } });
click('again', () => intro(...$('again')._g)); click('oH', home); click('oUp', () => sheet('up')); click('oU', () => { if (buy(+$('oU').dataset.i)) nudge(); }); click('bU', () => sheet('up')); click('bC', () => sheet('col')); click('bN', () => sheet('nui')); click('bO', () => sheet('opt')); click('close', () => { ui.dataset.sheet = ''; }); click('fG', home);
function pause(p) { if (mode !== 'play' && !paused) return; paused = p; last = 0; inp.down = false; pid = -1; ui.classList.toggle('paused', p); Snd.pause(p); } click('pa', () => pause(true)); click('re', () => pause(false)); click('qu', () => { pause(false); home(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(true); Snd.pause(true); } else { last = 0; if (!paused) Snd.pause(false); } });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(G.size, 60); }); addEventListener('keydown', e => { if (e.key === 'Escape') window.goBack(); });
/* bouton retour Android : true = géré par le jeu */
window.goBack = () => { if (ui.dataset.sheet) { ui.dataset.sheet = ''; return true; } if (paused) { pause(false); home(); return true; } if (mode === 'play') { pause(true); return true; } if (mode !== 'home') { home(); return true; } return false; };
const M = window.M = { S, g, n, inp, order, get save() { return save; }, set save(v) { save = v; }, V, E, perf, home, intro, begin, sheet, stock, card, born, step, draw, pend, set bot(b) { bot = b; }, set prof(v) { prof = v; }, get mode() { return mode; }, set T(v) { T = v; }, batch, over, finale, blank };
(async () => {
  Snd.set(!!save.snd); await G.load(); await G.setRoom(save.up[3], save.up[0], save.up[2]);
  // chauffe : compile chaque programme et joue une nuit fantôme avant d'afficher
  warm = true; S.n.up = [0, 0, 0, 0]; S.start(1, 0, 5); mode = 'play'; for (let i = 0; i < 400; i++) S.step(DT); for (let i = 0; i < 6; i++) { step(.016); draw(.016); } born.on = true; born.q.fill(1.2); born.L = 3; born.t = 1; draw(.016); born.on = false; warm = false; for (const p of pt) p.on = false; E.gi = 0;
  await home(); for (let i = 0; i < 90; i++) step(.05); if (document.fonts) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); requestAnimationFrame(frame); ui.classList.add('ready');
})().catch(e => { $('load').textContent = 'Le jeu n’a pas pu démarrer : ' + e.message; throw e; });
}
