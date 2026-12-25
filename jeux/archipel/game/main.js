'use strict';
/* Archipel Intérieur - écran, gestes, déroulé. Les règles vivent dans sim.js, l'histoire dans story.js. */
const M = (() => {
  const $ = id => document.getElementById(id), V = G.V, { N, POS } = Sim, E = Story.EMO, body = document.body;
  const KEY = 'archipel1', SLOT = { year: 'Y', free: 'L', try: 'T' }, meta = Object.assign({ Y: null, L: null, T: null, ends: [], seen: {}, mem: [], tries: {}, best: 0, snd: 1, vib: 1, tips: {}, years: 0, far: 0 }, load());
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  /* écrire coûte quelques millisecondes : on le fait juste après l'image, et tout de suite si l'appli se ferme */
  let sv = 0; const save = () => { if (!sv) sv = setTimeout(flush, 220); };
  function flush() { clearTimeout(sv); sv = 0; try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch (e) { } }
  let R = null, S = null, FC = null, undo = [], sel = -1, busy = 0, tut = 0, time = 0, drag = null, sheetOn = false, backFn = null;
  const buzz = n => { if (meta.vib && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nb = s => s.replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1');      // espaces insécables
  const chip = (k, t) => `<span class="ch" style="--k:${E[k].c}">${t || E[k].n}</span>`;
  const sg = d => (d > 0 ? '+' : '−') + Math.abs(d);
  const RGB = E.map(e => [1, 3, 5].map(i => parseInt(e.c.substr(i, 2), 16) / 255));

  /* ---------------------------------------------------------------- modèle visuel (en retard sur la simulation pendant l'animation) */
  const vz = Array.from({ length: N }, () => ({ on: 0, k: 0, i: 0, s: 1, g: 0, nx: 0, x: 0, y: 0, pop: 0, shake: 0, hit: 0, gone: 0 }));
  const fogA = new Float32Array(N).fill(1); let vl = [];
  const px = p => V.w / 2 + (POS[p][0] - 2) * Math.min(68, V.w * .186); let by0 = 200, bdy = 96, U = 34;
  let cam = 0, camT = 0; const py = p => by0 + POS[p][1] * bdy - cam;
  function layout() { const t = $('top').offsetHeight / V.s || 170, d = 150 / V.s * (innerWidth ? 1 : 1); by0 = t + 54; bdy = Math.max(62, (V.h - d - 52 - by0) / 4); U = Math.min(41, bdy * .46); }
  function sync() {
    for (let p = 0; p < N; p++) { const q = S.isl[p], v = vz[p]; if (q) { if (!v.on || v.k !== q.k) { v.x = px(p); v.y = py(p); } v.on = 1; v.k = q.k; v.i = q.i; v.s = q.s; v.g = q.g; } else v.on = 0; }
    vl = S.link.map(l => ({ a: l[0], b: l[1], t: 1 })); ahead();
  }
  function ahead() { FC = Sim.forecast(S); for (let p = 0; p < N; p++) { const q = FC.S.isl[p], o = FC.r.L.find(e => e.t === 'over' && e.p === p); vz[p].nx = o ? 99 : q ? q.i : vz[p].i; } Snd.mix(S, Run.season(R)); }

  /* ---------------------------------------------------------------- particules et nombres volants */
  const PN = 320, X = new Float32Array(PN), Y = new Float32Array(PN), VX = new Float32Array(PN), VY = new Float32Array(PN), LF = new Float32Array(PN), LM = new Float32Array(PN), SZ = new Float32Array(PN), GR = new Float32Array(PN), RT = new Float32Array(PN), CO = new Uint8Array(PN), KI = new Uint8Array(PN); let pn = 0;
  const PAL = [...RGB, [1, 1, 1], [.45, .8, .3], [1, .8, .3], [.25, .2, .25], [.95, .55, .2]], WHITE = 13, GREEN = 14, GOLD = 15, SMOKE = 16, LEAF = 17;
  const SPR = [ATLAS.dot, ATLAS.glow, ATLAS.puff, ATLAS.drop, ATLAS.leaf, ATLAS.ring];
  function part(x, y, vx, vy, life, size, c, ki, gr = 0) { const i = pn; pn = (pn + 1) % PN; X[i] = x; Y[i] = y; VX[i] = vx; VY[i] = vy; LF[i] = LM[i] = life; SZ[i] = size; CO[i] = c; KI[i] = ki; GR[i] = gr; RT[i] = Math.random() * 6; }
  const rn = (a, b) => a + Math.random() * (b - a);
  function burst(x, y, n, c, ki, sp, life, size, gr) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * rn(.3, 1); part(x, y, Math.cos(a) * v, Math.sin(a) * v * .7, life * rn(.6, 1), size * rn(.6, 1.2), c, ki, gr); } }
  const FL = Array.from({ length: 28 }, () => ({ l: 0, x: 0, y: 0, d: 0, c: 0, w: 0 })); let fn = 0;
  function fly(p, d, c, w = 0) { const f = FL[fn++ % 28], v = vz[p]; f.l = 1.25; f.x = px(p) + rn(-10, 10); f.y = py(p) - 26 - 14 * (v.st = ((v.st || 0) + 1) % 3); f.d = d; f.c = c; f.w = w; }
  const GN = [...'0123456789'].map((_, i) => ATLAS['n' + i]), PLUS = ATLAS.n10, MINUS = ATLAS.n11, QUEST = ATLAS.n12, ARROW = ATLAS.n13, BANG = ATLAS.n14;
  function num(v, x, y, sz, c, sign) {     // texte dessiné dans l'atlas : aucun élément de page ne bouge
    v = Math.round(v); let w = 0; const n = Math.abs(v), t = n > 9, a = GN[n / 10 | 0], b = GN[n % 10], s = sign ? v < 0 ? MINUS : PLUS : null, k = .86;
    const W = g => (g.x1 - g.x0) * sz * k; w = (s ? W(s) : 0) + (t ? W(a) : 0) + W(b); let q = x - w / 2;
    if (s) { G.spr(s, q + W(s) / 2, y, sz, sz, 0, c, 0); q += W(s); } if (t) { G.spr(a, q + W(a) / 2, y, sz, sz, 0, c, 0); q += W(a); } G.spr(b, q + W(b) / 2, y, sz, sz, 0, c, 0);
  }

  /* ---------------------------------------------------------------- dessin */
  const SKY = [[.09, .45, .52, .72, .82, .76, 1, .64, .44, 1, .90, .70], [.25, .28, .47, .56, .47, .60, .93, .67, .60, 1, .80, .70], [.26, .50, .70, .58, .76, .86, .90, .93, .95, 1, .97, .92], [.30, .47, .48, .56, .68, .62, .86, .84, .66, .98, .96, .84], [.04, .48, .76, .55, .84, .90, 1, .87, .58, 1, .96, .76]];
  const sky = new Float32Array(SKY[0]); let season = 0, amb = 0;
  const IS = Array.from({ length: 10 }, (_, k) => [null, ATLAS['i' + k + 1], ATLAS['i' + k + 2], ATLAS['i' + k + 3]]), VI = [ATLAS.v0, ATLAS.v1, ATLAS.v2], TE = [0, 1, 2, 3, 4].map(i => ATLAS['t' + i]), CL = [ATLAS.c0, ATLAS.c1, ATLAS.c2];
  const bob = p => Math.sin(time * .9 + p * 1.7) * 2.2;
  const ax = p => vz[p].x, ay = p => vz[p].y + bob(p);
  function ribbon(kind, x0, y0, x1, y1, k, al, gh) {
    const c = RGB[k] || [1, 1, 1], C = G.col;
    if (kind === 'c') {                                        // cascade : part du bord, tombe, éclabousse
      const sx = x0 + Math.sign(x1 - x0) * U * .55, sy = y0 + U * .42, ex = x1 - Math.sign(x1 - x0) * U * .1, ey = y1 - U * .12, K = 12, m = .30, col = G.raw(c[0] * .55 + .22, c[1] * .55 + .25, c[2] * .55 + .30, al * .95);
      let a = sx, b = sy, an = 0, bn = 1, s = 0; for (let i = 1; i <= K; i++) { const t = i / K, nx = sx + (ex - sx) * (1 - (1 - t) ** 2), ny = sy + (ey - sy) * (t * m + (1 - m) * t * t), dx = nx - a, dy = ny - b, l = Math.hypot(dx, dy) || 1, n1 = -dy / l, n2 = dx / l; if (i === 1) { an = n1; bn = n2; } G.seg(a, b, an, bn, nx, ny, n1, n2, s, s + l, 5.5 + t * 1.5, 5.8 + t * 1.6, col, gh ? 3 : 0); a = nx; b = ny; an = n1; bn = n2; s += l; }
      if (!gh && Math.random() < .10) part(ex + rn(-6, 6), ey, rn(-14, 14), rn(-26, -8), .5, 2.2, k < 10 ? k : WHITE, 0, 90);
    } else if (kind === 'v') {                                 // vent : trois filets qui montent en boucle
      const col = G.raw(c[0] * .5 + .5, c[1] * .5 + .5, c[2] * .5 + .5, al); for (let j = -1; j < 2; j++) {
        let a = 0, b = 0, an = 0, bn = 0, s = j * 31, K = 14; for (let i = 0; i <= K; i++) { const t = i / K, u = Math.sin(t * 3.1416), nx = x0 + (x1 - x0) * t + (y1 - y0) * .16 * u * (j * .7 + .5) * Math.sign(x1 - x0) + Math.sin(t * 7 + time * 1.6 + j * 2) * 3 * u, ny = y0 - U * .35 + (y1 + U * .5 - y0 + U * .35) * t + j * 5 * u; if (i) { const dx = nx - a, dy = ny - b, l = Math.hypot(dx, dy) || 1, n1 = -dy / l, n2 = dx / l; if (i === 1) { an = n1; bn = n2; } G.seg(a, b, an, bn, nx, ny, n1, n2, s, s + l, 2.6, 2.6, col, gh ? 3 : 1); an = n1; bn = n2; s += l; } a = nx; b = ny; }
      }
    } else {                                                   // pont : cordes et planches
      const l = Math.sign(x1 - x0), sx = x0 + l * U * .72, ex = x1 - l * U * .72, K = 8; let a = sx, b = y0 - 1; const rope = G.raw(.36, .22, .12, al);
      for (let i = 1; i <= K; i++) { const t = i / K, nx = sx + (ex - sx) * t, ny = y0 + (y1 - y0) * t + Math.sin(t * 3.1416) * 8 - 1; for (const o of [-9, 7]) G.seg(a, b + o - (o < 0 ? 5 : 0), 0, 1, nx, ny + o - (o < 0 ? 5 : 0), 0, 1, 0, 1, .9, .9, gh ? G.raw(1, 1, 1, al) : rope, gh ? 3 : 2); if (!gh) G.spr(ATLAS.plank, (a + nx) / 2, (b + ny) / 2, 34, 34, (ny - b) / (nx - a), G.raw(al, al, al, al), 0); a = nx; b = ny; }
      if (!gh) { const t = (time * .45) % 1, z = Math.sin(t * 3.1416) * 8; dot(sx + (ex - sx) * t, y0 + (y1 - y0) * t + z - 4, 3, k, al); }
    }
  }
  const dot = (x, y, r, k, a) => { const c = PAL[k] || PAL[WHITE]; G.spr(ATLAS.dot, x, y, r, r, 0, G.col(c[0], c[1], c[2], a), 0); };
  const W1 = G.raw(1, 1, 1, 1), DK = G.raw(.05 * .8, .16 * .8, .19 * .8, .8);
  function gauge(p, v) {
    const x = ax(p), y = v.y + U * .98 + v.s * 3 + bob(p) * .4, c = RGB[v.k], cp = Sim.CAP[v.s], w = 50, h = 10, x0 = x - 20, n = v.nx, over = n > cp;
    G.pill(x0 - 4, y - h / 2, w + 4, h, DK); const f = Math.min(1, v.i / cp), g = Math.min(1, n / cp);
    if (g > f && !busy) G.pill(x0, y - 3, Math.max(6, (w - 3) * g), 6, G.col(1, 1, 1, .62)); if (f > 0) G.pill(x0, y - 3, Math.max(6, (w - 3) * f), 6, G.raw(c[0] * .85 + .15, c[1] * .85 + .15, c[2] * .85 + .15, 1));
    if (g < f && !busy) G.pill(x0 + (w - 3) * g, y - 3, Math.max(5, (w - 3) * (f - g)), 6, G.col(0, .08, .1, .55));
    G.rect(x0 + (w - 3) * 3 / cp - .5, y - 5, 1.1, 10, G.col(1, 1, 1, .8));
    if (v.s < 3) { const a = Sim.GROW[v.s], b = Sim.GROW[v.s + 1], t = Math.min(1, Math.max(0, (v.g - (v.s > 1 ? a : 0)) / (b - (v.s > 1 ? a : 0)))); if (t > 0) G.pill(x0, y + 6, Math.max(3, (w - 3) * t), 3, G.raw(.55, .95, .40, 1)); }
    dot(x0 - 8, y, 11.5, WHITE, 1); dot(x0 - 8, y, 10, v.k, 1); num(v.i, x0 - 8, y, 17, W1);
    if (n !== v.i && !busy) { if (over) G.spr(BANG, x0 + w + 7, y, 19, 19, 0, G.raw(1, .25, .1, 1), 0); else { dot(x0 + w + 9, y, 8.5, WHITE, .95); num(n, x0 + w + 9, y, 13, n > v.i ? n >= cp - 1 ? G.raw(.85, .16, .05, 1) : G.raw(.06, .42, .30, 1) : n < 3 ? G.raw(.85, .16, .05, 1) : G.raw(.12, .30, .48, 1)); } }
  }
  const order = POS.map((_, p) => p);
  function draw(dt) {
    cam += (camT - cam) * Math.min(1, dt * 8); const A = SKY[season], e = 1 - Math.exp(-dt * 1.6); for (let i = 0; i < 12; i++) sky[i] += (A[i] - sky[i]) * e;
    G.sky(sky, time, season === 1 ? .95 : .7);
    // lointains
    for (let i = 0; i < 5; i++) { const x = (i * 97 + time * (1.2 + i * .3)) % (V.w + 120) - 60, y = V.h * (.22 + .15 * i) + Math.sin(time * .3 + i) * 4; G.spr(TE[i], x, y, 15 + i * 2, 15 + i * 2, 0, G.col(sky[6] * .75, sky[7] * .8, sky[8] * .9, .34), 1); }
    if (S && body.dataset.m !== 'load') board(dt);
    ambient(dt); parts(dt); G.flush(); G.ribs(time);
  }
  function board(dt) {
    const home = body.dataset.m === 'home';
    G.flush();
    for (let p = 0; p < N; p++) {                              // places libres et nuages
      const x = px(p), y = py(p); fogA[p] += ((S.fog[p] && !vz[p].on ? 1 : 0) - fogA[p]) * Math.min(1, dt * 4);
      if (!vz[p].on && fogA[p] < .97 && !home) { const t = drag && drag.move && drag.to === p ? 1 : .72; G.spr(TE[S.ter[p]], x, y + bob(p), 32, 32, 0, G.raw(t, t, t, t), 0); if (drag && drag.a >= 0 && !S.fog[p] && Sim.NEAR[drag.a].includes(p)) G.spr(ATLAS.ring, x, y + 4, 30, 18, 0, G.col(1, 1, 1, .55), 0); }
    }
    for (let i = vl.length - 1; i >= 0; i--) {
      const l = vl[i]; if (l.burn) { l.t -= dt * 1.4; if (Math.random() < .5) { const t = Math.random(); part(ax(l.a) + (ax(l.b) - ax(l.a)) * t, ay(l.a) + (ay(l.b) - ay(l.a)) * t, rn(-8, 8), rn(-34, -10), .7, rn(4, 9), 0, 1); } if (l.t <= 0) { vl.splice(i, 1); continue; } }
      const A = vz[l.a], kd = Sim.kind(l.a, l.b); if (!A.on || !vz[l.b].on) continue; ribbon(kd, ax(l.a), ay(l.a), ax(l.b), ay(l.b), A.k, l.t * (A.i < 3 && A.k < 10 ? .32 : 1), 0);
    }
    if (drag && drag.a >= 0 && drag.on) { const x = drag.to >= 0 ? px(drag.to) : drag.x, y = drag.to >= 0 ? py(drag.to) : drag.y; if (!drag.move) ribbon(drag.to >= 0 ? Sim.kind(drag.a, drag.to) : y > ay(drag.a) + 20 ? 'c' : y < ay(drag.a) - 20 ? 'v' : 'p', ax(drag.a), ay(drag.a), x, y, vz[drag.a].k, drag.bad ? .35 : .95, drag.cut || drag.to < 0 ? 1 : 0); }
    G.flush(); G.ribs(time);
    for (const p of order) {
      const v = vz[p]; if (!v.on) continue; const tx = px(p), ty = py(p), k = Math.min(1, dt * 7); v.x += (tx - v.x) * k; v.y += (ty - v.y) * k; v.pop = Math.max(0, v.pop - dt * 1.7); v.shake = Math.max(0, v.shake - dt); v.hit = Math.max(0, v.hit - dt * 1.8);
      const cp = v.k > 9 ? 99 : Sim.CAP[v.s], near = v.k < 10 && v.i >= cp - 1, sh = v.shake > 0 ? Math.sin(time * 60) * 4 * v.shake : near && !home ? Math.sin(time * 38 + p) * .8 : 0, z = U * (1 + Math.sin(v.pop * 9) * v.pop * .28) * (home ? 1.12 : 1), x = v.x + sh, y = ay(p) + v.hit * 7, gr = v.k > 9 ? 0 : v.i <= 0 ? 1 : v.i < 3 ? .55 : 0, al = v.k < 10 && v.i <= 0 ? .75 : 1;
      if (near && !home) G.spr(ATLAS.glow, x, y, 60 + Math.sin(time * 6) * 6, 48, 0, G.col(1, .25, .1, .55, 1), 0);
      if (p === sel || drag && drag.a === p) G.spr(ATLAS.ring, x, y + 3, 54, 34, 0, W1, 0);
      if (drag && drag.on && drag.a !== p && Sim.NEAR[drag.a].includes(p)) G.spr(ATLAS.ring, x, y + 3, drag.to === p ? 60 : 50, drag.to === p ? 38 : 31, 0, G.col(1, .85, .3, drag.to === p ? 1 : .6), 0);
      if (v.k === 0 && v.i >= 3) G.spr(ATLAS.glow, x, y - 6, 52, 44, 0, G.col(1, .4, .1, .28 + .1 * Math.sin(time * 3), 1), 0);
      if (v.k === 3 && v.i >= 3) G.spr(ATLAS.glow, x, y - 14, 58, 50, 0, G.col(1, .85, .4, .26, 1), 0);
      G.spr(v.k > 9 ? VI[v.k - 10] : IS[v.k][v.s], x, y, z, z, 0, G.raw(al, al, al, al), gr);
      if (v.k === 2 && v.i >= 3 && FC && !home) { const a = Math.sin(time * .8) * .9; G.spr(ATLAS.glow, x + 4 + Math.sin(a) * 26, y - U * 1.15, 40, 9, Math.sin(time * .8) * .25, G.col(1, .92, .6, .5, 1), 0); }
      if (Math.random() < dt * 2.2 && v.i >= 3) live(v.k, x, y);
    }
    if (!home) for (const p of order) if (vz[p].on && vz[p].k < 10) gauge(p, vz[p]);
    for (let p = 0; p < N; p++) if (fogA[p] > .02) { const a = fogA[p] * (home ? .75 : .94), x = px(p) + Math.sin(time * .35 + p * 2) * 5, y = py(p) + 6 + bob(p); G.spr(CL[p % 3], x, y, 34 + 5 * (1 - a), 34 + 5 * (1 - a), 0, G.raw(a, a * .985, a * .97, a), 0); if (!home) G.spr(QUEST, x, y - 1, 20, 20, 0, G.col(.32, .45, .52, a * .6), 0); }
    for (const f of FL) if (f.l > 0) { f.l -= dt; f.y -= dt * 17; const a = Math.min(1, f.l * 2.5), z = 26 + 8 * Math.max(0, f.l - 1), c = PAL[f.c]; G.pill(f.x - 21, f.y - 11, 42, 22, G.col(1, 1, 1, a * .95)); num(f.d, f.x, f.y, z * .8, G.col(c[0] * .82, c[1] * .74, c[2] * .8, a), 1); }
    if (tut && hand) { const t = (time * .55) % 1, u = Math.min(1, t * 1.4), x = px(hand[0]) + (px(hand[1]) - px(hand[0])) * u, y = py(hand[0]) + (py(hand[1]) - py(hand[0])) * u; if (!drag) { G.spr(ATLAS.ring, x, y, 20, 20, 0, W1, 0); dot(x, y, 12, WHITE, .9); } }
  }
  function live(k, x, y) {                                     // chaque île respire à sa façon
    if (k === 0) { part(x - 5, y - U * 1.2, rn(-4, 4), rn(-22, -12), 1.5, rn(7, 12), SMOKE, 2); part(x + rn(-16, 16), y, rn(-5, 5), rn(-40, -20), .8, 1.8, GOLD, 0); } else if (k === 1) part(x + rn(-14, 18), y - 26, 0, 40, .6, 2.2, 1, 3, 30);
    else if (k === 2) part(x + rn(-24, 24), y + rn(0, 14), rn(-6, 6), -4, 2, rn(12, 18), 2, 2); else if (k === 3) part(x + rn(-20, 20), y - 14, rn(-8, 8), rn(-26, -12), 1.2, 2.4, GOLD, 1); else if (k === 5) part(x - 2, y - U * 1.3, rn(-6, 6), rn(-24, -14), 1.3, rn(8, 12), WHITE, 2); else if (k === 6) part(x + 20, y - 8, rn(20, 40), rn(-30, -10), .7, 2, 6, 0, 60);
    else if (k === 7) part(x - 18, y - 18, rn(-4, 8), rn(8, 16), 1.8, 9, LEAF, 4); else if (k === 8) part(x + rn(-20, 20), y, rn(-4, 4), -14, 1.4, 2, GREEN, 0); else if (k === 9) part(x + 2, y - 26, rn(4, 12), rn(6, 14), 2, 7, 9, 4); else if (k === 12) part(x + rn(-14, 14), y - 10, rn(-20, 20), rn(-50, -30), .9, 3, [3, 5, 9][Math.random() * 3 | 0], 0, 90);
  }
  function ambient(dt) {
    amb += dt; const r = [.42, .5, .07, .03, .4][season]; if (amb < r) return; amb = 0; const x = rn(-20, V.w + 20);
    if (season === 0) part(-10, rn(0, V.h * .8), rn(30, 60), rn(4, 18), 7, rn(9, 14), LEAF, 4); else if (season === 1) part(-40, rn(V.h * .2, V.h), rn(12, 22), 0, 16, rn(40, 80), WHITE, 2); else if (season === 2) part(x, -6, rn(-8, 8), rn(26, 48), 14, rn(1.4, 2.8), WHITE, 0); else if (season === 3) part(x, -10, -18, 430, 1.9, 3, 1, 3); else part(x, V.h + 5, rn(-5, 9), rn(-22, -10), 12, rn(1.6, 3), GOLD, 1);
  }
  function parts(dt) {
    for (let i = 0; i < PN; i++) { if (LF[i] <= 0) continue; LF[i] -= dt; VY[i] += GR[i] * dt; X[i] += VX[i] * dt; Y[i] += VY[i] * dt; if (LF[i] <= 0 || Y[i] > V.h + 40) { LF[i] = 0; continue; }
      const t = LF[i] / LM[i], k = KI[i], a = Math.min(1, t * 2.2) * Math.min(1, (1 - t) * 9), c = PAL[CO[i]], z = SZ[i]; if (k === 4) { RT[i] += dt * 1.5; G.spr(SPR[4], X[i], Y[i], z * 2.2, z * 2.2 * Math.cos(RT[i] * 1.3), RT[i] * .4, G.col(c[0], c[1], c[2], a), 0); } else if (k === 3) G.spr(SPR[3], X[i], Y[i], z * .8, z * 2.6, 0, G.col(.85, .93, 1, a * .7), 0); else if (k === 5) { const q = z * (1.6 - t); G.spr(SPR[5], X[i], Y[i], q, q * .62, 0, G.col(c[0], c[1], c[2], t), 0); } else { const q = k === 2 ? z * (1.7 - t * .7) : z; G.spr(SPR[k], X[i], Y[i], q, q, 0, G.col(c[0], c[1], c[2], k === 2 ? a * .4 : a, k === 1), 0); } }
  }

  /* ---------------------------------------------------------------- interface de jeu */
  let sayT = 0; function say(t, cls = '', dur = 0) { const e = $('say'); clearTimeout(sayT); if (!t) { e.classList.remove('on'); return; } e.innerHTML = nb(t); e.className = 'on ' + cls; if (dur) sayT = setTimeout(() => e.classList.remove('on'), dur); }
  const fxTxt = fx => Object.keys(fx || {}).filter(k => Sim.at(S, +k) >= 0).map(k => chip(+k, E[k].n + ' ' + sg(fx[k]))).join(' ');
  function hud() {
    const C = R.C; $('chn').textContent = C.n; $('wk').textContent = (R.mode === 'free' ? `Semaine ${S.week + 1}` : `Semaine ${Math.min(S.len, S.week + 1)} sur ${S.len}`) + (S.rule ? ' · ' + Story.RULES[S.rule].n : '');
    let b = ''; for (let i = 0; i < S.bmax; i++) b += `<u class="${i < S.breath ? 'on' : ''}"></u>`; $('br').lastElementChild.innerHTML = b; $('br').className = S.breath < 4 ? 'low' : '';
    const g = C.goal || C, gl = $('gl'); if (R.mode === 'free') gl.innerHTML = `Score ${R.score || 0}<em>Record ${meta.best}</em>`; else { const v = Math.min(g.m, g.f(S)); gl.className = v >= g.m ? 'ok' : ''; gl.innerHTML = `${esc(g.n)}<em>${esc(g.live ? g.live(S) : v + ' / ' + g.m)}</em>`; }
    const hz = Sim.horizon(S); let c = ''; for (let i = 0; i < 3; i++) { const w = S.week + i, e = S.wx[w], sc = C.sc && C.sc[w]; if (R.mode !== 'free' && w >= S.len) { c += '<div><small>Fin du chapitre</small></div>'; continue; } const see = e && (e.sure || i < hz) || !e && i < hz, h = i ? (i === 1 ? 'Ensuite' : 'Plus tard') : 'Cette semaine'; c += `<div><small>${h}</small>` + (see ? e ? `<b>${esc(e.t)}</b><small>${i ? Object.keys(e.fx || {}).filter(k => Sim.at(S, +k) >= 0).map(k => chip(+k, sg(e.fx[k]))).join(' ') : fxTxt(e.fx)}</small>` : i || !sc ? '<b>Rien de prévu</b>' : '' : '<b>?</b>' + (i ? '' : '<small>La Peur ne guette plus.</small>')) + (sc ? `<b>${i ? '' : 'Puis : '}${esc(sc.t)}</b>` : '') + '</div>'; } $('cal').innerHTML = c;
    let a = ''; for (let i = 0; i < Math.max(S.acts, S.a0 || 0); i++) a += `<u class="${i < S.acts ? '' : 'no'}"></u>`; $('ac').innerHTML = a + `<span>${S.acts ? S.acts + ' geste' + (S.acts > 1 ? 's' : '') : 'Plus de geste'}</span>`; $('un').style.visibility = undo.length ? '' : 'hidden';
    card();
  }
  const NAME = { c: 'cascade', v: 'vent', p: 'pont' };
  function reason(e, S0) {
    const o = e.f !== undefined && S0.isl[e.f] ? E[S0.isl[e.f].k].a : '', q = S0.isl[e.p]; const de = o.startsWith('la ') || o.startsWith('l’') ? 'de ' + o : o.startsWith('le ') ? 'du ' + o.slice(3) : '';
    if (e.t === 'wx') { const w = S0.wx[S0.week]; return w ? w.t : 'La vie'; } if (e.t === 'drain') return 'Sa cascade l’emporte'; if (e.t === 'over') return 'Débordement';
    if (NAME[e.w]) return (e.w === 'c' ? 'Cascade ' : e.w === 'v' ? 'Vent ' : 'Pont ') + de; 
    return { nature: q && q.k === 0 ? 'Monte toute seule' : q && q.k === 3 ? 'S’use avec le temps' : q && q.k === 2 ? 'La vie a frappé' : q && q.k === 1 ? (S0.rule === 'sec' ? 'Sécheresse' : 'Le chagrin revient') : 'Loin de ses parents', soleil: 'Clairière', source: 'Source', garde: 'Retenue par la Nostalgie', ennui: 'L’Ennui la grignote', jalousie: 'La Jalousie', inonde: 'Inondée', eblouit: 'Éblouie' }[e.w] || '';
  }
  function card() {
    const q = sel >= 0 && S.isl[sel]; body.classList.toggle('sel', !!q && !busy); if (!q || busy) { camT = 0; return; } const e = E[q.k], c = Sim.cap(q), L = FC.r.L.filter(x => x.p === sel && (x.d && ['wx', 'flow', 'drain', 'self'].includes(x.t))), Gw = FC.r.L.filter(x => x.p === sel && x.t === 'grow').reduce((a, x) => a + x.d, 0), n = FC.S.isl[sel], ov = FC.r.L.some(x => x.t === 'over' && x.p === sel);
    const lk = S.link.map((l, i) => [l, i]).filter(([l]) => l.includes(sel)).map(([l, i]) => { const o = l[0] === sel ? l[1] : l[0], k = Sim.kind(l[0], l[1]); return `<button data-cut="${i}">Couper : ${NAME[k]} ${k === 'p' ? 'avec' : l[0] === sel ? 'vers' : 'depuis'} ${esc(E[S.isl[o].k].a)}</button>`; }).join('');
    const mix = q.k > 3 && q.k < 10 ? `Née de : ${e.mix}. Pâlit si elle n’est plus reliée à l’un des deux.` : '';
    $('card').style.setProperty('--k', q.k === 3 ? '#a86f00' : e.c);
    $('card').innerHTML = `<div class="hd"><div><h3>${esc(e.n)}</h3><small>${esc(e.lieu)}${q.k < 10 ? ` · ${q.i} sur ${c}` : ` · repart dans ${q.t} sem.`}</small></div><button class="x" aria-label="Fermer">✕</button></div><p>${esc(e.r)}</p>` + (q.k < 10 ? `<p><small>${e.don ? 'Vive (3 et plus) : ' + esc(e.don) + '. ' : ''}${e.trop ? 'Au-delà de ' + c + ' : ' + esc(e.trop.charAt(0).toLowerCase() + e.trop.slice(1)) : ''}${mix}</small></p><ul><li><span>La semaine prochaine</span><b>${q.i} → ${ov ? 'déborde' : n ? n.i : 0}</b></li>${L.map(x => `<li><span>${esc(reason(x, S))}</span><b>${sg(x.d)}</b></li>`).join('')}${Gw ? `<li><span>Pousse</span><b>+${Gw} (${Math.min(q.g, 99)}${q.s < 3 ? ' sur ' + Sim.GROW[q.s + 1] : ''})</b></li>` : ''}${FC.blind ? '<li><span>Événement inconnu</span><b>?</b></li>' : ''}</ul>` : '') + `<div class="lk">${lk}</div>` + (q.k < 10 ? `<div class="r"><button data-care="-1" ${S.care && S.acts ? '' : 'disabled'}>Apaiser −2</button><button data-care="1" ${S.care && S.acts ? '' : 'disabled'}>Nourrir +2</button></div><small>${S.care ? `${S.care} attention${S.care > 1 ? 's' : ''} possible${S.care > 1 ? 's' : ''} cette semaine (1 geste)` : 'Attention de la semaine déjà donnée'}</small>` : '');
    camT = Math.max(0, py(sel) + cam + U + 26 - $('dock').getBoundingClientRect().top / V.s);
  }
  $('card').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.classList.contains('x')) { pick(-1); return; } if (b.dataset.cut) { const l = S.link[+b.dataset.cut]; act({ t: 'cut', a: l[0], b: l[1] }); } if (b.dataset.care) act({ t: 'care', p: sel, d: +b.dataset.care }); });
  function pick(p) { sel = p; card(); say(''); if (p >= 0) Snd.play('bois', 60 + p, .3); }

  const EFF = ['la chauffe', 'la fait pousser', 'la retient au-dessus de 5', 'la relève si elle est sous 5', 'la protège des coups', 'la soulage si elle va déborder', 'lui ajoute 1', 'l’empêche de tomber sous 3', 'la fait pousser', 'la ramène vers 5', '', '', ''];
  function linkText(a, b) {
    const k = Sim.kind(a, b), A = S.isl[a], B = S.isl[b], q = k === 'c' ? S.rule === 'gel' ? 1 : S.rule === 'crue' ? 3 : 2 : k === 'v' ? (S.rule === 'vent' ? 2 : 1) + (S.ter[a] === 4 ? 1 : 0) : 1;
    let t = k === 'c' ? `<b>Cascade</b> : porte ${q}${S.rule === 'gel' ? ', gelée : ne vide rien' : ', et vide ' + E[A.k].a + ' d’autant'}.` : k === 'v' ? `<b>Vent</b> : porte ${q}, sans rien vider.` : '<b>Pont</b> : porte 1 dans les deux sens.';
    let e = EFF[A.k]; if (A.k === 0 && B.k === 1) e = 'l’assèche'; if (A.k === 1 && B.k === 0) e = 'la refroidit et la fait pousser'; if (A.k === 3 && B.k === 2) e = 'la fait fuir'; if (A.k === 3 && B.k === 1) e = 'la relève et la fait pousser';
    if (B.k > 9) e = 'peut aider l’île errante à repartir'; const cap = s => s.charAt(0).toUpperCase() + s.slice(1); if (e) t += ` ${cap(E[A.k].a)} ${e}.`; return t;
  }
  const NO = { gestes: 'Plus de geste cette semaine.', soin: 'Une seule attention par semaine.', loin: 'Trop loin : relie des îles voisines.', plein: 'Quatre liens au plus par île.', nuage: 'Il y a un nuage. Touche-le pour le dissiper.', deja: 'Ce lien existe déjà.', interdit: 'Ce type de lien est interdit dans ce défi.', rien: '' };
  function act(a) {
    if (busy) return; const no = Sim.can(S, a); if (no) { if (NO[no]) say(NO[no], '', 1900); buzz(20); Snd.play('tic', 40, .5); return; }
    if (a.t === 'see') undo = []; else undo.push(JSON.stringify(S)); S.a0 = Math.max(S.a0 || 0, S.acts); const r = Sim.act(S, a), c = p => [px(p), py(p)];
    if (a.t === 'link') { Snd.play(r.kind === 'c' ? 'eau' : r.kind === 'v' ? 'souffle' : 'bois', r.kind === 'p' ? 52 : 57, .5, 1); if (r.kind === 'p') setTimeout(() => Snd.play('bois', 57, .5, 1), 90); burst(...c(a.b), 10, S.isl[a.a].k, 0, 60, .6, 2.6, 60); say(linkText(a.a, a.b), '', 4200); }
    if (a.t === 'cut') { Snd.play('papier', 50, .7); say('Lien coupé. C’est gratuit.', '', 1500); }
    if (a.t === 'care') { vz[a.p].pop = 1; Snd.play('harpe', Snd.note(a.d > 0 ? 9 : 4), .4, 1); burst(...c(a.p), 12, a.d > 0 ? GOLD : WHITE, 1, 45, .9, 5); fly(a.p, 2 * a.d, S.isl[a.p].k); }
    if (a.t === 'move') { Snd.play('souffle', 52, .5, 1); if (sel === a.a) sel = -1; vz[a.b].x = vz[a.a].x; vz[a.b].y = vz[a.a].y; vz[a.b].k = S.isl[a.b].k; vz[a.b].on = 1; say(r.lost ? `Île déplacée. ${r.lost} lien${r.lost > 1 ? 's' : ''} rompu${r.lost > 1 ? 's' : ''}.` : 'Île déplacée.', '', 1900); }
    if (a.t === 'see') { Snd.play('souffle', 62, .5, 1); Snd.play('harpe', Snd.note(11), .3, 1); burst(...c(a.p), 14, WHITE, 2, 50, 1.2, 16); memory(r); }
    buzz(8); save(); sync(); hud(); if (tut) tuto(a);
  }
  function memory(r) {
    const t = Story.TER[r.ter]; let s = t ? `<b>${t[0]}.</b> ${t[1]}` : 'Une place libre.';
    if (r.mem) { let i = Story.MEM.findIndex((_, i) => !meta.mem.includes(i)); if (i < 0) i = Math.random() * Story.MEM.length | 0; else meta.mem.push(i); s = `<b>Souvenir.</b> ${esc(Story.MEM[i])} <b>Souffle +1</b>` + (t ? `<br>${s}` : ''); }
    say(s, r.mem ? 'maud' : '', r.mem ? 7500 : 4000);
  }

  /* gestes tactiles : toucher = regarder ; glisser d'une île à l'autre = relier ; vers une place libre = déplacer */
  const pad = $('pad'), hit = (x, y, all) => { let b = -1, d = 44; for (let p = 0; p < N; p++) { if (!all && !S.isl[p]) continue; const q = Math.hypot(x - px(p), (y - py(p)) * .9); if (q < d) { d = q; b = p; } } return b; };
  pad.addEventListener('pointerdown', e => { Snd.init(); if (body.dataset.m !== 'play' || drag) return; if (busy) { fast = 1; return; } const x = e.clientX / V.s, y = e.clientY / V.s; drag = { a: hit(x, y), x, y, x0: x, y0: y, to: -1, on: 0, id: e.pointerId, spot: hit(x, y, 1) }; try { pad.setPointerCapture(e.pointerId); } catch (e) { } });
  pad.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX / V.s; drag.y = e.clientY / V.s; if (!drag.on && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 12) { drag.on = 1; if (sel >= 0) pick(-1); } if (!drag.on || drag.a < 0) return;
    const t = hit(drag.x, drag.y, 1), to = t === drag.a ? -1 : t; if (to === drag.to) return; drag.to = to; drag.move = drag.cut = 0; drag.bad = ''; for (let p = 0; p < N; p++) vz[p].nx = FC.S.isl[p] ? FC.S.isl[p].i : 0; ahead(); if (to < 0) { say(''); return; }
    Snd.play('tic', 57 + to, .3); buzz(6); const a = drag.a; let A;
    if (S.isl[to]) { const i = Sim.linkOf(S, a, to); drag.cut = i >= 0 && (S.link[i][0] === a || Sim.kind(a, to) === 'p') ? 1 : 0; A = drag.cut ? { t: 'cut', a, b: to } : { t: 'link', a, b: to }; } else { A = { t: 'move', a, b: to }; drag.move = 1; }
    drag.A = A; const no = Sim.can(S, A); drag.bad = no; if (no) { say(NO[no] || ''); return; }
    const C = Sim.clone(S); Sim.act(C, A); const f = Sim.forecast(C); if (!drag.move) for (let p = 0; p < N; p++) { const o = f.r.L.find(e => e.t === 'over' && e.p === p); if (vz[p].on && f.S.isl[p]) vz[p].nx = o ? 99 : f.S.isl[p].i; }
    say(drag.cut ? 'Relâche pour couper ce lien (gratuit).' : drag.move ? `Déplacer ${E[S.isl[a].k].a} ici.${Story.TER[S.ter[to]] ? ' ' + Story.TER[S.ter[to]][1] : ''}` : linkText(a, to));
  });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (e.type === 'pointercancel') { ahead(); say(''); return; } if (!d.on) { if (d.a >= 0) pick(d.a === sel ? -1 : d.a); else if (d.spot >= 0 && S.fog[d.spot]) act({ t: 'see', p: d.spot }); else { pick(-1); if (d.spot >= 0) { const t = Story.TER[S.ter[d.spot]]; say(t ? `<b>${t[0]}.</b> ${t[1]}` : 'Une place libre. Glisse une île ici pour la déplacer.', '', 2600); } } return; } if (d.a >= 0 && d.to >= 0) { if (d.bad) { say(NO[d.bad] || '', '', 1900); ahead(); } else act(d.A); } else { ahead(); say(''); } };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);

  /* ---------------------------------------------------------------- la semaine passe : on rejoue le journal de la simulation */
  let Q = [], qt = 0, fast = 0, after = null;
  const at = (t, f) => Q.push([t, f]);
  function next() {
    if (busy) return; Snd.init(); const wx = S.wx[S.week], S0 = { isl: Sim.clone(S.isl), link: S.link.slice() }; pick(-1); busy = 1; fast = 0; undo = []; body.classList.add('busy'); S.a0 = 0; tut = tut === 3 ? 0 : tut; if (hand) hand = null;
    const o = Run.step(R), L = o.r.L; R.st = o.end === 'stop' ? 'stop' : o.scene ? 'scene' : o.end ? 'end' : 'plan'; R.last = L.slice(0, 60).map(e => [e.t, e.p, e.d]); for (const e of L) if (e.t === 'see' && e.d) R.memo = 1; save();
    let t = .15; Q = []; qt = 0; const by = (...a) => L.filter(e => a.includes(e.t)), val = e => { vz[e.p].i = Math.max(0, vz[e.p].i + e.d); fly(e.p, e.d, vz[e.p].k < 10 ? vz[e.p].k : WHITE); };
    if (wx && wx.t) { at(t, () => { say(`<b>${esc(wx.t)}.</b> ${esc(wx.x)}`, 'maud'); Snd.play('papier', 50, .8); }); t += .7; for (const e of by('wx')) { at(t, () => { const v = vz[e.p]; v.hit = 1; v.shake = .4; val(e); burst(px(e.p), py(e.p) - 10, 14, v.k, 0, 90, .7, 3, 120); part(px(e.p), py(e.p), 0, 0, .7, 34, WHITE, 5); Snd.play('tambour', 60, .8, 1); buzz(25); }); t += .4; } t += Math.min(1.9, wx.x.length * .018); at(t, () => say('')); }
    for (const w of ['c', 'v', 'p']) { const l = L.filter(e => e.w === w && ['drain', 'flow', 'grow', 'leave'].includes(e.t)); if (!l.length) continue; at(t, () => { for (const k of S0.link) if (Sim.kind(k[0], k[1]) === w && S0.isl[k[0]].i >= 3) for (let i = 0; i < 6; i++) { const a = px(k[0]), b = py(k[0]), d = .55; part(a + rn(-6, 6), b + rn(-6, 6), (px(k[1]) - a) / d * rn(.85, 1.1), (py(k[1]) - b) / d * rn(.85, 1.1), d, 4, Math.min(12, S0.isl[k[0]].k), 1); } Snd.play(w === 'c' ? 'eau' : w === 'v' ? 'souffle' : 'marimba', 57, .4, 1); }); t += .38; for (const e of l) { at(t, () => { if (e.t === 'grow') { vz[e.p].g += e.d; burst(px(e.p), py(e.p) - 6, 7, GREEN, 0, 34, .8, 2.6, -20); Snd.play('harpe', Snd.note(7 + e.d), .14, 1); } else if (e.d) { val(e); Snd.play('marimba', Snd.note(e.d > 0 ? 9 : 5), .2, 1); } }); t += .1; } t += .34; }
    const se = by('self').concat(L.filter(e => e.t === 'flow' && !NAME[e.w] || e.t === 'grow' && e.w === 'source')); for (const e of se) { at(t, () => { if (e.t === 'grow') vz[e.p].g += e.d; else val(e); }); t += .07; } if (se.length) t += .3;
    for (const e of by('stage')) { at(t, () => { const v = vz[e.p]; v.s = e.d; v.pop = 1.2; burst(px(e.p), py(e.p), 26, GOLD, 1, 80, 1.1, 6); part(px(e.p), py(e.p), 0, 0, 1, 50, GOLD, 5); [7, 9, 11, 14].forEach((n, i) => setTimeout(() => Snd.play('marimba', Snd.note(n), .4, 1), i * 80)); say(`<b>${E[v.k].n}</b> : l’île a grandi. Elle peut contenir ${Sim.CAP[e.d]}.`, '', 2000); buzz(15); }); t += .8; }
    for (const e of by('burn')) { at(t, () => { const l = vl.find(l => !l.burn && (l.a === e.p && l.b === e.f || l.b === e.p && l.a === e.f)); if (l) l.burn = 1; Snd.play('feu', 57, .7, 1); say(e.w === 'vide' ? 'Sans la Peur, plus personne ne surveille : un lien a cédé.' : 'La Colère est brûlante : un lien brûle.', '', 2000); }); t += .55; }
    for (const e of by('over')) { at(t, () => { const v = vz[e.p], k = v.k; v.shake = 1.2; v.i = o.r.S1 ? 0 : Math.max(0, Sim.CAP[v.s] - 2); burst(px(e.p), py(e.p) - 12, 44, k, k === 0 ? 1 : 0, 170, 1.2, k === 0 ? 8 : 4, 150); part(px(e.p), py(e.p), 0, 0, .9, 70, k, 5); Snd.play('tambour', 50, 1, 1); Snd.play(k === 0 ? 'feu' : 'eau', 45, .9, 1); say(`<b>${E[k].n} déborde.</b> ${esc(E[k].trop || '')} Souffle −2.`, '', 2600); buzz([40, 30, 60]); }); t += 1.5; }
    for (const e of by('out')) { at(t, () => { const v = vz[e.p]; v.shake = .5; Snd.play('verre', 45, .5, 1); say(`<b>${E[v.k].n} s’est éteinte.</b> ${v.k === 2 ? 'Plus de garde-fou : la Colère s’emballe, les liens lâchent. Souffle −2.' : 'Il manque quelque chose. Souffle −1.'}`, '', 2200); }); t += .9; }
    for (const e of by('born')) { at(t, () => { sync(); for (const p of [e.p, ...e.f]) vz[p].pop = 1.2; burst(px(e.p), py(e.p), 40, e.d, 1, 90, 1.6, 7); part(px(e.p), py(e.p), 0, 0, 1.2, 60, e.d, 5); [0, 2, 4, 7, 9].forEach((n, i) => setTimeout(() => Snd.play('harpe', Snd.note(n + 7), .45, 1), i * 110)); }); t += 1; }
    for (const e of by('noplace')) at(t, () => say(`<b>${E[e.d].n}</b> voudrait naître, mais il n’y a pas de place : dissipe un nuage voisin.`, 'tip', 3000)), t += 1.2;
    for (const e of by('gone')) { at(t, () => { burst(px(e.p), py(e.p), 22, WHITE, 2, 60, 1.3, 14); vz[e.p].on = 0; say(e.w ? `${E[e.d].n} s’en va, le cœur plus léger. Souffle +2.` : `${E[e.d].n} s’en va.`, '', 2000); Snd.play('souffle', 62, .5, 1); }); t += .8; }
    at(t, () => sync()); if (o.doing && !o.end) { at(t + .05, () => { if (!o.scene) say((o.doing.k >= 0 ? chip(o.doing.k) + '<br>' : '') + esc(o.doing.t), 'maud', 6500); }); } t += .25;
    after = () => { busy = 0; body.classList.remove('busy'); hud(); route(o); }; at(t + .05, null); api.dur += t; api.weeks++;
  }
  function runQ(dt) { if (!busy || !Q.length) return; qt += dt * (fast > 1 ? fast : fast ? 3.5 : 1); while (Q.length && Q[0][0] <= qt) { const f = Q.shift()[1]; if (f) f(); if (!Q.length) { const a = after; after = null; if (a) a(); } } }

  /* ---------------------------------------------------------------- feuilles plein écran */
  const TINT = ['#2b7f84', '#5c5a80', '#4c84a8', '#4f7d74', '#1b83ae'];
  function sheet(o) {
    sheetOn = true; backFn = o.back || null; Snd.hush(1); const h = $('sh'); $('sheet').style.setProperty('--bg', TINT[season]); h.innerHTML = nb((o.art ? `<div class="im"><img src="${SCENES[o.art]}" alt=""></div>` : '') + `<div class="bx">${o.k ? `<small>${o.k}</small>` : ''}<h2>${o.h}</h2>${o.x || ''}</div><div class="op"></div>`);
    const w = h.lastElementChild; o.b.forEach(b => { const e = document.createElement('button'); e.className = b.c || ''; e.innerHTML = nb(b.t + (b.s ? `<small>${b.s}</small>` : '')); e.onclick = () => { Snd.init(); if (b.no) { buzz(15); return; } Snd.play('bois', 57, .4); b.f(); }; w.append(e); }); for (const c of h.querySelectorAll('[data-i]')) icon(c); $('sheet').scrollTop = 0; $('sheet').classList.add('on');
  }
  function shut() { sheetOn = false; backFn = null; Snd.hush(0); $('sheet').classList.remove('on'); }
  const atl = new Image(); atl.src = ATLAS_SRC;
  function icon(c) { const [k, s] = c.dataset.i.split('.'), A = ATLAS[k > 9 ? 'v' + (k - 10) : 'i' + k + s], x = c.getContext('2d'), z = c.width / 3.5, go = () => x.drawImage(atl, A.u0 * 2048, A.v0 * 1024, (A.u1 - A.u0) * 2048, (A.v1 - A.v0) * 1024, c.width / 2 + A.x0 * z, c.height / 2 + A.y0 * z, (A.x1 - A.x0) * z, (A.y1 - A.y0) * z); atl.complete ? go() : atl.addEventListener('load', go); }
  const ic = (k, s = 1, z = 152) => `<canvas data-i="${k}.${s}" width="${z}" height="${z}"></canvas>`, P = a => (Array.isArray(a) ? a : [a]).map(t => `<p>${esc(t)}</p>`).join('');

  function play() { body.dataset.m = 'play'; body.classList.remove('sel'); busy = 0; body.classList.remove('busy'); Q = []; sel = -1; undo = []; S = R.S; season = Run.season(R); shut(); sync(); hud(); layout(); }
  const own = () => { meta[SLOT[R.mode]] = R; };
  function start(r) { R = r; Run.open(R); R.st = 'intro'; own(); save(); play(); route(); }
  function route(o) {                                          // l'état sauvegardé suffit à savoir quel écran montrer
    const C = R.C;
    if (R.st === 'intro') { const g = C.goal || C, year = R.mode === 'year'; sheet({ art: year ? C.art : null, k: year ? C.d : 'Défi', h: esc(C.n), x: (year ? P(C.intro) : '') + `<div class="why"><b>${year ? 'Objectif' : 'But'} : </b>${esc(year ? g.t : C.t)}</div>` + (C.rule ? `<div class="why"><b>${Story.RULES[C.rule].n} : </b>${Story.RULES[C.rule].t}</div>` : ''), b: [{ t: R.ch && year ? 'Continuer' : 'Commencer', c: 'go', f: () => { R.st = 'plan'; save(); shut(); if (year && !R.ch) { tut = 1; tuto(); } else fresh(); } }] }); return; }
    if (R.st === 'stop') { if (R.mode !== 'year') return over(); sheet({ art: 'cartons', k: 'Plus de souffle', h: 'Maud s’arrête', x: P(['Volets mi-clos, téléphone dans un tiroir. Ce n’est pas la fin : c’est une semaine blanche.']) + `<div class="why">${esc(cause())}</div>`, b: [{ t: 'Reprendre doucement', s: 'Une semaine passe, les îles se calment, le souffle revient à 6.', c: 'go', f: () => { Run.rest(R); R.st = S.week >= S.len ? 'end' : 'plan'; save(); shut(); sync(); hud(); if (R.st === 'end') route(); } }, { t: 'Recommencer ce chapitre', s: 'Le ciel et les événements restent les mêmes.', f: redo }] }); return; }
    if (R.st === 'scene') { const sc = Run.sceneAt(R); if (sc) return scene(sc); R.st = 'plan'; }
    if (R.st === 'end') return R.mode === 'year' ? chapEnd() : over();
    if (R.st === 'fin') return finale();
    if (R.gift) return gift(); fresh();
  }
  const COND = m => m[2] > 0 ? `Il faudrait ${chip(m[0], E[m[0]].n + ' à ' + m[1])}` : `Il faudrait ${chip(m[0], E[m[0]].n + ' à ' + m[1] + ' au plus')}`;
  function scene(sc) {
    const l = Run.options(R, sc), hot = l[0].force; sheet({ art: sc.art, k: 'Semaine ' + S.week, h: esc(sc.t), x: P(sc.x) + (hot !== undefined ? `<div class="why">${chip(hot)} est au bord de déborder. Maud ne choisit pas.</div>` : ''), b: l.map(q => ({ t: esc(q.o.b), c: q.force !== undefined ? 'hot' : q.ok ? '' : 'no', no: !q.ok, s: q.ok ? Object.keys(q.o.need || {}).map(k => chip(+k, 'grâce à ' + E[k].a)).join(' ') : q.miss.map(COND).join(' · '), f: () => {
      const sb = S.isl.map(x => x && x.i), d = Run.choose(R, sc, q.i); R.st = S.week >= S.len || S.dead ? 'end' : 'plan'; save(); Snd.play('piano', Snd.note(4), .4, 1); Snd.play('piano', Snd.note(8), .3, 1);
      const who = { L: 'Lucie', K: 'Karim', M: 'L’atelier', E: 'Émile' }, rl = Object.keys(q.o.rel || {}).map(k => `${who[k]} ${q.o.rel[k] > 0 ? 'se rapproche' : 's’éloigne'}`).join(' · ');
      sheet({ art: sc.art, k: esc(sc.t), h: esc(q.o.b), x: P(q.o.r) + (d.length || rl ? `<div class="why">${d.map(([p, v]) => chip(S.isl[p].k, E[S.isl[p].k].n + ' ' + sg(v))).join(' ')}${d.length && rl ? '<br>' : ''}${rl}</div>` : ''), b: [{ t: 'Continuer', c: 'go', f: () => { shut(); sync(); hud(); if (R.st === 'end') route(); else fresh(); } }] });
    } })) }); Snd.play('corde', Snd.note(0), .4, 1);
  }
  const cause = () => { const c = S.cnt; return c.over > c.out ? `Ce chapitre : ${c.over} débordement${c.over > 1 ? 's' : ''}, chacun coûte 2 de souffle. Une cascade vide une île trop pleine, la Peur et la Tendresse la retiennent.` : c.out ? `Ce chapitre : ${c.out} semaine${c.out > 1 ? 's' : ''} avec une émotion éteinte. Chacune coûte du souffle, surtout la Peur.` : 'Sans Joie vive, chaque semaine coûte 1 de souffle.'; };
  function redo() { const b = meta.back; if (!b) return; R = Run.relink(JSON.parse(b)); R.tot.stop++; own(); save(); play(); route(); }
  function chapEnd() {
    if (!R.res) { R.res = Run.close(R); save(); } const q = R.res, C = R.C, last = R.ch === 4;
    sheet({ art: C.art, k: C.d, h: q.ok ? 'Objectif atteint' : 'Objectif manqué', x: P(q.ok ? C.win : C.lose) + `<div class="why">${esc(C.goal.t)}</div>` + (last ? '' : `<p><b>Un objet accompagne Maud pour la suite.</b>${q.ok ? '' : ' Deux choix au lieu de trois.'}</p>`), b: last ? [{ t: 'La fin de l’année', c: 'go', f: () => { R.st = 'fin'; save(); finale(); } }] : [...q.of.map(p => ({ t: Story.PERK[p][0], s: Story.PERK[p][1], f: () => { R.perk.push(p); R.res = null; R.ch++; meta.far = Math.max(meta.far, R.ch); Run.open(R); R.st = 'intro'; meta.back = JSON.stringify(R); save(); play(); route(); } })), ...(q.ok ? [] : [{ t: 'Recommencer ce chapitre', f: redo }])] });
  }
  function finale() {
    const e = Run.ending(R), nw = !meta.ends.includes(e.id); if (nw) meta.ends.push(e.id); if (!R.done) { R.done = 1; meta.years++; } meta.far = 5; save(); const top = S.isl.filter(q => q && q.k < 10).sort((a, b) => b.s * 20 + b.i - a.s * 20 - a.i).slice(0, 2), low = [0, 1, 2, 3].filter(k => Sim.lvl(S, k) < 3);
    sheet({ art: e.art, k: 'Un an plus tard', h: esc(e.n), x: P(e.x) + P(['L', 'K', 'M', 'E'].map(k => Story.EPI[k](R))) + `<div class="why"><b>Ton archipel.</b> Les plus grandes îles : ${top.map(q => chip(q.k)).join(' et ')}.${low.length ? ' Presque éteinte : ' + low.map(k => chip(k)).join(', ') + '.' : ' Les quatre premières émotions sont vives.'} Objectifs : ${R.tot.goals} sur 5. Fins trouvées : ${meta.ends.length} sur ${Story.END.length}.</div>`, b: [{ t: 'Accueil', c: 'go', f: () => { meta.Y = null; meta.back = null; save(); home(); } }, { t: 'Relire l’année', f: () => journal(finale) }] });
  }
  function over() {
    const fr = R.mode === 'free', ok = !fr && R.st !== 'stop' && Run.goal(R); if (ok) meta.tries[R.ch] = 1; if (fr) meta.best = Math.max(meta.best, R.score || 0); meta[SLOT[R.mode]] = null; save(); const m = R.mode, c = R.ch;
    sheet({ k: fr ? 'Mode libre' : 'Défi', h: fr ? `${S.week} semaines` : ok ? 'Défi réussi' : 'Pas cette fois', x: (fr ? P(`Score ${R.score || 0}, record ${meta.best}.`) : P(R.C.t)) + (ok ? '' : `<div class="why">${esc(cause())}</div>`), b: [{ t: ok ? 'Refaire' : 'Réessayer', c: 'go', f: () => m === 'free' ? free() : trial(c) }, { t: 'Accueil', f: home }] });
  }
  function gift() { R.gift = 0; const l = Object.keys(Story.PERK).filter(p => !R.perk.includes(p)).sort(() => Math.random() - .5).slice(0, 3); if (!l.length) return; sheet({ k: 'Seize semaines de plus', h: 'Un objet', x: P('Choisis ce que tu gardes.'), b: l.map(p => ({ t: Story.PERK[p][0], s: Story.PERK[p][1], f: () => { R.perk.push(p); S.perk = R.perk; if (p === 'carnet') { S.bmax = 16; S.breath += 4; } save(); shut(); hud(); } })) }); }
  /* première apparition d'une émotion : on la présente, une à la fois */
  function fresh() {
    if (tut || busy) return; const q = S.isl.find(q => q && !meta.seen[q.k]); if (!q) { hint(); return; } meta.seen[q.k] = 1; save(); const e = E[q.k], ex = q.k === 0 || q.k === 2 || q.k > 3; if (!ex) return fresh();
    sheet({ k: q.k > 9 ? 'Une île errante passe' : q.k > 3 ? 'Une émotion est née' : 'Une île apparaît', h: esc(e.n), x: `<div class="cen">${ic(q.k, 1, 420)}</div>` + P(e.r) + (e.don ? `<div class="why"><b>Vive, elle offre : </b>${esc(e.don)}</div>` : '') + (e.trop ? `<div class="why"><b>Si elle déborde : </b>${esc(e.trop)}</div>` : '') + (e.mix ? `<div class="why"><b>Née de : </b>${esc(e.mix)}. Garde-la reliée à l’une des deux.</div>` : ''), b: [{ t: 'Continuer', c: 'go', f: () => { shut(); fresh(); } }] });
  }
  /* conseils : une phrase, une seule fois, au moment où elle sert */
  function hint() {
    if (R.mode !== 'year') return; const T = meta.tips, tip = (k, t) => { if (T[k]) return false; T[k] = 1; save(); setTimeout(() => !busy && !sheetOn && say(t, 'tip', 7500), 900); return true; }, w = S.week;
    if (Sim.at(S, 0) >= 0 && Sim.lvl(S, 0) >= Sim.cap(Sim.get(S, 0)) - 1 && tip('hot', 'La Colère va brûler ses liens. Une cascade la vide, la Tristesse la refroidit.')) return;
    if (S.isl.some(q => q && q.k < 4 && q.i < 3) && tip('low', 'Une île sous 3 pâlit : elle ne donne plus rien et ses liens dorment. Touche-la pour savoir pourquoi.')) return;
    if (w === 1 && !R.ch && tip('why', 'Touche une île pour voir ce qui va la faire monter ou descendre.')) return; if (w >= 2 && tip('fog', 'Touche un nuage : il cache une place, parfois un souvenir.')) return; if (w >= 3 && tip('mix', 'Deux îles vives reliées trois semaines de suite font naître une nouvelle émotion.')) return;
    if (w >= 4 && tip('move', 'Tu peux aussi faire glisser une île vers une place libre voisine ou lointaine.')) return;
    const n = R.C.sc && [0, 1, 2].map(i => S.week + i).find(i => R.C.sc[i]); if (n !== undefined && n !== null && tip('scene', 'Une scène de vie approche. Ce que Maud pourra dire dépendra des îles vives ce jour-là.')) return;
  }
  let hand = null;
  function tuto(a) {
    const t = Sim.at(S, 1), j = Sim.at(S, 3); if (tut === 1 && !a) { hand = [t, j]; say('La Tristesse est en haut, la Joie en bas. Fais glisser ton doigt de l’une à l’autre.', 'tip'); return; }
    if (tut === 1 && a && a.t === 'link') { tut = 2; hand = null; say(linkText(a.a, a.b) + ' À droite de chaque île : ce qu’elle vaudra la semaine prochaine. Passe la semaine quand tu veux.', 'tip'); tut = 3; } else if (tut === 1) tuto();
  }

  /* ---------------------------------------------------------------- accueil, carnet, réglages */
  function home() {
    shut(); body.classList.remove('sel', 'busy'); busy = 0; Q = []; tut = 0; hand = null; say(''); if (meta.Y) { R = meta.Y; if (!R.C) Run.relink(R); S = R.S; season = Run.season(R); } else { R = Run.year(5); Run.open(R); S = R.S; [[2, 1], [0, 11], [8, 7], [9, 10]].forEach(([k, p]) => { if (!S.isl[p]) Sim.put(S, k, p, 5); }); S.isl.forEach(q => q && (q.s = 3)); S.link = [[1, 4], [4, 6], [6, 11], [7, 4]].filter(l => S.isl[l[0]] && S.isl[l[1]]); season = 0; }
    $('hG').textContent = meta.Y ? 'Reprendre : ' + Story.CH[Math.min(4, R.ch)].n : meta.years ? 'Revivre l’année autrement' : 'Commencer l’année'; $('hT').disabled = $('hF').disabled = meta.far < 1 && !meta.years; cam = camT = 0; by0 = Math.max(V.h * .33, 258); bdy = Math.max(26, (V.h - 268 - by0) / 4); U = Math.min(37, 16 + bdy * .32); sync(); body.dataset.m = 'home'; for (const v of vz) if (v.on) v.x = px(vz.indexOf(v)), v.y = py(vz.indexOf(v));
  }
  function begin() { const r = Run.year(Math.random() * 1e9 | 0); start(r); meta.back = JSON.stringify(R); save(); }
  $('hG').onclick = () => { Snd.init(); Snd.play('bois', 57, .5); if (meta.Y) go(meta.Y); else begin(); };
  function go(r) { R = r; if (!R.C) Run.relink(R); play(); route(); }
  const trial = i => { start(Run.trial(i, Math.random() * 1e9 | 0)); }, free = () => { R = Run.free(Math.random() * 1e9 | 0); R.st = 'plan'; own(); save(); play(); say('Les saisons changent toutes les huit semaines. Tiens le plus longtemps possible.', 'tip', 5000); };
  const back = { t: 'Retour', c: 'go', f: () => home() };
  $('hT').onclick = () => { Snd.init(); sheet({ back: home, k: `${Object.keys(meta.tries).length} réussis sur ${Story.TRY.length}`, h: 'Défis', x: P('Une seule règle change à chaque fois.'), b: [...(meta.T ? [{ t: 'Reprendre : ' + esc(Story.TRY[meta.T.ch].n), c: 'go', f: () => go(meta.T) }] : []), ...Story.TRY.map((t, i) => ({ t: (meta.tries[i] ? '✓ ' : '') + esc(t.n), s: esc(t.t), f: () => trial(i) })), back] }); };
  $('hF').onclick = () => { Snd.init(); if (!meta.L) return free(); sheet({ back: home, h: 'Mode libre', x: P(`Une partie est en cours, semaine ${meta.L.S.week + 1}.`), b: [{ t: 'Reprendre', c: 'go', f: () => go(meta.L) }, { t: 'Nouvelle partie', f: free }, { t: 'Retour', f: home }] }); };
  function carnet() { sheet({ back: home, h: 'Carnet', x: P(`Fins : ${meta.ends.length} sur ${Story.END.length}. Souvenirs : ${meta.mem.length} sur ${Story.MEM.length}.`), b: [{ t: 'Les émotions', s: 'Ce que fait chaque île', f: codex }, { t: 'L’année de Maud', s: 'Ce qu’elle a dit et fait', f: () => journal(carnet) }, { t: 'Souvenirs', f: () => sheet({ back: carnet, h: 'Souvenirs', x: meta.mem.length ? P(meta.mem.map(i => Story.MEM[i])) : P('Ils sont cachés dans les nuages.'), b: [{ t: 'Retour', c: 'go', f: carnet }] }) }, { t: 'Fins', f: () => sheet({ back: carnet, h: 'Fins', x: Story.END.map(e => meta.ends.includes(e.id) ? `<h3>${esc(e.n)}</h3>${P(e.x[0])}` : '<h3>…</h3>').join(''), b: [{ t: 'Retour', c: 'go', f: carnet }] }) }, back] }); }
  function codex() { sheet({ back: carnet, h: 'Les émotions', x: E.slice(0, 13).map((e, k) => meta.seen[k] ? `<div class="li">${ic(k, k > 9 ? 1 : 2)}<div><h3>${esc(e.n)}</h3><p>${esc(e.r)}</p></div></div>` : `<div class="li off"><div><h3>${e.mix ? esc(e.mix) : 'Pas encore rencontrée'}</h3><p>${e.mix ? 'Que donnent-elles ensemble ?' : ''}</p></div></div>`).join(''), b: [{ t: 'Retour', c: 'go', f: carnet }] }); }
  function journal(ret) { const Y = meta.Y && meta.Y.log.length ? meta.Y : null; sheet({ back: ret, h: 'L’année de Maud', x: Y ? Y.log.map(l => `<small>${esc(Story.CH[l.c].n)}, semaine ${l.w}</small><h3>${esc(l.t)}</h3><p><b>${esc(l.b)}.</b> ${esc(l.r)}</p>`).join('') : P('Rien encore. Elle vient d’arriver.'), b: [{ t: 'Retour', c: 'go', f: ret }] }); }
  $('hC').onclick = () => { Snd.init(); carnet(); };
  function opts(ret) { sheet({ back: ret, h: 'Réglages', x: P('La partie est sauvegardée à chaque geste.') + '<small>Rendus Blender, sons synthétisés. Polices Fraunces et Atkinson Hyperlegible, licence OFL.</small>', b: [{ t: 'Son : ' + (meta.snd ? 'oui' : 'non'), f: () => { meta.snd ^= 1; Snd.set(!!meta.snd); save(); opts(ret); } }, { t: 'Vibrations : ' + (meta.vib ? 'oui' : 'non'), f: () => { meta.vib ^= 1; save(); buzz(20); opts(ret); } }, ...(meta.Y && ret === home ? [{ t: 'Effacer l’année en cours', f: () => sheet({ back: () => opts(ret), h: 'Effacer cette année ?', x: P('Les fins, souvenirs et défis restent dans le carnet.'), b: [{ t: 'Effacer', f: () => { meta.Y = null; save(); home(); } }, { t: 'Garder', c: 'go', f: () => opts(ret) }] }) }] : []), { t: 'Retour', c: 'go', f: ret }] }); }
  $('hS').onclick = () => { Snd.init(); opts(home); };
  const resume = () => { shut(); hud(); };
  function menu() { if (busy) return; const g = R.C.goal || R.C; sheet({ back: resume, k: 'Pause', h: esc(R.C.n), x: (g.t ? `<div class="why"><b>Objectif : </b>${esc(g.t)}</div>` : '') + (S.rule ? `<div class="why"><b>${Story.RULES[S.rule].n} : </b>${Story.RULES[S.rule].t}</div>` : '') + `<div class="why"><b>Descendre</b> fait une cascade : forte, vide l’île. <b>Monter</b> fait un vent : léger, gratuit. <b>À plat</b>, un pont : dans les deux sens.</div>` + (R.perk.length ? `<div class="why">${R.perk.map(p => `<b>${Story.PERK[p][0]} : </b>${Story.PERK[p][1]}`).join('<br>')}</div>` : ''), b: [{ t: 'Continuer', c: 'go', f: resume }, { t: 'Les émotions', f: () => { const c = carnet; codex(); backFn = menu; $('sh').querySelector('.go').onclick = menu; } }, ...(R.mode === 'year' && meta.back ? [{ t: 'Recommencer ce chapitre', f: redo }] : []), { t: 'Réglages', f: () => opts(menu) }, { t: 'Accueil', s: 'La partie est gardée.', f: home }] }); }
  $('mn').onclick = menu; $('gl').onclick = menu; $('go').onclick = next; $('un').onclick = () => { if (!undo.length || busy) return; const s = JSON.parse(undo.pop()); R.S = S = s; save(); Snd.play('papier', 57, .5); sel = -1; sync(); hud(); say('Geste annulé.', '', 1200); };
  window.goBack = () => { if (sheetOn) { if (backFn) backFn(); return true; } if (body.dataset.m === 'play') { if (sel >= 0) pick(-1); else menu(); return true; } return false; };

  /* ---------------------------------------------------------------- boucle */
  let last = 0, acc = 0, cnt = 0, slow = 0, perf = { n: 0, cpu: 0, worst: 0 };
  function adapt(dt) { if (dt > .2) return; acc += dt; if (++cnt < 90) return; const m = acc / cnt; acc = cnt = 0; if (m > .0195) { if (++slow >= 2 && V.q > .56) { V.q *= .84; slow = 0; G.size(); } } else slow = 0; }
  function frame(t) {
    requestAnimationFrame(frame); let dt = Math.min(.25, (t - last) / 1000 || 0); last = t; if (G.lost || document.hidden) return; const a = M.prof ? performance.now() : 0; adapt(dt); if (dt > .05) dt = .05;
    time += dt; runQ(dt); if (!sheetOn || M.force) draw(dt); Snd.tick();                 // une feuille opaque couvre tout : inutile de dessiner dessous
    if (a) { const c = performance.now() - a; perf.n++; perf.cpu += c; perf.worst = Math.max(perf.worst, c); }
  }
  addEventListener('resize', () => { G.size(); if (body.dataset.m === 'play') { layout(); } else if (body.dataset.m === 'home') home(); });
  document.addEventListener('visibilitychange', () => { Snd.pause(document.hidden); flush(); last = performance.now(); }); addEventListener('pagehide', flush); addEventListener('contextmenu', e => e.preventDefault());
  G.load().then(() => { Snd.set(!!meta.snd); home(); requestAnimationFrame(frame); });
  const api = { meta, perf, V, next, act, start, begin, trial, free, route, play, home, pick, save, sheet, get R() { return R; }, get S() { return S; }, get busy() { return busy; }, set fast(v) { fast = v; }, px, py, prof: false, dur: 0, weeks: 0,  force: false, hud, sync, flush, menu, carnet, codex };
  return api;
})();
