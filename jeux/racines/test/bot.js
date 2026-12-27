/* Joueur artificiel a reflexes humains : une decision toutes les `rea` secondes, traces imparfaits, aucune triche. */
const Bot = {
  make(o = {}) { return { t: 1.5, rea: o.rea || 1.25, skill: o.skill === undefined ? 1 : o.skill, ani: o.ani === undefined ? 0 : o.ani, n: 0, no: new Map() }; },
  /* appele a chaque pas ; agit quand son delai est ecoule */
  tick(b, S) {
    if (S.pick) { b.pt = (b.pt || 0) + 1; if (b.pt > 60) { b.pt = 0; const pref = [1, 8, 0, 3, 12, 6, 14, 4, 15, 2, 7, 11, 13, 5, 9, 10]; let k = 0, v = 99; S.pick.forEach((d, i) => { const p = b.skill > .5 ? pref.indexOf(d) : Math.random() * 16; if (p < v) { v = p; k = i; } }); S.choose(k); } return; }
    b.t -= S.DT; if (b.t > 0 || S.over || S.zen) return; b.t = b.rea * (.6 + Math.random() * .8); b.n++;
    const hy = Math.hypot, R = Math.random;
    // 0. le feu : trancher devant ; les vannes : ouvrir quand ca vaut le coup
    const fe = S.fires.find(f => !f.bas && !f.coupe && f.t > (b.skill > .5 ? .9 : 2.5)); if (fe) { const i = Math.max(1, Math.floor(fe.p) - 5 - (R() * 4 | 0)); if (S.tranche(fe.r.x[i], fe.r.y[i], .8)) { b.t = .8 * b.rea; return; } }
    for (const n of S.N) if (n.k === 'vanne' && n.lnk && n.cd <= 0) { const c = S.mob.filter(m => !m.wreck && m.ty !== 3 && hy(m.x - n.x, m.y - n.y) < S.FR - .4).length; if (c > (b.skill > .5 ? 0 : 1) || S.fires.some(f => !f.bas && hy(f.x - n.x, f.y - n.y) < S.FR - .5) || (S.q.fioul && R() < .1)) { S.ouvre(n); return; } }
    // 1. recoudre
    for (const c of S.cuts) if (c.t > .7 && S.sap >= 4 && !S.mob.some(m => !m.wreck && m.ty !== 3 && hy(m.x - c.x, m.y - c.y) < .5)) { S.mend(c); return; }
    // 2. animaux
    for (let k = 0; k < b.ani; k++) if (S.cd[k] <= 0 && R() < .5) {
      if (k < 2) { let t = null, v = k ? 1 : 0; for (const m of S.mob) if (!m.wreck && (k || m.ty !== 3) && S.seen(m.x, m.y)) { const c = S.mob.filter(q => !q.wreck && hy(q.x - m.x, q.y - m.y) < 2).length + (hy(m.x - S.mo.x, m.y - S.mo.y) < 7 ? 1 : 0) + (k && m.ty === 3 ? 1 : 0); if (c > v) { v = c; t = m; } } if (t) { S.cast(k, t.x, t.y); return; } }
      else { const h = S.N.find(n => n.k === 'coeur' && !n.dead && n.att > 0) || S.N.find(n => n.sp >= 0 && n.age < 40); if (h) { S.cast(2, h.x, h.y); return; } }
    }
    const res = S.season < 2 ? 12 : S.season === 2 && S.ts > S.q.dur[2] * .55 ? S.cap * .5 : S.season === 3 ? S.cap * .45 : 18;
    // 3. planter
    for (const n of S.N) if (n.k === 'terre' && n.lnk && n.sp < 0) {
      const ct = [0, 0, 0]; for (const q of S.N) if (q.sp >= 0) ct[q.sp]++;
      let s; if (b.skill < .5) s = R() * 3 | 0; else { const w = S.N.some(q => q.k === 'eau' && q.res > 0 && hy(q.x - n.x, q.y - n.y) < 2.7); const st = S.cross.some(c => hy(c.x - n.x, c.y - n.y) < 2); s = w && ct[1] < 3 ? 1 : ct[2] < 1 && ct[0] ? 2 : st && ct[0] < 5 ? 0 : ct[1] <= ct[0] ? 1 : ct[0] <= ct[2] * 1.5 ? 0 : 2; }
      if (S.sap >= S.plantCost(s) + res * .5) { S.plant(n, s); return; } if (R() < .6) return;
    }
    if (S.season < 3 && S.sap > S.cap * .6) { const n = S.N.find(n => n.sp >= 0 && n.lnk && n.age < 50); if (n && S.feed(n)) return; }
    // 3 bis. les anneaux : une boucle autour du moteur mure, qui se referme sur la racine d'approche
    if (S.q.ann && S.t > 40 && S.sap > S.cap * .55) for (const n of S.N) if (n.k === 'coeur' && !n.dead && n.arm && S.seen(n.x, n.y, -.6) && !(b.no.get(n) > S.t)) {
      let o = null, od = 1e9; for (const r of S.roots) if (r.on && r.alive) for (let i = 0; i <= r.g; i += 2) { const d = Math.abs(hy(r.x[i] - n.x, r.y[i] - n.y) - 2.15); if (d < od) { od = d; o = { x: r.x[i], y: r.y[i] }; } }
      if (!o || od > 1.2) continue; if (!S.begin(o.x, o.y)) continue; const a0 = Math.atan2(o.y - n.y, o.x - n.x), d0 = hy(o.x - n.x, o.y - n.y), sg = R() < .5 ? 1 : -1; for (let i = 1; i <= 40; i++) { const a = a0 + sg * i / 40 * 6.283, d = i < 5 || i > 36 ? d0 : 2.15 + (R() - .5) * .15; S.drag(n.x + Math.cos(a) * d, n.y + Math.sin(a) * d); } S.drag(o.x, o.y);
      if (S.P.end && S.P.ok && S.P.cost < S.sap && S.commit()) { b.t += 2.2; b.no.set(n, S.t + 12); return; } S.cancel(); b.no.set(n, S.t + 7);
    }
    // 4. tracer : meilleur rapport valeur / cout
    if (S.sap < res + 6) return; let best = null, bv = 0;
    for (const n of S.N) {
      if (n.lnk || n.k === 'mere' || !S.seen(n.x, n.y, -.1) || S.roots.some(r => r.on && r.end && r.end.n === n)) { if (n.k !== 'coeur' || n.dead || !n.lnk) continue; const c = S.links.filter(l => l.n === n).length; if (c > 2) continue; }
      let v = n.k === 'eau' ? (n.res > 20 ? 5.5 : 0) : n.k === 'terre' ? 4 : n.dead ? 0 : n.k === 'vanne' ? 4 : n.k === 'lampe' ? 3.5 : S.t > 45 ? 7 : 1.5; if (S.season > 2) v = n.k === 'coeur' ? 7 : v * .3; if (!v || b.no.get(n) > S.t) continue;
      let o = null, od = 1e9; for (const q of S.N) if (q.lnk && q !== n && (q.k !== 'coeur' || q.dead)) { const d = hy(q.x - n.x, q.y - n.y); if (d < od) { od = d; o = { x: q.x, y: q.y }; } } for (const r of S.roots) if (r.on && r.alive) for (let i = 0; i <= r.g; i += 3) { const d = hy(r.x[i] - n.x, r.y[i] - n.y); if (d < od) { od = d; o = { x: r.x[i], y: r.y[i] }; } }
      if (!o || od > 11) continue; const s = v / (od + 1.5) * (.75 + R() * .5); if (s > bv) { bv = s; best = { n, o }; }
    }
    if (!best) return; const { n, o } = best; let bc = 1e9, bk = 0;
    const line = k => { const f = S.begin(o.x, o.y); if (!f) return false; const dx = n.x - o.x, dy = n.y - o.y, m = 14; for (let i = 1; i <= m; i++) { const t = i / m, h = Math.sin(t * Math.PI) * k; S.drag(o.x + dx * t - dy * h + (R() - .5) * .12, o.y + dy * t + dx * h + (R() - .5) * .12); } return true; };
    for (const k of b.skill > .5 ? [0, .22, -.22] : [0]) { if (!line(k)) return; if (S.P.cost < bc && S.P.end) { bc = S.P.cost; bk = k; } S.cancel(); }
    if (bc > 1e8) { b.no.set(n, S.t + 25); return; } if (S.sap - bc < res && !(n.k === 'coeur' && S.sap > bc)) return; if (line(bk)) { if (S.P.end) { S.commit(); b.t += .7; } else { S.cancel(); b.no.set(n, S.t + 6); } }
  },
};
if (typeof module !== 'undefined') module.exports = Bot;
