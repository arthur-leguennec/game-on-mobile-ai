'use strict';
/* Archipel Intérieur - la musique est l'archipel : chaque émotion vive est un instrument, plus fort quand elle est intense.
   Tous les timbres sont calculés une fois, puis rejoués. */
const Snd = (() => {
  let ac, out, rev, buf = {}, on = true, step = 0, next = 0, voices = 0, lv = new Float32Array(10), quiet = 0, sea = 0;
  // une couleur harmonique par saison : gammes en demi-tons, fondamentale, tempo (durée d'une croche)
  const SE = [[[0, 2, 4, 6, 7, 9, 11], 50, .27], [[0, 2, 3, 5, 7, 9, 10], 48, .30], [[0, 2, 3, 5, 7, 8, 10], 45, .34], [[0, 2, 4, 5, 7, 9, 10], 43, .33], [[0, 2, 4, 5, 7, 9, 11], 52, .245]];
  const CH = [0, 5, 3, 4, 0, 2, 3, 4];
  const deg = (s, d) => { const g = SE[s][0]; return SE[s][1] + g[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7); };
  /* les timbres sont calculés dès l'accueil, par tranches de 3 ms : aucune image n'attend le son */
  const raw = {}, SR = 22050;
  function toBuf(n) { if (!ac || buf[n]) return; const b = ac.createBuffer(1, raw[n].length, SR); b.getChannelData(0).set(raw[n]); buf[n] = b; }
  (() => {
    const S = Math.sin, T = 6.28318, E = Math.exp, R = () => Math.random() * 2 - 1, A = 220; let a = 0, b = 0, w = 0;
    const J = [                                            // tous accordés sur la 220 Hz (note 57)
      ['marimba', 1.1, t => (S(T * A * t) * E(-t * 6) + .35 * S(T * A * 3.93 * t) * E(-t * 22) + .12 * R() * E(-t * 180)) * .5 * Math.min(1, t * 900)],
      ['bois', .35, t => (S(T * A * 2.1 * t) * E(-t * 34) + .5 * R() * E(-t * 120)) * .5],
      ['corde', 2.6, (t, k) => { let s = 0; for (let h = 1; h < 7; h++) s += S(T * A * h * t + .4 * S(T * 5 * t) * h * .06) / h / (1 + h * .3); return s * .22 * Math.min(1, t * 5) * (1 - k) ** 1.2; }],
      ['piano', 2.4, t => { let s = 0; for (let h = 1; h < 6; h++) s += S(T * A * h * (1 + .0004 * h * h) * t) * E(-t * (1.6 + h * 1.3)) / (h * h * .7 + .3); return s * .3 * Math.min(1, t * 500); }],
      ['verre', 1.8, (t, k) => S(T * A * 2 * t + .7 * S(T * A * 2.01 * t)) * .14 * (.6 + .4 * S(T * 7 * t)) * S(k * 3.14)],
      ['tambour', .7, t => (S(T * (52 + 70 * E(-t * 26)) * t) * E(-t * 7) + .15 * R() * E(-t * 60)) * .9],
      ['cor', 1.6, (t, k) => { let s = 0; for (let h = 1; h < 6; h++) s += S(T * A * h * t) * E(-h * .5 * (1.2 - Math.min(1, t * 6))) / h; return s * .2 * Math.min(1, t * 9) * (1 - k); }],
      ['flute', 1.2, (t, k) => (S(T * A * 2 * t + .15 * S(T * 5.2 * t)) + .06 * R()) * .22 * Math.min(1, t * 14) * (1 - k)],
      ['harpe', 1.8, t => (S(T * A * t) + .5 * S(T * A * 2 * t) * E(-t * 3) + .25 * S(T * A * 3 * t) * E(-t * 6)) * E(-t * 3) * .3 * Math.min(1, t * 700)],
      ['feu', .9, t => ((a += (R() - a) * .22), a * E(-t * 4) * 1.3 + (Math.random() < .004 ? R() : 0) * E(-t * 3))],
      ['eau', .8, (t, k) => ((b += (R() - b) * (.10 + .5 * k)), b * S(k * 3.14) * .8)],
      ['souffle', 1.1, (t, k) => ((w += (R() - w) * (.05 + .1 * S(k * 3.14))), w * S(k * 3.14) * 1.6)],
      ['papier', .22, t => R() * E(-t * 26) * .3], ['tic', .07, t => S(T * 900 * t) * E(-t * 90) * .4]];
    let q = 0, d = null, i = 0;
    (function go() { const t0 = performance.now(); while (q < J.length && performance.now() - t0 < 3) { const [n, sec, fn] = J[q]; if (!d) { d = new Float32Array(sec * SR | 0); i = 0; } const e = Math.min(d.length, i + 256); for (; i < e; i++) d[i] = fn(i / SR, i / d.length); if (i >= d.length) { raw[n] = d; d = null; q++; toBuf(n); } } if (q < J.length) setTimeout(go, 12); })();
  })();
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = on ? .75 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    rev = ac.createGain(); rev.gain.value = .5; for (const [t, g] of [[.17, .34], [.29, .28], [.43, .2]]) { const d = ac.createDelay(1), f = ac.createBiquadFilter(), k = ac.createGain(), z = ac.createGain(); d.delayTime.value = t; f.frequency.value = 1800; k.gain.value = g; z.gain.value = .5; rev.connect(d); d.connect(f); f.connect(k); k.connect(d); f.connect(z); z.connect(out); }
for (const n in raw) toBuf(n); next = ac.currentTime + .4;
  }
  function play(n, note = 57, vol = 1, wet = 0, at = 0) {
    if (!ac || !on || !buf[n] || voices > 24 || vol < .004) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = 2 ** ((note - 57) / 12); g.gain.value = vol; s.connect(g); g.connect(out); if (wet) g.connect(rev);
    voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at);
  }
  let mel = 9;
  function tick() {
    if (!ac || ac.state !== 'running' || !on) return; const now = ac.currentTime; if (next < now - .5) next = now + .05;
    while (next < now + .18) {
      const s = sea, b = step % 16, bar = step >> 4, c = CH[bar % 8], q = 1 - quiet * .6, D = i => deg(s, i), L = k => lv[k] * q, t = next, h = Math.random();
      if (b === 0) { play('corde', D(c) - 12, .34 * q, 1, t); play('corde', D(c + 4) - 12, .2 * q, 1, t); }
      if (b === 8) play('corde', D(c + 2), .13 * q, 1, t);
      if (L(0) > 0 && (b === 0 || b === 6 || b === 10 && L(0) > .5)) play('tambour', 57, .16 + .4 * L(0), 0, t);
      if (L(0) > .7 && b % 4 === 2) play('bois', 50, .16 * L(0), 0, t);
      if (L(1) > 0 && (b === 0 || b === 5 || b === 10) && h < .5 + L(1)) play('piano', D(c + [9, 7, 4][b / 5]), .12 + .2 * L(1), 1, t);
      if (L(2) > 0 && b === 4 + (bar % 3) * 2) play('verre', D(c + 6 + (bar % 2)), .10 + .24 * L(2), 1, t);
      if (L(3) > 0 && b % 2 === 0 && h < .35 + .5 * L(3)) play('marimba', D(c + [0, 2, 4, 7, 9, 7, 4, 2][b / 2]) + 12, .08 + .16 * L(3), 1, t);
      if (L(4) > 0 && (b === 0 || b === 3) && bar % 2 === 0) play('cor', D(c + (b ? 4 : 0)), .10 + .1 * L(4), 1, t);
      if (L(5) > 0 && b === 12) { play('flute', D(c + 4), .1, 1, t); play('flute', D(c + 7), .1, 1, t + SE[s][2]); }
      if (L(6) > 0 && (b === 14 || b === 15)) play('bois', b === 14 ? 57 : 62, .14, 1, t);
      if (L(7) > 0 && bar % 4 === 3 && b % 4 === 0) play('harpe', D(c + [4, 2, 1, 0][b / 4]) + 12, .16, 1, t);
      if (L(8) > 0 && b % 4 === 1 && h < .5) play('harpe', D(c + 7 + (h * 8 | 0)), .12, 1, t);
      if (L(9) > 0 && b === 8) { play('harpe', D(c), .16, 1, t); play('harpe', D(c + 2), .13, 1, t + .06); play('harpe', D(c + 4), .12, 1, t + .12); }
      if (b % 2 === 1 && h < .1) { mel += (Math.random() * 5 | 0) - 2; if (mel < 7 || mel > 15) mel = 11; play('piano', D(mel), .09, 1, t); }
      step++; next += SE[s][2] / 2 * (step % 2 ? 1.12 : .88);
    }
  }
  return {
    init, play, tick, note: d => deg(sea, d),
    mix(S, se) { sea = se; for (let k = 0; k < 10; k++) { const q = S && S.isl.find(q => q && q.k === k); lv[k] = q && q.i >= 3 ? Math.min(1, q.i / Sim.cap(q)) : 0; } },
    hush(v) { quiet = v; }, set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .75 : 0, ac.currentTime, .05); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); }
  };
})();
