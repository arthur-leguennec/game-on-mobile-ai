'use strict';
/* Ce qui reste - rendu WebGL. Trois programmes : le fond, le souvenir (net / effacé), les objets. Rien n'est alloué pendant une image. */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { W: 360, H: 800, s: 1, q: 1, Q: 360, u: 46, x: 180, y: 280, hu: 46, hx: 180, hy: 400, red: 1 };   // tout en px CSS ; u = px par unité de diorama
  const IW = 910, IH = 1976, CYI = 6.6 / 15.2;       // les fonds débordent de l'écran : centre du diorama à 43 % de la hauteur
  let L0 = 7, lost = false, P, vbQ, vbS, ib, tN, nq = 0, cur = null, lot = null;
  for (const k in ATLAS) for (const n in ATLAS[k]) ATLAS[k][n].t = 's_' + k;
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
  /* k : netteté du souvenir. Effacé = dessin à la mine sur nuit ; la couleur revient du centre, bord incandescent. L : bougie (x, y, force) */
  const MEM = `varying vec2 p;uniform sampler2D T,N;uniform float k,t,nuit,al,bord;uniform vec3 A,L;
    #ifdef OCC
    uniform sampler2D M;uniform vec4 Q,U;
    #endif
    void main(){
    vec3 c=texture2D(T,p).rgb;float n=texture2D(N,p*vec2(1.1,2.3)+vec2(t*.006,-t*.004)).r;
    float r=length((p-vec2(.5,${CYI.toFixed(4)}))*vec2(1.,${(IH / IW).toFixed(3)}));
    float m=smoothstep(-.16,.16,k*1.75-n-.42*r);
    if(m<.99){const vec3 l=vec3(.3,.59,.11);float g=dot(texture2D(T,p,2.6).rgb,l),e=clamp((dot(c,l)-g)*2.4,-.22,.34);
      vec3 o=(vec3(g*.70+.018)+e*(.35+g))*vec3(.80,.86,1.);float f=1.-abs(2.*m-1.);c=mix(o,c,m)+vec3(1.,.62,.26)*f*f*(.05+.35*g);}
    if(nuit>0.){vec2 q=(p-L.xy)*vec2(1.,${(IH / IW).toFixed(3)});float d=dot(q,q);float f=L.z*exp(-d*13.)+.25*L.z*exp(-d*3.);c*=mix(vec3(1.),vec3(.13,.13,.24)+vec3(1.75,1.22,.66)*f,nuit);}
    float a=al*mix(1.,smoothstep(0.,.10,min(p.x,1.-p.x)),bord)*smoothstep(1.,.95,p.y);c=mix(A,c,a);
    #ifdef OCC
    float o=texture2D(M,mix(U.xy,U.zw,(p-Q.xy)/Q.zw)).a;gl_FragColor=vec4(c*o,o);
    #else
    gl_FragColor=vec4(c,1.);
    #endif
    }`;
  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;uniform vec2 V;varying vec2 v;varying vec4 c;void main(){v=u;c=k;gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}';
  const SFS = 'varying vec2 v;varying vec4 c;uniform sampler2D T;void main(){vec4 x=texture2D(T,v);gl_FragColor=vec4(x.rgb*c.rgb,x.a*c.a);}';
  const QVS = 'attribute vec2 a;uniform vec4 R,B;uniform vec2 V;varying vec2 p;void main(){p=B.xy+a*B.zw;vec2 q=R.xy+a*R.zw;gl_Position=vec4(q.x/V.x*2.-1.,1.-q.y/V.y*2.,0.,1.);}';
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
    P = { mem: prog(QVS, MEM, ['a'], 'R B V T N k t nuit al bord A L'), occ: prog(QVS, '#define OCC\n' + MEM, ['a'], 'R B V T N k t nuit al bord A L M Q U'), spr: prog(SVS, SFS, ['a', 'u', 'k'], 'V T') };
    tN = tex(noise, { raw: 128 });
    vbQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tN); gl.activeTexture(gl.TEXTURE0);
    for (const k of ['mem', 'occ']) { gl.useProgram(P[k].p); gl.uniform1i(P[k].N, 1); gl.uniform1i(P[k].T, 0); } gl.uniform1i(P.occ.M, 2);
    gl.useProgram(P.spr.p); gl.uniform1i(P.spr.T, 0);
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
    return busy[n] = (async () => { try { const [im, at] = await Promise.all([decode(n), ATLAS[n] && decode('s_' + n)]); TEX[n] = tex(im, { mip: 1 }); if (im.close) im.close(); if (at) { TEX['s_' + n] = tex(at, { mip: 1 }); if (at.close) at.close(); } } finally { delete busy[n]; } if (!n.startsWith('maison')) { order.push(n); if (order.length > 3) { const o = order.shift(); for (const k of [o, 's_' + o]) if (TEX[k]) { gl.deleteTexture(TEX[k]); delete TEX[k]; } cur = null; } } })();
  }
  async function fxs() { const im = await decode('s_fx'); TEX.s_fx = tex(im, { mip: 1 }); }
  async function init() { setup(); await fxs(); size(); await Promise.all([bg('maison_eteinte'), bg('maison_allumee')]); }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', async () => { const n = Object.keys(TEX).filter(k => !k.startsWith('s_')); Object.keys(TEX).forEach(k => delete TEX[k]); order.length = 0; cur = lot = null; nq = 0; setup(); size(); await fxs(); await Promise.all(n.map(bg)); lost = false; });

  function size() {
    const W = V.W = innerWidth || 360, H = V.H = innerHeight || 640;
    V.s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q; cv.width = Math.max(2, W * V.s | 0); cv.height = Math.max(2, H * V.s | 0); gl.viewport(0, 0, cv.width, cv.height); place(); }
  /* mise en page ; V.red remonte la scène quand le panneau a besoin de place */
  function place() { const W = V.W, H = V.H;
    V.court = H < 760; V.tete = V.court ? 84 : 104; V.Q = Math.min(W, H * .56, 620); V.u = V.Q / L0; V.x = W / 2; V.y = V.tete + V.Q / 2; V.bas = V.tete + Math.min(V.Q, H * .47) * V.red; V.y = V.tete + (V.bas - V.tete) / 2; if (V.zoom > 1) V.Q *= V.zoom; V.ix = V.x - V.Q * (V.zoom > 1 ? .53 : .5); V.ih = V.Q * IH / IW; V.iy = V.y - V.ih * CYI;
    V.hy = 128 + (H - 262) / 2; V.hu = Math.max(W / 8.05, Math.min(W / 7.4, 2 * Math.max(V.hy, H - V.hy) / 18, 62)); V.hx = W / 2;
  }
  function cadre(l, z = 1) { L0 = l; V.zoom = z; place(); }
  const attr = n => { for (let i = 0; i < 3; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); };
  const c3 = (l, c) => gl.uniform3f(l, c[0], c[1], c[2]);
  function bind(t) { if (cur !== t) { gl.bindTexture(gl.TEXTURE_2D, t); cur = t; } }
  function fond(A) { nq = 0; gl.clearColor(A[0], A[1], A[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  function mem(n, k, t, A, nuit, lx, ly, lf, al, O) {      // O : cache à redessiner par-dessus les personnages
    if (!TEX[n]) return; flush(); const p = O ? P.occ : P.mem, x = V.ix, y = V.iy, w = V.Q, h = V.ih; if (O && !TEX[O.t]) return; gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); bind(TEX[n]);
    if (O) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TEX[O.t]); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(p.Q, O.x, O.y, O.w, O.h); gl.uniform4f(p.U, O.u0, O.v0, O.u1, O.v1); gl.uniform4f(p.R, x + O.x * w, y + O.y * h, O.w * w, O.h * h); gl.uniform4f(p.B, O.x, O.y, O.w, O.h); }
    else { gl.uniform4f(p.R, x, y, w, h); gl.uniform4f(p.B, 0, 0, 1, 1); gl.disable(gl.BLEND); }
    gl.uniform2f(p.V, V.W, V.H); gl.uniform1f(p.k, k); gl.uniform1f(p.t, t % 160); gl.uniform1f(p.bord, w < V.W - 2 ? 1 : 0); c3(p.A, A); gl.uniform1f(p.nuit, nuit); gl.uniform3f(p.L, (lx - x) / w, (ly - y) / h, lf); gl.uniform1f(p.al, al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (!O) gl.enable(gl.BLEND);
  }
  function flush() {
    if (!nq) return; const t = TEX[lot], n = nq; nq = 0; if (!t) return; const p = P.spr; gl.useProgram(p.p); attr(3); bind(t); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEW[n]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    gl.uniform2f(p.V, V.W, V.H); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
  }
  function use(t) { if (lot !== t) { flush(); lot = t; } if (nq >= MAXQ) flush(); }
  const b = v => v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0;
  /* couleur prémultipliée ; a = 0 : additif */
  const rgba = (r, g, bl, a) => (b(a) << 24 | b(bl) << 16 | b(g) << 8 | b(r)) >>> 0;
  function vert(o, x, y, u, v, c) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; }
  /* objet S, pied posé en (x,y), px = pixels par unité ; clip : part cachée du bas (0..1) */
  function spr(S, x, y, px, c, rot = 0, fx = 1, sy = 1, clip = 0) {
    if (!S) return; use(S.t); const o = nq * 20, co = Math.cos(rot), si = Math.sin(rot), x0 = S.x0 * px * fx, x1 = S.x1 * px * fx, y1 = -S.y1 * px * sy, y0 = -(S.y0 + (S.y1 - S.y0) * clip) * px * sy, vb = S.v1 - (S.v1 - S.v0) * clip;
    vert(o, x + x0 * co - y1 * si, y + x0 * si + y1 * co, S.u0, S.v0, c); vert(o + 5, x + x1 * co - y1 * si, y + x1 * si + y1 * co, S.u1, S.v0, c);
    vert(o + 10, x + x0 * co - y0 * si, y + x0 * si + y0 * co, S.u0, vb, c); vert(o + 15, x + x1 * co - y0 * si, y + x1 * si + y0 * co, S.u1, vb, c); nq++;
  }
  function poly(x0, y0, x1, y1, x2, y2, x3, y3, c, c2) { use('s_fx'); const o = nq * 20, S = ATLAS.fx.px, u = (S.u0 + S.u1) / 2, v = (S.v0 + S.v1) / 2; if (c2 === undefined) c2 = c; vert(o, x0, y0, u, v, c); vert(o + 5, x1, y1, u, v, c); vert(o + 10, x2, y2, u, v, c2); vert(o + 15, x3, y3, u, v, c2); nq++; }
  function line(x0, y0, x1, y1, w, c) { const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d * w / 2, ny = (x1 - x0) / d * w / 2; poly(x0 + nx, y0 + ny, x1 + nx, y1 + ny, x0 - nx, y0 - ny, x1 - nx, y1 - ny, c); }
  /* morceau d'un fond (uv) */
  function part(t, x, y, w, h, u0, v0, u1, v1, c) { use(t); const o = nq * 20; vert(o, x, y, u0, v0, c); vert(o + 5, x + w, y, u1, v0, c); vert(o + 10, x, y + h, u0, v1, c); vert(o + 15, x + w, y + h, u1, v1, c); nq++; }
  /* image calée sur le fond (scène de parole) */
  function pose(S, c, dx = 0, dy = 0, sy = 1) { if (!S) return; const h = S.h * V.ih * sy; part(S.t, V.ix + (S.x + dx) * V.Q, V.iy + (S.y + S.h) * V.ih - h + dy, S.w * V.Q, h, S.u0, S.v0, S.u1, S.v1, c); }
  return { V, cadre, pose, cv, TEX, init, size, place, script, bg, fond, mem, flush, spr, poly, line, part, rgba, get lost() { return lost; } };
})();
