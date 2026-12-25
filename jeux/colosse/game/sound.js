'use strict';
/* Colosse - sons synthetises au demarrage. Tambours de peau, marimba, flute de roseau et choeur grave :
   la musique gagne des voix a mesure qu'on grimpe. */
const Snd = (() => {
  let ac, master, echo, wind, windF, drone = [], dg, buf = {}, on = true, step = 0, next = 0, voices = 0;
  /* la berceuse : une phrase par geant [degre, temps] */
  const MEL = [
    [[0, 1], [2, 1], [4, 2], [3, 1], [2, 1], [1, 2], [2, 1], [0, 3]],
    [[4, 1], [4, 1], [5, 1], [4, 1], [2, 2], [3, 1], [1, 1], [2, 1], [0, 3]],
    [[2, 1.5], [3, .5], [4, 2], [6, 1.5], [4, .5], [3, 2], [2, 1], [1, 1], [0, 3]],
    [[0, 1], [4, 1], [3, 1], [4, 1], [7, 2], [6, 1], [4, 1], [5, 1], [2, 1], [4, 3]],
    [[4, 1], [7, 2], [6, 1], [4, 2], [2, 1], [3, 1], [4, 2], [1, 1], [2, 1], [0, 4]],
  ];
  let mode = [0, 2, 3, 5, 7, 9, 10], cle = 0, bpm = 84, gi = 0;
  const deg = i => { const n = mode.length; return mode[((i % n) + n) % n] + 12 * Math.floor(i / n) + cle; };
  function make(sec, fn) { const r = 24000, b = ac.createBuffer(1, sec * r | 0, r), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / r, i / d.length); return b; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = on ? .8 : 0; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    echo = ac.createDelay(1); echo.delayTime.value = .31; const fb = ac.createGain(), lp = ac.createBiquadFilter(), eg = ac.createGain(); fb.gain.value = .36; lp.frequency.value = 1700; eg.gain.value = .45;
    echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(eg); eg.connect(master);
    const S = Math.sin, T = Math.PI * 2, E = Math.exp, R = () => Math.random() * 2 - 1; let n1 = 0, n2 = 0, n3 = 0, n4 = 0;
    const jobs = [
      ['mar', 1, t => (S(T * 196 * t) * E(-t * 6) + .35 * S(T * 784 * t) * E(-t * 17) + .10 * S(T * 1920 * t) * E(-t * 40)) * .5 * Math.min(1, t * 500)],
      ['tam', .7, t => (S(T * (62 + 50 * E(-t * 26)) * t) * E(-t * 7) + (n4 += (R() - n4) * .2) * .6 * E(-t * 26)) * .9],
      ['tic', .12, t => R() * E(-t * 60) * .3],
      ['flu', 1.6, (t, k) => { const v = 1 + .006 * S(T * 5.2 * t) * Math.min(1, t * 2), e = Math.min(1, t * 14) * Math.pow(1 - k, 1.3); return (S(T * 392 * v * t) + .22 * S(T * 784 * v * t) + .07 * S(T * 1176 * t) + R() * .035) * e * .34; }],
      ['grab', .22, t => (S(T * (150 - 260 * t) * t) * E(-t * 24) + (n1 += (R() - n1) * .4) * E(-t * 34)) * .85],
      ['jump', .34, (t, k) => (n2 += (R() - n2) * (.08 + .3 * k)) * S(k * 3.14) * .9 + S(T * (190 + 260 * k) * t) * .07 * (1 - k)],
      ['rope', .4, (t, k) => (S(T * (420 + 900 * k) * t) * .10 + R() * .10) * S(k * 3.14)],
      ['roar', 2.6, (t, k) => { const f = 46 + 16 * S(k * 3.1) + 3 * S(t * 31); n3 += (R() - n3) * .09; return (S(T * f * t) + .6 * S(T * f * 2.01 * t) * S(t * 57) + .35 * S(T * f * 3 * t) + n3 * 1.6) * S(k * 3.14) * .5; }],
      ['sigh', 2.8, (t, k) => ((n3 += (R() - n3) * (.05 + .08 * S(k * 3.14))) * 1.8 + S(T * (98 - 30 * k) * t) * .30 + S(T * (147 - 45 * k) * t) * .12) * S(k * 3.14) ** 1.4 * .8],
      ['hurt', .4, t => (S(T * (120 - 110 * t) * t) + .5 * R() * E(-t * 22)) * E(-t * 9) * .8],
      ['fly', .7, t => (S(T * 1175 * t) + .5 * S(T * 1760 * t)) * E(-t * 9) * .16 * Math.min(1, t * 300)],
      ['bell', 2.6, t => (S(T * 311 * t) * E(-t * 1.6) + .6 * S(T * 746 * t) * E(-t * 2.6) + .45 * S(T * 1183 * t) * E(-t * 4.5) + .25 * S(T * 2010 * t) * E(-t * 9)) * .3],
      ['boing', .5, (t, k) => S(T * (170 + 240 * k) * t + 2.2 * S(T * 17 * t) * (1 - k)) * E(-t * 5) * .5],
      ['ice', .5, t => (R() * E(-t * 40) * .5 + S(T * 2400 * t) * E(-t * 22) * .16 + S(T * 3170 * t) * E(-t * 30) * .12)],
      ['fire', .6, (t, k) => (n1 += (R() - n1) * .3) * E(-t * 6) * (R() > .6 ? 1 : .5) * .8],
      ['ok', 1.8, (t, k) => { let s = 0; for (let i = 0; i < 5; i++) { const a = t - i * .08; if (a > 0) s += S(T * 294 * Math.pow(2, [0, 4, 7, 12, 16][i] / 12) * a) * E(-a * 3) * .15; } return s; }],
      ['goat', .5, (t, k) => { const f = 480 - 60 * k; return (S(T * f * t) + .6 * S(T * f * 2 * t) + .4 * S(T * f * 3 * t)) * (.6 + .4 * S(T * 19 * t)) * S(k * 3.14) * .16; }],
    ];
    (function go() { const j = jobs.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 0); })();
    let l = 0; const nb = make(4, () => (l += (R() - l) * .05) * 1.8), d = nb.getChannelData(0), m = 6000; for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[d.length - m + i] * (1 - k); }
    const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopEnd = 4 - m / 24000; windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 380; windF.Q.value = .8; wind = ac.createGain(); wind.gain.value = .15; s.connect(windF); windF.connect(wind); wind.connect(master); s.start();
    dg = ac.createGain(); dg.gain.value = 0; const pf = ac.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 420; pf.connect(dg); dg.connect(master);
    for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), g = ac.createGain(); o.type = i ? 'triangle' : 'sawtooth'; g.gain.value = [.05, .07, .05][i]; o.detune.value = i * 6 - 6; o.connect(g); g.connect(pf); o.start(); drone.push(o); }
    next = ac.currentTime + .3; tune();
  }
  function tune() { if (!drone.length) return; [0, 4, 7].forEach((d, i) => drone[i].frequency.setTargetAtTime(98 * Math.pow(2, (i === 0 ? cle : deg(d) + (i === 2 ? 0 : 0)) / 12) * (i ? 1 : .5), ac.currentTime, .4)); }
  function play(name, semi = 0, vol = 1, wet = 0, at = 0) {
    if (!ac || !on || !buf[name] || voices > 24) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[name]; s.playbackRate.value = Math.pow(2, semi / 12); g.gain.value = vol; s.connect(g); g.connect(master); if (wet) g.connect(echo);
    voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at);
  }
  /* appelee a chaque image ; e : 0..1 altitude ; ten : tension ; calme : pendant la berceuse, seul le bourdon reste */
  const PAT = [[1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0], [1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1], [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0], [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]];
  let mel = 2;
  function tick(e, ten, calme, w) {
    if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (next < now - .5) next = now;
    while (next < now + .15) {
      const s = step % 12, bar = (step / 12 | 0) % 8, root = [0, 0, 3, 4, 0, 5, 3, 4][bar];
      if (!calme) {
        if (PAT[gi][s]) play('tam', s === 0 ? -2 : 3, .30 + .35 * ten + (s === 0 ? .15 : 0), 0, next);
        if (ten > .35 && s % 2 === 1) play('tic', 0, .25 + .4 * ten, 0, next);
        if (s % 3 === 0 && e > .02) play('mar', deg(root + [0, 2, 4, 2][s / 3]) - 12, .34, 1, next);
        if (e > .30 && s % 2 === 0 && Math.random() < .55) { mel += (Math.random() * 5 | 0) - 2; if (mel < 0) mel = 2; if (mel > 9) mel = 6; play('mar', deg(mel), .16 + .1 * e, 1, next); }
        if (e > .55 && s === 0 && bar % 2 === 0) play('flu', deg(root + 4), .20 + .12 * e, 1, next);
      } else if (s === 0) play('mar', deg(root) - 12, .22, 1, next);
      step++; next += 60 / bpm / 3 * (1 - .10 * ten);
    }
    if (step % 3 === 0) { dg.gain.setTargetAtTime(calme ? .55 : .14 + .34 * e, now, .6); wind.gain.setTargetAtTime(.05 + .10 * e + .4 * w, now, .25); windF.frequency.setTargetAtTime(300 + 260 * e + 500 * w, now, .3); }
  }
  return {
    init, play, tick, deg, MEL, get t() { return ac ? ac.currentTime : 0; },
    giant(i) { const g = GEANTS[i]; gi = i; mode = g.mode; cle = g.cle; bpm = g.bpm; if (ac) tune(); },
    set(v) { on = v; if (ac) master.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .05); },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  };
})();
