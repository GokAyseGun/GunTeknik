// Tombala sahnesi: kadife torba ve içinden çıkan tahta taş. Telefon ve TV aynı çizimi kullanır; dış resim ya da kütüphane yoktur.
(function (g) {
  'use strict';
  const VS = `attribute vec3 a_p;attribute vec3 a_n;attribute vec2 a_u;attribute vec4 a_c;uniform mat4 u_pv;uniform mat4 u_m;uniform vec4 u_sal;varying vec3 v_n;varying vec2 v_u;varying vec4 v_c;varying vec3 v_g;uniform vec3 u_goz;
void main(){vec3 p=a_p;float h=max(p.y,0.0);p.x+=u_sal.x*h*h*0.16+u_sal.z*sin(p.y*5.0+p.z*3.0+u_sal.w)*0.055*h;p.z+=u_sal.y*h*h*0.16+u_sal.z*sin(p.y*4.0+p.x*3.4+u_sal.w*1.3)*0.05*h;p.y*=1.0-u_sal.z*0.05*(1.0+sin(u_sal.w*0.7));vec4 w=u_m*vec4(p,1.0);v_n=(u_m*vec4(a_n,0.0)).xyz;v_u=a_u;v_c=a_c;v_g=u_goz-w.xyz;gl_Position=u_pv*w;}`;
  const FS = `precision mediump float;varying vec3 v_n;varying vec2 v_u;varying vec4 v_c;varying vec3 v_g;uniform sampler2D u_doku;uniform float u_sf;
void main(){if(v_c.a>2.5){float d=length(v_u);float s=1.0-smoothstep(0.15,1.0,d);gl_FragColor=vec4(0.0,0.0,0.0,s*s*0.62*u_sf);return;}
vec3 n=normalize(v_n),e=normalize(v_g);float l=dot(n,vec3(-0.42,0.74,0.53));float y=clamp(l*0.5+0.5,0.0,1.0);y*=y;float r=1.0-clamp(dot(n,e),0.0,1.0);vec3 c=v_c.rgb;
if(v_c.a<0.5){if(v_u.x>=0.0)c=texture2D(u_doku,v_u).rgb;vec3 b=normalize(e+vec3(-0.42,0.74,0.53));float s=pow(max(dot(n,b),0.0),28.0);c=c*(0.30+0.86*y)+vec3(1.0,0.93,0.78)*s*0.20;}
else if(v_c.a<1.5){c=c*(0.10+1.05*y)+c*r*r*1.35+vec3(0.09,0.012,0.02)*r;}
else{vec3 b=normalize(e+vec3(-0.42,0.74,0.53));float s=pow(max(dot(n,b),0.0),16.0);c=c*(0.26+0.9*y)+vec3(1.0,0.9,0.6)*s*0.45;}
gl_FragColor=vec4(c,1.0);}`;
  const carp = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let t = 0; for (let k = 0; k < 4; k++) t += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = t; } return o; };
  const mix = (a, b, t) => a + (b - a) * t, yum = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, cik = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return 1 - Math.pow(1 - t, 3); };
  function ag() { return { p: [], n: [], u: [], c: [], i: [] }; }
  // Bir yüzeyi (u,v) ızgarasından kurar, dik yönleri komşulardan bulur
  function yuzey(A, U, W, f, c, ters) {
    const b = A.p.length / 3, P = []; for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) P.push(f(i / U, j / W)); const al = (i, j) => P[Math.max(0, Math.min(U, i)) * (W + 1) + ((j % W) + W) % W];
    for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { const p = P[i * (W + 1) + j], a = al(i - 1, j), z = al(i + 1, j), s = al(i, j - 1), t = al(i, j + 1), x = [z[0] - a[0], z[1] - a[1], z[2] - a[2]], y = [t[0] - s[0], t[1] - s[1], t[2] - s[2]]; let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1, k = ters ? -1 / l : 1 / l; A.p.push(p[0], p[1], p[2]); A.n.push(n[0] * k, n[1] * k, n[2] * k); A.u.push(-1, -1); const q = c(i / U, j / W); A.c.push(q[0], q[1], q[2], q[3]); }
    for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) { const a = b + i * (W + 1) + j; A.i.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1); }
  }
  const NOK = [[0, 0], [.02, .52], [.05, .82], [.11, 1.03], [.22, 1.17], [.36, 1.18], [.5, 1.06], [.62, .84], [.71, .58], [.77, .43], [.80, .40], [.835, .42], [.88, .56], [.94, .70], [1, .78]];
  const yarcap = h => { for (let i = 1; i < NOK.length; i++) if (h <= NOK[i][0]) { const a = NOK[i - 1], b = NOK[i], t = (h - a[0]) / (b[0] - a[0]); if (h < .05) return mix(a[1], b[1], Math.sqrt(t)); const z = NOK[i - 2], y = NOK[i + 1] || b, m0 = (b[1] - z[1]) / (b[0] - z[0]) * (b[0] - a[0]), m1 = (y[1] - a[1]) / (y[0] - a[0] || 1) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * m1; } return .78; };
  function torbaAg() {
    const A = ag(), BOY = 2.35, TP = 6.2832, kiv = (h, a) => { const s = Math.min(1, Math.max(0, (h - .12) / .6)), k = .025 + .16 * s * s; return 1 + k * (Math.sin(a * 11 + Math.sin(h * 7) * .8) * .55 + Math.sin(a * 7 + 1.7 + h * 3) * .35 + Math.sin(a * 17 + .6) * .22) + .03 * Math.sin(a * 3 + h * 9); }, K = [.50, .032, .085, 1], K2 = [.12, .008, .02, 1];
    const dis = (h, a) => { const r = yarcap(h) * kiv(h, a), sr = h > .94 ? Math.sin(a * 9) * .045 : 0; return [Math.cos(a) * r, h * BOY + sr, Math.sin(a) * r * .94]; };
    yuzey(A, 54, 88, (u, v) => dis(u, v * TP), () => K, false); yuzey(A, 10, 88, (u, v) => { const q = dis(1 - u * .2, v * TP), k = 1 - .10 * Math.min(1, u * 3); return [q[0] * k, q[1] - .01, q[2] * k]; }, u => u < .15 ? [.4, .03, .07, 1] : K2, true);
    // Büzgü ipi ve iki püskülü
    const ip = [.80, .55, .16, 2]; for (let n = 0; n < 2; n++) yuzey(A, 66, 10, (u, v) => { const a = u * TP, b = v * TP, R = .46 * (1 + .03 * Math.sin(a * 11)), r = .055 * (1 + .18 * Math.sin(a * 40 + b * 2)); return [Math.cos(a) * (R + Math.cos(b) * r), .775 * BOY + n * .085 + Math.sin(b) * r, Math.sin(a) * (R + Math.cos(b) * r)]; }, () => ip, true);
    for (let n = 0; n < 2; n++) { const x0 = n ? .16 : -.10, x1 = n ? .44 : -.36, y1 = n ? .84 : .98; yuzey(A, 16, 10, (u, v) => { const b = v * TP, x = mix(x0, x1, u) + Math.sin(u * 3.1) * (n ? .1 : -.08), y = mix(.79 * BOY, y1, u), z = .47 + Math.sin(u * 1.57) * .66, r = .042; return [x + Math.cos(b) * r, y, z + Math.sin(b) * r]; }, () => ip, true); yuzey(A, 10, 14, (u, v) => { const b = v * TP, r = [.05, .10, .12, .085, .10, .115, .13, .14, .145, .15, .155][Math.round(u * 10)] * (1 + (u > .35 ? .12 * Math.sin(b * 7) : 0)); return [x1 + Math.cos(b) * r, y1 + .05 - u * .42, .47 + .69 + .02 * u + Math.sin(b) * r]; }, () => ip, true); }
    return A;
  }
  // Taş: iki yüzü oymalı, kenarı pahlı tahta pul. Yüzü +z yönüne bakar
  function tasAg() {
    const A = ag(), TP = 6.2832, W = 56, HL = .20, y = (R, z, nz, nr, uv) => { const b = A.p.length / 3; for (let j = 0; j <= W; j++) { const a = j / W * TP; A.p.push(Math.cos(a) * R, Math.sin(a) * R, z); A.n.push(Math.cos(a) * nr, Math.sin(a) * nr, nz); uv ? A.u.push(.5 + Math.cos(a) * R / .5 * .5 * uv, .5 - Math.sin(a) * R / .5 * .5) : A.u.push(-1, -1); const k = .92 + .08 * Math.sin(a * 23); A.c.push(.72 * k, .50 * k, .28 * k, 0); } return b; }, bag = (a, b) => { for (let j = 0; j < W; j++) A.i.push(a + j, a + j + 1, b + j, a + j + 1, b + j + 1, b + j); };
    for (const s of [1, -1]) { const o = A.p.length / 3; A.p.push(0, 0, HL * s); A.n.push(0, 0, s); A.u.push(.5, .5); A.c.push(1, 1, 1, 0); const d = y(.45, HL * s, s, 0, s), d2 = y(.45, HL * s, .92 * s, .39, s), e = y(.5, (HL - .05) * s, .3 * s, .95, 0); for (let j = 0; j < W; j++) A.i.push(o, d + j, d + j + 1); bag(d2, e); }
    const a = y(.5, HL - .05, 0, 1, 0), b = y(.505, 0, 0, 1, 0), c = y(.5, .05 - HL, 0, 1, 0); bag(a, b); bag(b, c); return A;
  }
  const golgeAg = () => ({ p: [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], n: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], u: [-1, -1, 1, -1, 1, 1, -1, 1], c: [0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 3], i: [0, 1, 2, 0, 2, 3] });
  const CIZGILI = [6, 9, 18, 81, 19, 61, 66, 68, 86, 89];
  function yuz(c, no) {
    const x = c.getContext('2d'), S = c.width, m = S / 2, t = x.createRadialGradient(m * .8, m * .7, S * .05, m, m, S * .56); t.addColorStop(0, '#E9CD98'); t.addColorStop(.7, '#D8B277'); t.addColorStop(1, '#B98A4C'); x.fillStyle = t; x.fillRect(0, 0, S, S);
    x.lineWidth = S * .006; for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(116,72,28,${.07 + (i * 37 % 10) / 90})`; x.beginPath(); const y0 = S * (i / 25); x.moveTo(0, y0); x.bezierCurveTo(S * .3, y0 + Math.sin(i * 1.7) * S * .03, S * .6, y0 - Math.cos(i * 2.3) * S * .035, S, y0 + Math.sin(i) * S * .02); x.stroke(); }
    x.lineWidth = S * .022; x.strokeStyle = 'rgba(255,240,205,.55)'; x.beginPath(); x.arc(m, m + S * .006, S * .405, 0, 6.3); x.stroke(); x.strokeStyle = '#8E1B22'; x.beginPath(); x.arc(m, m, S * .405, 0, 6.3); x.stroke(); if (!no) return;
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `900 ${S * (no > 9 ? .52 : .60)}px Gabarito,Roboto,sans-serif`; const b = m + S * (no > 9 ? .185 : .21); x.fillStyle = 'rgba(255,241,208,.7)'; x.fillText(no, m, b + S * .010); x.fillStyle = '#1D1712'; x.fillText(no, m, b); if (CIZGILI.indexOf(no) >= 0) { x.fillRect(m - S * .15, b + S * .035, S * .30, S * .022); }
  }

  // hedef: taşın önde duracağı yer; torba: torbanın yeri ve boyu. ses(ad): 'hisir', 'tas'
  function kur(tuval, o) {
    const gl = tuval.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false }) || tuval.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false }); if (!gl) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    const U = {}; ['pv', 'm', 'sal', 'goz', 'doku', 'sf'].forEach(k => { U[k] = gl.getUniformLocation(pr, 'u_' + k); }); const YER = ['p', 'n', 'u', 'c'].map(k => gl.getAttribLocation(pr, 'a_' + k)), EN = [3, 3, 2, 4];
    const yukle = A => { const t = [A.p, A.n, A.u, A.c].map(d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; }), i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(A.i), gl.STATIC_DRAW); return { t, i, n: A.i.length }; };
    const TOR = yukle(torbaAg()), TAS = yukle(tasAg()), GOL = yukle(golgeAg()), DS = 256, dc = document.createElement('canvas'); dc.width = dc.height = DS; const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let texNo = -1; const doku = no => { if (texNo === no) return; texNo = no; yuz(dc, no); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, dc); gl.generateMipmap(gl.TEXTURE_2D); }; doku(0);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    let A_ = Object.assign({ torba: [0, 0, 1], hedef: [0, 1.5, 4.6], fov: 30, bak: 1.25 }, o || {}), PV = null; const GOZ = [0, 2.7, 11];
    let sal = [0, 0], salH = [0, 0], cal = 0, calH = 0, faz = 0, tas = null, giden = null, dongu = 0, son = 0, bitti = false, ozel = null; const ses = (o && o.ses) || (() => {});
    function boyut(w, h, d) { tuval.width = Math.max(2, Math.round(w * d)); tuval.height = Math.max(2, Math.round(h * d)); tuval.style.width = w + 'px'; tuval.style.height = h + 'px'; gl.viewport(0, 0, tuval.width, tuval.height); kamera(); ciz(); }
    function kamera() { const as = tuval.width / tuval.height, f = 1 / Math.tan(A_.fov * Math.PI / 360) * Math.min(1, as * (A_.dar || 1)), n = 1, z = 40, P = new Float32Array([f / as, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]), dy = A_.bak - GOZ[1], l = Math.hypot(dy, GOZ[2]), c = GOZ[2] / l, s = dy / l; PV = carp(P, new Float32Array([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, -(GOZ[1] * c + GOZ[2] * s), -(-GOZ[1] * s + GOZ[2] * c), 1])); }
    const mat = (x, y, z, b, ry, rx) => { const c = Math.cos(ry), s = Math.sin(ry), d = Math.cos(rx), e = Math.sin(rx); return new Float32Array([c * b, 0, -s * b, 0, s * e * b, d * b, c * e * b, 0, s * d * b, -e * b, c * d * b, 0, x, y, z, 1]); };
    function nes(N, m, S) { gl.uniformMatrix4fv(U.m, false, m); gl.uniform4f(U.sal, S[0], S[1], S[2], S[3]); N.t.forEach((b, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(YER[i]); gl.vertexAttribPointer(YER[i], EN[i], gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, N.i); gl.drawElements(gl.TRIANGLES, N.n, gl.UNSIGNED_SHORT, 0); }
    // Taşın t anındaki yeri: torbadan döne döne yükselir, öne süzülür, yüzünü gösterip durur
    function tasYer(k, t) { const T = A_.torba, H = A_.hedef, a = cik((t - .26) / .26), b = yum((t - .46) / .36), y0 = 1.35 * T[2], y1 = 3.0 * T[2]; return { x: mix(T[0], H[0], b), y: mix(mix(y0, y1, a), H[1], b) + Math.sin(b * 3.14) * .35, z: mix(T[1], H[2], b), b: mix(.62 * T[2], A_.hb || 1.5, b), ry: (1 - cik((t - .26) / .66)) * 15.7, rx: (1 - cik((t - .26) / .60)) * 4 }; }
    function ciz() {
      if (!PV || bitti) return; gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(U.pv, false, PV); gl.uniform3f(U.goz, GOZ[0], GOZ[1], GOZ[2]); gl.uniform1i(U.doku, 0); const T = A_.torba, SO = [0, 0, 0, 0];
      if (!A_.torbasiz) { gl.depthMask(false); gl.uniform1f(U.sf, 1); nes(GOL, new Float32Array([1.95 * T[2], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1.15 * T[2], 0, T[0] + .28 * T[2], .0, T[1] - .1, 1]), SO); gl.depthMask(true); nes(TOR, mat(T[0], 0, T[1], T[2], .3, 0), [sal[0], sal[1], cal, faz]); }
      if (tas) { const q = ozel || tasYer(tas, tas.u); if (q.b > .01) nes(TAS, mat(q.x, q.y, q.z, q.b, q.ry, q.rx), SO); }
    }
    function kare(t) {
      dongu = 0; if (bitti) return; const dt = Math.min(.05, (t - son) / 1000 || .016); son = t; faz += dt * 26; const y = 1 - Math.exp(-dt / .09); sal = sal.map((x, i) => x + (salH[i] - x) * y); cal += (calH - cal) * y; let surer = Math.abs(cal - calH) > .004 || cal > .01 || Math.abs(sal[0] - salH[0]) + Math.abs(sal[1] - salH[1]) > .004;
      if (giden) { const u = giden.u = Math.min(1, giden.u + dt / .26), q = tasYer(tas, 1), k = yum(u); ozel = { x: mix(q.x, A_.cikis ? A_.cikis[0] : q.x, k), y: mix(q.y, A_.cikis ? A_.cikis[1] : 5, k), z: q.z, b: q.b * (1 - k), ry: k * 2, rx: 0 }; surer = true; if (u >= 1) { giden.r(); } }
      else if (tas && tas.u < 1) { surer = true; const e = tas.u; tas.u = Math.min(1, tas.u + dt * 1000 / tas.ms); const u = tas.u; calH = u < .30 ? 1 : 0; salH = u < .30 ? [Math.sin(u * 62) * .38, Math.cos(u * 47) * .24] : [0, 0]; if (u < .3 && Math.floor(u * 40) !== Math.floor(e * 40)) ses('hisir'); if (e < .27 && u >= .27) ses('cik'); if (e < .80 && u >= .80) ses('tas'); if (u >= 1) { const r = tas.r; tas.r = null; if (r) r(); } }
      ciz(); if (surer) dongu = requestAnimationFrame(kare);
    }
    const basla = () => { if (!dongu && !bitti) { son = performance.now(); dongu = requestAnimationFrame(kare); } };
    const gonder = () => new Promise(r => { if (!tas || tas.u < 1) { tas = null; ozel = null; giden = null; r(); return; } giden = { u: 0, r: () => { giden = null; ozel = null; tas = null; r(); } }; basla(); });
    return {
      boyut, ciz, yuz, async cek(no, ms) { await gonder(); if (bitti) return; doku(no); await new Promise(r => { tas = { u: 0, ms, r }; basla(); }); }, gonder: () => gonder().then(ciz),
      goster(no) { doku(no); giden = null; ozel = null; tas = { u: 1, ms: 1 }; ciz(); }, bos() { tas = giden = ozel = null; ciz(); },
      karistir(x, y, s) { salH = [x, y]; calH = s; basla(); }, ayar(x) { A_ = Object.assign(A_, x); kamera(); ciz(); },
      kapat() { bitti = true; cancelAnimationFrame(dongu); const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
    };
  }
  g.TORBA3 = { kur, yuz };
})(typeof globalThis !== 'undefined' ? globalThis : window);
