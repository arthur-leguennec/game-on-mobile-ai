/* Conduit l'histoire sans ecran : un « temperament » repond a chaque demande. Sert aux robots et au solveur. */
const L = require('../game/langue.js'), M = require('../game/monde.js'), S = require('../game/scenes.js');
function joue(temp, { graine = 1, sur = () => { }, depart = null } = {}) {
  if (depart === null && process.env.VRAI) depart = { ...M.neuf(), vrai: 1 }; L.reel = !!(depart && depart.vrai);
  let sd = graine * 7919 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, E = depart || M.neuf(), st = { op: 0, dit: 0, compose: 0, touche: 0, mots: 0 };
  for (; E.i < S.LISTE.length; E.i++) {
    const [id, fn] = S.LISTE[E.i], g = fn(E, id), scene = { obj: {}, pers: {} }; let r = g.next(), n = 0, camp = 0;
    while (!r.done) {
      const o = r.value; if (++n > 900) throw Error('scene sans fin : ' + id); st.op++; let a;
      if (o.k === 'decor') { scene.obj = {}; scene.pers = {}; } if (o.k === 'obj') scene.obj[o.id] = o.img; if (o.k === 'perso') scene.pers[o.id] = o.pose; if (o.k === 'ote') { delete scene.obj[o.id]; delete scene.pers[o.id]; }
      if (['va', 'pose'].includes(o.k) && !scene.obj[o.id] && !scene.pers[o.id]) throw Error(`${id} : ${o.id} absent de la scene`);
      if (o.k === 'touche' || o.k === 'dit' || o.k === 'compose') for (const q of o.k === 'touche' ? o.ids : [o.qui || o.a]) if (!scene.obj[q] && !scene.pers[q]) throw Error(`${id} : ${q} absent (${o.k})`);
      if (o.k === 'narr') { st.mots += o.t.split(' ').length; if (/undefined|null|NaN/.test(o.t)) throw Error(id + ' : ' + o.t); }
      if (o.k === 'dit') { st.dit++; o.toks = L.gen(o.f, o.l); o.fr = L.francais(o.toks, o.l, L.vrai(o.l)); if (/undefined|▢|null/.test(o.fr)) throw Error(id + ' : ' + o.fr); if (o.pose) scene.pers[o.qui] = o.pose; st.mots += (o.n || '').split(' ').length; }
      if (o.k === 'jeu') for (const t of o.tours || []) for (const f of [].concat(t.f || [], t.a || [], t.r || [])) L.gen(f, o.l);
      if (o.k === 'compose' && o.ex && !o.libre) L.gen(o.ex, o.l);
      sur(o, scene, E, id);
      if (o.k === 'compose') { st.compose++; const f = o.libre ? (++camp % 4 ? temp.libre && temp.libre(o, rnd, E) : null) : temp.compose(o, rnd, E, id); a = f ? (Array.isArray(f) ? f : L.gen(f, o.l)) : null; sur({ k: 'reponse', f, toks: a, o }, scene, E, id); }
      else if (o.k === 'touche') { st.touche++; a = temp.touche ? temp.touche(o, rnd, E, n) : o.ids[rnd() * o.ids.length | 0]; }
      else if (o.k === 'geste') a = rnd() < .5 ? 'oui' : 'non';
      else if (o.k === 'choix') a = temp.choix ? temp.choix(o, rnd, E) : o.o[rnd() * o.o.length | 0][0];
      else if (o.k === 'jeu') a = temp.jeu ? temp.jeu(o, rnd) : { fautes: 0, ok: 1 };
      else if (o.k === 'camp') a = o.n < o.pages.length ? 'page:' + o.n : temp.libre && o.n < o.pages.length + o.amis.length ? 'parle:' + o.amis[o.n - o.pages.length] : 'dort';
      r = g.next(a);
    }
  }
  return { E, st };
}
module.exports = { joue, L, M, S };
