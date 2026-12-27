'use strict';
/* Racines - sons synthetises au demarrage. Musique : bois et kalimba en 7 temps, qui s'etoffe quand la ville verdit ;
   les machines ajoutent un grondement metallique. */
const Snd = (() => {
  let ac, mst, room, on = true, buf = {}, voices = 0, step = 0, next = 0, hum, humG, wind, windG;
  const DOR = [0, 2, 3, 5, 7, 9, 10], MODES = [[0, 2, 4, 6, 7, 9, 11], [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10], [0, 2, 3, 5, 7, 8, 10]];   // lydien, ionien, dorien, eolien
  let mode = DOR; const deg = i => mode[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7);
  function make(s, fn) { const r = 24000, b = ac.createBuffer(1, s * r | 0, r), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / r, i / d.length); return b; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    mst = ac.createGain(); mst.gain.value = on ? .85 : 0; const cp = ac.createDynamicsCompressor(); mst.connect(cp); cp.connect(ac.destination);
    room = ac.createDelay(1); room.delayTime.value = .27; const fb = ac.createGain(), lp = ac.createBiquadFilter(), g = ac.createGain(); fb.gain.value = .34; lp.frequency.value = 1700; g.gain.value = .42; room.connect(lp); lp.connect(fb); fb.connect(room); lp.connect(g); g.connect(mst);
    const S = Math.sin, T = Math.PI * 2, E = Math.exp, R = () => Math.random() * 2 - 1; let a = 0, b = 0, c = 0, d = 0, e = 0, h = 0;
    const J = [
      ['kal', 1.5, t => (S(T * 261.63 * t) * E(-t * 3.6) + .35 * S(T * 261.63 * 2.76 * t) * E(-t * 14) + .18 * S(T * 261.63 * 5.4 * t) * E(-t * 30)) * .42 * Math.min(1, t * 500)],
      ['bois', .3, t => (S(T * 392 * t) * E(-t * 26) + .5 * S(T * 392 * 2.42 * t) * E(-t * 46)) * .55 * Math.min(1, t * 900)],
      ['bass', 1.1, t => S(T * 65.4 * t + .8 * S(T * 65.4 * t) * E(-t * 6)) * E(-t * 3.2) * .7 * Math.min(1, t * 120)],
      ['flute', 1.6, (t, k) => (S(T * 523.25 * t + .10 * S(T * 5.2 * t) * Math.min(1, t * 2)) + .12 * S(T * 1046.5 * t) + R() * .05) * .22 * Math.min(1, t * 14) * Math.pow(1 - k, 1.4)],
      ['tamb', .5, t => (S(T * (70 + 60 * E(-t * 30)) * t) * E(-t * 9) + R() * .1 * E(-t * 60)) * .8],
      ['shak', .12, t => R() * E(-t * 48) * .22 * Math.min(1, t * 200)],
      ['pousse', .5, (t, k) => ((a += (R() - a) * (.1 + .3 * k)) * .7 + .3 * S(T * (180 + 260 * k) * t) * .5) * S(k * 3.14) * .5],
      ['coupe', .34, t => (R() * E(-t * 34) + S(T * (900 - 1500 * t) * t) * E(-t * 22) * .5) * .5],
      ['fend', 1.1, (t, k) => ((b += (R() - b) * (.5 - .42 * k)) * E(-t * 4) + (Math.random() < .02 * (1 - k) ? R() : 0) * .6 + S(T * (52 + 40 * E(-t * 12)) * t) * E(-t * 5) * .8) * .8],
      ['coeur', 3.4, (t, k) => ((c += (R() - c) * (.35 - .3 * k)) * E(-t * 2) + S(T * (40 + 50 * E(-t * 6)) * t) * E(-t * 2) + [0, 4, 7, 11, 14].reduce((s, n, i) => { const u = t - .25 - i * .11; return u > 0 ? s + S(T * 261.63 * Math.pow(2, n / 12) * u) * E(-u * 1.6) * .2 : s; }, 0)) * .75],
      ['epave', .8, t => (S(T * 143 * t) * S(T * 211 * t) * E(-t * 6) + R() * .3 * E(-t * 18)) * .5],
      ['cloche', .5, t => (S(T * 880 * t) + .6 * S(T * 1318 * t)) * E(-t * 7) * .22], ['train', 3, (t, k) => ((d += (R() - d) * .22) * (.5 + .5 * S(T * 7 * t)) * S(k * 3.14)) * 1.5 + (t < 1 ? (S(T * 311 * t) + S(T * 370 * t)) * .14 * S(t * 3.14) : 0)],
      ['choc', .4, t => (S(T * (120 - 120 * t) * t) * E(-t * 10) + R() * .4 * E(-t * 30)) * .8], ['ailes', .7, (t, k) => R() * .3 * Math.pow(.5 + .5 * S(T * 11 * t), 3) * S(k * 3.14)],
      ['brame', 1.6, (t, k) => { const f = 180 + 70 * S(k * 3.1); return (S(T * f * t * .7) + .5 * S(T * f * 1.41 * t) + .2 * S(T * f * 2.1 * t)) * S(k * 3.14) * .26; }],
      ['eau', 2.6, (t, k) => ((e += (R() - e) * (.12 + .16 * S(k * 3.14))) * 1.6 + S(T * (300 + 90 * S(T * 9 * t)) * t) * .05) * Math.min(1, t * 5) * Math.pow(1 - k, .8)],
      ['feu', 1.8, (t, k) => ((h += (R() - h) * .09) * 1.1 + (Math.random() < .006 ? R() * 1.4 : 0)) * Math.min(1, t * 6) * Math.pow(1 - k, .7)],
    ]; (function go() { const j = J.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 0); })();
    let l = 0; const nb = make(3, () => (l += (R() - l) * .05) * 2), q = nb.getChannelData(0); for (let i = 0; i < 5000; i++) { const k = i / 5000; q[i] = q[i] * k + q[q.length - 5000 + i] * (1 - k); }
    const w = ac.createBufferSource(); w.buffer = nb; w.loop = true; w.loopEnd = 3 - 5000 / 24000; wind = ac.createBiquadFilter(); wind.type = 'bandpass'; wind.frequency.value = 500; windG = ac.createGain(); windG.gain.value = .12; w.connect(wind); wind.connect(windG); windG.connect(mst); w.start();
    hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 43.6; const hf = ac.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 170; humG = ac.createGain(); humG.gain.value = 0; hum.connect(hf); hf.connect(humG); humG.connect(mst); hum.start(); next = ac.currentTime + .4;
  }
  function play(n, semi = 0, vol = 1, wet = 0, at = 0) { if (!ac || !on || !buf[n] || voices > 24) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = Math.pow(2, semi / 12); g.gain.value = vol; s.connect(g); g.connect(mst); if (wet) g.connect(room); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at); }
  const PROG = [[0, 5, 3, 4], [0, 3, 1, 4], [0, 6, 3, 4], [0, 5, 2, 6]], RIFF = [0, 4, 2, 7, 4, 9, 7]; let mel = 7, last = 0;
  /* appelee a chaque image : vert 0-1, danger 0-1, saison ; planifie 150 ms d'avance */
  function tick(green, danger, season, menu) {
    if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (next < now - .5) next = now;
    while (next < now + .15) {
      const b = step % 14, bar = Math.floor(step / 14), ch = PROG[season][(bar >> 1) % 4]; if (step % 112 === 0) mode = MODES[season]; const en = menu ? .35 : .3 + green;
      if (b === 0 || b === 8) play('bass', deg(ch), b ? .4 : .62, 0, next); if (b === 6 && en > .5) play('bass', deg(ch + 4), .34, 0, next);
      if (b % 2 === 0 || en > .7) play('kal', deg(RIFF[(b + bar) % 7] + ch), (b === 0 ? .30 : .16) * (season === 3 ? .7 : 1), 1, next);
      if (season !== 3) { if (en > .42 && (b === 4 || b === 10)) play('bois', b === 4 ? 0 : 5, .2, 0, next); if (en > .55 && b % 2) play('shak', 0, .5, 0, next); if (en > .75 && (b === 0 || b === 5 || b === 9)) play('tamb', 0, .3, 0, next); }
      if (danger > .35 && b % 7 === 0) play('tamb', -3, .3 + .4 * danger, 0, next); if (b % 7 === 3 && step - last > 5 && Math.random() < .3 + .35 * green) { mel += (Math.random() * 5 | 0) - 2; if (mel < 4) mel = 6; if (mel > 12) mel = 9; play('flute', deg(mel) - 12, .3 + .2 * green, 1, next); last = step; }
      step++; next += (season === 3 ? .21 : .172) - .012 * danger;
    }
    if (step % 3 === 0) { humG.gain.setTargetAtTime(danger * .13, now, .5); hum.frequency.setTargetAtTime(43.6 + danger * 6, now, .4); windG.gain.setTargetAtTime(season === 3 ? .30 : .10, now, 1); wind.frequency.setTargetAtTime(season === 3 ? 750 : 420, now, 1); }
  }
  return { init, play, tick, deg, set(v) { on = v; if (ac) mst.gain.setTargetAtTime(v ? .85 : 0, ac.currentTime, .05); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); } };
})();
