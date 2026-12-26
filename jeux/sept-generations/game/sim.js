'use strict';
/* Sept Générations - la simulation, sans aucun affichage.
   Tout l'état tient dans un objet JSON (st) : sauvegarder = JSON.stringify(st). */

/* ===================================================================== hasard reproductible */
let ST = null;                                   // partie en cours (référence de travail)
const rnd = () => { let t = ST.r = (ST.r + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ri = n => rnd() * n | 0, pick = a => a[ri(a.length)], chance = p => rnd() < p;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* tire dans une liste sans répéter avant de l'avoir épuisée */
const tour = (k, a) => { let u = ST.tp[k]; if (!u || !u.length) u = ST.tp[k] = shuffle([...a.keys()]); return a[u.pop()]; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ===================================================================== la vallée : 66 parcelles */
const ROWS = 11, COLS = 6, NT = ROWS * COLS, RIV = [3, 2, 3, 3, 3, 2, 2, 1, 2, 2, 3], ROCS = [0, 5, 17];
const K = { LANDE: 0, FORET: 1, CHAMP: 2, PRE: 3, EAU: 4, CANAL: 5, MAISON: 6, ROC: 7, NOUS: 8, EBOULIS: 9 };
const KN = ['Lande', 'Forêt', 'Champ', 'Pré', 'Rivière', 'Canal', 'Maisons', 'Roche', 'Notre maison', 'Éboulis'];
const rc = i => [i / COLS | 0, i % COLS], ix = (r, c) => r < 0 || c < 0 || r >= ROWS || c >= COLS ? -1 : r * COLS + c;
const NB = [], DIST = [], ALT = [], PENTE = [];
for (let i = 0; i < NT; i++) {
  const [r, c] = rc(i), o = r & 1;
  NB[i] = [ix(r, c - 1), ix(r, c + 1), ix(r - 1, c - 1 + o), ix(r - 1, c + o), ix(r + 1, c - 1 + o), ix(r + 1, c + o)].filter(j => j >= 0);
}
for (let i = 0; i < NT; i++) {                   // distance à la rivière, en parcelles
  let d = 0, front = [i]; const seen = new Set(front);
  while (!front.some(j => RIV[rc(j)[0]] === rc(j)[1])) { d++; front = front.flatMap(j => NB[j]).filter(j => !seen.has(j) && seen.add(j)); }
  DIST[i] = d; const r = rc(i)[0];
  ALT[i] = (ROWS - 1 - r) * .34 + d * .55;
  PENTE[i] = d === 0 ? 0 : r <= 2 ? 2 : d >= 2 ? 1 : 0;       // 0 fond, 1 versant, 2 hauts
}
const isRiv = i => DIST[i] === 0, HAUTS = [...Array(NT).keys()].filter(i => PENTE[i] > 0 && !ROCS.includes(i)), MAISON0 = 5 * COLS + 4;
const AMONT = i => NB[i].filter(j => ALT[j] > ALT[i] + .1);   // voisins situés plus haut

/* ===================================================================== lecture de l'état */
const P = id => ST.ppl[id], T = i => ST.til[i], FA = id => ST.facts[id];
const chef = () => P(ST.head), age = p => (p.d || ST.year) - p.b, alive = p => p && !p.d;
const has = (p, t) => !!p && p.tr.includes(t), prec = id => ST.prec.includes(id), era = id => ST.era === id;
const home = () => ST.ppl.filter(p => !p.d && p.st === 'ici'), adults = () => home().filter(p => age(p) >= 15);
const kids = p => ST.ppl.filter(q => q.pa === p.i || q.ma === p.i), sibs = p => ST.ppl.filter(q => q !== p && (p.pa >= 0 && q.pa === p.pa || p.ma >= 0 && q.ma === p.ma));
const spouse = p => p.sp.length ? P(p.sp[p.sp.length - 1]) : null;
const count = k => { let n = 0; for (const t of ST.til) if (t.k === k) n++; return n; };
const tilesOf = (k, f) => { const o = []; for (let i = 0; i < NT; i++) if (ST.til[i].k === k && (!f || f(i, ST.til[i]))) o.push(i); return o; };
const near = (i, k) => NB[i].filter(j => ST.til[j].k === k).length, wet = i => NB[i].some(j => ST.til[j].k === K.EAU || ST.til[j].k === K.CANAL);
const bld = b => ST.til.findIndex(t => t.b === b);
const lien = (a, b) => ST.li[a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i] ?? 1;
const setLien = (a, b, v) => { if (a && b && a !== b) ST.li[a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i] = clamp(v, -5, 5); };
const now = () => ST.gen * 4 + ST.sea;

/* Ce que retient une parcelle : arbres vivants, puis racines mortes qui pourrissent en deux générations. */
const hold = i => { const t = T(i); const live = t.k === K.FORET ? (t.a >= 25 ? 1 : .35 + t.a * .026) : t.k === K.LANDE || t.k === K.EBOULIS ? .35 : t.k === K.PRE ? .25 : t.k === K.CHAMP ? .08 : 0; return Math.min(1, Math.max(live, t.ro)); };
const cover = () => { let s = 0; for (const i of HAUTS) s += hold(i); return s / HAUTS.length; };
const floodRisk = () => clamp((.60 - cover()) * 2 + (era('barrage') ? 0 : 0) - (ST.fl.digue ? .28 : 0) - (prec('racines') ? .06 : 0), 0, .95);
const slideRisk = i => { const u = AMONT(i).filter(j => PENTE[j]); if (u.length < 1 || !PENTE[i]) return 0; const h = u.reduce((s, j) => s + hold(j), 0) / u.length; return h < .3 ? .16 : 0; };

/* Rendement d'un champ, pour sept ans. Les mêmes termes servent à l'explication donnée au joueur. */
function yieldOf(i) {
  const t = T(i), o = [];
  let v = t.s / 100 * 4.6; const add = (n, x) => { if (x) { v += x; o.push([n, x]); } };
  if (wet(i)) add('eau proche', 1.1); if (near(i, K.FORET)) add('abri des arbres', .5);
  if (has(chef(), 'main')) add('main verte', .6); if (prec('pain')) add('« Le pain d’abord »', .7);
  if (era('froid') && PENTE[i]) add('froid sur le versant', -v * .45);
  if (era('sec') && !wet(i)) add('sécheresse', -v * .5);
  if (cover() < .38 && !wet(i)) add('sources basses', -v * .2);
  if (ST.fl.moulin) add('moulin', .4); if (ST.fl.poison && DIST[i] === 1) add('eau de la mine', -v * .4);
  return { v: Math.max(.3, v), o };
}
function forecast() {                            // prévision honnête de la saison à venir
  const L = ST.til; let p = 0, e = 0, b = 0;
  const nC = count(K.CHAMP), nP = count(K.PRE), nM = count(K.MAISON), nF = tilesOf(K.FORET, (i, t) => t.a >= 25).length;
  for (let i = 0; i < NT; i++) if (L[i].k === K.CHAMP) p += yieldOf(i).v;
  const best = has(chef(), 'bete') ? .5 : 0;
  const herd = 5 + nM + (best ? 2 : 0), q = tilesOf(K.PRE).reduce((s, i) => s + clamp(L[i].s / 55, .1, 1), 0) / Math.max(1, nP), eP = (Math.min(nP, herd) + Math.max(0, nP - herd) * .15) * q;
  p += eP * (1 + best); e += eP * (1.1 + best + (era('laine') ? 1.8 : 0) + (prec('troupeau') ? .6 : 0));
  e += nM * (.9 + (era('route') ? .8 : 0) + (era('exode') ? -.5 : 0) + (prec('porte') ? .5 : 0)); b += Math.min(8, nF * .3) + (ST.fl.scierie ? 3 : 0);
  if (ST.fl.scierie) e += 2; if (ST.fl.mine) e += 6; if (ST.fl.rail) e += 3; if (ST.fl.auberge) e += 2; if (ST.fl.ecole) e -= 1;
  e += ST.ppl.filter(q => q.st === 'parti' && !q.d && lien(q, chef()) >= 3).length * .7;
  const eat = home().length * 1.3 + nM * 1.6, burn = 1 + nM * .25 + (era('froid') ? 1 + nM * .5 : 0);
  if (has(chef(), 'avare')) e += 1.5; if (has(chef(), 'jeu')) e -= 1.5; const tax = Math.round(1 + ST.gen * .9 + home().length * .35 + Math.max(0, ST.res.e - 30) * .22); e -= tax;
  return { p: Math.round(p - eat), e: Math.round(e), b: Math.round(b - burn), pp: Math.round(p), eat: Math.round(eat), bb: Math.round(b), burn: Math.round(burn), tax };
}
function armsMax() {
  const h = chef(), n = Math.min(5, adults().filter(p => age(p) < 66).length);
  return Math.max(4, 4 + n + Math.floor(count(K.MAISON) / 3) + (has(h, 'bras') ? 2 : 0) - (has(h, 'fragile') ? 1 : 0) - (era('guerre') ? 2 : 0) - (era('exode') ? 1 : 0) + (era('commencements') ? 2 : 0) + (prec('corvee') ? 2 : 0) + ST.bras);
}
const ecouteMax = () => (ST.sea === 3 ? 1 : 2) + (prec('ecoute') ? 1 : 0);

/* ===================================================================== chronique : chaque fait garde ses causes */
function fact(x, o = {}) {
  const f = { i: ST.facts.length, y: ST.year, g: ST.gen, s: ST.sea, x: typo(x), w: (o.w || []).map(p => p.i), t: o.t ?? -1, c: (o.c || []).filter(c => c >= 0 && ST.facts[c]), k: o.k || '', m: o.m ?? 1 };
  ST.facts.push(f); return f.i;
}
const duo = (a, b, m, f) => a.s === 'f' && b.s === 'f' ? f : m;
const typo = s => s.replace(/(^|[^\wà-ÿ])([dD]e|[qQ]ue|[jJ]usque) (?=[AEIOUYÉÈÊÂÎÔH][a-zà-ÿ])/g, (m, a, b) => a + b.slice(0, -1) + '’').replace(/(^|[^\wà-ÿ])([dD])e le (?=[A-ZÉ])/g, '$1$2u ').replace(/(^|[^\wà-ÿ])([dD])e les (?=[A-ZÉ])/g, '$1$2es ').replace(/(^|[^\wà-ÿ])à le (?=[A-ZÉ])/g, '$1au ').replace(/(^|[^\wà-ÿ])à les (?=[A-ZÉ])/g, '$1aux ').replace(/« ([^»]*?)« ([^«»]*?) »/g, '« $1“$2”').replace(/'/g, '’').replace(/ +$/, '').replace(/ ([;:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/\s+\n/g, '\n').replace(/\.\.\./g, '…');
const tag = (k, n = 1) => { ST.tags[k] = (ST.tags[k] || 0) + n; };

/* ===================================================================== personnes */
const GENES = { hd: 5, no: 6, ey: 5, mo: 5, br: 4, hc: 6, sk: 4, ec: 4, me: 0, fr: 0 };
function mkGenes(o) { const g = {}; for (const k in GENES) g[k] = GENES[k] ? ri(GENES[k]) : 0; if (chance(.07)) g.me = 1; if (chance(.2)) g.fr = 1; return Object.assign(g, o); }
function newName(s) {
  const used = new Set(ST.ppl.slice(-26).map(p => p.n)), L = (s === 'f' ? PRENOMS_F : PRENOMS_M).filter(n => !used.has(n));
  return pick(L.length ? L : (s === 'f' ? PRENOMS_F : PRENOMS_M));
}
function person(o) {
  const s = o.s || (chance(.5) ? 'f' : 'm');
  const p = Object.assign({ i: ST.ppl.length, n: '', s, b: ST.year, d: 0, pa: -1, ma: -1, sp: [], tr: [], h: -1, st: 'ici', ge: ST.gen, ha: ri(6), g: null, sg: 1 }, o, { s });
  if (!p.n) p.n = newName(s); if (!p.g) p.g = mkGenes(); if (!p.tr.length) p.tr = rollTraits(2);
  ST.ppl.push(p); return p;
}
function rollTraits(n, avoid = []) { const o = avoid.slice(); let k = 0; for (const t of shuffle(Object.keys(TRAITS))) { if (k >= n) break; if (!o.includes(t) && !o.some(q => TRAITS[q].x === t || TRAITS[t].x === q)) { o.push(t); k++; } } return o.slice(avoid.length); }
function birth(a, b) {                           // le sang passe : parents, parfois un grand-parent
  const ma = a.s === 'f' ? a : b, pa = a.s === 'f' ? b : a, g = {}, anc = [ma, pa].flatMap(p => p ? [P(p.ma), P(p.pa)] : []).filter(Boolean);
  for (const k in GENES) { const src = anc.length && chance(.14) ? pick(anc) : chance(.5) && ma && pa ? ma : pa || ma; g[k] = src.g[k]; }
  if (chance(.05)) g.hc = ri(6);
  const tr = [], add = (t, from) => { if (tr.length < 3 && !tr.includes(t) && !tr.some(q => TRAITS[q].x === t || TRAITS[t].x === q)) { tr.push(t); return from; } };
  let saut = null; const pr = prec('sang') ? .7 : .46;
  for (const p of [ma, pa]) if (p) for (const t of p.tr) if (chance(pr)) add(t);
  for (const p of anc) for (const t of p.tr) if (!ma?.tr.includes(t) && !pa?.tr.includes(t) && chance(.13) && add(t, p)) saut = { t, p: p.i };
  while (tr.length < 1 || (tr.length < 2 && chance(.55))) add(rollTraits(1, tr)[0] || 'curieux');
  const c = person({ pa: pa ? pa.i : -1, ma: ma ? ma.i : -1, b: ST.year + ri(4), tr, g, h: -1, ge: ST.gen + 1, saut, sg: Math.max(ma?.sg || 0, pa?.sg || 0) });
  setLien(c, a, 2); return c;
}
function die(p, how, c = [], k = 'mort') {
  if (!p || p.d) return -1; p.d = ST.year; const id = fact(how, { w: [p], c, k, m: 2 }); p.df = id; return id;
}
const hname = h => ST.hou[h].n, house = h => ST.hou[h];
function newChef(h) { const s = chance(.4) ? 'f' : 'm'; house(h).c = { n: newName(s), s, g: mkGenes({ no: house(h).g.no, hd: house(h).g.hd, hc: house(h).g.hc }), a: 30 + ri(20) }; }

/* ===================================================================== nouvelle partie */
function newGame(o = {}) {
  const st = ST = { v: 1, seed: o.seed ?? (Math.random() * 2 ** 31 | 0), r: 0, gen: 1, sea: 0, year: 1, fam: o.fam || '', ppl: [], head: 0, til: [], li: {}, res: { p: 12, b: 10, e: 10 }, arms: 0, armsM: 0, bras: 0, ec: 0, lan: [], q: [], ech: [], facts: [], sec: [], hou: [], prec: [], tags: {}, era: 'commencements', eras: ['commencements'], seen: {}, last: {}, sans: {}, tp: {}, fl: {}, leg: o.leg || null, known: o.known || [], ph: 'epoque', cand: [], heads: [], und: null, end: null, neg: 0, cut: 0, pla: 0, rel: {}, n: {}, st0: {} };
  st.r = st.seed; rnd(); rnd(); for (const s of SITL) if (!s.echo && !s.ep && !s.leg && chance(.42)) st.sans[s.id] = 1;
  if (!st.fam) st.fam = pick(NOMS); st.val = pick(VALLEES);
  const names = shuffle(LIEUX);
  for (let i = 0; i < NT; i++) {
    let k = isRiv(i) ? K.EAU : ROCS.includes(i) ? K.ROC : PENTE[i] === 2 || (PENTE[i] && chance(.80)) ? K.FORET : chance(.38) ? K.FORET : K.LANDE;
    st.til.push({ k, a: k === K.FORET ? 40 + ri(80) : 0, s: clamp(78 - PENTE[i] * 13 + ri(16) + (DIST[i] === 1 ? 6 : 0), 20, 100), ro: 0, f: -1, b: '', n: k === K.EAU || k === K.ROC ? '' : names[i % names.length] });
  }
  const set = (i, k) => { st.til[i].k = k; st.til[i].a = 0; };
  set(MAISON0, K.NOUS); set(ix(6, 3), K.CHAMP); set(ix(7, 3), K.CHAMP); set(ix(6, 4), K.PRE); set(ix(9, 3), K.MAISON); set(ix(5, 3), K.LANDE); st.til[MAISON0].n = 'la Maison';
  const hs = shuffle(MAISONS);
  for (let h = 0; h < 3; h++) { st.hou.push({ n: hs[h].n, ty: hs[h].ty, rel: 0, gr: [], g: mkGenes(), c: null }); newChef(h); }
  // le couple fondateur
  const s = chance(.5) ? 'f' : 'm', a = person({ s, b: -23, tr: o.tr || rollTraits(2), ge: 1, g: mkGenes({ me: 0 }) });
  st.head = a.i; st.heads.push(a.i);
  if (o.leg) { const L = LEGENDES[o.leg.k]; if (L && L.d) L.d(st); }
  fact(`${a.n} ${st.fam} est arrivé${e(a)} dans ${st.val} avec une hache, deux poules et l'idée de rester.`, { w: [a], t: MAISON0, m: 2, k: 'maison' });
  beginSeason(); return st;
}

/* ===================================================================== le geste : tirer une parcelle vers une autre */
const SRC = { [K.FORET]: 'foret', [K.CHAMP]: 'champ', [K.PRE]: 'pre', [K.EAU]: 'eau', [K.CANAL]: 'eau', [K.MAISON]: 'maison', [K.NOUS]: 'maison', [K.LANDE]: 'lande' };
const OUT = { foret: K.FORET, champ: K.CHAMP, pre: K.PRE, eau: K.CANAL, maison: K.MAISON, lande: K.LANDE };
const srcOf = i => SRC[T(i).k] || '';
const FAVEUR = ['foret', 'eau', 'champ', 'maison'];
/* coût en bras d'une parcelle ; -1 = impossible. from : parcelle précédente du tracé (l'eau descend, elle ne monte pas). */
function stepCost(src, from, to) {
  const t = T(to), k = t.k, out = OUT[src];
  if (k === out || k === K.EAU || k === K.ROC || k === K.NOUS || k === K.MAISON || t.b || !NB[from].includes(to) || ST.lan.some(l => l.b.t === to)) return -1;
  if (src === 'lande') return k === K.CHAMP || k === K.PRE || k === K.CANAL ? 0 : -1;
  if (k === K.EBOULIS && src !== 'foret') return -1;
  if (src === 'eau' && (k === K.FORET || ALT[to] > ALT[from] + .22)) return -1;
  let c = 1; if (PENTE[to] === 2 && src !== 'foret' && src !== 'pre') c++;
  if (k === K.FORET && t.a >= 25) c++; if (src === 'maison') c++;
  if (src === 'foret' && prec('plante')) c = Math.max(.5, c - .5);
  if (src === 'maison' && has(chef(), 'batir')) c--;
  if (FAVEUR[ST.sea] === src) c /= 2;               // chaque saison a son travail
  return Math.max(.5, Math.round(c * 2) / 2);
}
const woodCost = () => prec('pierre') ? 2 : 3, cutGain = t => t.a < 25 ? 0 : (t.a >= 80 ? 5 : 3) + (era('commencements') ? 1 : 0);
function pathCost(path) { let c = 0, b = 0, g = 0; const src = srcOf(path[0]); for (let i = 1; i < path.length; i++) { c += stepCost(src, path[i - 1], path[i]); if (src === 'maison') b += woodCost(); if (T(path[i]).k === K.FORET && src !== 'foret') g += cutGain(T(path[i])); } return { c, b, g, src }; }
function trace(path) {                           // applique un tracé ; renvoie un résumé ou null
  if (path.length < 2) return null; const q = pathCost(path), src = q.src;
  if (q.c > ST.arms + 1e-6 || q.b > ST.res.b + q.g) return null;
  const { und, ...rest } = ST; ST.und = JSON.stringify(rest);
  const out = OUT[src], h = chef(), n = path.length - 1, cutT = [], old = [];
  for (let j = 1; j <= n; j++) {
    const i = path[j], t = T(i); old.push([i, t.k]);
    if (t.k === K.FORET && t.a >= 12) { cutT.push(i); t.ro = Math.min(1, t.a / 25); }
    t.k = out; t.a = 0;
  }
  ST.arms -= q.c; ST.res.b += q.g - q.b; const nm = lieux(path.slice(1).map(i => T(i).n)); let f = -1;
  if (cutT.length) {
    ST.cut += cutT.length; tag('coupe', cutT.length); if (era('marine')) { ST.res.e += cutT.length * 4; }
    if (prec('plante')) for (const i of cutT) T(i).lent = 1;
    f = fact(`${h.n} a abattu la forêt ${lieux(cutT.map(i => T(i).n), 1)}.`, { w: [h], t: cutT[0], k: 'coupe', m: cutT.length > 2 ? 2 : 1 }); for (const i of cutT) T(i).cf = f;
  }
  if (src === 'foret') { ST.pla += n; tag('arbre', n); f = fact(`${h.n} a planté ${n > 1 ? n * 60 + ' arbres' : 'des arbres'} ${lieux(path.slice(1).map(i => T(i).n), 2)}.`, { w: [h], t: path[1], k: 'arbre', m: n > 3 ? 2 : 1 }); }
  if (src === 'eau') { tag('eau', n); f = fact(`${h.n} a creusé un canal jusqu'${lieux([T(path[n]).n], 2)}.`, { w: [h], t: path[n], k: 'eau', m: n > 2 ? 2 : 1 }); }
  if (src === 'maison') { tag('pierre', n); f = fact(`On a bâti ${n > 1 ? 'des maisons' : 'une maison'} ${lieux(path.slice(1).map(i => T(i).n), 2)}, du temps ${de(h.n)}.`, { w: [h], t: path[1], k: 'maison' }); }
  if (src === 'pre') tag('bete', n);
  for (let j = 1; j <= n; j++) T(path[j]).f = f >= 0 ? f : T(path[j]).f;
  ST.rel[src] = (ST.rel[src] || 0) + n;
  return { src, n, wood: q.g - q.b, cut: cutT, old, f };
}
function undo() { if (!ST.und) return null; const o = JSON.parse(ST.und); o.und = null; return ST = o; }

/* ===================================================================== situations : contexte et choix */
const SIT = {}, SITL = [];
function view(s, b) {                            // b : liaisons enregistrées (nombres) -> objets vivants
  const v = { s, H: chef(), st: ST, F: -1 };
  for (const k in b) v[k] = 'abd'.includes(k) && k.length === 1 ? P(b[k]) : b[k];
  if (b.h !== undefined) { v.M = ST.hou[b.h]; v.C = v.M.c; }
  if (b.t !== undefined) v.L = ST.til[b.t].n;
  if (b.f !== undefined) v.O = ST.facts[b.f];
  v.r = o => { for (const k in o) ST.res[k] = Math.max(k === 'e' ? -20 : 0, ST.res[k] + o[k]); };
  v.lien = (x, y, n) => setLien(x, y, lien(x, y) + n);
  v.rel = (h, n) => { ST.hou[h].rel = clamp(ST.hou[h].rel + n + (n > 0 && prec('parole') ? 1 : 0), -6, 6); };
  v.tort = h => { ST.hou[h].gr.push(v.F); };
  v.echo = (id, dg, o = {}) => { ST.ech.push({ id, due: now() + Math.round(dg * 4) + ri(2), b: { ...ser(o), f: v.F } }); v.graine = 1; };
  v.secret = (id, x) => { ST.sec.push({ id, x: typo(x), f: v.F, g: ST.gen, dit: 0, h: b.h, a: b.a, vu: 0 }); v.graine = 1; v.k = ST.sec.length - 1; tag('silence'); };
  v.tag = tag; v.trait = (p, t) => { if (p && !p.tr.includes(t)) { p.tr = p.tr.filter(q => TRAITS[q].x !== t && TRAITS[t].x !== q); p.tr.push(t); if (p.tr.length > 4) p.tr.shift(); } };
  v.mort = p => { if (p && !p.d) { p.d = ST.year; p.df = v.F; } };
  v.part = p => { if (p) { p.st = 'parti'; p.pf = v.F; tag('exil'); } };
  v.rentre = p => { if (p) p.st = 'ici'; };
  v.bat = (b, t, k = K.LANDE) => { ST.fl[b] = 1; if (t >= 0) { T(t).b = b; T(t).k = k; T(t).a = 0; T(t).f = v.F; } };
  v.kind = (t, k) => { if (t >= 0 && T(t).k !== K.EAU) { if (T(t).k === K.FORET && T(t).a > 12) { T(t).ro = 1; T(t).cf = v.F; } T(t).k = k; T(t).a = 0; T(t).f = v.F; } };
  v.nom = (t, n) => { if (t >= 0) T(t).n = typo(n); };
  v.bras = n => { ST.arms = Math.max(0, ST.arms + n); };
  v.flag = (k, x = 1) => { ST.fl[k] = x; };
  return v;
}
const ser = b => { const o = {}; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' ? b[k].i : b[k]; return o; };
function inst(id, b) { return { id, b: ser(b || {}) }; }
function read(l) {                               // texte et choix d'une situation, prêts à afficher
  const s = SIT[l.id], v = view(s, l.b), cs = [];
  s.c.forEach((c, i) => {
    const o = c[3] || {}; if (o.si && !o.si(v)) return; if (o.tr && !(o.tr === '*' ? 0 : has(v.H, o.tr))) return;
    let ok = true; for (const k in o.r || {}) if (o.r[k] < 0 && ST.res[k] < -o.r[k]) ok = false;
    cs.push({ i, l: typo(typeof c[0] === 'function' ? c[0](v) : c[0]), r: o.r || null, tr: o.tr || '', ok });
  });
  if (!cs.some(c => c.ok)) cs.forEach(c => c.ok = true);
  return { t: typo(typeof s.t === 'function' ? s.t(v) : s.t), x: typo(s.x(v)), c: cs, who: v.a || null, H: v.C || null, hi: l.b.h, tile: l.b.t ?? -1, cause: l.b.f ?? -1, echo: !!s.echo };
}
function choose(l, i) {
  const o0 = read(l), s = SIT[l.id], v = view(s, l.b), c = s.c[i], o = c[3] || {}, before = { ...ST.res };
  const txt = c[1](v), w = [v.H, v.a, v.b].filter((p, j, a) => p && a.indexOf(p) === j);
  v.F = fact(txt, { w, t: l.b.t ?? -1, c: l.b.f !== undefined ? [l.b.f] : [], k: s.k || s.cat || '', m: 2 }); { const f = FA(v.F), r0 = o0; f.n = r0.t; f.o = r0.x; f.l = typo(typeof c[0] === 'function' ? c[0](v) : c[0]); }
  if (o.r) v.r(o.r); if (c[2]) c[2](v);
  ST.seen[l.id] = (ST.seen[l.id] || 0) + 1; ST.last[l.id] = now(); ST.und = null;
  ST.lan = ST.lan.filter(x => x !== l); if (!s.echo && !l.dir) ST.ec--; ST.q = ST.q.filter(x => x !== l); ST.lan = ST.lan.filter(tient);
  return { x: ST.facts[v.F].x, f: v.F, seed: !!v.graine, d: { p: ST.res.p - before.p, b: ST.res.b - before.b, e: ST.res.e - before.e } };
}
/* une lanterne s'éteint si la personne n'est plus là ou si la parcelle a changé entre-temps */
const tient = l => ['a', 'b'].every(q => l.b[q] === undefined || (!P(l.b[q]).d && P(l.b[q]).st === 'ici')) && (l.b.t === undefined || l.tk === undefined || T(l.b.t).k === l.tk);
function drawLanterns(n) {
  const out = [], cats = {}, who = new Set();
  const L = [];
  for (const s of SITL) {
    if (s.echo || s.dir || ST.sans[s.id] || ST.gen < (s.g?.[0] ?? 1) || ST.gen > (s.g?.[1] ?? 7) || (s.ep && !era(s.ep)) || (s.sa && !s.sa.includes(ST.sea)) || (s.leg && !(ST.known.includes(s.leg) || ST.leg?.k === s.leg))) continue;
    if (ST.seen[s.id] && !(s.re && now() - ST.last[s.id] >= s.re * 4)) continue;
    L.push([s, (s.w || 1) * (s.ep ? 3.2 : 1) * (s.leg ? (ST.leg?.k === s.leg ? 3 : 1.3) : 1) * (ST.off?.[s.id] ? .25 : 1)]);
  }
  while (out.length < n && L.length) {
    let tot = 0; for (const x of L) tot += x[1] / (1 + 2.5 * (cats[x[0].cat] || 0)); let r = rnd() * tot, j = 0;
    for (; j < L.length - 1; j++) { r -= L[j][1] / (1 + 2.5 * (cats[L[j][0].cat] || 0)); if (r <= 0) break; }
    const s = L.splice(j, 1)[0][0], b = s.si ? s.si() : {}; if (!b || b.h === -1 || b.t === -1) continue;
    const l = inst(s.id, b === true ? {} : b), key = b.a ? 'p' + b.a.i : b.h !== undefined ? 'h' + b.h : ''; if (key && who.has(key)) continue; who.add(key);
    cats[s.cat] = (cats[s.cat] || 0) + 1; const v = view(s, l.b); if (l.b.t !== undefined) l.tk = T(l.b.t).k; l.q = typo(s.q(v)); l.t = l.b.t ?? (b.h !== undefined ? pick(tilesOf(K.MAISON).concat(MAISON0)) : MAISON0); out.push(l); (ST.off || (ST.off = {}))[s.id] = now();
  }
  const used = new Set(); for (const l of out) { while (used.has(l.t) || T(l.t).k === K.EAU) { const n2 = NB[l.t].filter(j => !used.has(j) && T(j).k !== K.EAU); if (!n2.length) break; l.t = pick(n2); } used.add(l.t); }
  return out;
}

/* ===================================================================== une saison de vie (sept ans) */
function beginSeason() {
  ST.arms = ST.armsM = armsMax(); ST.bras = 0; ST.ec = ecouteMax(); ST.und = null;
  ST.lan = drawLanterns(ST.sea === 3 ? 2 : 3);
  if (ST.sea === 0 && !spouse(chef()) && !ST.fl['m' + ST.gen]) ST.cand = makeCands();
}
/* ---- alliances */
function makeCands() {
  const h = chef(), s = h.s === 'f' ? 'm' : 'f', o = [], used = [];
  const hs = shuffle([0, 1, 2]).sort((a, b) => house(b).rel - house(a).rel).filter(i => house(i).rel > -4).slice(0, 2);
  const mk = (h0, ty) => { const n = newName(s); if (used.includes(n)) return mk(h0, ty); used.push(n); return { n, s, h: h0, ty, b: ST.year - 19 - ri(9), tr: rollTraits(2), g: mkGenes(h0 >= 0 ? { no: house(h0).g.no, hd: house(h0).g.hd, hc: house(h0).g.hc } : {}), dot: h0 >= 0 ? 4 + ri(6) + (house(h0).ty === 'riche' ? 5 : 0) : ri(3), ha: ri(6) }; };
  for (const i of hs) o.push(mk(i, 'maison')); while (o.length < 3) o.push(mk(-1, o.some(c => c.ty === 'loin') ? 'route' : 'loin'));
  const love = pick(o); love.am = 1; for (const c of o) c.x = typo(tour('por' + c.ty, PORTRAITS[c.ty])(c, h, c.h >= 0 ? house(c.h) : null) + (c.am ? ' ' + tour('amour', AMOURS)(c, h) : ''));
  return o;
}
function marry(i) {
  const h = chef(); ST.fl['m' + ST.gen] = 1; const c = ST.cand[i]; ST.cand = [];
  if (!c) { fact(`${h.n} n'a épousé personne. ${Il(h)} a dit que la maison était déjà assez pleine.`, { w: [h], m: 2, k: 'coeur' }); h.seul = 1; return null; }
  const p = person({ n: c.n, s: c.s, b: c.b, tr: c.tr, g: c.g, h: c.h, ge: ST.gen, ha: c.ha, sg: 0 }); h.sp.push(p.i); p.sp.push(h.i); setLien(h, p, c.am ? 4 : 1); ST.res.e += c.dot;
  const f = fact(c.h >= 0 ? `${h.n} a épousé ${p.n}, des ${hname(c.h)}${c.am ? tour('noces', NOCES_AMIES) : `, pour ${c.dot} écus et la paix entre deux maisons`}.` : `${h.n} a épousé ${p.n}, que personne ne connaissait${c.am ? ', et qu\'' + il(h) + ' regardait depuis des mois' : ''}.`, { w: [h, p], m: 2, k: 'coeur' });
  if (c.h >= 0) { house(c.h).rel = clamp(house(c.h).rel + 2, -6, 6); house(c.h).al = f; }
  if (!c.am) p.regret = 1; return f;
}
/* ---- le temps passe */
function pass() {
  const ev = [], h = chef(), E = (t, x, o = {}) => ev.push({ t, x: typo(x), ...o }), Fx = (t, x, o) => { const f = fact(x, o); E(t, x, { f, tile: o.t ?? -1, ...o.z }); return f; };
  ST.und = null; ST.n.year0 = ST.year;
  for (const l of ST.lan) neglect(l, E); ST.lan = [];
  const fc = forecast(), y0 = ST.year; ST.year += 7; const sp = spouse(h);
  /* récoltes */
  ST.res.p += fc.p; ST.res.e += fc.e; ST.res.b += fc.b; E('recolte', '', { d: fc });
  if (ST.res.b < 0) { const m = -ST.res.b; ST.res.b = 0; ST.res.e -= m; const v = home().filter(p => age(p) < 8 || age(p) > 62); if (m > 2 && ST.res.e < 0 && v.length && chance(.4)) { const p = pick(v); E('mort', '', { f: die(p, `${p.n} est mort${e(p)} de froid. Il n'y avait plus de bois sec dans la maison.`, lastCut()), who: p.i }); } }
  if (ST.res.p < 0) famine(E, -ST.res.p);
  if (ST.res.e < 0) { if (ST.res.e < -6) debt(E); }
  ST.res.p = Math.min(ST.res.p, 40 + count(K.MAISON) * 2); ST.res.b = Math.min(ST.res.b, 60);
  /* sols, arbres, racines */
  for (let i = 0; i < NT; i++) {
    const t = T(i); t.a += 7;
    if (t.ro > 0 && t.k !== K.FORET) { t.ro -= t.lent ? .07 : .15; if (t.ro <= 0) { t.ro = 0; } }
    if (t.k === K.CHAMP) { t.s += -7 + (near(i, K.PRE) ? 5 : 0) + (near(i, K.FORET) ? 2 : 0) - (PENTE[i] && AMONT(i).every(j => hold(j) < .3) ? 5 : 0) + (prec('jachere') ? 3 : 0); }
    else if (t.k === K.PRE) t.s += near(i, K.PRE) > 2 ? -7 : near(i, K.PRE) > 1 ? -1 : 4; else if (t.k === K.LANDE) { t.s += 9; if (t.a >= 21 && !t.b && near(i, K.FORET) >= 2 && chance(era('exode') ? .6 : .3)) { t.k = K.FORET; t.a = 7; t.f = -1; } }
    else if (t.k === K.FORET) t.s += 5; else if (t.k === K.EBOULIS && t.a > 28) { t.k = K.LANDE; t.a = 0; t.s = 45; }
    t.s = clamp(t.s, 5, 100);
  }
  if (!ST.fl.epuise && tilesOf(K.CHAMP, (i, t) => t.s < 25).length >= 2) { ST.fl.epuise = 1; const i = tilesOf(K.CHAMP, (i, t) => t.s < 25)[0]; Fx('sol', tour('epuise', EPUISES)(T(i).n), { t: i, c: [T(i).f], k: 'terre', m: 2 }); }
  ruptures(E, Fx, y0); lifeEvents(E, Fx, h, sp);
  /* échos arrivés à terme */
  const due = ST.ech.filter(x => x.due <= now() + 1); ST.ech = ST.ech.filter(x => x.due > now() + 1);
  for (const x of due) { const s = SIT[x.id], v = view(s, x.b); if (ST.seen[x.id] >= 2 || ST.last[x.id] > now() - 8 || ST.q.some(q => q.id === x.id)) continue; const r = s.si ? s.si(v) : true; if (!r) continue; ST.q.push(inst(x.id, { ...x.b, ...(r === true ? {} : ser(r)) })); }
  ST.sea++; if (ST.sea > 3) { ST.sea = 3; ST.ph = 'passage'; ST.offre = precOffers(); } else beginSeason();
  return ev;
}
const lastCut = () => { const f = ST.til.map(t => t.cf ?? -1).filter(f => f >= 0).sort((a, b) => b - a)[0]; return f === undefined ? [] : [f]; };
function neglect(l, E) {
  const s = SIT[l.id], v = view(s, l.b); ST.neg++;
  if (s.n) { const x = s.n(v); if (x) { v.F = fact(x, { w: [v.H, v.a].filter(Boolean), t: l.b.t ?? -1, k: s.k || s.cat, m: 1 }); if (s.nd) s.nd(v); E('oubli', x, { f: v.F }); return; } }
  if (v.a && v.a !== v.H && v.a.st === 'ici') { v.lien(v.a, v.H, -1); v.a.att = (v.a.att || 0) + 1; if (v.a.att === 2) { const x = `Deux fois ${v.a.n} a voulu parler à ${v.H.n}. Deux fois on lui a dit : plus tard.`; const f = fact(x, { w: [v.a, v.H], k: 'silence' }); v.a.rf = f; E('oubli', x, { f, who: v.a.i }); } }
  else if (v.M) { v.M.rel = clamp(v.M.rel - 1, -6, 6); }
}
function famine(E, m) {
  const buy = Math.max(0, Math.min(m, Math.floor(ST.res.e))); ST.res.e -= buy; m -= buy; ST.res.p = 0;
  if (buy > 2) E('achat', tour('achat', ACHATS)(buy));
  if (m <= 1) return; tag('faim');
  const c = lastDis(), M = tilesOf(K.MAISON), weak = home().filter(p => p !== chef() && (age(p) < 9 || age(p) > 55));
  if (m > 5 && weak.length && chance(.55)) { const p = pick(weak); E('mort', '', { f: die(p, `La disette a emporté ${p.n}, ${age(p)} an${age(p) > 1 ? 's' : ''}. Il manquait du pain pour ${Math.ceil(m / 2)} bouches.`, c, 'faim'), who: p.i }); }
  if (m > 3 && M.length) {
    const L = shuffle(M).slice(0, clamp(Math.ceil(m / 7), 1, Math.max(1, M.length - 1))); for (const i of L) { T(i).k = K.LANDE; T(i).a = 0; } const i = L[0], n = lieux(L.map(i => T(i).n), 1);
    const x = pick([`Faute de pain, les gens ${n} ont chargé une charrette et fermé leur porte.`, `Les gens ${n} sont partis un matin sans pain. Ils ont laissé la clé sur la porte, pour ne pas qu'on la casse.`, `Trop de bouches, pas assez de champs. Les maisons ${n} se sont vidées avant Noël.`, `On a partagé jusqu'à la moitié d'une moitié. Puis ceux ${n} ont pris la route.`]);
    E('ruine', x, { f: fact(x, { t: i, c, k: 'faim', m: 2 }), tile: i, tiles: L });
  }
  else { const x = `On a mangé les châtaignes, puis les glands, puis les semences.`; if (!ST.fl['di' + ST.gen]) { ST.fl['di' + ST.gen] = 1; E('faim', x, { f: fact(x, { c, k: 'faim' }) }); } }
}
const lastDis = () => { const f = ST.facts.filter(f => ['crue', 'eboulement', 'terre', 'secheresse'].includes(f.k) && f.y > ST.year - 22).pop(); return f ? [f.i] : []; };
function debt(E) {
  const h = [0, 1, 2].sort((a, b) => (house(b).ty === 'riche') - (house(a).ty === 'riche') || house(a).rel - house(b).rel)[0], L = tilesOf(K.CHAMP).concat(tilesOf(K.PRE));
  const m = -ST.res.e; ST.res.e = 0; if (!L.length) return; const i = pick(L); ST.res.e = 3; T(i).k = K.LANDE; T(i).a = 0; house(h).rel = clamp(house(h).rel - 1, -6, 6);
  const x = `Il manquait ${m} écus. Les ${hname(h)} les ont avancés, et ils ont pris ${T(i).n} en gage.`; const f = fact(x, { t: i, k: 'or', m: 2, w: [chef()] }); T(i).f = f; ST.fl.dette = f; E('dette', x, { f, tile: i });
}
/* ---- quand la terre rend ce qu'on lui a fait */
function ruptures(E, Fx, y0) {
  const cv = cover(), r = floodRisk();
  const guilty = HAUTS.filter(i => hold(i) < .35 && T(i).cf >= 0).sort((a, b) => hold(a) - hold(b)), src = [...new Set(guilty.map(i => T(i).cf))].slice(0, 3), F0 = src.length ? FA(src[0]) : null;
  if (r > .04 && !ST.fl.signe) { ST.fl.signe = ST.year; Fx('signe', `La rivière court plus brune qu'avant. Après chaque orage, elle emporte un peu des versants.`, { c: src, k: 'eau', m: 2 }); }
  else if (chance(r) && ST.fl.signe && ST.year - (ST.fl.crue || -99) >= 14) {
    ST.fl.crue = ST.year; const sev = clamp(1 + (r * 5 | 0), 1, 5), low = shuffle([...Array(NT).keys()].filter(i => DIST[i] === 1 && i >= 12 && [K.CHAMP, K.PRE, K.MAISON, K.CANAL].includes(T(i).k))).slice(0, sev);
    const M = low.filter(i => T(i).k === K.MAISON); const who = F0 && F0.w.length ? P(F0.w[0]).n : '';
    const old = low.map(i => [i, T(i).k, T(i).a]);
    for (const i of low) { T(i).s = clamp(T(i).s - 22, 5, 100); if (T(i).k === K.MAISON || chance(.6)) { T(i).k = K.LANDE; T(i).a = 0; } }
    ST.res.p = Math.max(0, ST.res.p - sev * 2); tag('eau');
    const v = sev >= 4 && home().filter(p => p !== chef() && p !== spouse(chef())), dead = v && v.length && chance(.35) ? pick(v) : null;
    const f = Fx('crue', `${tour('crues', CRUES)} Elle a pris ${low.length ? lieux(low.map(i => T(i).n), 3) : 'le pont et la berge'}${M.length ? ', et des murs avec' : ''}.${who ? ` Là-haut, les souches laissées par ${who} en l'an ${F0.y} avaient fini de pourrir : plus rien ne retenait l'eau.` : ''}`, { t: low[0] ?? ix(7, 1), c: src, k: 'crue', m: 3, z: { tiles: low, sev, old: old.filter(([i, k]) => T(i).k !== k) } });
    for (const i of low) T(i).f = f; if (dead) E('mort', '', { f: die(dead, `${dead.n} n'est pas revenu${e(dead)} de la berge.`, [f]), who: dead.i });
  }
  if (ST.year - (ST.fl.ebo || -99) > 20) for (const i of shuffle([...Array(NT).keys()].filter(i => [K.MAISON, K.CHAMP, K.PRE].includes(T(i).k)))) {
    if (!chance(slideRisk(i) * (T(i).k === K.PRE ? .5 : 1))) continue; const u = AMONT(i).filter(j => T(j).cf >= 0 && hold(j) < .3)[0]; const c = u >= 0 ? [T(u).cf] : [], was = T(i).k;
    T(i).k = K.EBOULIS; T(i).a = 0; ST.fl.ebo = ST.year; const f = Fx('eboulement', `${tour('glisse', GLISSES)(T(i).n)}${was === K.MAISON && !ST.fl.messe ? (ST.fl.messe = 1, ' Les gens étaient à la messe, les bêtes non.') : ''}${u >= 0 ? ` Au-dessus, ${T(u).n} ${sg(T(u).n) ? 'n\'avait' : 'n\'avaient'} plus un arbre depuis l'an ${FA(T(u).cf).y}.` : ''}`, { t: i, c, k: 'eboulement', m: 2 }); T(i).f = f; break;
  }
  if (cv < .36 && ST.year - (ST.fl.sec || -99) > 40 && chance(.4)) { ST.fl.sec = ST.year; for (const i of tilesOf(K.CHAMP)) if (!wet(i)) T(i).s = clamp(T(i).s - 8, 5, 100); Fx('secheresse', tour('seche', SECHES), { c: src, k: 'secheresse', m: 2 }); }
  if (count(K.FORET) > 34 && count(K.CHAMP) && chance(.22)) { const i = pick(tilesOf(K.CHAMP)); if (near(i, K.FORET) > 1) { ST.res.p = Math.max(0, ST.res.p - 4); Fx('sangliers', `Les sangliers ont retourné ${T(i).n}. La forêt est tout près, et elle a faim aussi.`, { t: i, c: [T(i).f], k: 'terre' }); } }
}
/* pendant la crue, on n'a de bras que pour une parcelle */
function sauve(v, i) {
  const o = v.old && v.old.find(q => q[0] === i); if (!o) return -1; T(i).k = o[1]; T(i).a = o[2]; v.old = null; tag('eau'); const f = fact(tour('sauve', SAUVES)(T(i).n), { w: [chef()], t: i, c: [v.f], k: 'eau', m: 2 }); T(i).f = f; return f;
}
/* ---- naissances, départs, morts */
function lifeEvents(E, Fx, h, sp) {
  const n0 = kids(h).filter(alive).length, both = sp && !sp.d && Math.min(age(h), 60) < 47 && (sp.s === 'm' ? age(h) : age(sp)) < 46;
  if (both && ST.sea < 3) {
    let n = ST.sea === 0 ? 1 + (chance(.65) ? 1 : 0) : ST.sea === 1 ? (n0 < 2 ? 1 + (chance(.5) ? 1 : 0) : chance(.6) ? 1 : 0) : n0 < 2 && chance(.6) ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const c = birth(h, sp); c.b = ST.year - ri(6); c.ge = ST.gen + 1; let x = '';
      if (c.saut) x = ` ${Il(c)} a ${TRAITS[c.saut.t].h} ${de(P(c.saut.p).n)}. Cela avait sauté une génération.`; else if (c.g.me && (h.g.me || sp.g.me)) x = ` La mèche blanche est là, au même endroit.`;
      const f = fact(tour('berceau', BERCEAUX)(c) + x, { w: [c, h, sp], k: 'berceau', m: x ? 2 : 1 }); c.nf = f; FA(f).y = c.b; E('naissance', FA(f).x, { f, who: c.i });
    }
  }
  for (const p of ST.ppl) {
    if (p.d || p === h) continue; const a = age(p);
    let q = a > 88 ? .9 : a > 74 ? .5 : a > 64 ? .22 : a > 54 ? .07 : a < 7 ? .05 : .012; if (era('fievre')) q += Math.min(.16, .05 + count(K.MAISON) * .012); if (has(p, 'fragile')) q *= 1.6; if (has(p, 'bras')) q *= .7;
    if (p === sp && ST.sea < 1) q = 0; if (p.ge === ST.gen + 1 && kids(h).filter(alive).length <= 1) q = 0;
    if (chance(q)) {
      const kin = p.st === 'parti'; const x = kin ? tour('loin', MORTS_LOIN)(p) : a > 60 ? tour('vieux', MORTS_VIEUX)(p) : a < 14 ? tour('jeunes', MORTS_JEUNES)(p) : era('fievre') ? tour('fievre', MORTS_FIEVRE)(p) : tour('morts', MORTS)(p);
      const f = die(p, x, kin && p.pf >= 0 ? [p.pf] : []); if (!kin || lien(p, h) > 1) E('mort', FA(f).x, { f, who: p.i });
    }
  }
}

/* ===================================================================== passage : hériter, dire, taire, retenir */
function heirs() {
  const h = chef(), ok = p => alive(p) && age(p) >= 12;
  let L = kids(h).filter(p => ok(p) && p.st !== 'mort'); if (L.length < 2) L = L.concat(ST.ppl.filter(p => ok(p) && !L.includes(p) && p !== h && p.sg && age(p) < 34 && p.ge === ST.gen + 1));
  if (!L.length) { const g = ST.tmpHeir !== undefined ? P(ST.tmpHeir) : person({ b: ST.year - 17 - ri(5), ge: ST.gen + 1, sg: 0, st: 'ici' }); ST.tmpHeir = g.i; g.adop = 1; L = [g]; }
  return L.slice(0, 5);
}
function precOffers() {
  const L = shuffle(Object.keys(PRECEPTES).filter(k => !prec(k) && (!PRECEPTES[k].si || PRECEPTES[k].si(ST)))); const top = L.filter(k => PRECEPTES[k].si); const o = [...new Set([...top.slice(0, 2), ...L])].slice(0, 3); return o;
}
const secretsOpen = () => ST.sec.map((s, i) => ({ ...s, i })).filter(s => !s.vu && !(s.dit && s.dg === ST.gen));
/* heir : id ; dits : indices des secrets révélés ; pc : précepte retenu ; oublie : précepte abandonné */
function transmit(heir, dits, pc, oublie) {
  const h = chef(), n = P(heir), all = heirs(), out = [], loin = n.st === 'parti';
  n.st = 'ici'; for (const s of secretsOpen()) { const S = ST.sec[s.i]; S.dit = dits.includes(s.i) ? 1 : 0; S.dg = ST.gen; if (S.dit) { tag('parole'); if (chance(.3) && !has(n, 'froid')) { n.tr.push('noir'); n.tr = [...new Set(n.tr)].filter(t => TRAITS.noir.x !== t).slice(-4); } } else tag('silence'); }
  if (oublie) ST.prec = ST.prec.filter(p => p !== oublie); if (pc && ST.prec.length < 3) ST.prec.push(pc);
  const f = fact(n.adop ? `${h.n} n'avait plus personne de son sang. ${Il(h)} a donné la clé à ${n.n}, qui dormait à l'étable depuis deux hivers.` : tour('passage', PASSAGES)(h, n), { w: [h, n], k: 'clef', m: 3, t: MAISON0 }); if (n.adop) tag('adopte');
  if (loin) fact(tour('rentre', RENTRES)(n, h), { w: [n, h], k: 'exil', c: n.pf >= 0 ? [n.pf] : [], m: 2 });
  for (const p of all) if (p !== n) {
    const l = lien(p, h), eldest = p.b < n.b - 1;
    if (p.st === 'parti') continue;
    if (eldest) { setLien(p, n, lien(p, n) - 2); }
    if (has(p, 'fuite') || l < 0 || (eldest && has(p, 'orgueil')) || chance(era('exode') ? .7 : .34)) { p.st = 'parti'; const g = fact(l < 0 || (eldest && lien(p, n) < 0) ? tour('amer', DEPARTS_AMERS)(p, n) : tour('depart', DEPARTS)(p, n), { w: [p, n], k: 'exil', c: [f], m: 2 }); p.pf = g; tag('exil'); if ((l < 0 || eldest) && !ST.ech.some(x => x.id === 'e_branche')) { p.amer = 1; ST.ech.push({ id: 'e_branche', due: now() + 6 + ri(3), b: { a: p.i, f: g } }); } else if (chance(.5)) ST.ech.push({ id: (ST.nl = (ST.nl || 0) + 1) % 2 ? 'e_lettre' : 'e_colis', due: now() + 3 + ri(4), b: { a: p.i, f: g } }); }
    else setLien(p, n, lien(p, n));
  }
  if (ST.gen === 7) { n.last = 1; ST.heads.push(n.i); ST.head = n.i; ST.year = Math.max(ST.year, 197); ST.ph = 'fin'; ST.end = ending(); return ST; }
  const oldH = h; if (age(h) > 60 || chance(.45)) { const g = die(h, tour('chef', MORTS_CHEF)(h, n), [], 'mort'); h.st = 'ici'; }
  for (const q of ST.ppl) if (!q.d && q.st === 'ici' && q.ge <= ST.gen - 1 && q !== h && age(q) > 50 && chance(.5)) die(q, tour('vieux', MORTS_VIEUX)(q));
  ST.gen++; ST.sea = 0; ST.head = n.i; ST.heads.push(n.i); n.ge = ST.gen; delete ST.tmpHeir; for (let i = 0; i < 3; i++) newChef(i);
  for (const i of [0, 1, 2]) if (Math.abs(house(i).rel) > 1) house(i).rel -= Math.sign(house(i).rel) * (prec('memoire') ? 0 : 1);
  const E = Object.keys(EPOQUES).filter(k => !ST.eras.includes(k) && EPOQUES[k].g[0] <= ST.gen && EPOQUES[k].g[1] >= ST.gen && (!EPOQUES[k].si || EPOQUES[k].si())); let k = pick(E); if (k === 'barrage' && chance(.35)) k = pick(E); ST.era = k; ST.eras.push(k);
  ST.fl.signe = floodRisk() > .04 ? ST.fl.signe : 0; ST.fl.epuise = 0; ST.st0 = { cv: cover(), m: count(K.MAISON) };
  fact(typeof EPOQUES[k].f === 'function' ? EPOQUES[k].f() : EPOQUES[k].f, { k: 'epoque', m: 2 });
  ST.ph = 'epoque'; beginSeason(); return ST;
}

/* ===================================================================== fins et légendes */
function metrics() {
  const g = ST.tags, away = ST.ppl.filter(p => p.sg && p.st === 'parti').length, blood = P(ST.head).sg, h = chef();
  const L = home().filter(p => p !== h && p !== spouse(h)), li = L.length ? L.reduce((s, p) => s + lien(p, h), 0) / L.length : 0, rel = ST.hou.reduce((s, x) => s + x.rel, 0) / 3;
  return { cv: cover(), foret: count(K.FORET), champ: count(K.CHAMP), pre: count(K.PRE), canal: count(K.CANAL), maison: count(K.MAISON), e: ST.res.e, p: ST.res.p, li, rel, away, blood, tu: ST.sec.filter(s => !s.dit && !s.vu).length + (g.enterre || 0), sol: ST.til.filter((t, i) => PENTE[i] < 2).reduce((s, t) => s + t.s, 0) / ST.til.filter((t, i) => PENTE[i] < 2).length, g };
}
function ending() {
  const m = metrics(); let best = null, bs = -9;
  for (const k in FINS) { const n = NORME.fins[k], s = k === 'lac' ? FINS[k].s(m, ST) : k === 'adopte' ? (m.blood ? -9 : .9) : (FINS[k].s(m, ST) - n[0]) / Math.max(.2, n[1]) + (n[2] || 0); if (s > bs) { bs = s; best = k; } }
  const F = FINS[best], t = legendType();
  const top = ST.facts.filter(f => f.m >= 2 && !['berceau', 'epoque', 'clef', 'coeur'].includes(f.k)), used = [], pickG = g => top.filter(f => f.g === g).sort((a, b) => (b.m + b.c.length * .6 + (causeOf(b.i) ? .8 : 0)) - (a.m + a.c.length * .6 + (causeOf(a.i) ? .8 : 0)))[0];
  for (let g = 1; g <= 7; g++) { const f = pickG(g); if (f) used.push(f.i); }
  return { k: best, n: typo(F.n), x: typo(F.x(m, ST)), hi: used, m: { ...m, g: { ...m.g } }, leg: t };
}
const causeOf = i => ST.facts.some(f => f.c.includes(i));
function legendType() {
  const g = ST.tags, sc = {}; for (const k in LEGENDES) sc[k] = ((g[LEGENDES[k].g] || 0) - NORME.leg[k][0]) / Math.max(.5, NORME.leg[k][1]); const k = Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0], L = LEGENDES[k];
  const F = ST.facts.filter(f => f.w.length && L.fk.includes(f.k) && P(f.w[0]).sg).sort((a, b) => b.m - a.m), h = F.length ? P(F[Math.min(F.length - 1, 1)].w[0]) : P(ST.heads[1]);
  return { k, n: typo(L.n(h)), x: typo(L.x(h, ST)), who: h.n, fam: ST.fam, y: h.b };
}

/* ===================================================================== petites règles de français */
const e = p => p.s === 'f' ? 'e' : '', il = p => p.s === 'f' ? 'elle' : 'il', Il = p => p.s === 'f' ? 'Elle' : 'Il', lui = p => p.s === 'f' ? 'elle' : 'lui';
const voy = n => /^[aeiouyhâàéèêëîïôöûüœ]/i.test(n), de = n => voy(n) ? 'd\'' + n : 'de ' + n, que = n => voy(n) ? 'qu\'' + n : 'que ' + n;
const g2 = (p, m, f) => p.s === 'f' ? f : m, cap = s => s[0].toUpperCase() + s.slice(1);
const sg = n => !n.startsWith('les '), du = n => n.startsWith('le ') ? 'du ' + n.slice(3) : n.startsWith('les ') ? 'des ' + n.slice(4) : 'de ' + n, au = n => n.startsWith('le ') ? 'au ' + n.slice(3) : n.startsWith('les ') ? 'aux ' + n.slice(4) : 'à ' + n;
function lieux(a, m) { a = [...new Set(a)]; const f = m === 1 ? du : m === 2 ? au : x => x, L = a.slice(0, 2).map(f); return a.length > 2 ? L[0] + ', ' + L[1] + ' et plus loin' : L.join(' et '); }
const fils = p => p.s === 'f' ? 'fille' : 'fils', frere = p => p.s === 'f' ? 'sœur' : 'frère', roman = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][n];
/* lien de parenté de a vu par b, pour les textes et l'arbre */
function parente(a, b) {
  if (!a || !b || a === b) return ''; if (b.sp.includes(a.i)) return g2(a, 'mari', 'femme'); if (b.pa === a.i) return 'père'; if (b.ma === a.i) return 'mère';
  if (a.pa === b.i || a.ma === b.i) return fils(a); if (sibs(a).includes(b)) return frere(a); const pp = [P(b.pa), P(b.ma)].filter(Boolean);
  if (pp.some(q => q.pa === a.i || q.ma === a.i)) return g2(a, 'grand-père', 'grand-mère'); if (pp.some(q => sibs(q).includes(a))) return g2(a, 'oncle', 'tante'); if (sibs(b).some(q => a.pa === q.i || a.ma === q.i)) return g2(a, 'neveu', 'nièce'); return 'parent' + e(a);
}
const epoux = p => p.s === 'f' ? 'femme' : 'mari';
