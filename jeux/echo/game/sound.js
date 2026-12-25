'use strict';
/* Écho - sons synthétisés une fois au démarrage. La musique dure exactement une boucle (10 s = 4 mesures à 96)
   et se joue en canon : chaque écho présent rejoue la mélodie en retard, comme il rejoue tes gestes. */
const Snd = (() => {
  let ac, master, verb, buf = {}, on = true, voices = 0, last = -1, pad = [], padG, key = 0, sc = null, mel = new Int8Array(64), lim = {};
  const SCALES = [[2, [0, 2, 4, 7, 9]], [0, [0, 3, 5, 7, 10]], [4, [0, 1, 5, 7, 8]], [-1, [0, 2, 3, 7, 9]], [5, [0, 2, 4, 7, 11]]];
  const BARS = [0, 3, 1, 4], deg = (s, i) => s[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
  function make(sec, fn) { const r = 24000, n = sec * r | 0, b = ac.createBuffer(1, n, r), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = fn(i / r, i / n, i) * Math.min(1, (n - i) / 300); return b; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = on ? .85 : 0; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; master.connect(comp); comp.connect(ac.destination);
    verb = ac.createDelay(1); verb.delayTime.value = .3125; const fb = ac.createGain(), lp = ac.createBiquadFilter(), g = ac.createGain(); fb.gain.value = .38; lp.frequency.value = 1900; g.gain.value = .42; verb.connect(lp); lp.connect(fb); fb.connect(verb); lp.connect(g); g.connect(master);
    const S = Math.sin, T = Math.PI * 2, E = Math.exp, N = () => Math.random() * 2 - 1; let a = 0, b = 0; const ks = new Float32Array(110); for (let i = 0; i < 110; i++) ks[i] = N(); let kp = 0;
    const shat = []; for (let i = 0; i < 16; i++) shat.push([1400 + Math.random() * 5200, Math.random() * .16, 14 + Math.random() * 26]);
    const jobs = [
      ['kal', 1.3, t => (S(T * 261.63 * t + 1.1 * S(T * 784.9 * t) * E(-t * 14)) * E(-t * 5) + .25 * S(T * 1570 * t) * E(-t * 22)) * .42 * Math.min(1, t * 500)],     // lame de porcelaine
      ['koto', 1.4, () => { const p = (kp + 1) % 110, v = ks[kp]; ks[kp] = (ks[kp] + ks[p]) * .497; kp = p; return v * .5; }],
      ['bowl', 3.4, t => (S(T * 261.63 * t) * E(-t * 1.3) + .55 * S(T * 263.4 * t) * E(-t * 1.2) + .4 * S(T * 709 * t) * E(-t * 2.3) + .2 * S(T * 1366 * t) * E(-t * 4)) * .24 * Math.min(1, t * 120)],
      ['bass', .8, t => Math.tanh(1.8 * S(T * 65.4 * t + .6 * S(T * 65.4 * t))) * E(-t * 4.2) * .5 * Math.min(1, t * 200)],
      ['drum', .6, t => (S(T * (52 + 75 * E(-t * 26)) * t) * E(-t * 7.5) + N() * .12 * E(-t * 40)) * .9],
      ['tick', .09, t => (S(T * 2350 * t) * E(-t * 70) + N() * .4 * E(-t * 120)) * .5],
      ['shot', .12, t => (S(T * (900 - 2600 * t) * t) * E(-t * 34)) * .3],
      ['hit', .1, t => (N() * E(-t * 60) * .6 + S(T * 330 * t) * E(-t * 45) * .5) * .5],
      ['crack', .5, t => { let s = N() * E(-t * 42) * .7; for (let i = 0; i < 6; i++) { const q = shat[i], u = t - q[1] * .5; if (u > 0) s += S(T * q[0] * .6 * u) * E(-u * q[2]) * .22; } return s * .7; }],
      ['shat', 1, t => { let s = N() * E(-t * 30) * .5; for (const q of shat) { const u = t - q[1]; if (u > 0) s += S(T * q[0] * u) * E(-u * q[2]) * .17; } return s; }],
      ['boom', .8, t => (a += (N() - a) * (.05 + .3 * E(-t * 9))) * E(-t * 5) * 2.2 + S(T * (44 + 60 * E(-t * 18)) * t) * E(-t * 6) * .8],
      ['rise', .9, (t, k) => ((b += (N() - b) * (.03 + .3 * k * k)) * k * k * 1.3 + S(T * (180 + 420 * k * k) * t) * k * k * .16)],
      ['growl', .9, (t, k) => Math.tanh(3 * S(T * (62 + 14 * S(T * 7 * t)) * t + 2 * S(T * 31 * t))) * S(k * 3.14) * .42],
    ];
    (function go() { const j = jobs.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 0); })();
    const pf = ac.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 520; padG = ac.createGain(); padG.gain.value = 0; pf.connect(padG); padG.connect(master);
    for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), h = ac.createGain(); o.type = 'sawtooth'; o.detune.value = (i - 1) * 7; h.gain.value = .045; o.connect(h); h.connect(pf); o.start(); pad.push(o); }
  }
  function play(n, semi = 0, vol = 1, wet = 0, at = 0) {
    if (!ac || !on || !buf[n] || voices > 26 || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = Math.pow(2, semi / 12); g.gain.value = vol; s.connect(g); g.connect(master); if (wet) g.connect(verb);
    voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at);
  }
  /* au plus un son de ce nom toutes les ms millisecondes */
  function few(n, ms, semi, vol, wet) { const t = performance.now(); if (t - (lim[n] || 0) < ms) return; lim[n] = t; play(n, semi, vol, wet); }
  /* nouvelle mélodie pour chaque salle */
  function theme(ch, seed) {
    let s = seed * 7 + 13 | 0; const r = () => (s = Math.imul(s ^ s >>> 13, 0x5bd1e995) + 0x3779b9 | 0, (s >>> 8 & 65535) / 65536); sc = SCALES[ch]; key = sc[0]; let d = 5;
    for (let i = 0; i < 64; i++) { mel[i] = -99; const strong = i % 8 === 0, p = strong ? .85 : i % 4 === 0 ? .5 : i % 2 === 0 ? .38 : .05; if (r() < p) { d += (r() * 5 | 0) - 2; if (d < 2) d = 4; if (d > 10) d = 8; if (strong && r() < .5) d = 5 + BARS[i >> 4] % 5; mel[i] = d; } }
    for (let i = 0; i < 16; i++) if (r() < .6) mel[32 + i] = mel[i]; last = -1;
  }
  const INS = ['kal', 'koto', 'bowl', 'kal', 'koto', 'kal'], OCT = [0, 0, -12, 12, 12, 0], VOL = [.34, .24, .22, .15, .13, .12];
  function tick(pos, len, n, hot, boss) {                     // pos et len en pas de simulation
    if (!ac || ac.state !== 'running' || !sc) return; const now = ac.currentTime, st = 600 / 64, total = len / st | 0; let s = Math.floor(pos / st) + 1; if (last > s + 2) last = -1;
    for (; s < total + 1; s++) { const dt = (s * st - pos) / 60; if (dt > .11) break; if (s <= last && last - s < 8) continue; last = s; note(s % total, now + Math.max(0, dt), n, hot, boss); }
    if (s >= total) last = -1 + (s - total);
  }
  function note(s, at, n, hot, boss) {
    const b = s >> 4, q = s & 15, root = key + deg(sc[1], BARS[b]) - (BARS[b] > 2 ? 12 : 0);
    if (q === 0) { for (let i = 0; i < 3; i++) pad[i].frequency.setTargetAtTime(130.8 * Math.pow(2, (key + deg(sc[1], BARS[b] + i * 2) - 12) / 12), at, .12); padG.gain.setTargetAtTime(.5 + .12 * Math.min(3, n), at, .3); }
    if (q === 0 || q === 10) play('drum', 0, q ? .32 : .5, 0, at); if (q === 4 || q === 12) play('tick', -5, .2, 1, at);
    if (n > 0 && (q === 0 || q === 6 || q === 11)) play('bass', root, q ? .34 : .5, 0, at);
    if ((hot || boss) && q % 2 === 1) play('tick', 7, .07, 0, at); if (boss && (q === 6 || q === 7 || q === 14)) play('drum', 5, .34, 0, at); if (n > 3 && q % 4 === 2) play('tick', 2, .16, 0, at);
    for (let k = 0; k <= n && k < 6; k++) { const m = mel[(s - k * 8 + 64) & 63]; if (m > -90) play(INS[k], key + deg(sc[1], m) - 12 + OCT[k] + (INS[k] === 'koto' ? 3.2 : 0), VOL[k], 1, at); }
  }
  return {
    init, play, few, theme, tick, get key() { return key; }, up: (n, i) => play(n, key + deg(sc ? sc[1] : SCALES[0][1], i), .4, 1),
    hush() { if (padG) padG.gain.setTargetAtTime(.0001, ac.currentTime, .4); last = -1; },
    set(v) { on = v; if (ac) master.gain.setTargetAtTime(v ? .85 : 0, ac.currentTime, .05); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  };
})();
