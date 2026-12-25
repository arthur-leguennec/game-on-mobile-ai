/* coherence des donnees : chaque voyageur a sa poupee, chaque duo existe */
const fs = require('fs'), g = f => fs.readFileSync(__dirname + '/../game/' + f, 'utf8');
const [A, P, X, D] = new Function(g('atlas.js') + ';' + g('data.js') + ';return [ATLAS,PAX,PX,DUOS]')();
const bad = [...P.filter(p => !A[p.id]).map(p => 'poupee ' + p.id), ...D.filter(d => !X[d[0]] || !X[d[1]]).map(d => 'duo ' + d)];
console.log(bad.length ? bad : `ok : ${P.length} voyageurs, ${D.length} duos`); process.exit(bad.length ? 1 : 0);
