'use strict';
/* Rendu WebGL : un decor opaque, puis quelques dizaines de quadrilateres. Aucune allocation pendant une image. */
const G = (() => {
  const cv = document.getElementById('c'), gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { w: 720, h: 1040, W: 1, H: 1, q: 1, k: 1 };                                  // repere : 1 unite = largeur d'ecran ; y vers le bas, 0 en haut
  let lost = false, ps, pb, vb, ib, nq = 0, cur = null, tex = {}, pend = {}; const HP = 'precision mediump float;\n';
  const prog = (vs, fs, at, un) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, (t === gl.VERTEX_SHADER ? 'precision highp float;\n' : HP) + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    at.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = { p }; un.split(' ').forEach(u => o[u] = gl.getUniformLocation(p, u)); return o; };
  const MAX = 220, buf = new ArrayBuffer(MAX * 80), F = new Float32Array(buf), U = new Uint32Array(buf), VUE = []; for (let i = 0; i <= MAX; i++) VUE[i] = new Float32Array(buf, 0, i * 20);
  function setup() {
    ps = prog('attribute vec2 a;attribute vec2 u;attribute vec4 k;uniform vec2 V;varying vec2 v;varying vec4 c;void main(){v=u;c=k;gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}', 'varying vec2 v;varying vec4 c;uniform sampler2D T;void main(){vec4 x=texture2D(T,v);gl_FragColor=vec4(x.rgb*c.rgb,x.a*c.a);}', ['a', 'u', 'k'], 'V T');
    pb = prog('attribute vec2 a;attribute vec2 u;uniform vec2 V;varying vec2 v;void main(){v=u;gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}', 'varying vec2 v;uniform sampler2D T;uniform vec3 M;uniform vec3 L;uniform float D;void main(){vec3 x=texture2D(T,v).rgb;float g=dot(x,vec3(.3,.55,.15));x*=M+L*smoothstep(.45,.95,g);x*=1.-.45*smoothstep(.72,1.,v.y);gl_FragColor=vec4(x*D,1.);}', ['a', 'u'], 'V T M L D');
    vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { const n = Object.keys(tex); tex = {}; pend = {}; setup(); size(); Promise.all(n.map(charge)).then(() => { lost = false; }); });
  /* image decodee hors du fil principal puis envoyee a la carte : seulement pendant un changement de decor */
  function charge(n) {
    if (tex[n]) return Promise.resolve(); if (pend[n]) return pend[n];
    return pend[n] = (async () => {
      const i = new Image(); i.src = IMAGES[n]; await i.decode(); let b = i; if (window.createImageBitmap) try { b = await createImageBitmap(i, { premultiplyAlpha: 'premultiply' }); } catch (e) { b = i; }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, b === i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      const pot = !n.startsWith('d_'); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); if (pot) gl.generateMipmap(gl.TEXTURE_2D);
      if (b.close) b.close(); cur = null; tex[n] = t; delete pend[n];
    })();
  }
  function garde(noms) { for (const n in tex) if (!noms.includes(n)) { gl.deleteTexture(tex[n]); delete tex[n]; } cur = null; }
  function size() { const W = V.W = cv.clientWidth || 360, H = V.H = cv.clientHeight || 640, s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q; cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0); gl.viewport(0, 0, cv.width, cv.height); }
  function fond(n, m, l, d, x0, y0, w, h) {
    gl.clearColor(.141, .082, .149, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (!tex[n]) return;
    const o = F; o[0] = x0; o[1] = y0; o[2] = 0; o[3] = 0; o[5] = x0 + w; o[6] = y0; o[7] = 1; o[8] = 0; o[10] = x0; o[11] = y0 + h; o[12] = 0; o[13] = 1; o[15] = x0 + w; o[16] = y0 + h; o[17] = 1; o[18] = 1;
    gl.disable(gl.BLEND); gl.useProgram(pb.p); at(2); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform2f(pb.V, V.W, V.H); gl.uniform3f(pb.M, m[0], m[1], m[2]); gl.uniform3f(pb.L, l[0], l[1], l[2]); gl.uniform1f(pb.D, d);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, VUE[1]); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.enable(gl.BLEND); cur = null;
  }
  function at(n) { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); for (let i = 0; i < 3; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8); if (n > 2) gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16); }
  function flush() { if (!nq) return; gl.useProgram(ps.p); at(3); gl.bindTexture(gl.TEXTURE_2D, tex[cur]); gl.uniform2f(ps.V, V.W, V.H); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VUE[nq]); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0; }
  /* couleur premultipliee ; a = 0 : melange additif */
  const rgba = (r, g, b, a) => ((a * 255 & 255) << 24 | (Math.min(1, b) * 255 & 255) << 16 | (Math.min(1, g) * 255 & 255) << 8 | (Math.min(1, r) * 255 & 255)) >>> 0;
  function put(o, x, y, u, v, c) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; }
  /* sprite r (metres : x0,z0,x1,z1 + uv) pose en (x,y) ecran ; sx,sy pixels par metre ; ob : inclinaison du haut ; fl : miroir */
  function spr(t, r, x, y, sx, sy, ob, c) {
    if (!tex[t] || !r) return; if (cur !== t) { flush(); cur = t; } if (nq >= MAX) flush();
    const o = nq * 20, h = ob * (r[3] - r[1]) * sy; put(o, x + r[0] * sx + h, y - r[3] * sy, r[4], r[5], c); put(o + 5, x + r[2] * sx + h, y - r[3] * sy, r[6], r[5], c); put(o + 10, x + r[0] * sx, y - r[1] * sy, r[4], r[7], c); put(o + 15, x + r[2] * sx, y - r[1] * sy, r[6], r[7], c); nq++;
  }
  setup(); size();
  return { V, cv, charge, garde, size, fond, spr, flush, rgba, a: n => !!tex[n], get lost() { return lost; } };
})();
