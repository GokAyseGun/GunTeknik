// Üç boyutlu zarlar. Atış, küpün masaya çarpıp yuvarlanmasını hesaplayan küçük bir fizik benzetimidir;
// sonuç önceden bellidir, zar durduğunda üste o sayı gelecek şekilde yüzler baştan yerleştirilir.
(function (g) {
  'use strict';
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uM;uniform float uB;uniform vec3 uP0,uP1;uniform mat3 uR0,uR1;uniform vec2 uV;uniform vec3 uC,uX,uY;uniform float uG;
const vec3 L=vec3(-.42,.80,.43);
float kup(vec3 p){vec3 q=abs(p)-.385;float k=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.115;float s=length(p)-.735;float h=max(.06-abs(k-s),0.)/.06;return max(k,s)+h*h*.015;}
float sahne(vec3 p,out float w){float a=uV.x>.5?kup(uR0*(p-uP0)):9.;float b=uV.y>.5?kup(uR1*(p-uP1)):9.;w=a<b?0.:1.;return min(a,b);}
float ortam(vec3 r){float e=.30+.34*smoothstep(-.4,1.,r.y);e+=1.5*smoothstep(.80,.97,dot(r,normalize(vec3(-.55,.75,.38))));e+=.55*smoothstep(.75,.98,dot(r,normalize(vec3(.75,.45,-.35))));e+=.25*smoothstep(.5,1.,r.z);return e;}
float nokta(float n,vec2 u,out vec2 y){float d=.235,m=9.;vec2 c;
#define K(X,Y) c=u-vec2(X,Y);if(length(c)<m){m=length(c);y=c;}
if(n==1.||n==3.||n==5.){K(0.,0.)}if(n>1.){K(-d,d)K(d,-d)}if(n>3.){K(d,d)K(-d,-d)}if(n==6.){K(-d,0.)K(d,0.)}return m;}
void main(){vec2 s=(gl_FragCoord.xy-uM)/uB;vec3 h=uX*s.x+uY*s.y,rd=normalize(h-uC);float px=1./uB;
 float t0=99.;for(int i=0;i<2;i++){if((i==0?uV.x:uV.y)<.5)continue;vec3 o=uC-(i==0?uP0:uP1);float b=dot(o,rd),c=dot(o,o)-.60,q=b*b-c;if(q>-.12)t0=min(t0,-b-sqrt(max(q,0.)));}
 vec4 renk=vec4(0.);float w,en=9.;bool vur=false;vec3 p;
 if(t0<90.){float t=max(t0-.05,0.);for(int i=0;i<44;i++){p=uC+rd*t;float d=sahne(p,w);en=min(en,d);if(d<.0012){vur=true;break;}t+=d*.95;if(t>length(uC)+4.)break;}}
 float kenar=vur?1.:clamp(1.-en/px,0.,1.);
 // masa: yumuşak gölge
 float golge=0.;if(uG>.5&&rd.y<0.){vec3 m=uC+rd*(-uC.y/rd.y);float t=.03,f=1.;for(int i=0;i<18;i++){float d=sahne(m+L*t,w);f=min(f,7.*d/t+.25);t+=clamp(d,.035,.35);if(t>4.)break;}f=clamp(f,0.,1.);float d=sahne(m+vec3(0.,.02,0.),w);float ao=1.-smoothstep(0.,.42,d);golge=clamp((1.-f)*.42+ao*ao*.42,0.,.72);}
 vec3 col=vec3(0.);
 if(kenar>0.){sahne(p,w);vec2 e=vec2(.0015,0.);float z;vec3 n=normalize(vec3(sahne(p+e.xyy,z)-sahne(p-e.xyy,z),sahne(p+e.yxy,z)-sahne(p-e.yxy,z),sahne(p+e.yyx,z)-sahne(p-e.yyx,z)));
  mat3 R=w<.5?uR0:uR1;vec3 q=R*(p-(w<.5?uP0:uP1)),a=abs(q);float no;vec2 u;vec3 U,V;
  if(a.x>a.y&&a.x>a.z){no=q.x>0.?3.:4.;u=q.yz;U=vec3(0,1,0);V=vec3(0,0,1);}else if(a.y>a.z){no=q.y>0.?1.:6.;u=q.xz;U=vec3(1,0,0);V=vec3(0,0,1);}else{no=q.z>0.?2.:5.;u=q.xy;U=vec3(1,0,0);V=vec3(0,1,0);}
  vec2 y;float m=nokta(no,u,y),r=no==1.?.115:.088;float ic=1.-smoothstep(r-px*.8,r+px*.8,m);
  // oyuk nokta: kenarda içeri kıvrılan yüzey
  float cu=smoothstep(r+.012,r-.02,m);vec3 eg=(U*y.x+V*y.y)*R;n=normalize(n-eg*cu*7.5);
  vec3 vd=-rd,rf=reflect(rd,n);float df=dot(n,L),fr=pow(1.-max(dot(n,vd),0.),4.);
  float gl=1.;{float t=.06;for(int i=0;i<10;i++){float d=sahne(p+n*.02+L*t,z);gl=min(gl,6.*d/t+.3);t+=clamp(d,.05,.3);}gl=clamp(gl,0.,1.);}
  float yer=.5+.5*n.y;float ya=smoothstep(-.1,1.,p.y);
  vec3 fil=vec3(.965,.935,.865);vec3 sic=vec3(1.,.86,.62);
  vec3 isik=vec3(.60)*max(df*.75+.25,0.)*mix(.45,1.,gl)+mix(vec3(.30,.22,.10),vec3(.44,.45,.48),yer)*mix(.65,1.,ya);
  col=fil*isik*1.09+fil*sic*.07*(1.-abs(df));
  vec3 boya=vec3(.035,.05,.12)*(.5+isik);col=mix(col,boya,ic);
  float par=ortam(rf);float ka=mix(.055,.075,ic)+.40*fr;col+=vec3(par)*ka+vec3(1.)*pow(max(dot(rf,L),0.),90.)*mix(.55,.8,ic)*gl;
  col*=1.-.30*smoothstep(r+.03,r,m)*(1.-ic);
  col=col/(1.+.10*col);col=pow(clamp(col,0.,1.),vec3(.92));}
 float al=kenar+(1.-kenar)*golge;vec3 gc=vec3(.20,.12,.02);gl_FragColor=vec4(col*kenar+gc*golge*(1.-kenar),al);}`;

  const C = document.createElement('canvas'); C.className = 'tuval';
  let gl = null, U = {}, B = 100, W = 0, H = 0, olcek = 1;
  // Kamera: masaya yukarıdan, hafif eğik bakar
  const EG = 1.08, UZ = 11, cam = [0, Math.sin(EG) * UZ, Math.cos(EG) * UZ], X = [1, 0, 0], Y = [0, Math.cos(EG), -Math.sin(EG)];
  function kur() {
    gl = C.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['uM', 'uB', 'uP0', 'uP1', 'uR0', 'uR1', 'uV', 'uC', 'uX', 'uY', 'uG'].forEach(n => { U[n] = gl.getUniformLocation(p, n); });
    } catch (e) { console.warn('zar', e); gl = null; return false; }
    return true;
  }
  let var_ = false; try { var_ = kur(); } catch (e) {}
  let son = null;
  C.addEventListener('webglcontextlost', e => { e.preventDefault(); });
  C.addEventListener('webglcontextrestored', () => { if (kur() && son) ciz(son); });

  // ── Matris (sütun öncelikli değil, satır listesi: [r00,r01,r02, r10,...])
  const carp = (a, b) => { const r = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
  const dev = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
  const qm = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
  const donY = a => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
  const EKSEN = { 1: [0, 1, 0], 6: [0, -1, 0], 3: [1, 0, 0], 4: [-1, 0, 0], 2: [0, 0, 1], 5: [0, 0, -1] };
  // Sayının eksenini verilen eksene götüren küp dönüşü
  function esle(n, hedef) {
    const a = EKSEN[n], h = hedef, c = a[0] * h[0] + a[1] * h[1] + a[2] * h[2];
    if (c > .5) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    let k = [a[1] * h[2] - a[2] * h[1], a[2] * h[0] - a[0] * h[2], a[0] * h[1] - a[1] * h[0]], s = 1;
    if (c < -.5) { k = Math.abs(a[1]) > .5 ? [1, 0, 0] : [0, 1, 0]; return [2 * k[0] * k[0] - 1, 2 * k[0] * k[1], 2 * k[0] * k[2], 2 * k[0] * k[1], 2 * k[1] * k[1] - 1, 2 * k[1] * k[2], 2 * k[0] * k[2], 2 * k[1] * k[2], 2 * k[2] * k[2] - 1]; }
    const [x, y, z] = k; return [x * x, x * y - z * s, x * z + y * s, x * y + z * s, y * y, y * z - x * s, x * z - y * s, y * z + x * s, z * z];
  }
  // Ekrandaki konum (zar boyu biriminde, ortadan) → masadaki nokta
  function masa(u, v, y = .5) { const h = [X[0] * u + Y[0] * v, Y[1] * v, Y[2] * v], d = [h[0] - cam[0], h[1] - cam[1], h[2] - cam[2]], t = (y - cam[1]) / d[1]; return [cam[0] + d[0] * t, y, cam[2] + d[2] * t]; }

  function boyut(w, h, b) {
    B = b; W = w; H = h; const dpr = Math.min(g.devicePixelRatio || 1, 2) * olcek; olcekli(w, h, dpr);
  }
  let D = 1;
  function olcekli(w, h, dpr) { D = Math.min(dpr, Math.sqrt(900000 / (w * h))); C.width = Math.max(1, Math.round(w * D)); C.height = Math.max(1, Math.round(h * D)); C.style.width = w + 'px'; C.style.height = h + 'px'; }
  // zarlar: [{p:[x,y,z], r:matris}]
  function ciz(L, golgesiz) {
    son = L; if (!gl || gl.isContextLost()) return;
    gl.viewport(0, 0, C.width, C.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uM, C.width / 2, C.height / 2); gl.uniform1f(U.uB, B * D); gl.uniform1f(U.uG, golgesiz ? 0 : 1);
    gl.uniform3fv(U.uC, cam); gl.uniform3fv(U.uX, X); gl.uniform3fv(U.uY, Y); gl.uniform2f(U.uV, L[0] ? 1 : 0, L[1] ? 1 : 0);
    [0, 1].forEach(i => { const z = L[i] || { p: [0, -9, 0], r: [1, 0, 0, 0, 1, 0, 0, 0, 1] }; gl.uniform3fv(U['uP' + i], z.p); gl.uniformMatrix3fv(U['uR' + i], false, z.r); }); // satır listesi = ters dönüşün sütunları
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  ciz.son = () => son;
  const hafiflet = () => { if (olcek > .45) { olcek *= .75; boyut(W, H, B); if (son) ciz(son); } };
  const durus = (n, u, v, aci) => ({ p: masa(u, v), r: carp(donY(aci), esle(n, [0, 1, 0])) });

  // ── Fizik: tek küp, düz masa. Köşelerdeki sekiz küre masaya çarpar
  function benzet() {
    const R = Math.random, r = .115, k = .385, dt = 1 / 480, G = 34;
    let p = [0, 1.5 + R() * .5, 0], v = [(R() - .5) * 2.4, 1 + R() * 1.5, -(7.5 + R() * 2.5)], w = [-(9 + R() * 7), (R() - .5) * 12, (R() - .5) * 13];
    let a = [R() - .5, R() - .5, R() - .5, R() - .5], n = Math.hypot(...a); a = a.map(x => x / n);
    const Y_ = [], vur = []; let durgun = 0, sonV = -1;
    for (let i = 0; i < 1300; i++) {
      v[1] -= G * dt; const m = qm(a); let temas = 0;
      for (let c = 0; c < 8; c++) {
        const l = [c & 1 ? k : -k, c & 2 ? k : -k, c & 4 ? k : -k], o = [m[0] * l[0] + m[1] * l[1] + m[2] * l[2], m[3] * l[0] + m[4] * l[1] + m[5] * l[2] - r, m[6] * l[0] + m[7] * l[1] + m[8] * l[2]];
        const der = p[1] + o[1]; if (der > 0) continue; temas++;
        const cv = [v[0] + w[1] * o[2] - w[2] * o[1], v[1] + w[2] * o[0] - w[0] * o[2], v[2] + w[0] * o[1] - w[1] * o[0]];
        const Ii = 6, kn = 1 + Ii * (o[0] * o[0] + o[2] * o[2]); let j = 0;
        if (cv[1] < 0) { j = -(1 + (cv[1] < -1.2 ? .38 : 0)) * cv[1] / kn; if (cv[1] < -1.6 && i * dt - sonV > .045) { vur.push([i * dt, Math.min(1, -cv[1] / 9)]); sonV = i * dt; } }
        j += Math.max(0, -der - .002) * 14 / kn * dt * 60 * .1;
        const tv = Math.hypot(cv[0], cv[2]), kt = 1 + Ii * (o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) * .7, jt = tv > 1e-5 ? Math.min(.42 * j, tv / kt) : 0;
        const J = [tv > 1e-5 ? -cv[0] / tv * jt : 0, j, tv > 1e-5 ? -cv[2] / tv * jt : 0];
        v = [v[0] + J[0], v[1] + J[1], v[2] + J[2]];
        w = [w[0] + Ii * (o[1] * J[2] - o[2] * J[1]), w[1] + Ii * (o[2] * J[0] - o[0] * J[2]), w[2] + Ii * (o[0] * J[1] - o[1] * J[0])];
        if (der < 0) p[1] -= der * .25;
      }
      if (temas) { const s = 1 - (temas > 2 ? 7 : 1.2) * dt; w = w.map(x => x * s); v[0] *= 1 - (temas > 2 ? 6 : .6) * dt; v[2] *= 1 - (temas > 2 ? 6 : .6) * dt; }
      p = [p[0] + v[0] * dt, p[1] + v[1] * dt, p[2] + v[2] * dt];
      const [x, y, z, s] = a, h = dt / 2; a = [x + h * (w[0] * s + w[1] * z - w[2] * y), y + h * (w[1] * s + w[2] * x - w[0] * z), z + h * (w[2] * s + w[0] * y - w[1] * x), s - h * (w[0] * x + w[1] * y + w[2] * z)]; n = Math.hypot(...a); a = a.map(q => q / n);
      if (i % 4 === 0) Y_.push([p, a]);
      durgun = p[1] < .506 && Math.hypot(...v) < .3 && Math.hypot(...w) < .7 ? durgun + 1 : 0; if (durgun > 14) break;
    }
    if (durgun < 14) return null;
    // Üstteki eksen ve tam düz duruş
    const m = qm(a); let us = null; for (let e = 0; e < 3; e++) for (const s of [1, -1]) if (m[3 + e] * s > .985) { us = [0, 0, 0]; us[e] = s; }
    if (!us || Math.abs(p[1] - .5) > .05) return null;
    return { Y: Y_, sure: Y_.length / 120, us, vur };
  }
  // Atış: iki zar hedeflerinde durur. Yollar kaydırılarak hedefe oturtulur, havada birbirine girenler elenir
  function at(z, hedef) {
    let en = null;
    for (let den = 0; den < 260; den++) {
      const A = [benzet(), benzet()]; if (!A[0] || !A[1] || A.some(a => a.sure < .85 || a.sure > 1.75)) continue;
      const T = A.map((a, i) => { const s = a.Y[a.Y.length - 1][0], h = masa(hedef[i][0], hedef[i][1]); return [h[0] - s[0], h[2] - s[2]]; });
      const sure = Math.max(A[0].sure, A[1].sure), poz = (i, t) => { const a = A[i], q = a.Y[Math.min(a.Y.length - 1, Math.max(0, Math.round(t * 120)))]; return [q[0][0] + T[i][0], q[0][1], q[0][2] + T[i][1]]; };
      let yakin = 9; for (let t = 0; t < sure; t += .02) { const a = poz(0, t), b = poz(1, t); yakin = Math.min(yakin, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
      if (yakin < 1.28 && den < 250) { if (!en || yakin > en.yakin) en = { A, T, sure, yakin }; continue; }
      en = { A, T, sure, yakin }; break;
    }
    if (!en) return null;
    const { A, T, sure } = en, E = A.map((a, i) => esle(z[i], a.us));
    const kare = t => A.map((a, i) => {
      const f = Math.min(a.Y.length - 1, Math.max(0, t * 120)), k = Math.floor(f), o = f - k, q = a.Y[k], s = a.Y[Math.min(k + 1, a.Y.length - 1)], ka = f / (a.Y.length - 1);
      const nk = q[1][0] * s[1][0] + q[1][1] * s[1][1] + q[1][2] * s[1][2] + q[1][3] * s[1][3] < 0 ? -1 : 1; let c = q[1].map((x, j) => x * (1 - o) + s[1][j] * nk * o); const l = Math.hypot(...c); c = c.map(x => x / l);
      const y = q[0][1] * (1 - o) + s[0][1] * o; return { p: [q[0][0] * (1 - o) + s[0][0] * o + T[i][0], ka > .97 ? .5 + (y - .5) * (1 - ka) / .03 : y, q[0][2] * (1 - o) + s[0][2] * o + T[i][1]], r: carp(qm(c), E[i]) };
    });
    return { sure, kare, vur: A.flatMap(a => a.vur).sort((x, y) => x[0] - y[0]) };
  }

  // Duran zarın küçük resmi (üst bar, alt satır)
  const onbellek = {};
  function resim(n) {
    if (!var_) return null; if (onbellek[n]) return onbellek[n];
    const e = [W, H, B, son], w0 = C.style.width, h0 = C.style.height; B = 1; C.width = C.height = 168; D = 108; const s = durus(n, 0, 0, .30);
    const p = masa(0, .04); s.p = p; ciz([s, null], true); const u = C.toDataURL('image/png');
    if (e[0]) { boyut(e[0], e[1], e[2]); if (e[3]) ciz(e[3]); } else { C.style.width = w0; C.style.height = h0; }
    if (gl.isContextLost()) return null;
    return onbellek[n] = u;
  }
  // Tuvaldeki bir zarı ayrı bir katmana keser (küçülme geçişi için). Dönen: {el, x, y, b}
  function kes(i) {
    if (!son || !son[i]) return null; const L = son; ciz(L.map((d, j) => j === i ? d : null), true); son = L; const p = son[i].p, d = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]], ile = [-cam[0] / UZ, -cam[1] / UZ, -cam[2] / UZ], t = UZ / (d[0] * ile[0] + d[1] * ile[1] + d[2] * ile[2]);
    const q = [cam[0] + d[0] * t, cam[1] + d[1] * t, cam[2] + d[2] * t], x = q[0] * B + W / 2, y = H / 2 - (q[1] * Y[1] + q[2] * Y[2]) * B, b = B * 1.42, k = document.createElement('canvas');
    k.width = k.height = Math.round(b * D); k.getContext('2d').drawImage(C, Math.round((x - b / 2) * D), Math.round((y - b / 2) * D), k.width, k.height, 0, 0, k.width, k.height);
    k.style.cssText = `position:absolute;left:${x - b / 2}px;top:${y - b / 2}px;width:${b}px;height:${b}px`; return k;
  }
  g.ZAR3 = { get var() { return var_ && !!gl; }, tuval: C, boyut, ciz, durus, masa, at, resim, kes, hafiflet };
})(window);
