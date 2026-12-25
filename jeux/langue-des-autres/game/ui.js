'use strict';
/* Conducteur : affiche les demandes des scenes, tient le carnet, sauvegarde. */
const Jeu = (() => {
  const L = Langue, M = Monde, S = Scenes, $ = i => document.getElementById(i), app = $('app'), bas = $('bas'), bulle = $('bulle'), CLE = 'langue-autres-1', F = M.F;
  let E = null, OPT = { son: 1, mus: 1, chrono: 1 }, FINS = [], tour = 0, rapide = false, der = null, attente = null, occupe = 0;
  const lire = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const sauve = () => { if (E) ecrire(CLE, E); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const vibre = n => { if (OPT.son && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { } };

  /* ------------------------------------------------------------------ hypotheses du joueur */
  const ORD = { A: ['A', 'B', 'C'], B: ['B', 'A', 'C'], C: ['C', 'B', 'A'] };
  const hyp = l => g => { for (const m of ORD[l]) { const h = E.hyp[m][g]; if (h) return h; } return null; };
  function devine(g) { const f = E.part[g[0]], r = [...g.slice(1)].map(x => E.part[x]); if (g.length < 2 || !f && !r.some(Boolean)) return ''; return (f ? L.FORMES[f] : '…') + ' · ' + r.map(x => x ? L.RACINES[x] : '…').join('+'); }
  const vuL = (g, l) => E.vus.some(v => v.l === l && v.t.some(t => t.g === g || t.m.includes(g)));
  const encre = (g, l) => !!E.encre[l][g];
  /* signes rencontres, ranges par forme */
  function connus() { const s = new Set(); for (const v of E.vus) for (const t of v.t) { s.add(t.g); t.m.forEach(m => s.add(m)); } return [...s]; }
  const RG = 'PCAKL', RR = 'boefmgpcn', cleT = g => g.length < 2 ? 99 : RG.indexOf(g[0]) * 12 + RR.indexOf(g[1]) + g.length * .1;

  /* ------------------------------------------------------------------ dessin des signes */
  const dess = (g, l, m = [], c = '') => `<svg class="${c}" viewBox="-16 -28 132 150"><path d="${L.chemin(g, l)}${m.map(x => L.marque(x, l)).join('')}"/></svg>`;
  const part = (g, l, p) => `<svg viewBox="-16 -28 132 150"><path d="${L.chemin(g, l, p)}"/></svg>`;
  const VB = { '!': '-14 86 128 34', '-': '-26 34 34 34', '+': '92 34 34 34', '?': '24 -30 52 40', '~': '12 -28 76 36', '>': '28 94 44 32', 2: '26 -30 46 40', 3: '18 -30 62 40', '=': '0 4 100 92' }, icoM = (m, l) => `<svg viewBox="${VB[m]}"><path d="${L.chemin(m, l)}"/></svg>`;
  function etiq(t, l) {
    const h = hyp(l)(t.g), mm = t.m.map(m => { const s = hyp(l)(m); return s ? L.SENS[s].fr : '?'; }), d = !h && devine(t.g);
    return `<small class="${h ? '' : d ? 'dev' : 'inc'}">${esc(h ? L.SENS[h].fr : d || '?')}${mm.length ? '<br>' + esc(mm.join(', ')) : ''}</small>`;
  }
  const mot = (t, l, i = 0, x = '') => `<button class="g ${encre(t.g, l) ? 'enc' : ''} ${x}" data-g="${t.g}" data-l="${l}" data-i="${i}" style="animation-delay:${i * 70}ms">${dess(t.g, l, t.m)}${etiq(t, l)}</button>`;
  const enFr = (toks, l) => { const s = L.francais(toks, l, hyp(l)); return /[a-zà-ÿ]/i.test(s) ? esc(s).replace(/▢/g, '<u>…</u>') : '<u>…</u>'; };

  /* ------------------------------------------------------------------ mise en scene */
  const Sc = { dec: 'camp', amb: null, A: [], t: 0, L: 0, fx: [], secoue: 0, lum: 0, cible: 1 }, AMB = {
    jour: [[1.12, 1.1, 1.02], [.05, .05, 0]], soir: [[.92, .80, .92], [.45, .2, 0]], nuit: [[.36, .40, .66], [1.1, .7, .3]], cendre: [[.78, .70, .72], [.2, .1, 0]] };
  const TEINTE = { foyer: [1, .86, .78], rite: [.60, .74, .92], nuit: [.52, .56, .82], conseil: [.95, .88, .92], camp: [.98, .90, .92], pont: [1, .92, .9], hameau: [.97, .97, 1], chant: [1, .93, .9], marche: [1.04, 1.02, .97] };
  const ENF = { tam: 1.32, lio: 1.36 }, trouve = id => Sc.A.find(a => a.id === id);
  const P = []; for (let i = 0; i < 70; i++) P.push({ on: 0, x: 0, y: 0, vx: 0, vy: 0, v: 0, d: 1, t: 0, s: 1 });
  function grain(t, x, y, vx, vy, d, s) { const p = P.find(q => !q.on); if (p) { p.on = 1; p.t = t; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.v = 0; p.d = d; p.s = s; } }
  let mW = 360, hS = 470, pied = 416, y0 = 0, bH = 520, dern = 0, saut = 0, pret = false;
  function mesure() { mW = app.clientWidth; const H = app.clientHeight; bH = mW * 1040 / 720 * 1.06; const hb = Math.max(Math.min(338, H * .5), H - bH + 24, H * .41) | 0; app.style.setProperty('--hb', hb + 'px'); hS = H - hb; pied = Math.min(.81 * bH, hS - 36); y0 = pied - .81 * bH; G.V.W = mW; }
  const MX = [0, 0, 0], LX = [0, 0, 0]; let fIdx = 0;
  function image(t) {
    requestAnimationFrame(image); const dt = Math.min(.05, (t - dern) / 1000); if (document.hidden || G.lost) { dern = t; return; }
    // ambiance lente : sur un ecran a 120 Hz, une image sur deux suffit tant que rien ne bouge vite
    if (dt < .0105 && !Sc.vite && !(++saut & 1)) return; dern = t; Sc.t += dt; if (!volet.hidden && volet.classList.contains('plein')) return;
    const T = Sc.t, W = mW, am = AMB[Sc.amb], te = TEINTE[Sc.dec] || TEINTE.camp, vac = 1 + .035 * Math.sin(T * 9.1) * Math.sin(T * 5.3); Sc.vite = 0; Sc.L += (Sc.cible - Sc.L) * Math.min(1, dt * 5);
    for (let i = 0; i < 3; i++) { MX[i] = am ? am[0][i] : 1; LX[i] = (am ? am[1][i] : .08) * vac; }
    Sc.secoue *= .9; const ox = Sc.secoue > .3 ? Math.sin(T * 70) * Sc.secoue : 0;
    G.fond('d_' + Sc.dec, MX, LX, Sc.L, ox - W * .03, y0, W * 1.06, bH);
    const k = W * .306, O = PLANCHES.objets, u = W / 360, lm = Sc.L, r = te[0] * MX[0] * lm, g = te[1] * MX[1] * lm, b = te[2] * MX[2] * lm;
    if (Sc.dec === 'hameau') for (let i = 0; i < 5; i++) { const q = (T * .13 + i * .2) % 1; const a = Math.sin(q * 3.14) * .28 * lm; G.spr('objets', O.fumee, W * (.32 + .09 * i) + Math.sin(T + i) * 6, pied - 20 * u - q * 170 * u, (34 + q * 46) * u, (34 + q * 60) * u, 0, G.rgba(a, a, a, a)); }
    if (Sc.dec === 'foyer') { const a = .34 * vac * lm; G.spr('objets', O.halo, W * .5, y0 + bH * .69, 150 * u * vac, 95 * u * vac, 0, G.rgba(a, a * .48, a * .16, 0)); if (Math.random() < dt * 5) grain(0, W * (.45 + .1 * Math.random()), y0 + bH * .69, (Math.random() - .5) * 14, -38 - 30 * Math.random(), 2.6, 1.3); }
    if (Sc.dec === 'rite' || Sc.dec === 'nuit') { if (Math.random() < dt * 1.6) grain(1, W * Math.random(), y0 + bH * (.55 + .2 * Math.random()), (Math.random() - .5) * 9, -6, 4, 1.4); }
    if (Sc.dec === 'chant' || Sc.dec === 'pont' || Sc.dec === 'marche' || Sc.dec === 'camp' && Sc.amb !== 'nuit') { if (Math.random() < dt * 1.2) grain(2, -8, y0 + bH * (.2 + .5 * Math.random()), 12 + 14 * Math.random(), 4, 9, 1.2); }
    if (Sc.feu) { Sc.vite = 1; for (let i = 0; i < 2; i++) grain(0, W * (.55 + .45 * Math.random()), pied - 20 + 40 * Math.random(), (Math.random() - .5) * 20, -90 * Math.random() - 30, 1.5, 3.4); const a = .5 * vac * lm; G.spr('objets', O.halo, W * .78, pied - 30, 170 * u, 170 * u, 0, G.rgba(a, a * .4, a * .1, 0)); }
    for (let i = 0; i < Sc.A.length; i++) {
      const a = Sc.A[i], m = Math.min(1, dt * 7); const dx = a.tx - a.x, dy = a.ty - a.y; if (Math.abs(dx) + Math.abs(dy) > .002) Sc.vite = 1; a.x += dx * m; a.y += dy * m; a.al += (a.ta - a.al) * Math.min(1, dt * 8); a.pop *= Math.exp(-dt * 11); if (a.pop > .02) Sc.vite = 1; a.dit = Math.max(0, a.dit - dt);
      if (a.ta === 0 && a.al < .02) { Sc.A.splice(i--, 1); continue; }
      const al = a.al, x = a.x * W + ox, y = pied - a.y * W + (a.p ? -a.rec * u : 30 * u);
      const oa = .42 * al; G.spr('objets', O.ombre, x, y - 2 * u, (a.p ? 44 : 34) * u * a.s, (a.p ? 11 : 8) * u, 0, G.rgba(0, 0, 0, oa));
      if (a.vise) { Sc.vite = 1; const q = (.5 + .5 * Math.sin(T * 5)) * .55 + .3; G.spr('objets', O.halo, x, y - (a.p ? 70 : 18) * u, (a.p ? 86 : 52) * u, (a.p ? 120 : 46) * u, 0, G.rgba(q * .9, q * .62, q * .3, 0)); }
      if (a.p) { const R = PLANCHES[a.ch][a.pose], s = k * a.s, res = Math.sin(T * 1.7 + a.ph), pa = a.dit > 0 ? Math.sin(T * 17) * .016 : 0; G.spr(a.ch, R, x + (a.pose === 'colere' ? Math.sin(T * 31) * .7 : 0), y + (1 - al) * 14, s * (1 + a.pop * .10), s * (1 + res * .006 - a.pop * .12 + pa), res * .006 + (a.pose === 'peine' ? .02 : 0) * a.sens, G.rgba(r * al, g * al, b * al, al)); }
      else { const R = O[a.img], s = 118 * u * a.s, fl = a.img === 'lanterne' || a.img === 'torche' || a.img === 'braise'; if (R) G.spr('objets', R, x, y - Math.abs(Math.sin(a.pop * 3)) * 9, s, s * (1 + a.pop * .1), 0, fl ? G.rgba(al * lm, al * lm * (a.img === 'lanterne' ? .82 : .97), al * lm * (a.img === 'lanterne' ? .58 : .95), al) : G.rgba(r * al, g * al, b * al, al)); if (fl) { const q = .5 * vac * al * lm; G.spr('objets', O.halo, x, y - (a.img === 'torche' ? 46 : 18) * u, 62 * u * vac, 62 * u * vac, 0, G.rgba(q, q * .5, q * .18, 0)); } }
    }
    for (const p of P) if (p.on) { p.v += dt; if (p.v > p.d) { p.on = 0; continue; } p.x += p.vx * dt + Math.sin(T * 3 + p.d * 9) * .15; p.y += p.vy * dt; const q = Math.sin(p.v / p.d * 3.14) * lm * (p.t === 2 ? .5 : .9); G.spr('objets', O.point, p.x, p.y, p.s * u * 1.6, p.s * u * 1.6, 0, p.t === 0 ? G.rgba(q, q * .5, q * .12, 0) : p.t === 1 ? G.rgba(q * .5, q * .95, q * .6, 0) : G.rgba(q, q * .9, q * .7, 0)); }
    G.flush(); if (!(++fIdx & 3)) Son.tick();
  }
  function trie() { Sc.A.sort((a, b) => (a.fixe ? 0 : a.p ? 1 : 2) - (b.fixe ? 0 : b.p ? 1 : 2) || a.s - b.s); }
  function pose(id, p) { const a = trouve(id); if (a && a.pose !== p) { a.pose = p; a.pop = 1; } }
  async function decor(o) {
    const noms = ['objets', 'd_' + o.id, ...(o.avec || [])]; $('noir').classList.remove('off'); if (!rapide) await dodo(380); else await dodo(0);
    Sc.A.length = 0; Sc.feu = 0; bulle.hidden = true; P.forEach(p => p.on = 0); await Promise.all(noms.map(G.charge)); G.garde([...noms]); Sc.dec = o.id; Sc.amb = o.amb || null; Son.etat.m = o.id; if (o.id === 'camp' && E && app.dataset.m === 'jeu') campObjets();
    $('noir').classList.add('off');
  }
  function campObjets() { if (E.i < 2) return; const aj = (img, x, y, s) => Sc.A.push({ id: img, img, p: 0, x, y, tx: x, ty: y, s, al: 1, ta: 1, pop: 0, dit: 0, fixe: 1 }); aj('tente', .16, .30, .72); if (E.A >= 42) aj('k1', .36, .20, .5); if (E.A >= 54) aj('k2', .06, .24, .62); if (E.A >= 66) aj('k3', .30, .34, .5); if (E.B >= 42) aj('i1', .82, .28, .72); if (E.B >= 54) aj('i2', .97, .24, .6); if (E.B >= 66) aj('i3', .68, .40, .5); }
  const dodo = ms => new Promise(r => setTimeout(r, ms));
  const icone = (n, s = 56) => { const c = document.createElement('canvas'), r = PLANCHES.objets[n]; c.width = c.height = s * 2; const im = icone.im; if (im && r) { const w = (r[6] - r[4]) * 1024, h = (r[7] - r[5]) * 1024, k = s * 2 / Math.max(w, h); c.getContext('2d').drawImage(im, r[4] * 1024, r[5] * 1024, w, h, (s * 2 - w * k) / 2, (s * 2 - h * k) / 2, w * k, h * k); } return c; };
  const poseIcones = el => el.querySelectorAll('[data-ic]').forEach(e => e.prepend(icone(e.dataset.ic)));

  /* ------------------------------------------------------------------ panneau du bas */
  function touche() { return new Promise(r => { attente = r; occupe = performance.now(); }); }
  function avance() { if (attente && performance.now() - occupe > 220) { const f = attente; attente = null; f(); } }
  $('tap').addEventListener('pointerdown', avance);
  bas.addEventListener('click', e => { if (!e.target.closest('button')) avance(); });
  function texte(h, suite = 'Toucher pour continuer') { bas.innerHTML = `<div class="txt">${h}</div>${suite ? `<div class="suite">${suite}</div>` : ''}`; }
  function phrase(toks, l, x = .5, cl = '') { bulle.hidden = false; bulle.innerHTML = `<div class="l ${l} ${toks.length > 5 ? 'long' : ''} ${cl}">${toks.map((t, i) => mot(t, l, i) + (t.g === '=' ? '<i class="saut"></i>' : '')).join('')}</div>${x === null ? '' : `<div class="q" style="margin-left:${Math.max(8, Math.min(mW - 40, x * mW - 16))}px"></div>`}`; }
  bulle.addEventListener('click', e => { const g = e.target.closest('.g'); if (g) fiche(g.dataset.g, g.dataset.l, g.dataset.i); });
  function rafraichit() { if (der && !bulle.hidden) { phrase(der.t, der.l, der.x); bulle.querySelectorAll('.g').forEach(g => g.style.animation = 'none'); const f = bas.querySelector('.fr.lec'); if (f) f.innerHTML = '« ' + enFr(der.t, der.l) + ' »'; } if (maj) maj(); }
  let maj = null;

  /* ------------------------------------------------------------------ fiche d'un signe */
  let surNote = null, voile = null;
  function fiche(g, l, idx) {
    const f = $('fiche'), el = $('fin_'); if (!voile) { voile = document.createElement('div'); voile.id = 'voile'; app.insertBefore(voile, f); voile.addEventListener('pointerdown', () => fermeFiche()); } voile.hidden = false; f.hidden = false; Son.joue('tap', 0, .5);
    const mk = L.isMark(g), langs = ['A', 'B', 'C'].filter(m => vuL(g, m)); if (!langs.includes(l)) langs.push(l);
    const cas = E.vus.filter(v => v.t.some(t => t.g === g || t.m.includes(g))); const h = hyp(l)(g), enc = encre(g, l), ind = E.ind && E.ind[l + g] || 0;
    let CH = Object.keys(L.SENS).filter(s => (L.SENS[s].cat === 'M') === mk); const vrai = L.LEX[l][g];
    if (ind) { const n = [0, 5, 2, 1][Math.min(3, ind)], s = CH.filter(x => x !== vrai); let q = g.charCodeAt(0) * 7 + g.charCodeAt(g.length - 1) * 13; const t = []; while (t.length < n - 1) { q = (q * 31 + 17) % 9973; const x = s[q % s.length]; if (!t.includes(x)) t.push(x); } CH = CH.filter(x => x === vrai || t.includes(x)); }
    const pris = {}; for (const k in E.hyp[l]) if (k !== g) pris[E.hyp[l][k]] = 1; const her = h && !E.hyp[l][g];
    const NL = { A: 'chez les gens des terrasses', B: 'chez les gens des roseaux', C: 'au hameau' };
    el.innerHTML = `<div class="big ${l}">${dess(mk ? 'Ab' : g, l, mk ? [g] : [], mk ? 'mk' : '')}<div><b>${h ? esc(L.SENS[h].fr) : '…'}</b><span>« ${L.sonne(g, l)} », ${NL[l]}${her ? '<br>Repris de l’autre parler. À vérifier ?' : ''}${enc ? '<br>Encré : tu en es sûr.' : ''}</span></div></div>
      ${langs.length > 1 ? `<div class="ong" style="margin-top:8px">${langs.map(m => `<button data-lg="${m}" class="${m === l ? 'on' : ''}">${{ A: 'Terrasses', B: 'Roseaux', C: 'Hameau' }[m]}</button>`).join('')}</div>` : ''}
      ${enc ? '' : `<p class="cons" style="margin:10px 0 0">Que veut-il dire ?</p><div class="chips">${CH.map(s => `<button data-s="${s}" class="${s === h ? 'on' : pris[s] ? 'pris' : ''}">${esc(L.SENS[s].fr)}</button>`).join('')}</div><div class="rang"><button class="but" data-a="ind" ${ind > 2 ? 'disabled' : ''}>${['Un indice', 'Un autre indice', 'Donne-moi la réponse', 'Plus d’indice'][ind]}</button><button class="but" data-a="eff" ${E.hyp[l][g] ? '' : 'disabled'}>Effacer</button></div>`}
      <h3 style="font-size:23px;margin:16px 0 4px">Là où tu l’as vu</h3>${cas.slice(-7).reverse().map(v => `<div class="cas"><div class="li ${v.l}">${v.t.map(t => dess(t.g, v.l, t.m, t.g === g || t.m.includes(g) ? 'ici' : '')).join('')}</div>${esc(v.n || '')}</div>`).join('') || '<p class="dim">Nulle part encore.</p>'}<button class="but" style="width:100%;margin-top:8px" data-a="ok">Fermer</button>`;
    el.scrollTop = 0; el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.lg) return fiche(g, b.dataset.lg); if (b.dataset.a === 'ok') return fermeFiche();
      if (b.dataset.a === 'ind') { E.ind = E.ind || {}; E.ind[l + g] = ind + 1; E.aide++; sauve(); return fiche(g, l); }
      if (b.dataset.a === 'eff') { delete E.hyp[l][g]; sauve(); fiche(g, l); return rafraichit(); }
      if (b.dataset.s) { E.hyp[l][g] = b.dataset.s; Son.joue('craie', 0, .8); vibre(8); sauve(); fermeFiche(); rafraichit(); partsPretes(); if (surNote) surNote(g); }
    };
  }
  function fermeFiche() { $('fiche').hidden = true; if (voile) voile.hidden = true; }
  function partsPretes() { if (!E.faits.formes && Object.keys(E.hyp.A).filter(g => g.length > 1).length >= 6) { E.faits.formes = 1; $('bCar').classList.add('neuf'); } }

  /* ------------------------------------------------------------------ carnet */
  const volet = $('volet'); let ong = 'signes', cl = 'A';
  function carnet() {
    if (!E) return; volet.hidden = false; volet.classList.add('plein'); $('bCar').classList.remove('neuf'); const el = $('vin'), K = connus(), LS = ['A', 'B', 'C'].filter(l => E.vus.some(v => v.l === l)); if (!LS.includes(cl)) cl = LS[0] || 'A';
    const T = [['signes', 'Signes'], ['formes', 'Formes'], ['dits', 'Ce que tu as dit'], ['etat', 'Les rives']]; let h = `<h2>Carnet</h2><div class="ong">${T.map(t => `<button data-o="${t[0]}" class="${t[0] === ong ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`;
    if (ong === 'signes') {
      h += LS.length > 1 ? `<div class="ong">${LS.map(l => `<button data-cl="${l}" class="${l === cl ? 'on' : ''}">${{ A: 'Terrasses', B: 'Roseaux', C: 'Hameau' }[l]}</button>`).join('')}</div>` : '';
      const V = K.filter(g => vuL(g, cl)), nb = V.filter(g => encre(g, cl)).length; h += `<p class="dim">${V.length} signes rencontrés, ${nb} encrés. Touche un signe pour revoir où tu l’as vu.</p>`;
      for (const f of RG) { const G_ = V.filter(g => g[0] === f && g.length > 1).sort((a, b) => cleT(a) - cleT(b)); if (G_.length) h += `<div class="fam ${cl}"><div class="g">${part(f + 'e', cl, 'f')}<small>${E.part[f] ? esc(L.FORMES[E.part[f]]) : ''}</small></div><div>${G_.map(g => mot({ g, m: [] }, cl)).join('')}</div></div>`; }
      const Mk = V.filter(g => g.length < 2); if (Mk.length) h += `<div class="fam ${cl}"><div></div><div>${Mk.map(g => `<button class="g ${encre(g, cl) ? 'enc' : ''}" data-g="${g}" data-l="${cl}">${dess(g, cl)}${etiq({ g, m: [] }, cl)}</button>`).join('')}</div></div>`;
    } else if (ong === 'formes') {
      h += '<p>Les signes sont faits de morceaux. Donne un sens à un morceau, et le carnet devinera les signes que tu n’as pas encore compris.</p>'; const ro = new Set(), fo = new Set(); K.forEach(g => { if (g.length > 1) { fo.add(g[0]); [...g.slice(1)].forEach(r => ro.add(r)); } });
      const un = (k, D, svg) => `<div class="fam ${cl}"><div class="g">${svg}</div><div class="chips" style="margin:0">${Object.keys(D).map(s => `<button data-pk="${k}" data-ps="${s}" class="${E.part[k] === s ? 'on' : ''}">${D[s]}</button>`).join('')}</div></div>`;
      h += [...RG].filter(f => fo.has(f)).map(f => un(f, L.FORMES, part(f + 'e', cl, 'f'))).join('') + [...RR].filter(r => ro.has(r)).map(r => un(r, L.RACINES, part('P' + r, cl, 'r'))).join('');
    } else if (ong === 'dits') h += (E.dits || []).slice().reverse().map(d => `<div class="cas"><div class="li ${d.l}">${d.t.map(t => dess(t.g, d.l, t.m, 'ici')).join('')}</div><span class="fr" style="font-size:17px">« ${enFr(d.t, d.l)} »</span> <span class="dim">à ${M.NOM[d.a]}</span></div>`).join('') || '<p class="dim">Rien encore. Cela viendra vite.</p>';
    else { const r = E.reg.filter(x => x.k === 'doux').length; h += `<div class="jau A">Terrasses<i style="--v:${E.A / 100}"></i></div><div class="jau B">Roseaux<i style="--v:${E.B / 100}"></i></div><div class="jau" style="color:var(--r)">Tension<i style="--v:${E.tension / 100}"></i></div><p>${E.A > 62 ? 'Aux terrasses, on te garde une place près du feu.' : E.A > 40 ? 'Aux terrasses, on te salue du menton.' : 'Aux terrasses, on se tait quand tu passes.'}</p><p>${E.B > 62 ? 'Aux roseaux, on t’a donné un surnom.' : E.B > 40 ? 'Aux roseaux, on te laisse monter dans les barques.' : 'Aux roseaux, on retire l’échelle.'}</p>${r ? `<p>Tu as adouci ou changé ${r} phrase${r > 1 ? 's' : ''}. ${E.reg.some(x => x.su) ? 'Certaines sont remontées à la surface.' : 'Personne ne le sait. Pour l’instant.'}</p>` : ''}`; }
    el.innerHTML = h; el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, st = el.scrollTop;
      if (d.o) { ong = d.o; carnet(); el.scrollTop = 0; } else if (d.cl) { cl = d.cl; carnet(); } else if (d.g) { maj = maj && maj.c ? maj : Object.assign(() => { const s = el.scrollTop; if (!volet.hidden) { carnet(); el.scrollTop = s; } if (maj.a) maj.a(); }, { c: 1, a: maj }); fiche(d.g, d.l); }
      else if (d.pk) { if (E.part[d.pk] === d.ps) delete E.part[d.pk]; else E.part[d.pk] = d.ps; Son.joue('craie', 0, .7); sauve(); carnet(); el.scrollTop = st; rafraichit(); }
    };
  }
  function fermeVolet() { volet.hidden = true; volet.classList.remove('plein'); if (maj && maj.c) { maj = maj.a; if (maj) maj(); } fermeFiche(); }
  $('fermer').onclick = () => { Son.joue('tap'); fermeVolet(); }; $('bCar').onclick = () => { Son.joue('tap', 3, .6); carnet(); };

  /* ------------------------------------------------------------------ composer une phrase */
  const ORDRE = { A: 'Aux terrasses : qui, quoi, à qui, puis le geste.', B: 'Aux roseaux : le geste d’abord, puis qui, quoi, à qui.', C: 'Au hameau : qui, le geste, quoi, à qui.' };
  function composer(o) {
    return new Promise(fini => {
      const l = o.l, ph = []; let aide = 0, fant = null; const a = trouve(o.a); if (a) a.vise = 0;
      const K = connus().filter(g => g !== '=').sort((x, y) => cleT(x) - cleT(y)), sig = K.filter(g => g.length > 1), mk = K.filter(g => g.length < 2), ech = connus().includes('=');
      bas.classList.add('haut'); bas.innerHTML = `<div id="comp"><div class="cons">${esc(o.t)}</div><div id="phr" class="${l}"></div><div id="ap"></div><div id="mq" class="${l}">${mk.map(m => `<button data-m="${m}">${icoM(m, l)}<span></span></button>`).join('')}${ech ? `<button data-m="=">${icoM('=', l)}<span></span></button>` : ''}</div><div id="pal" class="${l}"></div><div class="rang"><button class="but" data-a="tais">${o.libre ? 'Au revoir' : 'Se taire'}</button><button class="but" data-a="aide">Aide</button><button class="but plein ${l.toLowerCase()}" data-a="dire" disabled>Dire</button></div></div>`;
      const phr = $('phr'), ap = $('ap'), pal = $('pal'), dire = bas.querySelector('[data-a=dire]');
      pal.innerHTML = sig.map(g => mot({ g, m: [] }, l, 0, vuL(g, l) ? '' : 'loin')).join('');
      const montre = () => { phr.className = l + (ph.length > 7 ? ' n7' : ''); phr.innerHTML = ph.length ? ph.map((t, i) => mot(t, l, i)).join('') : fant ? fant.map(t => `<span class="g f">${part(t.g === '=' ? 'Ae' : t.g, l, 'f')}</span>`).join('') : '<span class="vide">Touche des signes pour former ta phrase</span>'; phr.querySelectorAll('.g').forEach((g, i) => { if (i < ph.length - 1) g.style.animation = 'none'; else g.style.animationDelay = '0ms'; }); ap.innerHTML = ph.length ? '« ' + enFr(ph, l) + ' »' : ''; dire.disabled = !ph.length; bas.querySelectorAll('#mq button').forEach(b => { const h = hyp(l)(b.dataset.m); b.lastChild.textContent = h ? L.SENS[h].fr : '?'; b.classList.toggle('on', ph.some(t => t.m.includes(b.dataset.m))); }); };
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
          if (aide === 1) ap.innerHTML = `<span class="dim">${ORDRE[l]}</span>`; else if (aide === 2 && ex) { ph.length = 0; fant = ex; montre(); ap.innerHTML = '<span class="dim">Une phrase possible aurait ces formes.</span>'; } else if (ex) { ph.length = 0; ex.forEach(t => ph.push({ g: t.g, m: [...t.m] })); montre(); } Son.joue('tap', 7, .5);
        }
        else if (d.a === 'tais') sort(null); else if (d.a === 'dire' && ph.length) { Son.parle(ph, 'nahe', l); sort(ph); }
      };
      bas.addEventListener('click', cli); function sort(r) { bas.classList.remove('haut'); bas.removeEventListener('click', cli); maj = null; clearTimeout(tp); fini(r); } montre();
    });
  }

  /* ------------------------------------------------------------------ mini-jeux */
  const J = {}, attend = (el, f) => new Promise(r => { let pris = 0; const h = async e => { const b = e.target.closest('button'); if (!b || b.disabled || pris) return; pris = 1; let x; try { x = await f(b); } finally { pris = 0; } if (x !== undefined) { el.removeEventListener('click', h); r(x); } }; el.addEventListener('click', h); }), rate = b => { b.classList.remove('faux'); void b.offsetWidth; b.classList.add('faux'); Son.joue('faux'); vibre(30); };
  J.rite = async o => {
    let fautes = 0; const AC = [['braise', 'La lanterne à l’eau', 'lanterne'], ['pierre', 'La pierre à l’eau', 'pierre'], ['eau', 'Le bol à l’eau', 'eau'], ['voir', 'Regarder le courant', 'barque'], ['dire', 'Parler', 'parole'], ['taire', 'Se taire', 'brume']];
    for (let n = 0; n < o.tours.length; n++) {
      const t = o.tours[n], li = t.f.map(f => L.gen(f, o.l)); pose('maoue', 'toi'); const a = trouve('maoue'); if (a) a.dit = 1.4; bulle.hidden = false; bulle.innerHTML = li.map(k => `<div class="l ${o.l} ${li.length > 2 ? 'pt' : ''}">${k.map((x, i) => mot(x, o.l, i)).join('')}</div>`).join(''); Son.parle(li.flat(), 'maoue', o.l); der = null; t.f.forEach((f, i) => note(li[i], o.l, 'Pendant le rite des lanternes.'));
      maj = () => { if (!bulle.hidden) bulle.innerHTML = li.map(k => `<div class="l ${o.l} ${li.length > 2 ? 'pt' : ''}" >${k.map(x => mot(x, o.l, 0)).join('')}</div>`).join(''); };
      bas.innerHTML = `<div class="jeu"><div class="cons">${n + 1} sur 3. ${t.ok.length > 1 ? 'Deux gestes, dans l’ordre.' : 'Un geste.'}</div><div class="gr g3">${AC.map(x => `<button class="but" data-k="${x[0]}" data-ic="${x[2]}">${x[1]}</button>`).join('')}</div></div>`; poseIcones(bas); let i = 0, e = 0;
      await attend(bas, async b => { if (!b.dataset.k || i >= t.ok.length) return; if (b.dataset.k === t.ok[i]) { b.classList.add('juste'); Son.joue(['braise', 'pierre', 'eau'].includes(b.dataset.k) ? 'eau' : 'roseau', i * 4); vibre(10); grainEau(); i++; e = 0; bas.querySelectorAll('.aide').forEach(x => x.classList.remove('aide')); if (i === t.ok.length) { await dodo(600); return 1; } } else { fautes++; e++; rate(b); Sc.secoue = 5; if (e > 1) bas.querySelector(`[data-k=${t.ok[i]}]`).classList.add('aide'); } });
    } maj = null; bulle.hidden = true; pose('maoue', 'repos'); return { fautes };
  };
  function grainEau() { for (let i = 0; i < 12; i++) grain(1, mW * (.4 + .2 * Math.random()), pied - 40, (Math.random() - .5) * 60, -30 - 40 * Math.random(), 1.4, 1.6); }
  J.lettre = async o => {
    const li = o.lignes.map(f => L.gen(f, o.l)), T = o.trous.map(t => ({ ...t, v: null })); let sel = 0, es = 0; bulle.hidden = true;
    const vis = () => li.map((k, i) => k.map((t, j) => { const q = T.find(x => x.i === i && x.j === j); return !q ? t : { ...t, g: q.v ? (q.part === 'f' ? q.v + t.g.slice(1) : t.g[0] + q.v) : null, q }; }));
    const des = () => { const V = vis(); bas.innerHTML = `<div class="jeu"><div class="tab">${V.map(k => `<div class="lig">${k.map((t, j) => t.q ? `<button class="g trou ${T[sel] === t.q ? 'sel' : ''}" data-t="${T.indexOf(t.q)}">${t.g ? dess(t.g, o.l, t.m) : `<svg viewBox="-16 -28 132 150"><path d="${L.chemin(li[t.q.i][t.q.j].g, o.l, t.q.part === 'f' ? 'r' : 'f')}${t.m.map(m => L.marque(m, o.l)).join('')}"/></svg>`}<small>${t.g && hyp(o.l)(t.g) ? esc(L.SENS[hyp(o.l)(t.g)].fr) : '?'}</small></button>` : mot(t, o.l)).join('')}</div>`).join('')}</div><div class="cons">${T[sel].part === 'f' ? 'Quelle forme entourait cette racine ?' : 'Quelle racine était dans cette forme ?'}</div><div class="rang ${o.l}">${T[sel].choix.map(c => `<button class="but" data-c="${c}" style="padding:0;display:grid;place-items:center"><span style="display:block;width:44px">${part(T[sel].part === 'f' ? c + 'e' : 'P' + c, o.l, T[sel].part)}</span></button>`).join('')}</div><button class="but plein b" data-a="ok" ${T.every(t => t.v) ? '' : 'disabled'}>Recoller les morceaux</button></div>`; bas.querySelectorAll('.g').forEach(g => g.style.animation = 'none'); };
    bas.style.height = 'auto'; bas.classList.add('trans'); maj = des; des();
    await attend(bas, b => { const d = b.dataset; if (d.t !== undefined && d.t !== '') { sel = +d.t; des(); } else if (d.c) { T[sel].v = d.c; Son.joue('tap', 2, .7); const n = T.findIndex(t => !t.v); if (n >= 0) sel = n; des(); } else if (d.a) { const bad = T.filter(t => { const g = li[t.i][t.j].g; return t.v !== (t.part === 'f' ? g[0] : g.slice(1)); }); if (!bad.length) { Son.joue('encre'); return 1; } es++; sel = T.indexOf(bad[0]); if (es > 1) bad[0].choix = bad[0].choix.filter((c, i, a) => a.length <= 2 || c === (bad[0].part === 'f' ? li[bad[0].i][bad[0].j].g[0] : li[bad[0].i][bad[0].j].g.slice(1)) || c !== bad[0].v); bad.forEach(t => t.v = null); des(); rate(bas.querySelector('.tab')); bas.querySelector('.cons').textContent = 'Les bords ne se rejoignent pas ici. Que dirait une lettre de prière ?'; } else if (d.g) fiche(d.g, d.l); });
    maj = null; bas.style.height = ''; bas.classList.remove('trans'); li.forEach((t, i) => note(t, o.l, 'Dans la lettre mouillée, envoyée par les gens de l’eau.')); return { ok: 1, es };
  };
  J.regard = async o => {
    const k = L.gen(o.ligne, o.l), kA = [k[1], k[2], k[0]]; let ok = 1, n = 0; bulle.hidden = true;
    bas.innerHTML = `<div class="jeu"><div class="cons">La même ligne, à gauche de la main d’Ilvé, à droite telle qu’Orda l’a lue. Un des trois signes n’a pas le même sens pour elles. Lequel ?</div><div class="gr"><div class="rang"><div class="B" style="display:flex;justify-content:center">${k.map(t => mot(t, 'B')).join('')}</div></div><div class="rang"><div class="A" style="display:flex;justify-content:center">${kA.map(t => mot(t, 'A')).join('')}</div></div></div></div>`;
    await attend(bas, b => { if (b.dataset.g === 'Pp') { Son.joue('encre'); bas.querySelectorAll('[data-g=Pp]').forEach(x => x.classList.add('juste')); return dodo(900).then(() => 1); } ok = 0; n++; rate(b); if (n > 1) bas.querySelectorAll('[data-g=Pp]').forEach(x => x.classList.add('aide')); }); return { ok };
  };
  J.chant = async o => {
    let fautes = 0; const RO = [...'pnemfboc'].concat('g');
    for (let n = 0; n < o.tours.length; n++) {
      const ap_ = L.gen(o.tours[n].a, o.l), rp = L.gen(o.tours[n].r, o.l), mis = rp.map(() => null); let i = 0, e = 0; pose('maoue', 'joie'); const a = trouve('maoue'); if (a) a.dit = 2; der = { t: ap_, l: o.l, x: .28 }; phrase(ap_, o.l, .28); ap_.forEach((t, q) => [...t.g.slice(1)].forEach(r => Son.racine(r, 'roseau', q * .45))); note(ap_, o.l, 'Un vers du chant à deux bords.');
      bas.innerHTML = `<div class="jeu"><div class="cons">Vers ${n + 1} sur 3. Réponds sur l’autre bord.</div><div class="rang ${o.l}" id="rep"></div><div class="cordes ${o.l}">${RO.map(r => `<button data-r="${r}">${part('P' + r, o.l, 'r')}</button>`).join('')}</div><button class="but" data-a="re">Réécouter</button></div>`;
      const des = () => { $('rep').innerHTML = rp.map((t, q) => mis[q] ? mot(mis[q], o.l) : `<span class="g ${q === i ? 'vise' : ''}" style="flex:none;opacity:${q === i ? 1 : .4}">${part(t.g, o.l, 'f')}<small></small></span>`).join(''); $('rep').style.justifyContent = 'center'; $('rep').querySelectorAll('.g').forEach(g => { g.style.flex = 'none'; }); }; des(); maj = () => { des(); };
      await attend(bas, async b => { const r = b.dataset.r; if (b.dataset.a) { ap_.forEach((t, q) => Son.racine(t.g[1], 'roseau', q * .45)); return; } if (!r) { if (b.dataset.g) fiche(b.dataset.g, b.dataset.l); return; } if (i >= rp.length) return; if (r === rp[i].g[1]) { mis[i] = rp[i]; Son.racine(r, 'corde'); vibre(8); i++; e = 0; bas.querySelectorAll('.cordes .aide').forEach(x => x.classList.remove('aide')); des(); if (i === rp.length) { await dodo(400); ap_.forEach((t, q) => Son.racine(t.g[1], 'roseau', q * .3)); rp.forEach((t, q) => Son.racine(t.g[1], 'corde', q * .3)); note(rp, o.l, 'Ta réponse, dans le chant à deux bords.'); await dodo(1300); return 1; } } else { fautes++; e++; rate(b); if (e > 1) bas.querySelector(`[data-r="${rp[i].g[1]}"]`).classList.add('aide'); } });
      pose('maoue', 'repos'); pose('lio', 'joie');
    } maj = null; bulle.hidden = true; return { fautes };
  };
  J.forge = async o => {
    let fautes = 0; for (const t of o.tours) {
      bulle.hidden = true; metObjet({ id: 'forge', img: t.img, x: .24, y: .03, s: 1.3 }); let ch = [], e = 0; const RO = [...'efmbocgpn'];
      const des = m => { const g = ch.length === 2 ? 'C' + [...ch].sort((a, b) => 'fegpnocbm'.indexOf(a) - 'fegpnocbm'.indexOf(b)).join('') : ch.length ? 'C' + ch[0] : null; bas.innerHTML = `<div class="jeu"><div class="cons">${m || esc(t.t)}</div><div class="C" style="display:flex;justify-content:center;height:66px"><svg viewBox="-16 -28 132 150" style="width:66px"><path d="${g ? L.chemin(ch.length === 2 && L.LEX.C[t.g] && memes(ch, t.g) ? t.g : g, 'C') : L.chemin('Ce', 'C', 'f')}"/></svg></div><div class="gr C" style="grid-template-columns:repeat(5,1fr)">${RO.map(r => `<button class="but ${ch.includes(r) ? 'juste' : ''} ${e > 2 && t.g.includes(r) ? 'aide' : ''}" data-r="${r}"><span style="width:42px">${part('P' + r, 'C', 'r')}</span></button>`).join('')}</div></div>`; }, memes = (a, g) => [...g.slice(1)].sort().join() === [...a].sort().join(); des();
      await attend(bas, async b => { const r = b.dataset.r; if (!r) return; ch = ch.includes(r) ? ch.filter(x => x !== r) : [...ch, r].slice(-2); Son.racine(r, 'corde'); des(); if (ch.length === 2) { if (memes(ch, t.g)) { Son.joue('encre'); pose('nahe', 'joie'); E.hyp.C[t.g] = L.LEX.C[t.g]; E.encre.C[t.g] = 1; note([{ g: t.g, m: [] }], 'C', 'Un mot que tu as fabriqué au hameau.'); await dodo(1100); return 1; } fautes++; e++; await dodo(350); const q = ch; ch = []; des(`${L.RACINES[q[0]]} et ${L.RACINES[q[1]]} ? Les enfants se tordent de rire. Encore.`); rate(bas.querySelector('.C')); } });
      oteA('forge'); pose('nahe', 'repos');
    } return { fautes };
  };
  J.proces = async o => {
    let sel = [], fautes = 0; bulle.hidden = true; const T = o.dits.map(d => L.gen(d.f, d.l));
    const des = m => { bas.innerHTML = `<div class="jeu"><div class="cons">${m || 'Deux de ces paroles ne peuvent pas être vraies ensemble. Lesquelles ?'}</div><div class="defi col" style="gap:5px">${o.dits.map((d, i) => `<button class="dep ${sel.includes(i) ? 'on' : ''} ${fautes > 2 && i === o.paire[0] ? 'aide' : ''}" data-i="${i}"><b>${M.NOM[d.q]}</b><div class="${d.l}">${T[i].map(t => dess(t.g, d.l, t.m)).join('')}</div><span class="fr">${enFr(T[i], d.l)}</span></button>`).join('')}</div></div>`; }; des(); maj = () => des();
    await attend(bas, async b => { const i = +b.dataset.i; if (isNaN(i)) return; sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i].slice(-2); Son.joue('tap', i, .6); des(); if (sel.length === 2) { await dodo(300); if (o.paire.every(p => sel.includes(p))) { Son.joue('encre'); return dodo(500).then(() => 1); } fautes++; sel = []; des('Non, ces deux-là peuvent être vraies toutes les deux. Cherche encore.'); rate(bas.querySelector('.defi')); } });
    maj = null; const ob = m => { bas.innerHTML = `<div class="jeu"><div class="cons">${m || 'Quelqu’un dit qu’il a parlé, l’autre jure que non. Quel objet tranche ?'}</div><div class="col" style="flex:1;justify-content:center">${o.objets.map(x => `<button class="but" data-o="${x[0]}" data-ic="${x[0]}" style="display:flex;align-items:center;gap:10px;text-align:left;font-weight:500;padding:4px 12px;line-height:1.2">${x[1]}</button>`).join('')}</div></div>`; poseIcones(bas); bas.querySelectorAll('canvas').forEach(c => { c.style.cssText = 'width:52px;height:52px;flex:none'; }); }; ob(); let f2 = 0;
    await attend(bas, b => { if (b.dataset.o === o.cle) { Son.joue('encre'); return 1; } if (b.dataset.o) { f2++; ob('Cela ne dit pas si Dovan a crié ou non. Regarde les mains, regarde les bouts.'); rate(bas.querySelector('.col')); } }); return { ok: fautes < 4 && f2 < 2 ? 1 : 0, fautes: fautes + f2 };
  };
  J.nuit = async o => {
    let fautes = 0; bulle.hidden = true; bas.style.height = 'auto'; bas.classList.add('trans'); for (let n = 0; n < o.tours.length; n++) {
      const t = o.tours[n], q = L.gen(t.q, t.l); let e = 0; Son.parle(q, t.l === 'A' ? 'kesh' : 'dovan', t.l); Son.joue('tambour', 0, .5);
      const li = t.o.map(x => L.gen(x[1], x[0])), des = (m, aide) => { bas.innerHTML = `<div class="jeu"><div class="cons">${m || `Une voix dans le noir. ${t.t || ''}`}</div><div class="ondes">« ${L.dit(q, t.l).replace(/-/g, '‑')} »</div>${aide ? `<div class="rang ${t.l}" style="justify-content:center">${q.map(x => mot(x, t.l).replace('class="g', 'style="flex:none" class="g')).join('')}</div>` : OPT.chrono ? '<div class="tps" style="animation-duration:32s"></div>' : ''}<div class="col" style="flex:1;justify-content:center">${li.map((k, i) => `<button class="dep" data-i="${i}"><div class="${t.o[i][0]}">${k.map(x => dess(x.g, t.o[i][0], x.m)).join('')}</div><span class="fr">${L.dit(k, t.o[i][0])}<br>${enFr(k, t.o[i][0])}</span></button>`).join('')}</div><button class="but" data-a="re" style="min-height:40px">Réécouter</button></div>`; }; des(); let lent = 0; const tm = OPT.chrono ? setTimeout(() => { if (!lent && $('app').dataset.m === 'jeu') { lent = 1; fautes++; Sc.secoue = 6; Son.joue('faux'); des('Trop long. Des pas approchent. Réponds !', 1); } }, 32000) : 0;
      await attend(bas, async b => { if (b.dataset.a) { Son.parle(q, t.l === 'A' ? 'kesh' : 'dovan', t.l); return; } const i = +b.dataset.i; if (isNaN(i)) return; Son.parle(li[i], 'nahe', t.o[i][0]); if (i === t.ok) { b.classList.add('juste'); await dodo(700); return 1; } fautes++; e++; Sc.secoue = 6; const mau = t.o[i][0] !== t.l; rate(b); await dodo(250); lent = 1; des(mau ? 'Mauvais accent. Écoute : « ra, do, ka » sur les terrasses, « la, zo, ga » dans les roseaux.' : 'Un grognement. Ce n’est pas la bonne réponse.', 1); }); clearTimeout(tm);
      if (n < o.tours.length - 1) { texte('<p>Des pas s’éloignent. Tu avances.</p>', ''); await dodo(1100); }
    } bas.style.height = ''; bas.classList.remove('trans'); return { fautes };
  };

  /* ------------------------------------------------------------------ pages a encrer */
  async function page(lst) {
    const l = lst[0], G_ = lst.slice(1).filter(g => vuL(g, l)); let es = 0, msg = 'Quatre signes. Si tu es sûr de chacun, encre la page.'; bulle.hidden = true;
    const des = bad => { bas.innerHTML = `<div class="jeu"><div class="cons">${msg}</div><div class="rang ${l}" style="flex:1;align-items:center;justify-content:center">${G_.map(g => g.length > 1 ? mot({ g, m: [] }, l) : `<button class="g ${encre(g, l) ? 'enc' : ''}" data-g="${g}" data-l="${l}">${dess(g, l)}${etiq({ g, m: [] }, l)}</button>`).join('')}</div><div class="rang"><button class="but" data-a="tard">Plus tard</button><button class="but plein ${l.toLowerCase()}" data-a="encre" ${G_.every(g => hyp(l)(g)) ? '' : 'disabled'}>Encrer</button></div></div>`; bas.querySelectorAll('.jeu .g').forEach(b => { b.style.flex = '1'; b.style.animation = 'none'; const s = b.querySelector('svg'); s.style.width = '74px'; s.style.height = '84px'; b.querySelector('small').style.fontSize = '17px'; b.querySelector('small').style.height = '40px'; if (bad && bad.includes(b.dataset.g)) b.classList.add('aide'); }); }; des(); maj = () => des();
    const r = await attend(bas, async b => { const d = b.dataset; if (d.g) return void fiche(d.g, d.l); if (d.a === 'tard') return 0; if (d.a === 'encre') { const bad = G_.filter(g => hyp(l)(g) !== L.LEX[l][g]); if (!bad.length) { G_.forEach(g => { E.hyp[l][g] = L.LEX[l][g]; E.encre[l][g] = 1; }); Son.joue('encre'); vibre([15, 40, 15]); msg = 'L’encre prend. Tu ne douteras plus de ceux-là.'; des(); bas.querySelectorAll('[data-a]').forEach(x => x.disabled = true); await dodo(1300); return 1; } es++; E.aide++; msg = es === 1 ? 'L’encre perle et glisse. Quelque chose sonne faux.' : es === 2 ? `${G_.length - bad.length} sur ${G_.length} sont justes. Relis où tu les as vus.` : 'L’encre refuse les signes entourés.'; des(es > 2 && bad); rate(bas.querySelector('.rang')); } }); maj = null; sauve(); return r;
  }
  const pageFaite = p => p.slice(1).filter(g => vuL(g, p[0])).every(g => encre(g, p[0]));
  async function camp(o) {
    for (; ;) {
      Son.etat.m = 'camp'; bulle.hidden = true; const libres = o.pages.map((p, i) => [p, i]).filter(([p]) => !pageFaite(p) && p.slice(1).some(g => vuL(g, p[0]))), faites = o.pages.length - libres.length;
      bas.innerHTML = `<div class="jeu"><div class="cons">${o.n ? 'La nuit avance doucement.' : 'Le feu est allumé. Que fais-tu de ta soirée ?'}</div><div class="col" style="flex:1;justify-content:center">${libres.length ? `<button class="but plein" data-a="page:${libres[0][1]}">Encrer une page (${faites} sur ${o.pages.length})</button>` : ''}<div class="rang">${o.amis.map(q => `<button class="but" data-a="parle:${q}">Parler avec ${M.NOM[q]}</button>`).join('')}</div><div class="rang"><button class="but" data-a="carnet">Relire le carnet</button><button class="but" data-a="dort">Dormir</button></div></div></div>`;
      const a = await attend(bas, b => { Son.joue('tap'); return b.dataset.a; }); if (a === 'carnet') { carnet(); continue; }
      if (a.startsWith('page:')) { const r = await page(o.pages[+a.slice(5)]); if (!r) { o.n++; if (libres.length > 1) o.pages.push(o.pages.splice(+a.slice(5), 1)[0]); continue; } }
      return a;
    }
  }

  /* ------------------------------------------------------------------ execution des demandes */
  function note(t, l, n) { const k = l + t.map(x => x.g + x.m.join('')).join(); if (E.vus.some(v => v.k === k && v.n === n)) return; E.vus.push({ k, l, t, n }); if (E.vus.length > 400) E.vus.splice(40, 1); }
  function metObjet(o) { let a = trouve(o.id); if (!a) { a = { id: o.id, p: 0, x: o.x, y: o.y || 0, al: 0, pop: 1, dit: 0 }; Sc.A.push(a); } a.img = o.img; a.tx = o.x; a.ty = o.y || 0; a.s = o.s || 1; a.ta = 1; trie(); }
  function oteA(id) { const a = trouve(id); if (a) { a.ta = 0; a.id = '_' + id; } }
  const instant = {
    perso: async o => { await G.charge(o.id); let a = trouve(o.id); if (!a) { a = { id: o.id, ch: o.id, p: 1, x: o.x, y: 0, al: 0, pop: 1, dit: 0, ph: o.x * 9 }; Sc.A.push(a); } a.tx = o.x; a.ty = 0; a.s = o.s * (ENF[o.id] || 1); a.pose = o.pose; a.ta = 1; a.sens = o.x < .5 ? 1 : -1; a.rec = o.x < .2 || o.x > .8 ? 10 : 0; trie(); },
    obj: metObjet, ote: o => oteA(o.id), va: o => { const a = trouve(o.id); if (a) { if (o.x !== undefined) a.tx = o.x; if (o.y !== undefined) a.ty = o.y; a.pop = .6; } }, pose: o => pose(o.id, o.pose),
    sac: o => { $('sac').innerHTML = o.inv ? Object.keys(o.inv).filter(k => o.inv[k]).map(k => `<i data-ic="${k}">${o.inv[k]}</i>`).join('') : ''; poseIcones($('sac')); }, son: () => Son.joue('encre', -5, .6), fx: o => { Sc.feu = 1; Son.joue('feu', -4, 1); Sc.secoue = 9; },
  };
  const demande = {
    narr: async o => { bulle.hidden = true; der = null; texte(`<p>${esc(o.t)}</p>`); await touche(); },
    titre: async o => { if (rapide) return; bas.innerHTML = ''; const c = $('cartel'); c.children[0].textContent = o.t; c.children[1].textContent = o.s || ''; c.classList.add('on'); await Promise.race([dodo(2300), touche()]); attente = null; c.classList.remove('on'); },
    dit: async o => {
      const t = L.gen(o.f, o.l), a = trouve(o.qui); if (a) { pose(o.qui, o.pose || 'repos'); a.dit = .35 * t.length + .3; a.pop = Math.max(a.pop, .5); } if (o.pose === 'colere') Sc.secoue = 3;
      if (!o.flou) note(t, o.l, o.n); else note(t, o.l, `${M.NOM[o.qui]} te l’a dit.`); if (o.pose === 'toi') for (let i = 0; i < 5; i++) grain(2, mW * (.35 + .3 * Math.random()), hS - 6, 0, -14, .9, 1.6);
      der = { t, l: o.l, x: a ? a.tx : .5 }; phrase(t, o.l, der.x); Son.parle(t, o.qui, o.l); texte(`<p class="vu">${esc(o.n)}</p><p class="fr lec">« ${enFr(t, o.l)} »</p>`); bas.querySelector('.txt').style.animation = 'none'; await touche();
    },
    note: async o => { const b = bulle.querySelector(`[data-g="${o.g}"]`); if (hyp(o.l)(o.g) && o.g !== 'Kef') return; texte(`<p>${esc(o.t)}</p><p class="dim">Tu pourras changer d’avis à tout moment.</p>`, 'Plus tard'); if (b) b.classList.add('vise'); await new Promise(r => { surNote = g => { if (g === o.g) { surNote = null; attente = null; r(); } }; touche().then(() => { surNote = null; r(); }); }); if (bulle.querySelector('.vise')) bulle.querySelector('.vise').classList.remove('vise'); },
    geste: async o => { bas.innerHTML = `<div class="jeu"><div class="cons">${esc(o.t)}</div>${der ? `<p class="fr lec" style="margin:0">« ${enFr(der.t, der.l)} »</p>` : ''}<div class="rang" style="flex:1;align-items:center"><button class="but" data-a="oui">Hocher la tête</button><button class="but" data-a="non">Secouer la tête</button></div></div>`; return attend(bas, b => b.dataset.a); },
    choix: async o => { bas.innerHTML = `<div class="jeu"><div class="cons">${esc(o.t)}</div><div class="col" style="flex:1;justify-content:center">${o.o.map(x => `<button class="but" data-a="${x[0]}">${esc(x[1])}</button>`).join('')}</div></div>`; return attend(bas, b => b.dataset.a); },
    touche: async o => { texte(`<p class="cons" style="font-size:20px">${esc(o.t)}</p>${der ? `<p class="fr lec">« ${enFr(der.t, der.l)} »</p>` : ''}`, ''); o.ids.forEach(i => { const a = trouve(i); if (a) a.vise = 1; }); const T = $('tap'); const r = await new Promise(f => { const h = e => { const q = T.getBoundingClientRect(), x = (e.clientX - q.left) / mW, y = e.clientY - q.top; if (y > hS || y < 120) return; let m = null, d = .24; for (const i of o.ids) { const a = trouve(i); if (a && Math.abs(a.x - x) < d) { d = Math.abs(a.x - x); m = i; } } if (m) { T.removeEventListener('pointerdown', h); f(m); } }; T.addEventListener('pointerdown', h); Sc.choisit = i => { T.removeEventListener('pointerdown', h); f(i); }; }); Sc.A.forEach(a => a.vise = 0); Son.joue('tap', 5); vibre(8); return r; },
    compose: async o => { if (o.src) { const l0 = o.l === 'A' ? 'B' : 'A', t = L.gen(o.src, l0); der = { t, l: l0, x: der ? der.x : .5 }; phrase(t, l0, null); bulle.querySelectorAll('.g').forEach(g => g.style.animation = 'none'); } else if (!o.libre && !der) bulle.hidden = true; const r = await composer(o); bulle.hidden = true; der = null; if (r) { E.dits = E.dits || []; E.dits.push({ t: r, l: o.l, a: o.a }); if (E.dits.length > 80) E.dits.shift(); const a = trouve(o.a); if (a) a.pop = .8; } return r; },
    jeu: o => J[o.type](o), camp, fin: o => ecranFin(o),
  };
  const REP = { geste: 1, choix: 1, touche: 1, compose: 1, jeu: 1, camp: 1 };
  async function ecranFin(o) {
    if (!FINS.includes(o.id)) { FINS.push(o.id); ecrire(CLE + '-fins', FINS); } const K = connus().filter(g => g.length > 1), en = Object.values(E.encre).reduce((s, x) => s + Object.keys(x).length, 0), tr = E.faits.nTrad || 0, fi = E.faits.nFid || 0, men = E.reg.filter(r => r.k === 'doux'); E.fini = 1; bulle.hidden = true; sauve();
    bas.innerHTML = `<div class="jeu" style="overflow-y:auto"><h2 style="font-size:30px">${esc(o.t)}</h2><div class="cons" style="font-weight:500">${K.length} signes rencontrés, ${en} encrés. ${tr ? `${fi} traduction${fi > 1 ? 's' : ''} fidèle${fi > 1 ? 's' : ''} sur ${tr}. ` : ''}${men.length ? `${men.length} phrase${men.length > 1 ? 's' : ''} adoucie${men.length > 1 ? 's' : ''}, ${men.filter(r => r.su).length} découverte${men.filter(r => r.su).length > 1 ? 's' : ''}.` : 'Aucun mensonge.'}</div><div class="cons">Fins vues : ${FINS.length} sur 7</div><div class="col" style="margin-top:auto"><button class="but plein" data-a="jours">Revenir à un autre matin</button><button class="but" data-a="titre">Accueil</button></div></div>`;
    const a = await attend(bas, b => b.dataset.a); titre(); if (a === 'jours') jours(); await new Promise(() => { });
  }

  /* ------------------------------------------------------------------ boucle de l'histoire et sauvegarde */
  const CHAMPS = ['A', 'B', 'tension', 'reg', 'faits', 'i'], photo = () => JSON.parse(JSON.stringify(Object.fromEntries(CHAMPS.map(k => [k, E[k]]))));
  async function lance() {
    const moi = ++tour; app.dataset.m = 'jeu'; bas.classList.remove('haut', 'trans'); bas.style.height = ''; fermeVolet(); attente = null; maj = null; surNote = null; $('sac').innerHTML = '';
    while (E.i < S.LISTE.length) {
      const [id, fn, jour] = S.LISTE[E.i]; let rejeu = null;
      if (E.base && E.base.i === E.i && E.ans) { const b = JSON.parse(JSON.stringify(E.base)); CHAMPS.forEach(k => E[k] = b[k]); rejeu = E.ans.slice(); }
      else { E.base = photo(); E.ans = []; E.jours = E.jours || {}; if (!E.jours[jour]) E.jours[jour] = photo(); sauve(); }
      const g = fn(E, id); rapide = !!(rejeu && rejeu.length); let r = g.next(), n = 0;
      while (!r.done) {
        const o = r.value; if (moi !== tour) return; let a;
        if (o.k === 'decor') await decor(o); else if (instant[o.k]) await instant[o.k](o);
        else if (rapide && REP[o.k]) { a = rejeu[n++]; if (n >= rejeu.length) rapide = false; }
        else if (rapide) { if (o.k === 'dit') { pose(o.qui, o.pose || 'repos'); note(L.gen(o.f, o.l), o.l, o.flou ? `${M.NOM[o.qui]} te l’a dit.` : o.n); } }
        else { a = await demande[o.k](o); if (moi !== tour) return; if (REP[o.k]) { E.ans.push(a === undefined ? null : a); sauve(); } }
        Son.etat.a = E.A / 100; Son.etat.b = E.B / 100; Son.etat.t = E.tension / 100; if (moi !== tour) return; r = g.next(a);
      }
      E.i++; E.base = null; E.ans = null; sauve();
    }
  }
  function titre() { tour++; attente = null; app.dataset.m = 'titre'; bulle.hidden = true; fermeVolet(); E = lire(CLE); const enc = E && E.v === 1; $('go').textContent = enc && !E.fini ? 'Continuer' : 'Commencer'; $('bJours').hidden = !(enc && E.jours && Object.keys(E.jours).length); rapide = false; const T = tour; (async () => { await decor({ id: 'pont' }); if (T !== tour) return; await instant.perso({ id: 'orda', x: .24, s: .84, pose: 'offre' }); if (T !== tour) return; await instant.perso({ id: 'ilve', x: .76, s: .84, pose: 'offre' }); })(); }
  const JN = { 1: 'Premier jour : le feu, le marché', 2: 'Deuxième jour : les enfants, les lanternes', 3: 'Troisième jour : la table, la lettre', 4: 'Quatrième jour : le chant, la brume', 5: 'Cinquième jour : le procès, la nuit', 6: 'Dernier matin : le pont' };
  function jours() { volet.hidden = false; $('vin').innerHTML = `<h2>Revenir à un matin</h2><p>Tu gardes ton carnet. Tout ce qui s’est passé après ce matin-là s’efface.</p><div class="col">${Object.keys(E.jours).map(j => `<button class="but" data-j="${j}">${JN[j]}</button>`).join('')}<button class="but" data-j="0">Tout recommencer, carnet vierge</button></div><p class="dim">Fins vues : ${FINS.length} sur 7${FINS.length ? ' (' + FINS.map(f => S.FINS[f][0]).join(', ') + ')' : ''}</p>`; $('vin').onclick = e => { const b = e.target.closest('[data-j]'); if (!b) return; const j = +b.dataset.j; if (!j) { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Toucher encore pour tout effacer'; return; } E = M.neuf(); } else { const p = JSON.parse(JSON.stringify(E.jours[j])); CHAMPS.forEach(k => E[k] = p[k]); for (const k in E.jours) if (+k > j) delete E.jours[k]; E.base = E.ans = null; E.fini = 0; } sauve(); Son.init(); lance(); }; }
  function reglages(enJeu) { volet.hidden = false; const d = () => { $('vin').innerHTML = `<h2>${enJeu ? 'Pause' : 'Réglages'}</h2><div class="col"><button class="but" data-r="son">Sons : ${OPT.son ? 'oui' : 'non'}</button><button class="but" data-r="mus">Musique : ${OPT.mus ? 'oui' : 'non'}</button><button class="but" data-r="chrono">Temps limité la nuit : ${OPT.chrono ? 'oui' : 'non'}</button>${enJeu ? '<button class="but" data-r="acc">Accueil (la partie est sauvegardée)</button>' : ''}</div><p>Touche un signe pour noter ce que tu crois. Les phrases s’affichent avec tes mots à toi, même quand tu te trompes. Appui long sur un signe, en composant, pour revoir où tu l’as vu.</p><p class="dim">Il n’y a pas de mauvaise partie. « Aide » et « Un indice » vont jusqu’à la réponse, autant de fois qu’il faut.</p>`; }; d(); $('vin').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = b.dataset.r; if (r === 'acc') return titre(); OPT[r] = OPT[r] ? 0 : 1; ecrire(CLE + '-opt', OPT); Son.set(OPT.son, OPT.mus); d(); }; }
  $('go').onclick = () => { Son.init(); Son.set(OPT.son, OPT.mus); Son.joue('tap'); if (!E || E.v !== 1 || E.fini) E = M.neuf(); lance(); };
  $('bJours').onclick = () => { Son.init(); jours(); }; $('bReg').onclick = () => { Son.init(); reglages(); }; $('bMenu').onclick = () => { Son.joue('tap'); reglages(1); };
  window.goBack = () => { if (!$('fiche').hidden) { fermeFiche(); return true; } if (!volet.hidden) { fermeVolet(); return true; } if (app.dataset.m === 'jeu') { titre(); return true; } return false; };
  document.addEventListener('visibilitychange', () => { Son.pause(document.hidden); if (document.hidden) sauve(); }); addEventListener('contextmenu', e => e.preventDefault());
  /* resolution : si l'appareil ne tient pas la cadence, on allege une fois pour toutes */
  let nI = 0, tI = 0; function veille() { const t = performance.now(); if (tI && !document.hidden) { const f = (fIdx - nI) / (t - tI) * 1000; if (f > 5 && f < 42 && G.V.q > .6) { G.V.q -= .15; taille(); } } nI = fIdx; tI = t; } setInterval(veille, 4000);
  function taille() { mesure(); G.size(); } addEventListener('resize', taille);
  (async () => { OPT = { ...OPT, ...(lire(CLE + '-opt') || {}) }; FINS = lire(CLE + '-fins') || []; taille(); $('lg').innerHTML = `<svg class="C" viewBox="-6 -6 112 112"><path d="${L.chemin('Kef', 'C')}"/></svg>`; const im = new Image(); im.src = IMAGES.objets; await im.decode(); icone.im = im; requestAnimationFrame(image); titre(); app.dataset.pret = 1; })();
  return { get E() { return E; }, set E(v) { E = v; }, Sc, lance, titre, sauve, avance, L, M, S, carnet, fiche, get rapide() { return rapide; }, pas: image, mesure: () => fIdx };
})();
