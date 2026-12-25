/* Charge la simulation sans affichage : S = require('./noyau')() ; S.newGame(), S.ST, ... */
const fs = require('fs'), path = require('path'), G = path.join(__dirname, '../game/');
const src = ['sim.js', 'data.js', 'sit1.js', 'sit2.js', 'sit3.js', 'sit4.js'].map(f => fs.readFileSync(G + f, 'utf8').replace("'use strict';", '')).join('\n');
module.exports = () => { const ev = new Function(src + '\nreturn s => eval(s)')(), c = {}; return new Proxy({}, { get: (t, k) => k === 'ST' ? ev('ST') : c[k] || (c[k] = ev(k)), set: (t, k, v) => { t.v = v; ev('(v => { ST = v })')(v); return true; } }); };
