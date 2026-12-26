/* Deduction honnete : un joueur parfait, qui ne croit que ce qu'il voit, peut-il isoler le sens de chaque signe avant d'en avoir besoin ?
   Pour chaque phrase montree, un mot ne peut vouloir dire que ce qui est visible (gestes, objets, gens, emotions). On croise les situations.
   On rejoue le chemin le plus PAUVRE en indices (joueur muet) et le chemin normal. node test/solveur.js [-v] */
const { joue, L, M } = require('./joueur.js'), assert = require('assert'), V = process.argv.includes('-v');
const OBJ = { bol: 'eau', lanterne: 'braise', torche: 'braise', corde: null, rame: null, lampe: null }, POSE = { moi: ['moi'], toi: ['toi'], offre: ['donner', 'vouloir'], refus: ['non'], colere: ['colere'], peine: ['peine'], joie: ['espoir'] };
const tous = Object.keys(L.SENS), cat = s => L.SENS[s].cat, MK = { non: '!', hier: '-', demain: '+', question: '?', doux: '~', vers: '>', deux: '2', trois: '3', echange: '=' };
function analyse(nom, temp) {
  const C = {}, nb = {}, faux = [], manque = [], cle = (g, l) => (l === 'C' ? 'C' : l) + g, scn = {};
  const resout = () => { for (let ch = 1; ch;) { ch = 0;
    for (const k in C) { const l = k[0], g = k.slice(1);
      if (g.length > 1 && L.reel) { } else if (g.length > 1) { const h = g[0], cs = new Set(); for (const q in C) if (q.length > 2 && q[1] === h && C[q].size === 1) cs.add(cat([...C[q]][0])); if (cs.size === 1) for (const s of C[k]) if (!cs.has(cat(s)) && C[k].size > 1) { C[k].delete(s); ch = 1; } }
      else for (const s of C[k]) if (cat(s) !== 'M' && C[k].size > 1) { C[k].delete(s); ch = 1; }
      if (C[k].size === 1) { const s = [...C[k]][0]; for (const q in C) if (q !== k && q[0] === l && C[q].size > 1 && C[q].has(s)) { C[q].delete(s); ch = 1; } } } } };
  /* d'une rive a l'autre, le dessin change du tout au tout : seuls passent les marques, les emprunts, et le gue qui melange les deux */
  const passe = L.passe;
  const sait = (g, l) => { const k = cle(g, l); if (C[k] && C[k].size === 1) return [...C[k]][0]; for (const m of ['A', 'B', 'C']) { const q = C[m + g]; if (m !== l && passe(g, l, m) && q && q.size === 1) { const s = [...q][0]; if (!C[k] || C[k].has(s)) return s; } } return null; };
  joue(temp, { sur(o, sc, E, id) {
    if (o.k === 'dit' && !o.flou) {
      const vis = new Set([...o.montre, ...(POSE[o.pose] || []), ...(o.pose === 'moi' ? ['moi'] : o.pose === 'toi' ? ['toi'] : ['moi', 'toi'])]); for (const i in sc.obj) { const s = OBJ[sc.obj[i]] === undefined ? sc.obj[i] : OBJ[sc.obj[i]]; if (L.SENS[s]) vis.add(s); }
      for (const p in sc.pers) { if (['tam', 'lio'].includes(p) && p !== o.qui) vis.add('enfant'); }
      const gs = new Set(); for (const t of o.toks) { gs.add(t.g); t.m.forEach(m => gs.add(m)); }
      for (const g of gs) { const v = L.LEX[o.l][g]; if (!vis.has(v)) faux.push(`${id} : « ${v} » n'est pas visible pendant « ${o.fr} »`); const k = cle(g, o.l); nb[k] = (nb[k] || 0) + 1; scn[k] = scn[k] || id; C[k] = C[k] ? new Set([...C[k]].filter(s => vis.has(s))) : new Set([...vis].filter(s => (g.length === 1) === (cat(s) === 'M'))); if (!C[k].size) faux.push(`${id} : contradiction sur ${v}`); }
      resout();
    }
    if (o.k === 'compose' && !o.libre && o.ex) for (const t of L.gen(o.ex, o.l)) for (const g of [t.g, ...t.m]) { const v = L.LEX[o.l][g]; if (sait(g, o.l) !== v) manque.push(`${id} : « ${v} » (${o.l}) demandé avant d'être sûr — reste ${[...(C[cle(g, o.l)] || ['jamais vu'])].join(', ')}`); }
    if (o.k === 'jeu') for (const t of [...(o.tours || []), ...(o.dits || [])]) for (const f of [].concat(t.f || [], t.a || [])) for (const x of L.gen(f, t.l || o.l)) { const v = L.LEX[t.l || o.l][x.g]; if (sait(x.g, t.l || o.l) !== v) manque.push(`${id} (jeu) : « ${v} » pas sûr`); }
  } });
  const flous = Object.keys(C).filter(k => sait(k.slice(1), k[0]) !== L.LEX[k[0]][k.slice(1)]);
  console.log(`\n== ${nom} : ${Object.keys(C).length} signes vus, ${Object.keys(C).length - flous.length} deduits sans hasard`);
  if (faux.length) console.log('INVISIBLES', [...new Set(faux)].join('\n  ')); if (manque.length) console.log('TROP TOT', [...new Set(manque)].join('\n  '));
  if (flous.length) console.log('AMBIGUS', flous.map(k => `${k[0]}:${L.LEX[k[0]][k.slice(1)]} (${nb[k]}x, ${scn[k]}) -> ${[...C[k]].join('/')}`).join('\n  '));
  const rares = Object.keys(nb).filter(k => (nb[k] + ['A', 'B', 'C'].reduce((s, l) => s + (l !== k[0] && passe(k.slice(1), k[0], l) && nb[l + k.slice(1)] && L.LEX[l][k.slice(1)] === L.LEX[k[0]][k.slice(1)] ? nb[l + k.slice(1)] : 0), 0)) < 2).map(k => k[0] + ':' + L.LEX[k[0]][k.slice(1)]); if (rares.length) console.log('vus une seule fois :', rares.join(', '));
  if (V) for (const k in C) console.log(k, L.LEX[k[0]][k.slice(1)], nb[k], [...C[k]].join('/'));
  return faux.length + manque.length + flous.length;
}
const n = analyse('chemin pauvre (muet)', { compose: () => null, jeu: () => ({ fautes: 4, ok: 0 }), choix: o => o.o[1][0] }) + analyse('chemin normal', { compose: o => o.ex, choix: o => o.o[0][0] });
if (n) { console.log('\n' + n + ' problemes'); process.exit(1); } console.log('\nTout est deductible.');
