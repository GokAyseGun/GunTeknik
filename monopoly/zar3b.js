// Üç boyutlu zarlar. Atış, küpün masaya çarpıp yuvarlanmasını hesaplayan küçük bir fizik benzetimidir;
// sonuç önceden bellidir, zar durduğunda üste o sayı gelecek şekilde yüzler baştan yerleştirilir.
(function (g) {
  'use strict';
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uM;uniform float uB;uniform vec3 uP0,uP1,uP2;uniform mat3 uR0,uR1,uR2;uniform vec3 uV;uniform vec3 uC,uX,uY;uniform float uG;
const vec3 L=vec3(-.42,.80,.43);
float kup(vec3 p){vec3 q=abs(p)-.385;float k=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.115;float s=length(p)-.735;float h=max(.06-abs(k-s),0.)/.06;return max(k,s)+h*h*.015;}
float yarim(vec3 p,vec3 P,mat3 R){return kup(R*(p-P));}
// Zarın kapsayan küresine değmeyen ışınlar hiç hesaplanmaz; yürüyüş zarın kendi çerçevesinde yapılır
void vurus(vec3 P,mat3 R,vec3 rd,float n,inout float T,inout float en,inout float w){vec3 o=uC-P;float b=dot(o,rd),c=dot(o,o)-.60,q=b*b-c;if(q<=-.12)return;float s=sqrt(max(q,0.)),t=max(-b-s-.05,0.),son=-b+s+.05;vec3 ro=R*o,r=R*rd;
 for(int i=0;i<36;i++){float d=kup(ro+r*t);en=min(en,d);if(d<.0012){if(t<T){T=t;w=n;}return;}t+=d*.95;if(t>son)return;}}
float yerGolge(vec3 m,vec3 P,mat3 R){vec3 o=P-m;float a=dot(o,L),u=length(o-L*a);if(a<-1.||u>.76+.11*(max(a,0.)+.8))return 1.;vec3 ro=R*(m-P),l=R*L;float t=max(.03,a-.95),f=1.;for(int i=0;i<16;i++){float d=kup(ro+l*t);f=min(f,7.*d/t+.25);t+=clamp(d,.035,.35);if(t>a+1.1||f<=0.)break;}return f;}
float ustGolge(vec3 p,vec3 P,mat3 R){vec3 o=P-p;float a=dot(o,L),u=length(o-L*a);if(a<-.8||u>.76+.12*(max(a,0.)+.8))return 1.;vec3 ro=R*(p-P),l=R*L;float t=.06,g=1.;for(int i=0;i<10;i++){float d=kup(ro+l*t);g=min(g,6.*d/t+.3);t+=clamp(d,.05,.3);if(t>a+1.1)break;}return g;}
float ortam(vec3 r){float e=.30+.34*smoothstep(-.4,1.,r.y);e+=1.5*smoothstep(.80,.97,dot(r,normalize(vec3(-.55,.75,.38))));e+=.55*smoothstep(.75,.98,dot(r,normalize(vec3(.75,.45,-.35))));e+=.25*smoothstep(.5,1.,r.z);return e;}
float nokta(float n,vec2 u,out vec2 y){float d=.235,m=9.;vec2 c;
#define K(X,Y) c=u-vec2(X,Y);if(length(c)<m){m=length(c);y=c;}
if(n==1.||n==3.||n==5.){K(0.,0.)}if(n>1.){K(-d,d)K(d,-d)}if(n>3.){K(d,d)K(-d,-d)}if(n==6.){K(-d,0.)K(d,0.)}return m;}
float dik(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
// Hız zarının özel yüzleri: 4 otobüs, 5 tapu, 6 dur levhası (sekizgen ve içindeki DUR yazısı ayrı)
float sekiz(vec2 p){vec2 q=abs(p);return max(max(q.x,q.y),(q.x+q.y)*.7071)-.262;}
float dur(vec2 p){vec2 a=p+vec2(.135,0.),b=p,c=p-vec2(.135,0.);float k=.016;
 float d=max(length(vec2(max(a.x+.040,0.)*.95,a.y))-.075,-a.x-.040);d=max(abs(d+.014)-k,-a.x-.056);
 float u=max(abs(dik(b,vec2(.018,.045))-.014)-k,0.);u=abs(dik(b-vec2(0.,.05),vec2(.012,.09))-.020)-k;u=max(u,b.y-.066);u=max(u,-b.y-.070);
 float r=dik(c+vec2(.034,0.),vec2(k,.067));r=min(r,abs(dik(c-vec2(-.004,.032),vec2(.012,.013))-.020)-k);vec2 e=c-vec2(-.002,0.),g=vec2(.036,-.067);float h=clamp(dot(e,g)/dot(g,g),0.,1.);r=min(r,length(e-g*h)-k);r=max(r,abs(c.y)-.067);return min(d,min(u,r));}
float ozel(float n,vec2 p){if(n==4.){float d=dik(p-vec2(0.,.03),vec2(.20,.115))-.035;float c=dik(vec2(abs(p.x)-.145,p.y-.065),vec2(.042,.045))-.010;c=min(c,dik(p-vec2(0.,.065),vec2(.052,.045))-.010);d=max(d,-c);float t=length(vec2(abs(p.x)-.125,p.y+.145));return min(max(d,.062-t),t-.050);}
 float k=dik(p,vec2(.155,.205))-.03,d=abs(k)-.019;d=min(d,max(k,.095-p.y));d=min(d,dik(p-vec2(0.,.005),vec2(.095,.013)));return min(d,dik(p+vec2(.025,.095),vec2(.070,.013)));}
void main(){vec2 s=(gl_FragCoord.xy-uM)/uB;vec3 h=uX*s.x+uY*s.y,rd=normalize(h-uC);float px=1./uB;
 float T=99.,w=0.,en=9.;if(uV.x>.5)vurus(uP0,uR0,rd,0.,T,en,w);if(uV.y>.5)vurus(uP1,uR1,rd,1.,T,en,w);if(uV.z>.5)vurus(uP2,uR2,rd,2.,T,en,w);bool vur=T<90.;vec3 p=uC+rd*T;
 float kenar=vur?1.:clamp(1.-en/px,0.,1.);
 if(!vur&&kenar>0.){float b0=uV.x>.5?length(cross(uC-uP0,rd)):9.,b1=uV.y>.5?length(cross(uC-uP1,rd)):9.;b1=min(b1,9.);float b2=uV.z>.5?length(cross(uC-uP2,rd)):9.;w=b2<min(b0,b1)?2.:b0<b1?0.:1.;vec3 o=uC-(w<.5?uP0:w<1.5?uP1:uP2);p=uC-rd*dot(o,rd);}
 // masa: yumuşak gölge
 float golge=0.;if(kenar<1.&&uG>.5&&rd.y<0.){vec3 m=uC+rd*(-uC.y/rd.y);float f=1.,d=9.;if(uV.x>.5){f=min(f,yerGolge(m,uP0,uR0));if(length(m-uP0)<1.3)d=min(d,yarim(m+vec3(0.,.02,0.),uP0,uR0));}if(uV.y>.5){f=min(f,yerGolge(m,uP1,uR1));if(length(m-uP1)<1.3)d=min(d,yarim(m+vec3(0.,.02,0.),uP1,uR1));}if(uV.z>.5){f=min(f,yerGolge(m,uP2,uR2));if(length(m-uP2)<1.3)d=min(d,yarim(m+vec3(0.,.02,0.),uP2,uR2));}f=clamp(f,0.,1.);float ao=1.-smoothstep(0.,.42,d);golge=clamp((1.-f)*.42+ao*ao*.42,0.,.72);}
 if(kenar<=0.&&golge<=0.){gl_FragColor=vec4(0.);return;}
 vec3 col=vec3(0.);
 if(kenar>0.){bool hz=w>1.5;mat3 R=uR0;vec3 P=uP0;if(hz){R=uR2;P=uP2;}else if(w>.5){R=uR1;P=uP1;}vec3 q=R*(p-P);vec2 e=vec2(.0015,0.);vec3 n=normalize(vec3(kup(q+e.xyy)-kup(q-e.xyy),kup(q+e.yxy)-kup(q-e.yxy),kup(q+e.yyx)-kup(q-e.yyx)))*R;vec3 a=abs(q);float no;vec2 u;vec3 U,V;
  if(a.x>a.y&&a.x>a.z){no=q.x>0.?3.:4.;u=q.yz;U=vec3(0,1,0);V=vec3(0,0,1);}else if(a.y>a.z){no=q.y>0.?1.:6.;u=q.xz;U=vec3(1,0,0);V=vec3(0,0,1);}else{no=q.z>0.?2.:5.;u=q.xy;U=vec3(1,0,0);V=vec3(0,1,0);}
  vec2 y;float m=nokta(no,u,y),r=no==1.?.115:.088;float ic=1.-smoothstep(r-px*.8,r+px*.8,m),levha=0.;
  if(hz&&no>3.5){vec2 g=no==6.?u:vec2(u.x,-u.y);if(no<5.5)ic=1.-smoothstep(-px*.8,px*.8,ozel(no,g));else{float o=sekiz(g);ic=1.-smoothstep(-px*.8,px*.8,o);levha=ic*(1.-smoothstep(-px*.8,px*.8,o+.028))*smoothstep(-px*.8,px*.8,dur(g));}m=9.;y=vec2(0.);}
  // oyuk nokta: kenarda içeri kıvrılan yüzey
  float cu=smoothstep(r+.012,r-.02,m);vec3 eg=(U*y.x+V*y.y)*R;n=normalize(n-eg*cu*7.5);
  vec3 vd=-rd,rf=reflect(rd,n);float df=dot(n,L),fr=pow(1.-max(dot(n,vd),0.),4.);
  float gl=1.;{vec3 k=p+n*.02;if(uV.x>.5)gl=min(gl,ustGolge(k,uP0,uR0));if(uV.y>.5)gl=min(gl,ustGolge(k,uP1,uR1));if(uV.z>.5)gl=min(gl,ustGolge(k,uP2,uR2));gl=clamp(gl,0.,1.);}
  float yer=.5+.5*n.y;float ya=smoothstep(-.1,1.,p.y);
  vec3 fil=hz?vec3(.115,.185,.47):vec3(.965,.935,.865);vec3 sic=vec3(1.,.86,.62);
  vec3 isik=vec3(.60)*max(df*.75+.25,0.)*mix(.45,1.,gl)+mix(vec3(.30,.22,.10),vec3(.44,.45,.48),yer)*mix(.65,1.,ya);
  col=fil*isik*1.09+fil*sic*.07*(1.-abs(df));
  vec3 boya=hz?vec3(.97,.93,.82)*isik*1.12:vec3(.035,.05,.12)*(.5+isik);col=mix(col,mix(boya,vec3(.80,.09,.09)*isik*1.15,levha),ic);
  float par=ortam(rf);float ka=mix(.055,.075,ic)+.40*fr;col+=vec3(par)*ka+vec3(1.)*pow(max(dot(rf,L),0.),90.)*mix(.55,.8,ic)*gl;
  col*=1.-.30*smoothstep(r+.03,r,m)*(1.-ic);
  col=col/(1.+.10*col);col=pow(clamp(col,0.,1.),vec3(.92));}
 float al=kenar+(1.-kenar)*golge;vec3 gc=vec3(.20,.12,.02);gl_FragColor=vec4(col*kenar+gc*golge*(1.-kenar),al);}`;

  const C = document.createElement('canvas'); C.className = 'tuval';
  let gl = null, U = {}, B = 100, W = 0, H = 0, olcek = .72;
  // Kamera: masaya yukarıdan, hafif eğik bakar
  const EG = 1.08, UZ = 11, cam = [0, Math.sin(EG) * UZ, Math.cos(EG) * UZ], X = [1, 0, 0], Y = [0, Math.cos(EG), -Math.sin(EG)];
  function kur() {
    gl = C.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) return false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['uM', 'uB', 'uP0', 'uP1', 'uP2', 'uR0', 'uR1', 'uR2', 'uV', 'uC', 'uX', 'uY', 'uG'].forEach(n => { U[n] = gl.getUniformLocation(p, n); });
    } catch (e) { console.warn('zar', e); gl = null; return false; }
    return true;
  }
  let var_ = false; try { var_ = kur(); } catch (e) {}
  let son = null;
  C.addEventListener('webglcontextlost', e => { e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && son && C.isConnected) ciz(son); });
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
  // Hız zarının resimli yüzü düz dursun: dört çeyrek dönüşten, resmin üstünü ekranın üstüne en çok çevireni seçilir
  const UST_ = { 1: [0, 0, -1], 6: [0, 0, 1], 3: [0, 0, 1], 4: [0, 0, -1], 2: [0, 1, 0], 5: [0, -1, 0] };
  function duz(r0, n) {
    const [x, y, z] = EKSEN[n], u = UST_[n]; let en = null, ei = 9;
    for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k], d = 1 - c, q = [x * x * d + c, x * y * d - z * s, x * z * d + y * s, x * y * d + z * s, y * y * d + c, y * z * d - x * s, x * z * d - y * s, y * z * d + x * s, z * z * d + c], r = carp(r0, q), w = r[6] * u[0] + r[7] * u[1] + r[8] * u[2]; if (w < ei) { ei = w; en = q; } }
    return en;
  }
  // Ekrandaki konum (zar boyu biriminde, ortadan) → masadaki nokta
  function masa(u, v, y = .5) { const h = [X[0] * u + Y[0] * v, Y[1] * v, Y[2] * v], d = [h[0] - cam[0], h[1] - cam[1], h[2] - cam[2]], t = (y - cam[1]) / d[1]; return [cam[0] + d[0] * t, y, cam[2] + d[2] * t]; }

  function boyut(w, h, b) {
    B = b; W = w; H = h; const e = Math.min(g.devicePixelRatio || 1, 3); olcekli(w, h, oynuyor ? Math.min(e * olcek, Math.sqrt(1.5e6 / (w * h))) : Math.min(e, Math.sqrt(3.4e6 / (w * h))));
  }
  let D = 1, oynuyor = false;
  // Zar dönerken gerekirse hafif, dururken ekranın kendi çözünürlüğünde çizilir
  function oynat(v) { oynuyor = v; if (W) boyut(W, H, B); }
  // Çözünürlük yalnız atışlar arasında ayarlanır, zar dönerken hiç değişmez. A: kare aralıkları (ms); hedef saniyede 60 kare
  function ogren(A) {
    const L = A.filter(x => x > 0 && x < 250).sort((a, b) => a - b); if (L.length < 12) return; const o = L[L.length >> 1], u = L[Math.floor(L.length * .85)];
    if (o > 19 || u > 26) olcek = Math.max(.42, olcek * (o > 30 ? .7 : .85)); else if (o < 17.6 && u < 18.5) olcek = Math.min(1, olcek * 1.06); try { localStorage.setItem('mono_zarolcek', olcek.toFixed(3)); } catch (e) {}
  }
  try { const v = +localStorage.getItem('mono_zarolcek'); if (v >= .42 && v <= 1) olcek = v; } catch (e) {}
  function olcekli(w, h, dpr) { D = dpr; C.width = Math.max(1, Math.round(w * D)); C.height = Math.max(1, Math.round(h * D)); C.style.width = w + 'px'; C.style.height = h + 'px'; }
  // zarlar: [{p:[x,y,z], r:matris}]
  function ciz(L, golgesiz) {
    son = L; if (!gl || gl.isContextLost()) return;
    gl.viewport(0, 0, C.width, C.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uM, C.width / 2, C.height / 2); gl.uniform1f(U.uB, B * D); gl.uniform1f(U.uG, golgesiz ? 0 : 1);
    gl.uniform3fv(U.uC, cam); gl.uniform3fv(U.uX, X); gl.uniform3fv(U.uY, Y); gl.uniform3f(U.uV, L[0] ? 1 : 0, L[1] ? 1 : 0, L[2] ? 1 : 0);
    [0, 1, 2].forEach(i => { const z = L[i] || { p: [0, -9, 0], r: [1, 0, 0, 0, 1, 0, 0, 0, 1] }; gl.uniform3fv(U['uP' + i], z.p); gl.uniformMatrix3fv(U['uR' + i], false, z.r); }); // satır listesi = ters dönüşün sütunları
    // Yalnız zarların ve gölgelerinin düştüğü dikdörtgenler hesaplanır, boş zemin hiç işlenmez
    const K = kutular(L, golgesiz); gl.enable(gl.SCISSOR_TEST); for (const [a, b, c, d] of K) { gl.scissor(a, b, c - a, d - b); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST);
  }
  const IS = [-.42, .80, .43], ILERI = cam.map(x => -x / UZ); // IS: gölgeleyicideki ışık yönü L ile aynı
  function kutular(L, golgesiz) {
    const K = [], cw = C.width, ch = C.height, ek = (p, r) => {
      const d = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]], z = d[0] * ILERI[0] + d[1] * ILERI[1] + d[2] * ILERI[2]; if (z < r + .3) { K.push([0, 0, cw, ch]); return; }
      const o = UZ / z * B * D, x = cw / 2 + (d[0] * X[0] + d[1] * X[1] + d[2] * X[2]) * o, y = ch / 2 + (d[0] * Y[0] + d[1] * Y[1] + d[2] * Y[2]) * o, q = r * UZ / (z - r) * B * D + 3;
      const k = [Math.max(0, Math.floor(x - q)), Math.max(0, Math.floor(y - q)), Math.min(cw, Math.ceil(x + q)), Math.min(ch, Math.ceil(y + q))]; if (k[2] > k[0] && k[3] > k[1]) K.push(k);
    };
    for (const z of L) if (z) { ek(z.p, .84); if (!golgesiz && z.p[1] > -.5) { const t = Math.max(0, z.p[1]) / IS[1]; ek([z.p[0] - IS[0] * t, 0, z.p[2] - IS[2] * t], .80 + .11 * (t + .8) + .45); } }
    const alan = k => (k[2] - k[0]) * (k[3] - k[1]), bir = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
    for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const u = bir(K[i], K[j]); if (alan(u) <= (alan(K[i]) + alan(K[j])) * 1.08) { K[i] = u; K.splice(j, 1); i = -1; break; } }
    return K;
  }
  ciz.son = () => son;
  const durus = (n, u, v, aci, hz) => { let r = carp(donY(aci), esle(n, [0, 1, 0])); if (hz) r = carp(r, duz(r, n)); return { p: masa(u, v), r }; };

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
  // Yolların hesabı ağır olduğu için boşta, küçük parçalar halinde önceden yapılır; sayıyı bilmez, sayı atış anında yüzlere yerleşir
  let hazir = null;
  const anahtar = h => h.flat().map(x => x.toFixed(2)).join();
  function* ara(hedef) {
    let en = null;
    for (let den = 0; den < 260; den++) {
      yield; const A = hedef.map(benzet); if (A.some(a => !a) || A.some(a => a.sure < .85 || a.sure > 1.75)) continue;
      const T = A.map((a, i) => { const s = a.Y[a.Y.length - 1][0], h = masa(hedef[i][0], hedef[i][1]); return [h[0] - s[0], h[2] - s[2]]; });
      const sure = Math.max(...A.map(a => a.sure)), poz = (i, t) => { const a = A[i], q = a.Y[Math.min(a.Y.length - 1, Math.max(0, Math.round(t * 120)))]; return [q[0][0] + T[i][0], q[0][1], q[0][2] + T[i][1]]; };
      let yakin = 9; for (let t = 0; t < sure; t += .02) { const N = A.map((_, i) => poz(i, t)); for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) yakin = Math.min(yakin, Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1], N[i][2] - N[j][2])); }
      if (yakin < 1.28 && den < 250) { if (!en || yakin > en.yakin) en = { A, T, sure, yakin }; continue; }
      en = { A, T, sure, yakin }; break;
    }
    return en;
  }
  function hazirla(hedef, bosta) {
    const a = anahtar(hedef); if (hazir && hazir.a === a) return; const h = hazir = { a, it: ara(hedef), en: null };
    const calis = () => { if (hazir !== h || h.en) return; const t = performance.now(); let q; do q = h.it.next(); while (!q.done && performance.now() - t < 5); if (q.done) h.en = q.value; else bosta(calis); }; bosta(calis);
  }
  function at(z, hedef) {
    let en = null; const a = anahtar(hedef);
    if (!hazir || hazir.a !== a) hazir = { a, it: ara(hedef), en: null };
    if (!hazir.en) { let q; do q = hazir.it.next(); while (!q.done); hazir.en = q.value; } en = hazir.en; hazir = null;
    if (!en) return null;
    const { A, T, sure } = en, E = A.map((a, i) => { const e = esle(z[i], a.us); return i === 2 ? carp(e, duz(carp(qm(a.Y[a.Y.length - 1][1]), e), z[i])) : e; });
    const kare = t => A.map((a, i) => {
      const f = Math.min(a.Y.length - 1, Math.max(0, t * 120)), k = Math.floor(f), o = f - k, q = a.Y[k], s = a.Y[Math.min(k + 1, a.Y.length - 1)], ka = f / (a.Y.length - 1);
      const nk = q[1][0] * s[1][0] + q[1][1] * s[1][1] + q[1][2] * s[1][2] + q[1][3] * s[1][3] < 0 ? -1 : 1; let c = q[1].map((x, j) => x * (1 - o) + s[1][j] * nk * o); const l = Math.hypot(...c); c = c.map(x => x / l);
      const y = q[0][1] * (1 - o) + s[0][1] * o; return { p: [q[0][0] * (1 - o) + s[0][0] * o + T[i][0], ka > .97 ? .5 + (y - .5) * (1 - ka) / .03 : y, q[0][2] * (1 - o) + s[0][2] * o + T[i][1]], r: carp(qm(c), E[i]) };
    });
    return { sure, kare, vur: A.flatMap(a => a.vur).sort((x, y) => x[0] - y[0]) };
  }

  // Duran zarın küçük resmi (üst bar, alt satır)
  const onbellek = {};
  function resim(n, hz) {
    const ad = (hz ? 'h' : '') + n; if (!var_) return null; if (onbellek[ad]) return onbellek[ad];
    const e = [W, H, B, son], w0 = C.style.width, h0 = C.style.height; B = 1; C.width = C.height = 280; D = 180; const s = durus(n, 0, 0, hz ? .12 : .30, hz);
    const p = masa(0, .04); s.p = p; ciz(hz ? [null, null, s] : [s, null], true); const u = C.toDataURL('image/png');
    if (e[0]) { boyut(e[0], e[1], e[2]); if (e[3]) ciz(e[3]); } else { C.style.width = w0; C.style.height = h0; }
    if (gl.isContextLost()) return null;
    return onbellek[ad] = u;
  }
  // Tuvaldeki bir zarı ayrı bir katmana keser (küçülme geçişi için). Dönen: {el, x, y, b}
  function kes(i) {
    if (!son || !son[i]) return null; const L = son; ciz(L.map((d, j) => j === i ? d : null), true); son = L; const p = son[i].p, d = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]], ile = [-cam[0] / UZ, -cam[1] / UZ, -cam[2] / UZ], t = UZ / (d[0] * ile[0] + d[1] * ile[1] + d[2] * ile[2]);
    const q = [cam[0] + d[0] * t, cam[1] + d[1] * t, cam[2] + d[2] * t], x = q[0] * B + W / 2, y = H / 2 - (q[1] * Y[1] + q[2] * Y[2]) * B, b = B * 1.42, k = document.createElement('canvas');
    k.width = k.height = Math.round(b * D); k.getContext('2d').drawImage(C, Math.round((x - b / 2) * D), Math.round((y - b / 2) * D), k.width, k.height, 0, 0, k.width, k.height);
    k.style.cssText = `position:absolute;left:${x - b / 2}px;top:${y - b / 2}px;width:${b}px;height:${b}px`; return k;
  }
  g.ZAR3 = { get var() { return var_ && !!gl; }, tuval: C, boyut, ciz, durus, masa, at, hazirla, resim, kes, oynat, ogren };
})(window);
