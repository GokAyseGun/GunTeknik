// Metal piyon figürleri: yumuşak birleşimli uzaklık alanı + stüdyo ışığı. Kullanım: fig <no> <boy> <çıktı.rgba>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
typedef float f; typedef struct{f x,y,z;} v;
#define V(a,b,c) ((v){a,b,c})
static inline v add(v a,v b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline v sub(v a,v b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline v mul(v a,f s){return V(a.x*s,a.y*s,a.z*s);} static inline f dot(v a,v b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline f len(v a){return sqrtf(dot(a,a));} static inline v nor(v a){return mul(a,1/len(a));}
static inline f cl(f x,f a,f b){return x<a?a:x>b?b:x;} static inline f mn(f a,f b){return a<b?a:b;} static inline f mx(f a,f b){return a>b?a:b;}
static inline f ss(f a,f b,f x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline f sm(f a,f b,f k){f h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*k*.25f;}
static inline f sx(f a,f b,f k){return -sm(-a,-b,k);}
static inline f sp(v p,f x,f y,f z,f r){return len(V(p.x-x,p.y-y,p.z-z))-r;}
static inline f el(v p,f x,f y,f z,f a,f b,f c){p=V(p.x-x,p.y-y,p.z-z);f k0=len(V(p.x/a,p.y/b,p.z/c)),k1=len(V(p.x/(a*a),p.y/(b*b),p.z/(c*c)));return k1<1e-6f?-mn(a,mn(b,c)):k0*(k0-1)/k1;}
// döndürülmüş elipsoit (xy düzleminde açı)
static inline f er(v p,f x,f y,f z,f a,f b,f c,f t){v q=V(p.x-x,p.y-y,p.z-z);f C=cosf(t),S=sinf(t);return el(V(q.x*C+q.y*S,-q.x*S+q.y*C,q.z),0,0,0,a,b,c);}
static inline f rc(v p,v a,v b,f r1,f r2){v ba=sub(b,a),pa=sub(p,a);f h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-(r1+(r2-r1)*h);}
static inline f bx(v p,f x,f y,f z,f a,f b,f c,f r){v q=V(fabsf(p.x-x)-a+r,fabsf(p.y-y)-b+r,fabsf(p.z-z)-c+r);return len(V(mx(q.x,0),mx(q.y,0),mx(q.z,0)))+mn(mx(q.x,mx(q.y,q.z)),0)-r;}
static inline f cy(v p,f x,f y,f z,f r,f h,f k){f a=hypotf(p.x-x,p.z-z)-r+k,b=fabsf(p.y-y)-h+k;return mn(mx(a,b),0)+hypotf(mx(a,0),mx(b,0))-k;}
static inline f cz(v p,f x,f y,f z,f r,f h,f k){return cy(V(p.x,p.z,p.y),x,z,y,r,h,k);}
static inline f to(v p,f x,f y,f z,f R,f r){f q=hypotf(p.x-x,p.y-y)-R;return hypotf(q,p.z-z)-r;} // ekseni z
static f gn(f x){return x*x;}
static f egri(v p,const v*P,const f*R,int n,int alt,f k){f d=1e9;v o=P[0];f ro=R[0];for(int i=0;i<n-1;i++){v a=P[i?i-1:0],b=P[i],c=P[i+1],e=P[i+2<n?i+2:n-1];for(int j=1;j<=alt;j++){f t=(f)j/alt,t2=t*t,t3=t2*t;
 #define CR(q) (.5f*(2*b.q+(c.q-a.q)*t+(2*a.q-5*b.q+4*c.q-e.q)*t2+(3*b.q-a.q-3*c.q+e.q)*t3))
 v m=V(CR(x),CR(y),CR(z));f rm=R[i]+(R[i+1]-R[i])*(t*t*(3-2*t));f g=rc(p,o,m,ro,rm);d=j==1&&i==0?g:sm(d,g,k);o=m;ro=rm;}}return d;}
#define U(d2,k) d=sm(d,d2,k)


static f kopek(v p){f d=rc(p,V(-.34,.17,0),V(.36,.21,0),.262,.190);U(el(p,-.38,.10,0,.23,.29,.21),.14);U(el(p,.40,.18,0,.21,.20,.185),.14);d=sm(d,el(p,.0,.02,0,.42,.16,.17),.12);
 U(rc(p,V(-.46,.28,0),V(-.70,.64,0),.180,.135),.16);U(el(p,-.76,.73,0,.170,.140,.135),.08);U(rc(p,V(-.86,.69,0),V(-1.05,.650,0),.092,.070),.07);U(el(p,-1.0,.605,0,.12,.036,.055),.03);
 f z=fabsf(p.z);v q=V(p.x,p.y,z);U(er(q,-.665,.655,.140,.075,.155,.030,-.25),.035);U(el(q,-.85,.785,.065,.05,.022,.035),.03);
 d=sx(d,-sp(q,-.895,.752,.092,.024),.015);d=mn(d,sp(q,-.888,.750,.083,.021));d=mn(d,el(p,-1.115,.682,0,.037,.032,.045));
 for(int s=-1;s<=1;s+=2){f o=s<0?.12:0,Z=s*.135;
  v A[5]={{-.38f+o*.3f,.06,Z},{-.39f+o*.5f,-.18,Z},{-.41f+o,-.44,Z},{-.41f+o*1.1f,-.66,Z},{-.42f+o*1.2f,-.78,Z}};f R[5]={.115,.092,.062,.048,.050};f l=egri(p,A,R,5,4,.05);l=sm(l,el(p,-.37+o*.3,.04,s*.14,.13,.22,.09),.08);l=sm(l,el(p,-.465+o*1.2,-.795,Z,.092,.050,.062),.05);U(l,.08);
  o=s<0?-.13:0;v B[5]={{.42f+o*.3f,.06,Z},{.37f+o*.8f,-.24,Z},{.47f+o,-.44,Z},{.50f+o,-.60,Z},{.46f+o,-.78,Z}};f T[5]={.150,.098,.058,.046,.048};l=egri(p,B,T,5,4,.05);l=sm(l,el(p,.42+o*.3,.05,s*.135,.17,.24,.095),.08);l=sm(l,el(p,.415+o,-.795,Z,.092,.050,.060),.05);U(l,.08);}
 v K[4]={{.55,.28,0},{.74,.36,0},{.88,.52,0},{.95,.72,0}};f R[4]={.066,.052,.038,.018};U(egri(p,K,R,4,5,.03),.06);
 {v a=nor(V(-.55,.80,0));v c=V(p.x+.575f,p.y-.455f,p.z);f h=dot(c,a);f rr=len(sub(c,mul(a,h)));d=mn(d,hypotf(mx(fabsf(h)-.022f,0),rr-.176f)-.012f);} // tasma
 return d;}
static f kedi(v p){f d=rc(p,V(-.32,.10,0),V(.36,.13,0),.205,.190);U(el(p,.38,.10,0,.20,.20,.165),.12);U(el(p,-.36,.06,0,.18,.22,.16),.12);d=sm(d,el(p,.0,.0,0,.38,.14,.15),.12);
 U(rc(p,V(-.42,.18,0),V(-.58,.42,0),.155,.135),.14);U(el(p,-.66,.54,0,.190,.170,.185),.07);f z=fabsf(p.z);v q=V(p.x,p.y,z);
 U(el(p,-.825,.485,0,.072,.055,.075),.06);U(el(q,-.68,.475,.095,.10,.08,.08),.05);
 {v e0=V(q.x,q.y,q.z);f e=rc(e0,V(-.62,.64,.105),V(-.600,.815,.135),.090,.014);e=sx(e,-rc(e0,V(-.715,.665,.120),V(-.665,.795,.140),.058,.008),.012);U(e,.04);}
 d=sx(d,-er(q,-.815,.575,.092,.030,.022,.030,.3),.014);d=mn(d,sp(q,-.800,.574,.088,.023));d=mn(d,el(p,-.896,.508,0,.016,.013,.021));
 for(int s=-1;s<=1;s+=2){f o=s<0?.20:0,Z=s*.105;v A[5]={{-.36f+o*.2f,.02,Z},{-.38f+o*.4f,-.20,Z},{-.42f+o*.9f,-.45,Z},{-.42f+o*1.1f,-.65,Z},{-.44f+o*1.2f,-.77,Z}};f R[5]={.105,.082,.056,.046,.046};f l=egri(p,A,R,5,4,.05);l=sm(l,el(p,-.475+o*1.2,-.785,Z,.080,.046,.058),.05);U(l,.07);
  o=s<0?-.20:0;v B[5]={{.41f+o*.2f,.0,Z},{.35f+o*.8f,-.27,Z},{.46f+o,-.47,Z},{.48f+o,-.62,Z},{.45f+o,-.77,Z}};f T[5]={.140,.090,.052,.043,.044};l=egri(p,B,T,5,4,.05);l=sm(l,el(p,.41+o,-.785,Z,.080,.046,.056),.05);U(l,.07);}
 v T[6]={{.52,.18,0},{.72,.22,0},{.84,.42,0},{.80,.66,0},{.76,.84,0},{.86,1.0,0}};f R[6]={.062,.056,.052,.050,.046,.036};U(egri(p,T,R,6,6,.03),.07);return d;}
static f penguen(v p){f z=fabsf(p.x);v q=V(z,p.y,p.z);f d=el(p,0,-.12,0,.36,.60,.31);U(el(p,0,-.36,.05,.34,.36,.31),.12);U(el(p,0,.34,.01,.22,.28,.20),.16);U(el(p,0,.66,.03,.185,.18,.19),.10);
 U(rc(p,V(0,.655,.18),V(0,.615,.42),.058,.014),.035);d=mn(d,sp(q,.105,.70,.172,.024));
 // karın hattı
 
 {v w=V(z,p.y,(p.z-.02f)*.50f);v A[4]={{.27,.30,0},{.40,.06,0},{.475,-.18,0},{.50,-.42,0}};f R[4]={.060,.066,.056,.016};U(egri(w,A,R,4,6,.03),.05);}
 for(int i=-1;i<=1;i++)U(rc(q,V(.15,-.755,.10),V(.165+.075f*i,-.79,.40),.060,.028),.03);U(el(q,.15,-.74,.10,.11,.07,.13),.05);U(rc(p,V(0,-.62,-.22),V(0,-.76,-.44),.12,.03),.1);{f b=hypotf(p.x/.275f,(p.y+.17f)/.50f)-1;if(p.z>0)d+=.016f*expf(-gn(b/.055f))-.012f*ss(.0,-.3,b);}d=mx(d,-(p.y+.815f));return d*.9f;}
static f araba(v p){f z=fabsf(p.z);v q=V(p.x,p.y,z);
 // gövde: burunda geniş, kuyrukta sivrilen eski yarış arabası
 f t=cl((p.x+1.0f)/2.05f,0,1);f hw=.205f+.055f*sinf(t*2.6f)-.20f*gn(cl((t-.62f)/.38f,0,1)),hh=.185f+.05f*ss(.15,.6,t)-.15f*gn(cl((t-.66f)/.34f,0,1));
 v b=V(p.x-.02f,(p.y-.02f)/hh*.2f,p.z/hw*.2f);f d=(bx(b,0,0,0,1.0,.2,.2,.115))*.72f;
 d=sx(d,-el(p,.26,.30,0,.25,.19,.155),.03);                       // kokpit
 U(er(p,.50,.24,0,.13,.10,.12,-.25),.06);                          // koltuk arkası
 d=mn(d,mx(fabsf(p.x+.02f+.55f*(p.y-.24f))-.012f,mx(el(p,-.0,.22,0,.2,.19,.17),-(p.y-.17f)))); // cam
 {v w=V(p.x-.14f,p.y-.265f,p.z);f C=.80,S=.60;d=mn(d,to(V(w.z,w.x*S+w.y*C,w.x*C-w.y*S),0,0,0,.082,.013));}
 d=sx(d,-(bx(p,-1.0,.03,0,.05,.135,.135,.05)),.015);for(int i=-3;i<=3;i++)d=mn(d,bx(p,-.965,.03,i*.040f,.018,.135,.007,.005)); // ızgara
 for(int i=0;i<7;i++)d=sx(d,-bx(q,-.62f+i*.062f,.06,.262,.013,.085,.04,.008),.008);  // yan panjur
 d=mn(d,rc(q,V(-.50,-.07,.275),V(.62,-.05,.255),.032,.030));for(int i=0;i<4;i++)d=sm(d,rc(q,V(-.56f+i*.11f,.0,.23),V(-.50f+i*.11f,-.07,.275),.024,.024),.02); // egzoz
 d=mn(d,bx(p,-.38,.232,0,.40,.012,.018,.008));
 for(int i=0;i<2;i++){f X=i?.60:-.60,R=i?.255:.235;d=mn(d,cz(q,X,-.14,.20,.030,.22,.01));f w=to(q,X,-.14,.41,R-.062f,.064);w=mn(w,cz(q,X,-.14,.41,.052,.055,.015));w=mn(w,to(q,X,-.14,.41,R-.125f,.014));
  f a=atan2f(q.y+.14f,q.x-X),n=12/6.2831853f,k=roundf(a*n)/n,rr=hypotf(q.x-X,q.y+.14f);f sd=hypotf(rr*sinf(a-k),q.z-.41f)-.0095f;w=mn(w,mx(sd,mx(rr-(R-.10f),.03f-rr)));d=mn(d,w);}
 d=mn(d,rc(q,V(-.97,-.12,0),V(-.80,-.10,.18),.018,.018));for(int s=0;s<1;s++){d=mn(d,mx(sp(q,-.86,.20,.20,.070),-(sp(q,-.945,.20,.20,.062))));d=mn(d,rc(q,V(-.84,.16,.20),V(-.80,.05,.16),.014,.014));}
 return d;}
static f ordek(v p){f z=fabsf(p.z);v q=V(p.x,p.y,z);f d=er(p,.06,-.20,0,.68,.31,.34,.06);U(el(p,-.36,-.14,0,.32,.30,.28),.14);
 U(rc(p,V(.52,-.08,0),V(.96,.18,0),.17,.028),.14);U(rc(p,V(-.46,.02,0),V(-.50,.42,0),.165,.115),.15);U(el(p,-.55,.56,0,.185,.155,.145),.07);
 {v b=V(p.x,p.y,p.z*.62f);f g=rc(b,V(-.68,.535,0),V(-.98,.475,0),.056,.034);g=sm(g,rc(b,V(-.70,.495,0),V(-.95,.445,0),.030,.020),.004);U(g*.8f,.03);}
 d=sx(d,-sp(q,-.645,.60,.118,.020),.012);d=mn(d,sp(q,-.640,.598,.112,.018));
 {f r=fabsf(rc(p,V(-.485,.23,0),V(-.49,.25,0),.154,.150));(void)r;f n=hypotf(p.x+.484f,p.z)-.148f;d=sm(d,hypotf(n,(p.y-.235f)-.0f)-.022f,.02);} // boyun halkası
 // kanat ve tüyler
 {f w=er(q,.16,-.09,.255,.50,.185,.095,.12);w=sm(w,rc(q,V(.45,.0,.22),V(.80,.14,.12),.085,.020),.06);U(w,.015);v e=V(p.x-.16f,p.y+.09f,0);f X=e.x*.993f+e.y*.12f,Y=-e.x*.12f+e.y*.993f;if(z>.12f){f m=ss(-.12,.02,X)*ss(.62,.45,X)*ss(.17,.12,fabsf(Y+.02f));for(int k=0;k<3;k++)d+=m*.012f*expf(-gn((Y+.085f-.07f*k+.05f*X)/.012f));}}
 {f t=rc(q,V(.72,.12,.03),V(.86,.27,.02),.030,.020);U(t,.03);}
 d=mx(d,-(p.y+.47f));return d;}
static f sapka(v p){f r=hypotf(p.x,p.z),y=p.y,t=cl((y+.42f)/.98f,0,1);f R=.44f+.075f*gn(2*t-1.05f)+.02f*t;f a=r-R,b=fabsf(y-.07f)-.49f;f d=(mn(mx(a+.04f,b+.04f),0)+hypotf(mx(a+.04f,0),mx(b+.04f,0))-.04f)*.93f;
 d=sx(d,-cy(p,0,.58,0,.40,.035,.02),.03);
 f c=.10f*gn(p.x/.80f)-.05f*gn(p.z/.72f);f br=hypotf(p.x/1.10f,p.z);f e=mx(br-.735f,0),yy=y+.42f-c;f bd=hypotf(e,yy);bd=mn(bd,1e9)-.034f;bd=sm(bd,hypotf(br-.735f,yy-.012f)-.047f,.02);U(bd*.88f,.06);
 {f q=mx(fabsf(y+.27f)-.105f,r-(R+.016f));d=sm(d,q,.008);d=mn(d,hypotf(r-(R+.014f),y+.165f)-.011f);d=mn(d,hypotf(r-(R+.014f),y+.375f)-.011f);}
 {v b=V(p.x+.30f,p.y+.27f,p.z-.40f);f C=.80,S=.60;b=V(b.x*C+b.z*S,b.y,-b.x*S+b.z*C);d=mn(d,bx(b,0,0,0,.030,.06,.03,.015));d=sm(d,el(V(fabsf(b.x),b.y,b.z),.085,0,0,.075,.055,.028),.015);}
 return d;}
static f dino(v p){f z=fabsf(p.z);v q=V(p.x,p.y,z);f d=er(p,-.02,.12,0,.40,.25,.205,-.10);U(er(p,-.24,.16,0,.24,.21,.175,.2),.12);U(el(p,.22,.12,0,.22,.21,.18),.12);
 v T[6]={{.28,.13,0},{.56,.12,0},{.84,.16,.02},{1.10,.25,.06},{1.34,.36,.12},{1.54,.44,.19}};f R[6]={.195,.145,.102,.068,.040,.014};U(egri(p,T,R,6,4,.04),.12);
 U(rc(p,V(-.34,.26,0),V(-.55,.52,0),.165,.125),.12);
 // kafa ve açık çene
 U(el(p,-.62,.64,0,.17,.145,.125),.07);{v h=V(p.x,p.y,p.z*1.12f);U(rc(h,V(-.70,.655,0),V(-1.00,.61,0),.112,.078)*.9f,.05);}U(rc(p,V(-.62,.53,0),V(-.92,.415,0),.070,.042),.035);
 U(el(q,-.735,.755,.062,.075,.028,.035),.025);d=sx(d,-sp(q,-.745,.705,.112,.022),.012);d=mn(d,sp(q,-.742,.704,.104,.018));d=sx(d,-sp(q,-1.052,.655,.034,.013),.008);
 for(int i=0;i<7;i++){f X=-1.04f+i*.050f;d=mn(d,rc(q,V(X,.562f+i*.0035f,.062f+i*.004f),V(X-.004f,.510f+i*.004f,.058f+i*.004f),.015,.002));if(i<6)d=mn(d,rc(q,V(X+.12f,.462f+i*.019f,.044f+i*.004f),V(X+.115f,.505f+i*.019f,.046f+i*.004f),.012,.002));}
 for(int s=-1;s<=1;s+=2){f o=s<0?-.30:.0,Z=s*.17;f l=er(p,.12+o*.25,.0,s*.15,.17,.26,.105,.25);{v B[5]={{.12f+o*.3f,.0,Z},{-.05f+o,-.32,Z},{.10f+o,-.52,Z},{.12f+o,-.64,Z},{.06f+o,-.78,Z}};f T[5]={.180,.100,.062,.052,.052};l=sm(l,egri(p,B,T,5,4,.05),.09);}
  for(int k=-1;k<=1;k++)l=sm(l,rc(p,V(.05+o,-.78,Z),V(-.14+o,-.815,Z+.085f*k),.042,.020),.025);l=sm(l,rc(p,V(.07+o,-.77,Z),V(.17+o,-.81,Z),.03,.012),.02);U(l,.07);
  f a=rc(p,V(-.38,.10,s*.15),V(-.46,-.04,s*.18),.046,.032);a=sm(a,rc(p,V(-.46,-.04,s*.18),V(-.58,.0,s*.17),.030,.020),.02);a=mn(a,rc(p,V(-.58,.0,s*.17),V(-.64,-.03,s*.185),.014,.004));a=mn(a,rc(p,V(-.58,.0,s*.17),V(-.645,.015,s*.155),.014,.004));U(a,.035);}
 // sırt boyunca pullar
 for(int i=0;i<9;i++){f X=-.36f+i*.085f,Y=.375f-(X+.36f)*.07f;d=sm(d,el(p,X,Y,0,.036,.030,.018),.045);}
 d=mx(d,-(p.y+.835f));return d;}
static f gemi(v p){f z=fabsf(p.z);v q=V(p.x,p.y,z);// pruva solda
 f x=p.x,t=cl((x+1.12f)/2.24f,0,1);f W=.215f*sqrtf(cl(1-gn(cl((.36f-t)/.36f,0,1)),0,1))*(1-.35f*gn(cl((t-.80f)/.20f,0,1)))+.012f;f dk=-.12f+.12f*gn(cl((.42f-t)/.42f,0,1))+.03f*gn(cl((t-.7f)/.3f,0,1));
 f fl=W*(1-.30f*cl((dk-p.y)/.36f,0,1));f ln=fabsf(x-.0f)-1.12f+(.30f*cl((dk-p.y)/.36f,0,1)*(x<0?.6f:.35f));f d=mx(mx(z-fl,ln),mx(p.y-dk,-.475f-p.y))*.72f-.012f;
 d=sm(d,(mx(fabsf(z-W+.004f)-.012f,mx(fabsf(p.y-dk-.03f)-.034f,fabsf(x)-1.09f)))*.75f,.012);       // küpeşte
 d=mn(d,mx(fabsf(z-W*.93f)-.012f,mx(fabsf(p.y-dk+.13f)-.010f,fabsf(x)-1.02f))*.75f);               // borda çizgisi
 for(int i=0;i<13;i++){f X=-.84f+i*.142f;f tt=(X+1.12f)/2.24f;f w=.215f*sqrtf(cl(1-gn(cl((.36f-tt)/.36f,0,1)),0,1))*(1-.35f*gn(cl((tt-.8f)/.2f,0,1)));d=sx(d,-sp(q,X,-.205f+.08f*gn(cl((.42f-tt)/.42f,0,1)),w*.955f+.012f,.021),.008);}
 d=mn(d,bx(p,.06,-.03,0,.52,.10,.135,.02));d=mn(d,bx(p,-.10,.10,0,.30,.055,.105,.018));d=mn(d,bx(p,.06,.066,0,.55,.010,.155,.006));d=mn(d,bx(p,-.10,.156,0,.325,.009,.125,.006)); // güverte evleri
 for(int i=0;i<7;i++)d=sx(d,-bx(q,-.36f+i*.14f,-.02,.137,.028,.030,.010,.006),.005);
 d=mn(d,bx(p,-.32,.215,0,.085,.055,.125,.02));for(int i=-2;i<=2;i++)d=sx(d,-bx(p,-.406,.225,i*.046f,.010,.020,.015,.004),.004);d=mn(d,bx(p,-.32,.275,0,.10,.009,.145,.006)); // köprü üstü
 for(int i=0;i<2;i++){f X=-.05f+i*.26f;v s=V(p.x-X-.10f*(p.y-.16f),p.y,p.z);d=mn(d,cy(s,0,.34,0,.066,.22,.012));d=mn(d,cy(s,0,.555,0,.078,.018,.008));d=mn(d,cy(s,0,.47,0,.072,.010,.004));d=sx(d,-cy(s,0,.60,0,.048,.10,.01),.01);} // bacalar
 d=mn(d,rc(p,V(-.32,.27,0),V(-.30,.86,0),.020,.009));d=mn(d,bx(p,-.31,.60,0,.012,.010,.13,.006));d=mn(d,cy(p,-.312,.52,0,.045,.022,.01));   // ön direk
 d=mn(d,rc(p,V(.52,.05,0),V(.55,.66,0),.018,.008));d=mn(d,bx(p,.54,.48,0,.010,.008,.10,.005));
 for(int i=0;i<2;i++){f X=i?.76:-.66,s=i?1:-1,Y=i?-.075:-.055;d=mn(d,cy(p,X,Y,0,.105,.055,.025));d=mn(d,rc(q,V(X+s*.05f,Y+.02f,.035),V(X+s*.31f,Y+.075f,.035),.020,.015));}
 for(int i=0;i<3;i++)d=mn(d,el(q,.30f+i*.15f-.0f,.115,.12,.062,.024,.026));
 return d;}
// ev ve otel: yuvarlak kenarlı plastik parçalar
static f evB(v p,f a,f b,f h,f t){f d=bx(p,0,-t,0,a,h-t,b,.05);f k=(fabsf(p.z)*.74f+(p.y-(h-2*t))*.67f-b*.80f);f r=mx(mx(k,fabsf(p.x)-a-.03f),(h-2*t)-.06f-p.y)-.03f;return mn(d,r);}
static f ev(v p){f d=evB(p,.50,.42,.62,.12);d=mn(d,bx(p,.24,.62,-.12,.09,.22,.09,.02));return d;}
static f otel(v p){f d=evB(p,.92,.46,.80,.14);d=mn(d,bx(p,.55,.86,0,.10,.22,.10,.02));d=mn(d,bx(p,-.55,.86,0,.10,.22,.10,.02));return d;}
static f (*M[])(v)={kopek,kedi,penguen,araba,ordek,sapka,dino,gemi,ev,otel};static f(*F)(v);
static f h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&65535)/65535.f;}
static f ns(v p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);f a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);f r=0;for(int i=0;i<8;i++)r+=h3(x+(i&1),y+((i>>1)&1),z+(i>>2))*((i&1)?a:1-a)*((i&2)?b:1-b)*((i&4)?c:1-c);return r;}
static v grad(v p,f e){return nor(V(F(V(p.x+e,p.y,p.z))-F(V(p.x-e,p.y,p.z)),F(V(p.x,p.y+e,p.z))-F(V(p.x,p.y-e,p.z)),F(V(p.x,p.y,p.z+e))-F(V(p.x,p.y,p.z-e))));}
static v VX,VY,VZ; // kamera eksenleri (VZ kameraya)
// stüdyo: üst sol büyük ışık, sağdan şerit, alttan hafif yansıma
static f env(v r){f x=dot(r,VX),y=dot(r,VY),z=dot(r,VZ);f e=.10f+.32f*ss(-.5,1,y);e+=1.25f*ss(.62,.93,-.50f*x+.70f*y+.52f*z);e+=.75f*ss(.80,.97,.88f*x+.28f*y+.38f*z);e+=.55f*ss(.72,.98,.15f*x+.98f*y-.1f*z);e+=.16f*ss(.55,1,-y);e+=.22f*ss(.3,.9,z);e*=1-.45f*ss(.20,.0,fabsf(y+.06f));return e;}
int eskiMain(int c,char**a){int no=atoi(a[1]),N=atoi(a[2]);F=M[no];
 f az[]={.52,.55,.50,.60,.50,.35,.42,.50},ev[]={.16,.16,.10,.26,.20,.24,.14,.26},cx[]={-.05,.0,0,.0,.0,0,.15,0},cyy[]={-.0,.1,-.05,.02,.05,.0,-.05,.1},sc[]={1.2,1.2,1.0,1.2,1.1,1.0,1.45,1.25};
 f A=az[no],E=ev[no];VZ=nor(V(-sinf(A)*cosf(E),sinf(E),cosf(A)*cosf(E)));VX=nor(V(cosf(A),0,sinf(A)));VY=V(VZ.y*VX.z-VZ.z*VX.y,VZ.z*VX.x-VZ.x*VX.z,VZ.x*VX.y-VZ.y*VX.x);
 if(VY.y<0)VY=mul(VY,-1);v ce=V(cx[no],cyy[no],0),ro=add(ce,mul(VZ,7));unsigned char*o=calloc(N*N,4);const int S=3;
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){f R=0,G=0,B=0,al=0;for(int s=0;s<S*S;s++){f u=((i+(s%S+.5f)/S)/N*2-1)*sc[no],w=(1-(j+(s/S+.5f)/S)/N*2)*sc[no];
   v tg=add(ce,add(mul(VX,u),mul(VY,w)));v rd=nor(sub(tg,ro));f t=4.6f;int hit=0;v p;for(int k=0;k<170&&t<9.6f;k++){p=add(ro,mul(rd,t));f d=F(p);if(d<.0009f){hit=1;break;}t+=d*.80f;}
   if(!hit)continue;v n=grad(p,.0016f);// döküm dokusu
   v q=mul(p,34);f b1=ns(q),b2=ns(mul(p,11));v bn=V(ns(add(q,V(9,0,0)))-.5f,ns(add(q,V(0,17,0)))-.5f,ns(add(q,V(0,0,31)))-.5f);n=nor(add(n,mul(bn,.10f)));
   f ao=1,o1=0;for(int k=1;k<=5;k++){f h=.022f*k*k*.62f;o1+=(h-F(add(p,mul(n,h))))/(k*k*.62f+.0f)*.9f;}ao=cl(1-o1*9.0f,0.f,1);
   v r=sub(rd,mul(n,2*dot(rd,n)));f e=0;// pürüzlü yansıma
   static const f J[7][2]={{0,0},{1,0},{-.5,.87},{-.5,-.87},{.6,1.0},{-1.2,0},{.6,-1.0}};v ta=nor(V(r.y-r.z,r.z-r.x,r.x-r.y+.001f)),tb=V(r.y*ta.z-r.z*ta.y,r.z*ta.x-r.x*ta.z,r.x*ta.y-r.y*ta.x);
   for(int k=0;k<7;k++)e+=env(nor(add(r,add(mul(ta,J[k][0]*.17f),mul(tb,J[k][1]*.17f)))));e/=7;
   f df=.5f+.5f*(-.45f*dot(n,VX)+.70f*dot(n,VY)+.55f*dot(n,VZ));f fr=powf(1-mx(dot(n,VZ),0),4);
   f c0=e*.80f+.20f*df+fr*.10f;c0*=(.22f+.78f*ao);c0*=.93f+.10f*b1*b2*2;c0*=1-.35f*ss(.62,.05,ao);
   c0=c0*1.30f;c0=c0/(1+.22f*c0);c0=powf(cl(c0,0,1.15f),1/1.70f);c0=c0+.16f*(c0-.52f)*(1.4f-c0)*1.6f;
   f wr=ss(.65,.1,c0);R+=c0*(.955f-.03f*wr);G+=c0*(.970f-.02f*wr);B+=c0*(1.0f+.05f*wr);al++;}
  if(al>0){R/=al;G/=al;B/=al;unsigned char*q=o+4*(j*N+i);q[0]=cl(R,0,1)*255;q[1]=cl(G,0,1)*255;q[2]=cl(B,0,1)*255;q[3]=al/(S*S)*255;}}
 FILE*fp=fopen(a[3],"wb");fwrite(o,4,N*N,fp);fclose(fp);}

int main(int c,char**a){int no=atoi(a[1]);F=M[no];
 if(a[2][0]=='g'){f h=atof(a[4]);int X=atoi(a[5]),Y=atoi(a[6]),Z=atoi(a[7]);f x0=atof(a[8]),y0=atof(a[9]),z0=atof(a[10]);f*o=malloc(sizeof(f)*X*Y*Z);
  #pragma omp parallel for
  for(int i=0;i<X;i++)for(int j=0;j<Y;j++)for(int k=0;k<Z;k++)o[(i*Y+j)*Z+k]=F(V(x0+i*h,y0+j*h,z0+k*h));
  FILE*fp=fopen(a[3],"wb");fwrite(o,4,X*Y*Z,fp);fclose(fp);}
 else{FILE*fp=fopen(a[3],"rb");fseek(fp,0,2);int n=ftell(fp)/12;rewind(fp);v*p=malloc(12*n);if(!fread(p,12,n,fp))return 1;fclose(fp);f*o=malloc(16*n);
  #pragma omp parallel for
  for(int i=0;i<n;i++){v g=grad(p[i],.006f);f o1=0;for(int k=1;k<=6;k++){f h=.030f*k*k*.6f+.01f;o1+=(h-F(add(p[i],mul(g,h))))/(k*k*.6f)*.9f;}o[i*4]=g.x;o[i*4+1]=g.y;o[i*4+2]=g.z;o[i*4+3]=cl(1-o1*6.5f,0,1);}
  fp=fopen(a[4],"wb");fwrite(o,16,n,fp);fclose(fp);}}
