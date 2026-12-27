'use strict';
/* Racines - mise en image de la simulation : quartier rendu d'avance que la vie transforme, racines en rubans, images triees par profondeur, particules. */
const Draw = (() => {
  const { min, max, floor, sin, cos, PI, abs, hypot, sqrt, exp, atan2 } = Math, S = Sim, A = ATLAS, V = G.V, KY = G.KY, KZ = G.KZ, { vx, vy } = City, C = City.C, Sn = City.S, rnd = Math.random;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, W = 0xffffffff;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* feuillage par saison : teinte (a multiplier par la clarte) et force */
  const SE = [[1.10, 1.36, .58, .14], [.94, 1.22, .56, .34], [1.52, 1.04, .48, .66], [1.02, 1.02, .90, .72]];
  const env = { t: 0, T: [1.06, 1.52, .46, .16], snow: 0, rain: 0, nu: 0, F: [0, 0, 0, 0], K: [0, 0] }, cam = { x0: 0, y0: 0, w: 8, h: 14, sh: 0 };
  /* la vue du joueur : on = il a bouge la carte ; k : 1 sous son doigt, 0 dans le cadrage du jeu ; vx, vy : elan */
  const vue = { on: false, k: 1, x: 0, y: 0, z: 1, tz: 0, vx: 0, vy: 0, back: false, tenu: false };
  const prendre = () => { if (!vue.on) { vue.on = true; vue.k = 1; vue.z = V.s / V.f; vue.x = V.x; vue.y = V.y - (V.top - V.bot) / 2 / V.s; } vue.back = false; vue.tz = 0; vue.vx = vue.vy = 0; };
  const glisse = (dx, dy) => { vue.x -= dx / V.s; vue.y += dy / V.s; };
  /* grossit de k en gardant sous le doigt le point (cx, cy) */
  const loupe = (k, cx, cy) => { const s0 = V.f * vue.z, mi = min(1, V.cw / (City.PX * 2 + .5) / V.f), z = clamp(vue.z * k, mi, 3), s1 = V.f * z, a = cx - V.cw / 2, b = cy - (V.top + (V.ch - V.top - V.bot) / 2); vue.x += a / s0 - a / s1; vue.y -= b / s0 - b / s1; vue.z = z; };
  const recadre = () => { if (vue.on) { vue.back = true; vue.vx = vue.vy = 0; } };
  function vueStep(dt) { if (!vue.on) return; if (vue.back) { vue.k -= dt * 4; if (vue.k <= 0) { vue.on = false; vue.back = false; } } else if (!vue.tenu) { if (vue.tz) { loupe(1 + (vue.tz / vue.z - 1) * min(1, dt * 9), vue.zx, vue.zy); if (abs(vue.tz / vue.z - 1) < .01) vue.tz = 0; } vue.x += vue.vx * dt; vue.y += vue.vy * dt; const d = exp(-dt * 5); vue.vx *= d; vue.vy *= d; } }
  let items = [], T = 0, lumV = -1;
  /* ------------------------------------------------------------ le quartier : ruines et fissures, sur la meme trame que la vie */
  const NC = City.GW * City.GH, ruin = new Float32Array(NC), fis = new Float32Array(NC), rc = [];
  const zone = (x, y, hx, hy) => { const o = []; for (let j = 0; j < City.GH; j++) for (let i = 0; i < City.GW; i++) { const a = City.LX0 + (i + .5) / City.GW * City.LW, b = City.LY0 + (j + .5) / City.GH * City.LH; if (abs(City.wx(a, b) - x) < hx && abs(City.wy(a, b) - y) < hy) o.push(j * City.GW + i); } return o; };
  function quartier() {
    ruin.fill(0); fis.fill(0); rc.length = 0;
    for (const b of S.m.bld) if (abs(vx(b.x, b.y)) < 8 && b.in) rc.push({ o: b, z: zone(b.x, b.y, b.hx + .16, b.hy + .16), r: 0, k: 0, n: 0 });
    for (const n of S.N) if (n.k === 'coeur') { const w = n.big ? 1.5 : 1.3; rc.push({ o: n, z: zone(n.x, n.y, w, w), r: 0, k: 0, n: 1 }); }
  }
  function abime(dt) {
    for (const c of rc) { const o = c.o, k = o.dead ? 0 : c.n ? 1 - o.hp / o.mhp : o.crack; if (o.dead && c.r < 1) { c.r = min(1, (S.t - o.at) / (c.n ? 2 : 1.3)); for (const i of c.z) ruin[i] = c.r; } if (abs(k - c.k) > .015 || (!k && c.k)) { c.k = k; for (const i of c.z) fis[i] = max(0, k); }
      if (!c.n && o.sh > 0 && !o.dead && rnd() < dt * 6) part(A.puff, vx(o.x, o.y) + (rnd() - .5) * o.hx * 2, vy(o.x, o.y) * KY + rnd() * .5, .2, (rnd() - .5) * .4, 0, .6, .9, .15, .34, COL.dust, { a: .6 }); }
  }
  /* couleur de la lumiere a cet endroit : froide dans le gris, doree dans le vert */
  const lit = (x, y, k = 1) => { const l = clamp(S.lifeAt(x, y) * 1.5, 0, 1); return G.rgba((.86 + .14 * l) * k, (.87 + .13 * l) * k, (.88 + .10 * l) * k, k); };

  /* ------------------------------------------------------------ racines */
  const rb = G.rb, RF = G.RF, tmp = new Float32Array(RF); let rootKey = -1, rootT = 0;
  const wOf = r => { const a = r.age; return a <= 0 ? .06 : a < S.OLD ? .06 + .13 * Math.pow(a / S.OLD, .8) : .19 + .06 * min(1, (a - S.OLD) / 60); };
  /* chaque racine garde son ruban ; il n'est recalcule que si elle a change */
  function pack(r) {
    const g = min(r.n - 1, r.g), gi = floor(g), full = g >= r.n - 1, N = gi + (full ? 0 : 1); if (!r.vb) r.vb = new Float32Array(S.MAXP * 6 * RF); const b = r.vb; let n = 0; if (N < 1) { r.vn = 0; return; }
    const w0 = wOf(r), ag = r.age < S.WOOD ? r.age / S.WOOD : r.age < S.OLD ? 1 + (r.age - S.WOOD) / (S.OLD - S.WOOD) * .75 : 2.2, fl = r.alive ? r.flow : -(.15 + .85 * r.w / S.WITHER) - r.sick * .0; let sd = r.id * 1.7;
    const emit = (x, y, nx, ny, w, s, al, tw) => { let q = n * RF; for (let h = 0; h < 2; h++) { const z = h ? -1 : 1; b[q] = SX; b[q + 1] = SY; b[q + 2] = nx * z * w; b[q + 3] = ny * z * w; b[q + 4] = z * s; b[q + 5] = al; b[q + 6] = tw ? min(ag, .9) : ag; b[q + 7] = (tw && fl > 0 ? 0 : fl); q += RF; n++; } };
    let SX = 0, SY = 0; const px = i => vx(r.x[i], r.y[i]), py = i => vy(r.x[i], r.y[i]) * KY;
    for (let i = 0; i <= N; i++) {
      const t = i === N && !full ? g - gi : 1, a = max(0, i - 1), i2 = min(r.n - 1, i + 1); let x = px(i), y = py(i); if (t < 1) { x = lerp(px(a), x, t); y = lerp(py(a), y, t); }
      let dx = px(i2) - px(a), dy = py(i2) - py(a), l = hypot(dx, dy) || 1; dx /= l; dy /= l; const wob = i === 0 || i === r.n - 1 ? 0 : sin(sd + i * .9) * .035 + sin(sd * 2.3 + i * .37) * .03; SX = x - dy * wob; SY = y + dx * wob;
      const end = N - i + (full ? 3 : 0), tp = min(1, (end + .25) / 5), wd = w0 * (.88 + .18 * sin(i * 1.3 + sd)) * tp + .012; emit(r.x[i], r.y[i], -dy, dx, wd, 1, abs(i - r.d0) * S.STEP, false);
    }
    // radicelles
    if (r.age > 3) for (let i = 3 + (r.id % 3); i < gi - 1; i += 4) { const s = (i + r.id) % 2 ? 1 : -1, L = min(.80, .12 + r.age * .014) * (.6 + .5 * abs(sin(i * 7.7 + sd))), x = px(i), y = py(i), a = atan2(py(i + 1) - y, px(i + 1) - x) + s * (.75 + .3 * sin(i + sd)), w = w0 * .30; if (n * RF + 8 * RF * 2 > b.length) break;
      for (let j = 0; j < 4; j++) { const t = j / 3, q = a - s * t * .5; SX = x + cos(q) * L * t; SY = y + sin(q) * L * t; if (j === 0) { const o = n * RF, p = o - RF; for (let u = 0; u < RF; u++) b[o + u] = b[p + u]; n++; const o2 = n * RF; b[o2] = SX - sin(q) * w; b[o2 + 1] = SY + cos(q) * w; b[o2 + 2] = b[o2 + 3] = 0; b[o2 + 4] = 1; b[o2 + 5] = 0; b[o2 + 6] = ag; b[o2 + 7] = 0; n++; } emit(r.x[i], r.y[i], -sin(q), cos(q), w * (1 - t * .92) + .006, 1, t, true); } const o = n * RF, p = o - RF; for (let u = 0; u < RF; u++) b[o + u] = b[p + u]; n++; }
    r.vn = n;
  }
  function roots(dt) {
    rootT -= dt; const slow = rootT <= 0; if (slow) rootT = .5; let ch = false, n = 0;
    for (const r of S.roots) { const key = r.on ? r.rev * 4 + (r.alive ? 1 : 0) : -1; if (r.on && (slow || r.k2 !== key || r.g < r.n - 1 || r.fl !== r.flow)) { r.fl = r.flow; pack(r); ch = true; } if (r.k2 !== key) { r.k2 = key; ch = true; } }
    if (!ch && S.m.seed === rootKey) return; rootKey = S.m.seed;
    for (const r of S.roots) { if (!r.on || !r.vn) continue; if (n + r.vn + 4 > G.MAXR) break; const o = n * RF; if (n) { for (let u = 0; u < RF; u++) rb[o + u] = rb[o - RF + u]; for (let u = 0; u < RF; u++) rb[o + RF + u] = r.vb[u]; n += 2; } const z = r.vn * RF, d = n * RF, b = r.vb; for (let i = 0; i < z; i++) rb[d + i] = b[i]; n += r.vn; }
    G.rootsUp(n);
  }

  /* ------------------------------------------------------------ particules */
  const NP = 420, pp = Array.from({ length: NP }, () => ({ t: 0, l: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s: .1, s1: .1, r: 0, vr: 0, S: A.dot, c: [1, 1, 1], a: 1, add: 0, dr: 0 })); let pi = 0;
  function part(S, x, y, z, vx, vy, vz, l, s, s1, c, o) { const p = pp[pi = (pi + 1) % NP]; p.S = S; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.t = p.l = l; p.s = s; p.s1 = s1; p.c = c; p.a = o && o.a || 1; p.add = o && o.add || 0; p.g = o && o.g || 0; p.r = o && o.r ? rnd() * 6 : 0; p.vr = o && o.r ? (rnd() - .5) * o.r : 0; p.dr = o && o.dr || 0; return p; }
  const COL = { dust: [.78, .74, .67], grey: [.45, .44, .46], leaf: [.46, .58, .26], sap: [.74, .84, .88], gold: [.93, .92, .86], fire: [.93, .42, .20], red: [.90, .28, .17], pink: [.86, .83, .74], wh: [1, 1, 1], vio: [.86, .80, .52] };
  const burst = (x, y, n, S, c, sp, up, l, s, o) => { const a0 = vx(x, y), b0 = vy(x, y) * KY; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, v = sp * (.3 + .7 * rnd()); part(S, a0 + cos(a) * .15, b0 + sin(a) * .1, 0, cos(a) * v, sin(a) * v * .7, up * (.4 + .6 * rnd()), l * (.6 + .6 * rnd()), s * (.7 + .6 * rnd()), s * .4, Array.isArray(c[0]) ? c[i % c.length] : c, o); } };
  const ring = (x, y, r0, r1, c, l = .6, a = 1) => { const p = part(A.ring, vx(x, y), vy(x, y) * KY, 0, 0, 0, 0, l, r0, r1, c, { a }); p.flat = 1; return p; };
  function fx(k, x, y, a) {
    const leafs = { g: 2.2, r: 6, dr: 1.5 };
    if (k === 'trace') burst(x, y, 5, A.dot, COL.sap, 1, 1.2, .5, .07, { g: 4 });
    if (k === 'join') { ring(x, y, .2, 1, a && a.k === 'eau' ? COL.sap : COL.leaf); burst(x, y, 10, a && a.k === 'eau' ? A.goutte : A.feuille, a && a.k === 'eau' ? COL.sap : COL.leaf, 1.4, 2.4, .8, a && a.k === 'eau' ? .11 : .16, { g: 6 }); }
    if (k === 'cut') { cam.sh = max(cam.sh, .05); burst(x, y, 9, A.feuille, [COL.leaf, [.55, .36, .2]], 2, 2, .7, .16, leafs); ring(x, y, .15, .7, COL.red, .4); }
    if (k === 'mend' || k === 'relink') { ring(x, y, .1, .6, COL.leaf); burst(x, y, 5, A.feuille, COL.leaf, 1, 1.5, .6, .12, leafs); }
    if (k === 'plant') { burst(x, y, 16, A.feuille, [COL.leaf, COL.pink], 1.7, 3, 1, .18, leafs); ring(x, y, .2, SPS[a].r, COL.leaf, .8, .6); }
    if (k === 'crack') { cam.sh = max(cam.sh, .16); burst(x, y, 20, A.puff, COL.dust, 1.7, 1.2, 1.3, .55, { a: .8 }); burst(x, y, 12, A.px, [COL.dust, [.62, .32, .22]], 2.4, 3.6, .9, .10, { g: 9, r: 9 }); burst(x, y, 12, A.feuille, COL.leaf, 1.5, 3.4, 1.4, .18, leafs); }
    if (k === 'heart') { cam.sh = .4; burst(x, y, 30, A.puff, [COL.grey, COL.dust], 3, 2, 1.6, .7, { a: .8 }); burst(x, y, 26, A.px, [COL.dust, [.35, .33, .31]], 3.4, 4.6, 1.1, .10, { g: 9, r: 9 }); burst(x, y, 18, A.feuille, COL.leaf, 3, 3, 2, .18, leafs); }
    if (k === 'wreck') { cam.sh = max(cam.sh, .07); burst(x, y, 8, A.puff, COL.grey, .9, 1.6, 1.1, .34, { a: .8 }); burst(x, y, 8, A.dot, COL.fire, 1.8, 2.4, .5, .07, { g: 6, add: 1 }); }
    if (k === 'digest') { burst(x, y, 8, A.feuille, COL.leaf, 1, 1.8, 1.1, .14, leafs); }
    if (k === 'old') { ring(x, y, .1, .7, COL.wh, .6, .8); }
    if (k === 'age') burst(x, y, 4, A.feuille, COL.leaf, .8, 1.4, .8, .13, leafs);
    if (k === 'couche') { cam.sh = max(cam.sh, .08); burst(x, y, 10, A.puff, COL.dust, 1.4, .8, .9, .35, { a: .7 }); burst(x + .3, y, 8, A.dot, COL.gold, 2.2, 2, .5, .05, { g: 7, add: 1 }); }
    if (k === 'demure') { cam.sh = .3; burst(x, y, 34, A.puff, COL.dust, 3, 1.4, 1.5, .6, { a: .8 }); burst(x, y, 26, A.px, [[.62, .61, .58], [.5, .49, .46]], 3.6, 4, 1, .12, { g: 9, r: 9 }); }
    if (k === 'anneau') burst(x, y, 16, A.feuille, COL.leaf, 2.4, 2.6, 1.4, .17, leafs);
    if (k === 'eteint') burst(x, y, 9, A.puff, [.6, .6, .6], .7, 1.4, 1.3, .3, { a: .7 });
    if (k === 'tranche') burst(x, y, 7, A.px, [[.55, .36, .2], [.8, .7, .5]], 1.8, 2.4, .6, .06, { g: 8, r: 9 });
    if (k === 'ram') { cam.sh = max(cam.sh, .14); burst(x, y, 10, A.puff, COL.dust, 1.6, 1.4, .7, .32, { a: .8 });  }
    if (k === 'pave') burst(x, y, 14, A.puff, [.80, .80, .80], 1.3, .6, 1.2, .5, { a: .8 });
    if (k === 'fell') { cam.sh = max(cam.sh, .1); burst(x, y, 22, A.feuille, [COL.leaf, [.5, .33, .18]], 1.8, 2.4, 1.4, .2, leafs); }
    if (k === 'derail') { cam.sh = .4; burst(x, y, 26, A.puff, [COL.grey, COL.dust], 2.6, 2, 1.5, .7, { a: .85 }); burst(x, y, 24, A.dot, COL.fire, 4, 4, .7, .1, { g: 8, add: 1 }); }
    if (k === 'spawn') burst(x, y, 5, A.puff, COL.grey, .6, 1, .8, .28, { a: .6 });
    if (k === 'don') { ring(x, y, .4, 3, COL.wh, .8, .6); }
    if (k === 'kid') burst(x, y, 14, A.goutte, COL.sap, 1.2, 2, .9, .1, { g: 6 });
    if (k === 'dry') burst(x, y, 6, A.puff, COL.dust, .6, .5, .8, .3, { a: .5 });
    if (k === 'event' && a === 2) { const n = S.N[S.N.length - 1]; if (n.w === 4 && S.t - n.fr < .1) { cam.sh = .2; ring(n.x, n.y, .2, 3, COL.sap, 1.2); } }
    if (k === 'event' && a === 3) cam.sh = .5;
  }
  function parts(dt, layer) {
    for (const p of pp) {
      if (p.t <= 0 || !!p.flat !== !layer) continue; p.t -= dt; if (p.t <= 0) { p.flat = 0; continue; } const u = 1 - p.t / p.l; p.vz -= p.g * dt; if (p.dr) { const d = exp(-p.dr * dt); p.vx *= d; p.vy *= d; if (p.vz < -.6) p.vz = -.6; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz = 0; p.vx *= .8; p.vy *= .8; } p.r += p.vr * dt;
      const e = p.flat ? 1 - (1 - u) * (1 - u) : u, s = lerp(p.s, p.s1, e), a = p.a * (p.flat ? 1 - u : min(1, (1 - u) * 2.2)), c = p.c; G.spr(p.S, p.x, p.y + p.z * KZ, s, p.flat ? s * KY : s, p.r, G.rgba(c[0] * a, c[1] * a, c[2] * a, p.add ? 0 : a), -1);
    }
  }

  /* ------------------------------------------------------------ objets tries */
  const mover = () => ({ y: 0, k: '', o: null, x: 0 }); const pool = Array.from({ length: 80 }, mover); let np = 0;
  function build() {
    still = []; nN = 0; quartier();
    for (const d of S.m.deco) { const x = vx(d.x, d.y), y = vy(d.x, d.y) * KY; if (abs(x) < 8.5 && y > -4 && y < 26) still.push({ y, k: 'd', o: d, x }); }
    if (S.m.kind === 'rail') for (const x of S.m.X) { const y = S.m.Y[S.m.sp]; still.push({ y: vy(x + .62, y - .75) * KY, k: 's', o: null, x: vx(x + .62, y - .75) }); }
    nodes(); rootKey = -1; for (const p of pp) p.t = 0; cam.sh = 0; epi = null; vue.on = vue.back = false; lumV = -1; env.snow = env.rain = 0; for (let i = 0; i < 4; i++) env.T[i] = SE[S.season][i]; Object.assign(cam, { x0: S.view.x0, y0: S.view.y0, w: S.view.w, h: S.view.h });
  }
  let nN = 0, still = []; function nodes() { if (nN === S.N.length) return; for (; nN < S.N.length; nN++) { const n = S.N[nN]; n.sx = vx(n.x, n.y); n.sy = vy(n.x, n.y) * KY; still.push({ y: n.sy - (n.k === 'coeur' ? .5 : n.k === 'mere' ? .2 : 0), k: 'n', o: n, x: n.sx }); } still.sort((a, b) => b.y - a.y); }
  const put = (k, o, x, y) => { if (np >= pool.length) return; const p = pool[np++]; p.k = k; p.o = o; p.x = x; p.y = y; items.push(p); };
  const dir4 = (dx, dy) => abs(dx) > abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3), dir8 = (dx, dy) => ((Math.round(atan2(dy, dx) * 180 / PI / 45) % 8) + 8) % 8;
  const MS = ['doz', 'buc', 'tou'], ZM = [.94, 1.06, .96, 1.1], mstage = l => l < 2 ? 0 : l < 5 ? 1 : l < 9 ? 2 : l < 13 ? 3 : 4, tier = l => l < 2 ? 0 : l < 4 ? 1 : 2, MZ = 1.06, ESP = ['ronce', 'saule', 'champi'], EZ = [1.16, 1.12, 1.0];
  const sh = (n, x, y, z, a = 1) => { const q = A[n + '_o']; if (q) { G.prof(y / KY - .3); G.spr(q, x, y, z, z, 0, G.rgba(a, a, a, a), -2); } };
  const treeZ = n => (.42 + .58 * min(1, n.age / 45) + .16 * clamp((n.age - 60) / 40, 0, 1)) * EZ[n.sp];
  const up3 = () => S.up[0] + S.up[1] + S.up[2];

  function frame(dt, al, P) {
    T += dt; env.t = T % 4000; const se = S.season, q = 1 - exp(-dt * 1.2), sc = SE[se]; for (let i = 0; i < 4; i++) env.T[i] += (sc[i] - env.T[i]) * q;
    env.snow += ((se === 3 ? min(1, .25 + S.ts / 14) : 0) - env.snow) * (1 - exp(-dt * (se === 3 ? .8 : 1.6))); env.rain += ((S.ev && S.ev.k === 0 ? 1 : 0) - env.rain) * q;
    const v = S.view, cq = 1 - exp(-dt * 2.2); cam.x0 += (v.x0 - cam.x0) * cq; cam.y0 += (v.y0 - cam.y0) * cq; cam.w += (v.w - cam.w) * cq; cam.h += (v.h - cam.h) * cq; cam.sh *= exp(-dt * 5); vueStep(dt); const sk = calm ? 0 : cam.sh * .5; G.frame(cam, sin(T * 61) * sk, cos(T * 53) * sk, vue);
    env.nu = S.nuit || 0; const fl = S.flood, F = env.F; if (fl) { F[0] = vx(fl.x, fl.y); F[1] = vy(fl.x, fl.y); F[2] = S.FR; F[3] = max(0, fl.k); } else F[3] = 0; env.K[0] = S.m.sp >= 0 ? S.m.Y[S.m.sp] : 0; env.K[1] = S.crue ? max(0, S.crue.k || 0) : 0; if (lumV !== S.lumV) { lumV = S.lumV; G.lum(S.lum); }
    nodes(); abime(dt); G.life(S.life, S.tox, ruin, fis); G.ground(env); roots(dt);
    // a plat : potagers, flaques, ombres, halos
    for (const n of S.N) { const c = lit(n.x, n.y); if (n.k === 'terre') { G.prof(n.sy / KY - .5); G.spr(A.terre, n.sx, n.sy, 1, 1, 0, c, 0); } else if (n.k === 'eau' && (n.w === 0 || n.w === 4)) { G.prof(n.sy / KY - .5); G.spr(A.flaque, n.sx, n.sy, 1, 1, 0, c, n.res <= 0 ? 1 : 0); } }
    for (const s of still) if (s.k === 'd') sh(s.o.k === 'car' ? 'car_a' : s.o.k, s.x, s.y, 1);
    for (const n of S.N) {
      if (n.k === 'coeur') { if (!n.dead) { const p = .5 + .5 * sin(T * 3); G.prof(-99); G.spr(A.glow, n.sx, n.sy + .2, 1.7, 1.4, 0, G.rgba(.16 + .05 * p, .06, .02, 0), -1); } }
      else if (n.k === 'mere') sh('mere' + mstage(up3()), n.sx, n.sy, MZ); else if (n.sp >= 0) sh(ESP[n.sp] + tier(S.up[3 + n.sp]), n.sx, n.sy, treeZ(n)); else if (n.k === 'eau' && (n.w === 1 || n.w === 2)) sh(['', 'fontaine', 'citerne'][n.w], n.sx, n.sy, 1); else if (n.k === 'vanne') sh('vanne', n.sx, n.sy, 1.4); else if (n.k === 'lampe') sh(n.dead ? 'lampe_c' : 'lampe', n.sx, n.sy, 1);
      if (n.k === 'coeur' && S.q.ann && !n.dead) sh(n.arm ? 'mur' : 'mur_c', n.sx, n.sy, 1);
    }
    for (const m of S.mob) if (m.ty !== 3 && !m.wreck) sh(MS[m.ty] + dir4(m.dx, m.dy), sxm(m, al), sym(m, al), ZM[m.ty]);
    G.prof(-99); parts(dt, 0); G.flush(env); G.roots(env, 0); G.roots(env, 1);
    if (P && P.n) preview(P);
    if (hint.r > 0) { G.spr(A.ring, hint.x, hint.y, hint.r, hint.r * KY, 0, G.rgba(.8, .8, .76, .8), -1); }
    np = 0; items.length = 0; for (const s of still) items.push(s);
    for (const m of S.mob) put(m.ty === 3 && !m.wreck ? 'dr' : 'm', m, sxm(m, al), sym(m, al) - (m.ty === 3 && !m.wreck ? 3 : 0)); for (const a of S.ani || []) if (a.t >= 0) put('a', a, vx(lerp(a.px, a.x, al), lerp(a.py, a.y, al)), vy(lerp(a.px, a.x, al), lerp(a.py, a.y, al)) * KY - (a.k === 1 ? 4 : 0));
    if (S.kid && S.kid.r) put('k', S.kid, vx(S.kid.x, S.kid.y), vy(S.kid.x, S.kid.y) * KY); if (S.train && (S.train.on || S.train.dead)) for (let i = 0; i < 4; i++) { const x = (S.train.dead ? S.train.x : lerp(S.train.px, S.train.x, al)) - .3 - i * 1.95; put('t' + (i ? 1 : 0), S.train, vx(x, S.train.y), vy(x, S.train.y) * KY); }
    if (epi) for (const e of epi) put('g', e, e.x, e.y);
    for (let i = 1; i < items.length; i++) { const t = items[i], y = t.y; let j = i - 1; while (j >= 0 && items[j].y < y) { items[j + 1] = items[j]; j--; } items[j + 1] = t; }
    for (const s of items) { G.prof(s.k === 'dr' || s.k === 'a' && s.o.k === 1 ? -99 : s.y / KY - .15); one(s, dt); }
    G.prof(-99); limite(); feux(dt); over(dt); parts(dt, 1); bords(); weather(dt); G.flush(env);
  }
  let epi = null; const hint = { r: 0, x: 0, y: 0 };
  const sxm = (m, al) => vx(lerp(m.px, m.x, al), lerp(m.py, m.y, al)), sym = (m, al) => vy(lerp(m.px, m.x, al), lerp(m.py, m.y, al)) * KY;

  function one(s, dt) {
    const o = s.o;
    if (s.k === 'd') { const l = S.lifeAt(o.x, o.y), c = lit(o.x, o.y), gr = o.k === 'car' ? clamp((l - .5) * 3, 0, 1) : 0; if (o.k === 'mort' && l > .55) { o.up = min(1, (o.up || 0) + dt * .6); G.spr(A['arbre' + (o.v * 3 | 0)], s.x, s.y, .4 + .6 * o.up, .4 + .6 * o.up, 0, c, 0); } else if (o.k === 'mort') { o.up = max(0, (o.up || 0) - dt); G.spr(A.mort, s.x, s.y, 1, 1, 0, c, 0); } else if (o.k === 'car') { G.spr(A.car_a, s.x, s.y, 1, 1, 0, c, 0); if (gr) G.rise(A.car_b, s.x, s.y, 1, gr, W, 0); } else G.spr(A.banc, s.x, s.y, 1, 1, 0, c, 0); }
    else if (s.k === 'n') node(o, dt);
    else if (s.k === 'm') {
      const z = ZM[o.ty], c = lit(o.x, o.y);
      if (o.wreck) { const u = clamp(o.w / 20, 0, 1), f = o.w > 68 ? (75 - o.w) / 7 : 1; if (u < 1 && o.ty !== 3) G.spr(A[MS[o.ty] + dir4(o.dx, o.dy)], s.x, s.y, z, z, 0, G.rgba(1 - u * .25, 1 - u * .3, 1 - u * .35, 1), .55); if (u > .15) G.rise(A['ep' + o.ty], s.x, s.y + o.z * KZ, z, (u - .15) * 1.5, G.rgba(f, f, f, f), 0); if (u < .3 && rnd() < dt * 4) part(A.puff, s.x, s.y + .2, 0, .1, 0, .6, 1.1, .12, .3, COL.grey, { a: .5 }); return; }
      const b = o.bump ? sin(T * 34) * .025 : 0, d = dir4(o.dx, o.dy), fx = vx(o.dx, o.dy), fy = vy(o.dx, o.dy) * KY; G.spr(A[MS[o.ty] + d], s.x + b, s.y + abs(sin(T * 17 + o.mhp)) * .012, z, z, 0, c, -.3);
      if (S.lifeAt(o.x, o.y) < .75) G.spr(A.glow, s.x + fx * .95, s.y + fy * .95, .62, .5, 0, G.rgba(.24, .22, .17, 0), -1);                     // phares
      if (o.bump && rnd() < dt * 12) part(o.ty === 2 ? A.puff : A.dot, s.x + fx * .5, s.y + fy * .5 + .08, 0, (rnd() - .5) * 1.4, (rnd() - .5), 1.4, .5, .07, .12, o.ty === 2 ? COL.dust : o.ty === 1 ? COL.gold : [.6, .42, .25], { g: 5 }); if (o.blind > 0) G.spr(A.puff, s.x + sin(T * 5) * .1, s.y + .5, .13, .13, T, G.rgba(.9, .9, .9, .9), -1);
      if (o.hp < o.mhp * .97) bar(s.x, s.y + .78, .62, o.hp / o.mhp, COL.fire);
    } else if (s.k === 'dr') { const y = s.y + 3, z = o.z * KZ + sin(T * 5) * .04; G.spr(A.glow, s.x, y, .3, .24, 0, G.rgba(0, 0, 0, .45), -1); if (o.bump) { G.spr(A.glow, s.x, y, 1.3, 1.1, 0, G.rgba(.20, .18, .10, .16), -1); for (let i = 0; i < 2; i++) if (rnd() < dt * 26) part(A.dot, s.x + (rnd() - .5) * .3, y, o.z, (rnd() - .5) * 1.4, (rnd() - .5), -1.6, .5, .035, .06, COL.vio); } G.spr(A.drone, s.x, y + z, 1.1, 1.1, sin(T * 4) * .06, W, -1); if (o.hp < o.mhp * .97) bar(s.x, y + z + .4, .5, o.hp / o.mhp, COL.fire); }
    else if (s.k === 'a') ani(o, s.x, s.y); else if (s.k === 'k') { const u = min(1, o.t * 1.5, (11 - o.t) * 1.5); G.spr(A.gens0, s.x, s.y + abs(sin(o.t * 7)) * .03, 1.05 * u, 1.05 * u, 0, W, -1); if (o.t > 1.5 && o.t < 6 && rnd() < dt * 22) part(A.goutte, s.x + .3, s.y + .15, .2, .3 + rnd() * .3, 0, .6, .5, .05, .05, COL.sap, { g: 5 }); }
    else if (s.k === 't0' || s.k === 't1') { const L = s.k === 't0' ? A.loco : A.wagon, d = S.train.dead, j = d ? sin(s.x * 3) * .16 : 0; G.spr(L, s.x, s.y + j, 1.02, 1.02, j * 1.4, d ? W : G.rgba(.93, .93, .93, 1), d ? .3 : -1); if (d) { G.spr(A['fleurs' + (abs(floor(s.x * 3)) % 3)], s.x, s.y + .1, .9, .9, 0, W, 0); } else if (s.k === 't0') { G.spr(A.glow, s.x + 1.3 * C, s.y + 1.3 * Sn * KY, 1.1, .8, 0, G.rgba(.6, .5, .28, 0), -1); if (rnd() < dt * 30) part(A.puff, s.x, s.y + .3, .4, -1, -.4, .8, .8, .15, .5, COL.grey, { a: .6 }); } }
    else if (s.k === 's') { G.spr(A.signal, s.x, s.y, 1, 1, 0, W, 0); if (S.train && !S.train.dead && (S.train.t < 5 || S.train.on) && sin(T * 12) > 0) G.spr(A.glow, s.x, s.y + .42, .4, .4, 0, G.rgba(1, .18, .05, 0), -1); }
    else if (s.k === 'g') { const u = clamp((T - o.t0) * 1.2, 0, 1); G.spr(A['gens' + o.v], s.x, s.y + abs(sin(T * 2.2 + o.v * 2)) * .04, u, u, 0, W, -1); }
  }
  function ani(o, x, y) {
    const fr = floor(T * 9 + o.ph) & 1; if (o.k === 0) { const n = 'sang' + dir8(o.dx, o.dy) + fr, z = .86 + .04 * S.up[6]; sh('sang' + dir8(o.dx, o.dy) + '0', x, y, z); G.spr(A[n], x, y + fr * .05, z, z, 0, W, 0); if (rnd() < .2) part(A.puff, x, y, 0, 0, 0, .4, .5, .1, .24, COL.dust, { a: .5 }); }
    if (o.k === 2) { const n = 'cerf' + dir8(o.dx, o.dy) + fr, z = .84 + .05 * S.up[8]; sh('cerf' + dir8(o.dx, o.dy) + '0', x, y, z); G.spr(A[n], x, y + fr * .06, z, z, 0, W, 0); if (rnd() < .5) part(A.feuille, x + (rnd() - .5) * .6, y, .3, (rnd() - .5), 0, .8, 1, .12, .08, rnd() < .5 ? COL.leaf : COL.gold, { r: 5 }); }
    if (o.k === 1) { const Y = y + 4, u = o.life > 1 ? 1 : max(0, o.life); G.spr(A.ring, x, Y, o.r, o.r * KY, 0, G.rgba(.12 * u, .12 * u, .2 * u, .4 * u), -1); const n = 9 + S.up[7]; for (let i = 0; i < n; i++) { const a = T * (1.6 + (i % 3) * .3) + i * 2.4, r = o.r * (.35 + .6 * ((i * .37) % 1)), f = floor(T * 10 + i) & 1, X = x + cos(a) * r, y1 = Y + sin(a) * r * KY + .6 + .2 * sin(T * 3 + i); G.spr(A['corb' + f], X, y1, u * .78, u * .78, a + 1.2, W, -1); } }
  }
  function bar(x, y, w, k, c) { G.quad(x - w / 2 - .04, y - .075, x + w / 2 + .04, y - .075, x - w / 2 - .04, y + .075, x + w / 2 + .04, y + .075, G.rgba(.07, .065, .055, .92)); const e = x - w / 2 + w * max(0, k); G.quad(x - w / 2, y - .038, e, y - .038, x - w / 2, y + .038, e, y + .038, G.rgba(c[0], c[1], c[2], 1)); }
  function node(n, dt) {
    const x = n.sx, y = n.sy;
    if (n.k === 'coeur') {
      if (n.dead) { if (S.q.ann) { G.prof(-99); G.spr(A.mur_c, x, y, 1, 1, 0, lit(n.x, n.y, .84), -1); } return; } if (S.q.ann) { G.prof(y / KY - 1.9); G.spr(n.arm ? A.mur : A.mur_c, x, y, 1, 1, 0, lit(n.x, n.y, .84), -1); } const w = 1 - n.hp / n.mhp, p = .5 + .5 * sin(T * 5); if (rnd() < dt * (4 + w * 9)) part(A.puff, x + (n.big ? -.5 + (rnd() < .5 ? 1.0 : 0) : .35), y + (n.big ? 1.6 : .9), .3, .25, .1, .7, 2, .16, .6, w > .5 ? [.30, .29, .30] : [.46, .48, .53], { a: .5 }); if (n.att > 0 && rnd() < dt * 10) part(A.dot, x + (rnd() - .5) * 1.4, y + rnd() * .5, .2, (rnd() - .5) * 1.4, (rnd() - .5) * .6, 1.8, .7, .05, .03, COL.fire, { g: 5, add: 1 });
      G.prof(-99); G.spr(A.glow, x - .1, y + (n.big ? .3 : .55), .95, .85, 0, G.rgba(.22 * p + .12, .08 * p + .03, .02, 0), -1); if (n.hp < n.mhp - .5 && !S.zen) bar(x, y + (n.big ? 2.7 : 1.75), 1.5, n.hp / n.mhp, COL.fire); return;
    }
    if (n.k === 'mere') { const s = n.shake > 0 ? sin(T * 50) * .04 : 0, z = MZ * (1 + .006 * sin(T * 1.3)); G.spr(A['mere' + mstage(up3())], x + s, y, z, z, sin(T * .9) * .006, W, n.hp < n.mhp * .4 ? .3 : 0); if (n.hp < n.mhp * .98) bar(x, y + 2.7, 1.4, n.hp / n.mhp, n.hp < n.mhp * .35 ? COL.red : COL.leaf); return; }
    if (n.k === 'eau') {
      const c = lit(n.x, n.y), dry = n.res <= 0; if (n.w === 1 || n.w === 2) G.spr(A[['', 'fontaine', 'citerne'][n.w]], x, y, 1, 1, 0, c, dry ? .5 : -1);
      if (!dry && (n.w === 4 ? rnd() < dt * 40 : n.w === 1 ? rnd() < dt * 9 : rnd() < dt * 1.2)) part(A.goutte, x + (rnd() - .5) * (n.w === 4 ? .15 : .4), y + (n.w === 1 ? .15 : 0), n.w === 1 ? .3 : 0, (rnd() - .5) * (n.w === 4 ? 1.6 : .5), (rnd() - .5) * .8, n.w === 4 ? 4.4 : 1.6, .8, n.w === 4 ? .09 : .05, .04, COL.sap, { g: 7 }); return;
    }
    if (n.k === 'vanne') { const c = lit(n.x, n.y), o = S.flood && S.flood.x === n.x && S.flood.y === n.y; G.spr(A.vanne, x, y, 1.4, 1.4, 0, c, -1); if (o && rnd() < dt * 60) part(A.goutte, x + (rnd() - .5) * .4, y, .1, (rnd() - .5) * 2.4, (rnd() - .5) * 1.6, 2.6 * min(1, S.flood.k + .3), .8, .08, .04, COL.sap, { g: 7 }); return; }
    if (n.k === 'lampe') { const c = lit(n.x, n.y); if (n.dead) { G.spr(A.lampe_c, x, y, 1, 1, 0, c, -1); return; } const q = n.lnk ? 1 - n.hp : 0, s = q ? sin(T * 40) * .01 - q * q * .5 : 0; G.spr(A.lampe, x, y, 1, 1, s, c, -1); if (env.nu > .05 && !q) { G.prof(-99); const v = env.nu * (.92 + .08 * sin(T * 31 + n.i)); G.spr(A.glow, x + .60, y + 1.86 * KZ - .24, .42, .34, 0, G.rgba(v, v * .76, v * .38, 0), -1); } return; }
    if (n.sp >= 0) { const z = treeZ(n), s = n.shake > 0 ? sin(T * 55) * .05 : 0, w = n.lnk ? 0 : clamp(n.wi / 20, 0, .9), nm = ESP[n.sp] + tier(S.up[3 + n.sp]); G.spr(A[nm], x + s, y, z, z, sin(T * 1.4 + n.i) * .02, W, w || -.3); if (n.feu > 0) for (let i = 0; i < 3; i++) flam(x + (i - 1) * .3, y + .1 + (i & 1) * .3, .8, n.i + i, dt); if (n.age > 62 && rnd() < dt * 1.2) part(n.sp === 1 ? A.feuille : n.sp === 2 ? A.dot : A.petale, x + (rnd() - .5) * .8, y + .5, .3, 0, 0, .5, 1.4, .09, .05, n.sp === 1 ? COL.leaf : COL.pink, { a: .8 }); if (n.hp < n.mhp * .95) bar(x, y + .95 * z, .6, n.hp / n.mhp, COL.leaf); }
  }
  function flam(x, y, z, k, dt) { const f = floor(T * 11 + k * 1.7) % 3, m = (floor(T * 5 + k) & 1) ? 1 : -1; G.spr(A['feu' + f], x, y - .06, z * m * (.9 + .1 * sin(T * 13 + k)), z * (.88 + .16 * sin(T * 17 + k * 2)), 0, W, -1); if (rnd() < dt * 7) part(A.puff, x, y + .35, .3, .3, .05, .9, 1.9, .16, .5, [.22, .21, .21], { a: .55 }); if (rnd() < dt * 5) part(A.dot, x, y + .2, .2, (rnd() - .5) * .8, 0, 1.4, .8, .035, .02, COL.fire, {}); }
  /* le feu : flammes au front, braises et fumee derriere ; devant, l'endroit ou trancher */
  function feux(dt) {
    for (const f of S.fires) { if (!f.r.on) continue; const x = vx(f.x, f.y), y = vy(f.x, f.y) * KY, r = f.r; G.prof(-99); flam(x, y, .95, f.id, dt); const i = floor(f.p), d = f.bas ? -2 : -1; for (let k = 1; k < 3; k++) { const j = i + d * k * (f.bas ? 1 : .8) | 0; if (j > 0 && j < r.n) flam(vx(r.x[j], r.y[j]), vy(r.x[j], r.y[j]) * KY, .62 - k * .12, f.id + k, 0); }
      if (!f.bas && !f.coupe && f.p > 5) { const j = max(1, i - 7), b = 1 + .1 * sin(T * 8), X = vx(r.x[j], r.y[j]), Y = vy(r.x[j], r.y[j]) * KY, a = atan2(vy(r.x[j - 1], r.y[j - 1]) * KY - Y, vx(r.x[j - 1], r.y[j - 1]) - X); G.spr(A.tranche, X, Y, .5 * b, .5 * b, a, W, -1); } }
  }
  /* ce qui brule ou attaque hors de la fenetre : une fleche au bord */
  function bords() {
    if (!vue.on) return; const w = V.w / 2 - .5, y0 = V.y - V.h / 2 + V.bot / V.s + .5, y1 = V.y + V.h / 2 - V.top / V.s - .5; let n = 0;
    const m = (x, y, c) => { const X = vx(x, y), Y = vy(x, y) * KY; if (n > 5 || (abs(X - V.x) < w + .3 && Y > y0 - .3 && Y < y1 + .3)) return; const a = clamp(X, V.x - w, V.x + w), b = clamp(Y, y0, y1), z = (15 + 2 * sin(T * 7)) / V.s; n++; G.spr(A.fleche, a, b, z, z, atan2(Y - b, X - a), c, -1); };
    for (const f of S.fires) if (!f.bas && !f.coupe) m(f.x, f.y, G.rgba(.93, .42, .2, 1)); if (S.mo.hit > 0) m(S.mo.x, S.mo.y, G.rgba(.93, .30, .2, 1)); for (const c of S.cuts) if (c.t > .5) m(c.x, c.y, W);
  }
  /* limite de la zone ouverte, a la craie, quand on regarde plus loin */
  function limite() {
    const v = S.view; if (!vue.on || S.season > 1 || S.zen) return; const c = G.rgba(.62, .61, .57, .7), e = .035, Y0 = v.y0 * KY, Y1 = v.y1 * KY; const h = (x0, x1, y) => G.quad(x0, y - e, x1, y - e, x0, y + e, x1, y + e, c), l = (y0, y1, x) => G.quad(x - e, y0, x + e, y0, x - e, y1, x + e, y1, c);
    for (let x = v.x0; x < v.x1 - .1; x += .6) { h(x, min(v.x1, x + .34), Y0); h(x, min(v.x1, x + .34), Y1); } for (let y = Y0; y < Y1 - .1; y += .6) { l(y, min(Y1, y + .34), v.x0); l(y, min(Y1, y + .34), v.x1); }
  }
  function preview(P) {
    let px = 0, py = 0; const ph = (T * 2.2) % 1;
    for (let i = 0; i < P.n; i++) { const x = vx(P.x[i], P.y[i]), y = vy(P.x[i], P.y[i]) * KY; if (i) { const dx = x - px, dy = y - py, l = hypot(dx, dy) || 1, ok = i <= P.m - (P.m < P.n ? 1 : 0), w = ok ? .10 : .05, nx = -dy / l * w, ny = dx / l * w; if (ok || i % 2) G.quad(px - nx, py - ny, x - nx, y - ny, px + nx, py + ny, x + nx, y + ny, ok ? G.rgba(.93, .92, .87, .94) : G.rgba(.86, .27, .16, .94)); } px = x; py = y; }
    if (P.end) { const s = 1 + .08 * sin(T * 9), e = P.end, r = (e.n ? e.n.r + .35 : .4) * s; G.spr(A.ring, vx(e.x, e.y), vy(e.x, e.y) * KY, r, r * KY, 0, W, -1); } G.flush(env);
  }
  function over(dt) {
    const b = 1 + .08 * sin(T * 6);
    for (const n of S.N) if (n.k === 'terre' && n.sp < 0 && n.lnk && !S.over && !S.zen) { const z = .42 * (S.sap > S.plantCost(2) ? b : .82), a = S.sap > S.plantCost(2) ? 1 : .55; G.spr(A.pousse, n.sx, n.sy + .28 + .05 * sin(T * 4 + n.i), z, z, 0, G.rgba(a, a, a, a), -1); }
      else if (n.k === 'eau' && !n.lnk && n.res > 0 && S.seen(n.x, n.y)) { const y = n.sy + (n.w === 2 ? 1.25 : n.w === 1 ? .8 : .42) + .05 * sin(T * 3 + n.i); G.spr(A.goutte, n.sx, y - .02, .29, .29, 0, G.rgba(.05, .05, .05, .8), -1); G.spr(A.goutte, n.sx, y, .22, .22, 0, G.rgba(.36, .60, .86, 1), -1); }
    for (const n of S.N) if (n.k === 'vanne') { if (n.lnk ? n.cd > 0 : false) bar(n.sx, n.sy + .95, .7, 1 - n.cd / 27, COL.sap); else if (S.seen(n.x, n.y)) { const y = n.sy + 1.0 + .05 * sin(T * (n.lnk ? 5 : 3) + n.i), z = n.lnk ? .30 : .24; G.spr(A.goutte, n.sx, y - .02, z * 1.3, z * 1.3, 0, G.rgba(.05, .05, .05, .8), -1); G.spr(A.goutte, n.sx, y, z, z, 0, n.lnk ? W : G.rgba(.62, .60, .55, 1), -1); } }
    for (const c of S.cuts) { const z = .42 * b * min(1, c.t * 5); G.spr(A.coupe, vx(c.x, c.y), vy(c.x, c.y) * KY + .12, z, z, 0, W, -1); }
    if (S.ev && S.ev.k === 8) for (const n of S.N) if (n.k === 'coeur' && !n.dead) G.spr(A.eclair, n.sx, n.sy + 1.7, .5, .5, 0, W, -1);
    if (ghost.on) { const u = (T * .45) % 1, e = u < .75 ? u / .75 : 1, q = e * e * (3 - 2 * e), x = lerp(vx(ghost.a.x, ghost.a.y), vx(ghost.b.x, ghost.b.y), q), y = lerp(vy(ghost.a.x, ghost.a.y), vy(ghost.b.x, ghost.b.y), q) * KY, a = u > .85 ? (1 - u) / .15 : 1; if (ghost.tap) { const p = (T * 1.2) % 1; G.spr(A.ring, x, y, .3 + p * .6, .3 + p * .6, 0, G.rgba(1 - p, 1 - p, 1 - p, 1 - p), -1); } else { for (let i = 0; i < 12; i++) { const t = i / 12 * q; G.spr(A.dot, lerp(vx(ghost.a.x, ghost.a.y), vx(ghost.b.x, ghost.b.y), t), lerp(vy(ghost.a.x, ghost.a.y), vy(ghost.b.x, ghost.b.y), t) * KY, .06, .06, 0, G.rgba(a, a, a, a), -1); } G.spr(A.dot, x, y, .28, .28, 0, G.rgba(a * .85, a * .85, a * .85, a * .85), -1); G.spr(A.ring, x, y, .42, .42, 0, G.rgba(a, a, a, a), -1); } }
  }
  const ghost = { on: false, tap: false, a: null, b: null };
  function weather(dt) {
    const x0 = V.x - V.w / 2, y0 = V.y - V.h / 2; if (env.snow > .05) for (let i = 0; i < 70; i++) { const s = .6 + (i * .37 % 1), x = x0 + ((i * 1.731 + T * .25 * s + sin(T * .7 + i) * .3) % V.w + V.w) % V.w, y = y0 + V.h - (i * 2.113 + T * 1.3 * s) % V.h; G.spr(A.dot, x, y, .045 * s * (i % 5 ? 1 : 1.5), .045 * s * (i % 5 ? 1 : 1.5), T * .5 + i, G.rgba(env.snow * .9, env.snow * .95, env.snow, env.snow * .9), -1); }
    if (env.rain > .05) for (let i = 0; i < 80; i++) { const s = .8 + (i * .37 % 1) * .5, x = x0 + ((i * 1.731 - T * 2.4) % V.w + V.w) % V.w, y = y0 + V.h - (i * 2.113 + T * 15 * s) % V.h; G.spr(A.px, x, y, .02, .5, -.14, G.rgba(.42 * env.rain, .44 * env.rain, .46 * env.rain, .3 * env.rain), -1); }
    if (S.season === 2) for (let i = 0; i < 16; i++) { const x = x0 + ((i * 2.31 + T * .5 + sin(T + i) * .4) % V.w + V.w) % V.w, y = y0 + V.h - (i * 3.113 + T * .8) % V.h; G.spr(A.feuille, x, y, .16, .16 * abs(sin(T * 2 + i)), T + i, G.rgba(.62, .46, .22, 1), -1); }
    if (S.ev && S.ev.k === 4) for (let i = 0; i < 9; i++) { const a = min(1, S.ev.t, 14 - S.ev.t) * .5; G.spr(A.glow, x0 + (i * 2.7 + T * .3) % (V.w + 6) - 3, y0 + (i * 3.9) % V.h, 4.5, 2.6, 0, G.rgba(.85 * a, .88 * a, .92 * a, a), -1); }
    if (S.ev && S.ev.k === 1) { const a = min(1, S.ev.t, 18 - S.ev.t) * (.8 + .2 * sin(T * 1.7)); G.spr(A.glow, V.x, V.y + V.h * .2, V.w * 1.5, V.h * .8, 0, G.rgba(.30 * a, .26 * a, .16 * a, .12 * a), -1); }
    if (S.ev && S.ev.k === 5) for (let i = 0; i < 14; i++) { const u = (6 - S.ev.t) / 6 * 1.6; G.spr(A['corb' + (floor(T * 11 + i) & 1)], x0 - 2 + u * (V.w + 6) - (i % 5) * .5, V.y + 2 + (i * .7 % 3) - i * .2, .6, .6, 0, W, 0); }
  }
  /* doigt -> monde */
  function world(cx, cy, o) { const a = V.x + (cx - V.cw / 2) / V.s, b = (V.y - (cy - V.ch / 2) / V.s) / KY; o.x = City.wx(a, b); o.y = City.wy(a, b); return o; }
  const screen = (x, y, z = 0) => [(vx(x, y) - V.x) * V.s + V.cw / 2, V.ch / 2 - (vy(x, y) * KY + z * KZ - V.y) * V.s];
  return { vue, prendre, glisse, loupe, recadre, env, cam, hint, ghost, build, frame, fx, world, screen, mstage, tier, up3, ESP, setEpi: e => { epi = e; }, burst, COL, snap: () => { Object.assign(cam, S.view); } };
})();
