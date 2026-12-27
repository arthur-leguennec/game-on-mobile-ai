/* Vérifie chaque énigme par énumération complète, pour tous les états possibles du joueur.
   1. au moins une solution ; 2. chaque indice sert (sinon il est signalé comme redondant) ;
   3. résoluble par déduction pas à pas (éliminations, puis « supposons que »), sans parier ;
   4. l'histoire entière se parcourt, 64 combinaisons de choix x 2 hypothèses x 4 gestes ;
   5. les textes des fins ne se contredisent pas.   node test/solveur.js */
const L = require('../game/logic.js'), D = require('../game/story.js');
let bad = 0; const err = (...m) => { bad++; console.log('ERREUR', ...m); };
const K = Object.keys(D.MENSONGES);
const S0 = (m = 0, h = 'S') => { const S = { l: {}, d: {}, h }; K.forEach((k, i) => S.l[k] = m >> i & 1 ? 'r' : 't'); return S; };
const cl = (st, S) => (typeof st.clues === 'function' ? st.clues(S) : st.clues || []);
/* déduction : à partir des solutions exactes on mesure combien de pas d'élimination il faut */
function deduce(st, S) {
  const V = L.vars(st); if (!V) return '-'; if (st.type === 'grenier') return 'un indice par objet';
  const all = L.solve({ ...st, clues: [] }, S).out, C = cl(st, S).filter(c => c.test);
  let left = C.slice(), world = all, order = [];
  while (left.length) { // à chaque pas, l'indice qui élimine le plus de mondes
    let b = left.map(c => [world.filter(a => c.test(a, S)).length, c]).sort((x, y) => x[0] - y[0])[0];
    order.push(b[1].id + ':' + b[0]); world = world.filter(a => b[1].test(a, S)); left = left.filter(c => c !== b[1]);
  }
  return all.length + ' > ' + order.join(' > ');
}
for (const R of D.ROOMS) R.steps.forEach((st, i) => {
  const tag = R.id + '#' + i + ' ' + st.type;
  if (st.type === 'choix' || st.type === 'geste') return;
  if (st.type === 'paire') { st.bon.forEach(p => p.forEach(x => st.cartes.some(c => c.id === x) || err(tag, 'carte', x))); console.log(tag, ': paires acceptées', st.bon.length, 'sur', st.cartes.length * (st.cartes.length - 1) / 2); return; }
  if (st.type === 'garde') {
    let mn = 1e9, mx = 0;
    for (let m = 0; m < 64; m++) { const n = L.solve(st, S0(m), m % 9 ? 200 : 1e9).out.length; mn = Math.min(mn, n); mx = Math.max(mx, n); if (!n) err(tag, 'sans solution pour', m); }
    console.log(tag, ': solutions acceptées selon tes choix, de', mn, 'à', mx); return;
  }
  const S = S0(), sol = L.solve(st, S), C = cl(st, S);
  if (!sol.out.length) err(tag, 'aucune solution');
  const inutiles = C.filter(c => c.test && L.solve({ ...st, clues: C.filter(x => x !== c) }, S).out.length === sol.out.length).map(c => c.id);
  C.forEach(c => { if (!c.why) err(tag, c.id, 'sans aide'); });
  if (st.init && st.type !== 'echelle') { const I = typeof st.init === 'function' ? st.init(S) : st.init; if (L.complete(st, I) && !L.failing(st, I, S).length) err(tag, 'déjà résolu au départ'); }
  if (sol.out.length > 1 && !st.hyp) err(tag, 'ambigu :', sol.out.length, 'solutions');
  console.log(tag, ': solutions', sol.out.length, inutiles.length ? '| indices redondants : ' + inutiles : '', '\n     ', st.type === 'chemin' ? sol.out.map(p => p.join('>')).join('\n      ') : deduce(st, S));
  if (sol.out.length < 3 && st.type !== 'chemin') console.log('     ', JSON.stringify(sol.out));
});
/* récit : chaque souvenir dit son but, ce qu'on y apprend, et chaque choix montre la blessure et ses effets */
D.ROOMS.forEach(R => { if (!R.but || R.but.length !== 4 || R.but.some(x => !x)) err(R.id, 'sans but'); if (R.id !== 'reste' && !R.steps.slice().reverse().find(s => s.ok).appris) err(R.id, "n'apprend rien");
  R.steps.filter(s => s.type === 'choix').forEach(s => { const m = D.MENSONGES[s.lie]; if (!s.avant || !s.avant.some(x => x[2] === 't')) err(R.id, 'blessure invisible'); ['faux', 'vrai', 'mal', 'r', 't', 'rE', 'tE'].forEach(k => m[k] || err(s.lie, 'sans', k)); }); });
/* chaque indice dit d'où il vient */
D.ROOMS.forEach(R => R.steps.forEach((s, i) => { const S = S0(0, 'S'); (typeof s.clues === 'function' ? s.clues(S) : s.clues || []).forEach(c => { if (c.tour === undefined && !c.d) err(R.id, i, c.id, 'indice sans source'); }); }));
/* chaque doute a une seule bonne réponse, et chaque étape vive répond */
D.ROOMS.forEach(R => { (Array.isArray(R.intro) ? R.intro : []).filter(l => l[0] === '?').forEach(l => { if (l[2].length !== 3 || l[2].filter(o => o[1] === 1).length !== 1) err(R.id, 'doute mal posé'); }); R.steps.filter(s => s.vif).forEach(s => s.clues.forEach(c => c.rep || err(R.id, c.id, 'sans réponse'))); });
/* grilles : le message lu à travers les trous est bien le message annoncé, et lui seul se lit */
D.ROOM.lettres.steps.forEach(st => {
  const W = st.texte.map(l => l.split(' ')); W.forEach((w, i) => w.length === 5 || err('lettre', st.an, 'ligne', i, w.length, 'mots'));
  const f = o => st.trous.map(([a, b]) => [o & 2 ? 6 - a : a, o & 1 ? 4 - b : b]).sort((x, y) => x[0] - y[0]).map(([a, b]) => W[a][b]).join(' ');
  const N = s => s.toLowerCase().replace(/[.,;:!?]/g, '').trim();
  for (let o = 0; o < 4; o++) { const ok = N(f(o)) === N(st.message); console.log('  lettre', st.an, o, ok ? 'BON ' : '    ', f(o)); if (ok !== (o === st.bon)) err('grille', st.an, o); }
});
/* parcours : toutes les pièces s'ouvrent, quel que soit l'ordre */
let ordres = 0;
(function go(d) { const o = D.ROOMS.filter(x => !d[x.id] && x.need.every(n => d[n])); if (!o.length) { ordres++; if (Object.keys(d).length !== D.ROOMS.length) err('impasse', d); return; } o.forEach(x => go({ ...d, [x.id]: 1 })); })({});
console.log('ordres de parcours possibles', ordres, ', tous complets');
/* fins et textes */
const vus = {}; let txt = 0;
const INTERDIT = [ // [état, motif] : phrase impossible dans cet état
  [S => S.l.quai === 't', /J'ai dit une bêtise, sur le quai/], [S => S.l.quai === 'r', /partie sans se retourner/], [S => S.l.ecluse === 'r', /Elle se noyait\. J'ai|à m'en arracher les bras/], [S => S.l.ecluse === 't', /sonnait les cloches/],
  [S => S.l.octobre === 'r', /dahlias|au marché/], [S => S.l.octobre === 't', /Il rentre le 19\./], [S => S.l.atelier === 'r', /accouchement facile/i], [S => S.l.atelier === 't', /de la part de ta mère/], [S => S.l.factures === 't', /C'étaient des factures/], [S => S.l.tarte === 't', /mon meilleur fournisseur/], [S => S.l.tarte === 'r', /cannelle/]];
for (let m = 0; m < 64; m++) for (const h of ['S', 'L']) {
  const S = S0(m, h);
  const T = []; D.ROOMS.forEach(R => { for (const f of ['intro', 'apres']) if (R[f]) T.push([R.id + '.' + f, typeof R[f] === 'function' ? R[f](S) : R[f], R]); });
  for (const [n, l, R] of T) { txt += l.length; if (n.endsWith('apres')) INTERDIT.forEach(([c, re]) => { const lie = R.steps.find(s => s.type === 'choix'); if (lie && c(S) && l.some(x => re.test(x[1]))) err(n, m, re); }); }
  const T2 = D.ROOM.reste.steps[0].objets(S), sol = L.solve(D.ROOM.reste.steps[0], S, 1).out[0]; S.garde = Object.values(sol).map(i => T2.find(x => x.id === i).n);
  T2.forEach(o => INTERDIT.forEach(([c, re]) => { if (c(S) && re.test(o.d)) err('objet', o.id, m); }));
  for (const g of ['lucie', 'claire', 'suzanne', 'personne']) { const f = D.fin(S, g); vus[f.id] = (vus[f.id] || 0) + 1; if (!D.FINS[f.id]) err('fin inconnue', f.id); f.L.forEach(x => { if (!x[1] || /undefined|null/.test(x[1])) err('texte vide', g, m); INTERDIT.forEach(([c, re]) => { if (c(S) && re.test(x[1])) err('contradiction', g, m, x[1]); }); }); }
}
console.log('fins atteintes', vus);
const long = []; JSON.stringify(D.ROOMS, (k, v) => { if (typeof v === 'string' && v.length > 170) long.push(v); return v; }); if (long.length) console.log('textes longs', long);
{ // carte de la tournée : aucune rue n'en croise ni n'en frôle une autre, vue à l'écran
  const st = D.ROOM.tournee.steps[0], N = {}; for (const k in st.noeuds) { const p = st.noeuds[k].p; N[k] = [p[0], p[1] * Math.sin(50 * Math.PI / 180)]; }
  const cote = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), dist = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y); };
  let ang = 180; st.rues.forEach((r, i) => { for (const n in N) if (!r.includes(n) && dist(N[n], N[r[0]], N[r[1]]) < .6) err('rue', r, 'trop près de', n);
    st.rues.slice(i + 1).forEach(q => { const c = r.find(x => q.includes(x)); if (c) { const v = [r, q].map(e => { const o = N[e.find(x => x !== c)]; return Math.atan2(o[1] - N[c][1], o[0] - N[c][0]) * 180 / Math.PI; }); let g = Math.abs(v[0] - v[1]); if (g > 180) g = 360 - g; ang = Math.min(ang, g); if (g < 20) err('rues superposées', r, q, g); } else { const [A, B] = r.map(x => N[x]), [E, F] = q.map(x => N[x]); if (cote(A, B, E) !== cote(A, B, F) && cote(E, F, A) !== cote(E, F, B)) err('rues croisées', r, q); } }); });
  console.log('carte : plus petit angle entre deux rues', Math.round(ang), 'degrés');
}
console.log(bad ? bad + ' ERREURS' : 'TOUT EST BON'); process.exit(bad ? 1 : 0);
