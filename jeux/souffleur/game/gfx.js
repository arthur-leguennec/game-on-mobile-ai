'use strict';
/* Le Souffleur - rendu WebGL. Le verre est un solide de révolution : deux sommets par anneau, la normale se calcule exactement par pixel,
   la réfraction est une seule lecture décalée dans une petite image de l'atelier. Aucune passe hors écran, rien d'alloué pendant une image. */
const G = (() => {
  const cv = document.getElementById('c'), gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { w: 10, h: 22.2, s: 70, q: 1, cw: 360, ch: 800, x0: 0 }; let lost = false;
  const RINGS = 56, SAMP = 20, MAXC = 24, HP = 'precision highp float;\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, HP + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  /* fond : deux rendus de la même pièce, éclairée par la lune ou par le feu ; l'alpha du second garde la margelle du four */
  const BVS = 'attribute vec2 a;uniform vec2 V;uniform vec4 Q;varying vec2 p,uv;void main(){p=mix(Q.xy,Q.zw,a);uv=vec2((p.x-V.x*.5)/12.4333+.5,1.-p.y/22.2);gl_Position=vec4(p/V*2.-1.,0.,1.);}';
  const BFS = `varying vec2 p,uv;uniform sampler2D L,F;uniform vec3 M,R;uniform vec4 W;uniform vec3 GP,GC;uniform float K,t;
  void main(){
    vec4 f=texture2D(F,uv);vec3 l=texture2D(L,uv).rgb;l=mix(l,dot(l,vec3(.3,.4,.3))*vec3(1.75,1.02,.72)+l*l*vec3(.5,.25,.1),t);
    float h=f.a*K+1.-K;
    vec2 d=p-GP.xy;float g=GP.z*exp(-dot(d,d)*.045);
    vec3 c=l*M+f.rgb*R+(l*.9+f.rgb*.6+.012)*GC*g;
    float s=W.w*smoothstep(3.6,.0,abs(p.x-W.x+(p.y-W.y)*.34))*smoothstep(W.y+3.,W.y-5.,p.y)*smoothstep(1.,7.,p.y);
    c+=M*s*vec3(.10,.15,.26);
    vec2 v=uv-.5;c*=1.12-dot(v,v)*.9;
    gl_FragColor=vec4(c*h,h);}`;
  const GVS = `attribute vec4 a;uniform vec2 V;uniform vec4 O,S;varying vec4 q;varying vec2 w;
  void main(){float X=a.x*(a.z*S.x+O.w),c=S.w*pow(a.y/O.z,1.6);q=vec4(X,a.z*S.x,a.y,a.w);
    vec2 l=vec2(X+c,-a.y*S.y);float co=cos(S.z),si=sin(S.z);w=O.xy+vec2(l.x*co-l.y*si,l.x*si+l.y*co);gl_Position=vec4(w/V*2.-1.,0.,1.);}`;
  const GFS = `varying vec4 q;varying vec2 w;uniform sampler2D E,N;uniform vec2 V;uniform vec3 C,A,H;uniform vec4 P,B;uniform float t,ang,px,st;uniform vec4 O;
  // P : plein, finesse, danger, âme   B : hauteur du souffle, souffle, fêlures, opacité
  void main(){
    float r=max(q.y,.001),u=clamp(q.x/r,-1.,1.),cv=smoothstep(0.,1.6*px,r-abs(q.x)+px*.4);if(cv<.01)discard;
    float nz=sqrt(max(1.-u*u,.0)),k=1./sqrt(1.+q.w*q.w);vec3 n=vec3(u,q.w,nz)*k;
    float rim=1.-n.z,rm2=rim*rim;
    float th=atan(u,nz+.001)+ang;
    vec3 ns=texture2D(N,vec2(th*.159,q.z*.11)).rgb;
    // réfraction : boule pleine = image retournée ; bulle mince = simple loupe au bord
    vec2 off=mix(n.xy*(.25+1.5*rm2)*min(r,2.),-n.xy*(r*1.7+.6),P.x);
    vec2 e=(w+off+(ns.xy-.5)*.25-vec2(V.x*.5,0.))/vec2(12.4333,22.2)+vec2(.5,0.);
    vec3 bg=texture2D(E,vec2(e.x,1.-e.y)).rgb*A;
    float path=min(.30+.9*rm2+.55*P.x,1.);
    vec3 c=bg*mix(vec3(1.),C*1.12,path)+C*A*(.05+.30*rm2+.06*P.x);
    // filets de couleur pris dans la paroi, devant puis derrière : ils montrent la rotation
    float a1=sin(th*3.+q.z*1.5),a2=sin((3.14159-th+2.*ang)*3.+q.z*1.5);
    c+=C*(smoothstep(.80,.99,a1)*.34+smoothstep(.86,1.,a2)*.12)*(.25+.75*nz)*(.4+.6*A);
    c*=1.-st*smoothstep(-.2,.2,sin(q.z*7.5/max(O.z,1.)*2.4+.6))*.72;
    // reflet de la pièce, fenêtre et four compris
    vec3 rf=texture2D(E,vec2(.5+n.x*.47,.46-n.y*.44)).rgb*A;
    float fr=.07+.80*pow(rim,2.6);c=mix(c,rf*1.25+.02,fr*.8);
    vec2 g=vec2(n.x+.42,n.y-.40);g.x+=g.y*.12;
    float wn=smoothstep(.20,.165,abs(g.x))*smoothstep(.27,.23,abs(g.y))*smoothstep(.012,.03,abs(g.x))*smoothstep(.010,.028,abs(g.y+.02));
    c+=wn*vec3(.62,.78,1.)*(.30+.70*A.b)*.85;
    vec2 g2=vec2(n.x-.55,n.y+.52);c+=vec3(1.,.50,.16)*A.r*(exp(-dot(g2,g2)*26.)*.75+.42*pow(max(-n.y,0.),2.5)*(.3+rim));
    // finesse : irisation de bulle de savon, qui bat quand la rupture approche
    float ir=smoothstep(.45,1.05,P.y);
    vec3 so=.5+.5*cos(6.2832*(n.z*1.35+q.z*.10+ns.r*.9+P.y*1.4+t*.05+vec3(0.,.33,.67)));
    c=mix(c,c*.65+so*(.55+.25*A.b),ir*(.20+.62*rim)*(1.+P.z*.6*sin(t*26.)));
    // chaleur
    float ht=H.x;
    vec3 hc=mix(vec3(.75,.07,.01),vec3(1.,.36,.04),smoothstep(.30,.62,ht));hc=mix(hc,vec3(1.,.74,.26),smoothstep(.60,.92,ht));hc=mix(hc,vec3(1.,.96,.80),smoothstep(.90,1.08,ht));
    float ho=smoothstep(.20,.86,ht)*(.30+.34*P.x+.46*rim);
    float vol=.50+.34*nz*nz+.55*rm2+.34*(ns.r-.35)-.16*n.y;            // plus dense au bord, éclairé d'en dessous
    c=mix(c,hc*vol*1.12,min(ho,.90));c+=hc*smoothstep(.50,1.05,ht)*(.08+.26*rm2);
    c+=wn*vec3(1.,.93,.80)*.42*smoothstep(.45,.8,ht);
    c+=mix(vec3(1.,.8,.5),C+.2,.4)*B.y*exp(-pow((q.z-B.x)*1.5,2.))*(.16+.24*rim);
    // âme et fêlures
    c+=(C*.7+.3)*P.w*(exp(-u*u*3.2)*.42+.20*rm2)*smoothstep(0.,.25,q.z/O.z)*smoothstep(1.,.7,q.z/O.z);
    float cr=smoothstep(.045*B.z,.0,abs(ns.b-.5))*step(.01,B.z)*smoothstep(.62-.24*B.z,.66-.22*B.z,ns.g);
    c=mix(c,vec3(.95,1.,1.),cr*.85);
    float al=cv*B.w;gl_FragColor=vec4(c*al,al);}`;
  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;uniform vec2 V;varying vec2 v;varying vec4 c;void main(){v=u;c=k;gl_Position=vec4(a/V*2.-1.,0.,1.);}';
  const SFS = 'varying vec2 v;varying vec4 c;uniform sampler2D T;void main(){vec4 x=texture2D(T,v);gl_FragColor=vec4(x.rgb*c.rgb,x.a*c.a);}';   // a=0 : additif
  const MAXQ = 1600, FL = 5, buf = new ArrayBuffer(MAXQ * 4 * FL * 4), F = new Float32Array(buf), U = new Uint32Array(buf), VW = []; for (let i = 0; i <= MAXQ; i += 1) VW[i] = i % 8 && i ? null : new Float32Array(buf, 0, i * 4 * FL);
  const gv = new Float32Array((RINGS + 1) * 8), px = [0, 0]; let P, vbQ, vbS, ibS, vbG, vbC, nq = 0, atlasImg, tA, tE, tN, tL, tF, room = null;
  const noise = (() => {                                              // r,g : volutes ; b : veines de fêlure
    const n = 128, d = new Uint8Array(n * n * 4), f = [0, 1, 2].map(() => new Float32Array(n * n));
    f.forEach((a, q) => { for (let o = q === 2 ? 8 : 4, amp = .55; o <= 64; o *= 2, amp *= .5) { const g = new Float32Array(o * o).map(Math.random), c = n / o; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = x / c, gy = y / c, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const x1 = (ix + 1) % o, y1 = (iy + 1) % o; a[y * n + x] += amp * ((g[iy * o + ix] * (1 - fx) + g[iy * o + x1] * fx) * (1 - fy) + (g[y1 * o + ix] * (1 - fx) + g[y1 * o + x1] * fx) * fy); } } });
    for (let i = 0; i < n * n; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = f[k][i] * 240; d[i * 4 + 3] = 255; } return d;
  })();
  function tex(unit, src, w, h, mode) {
    const t = gl.createTexture(), up = !w || !(w & w - 1) && !(h & h - 1); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 0);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const wr = mode === 'rep' ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const mip = up && mode !== 'flat'; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  function setup() {
    P = { bg: prog(BVS, BFS, ['a'], 'V Q L F M R W GP GC K t'), gl: prog(GVS, GFS, ['a'], 'V O S E N C A H P B t ang px st'), sp: prog(SVS, SFS, ['a', 'u', 'k'], 'V T') };
    tA = tex(0, atlasImg); tN = tex(4, noise, 128, 128, 'rep');
    vbQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    vbG = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbG); gl.bufferData(gl.ARRAY_BUFFER, gv.byteLength, gl.DYNAMIC_DRAW);
    vbC = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbC); gl.bufferData(gl.ARRAY_BUFFER, gv.byteLength * MAXC, gl.DYNAMIC_DRAW); for (let i = 0; i < MAXC; i++) if (slots[i]) store(i, slots[i]);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ibS = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const su = (k, u, n) => { gl.useProgram(P[k].p); gl.uniform1i(P[k][u], n); }; su('bg', 'L', 1); su('bg', 'F', 2); su('gl', 'E', 3); su('gl', 'N', 4); su('sp', 'T', 0);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); if (room) upload(); size(); lost = false; });
  function size() {
    const W = innerWidth || 360, H = innerHeight || 800, asp = Math.min(W / H, .56), cw = Math.min(W, H * .56); V.cw = cw; V.ch = H; V.x0 = (W - cw) / 2; document.documentElement.style.setProperty('--cw', cw + 'px'); document.documentElement.style.setProperty('--ch', H + 'px');
    const s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (cw * H))) * V.q; cv.width = Math.max(2, cw * s | 0); cv.height = Math.max(2, H * s | 0); V.w = V.h * Math.max(asp, .3); V.s = cv.height / V.h; gl.viewport(0, 0, cv.width, cv.height);
  }
  /* ------------------------------------------------------------ pièce : assemble atelier + outils + four pour les niveaux courants */
  const cache = {}, img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('image')); i.src = src; });
  const get = async k => cache[k] || (cache[k] = await img(ART_SRC[k]));
  let busy = Promise.resolve(), roomKey = '';
  function setRoom(at, fo, ou) { const key = at + '-' + fo + '-' + ou; if (key === roomKey) return busy; roomKey = key; return busy = busy.then(() => build(at, fo, ou, key)); }
  async function build(at, fo, ou, key) {
    const W = 896, H = 1600, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H; const r = { W, H };
    const e = document.createElement('canvas'), ex = e.getContext('2d'); e.width = 256; e.height = 512; ex.globalCompositeOperation = 'lighter';
    for (const k of ['lune', 'feu']) {
      x.globalCompositeOperation = 'source-over'; x.drawImage(await get(`bg${at}_${k}`), 0, 0, W, H); const put = async n => { const S = ART_BOX[n]; x.drawImage(await get(n), S[0], S[1], S[2], S[3]); };
      if (ou) await put(`outils${ou}_${k}`); await put(`four${fo}_${k}`); ex.globalAlpha = k === 'lune' ? .9 : .95; ex.drawImage(c, 0, 0, 256, 512); r[k] = x.getImageData(0, 0, W, H).data;
    }
    x.clearRect(0, 0, W, H); { const n = `bord${fo}_feu`, S = ART_BOX[n]; x.drawImage(await get(n), S[0], S[1], S[2], S[3]); } const m = x.getImageData(0, 0, W, H).data; for (let i = 3; i < m.length; i += 4) r.feu[i] = m[i];
    r.env = e; room = r; if (key === roomKey) upload();
  }
  function upload() { for (const t of [tL, tF, tE]) if (t) gl.deleteTexture(t); const u = a => new Uint8Array(a.buffer); tL = tex(1, u(room.lune), room.W, room.H, 'flat'); tF = tex(2, u(room.feu), room.W, room.H, 'flat'); tE = tex(3, room.env); }

  let na = 0; const attr = n => { if (n === na) return; for (let i = 0; i < 3; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); na = n; };
  /* E : ambiance. front : ne redessine que la margelle, par-dessus le verre */
  function bg(E, front) {
    const p = P.bg; gl.useProgram(p.p); attr(1); front ? gl.enable(gl.BLEND) : gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(p.V, V.w, V.h);
    front ? gl.uniform4f(p.Q, V.w * .5 - 4.4, 0, V.w * .5 + 4.4, 3.9) : gl.uniform4f(p.Q, 0, 0, V.w, V.h);
    gl.uniform3f(p.M, E.m[0], E.m[1], E.m[2]); gl.uniform3f(p.R, E.f, E.f * E.fg, E.f * E.fb); gl.uniform4f(p.W, V.w * .5, 13, 0, E.ray); gl.uniform3f(p.GP, E.gx, E.gy, E.gi); gl.uniform3f(p.GC, E.gc[0], E.gc[1], E.gc[2]); gl.uniform1f(p.K, front ? 1 : 0); gl.uniform1f(p.t, E.dawn || 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  /* ------------------------------------------------------------ verre */
  const slots = [], pr = new Float32Array(RINGS + 1), { sqrt, max, min } = Math;
  /* q : SAMP rayons bruts, L : longueur -> anneaux resserrés aux extrémités, épaule et fond arrondis exactement */
  function profile(q, L, out, o) {
    const rt = q[1], rb = q[SAMP - 2], a = min(rt * .92, L * .42), b = min(rb * .95, L * .45), PR = .34;
    for (let i = 0; i <= RINGS; i++) {
      const u = .5 - .5 * Math.cos(Math.PI * i / RINGS), y = u * L, f = min(SAMP - 1.001, max(0, u * SAMP - .5)), k = f | 0, d = f - k, p0 = q[max(0, k - 1)], p1 = q[k], p2 = q[min(SAMP - 1, k + 1)], p3 = q[min(SAMP - 1, k + 2)];
      let r = p1 + .5 * d * (p2 - p0 + d * (2 * p0 - 5 * p1 + 4 * p2 - p3 + d * (3 * (p1 - p2) + p3 - p0))), c = 1; if (L - y < b) { const z = 1 - (L - y) / b; c = sqrt(max(0, 1 - z * z)); } if (y < a) { const z = 1 - y / a; r = PR + (max(r, PR) - PR) * sqrt(max(0, 1 - z * z)); } pr[i] = r * c;
      const j = o + i * 8; out[j + 1] = out[j + 5] = y; out[j] = -1; out[j + 4] = 1; out[j + 2] = out[j + 6] = pr[i];
    }
    for (let i = 0; i <= RINGS; i++) { const j = o + i * 8, A = max(0, i - 1), B = min(RINGS, i + 1), dy = out[o + B * 8 + 1] - out[o + A * 8 + 1]; out[j + 3] = out[j + 7] = max(-9, min(9, (pr[B] - pr[A]) / max(dy, 1e-4))); }
  }
  const sv = new Float32Array((RINGS + 1) * 8);
  function store(i, s) { slots[i] = s; profile(s.q, s.L, sv, 0); if (gl) { gl.bindBuffer(gl.ARRAY_BUFFER, vbC); gl.bufferSubData(gl.ARRAY_BUFFER, i * gv.byteLength, sv); } }
  /* D : description réutilisée (x,y,L,sx,sy,rot,bend,c,T,solid,thin,dan,soul,bp,blow,crack,al,ang,st) */
  function glass(D, E, slot, q) {
    const p = P.gl; gl.useProgram(p.p); attr(1);
    if (slot >= 0) { gl.bindBuffer(gl.ARRAY_BUFFER, vbC); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, slot * gv.byteLength); } else { profile(q, D.L, gv, 0); gl.bindBuffer(gl.ARRAY_BUFFER, vbG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, gv); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }
    const px = 1 / V.s; gl.uniform2f(p.V, V.w, V.h); gl.uniform4f(p.O, D.x, D.y, D.L, px * 1.5); gl.uniform4f(p.S, D.sx, D.sy, D.rot, D.bend); gl.uniform3f(p.C, D.c[0], D.c[1], D.c[2]); gl.uniform3f(p.A, E.m[0] * .45 + E.f * .55, E.m[1] * .5 + E.f * E.fg * .5, E.m[2] * .65 + E.f * E.fb * .35); gl.uniform3f(p.H, D.T, 0, 0);
    gl.uniform4f(p.P, D.solid, D.thin, D.dan, D.soul); gl.uniform4f(p.B, D.bp, D.blow, D.crack, D.al); gl.uniform1f(p.t, E.t % 600); gl.uniform1f(p.ang, D.ang % 6.28318); gl.uniform1f(p.px, px); gl.uniform1f(p.st, D.st); gl.drawArrays(gl.TRIANGLE_STRIP, 0, (RINGS + 1) * 2);
  }
  /* ------------------------------------------------------------ sprites */
  function flush() {
    if (!nq) return; const p = P.sp; gl.useProgram(p.p); attr(3); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VW[Math.min(MAXQ, nq + 7 & ~7)]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16); gl.uniform2f(p.V, V.w, V.h); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  const c8 = x => x <= 0 ? 0 : x >= 1 ? 255 : x * 255 | 0, rgba = (r, g, b, a) => (c8(a) << 24 | c8(b) << 16 | c8(g) << 8 | c8(r)) >>> 0;
  function vert(o, x, y, u, v, c) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; }
  function spr(S, x, y, sx, sy, rot, c) {
    if (nq >= MAXQ) return; const co = Math.cos(rot), si = Math.sin(rot), x0 = S.x0 * sx, x1 = S.x1 * sx, y0 = S.y0 * sy, y1 = S.y1 * sy, o = nq * 20;
    vert(o, x + x0 * co - y0 * si, y + x0 * si + y0 * co, S.u0, S.v1, c); vert(o + 5, x + x1 * co - y0 * si, y + x1 * si + y0 * co, S.u1, S.v1, c); vert(o + 10, x + x0 * co - y1 * si, y + x0 * si + y1 * co, S.u0, S.v0, c); vert(o + 15, x + x1 * co - y1 * si, y + x1 * si + y1 * co, S.u1, S.v0, c); nq++;
  }
  function quad(x0, y0, x1, y1, x2, y2, x3, y3, c, c2) { if (nq >= MAXQ) return; const o = nq * 20, S = ATLAS.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2; if (c2 === undefined) c2 = c; vert(o, x0, y0, u, v, c); vert(o + 5, x1, y1, u, v, c); vert(o + 10, x2, y2, u, v, c2); vert(o + 15, x3, y3, u, v, c2); nq++; }
  async function load() { atlasImg = await img(ATLAS_SRC); setup(); size(); }
  return { V, SAMP, MAXC, load, size, setRoom, bg, glass, store, flush, spr, quad, rgba, slots, cv, get lost() { return lost; }, get atlas() { return atlasImg; }, get ready() { return !!room; } };
})();
