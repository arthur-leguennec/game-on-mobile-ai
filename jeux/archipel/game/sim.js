'use strict';
/* Archipel Intérieur - simulation pure : aucun affichage, aucun hasard caché (graine dans l'état).
   L'état est un objet JSON simple : il sert de sauvegarde, d'annulation et de prévision. */
const Sim = (() => {
  const COL = 0, TRI = 1, PEU = 2, JOI = 3, COU = 4, FRA = 5, AUD = 6, NOS = 7, CUR = 8, TEN = 9, ENN = 10, JAL = 11, RIR = 12;
  const MIX = { 4: [COL, PEU], 5: [COL, TRI], 6: [COL, JOI], 7: [TRI, JOI], 8: [PEU, JOI], 9: [TRI, PEU] };
  const CAP = [0, 8, 11, 14], GROW = [0, 0, 4, 13], N = 13, CALM = 5, BIRTH = 3;
  // ciel : 5 rangées décalées (3-2-3-2-3) ; x de 0 à 4, y de 0 (haut) à 4 (bas)
  const POS = [];
  for (let y = 0; y < 5; y++) for (let x = y % 2; x < 5; x += 2) POS.push([x, y]);
  const adj = (a, b) => { const dx = Math.abs(POS[a][0] - POS[b][0]), dy = Math.abs(POS[a][1] - POS[b][1]); return dy === 0 ? dx === 2 : dy === 1 && dx === 1; };
  const NEAR = POS.map((_, a) => POS.map((_, b) => b).filter(b => b !== a && adj(a, b)));
  /* le type d'un lien ne dépend que de sa direction : descendre = cascade, monter = vent, à plat = pont */
  const kind = (a, b) => POS[a][1] < POS[b][1] ? 'c' : POS[a][1] > POS[b][1] ? 'v' : 'p';

  function rnd(S) { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = Math.imul(S.seed ^ S.seed >>> 15, 1 | S.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const pick = (S, a) => a[rnd(S) * a.length | 0];
  const clone = S => JSON.parse(JSON.stringify(S));

  /* rule : règle de saison ; terrain : 0 rien, 1 soleil, 2 source, 3 abri, 4 couloir de vent */
  function create(o) {
    const S = { seed: o.seed | 0, week: 0, len: o.len || 10, rule: o.rule || '', breath: 8, bmax: 12, acts: 3, care: 1, free: 0, isl: Array(N).fill(null), fog: Array(N).fill(1), ter: Array(N).fill(0), mem: Array(N).fill(0),
      link: [], perk: o.perk || [], wx: [], cnt: { over: 0, out: 0, born: 0, burn: 0, fear0: 0, grow: 0, seen: 0, stop: 0, links: 0 }, haze: 0, pair: {} };
    return S;
  }
  const has = (S, p) => S.perk.includes(p);
  const at = (S, k) => S.isl.findIndex(q => q && q.k === k);
  const get = (S, k) => S.isl.find(q => q && q.k === k) || null;
  const lvl = (S, k) => { const q = get(S, k); return q ? q.i : 0; };
  const cap = q => q.k >= 10 ? 99 : CAP[q.s];
  const alive = (S, k) => lvl(S, k) >= 3;
  const hot = (S, q) => q.k === COL && q.i >= cap(q) - (S.rule === 'sec' ? 3 : 1) + (has(S, 'gants') ? 2 : 0);
  function put(S, k, p, i = 4) { S.fog[p] = 0; return S.isl[p] = { k, i, g: 0, s: 1, t: 0 }; }
  function veil(S, keep) {           // nouveau ciel : les places vides se recouvrent de nuages
    const free = []; for (let p = 0; p < N; p++) if (!S.isl[p]) { S.fog[p] = 1; free.push(p); }
    for (let p = 0; p < N; p++) S.ter[p] = S.fog[p] ? [0, 1, 2, 3, 4, 1, 2][rnd(S) * 7 | 0] : S.ter[p];
    for (let i = free.length - 1; i > 0; i--) { const j = rnd(S) * (i + 1) | 0;[free[i], free[j]] = [free[j], free[i]]; }
    free.sort((a, b) => NEAR[b].filter(q => S.isl[q]).length - NEAR[a].filter(q => S.isl[q]).length);
    free.slice(0, keep).forEach(p => S.fog[p] = 0);
    S.mem.fill(0); free.slice(keep).forEach((p, i) => S.mem[p] = i < 4 ? 1 : 0);
  }
  const linkOf = (S, a, b) => S.link.findIndex(l => l[0] === a && l[1] === b || l[0] === b && l[1] === a);
  const deg = (S, p) => S.link.filter(l => l[0] === p || l[1] === p).length;

  /* ---------------------------------------------------------------- gestes du joueur : renvoie '' ou la raison du refus */
  function can(S, a) {
    const f = a.t === 'link' && has(S, 'niveau') && !S.free || a.t === 'see' && has(S, 'velo') && !S.free, need = a.t === 'cut' ? 0 : f ? 0 : 1;
    if (a.t === 'care') { const q = S.isl[a.p]; if (!q || q.k > 9) return 'rien'; if (S.care < 1) return 'soin'; }
    if (S.acts < need) return 'gestes';
    if (a.t === 'link') {
      if (!S.isl[a.a] || !S.isl[a.b] || a.a === a.b) return 'rien';
      if (!adj(a.a, a.b)) return 'loin';
      const i = linkOf(S, a.a, a.b); if (i >= 0 && (S.link[i][0] === a.a || kind(a.a, a.b) === 'p')) return 'deja';
      if (S.ban && S.ban.includes(kind(a.a, a.b))) return 'interdit';
      if (i < 0 && (deg(S, a.a) > 3 || deg(S, a.b) > 3)) return 'plein';
    }
    if (a.t === 'move') { if (!S.isl[a.a] || S.isl[a.a].k > 9 || S.isl[a.b]) return 'rien'; if (S.fog[a.b]) return 'nuage'; }
    if (a.t === 'see' && (S.isl[a.p] || !S.fog[a.p])) return 'rien';
    if (a.t === 'cut' && linkOf(S, a.a, a.b) < 0) return 'rien';
    return '';
  }
  function act(S, a) {
    const no = can(S, a); if (no) return { no };
    const r = {}, free = (a.t === 'link' && has(S, 'niveau') || a.t === 'see' && has(S, 'velo')) && !S.free;
    if (free) S.free = 1; else if (a.t !== 'cut') S.acts--;
    if (a.t === 'link') { const i = linkOf(S, a.a, a.b); if (i >= 0) S.link.splice(i, 1); S.link.push([a.a, a.b]); S.cnt.links++; r.kind = kind(a.a, a.b); }
    if (a.t === 'cut') S.link.splice(linkOf(S, a.a, a.b), 1);
    if (a.t === 'care') { S.care--; const q = S.isl[a.p]; q.i = Math.max(0, q.i + 2 * a.d); }
    if (a.t === 'move') { S.isl[a.b] = S.isl[a.a]; S.isl[a.a] = null; r.lost = 0; S.link = S.link.map(l => l.map(p => p === a.a ? a.b : p)).filter(l => adj(l[0], l[1]) && l[0] !== l[1] || !++r.lost); }
    if (a.t === 'see') { S.fog[a.p] = 0; S.cnt.seen++; r.ter = S.ter[a.p]; r.mem = S.mem[a.p]; S.mem[a.p] = 0; if (r.mem) S.breath = Math.min(S.bmax, S.breath + 1); }
    return r;
  }

  /* ---------------------------------------------------------------- une semaine
     Ordre fixe, montré à l'écran dans cet ordre : météo, liens, nature de chaque île, débordements, naissances, dons. */
  const horizon = S => { const q = get(S, PEU); return Math.max(q && q.i >= 3 ? q.s : 0, has(S, 'lampe') ? 1 : 0) + (alive(S, CUR) ? 1 : 0); };
  function week(S) {
    const L = [], say = (t, p, d, w, f) => L.push({ t, p, d, w, f });
    const isl = S.isl, over = [], fear0 = at(S, PEU) >= 0 && lvl(S, PEU) === 0;
    // 1. météo de la vie
    const wx = S.wx[S.week];
    if (wx && wx.fx) for (const k in wx.fx) {
      const p = at(S, +k); if (p < 0) continue; let d = wx.fx[k];
      const bad = +k === JOI ? d < 0 : d > 0;
      if (bad && fear0) d *= 2;
      if (S.ter[p] === 3 || S.link.some(l => (l[1] === p || l[0] === p && kind(l[0], l[1]) === 'p') && isl[l[0] === p ? l[1] : l[0]].k === COU && isl[l[0] === p ? l[1] : l[0]].i >= 3)) d = Math.trunc(d / 2);
      if (bad && has(S, 'echarpe')) d -= Math.sign(d);
      if (d) { isl[p].i = Math.max(0, isl[p].i + d); say('wx', p, d, 'meteo'); }
    }
    // 2. liens
    const i1 = isl.map(q => q ? q.i : 0), laugh = at(S, RIR) >= 0 ? 1 : 0;
    const flow = (a, b, q, w) => {
      const A = isl[a], B = isl[b]; if (i1[a] < 3 && A.k < 10 || q <= 0) return;
      let d = 0, g = 0;
      if (B.k >= 10) { if (B.k === ENN && (A.k === JOI || A.k === CUR || A.k === AUD) || B.k === JAL && (A.k === FRA || A.k === TEN || A.k === TRI)) { B.t = 0; say('leave', b, 0, w, a); } if (B.k === RIR && A.k === JOI) return; return; }
      switch (A.k) {
        case COL: d = B.k === TRI ? -q : q; break;
        case TRI: g = q + (has(S, 'rabot') ? 1 : 0) + (A.s === 3 ? 1 : 0); if (B.k === COL) d = -q; break;
        case PEU: d = B.i > CALM ? -Math.min(q, B.i - CALM) : 0; break;
        case JOI: if (B.k === TRI) g = q; d = B.k === PEU ? -q : B.i < CALM ? Math.min(q, CALM - B.i) : 0; break;
        case FRA: d = B.i >= cap(B) - 1 ? -3 : 0; break;
        case AUD: d = 1; break;
        case CUR: g = q; break;
        case NOS: if (B.k === TRI) g = q; break;
        case TEN: if (B.k === TRI) g = q; d = B.i > CALM ? -Math.min(q, B.i - CALM) : B.i < CALM ? Math.min(q, CALM - B.i) : 0; break;
        case RIR: if (B.k === JOI) d = 2; break;
      }
      if (d) { d = Math.max(-B.i, d); if (d) { B.i += d; say('flow', b, d, w, a); } }
      if (g && B.k !== A.k) { B.g += g; say('grow', b, g, w, a); }
    };
    if (S.haze) S.haze = 0; else for (const ty of 'cvp') for (const l of S.link) {
      const [a, b] = l; if (kind(a, b) !== ty) continue;
      if (ty === 'c') {
        const q = (S.rule === 'gel' ? 1 : S.rule === 'crue' ? 3 : 2) + laugh;
        if (isl[a].k < 10 && i1[a] >= 3 && S.rule !== 'gel') { const d = Math.min(q, isl[a].i); isl[a].i -= d; say('drain', a, -d, 'c', b); }
        flow(a, b, q, 'c');
      } else if (ty === 'v') flow(a, b, (S.rule === 'vent' ? 2 : 1) + (S.ter[a] === 4 ? 1 : 0) + laugh, 'v');
      else { flow(a, b, 1 + laugh, 'p'); flow(b, a, 1 + laugh, 'p'); }
    }
    // 3. nature de chaque île, terrain
    for (let p = 0; p < N; p++) {
      const q = isl[p]; if (!q) continue; let d = 0;
      if (q.k === COL) d = fear0 ? 3 : 1;
      if (q.k === JOI) d = fear0 ? -2 : has(S, 'radio') && S.link.some(l => l[0] === p || l[1] === p) ? 0 : -1;
      if (q.k === TRI) { d = S.rule === 'sec' ? -1 : 0; if (S.grief && q.i < S.grief) d = Math.min(2, S.grief - q.i); }
      if (q.k === PEU) d = L.some(e => e.t === 'wx') && q.i < 6 ? 1 : 0;
      if (q.k > 3 && q.k < 10 && !MIX[q.k].some(k => S.link.some(l => (l[0] === p || l[1] === p) && isl[l[0] === p ? l[1] : l[0]].k === k && isl[l[0] === p ? l[1] : l[0]].i >= 3))) d = -1;
      d = Math.max(-q.i, d); if (d) { q.i += d; say('self', p, d, 'nature'); }
      if (S.ter[p] === 1 && q.k < 10 && q.i < CALM) { q.i++; say('self', p, 1, 'soleil'); }
      if (S.ter[p] === 2 && q.k < 10) { q.g++; say('grow', p, 1, 'source'); }
      if (q.k === ENN) for (const n of NEAR[p]) if (isl[n] && isl[n].k < 10 && isl[n].i > 1) { isl[n].i--; say('flow', n, -1, 'ennui', p); }
      if (q.k === JAL) { const c = at(S, COL), j = at(S, JOI); if (c >= 0) { isl[c].i++; say('flow', c, 1, 'jalousie', p); } if (j >= 0 && isl[j].i) { isl[j].i--; say('flow', j, -1, 'jalousie', p); } }
    }
    // la Nostalgie retient ce qu'elle touche au-dessus de 3 ; la carte postale garde un peu de Joie
    for (const l of S.link) for (const [a, b] of [[l[0], l[1]], [l[1], l[0]]]) { if (a === l[1] && kind(l[0], l[1]) !== 'p') continue; const B = isl[b]; if (isl[a].k === NOS && isl[a].i >= 3 && B.k < 10 && B.i < 3) { say('flow', b, 3 - B.i, 'garde', a); B.i = 3; } }
    { const j = get(S, JOI); if (j && has(S, 'carte') && j.i < 2) j.i = 2; }
    // croissance
    for (let p = 0; p < N; p++) { const q = isl[p]; if (q && q.k < 10 && q.s < 3 && q.g >= GROW[q.s + 1]) { q.s++; S.cnt.grow++; say('stage', p, q.s); } }
    // feu : les liens qui touchent une Colère brûlante cèdent
    const burn = (p, why) => { S.link = S.link.filter(l => { if (l[0] !== p && l[1] !== p) return true; const o = isl[l[0] === p ? l[1] : l[0]]; if (o.k === COU || o.k === TRI && why === 'feu' || kind(l[0], l[1]) === 'p' && has(S, 'cle')) return true; S.cnt.burn++; say('burn', p, 0, why, l[0] === p ? l[1] : l[0]); return false; }); };
    for (let p = 0; p < N; p++) if (isl[p] && hot(S, isl[p])) burn(p, 'feu');
    // 4. débordements
    let breath = 0;
    for (let p = 0; p < N; p++) {
      const q = isl[p]; if (!q || q.k > 9 || q.i <= cap(q)) continue;
      const ex = q.i - cap(q); q.i = cap(q) - 2; over.push(q.k); S.cnt.over++; breath -= 2; say('over', p, -2, '', ex);
      if (q.k === COL) { burn(p, 'eruption'); for (const n of NEAR[p]) if (isl[n] && isl[n].k < 10) { isl[n].g = Math.max(GROW[isl[n].s], isl[n].g - 3); say('hurt', n, 0, 'eruption', p); } }
      if (q.k === TRI) for (const n of NEAR[p]) if (isl[n] && isl[n].k < 10 && POS[n][1] > POS[p][1] && isl[n].i) { const d = -Math.min(3, isl[n].i); isl[n].i += d; say('flow', n, d, 'inonde', p); }
      if (q.k === JOI) { q.i = 2; const f = at(S, PEU); if (f >= 0) { const d = -Math.min(3, isl[f].i); isl[f].i += d; if (d) say('flow', f, d, 'eblouit', p); } }
      if (q.k === PEU) { S.haze = 1; say('haze', p); }
    }
    if (S.nofear) { const f = get(S, PEU); if (f) f.i = 0; }
    // extinctions : perdre une émotion coûte, la Peur plus que toute autre
    for (let k = 0; k < 4; k++) { const p = at(S, k); if (p >= 0 && isl[p].i === 0) { S.cnt.out++; breath -= k === PEU ? 2 : 1; say('out', p, k === PEU ? -2 : -1); if (k === PEU) { S.cnt.fear0++; const cand = S.link.filter(l => isl[l[0]].k !== COU && isl[l[1]].k !== COU); if (cand.length) { const l = cand[S.week % cand.length]; S.link.splice(S.link.indexOf(l), 1); S.cnt.burn++; say('burn', l[0], 0, 'vide', l[1]); } } } }
    // 5. naissances : deux émotions vives reliées trois semaines de suite
    let baby = false;
    for (const m in MIX) {
      const a = at(S, MIX[m][0]), b = at(S, MIX[m][1]);
      const ok = at(S, +m) < 0 && a >= 0 && b >= 0 && isl[a].i >= 3 && isl[b].i >= 3 && linkOf(S, a, b) >= 0 && !(S.no && S.no.includes(+m));
      S.pair[m] = ok ? (S.pair[m] || 0) + 1 : 0;
      if (S.pair[m] >= BIRTH && !baby) {
        const free = POS.map((_, p) => p).filter(p => !isl[p] && !S.fog[p] && (adj(p, a) || adj(p, b))).sort((x, y) => (adj(y, a) + adj(y, b)) - (adj(x, a) + adj(x, b)));
        if (free.length) { put(S, +m, free[0], 5); S.pair[m] = 0; S.cnt.born++; baby = true; say('born', free[0], +m, '', [a, b]); } else say('noplace', a, +m, '', [a, b]);
      }
    }
    if (alive(S, CUR)) { const f = S.fog.map((v, p) => v && !isl[p] ? p : -1).filter(p => p >= 0); if (f.length) { const p = f[(S.week * 7 + 3) % f.length]; S.fog[p] = 0; S.cnt.seen++; say('see', p, S.mem[p]); S.mem[p] = 0; } }
    // îles errantes : elles repartent d'elles-mêmes
    for (let p = 0; p < N; p++) { const q = isl[p]; if (q && q.k > 9 && --q.t <= 0) { const good = L.some(e => e.t === 'leave' && e.p === p); isl[p] = null; S.link = S.link.filter(l => l[0] !== p && l[1] !== p); say('gone', p, q.k, good ? 'bien' : ''); if (good) { breath += 2; } } }
    if (S.rule === 'brume') { const f = POS.map((_, p) => p).filter(p => !isl[p] && !S.fog[p]); if (f.length > 2) { const p = f[(S.week * 5 + 1) % f.length]; S.fog[p] = 1; say('fog', p); } }
    // 6. dons pour la semaine suivante
    const j = get(S, JOI), c = get(S, COL);
    if (S.tire) breath -= S.tire;
    if (j && j.i >= 3) { const d = j.s > 1 && S.tire ? 2 : 1; breath += d; say('gift', at(S, JOI), d, 'souffle'); }
    S.breath = Math.max(0, Math.min(S.bmax, S.breath + breath));
    S.acts = 3 + (S.dact || 0) + (c && c.i >= 3 ? 1 + (c.s > 1 ? 1 : 0) : 0) + (alive(S, AUD) ? 1 : 0); S.free = 0; S.care = has(S, 'bouilloire') ? 2 : 1;
    S.week++;
    if (S.breath === 0) S.dead = 1;
    return { L, over, breath, wx };
  }
  /* prévision honnête : la météo n'y figure que si la Peur (ou la Curiosité) permet de la voir venir */
  function forecast(S) { const wx = S.wx; S.wx = []; const C = clone(S); S.wx = wx; const w = wx[S.week]; C.wx[C.week] = w; if (w && !w.sure && horizon(S) < 1) C.wx[C.week] = null; const r = week(C); return { S: C, r, blind: !!(w && !w.sure && horizon(S) < 1) }; }
  function comps(S) { const seen = new Set(); let best = 0; for (let p = 0; p < N; p++) if (S.isl[p] && !seen.has(p)) { let q = [p], n = 0; seen.add(p); while (q.length) { const x = q.pop(); n++; for (const l of S.link) for (const [a, b] of [[l[0], l[1]], [l[1], l[0]]]) if (a === x && !seen.has(b)) { seen.add(b); q.push(b); } } best = Math.max(best, n); } return best; }
  /* escalier : chaîne de liens qui touche les cinq rangées, de bas en haut */
  function stairs(S) { let best = 0; for (let s = 0; s < N; s++) if (S.isl[s]) { const go = (p, seen) => { best = Math.max(best, new Set(seen.map(q => POS[q][1])).size); for (const l of S.link) { const o = l[0] === p ? l[1] : l[1] === p ? l[0] : -1; if (o >= 0 && !seen.includes(o) && POS[o][1] <= POS[p][1]) go(o, [...seen, o]); } }; go(s, [s]); } return best; }
  return { COL, TRI, PEU, JOI, COU, FRA, AUD, NOS, CUR, TEN, ENN, JAL, RIR, MIX, CAP, GROW, N, CALM, BIRTH, POS, NEAR, adj, kind, rnd, pick, clone, create, has, at, get, lvl, cap, alive, hot, put, veil, linkOf, deg, can, act, week, forecast, horizon, comps, stairs };
})();
if (typeof module !== 'undefined') module.exports = Sim;
