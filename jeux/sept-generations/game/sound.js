'use strict';
/* Sept Générations - musique et bruits, synthétisés au démarrage. Chaque famille a son air :
   trois notes au début, une ou deux de plus à chaque génération. Mode dorien : vielle, épinette, cloche. */
const Son = (() => {
  let ac, out, mus, sfx, echo, buf = {}, onM = true, onS = true, voices = 0, bourdon = [], timer = 0, next = 0, step = 0, eau, eauG;
  const DOR = [0, 2, 3, 5, 7, 9, 10], n2 = i => DOR[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7), RT = 24000;
  let air = [0, 4, 3], tt = 0, etat = { gen: 1, sea: 0, era: '' };
  function make(sec, fn) { const b = ac.createBuffer(1, sec * RT | 0, RT), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / RT, i / d.length, i); return b; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    out = ac.createDynamicsCompressor(); out.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.gain.value = onM ? .75 : 0; sfx.gain.value = onS ? .9 : 0; mus.connect(out); sfx.connect(out);
    echo = ac.createDelay(1); echo.delayTime.value = .41; const fb = ac.createGain(), lp = ac.createBiquadFilter(); fb.gain.value = .34; lp.frequency.value = 1800; echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(mus);
    const S = Math.sin, T = Math.PI * 2, X = Math.exp, R = () => Math.random() * 2 - 1; let n = 0;
    const corde = (f, d, br) => { const L = Math.round(RT / f), l = new Float32Array(L).map(R); for (let k = 0; k < br; k++) for (let i = 0; i < L; i++) l[i] = (l[i] + l[(i + 1) % L]) / 2; return (t, k, i) => { const j = i % L, v = l[j]; l[j] = (l[j] + l[(j + 1) % L]) * .5 * d; return v * .8 * Math.min(1, (1 - k) * 6); }; };
    const jobs = [
      ['epi', 1.8, corde(220, .9965, 1)], ['basse', 2.2, corde(110, .998, 5)],
      ['clo', 3, t => (S(T * 440 * t) * X(-t * 1.6) + .5 * S(T * 1213 * t) * X(-t * 3) + .3 * S(T * 2380 * t) * X(-t * 6)) * .26 * Math.min(1, t * 300)],
      ['flute', 1.4, (t, k) => (S(T * 440 * t + .06 * S(T * 5 * t) * Math.min(1, t * 2)) + .18 * S(T * 880 * t) + R() * .03) * .24 * Math.min(1, t * 14) * Math.min(1, (1 - k) * 5)],
      ['point', .16, t => (S(T * (620 + 900 * X(-t * 60)) * t) * X(-t * 34) + R() * .16 * X(-t * 90)) * .5],
      ['terre', .5, t => ((n += (R() - n) * .18) * X(-t * 9) * 1.5 + S(T * (70 + 50 * X(-t * 30)) * t) * X(-t * 14) * .7)],
      ['bois', .7, t => (S(T * 190 * t) * X(-t * 26) + S(T * 417 * t) * X(-t * 34) * .6 + R() * .4 * X(-t * 44)) * .8],
      ['page', .4, (t, k) => (n += (R() - n) * (.25 + .4 * k)) * S(k * 3.14) * .5],
      ['vent', 2.4, (t, k) => (n += (R() - n) * (.03 + .06 * S(k * 3.14))) * S(k * 3.14) * 1.5],
      ['gronde', 3.4, (t, k) => ((n += (R() - n) * .03) * 2.6 + S(T * 41 * t) * .3) * Math.min(1, t * 3) * Math.min(1, (1 - k) * 2)],
      ['glas', 4, t => (S(T * 146.8 * t) * X(-t * .9) + .6 * S(T * 176.2 * t) * X(-t * 1.2) + .35 * S(T * 403 * t) * X(-t * 2.4) + .2 * S(T * 890 * t) * X(-t * 5)) * .30 * Math.min(1, t * 200)],
      ['tambour', .5, t => (S(T * (82 + 40 * X(-t * 30)) * t) * X(-t * 9) + R() * .2 * X(-t * 40)) * .8],
    ];
    (function go() { const j = jobs.shift(); if (!j) { eauNoise(); return; } n = 0; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 8); })();
    const pf = ac.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 480; const pg = ac.createGain(); pg.gain.value = .5; pf.connect(pg); pg.connect(mus);
    for (const [f, d] of [[73.42, 0], [110, 4], [146.83, -5]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; g.gain.value = .028; o.connect(g); g.connect(pf); o.start(); bourdon.push(g); }
    next = ac.currentTime + .6; timer = setInterval(tick, 110);
  }
  function eauNoise() { let l = 0, m = 0; const b = make(4, () => { l += (Math.random() * 2 - 1 - l) * .22; m += (l - m) * .04; return (l - m) * .8; }), d = b.getChannelData(0), q = 6000; for (let i = 0; i < q; i++) { const k = i / q; d[i] = d[i] * k + d[d.length - q + i] * (1 - k); } eau = ac.createBufferSource(); eau.buffer = b; eau.loop = true; eau.loopEnd = 4 - q / RT; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .5; eauG = ac.createGain(); eauG.gain.value = .05; eau.connect(f); f.connect(eauG); eauG.connect(sfx); eau.start(); }
  function play(k, semi = 0, vol = 1, at = 0, m = 0, wet = 0) {
    if (!ac || !buf[k] || voices > 20 || (m ? !onM : !onS)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.playbackRate.value = Math.pow(2, semi / 12); g.gain.value = vol; s.connect(g); g.connect(m ? mus : sfx); if (wet) g.connect(echo); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at);
  }
  /* l'air de la famille, tiré de la graine de la partie */
  function famille(seed, gen) { let r = seed >>> 0; const R = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296; air = [0]; let p = 0; const N = 3 + Math.round(gen * 1.6); for (let i = 1; i < N; i++) { p += [1, -1, 2, -2, 3, -1, 1, 4, -3][R() * 9 | 0]; if (p > 9) p -= 5; if (p < -2) p += 4; air.push(p); } air.push(gen > 6 ? 0 : 4); }
  /* une phrase de l'air, une réponse à la basse, puis du silence : la musique respire */
  function tick() {
    if (!ac || ac.state !== 'running' || !buf.clo) return; const now = ac.currentTime; if (next < now - .5) next = now + .1;
    while (next < now + .25) {
      const L = 32, b = step % L, ph = (step / L | 0) % 6, w = etat.sea === 3, g = etat.gen, repos = ph === 5 || (w && ph % 2), sp = w ? .40 : etat.sea === 1 ? .29 : .33;
      if (b % 8 === 0 && !repos) play('basse', [0, 0, 5, -2, 3, 0][ph] + (b === 16 ? 7 : 0) - (g > 4 ? 0 : 0), .32, next, 1);
      const j = b / 2; if (b % 2 === 0 && ph !== 4 && !repos && j < air.length) { const n = n2(air[j]) + 5; play(ph === 2 && g > 2 ? 'flute' : 'epi', n + (ph === 2 ? -7 + 0 : 0), ph === 2 ? .20 : .26, next, 1, 1); if (g > 3 && ph === 3) play('epi', n2(air[j] + 2) + 5, .12, next + .02, 1, 1); }
      if (ph === 4 && b % 4 === 0) play(w ? 'clo' : 'epi', n2([0, 2, 4, 6, 7, 4, 2, 1][b / 4]) + (w ? -7 : 5), w ? .12 : .17, next, 1, 1);
      if (g > 1 && !repos && b % 4 === 3 && ph % 3 === 1) play('epi', n2([4, 2, 0, 4][(b / 4 | 0) % 4]) - 7, .10, next, 1);
      if (etat.era === 'guerre' && (b % 8 === 0 || b % 8 === 3 || b % 8 === 4)) play('tambour', 0, .22, next, 1); if (etat.era === 'fievre' && b === 0) play('glas', 0, .16, next, 1);
      if (etat.era === 'rail' && b % 2 && ph > 2) play('bois', 5, .05, next, 1);
      step++; next += sp;
    }
    const v = .018 + .014 * Math.sin(now * .21); bourdon[0].gain.setTargetAtTime(v + .01, now, 1); bourdon[1].gain.setTargetAtTime(v, now, 1); bourdon[2].gain.setTargetAtTime(etat.gen > 2 ? v * .8 : 0, now, 1); if (eauG) eauG.gain.setTargetAtTime(etat.mute ? .012 : etat.sea === 3 ? .015 : etat.crue ? .22 : .05, now, .6);
  }
  return {
    init, play, famille, etat, note(i) { play('epi', n2(air[i % air.length] + (i >= air.length ? 3 : 0)) + 5, .5, 0, 0, 1); play('point', i % 3, .35); }, reset() { step = 0; if (ac) next = ac.currentTime + .4; },
    set(m, s) { onM = m; onS = s; if (ac) { mus.gain.setTargetAtTime(m ? .75 : 0, ac.currentTime, .05); sfx.gain.setTargetAtTime(s ? .9 : 0, ac.currentTime, .05); } }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  };
})();
