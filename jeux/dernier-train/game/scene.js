'use strict';
/* Mise en scene : dessine l'etat du jeu (Core) sans jamais le modifier. */
const X = (() => {
  const { V, spr, box, rgba } = G, A = ATLAS, { sin, cos, min, max, abs, PI, random: rnd, floor } = Math;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
  const WHT = rgba(1, 1, 1, 1), NEAR = rgba(.80, .80, .84, 1), INK = rgba(.10, .07, .13, .72);
  const PAL = {
    mer: { c0: [.040, .078, .110], c1: [.075, .195, .225], c2: [.40, .45, .37], h0: [.022, .038, .055], h1: [.055, .115, .135], sea: 1 },
    foret: { c0: [.045, .065, .080], c1: [.095, .165, .150], c2: [.46, .40, .22], h0: [.022, .036, .034], h1: [.060, .100, .080], sea: 0 },
    hauts: { c0: [.065, .055, .135], c1: [.190, .135, .295], c2: [.60, .34, .39], h0: [.034, .028, .062], h1: [.110, .092, .175], sea: 0 },
    ville: { c0: [.082, .046, .076], c1: [.235, .105, .140], c2: [.68, .37, .20], h0: [.040, .024, .038], h1: [.135, .080, .100], sea: 0 },
    aube: { c0: [.20, .24, .42], c1: [.62, .47, .52], c2: [1.0, .76, .50], h0: [.09, .07, .11], h1: [.27, .20, .24], sea: 0 },
  };
  const KS = ['c0', 'c1', 'c2', 'h0', 'h1'], env = { mx: 270, my: 90, hz: 200, gy: 230, t: 0, cx: 0, sea: 0, neb: 0, dim: 1 }; for (const k of KS) env[k] = PAL.ville[k].slice(); const fog = [0, 0, 0];
  const LAND = {                                                   // [lointain, milieu, proche]
    mer: [['rocher1', 'bateau', 'phare', 'rocher1', 'bateau'], ['maison', 'bateau', 'buisson', 'sapin1', 'maison'], ['maison', 'buisson', 'phare', 'maison', 'reverbere']],
    foret: [['sapin0', 'sapin1', 'sapin0', 'rocher0', 'sapin1'], ['sapin0', 'chene', 'sapin1', 'sapin0', 'cabane'], ['sapin0', 'chene', 'cabane', 'buisson', 'sapin1']],
    hauts: [['rocher0', 'rocher1', 'rocher0', 'rocher1', 'rocher0'], ['chalet', 'sapin1', 'moulin', 'sapin0', 'rocher1'], ['chalet', 'sapin1', 'moulin', 'chalet', 'buisson']],
    ville: [['maisonv', 'immeuble', 'horloge', 'usine', 'immeuble'], ['immeuble', 'maisonv', 'usine', 'horloge', 'maisonv'], ['immeuble', 'maisonv', 'reverbere', 'horloge', 'immeuble']],
  };
  const HOUSE = { phare: 1, maison: 1, cabane: 1, chalet: 1, moulin: 1, immeuble: 1, maisonv: 1, horloge: 1 };
  const SP = {}; for (const b in LAND) SP[b] = LAND[b].map(l => l.map(n => HOUSE[n] ? [A[n + '0'], A[n + '1']] : [A[n], A[n]]));
  const LAY = [{ p: .05, gap: 74, s: .42, f: .80, y: 0, sw: -1e9 }, { p: .16, gap: 92, s: .60, f: .52, y: .42, sw: -1e9 }, { p: .42, gap: 132, s: .86, f: .20, y: .9, sw: -1e9 }];
  const st = { R: null, T: 0, cam: 500, v: 0, vt: 0, pan: 0, panT: 0, sc: 1, B: 100, BT: 100, yR: [0, 0, 0, 0], yG: 220, w: -1.7, n: 2, biome: 'ville', prev: 'ville', lit: {}, tun: 0, tilt: 0, dark: [0, 0, 0, 0], sh: 0, drag: null, over: -1, ghost: null, wheel: 0, pf: .5, day: 0, top: 0, smoke: 0, bump: 0, snap: 1, flash: 0, starT: 0, show: 1, hand: 0, neb: 0, scrubY: 0, homesOn: 1, fireFx: 0, whY: 9999, demoSkip: 0 };
  const dolls = PAX.map(p => A[p.id]), ICOH = { mer: A.i_mer, foret: A.i_foret, hauts: A.i_hauts, ville: A.i_ville };
  const HC = { mer: [.16, .46, .56], foret: [.29, .47, .22], hauts: [.46, .34, .66], ville: [.76, .33, .20] }, HCC = {}; for (const h in HC) HCC[h] = rgba(...HC[h], 1);
  /* particules */
  const P = []; for (let i = 0; i < 170; i++) P.push({ on: 0, S: null, x: 0, y: 0, a: 0, b: 0, c: 0, d: 0, t: 0, L: 1, s: 1, e: 1, r: 1, g: 1, bl: 1, add: 0, k: 0, rot: 0, al: 1 }); let pi = 0;
  function part(S, x, y, a, b, L, s, e, r, g, bl, add, k) { const p = P[pi = (pi + 1) % P.length]; p.on = 1; p.S = S; p.x = x; p.y = y; p.a = a; p.b = b; p.t = 0; p.L = L; p.s = s; p.e = e; p.r = r; p.g = g; p.bl = bl; p.add = add; p.k = k; p.c = (rnd() - .5) * 60; p.d = rnd(); p.rot = 0; p.al = 1; return p; }
  /* k=0 : mouvement libre (a,b = vitesse) ; k=1 : vol courbe vers (a,b) ; k=2 : fumee */
  const fly = (S, x, y, x1, y1, L, s, r, g, b, delay) => { const p = part(S, x, y, x1, y1, L, s, s, r, g, b, 0, 1); p.t = -(delay || 0); return p; };
  const burst = (x, y, n, r, g, b, S) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, v = 20 + rnd() * 60; part(S || A.dot, x, y, cos(a) * v, sin(a) * v - 20, .5 + rnd() * .5, S ? 6 : 2.4, 0, r, g, b, 1, 0); } };

  const seatX = c => 180 + (-127.5 + 85 * c) * st.sc, rows = () => st.R.W.length;
  const seatPos = (i, o) => { o.x = seatX(i % 4); o.y = st.yR[i >> 2]; return o; }; const O = { x: 0, y: 0 };
  function layout(dt) {
    const n = max(1, rows()), avail = V.h - st.B - st.top - 40, sc = min(1, (avail - 178) / (n * 126)), k = st.snap ? 1 : 1 - Math.exp(-dt * 7); st.B = lerp(st.B, st.BT, st.snap ? 1 : 1 - Math.exp(-dt * 8)); st.sc = lerp(st.sc, sc, k);
    for (let r = 0; r < n; r++) { const y = V.h - st.B - (n - 1 - r) * 126 * st.sc - 34 * st.sc; st.yR[r] = lerp(st.yR[r], y, k); }
    st.yG = st.yR[0] - 93 * st.sc - 20; st.snap = 0;
  }
  const qx = i => { const n = st.R.Q.length, m = st.R.sacs > 0 ? 262 : 322; return n < 2 ? 100 : lerp(36, m, i / (max(n, 4) - 1)); };
  const loS = () => .9, qy = () => st.yG - 9;
  function hit(x, y) {                                               // que touche ce doigt ?
    const R = st.R; if (!R) return null; for (let r = 0; r < rows(); r++) { const y0 = st.yR[r] - 95 * st.sc, y1 = st.yR[r] + 33 * st.sc; if (y >= y0 && y < y1) return { seat: r * 4 + clamp(floor((x - 180) / (85 * st.sc) + 2), 0, 3) }; }
    if (y < st.yG + 34 && y > st.yG - 130 && st.pan > .8) { if (R.sacs > 0 && x > 284) return { sac: 1 }; let b = -1, bd = 36; for (let i = 0; i < R.Q.length; i++) { const d = abs(qx(i) - x); if (d < bd) { bd = d; b = i; } } return b >= 0 ? { q: b } : { quai: 1 }; }
    return y < st.yG + 20 ? { ciel: 1 } : null;
  }

  /* ------------------------------------------------------------ paysage */
  function land(l, i, yy, dark) {
    const L = LAY[i], cx = st.cam * L.p, k0 = floor((cx - 90) / L.gap), k1 = floor((cx + 450) / L.gap), hz = env.hz, gy = env.gy, zoom = clamp((gy - st.top) / 200, .9, 1.45);
    for (let k = k0; k <= k1; k++) {
      const wx = k * L.gap, h = hash(k * 7 + i * 131), b = wx < L.sw ? st.prev : st.biome, q = SP[b][i], c = q[h * 5 | 0], lit = hash(k * 13 + i) < (st.lit[b] || .12), S = c[lit ? 1 : 0], s = L.s * zoom * (.86 + .3 * hash(k * 5 + 3)) * (i === 0 && b === 'hauts' ? 1.5 : 1);
      const x = wx - cx + (h - .5) * L.gap * .5, y = lerp(hz, gy, L.y) + 2, m = .92 - .1 * i; if (b === 'mer' && i === 1 && S !== A.bateau && h > .4) continue;
      const yo = S === A.bateau ? sin(st.T * 1.2 + k) * 1.4 : 0; spr(S, x, y + yo, s * (h > .5 ? 1 : -1), s, 0, NEAR, L.f * (lit ? .72 : 1));
      if (lit && i > 0) spr(A.glow, x, y - 26 * s, 34 * s, 40 * s, 0, rgba(1, .62, .25, .20, 1), 0);
    }
  }
  function backdrop(r, dk) {                                        // silhouettes qui filent derriere les vitres
    const y = st.yR[r] - 6, sc = st.sc, cx = st.cam * 1.15 + r * 977, g = 78, k0 = floor((cx - 40) / g), k1 = floor((cx + 400) / g), q = SP[st.biome];
    for (let k = k0; k <= k1; k++) { const h = hash(k * 31 + r * 7), S = q[1][h * 5 | 0][h * 97 % 1 < .3 ? 1 : 0]; spr(S, k * g - cx, y, .52 * sc * (h > .5 ? 1 : -1), .52 * sc, 0, WHT, .55); }
    if (st.biome === 'ville' || st.biome === 'mer') { const k = floor(cx / 260), x = 260 * (k + 1) - cx; if (x < 360) spr(A.glow, x, y - 40 * sc, 26, 26, 0, rgba(1, .75, .4, .7, 1), 0); }
  }
  /* ------------------------------------------------------------ voitures */
  const wtier = W => W.t + (W.t === 'voiture' ? (W.lv > 2 ? 2 : W.lv > 0 ? 1 : 0) : (W.lv > 2 ? 2 : 1));
  const WC = {}; const wsp = W => { const k = W.t + W.lv; return WC[k] || (WC[k] = A[wtier(W)]); };
  const up = k => (st.R.save.up[k] || 0);
  const ltier = () => { const s = up('chaudiere') + up('tender') + up('phare'); return s > 10 ? 3 : s > 5 ? 2 : s > 1 ? 1 : 0; };
  const ctier = () => { const s = up('sifflet') + up('montre') + up('manteau'); return s > 9 ? 3 : s > 4 ? 2 : s > 0 ? 1 : 0; };
  const LS = [A.loco0, A.loco1, A.loco2, A.loco3], CS = [A.chef0, A.chef1, A.chef2, A.chef3];
  function track(y, sc) { const o = -(st.cam * 1.0 % (40 * sc)); for (let x = o; x < 420; x += 196 * sc) spr(A.voie, x + 98 * sc, y, sc, sc, 0, WHT, 0); }
  function wagon(r, dt) {
    const R = st.R, W = R.W[r], sc = st.sc, y = st.yR[r], T = st.T, sway = sin(T * 9.3 + r * 1.7) * .35 * st.v + sin(T * 2.1 + r) * .5 * st.v, inc = R.inc && R.inc.t > 0 ? R.inc : null;
    const td = inc && inc.k === 'tunnel' && !Core.has(R, r, 'lumiere') && !R.obj.lanterne ? .62 : W.dark ? .72 : 0; st.dark[r] = lerp(st.dark[r], td, min(1, dt * 5)); const d = 1 - st.dark[r], c = rgba(d, d * (1 - .1 * st.dark[r]), d * (1 + .25 * st.dark[r]), 1);
    track(y + 28 * sc, sc); backdrop(r); const wr = st.cam / 10.5;
    for (let j = 0; j < 4; j++) spr(A.roulette, 180 + ((j < 2 ? -125 : 125) + (j % 2 ? 21.5 : -21.5)) * sc, y + 17 * sc, .72 * sc, .72 * sc, wr + j, WHT, 0);
    spr(wsp(W), 180, y + sway, sc * .955, sc, 0, c, 0);
    if (W.t === 'cuisine') spr(A.glow, 180 + 37 * sc, y - 14 * sc, 22, 22, 0, rgba(1, .45, .15, (.35 + .12 * sin(T * 11)) * d, 1), 0);
    const g = .16 * d * (1 + .04 * sin(T * 7 + r)); spr(A.glow, 95, y - 46 * sc, 92 * sc, 62 * sc, 0, rgba(1, .66, .32, g, 1), 0); spr(A.glow, 265, y - 46 * sc, 92 * sc, 62 * sc, 0, rgba(1, .66, .32, g, 1), 0);
    if (st.drag) for (let c = 0; c < 4; c++) { const i = r * 4 + c, x = seatX(c), on = st.over === i; if (R.inc && R.inc.k === 'ombre' && R.inc.s === i) continue; const a = on ? .55 : .14 + .05 * sin(T * 5); box(x - 37 * sc, y - 74 * sc, x + 37 * sc, y + 1, rgba(1, .85, .5, 0, 1), rgba(1, .8, .4, a, 1)); }
    for (let c = 0; c < 4; c++) { const p = R.S[r * 4 + c]; if (p) seated(p, r * 4 + c, r, c, sway, d, dt, inc); }
    for (let c = 0; c < 3; c++) {                                   // liens entre voisins
      const a = R.S[r * 4 + c], b = R.S[r * 4 + c + 1]; if (!a || !b || st.drag) continue; const g = R.obj.gamelle, v = Core.rel(a, b, g), u = Core.rel(b, a, g), x = (seatX(c) + seatX(c + 1)) / 2, yy = y - 30 * sc;
      if (v > 0 || u > 0) { const k = 1 + .14 * sin(T * 4 + c), s = (v > 0 && u > 0 ? .82 : .62) * k; spr(A.i_heart, x, yy, s, s, 0, rgba(1, .52, .30, .96), 0); if (v > 0 && u > 0) spr(A.glow, x, yy, 20, 20, 0, rgba(1, .5, .2, .5, 1), 0); }
      if ((v < 0 || u < 0) && W.t !== 'theatre') spr(A.i_clash, x + sin(T * 21) * .8, yy + (v > 0 || u > 0 ? 17 : 0), .66, .66, 0, rgba(.62, .78, 1, 1), 0);
    }
  }
  const FB = [];                                                    // couleur de flamme precalculee
  for (let i = 0; i <= 20; i++) { const t = i / 20; FB.push(t < .35 ? rgba(.62, .72, .85, 1) : rgba(1, lerp(.42, .80, (t - .35) / .65), lerp(.16, .34, (t - .35) / .65), 1)); }
  function seated(p, i, r, c, sway, d, dt, inc) {
    const sc = st.sc, x = seatX(c), y = st.yR[r] - 1; if (p.fl === undefined) { p.hop = 0; p.fl = p.f; if (p.x === undefined) { p.x = x; p.y = y; } }
    const k = 1 - Math.exp(-dt * 13); p.x = lerp(p.x, x, k); p.y = lerp(p.y, y, k); p.fl = lerp(p.fl, p.f, min(1, dt * 6)); if (p.act) { p.act = 0; p.hop = 1; } p.hop = max(0, p.hop - dt * 2.6);
    if (st.drag && st.drag.p === p) return; const T = st.T, hop = sin(p.hop * PI) * 7 * sc, tr = inc && inc.k === 'dispute' && (inc.a === p || inc.b === p) ? sin(T * 44) * 1.6 : 0, S = dolls[p.d.i], f = p.fl, er = p.faded ? .95 : clamp((38 - f) / 55, 0, .62), s = sc * 1.04;
    const b = 1 + .012 * sin(T * 2.4 + i * 1.9), q = d * (.86 + .14 * min(1, f / 60)); spr(S, p.x + tr, p.y + sway - hop, s / b, s * b, sin(T * 1.7 + i * 2.1) * .012 * (1 + st.v), rgba(q, q, q, p.faded ? .72 + .1 * sin(T * 3) : 1), -er);
    if (f > 70) spr(A.glow, p.x, p.y - 34 * sc, 30 * sc, 40 * sc, 0, rgba(1, .55, .2, .13 + .05 * sin(T * 3 + i), 1), 0);
    if (p.warm) { p.warm = 0; if (rnd() < .5) part(A.i_flame, p.x + (rnd() - .5) * 20, p.y - 40 * sc, 0, -22, .7, .32, .1, 1, .62, .28, 0, 0); }
    if (p.bit) p.bit = 0;
    meter(p, p.x, st.yR[r] + 8.5 * sc, sc);
    if (st.drag) { const g = st.R.obj.gamelle, a = Core.rel(p, st.drag.p, g), e = Core.rel(st.drag.p, p, g), yy = p.y - 70 * sc - 4 * abs(sin(T * 5)); if (a > 0 || e > 0) spr(A.i_heart, p.x, yy, .72, .72, 0, rgba(1, .55, .32, 1), 0); if (a < 0 || e < 0) spr(A.i_clash, p.x + (a > 0 || e > 0 ? 15 : 0), yy, .68, .68, 0, rgba(.62, .78, 1, 1), 0); }
    if (p.faded) spr(A.i_quest, p.x, p.y - 72 * sc, .6, .6, 0, rgba(.95, .93, .9, .6 + .4 * sin(T * 4)), 0);
  }
  function meter(p, x, y, sc) {
    const w = 25, f = p.fl === undefined ? p.f : p.fl, x0 = x - w + 9; box(x0 - 1.5, y - 3.7, x + w + 6.5, y + 3.7, INK); if (f > 1) box(x0, y - 2.2, x0 + (2 * w - 4) * f / 100, y + 2.2, FB[clamp(f / 5 | 0, 0, 20)]); box(x0 + (2 * w - 4) * .35 - .5, y - 3.7, x0 + (2 * w - 4) * .35 + .5, y + 3.7, INK);
    spr(A.disc, x - w + 2, y, 8.2, 8.2, 0, rgba(.10, .07, .13, 1), 0); spr(A.disc, x - w + 2, y, 7.2, 7.2, 0, HCC[p.d.h], 0); spr(ICOH[p.d.h], x - w + 2, y, .44, .44, 0, WHT, 0);
  }
  /* ------------------------------------------------------------ locomotive et quai */
  function loco(dt) {
    const R = st.R, s = loS(), x = 188 + sm(st.pan) * 440, y = st.yG, T = st.T, t = ltier(), jx = sin(T * 13) * .5 * st.v; track(y, 1); if (x > 560) return;
    const wr = st.cam / 19, pk = clamp(R.p / 100, 0, 1), ty = y - 4, hq = clamp((R.coal || 0) / 24, .12, 1);
    if (t < 4) { spr(A.tas, x - 145.5 * s, ty - 50 * s + (1 - hq) * 15, s, s * .95, 0, WHT, 0); }
    spr(CS[ctier()], x - 69 * s, ty - 29 * s, .82 * s, .82 * s, sin(T * 1.9) * .03, WHT, 0);
    spr(LS[t], x + jx, ty, s, s, 0, WHT, 0); const rw = t ? A.roue1 : A.roue0, wy = ty - 17.5 * s;
    for (let i = 0; i < 3; i++) spr(rw, x + (-24 + i * 45) * s, wy, .92 * s, .92 * s, wr, WHT, 0);
    for (let i = 0; i < 4; i++) spr(A.roulette, x + (i < 2 ? -178 + i * 62 : 88 + (i - 2) * 30) * s, ty - 10 * s, .68 * s, .68 * s, wr * 1.8 + i, WHT, 0);
    spr(A.bielle, x + (21 + 0) * s + cos(wr) * 9 * s, wy + sin(wr) * 9 * s, 1.12 * s, 1.1 * s, 0, WHT, 0);
    const lx = x + (t < 3 ? 125 + 5 * t : 143) * s, ly = ty - (t < 3 ? 80 + 5 * t : 71) * s, ph = up('phare'), bl = 120 + 34 * ph; spr(A.glow, lx, ly, 26, 26, 0, rgba(1, .85, .5, .75, 1), 0); spr(A.glow, lx + bl * .62, ly + 10, bl, 26 + 5 * ph, .05, rgba(1, .80, .48, .22 + .03 * ph, 1), 0);
    spr(A.glow, x - 62 * s, ty - 26 * s, 34, 26, 0, rgba(1, .42, .12, (.25 + .4 * pk) * (1 + .12 * sin(T * 17)), 1), 0); if (st.fireFx > 0) { st.fireFx -= dt; spr(A.glow, x - 60 * s, ty - 30 * s, 80, 60, 0, rgba(1, .5, .15, st.fireFx, 1), 0); }
    st.smoke += dt * (.6 + st.v * (2.5 + 5 * pk)); while (st.smoke > 1) { st.smoke--; const g = .34 - .16 * pk + .1 * rnd(); part(A.puff, x + (t < 3 ? 108 + 5 * t : 97) * s, ty - (t < 3 ? 104 + 6 * t : 88) * s, -34 - 80 * st.v + rnd() * 10, -26 - rnd() * 12, 1.9 + rnd(), 7 + rnd() * 4, 30 + rnd() * 14, g + .1, g + .05, g + .1, 0, 2).al = .55; if (pk > .75) part(A.dot, x + 108 * s, ty - 100 * s, -60 - 80 * st.v, -30 + rnd() * 24, .9, 1.6, .4, 1, .6, .2, 1, 0); }
    if (R.inc && R.inc.k === 'neige') { const a = clamp(R.inc.t + 3.2, 0, 1), k = 1 - R.inc.n / R.inc.need, sx = 330 + (1 - a) * 200; for (let i = 0; i < 7; i++) spr(A.puff, sx + (i % 3) * 17 - 14 + (R.inc.t > 0 ? sin(T * 30 + i) * R.inc.n * .1 : 0), y - 6 - i * 9 * k, 24, 20 * k + 6, i, rgba(1, .99, .97, 1), -.2); }
  }
  function quay(dt) {
    const R = st.R, x = (sm(st.pan) - 1) * 440; if (x < -400) return; const y = qy(), T = st.T, up = R.node && R.node.k === 'terminus' ? A.marquise1 : R.node && R.node.h === 'hauts' ? A.marquise1 : A.marquise0;
    spr(up, x + 180, y, .98, 1, 0, WHT, 0); for (const l of [-80, 80]) spr(A.glow, x + 180 + l * .98, y - 88, 62, 74, 0, rgba(1, .68, .34, .30, 1), 0); spr(A.quai, x + 180, y, 1, 1.12, 0, WHT, 0);
    for (let i = 0; i < R.Q.length; i++) {
      const p = R.Q[i], tx = x + qx(i); if (p.qx === undefined) p.qx = tx; p.qx = st.pan > .99 ? lerp(p.qx, tx, 1 - Math.exp(-dt * 10)) : tx; if (st.drag && st.drag.p === p) continue; const s = 1.24, b = 1 + .014 * sin(T * 2.2 + i * 2); spr(A.glow, p.qx, y, 26, 6, 0, rgba(0, 0, 0, .45), 0); spr(dolls[p.d.i], p.qx, y - 2, s / b, s * b, sin(T * 1.4 + i * 2.4) * .02, WHT, st.sel === p ? 0 : 0); if (st.sel === p) spr(A.i_up, p.qx, y - 92 - 3 * abs(sin(T * 4)), .6, -.6, 0, rgba(1, .82, .45, 1), 0);
      let lk = 0; for (const q of R.S) if (q && Core.duoOf(p.d.id, q.d.id) && !R.used['d' + Core.duoOf(p.d.id, q.d.id)]) lk = 1; if (lk) spr(A.i_glow, p.qx + 17, y - 78, .5 + .06 * sin(T * 5), .5, T, rgba(1, .84, .42, 1), 0);
    }
    for (let i = 0; i < R.sacs; i++) spr(A.sac, x + 312 + (i % 2) * 27 - (i > 1 ? 0 : 0), y - 1 - (i > 1 ? 29 : 0), .98, .98, 0, WHT, 0);
    if (st.walk) for (const w of st.walk) { w.t += dt; if (w.t < 0 || w.t > 3.4) continue; const k = clamp(w.t / .55, 0, 1), wx = lerp(w.x, 60 + w.i * 36, sm(k)) + max(0, w.t - 1.1) * -70, wy = lerp(w.y, y - 2, sm(k)) - sin(k * PI) * 30; spr(dolls[w.d.i], wx, wy - abs(sin(w.t * 11)) * (w.t > 1.1 ? 3 : 0), 1.2, 1.2, 0, WHT, w.dim ? -.6 : 0); if (!w.dim) spr(A.glow, wx, wy - 34, 40, 50, 0, rgba(1, .7, .3, .3, 1), 0); }
  }
  /* ------------------------------------------------------------ incidents */
  function incident(dt) {
    const R = st.R, c = R.inc; if (!c) return; const T = st.T, sc = st.sc, on = c.t > 0, w = on ? 1 : .5 + .5 * sin(T * 9), S = R.S;
    if (c.k === 'vitre') { seatPos(c.s, O); const x = O.x, y = O.y - 55 * sc; spr(A.glow, x, y + 20, 44 * sc, 56 * sc, 0, rgba(.55, .75, 1, .5 * w, 1), 0); if (on) for (let i = 0; i < 9; i++) { const k = (T * 1.9 + i * .37) % 1; spr(A.dot, x - 16 + i * 4 + k * 20 * (i % 2 ? 1 : -1), y - 8 + k * 60 * sc, 9 * (1 - k) + 2, 1.3, 1.2 + i * .1, rgba(.92, .96, 1, .85 * (1 - k)), 0); } mark(x, y - 32 * sc, A.i_wind, w); }
    if (c.k === 'feu') for (const f of c.list) { seatPos(f.s, O); const k = f.hp / 4; if (!on) { mark(O.x, O.y - 60 * sc, A.i_fire, w); continue; } for (let i = 0; i < 4; i++) { const h = (20 + 9 * sin(T * 13 + i * 2.1)) * (.5 + .5 * k) * sc; spr(A.feu, O.x + (i - 1.5) * 15 * sc, O.y + 1, 20 * sc * (i % 2 ? 1 : -1), h, sin(T * 9 + i) * .08, rgba(1, 1, 1, .92), 0); } spr(A.glow, O.x, O.y - 20, 62, 62, 0, rgba(1, .42, .1, .55 + .1 * sin(T * 15), 1), 0); }
    if (c.k === 'mites') for (let i = 0; i < c.list.length; i++) { const m = c.list[i]; if (!m.on) { if (m.vx !== undefined && m.wait === 0) m.vx = undefined; continue; } seatPos(m.s, O); const a = T * 2.2 + i * 1.7, tx = O.x + cos(a) * 21, ty = O.y - 46 * sc + sin(a * 1.3) * 17; if (m.vx === undefined) { m.vx = tx + 120; m.vy = ty - 160; } m.vx = lerp(m.vx, tx, min(1, dt * 4)); m.vy = lerp(m.vy, ty, min(1, dt * 4)); const fl = .45 + .55 * abs(sin(T * 19 + i)); spr(A.glow, m.vx, m.vy, 24, 24, 0, rgba(1, 1, 1, .38, 1), 0); spr(A.i_moth, m.vx, m.vy, 1.02 * fl, 1.02, sin(a) * .5, rgba(1, .99, .95, 1), 0); }
    if (c.k === 'dispute') { const a = S.indexOf(c.a), b = S.indexOf(c.b); if (a >= 0) { seatPos(a, O); mark(O.x, O.y - 76 * sc, A.i_clash, w); } if (b >= 0) { seatPos(b, O); mark(O.x, O.y - 76 * sc, A.i_clash, w); } }
    if (c.k === 'lampe' && !on) { box(8, st.yR[c.row] - 90 * sc, 352, st.yR[c.row], rgba(.05, .03, .1, .5 * w)); }
    if (c.k === 'ombre' && on && c.s >= 0) { seatPos(c.s, O); if (c.x === undefined) c.x = O.x; c.x = lerp(c.x, O.x, min(1, dt * 6)); c.y = c.y === undefined ? O.y : lerp(c.y, O.y, min(1, dt * 6)); spr(A.glow, c.x, c.y - 36, 74, 66, 0, rgba(.95, .93, .9, .42 + .1 * sin(T * 3), 1), 0); spr(A.ombre, c.x, c.y - 1, 1.1 * sc, 1.1 * sc, sin(T * 1.3) * .03, WHT, -.35); for (let d = -1; d < 2; d += 2) { const q = c.s % 4 + d; if (q >= 0 && q < 4 && S[c.s + d] && rnd() < .4) part(A.dot, seatX(q), c.y - 40, -d * 50, -6, .7, 2, 1, 1, .8, .6, 1, 0); } }
    if (c.k === 'etoiles' && on) { for (const s of STAR) { s.t -= dt; if (s.t < 0) { s.t = 1.5 + rnd() * .8; s.x = 40 + rnd() * 330; s.y = st.top + 40 + rnd() * 60; s.on = 1; s.v = 90 + rnd() * 60; } if (!s.on) continue; s.x -= s.v * .8 * dt; s.y += s.v * dt; if (s.y > V.h - 110) s.on = 0; spr(A.glow, s.x, s.y, 26, 26, 0, rgba(1, .85, .5, .6, 1), 0); spr(A.spark, s.x, s.y, 20, 20, T * 2, rgba(1, .95, .75, 1, 1), 0); spr(A.glow, s.x + 17, s.y - 21, 8, 44, .68, rgba(1, .85, .5, .4, 1), 0); } }
    if (c.k === 'berceuse' && on) { box(0, 0, 360, V.h, rgba(.06, .05, .16, .32)); if (rnd() < dt * 5) { const i = rnd() * S.length | 0; if (S[i]) { seatPos(i, O); part(A.i_artiste, O.x, O.y - 60, 6, -16, 1.8, .3, .5, 1, .9, .7, 0, 0); } } }
  }
  const STAR = [0, 1, 2, 3, 4].map(i => ({ on: 0, x: 0, y: 0, v: 0, t: i * .35 }));
  const mark = (x, y, S, a) => { spr(A.disc, x, y, 13, 13, 0, rgba(.55, .12, .10, .95 * a), 0); spr(S, x, y, .66, .66, 0, rgba(1, .95, .85, a), 0); };
  const starAt = (x, y) => { for (const s of STAR) if (s.on && abs(s.x - x) < 40 && abs(s.y - y) < 42) { s.on = 0; burst(s.x, s.y, 10, 1, .85, .5); return s; } return null; };
  const mothAt = (x, y) => { const c = st.R.inc; let b = -1, bd = 46; for (let i = 0; i < c.list.length; i++) { const m = c.list[i]; if (!m.on || m.vx === undefined) continue; const d = Math.hypot(m.vx - x, m.vy - y); if (d < bd) { bd = d; b = i; } } return b; };

  /* ------------------------------------------------------------ image */
  function setBiome(b, now) { if (!b) b = 'ville'; if (b === st.biome && !now) return; st.prev = now ? b : st.biome; st.biome = b; for (const L of LAY) L.sw = st.cam * L.p + (now ? -999 : 420); if (now) for (const k of KS) for (let i = 0; i < 3; i++) env[k][i] = PAL[b][k][i]; }
  function draw(dt) {
    const R = st.R; if (!R || G.lost) return; st.T += dt; const T = st.T; st.v = lerp(st.v, st.vt, 1 - Math.exp(-dt * 1.6)); st.cam += st.v * 190 * dt; st.pan = clamp(st.pan + (st.panT > st.pan ? 1 : -1) * dt / 1.25, min(st.pan, st.panT), max(st.pan, st.panT));
    layout(dt); const pal = PAL[st.day ? 'aube' : st.biome], k = 1 - Math.exp(-dt * (st.day ? .5 : .9)); for (const q of KS) for (let i = 0; i < 3; i++) env[q][i] = lerp(env[q][i], pal[q][i], k); env.sea = lerp(env.sea, pal.sea, k);
    env.gy = st.yG - 7; env.hz = env.gy - clamp((env.gy - st.top) * .2, 22, 74); env.t = T; env.cx = st.cam; env.mx = 286 - (st.mapF || 0) * 180; env.my = st.top + 62 + clamp((env.gy - 190) * .16, 0, 60); env.neb = lerp(env.neb, st.neb, k);
    const inc = R.inc && R.inc.t > 0 ? R.inc : null; st.tun = lerp(st.tun, inc && inc.k === 'tunnel' ? 1 : 0, min(1, dt * 3)); env.dim = 1 - .82 * st.tun; G.bg(env);
    st.tilt = lerp(st.tilt, inc && inc.k === 'cote' ? (inc.good ? .035 : .065) : 0, min(1, dt * 2)); st.sh = max(0, st.sh - dt * 2); G.tilt = st.tilt + (st.sh > 0 ? sin(T * 60) * st.sh * .008 : 0);
    for (let i = 0; i < 3; i++) fog[i] = lerp(env.c2[i] * .42 + env.c1[i] * .5, env.h1[i], .35) * env.dim;
    if (st.tun < .97) { land(0, 0); land(1, 1); land(2, 2); { const g = 300, cx = st.cam * .8, k0 = floor(cx / g); for (let k = k0; k <= k0 + 2; k++) spr(A.poteau, k * g - cx, env.gy + 3, .9, .9, 0, WHT, .25); } }
    if (st.tun > .02) { box(0, 0, 360, env.gy + 12, rgba(.035, .025, .045, .95 * st.tun)); const cx = st.cam * 1.1; for (let k = floor(cx / 210); k < floor(cx / 210) + 3; k++) spr(A.glow, k * 210 - cx, env.gy - 86, 34, 26, 0, rgba(1, .62, .25, .6 * st.tun, 1), 0); }
    quay(dt); loco(dt); for (let r = rows() - 1; r >= 0; r--) wagon(r, dt);
    if (st.ghost) { const g = st.ghost; g.t += dt; const a = clamp(1 - g.t / 1.6, 0, 1); if (a <= 0) st.ghost = null; else { spr(g.S, 180 - g.t * g.t * 60, g.y + g.t * g.t * 50, st.sc, st.sc, -g.t * .05, rgba(1, 1, 1, a), -min(1, g.t * 1.6)); for (const q of g.p) spr(dolls[q.d.i], q.x - g.t * g.t * 60, g.y + g.t * g.t * 50, st.sc, st.sc, 0, rgba(1, 1, 1, a), -min(1, .4 + g.t)); } }
    incident(dt);
    for (const p of P) {                                            // particules
      if (!p.on) continue; p.t += dt; if (p.t < 0) continue; const u = p.t / p.L; if (u >= 1) { p.on = 0; continue; } let x, y, s, al;
      if (p.k === 1) { const e = u * u * (3 - 2 * u); x = lerp(p.x, p.a, e) + sin(u * PI) * p.c; y = lerp(p.y, p.b, e) - sin(u * PI) * 34; s = p.s * (u < .15 ? u / .15 : u > .85 ? 1 - (u - .85) * 3 : 1); al = 1; }
      else { x = p.x + p.a * p.t; y = p.y + p.b * p.t + (p.k ? 0 : 26 * p.t * p.t); s = lerp(p.s, p.e, p.k ? Math.sqrt(u) : u); al = p.k ? (1 - u) * min(1, u * 8) * p.al : min(1, (1 - u) * 2.5); }
      if (p.k !== 1 && p.S !== A.dot && p.S !== A.puff && p.S !== A.spark) s *= 1; spr(p.S, x, y, s, s, p.k === 2 ? p.d * 6 + p.t * .4 : p.k === 1 ? 0 : 0, rgba(p.r, p.g, p.bl, al, p.add), 0);
    }
    G.flush(fog);
    /* le Blanc */
    const n = rows(), wT = R.w === undefined ? -1.7 : R.w; st.w = lerp(st.w, wT, 1 - Math.exp(-dt * 3.2)); const yb = V.h - st.B, ph = 126 * st.sc, wy = st.w < 0 ? yb + (-st.w / 1.7) * (st.B + 34) + 6 : yb - st.w * ph; st.whY = wy;
    if (st.show) { for (let i = 0; i < 22; i++) { const h = hash(i * 3 + 1), k = (T * (.10 + .12 * h) + h * 9) % 1, x = (h * 977 % 1) * 360 + sin(T * .8 + i) * 12, y = wy + 14 - k * (50 + 60 * (st.w + 1.7)); if (y < V.h) spr(A.dot, x, y, 2.6 * (1 - k) + .6, 2.6 * (1 - k) + .6, 0, rgba(.96, .94, .9, .8 * (1 - k)), 0); } G.flush(fog); G.white(wy, -30 + 34 * max(0, st.w + 1.75), st.yG + 10, T, .93); }
    if (st.drag) { const d = st.drag, S = dolls[d.p.d.i]; d.x = lerp(d.x, d.tx, min(1, dt * 26)); d.y = lerp(d.y, d.ty, min(1, dt * 26)); spr(A.glow, d.x, d.y - 40, 60, 70, 0, rgba(1, .7, .35, .4, 1), 0); spr(S, d.x, d.y, 1.5, 1.5, clamp((d.tx - d.x) * .01, -.3, .3), WHT, 0); }
    if (st.hand > 0) hand(T);
    if (st.flash > 0) { st.flash = max(0, st.flash - dt * 1.4); box(0, 0, 360, V.h, rgba(1, .95, .85, st.flash * .8)); }
    G.flush(fog);
  }
  const H = { x0: 0, y0: 0, x1: 0, y1: 0 };
  function hand(T) { const k = T % 2.2 / 2.2, e = sm(clamp((k - .15) / .55, 0, 1)), x = lerp(H.x0, H.x1, e), y = lerp(H.y0, H.y1, e), a = k > .8 ? (1 - k) * 5 : min(1, k * 8); spr(A.ring, x, y, 20 + 5 * sin(T * 8), 20 + 5 * sin(T * 8), 0, rgba(1, .9, .6, a), 0); spr(A.disc, x, y, 11, 11, 0, rgba(1, .95, .8, .85 * a), 0); }
  return { st, draw, hit, seatPos, qx, qy, fly, burst, part, setBiome, H, starAt, mothAt, wtier, ltier, ctier, env, A, STAR, get seatX() { return seatX; } };
})();
