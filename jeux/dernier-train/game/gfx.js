'use strict';
/* Le Dernier Train - rendu WebGL. Repere : 360 unites de large, y vers le bas. Un atlas, un tampon, aucune allocation par image. */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { w: 360, h: 800, q: 1, s: 2 };
  let lost = false, tilt = 0;
  const HP = 'precision highp float;\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, HP + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const RECT = 'attribute vec2 a;uniform vec2 V;uniform vec4 Q;varying vec2 p;void main(){p=mix(Q.xy,Q.zw,a);gl_Position=vec4(p.x/V.x*2.-1.,1.-p.y/V.y*2.,0.,1.);}';
  /* ciel, plaine ou mer, puis coteau sombre derriere les voitures */
  const BG = `varying vec2 p;uniform vec2 V,M;uniform vec3 C0,C1,C2,H0,H1;uniform float hz,gy,t,cx,sea,neb,dim;uniform sampler2D N;
  void main(){vec3 c;
    if(p.y<hz){float y=p.y/hz;c=mix(mix(C0,C1,smoothstep(0.,.62,y)),C2,smoothstep(.45,1.,y));
      vec2 q=vec2(p.x+cx*.012,p.y)/300.;float st=texture2D(N,q).a+.6*texture2D(N,q*1.7+.37).a;
      c+=st*(.6+.4*sin(t*1.4+p.x*.17+p.y*.31))*smoothstep(1.,.35,y)*vec3(1.,.96,.88)*(1.-neb);
      float cl=texture2D(N,vec2(p.x*.0011+cx*.00006+t*.0006,p.y*.0042)).r*.65+texture2D(N,vec2(p.x*.003+cx*.0001,p.y*.011)).g*.35;
      c+=C2*smoothstep(.46,.74,cl)*(.34+neb*.5)*smoothstep(.0,.5,y);
      float d=distance(p,M);float m=smoothstep(23.,21.8,d);float cr=smoothstep(20.5,24.,distance(p,M+vec2(-9.,-5.)));
      c=mix(c,vec3(1.,.93,.78)*(.86+.2*texture2D(N,(p-M)*.012).r),m*cr*(1.-neb*.7));c+=vec3(1.,.82,.6)*(.20*exp(-d*.022)+.12*exp(-d*.07))*(1.-m);
    }else if(p.y<gy){float d=(p.y-hz)/(gy-hz);
      vec3 pl=mix(H1*1.25+C2*.10,H1,d)*(.8+.4*texture2D(N,vec2((p.x+cx*(.1+.5*d))*.006,d*.5)).r);
      float g=texture2D(N,vec2((p.x+cx*.1)*.004+t*.01,d*1.5-t*.02)).g*texture2D(N,vec2(p.x*.013-t*.013,d*2.6)).r;
      vec3 wa=mix(C2*.55,C1*.7,d)+vec3(1.,.86,.62)*smoothstep(.2,.4,g)*(.12+.7*exp(-abs(p.x-M.x)*.02));
      c=mix(pl,wa,sea);
    }else{float d=(p.y-gy)/(V.y-gy);float n=texture2D(N,vec2((p.x+cx*.75)*.0032,p.y*.011)).r;
      c=mix(H1,H0,smoothstep(0.,.5,d))*(.55+.75*n);}
    c*=dim;c+=(texture2D(N,gl_FragCoord.xy/256.).b-.5)/110.;gl_FragColor=vec4(c,1.);}`;
  /* le Blanc : papier nu, bord ronge, traces de crayon */
  const WH = `varying vec2 p;uniform float wy,wx,t,gy,k;uniform sampler2D N;
  void main(){
    float n=texture2D(N,vec2(p.x*.0042+t*.007,p.y*.0042-t*.012)).r,m=texture2D(N,vec2(p.x*.015-t*.01,p.y*.015)).g;
    float e=(n-.47)*74.+(m-.47)*26.;
    float d=max(p.y-wy+e,wx-p.x+e*.8-max(0.,p.y-gy)*3.);
    float a=smoothstep(-1.5,5.,d),b=smoothstep(4.,60.,d);
    float h=texture2D(N,vec2((p.x+p.y)*.020,(p.x-p.y)*.0016)).r;
    vec3 c=mix(vec3(.80,.77,.76),vec3(.965,.945,.90),b);c-=smoothstep(.55,.68,h)*.055*(1.-.5*b);c+=(m-.47)*.05;
    c=mix(c*vec3(.60,.55,.62),c,smoothstep(2.,13.,d));
    float A=a*mix(.80,k,b);gl_FragColor=vec4(c*A,A);}`;
  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute float f;uniform vec2 V;uniform float K;varying vec2 v;varying vec4 c;varying float g;void main(){v=u;c=k;g=f;gl_Position=vec4(a.x/V.x*2.-1.,1.-(a.y-(a.x-V.x*.5)*K)/V.y*2.,0.,1.);}';
  /* f > 0 : brume du lointain ; f < 0 : effacement (le personnage redevient papier) ; k.a = 0 : additif */
  const SFS = `varying vec2 v;varying vec4 c;varying float g;uniform sampler2D T;uniform vec3 F;void main(){vec4 x=texture2D(T,v);vec3 r=x.rgb*c.rgb;
    float w=max(-g,0.);float l=dot(r,vec3(.3,.55,.15));r=mix(r,mix(vec3(l),vec3(.93,.91,.87)*x.a*c.a*(.55+.5*l/max(x.a,.05)),.72),w);
    gl_FragColor=vec4(mix(r,F*x.a*c.a,max(g,0.)),x.a*c.a)*(1.-w*.22);}`;
  const MAXQ = 1500, FL = 6, buf = new ArrayBuffer(MAXQ * 96), F = new Float32Array(buf), U = new Uint32Array(buf);
  const VIEWS = []; for (let i = 0; i <= MAXQ; i += 50) VIEWS.push(new Float32Array(buf, 0, i * 24));
  let P, vbQ, vbS, ib, nq = 0, img;
  function noiseTex() {
    const n = 256, d = new Uint8Array(n * n * 4), rnd = Math.random, f = [new Float32Array(n * n), new Float32Array(n * n)];
    for (const a of f) for (let o = 4, am = .5; o <= 64; o *= 2, am *= .5) { const g = new Float32Array(o * o).map(rnd), c = n / o; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let fx = x / c, fy = y / c; const ix = fx | 0, iy = fy | 0; fx -= ix; fy -= iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const x1 = (ix + 1) % o, y1 = (iy + 1) % o; a[y * n + x] += am * ((g[iy * o + ix] * (1 - fx) + g[iy * o + x1] * fx) * (1 - fy) + (g[y1 * o + ix] * (1 - fx) + g[y1 * o + x1] * fx) * fy); } }
    for (let i = 0; i < n * n; i++) { d[i * 4] = f[0][i] * 262; d[i * 4 + 1] = f[1][i] * 262; d[i * 4 + 2] = rnd() * 255; }
    for (let i = 0; i < 110; i++) { const x = rnd() * n | 0, y = rnd() * n | 0, b = 50 + 205 * rnd() ** 3, s = (dx, dy, k) => { const j = (((y + dy) & 255) * n + ((x + dx) & 255)) * 4 + 3; d[j] = Math.max(d[j], b * k); }; s(0, 0, 1); s(1, 0, .35); s(-1, 0, .35); s(0, 1, .35); s(0, -1, .35); }
    return d;
  }
  const noise = noiseTex();
  function tex(unit, src, n) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !n);
    if (n) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const w = n ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, n ? gl.LINEAR : gl.LINEAR_MIPMAP_NEAREST); if (!n) gl.generateMipmap(gl.TEXTURE_2D);
  }
  function setup() {
    P = { bg: prog(RECT, BG, ['a'], 'V Q M C0 C1 C2 H0 H1 hz gy t cx sea neb dim N'), wh: prog(RECT, WH, ['a'], 'V Q wy wx t gy k N'), sp: prog(SVS, SFS, ['a', 'u', 'k', 'f'], 'V K T F') };
    tex(0, img); tex(1, noise, 256);
    vbQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [k, u, n] of [['bg', 'N', 1], ['wh', 'N', 1], ['sp', 'T', 0]]) { gl.useProgram(P[k].p); gl.uniform1i(P[k][u], n); }
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); size(V.cw, V.ch); lost = false; });
  function size(W, H) {
    V.cw = W; V.ch = H; const s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q;   // plafond 720x1600, puis echelle adaptative
    cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0); V.h = 360 * H / W; V.s = W / 360; gl.viewport(0, 0, cv.width, cv.height);
  }
  const attr = n => { for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); }, u3 = (l, c) => gl.uniform3f(l, c[0], c[1], c[2]);
  function rect(p, x0, y0, x1, y1) { gl.uniform2f(p.V, V.w, V.h); gl.uniform4f(p.Q, x0, y0, x1, y1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  function use(p) { gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  function bg(e) {
    const p = P.bg; gl.disable(gl.BLEND); use(p); gl.uniform2f(p.M, e.mx, e.my); u3(p.C0, e.c0); u3(p.C1, e.c1); u3(p.C2, e.c2); u3(p.H0, e.h0); u3(p.H1, e.h1);
    gl.uniform1f(p.hz, e.hz); gl.uniform1f(p.gy, e.gy); gl.uniform1f(p.t, e.t); gl.uniform1f(p.cx, e.cx % 40000); gl.uniform1f(p.sea, e.sea); gl.uniform1f(p.neb, e.neb); gl.uniform1f(p.dim, e.dim); rect(p, 0, 0, V.w, V.h); gl.enable(gl.BLEND);
  }
  function white(wy, wx, gy, t, k) {
    const p = P.wh; use(p); gl.uniform1f(p.wy, wy); gl.uniform1f(p.wx, wx); gl.uniform1f(p.gy, gy); gl.uniform1f(p.t, t); gl.uniform1f(p.k, k); const y = Math.max(0, wy - 48);
    if (y < V.h) rect(p, 0, y, V.w, V.h); if (wx > -38) rect(p, 0, 0, Math.min(V.w, wx + 42), Math.min(y, gy + 30));
  }
  function flush(fog) {
    if (!nq) return; const p = P.sp; gl.useProgram(p.p); attr(4); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEWS[Math.ceil(nq / 50)]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
    gl.uniform2f(p.V, V.w, V.h); gl.uniform1f(p.K, tilt); u3(p.F, fog); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  const c1 = v => v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0;
  /* couleur prete a l'emploi : (r,g,b) x opacite ; add = 1 -> additif */
  const rgba = (r, g, b, a, add) => ((add ? 0 : c1(a)) << 24 | c1(b * a) << 16 | c1(g * a) << 8 | c1(r * a)) >>> 0;
  function vert(o, x, y, u, v, c, f) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; F[o + 5] = f; }
  function spr(S, x, y, sx, sy, rot, c, f, c2) {
    if (nq >= MAXQ) return; const x0 = S.x0 * sx, x1 = S.x1 * sx, y0 = S.y0 * sy, y1 = S.y1 * sy, o = nq * 24; if (c2 === undefined) c2 = c;
    if (rot) { const k = Math.cos(rot), s = Math.sin(rot); vert(o, x + x0 * k - y0 * s, y + x0 * s + y0 * k, S.u0, S.v0, c, f); vert(o + 6, x + x1 * k - y0 * s, y + x1 * s + y0 * k, S.u1, S.v0, c, f); vert(o + 12, x + x0 * k - y1 * s, y + x0 * s + y1 * k, S.u0, S.v1, c2, f); vert(o + 18, x + x1 * k - y1 * s, y + x1 * s + y1 * k, S.u1, S.v1, c2, f); }
    else { vert(o, x + x0, y + y0, S.u0, S.v0, c, f); vert(o + 6, x + x1, y + y0, S.u1, S.v0, c, f); vert(o + 12, x + x0, y + y1, S.u0, S.v1, c2, f); vert(o + 18, x + x1, y + y1, S.u1, S.v1, c2, f); }
    nq++;
  }
  function box(x0, y0, x1, y1, c, c2) { const S = ATLAS.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2, o = nq * 24; if (nq >= MAXQ) return; if (c2 === undefined) c2 = c; vert(o, x0, y0, u, v, c, 0); vert(o + 6, x1, y0, u, v, c, 0); vert(o + 12, x0, y1, u, v, c2, 0); vert(o + 18, x1, y1, u, v, c2, 0); nq++; }
  async function load() { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = ATLAS_SRC; }); if (img.decode) await img.decode().catch(() => { }); setup(); }
  return { V, load, size, bg, white, flush, spr, box, rgba, cv, get lost() { return lost; }, get nq() { return nq; }, set tilt(v) { tilt = v; } };
})();
