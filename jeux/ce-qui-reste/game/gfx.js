'use strict';
/* Ce qui reste - rendu WebGL. Trois programmes : le fond, le souvenir (net / effacé), les objets. Rien n'est alloué pendant une image. */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { W: 360, H: 800, s: 1, q: 1, Q: 360, u: 46, x: 180, y: 280, hu: 46, hx: 180, hy: 400, red: 1 };   // tout en px CSS ; u = px par unité de diorama
  const W0 = 7.8;
  let lost = false, P, vbQ, vbS, ib, tA, tN, atlas, nq = 0, cur = null;
  const TEX = {};                                  // fonds chargés : nom -> texture
  const HP = 'precision mediump float;\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, 'precision highp float;\n' + vs], [gl.FRAGMENT_SHADER, HP + fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const FOND = `varying vec2 p;uniform vec3 A,B;uniform sampler2D N;uniform float t;void main(){float n=texture2D(N,p*vec2(.5,.9)+vec2(t*.004,0.)).r;float k=clamp(p.y+(n-.5)*.35,0.,1.);gl_FragColor=vec4(mix(B,A,k)+(texture2D(N,gl_FragCoord.xy/128.).g-.5)/90.,1.);}`;
  /* k : netteté du souvenir. Une seule texture, lue nette et floue (biais de mipmap). L : bougie (x, y, force) */
  const MEM = `varying vec2 p;uniform sampler2D T,N;uniform float k,t,nuit,al;uniform vec3 A,L;void main(){
    vec4 c=texture2D(T,p);float n=texture2D(N,p*.9+vec2(t*.006,-t*.004)).r;
    float r=length(p-vec2(.5,.52));
    float m=smoothstep(-.16,.16,k*1.55-n-.35*r);
    if(m<.99){vec4 b=texture2D(T,p,3.6);c=mix(b,c,m);
      float e=mix(smoothstep(.62,.18,r+(n-.5)*.5),1.,m);
      c.rgb=mix(mix(A,vec3(1.),.45)*c.a,c.rgb,.42+.58*m)*e;c.a*=e;}
    vec2 q=min(p,1.-p);float z=min(q.x,q.y);c*=mix(smoothstep(0.,.16,z),smoothstep(0.,.012,z),smoothstep(.55,.95,c.a));
    if(nuit>0.){float d=distance(p,L.xy);float f=L.z*exp(-d*d*15.);c.rgb*=mix(vec3(1.),vec3(.17,.15,.25)+vec3(1.10,.82,.48)*f,nuit);}
    gl_FragColor=c*al;}`;
  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;uniform vec2 V;varying vec2 v;varying vec4 c;void main(){v=u;c=k;gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}';
  const SFS = 'varying vec2 v;varying vec4 c;uniform sampler2D T;void main(){vec4 x=texture2D(T,v);gl_FragColor=vec4(x.rgb*c.rgb,x.a*c.a);}';
  const QVS = 'attribute vec2 a;uniform vec4 R;uniform vec2 V;varying vec2 p;void main(){p=a;vec2 q=R.xy+a*R.zw;gl_Position=vec4(q.x/V.x*2.-1.,1.-q.y/V.y*2.,0.,1.);}';
  const MAXQ = 700, buf = new ArrayBuffer(MAXQ * 80), F = new Float32Array(buf), U = new Uint32Array(buf), VIEW = [];
  for (let i = 0; i <= MAXQ; i++) VIEW[i] = new Float32Array(buf, 0, i * 20);
  const noise = (() => {
    const n = 128, d = new Uint8Array(n * n * 4), f = new Float32Array(n * n); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let o = 4, amp = .5; o <= 32; o *= 2, amp *= .5) { const g = Array.from({ length: o * o }, rnd), c = n / o; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = x / c, gy = y / c, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const x1 = (ix + 1) % o, y1 = (iy + 1) % o; f[y * n + x] += amp * ((g[iy * o + ix] * (1 - fx) + g[iy * o + x1] * fx) * (1 - fy) + (g[y1 * o + ix] * (1 - fx) + g[y1 * o + x1] * fx) * fy); } }
    for (let i = 0; i < n * n; i++) { d[i * 4] = f[i] * 270; d[i * 4 + 1] = rnd() * 255; d[i * 4 + 3] = 255; } return d;
  })();
  function tex(src, o = {}) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); cur = null;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !o.raw && !(window.ImageBitmap && src instanceof ImageBitmap));
    if (o.raw) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.raw, o.raw, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const w = o.raw ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  function setup() {
    P = { fond: prog(QVS, FOND, ['a'], 'R V A B N t'), mem: prog(QVS, MEM, ['a'], 'R V T N k t nuit al A L'), spr: prog(SVS, SFS, ['a', 'u', 'k'], 'V T') };
    tN = tex(noise, { raw: 128 }); tA = tex(atlas, { mip: 1 });
    vbQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tN); gl.activeTexture(gl.TEXTURE0);
    for (const k of ['fond', 'mem']) { gl.useProgram(P[k].p); gl.uniform1i(P[k].N, 1); }
    gl.useProgram(P.mem.p); gl.uniform1i(P.mem.T, 0); gl.useProgram(P.spr.p); gl.uniform1i(P.spr.T, 0);
  }
  /* --- images : scripts chargés à la demande, décodage hors du fil principal quand c'est possible */
  const wait = {};
  function script(n) { return wait[n] || (wait[n] = new Promise((ok, no) => { if (IMG[n]) return ok(); const s = document.createElement('script'); s.src = 'img/' + n + '.js'; s.onload = () => ok(); s.onerror = () => { delete wait[n]; no(Error(n)); }; document.head.appendChild(s); })); }
  async function decode(n) {
    await script(n); const b = atob(IMG[n]), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
    const bl = new Blob([a], { type: 'image/webp' });
    if (window.createImageBitmap) try { return await createImageBitmap(bl, { premultiplyAlpha: 'premultiply' }); } catch (e) { }
    const im = new Image(); im.src = URL.createObjectURL(bl); await im.decode(); URL.revokeObjectURL(im.src); return im;
  }
  const order = [], busy = {};
  async function bg(n) {                            // garde les 3 derniers fonds, plus la maison
    const i = order.indexOf(n); if (i >= 0) { order.splice(i, 1); order.push(n); }
    if (TEX[n]) return; if (busy[n]) return busy[n];
    return busy[n] = (async () => { const im = await decode(n); TEX[n] = tex(im, { mip: !n.startsWith('maison') }); if (im.close) im.close(); delete busy[n]; if (!n.startsWith('maison')) { order.push(n); if (order.length > 3) { const o = order.shift(); gl.deleteTexture(TEX[o]); delete TEX[o]; } } })();
  }
  async function init() { atlas = await decode('atlas'); setup(); size(); await Promise.all([bg('maison_eteinte'), bg('maison_allumee')]); }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', async () => { const n = Object.keys(TEX); n.forEach(k => delete TEX[k]); order.length = 0; setup(); size(); await Promise.all(n.map(bg)); lost = false; });

  function size() {
    const W = V.W = innerWidth || 360, H = V.H = innerHeight || 640;
    V.s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q; cv.width = Math.max(2, W * V.s | 0); cv.height = Math.max(2, H * V.s | 0); gl.viewport(0, 0, cv.width, cv.height); place(); }
  /* mise en page ; V.red réduit la scène quand le panneau a besoin de place */
  function place() { const W = V.W, H = V.H;
    V.court = H < 760; V.tete = V.court ? 84 : 104; V.Q = Math.min(W, H * .47, 560) * V.red; V.u = V.Q / W0; V.x = W / 2; V.y = V.tete + V.Q / 2; V.bas = V.tete + V.Q;
    V.hu = Math.min(W / 7.9, (H - 262) / 10.4, 62); V.hx = W / 2; V.hy = 128 + (H - 262) / 2;
  }
  const attr = n => { for (let i = 0; i < 3; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); };
  const c3 = (l, c) => gl.uniform3f(l, c[0], c[1], c[2]);
  function bind(t) { if (cur !== t) { gl.bindTexture(gl.TEXTURE_2D, t); cur = t; } }
  function fond(A, B, t) { const p = P.fond; gl.disable(gl.BLEND); gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform4f(p.R, 0, V.H, V.W, -V.H); gl.uniform2f(p.V, V.W, V.H); c3(p.A, A); c3(p.B, B); gl.uniform1f(p.t, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); }
  function mem(n, x, y, w, h, k, t, A, nuit, lx, ly, lf, al) {
    if (!TEX[n]) return; const p = P.mem; gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); bind(TEX[n]);
    gl.uniform4f(p.R, x, y, w, h); gl.uniform2f(p.V, V.W, V.H); gl.uniform1f(p.k, k); gl.uniform1f(p.t, t % 160); c3(p.A, A); gl.uniform1f(p.nuit, nuit); gl.uniform3f(p.L, (lx - x) / w, (ly - y) / h, lf); gl.uniform1f(p.al, al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function flush(t) {
    if (!nq) return; const p = P.spr; gl.useProgram(p.p); attr(3); bind(t || tA); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEW[nq]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    gl.uniform2f(p.V, V.W, V.H); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  const b = v => v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0;
  /* couleur prémultipliée ; a = 0 : additif */
  const rgba = (r, g, bl, a) => (b(a) << 24 | b(bl) << 16 | b(g) << 8 | b(r)) >>> 0;
  function vert(o, x, y, u, v, c) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; }
  /* objet S, pied posé en (x,y), px = pixels par unité ; clip : part cachée du bas (0..1) */
  function spr(S, x, y, px, c, rot = 0, fx = 1, sy = 1, clip = 0) {
    if (nq >= MAXQ || !S) return; const o = nq * 20, co = Math.cos(rot), si = Math.sin(rot), x0 = S.x0 * px * fx, x1 = S.x1 * px * fx, y1 = -S.y1 * px * sy, y0 = -(S.y0 + (S.y1 - S.y0) * clip) * px * sy, vb = S.v1 - (S.v1 - S.v0) * clip;
    vert(o, x + x0 * co - y1 * si, y + x0 * si + y1 * co, S.u0, S.v0, c); vert(o + 5, x + x1 * co - y1 * si, y + x1 * si + y1 * co, S.u1, S.v0, c);
    vert(o + 10, x + x0 * co - y0 * si, y + x0 * si + y0 * co, S.u0, vb, c); vert(o + 15, x + x1 * co - y0 * si, y + x1 * si + y0 * co, S.u1, vb, c); nq++;
  }
  function poly(x0, y0, x1, y1, x2, y2, x3, y3, c, c2) { if (nq >= MAXQ) return; const o = nq * 20, S = ATLAS.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2; if (c2 === undefined) c2 = c; vert(o, x0, y0, u, v, c); vert(o + 5, x1, y1, u, v, c); vert(o + 10, x2, y2, u, v, c2); vert(o + 15, x3, y3, u, v, c2); nq++; }
  function line(x0, y0, x1, y1, w, c) { const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d * w / 2, ny = (x1 - x0) / d * w / 2; poly(x0 + nx, y0 + ny, x1 + nx, y1 + ny, x0 - nx, y0 - ny, x1 - nx, y1 - ny, c); }
  /* morceau d'un fond (uv) */
  function part(x, y, w, h, u0, v0, u1, v1, c) { if (nq >= MAXQ) return; const o = nq * 20; vert(o, x, y, u0, v0, c); vert(o + 5, x + w, y, u1, v0, c); vert(o + 10, x, y + h, u0, v1, c); vert(o + 15, x + w, y + h, u1, v1, c); nq++; }
  return { V, W0, cv, TEX, init, size, place, script, bg, fond, mem, flush, spr, poly, line, part, rgba, get lost() { return lost; } };
})();
