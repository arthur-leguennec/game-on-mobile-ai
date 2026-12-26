'use strict';
/* Sept Générations - rendu WebGL. Trois appels de dessin : le socle, les pièces posées (reconstruites seulement
   quand la vallée change) et ce qui bouge. Aucun objet n'est alloué pendant une image. */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  /* vue : x0,y0 = coin bas gauche en unités ; w,h = taille ; css = pixels CSS par unité */
  const V = { x0: 0, y0: 0, w: 11, h: 24, css: 33, q: 1, W: 360, H: 800, bx: 0, by: 0, bs: 33 };
  /* environnement : tout ce que lisent les nuanceurs */
  const E = { t: 0, a: 0, b: 0, on: 0, fr: 0, br: 0, fl: 0, ia: 0, ib: 0, sat: 1, lac: -99, tr: 1, tg: 1, tb: 1, h0: [.9, .85, .75], h1: [.8, .7, .6], sx: 0, sy: 0 };
  const HP = 'precision highp float;\n', GR = 'uniform vec3 T;uniform float sat,lac,t;vec3 grade(vec3 c){return mix(vec3(dot(c,vec3(.3,.55,.15))),c,sat)*T;}\n';
  const POS = 'uniform vec4 V;vec4 P(vec2 a){return vec4((a-V.xy)/V.zw*2.-1.,0.,1.);}\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(k); gl.shaderSource(s, HP + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const TVS = POS + 'attribute vec2 a;varying vec2 p;void main(){p=V.xy+a*V.zw;gl_Position=vec4(a*2.-1.,0.,1.);}';
  const TFS = GR + `varying vec2 p;uniform sampler2D A,B,R;uniform vec3 H0,H1;uniform float on,fr,br,fl;uniform vec2 ic;
  void main(){
    vec2 uv=vec2(p.x/${GEO.W.toFixed(2)}+.5,(p.y-1.1)/${GEO.H.toFixed(2)}+.5);
    vec3 bg=mix(H1,H0,smoothstep(-10.,12.,p.y));
    vec4 c=vec4(0.);
    if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
      c=texture2D(A,uv);float k=0.;
      if(on>.5){k=smoothstep(-.7,.7,p.y-fr+sin(p.x*2.3)*.35);c=mix(c,texture2D(B,uv),k);}
      float r=texture2D(R,uv).r;
      if(fl>.01){vec2 d=vec2(.045,.022)*fl;r=max(r,max(max(texture2D(R,uv+vec2(d.x,0.)).r,texture2D(R,uv-vec2(d.x,0.)).r),max(texture2D(R,uv+vec2(d.x*.5,d.y)).r,texture2D(R,uv-vec2(d.x*.5,d.y)).r)));r*=step(-6.8,p.y)+step(uv.x,.55)*step(.47,uv.x)*step(p.y,-6.8);}
      if(r>.02){
        float w=sin(p.y*8.+t*2.6+sin(p.x*6.+t*.8)*1.5),z=sin(p.x*9.-p.y*3.+t*1.7);
        vec3 q=mix(c.rgb,vec3(.27,.50,.50),fl*.8);q=mix(q,vec3(.42,.30,.19)*(.85+.2*z*w),br*.8)*(1.+.10*w*z)+vec3(.9,1.,.95)*pow(max(0.,w*z),6.)*.30;
        c.rgb=mix(c.rgb,q,r*(1.-mix(ic.x,ic.y,k)*.9));
      }
      float L=lac-p.y+.02*p.x*p.x;
      if(L>0.&&p.y>-6.85+.10*p.x*p.x*.2){float w=sin(p.y*14.+t*1.4+sin(p.x*3.+t*.5)*2.);c.rgb=mix(c.rgb,vec3(.20,.38,.44)*(1.+.07*w)+vec3(.12,.14,.12)*smoothstep(.35,.0,L),.9*smoothstep(0.,.25,L)*c.a);}
    }
    gl_FragColor=vec4(grade(c.rgb+bg*(1.-c.a)),1.);}`;
  const SVS = POS + 'uniform float t;attribute vec2 a,u;attribute vec4 k;attribute float f;varying vec2 v,p;varying vec4 c;void main(){v=u;c=k;p=a;vec2 q=a;q.x+=(sin(t*1.5+a.x*.9+a.y*.6)+.4*sin(t*3.7+a.x*2.1))*f;gl_Position=P(q);}';
  /* alpha prémultiplié ; k.a = 0 donne un mélange additif dans le même lot */
  const SFS = GR + 'varying vec2 v,p;varying vec4 c;uniform sampler2D A;void main(){vec4 x=texture2D(A,v)*c;float k=smoothstep(0.,.25,lac-p.y+.02*p.x*p.x)*.96;gl_FragColor=vec4(grade(x.rgb),x.a)*(1.-k);}';
  const FL = 6, STAT = lot(1500), DYN = lot(520);
  function lot(n) { const b = new ArrayBuffer(n * 4 * FL * 4); return { n: 0, max: n, F: new Float32Array(b), U: new Uint32Array(b), vb: null, up: 0 }; }
  let P, vq, ib, lost = false, tx = [], im = {};
  function tex(src, flip) {
    const k = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, k);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!flip);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const [a, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    return k;
  }
  function setup() {
    const U = 'V T sat lac t A';
    P = { ter: prog(TVS, TFS, ['a'], U + ' B R H0 H1 on fr br fl ic'), spr: prog(SVS, SFS, ['a', 'u', 'k', 'f'], U) };
    tx = [tex(im.atlas), tex(im.sol0, 1), tex(im.sol1, 1), tex(im.sol2, 1), tex(im.sol3, 1), tex(im.masque, 1)];
    vq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    for (const l of [STAT, DYN]) { l.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, l.vb); gl.bufferData(gl.ARRAY_BUFFER, l.F.byteLength, gl.DYNAMIC_DRAW); l.up = 1; }
    const ix = new Uint16Array(STAT.max * 6); for (let i = 0, j = 0; i < STAT.max; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.ter.p); gl.uniform1i(P.ter.A, 1); gl.uniform1i(P.ter.B, 2); gl.uniform1i(P.ter.R, 3);
    gl.useProgram(P.spr.p); gl.uniform1i(P.spr.A, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx[0]); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tx[5]);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); size(); lost = false; });
  function size() {
    const W = V.W = innerWidth || 360, H = V.H = innerHeight || 640, s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q;
    cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0); gl.viewport(0, 0, cv.width, cv.height);
  }
  const attr = n => { for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); };
  function common(p) { gl.uniform4f(p.V, V.x0 + E.sx, V.y0 + E.sy, V.w, V.h); gl.uniform3f(p.T, E.tr, E.tg, E.tb); gl.uniform1f(p.sat, E.sat); gl.uniform1f(p.lac, E.lac); gl.uniform1f(p.t, E.t); }
  function draw() {
    if (lost) return; const p = P.ter; gl.disable(gl.BLEND); gl.useProgram(p.p); attr(1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx[1 + E.a]); if (E.on) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tx[1 + E.b]); }
    gl.bindBuffer(gl.ARRAY_BUFFER, vq); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); common(p);
    gl.uniform3f(p.H0, E.h0[0], E.h0[1], E.h0[2]); gl.uniform3f(p.H1, E.h1[0], E.h1[1], E.h1[2]); gl.uniform1f(p.on, E.on); gl.uniform1f(p.fr, E.fr); gl.uniform1f(p.br, E.br); gl.uniform1f(p.fl, E.fl); gl.uniform2f(p.ic, E.a === 3 ? 1 : 0, E.b === 3 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
    gl.useProgram(P.spr.p); common(P.spr); attr(4); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); one(STAT); DYN.up = 1; one(DYN);
  }
  function one(l) {
    if (!l.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, l.vb);
    if (l.up) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, sub(l)); l.up = 0; }
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
    gl.drawElements(gl.TRIANGLES, l.n * 6, gl.UNSIGNED_SHORT, 0);
  }
  /* vues par paliers de 32 pièces, créées une seule fois */
  function sub(l) { const k = Math.min(Math.ceil(l.n / 32), Math.floor(l.max / 32)); if (!l.v) l.v = []; return k * 32 >= l.n ? l.v[k] || (l.v[k] = new Float32Array(l.F.buffer, 0, k * 32 * 4 * FL)) : l.F; }
  const rgba = (r, g, b, a) => ((a * 255 & 255) << 24 | (Math.min(1, b) * 255 & 255) << 16 | (Math.min(1, g) * 255 & 255) << 8 | (Math.min(1, r) * 255 & 255)) >>> 0, BLANC = 0xffffffff;
  /* pose la pièce S ; sw : balancement du haut */
  function put(l, S, x, y, sx, sy, rot, c, sw) {
    if (l.n >= l.max || !S) return; const F = l.F, U = l.U; let o = l.n * 24; const X0 = S[0] * sx, X1 = S[2] * sx, Y0 = S[1] * sy, Y1 = S[3] * sy;
    let ax = X0, ay = Y0, bx = X1, by = Y0, cx = X0, cy = Y1, dx = X1, dy = Y1;
    if (rot) { const k = Math.cos(rot), s = Math.sin(rot); ax = X0 * k - Y0 * s; ay = X0 * s + Y0 * k; bx = X1 * k - Y0 * s; by = X1 * s + Y0 * k; cx = X0 * k - Y1 * s; cy = X0 * s + Y1 * k; dx = X1 * k - Y1 * s; dy = X1 * s + Y1 * k; }
    F[o] = x + ax; F[o + 1] = y + ay; F[o + 2] = S[4]; F[o + 3] = S[5]; U[o + 4] = c; F[o + 5] = 0; o += 6;
    F[o] = x + bx; F[o + 1] = y + by; F[o + 2] = S[6]; F[o + 3] = S[5]; U[o + 4] = c; F[o + 5] = 0; o += 6;
    F[o] = x + cx; F[o + 1] = y + cy; F[o + 2] = S[4]; F[o + 3] = S[7]; U[o + 4] = c; F[o + 5] = sw; o += 6;
    F[o] = x + dx; F[o + 1] = y + dy; F[o + 2] = S[6]; F[o + 3] = S[7]; U[o + 4] = c; F[o + 5] = sw; l.n++;
  }
  const img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('image ' + n)); i.src = 'img/' + n + '.webp'; });
  async function load() {
    const L = ['atlas', 'sol0', 'sol1', 'sol2', 'sol3', 'masque', 'visages'], R = await Promise.all(L.map(img));
    await Promise.all(R.map(i => i.decode ? i.decode().catch(() => { }) : 0)); L.forEach((n, i) => im[n] = R[i]); setup(); size();
  }
  return { V, E, STAT, DYN, im, load, size, draw, put, rgba, BLANC, cv, get lost() { return lost; } };
})();
