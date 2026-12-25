/* Robot : une action toutes les ~1,3 s, comme un pouce humain. Plusieurs strategies tres differentes. */
const C = require('../game/core.js'), { D, COL, rowOf } = C;
const POL = {
  passif: { board: 'rand', max: 99, sack: 1, feed: 45, arrange: 0, inc: 0, route: 'rand' },
  hasard: { board: 'rand', max: 99, sack: .5, feed: 50, arrange: -1, inc: .3, route: 'rand' },
  charbon: { board: 'coal', max: 5, sack: 9, feed: 78, arrange: 1, inc: 1, route: 'coal' },
  monde: { board: 'any', max: 99, sack: 1, feed: 65, arrange: 1, inc: 1, route: 'home' },
  harmonie: { board: 'link', max: 9, sack: 1, feed: 65, arrange: 1, inc: 1, route: 'rand' },
  retour: { board: 'any', max: 9, sack: 1, feed: 65, arrange: 1, inc: 1, route: 'home' },
  peu: { board: 'link', max: 3, sack: 2, feed: 70, arrange: 1, inc: 1, route: 'rand' },
  adroit: { board: 'mix', max: 10, sack: 2, feed: 70, arrange: 1, inc: 1, route: 'mix' },
};
const PV = { charbon: 1.5, braise: 1.2, souffle: 1.4, chaleur: 1, salon: 1.1, lueur: .9, entrain: .8, lumiere: .8, soin: .8, echo: .8, don: .6 };
function val(R) {                                   // qualite d'un placement
  let v = 0; const n = R.W.length, g = R.obj.gamelle, c = R.inc && R.inc.t > -2.5 ? R.inc : null;
  for (let i = 0; i < R.S.length; i++) {
    const p = R.S[i]; if (!p) continue; const r = rowOf(i), W = R.W[r]; v -= r * .12 * (W.t === 'serre' ? 0 : 1) + (R.w > n - 1 - r - .1 ? 3 : 0);
    let nl = 0, nd = 0; for (const d of [-1, 1]) { const e = i % COL + d; if (e < 0 || e >= COL) continue; const q = R.S[i + d]; if (!q) continue; const x = C.rel(p, q, g); if (x > 0) nl++; if (x < 0 && W.t !== 'theatre') nd++; if (['chaleur', 'lumiere', 'entrain'].includes(p.d.p)) v += .5; if (p.f < 40 && q.d.p === 'chaleur') v += .8; if (C.duoOf(p.d.id, q.d.id) && !R.used['d' + C.duoOf(p.d.id, q.d.id)]) v += 1.5; }
    v += nl * .9 - nd * 1.3 + (W.t !== 'voiture' ? .3 : 0);
    if (c) {
      if (c.k === 'vitre' && c.s === i) v += p.d.t === 'artisan' ? 3 : -4; if (c.k === 'tunnel' && !C.has(R, r, 'lumiere')) v -= 1.2; if (c.k === 'feu' && c.list.some(f => f.s === i)) v -= 3; if (c.k === 'lampe' && c.row === r && !C.has(R, r, 'lumiere')) v -= 2.5;
      if (c.k === 'ombre' && c.s >= 0 && rowOf(c.s) === r && Math.abs(c.s - i) === 1) v -= 5;
    }
  }
  if (c && c.k === 'dispute') { const a = R.S.indexOf(c.a), b = R.S.indexOf(c.b); if (Math.abs(a - b) === 1 && rowOf(a) === rowOf(b)) v -= 9; }
  if (c && c.k === 'pont') for (let r = 0; r < n; r++) v -= 6 * Math.max(0, C.inRow(R, r) - c.need);
  if (c && c.k === 'cote') v += 3 * Math.min(c.need, C.inRow(R, 0));
  return v;
}
function improve(R) {
  const base = val(R); let bv = base + .35, ba = -1, bb = -1; const S = R.S;
  for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { if (!S[a] && !S[b]) continue; if (R.inc && R.inc.k === 'ombre' && (R.inc.s === a || R.inc.s === b)) continue; const t = S[a]; S[a] = S[b]; S[b] = t; const v = val(R); S[b] = S[a]; S[a] = t; if (v > bv) { bv = v; ba = a; bb = b; } }
  if (ba >= 0) { S[ba] ? C.move(R, ba, bb) : C.move(R, bb, ba); return true; } return false;
}
function play(save, name, o = {}) {
  const P = POL[name], R = C.newRun(save, o), rnd = Math.random; let next = 0, guard = 0; const W0 = R.W.length;
  while (!R.over && guard++ < 40000) {
    if (R.phase === 'objet') { C.choose(R, 0); continue; } if (R.phase === 'scene') { if (C.choose(R, rnd() * 2 | 0) == null) C.choose(R, 1); continue; }
    if (R.phase === 'quai') {
      if (P.arrange > 0) for (let i = 0; i < 6 && improve(R); i++);
      const risky = () => R.w + R.wt > .62; let on = R.S.filter(Boolean).length, sk = P.sack === .5 ? rnd() * 2 | 0 : P.sack;
      if (P.arrange > 0 && R.coal < 7) sk = Math.max(sk, 3);
      while (sk-- > 0 && R.sacs && !risky()) C.sack(R);
      while (R.Q.length && on < P.max && !risky()) {
        const s = R.S.indexOf(null); if (s < 0) break; let q = rnd() * R.Q.length | 0;
        if (P.board === 'coal') { q = R.Q.findIndex(p => ['charbon', 'braise', 'souffle'].includes(p.d.p)); if (q < 0) break; }
        if (P.board === 'link' || P.board === 'mix') { let b = -9; R.Q.forEach((p, i) => { let v = P.board === 'mix' ? PV[p.d.p] + (save.home[p.d.id] ? 0 : .3) : 0; for (const x of R.S) if (x) v += .5 * (C.rel(p, x) + C.rel(x, p)); if (v > b) { b = v; q = i; } }); if (P.board === 'mix' && b < .7 && on > 4) break; }
        C.move(R, -1 - q, s); on++; if (P.arrange > 0) improve(R);
      }
      C.depart(R); continue;
    }
    if (R.phase === 'carte') {
      const ns = C.next(R); let b = ns[rnd() * ns.length | 0];
      if (P.route !== 'rand') { let bv = -99; for (const i of ns) { const m = R.map[R.stage + 1][i]; let v = rnd() * .3, h = R.S.filter(p => p && p.d.h === m.h).length; if (P.route !== 'coal') v += h; if (P.route === 'coal') v += m.k === 'houille' ? 3 : 0; if (P.route === 'mix') v += m.k === 'houille' && R.coal < 9 ? 2 : 0; if (v > bv) { bv = v; b = i; } } }
      C.go(R, b); next = 0; continue;
    }
    C.step(R, .05);
    if (R.tt > next) {
      next = R.tt + (P.slow || (P.arrange > 0 ? 1.1 : 1.6)) + rnd() * .5; const c = R.inc;
      if (c && c.k === 'berceuse' && c.t > -1 && P.inc > .5) continue;
      if (c && c.t > 0 && rnd() < P.inc && ['mites', 'feu', 'etoiles', 'neige'].includes(c.k)) { const n = c.k === 'feu' || c.k === 'neige' ? 3 : 2; for (let j = 0; j < n && R.inc === c; j++) { if (c.k === 'mites') C.tap(R, c.list.findIndex(m => m.on)); else if (c.k === 'feu') C.tap(R, c.list[0].s); else C.tap(R, 0); } next = R.tt + .7; if (R.p > 40) continue; }
      if (R.p < P.feed && R.coal >= 1) { C.feed(R); if (R.p < P.feed - 22) C.feed(R); continue; }
      if (R.wh <= 0 && P.inc && (R.w > -.6 || (c && c.k === 'ombre'))) { C.whistle(R); continue; }
      if (P.arrange > 0) improve(R); else if (P.arrange < 0 && rnd() < .3) C.move(R, rnd() * R.S.length | 0, rnd() * R.S.length | 0);
    }
  }
  return { win: R.win, stage: R.stage, homes: R.homes.length, lu: R.lu, lost: R.lost.length, t: R.tt, R, W0 };
}
module.exports = { POL, play, C, D };
POL.moyen = { board: 'link', max: 9, sack: 1, feed: 55, arrange: 1, inc: .6, route: 'home', slow: 2.6 };   // un joueur ordinaire
