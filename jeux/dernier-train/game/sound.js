'use strict';
/* Tous les sons sont synthetises au demarrage. Musique : valse lente en re mineur, rythmee par les roues ;
   les artistes a bord ajoutent leur instrument. */
const Snd = (() => {
  let ac, out, echo, wind, windG, buf = {}, on = true, voices = 0, next = 0, st = 0, on2 = false;
  const S = Math.sin, E = Math.exp, T = Math.PI * 2, R = () => Math.random() * 2 - 1, saw = x => 2 * (x - Math.floor(x + .5));
  const make = (sec, fn) => { const r = 22050, b = ac.createBuffer(1, sec * r | 0, r), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / r, i / d.length); return b; };
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = on ? .85 : 0; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
    echo = ac.createDelay(1); echo.delayTime.value = .28; const fb = ac.createGain(), lp = ac.createBiquadFilter(), eg = ac.createGain(); fb.gain.value = .34; lp.frequency.value = 1700; eg.gain.value = .45; echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(eg); eg.connect(out);
    let a = 0, b = 0, c = 0; const D = 146.83;
    const jobs = [
      ['reed', 1.5, (t, k) => { const v = 1 + .006 * S(T * 5.2 * t); let s = 0; for (const d of [.997, 1.004]) { const p = D * 2 * d * v * t; s += saw(p) * .5 + S(T * p * 2) * .22 + S(T * p * 3) * .16; } a += (s - a) * .34; return a * .26 * Math.min(1, t * 18) * Math.min(1, (1 - k) * 5); }],
      ['bass', 1.1, t => (S(T * D / 2 * t + .8 * S(T * D * t) * E(-t * 9)) + .3 * S(T * D * t) * E(-t * 6)) * E(-t * 3.2) * .6 * Math.min(1, t * 200)],
      ['vibe', 2.2, t => (S(T * D * 2 * t) * E(-t * 2) + .28 * S(T * D * 8 * t) * E(-t * 7)) * (1 + .22 * S(T * 5.5 * t)) * .34 * Math.min(1, t * 400)],
      ['pno', 1.4, t => (S(T * D * 2 * t) + .5 * S(T * D * 4.01 * t) * E(-t * 3) + .25 * S(T * D * 6.02 * t) * E(-t * 5)) * E(-t * 3) * .3 * Math.min(1, t * 500)],
      ['horn', 1.6, (t, k) => { const f = D * t; b += ((S(T * f) + .6 * S(T * 2 * f) + .35 * S(T * 3 * f)) - b) * .4; return b * .3 * Math.min(1, t * 8) * Math.min(1, (1 - k) * 4); }],
      ['clac', .12, t => (R() * .5 * E(-t * 60) + S(T * 170 * t) * E(-t * 45)) * .7], ['brush', .16, t => R() * E(-t * 26) * .3],
      ['coal', .5, t => (c += (R() - c) * .35) * E(-t * 8) * (t < .06 || (t > .12 && t < .3) ? 1.1 : .35)], ['fwoo', .8, (t, k) => (c += (R() - c) * (.05 + .1 * S(k * 3.1))) * S(k * 3.14) * 2],
      ['pop', .13, t => S(T * (520 + 900 * t * 6) * t) * E(-t * 30) * .5], ['tick', .05, t => S(T * 1400 * t) * E(-t * 90) * .4], ['no', .25, t => saw(110 * t) * E(-t * 14) * .3],
      ['whis', 1.5, (t, k) => { const g = Math.min(1, t * 12) * Math.min(1, (1 - k) * 4), f = 1 - .05 * E(-t * 9); return (S(T * 587 * f * t) + S(T * 698.5 * f * t) + S(T * 880 * f * t) + R() * .35) * .13 * g; }],
      ['bell', 1.8, t => (S(T * 1174 * t) + .6 * S(T * 2790 * t) * E(-t * 4)) * E(-t * 2.6) * .25], ['crack', .7, t => R() * (E(-t * 40) + .7 * E(-Math.max(0, t - .09) * 26) * (t > .09)) * .6],
      ['erase', 1.6, (t, k) => R() * S(k * 3.14) * (.35 + .3 * S(T * 9 * t)) * .5], ['warm', 1.6, t => { let s = 0; [0, 3, 7, 12].forEach((n, i) => { const q = t - i * .08; if (q > 0) s += S(T * D * 2 * 2 ** (n / 12) * q) * E(-q * 2.4); }); return s * .2; }],
      ['bad', 1, t => (S(T * 98 * t) + S(T * 103.8 * t)) * E(-t * 3) * .4],
    ];
    (function go() { const j = jobs.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 0); })();
    let l = 0; const nb = make(3, () => (l += (R() - l) * .05) * 1.7), d = nb.getChannelData(0), m = 5000; for (let i = 0; i < m; i++) d[i] = d[i] * i / m + d[d.length - m + i] * (1 - i / m);
    const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopEnd = 3 - m / 22050; wind = ac.createBiquadFilter(); wind.type = 'bandpass'; wind.frequency.value = 300; windG = ac.createGain(); windG.gain.value = .1; s.connect(wind); wind.connect(windG); windG.connect(out); s.start(); next = ac.currentTime + .2;
  }
  function play(n, semi = 0, vol = 1, wet = 0, at = 0) {
    if (!ac || !on || !buf[n] || voices > 26) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = 2 ** (semi / 12); g.gain.value = vol; s.connect(g); g.connect(out); if (wet) g.connect(echo); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at);
  }
  /* grille : Dm Gm A7 Dm | F C A7 Dm ; mesure a trois temps, une croche = un pas */
  const CH = [[0, 3, 7], [5, 8, 12], [-5, -1, 2], [0, 3, 7], [3, 7, 10], [-2, 2, 5], [-5, -1, 4], [0, 3, 7]], SC = [0, 2, 3, 5, 7, 8, 11, 12, 14, 15];
  let mel = 4, KEY = { mer: 0, foret: -2, hauts: 3, ville: 0 };
  /* m : { v vitesse, w danger, run en route, acc, pia, cor, vio, h biome } */
  function tick(m) {
    if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (next < now - .4) next = now;
    while (next < now + .14) {
      const b = st % 6, bar = (st / 6 | 0) % 8, c = CH[bar], k = KEY[m.h] || 0, dgr = m.w > -.2, q = m.run ? 1 : .6;
      if (m.run) { if (b === 0 || b === 1) play('clac', b ? -3 : 0, .2 + .1 * m.v, 0, next); if (b === 3) play('brush', 0, .3, 0, next); }
      if (b === 0) play('bass', c[0] + k, .5 * q, 0, next); if (b === 2 || b === 4) { const n = m.pia ? 'pno' : 'vibe'; play(n, c[1] + k, .13 * q, 1, next); play(n, c[2] + k, .12 * q, 1, next); }
      if (b % 2 === 0 && Math.random() < (m.acc ? .62 : .3)) { mel += (Math.random() * 5 | 0) - 2; mel = mel < 0 ? 2 : mel > 9 ? 6 : mel; const n = b === 0 ? c[Math.random() * 3 | 0] : SC[mel]; play(m.acc ? 'reed' : m.cor && bar % 2 ? 'horn' : 'vibe', n + k, m.acc ? .3 : .22, 1, next); }
      if (dgr && b % 2 === 0) play('bass', (b === 2 ? 1 : 0) - 12 + k, .45, 0, next);
      st++; next += (m.run ? .245 - .05 * m.v : .27) * (dgr ? .9 : 1);
    }
    if (st % 3 === 0) { windG.gain.setTargetAtTime((m.run ? .07 + .05 * m.v : .04) + Math.max(0, m.w + 1) * .07, now, .4); wind.frequency.setTargetAtTime(260 + 240 * m.v + Math.max(0, m.w + 1) * 500, now, .4); }
  }
  return { init, play, tick, set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .85 : 0, ac.currentTime, .05); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); } };
})();
