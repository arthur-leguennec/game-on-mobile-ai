/* Fait jouer le pilote automatique N fois par mer, sans dessiner, et affiche l'equilibrage. node test/balance.js [reaction en s] [niveau 0-5 des ameliorations] */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), url = 'file://' + path.resolve(__dirname, '../game/index.html');
  await Promise.all([0, 1, 2, 3, 4, 5, 'large'].map(async s => {
    const p = await b.newPage({ viewport: { width: 360, height: 800 } });
    p.on('pageerror', e => console.log('ERREUR', s, e.message));
    await p.goto(url); await p.waitForFunction(() => document.body.classList.contains('ready'));
    const r = await p.evaluate(([s, slow, up]) => {
      M.save.tut = 1; M.save.up.fill(up); M.bot = true; M.slow = slow; const o = [];
      for (let k = 0; k < 14; k++) {
        M.start(s === 'large' ? 0 : s, s === 'large'); const s0 = M.R.sea; let t = 0, got = 0, ymax = 0, bad = 0;
        while (t < 400 && !M.R.over && !(got && s !== 'large')) { M.step(); t += 1 / 120; if (M.R.sea !== s0 || M.R.end) got = 1; ymax = Math.max(ymax, M.B.y); if (!isFinite(M.B.y + M.B.vx)) bad = 1; }
        o.push({ d: M.R.dist, t, got: s === 'large' ? 0 : got, h: M.R.hits, st: M.R.stars, sc: M.R.score, ymax, j: M.st.jump, f: M.st.full, pf: M.st.perfect, bad });
      }
      const a = k => (o.reduce((x, q) => x + q[k], 0) / o.length).toFixed(1); return ['d', 't', 'got', 'h', 'st', 'sc', 'ymax', 'j', 'pf', 'f', 'bad'].map(k => k + '=' + a(k)).join(' ');
    }, [s, +process.argv[2] || 0, +process.argv[3] || 0]); console.log('mer', s, r); await p.close();
  })); await b.close();
})();
