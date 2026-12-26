/* Coût processeur, CPU bridé x6 (ordre de grandeur d'un téléphone d'entrée de gamme).
   Le processeur graphique n'est PAS mesuré : pas de vrai téléphone ici. node test/perf.js */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../game');
const TY = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp' }, srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url === '/' ? 'index.html' : q.url), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TY[q.url.split('.').pop()] || 'text/html' }); r.end(d); }));
(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch({ args: ['--enable-precise-memory-info', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 360, height: 800 } });
  await p.addInitScript(() => { const g = WebGLRenderingContext.prototype; g.drawArrays = g.drawElements = () => { }; });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById('charge'));
  /* une vieille partie bien remplie : pire cas */
  await p.evaluate(() => { newGame({ seed: 9, fam: 'Essai' }); let n = 0; while (ST.gen < 7 || ST.sea < 2) { if (ST.ph === 'epoque') ST.ph = 'jeu'; if (ST.cand.length) marry(0); while (ST.q.length) choose(ST.q[0], read(ST.q[0]).c.find(c => c.ok).i); if (ST.ph === 'passage') { transmit(heirs()[0].i, [], ST.offre[0], ST.prec[2]); continue; } for (const s of ['pre', 'maison', 'champ']) for (let i = 0; i < NT; i++) if (srcOf(i) === s && ST.arms > 2) { const q = suites([i]); if (q.length) trace([i, q[0]]); } while (ST.lan.length && ST.ec > 0) choose(ST.lan[0], read(ST.lan[0]).c.find(c => c.ok).i); pass(); } if (ST.ph === 'epoque') ST.ph = 'jeu'; ST.cand = []; ST.q = []; MEM.tuto = 9; entrer(); });
  await p.waitForTimeout(1500); const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.waitForTimeout(800);
  const boucle = (ms, avant) => p.evaluate(async ({ ms, avant }) => {
    const st = Vue.step, dr = G.draw; let n = 0, s = 0, w = 0; const d = []; if (avant) eval(avant); let l = 0, gc = 0, pm = performance.memory.usedJSHeapSize; const t0 = performance.now(); let un = 0;
    while (performance.now() - t0 < ms) { await new Promise(requestAnimationFrame); const a = performance.now(); st.call(Vue, 1 / 60); dr(); const e = performance.now() - a; n++; s += e; w = Math.max(w, e); d.push(e); const m = performance.memory.usedJSHeapSize; if (m < pm) gc++; pm = m; }
    d.sort((x, y) => x - y); return { images: n, moyen_ms: +(s / n).toFixed(2), p99_ms: +d[d.length * .99 | 0].toFixed(1), pire_ms: +w.toFixed(1), ramasse_miettes: gc, pieces: G.STAT.n, mobiles: G.DYN.n };
  }, { ms, avant });
  console.log('au calme      ', await boucle(6000)); console.log('saison qui passe', await boucle(1700, 'Vue.season((ST.sea+1)%4)')); 
  const un = async (n, f) => console.log(n.padEnd(16), (await p.evaluate(f => { const t = performance.now(); eval(f); document.body.offsetHeight; return performance.now() - t; }, f)).toFixed(0), 'ms');
  await un('sauvegarde', 'ecrire()'); await un('taille (Ko)', '0'); console.log(await p.evaluate(() => (texte().length / 1024 | 0) + ' Ko, ' + ST.facts.length + ' faits')); await un('sept ans', 'pass()'); await un('chronique', 'chronique()'); await un('chronique, tout', 'chronique(0,true)'); await un('famille', 'arbre()'); await un('un portrait neuf', 'Tete.vide();Tete.de(chef())'); await un('carte', 'clore();voix()'); await un('tracé', 'trace((()=>{for(let i=0;i<NT;i++){if(srcOf(i)){const s=suites([i]);if(s.length)return[i,s[0]]}}})())');
  await b.close(); srv.close();
})().catch(e => { console.log(e.message); process.exit(1); });
