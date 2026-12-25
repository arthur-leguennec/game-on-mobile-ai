'use strict';
/* Le Dernier Train - regles du jeu, sans affichage : le robot de test joue exactement la meme partie que le telephone.
   Unites : temps en s ; w = position du Blanc, en voitures (0 : il touche la voiture de queue ; 1 : il l'a avalee). */
const Core = (() => {
  const D = typeof module !== 'undefined' && typeof PAX === 'undefined' ? require('./data.js') : { HOMES, TAGS, POW, PAX, PX, DUOS, INC, OBJ, SCENES, NUITS, GARES, UPS, MAXUP, upCost, MEMO, FINAL_AT };
  const { min, max, floor } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const COL = 4, DIM = 35, WMIN = -1.7, LEGS = 7, LEN = 45;
  const TU = { vw: .90, vs: .05, vl: .055, k: .05, kn: .003, sack: 2, load: .13 };       // reglages d'equilibre
  let rnd = Math.random;
  const seed = s => { rnd = s == null ? Math.random : () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const pick = a => a[rnd() * a.length | 0], shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const freshSave = () => ({ v: 1, lu: 0, up: {}, train: ['voiture', 'voiture'], home: {}, duo: {}, inc: {}, seen: {}, nights: 0, term: 0, best: 0, memo: 0, end: 0, tut: 0, snd: 1, vib: 1 });
  const nHome = s => Object.keys(s.home).length;

  function genMap(R) {
    const cols = [[{ x: 1, h: R.first ? 'ville' : pick(['mer', 'foret', 'hauts', 'ville']), k: 'gare', n: 'Gare de départ', cut: rnd() < .5 ? 0 : 2 }]];
    const used = {};
    let lastSet = '';
    for (let c = 1; c < LEGS; c++) {
      let hs; do hs = shuf(['mer', 'foret', 'hauts', 'ville']).slice(0, 3); while (hs.join() === lastSet); lastSet = hs.join();
      const ks = shuf(['gare', 'gare', c === 1 ? 'gare' : pick(['houille', 'halte'])]);
      if (c === 3) ks[ks.indexOf('gare')] = 'halte'; if (c === 5) ks[ks.indexOf('gare')] = 'houille';
      cols.push(hs.map((h, x) => { let n; do n = pick(D.GARES[h]); while (used[n] > 1); used[n] = (used[n] || 0) + 1; return { x, h, k: ks[x], n, cut: rnd() < .5 ? 0 : 2 }; }));
    }
    cols.push([{ x: 1, h: null, k: 'terminus', n: 'Terminus' }]);
    return cols;
  }
  const next = R => { const c = R.map[R.stage + 1]; if (!c) return []; return c.map((n, i) => i).filter(i => c.length === 1 || (Math.abs(c[i].x - R.node.x) <= 1 && !(R.node.x === 1 && R.node.cut === i))); };

  function newRun(save, o = {}) {
    const up = k => save.up[k] || 0;
    const R = {
      save, up, final: !!o.final, first: save.nights === 0 && !o.final, live: !!o.live, ev: [],
      nuit: o.nuit || (o.final || save.nights < 1 ? 'calme' : pick(Object.keys(D.NUITS).filter(k => k !== save.lastNuit))),
      W: save.train.slice(0, 4).map(t => ({ t, lv: up(t), dark: 0, m: 6 })), S: [], Q: [], sacs: 0, obj: {}, phase: 'quai',
      p: 62, coal: 7 + 2 * up('tender'), w: -1.25, wt: 0, stage: 0, node: null, to: null, prog: 0, len: LEN, t: 0, v: 0, tt: 0,
      lu: 0, homes: [], lost: [], left: 0, boarded: 0, inc: null, sched: [], ibag: [], used: {}, wh: 0, free: 0, offer: null, scene: null, sbag: shuf(D.SCENES.map((_, i) => i)), over: 0, win: 0, silent: 0, moved: 0,
      st: { fed: 0, moves: 0, incOk: 0, incKo: 0, duo: 0, coalMade: 0 }, lvl: o.lvl != null ? o.lvl : min(7, save.term + floor(save.nights / 4)), duoNew: null, fin: 0,
    };
    for (let i = 0; i < R.W.length * COL; i++) R.S.push(null);
    R.map = genMap(R); R.node = R.map[0][0];
    if (R.nuit === 'neige') R.coal += 2;
    quay(R); links(R);
    return R;
  }
  const mult = R => ({ cold: (R.nuit === 'neige' ? 1.25 : 1) * (R.obj.vitrage ? .75 : 1) * (1 - .09 * R.up('voiture')), });
  const emit = (R, k, a, b, c) => { if (R.live) R.ev.push({ k, a, b, c }); };
  const mk = (R, d, f) => ({ d, f: f != null ? f : (R.obj.thermos ? 92 : 60) + 6 * R.up('manteau'), cd: D.POW[d.p].p * (.4 + .4 * rnd()), faded: 0, nl: 0, nd: 0, fast: 0, warm: 0, act: 0, meet: 0, mw: null });

  function quay(R) {                                  // qui attend ce soir ?
    const k = R.node.k, s = R.save; R.Q = []; R.free = R.obj.sablier ? 2 : 0;
    if (k === 'terminus') return;
    R.sacs = k === 'houille' ? 4 : R.stage === 0 ? 1 : 1 + (rnd() < .55 ? 1 : 0);
    let n = k === 'houille' ? 2 : k === 'halte' ? 3 : R.stage === 0 ? 4 : 5; if (R.nuit === 'exode') n++; if (R.stage === LEGS - 1) n = min(n, 3);
    const onb = R.S.filter(Boolean).map(p => p.d.id), out = {};
    for (const id of onb) out[id] = 1; for (const id in R.used) out[id] = 1;
    let pool = D.PAX.filter(p => !out[p.id] && (R.final ? s.home[p.id] : p.nuit <= s.nights));
    const duoLuck = rnd() < .3, score = p => {
      let v = rnd() * 3; if (!s.home[p.id]) v += .4;
      if (!R.final && p.h === R.node.h) v -= 4;                // on ne l'attend pas sur son propre quai
      for (const q of D.DUOS) if ((q[0] === p.id && onb.includes(q[1])) || (q[1] === p.id && onb.includes(q[0]))) v += duoLuck ? 2.2 : -1.2;
      if (R.first && R.stage === 0) v += { suzanne: 20, lison: 19, aubin: 18, minuit: 17 }[p.id] || 0;
      return v;
    };
    pool = pool.map(p => [score(p), p]).sort((a, b) => b[0] - a[0]);
    const hs = {};
    for (const [, p] of pool) { if (R.Q.length >= n) break; if ((hs[p.h] || 0) >= 2) continue; hs[p.h] = (hs[p.h] || 0) + 1; R.Q.push(mk(R, p)); R.used[p.id] = 1; }
  }

  const rowOf = s => floor(s / COL);
  function links(R) {
    const g = R.obj.gamelle;
    for (let i = 0; i < R.S.length; i++) {
      const p = R.S[i]; if (!p) continue; p.nl = p.nd = p.fast = p.lit = 0; const c = i % COL, th = R.W[rowOf(i)].t === 'theatre';
      for (let d = -1; d < 2; d += 2) {
        if (c + d < 0 || c + d >= COL) continue; const q = R.S[i + d]; if (!q) continue;
        const r = rel(p, q, g); if (r > 0) p.nl++; else if (r < 0 && !th) p.nd++;
        if (!q.faded) { if (q.d.p === 'entrain') p.fast = 1; if (q.d.p === 'lumiere') p.lit = 1; }
      }
    }
  }
  const rel = (p, q, g) => (g && q.d.t === 'bete') || p.d.l === q.d.t || duoOf(p.d.id, q.d.id) ? 1 : p.d.d === q.d.t ? -1 : 0;
  const DK = {}; D.DUOS.forEach((d, i) => { DK[d[0] + '|' + d[1]] = DK[d[1] + '|' + d[0]] = i + 1; });
  const duoOf = (a, b) => DK[a + '|' + b] || 0;
  const heat = (R, p, v) => { p.f = clamp(p.f + v, 0, 100); if (v > 1) p.warm = 1; if (p.faded && p.f > 30) { p.faded = 0; emit(R, 'back', p); links(R); } };
  const white = (R, v) => { R.w = max(WMIN, R.w + v); };
  const gain = (R, n) => { R.lu = max(0, R.lu + n); };

  /* ---------------------------------------------------------------- gestes du joueur */
  function feed(R) {
    if (R.phase !== 'route' || R.coal < 1) return false;
    R.coal--; R.p = min(100, R.p + 22 + (R.obj.tisonnier ? 6 : 0)); R.st.fed++; shh(R); emit(R, 'feed'); return true;
  }
  function whistle(R) {
    if (R.phase !== 'route' || R.wh > 0) return false; const l = R.up('sifflet');
    R.wh = 34 - 3 * l; white(R, -.12 - .035 * l); shh(R); emit(R, 'whistle');
    if (R.inc && (R.inc.k === 'ombre' || R.inc.k === 'mites') && R.inc.t > 0) endInc(R, true);
    return true;
  }
  const shh = R => { if (R.inc && R.inc.k === 'berceuse' && R.inc.t > 0) endInc(R, false); };
  /* a, b : place 0..n, ou -1-i pour le quai */
  function move(R, a, b) {
    if (a === b || (R.phase !== 'quai' && R.phase !== 'route')) return false;
    if ((a < 0 || b < 0) && R.phase !== 'quai') return false;
    if (R.inc && R.inc.k === 'ombre' && (R.inc.s === b || R.inc.s === a)) return false;
    const get = i => i < 0 ? R.Q[-1 - i] : R.S[i], pa = get(a), pb = b < 0 && b < -R.Q.length ? null : get(b);
    if (!pa) return false;
    if (a >= 0 && b >= 0) { R.S[a] = pb || null; R.S[b] = pa; }
    else if (a < 0 && b >= 0) { if (!load(R)) return false; R.S[b] = pa; if (pb) R.Q[-1 - a] = pb; else R.Q.splice(-1 - a, 1); R.boarded++; emit(R, 'board', pa, b); }
    else if (a >= 0) { R.S[a] = null; R.Q.push(pa); emit(R, 'leave', pa); }
    else return false;
    R.st.moves++; R.moved = 1; shh(R); links(R); return true;
  }
  function load(R) { if (R.free > 0) { R.free--; return true; } R.wt += loadCost(R); return true; }
  const loadCost = R => TU.load * (1 - .12 * R.up('montre'));
  function sack(R) {
    if (R.phase !== 'quai' || R.sacs < 1) return false; load(R); R.sacs--; R.coal += sackN(R); emit(R, 'sack'); return true;
  }
  const sackN = R => TU.sack + (R.obj.sac ? 1 : 0) + (R.nuit === 'neige' ? 1 : 0);
  function depart(R) {
    if (R.phase !== 'quai') return; R.left += R.Q.length; R.gone = R.Q; R.Q = []; R.sacs = 0; R.phase = 'carte'; emit(R, 'depart');
  }
  function go(R, i) {
    if (R.phase !== 'carte' || !next(R).includes(i)) return false;
    R.to = R.map[R.stage + 1][i]; R.phase = 'route'; R.prog = 0; R.t = 0; R.p = max(R.p, 40); R.inc = null;
    const st = R.stage; R.sched = R.first && st === 0 ? [] : st < 2 ? [.45] : st < 5 ? [.2, .62] : [.14, .44, .74];
    if (R.nuit === 'fete' && st > 0 && st < 5) R.sched = [.14, .44, .74];
    R.sched = R.sched.map(x => x + rnd() * .08); if (R.fin) R.sched = [.12, .4];
    emit(R, 'go'); return true;
  }
  function choose(R, i) {                              // objet ou scene
    if (R.phase === 'objet') { const k = R.offer[i]; R.obj[k] = 1; R.offer = null; links(R); afterObj(R); return k; }
    if (R.phase === 'scene') {
      const o = D.SCENES[R.scene][1 + i][2]; if (o.l && o.l < 0 && R.lu < -o.l) return null;
      if (o.c) R.coal = max(0, R.coal + o.c); if (o.w) R.wt += o.w; if (o.l) gain(R, o.l); if (o.f) for (const p of R.S) if (p) heat(R, p, o.f);
      if (o.p) { const s = R.S.indexOf(null), c = D.PAX.filter(p => !R.used[p.id] && p.nuit <= R.save.nights + 1); if (s >= 0 && c.length) { const d = pick(c); R.used[d.id] = 1; R.S[s] = mk(R, d); R.boarded++; links(R); } else gain(R, 8); }
      if (o.o) { const c = Object.keys(D.OBJ).filter(k => !R.obj[k]); if (c.length) { const k = pick(c); R.obj[k] = 1; R.found = k; links(R); emit(R, 'found', k); } }
      R.scene = null; R.phase = 'quai'; return D.SCENES[0] && true;
    }
    return null;
  }
  function tap(R, i) {                                 // mites, flammes, etoiles, charge
    const c = R.inc; if (!c || (c.t <= 0 && c.k !== 'feu')) return false;
    if (c.k === 'mites') { const m = c.list[i]; if (m && m.on) { m.on = 0; c.n--; emit(R, 'moth', m.s); if (c.n <= 0) endInc(R, true); return true; } }
    if (c.k === 'feu') { const m = c.list.find(f => f.s === i); if (m) { m.hp--; emit(R, 'splash', i); if (m.hp <= 0) { c.list.splice(c.list.indexOf(m), 1); if (!c.list.length) { R.coal++; endInc(R, true); } } return true; } }
    if (c.k === 'etoiles' && c.n < 12) { c.n++; gain(R, 1); emit(R, 'star'); return true; }
    if (c.k === 'neige') { c.n++; emit(R, 'ram'); if (c.n >= c.need) endInc(R, true); return true; }
    return false;
  }

  /* ---------------------------------------------------------------- incidents */
  const occ = R => { const o = []; for (let i = 0; i < R.S.length; i++) if (R.S[i]) o.push(i); return o; };
  const inRow = (R, r) => { let n = 0; for (let c = 0; c < COL; c++) if (R.S[r * COL + c]) n++; return n; };
  const has = (R, r, pw) => { for (let c = 0; c < COL; c++) { const p = R.S[r * COL + c]; if (p && !p.faded && p.d.p === pw) return true; } return false; };
  function startInc(R, force) {
    const o = occ(R), n = o.length; let k = force;
    if (!k) {
      const ok = k => D.INC[k][2].includes(R.to.h || R.node.h) && (n >= 3 || !['pont', 'cote', 'dispute', 'ombre', 'berceuse'].includes(k)) && (n >= 1 || k === 'neige' || k === 'etoiles') && (k !== 'lampe' || R.W.length > 1) && !(k === 'dispute' && !pairs(R).length) && !(k === 'pont' && !pontN(R));
      let c = Object.keys(D.INC).filter(ok).filter(k => !R.ibag.includes(k)); if (!c.length) { R.ibag = R.ibag.slice(-2); c = Object.keys(D.INC).filter(ok).filter(k => !R.ibag.includes(k)); }
      if (!c.length) return; k = pick(c);
    }
    R.ibag.push(k);
    const c = R.inc = { k, t: -3.2, d: 14, n: 0, s: -1, row: -1, list: null, need: 0, m: 0, a: null, b: null, ok: 0 };
    if (k === 'tunnel') c.d = 13;
    if (k === 'vitre') { c.s = pick(o); c.d = 16; }
    if (k === 'feu') { c.list = [{ s: rnd() < .8 && n ? pick(o) : rnd() * R.S.length | 0, hp: 4 }]; c.d = 20; c.m = 7; }
    if (k === 'mites') { c.n = 5 + min(3, floor(R.stage / 2)); c.list = []; for (let i = 0; i < c.n; i++) c.list.push({ on: 0, s: pick(o), at: i * .8, wait: 1 }); c.d = 17; }
    if (k === 'dispute') { const q = pick(pairs(R)); c.a = R.S[q]; c.b = R.S[q + 1]; c.d = 9; }
    if (k === 'lampe') { const rs = R.W.map((_, i) => i).filter(i => inRow(R, i)); c.row = rs.length ? pick(rs) : 0; c.d = 15; }
    if (k === 'etoiles') c.d = 12;
    if (k === 'pont') { c.need = pontN(R); c.d = 11; }
    if (k === 'cote') { c.need = min(4, n, 3 + (R.stage > 4 ? 1 : 0)); c.d = 13; }
    if (k === 'ombre') { c.d = 19; c.m = 4.5; }
    if (k === 'berceuse') c.d = 7;
    if (k === 'neige') { c.need = 12; c.d = 7; }
    emit(R, 'inc', k);
  }
  const pairs = R => { const o = []; for (let i = 0; i < R.S.length; i++) if (i % COL < COL - 1 && R.S[i] && R.S[i + 1] && R.W[rowOf(i)].t !== 'theatre') o.push(i); const b = o.filter(i => rel(R.S[i], R.S[i + 1]) < 0 || rel(R.S[i + 1], R.S[i]) < 0); return b.length ? b : o; };
  const pontN = R => { const n = occ(R).length, r = R.W.length; let mx = 0; for (let i = 0; i < r; i++) mx = max(mx, inRow(R, i)); const q = Math.ceil(n / r); return n >= 3 && q < COL && mx > q ? q : 0; };
  function endInc(R, ok) {
    const c = R.inc; if (!c) return; R.inc = null; for (const w of R.W) w.dark = 0;
    if (ok) R.st.incOk++; else R.st.incKo++;
    if (ok) gain(R, 2);
    if (c.k === 'dispute') { if (ok) gain(R, 2); else { heat(R, c.a, -28); heat(R, c.b, -28); } }
    if (c.k === 'pont') ok ? white(R, -.12) : R.wt += .34;
    if (c.k === 'neige') ok ? white(R, -.12) : R.wt += .3;
    if (c.k === 'berceuse' && ok) for (const p of R.S) if (p) heat(R, p, 18);
    if (c.k === 'ombre' && ok) gain(R, 2);
    emit(R, 'incEnd', c.k, ok);
  }
  function placeShadow(R, c) {
    let best = -1, bv = -1;
    for (let i = 0; i < R.S.length; i++) { if (R.S[i]) continue; let v = rnd() * 5; for (let d = -1; d < 2; d += 2) { const e = i % COL + d; if (e >= 0 && e < COL && R.S[i + d]) v += R.S[i + d].f; } if (v > bv && i !== c.s) { bv = v; best = i; } }
    c.s = best; c.iso = 0; emit(R, 'shadow', best);
  }
  function stepInc(R, dt) {
    const c = R.inc, was = c.t; c.t += dt; if (c.t <= 0) return; const S = R.S, k = c.k;
    if (k === 'tunnel') { const m = (R.obj.lanterne ? 0 : 2.3) * (1 - .1 * R.up('phare')); for (let i = 0; i < S.length; i++) if (S[i] && !has(R, rowOf(i), 'lumiere')) heat(R, S[i], -m * dt); }
    else if (k === 'vitre') { const p = S[c.s], so = has(R, rowOf(c.s), 'soin'); if (p) { if (p.d.t !== 'artisan') heat(R, p, -5 * dt); } if ((p && p.d.t === 'artisan') || so) { c.m += dt; if (c.m > 3) return endInc(R, true); } else if (!p) { c.n += dt; if (c.n > 6) return endInc(R, true); } }
    else if (k === 'feu') {
      for (const f of c.list) if (S[f.s]) heat(R, S[f.s], -5 * dt);
      c.m -= dt; if (c.m <= 0) { c.m = 7; const f = pick(c.list), d = f.s % COL === 0 ? 1 : f.s % COL === COL - 1 ? -1 : rnd() < .5 ? 1 : -1; if (!c.list.some(g => g.s === f.s + d)) { c.list.push({ s: f.s + d, hp: 4 }); emit(R, 'spread', f.s + d); } }
      for (const f of c.list) if (has(R, rowOf(f.s), 'soin')) { c.n += dt; if (c.n > 1) { c.n = 0; tap(R, f.s); return; } }
    } else if (k === 'mites') {
      for (let i = 0; i < c.list.length; i++) {
        const m = c.list[i]; if (m.wait) { if (c.t > m.at) { m.wait = 0; m.on = 1; if (!S[m.s]) { const o = occ(R); if (o.length) m.s = pick(o); } } continue; } if (!m.on) continue;
        if (S[m.s]) { heat(R, S[m.s], -2.6 * dt); S[m.s].bit = 1; }
        const r = rowOf(m.s); let b = has(R, r, 'soin'); for (let j = 0; j < COL; j++) if (S[r * COL + j] && S[r * COL + j].d.t === 'bete') b = true;
        if (b) { m.h = (m.h || 0) + dt; if (m.h > 1.6) { tap(R, i); if (!R.inc) return; } }
      }
    } else if (k === 'dispute') { const a = S.indexOf(c.a), b = S.indexOf(c.b); if (a < 0 || b < 0 || Math.abs(a - b) > 1 || rowOf(a) !== rowOf(b)) return endInc(R, true); }
    else if (k === 'lampe') { R.W[c.row].dark = R.obj.lanterne ? 0 : 1; if (has(R, c.row, 'lumiere') || has(R, c.row, 'soin')) { c.m += dt; if (c.m > 1) return endInc(R, true); } if (R.W[c.row].dark) for (let j = 0; j < COL; j++) if (S[c.row * COL + j]) { heat(R, S[c.row * COL + j], -1.4 * dt); c.ok = -1; } else; if (!inRow(R, c.row)) { c.n += dt; if (c.n > 5) return endInc(R, true); } }
    else if (k === 'cote') { c.good = inRow(R, 0) >= c.need; c.m += c.good ? dt : 0; }
    else if (k === 'ombre') {
      if (was <= 0) placeShadow(R, c); if (c.s < 0) return endInc(R, true);
      let near = 0; for (let d = -1; d < 2; d += 2) { const e = c.s % COL + d; if (e >= 0 && e < COL && S[c.s + d]) { near++; heat(R, S[c.s + d], -4.5 * dt); } }
      if (!near) { c.iso += dt; if (c.iso > 2.5) return endInc(R, true); } else c.iso = 0;
      c.m -= dt; if (c.m <= 0) { c.m = 5.5; if (near) placeShadow(R, c); }
    }
    if (c.t >= c.d) {
      if (k === 'pont') { let ok = true; for (let r = 0; r < R.W.length; r++) if (inRow(R, r) > c.need) ok = false; endInc(R, ok); }
      else endInc(R, k === 'berceuse' || k === 'etoiles' || k === 'tunnel' || k === 'vitre' || k === 'lampe' || (k === 'cote' && c.m > c.d * .5));
    }
  }

  /* ---------------------------------------------------------------- pouvoirs */
  function fire(R, i, pw) {
    const p = R.S[i], r = rowOf(i), c = i % COL, act = pw || p.d.p; p.act = 1;
    const K = (p.d.t === 'ancien' && R.obj.canne);
    if (K) for (let d = -1; d < 2; d += 2) if (c + d >= 0 && c + d < COL && R.S[i + d]) heat(R, R.S[i + d], 4);
    switch (act) {
      case 'charbon': R.coal++; R.st.coalMade++; break;
      case 'braise': R.p = min(100, R.p + 7.5); break;
      case 'chaleur': for (let d = -1; d < 2; d += 2) if (c + d >= 0 && c + d < COL && R.S[i + d]) heat(R, R.S[i + d], 6); break;
      case 'salon': for (let j = 0; j < COL; j++) if (R.S[r * COL + j]) heat(R, R.S[r * COL + j], 5); break;
      case 'souffle': white(R, -.052); break;
      case 'lueur': gain(R, 1); break;
      case 'don': { let b = null; for (const q of R.S) if (q && q !== p && (!b || q.f < b.f)) b = q; if (b && b.f < p.f) { heat(R, b, 9); p.f -= 3; emit(R, 'don', i, R.S.indexOf(b)); } break; }
      case 'echo': { const q = c > 0 && R.S[i - 1]; if (q && D.POW[q.d.p].p && q.d.p !== 'echo') { fire(R, i, q.d.p); return; } heat(R, p, 3); break; }
    }
    emit(R, 'pow', i, act);
  }
  function step(R, dt) {
    R.tt += dt; if (R.wt > 0) { const d = min(R.wt, dt * .5); R.wt -= d; white(R, d); }
    if (R.phase !== 'route') { checkWhite(R); return; }
    R.t += dt; const S = R.S, n = R.W.length, M = mult(R), star = R.inc && R.inc.k === 'etoiles' && R.inc.t > 0;
    let nb = 0; for (const p of S) if (p) nb++; R.nb = nb;
    const drain = R.p * (TU.k + TU.kn * nb) * (1 - .06 * R.up('chaudiere')) * (R.nuit === 'vent' ? .85 : 1); R.p = max(0, R.p - drain * dt); if (R.wh > 0) R.wh -= dt;
    let v = .5 + .65 * R.p / 100; if (R.inc && R.inc.t > 0) { if (R.inc.k === 'cote' && !R.inc.good) v *= .62; if (R.inc.k === 'neige') v *= .6; } R.v = v;
    const vw = (TU.vw + TU.vs * R.stage + TU.vl * R.lvl) * (1 - .025 * R.up('phare')) * (R.obj.journal ? .95 : 1) * (R.nuit === 'vent' ? 1.05 : R.nuit === 'brume' ? .97 : 1) * (R.first ? .95 : 1);
    R.vw = vw; R.prog += v * dt; white(R, (vw - v) * .1 * dt);
    for (let r = 0; r < n; r++) {                       // voitures
      const W = R.W[r], cov = clamp(R.w - (n - 1 - r), 0, 1), dark = W.dark; W.cov = cov;
      let cold = .9 * (1 + .16 * r) * M.cold; if (r === n - 1 && !R.obj.plaid) cold *= 1.25;
      if (W.t === 'cuisine' || W.t === 'serre') { W.m -= dt * (star ? 2 : 1); if (W.m <= 0) { if (W.t === 'cuisine') { W.m = 9 - .6 * W.lv; for (let c = 0; c < COL; c++) if (S[r * COL + c]) heat(R, S[r * COL + c], 7 + 1.4 * W.lv); emit(R, 'meal', r); } else { W.m = 27 - 2 * W.lv; if (inRow(R, r) >= 2) { R.coal++; R.st.coalMade++; emit(R, 'wood', r); } } } }
      for (let c = 0; c < COL; c++) {
        const i = r * COL + c, p = S[i]; if (!p) continue;
        let k = W.t === 'serre' || p.lit || (R.obj.billes && p.d.t === 'enfant') ? 0 : cold;
        if (dark) k += .3; const df = 1.5 * p.nl - 1.7 * p.nd - k - (cov > .12 ? 7 * cov : 0);
        heat(R, p, df * dt); p.df = df;
        if (p.f <= 0 && !p.faded) { p.faded = 1; links(R); emit(R, 'fade', p, i); }
        const P = D.POW[p.d.p]; if (!P.p || p.faded || dark || p.f < 22) continue;
        let q = p.f > 70 ? 1.35 : 1; if (p.nl) q *= 1.3; if (p.nd) q *= .5; if (p.fast) q *= 1.5; if (R.obj.metronome) q *= 1.18; if (W.t === 'theatre') q *= 1.25 + .1 * W.lv; if (star) q *= 2.4; if (R.nuit === 'fete') q *= 1.25;
        const t = p.d.t; if ((t === 'artiste' && R.obj.harmonica) || (t === 'artisan' && R.obj.gants) || (t === 'savant' && R.obj.loupe)) q *= 2;
        p.cd -= dt * q; if (p.cd <= 0) { p.cd = P.p; fire(R, i); }
      }
    }
    for (let i = 0; i < S.length; i++) {                // rencontres
      if (i % COL === COL - 1 || !S[i] || !S[i + 1]) continue; const a = S[i], b = S[i + 1]; if (a.faded || b.faded) continue; const k = duoOf(a.d.id, b.d.id); if (!k || R.used['d' + k]) continue;
      a.meet += dt; if (a.meet > 3.5) meet(R, k - 1, a, b, i);
    }
    if (R.inc) stepInc(R, dt); else if (R.sched.length && R.prog / R.len > R.sched[0] && R.prog / R.len < .86) { R.sched.shift(); startInc(R); }
    if (R.fin) finale(R, dt);
    checkWhite(R); if (R.over) return;
    if (R.prog >= R.len) arrive(R);
  }
  function meet(R, k, a, b, i) {
    R.used['d' + (k + 1)] = 1; const d = D.DUOS[k], e = d[5], id = d[0] + d[1], isNew = !R.save.duo[id]; R.save.duo[id] = 1; R.st.duo++; a.meet = 0;
    if (e === 'lueur') gain(R, 10); if (e === 'blanc') white(R, -.4); if (e === 'charbon') R.coal += 4; if (e === 'flamme') { heat(R, a, 100); heat(R, b, 100); } if (isNew) gain(R, 6);
    emit(R, 'duo', k, isNew, i);
  }
  function checkWhite(R) {
    if (R.over || R.w < 1) return; const r = R.W.length - 1, g = R.S.splice(r * COL, COL).filter(Boolean); R.W.pop();
    for (const p of g) R.lost.push(p.d.id); R.w = -.75; R.wt = 0; if (R.inc && (R.inc.row === r || R.inc.s >= r * COL || R.inc.list || R.inc.a)) endInc(R, false); links(R); emit(R, 'cut', r, g);
    if (!R.W.length) finish(R, 0);
  }
  function finale(R, dt) {                              // le Blanc rattrape tout, les fenetres le repoussent
    const x = R.prog / R.len; if (x > .5 && R.fin === 1) { R.fin = 2; R.sched = []; if (R.inc) endInc(R, true); emit(R, 'fin2'); }
    if (R.fin === 2) { if (R.w < R.W.length - .45 && R.wt <= 0) R.w += dt * .42; if (R.w > .93) R.w = min(R.w, .97); R.fw = (R.fw || 0) + dt; if (R.fw > 6) { R.fin = 3; emit(R, 'fin3'); } }
    if (R.fin === 3) { R.w = max(WMIN, R.w - dt * .5); R.p = min(100, R.p + dt * 14); for (const p of R.S) if (p) heat(R, p, 9 * dt); }
  }
  function arrive(R) {
    if (R.inc) { const k = R.inc.k; if (R.inc.t > 0) endInc(R, k !== 'dispute' && k !== 'pont'); R.inc = null; for (const w of R.W) w.dark = 0; }
    R.stage++; R.node = R.to; R.to = null; R.phase = 'quai'; white(R, -.12); R.down = [];
    const T = R.node.k === 'terminus';
    for (let i = 0; i < R.S.length; i++) {
      const p = R.S[i]; if (!p || R.final) continue; if (p.d.h !== R.node.h && !T) continue;
      const home = p.d.h === R.node.h, dim = p.faded || p.f < DIM, nw = home && !dim && !R.save.home[p.d.id]; let g = home ? (p.faded ? 1 : 2 + p.f / 25) : (p.faded ? 0 : 1 + p.f / 50); if (nw) g += 4; if (home && R.obj.album) g *= 1.5; g = Math.round(g); gain(R, g);
      if (home && !dim) { R.save.home[p.d.id] = (R.save.home[p.d.id] || 0) + 1; R.homes.push(p.d.id); }
      R.down.push({ p, i, home, nw, g, dim }); R.S[i] = null;
    }
    links(R); if (T) { gain(R, 15 + 5 * R.W.length); emit(R, 'arrive'); finish(R, 1); return; }
    quay(R); if (R.final && R.stage === LEGS - 1) R.fin = 1;
    if (!R.final && R.stage % 2 === 0) { const c = shuf(Object.keys(D.OBJ).filter(k => !R.obj[k])); R.offer = c.slice(0, 3); R.phase = 'objet'; } else afterObj(R);
    emit(R, 'arrive');
  }
  function afterObj(R) { if (R.node.k === 'halte' && !R.final) { R.scene = R.sbag.pop(); R.phase = 'scene'; } else R.phase = 'quai'; }
  function finish(R, win) {
    R.over = 1; R.win = win; R.phase = 'fin'; const s = R.save; s.nights++; s.lastNuit = R.nuit; s.lu += R.lu; if (win) s.term++; if (win && R.final) s.end = 1; s.best = max(s.best, R.homes.length); emit(R, 'over', win);
  }
  /* depot */
  function buy(s, k) {
    const u = D.UPS.find(u => u.k === k), l = s.up[k] || 0; if (l >= D.MAXUP) return false; const c = D.upCost(u, l); if (s.lu < c) return false;
    s.lu -= c; s.up[k] = l + 1; if (l === 0 && ['cuisine', 'serre', 'theatre'].includes(k)) { if (s.train.length < 4) s.train.push(k); else s.train[s.train.lastIndexOf('voiture')] = k; } return true;
  }
  /* reprise : la nuit telle qu'elle etait au dernier quai */
  const PK = p => p && { id: p.d.id, f: p.f, cd: p.cd, faded: p.faded, fast: p.fast };
  function pack(R) { const o = {}; for (const k in R) if (!['save', 'up', 'ev', 'live', 'S', 'Q', 'node', 'to', 'down', 'inc', 'duoNew', 'sched'].includes(k)) o[k] = R[k]; o.S = R.S.map(PK); o.Q = R.Q.map(PK); o.nx = R.map[R.stage].indexOf(R.node); return JSON.parse(JSON.stringify(o)); }
  function unpack(save, o) { const b = newRun(save, { nuit: o.nuit, final: o.final }), un = p => p && D.PX[p.id] ? Object.assign(mk(b, D.PX[p.id], p.f), { cd: p.cd, faded: p.faded, fast: p.fast }) : null; Object.assign(b, JSON.parse(JSON.stringify(o))); b.S = o.S.map(un); b.Q = o.Q.map(un).filter(Boolean); b.node = b.map[b.stage][b.nx]; b.to = null; b.sched = []; b.ev = []; if (b.phase === 'route') b.phase = 'carte'; links(b); return b; }
  return { newRun, pack, unpack, step, feed, whistle, move, sack, depart, go, choose, tap, next, rel, duoOf, freshSave, nHome, seed, buy, startInc, endInc, loadCost, sackN, inRow, has, TU, DIM, COL, LEGS, WMIN, D, rowOf };
})();
if (typeof module !== 'undefined') module.exports = Core;
