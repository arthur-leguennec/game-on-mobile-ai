/* Audace x niveau : l'éclat gagné par nuit doit monter avec les améliorations, et l'audace optimale aussi. node test/matrice.js [nuit] */
const { execFile } = require('child_process'), N = process.argv[2] || '6';
const jobs = []; for (const u of [0, 1, 2, 3, 4]) for (const g of [1, 2, 3, 4]) jobs.push([u, g]); const out = {};
const one = async () => { for (let j; j = jobs.shift();) await new Promise(ok => execFile('node', [__dirname + '/balance.js', N, j[0], j[1], '30'], (e, o) => { const f = k => (o.match(new RegExp(k + ' ([\\d.]+)')) || [])[1]; out[j] = `${Math.round(f('éclats'))} (${(+f('nées')).toFixed(1)} nées, ${((o.match(/"casse":"([\d.]+)/) || [])[1] || 0)}/${((o.match(/"coule":"([\d.]+)/) || [])[1] || 0)})`; ok(); })); };
Promise.all([one(), one(), one(), one()]).then(() => { for (const u of [0, 1, 2, 3, 4]) console.log('niveau', u, [1, 2, 3, 4].map(g => out[[u, g]].padEnd(32)).join(' ')); });
