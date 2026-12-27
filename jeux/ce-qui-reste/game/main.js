'use strict';
/* Ce qui reste - déroulement du jeu. Le canvas dessine les dioramas, le HTML porte les textes. */
const $ = i => document.getElementById(i), V = G.V;
const typo = s => String(s).replace(/'/g, '’').replace(/ ([?!;:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (\d{3}|h|kWh|francs)/g, '$1\u00a0$2');
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = typo(x); return e; };
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));

/* ------------------------------------------------------------------ sauvegarde */
const VIDE = () => ({ v: 1, d: {}, l: {}, h: null, s: {}, p: {}, c: {}, e: {}, f: {}, ech: {}, garde: [], vuL: {}, lu: {}, son: 1, vib: 1, pro: 0 });
let S = VIDE();
const hot = window.claude && window.claude.hot;
try { const j = JSON.parse(localStorage.getItem('ce-qui-reste') || 'null') || (hot && hot.data); if (j && j.v === 1) S = Object.assign(VIDE(), j); } catch (e) { }
const save = () => { try { localStorage.setItem('ce-qui-reste', JSON.stringify(S)); } catch (e) { } };
try { hot && hot.snapshot && hot.snapshot(() => S); } catch (e) { }
const vib = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };
const progres = () => .28 + .72 * ROOMS.filter(x => S.d[x.id]).length / ROOMS.length;

/* ------------------------------------------------------------------ projection */
const CAM = { iso: [45, 30], face: [0, 30], haut: [0, 50] };
const LARG = { cuisine: 6.3, octobre: 6.3, ecluse: 6.3, bal: 6.8, noel: 7, atelier: 6.5, quai: 6.3, tournee: 7.4, panne: 6.3, bureau: 6.9, grenier: 6.3, salon: 6.3 };
const NUIT = { cuisine: [44, 30, 24], octobre: [29, 30, 36], ecluse: [35, 48, 39], bal: [27, 26, 47], noel: [42, 22, 25], atelier: [30, 27, 42], quai: [30, 34, 44], tournee: [35, 48, 33], panne: [27, 26, 34], bureau: [32, 27, 26], grenier: [35, 26, 21], salon: [39, 27, 32], parole: [39, 27, 32] };
const sombre = n => NUIT[n].map(v => v / 255);
const CY = { cuisine: 1.3, octobre: 1.3, ecluse: .75, bal: .9, noel: 1.95, atelier: 1.0, quai: 1.1, tournee: .15, panne: 1.3, bureau: .1, grenier: 1.25, salon: 1.3 };
const cam = { ca: 0, sa: 0, ce: 0, se: 0, cy: 0 };
function setCam(c, bg) { const [a, e] = CAM[c || 'iso'].map(v => v * Math.PI / 180); cam.ca = Math.cos(a); cam.sa = Math.sin(a); cam.ce = Math.cos(e); cam.se = Math.sin(e); cam.cy = CY[bg]; G.cadre(LARG[bg]); }
const X = p => V.x + (p[0] * cam.ca + p[1] * cam.sa) * V.u;
const Y = p => V.y - ((p[1] * cam.ca - p[0] * cam.sa) * cam.se + (p[2] || 0) * cam.ce - cam.cy) * V.u;
const prof = p => p[0] * cam.sa - p[1] * cam.ca + (p[2] || 0) * .1;
const ecran = (sx, sy) => [V.x + sx * V.u, V.y - (sy - cam.cy) * V.u];

/* ------------------------------------------------------------------ objets : image, taille d'affichage */
const SC = { edf: 1.55, impots: 1.55, catalogue: 1.45, dentiste: 1.65, lucie: 1.55, soulier: 1.45, plume: 1.25, ruban: 1.45, robe: 1.45, rond: 1.6, ticket: 1.55, photo: 1.35, medaille: 1.4, carton: 1.15, coussin: 1.1, alliance: 1.5, limonade: 1.2, tarte: 1.15, mot: 1.5, lunettes: 1.4, factures: 1.2, sucre: 1.1, parapluie: .95, valise: 1.1, assiette: .85 };
const FX = ATLAS.fx, VIDEIMG = { x0: 0, x1: 0, y0: 0, y1: 0, h: 1, u0: 0, u1: 0, v0: 0, v1: 0, t: 's_fx' };
const vrai = n => n === 'claire' ? (S.l.atelier === 'r' ? 'claire' : 'claireb') : n === 'temoin' ? 'perrin' : n === 'robe' ? 'ruban' : n === 'oie' && (bgN === 'bal' || bgN === 'ecluse' && !(P.src && P.src.type === 'echelle' && (P.sa || a).oie > 2)) ? 'pigeon' : n; // l'oie n'était qu'un pigeon
const sprite = n => { const A = ATLAS[bgN]; return (A && A[vrai(n)]) || VIDEIMG; };
/* pose (assis, bras levés...) et côté vers lequel la personne regarde */
const image1 = (n, v, g, o) => { const A = ATLAS[bgN], b = vrai(n); if (!A) return VIDEIMG; const k = v && (A[b + ':' + v]) ? b + ':' + v : b; return (o && A[k + '_' + o]) || (g && A[k + '_g']) || A[k] || VIDEIMG; };
const taille = n => n === 'lucrouge' && !S.d.ecluse ? .55 : SC[n] || 1;
const NOMS = { henri: 'Henri', claire: 'Claire', helene: 'Hélène', tarte: 'La tarte', oie: 'Général', marcel: 'Marcel', suz11: 'Suzanne', luc6: 'Lucie', caisse: 'La caisse', suzbleu: 'La robe bleue', lucrouge: 'La robe rouge', henri23: 'Henri', joris: 'Joris', limonade: 'La limonade', parapluie: 'Le parapluie', disque: 'Le tourne-disque', alliance: "L'alliance", marcel62: 'Marcel', assiette: "L'assiette", tablier: 'La chaise de Suzanne', suz23: 'Suzanne', lucchemise: 'Lucie', coussin: 'Le coussin', berceau: 'Le berceau', temoin: 'Mlle Perrin', edf: 'Enveloppe EDF', impots: 'Impôts', catalogue: 'Catalogue', dentiste: 'Dentiste', lucie: 'Lettre du Canada', soulier: 'Le soulier', plume: 'La plume', ruban: 'Le ruban', rond: 'Le rond de serviette', ticket: 'Le ticket', photo: 'La photo', carton: 'Le carton', medaille: 'La médaille' };

/* ------------------------------------------------------------------ état d'affichage */
let etat = 'charge', room = null, si = 0, st = null, a = {}, clues = [], P = [], drag = null, over = null, net = .3, netT = .3, bgN = 'maison_eteinte', fA = [.07, .06, .11], tA = fA.slice(), T0 = 0, tm = 0;
let bougie = { x: 180, y: 300, f: 0 }, tourVu = 0, momVu = null, aideN = 0, secoue = 0, flash = 0, liens = [], echoFx = null, parleur = null, revoir = false, choisi = [], busy = false, dernierAide = null, scene = null;
const key = () => room.id + si, dec = () => S.c[key()] || (S.c[key()] = []);
const nuitOn = () => st && st.nuit && !revoir ? 1 : 0;

/* ------------------------------------------------------------------ transitions et petits textes */
let motT = 0;
function mot(t, ms) { const m = $('mot'); m.textContent = typo(t); m.classList.add('vu'); clearTimeout(motT); motT = setTimeout(() => m.classList.remove('vu'), ms || 1600 + t.length * 45); }
const pause = ms => new Promise(r => setTimeout(r, ms));
async function fondu(f) { if (busy) return; busy = true; drag = null; $('voile').classList.remove('off'); await pause(400); $('mot').classList.remove('vu'); try { await f(); } catch (e) { console.error(e); mot("Une image n'a pas pu se charger. Réessaie."); await maison0(); } await pause(60); $('voile').classList.add('off'); busy = false; }
const mode = e => { etat = e; document.body.dataset.e = e; };

/* ------------------------------------------------------------------ maison */
const CX = [-2.32, 0, 2.32], ZR = r => r * 1.84 + .1;
const CELL = [[0, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [0, 3], null, [1, 3], [2, 3], [2, 0]];
const lum = new Float32Array(13);
const ouvert = x => !S.d[x.id] && x.need.every(n => S.d[n]);
const dispo = () => ROOMS.filter(ouvert);
const dansFen = i => { const L = ROOMS.filter(x => x.win === i); return L.find(ouvert) || L.filter(x => S.d[x.id]).pop() || null; };
function rect(i) { const c = CELL[i]; if (!c) return [-1.0, 7.5, 2.0, 1.9]; return [CX[c[0]] - 1.1, ZR(c[1]) * .99 - .1, 2.2, 1.72]; }
const HX = v => V.hx + v * V.hu, HY = v => V.hy - (v - 4.72) * V.hu;
async function maison0() {
  await Promise.all([G.bg('maison_eteinte'), G.bg('maison_allumee')]); room = st = scene = null; revoir = false; P = []; V.red = 1; G.place(); $('marques').textContent = ''; Snd.pluie(0); Snd.lieu('maison', progres()); document.body.classList.remove('nuit');
  fA = [.055, .06, .10]; tA = fA.slice(); mode('maison'); titre();
  dispo().forEach(x => { G.script(x.bg).catch(() => { }); if (ATLAS[x.bg]) G.script('s_' + x.bg).catch(() => { }); }); setTimeout(echos, 700);
}
const maison = () => fondu(maison0);
function titre() {
  const h = document.querySelector('h1'), t = 'Ce qui reste', p = progres(); h.textContent = ''; [...t].forEach((c, i) => { const s = el('span', '', c === ' ' ? '\u00a0' : c); s.style.opacity = c === ' ' || ((i * 7 + 3) * 29 % 97) / 97 < p ? 1 : .22; h.append(s); });
  const d = dispo(), n = ROOMS.filter(x => S.d[x.id]).length;
  $('mS').textContent = typo(!S.pro ? "Une maison, douze fenêtres éteintes." : !d.length ? "Toutes les fenêtres sont allumées." : d[0].q);
  $('mS').className = S.pro && d.length ? 'q' : ''; $('bGo').textContent = typo(!S.pro ? 'Entrer' : d.length ? d[0].t : 'Revoir le dernier choix'); $('bF').hidden = false;
}
async function echos() {
  if (etat !== 'maison') return;
  for (const [i, e] of ECHOS.entries()) if (!S.ech[i] && e.si(S)) {
    if (etat !== 'maison') return; S.ech[i] = 1; save(); const de = S.der ? ROOM[S.der].win : 0; echoFx = { de, a: ROOM[e.dans].win, t: tm }; Snd.play('boite', 7, .4, .5); mot(e.t, 4300); await pause(4500); echoFx = null;
  }
}
function toucheMaison(x, y) {
  for (let i = 0; i < 12; i++) { const r = rect(i); if (x >= HX(r[0]) - 3 && x <= HX(r[0] + r[2]) + 3 && y <= HY(r[1]) + 3 && y >= HY(r[1] + r[3]) - 3) { const R = dansFen(i); Snd.play('prend', 0, .5); if (!S.pro) return prologue(); if (!R) return mot("Cette fenêtre est encore éteinte. Elle dépend d'autres souvenirs."); return S.d[R.id] ? revoirPiece(R) : entrer(R); } }
}
const prologue = () => fondu(async () => { await present(); dire(PROLOGUE, () => { S.pro = 1; save(); maison(); }); });

/* ------------------------------------------------------------------ dialogue, dans le salon d'aujourd'hui */
async function present(claire) {
  await G.bg('parole'); room = null; st = null; V.red = 1; scene = 'present'; bgN = 'parole'; G.cadre(7, claire ? 1.05 : 1.32); fA = sombre('parole'); tA = fA.slice(); net = netT = .75 + .4 * progres(); document.body.classList.remove('nuit'); Snd.pluie(0);
  P = []; duo = claire ? ['suz82', 'claire59', 'camille'] : ['suz82', 'camille']; $('marques').textContent = ''; mode('parole');
}
let duo = [], clin = [2, 4, 3]; const TIMBRE = { suz82: 'S', camille: 'C', claire59: 'K' }, lumP = { suz82: 1, camille: 1, claire59: 1 };
function dessineParole(dt) {
  const A = ATLAS.parole, q = parleur && parleur.q, tr = triste(); for (let i = 0; i < duo.length; i++) { const n = duo[i], moi = q === TIMBRE[n]; lumP[n] = ease(lumP[n], !q || q === 'N' || q === 'X' || moi ? 1 : .60, dt, 5);
    const l = lumP[n], c = G.rgba(l, l, l, 1), e = tm - (parleur ? parleur.t : 0), parle = moi && e < Math.min(3.4, .5 + dL[dI][1].length * .032) && Math.sin(e * 15) + .5 * Math.sin(e * 23) > -.15; if (tm > clin[i] + .13) clin[i] = tm + 2 + Math.random() * 4;
    const dx = n === 'claire59' ? .17 : 0; const h = tr && A[n + ':t'] ? 't' : ''; G.pose(A[n], c, dx); if (h) G.pose(A[n + ':t'], c, dx); if (parle) G.pose(A[n + ':' + h + 'p'], c, dx); else if (tm > clin[i]) G.pose(A[n + ':' + h + 'c'], c, dx); }
}
const QUI = { S: 'Suzanne, ta grand-mère', C: 'Toi, Camille', K: 'Claire, ta mère', N: '', X: 'La voix' };
let dL = [], dI = 0, dF = null, dT = 0;
function dire(L, f) { dL = L; dI = -1; dF = f; suite(); }
/* 3e valeur d'une réplique : t = Suzanne est bouleversée à partir d'ici, j = elle va mieux */
const triste = () => { for (let i = Math.min(dI, dL.length - 1); i >= 0; i--) if (dL[i][2]) return dL[i][2] === 't'; return false; };
function avant() { if (dI <= 0 || !dF) return; dI -= 2; dT = -1; suite(); }
function suite() {
  if (!dF || tm - dT < .22 && dI >= 0) return; dT = tm; dI++; if (dI >= dL.length) { parleur = null; const f = dF; dF = null; f && f(); return; }
  $('dial').classList.remove('choisir'); $('dO').textContent = ''; $('dArr').disabled = !dI; $('dNo').textContent = dI + 1 + ' / ' + dL.length; const [q, t] = dL[dI]; if (q === '?') return douter(dL[dI]); $('dQ').textContent = QUI[q]; $('dQ').hidden = !QUI[q]; $('dT').textContent = typo(t); $('dial').className = q; parleur = { q, t: tm }; if (dI) Snd.play('papier', 5, .16, 0);
}
/* « Ça m'étonnerait » : à toi de repérer ce qui est peu probable dans ce qu'elle raconte */
function douter(l) {
  parleur = { q: 'C', t: tm }; $('dQ').hidden = true; $('dT').textContent = typo(l[1]); $('dial').className = 'N choisir'; Snd.play('boite', 3, .3);
  l[2].forEach(([t, r]) => { const b = el('button', '', t); b.onclick = e => { e.stopPropagation(); if (r === 1) { b.className = 'juste'; Snd.play('lumiere', 5, .5); vib(15); $('dT').textContent = typo("Ça m'étonnerait, en effet."); $('dO').querySelectorAll('button').forEach(x => x.disabled = true); setTimeout(() => { if (dF && dL[dI] === l) { $('dial').classList.remove('choisir'); suite(); } }, 900); } else { b.disabled = true; Snd.play('non', 0, .35); $('dT').textContent = typo(r); } }; $('dO').append(b); });
}
let gx = null; // balayer vers la droite revient en arrière, vers la gauche avance
$('dial').addEventListener('pointerdown', e => { gx = e.clientX; });
$('dial').addEventListener('click', e => { Snd.init(); const d = gx === null ? 0 : e.clientX - gx; gx = null; if (e.target.closest('#dArr') || d > 40) avant(); else if (!$('dial').classList.contains('choisir')) suite(); });

/* ------------------------------------------------------------------ entrer dans un souvenir */
function entrer(R) {
  Snd.init(); Snd.play('souffle', 0, .5);
  G.script(R.bg).catch(() => { }); if (ATLAS[R.bg]) G.script('s_' + R.bg).catch(() => { });
  const s = R.steps[S.s[R.id] || 0]; if (s && s.type === 'choix') return blessure(R, s); // reprise juste avant un choix
  if (S.lu[R.id]) return fondu(() => ouvrir(R));
  fondu(async () => { await present(R.id === 'reste'); dire(introDe(R), () => { S.lu[R.id] = 1; save(); fondu(async () => { await ouvrir(R); fiche2(R, 1); }); }); });
}
const introDe = R => typeof R.intro === 'function' ? R.intro(S) : R.intro;
/* avant un choix : Suzanne, aujourd'hui, et ce qui lui fait mal */
const avantDe = s => s.lie === 'tarte' ? s.avant : s.avant.concat([['N', "Dans dix minutes, elle aura oublié que vous en avez parlé. Que vas-tu lui répéter ?"]]);
const blessure = (R, s) => fondu(async () => { await present(); dire(avantDe(s), () => fondu(async () => { await ouvrir(R); net = 1; })); });
/* le but d'un souvenir, et la conversation à relire : à l'entrée, puis par le bouton « ? » */
function fiche2(R, neuf) {
  ouvrirFeuille(D => {
    D.append(el('small', '', 'Tu cherches')); D.append(el('h2', '', R.q)); const dl = el('dl');
    ['Suzanne raconte', 'Ce qui cloche', "D'où viennent les indices", 'À toi'].forEach((n, i) => { if (!neuf || i > 1) dl.append(el('dt', '', n), el('dd', '', R.but[i])); }); D.append(dl);
    if (!neuf) paroles(D, R);
  }); $('fX').textContent = neuf ? 'Commencer' : 'Fermer';
}
function paroles(D, R) { // tout ce qui a été dit autour d'un souvenir
  const s = R.steps.find(s => s.avant), L = introDe(R).concat(s && (S.l[s.lie] && S.d[R.id] || S.s[R.id] === R.steps.indexOf(s)) ? avantDe(s) : [], S.d[R.id] && R.apres ? R.apres(S) : []);
  D.append(el('h3', '', 'La conversation')); L.filter(x => x[0] !== '?').forEach(([q, t]) => { const p = el('p', q === 'N' ? 'recit' : ''); if (q !== 'N') p.append(el('b', '', { S: 'Suzanne', C: 'Camille', K: 'Claire' }[q] + '. ')); p.append(typo(t)); D.append(p); });
}
$('info').onclick = () => { if (room && !busy) fiche2(room); };
async function ouvrir(R) {
  await G.bg(R.bg); room = R; revoir = false; scene = null; bgN = R.bg; setCam(R.cam, R.bg); fA = sombre(R.bg); tA = fA.slice(); document.body.classList.toggle('nuit', !!(R.sombre || R.nuit)); $('tT').textContent = typo(R.t); $('tR').textContent = typo(R.an + '. ' + R.regle);
  Snd.lieu(R.id, progres()); net = .1; etape(S.s[R.id] || 0); mode('piece');
}
function revoirPiece(R) {
  fondu(async () => {
    await G.bg(R.bg); room = R; revoir = true; bgN = R.bg; setCam(R.cam, R.bg); fA = sombre(R.bg); tA = fA.slice(); document.body.classList.toggle('nuit', !!R.sombre); $('tT').textContent = typo(R.t); $('tR').textContent = typo(R.an);
    si = 0; R.steps.forEach((s, i) => { if (['place', 'temoin', 'scinde', 'chemin', 'boucle', 'ordre', 'grenier', 'garde', 'grille', 'echelle'].includes(s.type)) si = i; }); const s0 = si; si = s0; st = R.steps[si]; a = JSON.parse(JSON.stringify(S.p[key()] || {})); clues = []; tourVu = -1; momVu = null; netT = 1; net = .6; V.red = 1; G.place(); monter(); Snd.lieu(R.id, progres());
    const Z = $('zone'); Z.textContent = ''; const I = $('indices'); I.textContent = ''; $('consigne').textContent = ''; const ec = eclatsIci(), nv = ec.filter(e => !S.e[ECLATS.indexOf(e)]).length;
    $('consigne').textContent = typo(nv ? 'Quelque chose est resté ici. Touche ce qui brille.' : 'Ce souvenir tient.');
    R.steps.forEach(s => { if (s.appris) I.append(el('li', '', s.appris)); if (s.type === 'choix' && S.l[s.lie]) I.append(el('li', '', (S.l[s.lie] === 'r' ? 'Tu lui as dit la vérité. ' : 'Tu lui as laissé sa version. ') + MENSONGES[s.lie][S.l[s.lie] + 'E'])); });
    ec.forEach(e => { if (S.e[ECLATS.indexOf(e)]) I.prepend(el('li', e.k, e.t)); }); $('aide').hidden = true; $('ok').hidden = false; $('ok').textContent = 'Revenir à la maison'; $('ok').disabled = false; mode('revoir');
  });
}
const eclatsIci = () => room ? ECLATS.filter(e => (e.room === room.id || (room.id === 'ecluse2' && e.room === 'ecluse')) && S.d[e.need]) : [];

/* ------------------------------------------------------------------ une étape */
function etape(i) {
  si = i; st = room.steps[i]; coches = {}; dernierPose = null; taire(); $('ok').classList.remove('pret'); S.s[room.id] = i; aideN = 0; dernierAide = null; choisi = []; drag = over = null; tourVu = 0;
  const init = typeof st.init === 'function' ? st.init(S) : st.init || {}; a = S.p[key()] ? JSON.parse(JSON.stringify(S.p[key()])) : { ...init };
  if (st.type === 'chemin' && !a.path) a = { path: [] }; if (st.type === 'grille' && a.o === undefined) a = { o: [3, 2, 0][i] }; if (st.type === 'ordre' && a.m1 === undefined) st.melange.forEach((m, j) => a[m] = j); if (st.type === 'boucle' && a.heure === undefined) st.traits.forEach(t => a[t.id] = null);
  momVu = st.type === 'ordre' ? st.melange[0] : null;
  clues = typeof st.clues === 'function' ? st.clues(S) : st.clues || []; clues.forEach(c => { if (c.tour !== undefined || st.type === 'garde' || st.type === 'grille') { if (!dec().includes(c.id)) dec().push(c.id); } });
  reduire(); monter(); panneau(); netteté(); save(); vivre(1);
  if (st.lecture && !S.vuL[st.lecture]) { S.vuL[st.lecture] = 1; save(); const L = LECTURES[st.lecture], R = room; setTimeout(() => room === R && mot((si || R.id !== 'cuisine' ? 'Nouveau sens. ' : '') + L.n + ' : ' + L.d, 5200), 900); }
  if (st.nuit) { bougie.x = V.x; bougie.y = V.y; }
}
function reduire() { V.court = V.H < 760; V.red = st && !revoir ? st.type === 'boucle' ? (V.court ? .53 : .76) : st.type === 'grenier' ? (V.court ? .66 : .76) : V.court && (st.type === 'garde' || st.type === 'scinde') ? .82 : 1 : 1; G.place(); }
function netteté() { const C = clues.filter(c => c.test && c.tour === undefined), n = C.length ? C.filter(c => dec().includes(c.id)).length / C.length : 1; netT = ['paire', 'choix', 'geste'].includes(st.type) ? 1 : st.nuit ? .95 : .52 + .22 * n; }
/* construit les objets à l'écran pour l'étape en cours */
function monter() {
  P = []; const M = $('marques'); M.textContent = ''; const sp = st.type; const add = (n, o) => { const q = Object.assign({ n, s: 1, x: V.x, y: V.bas + 30, p: null }, o); P.push(q); return q; };
  const placer = (r, id, s) => { // place finale d'une étape de type place / temoin déjà résolue
    r.pieces.forEach(p => { const v = id[p]; if (v && r.slots[v] && !r.slots[v].hors) add(p, { slot: v, fixe: 1, s: s || 1 }); }); if (r.fixe) for (const k in r.fixe) add(k, { p: r.fixe[k], fixe: 1 }); };
  let src = st, sa = a; if (['paire', 'choix'].includes(sp)) { let j = si - 1; while (j > 0 && ['paire', 'choix'].includes(room.steps[j].type)) j--; src = room.steps[j]; sa = S.p[room.id + j] || {}; }
  const fige = src !== st || revoir;
  switch (src.type) {
    case 'place': case 'temoin':
      if (fige) placer(src, sa); else { src.pieces.forEach(p => add(p, {})); if (src.fixe) for (const k in src.fixe) add(k, { p: src.fixe[k], fixe: 1 }); }
      if (src.type === 'temoin') { const q = add('temoin', { temoin: 1, fixe: fige }); if (fige) { q.p = src.postes[sa.temoin || 'banc'].p; q.temoin = 0; } } break;
    case 'echelle': src.pieces.forEach(p => add(p, { p: src.pos[p], ech: 1, fixe: fige })); break;
    case 'scinde': src.pieces.forEach(p => add(p, { fixe: fige })); break;
    case 'grenier': if (!fige) src.pieces.forEach(p => add(p, { p0: src.pos[p] })); else add('medaille', { p: src.pos.medaille, fixe: 1 }); break;
    case 'garde': src.objets(S).forEach(o => add(o.id, { info: o })); break;
  }
  P.src = src; P.sa = sa; P.fige = fige;
  if (sp === 'chemin' || src.type === 'chemin') for (const k in src.noeuds) { const s = el('span', '', src.noeuds[k].n); s.dataset.k = k; M.append(s); }
  if (src.type === 'scinde') for (const [t, x] of [[src.A, .2], [src.B, .8]]) { const s = el('span', 'an', t); s.dataset.x = x; M.append(s); }
  if (src.type === 'echelle' && !fige) src.pieces.forEach(p => { const s = el('span', '', ''); s.dataset.e = p; M.append(s); });
  if (sp === 'place' && src.slots.L1 && !fige) [1, 2, 3, 4].forEach(i => { const s = el('span', '', i + (i > 1 ? 'e' : 're')); s.dataset.l = 'L' + i; M.append(s); });
  // extras : changements venus d'autres souvenirs
  if (room.id === 'cuisine' && S.l.tarte === 'r') add('carton', { p: [.75, -1.75, 0], fixe: 1 });
  if (room.id === 'cuisine') add('suz35', { p: [-1.55, .75, 0], fixe: 1 });
  if (room.id === 'noel' && S.l.tarte === 'r') add('carton', { p: [-2.6, -1.0, 0], fixe: 1 }); if (room.id === 'noel' && S.d.grenier) add('rond', { p: [1.8, -1.0, 0], fixe: 1 });
  if (room.id === 'panne') add('helene', { p: [-1.1, -.55, .5], fixe: 1 });
  if (sp === 'geste') { P = []; P.fige = 1; add('suz82', { p: [-.05, .05, 0], fixe: 1 }); add('camille', { p: [1.5, -.75, 0], fixe: 1 }); add('claire59', { p: [-1.35, -1.25, 0], fixe: 1 }); add('lettres', { p: [.7, -1.6, 0], s: 1.2, fixe: 1 }); P.src = src; P.sa = sa; }
  if (st.type === 'garde') add('suz82', { p: [-.05, .05, 0], fixe: 1 });
  P.forEach(q => { const c = cible(q); q.x = c[0]; q.y = c[1]; q.k = c[2]; }); marques();
}
let rects = {};
const spots = [[-.8, .75], [-1.7, .35], [-.8, -.15], [-1.7, -.6], [-.8, -1.05], [-2.55, -.1], [-2.55, .75], [-1.65, 1.2], [-3.1, .3]];
/* où doit se trouver un objet : [x, y, échelle] */
function cible(q) { const c = cible0(q), s = P.src || st, sa = P.sa || a, sl = q.slot || (s && s.slots && sa[q.n]); q.g = q.regard !== undefined ? q.regard : c[0] > V.W / 2 + 4; q.v = q.tab || !q.w ? '' : q.w[2] > .4 && q.w[2] < .85 ? 'a' : ''; if (!q.tab && !q.ech && bgN === 'ecluse') q.v = sl === 'eau' ? 'e' : sl === 'cloche' ? 'c' : ''; return c; }
function cible0(q) { q.w = null;
  const s = P.src || st, sa = P.sa || a, u = V.u; let pos = q.p, k = q.s * taille(q.n); if (!s) { q.w = pos; q.z = prof(pos); return [X(pos), Y(pos), k]; }
  if (q.temoin) pos = s.postes[sa.temoin || 'marches'].p;
  else if (q.ech) { const S0 = sprite(q.n); k = (sa[q.n] || 1) * .2512 / S0.h; }
  else if (q.slot) pos = s.slots[q.slot].p;
  else if (q.fixe && s.mesures && s.mesures[q.n]) k = s.mesures[q.n] * .2512 / sprite(q.n).h;
  else if (!q.fixe || s.type === 'scinde') {
    if (s.type === 'place' || s.type === 'temoin') { const v = sa[q.n]; pos = v && s.slots[v] && !s.slots[v].hors ? s.slots[v].p : null; if (pos && v === 'cloche' && sa.caisse === 'cloche0') pos = [pos[0], pos[1], pos[2] + .29]; }
    else if (s.type === 'grenier') { const v = sa[q.n]; if (v && v !== 'grenier') { const d = $('zone').querySelector('[data-d="' + v + '"]'); if (d) { const r = rects[v] || (rects[v] = d.getBoundingClientRect()); return [r.left + r.width / 2, r.top + 36, Math.min(.8 * k, 32 / (sprite(q.n).h * V.u))]; } } pos = q.p0; }
    else if (s.type === 'garde') { const w = s.places.find(p => sa[p] === q.n); pos = w ? s.slots[w] : null; }
    else if (s.type === 'scinde') { const v = sa[q.n]; if (v) { const L = s.pieces.filter(p => sa[p] === v), i = L.indexOf(q.n), sp = spots[i], c = ecran(v === 'A' ? sp[0] : -sp[0], sp[1]); q.z = -sp[1]; return [c[0], c[1], k * .92]; } }
    if (s.mesures && s.mesures[q.n]) k = s.mesures[q.n] * .2512 / sprite(q.n).h * (pos ? 1 : 1.25);
  }
  if (q.slot && s.mesures && s.mesures[q.n]) { k = s.mesures[q.n] * .2512 / sprite(q.n).h; if (q.slot === 'cloche' && sa.caisse === 'cloche0') pos = [pos[0], pos[1], pos[2] + .29]; }
  if (!pos) { const L = P.filter(o => !o.fixe && !o.temoin && horsJeu(o)), i0 = L.indexOf(q), R = L.length > 6 ? 2 : 1, m = R > 1 ? Math.ceil(L.length / 2) : L.length, r = i0 / m | 0, i = i0 - r * m, n = r ? L.length - m : m, w = V.W / Math.max(n, 5), f = Math.min(1, w / (u * 1.05)); q.tab = 1; const h = (sprite(q.n).h || 1) * k * u; const lim = Math.min(f, (V.court ? 46 : 60) / h); return [V.W / 2 + (i - (n - 1) / 2) * w, V.bas + (V.court ? 42 + r * 50 : 50 + r * 64), k * lim]; }
  q.tab = 0; q.w = pos; q.z = prof(pos); if (q.n === 'assiette' && s.miroir) { const c = [pos[0], -.02, .97]; q.z = 1; return [X(c), Y(c), k]; } return [X(pos), Y(pos) - (s.miroir && !q.fixe ? u * .11 : 0), k];
}
function horsJeu(o) { const s = P.src || st, sa = P.sa || a; if (s.type === 'place' || s.type === 'temoin') { const v = sa[o.n]; return !v || (s.slots[v] && s.slots[v].hors); } if (s.type === 'garde') return !s.places.some(p => sa[p] === o.n); if (s.type === 'scinde') return !sa[o.n]; return false; }
function marques() {
  const s = P.src || st; for (const m of $('marques').children) { if (m.id === 'lettre') continue;
    let x = 0, y = 0; const d = m.dataset; if (m.className === 'bulle') { const l = m.offsetWidth / 2 + 8; x = clamp(X(SUZ) - 12, l, V.W - l); y = Y([SUZ[0], SUZ[1], 1.62]) - 26; } else if (d.k) { const p = s.noeuds[d.k].p; y = Y(p) + 19; const i = (a.path || []).indexOf(d.k); m.classList.toggle('on', i >= 0); m.textContent = typo((i >= 0 ? i + 1 + '. ' : '') + s.noeuds[d.k].n); const l = m.offsetWidth / 2 + 4; x = clamp(X(p), l, V.W - l); if (d.k === 'mairie') y += 9; else if (d.k === 'boulangerie') y -= 6; }
    else if (d.x) { x = V.W * d.x; y = V.tete + V.Q * .03; } else if (d.e) { const p = s.pos[d.e]; x = X(p); y = Y(p) + 11; m.textContent = typo(NOMS[d.e] + ' ' + a[d.e]); } else if (d.l) { const p = s.slots[d.l].p; x = X(p); y = Y(p) + 21; }
    m.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-50%)`;
  }
}

/* ------------------------------------------------------------------ panneau du bas */
const tab = () => ['place', 'temoin', 'scinde', 'garde'].includes(st.type) && P.src === st && !revoir;
function panneau() {
  const Z = $('zone'), I = $('indices'), b = $('bas'); Z.textContent = ''; I.textContent = ''; $('aide').hidden = false; $('ok').hidden = false; $('ok').textContent = 'Se souvenir'; $('consigne').textContent = typo(st.consigne || st.texte || room.regle);
  I.hidden = false; cadrer();
  if (st.type === 'boucle') tableau(Z); else if (st.type === 'ordre') file(Z); else if (st.type === 'grenier') { const D = el('div', 'dest'); st.dest.forEach(d => { const e = el('div', ''); e.append(el('b', '', st.destN[d].join(' '))); e.dataset.d = d; D.append(e); }); Z.append(D); }
  else if (st.type === 'garde') gens(Z); else if (st.type === 'grille') lettre(Z);
  else if (st.type === 'paire') { I.hidden = true; const D = el('div', 'cartes'); st.cartes.forEach(c => { const e = el('button', '', c.t); e.onclick = () => { const i = choisi.indexOf(c.id); i >= 0 ? choisi.splice(i, 1) : choisi.push(c.id); if (choisi.length > 2) choisi.shift(); [...D.children].forEach((x, j) => x.classList.toggle('on', choisi.includes(st.cartes[j].id))); Snd.play('papier', 0, .3); pret(); }; D.append(e); }); Z.append(D); $('ok').textContent = 'Rapprocher'; }
  else if (st.type === 'choix') { I.hidden = true; $('aide').hidden = $('ok').hidden = true; const m = MENSONGES[st.lie], D = el('div', 'duo'), dl = el('dl'); $('consigne').textContent = typo(m.n + ' : que vas-tu lui répéter ?'); dl.append(el('dt', '', 'Elle raconte'), el('dd', '', m.faux), el('dt', '', 'En vérité'), el('dd', '', m.vrai), el('dt', '', 'Sa blessure'), el('dd', '', m.mal)); D.append(dl); for (const [v, c] of [['r', 'rendre'], ['t', 'taire']]) { const e = el('button', c, m[v]); e.append(el('small', '', m[v + 'E'])); e.onclick = () => choix(v); D.append(e); } Z.append(D); }
  else if (st.type === 'geste') { I.hidden = true; $('aide').hidden = $('ok').hidden = true; const D = el('div', 'duo'); st.opts.forEach(([k, t, x]) => { const e = el('button', 'rendre', t); e.append(el('small', '', x)); e.onclick = () => geste(k); D.append(e); }); Z.append(D); $('consigne').textContent = typo(st.texte); }
  if (!I.hidden) indices(); pret();
}
function cadrer() { const b = $('bas'); if (!st && !revoir) return; const nT = st && tab() ? P.filter(o => !o.fixe && !o.temoin && horsJeu(o)).length : 0; let top = V.bas + (st && tab() ? V.court ? (nT > 6 ? 113 : 64) : nT > 6 ? 138 : 74 : 8); rects = {}; b.classList.toggle('perce', !!st && st.type === 'grenier' && !revoir); if (st && st.type === 'paire') top = V.bas - 34; const libre = st && !revoir && (st.type === 'choix' || st.type === 'geste'); b.style.maxHeight = libre ? '' : V.H - top + 'px'; b.classList.toggle('plein', !!revoir); }
function indices(neuf) {
  const I = $('indices'); I.textContent = ''; const D = dec(), vis = clues.filter(c => c.tour === undefined), L = D.map(i => vis.find(c => c.id === i)).filter(Boolean).reverse(); if (st.vif) L.sort((x, y) => (coches[x.id] ? 1 : 0) - (coches[y.id] ? 1 : 0));
  const reste = vis.length - L.length; if (reste > 0 && !st.vif) I.append(el('li', 'vide', L.length ? `Encore ${reste} ${reste > 1 ? 'choses' : 'chose'} à trouver dans la scène.` : 'Touche ce qui brille pour trouver des indices.'));
  L.forEach(c => { const e = el('li', c.k || 'vue'); if (c.d) e.append(el('b', c.d === 'Ton souvenir' ? 'toi' : '', c.d + '. ')); e.append(typo(c.t)); e.dataset.c = c.id; if (c.perrin) { const v = st.postes[a.temoin] && st.postes[a.temoin].voit.includes(c.perrin); e.append(el('em', v ? 'vu' : '', v ? 'De là, elle le voit : vrai.' : 'De là, elle ne le voit pas : faux.')); } if (c.id === neuf) e.classList.add('neuf'); if (coches[c.id]) e.classList.add('bon'); if (c.id === dernierAide) e.classList.add('montre'); I.append(e); });
  if (st.fiches) Object.keys(st.fiches).filter(k => D.includes('f_' + k)).forEach(k => I.append(el('li', 'lettre', st.fiches[k]))); I.scrollTop = 0;
}
function pret() { if (st.vif) return; const c = st.type === 'paire' ? choisi.length === 2 : !['choix', 'geste'].includes(st.type) && Logic.complete(st, a); $('ok').disabled = !c; }
function maj() { S.main = 1; requestAnimationFrame(() => vivre()); S.p[key()] = JSON.parse(JSON.stringify(a)); save(); pret(); marques(); cadrer(); if (st.type === 'garde') gens($('zone')); if (st.type === 'temoin') { const I = $('indices'), y = I.scrollTop; indices(); I.scrollTop = y; } }
/* le quai : une planche de cinq prises, en images */
const ICO = (() => { const h = (a, b) => `<circle cx="12" cy="12" r="9"/><path d="M12 12 ${a}M12 12 ${b}"/>`, tete = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`; return {
  heure: [h('8.300 14.600', '8.400 7'), h('9 14.300', '17.600 15.400')], temps: ['<path d="M7 13a4 4 0 0 1 .6-8 5 5 0 0 1 9.300 1.400A3.400 3.400 0 0 1 17 13zM8 16l-1.200 4M12.500 16l-1.200 4M17 16l-1.200 4"/>', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/>'],
  bebe: [tete(12, 8, 5, 'roux') + '<path d="M4.500 21c.8-4.500 3.500-7 7.500-7s6.700 2.500 7.500 7"/>' + tete(12, 18.5, 2.6, 'be'), tete(12, 9, 4.6, 'blond') + tete(12, 3.4, 2, 'blond') + '<path d="M4.500 21c.8-4.500 3.500-7 7.500-7s6.700 2.500 7.500 7"/>' + tete(12, 18.5, 2.6, 'be')],
  lucie: ['<circle cx="12" cy="11" r="7"/><path d="M9.300 10.500v.1M14.700 10.500v.1M9.500 14c1.500 1.200 3.500 1.200 5 0"/>', '<circle cx="12" cy="11" r="7" class="roux"/><path d="M8.500 9.500c1 5 1 6 .5 9M12 9v11M15.500 9.500c-1 5-1 6-.5 9"/>'],
  mots: ['<path d="M7 7l10 10M17 7 7 17"/>', '<path d="M19 12a7 7 0 1 1-2.300-5.200M17.500 2.800v4.400h-4.400"/>', '<path d="M4 6.500h16v11H4zM4 7l8 6 8-6"/>'] }; })();
const svg = (r, v) => { const w = document.createElement('i'); w.innerHTML = `<svg viewBox="0 0 24 24">${ICO[r][v]}</svg>`; return w.firstChild; };
const QUOI = { heure: 'Horloge', temps: 'Ciel', bebe: 'Bébé', lucie: 'Lucie', mots: 'Paroles' }, TOURNE = { heure: [1, 0], temps: [1, 0], bebe: [1, 0], lucie: [1, 0], mots: [1, 2, 0] };
function tableau(Z) {
  Z.textContent = ''; const D = el('div', 'prises'), col = i => { tourVu = i; Snd.play('prend', i, .3); tableau(Z); quaiScene(); };
  D.append(el('span', 'nom', '')); st.tours.forEach((_, i) => { const b = el('button', 'tete' + (tourVu === i ? ' on' : ''), String(i + 1)); b.setAttribute('aria-label', 'Version ' + (i + 1)); b.onclick = () => col(i); D.append(b); }); const v = el('button', 'tete vrai' + (tourVu < 0 ? ' on' : ''), 'Vrai'); v.onclick = () => col(-1); D.append(v);
  st.traits.forEach((r, j) => { D.append(el('span', 'nom', QUOI[r.id])); st.tours.forEach((x, i) => { const b = el('button', 'case' + (tourVu === i ? ' on' : '') + (aideN && a[r.id] !== null && a[r.id] !== x[j] ? ' ec' : '')); b.append(svg(r.id, x[j])); b.setAttribute('aria-label', `Version ${i + 1}, ${QUOI[r.id]} : ${r.opts[x[j]]}`); b.onclick = () => col(i); D.append(b); });
    const b = el('button', 'case vrai'); if (a[r.id] === null) b.textContent = '?'; else b.append(svg(r.id, a[r.id])); b.setAttribute('aria-label', `Vrai, ${QUOI[r.id]} : ${a[r.id] === null ? 'à choisir' : r.opts[a[r.id]]}`); b.onclick = () => changer(r.id); D.append(b); });
  Z.append(D); quaiScene();
}
function changer(id) { const O = TOURNE[id]; a[id] = a[id] === null ? O[0] : O[(O.indexOf(a[id]) + 1) % O.length]; tourVu = -1; Snd.play('pose', 4, .3); maj(); tableau($('zone')); }
let quaiV = null; function quaiScene() { quaiV = tourVu < 0 ? a : Object.fromEntries(st.traits.map((t, i) => [t.id, st.tours[tourVu][i]])); Snd.pluie(quaiV.temps === 0 ? 1 : 0); bulle(); }
/* ce que dit Suzanne, au-dessus d'elle */
function bulle() { const M = $('marques'); let b = M.querySelector('.bulle'); const s = P.src || st, v = quaiV && quaiV.mots; if (v === null || v === undefined || etat === 'maison') { if (b) b.remove(); return; } if (!b) { b = el('span', 'bulle'); M.append(b); } b.textContent = typo(s.traits[4].opts[v]); marques(); }
/* file des moments */
function file(Z) {
  Z.textContent = ''; const D = el('div', 'file'), M = st.moments; Z.append(D); D.textContent = '';
  const put = () => [...D.children].forEach(b => { b.style.left = a[b.dataset.m] / 7 * 100 + '%'; b.classList.toggle('on', b.dataset.m === momVu); b.firstChild.textContent = a[b.dataset.m] + 1; });
  const voir = () => { const m = M.find(x => x.id === momVu); $('consigne').textContent = typo((a[momVu] + 1) + '. ' + m.t); Snd.pluie(m.pluie); };
  st.melange.forEach((id, i) => { const b = el('button', ''); b.dataset.m = id; b.setAttribute('aria-label', M.find(x => x.id === id).t); if (typeof VIGNETTES !== 'undefined') b.style.backgroundImage = `url(${VIGNETTES[id]})`; b.append(el('i', '')); D.append(b);
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); momVu = id; put(); voir(); Snd.play('prend', 0, .4); });
    b.addEventListener('pointermove', e => { if (!b.hasPointerCapture(e.pointerId)) return; const r = D.getBoundingClientRect(), n = clamp((e.clientX - r.left) / r.width * 7 | 0, 0, 6), o = a[id]; if (n === o) return; for (const m of M) if (m.id !== id) { if (o < n && a[m.id] > o && a[m.id] <= n) a[m.id]--; else if (o > n && a[m.id] >= n && a[m.id] < o) a[m.id]++; } a[id] = n; put(); voir(); Snd.play('pose', 7, .25); maj(); }); });
  put(); setTimeout(() => { if (st && st.type === 'ordre' && momVu) Snd.pluie(M.find(x => x.id === momVu).pluie); }, 0);
}
/* les gens à garder */
function gens(Z) { Z.textContent = ''; const D = el('div', 'gens'), T = st.objets(S); for (const g in st.gens) D.append(el('span', st.places.some(p => a[p] && T.find(o => o.id === a[p]).qui.includes(g)) ? 'on' : '', st.gens[g])); [...D.children].forEach((e, i) => { if (e.className === 'on') e.style.background = COUL[Object.keys(st.gens)[i]]; }); Z.append(D); }
const COUL = { L: '#c8402f', C: '#b5711a', H: '#2f5f9c', M: '#3f7050', E: '#80507f' };
/* lettre et carte percée */
function lettre() {
  const M = $('marques'); M.textContent = ''; const L = el('div'); L.id = 'lettre'; const w = Math.min(V.Q * .9, 380), h = V.Q * .93; L.style.cssText = `left:${V.x - w / 2}px;top:${V.y - h / 2}px;width:${w}px;height:${h}px;pointer-events:auto;font-size:${w * .056}px`;
  const p = el('div', 'pap'), sp = () => { const i = document.createElement('i'); i.style.gridColumn = '1/-1'; return i; }; p.append(sp()); st.texte.forEach(l => l.split(' ').forEach(m => p.append(el('span', '', m)))); p.append(sp());
  const bird = '<path d="M2 9c5-1 8 1 10 4 1-5 4-9 10-10-3 3-4 6-4 9 0 4-3 7-7 7l-6 3 3-5C6 15 4 12 2 9z"/>', hir = (o, col) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.classList.add('hir'); s.innerHTML = bird; s.style.cssText = `${o & 2 ? 'bottom' : 'top'}:2px;${o & 1 ? 'right' : 'left'}:6px;${col ? 'fill:' + col : ''}`; return s; };
  p.append(hir(st.bon)); L.append(p); const c = el('div', 'car'), T = new Set(st.trous.map(t => t.join())); const bo = () => el('i', 'bo'); c.append(bo()); for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) c.append(el('i', T.has(y + ',' + x) ? 't' : '')); c.append(bo()); c.append(hir(0, '#fff3dc')); L.append(c); M.append(L);
  const tour = () => c.style.transform = `rotateY(${a.o & 1 ? 180 : 0}deg) rotateX(${a.o & 2 ? 180 : 0}deg)`; tour(); let x0, y0, on = 0;
  L.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; on = 1; L.setPointerCapture(e.pointerId); c.style.opacity = .95; });
  L.addEventListener('pointermove', e => { if (!on) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 34) return; on = 0; a.o ^= Math.abs(dx) > Math.abs(dy) ? 1 : 2; tour(); Snd.play('papier', 0, .5); maj(); $('consigne').textContent = typo(st.consigne || 'Lis les mots visibles, de haut en bas.'); });
  L.addEventListener('pointerup', e => { if (on && Math.hypot(e.clientX - x0, e.clientY - y0) < 8) { a.o ^= 1; tour(); Snd.play('papier', 0, .5); maj(); } on = 0; });
  $('consigne').textContent = typo(st.consigne || `La lettre de ${st.an}.` + (st.note ? ' ' + st.note : '')); if (st.note && st.consigne) $('zone').append(el('p', '', st.note));
}

/* ------------------------------------------------------------------ indices dans la scène */
const OBJ = { caf: [-.15, .15, 1.0], tasse: [.3, -.55, .95], mant: [-2.42, -1.95, 1.2], suc: [.55, .1, .95], pluie: [-2.4, -.65, 1.9] };
function pointsActifs() { // indices pas encore trouvés : [id, x, y, sens]
  const L = []; if (!room) return L;
  if (revoir) { eclatsIci().forEach(e => { const i = ECLATS.indexOf(e); if (!S.e[i]) L.push({ e: i, x: X(e.p), y: Y(e.p), k: e.k, t: e.t }); }); return L; }
  const D = dec(); let perrin = 0;
  for (const c of clues) { if (D.includes(c.id) || c.tour !== undefined || !c.k || st.type === 'grille') continue; let x, y;
    if (c.piece) { const q = P.find(o => o.n === c.piece); if (!q) continue; x = q.x; y = q.y - sprite(q.n).h * q.k * V.u * .55; } else if (c.p) { x = X(c.p); y = Y(c.p); } else if (c.m) [x, y] = ecran(...c.m); else if (c.slot) { const p = st.slots[c.slot].p; x = X(p); y = Y(p) - 12; } else if (c.obj) { const p = OBJ[c.obj]; x = X(p); y = Y(p); } else if (c.perrin) { if (perrin++) continue; const q = P.find(o => o.temoin); x = q.x; y = q.y - V.u * 1.1; } else continue;
    L.push({ c, x, y, k: c.k, piece: c.piece || (c.perrin && 'temoin') }); }
  return L;
}
/* une bulle à l'endroit même : ce que dit l'objet, ou ce que Suzanne répond */
let ditT = 0; const taire = () => $('dit').classList.remove('vu');
function dit(x, y, src, t, c) {
  const b = $('dit'); b.textContent = ''; if (src) b.append(el('b', c || '', src)); b.append(typo(t)); b.classList.add('vu'); const w = b.offsetWidth / 2 + 10, h = b.offsetHeight, haut = y - h - 26 > V.tete + 4, gx_ = clamp(x, w, V.W - w);
  b.style.transform = `translate(${gx_ - w + 10 | 0}px,${(haut ? y - h - 26 : Math.min(y + 30, V.bas - h - 6)) | 0}px)`; b.className = 'vu' + (haut ? '' : ' bas'); b.style.setProperty('--px', clamp(x - gx_ + w - 10, 18, b.offsetWidth - 18) + 'px'); clearTimeout(ditT); ditT = setTimeout(taire, 1700 + t.length * 48);
}
/* étapes « vives » : un indice trouvé se coche dès que la scène lui donne raison, et on y répond */
let coches = {};
function tient(c) {
  if (st.type === 'chemin') { const N = [...c.test.toString().matchAll(/indexOf\('(\w+)'\)/g)].map(m => m[1]); if (N.some(n => !a.path.includes(n))) return false; }
  let trou = false; const v = new Proxy(a, { get: (o, k) => { if (o[k] === undefined || o[k] === null) trou = true; return o[k]; } }); let ok = false; try { ok = c.test(v); } catch (e) { } return ok && !trou;
}
const NON = ["« Non. Pas comme ça. »", "« Ça ne me dit rien. »", "« Là, tu inventes. D'habitude, c'est moi. »", "« Hmm. Je n'en mettrais pas ma main au feu. »"]; let nonI = 0, avantV = {};
function vivre(muet) {
  if (!st || !st.vif || revoir || P.fige || drag) return; let neuf = null, faux = null, change = false; const D = dec(), bouge = Object.keys(a).find(k => a[k] !== avantV[k]); avantV = { ...a };
  for (const c of clues) { if (!D.includes(c.id)) continue; const o = tient(c); if (o !== !!coches[c.id]) change = true; if (o && !coches[c.id]) neuf = c; coches[c.id] = o; if (!o && !muet && bouge && a[bouge] && a[bouge] !== 'hors' && ['place', 'scinde', 'echelle'].includes(st.type) && c.test.toString().includes('a.' + bouge) && plein(c)) faux = faux || c; }
  if (change) indices(); const p = dernierPose || { x: V.x, y: V.y }, tout = clues.every(c => coches[c.id]) && Logic.complete(st, a);
  if (neuf && !muet) { Snd.play('boite', 9, .5); vib(10); flash = 0; dernierAide = null; dit(p.x, p.y - 40, '', neuf.rep); }
  else if (faux) { Snd.play('non', 3, .3); dit(p.x, p.y - 40, '', NON[nonI++ % NON.length]); const e = $('indices').querySelector('[data-c="' + faux.id + '"]'); if (e) { e.classList.add('faux'); $('indices').scrollTop = Math.max(0, e.offsetTop - $('indices').offsetTop - 4); } }
  $('ok').classList.toggle('pret', tout); $('ok').disabled = !tout; consigne();
}
/* tous les objets dont parle l'indice sont-ils placés ? */
function plein(c) { let t = false; try { c.test(new Proxy(a, { get: (o, k) => { if (o[k] === undefined || o[k] === null) t = true; return o[k]; } })); } catch (e) { } return !t; }
/* la consigne suit où on en est : chercher, puis faire, puis conclure */
function consigne() { if (!st || revoir || !st.vif) return; const n = clues.filter(c => !dec().includes(c.id)).length; $('consigne').textContent = typo(n ? (dec().length ? `Touche ce qui brille. Il reste ${n} indice${n > 1 ? 's' : ''}.` : 'Touche ce qui brille pour trouver des indices.') : $('ok').classList.contains('pret') ? 'Tout colle. Le souvenir peut revenir.' : st.faire || st.consigne); }
let dernierPose = null;
function trouver(h) {
  if (h.e !== undefined) { S.e[h.e] = 1; save(); mot(h.t, 5200); Snd.play('lumiere', 5, .5); $('indices').prepend(el('li', h.k + ' neuf', h.t)); return; }
  dec().push(h.c.id); save(); indices(h.c.id); netteté(); dit(h.x, h.y, h.c.d, h.c.t, h.c.d === 'Ton souvenir' ? 'toi' : ''); vivre(1); Snd.play({ vue: 'boite', odeur: 'souffle', voix: 'siffle', lettre: 'papier' }[h.k] || 'boite', h.k === 'vue' ? 5 : 0, .45, .5); vib(12);
}

/* ------------------------------------------------------------------ doigt */
const parRang = () => { const n = P.filter(o => o.tab).length; return Math.max(n > 6 ? Math.ceil(n / 2) : n, 5); };
let pt = null; const dist = (x, y, a, b) => Math.hypot(x - a, y - b);
const corps = q => [q.x, q.y - sprite(q.n).h * q.k * V.u * .45];
function prise(x, y) { let m = null, d = 1e9; for (const q of P) { if (q.fixe || q.n === 'suz82') continue; const [cx, cy] = corps(q), ry = Math.max(30, sprite(q.n).h * q.k * V.u * .55), rx = q.tab ? Math.max(20, Math.min(36, V.W / parRang() / 2)) : 32, e = Math.hypot((x - cx) / rx, (y - cy) / ry); if (e < 1.15 && e < d) { d = e; m = q; } } return m; }
G.cv.addEventListener('pointerdown', e => {
  Snd.init(); if (pt || busy) return; pt = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, b: 0 }; try { G.cv.setPointerCapture(e.pointerId); } catch (_) { }
  if (nuitOn()) { bougie.x = pt.x; bougie.y = pt.y - 30; }
  if (!st || revoir || etat !== 'piece' || P.fige) return;
  if (st.type === 'chemin') { tracer(pt.x, pt.y, 1); return; }
  const q = prise(pt.x, pt.y); if (q) { drag = { q, dx: q.x - pt.x, dy: q.y - pt.y, on: 0, v0: a[q.n] }; }
}, { passive: true });
G.cv.addEventListener('pointermove', e => {
  if (!pt || e.pointerId !== pt.id) return; pt.x = e.clientX; pt.y = e.clientY; const loin = dist(pt.x, pt.y, pt.x0, pt.y0) > 9; if (loin) pt.b = 1;
  if (nuitOn()) { bougie.x = pt.x; bougie.y = pt.y - 30; }
  if (st && st.type === 'chemin' && etat === 'piece' && !P.fige) { if (loin) tracer(pt.x, pt.y, 0); return; }
  if (!drag) return; if (!drag.on && loin) { drag.on = 1; taire(); Snd.play('prend', 0, .5); vib(8); }
  if (!drag.on) return;
  if (drag.q.ech) { const n = clamp(drag.v0 + Math.round((pt.y0 - pt.y) / 17), 1, 6); if (n !== a[drag.q.n]) { a[drag.q.n] = n; Snd.play('boite', n * 2 - 6, .35); maj(); } return; }
  over = cibleSous(pt.x, pt.y - 26); const nom = over && nomCible(over); if (nom !== drag.nom) { drag.nom = nom; $('consigne').textContent = typo(NOMS[drag.q.n] ? NOMS[drag.q.n] + (nom ? ' : ' + nom : '') : nom || drag.q.info && drag.q.info.n || ''); }
}, { passive: true });
function fini(e) {
  if (!pt || e.pointerId !== pt.id) return; const p = pt; pt = null; const D = drag; drag = null; const ov = over; over = null;
  if (busy) return; if (etat === 'maison') { if (!p.b) toucheMaison(p.x, p.y); return; } if (etat === 'parole') { if ($('dial').classList.contains('choisir')) { if (e.clientX - p.x0 > 40) avant(); } else if (!p.b) suite(); else if (e.clientX - p.x0 > 40) avant(); else if (p.x0 - e.clientX > 40) suite(); return; }
  if (D && D.on) { if (!D.q.ech) deposer(D.q, ov); else save(); $('consigne').textContent = typo(st.consigne || room.regle); if (st.vif) { if (D.q.ech) { dernierPose = { x: D.q.x, y: D.q.y - 40 }; vivre(); } consigne(); } return; }
  if (p.b || !room) return;
  if (st && st.type === 'boucle' && etat === 'piece' && !P.fige) { const T = [['heure', X([1, .3, 2.2]), Y([1, .3, 2.2]), 36], ['bebe', X(SUZ), Y([SUZ[0], SUZ[1], .8]), 0], ['lucie', X(LUC), Y([LUC[0], LUC[1], .9]), 40], ['mots', X(SUZ), Y([SUZ[0], SUZ[1], 1.2]), 40], ['temps', p.x, p.y < V.tete + V.Q * .12 ? p.y : -999, 30]].find(t => dist(p.x, p.y, t[1], t[2]) < t[3]); if (T && !pointsActifs().some(o => dist(p.x, p.y, o.x, o.y) < 34)) { changer(T[0]); return; } }
  const H = pointsActifs(); let h = null, d = 44; for (const o of H) { const k = D && o.piece === D.q.n ? 0 : dist(p.x, p.y, o.x, o.y); if (k < d) { d = k; h = o; } }
  if (h) { trouver(h); if (st.fiches && D && st.fiches[D.q.n]) fiche(D.q.n); return; }
  if (D) { if (st.fiches && st.fiches[D.q.n]) fiche(D.q.n); else if (D.q.info) mot(D.q.info.n + '. ' + D.q.info.d + ' (' + D.q.info.qui.map(g => st.gens[g]).join(', ') + ')', 4200); else { const c = clues.filter(c => c.piece === D.q.n && dec().includes(c.id))[0]; if (c) montrer(c.id); else if (NOMS[D.q.n]) $('consigne').textContent = typo(NOMS[D.q.n]); D.q.saut = tm; } Snd.play('prend', 3, .3); }
}
function fiche(n) { const k = 'f_' + n; if (!dec().includes(k)) { dec().push(k); save(); } indices(); mot(st.fiches[n], 3600); }
function montrer(id) { dernierAide = id; indices(); const e = $('indices').querySelector('[data-c="' + id + '"]'); if (e) $('indices').scrollTop = Math.max(0, e.offsetTop - $('indices').offsetTop - 4); }
G.cv.addEventListener('pointerup', fini); G.cv.addEventListener('pointercancel', e => { if (pt && e.pointerId === pt.id) { pt = null; drag = null; over = null; } });
/* emplacement sous le doigt */
function cibleSous(x, y) {
  const q = drag.q; if (st.type === 'scinde') return y < V.bas + 6 && y > V.tete ? { s: x < V.x ? 'A' : 'B' } : null;
  if (st.type === 'grenier') { for (const e of $('zone').querySelectorAll('[data-d]')) { const r = e.getBoundingClientRect(), i = x > r.left - 3 && x < r.right + 3 && y + 26 > r.top - 3 && y + 26 < r.bottom + 3; e.classList.toggle('on', i); if (i) over = e; } const o = $('zone').querySelector('.on'); return o ? { s: o.dataset.d } : null; }
  let m = null, d = 74; const essai = (s, p) => { const k = dist(x, y, X(p), Y(p) - 24); if (k < d) { d = k; m = { s, p }; } };
  if (q.temoin) for (const k in st.postes) essai(k, st.postes[k].p); else if (st.type === 'garde') st.places.forEach(k => essai(k, st.slots[k])); else (st.slotsOf ? st.slotsOf(q.n) : Object.keys(st.slots)).forEach(k => { if (!st.slots[k].hors) essai(k, st.slots[k].p); });
  return m;
}
const nomCible = o => st.type === 'scinde' ? st[o.s] : st.type === 'grenier' ? st.destN[o.s].join(' ') : st.type === 'garde' ? '' : (o.p && drag.q.temoin ? st.postes : st.slots)[o.s].n;
function deposer(q, ov) { dernierPose = ov && ov.p ? { x: X(ov.p), y: Y(ov.p) - 30 } : { x: q.x, y: q.y };
  const n = q.n, hors = st.slots && st.slots.hors ? 'hors' : null; Snd.play('pose', q.s < 1 ? 3 : 0, .6); vib(14); q.saut = tm;
  if (q.temoin) { if (ov) a.temoin = ov.s; }
  else if (st.type === 'scinde') a[n] = ov ? ov.s : null;
  else if (st.type === 'grenier') { document.querySelectorAll('.dest .on').forEach(e => e.classList.remove('on')); if (!ov) a[n] = 'grenier'; else { const o = st.pieces.find(p => p !== n && a[p] === ov.s); if (o) a[o] = a[n] || 'grenier'; a[n] = ov.s; } }
  else if (st.type === 'garde') { const de = st.places.find(p => a[p] === n); if (de) delete a[de]; if (ov) { const o = a[ov.s]; a[ov.s] = n; if (o && de) a[de] = o; mot(q.info.d.replace(/[«»]/g, '').trim(), 2600); } }
  else { if (!ov) a[n] = hors; else { const o = st.pieces.find(p => p !== n && a[p] === ov.s); if (o) { const v = a[n]; a[o] = v && v !== hors && (!st.slotsOf || st.slotsOf(o).includes(v)) ? v : hors; } a[n] = ov.s; } if (st.miroir && !ov) a[n] = null; }
  if (st.type === 'grenier') st.pieces.forEach(p => { if (a[p] === undefined && st.pieces.filter(x => a[x] === undefined).length === 1 && p === 'medaille') a[p] = 'grenier'; });
  maj();
}
/* tournée : tracé */
function tracer(x, y, deb) {
  let m = null, d = 42; for (const k in st.noeuds) { const p = st.noeuds[k].p, e = dist(x, y, X(p), Y(p) - 4); if (e < d) { d = e; m = k; } }
  if (deb) for (const o of pointsActifs()) if (dist(x, y, o.x, o.y) < 30) { return; }
  if (!m) return; const L = a.path, i = L.indexOf(m); if (i >= 0) { if (deb && i < L.length - 1) { L.length = i + 1; Snd.play('prend', -4, .4); maj(); } else if (!deb && i === L.length - 2) { L.pop(); Snd.play('prend', -4, .3); maj(); } return; }
  if (!L.length) { if (deb || m === 'poste') { if (m !== 'poste') { mot('La tournée part de la poste.'); return; } L.push(m); } } else if (st.rues.some(r => r.includes(m) && r.includes(L[L.length - 1]))) L.push(m); else { if (deb) mot('Aucune rue directe. Suis les chemins clairs.'); return; }
  Snd.play('siffle', L.length * 1.5 - 5, .35); vib(8); maj();
}

/* ------------------------------------------------------------------ vérifier, aider */
$('ok').addEventListener('click', () => { Snd.init(); if (revoir) return maison(); if (busy || !st) return; if (st.type === 'paire') return paire(); const F = Logic.failing(st, a, S); if (!F.length) return reussi();
  secoue = tm; Snd.play('non', 0, .7); vib([20, 40, 20]); const vus = F.filter(c => dec().includes(c.id)), n = vus.length;
  // on montre lequel, pour que l'échec apprenne quelque chose
  if (n && vus[0].tour === undefined && st.type !== 'garde' && st.type !== 'grille') { dernierAide = vus[0].id; aideN = 1; montrer(vus[0].id); }
  mot(n ? (vus[0].tour !== undefined ? `La version ${vus[0].tour + 1} doit avoir deux détails faux. Ici, elle en a ${st.traits.filter((x, j) => a[x.id] !== st.tours[vus[0].tour][j]).length}.` : n === 1 ? 'Un indice contredit cette scène.' : `${n} indices contredisent cette scène. En voici un.`) : "La scène ne tient pas encore. Il reste quelque chose à trouver."); });
function paire() { const ok = st.bon.some(p => p.every(x => choisi.includes(x))); if (ok) return reussi(); Snd.play('non', 0, .6); mot(choisi.includes(st.bon[0][0]) ? "L'une des deux est la bonne. L'autre n'y change rien." : 'Ces deux-là peuvent être vraies ensemble.'); }
$('aide').addEventListener('click', aide);
function proche() { // la solution la plus voisine de la scène actuelle
  if (st.type === 'grenier') { const o = {}; st.pieces.forEach(p => { const c = clues.find(c => c.piece === p); o[p] = [...st.dest, 'grenier'].find(d => c.test({ [p]: d })); }); return o; }
  if (st.type === 'garde') { // garde le plus possible des choix du joueur
    const libre = Logic.solve(st, S, 4000).out; let b = null, m = -1; for (const s of libre) { const n = st.places.filter(p => a[p] && s[p] === a[p]).length; if (n > m) { m = n; b = s; } } return b; }
  const L = Logic.solve(st, S).out; if (st.type === 'chemin') { let b = L[0], m = -1; for (const p of L) { let n = 0; while (p[n] === a.path[n] && n < 9) n++; if (n > m) { m = n; b = p; } } return { path: b }; }
  let b = L[0], m = -1; for (const s of L) { const n = Object.keys(s).filter(k => s[k] === a[k]).length; if (n > m) { m = n; b = s; } } return b;
}
function aide() {
  if (busy || !st) return; Snd.init(); Snd.play('boite', 0, .3); aideN++;
  if (st.type === 'paire') return mot(aideN < 3 ? st.aide[Math.min(aideN - 1, 1)] : 'Rapproche : ' + st.bon[0].map(b => st.cartes.find(c => c.id === b).t).join(' et '), 5200);
  const pas = pointsActifs(); if (pas.length) { flash = tm; return mot({ vue: "Il reste quelque chose à voir. Touche ce qui brille.", odeur: "Une odeur traîne encore. Suis la volute.", voix: "Quelqu'un n'a pas fini de parler. Touche les ondes.", lettre: 'Il reste quelque chose à lire.' }[pas[0].k]); }
  const F = Logic.failing(st, a, S).filter(c => c.why); if (!F.length && Logic.complete(st, a)) return mot('Tout colle. Touche « Se souvenir ».'); if (!F.length && aideN < 3) return mot('Rien ne se contredit. Continue à placer, ou redemande de l\'aide.');
  const c = F[0]; if (c) { if (st.type === 'boucle') tableau($('zone'));
  const n = c.id === dernierAide ? 2 + (aideN > 2 ? 1 : 0) : 1; if (c.id !== dernierAide) aideN = 1; dernierAide = c.id; if (c.tour === undefined && st.type !== 'garde') montrer(c.id);
  if (n === 1) return mot(c.tour !== undefined ? 'Compare avec la version ' + (c.tour + 1) + '. Les différences sont cerclées.' : 'Relis cet indice : la scène actuelle le contredit.', 3600);
  if (n === 2) return mot(c.why, 6000); }
  const s = proche(); if (!s) return; aideN = 0; dernierAide = null;
  if (st.type === 'chemin') { let i = 0; while (a.path[i] === s.path[i] && i < a.path.length) i++; a.path = s.path.slice(0, i + 1); }
  else if (st.type === 'ordre') { const m = st.moments.slice().sort((x, y) => s[x.id] - s[y.id]).find(x => a[x.id] !== s[x.id]); const o = a[m.id], v = s[m.id]; st.moments.forEach(x => { if (x !== m && a[x.id] >= v && a[x.id] < o) a[x.id]++; }); a[m.id] = v; momVu = m.id; file($('zone')); }
  else { const T = Object.keys(s).filter(k => s[k] !== a[k]), k = T.find(k => !c ? a[k] === undefined || a[k] === null || a[k] === 'hors' : !c.test({ ...a, [k]: s[k] }) ? 0 : 1) || T[0]; if (!k) return; if (st.type === 'grille') { a.o = s.o; lettre(); } else if (st.type === 'garde') { for (const p of st.places) if (a[p] === s[k]) delete a[p]; a[k] = s[k]; } else { if (Logic.uniq(st) && k !== 'temoin') { const o = (st.pieces || []).find(p => p !== k && a[p] === s[k] && s[k] !== 'hors' && s[k] !== 'grenier'); if (o) a[o] = null; } a[k] = s[k]; } if (st.type === 'boucle') tableau($('zone')); }
  Snd.play('pose', 0, .5); maj(); mot('Je remets ceci en place. À toi pour la suite.');
}
async function reussi() {
  if (busy) return; busy = true; netT = 1; flash = 0; S.p[key()] = JSON.parse(JSON.stringify(a)); if (st.hyp) S.h = st.hyp(a); save(); Snd.play(room.bg === 'ecluse' && st.type === 'place' ? 'cloche' : room.id === 'quai' && st.type === 'boucle' ? 'train' : 'lumiere', 0, .7, .6); vib([15, 60, 30]); P.forEach(q => q.saut = tm + .1 * Math.random());
  if (st.type === 'boucle') { tourVu = -1; quaiScene(); } if (st.type === 'garde') S.garde = st.places.map(p => st.objets(S).find(o => o.id === a[p]).n);
  taire(); $('ok').classList.remove('pret'); const t = typeof st.ok === 'function' ? st.ok(S, a) : st.ok || (st.message && '« ' + st.message + ' »'); $('ok').disabled = true; await pause(500);
  const B = $('zone'), I = $('indices'); B.textContent = ''; I.textContent = ''; I.hidden = false; $('aide').hidden = true; $('consigne').textContent = typo(st.message ? '« ' + st.message + ' »' : ''); if (t && !(st.message && !st.ok)) { const e = el('p', '', t); e.style.cssText = 'font-size:18px;line-height:1.42'; B.append(e); } if (st.appris) { const e = el('div', 'appris'); e.append(el('b', '', 'Tu sais maintenant'), el('p', '', st.appris)); B.append(e); } $('ok').textContent = 'Continuer'; $('bas').style.maxHeight = ''; $('ok').disabled = false; $('ok').hidden = false; busy = false;
  $('ok').addEventListener('click', function f(e) { e.stopImmediatePropagation(); $('ok').removeEventListener('click', f, true); avancer(); }, true);
}
function avancer() { if (si + 1 < room.steps.length) { const s = room.steps[si + 1]; if (s.type === 'choix') { S.s[room.id] = si + 1; save(); blessure(room, s); } else etape(si + 1); } else finir(); }
function choix(v) { if (busy) return; S.l[st.lie] = v; save(); Snd.play(v === 'r' ? 'lumiere' : 'papier', v === 'r' ? 3 : 0, .6); vib(20); if (si + 1 < room.steps.length) etape(si + 1); else finir(); }
function finir() { const R = room; S.d[R.id] = 1; S.der = R.id; delete S.s[R.id]; save(); if (!R.apres) return maison(); fondu(async () => { await present(); dire(R.apres(S), maison); }); }
function geste(g) { S.g = g; const F = fin(S, g); S.f[F.id] = 1; S.d.reste = 1; S.der = 'reste'; save(); Snd.lieu('reste', 1);
  fondu(async () => { await present(1); net = netT = 1; dire(F.L, () => { ouvrirFeuille(D => { D.append(el('h2', '', F.t)); D.append(el('p', '', "Une fin parmi six. La maison reste ouverte : tu peux revoir chaque souvenir, ou faire un autre dernier geste.")); histoire(D); D.append(el('p', '', `Éclats retrouvés : ${Object.keys(S.e).length} sur ${ECLATS.length}.`)); rejouer(D); }); maison(); }); }); }
function rejouer(D) { const b = el('button', '', 'Reprendre au dernier choix'); b.onclick = () => { fermer(); fondu(async () => { delete S.d.reste; S.s.reste = 1; const R = ROOM.reste; await ouvrir(R); }); }; D.append(b); const c = el('button', '', 'Changer ce que tu as dit à Suzanne'); c.onclick = () => { ouvrirFeuille(revenir); }; D.append(c); }
function revenir(D) { D.append(el('h2', '', 'Ce que tu as dit à Suzanne')); D.append(el('p', '', "Touche une ligne pour changer d'avis. Les souvenirs suivront, et il faudra choisir à nouveau ce qui reste.")); for (const k in MENSONGES) if (S.l[k]) { const m = MENSONGES[k], b = el('button', '', ''); const t = () => b.textContent = typo(m.n + ' : ' + (S.l[k] === 'r' ? 'la vérité' : 'sa version')); t(); b.onclick = () => { S.l[k] = S.l[k] === 'r' ? 't' : 'r'; delete S.p.reste0; delete S.s.reste; delete S.d.reste; save(); t(); }; D.append(b); } }

/* ------------------------------------------------------------------ carnet, fins, réglages */
function ouvrirFeuille(f) { const D = $('fIn'); D.textContent = ''; D.scrollTop = 0; f(D); $('feuille').classList.add('vu'); }
/* l'histoire de la famille, dans l'ordre des années, avec ce qui est déjà compris */
function histoire(D) {
  const an = { cuisine: '1974', ecluse: '1950', bal: '1961', noel: '1970', atelier: 'Avril 1962', quai: 'Septembre 1962', tournee: '1973', panne: '1978', grenier: 'Au grenier', ecluse2: '1950', lettres: '1963 à 1989', octobre: '1989' };
  const L = ['ecluse', 'ecluse2', 'bal', 'atelier', 'quai', 'lettres', 'noel', 'tournee', 'cuisine', 'panne', 'octobre'].filter(i => S.d[i] && !(i === 'ecluse' && S.d.ecluse2)); if (S.d.grenier && !S.d.ecluse2) L.push('grenier'); if (!L.length) return;
  D.append(el('h3', '', "L'histoire de Suzanne")); L.forEach(i => { const s = ROOM[i].steps.filter(s => s.appris).slice(-1)[0], p = el('p'); p.append(el('b', '', an[i] + '. '), typo(s.appris)); D.append(p); });
}
const fermer = () => { $('fX').textContent = 'Fermer'; $('feuille').classList.remove('vu'); if (etat === 'maison') titre(); }; $('fX').onclick = fermer;
$('bC').onclick = () => { Snd.init(); ouvrirFeuille(D => {
  D.append(el('h2', '', 'Carnet')); const dq = [...new Set(dispo().map(x => x.q))]; if (S.pro && dq.length) { D.append(el('h3', '', 'Ce que tu cherches')); dq.forEach(q => D.append(el('p', '', q))); }
  histoire(D);
  const g = [['Camille', "Toi, vingt-sept ans, l'enfant de Claire. Tu passais tes mercredis chez Suzanne."], ['Suzanne', "Née en 1939. Ta grand-mère. Couturière. Elle perd la mémoire et déménage lundi."], ['Claire', "Née le 9 avril 1962. Ta mère." + (S.d.atelier ? " Fille de Lucie et de Joris." : '')], ['Henri', "Né en 1935, mort en 1989. Ton grand-père. Facteur."], S.d.cuisine && ['Hélène', "La mère de Suzanne. Aveugle à la fin de sa vie."], S.d.cuisine && ['Général', S.d.ecluse ? "Le pigeon de Marcel. Suzanne, enfant, le voyait gros comme une oie. 1948 - Noël 1958." : "Une oie, d'après Suzanne. 1948 - Noël 1958."], S.d.ecluse && ['Marcel', "Le père de Suzanne. Éclusier. Mort en 1971."], S.d.ecluse && ['Lucie', "Née en juin 1944. La petite sœur. Partie au Canada en 1962."], S.d.bal && ['Joris', "Marinier de l'Hirondelle. Roux."]].filter(Boolean);
  D.append(el('h3', '', 'Les gens')); g.forEach(x => { const p = el('p'), b = el('b', '', x[0] + '. '); p.append(b, typo(x[1])); D.append(p); });
  const L = Object.keys(MENSONGES).filter(k => S.l[k]); if (L.length) { D.append(el('h3', '', 'Ce que tu as dit à Suzanne')); L.forEach(k => D.append(el('p', '', MENSONGES[k].n + ' : ' + (S.l[k] === 'r' ? 'tu lui as dit la vérité.' : 'tu lui as laissé sa version.')))); }
  const V = ROOMS.filter(x => S.lu[x.id] || S.d[x.id]); if (S.pro) { D.append(el('h3', '', 'Relire une conversation')); [{ t: 'Le début', intro: PROLOGUE, steps: [] }, ...V].forEach(R => { const b = el('button', 'relire', R.t); b.onclick = () => ouvrirFeuille(D => { D.append(el('h2', '', R.t)); paroles(D, R); }); D.append(b); }); }
  const E = ECLATS.filter((_, i) => S.e[i]); D.append(el('h3', '', `Éclats (${E.length} sur ${ECLATS.length})`)); if (!E.length) D.append(el('small', '', "De petits souvenirs apparaissent quand on revient dans une pièce allumée.")); E.forEach(e => D.append(el('p', '', e.t)));
}); };
$('bF').onclick = () => { Snd.init(); ouvrirFeuille(D => { D.append(el('h2', '', 'Fins')); for (const k in FINS) D.append(el('p', '', S.f[k] ? FINS[k] : '. . .')); if (S.d.reste) rejouer(D); else D.append(el('small', '', 'Elles dépendent de ce que tu dis à Suzanne, et de la personne à qui tu donnes les lettres.')); }); };
$('bR').onclick = () => { Snd.init(); ouvrirFeuille(D => { D.append(el('h2', '', 'Réglages')); const t = (n, k, f) => { const b = el('button', '', n + ' : ' + (S[k] ? 'oui' : 'non')); b.onclick = () => { S[k] = S[k] ? 0 : 1; b.textContent = typo(n + ' : ' + (S[k] ? 'oui' : 'non')); f && f(S[k]); save(); }; D.append(b); }; t('Musique et sons', 'son', v => Snd.set(!!v)); t('Vibrations', 'vib');
  const r = el('button', '', 'Tout recommencer'); let n = 0; r.onclick = () => { if (!n++) { r.textContent = typo('Toucher encore pour tout effacer'); return; } const o = { son: S.son, vib: S.vib, f: S.f }; S = Object.assign(VIDE(), o); save(); fermer(); maison(); }; D.append(r); D.append(el('p', '', 'La partie se sauvegarde toute seule, à chaque geste.')); D.append(el('small', '', 'Polices : Young Serif, Atkinson Hyperlegible, Caveat (licence OFL).')); }); };
$('bGo').onclick = () => { Snd.init(); if (!S.pro) return prologue(); const d = dispo(); if (d.length) return entrer(d[0]); $('bF').onclick(); };
$('ret').onclick = () => { save(); maison(); };
window.goBack = () => { if ($('feuille').classList.contains('vu')) { fermer(); return true; } if (etat === 'piece' || etat === 'revoir') { save(); maison(); return true; } if (etat === 'parole') { avant(); return true; } return false; };

/* ------------------------------------------------------------------ dessin */
const W1 = G.rgba(1, 1, 1, 1); const pous = Array.from({ length: 26 }, (_, i) => [Math.random(), Math.random(), .3 + Math.random(), Math.random() * 6]);
function lumiere(x, y) { const d = dist(x, y, bougie.x, bougie.y) / V.Q; return .24 + bougie.f * .95 * Math.exp(-d * d * 15); }
function objet(q, dt) {
  const s = P.src || st, D = drag && drag.on && drag.q === q && !q.ech; let c = D ? [pt.x + drag.dx * .3, pt.y - 34 + drag.q.k * V.u * sprite(q.n).h * .2, taille(q.n) * q.s * (s.mesures && s.mesures[q.n] ? s.mesures[q.n] * .2512 / sprite(q.n).h : 1) * 1.08] : cible(q);
  const k = D ? 28 : 12; q.x = ease(q.x, c[0], dt, k); q.y = ease(q.y, c[1], dt, k); q.k = ease(q.k, c[2], dt, k);
  let r = 0, sy = 1, y = q.y; const j = tm - (q.saut || -9); if (j < .45 && j > 0) { const e = Math.sin(j / .45 * Math.PI); y -= e * 7; sy = 1 + .05 * Math.sin(j * 28) * (1 - j / .45); } if (tm - secoue < .4 && !q.fixe) r = Math.sin(tm * 60) * .05 * (1 - (tm - secoue) / .4); if (parleur && q.dq === parleur.q) { const e = tm - parleur.t; if (e < 1.1) { y -= Math.abs(Math.sin(e * 8.5)) * 4 * (1.1 - e); } sy = 1 + .012 * Math.sin(tm * 2.6); }
  let l = 1; if (nuitOn()) l = D || q.tab ? 1 : Math.min(1, lumiere(q.x, q.y - 14)); const dim = parleur && q.dq && parleur.q !== 'N' && q.dq !== parleur.q ? .82 : 1; l *= dim;
  const slot = s && s.slots && (q.slot || a[q.n]), eau = !D && slot && s.slots[slot] && s.slots[slot].eau; if (nuitOn() && l < .1) return;
  const im = D ? image1(q.n, '', q.g) : image1(q.n, q.v, q.g, q.temoin ? 'b' : q.o || slot && s.slots[slot] && s.slots[slot].o); G.spr(im, q.x, y + (eau ? Math.sin(tm * 2.2) * 2 : 0), q.k * V.u, G.rgba(l, l * (nuitOn() ? .93 : 1), l * (nuitOn() ? .8 : 1), 1), r, 1, sy, eau ? .46 : 0);
}
function piece(n, p, k = 1, v = '', g = 0, o = '') { G.spr(image1(n, v, g, o), X(p), Y(p), V.u * k * taille(n), W1); }
function goutte(n, f) { for (let i = 0; i < n; i++) { const z = (i * 73 % 97) / 97, y = ((tm * (.9 + z * .5) + i * .137) % 1) * (V.bas + 60), x = ((i * 61 % 101) / 101) * V.W * 1.1 - y * .06, k = f * (.5 + z * .6); G.line(x, y, x - 1.3 - z, y + 15 + 12 * z, .7 + z * .7, G.rgba(.42 * k, .48 * k, .58 * k, .20 * k)); } }
const tri = []; const parZ = (p, q) => (p.z || 0) - (q.z || 0);
for (const k in ATLAS) for (const n in ATLAS[k]) if (n[0] === '@') ATLAS[k][n].occ = 1;
const CACHES = Object.fromEntries(Object.keys(ATLAS).map(k => [k, Object.keys(ATLAS[k]).filter(n => n[0] === '@').map(n => ATLAS[k][n])]));
/* lumières qui vivent : x, y, z, rayon, r, v, b, vitesse */
const LUEURS = { bal: [...Array(11)].map((_, i) => { const t = (i + 1) / 12; return [-2.35 + 4.7 * t, 2.35 - 4.7 * t, 2.82 - 3.8 * t * (1 - t), .55, .34, .19, .08, 1.3]; }), noel: [-2.4, -1.2, 1.2, 2.4].map(x => [x, .22, 1.46, .8, .40, .22, .07, 7]).concat([[3.05, .9, 1.3, 1.3, .16, .10, .04, 2]]), atelier: [[1.80, 1.8, .52, .9, .42, .15, .03, 6], [-.28, .16, 1.2, .8, .22, .13, .06, .8]], quai: [[-1, .1, 2.28, .9, .30, .19, .09, .6], [2.9, .1, 2.28, .9, .30, .19, .09, .6]], salon: [[-2.25, .95, 1.5, 1.0, .26, .15, .07, .5]], cuisine: [[-2.5, -.65, 2.0, 1.3, .16, .11, .05, .4]], grenier: [[-.1, 2.6, 1.65, 1.1, .24, .15, .06, .4]] };
function lueurs() { const L = LUEURS[bgN]; if (!L) return; for (let i = 0; i < L.length; i++) { const l = L[i], f = Math.min(1, net * 1.2) * (.82 + .12 * Math.sin(tm * l[7] + i * 2.1) + .06 * Math.sin(tm * l[7] * 2.7 + i)); G.spr(FX.glow, V.x + (l[0] * cam.ca + l[1] * cam.sa) * V.u, V.y - ((l[1] * cam.ca - l[0] * cam.sa) * cam.se + l[2] * cam.ce - cam.cy) * V.u, V.u * l[3], G.rgba(l[4] * f, l[5] * f, l[6] * f, 0)); } }
function dessineScene(dt) {
  const u = V.u, N = nuitOn(), s = P.src || st; bougie.f = N ? .94 + .06 * Math.sin(tm * 11) * Math.sin(tm * 7.3) : 0;
  G.mem(bgN, net, tm, fA, N, bougie.x, bougie.y, bougie.f, 1); if (scene === 'present') return dessineParole(dt);
  if (P.src && P.src.miroir) miroir();
  const actif = st && !P.fige && etat === 'piece';
  // emplacements visibles pendant un déplacement
  if (actif && drag && drag.on && !drag.q.ech && st.type !== 'scinde' && st.type !== 'grenier') { const L = drag.q.temoin ? st.postes : st.slots; const O = st.slotsOf ? st.slotsOf(drag.q.n) : Object.keys(L); for (const k of drag.q.temoin ? Object.keys(L) : O) { const p = L[k].p || L[k]; if (L[k].hors) continue; const on = over && over.s === k, e = on ? 1 : .55; G.spr(FX.disc, X(p), Y(p) - 2, u * (on ? .62 : .46), G.rgba(e, e * .86, e * .55, on ? .5 : .25), 0, 1, .55); } }
  if (st && st.type === 'temoin' && !P.fige) { const w = P.find(o => o.temoin), po = st.postes[a.temoin]; if (w && po && !(drag && drag.q === w)) for (const z of po.voit) { const p = st.slots[z].p, x = X(p), y = Y([p[0], p[1], 0]), g = .10 + .02 * Math.sin(tm * 2); G.poly(w.x - 3, w.y - u * 1.2, w.x + 3, w.y - u * 1.2, x - u * .75, y, x + u * .75, y, G.rgba(.5, .42, .22, 0), G.rgba(g * 1.5, g * 1.3, g * .7, 0)); G.spr(FX.glow, x, y - 8, u * .95, G.rgba(.42, .35, .18, 0), 0, 1, .6); } }
  if (st && P.src && P.src.type === 'chemin') { const L = P.sa.path || []; if (!P.fige) { for (const r of s.rues) { const p = s.noeuds[r[0]].p, q = s.noeuds[r[1]].p, b = L.length && L.length < 9 && r.includes(L[L.length - 1]) && !L.includes(r[0] === L[L.length - 1] ? r[1] : r[0]); G.line(X(p), Y(p), X(q), Y(q), b ? 5 : 3, b ? G.rgba(.95, .78, .36, .95) : G.rgba(.50, .46, .36, .55)); } }
    for (let i = 0; i + 1 < L.length; i++) { const p = s.noeuds[L[i]].p, r = s.noeuds[L[i + 1]].p; G.line(X(p), Y(p), X(r), Y(r), 10, G.rgba(.16, .07, .06, .9)); } for (const k in s.noeuds) { const p = s.noeuds[k].p, v = L.includes(k); G.spr(FX.dot, X(p), Y(p), v ? 10 : 7, v ? G.rgba(.16, .07, .06, 1) : G.rgba(.95, .92, .84, .95)); } for (let i = 0; i + 1 < L.length; i++) { const p = s.noeuds[L[i]].p, r = s.noeuds[L[i + 1]].p, x0 = X(p), y0 = Y(p), x1 = X(r), y1 = Y(r); G.line(x0, y0, x1, y1, 6, G.rgba(.78, .25, .18, 1)); const f = (tm * .7) % 1; G.spr(FX.dot, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 4, W1); } if (L.length) { const p = s.noeuds[L[L.length - 1]].p; G.spr(image1('henri', '', p[0] > 0), X(p) + 3, Y(p) + 2, u * .62, W1, 0, 1, 1 + .03 * Math.sin(tm * 5)); } else { const p = s.noeuds.poste.p; G.spr(FX.ring, X(p), Y(p), u * (.5 + .08 * Math.sin(tm * 4)), G.rgba(.78, .25, .18, .9), 0, 1, .7); } }
  if (st && P.src && P.src.type === 'garde') { const T = {}; P.src.objets(S).forEach(o => T[o.id] = o.qui); P.src.places.forEach((p, i) => { const r = P.src.places[(i + 1) % 6], A = P.sa[p], B = P.sa[r]; const c = A && B && T[A].find(g => T[B].includes(g)), h = c ? hex(COUL[c]) : [1, 1, 1], f = c ? .95 : A && B ? .28 : .16; const a0 = P.src.slots[p], b0 = P.src.slots[r]; G.line(X(a0), Y(a0), X(b0), Y(b0), c ? 6 : 2.5, G.rgba(h[0] * f, h[1] * f, h[2] * f, f)); }); }
  if (actif && st.type === 'grenier') cartons();
  tri.length = 0; for (const q of P) if (!(drag && drag.on && drag.q === q && !q.ech)) tri.push(q); for (const o of CACHES[bgN] || []) tri.push(o); tri.sort(parZ);
  for (const q of tri) if (q.occ) G.mem(bgN, net, tm, fA, N, bougie.x, bougie.y, bougie.f, 1, q); else if (!q.tab) objet(q, dt); if (!N) lueurs(); for (const q of tri) if (q.tab) objet(q, dt);
  if (P.src && P.src.miroir) { const [mx, my] = ecran(0, 3.0), g = Math.sin(tm * .5) * 1.2; G.poly(mx + (g - .5) * u, my - 1.95 * u, mx + (g + .2) * u, my - 1.95 * u, mx + (g - 1.1) * u, my - .1 * u, mx + (g - .4) * u, my - .1 * u, G.rgba(.05, .04, .05, 0)); }
  if (st && P.src) { if (P.src.type === 'boucle') quai(); if (P.src.type === 'ordre') octobre(); }
  if (!S.main && room && room.id === 'cuisine' && st && st.vif && !drag && !P.fige && !clues.some(c => !dec().includes(c.id))) { const q = P.find(o => o.n === 'helene'), c = q && corps(q), k = tm % 2.4 / 1.8; if (c && k < 1) { const e = k * k * (3 - 2 * k), o = Math.min(1, (1 - k) * 5, k * 8); G.spr(FX.ring, c[0], c[1] - e * u * 2, 26, G.rgba(1, .92, .6, o)); G.spr(FX.dot, c[0], c[1] - e * u * 2, 13, G.rgba(1, .95, .8, o * .8)); } }
  if (st && st.type === 'echelle' && drag && drag.q.ech) { const p = drag.q.p, x = X(p) + (p[0] > 1 ? -34 : 34), y = Y(p); for (let i = 1; i <= 6; i++) { const on = i <= a[drag.q.n]; G.line(x - 9, y - i * .29 * .866 * u, x + 9, y - i * .29 * .866 * u, on ? 4 : 2, on ? G.rgba(.78, .25, .18, 1) : G.rgba(.17, .12, .2, .6)); } }
  if (drag && drag.on && !drag.q.ech) objet(drag.q, dt);
}
/* Noël : ce que montre la glace, peint avant le cadre et la table */
function miroir() {
  const u = V.u, f = .82, [mx, my] = ecran(0, 3.0), c = G.rgba(.80, .72, .74, 1);
  for (const q of P) { if (q.tab || q.n === 'assiette' || q.n === 'carton' || q.n === 'rond') continue; const z = P.sa[q.n]; if (!z) continue; const x = -P.src.slots[z].p[0] * .86; G.spr(image1(q.n, 'a', x > 0), mx + x * u, my - .40 * u, u * f, c, 0, 1, 1, .22); }
  const [ax, ay] = ecran(-3.42, -.4 * .5 + .96 * .866), [, by] = ecran(0, -.4 * .5 + .50 * .866), [, ty] = ecran(0, .5 * .5 + .96 * .866), U = v => (v - V.ix) / V.Q, W = v => (v - V.iy) / V.ih, w = 6.84 * u;
  G.part('noel', mx - w * .43, my - .62 * u, w * .86, .50 * u, U(ax + w), W(ty), U(ax), W(by), c); const as = P.find(q => q.n === 'assiette'); if (as && P.sa.assiette) G.spr(image1('assiette'), mx - P.src.slots[P.sa.assiette].p[0] * .86 * u, my - .42 * u, u * .5, c);
}
/* grenier : les cartons de déménagement, sous les étiquettes */
function cartons() { for (const e of $('zone').querySelectorAll('[data-d]')) { const v = e.dataset.d, r = rects[v] || (rects[v] = e.getBoundingClientRect()), on = e.className === 'on' ? 1.25 : 1, y = r.top + 14, b = r.bottom; G.poly(r.left + 5, y - 8, r.right - 5, y - 8, r.left, y + 6, r.right, y + 6, G.rgba(.17 * on, .10 * on, .055 * on, 1), G.rgba(.24 * on, .15 * on, .08 * on, 1)); G.poly(r.left, y + 6, r.right, y + 6, r.left, b, r.right, b, G.rgba(.60 * on, .41 * on, .24 * on, 1), G.rgba(.42 * on, .28 * on, .16 * on, 1)); } }
function quai() {
  const v = etat === 'revoir' || P.fige ? P.sa : quaiV || {}, h = [1.0, .30, 1.72], j = v.bebe !== null && v.bebe !== undefined, bl = j && v.bebe === 0, bs = j && v.bebe === 1, dos = v.lucie === 1;
  G.spr(image1(v.heure === 1 ? 'h1720' : 'h1740'), X(h), Y(h), V.u * 1.05, W1); piece('valise', [2.0, -.55, 0]); piece(dos ? 'lucdos' : 'lucmanteau', LUC, 1, bl ? 'b' : '', !dos, 'k'); piece('henri27', [-1.45, -1.05, 0], 1, '', 0, 'h'); piece('suzquai', SUZ, 1, bs ? 'b' : '', 0, 'h');
  if (v.temps === 0) goutte(54, 1); else if (v.temps === 1) { for (let i = 0; i < 6; i++) { const e = i * .035, k = .25; G.poly(V.W * (.02 + e), 0, V.W * (.36 - e), 0, V.W * (.38 + e * 1.6), V.bas, V.W * (1.0 - e * 1.6), V.bas, G.rgba(.10 * k, .075 * k, .035 * k, 0), G.rgba(.05 * k, .035 * k, .015 * k, 0)); } G.spr(FX.glow, V.W * .12, V.tete * .6, V.Q * .5, G.rgba(.42, .30, .13, 0)); }
}
const LUC = [1.15, -.35, 0], SUZ = [-.35, -1.55, 0], MANT = [-2.42, -1.95, .92];
function octobre() {
  const M = P.src.moments, m = P.fige ? M[6] : M.find(x => x.id === momVu); if (!m) return; if (m.mant === 'clou') piece('manteau', MANT);
  piece('sucre', m.suc === 'table' ? [.52, .30, .98] : [-.95, 2.1, 1.0]); if (m.mant !== 'parti' && m.mant !== 'dos') piece('henri54', [1.2, .7, .5], 1, 'a', 1, 'k');
  const T = CACHES.octobre[0]; if (T) { G.mem(bgN, net, tm, fA, 0, 0, 0, 0, 1, T); if (m.suc === 'table') piece('sucre', [.52, .30, .98]); }
  if (m.suc === 'buffet' && m.pluie) piece('suz50', [-1.15, .75, 0], 1, '', 1); else piece('suz50', [-1.2, -.7, .5], 1, 'a', 0, 'h'); if (m.mant === 'dos') piece('henri54m', [1.15, -1.05, 0], 1, '', 1);
  piece('caf' + m.caf, [-.12, .12, .98]); piece(m.tasse === 'deux' ? 'deuxtasses' : 'unetasse', [.18, -.42, .98]); if (m.tasse === 'casse') piece('eclats', [.75, -1.35, 0], 1.2); if (m.tasse === 'une' && m.mant === 'dos') piece('mot', [.52, -.1, .98], .55); if (P.fige || m.suc === 'buffet') piece('mot', [-.70, 2.05, 1.0], .42); if (!m.pluie && m.mant === 'parti') piece('telephone', [-2.2, 1.05, .95]);
  if (m.pluie) for (let i = 0; i < 16; i++) { const v = (i * 61 % 97) / 97, z = 1.35 + 1.15 * (1 - (tm * (1.1 + v) + i * .37) % 1), q = [-2.46, -1.16 + 1.02 * v, z]; G.line(X(q), Y(q), X(q) + .6, Y(q) + 5 + 4 * v, 1, G.rgba(.30, .34, .38, .3)); } if (m.caf === 3) for (let i = 0; i < 3; i++) { const f = (tm * .35 + i / 3) % 1; G.spr(FX.volute, X([-.12, .12, 1.7]) + i * 3 - 3, Y([-.12, .12, 1.7]) - f * 22, 12, G.rgba(.5 * (1 - f), .5 * (1 - f), .5 * (1 - f), 0)); }
}
function indicesFx() {
  const L = pointsActifs(), f = tm - flash < 3 && flash ? 1.7 : 1; for (let i = 0; i < L.length; i++) { const h = L[i], b = (.75 + .25 * Math.sin(tm * 3 + i)) * f, z = 15 * (.9 + .12 * Math.sin(tm * 3 + i)) * (f > 1 ? 1.4 : 1); let v = 1; if (nuitOn() && !(drag && drag.on)) v = clamp(lumiere(h.x, h.y) * 1.4, .32, 1);
    G.spr(FX.disc, h.x, h.y, z * 1.12, G.rgba(.17 * .62 * v, .12 * .62 * v, .2 * .62 * v, .62 * v)); const e = b * v;
    if (h.k === 'vue') G.spr(FX.eclat, h.x, h.y, z * 1.1, G.rgba(1 * e, .82 * e, .4 * e, .2), tm * .4); else if (h.k === 'odeur') G.spr(FX.volute, h.x, h.y - Math.sin(tm * 2 + i) * 2, z, G.rgba(.72 * e, 1 * e, .52 * e, .2), Math.sin(tm + i) * .2); else if (h.k === 'voix') G.spr(FX.onde, h.x - 4, h.y, z * 1.1, G.rgba(.6 * e, .85 * e, 1 * e, .2)); else G.spr(FX.dot, h.x, h.y, z * .4, G.rgba(1, .5, .4, .3)); }
}
function dessineMaison(dt) {
  const w = 8.3 * V.hu, h = w * 1976 / 910, x = V.hx - w / 2, y = V.hy - h / 2; if (!G.TEX.maison_eteinte || !G.TEX.maison_allumee) return; const c = W1;
  G.part('maison_eteinte', x, y, w, h, 0, 0, 1, 1, c);
  for (let i = 0; i < 12; i++) { const R = dansFen(i); let l = !R ? 0 : ouvert(R) ? .40 + .34 * Math.sin(tm * 2.6 + i) : 1; if (!S.pro) l = i ? 0 : .4 + .34 * Math.sin(tm * 2.6); if (R && ouvert(R) && ROOMS.some(q => q.win === i && S.d[q.id])) l = .62 + .36 * Math.sin(tm * 4); lum[i] = ease(lum[i], l, dt, 3); if (lum[i] < .01) continue; const r = rect(i), X0 = HX(r[0]), Y0 = HY(r[1] + r[3]), k = lum[i];
    G.part('maison_allumee', X0, Y0, r[2] * V.hu, r[3] * V.hu, (X0 - x) / w, (Y0 - y) / h, (X0 + r[2] * V.hu - x) / w, (Y0 + r[3] * V.hu - y) / h, G.rgba(k, k, k, k)); }
  if (echoFx) { const f = clamp((tm - echoFx.t) / 1.5, 0, 1), A = rect(echoFx.de), B = rect(echoFx.a), ax = HX(A[0] + A[2] / 2), ay = HY(A[1] + A[3] / 2), bx = HX(B[0] + B[2] / 2), by = HY(B[1] + B[3] / 2); for (let i = 0; i < 26; i++) { const t = i / 26; if (t > f) break; const u = 1 - t, mx = (ax + bx) / 2 + 40, my = Math.min(ay, by) - 40, px = u * u * ax + 2 * u * t * mx + t * t * bx, py = u * u * ay + 2 * u * t * my + t * t * by; G.spr(FX.glow, px, py, 9 + 3 * Math.sin(tm * 6 + i), G.rgba(1, .72, .34, 0)); } if (f >= 1) { const r = (tm - echoFx.t - 1.5); G.spr(FX.ring, bx, by, (B[2] * .5 + r * .25) * V.hu, G.rgba(.9 / (1 + r * 2), .65 / (1 + r * 2), .3 / (1 + r * 2), 0)); } }
}
function poussiere() { const N = nuitOn(), p0 = etat === 'maison'; for (const p of pous) { const y = ((p[1] - tm * .012 * p[2]) % 1 + 1) % 1, x = p[0] + .02 * Math.sin(tm * .4 + p[3]), f = (.16 + .14 * Math.sin(tm * p[2] + p[3])) * Math.sin(y * Math.PI) * (N ? .3 : 1); G.spr(FX.glow, x * V.W, (p0 ? .1 : .12) * V.H + y * (p0 ? V.H * .8 : V.Q), 2 + 2.6 * p[2], G.rgba(f, f * .85, f * .6, 0)); } }

/* ------------------------------------------------------------------ boucle : résolution adaptative, comme dans Marelune */
const perf = window.CQR = { cpu: 0, n: 0, worst: 0, on: false }; let lent = 0, vite = 0, prec = 0;
function image(t) {
  requestAnimationFrame(image); if (G.lost || document.hidden) return; const c0 = perf.on ? performance.now() : 0; let dt = (t - T0) / 1000; T0 = t; if (dt > .1 || dt < 0) dt = .016; tm += dt;
  if (!busy && etat !== 'charge') { if (dt > .0215) lent += dt; else lent = Math.max(0, lent - dt * .5); if (lent > 1.2 && V.q > .6) { V.q = Math.max(.6, V.q - .13); lent = 0; G.size(); } }
  for (let i = 0; i < 3; i++) fA[i] = ease(fA[i], tA[i], dt, 3); net = ease(net, netT, dt, 1.7);
  G.fond(fA); if (etat === 'maison') dessineMaison(dt); else if (etat !== 'charge') { dessineScene(dt); if (etat === 'piece' || etat === 'revoir') indicesFx(); } poussiere(); G.flush(); Snd.tick();
  if (perf.on) { const d = performance.now() - c0; perf.cpu += d; perf.n++; if (d > perf.worst) perf.worst = d; }
}
addEventListener('resize', () => { G.size(); reduire(); cadrer(); if (st && st.type === 'grille' && !revoir) lettre(); marques(); });
document.addEventListener('visibilitychange', () => { Snd.pause(document.hidden); if (document.hidden) save(); }); document.addEventListener('contextmenu', e => e.preventDefault());
(async () => { Snd.set(!!S.son); G.size(); await G.init(); await maison0(); requestAnimationFrame(image); setTimeout(() => $('voile').classList.add('off'), 120); document.body.classList.add('pret'); G.script('parole').catch(() => { }); G.script('s_parole').catch(() => { }); })().catch(e => { console.error(e); mot('Ce navigateur ne sait pas afficher le jeu (WebGL).', 60000); $('voile').classList.add('off'); });
Object.defineProperties(perf, Object.getOwnPropertyDescriptors({ get S() { return S; }, set S(v) { S = v; }, V, ouvrir: id => fondu(() => ouvrir(ROOM[id])), etape, get st() { return st; }, get a() { return a; }, set(v) { a = v; maj(); }, get P() { return P; }, get busy() { return busy; }, get etat() { return etat; }, points: pointsActifs, X, Y, corps, cible, maison, save, get room() { return room; }, get si() { return si; }, get net() { return net; }, entrer, revoirPiece, VIDE, voirMoment(id) { momVu = id; }, dire: async (L, k) => { await present(k); dire(L, () => { }); } }));
