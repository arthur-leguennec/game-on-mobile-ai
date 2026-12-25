/* Robots aux stratégies différentes : année entière, chapitre par chapitre, défis. Sans affichage.
   node test/bots.js [parties par stratégie = 150] ; réparti sur tous les coeurs. */
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads'), os = require('os');
global.Sim = require('../game/sim.js'); global.Story = require('../game/story.js'); global.Run = require('../game/run.js');
const { COL, TRI, PEU, JOI, N } = Sim, K = 5;

function acts(S) {                                       // tous les gestes possibles
  const o = [];
  for (let a = 0; a < N; a++) { if (S.isl[a]) for (const b of Sim.NEAR[a]) { if (S.isl[b]) { o.push({ t: 'link', a, b }); if (a < b && Sim.linkOf(S, a, b) >= 0) o.push({ t: 'cut', a, b }); } else o.push({ t: 'move', a, b }); }
    if (S.isl[a]) o.push({ t: 'care', p: a, d: 1 }, { t: 'care', p: a, d: -1 }); else o.push({ t: 'see', p: a }); }
  return o.filter(x => !Sim.can(S, x));
}
/* valeur d'un état après prévision d'une semaine ; w pondère les goûts de chaque stratégie */
function value(S, w, R) {
  const f = Sim.forecast(S), T = f.S; let v = T.breath * 2.2;
  for (let p = 0; p < N; p++) { const q = T.isl[p]; if (!q || q.k > 9) continue; const c = Sim.cap(q), m = q.i;
    v += (w.g || 1) * (Math.min(q.g, 16) * .35 + q.s * 3) + (q.k > 3 ? (w.mix || 1) * 5 : 0) + (w.love && w.love[q.k] || 0) * m;
    if (q.k < 4) v -= m < 2 ? 3 : 0; if (m > c - 2) v -= 1.5 * (m - c + 2); }
  for (const m in S.pair) v += T.pair[m] * 2.5 * (w.mix || 1);
  v += T.link.length * (w.net || .2) + T.acts * (w.act || .5) + T.cnt.seen * (w.see || .4);
  if (R && R.C && R.C.goal && !w.blind) v += R.C.goal.f(T) / R.C.goal.m * 7;
  if (R && R.ch === 4 && R.mode === 'year') v += new Set(T.isl.map((q, p) => q ? Sim.POS[p][1] : 9)).size * 2.5;      // un joueur lit l'objectif et prépare les cinq rangées
  if (R && R.mode === 'try') v += R.C.f(T) / R.C.m * 10;
  return v;
}
const BOTS = {
  passif: { none: 1 }, hasard: { rand: 1 },
  positif: { w: { love: { 0: -1.5, 1: -1.5, 2: -2.5, 3: 1.5 }, blind: 1 }, bad: 1 },
  sansPeur: { w: { love: { 2: -15 } }, bad: 1 },
  distrait: { w: {}, skip: .88 },
  soigneur: { only: 'care', w: {} },
  jardinier: { w: { g: 2.2 } }, forgeron: { w: { act: 3, love: { 0: .4 } } }, veilleur: { w: { love: { 2: .8 } } },
  lumineux: { w: { love: { 3: .9 } } }, melangeur: { w: { mix: 2.5 } }, tisseur: { w: { net: 1.6 } }, explorateur: { w: { see: 2.5 } },
  sansPonts: { no: 'p', w: {} }, sansVents: { no: 'v', w: {} }, sansCascades: { no: 'c', w: {} }
};
function plan(R, b, r) {
  const S = R.S; if (b.none) return;
  for (let n = 0; n < 9; n++) {
    let l = acts(S); if (b.only) l = l.filter(a => a.t === b.only); if (b.no) l = l.filter(a => a.t !== 'link' || Sim.kind(a.a, a.b) !== b.no);
    if (!l.length) return; if (b.rand) { Sim.act(S, l[r() * l.length | 0]); continue; }
    // comme un joueur : on n'examine qu'une partie des gestes
    let bv = value(S, b.w, R) + .3, ba = null; for (const a of l) { if (r() < (b.skip || .35)) continue; const C = Sim.clone(S); if (a.t === 'see') { Sim.act(C, a); } else Sim.act(C, a); const v = value(C, b.w, R) - (C.acts < S.acts ? .25 : 0) + (a.t === 'see' ? (b.w.see || .4) : 0); if (v > bv) { bv = v; ba = a; } }
    if (!ba) return; Sim.act(S, ba);
  }
}
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
function game(name, seed) {
  const b = BOTS[name], r = rng(seed * 77 + name.length), R = Run.year(seed), o = { goals: [], stop: [], over: [], opts: [], force: 0, sc: 0, born: 0 };
  for (; R.ch < K; R.ch++) {
    const S0 = Run.open(R); let st = 0, ov = 0;
    for (; ;) { plan(R, b, r); const e = Run.step(R); if (e.end === 'stop') { Run.rest(R); st++; if (R.S.week >= R.S.len) break; continue; }
      if (e.scene) { const l = Run.options(R, e.scene), ok = l.filter(x => x.ok); o.opts.push(ok.length); o.sc++; if (ok[0].force !== undefined) o.force++; Run.choose(R, e.scene, ok[r() * Math.max(1, ok.length - (ok.length > 1)) | 0].i); }
      if (e.end) break; }
    o.stop.push(st); o.over.push(R.S.cnt.over); const c = Run.close(R); o.goals.push(+c.ok); R.perk.push(c.of[r() * c.of.length | 0]);
  }
  o.end = Run.ending(R).id; o.born = R.S.isl.filter(q => q && q.k > 3).length; o.stage = R.S.isl.reduce((a, q) => a + (q ? q.s - 1 : 0), 0); o.breath = R.S.breath; o.rel = R.rel; o.fear0 = R.tot.fear0; return o;
}
function trialRun(name, i, seed) { const b = BOTS[name], r = rng(seed * 31 + i), R = Run.trial(i, seed); Run.open(R); for (; ;) { plan(R, b, r); const e = Run.step(R); if (e.end === 'stop') return 0; if (e.end) return +Run.goal(R); } }
function freeRun(name, seed) { const b = BOTS[name], r = rng(seed * 31), R = Run.free(seed); for (; R.S.week < 150;) { plan(R, b, r); const e = Run.step(R); if (e.end === 'stop') break; } return R.S.week; }
module.exports = { BOTS, plan, rng, game };
if (!isMainThread) { const o = []; for (const j of workerData) o.push([j, j.y ? game(j.b, j.y) : j.f ? freeRun(j.b, j.f) : trialRun(j.b, j.i, j.s)]); parentPort.postMessage(o); }
else if (require.main === module) {
  const n = +process.argv[2] || 150, jobs = [], names = Object.keys(BOTS).filter(b => !process.argv[3] || process.argv[3].split(',').includes(b));
  for (const b of names) { for (let s = 1; s <= n; s++) jobs.push({ b, y: s }); if (n < 21) continue; for (let i = 0; i < Story.TRY.length; i++) for (let s = 1; s <= n / 8; s++) jobs.push({ b, i, s }); for (let s = 1; s <= n / 10; s++) jobs.push({ b, f: s }); }
  jobs.sort(() => Math.random() - .5); const W = os.cpus().length, res = []; let left = W; console.time('durée');
  for (let w = 0; w < W; w++) new Worker(__filename, { workerData: jobs.filter((_, i) => i % W === w) }).on('error', e => { throw e; }).on('message', m => {
    res.push(...m); if (--left) return; const av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, pc = x => String(Math.round(x * 100)).padStart(4), ends = {};
    console.log('stratégie     objectifs % par chapitre | arrêts/an  débord.  naiss. stades souffle | choix/scène imposé% peur0 | L K M E');
    for (const b of names) { const g = res.filter(r => r[0].b === b && r[0].y).map(r => r[1]); console.log(b.padEnd(13), [0, 1, 2, 3, 4].map(i => pc(av(g.map(x => x.goals[i])))).join(''), ' |', av(g.map(x => av(x.stop) * K)).toFixed(1).padStart(5), av(g.map(x => av(x.over) * K)).toFixed(1).padStart(8), av(g.map(x => x.born)).toFixed(1).padStart(8), av(g.map(x => x.stage)).toFixed(1).padStart(6), av(g.map(x => x.breath)).toFixed(1).padStart(6), ' |', av(g.map(x => av(x.opts))).toFixed(1).padStart(5), pc(av(g.map(x => x.force / x.sc))), av(g.map(x => x.fear0)).toFixed(1).padStart(6), '|', ['L', 'K', 'M', 'E'].map(k => av(g.map(x => x.rel[k])).toFixed(1)).join(' ')); for (const x of g) ends[x.end] = (ends[x.end] || 0) + 1; }
    console.log('fins', ends);
    if (n > 20) { console.log('\ndéfis (réussite %)', Story.TRY.map((t, i) => i).join('    '), '  | semaines en mode libre'); for (const b of names) console.log(b.padEnd(17), Story.TRY.map((_, i) => pc(av(res.filter(r => r[0].b === b && r[0].i === i).map(r => r[1])))).join(' '), '   |', av(res.filter(r => r[0].b === b && r[0].f).map(r => r[1])).toFixed(0)); }
    console.timeEnd('durée');
  });
}
