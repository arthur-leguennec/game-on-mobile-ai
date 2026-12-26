'use strict';
/* Sept Générations - la vallée à l'écran : pose les pièces selon l'état, anime ce qui vit. */
const Vue = (() => {
  const { V, E, STAT, DYN, put, rgba, BLANC } = G, S58 = .848, TL = GEO.tiles, PXY = Array.from({ length: NT }, (_, i) => TL[i]);
  /* hasard propre à chaque parcelle, toujours le même */
  const h2 = (i, k) => { let t = Math.imul(i * 374761 + k * 668265 + 12345, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1103515245); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const PLT = [[-.38, .40], [.24, .46], [.62, .12], [-.62, .06], [.02, .06], [-.30, -.34], [.34, -.36]];       // places des arbres, du fond vers l'avant
  const ORD = [1, 0, 2, 4, 3, 5, 6], F4 = { verger: 1, saules: 1, chene: 1 };
  const pop = new Float32Array(NT).fill(-9), hl = new Float32Array(NT), seasonOf = new Uint8Array(NT);
  let dirty = 1, t = 0, wipe = null, path = null, cand = [], shake = 0, focus = null, crue = 0, marks = [], ends = 0;
  const cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 };
  const GRIS = rgba(.82, .80, .78, 1), PALE = rgba(.93, .86, .74, 1), VIEUX = rgba(.62, .58, .55, 1);
  /* ---------------------------------------------------------------- cadre */
  function frame() {
    const W = V.W, H = V.H, top = V.top || 60, bot = V.bot || 100;
    let s = Math.min(W / 10.75, (H - top - bot) / 14.6); const lo = -8.95, h = H / s; let y0 = lo - bot / s; if (y0 + h < 8.9 + top / s) y0 = Math.min(8.9 + top / s - h, lo - bot / s + 2.2);
    V.bs = s; V.by = y0 + h / 2; V.bx = 0;
    if (!focus) { cam.tx = 0; cam.ty = V.by; cam.tz = 1; } else { const [x, y] = TL[focus.i]; cam.tz = focus.z || 1.5; const hh = H / s / cam.tz, ww = W / s / cam.tz, lim = Math.max(0, 5.45 - ww / 2); cam.tx = Math.max(-lim, Math.min(lim, x)); cam.ty = y - hh * (.5 - (focus.part ?? .22) - 40 / H); cam.ty = Math.min(cam.ty, 10.8 - hh * .5 + 60 / s / cam.tz); }
    if (!cam.y) { cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz; }
  }
  function apply(dt) {
    const k = 1 - Math.exp(-dt * 5.5); cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.z += (cam.tz - cam.z) * k;
    const s = V.bs * cam.z; V.css = s; V.w = V.W / s; V.h = V.H / s; V.x0 = cam.x - V.w / 2; V.y0 = cam.y - V.h / 2;
    return Math.abs(cam.tx - cam.x) + Math.abs(cam.ty - cam.y) + Math.abs(cam.tz - cam.z) > .01;
  }
  const at = (px, py) => { const x = V.x0 + px / V.css, y = V.y0 + (V.H - py) / V.css; let b = -1, bd = .86; for (let i = 0; i < NT; i++) { const dx = x - TL[i][0], dy = (y - TL[i][1]) / S58, d = Math.sqrt(dx * dx + dy * dy); if (d < bd) { bd = d; b = i; } } return b; };
  const strate = (px, py) => { const y = V.y0 + (V.H - py) / V.css; for (let g = 0; g < 7; g++) if (Math.abs(y - GEO.strates[g]) < GEO.haut / 2) return g + 1; return 0; };
  const scr = i => [(TL[i][0] - V.x0) * V.css, V.H - (TL[i][1] - V.y0) * V.css];
  /* ---------------------------------------------------------------- ce qui ne bouge pas */
  const ease = u => u >= 1 ? 1 : u <= 0 ? 0 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * (u - 1) * (u - 1);
  const POOR = s => { const k = Math.max(0, Math.min(1, (s - 12) / 42)); return rgba(.80 + .20 * k, .74 + .26 * k, .70 + .30 * k, 1); };
  const lvl = () => ST.gen < 2 ? 1 : ST.gen < 4 ? 2 : ST.gen < 6 ? 3 : 4;
  function build() {
    STAT.n = 0; const L = ST.til;
    for (let i = 0; i < NT; i++) {                 // sol
      const q = L[i], [x, y] = TL[i], s = seasonOf[i], k = ease((t - pop[i]) / .55);
      if (q.k === K.CANAL) { const w = s === 3 ? SP.canal3 : SP.canal1; for (const j of NB[i]) { const e = L[j].k; if (e !== K.CANAL && e !== K.EAU || (e === K.CANAL && j < i)) continue; const dx = TL[j][0] - x, dy = TL[j][1] - y, d = Math.hypot(dx, dy), f = e === K.EAU ? .72 : 1; put(STAT, w, x + dx * f / 2, y + dy * f / 2, d * f / 1.60, .95 * k, Math.atan2(dy, dx), BLANC, 0); } put(STAT, s === 3 ? SP.bassin3 : SP.bassin1, x, y, k, k * .86, 0, BLANC, 0); }
      else if (q.k === K.CHAMP) put(STAT, SP['champ' + (i & 1) + '_' + s], x, y, k, k, 0, POOR(q.s), 0);
      else if (q.k === K.PRE) put(STAT, SP['pre' + s], x, y, k, k, 0, POOR(q.s), 0);
      else if (q.k === K.EBOULIS) put(STAT, SP.eboulis, x, y, k, k, 0, s === 3 ? BLANC : PALE, 0);
      else if (q.k === K.LANDE && !q.b) { if (q.ro > .02) put(STAT, SP.souches, x, y + .04, k, k, 0, q.ro > .6 ? BLANC : q.ro > .3 ? GRIS : VIEUX, 0); else put(STAT, SP['lande' + s], x + (h2(i, 1) - .5) * .2, y, (.75 + .3 * h2(i, 2)) * k, (.8 + .2 * h2(i, 3)) * k, 0, BLANC, .004); }
    }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {   // ce qui dépasse, du fond vers l'avant
      const i = ix(r, c), q = L[i], [x, y] = TL[i], s = seasonOf[i], k = ease((t - pop[i]) / .6), sn = s === 3 ? 3 : 1;
      if (q.b && q.b !== 'pont') { if (q.k !== K.FORET || F4[q.b]) { put(STAT, SP[q.b + (F4[q.b] ? s : sn)], x, y, k, k, 0, BLANC, q.b === 'chene' || q.b === 'saules' ? .012 : 0); continue; } }
      if (q.k === K.FORET) {
        const a = q.a, g = a < 8 ? .34 : Math.min(1.12, .42 + a / 62), con = PENTE[i] === 2 ? .85 : r < 4 ? .55 : .14;
        for (let j = 0; j < 7; j++) { const m = ORD[j], u = h2(i, 10 + m), px = x + PLT[m][0] * 1.02 + (h2(i, 20 + m) - .5) * .22, py = y + PLT[m][1] * S58 + (h2(i, 30 + m) - .5) * .14 - .06; const z = g * (.82 + .34 * h2(i, 40 + m)) * ease((t - pop[i] - m * .05) / .6); if (u < con) put(STAT, SP['sapin' + (m & 1) + '_' + sn], px, py, z, z, 0, BLANC, .014 * z); else put(STAT, SP['feu' + (m & 1) + '_' + s], px, py, z, z, 0, h2(i, 50 + m) < .5 ? BLANC : PALE, .018 * z); }
      } else if (q.k === K.MAISON) { put(STAT, SP['village' + (i % 3) + '_' + sn], x, y, k, k, 0, BLANC, 0); if (ST.gen >= 5) put(STAT, SP.poteau, x + .74, y - .1, 1, 1, 0, BLANC, 0); }
      else if (q.k === K.NOUS) put(STAT, SP['nous' + lvl() + '_' + sn], x, y, k * 1.06, k * 1.06, 0, BLANC, 0);
      else if (q.k === K.EAU && ST.fl.pont && r === 7) put(STAT, SP['pont' + sn], x, y - .05, 1, 1, 0, BLANC, 0);
      else if (q.k === K.LANDE && ST.gen === 7 && r < 5 && h2(i, 77) < .5) put(STAT, SP.eolienne, x, y, .8, .8, 0, BLANC, 0);
    }
    STAT.up = 1; dirty = 0;
  }
  /* ---------------------------------------------------------------- ce qui vit */
  const PCOL = [[.98, .84, .86], [1, .95, .7], [.80, .42, .14]];
  const NG = 9, gens = [], NP = 54, parts = [];
  for (let i = 0; i < NG; i++) gens.push({ a: -1, b: -1, u: 0, v: .1, w: 0, k: i % 5 });
  for (let i = 0; i < NP; i++) parts.push({ x: 0, y: 0, vx: 0, vy: 0, r: 0, l: 0 });
  const libre = i => i >= 0 && ![K.FORET, K.EAU, K.ROC].includes(ST.til[i].k);
  function marche(p, dt) {
    if (p.a < 0 || !libre(p.a) || !libre(p.b)) { p.a = p.b = MAISON0; p.u = 1; p.w = Math.random() * 5; } else if (p.w > 0) p.w -= dt;
    else if (p.u >= 1) { p.a = p.b; let n = 0, b = -1; const N = NB[p.a]; for (let j = 0; j < N.length; j++) if (libre(N[j]) && Math.random() * ++n < 1) b = N[j]; if (b < 0) p.w = 4; else { p.b = b; p.u = 0; p.v = .10 + Math.random() * .07; if (Math.random() < .4) p.w = 1 + Math.random() * 4; } }
    else p.u = Math.min(1, p.u + p.v * dt);
    const A = TL[p.a], B = TL[p.b], u = p.u * p.u * (3 - 2 * p.u), mv = p.w <= 0 && p.u < 1;
    put(DYN, p.im || SP['gens' + p.k], A[0] + (B[0] - A[0]) * u + .55 * (h2(p.k, p.a) - .5), A[1] + (B[1] - A[1]) * u - .30 + .2 * h2(p.k, p.b) + (mv ? Math.abs(Math.sin(t * 7 + p.k)) * .03 : 0), p.im ? (B[0] < A[0] ? -1 : 1) : 1.18, p.im ? 1 : 1.18, 0, BLANC, 0);
  }
  const auto = [{ a: -1, b: -1, u: 0, v: .1, w: 3, k: 11, im: null }, { a: -1, b: -1, u: 0, v: .1, w: 9, k: 13, im: null }];
  const halo = (x, y, s, r, g, b) => put(DYN, SP.halo, x, y, s, s, 0, rgba(r, g, b, 0), 0);
  function vivre(dt) {
    DYN.n = 0; const L = ST.til, se = ST.sea, gz = era('guerre') ? 4 : era('fievre') ? 3 : se === 3 ? 4 : NG;
    for (let i = 0; i < NT; i++) {
      const q = L[i], x = TL[i][0], y = TL[i][1], s = seasonOf[i];
      if (q.k === K.PRE && s < 3) for (let j = 0; j < 3; j++) { const v = h2(i, 60) < .35 && j < 2, a = t * .06 * (1 + h2(i, 61 + j)) + j * 2.1 + i; if (v && j > 1) break; put(DYN, v ? SP.vache : SP.mouton, x + Math.sin(a) * .42, y + Math.cos(a * 1.3 + j) * .26, Math.cos(a) > 0 ? 1 : -1, 1, 0, BLANC, 0); }
      else if (q.k === K.CHAMP && s === 2) { put(DYN, SP.foin, x - .3, y - .1, 1, 1, 0, BLANC, 0); put(DYN, SP.foin, x + .28, y + .12, .9, .9, 0, BLANC, 0); }
      if (q.k === K.MAISON || q.k === K.NOUS || q.b === 'auberge') for (let j = 0; j < 3; j++) { const u = (t * .16 + j / 3 + h2(i, 70)) % 1, al = (1 - u) * Math.min(1, u * 6) * (s === 3 ? .55 : .34); put(DYN, SP.fumee, x + .18 + u * .55 + Math.sin(t + j) * .03, y + .5 + u * 1.0, .16 + u * .5, .16 + u * .5, 0, rgba(.95 * al, .92 * al, .9 * al, al), 0); }
      if (q.k === K.LANDE && ST.gen === 7 && (i / COLS | 0) < 5 && h2(i, 77) < .5 && !q.b) for (let j = 0; j < 3; j++) put(DYN, SP.pale, x, y + .69, 1.3, 1.3, t * 1.3 + j * 2.094 + i, BLANC, 0);
      if (q.b === 'mine') { const b = .10 + .05 * Math.sin(t * 5); halo(x, y - .05, .9, b * 2, b * 1.3, b * .5); }
    }
    for (let i = 0; i < gz; i++) marche(gens[i], dt);
    if (ST.gen >= 3) { auto[0].im = ST.gen < 6 ? SP.charrette : SP.tracteur; marche(auto[0], dt); } if (ST.gen >= 7) { auto[1].im = SP.voiture; marche(auto[1], dt); }
    const g = bld('rail'); if (g >= 0) { const u = (t * .07) % 1.6; if (u < 1) put(DYN, SP.train, TL[g][0] - .9 + 1.8 * u * u * (3 - 2 * u), TL[g][1] - .27, Math.min(1, u * 8, (1 - u) * 8), 1, 0, BLANC, 0); }
    /* oiseaux et saison */
    if (se < 3) for (let i = 0; i < 6; i++) { const u = (t * .022 + (i > 3 ? .5 : 0)) % 1, x = -7 + u * 14 + (i % 4) * .34, y = 5.5 - u * 3 + (i > 3 ? -5 : 0) + Math.abs((i % 4) - 1.5) * -.22 + Math.sin(t + i) * .1, f = Math.sin(t * 7 + i * 1.3) > 0; put(DYN, f ? SP.oiseau0 : SP.oiseau1, x + .9, y - .9, .28, .28, 0, rgba(0, 0, 0, .13), 0); put(DYN, f ? SP.oiseau0 : SP.oiseau1, x, y, .32, .32, 0, rgba(.16, .13, .13, .95), 0); }
    for (let i = 0; i < 2; i++) { const u = (t * .011 + i * .5) % 1; put(DYN, SP.fumee, -9 + u * 18, 4 - i * 6, 7, 4, 0, rgba(0, 0, 0, .10), 0); }
    const n = se === 3 ? NP : 22;
    for (let i = 0; i < n; i++) {
      const p = parts[i]; if (p.l <= 0) { p.x = V.x0 + Math.random() * V.w * 1.2 - .1 * V.w; p.y = V.y0 + V.h * (.35 + .7 * Math.random()); p.l = 4 + Math.random() * 5; p.r = Math.random() * 6; p.vx = .2 + Math.random() * .4; p.vy = -.25 - Math.random() * .45; p.l0 = p.l; }
      p.l -= dt; p.x += (p.vx + Math.sin(t * 1.2 + i) * .3) * dt; p.y += p.vy * dt * (se === 3 ? 1.5 : 1); const a = Math.min(1, p.l, (p.l0 - p.l) * 2) * .9;
      if (se === 3) put(DYN, SP.rond, p.x, p.y, .05 + (i % 3) * .018, .05 + (i % 3) * .018, 0, rgba(a, a, a, a), 0);
      else { const c = PCOL[se], z = se === 1 ? .06 : .15; put(DYN, se === 1 ? SP.rond : SP.feuille, p.x, p.y, z, z * (se === 1 ? 1 : .4 + .6 * Math.abs(Math.sin(t * 2 + i))), p.r + t, rgba(c[0] * a, c[1] * a, c[2] * a, a), 0); }
    }
    /* sept couches de terre : celles qui restent à vivre sont dans l'ombre */
    for (let g = 0; g < 7 - ST.gen; g++) put(DYN, SP.px, 0, GEO.strates[g] - (g ? 0 : -.09), 10.42, GEO.haut * (g ? 1.03 : 1.65), 0, rgba(.02, .01, .02, .52), 0);
    if (ST.gen < 8) for (let k = 0; k < 4; k++) put(DYN, SP.croix, -4.9 + k * .26, GEO.strates[7 - ST.gen], .17, .17, 0, k <= ST.sea ? rgba(.98, .80, .42, 1) : rgba(.30, .22, .16, .5), 0);
    /* traces, repères, lanternes */
    for (let i = 0; i < NT; i++) { const w = cand.includes(i) ? 1 : 0; hl[i] += (w - hl[i]) * Math.min(1, dt * 10); if (hl[i] > .02) { const a = hl[i] * (.42 + .10 * Math.sin(t * 5)); put(DYN, SP.hexa, TL[i][0], TL[i][1], 1, S58, 0, rgba(a, a * .96, a * .84, a), 0); } }
    if (path) {
      const c = path.col; for (let j = 0; j < path.p.length; j++) { const x = TL[path.p[j]][0], y = TL[path.p[j]][1]; put(DYN, SP.hexa, x, y, 1.02, S58 * 1.02, 0, rgba(c[0], c[1], c[2], .95), 0); if (j) { const a = TL[path.p[j - 1]][0], b = TL[path.p[j - 1]][1]; for (let k = 0; k < 4; k++) { const u = (k + .5) / 4; put(DYN, SP.croix, a + (x - a) * u, b + (y - b) * u, .22, .22, 0, rgba(1, .97, .9, 1), 0); } } }
      const e = TL[path.p[path.p.length - 1]]; put(DYN, SP.anneau, e[0], e[1], 1.9 + .12 * Math.sin(t * 8), 1.6 + .1 * Math.sin(t * 8), 0, rgba(1, .97, .9, 1), 0);
    }
    for (const m of marks) { const u = (t - m.t) / m.d; if (u > 1 || u < 0) continue; const a = Math.sin(Math.min(1, u * 3) * 1.57) * (1 - u), [x, y] = TL[m.i], z = 1 + ((t * 1.1) % 1) * 1.1; put(DYN, SP.anneau, x, y, 1.7 * z, 1.45 * z, 0, rgba(m.c[0] * a, m.c[1] * a, m.c[2] * a, a * .8), 0); }
    if (!ends && ST.ph === 'jeu') for (const l of ST.lan) { const x = TL[l.t][0], y = TL[l.t][1], b = .5 + .12 * Math.sin(t * 3 + l.t), d = ST.ec > 0 ? 1 : .35; halo(x + .1, y + .12, 2.7, b * .55 * d, b * .44 * d, b * .22 * d); put(DYN, SP.lanterne, x - .06, y - .22 + Math.sin(t * 2 + l.t) * .02, 1.55, 1.55, Math.sin(t * 1.7 + l.t) * .05, d === 1 ? BLANC : GRIS, 0); halo(x + .1, y + .24, .8, b * d, b * .8 * d, b * .4 * d); }
  }
  /* ---------------------------------------------------------------- lumière : saison, époque */
  const SKY = [[[.86, .90, .84], [.93, .88, .74]], [[.80, .88, .86], [.95, .87, .68]], [[.90, .82, .72], [.86, .66, .46]], [[.84, .87, .92], [.76, .79, .88]]];
  const TON = { guerre: [.95, .93, .92, .66], fievre: [.98, 1, .88, .80], froid: [.93, .97, 1.05, .82], sec: [1.06, 1, .86, .92], exode: [1.03, .98, .90, .74], mine: [.96, .95, .97, .84], marine: [1, .99, .96, .96], rail: [1.01, .98, .93, .9], laine: [1.03, 1.01, .95, 1.04], route: [1.02, 1, .95, 1], papier: [1.03, 1, .93, .86], barrage: [.95, .99, 1.03, .88], commencements: [1.02, 1.01, .97, 1.08] };
  function lumiere(dt) {
    const k = Math.min(1, dt * 1.2), c = TON[ST.era] || TON.route, s = SKY[ST.sea]; E.tr += (c[0] - E.tr) * k; E.tg += (c[1] - E.tg) * k; E.tb += (c[2] - E.tb) * k; E.sat += (c[3] - E.sat) * k;
    for (let i = 0; i < 3; i++) { E.h0[i] += (s[0][i] - E.h0[i]) * k; E.h1[i] += (s[1][i] - E.h1[i]) * k; }
    const b = crue > 0 ? 1 : ST.fl.signe ? .45 : ST.fl.poison ? .3 : 0; E.br += (b - E.br) * k; E.fl += ((crue > 0 ? Math.min(1, crue) : 0) - E.fl) * Math.min(1, dt * 2);
  }
  function step(dt) {
    t += dt; E.t = t % 4000; const mv = apply(dt); lumiere(dt); let busy = mv || !!path;
    if (wipe) { wipe.y -= dt * 13; E.fr = wipe.y; for (let i = 0; i < NT; i++) if (TL[i][1] > wipe.y && seasonOf[i] !== wipe.s) seasonOf[i] = wipe.s; dirty = 1; busy = true; if (wipe.y < -11) { E.a = wipe.s; E.on = 0; seasonOf.fill(wipe.s); const f = wipe.cb; wipe = null; f && f(); } }
    if (crue > 0) { crue -= dt; busy = true; shake = Math.max(shake, .25); } if (shake > 0) { shake -= dt; busy = true; E.sx = Math.sin(t * 61) * shake * .12; E.sy = Math.cos(t * 53) * shake * .08; } else E.sx = E.sy = 0;
    if (ends) { E.lac += (ends - E.lac) * Math.min(1, dt * .22); busy = true; }
    for (let i = 0; i < NT; i++) if (t - pop[i] < 1.1) { dirty = 1; busy = true; break; }
    if (dirty) build(); vivre(dt); return busy;
  }
  return {
    step, frame, at, strate, scr, cam, dirty() { dirty = 1; }, pop(i, d = 0) { pop[i] = t + d; dirty = 1; },
    init() { wipe = null; E.on = 0; E.a = ST.sea; seasonOf.fill(ST.sea); dirty = 1; ends = 0; E.lac = -99; marks = []; crue = 0; focus = null; for (const p of gens) p.a = -1; frame(); },
    season(s, cb) { if (s === E.a) return cb && cb(); E.b = s; E.on = 1; E.fr = 11; wipe = { y: 11, s, cb }; },
    path(p, col) { path = p ? { p, col } : null; }, cand(c) { cand = c || []; }, focus(i, part, z) { focus = i >= 0 ? { i, part, z } : null; frame(); },
    mark(i, c = [1, .8, .4], d = 3) { marks = marks.filter(m => m.t + m.d > t); if (i >= 0) marks.push({ i, c, t, d }); }, crue(s) { crue = s; }, shake(s) { shake = s; },
    lac(y) { ends = y; if (y) E.lac = -8; else E.lac = -99; }, get t() { return t; },
  };
})();
