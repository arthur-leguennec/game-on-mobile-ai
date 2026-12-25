'use strict';
/* Marelune - rendu WebGL. Aucun objet n'est alloue pendant une image : tout est prealloue ici. */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { w: 18, h: 40, s: 40, sea: 15, hz: 17.2, q: 1 };   // vue en metres, s = pixels par metre
  let lost = false;
  const HP = 'precision highp float;\n';

  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t);
      gl.shaderSource(s, HP + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    const o = { p };
    for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u);
    return o;
  }

  const QUAD = 'attribute vec2 a;uniform vec2 V;varying vec2 p;void main(){p=a*V;gl_Position=vec4(a*2.-1.,0.,1.);}';

  const SKY = `varying vec2 p;uniform vec2 V,M;uniform vec3 C0,C1,C2,W0,GL;uniform float hz,t,dawn,mw,au,ma,cx,fl;uniform sampler2D N;
  void main(){
    float y=(p.y-hz)/(V.y-hz);vec3 c;
    float md=distance(p,M);
    if(y>0.){
      c=mix(mix(C2,C1,smoothstep(0.,.40,y)),C0,smoothstep(.30,1.,y));
      vec2 q=vec2(p.x+cx*.02,p.y)/15.;
      float st=texture2D(N,q).a+.7*texture2D(N,q*1.7+.37).a;
      float tw=.55+.45*sin(t*1.6+p.x*3.1+p.y*5.3);
      float night=1.-dawn;
      vec2 r=vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)/V.y;
      if(mw>.01){float b=texture2D(N,r*1.3+vec2(cx*.0006,0.)).r*.6+texture2D(N,r*4.).g*.4;
        float band=exp(-pow((r.y-.42+.10*b)*6.5,2.));
        c+=mw*night*band*(vec3(.36,.30,.62)*b*b*1.7+vec3(.5,.34,.24)*pow(b,5.)*2.2);st*=1.+band*2.*mw;}
      c+=st*tw*night*smoothstep(.02,.35,y)*vec3(.95,.97,1.);
      if(au>.01){float n=texture2D(N,vec2(p.x*.016+cx*.0008+t*.006,.13)).r;
        float n2=texture2D(N,vec2(p.x*.045-t*.012,.61)).g;
        float d=y-(.20+.42*n);
        float f=smoothstep(-.015,.02,d)*exp(-max(d,0.)*(5.+4.*n2));
        c+=au*night*f*(.35+.9*n2)*mix(vec3(.16,.95,.62),vec3(.50,.28,.95),clamp(d*3.2,0.,1.))*.75;}
      vec2 sp=vec2(V.x*.12,hz-2.5+dawn*5.5);
      float sd=distance(p,sp);
      c+=dawn*dawn*(vec3(1.,.62,.30)*.55*exp(-sd*.13)+vec3(1.,.9,.7)*smoothstep(1.75,1.5,sd));
    }else{
      float d=hz-p.y;
      c=mix(C2*.62+W0*.12,W0,clamp(d*.42,0.,1.));
      float g=texture2D(N,vec2(p.x*.07+cx*.004,d*.9-t*.03)).g*texture2D(N,vec2(p.x*.11-t*.02,d*1.3)).r;
      c+=GL*smoothstep(.20,.42,g)*exp(-abs(p.x-M.x)*(.62/(.6+min(d,2.)*.5)))*1.5*exp(-max(d-1.5,0.)*.7)*ma;
      c+=C2*smoothstep(.26,.5,g)*.35;
    }
    c+=GL*(.42*exp(-md*.20)+.30*exp(-md*.62))*ma*(1.-dawn)*(1.-.4*dawn);
    c+=fl*vec3(.45,.48,.62)*smoothstep(-.3,1.,y);
    c+=(texture2D(N,gl_FragCoord.xy/256.).b-.5)/140.;
    gl_FragColor=vec4(c,1.);}`;

  const WVS = 'attribute vec4 a;uniform vec2 V;varying vec3 q;varying float l;void main(){q=vec3(a.xy,a.z);l=a.w;gl_Position=vec4(a.x/V.x*2.-1.,a.y/V.y*2.-1.,0.,1.);}';
  const WFS = `varying vec3 q;varying float l;uniform vec3 W0,W1,GL,AC;uniform vec2 M;uniform float t,cx,al,ma,bio,dawn;uniform sampler2D N;
  void main(){
    float d=q.z,x=q.x+cx;
    float k=1.-exp(-d*.20);
    vec3 c=mix(W0,W1,k);
    float mx=abs(q.x-M.x);
    float col=exp(-mx*mx*.035);
    vec2 uv=vec2(x*.085,d*.10);
    float a1=texture2D(N,uv+vec2(t*.021,t*.013)).r,a2=texture2D(N,uv*1.31+vec2(-t*.017,t*.019)).r;
    float ca=pow(clamp(1.-abs(a1-a2)*4.2,0.,1.),2.5);
    c+=ca*exp(-d*.30)*(W0*.42+GL*(.03+.22*col*ma));
    float ray=texture2D(N,vec2((q.x-(q.x-M.x)*min(d,14.)*.028)*.055+cx*.01,t*.012)).g;
    c+=GL*ma*col*ray*ray*exp(-d*.12)*.42;
    c+=GL*l*exp(-d*.75)*.34;
    float sp=texture2D(N,vec2(x*.14,d*.14+t*.008)).a;
    c+=AC*sp*bio*(.5+.5*sin(t*2.+x*1.7+d))*smoothstep(.2,2.,d)*1.6;
    float n=texture2D(N,vec2(x*.12-t*.05,.4)).r;
    float foam=smoothstep(.10+.10*n,.03,d);
    float foam2=smoothstep(.05,.0,abs(d-.26-.22*n))*.35;
    c=mix(c,mix(GL,vec3(1.),.55)*(.75+.25*ma),(foam*.85+foam2)*al);
    float A=mix(.50,.985,1.-exp(-d*.55));
    A=max(A,foam*.9);
    A=mix(1.,A,al);
    c+=(texture2D(N,gl_FragCoord.xy/256.).b-.5)/140.;
    gl_FragColor=vec4(c*A,A);}`;

  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute float f;uniform vec2 V;varying vec2 v;varying vec4 c;varying float g;void main(){v=u;c=k;g=f;gl_Position=vec4(a/V*2.-1.,0.,1.);}';
  /* alpha premultiplie : k.a = 0 donne un melange additif dans le meme lot */
  const SFS = 'varying vec2 v;varying vec4 c;varying float g;uniform sampler2D T;uniform vec3 F;void main(){vec4 x=texture2D(T,v);gl_FragColor=vec4(mix(x.rgb*c.rgb,F*x.a*max(c.a,.0),g),x.a*c.a);}';

  const MFS = `varying vec2 p;uniform vec4 R;uniform float ph,gold,al,dawn;uniform sampler2D T;
  void main(){vec2 n=(p-R.xy)/R.z;float r=dot(n,n);if(r>1.1)discard;
    float z=sqrt(max(0.,1.-r));vec3 N=vec3(n,z);
    vec3 L=vec3(sin(ph),.16*sin(ph),cos(ph));
    float a=texture2D(T,n*.5*(1.-.10*(1.-z))+.5).r;
    float lit=smoothstep(-.06,.34,dot(N,L));
    vec3 hi=gold<0.?mix(vec3(.93,.95,1.),vec3(1.,.30,.16),-gold):mix(vec3(.93,.95,1.),vec3(1.,.86,.52),gold);
    vec3 c=hi*(.42+.78*a)*lit*(.80+.20*z)*1.08+vec3(.17,.20,.36)*(.5+.7*a)*(1.-lit);
    float e=smoothstep(1.02,.95,r)*al;
    gl_FragColor=vec4(c*e,e*mix(1.,.55,dawn));}`;

  const MAXQ = 1400, FL = 6;
  const buf = new ArrayBuffer(MAXQ * 4 * FL * 4), F = new Float32Array(buf), U = new Uint32Array(buf);
  const NC = 97, wv = new Float32Array(NC * 8);
  let P, vbQuad, vbS, ibS, vbW, tA, tM, tN, nq = 0, atlasImg, moonImg;

  /* bruit repetable : r,g = fbm, b = grain, a = etoiles */
  function noiseTex() {
    const n = 256, d = new Uint8Array(n * n * 4), rnd = Math.random;
    const f = [new Float32Array(n * n), new Float32Array(n * n)];
    for (const a of f) for (let o = 4, amp = .5; o <= 64; o *= 2, amp *= .5) {
      const g = new Float32Array(o * o).map(rnd), c = n / o;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let gx = x / c, gy = y / c, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const x1 = (ix + 1) % o, y1 = (iy + 1) % o;
        a[y * n + x] += amp * ((g[iy * o + ix] * (1 - fx) + g[iy * o + x1] * fx) * (1 - fy) + (g[y1 * o + ix] * (1 - fx) + g[y1 * o + x1] * fx) * fy);
      }
    }
    for (let i = 0; i < n * n; i++) { d[i * 4] = f[0][i] * 262; d[i * 4 + 1] = f[1][i] * 262; d[i * 4 + 2] = rnd() * 255; }
    for (let i = 0; i < 95; i++) {
      const x = rnd() * n | 0, y = rnd() * n | 0, b = 60 + 195 * rnd() ** 3;
      const s = (dx, dy, k) => { const j = (((y + dy) & 255) * n + ((x + dx) & 255)) * 4 + 3; d[j] = Math.max(d[j], b * k); };
      s(0, 0, 1); s(1, 0, .4); s(-1, 0, .4); s(0, 1, .4); s(0, -1, .4);
    }
    return d;
  }
  const noise = noiseTex();

  function tex(unit, src, w, h) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, unit === 1);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const wrap = unit === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 2 ? gl.LINEAR : gl.LINEAR_MIPMAP_NEAREST);
    if (unit !== 2) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  function setup() {
    P = {
      sky: prog(QUAD, SKY, ['a'], 'V M C0 C1 C2 W0 GL hz t dawn mw au ma cx fl N'),
      wat: prog(WVS, WFS, ['a'], 'V W0 W1 GL AC M t cx al ma bio dawn N'),
      spr: prog(SVS, SFS, ['a', 'u', 'k', 'f'], 'V T F'),
      moon: prog('attribute vec2 a;uniform vec2 V;uniform vec4 R;varying vec2 p;void main(){p=R.xy+(a*2.-1.)*R.z*1.04;gl_Position=vec4(p/V*2.-1.,0.,1.);}', MFS, ['a'], 'V R ph gold al dawn T'),
    };
    tA = tex(0, atlasImg); tM = tex(1, moonImg); tN = tex(2, noise, 256, 256);
    vbQuad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQuad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    vbW = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbW); gl.bufferData(gl.ARRAY_BUFFER, wv.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6);
    for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ibS = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [k, u, n] of [['sky', 'N', 2], ['wat', 'N', 2], ['spr', 'T', 0], ['moon', 'T', 1]]) { gl.useProgram(P[k].p); gl.uniform1i(P[k][u], n); }
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); size(); lost = false; });

  function size() {
    const W = innerWidth || 360, H = innerHeight || 640;
    // plafond ~1,15 Mpx (720x1600) puis echelle adaptative
    const s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q;
    cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0);
    const asp = W / H;
    if (asp < .72) { V.w = 17; V.h = V.w / asp; } else { V.h = 27; V.w = V.h * asp; }
    V.s = cv.width / V.w; V.sea = V.h * .39; V.hz = V.sea + 1.9;
    gl.viewport(0, 0, cv.width, cv.height);
  }

  function attr(n) { for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); }
  const u3 = (l, c) => gl.uniform3f(l, c[0], c[1], c[2]);

  function sky(e) {
    const p = P.sky; gl.disable(gl.BLEND); gl.useProgram(p.p); attr(1);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbQuad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(p.V, V.w, V.h); gl.uniform2f(p.M, e.mx, e.my);
    u3(p.C0, e.c0); u3(p.C1, e.c1); u3(p.C2, e.c2); u3(p.W0, e.w0); u3(p.GL, e.gl);
    gl.uniform1f(p.hz, V.hz - e.cy * .25); gl.uniform1f(p.t, e.t); gl.uniform1f(p.dawn, e.dawn); gl.uniform1f(p.mw, e.mw); gl.uniform1f(p.au, e.au);
    gl.uniform1f(p.ma, e.ma); gl.uniform1f(p.cx, e.cx % 9000); gl.uniform1f(p.fl, e.fl);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  function moon(e, r, ph, gold) {
    const p = P.moon; gl.useProgram(p.p); attr(1);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbQuad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(p.V, V.w, V.h); gl.uniform4f(p.R, e.mx, e.my, r, 0);
    gl.uniform1f(p.ph, ph); gl.uniform1f(p.gold, gold); gl.uniform1f(p.al, e.ma); gl.uniform1f(p.dawn, e.dawn);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /* ys : hauteur ecran (m) de la surface pour chaque colonne ; li : lueur */
  function water(e, ys, li, front) {
    for (let i = 0, j = 0; i < NC; i++, j += 8) {
      const x = i / (NC - 1) * V.w, y = ys[i];
      wv[j] = x; wv[j + 1] = y; wv[j + 2] = 0; wv[j + 3] = li[i];
      const bot = front ? -.1 : Math.max(-.1, y - 7);          // le fond est cache par la mer avant : inutile de le peindre
      wv[j + 4] = x; wv[j + 5] = bot; wv[j + 6] = y - bot; wv[j + 7] = li[i];
    }
    const p = P.wat; gl.useProgram(p.p); attr(1);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, wv);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.uniform2f(p.V, V.w, V.h); gl.uniform2f(p.M, e.mx, e.my);
    u3(p.W0, front ? e.w0 : e.wb); u3(p.W1, e.w1); u3(p.GL, e.gl); u3(p.AC, e.ac);
    gl.uniform1f(p.t, e.t); gl.uniform1f(p.cx, front ? e.cx % 9000 : e.cx * .8 % 9000); gl.uniform1f(p.al, front ? 1 : 0);
    gl.uniform1f(p.ma, e.ma); gl.uniform1f(p.bio, front ? e.bio : 0); gl.uniform1f(p.dawn, e.dawn);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, NC * 2);
  }
  function flush(fog) {
    if (!nq) return;
    const p = P.spr; gl.useProgram(p.p); attr(4);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbS);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEWS[nq] || (VIEWS[nq] = new Float32Array(buf, 0, nq * 4 * FL)));
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
    gl.uniform2f(p.V, V.w, V.h); u3(p.F, fog);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS);
    gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  const VIEWS = []; for (let i = 0; i <= MAXQ; i++) VIEWS[i] = new Float32Array(buf, 0, i * 4 * FL);

  /* couleur : r,g,b deja multiplies par l'opacite ; a = 0 -> additif */
  const rgba = (r, g, b, a) => ((a * 255 & 255) << 24 | (Math.min(1, b) * 255 & 255) << 16 | (Math.min(1, g) * 255 & 255) << 8 | (Math.min(1, r) * 255 & 255)) >>> 0;
  function vert(o, x, y, u, v, c, f) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; F[o + 5] = f; }
  /* sprite S pose en (x,y) ecran (m), echelle, rotation, couleur, brume ; c2 : couleur du bas */
  function spr(S, x, y, sx, sy, rot, c, f, c2) {
    if (nq >= MAXQ) return;
    const co = Math.cos(rot), si = Math.sin(rot);
    const x0 = S.x0 * sx, x1 = S.x1 * sx, y0 = S.y0 * sy, y1 = S.y1 * sy, o = nq * 4 * FL;
    if (c2 === undefined) c2 = c;
    vert(o, x + x0 * co - y0 * si, y + x0 * si + y0 * co, S.u0, S.v1, c2, f);
    vert(o + 6, x + x1 * co - y0 * si, y + x1 * si + y0 * co, S.u1, S.v1, c2, f);
    vert(o + 12, x + x0 * co - y1 * si, y + x0 * si + y1 * co, S.u0, S.v0, c, f);
    vert(o + 18, x + x1 * co - y1 * si, y + x1 * si + y1 * co, S.u1, S.v0, c, f);
    nq++;
  }
  function quad(x0, y0, x1, y1, x2, y2, x3, y3, c) {
    if (nq >= MAXQ) return; const o = nq * 4 * FL, S = ATLAS.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2;
    vert(o, x0, y0, u, v, c, 0); vert(o + 6, x1, y1, u, v, c, 0); vert(o + 12, x2, y2, u, v, c, 0); vert(o + 18, x3, y3, u, v, c, 0); nq++;
  }
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function load() {
    [atlasImg, moonImg] = await Promise.all([img(ATLAS_SRC), img(MOON_SRC)]);
    for (const i of [atlasImg, moonImg]) if (i.decode) await i.decode().catch(() => { });
    setup(); size();
  }
  return { V, NC, load, size, sky, moon, water, flush, spr, quad, rgba, get lost() { return lost; }, cv };
})();
