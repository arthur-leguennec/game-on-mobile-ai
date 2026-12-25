'use strict';
/* Colosse - rendu WebGL. Tout est prealloue : aucune allocation pendant une image.
   Trois programmes : ciel, pieces de geant (basse definition + grain net), objets (un seul lot). */
const G = (() => {
  const cv = document.getElementById('c');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw Error('WebGL indisponible');
  /* camera : centre (x,y) en metres, z = recul (1 = de pres), w/h = metres visibles a z = 1 */
  const V = { w: 12, h: 26, x: 0, y: 10, z: 1, r: 0, q: 1, px: 60 };
  let lost = false;
  const HP = 'precision highp float;\n';
  function prog(vs, fs, attrs, unis) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, HP + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    const o = { p }; for (const u of unis.split(' ')) o[u] = gl.getUniformLocation(p, u); return o;
  }
  const SKYV = 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a*2.-1.,0.,1.);}';
  /* hz : hauteur de l'horizon a l'ecran (0..1) ; su : soleil ; ni : nuit ; re : reve */
  const SKYF = `varying vec2 p;uniform vec3 C0,C1,C2,SC;uniform vec3 su;uniform float hz,t,ni,asp,cx,cy;uniform sampler2D N;
  void main(){float y=(p.y-hz)/(1.15-hz*.5);vec3 c=mix(mix(C2,C1,smoothstep(-.05,.42,y)),C0,smoothstep(.34,1.05,y));
    vec2 q=vec2((p.x-su.x)*asp,p.y-su.y);float d=length(q);
    c+=SC*(.55*exp(-d*3.2)+.8*exp(-d*13.)+smoothstep(su.z,su.z*.93,d)*1.2);
    vec2 u=vec2(p.x*asp*.55+cx,p.y*1.25+cy);
    float n=texture2D(N,u*vec2(.55,1.35)+t*.0021).r*.6+texture2D(N,u*vec2(1.3,3.1)-t*.0033).g*.4;
    float cl=smoothstep(.50,.74,n)*smoothstep(-.15,.35,y);
    c=mix(c,mix(C2,vec3(1.),.35)+SC*.16*exp(-d*2.),cl*.55*(1.-ni*.7));
    if(ni>.01){float s=texture2D(N,u*1.7).a+.7*texture2D(N,u*2.9+.37).a;c+=ni*s*(.6+.4*sin(t*2.+p.x*40.+p.y*63.))*smoothstep(.0,.4,y)*vec3(.95,.93,1.);}
    c+=(texture2D(N,gl_FragCoord.xy/256.).b-.5)/120.;gl_FragColor=vec4(c,1.);}`;
  /* piece : R emprise de repos, M matrice, B souffle (centre, rayon, amplitude) */
  const PV = `attribute vec2 a;uniform vec4 C,R,U,M,B;varying vec2 l,v;varying float wy;
  void main(){l=mix(R.xy,R.zw,a);v=vec2(mix(U.x,U.z,a.x),mix(U.w,U.y,a.y));
    vec2 q=l-B.xy;vec2 k=l+q*B.w*exp(-dot(q,q)/(B.z*B.z));
    vec2 w=vec2(M.x*k.x-M.y*k.y,M.y*k.x+M.x*k.y)+M.zw;wy=w.y;gl_Position=vec4((w-C.xy)*C.zw,0.,1.);}`;
  const PF = `varying vec2 l,v;varying float wy;uniform sampler2D T,D;uniform vec4 mk,ti,fo,he;uniform vec3 li;uniform vec2 kd;uniform float sh,t,calm,gs;
  void main(){vec4 b=texture2D(T,v);
    if(sh>0.){gl_FragColor=vec4(0.,0.,0.,b.a*b.a*sh);return;}
    vec3 d=texture2D(D,l*.125).rgb;float e=texture2D(D,vec2(l.y,-l.x)*.029+.3).b;
    float a=smoothstep(.5-kd.y,.5+kd.y,b.a+(d.b-.5)*.55*kd.x);
    vec3 c=b.rgb/max(b.a,.05);
    float m=clamp(dot(c,mk.xyz)+mk.w+(d.b-.5)*.8,0.,1.);
    float g=.5+(mix(d.r,d.g,m)-.5)*gs;
    c*=mix(1.,(.02+1.96*g)*(.62+.76*e),kd.x);
    c*=ti.rgb*li;
    float em=clamp((b.r-b.b*1.5-.22*b.a)*2.4,0.,1.)*he.x;
    float wv=he.z>0.?smoothstep(.35,1.,sin(wy*he.y-t*he.z)):0.;
    c=mix(c,c*vec3(.80,.42,.34),em*(1.-wv)*.8);c+=em*(vec3(1.,.36,.08)*(.02+.75*wv)*(1.-calm*.8)+calm*vec3(.1,.35,.4)*.4);
    c+=he.w*d.g*m*vec3(.8,.72,1.)*(.55+.45*sin(t*1.7+l.x*2.1+l.y*3.7));
    float f=clamp(ti.a+fo.a*exp(-max(wy,0.)*.035),0.,1.);
    c=mix(c,fo.rgb,f);
    gl_FragColor=vec4(c*a,a);}`;
  const SV = 'attribute vec2 a;attribute vec2 u;attribute vec4 k;attribute float f;uniform vec4 C;varying vec2 v;varying vec4 c;varying float g;void main(){v=u;c=k;g=f;gl_Position=vec4((a-C.xy)*C.zw,0.,1.);}';
  /* alpha premultiplie ; k.a = 0 donne un melange additif dans le meme lot ; g : aplat de couleur */
  const SF = 'varying vec2 v;varying vec4 c;varying float g;uniform sampler2D T;void main(){vec4 x=texture2D(T,v);gl_FragColor=vec4(mix(x.rgb,vec3(x.a),g)*c.rgb,x.a*c.a);}';

  const MAXQ = 1600, FL = 6, GR = 8;
  const buf = new ArrayBuffer(MAXQ * 4 * FL * 4), F = new Float32Array(buf), U = new Uint32Array(buf);
  const VIEWS = []; for (let i = 0; i <= MAXQ; i++) VIEWS[i] = new Float32Array(buf, 0, i * 4 * FL);
  let P, vbQ, vbG, ibG, vbS, ibS, nq = 0, atlasImg, tA, tN, tG = null, tD = null, gi = null;

  function noiseTex() {                                   // r,g = fbm, b = grain, a = etoiles ; periodique
    const n = 256, d = new Uint8Array(n * n * 4), rnd = Math.random, f = [new Float32Array(n * n), new Float32Array(n * n)];
    for (const a of f) for (let o = 4, amp = .5; o <= 64; o *= 2, amp *= .5) {
      const g = new Float32Array(o * o).map(rnd), c = n / o;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let gx = x / c, gy = y / c, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const x1 = (ix + 1) % o, y1 = (iy + 1) % o;
        a[y * n + x] += amp * ((g[iy * o + ix] * (1 - fx) + g[iy * o + x1] * fx) * (1 - fy) + (g[y1 * o + ix] * (1 - fx) + g[y1 * o + x1] * fx) * fy);
      }
    }
    for (let i = 0; i < n * n; i++) { d[i * 4] = f[0][i] * 262; d[i * 4 + 1] = f[1][i] * 262; d[i * 4 + 2] = rnd() * 255; }
    for (let i = 0; i < 110; i++) { const x = rnd() * n | 0, y = rnd() * n | 0, b = 60 + 195 * rnd() ** 3; for (const [dx, dy, k] of [[0, 0, 1], [1, 0, .4], [-1, 0, .4], [0, 1, .4], [0, -1, .4]]) { const j = (((y + dy) & 255) * n + ((x + dx) & 255)) * 4 + 3; d[j] = Math.max(d[j], b * k); } }
    return d;
  }
  const noise = noiseTex();
  function tex(unit, src, w, rep, old) {
    const t = old || gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !w && !rep);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, w, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, rep ? gl.RGB : gl.RGBA, rep ? gl.RGB : gl.RGBA, gl.UNSIGNED_BYTE, src);
    const wr = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, w ? gl.LINEAR : gl.LINEAR_MIPMAP_NEAREST);
    if (!w) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  function setup() {
    P = { sky: prog(SKYV, SKYF, ['a'], 'C0 C1 C2 SC su hz t ni asp cx cy N'), part: prog(PV, PF, ['a'], 'C R U M B T D mk ti fo he li kd sh t calm gs'), spr: prog(SV, SF, ['a', 'u', 'k', 'f'], 'C T') };
    tA = tex(0, atlasImg); tN = tex(1, noise, 256, true); if (gi) { tG = tex(2, gi[0]); tD = tex(3, gi[1], 0, true); }
    const B = (tg, d, u) => { const b = gl.createBuffer(); gl.bindBuffer(tg, b); gl.bufferData(tg, d, u || gl.STATIC_DRAW); return b; };
    vbQ = B(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    const g = [], ix = []; for (let j = 0; j <= GR; j++) for (let i = 0; i <= GR; i++) g.push(i / GR, j / GR);
    for (let j = 0; j < GR; j++) for (let i = 0; i < GR; i++) { const b = j * (GR + 1) + i; ix.push(b, b + 1, b + GR + 1, b + GR + 1, b + 1, b + GR + 2); }
    vbG = B(gl.ARRAY_BUFFER, new Float32Array(g)); ibG = B(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix));
    vbS = B(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    const q = new Uint16Array(MAXQ * 6); for (let i = 0, j = 0; i < MAXQ; i++, j += 6) { const b = i * 4; q[j] = b; q[j + 1] = b + 1; q[j + 2] = b + 2; q[j + 3] = b + 2; q[j + 4] = b + 1; q[j + 5] = b + 3; }
    ibS = B(gl.ELEMENT_ARRAY_BUFFER, q);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.sky.p); gl.uniform1i(P.sky.N, 1); gl.useProgram(P.part.p); gl.uniform1i(P.part.T, 2); gl.uniform1i(P.part.D, 3); gl.useProgram(P.spr.p); gl.uniform1i(P.spr.T, 0);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { setup(); size(); lost = false; });

  function size() {
    const W = innerWidth || 360, H = innerHeight || 640, s = Math.min(devicePixelRatio || 1, Math.sqrt(1.16e6 / (W * H))) * V.q;   // plafond 720x1600
    cv.width = Math.max(2, W * s | 0); cv.height = Math.max(2, H * s | 0);
    const a = W / H; if (a < .62) { V.w = 12.4; V.h = V.w / a; } else { V.h = 20; V.w = V.h * a; }
    V.px = cv.width / V.w; gl.viewport(0, 0, cv.width, cv.height);
  }
  function attr(n) { for (let i = 0; i < 4; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); }
  const u3 = (l, c) => gl.uniform3f(l, c[0], c[1], c[2]);
  const cam = l => gl.uniform4f(l, V.x, V.y, 2 / (V.w * V.z), 2 / (V.h * V.z));

  function sky(e) {
    const p = P.sky; gl.disable(gl.BLEND); gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbQ); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    u3(p.C0, e.c0); u3(p.C1, e.c1); u3(p.C2, e.c2); u3(p.SC, e.sc); u3(p.su, e.su); gl.uniform1f(p.hz, e.hz); gl.uniform1f(p.t, e.t % 3600); gl.uniform1f(p.ni, e.ni); gl.uniform1f(p.asp, V.w / V.h);
    gl.uniform1f(p.cx, e.cx % 1000); gl.uniform1f(p.cy, V.y * .0012); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  /* etat commun aux pieces d'une image */
  function parts(e) {
    const p = P.part; gl.useProgram(p.p); attr(1); gl.bindBuffer(gl.ARRAY_BUFFER, vbG); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibG);
    cam(p.C); gl.uniform4f(p.mk, e.mk[0], e.mk[1], e.mk[2], e.mk[3]); gl.uniform4f(p.fo, e.fog[0], e.fog[1], e.fog[2], e.mist); gl.uniform4f(p.he, e.he[0], e.he[1], e.he[2], e.he[3]); u3(p.li, e.li); gl.uniform1f(p.t, e.t % 3600); gl.uniform1f(p.calm, e.calm); gl.uniform1f(p.gs, e.gs);
  }
  /* m : gabarit ; M : bone {c,s,tx,ty} ; br : souffle ; ombre : decalage si sh > 0 */
  function part(m, M, bx, by, brr, ba, r, g, b, fog, sh, ox, oy) {
    const p = P.part; gl.uniform4f(p.R, m.x0, m.y0, m.x1, m.y1); gl.uniform4f(p.U, m.u0, m.v0, m.u1, m.v1); gl.uniform4f(p.M, M.c, M.s, M.tx + ox, M.ty + oy); gl.uniform4f(p.B, bx, by, brr, ba);
    gl.uniform4f(p.ti, r, g, b, fog); gl.uniform1f(p.sh, sh);
    const mag = V.px / V.z / m.k, k = Math.min(1, Math.max(0, (mag - .7) / 1.6)); gl.uniform2f(p.kd, m.net ? 0 : k, Math.min(.5, .72 / Math.max(1, mag)));
    gl.drawElements(gl.TRIANGLES, GR * GR * 6, gl.UNSIGNED_SHORT, 0);
  }
  function flush() {
    if (!nq) return; const p = P.spr; gl.useProgram(p.p); attr(4); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VIEWS[nq]);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 24, 20);
    cam(p.C); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibS); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0;
  }
  const c1 = v => v < 0 ? 0 : v > 1 ? 255 : v * 255 | 0;
  /* couleur r,v,b et opacite a ; add : melange additif */
  const col = (r, g, b, a = 1, add) => (((add ? 0 : c1(a)) << 24) | (c1(b * a) << 16) | (c1(g * a) << 8) | c1(r * a)) >>> 0;
  const WHITE = 0xffffffff;
  function vert(o, x, y, u, v, c, f) { F[o] = x; F[o + 1] = y; F[o + 2] = u; F[o + 3] = v; U[o + 4] = c; F[o + 5] = f; }
  function spr(S, x, y, sx, sy, rot, c, f, c2) {
    if (nq >= MAXQ) flush(); const co = Math.cos(rot), si = Math.sin(rot), x0 = S.x0 * sx, x1 = S.x1 * sx, y0 = S.y0 * sy, y1 = S.y1 * sy, o = nq * 24; if (c2 === undefined) c2 = c;
    vert(o, x + x0 * co - y0 * si, y + x0 * si + y0 * co, S.u0, S.v1, c2, f); vert(o + 6, x + x1 * co - y0 * si, y + x1 * si + y0 * co, S.u1, S.v1, c2, f);
    vert(o + 12, x + x0 * co - y1 * si, y + x0 * si + y1 * co, S.u0, S.v0, c, f); vert(o + 18, x + x1 * co - y1 * si, y + x1 * si + y1 * co, S.u1, S.v0, c, f); nq++;
  }
  function quad(x0, y0, x1, y1, x2, y2, x3, y3, c, c2) { if (nq >= MAXQ) flush(); const o = nq * 24, S = ATLAS.px; if (c2 === undefined) c2 = c; vert(o, x0, y0, S.u0, S.v0, c, 0); vert(o + 6, x1, y1, S.u0, S.v0, c, 0); vert(o + 12, x2, y2, S.u0, S.v0, c2, 0); vert(o + 18, x3, y3, S.u0, S.v0, c2, 0); nq++; }
  function line(x0, y0, x1, y1, w, c) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w * .5, ny = dx / l * w * .5; quad(x0 + nx, y0 + ny, x0 - nx, y0 - ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, c); }
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => ok(i)); i.onerror = () => no(Error('image illisible')); i.src = src; });
  async function load() { atlasImg = await img(ATLAS_SRC); setup(); size(); }
  /* change de geant : decode hors du fil, puis remplace les deux textures (sous un ecran de transition) */
  async function giant(def) { const a = await img(def.src), d = await img(def.det); gi = [a, d]; tG = tex(2, a, 0, false, tG); tD = tex(3, d, 0, true, tD); for (const n in def.meta) { const m = def.meta[n]; m.k = (m.u1 - m.u0) * 2048 / (m.x1 - m.x0); } }
  return { V, load, giant, size, sky, parts, part, flush, spr, quad, line, col, WHITE, cv, gl, get lost() { return lost; } };
})();
