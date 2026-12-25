'use strict';
/* Marelune - tous les sons sont synthetises une seule fois au demarrage, puis rejoues. */
const Snd = (() => {
  let ac, master, echo, sea, seaF, pad = [], buf = {}, on = true, step = 0, next = 0, voices = 0;
  const SCALE = [0, 2, 4, 7, 9];                                    // pentatonique : jamais de fausse note
  const note = i => SCALE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
  const CH = [[0, 7, 16], [-3, 4, 12], [-7, 5, 9], [-5, 2, 11]];    // C Am F G
  function make(sec, fn) {
    const r = 24000, b = ac.createBuffer(1, sec * r | 0, r), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = fn(i / r, i / d.length);
    return b;
  }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = on ? .8 : 0;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    echo = ac.createDelay(1); echo.delayTime.value = .36;
    const fb = ac.createGain(), lp = ac.createBiquadFilter(), eg = ac.createGain();
    fb.gain.value = .42; lp.frequency.value = 2200; eg.gain.value = .5;
    echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(eg); eg.connect(master);
    const S = Math.sin, T = Math.PI * 2, E = Math.exp, R = () => Math.random() * 2 - 1;
    let n1 = 0, n2 = 0;
    const jobs = [
      ['box', 1.6, t => (S(T * 523.25 * t) * E(-t * 3.4) + .42 * S(T * 1569.7 * t) * E(-t * 8) + .2 * S(T * 2826 * t) * E(-t * 16)) * .34 * Math.min(1, t * 400)],
      ['pluck', 1.2, t => (S(T * 261.63 * t + .5 * S(T * 523.25 * t) * E(-t * 9)) * E(-t * 4.5)) * .4 * Math.min(1, t * 300)],
      ['splash', .9, (t, k) => (n1 += (R() - n1) * (.5 - .42 * k)) * E(-t * 5) * Math.min(1, t * 60) * .9],
      ['whoosh', .7, (t, k) => (n2 += (R() - n2) * (.04 + .22 * S(k * 3.14))) * S(k * 3.14) * 1.1],
      ['thud', .6, t => (S(T * (58 + 90 * E(-t * 22)) * t) * E(-t * 8) + R() * .25 * E(-t * 30)) * .95],
      ['whale', 3.2, (t, k) => { const f = 118 + 60 * S(k * 3.1) + 18 * S(t * 5); return (S(T * f * t * .6) + .4 * S(T * f * 1.2 * t)) * S(k * 3.14) * .28; }],
      ['full', 2.2, (t, k) => { let s = 0; for (let i = 0; i < 6; i++) { const a = t - i * .07; if (a > 0) s += S(T * 261.63 * Math.pow(2, note(i + 2) / 12) * a) * E(-a * 2.2) * .13; } return s; }],
      ['dawn', 3, (t, k) => (S(T * 196 * t) + S(T * 246.9 * t) + S(T * 293.7 * t)) * .13 * S(k * 3.14)],
    ];
    (function go() { const j = jobs.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 0); })();
    let l = 0; const nb = make(4, () => (l += (R() - l) * .06) * 1.6), d = nb.getChannelData(0), m = 6000;
    for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[d.length - m + i] * (1 - k); }
    const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopEnd = 4 - m / 24000;
    seaF = ac.createBiquadFilter(); seaF.type = 'lowpass'; seaF.frequency.value = 500;
    sea = ac.createGain(); sea.gain.value = .25; s.connect(seaF); seaF.connect(sea); sea.connect(master); s.start();
    const pf = ac.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 620; pf.connect(master);
    for (let i = 0; i < 3; i++) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; g.gain.value = .05; o.detune.value = (i - 1) * 5;
      o.frequency.value = 130.8 * Math.pow(2, CH[0][i] / 12); o.connect(g); g.connect(pf); o.start(); pad.push(o);
    }
    next = ac.currentTime + .3;
  }
  function play(name, semi = 0, vol = 1, wet = 0, at = 0) {
    if (!ac || !on || !buf[name] || voices > 22) return;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf[name]; s.playbackRate.value = Math.pow(2, semi / 12); g.gain.value = vol;
    s.connect(g); g.connect(master); if (wet) g.connect(echo);
    voices++; s.onended = () => { voices--; g.disconnect(); };
    s.start(at);
  }
  /* musique generative : appelee a chaque image, planifie 150 ms a l'avance */
  let mel = 4, key = 0;
  function tick(speed, energy, biome) {
    if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (next < now - .5) next = now;
    while (next < now + .15) {
      const b = step % 64, c = CH[(step >> 4) % 4];
      if (step % 16 === 0) {
        if (b === 0) key = [0, 2, -3, -1, -5, 0, 0][biome] || 0;
        pad.forEach((o, i) => o.frequency.setTargetAtTime(130.8 * Math.pow(2, (c[i] + key) / 12), next, .35));
        play('pluck', c[0] + key - 12, .55, 0, next);
      }
      if (step % 4 === 2 && energy > .15) play('pluck', c[1 + (step >> 2) % 2] + key, .16 + .16 * energy, 1, next);
      if (step % 2 === 0 && Math.random() < .28 + .34 * energy) {
        mel += (Math.random() * 5 | 0) - 2; if (mel < 0) mel = 2; if (mel > 9) mel = 7;
        play(biome === 2 || biome === 4 ? 'pluck' : 'box', note(mel) + key + (biome === 2 ? 12 : 0), .12 + .10 * Math.random(), 1, next);
      }
      step++; next += [.19, .205, .23, .18, .15, .215][biome] - .03 * energy;
    }
    if (step % 4 === 0) { sea.gain.setTargetAtTime(.16 + speed * .016, now, .3); seaF.frequency.setTargetAtTime(320 + speed * 60, now, .3); }
  }
  return {
    init, play, tick, note,
    set(v) { on = v; if (ac) master.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .05); },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    star(i) { play('box', note(Math.min(i, 14)) + key, .5, 1); },
  };
})();
