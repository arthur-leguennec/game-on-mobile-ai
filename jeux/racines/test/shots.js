/* Captures : node test/shots.js <dossier> [scene ...]. Chaque scene est jouee par le robot jusqu'a un moment precis. */
const { chromium } = require('playwright'), path = require('path'), D = process.argv[2] + '/', want = process.argv.slice(3), fs = require('fs'), BOT = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8').replace(/if \(typeof module[^\n]*/, '');
const run = (q, sec, o = {}) => ({ q, sec, ...o });
const SC = { carte: { home: 1, k: 0 }, liste: { home: 1, li: 1, q: 3 }, debut: run(0, 1), p1: run(0, 34, { pop: 1 }), p1b: run(0, 100), q2: run(1, 130), canal: run(2, 150), gare: run(3, 170), tours: run(4, 230), usine: run(5, 240), hiver: run(3, 312, { hurt: 1 }), don: run(1, 99, { pick: 1 }), maison: { home: 1 }, maison2: { home: 1, up: 5, qq: 5, end: 1 }, fin: run(1, 999, { over: 1 }), zen: run(5, 900, { zen: 1 }), epi: run(5, 900, { zen: 1, epi: 1 }) };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), L = Object.keys(SC).filter(k => !want.length || want.includes(k));
  const one = async n => {
    const s = SC[n], p = await b.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('ERREUR', n, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && console.log(n, m.text()));
    await p.addInitScript(s => { if (!localStorage.racines1) localStorage.racines1 = JSON.stringify({ runs: 3, q: s.qq || s.q || 0, gr: 140, end: s.end || 0, up: Array(9).fill(s.up || (s.q > 3 ? 3 : 1)), tip: { eau: 1, sol: 1, terre: 1, cut: 1, mach: 1, old: 1, crack: 1, coeur: 1, train: 1, hiver: 1, esp0: 1, esp1: 1, esp2: 1, pave: 1 } }); }, s);
    await p.goto('file://' + path.resolve(__dirname, '../game/index.html')); await p.waitForFunction(() => window.M && M.mode === 'home' && document.body.classList.contains('ready'), null, { timeout: 60000 }); await p.waitForTimeout(500);
    if (!s.home) {
      await p.evaluate(BOT + ';window.Bot=Bot'); await p.evaluate(q => M.start(q, 0, QRT[q].seed), s.q); await p.waitForFunction(() => M.mode === 'play', null, { timeout: 60000 }); await p.waitForTimeout(200);
      const r = await p.evaluate(s => { const S = M.S, bt = Bot.make({ ani: S.nAni }), fx = S.fx; S.fx = () => { }; let k = 0; for (; k < s.sec * 60 && !S.over; k++) { if (S.pick && s.pick) break; if (S.zen && s.zen) break; Bot.tick(bt, S); S.step(false); if (s.hurt) S.mo.hp = S.mo.mhp; if (s.zen) { S.mo.hp = S.mo.mhp; S.sap = Math.max(S.sap, 60); if (S.t > 120) for (const n of S.N) if (n.k === 'coeur' && n.lnk) n.hp -= .1; } } S.fx = fx; M.Draw.snap(); if (S.pick) { fx('offer'); } if (S.zen) { fx('zen', S.zn.x, S.zn.y); if (s.epi) S.zt = 21.8; } if (S.over) fx('over', 0, 0, S.over); return [S.t | 0, S.season, S.sap | 0, (S.green * 100) | 0, S.mob.length]; }, s); console.log(n, r.join(' '));
      if (s.pop) await p.evaluate(() => { const S = M.S, n = S.N.find(n => n.k === 'terre' && n.lnk && n.sp < 0) || S.N.find(n => n.k === 'terre' && n.sp < 0); n.lnk = true; S.sap = 45; M.openPop(n); });
      if (s.t) await p.waitForTimeout(3500); await p.waitForTimeout(s.epi ? 14000 : s.over ? 4500 : 1800);
    }
    if (s.k !== undefined) { await p.evaluate(k => M.card(k), s.k); await p.waitForTimeout(500); } if (s.li) { await p.click('#bQ'); await p.waitForTimeout(500); }
    await p.screenshot({ path: D + n + '.png' }); await p.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { for (let n; (n = L.shift());) await one(n).catch(e => console.log('ECHEC', n, e.message.slice(0, 200))); })); await b.close();
})();
