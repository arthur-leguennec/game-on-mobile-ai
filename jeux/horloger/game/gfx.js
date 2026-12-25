'use strict';
/* L'Horloger des Morts - rendu WebGL.
   Repere : 360 unites de large, y vers le bas, comme la page. Rien n'est alloue pendant une image.
   Une image = fond (1 texture par pixel) + quelques lots de sprites. Les rouages sont eclaires au pixel :
   normale rendue sous Blender + reflet de l'atelier (matcap), donc l'eclat reste en place quand ils tournent. */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { w: 360, h: 800, s: 2, q: 1 };
  let lost = false;
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, 'precision highp float;\n' + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const POS = 'gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);';
  /* fond : piece (nuit ou jour) ou etabli ; chandelle, crepuscule et vignette d'un seul calcul */
  const BVS = 'attribute vec2 a;attribute vec3 u;uniform vec2 V;varying vec2 v,p;varying float k;void main(){v=u.xy;k=u.z;p=a;' + POS + '}';
  const BFS = `varying vec2 v,p;varying float k;uniform sampler2D T;uniform vec3 L,M;uniform vec4 C;
  void main(){vec3 c=texture2D(T,v).rgb;float d=distance(p,C.xy)*C.z;c*=M+L*C.w/(1.+d*d);gl_FragColor=vec4(c*k,k);}`;
  /* fantomes : ondulation, lisiere claire, bas qui s'efface */
  const GVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute vec4 e;uniform vec2 V;varying vec2 v;varying vec4 c,g;void main(){v=u;c=k;g=e;' + POS + '}';
  const GFS = `varying vec2 v;varying vec4 c,g;uniform sampler2D T;uniform float t;
  void main(){float h=g.x;vec2 q=v;q.x+=sin(h*9.-t*1.7+g.w*6.)*.0021*g.y*(.35+h*h);vec4 x=texture2D(T,q);
    float l=dot(x.rgb,vec3(.3,.55,.15));
    vec3 s=mix(x.rgb,l*vec3(.72,1.02,1.08)+vec3(.02,.05,.06)*x.a,.24*g.y);
    float f=mix(1.,smoothstep(1.02,.52,h),g.y);float A=mix(1.,.90+.06*sin(t*1.1+h*4.+g.w*9.),g.y)*f*c.a;
    s=s*c.rgb+vec3(1.,.72,.34)*g.z*(x.a*.28+l*.35);
    gl_FragColor=vec4(s*A,x.a*A);}`;
  /* rouages */
  const RVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute vec4 e;uniform vec2 V;varying vec2 v,r;varying vec4 c,g;void main(){v=u;c=k;g=e;r=e.xy*2.-1.;' + POS + '}';
  const RFS = `varying vec2 v,r;varying vec4 c,g;uniform sampler2D T,N;
  void main(){vec4 x=texture2D(T,v);if(x.a<.02)discard;vec4 n=texture2D(N,v);vec2 q=n.xy*2.-1.;
    q=vec2(q.x*r.x-q.y*r.y,q.x*r.y+q.y*r.x);
    vec3 m=texture2D(N,vec2(${'MU'}+q.x*.0298+step(n.z,.5)*.0625,${'MV'}-q.y*.0596)).rgb;
    vec3 s=x.rgb*m*mix(.95,1.24,step(.5,n.z))+m*m*m*.10*n.z*x.a;
    s=s*c.rgb+(g.z>.5?vec3(1.,.56,.16):vec3(.22,.66,1.))*c.a*abs(g.z*2.-1.)*(x.rgb*.9+.12*x.a);
    gl_FragColor=vec4(s,x.a)*g.w;}`;
  const FVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;uniform vec2 V;varying vec2 v;varying vec4 c;void main(){v=u;c=k;' + POS + '}';
  const FFS = 'varying vec2 v;varying vec4 c;uniform sampler2D T;void main(){vec4 x=texture2D(T,v);gl_FragColor=vec4(x.rgb*c.rgb,x.a*c.a);}';

  const MAXQ = 1200, FL = 6, buf = new ArrayBuffer(MAXQ * 4 * FL * 4), F = new Float32Array(buf), U = new Uint32Array(buf), VIEWS = [];
  for (let i = 0; i <= MAXQ; i++) VIEWS[i] = new Float32Array(buf, 0, i * 4 * FL);
  let P, vb, ib, nq = 0, mode = 0, imgs, tx = {};                    // mode : 1 fond, 2 fantomes, 3 rouages, 4 effets
  const fx = {};                                                     // lutins d'effets : [u0,v0,u1,v1]
  const FW = 1024;
  let fxCv;
  function makeFx() {
    const c = document.createElement('canvas'); c.width = c.height = FW; const g = c.getContext('2d'); let x = 2, y = 2, rh = 0;
    const slot = (n, w, h, f) => { if (x + w + 2 > FW) { x = 2; y += rh + 4; rh = 0; } g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); f(w, h); g.restore(); fx[n] = [x / FW, y / FW, (x + w) / FW, (y + h) / FW, w / h]; x += w + 4; rh = Math.max(rh, h); };
    const rad = (r, st) => { const a = g.createRadialGradient(r, r, 0, r, r, r); st.forEach(([o, v]) => a.addColorStop(o, `rgba(255,255,255,${v})`)); g.fillStyle = a; g.fillRect(0, 0, r * 2, r * 2); };
    slot('px', 8, 8, (w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }); fx.px = [fx.px[0] + 3 / FW, fx.px[1] + 3 / FW, fx.px[2] - 3 / FW, fx.px[3] - 3 / FW, 1];
    slot('dot', 32, 32, () => rad(16, [[0, 1], [.6, 1], [.9, 0], [1, 0]]));
    slot('glow', 128, 128, () => rad(64, [[0, .9], [.12, .62], [.3, .32], [.55, .12], [.8, .03], [1, 0]]));
    slot('ring', 128, 128, () => rad(64, [[0, 0], [.78, 0], [.88, 1], [.93, .7], [1, 0]]));
    slot('shade', 128, 128, () => rad(64, [[0, .85], [.62, .8], [.82, .35], [1, 0]]));
    slot('spark', 64, 64, () => { g.translate(32, 32); for (const [a, l] of [[0, 30], [Math.PI / 2, 30], [Math.PI / 4, 14], [-Math.PI / 4, 14]]) { g.save(); g.rotate(a); const q = g.createLinearGradient(-l, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, l, 2.2, 0, 0, 7); g.fill(); g.restore(); } });
    slot('disc', 160, 160, () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(80, 80, 78, 0, 7); g.fill(); });
    slot('peg', 96, 96, () => {                                      // logement grave dans la platine
      g.translate(48, 48); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,230,180,.24)'; g.lineWidth = 1.5; g.beginPath(); g.arc(1, 1.5, 41.5, 0, 7); g.stroke();
      const a = g.createRadialGradient(-3, -3, 1, 0, 0, 10); a.addColorStop(0, '#0a0806'); a.addColorStop(.7, '#1c130a'); a.addColorStop(.8, '#d9a95c'); a.addColorStop(1, '#6b4a1e'); g.fillStyle = a; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); });
    slot('moon', 96, 96, () => { g.translate(48, 48); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(13, -7, 26, 0, 7); g.fill(); });
    slot('hatch', 96, 96, () => { g.translate(48, 48); g.beginPath(); g.arc(0, 0, 38, 0, 7); g.clip(); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = -10; i < 11; i++) { g.beginPath(); g.moveTo(i * 9 - 40, 40); g.lineTo(i * 9 + 40, -40); g.stroke(); } });
    slot('shard', 48, 48, () => { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(6, 40); g.lineTo(22, 4); g.lineTo(42, 30); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); });
    slot('key', 160, 160, () => { g.translate(80, 80); g.fillStyle = '#fff'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(0, 0); g.ellipse(s * 40, 0, 34, 26, 0, 0, 7); } g.fill(); g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 44, 0, 17, 12, 0, 0, 7); g.fill(); } });
    g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
    for (const [set, font, h, base] of [['a', '700 60px Chiffres', 56, 48]]) for (const ch of '0123456789×=+−\u202f%') { g.font = font; const w = Math.ceil(g.measureText(ch).width) + 4; slot(set + ch, w, h, () => { g.font = font; g.fillStyle = '#fff'; g.fillText(ch, 2, base); }); }
    fxCv = c;
  }
  function tex(unit, src, mip, premul) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
    const f = premul ? gl.RGBA : gl.RGB; gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  function setup() {
    const mu = ((ATLAS.matcap[0] + 64) / 2048).toFixed(5), mv = ((ATLAS.matcap[1] + 64) / 1024).toFixed(5);
    P = [null, prog(BVS, BFS, ['a', 'u'], 'V T L M C'), prog(GVS, GFS, ['a', 'u', 'k', 'e'], 'V T t'), prog(RVS, RFS.replace('MU', mu).replace('MV', mv), ['a', 'u', 'k', 'e'], 'V T N'), prog(FVS, FFS, ['a', 'u', 'k'], 'V T')];
    tex(0, imgs.rooms, false, false); tex(1, imgs.bench, false, false); tex(2, imgs.ghosts, true, true); tex(3, imgs.gears, true, true); tex(4, imgs.norms, false, false); tex(5, fxCv, true, true);
    vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [i, u, n] of [[2, 'T', 2], [3, 'T', 3], [3, 'N', 4], [4, 'T', 5]]) { gl.useProgram(P[i].p); gl.uniform1i(P[i][u], n); }
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); size(); lost = false; });
  function size() {
    let W = innerWidth || 360, H = innerHeight || 640; if (W / H > .64) W = H * .64;                    // ordinateur : colonne centrale
    const s = Math.min(devicePixelRatio || 1, Math.sqrt(1.2e6 / (W * H)), 3) * V.q;
    cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    V.h = 360 * H / W; V.s = cv.width / 360; V.css = W / 360; V.ox = (innerWidth - W) / 2;
    document.documentElement.style.fontSize = V.css * 16 + 'px'; document.documentElement.style.setProperty('--W', W + 'px'); gl.viewport(0, 0, cv.width, cv.height);
  }
  /* ---- etat du fond */
  const E = { t: 0, L: [1, .62, .32], M: [1, 1, 1], C: [195, 60, .012, 0], T: 0 };
  function flush() {
    if (!nq) return; const p = P[mode]; gl.useProgram(p.p); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEWS[nq]);
    const n = mode === 1 ? 2 : mode === 4 ? 3 : 4; for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    if (mode === 1) gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 8); else { gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); if (n === 4) gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20); }
    gl.uniform2f(p.V, V.w, V.h);
    if (mode === 1) { gl.uniform1i(p.T, E.T); gl.uniform3f(p.L, E.L[0], E.L[1], E.L[2]); gl.uniform3f(p.M, E.M[0], E.M[1], E.M[2]); gl.uniform4f(p.C, E.C[0], E.C[1], E.C[2], E.C[3]); }
    if (mode === 2) gl.uniform1f(p.t, E.t % 900);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  const use = m => { if (mode !== m || nq >= MAXQ - 1) { flush(); mode = m; } };
  const b8 = x => x <= 0 ? 0 : x >= 1 ? 255 : x * 255 | 0;
  const rgba = (r, g, b, a) => (b8(a) << 24 | b8(b) << 16 | b8(g) << 8 | b8(r)) >>> 0;
  /* fond ; which : 0 pieces, 1 etabli ; k : opacite */
  function back(which, x0, y0, x1, y1, u0, v0, u1, v1, k, k2) {
    if (mode !== 1 || E.T !== which) { flush(); mode = 1; E.T = which; } if (k2 === undefined) k2 = k;
    const o = nq * 24; F[o] = x0; F[o + 1] = y0; F[o + 2] = u0; F[o + 3] = v0; F[o + 4] = k; F[o + 6] = x1; F[o + 7] = y0; F[o + 8] = u1; F[o + 9] = v0; F[o + 10] = k; F[o + 12] = x0; F[o + 13] = y1; F[o + 14] = u0; F[o + 15] = v1; F[o + 16] = k2; F[o + 18] = x1; F[o + 19] = y1; F[o + 20] = u1; F[o + 21] = v1; F[o + 22] = k2; nq++;
  }
  function ghost(S, x, y, w, h, al, wav, gold, seed, br) {
    use(2); const o = nq * 24, c = rgba(br, br, br, al);
    for (let i = 0; i < 4; i++) { const q = o + i * 6, r = i & 1, b = i >> 1; F[q] = x + (r ? w : 0); F[q + 1] = y + (b ? h : 0); F[q + 2] = r ? S[2] : S[0]; F[q + 3] = b ? S[3] : S[1]; U[q + 4] = c; U[q + 5] = rgba(b ? S[5] : S[4], wav, gold, seed); } nq++;
  }
  /* rouage : centre, diametre du pas, angle ; br : clarte ; side : +1 present, -1 passe, gl : intensite de la lueur */
  function gear(k, x, y, d, a, br, side, glow, al) {
    use(3); const S = ATLAS.gears[k], o = nq * 24, c = Math.cos(a), s = Math.sin(a), h = d * .61, u0 = S[0], v0 = S[1], u1 = S[2], v1 = S[3];
    const col = rgba(br, br, br, glow), e = rgba(c * .5 + .5, -s * .5 + .5, side > 0 ? 1 : 0, al), hc = h * c, hs = h * s;
    F[o] = x - hc + hs; F[o + 1] = y - hs - hc; F[o + 2] = u0; F[o + 3] = v0; U[o + 4] = col; U[o + 5] = e;
    F[o + 6] = x + hc + hs; F[o + 7] = y + hs - hc; F[o + 8] = u1; F[o + 9] = v0; U[o + 10] = col; U[o + 11] = e;
    F[o + 12] = x - hc - hs; F[o + 13] = y - hs + hc; F[o + 14] = u0; F[o + 15] = v1; U[o + 16] = col; U[o + 17] = e;
    F[o + 18] = x + hc - hs; F[o + 19] = y + hs + hc; F[o + 20] = u1; F[o + 21] = v1; U[o + 22] = col; U[o + 23] = e; nq++;
  }
  /* effet centre en x,y ; couleur deja multipliee ; a = 0 : additif */
  function spr(n, x, y, w, h, rot, col) {
    use(4); const S = fx[n], o = nq * 24; let c = w / 2, s = 0, c2 = h / 2, s2 = 0; if (rot) { const co = Math.cos(rot), si = Math.sin(rot); s = c * si; c *= co; s2 = c2 * si; c2 *= co; }
    F[o] = x - c + s2; F[o + 1] = y - s - c2; F[o + 2] = S[0]; F[o + 3] = S[1]; U[o + 4] = col; F[o + 6] = x + c + s2; F[o + 7] = y + s - c2; F[o + 8] = S[2]; F[o + 9] = S[1]; U[o + 10] = col;
    F[o + 12] = x - c - s2; F[o + 13] = y - s + c2; F[o + 14] = S[0]; F[o + 15] = S[3]; U[o + 16] = col; F[o + 18] = x + c - s2; F[o + 19] = y + s + c2; F[o + 20] = S[2]; F[o + 21] = S[3]; U[o + 22] = col; nq++;
  }
  const dg = new Array(16);
  /* nombre, sans creer de chaine ; al : -1 gauche, 0 centre, 1 droite ; rend la largeur */
  const GA = {}; for (const c of '0123456789×=+−\u202f%') GA[c] = 'a' + c; const DA = []; for (let i = 0; i < 10; i++) DA.push('a' + i);
  function num(v, x, y, h, al, col, pre) {
    const D = DA, X = GA; let n = 0, w = 0; v = Math.round(v); if (v < 0) v = 0;
    if (!v) dg[n++] = D[0]; let c = 0; while (v > 0 && n < 14) { if (c && c % 3 === 0) dg[n++] = X['\u202f']; dg[n++] = D[v % 10]; v = Math.floor(v / 10); c++; } if (pre) dg[n++] = X[pre];
    const k = .94; for (let i = 0; i < n; i++) w += fx[dg[i]][4] * h * k; let q = al < 0 ? x : al > 0 ? x - w : x - w / 2;
    for (let i = n - 1; i >= 0; i--) { const g = fx[dg[i]][4] * h; spr(dg[i], q + g * k / 2, y, g, h, 0, col); q += g * k; } return w;
  }
  const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  async function load() {
    const k = ['rooms', 'bench', 'ghosts', 'gears', 'norms'], r = await Promise.all(k.map(n => img(ART[n]))); imgs = {}; k.forEach((n, i) => imgs[n] = r[i]); for (const i of r) if (i.decode) await i.decode().catch(() => { });
    if (document.fonts) await Promise.all(['700 60px Chiffres', '600 30px "Grenze Gotisch"', '400 16px Alegreya', '400 16px "Alegreya Sans"'].map(f => document.fonts.load(f))).catch(() => { });
    makeFx(); setup(); size();
  }
  const clear = () => { nq = 0; mode = 0; };
  return { V, E, load, size, back, ghost, gear, spr, num, flush, clear, rgba, cv, fx, img: () => imgs, get lost() { return lost; } };
})();
