'use strict';
/* Racines - rendu WebGL. Trois programmes : le sol (beton qui verdit), les racines (rubans), les images.
   Rien n'est alloue pendant une image. Repere ecran : x en unites de rue, y = profondeur * KY + hauteur * KZ. */
const G = (() => {
  const cv = document.getElementById('c'), gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const KY = Math.sin(58 * Math.PI / 180), KZ = Math.cos(58 * Math.PI / 180);
  const V = { x: 0, y: 0, w: 10, h: 22, s: 40, q: 1, top: 96, bot: 104 };            // centre et taille de la vue
  const B = { x0: -7.4, x1: 7.4, y0: -6, y1: 29 };                                   // sol peint, en unites au sol
  let lost = false; const HP = 'precision highp float;\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, HP + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const GVS = `attribute vec2 a;uniform vec4 C;varying vec2 p;void main(){p=C.xy+(a-.5)*C.zw;p.y/=${KY.toFixed(5)};gl_Position=vec4(a*2.-1.,0.,1.);}`;
  const GFS = `varying vec2 p;uniform vec4 BB,LL;uniform vec3 S1,S2;uniform float t,snow,rain,zen;uniform sampler2D B,M,L,H,N;
  void main(){
    vec2 b=(p-BB.xy)/BB.zw;vec3 g=texture2D(B,b).rgb;vec3 m=texture2D(M,b).rgb;
    vec4 l=texture2D(L,(p-LL.xy)/LL.zw);
    vec4 n=texture2D(N,p*.115);float n2=texture2D(N,p*.47).g;
    float v=l.r+(n.r-.5)*.34+(n2-.5)*.26+m.r*.22*step(.02,l.r)-m.g*.55;
    float k=smoothstep(.40,.50,v),ao=smoothstep(.20,.44,v)*(1.-k);
    vec3 h=texture2D(H,p*vec2(.1667,.1667)).rgb;
    float lu=dot(h,vec3(.35,.5,.15)),sa=max(h.r,max(h.g,h.b))-h.g;
    vec3 gz=mix(S1,S2,.18+.55*smoothstep(.25,.75,n.g*.6+n.r*.4))*(.62+.62*lu);
    h=mix(gz,h,min(.55,sa*5.));
    h*=.72+.24*smoothstep(.5,.95,v);
    g=mix(g,g*vec3(.80,.86,.62),ao*.9);g*=1.-.30*ao;
    vec3 c=mix(g,h,k);
    float w=m.g;
    if(w>.02){float a=texture2D(N,p*.21+vec2(t*.017,-t*.011)).r,d=texture2D(N,p*.33+vec2(-t*.014,t*.019)).g;float ca=pow(clamp(1.-abs(a-d)*4.6,0.,1.),4.);
      vec3 e=mix(vec3(.05,.27,.34),vec3(.09,.42,.44),a)+ca*vec3(.30,.42,.36)*.6;c=mix(c,e,w);}
    float x=smoothstep(.25,.75,l.a+(n.g-.5)*.5);
    c=mix(c,dot(c,vec3(.33))*vec3(1.05,.86,1.10)*.8+vec3(.09,.0,.10),x*.72);
    float s=smoothstep(1.-snow,1.25-snow,n.r*.5+n2*.35+.28-w*.6);c=mix(c,vec3(.90,.94,1.)*(.86+.14*n2),s*step(.01,snow)*.90);
    c*=1.-.26*rain;c+=rain*.05*n2;
    float cl=texture2D(N,p*.019+vec2(t*.0022,t*.0012)).r;c*=.90+.17*smoothstep(.36,.60,cl);
    float q=max(abs(p.x)-6.1,0.);c*=1.-min(q*.25,.6);
    gl_FragColor=vec4(c,1.);}`;
  const RVS = `attribute vec4 a;attribute vec4 b;uniform vec4 C;uniform vec2 E;varying vec4 v;varying float s;varying vec2 q;
  void main(){vec2 n=a.zw;float w=length(n);vec2 p=a.xy+n*(1.+E.x/max(w,.001))+vec2(E.y,-E.y);s=b.x;v=vec4(b.yzw,w);q=p;gl_Position=vec4((p-C.xy)/C.zw*2.,0.,1.);}`;
  const RFS = `varying vec4 v;varying float s;varying vec2 q;uniform float t,mode,snow;uniform vec3 S1;uniform sampler2D N;
  void main(){
    float e=abs(s),al=smoothstep(1.,.80,e);float in_=step(4.,v.z),f=v.z-in_*8.;float wi=max(0.,-f);
    if(mode<.5){gl_FragColor=vec4(.05,.07,.12,1.)*smoothstep(1.,.3,e)*.42;return;}
    if(mode>1.5&&in_<.5)discard;
    float n=texture2D(N,vec2(v.x*.55,s*.09+v.x*.02)).g,n2=texture2D(N,q*.6).r;
    float z=sqrt(max(0.,1.-e*e)),li=.46+.62*clamp(z*.75+s*.42,0.,1.);
    float a=v.y;
    vec3 y=vec3(.93,.90,.66),o=mix(vec3(.50,.31,.17),vec3(.66,.44,.26),n),d=mix(vec3(.24,.15,.09),vec3(.44,.30,.18),n);
    vec3 c=mix(mix(y,o,smoothstep(.12,1.,a)),d,smoothstep(1.,2.,a));
    c*=mix(1.,.62+.72*n,min(1.,a*.8));
    float ms=smoothstep(.50,.60,n2+.12*s)*smoothstep(1.7,2.1,a);c=mix(c,S1*(.55+.7*n),ms*.85);
    c*=li;
    if(f>.01){float u=fract(v.x*.42+t*.62),g=exp(-pow((u-.5)*6.5,2.))*exp(-s*s*2.2);c+=vec3(.12,.62,.86)*g*min(1.,.5+f*.25)*(1.-.25*a*.5);}
    c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.05,.92,.82),wi);c=mix(c,vec3(.93,.96,1.),snow*smoothstep(.1,.8,s*.6+n2*.6)*.6);
    if(mode>1.5){al*=.62;c=c*.7+vec3(.12,.17,.05);}
    al*=1.-.45*wi;gl_FragColor=vec4(c*al,al);}`;
  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute float f;uniform vec4 C;varying vec2 v;varying vec4 c;varying float g;void main(){v=u;c=k;g=f;gl_Position=vec4((a-C.xy)/C.zw*2.,0.,1.);}';
  /* f : 0 normal, 1 a 2 grise (fletri), negatif : ne pas teinter le feuillage (interface, effets) */
  const SFS = `varying vec2 v;varying vec4 c;varying float g;uniform sampler2D T;uniform vec3 S1,S2;uniform float snow,rain;
  void main(){vec4 x=texture2D(T,v);if(x.a<.004)discard;
    if(g>=-.5){vec3 q=x.rgb/x.a;float lu=dot(q,vec3(.35,.5,.15)),lf=clamp((q.g-max(q.r*1.02,q.b*1.15))*7.,0.,1.);if(g<0.)lf*=.35;
      vec3 z=mix(q*S1*1.9,mix(S1,S2,smoothstep(.10,.60,lu))*lu*2.0,.62);q=mix(q,z,lf);
      q=mix(q,vec3(.93,.96,1.)*(.55+.45*smoothstep(.0,.55,lu)),snow*(smoothstep(.12,.62,lu)*.55+lf*.28));
      q=mix(q,vec3(lu)*vec3(1.04,.93,.82),max(g,0.)*.85);q*=1.-.2*rain;x.rgb=q*x.a;}
    gl_FragColor=vec4(x.rgb*c.rgb,x.a*c.a);}`;
  const MAXQ = 1500, FL = 6, buf = new ArrayBuffer(MAXQ * 4 * FL * 4), F = new Float32Array(buf), U = new Uint32Array(buf);
  const VIEWS = []; for (let i = 0; i <= MAXQ; i++) VIEWS[i] = new Float32Array(buf, 0, i * 4 * FL);
  const MAXR = 15000, RF = 8, rb = new Float32Array(MAXR * RF); let rnv = 0;
  const lifeB = new Uint8Array(64 * 128 * 4);
  let P, vbQuad, vbS, ibS, vbR, tL, tB, tM, nq = 0, atlasImg, grassImg, baseC = null, maskC = null;
  const noise = (() => {
    const n = 256, d = new Uint8Array(n * n * 4), rnd = City.RNG(77), f = [new Float32Array(n * n), new Float32Array(n * n)];
    for (const a of f) { for (let o = a === f[0] ? 4 : 8, amp = .5; o <= 128; o *= 2, amp *= .55) { const g = new Float32Array(o * o).map(rnd), c = n / o; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = x / c, gy = y / c, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const x1 = (ix + 1) % o, y1 = (iy + 1) % o; a[y * n + x] += amp * ((g[iy * o + ix] * (1 - fx) + g[iy * o + x1] * fx) * (1 - fy) + (g[y1 * o + ix] * (1 - fx) + g[y1 * o + x1] * fx) * fy); } } let lo = 9, hi = -9; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo); }
    for (let i = 0; i < n * n; i++) { d[i * 4] = f[0][i] * 255; d[i * 4 + 1] = f[1][i] * 255; d[i * 4 + 2] = rnd() * 255; d[i * 4 + 3] = 255; } return d;
  })();
  function tex(u, src, o = {}) {
    const t = o.t || gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.pre); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!o.flip);
    const f = o.rgb ? gl.RGB : gl.RGBA; if (o.w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src);
    const w = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  function setup() {
    P = { g: prog(GVS, GFS, ['a'], 'C BB LL S1 S2 t snow rain zen B M L H N'), r: prog(RVS, RFS, ['a', 'b'], 'C E t mode snow S1 N'), s: prog(SVS, SFS, ['a', 'u', 'k', 'f'], 'C T S1 S2 snow rain') };
    tex(0, atlasImg, { pre: 1, mip: ATLAS_H === 2048 || ATLAS_H === 4096 }); tex(4, grassImg, { rep: 1, mip: 1, rgb: 1 }); tex(5, noise, { w: 256, h: 256, rep: 1, mip: 1 }); tL = tex(3, lifeB, { w: 64, h: 128 }); tB = tM = null; if (baseC) base(baseC, maskC);
    vbQuad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQuad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); vbR = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbR); gl.bufferData(gl.ARRAY_BUFFER, rb.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ibS = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [k, u, n] of [['g', 'B', 1], ['g', 'M', 2], ['g', 'L', 3], ['g', 'H', 4], ['g', 'N', 5], ['r', 'N', 5], ['s', 'T', 0]]) { gl.useProgram(P[k].p); gl.uniform1i(P[k][u], n); }
    gl.useProgram(P.g.p); gl.uniform4f(P.g.BB, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); gl.uniform4f(P.g.LL, City.LX0, City.LY0, City.LW, City.LH);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', () => { setup(); size(); rootsDirty = true; lost = false; });
  let rootsDirty = true;
  const base = (c, m) => { baseC = c; maskC = m; tB = tex(1, c, { flip: 1, mip: 1, rgb: 1, t: tB }); tM = tex(2, m, { flip: 1, mip: 1, rgb: 1, t: tM }); };
  function life(L, X) { for (let i = 0, j = 0; i < 8192; i++, j += 4) { lifeB[j] = L[i] * 255; lifeB[j + 3] = X[i] * 255; } gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tL); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 128, gl.RGBA, gl.UNSIGNED_BYTE, lifeB); }
  function size() {
    const W = cv.clientWidth || 360, H = cv.clientHeight || 780, s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q; cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0); V.cw = W; V.ch = H; gl.viewport(0, 0, cv.width, cv.height);
  }
  /* cadre la zone r (repere vue, au sol) entre les bandeaux ; x,y : tremblement */
  function frame(r, x, y) { const h = r.h * KY + .4, f = Math.min(V.cw / r.w, (V.ch - V.top - V.bot) / h); V.s = f; V.w = V.cw / f; V.h = V.ch / f; V.x = r.x0 + r.w / 2 + x; V.y = (r.y0 + r.h / 2) * KY + .1 + (V.top - V.bot) / 2 / f + y; }
  const attr = n => { for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); }, u3 = (l, c) => gl.uniform3f(l, c[0], c[1], c[2]);
  function ground(e) {
    const p = P.g; gl.disable(gl.BLEND); gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbQuad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(p.C, V.x, V.y, V.w, V.h); u3(p.S1, e.g1); u3(p.S2, e.g2); gl.uniform1f(p.t, e.t); gl.uniform1f(p.snow, e.snow); gl.uniform1f(p.rain, e.rain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  function rootsUp(n) { rnv = n; gl.bindBuffer(gl.ARRAY_BUFFER, vbR); if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, rb.subarray(0, n * RF)); }
  function roots(e, mode) {
    if (!rnv) return; const p = P.r; gl.useProgram(p.p); attr(2); gl.bindBuffer(gl.ARRAY_BUFFER, vbR); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.uniform4f(p.C, V.x, V.y, V.w, V.h); gl.uniform1f(p.t, e.t % 1000); gl.uniform1f(p.snow, e.snow); u3(p.S1, e.s1); gl.uniform1f(p.mode, mode); gl.uniform2f(p.E, mode ? 0 : .05, mode ? 0 : .035); gl.drawArrays(gl.TRIANGLE_STRIP, 0, rnv);
  }
  function flush(e) {
    if (!nq) return; const p = P.s; gl.useProgram(p.p); attr(4); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEWS[nq]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
    gl.uniform4f(p.C, V.x, V.y, V.w, V.h); u3(p.S1, e.s1); u3(p.S2, e.s2); gl.uniform1f(p.snow, e.snow); gl.uniform1f(p.rain, e.rain); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  /* couleur premultipliee ; a = 0 : additif */
  const rgba = (r, g, b, a) => ((a * 255 & 255) << 24 | (Math.min(1, b) * 255 & 255) << 16 | (Math.min(1, g) * 255 & 255) << 8 | (Math.min(1, r) * 255 & 255)) >>> 0;
  function vert(o, x, y, u, v, c, f) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; F[o + 5] = f; }
  function spr(S, x, y, sx, sy, rot, c, f, c2) {
    if (nq >= MAXQ || !S) return; const x0 = S.x0 * sx, x1 = S.x1 * sx, y0 = S.y0 * sy, y1 = S.y1 * sy, o = nq * 4 * FL; if (c2 === undefined) c2 = c;
    if (!rot) { if (x + Math.max(x0, x1) < V.x - V.w / 2 || x + Math.min(x0, x1) > V.x + V.w / 2 || y + y1 < V.y - V.h / 2 || y + y0 > V.y + V.h / 2) return; vert(o, x + x0, y + y0, S.u0, S.v1, c2, f); vert(o + 6, x + x1, y + y0, S.u1, S.v1, c2, f); vert(o + 12, x + x0, y + y1, S.u0, S.v0, c, f); vert(o + 18, x + x1, y + y1, S.u1, S.v0, c, f); }
    else { const co = Math.cos(rot), si = Math.sin(rot); vert(o, x + x0 * co - y0 * si, y + x0 * si + y0 * co, S.u0, S.v1, c2, f); vert(o + 6, x + x1 * co - y0 * si, y + x1 * si + y0 * co, S.u1, S.v1, c2, f); vert(o + 12, x + x0 * co - y1 * si, y + x0 * si + y1 * co, S.u0, S.v0, c, f); vert(o + 18, x + x1 * co - y1 * si, y + x1 * si + y1 * co, S.u1, S.v0, c, f); }
    nq++;
  }
  /* revele une image du bas vers le haut (k de 0 a 1), bord fondu */
  function rise(S, x, y, s, k, c, f) {
    if (nq >= MAXQ - 1 || k <= 0) return; if (k >= 1) return spr(S, x, y, s, s, 0, c, f); const h = S.y1 - S.y0, a = Math.max(0, k - .22), T = R2; T.x0 = S.x0; T.x1 = S.x1; T.u0 = S.u0; T.u1 = S.u1; const dv = S.v1 - S.v0;
    T.y0 = S.y0; T.y1 = S.y0 + h * a; T.v1 = S.v1; T.v0 = S.v1 - dv * a; if (a > 0) spr(T, x, y, s, s, 0, c, f); T.y0 = T.y1; T.v1 = T.v0; const b = Math.min(1, k); T.y1 = S.y0 + h * b; T.v0 = S.v1 - dv * b; spr(T, x, y, s, s, 0, 0, f, c);
  }
  const R2 = { x0: 0, x1: 0, y0: 0, y1: 0, u0: 0, u1: 0, v0: 0, v1: 0 };
  function quad(x0, y0, x1, y1, x2, y2, x3, y3, c) { if (nq >= MAXQ) return; const o = nq * 4 * FL, S = ATLAS.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2; vert(o, x0, y0, u, v, c, -1); vert(o + 6, x1, y1, u, v, c, -1); vert(o + 12, x2, y2, u, v, c, -1); vert(o + 18, x3, y3, u, v, c, -1); nq++; }
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function load() { [atlasImg, grassImg] = await Promise.all([img(ATLAS_SRC), img(GRASS_SRC)]); for (const i of [atlasImg, grassImg]) if (i.decode) await i.decode().catch(() => { }); setup(); size(); }
  return { V, B, KY, KZ, RF, MAXR, rb, load, size, frame, base, life, ground, rootsUp, roots, flush, spr, rise, quad, rgba, get lost() { return lost; }, get atlas() { return atlasImg; }, cv };
})();
