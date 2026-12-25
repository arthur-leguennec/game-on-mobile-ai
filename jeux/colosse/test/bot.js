/* Pilote aux reflexes et a la visee humains, injecte par les tests (jamais livre avec le jeu).
   Il ne voit que ce qu'un joueur voit et n'agit que par le doigt : M.down / M.move / M.release. */
window.BOT = (skill = 1, lent = 1) => {
  const { R, P, H, AIM } = M, gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.0, W = innerWidth, HH = innerHeight, F = Math.min(W, HH * .62) * .34;
  let st = null, wait = .5, tries = 0, goal = null, seen = 0, airT = 0, tapped = false, holdT = 0, sT = 0, g2 = 0, nextTap = 0, songN = -1, songOff = 0, shSeen = 0, prevMode = '';
  const usable = h => h.on && h.off <= 0 && h !== P.h && !(h.t === 13 && R.col >= 0 && h.c !== R.col);
  const solve = (dx, dy, p) => { const v = (5 + (M.vMax() - 5) * p) * M.boost(), g = M.grav(), k = v ** 4 - g * (g * dx * dx + 2 * dy * v * v); if (k < 0) return null; const s = Math.sqrt(k); return Math.atan2(v * v + s, g * dx || 1e-3 * Math.sign(dx || 1)); };
  const pick = () => { const m = M.mains, c = Math.max(P.h.main, 0) || R.prog, up = []; for (let i = 0; i < M.nH; i++) { const h = H[i]; if (!usable(h) || h.t === 8 && M.hot(h) > .3) continue; const dx = h.x - P.x, dy = h.y - P.y, d = Math.hypot(dx, dy); if (d > 9 || d < 1) continue; let s = h.main >= 0 ? (h.main - R.prog) * 3 : dy * .6 - 2 - Math.abs(dx) * .2; if (h.main === R.prog && P.h.main !== R.prog) s = 1; if (h.main >= 0 && h.main > R.prog + 3 + skill) s -= (h.main - R.prog) * 2.5; if (h.t === 1 && P.en < P.enM * .5) s += 7; if (h.goat || h.pom && P.en < P.enM * .7) s += 4; if (h.t === 15) s += 8; if (tries > 3) s += Math.random() * 6; for (let p = .3; p <= 1.001; p += .1) { const a = solve(dx, dy, p + .02); if (a !== null) { up.push({ h, s: s - p, p: Math.min(1, p + .02), a }); break; } } } up.sort((a, b) => b.s - a.s); return up[Math.min(up.length - 1, tries > 5 ? Math.random() * 3 | 0 : 0)]; };
  const aim = (q, n) => { const dx = q.h.x - P.x, dy = q.h.y - P.y, a0 = solve(dx, dy, q.p) ?? q.a, a = a0 + gauss() * .06 * n - (R.wind * .012), p = Math.min(1.05, Math.max(.05, q.p + gauss() * .06 * n)), l = F * (.14 + .86 * p); M.move(W / 2 - Math.cos(a) * l, HH * .6 + Math.sin(a) * l); };
  const stats = window.STATS = { acc: 0, ev: {} };
  return () => {
    const dt = 1 / 120; if (R.ev) stats.ev[R.ev.k] = 1; if (R.over) return; if (M.pano > 0) return;
    if (M.heal) { const w = M.heal; if (w.ok) { if (AIM.down) M.release(); st = null; wait = .4; return; } sT += dt; g2 += dt; const x = W / 2, y = HH * .6;
      if (w.k === 0) { if (!AIM.down && g2 > .4) { M.down(x, y); g2 = 0; } else if (AIM.down) { M.move(x + W * .32 * Math.min(1, g2 / .35), y - 60 * Math.min(1, g2 / .35)); if (g2 > .55) { M.release(); g2 = 0; } } }
      if (w.k === 1) { if (!AIM.down) M.down(x, y); M.move(x + Math.sin(sT * 17) * W * .25, y); }
      if (w.k === 2) { if (w.g) { holdT += dt; if (holdT > .27 && AIM.down) M.release(); } else { if (holdT > 0) holdT = -.2; else holdT = Math.min(0, holdT + dt); if (holdT === 0 && !AIM.down) M.down(x, y); } }
      if (w.k === 3) { const d = ((w.a - w.g + Math.PI * 3) % (2 * Math.PI)) - Math.PI; if (g2 > .3 && d > songOff - .1 && d < .5) { M.down(x, y); M.release(); g2 = 0; songOff = gauss() * .2; } }
      if (w.k === 4) { const inh = w.t % 4 < 2; if (inh !== !!AIM.down) { holdT += dt; if (holdT > .28) { inh ? M.down(x, y) : M.release(); holdT = 0; } } else holdT = 0; } return; }
    if (M.song) { const s = M.song; if (s.ok) return; const i = s.n.findIndex(n => !n.st); if (i >= 0) { if (songN !== i || nextTap !== s) { songN = i; nextTap = s; songOff = gauss() * .13 + (Math.random() < .05 ? .4 : 0); } if (s.t >= s.n[i].t + songOff) { M.down(W / 2, HH / 2); M.release(); } } return; }
    if (R.sh) { shSeen += dt; if (shSeen > .35 + Math.random() * .1 && !AIM.down && P.h && !M.stand(P.h.t)) { M.down(W / 2, HH * .6); st = 'grip'; } if (st === 'grip') return; } else { shSeen = 0; if (st === 'grip') { M.release(); st = null; wait = .3; } }
    if (P.st === 'hang' || P.st === 'stand') {
      airT = 0; tapped = false; if (P.st === 'stand' && P.h.res > .05 && P.en < P.enM * .8 && P.h.t !== 16 && st === null && !(P.h.t === 15)) return; if (P.h.t === 14 && P.h.st < 2.5) return; if (P.h.t === 15 && P.h.st < 3.5) return; if (P.h.b === M.handB && R.ev && R.ev.k === 'main' && R.ev.s < 2) return;
      wait -= dt / lent * (P.h.t === 7 || P.h.t === 8 && M.hot(P.h) > .1 ? 2 : 1); if (wait > 0) return;
      if (st === null) { goal = pick(); if (!goal) { wait = .5; tries++; return; } M.down(W / 2, HH * .6); st = 'aim'; wait = .22 + Math.random() * .15; aim(goal, 1.6 / skill); }
      else if (st === 'aim') { if (AIM.hit && (AIM.hit === goal.h || AIM.hit.y > P.y + 1 || AIM.hit.main > R.prog) || tries > 7) { if (Math.random() < .85) { aim(goal, 0); } M.release(); st = null; wait = .22 + Math.random() * .3 / skill; tries = 0; } else { tries++; if (tries % 4 === 3) goal = pick() || goal; aim(goal, 1.1 / skill); wait = .16 + Math.random() * .1; } }
    } else { if (st === 'aim') { M.release(); st = null; } wait = Math.max(wait, .22 + Math.random() * .2 / skill); if (P.st === 'air') { airT += dt; if (!P.tgt && !tapped && P.vy < 3 && airT > .3 && P.ch > 0 && Math.random() < .03) { tapped = true; M.down(W / 2, HH / 2); M.release(); } } }
  };
};
