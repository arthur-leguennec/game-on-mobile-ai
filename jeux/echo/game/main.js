'use strict';
{
/* ===================================================================== état */
const { G, R, D, H, body, foe, shot, orb, haz, beam, pick, obs, plate, door, ev, input, cur, E, HX, HY } = S;
const { V, SY, SZ, spr, flat, line, quad, col, mode: md } = Gfx, A = ATLAS, $ = id => document.getElementById(id), app = $('app');
const { sin, cos, abs, min, max, atan2, sqrt, hypot, round, floor, PI } = Math, TAU = PI * 2, rnd = Math.random;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'echo1', save = { gold: 0, up: [0, 0, 0, 0, 0, 0, 0, 0, 0], ch: 0, end: 0, best: 0, mem: [], snd: 1, vib: 1, tut: 0, falls: 0, runs: 0, wins: 0, loops: 0, hint: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
if (!Array.isArray(save.up) || save.up.length !== 9) save.up = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
const vib = ms => { if (save.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };
const fmt = n => Math.round(n).toLocaleString('fr-FR');
let mode = 'load', acc = 0, last = 0, T = 0, slow = 1, slowT = 0, overT = 0, banked = 0, sel = 0, endless = false;
const show = m => { mode = m; app.dataset.m = m; };
const fallMem = f => { if (!G.loops) return; const r = body[1].on && !body[1].mir ? body[1].rec : null; if (!r) return; save.mem.push({ s: S.pack(r), f }); if (save.mem.length > 14) { const i = save.mem.findIndex(m => !m.f); save.mem.splice(i < 0 ? 0 : i, 1); } };

/* ===================================================================== images */
const seq = (n, k) => { const l = []; for (let i = 0; i < k; i++) l.push(A[n + '_' + i] || A[n]); return l; };
const HERO = [seq('h0', 16), seq('h1', 16), seq('h2', 16)];
const FS = [seq('gro', 8), seq('cra', 8), seq('gad', 16), seq('bel', 16), seq('bou', 1), seq('mor', 1), seq('tis', 1), seq('thi', 8), seq('bet', 8), seq('tot', 16), null, seq('b1', 16), seq('b2', 16), seq('b3', 1), seq('b4c', 8), null], B4O = seq('b4o', 8), B3O = A.b3_1 || A.b3, W = [A.w0, A.w1, A.w2, A.w3];
const dirI = (a, n) => ((round(a / TAU * n) % n) + n) % n;
const tier = u => { const s = u[0] + u[1] + u[2]; return s >= 9 ? 2 : s >= 3 ? 1 : 0; };
/* couleurs : un seul code dans tout le jeu */
const EC = [.30, .60, 1], GOLD = [1, .74, .28], RED = [1, .13, .17];
const c_ = (c, a, add) => col(c[0], c[1], c[2], a, add), WHITE = col(1, 1, 1, 1), NONE = 0;

/* ===================================================================== particules */
const NPA = 320, P = []; for (let i = 0; i < NPA; i++) P.push({ t: 0, m: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, r: 0, g: 0, b: 0, k: 0, a: 0, va: 0 });
let pi = 0;
function part(k, x, y, z, vx, vy, vz, s, t, c) { const p = P[pi]; pi = (pi + 1) % NPA; p.k = k; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = s; p.t = p.m = t; p.r = c[0]; p.g = c[1]; p.b = c[2]; p.a = rnd() * 6; p.va = (rnd() - .5) * 14; }
function burst(n, x, y, sp, c, s = 1, k = 0) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = sp * (.3 + rnd() * .7); part(k, x, y, .5, cos(a) * v, sin(a) * v, 2 + rnd() * 4, s * (.6 + rnd() * .7), .35 + rnd() * .35, c); } }
const WHITEC = [1, .97, .9], INK = [.10, .06, .10], NRI = 26, rings = []; for (let i = 0; i < NRI; i++) rings.push({ t: 0, m: 1, x: 0, y: 0, r: 1, c: WHITEC, k: 0 }); let ri = 0;
function ring(x, y, r, t, c, k = 0) { const q = rings[ri]; ri = (ri + 1) % NRI; q.x = x; q.y = y; q.r = r; q.t = q.m = t; q.c = c; q.k = k; }
const NST = 30, streaks = []; for (let i = 0; i < NST; i++) streaks.push({ t: 0, m: 1, x: 0, y: 0, u: 0, v: 0, c: EC, w: .1, z: 0 }); let si = 0;
function streak(x, y, u, v, t, c, w, z = .5) { const q = streaks[si]; si = (si + 1) % NST; q.x = x; q.y = y; q.u = u; q.v = v; q.t = q.m = t; q.c = c; q.w = w; q.z = z; }
let shake = 0, flash = 0, hurtF = 0, loopF = 0, goldShow = 0, fx = 0;
const lx = new Float32Array(22), ly = new Float32Array(22);

/* ===================================================================== événements de la simulation */
const say = { t: 0 };
function tell(h, t = 4) { $('say').innerHTML = h; $('say').classList.add('on'); say.t = t; }
function big(t) { const b = $('big'); b.textContent = t; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
function hint(k, h, t) { if (save.hint[k]) return; save.hint[k] = 1; tell(h, t); }
function events() {
  for (let i = 0; i < ev.n; i++) {
    const x = ev.x[i], y = ev.y[i], a = ev.a[i], b = ev.b[i];
    switch (ev.t[i]) {
      case E.SHOT: Snd.few('shot', 70, b ? 5 : 0, b ? .22 : .42); break;
      case E.HIT: if (b >= 0 || rnd() < .3) { Snd.few('hit', 55, 0, .3); part(1, x, y, .5, (rnd() - .5) * 5, (rnd() - .5) * 5, 2, .8, .2, b > 0 ? EC : GOLD); } break;
      case E.BLOCK: Snd.few('tick', 60, -8, .4); part(1, x, y, .6, 0, 0, 1, 1.2, .16, WHITEC); break;
      case E.KILL: { const g = FOE[a].r; Snd.few('crack', 45, g > .8 ? -10 : -2 + rnd() * 5, .5); burst(g > .8 ? 34 : 9, x, y, g > .8 ? 7 : 4, INK, g > .8 ? 1.6 : 1); burst(g > .8 ? 16 : 4, x, y, 4, RED, .8); ring(x, y, g * 2.4 + .4, .3, RED); if (b > 0) for (let k = 0; k < min(5, b); k++) part(3, x, y, .4, (rnd() - .5) * 3, (rnd() - .5) * 3, 4 + rnd() * 2, 1, .7, GOLD); if (g > .8) { shake = .5; Snd.play('boom', -4, .7); } break; }
      case E.HURT: if (b) { Snd.few('tick', 120, -14, .5); break; } Snd.play('crack', -5, 1); vib(45); shake = .45; hurtF = 1; burst(10, x, y, 4, WHITEC, 1); slow = .25; slowT = .10; if (G.tut) hint('faille', 'Cette erreur est gravée : ton écho la rejouera. <b>Évite le cercle fendu</b> quand il passe par là.', 5.5); break;
      case E.BREAK: Snd.few('shat', 90, 0, a ? .8 : .42, 1); burst(14, x, y, 4.5, a ? RED : EC, 1.1); ring(x, y, 1.3, .35, a ? RED : EC); if (a) hint('jum', 'Elle se répare en 10 secondes. <b>Brise l’autre avant.</b>', 4); break;
      case E.LOOP: {
        loopF = 1; Snd.play('bowl', Snd.key + 12, .5, 1); ring(x, y, 9, .7, WHITEC, 1); streak(lx[0], ly[0], body[1].x, body[1].y, .55, EC, .16);
        for (let k = 1; k < 8; k++) if (body[k].on) ring(body[k].x, body[k].y, 1.1, .5, EC);
        for (let k = 2; k < 8; k++) if (body[k].on && !body[k].mir) streak(lx[k - 1], ly[k - 1], body[k].x, body[k].y, .4, EC, .09);
        if (R.phase === 1) { if (save.tut === 0 && G.room === 0 && R.loops === 1) { tell('<b>Voici toi, il y a 10 secondes.</b> Il refait tes gestes et se bat à tes côtés.', 5); slow = .35; slowT = 1.7; } if (save.tut < 2 && R.type === PLA && R.loops === 1) tell('Ton écho tient sa plaque. <b>Va sur l’autre !</b>', 5); }
        break; }
      case E.BOOM: Snd.few('boom', 60, a > 1.4 ? -3 : 3, .55); ring(x, y, a, .32, RED, 1); burst(9, x, y, 5, RED, .9); shake = max(shake, .18); break;
      case E.FAULT: Snd.few('crack', 60, 4, .6); ring(x, y, a, .35, b ? GOLD : RED, 1); burst(10, x, y, 5, b ? GOLD : WHITEC, .9); break;
      case E.PLATE: Snd.play('kal', a ? 12 : 5, .55, 1); if (a) ring(x, y, 1.2, .35, GOLD); break;
      case E.STEP: part(1, x, y, .4, 0, 0, 0, .7, .12, WHITEC); break;
      case E.CLEAR: if (R.fin === 4) break; Snd.play('bowl', Snd.key + 7, .6, 1); Snd.play('bowl', Snd.key + 14, .4, 1); if (R.type !== BOSS) big(a ? (R.type === GAR ? 'La pousse est brisée' : 'Il t’a échappé') : R.hitN ? 'Salle ouverte' : 'Sans une fêlure +5'); else { big(BOSSN[R.bk].n + ' vaincu' + (R.bk === 1 ? 'es' : R.bk === 2 ? 'e' : '')); slow = .3; slowT = .8; } ring(x, y, 7, .7, GOLD, 1); vib(30); break;
      case E.GOLD: Snd.few('tick', 40, 9, .4); part(1, x, y, .5, 0, 0, 2, .9, .25, GOLD); break;
      case E.PEARL: Snd.up('kal', 4 + a); ring(x, y, 1.6, .5, WHITEC); burst(8, x, y, 3, WHITEC, .8); break;
      case E.HEAL: Snd.few('kal', 200, 14, .4, 1); for (let k = 0; k < 7; k++) part(1, x + (rnd() - .5), y + (rnd() - .5), rnd(), 0, 0, 2.4, 1, .6, GOLD); break;
      case E.WEAP: Snd.play('koto', 8, .8, 1); ring(x, y, 1.6, .4, GOLD); big(WEAP[a].n); hint('arme' + a, `<b>${WEAP[a].n}</b> : ${WEAP[a].d} Tes échos déjà nés gardent leur ancienne arme.`, 5); break;
      case E.CHAIN: streak(x, y, a, b, .16, [.7, .85, 1], .13); Snd.few('tick', 60, 14, .3); break;
      case E.NOVA: ring(x, y, a, .34, b === 1 ? EC : b === 2 ? WHITEC : GOLD, 1); if (b !== 2) Snd.few('bowl', 90, Snd.key + 19, .3); else Snd.few('kal', 80, Snd.key - 12, .35); break;
      case E.WARN: Snd.few('tick', 90, -3, .28); break;
      case E.BSHOT: Snd.few('hit', 80, a ? -14 : -9, .45); break;
      case E.VASE: Snd.few('shat', 60, 5, .5); burst(9, x, y, 3.4, WHITEC, .9); break;
      case E.GUARD: Snd.play('tick', -12, .9, 1); ring(x, y, 1.2, .4, GOLD); break;
      case E.PHASE: Snd.play('growl', 0, .8, 1); shake = .6; vib(60); ring(x, y, 6, .6, RED, 1); if (a === 9) { big('Il se relève'); } else if (a === 10) { tell('Il ne se bat plus. <b>Rejoins-le.</b>', 30); Snd.hush(); } break;
      case E.DEAD: Snd.play('shat', -5, 1, 1); Snd.hush(); burst(40, x, y, 6, WHITEC, 1.4); burst(14, x, y, 5, GOLD, 1.2); vib([60, 50, 120]); slow = .22; slowT = 1.6; overT = 1.6; break;
      case E.LINK: Snd.play('koto', 12, .7, 1); ring(x, y, 2, .5, GOLD); break;
      case E.EAT: Snd.few('growl', 200, 8, .5); shake = max(shake, .25); break;
      case E.OPEN: Snd.up('bowl', 5); Snd.up('kal', 7); ring(x, y, 4, .5, GOLD, 1); if (R.type === BOSS) big('Maintenant !'); break;
      case E.CALL: Snd.play('bowl', Snd.key, .9, 1); Snd.play('bowl', Snd.key + 7, .7, 1); big('Tu n’es pas seul'); tell('Tous ceux que tu as été sont là.', 5); for (let k = 8; k < 22; k++) if (body[k].on) { ring(body[k].x, body[k].y, 2, .8, GOLD, 1); } flash = .8; break;
      case E.REV: Snd.play('bowl', Snd.key + 12, .8, 1); ring(x, y, 5, .7, GOLD, 1); if (a === 1) { flash = 1; overT = 2.2; } else if (R.type !== BOSS || hypot(x - H.x, y - H.y) < .1) { big('Recollé !'); flash = .6; } break;
      case E.THERM: Snd.few('shat', 90, 9, .4); ring(x, y, 1.7, .3, [.7, .9, 1], 1); burst(8, x, y, 5, [.75, .92, 1]); break;
    }
  }
  ev.n = 0;
}

/* ===================================================================== dessin */
const order = []; for (let i = 0; i < 120; i++) order.push({ y: 0, k: 0, i: 0 }); let no = 0;
const put = (y, k, i) => { if (no < 120) { const o = order[no++]; o.y = y; o.k = k; o.i = i; } };
let al = 0; const X = o => o.px + (o.x - o.px) * al, Y = o => o.py + (o.y - o.py) * al;
const shadow = (x, y, r) => flat(A.blob, x + .14, y - .10, r, 0, col(.06, .03, .10, .42));
function arc(x, y, r, f, w, c, bg, n = 28) { y *= SY; for (let i = 0; i < n; i++) { const on = i < f * n; if (!on && !bg) break; const a = PI / 2 - i / n * TAU, b = PI / 2 - (i + 1.04) / n * TAU; line(x + cos(a) * r, y + sin(a) * r * SY, x + cos(b) * r, y + sin(b) * r * SY, w, w, on ? c : bg, on ? c : bg); } }
const ribbon = (r, t, len, b, w, c, a0) => {                    // traînée de lumière lue dans la boucle elle-même
  let x0 = X(b), y0 = Y(b) * SY + .12; const n = len;
  for (let k = 1; k <= n; k++) { const q = t - k * 4; let rec = r, i = q; if (q < 0) { if (b !== H || !body[1].on || body[1].gift) return; rec = body[1].rec; i = rec.len + q; if (R.mod === MSOUV && i < 0) return; } else if (b !== H) i = S.idx(b, q); if (i < 0) return;
    const x = rec.x[i] * (b.mir ? -1 : 1), y = rec.y[i] * SY + .12; if (abs(x - x0) + abs(y - y0) > 1.6) return; const a = a0 * (1 - (k - 1) / n), z = a0 * (1 - k / n); line(x0, y0, x, y, w * (1 - (k - 1) / n * .6), w * (1 - k / n * .6), col(c[0], c[1], c[2], a, 1), col(c[0], c[1], c[2], z, 1)); x0 = x; y0 = y; }
};
function drawBody(b) {
  const x = X(b), y = Y(b), h = b === H, i = b.i, w = W[b.w], t = tier(G.up), L = .80 + .035 * (G.up[3] + G.up[4]) * (h ? 1 : .7);
  const z = .10 + sin(T * 3.1 + i) * .05, img = HERO[t][dirI(b.dir, 16)], sy = y * SY + z;
  let c = WHITE, m = 0, wc = WHITE, wm = 0;
  if (!h) {
    const k = b.mem ? .5 : b.gift ? .85 : max(.46, .84 - .10 * b.n) * (b.mir ? .7 : 1), q = b.mem || b.gift ? GOLD : EC; c = c_(q, k * (b.inv > 0 && (R.t >> 2 & 1) ? .5 : 1)); m = md(1, b.fl > 0 ? .45 : 0); wc = c; wm = m;
  } else { if (b.inv > 0 && R.phase === 1 && R.t > 60 && (R.t >> 2 & 1)) c = wc = col(1, 1, 1, .45); m = md(0, b.fl > 0 ? 1 : 0); }
  const a = b.cool > 0 ? b.aim : b.dir, rot = atan2(sin(a) * SY, cos(a)), k = min(1, b.cool / 12) * .16, wx = x + cos(a) * (.62 - k), wy = sy + .36 + sin(a) * (.62 - k) * SY, back = sin(a) > .2;
  const wp = () => b.w === 3 ? spr(w, wx, wy - .1, L * .8, L * .8, sin(T * 6 + i) * .15, wc, wm) : spr(w, wx, wy, L * .72, L * .72 * (cos(rot) < 0 ? -1 : 1), b.w === 2 ? T * 5 : rot, wc, wm);
  if (back) wp(); spr(img, x, sy, 1, 1, 0, c, m); if (!back) wp();
}
function drawFoe(e) {
  const x = X(e), y = Y(e), sp = e.sp > 0 ? 1 - e.sp / 45 : 1, k = e.big > 1 ? 1.7 : 1, sy = y * SY; if (e.sp > 45) return;
  if (sp < 1) { const s = clamp(sp, 0, 1); flat(A.blob, x, y, e.r * 1.5 * s, 0, col(.25, 0, .04, .75)); arc(x, y, e.r * 1.4, s, .07, c_(RED, .9), 0, 20); if (s < .55) return; }
  const s = k * (sp < 1 ? clamp((sp - .5) * 2, .1, 1) : 1), fl = md(0, e.hitT > 3 ? (e.t >= B1 ? .22 : .7) : 0);
  let I, m = fl, c = e.down > 0 ? col(.45, .4, .5, .8) : WHITE;
  if (e.t === REG || e.t === B5) { I = HERO[e.t === B5 ? 2 : tier(G.up)][dirI(e.dir, 16)]; c = e.t === REG ? c_(RED, .82) : col(.24, .03, .08, 1); m = md(1, e.hitT > 3 ? (e.t === B5 ? .2 : .6) : 0); spr(A.glow, x, sy + .5, e.t === B5 ? 2.2 : 1.3, e.t === B5 ? 2.2 : 1.3, 0, c_(RED, .7, 1)); }
  else if (e.t === B4) I = (e.open > 0 || e.st === 1 ? B4O : FS[B4])[dirI(e.dir, 8)]; else if (e.t === B3) I = e.open > 0 ? B3O : FS[B3][0]; else { const l = FS[e.t]; I = l[l.length > 1 ? dirI(e.dir, l.length) : 0]; }
  const hop = e.t === GRO ? abs(sin(T * 9 + e.id)) * .12 : e.t === TIS ? sin(T * 4 + e.id) * .12 + .12 : e.t === B2 && !e.down ? .1 + sin(T * 3 + e.k) * .06 : 0, sq = e.st === 1 && (e.t === CRA || e.t === BEL) ? 1 + sin(T * 40) * .03 : 1;
  spr(I, x, sy + hop, s * sq, s / sq, e.down > 0 ? .5 : 0, c, m);
  if (e.imm > 0) spr(A.disc, x, sy + .45, e.r * 1.7, e.r * 1.7, 0, col(1, .25, .6, .42));
  if (e.slt > 0) spr(A.glow, x, sy + .4, e.r * 1.6, e.r * 1.4, 0, col(.35, .65, 1, .5, 1)); if (e.bt > 0 && rnd() < .16) part(1, x + (rnd() - .5) * e.r, y, .5, 0, 0, 2.2, .8, .35, [1, .5, .12]);
  if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = T * 6 + i * 2.1; spr(A.spark, x + cos(a) * .5 * k, sy + 1.1 * k + sin(a) * .16, .3, .3, 0, c_(GOLD, .9, 1)); }
  if (e.max > 55 && e.hp < e.max && e.t !== BET && e.t < B1) { const w = e.r * .95, f = clamp(e.hp / e.max, 0, 1), yy = sy + (e.t === TOT ? 2.35 : 1.35 * k), d = col(.1, .06, .12, .85), q = c_(RED, 1); quad(x - w - .04, yy - .04, x + w + .04, yy + .13, d, d, d, d); quad(x - w, yy, x - w + 2 * w * f, yy + .09, q, q, q, q); }
}
function warnLine(e, len, w) { const f = 1 - clamp(e.tm / 48, 0, 1), c = c_(RED, .25 + .5 * f), x = X(e), y = Y(e), a = e.t === B5 ? e.ax : e.dir; line(x, y * SY, x + cos(a) * len, (y + sin(a) * len) * SY, w, w, c, c_(RED, .1)); }
function draw(dt) {
  if (Gfx.lost) return; if (mode === 'title') { V.sx = V.sy = 0; Gfx.floor(1, 1, 1, .55); flat(A.glow, 0, -1.5, 7, 0, col(1, .85, .5, .55, 1)); Gfx.flush(); return; }
  const ch = G.endless ? (G.depth / 6 | 0) % 5 : G.ch, t = tier(G.up); no = 0;
  V.sx = V.sy = 0; if (shake > 0) { shake -= dt; if (!calm) { V.sx = (rnd() - .5) * shake * .5; V.sy = (rnd() - .5) * shake * .5; } }
  const n = R.mod === MNUIT && R.phase < 3 ? .72 : 1; Gfx.floor(n, n, n, .55);
  const x = X(H), y = Y(H), f = R.tick / R.len;
  /* bord de l'arène = horloge : la lumière en fait le tour en une boucle */
  { const a = HX + .13, b = HY + .13, per = 4 * (a + b), d = ((R.tick + al) / R.len) * per, c = col(1, .82, .45, .85, 1), g = col(1, .82, .45, .22, 1); let u = 0; const px = [0, a, a, -a, -a, 0], py = [b, b, -b, -b, b, b];
    for (let i = 0; i < 5; i++) { const L = abs(px[i + 1] - px[i]) + abs(py[i + 1] - py[i]), q = clamp((d - u) / L, 0, 1); if (q > 0) line(px[i], py[i] * SY, lerp(px[i], px[i + 1], q), lerp(py[i], py[i + 1], q) * SY, .09, .09, c, c); if (q > 0 && q < 1) { const hx = lerp(px[i], px[i + 1], q), hy = lerp(py[i], py[i + 1], q); flat(A.glow, hx, hy, 1.1, 0, col(1, .85, .5, 1, 1)); } u += L; } }
  /* au sol */
  if (R.type === GAR && R.phase === 1) { flat(A.dash, R.hx, R.hy, 1.5, T * .3, col(.6, 1, .5, .5)); arc(R.hx, R.hy, 1.12, R.heart / 100, .08, col(.55, 1, .4, 1), col(.05, .08, .08, .6)); }
  for (const p of plate) if (p.on) { flat(p.down ? A.plate1 : A.plate0, p.x, p.y, 1, 0, WHITE); if (p.down) flat(A.glow, p.x, p.y, 2, 0, c_(GOLD, .5, 1)); else flat(A.dash, p.x, p.y, 1.12 + sin(T * 4) * .05, T * .6, col(1, .9, .6, .85)); if (R.prog > 0) arc(p.x, p.y, 1.12, R.prog, .09, c_(GOLD, 1), 0); }
  if (R.type === CHA && R.phase === 1) { const c = c_(GOLD, .5); flat(A.ring, R.sx, R.sy, R.rng, 0, c); flat(A.ring, R.dx, R.dy, R.rng, 0, col(1, 1, 1, .35)); for (let i = 0; i < 22; i++) if (R.chain[i] !== -2 && S.alive(body[i])) flat(A.ring, X(body[i]), Y(body[i]), R.rng, 0, c_(GOLD, i ? .12 : .3)); arc(R.dx, R.dy, .8, R.prog, .09, c_(GOLD, 1), col(.08, .05, .1, .5)); }
  for (const q of door) if (q.on && R.phase === 4) { flat(A.glow, q.x, q.y - .3, 2.4 + sin(T * 3) * .2, 0, q.t === BOSS ? c_(RED, .8, 1) : c_(GOLD, .7, 1)); }
  for (const h of haz) if (h.on) { const k = 1 - (h.tele - al) / h.t0, fa = h.k === 1, c = fa && G.p[PW.cica] ? GOLD : RED; flat(A.disc, h.x, h.y, h.r * k, 0, c_(c, .55)); flat(fa ? A.dash : A.ring, h.x, h.y, h.r, fa ? T : 0, c_(c, 1)); if (fa) { flat(A.spark, h.x, h.y, h.r * 1.25, .5, col(1, 1, 1, .8)); flat(A.spark, h.x, h.y, h.r * .95, 1.3, col(1, 1, 1, .7)); } }
  for (const e of foe) if (e.on && e.sp <= 0) { if (e.st === 1 && (e.t === BEL || (e.t === B2 && e.k === 1))) warnLine(e, e.t === B2 ? 7 : 5.6, e.r * .9); else if (e.t === B1 && e.st === 3) warnLine(e, 5.6, 1.3); else if (e.t === B5 && e.st === 1) warnLine(e, 6, .5); else if (e.t === B4 && e.st === 1 && e.open <= 0) { const k = clamp(1 - e.tm / 30, 0, 1), hx = e.x + cos(e.dir) * 1.1, hy = e.y + sin(e.dir) * 1.1; flat(A.disc, hx, hy, 1.5 * k, 0, c_(RED, .5)); flat(A.ring, hx, hy, 1.5, 0, c_(RED, 1)); }
    if (e.t === GAD || e.t === TOT || e.t === B1) { const r = e.r + (e.t === GAD ? .5 : .75), hw = e.t === GAD ? 1.1 : 1.3, c = col(1, .70, .45, e.stun > 0 ? .15 : .75); for (let i = 0; i < 8; i++) { const a = e.sh - hw + i / 8 * hw * 2, b = a + hw / 4; line(X(e) + cos(a) * r, (Y(e) + sin(a) * r) * SY, X(e) + cos(b) * r, (Y(e) + sin(b) * r) * SY, .06, .06, c, c); } }
    if (e.t === TIS) for (const o of foe) if (o.on && o.imm > 0) line(X(e), Y(e) * SY + .5, X(o), Y(o) * SY + .4, .06, .06, col(1, .2, .6, .8), col(1, .2, .6, .5)); }
  /* chemins à venir des échos : on peut les attendre au bon endroit */
  if (R.phase === 1) for (let i = 1; i < 8; i++) { const b = body[i]; if (!b.on || b.broken || b.n > 1 || b.mir) continue; for (let k = 1; k < 6; k++) { const q = R.tick + k * 14; if (q >= b.rec.len) break; const j = S.idx(b, q), u = b.rec.x[j], v = b.rec.y[j]; if (hypot(u - b.x, v - b.y) > .35) flat(A.dot, u, v, .10, 0, c_(EC, .75 - k * .12)); } }
  for (let i = 0; i < 22; i++) { const b = body[i]; if (!S.alive(b)) continue; const u = X(b), v = Y(b); shadow(u, v, .5); if (i) { flat(A.disc, u, v, .50, 0, c_(b.mem || b.gift ? GOLD : EC, .55 - .08 * min(3, b.n))); ribbon(b.rec, R.tick, i < 8 ? 7 : 5, b, .13, b.mem || b.gift ? GOLD : EC, .5); if (b.hp < b.max * .99 && !b.mem) arc(u, v, .52, b.hp / b.max, .045, c_(EC, 1), 0, 16); } }
  if (H.hp > 0) { ribbon(cur.r, R.tick, 11, H, .2 + .02 * G.up[1], [1, .62, .16], .95); flat(A.glow, x, y, 1.5, 0, col(1, .75, .3, .55, 1)); const lo = H.hp < H.max * .3; arc(x, y, .66, H.hp / H.max, .085, lo ? c_(RED, 1) : col(1, .80, .32, 1), col(.10, .06, .14, .65)); if (G.guard > 0) flat(A.ring, x, y, .84, 0, col(1, .95, .7, .9)); if (H.uni) flat(A.ring, x, y, 1.0 + sin(T * 12) * .06, 0, c_(EC, .9)); }
  if (G.p[PW.fil]) { let a = H; const w = G.p[PW.fil] > 2 ? .10 : .065; for (let i = 1; i < 8; i++) { const b = body[i]; if (!b.on || b.mir) continue; if (!b.broken && !a.broken) { const c = col(1, .78, .3, .95); line(X(a), Y(a) * SY + .35, X(b), Y(b) * SY + .35, w, w, c, c); line(X(a), Y(a) * SY + .35, X(b), Y(b) * SY + .35, w * 3.2, w * 3.2, c_(GOLD, .4, 1), c_(GOLD, .4, 1)); } if (G.p[PW.fil] < 2) break; a = b; } }
  for (const q of rings) if (q.t > 0) { const k = 1 - q.t / q.m; flat(q.k && q.r < 6 ? A.wave : A.ring, q.x, q.y, q.r * (1 - (1 - k) * (1 - k)), 0, c_(q.c, (1 - k) * (q.r > 6 ? .55 : .9), q.c !== INK)); q.t -= dt; }
  /* debout, du fond vers l'avant */
  for (let i = 0; i < obs.length; i++) if (obs[i].on) put(obs[i].y, 1, i);
  for (let i = 0; i < pick.length; i++) if (pick[i].on) put(pick[i].y, 2, i);
  for (let i = 0; i < foe.length; i++) if (foe[i].on) { put(Y(foe[i]), 3, i); if (foe[i].sp <= 0) shadow(X(foe[i]), Y(foe[i]), foe[i].r * 1.35); }
  for (let i = 0; i < 22; i++) if (S.alive(body[i]) && !(i === 0 && H.hp <= 0)) put(Y(body[i]) - (i ? 0 : .05), 4, i);
  if (R.type === GAR && R.phase < 3) put(R.hy, 5, 0); if (R.type === CHA && R.phase === 1) { put(R.sy, 5, 1); put(R.dy, 5, 2); } if (R.phase === 4) for (let i = 0; i < 2; i++) if (door[i].on) put(door[i].y, 5, 3 + i);
  for (let i = 1; i < no; i++) { const o = order[i]; let j = i - 1; while (j >= 0 && order[j].y < o.y) { order[j + 1] = order[j]; j--; } order[j + 1] = o; }
  const tn = CH[ch].tint, tc = col(tn[0], tn[1], tn[2], 1);
  for (let i = 0; i < no; i++) { const o = order[i];
    if (o.k === 1) { const b = obs[o.i]; spr(b.t === 0 ? A.pillar : b.t === 1 ? A.wallh : A.wallv, b.x, b.y * SY, b.t === 0 ? 1.03 : 1, 1, 0, tc, 0); }
    else if (o.k === 2) { const p = pick[o.i], yy = p.y * SY, bob = sin(T * 4 + o.i) * .07; if (p.life > 0 && p.life < 120 && (p.life >> 3 & 1)) continue;
      if (p.t === 0) { shadow(p.x, p.y, .2); spr(A.coin, p.x, yy + .2 + bob, 1, 1, 0, WHITE, 0); } else if (p.t === 1) { flat(A.glow, p.x, p.y, 1.9, 0, col(1, .95, .8, .8, 1)); flat(A.dash, p.x, p.y, .95, T, col(1, 1, .9, .9)); if (p.k > 0) arc(p.x, p.y, .95, p.k / 60, .1, c_(GOLD, 1), 0); spr(A.pearl, p.x, yy + .5 + bob, 1, 1, 0, WHITE, 0); }
      else if (p.t === 2) { flat(A.glow, p.x, p.y, 1, 0, c_(GOLD, .7, 1)); spr(A.heart, p.x, yy + .4 + bob, 1, 1, 0, WHITE, 0); } else if (p.t === 3) { flat(A.glow, p.x, p.y, 1.5, 0, c_(GOLD, .8, 1)); flat(A.ring, p.x, p.y, .8, 0, c_(GOLD, .9)); spr(W[p.k], p.x, yy + .6 + bob, .95, .95, p.k === 3 ? 0 : .5, WHITE, 0); } else spr(o.i & 1 ? A.vase1 : A.vase0, p.x, yy, 1, 1, 0, WHITE, 0); }
    else if (o.k === 3) drawFoe(foe[o.i]); else if (o.k === 4) drawBody(body[o.i]);
    else if (o.i === 0) spr(A.sprout, R.hx, R.hy * SY, 1, 1, 0, WHITE, 0); else if (o.i === 1) { spr(A.lantern1, R.sx, R.sy * SY, 1, 1, 0, tc, 0); spr(A.glow, R.sx, R.sy * SY + .72, 1.6, 1.6, 0, c_(GOLD, .7, 1)); } else if (o.i === 2) spr(R.link ? A.lantern1 : A.lantern0, R.dx, R.dy * SY, 1, 1, 0, tc, 0);
    else { const q = door[o.i - 3]; spr(A.glow, q.x, q.y * SY + .9, 1.5, 1.9, 0, q.t === BOSS ? c_(RED, 1, 1) : c_(GOLD, .9, 1)); spr(A.arch, q.x, q.y * SY, .9, .9, 0, tc, 0); } }
  /* lumières : tirs, éclairs, faisceaux */
  if (R.type === CHA && R.phase === 1) { const zap = (x0, y0, x1, y1) => { let u = x0, v = y0; const d = hypot(x1 - x0, y1 - y0), k = max(2, d / .7 | 0); for (let i = 1; i <= k; i++) { const q = i / k, j = i < k ? .16 : 0, a = x0 + (x1 - x0) * q + (rnd() - .5) * j, b = y0 + (y1 - y0) * q + (rnd() - .5) * j; line(u, v, a, b, .07, .07, col(1, .93, .7, 1), col(1, .93, .7, 1)); line(u, v, a, b, .24, .24, c_(GOLD, .5, 1), c_(GOLD, .5, 1)); u = a; v = b; } };
    for (let i = 0; i < 22; i++) { const c = R.chain[i]; if (c === -2 || !S.alive(body[i])) continue; const o = c === -1 ? null : body[c]; zap(o ? X(o) : R.sx, o ? Y(o) * SY + .5 : R.sy * SY + .72, X(body[i]), Y(body[i]) * SY + .5); } if (R.link && R.lk >= 0) zap(X(body[R.lk]), Y(body[R.lk]) * SY + .5, R.dx, R.dy * SY + .72); }
  const sg = 1 + .06 * G.up[3];
  for (const s of shot) if (s.on) { const u = X(s), v = Y(s) * SY + .30, e = s.own > 0, a = atan2(s.vy * SY, s.vx), c = e ? col(.42, .72, 1, .78) : col(1, .84, .42, 1); if (s.w === 2) { spr(A.glow, u, v, .8 * sg, .8 * sg, 0, e ? c_(EC, .5, 1) : c_(GOLD, .6, 1)); spr(A.w2, u, v, .8 * sg, .62 * sg, T * 18, e ? c_(EC, .85) : WHITE, md(e ? 1 : 0, 0)); } else { if (!e) spr(A.glow, u, v, .5, .5, 0, col(1, .6, .15, .5, 1)); spr(A.bolt, u, v, (s.w === 1 ? 1.35 : .52) * sg, (s.w === 1 ? .5 : .5) * sg, a, c, 0); } }
  const o = G.p[PW.orbe]; if (o) for (let i = 0; i < (G.fus & 8 ? 8 : 1); i++) if (S.alive(body[i])) for (let k = 0; k < o; k++) { const a = S.orbA + al * .062 + k * TAU / o + i, u = X(body[i]) + cos(a) * 1.25, v = (Y(body[i]) + sin(a) * 1.25) * SY + .35; spr(A.glow, u, v, .55, .55, 0, i ? c_(EC, .6, 1) : c_(GOLD, .7, 1)); spr(A.shard, u, v, .62, .62, a * 3, i ? c_(EC, .9) : WHITE, 0); }
  for (const b of beam) if (b.on) { const u = b.x + cos(b.a) * b.len, v = b.y + sin(b.a) * b.len; if (b.tele > 0) { const q = .35 + .3 * sin(T * 26); line(b.x, b.y * SY, u, v * SY, b.w * .55, b.w * .55, c_(RED, q), c_(RED, q)); } else { line(b.x, b.y * SY + .25, u, v * SY + .25, b.w * 1.7, b.w * 1.7, c_(RED, .75, 1), c_(RED, .75, 1)); line(b.x, b.y * SY + .25, u, v * SY + .25, b.w * .75, b.w * .75, c_(RED, 1), c_(RED, 1)); line(b.x, b.y * SY + .25, u, v * SY + .25, b.w * .28, b.w * .28, col(1, .93, .85, 1), col(1, .93, .85, 1)); } }
  for (const q of streaks) if (q.t > 0) { const k = q.t / q.m, c = c_(q.c, k, 1), d = c_(q.c, k * .7); line(q.x, q.y * SY + q.z, q.u, q.v * SY + q.z, q.w * 2.4, q.w * 2.4, c, c); line(q.x, q.y * SY + q.z, q.u, q.v * SY + q.z, q.w * .6, q.w * .6, d, d); q.t -= dt; }
  for (const p of P) if (p.t > 0) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .97; p.vy *= .97; if (p.k !== 1) { p.vz -= 13 * dt; if (p.z < .05) { p.z = .05; p.vz *= -.4; } } p.a += p.va * dt; const k = min(1, p.t / p.m * 1.6), u = p.x, v = p.y * SY + p.z * SZ; if (p.k === 1) spr(A.spark, u, v, p.s * .6 * k, p.s * .6 * k, p.a, col(p.r, p.g, p.b, 1, 1), 0); else if (p.k === 3) spr(A.coin, u, v, .7, .7, 0, WHITE, 0); else spr(A.shard, u, v, .34 * p.s, .34 * p.s, p.a, col(p.r, p.g, p.b, k), 0); }
  if (n < 1) night();
  /* balles ennemies : toujours au-dessus de tout, toujours rouges à coeur blanc */
  for (const b of orb) if (b.on) { const u = X(b), v = Y(b) * SY + .28; spr(A.glow, u, v, b.r * 3.1, b.r * 3.1, 0, c_(RED, .7, 1)); spr(A.orb, u, v, b.r * 1.45, b.r * 1.45, 0, WHITE, 0); }
  /* hors de l'arène : cadran de la boucle et voiles */
  if (mode !== 'end' && mode !== 'over') { const u = 0, v = V.h - V.oy - (dialY / V.ch) * V.h, r = .36 * V.w * 56 / V.cw * .98 + .02; dial(u, v, 28 / V.cw * V.w - .06, 1 - f); }
  if (hurtF > 0 || (H.hp < H.max * .3 && H.hp > 0 && R.phase === 1)) { hurtF = max(0, hurtF - dt * 2); const q = max(hurtF * .7, H.hp < H.max * .3 ? .28 + .12 * sin(T * 6) : 0), a = c_(RED, q), z = 0, L = -V.w / 2, r = V.w / 2, b0 = -V.oy, t0 = V.h - V.oy; quad(L, b0, L + 1.6, t0, a, z, a, z); quad(r - 1.6, b0, r, t0, z, a, z, a); quad(L, b0, r, b0 + 2, a, a, z, z); quad(L, t0 - 2, r, t0, z, z, a, a); }
  if (flash > 0) { flash -= dt * 1.4; const c = col(1, .97, .9, clamp(flash, 0, 1)); quad(-V.w / 2, -V.oy, V.w / 2, V.h - V.oy, c, c, c, c); }
  if (loopF > 0) { loopF -= dt * 3; const c = col(.75, .87, 1, clamp(loopF, 0, 1) * .16); quad(-V.w / 2, -V.oy, V.w / 2, V.h - V.oy, c, c, c, c); }
  Gfx.flush();
}
let dialY = 40;
function dial(x, y, r, f) { const n = 36; spr(A.dot, x, y, r * 1.14, r * 1.14, 0, col(.106, .122, .24, .85)); for (let i = 0; i < n; i++) { const on = i < f * n, a = PI / 2 - i / n * TAU, b = PI / 2 - (i + 1.05) / n * TAU, c = on ? col(1, .80, .40, 1) : col(1, 1, 1, .14); line(x + cos(a) * r, y + sin(a) * r, x + cos(b) * r, y + sin(b) * r, .11, .11, c, c); }
  const k = S.echoes(); for (let i = 0; i < D.nE; i++) { const px = x + (i - (D.nE - 1) / 2) * .34; spr(A.dot, px, y - r - .42, .15, .15, 0, col(.106, .122, .24, .9)); spr(A.dot, px, y - r - .42, .11, .11, 0, i < k ? c_(EC, 1) : col(1, 1, 1, .22)); } }
const NX = 14, NY = 28, dk = new Float32Array((NX + 1) * (NY + 1));
function night() {                                             // une grille de 14 x 28 : bien moins cher qu'un calcul par pixel
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = (i / NX - .5) * V.w, y = (j / NY * V.h - V.oy) / SY; let m = 99; for (let k = 0; k < 8; k++) { const b = body[k]; if (!S.alive(b)) continue; const d = hypot(X(b) - x, Y(b) - y) - (k ? 0 : 1); if (d < m) m = d; } if (R.type === CHA) m = min(m, hypot(R.sx - x, R.sy - y), hypot(R.dx - x, R.dy - y)); if (R.type === GAR) m = min(m, hypot(x, y)); dk[j * (NX + 1) + i] = clamp((m - 1.5) / 2.4, 0, 1) * .84; }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const o = j * (NX + 1) + i, a = dk[o], b = dk[o + 1], c = dk[o + NX + 1], d = dk[o + NX + 2]; if (a + b + c + d < .01) continue; quad((i / NX - .5) * V.w, j / NY * V.h - V.oy, ((i + 1) / NX - .5) * V.w, (j + 1) / NY * V.h - V.oy, col(.03, .03, .10, a), col(.03, .03, .10, b), col(.03, .03, .10, c), col(.03, .03, .10, d)); }
}

/* ===================================================================== interface en jeu */
const hud = { hp: -1, sec: -1, g: -1, o: '', b: -1, room: -1, boss: null, ph: -1 };
const txt = (id, v) => { $(id).textContent = v; };
function objective() {
  let t = '', b = 0; const Q = R.boss, n2 = R.type;
  if (R.phase === 4) { t = door[1].on ? 'Choisis une porte' : 'La porte est ouverte'; } else if (R.phase !== 1) t = '';
  else if (n2 === VAG) { t = `Vague ${max(1, R.wave)} sur ${R.waves}`; b = R.wave / R.waves; } else if (n2 === PLA) { t = R.rounds > 1 ? `Plaques ${R.round + 1} sur ${R.rounds}` : 'Plaques'; b = R.prog; } else if (n2 === LEU) { t = `Perles ${R.got} sur ${R.need}`; b = R.got / R.need; } else if (n2 === GAR) { t = `Tiens ${Math.ceil(R.time / 60)} s`; b = R.heart / 100; } else if (n2 === CHA) { t = `Chaîne ${R.round + 1} sur ${R.rounds}`; b = R.prog; } else if (n2 === CRO) { t = `Totem ${R.got + 1} sur ${R.need}`; b = R.got / R.need; } else if (n2 === ORA || n2 === VOL) { t = `${n2 === ORA ? 'Survis' : 'Il file dans'} ${Math.ceil(R.time / 60)} s`; b = R.time / (n2 === ORA ? 1920 : 1680); } else if (n2 === MIR) { t = `Regrets ${4 - R.left} sur 4`; b = 1 - R.left / 4; }
  else if (n2 === BOSS && Q) { t = BOSSN[R.bk].n; b = R.boss2 ? (max(0, Q.hp) / Q.max + max(0, R.boss2.hp) / R.boss2.max) / 2 : Q.hp / Q.max; }
  if (t !== hud.o) { hud.o = t; txt('oT', t); $('oB').parentNode.style.visibility = t && R.phase === 1 ? '' : 'hidden'; $('obj').style.visibility = t ? '' : 'hidden'; $('obj').classList.toggle('boss', n2 === BOSS && R.phase === 1); } b = round(clamp(b, 0, 1) * 100) / 100; if (b !== hud.b) { hud.b = b; $('oB').style.transform = `scaleX(${b})`; }
}
function updateHud() {
  const h = Math.ceil(H.hp); if (h !== hud.hp || hud.mx !== H.max) { hud.hp = h; hud.mx = H.max; txt('hpT', h); $('hpB').style.transform = `scaleX(${clamp(h / H.max, 0, 1)})`; $('hpB').parentNode.classList.toggle('low', h < H.max * .3); }
  const s = Math.ceil((R.len - R.tick) / 60); if (s !== hud.sec) { hud.sec = s; txt('sec', s); } const g = G.gold; if (g !== hud.g) { hud.g = g; txt('gT', g); }
  if ((R.t & 7) === 0 || R.phase !== hud.ph) objective(); if (R.phase !== hud.ph) { hud.ph = R.phase; doorsTags(); }
}
const BON = ['', 'Beaucoup d’or', 'Réparation', 'Pouvoir double'];
function doorsTags() { for (let i = 0; i < 2; i++) { const e = $('t' + i), d = door[i], on = R.phase === 4 && d.on; e.style.visibility = on ? 'visible' : 'hidden'; if (!on) continue; const b = d.t === BOSS; e.className = 'tag' + (b ? ' boss' : ''); e.innerHTML = `<b>${ico(ROOMS[d.t].i)}${b ? BOSSN[G.endless ? 0 : CH[G.ch].boss].n : ROOMS[d.t].n}</b>` + (b && G.endless ? '' : '') + (d.mod ? `<span>${MODS[d.mod].n}</span>` : '') + (d.bonus ? `<em>${BON[d.bonus]}</em>` : ''); if (b && G.endless) e.querySelector('b').lastChild.textContent = 'Gardien';
    const w = V.cw * .43, px = V.cw / 2 + d.x / V.w * V.cw - w / 2, py = V.ch - (d.y * SY + V.oy - .55) / V.h * V.ch; e.style.transform = `translate(${clamp(px, 8, V.cw - w - 8)}px,${py}px)`; } }
function roomCard() {
  const c = $('card'), b = R.type === BOSS; txt('cN', b ? BOSSN[R.bk].n : ROOMS[R.type].n); txt('cD', b ? BOSSN[R.bk].d : ROOMS[R.type].d); txt('cM', R.mod ? `${MODS[R.mod].n} : ${MODS[R.mod].d}` : ''); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); c.classList.toggle('boss', b);
  const ch = G.endless ? (G.depth / 6 | 0) % 5 : G.ch; Gfx.setFloor(ch); Snd.theme(ch, G.seed + G.room * 31 + R.type); hud.o = null; hud.key = roomKey(); $('say').classList.remove('on'); say.t = 0;
  if (b) Snd.play('growl', -4, .8, 1); if (save.tut < 1 && G.room === 0) say.q = 1; else if (save.tut < 2 && G.tut && R.type === PLA) say.q = 2; else say.q = 0; say.m = 0; app.classList.toggle('bo', b);
}
const roomKey = () => G.room + G.depth * 100 + R.type * 10000;
function tutorial(dt) {
  if (say.q && R.phase === 1 && R.t > 40) { if (say.q === 1) { tell('Glisse ton doigt n’importe où pour bouger. <b>Tu attaques tout seul.</b>', 60); say.q = 3; say.m = 0; } else if (say.q === 2) { tell('Reste sur une plaque. <b>Dans 10 secondes, ton écho la tiendra pour toi.</b>', 7); say.q = 0; } }
  if (say.q === 3) { say.m += hypot(H.x - H.px, H.y - H.py); if (say.m > 160 || R.loops) { say.q = 0; if (!R.loops) { $('say').classList.remove('on'); say.t = 0; } } }
  if (say.t > 0) { say.t -= dt; if (say.t <= 0) $('say').classList.remove('on'); }
}

/* ===================================================================== parties */
function start(c, inf) {
  endless = !!inf; sel = c; save.runs++; banked = 0; const tut = save.tut < 2 && !inf && c === 0;
  S.start({ seed: M.seed || (Date.now() ^ rnd() * 1e9) | 0, ch: c, up: save.up, mem: finaleMem(), tut, endless: inf }); acc = 0; slowT = 0; slow = 1; overT = 0; flash = 0; P.forEach(p => p.t = 0); hud.ph = -1; roomCard(); show('play'); Snd.init();
  if (save.up[5] > 4) power(true);
}
let memC = { k: -1, l: [] };
function finaleMem() { const l = save.mem.slice(-14); if (memC.n !== save.mem) { memC = { n: null, l: l.map(m => S.unpack(m.s)) }; } return memC.l; }
function bank() { save.gold += G.gold - banked; banked = G.gold; store(); }
function power(first) {
  const o = S.deal().slice(); if (o[0] < 0) { S.take(-1); return; } txt('pH', first ? 'Ton arsenal t’offre un pouvoir' : R.bonus === 3 ? 'Choisis un pouvoir double' : 'Choisis un pouvoir');
  $('pL').innerHTML = o.map((i, k) => { if (i < 0) return ''; const p = POWERS[i], l = G.p[i], up = R.bonus === 3 && !first ? 2 : 1, nl = min(p.m, l + up), f = FUS.find(f => (f.a === i && G.p[f.b]) || (f.b === i && G.p[f.a])), nw = f && !l;
    return `<button data-p="${i}" id="p${k}" class="${nw ? 'fu' : ''}"><div class="ic">${ico(p.k)}</div><b>${p.n}${p.m > 1 ? '<span class="pip">' + Array.from({ length: p.m }, (_, j) => `<i class="${j < l ? 'f' : j < nl ? 'n' : ''}"></i>`).join('') + '</span>' : ''}</b><span>${p.d[max(0, nl - 1)]}${nw ? `<em>${f.n} : ${f.d}</em>` : ''}</span></button>`; }).join('');
  $('big').classList.remove('go'); if (R.phase === 3) { hud.o = ''; $('obj').style.visibility = $('oB').parentNode.style.visibility = 'hidden'; } show('power'); Snd.few('koto', 100, 0, .4, 1); pw0 = performance.now();
}
let pw0 = 0;
$('pL').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || mode !== 'power' || performance.now() - pw0 < 320) return; const f0 = G.fus; S.take(+b.dataset.p); Snd.play('kal', 12, .6, 1); Snd.play('bowl', 7, .4, 1); show('play'); last = 0; const nf = G.fus & ~f0; if (nf) { const f = FUS[Math.log2(nf & -nf)]; big(f.n); tell(`<b>${f.n}</b> : ${f.d}`, 3.5); flash = .4; } if (R.phase === 4) hint('porte', 'Entre dans une porte. <b>Elle annonce la salle et le bonus.</b>', 4); });
function onClear() { if (G.tut) { if (G.room === 0) save.tut = max(save.tut, 1); if (R.type === PLA) save.tut = 2; } if (R.loops > 0) fallMem(0); bank(); }
const cheapest = () => { let b = -1, c = 1e9; for (let i = 0; i < 9; i++) { const u = UPS[i], l = save.up[i]; if (l < u.c.length && u.c[l] <= save.gold && u.c[l] < c) { c = u.c[l]; b = i; } } return b; };
function finish(win) {
  bank(); if (win) save.wins++; else { save.falls++; fallMem(1); } save.loops += G.loops; if (endless) save.best = max(save.best, G.depth); let nx = false; if (win && !endless && save.ch < 4 && sel === save.ch) { save.ch++; nx = true; } memC.n = null; store();
  txt('vT', win ? CH[sel].n + ' est à toi' : 'Tu t’es brisé'); txt('vS', win ? CH[min(4, sel + 1)].q : endless ? `Salle ${G.depth + 1}. Ton record : ${save.best + 1}.` : ['Tes derniers gestes sont gardés. Un jour, ils t’aideront.', 'Ce que tu as été ne se perd pas.', 'Tomber, c’est laisser un écho de plus.'][save.falls % 3]);
  $('vD').innerHTML = `<div><dt>${endless ? 'Salles' : 'Salle'}</dt><dd>${win ? NROOMS + 1 : (endless ? G.depth : G.room) + 1}${endless ? '' : ' / ' + (NROOMS + 1)}</dd></div><div><dt>Éliminés</dt><dd>${G.kills}</dd></div><div><dt>Or gagné</dt><dd>${fmt(G.gold)}</dd></div>`;
  $('vA').innerHTML = win && nx ? `Continuer<small>${CH[sel + 1].n}</small>` : 'Recommencer'; $('vA')._c = win && nx ? sel + 1 : sel; offerUp(); show('over'); Snd.hush();
}
function offerUp() { const i = cheapest(), b = $('vU'); b.hidden = i < 0; if (i < 0) return; const u = UPS[i], l = save.up[i]; b.dataset.i = i; b.innerHTML = `<div class="ic">${ico(UPI[i])}</div><div><b>${u.n}</b><span>${u.d(l + 1)}</span></div><div class="au">${ico('or')}${u.c[l]}</div>`; }
function buy(i) { const u = UPS[i], l = save.up[i]; if (l >= u.c.length || save.gold < u.c[l]) return false; save.gold -= u.c[l]; save.up[i]++; store(); Snd.play('bowl', 7 + l * 2, .5, 1); Snd.play('kal', 12 + l * 2, .6, 1); vib(25); return true; }

/* fin : les boucles gardées tournent encore, toutes ensemble */
let endI = 0, endT = 0; const endLines = () => ['Tu croyais devoir le vaincre.', 'Mais chaque pas jusqu’ici, c’est lui qui l’a fait.', save.falls ? `Tu es tombé ${save.falls} fois. Tu as recommencé ${save.falls} fois.` : 'Tu n’es jamais tombé. Il t’a toujours porté.', `${fmt(save.loops)} boucles. Aucune n’était perdue : elles sont toutes ici, autour de toi.`, 'Rien n’est effacé. Tout est recollé.', 'Merci à celui que tu étais.', 'Écho. La Boucle sans fin est ouverte.'];
function ending() { for (const p of pick) p.on = false; save.loops += G.loops; save.wins++; const first = !save.end; save.end = 1; bank(); show('end'); endI = -1; endT = .8; $('eB').hidden = true; $('eT').classList.remove('on'); Snd.theme(0, 77); }
function endStep(dt) { endT -= dt; if (endT > 0) return; const l = endLines(), e = $('eT'); if (e.classList.contains('on') && endI < l.length - 1) { e.classList.remove('on'); endT = 1.2; return; } if (endI >= l.length - 1) { $('eB').hidden = false; endT = 1e9; return; } endI++; e.textContent = l[endI]; e.classList.add('on'); endT = 3.6 + l[endI].length * .035; }

/* ===================================================================== menus */
const crew = (el, up, wide) => { const n = 2 + up[6], t = tier(up); let h = ''; const pos = [-1, 1, -2, 2, 0]; for (let i = n - 1; i >= 0; i--) { const p = pos[i], d = abs(p); h += `<img class="e" alt="" src="${PORTRAITS[t]}" style="transform:translate(${p * wide}px,${-12 - d * 9 - (p ? 0 : 34)}px) scale(${p ? 1 - d * .09 : .84});opacity:${p ? .62 - d * .13 : .3}">`; } $(el).innerHTML = h + `<img alt="Ta figurine de porcelaine" src="${PORTRAITS[t]}">`; };
function home() { show('title'); $('card').classList.remove('go'); const f = save.end && save.ch >= 4; crew('crew', save.up, min(V.cw * .19, 100)); $('hub').innerHTML = `<span>${save.end ? 'Boucle sans fin' + (save.best ? ', record : salle ' + (save.best + 1) : '') : save.falls ? 'Tes échos t’attendent' : 'Toutes les 10 secondes, tu te rejoins'}</span><span class="au">${ico('or', 'g')}${fmt(save.gold)}</span>`; $('go').innerHTML = f ? 'Jouer<small>La Boucle sans fin</small>' : `Jouer<small>${CH[save.ch].n}, ${CH[save.ch].s.toLowerCase()}</small>`; $('bU').classList.toggle('dot', cheapest() >= 0); Gfx.setFloor(f ? 4 : save.ch).then(() => { if (mode === 'title') draw(0); }); }
function sheet(k) {
  let h = ''; if (k === 'up') h = `<div id="show"></div><div class="top"><h2>Atelier</h2><span class="au">${ico('or', 'g')}${fmt(save.gold)}</span></div>` + GRP.map((g, q) => `<h3>${g}</h3>` + UPS.map((u, i) => { if (u.g !== q) return ''; const l = save.up[i], mx = l >= u.c.length; return `<button class="up ${mx ? 'max' : ''}" data-u="${i}" ${mx || save.gold < u.c[l] ? 'disabled' : ''}><div class="ic">${ico(UPI[i])}</div><div><b>${u.n}<span class="pip">${u.c.map((_, j) => `<i class="${j < l ? 'f' : ''}"></i>`).join('')}</span></b><span>${mx ? u.d(l) : u.d(l) + '<br><b style="font-size:14px;color:var(--cob)">' + u.d(l + 1) + '</b>'}</span></div><div class="au">${mx ? 'Max' : ico('or') + u.c[l]}</div></button>`; }).join('')).join('');
  if (k === 'ch') h = '<div class="top"><h2>Lieux</h2></div>' + CH.map((c, i) => `<button class="ch" data-c="${i}" ${i > save.ch ? 'disabled' : ''} style="background-image:linear-gradient(#1b1f3d55,#1b1f3d55),url(${SOLS[i]})"><b>${i > save.ch ? 'Lieu inconnu' : c.n}</b>${i > save.ch ? 'Bats le gardien précédent' : c.s + ', gardien : ' + BOSSN[c.boss].n}</button>`).join('') + `<button class="ch" data-c="9" ${save.end ? '' : 'disabled'} style="background:linear-gradient(100deg,#1b1f3d,#2a4fd0)"><b>La Boucle sans fin</b>${save.end ? 'Record : salle ' + (save.best + 1) : 'Va au bout de l’histoire pour l’ouvrir'}</button>`;
  if (k === 'opt') h = `<div class="top"><h2>Réglages</h2></div><button class="tog" data-t="snd"><span>Son</span><b>${save.snd ? 'Activé' : 'Coupé'}</b></button><button class="tog" data-t="vib"><span>Vibrations</span><b>${save.vib ? 'Activées' : 'Coupées'}</b></button><button class="tog" data-t="tut"><span>Revoir les explications</span><b>${save.tut ? 'Relancer' : 'Prêt'}</b></button>${save.end ? '<button class="tog" data-t="end"><span>Revoir la fin</span><b>Voir</b></button>' : ''}<p style="margin-top:12px;color:var(--soft);font-size:15px">La progression est gardée sur cet appareil.</p>`;
  $('sheetIn').innerHTML = h; if (k === 'up') crew('show', save.up, 62); app.dataset.sheet = k;
}
$('sheetIn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; Snd.init(); const d = b.dataset;
  if (d.u) { if (buy(+d.u)) { const y = $('sheetIn').scrollTop; sheet('up'); $('sheetIn').scrollTop = y; document.querySelector(`[data-u="${d.u}"]`).classList.add('ok'); } }
  if (d.c) { app.dataset.sheet = ''; d.c === '9' ? start(0, 1) : start(+d.c, 0); }
  if (d.t) { if (d.t === 'tut') { save.tut = 0; save.hint = {}; } else if (d.t === 'end') { app.dataset.sheet = ''; replayEnd(); return; } else save[d.t] = +!save[d.t]; Snd.set(!!save.snd); store(); sheet('opt'); if (d.t === 'vib') vib(30); }
});
function replayEnd() { const l = save.loops, w = save.wins; start(4, 0); show('end'); S.enter(BOSS, 0, 0); R.boss.on = false; R.phase = 1; S.mem = finaleMem(); G.win = true; R.fin = 4; for (const e of foe) e.on = false; let n = 0; for (const m of S.mem) { const b = body[8 + n]; b.on = true; b.rec = m; b.mem = true; b.mir = false; b.broken = false; b.n = 0; b.gift = 0; b.w = 0; n++; } S.done(); G.loops = 0; ending(); save.loops = l; save.wins = w; store(); }
const click = (id, f) => $(id).addEventListener('click', e => { Snd.init(); Snd.play('tick', 0, .5); f(e); });
click('go', () => save.end && save.ch >= 4 ? start(0, 1) : start(save.ch, 0)); click('bU', () => sheet('up')); click('bC', () => sheet('ch')); click('bO', () => sheet('opt'));
click('close', () => { app.dataset.sheet = ''; if (mode === 'title') home(); else offerUp(); }); click('vH', home); click('vW', () => sheet('up')); click('vA', () => start($('vA')._c, endless)); click('vU', () => { if (buy(+$('vU').dataset.i)) offerUp(); }); click('eB', () => { flash = 0; home(); });
function pause(p) { if (p ? mode !== 'play' : mode !== 'pause') return; last = 0; if (p) $('pI').innerHTML = POWERS.map((q, i) => G.p[i] ? `<span>${ico(q.k)}${q.n}${q.m > 1 ? ' ' + G.p[i] : ''}</span>` : '').join('') + FUS.map((f, i) => G.fus >> i & 1 ? `<span class="fus">${f.n} : ${f.d}</span>` : '').join(''); show(p ? 'pause' : 'play'); Snd.pause(p); }
click('pa', () => pause(true)); click('re', () => pause(false)); click('qu', () => { Snd.pause(false); finish(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Snd.pause(true); } else { last = 0; if (mode !== 'pause') Snd.pause(false); } });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { Gfx.size(); place(); if (mode === 'title') home(); }, 60); });
const place = () => { const r = $('sec').getBoundingClientRect(), a = app.getBoundingClientRect(); dialY = r.top - a.top + r.height / 2; doorsTags(); };
/* bouton retour Android : true = géré par le jeu */
window.goBack = () => { if (app.dataset.sheet) { $('close').click(); return true; } if (mode === 'play') { pause(true); return true; } if (mode === 'pause') { pause(false); return true; } if (mode === 'power' || mode === 'end') return true; if (mode === 'over') { home(); return true; } return false; };
addEventListener('keydown', e => { if (e.key === 'Escape') window.goBack(); });

/* ===================================================================== doigt : le héros suit le glissement, où qu'on touche */
const pad = $('pad'); let pid = null, tx = 0, ty = 0; const keys = {};
pad.addEventListener('pointerdown', e => { if (pid !== null) return; pid = e.pointerId; tx = e.clientX; ty = e.clientY; try { pad.setPointerCapture(pid); } catch (_) { } Snd.init(); e.preventDefault(); });
pad.addEventListener('pointermove', e => { if (e.pointerId !== pid || mode !== 'play') return; const k = V.w / V.cw * 1.45; input.x += (e.clientX - tx) * k; input.y -= (e.clientY - ty) * k / SY; tx = e.clientX; ty = e.clientY; });
const up = e => { if (e.pointerId === pid) pid = null; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
const KM = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', q: 'l', a: 'l', d: 'r', z: 'u', w: 'u', s: 'd' };
addEventListener('keydown', e => { const k = KM[e.key]; if (k) { keys[k] = 1; if (mode === 'play') e.preventDefault(); } }); addEventListener('keyup', e => { const k = KM[e.key]; if (k) keys[k] = 0; });

/* ===================================================================== boucle d'affichage */
const perf = { cpu: 0, n: 0, worst: 0, q: 0 }; let ema = .012, slowN = 0, chk = 0, ready = false;
function step() {
  for (let i = 0; i < 22; i++) { lx[i] = body[i].x; ly[i] = body[i].y; }
  if (M.bot) M.bot(); else { const kx = (keys.r | 0) - (keys.l | 0), ky = (keys.u | 0) - (keys.d | 0); if (kx || ky) { const l = hypot(kx, ky); input.x = kx / l; input.y = ky / l; } }
  const ph = R.phase; S.step(); events(); if (ph === 1 && R.phase === 2) onClear(); if (roomKey() !== hud.key) roomCard();
}
function tick(dt) {
  T += dt; if (slowT > 0) { slowT -= dt; if (slowT <= 0) slow = 1; }
  if (mode === 'play' || mode === 'end') {
    acc += dt * slow; let n = 0; while (acc >= DT && n++ < 5) { step(); acc -= DT; } if (n >= 5) acc = 0; al = clamp(acc / DT, 0, 1);
    if (mode === 'play') { updateHud(); tutorial(dt); if (R.phase === 3) power(false); if (G.over || (G.win && R.phase === 2)) { if (!G.over && overT <= 0) overT = 1.5; overT -= dt; if (overT <= 0) G.over ? finish(false) : R.fin === 4 ? ending() : finish(true); } } else endStep(dt);
    Snd.tick(R.tick + acc / DT, R.len, S.echoes(), R.phase === 1, R.type === BOSS && R.phase === 1);
  } else al = 1;
}
function frame(t) {
  requestAnimationFrame(frame); if (!last) { last = t; return; } const dt = min(.1, (t - last) / 1000); last = t; const c0 = M.prof ? performance.now() : 0;
  tick(dt); if (mode !== 'title') draw(mode === 'play' || mode === 'end' ? dt * (slowT > 0 ? .6 : 1) : 0);
  if (M.prof) { const c = performance.now() - c0; perf.cpu += c; perf.n++; if (c > perf.worst) perf.worst = c; }
  /* définition adaptative : si les images traînent, on dessine un peu moins de pixels */
  if (mode === 'play' && dt < .09) { ema += (dt - ema) * .04; chk += dt; if (chk > 1.2) { chk = 0; if (ema > .0195) { if (++slowN >= 2 && V.q > .56) { V.q *= .85; slowN = 0; Gfx.size(); } } else slowN = 0; } }
}
const M = window.M = { bot: null, seed: 0, prof: false, perf, save, start, home, step, draw, tick, power, sheet, show, finish, ending, replayEnd, roomCard, hud, get mode() { return mode; }, set al(v) { al = v; }, get T() { return T; } };
(async () => {
  Snd.set(!!save.snd); await Gfx.load(); place(); await Gfx.setFloor(save.end ? 4 : save.ch);
  S.start({ seed: 7, ch: 0, up: save.up }); for (let i = 0; i < 400; i++) S.step(); ev.n = 0; draw(.016);      // compile et chauffe avant d'afficher
  if (document.fonts) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  home(); ready = true; requestAnimationFrame(frame);
})().catch(e => { $('load').textContent = 'Le jeu n’a pas pu démarrer : ' + e.message; throw e; });
}
