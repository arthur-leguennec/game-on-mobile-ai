'use strict';
/* Le Souffleur - une valse pour harmonica de verre. Tout est synthétisé une fois au premier toucher, puis rejoué ; le souffle et le chant du verre suivent la pièce en direct. */
const Snd = (() => {
  let ac, master, echo, buf = {}, on = true, voices = 0, mood = 'home', step = 0, next = 0, br, brF, fire, fireF, sing, singG, hum, humG, endk = 0, late = 0;
  const RATE = 24000, S = Math.sin, T = Math.PI * 2, X = Math.exp, R = () => Math.random() * 2 - 1;
  function make(sec, fn) { const b = ac.createBuffer(1, sec * RATE | 0, RATE), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / RATE, i / d.length); return b; }
  const ping = (f, t, d) => (S(T * f * t) * X(-t * d) + .45 * S(T * f * 2.32 * t) * X(-t * d * 1.7) + .28 * S(T * f * 4.25 * t) * X(-t * d * 2.6) + .14 * S(T * f * 6.63 * t) * X(-t * d * 4));
  function loop(sec, fn) { const b = make(sec, fn), d = b.getChannelData(0), m = 5000; for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[d.length - m + i] * (1 - k); } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = sec - m / RATE; s.start(); return s; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = on ? .85 : 0; const co = ac.createDynamicsCompressor(); master.connect(co); co.connect(ac.destination);
    echo = ac.createDelay(1); echo.delayTime.value = .29; const fb = ac.createGain(), lp = ac.createBiquadFilter(), eg = ac.createGain(); fb.gain.value = .46; lp.frequency.value = 3200; eg.gain.value = .42; echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(eg); eg.connect(master);
    let a = 0, b = 0, c = 0, sh = Array.from({ length: 26 }, () => [Math.random() * .5, 1400 + Math.random() * 5200, 6 + Math.random() * 14]);
    const jobs = [
      ['verre', 2.6, (t, k) => { const v = 1 + .0022 * S(T * 5.1 * t), e = Math.min(1, t * 5) * Math.min(1, (1 - k) * 3.2); return (S(T * 293.66 * t * v) + .30 * S(T * 587.6 * t * v) + .10 * S(T * 882 * t) + .03 * R() * X(-t * 6)) * e * .30; }],
      ['ping', 1.5, t => ping(293.66, t, 4.2) * .30 * Math.min(1, t * 700)], ['bell', 2, t => ping(440, t, 2.6) * .32 * Math.min(1, t * 700)],
      ['bass', 1, t => (S(T * 73.4 * t + .7 * S(T * 146.8 * t) * X(-t * 8)) * X(-t * 4.2)) * .62 * Math.min(1, t * 160)],
      ['crack', .4, t => (ping(2100, t, 22) * .5 + R() * X(-t * 90) * .7) * .8], ['tick', .12, t => ping(1500, t, 60) * .5],
      ['smash', 1.3, t => { let s = R() * X(-t * 26) * .7; for (const [d, f, q] of sh) if (t > d * .5) s += S(T * f * t) * X(-(t - d * .5) * q) * .12; return s * .8; }],
      ['plop', .7, t => (S(T * (90 + 260 * X(-t * 16)) * t) * X(-t * 7)) * .8], ['pop', .2, (t, k) => S(T * (300 + 900 * k) * t) * X(-t * 18) * .7], ['thud', .5, t => (S(T * (62 + 80 * X(-t * 24)) * t) * X(-t * 9) + R() * .2 * X(-t * 40)) * .8],
      ['whoosh', 1, (t, k) => (a += (R() - a) * (.05 + .2 * S(k * 3.14))) * S(k * 3.14) * 1.1], ['gather', .9, (t, k) => ((b += (R() - b) * .06) * 1.4 + .3 * S(T * (110 + 60 * k) * t)) * S(k * 3.14) * .6], ['hush', .55, (t, k) => { const w = R(); c += (w - c) * .5; return (w - c) * S(k * 3.14) * .7; }],
      ['meow', .6, (t, k) => { const f = 520 + 260 * S(k * 2.6) - 120 * k, p = t * f; return ((p % 1) * .5 + S(T * p) - .3) * S(k * 3.14) * .22; }],
    ];
    (function go() { const j = jobs.shift(); if (!j) return; buf[j[0]] = make(j[1], j[2]); setTimeout(go, 0); })();
    // boucles : souffle, feu, chant du verre
    br = ac.createGain(); br.gain.value = 0; brF = ac.createBiquadFilter(); brF.type = 'bandpass'; brF.Q.value = 1.6; brF.frequency.value = 500; loop(2, R).connect(brF); brF.connect(br); br.connect(master);
    let l = 0, p = 0; fire = ac.createGain(); fire.gain.value = .10; fireF = ac.createBiquadFilter(); fireF.type = 'lowpass'; fireF.frequency.value = 900; loop(5, () => { l += (R() - l) * .035; if (Math.random() < .0006) p = .7 + Math.random() * .7; p *= .985; return l * 1.7 + p * R(); }).connect(fireF); fireF.connect(fire); fire.connect(master);
    sing = ac.createOscillator(); singG = ac.createGain(); singG.gain.value = 0; sing.connect(singG); singG.connect(master); singG.connect(echo); sing.start(); hum = ac.createOscillator(); humG = ac.createGain(); hum.type = 'triangle'; humG.gain.value = 0; hum.connect(humG); humG.connect(master); hum.start();
    next = ac.currentTime + .4; timer = setInterval(tick, 60);
  }
  let timer = 0;
  function play(name, semi = 0, vol = 1, wet = 0, at = 0) { if (!ac || !on || !buf[name] || voices > 26) return; const s = ac.createBufferSource(), q = ac.createGain(); s.buffer = buf[name]; s.playbackRate.value = Math.pow(2, semi / 12); q.gain.value = vol; s.connect(q); q.connect(master); if (wet) q.connect(echo); voices++; s.onended = () => { voices--; q.disconnect(); }; s.start(at); }
  /* valse : accords (basse, tierce, quinte) et mélodies en demi-tons depuis ré ; '.' = tenue */
  const CH = [[0, 3, 7], [0, 3, 7], [5, 8, 12], [0, 3, 7], [-4, 0, 3], [3, 7, 10], [-5, 2, 7], [-5, -1, 2]], CM = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [-5, -1, 2]], _ = null;
  const ME = [[12, _, 15, 19, _, _, 17, 15, 14, 15, _, _, 12, _, 14, 15, _, 19, 14, _, _, _, _, _], [19, _, 17, 15, _, 12, 17, _, 20, 19, _, _, 15, 14, 12, 10, _, 15, 14, _, 11, 14, _, _], [24, _, _, 22, _, 19, 20, _, 17, 19, _, _, 15, _, 19, 22, _, 19, 17, _, 14, 11, _, _], [12, 14, 15, 19, _, 15, 20, 19, 17, 15, _, 12, 8, 12, 15, 10, _, 14, 11, _, 14, 7, _, _]];
  const MO = { home: [.36, 0, .5, 0], play: [.255, 0, 1, 1], gel: [.27, 5, .8, 1], lune: [.32, -3, .7, 1], fete: [.215, 2, 1.1, 1], braise: [.24, -2, 1, 1], fin: [.46, -5, 0, 0], dawn: [.40, 0, .5, 2] };
  function tick() {
    if (!ac || ac.state !== 'running' || !on) return; const now = ac.currentTime; if (next < now - .5) next = now + .05; const m = MO[mood] || MO.play, maj = m[3] === 2;
    while (next < now + .18) {
      const bar = (step / 3 | 0) % 8, bt = step % 3, sec = (step / 24 | 0), c = maj ? CM[bar >> 1] : CH[bar], k = m[1], me = ME[(sec * 5 + (sec >> 2)) % 4][step % 24], rest = mood !== 'dawn' && sec % 4 === 3;
      if (m[2] > 0) { if (bt === 0) play('bass', c[0] + k, .52 * m[2], 0, next); else if (m[3] || bar % 2) { play('ping', c[1] + k, .13 * m[2], 1, next); play('ping', c[2] + k, .11 * m[2], 1, next + .012); } }
      if (me !== _ && !(rest && step % 2)) { let q = me; if (maj) q = [0, 2, 4, 7, 9][((me % 12) * 5 / 12 | 0)] + 12 * (me / 12 | 0); play('verre', q + k, rest ? .16 : .30, 1, next); if (mood === 'gel' || rest) play('ping', q + k + 12, .12, 1, next); }
      step++; next += m[0] * (1 - .16 * late);
    }
  }
  let lt = 0;
  return {
    init, play, mood(m) { if (m !== mood) { mood = m; if (m === 'fin' || m === 'dawn') step = 0; } if (br) { br.gain.setTargetAtTime(0, ac.currentTime, .1); singG.gain.setTargetAtTime(0, ac.currentTime, .1); humG.gain.setTargetAtTime(0, ac.currentTime, .1); fire.gain.setTargetAtTime(m === 'dawn' ? 0 : .1, ac.currentTime, .5); } },
    set(v) { on = v; if (ac) master.gain.setTargetAtTime(v ? .85 : 0, ac.currentTime, .05); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    tier(i) { for (let k = 0; k <= i + 1; k++) play('bell', [0, 3, 7, 12, 15, 19][k], .32, 1, ac ? ac.currentTime + k * .075 : 0); },
    born(sp, isNew) { const m = [[0, 7, 12], [0, 3, 7], [7, 3, 0], [12, 15, 19], [0, 5, 12], [-5, 0, 3], [7, 8, 7], [0, 10, 12], [-5, -2, 3], [0, 2, 3], [12, 19, 24], [-12, -5, 0], [3, 7, 15], [-12, 0, 6], [12, 14, 19], [0, 12, 24]][sp] || [0, 3, 7]; m.forEach((s, k) => play('verre', s + 12, .34, 1, ac ? ac.currentTime + .25 + k * .16 : 0)); if (isNew) m.forEach((s, k) => play('bell', s + 12, .25, 1, ac ? ac.currentTime + .9 + k * .11 : 0)); },
    open() { [0, 4, 7, 12, 16, 19, 24, 28].forEach((s, k) => play('verre', s, .4, 1, ac ? ac.currentTime + .5 + k * .34 : 0)); },
    /* souffle et chant du verre, 20 fois par seconde */
    live(g, n, inp, Sm) { if (!ac || ++lt % 5) return; const t = ac.currentTime, b = g.alive ? g.blow : 0; late = n.len - n.t < 22 && !n.end ? 1 : 0; br.gain.setTargetAtTime(b * .16, t, .05); brF.frequency.setTargetAtTime(900 - Math.min(620, g.area * 85), t, .1); hum.frequency.setTargetAtTime(196 / (1 + g.area * .11), t, .08); humG.gain.setTargetAtTime(b * .05, t, .06); const th = n.end ? n.endk : g.alive ? Math.max(0, g.thin / Sm.P.lim - .72) * 1.2 : 0; sing.frequency.setTargetAtTime(1174 * (1 + .5 * (n.end ? n.endk : g.dan)), t, .07); singG.gain.setTargetAtTime(b * Math.min(.05, th * .05 + g.dan * .045), t, .06); fire.gain.setTargetAtTime(n.end ? .1 * (1 - n.endk) : g.fire ? .34 : .1, t, .1); fireF.frequency.setTargetAtTime(g.fire ? 2400 : 900, t, .1); },
  };
})();
