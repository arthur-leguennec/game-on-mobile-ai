'use strict';
/* Sept Générations - interface, enchaînement des scènes, sauvegarde. */
const $ = id => document.getElementById(id);
const h = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; for (const x of k.flat()) if (x || x === 0) e.append(x); return e; };
const bt = (c, f, ...k) => { const e = h('button', c, ...k); e.type = 'button'; e.onclick = () => { Son.play('page', 4, .3); f(); }; return e; };
const im = (n, a = '') => { const i = new Image(); i.src = 'img/' + n + '.webp'; i.alt = a; return i; }, svg = d => { const e = document.createElement('span'); e.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`; return e.firstChild; };
const SAIS = ['printemps', 'été', 'automne', 'hiver'], RES = { p: ['ic_pain', 'pain'], b: ['ic_bois', 'bois'], e: ['ic_ecu', 'écus'] }, sgn = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0', plu = (n, s) => n + ' ' + s + (Math.abs(n) > 1 ? 's' : '');
const nb = n => String(Math.round(n * 10) / 10).replace('.', ',');
/* ===================================================================== mémoire */
const KP = 'sept.partie', KM = 'sept.memoire';
let MEM = { v: 1, leg: [], parties: 0, fins: {}, son: 1, mus: 1, vib: 1, grand: 0, tuto: 0 };
try { MEM = Object.assign(MEM, JSON.parse(localStorage.getItem(KM) || '{}')); } catch (e) { }
const garder = () => { try { localStorage.setItem(KM, JSON.stringify(MEM)); } catch (e) { } };
let aSauver = 0; const texte = () => { const { und, ...o } = ST; return JSON.stringify(o); };
function ecrire() { aSauver = 0; if (!ST || ST.demo) return; try { localStorage.setItem(KP, texte()); } catch (e) { } }
function sauver() { if (!aSauver) aSauver = setTimeout(ecrire, 60); }
const lire1 = () => { try { const o = JSON.parse(localStorage.getItem(KP) || 'null'); return o && o.v === 1 && o.til && o.til.length === NT ? o : null; } catch (e) { return null; } };
addEventListener('visibilitychange', () => { if (document.hidden) { if (aSauver) { clearTimeout(aSauver); ecrire(); } Son.pause(1); } else Son.pause(0); }); addEventListener('pagehide', () => { if (aSauver) ecrire(); });
const vib = n => { if (MEM.vib && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { } };
/* ===================================================================== feuille et pages */
let pile = [], ferme = null, libre = null;           // libre : la feuille peut se fermer d'un geste
function feuille(k, o = {}) { const f = $('fIn'); f.replaceChildren(...[k].flat().filter(Boolean)); f.scrollTop = 0; $('feuille').classList.toggle('haut', !!o.haut); $('feuille').classList.add('on'); libre = o.libre || null; hud(0); muet(); if (o.tile >= 0) Vue.focus(o.tile, o.part ?? .17, o.z); }
const muet = () => { $('tuto').classList.remove('on'); doigt(null); };
function range() { $('feuille').classList.remove('on'); libre = null; Vue.focus(-1); }
function page(t, k, o = {}) { if (!o.rem && $('page').classList.contains('on')) pile.push({ t: $('pT').textContent, k: [...$('pIn').childNodes], b: [...$('pB').childNodes], y: $('pIn').scrollTop, r: retourF }); if (o.racine) pile = []; $('pT').textContent = t; $('pIn').replaceChildren(...[k].flat().filter(Boolean)); $('pB').replaceChildren(...[o.bas || []].flat()); muet(); $('page').classList.add('on'); $('pIn').scrollTop = o.y || 0; retourF = o.retour === undefined ? fermer : o.retour; $('retour').style.visibility = retourF ? '' : 'hidden'; }
let retourF = null;
function fermer() { const p = pile.pop(); if (p) { $('pT').textContent = p.t; $('pIn').replaceChildren(...p.k); $('pB').replaceChildren(...p.b); $('pIn').scrollTop = p.y; retourF = p.r; $('retour').style.visibility = retourF ? '' : 'hidden'; } else { $('page').classList.remove('on'); } }
const clore = () => { pile = []; $('page').classList.remove('on'); };
$('retour').onclick = () => { Son.play('page', 0, .3); retourF && retourF(); };
/* touche retour d'Android ; faux = laisser le système fermer */
window.goBack = () => { if ($('page').classList.contains('on')) { if (retourF) retourF(); return true; } if (libre) { libre(); return true; } if (!$('titre').hidden) return false; if ($('feuille').classList.contains('on')) return true; menu(); return true; };
/* ===================================================================== bandeau */
let vuR = {};
function hud(on) {
  if (!ST || ST.demo) on = 0; const v = on && ST.ph === 'jeu'; $('hud').hidden = !ST || ST.demo || !$('titre').hidden; $('bas').hidden = $('cote').hidden = !v; if ($('hud').hidden) return;
  $('an').firstElementChild.textContent = roman(ST.gen); $('an').lastElementChild.innerHTML = `an ${ST.year}<br>${SAIS[ST.sea]}`;
  const f = forecast(); for (const i of $('res').children) { const r = i.dataset.r, n = Math.round(ST.res[r]), d = f[r]; if (vuR[r] !== undefined && vuR[r] !== n) { i.classList.remove('tape'); void i.offsetWidth; i.classList.add('tape'); } vuR[r] = n; i.children[1].textContent = n < 0 ? '−' + -n : n; i.children[2].textContent = sgn(d); i.children[2].className = d < 0 ? 'm' : ''; }
  if (!v) return; const B = $('bras'); B.firstElementChild.textContent = ST.arms > 0 ? nb(ST.arms) + ' bras' + (ST.arms < 1 ? '' : ' libres') : 'Plus de bras'; const L = B.lastElementChild; while (L.children.length < ST.armsM) L.append(h('u')); while (L.children.length > ST.armsM) L.lastChild.remove(); [...L.children].forEach((u, i) => u.style.setProperty('--k', Math.max(0, Math.min(1, ST.arms - i))));
  const c = chef(), k = c.i + '|' + ST.year; if ($('chef').dataset.k !== k) { $('chef').dataset.k = k; $('chef').replaceChildren(Tete.de(c)); }
  $('defaire').classList.toggle('on', !!ST.und); const n = Math.min(ST.ec, ST.lan.length); $('voix').textContent = n === ST.lan.length ? plu(n, 'voix').replace('voixs', 'voix') + ' à écouter' : `Écouter ${n} voix sur ${ST.lan.length}`; $('voix').classList.toggle('fini', !n);
  $('passe').lastElementChild.textContent = n && ST.arms >= 1 ? 'il te reste à faire' : n ? 'on t’attend encore' : ST.arms >= 1 ? 'il reste des bras' : 'tout est fait'; $('passe').classList.toggle('bat', !n && ST.arms < 1);
}
/* ===================================================================== déroulé */
function suite() {
  sauver(); Son.etat.gen = ST.gen; Son.etat.sea = ST.sea; Son.etat.era = ST.era;
  if (ST.ui && ST.ui.k === 'bilan') return bilan(ST.ui); if (ST.ui && ST.ui.k === 'res') return resultat(ST.ui);
  if (ST.ph === 'fin') return fin(); if (ST.ph === 'epoque') return epoque(); if (ST.cand.length) return noces(); if (ST.q.length) return carte(ST.q[0]); if (ST.ph === 'passage') return passage();
  jouer();
}
function jouer() { range(); clore(); hud(1); Vue.dirty(); setTimeout(tutoriel, 350); const s = ST.gen + '-' + ST.sea; if (saisonVue !== s) { saisonVue = s; if (MEM.tuto > 4) { etiq(FAV[ST.sea]); setTimeout(() => { if (!tr) etiq(''); }, 3400); } } }
let saisonVue = ''; const FAV = [[h('b', '', 'Printemps'), ' : planter coûte moitié moins de bras'], [h('b', '', 'Été'), ' : creuser coûte moitié moins de bras'], [h('b', '', 'Automne'), ' : labourer coûte moitié moins de bras'], [h('b', '', 'Hiver'), ' : bâtir coûte moitié moins de bras']];
const lk = (f, t) => bt('lien', () => cause(f), h('b', '', 'an ' + FA(f).y), h('span', '', t || court(FA(f))));
const court = f => f.x.length > 96 ? f.x.slice(0, f.x.lastIndexOf(' ', 92)) + '…' : f.x;
const couts = r => { const o = h('span', 'ct'); for (const k in r || {}) if (r[k]) o.append(h('span', '', im(RES[k][0], RES[k][1]), sgn(r[k]))); return o; };
/* ---- écouter */
function voix(l0) {
  const n = Math.min(ST.ec, ST.lan.length); if (!ST.lan.length) return; if (l0) Vue.focus(l0.t, .2, 1.35);
  feuille([h('div', 'qui', h('div', '', h('h3', '', n < 1 ? 'Plus le temps' : 'Qui écouter ?'), h('p', '', n < 1 ? 'La saison est trop courte pour d’autres voix.' : n < ST.lan.length ? `Tu as le temps pour ${n === 1 ? 'une seule voix' : 'deux voix'}. Celles qu’on n’écoute pas s’en souviennent.` : 'Tu as le temps pour toutes.'))),
  ...ST.lan.slice().sort((a, b) => (b === l0) - (a === l0)).map(l => { const r = read(l), w = r.who ? Tete.de(r.who) : r.H ? Tete.voisin(r.H, r.hi) : r.tile >= 0 ? Vign({ k: { [K.FORET]: 'arbre', [K.CHAMP]: 'terre', [K.PRE]: 'bete', [K.MAISON]: 'maison' }[T(r.tile).k] || 'epoque', s: ST.sea }) : Vign({ k: 'epoque', s: ST.sea }); const e = bt('ev' + (l === l0 ? ' fort' : ''), () => carte(l), w, h('span', '', l.q, h('em', '', r.who ? r.who.n + ', ' + ans(r.who) : r.H ? r.H.n + ' ' + hname(r.hi) : cap(T(l.t).n)))); e.disabled = n < 1; return e; }), bt('b c', jouer, 'Revenir à la vallée')], { libre: jouer });
}
const REL = r => r >= 4 ? 'presque des nôtres' : r >= 2 ? 'amis' : r > -1 ? 'on se salue' : r > -4 ? 'en froid' : 'ennemis', LI = l => l >= 4 ? 'inséparables' : l >= 2 ? 'proches' : l >= 0 ? 'ni près ni loin' : l > -3 ? 'en froid' : 'brouillés';
function carte(l) {
  const r = read(l), who = r.who, H = r.H; let q = null; Son.play('epi', -5, .3);
  if (who) q = h('div', 'qui', Tete.de(who), h('div', '', h('h3', '', r.t), h('p', '', `${who.n}, ${ans(who)}${parente(who, chef()) ? ', ' + parente(who, chef()) + ' ' + de(chef().n) : ''}`), h('p', '', who === chef() ? '' : LI(lien(who, chef())))));
  else if (H) q = h('div', 'qui', Tete.voisin(H, r.hi), h('div', '', h('h3', '', r.t), h('p', '', `${H.n} ${hname(r.hi)} : ${REL(house(r.hi).rel)}`))); else q = h('div', 'qui', h('div', '', h('h3', '', r.t), r.tile >= 0 ? h('p', '', cap(T(r.tile).n)) : ''));
  feuille([r.echo ? h('p', 'pt gr', 'Ce qui revient') : null, q, h('p', 'txt', r.x), r.cause >= 0 ? lk(r.cause) : null,
  h('div', 'chs', r.c.map(c => { const e = bt('ch' + (c.tr ? ' tr' : ''), () => decide(l, c), h('span', '', c.l, c.tr && c.tr !== '*' ? h('em', '', 'grâce à : ' + tn(c.tr, chef()).toLowerCase()) : ''), couts(c.r)); e.disabled = !c.ok; return e; })),
  !r.echo ? bt('b c', () => voix(l), 'Pas maintenant') : null], { tile: r.tile, haut: 1, libre: r.echo ? null : () => voix(l) });
}
let avant = null; const photo = () => ST.til.map(t => t.k + t.b), change = a => ST.til.forEach((t, i) => { if (t.k + t.b !== a[i]) { Vue.pop(i, .15); Vue.mark(i); } });
function decide(l, c) { const a = photo(), r = choose(l, c.i); change(a); vib(12); ST.ui = { k: 'res', x: r.x, d: r.d, seed: r.seed, f: r.f, tile: l.b.t ?? -1, l: c.l }; if (MEM.tuto < 4) { MEM.tuto = 4; garder(); } suite(); }
const gain = d => { const o = h('div', 'gain'); for (const k in RES) if (Math.round(d[k])) o.append(h('span', d[k] < 0 ? 'm' : '', im(RES[k][0], RES[k][1]), sgn(Math.round(d[k])))); return o.children.length ? o : null; };
function resultat(u) {
  Son.play(u.seed ? 'clo' : 'bois', u.seed ? -5 : 0, .4, 0, 0, u.seed);
  feuille([h('p', 'pt', '« ' + u.l + ' »'), h('p', 'txt', u.x), gain(u.d), u.seed ? h('div', 'graine', svg('M12 21v-9M12 12c0-5-4-7-8-7 0 5 3 8 8 7M12 14c0-4 3-6 8-6 0 4-3 7-8 6'), h('span', '', 'Quelque chose vient d’être semé. Tu le reverras.')) : null, bt('b', () => { ST.ui = null; suite(); }, 'Continuer')], { tile: u.tile });
}
/* ---- sept ans passent */
let occupe = false;
function passer() {
  if (occupe) return; occupe = true; const a = photo(), s0 = ST.sea, y0 = ST.year; Son.play('vent', 0, .5); vib(20); if (MEM.tuto < 5) { MEM.tuto = 5; garder(); } muet();
  const ev = pass(), crue = ev.find(v => v.t === 'crue'), glisse = ev.find(v => v.t === 'eboulement'); ST.ui = { k: 'bilan', ev, y0, s0 }; ecrire(); hud(0); Son.etat.sea = ST.sea;
  const fin = () => { change(a); Vue.dirty(); if (crue) { Vue.crue(4.2); Son.etat.crue = 1; Son.play('gronde', 0, .9); vib([60, 60, 200]); for (const i of crue.tiles || []) Vue.mark(i, [.9, .6, .4], 4.5); } else if (glisse) { Vue.shake(.8); Son.play('gronde', 4, .8); vib(120); Vue.mark(glisse.tile, [.95, .7, .4], 4); } const va = () => { occupe = false; Son.etat.crue = 0; suite(); }; if (crue && crue.old && crue.old.length > 1) setTimeout(() => secours(crue, va), 1500); else setTimeout(va, crue ? 2900 : glisse ? 1500 : 350); };
  if (ST.sea !== s0) { Vue.season(ST.sea, fin); if (ev.some(v => v.t === 'naissance')) setTimeout(() => Son.play('clo', 7, .3, 0, 0, 1), 900); } else setTimeout(fin, 700);
}
/* la crue : quelques secondes pour choisir ce qu'on sauve */
let urg = null; function secours(v, va) {
  const L = v.old.map(o => o[0]); etiq([h('b', '', 'L’eau monte.'), ' Touche ce que tu veux sauver, une seule case']); Vue.cand(L); Vue.crue(9); let fini = 0;
  const bat = setInterval(() => { for (const i of L) Vue.mark(i, [1, .85, .6], 1.4); Son.play('tambour', 0, .4); vib(15); }, 900), clos = i => { if (fini) return; fini = 1; clearInterval(bat); clearTimeout(fin); urg = null; Vue.cand([]); etiq(''); Vue.crue(1.2); if (i >= 0) { const f = sauve(v, i); if (f >= 0) { ST.ui.ev.splice(ST.ui.ev.indexOf(v) + 1, 0, { t: 'sauve', x: FA(f).x, f, tile: i }); Vue.pop(i); Son.play('clo', 0, .6, 0, 0, 1); vib(40); } } v.old = null; ecrire(); setTimeout(va, 900); }, fin = setTimeout(() => clos(-1), 8000); urg = i => { if (L.includes(i)) clos(i); };
}
const evImg = v => { const f = v.f >= 0 ? FA(v.f) : null, w = v.who ?? (f && ['berceau', 'mort', 'clef', 'coeur', 'exil', 'silence', 'ombre', 'sang', 'pardon', 'voisins', 'parole', 'table'].includes(f.k) ? f.w[0] : undefined); if (w !== undefined && P(w)) return Tete.de(P(w), f ? f.y : ST.year, f && f.k !== 'mort'); return Vign(f || { k: { achat: 'or', oubli: 'epoque' }[v.t] || 'epoque', s: ST.sea }) || (f && f.w.length ? Tete.de(P(f.w[0]), f.y) : Vign({ k: 'epoque', s: ST.sea })); };
const ligne = (v, fort) => { const f = v.f >= 0 ? FA(v.f) : null, x = v.x || (f ? f.x : ''), c = f && (f.c.length || causeOf(f.i)); return bt('ev' + (fort ? ' fort' : ''), () => f && cause(f.i), evImg(v), h('span', '', x, f && f.c.length ? h('em', '', 'D’où ça vient →') : '')); };
function bilan(u) {
  const F = ['crue', 'eboulement', 'mort', 'ruine', 'secheresse', 'dette'], r = u.ev.find(v => v.t === 'recolte'), d = r ? r.d : null, L = u.ev.filter(v => v.t !== 'recolte'), c = (k, a, b) => h('div', d[k] < 0 ? 'm' : '', h('b', '', im(RES[k][0], RES[k][1]), sgn(d[k])), h('span', '', a, h('br'), b));
  if (L.some(v => v.t === 'mort')) Son.play('glas', 0, .35, 0, 0, 1);
  feuille([h('div', 'qui', h('div', '', h('h3', '', `An ${u.y0} à an ${ST.year}`), h('p', '', L.length ? '' : 'Rien que du travail et du temps.'))), d ? h('div', 'rec', c('p', d.pp + ' récoltés', d.eat + ' mangés'), c('b', d.bb + ' coupés', d.burn + ' brûlés'), c('e', d.e + d.tax + ' gagnés', d.tax + ' d’impôt')) : null, ...L.map(v => ligne(v, F.includes(v.t))), bt('b', () => { ST.ui = null; suite(); }, 'Continuer')], { haut: 1 });
  const t = L.find(v => v.tile >= 0); if (t) Vue.focus(t.tile, .10, 1.25);
}
/* ===================================================================== époque, noces */
function epoque() {
  const c = chef(), e = EPOQUES[ST.era], p = P(c.pa >= 0 && P(c.pa).sg ? c.pa : c.ma); range(); Son.famille(ST.seed, ST.gen); Son.reset(); Son.play('clo', 0, .4, 0, 0, 1); Vue.season(0);
  const g = h('div', 'gd', Tete.de(c)); page(`${['', 'Première', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième'][ST.gen]} génération`, [g, h('h3', '', `${c.n} ${ST.fam}, ${ans(c)}`), h('p', 'txt', c.tr.map(t => tn(t, c)).join(', ') + '.'), ST.gen > 1 && p && p.sg ? h('p', 'pt', heritage(c)) : null, h('h3', '', e.n), h('p', 'cit', typo(e.x)), h('div', 'regle', h('b', '', 'Ce que cette époque change'), typo(e.r)), ST.gen === 1 && ST.leg ? h('div', 'regle', h('b', '', typo(ST.leg.n || LEGENDES[ST.leg.k].n({ n: ST.leg.who, s: 'm' }))), typo(LEGENDES[ST.leg.k].don)) : null, ST.prec.length ? h('p', 'pt', 'On répète encore : ' + ST.prec.map(k => '« ' + typo(PRECEPTES[k].n) + ' »').join(', ') + '.') : null], { racine: 1, retour: null, bas: bt('b', () => { ST.ph = 'jeu'; Son.play('basse', 0, .5); clore(); suite(); }, ST.gen === 1 ? 'Entrer dans la vallée' : 'Commencer cette vie') });
}
/* de qui tient-il ? */
function heritage(p) { const o = []; for (const t of p.tr) { const a = aieux(p).filter(q => q.tr.includes(t)).sort((x, y) => x.d2 - y.d2)[0]; if (a) o.push(`${tn(t, p).toLowerCase()} comme ${a.n}`); } return o.length ? cap(o.join(', ')) + '.' : 'Rien de ses parents, sinon le visage.'; }
function aieux(p, d = 1, o = []) { for (const i of [p.pa, p.ma]) { const q = P(i); if (q && !o.includes(q)) { q.d2 = d; o.push(q); if (d < 6) aieux(q, d + 1, o); } } return o; }
function noces() {
  const c = chef(); feuille([h('div', 'qui', Tete.de(c), h('div', '', h('h3', '', 'Avec qui vivre ?'), h('p', '', `${c.n} a ${ans(c)}. La maison est grande pour ${c.s === 'f' ? 'une seule' : 'un seul'}.`))),
  ...ST.cand.map((q, i) => bt('pers', () => { const f = marry(i); Son.play('clo', 5, .5, 0, 0, 1); ST.ui = { k: 'res', x: FA(f).x, d: { p: 0, b: 0, e: q.dot }, f, tile: MAISON0, l: q.n }; suite(); }, Tete.promis(q), h('span', '', h('h4', '', `${q.n}${q.h >= 0 ? ' ' + hname(q.h) : ''}, ${ST.year - q.b} ans`), h('p', 't', q.tr.map(t => tn(t, q)).join(', ')), h('p', '', q.x), h('p', 'pt', q.h >= 0 ? `Dot : ${q.dot} écus. Les ${hname(q.h)} s’en souviendront.` : q.dot ? `Dot : ${plu(q.dot, 'écu')}. Pas de famille.` : 'Sans dot ni famille.')))),
  bt('b c', () => { marry(-1); suite(); }, 'Personne')], { haut: 1, tile: MAISON0, part: .1 });
}
/* ===================================================================== passage */
let pas = null;
function passage() {
  range(); const L = heirs(), S = secretsOpen(), c = chef(); if (!pas || pas.g !== ST.gen) pas = { g: ST.gen, e: 0, h: L.length === 1 ? L[0].i : -1, d: S.map(() => -1), p: null, o: null }; const E = ['h']; if (S.length) E.push('s'); if (ST.offre && ST.offre.length && ST.gen < 7) E.push('p');
  const k = E[pas.e], nx = ok => { const b = bt('b', () => { if (pas.e < E.length - 1) { pas.e++; passage(); } else transmettre(S); }, pas.e < E.length - 1 ? 'Continuer' : ST.gen < 7 ? 'Transmettre' : 'Donner la dernière clé'); b.disabled = !ok; return b; }, re = pas.e ? () => { pas.e--; passage(); } : null, pg = (t, n, ok) => page(t, n, { racine: 1, rem: 1, retour: re, bas: nx(ok), y: pas.y && pas.ye === pas.e ? pas.y : 0 }), tap = f => () => { pas.y = $('pIn').scrollTop; pas.ye = pas.e; f(); passage(); };
  if (k === 'h') { const old = L.length > 1 ? L.reduce((a, b) => b.b < a.b ? b : a) : null; pg('À qui la clé ?', [h('div', 'qui', Tete.de(c), h('div', '', h('h3', '', `${c.n}, ${ans(c)}`), h('p', '', L.length > 1 ? 'Une seule clé, plusieurs mains. Celui qu’on écarte part souvent, et n’oublie pas toujours.' : 'Il n’y a qu’une main tendue.'))), ...L.map(p => bt('pers' + (pas.h === p.i ? ' ok' : ''), tap(() => { pas.h = p.i; }), Tete.de(p), h('span', '', h('h4', '', `${p.n}, ${ans(p)}`), h('p', 'pt', [p.adop ? 'venu' + e(p) + ' d’ailleurs' : parente(p, c), p === old ? g2(p, 'l’aîné, il s’attend à la clé', 'l’aînée, elle s’attend à la clé') : '', p.st === 'parti' ? 'parti' + e(p) + ' au loin' : '', LI(lien(p, c))].filter(Boolean).join(' · ')), ...p.tr.map(t => h('p', '', h('span', 't ' + (TRAITS[t].bon ? 'bon' : 'mal'), tn(t, p)), ' : ' + typo(TRAITS[t].d)))))), ], pas.h >= 0); }
  if (k === 's') pg('Dire ou taire', [h('p', 'txt', `${c.n} sait des choses. ${P(pas.h).n} peut les porter, ou ne jamais les apprendre.`), h('p', 'pt', 'Dire pèse sur l’héritier, et l’affaire est close. Taire laisse dormir la chose, qui peut ressortir au pire moment.'), ...S.map((s, i) => h('div', 'pers', h('span', '', h('p', 'txt', s.x), h('p', 'pt', `su depuis l’an ${FA(s.f)?.y ?? ''}`), h('div', 'duo', ['Dire', 'Taire'].map((t, j) => { const v = 1 - j; return bt(pas.d[i] === v ? 'ok' : '', tap(() => { pas.d[i] = v; }), t); })))))], pas.d.every(d => d >= 0));
  if (k === 'p') pg('La phrase qui reste', [h('p', 'txt', `De toute une vie, on ne retient qu’une phrase. Laquelle ${P(pas.h).n} répétera-t-${il(P(pas.h))} ?`), ...ST.offre.map(q => bt('pers' + (pas.p === q ? ' ok' : ''), tap(() => { pas.p = pas.p === q ? null : q; }), h('span', '', h('h4', '', '« ' + typo(PRECEPTES[q].n) + ' »'), h('p', '', typo(PRECEPTES[q].d))))), ST.prec.length > 2 && pas.p ? h('h3', '', 'Trois phrases au plus. Laquelle oublier ?') : null, ...(ST.prec.length > 2 && pas.p ? ST.prec.map(q => bt('pers' + (pas.o === q ? ' ok' : ''), tap(() => { pas.o = q; }), h('span', '', h('h4', '', '« ' + typo(PRECEPTES[q].n) + ' »'), h('p', '', typo(PRECEPTES[q].d))))) : [])], ST.prec.length < 3 || !pas.p || pas.o);
}
function transmettre(S) { const a = photo(), f0 = ST.facts.length; transmit(pas.h, S.filter((s, i) => pas.d[i] === 1).map(s => s.i), pas.p, pas.p && ST.prec.length > 2 ? pas.o : null); pas = null; Son.play('glas', 5, .4, 0, 0, 1); change(a); Vue.dirty(); vib([30, 60, 30]); const L = ST.facts.slice(f0).filter(f => ['clef', 'exil', 'mort'].includes(f.k)).map(f => ({ t: f.k, f: f.i })); page('La clé', [...L.map(v => ligne(v, v.t === 'clef'))], { racine: 1, retour: null, bas: bt('b', () => suite(), 'Continuer') }); sauver(); }
/* ===================================================================== fin */
function fin() {
  range(); const E = ST.end; if (E.k === 'lac') Vue.lac(3.4); Son.famille(ST.seed, 7); Son.play('glas', 0, .5, 0, 0, 1);
  if (!ST.rangee) { ST.rangee = 1; MEM.parties++; MEM.fins[E.k] = (MEM.fins[E.k] || 0) + 1; MEM.leg = MEM.leg.filter(l => l.k !== E.leg.k); MEM.leg.unshift({ ...E.leg, fin: E.n }); garder(); sauver(); }
  const m = E.m; page(E.n, [h('div', 'gd', Tete.de(P(ST.head))), h('p', 'cit', E.x), h('p', 'pt', `Les ${ST.fam}, deux cents ans, sept vies.`), h('h3', '', 'Ce qui a compté'), ...E.hi.map(i => { const f = FA(i); return bt('ev', () => cause(i), evImg({ f: i }), h('span', '', h('b', 'an', roman(f.g) + ', an ' + f.y + '. '), f.x)); }), h('h3', '', 'Ce qui reste'), dl({ 'Parcelles de forêt': m.foret, 'Champs et prés': m.champ + m.pre, 'Maisons au village': m.maison, 'Partis au loin': m.away, 'Choses jamais dites': m.tu, 'Entente avec les voisins': REL(m.rel) }), h('h3', '', 'Une légende est née'), legende(E.leg), h('p', 'pt', 'Elle t’accompagnera dans les prochaines vallées et y ouvrira d’autres histoires.')], { racine: 1, retour: null, bas: [h('div', 'duo', bt('', () => { clore(); $('hud').hidden = true; const b = bt('b', () => { b.remove(); fin(); }, 'Revenir'); b.style.cssText = 'position:fixed;left:16px;right:16px;bottom:20px;width:auto;z-index:6'; document.body.append(b); }, 'Voir la vallée'), bt('', () => arbre(), 'La famille'), bt('', () => chronique(), 'La chronique')), bt('b', () => { try { localStorage.removeItem(KP); } catch (e) { } titre(); }, 'Terminer')] });
}
const dl = o => h('dl', '', Object.entries(o).flatMap(([a, b]) => [h('dt', '', a), h('dd', '', b)]));
const legende = (l, o = {}) => (o.f ? bt : (c, f, ...k) => h('div', c, ...k))('leg' + (o.ok ? ' ok' : ''), o.f, im('rel_' + l.k), h('span', '', h('h4', '', typo(l.n)), h('p', '', typo(l.x)), h('p', '', typo('Don : ' + LEGENDES[l.k].don))));
/* ===================================================================== chronique et causes */
const TERRE = ['#4a3236', '#6e5240', '#5d3a38', '#8a6136', '#6d3f34', '#80502f', '#7a4a35'];
function chronique(g0, tout) {
  const k = [], im0 = tout ? 1 : 2; for (let g = ST.gen; g >= 1; g--) { const F = ST.facts.filter(f => f.g === g && (f.m >= im0 || f.k === 'crue')), H = P(ST.heads[g - 1]); if (!H) continue; const a = h('div', 'str', h('h4', '', `${roman(g)}. ${H.n}`), h('span', '', ST.eras[g - 1] ? EPOQUES[ST.eras[g - 1]].n : '')); a.style.background = TERRE[g - 1]; a.dataset.g = g; k.push(a, ...F.reverse().map(f => bt('ev', () => cause(f.i), evImg({ f: f.i }), h('span', '', h('b', 'an', 'an ' + f.y + '. '), f.x, f.c.length ? h('em', '', 'D’où ça vient →') : '')))); }
  page('La chronique', k, { rem: tout !== undefined && $('pT').textContent === 'La chronique', bas: bt('b c', () => chronique(0, !tout), tout ? 'Seulement l’important' : 'Tout voir') }); if (g0) { const a = $('pIn').querySelector(`[data-g="${g0}"]`); if (a) $('pIn').scrollTop = a.offsetTop - $('pIn').offsetTop - 4; }
}
/* le fil : des causes les plus lointaines jusqu'aux suites */
function cause(i) {
  const f = FA(i), up = [], dn = [], go = (x, d) => { for (const c of FA(x).c) if (!up.includes(c) && d < 7) { up.push(c); go(c, d + 1); } }, bas = (x, d) => { for (const q of ST.facts) if (q.c.includes(x) && !dn.includes(q.i) && d < 4) { dn.push(q.i); bas(q.i, d + 1); } }; go(i, 0); bas(i, 0); up.sort((a, b) => FA(a).y - FA(b).y || a - b); dn.sort((a, b) => a - b);
  const L = (j, c) => { const q = FA(j); return bt('ev' + (c ? ' ici' : ''), () => j !== i && cause(j), evImg({ f: j }), h('span', '', h('b', 'an', `an ${q.y}, ${P(ST.heads[q.g - 1]).n}. `), q.n && q.n !== q.x ? h('b', '', q.n + '. ') : '', q.o && c ? h('span', '', q.o, h('br')) : '', q.l ? h('i', '', '« ' + q.l + ' » ') : '', q.x)); };
  const w = f.w.filter(j => P(j)).slice(0, 4); page('Le fil', [up.length ? h('h3', '', 'Avant') : null, h('div', 'fil', up.map(j => L(j)), L(i, 1), dn.length ? h('h3', '', 'Ensuite') : '', dn.map(j => L(j))), !up.length ? h('p', 'pt', 'Cela a commencé là.') : null, w.length ? h('h3', '', 'Qui était là') : null, w.length ? h('div', 'rang', h('div', 'l', w.map(j => vign1(P(j), f.y)))) : null, f.t >= 0 && T(f.t).n ? bt('lien', () => parcelle(f.t, 1), h('b', '', 'Le lieu'), h('span', '', cap(T(f.t).n))) : null]);
}
/* ===================================================================== famille */
const vign1 = (p, y, c = '') => bt(c, () => personne(p), Tete.de(p, y), h('span', '', p.n));
function arbre() {
  const k = []; for (let g = ST.gen + (ST.ph === 'fin' ? 1 : 0); g >= 1; g--) { const H = P(ST.heads[g - 1]); if (!H) continue; const y = g === ST.gen ? ST.year : Math.min(ST.year, H.b + 38), S = ST.ppl.filter(p => p !== H && p.sg && p.ge === g), sp = H.sp.map(P).filter(Boolean); k.push(h('div', 'rang', h('h4', '', `${roman(g) || 'Aujourd’hui'} · an ${H.b < 1 ? 1 : H.b}${H.d ? ' à ' + H.d : ''}`), h('div', 'l', vign1(H, y, 'ch1'), sp.map(p => vign1(p, y, 'ep')), S.slice(0, 7).map(p => vign1(p, Math.min(ST.year, Math.max(y, p.b + 8)))))));
    if (g === ST.gen && ST.ph !== 'fin') { const C = ST.ppl.filter(p => p.sg && p.ge === g + 1 && !p.d); if (C.length) k.unshift(h('div', 'rang', h('h4', '', 'Ceux qui viennent'), h('div', 'l', C.map(p => vign1(p, ST.year))))); } }
  page('Les ' + ST.fam, [...k, h('h3', '', 'Les autres maisons'), ...ST.hou.map((H, i) => h('div', 'pers', Tete.voisin(H.c, i), h('span', '', h('h4', '', 'Les ' + H.n), h('p', '', cap(REL(H.rel)) + '.'), H.gr.length ? lk(H.gr[H.gr.length - 1]) : null, H.al !== undefined ? h('p', 'pt', 'Alliés par ' + P(FA(H.al).w[1])?.n + '.') : null))), ST.prec.length ? h('h3', '', 'Ce qu’on répète') : null, ...ST.prec.map(q => h('div', 'pers', h('span', '', h('h4', '', '« ' + typo(PRECEPTES[q].n) + ' »'), h('p', '', typo(PRECEPTES[q].d)))))]);
}
function personne(p) {
  const c = chef(), F = ST.facts.filter(f => f.w.includes(p.i)).sort((a, b) => b.m - a.m || a.i - b.i).slice(0, 14).sort((a, b) => a.i - b.i), A = aieux(p).sort((a, b) => a.d2 - b.d2), pr = parente(p, c);
  page(p.n + (p.sg ? ' ' + ST.fam : p.h >= 0 ? ' ' + hname(p.h) : ''), [h('div', 'gd', Tete.de(p)), h('p', 'txt', [p.d ? `an ${Math.max(1, p.b)} à an ${p.d}, ${ans(p)}` : ans(p), pr ? pr + ' ' + de(c.n) : '', p.st === 'parti' ? 'parti' + e(p) + ' au loin' : '', !p.d && p !== c ? LI(lien(p, c)) + ' ' + (p.s === c.s && p.s === 'f' ? '' : '') : ''].filter(Boolean).join(' · ')), ...p.tr.map(t => { const a = A.find(q => q.tr.includes(t)); return h('div', 'pers', h('span', '', h('h4', '', tn(t, p)), h('p', '', typo(TRAITS[t].d)), a ? h('p', 'pt', `Cela vient ${de(a.n).replace("'", '’')}.`) : '')); }), p.g.me ? h('p', 'pt', 'La mèche blanche se transmet.') : null, h('h3', '', 'Sa vie'), ...F.map(f => ligne({ f: f.i, x: `an ${f.y}. ${f.x}` }))]);
}
/* ===================================================================== parcelle, réserves, menu */
const VERBE = { foret: 'Planter', champ: 'Labourer', pre: 'Mener les bêtes', eau: 'Creuser', maison: 'Bâtir', lande: 'Laisser reposer' }, GESTE = { foret: 'Tire depuis la forêt : elle s’étend.', champ: 'Tire depuis un champ : on laboure plus loin.', pre: 'Tire depuis un pré : les bêtes avancent.', eau: 'Tire depuis l’eau : elle suit ton doigt, vers le bas.', maison: 'Tire depuis une maison : on bâtit à côté (3 bois).', lande: 'Tire depuis la lande vers un champ ou un pré : la terre se repose, sans un bras.' };
function parcelle(i, pg) {
  const t = T(i), s = srcOf(i), bat = { moulin: 'Moulin', scierie: 'Scierie', chapelle: 'Chapelle', ecole: 'École', auberge: 'Auberge', rail: 'Gare', mine: 'Mine', ruine: 'Ruine', ruches: 'Ruches', verger: 'Verger', tombes: 'Tombes', muret: 'Murets', digue: 'Digue', saules: 'Saules', bache: 'Serres', chene: 'Le grand chêne' }[t.b], F = ST.facts.filter(f => f.t === i).slice(-6).reverse(), k = [], sol = t.s > 72 ? 'riche' : t.s > 48 ? 'bonne' : t.s > 26 ? 'lasse' : 'épuisée';
  k.push(h('div', 'qui', h('div', '', h('h3', '', cap(t.n || KN[t.k])), h('p', '', [bat || KN[t.k], t.k === K.FORET ? plu(t.a, 'an') : '', PENTE[i] === 2 ? 'sur les hauts' : PENTE[i] ? 'sur la pente' : ''].filter(Boolean).join(' · ')))));
  if (![K.EAU, K.ROC, K.CANAL, K.NOUS].includes(t.k)) { const j = h('div', 'jau', h('i')); j.firstChild.style.width = t.s + '%'; j.firstChild.style.background = t.s < 26 ? 'var(--gar)' : t.s < 48 ? 'var(--mou)' : ''; k.push(h('p', 'pt', 'Terre ' + sol), j); }
  if (t.k === K.CHAMP) { const y = yieldOf(i); k.push(h('p', 'txt', `Donne ${nb(y.v)} pains tous les sept ans${y.o.length ? ' (' + y.o.map(([n, x]) => typo(n) + ' ' + (x > 0 ? '+' : '−') + nb(Math.abs(x))).join(', ') + ')' : ''}. Un pré voisin nourrit la terre, le temps l’use.`)); }
  if (t.k === K.PRE) k.push(h('p', 'txt', 'Donne du pain, des écus, et du fumier aux champs voisins. Trop de prés collés usent l’herbe.')); if (t.k === K.LANDE && !t.b) k.push(h('p', 'txt', 'La terre se refait. Laissée longtemps près des arbres, elle redevient forêt.'));
  if (PENTE[i] && t.k !== K.ROC) k.push(h('p', 'txt', t.k === K.FORET ? (t.a < 25 ? `Jeunes arbres : ils retiendront vraiment l’eau dans ${25 - t.a} ans.` : 'Ces racines tiennent la pente et l’eau.') : t.ro > .02 ? `Les souches tiennent encore, ${Math.max(1, Math.ceil((t.ro - .25) / (t.lent ? .07 : .15))) * 7 > 7 ? 'environ ' + Math.max(1, Math.ceil((t.ro - .25) / (t.lent ? .07 : .15))) * 7 + ' ans' : 'pour peu de temps'}. Après, plus rien ne retiendra l’eau.` : 'Rien ne retient l’eau ici.'));
  if (t.k === K.EBOULIS) k.push(h('p', 'txt', 'De la pierre et de la boue. Seule la forêt peut y reprendre.')); if (s && !t.b && !pg) k.push(h('p', 'pt', GESTE[s]));
  if (F.length) k.push(h('h3', 'gr', 'Ce qui s’est passé ici'), ...F.map(f => ligne({ f: f.i, x: `an ${f.y}. ${f.x}` })));
  if (pg) return page(cap(t.n), k); k.push(bt('b c', jouer, 'Fermer')); feuille(k, { tile: i, libre: jouer });
}
function reserves() {
  const f = forecast(), c = cover(), r = floodRisk(); if (!$('bas').hidden || libre) feuille([h('div', 'qui', h('div', '', h('h3', '', 'Dans sept ans'), h('p', '', 'Si rien ne change d’ici là.'))), h('div', 'rec', ...[['p', f.pp + ' récoltés', f.eat + ' mangés'], ['b', f.bb + ' coupés', f.burn + ' brûlés'], ['e', f.e + f.tax + ' gagnés', f.tax + ' d’impôt']].map(([k, a, b]) => h('div', f[k] < 0 ? 'm' : '', h('b', '', im(RES[k][0], RES[k][1]), sgn(f[k])), h('span', '', a, h('br'), b)))), h('p', 'pt', 'Le pain vient des champs et des prés. Le bois, des vieilles forêts. Les écus, des bêtes et du village.'), h('h3', 'gr', 'La montagne'), (() => { const j = h('div', 'jau', h('i')); j.firstChild.style.width = Math.round(c * 100) + '%'; j.firstChild.style.background = r > .3 ? 'var(--gar)' : r > .02 ? 'var(--mou)' : ''; return j; })(), h('p', 'txt', `Les racines tiennent ${Math.round(c * 100)} % des pentes. ` + (r <= .02 ? 'La rivière dort.' : r < .25 ? 'La rivière commence à se troubler.' : 'À la prochaine grosse pluie, la rivière sortira de son lit.')), h('p', 'pt', 'Un arbre coupé laisse des souches. Elles tiennent encore une ou deux générations, puis elles pourrissent.'), bt('b c', jouer, 'Fermer')], { libre: jouer });
}
function menu() { if ($('page').classList.contains('on')) return; page('Pause', [bt('b', () => arbre(), 'La famille'), bt('b', () => chronique(), 'La chronique'), ...(ST.ph === 'jeu' ? [bt('b c', () => aide(), 'Comment ça marche')] : []), bt('b c', () => reglages(), 'Réglages'), bt('b c', () => { if (aSauver) { clearTimeout(aSauver); } ecrire(); clore(); titre(); }, 'Quitter vers le titre'), h('p', 'pt', 'La partie se sauvegarde toute seule.')]); $('pIn').lastChild.style.marginTop = '14px'; }
const aide = () => page('Comment ça marche', [['Le doigt', 'Pose le doigt sur une parcelle et tire. Sa nature s’étend : forêt, champ, pré, eau, maison, repos. Chaque pas coûte des bras.'], ['Les voix', 'Une lanterne, c’est quelqu’un qui attend. On ne peut pas écouter tout le monde.'], ['Le temps', 'Quand tu le décides, sept ans passent. Quatre saisons font une vie, puis il faut transmettre.'], ['Les saisons', 'Au printemps on plante, l’été on creuse, l’automne on laboure, l’hiver on bâtit : ce travail-là coûte moitié moins de bras.'], ['La terre', 'Un champ s’use. Un pré à côté le nourrit, l’eau le fait mieux rendre, le repos le guérit.'], ['La montagne', 'Les racines retiennent l’eau. Coupées, elles tiennent encore longtemps. Puis elles lâchent.'], ['Le sang', 'Qualités, défauts et visages passent aux enfants. Parfois ils sautent une génération.'], ['Le fil', 'Touche n’importe quel fait pour voir d’où il vient et ce qu’il a causé.']].flatMap(([a, b]) => [h('h3', '', a), h('p', 'txt', b)]));
function reglages() { const o = (t, k) => h('div', 'pers', h('span', '', h('h4', '', t), h('div', 'duo', [['Oui', 1], ['Non', 0]].map(([x, v]) => bt(MEM[k] === v ? 'ok' : '', () => { MEM[k] = v; garder(); Son.set(MEM.mus, MEM.son); document.documentElement.classList.toggle('grand', !!MEM.grand); page('Réglages', cont(), { rem: 1 }); }, x))))), cont = () => [o('Musique', 'mus'), o('Bruits', 'son'), o('Vibrations', 'vib'), o('Grands caractères', 'grand'), bt('b c', () => { MEM.tuto = 0; garder(); fermer(); }, 'Revoir les conseils du début')]; page('Réglages', cont()); }
/* ===================================================================== le geste */
let tr = null, dern = null; const cvE = G.cv, COL = { foret: [.10, .34, .14], champ: [.62, .44, .10], pre: [.38, .50, .12], eau: [.10, .40, .48], maison: [.50, .12, .14], lande: [.42, .30, .42] };
const suites = p => { const s = srcOf(p[0]), a = p[p.length - 1]; return NB[a].filter(j => !p.includes(j) && stepCost(s, a, j) >= 0 && peut(p.concat(j))); }, peut = p => { const q = pathCost(p); return q.c <= ST.arms + 1e-6 && q.b <= ST.res.b + q.g; };
function pourquoi(p, j) { const s = srcOf(p[0]), a = p[p.length - 1], t = T(j); if (!NB[a].includes(j) || p.includes(j)) return ''; if (ST.lan.some(l => l.b.t === j)) return 'Quelqu’un attend ici'; if (s === 'eau' && ALT[j] > ALT[a] + .22) return 'L’eau ne remonte pas'; if (s === 'eau' && t.k === K.FORET) return 'Trop de racines pour creuser'; if (t.b) return 'On ne touche pas à ça'; if (t.k === OUT[s] || t.k === K.EAU || t.k === K.ROC) return ''; if (stepCost(s, a, j) < 0) return t.k === K.EBOULIS ? 'Ici, seule la forêt reprendra' : ''; const q = pathCost(p.concat(j)); return q.c > ST.arms + 1e-6 ? 'Plus assez de bras' : q.b > ST.res.b + q.g ? 'Pas assez de bois' : ''; }
function etiq(x, non) { const l = $('lab'); if (!x) return l.classList.remove('on'); l.replaceChildren(...[x].flat()); l.classList.toggle('non', !!non); l.classList.add('on'); }
function dire() { const q = pathCost(tr.p), n = tr.p.length - 1, cut = q.src !== 'foret' ? tr.p.slice(1).filter(i => T(i).k === K.FORET).length : 0; etiq([h('b', '', VERBE[q.src]), ` · ${n ? (q.c ? nb(q.c) + ' bras' : 'sans un bras') : 'tire vers une case claire'}`, q.b ? ` · −${q.b} bois` : '', q.g ? ` · +${q.g} bois` : '', cut && tr.p.slice(1).some(i => T(i).k === K.FORET && PENTE[i]) ? ' · on déboise la pente' : '']); }
cvE.addEventListener('pointerdown', ev => {
  Son.init(); if (urg) return urg(Vue.at(ev.clientX, ev.clientY)); if (occupe || !ST || ST.demo || !$('titre').hidden) return; if (libre) { libre(); return; } if ($('bas').hidden || tr) return; const i = Vue.at(ev.clientX, ev.clientY); dern = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, i, mv: 0, t: performance.now() };
  if (i < 0 || !srcOf(i) || ST.lan.some(l => l.t === i) || T(i).b) return; tr = { p: [i], id: ev.pointerId }; try { cvE.setPointerCapture(ev.pointerId); } catch (e) { } muet(); Vue.path(tr.p, COL[srcOf(i)]); Vue.cand(suites(tr.p)); dire(); Son.play('point', -4, .4);
});
cvE.addEventListener('pointermove', ev => {
  if (!dern) return; const d = Math.hypot(ev.clientX - dern.x0, ev.clientY - dern.y0); if (d > 12) dern.mv = 1; if (!tr || ev.pointerId !== tr.id) return;
  const n = Math.max(1, Math.ceil(Math.hypot(ev.clientX - dern.x, ev.clientY - dern.y) / 9)); for (let k = 1; k <= n; k++) avance(Vue.at(dern.x + (ev.clientX - dern.x) * k / n, dern.y + (ev.clientY - dern.y) * k / n)); dern.x = ev.clientX; dern.y = ev.clientY;
});
function avance(j) {
  const p = tr.p; if (j < 0 || j === p[p.length - 1]) return; const k = p.indexOf(j); if (k >= 0) { if (k === p.length - 2) { p.pop(); Son.play('point', -7, .3); maj(); } return; }
  if (suites(p).includes(j)) { p.push(j); Son.note(p.length - 2); vib(8); maj(); tr.non = -1; } else if (tr.non !== j) { tr.non = j; const w = pourquoi(p, j); if (w) { etiq(w, 1); vib(20); Son.play('terre', 3, .3); } }
}
const maj = () => { Vue.cand(suites(tr.p)); dire(); };
function lache(ev, annule) {
  if (!dern) return; const d = dern, q = tr; dern = tr = null; Vue.path(null); Vue.cand([]); etiq('');
  if (q && q.p.length > 1 && !annule) { const r = trace(q.p); if (r) { q.p.slice(1).forEach((i, k) => Vue.pop(i, k * .09)); Son.play(r.cut.length ? 'bois' : 'terre', 0, .8); if (r.cut.length) setTimeout(() => Son.play('bois', -3, .6), 130); vib(18); hud(1); sauver(); if (MEM.tuto < 2) { MEM.tuto++; garder(); } setTimeout(tutoriel, 500); } return; }
  setTimeout(tutoriel, 600);
  if (!d.mv && !annule) { const l = ST.lan.find(l => l.t === d.i); if (l) return voix(l); if (d.i >= 0) return parcelle(d.i); const g = Vue.strate(d.x0, d.y0); if (g) return chronique(8 - g > ST.gen ? ST.gen : 8 - g); }
}
cvE.addEventListener('pointerup', ev => lache(ev, 0)); cvE.addEventListener('pointercancel', ev => lache(ev, 1));
$('defaire').onclick = () => { const a = photo(); if (undo()) { Son.play('page', -3, .5); change(a); Vue.dirty(); hud(1); sauver(); } }; $('voix').onclick = () => voix(); $('passe').onclick = passer; $('chef').onclick = () => arbre(); $('bras').onclick = () => aide(); $('res').onclick = reserves; $('menu').onclick = menu; $('an').onclick = () => chronique(ST.gen);
/* ===================================================================== les premiers pas */
let dg = 0; function doigt(p) { const d = $('doigt'); cancelAnimationFrame(dg); d.classList.toggle('on', !!p); if (!p) return; const t0 = performance.now(), go = t => { if (!d.classList.contains('on')) return; const u = Math.min(1, ((t - t0) / 1700) % 1.35), q = Math.max(0, Math.min(1, (u - .15) / .65)) * (p.length - 1), k = Math.min(p.length - 2, q | 0), a = Vue.scr(p[k]), b = Vue.scr(p[Math.min(p.length - 1, k + 1)]), f = p.length > 1 ? q - k : 0; d.style.transform = `translate(${a[0] + (b[0] - a[0]) * f - 20}px,${a[1] + (b[1] - a[1]) * f - 4}px)`; dg = requestAnimationFrame(go); }; dg = requestAnimationFrame(go); }
function cible(src) { let best = null, bv = -9; for (let i = 0; i < NT; i++) { if (srcOf(i) !== src || T(i).b || ST.lan.some(l => l.t === i)) continue; for (const j of NB[i]) { if (stepCost(src, i, j) < 0 || !peut([i, j]) || PENTE[j] || T(j).k === K.CHAMP || T(j).k === K.PRE) continue; let v = (T(j).k === K.LANDE ? 3 : 0) - DIST[j] - (src === 'foret' && T(j).k !== K.LANDE ? 9 : 0); if (v > bv) { bv = v; best = [i, j]; } } } return best; }
function tutoriel() {
  const T0 = $('tuto'), dit = (x, p) => { T0.textContent = x; T0.classList.toggle('on', !!x); doigt(p || null); }; if (!ST || ST.demo || ST.ph !== 'jeu' || $('bas').hidden || $('page').classList.contains('on')) return dit('');
  const m = MEM.tuto; if (m === 0) { const p = cible('champ'); return dit('Pose le doigt sur le champ et tire vers la case d’à côté. Ce que tu touches s’étend.', p); }
  if (m === 1) return dit('Tout s’étend ainsi : la forêt, les prés, l’eau, les maisons. Tire d’où tu veux.', cible('pre') || cible('foret'));
  if (m === 2 || m === 3) { if (ST.lan.length && ST.ec) return dit('Une lanterne : quelqu’un attend. Touche-la.', [ST.lan[0].t]); }
  if (m === 4) return dit('Quand tu as fini, laisse passer sept ans. La vallée te répondra.'); if (m === 5) { MEM.tuto = 6; garder(); return dit(''); } dit('');
}
/* ===================================================================== titre, nouvelle vallée, légendes */
function demo(s = 42) { newGame({ seed: s, fam: 'X' }); for (const [i, k] of [[ix(8, 4), K.MAISON], [ix(8, 0), K.CHAMP], [ix(9, 0), K.PRE], [ix(4, 1), K.CHAMP], [ix(7, 0), K.MAISON], [ix(4, 4), K.PRE]]) { T(i).k = k; T(i).a = 0; } ST.demo = 1; ST.gen = 3; ST.sea = new Date().getMonth() / 3 | 0; ST.sea = [3, 0, 1, 2][ST.sea]; ST.lan = []; Vue.init(); }
function titre() {
  range(); clore(); muet(); const s = lire1(); if (s) { ST = s; Vue.init(); ST = { ...s, demo: 1, lan: [] }; Vue.init(); } else demo(); $('titre').hidden = false; hud(0); $('hud').hidden = true;
  $('tS').textContent = s ? `Les ${s.fam}, ${roman(s.gen)}ᵉ génération, an ${s.year}`.replace('Iᵉ gén', 'Iʳᵉ gén').replace('IIʳᵉ', 'IIᵉ').replace('VIʳᵉ', 'VIᵉ').replace('VIIʳᵉ', 'VIIᵉ').replace('IIIʳᵉ', 'IIIᵉ') : 'Tu n’es personne. Tu es ce qui se transmet.';
  $('tN').replaceChildren(...[s ? bt('b', () => { Son.init(); ST = lire1(); entrer(); }, 'Reprendre') : null, bt('b' + (s ? ' c' : ''), () => { Son.init(); nouvelle(); }, 'Nouvelle vallée'), h('div', 'duo', bt('', () => { Son.init(); legendes(); }, `Légendes ${MEM.leg.length}/10`), bt('', () => { Son.init(); reglages(); }, 'Réglages'))].filter(Boolean));
}
function entrer() { $('titre').hidden = true; vuR = {}; pas = null; Tete.vide(); Vue.init(); Son.famille(ST.seed, ST.gen); Son.reset(); clore(); suite(); }
function legendes() { page('Légendes', [h('p', 'txt', 'Ce qu’une famille devient quand on ne se souvient plus que d’une chose. Chaque légende peut fonder une nouvelle vallée, et toutes y ramènent des histoires.'), ...Object.keys(LEGENDES).map(k => { const l = MEM.leg.find(q => q.k === k); return l ? legende(l) : h('div', 'leg nu', im('rel_' + k), h('span', '', h('h4', '', '…'), h('p', '', 'Pas encore racontée.'))); }), h('h3', '', `Fins connues : ${Object.keys(MEM.fins).length} sur ${Object.keys(FINS).length}`), h('p', 'txt', Object.keys(MEM.fins).map(k => FINS[k].n).join(', ') || 'Aucune encore.')]); }
let nv = null; function nouvelle() {
  if (!nv) nv = { g: [0, 0, 0].map(() => Math.random() * 2 ** 31 | 0), i: -1, fam: NOMS[Math.random() * NOMS.length | 0], leg: null }; const S0 = ST;
  const P3 = nv.p || (nv.p = nv.g.map(s => { newGame({ seed: s, fam: 'X' }); const p = ST.ppl[0], q = { p, val: ST.val, t: Tete.de({ ...p, i: 'n' + s }) }; return q; })); ST = S0; const inp = h('input'); inp.value = nv.fam; inp.maxLength = 14; inp.setAttribute('aria-label', 'Nom de famille'); inp.oninput = () => { nv.fam = inp.value; };
  const re = () => { const y = $('pIn').scrollTop; nouvelle(); $('pIn').scrollTop = y; };
  page('Nouvelle vallée', [h('h3', '', 'Le nom'), h('div', 'lg', inp, bt('', () => { nv.fam = NOMS[Math.random() * NOMS.length | 0]; re(); }, 'Un autre')), h('h3', '', 'Qui arrive le premier ?'), ...P3.map((q, i) => bt('pers' + (nv.i === i ? ' ok' : ''), () => { nv.i = i; re(); }, q.t, h('span', '', h('h4', '', `${q.p.n}, 24 ans`), ...q.p.tr.map(t => h('p', '', h('span', 't ' + (TRAITS[t].bon ? 'bon' : 'mal'), tn(t, q.p)), ' : ' + typo(TRAITS[t].d))), h('p', 'pt', 'Vers ' + typo(q.val) + '.')))), MEM.leg.length ? h('h3', '', 'Quelle légende emporter ?') : null, ...MEM.leg.map(l => legende(l, { ok: nv.leg === l.k, f: () => { nv.leg = nv.leg === l.k ? null : l.k; re(); } }))], { rem: $('pT').textContent === 'Nouvelle vallée' && $('page').classList.contains('on'), bas: (() => { const b = bt('b', lire1() ? () => { page('Une autre partie dort', [h('p', 'cit', 'Commencer ici effacera la vallée en cours. Les légendes, elles, restent.')], { bas: [bt('b', partir, 'Commencer'), bt('b c', fermer, 'Garder l’ancienne')] }); } : partir, 'S’installer'); b.disabled = nv.i < 0; return b; })() });
}
function partir() { const l = nv.leg && MEM.leg.find(q => q.k === nv.leg), fam = (nv.fam || '').trim().replace(/[^\p{L} '’-]/gu, '') || NOMS[0]; newGame({ seed: nv.g[nv.i], fam: cap(fam), leg: l ? { k: l.k, n: l.n, who: l.who, fam: l.fam } : null, known: MEM.leg.map(q => q.k) }); nv = null; ecrire(); entrer(); }
/* ===================================================================== image par image */
let t0 = 0, som = 0, nf = 0, saute = 0, calme = 0;
function image(t) {
  requestAnimationFrame(image); const cache = $('page').classList.contains('on') && !$('page').classList.contains('verre'); if (cache || !ST || document.hidden) { t0 = t; return; }
  let dt = (t - t0) / 1000; if (dt < .0125 && calme > 20) return; t0 = t; if (dt > .1) dt = .1; const b = Vue.step(dt); calme = b || dern ? 0 : calme + 1; G.draw();
  if (dt < .09) { som += dt; if (++nf >= 70) { const m = som / nf; som = nf = 0; if (m > .0215 && G.V.q > .6) { if (++saute > 1) { G.V.q *= .86; G.size(); saute = 0; } } else saute = 0; } }
}
function taille() { G.V.top = 58; G.V.bot = 84; G.size(); Vue.frame(); }
function frise() { const M = ['...X.......X....', '..XXX.....XXX...', '.XXXXX...XX.XX..', '..XXX...XX.X.XX.', '.XXXXX...XX.XX..', '...X......XXX...', '...X.......X....'], c = document.createElement('canvas'), k = 8; c.width = 16 * k; c.height = 7 * k; const g = c.getContext('2d'); g.strokeStyle = '#9d2831'; g.lineWidth = 2.1; g.lineCap = 'round'; M.forEach((r, y) => [...r].forEach((q, x) => { if (q === 'X') { g.beginPath(); g.moveTo(x * k + 1.5, y * k + 1.5); g.lineTo(x * k + 6.5, y * k + 6.5); g.moveTo(x * k + 6.5, y * k + 1.5); g.lineTo(x * k + 1.5, y * k + 6.5); g.stroke(); } })); document.documentElement.style.setProperty('--frise', `url(${c.toDataURL()})`); }
(async () => {
  document.documentElement.classList.toggle('grand', !!MEM.grand); Son.set(MEM.mus, MEM.son); frise(); try { await Promise.all([G.load(), document.fonts ? document.fonts.load('700 20px Grenze').then(() => document.fonts.load('500 16px "Alegreya Sans"')).catch(() => { }) : 0]); } catch (e) { console.error(e); $('charge').textContent = 'La vallée n’a pas pu s’ouvrir. Recharge la page.'; return; }
  taille(); addEventListener('resize', taille); titre(); taille(); requestAnimationFrame(image); $('charge').style.opacity = 0; setTimeout(() => $('charge').remove(), 520); document.addEventListener('contextmenu', e => e.preventDefault());
})();
