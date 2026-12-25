'use strict';
/* L'Horloger des Morts - le mecanisme, sans affichage.
   Plateau hexagonal : deux rouages voisins s'engrenent et tournent en sens contraire.
   Vers la droite = Present, vers la gauche = Passe. Un coup vaut Present x Passe.
   Trois rouages qui se touchent tous se bloquent : c'est la vraie mecanique, et c'est le casse-tete. */
const SIM = (() => {
  /* ------------------------------------------------------------ rouages
     r : rarete (0 commun, 1 fin, 2 rare, 3 relique) ; txt : effet exact */
  const GEARS = {
    laiton:   { n: 'Laiton', r: 0, t: '3, toujours.' },
    pignon:   { n: 'Pignon', r: 0, t: '1, et 2 de plus par rouage engrené.' },
    tige:     { n: 'Longue tige', r: 0, t: 'Autant que son éloignement du ressort.' },
    balancier:{ n: 'Balancier', r: 0, t: '7 aux coups impairs, 1 aux coups pairs.' },
    rubis:    { n: 'Rubis', r: 0, t: '1, et 1 de plus par case vide voisine.' },
    verre:    { n: 'Roue de verre', r: 0, t: '8, mais se brise après 4 coups. Ce qui en dépend s’arrête.' },
    plume:    { n: 'Plume', r: 0, t: '12 au premier coup, puis 2 de moins à chaque coup.' },
    courroie: { n: 'Courroie', r: 0, t: '4. Entraîne ses voisins dans le même sens qu’elle.' },
    escargot: { n: 'Escargot', r: 1, t: '1 au premier coup, puis 1 de plus à chaque coup.' },
    timbre:   { n: 'Timbre', r: 1, t: '1, mais 16 tous les quatre coups.' },
    miroir:   { n: 'Miroir', r: 1, t: 'Copie le meilleur rouage engrené avec lui.' },
    couronne: { n: 'Couronne', r: 1, t: '2, mais 8 s’il fait partie d’une boucle fermée.' },
    jumeau:   { n: 'Jumeau', r: 1, t: '3 par jumeau monté sur la machine, lui compris.' },
    contrepoids:{ n: 'Contrepoids', r: 1, t: '1 par rouage qui tourne dans l’autre sens.' },
    email:    { n: 'Émail', r: 2, t: '1. Multiplie son côté par 1,5.' },
    coeur:    { n: 'Cœur', r: 2, t: '1. Les rouages engrenés avec lui comptent double.' },
    echappement:{ n: 'Échappement', r: 2, t: '3. La machine tourne un coup de plus, sans te coûter.' },
    /* reliques : chacune vient d'un visiteur */
    boussole: { n: 'Boussole de Barnabé', r: 3, t: 'Deux fois son éloignement du ressort.' },
    bague:    { n: 'Bague de Jeanne', r: 3, t: '7, ou 18 si elle engrène la boussole.' },
    de:       { n: 'Dé d’Honorine', r: 3, t: '7. Les roues de verre engrenées avec lui ne se brisent pas.' },
    toupie:   { n: 'Toupie d’Émile', r: 3, t: '1, 2, 4, 8, 16, puis elle tombe : 0.' },
    metronome:{ n: 'Métronome d’Anatole', r: 3, t: '4 aux coups impairs, 11 aux coups pairs.' },
    lentille: { n: 'Lentille d’Adélaïde', r: 3, t: '2. Le rouage le plus éloigné du ressort compte triple.' },
    lettre:   { n: 'Enveloppe de Célestin', r: 3, t: '7. Une courroie : ses voisins tournent comme elle.' },
    veilleuse:{ n: 'Veilleuse d’Iris', r: 3, t: '13 tant que la machine compte 7 rouages au plus, sinon 3.' },
    sceau:    { n: 'Sceau du notaire', r: 3, t: '2. Multiplie son côté par 2, mais retire un coup.' },
    coffre:   { n: 'Coffre d’Hector', r: 3, t: '15. Chaque machine où il sert te coûte une heure de plus.' },
    bulbe:    { n: 'Bulbe de Rose', r: 3, t: '1 pendant 3 coups, puis 20.' },
    masque:   { n: 'Masque de Victor', r: 3, t: 'Copie le meilleur rouage de toute la machine.' },
    collier:  { n: 'Collier de Filou', r: 3, t: '2, et 4 de plus par rouage engrené.' },
    tampon:   { n: 'Tampon du Comptable', r: 3, t: '1 par tranche de 3 heures qu’il te reste.' },
    montre:   { n: 'Montre de Camille', r: 3, t: '8, à la fois au Présent et au Passé.' },
  };
  const IDS = Object.keys(GEARS), ID = {}; IDS.forEach((k, i) => ID[k] = i);
  const G = ID, BELT = i => i === G.courroie || i === G.lettre;
  const POLI = 3;                                   // un rouage poli gagne +3

  /* ------------------------------------------------------------ plateaux
     o case, S ressort, D second ressort, A l'autre, L lune (x2), N ombre (x0), . rien ;
     les rangs impairs sont decales d'une demi-case */
  const cache = {};
  function board(rows) {
    const key = rows.join('/'); if (cache[key]) return cache[key];
    const c = [], at = {};
    rows.forEach((s, y) => [...s].forEach((k, x) => { if (k !== '.') { at[x + ',' + y] = c.length; c.push({ x, y, k, px: x + (y & 1) * .5, py: y * .8660254 }); } }));
    const nb = c.map(({ x, y }) => { const o = y & 1; return [[1, 0], [-1, 0], [o, -1], [o - 1, -1], [o, 1], [o - 1, 1]].map(([a, b]) => at[(x + a) + ',' + (y + b)]).filter(i => i !== undefined); });
    const B = { key, rows, c, nb, n: c.length, springs: [], ami: -1, free: [] };
    c.forEach((q, i) => { if (q.k === 'S' || q.k === 'D') B.springs.push(i); else if (q.k === 'A') B.ami = i; else B.free.push(i); });
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of c) { x0 = Math.min(x0, q.px); x1 = Math.max(x1, q.px); y0 = Math.min(y0, q.py); y1 = Math.max(y1, q.py); }
    B.cx = (x0 + x1) / 2; B.cy = (y0 + y1) / 2; B.w = x1 - x0 + 1; B.h = y1 - y0 + 1;
    return cache[key] = B;
  }

  /* ------------------------------------------------------------ evaluation */
  const NM = 40, TM = 20;
  const R = {                                       // resultat reutilise, jamais alloue
    n: 0, jam: false, jamA: -1, jamB: -1, ami: false, used: 0, extra: 0, dist: new Int8Array(NM), dir: new Int8Array(NM), loop: new Uint8Array(NM),
    val: new Float64Array(NM * TM), P: new Float64Array(TM), S: new Float64Array(TM), c: new Float64Array(TM), live: new Uint8Array(NM * TM), order: new Int8Array(NM), no: 0,
  };
  const qd = new Int8Array(NM), broke = new Uint8Array(NM), v = new Float64Array(NM), raw = new Float64Array(NM), deg = new Int8Array(NM), low = new Int8Array(NM), num = new Int8Array(NM), nbc = new Int8Array(NM);
  /* ty[i] : -1 vide, sinon type ; lv[i] : poli 0/1. Le ressort et « l'autre » sont implicites. */
  const isOn = (B, ty, i) => { const k = B.c[i].k; return !broke[i] && (k === 'S' || k === 'D' || k === 'A' || ty[i] >= 0); };
  function spread(B, ty, inv) {
    const { dist, dir, order } = R; dist.fill(-1, 0, B.n); let h = 0, t = 0; R.jam = false;
    for (const s of B.springs) { dist[s] = 0; dir[s] = inv ? -1 : 1; qd[t++] = s; }
    while (h < t) {
      const a = qd[h++], ba = ty[a] >= 0 && BELT(ty[a]);
      for (const b of B.nb[a]) {
        if (!isOn(B, ty, b)) continue;
        const same = ba || (ty[b] >= 0 && BELT(ty[b])), d = same ? dir[a] : -dir[a];
        if (dist[b] < 0) { dist[b] = dist[a] + 1; dir[b] = d; qd[t++] = b; }
        else if (dir[b] !== d) { if (!R.jam) { R.jam = true; R.jamA = a; R.jamB = b; } }
      }
    }
    for (let i = 0; i < t; i++) order[i] = qd[i]; R.no = t;
  }
  /* boucle fermee : le rouage appartient a un cycle (aucune arete-pont ne l'isole) */
  let tick = 0, curB, curT;
  function dfs(a, p) {
    num[a] = low[a] = ++tick;
    for (const b of curB.nb[a]) {
      if (b === p || R.dist[b] < 0) continue;
      if (num[b]) { if (num[b] < low[a]) low[a] = num[b]; }
      else { dfs(b, a); if (low[b] < low[a]) low[a] = low[b]; if (low[b] <= num[a]) { R.loop[a] = 1; R.loop[b] = 1; } }
    }
  }
  function loops(B, ty) {
    num.fill(0, 0, B.n); R.loop.fill(0, 0, B.n); tick = 0; curB = B; curT = ty;
    for (const s of B.springs) if (!num[s]) dfs(s, -1);
  }
  /* n : coups demandes. o : { h: heures restantes, inv, gel, orage } */
  function run(B, ty, lv, n, o) {
    broke.fill(0, 0, B.n); spread(B, ty, o.inv);
    R.used = 0; R.extra = 0; let cut = 0, twins = 0, box = 0;
    for (const i of B.free) if (ty[i] >= 0) R.used++;
    R.ami = B.ami < 0 || R.dist[B.ami] >= 0; R.n = 0; R.box = 0;
    if (R.jam) return R;
    for (let j = 0; j < R.no; j++) { const k = ty[R.order[j]]; if (k === G.echappement && R.extra < 3) R.extra++; else if (k === G.sceau) cut++; else if (k === G.coffre) box++; }
    R.box = box; if (n > 0) n = Math.max(1, n + R.extra - cut); if (n > TM - 1) n = TM - 1; R.n = n;
    loops(B, ty);
    let dirty = false;
    for (let t = 1; t <= n; t++) {
      if (dirty) { spread(B, ty, o.inv); loops(B, ty); dirty = false; }
      let right = 0, left = 0, live = 0, far = -1; twins = 0;
      for (let j = 0; j < R.no; j++) {
        const i = R.order[j], k = ty[i]; if (R.dir[i] > 0) right++; else left++;
        if (k >= 0) { live++; if (k === G.jumeau) twins++; if (far < 0 || R.dist[i] > R.dist[far]) far = i; }
        let d = 0, e = 0; for (const b of B.nb[i]) if (R.dist[b] >= 0) d++; else if (B.c[b].k !== 'A' && !(ty[b] >= 0)) e++;
        deg[i] = d; nbc[i] = e;
      }
      let best = 0;
      for (let j = 0; j < R.no; j++) {
        const i = R.order[j], k = ty[i], D = R.dist[i]; let x;
        if (k < 0) x = B.c[i].k === 'A' ? 3 : 1;
        else switch (k) {
          case G.laiton: x = 3; break;
          case G.pignon: x = 1 + 2 * deg[i]; break;
          case G.tige: x = D; break;
          case G.balancier: x = t & 1 ? 7 : 1; break;
          case G.rubis: x = 1 + nbc[i]; break;
          case G.verre: x = 8; break;
          case G.plume: x = Math.max(0, 14 - 2 * t); break;
          case G.courroie: x = 4; break;
          case G.escargot: x = t; break;
          case G.timbre: x = t % 4 ? 1 : 16; break;
          case G.couronne: x = R.loop[i] ? 8 : 2; break;
          case G.jumeau: x = 3 * twins; break;
          case G.contrepoids: x = R.dir[i] > 0 ? left : right; break;
          case G.echappement: x = 3; break;
          case G.boussole: x = 2 * D; break;
          case G.bague: x = 7; for (const b of B.nb[i]) if (R.dist[b] >= 0 && ty[b] === G.boussole) x = 18; break;
          case G.de: x = 7; break;
          case G.toupie: x = t < 6 ? 1 << (t - 1) : 0; break;
          case G.metronome: x = t & 1 ? 4 : 11; break;
          case G.lentille: case G.sceau: x = 2; break;
          case G.lettre: x = 7; break;
          case G.veilleuse: x = R.used <= 7 ? 13 : 3; break;
          case G.coffre: x = 15; break;
          case G.bulbe: x = t > 3 ? 20 : 1; break;
          case G.collier: x = 2 + 4 * deg[i]; break;
          case G.tampon: x = Math.floor(o.h / 3); break;
          case G.montre: x = 8; break;
          case G.miroir: case G.masque: x = 0; break;
          default: x = 1;                           // email, coeur
        }
        if (k >= 0 && lv[i]) x += POLI;
        raw[i] = x; if (k !== G.miroir && k !== G.masque && x > best) best = x;
      }
      let P = 0, S = 0, mp = 1, ms = 1;
      for (let j = 0; j < R.no; j++) {
        const i = R.order[j], k = ty[i]; let x = raw[i];
        if (k === G.masque) x += best;
        else if (k === G.miroir) { let m = 0; for (const b of B.nb[i]) if (R.dist[b] >= 0 && ty[b] !== G.miroir && ty[b] !== G.masque && raw[b] > m) m = raw[b]; x += m; }
        v[i] = x;
      }
      for (let j = 0; j < R.no; j++) {
        const i = R.order[j], k = ty[i];
        if (k === G.coeur) for (const b of B.nb[i]) if (R.dist[b] >= 0 && ty[b] >= 0) v[b] *= 2;
        if (k === G.lentille && far >= 0) v[far] *= 3;
      }
      const row = t * NM; R.live.fill(0, row, row + B.n);
      for (let j = 0; j < R.no; j++) {
        const i = R.order[j], k = ty[i], q = B.c[i].k; let x = v[i];
        if (q === 'L') x *= 2; else if (q === 'N') x = 0;
        R.val[row + i] = x; R.live[row + i] = 1;
        if (R.dir[i] > 0) P += x; else S += x;
        if (k === G.montre) { if (R.dir[i] > 0) S += x; else P += x; }
        if (k === G.email || k === G.sceau) { const m = k === G.sceau ? 2 : 1.5; if (R.dir[i] > 0) mp *= m; else ms *= m; }
      }
      R.P[t] = Math.floor(P * mp); R.S[t] = Math.floor(S * ms);
      let c = R.P[t] * R.S[t]; if (o.gel && t === 1) c = 0; if (o.orage && t % 3 === 0) c *= 3;
      R.c[t] = c;
      if (t === 4) for (let i = 0; i < B.n; i++) if (ty[i] === G.verre && R.dist[i] >= 0) {
        let safe = false; for (const b of B.nb[i]) if (ty[b] === G.de && R.dist[b] >= 0) safe = true;
        if (!safe) { broke[i] = 1; dirty = true; }
      }
    }
    if (dirty || broke.indexOf(1) >= 0) { broke.fill(0); spread(B, ty, o.inv); }   // rend l'etat de repos
    return R;
  }

  /* ------------------------------------------------------------ voeux
     cnt[t] : ce que le coup t apporte vraiment au voeu */
  const WISHES = {
    offrir:   { n: 'Une heure, simplement', t: 'Tous les coups s’additionnent.' },
    revoir:   { n: 'Revoir quelqu’un', t: 'Rien ne compte tant que l’autre cadran n’est pas relié au ressort.' },
    avouer:   { n: 'Avouer', t: 'Seul compte ton coup le plus fort. Il faut une seconde de courage.' },
    terminer: { n: 'Terminer une œuvre', t: 'Tous les coups valent le plus faible d’entre eux. Il faut de la régularité.' },
    dormir:   { n: 'Dormir', t: 'Un coup trop fort réveille : au-dessus du plafond, il compte zéro.' },
    danser:   { n: 'Danser', t: 'Un coup identique au précédent ne compte pas. Il faut du rythme.' },
    souvenir: { n: 'Se souvenir', t: 'Le Présent ne compte que pour 6 au plus. Tout est dans le Passé.' },
    epure:    { n: 'L’épure', t: 'Cinq rouages, pas un de plus.' },
  };
  const cnt = new Float64Array(TM);
  function score(w, r, o) {
    const n = r.n; let s = 0; cnt.fill(0);
    if (r.jam || !n || !r.ami || (w === 'epure' && r.used > 5)) return 0;
    if (w === 'avouer') { let b = 0, bi = 0; for (let t = 1; t <= n; t++) if (r.c[t] > b) { b = r.c[t]; bi = t; } cnt[bi] = b; return b; }
    if (w === 'terminer') { const a = o.gel ? 2 : 1; let m = 1e15; for (let t = a; t <= n; t++) if (r.c[t] < m) m = r.c[t]; if (n < a) return 0; for (let t = a; t <= n; t++) cnt[t] = m; return m * (n - a + 1); }
    for (let t = 1; t <= n; t++) {
      let c = r.c[t];
      if (w === 'dormir' && c > o.cap) c = 0;
      else if (w === 'danser' && t > 1 && r.c[t] === r.c[t - 1]) c = 0;
      else if (w === 'souvenir') { c = Math.min(6, r.P[t]) * r.S[t]; if (o.gel && t === 1) c = 0; if (o.orage && t % 3 === 0) c *= 3; }
      cnt[t] = c; s += c;
    }
    return s;
  }
  const tier = (s, T) => s >= T * 2 ? 3 : s >= T ? 2 : s >= T * .5 ? 1 : 0;   // pleine, juste, fragile, manquee
  return { GEARS, IDS, ID, WISHES, BELT, board, run, score, tier, cnt, R, NM, POLI };
})();
if (typeof module !== 'undefined') module.exports = SIM;
