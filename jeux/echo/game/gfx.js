'use strict';
/* Écho - rendu WebGL. Une image de sol, puis un seul lot de sprites. Rien n'est alloué pendant une image.
   Le sol est incliné de 55° : y du monde est réduit par SY, la hauteur z par SZ. */
const Gfx = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const SY = Math.sin(55 * Math.PI / 180), SZ = Math.cos(55 * Math.PI / 180);
  const V = { w: 10.8, h: 24, s: 60, oy: 12, q: 1, sx: 0, sy: 0 };
  let lost = false;
  const HP = 'precision mediump float;\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, 'precision highp float;\n' + vs], [gl.FRAGMENT_SHADER, HP + fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const FVS = 'attribute vec2 a;uniform vec4 R;varying vec2 v;varying vec2 q;void main(){v=R.xy+a*R.zw;q=a;gl_Position=vec4(a*2.-1.,0.,1.);}';
  const FFS = 'varying vec2 v;varying vec2 q;uniform sampler2D T;uniform vec4 K;void main(){vec3 c=texture2D(T,v).rgb;vec2 e=q-.5;float g=1.-dot(e,e)*K.w;gl_FragColor=vec4(c*K.rgb*g,1.);}';
  const SVS = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute vec4 m;uniform vec4 V;varying vec2 v;varying vec4 c;varying vec2 g;void main(){v=u;c=k;g=m.xy;gl_Position=vec4((a+V.zw)/V.xy*2.-1.,0.,1.);}';
  /* alpha prémultiplié. g.x : teinte par la lumière (échos), g.y : éclat blanc (impact). c.a = 0 : mélange additif */
  const SFS = 'varying vec2 v;varying vec4 c;varying vec2 g;uniform sampler2D T;void main(){vec4 x=texture2D(T,v);float l=dot(x.rgb,vec3(.34,.5,.16));vec3 q=mix(x.rgb*c.rgb,c.rgb*(x.a*.24+l*1.25)+vec3(l*l*l*.5*c.a),g.x);gl_FragColor=vec4(mix(q,vec3(x.a*c.a),g.y),x.a*c.a);}';
  const MAXQ = 2600, FL = 6, buf = new ArrayBuffer(MAXQ * 4 * FL * 4), F = new Float32Array(buf), U = new Uint32Array(buf), VIEW = new Uint8Array(buf);
  let P, vbQ, vbS, ibS, tA, tF, nq = 0, atlasImg, floorImg = null, peak = 0;
  const VIEWS = []; for (let i = 0; i <= MAXQ; i += 50) VIEWS.push(new Float32Array(buf, 0, i * 4 * FL));     // tranches prêtes : pas de sous-tableau créé en jeu
  function tex(src, mip) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); up(src, mip); return t;
  }
  function up(src, mip) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!mip); gl.texImage2D(gl.TEXTURE_2D, 0, mip ? gl.RGBA : gl.RGB, mip ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  }
  function setup() {
    P = { f: prog(FVS, FFS, ['a'], 'R K T'), s: prog(SVS, SFS, ['a', 'u', 'k', 'm'], 'V T') };
    gl.activeTexture(gl.TEXTURE1); tF = tex(floorImg || new ImageData(2, 2), false); gl.activeTexture(gl.TEXTURE0); tA = tex(atlasImg, true);
    vbQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; ix[j] = b; ix[j + 1] = b + 1; ix[j + 2] = b + 2; ix[j + 3] = b + 2; ix[j + 4] = b + 1; ix[j + 5] = b + 3; }
    ibS = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.DITHER); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.f.p); gl.uniform1i(P.f.T, 1); gl.useProgram(P.s.p); gl.uniform1i(P.s.T, 0);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); size(); lost = false; });
  function size() {
    const r = cv.parentElement.getBoundingClientRect(), W = r.width || 360, H = r.height || 640;
    const s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q; cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0);
    const a = W / H, need = 19.3; V.w = 10.7; V.h = V.w / a; if (V.h < need) { V.h = need; V.w = need * a; } V.cw = W; V.ch = H;
    const extra = V.h - need; V.oy = 8.7 + extra * .52; V.s = cv.width / V.w; gl.viewport(0, 0, cv.width, cv.height);
  }
  /* sol : l'image couvre 14,4 x 28,8 mètres d'écran, centrée sur l'origine */
  function floor(r, g, b, vig) {
    const p = P.f; gl.disable(gl.BLEND); gl.useProgram(p.p); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(p.R, .5 - (V.w / 2 + V.sx) / 14.4, .5 + (V.oy + V.sy) / 28.8, V.w / 14.4, -V.h / 28.8); gl.uniform4f(p.K, r, g, b, vig); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  function flush() {
    if (!nq) return; if (nq > peak) peak = nq; const p = P.s; gl.useProgram(p.p); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEWS[Math.min(VIEWS.length - 1, Math.ceil(nq / 50))]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    gl.uniform4f(p.V, V.w, V.h, V.w / 2 + V.sx, V.oy + V.sy); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  const b8 = v => v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0;
  /* couleur prémultipliée ; add = 1 : additif */
  const col = (r, g, b, a, add) => (b8(add ? 0 : a) << 24 | b8(b * a) << 16 | b8(g * a) << 8 | b8(r * a)) >>> 0;
  const mode = (tint, flash) => (b8(flash) << 8 | b8(tint)) >>> 0;
  function vert(o, x, y, u, v, c, m) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; U[o + 5] = m; }
  /* image A posée au point d'écran (x,y), relatif à l'origine du monde */
  function spr(A, x, y, sx, sy, rot, c, m) {
    if (nq >= MAXQ) return; const x0 = A.x0 * sx, x1 = A.x1 * sx, y0 = A.y0 * sy, y1 = A.y1 * sy, o = nq * 4 * FL; m = m | 0;
    if (rot === 0) { vert(o, x + x0, y + y0, A.u0, A.v1, c, m); vert(o + 6, x + x1, y + y0, A.u1, A.v1, c, m); vert(o + 12, x + x0, y + y1, A.u0, A.v0, c, m); vert(o + 18, x + x1, y + y1, A.u1, A.v0, c, m); nq++; return; }
    const co = Math.cos(rot), si = Math.sin(rot);
    vert(o, x + x0 * co - y0 * si, y + x0 * si + y0 * co, A.u0, A.v1, c, m); vert(o + 6, x + x1 * co - y0 * si, y + x1 * si + y0 * co, A.u1, A.v1, c, m);
    vert(o + 12, x + x0 * co - y1 * si, y + x0 * si + y1 * co, A.u0, A.v0, c, m); vert(o + 18, x + x1 * co - y1 * si, y + x1 * si + y1 * co, A.u1, A.v0, c, m); nq++;
  }
  /* image posée à plat sur le sol au point du monde (x,y) */
  function flat(A, x, y, r, rot, c, m) {
    if (nq >= MAXQ) return; const co = Math.cos(rot) * r, si = Math.sin(rot) * r, o = nq * 4 * FL, x0 = A.x0, x1 = A.x1, y0 = A.y0, y1 = A.y1; m = m | 0;
    vert(o, x + x0 * co - y0 * si, (y + x0 * si + y0 * co) * SY, A.u0, A.v1, c, m); vert(o + 6, x + x1 * co - y0 * si, (y + x1 * si + y0 * co) * SY, A.u1, A.v1, c, m);
    vert(o + 12, x + x0 * co - y1 * si, (y + x0 * si + y1 * co) * SY, A.u0, A.v0, c, m); vert(o + 18, x + x1 * co - y1 * si, (y + x1 * si + y1 * co) * SY, A.u1, A.v0, c, m); nq++;
  }
  /* trait lumineux entre deux points d'écran */
  function line(x0, y0, x1, y1, w0, w1, c0, c1) {
    if (nq >= MAXQ) return; const L = ATLAS.line, dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) || 1e-4, nx = -dy / d, ny = dx / d, o = nq * 4 * FL, u = (L.u0 + L.u1) / 2;
    vert(o, x0 + nx * w0, y0 + ny * w0, u, L.v0, c0, 0); vert(o + 6, x1 + nx * w1, y1 + ny * w1, u, L.v0, c1, 0); vert(o + 12, x0 - nx * w0, y0 - ny * w0, u, L.v1, c0, 0); vert(o + 18, x1 - nx * w1, y1 - ny * w1, u, L.v1, c1, 0); nq++;
  }
  function quad(x0, y0, x1, y1, a, b, c, d) { if (nq >= MAXQ) return; const L = ATLAS.px, u = (L.u0 + L.u1) / 2, v = (L.v0 + L.v1) / 2, o = nq * 4 * FL; vert(o, x0, y0, u, v, a, 0); vert(o + 6, x1, y0, u, v, b, 0); vert(o + 12, x0, y1, u, v, c, 0); vert(o + 18, x1, y1, u, v, d, 0); nq++; }
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = src; });
  const floors = [];
  let curF = -1;
  async function setFloor(k) { if (curF === k) return; curF = k; const i = floors[k] || (floors[k] = await img(SOLS[k])); if (curF !== k) return; floorImg = i; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tF); up(i, false); gl.activeTexture(gl.TEXTURE0); }
  async function load() { atlasImg = await img(ATLAS_SRC); setup(); size(); }
  return { V, SY, SZ, load, size, floor, setFloor, flush, spr, flat, line, quad, col, mode, cv, get lost() { return lost; }, get peak() { return peak; } };
})();
