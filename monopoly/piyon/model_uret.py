# Piyonların 3B ağlarını üretir (model3b.js). Önce: gcc -O3 -march=native -ffast-math -fopenmp ag.c -o ag -lm
import numpy as np,subprocess,base64,struct
from skimage.measure import marching_cubes
import fast_simplification as fs
ad=['kopek','kedi','penguen','araba','ordek','sapka','dino','gemi','ev','otel']
kutu=[(-1.3,1.15,-.95,1.05,-.4,.4),(-1.05,1.05,-.95,1.2,-.4,.4),(-.65,.65,-.9,.95,-.7,.6),(-1.15,1.2,-.5,.5,-.65,.65),(-1.1,1.1,-.6,.85,-.5,.5),(-.95,.95,-.6,.7,-.9,.9),(-1.2,1.65,-.95,.95,-.45,.45),(-1.25,1.25,-.55,.95,-.35,.35),(-.7,.7,-1,1,-.7,.7),(-1.1,1.1,-1.1,1.2,-.7,.7)]
hedef=[7600,7600,6400,9000,6800,5200,8600,9000,0,0]
out=[]
for i,(k,T) in enumerate(zip(kutu[:8],hedef)):
    h=.02 if i<8 else .03
    if i in(3,7):h=.012
    X,Y,Z=[int((k[2*a+1]-k[2*a])/h)+1 for a in range(3)]
    subprocess.run(['./ag',str(i),'g','g.bin',*map(str,(h,X,Y,Z,k[0],k[2],k[4]))],check=True)
    g=np.fromfile('g.bin','f4').reshape(X,Y,Z)
    p,t,_,_=marching_cubes(g,0,spacing=(h,)*3); p=p+np.array([k[0],k[2],k[4]],'f4')
    n0=len(t)
    p,t=fs.simplify(p.astype('f4'),t.astype('i4'),target_count=T,agg=3)
    p.astype('f4').tofile('p.bin'); subprocess.run(['./ag',str(i),'n','p.bin','n.bin'],check=True)
    n=np.fromfile('n.bin','f4').reshape(-1,4)
    # yön denetimi
    fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); 
    if (fn*n[t[:,0],:3]).sum(1).mean()<0: t=t[:,[0,2,1]]
    # yer: tabanı y=0, x/z ortası 0
    lo,hi=p.min(0),p.max(0); p[:,1]-=lo[1]; 
    ox=(lo[0]+hi[0])/2 if i!=6 else .12; p[:,0]-=ox
    lo,hi=p.min(0),p.max(0); q=np.round((p-lo)/(hi-lo)*65535).astype('<u2')
    # önbellek sırası için köşeleri ilk kullanıma göre diz
    seen={};order=[]
    for a in t.ravel():
        if a not in seen: seen[a]=len(order);order.append(a)
    t=np.array([seen[a] for a in t.ravel()],'<u2'); order=np.array(order); q=q[order]; n=n[order]
    nn=np.round(np.clip(n[:,:3],-1,1)*127).astype('i1'); ao=np.round(n[:,3]*255).astype('u1')
    b=np.zeros(len(q),dtype=[('p','<u2',3),('n','i1',3),('a','u1')]); b['p']=q;b['n']=nn;b['a']=ao
    raw=b.tobytes()+t.tobytes()
    print(ad[i],n0,len(t)//3,len(q),len(raw)//1024,'KB',lo.round(2),hi.round(2),'ao',ao.mean().round())
    out.append('{n:%d,t:%d,a:[%s],b:[%s],v:"%s"}'%(len(q),len(t),','.join('%.4f'%x for x in lo),','.join('%.4f'%x for x in hi),base64.b64encode(raw).decode()))

def evyap(a,b,h,cati,bacalar):
    V=[];
    def yuz(P,n):
        n=np.array(n,float);n/=np.linalg.norm(n);c=np.mean(P,0)
        for j in range(1,len(P)-1):
            q=[P[0],P[j],P[j+1]];f=np.cross(np.subtract(q[1],q[0]),np.subtract(q[2],q[0]))
            if f@n<0:q=[q[0],q[2],q[1]]
            for x in q:V.append((x,n))
    def kut(x0,x1,z0,z1,y0,y1,p):
        X=[x0,x1];Z=[z0,z1]
        yuz([(x0+p,y1,z0+p),(x1-p,y1,z0+p),(x1-p,y1,z1-p),(x0+p,y1,z1-p)],(0,1,0))
        for sx in(0,1):
            g=1 if sx else -1;x=X[sx];yuz([(x,y0,z0+p),(x,y0,z1-p),(x,y1-p,z1-p),(x,y1-p,z0+p)],(g,0,0));yuz([(x,y1-p,z0+p),(x,y1-p,z1-p),(x-g*p,y1,z1-p),(x-g*p,y1,z0+p)],(g,1,0))
        for sz in(0,1):
            g=1 if sz else -1;z=Z[sz];yuz([(x0+p,y0,z),(x1-p,y0,z),(x1-p,y1-p,z),(x0+p,y1-p,z)],(0,0,g));yuz([(x0+p,y1-p,z),(x1-p,y1-p,z),(x1-p,y1,z-g*p),(x0+p,y1,z-g*p)],(0,1,g))
        for sx in(0,1):
            for sz in(0,1):
                g=1 if sx else -1;k=1 if sz else -1;yuz([(X[sx],y0,Z[sz]-k*p),(X[sx],y1-p,Z[sz]-k*p),(X[sx]-g*p,y1-p,Z[sz]),(X[sx]-g*p,y0,Z[sz])],(g,0,k));yuz([(X[sx],y1-p,Z[sz]-k*p),(X[sx]-g*p,y1-p,Z[sz]),(X[sx]-g*p,y1,Z[sz]-k*p)],(g,1,k))
    kut(-a,a,-b,b,0,h,.03)
    A=a+.07;B=b+.12;t=.085;y=h-.06;m=(cati-t)/(B-.05) # çatı: saçaklı, sırtı düz pahlı
    for g in(-1,1):
        yuz([(-A,y+t,g*B),(A,y+t,g*B),(A,y+cati,g*.05),(-A,y+cati,g*.05)],(0,B-.05,g*(cati-t)));yuz([(-A,y,g*B),(A,y,g*B),(A,y+t,g*B),(-A,y+t,g*B)],(0,0,g))
        yuz([(g*A,y,-B),(g*A,y,B),(g*A,y+t,B),(g*A,y+cati,.05),(g*A,y+cati,-.05),(g*A,y+t,-B)],(g,0,0))
    yuz([(-A,y+cati,-.05),(A,y+cati,-.05),(A,y+cati,.05),(-A,y+cati,.05)],(0,1,0));yuz([(-A,y,-B),(A,y,-B),(A,y,B),(-A,y,B)],(0,-1,0))
    for x,z in bacalar:kut(x-.09,x+.09,z-.09,z+.09,h,y+cati+.10,.02)
    return V
for ad_,V in(('ev',evyap(.50,.44,.62,.50,[(.24,.20)])),('otel',evyap(.94,.48,.92,.58,[(.55,.22),(-.55,.22)]))):
    p=np.array([v[0] for v in V],'f4');n=np.array([v[1] for v in V]);lo,hi=p.min(0),p.max(0)
    b=np.zeros(len(p),dtype=[('p','<u2',3),('n','i1',3),('a','u1')]);b['p']=np.round((p-lo)/(hi-lo)*65535);b['n']=np.round(n*127);b['a']=np.where((n[:,1]<.05)&(p[:,1]>.5),205,255)
    raw=b.tobytes()+np.arange(len(p),dtype='<u2').tobytes();print(ad_,len(p)//3)
    out.append('{n:%d,t:%d,a:[%s],b:[%s],v:"%s"}'%(len(p),len(p),','.join('%.4f'%x for x in lo),','.join('%.4f'%x for x in hi),base64.b64encode(raw).decode()))
s='// Piyon modelleri (piyon/figur.c içindeki uzaklık alanlarından üretildi), ev ve otel. Köşe: konum u16x3, yön i8x3, gölge u8.\nglobalThis.MODEL = [\n'+',\n'.join(out)+'\n];\n'
open('/home/claude/gunteknik/monopoly/model3b.js','w').write(s); print(len(s)//1024,'KB')
import gzip; print(len(gzip.compress(s.encode()))//1024,'KB gz')
