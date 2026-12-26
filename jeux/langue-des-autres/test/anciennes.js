/* Langues disparues : contenu coherent, tout se resout, rien ne deborde. node test/anciennes.js [dossier de captures] */
const { ouvre } = require('./page.js'), assert = require('assert'), D = process.argv[2];
(async () => { let ko = 0; await Promise.all([[360, 640], [360, 800], [412, 915]].map(async ([w, h], v) => { const { p, err, fin } = await ouvre({ w, h, dpr: D ? 1.5 : 1 }); try {
  const LL = await p.evaluate(() => Anciennes.LL), A = s => p.evaluate(s => { const b = document.querySelector('#vin ' + s); if (!b || b.disabled) throw Error('bouton absent ' + s); b.click(); }, s), cap = async n => { if (D && v === 1) await p.screenshot({ path: `${D}/${n}.png` }); };
  const large = async q => { const x = await p.evaluate(() => { const v = document.getElementById('vin'); return [...v.querySelectorAll('*')].filter(x => x.getBoundingClientRect().right > innerWidth + 1 || x.getBoundingClientRect().left < -1).map(x => x.className + ':' + x.textContent.slice(0, 20)); }); assert(!x.length, q + ' deborde : ' + x.join(' | ')); };
  await p.click('#bAnc'); await p.waitForTimeout(300); await large('liste'); await cap('0liste');
  for (const l of LL) { await A(`[data-l=${l.id}]`); await large(l.id); await A('[data-a=go]');
    for (let k = 0; k < l.e.length; k++) { const e = l.e[k], q = l.id + (k + 1); await p.waitForTimeout(D ? 120 : 10); await large(q); await cap(q);
      if (k % 3 === 2) await A('[data-a=aide]');
      if (e.t === 'relie') { const vus = new Set(), R = e.s.filter(s => !s[2] && !vus.has(s[0]) && vus.add(s[0])); assert(new Set(R.map(s => s[1])).size === R.length, q + ' reponses ambigues');
        if (R.length > 1) { for (const [i, s] of R.entries()) { await A(`[data-i="${e.s.indexOf(s)}"]`); await A(`[data-r="${R[(i + 1) % R.length][1]}"]`); } await A('[data-a=ok]'); assert(/place/.test(await p.textContent('#dit')), q + ' faux accepte'); }
        for (const s of R) { const i = e.s.indexOf(s); if (await p.evaluate(i => document.querySelector(`[data-i="${i}"] small`).textContent !== '…', i)) await A(`[data-i="${i}"]`); else await A(`[data-i="${i}"]`); await A(`[data-r="${s[1]}"]`); } await A('[data-a=ok]'); }
      else if (e.t === 'choix') { await A(`[data-c="${e.c[1]}"]`); await A(`[data-c="${e.c[0]}"]`); }
      else { const pool = await p.$$eval('[data-p]', b => b.map(x => x.textContent)); for (const r of e.r) { const i = pool.indexOf(r); pool[i] = 0; await A(`[data-p="${i}"]`); } await A('[data-a=ok]'); }
      assert(await p.$('[data-a=suite]'), q + ' non resolue'); await large(q + ' fin'); if (D && v === 1) { await p.evaluate(() => document.querySelector('#act').scrollIntoView({ block: 'end' })); await cap(q + 'z'); } await A('[data-a=suite]'); }
    await large(l.id + ' lexique'); await cap(l.id + '9lex'); assert(await p.evaluate(() => goBack() && !document.querySelector('.lla') === false)); }
  assert.strictEqual((await p.$$eval('.av', a => a.filter(x => x.textContent === 'Déchiffré').length)), 6); await p.reload(); await p.waitForFunction(() => document.getElementById('app').dataset.pret); await p.click('#bAnc'); assert.strictEqual((await p.$$eval('.av', a => a.filter(x => x.textContent === 'Déchiffré').length)), 6);
  await A('[data-l=et]'); await A('[data-a=go]'); await A('[data-a=aide]'); await A('[data-a=aide]'); assert(await p.$('[data-a=suite]')); await p.evaluate(() => { goBack(); goBack(); goBack(); }); assert(await p.evaluate(() => document.getElementById('volet').hidden)); await cap('titre');
  assert(!err.length, err.join()); console.log(`${w}x${h} PASS`); } catch (x) { ko = 1; console.log(`${w}x${h} FAIL`, x.message); if (D) await p.screenshot({ path: `${D}/echec${h}.png` }); } await fin(); })); process.exit(ko); })();
