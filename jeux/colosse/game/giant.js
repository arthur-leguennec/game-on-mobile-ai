'use strict';
/* Colosse - squelette anime par le code : jambes en cinematique inverse, bras, tete, souffle.
   Toutes les coordonnees de repos sont celles de la sculpture (art/giant.py). */
const K = (() => {
  const { sin, cos, atan2, acos, hypot, max, min, exp, PI, floor } = Math, TAU = PI * 2;
  const NAMES = ['torso', 'head', 'thigh', 'shin', 'foot', 'arm', 'fore', 'hand', 'thighF', 'shinF', 'footF', 'armF', 'foreF', 'handF'];
  const B = {}; for (const n of NAMES) B[n] = { n, c: 1, s: 0, tx: 0, ty: 0, a: 0, m: null };
  const S = { g: null, i: -1, t: 0, ph: 0, aw: 0, walk: 0, walkT: 0, sit: 0, sh: 0, br: 0, inh: 0, bx: 0, by: 0, bR: 34, bA: 0, lid: 0, dx: 0, dy: 0, sc: 0, look: 0, hx: 0, hy: 0, hk: 0, hkT: 0, hop: 0, front: 0 };
  const defs = [], q = { x: 0, y: 0 };
  function def(i, meta, src, det) {
    for (const n in meta) { const m = meta[n]; if (!m.mask) continue; const s = atob(m.mask), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); m.bits = a; }
    defs[i] = { meta, src, det };
  }
  /* masque de matiere : un bit par metre carre, lignes de bas en haut mises bout a bout */
  function inside(n, x, y) {
    const m = defs[S.i].meta[n.replace('F', '')], ix = floor(x - m.x0), iy = floor(y - m.y0), h = Math.ceil(m.y1 - m.y0); if (ix < 0 || iy < 0 || ix >= m.mw || iy >= h) return false;
    const k = iy * m.mw + ix; return (m.bits[k >> 3] >> (7 - (k & 7)) & 1) === 1;
  }
  function set(b, a, px, py, X, Y) { b.a = a; b.c = cos(a); b.s = sin(a); b.tx = X - (b.c * px - b.s * py); b.ty = Y - (b.s * px + b.c * py); }
  function warp(x, y) { const dx = x - S.bx, dy = y - S.by, k = S.bA * exp(-(dx * dx + dy * dy) / (S.bR * S.bR)); q.x = x + dx * k; q.y = y + dy * k; }
  /* point de repos (x,y) porte par l'os b -> monde, dans o.x / o.y */
  function at(b, x, y, o) { if (b === B.torso) { warp(x, y); x = q.x; y = q.y; } o.x = b.c * x - b.s * y + b.tx; o.y = b.s * x + b.c * y + b.ty; }
  const p = { x: 0, y: 0 };
  function leg(H, s, J, ph, ox, oy, a, b2, c) {
    const w = S.walk, g = S.g.mv, ax = J.ankle[0] + g.sa * w * sin(ph) + ox, ay = J.ankle[1] + g.sl * w * max(0, cos(ph)) + oy, hx = H.x + ox, hy = H.y + oy;
    const l1 = hypot(J.knee[0] - J.hip[0], J.knee[1] - J.hip[1]), l2 = hypot(J.ankle[0] - J.knee[0], J.ankle[1] - J.knee[1]), d = min(hypot(ax - hx, ay - hy), l1 + l2 - .02);
    const al = acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), t1 = atan2(ay - hy, ax - hx) + al, kx = hx + l1 * cos(t1), ky = hy + l1 * sin(t1);
    set(a, t1 - atan2(J.knee[1] - J.hip[1], J.knee[0] - J.hip[0]), J.hip[0], J.hip[1], hx, hy);
    set(b2, atan2(ay - ky, ax - kx) - atan2(J.ankle[1] - J.knee[1], J.ankle[0] - J.knee[0]), J.knee[0], J.knee[1], kx, ky);
    set(c, -.16 * w * max(0, cos(ph)) + .10 * w * max(0, sin(ph)), J.ankle[0], J.ankle[1], ax, ay);
  }
  const norm = a => a - TAU * Math.round(a / TAU);
  function limb(J, ox, oy, a1, a2, a3, A, Fo, H, ik) {
    at(B.torso, J.sh[0], J.sh[1], p); const X = p.x + ox, Y = p.y + oy, T = B.torso.a;
    const r1 = atan2(J.elbow[1] - J.sh[1], J.elbow[0] - J.sh[0]), r2 = atan2(J.wrist[1] - J.elbow[1], J.wrist[0] - J.elbow[0]);
    let w1 = T + a1, w2 = T + a1 + a2;
    if (ik > .001) {
      const l1 = hypot(J.elbow[0] - J.sh[0], J.elbow[1] - J.sh[1]), l2 = hypot(J.wrist[0] - J.elbow[0], J.wrist[1] - J.elbow[1]), dx = S.hx - X, dy = S.hy - Y, d = max(l1 * .35, min(hypot(dx, dy), l1 + l2 - .05));
      const al = acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), t = atan2(dy, dx) - al, ex = X + l1 * cos(t), ey = Y + l1 * sin(t);
      const u1 = norm(t - r1), u2 = norm(atan2(Y + d * sin(atan2(dy, dx)) - ey, X + d * cos(atan2(dy, dx)) - ex) - r2); w1 += norm(u1 - w1) * ik; w2 += norm(u2 - w2) * ik;
    }
    set(A, w1, J.sh[0], J.sh[1], X, Y); at(A, J.elbow[0], J.elbow[1], p); set(Fo, w2, J.elbow[0], J.elbow[1], p.x, p.y); at(Fo, J.wrist[0], J.wrist[1], p); set(H, w2 + a3, J.wrist[0], J.wrist[1], p.x, p.y);
  }
  function use(i) {
    const g = GEANTS[i], J = g.J; S.g = g; S.i = i; S.t = 1.7; S.ph = 0; S.aw = S.walk = S.walkT = S.sit = S.sh = S.hk = S.hkT = S.hop = 0; S.sc = 0;
    S.bx = J.pelvis[0] + 2; S.by = (J.pelvis[1] + J.neck[1]) / 2 + 8; S.bR = (J.neck[1] - J.pelvis[1]) * .72; const m = defs[i].meta; for (const n of NAMES) B[n].m = m[n.replace('F', '')]; S.lidM = m.lid; S.eyeM = m.eye; m.eye.net = 1;
  }
  const smooth = x => x * x * (3 - 2 * x);
  function step(dt) {
    const g = S.g, J = g.J, v = g.mv, k = 1 + S.aw * .55; S.t += dt * k;
    let u = S.t; if (v.tick) { const f = u - floor(u); u = floor(u) + smooth(min(1, f * 2.6)); }              // l'automate avance par crans
    S.walk += (S.walkT - S.walk) * min(1, dt * .8); S.hk += (S.hkT - S.hk) * min(1, dt * 2.2); S.sh = max(0, S.sh - dt * .8);
    const dph = v.sf * dt * (v.tick ? (u - S.u0 || 0) / max(dt * k, 1e-6) : 1); S.u0 = u; S.ph += min(dph, .2) * min(1, S.walk * 3);
    S.sc += v.sa * S.walk * Math.abs(cos(S.ph)) * min(dph, .2);
    const w = TAU / v.T; S.br = sin(u * w); S.inh = cos(u * w); S.bA = v.br * S.br * (1 - S.sit * .3);
    const q1 = S.sh * sin(S.t * 41) * .012, q2 = S.sh * sin(S.t * 53 + 1) * .016;
    S.dy = 1.1 * S.br * (v.br > .02 ? 1 : .3) - S.walk * 1.4 * Math.abs(sin(S.ph)) - S.sit * 15 + S.hop; S.dx = v.sw * 40 * sin(u * .43) * (1 - S.sit) + q1 * 30;
    set(B.torso, v.sw * sin(u * .61 + 1) + .03 * S.walk * sin(S.ph) + q1 - S.sit * .05, J.pelvis[0], J.pelvis[1], J.pelvis[0] + S.dx, J.pelvis[1] + S.dy);
    at(B.torso, J.neck[0], J.neck[1], p); set(B.head, B.torso.a + v.sw * 1.6 * sin(u * .47 + 2) - .07 * (1 - S.aw) - S.sit * .17 + S.look + q2, J.neck[0], J.neck[1], p.x, p.y);
    const H = { x: 0, y: 0 }; H.x = J.hip[0] + S.dx; H.y = J.hip[1] + S.dy;
    leg(H, S, J, S.ph, 0, 0, B.thigh, B.shin, B.foot); leg(H, S, J, S.ph + PI, 14, 2, B.thighF, B.shinF, B.footF);
    limb(J, 0, 0, v.sw * 2 * sin(u * .5) - .15 * S.walk * sin(S.ph) + q2, .05 * sin(u * .7) + .10 * S.walk - S.sit * .1, .06 * sin(u * .9), B.arm, B.fore, B.hand, S.hk);
    limb(J, 11, 1, -v.sw * 2 * sin(u * .5) + .15 * S.walk * sin(S.ph) - q2, .06 * sin(u * .6 + 1) + .10 * S.walk - S.sit * .1, .05 * sin(u), B.armF, B.foreF, B.handF, 0);
  }
  return { B, S, NAMES, defs, def, use, step, at, inside };
})();
const GEANT = K.def;
