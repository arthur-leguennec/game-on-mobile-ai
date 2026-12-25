/* Une partie entière, lisible. node test/chronique.js <stratégie> <graine> [1 = tout le détail] */
const { play, S } = require('./robots'), [, , k = 'prudent', g = '1', full] = process.argv;
if (full) play(k, +g, { log: console.log, known: Object.keys(S.LEGENDES) }); const s = full ? S.ST : play(k, +g, {});
console.log('\n--- chronique'); let y = -1; for (const f of s.facts) if (f.m > 1 || full) { console.log(f.y === y ? '      ' : ('an ' + f.y).padEnd(6), (f.n ? '[' + f.n + '] ' : '') + f.x, f.c.length ? '  <- ' + f.c.map(c => 'an ' + s.facts[c].y).join(', ') : ''); y = f.y; }
console.log('\n### ' + s.end.n + '\n' + s.end.x + '\n### ' + s.end.leg.n + ' : ' + s.end.leg.x);
