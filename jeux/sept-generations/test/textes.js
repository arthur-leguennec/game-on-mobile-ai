/* Relecture automatique : rassemble tous les textes produits par les robots et cherche les fautes mécaniques et les contradictions. */
const { play, STR, S } = require('./robots'), bad = {}, vus = {}; let n = 0;
const V = 'aeiouyhâàéèêëîïôûüAEIOUÉÈÊH';
const R = [[/undefined|\bnull\b|NaN|\[object/, 'valeur vide'], [new RegExp(`(?<![\\wà-ÿ’])(de|que|le|la|ne|se|je) [${V}](?!uit|onze|n\\b)`), 'élision'], [/(?<![\wà-ÿ])(de le|de les|à le|à les) (?=[A-Z])/, 'contraction'], [/ {2}|\s\.|\.\.|,,| ,/, 'espace'], [/^[a-zà]/, 'minuscule'], [/[^.!?»…:)]$/, 'fin de phrase'], [/d’[^aeiouyhœâàéèêëîïôûüAEIOUÉÈÊHYÎÂ]/, 'd’ devant consonne'], [/\b(\w{3,}) \1\b/, 'mot doublé']];
const ok = /onz|onte|ouate|yaourt|le un|hache|haut|hors|huit|haie|hotte|haïr|honte|hameau|hangar|Hugues|Honoré|Hortense|a haï|Haut|le un/;
const chk = (x, id) => { n++; vus[id] = (vus[id] || new Set()).add(x); for (const [r, m] of R) { const z = x.match(r); if (z && !ok.test(x.slice(z.index, z.index + 14))) (bad[m + ' | ' + id] = bad[m + ' | ' + id] || x.slice(Math.max(0, z.index - 40), z.index + 50)); } };
for (const k in STR) for (let i = 0; i < 25; i++) {
  const s = play(k, i + 900, { known: Object.keys(S.LEGENDES), txt: (r, l) => {
    chk(r.x, l.id); if (r.t) { for (const c of r.c) if (/undefined|NaN/.test(c.l)) bad['choix | ' + l.id] = c.l;
      const st = S.ST, s = S.SIT[l.id]; if (!s.echo) for (const q of ['a', 'b']) if (l.b[q] !== undefined && (st.ppl[l.b[q]].d || st.ppl[l.b[q]].st !== 'ici')) bad['mort ou absent mis en scène | ' + l.id] = st.ppl[l.b[q]].n;
      if (l.b.t !== undefined && l.k0 !== undefined && l.k0 !== st.til[l.b.t].k) bad['parcelle changée | ' + l.id] = 1; } if (!r.t && 0) 0; } });
  for (const f of s.facts) chk(f.x, 'fait:' + f.k); chk(s.end.x.replace('\n', ' '), 'fin:' + s.end.k); chk(s.end.leg.x, 'leg:' + s.end.leg.k); for (const x of s.sec) chk(x.x, 'secret:' + x.id);
}
console.log(n, 'textes,', Object.keys(bad).length, 'alertes'); for (const k in bad) console.log(' -', k, '=>', bad[k]);
