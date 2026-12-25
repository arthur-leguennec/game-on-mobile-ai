/* Chaque ascension est-elle franchissable avec le grimpeur de depart, sans pouvoir ni grappin ?
   Pour N ascensions par geant, on laisse vivre le geant 24 s et on verifie que chaque prise du chemin mene a une suivante. node test/possible.js [N] */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), N = +process.argv[2] || 12;
  await Promise.all([0, 1, 2, 3, 4].map(async g => {
    const p = await b.newPage({ viewport: { width: 360, height: 800 } }); p.on('pageerror', e => console.log('ERREUR', e.message)); await p.addInitScript(() => { const q = WebGLRenderingContext.prototype; q.drawArrays = q.drawElements = () => { }; });
    await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => document.body.classList.contains('ready'));
    console.log('geant', g, await p.evaluate(async ([g, N]) => {
      M.bot = true; M.save.up.fill(0); let bad = [], tight = 0, tot = 0; const v2 = 14 * 14, gr = GEANTS[g].g;
      for (let k = 0; k < N; k++) {
        await M.giant(g, 0); M.reset(); const m = M.mains, okT = new Float32Array(m.length); let T = 0; M.S.walk = M.S.walkT = 1; M.S.aw = k % 2; 
        for (let t = 0; t < 24; t += 1 / 120) { M.R.t += 1 / 120; M.R.ga += 1.15 / 120; M.S.walkT = 1; M.tickPos(); if (Math.round(t * 120) % 12) continue; T++; for (let i = 0; i < m.length - 1; i++) { let o = false; for (let j = i + 1; j < Math.min(m.length, i + 4) && !o; j++) { if (m[i].t === 13 && m[j].t === 13 && m[i].c === m[j].c) continue; const dx = m[j].x - m[i].x, dy = m[j].y - m[i].y - .4; if (dy + Math.hypot(dx, dy) < v2 / gr * .97) o = true; } if (o || m[i].t === 5 || m[i].t === 9) okT[i]++; } }
        for (let i = 0; i < m.length - 1; i++) { tot++; const r = okT[i] / T; if (r < .5) tight++; if (r < .06) bad.push(`${i}/${m.length} t${m[i].t}>${m[i + 1].t} ${(m[i].b || {}).n}>${m[i + 1].b.n} d=${Math.hypot(m[i + 1].x - m[i].x, m[i + 1].y - m[i].y).toFixed(1)} dy=${(m[i + 1].y - m[i].y).toFixed(1)}`); }
      }
      return `prises=${(tot / N).toFixed(0)} passages lies au bon moment=${(tight / tot * 100).toFixed(1)}% impossibles=${bad.length} ${bad.slice(0, 6).join(' | ')}`;
    }, [g, N])); await p.close();
  })); await b.close();
})();
