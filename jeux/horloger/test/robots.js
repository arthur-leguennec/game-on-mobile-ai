/* Robots d'equilibrage : node test/robots.js [parties] . Chacun construit a la main (glouton + echanges) et a sa politique. */
const S = require('../game/sim.js'), R = require('../game/rules.js'), T = require('../game/story.js');
const { ID, GEARS, IDS } = S;
let sd = 1; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
/* cherche une bonne machine pour `turns` tours ; skill = nombre d'essais d'echange */
function build(G, c, items, turns, skill, target = Infinity) {
  const B = c.B, ty = c.ty.slice(), lv = c.lv.slice(), own = new Array(B.n).fill(null), left = items.slice();
  const val = () => { const m = R.measure(c, ty, lv, turns); if (m > 0) return m; const r = S.R; return r.jam ? -1 : (c.B.ami >= 0 && !r.ami) ? -.5 + r.no * .01 : r.used > 5 && c.w === 'epure' ? -1 : r.no * .001; };
  const put = (i, g) => { own[i] = g; ty[i] = g ? g.k : -1; lv[i] = g ? g.l : 0; };
  let cur = val();
  for (let step = 0; step < 16; step++) {
    let b = cur, bi = -1, bg = null; const seen = new Set();
    S.run(B, ty, lv, 0, c.o); const near = B.free.filter(i => ty[i] < 0 && B.nb[i].some(j => S.R.dist[j] >= 0));
    for (const g of left) { const key = g.k * 2 + g.l; if (seen.has(key)) continue; seen.add(key); for (const i of near) { put(i, g); const m = val() + rnd() * 1e-4; if (m > b) { b = m; bi = i; bg = g; } put(i, null); } }
    if (bi < 0) break; put(bi, bg); left.splice(left.indexOf(bg), 1); cur = val();
    if (cur >= target && skill < 200) break;
  }
  const F = B.free.filter(i => !c.lock[i]);
  let temp = .06;
  for (let k = 0; k < skill; k++) {
    if (cur >= target) break; temp *= .997;
    const i = F[rnd() * F.length | 0], r = rnd(); let undo;
    if (r < .45 && left.length) { const j = rnd() * left.length | 0, g = left[j], o = own[i]; put(i, g); if (o) left[j] = o; else left.splice(j, 1); undo = () => { put(i, o); if (o) left[j] = g; else left.splice(j, 0, g); }; }
    else if (r < .9) { const j = F[rnd() * F.length | 0], a = own[i], b = own[j]; if (a === b) continue; put(i, b); put(j, a); undo = () => { put(i, a); put(j, b); }; }
    else { const o = own[i]; if (!o) continue; put(i, null); left.push(o); undo = () => { left.pop(); put(i, o); }; }
    const m = val(); if (m >= cur * (1 - temp * rnd())) cur = m; else undo();
  }
  // retire ce qui ne sert pas
  if (cur >= target) for (const i of F) if (own[i]) { const o = own[i]; put(i, null); if (val() < target) put(i, o); }
  return { ty, lv, used: own.filter(Boolean).map(g => g.u), s: val() };
}
/* politiques : seuils de depense, choix du jour, gout pour les rouages */
const BOTS = {
  moyen:     { skill: 0, max: 4, full: 0, day: ['dormir', 'vivre'], like: [] },
  regulier:  { skill: 40, max: 5, full: .1, day: ['polir', 'dormir', 'vivre'], like: [] },
  debutant:  { skill: 0, max: 6, full: 0, sloppy: 1, day: ['polir', 'dormir', 'chiner'], like: [] },
  genereux:  { skill: 250, max: 6, full: 1, day: ['dormir'], like: [] },
  avare:     { skill: 250, max: 1, full: 0, day: ['polir', 'chiner'], like: [] },
  equilibre: { skill: 250, max: 3, full: .5, day: ['vivre', 'polir', 'dormir'], like: [] },
  vivant:    { skill: 250, max: 4, full: .3, day: ['vivre'], like: [] },
  artisan:   { skill: 250, max: 4, full: .3, day: ['polir'], like: [] },
  chaine:    { skill: 250, max: 4, full: .3, day: ['vivre', 'polir'], kit: 'chaine', like: ['tige', 'courroie', 'miroir', 'boussole'] },
  verrier:   { skill: 250, max: 4, full: .3, day: ['vivre', 'polir'], kit: 'verrier', like: ['verre', 'plume', 'coeur', 'de'] },
  lapidaire: { skill: 250, max: 4, full: .3, day: ['vivre', 'polir'], kit: 'lapidaire', like: ['rubis', 'miroir', 'email', 'veilleuse'] },
  sonneur:   { skill: 250, max: 4, full: .3, day: ['vivre', 'polir'], kit: 'sonneur', like: ['timbre', 'escargot', 'echappement', 'bulbe'] },
  boucles:   { skill: 250, max: 4, full: .3, day: ['vivre', 'polir'], like: ['couronne', 'coeur', 'contrepoids'] },
  jumeaux:   { skill: 250, max: 4, full: .3, day: ['vivre', 'polir'], like: ['jumeau', 'contrepoids', 'email'] },
};
const RANK = { laiton: 1, pignon: 3, tige: 3, balancier: 2, rubis: 2, verre: 3, plume: 1.5, courroie: 1.5, escargot: 4, timbre: 3.5, miroir: 5, couronne: 4, jumeau: 3, contrepoids: 5, email: 6, coeur: 6.5, echappement: 6 };
function play(b, seed, st) {
  const G = R.newRun(seed, b.kit || 'apprenti'); sd = seed * 7 + 3;
  while (!G.over) {
    R.startNight(G); const n = G.night;
    if (n === 12) { const c = R.visit(G, 'camille'), m = build(G, c, R.free(G), 6, b.skill); const w = G.life >= 4 ? 'rendre' : 'offrir';
      if (w === 'rendre') { const f = R.finale(G, c, m.ty, m.lv); R.ending(G, w, f.t); } else { let t = 6; for (let k = 1; k <= 6; k++) if (R.measure(c, m.ty, m.lv, k) >= c.goal) { t = k; break; } if (t < G.h) { const r = R.grant(G, c, m.ty, m.lv, t, []); R.ending(G, w, r.t); } else R.ending(G, 'partir', 0); } break; }
    const order = G.q.slice(); const N = st.n[n] || (st.n[n] = { v: 0, ok: 0, full: 0, turns: 0, ref: 0, h: 0, k: 0 }); N.h += G.h; N.k++;
    let days = 12 - n;
    for (const id of order) {
      const c = R.visit(G, id), W = st.w[c.wish] || (st.w[c.wish] = { v: 0, ok: 0, full: 0, turns: 0, ref: 0 }); N.v++; W.v++;
      let best = null; const budget = Math.min(b.max, G.h - 1 - (b.full === 1 ? 0 : Math.min(8, days)));
      for (let t = 1; t <= Math.min(c.max, budget); t++) { const m = build(G, c, R.free(G), t, b.sloppy ? 0 : b.skill, c.goal); if (m.s >= c.goal) { best = { m, t }; break; } }
      if (best && rnd() < b.full) for (let t = best.t; t <= Math.min(c.max, budget); t++) { const m = build(G, c, R.free(G), t, b.skill, c.full); if (m.s >= c.full) { best = { m, t }; break; } }
      if (!best) { N.ref++; W.ref++; R.refuse(G, id); continue; }
      const r = R.grant(G, c, best.m.ty, best.m.lv, best.t, best.m.used); N.ok += r.t >= 2; N.full += r.t === 3; N.turns += best.t; W.ok += r.t >= 2; W.full += r.t === 3; W.turns += best.t;
      for (const i of best.m.used) { const g = G.inv.find(x => x.u === i); st.use[g.k] = (st.use[g.k] || 0) + 1; }
      if (G.over) break;
      pickGear(G, b, st);
    }
    if (G.over) break; R.endNight(G);
    let k = b.day.find(d => G.dopt.includes(d) && rnd() < .75) || G.dopt[0]; if (G.h < 9 && !(b.day[0] === 'vivre' && G.life < 4)) k = 'dormir';
    let arg; if (k === 'polir') { const a = G.inv.filter(g => !g.l).sort((x, y) => (RANK[IDS[y.k]] || 6) - (RANK[IDS[x.k]] || 6)); arg = a.slice(0, 2).map(g => g.u); }
    R.dawn(G, k, arg); pickGear(G, b, st);
  }
  return G;
}
function pickGear(G, b, st) {
  if (!G.offer) return; let bi = 0, bv = -1;
  G.offer.forEach((k, i) => { const id = IDS[k], v = (RANK[id] || 6) * (b.like.includes(id) ? 3 : 1) + rnd() * 2; if (v > bv) { bv = v; bi = i; } });
  R.take(G, b.skill ? bi : rnd() * 3 | 0);
}
/* un processus par robot, autant que de coeurs : node test/robots.js [parties] [robot] */
function one(name, N) {
  const st = { n: {}, w: {}, use: {} }, a = [], e = {};
  for (let i = 0; i < N; i++) { const g = play(BOTS[name], i + 1, st); a.push(g); e[g.over] = (e[g.over] || 0) + 1; }
  const m = f => +(a.reduce((s, g) => s + f(g), 0) / N).toFixed(1);
  const pc = (o, h) => Object.fromEntries(Object.entries(o).map(([n, x]) => [n, { n: x.v, ok: +(x.ok / x.v).toFixed(2), plein: +(x.full / x.v).toFixed(2), tours: +(x.turns / (x.v - x.ref)).toFixed(2), ...(h ? { h: +(x.h / x.k).toFixed(1) } : {}) }]));
  return { row: { robot: name, exauces: m(g => g.granted), pleins: m(g => g.full), refus: m(g => g.refused), heures: m(g => g.h), donnees: m(g => g.given), vie: m(g => g.life), nuit: m(g => g.night), fins: Object.entries(e).map(x => x.join(':')).join(' ') },
    n: pc(st.n, 1), w: pc(st.w), use: Object.entries(st.use).sort((x, y) => y[1] - x[1]).map(([k, v]) => IDS[k] + ':' + (v / N).toFixed(1)).join(' ') };
}
if (process.env.ROBOT) process.stdout.write(JSON.stringify(one(process.env.ROBOT, +process.env.N)));
else if (require.main === module) {
  const N = +process.argv[2] || 60, only = process.argv[3], names = only ? only.split(',') : Object.keys(BOTS), out = {}; let k = 0;
  const go = () => { const n = names[k++]; if (!n) return; require('child_process').execFile(process.execPath, [__filename], { env: { ...process.env, ROBOT: n, N }, maxBuffer: 1e8 }, (er, so) => { if (er) console.error(er.message); else out[n] = JSON.parse(so); if (Object.keys(out).length === names.length) end(); else go(); }); };
  const end = () => { for (const n of names) if (only || n === 'regulier') { console.log('--', n); console.table(out[n].n); console.table(out[n].w); console.log(out[n].use); } console.table(names.map(n => out[n].row)); };
  for (let i = 0; i < Math.max(1, require('os').cpus().length); i++) go();
}
module.exports = { build, play, BOTS };
