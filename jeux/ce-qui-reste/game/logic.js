'use strict';
/* Ce qui reste - logique pure des énigmes. Partagée par le jeu et par le solveur (test/solveur.js).
   Règle d'or : une scène est acceptée si et seulement si tous les indices montrés au joueur sont vrais. */
const Logic = (() => {
  /* variables et domaines d'une étape */
  function vars(st) {
    switch (st.type) {
      case 'place': return st.pieces.map(p => [p, st.slotsOf ? st.slotsOf(p) : Object.keys(st.slots)]);
      case 'echelle': return st.pieces.map(p => [p, [1, 2, 3, 4, 5, 6]]);
      case 'scinde': return st.pieces.map(p => [p, ['A', 'B']]);
      case 'boucle': return st.traits.map(t => [t.id, t.opts.map((_, i) => i)]);
      case 'ordre': return st.moments.map(m => [m.id, st.moments.map((_, i) => i)]);
      case 'grenier': return st.pieces.map(p => [p, [...st.dest, 'grenier']]);
      case 'grille': return [['o', [0, 1, 2, 3]]];
      case 'temoin': return [['temoin', Object.keys(st.postes)], ...st.pieces.map(p => [p, Object.keys(st.slots)])];
    }
    return null;
  }
  const cap = (st, s) => st.type === 'grenier' ? (s === 'grenier' ? 9 : 1) : st.type === 'place' || st.type === 'temoin' ? (st.slots[s] && st.slots[s].cap) || 1 : 1;
  const uniq = st => st.type === 'place' || st.type === 'temoin' || st.type === 'ordre' || st.type === 'grenier';
  /* un choix est complet quand chaque variable a une valeur */
  function complete(st, a) {
    if (st.type === 'chemin') return a.path && a.path.length === st.noeudsN;
    if (st.type === 'garde') return st.places.every(p => a[p]);
    return vars(st).every(([v]) => a[v] !== undefined && a[v] !== null);
  }
  const failing = (st, a, S) => (typeof st.clues === 'function' ? st.clues(S) : st.clues).filter(c => c.test && !c.test(a, S));
  /* énumère toutes les solutions (arrêt à max) */
  function solve(st, S, max = 1e9) {
    const out = []; let seen = 0;
    const cl = (typeof st.clues === 'function' ? st.clues(S) : st.clues).filter(c => c.test);
    const ok = a => { seen++; return cl.every(c => c.test(a, S)); };
    if (st.type === 'chemin') {
      const adj = (a, b) => st.rues.some(r => (r[0] === a && r[1] === b) || (r[1] === a && r[0] === b));
      const N = Object.keys(st.noeuds);
      (function go(p) {
        if (p.length === N.length) { if (ok({ path: p })) out.push(p.slice()); return; }
        for (const n of N) if (!p.includes(n) && (!p.length || adj(p[p.length - 1], n))) { p.push(n); go(p); p.pop(); }
      })([]);
      return { out, seen };
    }
    if (st.type === 'garde') {
      const T = st.objets(S), a = {}, used = {}, Q = {}; T.forEach(t => Q[t.id] = t.qui);
      (function go(i) {
        if (out.length >= max) return;
        if (i === st.places.length) { if (ok(a)) out.push({ ...a }); return; }
        for (const t of T) if (!used[t.id]) {
          if (i && !t.qui.some(q => Q[a[st.places[i - 1]]].includes(q))) continue;
          used[t.id] = 1; a[st.places[i]] = t.id; go(i + 1); used[t.id] = 0; delete a[st.places[i]];
        }
      })(0);
      return { out, seen };
    }
    const V = vars(st), a = {}, use = {}, u = uniq(st);
    (function go(i) {
      if (out.length >= max) return;
      if (i === V.length) { if (ok(a)) out.push({ ...a }); return; }
      for (const x of V[i][1]) {
        if (u && (use[x] || 0) >= cap(st, x)) continue;
        use[x] = (use[x] || 0) + 1; a[V[i][0]] = x; go(i + 1); use[x]--; delete a[V[i][0]];
      }
    })(0);
    return { out, seen };
  }
  return { vars, complete, failing, solve, cap, uniq };
})();
if (typeof module !== 'undefined') module.exports = Logic;
