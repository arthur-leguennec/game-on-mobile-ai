'use strict';
/* Tout est synthetise : cordes pincees des terrasses, souffles des roseaux, voix a syllabes. La musique melange les deux peuples selon la paix. */
const Son = (() => {
  let ac, mst, rev, mus, on = true, onM = true, buf = {}, nap, napG, vent, next = 0, pas = 0, voix = 0, etat = { a: .5, b: .5, t: .4, m: 'camp' };
  const NOTE = { e: 0, f: 7, m: 3, b: 5, o: 10, c: 12, g: 15, p: -5, n: -2 };                              // chaque racine a sa note
  const GAM = [0, 2, 3, 7, 9], deg = i => GAM[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5), R = () => Math.random() * 2 - 1, S = Math.sin, T = 6.28318, X = Math.exp;
  const fab = (s, f) => { const r = 24000, b = ac.createBuffer(1, s * r | 0, r), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / r, i / d.length, i); return b; };
  function corde(f, s, br) { const r = 24000, n = Math.round(r / f), L = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { y += (R() - y) * br; L[i] = y; } let k = 0; return fab(s, (t, q) => { const a = L[k], b = L[(k + 1) % n]; L[k] = (a + b) * .4985; k = (k + 1) % n; return a * .9 * Math.min(1, (1 - q) * 6); }); }
  /* voyelle : fondamentale harmonique filtree par trois formants */
  function syll(cons, v, f0) {
    const FM = { a: [760, 1250], é: [420, 2050], i: [290, 2300], o: [480, 900], ou: [320, 760], un: [560, 1350] }[v] || [500, 1500], H = []; for (let h = 1; h < 16; h++) { const f = h * f0; H.push([f, (X(-(((f - FM[0]) / 130) ** 2)) + .55 * X(-(((f - FM[1]) / 190) ** 2)) + .05) / Math.sqrt(h)]); }
    let n1 = 0; return fab(.2, (t, q) => { let s = 0; const vib = 1 + .012 * S(t * 34) - .05 * q; for (const [f, g] of H) s += g * S(T * f * vib * t); n1 += (R() - n1) * (cons === 's' ? .95 : .4); const c = cons === 's' || cons === 'k' || cons === 'h' ? n1 * X(-t * (cons === 's' ? 26 : 60)) * .5 : 0, att = cons === 'l' || cons === 'm' || cons === 'v' ? Math.min(1, t * 22) : Math.min(1, t * 70); return (s * .28 * att + c) * Math.min(1, (1 - q) * 5); });
  }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    mst = ac.createGain(); mst.gain.value = on ? .85 : 0; const cp = ac.createDynamicsCompressor(); mst.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = onM ? .8 : 0; mus.connect(mst);
    rev = ac.createDelay(1); rev.delayTime.value = .29; const fb = ac.createGain(), lp = ac.createBiquadFilter(), g = ac.createGain(); fb.gain.value = .38; lp.frequency.value = 1700; g.gain.value = .55; rev.connect(lp); lp.connect(fb); fb.connect(rev); lp.connect(g); g.connect(mst);
    let n = 0, l = 0; const J = [['corde', () => corde(146.8, 2.2, .55)], ['basse', () => corde(73.4, 2.6, .3)], ['roseau', () => fab(1.5, (t, q) => (S(T * 293.7 * t + .25 * S(T * 5 * t)) + .28 * S(T * 587.4 * t) + (n += (R() - n) * .3) * .22) * .3 * Math.min(1, t * 9) * Math.min(1, (1 - q) * 3))],
      ['tap', () => fab(.12, t => (S(T * 210 * t) + R() * .3) * X(-t * 60) * .5)], ['craie', () => fab(.16, (t, q) => (l += (R() - l) * .7) * S(q * 3.14) * .3)], ['encre', () => fab(1.3, t => (S(T * 440 * t) * X(-t * 4) + .6 * S(T * 659 * t) * X(-Math.max(0, t - .1) * 4) * (t > .1) + .5 * S(T * 880 * t) * X(-Math.max(0, t - .2) * 4) * (t > .2)) * .25)],
      ['faux', () => fab(.35, t => (S(T * 150 * t) + S(T * 159 * t)) * X(-t * 9) * .3)], ['eau', () => fab(.7, t => S(T * (300 + 500 * t) * t) * X(-t * 12) * .3 + (l += (R() - l) * .2) * X(-t * 6) * .4)], ['feu', () => fab(2, (t, q) => (l += (R() - l) * .12) * (1 - q) * 1.4 + (Math.random() < .002 ? R() : 0))], ['tambour', () => fab(.7, t => S(T * (62 + 60 * X(-t * 30)) * t) * X(-t * 7) * .9)]];
    for (const [c, v] of [['', 'a'], ['', 'é'], ['', 'i'], ['', 'o'], ['', 'ou'], ['l', 'ou'], ['r', 'a'], ['m', 'o'], ['k', 'a'], ['s', 'i'], ['v', 'é'], ['n', 'i'], ['d', 'o'], ['h', 'un']]) J.push(['v' + c + v, () => syll(c, v, 165)]);
    (function go() { const j = J.shift(); if (!j) return; buf[j[0]] = j[1](); setTimeout(go, 8); })();
    let w = 0; const nb = fab(4, () => (w += (R() - w) * .05) * 1.5), d = nb.getChannelData(0), m = 7000; for (let i = 0; i < m; i++) d[i] = d[i] * i / m + d[d.length - m + i] * (1 - i / m); const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopEnd = 4 - m / 24000; vent = ac.createGain(); vent.gain.value = .10; s.connect(vent); vent.connect(mst); s.start();
    nap = []; napG = ac.createGain(); napG.gain.value = .5; const pf = ac.createBiquadFilter(); pf.frequency.value = 420; napG.connect(pf); pf.connect(mus); for (const f of [73.4, 110, 146.8]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = R() * 7; q.gain.value = .035; o.connect(q); q.connect(napG); o.start(); nap.push(o); } next = ac.currentTime + .4;
  }
  function joue(n, demi = 0, vol = 1, wet = 0, at = 0, bus) { if (!ac || !buf[n] || voix > 20) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = 2 ** (demi / 12); g.gain.value = vol; s.connect(g); g.connect(bus || mst); if (wet) g.connect(rev); voix++; s.onended = () => { voix--; g.disconnect(); }; s.start(at); }
  /* dit une phrase de signes, avec le timbre du personnage */
  const CONS = { e: 'lou', f: 'ra', m: 'mo', b: 'ka', o: 'si', c: 'vé', g: 'ni', p: 'do', n: 'hun' }, TET = { P: 'a', C: 'é', A: 'i', K: 'ou', L: 'o' }, TIM = { orda: -5, kesh: -9, tam: 7, brum: -11, ilve: 1, dovan: -7, lio: 8, maoue: -2, nahe: 0 };
  function parle(toks, qui, l) { if (!ac || !on) return; let t = ac.currentTime + .05; const b = TIM[qui] || 0; toks.forEach((k, i) => { if (k.g === '=') { t += .12; return; } joue('v' + TET[k.g[0]], b + (i % 2), .5, 1, t); t += .1; for (const r of k.g.slice(1)) { joue('v' + CONS[r], b + (l === 'A' ? -1 : 2) + (i === toks.length - 1 ? -2 : 0), .55, 1, t); t += .15; } t += .06; }); }
  let mel = 3, mel2 = 5;
  function tick() {
    if (!ac || ac.state !== 'running' || !buf.tambour) return; const now = ac.currentTime; if (next < now - .5) next = now;
    while (next < now + .15) {
      const p = pas % 16, me = (pas >> 4) % 4, base = [0, -4, 3, -2][me], ten = etat.t, d = { rite: .5, nuit: .34, conseil: .33, chant: .24, marche: .21, hameau: .42 }[etat.m] || .36;
      if (p === 0) { nap.forEach((o, i) => o.frequency.setTargetAtTime([73.4, 110, 146.8][i] * 2 ** (base / 12) * (i === 2 && ten > .6 ? 1.06 : 1), next, .6)); if (etat.m !== 'rite') joue('basse', base, .5, 0, next, mus); }
      if (ten > .55 && (p === 0 || p === 6 || p === 10)) joue('tambour', 0, (ten - .4) * .8, 0, next, mus);
      const fa = etat.m === 'rite' ? .04 : .18 + .3 * etat.a, fb = etat.m === 'foyer' ? .03 : .06 + .16 * etat.b;
      if (Math.random() < fa * (p % 2 ? .6 : 1.2)) { mel += (Math.random() * 5 | 0) - 2; if (mel < 0) mel = 2; if (mel > 9) mel = 7; joue('corde', deg(mel) + base * (base > 0 ? 1 : 0), .16 + .1 * Math.random(), 1, next, mus); }
      if (p % 4 === 0 && Math.random() < fb * 2) { mel2 = ten < .35 ? mel + [2, 3, -2][Math.random() * 3 | 0] : mel2 + (Math.random() * 5 | 0) - 2; mel2 = Math.max(0, Math.min(8, mel2)); joue('roseau', deg(mel2) + (ten > .7 ? 1 : 0), .13, 1, next, mus); }
      pas++; next += d;
    }
  }
  const p2 = (g, v) => { if (g && ac) g.gain.setTargetAtTime(v, ac.currentTime, .08); };
  return { init, joue, parle, tick, etat, NOTE, racine: (r, w = 'roseau', at = 0) => joue(w, NOTE[r], .4, 1, at && ac ? ac.currentTime + at : 0), set: (v, m) => { on = v; onM = m; p2(mst, v ? .85 : 0); p2(mus, m ? .8 : 0); }, pause: p => { if (ac) p ? ac.suspend() : ac.resume(); } };
})();
