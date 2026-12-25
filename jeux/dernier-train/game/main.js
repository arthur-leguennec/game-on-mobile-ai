'use strict';
{
const $ = id => document.getElementById(id), app = $('app'), V = G.V, C = Core, S = X.st, KEY = 'derniertrain1', esc = s => s;
const save = C.freshSave(); try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
const vib = ms => { if (save.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };
let R = null, mode = 'load', modal = null, queue = [], card = null, tut = -1, acc = 0, ended = 0, lastPhase = '', speed = 1;
const isFin = () => C.nHome(save) >= FINAL_AT;
/* ---------------------------------------------------------------- portraits tires de l'atlas */
let blobUrl = '';
function face(id, h, cls = '') { const a = ATLAS[id], pw = (a.u1 - a.u0) * 2048, ph = (a.v1 - a.v0) * 2048, H = h * ph / 172, k = H / ph; return `<span class="atl ${cls}" style="width:${pw * k | 0}px;height:${H | 0}px;background-size:${2048 * k}px;background-position:${-a.u0 * 2048 * k}px ${-a.v0 * 2048 * k}px"></span>`; }
const hb = h => h ? `<span class="hb ${h}">${ico(h)}</span>` : `<span class="hb" style="background:#e3ab4b;color:#1d1422">${ico('house')}</span>`;
/* ---------------------------------------------------------------- feuillets */
function sheet(html, on) { modal = on || (() => { }); $('sh').innerHTML = html; $('sh').scrollTop = 0; $('sheet').classList.add('on'); hideCard(); }
function close() { $('sheet').classList.remove('on'); modal = null; setTimeout(pump, 60); }
$('sh').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled || !modal) return; Snd.init(); Snd.play('tick'); const f = modal; if (f(b.dataset.k, b) !== false) close(); });
const pump = () => { if (!modal && queue.length) queue.shift()(); };
const push = f => { queue.push(f); pump(); };
let toT = 0; function toast(t, d = 2.6) { $('toast').innerHTML = `<span>${t}</span>`; $('toast').classList.add('on'); toT = d; }
let caT = 0; function cap(t, d = 4) { $('cap').innerHTML = `<div>${t}</div>`; $('cap').classList.add('on'); caT = d; }
/* ---------------------------------------------------------------- ecrans */
function go(m) { mode = m; app.dataset.m = m; hideCard(); $('map').classList.remove('on'); $('plates').classList.remove('on'); $('toast').classList.remove('on'); $('cap').classList.remove('on'); S.drag = null; S.hand = 0; S.snap = 1; S.day = 0; S.neb = 0; S.walk = null; S.ghost = null; ({ titre: title, depot: depot, carnet: carnet, jeu() { } })[m](); }
function litUp() { const n = {}; for (const p of PAX) if (save.home[p.id]) n[p.h] = (n[p.h] || 0) + 1; for (const h in HOMES) S.lit[h] = .1 + .9 * (n[h] || 0) / 9; }
function demo(W, k) { const r = { W, S: Array(W.length * 4).fill(null), Q: [], sacs: 0, w: -1.5, p: 62, coal: 6 + 3 * (save.up.tender || 0), inc: null, obj: {}, used: {}, up: q => save.up[q] || 0, save, node: { h: 'ville', k: 'gare' }, demo: 1 }, pool = PAX.filter(p => p.nuit <= save.nights).sort(() => Math.random() - .5).slice(0, k); for (const p of pool) { let i; do i = Math.random() * r.S.length | 0; while (r.S[i]); r.S[i] = { d: p, f: 72, nl: 0, nd: 0 }; } return r; }
const wag = t => ({ t, lv: save.up[t] || 0, dark: 0, m: 9 });
function title() {
  R = null; litUp(); S.R = demo(save.train.slice(0, 2).map(wag), 6); S.top = 150; S.BT = 210; S.vt = .55; S.panT = 0; S.pan = 0; S.w = -1.7; X.setBiome(['ville', 'mer', 'foret', 'hauts'][save.nights % 4], true);
  const n = C.nHome(save), f = isFin() && !save.end; $('tL').textContent = n ? (n === 1 ? 'Une fenêtre allumée dans la nuit.' : `${n} fenêtres allumées dans la nuit.`) : 'Le monde s’efface. Ramène-les chez eux.';
  $('bGo').innerHTML = f && !save.run ? 'Ton billet<small>Aller simple. Chez toi.</small>' : save.run ? `Reprendre<small>Le train attend au dernier quai</small>` : `Départ<small>Nuit ${save.nights + 1}</small>`; $('bGo').classList.toggle('fin', f); $('bSnd').innerHTML = save.snd ? ico('artiste') : '<s>' + ico('artiste') + '</s>'; $('bSnd').style.opacity = save.snd ? 1 : .55;
}
let dTab = 'loco', dSel = 0;
function depot() {
  R = null; $('dT').innerHTML = [['loco', 'Locomotive'], ['wagon', 'Voitures'], ['chef', 'Conduite']].map(t => `<button data-t="${t[0]}" class="${dTab === t[0] ? 's' : ''}">${t[1]}</button>`).join('');
  document.querySelector('#depot .lu').innerHTML = ico('glow') + ' ' + save.lu; S.top = 40; S.BT = 352; S.vt = .35; S.panT = 0; S.pan = 0; S.w = -1.7; litUp();
  dSel = Math.min(dSel, save.train.length - 1); const w = wag(dTab === 'wagon' ? save.train[dSel] : save.train[0]); S.R = demo([w], 3);
  let h = UPS.filter(u => u.g === dTab).map(u => { const l = save.up[u.k] || 0, c = upCost(u, l), mx = l >= MAXUP, nw = !l && ['cuisine', 'serre', 'theatre'].includes(u.k); return `<div class="up"><div><b>${u.n}</b><span class="pp">${Array.from({ length: MAXUP }, (_, i) => `<i class="${i < l ? 'f' : ''}"></i>`).join('')}</span><p>${u.e[0]}${u.e[1] ? ' (' + (u.e[2] === '%' ? '' : '+') + String(u.e[1]).replace('.', ',') + (u.e[2] ? ' ' + u.e[2] : '') + ' par niveau)' : ''}</p></div><button data-u="${u.k}" ${mx || save.lu < c ? 'disabled' : ''}>${mx ? 'Complet' : (nw ? 'Atteler<br>' : '') + ico('glow') + ' ' + c}</button></div>`; }).join('');
  if (dTab === 'wagon') { const own = ['cuisine', 'serre', 'theatre'].filter(k => save.up[k] && !save.train.includes(k)), v = save.train.filter(t => t === 'voiture').length; if (v < 2) own.push('voiture'); const N = { voiture: 'Voiture', cuisine: 'Cuisine', serre: 'Serre', theatre: 'Théâtre' }; h = `<div id="tr">${save.train.map((t, i) => `<button data-w="${i}" style="${i === dSel ? 'background:#e3ab4b' : ''}">${N[t]}</button>`).join('')}${own.map(t => `<button class="off" data-o="${t}">${N[t]}</button>`).join('')}</div>` + h; }
  $('dL').innerHTML = h;
}
$('depot').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; Snd.init();
  if (b.dataset.t) { dTab = b.dataset.t; Snd.play('tick'); depot(); }
  if (b.dataset.w) { const i = +b.dataset.w; if (dSel === i && i > 0) { const t = save.train[i]; save.train[i] = save.train[i - 1]; save.train[i - 1] = t; dSel = i - 1; store(); } else dSel = i; Snd.play('tick'); depot(); if (dSel === i && i > 0 && !save.trainTip) { save.trainTip = 1; toast('Touche encore pour l’avancer dans le train.', 3); } }
  if (b.dataset.o) { const t = b.dataset.o; if (save.train.length < 4) save.train.push(t); else save.train[dSel] = t; dSel = save.train.indexOf(t); store(); Snd.play('coal'); depot(); }
  if (b.dataset.u) { const k = b.dataset.u; if (C.buy(save, k)) { store(); Snd.play('warm'); Snd.play('coal', 0, .6); vib(20); if (['cuisine', 'serre', 'theatre'].includes(k)) dSel = save.train.indexOf(k); if (k === 'voiture') dSel = save.train.indexOf('voiture'); if (dSel < 0) dSel = 0; depot(); S.flash = .45; for (let i = 0; i < 26; i++) X.burst(40 + Math.random() * 280, S.yG - 60 + Math.random() * 90, 1, 1, .8, .4, ATLAS.spark); } }
});
let cTab = 'gens';
function carnet() {
  S.R = S.R || demo([wag('voiture')], 0); S.vt = 0; const nh = C.nHome(save), nd = DUOS.filter(d => save.duo[d[0] + d[1]]).length;
  $('cT').innerHTML = [['gens', `Voyageurs ${nh}/${PAX.length}`], ['duo', `Rencontres ${nd}/${DUOS.length}`], ['memo', 'Mémoire']].map(t => `<button data-t="${t[0]}" class="${cTab === t[0] ? 's' : ''}">${t[1]}</button>`).join('');
  let h = ''; if (cTab === 'gens') h = '<div class="gr">' + PAX.map(p => { const k = save.home[p.id], s = save.seen[p.id]; return `<button data-p="${p.id}" class="${k ? 'in' : s ? '' : 'no'}">${face(p.id, 66)}${s || k ? p.n : '?'}</button>`; }).join('') + '</div>';
  if (cTab === 'duo') h = DUOS.map(d => { const k = save.duo[d[0] + d[1]], a = PX[d[0]], b = PX[d[1]], sa = save.seen[a.id], sb = save.seen[b.id]; return `<div class="dl ${k ? '' : 'no'}"><span>${face(a.id, 58, sa || k ? '' : 'no')}${face(b.id, 58, k ? '' : 'no')}</span><div><b>${k ? d[2] : sa ? a.n + ' et… ?' : '…'}</b><div>${k ? d[3] + '<br>' + d[4] : sa ? 'Il manque quelqu’un à côté.' : 'Deux inconnus, pour l’instant.'}</div></div></div>`; }).join('');
  if (cTab === 'memo') h = MEMO.map(m => `<div class="me">${nh >= m[0] ? m[1] : `Encore ${m[0] - nh} ${m[0] - nh > 1 ? 'fenêtres' : 'fenêtre'} à allumer pour te souvenir.`}</div>`).join('') + (save.end ? `<div class="me">Tu es rentré·e une fois. Le train, lui, repart chaque soir.</div>`.replace('Tu es rentré·e une fois', 'Tu as retrouvé ta porte') : '');
  $('cL').innerHTML = h; $('cL').scrollTop = 0;
}
$('carnet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Snd.init(); if (b.dataset.t) { cTab = b.dataset.t; carnet(); } if (b.dataset.p) { const p = PX[b.dataset.p], k = save.home[p.id]; if (!save.seen[p.id] && !k) return; sheet(`<div class="duo">${face(p.id, 130)}</div><h2>${p.n}</h2><div class="k">${p.m}</div><p>${p.q}</p>${k ? `<p><b>${p.r}</b></p>` : `<p style="color:#6d5d62">Chez soi : ${HOMES[p.h].n}. Pas encore de lumière.</p>`}<button class="ok">Fermer</button>`); } });
document.querySelectorAll('.back').forEach(b => { b.innerHTML = ico('up'); b.onclick = () => { Snd.play('tick'); go(b.dataset.go); }; });
$('bGo').onclick = () => { Snd.init(); start(); }; $('bDep').onclick = () => { Snd.init(); go('depot'); }; $('bCar').onclick = () => { Snd.init(); go('carnet'); }; $('bSnd').onclick = () => { save.snd = save.snd ? 0 : 1; Snd.set(save.snd); Snd.init(); store(); title(); };
/* ---------------------------------------------------------------- partie */
const keep = () => { if (R && !R.over && tut < 0 && R.phase !== 'route') save.run = C.pack(R); };
function start(o) {
  const f = isFin() && !save.end; R = null; const back = !o && save.run; if (back) try { R = C.unpack(save, back); } catch (e) { R = null; } save.run = null; const old = !!R; if (!R) R = C.newRun(save, Object.assign({ live: true, final: f }, o)); R.live = true; queue = []; if (modal) close(); ended = 0; go('jeu'); S.R = R; S.top = 0; S.BT = 104; S.pan = 1; S.panT = 1; S.vt = 0; S.v = 0; S.w = -1.7; S.neb = R.nuit === 'brume' ? .85 : 0; litUp(); X.setBiome(R.node.h, true); lastPhase = ''; acc = 0; tut = save.tut ? -1 : 0; seeQuay();
  cap(old ? `<b>Nuit ${save.nights + 1}</b>Le train t’attendait.` : R.final ? '<b>La dernière nuit</b>Ce soir, ce sont eux qui te ramènent.' : `<b>${save.nights ? NUITS[R.nuit][0] : 'Première nuit'}</b>${save.nights ? NUITS[R.nuit][1] : 'Derrière le train, le Blanc efface tout.'}`, 3.4); phase();
}
const seeQuay = () => { keep(); for (const p of R.Q) save.seen[p.d.id] = 1; store(); };
function phase() {                                                    // l'interface suit la phase du jeu
  const p = R.phase; app.dataset.p = p === 'route' ? 'route' : p === 'carte' ? 'carte' : 'quai'; if (p === lastPhase) return; lastPhase = p; if (p === 'carte') { caT = toT = 0; $('toast').classList.remove('on'); $('cap').classList.remove('on'); } if (p !== 'route' && p !== 'fin') { keep(); store(); } hideCard(); $('map').classList.toggle('on', p === 'carte'); S.hand = 0;
  if (p === 'carte') drawMap(); if (p === 'route') { S.panT = 0; X.setBiome(R.to.h || R.node.h); } if (p === 'quai') { S.panT = 1; S.vt = 0; }
  if (p === 'objet') push(() => sheet(`<div class="k">Oublié sur une banquette</div><h2>Que gardes-tu ?</h2>${R.offer.map((k, i) => `<button class="ch" data-k="${i}"><b>${OBJ[k][0]}</b><span>${OBJ[k][1]}</span></button>`).join('')}`, k => { C.choose(R, +k); Snd.play('warm'); phase(); }));
  if (p === 'scene') push(scene); plates(); ticket();
}
function scene() {
  const s = SCENES[R.scene], E = o => [o.c && `${o.c > 0 ? '+' : '−'}${Math.abs(o.c)} charbon`, o.w && (o.w > 0 ? 'le Blanc approche' : 'le Blanc recule'), o.f && (o.f > 0 ? 'les flammes montent' : 'les flammes baissent'), o.l && `${o.l > 0 ? '+' : '−'}${Math.abs(o.l)} lueurs`, o.o && 'un objet', o.p && 'un voyageur'].filter(Boolean).join(', ');
  sheet(`<div class="k">${R.node.n}</div><p>${s[0]}</p>${[1, 2].map(i => `<button class="ch" data-k="${i - 1}" ${s[i][2].l < 0 && R.lu < -s[i][2].l ? 'disabled' : ''}><b>${s[i][0]}</b><span>${E(s[i][2])}</span></button>`).join('')}`, k => { const c = s[1 + +k]; R.found = null; C.choose(R, +k); links(); phase(); setTimeout(() => push(() => sheet(`<p>${c[1]}</p>${R.found ? `<p class="fx">${OBJ[R.found][0]} : ${OBJ[R.found][1]}</p>` : ''}<button class="ok">Continuer</button>`)), 90); });
}
const links = () => { plates(); for (const p of R.S) if (p) save.seen[p.d.id] = 1; };
function plates() {
  const on = R && lastPhase === 'quai' && R.Q; $('plates').classList.toggle('on', !!on && (R.Q.length > 0 || R.sacs > 0)); if (!on) return; const y = (X.qy() + 5) * V.s;
  $('plates').innerHTML = R.Q.map((p, i) => `<div style="left:${X.qx(i) * V.s}px;top:${y}px">${p.d.n.replace('Madame ', 'M<sup>me</sup> ').replace('Maître ', 'M<sup>e</sup> ')}<span>${hb(p.d.h)}${ico(POW[p.d.p].i)}</span></div>`).join('') + (R.sacs ? `<div style="left:${325 * V.s}px;top:${y}px">Charbon<span>${ico('coal')} +${C.sackN(R)}</span></div>` : '');
}
let tkS = ''; const tkE = $('tk'), tkH = tkE.children[0], tkP = tkE.children[1], tkB = tkE.children[2].children[0];
function setTk(h, p, c = '') { const k = h + p + c; if (k === tkS) return; tkS = k; tkH.innerHTML = h; tkP.innerHTML = p; tkE.className = c; }
function ticket() {
  if (!R) return; const ph = R.phase, c = R.inc;
  if (ph === 'quai') { if (tut === 0) setTk('Glisse quelqu’un à bord', 'Pose-le sur une place libre.'); else if (tut === 1) setTk('Encore quelqu’un ?', 'À chaque chargement, le Blanc avance.'); else setTk(R.node.n, R.free > 0 ? `${R.free} chargement${R.free > 1 ? 's' : ''} sans perdre de temps.` : R.Q.length || R.sacs ? 'Chaque montée laisse avancer le Blanc.' : 'Le quai est vide.'); return; }
  if (ph !== 'route') return;
  if (c) { const I = INC[c.k], good = c.k === 'etoiles' || c.k === 'berceuse' || (c.k === 'cote' && c.good); let t = I[1].replace('{n}', c.need); if (c.k === 'cote' && c.t > 0) t = c.good ? 'Ça monte. Tiens bon.' : `Il faut ${c.need} voyageurs en tête`; if (c.k === 'pont') { let m = 0; for (let r = 0; r < R.W.length; r++) m = Math.max(m, C.inRow(R, r)); t = m > c.need ? `Pas plus de ${c.need} par voiture` : 'Bien réparti. Ne bouge plus.'; } setTk(I[0], t, good ? 'bon' : 'al'); const k = c.t < 0 ? 1 : Math.max(0, 1 - c.t / c.d); tkB.style.transform = `scaleX(${k})`; return; }
  if (tut === 3) return setTk('Nourris le feu', 'Touche le foyer, à droite.'); if (tut === 4) return setTk('Rapproche-les', 'Un cœur ravive les flammes. Un éclair les mange.');
  if (R.w > -.05) return setTk('Le Blanc est là', R.W.length > 1 ? 'Vide la voiture de queue !' : 'Tout ce que tu as, dans le feu !', 'al');
  const n = R.S.filter(p => p && p.d.h === R.to.h).length; setTk(R.to.n, R.final ? 'Ils connaissent la route.' : R.to.k === 'terminus' ? 'Tout le monde descend.' : n ? `${n} ${n > 1 ? 'rentrent' : 'rentre'} chez soi.`.replace('rentrent chez soi', 'rentrent chez eux') : 'Personne n’habite là.');
}
/* carte */
function drawMap() {
  const el = $('mapIn'), w = el.clientWidth || 330, h = el.clientHeight || 620, ok = C.next(R), px = n => w * [.19, .5, .81][n.x], T = R.map.length - 1, py = c => { const s = R.stage; return c <= s ? h - 40 : c === s + 1 ? h - 172 : h - 300 - (c - s - 2) * (h - 300 - 26) / Math.max(1, T - s - 2); };
  let l = '', d = ''; const br = R.nuit === 'brume';
  for (let c = R.stage; c <= T; c++) R.map[c].forEach((n, i) => {
    const past = c === R.stage; if (past && n !== R.node) return; const re = c === R.stage + 1 && ok.includes(i), hid = br && c > R.stage + 1 && n.k !== 'terminus';
    if (c < T) R.map[c + 1].forEach((m, j) => { if (past ? !ok.includes(j) : R.map[c + 1].length > 1 && (Math.abs(m.x - n.x) > 1 || (n.x === 1 && n.cut === j))) return; l += `<path d="M${px(n)} ${py(c)}L${px(m)} ${py(c + 1)}" stroke="${past ? '#ffcf6e' : '#fbf3df44'}" stroke-width="${past ? 5 : 2}" stroke-dasharray="${past ? '3 7' : '2 7'}" fill="none"/>`; });
    const who = re && !R.final ? R.S.filter(p => p && p.d.h === n.h) : []; const kd = n.k === 'houille' ? 'coal' : n.k === 'halte' ? 'quest' : '';
    d += `<button class="nd ${re ? 'ok' : past ? 'here' : ''}" ${re ? `data-i="${i}"` : 'disabled'} style="left:${px(n)}px;top:${py(c)}px">${hid ? '<span class="hb" style="background:#6d5d62">' + ico('quest') + '</span>' : hb(n.h)}${kd && !hid ? `<span class="kd">${ico(kd)}</span>` : ''}${re ? `<strong>${n.n}</strong><em>${n.k === 'terminus' ? 'Fin de la ligne' : n.k === 'houille' ? 'Dépôt de charbon' : n.k === 'halte' ? 'Halte oubliée' : HOMES[n.h].a}</em><span class="fs">${who.map(p => face(p.d.id, 34)).join('')}</span>` : n.k === 'terminus' && !past ? 'Terminus' : ''}</button>`;
  });
  el.innerHTML = `<svg>${l}</svg>${d}`; document.querySelector('#map header p').textContent = tut >= 0 && tut < 3 ? 'Ceux qui habitent là-bas y descendront.' : R.final ? 'Toutes les voies vont chez toi.' : R.S.some(Boolean) ? 'Sous chaque gare : ceux qui y rentrent.' : 'Le train est vide.';
}
$('mapIn').addEventListener('click', e => { const b = e.target.closest('.ok'); if (!b || !R) return; if (C.go(R, +b.dataset.i)) { Snd.init(); Snd.play('whis', -5, .6, 1); if (tut >= 0) tut = 3; phase(); } });
$('bD').onclick = () => { if (!R || R.phase !== 'quai' || modal) return; if (!R.S.some(Boolean)) { toast('Un train vide ? Emmène au moins quelqu’un.'); Snd.play('no'); return; } Snd.play('bell'); C.depart(R); if (tut >= 0) tut = 2; phase(); };
$('bF').onpointerdown = e => { e.preventDefault(); if (!R || modal) return; hideCard(); if (C.feed(R)) { if (tut === 3) { tut = 4; } } else { Snd.play('no'); toast('Plus de charbon. Le prochain quai, vite.'); } };
$('bW').onpointerdown = e => { e.preventDefault(); if (!R || modal) return; if (!C.whistle(R)) Snd.play('no'); };
$('bP').onclick = pause; $('bW').children[0].innerHTML = ico('whistle'); $('bF').children[1].innerHTML = ico('fire'); $('bP').innerHTML = ico('pause');
function pause() { if (!R || modal || R.over) return; sheet(`<h2>Arrêt en pleine voie</h2><p>Le Blanc attend aussi.</p><button class="ok" data-k="r">Reprendre</button><button class="ch" data-k="s"><b>Son : ${save.snd ? 'oui' : 'non'}</b></button><button class="ch" data-k="v"><b>Vibrations : ${save.vib ? 'oui' : 'non'}</b></button>${save.run ? `<button class="ch" data-k="t"><b>Finir plus tard</b><span>Le train attendra au dernier quai.</span></button>` : ""}<button class="ch" data-k="q"><b>Abandonner la nuit</b><span>Tu gardes les lueurs et les fenêtres.</span></button>`, (k, b) => { if (k === 's') { save.snd = save.snd ? 0 : 1; Snd.set(save.snd); b.firstChild.textContent = 'Son : ' + (save.snd ? 'oui' : 'non'); store(); return false; } if (k === 'v') { save.vib = save.vib ? 0 : 1; b.firstChild.textContent = 'Vibrations : ' + (save.vib ? 'oui' : 'non'); store(); return false; } if (k === 't') { keep(); store(); R = null; queue = []; setTimeout(() => go('titre'), 70); } if (k === 'q') { save.lu += R.lu; save.nights++; save.run = null; store(); R = null; queue = []; setTimeout(() => go('titre'), 70); } }); }
/* fiche */
function showCard(p, low) {
  card = p; S.sel = p; const d = p.d, P = POW[d.p], c = $('card'); if (R.final) p.say = p.say || RETOURS[Math.random() * RETOURS.length | 0];
  c.innerHTML = `${face(d.id, 92)}<div><h3>${d.n}<br><small>${d.m}</small></h3><div class="q">${R.final ? p.say : d.q}</div></div><ul><li>${hb(d.h)}${HOMES[d.h].n}</li><li>${ico(TAG_I(d.t))}${TAGS[d.t]}</li><li class="w">${ico(P.i)}${P.n}</li><li>${ico('heart', 'ro')}${TAGSP[d.l]}</li><li>${ico('clash', 'bl')}${TAGSP[d.d]}</li></ul>`;
  c.style.top = low ? (S.yG + 36) * V.s + 'px' : ''; c.style.bottom = low ? '' : 'auto'; if (!low) c.style.top = 'calc(52px + var(--st))'; c.classList.add('on');
}
const TAG_I = t => t;
function hideCard() { card = null; S.sel = null; $('card').classList.remove('on'); }
/* ---------------------------------------------------------------- le doigt */
let fd = null, tapT = 0; const fast = v => { if (v) tapT = performance.now(); return v; }, cv = G.cv, ux = e => (e.clientX - cv.getBoundingClientRect().left) / V.s, uy = e => (e.clientY - cv.getBoundingClientRect().top) / V.s;
cv.addEventListener('pointerdown', e => {
  Snd.init(); if (fd || !R || modal || R.over) return; const x = ux(e), y = uy(e), c = R.inc && (R.inc.t > 0 || R.inc.k === 'feu') ? R.inc : null; if (card) hideCard();
  if (c) { if (c.k === 'etoiles') { if (X.starAt(x, y)) { fast(C.tap(R, 0)); return; } } if (c.k === 'mites') { const m = X.mothAt(x, y); if (m >= 0) { fast(C.tap(R, m)); return; } } if (c.k === 'neige' && y < S.yG + 20) { fast(C.tap(R, 0)); return; } }
  const h = X.hit(x, y); if (!h) return; if (c && c.k === 'feu' && h.seat !== undefined && fast(C.tap(R, h.seat))) { fd = null; return; }
  if (h.sac && R.phase === 'quai') { if (C.sack(R)) { plates(); ticket(); } return; }
  const from = h.seat !== undefined ? h.seat : h.q !== undefined ? -1 - h.q : null; if (from === null) return; const p = from < 0 ? R.Q[-1 - from] : R.S[from]; if (!p || (R.phase !== 'quai' && R.phase !== 'route')) return;
  fd = { id: e.pointerId, x, y, from, p, on: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (_) { }
});
cv.addEventListener('pointermove', e => {
  if (!fd || e.pointerId !== fd.id) return; const x = ux(e), y = uy(e); if (!fd.on && Math.hypot(x - fd.x, y - fd.y) > 7) { fd.on = 1; S.drag = { p: fd.p, x: fd.from < 0 ? X.qx(-1 - fd.from) : fd.p.x, y: fd.y + 10, tx: x, ty: y }; Snd.play('pop', -5); vib(8); }
  if (fd.on) { S.drag.tx = x; S.drag.ty = y - 6; const h = X.hit(x, y - 26) || X.hit(x, y); S.over = h && h.seat !== undefined ? h.seat : -1; }
});
function drop(e) {
  if (!fd || e.pointerId !== fd.id) return; const f = fd, d = S.drag; fd = null; S.drag = null; const o = S.over; S.over = -1; if (!R) return;
  if (!f.on) { if (e.type === 'pointerup' && performance.now() - tapT > 900) showCard(f.p, f.from < 0); return; } if (e.type !== 'pointerup') return;
  const cur = f.from < 0 ? R.Q.indexOf(f.p) : R.S.indexOf(f.p); if (cur < 0) return; const from = f.from < 0 ? -1 - cur : cur;
  if (o >= 0) { if (C.move(R, from, o)) { f.p.x = d.x; f.p.y = d.y; f.p.hop = 0; Snd.play('pop', 2); vib(12); const g = R.obj.gamelle; let k = 0; for (const s of [-1, 1]) { const q = o % 4 + s; if (q < 0 || q > 3) continue; const n = R.S[o + s]; if (n) k += Math.max(0, C.rel(f.p, n, g)) + Math.max(0, C.rel(n, f.p, g)); } if (k) { Snd.play('vibe', 7, .5, 1); X.burst(X.seatX(o % 4), S.yR[o >> 2] - 40, 6 + 4 * k, 1, .6, .3); } if (tut === 4 && from >= 0) endTut(); } }
  else if (from >= 0 && R.phase === 'quai' && uy(e) < S.yG + 30) { f.p.qx = d.x; C.move(R, from, -1 - R.Q.length); Snd.play('pop', -7); }
  plates(); ticket();
}
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
function endTut() { tut = -1; save.tut = 1; S.hand = 0; store(); toast('Touche quelqu’un pour lire son histoire. Le temps s’arrête.', 4.5); }
/* ---------------------------------------------------------------- evenements du jeu */
const O = { x: 0, y: 0 }, A = ATLAS, foyer = () => [V.w - 50, V.h - 52];
function events() {
  for (const e of R.ev) {
    switch (e.k) {
      case 'feed': S.fireFx = .9; Snd.play('coal', 0, .8); Snd.play('fwoo', -3, .5); vib(14); { const [x, y] = foyer(); X.burst(x, y - 20, 9, 1, .6, .2); } break;
      case 'whistle': Snd.play('whis', 0, 1, 1); vib(40); for (let i = 0; i < 16; i++) X.part(A.puff, S.pan < .5 ? 210 : 330, S.yG - 100, -60 + Math.random() * 120, -60 - Math.random() * 40, 1.2, 6, 26, .9, .88, .85, 0, 2).al = .7; break;
      case 'sack': Snd.play('coal'); X.fly(A.boulet, 325, X.qy() - 20, 330, V.h - 60, .7, .8, 1, 1, 1); break;
      case 'board': Snd.play('pop', 5); if (tut === 0) { tut = 1; S.hand = 0; } break;
      case 'pow': { X.seatPos(e.a, O); const y = O.y - 44 * S.sc, [fx, fy] = foyer(), c = e.a % 4;
        if (e.b === 'charbon') { X.fly(A.i_coal, O.x, y, fx, fy - 26, .8, .7, .85, .8, .9); Snd.play('coal', 3, .3); } if (e.b === 'braise') { X.fly(A.i_fire, O.x, y, fx, fy, .75, .7, 1, .6, .25); Snd.play('tick', -5, .4); }
        if (e.b === 'chaleur' || e.b === 'salon') for (let j = 0; j < 4; j++) if (j !== c && R.S[e.a - c + j] && (e.b === 'salon' || Math.abs(j - c) === 1)) X.fly(A.i_flame, O.x, y, X.seatX(j), O.y - 34 * S.sc, .55, .55, 1, .66, .3);
        if (e.b === 'souffle') { for (let j = 0; j < 7; j++) X.fly(A.i_wind, O.x + (Math.random() - .5) * 30, y, O.x + (Math.random() - .5) * 190, S.whY - 6, .8, .6, .75, .95, 1, j * .05); Snd.play('fwoo', 5, .4); } if (e.b === 'lueur') { X.fly(A.i_glow, O.x, y, 26, 24, .9, .7, 1, .85, .45); Snd.play('vibe', 12, .25, 1); } break; }
      case 'don': X.seatPos(e.a, O); { const x = O.x, y = O.y - 40; X.seatPos(e.b, O); X.fly(A.i_gift, x, y, O.x, O.y - 36, .7, .6, 1, .6, .4); } break;
      case 'meal': for (let j = 0; j < 4; j++) if (R.S[e.a * 4 + j]) X.fly(A.i_flame, 180 + 37 * S.sc, S.yR[e.a] - 30, X.seatX(j), S.yR[e.a] - 40, .6, .6, 1, .75, .4); Snd.play('bell', 5, .25, 1); break;
      case 'wood': X.fly(A.i_coal, 180, S.yR[e.a] - 40, ...foyer(), .9, .8, .6, .85, .5); Snd.play('coal', 6, .3); break;
      case 'inc': Snd.play(e.a === 'etoiles' || e.a === 'berceuse' ? 'warm' : 'bad', 0, .7, 1); vib([30, 50, 30]); if (e.a === 'vitre' || e.a === 'feu') Snd.play('crack', 0, .7); if (!save.inc[e.a]) { save.inc[e.a] = 1; store(); const k = e.a, c = R.inc; push(() => sheet(`<div class="big">${ico({ tunnel: 'lamp', vitre: 'wind', feu: 'fire', mites: 'moth', dispute: 'clash', lampe: 'lamp', etoiles: 'glow', pont: 'house', cote: 'up', ombre: 'quest', berceuse: 'artiste', neige: 'hauts' }[k])}</div><h2>${INC[k][0]}</h2><p>${INC[k][1].replace('{n}', c.need)}${/[!.]$/.test(INC[k][1]) ? '' : '.'}</p><button class="ok">Compris</button>`)); } break;
      case 'incEnd': Snd.play(e.b ? 'warm' : 'bad', e.b ? 5 : 0, .6, 1); if (!e.b) { S.sh = 1; vib(120); } setTimeout(() => { }, 0); toast(e.b ? { etoiles: 'Le ciel se referme.', berceuse: 'Tout le wagon a dormi un peu.', feu: 'Éteint. Il reste une braise : +1 charbon.' }[e.a] || 'Bien joué.' : { dispute: 'Ils ne se parlent plus. Les flammes baissent.', pont: 'Trop lourd ! Il a fallu ralentir.', neige: 'La neige t’a coûté cher.', berceuse: 'Réveil en sursaut.', cote: 'Le train a peiné. Le Blanc approche.' }[e.a] || 'Le Blanc en a profité.', 2); break;
      case 'moth': X.seatPos(e.a, O); X.burst(O.x, O.y - 46, 9, 1, .98, .9); Snd.play('pop', 9); vib(8); break; case 'splash': X.seatPos(e.a, O); for (let i = 0; i < 6; i++) X.part(A.puff, O.x + (Math.random() - .5) * 40, O.y - 14, 0, -40, .7, 5, 18, .8, .8, .85, 0, 2).al = .5; Snd.play('brush', -4, 1); vib(8); break;
      case 'star': Snd.play('vibe', [0, 3, 5, 7, 10, 12, 15, 17][R.inc ? R.inc.n % 8 : 0] + 5, .4, 1); break; case 'ram': S.sh = .5; Snd.play('coal', -4, .7); vib(10); break; case 'shadow': Snd.play('erase', -8, .5); break;
      case 'fade': toast(`${e.a.d.n} s’efface. Réchauffe ses voisins.`.replace('Réchauffe ses voisins', 'Entoure-le vite').replace('Entoure-le', 'Entoure')
        .replace('Entoure vite', 'Vite, de la chaleur à côté'), 3); Snd.play('erase', 0, .8); break; case 'back': toast(`${e.a.d.n} se souvient.`); Snd.play('warm', 0, .7, 1); break;
      case 'cut': S.ghost = { t: 0, S: A[X.wtier({ t: save.train[e.a] || 'voiture', lv: save.up[save.train[e.a]] || 0 })], y: S.yR[e.a], p: e.b }; Snd.play('erase', -5, 1); Snd.play('crack', -6, 1); S.sh = 2; vib([80, 60, 160]); if (R.W.length) toast(e.b.length ? `Le Blanc a pris la voiture de queue, avec ${e.b.map(p => p.d.n).join(', ').replace(/, ([^,]*)$/, ' et $1')}.` : 'Le Blanc a pris la voiture de queue. Elle était vide.', 4.5); break;
      case 'duo': { const d = DUOS[e.a]; X.seatPos(e.c, O); X.burst(O.x + 40, O.y - 40, 18, 1, .7, .35); Snd.play('warm', 7, .9, 1); store(); if (e.b) push(() => sheet(`<div class="k">Rencontre</div><h2>${d[2]}</h2><div class="duo">${face(d[0], 118)}${ico('heart')}${face(d[1], 118)}</div><p>${d[3]}</p><p>${d[4]}</p><p class="fx">${DUOFX[d[5]]}</p><button class="ok">Continuer</button>`)); else toast(`${d[2]} : ${DUOFX[d[5]]}`); break; }
      case 'arrive': arrive(); break; case 'fin2': cap(FIN[0], 6); Snd.play('erase', -8, 1); break; case 'fin3': S.day = 1; S.homesOn = 1; for (const h in HOMES) S.lit[h] = 1; cap(FIN[1].replace('{n}', C.nHome(save)), 7); Snd.play('warm', 0, 1, 1); Snd.play('horn', 0, .6, 1); break;
      case 'over': save.run = null; store(); setTimeout(() => push(over), R.win ? 900 : 1500); break;
    }
  }
  R.ev.length = 0;
}
function arrive() {
  Snd.play('bell', -3, .8, 1); S.panT = 1; store(); seeQuay(); const D = R.down || []; if (D.length) {
    S.walk = D.map((d, i) => ({ d: d.p.d, x: X.seatX(d.i % 4), y: S.yR[d.i >> 2], i, t: -.9 - i * .16, dim: d.dim })); const hm = D.filter(d => d.home); if (hm.length) setTimeout(() => push(() => { Snd.play('warm', 3, .8, 1); sheet(`<div class="k">${R.node.n}</div><h2>${hm.some(d => !d.dim) ? (hm.length > 1 ? 'Les voilà chez eux' : 'Rentrer chez soi') : 'Trop froid pour se souvenir'}</h2>${hm.map(d => `<div class="hm">${face(d.p.d.id, 62)}<div><b>${d.p.d.n}</b><p>${d.dim ? 'La porte s’ouvre, mais la fenêtre reste noire.' : d.nw || !save.home[d.p.d.id] ? d.p.d.r : save.home[d.p.d.id] > 1 ? 'La lumière est toujours là.' : d.p.d.r}</p></div><em>${ico('glow')} ${d.g}</em></div>`).join('')}<button class="ok">Continuer</button>`); }), 1700);
  } else S.walk = null;
  const n = C.nHome(save); for (let i = 0; i < MEMO.length; i++) if (n >= MEMO[i][0] && save.memo <= i) { save.memo = i + 1; store(); queue.push(() => sheet(`<div class="k">${n} fenêtres allumées</div><h2>Un souvenir</h2><p>${MEMO[i][1]}</p><button class="ok">Continuer</button>`)); }
  litUp();
}
function over() {
  if (R.final && R.win) return ending(); const h = [...new Set(R.homes)], lost = R.lost.map(i => PX[i].n); const f = isFin() && !save.end;
  sheet(`<div class="k">Nuit ${save.nights}</div><h2>${R.win ? 'Terminus' : 'Nuit effacée'}</h2><p>${R.win ? (h.length ? 'Le train est arrivé. Pas tout le monde. Mais eux, oui.' : 'Le train est arrivé. Il était bien vide.') : PERDU[Math.random() * PERDU.length | 0]}</p><div class="stat"><div><b>${h.length}</b>${h.length > 1 ? 'rentrés' : 'rentré'}</div><div><b>${R.stage}/${C.LEGS}</b>gares</div><div><b>${R.lu}</b>lueurs</div></div>${h.length ? `<div class="fcs">${h.map(i => face(i, 58)).join('')}</div>` : ''}${lost.length ? `<p style="font-size:17px;color:#6d5d62">Effacés cette nuit : ${lost.join(', ')}. ${lost.length > 1 ? 'Demain, ils attendront de nouveau sur un quai' : 'Demain, on l’attendra de nouveau sur un quai'}.</p>` : ''}<button class="ok" data-k="d">Améliorer le train</button><button class="ch" style="text-align:center" data-k="r"><b>${f ? 'Ton billet est prêt' : 'Repartir'}</b></button>`, k => { R = null; queue = []; setTimeout(() => k === 'd' ? go('depot') : k === 'r' && !f ? (go('titre'), start()) : go('titre'), 70); });
}
function ending() {
  let i = 2; const next = () => sheet(`<p style="font-size:23px;padding:14px 4px">${FIN[i]}</p><button class="ok">${i < FIN.length - 1 ? 'Continuer' : 'Entrer'}</button>`, () => { i++; if (i < FIN.length) queue.unshift(next); else queue.unshift(() => sheet(`<h2>Le Dernier Train</h2><p>Ceux que tu as ramenés :</p><div class="fcs">${PAX.filter(p => save.home[p.id]).map(p => face(p.id, 54)).join('')}</div><p>${C.nHome(save)} fenêtres. ${save.nights} nuits. ${DUOS.filter(d => save.duo[d[0] + d[1]]).length} rencontres.</p><p>Demain soir, il y aura encore du monde sur les quais.</p><button class="ok">Laisser la lumière allumée</button>`, () => { R = null; setTimeout(() => go('titre'), 70); })); }); next();
}
/* ---------------------------------------------------------------- boucle */
let last = 0, hT = 0, ema = 8, slow = 0; const gauge = $('gauge'), purse = $('purse'), bF = $('bF'), bFb = bF.querySelector('b'), bWb = $('bW').querySelector('b'), lineE = $('line'); let hS = '';
lineE.innerHTML = Array.from({ length: 8 }, (_, i) => `<i style="left:${i / 7 * 100}%"></i>`).join('') + '<b></b>'; const mk = lineE.lastChild, dots = [...lineE.querySelectorAll('i')];
let ps = '', cs = -1, ws = '', gs = -1;
function hud() {
  if (!R) return; const a = R.lu, b = R.coal, c = R.wh > 0 && R.phase === 'route' ? '' + Math.ceil(R.wh) : '', g = Math.round(R.p); if (a !== ps) { ps = a; purse.innerHTML = ico('glow') + ' ' + a; } if (b !== cs) { cs = b; bFb.innerHTML = ico('coal') + b; bF.classList.toggle('vide', b < 1); } if (c !== ws) { ws = c; bWb.textContent = c; } if (g !== gs) { gs = g; gauge.style.strokeDasharray = g + ' 100'; gauge.style.stroke = g < 35 ? '#e2452f' : g > 80 ? '#ffe08a' : '#ffb84d'; bF.classList.toggle('bas', g < 35 && b > 0); }
  const k = (R.stage + (R.phase === 'route' ? R.prog / R.len : 0)) / 7; mk.style.transform = `translateX(${k * lineE.clientWidth}px)`; const h = '' + R.stage; if (h !== hS) { hS = h; dots.forEach((d, i) => d.classList.toggle('d', i <= R.stage)); } ticket();
}
function tutor() {
  S.hand = 0; if (!R || modal || S.drag || card) return; const H = X.H;
  if (tut === 0 && R.phase === 'quai' && S.pan > .98) { H.x0 = X.qx(0); H.y0 = X.qy() - 35; H.x1 = X.seatX(1); H.y1 = S.yR[0] - 40 * S.sc; S.hand = 1; }
  if (tut === 3) { H.x0 = H.x1 = V.w - 50; H.y0 = H.y1 = V.h - 52; S.hand = 1; }
  if (tut === 4) { let a = -1, b = -1, bv = 0; for (let i = 0; i < R.S.length && a < 0; i++) for (let j = 0; j < R.S.length; j++) if (R.S[i] && i !== j && !R.S[j]) { let v = 0; for (const s of [-1, 1]) { const q = j % 4 + s, n = q >= 0 && q < 4 && j + s !== i ? R.S[j + s] : null; if (n) v += C.rel(R.S[i], n) + C.rel(n, R.S[i]); } if (v > bv) { bv = v; a = i; b = j; } } if (a >= 0) { H.x0 = X.seatX(a % 4); H.y0 = S.yR[a >> 2] - 40; H.x1 = X.seatX(b % 4); H.y1 = S.yR[b >> 2] - 40; S.hand = 1; } else if (R.stage > 0) endTut(); }
}
const mus = { v: 0, w: -2, run: false, acc: false, pia: false, cor: false, h: 'ville' };
function frame(t) {
  requestAnimationFrame(frame); const raw = t - last; last = t; if (document.hidden) return; const dt = Math.min(.05, Math.max(.001, raw / 1000)); const c0 = M.prof ? performance.now() : 0;
  if (raw < 100) { ema += (raw - ema) * .04; if (ema > 21 && V.q > .62) { if (++slow > 70) { V.q -= .1; slow = 0; G.size(V.cw, V.ch); } } else slow = 0; }   // image trop lente : on baisse la definition, jamais la cadence
  if (toT > 0 && (toT -= dt) <= 0) $('toast').classList.remove('on'); if (caT > 0 && (caT -= dt) <= 0) $('cap').classList.remove('on');
  if (R && !modal && !card && !(queue.length && R.phase !== 'route')) { acc += dt * speed; while (acc >= 1 / 30 && R) { acc -= 1 / 30; C.step(R, 1 / 30); if (R.ev.length) events(); if (!R) break; if (modal) { acc = 0; break; } } if (R && R.phase !== lastPhase && !R.over) phase(); if (R) S.vt = R.phase === 'route' ? .25 + R.v * .85 : 0; } else if (R && R.ev.length) events(); else if (R && R.phase === 'route') S.vt = .3;
  hT += dt; if (hT > .1) { hT = 0; if (R) { hud(); tutor(); if (lastPhase === 'quai' && plY !== Math.round(X.qy() * 2)) { plY = Math.round(X.qy() * 2); plates(); } } }
  X.draw(dt); mus.v = S.v; mus.w = R && R.w !== undefined ? R.w : -2; mus.run = S.v > .15; if (R) { mus.h = R.to ? R.to.h : R.node.h; mus.acc = mus.pia = mus.cor = false; for (const p of R.S) if (p && !p.faded) { const i = p.d.id; if (i === 'baptiste' || i === 'elias' || i === 'colombe') mus.acc = true; if (i === 'vadim' || i === 'lucie') mus.pia = true; if (i === 'ygor') mus.cor = true; } } else { mus.acc = mode === 'titre'; mus.h = S.biome; } Snd.tick(mus);
  if (M.prof) { const d = performance.now() - c0; M.perf.cpu += d; M.perf.n++; if (d > M.perf.worst) M.perf.worst = d; M.perf.q = Math.max(M.perf.q, G.nq); }
}
let plY = 0;
function resize() { const r = app.getBoundingClientRect(); G.size(r.width || 360, r.height || 780); S.snap = 1; if (R) { X.draw(.001); plates(); if (R.phase === 'carte') drawMap(); } }
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { Snd.pause(document.hidden); if (document.hidden) { keep(); store(); if (R && R.phase === 'route' && !modal) pause(); } });
window.goBack = () => { if (modal) { return true; } if (mode === 'depot' || mode === 'carnet') { go('titre'); return true; } if (R) { pause(); return true; } return false; };
const M = window.M = { save, start, go, get R() { return R; }, S, C, X, V, prof: false, perf: { cpu: 0, n: 0, worst: 0, q: 0 }, close, events, phase, get modal() { return !!modal; }, set speed(v) { speed = v; }, set tut(v) { tut = v; }, over, ending, arrive };
(async () => {
  Snd.set(save.snd); const r = app.getBoundingClientRect(); try { await G.load(); } catch (e) { $('load').textContent = 'Ce téléphone ne sait pas dessiner le train (WebGL absent).'; return; }
  const bin = atob(ATLAS_SRC.split(',')[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); blobUrl = URL.createObjectURL(new Blob([u], { type: 'image/webp' })); const st = document.createElement('style'); st.textContent = `.atl{background-image:url(${blobUrl})}`; document.head.append(st);
  if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); G.size(r.width || 360, r.height || 780); go('titre'); document.body.classList.add('ready'); requestAnimationFrame(t => { last = t; frame(t); });
})();
}
