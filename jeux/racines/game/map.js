'use strict';
/* Racines - generation des quartiers. Repere monde aligne sur les rues ; la camera est tournee de YAW. */
const City = (() => {
  const YAW = 26 * Math.PI / 180, C = Math.cos(YAW), S = Math.sin(YAW);
  const LX0 = -6.2, LY0 = -4, LW = 12.4, LH = 31, GW = 64, GH = 128;         // carte de vie, en repere vue
  const RW = 192, RH = 480;                                                  // trame du terrain
  const PX = 5.55, PY0 = 0, PY1 = 23.2;                                      // zone jouable, en repere vue
  const vx = (x, y) => x * C - y * S, vy = (x, y) => x * S + y * C;
  const wx = (a, b) => a * C + b * S, wy = (a, b) => -a * S + b * C;
  const RNG = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const Q_ = { YARD: 0, STREET: 1, BLD: 2, CANAL: 3, RAIL: 4, OUT: 5 };

  function make(seed, q) {
    for (let k = 0; k < 40; k++) { const m = attempt(seed + k * 101, q); if (m) return m; }
    throw Error('quartier impossible');
  }
  function attempt(seed, q) {
    const rnd = RNG(seed), sc = q.sc, m = Object.assign(Object.create(proto), { seed, sc, bld: [], nodes: [], edges: [], P: [], deco: [] });
    const line = (a, b) => { const o = []; for (let v = a + rnd() * 2; v < b; v += 3.5 + rnd() * 1.1) o.push(v); return o; };
    const X = line(-11, 22), Y = line(-13, 30), nx = X.length, ny = Y.length;
    // ligne speciale : canal ou voie ferree, au milieu de la carte
    let sp = -1;
    if (sc === 'canal' || sc === 'gare' || (sc === 'large' && rnd() < .6)) {
      let b = 9; for (let j = 0; j < ny; j++) { const d = Math.abs(Y[j] * C + 0 - 12.3); if (d < b) { b = d; sp = j; } }
    }
    const kind = sp < 0 ? '' : sc === 'gare' ? 'rail' : sc === 'canal' ? 'canal' : rnd() < .5 ? 'rail' : 'canal';
    const half = j => j === sp ? (kind === 'canal' ? .85 : .62) : .5;
    // carrefours et rues
    const id = (i, j) => i * ny + j;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = vx(X[i], Y[j]), b = vy(X[i], Y[j]);
      m.P.push({ x: X[i], y: Y[j], in: a > -PX - 1.6 && a < PX + 1.6 && b > PY0 - 1.6 && b < PY1 + 1.6, e: [] });
    }
    const inside = (x, y, k) => { const a = vx(x, y), b = vy(x, y); return a > -PX + k && a < PX - k && b > PY0 + k && b < PY1 - k; };
    let bridges = [];
    if (kind === 'canal') { const c = []; for (let i = 0; i < nx; i++) if (Math.abs(vx(X[i], Y[sp])) < PX - .3) c.push(i); if (c.length < 2) return null; bridges = [c[0], c[c.length - 1]]; }
    const addE = (a, b, i, j, hor) => {
      const A = m.P[a], B = m.P[b]; if (!A.in || !B.in) return;
      if (hor && j === sp) return;                                            // le canal et la voie ne sont pas des rues
      if (!hor && kind === 'canal' && (j === sp || j === sp - 1)) { if (!bridges.includes(i)) return; }
      const e = { a, b, x0: A.x, y0: A.y, x1: B.x, y1: B.y, hor, len: Math.hypot(B.x - A.x, B.y - A.y), i: m.edges.length, block: 0 };
      A.e.push(e.i); B.e.push(e.i); m.edges.push(e);
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (i + 1 < nx) addE(id(i, j), id(i + 1, j), i, j, true); if (j + 1 < ny) addE(id(i, j), id(i, j + 1), i, j, false); }
    m.X = X; m.Y = Y; m.sp = sp; m.kind = kind; m.bridges = bridges.map(i => X[i]);
    // ilots
    const blocks = [];
    for (let i = 0; i + 1 < nx; i++) for (let j = 0; j + 1 < ny; j++) {
      const b = { x0: X[i] + .5, x1: X[i + 1] - .5, y0: Y[j] + half(j), y1: Y[j + 1] - half(j + 1), i, j, use: '' };
      b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2; b.a = vx(b.cx, b.cy); b.b = vy(b.cx, b.cy);
      if (b.a < -9 || b.a > 9 || b.b < -7 || b.b > 32) continue;
      blocks.push(b);
    }
    const near = (a, b, use) => { let o = null, bd = 1e9; for (const k of blocks) { if (k.use || Math.abs(k.a) > PX - 1.2 || k.b < 1.5 || k.b > PY1 - 1.2) continue; const d = Math.hypot(k.a - a, (k.b - b)); if (d < bd) { bd = d; o = k; } } if (o) o.use = use; return o; };
    const M = near(0, 5, 'mere'); if (!M) return null;
    const spots = { 1: [[0, 16.5]], 2: [[-3, 14.5], [2.6, 20.5]], 3: [[3, 13.5], [-3.2, 17.5], [2.2, 21.5]] }[q.hearts];
    if (sc === 'usine') { spots[0] = [3, 13]; spots[1] = [-.5, 20]; }
    const flip = rnd() < .5 && sc !== 'usine' ? -1 : 1, H = spots.map(([a, b]) => near(a * flip, b, 'coeur')); if (H.includes(null)) return null;
    m.mother = { x: M.cx, y: M.cy };
    m.nodes.push({ k: 'mere', x: M.cx, y: M.cy, r: .95 });
    H.forEach((h, i) => { if (Math.hypot(h.cx - M.cx, h.cy - M.cy) < 6) h.bad = 1; m.nodes.push({ k: 'coeur', x: h.cx, y: h.cy, r: 1.05, big: sc === 'usine' && i === H.length - 1 }); });
    if (H.some(h => h.bad)) return null;
    // parcelles
    const lots = [];
    const split = (x0, y0, x1, y1, b) => {
      const w = x1 - x0, h = y1 - y0;
      if (w > 2.35 || (w > 1.75 && w >= h && rnd() < .5)) { const c = x0 + w * (.43 + rnd() * .14); split(x0, y0, c, y1, b); split(c, y0, x1, y1, b); return; }
      if (h > 2.35 || (h > 1.75 && rnd() < .5)) { const c = y0 + h * (.43 + rnd() * .14); split(x0, y0, x1, c, b); split(x0, c, x1, y1, b); return; }
      lots.push({ x0, y0, x1, y1, w, h, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, use: '', b });
    };
    for (const b of blocks) if (!b.use) split(b.x0 + .14, b.y0 + .14, b.x1 - .14, b.y1 - .14, b);
    m.blocks = blocks;
    // terre et eau : assez pres au depart, puis espacees
    const dist = (l, n) => Math.hypot(l.cx - n.x, l.cy - n.y);
    const place = (k, want, gap, near0) => {
      let c = 0;
      for (let t = 0; t < 900 && c < want; t++) {
        const l = lots[rnd() * lots.length | 0]; if (l.use || !inside(l.cx, l.cy, .75)) continue;
        const dm = dist(l, m.nodes[0]); if (c < near0 ? (dm > 4.6 || dm < 1.9) : false) continue;
        let ok = true; for (const n of m.nodes) { const g = n.k === k ? gap : n.k === 'coeur' ? 1.9 : 1.35; if (dist(l, n) < g) { ok = false; break; } } if (!ok) continue;
        l.use = k; c++; m.nodes.push({ k, x: l.cx, y: l.cy, r: .55, lot: l });
      }
      return c;
    };
    const wn = kind === 'canal' ? 5 : 8, sn = sc === 'tours' ? 10 : 13;
    if (place('eau', wn, 3.1, 2) < wn - 2 || place('terre', sn, 2.1, 3) < sn - 4) return null;
    const ws = m.nodes.filter(n => n.k === 'eau'); ws.forEach((n, i) => { n.w = i === 0 ? 0 : i === 1 ? 1 : (rnd() * 3 | 0); });     // 0 flaque, 1 fontaine, 2 citerne
    if (kind === 'canal') for (let i = 0; i < 4; i++) { const a = -4.2 + i * 2.8, y = Y[sp], x = (a + y * S) / C; if (inside(x, y, .3)) m.nodes.push({ k: 'eau', x, y, r: .8, w: 3 }); }
    // batiments
    const T = { faub: [['mais0', 'mais1', 'mais2'], ['imm0', 'atel'], ['imm1', 'hang']], canal: [['mais0', 'mais1', 'mais2'], ['imm0', 'atel'], ['hang', 'imm1']], gare: [['mais1', 'mais2'], ['atel', 'imm0'], ['hang', 'imm1']], tours: [['tour0', 'mais2'], ['imm0', 'imm0'], ['tour1', 'imm1']], usine: [['cuve', 'mais2'], ['atel', 'imm0'], ['hang', 'cuve2']], large: [['mais0', 'mais1', 'mais2', 'tour0', 'cuve'], ['imm0', 'atel'], ['imm1', 'hang', 'tour1']] }[sc];
    for (const l of lots) {
      if (l.use) continue;
      const r = rnd();
      if (r < .2) { l.use = 'cour'; m.deco.push({ k: r < .07 ? 'car' : r < .15 ? 'mort' : 'banc', x: l.cx + (rnd() - .5) * .5, y: l.cy + (rnd() - .5) * .5, v: rnd() }); continue; }
      l.use = 'bat';
      let ty, z, rot = 0;
      if (l.w > 1.75 && l.h > 1.75) { ty = T[2][rnd() * T[2].length | 0]; z = Math.min(l.w, l.h) / 2.12; }
      else if (Math.max(l.w, l.h) > 1.75) { ty = T[1][rnd() * T[1].length | 0]; rot = l.h > l.w ? 1 : 0; z = Math.min(Math.max(l.w, l.h) / 2.12, Math.min(l.w, l.h) / 1.22); }
      else { ty = T[0][rnd() * T[0].length | 0]; z = Math.min(l.w, l.h) / 1.22; }
      z = Math.min(1.12, Math.max(.72, z));
      const big = ty === 'imm1' || ty === 'hang' || ty === 'tour1' || ty === 'cuve2', mid = ty === 'imm0' || ty === 'atel';
      const hx = (big ? .95 : mid ? (rot ? .52 : .95) : .52) * z, hy = (big ? .95 : mid ? (rot ? .95 : .52) : .52) * z;
      m.bld.push({ i: m.bld.length, ty, rot, z, x: l.cx, y: l.cy, hx, hy, crack: 0, dead: 0, g: 0, hard: (big ? 1.5 : mid ? 1.2 : .9) * (ty.startsWith('tour') ? 1.35 : 1), in: inside(l.cx, l.cy, -.3), v: rnd(), roots: 0, sh: 0 });
    }
    m.lots = lots;
    // trame du terrain
    const ter = m.ter = new Uint8Array(RW * RH), ref = m.ref = new Int16Array(RW * RH).fill(-1);
    for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
      const a = LX0 + (i + .5) / RW * LW, b = LY0 + (j + .5) / RH * LH, x = wx(a, b), y = wy(a, b), k = j * RW + i;
      if (a < -PX - .35 || a > PX + .35 || b < PY0 - .4 || b > PY1 + .4) { ter[k] = Q_.OUT; continue; }
      let c = 0;
      if (sp >= 0 && Math.abs(y - Y[sp]) < half(sp)) { c = kind === 'canal' ? Q_.CANAL : Q_.RAIL; if (kind === 'canal') for (const bx of m.bridges) if (Math.abs(x - bx) < .5) c = Q_.STREET; }
      else { for (const v of X) if (Math.abs(x - v) < .5) c = Q_.STREET; for (const v of Y) if (Math.abs(y - v) < .5) c = Q_.STREET; }
      if (c === Q_.STREET || c === Q_.RAIL) { let bd = .75; for (const e of m.edges) { const d = e.hor ? (x > e.x0 - .5 && x < e.x1 + .5 ? Math.abs(y - e.y0) : 9) : (y > e.y0 - .5 && y < e.y1 + .5 ? Math.abs(x - e.x0) : 9); if (d < bd) { bd = d; ref[k] = e.i; } } }
      ter[k] = c;
    }
    const cellOf = (x, y) => { const i = (vx(x, y) - LX0) / LW * RW | 0, j = (vy(x, y) - LY0) / LH * RH | 0; return i < 0 || j < 0 || i >= RW || j >= RH ? -1 : j * RW + i; };
    m.cell = cellOf;
    for (const b of m.bld) for (let x = -b.hx; x <= b.hx; x += .05) for (let y = -b.hy; y <= b.hy; y += .05) { const k = cellOf(b.x + x, b.y + y); if (k >= 0 && ter[k] === 0) { ter[k] = Q_.BLD; ref[k] = b.i; } }
    // acces des coeurs a la rue
    for (const n of m.nodes) if (n.k === 'coeur') { const g = m.street(n.x, n.y); if (!g) return null; n.gate = g; }
    return m;
  }
  /* point de rue le plus proche : { e, t, x, y, d } */
  const proto = {
    street(x, y) {
      let o = null, bd = 1e9;
      for (const e of this.edges) {
        const t = Math.max(0, Math.min(1, ((x - e.x0) * (e.x1 - e.x0) + (y - e.y0) * (e.y1 - e.y0)) / (e.len * e.len)));
        const px = e.x0 + (e.x1 - e.x0) * t, py = e.y0 + (e.y1 - e.y0) * t, d = Math.hypot(px - x, py - y);
        if (d < bd) { bd = d; o = { e: e.i, t, x: px, y: py, d }; }
      }
      return o;
    },
  };
  return { make, vx, vy, wx, wy, YAW, C, S, LX0, LY0, LW, LH, GW, GH, RW, RH, PX, PY0, PY1, Q: Q_, RNG };
})();
if (typeof module !== 'undefined') globalThis.City = City;
