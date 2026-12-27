'use strict';
/* Racines - rendu WebGL. Trois programmes : le sol (quartier rendu d'avance, mort ou repris), les racines (rubans), les images.
   Rien n'est alloue pendant une image. Repere ecran : x en unites de rue, y = profondeur * KY + hauteur * KZ. */
const G = (() => {
  const cv = document.getElementById('c'), gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const KY = Math.sin(58 * Math.PI / 180), KZ = Math.cos(58 * Math.PI / 180);
  const V = { x: 0, y: 0, w: 10, h: 22, s: 40, f: 40, q: 1, top: 96, bot: 104 };            // centre et taille de la vue
  const B = { x0: -7.4, x1: 7.4, y0: -6, y1: 29 };                                   // sol peint, en unites au sol
  let lost = false; const HP = 'precision highp float;\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, HP + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const GVS = `attribute vec2 a;uniform vec4 C;varying vec2 p;varying vec2 q;void main(){q=a-.5;p=C.xy+q*C.zw;p.y/=${KY.toFixed(5)};gl_Position=vec4(a*2.-1.,0.,1.);}`;
  /* Sol : trois images du meme quartier (morte, reprise, brisee), melangees la ou la foret vit.
     X.r = hauteur de ce que montre le pixel : un toit ou une facade verdit d'apres le sol juste dessous. */
  const FOOT = `float foot(vec3 x,float y){return x.r<.02?y:y-x.r*2.4996;}`;
  /* la nuit : tout passe au bleu sourd, sauf sous les lampes au sodium. J = carte de lumiere, nu = heure */
  const NUIT = `uniform float nu;uniform sampler2D J;vec3 nuit(vec3 c,vec2 p){float l=texture2D(J,(p-LL.xy)/LL.zw).r;return c*mix(vec3(1.),vec3(.33,.39,.53)+vec3(1.16,.74,.27)*l,nu);}`;
  const GFS = `varying vec2 p;varying vec2 q;uniform vec4 BB,LL;uniform vec4 T;uniform float t,snow,rain;uniform sampler2D A,B,C_,X,L,N;uniform vec4 F;uniform vec2 K;${FOOT}${NUIT}
  void main(){
    vec2 u=(p-BB.xy)/BB.zw;vec3 x=texture2D(X,u).rgb;float f=foot(x,p.y),z=max(0.,p.y-f)*1.6;
    vec4 l=texture2D(L,(vec2(p.x,f)-LL.xy)/LL.zw),n=texture2D(N,p*.115);float n2=texture2D(N,p*.47).g;
    float v=l.r+(n.r-.5)*.30+(n2-.5)*.22-min(z,2.6)*.12,k=smoothstep(.40,.52,v),so=smoothstep(.10,.60,l.r+(n.g-.5)*.12);
    vec3 a=texture2D(A,u).rgb,b=texture2D(B,u).rgb;
    a=mix(a,a*vec3(1.12,1.10,1.02)+vec3(.012,.010,.0),so);
    vec3 c=mix(a,b,k);
    if(l.g>.01){float r=smoothstep(0.,.13,l.g*1.02-(1.-min(z*.42,1.))*.86);c=mix(c,texture2D(C_,u).rgb,r);}
    if(l.b>.02){float r=abs(n.r-.5)+abs(n2-.5)*.22;c*=1.-.82*smoothstep(.02+.07*l.b,.0,r)*min(1.,l.b*1.6+.25)*(1.-l.g);}
    float lu=dot(c,vec3(.3,.55,.15)),lf=clamp((c.g-max(c.r*.98,c.b*1.2))*6.,0.,1.)*k;
    c=mix(c,lu*T.rgb,lf*T.a);
    float w=x.b*step(x.r,.02);
    if(w>.3){float d=texture2D(N,p*.21+vec2(t*.017,-t*.011)).r-texture2D(N,p*.33+vec2(-t*.014,t*.019)).g,ca=pow(clamp(1.-abs(d)*4.6,0.,1.),4.);c+=ca*mix(vec3(.08),vec3(.20,.20,.17),so);}
    float tx=smoothstep(.25,.75,l.a+(n.g-.5)*.5);c=mix(c,lu*vec3(1.42,1.12,.60)+vec3(.05,.03,.0),tx*.80);
    if(F.w+K.y>.01){float dn=(n.r-.5)*.55+(n2-.5)*.22,wa=max(F.w*smoothstep(0.,.55,F.z-distance(vec2(p.x,f),F.xy)+dn),K.y*smoothstep(0.,.55,2.3-abs(-p.x*${City.S.toFixed(5)}+f*${City.C.toFixed(5)}-K.x)+dn))*(1.-smoothstep(.10,.34,z));
      if(wa>.01){float r1=texture2D(N,p*.62+vec2(t*.05,-t*.032)).r-texture2D(N,p*.83+vec2(-t*.041,t*.055)).g,r2=texture2D(N,vec2(p.x*.9,p.y*2.6)+vec2(t*.03,t*.02)).g,li=pow(clamp(1.-abs(r1)*7.,0.,1.),2.)*smoothstep(.35,.7,r2);vec3 ea=c*vec3(.30,.33,.25)+vec3(.085,.098,.072)+li*vec3(.30,.33,.31)+vec3(.05,.055,.055)*smoothstep(.45,.75,r2);float bo=smoothstep(.10,.20,wa)*smoothstep(.36,.22,wa);c=mix(c*(1.-.35*smoothstep(0.,.14,wa)),ea,smoothstep(.13,.30,wa)*.94)+bo*vec3(.20,.20,.17)*(.4+.6*step(.5,r2));}}
    float s=smoothstep(1.-snow,1.22-snow,n.r*.45+n2*.35+x.g*.34)*step(.01,snow)*(1.-w*.7);c=mix(c,mix(vec3(.86,.89,.93),vec3(1.0,.98,.94),so)*(.30+.80*sqrt(lu)+.08*n2),s*mix(.72,.60,k));
    c*=1.-.24*rain;c*=.90+.17*smoothstep(.36,.60,texture2D(N,p*.019+vec2(t*.0022,t*.0012)).r);
    if(nu>.004)c=nuit(c,vec2(p.x,f));float e=max(abs(p.x)-6.2,0.)*.55+max(p.y-25.5,0.)*.3+max(-3.5-p.y,0.)*.4;c=mix(c,vec3(.085,.080,.072),min(e,1.));
    c*=1.-.62*dot(q,q)*dot(q,q)*2.;gl_FragColor=vec4(c,1.);}`;
  const RVS = `attribute vec4 a;attribute vec4 b;uniform vec4 C;uniform vec2 E;varying vec4 v;varying float s;varying vec2 q;varying vec2 m;
  void main(){vec2 n=a.zw;float w=length(n);m=n/max(w,.001)*sign(b.x+.0001);vec2 p=a.xy+n*(1.+E.x/max(w,.001))+vec2(E.y,-E.y*.2);s=b.x;v=vec4(b.yzw,w);q=p;gl_Position=vec4((p-C.xy)/C.zw*2.,0.,1.);}`;
  /* racine : ecorce en relief eclairee par le meme soleil bas ; la seve y passe en lueur d'ambre ; sous un mur, il n'en reste que la lueur */
  const RFS = `varying vec4 v;varying float s;varying vec2 q;varying vec2 m;uniform vec4 BB,LL;uniform float t,mode,snow;uniform sampler2D X,L,N;${FOOT}${NUIT}
  void main(){
    float e=abs(s),al=smoothstep(1.,.82,e);vec2 g=vec2(q.x,q.y/${KY.toFixed(5)}),u=(g-BB.xy)/BB.zw;float f=foot(texture2D(X,u).rgb,g.y);
    vec4 l=texture2D(L,(vec2(g.x,f)-LL.xy)/LL.zw);float cache=step(f,g.y-.06)*step(l.g,.6),a=v.y,wi=max(0.,-v.z),fl=max(0.,v.z);
    float pu=fract(v.x*.36+t*.55),se=exp(-pow((pu-.5)*5.5,2.))*exp(-s*s*2.4)*min(1.,.55+fl*.22);
    if(cache>.5){if(mode<.5)discard;float d=exp(-s*s*3.)*(.26+.10*sin(v.x*9.))*(1.-wi*.8)+se*step(.01,fl)*.55;gl_FragColor=vec4(vec3(.80,.70,.52)*d*.55,d*.55);return;}
    if(mode<.5){gl_FragColor=vec4(.01,.02,.03,1.)*smoothstep(1.,.25,e)*.55;return;}
    float b0=texture2D(N,vec2(v.x*.62,s*.26*v.w*6.+v.x*.05)).b,b1=texture2D(N,vec2(v.x*.62,s*.26*v.w*6.+v.x*.05+.03)).b,n2=texture2D(N,q*.6).r;
    float h=s+(b0-b1)*.75*min(1.,a),zz=sqrt(max(.04,1.-min(e*e,.96))),li=clamp(dot(vec3(m*h,zz),normalize(vec3(-.66,.10,.74))),0.,1.);
    vec3 y=vec3(.93,.90,.79),o=mix(vec3(.46,.36,.25),vec3(.70,.57,.41),b0),d=mix(vec3(.24,.19,.15),vec3(.47,.39,.30),b0);
    vec3 c=mix(mix(y,o,smoothstep(.10,.95,a)),d,smoothstep(1.,2.,a));
    float ms=smoothstep(.46,.62,n2+.16*dot(m,vec2(-.6,.8))*s)*smoothstep(1.5,2.1,a);c=mix(c,mix(vec3(.17,.22,.09),vec3(.44,.50,.22),b0),ms*.45);
    c*=mix(vec3(.34,.35,.38),vec3(1.20,1.14,1.02),li);c*=.72+.28*smoothstep(1.,.6,e);
    c+=vec3(.62,.66,.60)*se*step(.01,fl)*(.62-.10*a);
    c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.0,.94,.90)*.8,wi);c=mix(c,vec3(.80,.88,1.),snow*smoothstep(.1,.8,s*m.y*.6+n2*.6)*.6);
    if(nu>.004)c=nuit(c,g);al*=1.-.45*wi;gl_FragColor=vec4(c*al,al);}`;
  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute vec2 f;uniform vec4 C;varying vec2 v;varying vec4 c;varying vec2 g;varying vec2 q;void main(){v=u;c=k;g=f;q=a;gl_Position=vec4((a-C.xy)/C.zw*2.,0.,1.);}';
  /* g.x : 0 normal, 0 a 1 fletri, negatif : pas de saison ; g.y : profondeur au sol (cache derriere les immeubles), -99 = toujours devant */
  const SFS = `varying vec2 v;varying vec4 c;varying vec2 g;varying vec2 q;uniform vec4 BB,LL,T;uniform sampler2D S,X,L;uniform float snow,rain;${FOOT}${NUIT}
  void main(){vec4 x=texture2D(S,v);if(x.a<.004)discard;float o=1.;
    if(g.y>-90.){vec2 p=vec2(q.x,q.y/${KY.toFixed(5)});vec3 y=texture2D(X,(p-BB.xy)/BB.zw).rgb;if(y.r>.02){float f=p.y-y.r*2.4996;if(f<g.y-.10){float r=texture2D(L,(vec2(p.x,f)-LL.xy)/LL.zw).g;o=mix(g.x<-1.5?0.:.26,1.,smoothstep(.3,.8,r));}}}
    if(g.x>=-.5){vec3 r=x.rgb/x.a;float lu=dot(r,vec3(.3,.55,.15)),lf=clamp((r.g-max(r.r*.98,r.b*1.2))*6.,0.,1.);
      r=mix(r,lu*T.rgb,lf*T.a);r=mix(r,vec3(.98,.95,.92)*(.30+.80*sqrt(lu)),snow*(smoothstep(.16,.62,lu)*.42+lf*.22));
      r=mix(r,vec3(lu)*vec3(1.02,.92,.84)*.85,max(g.x,0.)*.85);r*=1.-.2*rain;x.rgb=r*x.a;}
    if(nu>.004&&g.y>-90.)x.rgb=nuit(x.rgb,vec2(q.x,g.y+.15));gl_FragColor=vec4(x.rgb*c.rgb,x.a*c.a)*o;}`;
  const MAXQ = 1500, FL = 7, buf = new ArrayBuffer(MAXQ * 4 * FL * 4), F = new Float32Array(buf), U = new Uint32Array(buf);
  const VIEWS = []; for (let i = 0; i <= MAXQ; i++) VIEWS[i] = new Float32Array(buf, 0, i * 4 * FL);
  const MAXR = 15000, RF = 8, rb = new Float32Array(MAXR * RF); let rnv = 0;
  const lifeB = new Uint8Array(64 * 128 * 4);
  const lumB = new Uint8Array(64 * 128);
  let tJ, P, vbQuad, vbS, ibS, vbR, tL, tC = [null, null, null, null], nq = 0, atlasImg, carte = null, D = -99;
  const noise = (() => {
    const n = 256, d = new Uint8Array(n * n * 4), rnd = City.RNG(77), f = [new Float32Array(n * n), new Float32Array(n * n)];
    for (const a of f) { for (let o = a === f[0] ? 4 : 8, amp = .5; o <= 128; o *= 2, amp *= .55) { const g = new Float32Array(o * o).map(rnd), c = n / o; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = x / c, gy = y / c, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const x1 = (ix + 1) % o, y1 = (iy + 1) % o; a[y * n + x] += amp * ((g[iy * o + ix] * (1 - fx) + g[iy * o + x1] * fx) * (1 - fy) + (g[y1 * o + ix] * (1 - fx) + g[y1 * o + x1] * fx) * fy); } } let lo = 9, hi = -9; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo); }
    // canal b : ecorce, cretes etirees dans la longueur
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const w = f[0][y * n + x] * 26, r = Math.abs(((y + w + 6 * Math.sin(x / n * 6.2832 * 2)) / n * 9) % 1 * 2 - 1), k = f[1][((y * 3) % n) * n + ((x * 2) % n)]; d[(y * n + x) * 4 + 2] = Math.min(255, 255 * (.62 * Math.pow(r, .6) + .38 * k)); }
    for (let i = 0; i < n * n; i++) { d[i * 4] = f[0][i] * 255; d[i * 4 + 1] = f[1][i] * 255; d[i * 4 + 3] = 255; } return d;
  })();
  function tex(u, src, o = {}) {
    const t = o.t || gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.pre); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!o.flip);
    const f = o.rgb ? gl.RGB : gl.RGBA; if (o.w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src);
    const w = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.net ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.net ? gl.NEAREST : o.mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  function setup() {
    P = { g: prog(GVS, GFS, ['a'], 'C BB LL T t snow rain A B C_ X L N F K nu J'), r: prog(RVS, RFS, ['a', 'b'], 'C E t mode snow BB LL X L N nu J'), s: prog(SVS, SFS, ['a', 'u', 'k', 'f'], 'C S X L BB LL T snow rain nu J') };
    tex(0, atlasImg, { pre: 1, mip: 1 }); tex(6, noise, { w: 256, h: 256, rep: 1, mip: 1 }); tL = tex(5, lifeB, { w: 64, h: 128 }); tJ = null; lum(null); tC = [null, null, null, null]; poser(null);
    vbQuad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQuad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); vbR = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbR); gl.bufferData(gl.ARRAY_BUFFER, rb.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ibS = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [k, u, n] of [['g', 'A', 1], ['g', 'B', 2], ['g', 'C_', 3], ['g', 'X', 4], ['g', 'L', 5], ['g', 'N', 6], ['r', 'X', 4], ['r', 'L', 5], ['r', 'N', 6], ['s', 'S', 0], ['s', 'X', 4], ['s', 'L', 5], ['g', 'J', 7], ['r', 'J', 7], ['s', 'J', 7]]) { gl.useProgram(P[k].p); gl.uniform1i(P[k][u], n); }
    for (const k of ['g', 'r', 's']) { gl.useProgram(P[k].p); gl.uniform4f(P[k].BB, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); gl.uniform4f(P[k].LL, City.LX0, City.LY0, City.LW, City.LH); }
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', () => { setup(); size(); lost = false; if (G.revenu) G.revenu(); });
  /* images du quartier : quatre textures, envoyees hors du jeu. c = null : rien (petite texture noire) */
  const vide = new Uint8Array([8, 12, 18, 255]);
  function poser(c) { carte = !!c; ['a', 'b', 'c', 'x'].forEach((k, i) => { const o = { flip: 1, t: tC[i] }; if (c) tC[i] = tex(1 + i, c[k], Object.assign(o, { rgb: 1, net: k === 'x' })); else tC[i] = tex(1 + i, vide, Object.assign(o, { w: 1, h: 1 })); }); }
  function life(L, X, R, K) { for (let i = 0, j = 0; i < 8192; i++, j += 4) { lifeB[j] = L[i] * 255; lifeB[j + 1] = R[i] * 255; lifeB[j + 2] = K[i] * 255; lifeB[j + 3] = X[i] * 255; } gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tL); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 128, gl.RGBA, gl.UNSIGNED_BYTE, lifeB); }
  function lum(L) { if (L) for (let i = 0; i < 8192; i++) lumB[i] = L[i] * 255; if (!tJ) tJ = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tJ); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 128, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, lumB); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); }
  function size() {
    const W = cv.clientWidth || 360, H = cv.clientHeight || 780, s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q; cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0); V.cw = W; V.ch = H; gl.viewport(0, 0, cv.width, cv.height);
  }
  /* cadre la zone r (repere vue, au sol) entre les bandeaux ; x,y : tremblement ; o : la vue du joueur, quand il a bouge la carte (o.x, o.y : point au milieu de la fenetre ; o.z : grossissement) */
  function frame(r, x, y, o) {
    const h = r.h * KY + .4, f = Math.min(V.cw / r.w, (V.ch - V.top - V.bot) / h); V.f = f; let s = f, cx = r.x0 + r.w / 2, cy = (r.y0 + r.h / 2) * KY + .1;
    if (o && o.on) { const mi = Math.min(1, V.cw / (City.PX * 2 + .5) / f), k = o.k; o.z = Math.max(mi, Math.min(ZMAX, o.z)); s = f * o.z; borne(o, s); cx += (o.x - cx) * k; cy += (o.y - cy) * k; s = f + (s - f) * k; }
    V.s = s; V.w = V.cw / s; V.h = V.ch / s; V.x = cx + x; V.y = cy + (V.top - V.bot) / 2 / s + y;
  }
  const ZMAX = 3;
  /* on ne quitte pas la carte : le bord du quartier s'arrete au bord de la fenetre */
  function borne(o, s) {
    const w = V.cw / s / 2, h = (V.ch - V.top - V.bot) / s / 2, X = City.PX + .3, y0 = City.PY0 * KY - .5, y1 = City.PY1 * KY + 1.2;
    o.x = w >= X ? 0 : Math.max(w - X, Math.min(X - w, o.x)); o.y = h * 2 >= y1 - y0 ? (y0 + y1) / 2 : Math.max(y0 + h, Math.min(y1 - h, o.y));
  }
  const attr = n => { for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); }, u4 = (l, c) => gl.uniform4f(l, c[0], c[1], c[2], c[3]);
  function ground(e) {
    const p = P.g; gl.disable(gl.BLEND); gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbQuad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(p.C, V.x, V.y, V.w, V.h); u4(p.T, e.T); gl.uniform1f(p.t, e.t); gl.uniform1f(p.snow, e.snow); gl.uniform1f(p.rain, e.rain); gl.uniform1f(p.nu, e.nu); u4(p.F, e.F); gl.uniform2f(p.K, e.K[0], e.K[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  function rootsUp(n) { rnv = n; gl.bindBuffer(gl.ARRAY_BUFFER, vbR); if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, rb.subarray(0, n * RF)); }
  function roots(e, mode) {
    if (!rnv) return; const p = P.r; gl.useProgram(p.p); attr(2); gl.bindBuffer(gl.ARRAY_BUFFER, vbR); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.uniform4f(p.C, V.x, V.y, V.w, V.h); gl.uniform1f(p.t, e.t % 1000); gl.uniform1f(p.snow, e.snow); gl.uniform1f(p.mode, mode); gl.uniform1f(p.nu, e.nu); gl.uniform2f(p.E, mode ? 0 : .06, mode ? 0 : .07); gl.drawArrays(gl.TRIANGLE_STRIP, 0, rnv);
  }
  function flush(e) {
    if (!nq) return; const p = P.s; gl.useProgram(p.p); attr(4); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEWS[nq]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 28, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 16); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 28, 20);
    gl.uniform4f(p.C, V.x, V.y, V.w, V.h); u4(p.T, e.T); gl.uniform1f(p.snow, e.snow); gl.uniform1f(p.rain, e.rain); gl.uniform1f(p.nu, e.nu); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  /* couleur premultipliee ; a = 0 : additif */
  const rgba = (r, g, b, a) => ((a * 255 & 255) << 24 | (Math.min(1, b) * 255 & 255) << 16 | (Math.min(1, g) * 255 & 255) << 8 | (Math.min(1, r) * 255 & 255)) >>> 0;
  function vert(o, x, y, u, v, c, f) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; F[o + 5] = f; F[o + 6] = D; }
  function spr(S, x, y, sx, sy, rot, c, f, c2) {
    if (nq >= MAXQ || !S) return; const x0 = S.x0 * sx, x1 = S.x1 * sx, y0 = S.y0 * sy, y1 = S.y1 * sy, o = nq * 4 * FL; if (c2 === undefined) c2 = c;
    if (!rot) { if (x + Math.max(x0, x1) < V.x - V.w / 2 || x + Math.min(x0, x1) > V.x + V.w / 2 || y + y1 < V.y - V.h / 2 || y + y0 > V.y + V.h / 2) return; vert(o, x + x0, y + y0, S.u0, S.v1, c2, f); vert(o + 7, x + x1, y + y0, S.u1, S.v1, c2, f); vert(o + 14, x + x0, y + y1, S.u0, S.v0, c, f); vert(o + 21, x + x1, y + y1, S.u1, S.v0, c, f); }
    else { const co = Math.cos(rot), si = Math.sin(rot); vert(o, x + x0 * co - y0 * si, y + x0 * si + y0 * co, S.u0, S.v1, c2, f); vert(o + 7, x + x1 * co - y0 * si, y + x1 * si + y0 * co, S.u1, S.v1, c2, f); vert(o + 14, x + x0 * co - y1 * si, y + x0 * si + y1 * co, S.u0, S.v0, c, f); vert(o + 21, x + x1 * co - y1 * si, y + x1 * si + y1 * co, S.u1, S.v0, c, f); }
    nq++;
  }
  /* revele une image du bas vers le haut (k de 0 a 1), bord fondu */
  function rise(S, x, y, s, k, c, f) {
    if (nq >= MAXQ - 1 || k <= 0) return; if (k >= 1) return spr(S, x, y, s, s, 0, c, f); const h = S.y1 - S.y0, a = Math.max(0, k - .22), T = R2; T.x0 = S.x0; T.x1 = S.x1; T.u0 = S.u0; T.u1 = S.u1; const dv = S.v1 - S.v0;
    T.y0 = S.y0; T.y1 = S.y0 + h * a; T.v1 = S.v1; T.v0 = S.v1 - dv * a; if (a > 0) spr(T, x, y, s, s, 0, c, f); T.y0 = T.y1; T.v1 = T.v0; const b = Math.min(1, k); T.y1 = S.y0 + h * b; T.v0 = S.v1 - dv * b; spr(T, x, y, s, s, 0, 0, f, c);
  }
  const R2 = { x0: 0, x1: 0, y0: 0, y1: 0, u0: 0, u1: 0, v0: 0, v1: 0 };
  function quad(x0, y0, x1, y1, x2, y2, x3, y3, c) { if (nq >= MAXQ) return; const o = nq * 4 * FL, S = ATLAS.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2; vert(o, x0, y0, u, v, c, -1); vert(o + 7, x1, y1, u, v, c, -1); vert(o + 14, x2, y2, u, v, c, -1); vert(o + 21, x3, y3, u, v, c, -1); nq++; }
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function load() { atlasImg = await img(ATLAS_SRC); if (atlasImg.decode) await atlasImg.decode().catch(() => { }); setup(); size(); }
  return { V, B, KY, KZ, RF, MAXR, rb, load, img, size, frame, poser, life, lum, ground, rootsUp, roots, flush, spr, rise, quad, rgba, prof: d => { D = d; }, get lost() { return lost; }, get atlas() { return atlasImg; }, get plan() { return carte; }, cv };
})();
