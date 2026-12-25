'use strict';
/* Le Souffleur - donne vie à un verre : organes accrochés au profil réellement soufflé, regard, respiration. Deux couches de sprites autour d'une passe de verre. */
const Cre = (() => {
  const A = ATLAS, { sin, cos, max, min, abs, PI } = Math, N = G.SAMP;
  /* [sprite, hauteur 0-1 depuis le col, côtés (1 centre, 2 paire), x en rayons, taille, angle, couche (0 derrière, 1 devant), battement, vitesse, teinte (0 propre, 1 verre, 2 feu)] */
  const B = [
    { e: [.40, .40, .36], m: .60, f: [['nageoire', .54, 2, .90, .58, .15, 0, .28, 5, 1], ['couronne', .06, 1, 0, .62, 0, 0, .05, 3, 1], ['queue', .93, 1, 0, .42, -PI / 2, 0, .3, 5, 1], ['epine', .28, 2, .94, .5, -1.0, 0, .05, 2, 1], ['epine', .76, 2, .90, .5, -2.1, 0, .05, 2, 1]] },
    { e: [.33, .40, .46], k: [.46, .52], f: [['aile', .44, 2, .80, .52, -1.0, 0, .12, 2, 1], ['oreille', .13, 2, .82, .52, -.35, 0, .06, 3, 1], ['patte', .985, 2, .34, .55, 0, 1, 0, 0, 0]] },
    { e: [.30, .42, .32], k: [.38, .50], f: [['palme', .50, 2, .88, .72, -.95, 0, .22, 4, 1], ['patte', .985, 2, .42, .72, 0, 1, 0, 0, 0], ['couronne', .03, 1, 0, .34, 0, 0, .1, 3, 1]] },
    { e: [.12, .62, .42], m: .2, f: [['ailelib', .30, 2, .55, 1.05, .34, 0, .20, 26, 1], ['ailelib', .37, 2, .55, .92, -.12, 0, .20, 26, 1], ['antenne', .035, 2, .5, .55, 0, 0, .1, 3, 1]] },
    { e: [.36, .34, .34], m: .50, f: [['tentacule', .60, 2, .62, .62, .12, 0, .16, 2.1, 1], ['filament', .72, 2, .40, .66, .1, 0, .18, 1.7, 1], ['filament', .9, 1, 0, .78, 0, 0, .14, 1.5, 1], ['couronne', .03, 1, 0, .5, 0, 0, .08, 2, 1]] },
    { e: [.36, .22, .34], m: .52, f: [['palme', .34, 2, .90, .66, .30, 0, .16, 2.4, 1], ['palme', .74, 2, .82, .62, -.70, 0, .16, 2.4, 1], ['carapace', .80, 1, 0, .42, 0, 1, 0, 0, 1], ['dard', .99, 1, 0, .4, 0, 0, .2, 2, 1]] },
    { e: [.24, .50, .40], m: .36, st: 1, f: [['aile', .34, 2, .55, .50, .42, 0, .34, 30, 1], ['antenne', .03, 2, .45, .58, 0, 0, .12, 4, 1], ['dard', .985, 1, 0, .62, 0, 0, .05, 3, 0], ['patte', .60, 2, .98, .28, .9, 0, .1, 5, 0]] },
    { e: [.21, .48, .40], m: .30, w: 1, f: [['oreille', .10, 2, .74, .62, -.30, 0, .07, 2, 1], ['tentacule', .92, 1, .72, .62, 2.35, 0, .16, 1.8, 1], ['moustache', .275, 2, .62, .55, 0, 1, .06, 3, 0], ['patte', .985, 2, .40, .5, 0, 1, 0, 0, 1]] },
    { e: [.36, .40, .38], m: .50, f: [['tentacule', .70, 2, .92, .60, .75, 0, .16, 2.2, 1], ['tentacule', .84, 2, .80, .64, .32, 0, .18, 2.0, 1], ['tentacule', .96, 2, .34, .66, .05, 0, .16, 1.8, 1]] },
    { e: [.17, .46, .42], m: .25, f: [['antenne', .03, 2, .5, .58, 0, 0, .12, 3, 1], ['patte', .29, 2, .98, .34, .6, 0, .15, 5, 0], ['patte', .55, 2, .98, .34, .6, 0, .15, 5.5, 0], ['patte', .81, 2, .98, .34, .6, 0, .15, 6, 0]] },
    { e: [.50, .42, .34], m: .62, f: [['aile', .40, 2, .82, .44, .20, 0, .30, 9, 1], ['grelot', 1.03, 1, 0, .95, 0, 1, .4, 3, 0], ['couronne', .03, 1, 0, .44, 0, 0, .06, 2, 1]] },
    { e: [.40, .58, .26], m: .54, f: [['nageoire', .56, 2, .92, .52, -.55, 0, .22, 2.6, 1], ['queue', .97, 1, 0, .56, -PI / 2, 0, .22, 2.6, 1], ['antenne', .03, 2, .15, .5, .2, 0, .1, 2, 1]] },
    { e: [.07, .62, .30], k: [.13, .50], f: [['aile', .74, 2, .80, .60, .10, 0, .12, 2, 1], ['couronne', .015, 1, 0, .34, 0, 0, .05, 2, 0]] },
    { e: [.32, .42, .38], m: .47, f: [['aile', .36, 2, .82, .72, .35, 0, .20, 4, 2], ['corne', .07, 2, .72, .52, .15, 0, .03, 2, 0], ['flamme', .99, 1, 0, .62, PI, 0, .1, 7, 0], ['epine', .62, 2, .95, .5, -1.4, 0, .03, 2, 2]] },
    { e: [.30, .42, .36], m: .42, w: 1, f: [['oreille', .09, 2, .78, .80, -.32, 0, .08, 2.5, 1], ['queue', .90, 1, .55, .86, -.35, 0, .16, 2.2, 1], ['moustache', .40, 2, .60, .6, 0, 1, .06, 3, 0], ['patte', .985, 2, .38, .5, 0, 1, 0, 0, 1]] },
    { e: [.30, .42, .36], k: [.41, .48], f: [['aile', .42, 2, .82, .82, .30, 0, .24, 4, 2], ['flamme', .02, 1, 0, .60, 0, 0, .08, 8, 0], ['flamme', .98, 1, 0, .85, PI, 0, .12, 6, 0], ['flamme', .95, 2, .3, .62, -2.7, 0, .14, 6.5, 0]] },
  ];
  B.forEach(b => b.f.forEach(f => { f[0] = A[f[0]]; if (!f[0]) throw Error('organe'); }));
  const rad = (q, v) => { const f = min(N - 1.001, max(0, v * N - .5)), k = f | 0; let r = q[k] * (1 - f + k) + q[k + 1] * (f - k); if (v > .9) r *= Math.sqrt(max(.02, 1 - ((v - .9) / .1) ** 2)); if (v < .08) r *= .55 + v * 5.6; return r; };
  const W = G.rgba(1, 1, 1, 1); let co = 1, si = 0;
  /* D : pose du verre (voir G.glass) ; open : 0 dort, 1 éveillé ; lx,ly : regard (-1..1) */
  function draw(D, sp, E, slot, q, o, seed, lx, ly) {
    const b = B[sp], t = E.t + seed * 7.3, L = D.L, lum = min(1.15, .42 + E.m[2] * .35 + E.f * .42), al = D.al; let S = 0; for (let i = 0; i < N; i++) S += q[i]; S = .55 * S / N + .22 * L * .5; co = cos(D.rot); si = sin(D.rot);
    const br = D.sx; D.sx = br * (1 + .018 * sin(t * 2.2)); const k = D.sy;
    const c = D.c, tint = G.rgba((c[0] * .72 + .30) * lum * al, (c[1] * .72 + .30) * lum * al, (c[2] * .72 + .30) * lum * al, al), fire = G.rgba(1 * al, .42 * al, .12 * al, al * .9), wh = G.rgba(lum * al, lum * al, lum * al, al);
    for (let lay = 0; lay < 2; lay++) {
      if (lay) { G.flush(); G.glass(D, E, slot, q); }
      for (let i = 0; i < b.f.length; i++) {
        const f = b.f[i]; if (f[6] !== lay) continue; const g = max(0, min(1, o * 2.6 - i * .3)), pop = g < 1 ? g * (1 + 1.2 * (1 - g)) : 1; if (pop <= 0) continue;
        const R = rad(q, min(f[1], .985)) * D.sx, y = -f[1] * L * D.sy, z = f[4] * S * k * pop, an = f[5] + f[7] * sin(t * f[8] + i), cc = f[9] === 0 ? wh : f[9] === 1 ? tint : fire, bend = D.bend * Math.pow(f[1], 1.6);
        if (f[2] === 1) { const x = f[3] * R + bend; G.spr(f[0], D.x + x * co - y * si, D.y + x * si + y * co, z, z, an + D.rot, cc); }
        else for (let s = -1; s < 2; s += 2) { const x = s * f[3] * R + bend; G.spr(f[0], D.x + x * co - y * si, D.y + x * si + y * co, s * z, z, s * an + D.rot, cc); }
      }
    }
    if (o > .25) {                                                    // visage
      const e = b.e, R = rad(q, e[0]) * D.sx, z = min(e[2] * S * 1.45 * k, R * .62), y = -e[0] * L * D.sy, bend = D.bend * Math.pow(e[0], 1.6), bl = (t * .37 % 1) > .965 ? .12 : 1, op = min(1, (o - .25) * 2.2) * bl, px = lx * .15 * z, py = ly * .13 * z;
      for (let s = -1; s < 2; s += 2) { const x = s * min(e[1] * R, max(R - z * .30, z * .34)) + bend, wx = D.x + x * co - y * si, wy = D.y + x * si + y * co; G.spr(A.oeil, wx, wy, z, z * op, D.rot, wh); if (op > .3) G.spr(A.pupille, wx + px * co - py * si, wy + px * si + py * co, z * .66, z * .66 * min(1, op), D.rot, wh); }
      const mv = b.k ? b.k[0] : b.m; if (mv) { const my = -mv * L * D.sy, bx = D.bend * Math.pow(mv, 1.6), wx = D.x + bx * co - my * si, wy = D.y + bx * si + my * co; b.k ? G.spr(A.bec, wx, wy, b.k[1] * S * k * .9, b.k[1] * S * k * .9, D.rot, wh) : G.spr(A.pupille, wx, wy, z * .22, z * (.13 + .05 * sin(t * 1.3)), D.rot, wh); }
    }
    D.sx = br;
  }
  return { draw, stripes: sp => B[sp].st ? 1 : 0 };
})();
