'use strict';
{
/* Racines - boucle, doigt, interface, progression */
const S = Sim, $ = i => document.getElementById(i), ui = document.body, { min, max, floor, hypot, round, PI, cos, sin } = Math;
const KEY = 'racines1', save = { gr: 0, up: UPS.map(() => 0), q: 0, leaf: [0, 0, 0, 0, 0, 0], tip: {}, end: 0, runs: 0, snd: 1, vib: 1, inf: 0, infB: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { } if (!Array.isArray(save.up) || save.up.length !== 9) save.up = UPS.map(() => 0);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } }, vib = m => { if (save.vib && navigator.vibrate) try { navigator.vibrate(m); } catch (e) { } };
const fmt = n => round(n).toLocaleString('fr-FR'), LEAF = '<svg viewBox="0 0 24 24"><path d="M15.7 16.3L16.6 16.4L16.1 15.8L18.3 16.3L16.6 14.8L17.4 14.9L16.8 14.2L17.3 13.2L19.3 11.8L20.2 10.8L19.1 10.8L21.7 8.7L18.3 9.2L19.1 8.4L17.8 8.3L14.9 8.6L14.1 5.2L13.4 3.9L13.0 5.0L12.0 1.5L11.0 5.0L10.6 3.9L9.9 5.2L9.1 8.6L6.2 8.3L4.9 8.4L5.7 9.2L2.3 8.7L4.9 10.8L3.8 10.8L4.7 11.8L6.7 13.2L7.2 14.2L6.6 14.9L7.4 14.8L5.7 16.3L7.9 15.8L7.4 16.4L8.3 16.3L12.6 17.500L12.5 23.5H11.500L11.400 17.500z"/></svg>';
let mode = 'load', paused = false, cur = 0, inf = false, acc = 0, last = 0, slowmo = 0, touching = false, overT = 0;
const show = m => { mode = m; ui.dataset.m = m; };
const nAni = () => ANI.filter(a => a.at <= (inf ? 9 : max(cur, save.q))).length;

/* ------------------------------------------------------------ messages */
const tipE = $('tip'); let tipT = 0, tipK = '';
function tip(t, s = 4, k = '') { if (tipT > 0 && tipK && !k) return; tipE.textContent = t; tipE.classList.add('on'); tipT = s; tipK = k; }
function once(k, t, s = 6) { if (save.tip[k]) return false; save.tip[k] = 1; store(); tip(t, s, k); return true; }
const ban = $('ban'); let banT = 0; function banner(a, b, s = 2.6, pq) { ban.children[0].textContent = a; ban.children[1].textContent = b || ''; ban.className = pq ? 'plaque' : ''; ban.classList.add('on'); banT = s; }
const zenE = $('zen'); function zenSay(a, b) { if (a) { banT = 0; ban.classList.remove('on'); tipT = 0; tipE.classList.remove('on'); } zenE.children[0].textContent = a; zenE.children[1].textContent = b || ''; zenE.classList.toggle('on', !!a); }

/* ------------------------------------------------------------ evenements de la simulation */
S.fx = (k, x, y, a) => {
  if (mode !== 'home') Draw.fx(k, x, y, a);
  if (k === 'trace') { Snd.play('pousse', 0, .7); vib(8); }
  if (k === 'join') { Snd.play('kal', a && a.k === 'eau' ? 12 : 7, .5, 1); if (a && a.k === 'terre') once('terre', 'Parcelle reliée. Touche-la pour planter.'); }
  if (k === 'cut') { Snd.play('coupe', 0, .7); vib([20, 20, 20]); once('cut', 'Racine coupée. Touche la croix rouge pour la réparer.', 7); }
  if (k === 'mend' || k === 'relink') Snd.play('kal', 4, .45, 1);
  if (k === 'plant') { Snd.play('pousse', 5, .8); Snd.play('kal', 9, .4, 1); vib(15); }
  if (k === 'crack') { Snd.play('fend', (Math.random() - .5) * 3, .7); vib(35); once('crack', 'L’immeuble est tombé. Une parcelle se libère.'); }
  if (k === 'heart') { Snd.play('coeur', 0, 1); vib([40, 40, 120]); slowmo = 1.1; tip(S.heartsDead + 1 > S.q.hearts || S.zen ? '' : 'Moteur arrêté.', 2.5); if (!tipE.textContent) tipE.classList.remove('on'); }
  if (k === 'wreck') Snd.play('epave', (Math.random() - .5) * 4, .5);
  if (k === 'old') { Snd.play('kal', 0, .3, 1); once('old', 'Cette racine a plus d’une minute : plus rien ne la coupe, elle barre la rue.', 6); }
  if (k === 'spawn') once('mach', 'Une machine suit les rues. Elle vise tes racines les plus jeunes.', 6);
  if (k === 'ram') { Snd.play('choc', 0, .8); vib(25); } if (k === 'fell') { Snd.play('fend', 5, .5); tip('Un arbre est tombé.', 2.5); } if (k === 'pave') { Snd.play('fend', -5, .5); once('pave', 'La toupie recoule du béton sur ta parcelle.'); }
  if (k === 'cast') { Snd.play(['choc', 'ailes', 'brame'][a], 0, .8, 1); } if (k === 'dry') tip('Un point d’eau est à sec.', 2.5);
  if (k === 'bell') { for (let i = 0; i < 4; i++) setTimeout(() => Snd.play('cloche', i % 2 ? -2 : 0, .8), i * 380); once('train', 'Le train arrive. Il coupe toute racine de moins d’une minute.'); }
  if (k === 'train') Snd.play('train', 0, .9); if (k === 'derail') { Snd.play('coeur', -4, .9); vib(120); banner('Train arrêté', 'Une racine ancienne l’a fait dérailler'); }
  if (k === 'season') { banner(SEASON[a], ['', 'Le quartier s’agrandit, d’autres machines arrivent', 'Garde de la sève pour l’hiver', 'L’eau est gelée. Les machines visent ton tronc.'][a], 3); Snd.play('flute', a === 3 ? -5 : 7, .8, 1); }
  if (k === 'event') { banner(EVT[a].n, EVT[a].d, 3); Snd.play('flute', 2, .7, 1); }
  if (k === 'offer') setTimeout(openPick, 550); if (k === 'don') { Snd.play('coeur', 12, .35, 1); vib(20); }
  if (k === 'riposte') { banner('Riposte', 'Le moteur est à moitié fendu, il envoie ses machines', 2.6); Snd.play('train', 5, .7); vib([60, 40, 60]); }
  if (k === 'zen') { drop(); zenSay('Ne touche plus à rien', 'Le gros moteur cale. Garde le doigt levé 20 secondes.'); Snd.play('coeur', -7, .6); }
  if (k === 'zentouch') zenSay('Lève le doigt', 'Chaque contact relance le moteur.');
  if (k === 'spring') { zenSay(''); epilogue(); }
  if (k === 'over') overT = a === 1 ? (S.zenDone ? 4 : 2) : 1.6;
};

/* ------------------------------------------------------------ parties */
/* rideau de terre : on charge la carte derriere, il ne se leve qu'une fois tout pret */
let tour = 0; const pause0 = t => new Promise(r => setTimeout(r, t));
async function veil(plan, f) { const n = ++tour; mode = 'load'; ui.classList.remove('ready'); await pause0(420); if (n !== tour) return; try { if (plan) await Cartes.poser(plan); } catch (e) { $('ld').textContent = 'Cette image n’a pas pu se charger. Nouvel essai…'; await pause0(1500); if (n === tour) return veil(plan, f); return; } if (n !== tour) return; f(); last = 0; await pause0(60); requestAnimationFrame(() => requestAnimationFrame(() => ui.classList.add('ready'))); }
const RULES = [['Terre maigre', 'La sève coûte un quart de plus'], ['Grand froid', 'L’hiver dure deux fois plus'], ['Renforts', 'Les machines sortent plus souvent'], ['Avance', 'Tu commences avec un bonus'], ['Printemps court', 'L’année passe plus vite']];
function infQ(n) { const r = n % 5, h = 1 + n * .07, a = (n * 7 + 3) % 12, k = a >> 1, q = { n: 'Saison ' + (n + 1), r: RULES[r][0] + '. ' + RULES[r][1] + '.', dur: [80, 90, 90, 50], hearts: QRT[k].hearts, hp: 290, every: 18, k: 1.5, mix: [2.5, 2, n > 1 ? 1.5 : 0, 1.5], plans: QRT[k].plans, sc: QRT[k].sc }; if (r === 1) q.dur[3] = 95; if (r === 2) q.every = 13; if (r === 4) q.dur = [60, 70, 70, 45]; return [q, { hard: h, mods: r === 0 ? 1 : 0, gift: r === 3, k, p: a & 1 }]; }
function start(i, endless, seed, pl) {
  cur = i; inf = !!endless; zenSay(''); $('sheet').classList.remove('on'); let q = QRT[i], o = {}; if (inf) [q, o] = infQ(save.inf); const first = !save.tip.eau && i === 0; o.plan = pl !== undefined ? pl : inf ? o.p : first ? 0 : (save.runs + i) % 2; $('ld').textContent = q.n;
  veil('q' + (inf ? o.k : i) + 'ab'[o.plan], () => {
    Draw.setEpi(null); S.nAni = nAni(); o.calm = i === 0 && save.runs < 1;
    S.zenDone = false; S.start(q, seed || (first ? 15 : 7 + 97 * (save.runs + 1) + i * 31), save.up, o); save.runs++; store(); G.size(); Draw.build(); S.crossT = 0; alli(); paused = false; acc = 0; overT = 0; slowmo = 0; tipT = 0; tipE.classList.remove('on'); show('play'); $('yr').querySelectorAll('span').forEach((e, k) => e.style.flex = q.dur[k]); total = q.dur.reduce((a, b) => a + b); hud(true);
    banner(q.n, q.r, 3.6, true); if (o.gift) setTimeout(() => { if (mode === 'play') { S.pick = null; gift(); } }, 1500);
  });
}
function gift() { S.pick = [1, 3, 4]; openPick(); }
let total = 1;
function openPick() {
  if (!S.pick || mode !== 'play') return; drop(); $('pT').textContent = S.season && S.ts < .1 ? SEASON[S.season] + ' : un bonus' : 'Moteur arrêté : un bonus'; $('pL').innerHTML = S.pick.map((d, i) => `<button class="don" data-i="${i}"><canvas width="168" height="156"></canvas><b>${DONS[d].n}</b><span>${DONS[d].d}</span></button>`).join(''); [...$('pL').children].forEach((b, i) => thumb(b.firstChild, DONS[S.pick[i]].i, .88)); show('pick'); pickAt = performance.now();
}
let pickAt = 0; $('pL').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !S.pick || performance.now() - pickAt < 350) return; S.choose(+b.dataset.i); show('play'); last = 0; });

/* ------------------------------------------------------------ fin de partie */
function reward() { const w = S.win; return round(((w ? 34 : 12) + S.green * 60 + S.heartsDead * 20 + S.leaf * 12 + min(30, S.kill) + S.crackN * 2) * (1 + .12 * (inf ? 5 + save.inf * .3 : cur))); }
function over() {
  const g = reward(), w = S.win, last5 = !inf && cur === 5 && S.zenDone; save.gr += g; let nw = false; if (w && !inf) { nw = save.leaf[cur] === 0; save.leaf[cur] = max(save.leaf[cur], S.leaf); if (cur === save.q && save.q < 5) save.q++; if (last5) save.end = 1; } if (inf) { if (w) save.inf++; else { save.infB = max(save.infB, save.inf); save.inf = max(0, save.inf - 2); } save.infB = max(save.infB, save.inf); } store();
  $('oT').textContent = last5 ? 'Centrale à l’arrêt' : w ? (S.heartsDead >= S.q.hearts ? 'Quartier repris' : 'Hiver passé') : 'Le platane est tombé';
  $('oP').textContent = last5 ? 'Les six quartiers sont repris. Il reste les saisons sans fin.' : w ? (S.heartsDead >= S.q.hearts ? 'Tous les moteurs de « ' + S.q.n + ' » sont arrêtés.' : 'Il reste des moteurs en marche, mais tu peux continuer.') : S.starve > 0 ? 'Plus de sève en hiver. Plante un saule de plus, ou dépense moins en automne.' : 'Les machines ont atteint le tronc. Plante une ronce près de lui.';
  $('oF').innerHTML = [1, 2, 3].map(i => LEAF.replace('<svg', `<svg class="${S.leaf >= i ? 'on' : ''}" style="animation-delay:${i * .25}s"`)).join('') + `<p>${!w ? 'Passe l’hiver pour gagner la première feuille.' : S.leaf >= 3 ? 'Trois feuilles sur trois.' : S.heartsDead < S.q.hearts ? !inf && cur === 5 ? 'Arrête le gros moteur pour la feuille suivante.' : 'Arrête tous les moteurs pour la feuille suivante.' : S.green < .6 ? 'Verdis 60 % du quartier pour la feuille suivante.' : ''}</p>`;
  const st = [['Verdi', round(S.green * 100) + ' %'], ['Moteurs', S.heartsDead + '/' + S.q.hearts], ['Épaves', S.kill], ['Durée', floor(S.t / 60) + ':' + String(floor(S.t % 60)).padStart(2, '0')]]; $('oS').innerHTML = st.map(s => `<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join(''); $('oG').textContent = '+' + g;
  const n = $('ag'); n.firstChild.textContent = w ? (inf ? 'Saison suivante' : last5 ? 'Saisons sans fin' : cur < 5 ? QRT[cur + 1].n : 'Recommencer') : 'Réessayer'; n.go = () => w ? (inf || last5 ? start(5, true) : start(min(5, cur + 1))) : start(cur, inf);
  $('cl').textContent = canUp() ? 'Dépenser tes graines' : 'Retour à l’accueil'; if (last5) $('fin').src = ACCUEIL.fin; $('fin').hidden = !last5; $('over').classList.toggle('perdu', !w); $('over').classList.toggle('sommet', !!last5); $('cl').classList.toggle('hot', canUp() > 0); show('over'); Snd.play(w ? 'coeur' : 'brame', w ? 5 : -4, .7, 1);
}
/* derniere image : les gens reviennent vivre dans la foret */
function epilogue() {
  S.zenDone = true; const run = save.runs, L = [['14 mars', 'La cheminée ne fume plus.'], ['2 avril', 'Les pleurotes couvrent les cuves de fioul.'], ['19 mai', 'Des familles plantent des tomates dans la cour.']]; L.forEach((l, i) => setTimeout(() => { if (mode === 'play' && save.runs === run) zenSay(...l); }, 1500 + i * 3800)); S.last = 13; setTimeout(() => zenSay(''), 13200);
  const e = [], v = S.view, t0 = performance.now() / 1000; for (let i = 0; i < 26; i++) { const n = S.N[floor(Math.random() * S.N.length)], a = City.vx(n.x, n.y) + (Math.random() - .5) * 1.6, b = City.vy(n.x, n.y) - .5 - Math.random() * .6; if (a > v.x0 && a < v.x1) e.push({ x: a, y: b * G.KY, v: i % 4, dl: 8 + i * .12 }); } S.epi = e; for (const p of e) setTimeout(() => { p.t0 = drawT(); (S.epiOn = S.epiOn || []).push(p); Draw.setEpi(S.epiOn); }, p.dl * 1000); S.epiOn = [];
}
const drawT = () => Draw.env.t;

/* ------------------------------------------------------------ accueil : une coupe du sol. Chaque chambre, au bout d'une racine, est une chose a faire grandir */
const CHB = [   // ordre de l'ecran : ecorce, seve, radicelles / ronce, saule, champignon / sangliers, corbeaux, cerf
  { u: 2, i: () => 'ecorce', d: 'Protège le tronc du platane. S’il tombe, la partie est perdue.' }, { u: 0, i: () => 'seve', d: 'Tu paies chaque racine et chaque plant avec.' }, { u: 1, i: () => 'radicelle', d: 'Le bout de la racine, celui qui avance dans le sol.' },
  { u: 3, i: () => 'ronce' + Draw.tier(save.up[3]), d: 'Rubus fruticosus. À planter au bord des rues : elle griffe et ralentit les machines.' }, { u: 4, i: () => 'saule' + Draw.tier(save.up[4]), d: 'Salix babylonica. À planter près de l’eau : il double presque son débit.' }, { u: 5, i: () => 'champi' + Draw.tier(save.up[5]), d: 'Pleurotus ostreatus. Les racines proches durcissent plus vite, les épaves disparaissent.' },
  { u: 6, i: () => 'sang70', at: 1, d: 'Ils chargent là où tu touches et renversent les machines.' }, { u: 7, i: () => 'corb0', at: 2, d: 'Elles couvrent une zone. Les machines s’arrêtent, les drones tombent.' }, { u: 8, i: () => 'cerf70', at: 4, d: 'Il traverse le quartier. Racines et arbres vieillissent et se réparent sur son passage.' },
];
const cost = u => UPC[save.up[u]], can = u => save.up[u] < 5 && save.gr >= cost(u), locked = h => h.at && save.q < h.at && !save.end, canUp = () => CHB.reduce((n, h) => n + (!locked(h) && can(h.u) ? 1 : 0), 0), avance = () => save.end ? 1 : save.q / 6, up3 = () => save.up[0] + save.up[1] + save.up[2];
const AC = ACCUEIL, cp = $('coupe'), LG = AC.larg, pc = v => (v / LG * 100).toFixed(2) + '%';
function batir() {                                                                        // une seule fois
  $('ciel').src = AC.haut_a; $('jour').src = AC.haut_b; $('sol').src = AC.sol; const y0 = v => pc(v - AC.bas);
  $('ciel').style.bottom = $('jour').style.bottom = y0(.2); $('sol').style.bottom = 0; const w = LG * 100, h = 700;
  $('fils').setAttribute('viewBox', `0 0 ${w} ${h + 200}`); $('fils').style.cssText = `bottom:${y0(-9 * .978)};height:auto;width:100%`; $('fils').innerHTML = AC.chem.map((P, k) => { const d = 'M' + P.map(p => ((p[0] + LG / 2) * 100).toFixed(0) + ' ' + (-p[1] * 97.8 + 20).toFixed(0)).join('L'); return `<g data-k="${k}"><path d="${d}"/><path d="${d}"/></g>`; }).join('');
  $('chb').innerHTML = CHB.map((h, k) => `<button data-k="${k}" style="left:${pc(AC.ch[k][0] + LG / 2)};bottom:${y0(AC.ch[k][1] * .978 + .05)};width:${pc(AC.rc * 2.02)}"><canvas width="176" height="176"></canvas><span></span></button>`).join('');
}
function bas() { const W = cp.clientWidth || 360, H = ui.clientHeight || 780, u = W / LG, n = $('nav').offsetHeight || 140, v = min(H - (9.28 * u + n), H * .56); cp.style.bottom = (H - v - (-AC.bas) * u).toFixed(1) + 'px'; G.sol = v; }
let vivant = [], ageA = -1; function gouttes() {                                          // la seve remonte des chambres vers l'arbre
  for (const a of vivant) a.cancel(); vivant = []; $('gtt').innerHTML = ''; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const u = (cp.clientWidth || 360) / LG;
  CHB.forEach((h, k) => { const l = save.up[h.u]; if (!l || locked(h)) return; const e = document.createElement('i'), P = AC.chem[k].slice().reverse(); $('gtt').appendChild(e); vivant.push(e.animate(P.map((p, i) => ({ transform: `translate(${((p[0] + LG / 2) * u).toFixed(1)}px,${(-(p[1] * .978 - AC.bas) * u).toFixed(1)}px) scale(${.7 + l * .1})`, opacity: i === 0 || i === P.length - 1 ? 0 : 1 })), { duration: 5200 - l * 500, delay: k * 640, iterations: Infinity, easing: 'linear', fill: 'backwards' })); });
}
function accueil() {
  CHB.forEach((h, k) => { const b = $('chb').children[k], l = save.up[h.u], lk = locked(h); b.className = (lk ? 'lk' : '') + (!lk && can(h.u) ? ' up' : '') + (l >= 5 ? ' max' : ''); b.lastChild.innerHTML = lk ? UPS[h.u].n + `<small>quartier ${h.at + 1}</small>` : UPS[h.u].n + '<small>' + [0, 1, 2, 3, 4].map(i => `<u class="${i < l ? 'on' : ''}"></u>`).join('') + (l < 5 ? `<em>${cost(h.u)}</em>` : '') + '</small>'; b.setAttribute('aria-label', UPS[h.u].n + (lk ? ', verrouillé' : ', niveau ' + l)); const c = b.firstChild; c.getContext('2d').clearRect(0, 0, 176, 176); thumb(c, h.i(), (lk ? .7 : .72 + l * .045) * (k > 5 ? .92 : 1)); $('fils').children[k].style.opacity = lk ? 0 : l ? .25 + l * .15 : .06; });
  const a = Draw.mstage(up3()); if (a !== ageA) { const t = AC.arbre[a], e = $('arbre'), old = ageA; ageA = a; e.src = t.s; e.style.width = pc(t.w); e.style.left = pc(LG / 2 - t.w / 2); e.style.bottom = pc(.22 + t.b - AC.bas); if (old >= 0) e.animate([{ transform: 'scale(.86)' }, { transform: 'none' }], { duration: 900, easing: 'ease-out' }); }
  const p = avance() * 118 + 6; $('jour').style.webkitMaskImage = $('jour').style.maskImage = save.end ? 'none' : `radial-gradient(circle at 50% 96%,#000 ${(p * .72).toFixed(0)}%,transparent ${(p * .72 + 24).toFixed(0)}%)`; $('home').dataset.c = save.end ? 0 : 0; $('beteG').hidden = locked(CHB[6]); $('beteD').hidden = locked(CHB[8]);
  document.querySelectorAll('.seeds').forEach(e => e.textContent = fmt(save.gr)); $('gs').textContent = save.end ? 'Saisons sans fin' : 'Quartier ' + (save.q + 1) + ' sur 6'; $('gq').textContent = save.end ? 'Saison ' + (save.inf + 1) : QRT[save.q].n; gouttes();
}
function home() { zenSay(''); inf = false; cur = save.end ? 5 : save.q; $('ld').textContent = ''; veil(null, () => { S.over = 1; show('home'); bas(); accueil(); }); }
$('chb').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Snd.init(); const k = +b.dataset.k, h = CHB[k]; if (locked(h)) { tip(`Ils viendront au quartier « ${QRT[h.at].n} ».`, 3); Snd.play('bois', -3, .4); return; } Snd.play('kal', 7, .4, 1); card(k); });
function card(k) {
  const h = CHB[k], u = h.u, v = save.up[u], c = cost(u); sheet('up' + k, `<div class="fic"><canvas width="224" height="208"></canvas><div><h2>${UPS[u].n}</h2><div class="dots">Niveau ${v} sur 5</div><p>${h.d}</p></div></div><dl class="cmp"><div><dt>Maintenant</dt><dd>${UPS[u].t(v)}</dd></div>${v < 5 ? `<div class="nx"><dt>Niveau ${v + 1}</dt><dd>${UPS[u].t(v + 1)}</dd></div>` : ''}</dl>${v < 5 ? `<button class="big ${can(u) ? '' : 'ko'}" data-u="${u}"><b>Améliorer</b><span>${c} graines</span></button>` : '<p class="plein">Niveau maximum.</p>'}`); shK = k; thumb($('shI').querySelector('canvas'), h.i(), .94);
}
let shK = -1; function sheet(k, h) { $('shI').innerHTML = h; $('sheet').classList.add('on'); $('sheet').dataset.k = k; $('shI').scrollTop = 0; }
const fermer = () => $('sheet').classList.remove('on'); $('sheet').addEventListener('click', e => { if (e.target === $('sheet')) fermer(); });
$('shI').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; Snd.init(); const d = b.dataset;
  if (d.u !== undefined) { const u = +d.u; if (!can(u)) { tip(`Il manque ${fmt(cost(u) - save.gr)} graines. Chaque partie en rapporte.`, 3); Snd.play('bois', -5, .5); return; } save.gr -= cost(u); save.up[u]++; S.up = save.up; store(); Snd.play('pousse', 0, .7); vib([15, 30, 40]); fermer(); pousse(shK); return; }
  if (d.q !== undefined) { start(+d.q); } if (d.inf !== undefined) start(5, true); if (d.s === 'snd') { save.snd = +!save.snd; Snd.set(!!save.snd); store(); opts(); } if (d.s === 'vib') { save.vib = +!save.vib; store(); vib(30); opts(); }
});
/* la seve descend de l'arbre jusqu'a la chambre, qui s'illumine */
function pousse(k) {
  const u = (cp.clientWidth || 360) / LG, P = AC.chem[k], e = document.createElement('i'), b = $('chb').children[k]; e.className = 'gros'; $('gtt').appendChild(e); $('fils').children[k].style.opacity = 1;
  const a = e.animate(P.map(p => ({ transform: `translate(${((p[0] + LG / 2) * u).toFixed(1)}px,${(-(p[1] * .978 - AC.bas) * u).toFixed(1)}px)` })), { duration: 620, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => { a.cancel(); accueil(); b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 700); Snd.play('coeur', save.up[CHB[k].u] * 2, .5, 1); vib(40); }, 620);
}
const opts = () => sheet('opt', `<h2>Réglages</h2><div class="set"><button class="alt" data-s="snd"><span>Son</span><span>${save.snd ? 'activé' : 'coupé'}</span></button><button class="alt" data-s="vib"><span>Vibrations</span><span>${save.vib ? 'activées' : 'coupées'}</span></button></div>`);
const FEU = n => [1, 2, 3].map(k => LEAF.replace('<svg', `<svg class="${n >= k ? '' : 'no'}"`)).join('');
const click = (i, f) => $(i).addEventListener('click', () => { Snd.init(); Snd.play('bois', 5, .4); f(); });
click('go', () => save.end ? start(5, true) : start(save.q)); click('bO', opts); click('x', fermer);
click('bQ', () => sheet('qs', '<h2>Quartiers</h2><ul class="qs">' + QRT.map((q, i) => { const lk = i > save.q, ok = save.leaf[i] > 0; return `<li><button ${lk ? 'class="lk" disabled' : ''} data-q="${i}"><img alt="" src="${VIG['q' + i + (ok ? 'b' : 'a')]}"><b>${lk ? 'Quartier ' + (i + 1) : q.n}</b><span>${lk ? 'Passe l’hiver dans le quartier précédent.' : q.r}</span><i>${lk ? '' : FEU(save.leaf[i])}</i></button></li>`; }).join('') + `<li><button ${save.end ? '' : 'class="lk" disabled'} data-inf="1"><img alt="" src="${VIG[save.end ? 'q5b' : 'q5a']}"><b>Saisons sans fin</b><span>${save.end ? 'Saison ' + (save.inf + 1) + ', meilleure ' + (save.infB + 1) + '. Une règle change à chaque saison.' : 'Après la centrale à charbon.'}</span></button></li></ul>`));
click('ag', () => $('ag').go()); click('cl', home); click('pa', () => pause(true)); click('re', () => pause(false)); click('qu', () => { Snd.pause(false); home(); });
function pause(p) { if (p ? mode !== 'play' || S.over : mode !== 'pause') return; drop(); last = 0; show(p ? 'pause' : 'play'); if (p) $('pD').innerHTML = S.dons.map((n, i) => n ? `<li><b>${DONS[i].n}${n > 1 ? ' ×' + n : ''}</b> ${DONS[i].d}</li>` : '').join('') || '<li>Aucun bonus pour l’instant.</li>'; Snd.pause(p); }

/* ------------------------------------------------------------ interface de jeu */
const thumb = (c, n, z = 1) => { const s = ATLAS[n], g = c.getContext('2d'), w = (s.u1 - s.u0) * ATLAS_W, h = (s.v1 - s.v0) * ATLAS_H, k = min(c.width / w, c.height / h) * z; g.drawImage(G.atlas, s.u0 * ATLAS_W, s.v0 * ATLAS_H, w, h, (c.width - w * k) / 2, (c.height - h * k) / 2, w * k, h * k); };
let arm = -1; function alli() { $('alli').innerHTML = ANI.slice(0, S.nAni).map((a, i) => `<button data-a="${i}" aria-label="${a.n}"><canvas width="128" height="128"></canvas><b>${a.n}</b><i></i></button>`).join(''); [...$('alli').children].forEach((b, i) => { thumb(b.firstChild, ['sang70', 'corb0', 'cerf70'][i], [.86, .82, .94][i]); b.cd = b.lastChild; b.v = -1; }); arm = -1; }
$('alli').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || mode !== 'play') return; e.preventDefault(); Snd.init(); const i = +b.dataset.a; if (S.cd[i] > 0) { tip(`${ANI[i].n} : encore ${Math.ceil(S.cd[i])} s`, 1.6); return; } setArm(arm === i ? -1 : i); if (arm >= 0) { tip(['Touche les machines à charger.', 'Touche la zone à couvrir.', 'Touche l’endroit à traverser.'][i], 5); pid = e.pointerId; armDrag = true; } });
const setArm = i => { arm = i; [...$('alli').children].forEach((b, k) => b.classList.toggle('on', k === i)); }; let armDrag = false;
/* calendrier : chaque saison du jeu couvre une vraie saison, du 21 mars au 20 mars */
const MOIS = ['janv.', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'sept.', 'octobre', 'nov.', 'déc.'], jour = () => { const f = S.ts > 0 ? min(1, S.ts / S.q.dur[S.season]) : 0, d = new Date(2001, 2, 21 + floor([0, 92, 186, 275][S.season] + f * [92, 94, 89, 90][S.season])); return d.getDate() + (d.getDate() === 1 ? 'er ' : ' ') + MOIS[d.getMonth()]; }; let jt = -1;
const sapE = document.querySelector('.sap'), el = { sv: $('sv'), inc: $('inc'), b: $('svb'), vt: $('vt'), now: $('now'), dt: $('dt'), yr: $('yr') }, tx = (e, t) => { if (e.t !== t) { e.t = t; e.textContent = t; } };
function hud() {
  tx(el.sv, String(floor(S.sap))); const i = S.inc; tx(el.inc, (Math.abs(i) < .05 ? '' : i > 0 ? '+' : '−') + Math.abs(i).toFixed(1).replace('.', ',') + ' /s'); el.b.style.transform = `scaleX(${(S.sap / S.cap).toFixed(3)})`; tx(el.vt, round(S.green * 100) + ' %'); let t = S.ts > 0 ? S.ts : 0; for (let k = 0; k < S.season; k++) t += S.q.dur[k]; el.now.style.left = (min(1, t / total) * 100).toFixed(2) + '%'; const jk = floor(t / total * 90); if (jk !== jt) { jt = jk; tx(el.dt, jour()); } el.yr.classList.toggle('cold', S.season === 2 && S.ts > S.q.dur[2] - 25);
  [...$('alli').children].forEach((b, k) => { const v = max(0, S.cd[k] / (ANI[k].cd * Math.pow(.5, S.dons[9]))).toFixed(2); if (b.v !== v) { b.v = v; b.cd.style.transform = `scaleY(${v})`; } });
}
/* choix de l'espece, au-dessus de la parcelle */
let popN = null; const pop = $('pop');
function openPop(n) { popN = n; const [x, y] = Draw.screen(n.x, n.y); pop.innerHTML = SPS.map((s, i) => `<button data-s="${i}" class="${S.sap < S.plantCost(i) ? 'ko' : ''}"><canvas width="128" height="116"></canvas><b>${s.n}</b><span>${['défend', 'donne de l’eau', 'durcit'][i]}</span><em>${S.plantCost(i)}</em></button>`).join(''); [...pop.children].forEach((b, i) => thumb(b.firstChild, Draw.ESP[i] + Draw.tier(S.up[3 + i]))); pop.hidden = false; const W = G.V.cw; pop.style.left = max(10, min(W - 322, x - 156)) + 'px'; pop.style.top = (y > 300 ? y - 172 : y + 34) + 'px'; Draw.hint.x = City.vx(n.x, n.y); Draw.hint.y = City.vy(n.x, n.y) * G.KY; Draw.hint.r = 2.3; Snd.play('bois', 7, .4); }
function openFeed(n) { popN = n; const [x, y] = Draw.screen(n.x, n.y), c = S.feedCost(n), a = n.age > 22 ? 'adulte' : 'jeune'; pop.innerHTML = `<button data-f="1" class="${S.sap < c ? 'ko' : ''}"><b>Nourrir</b><span>${SPS[n.sp].n} ${a}. Gagne 25 s de croissance d’un coup.</span><em>${c}</em></button>`; pop.hidden = false; pop.style.left = max(10, min(G.V.cw - 322, x - 156)) + 'px'; pop.style.top = (y > 300 ? y - 135 : y + 30) + 'px'; Draw.hint.x = City.vx(n.x, n.y); Draw.hint.y = City.vy(n.x, n.y) * G.KY; Draw.hint.r = S.reach(n); Snd.play('bois', 7, .4); }
const closePop = () => { popN = null; pop.hidden = true; Draw.hint.r = 0; };
pop.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !popN) return; if (b.dataset.f) { if (S.feed(popN)) { closePop(); vib(15); } else no(); return; } const s = +b.dataset.s; if (S.plant(popN, s)) { closePop(); once('esp' + s, ['La ronce griffe toute machine qui passe près d’elle.', 'Le saule double presque l’eau des sources voisines.', 'Les racines proches du pleurote durcissent plus vite.'][s], 4); } else no(); });
const no = () => { sapE.classList.remove('no'); void sapE.offsetWidth; sapE.classList.add('no'); Snd.play('bois', -7, .5); tip('Pas assez de sève. Relie de l’eau.', 2); };

/* ------------------------------------------------------------ doigt */
const pad = $('pad'), w0 = { x: 0, y: 0 }, w1 = { x: 0, y: 0 }, costE = $('cost'); let pid = null, sx = 0, sy = 0, mx = 0, my = 0, moved = false, tapC = null, tapN = null, drawing = false;
const loc = e => { const r = pad.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; };
function drop() { if (drawing) S.cancel(); drawing = false; pid = null; touching = false; armDrag = false; costE.classList.remove('on'); closePop(); setArm(-1); }
pad.addEventListener('pointerdown', e => {
  Snd.init(); if (mode !== 'play' || pid !== null) return; e.preventDefault(); touching = true; pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (_) { } loc(e); sx = mx; sy = my; moved = false; Draw.world(mx, my, w0); if (S.zen) return; if (popN) { closePop(); tapC = tapN = null; drawing = false; return; }
  if (arm >= 0) { fire(); return; } tapC = tapN = null; let b = .75; for (const c of S.cuts) { const d = hypot(c.x - w0.x, c.y - w0.y); if (d < b) { b = d; tapC = c; } } b = .8; if (!tapC) for (const n of S.N) if (n.k === 'terre' && n.lnk) { const d = hypot(n.x - w0.x, n.y - w0.y); if (d < b) { b = d; tapN = n; } }
  drawing = !!S.begin(w0.x, w0.y); if (!drawing && !tapC && !tapN) tip('Pars du platane ou d’une racine vivante.', 2);
});
function fire() { S.cast(arm, w0.x, w0.y); setArm(-1); tipT = 0; }
addEventListener('pointermove', e => { if (e.pointerId !== pid) return; loc(e); if (armDrag) return; if (!moved && hypot(mx - sx, my - sy) > 9) moved = true; });
const up = e => {
  if (e.pointerId !== pid) return; pid = null; touching = false; loc(e); if (armDrag) { armDrag = false; if (e.type === 'pointerup' && my < G.V.ch - 84 && arm >= 0) { Draw.world(mx, my, w0); fire(); } return; } costE.classList.remove('on'); if (mode !== 'play' || S.zen) { S.cancel(); drawing = false; return; }
  if (!moved) { S.cancel(); drawing = false; if (tapC) { if (!S.mend(tapC)) no(); } else if (tapN && tapN.sp < 0) openPop(tapN); else if (tapN && tapN.age < 62 && !S.over) openFeed(tapN); else if (tapN) { const s = SPS[tapN.sp]; tip(`${s.n} ${tapN.age > 62 ? 'ancien' : tapN.age > 22 ? 'adulte' : 'jeune'}. ${s.d}.`, 2.6); Draw.hint.x = City.vx(tapN.x, tapN.y); Draw.hint.y = City.vy(tapN.x, tapN.y) * G.KY; Draw.hint.r = S.reach(tapN); hintT = 2; } return; }
  if (drawing) { drawing = false; track(); if (e.type === 'pointerup' && S.commit()) { } else { if (S.P.n > 3 && !S.P.ok && S.sap < 5) no(); S.cancel(); } }
}; addEventListener('pointerup', up); addEventListener('pointercancel', up); let hintT = 0;
pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); addEventListener('contextmenu', e => e.preventDefault());
function track() { Draw.world(mx, my, w1); S.drag(w1.x, w1.y); }
function trackUI() { track(); const p = S.P, ok = p.m === p.n; costE.classList.toggle('on', p.n > 2); costE.classList.toggle('bad', !ok); tx(costE, ok ? '−' + round(p.cost) : p.cost > S.sap ? 'manque ' + Math.ceil(p.cost - S.sap) : 'hors du quartier'); costE.style.transform = `translate(${max(4, min(G.V.cw - 90, mx - 24))}px,${max(100, my - 78)}px)`; }

/* ------------------------------------------------------------ premiers pas */
const gh = Draw.ghost; let warn = 0;
function guide() {
  gh.on = false; if (mode !== 'play' || S.over || S.zen) return; const g = save.tip;
  if (cur === 0 && !inf) {
    if (!g.eau) { const w = S.N.filter(n => n.k === 'eau' && n.res > 0 && S.seen(n.x, n.y)); if (w.some(n => n.lnk)) { g.eau = 1; store(); tip('L’eau monte dans le platane et devient de la sève.', 4, 'eau2'); return; } const n = w.sort((a, b) => hypot(a.x - S.mo.x, a.y - S.mo.y) - hypot(b.x - S.mo.x, b.y - S.mo.y))[0]; if (n && !drawing) { gh.on = true; gh.tap = false; gh.a = S.mo; gh.b = n; } if (S.t > 3) tip('Glisse le doigt du platane jusqu’à l’eau.', .6, 'g'); return; }
    if (!g.sol && S.t > 5) { if (S.N.some(n => n.sp >= 0)) { g.sol = 1; store(); return; } const l = S.N.find(n => n.k === 'terre' && n.lnk); if (l) { if (!popN) { gh.on = true; gh.tap = true; gh.a = gh.b = l; } if (tipT <= 0) tip('Touche la parcelle et choisis un plant.', .6, 'g'); return; } const n = S.N.filter(n => n.k === 'terre' && S.seen(n.x, n.y)).sort((a, b) => hypot(a.x - S.mo.x, a.y - S.mo.y) - hypot(b.x - S.mo.x, b.y - S.mo.y))[0]; if (n && !drawing && S.sap > 18) { gh.on = true; gh.tap = false; gh.a = S.mo; gh.b = n; if (tipT <= 0) tip('Relie une parcelle de terre brune.', .6, 'g'); } return; }
    if (S.season >= 1 && !g.coeur) { const h = S.N.find(n => n.k === 'coeur'); if (h.att > 0) { g.coeur = 1; store(); tip('La racine fend le moteur. Plus elle est vieille, plus ça va vite.', 6, 'c'); } else if (S.seen(h.x, h.y, -.4) && tipT <= 0) tip('Trace une racine jusqu’au moteur pour le fendre.', 1, 'g'); }
  }
  if (S.mo.hit > 0 && S.mo.hp < S.mo.mhp * .7 && warn !== 1) { warn = 1; tip('Le platane est attaqué.', 2.5, 'w'); Snd.play('coeur', -9, .7, 1); vib([80, 60, 80]); } else if (S.mo.hp > S.mo.mhp * .9 && warn === 1) warn = 0;
  if (S.season === 3 && S.inc < 0 && S.sap < -S.inc * 14 && tipT <= 0 && banT <= 0) tip('Presque plus de sève. À zéro, le platane gèle.', 2, 'w');
  if (S.season === 2 && S.ts > 20 && tipT <= 0) once('hiver', 'Hiver dans 20 secondes. Garde de la sève.');
}

/* ------------------------------------------------------------ boucle */
const perf = { n: 0, cpu: 0, worst: 0 }; let hudT = 0, slow = 0, nf = 0, sumT = 0;
function accLoop(now) { const dt = last > 0 ? min(.05, (now - last) / 1000) : 0; last = now; if (tipT > 0) { tipT -= dt; if (tipT <= 0) tipE.classList.remove('on'); } Snd.tick(.3, 0, save.end ? 0 : 1, true); return true; }
function loop(now) {
  requestAnimationFrame(loop); if (G.lost || mode === 'load' || mode === 'home' && accLoop(now) || (mode === 'pause' && last === -1)) { return; } if (!last || last < 0) { last = now; if (mode !== 'pause') return; } let dt = (now - last) / 1000; last = now; adapt(dt); dt = min(dt, .05); const t0 = M.prof ? performance.now() : 0;
  if (mode === 'play') {
    if (drawing && moved) trackUI(); if (slowmo > 0) slowmo -= dt; acc += dt * (slowmo > 0 ? .3 : 1); let k = 0; while (acc >= S.DT && k++ < 4) { if (M.bot) M.bot(); S.step(touching); acc -= S.DT; } if (acc > S.DT) acc = 0; hudT += dt; if (hudT > .12) { hudT = 0; hud(); guide(); }
    if (S.zen && S.zt > 6 && S.zt < 6.05) zenSay('−11 °C', 'Le gazole fige dans les réservoirs.'); if (S.zen && S.zt > 14 && S.zt < 14.05) zenSay('Encore 8 secondes', 'Garde le doigt levé.'); if (hintT > 0) { hintT -= dt; if (hintT <= 0) Draw.hint.r = 0; }
    if (overT > 0) { overT -= dt; if (overT <= 0) over(); }
  }
  if (tipT > 0) { tipT -= dt; if (tipT <= 0) tipE.classList.remove('on'); } if (banT > 0) { banT -= dt; if (banT <= 0) ban.classList.remove('on'); }
  Draw.frame(mode === 'pause' || mode === 'pick' ? dt * .25 : dt, mode === 'play' ? min(1, acc / S.DT) : 1, drawing && moved ? S.P : null); if (mode === 'pause') last = -1;
  let dg = 0; if (mode === 'play') for (const m of S.mob) if (!m.wreck) dg++; Snd.tick(S.green, min(1, dg / 9), S.season, false); if (t0) { const c = performance.now() - t0; perf.n++; perf.cpu += c; perf.worst = max(perf.worst, c); }
}
/* resolution adaptative : si l'appareil ne tient pas ~55 i/s, on allege une fois pour toutes */
function adapt(dt) { if (dt > .2) return; nf++; sumT += dt; if (nf < 75) return; const m = sumT / nf; nf = sumT = 0; if (m > .0195) { if (++slow >= 2 && G.V.q > .56) { G.V.q *= .84; slow = 0; G.size(); } } else slow = 0; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(true); Snd.pause(true); } else { last = 0; if (mode !== 'pause') Snd.pause(false); } });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { insets(); G.size(); if (mode === 'home') { bas(); gouttes(); } if (mode === 'pause') last = 0; }, 80); }); addEventListener('keydown', e => { if (e.key === 'Escape') window.goBack(); });
function insets() { G.V.top = $('hud').offsetHeight + 6 || 90; G.V.bot = 84 + (parseFloat(getComputedStyle($('alli')).paddingBottom) || 0); }
/* bouton retour Android : true = gere par le jeu */
window.goBack = () => { if ($('sheet').classList.contains('on')) { fermer(); return true; } if (popN) { closePop(); return true; } if (mode === 'pick') return true; if (mode === 'play') { pause(true); return true; } if (mode === 'pause') { Snd.pause(false); home(); return true; } if (mode === 'over') { home(); return true; } return false; };
const M = window.M = { openPop, accueil, CHB, S, G, Draw, save, perf, prof: false, bot: null, start, home, over, card, epilogue, get mode() { return mode; }, hud, setLast: () => { last = 0; } };
(async () => { Snd.set(!!save.snd); await G.load(); G.revenu = () => Cartes.encore(); batir(); insets(); G.size(); thumb($('beteG'), 'sang70', .95); thumb($('beteD'), 'cerf40', .98); if (document.fonts) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); if (save.runs) home(); else { cur = 0; start(0); } requestAnimationFrame(loop); })().catch(e => { $('load').innerHTML = '<p>Le jeu n’a pas pu démarrer : ' + e.message + '</p>'; });
}
