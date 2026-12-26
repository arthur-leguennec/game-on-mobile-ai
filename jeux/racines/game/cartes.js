'use strict';
/* Racines - images des quartiers. Une seule carte en memoire a la fois : on charge son script, on decode, on envoie a la carte graphique, on oublie. */
const Cartes = (() => {
  let recu = null, nom = '';
  window.CARTE = (n, o) => { recu = o; };
  const script = n => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'maps/' + n + '.js'; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(Error('carte ' + n)); }; document.head.appendChild(s); });
  async function lire(n) { for (let k = 0; ; k++) try { recu = null; await script(n); break; } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 600)); } const o = recu, c = {}; recu = null; await Promise.all(['a', 'b', 'c', 'x'].map(async k => { c[k] = await G.img(o[k]); if (c[k].decode) await c[k].decode().catch(() => { }); })); return c; }
  /* pose la carte n (rien a faire si c'est deja elle) */
  async function poser(n, force) { if (nom === n && !force) return; const c = await lire(n); nom = n; G.poser(c); }
  return { poser, encore: () => nom && poser(nom, true) };
})();
