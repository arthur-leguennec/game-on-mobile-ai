'use strict';
/* Le drap et la lampe. Un decor opaque, puis des pieces de peau articulees : un appel de dessin par marionnette, aucune allocation pendant une image. */
const G = (() => {
  const cv = document.getElementById('c'), gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const V = { W: 1, H: 1, q: 1, lx: .5, ly: .5, lr: 1, lf: 1 };                           // lampe : centre (pixels), rayon, vacillement
  let lost = false, ps, pb, vb, ib, nq = 0, cur = null, tex = {}, dim = {}, pend = {}, biais = 0;
  const LAMPE = 'uniform vec4 Q;float lampe(vec2 p){float d=length((p-Q.xy)*vec2(1.,.82))/Q.z;return Q.w*(1.-.72*smoothstep(.34,1.,d))*(1.-smoothstep(.98,1.25,d));}';
  const prog = (vs, fs, at, un) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, 'precision ' + (t === gl.VERTEX_SHADER ? 'highp' : 'mediump') + ' float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    at.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const o = { p }; un.split(' ').forEach(u => o[u] = gl.getUniformLocation(p, u)); return o; };
  const MAX = 160, buf = new ArrayBuffer(MAX * 80), F = new Float32Array(buf), U = new Uint32Array(buf), VUE = []; for (let i = 0; i <= MAX; i++) VUE[i] = new Float32Array(buf, 0, i * 20);
  function setup() {
    /* l'eclairage est calcule aux sommets pour les pieces (elles sont petites), au pixel pour le decor */
    ps = prog('attribute vec2 a;attribute vec2 u;attribute vec4 k;uniform vec2 V;varying vec2 v;varying vec4 c;' + LAMPE + 'void main(){v=u;c=vec4(k.rgb*min(1.15,lampe(a)*1.06),k.a);gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}', 'varying vec2 v;varying vec4 c;uniform sampler2D T;uniform float B;void main(){vec4 x=texture2D(T,v,B);gl_FragColor=vec4(x.rgb*c.rgb*c.a,x.a*c.a);}', ['a', 'u', 'k'], 'V T B Q');
    /* E : bande d'eau (haut, bas) dont seules les teintes bleues ondulent ; t : temps ; f : souffle des feux */
    pb = prog('attribute vec2 a;attribute vec2 u;uniform vec2 V;varying vec2 v;varying vec2 p;void main(){v=u;p=a;gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}', 'varying vec2 v;varying vec2 p;uniform sampler2D T;uniform vec3 M;uniform vec2 E;uniform vec2 t;' + LAMPE + 'void main(){vec3 x=texture2D(T,v).rgb;if(v.y>E.x&&v.y<E.y){float s=.0028+.006*(v.y-E.x);vec3 z=texture2D(T,v+vec2(sin(v.y*190.+t.x)*s,sin(v.x*17.+t.x*.7)*s*.35)).rgb;x=mix(x,z,clamp((x.b-x.r)*7.,0.,1.)*clamp((z.b-z.r)*7.,0.,1.));}float w=clamp((x.r-x.b)*2.2-1.05,0.,1.)*step(.48,x.g);gl_FragColor=vec4(x*mix(M*lampe(p),vec3(t.y),w*.85*min(1.,Q.w*Q.z/V0)),1.);}'.replace('V0', '300.'), ['a', 'u'], 'V T M E t Q');
    vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(.035, .028, .022, 1);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { const n = Object.keys(tex); tex = {}; pend = {}; setup(); size(); Promise.all(n.map(charge)).then(() => { lost = false; }); });
  /* image decodee hors du fil principal puis envoyee a la carte : seulement quand la lampe est baissee */
  function charge(n) {
    if (tex[n]) return Promise.resolve(); if (pend[n]) return pend[n];
    return pend[n] = (async () => {
      const i = new Image(); i.src = IMAGES[n]; await i.decode(); let b = i; if (window.createImageBitmap) try { b = await createImageBitmap(i, { premultiplyAlpha: 'premultiply' }); } catch (e) { b = i; }
      const t = gl.createTexture(), mip = !n.startsWith('d_'); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, b === i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      dim[n] = [1 / (i.naturalWidth || 1024), 1 / (i.naturalHeight || 1024)]; if (b.close) b.close(); cur = null; tex[n] = t; delete pend[n];
    })();
  }
  function garde(noms) { for (const n in tex) if (!noms.includes(n)) { gl.deleteTexture(tex[n]); delete tex[n]; } cur = null; }
  function size() { const W = V.W = cv.clientWidth || 360, H = V.H = cv.clientHeight || 640, s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q; cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0); gl.viewport(0, 0, cv.width, cv.height); }
  function at(n) { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); for (let i = 0; i < 3; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8); if (n > 2) gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16); }
  function fond(n, m, e0, e1, t, souffle, x0, y0, w, h) {
    gl.clear(gl.COLOR_BUFFER_BIT); if (!tex[n]) return;
    const o = F; o[0] = x0; o[1] = y0; o[2] = 0; o[3] = 0; o[5] = x0 + w; o[6] = y0; o[7] = 1; o[8] = 0; o[10] = x0; o[11] = y0 + h; o[12] = 0; o[13] = 1; o[15] = x0 + w; o[16] = y0 + h; o[17] = 1; o[18] = 1;
    gl.disable(gl.BLEND); gl.useProgram(pb.p); at(2); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform2f(pb.V, V.W, V.H); gl.uniform3f(pb.M, m[0], m[1], m[2]); gl.uniform2f(pb.E, e0, e1); gl.uniform2f(pb.t, t % 628.318, souffle); gl.uniform4f(pb.Q, V.lx, V.ly, V.lr, V.lf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, VUE[1]); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.enable(gl.BLEND); cur = null;
  }
  function flush() { if (!nq) return; gl.useProgram(ps.p); at(3); gl.bindTexture(gl.TEXTURE_2D, tex[cur]); gl.uniform2f(ps.V, V.W, V.H); gl.uniform1f(ps.B, biais); gl.uniform4f(ps.Q, V.lx, V.ly, V.lr, V.lf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VUE[nq]); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0; }
  const rgba = (r, g, b, a) => ((a * 255 & 255) << 24 | (Math.min(1, b) * 255 & 255) << 16 | (Math.min(1, g) * 255 & 255) << 8 | (Math.min(1, r) * 255 & 255)) >>> 0;
  /* flou : une peau loin du drap donne une image large et molle */
  function flou(b) { if (b !== biais) { flush(); biais = b; } }
  /* r : [ox, oy, w, h, u, v] ; pivot (px, py) dans le repere de la marionnette, angle a en radians ; origine ecran (X, Y), echelle k, sens gauche/droite */
  function piece(t, r, px, py, a, X, Y, k, sens, c) {
    if (!tex[t] || !r) return; if (cur !== t) { flush(); cur = t; } if (nq >= MAX) flush();
    const o = nq * 20, co = Math.cos(a), si = Math.sin(a), d = dim[t], x0 = r[0], x1 = r[0] + r[2], y0 = r[1], y1 = r[1] + r[3], ob = r.length > 6, u0 = r[4] * d[0], u1 = (r[4] + (ob ? r[6] : r[2])) * d[0], v0 = r[5] * d[1], v1 = (r[5] + (ob ? r[7] : r[3])) * d[1], kx = k * sens;
    F[o] = X + kx * (px + x0 * co - y0 * si); F[o + 1] = Y + k * (py + x0 * si + y0 * co); F[o + 2] = u0; F[o + 3] = v0; U[o + 4] = c;
    F[o + 5] = X + kx * (px + x1 * co - y0 * si); F[o + 6] = Y + k * (py + x1 * si + y0 * co); F[o + 7] = u1; F[o + 8] = v0; U[o + 9] = c;
    F[o + 10] = X + kx * (px + x0 * co - y1 * si); F[o + 11] = Y + k * (py + x0 * si + y1 * co); F[o + 12] = u0; F[o + 13] = v1; U[o + 14] = c;
    F[o + 15] = X + kx * (px + x1 * co - y1 * si); F[o + 16] = Y + k * (py + x1 * si + y1 * co); F[o + 17] = u1; F[o + 18] = v1; U[o + 19] = c; nq++;
  }
  setup(); size();
  return { V, cv, charge, garde, size, fond, piece, flou, flush, rgba, a: n => !!tex[n], get lost() { return lost; } };
})();
