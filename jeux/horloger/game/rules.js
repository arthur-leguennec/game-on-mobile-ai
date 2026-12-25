'use strict';
/* L'Horloger des Morts - deroulement d'une partie, sans affichage. L'etat est un objet JSON : la sauvegarde est directe. */
const RULES = (() => {
  const S = typeof SIM !== 'undefined' ? SIM : require('./sim.js'), T = typeof STORY !== 'undefined' ? STORY : require('./story.js');
  const { ID, GEARS, IDS } = S;
  const CAP = [0, 2, 2, 2, 3, 2, 3, 3, 3, 3, 3, 3, 1];                 // visiteurs par nuit
  const BASE = [0, 25, 48, 90, 150, 235, 340, 470, 620, 790, 980, 1190, 1450]; // valeur attendue d'un coup, nuit par nuit
  const H0 = 42, MAXT = 6;
  /* coups « de reference » d'une heure juste, et exigence d'une heure pleine */
  const WF = { offrir: 6, revoir: 5.4, avouer: 1.45, terminer: 4.6, dormir: 4.3, danser: 4.8, souvenir: 0, epure: 2.6, reparer: 5.6 };
  const FULL = { avouer: 1.6, dormir: 1.7 };
  const KITS = {
    apprenti: { n: 'L’apprentissage', t: 'Un peu de tout. Pour apprendre les gestes.', g: ['laiton', 'laiton', 'laiton', 'laiton', 'pignon', 'tige', 'balancier', 'rubis'], need: 0 },
    chaine:   { n: 'La grande chaîne', t: 'De longues tiges : plus c’est loin, plus c’est fort.', g: ['laiton', 'laiton', 'laiton', 'tige', 'tige', 'tige', 'courroie', 'courroie'], need: 1 },
    verrier:  { n: 'L’atelier du verrier', t: 'Beau, puissant, bref. Quatre coups, et tout se brise.', g: ['laiton', 'laiton', 'laiton', 'verre', 'verre', 'plume', 'plume', 'pignon'], need: 1 },
    lapidaire:{ n: 'Le lapidaire', t: 'Peu de rouages, beaucoup de vide autour.', g: ['laiton', 'laiton', 'laiton', 'rubis', 'rubis', 'rubis', 'miroir', 'pignon'], need: 2 },
    sonneur:  { n: 'Le sonneur', t: 'De longs silences, puis toute la ville se retourne.', g: ['laiton', 'laiton', 'laiton', 'timbre', 'timbre', 'balancier', 'escargot', 'pignon'], need: 3 },
  };

  function rnd(R) { let t = R.s = R.s + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const ri = (R, n) => rnd(R) * n | 0;
  const shuffle = (R, a) => { for (let i = a.length - 1; i > 0; i--) { const j = ri(R, i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
  const VI = {}; T.V.forEach(v => VI[v.id] = v);
  const F = R => id => R.res[id];

  /* seen : { idVisite: 1 } pour privilegier les histoires jamais vues */
  function newRun(seed, kit = 'apprenti', seen = {}) {
    const R = { v: 1, s: seed | 0, kit, night: 0, h: H0, inv: KITS[kit].g.map((k, i) => ({ k: ID[k], l: 0, u: i })), uid: 100, res: {}, plan: [], mods: [], q: [], lent: [], first: 0, freeT: 0, life: 0, day: {}, given: 0, granted: 0, full: 0, refused: 0, visits: 0, clue: 0, offer: null, dawn: 0, over: '', log: [], fin: '' };
    const arcs = ['mer', 'robe', 'jeu', 'valse', 'ciel', 'or', 'soeurs', 'jardin', 'bruit'];
    const fresh = a => T.V.some(v => v.arc === a && !seen[v.id]) ? 0 : 1;
    shuffle(R, arcs).sort((a, b) => fresh(a) - fresh(b));
    const on = new Set([0, ...arcs.slice(0, 6)]);
    for (let n = 0; n <= 12; n++) R.plan.push([]);
    const last = {};
    const put = v => {
      const lo = Math.max(v.n[0], (last[v.arc] || 0) + (v.arc && v.arc !== 'p' ? 1 : 0)), c = [];
      for (let n = lo; n <= v.n[1]; n++) if (R.plan[n].length < CAP[n]) c.push(n);
      if (!c.length) return; c.sort((a, b) => R.plan[a].length / CAP[a] - R.plan[b].length / CAP[b]);
      const n = v.n[0] === v.n[1] ? c[0] : c[ri(R, Math.min(2, c.length))]; R.plan[n].push(v.id); if (v.arc && v.arc !== 'p') last[v.arc] = n;
    };
    const mine = T.V.filter(v => on.has(v.arc)); mine.filter(v => !v.arc).forEach(put); mine.filter(v => v.arc).forEach(put);
    shuffle(R, T.V.filter(v => v.arc === 'p')).sort((a, b) => (seen[a.id] ? 1 : 0) - (seen[b.id] ? 1 : 0) || (a.n[1] - a.n[0]) - (b.n[1] - b.n[0])).forEach(put);
    const m = shuffle(R, ['gel', 'pleine', 'chandelle', 'orage', 'pressee', 'envers', 'clemente']);
    if (m[0] === 'envers') { m[0] = m[3]; m[3] = 'envers'; }             // pas des la troisieme nuit
    for (let n = 0; n <= 12; n++) R.mods[n] = n === 12 ? 'rois' : [0, 1, 2, 4, 8].includes(n) ? 'calme' : m.pop();
    return R;
  }

  function startNight(R) {
    R.night++; R.dawn = 0; R.offer = null; R.lent = []; R.first = 0; R.freeT = R.life >= 2 ? 1 : 0;
    const f = F(R); R.q = [];
    for (const id of R.plan[R.night]) {
      const v = VI[id]; if (!v.if || v.if(f)) { R.q.push(id); continue; }
      const sp = T.V.filter(p => p.arc === 'p' && R.res[p.id] === undefined && !R.plan.some(a => a.includes(p.id)) && !R.q.includes(p.id) && p.n[1] >= R.night - 4); // l'histoire s'est arretee la : quelqu'un d'autre frappe
      if (sp.length) R.q.push(sp[ri(R, sp.length)].id);
    }
    if (R.night === 1) R.q.sort((a, b) => (b === 'theodule1') - (a === 'theodule1'));
  }
  const clean = v => v.w === 'reparer' ? 'offrir' : v.w;
  const boards = {};
  /* tout ce qu'il faut savoir pour construire : plateau, voeu, seuils, options */
  function visit(R, id) {
    const v = VI[id], mod = R.mods[R.night], n = R.night; let rows = T.B[v.b];
    if (mod === 'pleine' || mod === 'chandelle') {
      const key = id + mod + R.s0; const seed = { s: n * 977 + id.length * 131 + id.charCodeAt(0) + id.charCodeAt(id.length - 1) };
      if (!boards[key]) {
        const g = rows.map(r => [...r]), o = []; g.forEach((r, y) => r.forEach((c, x) => { if (c === 'o') o.push([x, y]); }));
        shuffle(seed, o).slice(0, 2).forEach(([x, y]) => g[y][x] = mod === 'pleine' ? 'L' : 'N'); boards[key] = g.map(r => r.join(''));
      }
      rows = boards[key];
    }
    const B = S.board(rows), b = BASE[n], w = v.w;
    let g = b * WF[w] * v.f; if (w === 'souvenir') g = 6 * 6 * Math.sqrt(b) * 1.15 * v.f;
    if (mod === 'gel' && w !== 'avouer') g *= .84; if (mod === 'orage') g *= w === 'avouer' ? 2 : w === 'terminer' ? 1 : 1.45; if (mod === 'chandelle') g *= w === 'souvenir' ? .92 : .85; if (mod === 'pleine') g *= w === 'souvenir' ? 1.12 : 1.25;
    if (mod === 'pressee' && w !== 'avouer') g *= 1.3;
    const round = x => x < 100 ? Math.round(x / 5) * 5 : x < 1000 ? Math.round(x / 10) * 10 : Math.round(x / 50) * 50;
    const goal = round(g);
    const o = { h: R.h, inv: mod === 'envers', gel: mod === 'gel', orage: mod === 'orage', cap: round(b * 1.3 * (mod === 'orage' ? 1.7 : 1)) };
    const ty = new Array(B.n).fill(-1), lv = new Array(B.n).fill(0), lock = new Array(B.n).fill(0);
    if (v.fix) for (const k in v.fix) { const c = B.free[k]; ty[c] = ID[v.fix[k]]; lock[c] = 1; }
    return { id, v, B, w: clean(v), wish: w, goal, full: round(g * (FULL[w] || 2)), half: goal * .5, o, ty, lv, lock, per: mod === 'pressee' ? 3 : 2, max: Math.min(mod === 'pressee' ? 4 : MAXT) };
  }
  const tier = (c, s) => s >= c.full ? 3 : s >= c.goal ? 2 : s >= c.half ? 1 : 0;
  const cost = (R, turns, box) => Math.max(0, turns - (R.freeT ? 1 : 0)) + box;
  function measure(c, ty, lv, turns) { const r = S.run(c.B, ty, lv, turns * c.per, c.o); return S.score(c.w, r, c.o); }

  const free = R => R.inv.filter(g => !R.lent.includes(g.u));
  /* used : identifiants des rouages montes */
  function grant(R, c, ty, lv, turns, used) {
    const s = measure(c, ty, lv, turns), t = tier(c, s), pay = cost(R, turns, S.R.box);
    R.h -= pay; R.given += pay; R.freeT = 0; R.visits++; R.res[c.id] = t; if (t >= 2) R.granted++; if (t === 3) R.full++;
    if (c.v.clue && t >= c.v.clue) R.clue++;
    const idx = R.q.indexOf(c.id); R.q.splice(idx, 1);
    if (R.mods[R.night] !== 'clemente' && !(R.life >= 4 && !R.first)) R.lent.push(...used); R.first = 1;
    R.log.push([R.night, c.id, t, pay]);
    if (t >= 2) R.offer = offer(R, c.v, t);
    if (R.h <= 0) { R.h = 0; R.over = 'fermee'; }
    return { s, t, pay };
  }
  function refuse(R, id) { R.res[id] = -1; R.refused++; R.visits++; R.q.splice(R.q.indexOf(id), 1); R.log.push([R.night, id, -1, 0]); }

  /* ---- ce que laissent les morts : un rouage au choix */
  function pick(R, fine, not) {
    const n = R.night, w = [[1, .35 + n * .03, .02 + n * .012], [.35, 1, .10 + n * .02], [0, .6, 1]][fine];
    let a = IDS.filter(k => GEARS[k].r < 3 && !not.includes(ID[k])), tot = 0; const p = a.map(k => tot += w[GEARS[k].r] / [8, 6, 2.2][GEARS[k].r]);
    const x = rnd(R) * tot; return ID[a[p.findIndex(q => x < q)]];
  }
  function offer(R, v, t) {
    const o = []; if (t === 3 && v.gift && !R.inv.some(g => g.k === ID[v.gift])) o.push(ID[v.gift]);
    while (o.length < 3) o.push(pick(R, t === 3 ? 1 : 0, o)); return o;
  }
  function add(R, k) { R.inv.push({ k, l: 0, u: R.uid++ }); }
  function take(R, i) { if (i >= 0) add(R, R.offer[i]); R.offer = null; }

  const MORN = R => (R.life >= 1) + (R.life >= 3) + (R.life >= 6);
  /* ---- le jour : une seule chose, au choix */
  function endNight(R) {
    for (const id of R.q.slice()) refuse(R, id); R.lent = [];
    R.h += MORN(R); R.dawn = 1; R.offer = null; R.gain = MORN(R);
    const f = F(R), d = T.DAY.find(x => !R.day[x.id] && x.if(f));
    R.dopt = ['dormir', 'polir', d ? d.id : 'chiner']; if (R.life < T.LIFE.length) R.dopt.push('vivre'); else if (d) R.dopt.push('chiner');
  }
  const SLEEP = 5;
  function dawn(R, k, arg) {
    R.dawn = 2; const d = T.DAY.find(x => x.id === k);
    if (k === 'dormir') R.h += SLEEP;
    else if (k === 'polir') { for (const u of arg || []) { const g = R.inv.find(x => x.u === u); if (g) g.l = 1; } }  // deux rouages
    else if (k === 'chiner') { R.offer = []; while (R.offer.length < 3) R.offer.push(pick(R, 1, R.offer)); }
    else if (k === 'vivre') { const L = T.LIFE[R.life++]; if (L.gear) add(R, ID[L.gear]); }
    else if (d) { R.day[d.id] = 1; if (d.h) R.h += d.h; if (d.gear) { R.offer = []; while (R.offer.length < 3) R.offer.push(pick(R, d.gear, R.offer)); } }
    R.log.push([R.night, 'jour_' + k, 0, 0]);
  }

  /* ---- la fin decoule de toute la partie */
  function ending(R, way, t) {
    let e;
    if (R.h <= 0 && way !== 'rendre') e = 'fermee';
    else if (R.refused > R.visits * .5) e = 'bureau';
    else if (way === 'offrir') e = t < 2 ? 'presque' : R.h >= 12 ? 'deux' : 'trop';
    else if (way === 'rendre') e = R.life >= 5 && R.clue >= 2 && ok(R, 'theodule3') ? 'cle' : R.life >= 4 ? 'matin' : 'rendues';
    else e = R.life >= 4 ? 'releve' : 'treize';
    R.over = e; R.fin = way; return e;
  }
  const ok = (R, id) => R.res[id] >= 2;
  function epilogue(R) { const a = []; for (const v of T.V) if (v.ep && R.res[v.id] !== undefined) { const x = R.res[v.id] >= 2 ? v.ep.ok : v.ep.no; if (x) a.push(x); } return a; }
  const back = s => Math.min(12, 2 + Math.floor(s));                     // heures rendues par Camille : voir finale()
  function finale(R, c, ty, lv, way) {                                    // Camille remonte la cle : six tours, gratuits pour toi
    const s = measure(c, ty, lv, 6), t = tier(c, s); R.h += [2, 5, 9, 14][t]; R.res.camille = t; return { s, t };
  }
  return { newRun, startNight, visit, measure, tier, cost, grant, refuse, free, take, add, endNight, dawn, ending, finale, epilogue, rnd, KITS, BASE, CAP, VI, MAXT, SLEEP, H0 };
})();
if (typeof module !== 'undefined') module.exports = RULES;
