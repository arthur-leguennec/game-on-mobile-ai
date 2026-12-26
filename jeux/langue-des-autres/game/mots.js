'use strict';
/* Retrouver un mot de la liste a partir de ce que le joueur tape : accents, majuscules, articles, pluriels, conjugaisons, fautes de frappe, synonymes.
   Rien ici ne sait quel sens est le bon : tous les mots de la liste, leurres compris, sont traites pareil. */
const Mots = (() => {
  const L = typeof Langue !== 'undefined' ? Langue : require('./langue.js');
  const SYN = {
    moi: 'je,me,mon,ma,mes,moi meme,nous,on', toi: 'tu,te,ton,ta,tes,vous,votre,lui,elle',
    eaux: 'gens de l eau,gens d en bas,peuple du marais,pecheur,batelier,village du bas,riverain,habitant du marais', feux: 'gens du feu,gens d en haut,peuple du four,potier,forgeron,village du haut,habitant du four', milieu: 'gens du milieu,peuple du gue,villageois,hameau,habitant du gue',
    enfant: 'fille,fillette,garcon,petit,gamin,gosse,bebe,fils,jeune', ami: 'copain,camarade,compagnon,allie,voisin,frere,soeur,amitie', ancien: 'vieux,vieille,vieillard,sage,ancetre,aieul,grand pere,grand mere,doyen,age',
    mort: 'cadavre,defunt,mourir,deces,ancetre,fantome,esprit,noye,tue,tombe', passeur: 'interprete,traducteur,messager,guide,porteur,voyageur,pelerin', inconnu: 'etranger,personne,quelqu un,homme,gens,visiteur,ombre,intrus',
    chef: 'roi,reine,maitre,patron,dirigeant,seigneur,juge,commandant', eau: 'boire,soif,boisson,pluie,liquide,flotte,vague,mouille', braise: 'feu,flamme,charbon,chaleur,lumiere,lanterne,lampe,torche,bougie,chaud', grain: 'graine,ble,cereale,riz,semence,nourriture,manger,recolte,moisson,sac',
    pierre: 'caillou,roche,rocher,galet,brique,dur', parole: 'mot,promesse,serment,phrase,langue,langage,voix,discours,nom,message,histoire', barque: 'bateau,navire,pirogue,radeau,canot,embarcation,voile',
    dette: 'devoir,rembourser,du,obligation,pret,emprunt,payer,prix,facture', cadeau: 'cado,don,offrande,present,gratuit,offrir', trace: 'marque,empreinte,signe,preuve,indice,ecriture,lettre,dessin,pas', soupe: 'bouillon,potage,repas,plat,nourriture,manger,cuisine,bol',
    farine: 'poudre,pain,nourriture,manger,moudre,moulin,pate,galette', brume: 'brouillard,vapeur,fumee,nuage,buee', larme: 'pleur,pleurer,sanglot,goutte', arme: 'epee,couteau,lance,arc,guerre,combat,hache,fusil,bataille',
    riviere: 'fleuve,ruisseau,courant,torrent,cours d eau,mer,lac,rive,berge', foyer: 'maison,four,cheminee,feu,atre,chez moi,cabane,logis,famille,village,tente', pont: 'passerelle,traversee,passage,traverser', digue: 'barrage,mur,muret,rempart,bloquer,vanne,barriere', source: 'fontaine,puits,bain,bassin,eau chaude,mare', montagne: 'colline,sommet,mont,falaise,terrasse,pente',
    donner: 'offrir,tendre,preter,rendre,partager,apporter,servir,prendre,passer,echanger', dire: 'parler,raconter,repondre,demander,annoncer,crier,appeler,chanter,expliquer,avouer', voir: 'regarder,observer,apercevoir,montrer,chercher,trouver,surveiller,vue,yeux,oeil',
    aller: 'marcher,partir,venir,avancer,voyager,chemin,route,bouger,courir,arriver,passer,traverser', couler: 'laisser passer,ouvrir,liberer,verser,relacher,deborder,vider,lacher', bruler: 'incendier,allumer,cuire,chauffer,enflammer,feu,flamber,detruire',
    proteger: 'defendre,garder,sauver,abriter,veiller,soigner,aider', retenir: 'bloquer,arreter,garder,empecher,tenir,stopper,capturer,emprisonner,enfermer,attraper', cacher: 'dissimuler,masquer,voler,enterrer,secret,mentir,disparaitre,mensonge',
    acheter: 'vendre,marchander,payer,commerce,marche,argent', dormir: 'sommeil,coucher,reposer,nuit,lit,reve,rever,fatigue', colere: 'fache,furieux,rage,haine,enerve,dispute,detester,mechant', peine: 'triste,tristesse,chagrin,malheur,douleur,souffrir,deuil,mal,desole',
    confiance: 'croire,fier,foi,sur,honnete,fidele,aimer,amour', peur: 'craindre,crainte,effraye,effrayer,terreur,danger,inquiet,angoisse,trembler', espoir: 'esperance,souhait,souhaiter,rever,joie,joyeux,heureux,bonheur,content', vouloir: 'envie,desirer,desir,souhaiter,besoin,demander,avoir besoin',
    pardon: 'excuse,excuser,desole,regret,regretter,reconcilier,paix', froid: 'gele,glace,glacer,frisson,neige,hiver,grelotter', non: 'pas,ne pas,jamais,rien,aucun,refus,refuser,negation,interdit,sans,contraire', hier: 'avant,passe,autrefois,ancien temps,deja,jadis',
    demain: 'apres,futur,bientot,plus tard,avenir,ensuite', question: 'est ce que,interrogation,pourquoi,quoi,comment,demander,hein', doux: 'merci,politesse,poli,svp,priere,gentil,prier', vers: 'pour,a,chez,destinataire,direction,jusqu a', deux: '2,double,paire,couple', trois: '3,plusieurs,beaucoup', echange: 'contre,troc,echanger,accord,et,mais,donc,alors,si',
  };
  const norme = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const nu = s => s.replace(/^(?:(?:le|la|les|l|un|une|des|du|de|d|en|se|s|je|j|il|elle|on|ils|elles|a|ai|as|ont) )+(?=.)/, '');
  const rad = s => { let r = s.replace(/aux$/, 'al').replace(/[sx]$/, ''); const q = r.replace(/(?:erait|erai|era|er|ir|re|ez|ent|ons|ais|ait|ai|ant|ees?|es|e|i|u)$/, ''); return q.length >= 3 ? q : r; };
  const net = t => (t = String(t), t.length > 1 && t === t.toUpperCase() ? t.toLowerCase() : t).replace(/[^\p{L}\d'’ -]/gu, '').replace(/'/g, '’').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
  /* distance d'edition avec inversion de deux lettres voisines ; s'arrete des que max est depasse */
  function ecart(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9; let p = null, c = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const n = [i]; let m = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(c[j] + 1, n[j - 1] + 1, c[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p[j - 2] + 1); n[j] = v; if (v < m) m = v; } if (m > max) return 9; p = c; c = n; }
    return c[b.length];
  }
  let IDX = null;
  function entree(s, S) {
    const N = norme(S.fr), k = new Set([N]), f = new Set(); N.split(' ').forEach((m, i, a) => { if (a.length > 1 && m.length > 3 && m !== 'gens') f.add(m); });
    if (S.v) { [S.v.inf, S.v.pp, ...S.v.pr].forEach(x => { const n = norme(x); f.add(n); if (n.includes(' ')) f.add(nu(n)); }); const [a, b] = S.v.fut.split('~'); ['ai', 'as', 'a', 'ont'].forEach(e => f.add(norme(a + e + (b || '')))); }
    if (S.u && !S.perso && !S.u.startsWith('mesures')) k.add(norme(S.u));
    return { s, fr: S.fr, k: [...k], f: [...f], y: (SYN[s] || '').split(',').filter(Boolean) };
  }
  const index = () => IDX || (IDX = Object.keys(L.SENS).map(s => entree(s, L.SENS[s])));
  /* score d'un mot tape contre une cle : 0 pareil ... .7 vaguement ; 9 rien a voir */
  function score(q, k, rq) {
    if (q === k) return 0; if (rq.length > 2 && rq === rad(k) && (rq.length > 3 || Math.abs(q.length - k.length) < 2)) return .1; if (k.startsWith(q)) return q.length > 1 ? .2 + .1 * (1 - q.length / k.length) : .4;
    const m = q.length > 7 ? 2 : q.length > 3 ? 1 : 0; if (!m) return 9; const d = ecart(q, k, m); if (d <= m) return .35 + .1 * d; return q.length > 4 && k.length > q.length && ecart(q, k.slice(0, q.length), 1) < 2 ? .55 : 9;
  }
  /* renvoie { exact, l: [{ s, fr, sc, via }] }, du plus proche au moins proche ; perso : identifiants des mots du joueur */
  function cherche(txt, perso = [], n = 5) {
    const q0 = norme(txt); if (!q0) return { exact: false, l: [] }; const q = nu(q0), rq = rad(q), R = []; let exact = false;
    for (const e of [...perso.map(s => entree(s, L.SENS[s])), ...index()]) {
      let b = 9, via = ''; for (const k of e.k) { const v = Math.min(k === q0 ? 0 : 9, score(q, k, rq)); if (v === 0 || k.replace(/[sx]$/, '') === q.replace(/[sx]$/, '')) exact = true; if (v < b) b = v; }
      if (b > 0) for (const k of e.f) { const v = Math.min(k === q0 ? 0 : 9, score(q, k, rq)) + .05; if (v < b) b = v; }
      if (b > .05) for (const k of e.y) { const v = (k === q0 ? 0 : score(q, k, rq)) + .12; if (v > .46 && k[0] !== q[0] || v > .3 && q.length < 4 && k.includes(' ')) continue; if (v < b && (q.length > 1 || v < .2)) { b = v; via = k; } }
      if (b < .75) R.push({ s: e.s, fr: e.fr, sc: b, via });
    }
    R.sort((a, b) => a.sc - b.sc || a.fr.length - b.fr.length); const top = R.length ? R[0].sc : 9; return { exact, l: R.filter(r => r.sc < Math.max(.4, top + .3)).slice(0, n) };
  }
  return { cherche, net, norme, SYN };
})();
if (typeof module !== 'undefined') module.exports = Mots;
