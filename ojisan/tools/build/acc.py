"""シャツ・ネクタイ・ベルト・手袋・靴・サングラス"""
import numpy as np
from lib import *
import suit,human
from suit import sect,phi_x,onphi,poly,bez,_cs,frame,R1,R2,noise
import trimesh
# ---------- シャツ ----------
soff=sp([(.98,-.036),(1.075,-.030),(1.12,-.017),(1.25,-.0125),(1.40,-.010),(1.47,-.008),(1.55,-.006)])
def shirtP(phi,y,off=0.):
    P=sect(phi,y,soff(y)+off);fr=np.exp(-(P[...,0]/.055)**2)     # のどもとは首より前へ
    zmin=np.interp(y,[1.40,1.44,1.47,1.50,1.53],[0,.066,.060,.052,.052])+off
    P[...,2]+=np.maximum(zmin-P[...,2],0)*fr*smooth(1.40,1.45,y);return P
def shirt():
    v=np.linspace(0,1,120)[:,None];p=np.linspace(-1.2,1.2,90)[None];y=1.0+v*(.500+.030*(1-np.exp(-(p/.5)**2)))
    p=np.clip(p,-phi_x(.118,y),phi_x(.118,y));P=shirtP(p+0*y,y);d=.0012*noise(P,9)*smooth(1.0,1.1,y)
    # ネクタイの両わきに落ちるゆるいしわ
    x=P[...,0];d+=.0016*np.sin(np.abs(x)*150+y*22)*np.exp(-((np.abs(x)-.055)/.022)**2)*smooth(1.2,1.3,y)*(1-smooth(1.42,1.47,y))
    P[...,2]+=d
    # 前立て
    P[...,2]+=.0016*(smooth(-.018,-.0165,x)-smooth(.0165,.018,x))
    g=grid(P,'shirt');return g if g.normals()[:,2].mean()>0 else g.flip()
def scollar(side):
    n=80;s=np.linspace(0,1,n);th=s*np.pi              # 0=前 pi=後ろ
    ty=np.interp(s,[0,.12,.45,.7,1],[1.5125,1.520,1.561,1.580,1.586]);ty=gaussian_filter(ty,5,mode='nearest')
    tx=.0735*np.sin(th)**.92;tz=np.where(th<np.pi/2,-.012+.066*np.cos(th),-.012+.072*np.cos(th))
    tx=np.where(s<.02,np.maximum(tx,0),tx)+.013*(1-smooth(0,.16,s));T_=np.stack([tx,ty,tz],-1)
    lx=np.interp(s,[0,.10,.30,.5,.75,1],[.0505,.070,.084,.0835,.060,0]);ly=np.interp(s,[0,.10,.30,.5,.75,1],[1.4585,1.475,1.510,1.533,1.545,1.547])
    lz=np.interp(s,[0,.10,.30,.5,.75,1],[.062,.055,.024,-.018,-.066,-.0885])
    sm=lambda a:np.r_[a[:1],gaussian_filter(a,4,mode='nearest')[1:]]
    L=np.stack([sm(lx),sm(ly),sm(lz)],-1);L[-1,0]=0;T_[-1,0]=0
    zz=shirtP(phi_x(L[:,0],L[:,1]),L[:,1])[:,2];L[:,2]=np.where(s<.25,np.maximum(L[:,2],zz+.0055),L[:,2])
    u=np.linspace(0,1,20);c=np.array([0,0,-.012]);P=T_[:,None]*(1-u)[None,:,None]+L[:,None]*u[None,:,None]
    N=unit((T_+L)/2*[1,0,1]-c);N[:,1]=.45;N=unit(N);P=P+N[:,None]*(.0052*np.sin(u**.55*np.pi))[None,:,None]
    inn=T_-N*[.0042,0,.0042];st=[]
    for v in(1,.7,.4,.12,0):
        q=inn.copy();q[:,1]-=.030*v+.0004;q[:,:]+=N*[1,0,1]*(.002*v);st.append(q)
    P=np.concatenate([np.stack(st,1),P],1);P[...,0]*=side
    return shell(P,.0016,'shirt',flip=side<0,edges='rtb',bev=.0008,cols=8)
# ---------- ネクタイ ----------
def tie():
    n=150;y=np.linspace(1.474,1.045,n);w=np.interp(y,[1.045,1.10,1.27,1.33,1.41,1.445,1.474],[.034,.0335,.0305,.0285,.0225,.0175,.0145]);w=gaussian_filter(w,3,mode='nearest')
    u=np.linspace(-1,1,33);x=w[:,None]*u[None]+.0004*np.sin(y*20)[:,None]
    Y=np.repeat(y[:,None],33,1);z=shirtP(phi_x(np.linspace(-.03,.03,61)[None]+0*y[:,None],y[:,None]+0*np.zeros((1,61))),y[:,None]+np.zeros((1,61)))[...,2].max(1)
    lim=np.interp(y,[1.10,1.17,1.24],[.0055,.0065,.012])[:,None]
    e=1-np.abs(u)**6
    d=lim*(.72+.28*(1-u**2))*1.0-.004*(1-e)
    dim=-.0055*np.exp(-(u/.30)**2)*np.exp(-((y-1.462)/.030)**2)[:,None]+.0022*np.exp(-((np.abs(u)-.55)/.22)**2)*np.exp(-((y-1.455)/.035)**2)[:,None]
    P=np.stack([x,Y,z[:,None]+d+dim+.0009*np.sin(Y*31+x*40)*smooth(1.2,1.26,Y)],-1)
    P[:,:,1]-=0
    bl=shell(P,.0035,'tie',flip=True,edges='tblr',bev=.0015,face=[0,0,1])
    # 結び目：上が広い台形、少し非対称
    v=np.linspace(0,1,40);t=np.linspace(0,2*np.pi,65);R=[]
    for k in v:
        yy=1.5105-k*.0455;hw=np.interp(k,[0,.08,.5,.92,1],[.0205,.0232,.0205,.0160,.0140]);dp=np.interp(k,[0,.12,.5,.9,1],[.0075,.0125,.0140,.0115,.0080])
        e=2/2.6;xx=hw*np.sign(np.sin(t))*np.abs(np.sin(t))**e;zf=dp*np.sign(np.cos(t))*np.abs(np.cos(t))**e
        zz=np.interp(yy,[1.45,1.47,1.50,1.515],[.0665,.0635,.0560,.0525]);f=(np.cos(t)>0)
        fold=.0011*np.sin((xx/hw)*3.2+k*5.5+.6)*f*np.sin(np.pi*k)
        yy2=yy+.0035*(np.abs(xx)/.02)**1.5*(k<.5)*(1-2*k)+.0025*(xx/.02)
        R.append(np.stack([xx,yy2,zz+zf*1.0+fold],-1))
    R=np.array(R);cap=lambda i,dy:np.stack([R[i]*(1-q)+(R[i].mean(0)+[0,dy,0])*q for q in(0,.4,.8,1)])
    up_=lambda m,s:m if m.normals()[:,1].mean()*s>0 else m.flip()
    kn=[orient(grid(R,'tie')),up_(grid(cap(0,.002),'tie'),1),up_(grid(cap(-1,-.001),'tie'),-1)]
    # 首まわりへ入る帯
    for sd in(1,-1):
        q=np.array([(.012,1.503,.058),(.030,1.512,.048),(.050,1.526,.030)]);q[:,0]*=sd;kn.append(tube(bez(q,np.linspace(0,1,14)),(.0085,.0022),'tie',12,up=[0,1,0]))
    clipy=1.3275;zz=float(shirtP(np.array(0.),np.array(clipy))[2])+.0130
    x=np.linspace(-.0315,.0165,16);bar=np.stack([x,clipy+.0*x,zz-.9*(x/.0305)**4*.004+0*x],-1);
    B=[];h=.0026
    for i,q in enumerate(bar):
        B.append([q+[0,a*h,b*.0011] for a,b in((-1,-1),(-1,.55),(-.7,1),(.7,1),(1,.55),(1,-1),(-1,-1))])
    B=np.array(B);cl=[orient(grid(B,'silver')),box(bar[0]-[.0003,0,.001],[1,0,0],[0,1,0],[0,0,1],(.0012,.0027,.0026),'silver'),box(bar[-1]+[.0002,0,-.0002],[1,0,0],[0,1,0],[0,0,1],(.0012,.0027,.0014),'silver')]
    return join([bl]+kn),join(cl)
# ---------- ベルト ----------
def belt():
    t=np.linspace(0,2*np.pi,161);prof=[(-.016,0),(-.0158,.003),(-.0135,.0040),(.0135,.0040),(.0158,.003),(.016,0)]
    f=lambda y,o:np.stack([(suit.wx(y)+o)*np.sign(np.sin(t))*np.abs(np.sin(t))**(2/2.15),0*t+y,suit.lz(y)+np.where(np.cos(t)>0,suit.lf(y),suit.lb(y))*np.sign(np.cos(t))*np.abs(np.cos(t))**(2/2.15)+o*np.cos(t)],-1)
    P=np.stack([f(1.052+a,.0010+b) for a,b in prof]);b=grid(P,'leather');b=b if (b.normals()*b.V*[1,0,1]).sum()>0 else b.flip()
    z=suit.lz(1.052)+suit.lf(1.052)+.0070;q=[(-.021,1.032),(.021,1.032),(.021,1.072),(-.021,1.072)]
    r=.004;pts=[]
    for (cx,cy),a0 in(((.017,1.068),0),((-.017,1.068),90),((-.017,1.036),180),((.017,1.036),270)):
        for a in np.radians(np.linspace(a0,a0+90,7)):pts.append((cx+r*np.cos(a),cy+r*np.sin(a),z))
    pr=[tube([(0.012,1.052,z+.0015),(-.017,1.052,z+.0022)],.0016,'frame',8),tube(pts,.0021,'frame',10,closed=True)]
    return b,join(pr)
# ---------- そで口・手袋 ----------
def cuff(side):
    s=np.linspace(.90,1.0,10);P=suit.sleeve(1,off=-.0075,s0=.90,s1=1.0,nr=12,nc=64,wr=False)
    T=frame(np.array([1.]))[0][0];ext=np.stack([P[-1]+T*d for d in(.004,.008,.0115)]);P=np.concatenate([P,ext]);P[...,0]*=side
    return shell(P,.0016,'shirt',flip=side<0,wrap=True,edges='t',bev=.001)
def glove():
    V=human.V0;G=human.G;m=np.where(human.isb&(human.cen[:,0]>.41)&(human.cen[:,1]<.36))[0]
    wj,el=human.joint('l-hand'),human.joint('l-elbow');k3,k2,k5=human.joint('l-finger-3-1'),human.joint('l-finger-2-1'),human.joint('l-finger-5-1')
    fd=unit(wj-el);d=np.array([(V[human.Fa[i]].mean(0)-wj)@fd for i in m]);m=m[d>-.035]
    v,F,U,uv=human.sub(m,2,'glove')
    hd=unit(k3-wj);ac=unit((k2-k5)-hd*((k2-k5)@hd));nm=np.cross(hd,ac)       # 手の向き・小指→人差し指・厚み
    T=frame(np.array([1.]))[0][0];thd=unit(np.array([.36,-.93,.06]));tac=np.array([-.42,0,.91]);tac=unit(tac-thd*(tac@thd));tnm=np.cross(thd,tac)
    R=np.stack([thd,tac,tnm],1)@np.stack([hd,ac,nm]);sc=human.S*1.05
    W=_cs(1.0)+T*.020+np.array([.004,0,0])
    # つめなどの凹凸をならす
    import scipy.sparse as ss
    e=np.concatenate([F,np.roll(F,-1,1)],0) if 0 else np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2);n=len(v)
    A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr();A.data[:]=1;D=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
    cnt=np.zeros(n)
    for _ in range(45):v=v+.5*(D@v-v);v=v-.515*(D@v-v)
    th=human.joint('l-finger-1-1');t4=human.joint('l-finger-1-4');td=unit(t4-th);al=np.clip(((v-th)@td)/.05,0,1);ds=np.linalg.norm(np.cross(v-th,td),axis=1);wt=smooth(-.1,.6,al)*(1-smooth(.017,.026,ds+.0*al))*(((v-k2)@hd<.02)|(ds<.014))
    ang=np.radians(24)*wt;ax_=unit(np.cross(td,hd));q0=v-th;v=th+q0*np.cos(ang)[:,None]+np.cross(ax_,q0)*np.sin(ang)[:,None]+ax_*((q0@ax_)*(1-np.cos(ang)))[:,None]
    q=(v-wj)@R.T*sc;pj0=lambda p:(p-wj)@R.T*sc
    M=human.tomesh(q,F,U,uv,'glove');q=q+0
    nn=np.zeros_like(q);N=M.normals();key=human
    # 頂点法線を元の頂点へ
    kk,inv=np.unique(np.stack([F.ravel(),U.ravel()],1),axis=0,return_inverse=True);nn[kk[:,0]]=N
    q=q+nn*.0016
    # 手首のうしろは腕の向きへ曲げてそで口に入れる
    a=q@thd;b=smooth(.030,-.030,a)[:,None] if 0 else (1-smooth(-.030,.034,a))[:,None]
    ax=T*(a[:,None]);r=(q-thd*a[:,None])*(1+.34*(1-smooth(-.012,.040,a)))[:,None];q=q*(1-b)+(ax+r)*b
    # 指をゆるく曲げる
    pd=tnm if tnm[0]<0 else -tnm;ak=(pj0(k3)-0)@thd;a=q@thd;e=np.clip(a-ak+.004,0,None);th_=e*np.radians(52)/.095;Rr=.095/np.radians(52)
    h_=(q@pd);q=np.where((e>0)[:,None],q-thd*(e)[:,None]-pd*h_[:,None]+thd*((Rr-h_)*np.sin(th_))[:,None]+pd*(Rr-(Rr-h_)*np.cos(th_))[:,None],q)
    # 細かいしわ
    q=q+nn*(.0007*noise(q,38)+.0006*np.sin(a*420+noise(q,20)*2)*np.exp(-((a+.0)/.018)**2))[:,None]
    q+=W
    g=human.tomesh(q,F,U,uv,'glove');nrm=g.normals()
    parts=[g];tm=trimesh.Trimesh(g.V,g.F,process=False)
    # 甲の三本の縫い目
    out=-tnm if (k3-k3).sum()==0 else tnm
    pj=lambda p:(p-wj)@R.T*sc+W
    ks=[human.joint(f'l-finger-{i}-1') for i in(2,3,4,5)]
    for i in range(3):
        for sg in(1,-1):
            pass
        a0=pj((ks[i]+ks[i+1])/2);p=np.linspace(a0-thd*.006,a0*.5+(W+thd*.030)*.5,26);best=None
        for sg in(1,-1):
            o=p+sg*tnm*.06;loc,ri,_=tm.ray.intersects_location(o,np.repeat(-sg*tnm[None],26,0),multiple_hits=False)
            if len(loc)==26:
                loc=loc[np.argsort(ri)];c=(sg*tnm)@np.array([.9,0,.3])
                if best is None or c>best[0]:best=(c,loc,sg)
        if best:
            L=best[1]+tnm*best[2]*.0002;L=np.stack([gaussian_filter(L[:,j],1.5,mode='nearest') for j in range(3)],-1);parts.append(tube(L,.0011,'glove',8))
    return join(parts,'glove')
# ---------- 靴 ----------
sw=sp([(-.092,.0002),(-.0885,.018),(-.078,.0275),(-.055,.0325),(-.01,.0335),(.04,.0385),(.10,.0480),(.135,.0480),(.165,.0420),(.19,.0320),(.205,.0195),(.2095,.011),(.2115,.0002)])
sh=sp([(-.092,.060),(-.085,.074),(-.06,.086),(-.02,.098),(.02,.100),(.05,.088),(.08,.071),(.11,.058),(.14,.0495),(.17,.0435),(.19,.036),(.204,.0245),(.2095,.018),(.2115,.003)])
sb=sp([(-.092,.028),(-.03,.026),(.02,.018),(.07,.0105),(.13,.0095),(.18,.0135),(.2115,.019)])     # 靴底の上面
sc=sp([(-.09,0),(0,0),(.08,.003),(.15,.000),(.21,-.007)])         # 内側へのふれ（土踏まず）
def shoeS(z,a,off=0.):
    """a: 0=真上 ±pi/2=横下"""
    z,a=np.broadcast_arrays(z,a);e=np.interp(z,[-.09,0,.08,.2],[.72,.85,.92,.80]);w=sw(z);h=sh(z)
    x=w*np.sign(np.sin(a))*np.abs(np.sin(a))**.80;y=sb(z)+h*np.maximum(np.cos(a),0)**e
    P=np.stack([x+sc(z),y,z],-1)
    if np.any(off):
        q=2e-3;f=lambda z,a:shoeS(z,a);N=unit(np.cross(f(z,np.clip(a+.02,-1.57,1.57))-f(z,np.clip(a-.02,-1.57,1.57)),f(np.clip(z+q,-.092,.2115),a)-f(np.clip(z-q,-.092,.2115),a)));N*=np.where(N[...,1]+N[...,0]*np.sign(np.sin(a))*2<0,-1,1)[...,None]
        P=P+N*np.asarray(off)[...,None]
    return P
def outline(off,n=120):
    z=-.092+.3035*(1-np.cos(np.linspace(0,np.pi,n)))/2;w=sw(z)+off;zz=np.interp(z,[-.092,0,.2115],[-.092-off,0,.2115+off])
    return np.concatenate([np.stack([w+sc(z),z*0+zz],-1),np.stack([-w+sc(z),zz],-1)[::-1]])
def slab(o,yt,yb,mat,ztest=None):
    """輪郭 o(x,z) の板。yt,yb は z の関数"""
    o=np.concatenate([o,o[:1]]);c=np.stack([o[:,0]*0+sc(o[:,1]),o[:,1]],-1);R=[]
    for f,ins,b in((yt,1.,0),(yt,.12,0),(yt,.03,0),(yt,0,-.0014),(yb,0,.0014),(yb,.03,0),(yb,1.,0)):
        q=o*(1-ins)+c*ins;R.append(np.stack([q[:,0],f(o[:,1])+b,q[:,1]],-1))
    return orient(grid(np.array(R),mat))
def shoe(side):
    z=-.092+.3035*(1-np.cos(np.linspace(0,np.pi,130)))/2;a=np.linspace(-np.pi/2,np.pi/2,61);Z,A=np.meshgrid(z,a,indexing='ij')
    off=np.zeros_like(Z)
    capz=.142-.010*(A/1.57)**2;off-=.0011*np.exp(-((Z-capz)/.0010)**2)+.0*Z;off+=.0011*smooth(capz,capz+.0015,Z)
    # 甲の屈曲じわ
    off+=.0007*np.sin((Z-.10)*430+A**2*2.6+noise(shoeS(Z,A),30)*1.1)*np.exp(-((Z-.110)/.010)**2)*np.exp(-(A/1.0)**2)
    P=shoeS(Z,A,off);g=grid(P,'shoe');up=[g if g.normals()[:,1].mean()>0 else g.flip()]
    # 羽根（ひもを通す部分）
    for sg in(1,-1):
        v=np.linspace(0,1,40)[:,None];u=np.linspace(0,1,24)[None];a0=.17+.05*v
        a1=1.45;zf=.083-.030*u**1.6;za=-.060+0*u;zz=za+(zf-za)*v;aa=a0+(a1-a0)*u;P=shoeS(zz,sg*aa,np.full(zz.shape,.0021));up.append(shell(P,.0022,'shoe',flip=sg<0,edges='tlr',face=[sg*.35,1,0]))
        for in_ in(.004,.0065):     # ステッチ
            zt=(za+(zf-za)*1)[0]-in_;aq=(.17+.05+(a1-.22)*u)[0];L=shoeS(zt,sg*aq,np.full(24,.0023));up.append(tube(L,.00045,'thread',5))
    lace=[]
    for i in range(4):
        zz=.074-.0135*i
        for dz in(-.0017,.0017):
            aa=np.linspace(-.36,.36,17);lace.append(tube(shoeS(zz+dz+.002*np.sin(aa*4)*(1 if dz>0 else -1),aa,.0042+.0010*np.cos(aa*4)),(.0016,.0011),'lace',8,cap=True))
        for sg in(1,-1):
            c=shoeS(np.array(zz),np.array(sg*.37),np.array(.0025));n=unit(c-np.array([sc(zz),.02,zz]));q=unit(np.cross(n,[0,0,1]));t=np.linspace(0,2*np.pi,17)[:-1];lace.append(tube(c+.0024*(np.cos(t)[:,None]*q+np.sin(t)[:,None]*np.cross(n,q)),.0007,'button',6,closed=True))
    # コバ・靴底・かかと
    so=[slab(outline(.0042),lambda z:sb(z)+.0012,lambda z:sb(z)-.0075+.0*z,'sole')]
    o=outline(.0032,160);
    # ウェルトの縫い目
    w=outline(.0030,150);W=np.stack([w[:,0],sb(w[:,1])+.0014,w[:,1]],-1);so.append(tube(W,.0006,'thread',5,closed=True))
    hz=np.r_[np.linspace(-.0945,-.022,40)];hw=sw(np.maximum(hz,-.0915))+.0030;ho=np.concatenate([np.stack([hw,hz],-1),np.stack([-hw,hz],-1)[::-1]]);so.append(slab(ho,lambda z:sb(z)-.0068,lambda z:0*z+.0005,'sole'))
    al=np.radians(18)*side;ca,sa=np.cos(al),np.sin(al)
    out=[]
    for ms in(up,lace,so):
        m=[]
        for q in ms:
            v=q.V*[side,1,1];v=np.stack([v[:,0]*ca+v[:,2]*sa,v[:,1],-v[:,0]*sa+v[:,2]*ca],-1)+np.array([side*.158,0,-.030]);r=Mesh(v,q.F if side>0 else q.F[:,::-1],q.UV,q.mat);m.append(r)
        out.append(m)
    return out
# ---------- サングラス ----------
LY=1.6835;LX=.0350;LW=.0285;LH=.0190
def gz(x,y=LY):return .1275-2.0*np.abs(x)**2-.10*(y-LY)*-1
def lensline(sg,k=1.,n=72):
    t=np.linspace(0,2*np.pi,n,endpoint=False);e=2/4.6;x=np.sign(np.cos(t))*np.abs(np.cos(t))**e*LW*k;y=np.sign(np.sin(t))*np.abs(np.sin(t))**e*LH*k
    x=x*(1+.05*y/LH);x=LX+x;y=LY+y+.0012*(x-LX)/LW+.0015*np.where(y<0,(LX-x)/LW*.6,0)
    return np.stack([sg*x,y,gz(x,y)],-1)
def glasses(head,LY=LY):
    fr=[];le=[]
    tm=trimesh.Trimesh(head.V,head.F,process=False)
    for sg in(1,-1):
        L=lensline(sg);fr.append(tube(L,(.0014,.0012),'frame',10,closed=True,up=[0,0,1]))
        fr.append(tube(L[2:35],(.0019,.0014),'frame',10,up=[0,0,1]))       # 上のふちを少し太く
        rings=[];
        for k in(1,.8,.6,.4,.2,0):
            q=lensline(sg,k);x=np.abs(q[:,0]);q[:,2]=gz(x,q[:,1])+.0012*(1-k*k);rings.append(np.concatenate([q,q[:1]]))
        g=grid(np.array(rings),'lens');n=g.normals()[:,2].mean();le.append(g if n>0 else g.flip())
        # つる：頭の側面にそわせる
        ys=1.6925;zs=np.array([.108,.085,.055,.025,.0]);pts=[]
        hx=sg*(LX+LW+.0045);hz=gz(LX+LW)
        for zq in zs:
            loc,_,_=tm.ray.intersects_location(np.array([[sg*.2,ys-.001 if zq>.04 else 1.722,zq]]),np.array([[-sg*1.,0,0]]),multiple_hits=True);xm=np.abs(loc[:,0]).max() if len(loc) else .06
            pts.append((sg*max(xm+(.0022 if zq>.07 else .0048),.0) ,ys,zq))
        xs=np.maximum.accumulate(np.r_[LX+LW+.0052,[abs(p[0]) for p in pts]]);xs[1:4]=np.maximum(xs[1:4],np.linspace(xs[0]+.001,min(xs[4],.078),3))
        path=[(sg*xs[0],ys,hz-.004)]+[(sg*x,ys+.0006*i,p[2]) for i,(x,p) in enumerate(zip(xs[1:],pts))]
        ex=[(sg*(xs[-1]+.0005),1.6935,-.014),(sg*(xs[-1]-.001),1.684,-.027),(sg*(xs[-1]-.004),1.668,-.034)]
        from scipy.interpolate import splprep,splev
        tck,_=splprep(np.array(path+ex).T,s=0,k=3);pp=np.array(splev(np.linspace(0,1,60),tck)).T
        fr.append(tube(pp,(.0010,.0021),'frame',10,up=[1,0,0]))
        fr.append(box((sg*(LX+LW+.0030),ys,hz-.0010),[1,0,0],[0,1,0],[0,0,1],(.0040,.0030,.0022),'frame'));fr.append(box((sg*(xs[0]+.0002),ys,hz-.0055),[1,0,0],[0,1,0],[0,0,1],(.0013,.0028,.0036),'frame'))
        fr.append(tube([(sg*.0085,LY+.004,gz(.008)),(sg*.0095,LY-.002,gz(.008)-.005),(sg*.0105,LY-.005,gz(.008)-.0065)],.0006,'frame',6))
        fr.append(box((sg*.0102,LY-.0065,gz(.008)-.0080),unit(np.array([.8,.0,sg*.5])),[0,1,0],unit(np.array([-sg*.5,0,.8])),(.0012,.0055,.0026),'pad',.7))
    b=np.linspace(-1,1,17);fr.append(tube(np.stack([b*.0085,LY+.0085+.0022*(1-b**2),gz(0)+.0012*(1-b**2)-.0003],-1),(.0016,.0013),'frame',10,up=[0,1,0]))
    return [m for m in fr if m.mat=='frame'],[m for m in fr if m.mat=='pad'],le
def eyes():
    out=[]
    for sg in(1,-1):
        c=human.place(human.joint('l-eye'))*[sg,1,1];r=.0157
        t=np.linspace(0,np.pi,33);p=np.linspace(0,2*np.pi,49);
        def cap(a,b,rr,mat,bump=0):
            tt=np.linspace(a,b,14);P=np.stack([np.stack([np.sin(q)*np.cos(p),np.sin(q)*np.sin(p),0*p+np.cos(q)],-1)*(rr+bump*np.cos(q/b*np.pi/2)) for q in tt]);g=grid(c+P,mat);return g if (g.normals()*(g.V-c)).sum()>0 else g.flip()
        out+= [cap(.34,np.pi,r,'eye'),cap(.15,.345,r+.0002,'iris'),cap(0.001,.155,r+.0001,'hole')]
    return out
