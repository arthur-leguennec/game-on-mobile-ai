'use strict';
/* Archipel Intérieur - déroulé d'une partie (année, défi, mode libre), sans affichage. */
const Run = (() => {
  const { COL, TRI, PEU, JOI } = Sim;
  const q4 = [[JOI, 6, 6], [TRI, 4, 5], [COL, 8, 3], [PEU, 3, 4]];

  function weather(S, fixed, pool, dens, dur, plus) {
    const bag = pool.slice(); S.wx = [];
    for (let w = 0; w < S.len; w++) {
      const f = fixed[w];
      if (f) { S.wx.push(JSON.parse(JSON.stringify(f))); continue; }
      if (Sim.rnd(S) > dens || !bag.length) { S.wx.push(null); continue; }
      const e = bag.splice(Sim.rnd(S) * bag.length | 0, 1)[0], fx = {};
      for (const k in e[2]) fx[k] = e[2][k] * (dur && +k !== JOI ? dur : 1) + (plus && +k !== JOI && e[2][k] > 1 ? plus : 0);
      S.wx.push({ t: e[0], x: e[1], fx });
    }
  }
  const emptySpot = (S, near) => { const f = Sim.POS.map((_, p) => p).filter(p => !S.isl[p]); f.sort((a, b) => S.fog[a] - S.fog[b] || Sim.NEAR[b].filter(q => S.isl[q]).length - Sim.NEAR[a].filter(q => S.isl[q]).length); return f[near && f.length > 1 ? 1 : 0]; };
  function arrive(R) {               // îles qui apparaissent cette semaine-là
    const S = R.S, C = R.C, out = [];
    if (C.add && C.add[S.week] !== undefined && Sim.at(S, C.add[S.week]) < 0) { const p = emptySpot(S); Sim.put(S, C.add[S.week], p, 4); out.push(p); }
    if (C.wander && C.wander[0] === S.week) { const p = emptySpot(S, 1); if (p !== undefined) { Sim.put(S, C.wander[1], p, 5); S.isl[p].t = C.wander[1] === Sim.RIR ? 3 : 5; out.push(p); } }
    return out;
  }

  /* ---------------------------------------------------------------- l'année */
  function year(seed) { return { mode: 'year', ch: 0, perk: [], rel: { L: 0, K: 0, M: 0, E: 0 }, fl: {}, tot: { fear0: 0, stop: 0, over: 0, born: 0, goals: 0 }, log: [], mem: [], seed: seed | 0, S: null, did: {} }; }
  const def = R => R.mode === 'year' ? Story.CH[R.ch] : R.mode === 'try' ? Story.TRY[R.ch] : R.C;
  function open(R) {
    const C = R.C = def(R), old = R.S;
    const S = Sim.create({ seed: R.seed + R.ch * 7919 + 17, len: C.len, rule: C.rule, perk: R.perk });
    S.grief = C.grief || 0; S.ban = C.ban || ''; S.dact = C.dact || 0; S.nofear = C.nofear || 0; S.tire = R.mode === 'year' && !R.ch ? 0 : 1; S.bmax = Sim.has(S, 'carnet') ? 16 : 12;
    if (R.mode === 'year') {
      if (C.put) for (const [k, p, i] of C.put) Sim.put(S, k, p, i);
      else {
        S.isl = JSON.parse(JSON.stringify(old.isl)).map(q => q && q.k < 10 ? q : null); S.link = old.link.filter(l => S.isl[l[0]] && S.isl[l[1]]); S.ter = old.ter.slice();
        for (const q of S.isl) if (q) { q.i = Math.min(q.i, Sim.cap(q) - 2); if (q.i < 3) q.i = 3; }      // le temps qui passe entre deux chapitres
        S.breath = Math.max(8, Math.min(S.bmax, old.breath)); S.acts = 4;
      }
      weather(S, C.wx, C.pool, .8, 0, R.ch > 0 ? 1 : 0); Sim.veil(S, C.keep);
    } else {
      for (const [k, p, i] of q4) Sim.put(S, k, p, C.nofear && k === PEU ? 0 : i);
      S.acts = 3 + S.dact + 1; if (C.nofear) S.breath = 12;
      weather(S, {}, Story.FREE, .75, C.dur); Sim.veil(S, 5);
    }
    R.S = S; arrive(R);
    R.C = undefined; Object.defineProperty(R, 'C', { value: C, writable: true, configurable: true, enumerable: false });
    return S;
  }
  function relink(R) { const C = def(R); delete R.C; Object.defineProperty(R, 'C', { value: C, writable: true, configurable: true, enumerable: false }); return R; }   // après lecture d'une sauvegarde

  /* ---------------------------------------------------------------- scènes */
  const near = q => q && q.i >= Sim.cap(q) - 1;
  function options(R, sc) {
    const S = R.S, hot = sc.o.findIndex(o => o.hot !== undefined && near(Sim.get(S, o.hot)));
    return sc.o.map((o, i) => {
      if (o.hot !== undefined) return hot === i ? { i, o, ok: 1, force: o.hot } : null;
      if (hot >= 0) return null;
      const miss = [];
      for (const k in o.need || {}) if (Sim.lvl(S, +k) < o.need[k]) miss.push([+k, o.need[k], 1]);
      for (const k in o.low || {}) if (Sim.lvl(S, +k) > o.low[k]) miss.push([+k, o.low[k], -1]);
      return { i, o, ok: miss.length ? 0 : 1, miss };
    }).filter(Boolean);
  }
  const sceneAt = R => R.C.sc && R.C.sc[R.S.week - 1] || null;
  function choose(R, sc, i) {
    const o = sc.o[i], S = R.S, d = [];
    for (const k in o.fx || {}) { const p = Sim.at(S, +k); if (p >= 0) { const q = S.isl[p], b = q.i; q.i = Math.max(1, Math.min(Sim.cap(q), q.i + o.fx[k])); if (q.i !== b) d.push([p, q.i - b]); } }
    for (const k in o.rel || {}) R.rel[k] += o.rel[k];
    if (o.fl) R.fl[o.fl] = 1;
    R.log.push({ c: R.ch, w: S.week, t: sc.t, b: o.b, r: o.r, h: o.hot });
    return d;
  }

  /* ce que fait Maud, d'après l'émotion la plus présente */
  function doing(R) {
    const S = R.S; let list = null, k = -1;
    const zero = [[PEU, 'fear0'], [JOI, 'joy0'], [TRI, 'sad0'], [COL, 'ang0']].find(([k]) => Sim.at(S, k) >= 0 && Sim.lvl(S, k) === 0);
    if (zero) { list = Story.SPE[zero[1]]; k = zero[0]; }
    else {
      let best = 0; for (const q of S.isl) if (q && q.k < 10) { const v = q.i / Sim.cap(q) + (q.k > 3 ? .08 : 0) - (R.lastk === q.k ? .25 : 0); if (v > best) { best = v; k = q.k; } }
      R.lastk = k; list = best < .45 ? Story.SPE.calm : Story.DO[k]; if (best < .45) k = -1;
    }
    const key = zero ? zero[1] : k, n = R.did[key] = (R.did[key] || 0) + 1;
    return { k, t: list[(n - 1 + (R.seed & 3)) % list.length], n };
  }

  /* une semaine complète */
  function step(R) {
    const S = R.S, r = Sim.week(S), o = { r, scene: null, end: '', doing: null, come: [] };
    if (S.dead) { o.end = 'stop'; return o; }
    if (R.mode === 'free') extend(R);
    o.come = S.week < S.len ? arrive(R) : [];
    o.doing = R.mode === 'year' ? doing(R) : null;
    o.scene = sceneAt(R);
    const now = R.mode === 'try' && !R.C.end && R.C.f(S) >= R.C.m;
    if (now) o.end = 'done';
    else if (S.week >= S.len) o.end = 'done';
    return o;
  }
  const goal = R => { const g = R.C.goal || R.C; return g.f(R.S) >= g.m; };
  function rest(R) {                 // Maud s'arrête, puis reprend : aucune partie n'est perdue
    const S = R.S; S.dead = 0; S.breath = 6; R.tot.stop++; S.cnt.stop++; for (const q of S.isl) if (q && q.k < 10) q.i = q.i > 5 ? Math.max(5, q.i - 3) : Math.max(3, q.i);
    R.log.push({ c: R.ch, w: S.week, t: 'Une semaine blanche', b: 'Elle s’arrête', r: 'Volets mi-clos. Elle dort, elle ne répond pas. Le vendredi, elle se fait des pâtes.' });
    S.wx.splice(S.week, 0, null); S.wx.length = Math.max(S.len, S.week);
  }
  function close(R) {                // fin de chapitre
    const S = R.S, ok = goal(R); for (const k of ['fear0', 'over', 'born']) R.tot[k] += S.cnt[k]; if (ok) R.tot.goals++;
    R.log.push({ c: R.ch, w: S.week, t: R.C.goal.n, b: ok ? 'Objectif atteint' : 'Objectif manqué', r: ok ? R.C.win : R.C.lose, g: ok ? 1 : 0 });
    const left = Object.keys(Story.PERK).filter(p => !R.perk.includes(p) && !(p === 'cle' && R.rel.K < 2)), of = [];
    while (of.length < (ok ? 3 : 2) && left.length) of.push(left.splice(Sim.rnd(S) * left.length | 0, 1)[0]);
    return { ok, of };
  }
  const ending = R => Story.END.find(e => e.f(R));

  /* ---------------------------------------------------------------- mode libre et défis */
  function trial(i, seed) { return { mode: 'try', ch: i, perk: [], rel: { L: 0, K: 0, M: 0, E: 0 }, fl: {}, tot: { fear0: 0, stop: 0, over: 0, born: 0, goals: 0 }, log: [], mem: [], seed, did: {} }; }
  function free(seed) { const R = trial(0, seed); R.mode = 'free'; R.C = { n: 'Mode libre', len: 1e4, rule: '', sky: 0 }; const S = open2(R); return R; }
  function open2(R) { const C = R.C; const S = R.S = Sim.create({ seed: R.seed, len: 1e4, rule: '', perk: R.perk }); for (const [k, p, i] of q4) Sim.put(S, k, p, i); S.acts = 4; S.tire = 1; S.wx = []; Sim.veil(S, 5); Object.defineProperty(R, 'C', { value: C, writable: true, configurable: true, enumerable: false }); for (let i = 0; i < 6; i++) more(R); return S; }
  function more(R) {                 // la météo du mode libre se durcit lentement
    const S = R.S, w = S.wx.length, e = Sim.pick(S, Story.FREE), fx = {}, up = w > 60 ? 3 : w > 36 ? 2 : w > 16 ? 1 : 0;
    for (const k in e[2]) fx[k] = e[2][k] + (+k === JOI ? 0 : up); S.wx.push(Sim.rnd(S) < .8 ? { t: e[0], x: e[1], fx } : null);
  }
  function extend(R) {
    const S = R.S; more(R); S.wx[S.week - 1] = null;
    if (S.week % 8 === 0) { const r = ['vent', 'brume', 'gel', 'crue', 'sec'].filter(x => x !== S.rule); S.rule = Sim.pick(S, r); Sim.veil(S, 2); }
    if (S.week % 11 === 6) { const p = emptySpot(S, 1); if (p !== undefined && !S.isl.some(q => q && q.k > 9)) { const k = 10 + (Sim.rnd(S) * 3 | 0); Sim.put(S, k, p, 5); S.isl[p].t = k === 12 ? 3 : 5; } }
    R.score = S.week + 5 * S.isl.reduce((a, q) => a + (q && q.k < 10 ? q.s - 1 : 0), 0);
    if (S.week % 16 === 0) R.gift = 1;
  }
  const season = R => R.mode === 'free' ? ({ vent: 0, brume: 1, gel: 2, crue: 3, sec: 4 }[R.S.rule] || 0) : R.mode === 'try' ? ({ gel: 2, sec: 4 }[R.S.rule] ?? R.ch % 4) : R.ch;
  return { year, open, relink, options, choose, step, goal, rest, close, ending, trial, free, season, sceneAt, near };
})();
if (typeof module !== 'undefined') module.exports = Run;
