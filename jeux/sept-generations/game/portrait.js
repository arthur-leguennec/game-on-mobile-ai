'use strict';
/* Portraits : les gènes choisissent les pièces, l'âge et l'époque font le reste. Chaque visage est composé une fois. */
/* dessins remis à plus tard : quelques millisecondes par image, ce qui se voit d'abord */
const Tard = (() => {
  let Q = [], on = 0; const go = () => {
    const t = performance.now(), H = innerHeight; Q = Q.filter(q => q.n < 3 || q.c.isConnected); let k = 0;
    do { let b = -1, bd = 1e9; for (let i = 0; i < Q.length; i++) { const q = Q[i]; q.n++; if (!q.c.isConnected) continue; const r = q.c.getBoundingClientRect(), d = r.bottom < 0 ? -r.bottom + 300 : r.top > H ? r.top - H + 100 : 0; if (d < bd) { bd = d; b = i; if (!d) break; } } if (b < 0 || (bd > 900 && k)) break; if (bd > 900) break; const q = Q.splice(b, 1)[0]; q.f(); k++; } while (performance.now() - t < 7 && Q.length);
    if (Q.length) k ? requestAnimationFrame(go) : setTimeout(go, 160); else on = 0;
  };
  return (c, f) => { Q.push({ c, f, n: 0 }); if (!on) { on = 1; setTimeout(go, 0); } };
})();
const Tete = (() => {
  const S = 260, SK = ['#efc6a4', '#e3b088', '#cf9a72', '#b57f5b'], HC = ['#33282a', '#533829', '#83542f', '#b98546', '#dcb872', '#a94f2c'], EC = ['#4b3020', '#5f84a0', '#5d7f4e', '#94703a'];
  const FOND = ['#e9dcc0', '#dfe0c6', '#ecd3b8', '#d9dcd8'], cache = new Map();
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tmp = mk(S, S), tc = tmp.getContext('2d', { willReadFrequently: true }), rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, k) => { a = rgb(a); b = rgb(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const cl = c => { const v = rgb(c).map(x => Math.min(255, x * 1.13 | 0)); return `rgb(${v})`; };
  /* pièce grise -> pièce teintée */
  function piece(g, n, col, o = {}) {
    const f = FP[n]; if (!f) return; const [x, y, w, h, dx, dy] = f, im = G.im.visages;
    if (!col) { g.globalAlpha = o.al ?? 1; g.drawImage(im, x, y, w, h, dx, dy + (o.y || 0), w, h); g.globalAlpha = 1; return; }
    tc.globalCompositeOperation = 'copy'; tc.drawImage(im, x, y, w, h, 0, 0, w, h); tc.globalCompositeOperation = 'source-atop'; tc.globalCompositeOperation = 'multiply'; tc.fillStyle = cl(col); tc.fillRect(0, 0, w, h);
    tc.globalCompositeOperation = 'destination-in'; tc.drawImage(im, x, y, w, h, 0, 0, w, h); tc.globalCompositeOperation = 'source-over';
    if (o.clip) { tc.globalCompositeOperation = 'destination-in'; tc.beginPath(); tc.moveTo(o.clip - dx - 7, 0); tc.lineTo(o.clip - dx + 9, 0); tc.lineTo(o.clip - dx + 22, h); tc.lineTo(o.clip - dx + 4, h); tc.fill(); tc.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = o.al ?? 1; g.drawImage(tmp, 0, 0, w, h, dx, dy + (o.y || 0), w, h); g.globalAlpha = 1;
  }
  function yeux(g, n, ec, sk) {                      // rouge = iris, vert = paupière
    const [x, y, w, h, dx, dy] = FP[n]; tc.clearRect(0, 0, w, h); tc.drawImage(G.im.visages, x, y, w, h, 0, 0, w, h); const d = tc.getImageData(0, 0, w, h), a = d.data, e = rgb(ec), s = rgb(sk);
    for (let i = 0; i < a.length; i += 4) { const R = a[i], V = a[i + 1], B = a[i + 2], r = Math.max(0, Math.min(1, (R - Math.max(V, B) * 1.35) / 70)), v = Math.max(0, Math.min(1, (V - Math.max(R, B) * 1.35) / 50)); for (let j = 0; j < 3; j++) { let c = a[i + j]; c = c * (1 - r) + r * e[j] * R / 190; c = c * (1 - v) + v * s[j] * V / 222; a[i + j] = c; } }
    tc.putImageData(d, 0, 0); g.drawImage(tmp, 0, 0, w, h, dx, dy, w, h);
  }
  const TENUE = { nous: '#a8383a', h0: '#3e737c', h1: '#6d5484', h2: '#b48c44', x: '#5b7a52' };
  /* d : {g, s, ha, age, gen, col, mort, id} */
  function dessine(d) {
    const c = mk(S, S), g = c.getContext('2d'), G0 = d.g, sk = SK[G0.sk], a = d.age, enf = a < 14, vieux = Math.max(0, Math.min(1, (a - 44) / 28)), hc = mix(HC[G0.hc], '#dcd8d0', vieux * .92), f = d.s === 'f', gen = d.gen;
    if (a >= 0) { g.save(); if (enf) { const k = a < 5 ? .74 : .82; g.translate(S * (1 - k) / 2, S * (1 - k)); g.scale(k, k); } }
    const hab = gen <= 3 ? (f ? 1 : 0) : gen <= 5 ? (f ? 3 : 2) : f ? 5 : (d.id % 2 ? 5 : 4);
    piece(g, 'tete' + (enf ? 1 : G0.hd), sk); piece(g, 'hab' + (enf && gen > 1 ? (f ? 1 : 0) : hab), TENUE[d.col] || TENUE.x);
    if (enf || a < 25) { for (const x of [92, 168]) { const q = g.createRadialGradient(x, 128, 0, x, 128, 20); q.addColorStop(0, 'rgba(214,96,76,.30)'); q.addColorStop(1, 'rgba(214,96,76,0)'); g.fillStyle = q; g.fillRect(x - 20, 108, 40, 40); } }
    if (G0.fr) { g.fillStyle = 'rgba(140,78,40,.42)'; for (let i = 0; i < 16; i++) { const s = i & 1 ? 1 : -1; g.beginPath(); g.arc(130 + s * (16 + (i * 7.3) % 26), 118 + (i * 5.1) % 15, 1.5, 0, 7); g.fill(); } }
    if (a >= 46) piece(g, 'rides0', '', { al: a > 60 ? .6 : .38 }); if (a >= 58) piece(g, 'rides1', '', { al: .5 });
    piece(g, 'bou' + G0.mo, f ? '#c4655c' : '#b96f5e'); if (d.mort) piece(g, 'ferme'); else yeux(g, 'oeil' + G0.ey, EC[G0.ec], sk); piece(g, 'nez' + G0.no, sk); piece(g, 'sour' + (enf || f && G0.br === 3 ? 2 : G0.br), mix(hc, '#3a2a22', .25));
    const bb = (d.ha * 5 + G0.no * 3 + d.id) % 7; if (!f && a > 23 && bb < 4 && !(gen >= 6 && bb === 2)) piece(g, 'barbe' + bb, hc);
    const hn = f ? 'hf' + (enf ? (d.ha & 1 ? 1 : 5) : a > 52 ? (d.ha & 1 ? 0 : 3) : d.ha) : 'hm' + (enf ? (d.ha & 1 ? 0 : 2) : a > 56 && d.ha % 3 === 0 ? 3 : d.ha); piece(g, hn, hc); if (G0.me) piece(g, hn, '#f4f0e8', { clip: 148, al: .8 });
    if (d.chap >= 0) piece(g, 'chap' + d.chap, d.chapc || '#6b5a48');
    g.restore(); return c;
  }
  /* personne de la famille */
  function de(p, y = ST.year, vif) {
    const a = Math.max(0, (p.d ? Math.min(p.d, y) : y) - p.b), mort = p.d && p.d <= y && !(vif && p.d === y) ? 1 : 0, col = p.sg ? 'nous' : p.h >= 0 ? 'h' + p.h : 'x', b = a < 5 ? 0 : a < 14 ? 1 : a < 25 ? 2 : a < 46 ? 3 : 4 + ((a - 46) / 7 | 0);
    return prend(`${p.i}|${b}|${mort}|${p.g.hd}${p.g.no}${p.n}`, { g: p.g, s: p.s, ha: p.ha, age: a, gen: Math.min(7, p.ge), col, mort, id: p.i });
  }
  const voisin = (c, h) => prend(`v${h}${c.n}${c.a}`, { g: c.g, s: c.s, ha: c.n.length % 6, age: c.a || 40, gen: ST.gen, col: 'h' + h, mort: 0, id: c.n.charCodeAt(1), chap: c.s === 'm' ? (ST.gen < 4 ? 0 : ST.gen < 7 ? 2 : -1) : ST.gen < 4 ? 1 : -1, chapc: ['#4a4a44', '#5b4a3c', '#7a6040'][h] });
  const promis = c => prend(`c${c.n}${c.b}`, { g: c.g, s: c.s, ha: c.ha, age: ST.year - c.b, gen: ST.gen, col: c.h >= 0 ? 'h' + c.h : 'x', mort: 0, id: c.b + 60 });
  function prend(k, d) {
    const N = 172, o = mk(N, N), g = o.getContext('2d'), z = N / S; o.className = 'tete'; g.fillStyle = FOND[(d.g.hd + d.g.ey) % 4]; g.fillRect(0, 0, N, N); if (d.mort) { g.fillStyle = 'rgba(80,60,60,.28)'; g.fillRect(0, 0, N, N); }
    const pose = c => { g.drawImage(c, 0, 0, N, N); if (d.mort) { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsl(0,18%,50%)'; g.fillRect(0, 0, N, N); } }, c = cache.get(k); if (c) pose(c);
    else Tard(o, () => { let c = cache.get(k); if (!c) { c = dessine(d); cache.set(k, c); if (cache.size > 80) cache.delete(cache.keys().next().value); } pose(c); }); return o;
  }
  return { de, voisin, promis, vide() { cache.clear(); } };
})();
/* vignettes de la chronique, dessinées avec les pièces de la vallée */
const Vign = (() => {
  const SOL = ['#b9c98a', '#c3c07a', '#d0a765', '#dde4ee'];
  const M = { arbre: [['feu1_', 4, .25, -.2, 1.2], ['feu0_', 4, -.25, -.45, 1.6]], coupe: [['souches', 0, 0, 0, 1]], eau: [['canal', 2, 0, 0, 1]], maison: [['village0_', 2, 0, 0, 1]], crue: [['village1_', 2, 0, .1, .9]], eboulement: [['eboulis', 0, 0, 0, 1]], terre: [['champ0_', 4, 0, 0, 1]], secheresse: [['champ1_', 4, 0, 0, 1]], bete: [['mouton', 0, -.15, .1, 2.4], ['mouton', 0, .3, -.2, 2]], or: [['charrette', 0, 0, 0, 1.6]], faim: [['ruine', 2, 0, 0, 1]], feu: [['ruine', 2, 0, 0, 1]], epoque: [['lanterne', 0, 0, -.1, 2.2]] };
  return (f, ic) => {
    const s = f.s ?? 1, L = M[f.k]; if (ic || !L) return null; const c = document.createElement('canvas'); c.width = c.height = 104; c.className = 'vign'; const g = c.getContext('2d'), A = G.im.atlas, px = 58;
    g.fillStyle = f.k === 'secheresse' ? '#dcbc7c' : SOL[s]; g.fillRect(0, 0, 104, 104); if (f.k === 'crue') { g.fillStyle = '#8f6f4e'; g.fillRect(0, 56, 104, 48); }
    Tard(c, () => {
    for (const [n, k, x, y, z] of L) { const q = SP[n + (k === 4 ? s : k === 2 ? (s === 3 ? 3 : 1) : '')]; if (!q) continue; const [x0, y0, x1, y1, u0, v1, u1, v0] = q; g.drawImage(A, u0 * A.width, v0 * A.height, (u1 - u0) * A.width, (v1 - v0) * A.height, 52 + (x + x0 * z) * px, 56 - (y + y1 * z) * px, (x1 - x0) * z * px, (y1 - y0) * z * px); }
    if (f.k === 'crue') { g.fillStyle = 'rgba(130,95,62,.72)'; g.fillRect(0, 62, 104, 42); g.strokeStyle = 'rgba(255,240,215,.6)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = 0; x < 110; x += 8) g.lineTo(x, 66 + i * 12 + Math.sin(x * .2 + i) * 3); g.stroke(); } }
    }); return c;
  };
})();
