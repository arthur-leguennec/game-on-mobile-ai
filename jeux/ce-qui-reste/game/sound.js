'use strict';
/* Ce qui reste - sons synthétisés. La valse de Suzanne : les notes oubliées reviennent à mesure que la maison se rallume. */
const Snd = (() => {
  let ac, master, room, wet, on = true, buf = {}, next = 0, step = 0, voices = 0, rain, rainG, prog = .3, mode = 'maison';
  const T = Math.PI * 2, S = Math.sin, E = Math.exp, R = () => Math.random() * 2 - 1;
  const MEL = [[76, 0, 2, 81, 2, 2, 84, 4, 2], [83, 0, 1, 84, 1, 1, 83, 2, 1, 81, 3, 1, 76, 4, 2], [80, 0, 2, 83, 2, 2, 86, 4, 2], [84, 0, 1, 83, 1, 1, 80, 2, 1, 77, 3, 1, 76, 4, 2], [76, 0, 2, 80, 2, 2, 83, 4, 2], [86, 0, 1, 88, 1, 1, 86, 2, 1, 84, 3, 1, 83, 4, 2], [84, 0, 3, 83, 3, 1, 81, 4, 2], [81, 0, 6],
    [77, 0, 2, 81, 2, 2, 86, 4, 2], [88, 0, 1, 86, 1, 1, 84, 2, 1, 86, 3, 1, 81, 4, 2], [76, 0, 2, 81, 2, 2, 84, 4, 2], [86, 0, 1, 84, 1, 1, 83, 2, 1, 84, 3, 1, 81, 4, 2], [80, 0, 2, 83, 2, 2, 88, 4, 2], [86, 0, 1, 84, 1, 1, 83, 2, 1, 81, 3, 1, 80, 4, 2], [81, 0, 3, 84, 3, 1, 88, 4, 2], [93, 0, 5]];
  const AM = [45, 60, 64, 69], E7 = [40, 59, 62, 68], DM = [38, 57, 62, 65], CH = [AM, AM, E7, E7, E7, E7, AM, AM, DM, DM, AM, AM, E7, E7, AM, AM];
  /* seuil fixe par note : toujours les mêmes trous */
  const HOLE = MEL.map((b, i) => b.map((_, j) => ((i * 7 + j * 13 + 5) * 37 % 101) / 101));
  /* arrangement par lieu : durée d'une croche, transposition, instrument, accompagnement */
  const ARR = { maison: [.27, 0, 'feutre', .5], cuisine: [.23, 3, 'feutre', .7], ecluse: [.25, 5, 'boite', .35], ecluse2: [.28, 5, 'boite', .3], bal: [.185, 0, 'accordeon', 1], noel: [.26, -2, 'boite', .5], atelier: [.27, 1, 'feutre', .5], quai: [.30, -4, 'accordeon', .3], tournee: [.20, 2, 'siffle', .8], panne: [.36, -5, 'feutre', .12], grenier: [.27, -1, 'boite', .3], lettres: [.29, 3, 'feutre', .3], octobre: [.30, -3, 'feutre', .4], reste: [.28, 0, 'feutre', .5] };
  function make(sec, fn) { const r = 24000, b = ac.createBuffer(1, sec * r | 0, r), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / r, i / d.length); return b; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = on ? .75 : 0; const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination);
    room = ac.createGain(); wet = ac.createDelay(1); wet.delayTime.value = .11; const fb = ac.createGain(), lp = ac.createBiquadFilter(), wg = ac.createGain(); fb.gain.value = .55; lp.frequency.value = 1700; wg.gain.value = .35; room.connect(wet); wet.connect(lp); lp.connect(fb); fb.connect(wet); lp.connect(wg); wg.connect(master);
    let a = 0, b = 0; const f = 440;
    const J = [
      ['feutre', 1.8, t => (S(T * f * t) * E(-t * 2.6) + .35 * S(T * f * 2.001 * t) * E(-t * 5) + .12 * S(T * f * 3.01 * t) * E(-t * 9) + R() * .05 * E(-t * 90)) * .42 * Math.min(1, t * 160)],
      ['boite', 1.6, t => (S(T * f * t) * E(-t * 3) + .4 * S(T * f * 2.76 * t) * E(-t * 8) + .2 * S(T * f * 5.4 * t) * E(-t * 16)) * .36 * Math.min(1, t * 500)],
      ['accordeon', 1.3, (t, k) => { let s = 0; for (const d of [1, 1.006, .5]) for (let h = 1; h < 7; h++) s += S(T * f * d * h * t) / h * (h % 2 ? 1 : .55); return s * .10 * Math.min(1, t * 24) * Math.min(1, (1 - k) * 5) * (1 + .1 * S(t * 34)); }],
      ['siffle', .9, (t, k) => (S(T * f * t + .3 * S(t * 36)) + R() * .06) * .25 * Math.min(1, t * 30) * Math.min(1, (1 - k) * 4)],
      ['pose', .25, t => (S(T * (150 + 120 * E(-t * 40)) * t) * E(-t * 26) + R() * .22 * E(-t * 70)) * .7],
      ['prend', .16, t => (S(T * (340 + 900 * t) * t) * E(-t * 24)) * .3],
      ['papier', .4, (t, k) => (a += (R() - a) * .6) * S(k * 3.14) * (.5 + .5 * S(t * 60)) * .5],
      ['cloche', 3, t => (S(T * 523 * t) * E(-t * 1.6) + .6 * S(T * 1254 * t) * E(-t * 2.6) + .4 * S(T * 311 * t) * E(-t * 1.2) + .25 * S(T * 2130 * t) * E(-t * 6)) * .34 * Math.min(1, t * 700)],
      ['souffle', 1.3, (t, k) => (b += (R() - b) * (.02 + .16 * S(k * 3.14))) * S(k * 3.14) * 1.2],
      ['non', .5, t => (S(T * 146 * t) + .5 * S(T * 155 * t)) * E(-t * 7) * .3],
      ['lumiere', 2.6, t => [0, 4, 7, 12, 16].reduce((s, n, i) => { const q = t - i * .09; return q > 0 ? s + S(T * 330 * 2 ** (n / 12) * q) * E(-q * 2) * .12 : s; }, 0)],
      ['train', 2.2, (t, k) => (S(T * 370 * t) + S(T * 466 * t) + .7 * S(T * 311 * t)) * .11 * S(Math.min(1, k * 1.3) * 3.14)],
    ];
    (function go() { const j = J.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 8); })();
    let l = 0; const nb = make(3, () => (l += (R() - l) * .35) * .8), s = ac.createBufferSource(); s.buffer = nb; s.loop = true; rainG = ac.createGain(); rainG.gain.value = 0; rain = s; s.connect(rainG); rainG.connect(master); s.start();
    next = ac.currentTime + .5;
  }
  function play(n, semi = 0, vol = 1, w = .3, at = 0) {
    if (!ac || !on || !buf[n] || voices > 24) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = 2 ** (semi / 12); g.gain.value = vol; s.connect(g); g.connect(master); if (w) g.connect(room);
    voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(at);
  }
  function tick() {
    if (!ac || ac.state !== 'running' || !buf.accordeon) return; const now = ac.currentTime, A = ARR[mode] || ARR.maison; if (next < now - .5) next = now + .1;
    while (next < now + .12) {
      const bar = Math.floor(step / 6), k = step % 6, cyc = bar % 24, tr = A[1];           // 16 mesures jouées, 8 de silence
      if (cyc < 16) {
        const m = MEL[cyc]; for (let i = 0; i < m.length; i += 3) if (m[i + 1] === k && HOLE[cyc][i] < prog) play(A[2], m[i] - 69 + tr, A[2] === 'accordeon' ? .5 : .5, .4, next);
        if (k % 2 === 0) { const c = CH[cyc]; if (k === 0) play('feutre', c[0] - 69 + tr + 12, .42 * A[3], .2, next); else if (A[3] > .25) for (let i = 1; i < 4; i++) play('feutre', c[i] - 69 + tr, .13 * A[3], .2, next + i * .008); }
      } else if (k === 0 && cyc % 4 === 0) play('feutre', AM[0] - 69 + tr + 12, .2 * A[3], .4, next);
      step++; next += A[0] * (1 + .03 * S(step * .7));
    }
  }
  return { init, play, tick,
    lieu(m, p) { mode = m; prog = p; step = 0; if (ac) next = ac.currentTime + .6; },
    pluie(v) { if (ac) rainG.gain.setTargetAtTime(v * .16, ac.currentTime, .3); },
    set(v) { on = v; if (ac) master.gain.setTargetAtTime(v ? .75 : 0, ac.currentTime, .05); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); } };
})();
