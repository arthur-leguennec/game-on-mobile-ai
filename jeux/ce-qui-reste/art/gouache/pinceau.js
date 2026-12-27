'use strict';
/* Pinceau : chaque forme est peinte (aplat, coups de brosse dans le sens voulu, ombre et lumière découpées dedans, bord un peu sec). */
let C, E = 2, graine = 11;
const al = () => (graine = graine * 16807 % 2147483647) / 2147483647, en = (a, b) => a + al() * (b - a);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mel = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const OMB = '#2a1f3d', LUM = '#fff0c4';
const chemin = d => { if (d instanceof Path2D) return d; const p = new Path2D(); (Array.isArray(d) ? d : [d]).forEach(x => p.addPath(new Path2D(x))); return p; };
const ronds = L => { const p = new Path2D(); L.forEach(([x, y, r, s]) => { const q = new Path2D(); q.ellipse(x, y, r, r * (s || 1), 0, 0, 7); p.addPath(q); }); return p; };
/* b : cadre [x,y,w,h] ; a : sens de la brosse (degrés) ; v : force de la matière */
function peint(d, col, o = {}) {
  const p = chemin(d), [x, y, w, h] = o.b || [0, 0, 720, 1200], a = (o.a ?? 90) * Math.PI / 180, v = o.v ?? 1;
  C.save(); C.fillStyle = col; C.fill(p); C.clip(p);
  const R = Math.hypot(w, h) / 2, cx = x + w / 2, cy = y + h / 2, n = Math.min(900, Math.round(R * R * 4 / (o.d || 240)));
  C.save(); C.translate(cx, cy); C.rotate(a); C.lineCap = 'round';
  for (let i = 0; i < n; i++) { const l = en(18, 75), X = en(-R, R), Y = en(-R, R), t = al(); C.globalAlpha = en(.05, .17) * v; C.strokeStyle = t < .45 ? mel(col, OMB, .5) : t < .85 ? mel(col, LUM, .6) : mel(col, '#e0603c', .6); C.lineWidth = en(1.5, 9); C.beginPath(); C.moveTo(X, Y); C.quadraticCurveTo(X + l / 2, Y + en(-4, 4), X + l, Y + en(-2, 2)); C.stroke(); }
  for (let i = 0; i < n; i++) { const l = en(10, 60), X = en(-R, R), Y = en(-R, R); C.globalAlpha = en(.05, .2) * v; C.strokeStyle = al() < .5 ? mel(col, OMB, .55) : mel(col, LUM, .75); C.lineWidth = en(.4, 1.3); C.beginPath(); C.moveTo(X, Y); C.lineTo(X + l, Y + en(-1.5, 1.5)); C.stroke(); }
  C.restore();
  for (const [q, c, al_ = 1, fl = 0] of o.o || []) { C.globalAlpha = al_; C.fillStyle = c; if (fl) C.filter = `blur(${fl * E}px)`; C.fill(chemin(q)); C.filter = 'none'; }
  C.globalAlpha = 1; for (const f of o.f || []) f(); C.restore();
}
/* trait de pinceau : gras au milieu, fin aux bouts */
function trait(P, col, w, al_ = 1, tap = 1) {
  const q = []; for (let i = 0; i <= 26; i++) { const t = i / 26, m = 1 - t; let x, y; if (P.length === 3) { x = m * m * P[0][0] + 2 * m * t * P[1][0] + t * t * P[2][0]; y = m * m * P[0][1] + 2 * m * t * P[1][1] + t * t * P[2][1]; } else if (P.length === 4) { const k = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t]; x = k.reduce((s, v, j) => s + v * P[j][0], 0); y = k.reduce((s, v, j) => s + v * P[j][1], 0); } else { x = P[0][0] * m + P[1][0] * t; y = P[0][1] * m + P[1][1] * t; } q.push([x, y]); }
  const G = [], D = []; q.forEach(([x, y], i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(26, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = w / 2 * (1 - tap + tap * Math.sqrt(Math.sin(Math.PI * (.04 + .92 * i / 26)))) * (1 + .1 * Math.sin(i * 1.7)); const nx = -(b[1] - a[1]) / L * k, ny = (b[0] - a[0]) / L * k; G.push([x + nx, y + ny]); D.unshift([x - nx, y - ny]); });
  C.globalAlpha = al_; C.fillStyle = col; C.beginPath(); [...G, ...D].forEach((v, i) => i ? C.lineTo(...v) : C.moveTo(...v)); C.closePath(); C.fill(); C.globalAlpha = 1;
}
/* membre : gros trait plein, renvoyé comme contour à peindre */
function membre(P, w0, w1) { const G = [], D = [], n = 40, B = t => { const m = 1 - t; return P.length === 3 ? [0, 1].map(j => m * m * P[0][j] + 2 * m * t * P[1][j] + t * t * P[2][j]) : [0, 1].map(j => m * m * m * P[0][j] + 3 * m * m * t * P[1][j] + 3 * m * t * t * P[2][j] + t * t * t * P[3][j]); }; for (let i = 0; i <= n; i++) { const t = i / n, a = B(Math.max(0, t - .01)), b = B(Math.min(1, t + .01)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (w0 + (w1 - w0) * t) / 2, [x, y] = B(t); G.push([x - (b[1] - a[1]) / L * k, y + (b[0] - a[0]) / L * k]); D.unshift([x + (b[1] - a[1]) / L * k, y - (b[0] - a[0]) / L * k]); } return 'M' + [...G, ...D].map(v => v.map(z => z.toFixed(1)).join(' ')).join('L') + 'Z'; }
/* tête de profil, tournée à droite ; repère local : menton vers (40,72), nuque vers (-30,60) */
function profil(x, y, k, sens, p) {
  C.save(); C.translate(x, y); C.scale(k * sens, k); C.rotate((p.incl || 0) * Math.PI / 180);
  const B = [-90, -100, 190, 200], os = mel(p.peau, '#b4483c', .34);
  if (p.arriere) p.arriere(B);
  peint(`M-30 30Q-26 66 -32 86Q-6 100 24 86Q14 74 18 56Z`, mel(p.peau, '#a5443f', .26), { b: B, o: [['M-40 60Q0 84 40 60V96Q0 90 -40 110Z', mel(p.peau, '#7a2f45', .5), .55, 3]] });
  const f = p.enfant ? 'M-46 -30Q-30 -72 14 -68Q46 -62 50 -30Q51 -16 48 -8Q58 4 62 12Q62 18 50 18Q53 24 50 28Q53 33 47 38Q46 62 18 66Q-22 66 -44 34Z' : p.age ? 'M-46 -30Q-34 -72 10 -70Q42 -66 49 -34Q51 -22 48 -13Q60 2 71 16Q72 24 54 25Q59 30 57 35Q52 37 56 42Q57 46 52 49Q58 58 51 67Q42 78 22 74Q-20 68 -42 34Z' : 'M-46 -30Q-34 -72 10 -70Q42 -66 48 -34Q50 -22 46 -13Q55 -2 65 12Q66 20 51 21Q57 27 55 32Q51 34 55 39Q56 44 50 47Q54 58 46 66Q34 76 16 71Q-22 62 -44 30Z';
  peint(f, p.peau, { b: B, a: 70, v: .55, o: [['M-60 -80H-6Q-22 0 10 84H-60Z', os, .42, 7], ['M-20 62Q20 66 60 50V90H-20Z', os, .6, 4], [ronds([[26, 27, 17]]), '#e2583f', .42, 4], ['M20 -70Q54 -60 58 -10L76 18L56 22L58 70H50Q44 20 42 -20Q38 -52 14 -62Z', '#ffe2b4', .55, 2]] });
  // oreille
  if (p.oreille !== 0) { peint('M-24 -8Q-14 -20 -4 -8Q0 4 -8 14Q-18 24 -24 10Z', mel(p.peau, '#c4503f', .22), { b: B, v: .5 }); trait([[-18, -4], [-8, -8], [-9, 8]], os, 3, .8); }
  // œil, sourcil, bouche ; la graine est rendue ensuite, pour que le reste du dessin ne bouge pas
  const n = '#2b1a24', g0 = graine;
  if (p.oeil === 'rit') trait([[23, -10], [32, -20], [41, -9]], n, 4.6); else if (p.oeil === 'bas') trait([[23, -11], [32, -4], [41, -11]], n, 4.4); else { peint(ronds([[34, -11, 5, 1.55]]), n, { b: B, v: 0 }); C.fillStyle = '#fff'; C.fill(ronds([[35.6, -14.5, 1.7]])); trait([[25, -17], [33, -23], [41, -17]], n, 2.8); }
  trait([[20, -31 + (p.souci || 0)], [32, -40], [45, -31 - (p.souci || 0)]], p.sourcil, 5.5);
  const s = p.sourire ?? 1; if (p.parle) { peint('M55 33Q44 34 36 35Q42 50 54 45Z', '#7a2436', { b: B, v: 0 }); trait([[36, 34], [46, 36], [56, 33]], p.levre, 3.4); } else trait([[55, 37], [45, 40 + s * 2], [34, 38 - s * 6]], p.levre, 4.4);
  graine = g0; if (p.age) { trait([[47, 21], [35, 28], [31, 43]], os, 2.4, .75); trait([[19, -9], [13, -8], [9, -13]], os, 2, .7); trait([[19, -4], [13, -1], [9, -3]], os, 2, .7); trait([[24, -50], [34, -53], [41, -47]], os, 2, .45); }
  p.cheveux(B);
  if (p.lunettes) { C.strokeStyle = p.lunettes; C.lineWidth = 4; C.beginPath(); C.ellipse(35, -9, 15, 17, 0, 0, 7); C.stroke(); C.globalAlpha = .22; C.fillStyle = '#fff'; C.fill(); C.globalAlpha = 1; trait([[21, -12], [-14, -10]], p.lunettes, 4, 1, .2); trait([[27, -17], [30, -22], [36, -22]], '#fff', 2.6, .8); }
  C.restore();
}
/* tête de face, à peine tournée (t : -1 gauche, 1 droite) */
function face(x, y, k, p) {
  C.save(); C.translate(x, y); C.scale(k, k); C.rotate((p.incl || 0) * Math.PI / 180); const B = [-90, -110, 180, 210], t = (p.t || 0) * 13, os = mel(p.peau, '#b4483c', .36), n = '#2b1a24', l = p.large || 1;
  if (p.arriere) p.arriere(B);
  peint(p.cou ? `M-17 40V${p.cou}H17V40Z` : 'M-17 40Q-16 70 -24 86Q0 100 24 86Q16 70 17 40Z', mel(p.peau, '#a5443f', .28), { b: B, o: [['M-30 50Q0 80 30 50V74Q0 84 -30 74Z', '#7a2f45', .3, 4]] });
  for (const s of [-1, 1]) if (s * t <= 6) peint(ronds([[s * 46 * l + t * .1, 4, 9, 1.35]]), mel(p.peau, '#c4503f', .2), { b: B, v: .4 });
  const f = `M${-46 * l} -20Q${-44 * l} -66 0 -68Q${44 * l} -66 ${46 * l} -20Q${48 * l} 22 ${34 * l} 42Q18 60 0 60Q-18 60 ${-34 * l} 42Q${-48 * l} 22 ${-46 * l} -20Z`, d = p.lum ?? -1;
  peint(f, p.peau, { b: B, a: 74, v: .5, o: [[`M${-d * 60} -80H${-d * 20}Q${-d * 40} 0 ${-d * 8} 70H${-d * 60}Z`, os, .5, 8], ['M-50 44Q0 62 50 44V70H-50Z', os, .5, 5], [ronds([[-25 + t, 18, 13], [25 + t, 18, 13]]), '#e2583f', p.joues ?? .4, 4], [`M${d * 26} -70Q${d * 52} -30 ${d * 34} 46L${d * 60} 50V-70Z`, '#ffe2b4', .5, 4]] });
  const g0 = graine; for (const s of [-1, 1]) { const X = s * 19 + t; if (p.oeil === 'ferme') trait([[X - 9, -6], [X, 2], [X + 9, -6]], n, 4); else if (p.oeil === 'rit') trait([[X - 8, -2], [X, -12], [X + 8, -2]], n, 4.2); else { C.fillStyle = n; C.fill(ronds([[X, -4, 4.8, 1.5]])); C.fillStyle = '#fff'; C.fill(ronds([[X + 1.6, -7, 1.6]])); } trait([[X - 10, -20 - (s > 0 ? 1 : 0)], [X, -28], [X + 10, -21]], p.sourcil, 5); }
  peint(`M${t * 1.25 - 2} -4Q${t * 1.5 + (t < 0 ? -11 : 11)} 12 ${t * 1.25} 17Q${t * 1.25 - 8} 18 ${t * 1.25 - 7} 11Z`, mel(p.peau, '#d0604a', .3), { b: B, v: .2 });
  if (p.must) peint(`M${t} 21Q${t + 20} 20 ${t + 27} 32Q${t + 14} 34 ${t} 29Q${t - 14} 34 ${t - 27} 32Q${t - 20} 20 ${t} 21Z`, p.must, { b: B, a: 10 }); 
  if (p.dents) { C.fillStyle = '#7a2436'; C.fill(chemin(`M${t - 14} 27Q${t} 32 ${t + 14} 27Q${t + 10} 44 ${t} 44Q${t - 10} 44 ${t - 14} 27Z`)); C.fillStyle = '#fff6e6'; C.fill(chemin(`M${t - 12} 28Q${t} 32 ${t + 12} 28L${t + 10} 34Q${t} 37 ${t - 10} 34Z`)); } else trait([[t - 12, p.must ? 36 : 31], [t, (p.must ? 36 : 31) + 9 * (p.sourire ?? 1)], [t + 12, p.must ? 36 : 31]], p.levre || '#b4483c', 4);
  graine = g0; if (p.age) for (const s of [-1, 1]) { trait([[t + s * 11, 15], [t + s * 21, 21], [t + s * 20, 33]], os, 2.2, .7); trait([[t + s * 31, -4], [t + s * 36, -6], [t + s * 38, -11]], os, 2, .7); trait([[t + s * 31, 0], [t + s * 36, 1], [t + s * 39, -1]], os, 2, .7); }
  p.cheveux(B); C.restore();
}
/* masse de boucles : ombre, corps, puis mèches enroulées */
function boucles(L, col, B, n = 1) {
  const o = mel(col, '#3a1830', .5), l = mel(col, '#ffd9a0', .45), H = ronds(L);
  C.save(); C.translate(0, 5); C.globalAlpha = .28; C.fillStyle = OMB; C.fill(H); C.restore();
  peint(H, col, { b: B, a: 40, o: L.map(([x, y, r]) => [ronds([[x - r * .1, y + r * .5, r * .75, .7]]), o, .2, 3]) });
  C.save(); C.clip(H); for (const [x, y, r] of L) for (let i = 0; i < 3 * n; i++) { const a = en(0, 6.3), q = r * en(.35, .85), b = a + en(1.6, 3); const pt = (t, z) => [x + Math.cos(t) * q * z, y + Math.sin(t) * q * z]; const haut = Math.sin((a + b) / 2) < 0; trait([pt(a, 1), pt((a + b) / 2, 1.75), pt(b, 1)], haut ? l : o, en(2, 4.6), haut ? .62 : .5); } C.restore();
}
/* voile final : papier et léger tremblé des bords */
function papier(W, H, f = 1) { const im = C.getImageData(0, 0, W * E | 0, H * E | 0), d = im.data, w = W * E | 0; for (let i = 0; i < d.length; i += 4) { const x = (i / 4) % w, y = (i / 4 / w) | 0; const g = (al() - .5) * 11 * f + (Math.sin(x * .9 + Math.sin(y * .13) * 3) * Math.sin(y * .8 + Math.sin(x * .11) * 3)) * 3.4 * f; d[i] += g; d[i + 1] += g; d[i + 2] += g * .9; } C.putImageData(im, 0, 0); }
