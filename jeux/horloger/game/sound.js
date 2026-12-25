'use strict';
/* L'Horloger des Morts - sons synthetises une fois au demarrage. Celesta, harmonium et tic-tac : une valse lente en mineur.
   Chaque rouage a sa note : la machine joue sa propre melodie. */
const Snd = (() => {
  let ac, out, wet, mus, buf = {}, on = true, voices = 0, step = 0, next = 0, pad = [], pf, mood = 0, busy = 0;
  const DOR = [0, 2, 3, 5, 7, 9, 10];                              // mode dorien : melancolique, pas triste
  const deg = i => DOR[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7);
  const CH = [[0, 2, 4], [3, 5, 7], [-1, 1, 3], [2, 4, 6], [0, 2, 4], [5, 7, 9], [-3, -1, 1], [-2, 1, 4]];
  function make(sec, fn) { const r = 22050, b = ac.createBuffer(1, sec * r | 0, r), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / r, i / d.length); return b; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = on ? .85 : 0; const co = ac.createDynamicsCompressor(); out.connect(co); co.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = .8; mus.connect(out);
    wet = ac.createDelay(1); wet.delayTime.value = .29; const fb = ac.createGain(), lp = ac.createBiquadFilter(), eg = ac.createGain(); fb.gain.value = .45; lp.frequency.value = 2600; eg.gain.value = .42; wet.connect(lp); lp.connect(fb); fb.connect(wet); lp.connect(eg); eg.connect(out);
    const S = Math.sin, T = Math.PI * 2, X = Math.exp, R = () => Math.random() * 2 - 1; let n1 = 0, n2 = 0, n3 = 0;
    const m = (f, t, d, a) => S(T * f * t) * X(-t * d) * a;
    const jobs = [
      ['cel', 1.8, t => (m(440, t, 2.6, .5) + m(1760, t, 7, .16) + m(3300, t, 18, .10)) * Math.min(1, t * 500) * .6],        // celesta
      ['low', 1.6, t => (m(220, t, 3.4, .55) + m(441, t, 5, .22) + m(1100, t, 14, .08)) * Math.min(1, t * 400) * .6],          // passe : plus sourd
      ['tic', .07, t => (R() * X(-t * 190) * .5 + m(2900, t, 120, .35) + m(5200, t, 160, .2)) * .8],
      ['tac', .08, t => (R() * X(-t * 150) * .45 + m(1900, t, 90, .4)) * .8],
      ['clac', .16, t => R() * X(-t * 90) * .55 + m(700, t, 40, .5) + m(180, t, 26, .5)],                                      // rouage pose
      ['cran', .11, t => (R() * X(-t * 120) * .5 + m(1200, t, 70, .35) + m(260, t, 40, .4)) * .9],                            // cran de la cle
      ['bell', 3.2, t => (m(523, t, 1.3, .4) + m(1046 * 1.003, t, 2, .22) + m(1570, t, 3, .18) + m(2830, t, 5, .1) + m(262, t, 1, .22)) * Math.min(1, t * 300) * .8],
      ['glass', .9, t => { let s = 0; for (let i = 0; i < 7; i++) { const a = t - i * .035; if (a > 0) s += m(2300 + i * 731 % 2900, a, 16 + i * 3, .16); } return s + R() * X(-t * 40) * .3; }],
      ['boom', 1.2, t => S(T * (46 + 80 * X(-t * 16)) * t) * X(-t * 4.5) * .9 + R() * X(-t * 26) * .14],
      ['sigh', 2.4, (t, k) => { n1 += (R() - n1) * (.03 + .12 * S(k * 3.14)); return n1 * S(k * 3.14) ** 2 * 1.5; }],
      ['paper', .28, (t, k) => { n2 += (R() - n2) * .55; return n2 * S(k * 3.14) * (.5 + .5 * S(t * 130)) * .3; }],
      ['jam', .4, t => (S(T * 92 * t) > 0 ? .16 : -.16) * X(-t * 9) + R() * X(-t * 30) * .3],
      ['door', .9, t => m(1318, t, 5, .3) + (t > .16 ? m(1046, t - .16, 4.5, .3) : 0)],
      ['full', 2.8, t => { let s = 0; for (let i = 0; i < 8; i++) { const a = t - i * .085; if (a > 0) s += m(220 * 2 ** (deg(i * 2) / 12), a, 1.9, .15) + m(880 * 2 ** (deg(i * 2) / 12), a, 6, .04); } return s; }],
    ];
    (function go() { const j = jobs.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 0); })();
    pf = ac.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 900; const pg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 4.6; lg.gain.value = .10; lfo.connect(lg); pg.gain.value = .5; lg.connect(pg.gain); lfo.start(); pf.connect(pg); pg.connect(mus);
    for (let i = 0; i < 4; i++) { const o = ac.createOscillator(), g = ac.createGain(); o.type = i < 3 ? 'sawtooth' : 'triangle'; g.gain.value = i < 3 ? .016 : .06; o.detune.value = (i - 1) * 6; o.frequency.value = 146.8; o.connect(g); g.connect(pf); o.start(); pad.push(o); }
    next = ac.currentTime + .4;
  }
  function play(n, semi = 0, vol = 1, w = 0, at = 0, bus) {
    if (!ac || !on || !buf[n] || voices > 26) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = 2 ** (semi / 12); g.gain.value = vol; s.connect(g); g.connect(bus || out); if (w) g.connect(wet); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at);
  }
  /* note d'un rouage : rang dans le train -> degre ; present = celesta, passe = grave */
  const gear = (d, side, v) => play(side > 0 ? 'cel' : 'low', deg(d * 2 % 15) + (side > 0 ? 5 : 5), v, 1);
  let mel = 6;
  function tick() {
    if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (next < now - .5) next = now + .05;
    while (next < now + .16) {
      const b = step % 6, bar = (step / 6 | 0) % 32, c = CH[(bar >> 1) % 8], q = mood === 2 ? .36 : .42, key = mood === 2 ? 7 : mood === 1 ? 5 : 2;
      if (b === 0 && !(bar & 1)) pad.forEach((o, i) => o.frequency.setTargetAtTime(110 * 2 ** ((deg(c[i % 3]) + key + (i === 3 ? -12 : 0)) / 12), next, .5));
      if (!busy) {
        if (b === 0) play('low', deg(c[0]) + key - 12, .34, 0, next, mus); else if (b === 2 || b === 4) { play('low', deg(c[1]) + key, .13, 0, next, mus); play('low', deg(c[2]) + key, .13, 0, next, mus); }
        if (bar % 8 > 1 && Math.random() < (b % 2 ? .20 : .52)) { mel += (Math.random() * 5 | 0) - 2; if (mel < 3) mel = 5; if (mel > 13) mel = 10; if (b === 0) mel = c[Math.random() * 3 | 0] + 7; play('cel', deg(mel) + key - 5, .13 + .07 * Math.random(), 1, next, mus); }
        if (mood !== 2 && !(b & 1)) play(b ? 'tac' : 'tic', b * -1, .045, 0, next, mus);
      }
      step++; next += q;
    }
  }
  return { init, play, gear, tick, mood: m => { mood = m; }, busy: b => { busy = b; if (ac) mus.gain.setTargetAtTime(b ? .28 : .8, ac.currentTime, .3); }, set: v => { on = v; if (ac) out.gain.setTargetAtTime(v ? .85 : 0, ac.currentTime, .05); }, pause: p => { if (ac) p ? ac.suspend() : ac.resume(); } };
})();
