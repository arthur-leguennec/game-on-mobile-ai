'use strict';
/* L'Horloger des Morts - scene, doigts, textes. La logique est dans sim.js et rules.js. */
const $ = id => document.getElementById(id), { min, max, abs, floor, PI, sin, cos, hypot, random } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const fr = s => s.replace(/ ([?!;:»])/g, '\u202f$1').replace(/« /g, '«\u202f'), VT = G.V, ID = SIM.ID, IDS = SIM.IDS, GE = SIM.GEARS, NM = SIM.NM;
const nb = n => String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1\u202f');
const setT = (e, s) => { if (e.textContent !== s) e.textContent = s; };
const el = (t, h, c) => { const e = document.createElement(t); e.innerHTML = h; if (c) e.className = c; return e; };
const NUIT = ['', 'Première', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième', 'Huitième', 'Neuvième', 'Dixième', 'Onzième', 'Douzième'].map(s => s + ' nuit');
const COL = { P: [1, .70, .30], S: [.46, .80, .98] };
const FACE = { p_souliers: 'p1', p_soupe: 'p2', p_sieste: 'p1', p_blague: 'p3', p_tango: 'p4', p_gare: 'p3', p_cle: 'p1', p_mots: 'p2' };

/* ===================================================================== sauvegarde */
const KEY = 'horloger1'; let S = { snd: 1, vib: 1, tut: 0, runs: 0, seen: {}, ends: {}, gears: {}, R: null };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) S = Object.assign(S, o); } catch (e) { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
let R = S.R; const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };
const endN = () => Object.keys(S.ends).length;

/* ===================================================================== scene */
let topY = 500, mode = 'load', T = 0, day = 0, dayT = 0, yB = 300, yT = 300, C = null, way = '', shake = 0, clkA = 1, clkN = 0, lifeN = 0;
const show = m => { mode = m; document.body.dataset.m = m; Snd.mood(dayT ? 2 : m === 'build' || m === 'run' ? 1 : 0); layout(); top_(); };
/* haut des etiquettes : au-dessus, l'etabli reste visible */
const top_ = () => requestAnimationFrame(() => { const e = $(mode); const q = e && (mode === 'title' ? e.lastElementChild : e.firstElementChild); if (q) topY = q.getBoundingClientRect().top / VT.css; });
const L = { ctl: 740, tray: 630, rows: 2, info: 590, by: 280, bh: 300, p: 60, ox: 180, oy: 400, y0: 214 };
function layout() {
  const H = VT.h; L.ctl = $('ctl').getBoundingClientRect().top / VT.css || H - 58; L.rows = H < 700 ? 1 : 2; L.tray = L.ctl - L.rows * 51 - 5; L.info = L.tray - 47;
  L.y0 = H < 700 ? 172 : clamp(H * .268, 196, 236); L.by = L.y0 + 60; L.bh = L.info - L.by - 1;
  yT = mode === 'build' || mode === 'run' ? L.y0 : mode === 'title' ? min(316, H * .44) : min(300, H * .40);
  if (C) { const B = C.B; L.p = min(350 / (B.w + .14), L.bh / (B.h + .16), 72); L.ox = 180 - B.cx * L.p; L.oy = L.by + L.bh / 2 - B.cy * L.p; }
  const r = v => v / 16 + 'rem'; $('rule').style.top = r(L.y0 - 34); $('lab').style.top = r(L.y0 - 23.5); $('info').style.top = r(L.info + 1); $('tools').style.top = r(H < 700 ? 50 : L.y0 - 162); $('tools').className = H < 700 ? 'row' : '';
}
addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(() => { G.size(); layout(); }, 60); });

/* fantomes presents dans la piece */
const gh = []; for (let i = 0; i < 4; i++) gh.push({ id: '', n: '', x: 180, h: 200, a: 0, g: 0, f: 0, tx: 180, th: 200, ta: 0, tg: 0, s: i * .23, dy: 0 });
const who = id => FACE[id] || (id === 'bal' ? 'couple' : RULES.VI[id].who);
const ghost = id => gh.find(g => g.id === id);
function castHub() {
  const q = R.q, n = q.length; for (const g of gh) if (g.id && !q.includes(g.id)) { g.ta = 0; g.id = ''; }
  q.forEach((id, i) => { let g = ghost(id); if (!g) { g = gh.find(x => !x.id && x.a < .02) || gh.find(x => !x.id); g.id = id; g.n = who(id); g.a = 0; g.g = g.tg = g.f = 0; g.x = 360 * (i + .5) / n; g.h = 190; } g.tx = 180 + (i - (n - 1) / 2) * (n > 2 ? 112 : 130); g.th = n > 2 ? 196 : 214; g.ta = 1; });
}
function focus(id) { for (const g of gh) if (g.id === id) { g.tx = 180; g.th = mode === 'build' || mode === 'run' ? 214 : 244; g.ta = 1; } else if (g.id) { g.ta = 0; } }
function solo(n, x = 180) { for (const g of gh) { g.ta = 0; g.id = ''; } const g = gh.find(q => q.a < .02) || gh[3]; g.id = '*'; g.n = n; g.a = 0; g.x = g.tx = x; g.h = g.th = 236; g.ta = 1; g.g = g.tg = 0; g.f = 0; return g; }
function drawGhost(n, x, y, h, a, gold, face, seed, live) {
  if (n === 'couple') { drawGhost('barnabe', x - h * .23, y, h * .94, a, gold, face, seed, live); drawGhost('jeanne', x + h * .23, y + h * .03, h * .86, a, gold, face, seed + .3, live); return; }
  const A = ATLAS.ghosts[n]; if (!A) return; const w = h / ATLAS.ga, k = live ? 0 : 1;
  for (let i = 0; i <= (face ? 1 : 0); i++) { const s = A[i]; if (s) G.ghost(s, x - w / 2 + s[6] * w, y - h + s[4] * h, s[7] * w, (s[5] - s[4]) * h, i ? a * face : a, k, gold, seed, 1); }
}

/* particules */
const NP = 190, px = new Float32Array(NP), py = new Float32Array(NP), pu = new Float32Array(NP), pv = new Float32Array(NP), pl = new Float32Array(NP), pm = new Float32Array(NP), ps = new Float32Array(NP), pk = new Uint8Array(NP), gx = new Float32Array(NP), gy = new Float32Array(NP); let pi = 0;
/* k : 0 or, 1 bleu, 2 blanc, 3 eclat de verre, 4 vise (gx, gy) */
function part(x, y, u, v, l, s, k, tx, ty) { const i = pi; pi = (pi + 1) % NP; px[i] = x; py[i] = y; pu[i] = u; pv[i] = v; pl[i] = pm[i] = l; ps[i] = s; pk[i] = k; gx[i] = tx || 0; gy[i] = ty || 0; }
const burst = (x, y, n, sp, k, s = 7) => { for (let i = 0; i < n; i++) { const a = random() * 6.28, v = sp * (.3 + random()); part(x, y, cos(a) * v, sin(a) * v - sp * .2, .5 + random() * .7, s * (.5 + random()), k); } };
function parts(dt) {
  for (let i = 0; i < NP; i++) {
    if (pl[i] <= 0) continue; pl[i] -= dt; const k = pk[i], q = max(0, pl[i] / pm[i]); if (q <= 0) continue;
    if (k === 4) { const e = 1 - q, w = e * e * dt * 9; pu[i] *= .97; pv[i] *= .97; px[i] += (gx[i] - px[i]) * w; py[i] += (gy[i] - py[i]) * w; } else if (k === 3) pv[i] += 380 * dt; else { pu[i] *= .985; pv[i] *= .985; }
    px[i] += pu[i] * dt; py[i] += pv[i] * dt; const a = q > .8 ? (1 - q) * 5 : q / .8, s = ps[i];
    if (k === 3) G.spr('shard', px[i], py[i], s, s, T * 5 + i, G.rgba(.6 * a, .85 * a, .9 * a, a * .5));
    else { const c = k === 1 ? COL.S : k === 2 ? [.9, .95, 1] : COL.P; G.spr(i & 1 ? 'spark' : 'glow', px[i], py[i], s * 2, s * 2, i, G.rgba(c[0] * a, c[1] * a, c[2] * a, 0)); }
  }
}
const sx = new Float32Array(46).map(() => random()), sy = new Float32Array(46).map(() => random()), ss = new Float32Array(46).map(() => .5 + random());

function drawRoom(dt) {
  const rs = max(1, yB / 318), ua = ATLAS.room[0], va = ATLAS.room[1], dv = day > .5 ? va : 0, E = G.E, f = day > .5 ? 0 : 1, fade = day > .5 ? (day - .5) * 2 : (0.5 - day) * 2, fl = .5 + .5 * sin(T * 7.3) * sin(T * 3.1 + 1);
  E.t = T; const b = .25 + .75 * fade; E.M[0] = E.M[1] = E.M[2] = b * (f ? .93 : .88); if (f) { E.C[0] = 206; E.C[1] = 70; E.C[2] = .0085; E.C[3] = (.30 + .07 * fl) * b; } else { E.C[0] = 96; E.C[1] = 190; E.C[2] = .0075; E.C[3] = .34 * b; }
  const vis = min(1, yB * 1.02 / (324 * rs)); G.back(0, 0, 0, 360, 324 * rs * vis, 0, dv, ua, dv + va * vis, 1);
  const n = min(clkN, 20); for (let i = 0; i < n; i++) { const c = ATLAS.clocks[i], a = i === clkN - 1 ? clkA : 1; if (a > .01) G.back(0, c[0] * rs, c[1] * rs, c[2] * rs, c[3] * rs, c[4], c[5] + dv, c[6], c[7] + dv, a); }
  for (let i = 0; i < lifeN; i++) { const c = ATLAS.life[i]; G.back(0, c[0] * rs, c[1] * rs, c[2] * rs, c[3] * rs, c[4], c[5] + dv, c[6], c[7] + dv, 1); }
  // neige derriere les carreaux, etoiles
  const wx = 21, wy = 47, ww = 78, wh = 106; for (let i = 0; i < 46; i++) { sy[i] += dt * .075 * ss[i]; if (sy[i] > 1) { sy[i] = 0; sx[i] = random(); } const x = (sx[i] + .03 * sin(T * .8 + i)) * ww; if (x < 1 || x > ww - 1 || abs(x - ww / 2) < 2) continue; const z = 1 + ss[i] * 1.1, q = (f ? .75 : .95) * fade; G.spr('dot', (wx + x) * rs, (wy + sy[i] * wh) * rs, z * rs, z * rs, 0, G.rgba(q, q, q, q)); }
  if (f) for (let i = 0; i < n; i++) { const c = ATLAS.cc[i], a = (i === clkN - 1 ? clkA : 1) * (.10 + .02 * sin(T * 2 + i * 1.7)); G.spr('glow', c[0] * rs, c[1] * rs, c[2] * 5 * rs, c[2] * 5 * rs, 0, G.rgba(a, a * .7, a * .35, 0)); }
}
function drawBench() {
  const t = mode === 'build' || mode === 'run' ? L.tray - 5 : max(yB + 300, VT.h - 130), k = day > .5 ? 1.25 : 1; const E = G.E; E.T = 1; G.flush(); E.M[0] = .84 * k; E.M[1] = .84 * k; E.M[2] = .86 * k; E.C[0] = 120; E.C[1] = yB + 40; E.C[2] = .0052; E.C[3] = day > .5 ? .1 : .34 + .05 * sin(T * 7.3) * sin(T * 3.1 + 1);
  G.back(1, 0, yB - 2, 360, t, 0, .002, 1, .716, 1); G.back(1, 0, t, 360, VT.h + 1, 0, .716, 1, .998, 1); G.flush();
}

/* ===================================================================== etabli : etat */
let ty = [], lv = [], own = [], turns = 3, pvw = 1, sel = -1, selB = -1, hint = null, stacks = [], scrollX = 0, scrollV = 0, theta = 0, hintN = 0;
const ang = new Float32Array(NM), glow = new Float32Array(NM), pop = new Float32Array(NM), bump = new Float32Array(NM), live = new Uint8Array(NM);
const pr = { n: 0, tot: 0, tier: 0, jam: false, ja: -1, jb: -1, ami: true, used: 0, box: 0, dist: new Int8Array(NM), dir: new Int8Array(NM), val: new Float64Array(NM * 20), live: new Uint8Array(NM * 20), P: new Float64Array(20), S: new Float64Array(20), c: new Float64Array(20), cnt: new Float64Array(20), ord: new Int8Array(NM), no: 0, tt: new Int8Array(8), brk: [] };
function compute() {
  const r0 = SIM.R; for (let t = 1; t <= C.max; t++) pr.tt[t] = RULES.tier(C, RULES.measure(C, ty, lv, t));
  pr.tot = RULES.measure(C, ty, lv, turns); pr.tier = RULES.tier(C, pr.tot); pr.n = r0.n; pr.jam = r0.jam; pr.ja = r0.jamA; pr.jb = r0.jamB; pr.ami = r0.ami; pr.used = r0.used; pr.box = r0.box || 0; pr.no = r0.no;
  for (const k of ['dist', 'dir', 'val', 'live', 'P', 'S', 'c']) pr[k].set(r0[k].subarray(0, pr[k].length)); pr.ord.set(r0.order); pr.cnt.set(SIM.cnt.subarray(0, 20)); if (pr.jam) { pr.val.fill(0); pr.cnt.fill(0); pr.P.fill(0); pr.S.fill(0); }
  pr.brk = []; C.B.free.forEach(i => { if (ty[i] === ID.verre && pr.dist[i] >= 0 && !C.B.nb[i].some(b => ty[b] === ID.de && pr.dist[b] >= 0)) pr.brk.push(i); }); pvw = clamp(pvw, 1, max(1, pr.n));
}
const pay = () => way === 'rendre' ? 0 : RULES.cost(R, turns, pr.box);
function restack() {
  const m = new Map(); for (const g of RULES.free(R)) { if (own.includes(g.u)) continue; const k = g.k * 2 + g.l; if (!m.has(k)) m.set(k, { k: g.k, l: g.l, u: [] }); m.get(k).u.push(g.u); }
  const o = sel >= 0 && stacks[sel] ? stacks[sel].k * 2 + stacks[sel].l : -1; stacks = [...m.values()].sort((a, b) => (GE[IDS[a.k]].r === 3) - (GE[IDS[b.k]].r === 3) || a.k - b.k || a.l - b.l); sel = stacks.findIndex(s => s.k * 2 + s.l === o);
}
function changed(quiet) { compute(); restack(); hint = null; refreshCtl(); R.bld = { id: C.id, own: own.slice(), turns, way }; if (!quiet) store(); if (pr.jam && !quiet) { Snd.play('jam', 0, .5); vib([20, 40, 20]); shake = .25; } tell(); }
function refreshCtl() {
  const w = $('turns'); [...w.children].forEach((e, i) => { e.className = (i < turns ? 'on ' : '') + 't' + pr.tt[i + 1]; });
  const p = pay(), b = $('cG'); b.innerHTML = way === 'rendre' ? 'Camille remonte<small>rien à payer</small>' : `Remonter<small>${p ? '−' + p + ' h' : 'offert'}${p >= R.h && p ? ' · tes dernières' : ''}</small>`; b.disabled = pr.jam || !pr.used && !C.v.fix || p > R.h || pr.tot <= 0;
}
/* bandeau d'information : aide de debut, effet du rouage choisi, ou etat de la machine */
const TUT = ['Fais glisser un rouage contre le ressort bleu.', 'Il tourne à gauche : du Passé. Engrène-en un autre : il tournera à droite, du Présent.', 'Un coup vaut Présent × Passé. Nourris les deux côtés.', 'Trois rouages qui se touchent tous se bloqueraient. Laisse des vides.', 'Chaque tour de clé te coûte une heure. Choisis combien, puis remonte.'];
function tell(txt, cls) {
  const e = $('info'); let s = txt, c = cls || '';
  if (!s) {
    const st = stacks[sel], b = selB >= 0 ? ty[selB] : -1;
    if (hint) s = hint.txt; else if (st) s = `<b>${GE[IDS[st.k]].n}${st.l ? ' poli' : ''}</b> ${GE[IDS[st.k]].t}${st.l ? ' Et 3 de plus.' : ''}`; else if (b >= 0) s = `<b>${GE[IDS[b]].n}${lv[selB] ? ' poli' : ''}</b> ${GE[IDS[b]].t}${lv[selB] ? ' Et 3 de plus.' : ''}`;
    else if (pr.jam) { s = 'Bloqué : ces rouages se contrarient. Écarte-les.'; c = 'warn'; }
    else if (S.tut < 1) { s = pr.used < 1 ? TUT[0] : pr.used < 2 ? TUT[1] : pr.used < 3 ? TUT[2] : pr.tier < 2 && pr.used < 5 ? TUT[3] : TUT[4]; c = 'tip'; }
    else if (!pr.ami && pr.used) { s = 'L’autre cadran n’est pas encore relié au ressort.'; c = 'warn'; } else if (C.w === 'epure' && pr.used > 5) { s = 'Cinq rouages au plus.'; c = 'warn'; }
    else s = `${pr.used ? pr.used + ' rouage' + (pr.used > 1 ? 's' : '') + '. ' : ''}${['Trop peu pour une heure.', 'Une heure fragile.', 'Une heure juste.', 'Une heure pleine.'][pr.tier]}`;
  }
  s = fr(s); if (e._s !== s) { e.innerHTML = `<span>${s}</span>`; e._s = s; } e.className = c;
}
function openBuild(id, w) {
  way = w || ''; C = RULES.visit(R, id); if (way === 'rendre') C.w = 'offrir'; const B = C.B; ty = C.ty.slice(); lv = C.lv.slice(); own = new Array(B.n).fill(-1); turns = way === 'rendre' ? 6 : min(C.max, 3); sel = selB = -1; pvw = 1; scrollX = 0; theta = 0; ang.fill(0); glow.fill(0); pop.fill(0); hintN = 0;
  if (R.bld && R.bld.id === id && (R.bld.way || '') === way) { const fr = RULES.free(R); R.bld.own.forEach((u, i) => { const g = fr.find(q => q.u === u); if (g && i < B.n && !C.lock[i]) { own[i] = u; ty[i] = g.k; lv[i] = g.l; } }); if (way !== 'rendre') turns = min(C.max, R.bld.turns); }
  const W = SIM.WISHES[C.wish] || { n: 'Sa montre', t: 'Tous les coups s’additionnent. Les rouages déjà en place ne bougent pas.' }; $('rN').textContent = fr(W.n); $('rT').textContent = fr(C.w === 'dormir' ? `Un coup au-dessus de ${nb(C.o.cap)} réveille : il compte zéro.` : W.t);
  const t = $('turns'); t.innerHTML = ''; t.style.display = way === 'rendre' ? 'none' : ''; for (let i = 1; i <= C.max; i++) t.appendChild(el('i', i)); $('cB').style.display = '';
  show('build'); focus(way ? '*' : id); if (way) gh.forEach(g => { if (g.id === '*') g.th = 214; }); changed(true); layout(); Snd.play('paper', 0, .7);
}
function place(i, u) { const g = R.inv.find(q => q.u === u); own[i] = u; ty[i] = g ? g.k : -1; lv[i] = g ? g.l : 0; }
function clearC(i) { own[i] = -1; ty[i] = -1; lv[i] = 0; }
function advise() {
  if (pr.jam) return tell(); let b = pr.tot, bi = -1, bs = null; const B = C.B;
  for (const s of stacks) for (const i of B.free) { if (ty[i] >= 0 || !B.nb[i].some(j => pr.dist[j] >= 0)) continue; ty[i] = s.k; lv[i] = s.l; let m = RULES.measure(C, ty, lv, turns); const r = SIM.R; if (!m && !r.jam) m = r.no * .001; clearC(i); if (m > b) { b = m; bi = i; bs = s; } }
  compute(); if (bi < 0) { hint = { i: -1, txt: '« N’y ajoute plus rien », dirait Théodule. Déplace, plutôt.' }; } else { sel = stacks.indexOf(bs); selB = -1; hint = { i: bi, txt: `Là, peut-être : <b>${GE[IDS[bs.k]].n}</b>. ${GE[IDS[bs.k]].t}` }; const col = floor(sel / L.rows) * 51; scrollX = clamp(col - 150, 0, maxScroll()); } tell(); Snd.play('tic', 5, .4);
}

/* ===================================================================== doigt */
const D = { on: false, id: null, x: 0, y: 0, x0: 0, y0: 0, k: '', u: -1, g: -1, l: 0, from: -1, cell: -1, st: -1, sc: 0, moved: false, ax: 0, ay: 0 };
const maxScroll = () => max(0, Math.ceil(stacks.length / L.rows) * 51 + 12 - 360);
const cellAt = (x, y, r) => { let b = -1, bd = r * L.p; const c = C.B.c; for (let i = 0; i < c.length; i++) { const d = hypot(L.ox + c[i].px * L.p - x, L.oy + c[i].py * L.p - y); if (d < bd) { bd = d; b = i; } } return b; };
const isFree = i => i >= 0 && C.B.free.includes(i) && !C.lock[i];
const stackAt = (x, y) => { if (y < L.tray - 2 || y > L.tray + L.rows * 51 + 3) return -1; const i = floor((x - 6 + scrollX) / 51) * L.rows + clamp(floor((y - L.tray) / 51), 0, L.rows - 1); return i >= 0 && i < stacks.length ? i : -1; };
const pad = $('pad'), PX = e => (e.clientX - VT.ox) / VT.css, PY = e => e.clientY / VT.css;
function grab(u, from) { const g = R.inv.find(q => q.u === u); D.k = 'drag'; D.u = u; D.g = g.k; D.l = g.l; D.from = from; D.ax = D.x; D.ay = D.y - 20; hint = null; if (from >= 0) { clearC(from); compute(); } sel = stacks.findIndex(s => s.k === g.k && s.l === g.l); selB = -1; tell(`<b>${GE[IDS[g.k]].n}</b> ${GE[IDS[g.k]].t}`); Snd.play('tic', 3, .5); vib(8); }
function down(e) {
  if (D.on) return; Snd.init(); D.on = true; D.id = e.pointerId; D.x = D.x0 = PX(e); D.y = D.y0 = PY(e); D.moved = false; D.k = ''; D.st = D.cell = -1; try { pad.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault();
  if (mode === 'run') { run.fast = 1; return; } if (mode === 'intro') return introEnd();
  if (mode === 'hub') { const g = gh.reduce((a, q) => q.id && abs(q.x - D.x) < 56 && D.y < yB && D.y > 60 && (!a || abs(q.x - D.x) < abs(a.x - D.x)) ? q : a, null); if (g) talk(g.id); return; }
  if (mode !== 'build') return; D.st = stackAt(D.x, D.y); D.sc = scrollX; scrollV = 0; if (D.st < 0) { D.cell = cellAt(D.x, D.y, .56); if (D.y > L.by - 24 && D.y < L.by - 2 && D.cell < 0) { pvw = clamp(1 + floor((D.x - 16) / 328 * pr.n), 1, max(1, pr.n)); D.k = 'bars'; tell(`Coup ${pvw} : ${pr.P[pvw]} × ${pr.S[pvw]}`); } }
}
function move(e) {
  if (!D.on || e.pointerId !== D.id) return; const x = PX(e), y = PY(e), dx = x - D.x0, dy = y - D.y0; if (hypot(dx, dy) > 7) D.moved = true; if (D.k === 'scroll') scrollV = (D.x - x) * 60; D.x = x; D.y = y; if (mode !== 'build') return;
  if (D.k === 'bars') { pvw = clamp(1 + floor((x - 16) / 328 * pr.n), 1, max(1, pr.n)); tell(`Coup ${pvw} : ${pr.P[pvw]} × ${pr.S[pvw]}`); return; }
  if (!D.k && D.moved) { if (D.st >= 0) { if (abs(dx) > abs(dy) * 1.15 && maxScroll() > 0) D.k = 'scroll'; else grab(stacks[D.st].u[0], -1); } else if (D.cell >= 0 && own[D.cell] >= 0) grab(own[D.cell], D.cell); else D.k = 'none'; }
  if (D.k === 'scroll') scrollX = clamp(D.sc - dx, 0, maxScroll()); if (D.k === 'drag') { const c = cellAt(D.x, D.y - 26, .8); D.cell = isFree(c) ? c : -1; }
}
function up(e) {
  if (!D.on || e.pointerId !== D.id) return; D.on = false; if (mode !== 'build') return; const k = D.k; D.k = '';
  if (k === 'drag') drop(D.cell); else if (!k && !D.moved) {
    if (D.st >= 0) { const s = D.st === sel ? -1 : D.st; sel = s; selB = -1; hint = null; tell(); Snd.play('tic', 0, .4); }
    else if (D.cell >= 0) {
      const i = D.cell;
      if (sel >= 0 && isFree(i) && ty[i] < 0) { place(i, stacks[sel].u[0]); landed(i); } else if (ty[i] >= 0) { selB = selB === i ? -1 : i; sel = -1; hint = null; tell(); Snd.play('tic', 0, .4); if (pr.dist[i] >= 0) Snd.gear(pr.dist[i], pr.dir[i], .3); } else { const q = C.B.c[i].k; sel = selB = -1; tell(q === 'S' || q === 'D' ? 'Le ressort. C’est ton temps qui le tend. Il donne 1.' : q === 'A' ? 'L’autre cadran. Il donne 3, une fois relié.' : q === 'L' ? 'Clair de lune : un rouage posé ici compte double.' : q === 'N' ? 'Dans l’ombre : un rouage posé ici ne donne rien, mais il entraîne.' : null); }
    } else { sel = selB = -1; hint = null; tell(); }
  }
}
function landed(i) { bump[i] = 1; const x = L.ox + C.B.c[i].px * L.p, y = L.oy + C.B.c[i].py * L.p; Snd.play('clac', 0, .7); vib(14); changed(); if (pr.dist[i] >= 0 && !pr.jam) { Snd.gear(pr.dist[i], pr.dir[i], .5); burst(x, y, 6, 60, pr.dir[i] > 0 ? 0 : 1, 5); } }
function drop(i) {
  const f = D.from; if (i >= 0) { const o = own[i]; if (o >= 0 && f >= 0) place(f, o); else if (o >= 0) clearC(i); place(i, D.u); if (!stacks.some(s => s.k === D.g && s.l === D.l)) sel = -1; landed(i); if (S.tut < 1 || f >= 0) sel = -1; selB = -1; tell(); } else { if (f >= 0) Snd.play('tac', 0, .5); sel = -1; changed(); }
}
pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move); pad.addEventListener('pointerup', up);
pad.addEventListener('pointercancel', e => { if (D.on && e.pointerId === D.id) { D.on = false; if (D.k === 'drag') drop(D.from); D.k = ''; } });
pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); addEventListener('contextmenu', e => e.preventDefault());

/* ===================================================================== etabli : dessin */
function drawBoard(dt) {
  const B = C.B, p = L.p, c = B.c, n = B.n, bld = mode === 'build', run1 = mode === 'run', ox = L.ox + (shake > 0 ? sin(T * 90) * shake * 7 : 0), oy = L.oy, rg = G.rgba;
  for (let i = 0; i < n; i++) G.spr('shade', ox + c[i].px * p + 2, oy + c[i].py * p + 5, p * 1.5, p * 1.5, 0, rg(0, 0, 0, .55));
  for (let i = 0; i < n; i++) G.spr('disc', ox + c[i].px * p, oy + c[i].py * p, p * 1.27, p * 1.27, 0, rg(.62, .43, .19, 1));
  for (let i = 0; i < n; i++) G.spr('disc', ox + c[i].px * p, oy + c[i].py * p + .6, p * 1.21, p * 1.21, 0, rg(.215, .145, .085, 1));
  const dr = D.on && D.k === 'drag';
  for (let i = 0; i < n; i++) {
    const x = ox + c[i].px * p, y = oy + c[i].py * p, k = c[i].k; if (k === 'S' || k === 'D' || k === 'A') continue;
    if (k === 'L') { G.spr('glow', x, y, p * 1.5, p * 1.5, 0, rg(.20, .26, .34, 0)); G.spr('moon', x, y - p * .02, p * .8, p * .8, -.3, rg(.62, .72, .82, .8)); } else if (k === 'N') { G.spr('disc', x, y, p * .92, p * .92, 0, rg(0, 0, 0, .5)); G.spr('hatch', x, y, p, p, 0, rg(.10, .10, .12, .3)); }
    G.spr('peg', x, y, p * .96, p * .96, 0, rg(1, 1, 1, 1));
    if ((dr || sel >= 0) && bld && ty[i] < 0) { let near = false; for (const b of B.nb[i]) if (pr.dist[b] >= 0) near = true; if (near) { const a = .30 + .14 * sin(T * 4); G.spr('ring', x, y, p * .98, p * .98, 0, rg(a, a * .72, a * .3, 0)); } }
  }
  // courroies tendues
  for (let i = 0; i < n; i++) if (ty[i] >= 0 && SIM.BELT(ty[i])) for (const b of B.nb[i]) if (pr.dist[b] >= 0 && pr.dist[i] >= 0) { const dx = c[b].px - c[i].px, dy = c[b].py - c[i].py, a = Math.atan2(dy, dx), mx = ox + (c[i].px + dx / 2) * p, my = oy + (c[i].py + dy / 2) * p; for (const s of [-.33, .33]) G.spr('px', mx - sin(a) * s * p, my + cos(a) * s * p, p, p * .075, a, rg(.17, .09, .05, 1)); }
  const dth = bld ? (pr.jam ? 0 : dt * .42) : 0; theta += dth; const jamS = pr.jam ? sin(T * 40) * .025 : 0;
  for (let i = 0; i < n; i++) {
    const k = c[i].k, on = ty[i] >= 0 || k === 'S' || k === 'D' || k === 'A'; if (!on) continue; const x = ox + c[i].px * p, y = oy + c[i].py * p, w = pr.dist[i] >= 0 && !pr.jam;
    glow[i] = max(0, glow[i] - dt * 2.6); bump[i] = max(0, bump[i] - dt * 4); pop[i] = max(0, pop[i] - dt * 1.3); if (gone[i] > 0) continue;
    if (w && bld) ang[i] += dth * pr.dir[i]; const base = (pr.dist[i] & 1) ? PI / 12 : 0, belt = ty[i] >= 0 && SIM.BELT(ty[i]), g = k === 'S' || k === 'D' ? 'ressort' : k === 'A' ? 'ami' : ty[i];
    const br = (w ? .93 : pr.jam && (i === pr.ja || i === pr.jb) ? .9 : .52) + glow[i] * .3, d = p * (belt ? .84 : .985) * (1 + bump[i] * .13 + glow[i] * .045);
    G.gear(g, x, y, d, ang[i] + base + (pr.jam ? jamS * (i & 1 ? 1 : -1) : 0), br, w ? pr.dir[i] : 1, w ? .10 + glow[i] * .75 : 0, 1);
    if (pr.jam && (i === pr.ja || i === pr.jb)) G.spr('ring', x, y, p * 1.1, p * 1.1, 0, rg(.8, .12, .05, 0));
  }
  for (let i = 0; i < n; i++) {
    const x = ox + c[i].px * p, y = oy + c[i].py * p; if (C.lock[i]) G.spr('dot', x + p * .33, y - p * .33, 7, 7, 0, rg(.75, .77, .8, 1)); if (lv[i]) G.spr('spark', x - p * .27, y - p * .29, 15, 15, T * .4, rg(1, .95, .8, .2)); if (i === selB) G.spr('ring', x, y, p * 1.12, p * 1.12, 0, rg(1, .85, .5, .1));
    if (bld && pr.dist[i] >= 0 && !pr.jam && !dr && (ty[i] >= 0 || c[i].k === 'A')) { const v = pr.val[pvw * NM + i], q = pr.dir[i] > 0 ? COL.P : COL.S, by = y + p * .30, w = v > 99 ? 24 : v > 9 ? 19 : 14; G.spr('dot', x, by, w + 5, 18, 0, rg(.03, .07, .065, .86)); G.num(v, x, by, 14.5, 0, rg(q[0], q[1], q[2], 1)); }
  }
  if (hint && hint.i >= 0) { const q = c[hint.i], s = stacks[sel]; if (s) G.gear(s.k, ox + q.px * p, oy + q.py * p, p * (.95 + .03 * sin(T * 5)), 0, 1, 1, .25, .62); }
  if (run1) for (let i = 0; i < n; i++) if (pop[i] > 0) { const x = ox + c[i].px * p, e = 1 - pop[i], y = oy + c[i].py * p - 5 - 24 * (1 - (1 - min(1, e * 1.6)) ** 2), a = min(1, pop[i] * 2.5), q = pr.dir[i] > 0 ? COL.P : COL.S, h = 20 + 6 * max(0, 1 - e * 6) + min(10, pv_[i] * .35); G.num(pv_[i], x + 1, y + 1.5, h, 0, rg(0, 0, 0, a * .7)); G.num(pv_[i], x, y, h, 0, rg(q[0] * a, q[1] * a, q[2] * a, a)); }
}
const gone = new Float32Array(NM), pv_ = new Float64Array(NM);
/* jauge : la prevision est exacte ; reperes demi, juste, pleine */
function drawGauge(tot, P, S_, c, k) {
  const y = L.y0 + 16, x0 = 84, w = 262, rg = G.rgba, F = C.full, f = clamp(tot / F, 0, 1), ps = L.y0 - 22; const a = k === undefined ? 0 : k; G.spr('px', 180, L.y0 - 19, 360, 34, 0, rg(.024, .07, .063, .86));
  G.num(P, 60, ps + 4, 23 + a * 6, -1, rg(1, .74, .36, 1)); G.num(0, 0, -99, 1, 0, 0); G.spr('a×', 119, ps + 5, 15, 25, 0, rg(.95, .93, .82, 1)); G.num(S_, 166, ps + 4, 23 + a * 6, -1, rg(.52, .84, 1, 1)); G.spr('a=', 236, ps + 5, 15, 25, 0, rg(.95, .93, .82, 1)); G.num(c, 252, ps + 4, 23 + a * 8, -1, rg(1, .97, .86, 1));
  G.num(tot, 76, y, 20, 1, rg(1, .97, .86, 1)); G.spr('px', x0 + w / 2, y, w + 4, 14, 0, rg(.02, .05, .045, .92)); const gd = C.goal / F, hf = gd / 2, t = tot >= F ? 3 : tot >= C.goal ? 2 : tot >= C.goal / 2 ? 1 : 0, q = [[.50, .34, .22], [.74, .48, .22], [.98, .72, .26], [1, .94, .74]][t];
  if (f > 0) { G.spr('px', x0 + w * f / 2, y, w * f, 10, 0, rg(q[0], q[1], q[2], 1)); G.spr('px', x0 + w * f / 2, y - 3, w * f, 2, 0, rg(.4, .4, .3, 0)); G.spr('glow', x0 + w * f, y, 34, 34, 0, rg(q[0] * .7, q[1] * .7, q[2] * .7, 0)); }
  for (let i = 0; i < 3; i++) { const g = i === 0 ? hf : i === 1 ? gd : 1, v = i === 1 ? C.goal : C.full, x = x0 + w * g, on = tot >= F * g - .5; G.spr('px', x, y, i ? 2.4 : 1.4, i ? 18 : 12, 0, on ? rg(1, 1, 1, 1) : rg(.75, .68, .5, .9)); if (i) G.num(v, i === 2 ? x + 2 : x, y + 15, 13, i === 2 ? 1 : 0, on ? rg(1, .95, .8, 1) : rg(.72, .70, .58, 1)); }
}
function drawBars(cur) {
  const n = pr.n; if (!n) return; const y1 = L.by - 4, h = 15, w = 328 / n, rg = G.rgba; let m = 1; for (let t = 1; t <= n; t++) m = max(m, pr.c[t], pr.cnt[t]); const cap = C.w === 'dormir' ? C.o.cap : 0; if (cap) m = max(m, cap * 1.1);
  for (let t = 1; t <= n; t++) { const x = 16 + (t - .5) * w, a = pr.c[t] / m * h, b = pr.cnt[t] / m * h, on = cur ? t <= cur : true, s = t === (cur || pvw); G.spr('px', x, y1 - h / 2, w - 2, h, 0, rg(.02, .05, .045, s ? .95 : .55)); G.spr('px', x, y1 - a / 2, w - 5, max(1, a), 0, rg(.26, .20, .15, .9)); if (on) G.spr('px', x, y1 - b / 2, w - 5, max(.5, b), 0, s ? rg(1, .86, .5, 1) : rg(.84, .62, .28, 1)); }
  if (cap) G.spr('px', 180, y1 - cap / m * h, 330, 1.3, 0, rg(.9, .3, .2, 1));
}
function drawTray() {
  if (!D.on && abs(scrollV) > 4) { scrollX = clamp(scrollX + scrollV / 60, 0, maxScroll()); scrollV *= .93; } const rg = G.rgba; G.spr('px', 180, L.tray + L.rows * 25.5, 352, L.rows * 51 + 4, 0, rg(0, 0, 0, .34));
  for (let i = 0; i < stacks.length; i++) { const x = 6 + floor(i / L.rows) * 51 + 25.5 - scrollX, y = L.tray + (i % L.rows) * 51 + 25.5; if (x < -30 || x > 390) continue; if (i === sel) G.spr('glow', x, y, 92, 92, 0, rg(.55, .36, .12, 0)); }
  for (let i = 0; i < stacks.length; i++) { const s = stacks[i], x = 6 + floor(i / L.rows) * 51 + 25.5 - scrollX, y = L.tray + (i % L.rows) * 51 + 25.5, h = D.on && D.k === 'drag' && D.from < 0 && s.u[0] === D.u; if (x < -30 || x > 390) continue; G.gear(s.k, x, y, i === sel ? 45 : 42, i === sel ? T * .6 : .1, h && s.u.length < 2 ? .3 : 1, 1, i === sel ? .12 : 0, 1); }
  for (let i = 0; i < stacks.length; i++) { const s = stacks[i], x = 6 + floor(i / L.rows) * 51 + 25.5 - scrollX, y = L.tray + (i % L.rows) * 51 + 25.5; if (x < -30 || x > 390) continue; if (s.l) G.spr('spark', x - 15, y - 15, 15, 15, .3, rg(1, .95, .8, .2)); if (s.u.length > 1) { G.spr('dot', x + 16, y + 16, 19, 19, 0, rg(.03, .08, .07, .95)); G.num(s.u.length, x + 16, y + 16, 15, 0, rg(1, .95, .82, 1)); } }
  const ms = maxScroll(); if (ms > 0) { G.spr('px', 180, L.tray + L.rows * 51 + 1.5, 300, 1.5, 0, rg(.1, .1, .08, .6)); G.spr('px', 30 + 60 + (scrollX / ms) * 180, L.tray + L.rows * 51 + 1.5, 120, 2, 0, rg(.8, .58, .28, 1)); }
}
function drawDrag(dt) {
  if (!(D.on && D.k === 'drag')) return; const w = 1 - Math.pow(.0000001, dt), c = D.cell; let x = D.x, y = D.y - 26; if (c >= 0) { x = L.ox + C.B.c[c].px * L.p; y = L.oy + C.B.c[c].py * L.p; } D.ax += (x - D.ax) * w; D.ay += (y - D.ay) * w;
  G.spr('shade', D.ax + 3, D.ay + 10, L.p * 1.4, L.p * 1.4, 0, G.rgba(0, 0, 0, .4)); if (c >= 0) G.spr('ring', x, y, L.p * 1.15, L.p * 1.15, 0, G.rgba(1, .8, .4, 0)); G.gear(D.g, D.ax, D.ay, L.p * 1.06, 0, 1.05, 1, .1, 1);
}

/* ===================================================================== la machine tourne */
const run = { st: '', t: 0, k: 0, ct: 0, i: 0, tot: 0, P: 0, S: 0, c: 0, kick: 0, fast: 0, wind: 0, h: 0, res: null, goalD: 0, fired: new Uint8Array(NM), done: false, base: new Float32Array(NM), pi: 0 };
function launch() {
  if (mode !== 'build' || $('cG').disabled) return; compute(); const p = pay(); run.pay = p; run.h = R.h; sel = selB = -1; hint = null; gone.fill(0); pop.fill(0);
  if (way) { if (way === 'rendre') run.res = RULES.finale(R, C, ty, lv); else { run.res = RULES.grant(R, Object.assign(C, { id: 'camille' }), ty, lv, turns, []); R.offer = null; } R.last = { way, t: run.res.t }; }
  else run.res = RULES.grant(R, C, ty, lv, turns, own.filter(u => u >= 0)); R.bld = null; if (S.tut < 1) S.tut = 1; S.seen[C.id] = max(S.seen[C.id] === undefined ? -1 : S.seen[C.id], run.res.t); R.pend = way ? '' : C.id; store();
  run.st = 'wind'; run.t = 0; run.wind = 0; run.i = 0; run.tot = run.P = run.S = run.c = 0; run.fast = 0; run.goalD = 0; run.kick = 0; run.nw = way === 'rendre' ? 6 : turns + pr.box; run.kAng = 0; for (let i = 0; i < C.B.n; i++) run.base[i] = ang[i] = Math.round(ang[i] / (PI / 6)) * PI / 6; show('run'); Snd.busy(1);
}
const ease = x => { x = clamp(x, 0, 1); const s = 1.9; x -= 1; return x * x * ((s + 1) * x + s) + 1; };
function springXY() { const q = C.B.c[C.B.springs[0]]; run.sx = L.ox + q.px * L.p; run.sy = L.oy + q.py * L.p; }
function tickRun(dt) {
  springXY(); run.t += dt; run.kick = max(0, run.kick - dt * 4); const B = C.B;
  if (run.st === 'wind') {
    const d = .30, k = floor(run.t / d); run.kAng = (floor(run.t / d) + ease((run.t % d) / .2)) * PI / 2;
    if (k > run.wind - 1 && run.wind < run.nw) { run.wind++; Snd.play('cran', run.wind - 3, .8); vib(18); glow[B.springs[0]] = 1; burst(run.sx, run.sy, 5, 50, 0, 5); if (way !== 'rendre' && !(R.freeUsed && 0)) { const paid = max(0, run.wind - (run.nw - run.pay)); if (paid > 0) { setT($('hN'), String(max(0, run.h - paid))); $('hrs').classList.remove('hit'); void $('hrs').offsetWidth; $('hrs').classList.add('hit'); } } }
    if (run.t > d * run.nw + .35) { run.st = 'go'; run.t = 0; run.ct = 9; run.i = 0; run.D = .1; }
    return;
  }
  if (run.st === 'go') {
    run.ct += dt;
    if (run.ct >= run.D) { // coup suivant
      if (run.i >= pr.n) { run.st = 'end'; run.t = 0; for (let i = 0; i < B.n; i++) ang[i] = run.base[i]; return finishRun(); }
      if (run.i > 0) for (let i = 0; i < B.n; i++) if (pr.live[run.i * NM + i]) run.base[i] += pr.dir[i] * PI / 6;
      run.i++; run.ct = 0; run.D = max(.30, .78 - .038 * run.i) * (run.fast ? .42 : 1); run.fired.fill(0); run.done = false; run.cP = run.cS = 0; Snd.play(run.i & 1 ? 'tic' : 'tac', 0, .5);
    }
    const t = run.i, row = t * NM, st = ease(run.ct / min(.24, run.D * .6)), sp = run.D * .62 / (1 + 9);
    for (let j = 0; j < pr.no; j++) {
      const i = pr.ord[j], lv1 = pr.live[row + i]; if (!lv1) continue; ang[i] = run.base[i] + pr.dir[i] * PI / 6 * st;
      if (!run.fired[i] && run.ct >= pr.dist[i] * sp) { run.fired[i] = 1; const v = pr.val[row + i], x = L.ox + B.c[i].px * L.p, y = L.oy + B.c[i].py * L.p; glow[i] = min(1, .45 + v * .03); if (v > 0) { pv_[i] = v; pop[i] = 1; if (pr.dir[i] > 0) run.cP += v; else run.cS += v; if (random() < .7) part(x, y, (random() - .5) * 60, -30, .55, 5 + min(8, v * .3), 4, pr.dir[i] > 0 ? 90 : 200, L.y0 - 8); }
        Snd.gear(pr.dist[i], pr.dir[i], min(.42, .10 + v * .012)); if (ty[i] === ID.timbre && t % 4 === 0) { Snd.play('bell', 0, .7, 1); burst(x, y, 14, 120, 0, 8); shake = .16; vib(40); } if ((ty[i] === ID.bulbe && t === 4) || (ty[i] === ID.toupie && t === 5)) burst(x, y, 16, 110, 0, 8); }
    }
    run.P += (min(run.cP, pr.P[t]) - run.P) * min(1, dt * 22); run.S += (min(run.cS, pr.S[t]) - run.S) * min(1, dt * 22);
    if (!run.done && run.ct >= run.D * .66) {
      run.done = true; run.P = pr.P[t]; run.S = pr.S[t]; run.c = pr.c[t]; run.kick = 1; const q = pr.cnt[t]; vib(q > 0 ? min(30, 8 + floor(q / C.goal * 60)) : 4);
      if (q > 0 && q / C.goal > .30) { shake = max(shake, .12); Snd.play('boom', 0, .5); }
      for (let i = 0; i < 5; i++) part(270, L.y0 - 8, (random() - .5) * 90, 10, .5, 7, 4, 84 + 262 * clamp((run.tot + q) / C.full, 0, 1), L.y0 + 16); if (C.o.orage && t % 3 === 0) { flash = 1; Snd.play('boom', -5, .9); }
      if (C.w === 'dormir' && pr.c[t] > C.o.cap) { Snd.play('jam', 0, .4); tellRun('Trop fort : réveil en sursaut.'); }
      if (t === 4 && pr.brk.length) { for (const i of pr.brk) { gone[i] = 1; const x = L.ox + B.c[i].px * L.p, y = L.oy + B.c[i].py * L.p; for (let j = 0; j < 9; j++) part(x, y, (random() - .5) * 220, -60 - random() * 130, .9, 10 + random() * 9, 3); } Snd.play('glass', 0, .9, 1); vib([10, 20, 30]); }
      run.add = q;
    }
    if (run.done && run.add) { const k = min(1, dt * 14), d = run.add * k; run.tot += d; run.add -= d; if (run.add < .5 || run.ct + dt >= run.D) { run.tot += run.add; run.add = 0; } if (!run.goalD && run.tot >= C.goal * .999) { run.goalD = 1; Snd.play('full', 0, .55, 1); vib([20, 40, 40]); burst(84 + 262 * C.goal / C.full, L.y0 + 16, 22, 130, 0, 8); const g = gh.find(g => g.ta > 0); if (g) { g.tg = .55; g.tf = 1; } } if (run.goalD === 1 && run.tot >= C.full * .999) { run.goalD = 2; Snd.play('full', 5, .6, 1); burst(344, L.y0 + 16, 30, 160, 2, 9); vib([30, 30, 60]); } }
  }
}
let flash = 0; const tellRun = s => { const e = $('rT'); e.textContent = fr(s); };
function drawKey() { if (run.st === 'wind') { const s = L.p * 1.15; G.spr('key', run.sx + 2, run.sy + 6, s, s, run.kAng, G.rgba(0, 0, 0, .45)); G.spr('key', run.sx, run.sy, s, s, run.kAng, G.rgba(.96, .72, .30, 1)); } }
function finishRun() { setTimeout(() => { Snd.busy(0); const g = gh.find(g => g.ta > 0), t = run.res.t; if (g) { g.tg = t >= 2 ? .5 : 0; g.tf = t >= 2 ? 1 : 0; } way ? finalTalk() : outcome(C.id, t, run.pay); }, 500); }

/* ===================================================================== textes : visites */
let seqL = [], seqI = 0, seqEnd = null, seqLock = 0;
function card(name, sub, txt, meta) { $('kN').innerHTML = fr(name) + (sub ? ` <small>${fr(sub)}</small>` : ''); const t = $('kT'); t.textContent = fr(txt); t.classList.remove('new'); void t.offsetWidth; t.classList.add('new'); $('kM').innerHTML = fr(meta || ''); Snd.play('paper', random() * 3 - 1, .5); }
function acts(a, col) { const k = $('kA'); k.className = col ? 'col' : ''; k.innerHTML = ''; for (const [t, f, go, sm] of a) { const b = el('button', fr(t) + (sm ? `<small>${fr(sm)}</small>` : ''), go ? 'go' : ''); b.onclick = () => { Snd.init(); Snd.play('tic', 4, .5); f(); }; k.appendChild(b); } top_(); }
const WHO = v => STORY.WHO[v.who === 'couple' ? 'couple' : v.who], linesOf = v => v.t2 && v.t2[0](id => R.res[id]) ? v.t2[1] : v.t;
function seq(name, sub, L_, end) { seqL = L_; seqI = 0; seqEnd = end; const next = () => { if (seqI < seqL.length) { card(name, sub, seqL[seqI++], ''); acts([[seqI < seqL.length ? 'Écouter' : 'Oui ?', next]]); } else seqEnd(); }; seq.next = next; next(); }
function talk(id) {
  const v = RULES.VI[id], w = WHO(v); show('talk'); focus(id); Snd.play('door', -5, .25, 1);
  if (R.heard === id) return ask(id); seq(w[0], w[1], linesOf(v), () => { R.heard = id; ask(id); });
}
function goalTxt(c) { const W = SIM.WISHES[c.wish] || { n: 'Réparer sa montre' }; return `<b>${W.n}.</b> Il faut ${nb(c.goal)}${c.w === 'dormir' ? `, sans dépasser ${nb(c.o.cap)} par coup` : ''}.`; }
function ask(id) {
  const v = RULES.VI[id], w = WHO(v), c = RULES.visit(R, id); if (v.last) return askLast(v);
  card(w[0], w[1], v.a, goalTxt(c)); acts([['Refuser', () => { if (R.night === 1 && id === 'theodule1' && !R.tw) { R.tw = 1; card(w[0], w[1], 'Non ? C’est permis. C’est même la leçon numéro deux. Mais regarde au moins à quoi ça ressemble.', ''); acts([['Refuser quand même', () => no(id)], ['Bon. Montre-moi', () => openBuild(id), 1]]); } else no(id); }], ['Construire son heure', () => openBuild(id), 1]]);
}
function no(id) { const v = RULES.VI[id], w = WHO(v); RULES.refuse(R, id); if (S.seen[id] === undefined) S.seen[id] = -1; R.bld = null; store(); const g = ghost(id); if (g) g.tg = 0; card(w[0], w[1], v.R, 'Tu gardes tes heures.'); acts([['Le laisser partir'.replace('Le laisser', 'Laisser'), () => { leave(id, 0); toHub(); }]]); }
const TN = ['Heure manquée', 'Heure fragile', 'Heure juste', 'Heure pleine'];
function outcome(id, t, p) {
  const v = RULES.VI[id], w = WHO(v); if (R.granted > clkN) { clkN = R.granted; clkA = 0; } C = null; show('talk'); focus(id); const g = ghost(id); if (g) { g.tx = 180; g.th = 244; }
  Snd.play(t >= 2 ? 'full' : 'sigh', t === 3 ? 3 : 0, .5, 1); card(w[0], w[1], [v.M, v.F, v.J, v.P][t], `<b>${TN[t]}.</b> ${p ? `Tu as donné ${p} heure${p > 1 ? 's' : ''}.` : 'Offerte par la maison.'}`);
  acts([['Au revoir', () => { leave(id, t); R.pend = ''; store(); if (R.over) return ending(R.over); R.offer ? gift(v) : toHub(); }, 1]]);
}
/* le mort s'efface ; s'il a eu son heure, sa lumiere va allumer une horloge au mur */
function leave(id, t) {
  const g = ghost(id); if (!g) return; g.ta = 0; g.id = ''; const i = min(clkN, 20) - 1, rs = max(1, yB / 318); if (t >= 2) { clkA = .01; const c = clkN <= 20 ? ATLAS.cc[i] : [180, 40]; for (let k = 0; k < 46; k++) part(g.x + (random() - .5) * 90, yB - 40 - random() * 150, (random() - .5) * 70, -20 - random() * 60, 1.1 + random() * .7, 4 + random() * 7, 4, c[0] * rs, c[1] * rs); setTimeout(() => { Snd.play('bell', 7, .28, 1); }, 1250); } else for (let k = 0; k < 14; k++) part(g.x + (random() - .5) * 90, yB - 40 - random() * 150, 0, -20, 1.2, 5, 1);
}
function gift(v) {
  show('gift'); const w = v ? WHO(v)[0] : ''; $('gN').textContent = v ? 'Ce qui reste' : 'Une trouvaille'; $('gT').textContent = fr(v ? `${v.who === 'filou' ? 'Filou laisse' : v.who === 'couple' ? 'Ils laissent' : w === 'Quelqu’un' ? 'On t’a laissé' : w + ' laisse'} quelques rouages sur l’établi. Gardes-en un.` : 'Trois rouages dans une boîte à biscuits. Un seul te plaît vraiment. Lequel ?');
  const u = $('gL'); u.innerHTML = ''; R.offer.forEach((k, i) => { const g = GE[IDS[k]], n = R.inv.filter(q => q.k === k).length, li = el('li', `<img src="${icon(k)}" alt=""><div><b>${g.n}</b><span>${fr(g.t)}</span>${g.r === 3 ? '<br><small>Relique</small>' : n ? `<br><small>Tu en as ${n}</small>` : S.gears[k] ? '' : '<br><small>Jamais vu</small>'}</div>`, 'r' + g.r); li.onclick = () => { S.gears[k] = 1; Snd.play('clac', 2, .8); Snd.play('cel', 7, .4, 1); vib(20); RULES.take(R, i); store(); after(); }; u.appendChild(li); });
  const after = () => R.dawn === 2 ? nextNight() : toHub(); $('gS').onclick = () => { RULES.take(R, -1); store(); after(); };
}

/* ===================================================================== nuits et matins */
const DATE = n => n < 8 ? `${24 + n} décembre` : n === 8 ? '1er janvier' : `${n - 7} janvier`;
function hud() { if (!R) return; setT($('hN'), String(R.h)); $('hrs').classList.toggle('low', R.h < 10); const m = STORY.NIGHTS[R.mods[R.night]]; setT($('nt'), R.dawn ? 'Au matin' : R.night ? (R.mods[R.night] === 'calme' ? NUIT[R.night] : m[0]) : ''); }
function sync() { clkN = R.granted; clkA = 1; lifeN = R.life; }
function veil(f) { const v = $('veil'); v.classList.add('on'); setTimeout(() => { f(); setTimeout(() => v.classList.remove('on'), 60); }, 460); }
function nightIntro() {
  RULES.startNight(R); store(); dayT = 0; day = 0; sync(); hud(); C = null; for (const g of gh) { g.ta = g.a = 0; g.id = ''; } const m = STORY.NIGHTS[R.mods[R.night]]; $('iN').textContent = NUIT[R.night]; $('iT').textContent = m[0] === 'Nuit calme' ? DATE(R.night) : m[0]; $('iX').textContent = fr(R.night === 1 ? 'Douze nuits, de Noël aux Rois. Quelqu’un frappe.' : m[1]); show('intro'); Snd.play('bell', -12, .45, 1); introT = performance.now();
}
let introT = 0; function introEnd() { if (performance.now() - introT < 500) return; toHub(); }
$('intro').addEventListener('pointerdown', introEnd);
function toHub() {
  C = null; if (R.over) return ending(R.over); hud(); if (R.night === 12) { if (R.last) return finalTalk(); show('talk'); const g = solo('camille'); g.g = g.tg = .12; Snd.play('door', -5, .4, 1); const v = RULES.VI.camille; return seq('Camille', '', v.t, () => askLast(v)); }
  show('hub'); castHub(); const u = $('hL'); u.innerHTML = '';
  for (const id of R.q) { const v = RULES.VI[id], w = WHO(v), c = RULES.visit(R, id), W = SIM.WISHES[c.wish] || { n: 'Réparer sa montre' }; const li = el('li', `<b>${w[0]}</b><em>${W.n}</em><i>${w[1]}</i><u>${nb(c.goal)}</u>`); li.onclick = () => { Snd.init(); talk(id); }; u.appendChild(li); }
  const e = $('hE'); e.textContent = R.q.length ? 'Fermer l’atelier pour la nuit' : 'Attendre le matin'; e.className = R.q.length ? '' : 'go'; e.onclick = () => { if (R.q.length && !e.dataset.k) { e.dataset.k = 1; e.textContent = fr(R.q.length > 1 ? `${R.q.length} personnes attendent encore. Fermer quand même ?` : 'Quelqu’un attend encore. Fermer quand même ?'); return; } e.dataset.k = ''; for (const id of R.q) if (S.seen[id] === undefined) S.seen[id] = -1; R.nl = R.log.filter(l => l[0] === R.night && l[2] >= 2).length; RULES.endNight(R); store(); veil(morning); }; e.dataset.k = ''; top_();
}
const MORNING = ['La neige a fondu sur le seuil. Personne n’a laissé de traces.', 'Le laitier passe. Lui, il laisse des traces.', 'Tu dors une heure sur le tabouret. Le reste de la journée est à toi.', 'Il fait un froid clair. Quelque part, quelqu’un râpe une carotte.', 'Les horloges du mur ne sont pas d’accord entre elles. C’est bon signe.', 'Un rayon de soleil visite l’atelier, tiroir par tiroir.', 'Le camion de sable est passé. La rue crisse comme du sucre.', 'Tu ouvres le volet. La ville n’a rien remarqué. Elle a juste mieux dormi.'];
function morning() {
  dayT = 1; day = 1; sync(); C = null; for (const g of gh) { g.ta = g.a = 0; g.id = ''; } show('dawn'); hud(); if (R.dawn === 2) return R.offer ? gift(null) : nextNight(); $('dN').innerHTML = `Matin du ${DATE(R.night + 1)}`; $('dT').textContent = fr(MORNING[(R.night * 3 + (R.s & 7)) % MORNING.length] + (R.gain ? ` Tu récupères ${R.gain} heure${R.gain > 1 ? 's' : ''}.` : '')) ;
  const u = $('dL'); u.innerHTML = ''; const LF = STORY.LIFE[R.life], opt = { dormir: ['Dormir', `Te rend ${RULES.SLEEP} heures.`, ''], polir: ['Polir deux rouages', 'Chacun donnera 3 de plus.', ''], chiner: ['Aller chiner', 'Trois rouages plus fins, un à choisir.', ''], vivre: LF ? [LF.t, LF.p, 'Du temps pour toi.'] : null };
  for (const k of R.dopt) { const d = STORY.DAY.find(x => x.id === k), o = d ? [d.t, d.h ? `Te rend ${d.h} heures.` : 'Un rouage rare à choisir.', 'Prendre des nouvelles.'] : opt[k]; if (!o) continue; const li = el('li', `<div><b>${fr(o[0])}</b><span>${fr(o[1])}</span>${o[2] ? `<em>${fr(o[2])}</em>` : ''}</div>`); li.onclick = () => { Snd.init(); Snd.play('tic', 4, .5); pickDay(k); }; u.appendChild(li); }
}
function pickDay(k) {
  if (k === 'polir') return polish(); const L_ = STORY.LIFE[R.life], d = STORY.DAY.find(x => x.id === k); RULES.dawn(R, k); if (k === 'vivre' && L_.gear) S.gears[ID[L_.gear]] = 1; store(); hud(); sync();
  if (k === 'chiner') return gift(null); show('talk'); if (k === 'vivre') { const n = R.life === 1 || R.life === 4 ? 'odile' : R.life === 2 || R.life === 6 ? 'basile' : ''; if (n) { const g = solo(n); g.live = 1; } Snd.play('full', -3, .35, 1); card(L_.t, '', L_.x, `<b>${L_.p}</b>`); } else if (d) card(d.t, '', d.x, d.h ? `<b>${d.h} heures te reviennent.</b>` : ''); else card('Dormir', '', ['Tu dors jusqu’à midi. Tu rêves que tu es en retard, puis que ce n’est pas grave.', 'Tu dors sans rêve, la joue sur le bras. À ton réveil, une couverture. Tu ne te rappelles pas l’avoir prise.', 'Tu dors comme une pendule arrêtée : avec exactitude.', 'Tu ne fais rien, très bien, pendant toute la journée.'][R.night % 4], `<b>${RULES.SLEEP} heures te reviennent.</b>`);
  acts([['La nuit tombe', () => { gh.forEach(g => { g.live = 0; }); R.offer ? gift(null) : nextNight(); }, 1]]);
}
function nextNight() { gh.forEach(g => { g.live = 0; }); veil(() => nightIntro()); }
let pSel = [];
function polish() {
  show('polish'); pSel = []; const u = $('pL'), m = new Map(); u.innerHTML = ''; for (const g of R.inv) if (!g.l) { const e = m.get(g.k) || { k: g.k, u: [] }; e.u.push(g.u); m.set(g.k, e); } const b = $('pG'); b.disabled = false; b.textContent = 'Revenir';
  for (const s of [...m.values()].sort((a, c) => a.k - c.k)) for (const id of s.u.slice(0, 2)) { const li = el('li', `<img src="${icon(s.k)}" alt="">${GE[IDS[s.k]].n.replace(/ (de|du|à) .*| d’.*/, '')}`); li.onclick = () => { const i = pSel.indexOf(id); if (i >= 0) { pSel.splice(i, 1); li.className = ''; } else { if (pSel.length > 1) return; pSel.push(id); li.className = 'on'; } Snd.play('tic', pSel.length * 3, .5); b.textContent = pSel.length ? `Polir (${pSel.length} sur 2)` : 'Revenir'; }; u.appendChild(li); }
  b.onclick = () => { if (!pSel.length) return morning(); RULES.dawn(R, 'polir', pSel); store(); Snd.play('cel', 12, .5, 1); show('talk'); card('L’établi au soleil', '', 'Tu polis sans te presser. Le laiton rend la lumière qu’on lui donne, un peu plus chaude.', `<b>${pSel.length > 1 ? 'Deux rouages gagnent' : 'Un rouage gagne'} 3.</b>`); acts([['La nuit tombe', nextNight, 1]]); };
}

/* ===================================================================== derniere nuit et fins */
function askLast(v) { show('talk'); if (!gh.some(g => g.id === '*' && g.ta)) { const g = solo('camille'); g.g = g.tg = .12; } card('Camille', '', v.a, ''); acts(STORY.FINAL.filter(f => f.k !== 'offrir' || R.h > 1).map(f => [f.b, () => { if (f.k === 'partir') { R.last = { way: 'partir', t: 0 }; store(); finalTalk(); } else openBuild('camille', f.k); }, 0, f.x]), 1); }
function finalTalk() {
  const l = R.last, x = STORY.FINAL_TXT[l.way]; way = ''; C = null; show('talk'); let g = gh.find(g => g.id === '*' && g.ta); if (!g) g = solo('camille'); g.tx = 180; g.th = 244; g.tg = .4; g.tf = 1; hud();
  card('Camille', '', x[l.way === 'partir' ? 0 : l.t >= 2 ? 0 : 1], ''); acts([['Le jour se lève', () => { g.ta = 0; g.id = ''; for (let k = 0; k < 60; k++) part(180 + (random() - .5) * 90, yB - 40 - random() * 170, (random() - .5) * 40, -30 - random() * 50, 1.4 + random(), 4 + random() * 7, k & 1 ? 0 : 2); Snd.play('full', 3, .6, 1); const e = RULES.ending(R, l.way, l.t); store(); setTimeout(() => ending(e), 1500); $('kA').innerHTML = ''; }, 1]]);
}
function ending(e) {
  R.over = e; const first = !S.ends[e]; if (!R.fini) { R.fini = 1; S.ends[e] = (S.ends[e] || 0) + 1; S.runs++; store(); } veil(() => {
    dayT = day = e === 'treize' ? 0 : 1; sync(); show('end'); Snd.mood(2); const E = STORY.ENDINGS[e]; $('eN').textContent = E[0]; $('eT').innerHTML = E.slice(1).map(p => `<p>${fr(p)}</p>`).join(''); $('eP').innerHTML = RULES.epilogue(R).map(p => `<li>${fr(p)}</li>`).join('');
    const r = [['Heures données', R.given], ['Heures gardées', R.h], ['Heures offertes, justes ou pleines', R.granted], ['Refus', R.refused], ['Fins connues', `${endN()} sur ${Object.keys(STORY.ENDINGS).length}`]]; $('eS').innerHTML = r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') + (first && endN() <= 3 ? `<dt>Un nouvel atelier de départ t’attend</dt><dd></dd>` : ''); $('end').firstElementChild.scrollTop = 0;
    $('eG').onclick = () => { S.R = R = null; store(); veil(title); };
  });
}

/* ===================================================================== titre, menus */
function title() {
  for (const g of gh) { g.ta = g.a = 0; g.id = ''; } C = null; dayT = day = 0; clkN = R ? R.granted : min(20, Object.values(S.seen).filter(v => v >= 2).length); lifeN = R ? R.life : 0; clkA = 1; demoSet(); show('title'); const g = gh[0]; g.id = 'demo'; g.n = ['theodule', 'filou', 'jeanne', 'emile', 'iris', 'celestin', 'rose'][S.runs ? random() * 7 | 0 : 0]; g.x = g.tx = 180; g.h = g.th = 1; g.ta = 0;
  $('tGo').textContent = R ? (R.night ? `Reprendre, ${NUIT[R.night].toLowerCase()}` : 'Reprendre') : 'Ouvrir l’atelier'; $('tNew').style.display = R ? '' : 'none'; top_(); $('tS').textContent = fr(R ? `Il te reste ${R.h} heures.` : S.runs ? `${endN()} fin${endN() > 1 ? 's' : ''} sur ${Object.keys(STORY.ENDINGS).length}. On frappe encore.` : 'Douze nuits. Ils ne demandent qu’une heure.');
}
function begin(kit) { const s = {}; for (const k in S.seen) s[k] = 1; S.R = R = RULES.newRun((Date.now() ^ random() * 1e9) | 0, kit, s); for (const g of R.inv) S.gears[g.k] = 1; store(); closeS(); veil(nightIntro); }
function newGame() { if (!endN()) return begin('apprenti'); sheet('<h2>Quel atelier ?</h2><p>Chaque établi a son caractère.</p><ul>' + Object.entries(RULES.KITS).map(([k, v]) => `<li class="lk ${endN() < v.need ? 'no' : ''}" data-k="${k}"><img src="${icon(ID[{ apprenti: 'laiton', chaine: 'tige', verrier: 'verre', lapidaire: 'rubis', sonneur: 'timbre' }[k]])}" alt=""><div><b>${v.n}</b><br>${endN() < v.need ? `Après ${v.need} fin${v.need > 1 ? 's' : ''} différente${v.need > 1 ? 's' : ''}.` : fr(v.t)}</div></li>`).join('') + '</ul>'); $('sB').querySelectorAll('li').forEach(li => { li.onclick = () => { if (!li.classList.contains('no')) begin(li.dataset.k); }; }); }
function resume() { sync(); if (R.over) return ending(R.over); if (!R.night) return veil(nightIntro); if (R.dawn) return veil(R.dawn === 2 && !R.offer ? nightIntro : morning); if (R.pend) { const id = R.pend; veil(() => { show('talk'); castOne(id); outcome(id, R.res[id], (R.log[R.log.length - 1] || [])[3] || 0); }); return; } if (R.offer) { const l = R.log[R.log.length - 1]; veil(() => { hud(); gift(RULES.VI[l[1]]); }); return; } veil(() => { dayT = day = 0; for (const g of gh) { g.a = g.ta = 0; g.id = ''; } if (R.night === 12 && R.bld && R.bld.way && !R.last) { hud(); solo('camille'); return openBuild('camille', R.bld.way); } toHub(); }); }
function castOne(id) { for (const g of gh) { g.a = g.ta = 0; g.id = ''; } const g = gh[0]; g.id = id; g.n = who(id); g.x = g.tx = 180; g.h = g.th = 244; g.ta = 1; hud(); }
function sheet(h) { $('sB').innerHTML = h; $('app').dataset.s = 1; $('sheet').firstElementChild.scrollTop = 0; Snd.play('paper', 0, .6); } const closeS = () => { $('app').dataset.s = ''; };
function settings() {
  const inG = mode !== 'title' && R; sheet(`<h2>${inG ? 'Pause' : 'Réglages'}</h2>${inG ? '<p>Ta partie est sauvegardée à chaque geste.</p>' : ''}<button id="oS">${S.snd ? 'Son activé' : 'Son coupé'}</button><button id="oV">${S.vib ? 'Vibrations activées' : 'Vibrations coupées'}</button>${inG ? '<button id="oH">Comment ça marche</button><button id="oT">Revenir au titre</button>' : '<button id="oH">Comment ça marche</button>'}`);
  $('oS').onclick = () => { S.snd ^= 1; Snd.set(!!S.snd); store(); settings(); }; $('oV').onclick = () => { S.vib ^= 1; store(); vib(30); settings(); }; $('oH').onclick = help; if ($('oT')) $('oT').onclick = () => { closeS(); store(); veil(title); };
}
const help = () => sheet(fr('<h2>Comment ça marche</h2><h3>Le mécanisme</h3><p>Le ressort bleu entraîne tout ce qui le touche, de proche en proche. Deux rouages voisins tournent en sens contraire.</p><p>Un rouage qui tourne à droite donne du Présent (ambre). À gauche, du Passé (bleu). À chaque coup, on multiplie les deux : Présent × Passé.</p><p>Trois rouages qui se touchent tous se bloquent, comme de vrais engrenages. Une courroie fait tourner ses voisins dans son propre sens.</p><h3>La clé</h3><p>Un tour de clé donne 2 coups et te coûte 1 heure. Les petits traits sous les chiffres te disent ce que chaque nombre de tours atteindrait : cuivre pour une heure fragile, or pour une heure juste, blanc pour une heure pleine.</p><p>La prévision est exacte. Fais glisser le doigt sur les barres pour lire chaque coup.</p><h3>Les rouages</h3><p>Ceux que tu prêtes pour une heure te reviennent au matin. Pense aux visiteurs suivants.</p><h3>Refuser</h3><p>Refuser est permis, et parfois juste. Si tes heures tombent à zéro, l’atelier ferme. En garder pour toi n’est pas tricher.</p>'));
function book() {
  const E = Object.entries(STORY.ENDINGS), W = {}; for (const v of STORY.V) if (S.seen[v.id] !== undefined && v.who !== 'couple') { const k = v.who === 'passant' ? null : v.who; if (k) W[k] = max(W[k] === undefined ? -1 : W[k], S.seen[v.id]); } const all = Object.keys(STORY.WHO).filter(k => k !== 'passant' && k !== 'couple');
  sheet(`<h2>Le registre</h2><h3>Visiteurs, ${Object.keys(W).length} sur ${all.length}</h3><ul>${all.map(k => W[k] === undefined ? '<li class="no">…</li>' : `<li><div><b>${STORY.WHO[k][0]}</b> ${STORY.WHO[k][1]}<br>${fr(['Refus', 'Heure manquée', 'Heure fragile', 'Heure juste', 'Heure pleine'][W[k] + 1])}</div></li>`).join('')}</ul><h3>Fins, ${endN()} sur ${E.length}</h3><ul>${E.map(([k, v]) => S.ends[k] ? `<li><b>${v[0]}</b></li>` : '<li class="no">…</li>').join('')}</ul><h3>Rouages, ${Object.keys(S.gears).length} sur ${IDS.length}</h3><ul>${IDS.map((k, i) => S.gears[i] ? `<li><img src="${icon(i)}" alt=""><div><b>${GE[k].n}</b><br>${fr(GE[k].t)}</div></li>` : '<li class="no">…</li>').join('')}</ul>`);
}
/* icones des rouages pour la page : eclairees une fois, a la demande */
const IC = {}; let icC;
function icon(k) {
  if (IC[k]) return IC[k]; const im = G.img(), s = ATLAS.gears[k], n = 132; if (!icC) { icC = document.createElement('canvas'); icC.width = icC.height = n; icC.g = icC.getContext('2d', { willReadFrequently: true }); const m = document.createElement('canvas'); m.width = 256; m.height = 128; const q = m.getContext('2d'); q.drawImage(im.norms, ATLAS.matcap[0], ATLAS.matcap[1], 256, 128, 0, 0, 256, 128); icC.m = q.getImageData(0, 0, 256, 128).data; }
  const g = icC.g, get = i => { g.clearRect(0, 0, n, n); g.drawImage(i, s[0] * 2048, s[1] * 1024, 200, 200, 0, 0, n, n); return g.getImageData(0, 0, n, n); }, a = get(im.gears), b = get(im.norms).data, d = a.data, m = icC.m;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const x = b[i] / 127.5 - 1, y = b[i + 1] / 127.5 - 1, me = b[i + 2] > 127, u = clamp(64 + x * 60 + (me ? 0 : 128), 0, 255) | 0, v = clamp(64 - y * 60, 0, 127) | 0, o = (v * 256 + u) * 4, k2 = me ? 1.24 : .95; for (let c = 0; c < 3; c++) { const q = m[o + c] / 255; d[i + c] = min(255, d[i + c] * q * k2 + q * q * q * .10 * b[i + 2]); } }
  g.putImageData(a, 0, 0); return IC[k] = icC.toDataURL();
}
const click = (id, f) => $(id).addEventListener('click', () => { Snd.init(); Snd.play('tic', 4, .5); f(); });
click('tGo', () => R ? resume() : newGame()); click('tNew', () => { sheet('<h2>Recommencer ?</h2><p>La partie en cours sera perdue. Le registre, lui, garde tout.</p><button id="yN">Commencer une nouvelle partie</button>'); $('yN').onclick = () => { S.R = R = null; store(); closeS(); newGame(); }; }); click('tR', book); click('tO', settings); click('mn', settings); click('hrs', help); click('sX', closeS);
click('cB', () => { const id = C.id, w = way; R.bld = { id, own: own.slice(), turns, way }; store(); C = null; way = ''; w ? askLast(RULES.VI.camille) : (show('talk'), focus(id), ask(id)); }); click('cG', launch); click('tH', advise); click('tC', () => { C.B.free.forEach(i => { if (!C.lock[i]) clearC(i); }); sel = selB = -1; changed(); });
{ const t = $('turns'); let on = 0; const f = e => { const r = t.getBoundingClientRect(), v = clamp(1 + floor((e.clientX - r.left) / r.width * C.max), 1, C.max); if (v !== turns) { turns = v; Snd.play('cran', v - 4, .5); vib(10); changed(); } }; t.addEventListener('pointerdown', e => { on = 1; try { t.setPointerCapture(e.pointerId); } catch (_) { } f(e); }); t.addEventListener('pointermove', e => { if (on) f(e); }); t.addEventListener('pointerup', () => { on = 0; }); t.addEventListener('pointercancel', () => { on = 0; }); }
window.goBack = () => { if ($('app').dataset.s) { closeS(); return true; } if (mode === 'build') { $('cB').click(); return true; } if (mode !== 'title' && mode !== 'load') { settings(); return true; } return false; };

/* ===================================================================== machine du titre */
const demo = { B: null, ty: [], dist: [] };
function demoSet() { const B = SIM.board(['..oo', 'oo.o', 'o.So', 'oo.o', '..oo']), t = new Array(B.n).fill(-1), k = ['couronne', 'laiton', 'rubis', 'escargot', 'coeur', 'balancier', 'email', 'miroir', 'lentille', 'laiton', 'boussole', 'rubis', 'verre']; let j = 0; for (const i of B.free) t[i] = ID[k[j++]]; const r = SIM.run(B, t, [], 1, { h: 0 }); demo.B = B; demo.ty = t; demo.dist = [...r.dist.slice(0, B.n)]; demo.dir = [...r.dir.slice(0, B.n)]; }
function drawDemo() { const B = demo.B, y1 = topY - 6, p = clamp((y1 - yB) / 4.6, 30, 66), y0 = (yB + y1) / 2 + 4, tk = floor(T), a = (tk + ease((T - tk) / .22)) * PI / 6; for (let q = 0; q < 2; q++) for (let i = 0; i < B.n; i++) { if (demo.dist[i] < 0) continue; const x = 180 + (B.c[i].px - B.cx) * p, y = y0 + (B.c[i].py - B.cy) * p; if (!q) G.spr('shade', x + 4, y + 9, p * 1.4, p * 1.4, 0, G.rgba(0, 0, 0, .5)); else G.gear(B.c[i].k === 'S' ? 'ressort' : demo.ty[i], x, y, p * .985, a * demo.dir[i] + (demo.dist[i] & 1 ? PI / 12 : 0), 1, demo.dir[i], .06, 1); } }
/* sur l'etabli, entre deux visites : tes rouages. Ceux que tu as pretes cette nuit laissent leur place vide. */
function drawOwned() {
  if (!R || C || mode === 'end' || mode === 'intro') return; const p = 45, y0 = yB + 50, n = R.inv.length, nr = floor((topY - 24 - y0) / (p * .88)) + 1; if (nr < 1) return;
  for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const g = R.inv[i], r = floor(i / 7), c = i % 7; if (r >= nr) break; const m = min(7, n - r * 7), x = 180 + (c - (m - 1) / 2) * p + (m === 7 ? (r & 1 ? 8 : -8) : 0), y = y0 + r * p * .88 + ((i * 7) % 5 - 2); if (!q) { if (!R.lent.includes(g.u)) G.spr('shade', x + 2, y + 5, 58, 58, 0, G.rgba(0, 0, 0, .5)); } else if (R.lent.includes(g.u)) G.spr('ring', x, y, 34, 34, 0, G.rgba(.05, .05, .04, .16)); else G.gear(g.k, x, y, 41, i * 1.7, .82, 1, 0, 1); }
}

/* ===================================================================== boucle */
let last = 0, slow = 0, nf = 0, sumT = 0; const M = { prof: false, perf: { n: 0, cpu: 0, worst: 0 } };
function adapt(dt) { if (dt > .2) return; nf++; sumT += dt; if (nf < 75) return; const m = sumT / nf; nf = sumT = 0; if (m > .0195) { if (++slow >= 2 && VT.q > .58) { VT.q *= .85; slow = 0; G.size(); } } else slow = 0; }
function draw(dt) {
  G.clear(); const e = 1 - Math.pow(.0006, dt); yB += (yT - yB) * e; shake = max(0, shake - dt); clkA = min(1, clkA + (clkA > 0 && mode !== 'run' ? dt * .55 : 0));
  drawRoom(dt);
  for (const g of gh) { if (g.a < .005 && !g.ta) continue; g.x += (g.tx - g.x) * e; g.h += (g.th - g.h) * e; g.a += (g.ta - g.a) * (1 - Math.pow(g.ta ? .05 : .12, dt)); g.g += (g.tg - g.g) * e; if (g.tf === undefined) g.tf = 0; g.f += (g.tf - g.f) * e; if (!g.ta && g.a < .02) { g.a = 0; g.tf = g.f = 0; } drawGhost(g.n, g.x, yB + 6 + sin(T * 1.2 + g.s * 9) * (g.live ? .6 : 2.6) + (1 - g.a) * -12, g.h, g.a, g.g * (.85 + .15 * sin(T * 3)), g.f, g.s, g.live); }
  drawBench();
  if (mode === 'title') drawDemo(); else drawOwned();
  if (C) { drawBoard(dt); if (mode === 'build') { drawGauge(pr.tot, pr.P[pvw], pr.S[pvw], pr.c[pvw]); drawBars(0); drawTray(); drawDrag(dt); } else { drawGauge(run.tot, run.P, run.S, run.c, run.kick); drawBars(run.i); drawKey(); } }
  parts(dt); if (flash > 0) { flash = max(0, flash - dt * 4); G.spr('px', 180, VT.h / 2, 360, VT.h, 0, G.rgba(.5 * flash, .55 * flash, .65 * flash, 0)); } G.flush();
}
function frame(now) {
  requestAnimationFrame(frame); if (G.lost) { last = 0; return; } if (!last) { last = now; return; } let dt = (now - last) / 1000; last = now; adapt(dt); if (dt > .05) dt = .05; const t0 = M.prof ? performance.now() : 0; T += dt; if (mode === 'run') tickRun(dt); draw(dt); Snd.tick(); if (t0) { const c = performance.now() - t0; M.perf.n++; M.perf.cpu += c; M.perf.worst = max(M.perf.worst, c); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { store(); Snd.pause(true); } else { last = 0; Snd.pause(false); } });
G.load().then(() => { Snd.set(!!S.snd); title(); $('veil').classList.remove('on'); requestAnimationFrame(frame); document.body.classList.add('ready'); });
