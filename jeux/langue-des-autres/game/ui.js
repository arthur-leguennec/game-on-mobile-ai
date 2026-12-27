'use strict';
/* Conducteur : affiche les demandes des scenes, tient le carnet, sauvegarde. */
const Jeu = (() => {
  const L = Langue, M = Monde, S = Scenes, $ = i => document.getElementById(i), app = $('app'), bas = $('bas'), bulle = $('bulle'), CLE = 'langue-autres-1', F = M.F;
  let E = null, OPT = { son: 1, mus: 1, chrono: 1 }, FINS = [], tour = 0, rapide = false, der = null, attente = null, occupe = 0;
  const lire = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const sauve = () => { if (E) ecrire(CLE, E); };
  const esc = s => String(s).replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const vibre = n => { if (OPT.son && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { } };

  /* ------------------------------------------------------------------ hypotheses du joueur */
  const ORD = { A: ['A', 'B', 'C'], B: ['B', 'A', 'C'], C: ['C', 'B', 'A'] };
  const hyp = l => g => { for (const m of ORD[l]) { const h = L.passe(g, l, m) && E.hyp[m][g]; if (h) return h; } return null; };
  /* les morceaux du four et ceux du marais s'apprennent a part ; le gue prend l'accent du four et le trait du marais */
  const cP = (k, l) => (k < 'a' ? l === 'B' ? 'B' : 'A' : l === 'A' ? 'A' : 'B') + k;
  function devine(g, l) { if (L.reel) return ''; if (l === 'A' && L.EMPRUNT[g]) return ''; const f = E.part[cP(g[0], l)], r = [...g.slice(1)].map(x => E.part[cP(x, l)]); if (g.length < 2 || !f && !r.some(Boolean)) return ''; return (f ? L.FORMES[f] : '…') + ' · ' + r.map(x => x ? L.RACINES[x] : '…').join('+'); }
  const vuL = (g, l) => E.vus.some(v => v.l === l && v.t.some(t => t.g === g || t.m.includes(g)));
  const encre = (g, l) => !!E.encre[l][g];
  /* signes rencontres, ranges par forme */
  function connus() { const s = new Set(); for (const v of E.vus) for (const t of v.t) { s.add(t.g); t.m.forEach(m => s.add(m)); } return [...s]; }
  const RG = 'PCAKL', RR = 'boefmgpcn', cleT = g => g.length < 2 ? 99 : RG.indexOf(g[0]) * 12 + RR.indexOf(g[1]) + g.length * .1;

  /* ------------------------------------------------------------------ dessin des signes */
  const dess = (g, l, m = [], c = '') => `<svg class="${c}" viewBox="-16 -28 132 150"><path d="${L.chemin(g, l)}${m.map(x => L.marque(x, l)).join('')}"/></svg>`;
  const part = (g, l, p) => `<svg viewBox="-16 -28 132 150"><path d="${L.chemin(g, l, p)}"/></svg>`;
  const VB = { '!': '-14 86 128 34', '-': '-26 34 34 34', '+': '92 34 34 34', '?': '24 -30 52 40', '~': '12 -28 76 36', '>': '28 94 44 32', 2: '26 -30 46 40', 3: '18 -30 62 40', '=': '0 4 100 92' }, icoM = (m, l) => `<svg viewBox="${L.reel ? L.cadre(m) : VB[m]}"><path d="${L.chemin(m, l)}"/></svg>`;
  const serre = s => { const n = Math.max(...s.split(/[ -]/).map(x => x.length)); return n > 8 ? `<span style="font-size:${n > 13 ? .5 : n > 10 ? .66 : .8}em">${esc(s)}</span>` : esc(s); };   // un long mot retrecit au lieu de se couper
  function etiq(t, l) {
    const h = hyp(l)(t.g), mm = t.m.map(m => { const s = hyp(l)(m); return s ? L.SENS[s].fr : '?'; }), d = !h && devine(t.g, l);
    return `<small class="${h ? '' : d ? 'dev' : 'inc'}">${h ? serre(L.SENS[h].fr) : esc(d || '?')}${mm.length ? '<br>' + esc(mm.join(', ')) : ''}</small>`;
  }
  const mot = (t, l, i = 0, x = '') => `<button class="g ${encre(t.g, l) ? 'enc' : ''} ${x}" data-g="${t.g}" data-l="${l}" data-i="${i}" style="animation-delay:${i * 70}ms">${dess(t.g, l, t.m)}${etiq(t, l)}</button>`;
  const enFr = (toks, l) => { const s = L.francais(toks, l, hyp(l)); return /[a-zà-ÿ]/i.test(s) ? esc(s).replace(/▢/g, '<u>…</u>') : '<u>…</u>'; };

  /* ------------------------------------------------------------------ mise en scene : le drap, la lampe, les marionnettes */
  const Sc = { dec: 'titre', amb: null, A: [], t: 0, L: 0, secoue: 0, cible: 1, vi: 0, feu: 0 }, AMB = { jour: [1, 1, 1], soir: [1, .80, .62], nuit: [.40, .47, .72], cendre: [.80, .77, .75] }, BLANC = [1, 1, 1];
  const EAU = { marche: [.52, .69], rite: [.47, .715], camp: [.515, .64], chant: [.48, .73], pont: [.58, .73], nuit: [.565, .73], hameau: [.65, .73] }, trouve = id => Sc.A.find(a => a.id === id);
  /* une pose : buste, tete, machoire, bras 1, avant-bras 1, main 1, bras 2, avant-bras 2, main 2, jambe 1, jambe 2 (degres ; mains : 0 ouverte, 1 doigt tendu, 2 poing) */
  const POSES = { repos: [0, 0, 0, 12, 22, 0, -6, 18, 0, 4, -5], moi: [2, 4, 0, 4, 118, 0, -4, 14, 0, 4, -5], toi: [-6, -4, 0, 56, 12, 1, -14, 30, 0, 8, -9], offre: [-5, -5, 0, 50, 30, 0, 36, 36, 0, 5, -6], refus: [6, 7, 0, 46, 84, 0, 24, 96, 0, -3, -8], colere: [-8, -6, 14, 96, 58, 2, -26, 60, 2, 12, -14], peine: [-9, -24, 0, 20, 140, 0, 2, 20, 0, 2, -3], joie: [4, 8, 15, 88, 58, 0, 66, 72, 0, 12, -12] };
  let mW = 360, hS = 470, pied = 416, y0 = 0, bH = 520, dern = 0, saut = 0;
  function mesure() { mW = app.clientWidth; const H = app.clientHeight; bH = mW * 1040 / 720 * 1.06; const hb = (app.dataset.m === 'titre' && H < 740 ? Math.max(224, H - bH + 24) : Math.max(Math.min(338, H * .5), H - bH + 24, H * .41)) | 0; app.style.setProperty('--hb', hb + 'px'); hS = H - hb; pied = Math.min(.81 * bH, hS - 34); y0 = pied - .81 * bH; G.V.W = mW; }
  const AV = ['av0', 'av1', 'av2'], RD = Math.PI / 180, Z = { x: 0, y: 0 }, tourne = (x, y, a, dx, dy) => { const c = Math.cos(a), s = Math.sin(a); Z.x = x + dx * c - dy * s; Z.y = y + dx * s + dy * c; };
  function bras(a, m, c, X, Y, k, x, y, an, av, main) { const r = m.r; G.piece(a.ch, r.bras, x, y, an, X, Y, k, a.sens, c); tourne(x, y, an, 0, m.coude); G.piece(a.ch, r[AV[main]], Z.x, Z.y, an + av, X, Y, k, a.sens, c); }
  function marionnette(a, X, Y, k, c, T) {
    const m = PLANCHES[a.ch], r = m.r, q = a.q, t = a.tp, f = Math.exp(-t * .8), p = a.pose, h = a.ph, ba = a.pas; let b = q[0] + 1.1 * Math.sin(T * .9 + h), te = q[1] + 1.4 * Math.sin(T * .7 + h * 2), b1 = q[3] + 2 * Math.sin(T * .9 + h - .7), c1 = q[4], b2 = q[6] + 2 * Math.sin(T * .9 + h - .5), c2 = q[7], ma = q[2];
    // chaque geste se repete comme le ferait une main qui tient la tige : fort au debut, puis presque rien
    if (p === 'moi') c1 -= 16 * Math.abs(Math.sin(t * 6)) * f; else if (p === 'toi') { b1 += 9 * Math.sin(t * 9) * f; c1 -= 8 * Math.sin(t * 9) * f; } else if (p === 'offre') { b1 += 5 * Math.sin(t * 2.4) * (.3 + f); b2 += 5 * Math.sin(t * 2.4) * (.3 + f); }
    else if (p === 'refus') { c1 += 20 * Math.sin(t * 8) * f; c2 -= 16 * Math.sin(t * 8) * f; te += 7 * Math.sin(t * 8 + 1) * f; } else if (p === 'colere') { c1 += 15 * Math.sin(t * 13) * (.12 + f); b += 2 * Math.sin(t * 13) * f; } else if (p === 'peine') te += 2.4 * Math.sin(t * 1.5); else if (p === 'joie') { b1 += 14 * Math.sin(t * 8) * f; b2 -= 14 * Math.sin(t * 8) * f; Y -= Math.abs(Math.sin(t * 8)) * 9 * f * k; }
    if (a.dit > 0) { ma += 7 + 7 * Math.sin(T * 23); te += 1.5 * Math.sin(T * 11); }
    const j1 = q[9] + 24 * ba * Math.sin(a.ma), j2 = q[10] - 24 * ba * Math.sin(a.ma); Y -= Math.abs(Math.sin(a.ma)) * 7 * ba * k; b1 -= 12 * ba * Math.sin(a.ma); b2 += 12 * ba * Math.sin(a.ma);
    const B = -b * RD, N = -(b + te) * RD, bx = m.buste[0], by = m.buste[1]; tourne(bx, by, B, m.epaule[0], m.epaule[1]); const ex = Z.x, ey = Z.y; tourne(bx, by, B, m.cou[0], m.cou[1]); const nx = Z.x, ny = Z.y;
    bras(a, m, c, X, Y, k, ex + 12, ey + 4, -b2 * RD, -c2 * RD, a.m2); G.piece(a.ch, r.jambe, m.hanche[1], m.hanche[2], -j2 * RD, X, Y, k, a.sens, c); G.piece(a.ch, r.jambe, m.hanche[0], m.hanche[2], -j1 * RD, X, Y, k, a.sens, c); G.piece(a.ch, r.bas, m.bas[0], m.bas[1], B * .15, X, Y, k, a.sens, c);
    tourne(nx, ny, N, m.mach[0], m.mach[1]); G.piece(a.ch, r.mach, Z.x, Z.y, N + ma * RD, X, Y, k, a.sens, c); G.piece(a.ch, r.tete, nx, ny, N, X, Y, k, a.sens, c); G.piece(a.ch, r.buste, bx, by, B, X, Y, k, a.sens, c); bras(a, m, c, X, Y, k, ex, ey, -b1 * RD, -c1 * RD, a.m1);
  }
  const ressort = (a, i, but, dt) => { const v = a.v[i] += ((but - a.q[i]) * 120 - a.v[i] * 13) * dt; a.q[i] += v * dt; if (v > 6 || v < -6) Sc.vite = 1; };
  let fIdx = 0;
  function image(t) {
    requestAnimationFrame(image); const dt = Math.min(.033, (t - dern) / 1000); if (document.hidden || G.lost) { dern = t; return; }
    // sur un ecran a 120 Hz, une image sur deux suffit tant que rien ne bouge vite
    if (dt < .0105 && !Sc.vite && !(++saut & 1)) return; dern = t; Sc.t += dt; if (saisie || !volet.hidden && volet.classList.contains('plein')) return;
    const T = Sc.t, W = mW, am = AMB[Sc.amb] || BLANC, souffle = 1 + .045 * Math.sin(T * 9.1) * Math.sin(T * 5.3) + .02 * Math.sin(T * 2.1); Sc.vite = 0; Sc.L += (Sc.cible - Sc.L) * Math.min(1, dt * 6); if (Math.abs(Sc.cible - Sc.L) > .02) Sc.vite = 1;
    let vis = 0; for (let i = 0; i < Sc.A.length; i++) if (Sc.A[i].vise) vis = 1; Sc.vi += (vis - Sc.vi) * Math.min(1, dt * 7);
    Sc.secoue *= .9; const ox = Sc.secoue > .3 ? Math.sin(T * 70) * Sc.secoue : 0, V = G.V, e = EAU[Sc.dec], L = Sc.L, di = 1 - .5 * Sc.vi, O = PLANCHES.objets, u = W / 360, ko = .5 * u, kp = W / 900 * .92;
    V.lx = W * (.5 + .006 * Math.sin(T * 1.3)); V.ly = pied - W * .40; V.lr = Math.max(W * 1.02, hS * .86) * (.16 + .84 * L); V.lf = Math.min(1, L * 1.4) * (.985 + .5 * (souffle - 1)); DM[0] = am[0] * di; DM[1] = am[1] * di; DM[2] = am[2] * di;
    G.fond('d_' + Sc.dec, DM, e ? e[0] : 2, e ? e[1] : 2, T * 1.6, (.96 + 1.5 * (souffle - 1)) * di, ox - W * .03, y0, W * 1.06, bH); G.flou(0);
    const cf = G.rgba(DM[0], DM[1], DM[2], 1);
    for (let i = 0; i < Sc.A.length; i++) {
      const a = Sc.A[i], dx = a.tx - a.x, dy = a.ty - a.y; a.pop *= Math.exp(-dt * 6); a.dit = Math.max(0, a.dit - dt); a.tp += dt;
      if (a.p) { const v = Math.max(-.62, Math.min(.62, dx * 5)); a.x += v * dt; a.pas += (Math.min(1, Math.abs(v) * 3.4) - a.pas) * Math.min(1, dt * 9); a.ma += Math.abs(v) * dt * 26; } else { a.x += dx * Math.min(1, dt * 7); a.y += dy * Math.min(1, dt * 7); } if (Math.abs(dx) + Math.abs(dy) > .003) Sc.vite = 1;
      a.al += (a.ta - a.al) * Math.min(1, dt * (a.ta ? 3.4 : 5)); if (a.ta === 0 && a.al < .03) { Sc.A.splice(i--, 1); continue; }
      const cl = a.vise ? 1 : di, al = Math.min(1, a.al * 1.6), c = a.fixe ? cf : G.rgba(am[0] * cl, am[1] * cl, am[2] * cl, al * .97), loin = 1 - a.al;
      G.flou(loin * 3.6);                                                 // la piece arrive de derriere : grande et molle, puis plaquee sur le drap
      if (a.p) { const P = POSES[a.pose]; for (let j = 0; j < 11; j++) if (j !== 5 && j !== 8) ressort(a, j, P[j], dt); a.m1 = P[5]; a.m2 = P[8]; const k = kp * a.s * (1 + loin * .22) * (a.vise ? 1 + .012 * Math.sin(T * 5) : 1); if (a.vise) Sc.vite = 1; marionnette(a, a.x * W + ox, pied + 5 * u, k, c, T); }
      else { const R = O[a.img]; if (R) G.piece('objets', R, 0, 0, (a.fixe ? 0 : .26 * a.pop * Math.sin(T * 13)), a.x * W + ox, pied - a.y * W + (a.fixe ? 0 : 5 * u), ko * a.s * (1 + loin * .3), 1, c); if (a.pop > .05) Sc.vite = 1; }
    }
    G.flou(0);
    if (Sc.dec === 'hameau') for (let i = 0; i < 4; i++) { const q = (T * .07 + i * .25) % 1, al = Math.sin(q * 3.14) * .5; G.piece('objets', O.fumee, 0, 0, 0, W * (.34 + .11 * i) + Math.sin(T * .6 + i) * 9, pied - q * 210 * u, (1.1 + q * 1.5) * u, 1, G.rgba(am[0], am[1], am[2], al)); }
    if (Sc.feu) { Sc.feu = Math.min(1, Sc.feu + dt * .7); Sc.vite = 1; for (let i = 0; i < 5; i++) { const g = Sc.feu * (.55 + .16 * Math.sin(T * 7 + i * 2.2) + .1 * (i % 3)); G.piece('objets', O.flamme, 0, 0, .09 * Math.sin(T * 5 + i * 1.7), W * (.60 + .095 * i), pied + (6 + (i % 2) * 14) * u, g * u, i & 1 ? 1 : -1, G.rgba(1, 1, 1, .95)); } }
    G.flush(); if (!(++fIdx & 3)) Son.tick();
  }
  const DM = [1, 1, 1];
  function trie() { Sc.A.sort((a, b) => (a.fixe ? 0 : a.p ? 1 : 2) - (b.fixe ? 0 : b.p ? 1 : 2) || a.s - b.s); }
  function pose(id, p) { const a = trouve(id); if (a && (a.pose !== p || a.tp > 1)) { a.pose = p; a.tp = 0; } }
  /* changement de lieu : on baisse la lampe, on change les peaux dans le noir, on la remonte */
  async function decor(o) {
    const noms = ['objets', 'd_' + o.id]; Sc.cible = 0; bulle.hidden = true; await dodo(rapide ? 0 : 520); await Promise.all(noms.map(G.charge)); Sc.A.length = 0; Sc.feu = 0; G.garde(noms); Sc.dec = o.id; Sc.amb = o.amb || null; Son.etat.m = o.id; if (o.id === 'camp' && E && app.dataset.m === 'jeu') campObjets(); Sc.L = 0; Sc.cible = 1; $('noir').classList.add('off');
  }
  function campObjets() { if (E.i < 2) return; const aj = (img, x, y, s) => Sc.A.push({ id: img, img, p: 0, x, y, tx: x, ty: y, s, al: 1, ta: 1, tp: 0, pop: 0, dit: 0, fixe: 1 }); aj('tente', .17, .10, 1.35); if (E.A >= 54) aj('k2', .43, .12, .8); if (E.A >= 42) aj('k1', .20, .09, .75); if (E.A >= 66) aj('k3', .36, .03, .8); if (E.B >= 54) aj('i2', .93, .06, 1.1); if (E.B >= 42) aj('i1', .78, .09, 1.1); if (E.B >= 66) aj('i3', .63, .07, .8); }
  const dodo = ms => new Promise(r => setTimeout(r, ms));
  const icone = (n, s = 56) => { const c = document.createElement('canvas'), r = PLANCHES.objets[n]; c.width = c.height = s * 2; const im = icone.im; if (im && r) { const w = r[6], h = r[7], k = s * 1.72 / Math.max(w, h); c.getContext('2d').drawImage(im, r[4], r[5], w, h, (s * 2 - w * k) / 2, (s * 2 - h * k) / 2, w * k, h * k); } return c; };
  const poseIcones = el => el.querySelectorAll('[data-ic]').forEach(e => e.prepend(icone(e.dataset.ic)));

  /* ------------------------------------------------------------------ panneau du bas */
  function touche() { return new Promise(r => { attente = r; occupe = performance.now(); }); }
  function avance() { if (attente && performance.now() - occupe > 220) { const f = attente; attente = null; f(); } }
  $('tap').addEventListener('pointerdown', avance);
  bas.addEventListener('click', e => { if (!e.target.closest('button')) avance(); });
  function texte(h, suite = 'Toucher pour continuer') { bas.innerHTML = `<div class="txt">${h}</div>${suite || relisible() ? `<div class="pied">${relisible() ? '<button class="prec" data-rv="1">Précédent</button>' : ''}${suite ? `<div class="suite">${suite}</div>` : ''}</div>` : ''}`; }

  /* ------------------------------------------------------------------ relire
     fil : ce qui a ete dit et raconte, dans l'ordre, tes phrases comprises. E.fil0 en garde la fin d'une scene a l'autre ; la scene en cours se reconstitue en la rejouant.
     vif : 1 quand la derniere ligne du fil est celle qui est a l'ecran. Relire ne change rien a l'histoire. */
  let fil = [], vif = 0, lieu = '', muet = 0, ou = -1; const rv = $('revoir'), relisible = () => !muet && fil.length > vif;
  function suit(x) { fil.push({ s: lieu, ...x }); if (fil.length > 160) fil.splice(0, 40); }
  function relit(i) {
    if (i < 0) return; if (i >= fil.length - vif) return finRelire(); ou = i; const x = fil[i], P = x.t && x.l; rv.hidden = false;
    $('rvin').innerHTML = `<div class="dim ou">${esc(x.s)}${x.q ? (x.s ? ' · ' : '') + esc(x.q) : ''}</div>${P ? `<div class="rang"><div class="sup ${x.l} ${x.t.length > 5 ? 'long' : ''}">${x.t.map((t, i) => mot(t, x.l, i) + (t.g === '=' ? '<i class="saut"></i>' : '')).join('')}</div></div>` : ''}${x.n ? `<p class="${P ? 'vu' : ''}">${esc(x.n)}</p>` : ''}${P ? `<p class="fr">« ${enFr(x.t, x.l)} »</p>` : ''}`;
    $('rvin').scrollTop = 0; rv.querySelectorAll('.g').forEach(g => g.style.animation = 'none'); $('rvP').disabled = !i; $('rvS').disabled = i >= fil.length - 1 - vif;
  }
  function relire() { if (!relisible() || rapide) return; Son.joue('tap', -3, .5); relit(fil.length - 1 - vif); }
  function finRelire() { rv.hidden = true; ou = -1; occupe = performance.now(); }
  bas.addEventListener('click', e => { if (e.target.closest('[data-rv]')) relire(); }); $('bRv').onclick = relire;
  rv.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target === rv) finRelire(); return; } if (b.dataset.g) return fiche(b.dataset.g, b.dataset.l); Son.joue('tap', b.id === 'rvP' ? -3 : 3, .5); if (b.id === 'rvP') relit(ou - 1); else if (b.id === 'rvS') relit(ou + 1); else finRelire(); });
  new ResizeObserver(() => app.style.setProperty('--bh', bas.offsetHeight + 'px')).observe(bas);
  function phrase(toks, l, x = .5, cl = '') { bulle.hidden = false; bulle.innerHTML = `<div class="l ${l} ${toks.length > 5 ? 'long' : ''} ${cl}">${toks.map((t, i) => mot(t, l, i) + (t.g === '=' ? '<i class="saut"></i>' : '')).join('')}</div>${x === null ? '' : `<div class="q" style="margin-left:${Math.max(8, Math.min(mW - 40, x * mW - 16))}px"></div>`}`; }
  bulle.addEventListener('click', e => { const g = e.target.closest('.g'); if (g) fiche(g.dataset.g, g.dataset.l, g.dataset.i); });
  function rafraichit() { if (der && !bulle.hidden) { phrase(der.t, der.l, der.x); bulle.querySelectorAll('.g').forEach(g => g.style.animation = 'none'); const f = bas.querySelector('.fr.lec'); if (f) f.innerHTML = '« ' + enFr(der.t, der.l) + ' »'; } if (ou >= 0) relit(ou); if (maj) maj(); }
  let maj = null;

  /* ------------------------------------------------------------------ fiche d'un signe
     Au repos : le signe, ce qu'on a note, la phrase ou on vient de le voir, puis « Que veut-il dire ? » : ecrire, ou choisir au doigt.
     En saisie : la fiche remonte tout en haut et se reduit au signe, au champ et a cinq propositions. Tout tient dans la moitie haute de l'ecran :
     le clavier ne cache rien, meme si le telephone ne dit pas sa hauteur. L'application garde sa taille et le dessin s'arrete pendant la frappe. */
  let surNote = null, voile = null, Fi = null, saisie = false, tFige = 0;
  const NL = { A: 'chez les gens du four', B: 'chez les gens du marais', C: 'chez les gens du gué' }, NC = { P: 'Gens', C: 'Choses', A: 'Gestes', K: 'Sentiments', L: 'Lieux' }, estPerso = s => !!s && s[0] === '*';
  function inscrit() { L.reel = !!(E && E.vrai); app.dataset.v = L.reel ? 1 : 0; if (!E) return; E.mots = (E.mots || []).filter(m => typeof m === 'string' && m[0] === '*'); for (const l in E.hyp) for (const g in E.hyp[l]) { const h = E.hyp[l][g]; if (estPerso(h)) { if (!E.mots.includes(h)) E.mots.push(h); } else if (!L.SENS[h]) delete E.hyp[l][g]; } E.mots.forEach(m => L.perso(m.slice(1))); }
  const aQui = (s, l, g) => Object.keys(E.hyp[l]).find(k => k !== g && E.hyp[l][k] === s), tuile = (g, l) => `<i class="${l}">${L.isMark(g) ? icoM(g, l) : dess(g, l)}</i>`;
  /* langues disparues : ce que disent les dictionnaires, montre seulement quand le joueur a trouve */
  const vraiMot = (g, l) => { const x = L.fait(g, l), de = L.EMPRUNT[g] ? g === 'Pp' ? 'A' : 'B' : x.de; return `<p class="dico"><b>${de === 'C' ? 'Mot inventé au gué, avec de vrais signes' : { A: 'Vrai mot sumérien', B: 'Vrai mot égyptien' }[de]}${x.tr && x.tr !== '—' ? ` : <i>${esc(x.tr)}</i>` : ''}</b>${esc(x.sens[0].toUpperCase() + x.sens.slice(1))}.${x.approche && de !== 'C' ? ' Le sens est un peu différent de celui du jeu : on n’a pas de mot plus proche.' : ''}</p>`; };
  function fiche(g, l) {
    const f = $('fiche'), el = $('fin_'); if (!voile) { voile = document.createElement('div'); voile.id = 'voile'; app.insertBefore(voile, f); voile.addEventListener('pointerdown', () => fermeFiche()); } voile.hidden = false; f.hidden = false; finSaisie(); Son.joue('tap', 0, .5);
    const mk = L.isMark(g), langs = ['A', 'B', 'C'].filter(m => vuL(g, m)); if (!langs.includes(l)) langs.push(l); const cas = E.vus.filter(v => v.t.some(t => t.g === g || t.m.includes(g))).reverse(), h = hyp(l)(g), enc = encre(g, l), ind = E.ind && E.ind[l + g] || 0, vrai = L.LEX[l][g];
    let CH = Object.keys(L.SENS).filter(s => (L.SENS[s].cat === 'M') === mk);
    if (ind) { const n = [0, 5, 2, 1][Math.min(3, ind)], s = CH.filter(x => x !== vrai); let q = g.charCodeAt(0) * 7 + g.charCodeAt(g.length - 1) * 13; const t = []; while (t.length < n - 1) { q = (q * 31 + 17) % 9973; const x = s[q % s.length]; if (!t.includes(x)) t.push(x); } CH = CH.filter(x => x === vrai || t.includes(x)); }
    // deja notes : les mots donnes dans une autre langue et pas encore ici, et les mots du joueur
    const deja = mk || ind ? [] : [...new Set([...E.mots, ...['A', 'B', 'C'].filter(m => m !== l).flatMap(m => Object.values(E.hyp[m]))])].filter(s => L.SENS[s].cat !== 'M' && (estPerso(s) || !Object.values(E.hyp[l]).includes(s)));
    const memo = Fi && Fi.g === g && Fi.l === l ? Fi.gr : null; Fi = { g, l, mk, h, ind, CH, deja, ren: null, gr: memo || (deja.length ? '*' : h && NC[L.SENS[h].cat] ? L.SENS[h].cat : 'P') }; if (Fi.gr === '*' && !deja.length) Fi.gr = 'P';
    const her = h && !E.hyp[l][g], uncas = v => `<div class="cas"><div class="li ${v.l}">${v.t.map(t => dess(t.g, v.l, t.m, t.g === g || t.m.includes(g) ? 'ici' : '')).join('')}</div><span class="fr">« ${enFr(v.t, v.l)} »</span><span class="vu">${esc(v.n || '')}</span></div>`, i0 = Math.max(0, cas.findIndex(v => v.l === l));
    el.innerHTML = `<div class="big"><span class="${l}">${dess(mk ? 'Ab' : g, l, mk ? [g] : [], mk ? 'mk' : '')}</span><div>${enc ? 'C’est vérifié :' : h ? 'Tu as noté :' : 'Pas encore traduit'}${h ? `<b>${esc(L.SENS[h].fr)}</b>` : '<br>'}<span class="son">Se dit « ${L.sonne(g, l)} » ${NL[l]}.${her ? ' Repris de l’autre langue, à vérifier.' : ''}${!enc && estPerso(h) ? ' Mot ajouté par toi : le carnet ne sait pas s’il est juste.' : ''}</span></div></div>${enc && L.reel ? vraiMot(g, l) : ''}
      ${langs.length > 1 ? `<div class="ong lg">${langs.map(m => `<button data-lg="${m}" class="${m === l ? 'on' : ''}">${{ A: 'Four', B: 'Marais', C: 'Gué' }[m]}</button>`).join('')}</div>` : ''}
      ${cas.length ? `<div class="ctx">${uncas(cas[i0])}</div>` : ''}
      ${enc ? '' : `<label class="cons" for="motx">${h ? 'Changer de mot' : mk ? 'Que change cette petite marque ?' : 'Que veut dire ce signe ?'}</label><div class="champ"><input id="motx" type="text" maxlength="20" placeholder="Écris un mot" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done"><button class="but" data-a="fs">Annuler</button></div><div id="prop"></div><div id="liste"></div>
      <div class="rang bas_"><button class="but" data-a="ind" ${ind > 2 ? 'disabled' : ''}>${['Un indice', 'Un autre indice', 'Donne-moi la réponse', 'Plus d’indice'][ind]}</button>${estPerso(h) ? '<button class="but" data-a="cor">Corriger ce mot</button>' : ''}${E.hyp[l][g] ? '<button class="but" data-a="eff">Effacer</button>' : ''}</div>`}
      ${cas.length > 1 ? `<div class="avant"><h3>Vu aussi ici</h3>${cas.filter((v, i) => i !== i0).slice(0, 6).map(uncas).join('')}</div>` : ''}<button class="but fin" data-a="ok">Fermer</button>`;
    if (!enc) { liste(); const m = $('motx'); m.onfocus = debutSaisie; m.oninput = propose; m.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('prop').querySelector('button.un'); if (b) b.click(); } else if (e.key === 'Escape') finSaisie(); }; }
    el.scrollTop = 0; el.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.lg) return fiche(g, d.lg); if (d.gr) { Fi.gr = d.gr; Son.joue('tap', 2, .4); return liste(); } if (d.a === 'ok') return fermeFiche(); if (d.a === 'fs') return finSaisie();
      if (d.a === 'ind') { E.ind = E.ind || {}; E.ind[l + g] = ind + 1; E.aide++; sauve(); return fiche(g, l); }
      if (d.a === 'eff') { delete E.hyp[l][g]; sauve(); fiche(g, l); return rafraichit(); }
      if (d.a === 'cor') { const m = $('motx'); Fi.ren = h; m.value = L.SENS[h].fr; m.focus(); m.setSelectionRange(m.value.length, m.value.length); return propose(); }
      if (d.oub) { E.mots = E.mots.filter(m => m !== d.oub); sauve(); return fiche(g, l); }
      if (d.aj) { const id = L.perso(d.aj), v = Fi.ren; if (!E.mots.includes(id)) E.mots.push(id); if (v && v !== id) { for (const m in E.hyp) for (const k in E.hyp[m]) if (E.hyp[m][k] === v) E.hyp[m][k] = id; E.mots = E.mots.filter(m => m !== v); } return retient(id); }
      if (d.s) retient(d.s);
    };
    function retient(s) { E.hyp[l][g] = s; Son.joue('craie', 0, .8); vibre(8); sauve(); fermeFiche(); rafraichit(); partsPretes(); if (surNote) surNote(g); }
  }
  /* le choix au doigt : une famille a la fois, pour que tout tienne sans defiler */
  function liste() {
    const { g, l, mk, h, ind, CH, deja, gr } = Fi, puce = s => { const q = aQui(s, l, g), seul = estPerso(s) && !['A', 'B', 'C'].some(m => Object.values(E.hyp[m]).includes(s)), b = `<button data-s="${esc(s)}" class="${s === h ? 'on' : ''}">${esc(L.SENS[s].fr)}${q ? tuile(q, l) : ''}</button>`; return seul ? `<span class="duo">${b}<button data-oub="${esc(s)}" aria-label="Oublier ce mot">×</button></span>` : b; };
    const S_ = mk || ind ? CH : gr === '*' ? deja : CH.filter(s => L.SENS[s].cat === gr);
    $('liste').innerHTML = `<p class="dim">${ind ? ind > 2 ? 'L’indice ne laisse qu’un mot :' : `L’indice ne laisse que ${CH.length} mots :` : 'Ou choisis dans la liste :'}</p>${mk || ind ? '' : `<div class="gr6">${[...(deja.length ? [['*', 'Déjà notés']] : []), ...Object.entries(NC)].map(([k, n]) => `<button data-gr="${k}" class="${k === gr ? 'on' : ''}">${n}</button>`).join('')}</div>`}<div class="chips">${S_.map(puce).join('')}</div>`;
  }
  function propose() {
    const P = $('prop'), brut = $('motx').value, { g, l, ind, CH, ren } = Fi, r = Mots.cherche(brut, E.mots.filter(m => m !== ren), app.clientHeight < 700 ? 3 : 4), net = Mots.net(brut); if (!Mots.norme(brut)) { P.innerHTML = '<p class="dim">Écris le mot auquel tu penses. Accents et fautes ne comptent pas.</p>'; return; }
    let un = 0; const cl = () => un++ ? '' : 'un', L_ = r.l.map(x => { const q = aQui(x.s, l, g), non = ind && !estPerso(x.s) && !CH.includes(x.s); return `<button class="${non ? '' : cl()}" data-s="${esc(x.s)}" ${non ? 'disabled' : ''}><b>${esc(x.fr)}</b><span>${non ? 'écarté par l’indice' : q ? 'déjà donné à' : x.via && x.sc > .05 ? 'proche de «\u00a0' + esc(net) + '\u00a0»' : estPerso(x.s) ? 'ton mot' : ''}</span>${q && !non ? tuile(q, l) : ''}</button>`; });
    const aj = r.exact || !net ? '' : `<button class="aj ${cl()}" data-aj="${esc(net)}"><b>${ren ? 'Écrire' : 'Ajouter'} « ${esc(net)} »</b><span>${r.l.length ? 'tel quel' : ''}</span></button>`;
    P.innerHTML = (r.l.length ? '' : '<p class="dim">Aucun mot de la liste ne ressemble à ça.</p>') + L_.join('') + aj + (aj && !r.l.length ? '<p class="dim">Ce sera ton mot. Il s’affichera dans les phrases, et tu pourras le changer. Le carnet ne pourra pas te dire s’il est juste.</p>' : '');
  }
  function debutSaisie() { if (saisie) return; saisie = true; clearTimeout(tFige); if (!app.style.height) { app.style.height = app.clientHeight + 'px'; app.style.width = app.clientWidth + 'px'; } $('fiche').classList.add('tape'); $('fin_').scrollTop = 0; propose(); }
  function finSaisie() {
    const m = $('motx'); if (m) { m.value = ''; m.blur(); } if (Fi) Fi.ren = null; if (!saisie) return; saisie = false; $('fiche').classList.remove('tape'); $('prop').innerHTML = ''; window.scrollTo(0, 0);
    clearTimeout(tFige); tFige = setTimeout(() => { const w = app.clientWidth, h = app.clientHeight; app.style.height = app.style.width = ''; if (app.clientWidth !== w || app.clientHeight !== h) taille(); }, 500);   // le clavier a fini de descendre
  }
  function fermeFiche() { finSaisie(); $('fiche').hidden = true; if (voile) voile.hidden = true; }
  function partsPretes() { if (!E.faits.formes && Object.keys(E.hyp.A).filter(g => g.length > 1).length >= 6) { E.faits.formes = 1; $('bCar').classList.add('neuf'); } }

  /* ------------------------------------------------------------------ carnet */
  const volet = $('volet'); let ong = 'signes', cl = 'A';
  function carnet() {
    if (!E) return; volet.hidden = false; volet.classList.add('plein'); $('bCar').classList.remove('neuf'); const el = $('vin'), K = connus(), LS = ['A', 'B', 'C'].filter(l => E.vus.some(v => v.l === l)); if (!LS.includes(cl)) cl = LS[0] || 'A';
    const T = [['signes', 'Signes'], ['formes', L.reel ? 'Images' : 'Morceaux'], ['dits', 'Tes phrases'], ['etat', 'Bilan']]; let h = `<h2>Carnet</h2><div class="ong">${T.map(t => `<button data-o="${t[0]}" class="${t[0] === ong ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`;
    if (ong === 'signes') {
      h += LS.length > 1 ? `<div class="ong">${LS.map(l => `<button data-cl="${l}" class="${l === cl ? 'on' : ''}">${{ A: 'Four', B: 'Marais', C: 'Gué' }[l]}</button>`).join('')}</div>` : '';
      const V = K.filter(g => vuL(g, cl)), nb = V.filter(g => encre(g, cl)).length; h += `<p class="dim">${V.length} signes rencontrés, ${nb} vérifiés. Touche un signe pour revoir où tu l’as rencontré.</p>`;
      if (L.reel) { h += `<div class="fam vr ${cl}"><div>${V.filter(g => g.length > 1).map(g => mot({ g, m: [] }, cl)).join('')}</div></div>`; } else for (const f of RG) { const G_ = V.filter(g => g[0] === f && g.length > 1 && !(cl === 'A' && L.EMPRUNT[g])).sort((a, b) => cleT(a) - cleT(b)); if (G_.length) h += `<div class="fam ${cl}"><div class="g">${part(f + 'e', cl, 'f')}<small>${E.part[cP(f, cl)] ? esc(L.FORMES[E.part[cP(f, cl)]]) : ''}</small></div><div>${G_.map(g => mot({ g, m: [] }, cl)).join('')}</div></div>`; }
      const Em = cl === 'A' && !L.reel ? V.filter(g => L.EMPRUNT[g]) : []; if (Em.length) h += `<p class="dim" style="margin:12px 0 4px">Ceux-là ne pendent pas à la ligne. On retrouve les mêmes au marais.</p><div class="fam ${cl}"><div></div><div>${Em.map(g => mot({ g, m: [] }, cl)).join('')}</div></div>`; const Mk = V.filter(g => g.length < 2); if (Mk.length) h += `<div class="fam ${cl}"><div></div><div>${Mk.map(g => `<button class="g ${encre(g, cl) ? 'enc' : ''}" data-g="${g}" data-l="${cl}">${dess(g, cl)}${etiq({ g, m: [] }, cl)}</button>`).join('')}</div></div>`;
    } else if (ong === 'formes' && L.reel) {
      h += (LS.length > 1 ? `<div class="ong">${LS.map(l => `<button data-cl="${l}" class="${l === cl ? 'on' : ''}">${{ A: 'Four', B: 'Marais', C: 'Gué' }[l]}</button>`).join('')}</div>` : '') + `<p>${{ A: 'Au four, on écrit en sumérien. Au début, chaque signe était un dessin. À force d’aller vite, il n’en reste que des coins. Certains reviennent à l’intérieur d’autres mots.', B: 'Au marais, on écrit en égyptien. Les premiers dessins donnent surtout des sons. Le dernier, souvent, ne se prononce pas : il montre de quoi on parle.', C: 'Au gué, on prend des mots aux deux rives. Les mots inventés sur place assemblent un signe de chaque côté.' }[cl]}</p>`;
      const vu = L.clef(cl).filter(c => c[2].some(g => vuL(g, cl))); h += vu.map(c => `<div class="fam ${cl}"><div class="g"><svg viewBox="-16 -28 132 150"><path d="${c[0]}"/></svg></div><div><p class="im">${esc(c[1][0].toUpperCase() + c[1].slice(1))}.</p>${c[2].filter(g => vuL(g, cl)).map(g => mot({ g, m: [] }, cl)).join('')}</div></div>`).join('');
    } else if (ong === 'formes') {
      h += `<p>Un signe a deux parties : l’une dit la sorte de mot, l’autre de quoi on parle. ${cl === 'B' ? 'Au marais, la petite boucle dit la sorte, le grand trait dit le sujet.' : cl === 'A' ? 'Au four, l’accent dit la sorte, ce qui pend sous la ligne dit le sujet.' : 'Au gué, la ligne et l’accent viennent du four, le dessin vient du marais.'} Donne un sens à un morceau et le carnet proposera une traduction pour les signes que tu n’as pas encore compris.</p>`; const ro = new Set(), fo = new Set(); h += LS.length > 1 ? `<div class="ong">${LS.map(l => `<button data-cl="${l}" class="${l === cl ? 'on' : ''}">${{ A: 'Four', B: 'Marais', C: 'Gué' }[l]}</button>`).join('')}</div>` : ''; K.forEach(g => { if (g.length > 1 && vuL(g, cl) && !(cl === 'A' && L.EMPRUNT[g])) { fo.add(g[0]); [...g.slice(1)].forEach(r => ro.add(r)); } });
      const un = (k, D, svg) => `<div class="fam ${cl}"><div class="g">${svg}</div><div class="chips" style="margin:0">${Object.keys(D).map(s => `<button data-pk="${cP(k, cl)}" data-ps="${s}" class="${E.part[cP(k, cl)] === s ? 'on' : ''}">${D[s]}</button>`).join('')}</div></div>`;
      h += [...RG].filter(f => fo.has(f)).map(f => un(f, L.FORMES, part(f + 'e', cl, 'f'))).join('') + [...RR].filter(r => ro.has(r)).map(r => un(r, L.RACINES, part('P' + r, cl, 'r'))).join('');
    } else if (ong === 'dits') h += (E.dits || []).slice().reverse().map(d => `<div class="cas"><div class="li ${d.l}">${d.t.map(t => dess(t.g, d.l, t.m, 'ici')).join('')}</div><span class="fr" style="font-size:17px">« ${enFr(d.t, d.l)} »</span> <span class="dim">à ${M.NOM[d.a]}</span></div>`).join('') || '<p class="dim">Tu n’as encore rien dit.</p>';
    else { const r = E.reg.filter(x => x.k === 'doux').length; h += `<div class="jau">Four<i style="--v:${E.A / 100}"></i></div><div class="jau">Marais<i style="--v:${E.B / 100}"></i></div><div class="jau">Dispute<i style="--v:${E.tension / 100}"></i></div><p>${E.A > 62 ? 'Au four, on te garde une assiette au chaud.' : E.A > 40 ? 'Au four, on te salue du menton.' : 'Au four, on se tait quand tu entres.'}</p><p>${E.B > 62 ? 'Au marais, on t’a donné un surnom. Il est question de tes pieds.' : E.B > 40 ? 'Au marais, on te laisse monter dans les barques.' : 'Au marais, on remonte l’échelle quand tu arrives.'}</p>${r ? `<p>Tu as adouci ou changé ${r} phrase${r > 1 ? 's' : ''}. ${E.reg.some(x => x.su) ? 'Certaines ont été découvertes.' : 'Personne ne s’en est encore aperçu.'}</p>` : ''}`; }
    el.innerHTML = h; el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, st = el.scrollTop;
      if (d.o) { ong = d.o; carnet(); el.scrollTop = 0; } else if (d.cl) { cl = d.cl; carnet(); } else if (d.g) { maj = maj && maj.c ? maj : Object.assign(() => { const s = el.scrollTop; if (!volet.hidden) { carnet(); el.scrollTop = s; } if (maj.a) maj.a(); }, { c: 1, a: maj }); fiche(d.g, d.l); }
      else if (d.pk) { if (E.part[d.pk] === d.ps) delete E.part[d.pk]; else E.part[d.pk] = d.ps; Son.joue('craie', 0, .7); sauve(); carnet(); el.scrollTop = st; rafraichit(); }
    };
  }
  let surFerme = null;
  function fermeVolet() { volet.hidden = true; volet.classList.remove('plein', 'anc'); if (maj && maj.c) { maj = maj.a; if (maj) maj(); } fermeFiche(); const f = surFerme; surFerme = null; if (f) f(); }
  $('fermer').onclick = () => { Son.joue('tap'); fermeVolet(); }; $('bCar').onclick = () => { Son.joue('tap', 3, .6); $('vin').scrollTop = volet.scrollTop = 0; carnet(); };

  /* ------------------------------------------------------------------ composer une phrase */
  const ORDRE = { A: 'Au four : qui, quoi, à qui, puis le geste.', B: 'Au marais : le geste d’abord, puis qui, quoi, à qui.', C: 'Au gué : qui, le geste, quoi, à qui.' };
  function composer(o) {
    return new Promise(fini => {
      const l = o.l, ph = []; let aide = 0, fant = null; const a = trouve(o.a); if (a) a.vise = 0;
      const K = connus().filter(g => g !== '=' && (vuL(g, l) || l === 'C' || g.length === 1 || L.EMPRUNT[g] || L.COMP[g])).sort((x, y) => cleT(x) - cleT(y)), sig = K.filter(g => g.length > 1), mk = K.filter(g => g.length < 2), ech = connus().includes('=');
      bas.classList.add('haut'); app.dataset.c = 1; bas.innerHTML = `<div id="comp"><div class="cons">${esc(o.t)}</div><div id="phr" class="${l}"></div><div id="ap"></div><div id="mq" class="${l}">${mk.map(m => `<button data-m="${m}">${icoM(m, l)}<span></span></button>`).join('')}${ech ? `<button data-m="=">${icoM('=', l)}<span></span></button>` : ''}</div><div id="pal" class="${l}"></div><div class="rang"><button class="but" data-a="tais">${o.libre ? 'Au revoir' : 'Se taire'}</button><button class="but" data-a="aide">Aide</button><button class="but plein ${l.toLowerCase()}" data-a="dire" disabled>Dire</button></div></div>`;
      const phr = $('phr'), ap = $('ap'), pal = $('pal'), dire = bas.querySelector('[data-a=dire]');
      pal.innerHTML = sig.map(g => mot({ g, m: [] }, l, 0, vuL(g, l) ? '' : 'loin')).join('');
      const montre = () => { phr.className = l + (ph.length > 7 ? ' n7' : ''); phr.innerHTML = ph.length ? ph.map((t, i) => mot(t, l, i)).join('') : fant ? fant.map(t => `<span class="g f">${L.reel ? `<small class="so">${t.g === '=' ? 'l’échange' : esc(L.FORMES[t.g[0]])}</small>` : part(t.g === '=' ? 'Ae' : t.g, l, 'f')}</span>`).join('') : '<span class="vide">Touche des signes pour former ta phrase</span>'; phr.querySelectorAll('.g').forEach((g, i) => { if (i < ph.length - 1) g.style.animation = 'none'; else g.style.animationDelay = '0ms'; }); ap.innerHTML = ph.length ? '« ' + enFr(ph, l) + ' »' : ''; dire.disabled = !ph.length; bas.querySelectorAll('#mq button').forEach(b => { const h = hyp(l)(b.dataset.m); b.lastChild.textContent = h ? L.SENS[h].fr : '?'; b.classList.toggle('on', ph.some(t => t.m.includes(b.dataset.m))); }); };
      maj = () => { if (!$('pal')) return; pal.querySelectorAll('.g').forEach(b => { b.querySelector('small').outerHTML = etiq({ g: b.dataset.g, m: [] }, l); }); montre(); };
      const marque = m => {                                             // chaque marque va d'elle-meme au bon signe de la proposition en cours
        const d = ph.map(t => t.g).lastIndexOf('='), cl = ph.slice(d + 1); if (!cl.length) return; const F_ = f => [...cl].reverse().find(f), v = m === '>' ? F_(t => t.g[0] === 'P') : m === '2' || m === '3' ? F_(t => t.g[0] === 'C' || t.g[0] === 'L') : F_(t => L.isPred(t.g)) || cl[l === 'B' ? 0 : cl.length - 1]; if (!v) { mq.classList.remove('faux'); void mq.offsetWidth; mq.classList.add('faux'); return; }
        if (v.m.includes(m)) v.m = v.m.filter(x => x !== m); else { v.m = v.m.filter(x => !({ '-': '+', '+': '-', 2: '3', 3: '2' }[m] === x)); v.m.push(m); }
      }, mq = $('mq'); let tp = 0, long = 0;
      pal.onpointerdown = e => { const g = e.target.closest('.g'); long = 0; clearTimeout(tp); if (g) tp = setTimeout(() => { long = 1; fiche(g.dataset.g, l); }, 480); }; pal.onpointerup = pal.onpointercancel = pal.onscroll = () => clearTimeout(tp);
      const cli = e => {
        const b = e.target.closest('button'); if (!b || !$('comp')) return; const d = b.dataset;
        if (d.m) { if (d.m === '=') { if (ph.length && ph[ph.length - 1].g !== '=' && !ph.some(t => t.g === '=')) ph.push({ g: '=', m: [] }); } else marque(d.m); Son.joue('tap', 4, .5); montre(); }
        else if (b.parentNode === phr) { ph.splice(+d.i, 1); Son.joue('tap', -5, .5); montre(); }
        else if (b.parentNode === pal) { if (long) { long = 0; return; } if (ph.length < 9) { ph.push({ g: d.g, m: [] }); Son.racine(d.g[1], 'corde'); vibre(6); montre(); } }
        else if (d.a === 'aide') {
          aide++; E.aide++; const ex = o.ex && (() => { try { return L.gen(o.ex, l); } catch (x) { return null; } })();
          if (aide === 1) ap.innerHTML = `<span class="dim">${ORDRE[l]}</span>`; else if (aide === 2 && ex) { ph.length = 0; fant = ex; montre(); ap.innerHTML = '<span class="dim">Une phrase possible aurait ' + (L.reel ? 'ces sortes de mots, dans cet ordre' : 'ces formes-là') + '.</span>'; } else if (ex) { ph.length = 0; ex.forEach(t => ph.push({ g: t.g, m: [...t.m] })); montre(); } Son.joue('tap', 7, .5);
        }
        else if (d.a === 'tais') sort(null); else if (d.a === 'dire' && ph.length) { Son.parle(ph, 'nahe', l); sort(ph); }
      };
      bas.addEventListener('click', cli); function sort(r) { bas.classList.remove('haut'); delete app.dataset.c; bas.removeEventListener('click', cli); maj = null; clearTimeout(tp); fini(r); } montre();
    });
  }

  /* ------------------------------------------------------------------ mini-jeux */
  const J = {}, attend = (el, f) => new Promise(r => { let pris = 0; const h = async e => { const b = e.target.closest('button'); if (!b || b.disabled || pris) return; pris = 1; let x; try { x = await f(b); } finally { pris = 0; } if (x !== undefined) { el.removeEventListener('click', h); r(x); } }; el.addEventListener('click', h); }), rate = b => { b.classList.remove('faux'); void b.offsetWidth; b.classList.add('faux'); Son.joue('faux'); vibre(30); };
  J.rite = async o => {
    let fautes = 0; const AC = [['braise', 'Mettre la lanterne à l’eau', 'lanterne'], ['pierre', 'Jeter la pierre à l’eau', 'pierre'], ['eau', 'Verser le bol d’eau', 'eau'], ['voir', 'Regarder le courant', 'barque'], ['dire', 'Parler', 'parole'], ['taire', 'Se taire', 'brume']];
    for (let n = 0; n < o.tours.length; n++) {
      const t = o.tours[n], li = t.f.map(f => L.gen(f, o.l)); pose('maoue', 'toi'); const a = trouve('maoue'); if (a) a.dit = 1.4; bulle.hidden = true; const plq = () => li.map(k => `<div class="sup ${o.l}">${k.map((x, i) => mot(x, o.l, i)).join('')}</div>`).join(''); Son.parle(li.flat(), 'maoue', o.l); der = null; t.f.forEach((f, i) => note(li[i], o.l, 'Maoué l’a dit pendant les lanternes.'));
      maj = () => { $('plq').innerHTML = plq(); };
      bas.style.height = 'auto'; bas.classList.add('trans'); bas.innerHTML = `<div class="jeu"><div id="plq" class="n${li.length}">${plq()}</div><div class="cons">${n + 1} sur 3. Que demande-t-elle ? ${t.ok.length > 1 ? 'Deux gestes, dans l’ordre.' : 'Un seul geste.'}</div><div class="gr g3">${AC.map(x => `<button class="but" data-k="${x[0]}" data-ic="${x[2]}">${x[1]}</button>`).join('')}</div></div>`; poseIcones(bas); let i = 0, e = 0;
      await attend(bas, async b => { if (!b.dataset.k || i >= t.ok.length) return; if (b.dataset.k === t.ok[i]) { b.classList.add('juste'); Son.joue(['braise', 'pierre', 'eau'].includes(b.dataset.k) ? 'eau' : 'roseau', i * 4); vibre(10); i++; e = 0; bas.querySelectorAll('.aide').forEach(x => x.classList.remove('aide')); if (i === t.ok.length) { await dodo(600); return 1; } } else { fautes++; e++; rate(b); Sc.secoue = 5; if (e > 1) bas.querySelector(`[data-k=${t.ok[i]}]`).classList.add('aide'); } });
    } maj = null; bas.style.height = ''; bas.classList.remove('trans'); pose('maoue', 'repos'); return { fautes };
  };
  J.lettre = async o => {
    const li = o.lignes.map(f => L.gen(f, o.l)), T = o.trous.map(t => L.reel ? { ...t, part: 'm', choix: t.reel, v: null } : { ...t, v: null }), juste = t => { const g = li[t.i][t.j].g; return t.part === 'm' ? g : t.part === 'f' ? g[0] : g.slice(1); }; let sel = 0, es = 0; bulle.hidden = true;
    const vis = () => li.map((k, i) => k.map((t, j) => { const q = T.find(x => x.i === i && x.j === j); return !q ? t : { ...t, g: q.v ? (q.part === 'm' ? q.v : q.part === 'f' ? q.v + t.g.slice(1) : t.g[0] + q.v) : null, q }; }));
    const des = () => { const V = vis(); bas.innerHTML = `<div class="jeu"><div class="tab B">${V.map(k => `<div class="lig">${k.map((t, j) => t.q ? `<button class="g trou ${T[sel] === t.q ? 'sel' : ''}" data-t="${T.indexOf(t.q)}">${t.g ? dess(t.g, o.l, t.m) : `<svg viewBox="-16 -28 132 150"><path d="${L.reel ? '' : L.chemin(li[t.q.i][t.q.j].g, o.l, t.q.part === 'f' ? 'r' : 'f')}${t.m.map(m => L.marque(m, o.l)).join('')}"/></svg>`}<small>${t.g && hyp(o.l)(t.g) ? esc(L.SENS[hyp(o.l)(t.g)].fr) : '?'}</small></button>` : mot(t, o.l)).join('')}</div>`).join('')}</div><div class="cons">${T[sel].part === 'm' ? 'L’eau a mangé ce mot. Lequel était-ce ?' : T[sel].part === 'f' ? 'Quelle petite boucle manque-t-il ?' : 'Quel grand trait manque-t-il ?'}</div><div class="rang ${o.l}">${T[sel].choix.map(c => `<button class="but" data-c="${c}" style="padding:0;display:grid;place-items:center"><span style="display:block;width:44px">${L.reel ? dess(c, o.l) : part(T[sel].part === 'f' ? c + 'e' : 'P' + c, o.l, T[sel].part)}</span></button>`).join('')}</div><button class="but plein b" data-a="ok" ${T.every(t => t.v) ? '' : 'disabled'}>Relire la lettre</button></div>`; bas.querySelectorAll('.g').forEach(g => g.style.animation = 'none'); };
    bas.style.height = 'auto'; bas.classList.add('trans'); maj = des; des();
    await attend(bas, b => { const d = b.dataset; if (d.t !== undefined && d.t !== '') { sel = +d.t; des(); } else if (d.c) { T[sel].v = d.c; Son.joue('tap', 2, .7); const n = T.findIndex(t => !t.v); if (n >= 0) sel = n; des(); } else if (d.a) { const bad = T.filter(t => t.v !== juste(t)); if (!bad.length) { Son.joue('encre'); return 1; } es++; sel = T.indexOf(bad[0]); if (es > 1) bad[0].choix = bad[0].choix.filter((c, i, a) => a.length <= 2 || c === juste(bad[0]) || c !== bad[0].v); bad.forEach(t => t.v = null); des(); rate(bas.querySelector('.tab')); bas.querySelector('.cons').textContent = (L.reel ? 'Ça ne va pas avec les taches qui restent. Pense' : 'Les traits ne se rejoignent pas. Pense à ce qu’ils demandaient.'); } else if (d.g) fiche(d.g, d.l); });
    maj = null; bas.style.height = ''; bas.classList.remove('trans'); li.forEach((t, i) => note(t, o.l, 'Dans la lettre du sac de Pell, écrite par les gens du marais.')); return { ok: 1, es };
  };
  J.regard = async o => {
    const k = L.gen(o.ligne, o.l), kA = [k[1], k[2], k[0]]; let ok = 1, n = 0; bulle.hidden = true;
    bas.innerHTML = `<div class="jeu"><div class="cons">En haut, la première ligne de la lettre. En dessous, la même, recopiée par quelqu’un du four. Les deux écritures ont un seul signe en commun, et c’est lui qu’on a mal lu. Lequel ?</div><div class="gr"><div class="rang"><div class="B sup">${k.map(t => mot(t, 'B')).join('')}</div></div><div class="rang"><div class="A sup">${kA.map(t => mot(t, 'A')).join('')}</div></div></div></div>`;
    await attend(bas, b => { if (b.dataset.g === 'Pp') { Son.joue('encre'); bas.querySelectorAll('[data-g=Pp]').forEach(x => x.classList.add('juste')); return dodo(900).then(() => 1); } ok = 0; n++; rate(b); if (n > 1) bas.querySelectorAll('[data-g=Pp]').forEach(x => x.classList.add('aide')); }); return { ok };
  };
  J.chant = async o => {
    let fautes = 0; const RO = L.reel ? ['An', 'Am', 'Kf', 'Pp', 'Lf', 'Pf', 'Cp', 'Cc', 'Po'] : [...'pnemfboc'].concat('g'), cle = g => L.reel ? g : g[1];
    for (let n = 0; n < o.tours.length; n++) {
      const ap_ = L.gen(o.tours[n].a, o.l), rp = L.gen(o.tours[n].r, o.l), mis = rp.map(() => null); let i = 0, e = 0; pose('maoue', 'joie'); const a = trouve('maoue'); if (a) a.dit = 2; der = { t: ap_, l: o.l, x: .28 }; phrase(ap_, o.l, .28); ap_.forEach((t, q) => [...t.g.slice(1)].forEach(r => Son.racine(r, 'roseau', q * .45))); note(ap_, o.l, 'Un vers de Maoué, à la harpe.');
      if (L.reel) { bas.style.height = 'auto'; bas.classList.add('trans'); } bas.innerHTML = `<div class="jeu"><div class="cons">Vers ${n + 1} sur 3. Réponds : ${L.reel ? 'à chaque mot, son contraire' : 'même petite boucle, grand trait opposé'}.</div><div class="rang"><div class="sup ${o.l}" id="rep"></div></div><div class="cordes ${o.l} ${L.reel ? 'mots' : ''}">${L.reel ? RO.map(g => `<button data-r="${g}">${dess(g, o.l)}${etiq({ g, m: [] }, o.l)}</button>`).join('') : RO.map(r => `<button data-r="${r}">${part('P' + r, o.l, 'r')}</button>`).join('')}</div><button class="but" data-a="re">Réécouter</button></div>`;
      const des = () => { $('rep').innerHTML = rp.map((t, q) => mis[q] ? mot(mis[q], o.l) : `<span class="g ${q === i ? 'vise' : ''}" style="flex:none;opacity:${q === i ? 1 : .4}">${L.reel ? '<b class="qm">?</b>' : part(t.g, o.l, 'f')}<small></small></span>`).join(''); $('rep').style.justifyContent = 'center'; $('rep').querySelectorAll('.g').forEach(g => { g.style.flex = 'none'; }); }; des(); maj = () => { des(); if (L.reel) bas.querySelectorAll('.cordes [data-r]').forEach(b => { b.querySelector('small').outerHTML = etiq({ g: b.dataset.r, m: [] }, o.l); }); };
      await attend(bas, async b => { const r = b.dataset.r; if (b.dataset.a) { ap_.forEach((t, q) => Son.racine(t.g[1], 'roseau', q * .45)); return; } if (!r) { if (b.dataset.g) fiche(b.dataset.g, b.dataset.l); return; } if (i >= rp.length) return; if (r === cle(rp[i].g)) { mis[i] = rp[i]; Son.racine(L.reel ? r[1] : r, 'corde'); vibre(8); i++; e = 0; bas.querySelectorAll('.cordes .aide').forEach(x => x.classList.remove('aide')); des(); if (i === rp.length) { await dodo(400); ap_.forEach((t, q) => Son.racine(t.g[1], 'roseau', q * .3)); rp.forEach((t, q) => Son.racine(t.g[1], 'corde', q * .3)); note(rp, o.l, 'Ta réponse, à la harpe.'); await dodo(1300); return 1; } } else { fautes++; e++; rate(b); if (e > 1) bas.querySelector(`[data-r="${cle(rp[i].g)}"]`).classList.add('aide'); } });
      pose('maoue', 'repos'); pose('lio', 'joie');
    } maj = null; bas.style.height = ''; bas.classList.remove('trans'); bulle.hidden = true; return { fautes };
  };
  J.forge = async o => {
    let fautes = 0; for (const t of o.tours) {
      bulle.hidden = true; metObjet({ id: 'forge', img: t.img, x: .24, y: .03, s: 1.3 }); let ch = [], e = 0; const RO = [...'efmbocgpn'];
      const des = m => { const g = ch.length === 2 ? 'C' + [...ch].sort((a, b) => 'fegpnocbm'.indexOf(a) - 'fegpnocbm'.indexOf(b)).join('') : ch.length ? 'C' + ch[0] : null; bas.innerHTML = `<div class="jeu"><div class="cons">${m || esc(t.t)}</div><div class="C sup" style="align-self:center;padding:6px 22px"><svg viewBox="${L.reel && ch.length === 2 && !memes(ch, t.g) ? '-16 -28 248 150' : '-16 -28 132 150'}" style="width:${L.reel && ch.length === 2 && !memes(ch, t.g) ? 109 : 58}px;height:66px"><path d="${L.reel ? !ch.length ? '' : ch.length === 2 && memes(ch, t.g) ? L.chemin(t.g, 'C') : L.chemin('P' + ch[0], 'C', 'r') : g ? L.chemin(ch.length === 2 && L.LEX.C[t.g] && memes(ch, t.g) ? t.g : g, 'C') : L.chemin('Ce', 'C', 'f')}"/>${L.reel && ch.length === 2 && !memes(ch, t.g) ? `<path transform="translate(116 0)" d="${L.chemin('P' + ch[1], 'C', 'r')}"/>` : ''}</svg></div><div class="gr C" style="grid-template-columns:repeat(5,1fr)">${RO.map(r => `<button class="but ${ch.includes(r) ? 'juste' : ''} ${e > 2 && t.g.includes(r) ? 'aide' : ''}" data-r="${r}"><span style="width:42px">${part('P' + r, 'C', 'r')}</span></button>`).join('')}</div></div>`; }, memes = (a, g) => [...g.slice(1)].sort().join() === [...a].sort().join(); des();
      await attend(bas, async b => { const r = b.dataset.r; if (!r) return; ch = ch.includes(r) ? ch.filter(x => x !== r) : [...ch, r].slice(-2); Son.racine(r, 'corde'); des(); if (ch.length === 2) { if (memes(ch, t.g)) { Son.joue('encre'); pose('nahe', 'joie'); E.hyp.C[t.g] = L.LEX.C[t.g]; E.encre.C[t.g] = 1; note([{ g: t.g, m: [] }], 'C', 'Un mot que tu as inventé au hameau.'); await dodo(1100); return 1; } fautes++; e++; await dodo(350); const q = ch; ch = []; des(`${L.RACINES[q[0]]} et ${L.RACINES[q[1]]} ? Les enfants se roulent par terre. Essaie autre chose.`); rate(bas.querySelector('.C')); } });
      oteA('forge'); pose('nahe', 'repos');
    } return { fautes };
  };
  J.proces = async o => {
    let sel = [], fautes = 0; bulle.hidden = true; bas.style.height = 'auto'; bas.classList.add('trans'); const T = o.dits.map(d => L.gen(d.f, d.l));
    const des = m => { bas.innerHTML = `<div class="jeu"><div class="cons">${m || 'Deux de ces phrases se contredisent. Lesquelles ?'}</div><div class="defi col" style="gap:5px">${o.dits.map((d, i) => `<button class="dep ${sel.includes(i) ? 'on' : ''} ${fautes > 2 && i === o.paire[0] ? 'aide' : ''}" data-i="${i}"><b>${M.NOM[d.q]}</b><div class="${d.l}">${T[i].map(t => dess(t.g, d.l, t.m)).join('')}</div><span class="fr">${enFr(T[i], d.l)}</span></button>`).join('')}</div></div>`; }; des(); maj = () => des();
    await attend(bas, async b => { const i = +b.dataset.i; if (isNaN(i)) return; sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i].slice(-2); Son.joue('tap', i, .6); des(); if (sel.length === 2) { await dodo(300); if (o.paire.every(p => sel.includes(p))) { Son.joue('encre'); return dodo(500).then(() => 1); } fautes++; sel = []; des('Ces deux-là peuvent être vraies ensemble. Cherche encore.'); rate(bas.querySelector('.defi')); } });
    maj = null; const ob = m => { bas.innerHTML = `<div class="jeu"><div class="cons">${m || 'L’un dit qu’il a crié, l’autre dit que non. Quel objet le prouve ?'}</div><div class="col" style="flex:1;justify-content:center">${o.objets.map(x => `<button class="but" data-o="${x[0]}" data-ic="${x[0]}" style="display:flex;align-items:center;gap:10px;text-align:left;font-weight:500;padding:4px 12px;line-height:1.2">${x[1]}</button>`).join('')}</div></div>`; poseIcones(bas); bas.querySelectorAll('canvas').forEach(c => { c.style.cssText = 'width:52px;height:52px;flex:none'; }); }; ob(); let f2 = 0;
    await attend(bas, b => { if (b.dataset.o === o.cle) { Son.joue('encre'); return 1; } if (b.dataset.o) { f2++; ob('Ça ne prouve pas que Dovan a aidé. Lequel des trois a été touché par les deux hommes ?'); rate(bas.querySelector('.col')); } }); bas.style.height = ''; bas.classList.remove('trans'); return { ok: fautes < 4 && f2 < 2 ? 1 : 0, fautes: fautes + f2 };
  };
  J.nuit = async o => {
    let fautes = 0; bulle.hidden = true; bas.style.height = 'auto'; bas.classList.add('trans'); for (let n = 0; n < o.tours.length; n++) {
      const t = o.tours[n], q = L.gen(t.q, t.l); let e = 0; Son.parle(q, t.l === 'A' ? 'kesh' : 'dovan', t.l); Son.joue('tambour', 0, .5);
      const li = t.o.map(x => L.gen(x[1], x[0])), des = (m, aide) => { bas.innerHTML = `<div class="jeu"><div class="cons">${m || `Un garde, dans le noir. ${t.t || ''}`}</div><div class="ondes">« ${L.dit(q, t.l).replace(/-/g, '‑')} »</div>${aide ? `<div class="rang"><div class="sup ${t.l}">${q.map(x => mot(x, t.l)).join('')}</div></div>` : OPT.chrono ? '<div class="tps" style="animation-duration:32s"></div>' : ''}<div class="col" style="flex:1;justify-content:center">${li.map((k, i) => `<button class="dep" data-i="${i}"><div class="${t.o[i][0]}">${k.map(x => dess(x.g, t.o[i][0], x.m)).join('')}</div><span class="fr">${L.dit(k, t.o[i][0])}<br>${enFr(k, t.o[i][0])}</span></button>`).join('')}</div><button class="but" data-a="re" style="min-height:40px">Réécouter</button></div>`; }; des(); let lent = 0; const tm = OPT.chrono ? setTimeout(() => { if (!lent && $('app').dataset.m === 'jeu') { lent = 1; fautes++; Sc.secoue = 6; Son.joue('faux'); des('Tu as trop attendu. Il s’approche. Réponds !', 1); } }, 32000) : 0;
      await attend(bas, async b => { if (b.dataset.a) { Son.parle(q, t.l === 'A' ? 'kesh' : 'dovan', t.l); return; } const i = +b.dataset.i; if (isNaN(i)) return; Son.parle(li[i], 'nahe', t.o[i][0]); if (i === t.ok) { b.classList.add('juste'); await dodo(700); return 1; } fautes++; e++; Sc.secoue = 6; const mau = t.o[i][0] !== t.l; rate(b); await dodo(250); lent = 1; des(mau ? L.reel ? `Il s’arrête net : ce n’était pas sa langue. Au four, « moi » se dit « ${L.sonne('Pb', 'A')} ». Au marais, « ${L.sonne('Pb', 'B')} ».` : 'Il s’arrête net : ce n’était pas son accent. Ceux du four disent « ra, do, ka ». Ceux du marais disent « la, zo, ga ».' : 'Il grogne. Il attendait autre chose.', 1); }); clearTimeout(tm);
      if (n < o.tours.length - 1) { texte('<p>Le garde s’éloigne en bâillant. Tu avances.</p>', ''); await dodo(1100); }
    } bas.style.height = ''; bas.classList.remove('trans'); return { fautes };
  };

  const ANC = { Son, vibre, lire: () => lire(CLE + '-anc'), ecris: v => { try { localStorage.setItem(CLE + '-anc', JSON.stringify(v)); } catch (e) { } } };
  /* un vrai objet ancien trouve dans le sac de Pell */
  const regarde = o => new Promise(f => { volet.hidden = false; volet.classList.add('plein', 'anc'); $('vin').scrollTop = 0; let ok = 0; surFerme = () => f(ok); Anciennes.objet($('vin'), ANC, o, () => { ok = 1; fermeVolet(); }); });
  /* ------------------------------------------------------------------ pages a encrer */
  async function page(lst) {
    const l = lst[0], G_ = lst.slice(1).filter(g => vuL(g, l)); let es = 0, msg = 'Quatre signes. Si tu penses les avoir tous compris, passe la page à l’encre.'; bulle.hidden = true;
    const des = bad => { const prs = G_.filter(g => estPerso(hyp(l)(g))); bas.innerHTML = `<div class="jeu"><div class="cons">${prs.length ? `« ${esc(L.SENS[hyp(l)(prs[0])].fr)} » est un mot à toi. Le carnet ne peut pas le vérifier. Pour passer cette page à l’encre, donne à ce signe un mot de la liste.` : msg}</div><div class="rang ${l}" style="flex:1;align-items:center;justify-content:center"><div class="sup ${l}">${G_.map(g => g.length > 1 ? mot({ g, m: [] }, l) : `<button class="g ${encre(g, l) ? 'enc' : ''}" data-g="${g}" data-l="${l}">${dess(g, l)}${etiq({ g, m: [] }, l)}</button>`).join('')}</div></div><div class="rang"><button class="but" data-a="tard">Plus tard</button><button class="but plein ${l.toLowerCase()}" data-a="encre" ${G_.every(g => hyp(l)(g)) && !prs.length ? '' : 'disabled'}>Passer à l’encre</button></div></div>`; bas.querySelectorAll('.jeu .g').forEach(b => { b.style.flex = '1'; b.style.animation = 'none'; const s = b.querySelector('svg'); s.style.width = '66px'; s.style.height = '75px'; b.querySelector('small').style.height = '30px'; if (bad && bad.includes(b.dataset.g) || prs.includes(b.dataset.g)) b.classList.add('aide'); }); }; des(); maj = () => des();
    const r = await attend(bas, async b => { const d = b.dataset; if (d.g) return void fiche(d.g, d.l); if (d.a === 'tard') return 0; if (d.a === 'encre') { const bad = G_.filter(g => hyp(l)(g) !== L.LEX[l][g]); if (!bad.length) { G_.forEach(g => { E.hyp[l][g] = L.LEX[l][g]; E.encre[l][g] = 1; }); Son.joue('encre'); vibre([15, 40, 15]); msg = 'Tout est juste. Ces quatre-là sont acquis.'; des(); bas.querySelectorAll('[data-a]').forEach(x => x.disabled = true); await dodo(1300); return 1; } es++; E.aide++; msg = es === 1 ? 'Il y a au moins une erreur sur cette page.' : es === 2 ? `${G_.length - bad.length} sur ${G_.length} sont justes. Relis où tu les as vus.` : 'Les signes entourés sont faux.'; des(es > 2 && bad); rate(bas.querySelector('.rang')); } }); maj = null; sauve(); return r;
  }
  const pageFaite = p => p.slice(1).filter(g => vuL(g, p[0])).every(g => encre(g, p[0]));
  async function camp(o) {
    const moi = tour;
    for (; ;) {
      Son.etat.m = 'camp'; bulle.hidden = true; const libres = o.pages.map((p, i) => [p, i]).filter(([p]) => !pageFaite(p) && p.slice(1).some(g => vuL(g, p[0]))), faites = o.pages.length - libres.length;
      bas.innerHTML = `<div class="jeu"><div class="cons">${o.n ? 'Il est encore tôt.' : 'Le feu a fini par prendre. Que fais-tu de ta soirée ?'}</div><div class="col" style="flex:1;justify-content:center">${libres.length ? `<button class="but plein" data-a="page:${libres[0][1]}">Passer une page à l’encre (${faites} sur ${o.pages.length})</button>` : ''}<div class="rang">${o.amis.map(q => `<button class="but" data-a="parle:${q}">Parler avec ${M.NOM[q]}</button>`).join('')}</div>${o.objet ? `<button class="but" data-a="objet">Fouiller dans le sac : ${o.objet[2]}</button>` : ''}<div class="rang"><button class="but" data-a="carnet">Relire le carnet</button><button class="but" data-a="dort">Dormir</button></div></div></div>`;
      const a = await attend(bas, b => { Son.joue('tap'); return b.dataset.a; }); if (moi !== tour) return a; if (a === 'carnet') { carnet(); continue; } if (a === 'objet') { if (await regarde(o.objet)) return a; continue; }
      if (a.startsWith('page:')) { const r = await page(o.pages[+a.slice(5)]); if (!r) { o.n++; if (libres.length > 1) o.pages.push(o.pages.splice(+a.slice(5), 1)[0]); continue; } }
      return a;
    }
  }

  /* ------------------------------------------------------------------ execution des demandes */
  function note(t, l, n) { const k = l + t.map(x => x.g + x.m.join('')).join(); if (E.vus.some(v => v.k === k && v.n === n)) return; E.vus.push({ k, l, t, n }); if (E.vus.length > 400) E.vus.splice(40, 1); }
  function metObjet(o) { let a = trouve(o.id); if (!a) { a = { id: o.id, p: 0, x: o.x, y: o.y || 0, al: 0, pop: 1, dit: 0, tp: 0 }; Sc.A.push(a); } a.img = o.img; a.tx = o.x; a.ty = o.y || 0; a.s = o.s || 1; a.ta = 1; trie(); }
  function oteA(id) { const a = trouve(id); if (a) { a.ta = 0; a.id = '_' + id; } }
  const instant = {
    perso: async o => { await G.charge(o.id); let a = trouve(o.id); if (!a) { a = { id: o.id, ch: o.id, p: 1, x: rapide ? o.x : o.x < .5 ? o.x - .42 : o.x + .42, y: 0, ty: 0, al: 0, pop: 0, dit: 0, tp: 0, pas: 0, ma: 0, m1: 0, m2: 0, ph: o.x * 9, q: new Float32Array(POSES.repos), v: new Float32Array(11) }; Sc.A.push(a); a.pose = ''; } a.tx = o.x; a.ty = 0; a.s = o.s; if (a.pose !== o.pose) { a.pose = o.pose; a.tp = 0; } a.ta = 1; a.sens = o.x < .5 ? 1 : -1; trie(); },
    obj: metObjet, ote: o => oteA(o.id), va: o => { const a = trouve(o.id); if (a) { if (o.x !== undefined) a.tx = o.x; if (o.y !== undefined) a.ty = o.y; if (!a.p) a.pop = .6; } }, pose: o => pose(o.id, o.pose),
    sac: o => { $('sac').innerHTML = o.inv ? Object.keys(o.inv).filter(k => o.inv[k]).map(k => `<i data-ic="${k}">${o.inv[k]}</i>`).join('') : ''; poseIcones($('sac')); }, son: () => Son.joue('encre', -5, .6), fx: o => { Sc.feu = 1; Son.joue('feu', -4, 1); Sc.secoue = 9; },
  };
  const demande = {
    narr: async o => { bulle.hidden = true; der = null; texte(`<p>${esc(o.t)}</p>`); await touche(); },
    titre: async o => { if (rapide) return; bas.innerHTML = ''; const c = $('cartel'); c.children[0].textContent = o.t; c.children[1].textContent = o.s || ''; c.classList.add('on'); Son.joue('tambour', 2, .35); await Promise.race([dodo(2300), touche()]); attente = null; c.classList.remove('on'); },
    dit: async o => {
      const t = L.gen(o.f, o.l), a = trouve(o.qui); if (a) { pose(o.qui, o.pose || 'repos'); a.dit = .35 * t.length + .3; } if (o.pose === 'colere') Sc.secoue = 3;
      if (!o.flou) note(t, o.l, o.n); else note(t, o.l, `${M.NOM[o.qui]} te l’a dit.`);
      der = { t, l: o.l, x: a ? a.tx : .5 }; phrase(t, o.l, der.x); Son.parle(t, o.qui, o.l); texte(`<p class="vu">${esc(o.n)}</p><p class="fr lec">« ${enFr(t, o.l)} »</p>`); bas.querySelector('.txt').style.animation = 'none'; await touche();
    },
    note: async o => { const b = bulle.querySelector(`[data-g="${o.g}"]`); if (hyp(o.l)(o.g) && o.g !== 'Kef') return; texte(`<p>${esc(o.t)}</p><p class="dim">Tu pourras changer d’avis quand tu veux.</p>`, 'Plus tard'); if (b) b.classList.add('vise'); await new Promise(r => { surNote = g => { if (g === o.g) { surNote = null; attente = null; r(); } }; touche().then(() => { surNote = null; r(); }); }); if (bulle.querySelector('.vise')) bulle.querySelector('.vise').classList.remove('vise'); },
    geste: async o => { bas.innerHTML = `<div class="jeu"><div class="cons">${esc(o.t)}</div>${der ? `<p class="fr lec" style="margin:0">« ${enFr(der.t, der.l)} »</p>` : ''}<div class="rang" style="flex:1;align-items:center"><button class="but" data-a="oui">Hocher la tête</button><button class="but" data-a="non">Secouer la tête</button></div></div>`; return attend(bas, b => b.dataset.a); },
    choix: async o => { bas.innerHTML = `<div class="jeu"><div class="cons">${esc(o.t)}</div><div class="col" style="flex:1;justify-content:center">${o.o.map(x => `<button class="but" data-a="${x[0]}">${esc(x[1])}</button>`).join('')}</div></div>`; return attend(bas, b => b.dataset.a); },
    touche: async o => { texte(`<p class="cons" style="font-size:20px">${esc(o.t)}</p>${der ? `<p class="fr lec">« ${enFr(der.t, der.l)} »</p>` : ''}`, ''); o.ids.forEach(i => { const a = trouve(i); if (a) a.vise = 1; }); const T = $('tap'); const r = await new Promise(f => { const h = e => { const q = T.getBoundingClientRect(), x = (e.clientX - q.left) / mW, y = e.clientY - q.top; if (y > hS || y < 120) return; let m = null, d = .24; for (const i of o.ids) { const a = trouve(i); if (a && Math.abs(a.x - x) < d) { d = Math.abs(a.x - x); m = i; } } if (m) { T.removeEventListener('pointerdown', h); f(m); } }; T.addEventListener('pointerdown', h); Sc.choisit = i => { T.removeEventListener('pointerdown', h); f(i); }; }); Sc.A.forEach(a => a.vise = 0); Son.joue('tap', 5); vibre(8); return r; },
    compose: async o => { if (o.src) { const l0 = o.l === 'A' ? 'B' : 'A', t = L.gen(o.src, l0); der = { t, l: l0, x: der ? der.x : .5 }; phrase(t, l0, null); bulle.querySelectorAll('.g').forEach(g => g.style.animation = 'none'); } else if (!o.libre && !der) bulle.hidden = true; const r = await composer(o); bulle.hidden = true; der = null; if (r) { E.dits = E.dits || []; E.dits.push({ t: r, l: o.l, a: o.a }); if (E.dits.length > 80) E.dits.shift(); const a = trouve(o.a); if (a) a.dit = 0; } return r; },
    jeu: o => J[o.type](o), camp, fin: o => ecranFin(o),
  };
  const REP = { geste: 1, choix: 1, touche: 1, compose: 1, jeu: 1, camp: 1 };
  async function ecranFin(o) {
    if (!FINS.includes(o.id)) { FINS.push(o.id); ecrire(CLE + '-fins', FINS); } const K = connus().filter(g => g.length > 1), en = Object.values(E.encre).reduce((s, x) => s + Object.keys(x).length, 0), tr = E.faits.nTrad || 0, fi = E.faits.nFid || 0, men = E.reg.filter(r => r.k === 'doux'); E.fini = 1; bulle.hidden = true; sauve();
    bas.innerHTML = `<div class="jeu" style="overflow-y:auto"><h2 style="font-size:30px">${esc(o.t)}</h2><div class="cons" style="font-weight:500">${K.length} signes rencontrés, ${en} vérifiés. ${tr ? `${fi} traduction${fi > 1 ? 's' : ''} fidèle${fi > 1 ? 's' : ''} sur ${tr}. ` : ''}${men.length ? `${men.length} phrase${men.length > 1 ? 's' : ''} adoucie${men.length > 1 ? 's' : ''}, ${men.filter(r => r.su).length} découverte${men.filter(r => r.su).length > 1 ? 's' : ''}.` : 'Tu as tout traduit sans rien changer.'}</div>${E.vrai ? '<p style="margin:0">Presque tous les mots de cette partie ont existé. En sumérien, « vieux » et « mort » s’écrivaient vraiment avec le même signe. Dans le carnet, touche un signe vérifié pour lire son vrai sens.</p>' : ''}<div class="cons">Fins vues : ${FINS.length} sur 7</div><div class="col" style="margin-top:auto"><button class="but plein" data-a="jours">Revenir à un matin précédent</button><button class="but" data-a="titre">Accueil</button></div></div>`;
    const a = await attend(bas, b => b.dataset.a); titre(); if (a === 'jours') jours(); await new Promise(() => { });
  }

  /* ------------------------------------------------------------------ boucle de l'histoire et sauvegarde */
  const CHAMPS = ['A', 'B', 'tension', 'reg', 'faits', 'i'], photo = () => JSON.parse(JSON.stringify(Object.fromEntries(CHAMPS.map(k => [k, E[k]]))));
  async function lance() {
    const moi = ++tour; finRelire(); inscrit(); app.dataset.m = 'jeu'; taille(); bas.classList.remove('haut', 'trans'); delete app.dataset.c; bas.style.height = ''; fermeVolet(); attente = null; maj = null; surNote = null; $('sac').innerHTML = '';
    while (E.i < S.LISTE.length) {
      const [id, fn, jour] = S.LISTE[E.i]; let rejeu = null;
      if (E.base && E.base.i === E.i && E.ans) { const b = JSON.parse(JSON.stringify(E.base)); CHAMPS.forEach(k => E[k] = b[k]); rejeu = E.ans.slice(); }
      else { E.base = photo(); E.ans = []; E.jours = E.jours || {}; if (!E.jours[jour]) E.jours[jour] = photo(); sauve(); }
      fil = (E.fil0 || []).slice(); vif = 0; lieu = ''; const g = fn(E, id); rapide = !!(rejeu && rejeu.length); let r = g.next(), n = 0;
      while (!r.done) {
        const o = r.value; if (moi !== tour) return; let a;
        if (o.k === 'titre') lieu = o.t; if (o.k === 'narr') suit({ n: o.t }); else if (o.k === 'dit') suit({ q: M.NOM[o.qui], t: L.gen(o.f, o.l), l: o.l, n: o.n });
        if (demande[o.k]) { vif = o.k === 'narr' || o.k === 'dit' ? 1 : 0; muet = o.k === 'jeu' && o.type === 'nuit' ? 1 : 0; app.dataset.rv = !rapide && REP[o.k] && o.k !== 'touche' && relisible() ? 1 : 0; }
        if (o.k === 'decor') await decor(o); else if (instant[o.k]) await instant[o.k](o);
        else if (rapide && REP[o.k]) { a = rejeu[n++]; if (n >= rejeu.length) rapide = false; }
        else if (rapide) { if (o.k === 'dit') { pose(o.qui, o.pose || 'repos'); note(L.gen(o.f, o.l), o.l, o.flou ? `${M.NOM[o.qui]} te l’a dit.` : o.n); } }
        else { a = await demande[o.k](o); if (moi !== tour) return; if (REP[o.k]) { E.ans.push(a === undefined ? null : a); sauve(); } }
        if (o.k === 'compose' && a) suit({ q: `toi, à ${M.NOM[o.a]}`, t: a, l: o.l }); else if (o.k === 'choix') { const c = o.o.find(x => x[0] === a); if (c) suit({ q: 'toi', n: `${o.t} ${c[1]}.` }); }
        Son.etat.a = E.A / 100; Son.etat.b = E.B / 100; Son.etat.t = E.tension / 100; if (moi !== tour) return; r = g.next(a);
      }
      E.fil0 = fil.slice(-40); E.i++; E.base = null; E.ans = null; sauve();
    }
  }
  function titre() { tour++; finRelire(); attente = null; app.dataset.m = 'titre'; taille(); bulle.hidden = true; fermeVolet(); E = lire(CLE); inscrit(); const enc = E && E.v === 1; $('go').textContent = enc && !E.fini ? 'Continuer' : 'Commencer'; $('bJours').hidden = !(enc && E.jours && Object.keys(E.jours).length); rapide = false; const T = tour; decor({ id: 'titre' }); }
  const JN = { 1: 'Premier jour : Orda, le marché', 2: 'Deuxième jour : le bateau, les lanternes', 3: 'Troisième jour : la table, la lettre', 4: 'Quatrième jour : la harpe, le hameau', 5: 'Cinquième jour : l’accusation, la nuit', 6: 'Dernier matin : le milieu du pont' };
  function jours() { volet.hidden = false; $('vin').innerHTML = `<h2>Revenir à un matin</h2><p>Tu gardes ton carnet. Tout ce qui s’est passé depuis ce matin-là est effacé.</p><div class="col">${Object.keys(E.jours).map(j => `<button class="but" data-j="${j}">${JN[j]}</button>`).join('')}<button class="but" data-j="0">Tout recommencer, avec un carnet vide</button></div><p class="dim">Fins vues : ${FINS.length} sur 7${FINS.length ? ' (' + FINS.map(f => S.FINS[f][0]).join(', ') + ')' : ''}</p>`; $('vin').onclick = e => { const b = e.target.closest('[data-j]'); if (!b) return; const j = +b.dataset.j; if (!j) { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Toucher encore pour tout effacer'; return; } return nouvelle(); } else { const p = JSON.parse(JSON.stringify(E.jours[j])); CHAMPS.forEach(k => E[k] = p[k]); for (const k in E.jours) if (+k > j) delete E.jours[k]; E.base = E.ans = null; E.fini = 0; E.fil0 = []; } sauve(); Son.init(); lance(); }; }
  function reglages(enJeu) { volet.hidden = false; const d = () => { $('vin').innerHTML = `<h2>${enJeu ? 'Pause' : 'Réglages'}</h2><div class="col"><button class="but" data-r="son">Sons : ${OPT.son ? 'oui' : 'non'}</button><button class="but" data-r="mus">Musique : ${OPT.mus ? 'oui' : 'non'}</button><button class="but" data-r="chrono">Temps limité la nuit : ${OPT.chrono ? 'oui' : 'non'}</button>${enJeu ? '<button class="but" data-r="acc">Accueil (la partie est sauvegardée)</button>' : ''}</div><p>Touche un signe pour noter sa traduction : écris un mot, ou choisis-le dans la liste. Les phrases s’affichent avec tes traductions, même quand elles sont fausses. Quand tu composes, appuie longtemps sur un signe pour revoir où tu l’as rencontré.</p><p class="dim">« Aide » et « Un indice » finissent toujours par donner la réponse.</p>`; }; d(); $('vin').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = b.dataset.r; if (r === 'acc') return titre(); OPT[r] = OPT[r] ? 0 : 1; ecrire(CLE + '-opt', OPT); Son.set(OPT.son, OPT.mus); d(); }; }
  $('go').onclick = () => { Son.init(); Son.set(OPT.son, OPT.mus); Son.joue('tap'); if (!E || E.v !== 1 || E.fini) return nouvelle(); lance(); };
  /* une partie neuve : langues inventees ou langues disparues */
  function nouvelle() {
    volet.hidden = false; const ex = (v, T) => { L.reel = v; const h = T.map(([g, l]) => `<span class="${l} sup">${dess(g, l)}</span>`).join(''); L.reel = !!(E && E.vrai); return h; };
    $('vin').innerHTML = `<h2>Nouvelle partie</h2><p>Dans quelles langues veux-tu jouer ? L’histoire est la même.</p><button class="chx" data-n="0"><span class="exs">${ex(false, [['Ce', 'A'], ['Pg', 'A'], ['Ce', 'B'], ['Pg', 'B']])}</span><b>Deux langues inventées</b><span>Les signes suivent des règles simples. Pour une première partie, prends celle-ci.</span></button><button class="chx" data-n="1"><span class="exs vr">${ex(true, [['Ce', 'A'], ['Pg', 'A'], ['Ce', 'B'], ['Pg', 'B']])}</span><b>Deux langues disparues</b><span>Le four écrit en sumérien, le marais en égyptien, avec de vrais mots. Plus difficile. Les phrases sont simplifiées.</span></button>`; $('vin').scrollTop = 0;
    $('vin').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; E = M.neuf(); if (+b.dataset.n) E.vrai = 1; sauve(); Son.joue('tap'); lance(); };
  }
  $('bJours').onclick = () => { Son.init(); jours(); }; $('bAnc').onclick = () => { Son.init(); Son.set(OPT.son, OPT.mus); Son.joue('tap'); volet.hidden = false; volet.classList.add('plein', 'anc'); Anciennes.ouvre($('vin'), ANC); }; $('bReg').onclick = () => { Son.init(); reglages(); }; $('bMenu').onclick = () => { Son.joue('tap'); reglages(1); };
  window.goBack = () => { if (saisie) { finSaisie(); return true; } if (!$('fiche').hidden) { fermeFiche(); return true; } if (!rv.hidden && volet.hidden) { finRelire(); return true; } if (!volet.hidden) { if (volet.classList.contains('anc') && Anciennes.retour()) return true; fermeVolet(); return true; } if (app.dataset.m === 'jeu') { titre(); return true; } return false; };
  document.addEventListener('visibilitychange', () => { Son.pause(document.hidden); if (document.hidden) sauve(); }); addEventListener('contextmenu', e => e.preventDefault());
  /* resolution : si l'appareil ne tient pas la cadence, on allege une fois pour toutes */
  let nI = 0, tI = 0; function veille() { const t = performance.now(); if (tI && !document.hidden) { const f = (fIdx - nI) / (t - tI) * 1000; if (f > 5 && f < 42 && G.V.q > .6) { G.V.q -= .15; taille(); } } nI = fIdx; tI = t; } setInterval(veille, 4000);
  function taille() { if (app.style.height) return; mesure(); G.size(); } addEventListener('resize', taille);
  setTimeout(() => Mots.cherche('eau'), 400);                        // prepare l'index hors du jeu
  (async () => { OPT = { ...OPT, ...(lire(CLE + '-opt') || {}) }; FINS = lire(CLE + '-fins') || []; taille(); const im = new Image(); im.src = IMAGES.objets; await im.decode(); icone.im = im; requestAnimationFrame(image); titre(); app.dataset.pret = 1; })();
  return { get E() { return E; }, set E(v) { E = v; }, Sc, lance, titre, sauve, avance, L, M, S, carnet, fiche, get rapide() { return rapide; }, pas: image, mesure: () => fIdx };
})();
