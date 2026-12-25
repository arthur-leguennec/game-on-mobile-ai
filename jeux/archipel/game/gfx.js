'use strict';
/* Archipel Intérieur - rendu WebGL : un ciel, des rubans (liens), des sprites. Rien n'est alloué pendant une image.
   Repère : 360 unités de large, y vers le bas. */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { w: 360, h: 780, s: 2, q: 1 }; let lost = false;
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, 'precision highp float;\n' + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  /* ciel : trois couleurs, un soleil, deux nappes de nuages (2 lectures de texture) */
  const SKYV = 'attribute vec2 a;varying vec2 p;uniform float R;void main(){p=vec2(a.x,a.y);gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}';
  const SKYF = `varying vec2 p;uniform vec3 A,B,C,L;uniform float t,R,k;uniform sampler2D N;
  void main(){
    float y=p.y;vec3 c=y<.52?mix(A,B,smoothstep(0.,.52,y)):mix(B,C,smoothstep(.52,1.,y));
    vec2 q=vec2(p.x,p.y*R);
    float d=distance(q,vec2(.86,.36*R));c+=L*(.34*exp(-d*3.2)+.5*smoothstep(.115,.095,d));
    float n=texture2D(N,vec2(q.x*.34+t*.0022,q.y*.62)).r, m=texture2D(N,vec2(q.x*.8-t*.0036,q.y*1.5+.3)).g;
    float f=smoothstep(.46,.74,n*.72+m*.34+.16*smoothstep(.3,1.,y)-.05);
    c=mix(c,mix(L,vec3(1.),.45),f*k*(.45+.55*y));
    gl_FragColor=vec4(c,1.);}`;
  const SV = 'attribute vec2 a,u;attribute vec4 k;attribute float f;uniform vec2 V;varying vec2 q;varying vec4 c;varying float g;void main(){q=u;c=k;g=f;gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}';
  const SF = 'varying vec2 q;varying vec4 c;varying float g;uniform sampler2D T;void main(){vec4 x=texture2D(T,q)*c;float l=dot(x.rgb,vec3(.3,.55,.15));gl_FragColor=vec4(mix(x.rgb,vec3(l)*1.05,g),x.a);}';
  /* rubans : q = (distance le long, travers -1..1), g = nature : 0 cascade, 1 vent, 2 corde, 3 tracé en cours */
  const RF = `varying vec2 q;varying vec4 c;varying float g;uniform sampler2D N;uniform float t;
  void main(){
    float e=1.-q.y*q.y,a,w=0.;
    if(g<.5){float n=texture2D(N,vec2(q.y*.11+.3,q.x*.006-t*.62)).r,m=texture2D(N,vec2(q.y*.23,q.x*.011-t*.95)).g;w=smoothstep(.50,.72,n*.6+m*.5);a=smoothstep(0.,.35,e)*(.72+.28*w);}
    else if(g<1.5){float s=fract(q.x*.0125-t*.62);a=smoothstep(0.,.5,e)*smoothstep(0.,.55,s)*smoothstep(1.,.86,s);w=.45;}
    else if(g<2.5){a=smoothstep(0.,.4,e);}
    else{a=smoothstep(0.,.5,e)*step(.42,fract(q.x*.07-t*1.6));}
    vec3 k=mix(c.rgb,vec3(1.),w*.75);a*=c.a;gl_FragColor=vec4(k*a,a);}`;
  const MAXQ = 1500, FL = 6, buf = new ArrayBuffer(MAXQ * 96), F = new Float32Array(buf), U = new Uint32Array(buf), VW = [];
  const MAXR = 900, rbuf = new ArrayBuffer(MAXR * 96), RFl = new Float32Array(rbuf), RU = new Uint32Array(rbuf), RW = [];
  for (let i = 0; i <= MAXQ; i++) VW[i] = new Float32Array(buf, 0, i * 24);
  for (let i = 0; i <= MAXR; i++) RW[i] = new Float32Array(rbuf, 0, i * 24);
  let P, vQ, vS, vR, ib, nq = 0, nr = 0, atlas;
  function noise() {
    const n = 128, d = new Uint8Array(n * n * 4), f = [new Float32Array(n * n), new Float32Array(n * n)];
    for (const a of f) for (let o = 4, m = .5; o <= 64; o *= 2, m *= .5) { const g = new Float32Array(o * o).map(Math.random), c = n / o; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = x / c, gy = y / c, i = gx | 0, j = gy | 0, u = gx - i, v = gy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i1 = (i + 1) % o, j1 = (j + 1) % o; a[y * n + x] += m * ((g[j * o + i] * (1 - u) + g[j * o + i1] * u) * (1 - v) + (g[j1 * o + i] * (1 - u) + g[j1 * o + i1] * u) * v); } }
    for (let i = 0; i < n * n; i++) { d[i * 4] = f[0][i] * 262; d[i * 4 + 1] = f[1][i] * 262; d[i * 4 + 3] = 255; } return d;
  }
  const NO = noise();
  function setup() {
    P = { sky: prog(SKYV, SKYF, ['a'], 'A B C L t R k N'), spr: prog(SV, SF, ['a', 'u', 'k', 'f'], 'V T'), rib: prog(SV, RF, ['a', 'u', 'k', 'f'], 'V N t') };
    const T = (u, w, src) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, u === 0); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, w, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); const r = u ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.generateMipmap(gl.TEXTURE_2D); };
    T(0, 0, atlas); T(1, 128, NO);
    vQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    vR = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vR); gl.bufferData(gl.ARRAY_BUFFER, rbuf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++) { const b = i * 4; ix[j++] = b; ix[j++] = b + 1; ix[j++] = b + 2; ix[j++] = b + 2; ix[j++] = b + 1; ix[j++] = b + 3; }
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [k, u, n] of [['sky', 'N', 1], ['spr', 'T', 0], ['rib', 'N', 1]]) { gl.useProgram(P[k].p); gl.uniform1i(P[k][u], n); }
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); size(); lost = false; });
  function size() {
    const W = innerWidth || 360, H = innerHeight || 780, s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q;   // plafond : 720 x 1600
    cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0);
    if (W / H < .72) { V.w = 360; V.h = 360 * H / W; } else { V.h = 600; V.w = 600 * W / H; }      // écran large : on garde la hauteur
    V.s = W / V.w; gl.viewport(0, 0, cv.width, cv.height);
  }
  const attr = n => { for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); };
  function sky(c, t, k) {
    const p = P.sky; gl.disable(gl.BLEND); gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3f(p.A, c[0], c[1], c[2]); gl.uniform3f(p.B, c[3], c[4], c[5]); gl.uniform3f(p.C, c[6], c[7], c[8]); gl.uniform3f(p.L, c[9], c[10], c[11]);
    gl.uniform1f(p.t, t); gl.uniform1f(p.R, V.h / V.w); gl.uniform1f(p.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  function draw(p, vb, view, n) {
    gl.useProgram(p.p); attr(4); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, view);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
    gl.uniform2f(p.V, V.w, V.h); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
  }
  function flush() { if (nq) { draw(P.spr, vS, VW[nq], nq); nq = 0; } }
  function ribs(t) { if (nr) { gl.useProgram(P.rib.p); gl.uniform1f(P.rib.t, t); draw(P.rib, vR, RW[nr], nr); nr = 0; } }
  const b8 = v => v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0;
  /* couleur prémultipliée ; ad = 1 : lumière additive */
  const col = (r, g, b, a, ad) => ((ad ? 0 : b8(a)) << 24 | b8(b * a) << 16 | b8(g * a) << 8 | b8(r * a)) >>> 0;
  const raw = (r, g, b, a) => (b8(a) << 24 | b8(b) << 16 | b8(g) << 8 | b8(r)) >>> 0;
  function vert(o, x, y, u, v, c, f) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; F[o + 5] = f; }
  function spr(S, x, y, sx, sy, rot, c, f) {
    if (nq >= MAXQ) return; const o = nq * 24, x0 = S.x0 * sx, x1 = S.x1 * sx, y0 = S.y0 * sy, y1 = S.y1 * sy;
    if (rot) { const k = Math.cos(rot), s = Math.sin(rot); vert(o, x + x0 * k - y0 * s, y + x0 * s + y0 * k, S.u0, S.v0, c, f); vert(o + 6, x + x1 * k - y0 * s, y + x1 * s + y0 * k, S.u1, S.v0, c, f); vert(o + 12, x + x0 * k - y1 * s, y + x0 * s + y1 * k, S.u0, S.v1, c, f); vert(o + 18, x + x1 * k - y1 * s, y + x1 * s + y1 * k, S.u1, S.v1, c, f); }
    else { vert(o, x + x0, y + y0, S.u0, S.v0, c, f); vert(o + 6, x + x1, y + y0, S.u1, S.v0, c, f); vert(o + 12, x + x0, y + y1, S.u0, S.v1, c, f); vert(o + 18, x + x1, y + y1, S.u1, S.v1, c, f); }
    nq++;
  }
  function rect(x, y, w, h, c) {
    if (nq >= MAXQ) return; const S = ATLAS.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2, o = nq * 24;
    vert(o, x, y, u, v, c, 0); vert(o + 6, x + w, y, u, v, c, 0); vert(o + 12, x, y + h, u, v, c, 0); vert(o + 18, x + w, y + h, u, v, c, 0); nq++;
  }
  /* pastille arrondie de taille libre : trois morceaux du même sprite */
  function pill(x, y, w, h, c) {
    const S = ATLAS.pill, r = h / 2, um = (S.u0 + S.u1) / 2, k = (um - S.u0) * .98; if (nq + 3 > MAXQ) return;
    for (let i = 0; i < 3; i++) { const a = i === 0 ? x : i === 1 ? x + r : x + w - r, b = i === 0 ? x + r : i === 1 ? x + w - r : x + w, u = i === 0 ? S.u0 : i === 1 ? um : S.u1 - k, z = i === 0 ? S.u0 + k : i === 1 ? um : S.u1, o = nq * 24; vert(o, a, y, u, S.v0, c, 0); vert(o + 6, b, y, z, S.v0, c, 0); vert(o + 12, a, y + h, u, S.v1, c, 0); vert(o + 18, b, y + h, z, S.v1, c, 0); nq++; }
  }
  /* segment de ruban entre deux points avec leurs normales */
  function seg(x0, y0, nx0, ny0, x1, y1, nx1, ny1, s0, s1, w0, w1, c, k) {
    if (nr >= MAXR) return; const o = nr * 24;
    const q = (i, x, y, s, t) => { const j = o + i * 6; RFl[j] = x; RFl[j + 1] = y; RFl[j + 2] = s; RFl[j + 3] = t; RU[j + 4] = c; RFl[j + 5] = k; };
    q(0, x0 - nx0 * w0, y0 - ny0 * w0, s0, -1); q(1, x0 + nx0 * w0, y0 + ny0 * w0, s0, 1); q(2, x1 - nx1 * w1, y1 - ny1 * w1, s1, -1); q(3, x1 + nx1 * w1, y1 + ny1 * w1, s1, 1); nr++;
  }
  async function load() { atlas = new Image(); atlas.src = ATLAS_SRC; await atlas.decode().catch(() => new Promise(r => atlas.complete ? r() : atlas.onload = r)); setup(); size(); }
  return { V, cv, load, size, sky, flush, ribs, spr, rect, pill, seg, col, raw, get lost() { return lost; } };
})();
